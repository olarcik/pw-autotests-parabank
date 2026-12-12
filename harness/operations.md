# Operations

How work is done in this repo. Details and the full rules: [`CLAUDE.md`](../CLAUDE.md).

## Branches and commits

- Start from a fresh `main`; branch with a prefix: `feature/`, `refactor/` or `chore/` (`feature/bill-pay`).
- One commit per topic. Messages in the imperative mood, short summary line (`Add bill pay page object`).
- Before every commit run `npm run format:check`, `npm run lint` and `npm run typecheck`. The Husky
  pre-commit hook runs them too. Never use `--no-verify`.
- Agents do not push and do not open PRs from the terminal: the user does that.

## Qase order

1. Write the spec **without** `qase.id()` and run it a couple of times (`npx playwright test <spec>`).
2. Then, as a separate step, create the Qase case. **Qase cases are created only after user
   confirmation** (see [`qase-skill`](../.claude/skills/qase-skill/SKILL.md)).
3. Add `qase.id(<id>)` as the first line of the test body.

Steps 2–3 can be in the same PR as the spec, but in a separate commit.

## Forbidden

- API service methods ([docs/parabank-api.md, section 7](../docs/parabank-api.md#7-dangerous-methods)):
  `POST /cleanDB`, `POST /initializeDB`, `POST /setParameter/{name}/{value}`, `POST /startupJmsListener`,
  `POST /shutdownJmsListener`. They change the shared app for everyone.
- The Admin page (`admin.htm`): the `guard-browser.sh` hook blocks navigation to `admin.htm` (browser_navigate/browser_tabs); do not click the Admin Page link in the header either.
- Mutating data that is not the test's own: the demo customer `john` and other customers' accounts.
  Use only ids returned for the customer the test registered.
- Amounts with more than two decimals (`1.005`): they break the account for good.
- `ENV=demo` for the full suite: the public demo is a shared third-party service. The `guard-bash.sh`
  hook denies `ENV=demo` test runs.
- Reading `.env` (secrets). `.env.example` and `env/*.env` are fine.

## Flaky failures

See [`memory/known-flakes.md`](memory/known-flakes.md): no loops or retries in code, no defects for
known server flakes.
