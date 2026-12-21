# Project walkthrough: from assessment to public portfolio

This guide follows the device-financing analysis from its business question to the published demonstration. It explains the decisions behind the Python, SQL and dashboard work, and where the evidence stops. For a concise introduction, start with the [README](../README.md); for fields and relationships, see the [data dictionary](data-dictionary.md); for the system view, see the [architecture diagrams](architecture.md).

> **Public-data boundary:** the dashboard and numerical examples in this repository are generated, fictional data. They do not report SAMETRO business performance. The separate Power BI download contains the original assessment model. The source CSV and supporting documents remain private.

## The business problem

A device-financing agreement can contain an upfront contribution and many installments, each with its own due date, scheduled value, payment status and reported allocation. A manager needs to understand both the size of the financing book and the state of its repayment schedule: which products are represented, which obligations are overdue, where overdue value is concentrated and what is scheduled next.

These questions are easy to misinterpret if their populations are not stated. An **order** is a financing agreement; an **installment** is one scheduled payment. The share of orders with at least one overdue installment is different from the share of installments overdue. A paid-status flag and a reported allocation are also not the same thing as a reconciled receipt in a transaction ledger.

## Stage 1 — Review the assessment

The original assessment materials included a wide CSV, a Power BI file, data-quality documentation, and a final submission containing an HTML dashboard, reports, calculation evidence and a metrics reference. The review established the source structure, the reporting date, the intended business questions and the definitions used by the existing analysis. It also identified information that should remain private.

The Power BI package and report structure were inspected, while the accompanying documentation described financing, customer, installment and date entities. The embedded model calculations were not independently decoded in full. The public Python/SQLite implementation described below is a narrower, reproducible model of orders and installments; it should not be presented as a complete reconstruction of the Power BI model.

## Stage 2 — Understand the source grain

The original extract was organized at the order level: one row represented a financing order, while repeated column groups represented the first, second and later installments. A group could include a scheduled amount, due date, reported paid amount, paid flag and full-payment date.

This **wide** arrangement is convenient for viewing one agreement but makes installment-level questions harder. To calculate the number or value overdue, an analyst must inspect many repeated groups consistently. Once those groups are reshaped, order values must not be added once per installment, or the contractual total will be overstated. Date boundaries also need explicit definitions: a payment due before the snapshot is a different population from one due on or before it.

The public normalizer reads positive scheduled installment amounts into a **long** representation: one row per order and installment position. The order record is retained separately so order-level values can be aggregated at their own grain.

## Stage 3 — Assess data quality

The supplied assessment documentation described missing device-model information, mixed and incomplete dates, incomplete identifiers, and unusual applicant values requiring investigation. These observations informed the design; the public data does not reproduce the private records or every source-quality problem.

The public normalizer parses simple `MM/DD/YYYY` dates into ISO dates. An absent or unparseable due date becomes missing and is excluded from date-based measures. Multiple dates or other malformed values are not resolved automatically. A paid flag is stripped and uppercased; only an explicit `FALSE` qualifies as unpaid for the Python and SQL strict-overdue calculation. An unknown or blank flag is not automatically treated as unpaid there.

A missing reported allocation contributes zero to the **observed allocation sum**. That convention permits the arithmetic to run; it does not establish that the customer paid nothing. Duplicate IDs, unexpected flags, unusually large allocations and conflicting dates require separate review before using the approach on another dataset. The SQLite schema rejects duplicate order keys and duplicate order/position pairs, but the Python totals function itself counts loaded rows; input uniqueness should therefore be checked before treating a count as a count of unique agreements.

## Stage 4 — Create a public-safe example

The deterministic generator, [`scripts/generate_synthetic.py`](../scripts/generate_synthetic.py), creates invented orders, products, repayment schedules and dashboard attributes. It does not read the private CSV. It writes a wide [`synthetic_portfolio.csv`](../data/synthetic_portfolio.csv) for the analysis and a separate [`data.js`](../dashboard/data.js) payload for the browser. A smaller [`synthetic_wide.csv`](../data/synthetic_wide.csv) provides hand-checkable test cases.

The generated example has 96 orders, six fictional product descriptions and 1,152 positive installment records. Fictional operating groups and applicant attributes support dashboard demonstrations. These values and patterns were designed for the example; they are not an anonymized sample that preserves the real portfolio distribution.

## Stage 5 — Normalize and model

[`analysis/portfolio.py`](../analysis/portfolio.py) reads the wide CSV and creates two collections:

1. **Orders:** the identifier, product, repayment plan, contractual amount and scheduled upfront amount for each loaded order.
2. **Installments:** the order identifier, sequence position, due date, scheduled amount, reported allocation and paid flag for each positive scheduled installment.

[`sql/schema.sql`](../sql/schema.sql) defines a matching two-table SQLite model. `orders.order_id` is the declared primary key. The installment primary key combines `order_id` and `position`, and `installments.order_id` references the order. One order can have zero or many loaded installments; each loaded installment references one order when foreign-key enforcement is enabled.

Money is converted from major currency units to integer **pesewas**—100 pesewas per GHS—using Python's decimal arithmetic. Summing integer minor units avoids binary floating-point accumulation errors. The model retains missing amounts as missing; the portfolio totals use zero for missing credit only while producing an observed sum, which is not proof that a missing contractual value was zero.

## Stage 6 — Define the measures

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

Future obligations need the same care. The [SQL monthly schedule](../sql/analysis.sql) groups **all** installments due after the snapshot, regardless of paid status. The dashboard finance workspace focuses on **unpaid** future installments and its 7-, 14- and 30-day windows; those windows overlap. The Portfolio Metrics future-schedule summary uses all future installments. A schedule is not a forecast of cash receipts.

## Stage 7 — Analyze with SQL

[`analysis/report_sql.py`](../analysis/report_sql.py) loads the normalized collections into an in-memory SQLite database and runs the [analytical queries](../sql/analysis.sql). The queries demonstrate joins between orders and installments, grouped counts and sums, a `RANK()` window function for product contractual value, a strict-overdue analysis by plan, through-date completion and a monthly future schedule.

Brand names are inferred from the beginning of product descriptions using an explicit mapping. The SQL query keeps unmatched labels under `Unmapped`; an inference should not be treated as a verified product attribute. Product, plan and order summaries use different groupings, so their counts should not be added together as if they were independent portfolios.

## Stage 8 — Adapt the existing dashboard

The public project retains the existing light-mode HTML/JavaScript dashboard design and adapts it to generated records. Its workspaces cover the executive overview, Portfolio Metrics, collections, credit and repayment, products and brands, operations, finance and cash planning, data quality, repayment explorer, calculation reference and user guide.

Users can filter the business workspaces, inspect tables and export matching records. Order and due-date filters have different scopes: a due-date filter restricts installment metrics, while order counts and recorded contractual values still refer to selected orders. Portfolio Metrics and the calculation reference show the complete synthetic portfolio, independent of global filters. The public calculation reference contains five synthetic tables; it is not a copy of the full private reference.

The current demo's payment statuses are generated as boolean values for the dashboard. Its dashboard logic uses those booleans; it is not a general-purpose parser for arbitrary unknown source flags. Do not load private records into the publicly hosted JavaScript assets.

## Stage 9 — Read the synthetic example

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

## Stage 10 — Validate the work

The test suite includes a small fixture with known totals, a strict-date boundary check and database constraint checks. It compares modeled order and installment fields in the synthetic CSV with the generated dashboard payload, and checks selected aggregate results across Python and SQL. The generator was also run twice and its output hashes compared.

Selected core measures from the private source were reconciled locally against the supplied calculation evidence and metrics reference. The matched measures and their limits are recorded in [validation and limitations](validation.md). This was not a verification of every original report, classification or Power BI measure.

The standalone Playwright suite passed navigation, chart, filter, order-lookup, reference-search and CSV-export checks. Its temporary test screenshots were written outside the repository. The checked-in gallery was captured separately through the available browser's Playwright locator and screenshot interfaces. Targeted privacy scans checked selected original identifiers, file hashes and common credential patterns; such checks reduce risk but cannot prove that all possible sensitive information is absent.

## Stage 11 — Publish the public-safe portfolio

The repository contains the generated dataset, public analysis code, adapted dashboard, documentation, tests and screenshot gallery. The submitted PBIX is available separately in `power-bi/`. The standalone source CSV and supporting reports remain private. GitHub Pages serves the static project files, and the README links to the [live synthetic dashboard](https://raskolnikov10884498.github.io/device-financing-portfolio-analytics/dashboard/).

Pages is a file-hosting service in this design. It is not a live transaction database, a payment service or a backend for customer accounts. Git history and proposed files should be reviewed before publishing future changes.

## Stage 12 — Turn analysis into responsible action

For a real operational portfolio, the next steps would depend on validated current records:

- Reconcile balances and payment evidence before communicating an amount due.
- Use concentration to choose records for investigation, not to assume recoverability.
- Compare plan or product rates alongside their denominators, portfolio mix and follow-up periods.
- Resolve missing or inconsistent dates, product details and operating assignments before drawing conclusions about a group or employee.
- Add verified receipts, opening cash, expenses, commitments and expected timing before preparing a cash forecast.

These are analytical recommendations, not outcomes established by the synthetic demo. The public implementation does not independently verify cash, current debt, funding cost, product profit or the full original Power BI model.

## Skills demonstrated

The project demonstrates wide-to-long data preparation, Python scripting, relational modelling, SQL joins and window functions, financial measure design, data-quality reasoning, dashboard adaptation, browser-based visual analysis, testing, privacy-aware publication and technical communication. The diagrams and [field-level dictionary](data-dictionary.md) show how those pieces fit together without exposing the original records.
