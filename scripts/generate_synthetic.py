"""Generate invented financing orders and a dashboard payload; no source data is read."""
import csv
import json
import random
from datetime import date, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RNG = random.Random(10884498)
SNAP = date(2026, 6, 9)
NAMES = 'first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth'.split()
PRODUCTS = [('Nova A', 80), ('Nova B', 100), ('Lumen One', 120), ('Lumen Plus', 140), ('Orbit Mini', 60), ('Orbit Pro', 160)]


def main():
    orders, installments, wide = [], [], []
    for i in range(96):
        product, amount = PRODUCTS[i % len(PRODUCTS)]
        plan = 'Daily Payment Plan' if (i // 3) % 2 == 0 else 'Weekly Payment Plan'
        start = date(2026, 5, 1) + timedelta(days=i % 9)
        upfront = amount * 3
        credit = upfront + amount * 12
        oid = f'SYN-{i+1:04d}'
        row = {'order_sr_id': oid, 'device': product, 'plan_type': plan, 'total_credit_amount': credit,
               'upfront_amount': upfront, 'order_started_date': start.strftime('%-m/%-d/%Y')}
        missing_date = 0
        for j, prefix in enumerate(NAMES, 1):
            due = start + timedelta(days=j * (1 if plan.startswith('Daily') else 7))
            paid = due <= SNAP and RNG.random() < (0.84 if plan.startswith('Daily') else 0.75)
            allocation = amount if paid else (amount // 4 if due < SNAP and RNG.random() < 0.28 else None)
            full = due - timedelta(days=1) if paid else None
            root = prefix + '_installment_'
            row.update({root+'amount': amount, root+'due_date': due.strftime('%-m/%-d/%Y'),
                        root+'paid_amount': '' if allocation is None else allocation,
                        root+'is_paid': 'TRUE' if paid else 'FALSE',
                        root+'fully_paid_date': full.strftime('%-m/%-d/%Y') if full else ''})
            installments.append([i, due.isoformat(), amount*100, int(paid), None if allocation is None else allocation*100,
                                 full.isoformat() if full else None, j, 0])
        orders.append({'id': oid, 'device': product, 'plan': plan, 'start': start.isoformat(),
                       'credit': credit*100, 'upfront': upfront*100, 'income': 2400+(i%9)*450,
                       'savings': 200+(i%5)*100, 'dependents': i%4, 'agent': f'Agent {i%6+1}',
                       'store': f'Store {i%3+1}', 'manager': f'Manager {i%3+1}', 'age': 23+i%35,
                       'flags': '', 'missingDate': missing_date, 'modelMissing': i%17==0, 'prestart': 0,
                       'applicantFlags': '', 'priority': False, 'firstStatus': 'PAID_BY_DEADLINE' if installments[-12][3] else 'UNPAID',
                       'laterDue': 0, 'laterUnpaid': 0, 'reconDiff': None, 'sourceDue': None,
                       'sourceReceived': None, 'sourceBalance': None, 'upfrontPaid': '', 'orderAge': (SNAP-start).days})
        wide.append(row)
    with (ROOT/'data/synthetic_portfolio.csv').open('w', encoding='utf8', newline='') as f:
        w = csv.DictWriter(f, fieldnames=list(wide[0]), lineterminator='\n'); w.writeheader(); w.writerows(wide)
    (ROOT/'dashboard/data.js').write_text('const DATA='+json.dumps({'orders': orders, 'installments': installments, 'operational': [], 'scenarios': []}, separators=(',', ':'))+';\n', encoding='utf8')
    print(f'Generated {len(orders)} fictional orders and {len(installments)} installments.')


if __name__ == '__main__':
    main()
