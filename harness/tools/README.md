# Tools

## npm scripts (`package.json`)

| Script                                            | Does                                                              |
| ------------------------------------------------- | ----------------------------------------------------------------- |
| `npm test`                                        | `playwright test`: all projects (chromium, firefox, webkit, api)  |
| `npm run lint`                                    | ESLint                                                            |
| `npm run typecheck`                               | `tsc --noEmit` and `tsc -p performance/k6`                        |
| `npm run format` / `format:check`                 | Prettier write / check                                            |
| `npm run report`                                  | Open the last HTML report                                         |
| `npm run docker:up`                               | Start ParaBank in Compose, wait until healthy                     |
| `npm run docker:down`                             | Stop and remove containers (incl. `tests` and `perf` profiles)    |
| `npm run docker:logs`                             | Follow ParaBank logs                                              |
| `npm run docker:test`                             | Build the test image, run the suite in Compose, clean up          |
| `npm run test:host-docker`                        | `docker:up`, then `playwright test` on the host                   |
| `npm run docker:perf`                             | k6 smoke in Compose, then `docker:down`                           |
| `npm run docker:perf:load` / `:stress` / `:spike` | Other k6 profiles, report `performance/reports/k6-<profile>.html` |

Useful filters: `npx playwright test --project=api`, `--project=chromium`, `src/tests/e2e`, `-g "login"`.

## Docker ([`docker-compose.yml`](../../docker-compose.yml))

- `parabank`: the app on `http://localhost:8080/parabank` (port `PARABANK_PORT`, default `8080`).
- `playwright-tests` (profile `tests`): the test runner from `Dockerfile`, `BASE_URL=http://parabank:8080/parabank`.
- `k6` (profile `perf`): performance tests, mounts `performance/k6` and `performance/reports`.

## Qase MCP (`qase` in [`.mcp.json`](../../.mcp.json))

Manage cases, suites, runs and defects in project `PB`. The token is reused from `.env`
(`QASE_TESTOPS_API_TOKEN`). Every write tool asks for permission; cases are created only after user
confirmation ([`operations.md`](../operations.md#qase-order)). How-to: [`qase-skill`](../../.claude/skills/qase-skill/SKILL.md).

## Playwright MCP (`playwright` in [`.mcp.json`](../../.mcp.json))

Headed Chrome for exploring pages, building locators and debugging. Requests only to
`http://localhost:8080`; the `guard-browser.sh` hook blocks navigation to `admin.htm` (browser_navigate/browser_tabs); do not click the Admin Page link in the header either. Output goes to
`.playwright-mcp/` (git-ignored). Finished work is always a plain spec verified with
`npx playwright test`. How-to: [`playwright-skill`](../../.claude/skills/playwright-skill/SKILL.md).

## k6

Performance tests live in `performance/k6/`: four profiles (`smoke.ts`, `load.ts`, `stress.ts`,
`spike.ts`) share one scenario in `scenarios/main.ts`. They run only in Docker and only against the local
ParaBank (`npm run docker:perf`, `docker:perf:load`, `:stress`, `:spike`); the HTML report goes to
`performance/reports/`. Not linked to Qase. Details: "Performance tests (k6)" in [`CLAUDE.md`](../../CLAUDE.md).
