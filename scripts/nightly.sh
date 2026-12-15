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
# (v261) ONE WALL-CLOCK LIMIT round the whole run, NIGHTLY_MAX_H hours: past it the step then running (the harness, the
# sweep, a retry, the rollback) and everything it started is killed, LATEST says FAIL and that it timed out, the test
# lock is released, and NOTHING is rolled back and the record is not moved: a run that did not finish judged nothing.
set -uo pipefail
NIGHTLY_MAX_H=5
MAX_S=${NIGHTLY_MAX_S:-$(( NIGHTLY_MAX_H * 3600 ))}      # (NIGHTLY_MAX_S: seconds, for scripts/nightly_dryrun.sh only)

REPO="$(cd "$(dirname "$0")/.." && pwd)"
WT="$REPO/../FlightSim-nightly"
OUT="$REPO/evidence/nightly"
STAMP=$(date +%Y-%m-%d)
LOG="$OUT/$STAMP"
export PATH=/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin
# (2026-12-12) the nightly is the FULL tier: never the fast one gate.js --run uses (harness_tiers.js; gate 22 holds this)
unset HARNESS_TIER
# (v261) ... and never writes the picture baseline (the harness refuses a run with it set)
unset UPDATE_VISUAL
# (v262) ... and judges the engine the game ships on, never r187 by a switch left set
unset HARNESS_ENGINE
unset HARNESS_STREAM
export CHROME_HEADLESS_SHELL=/Users/viraj/Library/Caches/ms-playwright/chromium_headless_shell-1234/chrome-headless-shell-mac-arm64/chrome-headless-shell
export NODE_PATH=/Users/viraj/.npm/_npx/e41f203b7505f1fb/node_modules
[[ -d "$NODE_PATH/playwright-core" ]] || export NODE_PATH=/Users/viraj/Code/pomares-portal/node_modules
mkdir -p "$LOG"

# One browser job at a time: the test lock (scripts/testlock.js; never the process list, gate 13), taken for this
# shell ($$) and held all night -- the harness, the sweep and the retries run under it (LP_TESTLOCK). If a daytime job
# holds it, wait (saying so once a minute, in $LOG/testlock.txt) up to 20 min, then skip the night: LATEST says
# SKIPPED and who held it, and nothing is judged or rolled back.
if ! node "$REPO/scripts/testlock.js" acquire --for $$ --label "nightly $STAMP" 2> "$LOG/testlock.txt"; then
  WHO=$(sed -n 's/.*: held by \(.*\)/test lock held by \1/p' "$LOG/testlock.txt" | tail -1)
  echo "SKIPPED $STAMP: ${WHO:-test lock not taken: $(tail -1 "$LOG/testlock.txt")}; nothing run, nothing rolled back" > "$OUT/LATEST"
  exit 0
fi
export LP_TESTLOCK=$$; trap 'node "$REPO/scripts/testlock.js" release --for $$' EXIT
# The limit: a sleeper signals this shell at MAX_S. Every long step runs through `step`: in the background, in its own
# process group (set -m), and waited for -- a trapped signal ends `wait` at once -- so the trap can stop the step and
# all it started: TERM to the group (the harness's browsers are in groups of their own: playwright closes them on
# TERM), then KILL. Never by searching the process list (gate 13).
STEP=""; WD=""; T_START=$(date +%s)
set -m
stop_group() { kill -TERM -- "-$1" 2>/dev/null; local i; for i in 1 2 3 4 5 6 7 8 9 10; do kill -0 -- "-$1" 2>/dev/null || return 0; sleep 1; done; kill -KILL -- "-$1" 2>/dev/null; }
step() { "$@" & STEP=$!; wait "$STEP"; local rc=$?; STEP=""; return $rc; }
on_exit() { [[ -n "$WD" ]] && kill -KILL -- "-$WD" 2>/dev/null; node "$REPO/scripts/testlock.js" release --for $$; }
on_limit() {
  local was="$STEP"
  [[ -n "$STEP" ]] && stop_group "$STEP"
  echo "FAIL $STAMP: timed out: the nightly run passed its wall-clock limit of $(( MAX_S / 60 )) min ($(( ($(date +%s) - T_START) / 60 )) min in${was:+, a step still running}) and was killed; nothing judged, nothing rolled back, the record not moved; logs $LOG" > "$OUT/LATEST"
  exit 124
}
trap on_exit EXIT; trap on_limit USR1
( sleep "$MAX_S"; kill -USR1 $$ ) & WD=$!
in_wt() { cd "$WT" && exec "$@"; }

cd "$REPO" && git fetch -q origin main || { echo "FAIL $STAMP: git fetch failed" > "$OUT/LATEST"; exit 1; }
REV=$(git rev-parse origin/main)
if [[ -d "$WT" ]]; then git -C "$WT" checkout -q --detach "$REV"; else git worktree add -q --detach "$WT" "$REV"; fi

T0=$(date +%s)
step in_wt ${NIGHTLY_HARNESS_CMD:-node scripts/headless_test.js} > "$LOG/harness.txt" 2>&1; H=$?
T1=$(date +%s)
step in_wt ${NIGHTLY_SWEEP_CMD:-node scripts/race_sweep.js} > "$LOG/race_sweep.txt" 2>&1; R=$?
T2=$(date +%s)

# (2026-12-12) A run with no failed check that is only INCOMPLETE (a stall, a module that never finished) is a
# harness problem, not a game one: re-run each unfinished module alone; only a real FAIL there counts.
if [[ $H -ne 0 ]] && ! grep -q "^FAIL" "$LOG/harness.txt" && grep -q "HARNESS INCOMPLETE" "$LOG/harness.txt"; then
  RETRY_OK=1
  for m in $(grep -oE "HARNESS INCOMPLETE: [a-z0-9_]+_checks ran 0 times" "$LOG/harness.txt" | awk '{print $3}' | sort -u); do
    step in_wt node scripts/run_module.js "$m" > "$LOG/retry_$m.txt" 2>&1 || RETRY_OK=0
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
  step bash "$RB" rollback "$OUT" "$LOG" "$REV" "$GOOD" > "$LOG/rolled.txt"; ROLLED=$(cat "$LOG/rolled.txt")
fi
REC=$([[ -n "${NIGHTLY_NO_ROLLBACK:-}" ]] && echo "record unchanged (NIGHTLY_NO_ROLLBACK)" || bash "$RB" record "$OUT")
{ echo "FAIL $STAMP: $SUMMARY; $ROLLED; $REC"; grep "^FAIL" "$LOG/harness.txt" | head -20; tail -5 "$LOG/race_sweep.txt"; } > "$OUT/LATEST"
exit 1
