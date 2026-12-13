"use strict";
// ---------------------------------------------------------------------------
// WORKING RULES -- MISSION CONTROL'S VOICE (v245, every act v247; VOICE.md is binding, and its scripts are the parent's,
// word for word).
//
// THE ONE OWNER of speech: nothing else in the game starts a spoken line. It tells the shuttle's five acts
// (shuttlemission.js) and says a mission's NAME when he taps its card; everything else is silent. It READS the act
// (sh.m, its kit run m.k) once a frame and writes nothing of it: the steps never wait for the voice, and an act flown
// with the voice off (vo.off, a HARNESS-ONLY switch: no code under cockpit/ sets it) is the same act frame for frame.
//
// THE TABLE (VO_ACTS): each act's lines by its rows' KEYS, never by index alone -- VOICE.md numbers each act's lines in
// its row order (the rescue's carry and finish split by his choice, sh.m.choice: home or boost). voice_checks VO1b
// holds the table to the registry: every row of every act has a step line and a hint, and nothing else is listed.
// Each act: its opening, a step line and a hint per row, its celebration (`end`: the row whose PAYOFF it plays at),
// and the satellite alone its 3-2-1 (`count`) and its celebration in two halves (`halves`). The cheers are the
// satellite's eight, shared by every act.
//
// THE FILES: cockpit/audio/voice/<dir>/<id>.mp3, each in sw.js ASSETS (cached for offline). Fetched and decoded through
// the game's own audio context (audio.js audioCtx: made on his first touch, as iPad Safari unlocks audio). MEMORY (the
// iPad): only ONE act's lines are decoded at a time -- his chosen act's (shm.chosen, or the act he is flying), from the
// moment he is in the shuttle; choosing another drops the first, and leaving the shuttle drops it. The eight cheers and
// the five names stay (small); the names are decoded when the mission screen opens (voLoadNames, input.js), so his tap
// never misses. A line whose file is not decoded yet is dropped, not waited for.
//
// THE CLOCK is the game's: vo.t advances by the frame's dt (voFrame, called at the top of update(), flight.js), never
// by performance.now (the harness stubs rAF). A line speaks from t0 to t0 + its length; on the audio clock it is
// scheduled no earlier than the last one stops, so the two clocks both say one voice at a time.
//
// ONE LINE AT A TIME (vo.cur). A new line waits for the one speaking, or CUTS it (faded over TUNE.voice.cutFade, then
// stopped; the next starts after) when it matters more:
//   - he finishes a step: its step line or its hint is cut, and a CHEER plays (one of eight, never the same twice
//     running, on the voice's own stream); a cheer that cannot start within cheerLate (the opening still speaking) is
//     dropped
//   - the act's PAYOFF (its `end` row done): the celebration, cutting whatever speaks, instead of a cheer -- the dock's
//     as the goodbye loop and flash begin, the telescope's as the gallery's last picture (Saturn) shows, the rescue's
//     home or boost line (his choice) as it is stowed or climbs to the star, the ride's as the sun rises
//   - the satellite's booster: "Three", "two", "one" (three parts of count.mp3) each cut in under its own digit while
//     his finger holds the count (he lets go: the count stands down and its voice is cut with it); it fires: the
//     celebration's first half; the picture arrives: its second half
// THE ORDER: the opening as the act starts (only within openLate of it), a breath, then step 1's line. Each step's line
// as its step starts (the kit's "do"), once, after the last line and a breath -- and DROPPED if he has already done the
// step (stale). A step's HINT if he stalls: hintAt of no progress (the kit's own idle clock), hintGap since the voice
// last spoke, and only if it ends hintClear before the kit's ghost hand (t3) -- so the hint always comes first.
// THE NAME (voName, from the mission card's tap in input.js -- the tap is the user gesture, so the audio is unlocked):
// it starts at the tap that closes the mission screen, cutting nothing he needs (nothing speaks behind the cards). The
// launch never waits for it; the act's opening queues after it and never cuts it.
//
// SILENCE: nothing plays behind the picker (menuOpen), in pieces (a bang), with the page hidden, or once he has left
// the act (the house, a vehicle switch, another mission, anything that ends sh.m) -- the name the same, out of the
// shuttle: the line speaking is cut that frame and nothing is queued. The picker put away, the act's voice goes on (a
// step line it cut is said again).
// DUCKING: while a line speaks the engine (engines.js engVoiceDuck) and the roar (audio.js audioVoiceDuck) sit at
// TUNE.voice.duck; back to 1 the frame it stops. The game has no sound-off state; the voice goes through the master gain.
// Every number is in TUNE.voice. Nothing of it is drawn: zero text.
// ---------------------------------------------------------------------------
const VO = TUNE.voice;
const VO_CHEERS = 8;
// each act: its folder, its rows' lines by KEY (the number in VOICE.md: stepN and hintN; { home, boost } by his choice),
// the row whose payoff is its celebration, and the celebration's file (by his choice where it has two)
const VO_ACTS = {
  satellite: { dir: "sat", end: "booster", celebrate: "celebrate", count: true, halves: true,
    rows: { doors: "1", choose: "2", reach: "3", capture: "4", lift: "5", antennas: "6", wings: "7", release: "8", back: "9", booster: "10" } },
  dock: { dir: "dock", end: "undock", celebrate: "celebrate",
    rows: { approach: "1", lock: "2", park: "3", flip: "4", arc: "5", cross: "6", hooks: "7", hatch: "8", bell: "9", module: "10", bags: "11", undock: "12" } },
  telescope: { dir: "telescope", end: "gallery", celebrate: "celebrate",
    rows: { star: "1", capture: "2", lower: "3", astronaut: "4", carry: "5", bolts: "6", camera: "7", wing: "8", gyros: "9", release: "10", gallery: "11" } },
  rescue: { dir: "rescue", end: "finish", celebrate: { home: "celebrate_home", boost: "celebrate_boost" },
    rows: { jetpack: "1", fly: "2", approach: "3", spin: "4", thrusters: "5", debris: "6", probe: "7", fuel: "8", panel: "9", plugs: "10",
            antenna: "11", wipe: "12", patch: "13", rivets: "14", dish: "15", crank: "16", wake: "17", unplug: "18", photo: "19", choose: "20",
            carry: { home: "21home", boost: "21boost" }, ret: "22", finish: { home: "23home", boost: "23boost" } } },
  jetride: { dir: "jetride", end: "sunrise", celebrate: "celebrate",
    rows: { clip: "1", go: "2", hoops: "3", wave: "4", window: "5", pilot: "6", tools: "7", loop: "8", sparkles: "9", lights: "10",
            tail: "11", bell: "12", slalom: "13", earth: "14", stars: "15", comet: "16", swoop: "17", land: "18", sunrise: "19" } },
};
const VO_CHEER_FILES = [1, 2, 3, 4, 5, 6, 7, 8].map(i => "sat/cheer" + i);
const VO_NAME_FILES = Object.keys(VO_ACTS).map(k => "names/" + k);
// a table entry, by his choice where it has two
function voPick(v, m) { return v && typeof v === "object" ? v[m && m.choice === "boost" ? "boost" : "home"] : v; }
// every file of one act (its opening, a step line and a hint per row, its celebration(s), the satellite's count)
function voActFiles(key) {
  const A = VO_ACTS[key];
  if (!A) return [];
  const out = [A.dir + "/open"];
  const each = v => (v && typeof v === "object" ? Object.values(v) : [v]);
  for (const r of Object.values(A.rows)) for (const s of each(r)) out.push(A.dir + "/step" + s);
  for (const r of Object.values(A.rows)) for (const s of each(r)) out.push(A.dir + "/hint" + s);
  for (const c of each(A.celebrate)) out.push(A.dir + "/" + c);
  if (A.count) out.push(A.dir + "/count");
  return out;
}
const vo = {
  off: false,             // HARNESS-ONLY: the voice off (nothing under cockpit/ sets it)
  bufs: {},               // "dir/id" -> decoded line: the cheers, the names, and ONE act's lines (vo.actKey)
  actKey: null, gen: 0, cheersLoading: false, namesLoading: false, failed: 0,
  t: 0,                   // the voice's clock: game time
  cur: null,              // the line speaking: { n, id, file, kind, step, t0, t1, cut, why, at, stop } + its nodes
  m: null,                // the act it is telling (sh.m, by identity)
  said: [], doneSeen: [], openDone: true, tAct: 0,
  pend: { cheer: null, celeb1: null, celeb2: null },
  lastEnd: -1e9, breathUntil: 0, digit: 0, picSeen: false, hintArmed: true,
  lastCheer: -1, seed: VO.seed >>> 0,
  audioFree: 0,           // the audio clock's time the last line stops
  duck: 1,
  seq: 0, log: [], drops: [],
};

// ---- the files ----------------------------------------------------------------------------------------------
function voCanLoad() { return typeof audioCtx !== "undefined" && !!audioCtx; }
// one file fetched and decoded; kept only if `keep()` still says so when it is done (an act dropped meanwhile: not)
function voFetch(file, keep) {
  fetch(VO.dir + file + ".mp3")
    .then(r => (r.ok ? r.arrayBuffer() : null))
    .then(ab => {
      if (!ab || !audioCtx) { vo.failed++; return; }
      // (the callback form: older iPad Safari's decodeAudioData returns no promise)
      const p = audioCtx.decodeAudioData(ab, b => { if (keep()) vo.bufs[file] = b; }, () => { vo.failed++; });
      if (p && p.catch) p.catch(() => {});
    })
    .catch(() => { vo.failed++; });
}
function voLoadCheers() { if (vo.cheersLoading || !voCanLoad()) return; vo.cheersLoading = true; for (const f of VO_CHEER_FILES) voFetch(f, () => true); }
// the five names (input.js, as the mission screen opens: decoded before his tap)
function voLoadNames() { if (vo.namesLoading || !voCanLoad()) return; vo.namesLoading = true; for (const f of VO_NAME_FILES) voFetch(f, () => true); }
// one act's lines decoded, every other act's dropped
function voLoadAct(key) {
  if (vo.actKey === key) return;
  voDropAct();
  if (!key || !VO_ACTS[key] || !voCanLoad()) return;
  vo.actKey = key;
  const gen = ++vo.gen;
  for (const f of voActFiles(key)) voFetch(f, () => vo.gen === gen);
}
function voDropAct() {
  if (vo.actKey) for (const f of voActFiles(vo.actKey)) delete vo.bufs[f];
  vo.actKey = null; vo.gen++;
}
// once a frame: in the shuttle, the cheers, the names and his act's lines (the act he flies, else the one he chose);
// out of it, no act's lines
function voLoadFrame() {
  const inShuttle = typeof vehKind === "function" && vehKind() === "shuttle";
  if (!inShuttle) { if (vo.actKey) voDropAct(); return; }
  if (!voCanLoad()) return;
  voLoadCheers(); voLoadNames();
  const want = typeof sh !== "undefined" && sh.m ? sh.m.key
    : typeof shm !== "undefined" && typeof shmValid === "function" && shmValid(shm.chosen) ? shm.chosen
    : typeof shmDefault === "function" ? shmDefault() : null;
  if (want && VO_ACTS[want] && want !== vo.actKey) voLoadAct(want);
}
// every file the act he is set for needs, decoded (with the cheers and the names)
function voWanted() { return VO_CHEER_FILES.concat(VO_NAME_FILES, vo.actKey ? voActFiles(vo.actKey) : []); }
function voReady() { return !!vo.actKey && voWanted().every(f => !!vo.bufs[f]); }

// ---- one line -----------------------------------------------------------------------------------------------
function voDrop(id, why) { vo.drops.push({ n: vo.seq, id, why, t: +vo.t.toFixed(3) }); if (vo.drops.length > 200) vo.drops.splice(0, vo.drops.length - 200); }
// start a line now (the file `file`, or the part `seg` = [offset, length] s of it); false if it cannot sound
function voSay(id, kind, step, file, seg) {
  const b = vo.bufs[file];
  if (!b || !audioCtx || audioCtx.state !== "running" || !masterGain) { voDrop(id, !b ? "unloaded" : "nosound"); return false; }
  const off = seg ? seg[0] : 0, dur = seg ? Math.max(0.05, Math.min(seg[1], b.duration - off)) : b.duration;
  const now = audioCtx.currentTime, at = Math.max(now, vo.audioFree);
  const src = audioCtx.createBufferSource(), g = audioCtx.createGain();
  src.buffer = b; g.gain.value = VO.gain;
  src.connect(g); g.connect(masterGain);
  src.onended = () => { try { src.disconnect(); g.disconnect(); } catch (e) {} };
  src.start(at, off, dur);
  vo.audioFree = at + dur;
  const e = { n: vo.seq++, id, file, kind, step, t0: vo.t, t1: vo.t + dur, cut: null, why: null, at, stop: at + dur };
  vo.log.push(e); if (vo.log.length > 600) vo.log.splice(0, vo.log.length - 600);
  vo.cur = Object.assign({ e, src, g }, e);
  return true;
}
// the line speaking, cut cleanly: faded, then stopped (or, still waiting on the audio clock, never started)
function voCut(why) {
  const c = vo.cur;
  if (!c) return;
  vo.cur = null;
  let stop = c.stop;
  if (audioCtx) {
    const now = audioCtx.currentTime;
    try {
      if (c.at > now) { stop = c.at; c.src.stop(c.at); }
      else { stop = Math.min(c.stop, now + VO.cutFade); c.g.gain.setTargetAtTime(0, now, VO.cutFade / 4); c.src.stop(stop); }
    } catch (err) {}
  }
  vo.audioFree = Math.min(vo.audioFree, stop);
  c.e.cut = vo.t; c.e.why = why; c.e.stop = stop;
  vo.lastEnd = vo.t;
  return c;
}
// everything quiet and nothing waiting; `pause`: the act goes on after (a step line or the opening cut is said again);
// `keepName`: a mission's name speaking goes on (the act it named is only now beginning, or the last one ending)
function voStop(why, pause, keepName) {
  const c = keepName && vo.cur && vo.cur.kind === "name" ? null : voCut(why);
  if (c && pause) { if (c.kind === "step") vo.said[c.step] = false; if (c.kind === "open") vo.openDone = false; }
  vo.pend.cheer = vo.pend.celeb1 = vo.pend.celeb2 = null;
  vo.digit = 0;
  voDuckSet();
}
function voDuckSet() {
  vo.duck = vo.cur ? VO.duck : 1;
  if (typeof engVoiceDuck === "function") engVoiceDuck(vo.duck);
  if (typeof audioVoiceDuck === "function") audioVoiceDuck(vo.duck);
}
// a cheer: never the one just said (the voice's own stream, never the page's)
function voCheerPick() {
  vo.seed = (vo.seed * 1664525 + 1013904223) >>> 0;
  const u = vo.seed / 4294967296, last = vo.lastCheer;
  let i = Math.floor(u * (last >= 0 ? VO_CHEERS - 1 : VO_CHEERS));
  if (last >= 0 && i >= last) i++;
  return i;
}

// ---- the name (input.js: the mission card's tap, after it closed the screen) ------------------------------------
function voName(key) {
  if (vo.off || !VO_ACTS[key]) return false;
  voStop("name", false);
  const ok = voSay("name:" + key, "name", -1, "names/" + key);
  voDuckSet();
  return ok;
}
// why a name may not go on: "" if it may
function voNameQuiet() {
  if (vo.off) return "off";
  if (typeof vehKind === "function" && vehKind() !== "shuttle") return "left";
  if (state.exploding) return "bang";
  if (typeof menuOpen === "function" && menuOpen()) return "picker";
  if (typeof document !== "undefined" && document.hidden) return "hidden";
  return "";
}

// ---- the act ------------------------------------------------------------------------------------------------
function voAct() { return typeof sh !== "undefined" && sh.m && VO_ACTS[sh.m.key] && sh.m.k ? sh.m : null; }
// a row's line (`kind` step or hint): its id, the file's name in the act's folder
function voLineId(m, i, kind) { const A = VO_ACTS[m.key], s = voPick(A.rows[m.k.rows[i].key], m); return s ? kind + s : null; }
// why it may not speak now: "" if it may
function voQuiet(m) {
  if (vo.off) return "off";
  if (m.skipped || m.step === "home" || m.gone) return "left";
  if (typeof vehKind === "function" && vehKind() !== "shuttle") return "left";
  if (typeof shActive === "function" && !shActive()) return "left";
  if (state.exploding) return "bang";
  if (typeof menuOpen === "function" && menuOpen()) return "picker";
  if (typeof document !== "undefined" && document.hidden) return "hidden";
  return "";
}
function voBegin(m) {
  vo.m = m;
  if (!m) return;
  vo.said = m.k.rows.map(() => false); vo.doneSeen = m.k.done.slice();
  vo.openDone = false; vo.tAct = vo.t; vo.digit = 0; vo.picSeen = m.pic > 0; vo.hintArmed = true;
  vo.pend.cheer = vo.pend.celeb1 = vo.pend.celeb2 = null;
  vo.breathUntil = vo.t;
}
// he has just done step i (the kit's do->pay)
function voDone(m, i) {
  const A = VO_ACTS[m.key];
  if (!vo.said[i]) { vo.said[i] = true; voDrop(voLineId(m, i, "step"), "stale"); }
  if (m.k.rows[i].key === A.end) { voCut(A.halves ? "fired" : "payoff"); vo.pend.cheer = null; vo.pend.celeb1 = { exp: vo.t + VO.celebLate }; return; }
  if (vo.cur && (vo.cur.kind === "step" || vo.cur.kind === "hint")) voCut("done");
  vo.pend.cheer = { exp: vo.t + VO.cheerLate, step: i };
}
// the name speaking out of an act: cut by any silence, or ended
function voLoose() {
  const c = vo.cur;
  if (c && c.kind === "name") {
    const why = voNameQuiet();
    if (why) voStop(why, false);
    else if (vo.t >= c.t1 - 1e-9) { vo.cur = null; vo.lastEnd = c.t1; vo.breathUntil = c.t1 + VO.breath; }
  } else if (c) voStop("left", false);
  if (vo.cur || vo.duck !== 1) voDuckSet();
}

// ---- every frame (flight.js update(), first thing) ------------------------------------------------------------
function voFrame(dt) {
  vo.t += dt;
  voLoadFrame();
  const m = voAct();
  if (m !== vo.m) { voStop("left", false, true); voBegin(m); }
  if (!m) { voLoose(); return; }
  const why = voQuiet(m);
  if (why) { if (vo.cur || vo.pend.cheer || vo.pend.celeb1 || vo.pend.celeb2 || vo.digit || vo.duck !== 1) voStop(why, why !== "left" && why !== "off"); return; }
  const A = VO_ACTS[m.key], k = m.k, row = k.rows[k.i];
  // what he has done since the last frame (a step the harness's staging door wrote done is not his: no cheer)
  for (let i = 0; i < k.done.length; i++) {
    if (!k.done[i] || vo.doneSeen[i]) continue;
    vo.doneSeen[i] = true;
    if (i === k.i && k.phase === "pay") voDone(m, i);
    else vo.said[i] = true;
  }
  // (the satellite's) the count: each digit's word as it comes up under his held finger; the count let go, its word cut
  const counting = !!A.count && row.key === "booster" && k.phase === "do" && !!(m.counting || m.aCounting);
  const digit = counting ? clamp(Math.ceil(m.cnt.t), 1, VO.count.length) : 0;
  if (digit !== vo.digit) {
    if (digit > 0) { voCut("count"); voSay("count" + digit, "count", k.i, A.dir + "/count", VO.count[VO.count.length - digit]); }
    else if (vo.cur && vo.cur.kind === "count" && !m.fired) voCut("stood");
    vo.digit = digit;
  }
  // (the satellite's) the picture arriving on the control screen
  if (A.halves && !vo.picSeen && m.pic > 0) { vo.picSeen = true; vo.pend.celeb2 = { exp: vo.t + VO.celebLate }; }
  // the line speaking, ended
  if (vo.cur && vo.t >= vo.cur.t1 - 1e-9) {
    const c = vo.cur; vo.cur = null; vo.lastEnd = c.t1;
    vo.breathUntil = c.t1 + (c.kind === "open" ? VO.breathOpen : VO.breath);
  }
  if (k.idle < VO.hintAt) vo.hintArmed = true;
  // what comes next, if nothing speaks
  if (!vo.cur) {
    const P = vo.pend;
    for (const key of ["celeb1", "celeb2", "cheer"]) if (P[key] && vo.t > P[key].exp) { voDrop(key, "late"); P[key] = null; }
    if (P.celeb1) {
      P.celeb1 = null;
      if (A.halves) voSay("celebrate1", "celebrate", k.i, A.dir + "/celebrate", VO.celebrate[0]);
      else { const id = voPick(A.celebrate, m); voSay(id, "celebrate", k.i, A.dir + "/" + id); }
    }
    else if (P.celeb2 && vo.t >= vo.lastEnd) { P.celeb2 = null; voSay("celebrate2", "celebrate", k.i, A.dir + "/celebrate", VO.celebrate[1]); }
    else if (P.cheer) { const c = voCheerPick(), s = P.cheer.step; P.cheer = null; if (voSay("cheer" + (c + 1), "cheer", s, VO_CHEER_FILES[c])) vo.lastCheer = c; }
    else if (vo.t >= vo.breathUntil && !k.fin && !m.fin) {
      if (!vo.openDone) {
        vo.openDone = true;
        if (k.i === 0 && k.phase === "do" && vo.t - vo.tAct <= VO.openLate) voSay("open", "open", -1, A.dir + "/open");
        else voDrop("open", "late");
      } else if (k.phase === "do" && !vo.said[k.i]) {
        vo.said[k.i] = true;
        const id = voLineId(m, k.i, "step");
        if (counting) voDrop(id, "counting");
        else voSay(id, "step", k.i, A.dir + "/" + id);
      } else if (k.phase === "do" && vo.hintArmed && !counting && k.lvl < 3 && k.idle >= VO.hintAt && vo.t - vo.lastEnd >= VO.hintGap) {
        const id = voLineId(m, k.i, "hint"), b = vo.bufs[A.dir + "/" + id];
        if (b && k.idle + b.duration + VO.hintClear <= MK.ladder.t3) { vo.hintArmed = false; voSay(id, "hint", k.i, A.dir + "/" + id); }
      }
    }
  }
  voDuckSet();
}
// what the harness reads
function voState() {
  return { ready: voReady(), loaded: Object.keys(vo.bufs).length, failed: vo.failed, speaking: vo.cur ? vo.cur.id : null, duck: vo.duck, t: vo.t,
           act: vo.m ? vo.m.key : null, actKey: vo.actKey, lines: vo.seq };
}
// the page hidden (the iPad's home button, the lock): quiet at once, not at the next frame (none runs while hidden)
if (typeof document !== "undefined") document.addEventListener("visibilitychange", () => { if (document.hidden && vo.cur) voStop("hidden", true); });
