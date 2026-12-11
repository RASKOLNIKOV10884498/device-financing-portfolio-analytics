import sqlite3
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'analysis'))
from portfolio import database, load, totals


class PortfolioTest(unittest.TestCase):
    def setUp(self):
        self.orders, self.installments = load(ROOT / 'data/synthetic_wide.csv')

    def test_known_totals_and_date_boundary(self):
        self.assertEqual(totals(self.orders, self.installments, '2026-06-09'), {
            'orders': 3, 'products': 2, 'credit_cents': 100000,
            'scheduled_installments': 6, 'strict_due': 3, 'strict_overdue': 2,
            'affected_orders': 2, 'overdue_scheduled_cents': 20000,
            'overdue_reported_allocations_cents': 4000})

    def test_sql_matches_python_and_queries_run(self):
        db = database(self.orders, self.installments, ROOT / 'sql/schema.sql')
        self.addCleanup(db.close)
        expected = totals(self.orders, self.installments, '2026-06-09')
        queries = (ROOT / 'sql/analysis.sql').read_text().split(';')
        results = [db.execute(q, {'as_of': '2026-06-09'}).fetchall() for q in queries if q.strip()]
        self.assertEqual(results[1], [('Unmapped', 3, 100000)])
        self.assertEqual(sum(r[1] for r in results[2]), expected['strict_overdue'])
        self.assertEqual(sum(r[3] for r in results[2]), expected['overdue_scheduled_cents'])
        self.assertEqual(sum(r[1] for r in results[3]), 4)
        self.assertEqual(sum(r[2] for r in results[3]), 2)
        self.assertEqual(results[4], [('2026-06', 2, 25000)])
        with self.assertRaises(sqlite3.IntegrityError):
            db.execute('INSERT INTO installments VALUES (?, ?, ?, ?, ?, ?)', ('missing', 1, None, 100, None, 'FALSE'))


if __name__ == '__main__':
    unittest.main()
