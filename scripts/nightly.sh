#!/usr/bin/env bash
# The nightly run (the parent, 2026-12-11): the full harness and the race sweep on origin/main,
# in their own worktree, once a night (launchd, 02:00: deploy/com.littlepilot.nightly.plist).
#
#   bash scripts/nightly.sh            # run it now
#   NIGHTLY_NO_ROLLBACK=1 bash ...     # judge only: never rolls back, never moves the rollback record
#
# THE ORDER (2026-12-22): fetch; the harness without what is behind a hidden switch; the race sweep; every module that did
# not finish, again, alone; THE VERDICT (LATEST, and a rollback if it is one); then the hidden-switch modules, as INFO, with
# whatever time is left. Nothing hidden can slow, stall or roll back his game (scripts/harness_hidden.js says what is).
#
# PASS: every check of his game ran and held. The rev is written to evidence/nightly/last-good.
# FAIL: a check of his game is red (a FAIL line in the harness, the sweep or a re-run). That day's deploys are rolled back
# (deploy.sh --rollback, one rev at a time): back to the rev the server served when the previous run ended
# (evidence/nightly/deployed-at-last-run), or to the last good rev if that comes first -- never a step past the previous
# run's (scripts/nightly_rollback.sh; 2026-12-13: a stale last-good walked the server back six releases). Nothing deployed
# since: nothing rolled back. LATEST has the logs and what was rolled back. Every session reads LATEST first; a FAIL is the
# morning's first job.
# INCOMPLETE: no red, but something NEVER RAN (LATEST names each): nothing is rolled back, last-good stays where it was.
# Every run that reached its verdict, whichever it was, ends by recording the rev the server then serves.
#
# A module that did not finish (its shard stalled or died, or it threw on a timeout: a machine with no time to give reads
# like a game that hangs) is run again alone, WHATEVER else the night found: on 2026-12-21 one page-load timeout
# among 2126 checks cancelled the re-run of three modules. Alone it passes, or it is a real red, or it is named NOT RUN.
#
# THE FETCH (2026-12-22: the Mac, lid shut, woke for two seconds and had no network) is tried for some minutes. Still
# nothing: origin/main as this Mac last knew it is tested, LATEST says so, and nothing is rolled back on that night.
#
# (v261) ONE WALL-CLOCK LIMIT round the whole run, NIGHTLY_MAX_H hours, the machine's sleep counted: past it the step then
# running and everything it started is killed. In the harness: INCOMPLETE, timed out, nothing judged, nothing rolled back, the
# record not moved. Later: what did not run is named NOT RUN and the verdict is given on what did.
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
unset HARNESS_ONLY HARNESS_HIDDEN HARNESS_SHARDS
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
STEP=""; WD=""; T_START=$(date +%s); STAGE=fetch; LIMIT=""
set -m
stop_group() { kill -TERM -- "-$1" 2>/dev/null; local i; for i in 1 2 3 4 5 6 7 8 9 10; do kill -0 -- "-$1" 2>/dev/null || return 0; sleep 1; done; kill -KILL -- "-$1" 2>/dev/null; }
step() { [[ -n "$LIMIT" ]] && return 124; "$@" & STEP=$!; wait "$STEP"; local rc=$?; [[ -n "$LIMIT" ]] && rc=124; STEP=""; return $rc; }
# The sleeper looks at the clock every few seconds (a plain `sleep 5h` stops counting while the Mac sleeps, and the test
# lock would be held into the day), and adds up the time the Mac was asleep, for LATEST.
SLEPT="$LOG/asleep_s.txt"; rm -f "$SLEPT"
arm() { # arm <seconds>
  [[ -n "$WD" ]] && kill -KILL -- "-$WD" 2>/dev/null
  ( end=$(( $(date +%s) + $1 )); last=$(date +%s); lost=0; nap=10; [[ $1 -lt 60 ]] && nap=1
    while [[ $last -lt $end ]]; do sleep $nap; now=$(date +%s); gap=$(( now - last - nap )); last=$now
      [[ $gap -gt 60 ]] && { lost=$(( lost + gap )); echo $lost > "$SLEPT"; }; done
    kill -USR1 $$ ) & WD=$!
  disown "$WD" 2>/dev/null   # (off the job table: killed at the end it printed "Killed: 9" into launchd.err every night, which read like a fault)
}
asleep() { local n; n=$(cat "$SLEPT" 2>/dev/null || echo 0); [[ $n -ge 60 ]] && echo "; the Mac was asleep for $(( n / 60 )) min of it"; }
mins() { echo $(( ($(date +%s) - T_START) / 60 )); }
on_exit() { [[ -n "$WD" ]] && kill -KILL -- "-$WD" 2>/dev/null; node "$REPO/scripts/testlock.js" release --for $$; }
on_limit() {
  local was="$STEP"; LIMIT=1
  [[ -n "$STEP" ]] && stop_group "$STEP"
  [[ "$STAGE" != fetch && "$STAGE" != harness ]] && return   # (the script goes on: every later step is refused, the verdict given on what ran)
  echo "INCOMPLETE $STAMP: timed out: the nightly run passed its wall-clock limit of $(( MAX_S / 60 )) min ($(mins) min in${was:+, a step still running}) and was killed$(asleep); nothing judged, nothing rolled back, the record not moved; logs $LOG" > "$OUT/LATEST"
  exit 124
}
trap on_exit EXIT; trap on_limit USR1
arm "$MAX_S"
command -v caffeinate >/dev/null && { caffeinate -ims -w $$ & disown $!; }   # (awake from the first second: the harness's own starts minutes later. Lid shut on battery, nothing keeps it awake)
in_wt() { cd "$WT" && exec "$@"; }

cd "$REPO" || exit 1
STALE=""
fetch() { GIT_TERMINAL_PROMPT=0 GIT_SSH_COMMAND="ssh -o BatchMode=yes -o ConnectTimeout=20" git fetch -q origin main; }
N=1
until step fetch 2>> "$LOG/fetch.txt"; do
  WAIT=$(echo "${NIGHTLY_BACKOFF:-10 20 40 60 90 120}" | cut -s -d' ' -f$N)
  [[ -z "$WAIT" ]] && { STALE="git fetch failed $N times over $(mins) min (fetch.txt): tested origin/main as this Mac last knew it"; break; }
  echo "$(date +%H:%M:%S) fetch $N failed; again in $WAIT s" >> "$LOG/fetch.txt"; N=$(( N + 1 )); step sleep "$WAIT"
done
REV=$(git rev-parse origin/main)
if [[ -d "$WT" ]]; then git -C "$WT" checkout -q --detach "$REV"; else git worktree add -q --detach "$WT" "$REV"; fi
# never judge a tree that is not REV (a checkout that failed would test yesterday's)
[[ "$(git -C "$WT" rev-parse HEAD 2>/dev/null)" == "$REV" ]] || { echo "INCOMPLETE $STAMP: the nightly's worktree $WT could not be put on ${REV:0:7}; nothing run, nothing rolled back" > "$OUT/LATEST"; exit 1; }

STAGE=harness; T0=$(date +%s)
step in_wt env HARNESS_HIDDEN=skip ${NIGHTLY_HARNESS_CMD:-node scripts/headless_test.js} > "$LOG/harness.txt" 2>&1; H=$?
STAGE=sweep; T1=$(date +%s)
step in_wt ${NIGHTLY_SWEEP_CMD:-node scripts/race_sweep.js} > "$LOG/race_sweep.txt" 2>&1; R=$?
STAGE=retry; T2=$(date +%s)

# WHAT DID NOT FINISH: the modules the harness names, and those that threw on a timeout (their FAIL line is set aside: the
# run alone says whether it is real). Each again, alone, by the harness itself (its watchdog, its solo parts, `inline`).
TIMEOUT_RE='^FAIL  [a-z0-9_]+( \([a-z ]+\))?: module threw .*TimeoutError'
REDS=$(grep '^FAIL' "$LOG/harness.txt" | grep -vE "$TIMEOUT_RE")
AGAIN=$( { grep -oE '^HARNESS INCOMPLETE: [a-z0-9_]+( \([a-z ]+\))? ran 0 times' "$LOG/harness.txt" | awk '{print $3}'
           grep -oE "$TIMEOUT_RE" "$LOG/harness.txt" | awk '{print $2}' | tr -d ':'; } | sort -u)
NOTRUN=""; REPASSED=""
for m in $AGAIN; do
  step in_wt env HARNESS_HIDDEN=skip HARNESS_ONLY="$m" HARNESS_SHARDS=1 ${NIGHTLY_RETRY_CMD:-node scripts/headless_test.js} > "$LOG/retry_$m.txt" 2>&1
  if grep -q '^FAIL' "$LOG/retry_$m.txt"; then REDS="$REDS"$'\n'"$(grep '^FAIL' "$LOG/retry_$m.txt")"
  elif grep -qE '^[1-9][0-9]*/[0-9]+ checks passed$' "$LOG/retry_$m.txt"; then REPASSED="$REPASSED $m"
  else NOTRUN="$NOTRUN $m"; fi
done
# (the harness ended badly and named nothing to run again: it died before its count, or a module ran twice)
[[ $H -ne 0 && -z "$AGAIN" && -z "$REDS" ]] && NOTRUN="$NOTRUN the-harness-itself(exit-$H)"
SWEEP_REDS=$(grep '^FAIL' "$LOG/race_sweep.txt")
[[ $R -ne 0 && -z "$SWEEP_REDS" ]] && NOTRUN="$NOTRUN race-sweep(exit-$R)"
REDS=$(printf '%s\n%s\n' "$REDS" "$SWEEP_REDS" | grep '^FAIL')

COUNT=$(grep -E "^[0-9]+/[0-9]+ checks passed" "$LOG/harness.txt" | tail -1)
NREDS=$(grep -c '^FAIL' <<<"$REDS")
SUMMARY="rev ${REV:0:7}; harness $(( (T1-T0)/60 )) min, ${COUNT:-no count line} (exit $H); race sweep $(( (T2-T1)/60 )) min (exit $R); $NREDS red(s) in his game${NOTRUN:+; NOT RUN:$NOTRUN}${REPASSED:+; did not finish in the full run, run again alone and passed:$REPASSED}${LIMIT:+; stopped by the limit of $(( MAX_S / 60 )) min}$(asleep)${STALE:+; $STALE}; logs $LOG"

# THE VERDICT. The limit's work is done; the server's side gets ten minutes of its own.
STAGE=verdict; LIMIT=""; arm 600
RB="$REPO/scripts/nightly_rollback.sh"
# (sets REC; never inside $( ): there the limit could not stop an ssh that hangs)
record() { REC="record unchanged (NIGHTLY_NO_ROLLBACK)"; [[ -n "${NIGHTLY_NO_ROLLBACK:-}" ]] && return
  step bash "$RB" record "$OUT" > "$LOG/record.txt"; REC=$(cat "$LOG/record.txt"); REC=${REC:-the record was not written}; }
# A CAREFUL NIGHT (the parent, 2026-12-23: the first night on v275 to v279, "don't let one red take all four away from
# him"; and 2026-12-24, for the nights of the 25th and the 26th). On a night whose date stands on a line of
# evidence/nightly/careful-night, and on no other, a FAIL rolls back only if a red
# says the game will not start, crashes or leaves him stuck (SEVERE_RE: a page error, a module that threw, the word in the
# check's own name), and then only as far as the newest release that does not have it: the modules those reds belong to
# (found by the check's label in the scripts) are run again, alone, on each release deployed since the previous run,
# newest first (the server's history; a module a release does not have yet cannot be red there). The first without a
# severe red is where the walk stops. None found, no module found, the history not read, or the time up (NIGHTLY_BISECT_S):
# the whole day's deploys, as on any night. Every other red is in LATEST for the morning, and nothing moves.
SEVERE_RE=${NIGHTLY_SEVERE_RE:-'pageerror|page error|module threw|stuck|crash|not start|never start|blank'}
careful() {
  local sev; sev=$(grep -iE "$SEVERE_RE" <<<"$REDS")
  if [[ -z "$sev" ]]; then ROLLED="not rolled back (a careful night, evidence/nightly/careful-night: no red says the game will not start, crashes or leaves him stuck)"; return; fi
  local prev mods="" label f line r have m target="" why="no module found for them"
  prev=$(cat "$OUT/deployed-at-last-run" 2>/dev/null | tr -d '[:space:]')
  while IFS= read -r line; do
    label=$(sed -E 's/^FAIL +//; s/:.*//; s/ \([a-z ]+\)$//' <<<"$line"); [[ -z "$label" ]] && continue
    if [[ -f "$WT/scripts/$label.js" ]]; then mods="$mods $label"; continue; fi
    for f in $(grep -lF -- "$label" "$WT"/scripts/*_checks.js 2>/dev/null); do mods="$mods $(basename "$f" .js)"; done
    grep -qF -- "$label" "$WT/scripts/headless_test.js" 2>/dev/null && mods="$mods inline"
  done <<<"$sev"
  mods=$(tr ' ' '\n' <<<"$mods" | grep . | sort -u | tr '\n' ' ')
  LIMIT=""; arm "${NIGHTLY_BISECT_S:-5400}"
  if [[ -n "$mods" && "$prev" =~ ^[0-9a-f]{40}$ ]]; then
    why="every release since the previous run has them"
    step bash "$RB" history "$OUT" > "$LOG/history.txt" 2>> "$LOG/rollback.txt"
    for r in $(awk -v p="$prev" '$0==p{n=NR} {a[NR]=$0} END{if(n) for(i=NR-1;i>n;i--) print a[i]}' "$LOG/history.txt"); do
      [[ -n "$LIMIT" ]] && { why="the time for it ran out"; break; }
      ${NIGHTLY_BISECT_CO:-git -C "$WT" checkout -q --detach} "$r" 2>> "$LOG/rollback.txt" || { why="${r:0:7} could not be checked out"; break; }
      have=""; for m in $mods; do [[ "$m" == inline || -f "$WT/scripts/$m.js" ]] && have="$have,$m"; done; have=${have#,}
      if [[ -z "$have" ]]; then target=$r; break; fi
      step in_wt env HARNESS_HIDDEN=skip HARNESS_ONLY="$have" HARNESS_SHARDS=1 ${NIGHTLY_RETRY_CMD:-node scripts/headless_test.js} > "$LOG/bisect_${r:0:7}.txt" 2>&1
      if grep -qE '^[0-9]+/[0-9]+ checks passed' "$LOG/bisect_${r:0:7}.txt" && ! grep '^FAIL' "$LOG/bisect_${r:0:7}.txt" | grep -qiE "$SEVERE_RE"; then target=$r; break; fi
    done
    git -C "$WT" checkout -q --detach "$REV" 2>/dev/null
  fi
  LIMIT=""; arm 600
  step bash "$RB" rollback "$OUT" "$LOG" "$REV" "${target:-$GOOD}" > "$LOG/rolled.txt"; ROLLED=$(cat "$LOG/rolled.txt"); ROLLED=${ROLLED:-the rollback was cut off before its result: look at the server}
  if [[ -n "$target" ]]; then ROLLED="a careful night: $(grep -c . <<<"$sev") red(s) say will-not-start, crash or stuck (${mods% }); ${target:0:7} is the newest release without them; $ROLLED"
  else ROLLED="a careful night: $(grep -c . <<<"$sev") red(s) say will-not-start, crash or stuck; no release to stop at ($why), so the day's deploys; $ROLLED"; fi
}
CODE=0
if [[ $NREDS -eq 0 && -z "$NOTRUN" ]]; then
  echo "$REV" > "$OUT/last-good"
  record; echo "PASS $STAMP: $SUMMARY; $REC" > "$OUT/LATEST"
elif [[ $NREDS -eq 0 ]]; then
  CODE=3
  record; echo "INCOMPLETE $STAMP: no check of his game is red, but not everything ran; nothing rolled back; $SUMMARY; $REC" > "$OUT/LATEST"
else
  CODE=1; GOOD=$(cat "$OUT/last-good" 2>/dev/null)
  if [[ -n "${NIGHTLY_NO_ROLLBACK:-}" ]]; then ROLLED="not rolled back (NIGHTLY_NO_ROLLBACK)"
  elif [[ -n "$STALE" ]]; then ROLLED="not rolled back: the fetch failed, so this may not be the rev he has"
  elif [[ -n "$GOOD" && "$GOOD" == "$REV" ]]; then ROLLED="nothing to roll back: the last good rev is this one (a flaky check or the harness itself)"
  elif cat "$OUT/careful-night" 2>/dev/null | tr -d ' \t\r' | grep -xF "$STAMP" >/dev/null; then careful
  else step bash "$RB" rollback "$OUT" "$LOG" "$REV" "$GOOD" > "$LOG/rolled.txt"; ROLLED=$(cat "$LOG/rolled.txt"); ROLLED=${ROLLED:-the rollback was cut off before its result: look at the server}
  fi
  record
  { echo "FAIL $STAMP: $SUMMARY; $ROLLED; $REC"; head -20 <<<"$REDS"; } > "$OUT/LATEST"
fi

# BEHIND A HIDDEN SWITCH: after the verdict, in what is left of the limit. It can add one INFO line to LATEST, nothing else.
STAGE=hidden; LIMIT=""; LEFT=$(( MAX_S - ($(date +%s) - T_START) ))
LIST=$(node "$WT/scripts/harness_hidden.js" 2>/dev/null)
if [[ -z "$LIST" ]]; then :
elif [[ $LEFT -lt ${NIGHTLY_HIDDEN_MIN_S:-1200} ]]; then echo "INFO  behind a hidden switch: not run, no time left ($LIST)" >> "$OUT/LATEST"
else
  arm "$LEFT"
  step in_wt env HARNESS_HIDDEN=only HARNESS_ONLY="$LIST" ${NIGHTLY_HIDDEN_CMD:-node scripts/headless_test.js} > "$LOG/hidden.txt" 2>&1
  # (cut off: the harness prints its shards' logs only at its end, so what they did judge is read off them)
  if [[ -n "$LIMIT" ]]; then cat "$WT"/evidence/harness-shard-*.txt >> "$LOG/hidden.txt" 2>/dev/null
    echo "INFO  behind a hidden switch: not finished; $(grep -c '^INFO  hidden PASS' "$LOG/hidden.txt") held, $(grep -c '^INFO  hidden FAIL' "$LOG/hidden.txt") red" >> "$LOG/hidden.txt"; fi
  L=$(grep '^INFO  behind a hidden switch' "$LOG/hidden.txt" | tail -1)
  NR=$(grep -oE '^HARNESS INCOMPLETE: [a-z0-9_]+ ran 0 times' "$LOG/hidden.txt" | awk '{print $3}' | tr '\n' ' ')
  echo "${L:-INFO  behind a hidden switch: not finished}${NR:+; not run: $NR}${LIMIT:+; stopped by the limit}; hidden.txt" >> "$OUT/LATEST"
fi
exit $CODE
