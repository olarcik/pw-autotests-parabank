# CLAUDE.md

End-to-end UI/API test automation for **ParaBank** using Playwright + TypeScript. By default tests run against a local ParaBank in Docker (image `parasoft/parabank`, pinned by digest in `docker-compose.yml`). The public demo is available with `ENV=demo`, but it is a shared third-party service: don’t run the full suite against it. k6 performance tests (smoke, load, stress, spike) live in `performance/` (see [Performance tests (k6)](#performance-tests-k6)).
The framework is built incrementally: folders exist up front (kept with `.gitkeep`), and code is added as tests are written.

## Commands

```bash
npm test                                   # playwright test: all projects — 3 browsers + api (needs a running app)
npx playwright test --project=chromium     # single browser
npx playwright test --project=api          # API tests only (no browser)
npx playwright test src/tests/e2e          # single folder
npx playwright test -g "login"             # by test title
npm run lint                               # ESLint (typescript-eslint + eslint-plugin-playwright + eslint-config-prettier)
npm run typecheck                          # tsc --noEmit + tsc -p performance/k6 (k6 scripts)
npm run format                             # prettier --write .
npm run format:check                       # prettier --check .
npm run report                             # open last HTML report
npm run docker:up                          # start ParaBank in Compose and wait until healthy
npm run docker:down                        # stop and remove containers (incl. the tests and perf profiles)
npm run docker:logs                        # follow ParaBank logs
npm run docker:test                        # build the test image, run the suite in Compose, clean up
npm run test:host-docker                   # docker:up + playwright test on the host
npm run docker:perf                        # k6 smoke in Compose (profile perf), HTML report in performance/reports/, clean up
npm run docker:perf:load                   # k6 load profile (same way; also :stress, :spike), report k6-<profile>.html
```

Before committing, run `npm run lint`, `npm run typecheck` and `npm run format:check`. The Husky pre-commit hook runs all three and blocks the commit on failure — never bypass it with `--no-verify`.

## Project structure

```
src/
├── common/
│   ├── api/
│   │   ├── requestHandler.ts  # RequestHandler: new builder per request, report steps, exchange log
│   │   ├── exchangeLog.ts     # Exchange type, masking of secrets, attachExchanges: attachment files of failed tests
│   │   └── endpoints.ts       # all request paths (REST paths and the register.htm URL)
│   ├── data/
│   │   ├── setup.ts    # loads .env and env/<ENV>.env; ENV, BASE_URL, URLS (app, api)
│   │   └── testData.ts # shared static test values
│   ├── interfaces/     # types shared by several domains (no barrel files)
│   ├── utils/          # shared generators and helpers
│   │   └── matchers.ts # schemaMatchers: custom expect matcher toMatchSchema
│   ├── integrations/
│   │   └── external-service/  # external services (placeholder, kept with .gitkeep)
│   └── domains/<domain>/   # only data about objects: interfaces.ts, data.ts, schemas.ts
├── services/           # Service Objects, one file per ParaBank resource: <resource>Service.ts
├── pages/              # <feature>Page.ts: mainPage (header, login form, login error), registerPage, accountsOverviewPage, updateProfilePage; <name>Panel.ts: accountServicesPanel (left panel after login)
├── fixtures/
│   ├── base.ts         # pagesMap, servicesMap: page-object and service fixtures generated from them; connects the fixtures below; exports `test`
│   ├── apiFixture.ts   # `api` fixture: RequestHandler on `request`, attaches the exchange log of failed tests
│   └── customerFixtures.ts # `registeredCustomer` fixture and its type RegisteredCustomer
└── tests/
    ├── baseTest.ts     # the only entry for specs: `test` from fixtures/base.ts, `expect` extended with schemaMatchers, `qase`
    ├── api/            # API tests, Playwright project `api` (no browser)
    └── e2e/            # E2E tests, projects chromium / firefox / webkit
performance/
├── k6/                 # k6 scripts (TypeScript run by k6 itself, own tsconfig.json with @types/k6)
│   ├── smoke.ts        # profiles: only options; re-export setup/default from scenarios/main.ts
│   ├── load.ts, stress.ts, spike.ts
│   ├── scenarios/      # main.ts (setup() registers a customer, default() runs the flow), customerFlow.ts (REST login)
│   └── lib/            # config.ts (BASE_URL, JSON headers), data.ts (static data), customer.ts (registerCustomer)
└── reports/            # k6 HTML reports (git-ignored, kept with .gitkeep)
env/                    # <ENV>.env per environment (local, demo): BASE_URL, no secrets, committed
files/uploads/          # input files for upload tests
files/downloads/        # download output (git-ignored)
storageStates/          # saved auth sessions, created at runtime (git-ignored)
LICENSE                 # MIT
```

## Conventions

### Tests

- Import `test` and `expect` from `src/tests/baseTest.ts` (`@src/tests/baseTest`), **not** from `@playwright/test`.
- Fixtures with logic live in `src/fixtures/`, one file per fixture group (`apiFixture.ts`, `customerFixtures.ts`), exported as functions with explicit parameter types; `src/fixtures/base.ts` connects them; `src/tests/baseTest.ts` gives specs `test`, `expect` and `qase`. `src/tests/` holds only the `api/` and `e2e/` specs and `baseTest.ts`. Fixture files never import `base.ts` or `baseTest.ts` (circular import); they use `expect` from `@playwright/test`.
- File names: `<feature>.spec.ts` (camelCase, e.g. `customerProfile.spec.ts`, like all other files), placed in `src/tests/e2e/` (E2E) or `src/tests/api/` (API).
- Use page-object and service fixtures (`async ({ mainPage, customerService }) => ...`) instead of `new XPage(page)` or `new XService(api)` inside tests.
- Use web-first assertions (`await expect(locator).toBeVisible()`); no `waitForTimeout` or hard sleeps.
- Tests must be independent and runnable in parallel (`fullyParallel: true`). Create the data a test needs; don't rely on another test's state.
- Parameterized tests (one scenario on several data sets): loop over the data and register a separate test per row with a unique title (as in Playwright test-parameterize), not a loop inside one test; hooks stay outside the loop. Tests of one Qase case get the same `qase.id()` and different `qase.parameters()`. Example: the required-field test in `src/tests/e2e/register.spec.ts`.
- No test data in specs: the rows of a parameterized test (their names and the values that differ between rows), expected texts, URLs and fixed inputs are never written inside a spec. Static values go to `src/common/data/testData.ts`; rows built with generators or from a prepared object go to the domain's `data.ts` (their type to `interfaces.ts`). Parameterized rows that need a type live in the domain's `data.ts` even when their values are static, plain texts and values in `testData.ts`. The spec only loops over the imported rows; the row name is the title suffix and the `qase.parameters()` value. A value generated for one test (`generateCustomer()` or `generateCustomer({ ... })` for that test's own scenario) may stay in the test body. Example: the required-field test in `src/tests/e2e/register.spec.ts`.
- Use `test.step()` for multi-step flows to keep reports readable (steps are also sent to Qase).
- Tests navigate as a user: start on the Home page (`test.beforeEach` with `mainPage.open()`) and reach the target page through visible steps (e.g. `mainPage.openRegisterPage()`) inside the test. A direct `goto` to an inner page is allowed only when the test checks exactly that (e.g. a direct link).
- Link each test to its Qase case with `qase.id(<id>)` as the first line of the test body (`qase` is exported from `baseTest.ts`). The ID in `qase.id()` always equals the case ID in Qase. Don't use the `qase(id, 'title')` title wrapper — it fails the `playwright/valid-title` lint rule. Optional metadata: `qase.fields({ severity, priority, layer })`, `qase.parameters()` (e.g. the data row of a parameterized test), `qase.suite()`, `qase.attach()`, `qase.ignore()`.

### API tests

- Reference: [`docs/parabank-api.md`](docs/parabank-api.md) (endpoints, real behaviour, methods tests must never call) and the spec copy `docs/parabank-openapi.yaml`.
- Specs live in `src/tests/api/` and run only in the Playwright project `api` (browser projects ignore `api/**`).
- Tests send requests through service fixtures (`customerService`, `accountService`), built on the `api` fixture (`RequestHandler` from `src/common/api/requestHandler.ts`). It is built on the built-in `request` fixture: cookies are kept between requests of one test and never shared between tests.
  - The handler holds no request state. Every `api.path(...)` / `api.url(...)` call returns a new builder (`.params()`, `.headers()`, `.form()`, `.body()`, then `.get()` / `.post()` — ParaBank has only GET and POST), so nothing leaks between requests or tests and nothing needs resetting.
  - `path()` is REST: relative to `URLS.api`, sends `Accept: application/json` (without it ParaBank answers XML). `url()` takes a full address and sends only the headers set on it — used for the `register.htm` form. Paths come from `endpoints` in `src/common/api/endpoints.ts`.
  - Terminal methods return the raw `APIResponse`: no status checks, no parsing, no retries. Everything is asserted in the test.
  - Each request is a technical report step `METHOD /path` (no query; pathname for `url()`). The handler also keeps a log of exchanges for diagnostics only; it never affects how requests are built.
  - Request and response files are attached only when the test (attempt) fails: `<NN> <METHOD> <path> request.json` and `<NN> <METHOD> <path> response.<json|html|txt>`, where `NN` is the exchange's position in the log from `01`, so repeated requests don't overwrite each other (the Qase reporter saves attachments by name). Built in `src/common/api/exchangeLog.ts`.
  - Secrets are always masked as `***` in step titles and file contents: the password in the login path and every field whose name contains `password`.
  - File names are made safe from the path: `***` → `masked`, `\ / : * ? " < > |` → `_`, repeated `_` collapsed, leading `_` dropped. `GET /login/qa_x/***` → `01 GET login_qa_x_masked request.json`. Step titles and file contents keep `/` and `***`.
- Registration has no REST method: it is the `register.htm` form, `GET` before `POST` in the same session.
- Services live in `src/services/<resource>Service.ts`, class name `<Resource>Service`, one per ParaBank resource: a standalone class (no base class) that takes `api: RequestHandler` in the constructor.
  - One method is one HTTP request and returns the raw `APIResponse`. No checks (`expect`), parsing or retries inside services; tests and fixtures assert. Single methods are not wrapped in `test.step`: `RequestHandler` already makes the request steps. An optional argument may only shape the request, without logic: `updateCustomer`'s `missingParam` just leaves that one query param out.
  - The only composite method is `CustomerService.registerCustomer(customer)`: `GET` and `POST` of the form inside `test.step('Register a new customer')`, returns the `POST` response, no checks. Tests that check registration itself call `openRegisterForm()` and `submitRegisterForm(customer)` separately.
  - Services import `test` from `@playwright/test`, not from `baseTest.ts` or `src/fixtures/` (they import services, so that would be a circular import).
  - Register every new service by adding it to `servicesMap` in `src/fixtures/base.ts` — fixtures and their types are generated from it.
- Step names in tests describe meaning — a user or system action (`Register a new customer`, `Log in as the new customer`) — without the method or endpoint; HTTP details are shown by the handler's nested steps.
- Test data can be prepared through API fixtures: `registeredCustomer` (`src/fixtures/customerFixtures.ts`) registers a new customer through the form, logs in via REST to get the id and gives `{ data, response }`: `registeredCustomer.data` is the test data (`Customer`), `registeredCustomer.response.id` comes from the REST response (`CustomerResponse`). It asserts registration and login itself. It is lazy (only tests that ask for it register one) and has no retries inside. Registration tests don't use it — they check registration themselves. In E2E tests note that it uses the `request` context, not the browser: the page is not logged in.
- Check JSON bodies with `expect(body).toMatchSchema(<Zod schema>)` (from `baseTest.ts`), then compare values; amounts are JSON numbers (`515.5`, not `'515.50'`).

### Page objects

- One class per page/feature: `src/pages/<feature>Page.ts`, class name `<Feature>Page`. A part shared by several pages is a component class `src/pages/<name>Panel.ts`, class name `<Name>Panel` (no base class, same rules, also registered in `pagesMap`).
- Standalone classes (no base class): take `page: Page` in the constructor and declare `page` and locators as `readonly` fields initialised there.
- Follow the structure template strictly — don't add folders, base classes, or helpers that aren't in it.
- Prefer user-facing locators: `getByRole`, `getByLabel`, `getByText`, `getByTestId`. Avoid CSS/XPath unless there is no alternative.
- When form labels are not linked to their inputs (Update Profile, Customer Lookup), `getByLabel` finds nothing: locate the inputs by id and say why in a comment in the page object.
- Page objects expose actions (`login(customer)`, `openAccount(type)`). Assertions belong in tests; the only exception is a composite `expect…` method that checks the state of one page (e.g. `RegisterPage.expectFormValues(customer)`). Single checks stay in tests.
- If a form is filled by a request after the page loads (e.g. Update Contact Info), the test first waits for the prefilled values (`expectFormValues`), then changes fields.
- `MainPage` holds only what is visible before login: header links, login form, Register and Forgot login info links, login error page. The left panel of a logged-in customer (welcome text, Account Services menu and its links, Log Out) is on every page after login: it is the shared component `AccountServicesPanel` (`src/pages/accountServicesPanel.ts`), used through the fixture `accountServicesPanel`; other page objects never repeat its locators. New menu links are added to it when a page for them is tested.
- Register every new page object by adding it to `pagesMap` in `src/fixtures/base.ts` — fixtures and their types are generated from it.

### Data & configuration

- Environment values are loaded by `src/common/data/setup.ts` itself (dotenv, never overwriting a set value), so the precedence is: shell / CI / Compose > `.env` > `env/<ENV>.env`. `playwright.config.ts` imports `setup.ts` first. Access values through `setup.ts`, never `process.env` directly in tests or pages. The one exception: k6 scripts read `__ENV.BASE_URL`, only in `performance/k6/lib/config.ts`.
- `setup.ts` throws if `BASE_URL` is still unset; a missing `env/<ENV>.env` alone is not an error (the Docker image has no `env/`, Compose sets `BASE_URL`).
- When adding a variable: a per-environment value (URL, etc.) goes into every `env/<ENV>.env`; a personal or secret value goes into `.env.example`. Then update `setup.ts`, and if the tests in Docker need it, the `playwright-tests` service `environment:` in `docker-compose.yml` and the `env:` block of the `ui` job in `.github/workflows/playwright-tests.yml`.
- When adding an environment, add `env/<name>.env` with at least `BASE_URL`.
- Never commit credentials or `.env`. The only CI secret is `QASE_TESTOPS_API_TOKEN` (GitHub Actions secrets).
- Generate unique data (usernames, emails) with generators in the domain's `data.ts` (`generateCustomer` in `src/common/domains/customer/data.ts`), not hard-coded values.
- Shared static values (page titles, validation messages, expected amounts, fixed inputs) live in `src/common/data/testData.ts`, grouped and commented; specs keep no module-level constants.

### Environment variables

The ones in `.env.example` are `ENV` and the three `QASE_*` below; the others are optional and set only when needed.

- `ENV` — environment name, selects `env/<ENV>.env`: `local` (default, Docker app) or `demo` (public site). Fixed to `local` in `docker-compose.yml`.
- `BASE_URL` — app URL; comes from `env/<ENV>.env`. Not in `.env.example`: set it in `.env` or the shell only to override (e.g. another port). In Compose it is `http://parabank:8080/parabank`.
- `PARABANK_PORT` — optional, not in `.env.example`: host port of the ParaBank container (default `8080`; Compose only). If you change it, set `BASE_URL` in `.env` to match.
- `QASE_MODE` (`off` | `testops` | `report`), `QASE_TESTOPS_PROJECT`, `QASE_TESTOPS_API_TOKEN` — Qase reporter only, read in `playwright.config.ts` or by the reporter, not in `setup.ts`.
- `QASE_TESTOPS_RUN_TITLE` — optional, not in `.env.example`: run name in Qase (a default name is used when empty); in CI it is set by the workflow.
- `CI` — set by the CI runner (retries, single worker, `forbidOnly`).

### Formatting

- VS Code fixes formatting on save (Prettier, settings in `.vscode/`; install the recommended `esbenp.prettier-vscode` extension).
- The pre-commit hook and the CI `checks` job only check (`npm run format:check`) and never rewrite files.
- If the check fails, run `npm run format` and commit the result.

### Code style

- Formatting is owned by Prettier (`.prettierrc`: single quotes, semicolons, trailing commas, width 100, 2 spaces, LF; exclusions in `.prettierignore`). Run `npm run format` instead of formatting by hand; ESLint style rules that conflict with it are disabled by `eslint-config-prettier`.
- TypeScript strict mode; no `any` unless justified.
- ESLint rule `@typescript-eslint/no-floating-promises` is on: every async call (service and page methods, `expect`, `test.step`) is awaited.
- Domain types live in `src/common/domains/<domain>/interfaces.ts` and are imported directly from there. Zod schemas of API responses live in `schemas.ts` next to it; their types are declared in `interfaces.ts` as `z.infer<typeof …Schema>`, not written by hand. `src/common/interfaces/` is only for types shared by several domains. Don't create re-export (barrel) files; the only allowed entry point is `src/tests/baseTest.ts`, because it adds the custom matchers to `expect` and exports `qase`.
- Imports from another folder use the `@src/*` alias from `tsconfig.json` (`@src/common/data/setup`, `@src/pages/mainPage`); imports of a file in the same folder stay relative (`./schemas`). No `../` paths (k6 scripts in `performance/` excepted: no alias there, see [Performance tests (k6)](#performance-tests-k6)).
- Naming: REST response bodies are `<Name>Response`, their schemas `<Name>ResponseSchema`. The type `Customer` in the customer domain is the test data of a customer (with credentials), not a REST response.
- Keep files LF line endings (enforced by `.gitattributes` and Prettier).
- Some of these rules are lint errors (`eslint.config.js`, messages name the rule): in `src/` no `../` imports and no `waitForTimeout`; in specs no `test`/`expect` from `@playwright/test` and no `new XPage(...)` / `new XService(...)`.

## Performance tests (k6)

- Run only in Docker (image `grafana/k6`, pinned by digest in `docker-compose.yml`, no k6 on the host) and only against the local ParaBank: `npm run docker:perf` runs `smoke.ts` in Compose profile `perf`, then `docker:down`; `docker:perf:load`, `docker:perf:stress` and `docker:perf:spike` run the other profiles the same way (`docker compose run`). The smoke runs in CI on every PR and push to `main` (see [CI](#ci)); load, stress and spike run only manually (locally or by `workflow_dispatch`); never against the demo. Another script: `docker compose --profile perf run --rm k6 run <script>.ts` (set `-e K6_WEB_DASHBOARD_EXPORT=/reports/<name>.html` to keep its report apart). Any k6 failure (threshold breach: k6 exit 99) gives exit code 1.
- `lib/config.ts` throws if `BASE_URL` points to the public demo (`parabank.parasoft.com`). Never `ENV=demo`, never the dangerous methods (docs/parabank-api.md, section 7), never the demo customer `john`.
- No imports from `src/`: k6 runs scripts in its own JavaScript runtime, not Node, so `src/` code (dotenv, faker, Playwright) cannot load there. k6 strips TypeScript types without checking them; imports are relative with the `.ts` extension (k6 requires it; there is no `@src` alias). `npm run typecheck` checks them with `performance/k6/tsconfig.json`; ESLint uses the same tsconfig, without Playwright rules.
- Same data rules as the specs: static values in `lib/data.ts`, none in scenario files; usernames are unique (`perf_` prefix).
- Every request has `tags: { name: '<METHOD> <path template>' }` without braces (`GET /login/:user/:pass`), so it can be used in threshold keys; the names are constants in `REQUEST_NAMES` (`lib/data.ts`), used by the requests and the threshold keys. Smoke thresholds (named constants in `smoke.ts`): `http_req_failed` rate<0.01, `http_req_duration` p(95)<3000 overall and per request name (loose: a cold ParaBank on a CI runner), `checks` rate==1.
- Profiles share one scenario: `scenarios/main.ts` has `setup()` (registers one customer for all VUs) and `default()`; a profile file holds only `options` (stages and thresholds as named constants) and `export { setup, default } from './scenarios/main.ts'`.
- Profiles: smoke (above); load (10 VUs, 30s up, 1m hold, 30s down; strict: `http_req_failed` rate<0.01 and `checks` rate>0.99 with `abortOnFail`, p(95)<1000); stress (steps 10/25/50/75 VUs, 1m each, 30s down) and spike (2 → 50 → 2 VUs) with soft limits (rate<0.05, rate>0.95, p(95)<3000) and no `abortOnFail`: a red result there is information about the app, and the run finishes to show the whole curve. The numbers are starting values; ParaBank and k6 share one machine, so results are only relative.
- No retries or loops: a failed registration (also the known server flake) makes `setup()` throw `registration failed: status <code>`, so the run stops before any iteration.
- The HTML report (`performance/reports/k6-report.html`; `k6-<profile>.html` for load, stress, spike) is the built-in web dashboard export (`K6_WEB_DASHBOARD_*` in `docker-compose.yml`). k6 skips it when the run gives fewer than 2 snapshots, so the scenario has a 1 s think time (`THINK_TIME_S`) and the smoke a 100 ms period; the longer profiles override it to 2 s in their npm scripts.
- Updating the pinned k6 image: `docker pull grafana/k6:<version>`, get the digest with `docker inspect --format "{{index .RepoDigests 0}}" grafana/k6:<version>`, replace the `image:` digest of the `k6` service, and bump `@types/k6` to the same minor version.

## Docker

See [`docker-compose.yml`](docker-compose.yml), [`Dockerfile`](Dockerfile) and README sections [Running tests in Docker](README.md#running-tests-in-docker) and [CI](README.md#ci).

- `parabank` — the app, published on host port `${PARABANK_PORT:-8080}`; its healthcheck initializes the DB once, so `docker compose up --wait` returns a ready app.
- `playwright-tests` — the test runner built from `Dockerfile`, in Compose profile `tests` (started only by `docker:test` / `--profile tests`). Inside the Compose network it uses `BASE_URL=http://parabank:8080/parabank`; `BASE_URL` from `.env` is ignored. Reports are mounted to `playwright-report/` and `test-results/`.
- `k6` — performance tests, pinned `grafana/k6` image in Compose profile `perf` (see [Performance tests (k6)](#performance-tests-k6)); mounts `performance/k6` read-only and `performance/reports` for the report.
- `PLAYWRIGHT_VERSION` in `Dockerfile` must equal `@playwright/test` in `package-lock.json`; bump both together (the image build fails on a mismatch).
- Updating the pinned ParaBank image: `docker pull parasoft/parabank:latest`, get the digest with `docker inspect --format "{{index .RepoDigests 0}}" parasoft/parabank:latest`, and replace the `image:` digest in `docker-compose.yml`.

## CI

GitHub Actions — `.github/workflows/playwright-tests.yml` runs on push/PR to `main` and manually, with two parallel jobs:

- `checks`: `npm ci` → lint → typecheck → format:check.
- `ui` (named “Tests”): `npm run docker:test` (same as locally; runs all projects, the `api` project included; output also saved to `$RUNNER_TEMP/tests.log`) → upload `playwright-report/` and `test-results/` as the artifact `playwright-report` (always) → Job Summary (always): passed/failed/flaky/skipped per project, a UI subtotal and a total from `test-results/results.json` (the `json` reporter in `playwright.config.ts`, read with `jq`), the artifact link, the Qase run link and, on pushes to `main`, the Pages link. The reporter does not expose the run ID outside its process, so the link is taken from its log line `Test run link: …`; if that line is missing, the summary links to the project's runs list; `Qase: off` when Qase is off.

Qase mode in `ui`: `QASE_MODE=testops` only when repo variable `QASE_MODE` is `testops` **and** variable `QASE_TESTOPS_PROJECT` and secret `QASE_TESTOPS_API_TOKEN` are both set; otherwise `off`.

`.github/workflows/performance-tests.yml` (“Performance Tests”), separate from the Playwright workflow: one job `k6` (no `npm ci`: the npm scripts need only npm and Docker) runs `npm run docker:perf` (smoke) on every PR to `main` and every push to `main` (for the GitHub Pages report); `workflow_dispatch` has a choice input `profile` (`smoke`, `load`, `stress`, `spike`) that runs `docker:perf` or `docker:perf:<profile>`. In CI, load, stress and spike run only that way. It uploads `performance/reports/` as the artifact `k6-report-<profile>` (always) and writes a Job Summary (always): profile, result of the k6 step (`success`/`failure`; a threshold breach is a failure), the artifact link and, on pushes to `main`, the Pages link. The job is not a required check for merge: the known ParaBank registration flake (see [Known issues](#known-issues)) can fail a smoke run, and k6 has no retries; rerun the job instead.

`.github/workflows/pages.yml` (“Publish Reports”) publishes the HTML reports of `main` to GitHub Pages (`https://olarcik.github.io/pw-autotests-parabank/`: `/playwright/` and `/k6/`, an index page links both). It runs on `workflow_run` after either test workflow completes on `main`, only for `push` runs: PRs and manual runs never publish, because the site is public (request/response files of failed tests hold masked secrets only). `deploy-pages` replaces the whole site, so each run builds it from the latest completed push runs on `main` of both workflows (`playwright-report` and `k6-report-smoke` artifacts); a missing artifact only leaves that report out. Only this job has `pages: write`, `id-token: write`, `actions: read`. One-time setup: Settings → Pages → Build and deployment → Source: **GitHub Actions**.

## Qase and Claude Code tooling

- Reporter `playwright-qase-reporter` is configured in `playwright.config.ts`, alongside `list`, `html` and `json` (`test-results/results.json`, for the CI job summary). `QASE_MODE=report` writes a local JSON report to `build/qase-report/`.
- The reporter adds the Playwright project name as the result parameter `Project` (`chromium`, `firefox`, `webkit` or `api`).
- Qase project `PB` suites: `E2E` (browser tests, `src/tests/e2e/`) and `API` (`src/tests/api/`), each with feature suites inside (e.g. `E2E / Registration`, `API / Registration`). The case field **Layer** matches: `e2e` or `api`, also set in `qase.fields({ layer })`. Suite per feature and layer, the same name on both layers, named after the app area (not how or where it runs), up to 4 words, up to 3 levels; each suite has a one-line description.
- MCP servers are defined in `.mcp.json`:
  - `qase` (`@qase/mcp-server`, reuses `QASE_TESTOPS_API_TOKEN` from `.env`) with the `qase-skill` skill (`.claude/skills/qase-skill/SKILL.md`) — manage cases, runs and defects.
  - `playwright` (`@playwright/mcp`, headed Chrome, output in `.playwright-mcp/`; requests only to `http://localhost:8080`, console errors only, screenshots saved to files but not sent to the model) with the `playwright-skill` skill (`.claude/skills/playwright-skill/SKILL.md`) — explore pages, build locators, debug. Finished work is always plain specs verified with `npx playwright test`.
- Guardrails in `.claude/settings.json` (committed; personal overrides go to the git-ignored `.claude/settings.local.json`): checks, `docker:*`, `npx playwright test` and local git commands run without a prompt; `git push` and every Qase write tool ask first; reading `.env`, `.env.local`, `.env.*.local`, force push, `--no-verify` and `ENV=demo` test runs are denied. `.env.example` and `env/*.env` stay readable. `--allowed-origins` in `.mcp.json` is not a security boundary (its own `--help` says so): it is a safety net next to the `guard-browser.sh` hook.
- PreToolUse hooks in `.claude/hooks/` (bash + node, no jq; run in Git Bash on Windows and on Linux) block a call with exit code 2 and a message: `guard-bash.sh` (Bash and PowerShell tools) — the dangerous service methods of docs/parabank-api.md section 7, `ENV=demo` test runs, reading `.env` / `.env.local` / `.env.*.local`, force push, `--no-verify`; `guard-browser.sh` — Playwright MCP navigation outside `http://localhost:8080` and to `admin.htm`.
- Stop hook `.claude/hooks/stop-check.sh`: when the working tree has changed or new `.ts` files, it runs `npm run typecheck` and on failure returns the output (exit 2) so Claude fixes it before finishing; `stop_hook_active` prevents a loop.

## Harness

Knowledge base and subagents for AI agents: see [`harness/README.md`](harness/README.md). It maps the code, the app and the API; this file stays the main source of rules.

## Known issues

- ParaBank sometimes (about 0.3–1.3% of successful registrations) falsely answers "This username already exists." and creates no customer. The cause is on the server side: it is not only a race between tests (it also reproduces with one worker), but it seems more frequent when registrations run in parallel; it is not a browser POST retry (Chromium net log shows a single POST). Reproduces in chromium and firefox, and also with the earlier direct-`goto` navigation. Under heavy parallel load it is more frequent than that: up to about 1 in 10 registrations in some parallel runs.
- In the API test the same bug sometimes shows up one step later: the form answers "Customer Created", but the server logs `Username … already exists in database` for that user and `GET /login/...` returns `400 Invalid username and/or password`.
- It is absorbed by `retries` in `playwright.config.ts` (1 locally, 2 on CI). Don't add hidden retries (loops, re-submits) inside registration tests.
- Parallel logins through the login form are sometimes answered wrongly by the ParaBank server (seen in the E2E login specs). Symptoms: a valid login is rejected (the page `ParaBank | Error` with "The username and password could not be verified."), or, seen once, a wrong password is accepted and the Accounts Overview opens (the server log of that case was not checked). In the cases checked in the server log, two logins arrived within a few milliseconds and the valid one was rejected: once after the customer had been found, once with both requests getting `cutomer=null` from `AccessModeController`. The found customer seems to be kept in a field shared by all requests. It has been seen only when another login arrived at the same moment; it was not seen in REST logins (their `400` so far was always the registration issue above). Retries absorb it.
- The same shared server state showed two more symptoms in full runs, once each: the Update Contact Info form opened prefilled with another customer's data after a form login (Firefox), caught by waiting for `expectFormValues` before changing fields; and a REST `500` error page came with the title `ParaBank | Accounts Overview` instead of `ParaBank | Error` (status and error text were right). Both are known server flakes.
- How to treat these server-side flakes (the login ones above and the registration ones): a test that fails once with one of these symptoms and passes on retry is a known ParaBank issue, not a test defect. Don't change tests or add retries or loops, don't set `workers: 1`, don't open defects or raise alerts; mention it in a report in one line as "known server flake". Investigate only when a test fails on every attempt or the symptom is different.

## Git

- Default branch: `main`; remote: https://github.com/olarcik/pw-autotests-parabank
- Create a branch for new work with a prefix: `feature/`, `refactor/` or `chore/` (e.g. `feature/<short-name>`), open a PR to `main`.
- Commit messages: imperative mood, short summary line (e.g. `Add login page object and auth fixture`).
