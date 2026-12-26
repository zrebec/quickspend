# QuickSpend contributor guide

## Product

QuickSpend is a Slovak, mobile-first expense tracker. It is a client-only React/TypeScript PWA deployed at `https://zrebec.github.io/quickspend/`. Version `0.0.1` stores all data in the browser and has five bottom-navigation views covering new entries (+), the monthly overview, monthly totals by category, templates and data transfer.

Do not add a backend, authentication, cloud synchronization, category filters, or currencies other than EUR unless the user explicitly expands the scope. Do not modify or remove the user's untracked `zadanie.md`.

## Non-negotiable behavior

- A fresh load always opens New entry. Groceries is the default category and the amount field receives best-effort focus with a decimal mobile keyboard.
- Keep all ten expense categories in `CATEGORIES`, including `ds` (❤️ Fetiš), and all three income categories in `INCOME_CATEGORIES`. UI copy is Slovak and formatting is `sk-SK`/EUR.
- Amounts are positive, accept `,` or `.`, have at most two decimal places, and are stored as integer cents. Notes are at most 64 UTF-16 characters. Date and time must round-trip to a valid local `Date`.
- Saving opens Overview. Overview defaults to the current month, shows its total, sorts newest first, and supports edit and confirmed delete.
- Categories shows all ten expense categories, including zero totals. Use actual payment dates and amounts, including partial payments. The sum must equal Overview spending for the same month.
- Persist the versioned envelope in the single localStorage key `quickspend:data:v1`. Never overwrite unreadable stored data.
- Export uses the `QuickSpendExportV1` JSON contract. Import is validate-first and atomic: one invalid record rejects the whole file. Match by UUID first, then by amount/category/date/time. An imported conflict wins. If fallback matching finds multiple local candidates, reject the import as ambiguous.
- Local records with otherwise identical values are allowed because UUID is their identity.
- The light/dark theme toggle is globally visible. Persist the explicit choice under `quickspend:theme`. When absent, follow live system color-scheme changes. The system option removes the key.
- The new expense row shows groceries, the most frequent other category, a pin slot and More. Freeze the 90-day ranking for the local day and preserve active drafts across midnight. Store only the day and category IDs in `quickspend:shortcuts:v1`.
- New entry keeps the disk save action visible above the bottom navigation and the mobile keyboard. Editing keeps conventional dialog actions.
- Preserve iOS safe areas, avoid body overscroll, and keep touch targets at least 44 px.
- Keep package, web manifest, and service-worker cache versions aligned at `0.0.1` until intentionally releasing a new version.

## Commands and quality gate

Use npm and commit `package-lock.json`.

- `npm run dev` — development server
- `npm run lint` — ESLint
- `npm run typecheck` — TypeScript
- `npm test` — Vitest suite
- `npm run build` — production bundle in `dist`

Before handing off a change, run lint, typecheck, tests, and build. For UI/PWA changes also inspect the production output and, when available, manually test installed iOS Safari and Android Chrome behavior. CI must run the same checks and only deploy `dist` from `main` through the official GitHub Pages artifact workflow.

## Architecture

- UI components may not access localStorage directly. All persistence goes through the storage module.
- Keep parsing, validation, import normalization, and merge logic as pure functions so they remain unit-testable.
- Use native `Date`/`Intl`; do not add Moment.js.
- Do not introduce URL routing for the five tabs. Refresh must naturally reset to New entry, and avoiding routes keeps GitHub Pages fallback-free.
- Keep the original vector icon and generated PNG variants in `public`; the Apple touch icon must be explicitly linked from HTML.

## Acceptance checklist

Verify decimal parsing, all ten expense and three income categories, daily shortcuts and pinning, theme fallback/persistence, the disk save action, validation boundaries, CRUD persistence, monthly totals, edit/delete, export round-trip, every merge branch, transactional rejection, corrupt-storage protection, `/quickspend/` asset paths, manifest and service-worker versioning, offline reload, update prompt, safe-area layout, and GitHub Pages build/deploy configuration.
