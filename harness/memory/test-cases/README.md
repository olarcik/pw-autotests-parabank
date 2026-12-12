# Test cases (Qase CSV exports)

Place for CSV exports of the Qase project `PB`. The user adds the files; agents only read them, to match
cases to specs (`qase.id()`) and to see what is not automated yet. Qase stays the source of truth.

## File naming

`<layer>-<suite>.csv` in kebab case, one file per feature suite:

- `e2e-registration.csv` — suite `E2E / Registration`
- `api-registration.csv` — suite `API / Registration`

The layer prefix is needed because the same suite name exists on both layers.

## How to export

In Qase open project `PB` → Repository, select the suite, use Export and choose CSV. Save the file here
under the name above and replace the old file on a new export.

## Columns

The header row of the file is the source of truth. The columns agents use: case `id`, `title`, `suite`,
`preconditions`, steps (action, expected result), `severity`, `priority`, `layer` (`e2e` / `api`) and
`automation`.
