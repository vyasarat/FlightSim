"use strict";
// ---------------------------------------------------------------------------
// WORKING RULES -- MISSION CONTROL'S VOICE (v245; VOICE.md is binding, and its script is the parent's, word for word).
//
// THE ONE OWNER of speech: nothing else in the game starts a spoken line. It tells ONE act, the satellite
// (shuttlemission.js); every other act, and everything that is not an act, is silent. It READS the act (sh.m, its
// kit run m.k) once a frame and writes nothing of it: the steps never wait for the voice, and an act flown with the
// voice off (vo.off, a HARNESS-ONLY switch: no code under cockpit/ sets it) is the same act frame for frame.
//
// THE FILES: 31 recorded lines (Brian), cockpit/audio/voice/sat/<id>.mp3, each in sw.js ASSETS (cached for offline).
// Fetched and decoded once through the game's own audio context (audio.js audioCtx: made on his first touch, as iPad
// Safari unlocks audio), as soon as he is in the shuttle; a line whose file is not decoded yet is dropped, not waited for.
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
//   - the booster's count: "Three", "two", "one" (three parts of count.mp3) each cut in under its own digit while his
//     finger holds the count; he lets go, the count stands down and its voice is cut with it
//   - the booster fires: the celebration's first half, cutting whatever speaks; the picture arrives: its second half
// THE ORDER: the opening as the act starts (only within openLate of it), a breath, then step 1's line. Each step's line
// as its step starts (the kit's "do"), once, after the last line and a breath -- and DROPPED if he has already done the
// step (stale). A step's HINT if he stalls: hintAt of no progress (the kit's own idle clock), hintGap since the voice
// last spoke, and only if it ends hintClear before the kit's ghost hand (t3) -- so the hint always comes first.
//
// SILENCE: nothing plays behind the picker (menuOpen), in pieces (a bang), with the page hidden, or once he has left
// the act (the house, a vehicle switch, another mission, anything that ends sh.m): the line speaking is cut that frame
// and nothing is queued. The picker put away, the act's voice goes on (a step line it cut is said again).
// DUCKING: while a line speaks the engine (engines.js engVoiceDuck) and the roar (audio.js audioVoiceDuck) sit at
// TUNE.voice.duck; back to 1 the frame it stops. The game has no sound-off state; the voice goes through the master gain.
// Every number is in TUNE.voice. Nothing of it is drawn: zero text.
// ---------------------------------------------------------------------------
const VO = TUNE.voice;
const VO_FILES = ["open",
  "step1", "step2", "step3", "step4", "step5", "step6", "step7", "step8", "step9", "step10",
  "cheer1", "cheer2", "cheer3", "cheer4", "cheer5", "cheer6", "cheer7", "cheer8",
  "hint1", "hint2", "hint3", "hint4", "hint5", "hint6", "hint7", "hint8", "hint9", "hint10",
  "count", "celebrate"];
const VO_CHEERS = 8;
const vo = {
  off: false,             // HARNESS-ONLY: the voice off (nothing under cockpit/ sets it)
  bufs: {}, loading: false, failed: 0,
  t: 0,                   // the voice's clock: game time
  cur: null,              // the line speaking: { n, id, kind, step, t0, t1, cut, why, at, stop } + its nodes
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
function voLoad() {
  if (vo.loading || typeof audioCtx === "undefined" || !audioCtx) return;
  vo.loading = true;
  for (const id of VO_FILES) {
    fetch(VO.dir + id + ".mp3")
      .then(r => (r.ok ? r.arrayBuffer() : null))
      .then(ab => {
        if (!ab || !audioCtx) { vo.failed++; return; }
        // (the callback form: older iPad Safari's decodeAudioData returns no promise)
        const p = audioCtx.decodeAudioData(ab, b => { vo.bufs[id] = b; }, () => { vo.failed++; });
        if (p && p.catch) p.catch(() => {});
      })
      .catch(() => { vo.failed++; });
  }
}
function voReady() { return Object.keys(vo.bufs).length === VO_FILES.length; }

// ---- one line -----------------------------------------------------------------------------------------------
function voDrop(id, why) { vo.drops.push({ n: vo.seq, id, why, t: +vo.t.toFixed(3) }); if (vo.drops.length > 200) vo.drops.splice(0, vo.drops.length - 200); }
// start a line now (the file `file`, or the part `seg` = [offset, length] s of it); false if it cannot sound
function voSay(id, kind, step, file, seg) {
  const b = vo.bufs[file || id];
  if (!b || !audioCtx || audioCtx.state !== "running" || !masterGain) { voDrop(id, !b ? "unloaded" : "nosound"); return false; }
  const off = seg ? seg[0] : 0, dur = seg ? Math.max(0.05, Math.min(seg[1], b.duration - off)) : b.duration;
  const now = audioCtx.currentTime, at = Math.max(now, vo.audioFree);
  const src = audioCtx.createBufferSource(), g = audioCtx.createGain();
  src.buffer = b; g.gain.value = VO.gain;
  src.connect(g); g.connect(masterGain);
  src.onended = () => { try { src.disconnect(); g.disconnect(); } catch (e) {} };
  src.start(at, off, dur);
  vo.audioFree = at + dur;
  const e = { n: vo.seq++, id, kind, step, t0: vo.t, t1: vo.t + dur, cut: null, why: null, at, stop: at + dur };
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
// everything quiet and nothing waiting; `pause`: the act goes on after (a step line or the opening cut is said again)
function voStop(why, pause) {
  const c = voCut(why);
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

// ---- the act ------------------------------------------------------------------------------------------------
function voAct() { return typeof sh !== "undefined" && sh.m && sh.m.key === "satellite" && sh.m.k ? sh.m : null; }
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
  if (!vo.said[i]) { vo.said[i] = true; voDrop("step" + (i + 1), "stale"); }
  if (m.k.rows[i].key === "booster") { voCut("fired"); vo.pend.cheer = null; vo.pend.celeb1 = { exp: vo.t + VO.celebLate }; return; }
  if (vo.cur && (vo.cur.kind === "step" || vo.cur.kind === "hint")) voCut("done");
  vo.pend.cheer = { exp: vo.t + VO.cheerLate, step: i };
}

// ---- every frame (flight.js update(), first thing) ------------------------------------------------------------
function voFrame(dt) {
  vo.t += dt;
  if (!vo.loading && typeof audioCtx !== "undefined" && audioCtx && typeof vehKind === "function" && vehKind() === "shuttle") voLoad();
  const m = voAct();
  if (m !== vo.m) { voStop("left", false); voBegin(m); }
  if (!m) { if (vo.duck !== 1) voDuckSet(); return; }
  const why = voQuiet(m);
  if (why) { if (vo.cur || vo.pend.cheer || vo.pend.celeb1 || vo.pend.celeb2 || vo.digit || vo.duck !== 1) voStop(why, why !== "left" && why !== "off"); return; }
  const k = m.k, row = k.rows[k.i];
  // what he has done since the last frame (a step the harness's staging door wrote done is not his: no cheer)
  for (let i = 0; i < k.done.length; i++) {
    if (!k.done[i] || vo.doneSeen[i]) continue;
    vo.doneSeen[i] = true;
    if (i === k.i && k.phase === "pay") voDone(m, i);
    else vo.said[i] = true;
  }
  // the count: each digit's word as it comes up under his held finger; the count let go, its word cut
  const counting = row.key === "booster" && k.phase === "do" && (m.counting || m.aCounting);
  const digit = counting ? clamp(Math.ceil(m.cnt.t), 1, VO.count.length) : 0;
  if (digit !== vo.digit) {
    if (digit > 0) { voCut("count"); voSay("count" + digit, "count", k.i, "count", VO.count[VO.count.length - digit]); }
    else if (vo.cur && vo.cur.kind === "count" && !m.fired) voCut("stood");
    vo.digit = digit;
  }
  // the picture arriving on the control screen
  if (!vo.picSeen && m.pic > 0) { vo.picSeen = true; vo.pend.celeb2 = { exp: vo.t + VO.celebLate }; }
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
    if (P.celeb1) { P.celeb1 = null; voSay("celebrate1", "celebrate", k.i, "celebrate", VO.celebrate[0]); }
    else if (P.celeb2 && vo.t >= vo.lastEnd) { P.celeb2 = null; voSay("celebrate2", "celebrate", k.i, "celebrate", VO.celebrate[1]); }
    else if (P.cheer) { const c = voCheerPick(), s = P.cheer.step; P.cheer = null; if (voSay("cheer" + (c + 1), "cheer", s)) vo.lastCheer = c; }
    else if (vo.t >= vo.breathUntil && !k.fin && !m.fin) {
      if (!vo.openDone) {
        vo.openDone = true;
        if (k.i === 0 && k.phase === "do" && vo.t - vo.tAct <= VO.openLate) voSay("open", "open", -1);
        else voDrop("open", "late");
      } else if (k.phase === "do" && !vo.said[k.i]) {
        vo.said[k.i] = true;
        if (counting) voDrop("step" + (k.i + 1), "counting");
        else voSay("step" + (k.i + 1), "step", k.i);
      } else if (k.phase === "do" && vo.hintArmed && !counting && k.lvl < 3 && k.idle >= VO.hintAt && vo.t - vo.lastEnd >= VO.hintGap) {
        const id = "hint" + (k.i + 1), b = vo.bufs[id];
        if (b && k.idle + b.duration + VO.hintClear <= MK.ladder.t3) { vo.hintArmed = false; voSay(id, "hint", k.i); }
      }
    }
  }
  voDuckSet();
}
// what the harness reads
function voState() {
  return { ready: voReady(), loaded: Object.keys(vo.bufs).length, failed: vo.failed, speaking: vo.cur ? vo.cur.id : null, duck: vo.duck, t: vo.t,
           act: vo.m ? vo.m.key : null, lines: vo.seq };
}
// the page hidden (the iPad's home button, the lock): quiet at once, not at the next frame (none runs while hidden)
if (typeof document !== "undefined") document.addEventListener("visibilitychange", () => { if (document.hidden && vo.cur) voStop("hidden", true); });
