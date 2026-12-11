# Device financing portfolio analytics

An end-to-end analysis of a device-financing portfolio: turn wide repayment schedules into decision-ready measures for collections, credit, operations and financial planning.

**Python · SQLite SQL · Power BI modelling · HTML / JavaScript · Plotly**

> **The dashboard and all figures below use generated, fictional data.** They illustrate the analytical approach developed for a SAMETRO assessment; they are not SAMETRO business results. The original assessment data and files are not included.

![Executive overview of the synthetic device financing dashboard](screenshots/overview.jpg)

[Open the live dashboard](https://raskolnikov10884498.github.io/device-financing-portfolio-analytics/dashboard/) · [Run it locally](#explore-the-dashboard) · [View the gallery](#dashboard-gallery) · [Reproduce the analysis](#reproduce-the-analysis) · [Read the methodology](docs/methodology.md)

## The business problem

A financing portfolio combines device sales, upfront contributions and many scheduled payments per agreement. Management needs to understand the scale of obligations, which payments are overdue, where exposure is concentrated and what is scheduled next—without confusing payment status or reported allocations with verified cash receipts.

This project reshapes a wide installment structure into order and installment records, reconciles measures in Python and SQL, and adapts the original light-mode interactive dashboard for a safe demonstration. It supports investigation by product, plan, operating group, order and due-date window.

## What the synthetic example shows

At the illustrative snapshot of **9 June 2026**:

| Metric | Synthetic result | Definition |
| --- | ---: | --- |
| Financing orders | 96 | Invented agreements across six fictional products |
| Contractual value | GHS 158,400 | Scheduled upfront plus the full installment schedule |
| Strict-overdue installments | 153 of 789 (19.39%) | Due before the snapshot and marked unpaid |
| Gross overdue | GHS 16,240 | Scheduled face value before reported allocations |
| Due through date marked paid | 638 of 795 (80.25%) | Includes installments due on the snapshot date |

The highest-exposure 22 of 75 affected synthetic orders account for 50.99% of gross overdue value. This demonstrates how a collections team could prioritize reconciliation before contact. The example also has GHS 43,080 in installments scheduled after the snapshot; this is an obligation schedule, not a forecast of cash receipts. These patterns are products of the generator, not evidence about a real portfolio.

The practical recommendations illustrated are to reconcile account balances before requesting payment, compare repayment rates alongside their denominators and follow-up periods, investigate data-quality exceptions, and add verified receipts and expenses before developing a cash forecast.

## Dashboard gallery

The screenshots are real browser captures of the generated-data dashboard. Select a view to open the full image.

| Management and portfolio | Risk and operations |
| --- | --- |
| [![Portfolio metrics](screenshots/metrics-portfolio.jpg)](screenshots/metrics-portfolio.jpg) **Portfolio metrics** | [![Collections and early support](screenshots/collections.jpg)](screenshots/collections.jpg) **Collections and early support** |
| [![Products and brands](screenshots/products.jpg)](screenshots/products.jpg) **Products and brands** | [![Credit and repayment](screenshots/credit.jpg)](screenshots/credit.jpg) **Credit and repayment** |
| [![Finance and cash planning](screenshots/finance.jpg)](screenshots/finance.jpg) **Finance and cash planning** | [![Operations](screenshots/operations.jpg)](screenshots/operations.jpg) **Operations** |
| [![Data quality](screenshots/quality.jpg)](screenshots/quality.jpg) **Data quality** | [![Repayment explorer](screenshots/orders.jpg)](screenshots/orders.jpg) **Repayment explorer** |

More views: [executive overview](screenshots/overview.jpg), [calculation reference](screenshots/calculations.jpg), [user guide](screenshots/guide.jpg), and Portfolio Metrics for [repayment](screenshots/metrics-repayment.jpg), [brands](screenshots/metrics-products.jpg) and [future schedule](screenshots/metrics-schedule.jpg).

## Analytical approach

1. **Inspect and model.** The assessment source uses one order per row and repeated installment fields. The analysis converts positive scheduled amounts to a long order–installment model, retaining installment position. The original Power BI work uses financing, customer, installment and date entities; this public implementation focuses on orders and installments and does not include the original PBIX.
2. **Check quality.** The original documentation identified missing device models, mixed date formats, incomplete identifiers and unusual applicant declarations. Missing or unparseable dates are excluded from date-based calculations; unknown payment flags are not automatically treated as unpaid. The demo leaves some source fields blank to illustrate coverage limitations.
3. **Calculate with explicit boundaries.** Strict overdue is due **before** the snapshot and flagged unpaid. Completion through the date includes that date. Gross overdue is scheduled value; subtracting reported allocations gives an arithmetic remainder, not verified debt. Missing allocations contribute zero only to the observed allocation sum.
4. **Reconcile.** Python uses integer pesewas for sums; SQLite joins and aggregations, a product-value window ranking and a monthly schedule use the same normalized records. The synthetic dashboard payload is checked row by row against the generated CSV. Core calculations were also compared privately to the assessment's calculation evidence; see [validation and limitations](docs/validation.md).

## Explore the dashboard

Open the [live synthetic dashboard](https://raskolnikov10884498.github.io/device-financing-portfolio-analytics/dashboard/), or run it locally. From the repository root, start a local-only server and open the displayed address in a current browser:

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

Then visit `http://127.0.0.1:8000/dashboard/`. No external service or sign-in is required. Use the navigation and portfolio filters; the calculation reference and Portfolio Metrics always show the complete synthetic portfolio. Tables support search and CSV export. The synthetic records are visible in the HTML/JavaScript assets and must not be replaced with confidential records in a public deployment.

## Reproduce the analysis

Python 3 and its standard library are sufficient for the calculations and tests. From the repository root:

```bash
python3 analysis/portfolio.py data/synthetic_portfolio.csv --as-of 2026-06-09
python3 analysis/report_sql.py data/synthetic_portfolio.csv --as-of 2026-06-09
python3 -m unittest discover -s tests -v
```

Regenerate the fictional dataset and dashboard payload deterministically with `python3 scripts/generate_synthetic.py`. The smaller `data/synthetic_wide.csv` is a hand-checkable test fixture. The SQL runner creates the schema in memory, loads normalized data and executes [the queries](sql/analysis.sql). Output monetary integers are pesewas; divide by 100 for GHS. A compatible private CSV can be supplied by path for local analysis, but should remain outside the repository.

For the optional automated browser suite, install Node.js dependencies with `npm install`, install Chromium with `npx playwright install chromium`, and run `npm run test:dashboard`. It exercises navigation, filters, reference search and download and captures screenshots. Browser installation is only needed for that suite.

## Repository map

```text
analysis/       Python normalization, metrics and SQLite runner
sql/            Relational schema and analytical queries
data/           Generated portfolio and small test fixture
dashboard/      Adapted HTML, JavaScript, Plotly and generated payload
screenshots/    Browser captures of the workspaces and metric topics
tests/          Calculation, reconciliation and browser checks
docs/           Definitions, validation and known limitations
scripts/        Deterministic synthetic-data generator
```

The dashboard retains the original assessment's visual structure and interactive workspaces while replacing embedded source records and fixed reference results. It is a portfolio demonstration, not a production collections system.

## Project documentation

- [Project walkthrough](docs/project-walkthrough.md) — the business problem, each stage of the work, calculations, validation and limitations.
- [Data dictionary](docs/data-dictionary.md) — implemented order and installment fields, wide-to-long mapping and relationship diagram.
- [Architecture diagrams](docs/architecture.md) — private and synthetic data boundaries, analysis flow, dashboard hosting and verification.
- [Methodology](docs/methodology.md) and [validation notes](docs/validation.md) — concise definitions and the scope of evidence checks.
