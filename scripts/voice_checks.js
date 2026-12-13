"use strict";
// MISSION CONTROL'S VOICE (v245; every act and the mission names v247; VOICE.md): the shuttle's five acts told by a
// spoken Mission Control, a mission's name said at its card's tap, and nothing else spoken.
// Judged by the voice owner's own state and log (voice.js: vo.log, vo.cur, vo.drops, vo.bufs), never by listening: every
// line it starts is a log entry ({ n, id, file, kind, step, t0, t1, cut, why, at, stop } -- t on the GAME clock, at/stop
// on the audio clock), and this module snapshots the act's state on the frame each one starts.
//   VO1  the files: every line the table names (each act's, the cheers, the names) is in sw.js ASSETS and on disk, and
//        nothing else under audio/voice/ is; voice.js wired in index.html and ASSETS; CACHE_NAME well formed, not older
//        than the voice and the newest release's in CHANGELOG.md (judgeCache; the bump itself is gate 4's)
//   VO1b the table matches the registry: every act registered has a row in voice.js's table, and every row of every act
//        (by its KEY, in its order; the rescue's carry and finish both ways) has a step line and a hint, numbered as
//        VOICE.md numbers them; the celebration's row is the act's last
//   VO1c the table matches the script: each `### act` section of VOICE.md lists exactly the act's files
//   VO2  the order: the opening first, then step lines in step order with a cheer between; no step line started for a
//        step he has already done (stale lines are dropped) -- whole competent plays of every act (the satellite's
//        three, the iPad both ways; the four others' one each, and the rescue's both endings)
//   VO2b the right file: each step line and hint is its row KEY's file (the rescue's carry and finish by his choice)
//   VO3  no overlap, ever: each line starts after the last ended or was cut, on the game clock AND the audio clock
//   VO4  the cheers: never the same one twice running (across the plays), and varied
//   VO4b (v252, the parent: "Mission Control is so proud" too often) the cheers' law, every whole play of every act:
//        every step done (but the act's last, which celebrates) gets exactly one cheer, the row's own or the general
//        pool's (most of them the row's own); never the same cheer twice in one act; "so proud" never a step's cheer,
//        said once, right before the celebration (the satellite's second half) and nowhere else; and the table itself:
//        no two rows of an act share a cheer, every row but the last has one, VOICE.md's `### act cheers` lists them all.
//        (v252 r2, the review) ONE cheer waits at most, the newest step's: a step may go uncheered only where the game
//        dropped its cheer for a newer step done first ("newer") or for the line (below); no cheer is said for a step
//        once a later one is done; and no cheer holds the step's line past TUNE.voice.lineLate of when the line could
//        have started (its step's start, the breath after the line before that is not a cheer)
//   VO5  the hint plays before the ghost hand: a slow player who waits for the ghost (the satellite's steps 1-4, the
//        others' 1-2); and every act's every hint is short enough to (its length against hintAt, hintClear and t3)
//   VO6  the satellite's 3-2-1 over the held count; let go and the count's voice is cut with the count
//   VO7  the celebration at the payoff: the satellite's two halves (it fires; the picture arrives); the dock's as its
//        goodbye loop begins, the telescope's as the gallery's last picture shows, the rescue's home or boost line by
//        his choice as it is stowed or climbs, the ride's as the sun rises -- each once, never cut
//   VO8  silent behind the picker: the line speaking is cut the next frame, and nothing starts while the cards are up
//   VO9  the engine ducked while it speaks and restored after (engines.js and the roar); engUpdate applies the duck
//   VO11 it never makes him wait: voice.js writes nothing of the game (no assignment into the act, the kit, the
//        state or the flags), and draws nothing from the page's random stream
//   VO12 the name: decoded as the mission screen opens; a card's tap (the real press) starts its name that frame, with
//        the screen closed; a tap while the cards are still dimmed says nothing; the name runs whole, the engine ducked
//   VO13 the opening queues after the name: the act begun while its name speaks -- the name never cut, the opening after
//   VO14 memory: only the current act's lines decoded (with the cheers and the names); another act chosen drops them;
//        out of the shuttle, no act's lines
//   VO0  the judges themselves: a planted overlap, repeated cheer, late hint, out-of-order line, wrong file, a table
//        that misses a row, a celebration late or cut, a name cut by the opening, and a stale or malformed CACHE_NAME each found
// The leaving rows (every way out of every act mid-line: the house, the menu, a bang, a vehicle switch, another
// mission's card) are leave_matrix_checks' (its section 0g), with the matrix's tone probe asking after the voice in every
// cell. The fast tier runs all of this module (its plays are one viewport each but the satellite's).
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { satSetup } = require("./shuttle_sat_checks.js");
const { shmInstall } = require("./shuttle_mission_checks.js");
const { daInstall } = require("./shuttle_dock_checks.js");
const { teInstall } = require("./shuttle_tele_checks.js");
const { rsInstall } = require("./shuttle_rescue_checks.js");
const { jrInstall } = require("./shuttle_ride_checks.js");

const ROOT = path.resolve(__dirname, "..");
// (2026-12-13, the nightly: VO1 pinned CACHE_NAME "v247", so every later release failed it.) VO1 now holds the cache that
// carries these files to be well formed, no older than the release that first cached them all (VO_CACHED_SINCE), and the
// release's own: its number the newest "## vN" in CHANGELOG.md. The bump itself (cockpit/ changed, CACHE_NAME new and
// never reused) is gate 4's and deploy.sh's, measured against the base and the published rev, which this module cannot see.
const VO_CACHED_SINCE = 247;
function judgeCache(sw, changelog) {
  const m = (sw.match(/const CACHE_NAME = "little-pilot-cockpit-v(\d+)"/) || [])[1], top = ((changelog || "").match(/^## v(\d+)\b/m) || [])[1];
  const bad = [];
  if (!m) bad.push("CACHE_NAME not little-pilot-cockpit-v<n>");
  else {
    if (+m < VO_CACHED_SINCE) bad.push(`CACHE_NAME v${m} older than v${VO_CACHED_SINCE}, the release that cached the voice`);
    if (top !== m) bad.push(`CACHE_NAME v${m} but CHANGELOG.md's newest release is v${top}`);
  }
  return bad;
}
// the game's own table, read from voice.js (node-side, so the judges use exactly what the game uses)
function readTable() {
  const p = path.join(ROOT, "cockpit/js/voice.js");
  if (!fs.existsSync(p)) return null;
  try {
    return vm.runInNewContext(fs.readFileSync(p, "utf8") + ";({ acts: VO_ACTS, any: VO_CHEER_ANY, proud: VO_PROUD, cdir: VO_CHEER_DIR, cheers: [...new Set([].concat(...Object.keys(VO_ACTS).map(k => voActCheers(k))))].map(id => VO_CHEER_DIR + id), names: VO_NAME_FILES, files: Object.fromEntries(Object.keys(VO_ACTS).map(k => [k, voActFiles(k)])) })",
      { TUNE: { voice: { seed: 1 } }, console });
  } catch (e) { return null; }
}
const pick = (v, choice) => (v && typeof v === "object" && !Array.isArray(v) ? v[choice === "boost" ? "boost" : "home"] : v);

// ---- the judges (node-side, pure: also run on planted logs, VO0) -------------------------------------------------
const EPS = 1e-6;
const endOf = (e) => (e.cut !== null && e.cut !== undefined ? e.cut : e.t1);
// no line starts before the last one ended or was cut -- the game's clock and the audio clock
function judgeOverlap(log) {
  const bad = [];
  for (let i = 1; i < log.length; i++) {
    const a = log[i - 1], b = log[i];
    if (b.t0 < endOf(a) - EPS) bad.push(`${b.id}@${b.t0.toFixed(3)} over ${a.id} (to ${endOf(a).toFixed(3)})`);
    if (b.at < a.stop - EPS) bad.push(`${b.id} audio@${b.at.toFixed(3)} over ${a.id} (stops ${a.stop.toFixed(3)})`);
  }
  return bad;
}
// the opening first; step lines in step order, each for a step not yet done, each after the first preceded (since the
// last step line) by a cheer; each cheer for a step just done
function judgeOrder(log) {
  const bad = [];
  if (!log.length || log[0].kind !== "open") bad.push("first line " + (log[0] ? log[0].id : "none") + ", not the opening");
  let lastStep = -1, cheerSince = true, sawStep = false;
  for (const e of log) {
    if (e.kind === "step") {
      if (e.step <= lastStep) bad.push(`${e.id} after step${lastStep + 1}'s line`);
      if (e.ctx && e.ctx.done[e.step]) bad.push(`${e.id} started with its step already done (stale)`);
      if (sawStep && !cheerSince) bad.push(`${e.id} with no cheer since the last step line`);
      lastStep = e.step; cheerSince = false; sawStep = true;
    } else if (e.kind === "cheer") {
      cheerSince = true;
      if (e.ctx && !(e.ctx.done[e.step])) bad.push(`${e.id} for step ${e.step + 1}, not done`);
    } else if (e.kind === "open" && e !== log[0]) bad.push("the opening again mid-act");
  }
  return bad;
}
function judgeCheers(log) {
  const ch = log.filter(e => e.kind === "cheer"), bad = [];
  for (let i = 1; i < ch.length; i++) if (ch[i].id === ch[i - 1].id) bad.push(`${ch[i].id} twice running`);
  return bad;
}
// per step whose ghost hand showed: its hint started at hintAt or later of no progress, was not cut, and ended
// at least hintClear before the ghost
function judgeHints(log, ghosts, V) {
  const bad = [];
  for (const g of ghosts) {
    const h = log.find(e => e.kind === "hint" && e.step === g.step && e.t0 < g.t);
    if (!h) { bad.push(`step ${g.step + 1}: no hint before the ghost (at ${g.t.toFixed(2)})`); continue; }
    if (h.ctx && h.ctx.idle < V.hintAt - 0.05) bad.push(`step ${g.step + 1}: hint at idle ${h.ctx.idle}`);
    if (h.cut !== null && h.cut !== undefined) bad.push(`step ${g.step + 1}: hint cut (${h.why})`);
    if (endOf(h) > g.t - V.hintClear + 0.05) bad.push(`step ${g.step + 1}: hint ends ${endOf(h).toFixed(2)}, ghost ${g.t.toFixed(2)}`);
  }
  return bad;
}
// each line's file is the one its act's table names for the row it started on (by the row's KEY, and his choice)
function judgeFiles(log, act, T) {
  const A = T.acts[act], bad = [];
  if (!A) return ["no table row for " + act];
  for (const e of log) {
    if (e.kind === "open" && e.file !== A.dir + "/open") bad.push(`the opening from ${e.file}`);
    if (e.kind === "cheer") {
      // (v252) the row's own cheer, or the general pool's -- never another row's, never "so proud"
      const own = e.ctx && !e.ctx.none && A.cheers ? pick(A.cheers[(T.rowKeys && T.rowKeys[act] || [])[e.step]], e.ctx.choice) || [] : [];
      const ok = own.concat(T.any || []).map(id => (T.cdir || "") + id);
      if (ok.indexOf(e.file) < 0) bad.push(`a cheer from ${e.file} for step ${e.step + 1}`);
    }
    if (e.kind !== "step" && e.kind !== "hint") continue;
    if (!e.ctx || e.ctx.none) { bad.push(`${e.id}: no snapshot`); continue; }
    if (e.ctx.i !== e.step) bad.push(`${e.id} for step ${e.step + 1}, started on step ${e.ctx.i + 1}`);
    const want = A.dir + "/" + e.kind + pick(A.rows[e.ctx.rowKey], e.ctx.choice);
    if (e.file !== want) bad.push(`${e.ctx.rowKey}${e.ctx.choice ? "(" + e.ctx.choice + ")" : ""}: ${e.file}, not ${want}`);
  }
  return bad;
}
// the table against the registry: rows = { act: [row keys in order] }; every act registered has a table row and the
// other way, every row of every act has its key in the table numbered by its place (a split row both ways), nothing
// else is in it, and the celebration's row is the act's last
function judgeTable(acts, rows) {
  const bad = [];
  for (const k of Object.keys(rows)) if (!acts[k]) bad.push(`act ${k}: not in the table`);
  for (const k of Object.keys(acts)) {
    const A = acts[k], R = rows[k];
    if (!R) { bad.push(`act ${k}: in the table, not registered`); continue; }
    R.forEach((key, i) => {
      const v = A.rows[key], n = String(i + 1);
      if (v === undefined) bad.push(`${k}.${key} (row ${n}): no line`);
      else if (typeof v === "object" ? !(v.home === n + "home" && v.boost === n + "boost") : v !== n) bad.push(`${k}.${key} (row ${n}): numbered ${JSON.stringify(v)}`);
    });
    for (const key of Object.keys(A.rows)) if (R.indexOf(key) < 0) bad.push(`${k}.${key}: in the table, no such row`);
    if (A.end !== R[R.length - 1]) bad.push(`${k}: celebrates at ${A.end}, its last row is ${R[R.length - 1]}`);
  }
  return bad;
}
// the celebration: once, at its row's payoff -- (v252) "so proud" at its first frames, the celebration as it ends --
// never cut, its file by his choice
function judgeCeleb(log, act, T, choice) {
  const A = T.acts[act], bad = [], c = log.filter(e => e.kind === "celebrate");
  if (!A) return ["no table row"];
  if (c.length !== 1) return [`${c.length} celebrations`];
  const e = c[0], want = A.dir + "/" + pick(A.celebrate, choice), j = log.indexOf(e), pr = log[j - 1];
  if (e.file !== want) bad.push(`from ${e.file}, not ${want}`);
  if (!pr || pr.kind !== "proud") bad.push(`not after "so proud" (after ${pr ? pr.id : "nothing"})`);
  else {
    if (!pr.ctx || pr.ctx.rowKey !== A.end || pr.ctx.phase !== "pay" || !(pr.ctx.payT < 0.25)) bad.push(`"so proud" at ${JSON.stringify(pr.ctx && { row: pr.ctx.rowKey, phase: pr.ctx.phase, payT: pr.ctx.payT })}, not its ${A.end}'s payoff`);
    if (pr.cut !== null && pr.cut !== undefined) bad.push(`"so proud" cut (${pr.why})`);
    if (!(e.t0 - endOf(pr) < 0.25)) bad.push(`the celebration ${(e.t0 - endOf(pr)).toFixed(2)} s after "so proud"`);
  }
  if (!e.ctx || e.ctx.rowKey !== A.end || e.ctx.phase !== "pay") bad.push(`started at ${JSON.stringify(e.ctx && { row: e.ctx.rowKey, phase: e.ctx.phase, payT: e.ctx.payT })}, not its ${A.end}'s payoff`);
  if (e.cut !== null && e.cut !== undefined) bad.push(`cut (${e.why})`);
  return bad;
}
// (v252) the cheers' law in one whole play: `rows` the act's row keys, `ends` how many rows celebrate (the last); every
// step done but the last has exactly one cheer; none twice; "so proud" once, as no step's cheer, right before the (last)
// celebration -- the act's very end
function judgeCheerLaw(log, rows, T, act, drops) {
  const bad = [], ch = log.filter(e => e.kind === "cheer"), seen = {}, per = {};
  // (v252 r2) a step's cheer given way to a newer step's, or to the line: the only steps that may go uncheered
  const gave = {}; for (const d of drops || []) if (d.id === "cheer" && (d.why === "newer" || d.why === "line") && d.step !== null && d.step !== undefined) gave[d.step] = d.why;
  for (const e of ch) {
    if (seen[e.id]) bad.push(`${e.id} twice in one act (steps ${seen[e.id]} and ${e.step + 1})`);
    seen[e.id] = e.step + 1;
    per[e.step] = (per[e.step] || 0) + 1;
    if (T && e.id === T.proud) bad.push(`"so proud" as step ${e.step + 1}'s cheer`);
    const later = e.ctx && e.ctx.done ? e.ctx.done.findIndex((d, j) => d && j > e.step) : -1;
    if (later >= 0) bad.push(`${e.id} for step ${e.step + 1} said after step ${later + 1} was done (stale)`);
  }
  for (let i = 0; i < rows.length - 1; i++) if (per[i] > 1 || (!per[i] && !gave[i])) bad.push(`step ${i + 1} (${rows[i]}): ${per[i] || 0} cheers`);
  const pr = log.filter(e => e.id === (T ? T.proud : "so_proud") || e.kind === "proud");
  if (pr.length !== 1) bad.push(`"so proud" said ${pr.length} times`);
  else {
    const j = log.indexOf(pr[0]), nx = log[j + 1], cel = log.filter(e => e.kind === "celebrate");
    if (!nx || nx.kind !== "celebrate" || nx !== cel[cel.length - 1]) bad.push(`"so proud" not right before the celebration (then ${nx ? nx.id : "nothing"})`);
    if (log.slice(j + 1).some(e => e.kind === "cheer" || e.kind === "step")) bad.push(`"so proud" before the act's end`);
  }
  if (T && T.acts[act] && T.acts[act].cheers) {
    const own = ch.filter(e => T.any.indexOf(e.id) < 0).length;
    if (ch.length >= 6 && own / ch.length < 0.5) bad.push(`only ${own} of ${ch.length} cheers the step's own`);
  }
  return bad;
}
// (v252 r2) no cheer holds a step's line: each step line starts within V.lineLate of when it could have (its step's
// "do" began -- `doAt` -- and the line before it that is not a cheer ended, with its breath)
function judgeLineLate(log, doAt, V) {
  const bad = [];
  for (let j = 0; j < log.length; j++) {
    const e = log[j]; if (e.kind !== "step" || !doAt || doAt[e.step] === undefined || doAt[e.step] === null) continue;
    let pe = null; for (let q = j - 1; q >= 0; q--) if (log[q].kind !== "cheer" && log[q].kind !== "proud") { pe = log[q]; break; }
    const free = pe ? endOf(pe) + (pe.cut !== null && pe.cut !== undefined ? 0 : pe.kind === "open" ? V.breathOpen : V.breath) : -1e9;
    const base = Math.max(doAt[e.step], free);
    if (e.t0 > base + V.lineLate + 0.05) bad.push(`${e.id} at ${e.t0.toFixed(2)}, ${(e.t0 - base).toFixed(2)} s after it could start (${base.toFixed(2)})`);
  }
  return bad;
}
// (v252) the table's cheers: every row of every act but its last has its own cheer(s), no two rows of an act share one,
// none is a general one or "so proud"
function judgeCheerTable(T, rows) {
  const bad = [];
  for (const k of Object.keys(T.acts)) {
    const A = T.acts[k], R = rows[k] || [], C = A.cheers || {}, used = {};
    R.forEach((key, i) => {
      const v = C[key], lists = !v ? [] : Array.isArray(v) ? [v] : Object.values(v);
      if (i === R.length - 1) { if (v) bad.push(`${k}.${key}: the last row has a cheer (it celebrates)`); return; }
      if (!lists.length || lists.some(l => !l.length)) bad.push(`${k}.${key}: no cheer of its own`);
      for (const l of lists) for (const id of l) {
        if (T.any.indexOf(id) >= 0 || id === T.proud) bad.push(`${k}.${key}: ${id} is not its own`);
        if (used[id] && used[id] !== key) bad.push(`${k}: ${id} on ${used[id]} and ${key}`);
        used[id] = key;
      }
    });
    for (const key of Object.keys(C)) if (R.indexOf(key) < 0) bad.push(`${k}.${key}: a cheer for no row`);
  }
  return bad;
}
// the name first and whole; the opening after it, never over it
function judgeNameFirst(log, key) {
  const bad = [], nm = log[0], op = log.find(e => e.kind === "open");
  if (!nm || nm.kind !== "name" || nm.id !== "name:" + key) return [`first ${nm ? nm.id : "none"}, not the name`];
  if (nm.cut !== null && nm.cut !== undefined) bad.push(`the name cut (${nm.why})`);
  if (!op) bad.push("no opening");
  else if (op.t0 < nm.t1 - EPS || op.at < nm.stop - EPS) bad.push(`the opening at ${op.t0.toFixed(2)}, the name to ${nm.t1.toFixed(2)}`);
  return bad;
}

// ---- in the page ---------------------------------------------------------------------------------------------
function voInstall() {
  const L = window.__lp;
  if (window.__voH) return;
  const has = () => typeof vo !== "undefined" && typeof voFrame === "function";
  const R = {
    has,
    // each frame watched: a line starting snapshots the act; the duck; the picker; the ghost hand's first frame per step
    watch() {
      const w = { seen: 0, ctx: {}, duckBad: [], speakFrames: 0, menuSpeak: 0, ghosts: [], ghostStep: -1, frames: 0, doAt: [] };
      const real = L.update;
      L.update = function (dt) {
        real.call(this, dt); w.frames++;
        if (!has()) return;
        const m = sh.m, k = m && m.k;
        for (const e of vo.log) {
          if (w.ctx[e.n]) continue;
          w.ctx[e.n] = k ? { i: k.i, phase: k.phase, done: k.done.slice(), idle: +k.idle.toFixed(3), lvl: k.lvl, rowKey: k.fin ? "" : k.rows[k.i].key, choice: m.choice || null, payT: +(+k.payT || 0).toFixed(3), fin: !!k.fin,
                           counting: !!(m.counting || m.aCounting), digit: m.counting || m.aCounting ? Math.ceil(m.cnt.t) : 0, fired: !!m.fired, climbT: m.climbT, pic: m.pic, key: m.key } : { none: true };
        }
        const speaking = !!vo.cur, want = speaking ? TUNE.voice.duck : 1;
        if (speaking) w.speakFrames++;
        if (Math.abs(engBus.vduck - want) > 1e-9 || Math.abs(audioVoDuck - want) > 1e-9) { if (w.duckBad.length < 6) w.duckBad.push({ speaking, eng: engBus.vduck, roar: audioVoDuck }); }
        if (speaking && menuOpen()) w.menuSpeak++;
        if (k && !k.fin && k.phase === "do" && (w.doAt[k.i] === undefined || w.doAt[k.i] === null)) w.doAt[k.i] = vo.t;
        if (k && !k.fin && k.phase === "do" && mk.ghostOn && w.ghostStep !== k.i) { w.ghostStep = k.i; w.ghosts.push({ step: k.i, t: vo.t, idle: +k.idle.toFixed(3) }); }
      };
      w.stop = () => { L.update = real; };
      return w;
    },
    // the log since `from`, each entry with its snapshot
    take(w, from) { return vo.log.filter(e => e.n >= from).map(e => Object.assign({}, e, { src: undefined, g: undefined, ctx: w.ctx[e.n] || null })); },
    n() { return has() ? vo.seq : 0; },
    // a generator stopped once the act reaches step `n` (0-based), the finger lifted
    *upTo(g, n) { const m = sh.m; for (let r = g.next(); !r.done; r = g.next()) { if (sh.m !== m || m.k.fin || m.k.i >= n) return; yield r.value; } },
    // the act helpers, by key
    act(key) { return { satellite: window.__satH, dock: window.__daH, telescope: window.__teH, rescue: window.__rsH, jetride: window.__jrH }[key]; },
  };
  window.__voH = R;
}

module.exports = async function voiceChecks({ newPage, check, beat }) {
  beat = beat || (() => {});
  const T = readTable();
  const ACTS = ["satellite", "dock", "telescope", "rescue", "jetride"];
  const NEW = ["dock", "telescope", "rescue", "jetride"];
  // ---- VO1. the files --------------------------------------------------------------------------------------------
  {
    const sw = fs.readFileSync(path.join(ROOT, "cockpit/sw.js"), "utf8"), html = fs.readFileSync(path.join(ROOT, "cockpit/index.html"), "utf8");
    const want = T ? [...new Set([].concat(...Object.values(T.files), T.cheers, T.names))] : [];
    const missing = [], unlisted = [], small = [];
    for (const f of want) {
      const rel = `audio/voice/${f}.mp3`, p = path.join(ROOT, "cockpit", rel);
      if (!sw.includes(`"./${rel}"`)) unlisted.push(f);
      if (!fs.existsSync(p)) missing.push(f); else if (fs.statSync(p).size < 4000) small.push(f);
    }
    const listedExtra = (sw.match(/"\.\/audio\/voice\/[^"]+"/g) || []).map(s => s.slice(15, -5)).filter(f => want.indexOf(f) < 0);
    const vdir = path.join(ROOT, "cockpit/audio/voice");
    const onDisk = fs.existsSync(vdir) ? fs.readdirSync(vdir).flatMap(d => fs.statSync(path.join(vdir, d)).isDirectory() ? fs.readdirSync(path.join(vdir, d)).map(f => d + "/" + f.replace(/\.mp3$/, "")) : [d]) : [];
    const diskExtra = onDisk.filter(f => want.indexOf(f) < 0);
    const wired = /<script src="js\/voice\.js"><\/script>/.test(html) && sw.includes('"./js/voice.js"');
    const cache = (sw.match(/CACHE_NAME = "little-pilot-cockpit-(v\d+)"/) || [])[1], cacheBad = judgeCache(sw, fs.readFileSync(path.join(ROOT, "CHANGELOG.md"), "utf8"));
    check(`voice VO1: every line the voice's table names -- each act's opening, step lines, hints and celebration(s), the satellite's count, the cheers (v252: cheers/, every act's own, the general pool and "so proud") and the five names (${want.length}) -- is in sw.js ASSETS (cached for offline) and on disk under cockpit/audio/voice/, and nothing else is listed or lying there; voice.js wired in index.html and ASSETS; CACHE_NAME well formed, v${VO_CACHED_SINCE} or later, and the newest release's in CHANGELOG.md (the bump itself is gate 4's)`,
      !!T && want.length >= 175 && missing.length === 0 && unlisted.length === 0 && small.length === 0 && listedExtra.length === 0 && diskExtra.length === 0 && wired && cacheBad.length === 0,
      { table: !!T, n: want.length, missing, unlisted, small, listedExtra, diskExtra, wired, cache, cacheBad });
  }
  // ---- VO1c. the table against the script (VOICE.md's `### act` sections; the satellite's lines are its own section) ---
  {
    const md = fs.readFileSync(path.join(ROOT, "VOICE.md"), "utf8"), sec = {};
    let cur = null;
    for (const ln of md.split("\n")) {
      const h = ln.match(/^### act (\w+)/); if (h) { cur = h[1]; sec[cur] = []; continue; }
      if (/^#/.test(ln)) { cur = null; continue; }
      const m = cur && ln.match(/^- (\w+): "/); if (m) sec[cur].push(m[1]);
    }
    const bad = [];
    if (!T) bad.push("no table");
    else {
      for (const k of NEW) {
        const want = T.files[k].filter(f => !f.startsWith(T.cdir || "cheers/")).map(f => f.split("/")[1]).sort(), got = (sec[k] || []).slice().sort();   // (v252: an act's cheers are the cheers section's)
        if (JSON.stringify(want) !== JSON.stringify(got)) bad.push(`${k}: the table ${want.filter(x => got.indexOf(x) < 0)} not in VOICE.md; VOICE.md ${got.filter(x => want.indexOf(x) < 0)} not in the table`);
      }
      const names = T.names.map(f => f.split("/")[1]).sort();
      if (JSON.stringify(names) !== JSON.stringify((sec.names || []).slice().sort())) bad.push(`names: ${names} vs ${sec.names}`);
      const cheers = T.cheers.map(f => f.split("/")[1]).sort(), got = (sec.cheers || []).slice().sort();
      if (JSON.stringify(cheers) !== JSON.stringify(got)) bad.push(`cheers: the table ${cheers.filter(x => got.indexOf(x) < 0)} not in VOICE.md; VOICE.md ${got.filter(x => cheers.indexOf(x) < 0)} not in the table`);
    }
    check("voice VO1c: the table matches the script -- each act's `### act` section of VOICE.md (dock, telescope, rescue, jetride, names, and v252's cheers) lists exactly the files the voice's table plays for it",
      !bad.length, { bad });
  }

  const { page, errors } = await newPage(1024, 768);
  const resize = async (w, h) => { await page.setViewportSize({ width: w, height: h }); await page.evaluate(() => window.dispatchEvent(new Event("resize"))); };
  await satSetup(page);
  for (const f of [shmInstall, daInstall, teInstall, rsInstall, jrInstall, voInstall]) await page.evaluate(f);
  await page.waitForFunction(() => { window.__lp.api.setVehicle("shuttle"); return modelState.shuttleOrbiter === "ready" && modelState.shuttleStack === "ready"; }, null, { timeout: 90000, polling: 250 }).catch(() => {});
  // the audio on (the first touch, as on the iPad)
  const audio = await page.evaluate(async () => { const L = window.__lp; try { await L.audio.unlock(); } catch (e) {} for (let i = 0; i < 40 && L.audio.ctxState() !== "running"; i++) await new Promise(r => setTimeout(r, 50)); return L.audio.ctxState(); });
  // an act's lines decoded, as his card does it (his choice, then a frame in the shuttle)
  const preload = async (key) => {
    await page.evaluate((k) => { window.__lp.api.setVehicle("shuttle"); shmChoose(k); window.__lp.update(1 / 60); }, key);
    await page.waitForFunction((k) => typeof voReady === "function" && vo.actKey === k && voReady(), key, { timeout: 30000, polling: 100 }).catch(() => {});
    return page.evaluate((k) => {
      if (typeof voReady !== "function") return { ready: false };
      const hints = (typeof voActFiles === "function" ? voActFiles(k) : []).filter(f => /\/hint/.test(f)).map(f => vo.bufs[f] ? vo.bufs[f].duration : 99);
      let bytes = 0; for (const b of Object.values(vo.bufs)) bytes += b.length * b.numberOfChannels * 4;
      return { ready: voReady(), actKey: vo.actKey, loaded: Object.keys(vo.bufs).length, maxHint: hints.length ? +Math.max(...hints).toFixed(2) : 99, mb: +(bytes / 1048576).toFixed(1) };
    }, key);
  };

  // ---- VO1b. the table against the registry ------------------------------------------------------------------------
  {
    const r = await page.evaluate(() => {
      if (typeof VO_ACTS === "undefined") return { none: true };
      const ROWS = { satellite: shmSatRows, dock: shmDockRows, telescope: shmTelRows, rescue: shmResRows, jetride: shmJetRows }, rows = {};
      for (const k of Object.keys(SHM_MISSIONS)) rows[k] = (ROWS[k] || []).map(r => r.key);
      return { rows, registered: Object.keys(SHM_MISSIONS) };
    });
    const bad = r.none || !T ? ["no table"] : judgeTable(T.acts, r.rows);
    if (T && !r.none) T.rowKeys = r.rows;
    check("voice VO1b: the table matches the registry -- every registered act has its row in voice.js's table and no other is there; every row of every act, by its KEY and in its order, has a step line and a hint numbered as VOICE.md numbers them (the rescue's carry and finish both ways, home and boost); each act celebrates at its last row's payoff",
      !bad.length && !r.none && r.registered.length === 5, { bad, rows: r.rows });
  }

  // ---- VO2-VO4, VO7, VO9: whole competent plays of every act -----------------------------------------------------------
  const plays = [], loads = {};
  const PLAYS = [["satellite", 1024, 768, false, { sel: 0 }], ["satellite", 820, 1180, true, { sel: 1 }], ["satellite", 1024, 768, true, { sel: 2 }],
    ["dock", 1024, 768, false, {}], ["telescope", 1024, 768, false, {}], ["rescue", 1024, 768, false, { choice: "home" }], ["rescue", 1024, 768, true, { choice: "boost" }], ["jetride", 1024, 768, false, {}]];
  for (const [key, w, h, chase, o] of PLAYS) {
    await resize(w, h);
    loads[key] = await preload(key);
    const p = await page.evaluate(([key, chase, o]) => {
      const R = window.__voH, A = R.act(key);
      if (!R.has() || !A) return { none: true };
      const from = R.n(), wt = R.watch();   // (from before the flight: the opening starts on orbit's first frames)
      A.toOrbit({ chase, key });
      const out = A.play(Object.assign({ look: 1.5, speed: 8 }, o));
      for (let i = 0; i < 60 * 8; i++) window.__lp.update(1 / 60);   // the celebration, after the payoff
      wt.stop();
      return { fin: out.fin, T: out.T, choice: sh.m && sh.m.choice, log: R.take(wt, from), drops: vo.drops.filter(d => d.n >= from), duckBad: wt.duckBad, speakFrames: wt.speakFrames, doAt: wt.doAt.slice(), V: TUNE.voice };
    }, [key, chase, o]);
    p.key = key; p.o = o; plays.push(p);
    beat(`play ${key} ${plays.length}`);
  }
  const tag = (p) => p.key + (p.o.choice ? ":" + p.o.choice : p.o.sel !== undefined ? ":" + p.o.sel : "");
  const ok = plays.every(p => !p.none && p.fin);
  const all = plays.flatMap(p => p.none ? [] : p.log);
  {
    const bad = plays.map(p => [tag(p), p.none ? ["no voice"] : judgeOrder(p.log)]);
    const steps = plays.map(p => [tag(p), p.none ? 0 : p.log.filter(e => e.kind === "step").length]);
    check("voice VO2: the order -- the opening first, then each step's line in step order with a cheer between, never a line for a step he has already done (dropped, not queued); whole competent plays of all five acts (the satellite the iPad both ways, seat and chase; the rescue both endings)",
      ok && bad.every(b => !b[1].length) && steps.every(n => n[1] >= 3) && ACTS.every(k => plays.some(p => p.key === k)),
      { fin: plays.map(p => [tag(p), p.fin, p.T]), bad, steps, kinds: plays.map(p => [tag(p), p.none ? "" : p.log.map(e => e.id).join(" ")]), drops: plays.map(p => [tag(p), (p.drops || []).map(d => d.id + ":" + d.why).join(" ")]) });
  }
  {
    const bad = plays.map(p => [tag(p), p.none || !T ? ["no voice"] : judgeFiles(p.log, p.key, T)]);
    const lines = plays.map(p => [tag(p), p.none ? 0 : p.log.filter(e => e.kind === "step" || e.kind === "hint").length]);
    check("voice VO2b: the right file per row -- every step line and hint said is the one the table names for the row KEY it started on (the rescue's carry and finish by his choice: home, then boost); the opening its act's own, each cheer (v252) its row's own or the general pool's",
      ok && bad.every(b => !b[1].length) && lines.every(n => n[1] >= 3), { bad, lines });
  }
  {
    const bad = plays.map(p => [tag(p), p.none ? ["no voice"] : judgeOverlap(p.log)]);
    check("voice VO3: no overlap, ever -- each line starts after the last one ended or was cut, on the game's clock and on the audio clock, in every act",
      ok && all.length > 60 && bad.every(b => !b[1].length), { bad, lines: all.length });
  }
  {
    const cheers = all.filter(e => e.kind === "cheer").map(e => e.id), bad = plays.map(p => [tag(p), p.none ? ["no voice"] : judgeCheers(p.log)]);
    const across = judgeCheers(all), distinct = new Set(cheers).size;
    check("voice VO4: the cheers are varied and never the same one twice running (within a play and across them, every act)",
      ok && cheers.length >= 30 && distinct >= 7 && bad.every(b => !b[1].length) && !across.length, { n: cheers.length, distinct, bad, across });
  }
  {
    // (v252) the cheers' law: one per step done but the last, never twice in an act, "so proud" once and only at the end
    const bad = plays.map(p => [tag(p), p.none || !T || !T.rowKeys ? ["no voice"] : judgeCheerLaw(p.log, T.rowKeys[p.key], T, p.key, p.drops).concat(judgeLineLate(p.log, p.doAt, p.V))]);
    const gaveWay = plays.map(p => [tag(p), (p.drops || []).filter(d => d.id === "cheer").map(d => (d.step + 1) + ":" + d.why).join(" ")]);
    const tbl = T && T.rowKeys ? judgeCheerTable(T, T.rowKeys) : ["no table"];
    const all2 = plays.flatMap(p => p.none ? [] : p.log.filter(e => e.kind === "cheer")), own = all2.filter(e => T && T.any.indexOf(e.id) < 0).length;
    check("voice VO4b: the cheers' law (v252; the parent: \"Mission Control is so proud\" came up too often) -- every whole play of every act: each step done but the last gets exactly one cheer, its row's own or the general pool's (most of them its own) -- (v252 r2) unless it gave way to a newer step's (ONE cheer waits at most) or to the line; none said once a later step is done; no cheer holds the step's line past lineLate; no cheer twice in one act; \"so proud\" once, as no step's cheer, right before the celebration and nowhere else; the table: every row but the last has its own cheer and no two rows of an act share one",
      ok && bad.every(b => !b[1].length) && !tbl.length && all2.length >= 30 && own / all2.length >= 0.6, { bad, tbl, n: all2.length, own, gaveWay, cheers: plays.map(p => [tag(p), p.none ? "" : p.log.filter(e => e.kind === "cheer" || e.kind === "proud").map(e => e.id).join(" ")]) });
  }
  {
    const sat = plays.filter(p => p.key === "satellite");
    const rows = sat.map(p => p.none ? null : p.log.filter(e => e.kind === "count").map(e => ({ id: e.id, digit: e.ctx && e.ctx.digit, counting: e.ctx && e.ctx.counting })));
    const good = rows.every(r => r && r.length >= 3 && r.slice(-3).map(x => x.id).join() === "count3,count2,count1" && r.every(x => x.counting && x.id === "count" + x.digit));
    const others = plays.filter(p => p.key !== "satellite").map(p => [tag(p), p.none ? -1 : p.log.filter(e => e.kind === "count").length]);
    check("voice VO6a: the satellite's 3-2-1 spoken over the held count -- \"Three\" under the 3, \"two\" under the 2, \"one\" under the 1, each started while his finger holds the count (no other act has a numeral count, and none speaks one)",
      ok && good && others.every(o => o[1] === 0), { sat: rows, others });
  }
  {
    // (v252) the satellite: "so proud" as the picture arrives, its second half right after it
    const sat = plays.filter(p => p.key === "satellite").map(p => { if (p.none) return null; const a = p.log.find(e => e.id === "celebrate1"), b = p.log.find(e => e.id === "celebrate2"), j = b ? p.log.indexOf(b) : -1, pr = j > 0 ? p.log[j - 1] : null;
      return { a: a && a.ctx && { fired: a.ctx.fired, climbT: +(+a.ctx.climbT).toFixed(3), cut: a.cut }, b: b && b.ctx && { pic: +(+b.ctx.pic).toFixed(3), cut: b.cut, gap: pr ? +(b.t0 - endOf(pr)).toFixed(3) : null }, proud: pr && pr.kind === "proud" && pr.ctx ? { pic: +(+pr.ctx.pic).toFixed(3), cut: pr.cut } : null }; });
    const satGood = sat.every(r => r && r.a && r.a.fired && r.a.climbT >= 0 && r.a.climbT < 0.25 && r.a.cut === null && r.b && r.b.pic > 0 && r.b.cut === null && r.proud && r.proud.pic > 0 && r.proud.pic < 0.2 && r.proud.cut === null && r.b.gap < 0.25);
    const others = plays.filter(p => p.key !== "satellite").map(p => [tag(p), p.none || !T ? ["no voice"] : judgeCeleb(p.log, p.key, T, p.choice)]);
    const both = ["home", "boost"].every(c => plays.some(p => p.key === "rescue" && p.choice === c));
    check("voice VO7: the celebration at the payoff, once and never cut -- the satellite's \"Lift off!\" half as the booster fires and (v252) \"so proud\" as the picture arrives, its \"first picture\" half right after; the dock's as its goodbye loop begins (the undock's payoff), the telescope's as the gallery's last picture shows (its payoff), the rescue's home line as it is stowed and its boost line as it climbs to the star (both endings, by his choice), the ride's as the sun rises -- each of those four (v252) right after \"so proud\", said at the payoff",
      ok && satGood && both && others.every(o => !o[1].length), { sat, others });
  }
  {
    const bad = plays.map(p => [tag(p), p.none ? ["no voice"] : p.duckBad]), sp = plays.map(p => [tag(p), p.speakFrames]);
    check("voice VO9a: the engine ducked while the voice speaks and restored when it stops -- engines.js's voice duck and the roar's, every frame of every whole play",
      ok && bad.every(b => !b[1].length) && sp.every(n => n[1] > 600), { bad, speakFrames: sp });
  }
  beat("plays judged");

  // ---- VO9b. engUpdate applies the duck (a plane at cruise: the engine's level with the voice's duck and without) ----
  {
    const r = await page.evaluate(() => {
      const L = window.__lp; if (typeof engVoiceDuck !== "function") return { none: true };
      L.api.setVehicle("prop"); L.api.spawnAt(0, 0); window.__satH.shut();
      for (let i = 0; i < 30; i++) L.update(1 / 60);
      const lvl = 0.8, read = () => { const e = engState(); return e.up ? e.idle + e.high : null; };
      engVoiceDuck(1); engUpdate(lvl, 1 / 60); const full = read();
      engVoiceDuck(TUNE.voice.duck); engUpdate(lvl, 1 / 60); const ducked = read();
      engVoiceDuck(1); engUpdate(lvl, 1 / 60); const back = read();
      return { full, ducked, back, k: full ? ducked / full : null };
    });
    check("voice VO9b: the engine's own frame applies the voice's duck -- its level times TUNE.voice.duck while ducked, and all of it back after",
      !r.none && r.full > 0 && Math.abs(r.k - (await page.evaluate(() => TUNE.voice.duck))) < 1e-3 && Math.abs(r.back - r.full) < 1e-3 * r.full, r);
  }

  // ---- VO14. memory: only the current act's lines decoded --------------------------------------------------------------
  {
    const out = {};
    for (const key of ["telescope", "rescue"]) {
      out[key] = await preload(key);
      out[key].keys = await page.evaluate((k) => { const own = typeof voActFiles === "function" ? voActFiles(k) : []; const shared = typeof VO_NAME_FILES !== "undefined" ? VO_NAME_FILES.slice() : [];
        const keys = Object.keys(vo.bufs); return { other: keys.filter(f => own.indexOf(f) < 0 && shared.indexOf(f) < 0), ownMissing: own.filter(f => !vo.bufs[f]).length, own: own.length, shared: shared.filter(f => vo.bufs[f]).length }; }, key);
    }
    out.left = await page.evaluate(() => { const L = window.__lp; L.api.setVehicle("prop"); L.api.spawnAt(0, 0); window.__satH.shut(); for (let i = 0; i < 3; i++) L.update(1 / 60);
      const shared = typeof VO_NAME_FILES !== "undefined" ? VO_NAME_FILES.slice() : []; return { actKey: vo.actKey, other: Object.keys(vo.bufs).filter(f => shared.indexOf(f) < 0) }; });
    // (a stale decode of the dropped act arriving after it was dropped is not kept: the rescue's own, chosen and at once
    // left for the dock, the dock's lines alone after both have settled)
    await page.evaluate(() => { const L = window.__lp; L.api.setVehicle("shuttle"); shmChoose("rescue"); L.update(1 / 60); shmChoose("dock"); L.update(1 / 60); });
    await page.waitForFunction(() => typeof voReady === "function" && vo.actKey === "dock" && voReady(), null, { timeout: 30000, polling: 100 }).catch(() => {});
    await page.waitForTimeout(1500);
    out.race = await page.evaluate(() => { const own = typeof voActFiles === "function" ? voActFiles("dock") : [], shared = typeof VO_NAME_FILES !== "undefined" ? VO_NAME_FILES.slice() : [];
      return { actKey: vo.actKey, other: Object.keys(vo.bufs).filter(f => own.indexOf(f) < 0 && shared.indexOf(f) < 0) }; });
    const good = ["telescope", "rescue"].every(k => out[k].ready && out[k].actKey === k && !out[k].keys.other.length && !out[k].keys.ownMissing && out[k].keys.shared === 5)
      && out.left.actKey === null && !out.left.other.length && out.race.actKey === "dock" && !out.race.other.length;
    check("voice VO14: memory on the iPad -- only the act he chose has its lines decoded (its own cheers among them -- v252 -- with the five names): the telescope's alone, then another chosen and the rescue's alone (the telescope's dropped); out of the shuttle, no act's lines; an act chosen and at once left, its late decodes never kept",
      good, { telescope: out.telescope, rescue: out.rescue, left: out.left, race: out.race });
  }

  // ---- VO5. the hint before the ghost hand: a player who waits for the ghost (the satellite's steps 1-4, the others' 1-2) --
  await resize(1024, 768);
  {
    const res = {};
    const V = await page.evaluate(() => TUNE.voice || null);
    for (const [key, n] of [["satellite", 4], ["dock", 2], ["telescope", 2], ["rescue", 2], ["jetride", 2]]) {
      const ld = await preload(key);
      const r = await page.evaluate(([key, n]) => {
        const R = window.__voH, A = R.act(key), H = window.__satH; if (!R.has() || !A) return { none: true };
        const from = R.n(), wt = R.watch();
        A.toOrbit({ chase: false, key });
        const out = {};
        const g = key === "satellite" ? H.playGen({ waitGhost: true, speed: 4, sel: 0 }, out) : A.playGen({ waitGhost: true, speed: 4 }, out);
        H.drive(R.upTo(g, n));
        wt.stop();
        return { log: R.take(wt, from), ghosts: wt.ghosts, t3: TUNE.shuttle.mission.kit.ladder.t3 };
      }, [key, n]);
      const bad = r.none ? ["no voice"] : judgeHints(r.log, r.ghosts, V);
      const room = V ? V.hintAt + ld.maxHint + V.hintClear <= r.t3 : false;
      res[key] = { bad, ghosts: r.none ? 0 : r.ghosts.length, want: n, maxHint: ld.maxHint, room, hints: r.none ? null : r.log.filter(e => e.kind === "hint").map(e => ({ id: e.id, t0: +e.t0.toFixed(2), t1: +e.t1.toFixed(2), idle: e.ctx && e.ctx.idle, cut: e.cut })) };
    }
    check("voice VO5: the spoken hint plays BEFORE the ghost hand -- he waits for the ghost (the satellite at steps 1-4, the dock, telescope, rescue and ride at steps 1-2): that step's hint started after hintAt of no progress, ran whole, and ended before the ghost showed; and every hint of every act is short enough to (hintAt + its length + hintClear within the ghost's t3)",
      Object.values(res).every(x => !x.bad.length && x.ghosts >= x.want && x.room), res);
  }
  beat("hints");

  // ---- VO6b. let go mid-count: the count's voice goes with the count --------------------------------------------------
  await preload("satellite");
  {
    const r = await page.evaluate(() => {
      const L = window.__lp, H = window.__satH, R = window.__voH; if (!R.has()) return { none: true };
      H.toOrbit({ chase: false, key: "satellite" }); shmSatStage(10, 0);
      for (let i = 0; i < 60 * 12 && !(vo.cur === null && sh.m.kitWait === false && H.targets()[0] && !H.targets()[0].off); i++) L.update(1 / 60);
      const from = R.n(), wt = R.watch();
      const t = H.targets()[0]; H.down(t.x, t.y);
      let n = 0; while (!(vo.cur && vo.cur.id === "count2") && n++ < 60 * 4) { const q = H.targets()[0]; if (q && !q.off) H.move(q.x, q.y); L.update(1 / 60); }
      const at = { counting: !!sh.m.counting, cur: vo.cur && vo.cur.id };
      H.up(); L.update(1 / 60); L.update(1 / 60);
      const after = { counting: !!sh.m.counting, cur: vo.cur && vo.cur.id };
      for (let i = 0; i < 60 * 3; i++) L.update(1 / 60);
      wt.stop();
      const log = R.take(wt, from);
      return { at, after, log: log.map(e => ({ id: e.id, cut: e.cut, why: e.why })), later: log.filter(e => e.kind === "count" && e.t0 > (log.find(x => x.id === "count2") || { t0: 1e9 }).t0).length };
    });
    const c2 = r.log && r.log.find(e => e.id === "count2");
    check("voice VO6b: he lets go mid-count -- the count stands down and its voice is cut with it (\"two\" cut, no \"one\"), nothing of the count spoken after",
      !r.none && r.at.counting && r.at.cur === "count2" && !r.after.counting && r.after.cur !== "count2" && c2 && (c2.cut !== null || false) && r.later === 0, r);
  }

  // ---- VO8. silent behind the picker -----------------------------------------------------------------------------
  {
    const r = await page.evaluate(() => {
      const L = window.__lp, H = window.__satH, R = window.__voH; if (!R.has()) return { none: true };
      H.toOrbit({ chase: false, key: "satellite" });
      for (let i = 0; i < 60 && !vo.cur; i++) L.update(1 / 60);
      const was = vo.cur && vo.cur.id, nWas = R.n();
      H.press(el.menuBtn); L.update(1 / 60);
      const open = L.menuOpen(), now = audioCtx.currentTime, e = vo.log.find(q => q.n === nWas - 1);
      // (the cut line stops within cutFade of now -- or, still waiting on the audio clock (the harness runs the game's
      // clock ahead of the real one), is stopped at its own start: never heard)
      const after1 = { cur: vo.cur && vo.cur.id, cut: e && e.cut !== null, why: e && e.why, stopIn: e ? +(e.stop - Math.max(now, e.at)).toFixed(4) : null, queued: e ? e.at > now : null };
      let speak = 0; for (let i = 0; i < 60 * 5; i++) { L.update(1 / 60); if (vo.cur) speak++; }
      const started = R.n() - nWas;
      H.shut(); for (let i = 0; i < 60 * 20; i++) L.update(1 / 60);
      return { was, open, after1, speak, started, resumed: R.n() - nWas, fade: TUNE.voice.cutFade };
    });
    check("voice VO8: nothing plays behind the picker -- the line speaking (the opening) is cut the frame the cards come up, faded within cutFade, and no line starts while they are up; put away, the act's voice goes on",
      !r.none && r.was === "open" && r.open && r.after1.cur === null && r.after1.cut && r.after1.why === "picker" && r.after1.stopIn <= r.fade + 1e-3 && r.speak === 0 && r.started === 0 && r.resumed > 0, r);
  }
  beat("picker");

  // ---- VO12. the name at the card's tap ---------------------------------------------------------------------------------
  {
    // out of the shuttle (no act's lines, nothing loading), the names forgotten: then the menu and the shuttle's card, as he
    // meets them -- the mission screen opening starts their decode
    const r0 = await page.evaluate(() => {
      const L = window.__lp, H = window.__satH; if (typeof voName !== "function") return { none: true };
      L.api.setVehicle("prop"); L.api.spawnAt(0, 0); H.shut(); for (let i = 0; i < 3; i++) L.update(1 / 60);
      vo.namesLoading = false; for (const f of VO_NAME_FILES) delete vo.bufs[f];
      H.press(el.menuBtn); L.update(1 / 60);
      const card = document.querySelector('.vehCard[data-v="shuttle"]');
      card.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true, pointerId: 7 })); card.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, cancelable: true, pointerId: 7 }));
      return { screen: !el.screenMission.classList.contains("hiddenS"), loading: vo.namesLoading };
    });
    await page.waitForFunction(() => typeof VO_NAME_FILES !== "undefined" && VO_NAME_FILES.every(f => !!vo.bufs[f]), null, { timeout: 15000, polling: 50 }).catch(() => {});
    const r = await page.evaluate(() => {
      const L = window.__lp, H = window.__satH, R = window.__voH; if (typeof voName !== "function") return { none: true };
      const decoded = VO_NAME_FILES.every(f => !!vo.bufs[f]);
      const n0 = R.n(), wt = R.watch();
      // a tap while the cards are still dimmed (the tap rule's frames): nothing chosen, nothing said
      H.press(document.querySelector('#screenMission .missionCard[data-m="telescope"]'));
      const early = { said: R.n() - n0, screen: !el.screenMission.classList.contains("hiddenS") };
      for (let i = 0; i < TUNE.shuttle.mission.picker.freshFrames + 1; i++) L.update(1 / 60);
      const n1 = R.n();
      H.press(document.querySelector('#screenMission .missionCard[data-m="telescope"]'));
      const at = { said: R.n() - n1, cur: vo.cur && { id: vo.cur.id, kind: vo.cur.kind, file: vo.cur.file }, screen: !el.screenMission.classList.contains("hiddenS"), menu: L.menuOpen(), chosen: shm.chosen, kind: vehKind() };
      const e = vo.log[vo.log.length - 1];
      let frames = 0; while (vo.cur && vo.cur.kind === "name" && frames++ < 60 * 6) L.update(1 / 60);
      for (let i = 0; i < 30; i++) L.update(1 / 60);
      wt.stop();
      return { decoded, early, at, name: e && { id: e.id, cut: e.cut, why: e.why, len: +(e.t1 - e.t0).toFixed(2) }, frames, after: R.n() - n1, duckBad: wt.duckBad, phase: sh.phase };
    });
    check("voice VO12: the mission's name at the card's tap -- the names' decode starts as the mission screen opens (and is done before his tap); a tap while the cards are still dimmed says nothing; the telescope's card, pressed for real, says \"Fix the space telescope!\" that very frame with the screen already closed (no line behind the cards), runs whole and uncut while the launch goes on without it, the engine ducked under it",
      !r0.none && !r.none && r0.screen && r0.loading && r.decoded && r.early.said === 0 && r.early.screen && r.at.said === 1 && r.at.cur && r.at.cur.id === "name:telescope" && r.at.cur.kind === "name" && r.at.cur.file === "names/telescope" &&
        !r.at.screen && !r.at.menu && r.at.chosen === "telescope" && r.name && r.name.cut === null && r.frames > 30 && r.after === 1 && !r.duckBad.length, { r0, r });
  }

  // ---- VO13. the opening queues after the name -----------------------------------------------------------------------
  {
    await preload("dock");
    const r = await page.evaluate(() => {
      const L = window.__lp, H = window.__satH, R = window.__voH; if (typeof voName !== "function") return { none: true };
      H.toOrbit({ chase: false, key: "dock", off: true });   // in orbit, no act on
      const from = R.n(), wt = R.watch();
      voName("dock");                                        // (as the card's tap says it)
      shm.off = false; shmForce("dock");                    // the act begins while its name speaks
      const begun = { act: sh.m && sh.m.key, speaking: vo.cur && vo.cur.id };
      for (let i = 0; i < 60 * 15; i++) L.update(1 / 60);
      wt.stop();
      return { begun, log: R.take(wt, from) };
    });
    const bad = r.none ? ["no voice"] : judgeNameFirst(r.log, "dock");
    check("voice VO13: the act's opening queues after the mission's name and never cuts it -- the dock begun while \"Dock with the space station!\" speaks: the name runs whole, the opening starts after it",
      !r.none && r.begun.act === "dock" && r.begun.speaking === "name:dock" && !bad.length, { bad, begun: r.begun, log: r.none ? null : r.log.slice(0, 4).map(e => ({ id: e.id, t0: +e.t0.toFixed(2), t1: +e.t1.toFixed(2), cut: e.cut, why: e.why })) });
  }

  // ---- VO11. it never makes him wait: it writes nothing of the game, draws nothing from the page's stream ---------------
  {
    const src = fs.existsSync(path.join(ROOT, "cockpit/js/voice.js")) ? fs.readFileSync(path.join(ROOT, "cockpit/js/voice.js"), "utf8") : "";
    const code = src.split("\n").map(l => l.replace(/\/\/.*$/, "")).join("\n");
    const writes = (code.match(/(?<![\w.\[$])(sh|state|m|k|mk|flags|el|shm|MK|TUNE|VO|A)\.[\w.\[\]]+\s*(=[^=>]|\+\+|--|\+=|-=)/g) || []);
    const rnd = /Math\.random|performance\.now|Date\.now/.test(code), dom = /document\.(createElement|getElementById|querySelector|body)|innerHTML|textContent/.test(code);
    check("voice VO11: the steps never wait for the voice -- voice.js writes nothing of the act, the kit, the state or the flags (it only reads them), never times off performance.now, never draws Math.random, and puts nothing on the screen",
      !!src && !writes.length && !rnd && !dom, { writes, rnd, dom });
  }

  // ---- VO0. the judges find what they are for ------------------------------------------------------------------------
  {
    const E = (n, id, kind, step, t0, t1, cut, at, stop, ctx, file) => ({ n, id, kind, step, t0, t1, cut: cut === undefined ? null : cut, at: at === undefined ? t0 : at, stop: stop === undefined ? t1 : stop, ctx: ctx || null, file: file || null });
    const D = (i) => { const d = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0].map(() => false); for (let j = 0; j < i; j++) d[j] = true; return d; };
    const goodLog = [E(0, "open", "open", -1, 0, 9.7), E(1, "step2", "step", 1, 10.2, 14.2, null, 10.2, 14.2, { done: D(1) }), E(2, "cheer3", "cheer", 1, 14.0, 15.0, null, 14.04, 15.0, { done: D(2) }), E(3, "step3", "step", 2, 15.5, 20, null, 15.5, 20, { done: D(2) })];
    goodLog[1].cut = 14.0; goodLog[1].stop = 14.04;
    const overlap = goodLog.map(e => Object.assign({}, e)); overlap[3].t0 = 14.9;
    const overlapAudio = goodLog.map(e => Object.assign({}, e)); overlapAudio[2].at = 14.01;
    const stale = goodLog.map(e => Object.assign({}, e)); stale[3].ctx = { done: D(3) };
    const noCheer = [goodLog[0], goodLog[1], Object.assign({}, goodLog[3], { t0: 14.5 })];
    const rep = [E(0, "cheer2", "cheer", 0, 0, 1), E(1, "cheer2", "cheer", 1, 5, 6)];
    const Vt = { hintAt: 12, hintClear: 1 };
    const lateHint = [E(0, "hint1", "hint", 0, 22, 24.4, null, 22, 24.4, { idle: 22 })], early = [E(0, "hint1", "hint", 0, 5, 7, null, 5, 7, { idle: 5 })];
    // the rescue's files and table, planted
    const Tt = T || { acts: {}, cheers: [] };
    const rs = (rowKey, i, choice, file, kind) => E(9, (kind || "step") + i, kind || "step", i, 1, 2, null, 1, 2, { i, rowKey, choice }, file);
    const goodFiles = [rs("carry", 20, "boost", "rescue/step21boost"), rs("finish", 22, "home", "rescue/hint23home", "hint"), rs("jetpack", 0, null, "rescue/step1")];
    const wrongChoice = [rs("carry", 20, "boost", "rescue/step21home")], wrongRow = [rs("fly", 1, null, "rescue/step3")], wrongStep = [Object.assign(rs("fly", 1, null, "rescue/step2"), { step: 2 })];
    const regRows = T ? Object.fromEntries(Object.keys(T.acts).map(k => [k, Object.keys(T.acts[k].rows)])) : {};
    const missRow = JSON.parse(JSON.stringify(regRows)); if (missRow.dock) missRow.dock.splice(4, 0, "refuel");
    const swapped = JSON.parse(JSON.stringify(regRows)); if (swapped.telescope) { const t = swapped.telescope; [t[2], t[3]] = [t[3], t[2]]; }
    const newAct = Object.assign({}, regRows, { asteroid: ["go"] });
    const cel = (file, rowKey, phase, payT, cut, gap) => [E(0, "so_proud", "proud", 11, 0, 1, null, 0, 1, { rowKey, phase, payT }), E(1, "x", "celebrate", 11, 1 + (gap || 0), 5, cut === undefined ? null : cut, 1 + (gap || 0), 5, { rowKey, phase, payT: payT + 1 + (gap || 0) }, file)];
    const nm = (cut, opT0) => [E(0, "name:dock", "name", -1, 0, 2.3, cut === undefined ? null : cut, 0, 2.3), E(1, "open", "open", -1, opT0, opT0 + 9, null, opT0, opT0 + 9)];
    // (v252) the cheers' law, planted on a three-row act: a good play, then "so proud" as a step's cheer, mid-act, twice,
    // or not right before the celebration; a cheer said twice in one act; a step left without its cheer; a cheer from
    // another row; a table whose rows share a cheer or lack one
    const cRows = ["a", "b", "c"], C = (n, id, kind, step) => E(n, id, kind, step, n, n + 0.5, null, n, n + 0.5, { i: step, rowKey: cRows[step] || "", choice: null, none: false });
    const cGood = [C(0, "open", "open", -1), C(1, "x1", "cheer", 0), C(2, "great_job", "cheer", 1), C(3, "so_proud", "proud", 2), C(4, "celebrate", "celebrate", 2)];
    const Tc = { proud: "so_proud", any: ["great_job", "perfect"], cdir: "cheers/", acts: { t: { dir: "t", cheers: { a: ["x1"], b: ["x2"] }, rows: {} } }, rowKeys: { t: cRows } };
    for (const e of cGood) if (e.kind === "cheer") e.file = "cheers/" + e.id;
    const swap = (i, o) => cGood.map((e, j) => j === i ? Object.assign({}, e, o) : e);
    const law = (log) => judgeCheerLaw(log, cRows, Tc, "t").length > 0;
    const r = {
      cheerGood: !judgeCheerLaw(cGood, cRows, Tc, "t").length && !judgeFiles(cGood.filter(e => e.kind === "cheer"), "t", Tc).length,
      proudAsCheer: law(swap(2, { id: "so_proud" })), proudTwice: law([cGood[0], cGood[1], C(2, "so_proud", "proud", 1), cGood[3], cGood[4]]),
      proudNotLast: law([cGood[0], cGood[3], cGood[1], cGood[2], cGood[4]]), noProud: law(cGood.filter(e => e.kind !== "proud")),
      cheerTwice: law(swap(2, { id: "x1" })), stepNoCheer: law(cGood.filter((e, j) => j !== 2)),
      // (v252 r2) a step uncheered because a newer step's cheer took its place passes; one cheered twice (two waiting), or
      // a cheer said for a step already moved past, is caught; a cheer holding the step's line past lineLate is caught
      gaveWayOk: !judgeCheerLaw(cGood.filter((e, j) => j !== 1), cRows, Tc, "t", [{ id: "cheer", why: "newer", step: 0 }]).length,
      twoWaiting: law([cGood[0], cGood[1], C(2, "x2", "cheer", 0), cGood[2], cGood[3], cGood[4]]),
      staleCheer: law([cGood[0], Object.assign({}, cGood[1], { ctx: Object.assign({}, cGood[1].ctx, { done: [true, true, false] }) }), cGood[2], cGood[3], cGood[4]]),
      lineGood: !judgeLineLate([E(0, "open", "open", -1, 0, 9), E(1, "x1", "cheer", 0, 9.6, 11.1), E(2, "step2", "step", 1, 11.6, 14)], [0, 5], { breath: 0.5, breathOpen: 0.5, lineLate: 2.5 }).length,
      lineHeld: judgeLineLate([E(0, "open", "open", -1, 0, 9), E(1, "x1", "cheer", 0, 11.5, 13.0), E(2, "step2", "step", 1, 13.5, 16)], [0, 5], { breath: 0.5, breathOpen: 0.5, lineLate: 2.5 }).length > 0,
      wrongRow: judgeFiles([Object.assign({}, cGood[1], { id: "x2", file: "cheers/x2" })], "t", Tc).length > 0,
      tableShared: judgeCheerTable({ proud: "so_proud", any: [], acts: { t: { cheers: { a: ["x1"], b: ["x1"] } } } }, { t: cRows }).length > 0,
      tableMissing: judgeCheerTable({ proud: "so_proud", any: [], acts: { t: { cheers: { a: ["x1"] } } } }, { t: cRows }).length > 0,
      tableGood: !judgeCheerTable({ proud: "so_proud", any: [], acts: { t: { cheers: { a: ["x1"], b: ["x2"] } } } }, { t: cRows }).length,
      good: !judgeOverlap(goodLog).length && !judgeOrder(goodLog).length,
      overlap: judgeOverlap(overlap).length > 0, overlapAudio: judgeOverlap(overlapAudio).length > 0,
      stale: judgeOrder(stale).length > 0, noCheer: judgeOrder(noCheer).length > 0,
      rep: judgeCheers(rep).length > 0, lateHint: judgeHints(lateHint, [{ step: 0, t: 24 }], Vt).length > 0,
      earlyHint: judgeHints(early, [{ step: 0, t: 24 }], Vt).length > 0, noHint: judgeHints([], [{ step: 0, t: 24 }], Vt).length > 0,
      goodHint: !judgeHints([E(0, "hint1", "hint", 0, 18, 20.5, null, 18, 20.5, { idle: 18 })], [{ step: 0, t: 24 }], Vt).length,
      goodFiles: !!T && !judgeFiles(goodFiles, "rescue", Tt).length, wrongChoice: judgeFiles(wrongChoice, "rescue", Tt).length > 0,
      wrongRow: judgeFiles(wrongRow, "rescue", Tt).length > 0, wrongStep: judgeFiles(wrongStep, "rescue", Tt).length > 0,
      goodTable: !!T && !judgeTable(Tt.acts, regRows).length, missRow: judgeTable(Tt.acts, missRow).length > 0, swapped: judgeTable(Tt.acts, swapped).length > 0, newAct: judgeTable(Tt.acts, newAct).length > 0,
      goodCeleb: !!T && !judgeCeleb(cel("dock/celebrate", "undock", "pay", 0.02), "dock", Tt).length,
      celebLate: judgeCeleb(cel("dock/celebrate", "undock", "pay", 1.5), "dock", Tt).length > 0, celebCut: judgeCeleb(cel("dock/celebrate", "undock", "pay", 0.02, 3), "dock", Tt).length > 0,
      celebWrongEnd: judgeCeleb(cel("rescue/celebrate_home", "finish", "pay", 0.02), "rescue", Tt, "boost").length > 0, celebNone: judgeCeleb([], "dock", Tt).length > 0,
      celebNoProud: judgeCeleb(cel("dock/celebrate", "undock", "pay", 0.02).slice(1), "dock", Tt).length > 0, celebGap: judgeCeleb(cel("dock/celebrate", "undock", "pay", 0.02, undefined, 1.0), "dock", Tt).length > 0,
      goodCache: !judgeCache('const CACHE_NAME = "little-pilot-cockpit-v260";', "# x\n\n## v260 (a)\n## v259 (b)").length,
      cacheOld: judgeCache('const CACHE_NAME = "little-pilot-cockpit-v246";', "## v246 (a)").length > 0,
      cacheStale: judgeCache('const CACHE_NAME = "little-pilot-cockpit-v259";', "## v260 (a)\n## v259 (b)").length > 0,
      cacheBadForm: judgeCache('const CACHE_NAME = "little-pilot-cockpit";', "## v260 (a)").length > 0,
      goodName: !judgeNameFirst(nm(null, 2.8), "dock").length, nameCut: judgeNameFirst(nm(1.0, 1.1), "dock").length > 0, openOver: judgeNameFirst(nm(null, 1.5), "dock").length > 0,
    };
    check("voice VO0: the judges find a planted overlap (game clock and audio clock), a stale step line, a step line with no cheer before it, a cheer twice running, a hint late, early or missing, a line from the wrong file (the other ending's, the next row's, a step's line on another step), a table missing a row, out of order or missing an act, a celebration late, cut, of the other ending, missing, not right after \"so proud\" or long after it; (v252) \"so proud\" as a step's cheer, twice, mid-act or missing, a cheer twice in one act, a step with no cheer (but one that gave way to a newer step's passes -- v252 r2), two cheers for one step, a cheer for a step already moved past, a step line held past lineLate by a cheer, a cheer from another row, a table whose rows share a cheer or lack one; a name cut or spoken over by the opening, and a CACHE_NAME older than the voice, not the newest release's or malformed -- and pass good ones",
      Object.values(r).every(Boolean), r);
  }
  check("voice: the audio running, and no page errors", audio === "running" && errors.length === 0, { audio, errors: errors.slice(0, 5) });
  await page.close().catch(() => {});
};
module.exports.judgeOverlap = judgeOverlap;
module.exports.judgeOrder = judgeOrder;
module.exports.judgeCheerLaw = judgeCheerLaw;
module.exports.judgeLineLate = judgeLineLate;
module.exports.voInstall = voInstall;
