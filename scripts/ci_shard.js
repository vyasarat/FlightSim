"use strict";
// THE HARNESS ACROSS MACHINES (the CI pilot, .github/workflows/harness-shards.yml). Tooling only: a normal local run
// (`node scripts/headless_test.js`) does not use this file and is unchanged by it.
//
// The local orchestrator runs six shards on one Mac, each claiming the next free module by a lock file
// (harness_shards.js claim). Here each of n MACHINES is one shard, and the claims are made in advance: a fixed plan
// (longest first onto the least-loaded machine, from the measured times below) gives machine k its modules, and every
// module NOT in its share is pre-claimed in its claims directory -- so headless_test.js, unchanged, runs exactly
// machine k's share. Machine 0 also runs the inline phase (as shard 0 always does).
//
// What stays OFF the cloud, and is run only on the Mac:
//   - the visual hashes (T-V, 8 checks): their baseline is this Mac's SwiftShader's pixels. HARNESS_NO_VISUAL=1 skips
//     them (a WEAKENING switch, harness_shards.js SWITCHES: a local run with it set is NOT A SHIPPING RUN).
//   - the solo phase (harness_shards.js SOLO and PERF_PARTS' timing parts): they judge milliseconds on a quiet machine.
//     A shard never runs them (headless_test.js skips SOLO and runs PERF_PARTS with perf: "skip"), so nothing to do.
//
//   node scripts/ci_shard.js --plan --of=20                 print the plan (and the makespan for other counts)
//   node scripts/ci_shard.js --run --shard=3 --of=20        run machine 3's share (CHROME_HEADLESS_SHELL, NODE_PATH set)
//   node scripts/ci_shard.js --run --shard=1 --of=2 --modules=a_checks,b_checks   a named subset (the smoke run)
//   node scripts/ci_shard.js --summarize <dir> --of=20      sum every machine's log, list failures, prove the coverage
const fs = require("fs"), path = require("path"), { spawn } = require("child_process");
const SH = require("./harness_shards.js");
const ROOT = path.resolve(__dirname, ".."), EV = path.join(ROOT, "evidence");

// minutes per module in a shard, from the 51.5-min full run of 2026-12-06 (evidence/harness-times.json on the Mac,
// six shards beside each other); a module not here costs DEFAULT. Only the plan's balance depends on these.
const TIMES = {
  "race_track_checks": 18.45, "titan_checks": 17.63, "shuttle_apron_checks": 14.37, "shuttle_field_checks": 12.62,
  "shuttle_noisy_checks": 11.79, "shuttle_round2_checks": 11.45, "shuttle_home_checks": 11.17, "leave_matrix_checks": 10.95,
  "corner_cam_checks": 10.31, "city_checks": 9.1, "solidity_checks": 7.96, "fireworksbarge_checks": 7.37,
  "track_checks": 6.38, "race_checks": 6.27, "frame_budget_checks": 5.51, "road_checks": 4.9, "sea_checks": 3.8,
  "toyworld_checks": 3.63, "robot_play_checks": 3.54, "garden_play_checks": 3.53, "heli_control_checks": 3.26,
  "workshop_play_checks": 3.08, "heli_play_checks": 2.73, "corvette_checks": 2.5, "cleanup_checks": 2.47,
  "race_event_checks": 2.4, "audit_dad_checks": 2.4, "shuttle_checks": 2.17, "event_pool_checks": 2.15,
  "payoff_size_checks": 2, "garden_play_checks (airport)": 1.91, "robot_play_checks (airport)": 1.87,
  "dadmissions_checks": 1.76, "engine_sound_checks": 1.75, "workshop_play_checks (airport)": 1.67, "boat_checks": 1.6,
  "noisy_drive": 1.52, "dadmode_checks": 1.38, "london_thames_checks": 1.34, "london_checks": 1.27,
  "lights_police_checks": 1.25, "audit_hud_checks": 1.13, "heli_land_checks": 1, "slot_checks": 0.96,
  "hardening_checks": 0.93, "speed_horn_checks": 0.83, "london_drive_checks": 0.83, "race_item_checks": 0.82,
  "monster_checks": 0.72, "workshop_offline_check": 0.71, "audit_london_checks": 0.57, "crane_checks": 0.56,
  "audit_harness_checks": 0.52, "audit_race_checks": 0.52, "london_race_checks": 0.5, "eject_framing_checks": 0.49,
  "audit_cars_checks": 0.48, "audit_flight_checks": 0.47, "audit_space_checks": 0.37, "cybertruck_checks": 0.28,
  "car_feel_checks": 0.28, "yacht_checks": 0.27, "sledride_checks": 0.26, "vehicle_contract_checks": 0.23,
  "heavy_checks": 0.22, "lock_checks": 0.14, "toyfinish_checks": 0.13, "workshop_checks": 0.09,
  "aircraft_orientation_checks": 0.07, "state_semantics_checks": 0.06, "robot_checks": 0.05,
};
const DEFAULT = 1.0, INLINE = 15.6;   // the inline phase (shard 0's 247 checks), the same run

// the harness's module keys (modKey: "name" or "name (airport)"), read from its MODULES list as gate 15 reads it
function moduleKeys() {
  const src = fs.readFileSync(path.join(__dirname, "headless_test.js"), "utf8");
  const a = src.indexOf("const MODULES = ["), b = src.indexOf("];", a);
  if (a < 0 || b < 0) throw new Error("headless_test.js: no `const MODULES = [` list");
  const keys = [];
  for (const line of src.slice(a, b).split("\n")) {
    const m = line.match(/^\s*\["\.\/([\w]+)",\s*\{(.*)\}\]/);
    if (m) keys.push(m[1] + (/\bairport:\s*1\b/.test(m[2]) ? " (airport)" : ""));
  }
  return keys;
}
const shardable = () => moduleKeys().filter(k => !SH.SOLO.includes(k));
const claimFile = key => key.replace(/[^\w]+/g, "_");   // harness_shards.js claim()'s own name for a lock file

// longest first onto the least-loaded machine; machine 0 starts with the inline phase
function plan(n, keys = shardable()) {
  const bins = Array.from({ length: n }, (_, k) => ({ k, load: k === 0 ? INLINE : 0, mods: [] }));
  const cost = key => TIMES[key] !== undefined ? TIMES[key] : DEFAULT;
  for (const key of keys.slice().sort((x, y) => cost(y) - cost(x) || keys.indexOf(x) - keys.indexOf(y))) {
    const bin = bins.reduce((best, b) => (b.load < best.load ? b : best), bins[0]);
    bin.mods.push(key); bin.load += cost(key);
  }
  return bins;
}

const arg = (name, dflt) => { const a = process.argv.find(x => x.startsWith(`--${name}=`)); return a ? a.slice(name.length + 3) : dflt; };
const gha = !!process.env.GITHUB_ACTIONS;
const esc = s => String(s).replace(/%/g, "%25").replace(/\r/g, "%0D").replace(/\n/g, "%0A");
const annotate = (kind, title, msg) => { if (gha) console.log(`::${kind} title=${esc(title).replace(/[:,]/g, " ")}::${esc(msg)}`); };

function count(txt) {
  let p = 0; const fails = [];
  for (const l of txt.split("\n")) { if (l.startsWith("PASS  ")) p++; else if (l.startsWith("FAIL  ")) fails.push(l.slice(6)); }
  return { p, fails };
}

async function run() {
  const n = +arg("of", "0"), k = +arg("shard", "-1"), only = arg("modules", "");
  if (!(n >= 1) || !(k >= 0 && k < n)) { console.error("--run needs --shard=<k> --of=<n>, 0 <= k < n"); process.exit(2); }
  if (!process.env.CHROME_HEADLESS_SHELL) { console.error("Set CHROME_HEADLESS_SHELL to a chrome-headless-shell binary"); process.exit(2); }
  const all = moduleKeys();
  const mine = only ? only.split(",").map(s => s.trim()).filter(Boolean) : plan(n)[k].mods;
  for (const m of mine) if (!all.includes(m)) { console.error(`--modules: ${m} is not in headless_test.js's MODULES`); process.exit(2); }
  if (only && k === 0) { console.error("--modules runs on a shard other than 0 (shard 0 also runs the inline phase)"); process.exit(2); }
  fs.mkdirSync(EV, { recursive: true });
  const claims = path.join(EV, `ci-claims-${k}`);
  fs.rmSync(claims, { recursive: true, force: true }); fs.mkdirSync(claims, { recursive: true });
  for (const key of all) if (!mine.includes(key)) fs.writeFileSync(path.join(claims, claimFile(key)), "");
  console.log(`INFO  machine ${k} of ${n}: ${k === 0 && !only ? "the inline phase (no visual hashes), then " : ""}${mine.join(", ") || "(no modules)"}`);
  console.log("INFO  off this machine: the visual hashes (HARNESS_NO_VISUAL=1) and the solo phase (" + SH.SOLO.join(", ") + ", and the timing parts of " + SH.PERF_PARTS.join(", ") + ") -- NOT A SHIPPING RUN on its own");
  const log = path.join(EV, `harness-ci-shard-${k}.txt`), out = fs.createWriteStream(log);
  const T0 = Date.now();
  const kid = spawn(process.execPath, [path.join(__dirname, "headless_test.js")], {
    cwd: ROOT, stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env, HARNESS_SHARD: String(k), HARNESS_SHARDS: String(n), HARNESS_CLAIMS: claims, HARNESS_NO_VISUAL: "1" },
  });
  for (const s of [kid.stdout, kid.stderr]) s.on("data", d => { process.stdout.write(d); out.write(d); });
  const code = await new Promise(r => kid.on("exit", c => r(c === null ? 2 : c)));
  await new Promise(r => out.end(r));
  const { p, fails } = count(fs.readFileSync(log, "utf8"));
  const min = ((Date.now() - T0) / 60000).toFixed(1);
  annotate("notice", `machine ${k}`, `${p}/${p + fails.length} passed in ${min} min (exit ${code}): ${mine.join(", ")}`);
  for (const f of fails.slice(0, 9)) annotate("error", `machine ${k} FAIL`, f.slice(0, 2000));
  if (fails.length > 9) annotate("error", `machine ${k}`, `${fails.length - 9} more FAIL lines in its log`);
  process.exit(code);
}

function summarize() {
  const dir = path.resolve(process.argv[process.argv.indexOf("--summarize") + 1] || EV), n = +arg("of", "0");
  const files = [];
  (function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); if (e.isDirectory()) walk(f); else files.push(f); } })(dir);
  const logs = {}, times = {};
  for (const f of files) {
    let m;
    if ((m = path.basename(f).match(/^harness-ci-shard-(\d+)\.txt$/))) logs[+m[1]] = fs.readFileSync(f, "utf8");
    else if ((m = path.basename(f).match(/^harness-times-(\d+)\.json$/))) { try { times[+m[1]] = JSON.parse(fs.readFileSync(f, "utf8")); } catch (e) {} }
  }
  let pass = 0; const fails = [], problems = [];
  const ks = n ? [...Array(n).keys()] : Object.keys(logs).map(Number).sort((a, b) => a - b);
  for (const k of ks) {
    const txt = logs[k];
    if (txt === undefined) { problems.push(`machine ${k}: no log (it never ran, or its upload failed)`); continue; }
    const c = count(txt); pass += c.p; for (const f of c.fails) fails.push(`[${k}] ${f}`);
    if (/HARNESS STALLED/.test(txt)) problems.push(`machine ${k}: HARNESS STALLED`);
    if (!/^\d+\/\d+ checks passed\s*$/m.test(txt) || !(times[k] && times[k].finished)) problems.push(`machine ${k}: never reached its own count`);
  }
  // every shardable module ran exactly once across the machines, and the inline phase on machine 0
  const expected = ((Object.values(times).find(j => j && j.expected) || {}).expected || []).filter(m => !SH.SOLO.includes(m));
  const ran = {};
  for (const j of Object.values(times)) for (const m of (j && j.modules) || []) ran[m.mod] = (ran[m.mod] || 0) + 1;
  if (n) for (const m of expected) if (ran[m] !== 1) problems.push(`${m} ran ${ran[m] || 0} times, not once`);
  const inline = times[0] ? times[0].checks.filter(c => !c.mod).length : 0;
  if (n && !inline) problems.push("the inline phase did not run (machine 0)");
  const rows = Object.entries(times).map(([k, j]) => ({ k: +k, min: j.total / 60, mods: (j.modules || []).length })).sort((a, b) => a.k - b.k);
  const lines = [
    `${pass}/${pass + fails.length} checks passed on ${ks.length} machine(s)${problems.length ? ` (INCOMPLETE -- ${problems.length} problem(s))` : ""}`,
    `inline checks ${inline}; modules run ${Object.keys(ran).length}${expected.length ? ` of ${expected.length} shardable` : ""}`,
    `kept local, not in this count: the visual hashes and the solo phase (${SH.SOLO.join(", ")}; ${SH.PERF_PARTS.map(m => m + "'s timing part").join(", ")})`,
    `harness minutes per machine: ${rows.map(r => `${r.k}:${r.min.toFixed(1)}`).join("  ")}`,
    ...problems.map(p => "PROBLEM  " + p),
    ...fails.map(f => "FAIL  " + f),
  ];
  console.log(lines.join("\n"));
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, "```\n" + lines.join("\n") + "\n```\n");
  annotate(fails.length || problems.length ? "error" : "notice", "harness total", lines.join("\n").slice(0, 60000));
  process.exit(fails.length ? 1 : problems.length ? 2 : 0);
}

if (require.main === module) {
  if (process.argv.includes("--run")) run();
  else if (process.argv.includes("--summarize")) summarize();
  else if (process.argv.includes("--plan")) {
    const n = +arg("of", "20"), bins = plan(n), keys = shardable();
    console.log(`${keys.length} shardable modules (${moduleKeys().length} in MODULES, ${SH.SOLO.length} solo); inline phase ${INLINE} min on machine 0`);
    for (const b of bins) console.log(`${String(b.k).padStart(2)}  ${b.load.toFixed(1).padStart(5)} min  ${b.k === 0 ? "[inline] " : ""}${b.mods.join(", ")}`);
    for (const m of [8, 12, 16, 20, 24, 28]) { const p = plan(m); console.log(`n=${m}: makespan ${Math.max(...p.map(b => b.load)).toFixed(1)} min, sum ${p.reduce((a, b) => a + b.load, 0).toFixed(1)}`); }
    const missing = keys.filter(k => TIMES[k] === undefined);
    if (missing.length) console.log(`no measured time (costed ${DEFAULT} min): ${missing.join(", ")}`);
  } else { console.error("--plan | --run | --summarize"); process.exit(2); }
}

module.exports = { moduleKeys, plan, TIMES };
