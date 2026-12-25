"use strict";
// ---------------------------------------------------------------------------
// WORKING RULES -- THE RESCUE KIT (v275; the parent, 2026-12-22: "RESCUES with his other vehicles ... He finds them by
// playing: a flare and a radio call when he is in that vehicle. Never forced, and he can fly or drive away").
// The helicopter's mountain rescue (helirescue.js) is its first user; the speedboat's and the monster truck's come next.
//
// WHAT IT OWNS: when a rescue calls, the flare, joining it, giving it up, the way of glowing hoops, the glide on to a
// spot and the hold there (the STATION), the station's own camera, whose the finger is, and every way out. The steps, the
// strip, the rings and the ghost hand are missionkit.js's (one mkNew run per rescue); the voice is voice.js's, which
// reads rsq.m exactly as it reads the shuttle's act. The rescue's own file (a DEF, rsqRegister) owns its things in the
// world and its rows, and nothing else calls it.
//
// THE LIFE OF ONE: (free play) -> CALL (a flare over the place, the radio, one ring to touch: no strip, nothing taken) ->
// joined (he touches the ring, or simply heads there) -> the steps -> the payoff -> DONE, and it waits `again` s to call
// again. NEVER FORCED: a call he ignores for `callT` s goes quiet by itself; so does a rescue he flies `away` m from, or
// leaves alone for `quiet` s. Ending is always the same (rsqEnd): silently, nothing left drawn, nothing taken.
//
// THE FINGER: rsqTouchBegin (input.js takeStick) decides once, as it lands. On a ring of the current step it is the
// rescue's (rsq.own) and the vehicle never hears of it; anywhere else it drives as ever -- except AT THE STATION, where
// every touch is the rescue's (a pull may start anywhere), and two quick taps away from the ring fly him off. The up and
// down buttons always work: more than `offR` m from the spot he has left the station, the step he was on waits, and its
// ring is the way back.
// THE CAMERA: the station's shot (def.shot) is fitted once as he arrives (and on a turn of the screen), never while he
// touches. It is eased in and out over the vehicle's own camera (rsqCamera wraps applyCamera), so nothing is left behind.
// THE HELP: the kit's ladder. A hoop leg the help flies is not progress, so the help flies the whole way once it starts.
// A BANG in the middle: the steps wait, the def puts its people somewhere safe (def.bang), and it goes on after.
//
// A DEF: { key (its voice.js act), kind (vehKind()), rows, build(), world(on), free() -> may it call now, busy() -> only a touch joins,
// playing() -> he is at something of his own there: no call comes, and one that is up goes quiet, site() -> a
// site or null, begin(m), frame(m, dt), hide(), bang(m), station(m) -> { x, y, z, h }, shot(m) -> { fwd, pts } or null,
// go(p) / going(p) / coast(p) (its vehicle sent to a point), steered() (he is driving it), still() (its own speed
// zeroed), put(x, y, z, h), fly(nx, ny), far(m) -> the finished scene is far behind,
// dragDrives -> on a surface vehicle the drag is its stick: rsqDragDrives }.
// OPTIONAL: tune -> its own { hoop, glide, away, joinD, offR, hold } over TUNE.rescue's (rsqT); glide(m, p) -> { T, path(e) -> { x, y, z, h } },
// its own way on to a spot (a truck backs up); clear(m, p) -> may it glide there from here (else it is sent there first: go finds the way
// round); body -> [half width, height, half length] of its vehicle: a ring moved from its thing keeps off that; ground: true, it never flies.
// lost(m) (optional) -> he was put far from what is on his line: it ends.
// pointing (optional, v283): his finger always steers him; the kit owns a touch only on the spot (hero.js reads krAim). late(m): drawn on the frame's own camera.
// m.shotN: another number is another shot, eased to.
// (v286) MISSIONS THAT DO NOT REPEAT. Several DEFs may share a kind: rsqDefsNow is his vehicle's list, dealt from one deck (deck.js), and
// free() / playing() / site() say which can start here. A new mission is a new DEF. PARTS: parts -> { part: [ids] }, a hand of them dealt at each
// call into m.parts; where -> [ids] of its places, and site(force, where) gives { x, z, where }: the place whose turn it is among those he can reach (where "near", a check's: the nearest).
// The voice says a part's own line (voice.js `by`), and only the chosen parts' lines are decoded (rsqVoiced).
// dim (optional): `el` names of its vehicle's own buttons that step back during a pull.
// HARNESS DOORS (nothing under cockpit/ calls them): rsq.off (no calls), rsqForce(key).
// No Math.random anywhere here or in a def's build: the page's stream is shared (vkQuiet for the meshes).
// ---------------------------------------------------------------------------
const RSQ = TUNE.rescue;
const RSQ_DEFS = [], RSQ_NONE = [];
const rsq = {
  off: false, m: null, after: null, wait: RSQ.first,
  radio: false, radioT: 0,
  own: false, hit: -1, touch: null, farN: 0, farT: 0,
  camU: 0, ease: 1, inCam: false, shot: null, shotKey: "", hud: false, drawn: false,
  bP: new THREE.Vector3(), bQ: new THREE.Quaternion(), sP: new THREE.Vector3(), sL: new THREE.Vector3(), sQ: new THREE.Quaternion(),
  rect: { x0: 0, y0: 0, x1: 0, y1: 0 }, rectF: -999, rectKey: "",
  flare: null, hoops: null, log: [], dim: "", wd: RSQ_NONE,
};
// (v278) a number of the kit's, or the def's own in its place
function rsqT(m, k) { const t = m.def.tune, a = t && t[k]; return a === undefined ? RSQ[k] : typeof a === "object" ? Object.assign({}, RSQ[k], a) : a; }
const rsqV = new THREE.Vector3(), rsqW = new THREE.Vector3(), rsqU = new THREE.Vector3(), rsqM4 = new THREE.Matrix4();
function rsqRegister(def) { RSQ_DEFS.push(def); if (def.parts) deckParts(def.key, def.parts); return def; }
// (v286) THE MISSIONS OF HIS VEHICLE: every DEF of its kind, dealt from one deck (deck.js); rsqNext is the one that comes next
const rsqKd = { k: null, n: -1, list: RSQ_NONE, keys: RSQ_NONE };
function rsqDefsNow() {
  const k = typeof vehKind === "function" ? vehKind() : null;
  if (k !== rsqKd.k || rsqKd.n !== RSQ_DEFS.length) { rsqKd.k = k; rsqKd.n = RSQ_DEFS.length; rsqKd.list = RSQ_DEFS.filter(d => d.kind === k); rsqKd.keys = rsqKd.list.map(d => d.key); }
  return rsqKd.list;
}
function rsqNext(ok) { const L = rsqDefsNow(), c = L.length ? deckPeek("kind." + rsqKd.k, rsqKd.keys, ok && (q => ok(L.find(d => d.key === q)))) : null; return c === null ? null : L.find(d => d.key === c); }
// the one that is on, else the one that comes next (null: a vehicle with none)
function rsqDefNow() { return rsq.m && rsq.m.kind === vehKind() ? rsq.m.def : rsqNext(); }
// a mission's parts: the next hand of its deck, seen or dealt. def.keep() (optional): the parts he can see already (the bus in front of him), which stay
function rsqHand(d, take) {
  if (!deckS.hands[d.key]) return null;
  const h = deckHand(d.key), k = d.keep && d.keep(); if (k) Object.assign(h, k);
  if (take) for (const p in h) deckDealt(d.key + "." + p, deckS.hands[d.key][p], h[p]);
  return h;
}
// where it could start now, or null
function rsqCan(d, force) { return d.free(force) && !(force ? d.mine && d.mine() : d.playing()) ? d.site(!!force) : null; }
// ... only asked (a def with no places of its own can start anywhere, and its site() deals: not asked)
function rsqMay(d, force) { return d.free(force) && !(force ? d.mine && d.mine() : d.playing()) && (!d.where || (force && d.may ? d.may() : !!d.site(!!force))); }
// THE RADIO BUTTON (v286; the parent, 2026-12-24: "ONE MISSION BUTTON. A glowing radio button in every vehicle that has missions. He taps it and a
// random one starts near him"): up while one can start here and none is on or calling. His tap starts the one whose turn it is, joined at once: he asked
// for it. It asks every `radioT` s whether one can (rsq.radio), not every frame. Down only while def.mine() (optional): he is in the middle of something it would break.
// ALWAYS THERE AFTER A MISSION, ON THE GROUND TOO (v292; the parent, 2026-12-24, whose helicopter had landed: no button, no second mission): a landed
// helicopter takes off by itself. What he has just helped is put away at the tap. def.may() (optional): site(true), asked cheaply.
// (v293) AND IN AN ENDING, FROM THE MOMENT HE HAS HIS VEHICLE BACK (m.s.free: a finger after payHold s, the ending's own payFrame): he taps straight away. His
// tap ends that one as done and starts the next; its celebration is said to its end first, then the next one's opening (voice.js voTail).
const rsqOver = (m) => !!m && !!m.s.free && m.k.phase === "pay" && m.k.i === m.k.rows.length - 1;
function rsqRadioAsk(L, dt) {
  el.radioBtn.classList.toggle("lowSlot", rsqRadioLow());
  if ((rsq.m && !rsqOver(rsq.m)) || state.exploding || eject.active) { rsq.radio = false; rsq.radioT = 0; return; }
  if ((rsq.radioT -= dt) > 0) return;
  rsq.radioT = RSQ.radioT; rsq.radio = L.some(d => rsqMay(d, true));
}
function rsqRadioShows() { return rsq.radio && (!rsq.m || rsqOver(rsq.m)) && !state.exploding && !menuOpen() && rsqDefsNow().length > 0 && !btnDad() && !(typeof raceOn === "function" && raceOn()); }
// in the low slot: the helicopter's missile, or the car wash's button, is in the high one (buttons.js)
function rsqRadioLow() { return !!state.vp.heli || (!state.vp.boat && twWashCan() && twWashNear()); }
function rsqRadioTap() {
  if (!rsqRadioShows()) return false;
  let d = rsqNext(); if (!rsqMay(d, true)) d = rsqNext(q => rsqMay(q, true));
  const s = d && rsqCan(d, true); if (!s) { rsq.radio = false; if (d && d.forget) d.forget(); return false; }
  if (rsq.m) rsqEnd("done");
  rsqCall(d, s); rsq.m.forced = true; rsqJoin(rsq.m); rsq.radio = false;
  if (d.kind === "heli" && state.phase !== "AIRBORNE") heliLiftOff(state.y);
  return true;
}
el.radioBtn = document.getElementById("radioBtn");
el.radioBtn.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); unlockAudio(); pressFlash(el.radioBtn); rsqRadioTap(); });
// what the voice gets ready (voice.js): the missions, each with its parts, whose lines may be wanted next
function rsqVoiced() {
  if (rsq.m) {   // (v292) on its last step the next one's too: he taps the radio button the moment this one is over
    const m = rsq.m, d = m.k.i >= m.k.rows.length - 1 && rsqNext(); return d ? [m, { key: d.key, parts: rsqHand(d) }] : [m];
  }
  const d = rsqNext(), out = d ? [{ key: d.key, parts: rsqHand(d) }] : [];
  if (rsq.after && rsq.wait > RSQ.again - RSQ.tellT) out.push(rsq.after);   // (its last line may still be to come)
  return out;
}
// the rescue voice.js tells: from its call to its end
function rsqAct() { return rsq.m; }
function rsqOn() { return !!rsq.m && !rsq.m.call; }
function rsqOwns() { return rsq.own && !!state.touching; }
function rsqLog(what) { rsq.log.push({ t: +state.gameT.toFixed(2), what, step: rsq.m && rsq.m.k.rows[rsq.m.k.i].key }); if (rsq.log.length > 80) rsq.log.shift(); }

// ---- parts: small shapes in one mesh, a colour per part (one draw a figure) ------------------------------------
function rsqMerge(parts) {
  const pos = [], nor = [], col = [], c = new THREE.Color(), e = new THREE.Euler(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), n3 = new THREE.Matrix3(), v = new THREE.Vector3();
  for (const a of parts) {
    const g = a.g.index ? a.g.toNonIndexed() : a.g, P = g.attributes.position, N = g.attributes.normal;
    e.set(...(a.r || [0, 0, 0])); rsqM4.compose(p.set(...(a.p || [0, 0, 0])), q.setFromEuler(e), s.set(...(a.s || [1, 1, 1]))); n3.getNormalMatrix(rsqM4); c.set(a.c);
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(rsqM4); pos.push(v.x, v.y, v.z);
      v.fromBufferAttribute(N, i).applyMatrix3(n3).normalize(); nor.push(v.x, v.y, v.z);
      col.push(c.r, c.g, c.b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  return g;
}
let rsqMatV = null;
function rsqMesh(parts) {
  if (!rsqMatV) rsqMatV = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: RSQ.lift });   // (a little light of their own: read on their shaded side)
  const m = new THREE.Mesh(rsqMerge(parts), rsqMatV);
  m.userData.noSolid = true; m.userData.noShatter = true;   // (a person, or a person's things: never a wall, never hit)
  return m;
}
// a person, feet at 0, facing -z, `RSQ.person` m tall: the body in one mesh, each arm its own (they wave)
function rsqPerson(jacket, trousers, skin, hat, more) {
  const S = new THREE.SphereGeometry(1, 12, 9), B = new THREE.BoxGeometry(1, 1, 1), C = new THREE.CylinderGeometry(1, 1, 1, 10), K = TUNE.palette, g = new THREE.Group();
  const body = rsqMesh([
    { g: C, c: trousers, p: [-0.2, 0.42, 0], s: [0.17, 0.84, 0.17] }, { g: C, c: trousers, p: [0.2, 0.42, 0], s: [0.17, 0.84, 0.17] },
    { g: B, c: K.ink, p: [-0.2, 0.08, -0.08], s: [0.3, 0.16, 0.5] }, { g: B, c: K.ink, p: [0.2, 0.08, -0.08], s: [0.3, 0.16, 0.5] },
    { g: S, c: jacket, p: [0, 1.22, 0], s: [0.46, 0.55, 0.36] },
    { g: S, c: skin, p: [0, 2.05, 0], s: [0.42, 0.42, 0.4] },
    { g: S, c: hat, p: [0, 2.2, 0.03], s: [0.47, 0.36, 0.46] },
    { g: S, c: K.ink, p: [-0.15, 2.04, -0.37], s: [0.06, 0.08, 0.05] }, { g: S, c: K.ink, p: [0.15, 2.04, -0.37], s: [0.06, 0.08, 0.05] },
    { g: B, c: K.white, p: [0, 1.86, -0.37], s: [0.2, 0.06, 0.05] },
  ].concat(more || []));   // (`more`: what they wear and carry, rescueparts.js rpDress)
  g.add(body);
  g.userData.arms = [-1, 1].map(s => { const a = rsqMesh([{ g: C, c: jacket, p: [0, -0.36, 0], s: [0.13, 0.72, 0.13] }, { g: S, c: skin, p: [0, -0.78, 0], s: [0.16, 0.16, 0.16] }]); a.position.set(s * 0.45, 1.55, 0); g.add(a); return a; });
  g.scale.setScalar(RSQ.person / 2.55);
  return g;
}
// its arms: `up` 0 hanging .. 1 over the head, waving by `w` at time t
function rsqArms(g, up, w, t) { g.userData.arms.forEach((a, i) => { const s = i ? 1 : -1; a.rotation.z = s * (0.2 + up * 2.5 + w * 0.45 * Math.sin(t * 9 + i * 1.3)); }); }

// ---- the screen -------------------------------------------------------------------------------------------------
// the safe part of it (missionkit's, less often: it reads the page)
function rsqRect() {
  // (read again at once when the strip comes, the view turns or a button comes or goes: a ring is never under them)
  let key = innerWidth + "x" + innerHeight + (state.viewChase || rsqShotOn() ? "c" : "s") + (mk.stripOn ? "S" : ""); for (const id in BUTTONS) if (el[id] && !el[id].classList.contains("hidden")) key += id[0] + id.length;
  if (frameCount - rsq.rectF > RSQ.rectEvery || frameCount < rsq.rectF || key !== rsq.rectKey) {
    mkRect.f = -1; const R = Object.assign(rsq.rect, mkSafeRect()), p = RSQ.lead.pad;
    if (rsq.m && !mk.stripOn) R.y0 = Math.max(R.y0, mkStripBox(rsq.m.k.rows.length).y1 + MK.strip.pad);   // (the strip's place kept from the call on: the ring does not jump when it comes)
    R.x0 += p; R.y0 += p; R.x1 -= p; R.y1 -= p; rsq.rectF = frameCount; rsq.rectKey = key;
  }
  return rsq.rect;
}
// a world point as a target `r` px wide, always inside the safe rect: one off the picture sits at its edge, the way to it.
// `off2`: how far (px) it was moved to be clear, and (ux, uy) the way from it to the real thing (the lead's arrow)
function rsqPx(p, r) {
  const R = rsqRect(), cx = (R.x0 + R.x1) / 2, cy = (R.y0 + R.y1) / 2;
  rsqV.set(p.x, p.y, p.z).project(camera);
  let x = (rsqV.x + 1) / 2 * innerWidth, y = (1 - rsqV.y) / 2 * innerHeight;
  if (!(rsqV.z < 1)) { x = innerWidth - x; y = innerHeight - y; const d = Math.max(1, Math.hypot(x - cx, y - cy)), k = 4 * innerWidth / d; x = cx + (x - cx) * k; y = cy + Math.abs(y - cy) * k * 0.3; }
  const X = clamp(x, R.x0 + r, R.x1 - r), Y = clamp(y, R.y0 + r, R.y1 - r), d = Math.hypot(x - X, y - Y);
  return { x: X, y: Y, r, off: !isFinite(x) || !isFinite(y), off2: d, ux: d ? (x - X) / d : 0, uy: d ? (y - Y) / d : 0 };
}
// (v278) the same, and one moved from its thing is not on his own vehicle either (def.body, where the vehicle is drawn): it stands
// beside it, on the side nearest the way to go. Eased in with how far it was moved, so it never jumps as the thing comes into the picture
const rsqBx = { x0: 0, y0: 0, x1: 0, y1: 0 };
function rsqBody(m) {   // his vehicle's box on the screen, or null
  const D = m.def.body; if (!D || !vehicleModel.visible || !(state.viewChase || rsqShotOn())) return null;
  const c = Math.cos(state.heading), s = Math.sin(state.heading), B = rsqBx; B.x0 = B.y0 = 1e9; B.x1 = B.y1 = -1e9;
  for (let i = 0; i < 8; i++) {
    const a = i & 1 ? D[0] : -D[0], l = i & 2 ? D[2] : -D[2]; rsqW.set(state.x + a * c + l * s, state.y + (i & 4 ? D[1] : 0), state.z - a * s + l * c).project(camera);
    if (!(rsqW.z < 1)) return null;
    const x = (rsqW.x + 1) / 2 * innerWidth, y = (1 - rsqW.y) / 2 * innerHeight; B.x0 = Math.min(B.x0, x); B.x1 = Math.max(B.x1, x); B.y0 = Math.min(B.y0, y); B.y1 = Math.max(B.y1, y);
  }
  return B;
}
function rsqPxOff(m, p, r) {
  const t = rsqPx(p, r); if (t.off || !(t.off2 > 0)) return t;
  const B = rsqBody(m), R = rsqRect(), q = r + RSQ.lead.pad; if (!B || t.x + q < B.x0 || t.x - q > B.x1 || t.y + q < B.y0 || t.y - q > B.y1) return t;
  const rx = t.x + t.ux * t.off2, ry = t.y + t.uy * t.off2; let best = null, bs = Infinity;
  for (const [x0, y0] of [[t.x, B.y0 - q], [t.x, B.y1 + q], [B.x0 - q, t.y], [B.x1 + q, t.y]]) {
    // (no room for all of it there: as near as there is, the overlap paid for; never back away from the way to go)
    const x = clamp(x0, R.x0 + r, R.x1 - r), y = clamp(y0, R.y0 + r, R.y1 - r), dx = x - t.x, dy = y - t.y, d = Math.hypot(dx, dy), way = dx * t.ux + dy * t.uy, over = Math.hypot(x - x0, y - y0);
    if (way < -r) continue;
    const s = d - RSQ.lead.toward * way + over * RSQ.lead.graze; if (s < bs) { bs = s; best = [dx, dy]; }
  }
  if (!best) return t;
  const e = smoothstep(0, RSQ.lead.off, t.off2); t.x += best[0] * e; t.y += best[1] * e;
  t.off2 = Math.hypot(rx - t.x, ry - t.y); t.ux = (rx - t.x) / (t.off2 || 1); t.uy = (ry - t.y) / (t.off2 || 1);
  return t;
}

// ---- the call, the end --------------------------------------------------------------------------------------------
function rsqCall(def, site, parts) {
  if (rsq.after) rsqAfterEnd();
  const m = rsq.m = { key: def.key, def, site, kind: def.kind, call: true, t: 0, on: false, gl: null, way: null, near: Infinity, nearKey: "", bang: false, skipped: false, step: "", gone: false, pic: 0, fin: false, kitWait: false, noStrip: true, d0: 0, s: {} };
  m.k = mkNew(def.rows);
  // (v286) its parts, dealt now (`parts`: a check's own choice, which deals nothing)
  deckDealt("kind." + def.kind, RSQ_DEFS.filter(d => d.kind === def.kind).map(d => d.key), def.key);
  m.parts = def.parts ? Object.assign(rsqHand(def, !parts), parts) : {};
  if (site.where) { m.parts.where = site.where; if (!parts) deckDealt(def.key + ".where", def.where, site.where); }
  def.begin(m);
  const r0 = m.k.rows[0]; if (r0.enter) r0.enter(m);
  m.d0 = Math.hypot(site.x - state.x, site.z - state.z);
  rsqLog("call"); flags.rsqCalls = (flags.rsqCalls || 0) + 1;
  [0, 0.16, 0.42, 0.58].forEach((w, i) => synthBlip("square", i % 2 ? 1180 : 940, i % 2 ? 1180 : 940, 0.1, 0.07, w));   // the radio's beeps
}
function rsqJoin(m) { if (!m.call) return; m.call = false; m.noStrip = false; rsqLog("join"); flags.rsqJoins = (flags.rsqJoins || 0) + 1; chime(); }
// over, whatever the reason; "done" leaves the happy scene standing until he is far from it
function rsqEnd(why) {
  const m = rsq.m; if (!m) return;
  rsqLog("end:" + why); flags.rsqEnds = (flags.rsqEnds || 0) + 1;
  if (why === "done") { flags.rsqDone = (flags.rsqDone || 0) + 1; rsq.after = m; m.won = true; }
  m.on = false; m.gl = null; m.gone = true;
  rsq.m = null; rsq.own = false; rsq.hit = -1; rsq.touch = null; rsq.farN = 0; rsq.shot = null; rsq.wait = RSQ.again;
  if (rsq.drawn) { mkHide(); rsq.drawn = false; }
  rsqFlareHide(); rsqHoopsHide(); rsqLeadHide(); rsqDim(null);
  if (why !== "done") m.def.hide();
}
function rsqAfterEnd() { if (rsq.after) { rsq.after.def.hide(); rsq.after = null; } }
// every way out of the vehicle or the flight (state.js LEAVE row `rescue`, the house button): nothing left of any of it
function rsqReset() {
  rsqEnd("left"); rsqAfterEnd(); voTailEnd(); rsq.radio = false; rsq.radioT = 0;
  rsq.wait = RSQ.first; rsq.camU = 0; rsq.ease = 1; rsq.shot = null;
  for (const d of RSQ_DEFS) d.world(false);
  if (rsq.hud) { rsq.hud = false; el.hud.classList.toggle("chase", state.viewChase); }
}
function rsqForce(key, parts) { const d = rsqDefsNow().find(q => q.key === key), s = d && d.site(true, (parts && parts.where) || "near");   // (no place asked for: the nearest)
  if (!s) return false; if (rsq.m) rsqEnd("left"); rsqCall(d, s, parts); rsq.m.forced = true; return true; }

// ---- the finger ----------------------------------------------------------------------------------------------------
function rsqTargets(m) { const k = m.k, r = k.rows[k.i]; return k.phase === "do" && r.targets ? r.targets(m) : RSQ_NONE; }
function rsqTouchBegin(x, y) {   // input.js takeStick: a finger just landed
  rsq.own = false; rsq.hit = -1; rsq.touch = null;
  const m = rsq.m; if (!m || state.exploding || menuOpen() || m.k.fin) return;
  if (m.def.pointing && !m.on && !(m.k.rows[m.k.i].station && m.k.phase === "do")) return;   // (v286: but the way back to the spot takes a tap)
  camera.updateMatrixWorld();
  rsq.hit = mkNearest(rsqTargets(m), x, y);
  rsq.own = rsq.hit >= 0 || m.on || (!!m.payShot && m.k.payT < RSQ.payHold);
  if (rsq.own) rsq.touch = { x, y, t: m.t, far: m.on && m.k.phase === "do" && !rsqTargets(m).some(q => !q.off && Math.hypot(q.x - x, q.y - y) < mkTR(q) * RSQ.farK), moved: 0 };
}
// A SURFACE VEHICLE (def.dragDrives; v279, the speedboat's): his drag is how he drives, and it may well start on a hoop. So
// a hoop takes a TAP (or a finger held still `pickT` s), and one that moves off is his stick again: rsqTouchFrame hands it
// back, and nothing was joined or sent.
function rsqDragDrives(m) { return !!m.def.dragDrives; }
// a hoop's ring touched, this frame
function rsqPick(m, g) {
  if (!rsqDragDrives(m)) return g.down && rsq.hit === 0;
  if (g.down) m.pick = rsq.hit === 0 && rsq.own ? { t: m.t } : null;
  if (!m.pick) return false;
  if (rsq.touch && rsq.touch.gave) { m.pick = null; return false; }
  if (!g.up && !(g.touch && m.t - m.pick.t >= RSQ.pickT)) return false;
  m.pick = null; return true;
}
// let go: at the station, two quick taps away from the ring within `farT` s fly him there
function rsqTouchFrame(m) {
  const T = rsq.touch; if (!T) return;
  const x = (state.touchNX + 1) / 2 * innerWidth, y = (1 - state.touchNY) / 2 * innerHeight;
  if (state.touching) { if (isFinite(x)) T.moved = Math.max(T.moved, Math.hypot(x - T.x, y - T.y));
    if (rsqDragDrives(m) && rsq.own && !m.on && !m.gl && !T.gave && T.moved > RSQ.tapPx) { T.gave = true; rsq.own = false; }   // (his drag: his stick)
    return;
  }
  if (T.gave) { rsq.touch = null; rsq.hit = -1; return; }
  rsq.touch = null; rsq.own = false; rsq.hit = -1;
  if (!m.on || !T.far || T.moved > RSQ.tapPx || m.t - T.t > RSQ.tapT) return;
  rsq.farN = m.t - rsq.farT < RSQ.farT ? rsq.farN + 1 : 1; rsq.farT = m.t;
  if (rsq.farN >= 2) { rsq.farN = 0; rsqLog("fly off"); m.def.fly(T.x / innerWidth * 2 - 1, 1 - T.y / innerHeight * 2); }
}

// ---- a glide on to a spot, and the station ---------------------------------------------------------------------------
function rsqGlide(m, to, T, then, path) { m.def.still(); m.wantP = null; m.gl = { x: state.x, y: state.y, z: state.z, h: state.heading, to, T, t: 0, then, path }; }
function rsqStationGo(m) {
  if (m.gl) return;
  const p = m.def.station(m), d = Math.hypot(p.x - state.x, p.y - state.y, p.z - state.z), L = rsqT(m, "glide");
  if (d > L.far || !rsqGlideOk(m, p)) { m.wantP = p; m.def.go(p); return; }   // (a long way back, or something between: sent there first, the glide when near)
  const own = m.def.glide ? m.def.glide(m, p) : null;
  rsqGlide(m, p, own ? own.T : clamp(d / L.v, L.t[0], L.t[1]), () => { m.on = true; rsq.shot = null; rsqLog("station"); }, own && own.path);
}
function rsqGlideOk(m, p) { return !m.def.clear || m.def.clear(m, p); }
function rsqStationOff(m) { m.on = false; rsq.shot = null; }
// over a spot the down button stops above it: `sink` m under the hold and no lower, so he never sets down on who is there.
// (within `offR` m of it across, held or not; from lower he is lifted at `lift` m/s, never thrown)
function rsqFloor(m, dt) {
  const r = m.k.rows[m.k.i]; if (m.call || m.gl || !r || !r.station) return;
  const p = m.def.station(m), lo = p.y - RSQ.floor.sink; if (state.y >= lo || Math.hypot(p.x - state.x, p.z - state.z) > RSQ.offR) return;
  m.def.put(state.x, Math.min(lo, state.y + RSQ.floor.lift * dt), state.z, state.heading);
}
function rsqMove(m, dt) {
  const D = m.def, G = m.gl;
  rsqFloor(m, dt);
  if (G) {
    if (D.steered()) { m.gl = null; return; }   // his own steering always wins
    G.t += dt; const u = clamp(G.t / G.T, 0, 1), e = u * u * (3 - 2 * u);
    D.still(); if (G.path) { const q = G.path(e); D.put(q.x, q.y, q.z, q.h); }
    else D.put(G.x + (G.to.x - G.x) * e, G.y + (G.to.y - G.y) * e, G.z + (G.to.z - G.z) * e, G.h + wrapPi(G.to.h - G.h) * e);
    if (u >= 1) { m.gl = null; if (G.then) G.then(); }
  } else if (m.wantP) {
    if (!D.going(m.wantP)) m.wantP = null;
    else if (Math.hypot(m.wantP.x - state.x, m.wantP.y - state.y, m.wantP.z - state.z) < rsqT(m, "glide").far && rsqGlideOk(m, m.wantP)) { m.wantP = null; rsqStationGo(m); }
  } else if (m.on) {
    const p = D.station(m), d = Math.hypot(p.x - state.x, p.y - state.y, p.z - state.z);
    if (d > rsqT(m, "offR")) { rsqStationOff(m); rsqLog("off"); }
    else if (!D.steered()) { const k = 1 - Math.exp(-rsqT(m, "hold") * dt); D.still(); D.put(state.x + (p.x - state.x) * k, state.y + (p.y - state.y) * k, state.z + (p.z - state.z) * k, state.heading + wrapPi(p.h - state.heading) * k); }
  }
}

// ---- rows the kit makes ------------------------------------------------------------------------------------------------
const rsqTapGhost = (m, ts) => { const t = ts.find(q => !q.off); return t ? { kind: "tap", x: t.x, y: t.y } : null; };
// THE WAY: glowing hoops to a place, a touch on each sends him to it. o: { key, icon, pay, pts(m) -> [{ x, y, z }] }
function rsqWayRow(o) {
  const at = (m) => m.way && m.way.pts[m.way.i];
  const send = (m, help) => { const w = m.way; w.go = true; w.help = help; w.best = Infinity; m.def.go(at(m)); };
  return {
    key: o.key, icon: o.icon, gesture: "tap", pay: o.pay, onDone: o.onDone,
    enter(m) { m.way = { pts: o.pts(m), i: 0, go: false, help: false, best: Infinity, flash: 0 }; if (o.enter) o.enter(m); },
    targets(m) { const p = at(m); return p ? [rsqPxOff(m, p, rsqT(m, "hoop").touch)] : RSQ_NONE; },
    cue: (m, ts) => mkCueTap(m, ts), ghost(m) { return rsqTapGhost(m, this.targets(m)); },
    frame(m, g) {
      const w = m.way, P = w.pts, got = rsqT(m, "hoop").got; let ok = false;
      if (rsqPick(m, g)) { rsqJoin(m); send(m, false); chirp(); ok = true; }
      const end = P[P.length - 1], dEnd = Math.hypot(end.x - state.x, end.z - state.z);
      // through this one (or a later one, or already nearer the end than it: his own way there is as good)
      for (let j = P.length - 1; j >= w.i; j--) {
        const p = P[j], near = Math.hypot(p.x - state.x, p.z - state.z) < got, past = j < P.length - 1 && (P.round ? j === w.i && Math.hypot(P[j + 1].x - state.x, P[j + 1].z - state.z) < Math.hypot(P[j + 1].x - p.x, P[j + 1].z - p.z) - got : dEnd < Math.hypot(end.x - p.x, end.z - p.z) - got);   // (v292, P.round: a way round something: nearer the end is not past it, nearer the next hoop is)
        if (!near && !past) continue;
        const flown = w.go && m.def.going(at(m)), help = w.help;
        for (let i = w.i; i <= j; i++) ringNote(i);
        w.i = j + 1; w.go = false; w.best = Infinity; w.flash = 1;
        if (w.i < P.length && flown) m.def.coast(P[w.i]);   // (he keeps drifting on toward the next while he finds it)
        if (!help) ok = true;
        break;
      }
      const p = at(m);
      if (p && w.go) {
        if (!m.def.going(p)) w.go = false;
        else { const d = Math.hypot(p.x - state.x, p.y - state.y, p.z - state.z); if (d < w.best - 1) { w.best = d; if (!w.help) ok = true; } }
      }
      return ok;
    },
    assist(m) { if (!m.way.go && at(m)) send(m, true); },
    done: (m) => m.way.i >= m.way.pts.length, end(m) { m.way.i = m.way.pts.length; },
  };
}
// A STATION ROW: `r` works only on the spot. Off it, the ring is the way back; `r.away(m, dt)` -> true where the step may
// finish by itself away from it (someone on the line is always taken in)
function rsqStationRow(r) {
  const back = (m) => m.gl ? RSQ_NONE : [rsqPxOff(m, m.def.station(m), RSQ.hoop.touch)];
  const live = (m) => m.on && rsq.camU >= 1;
  return Object.assign({}, r, {
    station: true,
    targets: (m) => m.on ? r.targets(m) : r.away && r.away(m, 0) ? RSQ_NONE : back(m),
    cue: (m, ts) => m.on ? r.cue(m, ts) : mkCueTap(m, ts),
    ghost: (m) => m.on ? r.ghost(m) : rsqTapGhost(m, back(m)),
    frame(m, g, dt) {
      if (live(m)) return r.frame(m, g, dt);
      if (m.on) return false;
      if (r.away && r.away(m, dt)) return true;
      if (rsqPick(m, g)) { rsqStationGo(m); chirp(); return true; }
      return !!m.gl || !!m.wantP;
    },
    assist(m, dt) { if (live(m)) r.assist(m, dt); else if (!m.on && !(r.away && r.away(m, 0))) rsqStationGo(m); },
  });
}

// ---- the flare ------------------------------------------------------------------------------------------------------------
function rsqFlareBuild() {
  if (rsq.flare) return rsq.flare;
  const F = RSQ.flare, g = new THREE.Group(), puffs = [];
  const mk = (c, blend) => { const s = glowSprite(c, 1, 0); s.material.blending = blend; s.renderOrder = 5; g.add(s); return s; };
  for (let i = 0; i < F.trail; i++) puffs.push(mk(F.smoke, THREE.NormalBlending));
  const halo = mk(F.color, THREE.NormalBlending), core = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshBasicMaterial({ color: F.core, fog: false, transparent: true }));
  core.userData.noSolid = core.userData.noShatter = true; g.add(core);
  g.visible = false; scene.add(g);
  return rsq.flare = { g, puffs, halo, core, n: -1 };
}
function rsqFlareHide() { if (rsq.flare) { rsq.flare.g.visible = false; rsq.flare.n = -1; } }
// it goes up from (x, y, z) again and again while the call is on: up, a burst, a slow bright fall
function rsqFlareFrame(m, p) {
  const F = RSQ.flare, L = rsqFlareBuild(), t = m.t % F.period, n = Math.floor(m.t / F.period);
  if (n !== L.n) { L.n = n; synthBlip("sine", 420, 1500, F.rise * 0.7, 0.07, 0); synthBlip("triangle", 900, 300, 0.4, 0.09, F.rise); }
  const h = (q) => q < F.rise ? F.height * (1 - Math.pow(1 - q / F.rise, 2)) : F.height - (q - F.rise) * F.fall;
  const d = Math.hypot(camera.position.x - p.x, camera.position.y - p.y, camera.position.z - p.z), k = Math.max(F.min, d * F.size), burst = t < F.rise ? 0.45 : 1 + 0.6 * Math.exp(-(t - F.rise) * 5);
  const fade = clamp((F.period - t) / 0.8, 0, 1);
  L.g.visible = true; L.g.position.set(p.x, p.y, p.z);
  L.core.position.y = L.halo.position.y = h(t);
  L.core.scale.setScalar(k * F.ball * burst); L.core.material.opacity = fade;
  L.halo.scale.setScalar(k * burst * (1 + 0.08 * Math.sin(t * 20))); L.halo.material.opacity = 0.85 * fade;
  L.puffs.forEach((s, i) => { const y = F.height * (i + 0.5) / F.trail, on = t > 0.05 && y < (t < F.rise ? h(t) : F.height); s.visible = on; if (on) { s.position.y = y; s.scale.setScalar(k * 0.5 * (1 + t * 0.12)); s.material.opacity = 0.9 * clamp((F.period - t) / 2, 0, 1); } });
}
// while it calls, the helicopter's own camera looks up this much higher (m, at its look point): the flare is in the picture
function rsqLookUp() { return rsq.m && rsq.m.call ? RSQ.flare.lookUp : 0; }
// ---- the hoops --------------------------------------------------------------------------------------------------------------
function rsqHoopsBuild() {
  if (rsq.hoops) return rsq.hoops;
  return vkQuiet(0, () => {
  const O = RSQ.hoop, geo = new THREE.TorusGeometry(O.r, O.tube, 8, 28);
  rsq.hoops = { mats: [O.color, O.next].map(c => new THREE.MeshBasicMaterial({ color: c, fog: false })), list: [] };
  for (let i = 0; i < O.max; i++) { const q = new THREE.Mesh(geo, rsq.hoops.mats[1]); q.visible = false; q.userData.noSolid = q.userData.noShatter = true; scene.add(q); rsq.hoops.list.push(q); }
  return rsq.hoops;
  });
}
function rsqHoopsHide() { if (rsq.hoops) for (const q of rsq.hoops.list) q.visible = false; }
function rsqHoopsFrame(m) {
  const k = m.k, w = m.way, r = k.rows[k.i], on = !!w && k.phase === "do" && w.i < w.pts.length && !!w.pts.length && r.key === w.key;
  if (!on) { rsqHoopsHide(); return; }
  const Q = rsqHoopsBuild(), P = w.pts;
  Q.list.forEach((q, i) => {
    q.visible = i >= w.i && i < P.length; if (!q.visible) return;
    const p = P[i], a = i ? P[i - 1] : { x: w.x0, z: w.z0 };
    q.position.set(p.x, p.y, p.z); q.rotation.set(0, Math.atan2(p.x - a.x, p.z - a.z), 0);
    q.material = Q.mats[i === w.i ? 0 : 1]; q.scale.setScalar(i === w.i ? 1 + 0.08 * Math.sin(state.gameT * 5) : 0.8);
  });
}
// THE LEAD (rsqLate, on the frame's own camera). The hoop he is to tap is drawn where the ring is: when its place in the
// world is not whole in the clear part of the glass -- under a button, the strip or the dials, off to a side, behind him
// -- it is drawn INSIDE the ring instead, over everything, facing him, and the hoops after it wait. Sent, it eases to its
// place. Any ring moved from its thing (a hoop, a spot to go back to, the pad) carries an arrow in the flare's colour: that way
const rsqLd = { on: false, u: 0, arrow: null, p: new THREE.Vector3(), q: new THREE.Quaternion(), s: 1, w: null };
function rsqArrow() {
  if (rsqLd.arrow) return rsqLd.arrow;
  return vkQuiet(0, () => {
    const g = new THREE.Group(), S = (k) => { const h = new THREE.Shape(); [[1, 0], [0.05, 0.95], [0.05, 0.42], [-0.9, 0.42], [-0.9, -0.42], [0.05, -0.42], [0.05, -0.95]].forEach((q, i) => h[i ? "lineTo" : "moveTo"](q[0] * k, q[1] * k)); return new THREE.ShapeGeometry(h); };
    [[RSQ.lead.edge, 1.28], [RSQ.flare.color, 1]].forEach(([c, k], i) => { const q = new THREE.Mesh(S(k), new THREE.MeshBasicMaterial({ color: c, fog: false, depthTest: false, depthWrite: false, transparent: true, side: THREE.DoubleSide })); q.renderOrder = 41 + i; q.userData.noSolid = q.userData.noShatter = true; g.add(q); });
    g.visible = false; scene.add(g); return rsqLd.arrow = g;
  });
}
function rsqLeadHide() { if (rsqLd.arrow) rsqLd.arrow.visible = false; rsqLd.on = false; rsqLd.u = 0; rsqLd.w = rsqLd.t = null; if (rsq.hoops) rsq.hoops.mats[0].depthTest = true; }
// is a box (px) on the ring he is to tap? (the giant robot's pointer keeps off it: titan.js)
function rsqRingAt(x0, y0, x1, y1) { const t = rsqLd.t; return !!t && Math.hypot(Math.max(x0 - t.x, 0, t.x - x1), Math.max(y0 - t.y, 0, t.y - y1)) < t.r * 1.15; }
// a point `d` m out through the glass at (x, y) px; and a metre's size there in px
function rsqOut(x, y, d, out) { out.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2, 0.5).unproject(camera).sub(camera.position).normalize(); const c = camera.getWorldDirection(rsqW).dot(out); return out.multiplyScalar(d / c).add(camera.position); }
function rsqPxM(d) { return innerHeight / 2 / Math.tan(camera.fov * DEG / 2) / d; }
function rsqLead(m) {
  const L = RSQ.lead, k = m.k, r = k.rows[k.i], w = m.way, leg = !!w && w.key === r.key && k.phase === "do" && w.i < w.pts.length;
  camera.updateMatrixWorld();
  const ts = k.phase === "do" && !m.kitWait && !m.on && r.targets ? r.targets(m) : RSQ_NONE, t = ts.find(q => !q.off), sent = !!m.wantP || (leg && w.go);
  rsqLd.t = t || null;
  // the hoop
  const h = leg && rsq.hoops ? rsq.hoops.list[w.i] : null; let lead = false;
  if (h && t) {
    const R = rsqRect(), P = w.pts[w.i], O = RSQ.hoop; rsqV.set(P.x, P.y, P.z).project(camera); const x = (rsqV.x + 1) / 2 * innerWidth, y = (1 - rsqV.y) / 2 * innerHeight, front = rsqV.z < 1;
    const d = Math.max(1, rsqW.set(P.x, P.y, P.z).sub(camera.position).dot(camera.getWorldDirection(rsqU))), rad = (O.r * 1.08 + O.tube) * rsqPxM(d);
    lead = !sent && !(front && x - rad >= R.x0 && x + rad <= R.x1 && y - rad >= R.y0 && y + rad <= R.y1);
    if (rsqLd.w !== P) { rsqLd.w = P; rsqLd.u = 0; }
    rsqLd.u = lead ? 1 : sent ? Math.max(0, rsqLd.u - 1 / (L.ease * 60)) : 0;   // (it eases only once he has sent himself: until then it is in his ring or in its place)
    if (rsqLd.u > 0) { rsqOut(t.x, t.y, L.at, rsqLd.p); rsqLd.q.copy(camera.quaternion); rsqLd.s = L.hoop / ((O.r + O.tube) * rsqPxM(L.at)); }
    if (rsqLd.u > 0) { const e = smoothstep(0, 1, rsqLd.u); h.position.lerp(rsqLd.p, e); h.quaternion.slerp(rsqLd.q, e); h.scale.setScalar(h.scale.x + (rsqLd.s - h.scale.x) * e); }
    // the hoops after it: only where the first is in its own place, and each only where it is in the clear itself
    for (let i = w.i + 1; i < Math.min(w.pts.length, rsq.hoops.list.length); i++) { const q = rsq.hoops.list[i], z = rsqV.copy(q.position).project(camera), a = (z.x + 1) / 2 * innerWidth, b = (1 - z.y) / 2 * innerHeight; if (lead || !(z.z < 1) || a < R.x0 || a > R.x1 || b < R.y0 || b > R.y1) q.visible = false; }
  } else { rsqLd.u = 0; rsqLd.w = null; }
  rsqLd.on = lead; if (rsq.hoops) { const M = rsq.hoops.mats[0]; M.depthTest = !lead; M.transparent = lead; if (h) h.renderOrder = lead ? 40 : 0; }
  // the arrow
  const on = !!t && !sent && !m.gl && t.off2 > L.off;
  if (on) { const A = rsqArrow(), n = L.nudge * Math.sin(state.gameT * L.rate); rsqOut(t.x + t.ux * n, t.y + t.uy * n, L.at, A.position); A.quaternion.copy(camera.quaternion); A.rotateZ(Math.atan2(-t.uy, t.ux)); A.scale.setScalar(L.arrow / rsqPxM(L.at)); A.visible = true; }
  else if (rsqLd.arrow) rsqLd.arrow.visible = false;
}
// a leg's height kept over anything solid on it, and over the ground
function rsqClearY(a, b, y, ground) {
  const L = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.ceil(L / RSQ.hoop.look));
  for (let i = 0; i <= n; i++) {
    const x = a.x + (b.x - a.x) * i / n, z = a.z + (b.z - a.z) * i / n;
    y = Math.max(y, ground(x, z) + RSQ.hoop.agl);
    for (let t = 0; t < 20 && solidQuery(x, y, z, vehSolidR() + RSQ.hoop.clear, vehSolidClass(), y - TUNE.gearHeight); t++) y += RSQ.hoop.look;
  }
  return y;
}

// ---- the camera -----------------------------------------------------------------------------------------------------------------
const rsqOP = new THREE.Vector3(), rsqOQ = new THREE.Quaternion(), rsqM4Q = new THREE.Quaternion();   // the shot it eases from
// (v278) a shot still easing is, from here on, the picture he has now: the next ease, or the way back to his camera, starts there
function rsqShotSettle() { if (rsq.ease < 1) { const u = smoothstep(0, 1, rsq.ease); rsq.sP.lerpVectors(rsqOP, rsqV.copy(rsq.sP), u); rsq.sQ.copy(rsqM4Q.copy(rsqOQ).slerp(rsq.sQ, u)); rsq.ease = 1; } }
// the sky's gold gates (landmarks.js) are not for a rescue's pictures: away in every shot, and all through one on the ground
function rsqNoGates() { return dcShotOn() || rsqShotOn() || (rsqOn() && !!rsq.m.def.ground); }
function rsqShotOn() { return rsq.camU > 0.02 || (!!rsq.m && rsq.m.on && !state.exploding); }
// (v281) the same, worked out at once, for a shot whose points lie far apart ALONG the view (`deep`: near his boat, far to the
// rocks): mkFit steps toward the answer and runs away there. Each edge of the picture is a plane through the camera, so the
// nearest place that has every point inside all four is found directly.
function rsqFitDeep(fwd, pts, rc, pos, look) {
  const tv = Math.tan(camera.fov * DEG / 2), th = tv * camera.aspect, R = new THREE.Vector3().crossVectors(fwd, rsqV.set(0, 1, 0)).normalize(), U = new THREE.Vector3().crossVectors(R, fwd).normalize();
  const side = (ax, l, h) => { let A = Infinity, B = -Infinity; for (const p of pts) { const c = p.dot(ax), z = p.dot(fwd); A = Math.min(A, c - l * z); B = Math.max(B, c - h * z); } return { A, B, l, h, z: (A - B) / (h - l) }; };
  const X = side(R, rc.x0 * th, rc.x1 * th), Y = side(U, rc.y0 * tv, rc.y1 * tv), z = Math.min(X.z, Y.z), at = (Q) => (Q.A + Q.l * z + Q.B + Q.h * z) / 2;
  pos.set(0, 0, 0).addScaledVector(R, at(X)).addScaledVector(U, at(Y)).addScaledVector(fwd, z); look.copy(pos).add(fwd);
}
function rsqShotFit(S) {
  const R = rsqRect(), p = RSQ.cam.pad, W = innerWidth, H = innerHeight;
  const rc = { x0: (R.x0 + p) / W * 2 - 1, x1: (R.x1 - p) / W * 2 - 1, y0: 1 - (R.y1 - p) / H * 2, y1: 1 - (R.y0 + p) / H * 2 };
  if (S.deep) rsqFitDeep(S.fwd, S.pts, rc, rsq.sP, rsq.sL); else mkFit(S.fwd, rsqV.set(0, 1, 0), S.pts, rc, rsq.sP, rsq.sL);
  rsqM4.lookAt(rsq.sP, rsq.sL, rsqV.set(0, 1, 0)); rsq.sQ.setFromRotationMatrix(rsqM4);
}
// (v281) between the chase and a `deep` shot, which looks at him from ahead: a straight line runs past him and he leaves the
// picture. The camera goes ROUND him instead, and he moves across the picture straight from his place in one to his place in the other.
const rsqSW = { v: [new THREE.Vector3(), new THREE.Vector3()], k: [new THREE.Quaternion(), new THREE.Quaternion()], d: new THREE.Vector3(), f: new THREE.Vector3(0, 0, -1), up: new THREE.Vector3(0, 1, 0), at: new THREE.Vector3(), q: new THREE.Quaternion(), q2: new THREE.Quaternion(), o2: new THREE.Quaternion() };
function rsqAimAt(pos, d, out) { rsqM4.lookAt(pos, rsqSW.at, rsqSW.up); return out.setFromRotationMatrix(rsqM4).multiply(rsqSW.q.setFromUnitVectors(rsqSW.f, d).invert()); }   // looking from `pos` so that he is seen along `d`
function rsqSwing(e) {
  const W = rsqSW, E = [[rsq.bP, rsq.bQ], [rsq.sP, rsq.sQ]]; W.at.set(state.x, state.y + 1, state.z);
  E.forEach(([p, q], i) => { W.v[i].subVectors(W.at, p).normalize().applyQuaternion(W.o2.copy(q).invert()); W.k[i].copy(rsqAimAt(p, W.v[i], W.q2).invert()).multiply(q); });
  const a = Math.atan2(rsq.bP.x - W.at.x, rsq.bP.z - W.at.z), r = Math.hypot(rsq.bP.x - W.at.x, rsq.bP.z - W.at.z), b = Math.atan2(rsq.sP.x - W.at.x, rsq.sP.z - W.at.z), R = Math.hypot(rsq.sP.x - W.at.x, rsq.sP.z - W.at.z);
  const t = a + wrapPi(b - a) * e, l = r + (R - r) * e;
  camera.position.set(W.at.x + Math.sin(t) * l, rsq.bP.y + (rsq.sP.y - rsq.bP.y) * e, W.at.z + Math.cos(t) * l);
  rsqAimAt(camera.position, W.d.lerpVectors(W.v[0], W.v[1], e).normalize(), camera.quaternion).multiply(W.k[0].slerp(W.k[1], e));
}
// applyCamera's first line (vehicle.js): the station's shot eased over the camera he has. true: it has set the camera
function rsqCamera(dt) {
  if (rsq.inCam) return false;
  const m = rsq.m, want = !!m && !state.exploding && (m.on || (m.k.phase === "pay" && !!m.payShot));
  if (state.exploding) rsq.camU = 0;
  if (!want) rsqShotSettle();
  if (!want && rsq.camU <= 0) return false;
  const key = innerWidth + "x" + innerHeight + (m && m.payShot ? "p" : "") + (m && m.shotN || "");
  if (want && (!rsq.shot || (rsq.shotKey !== key && !state.touching))) { const S = m.def.shot(m); if (S) { const cut = !!rsq.shot && rsq.camU >= 1; if (cut) { rsqShotSettle(); rsqOP.copy(rsq.sP); rsqOQ.copy(rsq.sQ); } rsqShotFit(S); rsq.shot = S; rsq.deep = !!S.deep; rsq.shotKey = key; rsq.ease = cut ? 0 : 1; } }
  if (rsq.camU <= 0) { rsq.bP.copy(camera.position); rsq.bQ.copy(camera.quaternion); }
  rsq.camU = clamp(rsq.camU + (want ? dt : -dt) / (rsq.deep ? RSQ.cam.swing : RSQ.cam.t), 0, 1);
  // the vehicle's own camera goes on underneath, from where it was
  camera.position.copy(rsq.bP); camera.quaternion.copy(rsq.bQ);
  rsq.inCam = true; try { applyCamera(dt); } finally { rsq.inCam = false; }
  rsq.bP.copy(camera.position); rsq.bQ.copy(camera.quaternion);
  const e = smoothstep(0, 1, rsq.camU);
  if (rsq.deep && rsq.camU < 1) rsqSwing(e); else { camera.position.lerpVectors(rsq.bP, rsq.sP, e); camera.quaternion.copy(rsq.bQ).slerp(rsq.sQ, e); }
  // (v278) from one shot to the next (the payoff's wider one): eased, never a cut
  if (rsq.ease < 1) { rsq.ease = Math.min(1, rsq.ease + dt / RSQ.cam.t); const u = smoothstep(0, 1, rsq.ease); camera.position.lerpVectors(rsqOP, rsq.sP, u); camera.quaternion.copy(rsqOQ).slerp(rsq.sQ, u); }
  camera.up.set(0, 1, 0);
  camera.updateMatrixWorld();
  return true;
}

// ---- every frame -------------------------------------------------------------------------------------------------------------------
// (setpieces.js updateSetpieces: before the vehicle moves)
function rsqTick(dt) {
  const L = rsqDefsNow();
  if (rsq.m && !L.includes(rsq.m.def)) rsqEnd("left");
  if (rsq.after && !L.includes(rsq.after.def)) rsqAfterEnd();
  if (rsq.wd !== L) { for (const d of rsq.wd) if (!L.includes(d)) d.world(false); rsq.wd = L; }   // (v278) his truck in a race is not in its rescue's world: its mud and bus go too
  if (!L.length) { rsq.radio = false; return; }
  if (menuOpen()) return;   // (nothing built or put out behind the cards)
  for (const d of L) { d.build(); d.world(true); }
  if (rsq.after) { const a = rsq.after; a.t += dt; a.def.frame(a, dt); if (a.def.far(a)) rsqAfterEnd(); }
  rsqRadioAsk(L, dt);
  const m = rsq.m;
  if (!m) {
    if (rsq.off || state.phase !== "AIRBORNE" && L[0].kind === "heli" || state.exploding || !L.some(d => d.free() && !d.playing())) return;
    rsq.wait -= dt;
    if (rsq.wait <= 0) {
      const d = rsqNext(), s = rsqCan(d); if (s) { rsqCall(d, s); return; }
      // the one whose turn it is has nowhere to start for `other` s: another that can has the turn (called `readyT` s later, its lines ready)
      if (L.length > 1 && rsq.wait < -RSQ.other && rsqNext(q => q !== d && rsqMay(q))) rsq.wait = -RSQ.other + RSQ.readyT;
    }
    return;
  }
  const D = m.def;
  m.t += dt;
  if (state.exploding) { if (!m.bang) { m.bang = true; m.gl = null; rsq.own = false; rsq.touch = null; rsqStationOff(m); D.bang(m); rsqLog("bang"); } D.frame(m, dt); return; }
  m.bang = false;
  rsqTouchFrame(m); rsqMove(m, dt);
  const d = Math.hypot(m.site.x - state.x, m.site.z - state.z);
  if (m.call) {
    if (D.playing() && !m.forced) { rsqEnd("ignored"); return; }   // (he has gone to play at something of his own: never forced)
    const J = rsqT(m, "joinD");
    if (d < m.d0 - J && !D.busy()) rsqJoin(m);
    else if (m.t > RSQ.callT || d > m.d0 + J * 2) { rsqEnd("ignored"); return; }
  } else {
    if (D.lost && D.lost(m)) { rsqEnd("left"); return; }   // (v281: put somewhere far with a thing on his line)
    // flown away from what the step is about: quietly over
    const w = m.way, p = w && w.i < w.pts.length ? w.pts[w.i] : D.station(m), g = Math.hypot(p.x - state.x, p.z - state.z), key = m.k.i + "/" + (w ? w.i : 0);
    if (key !== m.nearKey) { m.nearKey = key; m.near = g; } m.near = Math.min(m.near, g);
    if (g > m.near + rsqT(m, "away")) { rsqEnd("away"); return; }
    // left alone: the clock stands still while the help is flying him, or the rescue would end under its own help
    const helped = !!m.gl || !!m.wantP || (!!w && w.go && w.help);
    m.quietT = helped || m.k.idle < (m.idle0 || 0) ? 0 : (m.quietT || 0) + dt; m.idle0 = m.k.idle;
    if (m.quietT > RSQ.quiet) { rsqEnd("quiet"); return; }
  }
  if (m.way && !m.way.key) { m.way.key = m.k.rows[m.k.i].key; m.way.x0 = state.x; m.way.z0 = state.z; }
  const pay0 = m.k.phase;
  mkFrame(m, m.k, dt);
  if (m.way && !m.way.key) { m.way.key = m.k.rows[m.k.i].key; m.way.x0 = state.x; m.way.z0 = state.z; }
  if (pay0 === "do" && m.k.phase === "pay") { rsqDing(); rsqLog("step"); }
  D.frame(m, dt);
  if (m.call) rsqFlareFrame(m, D.flareAt(m)); else rsqFlareHide();
  rsqHoopsFrame(m);
  if (m.k.fin) { m.fin = true; rsqEnd("done"); }
}
function rsqDing() { synthBlip("triangle", 1047, 1047, 0.12, 0.14, 0); synthBlip("triangle", 1568, 1568, 0.2, 0.14, 0.09); }
// a pull is his to make: the vehicle's own lit buttons (def.dim, `el` names) step back while it is asked; they still work
function rsqDim(ids) { const key = ids ? ids.join() : ""; if (key === rsq.dim) return; for (const id of (rsq.dim || "").split(",")) if (id && el[id]) el[id].classList.remove("rsqDim"); rsq.dim = key; if (ids) for (const id of ids) if (el[id]) el[id].classList.add("rsqDim"); }
// (flight.js framePicture's end: the frame's camera is set, and the birds are placed) the kit's overlay, and the seat's frame put away for the shot
function rsqLate() {
  const m = rsq.m, on = !!m && !m.bang && !state.exploding && !menuOpen();
  if (on) { if (rsqOver(m)) { m.noStrip = true; if (mk.stripOn) mkHide(); } m.kitWait = m.on && rsq.camU < 1; mkDraw(m, m.k, state.gameT); rsq.drawn = true; rsqLead(m); if (m.def.late) m.def.late(m); }
  else if (rsq.drawn) { mkHide(); rsq.drawn = false; rsqLeadHide(); }
  rsqDim(on && m.on && m.k.phase === "do" && m.k.rows[m.k.i].gesture === "drag" ? m.def.dim : null);
  if (rsqShotOn()) birdMesh.visible = false;   // (a bird close by the shot is a black shard over the picture)
  const hud = rsqShotOn();
  if (hud || rsq.hud) { el.hud.classList.toggle("chase", state.viewChase || hud); rsq.hud = hud; }
}
