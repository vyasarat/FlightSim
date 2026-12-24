#!/usr/bin/env bash
# The nightly's rollback, dry (2026-12-13): scripts/nightly_rollback.sh against a stub server -- no ssh, no droplet.
# The stub keeps deployed-rev and history in a temp dir and answers `--rollback` as deploy.sh does (the last history
# line that is not the deployed rev; the rolled-off rev dropped from the history).
# (2026-12-14) The walk is ONE ssh session now (nightly_rollback.sh WALK, sent down `bash -s`): the stub runs that same
# script against its own files, counts every connection made to it, and each case says how many the rollback may use
# -- one. A stub that refuses its Nth connection (FAKE_REFUSE_AT) is the night of 2026-12-14, when the server refused
# one after some twenty in ten seconds.
#   bash scripts/nightly_dryrun.sh      # prints each case; exit 1 if any is wrong
set -uo pipefail
REPO="$(cd "$(dirname "$0")/.." && pwd)"
TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT
rev() { printf '%04d%036x' "$1" 0; }   # a fake 40-hex rev per release number (0248000... is v248)

cat > "$TMP/ssh" <<'STUB'
#!/usr/bin/env bash
# stub ssh: <host> <command...>, the server's state under $FAKE_SRV; every call is one connection, counted in $D/calls
shift; c="$*"; D=$FAKE_SRV
echo "$c" >> "$D/calls"
if [[ -n "${FAKE_REFUSE_AT:-}" && $(grep -c . "$D/calls") -eq $FAKE_REFUSE_AT ]]; then echo "kex_exchange_identification: read: Operation timed out" >&2; exit 255; fi
case "$c" in
  "bash -s -- "*)
    # the walk, sent down this one connection on stdin: run as the server would, against the stub's files
    # shellcheck disable=SC2086
    NIGHTLY_STATE=$D NIGHTLY_ROLL=$D/roll.sh bash -s -- ${c#bash -s -- } ;;
  *deployed-rev*) cat "$D/deployed-rev" ;;
  *history*) cat "$D/history" ;;
  *) echo "stub ssh: unknown command: $c" >&2; exit 9 ;;
esac
STUB
chmod +x "$TMP/ssh"
export NIGHTLY_SSH="$TMP/ssh" NIGHTLY_PAUSE=0
# the stub's deploy.sh --rollback: to the last history line that is not the deployed rev, which is dropped from the history
cat > "$TMP/roll.sh" <<'ROLL'
D=$NIGHTLY_STATE
DEP=$(cat "$D/deployed-rev"); T=$(grep -vxF "$DEP" "$D/history" | tail -1)
[[ -z "$T" ]] && { echo "no earlier rev"; exit 1; }
cat > /dev/null   # (a step that reads its stdin dry, as a careless one on the server might: the walk must survive it)
echo "rolled $DEP -> $T"; echo "$T" > "$D/deployed-rev"; echo "$DEP" >> "$D/rolled"
grep -vxF "$DEP" "$D/history" > "$D/h.tmp"; mv "$D/h.tmp" "$D/history"
ROLL

BAD=0
# case <name> <history releases> <deployed release> <previous run's release or ""> <last-good release> <want rolled count> <want final release>
run_case() {
  local name=$1 hist=$2 dep=$3 prev=$4 good=$5 wantN=$6 wantAt=$7
  export FAKE_SRV="$TMP/$name"; mkdir -p "$FAKE_SRV" "$TMP/out-$name" "$TMP/log-$name"; : > "$FAKE_SRV/rolled"; : > "$FAKE_SRV/calls"; cp "$TMP/roll.sh" "$FAKE_SRV/roll.sh"
  for v in $hist; do rev "$v"; echo; done > "$FAKE_SRV/history"
  rev "$dep" > "$FAKE_SRV/deployed-rev"
  if [[ -n "$prev" ]]; then rev "$prev" > "$TMP/out-$name/deployed-at-last-run"; fi
  local line; line=$(bash "$REPO/scripts/nightly_rollback.sh" rollback "$TMP/out-$name" "$TMP/log-$name" "$(rev "$dep")" "$(rev "$good")")
  local n; n=$(grep -c . "$FAKE_SRV/rolled"); local at; at=$(cat "$FAKE_SRV/deployed-rev")
  local conns; conns=$(grep -c . "$FAKE_SRV/calls")   # the connections the rollback made (before `record` makes its one)
  local want_conns=${WANT_CONNS:-1}; [[ -z "$prev" ]] && want_conns=0   # (no record: nothing is asked of the server at all)
  unset FAKE_REFUSE_AT
  local rec; rec=$(bash "$REPO/scripts/nightly_rollback.sh" record "$TMP/out-$name"); local recd; recd=$(cat "$TMP/out-$name/deployed-at-last-run" 2>/dev/null)
  local ok=OK; [[ $n -eq $wantN && "$at" == "$(rev "$wantAt")" && "$recd" == "$at" && $conns -eq $want_conns && "$line" == *"${WANT_SAYS:-}"* ]] || { ok=WRONG; BAD=1; }
  echo "$ok  $name: $n rollback(s) (want $wantN) in $conns ssh connection(s) (want $want_conns), the server now on v$((10#${at:0:4})) (want v$wantAt); LATEST would say: \"$line\"; then: \"$rec\""
  unset WANT_CONNS WANT_SAYS
}
#            name                           history (oldest first)        deployed prev  last-good  rolled  ends on
run_case "a-one-deploy-today"               "242 243 244 245 246 247 248"  248      247   247        1       247
run_case "b-none-today"                     "242 243 244 245 246 247 248"  248      248   242        0       248
run_case "c-stale-last-good"                "242 243 244 245 246 247 248"  248      247   242        1       247
run_case "d-two-deploys-today"              "242 243 244 245 246 247 248"  248      246   242        2       246
run_case "e-no-record"                      "242 243 244 245 246 247 248"  248      ""    242        0       248
run_case "f-last-good-after-the-record"     "242 243 244 245 246 247 248"  248      245   247        1       247
# (2026-12-14) six deploys since the previous run: all six steps, down the one connection
WANT_SAYS="rolled back 6 deploy(s) to 0242000"
run_case "g-six-step-walk"                  "242 243 244 245 246 247 248"  248      242   240        6       242
# the bound: the last good rev is eight releases back, the record two -- the walk stops AT the record
WANT_SAYS="rolled back 2 deploy(s) to 0246000, the rev deployed at the previous run"
run_case "h-stops-at-the-record"            "240 241 242 243 244 245 246 247 248"  248  246   240        2       246
# the record's rev is not in the server's history: not one step
WANT_SAYS="is not in the server's history"
run_case "i-record-not-in-the-history"      "242 243 244 245 246 247 248"  248      230   242        0       248
# more deploys than MAX_STEPS since the record: it stops at ten, and says it did not arrive
WANT_SAYS="did not arrive"
run_case "k-max-steps"                      "230 231 232 233 234 235 236 237 238 239 240 241 242 243 244 245 246 247 248"  248  230  229  10  238
# the server refuses the walk's connection (2026-12-14's night): nothing is rolled back, LATEST says the session failed
# and where the server is (two connections: the walk's, refused, and one read of the rev after a pause)
export FAKE_REFUSE_AT=1; WANT_CONNS=2; WANT_SAYS="one ssh session failed or was cut before its result (rollback.txt) (the server now on 0248000)"
run_case "j-connection-refused"             "242 243 244 245 246 247 248"  248      246   242        0       248

# (v261) THE NIGHT'S WALL-CLOCK LIMIT (scripts/nightly.sh NIGHTLY_MAX_H), dry: nightly.sh itself, as it stands, in a
# throwaway clone with its own test lock (LP_TESTLOCK_PATH) and a "harness" that never ends and has a child of its own
# (NIGHTLY_HARNESS_CMD), under a limit of 3 s (NIGHTLY_MAX_S). It must: stop inside the limit and a kill's grace, leave
# neither the step nor its child alive, write LATEST "INCOMPLETE ... timed out", free the lock, and ask the server nothing
# (no connection: nothing rolled back, the record not written).
limit_case() {
  local W="$TMP/limit"; mkdir -p "$W/o/scripts" "$W/srv"; : > "$W/srv/calls"
  cat > "$W/o/scripts/slow.sh" <<'SLOW'
#!/usr/bin/env bash
sleep 300 & echo $! > "$SLOW_PIDS.child"
echo $$ > "$SLOW_PIDS.step"
wait
SLOW
  ( cd "$W/o" && git init -q -b main . && git add -A && git -c user.name=dry -c user.email=dry@example.invalid commit -q -m dry ) || { echo "WRONG l-wall-clock-limit: no throwaway repo"; BAD=1; return; }
  git clone -q "$W/o" "$W/FlightSim" && mkdir -p "$W/FlightSim/scripts"
  cp "$REPO/scripts/nightly.sh" "$REPO/scripts/nightly_rollback.sh" "$REPO/scripts/testlock.js" "$W/FlightSim/scripts/"
  local t0; t0=$(date +%s)
  FAKE_SRV="$W/srv" SLOW_PIDS="$W/pid" LP_TESTLOCK_PATH="$W/lock.json" NIGHTLY_MAX_S=3 NIGHTLY_HARNESS_CMD="bash scripts/slow.sh" \
    bash "$W/FlightSim/scripts/nightly.sh" > "$W/out.txt" 2>&1; local code=$?
  local took=$(( $(date +%s) - t0 )) latest; latest=$(cat "$W/FlightSim/evidence/nightly/LATEST" 2>/dev/null)
  sleep 1
  local alive=0 f; for f in "$W/pid.step" "$W/pid.child"; do [[ -s "$f" ]] && kill -0 "$(cat "$f")" 2>/dev/null && alive=$((alive + 1)); done
  local lock; lock=$(LP_TESTLOCK_PATH="$W/lock.json" node "$W/FlightSim/scripts/testlock.js" status 2>&1 | head -1)
  local conns; conns=$(grep -c . "$W/srv/calls")
  local ok=OK
  [[ $code -eq 124 && $took -le 20 && -s "$W/pid.step" && -s "$W/pid.child" && $alive -eq 0 && "$latest" == "INCOMPLETE "*"timed out"*"nothing rolled back"* && "$lock" == free* \
     && $conns -eq 0 && ! -e "$W/FlightSim/evidence/nightly/deployed-at-last-run" && ! -e "$W/FlightSim/evidence/nightly/last-good" ]] || { ok=WRONG; BAD=1; }
  echo "$ok  l-wall-clock-limit: nightly.sh under a 3 s limit with a harness that never ends: exit $code (want 124) after $took s, $alive of its 2 processes left alive (want 0), the lock: $lock, $conns ssh connection(s) (want 0); LATEST: \"$latest\""
  # ... and a night that ends in time goes through the same `step`s untouched: both steps run, exit 0, LATEST says PASS,
  # the lock is free (NIGHTLY_NO_ROLLBACK: judge only, the server is asked nothing)
  FAKE_SRV="$W/srv" LP_TESTLOCK_PATH="$W/lock.json" NIGHTLY_NO_ROLLBACK=1 NIGHTLY_HARNESS_CMD="touch $W/ran.harness" NIGHTLY_SWEEP_CMD="touch $W/ran.sweep" \
    bash "$W/FlightSim/scripts/nightly.sh" > "$W/out2.txt" 2>&1; code=$?
  latest=$(cat "$W/FlightSim/evidence/nightly/LATEST" 2>/dev/null); lock=$(LP_TESTLOCK_PATH="$W/lock.json" node "$W/FlightSim/scripts/testlock.js" status 2>&1 | head -1)
  ok=OK; [[ $code -eq 0 && -e "$W/ran.harness" && -e "$W/ran.sweep" && "$latest" == "PASS "* && "$lock" == free* && $(grep -c . "$W/srv/calls") -eq 0 ]] || { ok=WRONG; BAD=1; }
  echo "$ok  m-inside-the-limit: the same nightly.sh with a harness and a sweep that end: exit $code (want 0), the lock: ${lock%% *}; LATEST: \"${latest:0:60}...\""
}
limit_case

# (2026-12-22) THE NIGHT'S VERDICT, dry: nightly.sh itself in a throwaway clone, its harness, sweep, re-runs and hidden step
# replaced by scripts that print what a night printed, its server the stub above (v248 deployed, v247 at the previous
# run). Each case: what the night prints, how LATEST must start and what it must say, how many deploys come off.
night_setup() {
  local W="$TMP/night"; mkdir -p "$W/o/scripts" "$W/bin"
  cp "$REPO/scripts/harness_hidden.js" "$W/o/scripts/"
  ( cd "$W/o" && git init -q -b main . && git add -A && git -c user.name=dry -c user.email=dry@example.invalid commit -q -m dry )
  git clone -q "$W/o" "$W/FlightSim"
  cp "$REPO/scripts/nightly.sh" "$REPO/scripts/nightly_rollback.sh" "$REPO/scripts/testlock.js" "$W/FlightSim/scripts/"
  echo 'cat "$NIGHT/harness"; echo "$HARNESS_HIDDEN" > "$NIGHT/saw.harness"; exit $(cat "$NIGHT/harness.code")' > "$W/bin/harness.sh"
  echo 'cat "$NIGHT/sweep"; [ -n "${SWEEP_SLEEPS:-}" ] && sleep $SWEEP_SLEEPS; exit $(cat "$NIGHT/sweep.code")' > "$W/bin/sweep.sh"
  echo 'echo "$HARNESS_ONLY" >> "$NIGHT/retried"; cat "$NIGHT/retry.$HARNESS_ONLY" 2>/dev/null' > "$W/bin/retry.sh"
  echo 'head -1 "$OUTD/LATEST" > "$NIGHT/latest.at.hidden"; echo "$HARNESS_HIDDEN $HARNESS_ONLY" > "$NIGHT/saw.hidden"; cat "$NIGHT/hidden"; exit 4' > "$W/bin/hidden.sh"
}
# night_case <name> <LATEST starts with> <LATEST holds (a glob)> <want rolled> <want re-run, space-separated>
night_case() {
  local name=$1 start=$2 holds=$3 wantN=$4 wantR=$5 W="$TMP/night"; local N="$W/$name" O="$W/FlightSim/evidence/nightly"
  export FAKE_SRV="$N/srv"; mkdir -p "$FAKE_SRV"; : > "$FAKE_SRV/rolled"; : > "$FAKE_SRV/calls"; cp "$TMP/roll.sh" "$FAKE_SRV/roll.sh"
  for v in 245 246 247 248; do rev "$v"; echo; done > "$FAKE_SRV/history"; rev 248 > "$FAKE_SRV/deployed-rev"
  rm -rf "$O"; mkdir -p "$O"; rev "${PREVV:-247}" > "$O/deployed-at-last-run"; rev 246 > "$O/last-good"
  [[ -n "${CAREFUL:-}" ]] && printf '2001-01-01\n%s\n' "$(date +%Y-%m-%d)" > "$O/careful-night"   # (one date a line)
  [[ -n "${CAREFUL_OLD:-}" ]] && echo 2001-01-01 > "$O/careful-night"
  [[ -f "$N/harness" ]] || printf 'PASS  a\n1/1 checks passed\n' > "$N/harness"; [[ -f "$N/harness.code" ]] || echo 0 > "$N/harness.code"
  [[ -f "$N/sweep" ]] || echo "PASS race" > "$N/sweep"; [[ -f "$N/sweep.code" ]] || echo 0 > "$N/sweep.code"
  [[ -f "$N/hidden" ]] || echo "INFO  behind a hidden switch (x): 1/2 held; red: [dusk_checks] DK1" > "$N/hidden"
  NIGHT="$N" OUTD="$O" LP_TESTLOCK_PATH="$W/lock.json" NIGHTLY_BACKOFF="0 0 0" NIGHTLY_HARNESS_CMD="bash $W/bin/harness.sh" NIGHTLY_SWEEP_CMD="bash $W/bin/sweep.sh" \
    NIGHTLY_RETRY_CMD="bash $W/bin/retry.sh" NIGHTLY_HIDDEN_CMD="bash $W/bin/hidden.sh" bash "$W/FlightSim/scripts/nightly.sh" > "$N/out.txt" 2>&1
  # (bash's own race under set -m: a step that ends at once is gone before its parent files it in its group. Harmless)
  sed -i '' '/child setpgid .*Operation not permitted/d' "$N/out.txt"
  local latest; latest=$(cat "$O/LATEST" 2>/dev/null); local n; n=$(grep -c . "$FAKE_SRV/rolled"); local rr; rr=$(cat "$N/retried" 2>/dev/null | tr '\n' ' ' | sed 's/ $//')
  local good=same; [[ "$(cat "$O/last-good")" == "$(rev 246)" ]] || good=moved; local wantG=same; [[ "$start" == PASS ]] && wantG=moved
  local ok=OK
  # shellcheck disable=SC2053
  [[ "$latest" == "$start "* && "$latest" == $holds && $n -eq $wantN && "$rr" == "$wantR" && $good == $wantG && ( ! -s "$N/out.txt" || -n "${NO_HIDDEN:-}" ) && "$(cat "$O/deployed-at-last-run")" == "$(cat "$FAKE_SRV/deployed-rev")" \
     && ( -n "${NO_HIDDEN:-}" || ( "$(head -1 "$N/latest.at.hidden")" == "$start "* && "$(cat "$N/saw.hidden")" == "only dusk_checks,"* ) ) && "$(cat "$N/saw.harness")" == skip ]] || { ok=WRONG; BAD=1; }
  echo "$ok  $name: $n rolled back (want $wantN), re-run alone: \"$rr\" (want \"$wantR\"), last-good $good (want $wantG); LATEST: \"$latest\""
  [[ -s "$N/out.txt" && -z "${NO_HIDDEN:-}" ]] && { echo "      it also printed:"; head -5 "$N/out.txt"; }
  unset NO_HIDDEN
}
night() { mkdir -p "$TMP/night/$1"; cat > "$TMP/night/$1/$2"; }
night_setup
night_case n-all-green PASS '*0 red(s)*behind a hidden switch*red: \[dusk_checks\] DK1*' 0 ""
night o-a-red harness <<<$'FAIL  car: x\n0/1 checks passed'; night o-a-red harness.code <<<1
night_case o-a-red FAIL '*rolled back 1 deploy(s)*FAIL  car: x*' 1 ""
night p-hidden-red harness <<<$'PASS  a\nINFO  hidden FAIL  [dadmode_checks] dad/full: x\n1/1 checks passed'
night_case p-hidden-red PASS '*0 red(s)*' 0 ""
# what dad mode leaves behind after EXIT is his game's: a red there rolls back (the parent, 2026-12-22)
night pa-dad-leftover harness <<<$'INFO  hidden PASS  [audit_dad_checks] DAD-1: entered\nFAIL  DAD-1: no dad mode sound is left\n0/1 checks passed'; night pa-dad-leftover harness.code <<<1
night_case pa-dad-leftover FAIL '*1 red(s)*rolled back 1 deploy(s)*FAIL  DAD-1*' 1 ""
# ... and dad mode throwing before those checks ran is a module not run, not a red
night pb-dad-threw harness <<<$'INFO  hidden FAIL  [dadmode_checks] dadmode_checks: module threw\nHARNESS INCOMPLETE: dadmode_checks ran 0 times, not once\n9/9 checks passed (INCOMPLETE -- 1 problem(s) above)'; night pb-dad-threw harness.code <<<3
night pb-dad-threw retry.dadmode_checks <<<$'PASS  t\n\n9/9 checks passed (INCOMPLETE -- dadmode_checks threw behind a hidden switch)'
night_case pb-dad-threw INCOMPLETE '*nothing rolled back*NOT RUN: dadmode_checks*' 0 "dadmode_checks"
# Dec 20: one module past its ceiling; alone it finishes
D20=$'PASS  a\nHARNESS STALLED: dusk ...\nHARNESS STALLED in shard 3\nHARNESS INCOMPLETE: shard 3 never reached its own count\nHARNESS INCOMPLETE: titan_checks ran 0 times, not once\n\n2123/2123 checks passed (INCOMPLETE -- 3 problem(s) above)'
night q-never-ran-then-ran harness <<<"$D20"; night q-never-ran-then-ran harness.code <<<3; night q-never-ran-then-ran retry.titan_checks <<<$'PASS  t\n\n84/84 checks passed\nNOT A SHIPPING RUN: x'
night_case q-never-ran-then-ran PASS '*passed: titan_checks*' 0 "titan_checks"
night r-never-ran harness <<<"$D20"; night r-never-ran harness.code <<<3; night r-never-ran retry.titan_checks <<<$'PASS  t\n\n1/1 checks passed (STALLED -- incomplete)'
night_case r-never-ran INCOMPLETE '*nothing rolled back*NOT RUN: titan_checks*' 0 "titan_checks"
# Dec 21: three modules never ran AND one page-load timeout, which used to cancel the re-run
D21=$'FAIL  fireworksbarge_checks: module threw  — TimeoutError: page.goto: Timeout 60000ms exceeded. (at x)\nHARNESS STALLED in shard 0\nHARNESS INCOMPLETE: shuttle_field_checks ran 0 times, not once\nHARNESS INCOMPLETE: robot_play_checks (airport) ran 0 times, not once\nHARNESS INCOMPLETE: inline ran 0 times, not once\n\n2125/2126 checks passed (INCOMPLETE -- 9 problem(s) above)'
R21="fireworksbarge_checks inline robot_play_checks shuttle_field_checks"
for c in s-dec-21 t-dec-21-real; do night $c harness <<<"$D21"; night $c harness.code <<<1; for m in $R21; do night $c retry.$m <<<$'PASS  t\n3/3 checks passed'; done; done
night_case s-dec-21 PASS '*2125/2126*' 0 "$R21"
night t-dec-21-real retry.shuttle_field_checks <<<$'FAIL  B1b: a wall\n0/1 checks passed'
night_case t-dec-21-real FAIL '*1 red(s)*rolled back 1 deploy(s)*FAIL  B1b: a wall*' 1 "$R21"
night u-harness-died harness <<<'HARNESS ERROR: x'; night u-harness-died harness.code <<<2
night_case u-harness-died INCOMPLETE '*NOT RUN: the-harness-itself(exit-2)*' 0 ""
night v-sweep-red sweep <<<'FAIL race band'; night v-sweep-red sweep.code <<<1
night_case v-sweep-red FAIL '*FAIL race band*' 1 ""
night w-sweep-died sweep <<<'Error: x'; night w-sweep-died sweep.code <<<1
night_case w-sweep-died INCOMPLETE '*NOT RUN: race-sweep(exit-1)*' 0 ""
# the limit falls in the sweep: the harness's verdict stands, its red still counts (Dec 20: it was thrown away)
night x-limit-in-the-sweep harness <<<$'FAIL  car: x\n0/1 checks passed'; night x-limit-in-the-sweep harness.code <<<1
export NIGHTLY_MAX_S=8 SWEEP_SLEEPS=60 NO_HIDDEN=1
night_case x-limit-in-the-sweep FAIL '*NOT RUN: race-sweep(exit-124)*stopped by the limit*hidden switch: not run, no time left*' 1 ""
unset NIGHTLY_MAX_S SWEEP_SLEEPS
# (2026-12-23) A CAREFUL NIGHT (evidence/nightly/careful-night holds the night's date): a red that is not will-not-start,
# crash or stuck moves nothing; one that is rolls back to the newest release without it, found by running its module
# again on each release since the previous run (v245 here: three deploys since); none found, the day's deploys (here to v246, the last good one, where the walk stops on any night).
export CAREFUL=1 PREVV=245 NIGHTLY_BISECT_CO=true
night ca-careful-plain-red harness <<<$'FAIL  car: x\n0/1 checks passed'; night ca-careful-plain-red harness.code <<<1
night_case ca-careful-plain-red FAIL '*not rolled back (a careful night*FAIL  car: x*' 0 ""
night cb-careful-no-module harness <<<$'FAIL  car: pageerror: x is not defined\n0/1 checks passed'; night cb-careful-no-module harness.code <<<1
night_case cb-careful-no-module FAIL '*no release to stop at (no module found*rolled back 2 deploy(s)*' 2 ""
: > "$TMP/night/FlightSim-nightly/scripts/new_checks.js"
CN=$'FAIL  new_checks: module threw  \xe2\x80\x94 TypeError: x\n0/1 checks passed'
night cc-careful-one-release harness <<<"$CN"; night cc-careful-one-release harness.code <<<1; night cc-careful-one-release retry.new_checks <<<$'PASS  t\n1/1 checks passed'
night_case cc-careful-one-release FAIL '*0247000 is the newest release without them*rolled back 1 deploy(s)*' 1 "new_checks"
night cd-careful-all-red harness <<<"$CN"; night cd-careful-all-red harness.code <<<1; night cd-careful-all-red retry.new_checks <<<"$CN"
night_case cd-careful-all-red FAIL '*every release since the previous run has them*rolled back 2 deploy(s)*' 2 "new_checks new_checks"
rm "$TMP/night/FlightSim-nightly/scripts/new_checks.js"
unset CAREFUL PREVV NIGHTLY_BISECT_CO
# (2026-12-24) the careful nights are over (only a past date stands in the file): a plain red rolls back as on any night
CAREFUL_OLD=1; night ce-careful-over harness <<<$'FAIL  car: x\n0/1 checks passed'; night ce-careful-over harness.code <<<1
night_case ce-careful-over FAIL '*rolled back 1 deploy(s)*FAIL  car: x*' 1 ""; unset CAREFUL_OLD
# Dec 22: the fetch never works. The rev this Mac last knew is judged; a red on it rolls nothing back
git -C "$TMP/night/FlightSim" remote set-url origin "$TMP/night/nowhere"
night_case y-no-network PASS '*git fetch failed 4 times*' 0 ""
night z-no-network-red harness <<<$'FAIL  car: x\n0/1 checks passed'; night z-no-network-red harness.code <<<1
night_case z-no-network-red FAIL '*git fetch failed 4 times*not rolled back: the fetch failed*' 0 ""
# ... and one that works at the third try
printf '#!/bin/bash\nif [[ " $* " == *" fetch "* && $(cat "$NIGHT/tries" 2>/dev/null | wc -l) -lt 2 ]]; then echo x >> "$NIGHT/tries"; echo "ssh: connect to host github.com port 22: Undefined error: 0" >&2; exit 128; fi\nexec /usr/bin/git "$@"\n' > "$TMP/night/git"; chmod +x "$TMP/night/git"
git -C "$TMP/night/FlightSim" remote set-url origin "$TMP/night/o"
sed -i '' "s#^export PATH=#export PATH=$TMP/night:#" "$TMP/night/FlightSim/scripts/nightly.sh"
night_case za-fetch-third-try PASS '*0 red(s)*' 0 ""
[[ "$(grep -c 'again in' "$TMP/night/FlightSim/evidence/nightly/$(date +%Y-%m-%d)/fetch.txt")" == 2 && "$(cat "$TMP/night/FlightSim/evidence/nightly/LATEST")" != *"fetch failed"* ]] || { echo "WRONG  za: not two retries, or LATEST says the fetch failed"; BAD=1; }
[[ $BAD -eq 0 ]] && echo "dry run: all cases right" || echo "dry run: WRONG"
exit $BAD
