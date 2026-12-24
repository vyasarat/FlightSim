#!/usr/bin/env bash
# The nightly's server side (2026-12-13): what a failing nightly may roll back, and the record that bounds it.
# CLAUDE.md: a failing nightly "rolls back that day's deploy" -- only the deploys made since the previous nightly run, never
# every release since the last green one. (On 2026-12-13 last-good still held d113ef4, every run since it incomplete, and
# the rollback walked the server back six deploys, v248 to v242.)
#
#   bash scripts/nightly_rollback.sh record   <OUT>                    # after every judged run, pass or fail
#   bash scripts/nightly_rollback.sh rollback <OUT> <LOG> <REV> <GOOD> # on a FAIL; prints one line for LATEST
#   bash scripts/nightly_rollback.sh history  <OUT>                    # the server's history, oldest first
#
# <OUT>/deployed-at-last-run holds the rev the server served when the previous run ended. A rollback walks deploy.sh
# --rollback (one rev each) until the server serves that rev or the last good one, whichever it meets first, and never a
# step past it. No record, or the server already on it: nothing is rolled back, and the line says why.
# ONE SSH SESSION FOR THE WHOLE WALK (2026-12-14). The walk used to open three connections a step (the history, the
# rollback, the rev) with no pause; on 2026-12-14, six steps and some twenty connections in ten seconds, the server
# refused the next one and the rollback stopped short. Now the walk itself -- the same loop, the same bounds -- is a script sent down ONE connection
# (`bash -s`, WALK below) and run on the server, beside the files it reads. Its last line is the result; everything
# before it (deploy.sh's own output) goes to <LOG>/rollback.txt. A session that is cut says so, and the rev is read
# once more after NIGHTLY_PAUSE seconds (default 20).
# NIGHTLY_SSH replaces `ssh -o BatchMode=yes` (the dry run, scripts/nightly_dryrun.sh, gives it a stub server, which
# runs the same WALK against its own files: NIGHTLY_STATE and NIGHTLY_ROLL, unset on the real server).
set -uo pipefail

SERVER=root@138.197.80.104
STATE=/var/lib/flightsim
MAX_STEPS=10
srv() { ${NIGHTLY_SSH:-ssh -o BatchMode=yes} "$SERVER" "$@"; }
deployed() { srv cat "$STATE/deployed-rev" 2>/dev/null | tr -d '[:space:]'; }

# THE WALK, run on the server by `bash -s -- <PREV> <GOOD or -> <MAX_STEPS> <STATE>`: deploy.sh --rollback, one rev a
# step, until the server serves PREV or GOOD, whichever it meets first, and never a step past PREV. Its last line is
# `NIGHTLY_RESULT <the line for LATEST>`. (NIGHTLY_STATE / NIGHTLY_ROLL: the dry run's files and its stand-in for deploy.sh.)
# (All of it inside walk(), called on its last line: bash has read the whole script before a step runs, and each step's
# stdin is /dev/null, so nothing a rollback runs can swallow the rest of the script off the connection.)
read -r -d '' WALK <<'REMOTE' || true
walk() {
PREV=$1; GOOD=$2; MAX=$3; STATE=${NIGHTLY_STATE:-$4}
[ "$GOOD" = "-" ] && GOOD=
roll() { if [ -n "${NIGHTLY_ROLL:-}" ]; then bash "$NIGHTLY_ROLL"; else cd /root/flightsim && bash deploy/deploy.sh --rollback; fi; }
deployed() { cat "$STATE/deployed-rev" 2>/dev/null | tr -d '[:space:]'; }
lastline() { grep -nxF "$1" "$STATE/history" 2>/dev/null | tail -1 | cut -d: -f1; }   # the last line of the history holding rev $1 (empty if none)
say() { echo "NIGHTLY_RESULT $1"; exit 0; }
NOW=$(deployed)
[ -z "$NOW" ] && say "nothing rolled back: the server's deployed rev could not be read"
[ "$NOW" = "$PREV" ] && say "nothing rolled back: nothing deployed since the previous run (the server still on ${PREV:0:7})"
[ -n "$GOOD" ] && [ "$NOW" = "$GOOD" ] && say "nothing rolled back: the server is on the last good rev ${GOOD:0:7}"
N=0; WHY="rollback to ${PREV:0:7} did not arrive"
for _ in $(seq 1 "$MAX"); do
  P=$(lastline "$PREV")
  if [ -z "$P" ]; then WHY="stopped: ${PREV:0:7} (deployed at the previous run) is not in the server's history"; break; fi
  TARGET=$(grep -vxF "$NOW" "$STATE/history" | tail -1); T=$(lastline "$TARGET")
  if [ -z "$T" ] || [ "$T" -lt "$P" ]; then WHY="stopped: the next rollback (${TARGET:0:7}) would step past ${PREV:0:7}"; break; fi
  ( roll ) </dev/null 2>&1 || { WHY="stopped: deploy.sh --rollback failed (rollback.txt)"; break; }
  NEW=$(deployed)
  if [ -z "$NEW" ] || [ "$NEW" = "$NOW" ]; then WHY="stopped: the rollback did not move the server (rollback.txt)"; break; fi
  NOW=$NEW; N=$((N + 1))
  if [ "$NOW" = "$PREV" ]; then WHY="rolled back $N deploy(s) to ${PREV:0:7}, the rev deployed at the previous run"; break; fi
  if [ -n "$GOOD" ] && [ "$NOW" = "$GOOD" ]; then WHY="rolled back $N deploy(s) to ${GOOD:0:7}, the last good rev"; break; fi
done
say "$WHY (the server now on ${NOW:0:7})"
}
walk "$@"
REMOTE

cmd=${1:-}; OUT=${2:?OUT}
REC="$OUT/deployed-at-last-run"

case "$cmd" in
record)
  NOW=$(deployed)
  if [[ "$NOW" =~ ^[0-9a-f]{40}$ ]]; then echo "$NOW" > "$REC"; echo "recorded ${NOW:0:7} as deployed at this run"
  else rm -f "$REC"; echo "the server's deployed rev could not be read: no record (the next failing run rolls back nothing)"; fi
  ;;
history)   # (the careful night, nightly.sh: the revs the server has served, oldest first)
  srv cat "$STATE/history" 2>/dev/null | tr -d '\r'
  ;;
rollback)
  LOG=${3:?LOG}; REV=${4:?REV}; GOOD=${5:-}
  PREV=$(cat "$REC" 2>/dev/null | tr -d '[:space:]')
  if [[ ! "$PREV" =~ ^[0-9a-f]{40}$ ]]; then echo "nothing rolled back: no record of the rev deployed at the previous run"; exit 0; fi
  [[ "$GOOD" =~ ^[0-9a-f]{40}$ ]] || GOOD=-
  # the one session: WALK on the server, its arguments the bounds (hex revs and a number: nothing to quote)
  OUTP=$(srv bash -s -- "$PREV" "$GOOD" "$MAX_STEPS" "$STATE" <<<"$WALK" 2>&1); RC=$?
  RES=$(grep '^NIGHTLY_RESULT ' <<<"$OUTP" | tail -1)
  grep -v '^NIGHTLY_RESULT ' <<<"$OUTP" >> "$LOG/rollback.txt"
  if [[ -n "$RES" ]]; then echo "${RES#NIGHTLY_RESULT }"; exit 0; fi
  # no result line: the session never opened, or was cut part-way (rollback.txt has what it said)
  echo "the rollback's ssh session ended without its result (exit $RC)" >> "$LOG/rollback.txt"
  sleep "${NIGHTLY_PAUSE:-20}"
  NOW=$(deployed); AT=${NOW:0:7}
  echo "stopped: the rollback's one ssh session failed or was cut before its result (rollback.txt) (the server now on ${AT:-a rev that could not be read})"
  ;;
*) echo "usage: nightly_rollback.sh record <OUT> | rollback <OUT> <LOG> <REV> <GOOD>" >&2; exit 2 ;;
esac
