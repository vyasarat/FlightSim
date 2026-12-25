"use strict";
// THE HARNESS, SHARDED (v177). The full run had grown to 108 minutes, and no one module
// did it: the time is spread over sixty of them. After the dearest checks were cut (the race
// sample, the police frames), one run was still about 95, so the run is split -- and every
// check still runs on every full run; nothing moved out but the race sweep (race_sweep.js):
//
//   - `node scripts/headless_test.js` (no HARNESS_SHARD) is the ORCHESTRATOR. It starts
//     HARNESS_SHARDS copies of itself (default 6 since SPEED C3; 4 before), each with its own static server on its own
//     port (8177, 8178, ...), its own browser and its own log (evidence/harness-shard-<k>.txt).
//   - Shard 0 runs the inline checks first, in their order, exactly as before (one page
//     reused, state carried). Every shard then takes the next module nobody has claimed,
//     dearest first by COST (a lock file per module: each runs exactly once, on whichever
//     shard is free -- so a cost the table has wrong costs balance, not correctness).
//   - THE SOLO PHASE. A check that judges milliseconds (not draw calls, which a frame counts
//     exactly) means nothing on a machine three other shards are using. When every shard has
//     finished, one more process runs those checks ALONE, as the whole harness used to:
//       boat_checks       harbour perf (withMs < 220)           -- its timing part, perf: "only"
//       sea_checks        busiest harbour (withMs < 240)        -- its timing part
//       yacht_checks      drawbridge (withMs < 220)             -- its timing part
//       dadmode_checks    a valley chunk under 3x a plains one  -- its timing part
//       events_perf_checks  frame time in the meteor shower (from T-EV) -- the whole module
//     In the shards those four modules run with perf: "skip", everything else they check.
//     (The FPS smoke test is advisory, never judged. noisy_drive no longer keeps to the real clock (SPEED): its
//     touches are dispatched in the page and each is seen before its frame, so load changes nothing it does.)
//   - At the end it prints every log in order, where the time went, and the one count,
//     `N/M checks passed`, exactly as before.
//
// HARNESS_SHARDS=1 is the old serial run, on :8177, in one process, everything in its order.
// A module's page is a fresh context with its own seeded Math.random, so which shard runs it
// changes nothing it sees.
const fs = require("fs"), path = require("path"), http = require("http"), { spawn } = require("child_process");

// minutes each module takes IN A SHARD -- only the ORDER they are claimed in, dearest first, comes from it, and the
// shards end together only if it is near the truth (C5). (SPEED, 2026-12-06) Re-measured: every module from the 65.2-min
// full run's own clock (evidence/harness-times.json, pages' closing included; the solo phase's modules are not claimed
// and are not here); what SPEED changed since from each module alone, x1.1 for a shard's load: the shuttle's six
// (shuttle_checks.js holds them all), titan and the track (their noisy fingers in the page), leave_matrix (pages reused),
// noisy_drive (unpaced). Before, 39 of 70 rows were out by more than x1.6 (titan 9.5 for 20, leave_matrix 5 for 12.3).
// (v267) RE-MEASURED from the last whole night (2026-12-15, v265: evidence/harness-times.json, minutes in a shard under
// six workers); dusk_checks, new since, set from v266's night (its every-street drive now one in 4). v266's night, the
// first with the dusk on, claimed shuttle_rescue (41 min), shuttle_ride (32), shuttle_tele (18), touch_reach (15) and
// dusk_checks LAST, costed 1.0 for not being here: they ran one after another on the last shard alone.
const COST = {
  "dusk_checks": 124, "shuttle_sat_checks": 56.3, "leave_matrix_checks": 51, "race_track_checks": 41.9,
  "shuttle_rescue_checks": 40.9, "shuttle_dock_checks": 33.8, "shuttle_ride_checks": 32.4, "titan_checks": 29.6,
  "shuttle_round2_checks": 27.1, "shuttle_home_checks": 25.5, "shuttle_apron_checks": 24.1, "city_checks": 23.7,
  "picker_checks": 22.3, "shuttle_mission_checks": 21.3, "corner_cam_checks": 21.2, "bench_checks": 20.9,
  "race_checks": 20.5, "solidity_checks": 19.7, "shuttle_noisy_checks": 19.4, "shuttle_field_checks": 18.2,
  "fireworksbarge_checks": 17.9, "shuttle_tele_checks": 17.8, "lookcity_checks": 16.8, "track_checks": 15.1,
  "touch_reach_checks": 15.1, "event_pool_checks": 15, "race_event_checks": 14.4, "road_checks": 13.5,
  "lookmat_checks": 11.2, "look_checks": 10.2, "frame_budget_checks": 9.5, "speed_horn_checks": 7.2,
  "shuttle_picker_checks": 6.9, "corvette_checks": 6.2, "toyworld_checks": 5.3, "dadmissions_checks": 5.2,
  "shuttle_checks": 4.9, "cleanup_checks": 4.9, "race_item_checks": 4.8, "engine_sound_checks": 4.4,
  "voice_checks": 4.3, "heli_control_checks": 4, "payoff_size_checks": 3.8, "robot_play_checks": 3.4,
  "garden_play_checks": 3.3, "dadmode_checks": 3.3, "london_thames_checks": 3.3, "hardening_checks": 3.2,
  "audit_flight_checks": 3, "lights_police_checks": 2.9, "workshop_play_checks": 2.9, "audit_dad_checks": 2.9,
  "slot_checks": 2.8, "heli_play_checks": 2.7, "london_drive_checks": 2.7, "london_checks": 2.6, "sea_checks": 2.5,
  "noisy_drive": 2.5, "audit_space_checks": 2.5, "monster_checks": 2.2, "heli_land_checks": 2.2, "yacht_checks": 2,
  "audit_race_checks": 1.8,
  "drag_shape_checks": 1.8, "london_race_checks": 1.7, "audit_london_checks": 1.6, "crane_checks": 1.6, "hero_checks": 3, "kite_robbers_checks": 3, "kite_missions_checks": 4,
  "audit_harness_checks": 1.4, "audit_cars_checks": 1.3, "visual_checks": 1.2,
  "boat_checks": 1.2, "audit_hud_checks": 1.2, "cybertruck_checks": 0.9, "workshop_offline_check": 0.7,
  "sledride_checks": 0.7, "vehicle_contract_checks": 0.6, "heavy_checks": 0.6, "car_feel_checks": 0.6,
  "robot_checks": 0.5, "eject_framing_checks": 0.4, "lock_checks": 0.4, "toyfinish_checks": 0.2,
  "aircraft_orientation_checks": 0.2, "workshop_checks": 0.1, "state_semantics_checks": 0.1,
};
const DEFAULT = 1.0;
// (v194) launchsite_checks and monstertruck_checks render frame after frame: 38 s and 2 min alone, 12-17 and 9 min
// beside three busy shards -- in v194's runs past the 20-minute stall line between two checks. Alone, at the end.
const SOLO = ["events_perf_checks", "picker_tap_checks", "launchsite_checks", "monstertruck_checks", "rocketsled_checks"];   // the whole module, alone (v195: the rocket sled's smash-on-screen check at every viewport, 7-18 min in a shard, crossed the line too)
const PERF_PARTS = ["boat_checks", "sea_checks", "yacht_checks", "dadmode_checks"];   // their timing part, alone
const BASE_PORT = 8177;

// [name, opts] pairs, dearest first (ties keep the harness's order)
function order(list) {
  const cost = ([n]) => COST[n.replace("./", "")] || DEFAULT;
  return list.map((m, i) => [m, i]).sort((a, b) => cost(b[0]) - cost(a[0]) || a[1] - b[1]).map(x => x[0]);
}

// a module is run by the first shard to create its lock file (HARNESS_CLAIMS, set by the orchestrator)
function claim(key) {
  const dir = process.env.HARNESS_CLAIMS;
  if (!dir) return true;
  try { fs.closeSync(fs.openSync(path.join(dir, key.replace(/[^\w]+/g, "_")), "wx")); return true; }
  catch (e) { return false; }
}

function portBusy(port) {
  return new Promise(resolve => {
    const req = http.get(`http://127.0.0.1:${port}/cockpit/index.html`, res => { res.resume(); resolve(true); });
    req.on("error", () => resolve(false));
  });
}

async function orchestrate(file, shards) {
  if (!process.env.CHROME_HEADLESS_SHELL) { console.error("Set CHROME_HEADLESS_SHELL to a chrome-headless-shell binary"); process.exit(1); }
  const ROOT = path.resolve(__dirname, ".."), EV = path.join(ROOT, "evidence");
  fs.mkdirSync(EV, { recursive: true });
  for (let k = 0; k <= shards; k++) if (await portBusy(BASE_PORT + k)) {
    console.error(`Port ${BASE_PORT + k} is already serving something; stop it first.`);
    process.exit(2);
  }
  const T0 = Date.now(), kids = [], logs = [], ends = new Array(shards).fill(null);
  for (const f of fs.readdirSync(EV)) if (/^harness-(times-\d+\.json|shard-.*\.txt)$/.test(f)) fs.rmSync(path.join(EV, f), { force: true });   // nothing from an earlier run
  const claims = path.join(EV, "harness-claims");
  fs.rmSync(claims, { recursive: true, force: true }); fs.mkdirSync(claims, { recursive: true });
  const sw = switchesSet();
  if (sw.length) console.log(`INFO  switches set: ${switchesLine(sw)}`);
  console.log(`INFO  harness in ${shards} shards (ports ${BASE_PORT}-${BASE_PORT + shards - 1}; logs in evidence/harness-shard-<k>.txt), then the solo phase on ${BASE_PORT + shards}`);
  for (let k = 0; k < shards; k++) {
    const log = path.join(EV, `harness-shard-${k}.txt`), fd = fs.openSync(log, "w");
    logs.push(log);
    const kid = spawn(process.execPath, [file], { env: { ...process.env, HARNESS_SHARD: String(k), HARNESS_SHARDS: String(shards), HARNESS_CLAIMS: claims }, stdio: ["ignore", fd, fd] });
    kid.on("exit", code => { ends[k] = { code: code === null ? 2 : code, s: (Date.now() - T0) / 1000 }; });
    kids.push(kid);
  }
  const killAll = () => { for (const c of kids) try { c.kill("SIGKILL"); } catch (e) {} };
  process.on("SIGINT", () => { killAll(); process.exit(130); });
  process.on("SIGTERM", () => { killAll(); process.exit(143); });
  const count = txt => { let p = 0, f = 0; for (const l of txt.split("\n")) { if (l.startsWith("PASS  ")) p++; else if (l.startsWith("FAIL  ")) f++; } return { p, f }; };
  const read = f => { try { return fs.readFileSync(f, "utf8"); } catch (e) { return ""; } };
  let lastNote = Date.now();
  while (ends.some(e => !e)) {
    await new Promise(r => setTimeout(r, 2000));
    if (Date.now() - lastNote < 120000) continue;
    lastNote = Date.now();
    const parts = logs.map((f, k) => { const c = count(read(f)); return `${k}:${c.p + c.f}${c.f ? `(${c.f} FAIL)` : ""}${ends[k] ? " done" : ""}`; });
    console.log(`INFO  ${((Date.now() - T0) / 60000).toFixed(0)} min: checks per shard ${parts.join("  ")}`);
  }
  // THE SOLO PHASE: the timing checks, alone on the machine now
  {
    const k = shards, log = path.join(EV, `harness-shard-solo.txt`), fd = fs.openSync(log, "w");
    logs.push(log); ends.push(null);
    console.log(`INFO  ${((Date.now() - T0) / 60000).toFixed(0)} min: every shard done; the solo phase (${SOLO.concat(PERF_PARTS.map(m => m + "'s timing part")).join(", ")}) alone`);
    const kid = spawn(process.execPath, [file], { env: { ...process.env, HARNESS_SHARD: String(k), HARNESS_SHARDS: String(shards) }, stdio: ["ignore", fd, fd] });
    kids.push(kid);
    await new Promise(r => kid.on("exit", code => { ends[k] = { code: code === null ? 2 : code, s: (Date.now() - T0) / 1000 }; r(); }));
  }
  // every shard's log, in shard order, without its own count and clock
  const texts = logs.map(read), jsons = [];
  for (let k = 0; k <= shards; k++) { try { jsons[k] = JSON.parse(read(path.join(EV, `harness-times-${k}.json`))); } catch (e) { jsons[k] = null; } }
  for (let k = 0; k <= shards; k++) {
    console.log(`\n===== ${k === shards ? "solo phase" : "shard " + k} (ended at ${(ends[k].s / 60).toFixed(1)} min, exit ${ends[k].code}) =====`);
    console.log(texts[k].split("\n").filter(l => !/^\d+\/\d+ checks passed/.test(l) && !l.startsWith("TIME  ")).join("\n").trimEnd());
  }
  // where the time went, all shards together
  const mods = [], checks = [];
  jsons.forEach((j, k) => { if (j) { mods.push(...j.modules.map(m => ({ ...m, shard: k }))); checks.push(...j.checks.map(c => ({ ...c, shard: k }))); } });
  const total = (Date.now() - T0) / 1000;
  console.log(`\nTIME  ${(total / 60).toFixed(1)} min wall in ${shards} shards: ${ends.map((e, k) => `${k === shards ? "solo" : k}: ${(e.s / 60).toFixed(1)}`).join(", ")} min (when each ended)`);
  for (const m of mods.slice().sort((a, b) => b.s - a.s).slice(0, 15)) console.log(`TIME  ${(m.s / 60).toFixed(1).padStart(5)} min  ${m.mod} (${m.shard === shards ? "solo" : "shard " + m.shard}${m.checks > 1 ? `, ${m.checks} checks` : ""})`);
  try { fs.writeFileSync(path.join(EV, "harness-times.json"), JSON.stringify({ total, shards: ends, modules: mods, checks }, null, 1)); } catch (e) {}
  const v = verdict({ texts, jsons, codes: ends.map(e => e.code), shards });
  const hid = texts.join("\n").match(/^INFO  hidden (PASS|FAIL)  .*$/gm) || [], hidRed = hid.filter(l => l.startsWith("INFO  hidden FAIL"));
  if (hid.length) console.log(`INFO  behind a hidden switch (harness_hidden.js; never counted, never a rollback): ${hid.length - hidRed.length}/${hid.length} held${hidRed.length ? "; red: " + hidRed.map(l => l.slice(19, 119)).join(" | ") : ""}`);
  for (const p of v.problems) console.error(p);
  console.log(`\n${v.pass}/${v.pass + v.fail} checks passed${v.problems.length ? " (INCOMPLETE -- " + v.problems.length + " problem(s) above)" : ""}`);
  if (sw.some(x => x.weak)) { console.error(`NOT A SHIPPING RUN: a weakening switch was set -- ${switchesLine(sw.filter(x => x.weak))}`); process.exit(v.code || 4); }
  if (sw.length) console.log(`INFO  switches set: ${switchesLine(sw)}`);
  process.exit(v.code);
}

// THE MEASURING SWITCHES (SPEED). Environment switches that change how a run goes. The orchestrator names every one
// that is set (an INFO line at the start and again at the end), and a run with a WEAKENING one set exits 4 even when
// every check passed, so it can never be taken for a run that ships. Weakening: it drops a check's evidence or puts a
// judged thing where it was not proved. Not weakening: a different, equally proved way (HARNESS_GL=metal, the real
// touches instead of the in-page ones, more modules kept on SwiftShader, pacing to the clock).
const SWITCHES = {
  HARNESS_ONLY: { weak: true, why: "a subset of the modules" },
  HARNESS_HIDDEN: { weak: v => v !== "skip", why: "=skip: the modules wholly behind a hidden switch left out (harness_hidden.js: no check of his game is); =only: every check INFO, nothing judged (both nightly.sh's)" },
  HARNESS_TIER: { weak: v => v === "fast", why: "=fast: the fast tier (gate.js --run's), which leaves slow groups to the nightly" },
  HARNESS_ENGINE: { weak: true, why: "=187: every page on three.js r187 (cockpit/three187.js) through the page's engine switch, not the engine the game ships on" },
  HARNESS_STREAM: { weak: true, why: "=game: the engine's own draws served from a second generator (run_module.js), so r128 deals the game the numbers r187 does" },
  HARNESS_GL_FORCE: { weak: true, why: "puts the pixel and timing modules on the GPU" },
  HARNESS_CHROME_EXTRA: { weak: true, why: "unproved Chrome flags" },
  SHM_ONLY: { weak: true, why: "runs a subset of shuttle_mission_checks' sections" },
  SHM_RED: { weak: true, why: "restores the shuttle mission's round-1 numbers, to see its checks go red" },
  DK_ONLY: { weak: true, why: "runs a subset of shuttle_dock_checks' sections" },
  SAT_ONLY: { weak: true, why: "runs a subset of shuttle_sat_checks' sections" },
  DK_RED: { weak: true, why: "sets TUNE numbers for the dock's red runs" },
  SP_ONLY: { weak: true, why: "runs a subset of shuttle_picker_checks' sections" },
  NOISY_SYNC: { weak: v => v === "0", why: "=0: steps a frame without waiting for its touches (not repeatable)" },
  SHUTTLE_INPUT: { weak: v => v !== "cdp", why: "takes the real-touch witness off real touches" },
  SHUTTLE_NOISY_SEEDS: { weak: true, why: "flies only the seeds named" },
  SHUTTLE_NOISY: { weak: false, why: "=full flies every seed (more, not fewer)" },
  TN_PIN_ONLY: { weak: true, why: "titan's noisy sweep cut to the pinned rows" },
  TN_HOME_ONLY: { weak: true, why: "titan's noisy sweep cut to the home rows" },
  TN_SEEDS: { weak: true, why: "titan's noisy sweep cut to the seeds named" },
  TN_INPUT: { weak: v => v !== "cdp", why: "takes titan's witness off real touches (or =cdp-nowait: the old unwaited path)" },
  TN_PACED: { weak: false, why: "titan's noisy finger paced to the real clock" },
  TRACK_INPUT: { weak: v => v !== "cdp", why: "takes the track's witness off real touches" },
  LEAVE_FRESH: { weak: false, why: "=1: every leave_matrix row on a page of its own, as before C4" },
  TN_TRACE: { weak: false, why: "titan's per-frame trace kept (evidence/speed)" },
  TRACK_TRACE: { weak: false, why: "the track's per-frame trace kept (evidence/speed)" },
  HARNESS_GL: { weak: false, why: "the GPU for the modules proved on it" },
  HARNESS_GL_KEEP: { weak: false, why: "more modules kept on SwiftShader" },
  NOISY_INPUT: { weak: false, why: "the noisy drive's touches by the other proved path" },
  NOISY_PACED: { weak: false, why: "paced to the real clock" },
};
function switchesSet(env = process.env) {
  return Object.entries(SWITCHES).filter(([k]) => env[k] !== undefined && env[k] !== "")
    .map(([k, d]) => ({ k, v: env[k], weak: typeof d.weak === "function" ? d.weak(env[k]) : d.weak, why: d.why }));
}
const switchesLine = set => set.map(x => `${x.k}=${x.v}${x.weak ? " (WEAKENING: " + x.why + ")" : ""}`).join(", ");

// THE STALL WATCHDOG'S RULE (v261), as a function so a test can drive it (headless_test.js asks it once a minute).
// Two lines, each a named number:
//   STALL_MIN           no SIGN OF LIFE for this long is a hang. A sign of life is a finished check, a module's BEAT,
//                       or a call into the page that came back (page.evaluate: the harness wraps it on every page it
//                       boots). A check and a BEAT always counted; the page call is new: on 2026-12-14 the machine ran
//                       three times slower than usual and four shards were stopped as "stalled" while their sweeps
//                       were working -- shuttle_apron's and shuttle_field's third airport (12 minutes between two
//                       BEATs on a quiet machine, so over 30 that night), titan's real route, leave_matrix's chase
//                       rows -- and shuttle_apron, shuttle_field, titan and leave_matrix never finished. Each of
//                       those works through hundreds of page calls, every one of which came back.
//   MODULE_CEILING_MIN  a module still running this long after it started is stopped whatever it says: one that
//                       beats, or polls its page, for ever must still die. (The dearest module, shuttle_apron, is 25
//                       minutes in a shard on a quiet night; three times that is 75.)
//   INLINE_CEILING_MIN  the inline checks (headless_test.js's own, before the modules: shard 0's) are stopped this long
//                       after they began, whatever they say, as a module is. (The whole serial harness, inline checks
//                       and every module, is about an hour on a quiet night; the inline checks are a part of it.)
// It returns null (alive) or the line to print, which always starts `HARNESS STALLED` (the verdict reads that).
// (v267) MODULE_CEILING_MIN 90 -> 150: shuttle_sat_checks was 56 min in a shard on v265's night and is dearer at the
// dusk (each drawn frame up to half again); v266's night stopped it at 90 while it was still beating (SAT10 of 22).
// A page still simulating frames is now a sign of life too (headless_test.js bootPage, PAGE_ALIVE).
const STALL_MIN = 20, MODULE_CEILING_MIN = 150, INLINE_CEILING_MIN = 120;
function stallVerdict({ now, lastSignAt, mod, modStartAt, inlineStartAt, lastCheck }) {
  const last = lastCheck || "(none)";
  if (now - lastSignAt >= STALL_MIN * 60000)
    return `HARNESS STALLED: no sign of life (a check, a BEAT, a page call that came back) for ${STALL_MIN} minutes${mod ? " in " + mod : ""}; the last check was: ${last}`;
  if (mod && modStartAt != null && now - modStartAt >= MODULE_CEILING_MIN * 60000)
    return `HARNESS STALLED: ${mod} has run past its ceiling of ${MODULE_CEILING_MIN} minutes (still showing signs of life: stopped all the same); the last check was: ${last}`;
  if (inlineStartAt != null && now - inlineStartAt >= INLINE_CEILING_MIN * 60000)
    return `HARNESS STALLED: the inline checks have run past their ceiling of ${INLINE_CEILING_MIN} minutes (still showing signs of life: stopped all the same); the last check was: ${last}`;
  return null;
}

// A MODULE THAT THROWS (A1). Every module, in every way one runs -- serial, a shard, the solo
// phase, run_module.js -- runs through here: a throw out of it is ONE failed check,
// `<module>: module threw`, with the error's first line and where it came from, and the run goes
// on to the next module. The checks it reported before the throw stand. It returns the error (null
// if none) for the caller to clean up after. On a green run it adds nothing: the name exists only
// on a throw. (Before, runModule was try/finally with no catch: one throw was "HARNESS ERROR",
// exit 2, no count, and every module after it unrun.)
async function guardModule(key, run, check) {
  try { await run(); return null; }
  catch (e) {
    const first = String((e && e.message) || e).split("\n")[0].slice(0, 300);
    // where: the first frame (for a page-side error, deep in the game) AND the first frame in scripts/ -- the
    // check module's own line when there is one, else the harness's -- which page frames would otherwise crowd out
    const frames = String((e && e.stack) || "").split("\n").map(l => l.trim()).filter(l => l.startsWith("at ") && !/harness_shards\.js/.test(l));
    const inScripts = frames.filter(l => !/https?:\/\//.test(l) && /\/scripts\/[^\s():]+\.js:\d+/.test(l));
    const mine = inScripts.find(l => !/\/scripts\/(headless_test|run_module)\.js:/.test(l)) || inScripts[0];
    const at = [frames[0], mine].filter((l, i, a) => l && a.indexOf(l) === i);
    check(`${key}: module threw`, false, `${(e && e.name) || "Error"}: ${first}${at.length ? " (" + at.join(" < ") + ")" : ""}`);
    return e || new Error("module threw " + e);
  }
}

// THE VERDICT, as a function of what the processes left behind (their logs, their timing files,
// their exit codes), so a test can drive it. Green only if no check failed AND the run was whole:
// a shard that died -- an uncaught throw exits 1, the same code as a FAIL -- leaves the module it
// had claimed run nowhere (law-reviewer, v177). So every process must reach its own count and
// write a finished timing file, every module the harness lists must have run exactly once across
// the shards, and the solo phase must have run exactly its timing parts.
function verdict({ texts, jsons, codes, shards }) {
  const count = txt => { let p = 0, f = 0; for (const l of (txt || "").split("\n")) { if (l.startsWith("PASS  ")) p++; else if (l.startsWith("FAIL  ")) f++; } return { p, f }; };
  const name = k => k === shards ? "the solo phase" : "shard " + k;
  let pass = 0, fail = 0, stalled = false;
  const problems = [];
  for (let k = 0; k <= shards; k++) {
    const c = count(texts[k]); pass += c.p; fail += c.f;
    if (/HARNESS STALLED/.test(texts[k] || "")) { stalled = true; problems.push(`HARNESS STALLED in ${name(k)}`); }
    else if (codes[k] !== 0 && codes[k] !== 1) problems.push(`HARNESS ERROR in ${name(k)} (exit ${codes[k]})`);
    if (!/^\d+\/\d+ checks passed\s*$/m.test(texts[k] || "") || !(jsons[k] && jsons[k].finished)) problems.push(`HARNESS INCOMPLETE: ${name(k)} never reached its own count`);
  }
  const expected = (jsons.find(j => j && j.expected) || {}).expected || [];
  if (!expected.length) problems.push("HARNESS INCOMPLETE: no shard listed the modules");
  const ranN = {};
  for (let k = 0; k < shards; k++) for (const m of (jsons[k] && jsons[k].modules) || []) ranN[m.mod] = (ranN[m.mod] || 0) + 1;
  for (const m of expected) if (!SOLO.includes(m) && ranN[m] !== 1) problems.push(`HARNESS INCOMPLETE: ${m} ran ${ranN[m] || 0} times, not once`);
  // (2026-12-22) the inline checks (shard 0's) stopped part-way, or their shard died: named, so the nightly can run them again
  if ((!process.env.HARNESS_ONLY || /\binline\b/.test(process.env.HARNESS_ONLY)) && (!jsons[0] || jsons[0].inlineDone === false)) problems.push("HARNESS INCOMPLETE: inline ran 0 times, not once");
  const solo = ((jsons[shards] && jsons[shards].modules) || []).map(m => m.mod).sort();
  // (SPEED) a HARNESS_ONLY subset (measuring) is owed only its own modules' solo parts
  const inRun = m => !process.env.HARNESS_ONLY || expected.some(e => e.split(" ")[0] === m);
  const wantSolo = SOLO.filter(inRun).concat(PERF_PARTS.filter(inRun).map(m => m + " (timing part)")).sort();
  for (const m of wantSolo) if (!solo.includes(m)) problems.push(`HARNESS INCOMPLETE: ${m} ran 0 times, not once`);
  if (JSON.stringify(solo) !== JSON.stringify(wantSolo)) problems.push(`HARNESS INCOMPLETE: the solo phase ran [${solo.join(", ")}], not [${wantSolo.join(", ")}]`);
  return { pass, fail, problems, code: fail ? 1 : problems.length ? (stalled ? 3 : 2) : 0 };
}

// The verdict's own proof, without a browser: made-up shard results, each the way a run can go
// wrong, through the same function (`node scripts/harness_shards.js --selftest`, which also runs
// selftestGuard's cases; the gate calls selftest() and runs --selftest whole, gate 12).
function selftest() {
  const shards = 2, mods = ["a_checks", "b_checks", "c_checks", "events_perf_checks"];
  const done = (k, ms) => ({ finished: true, expected: mods, modules: ms.map(mod => ({ mod, s: 1 })) });
  const soloMods = SOLO.concat(PERF_PARTS.map(m => m + " (timing part)"));
  const good = () => ({
    texts: ["PASS  x\n1/1 checks passed\n", "PASS  y\nPASS  z\n2/2 checks passed\n", "PASS  t\n1/1 checks passed\n"],
    jsons: [done(0, ["a_checks", "c_checks"]), done(1, ["b_checks"]), done(2, soloMods)],
    codes: [0, 0, 0], shards });
  const cases = [];
  const run = (label, mutate, want) => { const r = good(); mutate(r); const v = verdict(r); cases.push({ label, ok: want === "green" ? v.code === 0 : v.code !== 0, code: v.code, problems: v.problems }); };
  run("a whole, clean run is green", () => {}, "green");
  run("a FAIL line is red", r => { r.texts[1] = "FAIL  y\nPASS  z\n1/2 checks passed\n"; r.codes[1] = 1; }, "red");
  run("a shard that threw (exit 1, no FAIL, no count) is red", r => { r.texts[1] = "PASS  y\n"; r.codes[1] = 1; r.jsons[1] = null; }, "red");
  run("a stale timing file from an earlier run does not make a dead shard whole", r => { r.texts[1] = "PASS  y\n"; r.codes[1] = 1; r.jsons[1] = { ...r.jsons[1], finished: false }; }, "red");
  run("a module nobody ran is red", r => { r.jsons[1] = done(1, []); }, "red");
  run("a module run twice is red", r => { r.jsons[1] = done(1, ["b_checks", "a_checks"]); }, "red");
  run("a solo phase missing a timing part is red", r => { r.jsons[2] = done(2, soloMods.slice(1)); }, "red");
  run("... and it is named, one line each, as the nightly reads them", r => { r.jsons[2] = done(2, soloMods.slice(1)); if (!verdict(r).problems.includes(`HARNESS INCOMPLETE: ${soloMods[0]} ran 0 times, not once`)) r.jsons[2] = done(2, soloMods); }, "red");
  run("the inline checks stopped part-way are named", r => { r.jsons[0].inlineDone = false; if (!verdict(r).problems.includes("HARNESS INCOMPLETE: inline ran 0 times, not once")) r.jsons[0].inlineDone = true; }, "red");
  run("a red behind a hidden switch is no red", r => { r.texts[1] = "PASS  y\nPASS  z\nINFO  hidden FAIL  [dusk_checks] DK1\n2/2 checks passed\n"; }, "green");
  run("a stalled shard is red", r => { r.texts[0] += "HARNESS STALLED: no check for 20 minutes\n"; }, "red");
  // (v261) the watchdog's rule: what is alive, what is stalled, what is past its ceiling
  const M = 60000;
  const sv = (label, a, want) => {
    const line = stallVerdict(a);
    cases.push({ label, ok: want === "alive" ? line === null : !!line && line.startsWith("HARNESS STALLED") && want.test(line), code: line ? 3 : 0, problems: line ? [line] : [] });
  };
  sv("a slow sweep 60 minutes into its module whose last sign of life (a BEAT, a page call) was 19 minutes ago is alive",
    { now: 60 * M, lastSignAt: 41 * M, mod: "shuttle_apron_checks", modStartAt: 0 }, "alive");
  sv("no sign of life for STALL_MIN minutes is stalled, and the line names the module and the last check",
    { now: 30 * M, lastSignAt: (30 - STALL_MIN) * M, mod: "titan_checks", modStartAt: 5 * M, lastCheck: "titan: the last one" }, /no sign of life.*in titan_checks.*titan: the last one/);
  sv("a module that beats for ever is stopped at MODULE_CEILING_MIN, a second after its last BEAT",
    { now: MODULE_CEILING_MIN * M, lastSignAt: MODULE_CEILING_MIN * M - 1000, mod: "x_checks", modStartAt: 0 }, /x_checks has run past its ceiling/);
  sv("a minute short of its ceiling, still beating, it is alive",
    { now: (MODULE_CEILING_MIN - 1) * M, lastSignAt: (MODULE_CEILING_MIN - 1) * M - 1000, mod: "x_checks", modStartAt: 0 }, "alive");
  sv("the modules after the inline checks (no module running, the inline phase over): three hours in, a check a minute ago, alive",
    { now: 180 * M, lastSignAt: 179 * M, mod: null, modStartAt: null, inlineStartAt: null }, "alive");
  sv("the inline checks are stopped at INLINE_CEILING_MIN, a check a second ago all the same",
    { now: (5 + INLINE_CEILING_MIN) * M, lastSignAt: (5 + INLINE_CEILING_MIN) * M - 1000, mod: null, modStartAt: null, inlineStartAt: 5 * M }, /the inline checks have run past their ceiling/);
  sv("... and a minute short of it, alive -- with a module of theirs (the picture comparison) running too",
    { now: (4 + INLINE_CEILING_MIN) * M, lastSignAt: (4 + INLINE_CEILING_MIN) * M - 1000, mod: "visual_checks", modStartAt: (INLINE_CEILING_MIN - 2) * M, inlineStartAt: 5 * M }, "alive");
  sv("the inline checks stall like anything else",
    { now: 180 * M, lastSignAt: (180 - STALL_MIN) * M, mod: null, modStartAt: null }, /no sign of life/);
  run("a shard stopped at a module's ceiling is red (the line the watchdog prints is one the verdict reads)",
    r => { r.texts[0] += stallVerdict({ now: MODULE_CEILING_MIN * M, lastSignAt: MODULE_CEILING_MIN * M, mod: "x_checks", modStartAt: 0 }) + "\n"; }, "red");
  {
    // the wiring, from the file (the watchdog itself needs a browser's run to drive): a check, a BEAT and a page call
    // that came back each move the one clock the watchdog reads, and the watchdog asks stallVerdict
    let src = ""; try { src = fs.readFileSync(path.join(__dirname, "headless_test.js"), "utf8"); } catch (e) {}
    const body = name => { const m = new RegExp("\\nfunction " + name + "\\([^)]*\\) \\{\\n([^]*?)\\n\\}").exec(src); return m ? m[1] : ""; };
    const ok = /harnessTick\(\);/.test(body("check")) && /harnessTick\(\);/.test(body("beat"))
      && /harnessTick = \(\) => \{ lastSignAt = Date\.now\(\); \};/.test(src)
      && /page\.evaluate = async \(\.\.\.a\) => \{ const r = await ev\(\.\.\.a\); harnessTick\(\); return r; \};/.test(src)
      && /SHARDING\.stallVerdict\(\{ now: Date\.now\(\), lastSignAt, mod: curMod, modStartAt, inlineStartAt,/.test(src)
      && /inlinePhase = true; inlineStartAt = Date\.now\(\);/.test(src) && /inlinePhase = false; inlineStartAt = null;/.test(src);
    cases.push({ label: "headless_test.js: a check, a BEAT and a page call that came back each feed the watchdog's clock, and the watchdog asks stallVerdict with the module and when it started", ok, code: ok ? 0 : "the wiring is not as the test reads it", problems: [] });
  }
  return cases;
}

// (A1) guardModule's own proof: shard 0's modules run through it for real -- fake modules, a check that writes
// the shard's log lines, and each module's timing entry pushed in a finally and written in the timing file's own
// shape, both as headless_test.js's runModule and harnessTimes do -- then that log and file through the verdict.
// A module that reports a PASS and throws is its PASS, one `<module>: module threw` FAIL, and the next module still
// runs: red by its FAIL (exit 1), not by a broken run (exit 2), and counted as run once. (runModule itself needs a
// browser to drive; gate 12b proves from the file that it calls the module inside guardModule and records it in its
// finally.) Async, so it runs from `--selftest`, which the gate runs in a process of its own.
async function selftestGuard() {
  const shards = 2, mods = ["a_checks", "b_checks", "c_checks", "events_perf_checks"];
  const soloMods = SOLO.concat(PERF_PARTS.map(m => m + " (timing part)"));
  const done = ms => ({ finished: true, expected: mods, modules: ms.map(mod => ({ mod, s: 1 })) });
  const cases = [];
  const shard0 = async fakes => {
    const lines = [], results = [], modTimes = [];
    let escaped = null;
    const check = (name, ok, extra) => { results.push({ name, ok, mod: null, s: 0 }); lines.push(`${ok ? "PASS" : "FAIL"}  ${name}${extra ? "  — " + extra : ""}`); };
    try {
      for (const [mod, fn] of fakes) {
        const n0 = results.length;
        try { await guardModule(mod, () => fn(check), check); }
        finally { modTimes.push({ mod, s: 0, checks: results.length - n0, at: 0 }); }
      }
    } catch (e) { escaped = e; }
    const pass = results.filter(r => r.ok).length, fail = results.length - pass;
    const text = lines.join("\n") + (escaped ? "" : `\n${pass}/${pass + fail} checks passed\n`);
    const timing = escaped ? null : JSON.parse(JSON.stringify({ total: 0, expected: mods, finished: true, modules: modTimes, checks: results.map(r => ({ name: r.name, mod: r.mod, s: r.s })) }));
    const v = verdict({ texts: [text, "PASS  y\n1/1 checks passed\n", "PASS  t\n1/1 checks passed\n"],
      jsons: [timing, done(["b_checks"]), done(soloMods)], codes: [escaped ? 2 : fail ? 1 : 0, 0, 0], shards });
    return { lines, escaped, v, timing };
  };
  {
    const label = "a module that PASSes then throws: its PASS, one `module threw` FAIL, the next module runs; red (exit 1), whole, the thrown one counted as run once";
    const { lines, escaped, v, timing } = await shard0([
      ["a_checks", async check => { check("a: one", true); throw new Error("boom\nsecond line"); }],
      ["c_checks", async check => { check("c: one", true); }]]);
    const ok = !escaped && lines.length === 3 && lines[0] === "PASS  a: one" && lines[2] === "PASS  c: one"
      && lines[1].startsWith("FAIL  a_checks: module threw  — Error: boom") && !lines[1].includes("second line")
      && JSON.stringify(timing.modules.map(m => [m.mod, m.checks])) === JSON.stringify([["a_checks", 2], ["c_checks", 1]])
      && v.code === 1 && v.pass === 4 && v.fail === 1 && v.problems.length === 0;
    cases.push({ label, ok, code: escaped ? "threw: " + escaped.message.split("\n")[0] : v.code, problems: v.problems });
  }
  {
    const label = "a green run through the guard adds no line (no `module threw` PASS): green, the same count";
    const { lines, escaped, v } = await shard0([
      ["a_checks", async check => { check("a: one", true); }],
      ["c_checks", async check => { check("c: one", true); }]]);
    const ok = !escaped && lines.join("|") === "PASS  a: one|PASS  c: one" && v.code === 0 && v.pass === 4 && v.fail === 0;
    cases.push({ label, ok, code: escaped ? "threw" : v.code, problems: v.problems });
  }
  {
    // a throw from deep in the game: page frames first, the check module's line further down
    const label = "a throw from deep in the game names its first frame AND the check module's own line";
    const e = new Error("page.evaluate: TypeError: x is undefined");
    e.stack = [e.message, "    at carStep (http://127.0.0.1:8177/cockpit/js/car.js:120:5)", "    at update (http://127.0.0.1:8177/cockpit/js/flight.js:900:3)",
      "    at eval (http://127.0.0.1:8177/cockpit/js/main.js:40:1)", "    at async Object.guardModule (/r/scripts/harness_shards.js:142:9)",
      "    at async newPage (/r/scripts/headless_test.js:225:11)", "    at async roadChecks (/r/scripts/road_checks.js:77:14)"].join("\n");
    const out = [];
    let r; try { r = await guardModule("road_checks", async () => { throw e; }, (n, ok, d) => out.push({ n, ok, d })); } catch (x) { r = "escaped"; }
    const d = (out[0] && out[0].d) || "";
    const ok = r === e && out.length === 1 && out[0].n === "road_checks: module threw" && out[0].ok === false
      && d.includes("cockpit/js/car.js:120:5") && d.includes("scripts/road_checks.js:77:14") && !d.includes("harness_shards.js");
    cases.push({ label, ok, code: d.slice(0, 160), problems: [] });
  }
  return cases;
}

if (require.main === module && process.argv.includes("--selftest")) (async () => {
  let guard;
  try { guard = await selftestGuard(); }
  catch (e) { guard = [{ ok: false, label: "the guard cases threw out of guardModule: " + String(e && e.message || e).split("\n")[0], code: "threw" }]; }
  const cases = selftest().concat(guard);
  for (const c of cases) console.log(`${c.ok ? "ok  " : "BAD "} ${c.label} (exit ${c.code})`);
  process.exit(cases.every(c => c.ok) ? 0 : 1);
})();

module.exports = { STALL_MIN, MODULE_CEILING_MIN, INLINE_CEILING_MIN, stallVerdict, SWITCHES, switchesSet, switchesLine, COST, DEFAULT, SOLO, PERF_PARTS, BASE_PORT, order, claim, orchestrate, verdict, selftest, selftestGuard, guardModule };
