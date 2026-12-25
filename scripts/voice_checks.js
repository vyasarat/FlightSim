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
//   VT1-VT5 (v269) the planes' tower (Matilda): its files; a whole flight's four lines once each and a cruise's silence;
//        never over Brian or two at once; a bang and dad mode silent (voiceTowerChecks)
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
    return vm.runInNewContext(fs.readFileSync(p, "utf8") + ";({ acts: VO_ACTS, any: VO_CHEER_ANY, proud: VO_PROUD, cdir: VO_CHEER_DIR, cheers: [...new Set([].concat(...Object.keys(VO_ACTS).map(k => voActCheers(k))))].map(id => voCheerFile(id)), names: VO_NAME_FILES, files: Object.fromEntries(Object.keys(VO_ACTS).map(k => [k, voActFiles(k)])), lines: Object.fromEntries(Object.keys(VO_ACTS).map(k => [k, voActLines(k)])), " +
      "pick: typeof VO_PICK !== 'undefined' ? VO_PICK : null, pickFiles: typeof VO_PICK_FILES !== 'undefined' ? VO_PICK_FILES : [], heroFiles: typeof VO_HERO_FILES !== 'undefined' ? VO_HERO_FILES : [], towerFiles: typeof VO_TOWER_FILES !== 'undefined' ? VO_TOWER_FILES : [] })",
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
      else if (v && v.by) { const ids = Object.keys(v).filter(q => q !== "by"); if (ids.length < 3 || ids.filter(q => v[q] === n).length > 1 || !ids.every(q => v[q] === n || v[q] === n + "_" + q)) bad.push(`${k}.${key} (row ${n}): its parts' lines ${JSON.stringify(v)}`); }   // (v283) a mission of parts: one line for each (v288: the one it had before it was one of several keeps its plain number)
      else if (typeof v === "object" ? !(v.home === n + "home" && v.boost === n + "boost") : v !== n && v !== n + "_all") bad.push(`${k}.${key} (row ${n}): numbered ${JSON.stringify(v)}`);   // (v288: "_all": said the same whoever it is about)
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

// ---- (v255) THE PICKER'S VOICE (the parent, 2026-12-13: "Add voice to the picker") ----------------------------------
// Every card he can tap on the picker says its name: the vehicle cards, the place cards (the place screen's and the
// globe's), the rocket's destination cards, and the shuttle's mission cards (their names, v247). Each tap starts its line
// the same frame, never delaying the start; the newest tap cuts the last; nothing queues.
//   VP1  every card has its line (node-side, from index.html and the table): its file on disk, in sw.js ASSETS, in VOICE.md
//        (`### act picker`; a mission's in `### act names`); one to three words; no two vehicle cards saying the same thing
//   VP2  the files are plausible as decoded: each 0.4-1.8 s, none silent
//   VP3  a tap plays its line that frame: a vehicle, a place, the rocket's destination, the globe's city, a one-place
//        vehicle (its name only); the line plays on behind the next screen and into the game, whole, the engine ducked
//   VP4  the newest tap wins: taps in quick succession (no frame between, and a few frames between) leave only the newest
//        speaking, every earlier one cut (its audio stopped within cutFade, never under the next), nothing queued after
//   VP5  never a delay: the same taps with the voice off -- the start the same frame, the same state, the same draws of the
//        page's random stream
//   VP6  the mission card: the shuttle's line cut by the mission's name, the name whole
//   (v256; the parent, 2026-12-13: "download and decode all of them while the game is loading, before his first touch
//   ... If a name still isn't ready when he taps, play it as soon as it is, as long as he's still on the picker")
//   VP8  after the page loads and BEFORE any touch (no audio context yet): every picker line decoded
//   VP7  one line's decode held back: tapped at t = 0, it is said the frame it is ready 3 s later, the picker still up
//   VP9  the same, but he has left the picker (the game started): nothing is said -- a one-place vehicle, a place card,
//        and a name that waited only on the audio's permission never said after the page was hidden and shown
//   VP10 two taps while neither is ready: only the newest is said
//   VP11 the cache: every picker line in sw.js ASSETS, the page's own requests for them exactly ASSETS' URLs (no query),
//        the worker answering cache-first by the request -- and the judge finds a query, a line not cached, another path
//   VP12 the first touch: a decoded name waits only for the audio's permission, over the start (within pickUnlock)
//   VP13 a decode that fails is tried once more, and one that always fails is left: nothing waits on it
//   VP14 the load-time decode at another rate than the game's audio runs at: each line decoded once more, in the game's
//   VP0  the cards' judge finds a card with no line, a line with no file, one not cached, one not in VOICE.md, a long one
//        and two vehicles saying the same thing -- and passes the real set
function readCards() {
  const html = fs.readFileSync(path.join(ROOT, "cockpit/index.html"), "utf8"), out = [];
  const grab = (re, kind) => { let m; while ((m = re.exec(html))) if (m[1] !== "back") out.push({ kind, key: m[1] }); };
  grab(/class="card vehCard" data-v="(\w+)"/g, "veh");
  grab(/class="card dirCard" data-place="(\w+)"/g, "place");
  grab(/class="card cityCard" data-city="(\w+)"/g, "place");
  grab(/class="card destCard" data-dest="(\w+)"/g, "dest");
  return out;
}
function readScript(section) {
  const md = fs.readFileSync(path.join(ROOT, "VOICE.md"), "utf8"), out = {};
  let cur = null;
  for (const ln of md.split("\n")) {
    const h = ln.match(/^### act (\w+)/); if (h) { cur = h[1]; continue; }
    if (/^#/.test(ln)) { cur = null; continue; }
    const m = cur === section && ln.match(/^- (\w+): "(.+)"\s*$/); if (m) out[m[1]] = m[2];
  }
  return out;
}
// cards [{kind, key}] (the missions' as kind "mission"); P the table's VO_PICK; F { disk(file), assets(file), md, names }
function judgePickCards(cards, P, F) {
  const bad = [], texts = {};
  if (!P) return ["no picker table (VO_PICK)"];
  for (const c of cards) {
    const tag = c.kind + " " + c.key, mission = c.kind === "mission", file = (mission ? "names/" : "picker/") + c.key;
    if (!mission && (P[c.kind] || []).indexOf(c.key) < 0) { bad.push(`${tag}: no line`); continue; }
    if (!F.disk(file)) bad.push(`${tag}: ${file}.mp3 not on disk`);
    if (!F.assets(file)) bad.push(`${tag}: ${file}.mp3 not in sw.js ASSETS`);
    const text = (mission ? F.names : F.md)[c.key];
    if (!text) { bad.push(`${tag}: not in VOICE.md`); continue; }
    if (!mission && text.replace(/[^\w\s']/g, "").trim().split(/\s+/).length > 3) bad.push(`${tag}: "${text}" more than three words`);   // (three: "Tesla Model Y!", real names since v285)
    if (c.kind === "veh") { if (texts[text] && texts[text] !== c.key) bad.push(`${tag}: "${text}", as ${texts[text]} says`); texts[text] = c.key; }
  }
  return bad;
}
// (v256) the cache: `asked` the URLs the page really requested for the picker's lines, `assets` sw.js ASSETS' entries,
// `files` the table's ("picker/car"), `base` the page's folder URL (sw.js's own: ASSETS are relative to it)
function judgePickCache(asked, assets, files, base, swSrc) {
  const bad = [], urls = new Set(assets.map(a => new URL(a, base).href));
  for (const f of files) {
    const want = new URL("./audio/voice/" + f + ".mp3", base).href;
    if (assets.indexOf("./audio/voice/" + f + ".mp3") < 0) bad.push(f + ": not in ASSETS");
    const got = asked.filter(u => u.split(/[?#]/)[0] === want);
    if (!got.length) bad.push(f + ": the page never asked for " + want);
    for (const u of got) if (u !== want) bad.push(f + ": asked as " + u + " (the cache holds " + want + ")");
  }
  for (const u of asked) if (!urls.has(u)) bad.push("asked for " + u + ", not an ASSETS entry");
  // the worker: every GET answered from the cache first, matched by the request itself
  if (!/caches\.match\(event\.request\)\.then\(\(cached\) => cached \|\| fetch\(event\.request\)/.test(swSrc)) bad.push("sw.js: the fetch handler is not cache-first by the request");
  return bad;
}
function swAssets(swSrc) { const m = swSrc.match(/const ASSETS = \[([\s\S]*?)\];/); return m ? (m[1].match(/"[^"]+"/g) || []).map(x => x.slice(1, -1)) : []; }
const fnv = (buf) => { let h = 2166136261; for (let i = 0; i < buf.length; i++) { h ^= buf[i]; h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; };
// (v256) a page whose decoder HOLDS some files' decoded audio back until released (known by the file's own bytes: no
// seam in the game), fails some once, some always -- every audio context's decodeAudioData, the load-time one's and the
// game's own
function holdScript(cfg) {
  const H = window.__vpHold = { cfg, held: {}, open: {}, calls: {}, failed: {} };
  const fnv = (buf) => { let h = 2166136261; for (let i = 0; i < buf.length; i++) { h ^= buf[i]; h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; };
  H.release = (name) => { H.open[name] = true; const l = H.held[name] || []; H.held[name] = []; for (const f of l) f(); return l.length; };
  const B = window.BaseAudioContext || window.AudioContext; if (!B) return;
  // (the load-time decoder at cfg.rate, whatever the game asks: another rate than any audio output's)
  const OC = window.OfflineAudioContext;
  if (OC && cfg.rate) { window.OfflineAudioContext = function (c, l) { H.offline = (H.offline || 0) + 1; return new OC(c, l, cfg.rate); }; }
  H.all = 0;
  const count = B.prototype.decodeAudioData;
  B.prototype.decodeAudioData = function (ab, ok, err) { if (ab && ab.byteLength < 20000) H.all++; return count.call(this, ab, ok, err); };
  const orig = B.prototype.decodeAudioData;
  B.prototype.decodeAudioData = function (ab, ok, err) {
    const name = cfg.sums[fnv(new Uint8Array(ab))];
    if (!name) return orig.call(this, ab, ok, err);
    H.calls[name] = (H.calls[name] || 0) + 1;
    if (cfg.failAlways.indexOf(name) >= 0 || (cfg.failOnce.indexOf(name) >= 0 && !H.failed[name])) {
      H.failed[name] = (H.failed[name] || 0) + 1; setTimeout(() => err && err(null), 0); return undefined;
    }
    if (cfg.hold.indexOf(name) < 0 || H.open[name]) return orig.call(this, ab, ok, err);
    return orig.call(this, ab, (b) => { if (H.open[name]) ok && ok(b); else (H.held[name] = H.held[name] || []).push(() => ok && ok(b)); }, err);
  };
}
async function voicePickerChecks({ newPage, check, beat }) {
  beat = beat || (() => {});
  const T = readTable();
  const sw = fs.readFileSync(path.join(ROOT, "cockpit/sw.js"), "utf8");
  const cards = readCards().concat(T ? Object.keys(T.acts).filter(k => !T.acts[k].kind).map(k => ({ kind: "mission", key: k })) : []);   // (v275: a rescue has no card, he finds it by playing)
  const F = { disk: f => fs.existsSync(path.join(ROOT, "cockpit/audio/voice", f + ".mp3")), assets: f => sw.includes(`"./audio/voice/${f}.mp3"`), md: readScript("picker"), names: readScript("names") };
  // ---- VP1 / VP0 ----
  {
    const bad = judgePickCards(cards, T && T.pick, F), n = (k) => cards.filter(c => c.kind === k).length;
    check(`voice VP1 (v255): every card on the picker has its own line -- the ${n("veh")} vehicle cards, the ${n("place")} place cards (the place screen's and the globe's), the ${n("dest")} destination cards and the ${n("mission")} mission cards: a line in the table (VO_PICK; a mission's its name), its file on disk under cockpit/audio/voice/ and in sw.js ASSETS, its words in VOICE.md (\`### act picker\` / \`### act names\`), one to three words, no two vehicle cards saying the same thing`,
      !!T && !!T.pick && n("veh") >= 17 && n("place") >= 6 && n("dest") >= 3 && n("mission") === 5 && !bad.length, { bad, cards: cards.length, pick: T && T.pick });
    const realP = (T && T.pick) || { veh: [], place: [], dest: [] };
    const okF = { disk: () => true, assets: () => true, md: { a: "Car!", b: "Big jet!", ny: "New York!" }, names: { m: "Deliver the satellite!" } };
    const P0 = { veh: ["a", "b"], place: ["ny"], dest: [] }, C0 = [{ kind: "veh", key: "a" }, { kind: "veh", key: "b" }, { kind: "place", key: "ny" }, { kind: "mission", key: "m" }];
    const r = {
      good: !judgePickCards(C0, P0, okF).length,
      noLine: judgePickCards(C0.concat([{ kind: "veh", key: "zeppelin" }]), P0, okF).length > 0,
      noFile: judgePickCards(C0, P0, Object.assign({}, okF, { disk: f => f !== "picker/ny" })).length > 0,
      notCached: judgePickCards(C0, P0, Object.assign({}, okF, { assets: f => f !== "picker/a" })).length > 0,
      notInScript: judgePickCards(C0, P0, Object.assign({}, okF, { md: { a: "Car!", b: "Big jet!" } })).length > 0,
      long: judgePickCards(C0, P0, Object.assign({}, okF, { md: { a: "Car!", b: "A very big jet!", ny: "New York!" } })).length > 0,
      same: judgePickCards(C0, P0, Object.assign({}, okF, { md: { a: "Big jet!", b: "Big jet!", ny: "New York!" } })).length > 0,
      missionNoName: judgePickCards(C0, P0, Object.assign({}, okF, { names: {} })).length > 0,
      noTable: judgePickCards(C0, null, okF).length > 0,
      realPlaceMissing: judgePickCards(readCards(), Object.assign({}, realP, { place: (realP.place || []).filter(p => p !== "ldn") }), F).length > 0,
    };
    check("voice VP0 (v255): the cards' judge finds a card with no line, its file missing or not cached, its words not in VOICE.md, more than three words, two vehicle cards saying the same thing, a mission with no name, no table, and the real cards with London's line taken away -- and passes a good set",
      Object.values(r).every(Boolean), r);
  }

  // ---- VP8 / VP11 (v256): a page nobody has touched ----
  {
    const { page: p0, errors: e0 } = await newPage(1024, 768);
    await p0.waitForFunction(() => typeof VO_PICK_FILES !== "undefined" && VO_PICK_FILES.every(f => !!vo.pickBufs[f]), null, { timeout: 10000, polling: 100 }).catch(() => {});
    const r = await p0.evaluate(() => ({
      has: typeof VO_PICK_FILES !== "undefined", n: typeof VO_PICK_FILES !== "undefined" ? VO_PICK_FILES.length : 0,
      decoded: typeof VO_PICK_FILES !== "undefined" ? VO_PICK_FILES.filter(f => { const b = vo.pickBufs[f]; return !!b && b.duration > 0.3 && b.length > 1000; }).length : 0,
      ctx: typeof audioCtx === "undefined" ? "none" : audioCtx === null ? null : audioCtx.state, master: !!masterGain, failed: vo.failed,
      asked: performance.getEntriesByType("resource").map(e => e.name).filter(u => /\/audio\/voice\/picker\//.test(u)), base: new URL("./", location.href).href,
    }));
    check("voice VP8 (v256): the picker's lines are all decoded while the game loads, BEFORE any touch -- a page just loaded and never touched: every one of the 23 decoded and ready to play, the game's own audio context not made yet (it is still made on his first touch, as ever), nothing failed, no page errors",
      r.has && r.n >= 23 && r.decoded === r.n && r.ctx === null && !r.master && r.failed === 0 && e0.length === 0, { n: r.n, decoded: r.decoded, ctx: r.ctx, master: r.master, failed: r.failed, errors: e0.slice(0, 3) });
    const assets = swAssets(sw), files = (T && T.pickFiles) || [], bad = judgePickCache(r.asked, assets, files, r.base, sw);
    const A0 = ["./audio/voice/picker/car.mp3", "./audio/voice/picker/ny.mp3"], F0 = ["picker/car", "picker/ny"], B0 = "http://h/cockpit/", U0 = [B0 + "audio/voice/picker/car.mp3", B0 + "audio/voice/picker/ny.mp3"];
    const SW0 = "caches.match(event.request).then((cached) => cached || fetch(event.request)";
    const j = {
      good: !judgePickCache(U0, A0, F0, B0, SW0).length,
      query: judgePickCache([U0[0] + "?v=256", U0[1]], A0, F0, B0, SW0).length > 0,
      notCached: judgePickCache(U0, A0.slice(0, 1), F0, B0, SW0).length > 0,
      otherPath: judgePickCache([B0 + "audio/voice/Picker/car.mp3", U0[1]], A0, F0, B0, SW0).length > 0,
      neverAsked: judgePickCache(U0.slice(0, 1), A0, F0, B0, SW0).length > 0,
      extra: judgePickCache(U0.concat([B0 + "audio/voice/picker/zeppelin.mp3"]), A0, F0, B0, SW0).length > 0,
      networkFirst: judgePickCache(U0, A0, F0, B0, "fetch(event.request).catch(() => caches.match(event.request))").length > 0,
      realOneGone: judgePickCache(r.asked, assets.filter(a => a !== "./audio/voice/picker/ldn.mp3"), files, r.base, sw).length > 0,
    };
    check("voice VP11 (v256): the picker's lines come from the service worker's cache on every later launch -- each of the 23 is in sw.js ASSETS, the page asked for each at exactly its ASSETS URL (no query, nothing else asked for under picker/), and the worker answers cache-first by the request itself; the judge finds a query string, a line not in ASSETS, another path, one never asked for, one asked for and not cached, a network-first worker, and the real set with London's taken out of ASSETS -- and passes a good set",
      files.length >= 23 && r.asked.length >= 23 && !bad.length && Object.values(j).every(Boolean), { bad: bad.slice(0, 6), asked: r.asked.length, files: files.length, judge: j });
    await p0.close().catch(() => {});
    beat("picker voice: before a touch");
  }

  const { page, errors } = await newPage(1024, 768);
  const unlock = () => page.evaluate(async () => { const L = window.__lp; try { await L.audio.unlock(); } catch (e) {} for (let i = 0; i < 40 && L.audio.ctxState() !== "running"; i++) await new Promise(r => setTimeout(r, 50)); return L.audio.ctxState(); });
  const audio = await unlock();
  const rig = () => page.evaluate(() => {
    const L = window.__lp;
    // a real tap on a card: down and up at its middle
    const tap = (c) => { const b = c.getBoundingClientRect(), o = { bubbles: true, cancelable: true, pointerId: 31, pointerType: "touch", clientX: b.left + b.width / 2, clientY: b.top + b.height / 2 };
      c.dispatchEvent(new PointerEvent("pointerdown", o)); c.dispatchEvent(new PointerEvent("pointerup", o)); };
    const q = (s) => document.querySelector(s);
    window.__vpH = {
      tap, q,
      has: () => typeof vo !== "undefined" && typeof VO_PICK !== "undefined" && typeof voCard === "function",
      cur: () => (vo.cur ? { id: vo.cur.id, kind: vo.cur.kind, file: vo.cur.file } : null),
      // parked in a plane at New York, the picker up (the menu button)
      menu() { L.api.setVehicle("prop"); L.api.spawnAt(0, 0); for (let i = 0; i < 3; i++) L.update(1 / 60);
        if (vo.cur) voCut("test"); vo.pickWant = null; voDuckSet();
        el.menuBtn.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true, pointerId: 32 })); L.update(1 / 60); },
      ent: (n0) => vo.log.filter(e => e.n >= n0).map(e => ({ n: e.n, id: e.id, kind: e.kind, file: e.file, t0: e.t0, t1: e.t1, cut: e.cut, why: e.why, at: e.at, stop: e.stop })),
      // frames until the voice is quiet (at most `s` s); the duck read while it speaks
      drain(s) { let f = 0, duckBad = 0, spoke = 0; while (vo.cur && f++ < 60 * (s || 4)) { L.update(1 / 60); if (vo.cur) { spoke++; if (Math.abs(engBus.vduck - TUNE.voice.duck) > 1e-9) duckBad++; } } return { frames: f, spoke, duckBad, quiet: !vo.cur }; },
      // (v256) n frames, counting those with anything said; the drops since d0
      quietFor(n) { let spoke = 0; for (let i = 0; i < n; i++) { L.update(1 / 60); if (vo.cur) spoke++; } return spoke; },
      drops: (d0) => vo.drops.slice(d0).map(x => x.id + ":" + x.why),
      ids: (n0) => vo.log.filter(e => e.n >= n0).map(e => e.id + (e.cut !== null && e.cut !== undefined ? "(cut:" + e.why + ")" : "")),
    };
  });
  await rig();
  // (the game's frames run on: the first one after his first touch starts the picker lines' decode)
  const has = await page.evaluate(() => { window.__lp.update(1 / 60); return window.__vpH.has(); });
  await page.waitForFunction(() => typeof VO_PICK_FILES !== "undefined" && vo.pickBufs && VO_PICK_FILES.every(f => !!vo.pickBufs[f]), null, { timeout: 30000, polling: 100 }).catch(() => {});
  // ---- VP2 ----
  {
    const r = await page.evaluate(() => {
      if (!window.__vpH.has()) return { none: true };
      return VO_PICK_FILES.map(f => { const b = vo.pickBufs[f]; if (!b) return { f, none: true };
        let peak = 0; for (let c = 0; c < b.numberOfChannels; c++) { const d = b.getChannelData(c); for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i])); }
        return { f, len: +b.duration.toFixed(2), peak: +peak.toFixed(2) }; });
    });
    const bad = r.none ? ["none"] : r.filter(x => x.none || x.len < 0.4 || x.len > 1.8 || x.peak < 0.1);
    check("voice VP2 (v255): the picker's lines as decoded -- every one 0.4-1.8 s long and none silent (its peak at least 0.1)", !r.none && r.length >= 23 && !bad.length, { bad, lines: r.none ? null : r.map(x => `${x.f.split("/")[1]} ${x.len}s ${x.peak}`).join(", ") });
  }
  // ---- VP3 / VP4: taps, one after another ----
  {
    const r = await page.evaluate(() => {
      const H = window.__vpH, L = window.__lp, out = {};
      if (!H.has()) return { none: true };
      // the helicopter (three places), a frame or two on the place screen, then California
      H.menu(); let n0 = vo.seq;
      H.tap(H.q('.vehCard[data-v="helicopter"]'));
      out.veh = { cur: H.cur(), place: !el.screenDir.classList.contains("hiddenS"), key: state.vehicleKey };
      L.update(1 / 60); L.update(1 / 60);
      out.behind = { cur: H.cur(), menu: L.menuOpen() };
      H.tap(H.q('#screenDir .dirCard[data-place="ca"]'));
      const now = audioCtx.currentTime;
      out.place = { cur: H.cur(), menu: L.menuOpen(), key: state.vehicleKey, origin: state.originIdx };
      out.drain = H.drain(4);
      out.heli = H.ent(n0); out.now = now;
      // the rocket: its card, New York, the Moon -- no frame between
      H.menu(); n0 = vo.seq;
      H.tap(H.q('.vehCard[data-v="rocket"]')); H.tap(H.q('#screenDir .dirCard[data-place="ny"]'));
      out.destUp = !el.screenDest.classList.contains("hiddenS");
      H.tap(H.q('.destCard[data-dest="moon"]'));
      out.rocket = { cur: H.cur(), menu: L.menuOpen(), dest: state.dest, now: audioCtx.currentTime };
      out.rdrain = H.drain(4);
      out.rock = H.ent(n0);
      // a one-place vehicle: the monster truck says its name and starts, no place line
      H.menu(); n0 = vo.seq;
      H.tap(H.q('.vehCard[data-v="monster"]'));
      out.monster = { cur: H.cur(), menu: L.menuOpen(), key: state.vehicleKey };
      H.drain(4); out.mons = H.ent(n0);
      // the globe's city card (a plane parked at New York): London
      L.api.setVehicle("prop"); L.api.spawnAt(0, 0); for (let i = 0; i < 3; i++) L.update(1 / 60);
      if (typeof ldGlobeOpen === "function") ldGlobeOpen();
      out.globeUp = !!el.screenGlobe && !el.screenGlobe.classList.contains("hiddenS");
      if (!out.globeUp && el.screenGlobe) el.screenGlobe.classList.remove("hiddenS");
      n0 = vo.seq;
      H.tap(H.q('#screenGlobe .cityCard[data-city="ldn"]'));
      out.globe = { cur: H.cur(), origin: state.originIdx };
      H.drain(4); out.glob = H.ent(n0);
      out.fade = TUNE.voice.cutFade;
      return out;
    });
    if (r.none) { check("voice VP3 (v255): a tap says its card's line that frame", false, "no picker voice"); check("voice VP4 (v255): the newest tap wins", false, "no picker voice"); }
    else {
      const id = (e) => e && e.id;
      const b3 = [];
      if (!r.veh.cur || r.veh.cur.id !== "pick:helicopter" || r.veh.cur.file !== "picker/helicopter" || !r.veh.place) b3.push(`helicopter: ${JSON.stringify(r.veh)}`);
      if (id(r.behind.cur) !== "pick:helicopter" || !r.behind.menu) b3.push(`behind the place screen: ${JSON.stringify(r.behind)}`);
      if (id(r.place.cur) !== "pick:ca" || r.place.menu || r.place.key !== "helicopter" || r.place.origin !== 1) b3.push(`California: ${JSON.stringify(r.place)}`);
      const ca = r.heli.find(e => e.id === "pick:ca");
      if (!ca || ca.cut !== null || !r.drain.quiet || r.drain.spoke < 30 || r.drain.duckBad) b3.push(`California whole, ducked: ${JSON.stringify({ ca, drain: r.drain })}`);
      if (id(r.rocket.cur) !== "pick:moon" || !r.destUp || r.rocket.menu || r.rocket.dest !== "moon") b3.push(`the Moon: ${JSON.stringify({ rocket: r.rocket, destUp: r.destUp })}`);
      if (r.mons.map(e => e.id).join() !== "pick:monster" || r.monster.menu || r.monster.key !== "monster" || r.mons[0].cut !== null) b3.push(`the monster truck: ${JSON.stringify({ m: r.monster, said: r.mons.map(e => e.id) })}`);
      if (id(r.globe.cur) !== "pick:ldn" || r.glob.length !== 1 || r.glob[0].cut !== null) b3.push(`the globe's London: ${JSON.stringify({ g: r.globe, up: r.globeUp, said: r.glob.map(e => e.id) })}`);
      check("voice VP3 (v255): a tap says its card's line that very frame -- the helicopter's card (\"Helicopter!\", on behind the place screen), California's (in the game at once, whole, the engine ducked under it), the rocket's card, New York's and the Moon's, a one-place vehicle's (the monster truck: its name only, starting at once), the globe's London",
        !b3.length, { bad: b3, heli: r.heli.map(e => e.id + (e.cut !== null ? "/cut:" + e.why : "")), rock: r.rock.map(e => e.id + (e.cut !== null ? "/cut:" + e.why : "")) });
      // the newest wins: each earlier line cut by the next tap (why "pick"), its audio stopped within cutFade and never
      // under the next; one line at a time; nothing said after the last one but nothing
      const b4 = [];
      for (const [tag, log, want] of [["helicopter", r.heli, ["pick:helicopter", "pick:ca"]], ["rocket", r.rock, ["pick:rocket", "pick:ny", "pick:moon"]]]) {
        if (log.map(e => e.id).join() !== want.join()) { b4.push(`${tag}: said ${log.map(e => e.id)}`); continue; }
        log.slice(0, -1).forEach((e, i) => {
          if (e.cut === null || e.why !== "pick") b4.push(`${tag}: ${e.id} not cut by the next tap (${e.why})`);
          // (the cut line stops at most cutFade after the tap -- or, still waiting on the audio clock, at its own start -- and
          // the next starts the moment it stops: never under it, never queued behind a whole line)
          if (e.stop > log[i + 1].at + 1e-3 || log[i + 1].at > e.stop + 1e-3) b4.push(`${tag}: ${e.id} stops ${e.stop.toFixed(3)}, the next at ${log[i + 1].at.toFixed(3)}`);
          if (e.stop > e.at + (e.t1 - e.t0) - 0.05 && e.at + 0.05 < log[i + 1].at) b4.push(`${tag}: ${e.id} ran whole (to ${e.stop.toFixed(3)}), not cut`);
        });
        const ov = judgeOverlap(log); if (ov.length) b4.push(`${tag}: ${ov.join("; ")}`);
        if (log[log.length - 1].cut !== null) b4.push(`${tag}: the newest cut (${log[log.length - 1].why})`);
      }
      check("voice VP4 (v255): the newest tap wins, nothing piles up -- the helicopter then California a few frames apart, and the rocket, New York and the Moon with no frame between: each earlier line cut by the next tap, its audio stopped within cutFade and never under the next one's, only the newest speaking, and it runs whole",
        !b4.length, { bad: b4, heli: r.heli, rock: r.rock });
    }
  }
  // ---- VP5: never a delay -- the same taps with the voice off, the same frame, state and draws ----
  {
    const r = await page.evaluate(() => {
      const H = window.__vpH, L = window.__lp; if (!H.has()) return { none: true };
      const run = (off) => {
        H.menu(); vo.off = off;
        const real = Math.random; let seed = 12345, draws = 0;
        Math.random = () => { draws++; seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
        const f0 = frameCount, speaking0 = vo.seq;
        try { H.tap(H.q('.vehCard[data-v="car"]')); H.tap(H.q('#screenDir .dirCard[data-place="ca"]')); } finally { Math.random = real; }
        const s = state, out = { frames: frameCount - f0, draws, key: s.vehicleKey, origin: s.originIdx, x: +s.x.toFixed(3), y: +s.y.toFixed(3), z: +s.z.toFixed(3), heading: +s.heading.toFixed(4), phase: s.phase, speed: s.speed, menu: L.menuOpen(), said: vo.seq - speaking0 };
        vo.off = false;
        return out;
      };
      run(true);   // (a first start, so both judged runs find the world built alike)
      return { off: run(true), on: run(false), off2: run(true) };
    });
    const K = ["frames", "draws", "key", "origin", "x", "y", "z", "heading", "phase", "speed", "menu"];
    const same = !r.none && K.every(k => r.off[k] === r.on[k] && r.off2[k] === r.on[k]);
    check("voice VP5 (v255): the voice never delays the start -- the car's card and California's tapped with the voice off, on, and off again: the start made at the tap itself (no frame between), the same vehicle, place, position, heading, phase and speed, the screens down, the same draws of the random stream; with the voice on, the lines said, off, none",
      same && r.on.frames === 0 && r.on.said === 2 && r.off.said === 0 && !r.on.menu && r.on.key === "car", r);
  }
  // ---- VP6: the shuttle's card, then a mission's: its name cuts the shuttle's line ----
  {
    const r0 = await page.evaluate(() => { const H = window.__vpH; if (!H.has()) return { none: true }; H.menu(); window.__vpN = vo.seq; H.tap(H.q('.vehCard[data-v="shuttle"]')); return { cur: H.cur(), mission: !el.screenMission.classList.contains("hiddenS") }; });
    await page.waitForFunction(() => typeof VO_NAME_FILES !== "undefined" && VO_NAME_FILES.every(f => !!vo.bufs[f]), null, { timeout: 15000, polling: 50 }).catch(() => {});
    const r = r0.none ? r0 : await page.evaluate(() => {
      const H = window.__vpH, L = window.__lp;
      for (let i = 0; i < TUNE.shuttle.mission.picker.freshFrames + 1; i++) L.update(1 / 60);
      const mid = H.cur();
      H.q('#screenMission .missionCard[data-m="dock"]').dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true, pointerId: 33 }));
      const at = H.cur(); const d = H.drain(6);
      return { mid, at, d, log: H.ent(window.__vpN) };
    });
    const sh0 = r.log && r.log[0], nm = r.log && r.log[1];
    check("voice VP6 (v255): the shuttle's card says \"Space shuttle!\" and the mission screen comes up; on behind it; a mission's card cuts it with the mission's name (v247's), which runs whole",
      !r.none && r0.cur && r0.cur.id === "pick:shuttle" && r0.mission && r.mid && r.mid.id === "pick:shuttle" && r.at && r.at.id === "name:dock" &&
        sh0 && sh0.id === "pick:shuttle" && sh0.why === "name" && nm && nm.id === "name:dock" && nm.cut === null, { r0, r });
  }
  // ---- (v256) VP7 / VP9 / VP10 / VP12 / VP13: the same page loaded again, its decoder holding some lines back ----
  {
    const HOLD = { hold: ["helicopter", "yacht", "ca", "rocket", "ny"], failOnce: ["mars"], failAlways: ["moon"], sums: {}, rate: 32000 };
    for (const n of [].concat(HOLD.hold, HOLD.failOnce, HOLD.failAlways)) HOLD.sums[fnv(fs.readFileSync(path.join(ROOT, "cockpit/audio/voice/picker", n + ".mp3")))] = n;
    await page.addInitScript(holdScript, HOLD);
    await page.reload({ timeout: 120000 });
    await page.waitForFunction(() => !!window.__lp, null, { timeout: 60000 });
    await page.waitForFunction(() => !window.__lp.artReady || window.__lp.artReady(), null, { timeout: 60000 });
    await page.evaluate(() => window.__lp.api.skipScreens());
    // before any touch: everything not held is decoded (the one that failed once among them)
    // (v269: the tower's lines too, decoded by the same load-time decoder: all of them done before the touch, so the
    // count of decodes after it is exact)
    await page.waitForFunction(() => typeof VO_PICK_FILES !== "undefined" && VO_PICK_FILES.filter(f => !/\/(helicopter|yacht|ca|rocket|ny|moon)$/.test(f)).every(f => !!vo.pickBufs[f]) &&
      (typeof VO_TOWER_FILES === "undefined" || VO_TOWER_FILES.every(f => !!vo.pickBufs[f])), null, { timeout: 8000, polling: 100 }).catch(() => {});
    await page.evaluate(() => { window.__vpPk = () => Object.keys(vo.pickBufs).filter(f => f.startsWith(VO_PICK_DIR)).map(f => vo.pickBufs[f]); });
    const pre = await page.evaluate(() => ({ tower: typeof VO_TOWER_FILES === "undefined" ? 0 : VO_TOWER_FILES.length, mars: !!vo.pickBufs["picker/mars"], moon: !!vo.pickBufs["picker/moon"], calls: Object.assign({}, window.__vpHold.calls), ctx: audioCtx === null ? null : audioCtx.state, failed: vo.failed,
      rates: [...new Set(window.__vpPk().map(b => b.sampleRate))], n: window.__vpPk().length, all: window.__vpHold.all, offline: window.__vpHold.offline || 0 }));
    const audio2 = await unlock();
    await rig();
    await page.evaluate(() => { window.__lp.update(1 / 60); });
    await page.waitForFunction(() => VO_PICK_FILES.filter(f => !/\/(helicopter|yacht|ca|rocket|ny|moon)$/.test(f)).every(f => !!vo.pickBufs[f]) &&
      ["helicopter", "yacht", "ca", "rocket", "ny"].every(n => (window.__vpHold.held[n] || []).length > 0), null, { timeout: 30000, polling: 100 }).catch(() => {});
    // ---- VP14: the load-time decoder ran at 32 kHz here; the game's audio at its own rate ----
    {
      // (v269) the tower's lines are decoded once more too; holdScript counts only files under 20000 bytes
      const towerSmall = ((T && T.towerFiles) || []).filter(f => fs.statSync(path.join(ROOT, "cockpit/audio/voice", f + ".mp3")).size < 20000).length;
      await page.waitForFunction(() => Object.values(vo.pickBufs).every(b => b.sampleRate === audioCtx.sampleRate), null, { timeout: 8000, polling: 100 }).catch(() => {});
      const r = await page.evaluate(() => { for (let i = 0; i < 5; i++) window.__lp.update(1 / 60);
        const pk = window.__vpPk();
        return { live: audioCtx.sampleRate, rates: [...new Set(pk.map(b => b.sampleRate))], n: pk.length, all: window.__vpHold.all,
                 lens: pk.map(b => +b.duration.toFixed(2)).filter(d => d < 0.4 || d > 1.8).length }; });
      check("voice VP14 (v256): where the game's audio runs at another rate than the load-time decode, each line is decoded once more in the game's own context, once -- a page whose load-time decoder runs at 32 kHz: before a touch its 18 free lines are decoded at 32 kHz (playable as they are); once the audio runs each is decoded again at the audio's own rate, once each and no more over the next frames, every line still 0.4-1.8 s long",
        pre.offline === 1 && pre.n === 18 && pre.rates.join() === "32000" && r.live !== 32000 && r.n === 18 && r.rates.join() === String(r.live) && r.lens === 0 && r.all - pre.all === 18 + towerSmall, { pre: { n: pre.n, rates: pre.rates, all: pre.all, offline: pre.offline, tower: pre.tower }, r });   // (v269: + the tower's lines, each decoded once more too)
    }
    // ---- VP7: tapped at t = 0, ready 3 s later, the picker still up ----
    {
      const r = await page.evaluate(() => {
        const H = window.__vpH, L = window.__lp, HO = window.__vpHold, out = {};
        H.menu(); const n0 = vo.seq, d0 = vo.drops.length;
        H.tap(H.q('.vehCard[data-v="helicopter"]'));
        out.at = { cur: H.cur(), place: !el.screenDir.classList.contains("hiddenS"), key: state.vehicleKey, ready: !!vo.pickBufs["picker/helicopter"] };
        out.spoke = H.quietFor(180); out.menu = L.menuOpen();
        out.rel = HO.release("helicopter"); out.ready = !!vo.pickBufs["picker/helicopter"];
        L.update(1 / 60); out.said = H.cur(); out.menuAt = L.menuOpen();
        out.drain = H.drain(4); out.log = H.ids(n0); out.drops = H.drops(d0);
        return out;
      });
      check("voice VP7 (v256): a name not ready at his tap is said the frame it is, however long, while he is still on the picker -- the helicopter's line held undecoded, its card tapped: the place screen comes up at once with nothing said; 3 s on (180 frames, silent, the picker still up) the line is ready and is said that very frame, whole, once",
        r.at.cur === null && r.at.place && r.at.key === "helicopter" && !r.at.ready && r.spoke === 0 && r.menu && r.rel >= 1 && r.ready &&
          !!r.said && r.said.id === "pick:helicopter" && r.menuAt && r.drain.quiet && r.log.join() === "pick:helicopter", r);
    }
    // ---- VP9: the same, but he has left the picker ----
    {
      const r = await page.evaluate(async () => {
        const H = window.__vpH, L = window.__lp, HO = window.__vpHold, out = {};
        const running = async () => { for (let i = 0; i < 80 && audioCtx.state !== "running"; i++) await new Promise(r => setTimeout(r, 25)); return audioCtx.state; };
        // a one-place vehicle: the yacht starts at her tap; her line ready half a second on
        H.menu(); let n0 = vo.seq, d0 = vo.drops.length;
        H.tap(H.q('.vehCard[data-v="yacht"]'));
        out.yacht = { cur: H.cur(), key: state.vehicleKey, menu: L.menuOpen(), ready: !!vo.pickBufs["picker/yacht"] };
        out.yacht.before = H.quietFor(30); out.yacht.rel = HO.release("yacht"); out.yacht.readyNow = !!vo.pickBufs["picker/yacht"];
        out.yacht.after = H.quietFor(240); out.yacht.log = H.ids(n0); out.yacht.drops = H.drops(d0);
        // a place card: the plane's name said, California's held; the game starts at its tap
        H.menu(); n0 = vo.seq; d0 = vo.drops.length;
        H.tap(H.q('.vehCard[data-v="prop"]')); out.ca = { veh: H.cur() };
        L.update(1 / 60);
        H.tap(H.q('#screenDir .dirCard[data-place="ca"]'));
        out.ca.cur = H.cur(); out.ca.menu = L.menuOpen(); out.ca.origin = state.originIdx;
        out.ca.before = H.quietFor(180); out.ca.rel = HO.release("ca"); out.ca.readyNow = !!vo.pickBufs["picker/ca"];
        out.ca.after = H.quietFor(240); out.ca.log = H.ids(n0); out.ca.drops = H.drops(d0);
        // a decoded name waiting only for the audio (not yet running at the tap), the game started, the page hidden and
        // shown again (the clock stands still while it is hidden): never said after
        H.menu(); await audioCtx.suspend(); n0 = vo.seq; d0 = vo.drops.length;
        H.tap(H.q('.vehCard[data-v="monster"]'));
        out.hid = { cur: H.cur(), key: state.vehicleKey, menu: L.menuOpen(), ctx: audioCtx.state, ready: !!vo.pickBufs["picker/monster"] };
        L.update(1 / 60); L.update(1 / 60);
        Object.defineProperty(document, "hidden", { configurable: true, get: () => true });
        document.dispatchEvent(new Event("visibilitychange"));
        delete document.hidden;
        document.dispatchEvent(new Event("visibilitychange"));
        out.hid.shown = !document.hidden; out.hid.ctxBack = await running();
        out.hid.after = H.quietFor(90); out.hid.log = H.ids(n0); out.hid.drops = H.drops(d0);
        return out;
      });
      check("voice VP9 (v256): a name that was not ready is never said once he has left the picker -- the yacht (one place: the game starts at her tap) with her line ready half a second on; California's card (the plane's name said, then cut by the tap, the game started) with its line ready 3 s on; and the monster truck's, decoded but the audio not yet running at the tap, then the page hidden and shown: in each the start is at the tap and nothing at all is said after, for seconds",
        r.yacht.cur === null && r.yacht.key === "yacht" && !r.yacht.menu && !r.yacht.ready && r.yacht.before === 0 && r.yacht.rel >= 1 && r.yacht.readyNow && r.yacht.after === 0 && r.yacht.log.length === 0 &&
          !!r.ca.veh && r.ca.veh.id === "pick:prop" && r.ca.cur === null && !r.ca.menu && r.ca.before === 0 && r.ca.rel >= 1 && r.ca.readyNow && r.ca.after === 0 && r.ca.log.join() === "pick:prop(cut:pick)" &&
          r.hid.cur === null && r.hid.key === "monster" && !r.hid.menu && r.hid.ctx !== "running" && r.hid.ready && r.hid.shown && r.hid.ctxBack === "running" && r.hid.after === 0 && r.hid.log.length === 0, r);
    }
    // ---- VP10: two taps while neither is ready ----
    {
      const r = await page.evaluate(() => {
        const H = window.__vpH, L = window.__lp, HO = window.__vpHold, out = {};
        H.menu(); const n0 = vo.seq, d0 = vo.drops.length;
        H.tap(H.q('.vehCard[data-v="rocket"]')); out.a = { cur: H.cur(), place: !el.screenDir.classList.contains("hiddenS") };
        L.update(1 / 60);
        H.tap(H.q('#screenDir .dirCard[data-place="ny"]')); out.b = { cur: H.cur(), dest: !el.screenDest.classList.contains("hiddenS"), menu: L.menuOpen() };
        out.spoke = H.quietFor(180); out.menu = L.menuOpen();
        out.rel = [HO.release("rocket"), HO.release("ny")]; out.ready = !!vo.pickBufs["picker/rocket"] && !!vo.pickBufs["picker/ny"];
        L.update(1 / 60); out.said = H.cur();
        out.drain = H.drain(4); out.more = H.quietFor(120); out.log = H.ids(n0); out.drops = H.drops(d0);
        L.api.skipScreens();   // (the destination screen put away: the next check starts from the game)
        return out;
      });
      check("voice VP10 (v256): two taps while neither name is ready, and only the newest is said -- the rocket's card, then New York's (the destination screen up: still the picker), both lines held; 3 s on both are ready the same frame: New York's is said, whole, once, and the rocket's never",
        r.a.cur === null && r.a.place && r.b.cur === null && r.b.dest && r.b.menu && r.spoke === 0 && r.menu && r.rel[0] >= 1 && r.rel[1] >= 1 && r.ready &&
          !!r.said && r.said.id === "pick:ny" && r.drain.quiet && r.more === 0 && r.log.join() === "pick:ny" && r.drops.includes("pick:rocket:newer"), r);
    }
    // ---- VP12: his first touch -- decoded, waiting only for the audio's permission ----
    {
      const r = await page.evaluate(async () => {
        const H = window.__vpH, L = window.__lp, out = {};
        const running = async () => { for (let i = 0; i < 80 && audioCtx.state !== "running"; i++) await new Promise(r => setTimeout(r, 25)); return audioCtx.state; };
        const late = TUNE.voice.pickUnlock || TUNE.voice.pickLate;
        H.menu(); await audioCtx.suspend(); let n0 = vo.seq, d0 = vo.drops.length;
        H.tap(H.q('.vehCard[data-v="monster"]'));
        out.at = { cur: H.cur(), key: state.vehicleKey, menu: L.menuOpen(), ctx: audioCtx.state };
        L.update(1 / 60); L.update(1 / 60); out.mid = H.cur();
        out.ctx = await running(); L.update(1 / 60); out.said = H.cur();
        out.drain = H.drain(4); out.log = H.ids(n0);
        // the audio not running for longer than pickUnlock: the name is not said late, over the game
        H.menu(); await audioCtx.suspend(); n0 = vo.seq; d0 = vo.drops.length;
        H.tap(H.q('.vehCard[data-v="sled"]'));
        out.late = { cur: H.cur(), key: state.vehicleKey, menu: L.menuOpen(), ctx: audioCtx.state };
        out.late.before = H.quietFor(Math.ceil((late + 0.3) * 60));
        out.late.ctxBack = await running(); out.late.after = H.quietFor(90); out.late.log = H.ids(n0); out.late.drops = H.drops(d0);
        return out;
      });
      check("voice VP12 (v256): on his first touch the only thing a name waits for is the audio's permission -- the monster truck's card tapped with its line decoded and the audio not yet running: the truck starts at the tap, and its name is said the frame the audio runs, over the start, whole; the audio still not running pickUnlock later (the rocket sled's): its name is dropped, never said late over the game",
        r.at.cur === null && r.at.key === "monster" && !r.at.menu && r.at.ctx !== "running" && r.mid === null && r.ctx === "running" && !!r.said && r.said.id === "pick:monster" && r.drain.quiet && r.log.join() === "pick:monster" &&
          r.late.cur === null && r.late.key === "sled" && !r.late.menu && r.late.ctx !== "running" && r.late.before === 0 && r.late.ctxBack === "running" && r.late.after === 0 && r.late.log.length === 0 && r.late.drops.includes("pick:sled:late"), r);
    }
    // ---- VP13: a decode that fails ----
    {
      const r = await page.evaluate(() => {
        const H = window.__vpH, L = window.__lp, HO = window.__vpHold, out = {};
        for (let i = 0; i < 30; i++) L.update(1 / 60);
        out.mars = !!vo.pickBufs["picker/mars"]; out.moon = !!vo.pickBufs["picker/moon"]; out.calls = Object.assign({}, HO.calls); out.fails = Object.assign({}, HO.failed); out.failed = vo.failed;
        // the Moon's line never decodes: its card starts the flight all the same, with nothing said and nothing waiting
        H.menu(); const n0 = vo.seq, d0 = vo.drops.length;
        H.tap(H.q('.vehCard[data-v="rocket"]')); L.update(1 / 60);
        H.tap(H.q('#screenDir .dirCard[data-place="ny"]')); out.ny = H.cur(); L.update(1 / 60);
        H.tap(H.q('.destCard[data-dest="moon"]'));
        out.at = { cur: H.cur(), menu: L.menuOpen(), dest: state.dest };
        out.after = H.quietFor(180); out.log = H.ids(n0); out.drops = H.drops(d0); out.callsEnd = HO.calls.moon;
        return out;
      });
      check("voice VP13 (v256): a line whose decode fails is tried once more, and one that never decodes is left alone -- Mars's (failing the first time) is decoded before any touch on its second try; the Moon's (failing every time) is tried twice and never again, and its card still starts the flight at the tap with nothing said and nothing waiting",
        pre.ctx === null && pre.mars && !pre.moon && pre.calls.mars >= 2 && pre.calls.moon === 2 && r.mars && !r.moon && r.fails.mars === 1 && r.calls.moon === 2 && r.callsEnd === 2 &&
          !!r.ny && r.ny.id === "pick:ny" && r.at.cur === null && !r.at.menu && r.at.dest === "moon" && r.after === 0 && r.log.join() === "pick:rocket(cut:pick),pick:ny(cut:pick)" && r.drops.includes("pick:moon:left"), { pre, r });
    }
    check("voice VP (v256): the audio running again on the page loaded twice", audio2 === "running", { audio2 });
  }
  check("voice VP (v255): the audio running for the picker's voice, and no page errors", has && audio === "running" && errors.length === 0, { has, audio, errors: errors.slice(0, 5) });
  await page.close().catch(() => {});
  beat("picker voice");
}

// ---- (v269) THE PLANES' TOWER (Matilda; VOICE.md "The planes' tower") -----------------------------------------------
//   VT1 the files: every tower line the table names is on disk under cockpit/audio/voice/tower/, in sw.js ASSETS, in
//       VOICE.md's `### act tower`, and decoded as the page loads (before any touch), each 0.8-3.2 s and not silent
//   VT2 a whole flight in the little plane: New York, the take-off roll, a minute's cruise, into California's range, the
//       approach, the touchdown -- each of the four said exactly once (the take-off as the roll starts, the hello as he
//       comes into range, "lined up" as the approach latches, the cheer on the touchdown), the hello California's;
//       NOTHING in the 60 s of cruise; nothing for the rollout, the arrival show and the next take-off's parking
//   VT3 never two at once: no line starts before the last ended or was cut (both clocks), over every scenario here;
//       Brian's picker line speaking, the take-off's waits for it and starts after it; the tower's newest cuts its last
//   VT4 a bang: a tower line speaking is cut the frame he is in pieces, nothing is said in pieces, nor for 6 s after
//   VT5 dad mode: every one of the four events made to happen inside it, and nothing said
async function voiceTowerChecks({ newPage, check }) {
  const T = readTable();
  // ---- VT1 (node side) ----
  {
    const sw = fs.readFileSync(path.join(ROOT, "cockpit/sw.js"), "utf8"), md = readScript("tower");
    const files = (T && T.towerFiles) || [], bad = [];
    for (const f of files) {
      const p = path.join(ROOT, "cockpit/audio/voice", f + ".mp3");
      if (!fs.existsSync(p) || fs.statSync(p).size < 4000) bad.push(f + ": not on disk");
      if (!sw.includes(`"./audio/voice/${f}.mp3"`)) bad.push(f + ": not in ASSETS");
    }
    const ids = files.map(f => f.split("/")[1]).sort(), got = Object.keys(md || {}).sort();
    if (JSON.stringify(ids) !== JSON.stringify(got)) bad.push(`VOICE.md ${got} vs the table ${ids}`);
    for (const [id, words] of Object.entries(md || {})) { const n = words.split(/\s+/).length; if (n < 2 || n > 6) bad.push(`${id}: ${n} words`); }
    check(`voice VT1 (v269): the planes' tower lines (${files.length}: take-off, lined up, touchdown, a hello for each of New York, California and London) are on disk under cockpit/audio/voice/tower/, in sw.js ASSETS, word for word VOICE.md's \`### act tower\`, 2-6 words each`,
      files.length === 15 && !bad.length, { bad, n: files.length });
  }
  const { page, errors } = await newPage(1024, 768);
  const audio = await page.evaluate(async () => { const L = window.__lp; L.noRender = true; try { await L.audio.unlock(); } catch (e) {} for (let i = 0; i < 40 && L.audio.ctxState() !== "running"; i++) await new Promise(r => setTimeout(r, 50)); return L.audio.ctxState(); });
  await page.evaluate(() => window.__lp.update(1 / 60));
  await page.waitForFunction(() => typeof VO_TOWER_FILES !== "undefined" && VO_TOWER_FILES.every(f => !!vo.pickBufs[f]), null, { timeout: 30000, polling: 100 }).catch(() => {});
  {
    const r = await page.evaluate(() => {
      if (typeof VO_TOWER_FILES === "undefined") return { none: true };
      return VO_TOWER_FILES.map(f => { const b = vo.pickBufs[f]; if (!b) return { f, none: true };
        let peak = 0; for (let c = 0; c < b.numberOfChannels; c++) { const d = b.getChannelData(c); for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i])); }
        return { f, len: +b.duration.toFixed(2), peak: +peak.toFixed(2) }; });
    });
    const bad = r.none ? ["none"] : r.filter(x => x.none || x.len < 0.8 || x.len > 3.2 || x.peak < 0.1);
    check("voice VT1b (v269): the tower's lines are fetched and decoded as the page loads, with the picker's -- each 0.8-3.2 s, none silent",
      !r.none && r.length === 15 && !bad.length, { bad, lines: r.none ? null : r.map(x => `${x.f.split("/")[1]} ${x.len}s`).join(", ") });
  }
  await page.evaluate(() => {
    const L = window.__lp, st = L.state;
    const tw = (n0) => vo.log.filter(e => e.n >= n0 && e.kind === "tower");
    window.__vtH = {
      tw,
      ent: (n0) => vo.log.filter(e => e.n >= n0).map(e => ({ n: e.n, id: e.id, kind: e.kind, t0: e.t0, t1: e.t1, cut: e.cut, why: e.why, at: e.at, stop: e.stop })),
      ids: (n0) => tw(n0).map(e => e.id + (e.cut !== null && e.cut !== undefined ? "(cut:" + e.why + ")" : "")),
      // n frames; what started, by the frame's state
      run(n, each) { for (let i = 0; i < n; i++) { L.update(1 / 60); if (each) each(i); } },
      // airborne, level, high, at (x, z) on heading h (rad), the way teleportAirborne puts him
      air(z, h, agl) {
        st.x = 0; st.z = z; st.heading = h; st.y = Math.max(L.terrainEff ? L.terrainEff(0, z) : 0, TUNE.waterLevel) + (agl || 600);
        st.pitch = 0; st.bank = 0; st.speed = st.vp.cruiseSpeed; st.airVy = null; st.phase = "AIRBORNE";
        st.liftoffTimer = 0; st.climbAwayTimer = 0; st.maxAglSinceLiftoff = 1e9; st.approachLatch = false; st.engaged = false; st.celebrated = false;
      },
    };
  });
  // ---- VT2: the whole flight ----
  const flight = await page.evaluate(() => {
    const L = window.__lp, st = L.state, H = window.__vtH, out = { stages: {} };
    if (typeof voTowerFrame !== "function") return { none: true };
    if (L.menuOpen()) L.api.skipScreens();
    L.api.setVehicle("prop"); L.api.spawnAt(0, 0);
    H.run(10);
    const n0 = vo.seq; out.n0 = n0;
    out.stages.parked = H.ids(n0);
    // the take-off roll: his finger down on the runway
    L.api.setThrottle(true);
    let rollAt = -1, tkAt = -1;
    H.run(60 * 40, (i) => { if (rollAt < 0 && st.phase === "ROLL") rollAt = i; if (tkAt < 0 && vo.cur && vo.cur.kind === "tower") tkAt = i;
      if (st.canRotate && st.phase === "ROLL") L.api.setStick(0, 0.6); });
    // (it runs until airborne and well climbed: the loop above is 40 s; stop it early is not needed)
    out.rollAt = rollAt; out.tkAt = tkAt; out.airborne = st.phase; out.agl = +(st.y - Math.max(L.terrainEff(st.x, st.z), TUNE.waterLevel)).toFixed(0);
    L.api.clearStick(); L.api.setThrottle(false);
    out.stages.takeoff = H.ids(n0);
    // a minute's cruise, mid-route, high, flying south (to California), nothing touched
    H.air(1500, 0, 700);
    const n1 = vo.seq; let bang = 0;
    H.run(60 * 60, () => { if (st.exploding) bang++; });
    out.cruise = { said: H.ids(n1), bang, z: Math.round(st.z), phase: st.phase };
    // on into California's range (the hello), then the skip button's approach (lined up), then down to the touchdown
    const n2 = vo.seq, ca = AIRPORTS[1].cz; let helloAt = null;
    for (let i = 0; i < 60 * 90 && helloAt === null; i++) { L.update(1 / 60); if (vo.cur && vo.cur.kind === "tower") helloAt = Math.round(Math.hypot(st.x, st.z - ca)); }
    out.helloAt = helloAt;
    H.run(60 * 4);   // her hello said whole
    skipToLanding();
    let lineAt = null;
    for (let i = 0; i < 60 * 3 && lineAt === null; i++) { L.update(1 / 60); if (vo.cur && vo.cur.kind === "tower" && vo.cur.e.n >= vo.seq - 1 && /^landing/.test(vo.cur.id)) lineAt = { latch: st.approachLatch, engaged: st.engaged }; }
    out.lineAt = lineAt;
    L.api.setStick(0, -0.18);
    let tdAt = null, landed = false;
    for (let i = 0; i < 60 * 100 && !landed; i++) { L.update(1 / 60); if (L.flags.touchdown > 0 && st.phase === "LANDED") landed = true; }
    L.api.clearStick();
    for (let i = 0; i < 30 && tdAt === null; i++) { L.update(1 / 60); if (vo.cur && /^touchdown/.test(vo.cur.id)) tdAt = { phase: st.phase, i }; }
    out.tdAt = tdAt; out.landed = landed;
    out.stages.arrive = H.ids(n2);
    // the rollout, the arrival show and the next take-off's parking at California: nothing more
    const n3 = vo.seq;
    H.run(60 * 16);
    out.after = { said: H.ids(n3).filter(id => !/^touchdown/.test(id)), phase: st.phase, origin: st.originIdx };
    out.all = H.tw(n0).map(e => e.id);
    out.drops = vo.drops.filter(d => /^tower|^takeoff|^landing|^touchdown|^hello/.test(d.id)).map(d => d.id + ":" + d.why);
    out.log = H.ent(n0);
    return out;
  });
  {
    const F = flight, all = F.none ? [] : F.all, n = (re) => all.filter(id => re.test(id)).length;
    const okEach = n(/^takeoff\d$/) === 1 && n(/^hello_ca\d$/) === 1 && n(/^landing\d$/) === 1 && n(/^touchdown\d$/) === 1 && all.length === 4;
    const order = all.map(id => id.replace(/\d$/, "")).join(",") === "takeoff,hello_ca,landing,touchdown";
    check("voice VT2 (v269): a whole flight in the little plane, New York to California -- the take-off said as the roll starts, California's hello as he comes into its range, \"lined up\" as the approach latches, the touchdown cheer as the wheels land: each exactly once, in that order, and nothing else (parked, cruising, rolling out, the arrival show)",
      !F.none && okEach && order && F.rollAt >= 0 && F.tkAt >= F.rollAt && F.tkAt <= F.rollAt + 2 && F.helloAt !== null && F.helloAt <= 2500 && F.helloAt > 2300 && !!F.lineAt && F.lineAt.latch && F.landed && !!F.tdAt && F.tdAt.phase === "LANDED" && !F.after.said.length && !F.stages.parked.length,
      F.none ? { none: true } : { all, rollAt: F.rollAt, tkAt: F.tkAt, helloAt: F.helloAt, lineAt: F.lineAt, landed: F.landed, tdAt: F.tdAt, after: F.after, parked: F.stages.parked, drops: F.drops, airborne: F.airborne, agl: F.agl });
    check("voice VT2b (v269): quiet while flying -- a minute's cruise between the cities, nothing touched: not one line, and no bang",
      !F.none && F.cruise.said.length === 0 && F.cruise.bang === 0 && F.cruise.phase === "AIRBORNE", F.none ? { none: true } : F.cruise);
  }
  // ---- VT3: never two at once; Brian first; her newest cuts her last ----
  const two = await page.evaluate(() => {
    const L = window.__lp, st = L.state, H = window.__vtH, out = {};
    // at California's runway (been there), the fighter's card said by Brian, and his finger down at once
    L.api.setVehicle("fighter"); L.api.spawnAt(1, 1); H.run(5);
    if (vo.cur) voCut("test");
    const n0 = vo.seq;
    voCard("veh", "fighter");
    out.pick = vo.cur ? vo.cur.kind : null;
    L.api.setThrottle(true);
    H.run(60 * 3, () => { if (st.canRotate && st.phase === "ROLL") L.api.setStick(0, 0.6); });
    out.wait = H.ent(n0).map(e => ({ id: e.id, kind: e.kind, t0: +e.t0.toFixed(3), t1: +e.t1.toFixed(3), cut: e.cut, why: e.why }));
    // her take-off speaking, he flies into London's range (never been): the hello cuts it
    if (vo.cur) voCut("test");
    L.api.setThrottle(false); L.api.clearStick();
    L.api.spawnAt(1, 1); H.run(3); L.api.setThrottle(true); H.run(2);
    out.tk = vo.cur ? vo.cur.id : null;
    const n1 = vo.seq;
    L.api.setThrottle(false);
    H.air(AIRPORTS[2].cz - 2000, Math.PI, 600);
    H.run(60 * 8);
    out.cut = H.ent(n1 - 1).map(e => ({ id: e.id, t0: +e.t0.toFixed(3), t1: +e.t1.toFixed(3), cut: e.cut, why: e.why }));
    return out;
  });
  {
    const W = two, pk = W.wait.find(e => e.kind === "pick"), tk = W.wait.find(e => e.kind === "tower");
    // (flying straight in, London's approach latches a moment after its hello: "lined up" waits for the hello, whole)
    const cutOk = W.cut.length === 3 && /^takeoff/.test(W.cut[0].id) && W.cut[0].why === "newer" && /^hello_ldn/.test(W.cut[1].id) && W.cut[1].cut === null &&
      /^landing/.test(W.cut[2].id) && W.cut[2].t0 >= W.cut[1].t1 - 1e-6 && W.cut[2].cut === null;
    check("voice VT3 (v269): she never talks over Brian or herself -- the fighter's card speaking (Brian) as his finger goes down on the runway, her take-off waits for it and starts after it, within TUNE.voice.tower.wait; her take-off still speaking as he comes into London's range, the hello cuts it (faded) and is said whole; the approach latching under the hello, \"lined up\" waits for it and is said after",
      W.pick === "pick" && !!pk && !!tk && tk.t0 >= (pk.cut !== null && pk.cut !== undefined ? pk.cut : pk.t1) - 1e-6 && tk.t0 - pk.t0 <= 1.5 + 1e-6 && !!W.tk && cutOk, W);
  }
  // ---- VT4: a bang ----
  const bang = await page.evaluate(() => {
    const L = window.__lp, st = L.state, H = window.__vtH, out = {};
    // the skip button's approach at New York: "lined up" speaking, then he is in pieces
    L.api.setVehicle("prop"); L.api.spawnAt(1, 1); H.run(5);
    H.air(-1500, Math.PI, 500); H.run(5);
    if (vo.cur) voCut("test");
    vo.tw.apAt = -1e9;
    skipToLanding();
    H.run(10);
    out.before = vo.cur ? vo.cur.id : null;
    const n0 = vo.seq, e = vo.cur && vo.cur.e;
    st.exploding = true; st.explodeTimer = TUNE.reassembleDelay;
    L.triggerExplosion(st.x, st.y, st.z, 0.5);
    L.update(1 / 60);
    out.cutNow = { cur: vo.cur ? vo.cur.id : null, cut: !!e && e.cut !== null, why: e ? e.why : null };
    let inPieces = 0, spoke = 0, after = 0;
    H.run(60 * (TUNE.reassembleDelay + 6), () => { if (st.exploding) { inPieces++; if (vo.cur) spoke++; } else if (vo.cur) after++; });
    out.inPieces = inPieces; out.spoke = spoke; out.after = after; out.said = H.ids(n0);
    return out;
  });
  check("voice VT4 (v269): a bang says nothing -- \"lined up\" speaking as he goes to pieces is cut that frame (why: bang), nothing is said in pieces, and nothing for 6 s after he is put back",
    !!bang.before && /^landing/.test(bang.before) && !bang.cutNow.cur && bang.cutNow.cut && bang.cutNow.why === "bang" && bang.inPieces > 30 && bang.spoke === 0 && bang.after === 0 && bang.said.length === 0, bang);
  // ---- VT5: dad mode ----
  const dadR = await page.evaluate(() => {
    const L = window.__lp, st = L.state, H = window.__vtH, out = {};
    if (vo.cur) voCut("test");
    L.dadEnter();
    H.run(30);
    out.on = L.dadActive(); out.kind = L.vehKind();
    const n0 = vo.seq, seen0 = Object.assign({}, vo.tw.seen);
    vo.tw.seen = {}; vo.tw.apAt = -1e9;   // every place new again
    // every event, made to happen inside it: a roll, an approach latched, a touchdown, a new place's range
    st.phase = "TAXI"; H.run(2); st.phase = "ROLL"; H.run(2);
    st.phase = "AIRBORNE"; st.approachLatch = false; H.run(2); st.approachLatch = true; H.run(2);
    st.phase = "LANDED"; L.flags.touchdown++; H.run(2);
    st.x = 0; st.z = AIRPORTS[2].cz - 1000; st.phase = "AIRBORNE"; H.run(2);
    H.run(60 * 3);
    out.said = H.ids(n0); out.speaking = vo.cur ? vo.cur.id : null;
    vo.tw.seen = seen0;
    L.dadExit(); H.run(10);
    out.offAfter = L.dadActive();
    return out;
  });
  check("voice VT5 (v269): dad mode is silent -- inside it, a take-off roll, an approach latched, a touchdown and a new place's range each made to happen, and the tower says nothing",
    dadR.on && dadR.said.length === 0 && !dadR.speaking, dadR);
  check("voice VT5b: after dad mode's EXIT he is out of it", !dadR.offAfter, { offAfter: dadR.offAfter });
  // VT3b: the whole page's log, every line, never two at once (both clocks)
  {
    const log = await page.evaluate(() => vo.log.map(e => ({ n: e.n, id: e.id, kind: e.kind, step: e.step, t0: e.t0, t1: e.t1, cut: e.cut, at: e.at, stop: e.stop })));
    const bad = judgeOverlap(log);
    check("voice VT3b (v269): over every tower scenario on this page, never two lines at once -- each starts after the last ended or was cut, on the game clock and the audio clock",
      log.filter(e => e.kind === "tower").length >= 8 && !bad.length, { bad: bad.slice(0, 5), n: log.length });
  }
  check("voice VT (v269): the audio running, and no page errors", audio === "running" && errors.length === 0, { audio, errors: errors.slice(0, 5) });
  await page.close().catch(() => {});
}

module.exports = async function voiceChecks({ newPage, check, beat }) {
  beat = beat || (() => {});
  // (v269) VOICE_ONLY=tower (iterating, never the gate): the tower's checks alone
  if (process.env.VOICE_ONLY === "tower") return voiceTowerChecks({ newPage, check });
  const T = readTable();
  const ACTS = ["satellite", "dock", "telescope", "rescue", "jetride"];
  const NEW = ["dock", "telescope", "rescue", "jetride", "climber", "bus", "robbers", "catch", "cat", "balloon"];   // (v275: the helicopter's rescue; v285: the Starship's double catch; v293: Captain Kite's cat and balloon)
  const LATER = {}, LATER_CHEERS = ["stacked_up"];   // (recorded and not in the game, by act: { act: /names/ }; the last step celebrates: no cheer)
  // ---- VO1. the files --------------------------------------------------------------------------------------------
  {
    const sw = fs.readFileSync(path.join(ROOT, "cockpit/sw.js"), "utf8"), html = fs.readFileSync(path.join(ROOT, "cockpit/index.html"), "utf8");
    const want = T ? [...new Set([].concat(...Object.values(T.files), T.cheers, T.names, T.pickFiles, T.towerFiles, T.heroFiles))] : [];   // (v255: the picker's lines, picker/; v269: the tower's, tower/)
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
        const own = [].concat(...Object.values(T.acts[k].cheers || {}).filter(Array.isArray)).filter(f => f.startsWith(T.acts[k].dir + "/cheer"));   // (v293: from the table itself: an act not recorded yet has none among its files)
        const want = [...new Set(T.lines[k].concat(own))].filter(f => !f.startsWith(T.cdir || "cheers/")).map(f => f.split("/")[1]).sort(), got = (sec[k] || []).filter(x => !(LATER[k] && LATER[k].test(x))).sort();   // (v252: an act's cheers are the cheers section's)
        if (JSON.stringify(want) !== JSON.stringify(got)) bad.push(`${k}: the table ${want.filter(x => got.indexOf(x) < 0)} not in VOICE.md; VOICE.md ${got.filter(x => want.indexOf(x) < 0)} not in the table`);
      }
      const names = T.names.map(f => f.split("/")[1]).sort();
      if (JSON.stringify(names) !== JSON.stringify((sec.names || []).slice().sort())) bad.push(`names: ${names} vs ${sec.names}`);
      const cheers = T.cheers.filter(f => f.startsWith(T.cdir || "cheers/")).map(f => f.split("/")[1]).sort(), got = (sec.cheers || []).filter(x => cheers.includes(x) || !LATER_CHEERS.includes(x)).sort();
      if (JSON.stringify(cheers) !== JSON.stringify(got)) bad.push(`cheers: the table ${cheers.filter(x => got.indexOf(x) < 0)} not in VOICE.md; VOICE.md ${got.filter(x => cheers.indexOf(x) < 0)} not in the table`);
      // (v255) the picker's lines: `### act picker`
      const pk = T.pickFiles.map(f => f.split("/")[1]).sort(), gotP = (sec.picker || []).slice().sort();
      if (!pk.length || JSON.stringify(pk) !== JSON.stringify(gotP)) bad.push(`picker: the table ${pk.filter(x => gotP.indexOf(x) < 0)} not in VOICE.md; VOICE.md ${gotP.filter(x => pk.indexOf(x) < 0)} not in the table`);
      // (v269) the planes' tower: `### act tower`
      const tw = T.towerFiles.map(f => f.split("/")[1]).sort(), gotT = (sec.tower || []).slice().sort();
      if (!tw.length || JSON.stringify(tw) !== JSON.stringify(gotT)) bad.push(`tower: the table ${tw.filter(x => gotT.indexOf(x) < 0)} not in VOICE.md; VOICE.md ${gotT.filter(x => tw.indexOf(x) < 0)} not in the table`);
      // (v276) Captain Kite's whoops: `### act hero`
      const hw = T.heroFiles.map(f => f.split("/")[1]).sort(), gotH = (sec.hero || []).slice().sort();
      if (!hw.length || JSON.stringify(hw) !== JSON.stringify(gotH)) bad.push(`hero: the table ${hw} vs VOICE.md ${gotH}`);
    }
    check("voice VO1c: the table matches the script -- each act's `### act` section of VOICE.md (dock, telescope, rescue, jetride, names, v252's cheers and v255's picker) lists exactly the files the voice's table plays for it",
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
      for (const d of typeof RSQ_DEFS !== "undefined" ? RSQ_DEFS : []) rows[d.key] = d.rows.map(r => r.key);   // (v275) the rescues of his other vehicles
      rows.catch = DC_ROWS.map(r => r.key);   // (v285)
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
  // (v255) the picker's voice, on a page of its own
  await voicePickerChecks({ newPage, check, beat });
  // (v269) the planes' tower, on a page of its own
  await voiceTowerChecks({ newPage, check });
};
module.exports.judgeOverlap = judgeOverlap;
module.exports.judgeOrder = judgeOrder;
module.exports.judgeCheerLaw = judgeCheerLaw;
module.exports.judgeLineLate = judgeLineLate;
module.exports.voInstall = voInstall;
module.exports.voicePickerChecks = voicePickerChecks;
module.exports.voiceTowerChecks = voiceTowerChecks;
module.exports.judgePickCards = judgePickCards;
