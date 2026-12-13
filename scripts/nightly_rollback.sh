#!/usr/bin/env bash
# The nightly's server side (2026-12-13): what a failing nightly may roll back, and the record that bounds it.
# CLAUDE.md: a failing nightly "rolls back that day's deploy" -- only the deploys made since the previous nightly run, never
# every release since the last green one. (On 2026-12-13 last-good still held d113ef4, every run since it incomplete, and
# the rollback walked the server back six deploys, v248 to v242.)
#
#   bash scripts/nightly_rollback.sh record   <OUT>                    # after every judged run, pass or fail
#   bash scripts/nightly_rollback.sh rollback <OUT> <LOG> <REV> <GOOD> # on a FAIL; prints one line for LATEST
#
# <OUT>/deployed-at-last-run holds the rev the server served when the previous run ended. A rollback walks deploy.sh
# --rollback (one rev each) until the server serves that rev or the last good one, whichever it meets first, and never a
# step past it. No record, or the server already on it: nothing is rolled back, and the line says why.
# NIGHTLY_SSH replaces `ssh -o BatchMode=yes` (the dry run, scripts/nightly_dryrun.sh, gives it a stub server).
set -uo pipefail

SERVER=root@138.197.80.104
STATE=/var/lib/flightsim
MAX_STEPS=10
srv() { ${NIGHTLY_SSH:-ssh -o BatchMode=yes} "$SERVER" "$@"; }
deployed() { srv cat "$STATE/deployed-rev" 2>/dev/null | tr -d '[:space:]'; }
lastline() { grep -nxF "$1" <<<"$2" | tail -1 | cut -d: -f1; }   # the last line of the history holding rev $1 (empty if none)

cmd=${1:-}; OUT=${2:?OUT}
REC="$OUT/deployed-at-last-run"

case "$cmd" in
record)
  NOW=$(deployed)
  if [[ "$NOW" =~ ^[0-9a-f]{40}$ ]]; then echo "$NOW" > "$REC"; echo "recorded ${NOW:0:7} as deployed at this run"
  else rm -f "$REC"; echo "the server's deployed rev could not be read: no record (the next failing run rolls back nothing)"; fi
  ;;
rollback)
  LOG=${3:?LOG}; REV=${4:?REV}; GOOD=${5:-}
  PREV=$(cat "$REC" 2>/dev/null | tr -d '[:space:]')
  NOW=$(deployed)
  if [[ -z "$NOW" ]]; then echo "nothing rolled back: the server's deployed rev could not be read"; exit 0; fi
  if [[ ! "$PREV" =~ ^[0-9a-f]{40}$ ]]; then echo "nothing rolled back: no record of the rev deployed at the previous run"; exit 0; fi
  if [[ "$NOW" == "$PREV" ]]; then echo "nothing rolled back: nothing deployed since the previous run (the server still on ${PREV:0:7})"; exit 0; fi
  if [[ -n "$GOOD" && "$NOW" == "$GOOD" ]]; then echo "nothing rolled back: the server is on the last good rev ${GOOD:0:7}"; exit 0; fi
  N=0; WHY="rollback to ${PREV:0:7} did not arrive"
  for _ in $(seq 1 $MAX_STEPS); do
    HIST=$(srv cat "$STATE/history" 2>/dev/null)
    P=$(lastline "$PREV" "$HIST")
    if [[ -z "$P" ]]; then WHY="stopped: ${PREV:0:7} (deployed at the previous run) is not in the server's history"; break; fi
    TARGET=$(grep -vxF "$NOW" <<<"$HIST" | tail -1); T=$(lastline "$TARGET" "$HIST")
    if [[ -z "$T" || $T -lt $P ]]; then WHY="stopped: the next rollback (${TARGET:0:7}) would step past ${PREV:0:7}"; break; fi
    srv "cd /root/flightsim && bash deploy/deploy.sh --rollback" >> "$LOG/rollback.txt" 2>&1 || { WHY="stopped: deploy.sh --rollback failed (rollback.txt)"; break; }
    NEW=$(deployed)
    if [[ -z "$NEW" || "$NEW" == "$NOW" ]]; then WHY="stopped: the rollback did not move the server (rollback.txt)"; break; fi
    NOW=$NEW; N=$((N + 1))
    if [[ "$NOW" == "$PREV" ]]; then WHY="rolled back $N deploy(s) to ${PREV:0:7}, the rev deployed at the previous run"; break; fi
    if [[ -n "$GOOD" && "$NOW" == "$GOOD" ]]; then WHY="rolled back $N deploy(s) to ${GOOD:0:7}, the last good rev"; break; fi
  done
  echo "$WHY (the server now on ${NOW:0:7})"
  ;;
*) echo "usage: nightly_rollback.sh record <OUT> | rollback <OUT> <LOG> <REV> <GOOD>" >&2; exit 2 ;;
esac
