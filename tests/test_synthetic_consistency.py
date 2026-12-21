import json
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT/'analysis'))
from portfolio import database, load, totals


class SyntheticConsistencyTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.orders, cls.installments = load(ROOT/'data/synthetic_portfolio.csv')
        source = (ROOT/'dashboard/data.js').read_text()
        assert source.startswith('const DATA=') and source.endswith(';\n')
        cls.payload = json.loads(source[len('const DATA='):-2])

    def test_every_dashboard_order_and_installment_matches_csv(self):
        payload = self.payload
        self.assertEqual(len(payload['orders']), len(self.orders))
        for actual, expected in zip(payload['orders'], self.orders):
            self.assertEqual((actual['id'],actual['device'],actual['plan'],actual['credit'],actual['upfront']), expected)
        self.assertEqual(len(payload['installments']), len(self.installments))
        for actual, expected in zip(payload['installments'], self.installments):
            oid, position, due, amount, allocation, flag = expected
            self.assertEqual((payload['orders'][actual[0]]['id'], actual[6], actual[1], actual[2], actual[4], bool(actual[3])),
                             (oid, position, due, amount, allocation, flag == 'TRUE'))

    def test_review_cutoff_and_partial_allocation(self):
        gross = {}
        for oid, _, due, amount, _, flag in self.installments:
            if due < '2026-06-09' and flag == 'FALSE':
                gross[oid] = gross.get(oid, 0) + amount
        ranked = sorted(gross.values(), reverse=True)
        self.assertLess(sum(ranked[:21]) * 2, sum(ranked))
        self.assertEqual(sum(ranked[:22]), 828000)
        self.assertEqual(round(100 * sum(ranked[:22]) / sum(ranked), 2), 50.99)
        self.assertIn(('SYN-0004', 1, '2026-05-11', 14000, 3500, 'FALSE'), self.installments)

    def test_python_sql_reconcile_synthetic_portfolio(self):
        summary = totals(self.orders, self.installments, '2026-06-09')
        self.assertEqual(summary, {'orders':96, 'products':6, 'credit_cents':15840000,
                                   'scheduled_installments':1152, 'strict_due':789,
                                   'strict_overdue':153, 'affected_orders':75,
                                   'overdue_scheduled_cents':1624000,
                                   'overdue_reported_allocations_cents':131500})
        db = database(self.orders, self.installments, ROOT/'sql/schema.sql')
        self.addCleanup(db.close)
        queries = (ROOT/'sql/analysis.sql').read_text().split(';')
        result = [db.execute(q, {'as_of':'2026-06-09'}).fetchall() for q in queries if q.strip()]
        self.assertEqual(sum(r[1] for r in result[0]), summary['orders'])
        self.assertEqual(sum(r[2] for r in result[0]), summary['credit_cents'])
        self.assertEqual({r[0] for r in result[1]}, {'Nova','Lumen','Orbit'})
        self.assertEqual(sum(r[1] for r in result[2]), summary['strict_overdue'])
        self.assertEqual(sum(r[2] for r in result[2]), summary['affected_orders'])
        self.assertEqual(sum(r[3] for r in result[2]), summary['overdue_scheduled_cents'])
        self.assertEqual(sum(r[4] for r in result[2]), summary['overdue_reported_allocations_cents'])
        self.assertEqual((sum(r[1] for r in result[3]),sum(r[2] for r in result[3])), (795,638))
        self.assertEqual(sum(r[2] for r in result[4]), 4308000)


if __name__ == '__main__':
    unittest.main()
