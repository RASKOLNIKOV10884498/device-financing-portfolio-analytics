[← Project overview](README.md)

# Device financing portfolio analytics

[![Portfolio checks](https://github.com/RASKOLNIKOV10884498/device-financing-portfolio-analytics/actions/workflows/quality.yml/badge.svg)](https://github.com/RASKOLNIKOV10884498/device-financing-portfolio-analytics/actions/workflows/quality.yml)

[Open the live dashboard](https://raskolnikov10884498.github.io/device-financing-portfolio-analytics/dashboard/) · [Download Power BI report](https://github.com/RASKOLNIKOV10884498/device-financing-portfolio-analytics/raw/refs/heads/main/power-bi/SAMETRO.pbix) · [Project walkthrough](#project-walkthrough-from-assessment-to-public-portfolio) · [Data dictionary](#data-dictionary-and-relationship-diagram) · [Architecture diagrams](#architecture-and-data-flow) · [Dashboard gallery](#dashboard-gallery) · [Run the analysis](#reproduce-the-analysis)

**Which accounts should a collections team review first?** On 9 June 2026, **22 of 75 overdue orders accounted for GHS 8,280** in scheduled payments, just over half of the synthetic portfolio’s gross overdue value.

| Orders ranked by overdue value | Gross overdue | Share |
| --- | ---: | ---: |
| First 22 | GHS 8,280 | 50.99% |
| Remaining 53 | GHS 7,960 | 49.01% |
| **All 75** | **GHS 16,240** | **100%** |

I reshaped repeated spreadsheet columns into one row per installment and checked the totals in Python and SQLite. Gross overdue counts the full scheduled amount of each unpaid installment due before the snapshot. Partial receipts can reduce the actual balance.

**Try it in the dashboard.** Select **Review top 22 orders** in the [live dashboard](https://raskolnikov10884498.github.io/device-financing-portfolio-analytics/dashboard/) and open an order to inspect its payment history. Reconcile receipts and allocations before using the ranking for customer outreach.

## Executive review

| View | Decision to explore |
| --- | --- |
| Overview | How much scheduled value can a team examine? The oldest two aging bands contain 83.99% of gross overdue value. Aging uses each installment’s due date. |
| Collections simulator | Two reviewers working five hours each at 30 minutes per order can review 20 orders. Ranking by value covers GHS 7,720. Compare oldest-first at the same capacity and export the selected queue. |
| Credit analysis | Daily plans hold 64.16% of overdue value. Weekly plans have a higher unpaid share of installments due before the snapshot (23.47% versus 17.88%). Compare plans over their first four payments. |
| Action plan | Assign receipt checks, review workload, reminder testing and missing-model follow-up to named teams. Targets are proposed and outcomes are unmeasured. |

![Staffing simulator with the ranked synthetic queue](screenshots/simulator.jpg)

The simulator rounds available minutes divided by minutes per order down to whole reviews. Coverage is capped at the number of overdue orders. Oldest-first breaks ties by gross overdue amount. Review coverage cannot tell us how much cash will be recovered.

The burden comparison treats the generated income as monthly GHS and divides scheduled payments in the first 30 days by that amount. It excludes upfront payments and other commitments. This assumption supports exploration only. The later-payment comparison requires all first four installments due before the snapshot within the selected window and counts orders missing at least one of installments two through four.

## Power BI assessment report

[Download SAMETRO.pbix](https://github.com/RASKOLNIKOV10884498/device-financing-portfolio-analytics/raw/refs/heads/main/power-bi/SAMETRO.pbix) and open it in Power BI Desktop. The submitted report contains the **original assessment model**. Start with Overview, then explore Repayment, Collections, Cash flow, Operations and Order volume.

The **web dashboard**, screenshots and numerical examples here use synthetic records. Expect different totals across the two reports. The Python and SQLite tests cover the synthetic analysis. They do not validate the embedded Power BI measures.

![Executive overview of the synthetic device financing dashboard](screenshots/overview.jpg)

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

[Portfolio checks](.github/workflows/quality.yml) run the Python tests and the Chromium dashboard suite on pull requests and pushes to main. The workflow uses only the fictional data in this repository.

To run the browser suite locally, install Node.js dependencies with `npm ci`, install Chromium with `npx playwright install chromium`, and run `npm run test:dashboard`. It exercises navigation, filters, reference search and download and captures screenshots. Browser installation is only needed for that suite.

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

The full walkthrough, data dictionary and architecture diagrams are included below. Separate copies are also linked above.

---

## Project walkthrough: from assessment to public portfolio

This guide follows the device-financing analysis from its business question to the published demonstration. It explains the decisions behind the Python, SQL and dashboard work, and where the evidence stops. For a concise introduction, start with the [README](#device-financing-portfolio-analytics); for fields and relationships, see the [data dictionary](#data-dictionary-and-relationship-diagram); for the system view, see the [architecture diagrams](#architecture-and-data-flow).

> **Public-data boundary:** the dashboard and numerical examples in this repository are generated, fictional data. They do not report SAMETRO business performance. The separate Power BI download contains the original assessment model. The source CSV and supporting documents remain private.

### The business problem

A device-financing agreement can contain an upfront contribution and many installments, each with its own due date, scheduled value, payment status and reported allocation. A manager needs to understand both the size of the financing book and the state of its repayment schedule: which products are represented, which obligations are overdue, where overdue value is concentrated and what is scheduled next.

These questions are easy to misinterpret if their populations are not stated. An **order** is a financing agreement; an **installment** is one scheduled payment. The share of orders with at least one overdue installment is different from the share of installments overdue. A paid-status flag and a reported allocation are also not the same thing as a reconciled receipt in a transaction ledger.

### Stage 1 — Review the assessment

The original assessment materials included a wide CSV, a Power BI file, data-quality documentation, and a final submission containing an HTML dashboard, reports, calculation evidence and a metrics reference. The review established the source structure, the reporting date, the intended business questions and the definitions used by the existing analysis. It also identified information that should remain private.

The Power BI package and report structure were inspected, while the accompanying documentation described financing, customer, installment and date entities. The embedded model calculations were not independently decoded in full. The public Python/SQLite implementation described below is a narrower, reproducible model of orders and installments; it should not be presented as a complete reconstruction of the Power BI model.

### Stage 2 — Understand the source grain

The original extract was organized at the order level: one row represented a financing order, while repeated column groups represented the first, second and later installments. A group could include a scheduled amount, due date, reported paid amount, paid flag and full-payment date.

This **wide** arrangement is convenient for viewing one agreement but makes installment-level questions harder. To calculate the number or value overdue, an analyst must inspect many repeated groups consistently. Once those groups are reshaped, order values must not be added once per installment, or the contractual total will be overstated. Date boundaries also need explicit definitions: a payment due before the snapshot is a different population from one due on or before it.

The public normalizer reads positive scheduled installment amounts into a **long** representation: one row per order and installment position. The order record is retained separately so order-level values can be aggregated at their own grain.

### Stage 3 — Assess data quality

The supplied assessment documentation described missing device-model information, mixed and incomplete dates, incomplete identifiers, and unusual applicant values requiring investigation. These observations informed the design; the public data does not reproduce the private records or every source-quality problem.

The public normalizer parses simple `MM/DD/YYYY` dates into ISO dates. An absent or unparseable due date becomes missing and is excluded from date-based measures. Multiple dates or other malformed values are not resolved automatically. A paid flag is stripped and uppercased; only an explicit `FALSE` qualifies as unpaid for the Python and SQL strict-overdue calculation. An unknown or blank flag is not automatically treated as unpaid there.

A missing reported allocation contributes zero to the **observed allocation sum**. That convention permits the arithmetic to run; it does not establish that the customer paid nothing. Duplicate IDs, unexpected flags, unusually large allocations and conflicting dates require separate review before using the approach on another dataset. The SQLite schema rejects duplicate order keys and duplicate order/position pairs, but the Python totals function itself counts loaded rows; input uniqueness should therefore be checked before treating a count as a count of unique agreements.

### Stage 4 — Create a public-safe example

The deterministic generator, [`scripts/generate_synthetic.py`](scripts/generate_synthetic.py), creates invented orders, products, repayment schedules and dashboard attributes. It does not read the private CSV. It writes a wide [`synthetic_portfolio.csv`](data/synthetic_portfolio.csv) for the analysis and a separate [`data.js`](dashboard/data.js) payload for the browser. A smaller [`synthetic_wide.csv`](data/synthetic_wide.csv) provides hand-checkable test cases.

The generated example has 96 orders, six fictional product descriptions and 1,152 positive installment records. Fictional operating groups and applicant attributes support dashboard demonstrations. These values and patterns were designed for the example; they are not an anonymized sample that preserves the real portfolio distribution.

### Stage 5 — Normalize and model

[`analysis/portfolio.py`](analysis/portfolio.py) reads the wide CSV and creates two collections:

1. **Orders:** the identifier, product, repayment plan, contractual amount and scheduled upfront amount for each loaded order.
2. **Installments:** the order identifier, sequence position, due date, scheduled amount, reported allocation and paid flag for each positive scheduled installment.

[`sql/schema.sql`](sql/schema.sql) defines a matching two-table SQLite model. `orders.order_id` is the declared primary key. The installment primary key combines `order_id` and `position`, and `installments.order_id` references the order. One order can have zero or many loaded installments; each loaded installment references one order when foreign-key enforcement is enabled.

Money is converted from major currency units to integer **pesewas**—100 pesewas per GHS—using Python's decimal arithmetic. Summing integer minor units avoids binary floating-point accumulation errors. The model retains missing amounts as missing; the portfolio totals use zero for missing credit only while producing an observed sum, which is not proof that a missing contractual value was zero.

### Stage 6 — Define the measures

For the example, the reporting snapshot is **9 June 2026**. Other dates can be passed to the analysis scripts with `--as-of`.

| Measure | Population and calculation | Interpretation |
| --- | --- | --- |
| Loaded orders | Number of order rows read | Validate unique IDs before calling this a unique-order count. |
| Product types | Distinct recorded product descriptions | Labels are not a verified product master. |
| Contractual value | Sum of observed `credit_cents` across orders | Scheduled contractual value, not capital advanced or profit. |
| Strict due | Positive installments with valid due dates **before** the snapshot | Installments due on the snapshot date are excluded. |
| Strict overdue | Strict-due installments whose paid flag is `FALSE` | A count of deadlines, not a count of customers. |
| Affected orders | Distinct order IDs with at least one strict-overdue installment | One order can contain several overdue installments. |
| Gross overdue | Sum of scheduled value on strict-overdue installments | Face value before reported allocations. |
| Reported overdue allocations | Observed reported allocations on those installments | Source-reported amounts, not independently verified cash. |
| Scheduled overdue remainder | Gross overdue minus reported overdue allocations | Arithmetic remainder, not a confirmed collectible balance. |
| Completion through date | Marked-paid installments due **on or before** the snapshot divided by all installments due through it | The date boundary and denominator differ from strict overdue; status alone does not establish payment timing. |

Completion can also be measured by scheduled value rather than installment count. The two percentages answer different questions: a small number of higher-value installments can affect the value measure more than the count measure. Missing or unknown paid flags remain in the SQL through-date denominator and are not counted as `TRUE`.

Future obligations need the same care. The [SQL monthly schedule](sql/analysis.sql) groups **all** installments due after the snapshot, regardless of paid status. The dashboard finance workspace focuses on **unpaid** future installments and its 7-, 14- and 30-day windows; those windows overlap. The Portfolio Metrics future-schedule summary uses all future installments. A schedule is not a forecast of cash receipts.

### Stage 7 — Analyze with SQL

[`analysis/report_sql.py`](analysis/report_sql.py) loads the normalized collections into an in-memory SQLite database and runs the [analytical queries](sql/analysis.sql). The queries demonstrate joins between orders and installments, grouped counts and sums, a `RANK()` window function for product contractual value, a strict-overdue analysis by plan, through-date completion and a monthly future schedule.

Brand names are inferred from the beginning of product descriptions using an explicit mapping. The SQL query keeps unmatched labels under `Unmapped`; an inference should not be treated as a verified product attribute. Product, plan and order summaries use different groupings, so their counts should not be added together as if they were independent portfolios.

### Stage 8 — Adapt the existing dashboard

The public project retains the existing light-mode HTML/JavaScript dashboard design and adapts it to generated records. Its workspaces cover the executive overview, Portfolio Metrics, collections, credit and repayment, products and brands, operations, finance and cash planning, data quality, repayment explorer, calculation reference and user guide.

Users can filter the business workspaces, inspect tables and export matching records. Order and due-date filters have different scopes: a due-date filter restricts installment metrics, while order counts and recorded contractual values still refer to selected orders. Portfolio Metrics and the calculation reference show the complete synthetic portfolio, independent of global filters. The public calculation reference contains five synthetic tables; it is not a copy of the full private reference.

The current demo's payment statuses are generated as boolean values for the dashboard. Its dashboard logic uses those booleans; it is not a general-purpose parser for arbitrary unknown source flags. Do not load private records into the publicly hosted JavaScript assets.

### Stage 9 — Read the synthetic example

All numbers in this section are **synthetic**, at the illustrative snapshot of 9 June 2026:

| Example measure | Generated result |
| --- | ---: |
| Financing orders | 96 |
| Contractual value | GHS 158,400 |
| Scheduled installments | 1,152 |
| Installments due before the snapshot | 789 |
| Strict-overdue installments | 153 |
| Orders with at least one strict-overdue installment | 75 |
| Gross overdue scheduled value | GHS 16,240 |
| Installments due through the snapshot marked paid | 638 of 795 |
| Scheduled value after the snapshot | GHS 43,080 |

In this generated example, the 22 highest-exposure orders among the 75 affected orders account for 50.99% of gross overdue value. This illustrates a way to prioritize **reconciliation**, not a guarantee of recovery or a verified balance to request. The generated future value is the full post-snapshot schedule, not a forecast.

### Stage 10 — Validate the work

The test suite includes a small fixture with known totals, a strict-date boundary check and database constraint checks. It compares modeled order and installment fields in the synthetic CSV with the generated dashboard payload, and checks selected aggregate results across Python and SQL. The generator was also run twice and its output hashes compared.

Selected core measures from the private source were reconciled locally against the supplied calculation evidence and metrics reference. The matched measures and their limits are recorded in [validation and limitations](docs/validation.md). This was not a verification of every original report, classification or Power BI measure.

The standalone Playwright suite passed navigation, chart, filter, order-lookup, reference-search and CSV-export checks. Its temporary test screenshots were written outside the repository. The checked-in gallery was captured separately through the available browser's Playwright locator and screenshot interfaces. Targeted privacy scans checked selected original identifiers, file hashes and common credential patterns; such checks reduce risk but cannot prove that all possible sensitive information is absent.

### Stage 11 — Publish the public-safe portfolio

The repository contains the generated dataset, public analysis code, adapted dashboard, documentation, tests and screenshot gallery. The submitted PBIX is available separately in `power-bi/`. The standalone source CSV and supporting reports remain private. GitHub Pages serves the static project files, and the README links to the [live synthetic dashboard](https://raskolnikov10884498.github.io/device-financing-portfolio-analytics/dashboard/).

Pages is a file-hosting service in this design. It is not a live transaction database, a payment service or a backend for customer accounts. Git history and proposed files should be reviewed before publishing future changes.

### Stage 12 — Turn analysis into responsible action

For a real operational portfolio, the next steps would depend on validated current records:

- Reconcile balances and payment evidence before communicating an amount due.
- Use concentration to choose records for investigation, not to assume recoverability.
- Compare plan or product rates alongside their denominators, portfolio mix and follow-up periods.
- Resolve missing or inconsistent dates, product details and operating assignments before drawing conclusions about a group or employee.
- Add verified receipts, opening cash, expenses, commitments and expected timing before preparing a cash forecast.

These are analytical recommendations, not outcomes established by the synthetic demo. The public implementation does not independently verify cash, current debt, funding cost, product profit or the full original Power BI model.

### Skills demonstrated

The project demonstrates wide-to-long data preparation, Python scripting, relational modelling, SQL joins and window functions, financial measure design, data-quality reasoning, dashboard adaptation, browser-based visual analysis, testing, privacy-aware publication and technical communication. The diagrams and [field-level dictionary](#data-dictionary-and-relationship-diagram) show how those pieces fit together without exposing the original records.

---

## Data dictionary and relationship diagram

This dictionary describes the **implemented public Python/SQLite model**, not every field in the private assessment or Power BI file. See [`sql/schema.sql`](sql/schema.sql), [`analysis/portfolio.py`](analysis/portfolio.py) and the [architecture guide](#architecture-and-data-flow) for the executable definitions and flow.

Amounts in fields ending `_cents` are integer pesewas: divide by 100 to obtain GHS. The example dataset is fictional.

### Grain and relationship

An order is a financing agreement. A loaded installment is one positive scheduled amount at a particular position within an order. One order can have zero or many loaded installments; each installment has one parent order when SQLite foreign-key enforcement is on. The parent key is `orders.order_id`; the installment key is the combination of `order_id` and `position`.

```mermaid
erDiagram
    ORDERS ||--o{ INSTALLMENTS : has
    ORDERS {
        TEXT order_id PK "Financing order ID"
        TEXT product "Recorded product description"
        TEXT plan "Repayment plan"
        INTEGER credit_cents "Contractual value in pesewas"
        INTEGER upfront_cents "Scheduled upfront in pesewas"
    }
    INSTALLMENTS {
        TEXT order_id PK, FK "References orders"
        INTEGER position PK "Installment sequence"
        TEXT due_date "ISO date or missing"
        INTEGER scheduled_cents "Positive scheduled amount"
        INTEGER reported_paid_cents "Reported allocation or missing"
        TEXT paid_flag "Source payment-status flag"
    }
```

### Orders

| Field | SQLite declaration | Source / derivation | Meaning and handling |
| --- | --- | --- | --- |
| `order_id` | `TEXT PRIMARY KEY` | `order_sr_id`, stripped of surrounding whitespace | Financing order identifier. The loader does not validate non-empty IDs; SQLite's declared text primary key is not written with a separate `NOT NULL` constraint. Validate identifiers and uniqueness at ingestion. |
| `product` | `TEXT NOT NULL` | `device`, stripped | Recorded product description; an empty string is still possible. It is not a verified product master key. |
| `plan` | `TEXT NOT NULL` | `plan_type`, stripped | Source repayment-plan label; an empty string is still possible. |
| `credit_cents` | `INTEGER`, nullable | `total_credit_amount` converted to pesewas | Contractual value. Missing or unparseable input becomes `NULL`; the Python portfolio sum treats missing as zero only for the observed sum. |
| `upfront_cents` | `INTEGER`, nullable | `upfront_amount` converted to pesewas | Scheduled upfront contribution, not independently verified cash received. |

The loader uses `Decimal` to convert a parseable amount to integer pesewas. Values with more than two decimal places are quantized to a whole pesewa using the decimal context's rounding; review source precision before using the code with new data.

### Installments

| Field | SQLite declaration | Source / derivation | Meaning and handling |
| --- | --- | --- | --- |
| `order_id` | `TEXT NOT NULL`, composite primary key and foreign key | Parent `order_sr_id` | Links to `orders.order_id`. |
| `position` | `INTEGER NOT NULL`, composite primary key | Repeated installment column group | Sequence number within an order; the current loader checks positions 1 through 120. |
| `due_date` | `TEXT`, nullable | Parsed installment due-date field | ISO `YYYY-MM-DD`. Missing or unparseable `MM/DD/YYYY` input becomes `NULL` and is excluded from date comparisons. |
| `scheduled_cents` | `INTEGER NOT NULL CHECK(scheduled_cents > 0)` | Installment amount converted to pesewas | Positive scheduled face value. A missing, unparseable, zero or negative amount is not loaded as an installment. |
| `reported_paid_cents` | `INTEGER`, nullable | Installment paid-amount field converted to pesewas | Reported allocation; it is not independently verified cash. `NULL` remains distinct from zero in the loaded model. |
| `paid_flag` | `TEXT NOT NULL` | Installment `is_paid`, stripped and uppercased | May be `TRUE`, `FALSE`, blank or another source value. Strict overdue in Python/SQL requires exactly `FALSE`; the schema does not restrict the allowed strings. |

The composite key prevents two rows with the same order and position in SQLite. An `INTEGER` position is not constrained by the schema to 1–120; that range comes from the current loader.

### Wide-to-long mapping

For positions 1–20 the loader looks for word prefixes such as `first_installment_amount` and `second_installment_amount`. For positions 21–120 it uses source-style prefixes such as `21th_installment_amount`. The matching `_due_date`, `_paid_amount` and `_is_paid` fields become the same installment row. Missing matching columns are treated as blank. Full-payment dates exist in the generated wide CSV, but the public SQLite normalizer does **not** load them.

| Wide input | Normalized output |
| --- | --- |
| `order_sr_id`, `device`, `plan_type` | `orders.order_id`, `product`, `plan` |
| `total_credit_amount`, `upfront_amount` | `credit_cents`, `upfront_cents` after conversion |
| Each positive `<prefix>_installment_amount` | One installment row with `position` and `scheduled_cents` |
| Corresponding `<prefix>_installment_due_date` | `due_date`, if parsed |
| Corresponding `<prefix>_installment_paid_amount` | `reported_paid_cents`, if parsed |
| Corresponding `<prefix>_installment_is_paid` | `paid_flag` |

### Dashboard-only fields

The generator also creates [`dashboard/data.js`](dashboard/data.js). It is a browser payload, not a third SQLite table. Order objects include `id`, `device`, `plan`, `start`, `credit` and `upfront`; dashboard `credit` and `upfront` are in pesewas. Fictional `income` and `savings` are generated in GHS, while `agent`, `store`, `manager`, `age` and review flags support interface examples. Some source-related fields are deliberately missing or empty in the demo.

Each dashboard installment is an array: `[order index, due date, scheduled pesewas, paid indicator, reported allocation in pesewas or null, full-payment date or null, position, pre-start indicator]`. The order index points into the generated dashboard order array. The `paid` indicator in this generated payload is `1` or `0`; it is distinct from the SQLite text flag. These arrays also contain synthetic full-payment dates, which are not included in the SQLite model.

The [synthetic consistency tests](tests/test_synthetic_consistency.py) compare the modeled order fields and installment identifiers, positions, dates, amounts, allocations and paid statuses across the CSV and dashboard payload. They do not claim to compare every dashboard-only attribute.

### Measures and missing values

Strict overdue requires a valid due date before the reporting date and a `FALSE` paid flag in Python/SQL. Due-through completion includes the reporting date. Missing dates do not enter either date-based population. Reported allocations are not verified receipts, and the arithmetic overdue remainder is not a confirmed debt. See the [walkthrough](#stage-6--define-the-measures) for denominators and the distinction between future schedules and unpaid cash-planning views.

---

## Architecture and data flow

These diagrams describe the project as implemented. The web dashboard uses invented data. The submitted Power BI report contains its own assessment model and runs independently. GitHub Pages serves static files and is not a live financial system. For the project narrative see the [walkthrough](#project-walkthrough-from-assessment-to-public-portfolio), and for field-level definitions see the [data dictionary](#data-dictionary-and-relationship-diagram).

### 1. From source review to reproducible analysis

The private materials are reviewed to understand the business problem, source structure and calculation definitions. They are not copied into the public dataset. The synthetic generator writes a wide CSV; the Python normalizer reads it and produces order and installment collections. Python calculates core totals, while the SQL runner loads the same collections into an **in-memory** SQLite database for its queries.

```mermaid
flowchart TD
    subgraph PRIVATE["Private review boundary"]
        A["Assessment CSV,<br/>reports and evidence"]
        B["Review grain, definitions<br/>and data quality"]
        A --> B
    end
    subgraph PUBLIC["Public portfolio boundary"]
        C["Synthetic design and<br/>deterministic generator"]
        D["Synthetic wide CSV"]
        E["Python normalizer"]
        F["Order and installment<br/>collections"]
        G["Python core totals"]
        H["In-memory SQLite<br/>schema and SQL queries"]
        I["Tests, interpretation<br/>and documentation"]
        C --> D --> E --> F
        F --> G --> I
        F --> H --> I
    end
    B -. "informs structure and definitions;<br/>no private rows are copied" .-> C
```

The arrow from private review to synthetic design represents understanding, not a data transfer. [`generate_synthetic.py`](scripts/generate_synthetic.py) does not read the private dataset. The earlier Power BI documentation describes additional entities; the public SQLite implementation contains only `orders` and `installments`.

### 2. Static dashboard and publication

The generator writes two public outputs from the same invented orders and schedules: the wide CSV for analysis and `dashboard/data.js` for the browser. The browser loads the adapted HTML, bundled Plotly code, dashboard logic and synthetic payload. The metrics payload is derived in the browser from the same dashboard data. Filters and charts run client-side; downloads contain generated records. There is no application server or customer database behind the live demo.

```mermaid
flowchart TD
    GEN["Deterministic<br/>synthetic generator"]
    CSV["Synthetic wide CSV<br/>for analysis"]
    DATA["dashboard/data.js<br/>fictional records"]
    REPO["Public GitHub repository<br/>main branch"]
    PAGES["GitHub Pages<br/>static file hosting"]
    HTML["Dashboard HTML and<br/>bundled Plotly"]
    LOGIC["Dashboard and<br/>metrics JavaScript"]
    HOSTDATA["Hosted data.js"]
    DERIVED["Synthetic reference<br/>metrics"]
    BROWSER["Browser: filters, charts,<br/>tables and CSV export"]
    GEN --> CSV
    GEN --> DATA
    CSV --> REPO
    DATA --> REPO
    REPO --> PAGES
    PAGES --> HTML --> BROWSER
    PAGES --> LOGIC --> BROWSER
    PAGES --> HOSTDATA --> BROWSER
    HOSTDATA --> DERIVED --> BROWSER
    LOGIC --> DERIVED
```

The dashboard data file is deliberately public. Replacing it with private records would expose them to anyone who can load the site. The root `index.html` sends visitors to the dashboard path; it is an entry point, not a second dashboard.

### 3. Validation and privacy boundaries

The project has two different validation contexts. A targeted comparison used the private evidence locally to check selected core calculations; that evidence was not copied into the public repository. Separately, tests compare modeled fields from the generated CSV with the generated dashboard payload and reconcile selected synthetic totals across Python and SQL. Browser checks exercise the interface.

```mermaid
flowchart LR
    subgraph PRIVATE_CHECK["Private, targeted comparison"]
        SRC["Private source CSV"] --> CALC["Python and SQLite<br/>selected calculations"]
        EVID["Private calculation workbook<br/>and metrics reference"] --> COMP["Compare selected<br/>core measures"]
        CALC --> COMP
    end
    subgraph SYNTHETIC_CHECK["Public synthetic checks"]
        WIDE["Synthetic wide CSV"] --> PY["Python normalizer<br/>and totals"]
        WIDE --> MATCH["Compare modeled<br/>CSV and payload fields"]
        PAYLOAD["Synthetic dashboard payload"] --> MATCH
        PY --> SQL["SQLite queries and<br/>aggregate reconciliation"]
        PAYLOAD --> UI["Dashboard browser checks"]
        UI --> GALLERY["Checked-in browser<br/>screenshot gallery"]
        UI --> PW["Standalone Playwright suite<br/>and temporary screenshots"]
    end
```

The checked-in gallery was captured with the available browser's Playwright locator and screenshot interfaces. The standalone Playwright suite was also run, with its temporary test captures written outside the repository. The private comparison is intentionally limited; it does not validate every original report or Power BI measure. Selected identifier, source-file-hash and credential-pattern scans were performed before publication, but a targeted scan cannot establish that all conceivable sensitive details are absent. See [validation and limitations](docs/validation.md) for the scope of the checks.

### How the diagrams connect

The first diagram shows how a wide schedule becomes a reproducible analytical model. The second shows that the public dashboard consumes its generated JavaScript payload in the browser, rather than querying the in-memory SQLite database. The third separates private evidence checks from synthetic and browser checks. In particular, the public dashboard and its screenshots should never be treated as evidence of actual SAMETRO results.
