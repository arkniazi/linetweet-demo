#!/usr/bin/env bash
# Stop hook for the design check loop. Wired in .claude/settings.local.json (gitignored).
# - Nothing changed since the last run: does nothing.
# - Checks fail: blocks the stop and feeds the failures back (at most MAX_ROUNDS in a row).
# - Checks pass: blocks once and asks for a screenshot review against DESIGN.md, then lets the stop through.
set -uo pipefail
cat >/dev/null # hook input is not needed

PROJECT="${CLAUDE_PROJECT_DIR:-$(pwd)}"
[ -f "$PROJECT/scripts/check.mjs" ] || exit 0
cd "$PROJECT" || exit 0
LOOP="$PROJECT/.loop"
mkdir -p "$LOOP"
MAX_ROUNDS=5

hash=$(find src public scripts index.html DESIGN.md package.json -type f -newermt '2000-01-01' -printf '%T@ %s %p\n' 2>/dev/null | sort -k3 | md5sum | cut -d' ' -f1)
[ "$hash" = "$(cat "$LOOP/hook-hash" 2>/dev/null)" ] && exit 0

timeout 1080 node scripts/check.mjs --no-queue >"$LOOP/hook-run.log" 2>&1
code=$?
[ $code -eq 3 ] && exit 0 # another check is already running
echo "$hash" >"$LOOP/hook-hash"

if [ ! -f "$LOOP/report.json" ] || { [ $code -ne 0 ] && [ $code -ne 1 ]; }; then
  jq -n --arg m "Design loop: the check script crashed (exit $code). See .loop/hook-run.log" '{systemMessage: $m}'
  exit 0
fi

if [ $code -eq 0 ]; then
  echo 0 >"$LOOP/rounds"
  reason="Design checks pass. Before finishing, review every screenshot in .loop/shots/ against DESIGN.md: hierarchy, spacing, German text, one primary action per region, empty and error states, phone layout, anything a check cannot see. Fix what is off (the checks rerun on the next stop). If nothing needs changing, say what you reviewed and stop again."
  jq -n --arg r "$reason" '{decision: "block", reason: $r}'
  exit 0
fi

rounds=$(( $(cat "$LOOP/rounds" 2>/dev/null || echo 0) + 1 ))
echo "$rounds" >"$LOOP/rounds"
if [ "$rounds" -gt "$MAX_ROUNDS" ]; then
  echo 0 >"$LOOP/rounds"
  jq -n --arg m "Design loop: $MAX_ROUNDS rounds in a row without passing. Stopping; open failures are in .loop/report.md" '{systemMessage: $m}'
  exit 0
fi

summary=$(sed -n '/^\*\*/p;/^## Failures/,/^## Warnings/p' "$LOOP/report.md" | head -60)
reason="Design checks failed (round $rounds of $MAX_ROUNDS). Fix these keeping to DESIGN.md, then stop again to rerun. Full report: .loop/report.md

$summary"
jq -n --arg r "$reason" '{decision: "block", reason: $r}'
exit 0
