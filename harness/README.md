# Harness

Knowledge base for AI agents working on this repo: maps of the code, the app and the API, the workflow,
the known server flakes, and three Claude Code subagents that use them.

[`CLAUDE.md`](../CLAUDE.md) is the main source of rules. The harness explains and maps; when something here
disagrees with `CLAUDE.md`, `CLAUDE.md` wins and this file should be fixed. The API reference stays in
[`docs/parabank-api.md`](../docs/parabank-api.md); the harness links to it and does not copy it.

## Files

| File                                                         | What it is                                                         |
| ------------------------------------------------------------ | ------------------------------------------------------------------ |
| [`index.yaml`](index.yaml)                                   | Catalog: every file, its purpose, which agent needs it             |
| [`operations.md`](operations.md)                             | Workflow: branches, commits, checks, Qase order, forbidden actions |
| [`tools/README.md`](tools/README.md)                         | npm scripts, Docker, Qase MCP, Playwright MCP, k6                  |
| [`memory/project-map.md`](memory/project-map.md)             | Map of `src/` and where to put new things                          |
| [`memory/application-map.md`](memory/application-map.md)     | ParaBank UI pages: URLs, key elements, texts, coverage             |
| [`memory/api-map.md`](memory/api-map.md)                     | REST endpoints: params, results, coverage                          |
| [`memory/known-flakes.md`](memory/known-flakes.md)           | False failures caused by the ParaBank server and how to treat them |
| [`memory/test-cases/README.md`](memory/test-cases/README.md) | Place for Qase CSV exports                                         |
| [`sessions/README.md`](sessions/README.md)                   | Exploratory session reports (git-ignored, except the README)       |
| [`../.claude/agents/`](../.claude/agents/)                   | Subagents: `test-planner`, `test-reviewer`, `exploratory-qa`       |
| [`../.claude/skills/`](../.claude/skills/)                   | Skills: `playwright-skill`, `qase-skill`                           |

## Agents

| Agent            | Does                                                                    | Writes                       |
| ---------------- | ----------------------------------------------------------------------- | ---------------------------- |
| `test-planner`   | Plans tests for a feature: API vs E2E, test data, Qase notes            | Nothing (read-only)          |
| `test-reviewer`  | Reviews a diff against `CLAUDE.md`, returns findings with `file:line`   | Nothing (read-only)          |
| `exploratory-qa` | Explores a ParaBank page in the local Docker app via `playwright-skill` | Only `harness/sessions/*.md` |

Start one by asking for it in the chat, or with an @-mention:

```text
Use the test-planner agent to plan tests for Bill Pay.
Use the test-reviewer agent to review the current branch against main.
Use the exploratory-qa agent to explore the Transfer Funds page.
```

The local app must be running for `exploratory-qa` (`npm run docker:up`).
