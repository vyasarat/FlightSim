#!/usr/bin/env bash
# The nightly's rollback, dry (2026-12-13): scripts/nightly_rollback.sh against a stub server -- no ssh, no droplet.
# The stub keeps deployed-rev and history in a temp dir and answers `--rollback` as deploy.sh does (the last history
# line that is not the deployed rev; the rolled-off rev dropped from the history).
#   bash scripts/nightly_dryrun.sh      # prints each case; exit 1 if any is wrong
set -uo pipefail
REPO="$(cd "$(dirname "$0")/.." && pwd)"
TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT
rev() { printf '%04d%036x' "$1" 0; }   # a fake 40-hex rev per release number (0248000... is v248)

cat > "$TMP/ssh" <<'STUB'
#!/usr/bin/env bash
# stub ssh: <host> <command...>, the server's state under $FAKE_SRV
shift; c="$*"; D=$FAKE_SRV
case "$c" in
  *"deploy.sh --rollback"*)
    DEP=$(cat "$D/deployed-rev"); T=$(grep -vxF "$DEP" "$D/history" | tail -1)
    [[ -z "$T" ]] && { echo "no earlier rev"; exit 1; }
    echo "rolled $DEP -> $T"; echo "$T" > "$D/deployed-rev"; echo "$DEP" >> "$D/rolled"
    grep -vxF "$DEP" "$D/history" > "$D/h.tmp"; mv "$D/h.tmp" "$D/history" ;;
  *deployed-rev*) cat "$D/deployed-rev" ;;
  *history*) cat "$D/history" ;;
  *) echo "stub ssh: unknown command: $c" >&2; exit 9 ;;
esac
STUB
chmod +x "$TMP/ssh"
export NIGHTLY_SSH="$TMP/ssh"

BAD=0
# case <name> <history releases> <deployed release> <previous run's release or ""> <last-good release> <want rolled count> <want final release>
run_case() {
  local name=$1 hist=$2 dep=$3 prev=$4 good=$5 wantN=$6 wantAt=$7
  export FAKE_SRV="$TMP/$name"; mkdir -p "$FAKE_SRV" "$TMP/out-$name" "$TMP/log-$name"; : > "$FAKE_SRV/rolled"
  for v in $hist; do rev "$v"; echo; done > "$FAKE_SRV/history"
  rev "$dep" > "$FAKE_SRV/deployed-rev"
  if [[ -n "$prev" ]]; then rev "$prev" > "$TMP/out-$name/deployed-at-last-run"; fi
  local line; line=$(bash "$REPO/scripts/nightly_rollback.sh" rollback "$TMP/out-$name" "$TMP/log-$name" "$(rev "$dep")" "$(rev "$good")")
  local n; n=$(grep -c . "$FAKE_SRV/rolled"); local at; at=$(cat "$FAKE_SRV/deployed-rev")
  local rec; rec=$(bash "$REPO/scripts/nightly_rollback.sh" record "$TMP/out-$name"); local recd; recd=$(cat "$TMP/out-$name/deployed-at-last-run" 2>/dev/null)
  local ok=OK; [[ $n -eq $wantN && "$at" == "$(rev "$wantAt")" && "$recd" == "$at" ]] || { ok=WRONG; BAD=1; }
  echo "$ok  $name: $n rollback(s) (want $wantN), the server now on v$((10#${at:0:4})) (want v$wantAt); LATEST would say: \"$line\"; then: \"$rec\""
}
#            name                           history (oldest first)        deployed prev  last-good  rolled  ends on
run_case "a-one-deploy-today"               "242 243 244 245 246 247 248"  248      247   247        1       247
run_case "b-none-today"                     "242 243 244 245 246 247 248"  248      248   242        0       248
run_case "c-stale-last-good"                "242 243 244 245 246 247 248"  248      247   242        1       247
run_case "d-two-deploys-today"              "242 243 244 245 246 247 248"  248      246   242        2       246
run_case "e-no-record"                      "242 243 244 245 246 247 248"  248      ""    242        0       248
run_case "f-last-good-after-the-record"     "242 243 244 245 246 247 248"  248      245   247        1       247
[[ $BAD -eq 0 ]] && echo "dry run: all cases right" || echo "dry run: WRONG"
exit $BAD
