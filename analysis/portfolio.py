"""Normalise the assessment's wide installment schedule and report aggregates.

Input is a private CSV supplied by the user; no input is included in this project.
"""
import argparse
import csv
import json
import sqlite3
from datetime import datetime
from decimal import Decimal, InvalidOperation
from pathlib import Path

WORDS = 'first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth thirteenth fourteenth fifteenth sixteenth seventeenth eighteenth nineteenth twentieth'.split()


def money(value):
    try:
        return Decimal(str(value).strip().replace(',', ''))
    except (InvalidOperation, ValueError):
        return None


def date(value):
    try:
        return datetime.strptime(value.strip(), '%m/%d/%Y').date().isoformat()
    except ValueError:
        return None


def cents(value):
    v = money(value)
    return None if v is None else int((v * 100).quantize(Decimal('1')))


def load(path):
    orders, installments = [], []
    with open(path, encoding='utf-8-sig', newline='') as f:
        for row in csv.DictReader(f):
            oid = row['order_sr_id'].strip()
            orders.append((oid, row['device'].strip(), row['plan_type'].strip(), cents(row['total_credit_amount']), cents(row['upfront_amount'])))
            for i in range(1, 121):
                prefix = WORDS[i-1] if i <= 20 else f'{i}th'
                root = prefix + '_installment_'
                amount = cents(row.get(root + 'amount', ''))
                if amount is None or amount <= 0:
                    continue
                installments.append((oid, i, date(row.get(root+'due_date', '')), amount, cents(row.get(root+'paid_amount', '')), row.get(root+'is_paid', '').strip().upper()))
    return orders, installments


def totals(orders, installments, as_of):
    due = [i for i in installments if i[2] and i[2] < as_of]
    overdue = [i for i in due if i[5] == 'FALSE']
    return {'orders': len(orders), 'products': len({o[1] for o in orders}),
            'credit_cents': sum(o[3] or 0 for o in orders),
            'scheduled_installments': len(installments), 'strict_due': len(due),
            'strict_overdue': len(overdue), 'affected_orders': len({i[0] for i in overdue}),
            'overdue_scheduled_cents': sum(i[3] for i in overdue),
            'overdue_reported_allocations_cents': sum(i[4] or 0 for i in overdue)}


def database(orders, installments, schema):
    db = sqlite3.connect(':memory:')
    db.executescript(Path(schema).read_text())
    db.executemany('INSERT INTO orders VALUES (?,?,?,?,?)', orders)
    db.executemany('INSERT INTO installments VALUES (?,?,?,?,?,?)', installments)
    return db


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('csv', help='Path to the original wide CSV or a compatible synthetic fixture')
    p.add_argument('--as-of', default='2026-06-09', help='ISO reporting date')
    args = p.parse_args()
    datetime.strptime(args.as_of, '%Y-%m-%d')
    orders, installments = load(args.csv)
    print(json.dumps(totals(orders, installments, args.as_of), indent=2))


if __name__ == '__main__':
    main()
