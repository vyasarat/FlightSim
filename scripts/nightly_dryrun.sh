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
[[ $BAD -eq 0 ]] && echo "dry run: all cases right" || echo "dry run: WRONG"
exit $BAD
