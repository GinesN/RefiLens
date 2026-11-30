# Public simulator design system

Scope: the static public simulator in `site/` (deployed to refilens.pages.dev). The local Next.js workbench in `apps/web` keeps its original styling.

## Identity

An "instrument" look: petrol ink, bone paper and a single signal lime. The lens motif (concentric rings, the magnifier in the mark) comes from the product name; lime is reserved for the key figure, primary actions and the selected state on dark surfaces.

## Tokens (`site/styles.css`, `:root`)

| Role | Light | Dark |
|---|---|---|
| Canvas / surface | `#f3f2ee` / `#ffffff` | `#0a1214` / `#101c1f` |
| Ink / muted | `#0e1b1f` / `#566469` | `#eaf1ee` / `#9fb2ad` |
| Scenario (teal) | `#0a6f63` | `#57d6c1` |
| Risk | `#bd3b25` | `#ff8168` |
| Reserve (amber) | `#8a5708` | `#e8b05a` |
| Night panels / lime | `#0d1a1d` / `#d7f36a` | `#14282b` / `#d7f36a` |

All text pairs were checked against WCAG AA (4.5:1) in both themes. Dark mode follows `prefers-color-scheme`.

## Type

DM Sans (SIL OFL, `site/fonts/`, Latin subset, weights 400–700, optical size axis) for everything; system monospace for eyebrows, tickers and small data labels. Financial figures use tabular numerals.

## Components and behaviour

- Sticky section nav with scroll tracking (`aria-current`), company switcher (pills on desktop, native select below 860 px).
- Maturity wall: value labels, a shaded projection horizon, hatched "Thereafter" bucket (never allocated to years).
- Cash chart: gap shading between reference and scenario, direct end labels, animated transitions, hover/tap read-out, click to select a year. The HTML year buttons and the annual-figures table remain the accessible equivalent.
- Peer cards: a shared-axis bar with zero and reserve markers.
- Motion respects `prefers-reduced-motion`. Targets are at least 44 px high on small screens.

No calculation, data or integration changed: the Python model, `companies.json`, the Pyodide worker, ids and ARIA wiring are untouched.

## Reverting

The previous design is tagged `pre-redesign` on `main`. To discard the redesign: `git checkout main`. To compare: `git diff pre-redesign..redesign/premium -- site`.
