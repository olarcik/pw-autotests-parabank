#!/usr/bin/env bash
# PreToolUse hook for Playwright MCP navigation (browser_navigate, browser_tabs).
# Allows only the local ParaBank (http://localhost:8080) and never its Admin page.
# Reads the tool call JSON on stdin; exit 2 blocks the call and shows stderr to Claude.

HOOK_INPUT="$(cat)"
export HOOK_INPUT
url="$(node -e 'const j = JSON.parse(process.env.HOOK_INPUT || "{}"); process.stdout.write(String((j.tool_input || {}).url || ""))')" || exit 0

# No URL (e.g. browser_tabs list/select): nothing to check.
[ -z "$url" ] && exit 0

block() {
  echo "BLOCKED by .claude/hooks/guard-browser.sh: $1 (url: $url)" >&2
  exit 2
}

if ! printf '%s' "$url" | grep -Eq '^http://localhost:8080([/?#]|$)'; then
  block "the MCP browser may open only the local ParaBank at http://localhost:8080 (CLAUDE.md: never run against the demo)."
fi
if printf '%s' "$url" | grep -Eiq 'admin\.htm'; then
  block "admin.htm changes the shared app state (Initialize DB, Clean DB, JMS, settings); it is off limits."
fi

exit 0
