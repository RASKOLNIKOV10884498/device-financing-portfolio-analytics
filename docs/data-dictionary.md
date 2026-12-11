# Data dictionary and relationship diagram

This dictionary describes the **implemented public Python/SQLite model**, not every field in the private assessment or Power BI file. See [`sql/schema.sql`](../sql/schema.sql), [`analysis/portfolio.py`](../analysis/portfolio.py) and the [architecture guide](architecture.md) for the executable definitions and flow.

Amounts in fields ending `_cents` are integer pesewas: divide by 100 to obtain GHS. The example dataset is fictional.

## Grain and relationship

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

## Orders

| Field | SQLite declaration | Source / derivation | Meaning and handling |
| --- | --- | --- | --- |
| `order_id` | `TEXT PRIMARY KEY` | `order_sr_id`, stripped of surrounding whitespace | Financing order identifier. The loader does not validate non-empty IDs; SQLite's declared text primary key is not written with a separate `NOT NULL` constraint. Validate identifiers and uniqueness at ingestion. |
| `product` | `TEXT NOT NULL` | `device`, stripped | Recorded product description; an empty string is still possible. It is not a verified product master key. |
| `plan` | `TEXT NOT NULL` | `plan_type`, stripped | Source repayment-plan label; an empty string is still possible. |
| `credit_cents` | `INTEGER`, nullable | `total_credit_amount` converted to pesewas | Contractual value. Missing or unparseable input becomes `NULL`; the Python portfolio sum treats missing as zero only for the observed sum. |
| `upfront_cents` | `INTEGER`, nullable | `upfront_amount` converted to pesewas | Scheduled upfront contribution, not independently verified cash received. |

The loader uses `Decimal` to convert a parseable amount to integer pesewas. Values with more than two decimal places are quantized to a whole pesewa using the decimal context's rounding; review source precision before using the code with new data.

## Installments

| Field | SQLite declaration | Source / derivation | Meaning and handling |
| --- | --- | --- | --- |
| `order_id` | `TEXT NOT NULL`, composite primary key and foreign key | Parent `order_sr_id` | Links to `orders.order_id`. |
| `position` | `INTEGER NOT NULL`, composite primary key | Repeated installment column group | Sequence number within an order; the current loader checks positions 1 through 120. |
| `due_date` | `TEXT`, nullable | Parsed installment due-date field | ISO `YYYY-MM-DD`. Missing or unparseable `MM/DD/YYYY` input becomes `NULL` and is excluded from date comparisons. |
| `scheduled_cents` | `INTEGER NOT NULL CHECK(scheduled_cents > 0)` | Installment amount converted to pesewas | Positive scheduled face value. A missing, unparseable, zero or negative amount is not loaded as an installment. |
| `reported_paid_cents` | `INTEGER`, nullable | Installment paid-amount field converted to pesewas | Reported allocation; it is not independently verified cash. `NULL` remains distinct from zero in the loaded model. |
| `paid_flag` | `TEXT NOT NULL` | Installment `is_paid`, stripped and uppercased | May be `TRUE`, `FALSE`, blank or another source value. Strict overdue in Python/SQL requires exactly `FALSE`; the schema does not restrict the allowed strings. |

The composite key prevents two rows with the same order and position in SQLite. An `INTEGER` position is not constrained by the schema to 1–120; that range comes from the current loader.

## Wide-to-long mapping

For positions 1–20 the loader looks for word prefixes such as `first_installment_amount` and `second_installment_amount`. For positions 21–120 it uses source-style prefixes such as `21th_installment_amount`. The matching `_due_date`, `_paid_amount` and `_is_paid` fields become the same installment row. Missing matching columns are treated as blank. Full-payment dates exist in the generated wide CSV, but the public SQLite normalizer does **not** load them.

| Wide input | Normalized output |
| --- | --- |
| `order_sr_id`, `device`, `plan_type` | `orders.order_id`, `product`, `plan` |
| `total_credit_amount`, `upfront_amount` | `credit_cents`, `upfront_cents` after conversion |
| Each positive `<prefix>_installment_amount` | One installment row with `position` and `scheduled_cents` |
| Corresponding `<prefix>_installment_due_date` | `due_date`, if parsed |
| Corresponding `<prefix>_installment_paid_amount` | `reported_paid_cents`, if parsed |
| Corresponding `<prefix>_installment_is_paid` | `paid_flag` |

## Dashboard-only fields

The generator also creates [`dashboard/data.js`](../dashboard/data.js). It is a browser payload, not a third SQLite table. Order objects include `id`, `device`, `plan`, `start`, `credit` and `upfront`; dashboard `credit` and `upfront` are in pesewas. Fictional `income` and `savings` are generated in GHS, while `agent`, `store`, `manager`, `age` and review flags support interface examples. Some source-related fields are deliberately missing or empty in the demo.

Each dashboard installment is an array: `[order index, due date, scheduled pesewas, paid indicator, reported allocation in pesewas or null, full-payment date or null, position, pre-start indicator]`. The order index points into the generated dashboard order array. The `paid` indicator in this generated payload is `1` or `0`; it is distinct from the SQLite text flag. These arrays also contain synthetic full-payment dates, which are not included in the SQLite model.

The [synthetic consistency tests](../tests/test_synthetic_consistency.py) compare the modeled order fields and installment identifiers, positions, dates, amounts, allocations and paid statuses across the CSV and dashboard payload. They do not claim to compare every dashboard-only attribute.

## Measures and missing values

Strict overdue requires a valid due date before the reporting date and a `FALSE` paid flag in Python/SQL. Due-through completion includes the reporting date. Missing dates do not enter either date-based population. Reported allocations are not verified receipts, and the arithmetic overdue remainder is not a confirmed debt. See the [walkthrough](project-walkthrough.md#stage-6--define-the-measures) for denominators and the distinction between future schedules and unpaid cash-planning views.
