#!/usr/bin/env bash
# The nightly run (the parent, 2026-12-11): the full harness and the race sweep on origin/main,
# in their own worktree, once a night (launchd, 02:00: deploy/com.littlepilot.nightly.plist).
#
#   bash scripts/nightly.sh            # run it now
#   NIGHTLY_NO_ROLLBACK=1 bash ...     # judge only: never rolls back, never moves the rollback record
#
# PASS: origin/main's rev is written to evidence/nightly/last-good.
# FAIL: that day's deploys are rolled back (deploy.sh --rollback, one rev at a time): back to the rev
# the server served when the previous run ended (evidence/nightly/deployed-at-last-run), or to the
# last good rev if that comes first -- never a step past the previous run's (scripts/nightly_rollback.sh;
# 2026-12-13: a stale last-good walked the server back six releases). Nothing deployed since: nothing
# rolled back. evidence/nightly/LATEST says FAIL with the logs and what was rolled back. Every
# session reads LATEST first; a FAIL is the morning's first job.
# Every judged run, pass or fail, ends by recording the rev the server then serves.
set -uo pipefail

REPO="$(cd "$(dirname "$0")/.." && pwd)"
WT="$REPO/../FlightSim-nightly"
OUT="$REPO/evidence/nightly"
STAMP=$(date +%Y-%m-%d)
LOG="$OUT/$STAMP"
export PATH=/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin
# (2026-12-12) the nightly is the FULL tier: never the fast one gate.js --run uses (harness_tiers.js; gate 22 holds this)
unset HARNESS_TIER
export CHROME_HEADLESS_SHELL=/Users/viraj/Library/Caches/ms-playwright/chromium_headless_shell-1234/chrome-headless-shell-mac-arm64/chrome-headless-shell
export NODE_PATH=/Users/viraj/.npm/_npx/e41f203b7505f1fb/node_modules
[[ -d "$NODE_PATH/playwright-core" ]] || export NODE_PATH=/Users/viraj/Code/pomares-portal/node_modules
mkdir -p "$LOG"

# One browser job at a time: wait (up to 3 h) for a daytime harness to finish.
for _ in $(seq 1 36); do
  pgrep -f "node scripts/(headless_test|run_module|race_sweep|gate\.js --run)" >/dev/null || break
  sleep 300
done

echo "$$ $(date)" > "$OUT/RUNNING"; trap 'rm -f "$OUT/RUNNING"' EXIT   # daytime runs wait while this exists

cd "$REPO" && git fetch -q origin main || { echo "FAIL $STAMP: git fetch failed" > "$OUT/LATEST"; exit 1; }
REV=$(git rev-parse origin/main)
if [[ -d "$WT" ]]; then git -C "$WT" checkout -q --detach "$REV"; else git worktree add -q --detach "$WT" "$REV"; fi

T0=$(date +%s)
( cd "$WT" && node scripts/headless_test.js > "$LOG/harness.txt" 2>&1 ); H=$?
T1=$(date +%s)
( cd "$WT" && node scripts/race_sweep.js > "$LOG/race_sweep.txt" 2>&1 ); R=$?
T2=$(date +%s)

# (2026-12-12) A run with no failed check that is only INCOMPLETE (a stall, a module that never finished) is a
# harness problem, not a game one: re-run each unfinished module alone; only a real FAIL there counts.
if [[ $H -ne 0 ]] && ! grep -q "^FAIL" "$LOG/harness.txt" && grep -q "HARNESS INCOMPLETE" "$LOG/harness.txt"; then
  RETRY_OK=1
  for m in $(grep -oE "HARNESS INCOMPLETE: [a-z0-9_]+_checks ran 0 times" "$LOG/harness.txt" | awk '{print $3}' | sort -u); do
    ( cd "$WT" && node scripts/run_module.js "$m" > "$LOG/retry_$m.txt" 2>&1 ) || RETRY_OK=0
    grep -qE "^FAIL" "$LOG/retry_$m.txt" && RETRY_OK=0
    grep -qE "[1-9][0-9]* passed, 0 failed" "$LOG/retry_$m.txt" || RETRY_OK=0
  done
  grep -qE "HARNESS INCOMPLETE: [a-z0-9_]+_checks ran 0 times" "$LOG/harness.txt" || RETRY_OK=0
  [[ $RETRY_OK -eq 1 ]] && H=0 && echo "retried alone and passed: $(grep -oE '[a-z0-9_]+_checks ran 0 times' "$LOG/harness.txt" | awk '{print $1}' | tr '\n' ' ')" > "$LOG/retry_note.txt"
fi

COUNT=$(grep -E "^[0-9]+/[0-9]+ checks passed" "$LOG/harness.txt" | tail -1)
FAILS=$(grep -c "^FAIL" "$LOG/harness.txt")
SUMMARY="rev ${REV:0:7}; harness $(( (T1-T0)/60 )) min, ${COUNT:-no count line}, $FAILS FAIL lines (exit $H); race sweep $(( (T2-T1)/60 )) min (exit $R); logs $LOG"

RB="$REPO/scripts/nightly_rollback.sh"
if [[ $H -eq 0 && $R -eq 0 && $FAILS -eq 0 ]]; then
  echo "$REV" > "$OUT/last-good"
  REC=$([[ -n "${NIGHTLY_NO_ROLLBACK:-}" ]] && echo "record unchanged (NIGHTLY_NO_ROLLBACK)" || bash "$RB" record "$OUT")
  echo "PASS $STAMP: $SUMMARY$( [[ -f "$LOG/retry_note.txt" ]] && echo "; $(cat "$LOG/retry_note.txt")" ); $REC" > "$OUT/LATEST"
  exit 0
fi

GOOD=$(cat "$OUT/last-good" 2>/dev/null)
ROLLED="not rolled back (NIGHTLY_NO_ROLLBACK)"
if [[ -z "${NIGHTLY_NO_ROLLBACK:-}" && -n "$GOOD" && "$GOOD" == "$REV" ]]; then
  ROLLED="nothing to roll back: the last good rev is this one (a flaky check or the harness itself)"
elif [[ -z "${NIGHTLY_NO_ROLLBACK:-}" ]]; then
  ROLLED=$(bash "$RB" rollback "$OUT" "$LOG" "$REV" "$GOOD")
fi
REC=$([[ -n "${NIGHTLY_NO_ROLLBACK:-}" ]] && echo "record unchanged (NIGHTLY_NO_ROLLBACK)" || bash "$RB" record "$OUT")
{ echo "FAIL $STAMP: $SUMMARY; $ROLLED; $REC"; grep "^FAIL" "$LOG/harness.txt" | head -20; tail -5 "$LOG/race_sweep.txt"; } > "$OUT/LATEST"
exit 1
