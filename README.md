# Device Financing | Portfolio performance and collections

[**Open dashboard ↗**](https://raskolnikov10884498.github.io/device-financing-portfolio-analytics/dashboard/) · [Project guide](GUIDE.md) · [Analysis code](analysis/portfolio.py) · [GitHub checks](https://github.com/RASKOLNIKOV10884498/device-financing-portfolio-analytics/actions/workflows/quality.yml)

Python · SQLite · Power BI · JavaScript

**Which overdue orders should the team reconcile first?** In the synthetic portfolio, **22 of 75 orders** account for **50.99%** of gross overdue value. Reviewing the largest orders first would cover GHS 8,280 of scheduled payments. Actual receipts still need verification.

[![Device Finance showing GHS 16,240 overdue, a cumulative coverage chart and installment aging](assets/overview.png)](https://raskolnikov10884498.github.io/device-financing-portfolio-analytics/dashboard/)

[**Download the Power BI submission**](https://github.com/RASKOLNIKOV10884498/device-financing-portfolio-analytics/raw/refs/heads/main/power-bi/SAMETRO.pbix) · [Preview the simulator](screenshots/simulator.jpg) · [Dashboard gallery](GUIDE.md#dashboard-gallery)

The **Power BI report** contains the original six-page assessment and its embedded model. The **web dashboard** and figures below use fictional records. The two reports have different totals.

## What the numbers show

| Review capacity | Gross overdue value covered | Share of GHS 16,240 |
| --- | ---: | ---: |
| 10 orders | GHS 4,460 | 27.46% |
| 20 orders | GHS 7,720 | 47.54% |
| 22 orders | GHS 8,280 | 50.99% |

Open **Collections simulator** and compare highest-value and oldest-first queues. Two reviewers with five hours each at 30 minutes per order can examine 20 orders. Coverage measures the value reviewed. Recoveries depend on verified receipts and follow-up outcomes.

## How the analysis works

I transformed 96 synthetic orders into 1,152 installments. Python and SQLite reconcile installments due before 9 June 2026 separately from those due on the snapshot date. The 153 unpaid overdue installments include GHS 1,315 of reported allocations that need checking.

[SQL analysis](sql/analysis.sql) · [Data dictionary](docs/data-dictionary.md) · [Architecture](docs/architecture.md) · [Validation limits](docs/validation.md)

## Verify locally

Run the checks with Python 3. The tests verify synthetic results and the Power BI package structure. They do not execute DAX.

```sh
python3 -m unittest discover -s tests
```

[Run the dashboard accessibility and keyboard checks](.github/browser/README.md)
