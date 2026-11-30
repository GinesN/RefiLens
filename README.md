# RefiLens

**Corporate refinancing and liquidity simulator, built on SEC filings**

[Open the simulator](https://refilens.pages.dev/) · [Follow the Nucor walkthrough](https://refilens.pages.dev/#nucor-walkthrough) · [Compare Nucor and Steel Dynamics](https://refilens.pages.dev/#steel-comparison)

How much cash can a company keep when its debt comes due? RefiLens takes the FY2025 10-K filings of five U.S. industrial companies and shows how operating cash flow, borrowing rates and the share of debt refinanced change year-end cash, and whether a chosen cash reserve still holds.

[![RefiLens public simulator showing Nucor's debt maturities, scenario controls and projected cash](docs/screenshots/public-simulator.jpg)](https://refilens.pages.dev/)

## What it does

- **Reads debt maturities straight from the filing.** Each company has six principal buckets (2026–2030 and "Thereafter"). The "Thereafter" bucket is never spread across years, because the filing does not say when it is due.
- **Projects year-end cash under your assumptions.** Change the refinanced share, the new borrowing rate, the cash the business generates or the issuance fee, and the cash chart is compared with a reference case, with a bridge that explains the difference.
- **Solves for a cash reserve.** Set a minimum cash level and the sensitivity table shows the lowest year-end cash for each combination, plus the smallest whole refinancing percentage that keeps the reserve intact in every year.
- **Compares companies under identical stress.** Nucor and Steel Dynamics run through the same four scenarios.
- **Keeps every figure traceable.** Each number links to its filing, accession number and fiscal period.

## Try the public simulator

1. **Select a company and a maturity year.** The chart shows principal due by year. The selection sets how far the projection runs.
2. **Change the financing assumptions.** Adjust the refinanced share, the new interest rate or operating cash.
3. **Set a cash reserve.** Read the lowest year-end cash and the minimum refinancing needed to hold the reserve.

The [Nucor walkthrough](https://refilens.pages.dev/#nucor-walkthrough) applies four scenarios in order and explains each result as the controls change.

## Findings

### Nucor and Steel Dynamics under the same stress

Nucor starts with nearly three times as much cash as Steel Dynamics. In the **Combined stress** scenario, both companies generate 20% less operating cash and refinance half of their maturing principal at 10%. Their starting positions reverse by the end of 2027.

| USD millions | Nucor | Steel Dynamics |
|---|---:|---:|
| Cash at FY2025 close | 2,260.00 | 769.88 |
| Modeled operating cash after capital spending, 2026–27 | −1,669.60 | 423.20 |
| Projected cash at 2027 close | 162.76 | 996.00 |

Nucor draws on opening cash to cover capital spending while Steel Dynamics generates cash after investing. [Explore the comparison](https://refilens.pages.dev/#steel-comparison).

### Nucor research case: does pausing buybacks protect a USD 500m reserve?

The local research workspace adds a dated Nucor case for 2026–27, starting from the 31 December 2025 balance sheet. Unlike the public scenarios, it repeats the company's dividends and share buybacks as cash uses. It then tests whether pausing buybacks is enough to keep a USD 500m reserve.

| Case | Cash at 2027 close (USD m) |
|---|---:|
| Reference | 606.72 |
| Operating pressure | −883.28 |
| Refinancing pressure | −1,037.27 |
| **Pause buybacks** | **362.74** |

Pausing buybacks preserves USD 1,400m of cash, yet year-end 2027 cash still ends USD 137.3m below the USD 500m reserve. Closing that gap would take about USD 68.6m of extra cash per year in both years, with every other assumption unchanged. A positive cash balance is not the same as meeting a reserve target.

## Data and model

**Coverage:** Nucor, Steel Dynamics, Reliance, Lincoln Electric and Illinois Tool Works, all on the same calendar FY2025 USD reporting period. This gives **65 filing facts** (63 cross-checked between two SEC data sources, 2 source-extracted subtotals) and **30 maturity buckets**. [Coverage and selection criteria](docs/COVERAGE_EXPANSION.md).

**Provenance:** facts come from the SEC EDGAR ticker mapping, submissions, `companyfacts` and the inline XBRL of the filing itself. Raw responses are cached with their URL, SHA-256 hash and retrieval time. Offline snapshots in `fixtures/` make every result reproducible without network access.

**Model:** an annual cash engine written in Python with `Decimal` arithmetic. For each year:

```
refinanced      = scheduled_principal × refinanced_share
repaid_in_cash  = scheduled_principal − refinanced
interest_change = refinanced × new_rate − scheduled_principal × old_rate
closing_cash    = opening_cash + operating_cash − capex − other_uses
                  − scheduled_principal + refinanced − fees − cumulative_interest_change
shortfall       = max(0, reserve − closing_cash)
```

Reported operating cash flow already includes historical interest, so only the *change* in interest is deducted. [Model specification](docs/LIQUIDITY_MODEL.md) · [Financial methodology](docs/FINANCIAL_METHODOLOGY.md) · [Stress scenarios](docs/STRESS_SCENARIOS.md).

## How it runs

| Component | Implementation |
|---|---|
| Public simulator | `site/` runs the same Python `Decimal` model in the browser through Pyodide in a web worker, so there is no server to call. Hosted on Cloudflare Pages. |
| Research workspace | `apps/web/` is a Next.js and TypeScript interface. `services/api/` is a FastAPI service with SQLAlchemy, Alembic migrations, SEC ingestion and the shared model. |
| Evidence | `fixtures/` holds filing snapshots. `scripts/` holds setup, audit and export tools. `docs/` holds definitions, sources and validation results. |

The browser never calculates finance on its own: the web interface only displays results produced by the Python model. [Architecture](docs/ARCHITECTURE.md).

## Quality checks

The 17 November 2026 validation run passed **118 backend tests, 11 frontend tests and 39 browser workflows** (Chromium desktop and mobile, plus WebKit), together with `ruff`, `mypy`, ESLint, TypeScript and the production build. GitHub Actions runs the checks on every push. [Validation report](docs/VALIDATION_REPORT.md).

[![Checks](https://github.com/GinesN/RefiLens/actions/workflows/ci.yml/badge.svg)](https://github.com/GinesN/RefiLens/actions/workflows/ci.yml)

## Run it locally

Requires Python 3.12+, Node 22+ and pnpm. From the repository root:

```sh
./scripts/setup.sh   # installs dependencies and loads the offline filing snapshots
./scripts/dev.sh     # web at http://localhost:3000, API docs at http://127.0.0.1:8000/docs
```

[Local workspace guide](docs/LOCAL_WORKSPACE.md) · [Contribution guide](CONTRIBUTING.md)

## Scope and limitations

- Five issuers and one fiscal year (FY2025), by design: reliable, comparable data over wide coverage.
- Scenario inputs are illustrative assumptions, not forecasts, market rates or issuer coupons. The tool does not estimate default probability, credit ratings or whether financing would be available.
- Annual closing balances only: no intra-year timing, and no lease principal or acquisitions unless entered.
- Not investment advice. See [assumptions and limitations](docs/ASSUMPTIONS_AND_LIMITATIONS.md).

---

Created by **Ginés Navarro Sánchez** · [LinkedIn](https://www.linkedin.com/in/gines-navarro-sanchez)
