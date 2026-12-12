# Sessions

Reports of exploratory sessions (`exploratory-qa` agent or manual). Everything here except this README
is git-ignored: reports are working notes, not project documentation. Findings worth keeping go to
[`memory/application-map.md`](../memory/application-map.md), `docs/parabank-api.md` or a test plan.

## Naming

`<YYYY-MM-DD>-<feature>.md` in kebab case, e.g. `2026-12-12-transfer-funds.md`.

## Template

```markdown
# <Feature> — exploratory session <YYYY-MM-DD>

- Scope: <page or flow, charter>
- Environment: local Docker, http://localhost:8080/parabank, customer <generated username>

## Steps

1. <action> → <result>

## Findings

| #   | Type (bug / behaviour / question) | What happened | Expected |
| --- | --------------------------------- | ------------- | -------- |

## Page details

URL, title, key elements and locators, texts and error messages.

## Candidate tests

- API: <case>
- E2E: <case>
```
