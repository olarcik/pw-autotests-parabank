# pw-autotests-parabank

[![Playwright Tests](https://github.com/olarcik/pw-autotests-parabank/actions/workflows/playwright-tests.yml/badge.svg?branch=main)](https://github.com/olarcik/pw-autotests-parabank/actions/workflows/playwright-tests.yml)

UI and API test automation for [ParaBank](https://parabank.parasoft.com/) with Playwright + TypeScript:
runs against a local ParaBank in Docker, in GitHub Actions, and reports to Qase TestOps.
A k6 performance smoke test runs against the local Docker ParaBank only, locally, on every pull request
and on every push to `main`.

## What is covered

- **API:** registration (the form over HTTP), login, customer details and update.
- **E2E** (Chromium, Firefox, WebKit): registration, login, Update Contact Info.
- **Performance (k6):** smoke: register a customer and log in over REST, against the local Docker ParaBank only.

Real API behaviour and the coverage plan: [`docs/parabank-api.md`](docs/parabank-api.md).
Project structure and conventions: [`CLAUDE.md`](CLAUDE.md).

## Running locally with Docker

The tests can run against a local ParaBank started from the official
[`parasoft/parabank`](https://hub.docker.com/r/parasoft/parabank) image, instead of the shared public demo.

### Prerequisites

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (or Docker Engine with the Compose plugin), running
- Node.js LTS and dependencies installed: `npm ci`, then `npx playwright install`
- Port `8080` free on the host, or another one set in `PARABANK_PORT` (see Troubleshooting)
- Optional: a `.env` file created from the template: `cp .env.example .env` (PowerShell: `Copy-Item .env.example .env`),
  needed only for Qase reporting or overrides such as `PARABANK_PORT`. Without it `ENV` defaults to `local`,
  so the tests take `BASE_URL=http://localhost:8080/parabank` from `env/local.env`
  (`ENV=demo` uses the public demo from `env/demo.env`). Values from the shell or CI win over `.env`,
  and `.env` wins over `env/<ENV>.env`.

### Commands

```bash
npm run docker:up      # start ParaBank and wait until it is ready
npm test               # run the tests against it
npm run docker:logs    # follow the application logs (Ctrl+C to stop)
npm run docker:down    # stop and remove the containers
npm run test:host-docker  # docker:up + playwright test in one command
npm run docker:perf    # k6 smoke in Docker (see Performance tests (k6))
```

Extra Playwright arguments go after `--`, e.g. `npm run test:host-docker -- --project=chromium`.

Code checks: `npm run lint`, `npm run typecheck`, `npm run format:check`; the pre-commit hook runs all three.

`docker:up` returns only when the container is `healthy`. A fresh ParaBank has an empty database and redirects
every page to `initializeDB.htm`; the healthcheck in `docker-compose.yml` triggers that initialization once,
so the app is ready (with the demo user `john` / `demo`) as soon as the command finishes, usually in 15–20 seconds.
The database lives in the container, so `docker:down` + `docker:up` gives a clean app.

The image is pinned by digest in `docker-compose.yml`; the comment there shows how to update it.

### Checking that it works

1. `npm run docker:up` ends without errors, and `docker compose ps` shows the container as `(healthy)`.
2. http://localhost:8080/parabank opens the ParaBank home page in a browser.
3. `npm test` passes in all projects (chromium, firefox, webkit and api).

### Troubleshooting

- **`docker:up` reports `unhealthy`** — check `npm run docker:logs` for Tomcat errors.
- **Port 8080 is already in use** — find the process with
  `Get-NetTCPConnection -LocalPort 8080 -State Listen` (PowerShell) or `lsof -i :8080` (macOS/Linux).
  Another server may hold only the IPv4 address while Docker still gets IPv6; then some browsers reach ParaBank
  and others (Firefox) get a foreign `404 Not Found`. Stop that server, or set another host port in `.env`:
  `PARABANK_PORT=8081` and `BASE_URL=http://localhost:8081/parabank` (keep both in sync).
  `npm run docker:test` does not need the host port at all — the tests reach ParaBank inside the Compose network.

## Running tests in Docker

The tests themselves can also run in a container, so the only requirement on the host is Docker
(Node.js is needed just to call the npm script):

```bash
npm run docker:test
```

It builds the test image from `Dockerfile` (based on `mcr.microsoft.com/playwright`, with all browsers),
starts ParaBank, waits until it is `healthy`, runs the whole suite in the `playwright-tests` service, and then removes
the containers (`docker compose down`). The command exits with the tests' result: `0` when they pass, `1` otherwise.

- The `playwright-tests` service is in the Compose profile `tests`, so `npm run docker:up` still starts ParaBank alone.
- Inside the Compose network the tests use `BASE_URL=http://parabank:8080/parabank`: `localhost` there would be
  the test container itself, while `parabank` is the service name that Compose DNS resolves to the app container.
  `BASE_URL` from `.env` is ignored and `ENV` is fixed to `local`; the `QASE_*` variables are passed through from `.env`.
- `playwright-report/` and `test-results/` are mounted from the host, so after the run open the report with
  `npm run report`.
- To pass Playwright arguments, run the service directly, e.g.
  `docker compose --profile tests run --rm --build playwright-tests npx playwright test --project=chromium`
  (then `npm run docker:down`).

The base image version in `Dockerfile` must equal the `@playwright/test` version in `package-lock.json`.
When upgrading Playwright, bump `PLAYWRIGHT_VERSION` in `Dockerfile` too; the image build fails if they differ.

## Performance tests (k6)

Performance tests with [k6](https://grafana.com/docs/k6/). All profiles share one scenario: `setup()` registers one
customer through the `register.htm` form, then each virtual user logs in over REST (`GET /login/...`) and checks the
status and the customer id. The scripts are TypeScript in `performance/k6` (`smoke.ts`, `load.ts`, `stress.ts`,
`spike.ts`, `scenarios/`, `lib/`).

```bash
npm run docker:perf          # smoke: 1 VU, 1 iteration
npm run docker:perf:load     # load: 10 VUs for ~2 min
npm run docker:perf:stress   # stress: steps 10, 25, 50, 75 VUs, ~4.5 min
npm run docker:perf:spike    # spike: 2 VUs, jump to 50, back to 2, ~2 min
```

| Profile | What it checks                               | Thresholds                                                                       |
| ------- | -------------------------------------------- | -------------------------------------------------------------------------------- |
| smoke   | the scripts and the app work                 | no failed requests or checks, `p(95)` < 3000 ms overall and per request          |
| load    | the app stays healthy under everyday traffic | failed requests < 1%, checks > 99% (both abort the run early), `p(95)` < 1000 ms |
| stress  | where the app starts to slow down or fail    | soft: failed requests < 5%, checks > 95%, `p(95)` < 3000 ms, never aborts        |
| spike   | the app survives a sudden burst and recovers | same soft limits as stress, never aborts                                         |

- They run in Docker only (the `k6` service in Compose profile `perf`, `grafana/k6` image pinned by digest), so nothing
  is installed on the host. Each command starts ParaBank, runs one profile, then removes the containers.
- The run fails (exit code `1`) when a check or a threshold fails. For stress and spike that is a finding about the
  app, not a defect of the scripts.
- HTML reports are written to `performance/reports/` (git-ignored): `k6-report.html` for smoke, `k6-<profile>.html`
  for the others.
- The numbers are starting values. ParaBank and k6 share one machine, so the results are only for comparing runs.
- They run only against the local Docker ParaBank, never with `ENV=demo`: `performance/k6/lib/config.ts` refuses the
  public demo URL. CI runs the smoke on every pull request and push to `main`; load, stress and spike run locally or
  manually in CI (see [CI](#ci)).

Rules for the k6 code: [`CLAUDE.md`](CLAUDE.md#performance-tests-k6).

## CI

[`.github/workflows/playwright-tests.yml`](.github/workflows/playwright-tests.yml) runs on pull requests to `main`, pushes to `main`
and manually from the Actions tab, with two parallel jobs:

- **Lint, type check and format check** — `npm ci`, `npm run lint`, `npm run typecheck`, `npm run format:check`.
- **Tests** — `npm run docker:test`, the same command as locally (all projects, API tests included). The HTML report and
  test results are uploaded as the `playwright-report` artifact even when tests fail. The job summary shows
  passed/failed/flaky/skipped per project (from `test-results/results.json`), the artifact link and the Qase run link
  when Qase is on.

[`.github/workflows/performance-tests.yml`](.github/workflows/performance-tests.yml) runs the k6 smoke
(`npm run docker:perf`) on every pull request to `main` and every push to `main`. Load, stress and spike run only manually:
Actions tab → Performance Tests → Run workflow, choose `profile`. The HTML report is uploaded as the
`k6-report-<profile>` artifact even when the run fails; the job summary shows the profile, the result and the artifact
link. This job is not required for merge: the known ParaBank registration flake can fail a smoke run (k6 has no
retries), so rerun it before treating a red result as a regression.

In both test workflows a new push to the same branch cancels the run still in progress, and they have read-only
repository permissions (only the Pages job can deploy).

[`.github/workflows/pages.yml`](.github/workflows/pages.yml) publishes the latest reports of `main` (Playwright and k6
smoke) to GitHub Pages: <https://olarcik.github.io/pw-autotests-parabank/>. It runs after either workflow finishes a
push run on `main`; pull requests never publish, because the site is public. One-time setup: Settings → Pages → Build
and deployment → Source: **GitHub Actions**.

Optional configuration (Settings → Secrets and variables → Actions):

- variables: `QASE_MODE` (`testops` to send results to Qase), `QASE_TESTOPS_PROJECT`;
  results go to Qase only when `QASE_MODE=testops`, `QASE_TESTOPS_PROJECT` and the `QASE_TESTOPS_API_TOKEN`
  secret are all set — otherwise the job runs with `QASE_MODE=off`; the Qase run title
  (`QASE_TESTOPS_RUN_TITLE`) is set by the workflow;
- secret: `QASE_TESTOPS_API_TOKEN`.
