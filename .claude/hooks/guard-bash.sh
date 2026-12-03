#!/usr/bin/env bash
# PreToolUse hook for the Bash and PowerShell tools.
# Blocks shell commands that are never allowed in this repo (see CLAUDE.md and docs/parabank-api.md section 7).
# Reads the tool call JSON on stdin; exit 2 blocks the call and shows stderr to Claude.
# JSON is parsed with node (always present here; jq is not installed on every machine).

HOOK_INPUT="$(cat)"
export HOOK_INPUT
cmd="$(node -e 'const j = JSON.parse(process.env.HOOK_INPUT || "{}"); process.stdout.write(String((j.tool_input || {}).command || ""))')" || exit 0

block() {
  echo "BLOCKED by .claude/hooks/guard-bash.sh: $1" >&2
  exit 2
}

has() { printf '%s' "$cmd" | grep -Eiq -- "$1"; }

# 1. ParaBank service methods that change the shared app for everyone.
if has '(cleanDB|initializeDB|setParameter|startupJmsListener|shutdownJmsListener)'; then
  block "ParaBank service methods (cleanDB, initializeDB, setParameter, JMS listener) are never called (docs/parabank-api.md section 7)."
fi

# 2. Test runs against the public demo (bash ENV=demo, PowerShell $env:ENV = 'demo').
if has '(^|[^A-Za-z0-9_])ENV[[:space:]]*=[[:space:]]*["'"'"']?demo' && has '(playwright|npm([[:space:]]+run)?[[:space:]]+test)'; then
  block "test runs with ENV=demo are not allowed: the demo is a shared third-party service (CLAUDE.md)."
fi

# 3. Reading secret env files: .env, .env.local, .env.<name>.local (not .env.example or env/*.env).
secret='(^|[[:space:]"'"'"'/\\<=:(])\.env(\.local|\.[A-Za-z0-9_-]+\.local)?($|[[:space:]"'"'"';|&)>])'
reader='(^|[^A-Za-z0-9_-])(cat|less|more|head|tail|grep|egrep|fgrep|rg|awk|sed|cut|sort|nl|tac|bat|strings|xxd|od|base64|source|type|findstr|Get-Content|gc|Select-String|sls|node|python|python3)([^A-Za-z0-9_-]|$)'
if has "$secret" && { has "$reader" || has '<[[:space:]]*["'"'"']?(\./)?\.env' || has '(^|[;&|][[:space:]]*)\.[[:space:]]+(\./)?\.env'; }; then
  block "reading .env / .env.local / .env.*.local is not allowed (secrets). .env.example and env/*.env are fine."
fi

# 4. Second layer for the deny rules in settings.json (prefix rules miss e.g. "git -C . push --force").
if has 'push([[:space:]]+[^;&|]*)?[[:space:]](--force|--force-with-lease|-f)([[:space:]=]|$)'; then
  block "force push is not allowed."
fi
if has '--no-verify'; then
  block "--no-verify is not allowed: fix what the pre-commit hook reports (CLAUDE.md)."
fi

exit 0
