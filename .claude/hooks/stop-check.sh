#!/usr/bin/env bash
# Stop hook: if the working tree has changed or new .ts files, run `npm run typecheck`.
# On failure exit 2: Claude gets the output and keeps working instead of stopping.
# Loop guard: when Claude is already continuing because of this hook (stop_hook_active), exit 0.

HOOK_INPUT="$(cat)"
export HOOK_INPUT
active="$(node -e 'const j = JSON.parse(process.env.HOOK_INPUT || "{}"); process.stdout.write(String(j.stop_hook_active === true))')" || exit 0
[ "$active" = "true" ] && exit 0

cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0

changed="$({ git diff --name-only HEAD; git ls-files --others --exclude-standard; } 2>/dev/null | grep -E '\.ts$')"
[ -z "$changed" ] && exit 0

if ! out="$(npm run typecheck 2>&1)"; then
  {
    echo "Stop hook: npm run typecheck failed for the changed .ts files:"
    echo "$changed"
    echo "$out"
    echo "Fix the type errors before finishing."
  } >&2
  exit 2
fi

exit 0
