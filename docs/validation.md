# Validation and limitations

## Private evidence reconciliation

The supplied assessment CSV, calculation workbook and metrics reference were inspected locally and remain outside this repository. At the reference date of 9 June 2026, the Python normalizer matched the workbook's portfolio order and product counts, contractual value, positive installment count, strict-due and strict-overdue counts, affected-order count, gross overdue and reported overdue allocations. SQLite matched the same core aggregates and the reference's due-through count, marked-paid count, due-through scheduled value and marked-paid scheduled value. No difference was found among those checked measures.

This is a targeted comparison, not a validation of every calculation, report, Power BI measure or operational classification in the assessment. The PBIX package and report structure were inspected, but the embedded model calculations were not independently decoded. The full 171-table private reference is intentionally not embedded in the demo: the five synthetic tables are regenerated from the fictional dashboard dataset and are not a substitute for the original reference.

## Synthetic project checks

- Automated Python tests check a small hand-calculated fixture, the strict date boundary, database constraints and reconciliation between Python and SQL.
- Every order and installment in the generated dashboard payload is compared with its counterpart in the synthetic CSV. Aggregate tests cover counts, contractual value, overdue and allocations, completion and future schedules. The generator was run twice with identical SHA-256 hashes for both generated files.
- Browser inspection exercised all eleven workspaces, the four Portfolio Metrics topics, brand filtering and reset, calculation-table search and a CSV export. The charts in the metric topics rendered, and real browser captures were saved after loading the views. The screenshot gallery contains only invented records.
- The standalone Playwright suite passed navigation, chart rendering, filters, order lookup, reference search and CSV export across all workspaces and metric topics. In the development environment, Chromium required a single-process launch because the default launch was denied by the macOS sandbox. Temporary screenshots from the test were written outside the repository; the checked-in gallery was captured using the available browser's Playwright locator and screenshot interfaces.

## Interpretation

Reported allocations and paid flags are not a reconciled transaction ledger. The arithmetic overdue remainder may include source exceptions and is not an approved collection balance. Future scheduled amounts are not verified future receipts. Date parsing in this implementation accepts the source's simple US-style date format; multiple-date and malformed fields require additional review. The synthetic generator provides illustrative coverage and deliberately does not model every data-quality issue or original operational comparison. All displayed fictional values and recommendations are demonstrations rather than findings about SAMETRO.
