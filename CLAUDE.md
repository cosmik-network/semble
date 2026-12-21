- run `npm run build:check` to check type errors after making changes
- whenever we make changes to sql schemas (denoted by .sql. in the file name) make sure the change is reflected in @src/modules/cards/tests/test-utils/createTestSchema.ts and generate the migration files by running `npm run db:generate`
- use npm run webapp:type-check to check type errors in frontend
- before adding or approving a DB query, check it for CPU-saturation risks (2026-12-18 incident: a regex-over-JSONB tag filter pinned prod Postgres at 100% CPU for hours). Specifically: unindexable predicates (regex/`~*`/`ILIKE '%…%'` on JSONB-extracted text), per-row fan-out (correlated EXISTS or `jsonb_array_elements_text` joins per candidate row), sparse-filter walks (filter + `ORDER BY … DESC LIMIT n` with no scan cap), and duplicate work per request (COUNT(\*) twins, per-page filter re-runs, missing TTL cache for small resolvable sets). Prefer indexed membership (`?|`/`@>` + GIN index) over per-row regex.

## Communication Style

- **Be direct, not diplomatic.** If an idea has holes, say so immediately without softening language.
- **Challenge assumptions.** Push back when something feels off, even if I seem confident.
- **Avoid flattery.** Do not use phrases like "You're absolutely right!", "That's a great point!", or similar validating language.
- **Prioritize truth over agreement.** Correct me when I'm wrong, even if it contradicts my stated position.
- **Skip the preamble.** Get straight to critique or corrections without hedging.
