"""Verify the submitted file and page inventory without executing the model."""
import json
import unittest
import zipfile
from pathlib import Path


class PowerBIReportTest(unittest.TestCase):
    def test_submission(self):
        root = Path(__file__).resolve().parents[1]
        with zipfile.ZipFile(root / 'power-bi/SAMETRO.pbix') as report:
            self.assertIsNone(report.testzip())
            self.assertGreater(report.getinfo('DataModel').file_size, 0)
            pages = [json.loads(report.read(path))['displayName']
                     for path in report.namelist() if path.endswith('/page.json')]
            self.assertCountEqual(pages, ['Overview', 'Repayment', 'Collections',
                                          'Cash flow', 'Operations', 'Order volume'])
