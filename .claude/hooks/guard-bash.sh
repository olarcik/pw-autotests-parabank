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
#    Also: uploads (curl -d @.env), git (git diff -- .env), and cp/mv with .env as the source.
#    Copying onto .env (cp .env.example .env) is allowed: it does not read the secrets.
envname='\.env(\.local|\.[A-Za-z0-9_-]+\.local)?'
secret='(^|[[:space:]"'"'"'/\\<=:(@])'"$envname"'($|[[:space:]"'"'"';|&)>])'
reader='(^|[^A-Za-z0-9_-])(cat|less|more|head|tail|grep|egrep|fgrep|rg|awk|sed|cut|sort|nl|tac|bat|strings|xxd|od|base64|source|type|findstr|Get-Content|gc|Select-String|sls|node|python|python3|curl|wget|Invoke-WebRequest|iwr|Invoke-RestMethod|irm|git)([^A-Za-z0-9_-]|$)'
copysrc='(^|[^A-Za-z0-9_-])(cp|mv|copy|move|cpi|Copy-Item|Move-Item)([[:space:]][^;&|]*)?[[:space:]"'"'"'/\\=]'"$envname"'["'"'"']?[[:space:]]+[^;&|[:space:]]'
if has "$secret" && { has "$reader" || has "$copysrc" || has '<[[:space:]]*["'"'"']?(\./)?\.env' || has '(^|[;&|][[:space:]]*)\.[[:space:]]+(\./)?\.env'; }; then
  block "reading .env / .env.local / .env.*.local is not allowed (secrets). .env.example and env/*.env are fine."
fi

# 4. Second layer for the deny rules in settings.json (prefix rules miss e.g. "git -C . push --force").
#    Within one "git ... push ..." segment: --force*, --mirror, --delete, short flags with f or d (-f, -fu, -d),
#    and "+" (forced) or ":" (delete) refspecs.
push='(^|[^A-Za-z0-9_-])git([[:space:]]+[^;&|]*)?[[:space:]]push([[:space:]]+[^;&|]*)?[[:space:]]'
if has "${push}(--force[A-Za-z-]*|--mirror|--delete|-[A-Za-z]*[fd][A-Za-z]*)([[:space:]=]|$)" ||
  has "${push}[\"']?[+:][^[:space:]]"; then
  block "force push, mirror push and deleting remote branches are not allowed."
fi

# 5. Skipping the pre-commit hook (CLAUDE.md: never bypass it).
if has '--no-verify' ||
  has '(^|[^A-Za-z0-9_-])git([[:space:]]+[^;&|]*)?[[:space:]]commit([[:space:]]+[^;&|]*)?[[:space:]]-[A-Za-z]*n[A-Za-z]*([[:space:]]|$)' ||
  has '(^|[^A-Za-z0-9_])HUSKY[[:space:]]*=[[:space:]]*["'"'"']?0' ||
  has 'core\.hooksPath'; then
  block "skipping the pre-commit hook (--no-verify, commit -n, HUSKY=0, core.hooksPath) is not allowed: fix what it reports (CLAUDE.md)."
fi

exit 0
