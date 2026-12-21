# Architecture and data flow

These diagrams describe the project as implemented. The web dashboard uses invented data. The submitted Power BI report contains its own assessment model and runs independently. GitHub Pages serves static files and is not a live financial system. For the project narrative see the [walkthrough](project-walkthrough.md), and for field-level definitions see the [data dictionary](data-dictionary.md).

## 1. From source review to reproducible analysis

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

The arrow from private review to synthetic design represents understanding, not a data transfer. [`generate_synthetic.py`](../scripts/generate_synthetic.py) does not read the private dataset. The earlier Power BI documentation describes additional entities; the public SQLite implementation contains only `orders` and `installments`.

## 2. Static dashboard and publication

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

## 3. Validation and privacy boundaries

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

The checked-in gallery was captured with the available browser's Playwright locator and screenshot interfaces. The standalone Playwright suite was also run, with its temporary test captures written outside the repository. The private comparison is intentionally limited; it does not validate every original report or Power BI measure. Selected identifier, source-file-hash and credential-pattern scans were performed before publication, but a targeted scan cannot establish that all conceivable sensitive details are absent. See [validation and limitations](validation.md) for the scope of the checks.

## How the diagrams connect

The first diagram shows how a wide schedule becomes a reproducible analytical model. The second shows that the public dashboard consumes its generated JavaScript payload in the browser, rather than querying the in-memory SQLite database. The third separates private evidence checks from synthetic and browser checks. In particular, the public dashboard and its screenshots should never be treated as evidence of actual SAMETRO results.
