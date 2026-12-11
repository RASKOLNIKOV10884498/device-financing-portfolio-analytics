# Device financing portfolio analytics

**Work in progress.** This private repository is being prepared as a portfolio project based on a device-financing assessment. It currently contains a first Python and SQLite analysis; the original interactive dashboard, screenshot gallery and full validation are not yet ready for publication.

The analysis converts the source's wide installment schedule into order and installment tables. It explores contractual value, product concentration, strict overdue amounts, reported allocations and future scheduled obligations. It distinguishes source status and allocations from verified cash receipts.

## Reproduce the initial analysis

Python 3 and SQLite (included with Python) are sufficient. The included data is a small, entirely **synthetic** fixture; it does not represent actual SAMETRO performance.

```bash
python3 analysis/portfolio.py data/synthetic_wide.csv --as-of 2026-06-09
python3 -m unittest discover -s tests -v
```

The script also accepts a compatible private CSV by path. Do not place confidential data in this repository. [SQL queries](sql/analysis.sql) use the [schema](sql/schema.sql); the Python tests execute them in an in-memory database. See [methodology](docs/methodology.md) for definitions and limitations.

## Pending work

The existing HTML dashboard embeds private data and a separate reference module. A safe adaptation, reconciliation of every displayed measure, Playwright screenshots, expanded analysis and a publication review remain outstanding. No public hosting is configured by this work.
