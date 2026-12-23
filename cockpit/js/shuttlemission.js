"use strict";
// ---------------------------------------------------------------------------
// WORKING RULES -- THE SPACE SHUTTLE'S MISSIONS (v236: the framework, and the first: the satellite).
//
// A mission is a few steps in orbit, aimed and never timed against him, with one big payoff, and the house always
// takes him home from any step of it. It is a sub-state of the shuttle's `orbit` (sh.m), never a phase of its own:
// shHomeCan stays true on every frame, so the house works at every step with nothing added.
//
// THE FRAMEWORK. Each mission registers once (shmRegister) with what it does at each hook; shuttle.js calls the
// hooks and nothing else of it:
//   shmBegin   the coast becomes orbit: HIS mission begins (v238) -- the one whose card he touched on the mission screen
//              (shmChoose: stored as lp.mission, read back on load by shmLoadChoice, and NOT cleared by shReset/shmReset:
//              it is his choice, like the vehicle). None valid (a harness flight that skips the screens, a key since
//              renamed or removed): the first registered, the satellite (shmDefault). Begun here, in orbit, so a bang on
//              the climb begins nothing. (v236-v237 drew one from the pool, never the same twice running; the parent's
//              brief of 2026-12-07 made it his choice. v237's lp.lastMission, its last DRAW, is removed on load, never read.)
//   shmFrame   every frame of his flight (sh.m holds the mission's state)
//   shmDragMine  true while his drag is the mission's (the ship's look then HOLDS: it neither turns nor settles)
//   shmSkip    the house pressed (after shHomeCan): the mission hands back at once; the way home never waits for it
//   shmReset   shReset: nothing of any mission left drawn or sounding (the LEAVE row `shuttle`); his choice stays
//   shmCards   (v238) the mission screen's cards, one per registered mission, its picture the spec's `card` (an inline
//              svg in the palette, no text): a new mission adds its card by adding its row
//   shmPose / shmCamChase / shmSeatCam / shmAftView   the model, the chase camera's framing, the seat
// One pool, its members the registered missions (kind "event": the three rules are asked of it), its policy (v238)
// "chosen": never drawn -- he picks it on its card. Everything is built on the missions' own random stream (shmRnd): the
// page's stream, the game's rnd() and the shuttle's shRnd see none.
// `shm.off` is a HARNESS-ONLY switch (no code under cockpit/ sets it): a flight with no mission, to compare against.
//
// THE SATELLITE (mission a): rebuilt long in v239 -- ten steps on the mission kit (missionkit.js), written out at its
// own section below. THE DOCK (mission b): rebuilt in v240 as twelve brisk steps on the kit, written out at its own section below.
// THE TELESCOPE (mission c, v241): fix the space telescope on a spacewalk, ten brisk steps on the kit, its own section
// below. THE RESCUE (mission d, v242): rescue the tumbling satellite -- the jetpack astronaut flies over, his finger
// circles to match its spin, the probe captures it, plugs wake it, then home in the bay or a boost to a star (his choice
// of two pictures); its own section below. The two with someone living in them (the astronaut: tethered, never solid,
// never left outside).
// THE CAMERAS fit what he needs into the part of the screen he can see (between the dash and the brow, inside the
// pillars, clear of the buttons and -- v239 -- of the kit's strip and sight), each looking along a line fixed in the
// ship's frame as its mission began: a ship he turned before never swings the shot.
// ---------------------------------------------------------------------------
const SHM = TUNE.shuttle.mission;
const SHM_MISSIONS = {};
const shm = { off: false, forced: null, chosen: null, camW: 0, lastSpot: -1, lastStart: -1, built: null, stationHid: false };
let shmSeed = 236236;
function shmRnd() { shmSeed = (shmSeed * 1664525 + 1013904223) >>> 0; return shmSeed / 4294967296; }
function shmSeeded(fn) {
  const R = Math.random;
  Math.random = shmRnd;
  try { return fn(); } finally { Math.random = R; }
}
// a mission: { start(m), frame(m, dt), skip(m), reset(), pose(m, g, seat), cam(m) -> weight, aft(m) -> bool,
//              dragMine(m), ensure(), model(root, s) }
function shmRegister(key, spec) { SHM_MISSIONS[key] = spec; return spec; }
function shmMission() { return sh.m ? SHM_MISSIONS[sh.m.key] : null; }

// (v238) his choice: valid only while a mission of that name is registered
// (v244) and the big flight's card ("big"), which strings acts together and is no mission of its own
function shmValid(key) { return typeof key === "string" && (key === SHB_KEY || Object.prototype.hasOwnProperty.call(SHM_MISSIONS, key)); }
function shmDefault() { return Object.keys(SHM_MISSIONS)[0] || null; }
// the card's own step (input.js): STORE, then CHOOSE -- the card spawns after (A1)
function shmChoose(key) {
  if (!shmValid(key)) return false;
  try { localStorage.setItem("lp.mission", key); } catch (err) {}
  shm.chosen = key;
  return true;
}
// on load, and on every relaunch's restore (main.js lpRestoreChoice): his stored card, if it is still a mission; v237's
// last DRAW is not his choice, and goes
function shmLoadChoice() {
  let k = null;
  try { k = localStorage.getItem("lp.mission"); localStorage.removeItem("lp.lastMission"); } catch (err) {}
  shm.chosen = shmValid(k) ? k : null;
  return shm.chosen;
}
// the airport nearest the launch pad: where a mission card starts him from (paired as spawnAtAirport pairs it). It is the
// runway the way home has always found from every orbit he can reach (shPickRunway, untouched: shuttle_picker_checks SP9)
function shmPadAirport() {
  const p = (typeof heavyPad === "function" && heavyPad()) || { x: TUNE.launchSite.x, z: TUNE.launchSite.z };
  let idx = 0, best = Infinity;
  for (let i = 0; i < AIRPORTS.length; i++) { const d = Math.hypot(p.x, p.z - AIRPORTS[i].cz); if (d < best) { best = d; idx = i; } }
  return idx;
}
// the mission screen's cards (index.html #screenMission), rebuilt from the registry: one per mission, its picture its
// spec's `card`, his choice lit (`sel`), and nothing else (as the direction screen). Called on load and each time it opens.
function shmCards() {
  const scr = document.getElementById("screenMission");
  if (!scr) return 0;
  for (const c of [...scr.querySelectorAll(".missionCard")]) c.remove();
  let n = 0;
  for (const key of Object.keys(SHM_MISSIONS)) {
    const b = document.createElement("button");
    b.className = "card missionCard";
    b.dataset.m = key;
    if (SHM_MISSIONS[key].card) b.innerHTML = SHM_MISSIONS[key].card;
    b.classList.toggle("sel", key === shm.chosen);
    scr.appendChild(b);
    n++;
  }
  // (v244) the big flight's card, after the acts': several act pictures together on one dotted way
  { const b = document.createElement("button"); b.className = "card missionCard"; b.dataset.m = SHB_KEY; b.innerHTML = SHB_CARD; b.classList.toggle("sel", shm.chosen === SHB_KEY); scr.appendChild(b); n++; }
  scr.dataset.n = String(n);   // (index.html: three cards lay out in one row, four two to a row, five three to a row)
  return n;
}

function shmBegin() {
  if (shm.off || !shActive() || sh.m) return;
  const key = shm.forced || (shmValid(shm.chosen) ? shm.chosen : shmDefault());
  shm.forced = null;
  if (key === SHB_KEY) { shmBigBegin(); return; }   // (v244) the big flight: its first act begins now, as a card's would
  if (!key || !SHM_MISSIONS[key]) return;
  shmStartAct(key);
}
// an act begun through its own entry (its spec's start), on its card or (v244) in the big flight
function shmStartAct(key) {
  sh.m = { key, step: "", t: 0, T: 0, skipped: false };
  SHM_MISSIONS[key].start(sh.m);
  flags.shmBegins = (flags.shmBegins || 0) + 1;
  flags.shmLast = key;
}
// the pool's door in (eventpool.js evpForce): in orbit with none on, it begins now; otherwise the next orbit's (the
// harness's only; his choice is untouched)
function shmForce(key) {
  if (shActive() && sh.phase === "orbit" && !sh.m && !shm.off) { shm.forced = key; shmBegin(); return; }
  shm.forced = key;
}
function shmFrame(dt) {
  const M0 = shmMission();
  if (M0) { sh.m.T += dt; M0.frame(sh.m, dt); }
  shmBigFrame(dt);   // (v244) the big flight between its acts (it may begin the next act: asked again below)
  const M = shmMission();
  // the chase camera's weight toward the mission's framing, eased both ways (no mission: none)
  const want = M && !sh.m.skipped ? M.cam(sh.m) : 0;
  shm.camW = clamp(shm.camW + Math.sign(want - shm.camW) * dt / SHM.cam.blend, 0, 1);
  if (Math.abs(want - shm.camW) < dt / SHM.cam.blend) shm.camW = want;
}
// (v239, A1) the doors: a mission's own hook (the satellite's: his hold opens them), or null -- the orbit's clock, as
// every flight's were before (the dock's and a mission-off flight's, frame-identical)
function shmDoors() { const M = shmMission(); return M && M.doors && !sh.m.skipped ? M.doors(sh.m) : null; }
function shmDragMine() { const M = shmMission(); return !!(M && M.dragMine(sh.m)) || shmBigDragMine(); }
// (v240, A1) the act's camera never moves under his finger: the chase camera's easing held while it says so
function shmCamHeld() { const M = shmMission(); return !!(M && M.camHeld && !sh.m.skipped && M.camHeld(sh.m)) || shmBigCamHeld(); }
// the house steady (shown, not pulsing) while the mission asks for his eyes elsewhere (shuttle.js sets data-calm)
function shmHouseCalm() { const M = shmMission(); return !!(M && !sh.m.skipped && M.houseCalm && M.houseCalm(sh.m)) || shmBigHouseCalm(); }
function shmSkip() {
  const big = shb.on;
  shmBigOff();   // (v244) the big flight's own things gone that frame
  // (the v244 review) in a big flight the house takes everything of every act away at once -- the act on, the one just
  // over, all of it: nothing left floating or standing on his ship on the way home
  if (big) {
    if (sh.m && SHM_MISSIONS[sh.m.key] && !sh.m.skipped) { SHM_MISSIONS[sh.m.key].skip(sh.m); sh.m.skipped = true; flags.shmSkips = (flags.shmSkips || 0) + 1; }
    for (const k in SHM_MISSIONS) SHM_MISSIONS[k].reset();
    sh.m = null;
    return;
  }
  const M = shmMission();
  if (!M || sh.m.skipped) return;
  M.skip(sh.m);
  sh.m.skipped = true;
  flags.shmSkips = (flags.shmSkips || 0) + 1;
}
function shmReset() {
  shmBigOff();   // (v244) first: its hold on the kit cleared, so every act's own reset hides the kit
  for (const k in SHM_MISSIONS) SHM_MISSIONS[k].reset();
  sh.m = null;
  shm.camW = 0;
  shm.forced = null;
  if (el.skipBtn) el.skipBtn.removeAttribute("data-calm");
  shmBodies(false);
}
function shmEnsure() {
  if (shm.built) return;
  shm.built = shmSeeded(() => { const B = {}; for (const k in SHM_MISSIONS) B[k] = SHM_MISSIONS[k].ensure(); return B; });
}
// the vehicle model's own parts (the arm): built with every model, on the missions' stream
function shmBuildModel(root, s) {
  shmEnsure();
  shmSeeded(() => { for (const k in SHM_MISSIONS) if (SHM_MISSIONS[k].model) SHM_MISSIONS[k].model(root, s); });
}
// called by shPoseModel every frame, in pieces too (all of a mission's world things are hidden with him)
function shmPose(g, seat) {
  for (const k in SHM_MISSIONS) SHM_MISSIONS[k].pose(sh.m && sh.m.key === k ? sh.m : null, g, seat);
  shmBigPose();   // (v244) the big flight's things: none in pieces
  shmBodies(shmAftView() || (!!state.viewChase && shm.camW > 0));   // (the mission camera he is looking through)
}
// (A-6, v236 round 2) the Moon and Mars, out past the fog, are a dark navy disc on the stars: the mission's cameras turn
// up and back where they hang, so while one is on they are not drawn (nothing of them is used out here; put back after)
function shmBodies(hide) {
  if (shm.bodiesHidden === hide) return;
  shm.bodiesHidden = hide;
  for (const b of BODIES) if (!b.dock && b.mesh) b.mesh.visible = !hide;
}
function shmAftView() {
  const M = shmMission();
  return !!(M && !state.viewChase && !state.exploding && M.aft(sh.m));
}
// the orbit's chase camera: its offset (`what` "off") and its look (`what` "look") from him, eased toward the mission's
const shmCamV = new THREE.Vector3();
// (v240 r2, the critic: the station began under the strip) the dock's first step framed from its first frame: the act's
// camera cut to over its first `cutIn` s (no finger down, nothing he is doing moves) -- shuttle.js asks
// (v240 r3, the law-reviewer: a finger already down as orbit begins -- carried in from the flight, not his act's -- does not
// hold the cut back)
// (v241) and the telescope's, the same way; (v242) and the rescue's
function shmCamCut() { const m = sh.m; return !!(m && (m.key === "dock" || m.key === "telescope" || m.key === "rescue" || m.key === "jetride") && !m.skipped && m.step !== "home" && m.k && m.k.i === 0 && m.T < (m.key === "dock" ? SHD.cam.cutIn : m.key === "rescue" ? SHM.rescue.cam.cutIn : SHT.cam.cutIn) && (!state.touching || m.carried)); }
// (v244, the reach) the act's camera not yet come to its framing, for its targets: further than `settle` (raw m) or, until
// the step's targets are first drawn, than `reach.settleK` of its own distance to what it looks at -- a close framing's
// half metre was a whole touch radius on the screen, and a finger down then held it there, a target under the dials.
// (Once drawn in a step they stay drawn while it is within `settle`: a target never blinks out under his finger.)
function shmCamFar(m, settle) {
  if (m.camOff > settle) return true;
  const k = m.k;
  if (k && m.tsShownI === k.i) return false;
  const D = m.tP && m.tL ? m.tP.distanceTo(m.tL) / shScale() : Infinity;
  if (m.camOff > MK.reach.settleK * D) return true;
  if (k) m.tsShownI = k.i;
  return false;
}
// (v244 r2, the review) nothing of a step drawn for him -- its targets, its cue, the ring he slides the satellite into --
// while its camera is still coming (shmCamFar): a cue drawn as the camera came round lay under the dials for a second
function shmKitWait(m, settle) { const k = m.k; return !!(k && !k.fin && k.phase === "do" && m.step !== "home" && shmCamFar(m, settle)); }
// (v244) the camera all but come, for a reframe: the act's own and, in chase, the chase view's ease after it, within
// `reach.refitK` of its distance (a camera still a few px short is not a step out of the rect)
function shmCamFarAll(m, settle) {
  const off = Math.max(m.camOff, state.viewChase && shm.camW > 0 ? (sh.camLag || 0) / shScale() : 0);
  const D = m.tP && m.tL ? m.tP.distanceTo(m.tL) / shScale() : Infinity;
  return off > settle || off > MK.reach.refitK * D;
}
// (v244, the reach) a step whose points have moved out of the safe rect since it was framed (a second wing, the next
// tool, a part that came round) is framed again -- only once its camera has come and with no finger down (the camera
// never moves under his finger), at most `reach.refits` times a step. A thing he carried and let go of is framed again
// at once, where he left it: the camera then eases between two framings that both hold it
function shmReachRefit(m, settle) {
  const k = m.k;
  if (!k || k.fin || k.phase !== "do" || m.step === "home" || m.skipped) return;
  if (m.reachI !== k.i) { m.reachI = k.i; m.reachN = 0; m.reachHeld = false; }
  if (state.touching) { if (!m.reachHeld) { const row = k.rows[k.i], c = row.cue ? row.cue(m, row.targets ? row.targets(m) : null) : null; m.reachHeld = !!(c && c.handle); } return; }
  if (m.reachHeld) { m.reachHeld = false; m.camKey = ""; return; }
  // (framed in the payoff of the step before, before this step's things were there to measure: framed again at once)
  if (m.reachFitI !== k.i) { m.camKey = ""; return; }
  if (shmCamFarAll(m, settle) || m.reachN >= MK.reach.refits) return;
  if (!mkReachOk(m, k)) { m.reachN++; m.camKey = ""; }
}
function shmCamChase(nose, v, what) {
  const M = shmMission();
  if (!M || shm.camW <= 0 || !M.chase) return;
  M.chase(sh.m, nose, shmCamV, what);
  v.lerp(shmCamV, smoothstep(0, 1, shm.camW));
}
// the seat, when the mission has its own window: the camera set, true
function shmSeatCam(dt) {
  const M = shmMission(), on = shmAftView();
  if (on !== !!shm.aftWas) { sh.seatInit = false; shm.aftWas = on; }   // (a cut, in and out)
  if (!on) return false;
  M.seat(sh.m, dt);
  return true;
}

// ===========================================================================================================
// THE SATELLITE (v239: REBUILT LONG -- ten steps on the mission kit, missionkit.js; it replaces v236's short one under
// the same key and card). The parent's brief, 2026-12-07: "hold to open the bay doors; tap one of three satellites;
// drag the arm's hand to it; arm-eye capture; drag up to lift it out (it sways, settles); tap each antenna to spring it
// out; drag along each solar wing to unroll it; hold to release; steer back into a safe ring; 3-2-1 and hold to light
// its booster, it climbs away and a picture arrives on the control screen."
//   1 doors     a finger down anywhere off the buttons: the doors creep open while it stays down, stop when he lets go,
//               never close again (a HOOK on this mission only, shmDoors: every other flight's doors are the clock's).
//               Payoff: sunlight sweeps the bay; three satellites stand in it.
//   2 choose    a tap on one -- the gold box, the blue one with the dish, the silver drum (all three from the first
//               play). It glows, the others dim; the arm rises over the bay.
//   3 reach     his drag moves the hand BY THE SCREEN (the dock's law: straight at it on the picture is straight at it);
//               a lifted finger leaves it where it is; within snapR of the pin it snaps down on to it (a clank).
//   4 capture   the SIGHT opens (a drawn round window, missionkit.js): his drag moves the target mark the way he drags;
//               inside the big circle it turns green and latches, and the snares twist shut by themselves (a clunk).
//   5 lift      his drag UP (along its way out, as the screen draws it) raises it with the finger; it sways and settles;
//               the drum, at the top, rolls out spinning.
//   6 antennas  a tap on each folded one (two; the dish's three) springs it out with a boing.
//   7 wings     his drag along each wing's line on the screen unrolls it under the finger, from wherever he lands; full,
//               it locks and lights. The drum: its skirt of cells drops, by a drag along the drum.
//   8 release   a finger held on the hand opens the snares while held; open, it floats free (the drum spinning).
//   9 back      his drag slides the SHIP (a drawn offset of the model: sh.P and sh.V never see it) into the ring behind;
//               inside, green, latched.
//  10 booster   a finger held on the satellite counts 3-2-1 (the launch's law: let go and it stands down, the next hold
//               starts from 3); the booster lights, it climbs away to a star, and the picture arrives on the bay's control
//               screen (the Earth as it sees it), a chime, the tenth star. The house pulses again; his drag turns the
//               ship again once he lifts or centres; the offset eases out; the cameras give the view back.
// His drag never turns the ship from step 1 to the tenth star (shmDragMine); the house stays shown and steady through
// all of it (houseCalm) and takes him home from any step; the next flight of this card starts at step 1. Nothing is
// timed against him and nothing fails (the kit's engine has no such transition); the help ladder finishes a step with
// him only after a minute of nothing.
// ===========================================================================================================
const SHMA = SHM.arm, SHS = SHM.sat;
const shmUp = new THREE.Vector3(0, 1, 0), shmZ = new THREE.Vector3(0, 0, 1);
const shmA = new THREE.Vector3(), shmB = new THREE.Vector3(), shmC = new THREE.Vector3(), shmD = new THREE.Vector3(), shmE = new THREE.Vector3();
const shmQ = new THREE.Quaternion(), shmQ2 = new THREE.Quaternion();
const shmPole = new THREE.Vector3().fromArray(SHMA.pole).normalize(), shmShoulder = new THREE.Vector3().fromArray(SHMA.shoulder), shmStow = new THREE.Vector3().fromArray(SHMA.stowTip);
const SHM_STEPS = ["doors", "choose", "reach", "capture", "lift", "antennas", "wings", "release", "back", "booster"];
const SHM_SAT_KINDS = ["gold", "dish", "drum"];
const shmBayV = SHS.bay.map(b => new THREE.Vector3().fromArray(b));
const shmTopV = new THREE.Vector3().fromArray(SHS.lift.top);
// the grapple pin of satellite i in the bay (raw)
function shmPin(i, out) { return out.copy(shmBayV[i]).addScaledVector(shmUp, SHS.grip); }
// raw (orbiter frame) -> world, as he is drawn this frame (or in the frame `q` if given) -- WITHOUT the drawn offset
function shmWorld(raw, out, q) { return out.copy(raw).multiplyScalar(shScale()).applyQuaternion(q || sh.Q).add(sh.P); }
// ... and WITH it: what rides in his bay moves with the ship he sees
const shmOffV = new THREE.Vector3(), shmRotV = new THREE.Vector3();
// (v240, A2) any mission's drawn offset (m.lat across, m.oy up, m.fore ahead): the one offset, the model's and what rides
// in his bay alike (shmDrawOff)
function shmShipW(raw, out) { const m = sh.m; if (m && m.dq) shmWorld(shmRotV.copy(raw).sub(shdPiv).applyQuaternion(m.dq).add(shdPiv), out); else shmWorld(raw, out); if (m && (m.lat || m.fore || m.oy)) out.add(shmOffV.set(m.lat || 0, m.oy || 0, -(m.fore || 0)).multiplyScalar(shScale()).applyQuaternion(sh.Q)); return out; }
// a cubic Bezier from a to d by way of b and c (the arm's paths, so it lifts clear of the bay before it moves along it)
function shmBez(a, b, c, d, u, out) {
  const k = 1 - u;
  return out.set(0, 0, 0).addScaledVector(a, k * k * k).addScaledVector(b, 3 * k * k * u).addScaledVector(c, 3 * k * u * u).addScaledVector(d, u * u * u);
}
// ---- the arm's pose: analytic two links, elbow always up, from the hand's end (raw) ----------------------------------
const shmIK = { el: new THREE.Vector3(), wr: new THREE.Vector3(), tip: new THREE.Vector3(), dU: new THREE.Vector3(), dL: new THREE.Vector3(), n: new THREE.Vector3(), err: 0 };
function shmArmPose(tip, poleV) {
  const L1 = SHMA.upper, L2 = SHMA.lower + SHMA.hand;
  const d = shmA.copy(tip).sub(shmShoulder);
  let dist = d.length();
  const dn = shmB.copy(d).divideScalar(Math.max(1e-6, dist));
  dist = clamp(dist, Math.abs(L1 - L2) + 0.05, L1 + L2 - 0.02);
  const a = Math.acos(clamp((L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist), -1, 1));
  const pole = poleV || shmPole, perp = shmC.copy(pole).addScaledVector(dn, -pole.dot(dn));
  if (perp.lengthSq() < 1e-6) perp.set(1, 0, 0).addScaledVector(dn, -dn.x);
  perp.normalize();
  shmIK.dU.copy(dn).multiplyScalar(Math.cos(a)).addScaledVector(perp, Math.sin(a)).normalize();
  shmIK.el.copy(shmShoulder).addScaledVector(shmIK.dU, L1);
  const reach = shmD.copy(shmShoulder).addScaledVector(dn, dist);
  shmIK.dL.copy(reach).sub(shmIK.el).normalize();
  shmIK.wr.copy(shmIK.el).addScaledVector(shmIK.dL, SHMA.lower);
  shmIK.tip.copy(shmIK.el).addScaledVector(shmIK.dL, L2);
  shmIK.err = shmIK.tip.distanceTo(tip);
  shmIK.n.crossVectors(shmIK.dU, shmIK.dL);
  if (shmIK.n.lengthSq() < 1e-6) shmIK.n.crossVectors(shmIK.dU, shmUp);
  if (shmIK.n.lengthSq() < 1e-6) shmIK.n.set(1, 0, 0);
  shmIK.n.normalize();
  return shmIK;
}
// the satellite's middle for a hand's end there (raw): `grip` under it
function shmHeldAt(tip, out) { return out.copy(tip).addScaledVector(shmUp, -SHS.grip); }
// the world size (game m) a sprite at `w` needs to be drawn `px` CSS px across by the camera now
function shmPxSize(w, px) {
  const d = Math.max(1e-3, camera.position.distanceTo(w));
  return px / innerHeight * 2 * d * Math.tan(camera.fov * DEG / 2);
}
// the screen (px) of a world point, as the camera drew the last frame; `off` behind it
const shmPxV = new THREE.Vector3();
function shmPx(w, out) {
  shmPxV.copy(w).project(camera);
  out.x = (shmPxV.x + 1) / 2 * innerWidth; out.y = (1 - shmPxV.y) / 2 * innerHeight; out.off = !(shmPxV.z < 1) || !isFinite(out.x) || !isFinite(out.y);
  return out;
}
const shmPxA = { x: 0, y: 0 }, shmPxB = { x: 0, y: 0 };
// a raw point's screen axis: where `from` and `to` (raw, in his ship) are drawn, and the unit and length between them
function shmAxis(from, to, out) {
  shmPx(shmShipW(from, shmD), shmPxA); shmPx(shmShipW(to, shmE), shmPxB);
  const dx = shmPxB.x - shmPxA.x, dy = shmPxB.y - shmPxA.y, L = Math.hypot(dx, dy);
  out.x0 = shmPxA.x; out.y0 = shmPxA.y; out.x1 = shmPxB.x; out.y1 = shmPxB.y; out.len = L; out.ux = L > 1e-6 ? dx / L : 0; out.uy = L > 1e-6 ? dy / L : 0;
  out.off = shmPxA.off || shmPxB.off;
  return out;
}

// ---- the satellites, as built: each part's place (raw m about its middle, +y up), for poses and targets ----------
// (v239 r2) Every one has three antennas, folded down its sides (left, right and the tail face). The gold box and the
// blue one under its dish: two wings (left and right). The silver drum: its skirt of cells instead of wings, in two
// halves (left and right), each dropped along the drum.
function shmSatParts(kind) {
  if (kind === "gold") {
    const w = SHS.gold.w / 2;
    return { half: SHS.gold.h / 2, ant: [{ at: [-w, 0.95, 0.72], out: [-1, 0, 0] }, { at: [w, 0.95, 0.72], out: [1, 0, 0] }, { at: [0, 0.95, w], out: [0, 0, 1] }], wings: [{ at: [-w, 0.05, -0.2], dir: -1 }, { at: [w, 0.05, -0.2], dir: 1 }] };
  }
  if (kind === "dish") {
    const w = SHS.dish.w / 2;
    return { half: SHS.dish.h / 2, ant: [{ at: [-w, 0.8, 0.62], out: [-1, 0, 0] }, { at: [w, 0.8, 0.62], out: [1, 0, 0] }, { at: [0, 0.8, w], out: [0, 0, 1] }], wings: [{ at: [-w, -0.05, -0.25], dir: -1 }, { at: [w, -0.05, -0.25], dir: 1 }] };
  }
  const r = SHS.drum.r;
  return { half: SHS.drum.h / 2, ant: [{ at: [-r, 0.95, 0], out: [-1, 0, 0] }, { at: [r, 0.95, 0], out: [1, 0, 0] }, { at: [0, 0.95, r], out: [0, 0, 1] }], skirt: true, wings: [{ skirt: true, dir: -1 }, { skirt: true, dir: 1 }] };
}
const SHM_SAT_PARTS = SHM_SAT_KINDS.map(shmSatParts);
// a folded antenna's middle (raw, about the satellite's middle): down its side from its root
function shmAntMid(a, out) { return out.fromArray(a.at).add(shmE.fromArray(a.out).multiplyScalar(0.08)).add(shmD.set(0, -SHS.antennas.len / 2, 0)); }

// ---- the mission's state --------------------------------------------------------------------------------------
function shmSatStart(m) {
  Object.assign(m, {
    step: "doors", t: 0, doors: 0, sel: -1, stageSel: 0, sweepT: -1,
    tip: shmStow.clone(), fingers: 0, held: false, armFrom: null, armT: 0, armDur: 1, armTo: null, stowed: true,
    hand: new THREE.Vector3(), box: null, J: [1, 0, 0, 1], snapped: false, snapFrom: null, snapT: -1,
    mark: [0, 0], captured: false, cap: 0,
    lift: 0, sway: 0, swayV: 0, swayZ: 0, swayZV: 0, spinT: -1, spin: 0,
    ant: [false, false, false], antT: [0, 0, 0], aClock: 0, aLastF: -9, aFrom: null, aT: 0,
    wing: [0, 0], wingJ: -1, wingLit: [0, 0],
    open: 0, free: null, lat: 0, fore: 0, inRing: false, popT: -1, offFrom: null, offT: 0, offDur: 1,
    counting: false, aCounting: false, cnt: { t: 0 }, fired: false, climbT: -1, pic: 0, chimed: false,
    given: false, dragHeld: false, gone: false, fin: false, finT: 0,
    sounds: { clank: 0, clunk: 0, boing: 0, beep: 0, chime: 0, whoosh: 0, lock: 0 },
    camQ: sh.Q.clone(), cP: null, cL: null, cSnap: true, ts: [{ x: 0, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 0 }],
  });
  m.k = mkNew(shmSatRows);
  flags.shmStep = "doors";
}
function shmSatKind(m) { return SHM_SAT_KINDS[Math.max(0, m.sel)]; }
function shmSatPartsOf(m) { return SHM_SAT_PARTS[Math.max(0, m.sel)]; }
// the chosen one's middle now (raw: in the bay, or under the hand), and its pin
function shmSatMid(m, out) { return m.held ? shmHeldAt(m.tip, out) : out.copy(shmBayV[Math.max(0, m.sel)]); }
// the arm moving by itself from where it is to `to` over `dur` (up and over: the stow's path)
function shmArmTo(m, to, dur) { m.armFrom = m.tip.clone(); m.armTo = to.clone(); m.armT = 0; m.armDur = dur; m.stowed = false; }
function shmArmFrame(m, dt) {
  if (!m.armFrom) return;
  m.armT += dt;
  const k = smoothstep(0, 1, clamp(m.armT / m.armDur, 0, 1)), B = SHMA.bez.stow;
  shmBez(m.armFrom, shmA.copy(m.armFrom).addScaledVector(shmUp, B[0]), shmB.copy(m.armTo).addScaledVector(shmUp, B[1]), m.armTo, k, m.tip);
  if (m.armT >= m.armDur) { m.tip.copy(m.armTo); m.armFrom = null; if (m.armTo.distanceTo(shmStow) < 1e-6) { m.stowed = true; flags.shmStows = (flags.shmStows || 0) + 1; } }
}
// the hand's ready place over the bay (raw), at the reach's height
function shmReady(out) { return out.set(SHS.reach.ready[0], SHS.bay[0][1] + SHS.grip + SHS.reach.up, SHS.reach.ready[1]); }
// the free satellite's world place (its middle) and turn
function shmFreeAt(m, out) { return out.copy(sh.P).add(m.free.off); }
// (v239 r3) the booster's way (the ship's frame as it let go): up and ahead -- away from a camera behind it
const shmClimbDir = new THREE.Vector3().fromArray(SHM.sat.booster.dir).normalize();
// the top of the climb from a raw middle (raw)
function shmSatClimbEnd(mid, out) { return out.copy(mid).addScaledVector(shmClimbDir, SHS.booster.climb); }

// ---- the ten steps (the kit's rows) -----------------------------------------------------------------------------
const SHM_ICON = {
  doors: '<svg viewBox="0 0 40 40"><path d="M7 31 H33 L30 23 H10 Z" fill="#23282f" stroke="#f2f4f7" stroke-width="2" stroke-linejoin="round"/><path d="M10 23 L2 13 M30 23 L38 13" stroke="#f2f4f7" stroke-width="4.5" stroke-linecap="round"/><path d="M14 9 L17 14 M26 9 L23 14" stroke="#ffd23e" stroke-width="2.5" stroke-linecap="round"/></svg>',
  choose: '<svg viewBox="0 0 40 40"><rect x="3" y="22" width="8" height="10" rx="1.5" fill="#d4a72c"/><rect x="30" y="22" width="8" height="10" rx="1.5" fill="#c9ced6"/><circle cx="20" cy="22" r="11" fill="none" stroke="#ffd23e" stroke-width="3"/><rect x="15" y="16" width="10" height="13" rx="1.5" fill="#2f6fd0" stroke="#f2f4f7" stroke-width="1.5"/></svg>',
  reach: '<svg viewBox="0 0 40 40"><path d="M5 35 L13 15 L29 12" fill="none" stroke="#f2f4f7" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="13" cy="15" r="3.5" fill="#ffd23e"/><path d="M29 12 L34 20" stroke="#ffd23e" stroke-width="4" stroke-linecap="round"/><rect x="28" y="25" width="9" height="10" rx="1.5" fill="#d4a72c"/></svg>',
  capture: '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="16" fill="#1b2a44" stroke="#f2f4f7" stroke-width="2.5"/><circle cx="20" cy="20" r="7" fill="none" stroke="#36c46a" stroke-width="3"/><path d="M20 6 V11 M20 29 V34 M6 20 H11 M29 20 H34" stroke="#f2f4f7" stroke-width="2"/><circle cx="20" cy="20" r="2.5" fill="#ffd23e"/></svg>',
  lift: '<svg viewBox="0 0 40 40"><path d="M20 3 L29 14 H23 V20 H17 V14 H11 Z" fill="#ffd23e" stroke="#7a5a08" stroke-width="1.5" stroke-linejoin="round"/><rect x="13" y="23" width="14" height="14" rx="2" fill="#d4a72c" stroke="#8a6a12" stroke-width="2"/></svg>',
  // (v239 r2, C6: one folded down its side with its red ball, one sprung out with its green ball and a pop of dots -- no
  // pair of rods splaying from a box, which read as a V or a Y)
  antennas: '<svg viewBox="0 0 40 40"><rect x="11" y="15" width="16" height="18" rx="2" fill="#d4a72c" stroke="#8a6a12" stroke-width="2"/><path d="M9 17 V31" stroke="#f2f4f7" stroke-width="2.5" stroke-linecap="round"/><circle cx="9" cy="33.5" r="3.5" fill="#e0483e" stroke="#23282f" stroke-width="1.2"/><path d="M27 17 Q33 15 34 8" fill="none" stroke="#f2f4f7" stroke-width="2.5" stroke-linecap="round"/><circle cx="34" cy="6.5" r="4" fill="#36c46a" stroke="#23282f" stroke-width="1.2"/><circle cx="27.5" cy="5" r="1.4" fill="#fff4d0"/><circle cx="38" cy="11.5" r="1.4" fill="#fff4d0"/><circle cx="29" cy="10.5" r="1.2" fill="#fff4d0"/></svg>',
  wings: '<svg viewBox="0 0 40 40"><rect x="15" y="14" width="10" height="13" rx="1.5" fill="#d4a72c" stroke="#8a6a12" stroke-width="1.5"/><rect x="1" y="16" width="13" height="9" fill="#2b4fb0" stroke="#5ff1ff" stroke-width="1.5"/><rect x="26" y="16" width="13" height="9" fill="#2b4fb0" stroke="#5ff1ff" stroke-width="1.5"/><path d="M5.5 16 V25 M9.5 16 V25 M30.5 16 V25 M34.5 16 V25" stroke="#5ff1ff" stroke-width="1"/></svg>',
  release: '<svg viewBox="0 0 40 40"><rect x="14" y="2" width="12" height="9" rx="1.5" fill="#ffd23e"/><path d="M16 11 L9 22 M24 11 L31 22" stroke="#23282f" stroke-width="4" stroke-linecap="round"/><rect x="13" y="26" width="14" height="11" rx="2" fill="#d4a72c" stroke="#8a6a12" stroke-width="2"/><path d="M20 15 V22" stroke="#5ff1ff" stroke-width="2" stroke-dasharray="2 2"/></svg>',
  // (v239 r2, C5: the ship carried DOWN the picture into the cyan ring -- the way his drag goes, in both views)
  back: '<svg viewBox="0 0 40 40" data-dir="down"><ellipse cx="20" cy="31" rx="15" ry="6.5" fill="none" stroke="#5ff1ff" stroke-width="3.5"/><path d="M20 3 L24.5 11 L23 21 H17 L15.5 11 Z" fill="#f2f4f7" stroke="#23282f" stroke-width="1.5" stroke-linejoin="round"/><path d="M14.5 23.5 L20 28.5 L25.5 23.5" fill="none" stroke="#5ff1ff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  booster: '<svg viewBox="0 0 40 40"><path d="M31 3 L33 8 L38 8.5 L34 12 L35.5 17 L31 14.5 L26.5 17 L28 12 L24 8.5 L29 8 Z" fill="#fff4d0"/><rect x="11" y="12" width="13" height="14" rx="2" fill="#d4a72c" stroke="#8a6a12" stroke-width="2"/><path d="M13 27 Q17.5 40 22 27 Z" fill="#ff7a1a"/><path d="M15.5 27 Q17.5 34 19.5 27 Z" fill="#ffd23e"/></svg>',
};
function shmTsReset(m) { for (const t of m.ts) { t.off = true; t.green = false; } return m.ts; }
function shmTsAt(m, i, w) { const t = m.ts[i]; shmPx(w, t); t.green = false; return t; }
const shmSatRows = [
  { key: "doors", icon: SHM_ICON.doors, gesture: "hold", pay: SHS.doors.pay,
    frame(m, g, dt) { if (!g.touch) return false; m.doors = Math.min(1, m.doors + SHS.doors.rate * dt); return true; },
    assist(m, dt) { m.doors = Math.min(1, m.doors + dt / SHS.doors.assist); },
    done(m) { return m.doors >= 1; }, end(m) { m.doors = 1; },
    onDone(m) { m.sweepT = 0; m.sounds.whoosh++; whoosh(); },
    // (hold ANYWHERE off the buttons: the ring only says where the doors are)
    targets(m) { const ts = shmTsReset(m); shmTsAt(m, 0, shmShipW(shmA.fromArray(SHS.doors.at), shmB)); return ts; },
    ghost(m) { const t = m.ts[0]; return t.off ? null : { kind: "hold", x: t.x, y: t.y }; },
    cue(m, ts) { return mkCueHold(ts, m.doors); },
    assistTime() { return SHS.doors.assist; } },
  { key: "choose", icon: SHM_ICON.choose, gesture: "tap", pay: SHS.choose.pay,
    targets(m) { const ts = shmTsReset(m); for (let i = 0; i < 3; i++) shmTsAt(m, i, shmShipW(shmBayV[i], shmB)); return ts; },
    frame(m, g) { const i = mkTap(m.k, g, shmSatRows[1].targets(m)); if (i < 0) return false; m.sel = i; return true; },
    assist(m, dt) { if (mkAssistU(m, SHS.choose.assist, dt) >= 1) m.sel = SHS.choose.pick; },
    done(m) { return m.sel >= 0; }, end(m) { m.sel = m.stageSel; shmReady(m.tip); m.stowed = false; },
    onDone(m) { m.sounds.beep++; satBeep(); shmArmTo(m, shmReady(shmC), SHS.choose.pay); flags.shmChosen = SHM_SAT_KINDS[m.sel]; },
    ghost(m) { const t = m.ts[SHS.choose.pick]; return t.off ? null : { kind: "tap", x: t.x, y: t.y }; },
    cue: mkCueTap,
    assistTime() { return SHS.choose.assist; } },
  { key: "reach", icon: SHM_ICON.reach, gesture: "drag", pay: SHS.reach.pay,
    enter(m) { shmReachEnter(m); },
    frame: shmReachFrame,
    assist(m, dt) {
      if (m.snapT >= 0) return;
      const u = mkAssistU(m, SHS.reach.assist, dt);
      if (!m.aFrom) m.aFrom = m.tip.clone();
      const pin = shmPin(m.sel, shmA).addScaledVector(shmUp, SHS.reach.up);
      m.tip.copy(m.aFrom).lerp(pin, smoothstep(0, 1, u));
      if (u >= 1) shmSnapBegin(m);
    },
    done(m) { return m.snapped; }, end(m) { shmPin(m.sel, m.tip); m.snapped = true; m.snapT = -1; m.armFrom = null; },
    onDone(m) { m.sounds.clank++; thunk(); },
    // (v239 r2, C4: the socket where the hand goes ON the chosen one's pin -- drawn `reach.up` over it, the ring lay
    // over another satellite on a tall screen; the hand carries a handle, and it snaps once drawn on the socket)
    targets(m) { const ts = shmTsReset(m); shmTsAt(m, 0, shmShipW(shmPin(m.sel, shmA), shmB)); return ts; },
    ghost(m) { const t = m.ts[0]; if (t.off) return null; shmPx(shmShipW(m.tip, shmB), shmPxA); return { kind: "drag", x: shmPxA.x, y: shmPxA.y, tx: t.x, ty: t.y }; },
    cue(m, ts) { const t = ts && ts[0]; if (!t || t.off) return null; shmPx(shmShipW(m.tip, shmB), shmPxC); return { kind: "to", handle: { x: shmPxC.x, y: shmPxC.y }, socket: { x: t.x, y: t.y } }; },
    assistTime() { return SHS.reach.assist + SHS.reach.snapT; } },
  { key: "capture", icon: SHM_ICON.capture, gesture: "drag", pay: SHS.capture.pay,
    // (v239 r5, the law-reviewer: a finger carried in from the reach, still down and still, is not a drag at the sight --
    // the knob waits until that finger moves again or a new one lands; it never runs off on the old one)
    enter(m) { m.mark[0] = SHS.capture.start[0]; m.mark[1] = SHS.capture.start[1]; m.captured = false; m.cap = 0; mkCarryBegin(m.k); },
    frame(m, g, dt) {
      if (m.captured) { shmCapClose(m, dt); return false; }
      if (mkCarried(m.k, g)) return false;   // (v240, QUEUE note d: past the kit's deadzone, not the first 1 px of jitter)
      if (!g.cmd) return false;
      m.mark[0] += g.bank * SHS.capture.rate * dt; m.mark[1] += g.pitch * SHS.capture.rate * dt;
      const r = Math.hypot(m.mark[0], m.mark[1]); if (r > 1) { m.mark[0] /= r; m.mark[1] /= r; }
      if (Math.hypot(m.mark[0], m.mark[1]) < shmCapIn()) shmCaptured(m);
      return true;
    },
    assist(m, dt) {
      if (m.captured) { shmCapClose(m, dt); return; }
      const u = mkAssistU(m, SHS.capture.assist, dt);
      if (!m.aFrom) m.aFrom = new THREE.Vector3(m.mark[0], m.mark[1], 0);
      const k = 1 - smoothstep(0, 1, u); m.mark[0] = m.aFrom.x * k; m.mark[1] = m.aFrom.y * k;
      if (u >= 1) shmCaptured(m);   // (in its own stated time, assistTime: not as the mark crosses the inner ring)
    },
    done(m) { return m.captured && m.cap >= 1; },
    end(m) { m.mark[0] = m.mark[1] = 0; m.captured = true; m.cap = 1; m.held = true; m.fingers = 0; shmPin(m.sel, m.tip); },
    onDone(m) { m.sounds.clunk++; thunk(); },
    targets(m) { return shmTsReset(m); },
    ghost(m) { const S = mk.sight; if (!S) return null; return { kind: "drag", x: S.cx + m.mark[0] * S.R, y: S.cy - m.mark[1] * S.R, tx: S.cx, ty: S.cy }; },
    cue() { return { kind: "sight" }; },
    assistTime() { return SHS.capture.assist + SHS.capture.closeT; } },
  { key: "lift", icon: SHM_ICON.lift, gesture: "drag", pay: SHS.lift.pay,
    enter(m) { m.lift = 0; },
    // (v239 r3, hold-to-go: the parent's "hold-to-go creeps, letting go stops") it rises `creep` of the lift a second on a
    // frame his finger is down and pulled along its line on the screen past the deadzone -- and on no other frame: let go
    // and it stops where it is, pull again and it goes on
    frame(m, g, dt) {
      if (mkAlongStick(g, shmLiftAxis(m)) <= 0) return false;
      const d = Math.min(1 - m.lift, SHS.lift.creep * dt);
      m.lift += d; m.swayV += d * SHS.lift.sway; m.swayZV -= d * SHS.lift.sway * SHS.lift.swayZ;
      return true;
    },
    assist(m, dt) { const d = dt / SHS.lift.assist; m.lift = Math.min(1, m.lift + d); m.swayV += d * SHS.lift.sway; },
    done(m) { return m.lift >= 1; }, end(m) { m.lift = 1; shmLiftTip(m); },
    onDone(m) { m.sounds.boing++; boing(); if (shmSatKind(m) === "drum") m.spinT = 0; },
    targets(m) { const ts = shmTsReset(m); shmTsAt(m, 0, shmShipW(shmSatMid(m, shmA), shmB)); return ts; },
    // (v239 r5, the law-reviewer: "keep pulling") the ghost hand shows a HELD pull -- down on it, carried along the rest of
    // its way in the time his own held pull takes, kept down -- never a flick; the cue's track ends where the lift ends
    ghost(m) { const t = m.ts[0]; if (t.off) return null; const ax = shmLiftAxis(m), L = (1 - m.lift) * ax.len; return { kind: "pull", x: t.x, y: t.y, tx: t.x + ax.ux * L, ty: t.y + ax.uy * L, dur: (1 - m.lift) / SHS.lift.creep }; },
    cue(m, ts) { const t = ts && ts[0]; if (!t || t.off) return null; const ax = shmLiftAxis(m); return mkCueAlong(t, ax, (1 - m.lift) * ax.len, m.lift < 1); },
    assistTime() { return SHS.lift.assist; } },
  { key: "antennas", icon: SHM_ICON.antennas, gesture: "tap", pay: SHS.antennas.pay,
    targets(m) {
      const ts = shmTsReset(m), P = shmSatPartsOf(m);
      // (one ring at a time, on the next folded one: the dish's three are too close for three rings on a tall screen, A3)
      for (let i = 0; i < P.ant.length; i++) { if (m.ant[i]) continue; shmSatPartW(m, shmAntMid(P.ant[i], shmA), shmB); shmTsAt(m, i, shmB); break; }
      return ts;
    },
    frame(m, g) { const ts = shmSatRows[5].targets(m), i = mkTap(m.k, g, ts); if (i < 0 || m.ant[i]) return false; shmSpring(m, i); return true; },
    assist(m, dt) {
      const P = shmSatPartsOf(m);
      if (m.aLastF !== frameCount - 1) m.aClock = 0;
      m.aLastF = frameCount; m.aClock += dt;
      if (m.aClock >= SHS.antennas.assist) { m.aClock = 0; for (let i = 0; i < P.ant.length; i++) if (!m.ant[i]) { shmSpring(m, i); break; } }
    },
    done(m) { const P = shmSatPartsOf(m); for (let i = 0; i < P.ant.length; i++) if (!m.ant[i] || m.antT[i] < SHS.antennas.springT) return false; return true; },
    end(m) { const P = shmSatPartsOf(m); for (let i = 0; i < P.ant.length; i++) { m.ant[i] = true; m.antT[i] = SHS.antennas.springT; } },
    onDone(m) { m.sounds.beep++; satBeep(); },
    ghost(m) { const ts = m.ts; for (const t of ts) if (!t.off) return { kind: "tap", x: t.x, y: t.y }; return null; },
    cue: mkCueTap,
    assistTime(kind) { return SHM_SAT_PARTS[SHM_SAT_KINDS.indexOf(kind)].ant.length * SHS.antennas.assist + SHS.antennas.springT; } },
  { key: "wings", icon: SHM_ICON.wings, gesture: "drag", pay: SHS.wings.pay,
    frame: shmWingsFrame,
    assist(m, dt) {
      const P = shmSatPartsOf(m);
      for (let j = 0; j < P.wings.length; j++) if (m.wing[j] < 1) {
        if (m.aLastF !== frameCount - 1 || m.aJ !== j) { m.aFrom0 = m.wing[j]; m.aT = 0; m.aJ = j; }
        m.aLastF = frameCount; m.aT += dt;
        m.wing[j] = Math.min(1, m.aFrom0 + (1 - m.aFrom0) * clamp(m.aT / SHS.wings.assist, 0, 1)); m.wingJ = j;
        if (m.wing[j] >= 1) shmWingLock(m, j);
        break;
      }
    },
    done(m) { const P = shmSatPartsOf(m); for (let j = 0; j < P.wings.length; j++) if (m.wing[j] < 1) return false; return true; },
    end(m) { const P = shmSatPartsOf(m); for (let j = 0; j < P.wings.length; j++) { m.wing[j] = 1; m.wingLit[j] = 1; } },
    onDone(m) { m.sounds.chime++; chime(); },
    targets(m) {
      const ts = shmTsReset(m), P = shmSatPartsOf(m);
      // (one cue at a time, on the wing he is unrolling -- else the next: his pull along EITHER wing's line unrolls it,
      // shmWingsFrame -- and the second as soon as the first is out)
      const j = shmWingCur(m); if (j < 0) return ts;
      // (v239 r5: the camera still coming round to this wing -- its track would run out of the picture: not yet drawn)
      if (!shmCamSettled(m)) return ts;
      const ax = shmWingAxis(m, j), t = m.ts[j];
      if (P.skirt) { shmSkirtTrack(m, ax); t.x = shmSkT.x0; t.y = shmSkT.y0; t.off = ax.off; t.green = false; return ts; }
      const u = shmWingStartU(m, j, ax); t.x = ax.x0 + (ax.x1 - ax.x0) * u; t.y = ax.y0 + (ax.y1 - ax.y0) * u; t.off = ax.off; t.green = false;
      return ts;
    },
    // (v239 r5: a HELD pull, as the lift's: along the track he follows, in the time his own held pull takes)
    ghost(m) {
      const j = shmWingCur(m); if (j < 0 || !shmCamSettled(m)) return null;
      const ax = shmWingAxis(m, j), dur = (1 - m.wing[j]) / SHS.wings.creep;
      if (shmSatPartsOf(m).skirt) { shmSkirtTrack(m, ax); return { kind: "pull", x: shmSkT.x0, y: shmSkT.y0, tx: shmSkT.x1, ty: shmSkT.y1, dur }; }
      const u = shmWingStartU(m, j, ax);
      return { kind: "pull", x: ax.x0 + (ax.x1 - ax.x0) * u, y: ax.y0 + (ax.y1 - ax.y0) * u, tx: ax.x1, ty: ax.y1, dur };
    },
    cue(m, ts) {
      const j = shmWingCur(m); if (j < 0) return null;
      const t = ts && ts[j]; if (!t || t.off) return null;
      const ax = shmWingAxis(m, j);
      if (shmSatPartsOf(m).skirt) {
        shmSkirtTrack(m, ax);
        // (v244, the reach: its track's end runs on past the half's own end by up to two chevrons as he pulls it home --
        // that far end framed from the start: `reach`, measured by mkReachPts only)
        const ex = shmSkT.x0 + ax.ux * (ax.len * (1 - m.wing[Math.max(0, j)]) + MK.cue.chev * 2), ey = shmSkT.y0 + ax.uy * (ax.len * (1 - m.wing[Math.max(0, j)]) + MK.cue.chev * 2);
        return { kind: "along", run: true, track: { x0: shmSkT.x0, y0: shmSkT.y0, x1: shmSkT.x1, y1: shmSkT.y1 }, reach: [{ x: ex, y: ey, r: MK.cue.chev / 2 }] };
      }
      return mkCueAlong(t, ax, (1 - shmWingStartU(m, j, ax)) * ax.len, m.wing[j] < 1);   // (v239 r5: to the wing's tip, no floor)
    },
    assistTime(kind) { return SHM_SAT_PARTS[SHM_SAT_KINDS.indexOf(kind)].wings.length * SHS.wings.assist; } },
  { key: "release", icon: SHM_ICON.release, gesture: "hold", pay: SHS.release.pay,
    targets(m) { const ts = shmTsReset(m); shmTsAt(m, 0, shmShipW(m.tip, shmB)); return ts; },
    frame(m, g, dt) { if (mkHold(m.k, g, shmSatRows[7].targets(m)) !== 0) return false; m.open = Math.min(1, m.open + SHS.release.rate * dt); return true; },
    assist(m, dt) { m.open = Math.min(1, m.open + dt / SHS.release.assist); },
    done(m) { return m.open >= 1; },
    end(m) { m.open = 1; shmLetGo(m); m.free.t = SHS.release.riseT; m.free.off.copy(m.free.to); },
    onDone(m) { m.sounds.beep++; satBeep(); shmLetGo(m); },
    stageDone: false,
    ghost(m) { const t = m.ts[0]; return t.off ? null : { kind: "hold", x: t.x, y: t.y }; },
    cue(m, ts) { return mkCueHold(ts, m.open); },
    assistTime() { return SHS.release.assist; } },
  { key: "back", icon: SHM_ICON.back, gesture: "steer", pay: SHS.back.pay,
    enter(m) { shmArmTo(m, shmStow, SHMA.stowT); m.lat = 0; m.fore = 0; m.inRing = false; },
    frame: shmBackFrame,
    assist(m, dt) {
      const u = mkAssistU(m, SHS.back.assist, dt);
      if (!m.aFrom) m.aFrom = new THREE.Vector3(m.lat, m.fore, 0);
      const k = smoothstep(0, 1, u); m.lat = m.aFrom.x * (1 - k); m.fore = m.aFrom.y + (-SHS.back.fore - m.aFrom.y) * k;
      if (u >= 1) shmBackIn(m);   // (in its own stated time, assistTime: not as it crosses the ring's inside on the way)
    },
    done(m) { return m.inRing; }, end(m) { m.lat = 0; m.fore = -SHS.back.fore; m.inRing = true; m.tip.copy(shmStow); m.armFrom = null; m.stowed = true; },
    onDone(m) { m.sounds.lock++; ringNote(4); },
    targets(m) { return shmTsReset(m); },
    ghost(m) { shmPx(shmShipW(shmA.set(0, SHS.bay[0][1], 0), shmB), shmPxA); shmPx(shmWorld(shmA.set(0, SHS.bay[0][1], SHS.back.fore), shmB), shmPxB); return { kind: "drag", x: shmPxA.x, y: shmPxA.y, tx: shmPxB.x, ty: shmPxB.y }; },
    // (C5: a bullseye where the ship goes, a track to it from where it is, chevrons the way to drag)
    cue(m) {
      if (!shmCamSettled(m)) return null;   // (v244 r2, the review: not while the camera is still coming -- it was drawn under the dials)
      shmPx(shmShipW(shmA.set(0, SHS.bay[0][1], 0), shmB), shmPxA); shmPx(shmWorld(shmA.set(0, SHS.bay[0][1], SHS.back.fore), shmB), shmPxB);
      if (shmPxA.off || shmPxB.off) return null;
      return { kind: "dest", dest: { x: shmPxB.x, y: shmPxB.y }, track: { x0: shmPxA.x, y0: shmPxA.y, x1: shmPxB.x, y1: shmPxB.y }, reach: shmBackRingReach() };
    },
    assistTime() { return SHS.back.assist; } },
  { key: "booster", icon: SHM_ICON.booster, gesture: "hold", pay: SHS.booster.pay,
    targets(m) { const ts = shmTsReset(m); if (m.free) shmTsAt(m, 0, shmFreeAt(m, shmB)); return ts; },
    frame: shmBoosterFrame,
    assist(m, dt) {
      if (!m.counting) { if (spCountBusy("shuttleMission") || menuOpen()) return; m.counting = true; m.aCounting = true; m.cnt.t = SHS.booster.count; }
      if (!m.aCounting) return;
      const r = spCountStep("shuttleMission", m.cnt, dt / SHS.booster.beat, SHS.booster.count, menuOpen(), false);
      if (r === "stood") { m.counting = false; m.aCounting = false; }
      else if (r === "go") { m.counting = false; m.aCounting = false; m.fired = true; }
    },
    done(m) { return m.fired; }, end(m) { m.fired = true; },
    onDone(m) { m.climbT = 0; m.sounds.whoosh++; whoosh(); m.given = true; m.dragHeld = !!state.touching; flags.shmPayoffs = (flags.shmPayoffs || 0) + 1; },
    ghost(m) { const t = m.ts[0]; return t.off ? null : { kind: "hold", x: t.x, y: t.y }; },
    // (the hold's ring fills with the count, 3 to go)
    cue(m, ts) { return mkCueHold(ts, m.counting ? clamp(1 - m.cnt.t / SHS.booster.count, 0, 1) : 0); },
    assistTime() { return SHS.booster.count * SHS.booster.beat; } },
];
const shmPxC = { x: 0, y: 0 };
// the exact hands-off time of the whole act (A4): the kit's sum over its rows (v240, A13: mkHandsOff)
function shmSatHandsOff(kind) { return mkHandsOff(shmSatRows, kind); }
// ---- the steps' own parts ---------------------------------------------------------------------------------------
// 3: the hand's plane, its box (round the hand's start and the pin, `pad` m), the snap
function shmReachEnter(m) {
  if (m.armFrom) { m.tip.copy(m.armTo); m.armFrom = null; }
  const pin = shmPin(m.sel, shmA);
  const y = pin.y + SHS.reach.up, p = SHS.reach.pad;
  m.box = { x0: Math.min(m.tip.x, pin.x) - p, x1: Math.max(m.tip.x, pin.x) + p, z0: Math.min(m.tip.z, pin.z) - p, z1: Math.max(m.tip.z, pin.z) + p, y };
  m.tip.y = y;
  m.snapped = false; m.snapT = -1;
}
function shmReachMapping(m) {
  mkMapping(m.J, shmShipW(m.tip, mkMapA), shmShipW(shmA.copy(m.tip).add(shmB.set(1, 0, 0)), mkMapB), shmShipW(shmA.copy(m.tip).add(shmB.set(0, 0, -1)), mkMapC));
}
const shmMv = [0, 0];
function shmReachFrame(m, g, dt) {
  if (m.snapT >= 0) { shmSnapFrame(m, dt); return false; }
  shmReachMapping(m);
  if (!g.cmd) return false;
  mkSlideBy(m.J, g.bank, g.pitch, SHS.reach.rate, dt, shmMv);
  m.tip.x = clamp(m.tip.x + shmMv[0], m.box.x0, m.box.x1); m.tip.z = clamp(m.tip.z - shmMv[1], m.box.z0, m.box.z1);
  const pin = shmPin(m.sel, shmA);
  if (Math.hypot(m.tip.x - pin.x, m.tip.z - pin.z) < SHS.reach.snapR) shmSnapBegin(m);
  else { shmPx(shmShipW(m.tip, shmB), shmPxA); shmPx(shmShipW(pin, shmB), shmPxB); if (!shmPxA.off && !shmPxB.off && Math.hypot(shmPxA.x - shmPxB.x, shmPxA.y - shmPxB.y) < SHS.reach.snapK * mkHitR()) shmSnapBegin(m); }
  return true;
}
function shmSnapBegin(m) { if (m.snapT >= 0 || m.snapped) return; m.snapFrom = m.tip.clone(); m.snapT = 0; }
function shmSnapFrame(m, dt) {
  m.snapT += dt;
  mkSnapAt(m.snapFrom, shmPin(m.sel, shmA), m.snapT, SHS.reach.snapT, m.tip);
  if (m.snapT >= SHS.reach.snapT) { m.snapped = true; m.snapT = -1; }
}
// 4: green latches once the knob's middle is within rIn - markR / 2 of the socket's; the snares twist shut by themselves
// and the knob is drawn home to the middle as they do (from where it latched, over the close)
// (in the sight's radii: the knob's own radius `k`, the socket's `s`, the latch's `in`)
const shmCapG = { k: 0, s: 0, in: 0 };
function shmCapGeo() {
  const C = SHS.capture, R = mk.sight && mk.sight.R > 0 ? mk.sight.R : 100;
  shmCapG.k = Math.max(C.markPx, C.markR * R) / R; shmCapG.s = Math.max(C.rIn, shmCapG.k + C.socketPad / R); shmCapG.in = shmCapG.s - shmCapG.k / 2;
  return shmCapG;
}
function shmCapIn() { return shmCapGeo().in; }
function shmCaptured(m) { if (m.captured) return; m.captured = true; m.cap = 0; m.held = true; m.capFrom = [m.mark[0], m.mark[1]]; flags.shmGrips = (flags.shmGrips || 0) + 1; }
function shmCapClose(m, dt) {
  m.cap = Math.min(1, m.cap + dt / SHS.capture.closeT);
  const k = 1 - smoothstep(0, 1, m.cap), f = m.capFrom || [0, 0]; m.mark[0] = f[0] * k; m.mark[1] = f[1] * k;
}
// 5: the way out: the pin in the bay up and over to the top (raw), the hand's end along it
function shmLiftTip(m) {
  const pin = shmPin(m.sel, shmA), B = SHS.lift.bez, u = smoothstep(0, 1, m.lift);
  return shmBez(pin, shmB.copy(pin).addScaledVector(shmUp, B[0]), shmC.copy(shmTopV).addScaledVector(shmUp, -B[1]), shmTopV, u, m.tip);
}
const shmAx = { x0: 0, y0: 0, x1: 0, y1: 0, len: 0, ux: 0, uy: 0, off: false };
const shmLa = new THREE.Vector3(), shmLb = new THREE.Vector3();
function shmLiftAxis(m) {
  // (the screen line of the whole way out: from the satellite in the bay to it held at the top)
  return shmAxis(shmHeldAt(shmPin(m.sel, shmLa), shmLa), shmHeldAt(shmTopV, shmLb), shmAx);
}
// a part of the held satellite (raw about its middle) in the world, as it is turned now
const shmPartQ = new THREE.Quaternion();
function shmSatPartW(m, local, out) {
  shmSatXf(m, shmE, shmPartQ);
  return out.copy(local).multiplyScalar(shScale()).applyQuaternion(shmPartQ).add(shmE);
}
// 6: an antenna springs out
function shmSpring(m, i) { m.ant[i] = true; m.antT[i] = 0; m.sounds.boing++; boing(); flags.shmAntennas = (flags.shmAntennas || 0) + 1; }
// 7: each wing's (or the skirt's) screen line, root to its tip at full length
const shmWAx = [{ x0: 0, y0: 0, x1: 0, y1: 0, len: 0, ux: 0, uy: 0, off: false }, { x0: 0, y0: 0, x1: 0, y1: 0, len: 0, ux: 0, uy: 0, off: false }];
const shmWr = new THREE.Vector3(), shmWt = new THREE.Vector3();
function shmWingLine(m, j, root, tip) {
  const P = shmSatPartsOf(m), w = P.wings[j];
  // (the skirt's two halves, left and right of the drum, each dropped along its own side)
  if (w.skirt) { const x = w.dir * SHS.drum.r * SHS.wings.skirtX; root.set(x, -P.half, 0); tip.set(x, -P.half - (SHS.wings.skirt - 0.1), 0); return; }
  root.fromArray(w.at); tip.fromArray(w.at); tip.x += w.dir * SHS.wings.len;
}
function shmWingAxis(m, j) {
  const ax = shmWAx[j];
  shmWingLine(m, j, shmWr, shmWt);
  shmSatPartW(m, shmWr, shmA); shmSatPartW(m, shmWt, shmB);
  shmPx(shmA, shmPxA); shmPx(shmB, shmPxB);
  const dx = shmPxB.x - shmPxA.x, dy = shmPxB.y - shmPxA.y, L = Math.hypot(dx, dy);
  ax.x0 = shmPxA.x; ax.y0 = shmPxA.y; ax.x1 = shmPxB.x; ax.y1 = shmPxB.y; ax.len = L; ax.ux = L > 1e-6 ? dx / L : 0; ax.uy = L > 1e-6 ? dy / L : 0; ax.off = shmPxA.off || shmPxB.off;
  return ax;
}
// the wing (the skirt's half) his cue is on: the one he is unrolling while it is not out, else the first still rolled
function shmWingCur(m) {
  const P = shmSatPartsOf(m);
  if (m.wingJ >= 0 && m.wingJ < P.wings.length && m.wing[m.wingJ] < 1 && !P.skirt) return m.wingJ;
  for (let j = 0; j < P.wings.length; j++) if (m.wing[j] < 1) return j;
  return -1;
}
// (v239 r3, hold-to-go) a wing unrolls `creep` of itself a second on a frame his finger is down and pulled along ITS line
// on the screen past the deadzone (A3: from wherever he landed), and on no other: let go and it stops where it is. Either
// rolled wing answers its own line (the gold's and the dish's run opposite ways); the skirt's halves lie along one line,
// so they drop in turn, the one with the cue first
function shmWingsFrame(m, g, dt) {
  if (!g.touch) return false;
  const P = shmSatPartsOf(m);
  let best = -1, bestA = 0;
  for (let j = 0; j < P.wings.length; j++) {
    if (m.wing[j] >= 1) continue;
    if (P.skirt && j !== shmWingCur(m)) continue;
    const a = mkAlongStick(g, shmWingAxis(m, j));
    if (a > bestA) { bestA = a; best = j; }
  }
  if (best < 0) return false;
  m.wingJ = best;
  m.wing[best] = Math.min(1, m.wing[best] + SHS.wings.creep * dt);
  if (m.wing[best] >= 1) shmWingLock(m, best);
  return true;
}
// the skirt's cue: its track `skirtOut` of the drum's radius out beside the half he pulls, down its line, as far as the
// half still drops (v239 r5: it ends where the half ends -- the law-reviewer's: a track longer than the move points past it)
const shmSkT = { x0: 0, y0: 0, x1: 0, y1: 0 };
function shmSkirtTrack(m, ax) {
  const j = shmWingCur(m), P = shmSatPartsOf(m), w = P.wings[Math.max(0, j)];
  // (out from the drum's middle on this half's side, square to its line)
  shmSatPartW(m, shmA.set(0, -P.half, 0), shmB); shmPx(shmB, shmPxC);
  let nx = -ax.uy, ny = ax.ux; if ((ax.x0 - shmPxC.x) * nx + (ax.y0 - shmPxC.y) * ny < 0) { nx = -nx; ny = -ny; }
  // (`skirtOut` of the drum's radius further out than the half's own line, `skirtX` of it)
  const out = Math.hypot(ax.x0 - shmPxC.x, ax.y0 - shmPxC.y) * SHS.wings.skirtOut / SHS.wings.skirtX;
  const u = m.wing[Math.max(0, j)], L = ax.len * (1 - u);
  shmSkT.x0 = ax.x0 + nx * out + ax.ux * ax.len * u; shmSkT.y0 = ax.y0 + ny * out + ax.uy * ax.len * u;
  shmSkT.x1 = shmSkT.x0 + ax.ux * Math.max(L, MK.cue.chev * 2); shmSkT.y1 = shmSkT.y0 + ax.uy * Math.max(L, MK.cue.chev * 2);
  return shmSkT;
}
// (v239 r5) the mission's camera at its framing, within `cam.settle` (raw m)
function shmCamSettled(m) { return !(m.camOff > SHS.cam.settle); }
function shmWingLock(m, j) { if (m.wingLit[j] > 0) return; m.wingLit[j] = 1e-3; m.sounds.lock++; ringNote(2 + j); flags.shmWings = (flags.shmWings || 0) + 1; }
// 8: out of the hand: a free body, its place kept from him in the world, floating `rise` up and staying there
function shmLetGo(m) {
  if (!m.held) return;
  m.held = false;
  const at = shmShipW(shmHeldAt(m.tip, shmA), new THREE.Vector3());
  const off = at.sub(sh.P);
  m.free = { off, from: off.clone(), to: off.clone().addScaledVector(shmB.set(0, 1, 0).applyQuaternion(sh.Q), SHS.release.rise * shScale()), q: sh.Q.clone(), t: 0, climb: 0 };
  flags.shmReleases = (flags.shmReleases || 0) + 1;
}
// 9: the drawn slide, by the screen (the dock's diamond: left, right, toward the tail; the ring at the tail corner)
function shmBackMapping(m) {
  const y = SHS.bay[0][1];
  mkMapping(m.J, shmShipW(shmA.set(0, y, 0), mkMapA), shmWorld(shmA.set(m.lat + 1, y, -m.fore), mkMapB), shmWorld(shmA.set(m.lat, y, -(m.fore + 1)), mkMapC));
}
function shmBackDiamond(m) {
  const S = SHS.back;
  let u = m.lat / S.lat, v = m.fore / S.fore;
  const a = Math.abs(u), b = Math.abs(v);
  if (a + b > 1) {
    let pa, pb;
    if (a - b >= 1) { pa = 1; pb = 0; } else if (b - a >= 1) { pa = 0; pb = 1; } else { const th = (a + b - 1) / 2; pa = a - th; pb = b - th; }
    u = Math.sign(u) * pa; v = Math.sign(v) * pb;
  }
  if (v > 0) { v = 0; u = clamp(u, -1, 1); }
  m.lat = u * S.lat; m.fore = v * S.fore;
}
function shmBackIn(m) {
  if (m.inRing) return;
  if (Math.hypot(m.lat, m.fore + SHS.back.fore) < SHS.back.rIn) { m.inRing = true; m.popT = 0; }
}
function shmBackFrame(m, g, dt) {
  shmBackMapping(m);
  if (!g.cmd || m.inRing) return false;
  mkSlideBy(m.J, g.bank, g.pitch, SHS.back.rate, dt, shmMv);
  m.lat += shmMv[0]; m.fore += shmMv[1];
  shmBackDiamond(m);
  shmBackIn(m);
  return true;
}
// 10: the hold on the satellite and the count on the one step (spCountStep, owner "shuttleMission")
function shmBoosterFrame(m, g, dt) {
  const holding = mkHold(m.k, g, shmSatRows[9].targets(m)) === 0;
  // (the help's own count: any touch takes it back -- it stands down, and his hold starts from 3)
  if (m.aCounting) {
    if (!g.touch) return false;
    spCountStep("shuttleMission", m.cnt, dt, SHS.booster.count, true, false);
    m.counting = false; m.aCounting = false;
  }
  if (!m.counting) {
    if (!holding || menuOpen() || spCountBusy("shuttleMission")) return false;
    m.counting = true; m.cnt.t = SHS.booster.count; flags.shmCounts = (flags.shmCounts || 0) + 1;
  }
  // (one digit every `beat` s: an unhurried 3-2-1)
  const r = spCountStep("shuttleMission", m.cnt, dt / SHS.booster.beat, SHS.booster.count, !holding || menuOpen(), false);
  if (r === "stood") { m.counting = false; flags.shmCountStood = (flags.shmCountStood || 0) + 1; return false; }
  if (r === "go") { m.counting = false; m.fired = true; }
  return true;
}
spCountRegister("shuttleMission", () => !!(sh.m && sh.m.key === "satellite" && sh.m.counting));

// ---- every frame ------------------------------------------------------------------------------------------------
function shmSatFrame(m, dt) {
  m.t += dt;
  if (m.step !== "home") {
    const was = m.k.i + "/" + m.k.phase;
    if (m.k.rows[m.k.i].key === "capture" && m.k.phase === "do") shmSightPlace(m);
    mkFrame(m, m.k, dt);
    m.step = m.k.fin ? "done" : SHM_STEPS[m.k.i];
    if (was !== m.k.i + "/" + m.k.phase) flags.shmStep = m.step;
    if (m.k.fin && !m.fin) { m.fin = true; m.finT = 0; shmOffOut(m, SHS.back.undockT); }
  }
  if (m.fin) m.finT += dt;
  // the drag handed back to the ship only once he lifts or centres it
  // (the finger that held the booster to its go is still the mission's until it LIFTS: it was a hold, centred from the
  // start, so "back under the deadzone" would hand the ship over at once and his drag off the star would turn it)
  if (m.dragHeld && !state.touching) m.dragHeld = false;
  if (m.sweepT >= 0) m.sweepT += dt;
  // the hand: moving by itself (the rise, the stow), held along the lift, the springs, the sway, the spin
  shmArmFrame(m, dt);
  const st = m.step;
  if (!m.armFrom && st !== "home") {
    if (st === "capture") { shmPin(m.sel, m.tip); if (!m.captured) { m.tip.x -= m.mark[0] * SHS.capture.nudge; m.tip.z += m.mark[1] * SHS.capture.nudge; m.tip.y += SHS.capture.hover; } }
    else if (m.held && (st === "lift" || st === "antennas" || st === "wings" || st === "release")) shmLiftTip(m);
  }
  if (st === "reach" || (st === "choose" && m.k.phase === "pay")) m.fingers = 1;
  else if (st === "capture") m.fingers = 1 - m.cap;
  else if (m.held) m.fingers = st === "release" ? m.open : 0;
  else if (st === "release") m.fingers = 1;
  else if (m.armFrom) m.fingers = Math.max(0, 1 - 2 * m.armT / m.armDur);
  else m.fingers = 0;
  for (let i = 0; i < 3; i++) if (m.ant[i] && m.antT[i] < SHS.antennas.springT) m.antT[i] = Math.min(SHS.antennas.springT, m.antT[i] + dt);
  for (let j = 0; j < 2; j++) if (m.wingLit[j] > 0 && m.wingLit[j] < 1) m.wingLit[j] = Math.min(1, m.wingLit[j] + dt / SHS.wings.litT);
  const L = SHS.lift;
  m.swayV += (-L.swayK * m.sway - L.swayD * m.swayV) * dt; m.sway += m.swayV * dt;
  m.swayZV += (-L.swayK * m.swayZ - L.swayD * m.swayZV) * dt; m.swayZ += m.swayZV * dt;
  if (m.spinT >= 0) { m.spinT += dt; m.spin = L.spin * Math.PI * 2 * (1 - Math.pow(1 - clamp(m.spinT / L.spinT, 0, 1), 2)); if (m.spinT >= L.spinT) { m.spin = 0; m.spinT = -1; } }
  // free: floating up, then still (the drum turning like a frisbee); climbing on its booster
  if (m.free) {
    const F = m.free;
    F.t += dt;
    if (m.climbT < 0) F.off.copy(F.from).lerp(F.to, smoothstep(0, 1, clamp(F.t / SHS.release.riseT, 0, 1)));
    if (shmSatKind(m) === "drum") m.spin += SHS.release.spin * dt;
  }
  if (m.climbT >= 0 && m.free) {
    m.climbT += dt;
    const B = SHS.booster, u = clamp(m.climbT / B.climbT, 0, 1);
    m.free.climb = B.climb * shScale() * u * u;
    m.free.off.copy(m.free.to).addScaledVector(shmB.copy(shmClimbDir).applyQuaternion(m.free.q), m.free.climb);
    // (the star twinkles out over `screen.hold` at the top of its climb; then the picture arrives on the screen)
    if (m.climbT >= B.climbT + SHS.screen.hold) { m.pic = Math.min(1, m.pic + dt / SHS.screen.fadeT); if (!m.chimed) { m.chimed = true; m.sounds.chime++; chime(); } }
  }
  if (m.popT >= 0) m.popT += dt;
  // the drawn offset easing out (after the payoff, or on the house): never snapped, exactly zero at its end
  if (m.offFrom) {
    m.offT += dt;
    const k = 1 - smoothstep(0, 1, clamp(m.offT / m.offDur, 0, 1));
    m.lat = m.offFrom[0] * k; m.fore = m.offFrom[1] * k;
    if (m.offT >= m.offDur) { m.lat = m.fore = 0; m.offFrom = null; flags.shmSatOffOuts = (flags.shmSatOffOuts || 0) + 1; }
  }
  if (sh.w && (sh.phase === "reentry" || sh.phase === "glide" || sh.phase === "final" || sh.phase === "rollout" || sh.phase === "stopped")) m.gone = true;
  shmSatCamFrame(m, dt);
  shmSatDraw(m);
}
function shmOffOut(m, dur) { if (m.lat === 0 && m.fore === 0) return; m.offFrom = [m.lat, m.fore]; m.offT = 0; m.offDur = dur; }
// the kit's displays for this frame (none in pieces, none after the house or the payoff)
function shmSatDraw(m) {
  if (m.step === "home" || m.fin || state.exploding || !shActive()) { mkHide(); return; }
  mk.numAvoid = m.k.rows[m.k.i].key === "booster" && !m.k.fin ? shmNumAvoid(m) : null;
  m.kitWait = shmKitWait(m, SHS.cam.settle);
  mkDraw(m, m.k, state.gameT || 0);
  const capt = m.k.rows[m.k.i].key === "capture" && !m.k.fin;
  mkSightShow(capt, capt ? mk.sight : null);
  // (v239 r3: the knob he drags pulses as every handle does -- harder from t1 -- until it is home)
  if (capt && mk.sight) mkSightDraw(m.mark[0], m.mark[1], shmCapGeo().s, m.captured, m.cap, m.captured ? 0 : (m.k.lvl >= 1 ? MK.pulse.strong : MK.pulse.base) * (0.5 + 0.5 * Math.sin((state.gameT || 0) * MK.pulse.rate)), shmCapGeo().k * mk.sight.R);
}
// (C3) what the count's digit keeps out of: his target (a touch radius round it) and the satellite's drawn box
const shmNaBox = new THREE.Box3(), shmNaV = new THREE.Vector3(), shmNaO = { x: 0, y: 0, r: 0, box: { x0: 0, x1: 0, y0: 0, y1: 0 }, btnPool: [], btns: [] };
function shmNumAvoid(m) {
  const ts = m.ts, t = ts && ts[0], B = shm.built && shm.built.satellite;
  if (!t || t.off || !B) return null;
  const o = B.sats[Math.max(0, m.sel)];
  o.updateMatrixWorld(true); camera.updateMatrixWorld();
  shmNaBox.setFromObject(o);
  const b = shmNaO.box; b.x0 = b.y0 = Infinity; b.x1 = b.y1 = -Infinity;
  for (let c = 0; c < 8; c++) {
    shmNaV.set(c & 1 ? shmNaBox.max.x : shmNaBox.min.x, c & 2 ? shmNaBox.max.y : shmNaBox.min.y, c & 4 ? shmNaBox.max.z : shmNaBox.min.z);
    shmPx(shmNaV, shmPxA); if (shmPxA.off) continue;
    b.x0 = Math.min(b.x0, shmPxA.x); b.x1 = Math.max(b.x1, shmPxA.x); b.y0 = Math.min(b.y0, shmPxA.y); b.y1 = Math.max(b.y1, shmPxA.y);
  }
  shmNaO.x = t.x; shmNaO.y = t.y; shmNaO.r = mkHitR();
  // (v239 r6) every button shown this frame: the numeral kept off each
  let n = 0; shmNaO.btns.length = 0;
  for (const id in BUTTONS) {
    const e = el[id];
    if (!e || e.classList.contains("hidden") || !e.offsetWidth) continue;
    const r = e.getBoundingClientRect(), q = shmNaO.btnPool[n] || (shmNaO.btnPool[n] = { x0: 0, x1: 0, y0: 0, y1: 0 });
    q.x0 = r.left; q.x1 = r.right; q.y0 = r.top; q.y1 = r.bottom; n++; shmNaO.btns.push(q);
  }
  return shmNaO;
}
// the sight's place: in the picture he can see, at its side or bottom (its band then kept clear by the cameras)
function shmSightPlace(m) {
  const r = shmRectPx(true);
  const p = mkSightPlace(r, SHS.capture.size, SHS.capture.sizePx);
  if (!mk.sight || Math.abs(mk.sight.cx - p.cx) > 0.5 || Math.abs(mk.sight.cy - p.cy) > 0.5 || Math.abs(mk.sight.R - p.R) > 0.5) mk.sight = p;
  mkSightShow(true, mk.sight);
}
// the harness's staging door (A12 a): this flight's satellite mission put at step n (1-based), `sel` chosen -- never
// called by the game (as shm.off is never set by it)
function shmSatStage(n, sel) {
  const m = sh.m;
  if (!m || m.key !== "satellite" || m.step === "home") return false;
  m.stageSel = sel || 0;
  mkStageTo(m, m.k, n);
  m.step = SHM_STEPS[m.k.i]; flags.shmStep = m.step;
  return true;
}

// the house, at any step: what is held whisked up and away; the arm snaps home; the offset eased out; the count down
// and every display of the kit gone on the frame of the press; still in the bay: it rides home
function shmSatSkip(m) {
  mkHide();
  if (m.counting || m.aCounting) { if (countdownClear("shuttleMission")) el.bigNum.classList.remove("sky"); m.counting = false; m.aCounting = false; }
  if (m.held) {
    shmLetGo(m);
    m.free.to.copy(m.free.off).addScaledVector(shmB.set(0, 1, 0).applyQuaternion(sh.Q), SHS.release.skipRise * shScale());
    m.free.from.copy(m.free.off); m.free.t = 0;
  }
  if (!m.stowed || m.armFrom) shmArmTo(m, shmStow, SHMA.skipStowT);
  shmOffOut(m, SHS.back.offOut);
  m.step = "home";
  m.dragHeld = false;
}
// his drag is the mission's from step 1 to the tenth star (the parent's default: it never turns the ship meanwhile);
// a finger still down then stays the mission's until it lifts or centres
function shmSatDragMine(m) { return (!m.skipped && !m.given) || m.dragHeld; }
// the mission's cameras, chase and seat: from step 1 through the payoff
function shmSatCamW(m) { return !m.skipped && m.step !== "home" && (!m.fin || m.finT < 0) ? 1 : 0; }
function shmSatAft(m) { return shmSatCamW(m) > 0; }
// the house is steady (shown, never pulsing) from step 1 until the tenth star
function shmSatHouseCalm(m) { return !m.given && m.step !== "home"; }
// the doors (A1): this mission's only -- his hold opens them; every other flight's are the orbit's clock
// (on the house too: where his hold left them, never jumped open by the clock; the way home closes them from there)
function shmSatDoors(m) { return m.doors; }

// ---- THE CAMERAS: each step's things fitted into what he can see --------------------------------------------------
// the part of the screen he can see, as px: between the dash and the brow, inside the pillars, beside the buttons on a
// wide screen and under them on a tall one, under the strip, beside the sight (A5) -- `pad` px in
const shmRectC = { key: "", r: { x0: -1, x1: 1, y0: -1, y1: 1 }, px: null, pxNoSight: null };
function shmRectMeasure() {
  let btns = ""; for (const id in BUTTONS) if (el[id] && !el[id].classList.contains("hidden")) btns += id[0] + id.length;
  const W = innerWidth, H = innerHeight, key = W + "x" + H + (state.viewChase ? "c" : "s") + (el.dash && el.dash.offsetHeight ? "d" : "") + btns + "|" + mkBandsKey();
  if (shmRectC.key === key) return shmRectC;
  shmRectC.key = key;
  let x0 = 0, x1 = W, y0 = 0, y1 = H;
  const shown = e => { if (!e || e.classList.contains("hidden")) return false; const cs = getComputedStyle(e); return cs.display !== "none" && cs.visibility !== "hidden" && e.offsetWidth > 0; };
  if (shown(el.dash)) y1 = Math.min(y1, el.dash.getBoundingClientRect().top);
  for (const id of ["brow", "pillarL", "pillarR"]) {
    const e = document.getElementById(id);
    if (!shown(e)) continue;
    const r = e.getBoundingClientRect();
    if (id === "brow") y0 = Math.max(y0, r.bottom); else if (id === "pillarL") x0 = Math.max(x0, r.right); else x1 = Math.min(x1, r.left);
  }
  for (const id in BUTTONS) {
    const e = el[id];
    if (!shown(e)) continue;
    const r = e.getBoundingClientRect();
    if (r.top >= y1 - 1 || r.width < 2) continue;   // (in the dash)
    if (W > H) { if (r.left + r.width / 2 < W / 2) x0 = Math.max(x0, r.right); else x1 = Math.min(x1, r.left); }
    else { if (r.top + r.height / 2 < H / 2) y0 = Math.max(y0, r.bottom); else y1 = Math.min(y1, r.top); }
  }
  // (v239, A5) the kit's bands: the strip bites the top; the sight its side or bottom
  let noSight = null;
  for (const b of mkBands()) {
    if (b.name === "sight") { noSight = { x0, x1, y0, y1 }; if (b.edge === "right") x1 = Math.min(x1, b.x0); else y1 = Math.min(y1, b.y0); }
    else y0 = Math.max(y0, b.y1);
  }
  const p = SHM.cam.pad;
  shmRectC.px = { x0: x0 + p, x1: x1 - p, y0: y0 + p, y1: y1 - p };
  shmRectC.pxNoSight = noSight ? { x0: noSight.x0 + p, x1: noSight.x1 - p, y0: noSight.y0 + p, y1: noSight.y1 - p } : shmRectC.px;
  shmRectC.r = { x0: (x0 + p) / W * 2 - 1, x1: (x1 - p) / W * 2 - 1, y0: 1 - (y1 - p) / H * 2, y1: 1 - (y0 + p) / H * 2 };
  return shmRectC;
}
function shmRect() { return shmRectMeasure().r; }
// (px; `whole`: as if the sight were not there -- where the sight itself is placed)
function shmRectPx(whole) { const C = shmRectMeasure(); return whole ? C.pxNoSight : C.px; }
// that rect, `inset` px further in on every side (a tap step's rings must be inside it whole), as ndc
function shmRectIn(inset) {
  const r = shmRect(), W = innerWidth, H = innerHeight, ix = inset / W * 2, iy = inset / H * 2;
  const o = shmRectInO; o.x0 = r.x0 + ix; o.x1 = r.x1 - ix; o.y0 = r.y0 + iy; o.y1 = r.y1 - iy;
  if (o.x1 - o.x0 < 0.2) { const c = (r.x0 + r.x1) / 2; o.x0 = c - 0.1; o.x1 = c + 0.1; }
  if (o.y1 - o.y0 < 0.2) { const c = (r.y0 + r.y1) / 2; o.y0 = c - 0.1; o.y1 = c + 0.1; }
  return o;
}
const shmRectInO = { x0: 0, x1: 0, y0: 0, y1: 0 };
const shmFD = new THREE.Vector3();
// the seat window's eye (raw, the ship's frame): `dist` behind and above `look`, `elev` deg down -- lower on a taller screen
function shmAspectK() { const A = SHM.aft; return clamp((camera.aspect - A.aspect[0]) / (A.aspect[1] - A.aspect[0]), 0, 1); }
// (v239) the steps whose things lie ALONG the bay (the doors, the three satellites, the reach, the ring behind) are seen
// turned to starboard on a wide screen, so the bay's length runs across it; the rest straight from behind (a wing, a
// pair of antennas, lie across it)
// (v239 r2: step 9's ring is seen straight from behind, so the tail is DOWN the picture in both views -- its strip
// picture, its track and his drag all agree)
const SHM_ALONG = { doors: 1, choose: 1, reach: 1 };
// (v239 r3) the steps seen from their own direction, both views (TUNE sat.cam.views): the lift UP the picture; a wing
// across it, close; the skirt down it; the climb away up it, until the picture arrives
function shmSatView(m) {
  const V = SHS.cam.views, key = shmStepKey(m) || (m && m.k && m.k.fin ? "booster" : "");
  if (key === "lift") return V.lift[Math.max(0, m.sel)] || V.lift[0];
  if (key === "wings") return shmSatPartsOf(m).skirt ? V.skirt : V.wings;
  if (key === "booster" && m.climbT >= 0 && m.climbT < SHS.booster.climbT + SHS.screen.hold) return V.climb;
  return null;
}
function shmStepKey(m) { return m && m.k && !m.k.fin ? m.k.rows[m.k.i].key : ""; }
function shmAzK(m) { return SHM_ALONG[shmStepKey(m)] ? shmAspectK() : 0; }
function shmElev(m, e) { return shmStepKey(m) === "choose" ? Math.max(e, SHM.cam.steep) : e; }
function shmAftEye(out, m) {
  const mm = m || sh.m, A = SHM.aft, k = shmAspectK();
  // (v239 r2, C2: the satellite's window looks down steeper, over his own tail and fin into the bay; the dock's is its own)
  const EL = mm && mm.key === "satellite" ? SHS.seat.elev : A.elev;
  const e = shmElev(mm, EL[0] + (EL[1] - EL[0]) * k) * DEG, az = (A.az[0] + (A.az[1] - A.az[0]) * shmAzK(mm)) * DEG;
  return out.fromArray(A.look).add(shmFD.set(Math.sin(az) * Math.cos(e), Math.sin(e), Math.cos(az) * Math.cos(e)).multiplyScalar(A.dist));
}
// each step's things (world), into a pool of vectors kept from load (no allocation a frame)
const shmCamPool = []; for (let i = 0; i < 160; i++) shmCamPool.push(new THREE.Vector3());
const shmCamArr = [];
let shmCamN = 0;
function shmCamPush(v) { if (shmCamN < shmCamPool.length) shmCamPool[shmCamN++].copy(v); }
// a ball of radius r (raw) round a raw point c, in his ship (q: the cameras' frame)
function shmCamBallRaw(c, r, q) { const s = shScale(); for (let a = 0; a < 6; a++) { shmFD.set(a === 0 ? 1 : a === 1 ? -1 : 0, a === 2 ? 1 : a === 3 ? -1 : 0, a === 4 ? 1 : a === 5 ? -1 : 0).multiplyScalar(r).add(c); shmWorld(shmFD, shmCamC, q); shmCamPush(shmCamC); } }
function shmCamBallW(c, r) { for (let a = 0; a < 6; a++) { shmCamC.set(a === 0 ? 1 : a === 1 ? -1 : 0, a === 2 ? 1 : a === 3 ? -1 : 0, a === 4 ? 1 : a === 5 ? -1 : 0).multiplyScalar(r).add(c); shmCamPush(shmCamC); } }
const shmCamC = new THREE.Vector3(), shmCamT = new THREE.Vector3(), shmCamT2 = new THREE.Vector3();
// (the step's middle, its own: shmArmPose, asked for the hand's wrist, writes shmA..shmD)
const shmCamM = new THREE.Vector3();
// (v239 r3, the strip over the satellite on the iPad: balls round its middle were smaller than it is drawn) the corners
// of satellite i's own drawn box (raw: `wings` out or rolled) about a raw middle, in his ship
function shmCamBox(i, mid, wings, q) {
  const B = shm.built && shm.built.satellite; if (!B) return;
  const U = B.sats[i].userData, bx = wings === "F" ? U.boxF : wings ? U.boxW : U.box0;
  for (let c = 0; c < 8; c++) { shmFD.set(c & 1 ? bx.max.x : bx.min.x, c & 2 ? bx.max.y : bx.min.y, c & 4 ? bx.max.z : bx.min.z).add(mid); shmWorld(shmFD, shmCamC, q); shmCamPush(shmCamC); }
}
// (v240, QUEUE note a) where a wing's ring and track START: `ringAt` along it (or as far as he has pulled it), moved on
// toward the tip, `wings.clearStep` at a time up to `wings.clearMax`, until the ring's middle is clear of every OTHER
// satellite's drawn box on the screen by half a touch radius -- the dish's second wing began on the dimmed gold one
const shmWbox = new THREE.Box3(), shmWc = new THREE.Vector3(), shmWpx = { x: 0, y: 0, off: false }, shmWboxes = [];
function shmWingOthersPx(m) {
  const B = shm.built && shm.built.satellite; shmWboxes.length = 0; if (!B) return shmWboxes;
  for (let i = 0; i < B.sats.length; i++) {
    const o = B.sats[i]; if (i === m.sel || !o.visible) continue;
    shmWbox.setFromObject(o); const r = { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 }; let ok = true;
    for (let c = 0; c < 8; c++) { shmWc.set(c & 1 ? shmWbox.max.x : shmWbox.min.x, c & 2 ? shmWbox.max.y : shmWbox.min.y, c & 4 ? shmWbox.max.z : shmWbox.min.z); shmPx(shmWc, shmWpx); if (shmWpx.off) { ok = false; break; } r.x0 = Math.min(r.x0, shmWpx.x); r.x1 = Math.max(r.x1, shmWpx.x); r.y0 = Math.min(r.y0, shmWpx.y); r.y1 = Math.max(r.y1, shmWpx.y); }
    if (ok) shmWboxes.push(r);
  }
  return shmWboxes;
}
function shmWingStartU(m, j, ax) {
  const W = SHS.wings, u0 = Math.max(m.wing[j], W.ringAt);
  if (m.wing[j] > W.ringAt || ax.off) return u0;
  const bx = shmWingOthersPx(m), pad = mkHitR() / 2;
  for (let u = u0; u <= W.clearMax + 1e-6; u += W.clearStep) {
    const x = ax.x0 + (ax.x1 - ax.x0) * u, y = ax.y0 + (ax.y1 - ax.y0) * u;
    if (bx.every(r => x < r.x0 - pad || x > r.x1 + pad || y < r.y0 - pad || y > r.y1 + pad)) return u;
  }
  return u0;
}
// (v239 r3) a target's ring, as a ball round a raw point the size its touch radius is drawn there by the camera now: the
// drag-along steps keep their rings whole inside the picture by this, not by shrinking the whole picture by a radius
function shmCamRing(raw, q) { shmWorld(raw, shmCamT, q); shmCamBallW(shmCamT, shmPxSize(shmCamT, mkHitR() + SHS.cam.ringPad)); }
// (v239 r5) a track's END, as a ball the size of its last chevron (and `endPad` px) round a raw point: the track whole
function shmCamEnd(raw, q) { shmWorld(raw, shmCamT, q); shmCamBallW(shmCamT, shmPxSize(shmCamT, MK.cue.chev / 2 + SHS.cam.endPad)); }
// the hand at a raw end, and its wrist above it (the strip never over either)
function shmCamHand(tip, q, wrist) { const C = SHS.cam; shmCamBallRaw(tip, C.hand, q); if (wrist) shmCamBallRaw(shmArmPose(tip).wr, C.wrist, q); }
function shmSatCamPts(m, q) {
  shmCamN = 0;
  const step = m.k.fin ? "booster" : m.k.rows[m.k.i].key, s = shScale(), sel = Math.max(0, m.sel), C = SHS.cam, SR = C.satR;
  const wingSpan = (SHS.gold.w / 2 + SHS.wings.len + C.part);
  if (step === "doors") {
    for (const c of C.doorsBox) { shmWorld(shmA.fromArray(c), shmCamC, q); shmCamPush(shmCamC); }
  } else if (step === "choose") {
    // (a tap's targets fill the picture: the rings two radii apart on every screen, A3; each one whole, v239 r3)
    for (let i = 0; i < 3; i++) { shmCamBox(i, shmBayV[i], "F", q); shmCamRing(shmBayV[i], q); }
  } else if (step === "reach") {
    shmCamBallRaw(shmPin(sel, shmA), SR, q); shmCamRing(shmA, q);   // (the socket's ring whole; never the moving hand's -- the camera never moves under his finger)
    shmCamBox(sel, shmBayV[sel], "F", q);
    if (m.box) for (const [x, z] of [[m.box.x0, m.box.z0], [m.box.x1, m.box.z1], [m.box.x0, m.box.z1], [m.box.x1, m.box.z0]]) { shmWorld(shmA.set(x, m.box.y, z), shmCamC, q); shmCamPush(shmCamC); }
  } else if (step === "capture") {
    shmCamBallRaw(shmPin(sel, shmA), C.pin, q);
    shmCamBox(sel, shmBayV[sel], "F", q);
    // (the hand over it, its wrist above: the strip never over either)
    shmCamHand(m.tip, q, true);
  } else if (step === "lift") {
    // (its two ends, the whole satellite at each, the hand on it -- seen from its own direction, so the way out runs UP
    // the picture: shmSatView)
    // (the ring where his finger lands, whole; at the top the step is done, so no ring there)
    shmCamBox(sel, shmBayV[sel], "F", q); shmCamHand(shmPin(sel, shmA), q, false);
    shmCamBox(sel, shmHeldAt(shmTopV, shmA), "F", q); shmCamHand(shmTopV, q, true);
    shmCamRing(shmHeldAt(shmPin(sel, shmCamT2), shmCamT2), q);   // (its target where the lift starts: shmLiftAxis's start)
  } else if (step === "antennas") {
    const mid = shmHeldAt(shmTopV, shmCamM), P = SHM_SAT_PARTS[sel];
    // (the whole satellite, every antenna sprung, and the hand on it: one framing for the step)
    shmCamBox(sel, mid, false, q); shmCamHand(shmTopV, q, true);
    for (const a of P.ant) shmCamBallRaw(shmA.copy(mid).add(shmAntMid(a, shmC)), C.part, q);
  } else if (step === "wings") {
    const mid = shmHeldAt(shmTopV, shmCamM), P = SHM_SAT_PARTS[sel];
    shmCamBox(sel, mid, !!P.skirt, q); shmCamBallRaw(shmTopV, P.skirt ? C.skirtHand : C.hand, q);
    // (v239 r3, the critic: the satellite 40 px in the widest shot) the satellite and its wings, from the wings' own
    // direction (shmSatView); the skirt dropped down the picture, its box with the skirt down.
    // (v239 r5, the critic: the second wing's track left the picture) the wing he is on, close: its ring where his finger
    // lands (at `ringAt` along it) whole, and its track's END, at the tip, its chevron whole -- so once the camera has
    // come round to the second wing its track ends inside the picture; while it is still coming round, that track is
    // not drawn (shmCamSettled). The skirt: both halves framed at once (they hang side by side), each one's track from
    // its start ring to where it ends
    const j = Math.max(0, shmWingCur(m));
    if (!P.skirt) {
      const w = P.wings[j];
      shmCamBallRaw(shmA.copy(mid).add(shmC.set(w.dir * wingSpan, 0, 0)), C.wingEnd, q);
      shmCamRing(shmA.copy(mid).add(shmC.set(w.dir * (SHS.gold.w / 2 + SHS.wings.len * SHS.wings.ringAt), 0, 0)), q);
      shmCamEnd(shmA.copy(mid).add(shmC.set(w.dir * (SHS.gold.w / 2 + SHS.wings.len), 0, 0)), q);
    } else for (const sd of [-1, 1]) {
      shmCamRing(shmA.copy(mid).add(shmC.set(sd * SHS.drum.r * (SHS.wings.skirtX + SHS.wings.skirtOut), -P.half, 0)), q);
      shmCamEnd(shmA.copy(mid).add(shmC.set(sd * SHS.drum.r * (SHS.wings.skirtX + SHS.wings.skirtOut), -P.half - (SHS.wings.skirt - 0.1), 0)), q);
    }
  } else if (step === "release") {
    const mid = shmHeldAt(shmTopV, shmCamM), P = SHM_SAT_PARTS[sel];
    // (v239 r3: the hand he holds and the satellite in it, close -- its rise after the hold is step 9's framing)
    shmCamHand(shmTopV, q, true); shmCamRing(shmTopV, q); shmCamBox(sel, mid, true, q);
  } else if (step === "back") {
    const y = SHS.bay[0][1], F = SHS.back.fore, R = SHS.back.ringR;
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; shmWorld(shmA.set(Math.cos(a) * R, y, F + Math.sin(a) * R), shmCamC, q); shmCamPush(shmCamC); }
    // (the ship he slides)
    shmCamBallRaw(shmA.set(0, y, 0), C.ship, q);
    for (const sd of [-1, 1]) shmCamBallRaw(shmA.set(sd * SHS.back.lat, y, 0), C.side, q);
    if (m.free) { const mid = shmHeldAt(shmTopV, shmCamM).addScaledVector(shmUp, SHS.release.rise); shmCamBallRaw(mid, SHM_SAT_PARTS[sel].skirt ? C.skirtR : wingSpan * C.spanK, q); }
  } else {
    const mid = shmHeldAt(shmTopV, shmCamM).addScaledVector(shmUp, SHS.release.rise);
    const S = SHS.screen, scr = shmA.fromArray(S.at).add(shmC.set(0, 0, SHS.back.fore));
    if (m.climbT >= SHS.booster.climbT + SHS.screen.hold) shmCamBallRaw(scr, Math.max(S.w, S.h) * C.screenK, q);   // (the picture arrives: the screen, close)
    else if (m.climbT >= 0) {
      // (v239 r3, the critic: the payoff out of the picture) from its start, whole and big, to the star at the top of its
      // climb -- up and AWAY (booster.dir) from a camera low behind it (shmSatView), held still the whole climb: it goes
      // up the picture and shrinks to the star
      shmCamBox(sel, mid, true, q);
      shmCamBallRaw(shmSatClimbEnd(mid, shmC), C.climbEnd, q);
      shmCamBallRaw(shmA.set(0, SHS.bay[0][1], 0), C.ship, q);   // (and his own ship under it: the seat's frames lost it below the dash)
    } else {
      shmCamBox(sel, mid, true, q);
      shmCamBallRaw(scr, Math.max(S.w, S.h) * C.screenFar, q);
    }
  }
  shmCamArr.length = shmCamN;
  for (let i = 0; i < shmCamN; i++) shmCamArr[i] = shmCamPool[i];
  return shmCamArr;
}
const shmCamFwd = new THREE.Vector3(), shmCamUp = new THREE.Vector3(), shmCamPos = new THREE.Vector3(), shmCamLook = new THREE.Vector3(), shmCamL0 = new THREE.Vector3();
// (v239 r3: the choice, the reach, the lift, the wings and the release keep their rings whole by shmCamRing -- a ball the
// ring's size round each target -- not by a rect shrunk on every side, which in a landscape phone left 109 px of 205)
const SHM_TAP_STEPS = { antennas: 1, booster: 1, doors: 1 };
function shmSatCamFrame(m, dt) {
  const chase = !!state.viewChase;
  // (v240, the smaller list: the mission's camera not on, nothing of it is still coming -- `camOff` left from the last
  // view kept a cue waiting after a change of view mid-wings)
  if (chase ? shm.camW <= 0 && shmSatCamW(m) <= 0 : !shmAftView()) { m.cSnap = true; m.camOff = 0; return; }
  if (m.cView !== chase) { m.cView = chase; m.cSnap = true; }
  const q = m.camQ || sh.Q;
  // (v239 r3: the camera CUTS to the climb as the booster fires -- eased, it swung with the satellite and the climb barely
  // rose up the picture in its first seconds)
  const SV0 = shmSatView(m);
  if (SV0 === SHS.cam.views.climb && m.lastSV !== SV0) m.cSnap = true;
  m.lastSV = SV0;
  shmCamUp.set(0, 1, 0).applyQuaternion(q);
  const SV = SV0;
  if (SV) {
    const k = shmAspectK(), e = (SV.elev[0] + (SV.elev[1] - SV.elev[0]) * k) * DEG, az = (SV.az[0] + (SV.az[1] - SV.az[0]) * k) * DEG;
    shmCamFwd.set(-Math.sin(az) * Math.cos(e), -Math.sin(e), -Math.cos(az) * Math.cos(e)).applyQuaternion(q);
  } else if (chase) {
    const C = SHM.cam, e = shmElev(m, C.elev) * DEG, az = (C.az[0] + (C.az[1] - C.az[0]) * shmAzK(m)) * DEG;
    shmCamFwd.set(-Math.sin(az) * Math.cos(e), -Math.sin(e), -Math.cos(az) * Math.cos(e)).applyQuaternion(q);
  } else shmCamFwd.fromArray(SHM.aft.look).sub(shmAftEye(shmA)).normalize().applyQuaternion(q);
  const step = m.k.fin ? "booster" : m.k.rows[m.k.i].key;
  const pts = shmSatCamPts(m, q);
  if (!pts.length) { m.camOff = 0; return; }
  // (a step whose targets get a ring: the rect `hit` px in, so every ring is inside it whole)
  // (v239 r3: once fired there is nothing left to touch -- the climb gets the whole picture)
  const rect = SHM_TAP_STEPS[step] && !(step === "booster" && m.climbT >= 0) ? shmRectIn(mkHitR()) : shmRect();
  mkFit(shmCamFwd, shmCamUp, pts, rect, shmCamPos, shmCamLook);
  // (v239 r5: a view may fill the picture further than the rest -- the skirt's, framed close)
  mkFitFill(shmCamFwd, pts, rect, shmCamPos, shmCamLook, SHS.cam.passes, (SV && SV.fill) || SHS.cam.fill, SHS.cam.near * shScale());
  shmCamPos.sub(sh.P); shmCamLook.sub(sh.P);
  shmSatReach(m);
  if (m.cSnap || !m.cP) { m.cP = shmCamPos.clone(); m.cL = shmCamLook.clone(); m.cSnap = false; }
  else { const k = 1 - Math.exp(-dt / SHM.cam.ease); m.cP.lerp(shmCamPos, k); m.cL.lerp(shmCamLook, k); }
  // (v239 r5) how far the camera still has to come to its framing (raw m): a cue that must lie inside the picture waits
  m.camOff = Math.max(m.cP.distanceTo(shmCamPos), m.cL.distanceTo(shmCamLook)) / shScale();
}
// (v244, the reach) the satellite's framing is measured every frame: the kit's correction (pulled back, slid sideways)
// measured with no finger down, and the same correction (its pull-back and its slide, in the look's own frame) kept
// while his finger is down -- what he touches never jumps under it
const shmRcR = new THREE.Vector3(), shmRcU = new THREE.Vector3(), shmRcF = new THREE.Vector3(), shmRcL = new THREE.Vector3(), shmRcP = new THREE.Vector3();
function shmSatReach(m) {
  shmRcF.subVectors(shmCamLook, shmCamPos); const D = shmRcF.length(); if (!(D > 1e-6)) return;
  shmRcF.multiplyScalar(1 / D); shmRcR.crossVectors(shmRcF, shmCamUp).normalize(); shmRcU.crossVectors(shmRcR, shmRcF).normalize();
  // (the correction kept in the base framing's own axes, both ends of the look, as a share of its length: under his
  // finger the same correction is put back on the framing as it moves, so the camera does not jump)
  const C = m.reachC || (m.reachC = { p: [0, 0, 0], l: [0, 0, 0] });
  if (!state.touching || !m.reachSet) {
    shmRcL.copy(shmCamLook); shmRcP.copy(shmCamPos);
    mkReachFit(m, m.k, sh.P, shmCamPos, shmCamLook, shmCamUp);
    shmRcP.subVectors(shmCamPos, shmRcP); shmRcL.subVectors(shmCamLook, shmRcL);
    C.p[0] = shmRcP.dot(shmRcR) / D; C.p[1] = shmRcP.dot(shmRcU) / D; C.p[2] = shmRcP.dot(shmRcF) / D;
    C.l[0] = shmRcL.dot(shmRcR) / D; C.l[1] = shmRcL.dot(shmRcU) / D; C.l[2] = shmRcL.dot(shmRcF) / D;
    m.reachSet = true;
  } else {
    shmCamPos.addScaledVector(shmRcR, C.p[0] * D).addScaledVector(shmRcU, C.p[1] * D).addScaledVector(shmRcF, C.p[2] * D);
    shmCamLook.addScaledVector(shmRcR, C.l[0] * D).addScaledVector(shmRcU, C.l[1] * D).addScaledVector(shmRcF, C.l[2] * D);
  }
}
// (v244, the reach) the ring he slides it into as DRAWN (shmSatDraw: flat in the ship's plane, at the top of its pulse,
// its rim and dark edge): `back.reachN` points round it, each its tube's width on the screen -- measured by the kit's fit
const shmBackRP = [], shmBackRW = new THREE.Vector3();
function shmBackRingReach() {
  const K = SHS.back, y = SHS.bay[0][1], R = K.ringR * (1 + K.pulse), n = K.reachN, tube = (K.tube / 2 + K.edge) * shScale();
  shmBackRP.length = 0;
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2; shmWorld(shmA.set(Math.cos(a) * R, y, K.fore + Math.sin(a) * R), shmBackRW); shmPx(shmBackRW, shmPxA);
    shmBackRP.push({ x: shmPxA.x, y: shmPxA.y, r: Math.max(MK.cue.chev / 2, tube / shmPxSize(shmBackRW, 1)), off: !!shmPxA.off });
  }
  return shmBackRP;
}
// the chase framing: the mission's camera, as an offset (`what` "off") or a look (`what` "look") from him
function shmSatChase(m, nose, out, what) {
  if (!m.cP) return out.set(0, 0, 0);
  out.copy(what === "off" ? m.cP : m.cL);
}
// the aft-deck window: the camera set
function shmSatSeat(m, dt) {
  if (!m.cP) shmSatCamFrame(m, dt);
  camera.position.copy(sh.P).add(m.cP);
  camera.up.set(0, 1, 0).applyQuaternion(m.camQ || sh.Q);
  camera.lookAt(shmCamL0.copy(sh.P).add(m.cL));
}

// ---- built once (the three satellites, the control screen and its picture, the ring, the sun's sweep, the booster's
// flame and star; the arm's shapes and paints) -- on the missions' own stream, at load ----------------------------------
function shmSatBuildOne(kind, P) {
  const g = new THREE.Group(); g.name = "shmSat_" + kind;
  const mats = [];
  const mat = (color, emissive) => { const mt = new THREE.MeshLambertMaterial({ color, emissive: emissive || 0x000000 }); mt.userData.c0 = new THREE.Color(color); mt.userData.e0 = new THREE.Color(emissive || 0); mats.push(mt); return mt; };
  const add = (geo, mt, x, y, z, parent) => { const o = new THREE.Mesh(geo, mt); o.position.set(x || 0, y || 0, z || 0); o.castShadow = false; (parent || g).add(o); return o; };
  const ink = mat(0x23282f), white = mat(0xf2f4f7, 0x3a3e44), yellow = mat(0xffd23e, 0x4a3608), cell = mat(0x2b4fb0, 0x0a1430);
  // (cells: each lit paint and the wing it lights, -1 for all of them)
  const U = { kind, mats, ants: [], antBalls: [], wings: [], rolls: [], skirts: [], cells: [], pinBall: null };
  const moving = new Set();
  let half;
  if (kind === "gold") {
    const S = SHS.gold; half = S.h / 2;
    add(new THREE.BoxGeometry(S.w, S.h, S.w), mat(0xd4a72c, 0x3a2a06));
    add(new THREE.BoxGeometry(S.w * 0.7, S.h * 0.5, 0.06), white, 0, -0.1, S.w / 2 + 0.03);
  } else if (kind === "dish") {
    const S = SHS.dish; half = S.h / 2;
    add(new THREE.BoxGeometry(S.w, S.h, S.w), mat(0x2f6fd0, 0x0c1a33));
    const dish = add(new THREE.SphereGeometry(S.dishR, 20, 6, 0, Math.PI * 2, Math.PI * 0.62, Math.PI * 0.38), mat(0xf2f4f7, 0x4a4e54), 0, half + S.dishR * 0.95, 0);
    dish.material.side = THREE.DoubleSide;
  } else {
    const S = SHS.drum; half = S.h / 2;
    add(new THREE.CylinderGeometry(S.r, S.r, S.h, 24), mat(0xc9ced6, 0x30343a));
    add(new THREE.CylinderGeometry(S.r + 0.02, S.r + 0.02, S.h * 0.3, 24, 1, true), cell, 0, 0.35, 0);
    U.cells.push({ mt: cell, j: -1 });
    // the skirt of cells, nested round its lower half until it drops: two halves, left and right (v239 r2)
    const rimM = mat(0x5ff1ff, 0x1a5a66);
    for (const sd of [-1, 1]) {
      const sk = new THREE.Group(); g.add(sk);
      const skm = mat(0x2b4fb0, 0x0a1430); U.cells.push({ mt: skm, j: U.skirts.length });
      skm.side = THREE.DoubleSide;
      add(new THREE.CylinderGeometry(S.r + 0.07, S.r + 0.07, SHS.wings.skirt, 12, 1, true, sd > 0 ? 0 : Math.PI, Math.PI), skm, 0, 0, 0, sk);
      const rim = new THREE.TorusGeometry(S.r + 0.08, 0.05, 6, 12, Math.PI); rim.rotateX(Math.PI / 2); rim.rotateY(sd * Math.PI / 2);
      add(rim, rimM, 0, -SHS.wings.skirt / 2, 0, sk);
      U.skirts.push(sk);
    }
  }
  // the grapple pin on top (the dish's: up through its bowl), its plate
  add(new THREE.CylinderGeometry(0.36, 0.36, 0.08, 12), white, 0, half + 0.04, 0);
  add(new THREE.CylinderGeometry(0.13, 0.13, SHS.grip - half, 8), ink, 0, half + (SHS.grip - half) / 2, 0);
  const pinBall = add(new THREE.SphereGeometry(0.2, 10, 6), yellow, 0, SHS.grip, 0);
  // the booster's nozzle under it
  add(new THREE.ConeGeometry(0.42, 0.55, 12, 1, true), ink, 0, -half - 0.22, 0).material.side = THREE.DoubleSide;
  // the antennas: a rod and its ball on a pivot, folded down the side
  for (const a of P.ant) {
    const pv = new THREE.Group(); pv.position.fromArray(a.at).add(shmA.fromArray(a.out).multiplyScalar(0.08)); g.add(pv);
    // (rod and ball one mesh in its own paint: red folded, green sprung -- never the pin's yellow; one draw call each)
    const rod = new THREE.CylinderGeometry(0.06, 0.06, SHS.antennas.len, 6); rod.translate(0, SHS.antennas.len / 2, 0);
    const ball = new THREE.SphereGeometry(0.2, 10, 6); ball.translate(0, SHS.antennas.len, 0);
    U.antBalls.push(add(shmMergeGeos([rod, ball]), mat(SHS.antennas.folded), 0, 0, 0, pv));
    // folded: pointing down (pi about the axis across `out`); sprung: up and out (tilted `out` by 0.45 rad)
    const axis = new THREE.Vector3().crossVectors(shmUp, new THREE.Vector3().fromArray(a.out)).normalize();
    U.ants.push({ pv, axis, fold: Math.PI, up: -0.45 });
  }
  // the wings: a panel on a pivot (scaled out along its length), a yoke, the roll at its end
  for (const w of P.wings) {
    if (w.skirt) continue;
    const pv = new THREE.Group(); pv.position.fromArray(w.at); g.add(pv);
    const pg = new THREE.BoxGeometry(SHS.wings.len, 0.08, SHS.wings.w); pg.translate(w.dir * SHS.wings.len / 2, 0, 0);
    const pm = mat(0x2b4fb0, 0x0a1430); U.cells.push({ mt: pm, j: U.wings.length });
    add(pg, pm, 0, 0, 0, pv);
    const lines = new THREE.BoxGeometry(SHS.wings.len, 0.1, 0.06); lines.translate(w.dir * SHS.wings.len / 2, 0, 0);
    add(lines, mat(0x5ff1ff, 0x1a5a66), 0, 0, 0, pv);
    const roll = add(new THREE.CylinderGeometry(0.17, 0.17, SHS.wings.w * 1.04, 10), mat(0x1b2a44, 0x0a1020), 0, 0, 0);
    roll.rotation.x = Math.PI / 2; moving.add(roll);
    U.wings.push({ pv, dir: w.dir, at: new THREE.Vector3().fromArray(w.at) }); U.rolls.push(roll);
  }
  // (N1) what never moves on it, merged into one mesh per paint
  const merged = shmMergeStatic(g, moving);
  U.pinBall = merged.get(yellow) || pinBall;
  // (v239 r3) its whole drawn box in its own frame (raw), for the cameras: `box0` with the wings rolled and the skirt up
  // (the antennas folded or sprung, both), `boxW` with the wings out and the skirt down
  const bb = (fn) => { fn(); g.updateMatrixWorld(true); return new THREE.Box3().setFromObject(g); };
  const ants = (up) => { for (const A of U.ants) A.pv.quaternion.setFromAxisAngle(A.axis, up ? A.up : A.fold); };
  const wingsOut = (u) => { for (const W of U.wings) W.pv.scale.x = Math.max(0.04, u); for (const sk of U.skirts) sk.position.y = -half + SHS.wings.skirt / 2 - u * (SHS.wings.skirt - 0.1); };
  U.box0 = bb(() => { ants(false); wingsOut(0); }).union(bb(() => ants(true)));
  U.boxW = bb(() => wingsOut(1)).union(U.box0);
  U.boxF = bb(() => { ants(false); wingsOut(0); });   // (the antennas folded: before they spring, v239 r3)
  ants(false); wingsOut(0); g.updateMatrixWorld(true);
  g.userData = U;
  g.visible = false;
  return g;
}
// geometries (each in its own place) as one: position and normal
function shmMergeGeos(gs) {
  const pos = [], nor = [];
  for (const g0 of gs) { const g = g0.index ? g0.toNonIndexed() : g0, P = g.attributes.position.array, N = g.attributes.normal.array; for (let i = 0; i < P.length; i++) { pos.push(P[i]); nor.push(N[i]); } if (g !== g0) g.dispose(); g0.dispose(); }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  return out;
}
// a group's direct meshes that never move (not in `keep`), merged into one mesh per material (position and normal)
function shmMergeStatic(g, keep) {
  const by = new Map(), out = new Map(), v = new THREE.Vector3(), n = new THREE.Vector3(), n3 = new THREE.Matrix3();
  for (const o of g.children.slice()) {
    if (!o.isMesh || keep.has(o)) continue;
    o.updateMatrix(); n3.getNormalMatrix(o.matrix);
    const src = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, P = src.attributes.position, N = src.attributes.normal;
    let L = by.get(o.material); if (!L) { L = { pos: [], nor: [] }; by.set(o.material, L); }
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(o.matrix); L.pos.push(v.x, v.y, v.z);
      n.fromBufferAttribute(N, i).applyMatrix3(n3).normalize(); L.nor.push(n.x, n.y, n.z);
    }
    if (src !== o.geometry) src.dispose();
    o.geometry.dispose(); g.remove(o);
  }
  for (const [mt, L] of by) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(L.pos, 3)); geo.setAttribute("normal", new THREE.Float32BufferAttribute(L.nor, 3));
    const o = new THREE.Mesh(geo, mt); o.castShadow = false; g.add(o); out.set(mt, o);
  }
  return out;
}
// the picture from the satellite (the Earth as it sees it: an original drawing, no text, no photograph)
function shmPictureTex() {
  const c = document.createElement("canvas"); c.width = 256; c.height = 170;
  const x = c.getContext("2d");
  if (!x) return null;
  x.fillStyle = "#05070c"; x.fillRect(0, 0, 256, 170);
  for (const [sx, sy] of [[20, 18], [60, 140], [230, 30], [210, 150], [140, 12], [36, 96]]) { x.fillStyle = "#fff4d0"; x.fillRect(sx, sy, 2, 2); }
  x.fillStyle = "#1e6fd8"; x.beginPath(); x.arc(128, 92, 66, 0, Math.PI * 2); x.fill();
  x.fillStyle = "#3fbf5a";
  x.beginPath(); x.moveTo(92, 60); x.bezierCurveTo(120, 40, 140, 70, 118, 88); x.bezierCurveTo(100, 104, 84, 86, 92, 60); x.fill();
  x.beginPath(); x.moveTo(140, 100); x.bezierCurveTo(170, 92, 184, 118, 160, 138); x.bezierCurveTo(140, 150, 128, 122, 140, 100); x.fill();
  x.strokeStyle = "rgba(255,255,255,0.85)"; x.lineWidth = 6; x.lineCap = "round";
  x.beginPath(); x.arc(110, 110, 30, 3.6, 4.6); x.stroke();
  x.beginPath(); x.arc(160, 70, 24, 0.2, 1.3); x.stroke();
  x.strokeStyle = "#5ff1ff"; x.lineWidth = 3; x.beginPath(); x.arc(128, 92, 68, 0, Math.PI * 2); x.stroke();
  const t = new THREE.CanvasTexture(c);
  return t;
}
function shmSatEnsure() {
  const P = TUNE.palette, B = {};
  const box = (w, h, d) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(0, 0, d / 2); return g; };
  const cyl = (r, h) => new THREE.CylinderGeometry(r, r, h, 14);
  const A = SHMA;
  B.geo = {
    post: new THREE.BoxGeometry(A.thick * 0.9, A.shoulder[1] - A.post, A.thick * 0.9),
    drum: cyl(A.joint / 2, A.thick * 1.35),
    upper: box(A.thick, A.thick, A.upper), lower: box(A.thick * 0.9, A.thick * 0.9, A.lower),
    band: box(A.thick * 1.12, A.thick * 1.12, A.band), bandL: box(A.thick * 1.02, A.thick * 1.02, A.band),
    wrist: cyl(A.joint * 0.42, A.thick * 1.2), hand: box(A.joint * 1.05, A.joint * 1.05, A.hand), finger: box(0.3, 0.3, A.finger),
  };
  B.mat = {
    white: new THREE.MeshLambertMaterial({ color: P.white, emissive: 0x3a3e44 }),
    ink: new THREE.MeshLambertMaterial({ color: P.ink }),
    slate: new THREE.MeshLambertMaterial({ color: P.slate }),
    yellow: new THREE.MeshLambertMaterial({ color: P.warning, emissive: 0x4a3608 }),
  };
  // the three satellites
  B.sats = SHM_SAT_KINDS.map((k, i) => { const g = shmSatBuildOne(k, SHM_SAT_PARTS[i]); scene.add(g); return g; });
  // the bay's control screen: a dark pane in a frame until the picture arrives
  const S = SHS.screen;
  B.screen = new THREE.Group(); B.screen.name = "shmScreen";
  const fr = new THREE.Mesh(new THREE.BoxGeometry(S.w + 0.3, S.h + 0.3, 0.12), new THREE.MeshLambertMaterial({ color: P.ink, emissive: 0x15181c }));
  fr.position.z = -0.08; B.screen.add(fr);
  B.picTex = shmPictureTex();
  B.picMat = new THREE.MeshBasicMaterial({ color: 0x0b0e14, map: B.picTex, fog: false });
  B.pic = new THREE.Mesh(new THREE.PlaneGeometry(S.w, S.h), B.picMat); B.screen.add(B.pic);
  B.screen.visible = false; scene.add(B.screen);
  // the ring behind (step 9): flat in the ship's plane, a dark edge and a bright rim, drawn over everything; never painted
  const top = (mt) => { mt.depthTest = false; mt.depthWrite = false; mt.fog = false; mt.transparent = true; return mt; };
  const flat = (g) => { g.rotateX(Math.PI / 2); return g; };
  const BK = SHS.back;
  B.ringEdge = new THREE.Mesh(flat(new THREE.TorusGeometry(1, BK.tube / 2 + BK.edge, 6, 64)), top(new THREE.MeshBasicMaterial({ color: P.ink, opacity: 0.85 })));
  B.ring = new THREE.Mesh(flat(new THREE.TorusGeometry(1, BK.tube / 2, 6, 64)), top(new THREE.MeshBasicMaterial({ color: P.cyan, opacity: 1 })));
  B.ringEdge.renderOrder = 5; B.ring.renderOrder = 6; B.ringEdge.visible = B.ring.visible = false; scene.add(B.ringEdge); scene.add(B.ring);
  // the sun's sweep across the bay, the booster's flame and its star, the chosen one's glow
  B.sweep = glowSprite(0xfff2c8, 1, 0); B.sweep.visible = false; B.sweep.renderOrder = 3; scene.add(B.sweep);
  B.flame = glowSprite(0xffa040, 1, 0); B.flame.visible = false; B.flame.renderOrder = 4; scene.add(B.flame);
  // (v240, QUEUE note c) a real flame's shape under the glow: two cones, orange round yellow, their base at the
  // satellite's end and their tips back along its way (unlit, a unit cone: its base at 0, its tip at -1)
  { const cone = (r, col, op) => { const g = new THREE.ConeGeometry(r, 1, 14, 1, true); g.rotateX(Math.PI); g.translate(0, -0.5, 0); const mt = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, side: THREE.DoubleSide, depthWrite: false, fog: false }); return new THREE.Mesh(g, mt); };
    B.flameCone = new THREE.Group(); B.flameCone.name = "shmSatFlameCone"; B.flameCone.add(cone(1, 0xff7a1a, 0.9), cone(0.55, 0xfff07a, 0.95));
    B.flameCone.children[1].scale.y = 0.75; B.flameCone.children[1].renderOrder = 5; B.flameCone.children[0].renderOrder = 4;
    B.flameCone.visible = false; scene.add(B.flameCone); }
  B.star = glowSprite(0xfff4d0, 1, 0); B.star.visible = false; B.star.renderOrder = 4; scene.add(B.star);
  B.glow = glowSprite(0xffe9a0, 1, 0); B.glow.visible = false; B.glow.renderOrder = 2; scene.add(B.glow);
  // what of it the leave matrix asks after (name, thing)
  B.things = [["satellite gold", B.sats[0]], ["satellite dish", B.sats[1]], ["satellite drum", B.sats[2]], ["control screen", B.screen], ["ring", B.ring], ["ring edge", B.ringEdge], ["sun sweep", B.sweep], ["flame", B.flame], ["flame cone", B.flameCone], ["star", B.star], ["glow", B.glow]];
  return B;
}
// the arm, with every model of him: meshes of the shapes and paints made once
function shmSatModel(root, s) {
  const B = shm.built.satellite, G = B.geo, Mt = B.mat;
  const arm = new THREE.Group(); arm.name = "shmArm"; arm.scale.setScalar(s);
  const part = (geo, mat, name) => { const o = new THREE.Mesh(geo, mat); o.name = name; o.castShadow = false; arm.add(o); return o; };
  const parts = {
    post: part(G.post, Mt.slate, "armPost"), shoulder: part(G.drum, Mt.ink, "armShoulder"), upper: part(G.upper, Mt.white, "armUpper"),
    bandU: part(G.band, Mt.yellow, "armBandU"),
    elbow: part(G.drum, Mt.ink, "armElbow"), lower: part(G.lower, Mt.white, "armLower"), bandL: part(G.bandL, Mt.yellow, "armBandL"),
    wrist: part(G.wrist, Mt.ink, "armWrist"),
    hand: part(G.hand, Mt.yellow, "armHand"), fA: part(G.finger, Mt.ink, "armFingerA"), fB: part(G.finger, Mt.ink, "armFingerB"),
  };
  parts.post.position.set(SHMA.shoulder[0], (SHMA.shoulder[1] + SHMA.post) / 2, SHMA.shoulder[2]);
  parts.shoulder.position.copy(shmShoulder); parts.shoulder.rotation.z = Math.PI / 2;
  arm.userData.parts = parts;
  root.add(arm);
  root.userData.arm = arm;
  shmSatPoseArm(arm, shmStow, 0);
}
function shmPoint(o, from, dir) { o.position.copy(from); o.quaternion.setFromUnitVectors(shmZ, dir); }
function shmSatPoseArm(arm, tip, fingers, poleV) {
  const p = arm.userData.parts, ik = shmArmPose(tip, poleV);
  shmPoint(p.upper, shmShoulder, ik.dU);
  shmPoint(p.bandU, shmD.copy(shmShoulder).addScaledVector(ik.dU, SHMA.upper * SHMA.bandAt[0] - SHMA.band / 2), ik.dU);
  p.elbow.position.copy(ik.el); p.elbow.quaternion.setFromUnitVectors(shmUp, ik.n);
  shmPoint(p.lower, ik.el, ik.dL);
  shmPoint(p.bandL, shmD.copy(ik.el).addScaledVector(ik.dL, SHMA.lower * SHMA.bandAt[1] - SHMA.band / 2), ik.dL);
  p.wrist.position.copy(ik.wr); p.wrist.quaternion.setFromUnitVectors(shmUp, ik.n);
  shmPoint(p.hand, ik.wr, ik.dL);
  const a = (6 + SHMA.fingerOpen * clamp(fingers, 0, 1)) * DEG;
  for (const [f, sd] of [[p.fA, 1], [p.fB, -1]]) {
    const dir = shmE.copy(ik.dL).multiplyScalar(Math.cos(a)).addScaledVector(ik.n, sd * Math.sin(a)).normalize();
    shmPoint(f, shmD.copy(ik.tip).addScaledVector(ik.n, sd * 0.3).addScaledVector(ik.dL, -0.25), dir);
  }
  arm.userData.err = ik.err;
}
// the satellite i's world place and turn (the chosen one held, free or in the bay; the others in the bay)
const shmXfT = new THREE.Vector3(), shmSwQ = new THREE.Quaternion(), shmSwA = new THREE.Vector3(1, 0, 0), shmSwB = new THREE.Vector3(0, 0, 1);
function shmSatXf(m, pos, q, i) {
  const idx = i === undefined ? Math.max(0, m.sel) : i, chosen = idx === m.sel;
  if (chosen && m.free) { shmFreeAt(m, pos); q.copy(m.free.q); }
  else if (chosen && m.held) { shmShipW(shmHeldAt(m.tip, shmXfT), pos); q.copy(sh.Q); q.multiply(shmSwQ.setFromAxisAngle(shmSwB, m.sway * DEG)); q.multiply(shmSwQ.setFromAxisAngle(shmSwA, m.swayZ * DEG)); }
  else { shmShipW(shmBayV[idx], pos); q.copy(sh.Q); }
  if (chosen && m.spin) q.multiply(shmSwQ.setFromAxisAngle(shmUp, m.spin));
  return pos;
}
// every frame: the arm, the satellites, the screen, the ring, the sweep, the flame and the star where the mission has them
const shmLitC = new THREE.Color(0x6fb6ff), shmTmpC = new THREE.Color();
function shmSatPose(m, g, seat) {
  const B = shm.built && shm.built.satellite;
  if (!B) return;
  const U = g && g.userData, arm = U && U.arm, s = shScale();
  const pieces = !!state.exploding;
  // in pieces the mission's frame does not run (shuttle.js), so its strip and rings are taken down here, posed each frame
  if (pieces && m) mkHide();
  if (arm) {
    arm.visible = !seat && !pieces;
    // (v240) or the dock's: its arm carries the module (an act with `arm` poses it from its own tip)
    const am = m || (sh.m && sh.m.arm && sh.m.tip ? sh.m : null);
    if (arm.visible) shmSatPoseArm(arm, am ? am.tip : shmStow, am ? am.fingers : 0, am && !m ? (am.key === "telescope" ? shmTelPole(am) : shmDockPole(am)) : null);   // (v241: the telescope's its own)
  }
  const t = state.gameT || 0;
  for (let i = 0; i < 3; i++) {
    const o = B.sats[i], Us = o.userData, chosen = !!m && i === m.sel;
    const inBay = !!m && !(chosen && (m.held || m.free));
    o.visible = !!m && !pieces && !m.gone && (inBay ? sh.doors > SHM.doorHide : true);
    if (!o.visible) continue;
    o.scale.setScalar(s);
    shmSatXf(m, o.position, o.quaternion, i);
    // (v239 r2, C4) from his tap to the end: the chosen one lit (its paint lifted by `glow`), the others dimmed, glow and all
    const P = SHM_SAT_PARTS[i];
    for (let a = 0; a < Us.antBalls.length; a++) Us.antBalls[a].material.userData.c0.setHex(chosen && m.ant[a] ? SHS.antennas.sprung : SHS.antennas.folded);
    const dim = m.sel >= 0 && !chosen ? SHS.choose.dim : 1, lit = chosen ? SHS.choose.lit : 0, G = SHS.choose.glow;
    // (v239 r3, the critic: the lit dish and drum bloomed to a white ball) its glow lifted, never past `emMax` a channel
    // (nor below its own paint's), so the lit one keeps its detail
    const EM = SHS.choose.emMax;
    for (const mt of Us.mats) { const e0 = mt.userData.e0; mt.color.copy(mt.userData.c0).multiplyScalar(dim); mt.emissive.copy(e0).multiplyScalar(dim); if (lit > 0) { mt.emissive.r = Math.min(Math.max(e0.r, EM), mt.emissive.r + G[0] * lit); mt.emissive.g = Math.min(Math.max(e0.g, EM), mt.emissive.g + G[1] * lit); mt.emissive.b = Math.min(Math.max(e0.b, EM), mt.emissive.b + G[2] * lit); } }
    // its parts: the antennas (sprung with a boing), the wings unrolled (the roll at the end), the skirt dropped
    for (let a = 0; a < Us.ants.length; a++) {
      const A = Us.ants[a], sp = chosen && m.ant[a] ? clamp(m.antT[a] / SHS.antennas.springT, 0, 1) : 0;
      const k = sp <= 0 ? 0 : sp < 1 ? smoothstep(0, 1, sp) * (1 + SHS.antennas.over * Math.sin(Math.PI * sp)) : 1;
      A.pv.quaternion.setFromAxisAngle(A.axis, A.fold + (A.up - A.fold) * k);
    }
    for (let w = 0; w < Us.wings.length; w++) {
      const W = Us.wings[w], u = chosen ? m.wing[w] : 0;
      W.pv.scale.x = Math.max(0.04, u);
      Us.rolls[w].position.copy(W.at).add(shmA.set(W.dir * (SHS.wings.len * Math.max(0.04, u) + 0.05), 0, 0));
    }
    // (the skirt's halves: each one's bottom rim flush with the drum's bottom at rest, dropped `skirt` - 0.1 below it)
    for (let j = 0; j < Us.skirts.length; j++) Us.skirts[j].position.y = -P.half + SHS.wings.skirt / 2 - (chosen ? m.wing[j] : 0) * (SHS.wings.skirt - 0.1);
    // (a wing's cells light once it locks; the drum's band once every half has)
    if (chosen) for (const c of Us.cells) { const L = (c.j < 0 ? Math.min(m.wingLit[0], m.wingLit[Us.cells.length > 2 ? 1 : 0]) : m.wingLit[c.j]) * SHS.wings.lit; if (L > 0) c.mt.emissive.lerp(shmLitC, L); }
  }
  // the chosen one's glow, in its moment
  const gl = !!m && !pieces && !m.gone && m.sel >= 0 && m.step === "choose";
  B.glow.visible = gl;
  if (gl) { const CH = SHS.choose; B.glow.position.copy(B.sats[m.sel].position); B.glow.scale.setScalar(CH.halo * s * (1 + CH.haloPulse * Math.sin(t * CH.haloRate))); B.glow.material.opacity = CH.haloOp; }
  // the sun's sweep along the bay, the doors' payoff
  const sw = !!m && !pieces && m.sweepT >= 0 && m.sweepT < SHS.doors.sweepT;
  B.sweep.visible = sw;
  if (sw) { const D = SHS.doors, u = m.sweepT / D.sweepT; shmShipW(shmA.set(0, D.sweepY, D.sweepZ[0] + (D.sweepZ[1] - D.sweepZ[0]) * u), B.sweep.position); B.sweep.scale.setScalar(SHS.sweep * s * D.sweepK); B.sweep.material.opacity = D.sweepOp * Math.sin(Math.PI * u); }
  // the control screen in the bay: dark, then the picture
  const scr = !!m && !pieces && !m.gone && sh.doors > SHM.doorHide;
  B.screen.visible = scr;
  if (scr) {
    const S = SHS.screen;
    shmShipW(shmA.fromArray(S.at), B.screen.position);
    B.screen.quaternion.copy(sh.Q).multiply(shmSwQ.setFromAxisAngle(shmSwA, -S.tilt * DEG));
    B.screen.scale.setScalar(s);
    B.picMat.color.copy(shmTmpC.setHex(0x0b0e14)).lerp(shmTmpC.setHex(0xffffff), m.pic);
  }
  // the ring behind (step 9): yellow pulsing, green once he is in
  const ringOn = !!m && !pieces && m.step === "back" && !m.kitWait;   // (v244 r2: once its camera has come)
  B.ring.visible = B.ringEdge.visible = ringOn;
  if (ringOn) {
    const R = SHS.back.ringR * s * (m.inRing ? 1 : 1 + SHS.back.pulse * Math.sin(t * SHS.back.pulseRate));
    shmWorld(shmA.set(0, SHS.bay[0][1], SHS.back.fore), shmB);
    for (const o of [B.ring, B.ringEdge]) { o.position.copy(shmB); o.quaternion.copy(sh.Q); o.scale.setScalar(R); }
    B.ring.material.color.setHex(m.inRing ? TUNE.palette.green : TUNE.palette.cyan);
  }
  // the booster's flame and the star it becomes
  const fl = !!m && !pieces && !m.gone && m.climbT >= 0 && m.free;
  B.flame.visible = B.flameCone.visible = !!fl && m.climbT < SHS.booster.climbT;
  // (v240 r2, the critic: the flame hid the satellite) while it fires the satellite is drawn OVER its flame: among the
  // transparent, after it (an opacity of 1, so drawn as before)
  for (let i = 0; i < B.sats.length; i++) { const on = !!fl && i === m.sel && m.climbT < SHS.booster.climbT; B.sats[i].traverse(o => { if (o.isMesh) { o.renderOrder = on ? 6 : 0; o.material.transparent = on; } }); }
  B.star.visible = !!fl;
  if (fl) {
    const o = B.sats[m.sel], u = clamp(m.climbT / SHS.booster.climbT, 0, 1), BS = SHS.booster;
    // (v239 r3, the critic: no flame, no star in the picture) the flame under it, back along its way, never under
    // `flamePx` across as the camera draws it; the star it becomes never under `starPx`, and it STAYS -- drawn while it
    // is inside the picture he can see (so never over the house or the strip, wherever the camera goes next)
    B.flame.position.copy(o.position).addScaledVector(shmA.copy(shmClimbDir).applyQuaternion(m.free.q), -(SHM_SAT_PARTS[m.sel].half + BS.flameBack) * s);
    B.flame.scale.setScalar(Math.max(BS.flame * s, shmPxSize(B.flame.position, BS.flamePx)) * (1 + BS.flicker * (0.5 + 0.5 * Math.sin(t * BS.flickerRate)))); B.flame.material.opacity = BS.flameOp;   // (its flicker only ever over its floor)
    // (note c) the cone: from the satellite's end, `flameLen` m long (never under `flameLenPx` on the screen), `flameW` of
    // its length across, flickering with the glow
    { const dir = shmA.copy(shmClimbDir).applyQuaternion(m.free.q).normalize(), base = shmB.copy(o.position).addScaledVector(dir, -SHM_SAT_PARTS[m.sel].half * s);
      const L = Math.max(BS.flameLen * s, shmPxSize(base, BS.flameLenPx)) * (1 + BS.flicker * (0.5 + 0.5 * Math.sin(t * BS.flickerRate * 0.7)));
      B.flameCone.position.copy(base); B.flameCone.quaternion.setFromUnitVectors(shmUp, dir); B.flameCone.scale.set(L * BS.flameW, L, L * BS.flameW); }
    B.star.position.copy(o.position);
    B.star.scale.setScalar(Math.max(BS.star * s * smoothstep(BS.starGrow[0], BS.starGrow[1], u), shmPxSize(B.star.position, BS.starPx) * smoothstep(BS.starIn[0], BS.starIn[1], u)) * (1 + BS.twinkle * (0.5 + 0.5 * Math.sin(t * BS.twinkleRate))));   // (its twinkle over its floor)
    B.star.material.opacity = BS.starOp * smoothstep(BS.starIn[0], BS.starIn[1], u);
    shmPx(B.star.position, shmPxA); const r = shmRectPx(false);
    B.star.visible = !shmPxA.off && shmPxA.x >= r.x0 && shmPxA.x <= r.x1 && shmPxA.y >= r.y0 && shmPxA.y <= r.y1;
    if (u >= 1) o.visible = false;
  }
}
function shmSatReset() {
  const B = shm.built && shm.built.satellite;
  mkHide();
  if (sh.m && sh.m.key === "satellite" && (sh.m.counting || sh.m.aCounting)) { if (countdownClear("shuttleMission")) el.bigNum.classList.remove("sky"); }
  if (!B) return;
  for (const o of B.sats) o.visible = false;
  B.screen.visible = B.ring.visible = B.ringEdge.visible = B.sweep.visible = B.flame.visible = B.flameCone.visible = B.star.visible = B.glow.visible = false;
  B.picMat.color.setHex(0x0b0e14);
  if (typeof vehicleModel !== "undefined" && vehicleModel && vehicleModel.userData && vehicleModel.userData.arm) shmSatPoseArm(vehicleModel.userData.arm, shmStow, 0);
}

shmRegister("satellite", {
  start: shmSatStart, frame: shmSatFrame, skip: shmSatSkip, reset: shmSatReset, pose: shmSatPose, cam: shmSatCamW,
  aft: shmSatAft, dragMine: shmSatDragMine, ensure: shmSatEnsure, model: shmSatModel, chase: shmSatChase, seat: shmSatSeat,
  houseCalm: shmSatHouseCalm, doors: shmSatDoors,
  // (v247, the parent: each card a picture of what he DOES, told apart at a glance) its card: the big white robot arm
  // reaching up out of the open bay, the gold satellite in its hand with its blue wings, an arrow up: lifted out
  card: '<svg viewBox="0 0 220 160"><path d="M8 156 L56 120 L164 120 L212 156 Z" fill="#1f2328"/><path d="M8 156 L2 114 L48 108 L56 120 Z M212 156 L218 114 L172 108 L164 120 Z" fill="#f2f4f7" stroke="#23282f" stroke-width="3" stroke-linejoin="round"/><path d="M180 112 L180 82 M166 96 L180 80 L194 96" fill="none" stroke="#5ff1ff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M40 136 L52 62 L124 72" fill="none" stroke="#23282f" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/><path d="M40 136 L52 62 L124 72" fill="none" stroke="#f2f4f7" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/><circle cx="40" cy="134" r="9" fill="#ffd23e" stroke="#23282f" stroke-width="3"/><circle cx="52" cy="62" r="9" fill="#ffd23e" stroke="#23282f" stroke-width="3"/><path d="M120 76 L124 62 L150 62 L154 76 Z" fill="#9aa2ad" stroke="#23282f" stroke-width="3" stroke-linejoin="round"/><rect x="76" y="26" width="38" height="16" fill="#2b4fb0" stroke="#5ff1ff" stroke-width="2.5"/><rect x="160" y="26" width="38" height="16" fill="#2b4fb0" stroke="#5ff1ff" stroke-width="2.5"/><rect x="114" y="10" width="46" height="50" rx="6" fill="#d4a72c" stroke="#7a5a08" stroke-width="3"/><circle cx="137" cy="35" r="7" fill="#e0483e" stroke="#7a5a08" stroke-width="2"/></svg>',
});

// ===========================================================================================================
// THE DOCK, REBUILT (v240): the second ACT, "dock and unload at the station" -- twelve steps on the mission kit
// (missionkit.js), at v239's size (the parent's 2026-12-09: about two minutes, no held pull over about 5 s). It replaces
// v237's dock under the same key and card: a stored lp.mission "dock" flies this act.
//   1 approach  a drag ALONG the dotted path: the station, a dot far ahead, comes along the path to him only while his
//               finger pulls along it (the path never moves); it fills out and the lamps on its tips blink on.
//   2 lock      a hold anywhere off the buttons: the sweep from the dish on his nose narrows on to the station while he
//               holds; a lock ring snaps round it, a chime.
//   3 park      a drag TO the box under the station: his drag slides the ship (a DRAWN offset: sh.P, sh.V and sh.Q never
//               see it) by the screen; near it, it snaps in; the box goes green and the ship bobs.
//   4 flip      three taps: the ship rolls belly-up by itself, ONLY while no finger is down, stopping at each tile patch
//               until it is tapped (a flash on the patch, its tiles fill white); after the third it rolls on to level.
//   5 arc       a drag ALONG the arc of darts from the box round under the station to the front of its port.
//   6 cross     one finger: his drag carries his cross (the sight's mark) on to the station's; near it, it snaps on and
//               stays on while the finger wobbles; held there, the ship creeps up and the ring shrinks; off it, nothing.
//               Contact: the latches catch (a clunk, sparks), the ship and the station bounce and settle.
//   7 hooks     a hold anywhere: the ring pulls in and twelve hooks close one by one.
//   8 hatch     a drag ROUND the curved track: the wheel turns only while his finger moves along it; the hatch swings
//               open and light spills out.
//   9 bell      a tap on the bell: a DING and the station's windows light one by one.
//  10 module    a drag TO the berth: the arm's hand (holding the module from the bell's payoff) moves by the screen;
//               near the berth it snaps on; docked with a clunk.
//  11 bags      three drags TO their shapes: a finger on a bag carries it; let go it stays; near its own shape it pops in.
//  12 undock    a hold anywhere: the hooks open and the ship backs down; then it flies one loop round the station by
//               itself (its bay to the station) and a flash of the whole station lit. Free flight returns.
// His drag never turns the ship from step 1 to the end (shmDragMine); the house stays shown and steady and takes him home
// from any step (the drawn pose eased out, the station left behind); the next flight of this card starts at step 1.
// THE CAMERA (A1): each step framed ONCE as it begins, over everything the step will move (the whole path, every pause
// of the roll, the whole arc, the module's whole carry, the whole loop), and eased to that framing only while no finger
// is down: it never moves under his finger. The bounce, the roll and the loop are the models', never the camera's.
// Everything is built on its own random stream (shmDockRnd): the page's, rnd(), shRnd and the satellite's see none.
// ===========================================================================================================
const SHD = SHM.dock, SHDC = SHD.collar, SHDS = SHD.station, SHDA = SHD.at;
let shmDockSeed = 237237;
function shmDockRnd() { shmDockSeed = (shmDockSeed * 1664525 + 1013904223) >>> 0; return shmDockSeed / 4294967296; }
function shmDockSeeded(fn) { const R = Math.random; Math.random = shmDockRnd; try { return fn(); } finally { Math.random = R; } }
const SHD_STEPS = ["approach", "lock", "park", "flip", "arc", "cross", "hooks", "hatch", "bell", "module", "bags", "undock"];
const shdA = new THREE.Vector3(), shdB = new THREE.Vector3(), shdC = new THREE.Vector3(), shdD = new THREE.Vector3(), shdE = new THREE.Vector3();
const shdAimV = [0, 1, 2, 3, 4, 5, 6].map(() => new THREE.Vector3());   // (v240 r3: the step-1 marker's own)
const shdQ = new THREE.Quaternion(), shdQ2 = new THREE.Quaternion(), shdQI = new THREE.Quaternion();
// (v252) the seats' own temps: where each drag-to thing will sit, for its outline (missionkit.js mkSeatAt)
const shmSeatA = new THREE.Vector3(), shmSeatB = new THREE.Vector3(), shmSeatQ = new THREE.Quaternion(), shmSeatQ2 = new THREE.Quaternion(), shmSeatZ = new THREE.Vector3(0, 0, 1), shmSeatX = new THREE.Vector3(1, 0, 0);
// (v252 r2) each drag-to step's ONE seat point (world): where the thing is drawn once in -- the outline is built there,
// the let-go (mkSeatTake) measures to it, the cue's socket and the ghost hand's end are it
const shmSeatT = new THREE.Vector3(), shmSeatT2 = new THREE.Vector3(), shmSeatW = new THREE.Vector3(), shmSeatTh = new THREE.Vector3();
const shdFoot = new THREE.Vector3().fromArray(SHDC.at);
const shdPiv = new THREE.Vector3().fromArray(SHD.flip.pivot);
const shdX = new THREE.Vector3(1, 0, 0), shdZ = new THREE.Vector3(0, 0, 1);
// his ship's drawn offsets (lat, oy, fore) as vectors: the box, the front of the port, docked
const shdOff = (a) => new THREE.Vector3(a[0], a[1], a[2]);
const shdBoxO = shdOff(SHDA.box), shdFrontO = shdOff(SHDA.front), shdDockO = shdOff(SHDA.front).add(new THREE.Vector3(0, SHDA.creep, 0));
// an offset (lat, oy, fore) as a move in the act's frame
function shdOffAct(o, out) { return out.set(o.x, o.y, -o.z); }
// THE STATION's local frame: its port's middle at 0, facing down; the node over a short tunnel; the core over the node;
// the arms along z. Where its port is once he is docked (act raw)
const SHDK = SHDS.scale, SHDM = SHDS.model;
const shdNodeY = SHDS.tunnel + SHDS.node / 2, shdCoreY = SHDS.tunnel + SHDS.node + SHDM.coreLen * SHDK / 2;
const shdPort0 = new THREE.Vector3(0, SHDA.ringTop + shdDockO.y + SHDA.portUp, SHDA.ringZ - shdDockO.z);
// the hatch on the node's starboard face (local), the bell beside it, the berth on its port face, the rack inside
const shdHatchL = new THREE.Vector3(SHDS.node / 2, shdNodeY, 0);
const shdBellL = new THREE.Vector3(SHDS.node / 2 + SHD.bell.r * 0.6, shdNodeY + SHD.bell.at[1], SHD.bell.at[2]);
const shdBerthL = new THREE.Vector3(-SHDS.node / 2, shdNodeY, 0);
const shdCoreL = new THREE.Vector3(0, shdCoreY, 0);
// the collar's ring's top on his ship (raw, the ship's own frame), up
function shmDockRing(ext, out) { return out.set(shdFoot.x, SHDC.low + (SHDC.top - SHDC.low) * ext, shdFoot.z); }

// ---- the act's frame: the ship's frame as the act began, its origin his (frozen where it was when the act ends) -----
function shmActW(raw, out, m) { m = m || sh.m; return out.copy(raw).multiplyScalar(shScale()).applyQuaternion(m.camQ).add(m.frameP || sh.P); }
// a point of the station (local) in the act's frame (raw) / the world
function shmStAct(m, local, out) { return out.copy(local).add(m.sPort); }
function shmStW(m, local, out) { return shmActW(shmStAct(m, local, out), out, m); }
// a point of his ship (raw, its own frame) in the act's frame, as drawn (the pose: the turn about the pivot, the offset)
function shmShipAct(m, raw, out) {
  out.copy(raw);
  if (m.dq) out.sub(shdPiv).applyQuaternion(m.dq).add(shdPiv);
  return out.add(shdOffAct(shdE.set(m.lat || 0, m.oy || 0, m.fore || 0), shdD));
}
// (v237's slide, v240's pose) the DRAWN place of his model: sh.P plus the act's offset and the move its turn about the
// pivot makes (a drawn pose of the model only -- sh.P, sh.V, sh.Q and the cameras never see it)
function shmDrawOff(v) {
  const m = sh.m; if (!m) return v;
  if (m.dq) v.add(shmDrawPiv(m, shdD).multiplyScalar(shScale()).applyQuaternion(sh.Q));
  if (m.lat || m.fore || m.oy) v.add(shmOffV.set(m.lat || 0, m.oy || 0, -(m.fore || 0)).multiplyScalar(shScale()).applyQuaternion(sh.Q));
  return v;
}
// (v240, A2) the drawn turn of the model about its pivot: shPoseModel multiplies it in after his own (sh.Q)
function shmDrawRot(q) { const m = sh.m; if (m && m.dq) q.multiply(m.dq); return q; }
// ... and the move the pivot makes for it (added by shmDrawOff and shmShipW)
function shmDrawPiv(m, out) { return out.copy(shdPiv).sub(shdE.copy(shdPiv).applyQuaternion(m.dq)); }

// ---- the curves: the approach (the station's way in), the arc (his way round) --------------------------------------
const shdP0 = new THREE.Vector3(), shdPc = new THREE.Vector3();
// the approach: a quadratic from far out (u 0) to its place (u 1), coming in along the line from his nose to the port
function shmDockApproach(u, out) {
  const A = SHD.approach;
  shdP0.copy(shdPort0).add(shdA.fromArray(A.far)); shdPc.copy(shdPort0).add(shdA.fromArray(A.bow));
  const k = 1 - u;
  return out.copy(shdP0).multiplyScalar(k * k).addScaledVector(shdPc, 2 * k * u).addScaledVector(shdPort0, u * u);
}
// his nose (raw), where the dotted path starts
const shdNose = new THREE.Vector3(0, 4.5, -19);
// the arc (offsets): a cubic from the box to the front of the port and his cross's start (the start's slide)
function shmDockArcEnd(m, out) { const S = SHD.cross.starts[m.k0]; return out.copy(shdFrontO).add(shdB.set(S[0] * SHD.cross.slideK, 0, S[1] * SHD.cross.slideK)); }
function shmDockArc(m, u, out) {
  const B = SHD.arc.bow, e = shmDockArcEnd(m, shdC), k = 1 - u;
  const p1 = shdA.copy(shdBoxO).add(shdB.fromArray(B[0])), p2 = shdD.copy(e).add(shdB.fromArray(B[1]));
  return out.copy(shdBoxO).multiplyScalar(k * k * k).addScaledVector(p1, 3 * k * k * u).addScaledVector(p2, 3 * k * u * u).addScaledVector(e, u * u * u);
}
// the loop's middle: the core's (act raw), and his pose round it by angle th (its offset and turn)
function shmDockLoopPose(m, th, offOut, qOut) {
  const C = shmStAct(m, shdCoreL, shdC);
  qOut.setFromAxisAngle(shdX, th);
  // the pose at the front (no turn): every point p -> p + front. Turned about C by th: p -> R p + (C + R (front - C) - R piv + piv) - piv ... as
  // an offset: off = C + R (front - C) + piv - R piv - piv... (shmShipAct turns about the pivot then adds the offset)
  shdOffAct(shdFrontO, shdA);                         // the front, as a move
  shdB.copy(shdA).sub(C).applyQuaternion(qOut).add(C);   // the front's move turned about C
  // R (p - piv) + piv + off == R p + R (front_a - C) + C  =>  off = R(front_a - C) + C + R piv - piv - ... with front_a the move
  shdD.copy(shdPiv).applyQuaternion(qOut);
  // R p + X where X = R(front_a) - R C + C ; and R(p - piv) + piv + off = R p - R piv + piv + off => off = X + R piv - piv
  offOut.copy(shdB).add(shdD).sub(shdPiv);
  return offOut;   // (an act-frame move: x across, y up, z toward the tail)
}

// ---- the start --------------------------------------------------------------------------------------------------
function shmDockStart(m) {
  m.carried = !!state.touching;   // (v240 r3) a finger already down as the act begins: carried in, not the act's
  // his cross's start: the next of the set each flight (never the same twice running; nothing drawn from any stream)
  const n = SHD.cross.starts.length;
  const k0 = shm.lastStart >= 0 ? (shm.lastStart + 1) % n : 0;
  shm.lastStart = k0;
  Object.assign(m, {
    step: "approach", t: 0, k0, lat: 0, oy: 0, fore: 0, dq: null, arm: true,
    camQ: sh.Q.clone(), frameP: null, sPort: new THREE.Vector3(), sBob: 0, sBobV: 0,
    app: 0, tipsT: -1, lock: 0, lockT: -1,
    pLat: 0, pFore: 0, J: [1, 0, 0, 1], snapFrom: null, snapT: -1, parked: false, bob: 0, bobV: 0,
    roll: 0, stop: 0, photo: [false, false, false], photoT: [-1, -1, -1], rollOn: false,
    arc: 0, mark: [0, 0], snapped: false, markFrom: null, markT: -1, snapAt: null, creep: 0, contact: false, bounce: 0, bounceV: 0, sparkT: -1,
    hooks: 0, hatch: 0, openT: -1, rung: false, bellT: -1, lit: 0, litT: -1,
    tip: shmStow.clone(), fingers: 0, armFrom: null, armTo: null, armT: 0, armDur: 1, stowed: true, held: false, berthed: false, modSnapFrom: null, modSnapT: -1, modAt: null, mBox: null, mJ: [1, 0, 0, 1],
    bagP: [0, 1, 2].map(() => new THREE.Vector3()), bagIn: [false, false, false], bagSnap: [null, null, null], bagHeld: -1, bagNext: 0,
    und: 0, loopT: -1, flashT: -1,
    fin: false, finT: 0, given: false, dragHeld: false, gone: false, poseFrom: null,
    sounds: { chime: 0, beep: 0, lock: 0, shutter: 0, clunk: 0, click: 0, whoosh: 0, gong: 0, pop: 0 },
    cP: null, cL: null, tP: new THREE.Vector3(), tL: new THREE.Vector3(), camKey: "", cSnap: true, camMoves: 0,
    ts: [{ x: 0, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 0 }],
  });
  m.bagTall = innerHeight > innerWidth; m.bagMoved = false;
  for (let i = 0; i < 3; i++) shmDockBagHome(m, i, m.bagP[i]);
  shmDockApproach(0, m.sPort);
  m.k = mkNew(shmDockRows);
  flags.shmStep = "approach";
  flags.shmDockStart = k0;
}
// (station-local; laid along the screen's long side -- in a row on a wide screen, a column on a tall one -- or on a
// phone the three were too close together to tell apart)
function shmDockBagHome(m, i, out) { return out.fromArray((m.bagTall ? SHD.bags.tall : SHD.bags.bags)[i]).add(shdHatchL); }
// (v240 r2: safe for any `out` -- with shdA, the scratch it once added with, a shape and the bag flying to it went to twice
// its offset from the station's origin, not the hatch)
function shmDockSlot(i, out) { return out.fromArray(SHD.bags.slots[i]).add(shdHatchL); }
// (v240 r3) where a bag rests on its shape: just out in front of it, its own half-size off the face -- never into the hull
function shmDockSlotBag(i, out) { shmDockSlot(i, out); out.x += SHD.bags.size * SHD.bags.bagK * 0.5 + SHD.bags.rest; return out; }
// (v252) bag i's outline where it goes: the bag itself as it will sit in front of its shape (turned and sized as drawn)
function shmDockBagSeatW(m, i, out) { return shmStW(m, shmDockSlotBag(i, shmSeatT), out); }
function shmDockBagShape(m, i) { const B = shm.built && shm.built.dock; return B ? mkSeatAt(B.bags[i].geometry, shmDockBagSeatW(m, i, shmSeatB), m.camQ, shScale()) : null; }

// ---- the steps (the kit's rows) ---------------------------------------------------------------------------------
const SHD_ICON = {
  approach: '<svg viewBox="0 0 40 40"><path d="M6 37 Q8 22 22 14" fill="none" stroke="#5ff1ff" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="1 6"/><rect x="21" y="8" width="13" height="7" rx="2" fill="#cfd6df" stroke="#23282f" stroke-width="1.5"/><path d="M27.5 3 V20" stroke="#d4a72c" stroke-width="3"/><circle cx="27.5" cy="3" r="2" fill="#ff4a3a"/><circle cx="27.5" cy="21" r="2" fill="#ff4a3a"/></svg>',
  lock: '<svg viewBox="0 0 40 40"><path d="M8 34 L30 8 L36 18 Z" fill="#7cff5a" opacity=".45"/><path d="M4 36 Q4 28 12 28" fill="none" stroke="#f2f4f7" stroke-width="3"/><circle cx="30" cy="12" r="7.5" fill="none" stroke="#36c46a" stroke-width="3"/><rect x="26" y="9" width="8" height="6" rx="1.5" fill="#cfd6df" stroke="#23282f" stroke-width="1.2"/></svg>',
  park: '<svg viewBox="0 0 40 40"><rect x="5" y="15" width="30" height="20" rx="2" fill="rgba(54,196,106,.25)" stroke="#36c46a" stroke-width="3"/><path d="M20 18 L24 24 L23 31 H17 L16 24 Z" fill="#f2f4f7" stroke="#23282f" stroke-width="1.3" stroke-linejoin="round"/><rect x="12" y="3" width="16" height="6" rx="2" fill="#cfd6df" stroke="#23282f" stroke-width="1.3"/></svg>',
  flip: '<svg viewBox="0 0 40 40"><path d="M9 26 Q20 33 31 26" fill="none" stroke="#5ff1ff" stroke-width="2.6" stroke-linecap="round"/><path d="M29 21 L32 26 L26.5 27" fill="none" stroke="#5ff1ff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M7 15 H33 L29 21 H11 Z" fill="#23282f" stroke="#f2f4f7" stroke-width="1.6" stroke-linejoin="round"/><rect x="15" y="16" width="10" height="3.5" fill="#f2f4f7"/><path d="M20 2 L22 7 L27 7.5 L23 10.5 L24.5 15 L20 12.5 L15.5 15 L17 10.5 L13 7.5 L18 7 Z" fill="#fff4d0"/></svg>',
  arc: '<svg viewBox="0 0 40 40"><rect x="22" y="4" width="14" height="7" rx="2" fill="#cfd6df" stroke="#23282f" stroke-width="1.3"/><path d="M8 30 Q16 38 29 30 Q34 24 29 15" fill="none" stroke="#5ff1ff" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 5.5"/><path d="M25 19 L29 13.5 L33 19" fill="none" stroke="#5ff1ff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  cross: '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="17" fill="#1b2a44" stroke="#f2f4f7" stroke-width="2.2"/><circle cx="20" cy="20" r="9.5" fill="none" stroke="#5ff1ff" stroke-width="2.4"/><path d="M20 13 V27 M13 20 H27" stroke="#f2f4f7" stroke-width="3.2" stroke-linecap="round"/><path d="M25 9.5 V17.5 M21 13.5 H29" stroke="#ffd23e" stroke-width="2.6" stroke-linecap="round"/></svg>',
  hooks: '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="12" fill="none" stroke="#f2f4f7" stroke-width="4"/><g fill="#36c46a" stroke="#23282f" stroke-width="1"><rect x="18" y="2.5" width="4" height="6" rx="1"/><rect x="18" y="31.5" width="4" height="6" rx="1"/><rect x="2.5" y="18" width="6" height="4" rx="1"/><rect x="31.5" y="18" width="6" height="4" rx="1"/></g><g fill="#ffd23e" stroke="#23282f" stroke-width="1"><rect x="29" y="6" width="4.5" height="4.5" rx="1" transform="rotate(45 31 8)"/><rect x="6.5" y="29" width="4.5" height="4.5" rx="1" transform="rotate(45 8.7 31.2)"/><rect x="6.5" y="6" width="4.5" height="4.5" rx="1" transform="rotate(45 8.7 8.2)"/><rect x="29" y="29" width="4.5" height="4.5" rx="1" transform="rotate(45 31.2 31.2)"/></g></svg>',
  hatch: '<svg viewBox="0 0 40 40"><circle cx="20" cy="21" r="13" fill="#dfe4ea" stroke="#23282f" stroke-width="2"/><circle cx="20" cy="21" r="7" fill="none" stroke="#e0483e" stroke-width="3.2"/><path d="M20 14 V28 M13 21 H27" stroke="#e0483e" stroke-width="2.4"/><path d="M6 12 A16 16 0 0 1 24 4" fill="none" stroke="#5ff1ff" stroke-width="2.6" stroke-linecap="round"/><path d="M21 1 L25 4 L21 7.5" fill="none" stroke="#5ff1ff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  bell: '<svg viewBox="0 0 40 40"><path d="M20 5 Q29 5 29 17 L31 27 H9 L11 17 Q11 5 20 5 Z" fill="#d8a62c" stroke="#7a5a08" stroke-width="2" stroke-linejoin="round"/><rect x="7" y="27" width="26" height="4" rx="2" fill="#d8a62c" stroke="#7a5a08" stroke-width="1.6"/><circle cx="20" cy="34" r="3" fill="#7a5a08"/><path d="M33 8 Q37 13 35 19 M5 19 Q3 13 7 8" fill="none" stroke="#fff4d0" stroke-width="2.4" stroke-linecap="round"/></svg>',
  module: '<svg viewBox="0 0 40 40"><path d="M3 37 L10 20 L23 14" fill="none" stroke="#f2f4f7" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="10" cy="20" r="2.8" fill="#ffd23e"/><rect x="22" y="12" width="11" height="17" rx="4" fill="#f2f4f7" stroke="#23282f" stroke-width="1.6"/><rect x="22" y="18" width="11" height="4" fill="#2f6fd0"/><circle cx="36" cy="8" r="3.5" fill="none" stroke="#5ff1ff" stroke-width="2.2" stroke-dasharray="2.4 2"/></svg>',
  bags: '<svg viewBox="0 0 40 40"><rect x="2.5" y="14" width="10" height="10" rx="1.5" fill="#ff7a1a" stroke="#23282f" stroke-width="1.4"/><circle cx="20" cy="19" r="5.5" fill="#2f6fd0" stroke="#23282f" stroke-width="1.4"/><path d="M32 13 L38 24 H26 Z" fill="#36c46a" stroke="#23282f" stroke-width="1.4" stroke-linejoin="round"/><rect x="2" y="30" width="36" height="7" rx="2" fill="#3a4250"/></svg>',
  undock: '<svg viewBox="0 0 40 40"><rect x="14" y="15" width="12" height="9" rx="2.5" fill="#cfd6df" stroke="#23282f" stroke-width="1.3"/><path d="M20 4 A15 15 0 1 1 6 21" fill="none" stroke="#5ff1ff" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 5.5"/><path d="M3 16 L6 22 L11.5 18.5" fill="none" stroke="#5ff1ff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};
function shmDockTs(m) { for (const t of m.ts) { t.off = true; t.green = false; } return m.ts; }
// (v240, as the satellite's: a step's targets wait for its camera -- it eases only while no finger is down, and a finger
// put down while it was still coming held it short of its framing, the bags' rings at the dash line)
function shmDockTsAt(m, i, w) { const t = m.ts[i]; shmPx(w, t); t.green = false; if (shmCamFar(m, SHD.cam.settle)) t.off = true; return t; }
const shdPx = { x: 0, y: 0 }, shdPx2 = { x: 0, y: 0 };
// a polyline of world points on the screen ({ x, y } px), into a pool; `null` if any point is behind the camera
const shdPoly = []; for (let i = 0; i < 48; i++) shdPoly.push({ x: 0, y: 0 });
const shdPolyOut = [];
// (v240 r2, the critic: the hold ring sat over the collar, the hooks closing under it) the hooks' hold ring put beside the
// hooks' circle, the first way round (down, up, right, left, the diagonals) where the whole ring stays in the picture; he
// still holds anywhere
const SHD_HOOK_WAYS = [[0, 1], [0, -1], [1, 0], [-1, 0], [0.71, 0.71], [-0.71, 0.71], [0.71, -0.71], [-0.71, -0.71]];
function shmDockHookRing(m, t) {
  if (t.off) return t;
  const K = SHD.hooks, r = shmRectPx(false), R = mkHitR() * (1 + MK.pulse.strong) + 8, cx = t.x, cy = t.y, hp = []; let rho = 0;
  for (let i = 0; i < K.n; i++) { const a = i / K.n * Math.PI * 2; shmPx(shmStW(m, shdC.set(Math.cos(a) * K.r, -SHDS.portTube, Math.sin(a) * K.r), shdD), shmPxA); if (!shmPxA.off) { hp.push(shmPxA.x, shmPxA.y); rho = Math.max(rho, Math.hypot(shmPxA.x - cx, shmPxA.y - cy)); } }
  const d = rho + R + 6;
  // (the first way with the whole ring in the picture; else, each way kept inside the picture, the one with the fewest hooks under it)
  let best = null, bestN = 1e9;
  for (const [ux, uy] of SHD_HOOK_WAYS) { let x = cx + ux * d, y = cy + uy * d; if (x - R >= r.x0 && x + R <= r.x1 && y - R >= r.y0 && y + R <= r.y1) { t.x = x; t.y = y; return t; }
    x = clamp(x, r.x0 + R, Math.max(r.x0 + R, r.x1 - R)); y = clamp(y, r.y0 + R, Math.max(r.y0 + R, r.y1 - R));
    let n = 0; for (let j = 0; j < hp.length; j += 2) if (Math.hypot(hp[j] - x, hp[j + 1] - y) < R) n++;
    if (n < bestN) { bestN = n; best = [x, y]; } }
  if (best) { t.x = best[0]; t.y = best[1]; }
  return t;
}
function shmDockPolyPx(pts) {
  shdPolyOut.length = 0;
  for (let i = 0; i < pts.length && i < shdPoly.length; i++) { shmPx(pts[i], shdPx); if (shdPx.off) return null; shdPoly[i].x = shdPx.x; shdPoly[i].y = shdPx.y; shdPolyOut.push(shdPoly[i]); }
  return shdPolyOut;
}
const shdWpts = []; for (let i = 0; i < 48; i++) shdWpts.push(new THREE.Vector3());
// a polyline's unit direction at its start (over its first `frac` of length), as a kit axis
const shdAx = { x0: 0, y0: 0, x1: 0, y1: 0, len: 0, ux: 0, uy: 0, off: true };
function shmDockPolyAxis(pp) {
  const ax = shdAx; ax.off = !pp || pp.length < 2;
  if (ax.off) return ax;
  let L = 0; for (let i = 1; i < pp.length; i++) L += Math.hypot(pp[i].x - pp[i - 1].x, pp[i].y - pp[i - 1].y);
  // (the way from the start to the point a sixth of the way along, never under a chevron's length)
  const want = Math.max(MK.cue.chev, L / 6); let acc = 0, j = 1;
  for (; j < pp.length - 1; j++) { acc += Math.hypot(pp[j].x - pp[j - 1].x, pp[j].y - pp[j - 1].y); if (acc >= want) break; }
  const dx = pp[j].x - pp[0].x, dy = pp[j].y - pp[0].y, d = Math.hypot(dx, dy);
  ax.x0 = pp[0].x; ax.y0 = pp[0].y; ax.x1 = pp[pp.length - 1].x; ax.y1 = pp[pp.length - 1].y; ax.len = L; ax.ux = d > 1e-6 ? dx / d : 0; ax.uy = d > 1e-6 ? dy / d : 0;
  ax.off = !(d > 1e-6);
  return ax;
}
// 1: the dotted path on the screen: from his nose to the port's place, then out along the station's way to where it is now
function shmDockPathPts(m) {
  const A = SHD.approach, n = A.samples, out = shdWpts;
  let c = 0;
  shmActW(shdNose, out[c++], m);
  for (let i = 0; i <= n; i++) { const v = 1 - (1 - m.app) * i / n; shmActW(shmDockApproach(v, shdA), out[c++], m); }
  return out.slice(0, c);
}
// 5: the arc on the screen: from where his ship's pivot is now to its end (the pivot on the curve)
function shmDockArcPts(m) {
  const A = SHD.arc, n = A.samples, out = shdWpts;
  let c = 0;
  for (let i = 0; i <= n; i++) { const u = m.arc + (1 - m.arc) * i / n; shmDockArc(m, u, shdB); shmActW(shdA.copy(shdPiv).add(shdOffAct(shdB, shdC)), out[c++], m); }
  return out.slice(0, c);
}
// 8: the track round the wheel: from where the turn is now round to its end
function shmDockHatchPts(m, from) {
  const H = SHD.hatch, n = H.samples, out = shdWpts, R = H.wheelR * H.trackK, u0 = from === undefined ? m.hatch : from;
  let c = 0;
  for (let i = 0; i <= n; i++) {
    const u = u0 + (1 - u0) * i / n, a = (H.from - u * H.arc) * DEG;
    shmStW(m, shdA.copy(shdHatchL).add(shdB.set(0.12, Math.sin(a) * R, -Math.cos(a) * R)), out[c++]);
  }
  return out.slice(0, c);
}
// 8: the track's way at the point of the WHOLE track nearest his finger
const shdHx = { ux: 0, uy: 0, off: true, len: 1 };
function shmDockHatchAxis(m, g) {
  const pp = shmDockPolyPx(shmDockHatchPts(m, 0)); shdHx.off = true;
  if (!pp || !g.touch) return shdHx;
  let best = Infinity;
  for (let i = 1; i < pp.length; i++) {
    const a = pp[i - 1], b = pp[i], dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy; if (l2 < 1e-9) continue;
    const t = clamp(((g.now.x - a.x) * dx + (g.now.y - a.y) * dy) / l2, 0, 1), d = Math.hypot(a.x + dx * t - g.now.x, a.y + dy * t - g.now.y);
    if (d < best) { best = d; const l = Math.sqrt(l2); shdHx.ux = dx / l; shdHx.uy = dy / l; shdHx.off = false; }
  }
  return shdHx;
}
function shmDockPolyCue(pp, run) { return pp ? { kind: "along", run: run !== false, track: { x0: pp[0].x, y0: pp[0].y, x1: pp[pp.length - 1].x, y1: pp[pp.length - 1].y, pts: pp.map(p => ({ x: p.x, y: p.y })) } } : null; }
function shmDockPolyGhost(pp, dur) { return pp ? { kind: "pull", x: pp[0].x, y: pp[0].y, tx: pp[pp.length - 1].x, ty: pp[pp.length - 1].y, dur, path: pp.map(p => ({ x: p.x, y: p.y })) } : null; }

const shmDockRows = [
  { key: "approach", icon: SHD_ICON.approach, gesture: "drag", pay: SHD.approach.pay,
    frame(m, g, dt) {
      const ax = shmDockPolyAxis(shmDockPolyPx(shmDockPathPts(m)));
      if (mkAlongStick(g, ax) <= 0) return false;
      m.app = Math.min(1, m.app + SHD.approach.creep * dt);
      return true;
    },
    assist(m, dt) { m.app = Math.min(1, m.app + dt / SHD.approach.assist); },
    done(m) { return m.app >= 1; }, end(m) { m.app = 1; m.sPort.copy(shdPort0); },
    onDone(m) { m.tipsT = 0; m.sounds.chime++; chime(); },
    targets(m) { const ts = shmDockTs(m); shmDockTsAt(m, 0, shmActW(shdNose, shdA, m)); return ts; },
    ghost(m) { return shmDockPolyGhost(shmDockPolyPx(shmDockPathPts(m)), (1 - m.app) / SHD.approach.creep); },
    cue(m) { return shmDockPolyCue(shmDockPolyPx(shmDockPathPts(m)), m.app < 1); },
    assistTime() { return SHD.approach.assist; } },
  { key: "lock", icon: SHD_ICON.lock, gesture: "hold", pay: SHD.lock.pay,
    // (A6) a finger down anywhere off the buttons, as the satellite's doors: it narrows while it stays down, stops when
    // he lets go; the ring only says where the station is
    frame(m, g, dt) { if (!g.touch) return false; m.lock = Math.min(1, m.lock + SHD.lock.rate * dt); return true; },
    assist(m, dt) { m.lock = Math.min(1, m.lock + dt / SHD.lock.assist); },
    done(m) { return m.lock >= 1; }, end(m) { m.lock = 1; },
    onDone(m) { m.lockT = 0; m.sounds.lock++; chime(); },
    targets(m) { const ts = shmDockTs(m); shmDockTsAt(m, 0, shmStW(m, shdCoreL, shdA)); return ts; },
    ghost(m) { const t = m.ts[0]; return t.off ? null : { kind: "hold", x: t.x, y: t.y }; },
    cue(m, ts) { return mkCueHold(ts, m.lock); },
    assistTime() { return SHD.lock.assist; } },
  { key: "park", icon: SHD_ICON.park, gesture: "drag", pay: SHD.park.pay,
    frame: shmDockParkFrame,
    assist(m, dt) {
      if (m.snapT >= 0 || m.parked) return;
      const u = mkAssistU(m, SHD.park.assist, dt);
      if (!m.aFrom) m.aFrom = new THREE.Vector3(m.pLat, 0, m.pFore);
      const k = smoothstep(0, 1, u); m.pLat = m.aFrom.x * (1 - k); m.pFore = m.aFrom.z + (shdBoxO.z - m.aFrom.z) * k;
      if (u >= 1) shmDockParkSnap(m);
    },
    done(m) { return m.parked; }, end(m) { m.pLat = shdBoxO.x; m.pFore = shdBoxO.z; m.parked = true; m.snapT = -1; },
    onDone(m) { m.bobV = SHD.park.bob * SHD.park.bobKick; m.sounds.beep++; ringNote(4); },
    targets(m) { return shmDockTs(m); },
    ghost(m) { const c = shmDockParkCue(m); return c ? { kind: "drag", x: c.track.x0, y: c.track.y0, tx: c.dest.x, ty: c.dest.y } : null; },
    cue: shmDockParkCue,
    assistTime() { return SHD.park.assist + SHD.park.snapT; } },
  { key: "flip", icon: SHD_ICON.flip, gesture: "tap", pay: SHD.flip.pay,
    enter(m) { m.roll = 0; m.stop = 0; m.rollOn = true; },
    // (A3) the roll goes on only while no finger is down; at each patch's angle it stops until that patch is tapped
    frame(m, g, dt) {
      shmDockRoll(m, g.touch, dt);
      const i = shmDockAtPatch(m);
      if (i < 0) return false;
      const ts = shmDockRows[3].targets(m), hit = mkTap(m.k, g, ts);
      if (hit !== i) return false;
      shmDockPhoto(m, i);
      return true;
    },
    assist(m, dt) { const i = shmDockAtPatch(m); if (i < 0) return; if (mkAssistU(m, SHD.flip.assist, dt) >= 1) shmDockPhoto(m, i); },
    // (A3) after the third photo it rolls on round to level -- that too only while no finger is down -- and is done there
    done(m) { return m.photo[2] && m.roll >= 360; },
    end(m) { m.roll = 360; m.stop = 3; m.rollOn = false; m.photo = [true, true, true]; m.photoT = [SHD.flip.fillT + SHD.flip.flashT, SHD.flip.fillT + SHD.flip.flashT, SHD.flip.fillT + SHD.flip.flashT]; },
    onDone(m) { m.sounds.chime++; chime(); },
    // (A3) its ring and target only once the roll has stopped at the patch
    targets(m) { const ts = shmDockTs(m), i = shmDockAtPatch(m); if (i >= 0) shmDockTsAt(m, i, shmShipW(shdA.fromArray(SHD.flip.patches[i]), shdB)); return ts; },
    ghost(m) { const i = shmDockAtPatch(m); if (i < 0) return null; const t = m.ts[i]; return t.off ? null : { kind: "tap", x: t.x, y: t.y }; },
    cue: mkCueTap,
    // (hands-off: the roll to the first patch is inside the minute; then each photo's help and the rolls after it)
    assistTime() { const F = SHD.flip; return 3 * F.assist + (360 - F.stops[0]) / F.roll; } },
  { key: "arc", icon: SHD_ICON.arc, gesture: "drag", pay: SHD.arc.pay,
    frame(m, g, dt) {
      const ax = shmDockPolyAxis(shmDockPolyPx(shmDockArcPts(m)));
      if (mkAlongStick(g, ax) <= 0) return false;
      m.arc = Math.min(1, m.arc + SHD.arc.creep * dt);
      return true;
    },
    assist(m, dt) {
      if (m.aLastF !== frameCount - 1) { m.aFrom0 = m.arc; m.aT = 0; }
      m.aLastF = frameCount; m.aT += dt;
      m.arc = Math.min(1, m.aFrom0 + (1 - m.aFrom0) * clamp(m.aT / SHD.arc.assist, 0, 1));
    },
    done(m) { return m.arc >= 1; }, end(m) { m.arc = 1; },
    onDone(m) { m.sounds.beep++; satBeep(); },
    targets(m) { const ts = shmDockTs(m); shmDockTsAt(m, 0, shmShipW(shdPiv, shdA)); return ts; },
    ghost(m) { return shmDockPolyGhost(shmDockPolyPx(shmDockArcPts(m)), (1 - m.arc) / SHD.arc.creep); },
    cue(m) { return shmDockPolyCue(shmDockPolyPx(shmDockArcPts(m)), m.arc < 1); },
    assistTime() { return SHD.arc.assist; } },
  { key: "cross", icon: SHD_ICON.cross, gesture: "drag", pay: SHD.cross.pay,
    enter(m) { const S = SHD.cross.starts[m.k0]; m.mark[0] = S[0]; m.mark[1] = S[1]; m.snapped = false; m.creep = 0; mkCarryBegin(m.k); },
    frame: shmDockCrossFrame,
    assist(m, dt) {
      const u = mkAssistU(m, SHD.cross.assist, dt);
      if (!m.aFrom) m.aFrom = new THREE.Vector3(m.mark[0], m.mark[1], m.creep);
      const k = 1 - smoothstep(0, 1, u); m.mark[0] = m.aFrom.x * k; m.mark[1] = m.aFrom.y * k;
      m.creep = m.aFrom.z + (1 - m.aFrom.z) * u;
      if (u >= 1) { m.snapped = true; m.creep = 1; }
    },
    done(m) { return m.creep >= 1; },
    end(m) { m.mark[0] = m.mark[1] = 0; m.snapped = true; m.creep = 1; },
    onDone(m) { m.contact = true; m.bounceV = -SHD.cross.bounce * SHD.cross.bounceKick; m.sounds.clunk++; thunk(); shmDockSparks(m); flags.shmDockContacts = (flags.shmDockContacts || 0) + 1; },
    targets(m) { return shmDockTs(m); },
    ghost(m) { const S = mk.sight; if (!S) return null; if (!m.snapped) return { kind: "drag", x: S.cx + m.mark[0] * S.R, y: S.cy - m.mark[1] * S.R, tx: S.cx, ty: S.cy }; return { kind: "hold", x: S.cx, y: S.cy }; },
    cue() { return { kind: "sight" }; },
    assistTime() { return SHD.cross.assist; } },
  { key: "hooks", icon: SHD_ICON.hooks, gesture: "hold", pay: SHD.hooks.pay,
    frame(m, g, dt) { if (!g.touch) return false; shmDockHooksBy(m, SHD.hooks.rate * dt); return true; },
    assist(m, dt) { shmDockHooksBy(m, dt / SHD.hooks.assist); },
    done(m) { return m.hooks >= 1; }, end(m) { m.hooks = 1; m.hookN = SHD.hooks.n; },
    onDone(m) { m.sounds.clunk++; thunk(); },
    targets(m) { const ts = shmDockTs(m); shmDockHookRing(m, shmDockTsAt(m, 0, shmStW(m, shdA.set(0, 0, 0), shdB))); return ts; },
    ghost(m) { const t = m.ts[0]; return t.off ? null : { kind: "hold", x: t.x, y: t.y }; },
    cue(m, ts) { return mkCueHold(ts, m.hooks); },
    assistTime() { return SHD.hooks.assist; } },
  { key: "hatch", icon: SHD_ICON.hatch, gesture: "drag", pay: SHD.hatch.pay,
    // (a turn ROUND a curve: the stick, measured from where he landed, cannot follow a circle -- the wheel turns on a frame
    // his finger MOVES along the track's way at the point of the whole track nearest his finger, at minSpeed px a second or
    // more: circling the wheel the right way turns it, wherever round it he is)
    frame(m, g, dt) {
      if (mkAlongMotion(g, shmDockHatchAxis(m, g), dt, SHD.hatch.minSpeed) <= 0) return false;
      m.hatch = Math.min(1, m.hatch + SHD.hatch.creep * dt);
      return true;
    },
    assist(m, dt) {
      if (m.aLastF !== frameCount - 1) { m.aFrom0 = m.hatch; m.aT = 0; }
      m.aLastF = frameCount; m.aT += dt;
      m.hatch = Math.min(1, m.aFrom0 + (1 - m.aFrom0) * clamp(m.aT / SHD.hatch.assist, 0, 1));
    },
    done(m) { return m.hatch >= 1; }, end(m) { m.hatch = 1; m.openT = SHD.hatch.openT; },
    onDone(m) { m.openT = 0; m.sounds.whoosh++; whoosh(); },
    targets(m) { const ts = shmDockTs(m), pp = shmDockPolyPx(shmDockHatchPts(m)); if (pp) { ts[0].x = pp[0].x; ts[0].y = pp[0].y; ts[0].off = false; } return ts; },
    // (its hand never slower round the curve than twice the speed that turns the wheel)
    ghost(m) { const pp = shmDockPolyPx(shmDockHatchPts(m)); return pp ? shmDockPolyGhost(pp, Math.min((1 - m.hatch) / SHD.hatch.creep, mkPathLen(pp) / (2 * SHD.hatch.minSpeed))) : null; },
    cue(m) { return shmDockPolyCue(shmDockPolyPx(shmDockHatchPts(m)), m.hatch < 1); },
    assistTime() { return SHD.hatch.assist; } },
  { key: "bell", icon: SHD_ICON.bell, gesture: "tap", pay: SHD.bell.pay,
    targets(m) { const ts = shmDockTs(m); shmDockTsAt(m, 0, shmStW(m, shdBellL, shdA)); return ts; },
    frame(m, g) { const i = mkTap(m.k, g, shmDockRows[8].targets(m)); if (i !== 0) return false; m.rung = true; return true; },
    assist(m, dt) { if (mkAssistU(m, SHD.bell.assist, dt) >= 1) m.rung = true; },
    done(m) { return m.rung; },
    end(m) { m.rung = true; m.lit = 1; m.litT = SHD.bell.litWait + SHD.bell.litT; shmDockGrabEnd(m); },
    onDone(m) { m.bellT = 0; m.litT = 0; m.sounds.gong++; gong(); shmDockGrab(m); },
    ghost(m) { const t = m.ts[0]; return t.off ? null : { kind: "tap", x: t.x, y: t.y }; },
    cue: mkCueTap,
    assistTime() { return SHD.bell.assist; } },
  { key: "module", icon: SHD_ICON.module, gesture: "drag", pay: SHD.module.pay,
    enter(m) { shmDockModEnter(m); mkCarryBegin(m.k); },
    frame: shmDockModFrame,
    assist(m, dt) {
      if (m.modSnapT >= 0 || m.berthed) return;
      const u = mkAssistU(m, SHD.module.assist, dt);
      if (!m.aFrom) { m.aFrom = m.tip.clone(); m.aFromU = m.modU; }   // (the kit's: aFrom cleared when the help starts again)
      // (along the route, as his drag: the straight line ran the module through the port and the node)
      m.modU = m.aFromU + (1 - m.aFromU) * smoothstep(0, 1, u); shmDockModRoute(m, m.modU, m.tip);
      if (u >= 1) shmDockModSnap(m);
    },
    done(m) { return m.berthed; },
    end(m) { shmDockModEnter(m); shmDockBerthTip(m, m.tip); m.berthed = true; m.held = false; m.modSnapT = -1; },
    onDone(m) { m.sounds.clunk++; thunk(); m.held = false; shmArmTo(m, shmStow, SHD.module.stowT); },
    targets(m) { const ts = shmDockTs(m); shmDockTsAt(m, 0, shmShipW(shmDockBerthTip(m, shdA), shdB)); return ts; },
    ghost(m) { const t = m.ts[0]; if (t.off) return null; const pp = shmDockPolyPx(shmDockModPts(m)); return pp ? shmDockPolyGhost(pp, (1 - m.modU) * shmDockModRouteLen(m) / SHD.module.rate) : null; },
    // (its route drawn from the module to the berth, chevrons the way to pull: it goes along it, round the station)
    cue(m) {
      if (m.ts[0].off) return null;   // (v244 r2, the review: as its target, not while the camera is still coming)
      const c = shmDockPolyCue(shmDockPolyPx(shmDockModPts(m)), !m.berthed && m.modSnapT < 0);
      if (c) c.reach = shmDockModReach(m);   // (v244, the reach: the hand and the module, at their size, all the way)
      return c;
    },
    assistTime() { return SHD.module.assist + SHD.module.snapT; } },
  { key: "bags", icon: SHD_ICON.bags, gesture: "drag", pay: SHD.bags.pay,
    enter(m) { m.bagHeld = -1; mkCarryBegin(m.k); },
    frame: shmDockBagsFrame,
    assist(m, dt) {
      const i = shmDockBagNext(m); if (i < 0) return;
      if (m.bagSnap[i]) return;
      if (m.aLastF !== frameCount - 1 || m.aBag !== i) { m.aFrom = m.bagP[i].clone(); m.aT = 0; m.aBag = i; }
      m.aLastF = frameCount; m.aT += dt;
      m.bagP[i].copy(m.aFrom).lerp(shmDockSlotBag(i, shdA), smoothstep(0, 1, clamp(m.aT / SHD.bags.assist, 0, 1)));
      if (m.aT >= SHD.bags.assist) shmDockBagSnap(m, i);
    },
    done(m) { return m.bagIn[0] && m.bagIn[1] && m.bagIn[2]; },
    end(m) { for (let i = 0; i < 3; i++) { shmDockSlotBag(i, m.bagP[i]); m.bagIn[i] = true; m.bagSnap[i] = null; } m.bagHeld = -1; },
    onDone(m) { m.sounds.chime++; chime(); },
    targets(m) {
      const ts = shmDockTs(m);
      for (let i = 0; i < 3; i++) if (!m.bagIn[i] && !m.bagSnap[i]) shmDockTsAt(m, i, shmStW(m, m.bagP[i], shdA));
      return ts;
    },
    ghost(m) {
      const i = shmDockBagNext(m); if (i < 0) return null;
      shmPx(shmStW(m, m.bagP[i], shdA), shdPx); shmPx(shmDockBagSeatW(m, i, shdC), shdPx2);
      return shdPx.off || shdPx2.off ? null : { kind: "drag", x: shdPx.x, y: shdPx.y, tx: shdPx2.x, ty: shdPx2.y };
    },
    // (A5) the bag he carries (or the next) and ITS shape: a ring round it (hollow: the bag's colour and shape are what
    // he matches), a socket on its shape
    cue(m) {
      const i = m.bagHeld >= 0 ? m.bagHeld : shmDockBagNext(m); if (i < 0) return null;
      shmPx(shmStW(m, m.bagP[i], shdA), shdPx); shmPx(shmDockBagSeatW(m, i, shdC), shdPx2);
      return shdPx.off || shdPx2.off ? null : { kind: "to", handle: { x: shdPx.x, y: shdPx.y }, socket: { x: shdPx2.x, y: shdPx2.y }, ring: true, shape: shmDockBagShape(m, i) };
    },
    assistTime() { return 3 * SHD.bags.assist + SHD.bags.snapT; } },
  { key: "undock", icon: SHD_ICON.undock, gesture: "hold", pay: SHD.undock.loopT + SHD.undock.flashT,
    frame(m, g, dt) { if (!g.touch) return false; m.und = Math.min(1, m.und + SHD.undock.rate * dt); return true; },
    assist(m, dt) { m.und = Math.min(1, m.und + dt / SHD.undock.assist); },
    done(m) { return m.und >= 1; }, end(m) { m.und = 1; },
    onDone(m) { m.loopT = 0; m.sounds.whoosh++; whoosh(); },
    targets(m) { const ts = shmDockTs(m); shmDockTsAt(m, 0, shmStW(m, shdA.set(0, 0, 0), shdB)); return ts; },
    ghost(m) { const t = m.ts[0]; return t.off ? null : { kind: "hold", x: t.x, y: t.y }; },
    cue(m, ts) { return mkCueHold(ts, m.und); },
    assistTime() { return SHD.undock.assist; } },
];
// the exact hands-off time of the whole act (the kit's sum)
function shmDockHandsOff() { return mkHandsOff(shmDockRows); }

// ---- the steps' own parts ---------------------------------------------------------------------------------------
// 3: the slide (by the screen, in the plane of his wings), the box, the snap
function shmDockParkMapping(m) {
  const piv = shdPiv;
  mkMapping(m.J, shmActW(shdA.copy(piv).add(shdB.set(m.pLat, 0, -m.pFore)), mkMapA, m), shmActW(shdA.copy(piv).add(shdB.set(m.pLat + 1, 0, -m.pFore)), mkMapB, m), shmActW(shdA.copy(piv).add(shdB.set(m.pLat, 0, -(m.pFore + 1))), mkMapC, m));
}
function shmDockParkFrame(m, g, dt) {
  if (m.snapT >= 0) { shmDockParkSnapFrame(m, dt); return false; }
  if (m.parked) return false;
  shmDockParkMapping(m);
  if (!g.cmd) return false;
  const P = SHD.park;
  mkSlideBy(m.J, g.bank, g.pitch, P.rate, dt, shmMv);
  m.pLat = clamp(m.pLat + shmMv[0], -P.pad, P.pad); m.pFore = clamp(m.pFore + shmMv[1], -P.pad, shdBoxO.z + P.pad);
  if (Math.hypot(m.pLat - shdBoxO.x, m.pFore - shdBoxO.z) < P.snapR) shmDockParkSnap(m);
  else {
    shmPx(shmShipW(shdPiv, shdA), shdPx); shmPx(shmActW(shdB.copy(shdPiv).add(shdOffAct(shdBoxO, shdC)), shdA, m), shdPx2);
    if (!shdPx.off && !shdPx2.off && Math.hypot(shdPx.x - shdPx2.x, shdPx.y - shdPx2.y) < P.snapK * mkHitR()) shmDockParkSnap(m);
  }
  return true;
}
function shmDockParkSnap(m) { if (m.snapT >= 0 || m.parked) return; m.snapFrom = new THREE.Vector3(m.pLat, 0, m.pFore); m.snapT = 0; }
function shmDockParkSnapFrame(m, dt) {
  m.snapT += dt;
  mkSnapAt(m.snapFrom, shdBoxO, m.snapT, SHD.park.snapT, shdA); m.pLat = shdA.x; m.pFore = shdA.z;
  if (m.snapT >= SHD.park.snapT) { m.pLat = shdBoxO.x; m.pFore = shdBoxO.z; m.parked = true; m.snapT = -1; }
}
function shmDockParkCue(m) {
  shmPx(shmShipW(shdPiv, shdA), shdPx);
  shmPx(shmActW(shdB.copy(shdPiv).add(shdOffAct(shdBoxO, shdC)), shdA, m), shdPx2);
  if (shdPx.off || shdPx2.off) return null;
  return { kind: "dest", dest: { x: shdPx2.x, y: shdPx2.y }, track: { x0: shdPx.x, y0: shdPx.y, x1: shdPx2.x, y1: shdPx2.y } };
}
// 4: the roll -- on only while no finger is down, stopping at each patch's angle until that patch is photographed
function shmDockAtPatch(m) { const F = SHD.flip; return m.stop < 3 && Math.abs(m.roll - F.stops[m.stop]) < 1e-6 ? m.stop : -1; }
function shmDockRoll(m, touch, dt) {
  const F = SHD.flip;
  if (m.stop < 3 && m.roll >= F.stops[m.stop]) { m.roll = F.stops[m.stop]; if (!m.photo[m.stop]) return; m.stop++; }
  if (touch) return;
  const to = m.stop < 3 ? F.stops[m.stop] : 360;
  m.roll = Math.min(to, m.roll + F.roll * dt);
  if (m.roll >= 360) { m.roll = 360; m.rollOn = false; }
}
function shmDockPhoto(m, i) { if (m.photo[i]) return; m.photo[i] = true; m.photoT[i] = 0; m.sounds.shutter++; shutter(); flags.shmDockPhotos = (flags.shmDockPhotos || 0) + 1; }
// 6: the cross (the kit's sight, the dock's drawing): his drag moves his cross; within snapIn it snaps on and stays on
// while his finger moves less than `release` px from where it snapped; snapped and held, the ship creeps in
function shmDockCrossFrame(m, g, dt) {
  const C = SHD.cross;
  if (m.markT >= 0) {   // (the snap, finishing by itself)
    m.markT += dt; const k = 1 - smoothstep(0, 1, clamp(m.markT / C.snapT, 0, 1));
    m.mark[0] = m.markFrom[0] * k; m.mark[1] = m.markFrom[1] * k;
    if (m.markT >= C.snapT) { m.mark[0] = m.mark[1] = 0; m.markT = -1; }
  }
  // (note d, the kit's: a finger carried in from the arc, still down and still, is not a drag at the cross)
  if (mkCarried(m.k, g)) return false;
  if (m.snapped) {
    if (g.down && g.touch) m.snapAt = { x: g.now.x, y: g.now.y };
    if (g.touch && m.snapAt && Math.hypot(g.now.x - m.snapAt.x, g.now.y - m.snapAt.y) > C.release) { m.snapped = false; m.markT = -1; }
    else if (g.touch) { m.creep = Math.min(1, m.creep + C.creep * dt); return true; }
    else return false;
  }
  if (!g.cmd) return false;
  m.mark[0] += g.bank * C.rate * dt; m.mark[1] += g.pitch * C.rate * dt;
  const r = Math.hypot(m.mark[0], m.mark[1]); if (r > 1) { m.mark[0] /= r; m.mark[1] /= r; }
  if (Math.hypot(m.mark[0], m.mark[1]) < C.snapIn) { m.snapped = true; m.markFrom = [m.mark[0], m.mark[1]]; m.markT = 0; m.snapAt = { x: g.now.x, y: g.now.y }; flags.shmDockSnaps = (flags.shmDockSnaps || 0) + 1; m.creep = Math.min(1, m.creep + C.creep * dt); }   // (A4: snapped under his finger, it creeps -- and is green -- from that frame)
  return true;
}
// (A4) green exactly when the creep would progress: snapped, a finger down, not a carried one
function shmDockCrossGreen(m) { return !!(m.snapped && state.touching && !(m.k && m.k.carried) && !(m.k && m.k.ignore)); }
// 7: the hooks, one by one; the ring pulled in
function shmDockHooksBy(m, d) {
  m.hooks = Math.min(1, m.hooks + d);
  const n = Math.min(SHD.hooks.n, Math.floor(m.hooks * SHD.hooks.n + 1e-9));
  while ((m.hookN || 0) < n) { m.hookN = (m.hookN || 0) + 1; m.sounds.click++; ringNote(1 + (m.hookN % 4)); }
}
// 9 -> 10: the arm reaches the module in the bay in the bell's payoff, and takes it
const shdModBay = new THREE.Vector3().fromArray(SHD.module.bay);
function shmDockGrabTip(out) { return out.copy(shdModBay).addScaledVector(shmUp, SHD.module.grip); }
function shmDockGrab(m) { shmArmTo(m, shmDockGrabTip(shdA), SHD.module.grabT); m.grabbing = true; }
function shmDockGrabEnd(m) { shmDockGrabTip(m.tip); m.armFrom = null; m.stowed = false; m.held = true; m.grabbing = false; }
// the berth for the hand (raw, his ship's frame, docked): the module's middle against the node's port face
function shmDockBerthTip(m, out) {
  shmStAct(m, shdA.copy(shdBerthL).add(shdB.set(-SHD.module.h / 2, 0, 0)), out);
  out.sub(shdOffAct(shdDockO, shdB));     // (the act's frame to his ship's, docked: no turn)
  return out.addScaledVector(shmUp, SHD.module.grip);
}
function shmDockModEnter(m) {
  if (m.armFrom) { m.tip.copy(m.armTo); m.armFrom = null; }
  if (!m.held) shmDockGrabEnd(m);
  m.modStart = m.tip.clone();
  const e = shmDockBerthTip(m, new THREE.Vector3());
  m.modU = 0; m.berthed = false; m.modSnapT = -1;
}
// (the dock's arm) its elbow swung out to the side away from the station while it is out of its stow -- bent UP, as the
// satellite's, it rose into the port above the bay -- blended from the arm's own pole by how far the hand is from home
const shdPoleV = new THREE.Vector3(), shdPoleS = new THREE.Vector3();
function shmDockPole(m) {
  const w = clamp(m.tip.distanceTo(shmStow) / SHD.module.poleD, 0, 1);
  return shdPoleV.copy(shmPole).lerp(shdPoleS.fromArray(SHD.module.pole).normalize(), w).normalize();
}
// THE ROUTE (the station is solid): the module goes from the bay up and out to the berth's side, then in -- a curve, not
// the straight line (it ran the module through the port and the node, which stand between the bay and the berth). His
// drag moves it along the route the way he pulls along it on the screen (forward or back), at `rate` m/s at a full drag
const shdMR1 = new THREE.Vector3(), shdMR2 = new THREE.Vector3(), shdMRa = new THREE.Vector3(), shdMRb = new THREE.Vector3();
function shmDockModRoute(m, u, out) {
  const S = m.modStart, B = shmDockBerthTip(m, shdMR1), C = shdMR2.set(B.x - SHD.module.h * 0.6, B.y, S.z), k = clamp(u, 0, 1);
  return out.copy(S).multiplyScalar((1 - k) * (1 - k)).addScaledVector(C, 2 * k * (1 - k)).addScaledVector(B, k * k);
}
// (v244, the reach) the module's whole route, start to berth, as DRAWN: at `module.reachN` points along it the hand
// (the route is its grip) and the module hanging `grip` under it, each at its own size on the screen -- measured by the
// kit's fit only, so the step is framed once for all of it
const shdReachP = [], shdReachW = new THREE.Vector3(), shdReachL = new THREE.Vector3();
function shmDockModReach(m) {
  const P = SHD.module, n = P.reachN, s = shScale(), rMod = Math.hypot(P.r, P.h / 2) * s, rHand = P.handR * s;
  shdReachP.length = 0;
  for (let i = 0; i <= n; i++) {
    shmDockModRoute(m, i / n, shdReachL);
    shmShipW(shdReachL, shdReachW); shmPx(shdReachW, shdPx);
    shdReachP.push({ x: shdPx.x, y: shdPx.y, r: rHand / shmPxSize(shdReachW, 1), off: !!shdPx.off });
    shmShipW(shdReachL.addScaledVector(shmUp, -P.grip), shdReachW); shmPx(shdReachW, shdPx);
    shdReachP.push({ x: shdPx.x, y: shdPx.y, r: rMod / shmPxSize(shdReachW, 1), off: !!shdPx.off });
  }
  return shdReachP;
}
function shmDockModRouteLen(m) { let L = 0; shmDockModRoute(m, 0, shdMRa); for (let i = 1; i <= 24; i++) { shmDockModRoute(m, i / 24, shdMRb); L += shdMRa.distanceTo(shdMRb); shdMRa.copy(shdMRb); } return L; }
// the route on the screen, from where the module is now to the berth (the ghost's path)
function shmDockModPts(m) { const out = shdWpts; let c = 0; for (let i = 0; i <= 16; i++) shmShipW(shmDockModRoute(m, m.modU + (1 - m.modU) * i / 16, shdMRa), out[c++]); return out.slice(0, c); }
const shdMAx = { ux: 0, uy: 0, len: 1, off: true };
function shmDockModFrame(m, g, dt) {
  if (m.modSnapT >= 0 || m.berthed) { shmDockModSnapFrame(m, dt); return false; }
  if (mkCarried(m.k, g)) return false;
  if (!g.cmd) return false;
  const P = SHD.module;
  // the route's way on the screen where the module is
  shmPx(shmShipW(shmDockModRoute(m, m.modU, shdMRa), shdB), shdPx); shmPx(shmShipW(shmDockModRoute(m, Math.min(1, m.modU + 0.03), shdMRa), shdB), shdPx2);
  if (shdPx.off || shdPx2.off) return false;
  const dx = shdPx2.x - shdPx.x, dy = shdPx2.y - shdPx.y, d = Math.hypot(dx, dy);
  if (!(d > 1e-6)) return false;
  const a = g.bank * dx / d - g.pitch * dy / d;
  if (Math.abs(a) < MK.deadzone) return false;
  m.modU = clamp(m.modU + a * P.rate * dt / Math.max(1, shmDockModRouteLen(m)), 0, 1);
  shmDockModRoute(m, m.modU, m.tip);
  const e = shmDockBerthTip(m, shdA);
  if (m.tip.distanceTo(e) < P.snapR) shmDockModSnap(m);
  else { shmPx(shmShipW(m.tip, shdB), shdPx); shmPx(shmShipW(e, shdB), shdPx2); if (!shdPx.off && !shdPx2.off && Math.hypot(shdPx.x - shdPx2.x, shdPx.y - shdPx2.y) < P.snapK * mkHitR()) shmDockModSnap(m); }
  return true;
}
// (the snap finishes ALONG the route, never straight across: from the middle of the route a straight line runs through
// the node)
function shmDockModSnap(m) { if (m.modSnapT >= 0 || m.berthed) return; m.modSnapFrom = m.modU; m.modSnapT = 0; }
function shmDockModSnapFrame(m, dt) {
  if (m.modSnapT < 0) return;
  m.modSnapT += dt;
  m.modU = m.modSnapFrom + (1 - m.modSnapFrom) * smoothstep(0, 1, clamp(m.modSnapT / SHD.module.snapT, 0, 1));
  shmDockModRoute(m, m.modU, m.tip);
  if (m.modSnapT >= SHD.module.snapT) { shmDockBerthTip(m, m.tip); m.berthed = true; m.modSnapT = -1; }
}
// 11: the bags
function shmDockBagNext(m) { for (let i = 0; i < 3; i++) if (!m.bagIn[i] && !m.bagSnap[i]) return i; return -1; }
function shmDockBagSnap(m, i) { if (m.bagIn[i] || m.bagSnap[i]) return; m.bagSnap[i] = { from: m.bagP[i].clone(), t: 0 }; if (m.bagHeld === i) m.bagHeld = -1; }
const shdCamR = new THREE.Vector3(), shdCamU = new THREE.Vector3();
function shmDockBagsFrame(m, g, dt) {
  for (let i = 0; i < 3; i++) {   // (each snap finishing by itself, a pop)
    const S = m.bagSnap[i]; if (!S) continue;
    S.t += dt; mkSnapAt(S.from, shmDockSlotBag(i, shdA), S.t, SHD.bags.snapT, m.bagP[i]);
    if (S.t >= SHD.bags.snapT) { shmDockSlotBag(i, m.bagP[i]); m.bagIn[i] = true; m.bagSnap[i] = null; m.sounds.pop++; deepPop(); flags.shmDockBags = (flags.shmDockBags || 0) + 1; }
  }
  if (mkCarried(m.k, g)) return false;
  if (g.down) { m.bagHeld = -1; const ts = shmDockRows[10].targets(m), i = mkNearest(ts, g.land.x, g.land.y); if (i >= 0) { m.bagHeld = i; m.bagMoved = true; } }
  const i = m.bagHeld;
  if (i < 0) return false;
  if (g.up || !g.touch) {
    // (A5) let go: inside its own shape's snap radius it pops in; anywhere else it stays where it was let go
    m.bagHeld = -1;
    if (mkSeatTake(shmStW(m, m.bagP[i], shmSeatTh), shmDockBagSeatW(m, i, shmSeatW), shmDockBagShape(m, i), SHD.bags.snapK)) shmDockBagSnap(m, i);
    return false;
  }
  if (!g.dx && !g.dy) return true;
  // carried with the finger: in its plane facing him (the camera's right and up), at its own depth
  camera.updateMatrixWorld();
  shdCamR.setFromMatrixColumn(camera.matrixWorld, 0); shdCamU.setFromMatrixColumn(camera.matrixWorld, 1);
  const w = shmStW(m, m.bagP[i], shdA), mpp = shmPxSize(w, 1) / shScale();
  const K = mkCarryKeep(w, g.dx, g.dy);   // (v244, the reach: never carried off the screen or under a control)
  shdB.copy(shdCamR).multiplyScalar(K.dx * mpp).addScaledVector(shdCamU, -K.dy * mpp);
  shdQ.copy(m.camQ).invert(); shdB.applyQuaternion(shdQ);
  m.bagP[i].add(shdB);
  return true;
}
// 6 (payoff): the latches' sparks (the missions' own stream: v237's burst, kept)
function shmDockSparks(m) {
  const B = shm.built && shm.built.dock; if (!B) return;
  shmStW(m, shdA.set(0, -SHDS.portTube, 0), B.sparkAt);
  const right = shdB.set(1, 0, 0).applyQuaternion(m.camQ), fwd = shdC.set(0, 0, 1).applyQuaternion(m.camQ), P = SHD.sparks;
  for (let i = 0; i < B.sparkV.length; i++) {
    const a = i / B.sparkV.length * Math.PI * 2 + shmRnd() * P.jitter;
    B.sparkV[i].set(0, 0, 0).addScaledVector(right, Math.cos(a)).addScaledVector(fwd, Math.sin(a)).multiplyScalar(P.v * (1 - P.slow + P.slow * shmRnd()));
  }
  m.sparkT = 0;
}

// ---- every frame ------------------------------------------------------------------------------------------------
function shmDockFrame(m, dt) {
  m.t += dt;
  { const B = shm.built && shm.built.dock; if (B && B.fade) shmDockWingFade(B, m, dt); }
  // (v240 r2, the critic: the station began under the strip) the act's camera is his from its first frame -- cut to, never
  // blended in from the flight's (no finger is down; nothing he is doing moves)
  if (m.carried && !state.touching) m.carried = false;
  if (shmCamCut()) shm.camW = 1;
  if (m.step !== "home") {
    const was = m.k.i + "/" + m.k.phase;
    if (m.k.rows[m.k.i].key === "cross" && m.k.phase === "do" && !m.k.fin) shmDockSightPlace(m);
    mkFrame(m, m.k, dt);
    m.step = m.k.fin ? "done" : SHD_STEPS[m.k.i];
    if (was !== m.k.i + "/" + m.k.phase) flags.shmStep = m.step;
    if (m.k.fin && !m.fin) {
      // the act over: the station left where it is; his ship's drawn pose eased out from the front (never snapped)
      m.fin = true; m.finT = 0; m.given = true; m.dragHeld = !!state.touching;
      m.frameP = sh.P.clone();
      shmDockPoseOut(m, SHD.undockT);
      flags.shmPayoffs = (flags.shmPayoffs || 0) + 1;
    }
  }
  if (m.fin) m.finT += dt;
  if (m.dragHeld && !state.touching) m.dragHeld = false;
  // what moves by itself: the lamps, the lock ring's snap, the bob, the bounce, the photos' fill, the hatch, the bell,
  // the windows, the arm, the loop and its flash, the sparks
  if (m.tipsT >= 0) m.tipsT += dt;
  if (m.lockT >= 0) m.lockT += dt;
  const P = SHD.park;
  m.bobV += (-P.bobK * m.bob - P.bobD * m.bobV) * dt; m.bob += m.bobV * dt;
  const X = SHD.cross;
  m.bounceV += (-X.bounceK * m.bounce - X.bounceD * m.bounceV) * dt; m.bounce += m.bounceV * dt;
  for (let i = 0; i < 3; i++) if (m.photoT[i] >= 0 && m.photoT[i] < SHD.flip.fillT + SHD.flip.flashT) m.photoT[i] += dt;
  if (m.openT >= 0 && m.openT < SHD.hatch.openT) m.openT = Math.min(SHD.hatch.openT, m.openT + dt);
  if (m.bellT >= 0) m.bellT += dt;
  // (the windows wait `litWait` after the DING -- the camera standing back to the whole station meanwhile -- then light
  // one by one over `litT`)
  { const W = SHD.bell.litWait, T = SHD.bell.litT; if (m.litT >= 0 && m.litT < W + T) { m.litT = Math.min(W + T, m.litT + dt); m.lit = m.litT >= W + T ? 1 : clamp((m.litT - W) / T, 0, 1); } }
  if (m.sparkT >= 0) m.sparkT += dt;
  shmArmFrame(m, dt);
  if (m.grabbing && !m.armFrom) { m.grabbing = false; m.held = true; }
  // the fingers: open reaching, shut holding, open letting go
  m.fingers = m.held ? 0 : m.armFrom ? (m.grabbing ? 1 - clamp(m.armT / m.armDur, 0, 1) * 0.0 : Math.max(0, 1 - 2 * m.armT / m.armDur)) : 0;
  if (m.loopT >= 0) { m.loopT += dt; if (m.loopT >= SHD.undock.loopT && m.flashT < 0) { m.flashT = 0; m.sounds.shutter++; shutter(); } }
  if (m.flashT >= 0) m.flashT += dt;
  if (sh.w && (sh.phase === "reentry" || sh.phase === "glide" || sh.phase === "final" || sh.phase === "rollout" || sh.phase === "stopped")) m.gone = true;
  // the station: along its way in (step 1), then at its place; bounced at the contact
  if (m.step === "approach" && !m.k.fin && m.k.i === 0) shmDockApproach(m.app, m.sPort); else m.sPort.copy(shdPort0);
  m.sBob = m.contact && m.k.i <= 6 ? m.bounce * SHD.cross.bounceSt : 0;
  shmDockShipPose(m, dt);
  shmDockCamFrame(m, dt);
  shmDockDraw(m);
}
// his ship's drawn pose (offset, turn) from where the act is; eased out after the house or the end (never snapped)
const shdLoopO = new THREE.Vector3(), shdLoopQ = new THREE.Quaternion();
function shmDockShipPose(m, dt) {
  if (m.poseFrom) {
    const F = m.poseFrom; F.t += dt;
    const k = smoothstep(0, 1, clamp(F.t / F.dur, 0, 1));
    m.lat = F.o.x * (1 - k); m.oy = F.o.y * (1 - k); m.fore = F.o.z * (1 - k);
    if (F.q) { if (!m.dq) m.dq = new THREE.Quaternion(); m.dq.copy(F.q).slerp(shdQI, k); }
    if (F.t >= F.dur) { m.lat = m.oy = m.fore = 0; m.dq = null; m.poseFrom = null; flags.shmDockPoseOuts = (flags.shmDockPoseOuts || 0) + 1; }
    return;
  }
  if (m.step === "home" || m.fin) return;
  const i = m.k.i, key = SHD_STEPS[i];
  let q = null;
  if (i < 2) shdA.set(0, 0, 0);
  else if (key === "park") shdA.set(m.pLat, m.bob, m.pFore);
  else if (key === "flip") { shdA.copy(shdBoxO); q = shdQ2.setFromAxisAngle(shdZ, m.roll * DEG); }
  else if (key === "arc") shmDockArc(m, m.arc, shdA);
  else if (key === "cross") {
    const C = SHD.cross;
    shdA.copy(shdFrontO).add(shdB.set(m.mark[0] * C.slideK, (SHDA.creep - SHD.hooks.pull) * m.creep + (m.contact ? m.bounce : 0), m.mark[1] * C.slideK));
  } else if (key === "hooks") shdA.copy(shdFrontO).add(shdB.set(0, SHDA.creep - SHD.hooks.pull * (1 - m.hooks) + m.bounce, 0));
  else if (key !== "undock") shdA.copy(shdDockO);
  else if (m.loopT < 0) shdA.copy(shdDockO).add(shdB.set(0, -SHDA.creep * m.und, 0));
  else {
    // the loop: his ship turned round the core's middle by itself, its bay to the station; then still for the flash
    const th = Math.PI * 2 * smoothstep(0, 1, clamp(m.loopT / SHD.undock.loopT, 0, 1));
    shmDockLoopPose(m, th, shdLoopO, shdLoopQ);
    m.lat = shdLoopO.x; m.oy = shdLoopO.y; m.fore = -shdLoopO.z;
    if (!m.dq) m.dq = new THREE.Quaternion(); m.dq.copy(shdLoopQ);
    return;
  }
  m.lat = shdA.x; m.oy = shdA.y; m.fore = shdA.z;
  if (q) { if (!m.dq) m.dq = new THREE.Quaternion(); m.dq.copy(q); } else m.dq = null;
}
function shmDockPoseOut(m, dur) {
  if (!m.lat && !m.oy && !m.fore && !m.dq) return;
  // (never faster than `offV` game m/s at the ease's steepest, 1.5 x its mean: the loop's pose is over a hundred metres)
  const far = shmDrawOff(new THREE.Vector3()).length();
  m.poseFrom = { o: new THREE.Vector3(m.lat, m.oy, m.fore), q: m.dq ? m.dq.clone() : null, t: 0, dur: Math.max(dur, 1.5 * far / SHD.offV) };
}
// the kit's displays for this frame (none in pieces, after the house or the end)
function shmDockDraw(m) {
  if (m.step === "home" || m.fin || state.exploding || !shActive()) { mkHide(); return; }
  m.kitWait = shmKitWait(m, SHD.cam.settle);
  mkDraw(m, m.k, state.gameT || 0);
  const cr = m.k.rows[m.k.i].key === "cross" && m.k.phase === "do" && !m.k.fin;
  mkSightShow(cr, cr ? mk.sight : null, cr ? "dock" : null);
  if (cr && mk.sight) {
    const C = SHD.cross, ring = C.ring[0] + (C.ring[1] - C.ring[0]) * m.creep;
    mkSightCross(m.mark[0], m.mark[1], ring, shmDockCrossGreen(m), m.snapped ? 0 : (m.k.lvl >= 1 ? MK.pulse.strong : MK.pulse.base) * (0.5 + 0.5 * Math.sin((state.gameT || 0) * MK.pulse.rate)), C.markPx, C.crossK);
  }
}
// the sight's place (the dock's: bigger, its own numbers)
// the sight's place: at the side on a wide SCREEN, at the bottom on a tall one (the kit's asks the picture's shape, and
// the phone's picture in chase is near square: it put the sight at the side and left 28 px of picture)
function shmDockSightAt() {
  const r = shmRectPx(true), w = r.x1 - r.x0, h = r.y1 - r.y0, C = SHD.cross, pad = MK.strip.pad;
  const D = clamp(C.size * 2 * Math.min(w, h), C.sizePx[0], C.sizePx[1]), R = D / 2;
  return innerWidth > innerHeight ? { cx: r.x1 - pad - R, cy: (r.y0 + r.y1) / 2, R, edge: "right" } : { cx: (r.x0 + r.x1) / 2, cy: r.y1 - pad - R, R, edge: "bottom" };
}
// the picture's rect for a step's framing (ndc), measured as the step WILL be drawn: the sight's place taken out at the
// cross only (measured before the frame draws the kit, the last step's sight would be in it, or the cross's not yet)
const shdRectN = { x0: 0, x1: 0, y0: 0, y1: 0 };
function shmDockRect(key) {
  const r = shmRectPx(true), W = innerWidth, H = innerHeight, o = { x0: r.x0, x1: r.x1, y0: r.y0, y1: r.y1 };
  if (key === "cross") { const p = shmDockSightAt(), pad = MK.strip.pad; if (p.edge === "right") o.x1 = Math.min(o.x1, p.cx - p.R - 2 * pad); else o.y1 = Math.min(o.y1, p.cy - p.R - 2 * pad); }
  // (a step with a ring to touch: its whole ring inside the picture -- the framing's points are the parts, their rings a
  // touch radius round them)
  if (key !== "cross" && key !== "park") { const i = mkHitR(); o.x0 += i; o.x1 -= i; o.y0 += i; o.y1 -= i; }
  if (o.x1 - o.x0 < 40) { const c = (o.x0 + o.x1) / 2; o.x0 = c - 20; o.x1 = c + 20; }
  if (o.y1 - o.y0 < 40) { const c = (o.y0 + o.y1) / 2; o.y0 = c - 20; o.y1 = c + 20; }
  shdRectN.x0 = o.x0 / W * 2 - 1; shdRectN.x1 = o.x1 / W * 2 - 1; shdRectN.y0 = 1 - o.y1 / H * 2; shdRectN.y1 = 1 - o.y0 / H * 2;
  return shdRectN;
}
function shmDockSightPlace(m) {
  const p = shmDockSightAt();
  if (!mk.sight || Math.abs(mk.sight.cx - p.cx) > 0.5 || Math.abs(mk.sight.cy - p.cy) > 0.5 || Math.abs(mk.sight.R - p.R) > 0.5) mk.sight = p;
  mkSightShow(true, mk.sight, "dock");
}
// the harness's staging door: this flight's dock put at step n (1-based) -- never called by the game
function shmDockStage(n) { return shmKitStage("dock", n, SHD_STEPS); }
// (v241) the kit acts' one way into the kit's staging (the dock's and the telescope's doors): this flight's act `key` put at
// step n -- reached only through those two doors, which the game never calls
function shmKitStage(key, n, steps) {
  const m = sh.m;
  if (!m || m.key !== key || m.step === "home") return false;
  mkStageTo(m, m.k, n);
  m.step = steps[m.k.i]; flags.shmStep = m.step;
  return true;
}
// THE HOUSE, at any step: the kit gone that frame; his ship's pose eased out; the arm home; what the arm held left where
// it is on the station's side (or riding home in the bay); the station left behind (taken away once out of his picture)
function shmDockSkip(m) {
  mkHide();
  m.frameP = sh.P.clone();
  shmDockPoseOut(m, SHD.offOut);
  if (m.held && !m.berthed) { m.modLeft = shmShipW(shmHeldAt(m.tip, shdA), new THREE.Vector3()); m.held = false; }
  if (!m.stowed || m.armFrom) shmArmTo(m, shmStow, SHMA.skipStowT);
  m.bagHeld = -1;
  m.step = "home"; m.skipT0 = m.t;
  m.dragHeld = false;
}
// his drag is the act's from step 1 to its end (the parent's default: it never turns the ship meanwhile); a finger still
// down then stays the act's until it lifts
function shmDockDragMine(m) { return (!m.skipped && !m.given) || m.dragHeld; }
// (A1) the chase's weight toward the act's framing: held where it is while a finger is down
function shmDockCamW(m) { return !m.skipped && m.step !== "home" && !m.fin ? (state.touching ? shm.camW : 1) : 0; }
function shmDockAft(m) { return !m.skipped && m.step !== "home" && !m.fin; }
function shmDockHouseCalm(m) { return !m.given && m.step !== "home"; }
// (A1) while the act's camera is on and a finger is down, the chase camera holds (shuttle.js asks)
function shmDockCamHeld(m) { return !m.skipped && m.step !== "home" && !m.fin && !!state.touching; }

// ---- THE CAMERAS (A1): a step's framing measured ONCE as it begins (and again on a turn of the screen or the view),
// over everything the step will move; eased there only while no finger is down. Kept as offsets from him in the act's
// frame (his look is held through the act, so the frame does not turn)
const shdCamPts = []; for (let i = 0; i < 400; i++) shdCamPts.push(new THREE.Vector3());
let shdCamN = 0;
// his ship's shape (raw, its own frame) as a few points: nose, tail, wingtips, fin, the bay's doors, the collar's ring
const SHD_SHIP = [[0, 1, -19], [0, 2, 18], [-12, 0, 12], [12, 0, 12], [0, 12, 17], [-4, 6, -5], [4, 6, -5], [0, -1.5, 0], [0, 9.4, -5]];
function shmDockCamAdd(m, rawAct) { if (shdCamN < shdCamPts.length) shmActW(rawAct, shdCamPts[shdCamN++], m); }
function shmDockCamBall(m, c, r) { for (const [x, y, z] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) shmDockCamAdd(m, shdE.set(x, y, z).multiplyScalar(r).add(c)); }
// his ship at an offset (lat, oy, fore) turned `q` about the pivot (null: none)
const shdCamO = new THREE.Vector3(), shdCamQ = new THREE.Quaternion();
function shmDockCamShip(m, o, q, onlyMid) {
  const save = [m.lat, m.oy, m.fore, m.dq];
  m.lat = o.x; m.oy = o.y; m.fore = o.z; m.dq = q;
  for (const p of onlyMid ? [[0, 2, 0]] : SHD_SHIP) shmDockCamAdd(m, shmShipAct(m, shdA.fromArray(p), shdB));
  m.lat = save[0]; m.oy = save[1]; m.fore = save[2]; m.dq = save[3];
}
function shmDockCamStation(m, whole) {
  const S = SHDS, M = SHDM, k = SHDK, P = shdPort0;
  if (whole) {
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const y = shdCoreY + sy * M.armY * k; shmDockCamAdd(m, shdA.set(sx * M.armLen * k / 2, y, 0).add(P)); }
    shmDockCamAdd(m, shdA.set(0, shdCoreY + M.coreLen * k / 2, 0).add(P));
  }
  shmDockCamBall(m, shdC.set(0, 0, 0).add(P), S.portR + S.portTube);
  shmDockCamBall(m, shdC.set(0, shdNodeY, 0).add(P), S.node * 0.75);
}
function shmDockCamPts(m, key, short) {
  shdCamN = 0;
  const C = SHD.cam;
  const at = (o) => shdCamO.copy(o);
  if (key === "approach") {
    shmDockCamShip(m, at(shdA.set(0, 0, 0)), null);
    // (the station's way in from `cam.appFrom` on: from further it is a speck coming in from beyond the picture -- framed
    // from its very start, 620 m out, the fit ran the camera kilometres off on the landscape phone)
    const u0 = SHD.cam.appFrom;
    for (let i = 0; i <= 8; i++) shmDockCamAdd(m, shmDockApproach(u0 + (1 - u0) * i / 8, shdC));
    shmDockCamStation(m, true);
  } else if (key === "lock") {
    shmDockCamShip(m, at(shdA.set(0, 0, 0)), null); shmDockCamStation(m, true);
  } else if (key === "park") {
    shmDockCamShip(m, at(shdA.set(0, 0, 0)), null); shmDockCamShip(m, shdBoxO.clone(), null); shmDockCamStation(m, false);
    const B = SHD.park.boxSize, c = shdOffAct(shdBoxO, new THREE.Vector3()).add(shdPiv);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) shmDockCamAdd(m, shdA.set(sx * B[0] / 2, sy * B[1] / 2, sz * B[2] / 2).add(c));
  } else if (key === "flip" && short) {
    // (v240 round 2) on a short picture: each patch at the roll it is met at, its own size round it, and his ship's middle
    const F = SHD.flip;
    for (let i = 0; i < 3; i++) { const q = new THREE.Quaternion().setFromAxisAngle(shdZ, F.stops[i] * DEG), save = [m.lat, m.oy, m.fore, m.dq];
      m.lat = shdBoxO.x; m.oy = shdBoxO.y; m.fore = shdBoxO.z; m.dq = q;
      shmDockCamBall(m, shmShipAct(m, shdA.fromArray(F.patches[i]), shdB).clone(), F.patchW[0] * 0.6);
      shmDockCamAdd(m, shmShipAct(m, shdA.set(0, 2, 0), shdB));
      m.lat = save[0]; m.oy = save[1]; m.fore = save[2]; m.dq = save[3]; }
  } else if (key === "flip") {
    for (const a of [0, ...SHD.flip.stops, 300]) shmDockCamShip(m, shdBoxO.clone(), new THREE.Quaternion().setFromAxisAngle(shdZ, a * DEG));
  } else if (key === "arc") {
    for (let i = 0; i <= 6; i++) shmDockCamShip(m, shmDockArc(m, i / 6, new THREE.Vector3()), null);
    shmDockCamStation(m, false);
  } else if (key === "hooks") {
    // (v240: he holds anywhere and watches the hooks close round the port: the port and his ship's middle, close -- with
    // his whole ship in it a hook came out under the plan's floor on the portrait phone)
    shmDockCamShip(m, shdDockO.clone(), null, true); shmDockCamStation(m, false);
  } else if (key === "cross") {
    shmDockCamShip(m, shmDockArcEnd(m, new THREE.Vector3()), null); shmDockCamShip(m, shdDockO.clone(), null);
    shmDockCamStation(m, false);
  } else if (key === "bags") {
    // (the bags and their rack only: with the hatch, the bell and the node in it, the three bags came out a third of
    // the picture on the phones, too close together to tell apart)
    // (v240 r2: each ball its own shape's half-size -- the rings are a touch radius inside the rect already)
    const Q = SHD.bags;
    for (let i = 0; i < 3; i++) { shmDockCamBall(m, shmStAct(m, shmDockBagHome(m, i, shdD), shdC), Q.size * Q.bagK * 0.55); shmDockCamBall(m, shmStAct(m, shmDockSlot(i, shdD), shdC), Q.size * Q.slotK * 0.55); }
  } else if (key === "hatch" && short) {
    // (v240 round 2) on a short picture: the hatch and the whole of its wheel's track, no more
    shmDockCamBall(m, shmStAct(m, shdHatchL, shdC), SHD.hatch.wheelR * SHD.hatch.trackK * 1.15);
  } else if (key === "hatch" || key === "bell") {
    const S = SHDS;
    shmDockCamBall(m, shmStAct(m, shdHatchL, shdC), SHD.hatch.r * 1.4);
    shmDockCamBall(m, shmStAct(m, shdBellL, shdC), SHD.bell.r * 2);
    shmDockCamBall(m, shmStAct(m, shdA.set(0, shdNodeY, 0), shdC), S.node * 0.7);
  } else if (key === "module") {
    // the module's whole carry: the bay, the berth; the arm's elbow on the way (its shoulder, the top of its reach)
    // (v240: the module's own size round the bay and the berth, no more -- and not the arm's shoulder, which the module
    // never passes: with them it came out under the plan's floor on the portrait phone)
    shmDockCamBall(m, shmShipAct(m, shdA.copy(shdModBay), shdB), SHD.module.h * 0.6);
    shmDockCamBall(m, shmShipAct(m, shmDockBerthTip(m, shdA).addScaledVector(shmUp, -SHD.module.grip), shdB), SHD.module.h * 0.6);
    // (v240 r3, the critic: the berth's whole ring in the picture -- framed on the module's hold alone its top ran under the
    // strip on the iPad; not on a short picture, where the ring is in it already and the module came out under its floor)
    if (!short) shmDockCamBall(m, shmStAct(m, shdA.copy(shdBerthL), shdC), SHD.module.r * SHD.module.berthR + SHD.module.berthTube);
    if (m.modStart) for (const u of [0.25, 0.5, 0.75]) shmDockCamBall(m, shmShipAct(m, shmDockModRoute(m, u, shdA), shdB), SHD.module.h * 0.5);   // (the route between)
    // (v240: no ball for the whole node -- the berth's holds its face; with it the module came out under the plan's floor
    // on the portrait phone)
  } else if (key === "lit") {
    // (the whole station and every window)
    shmDockCamStation(m, true);
    const B = shm.built.dock; for (const w of B.wins) shmDockCamAdd(m, shmStAct(m, w, shdC));
  } else if (key === "undock") {
    for (let i = 0; i < 8; i++) { shmDockLoopPose(m, i / 8 * Math.PI * 2, shdCamO, shdCamQ); shmDockCamShip(m, shdD.set(shdCamO.x, shdCamO.y, -shdCamO.z), shdCamQ.clone()); }
    shmDockCamStation(m, true);
  }
  return shdCamPts.slice(0, shdCamN);
}
// the act's fit: the camera looking along `fwd` at the least distance that puts every point inside `fill` of the rect,
// its look shifted so they sit in the rect's middle; no point ever nearer than `near` in depth. (The kit's mkFit and
// mkFitFill scale the distance by the spread each pass: with points spread hundreds of metres in depth -- the station
// coming in, his ship here -- a near point passed behind the camera and the distance ran off to kilometres. Here the
// distance is found by halving, the spread at each distance measured, never multiplied)
const shdFR = new THREE.Vector3(), shdFU = new THREE.Vector3(), shdFD = new THREE.Vector3(), shdFB = { x0: 0, x1: 0, y0: 0, y1: 0 };
function shmDockFitBox(fwd, pts, look, D, tv, th) {
  const B = shdFB; B.x0 = B.y0 = 1e9; B.x1 = B.y1 = -1e9;
  for (const p of pts) {
    shdFD.subVectors(p, look); const z = D + shdFD.dot(fwd), x = shdFD.dot(shdFR) / (z * th), y = shdFD.dot(shdFU) / (z * tv);
    B.x0 = Math.min(B.x0, x); B.x1 = Math.max(B.x1, x); B.y0 = Math.min(B.y0, y); B.y1 = Math.max(B.y1, y);
  }
  return B;
}
function shmDockFit(fwd, up0, pts, rect, pos, look, passes, fill, near) {
  const tv = Math.tan(camera.fov * DEG / 2), th = tv * camera.aspect;
  shdFR.crossVectors(fwd, up0).normalize(); shdFU.crossVectors(shdFR, fwd).normalize();
  const cx = (rect.x0 + rect.x1) / 2, cy = (rect.y0 + rect.y1) / 2, hx = (rect.x1 - rect.x0) / 2 * fill, hy = (rect.y1 - rect.y0) / 2 * fill;
  look.set(0, 0, 0); for (const p of pts) look.add(p); look.multiplyScalar(1 / pts.length);
  let rad = 1; for (const p of pts) rad = Math.max(rad, p.distanceTo(look));
  let D = rad;
  const fits = (D) => { const B = shmDockFitBox(fwd, pts, look, D, tv, th); return Math.max((B.x1 - B.x0) / 2 / hx, (B.y1 - B.y0) / 2 / hy) <= 1; };
  for (let it = 0; it < Math.max(2, passes); it++) {
    let lo = near; for (const p of pts) lo = Math.max(lo, near - shdFD.subVectors(p, look).dot(fwd));
    let hi = Math.max(lo * 2, rad * 80);
    if (fits(lo)) D = lo;
    else { for (let k = 0; k < 40; k++) { const mid = (lo + hi) / 2; if (fits(mid)) hi = mid; else lo = mid; } D = hi; }
    // the points' middle on to the rect's middle (at its depth)
    const B = shmDockFitBox(fwd, pts, look, D, tv, th);
    look.addScaledVector(shdFR, ((B.x0 + B.x1) / 2 - cx) * D * th).addScaledVector(shdFU, ((B.y0 + B.y1) / 2 - cy) * D * tv);
  }
  pos.copy(look).addScaledVector(fwd, -D);
}
const shdFwd = new THREE.Vector3(), shdUp = new THREE.Vector3(), shdPos = new THREE.Vector3(), shdLook = new THREE.Vector3(), shdCamL0 = new THREE.Vector3();
function shmDockCamFrame(m, dt) {
  const chase = !!state.viewChase;
  if (m.step === "home" || m.fin) { m.cSnap = true; return; }
  // (and again when the picture he can see changes -- the strip coming up on the act's first frame)
  // (A10: the bell rung, the framing stands back to the whole station, every window in the picture as it lights -- his
  // finger is off after the tap, so it eases there; the next step frames afresh)
  const rp = shmRectPx(true), step = SHD_STEPS[m.k.i], key = step === "bell" && m.rung ? "lit" : step, ckey = key + "/" + (chase ? 1 : 0) + "/" + innerWidth + "x" + innerHeight + "/" + Math.round(rp.x0) + "," + Math.round(rp.y0) + "," + Math.round(rp.x1) + "," + Math.round(rp.y1);
  if (ckey !== m.camKey) {
    // (A1) measured once, as the step begins: every place the step will move to
    m.camKey = ckey;
    // (v240 r2) and in the act's first moments (the strip coming up) framed at once, not eased
    if (shmCamCut()) m.cSnap = true;
    // (the bags laid again along the screen's long side, until he has touched one)
    if (key === "bags" && !m.bagMoved && m.bagTall !== innerHeight > innerWidth) { m.bagTall = innerHeight > innerWidth; for (let i = 0; i < 3; i++) if (!m.bagIn[i] && !m.bagSnap[i]) shmDockBagHome(m, i, m.bagP[i]); }
    const short = rp.y1 - rp.y0 < SHD.cam.shortPic, narrow = rp.x1 - rp.x0 < SHD.cam.narrowPic, q = m.camQ, V = ((short && SHD.cam.shortViews[step]) || (narrow && SHD.cam.narrowViews[step]) || SHD.cam.views[step])[chase ? 0 : 1];
    shdUp.set(0, 1, 0).applyQuaternion(q);
    const e = V[0] * DEG, az = V[1] * DEG;
    shdFwd.set(-Math.sin(az) * Math.cos(e), -Math.sin(e), -Math.cos(az) * Math.cos(e)).applyQuaternion(q);
    const pts = shmDockCamPts(m, key, short);
    const rect = shmDockRect(key);
    shmDockFit(shdFwd, shdUp, pts, rect, shdPos, shdLook, SHD.cam.passes, SHD.cam.fill, SHD.cam.near * shScale());
    // (kept in the act's frame, as offsets from his origin: the station's frame does not move with sh.P once frozen)
    const o = m.frameP || sh.P;
    m.tP.copy(shdPos).sub(o); m.tL.copy(shdLook).sub(o);
    // (v244, the reach) corrected until every target with its touch radius, its track and where it goes sit in the safe rect
    mkReachFit(m, m.k, o, m.tP, m.tL, shdUp);
    if (!m.cP) { m.cP = m.tP.clone(); m.cL = m.tL.clone(); m.cSnap = false; }
  }
  if (m.cSnap) { m.cP.copy(m.tP); m.cL.copy(m.tL); m.cSnap = false; }
  // (A1) never under his finger: eased only while no finger is down
  else if (!state.touching) { const k = 1 - Math.exp(-dt / (SHM.cam.ease * (m.camOff > SHD.cam.settle ? 1 : MK.reach.tail))); m.cP.lerp(m.tP, k); m.cL.lerp(m.tL, k); }   // (v244: its last half metre quicker)
  m.camOff = Math.max(m.cP.distanceTo(m.tP), m.cL.distanceTo(m.tL)) / shScale();
  shmReachRefit(m, SHD.cam.settle);
}
function shmDockChase(m, nose, out, what) { if (!m.cP) return out.set(0, 0, 0); return out.copy(what === "off" ? m.cP : m.cL); }
function shmDockSeat(m, dt) {
  if (!m.cP) shmDockCamFrame(m, dt);
  camera.position.copy(sh.P).add(m.cP);
  camera.up.set(0, 1, 0).applyQuaternion(m.camQ);
  camera.lookAt(shdCamL0.copy(sh.P).add(m.cL));
}

// ---- built once, on the dock's own stream: the station (hull, node, hatch, bell, rack, berth), its lights, the
// hooks, the dish's sweep, the lock ring, the park box, the bags and their shapes, the module, the sparks, the flash --
// merged per material; the collar and the belly's patches with every model of him ---------------------------------
function shmDockMerge(parts) {
  let n = 0;
  const gs = parts.map(([g, col]) => { const ng = g.index ? g.toNonIndexed() : g; n += ng.attributes.position.count; return [ng, col]; });
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), colr = new Float32Array(n * 3), ranges = [];
  let o = 0; const c = new THREE.Color();
  for (const [g, col] of gs) {
    const p = g.attributes.position, nn = g.attributes.normal; c.setHex(col);
    ranges.push([o, p.count]);
    for (let i = 0; i < p.count; i++) {
      pos[(o + i) * 3] = p.getX(i); pos[(o + i) * 3 + 1] = p.getY(i); pos[(o + i) * 3 + 2] = p.getZ(i);
      nor[(o + i) * 3] = nn.getX(i); nor[(o + i) * 3 + 1] = nn.getY(i); nor[(o + i) * 3 + 2] = nn.getZ(i);
      colr[(o + i) * 3] = c.r; colr[(o + i) * 3 + 1] = c.g; colr[(o + i) * 3 + 2] = c.b;
    }
    o += p.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.BufferAttribute(pos, 3)); out.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); out.setAttribute("color", new THREE.BufferAttribute(colr, 3));
  out.userData.ranges = ranges;
  return out;
}
function shmDockSetCol(geo, rg, c) { const ca = geo.attributes.color; for (let i = rg[0]; i < rg[0] + rg[1]; i++) ca.setXYZ(i, c.r, c.g, c.b); ca.needsUpdate = true; }
const shdPlace = (g, x, y, z, rx, ry, rz) => { if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); if (rz) g.rotateZ(rz); g.translate(x, y, z); return g; };
let shdBox = null;
function shmDockStationBox() { return shdBox; }
function shmDockEnsure() {
  return shmDockSeeded(() => {
    const S = SHDS, k = SHDK, K = S.colors, M = SHDM, B = {}, place = shdPlace;
    const coreY = shdCoreY, nodeY = shdNodeY;
    // the hull: the tunnel, the node, the core, two arms, four panels; the lights (unlit): windows round the core and along
    // the arms (both faces), the port's ring, the four lamps on the arms' tips, the berth's ring, the light inside the
    // hatch, and the twelve hooks round the port. Each part has an id; a colour is set by id on every mesh that holds it.
    // (v240 r3, the parent's "fade the panel") drawn as TWO meshes (the hull, the lights) except while the station's core,
    // arms and panels and their windows and lamps fade over the berth in step 10 (shmDockWingFade): then as the hull and
    // the lights without them, and the faded parts one mesh on their own material -- one call more, in step 10 only
    const low = [], wing = [], up = [], lit = [], wins = [];
    low.push(["tunnel", place(new THREE.CylinderGeometry(S.tunnelR, S.tunnelR, S.tunnel - S.portTube, 14), 0, S.portTube + (S.tunnel - S.portTube) / 2, 0), K.hull]);
    low.push(["node", place(new THREE.BoxGeometry(S.node, S.node, S.node), 0, nodeY, 0), K.node]);
    // the rack behind the hatch (a dark plate inside the doorway)
    low.push(["rack", place(new THREE.BoxGeometry(0.2, SHD.hatch.r * 1.9, SHD.hatch.r * 1.9), shdHatchL.x - 0.45, nodeY, 0), K.rack]);
    wing.push(["core", place(new THREE.CylinderGeometry(M.coreR * k, M.coreR * k, M.coreLen * k, 14), 0, coreY, 0), K.hull]);
    B.panelIds = [];
    for (const sy of [-M.armY, M.armY]) {
      wing.push(["arm" + sy, place(new THREE.BoxGeometry(M.armLen * k, M.armH * k, M.armD * k), 0, coreY + sy * k, 0), K.arm]);
      for (const sx of [-M.panelX, M.panelX]) { const id = "panel" + B.panelIds.length; B.panelIds.push(id); wing.push([id, place(new THREE.BoxGeometry(M.panelW * k, M.panelH * k, M.panelD * k), sx * k, coreY + sy * k, 0), K.panel]); }
    }
    for (let r = 0; r < S.rings; r++) for (let i = 0; i < M.winPer; i++) {
      const a = i / M.winPer * Math.PI * 2 + Math.PI / M.winPer, y = S.tunnel + S.node + (M.winUp + r * (M.winSpan / Math.max(1, S.rings - 1))) * k;
      up.push(["win" + wins.length, place(new THREE.BoxGeometry(M.win[0] * k, M.win[1] * k, M.win[2] * k), Math.sin(a) * M.winR * k, y, Math.cos(a) * M.winR * k, 0, a), K.dark]);
      wins.push(new THREE.Vector3(Math.sin(a) * M.winR * k, y, Math.cos(a) * M.winR * k));
    }
    for (const sy of [-M.armY, M.armY]) for (const sx of [-1, 1]) for (let i = 0; i < S.arm; i++) for (const sz of [-1, 1]) {
      const x = sx * (M.armWin0 + i * M.armWinStep) * k, y = coreY + sy * k, z = sz * M.armWinZ * k;
      up.push(["win" + wins.length, place(new THREE.BoxGeometry(M.armWin[0] * k, M.armWin[1] * k, M.armWin[2] * k), x, y, z), K.dark]);
      wins.push(new THREE.Vector3(x, y, z));
    }
    const nWin = wins.length;
    lit.push(["port", place(new THREE.TorusGeometry(S.portR, S.portTube, 8, 28), 0, 0, 0, Math.PI / 2), K.port]);
    B.nTips = 0;
    for (const sy of [-M.armY, M.armY]) for (const sx of [-1, 1]) up.push(["tip" + B.nTips++, place(new THREE.OctahedronGeometry(M.tipR), sx * M.armLen * k / 2, coreY + sy * k, 0), K.tipOff]);
    lit.push(["berth", place(new THREE.TorusGeometry(SHD.module.r * SHD.module.berthR, SHD.module.berthTube, 6, 28), shdBerthL.x - 0.05, nodeY, 0, 0, Math.PI / 2), K.berth]);
    lit.push(["inside", place(new THREE.CircleGeometry(SHD.hatch.r * 0.92, 24), shdHatchL.x + 0.06, nodeY, 0, 0, Math.PI / 2), K.inside]);
    const HK = SHD.hooks;
    for (let i = 0; i < HK.n; i++) { const a = i / HK.n * Math.PI * 2; lit.push(["hook" + i, place(new THREE.BoxGeometry(HK.size[0], HK.size[1], HK.size[2]), Math.cos(a) * HK.r, -S.portTube, Math.sin(a) * HK.r, 0, -a), K.dark]); }
    B.colSets = [];
    const mesh = (parts, mat, name) => { const g = shmDockMerge(parts.map(p => [p[1], p[2]])), map = {}; parts.forEach((p, n) => { map[p[0]] = g.userData.ranges[n]; }); g.userData.idRange = map; B.colSets.push([g, map]); const o = new THREE.Mesh(g, mat); o.name = name; return o; };
    B.hullMat = new THREE.MeshPhongMaterial({ vertexColors: true, flatShading: true, shininess: M.shine, specular: M.spec, emissive: S.glow });
    const litMat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
    B.hull = mesh(low.concat(wing), B.hullMat, "shmDockHull");
    B.lights = mesh(up.concat(lit), litMat, "shmDockLights");
    B.hullLow = mesh(low, B.hullMat, "shmDockHullLow"); B.lightsLow = mesh(lit, litMat, "shmDockLightsLow");
    // (its own material, shared with nothing: the fade touches nothing else)
    B.fadeMat = B.hullMat.clone(); B.fadeMat.transparent = true; B.fadeMat.depthWrite = false;
    B.fade = mesh(wing.concat(up), B.fadeMat, "shmDockFade");
    B.hullLow.visible = B.lightsLow.visible = B.fade.visible = false; B.wingOp = 1;
    const hg = B.hull.geometry, lg = B.lights.geometry;
    B.winOrder = wins.map((w, i) => [i, w.y + Math.abs(w.x) * M.order]).sort((a, b) => a[1] - b[1]).map(([i]) => i);
    B.winJ = new Int16Array(nWin); B.winOrder.forEach((i, j) => { B.winJ[i] = j; });
    B.wins = wins; B.nWin = nWin; B.lightKey = "";
    // the hatch (a door hinged on its forward edge, the red wheel on it) and the bell beside it (a brass cup on a bracket)
    const H = SHD.hatch;
    B.hatch = new THREE.Group(); B.hatch.name = "shmDockHatch"; B.hatch.position.set(shdHatchL.x + 0.12, nodeY, -H.r);
    const door = new THREE.Mesh(place(new THREE.CylinderGeometry(H.r, H.r, 0.22, 24), 0, 0, H.r, 0, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color: K.hatch, emissive: 0x2a2e34 }));
    door.name = "shmDockDoor"; B.hatch.add(door);
    B.wheel = new THREE.Group(); B.wheel.name = "shmDockWheel"; B.wheel.position.set(0.22, 0, H.r);
    const wg = shmDockMerge([
      [place(new THREE.TorusGeometry(H.wheelR, 0.13, 6, 24), 0, 0, 0, 0, Math.PI / 2), K.wheel],
      [place(new THREE.BoxGeometry(0.16, H.wheelR * 2, 0.16), 0, 0, 0), K.wheel],
      [place(new THREE.BoxGeometry(0.16, 0.16, H.wheelR * 2), 0, 0, 0), K.wheel],
      [place(new THREE.CylinderGeometry(0.26, 0.26, 0.2, 10), 0, 0, 0, 0, 0, Math.PI / 2), K.wheel],
    ]);
    B.wheel.add(new THREE.Mesh(wg, new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x401010 })));
    B.hatch.add(B.wheel);
    const BL = SHD.bell;
    B.bell = new THREE.Group(); B.bell.name = "shmDockBell"; B.bell.position.copy(shdBellL).add(shdA.set(0, BL.r * 0.9, 0));
    const bg = shmDockMerge([
      [place(new THREE.CylinderGeometry(BL.r * 0.45, BL.r, BL.r * 1.5, 14, 1, true), 0, -BL.r * 0.9, 0), K.bell],
      [place(new THREE.TorusGeometry(BL.r, BL.r * 0.12, 6, 16), 0, -BL.r * 1.65, 0, Math.PI / 2), K.bell],
      [place(new THREE.SphereGeometry(BL.r * 0.2, 8, 6), 0, -BL.r * 1.75, 0), K.bell],
      [place(new THREE.BoxGeometry(BL.r * 1.1, 0.12, 0.12), -BL.r * 0.5, 0, 0), K.rack],
    ]);
    B.bellMat = new THREE.MeshPhongMaterial({ vertexColors: true, side: THREE.DoubleSide, shininess: 80, specular: 0x806020, emissive: 0x3a2a08 });
    B.bell.add(new THREE.Mesh(bg, B.bellMat));
    // the bags (an orange box, a blue ball, a green pyramid) and their filled shapes on the rack (A5: in each bag's colour;
    // the ball's a filled disc)
    const Q = SHD.bags, z = Q.size;
    // (v240: the bags `bagK` of the shapes' size -- on the portrait phone at the shapes' size they came out under the plan's
    // floor; the shapes on the rack, a metre apart, stay as they are)
    const zb = z * Q.bagK;
    const bagGeo = [new THREE.BoxGeometry(zb, zb, zb), new THREE.SphereGeometry(zb * 0.58, 14, 10), place(new THREE.ConeGeometry(zb * 0.62, zb * 1.05, 4), 0, 0, 0, 0, Math.PI / 4)];
    // (v252, the parent: "the shape doesn't match the thing") each shape on the rack IS its bag's outline, seen along the
    // rack's face (+x) as the bag sits in front of it: same shape, same size, same turn (v240-v251: a square, a disc and a
    // triangle `slotK` of `size` across, a third bigger than the bags, the triangle not the pyramid's)
    const slotGeo = bagGeo.map(g => mkSeatFlat(g, 0));
    B.bags = []; B.slots = []; B.slotMats = [];
    for (let i = 0; i < 3; i++) {
      const b = new THREE.Mesh(bagGeo[i], new THREE.MeshLambertMaterial({ color: Q.colors[i], emissive: new THREE.Color(Q.colors[i]).multiplyScalar(0.25) }));
      b.name = "shmDockBag" + i; B.bags.push(b);
      const mt = new THREE.MeshBasicMaterial({ color: Q.colors[i], fog: false, side: THREE.DoubleSide });
      const sl = new THREE.Mesh(slotGeo[i], mt); sl.name = "shmDockSlot" + i; sl.position.copy(shmDockSlot(i, shdA)); B.slots.push(sl); B.slotMats.push(mt);
    }
    B.station = new THREE.Group(); B.station.name = "shmDockStation";
    for (const o of [B.hull, B.lights, B.hullLow, B.lightsLow, B.fade, B.hatch, B.bell, ...B.slots]) B.station.add(o);
    B.station.visible = false; scene.add(B.station);
    for (const b of B.bags) { b.visible = false; scene.add(b); }
    hg.computeBoundingBox(); lg.computeBoundingBox();
    shdBox = hg.boundingBox.clone().union(lg.boundingBox);
    B.col = { dark: new THREE.Color(K.dark), lit: new THREE.Color(K.lit), port: new THREE.Color(K.port), tipOff: new THREE.Color(K.tipOff), tipOn: new THREE.Color(K.tipOn), tipLit: new THREE.Color(K.tipLit),
              panel: new THREE.Color(K.panel), gold: new THREE.Color(K.gold), berth: new THREE.Color(K.berth), inside: new THREE.Color(K.inside), lock: new THREE.Color(K.lock), tmp: new THREE.Color() };
    // the module (a white drum, a blue band), lying across his bay until the arm takes it
    const MD = SHD.module;
    B.module = new THREE.Mesh(shmDockMerge([
      [place(new THREE.CylinderGeometry(MD.r, MD.r, MD.h, 16), 0, 0, 0, 0, 0, Math.PI / 2), K.module],
      [place(new THREE.CylinderGeometry(MD.r * 1.03, MD.r * 1.03, MD.h * 0.22, 16), 0, 0, 0, 0, 0, Math.PI / 2), K.moduleBand],
      [place(new THREE.CylinderGeometry(MD.r * 0.55, MD.r * 0.55, 0.3, 12), -MD.h / 2 - 0.1, 0, 0, 0, 0, Math.PI / 2), K.berth],
    ]), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x202428 }));
    B.module.name = "shmDockModule"; B.module.visible = false; scene.add(B.module);
    // the dish on his nose and its sweep (a cone of light, additive), the lock ring round the station, the park box
    B.dish = new THREE.Mesh(place(new THREE.SphereGeometry(SHD.lock.dishR, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2.4), 0, 0, 0, -Math.PI / 2), new THREE.MeshLambertMaterial({ color: K.hull, emissive: 0x30343a, side: THREE.DoubleSide }));
    B.dish.name = "shmDockDish"; B.dish.visible = false; scene.add(B.dish);
    B.sweep = new THREE.Mesh(place(new THREE.ConeGeometry(1, 1, 24, 1, true), 0, -0.5, 0, Math.PI), new THREE.MeshBasicMaterial({ color: K.sweep, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    B.sweep.name = "shmDockSweep"; B.sweep.visible = false; B.sweep.renderOrder = 3; scene.add(B.sweep);
    const top = (mt) => { mt.depthTest = false; mt.depthWrite = false; mt.fog = false; mt.transparent = true; return mt; };
    B.lockEdge = new THREE.Mesh(new THREE.TorusGeometry(1, 0.075, 6, 48), top(new THREE.MeshBasicMaterial({ color: TUNE.palette.ink, opacity: 0.7 })));
    B.lockRing = new THREE.Mesh(new THREE.TorusGeometry(1, 0.045, 6, 48), top(new THREE.MeshBasicMaterial({ color: K.lock })));
    B.lockEdge.renderOrder = 5; B.lockRing.renderOrder = 6; B.lockEdge.visible = B.lockRing.visible = false; scene.add(B.lockEdge); scene.add(B.lockRing);
    const BS = SHD.park.boxSize;
    const barsOf = (bw) => { const bars = [];
      for (const a of [-1, 1]) for (const b of [-1, 1]) {
        bars.push([place(new THREE.BoxGeometry(BS[0], bw, bw), 0, a * BS[1] / 2, b * BS[2] / 2), K.box]);
        bars.push([place(new THREE.BoxGeometry(bw, BS[1], bw), a * BS[0] / 2, 0, b * BS[2] / 2), K.box]);
        bars.push([place(new THREE.BoxGeometry(bw, bw, BS[2]), a * BS[0] / 2, b * BS[1] / 2, 0), K.box]);
      }
      const g = shmDockMerge(bars); g.deleteAttribute("color"); return g; };
    B.boxMat = new THREE.MeshBasicMaterial({ color: K.box, fog: false });
    // (v240 r2, the critic: the payoff thin against green land) its bars thick once he is in it, and the box filled with
    // a glow of its colour
    B.boxGeo = barsOf(SHD.park.barW); B.boxGeoIn = barsOf(SHD.park.barWIn);
    B.box = new THREE.Mesh(B.boxGeo, B.boxMat); B.box.name = "shmDockBox"; B.box.visible = false; scene.add(B.box);
    B.boxFill = new THREE.Mesh(new THREE.BoxGeometry(BS[0], BS[1], BS[2]), new THREE.MeshBasicMaterial({ color: K.boxIn, transparent: true, opacity: SHD.park.fillOp, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide }));
    B.boxFill.name = "shmDockBoxFill"; B.boxFill.visible = false; B.boxFill.renderOrder = 3; scene.add(B.boxFill);
    // the joint's sparks (additive points, one call) and the souvenir's flash (a glow)
    const P = SHD.sparks, sg = new THREE.BufferGeometry();
    sg.setAttribute("position", new THREE.BufferAttribute(new Float32Array(P.n * 3), 3)); sg.attributes.position.setUsage(THREE.DynamicDrawUsage);
    B.sparks = new THREE.Points(sg, new THREE.PointsMaterial({ map: glowTex, color: P.color, size: P.size, sizeAttenuation: true, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    B.sparks.frustumCulled = false; B.sparks.visible = false; B.sparks.renderOrder = 4; scene.add(B.sparks);
    B.sparkV = []; for (let i = 0; i < P.n; i++) B.sparkV.push(new THREE.Vector3());
    B.sparkAt = new THREE.Vector3();
    B.aimMark = glowSprite(TUNE.palette.cyan, 1, 0); B.aimMark.name = "shmDockAim"; B.aimMark.visible = false; B.aimMark.renderOrder = 4; scene.add(B.aimMark);   // (v240 r3: what he aims at in step 1)
    B.flash = glowSprite(0xffffff, 1, 0); B.flash.name = "shmDockFlash"; B.flash.visible = false; B.flash.renderOrder = 7; scene.add(B.flash);
    B.spill = glowSprite(K.inside, 1, 0); B.spill.name = "shmDockSpill"; B.spill.visible = false; scene.add(B.spill);
    // the collar's and the patches' shapes and paints (meshes of them with every model of him)
    B.tubeGeo = new THREE.CylinderGeometry(SHDC.r, SHDC.r * SHDC.flare, 1, 14); B.tubeGeo.translate(0, 0.5, 0);
    B.ringGeo = new THREE.TorusGeometry(SHDC.ringR, SHDC.ringTube, 8, 32); B.ringGeo.rotateX(Math.PI / 2);
    B.tubeMat = new THREE.MeshLambertMaterial({ color: K.collar, emissive: SHDC.tubeGlow });
    B.ringMat = new THREE.MeshLambertMaterial({ color: K.ring, emissive: SHDC.ringGlow });
    B.patchGeo = new THREE.BoxGeometry(SHD.flip.patchW[0], 0.08, SHD.flip.patchW[1]);
    return B;
  });
}
function shmDockModel(root, s) {
  const B = shm.built.dock;
  shmDockSeeded(() => {
    const c = new THREE.Group(); c.name = "shmCollar"; c.scale.setScalar(s); c.visible = false;
    const tube = new THREE.Mesh(B.tubeGeo, B.tubeMat), ring = new THREE.Mesh(B.ringGeo, B.ringMat);
    tube.name = "collarTube"; ring.name = "collarRing"; tube.castShadow = ring.castShadow = false;
    tube.position.copy(shdFoot); c.add(tube); c.add(ring);
    // (step 4) the three tile patches on his belly: dark until photographed, then filled white; a flash on each
    const patches = [], flashes = [];
    for (let i = 0; i < 3; i++) {
      const p = new THREE.Mesh(B.patchGeo, new THREE.MeshBasicMaterial({ color: SHDS.colors.dark, fog: false })); p.name = "shmDockPatch" + i;
      p.position.fromArray(SHD.flip.patches[i]); p.visible = false; c.add(p); patches.push(p);
      const f = glowSprite(0xffffff, 1, 0); f.name = "shmDockPatchFlash" + i; f.position.copy(p.position); f.visible = false; c.add(f); flashes.push(f);
    }
    c.userData.parts = { tube, ring, patches, flashes };
    root.add(c); root.userData.collar = c;
  });
}
// every frame, in pieces too: the collar, the patches, the station and its parts, the module, the bags, the sweep,
// the lock ring, the box, the sparks, the flash
const shdQs = new THREE.Quaternion(), shdCol = new THREE.Color(), shdLockS = new THREE.Vector3();
function shmDockPose(m, g, seat) {
  const B = shm.built && shm.built.dock;
  if (!B) return;
  const pieces = !!state.exploding, s = shScale(), t = state.gameT || 0;
  if (pieces && m) mkHide();
  // the collar (in his model: it moves with the drawn ship); up with the doors, folded on the house and after the loop
  const U = g && g.userData, col = U && U.collar;
  if (col) {
    col.visible = !!m && !seat && !pieces && sh.doors > SHM.doorHide;
    const P = col.userData.parts;
    if (col.visible) {
      const ext = shmDockExt(m);
      const y = shmDockRing(ext, shdA).y;
      P.tube.scale.y = Math.max(0.05, y - shdFoot.y); P.ring.position.set(shdFoot.x, y, shdFoot.z); P.ring.visible = P.tube.visible = ext > 0.02;
    }
    // the patches: from the flip (they are on his belly) to the end of the act
    for (let i = 0; i < 3; i++) {
      const on = !!m && !pieces && m.step !== "home" && !m.fin && m.k && m.k.i >= 3;
      P.patches[i].visible = on;
      if (on) P.patches[i].material.color.copy(shdCol.setHex(SHDS.colors.dark)).lerp(B.col.tmp.setHex(0xffffff), m.photo[i] ? clamp(m.photoT[i] / SHD.flip.fillT, 0, 1) : 0);
      const F = SHD.flip, ft = m ? m.photoT[i] : -1, fl = on && ft >= 0 && ft < F.flashT;
      P.flashes[i].visible = fl;
      if (fl) { const u = ft / F.flashT; P.flashes[i].scale.setScalar(F.patchW[0] * 2.2 * (0.6 + 0.6 * u)); P.flashes[i].material.opacity = 1 - u; }
    }
  }
  shmDockWorld((!!m && !pieces && sh.phase === "orbit" && m.step !== "home" && !m.fin && (shmAftView() || (!!state.viewChase && shm.camW > 0))) || shmTelWorld() || shmResWorld() || shmJetWorld());   // (v241: the telescope's act asks the same; v242 the rescue's; v243 the ride's)
  const st = B.station;
  st.visible = !!m && !pieces && !m.gone;
  const live = st.visible && m.step !== "home" && !m.fin;
  const i = m && m.k ? m.k.i : -1, inPay = m && m.k && m.k.phase === "pay";
  if (st.visible) {
    st.scale.setScalar(s);
    shmActW(shdA.copy(m.sPort).add(shdB.set(0, m.sBob, 0)), st.position, m); st.quaternion.copy(m.camQ);
    shmDockLights(m, B);
    // the hatch: the wheel turned by his turn, the door swung open after; the bell swinging after its ding
    const H = SHD.hatch;
    B.wheel.rotation.x = -m.hatch * H.turns * Math.PI * 2;
    B.hatch.rotation.y = -smoothstep(0, 1, m.openT >= 0 ? m.openT / H.openT : 0) * 1.75;
    const BL = SHD.bell, bt = m.bellT;
    B.bell.rotation.x = bt >= 0 ? BL.swing * Math.exp(-BL.swingD * bt) * Math.sin(BL.swingK * bt) : 0;
    // the shapes on the rack (A5): lit while the bags step is on; while one is carried only its shape is lit
    for (let j = 0; j < 3; j++) {
      const on = m.openT > 0;
      B.slots[j].visible = on && !m.bagIn[j];
      const dim = m.bagHeld >= 0 && m.bagHeld !== j ? SHD.bags.dim : (i === 10 && !inPay ? 1 : 0.55);
      B.slotMats[j].color.setHex(SHD.bags.colors[j]).multiplyScalar(dim);
    }
    // (the house pressed: once it is out of his picture, it is gone)
    if (m.skipped && m.t - (m.skipT0 || 0) > SHD.vanish.after) {
      camera.updateMatrixWorld();
      const q = shdB.copy(st.position).project(camera), far = st.position.distanceTo(camera.position) > SHD.vanish.far * s, N = SHD.vanish.ndc;
      if (q.z >= 1 || Math.abs(q.x) > N || Math.abs(q.y) > N || far && sh.phase !== "orbit") { m.gone = true; st.visible = false; }
    }
  }
  // the light spilling out of the open hatch
  // (v240 r2, the critic: the shapes on the rack lost in it) the light out once the bags begin
  const sp = st.visible && m.openT > 0 && m.k.i < SHD_STEPS.indexOf("bags");
  B.spill.visible = sp;
  if (sp) { shmStW(m, shdA.copy(shdHatchL).add(shdB.set(0.6, 0, 0)), B.spill.position); B.spill.scale.setScalar(SHD.hatch.spill * s * (0.5 + 0.5 * smoothstep(0, 1, m.openT / SHD.hatch.openT))); B.spill.material.opacity = SHD.hatch.spillOp * smoothstep(0, 1, m.openT / SHD.hatch.openT); }
  // (A5 of v237) the rocket's own station is not drawn while this one is
  if (st.visible) { if (station.visible) { station.visible = false; shm.stationHid = true; } }
  else if (shm.stationHid) { shm.stationHid = false; station.visible = state.spaceF > 0.05; }
  // the bags: outside the hatch from its opening, carried, snapped in
  for (let j = 0; j < 3; j++) {
    const o = B.bags[j];
    o.visible = st.visible && m.openT > 0;
    if (!o.visible) continue;
    o.scale.setScalar(s); shmStW(m, m.bagP[j], o.position); o.quaternion.copy(m.camQ);
    const dim = m.bagHeld >= 0 && m.bagHeld !== j ? SHD.bags.dim : 1;
    o.material.color.setHex(SHD.bags.colors[j]).multiplyScalar(dim);
  }
  // the module: in his bay, on the arm's hand, docked on the berth, or left where it was let go
  const md = B.module;
  md.visible = !!m && !pieces && !m.gone && (m.berthed ? st.visible : sh.doors > SHM.doorHide || !!m.modLeft);
  if (md.visible) {
    md.scale.setScalar(s);
    if (m.berthed) { shmStW(m, shdA.copy(shdBerthL).add(shdB.set(-SHD.module.h / 2, 0, 0)), md.position); md.quaternion.copy(m.camQ); }
    else if (m.modLeft) { md.position.copy(m.modLeft); md.quaternion.copy(m.camQ); }
    else if (m.held) { shmShipW(shdA.copy(m.tip).addScaledVector(shmUp, -SHD.module.grip), md.position); md.quaternion.copy(sh.Q); if (m.dq) md.quaternion.multiply(m.dq); }
    else { shmShipW(shdModBay, md.position); md.quaternion.copy(sh.Q); if (m.dq) md.quaternion.multiply(m.dq); }
  }
  // the dish and its sweep (step 2): the cone from the dish to the station, narrowing as he holds
  const dl = !!m && !pieces && live && i <= 1 && !(i === 1 && inPay && m.k.payT > SHD.lock.snapT);
  B.dish.visible = !!m && !pieces && live && i <= 2;
  if (B.dish.visible) { B.dish.scale.setScalar(s); shmShipW(shdA.fromArray(SHD.lock.dish), B.dish.position); B.dish.quaternion.copy(sh.Q); }
  B.sweep.visible = dl && i === 1;
  if (B.sweep.visible) {
    const L = SHD.lock, from = shmShipW(shdA.fromArray(L.dish), shdC), to = shmStW(m, shdCoreL, shdD);
    const half = (L.sweep[0] + (L.sweep[1] - L.sweep[0]) * smoothstep(0, 1, m.lock)) * DEG, len = from.distanceTo(to);
    const dir = shdE.copy(to).sub(from).normalize();
    // (back and forth across the station, narrowing with the lock)
    const side = shdB.set(1, 0, 0).applyQuaternion(m.camQ), sw = Math.sin(t * L.swing) * half * 0.6;
    dir.addScaledVector(side, Math.tan(sw)).normalize();
    B.sweep.position.copy(from); B.sweep.quaternion.setFromUnitVectors(shmUp, dir);
    const r = Math.max(len * Math.tan(half), SHDS.portR * s);
    B.sweep.scale.set(r, len, r);
  }
  // the lock ring: snapped round the station in step 2's payoff, kept through step 3
  const lr = !!m && !pieces && live && m.lockT >= 0 && i <= 2;
  B.lockEdge.visible = B.lockRing.visible = lr;
  if (lr) {
    const L = SHD.lock, c = shmStW(m, shdA.set(0, shdNodeY + 2, 0), shdC), u = smoothstep(0, 1, clamp(m.lockT / L.snapT, 0, 1));
    const R = (SHDM.coreLen * SHDK * 0.75) * s * (L.snap + (1 - L.snap) * u);
    for (const o of [B.lockEdge, B.lockRing]) { o.position.copy(c); o.quaternion.copy(camera.quaternion); o.scale.setScalar(R); }
  }
  // the park box (step 3): cyan, green once he is in it
  const bx = !!m && !pieces && live && i === 2;
  B.box.visible = bx; B.boxFill.visible = bx && !!m.parked;
  // (v240 r3, the critic: the station a speck) step 1's marker round the station, never under `aimMark` px, pulsing; it fades
  // as the station itself grows past `aimPx` on the screen
  { const AP = SHD.approach, am = !!m && !pieces && m.step === "approach" && !m.k.fin && m.k.i === 0;
    B.aimMark.visible = am;
    if (am) { const V = shdAimV, c = shmStW(m, V[0].set(0, shdNodeY, 0), V[1]), eye = camera.getWorldPosition(V[2]), d = Math.max(1e-3, eye.distanceTo(c)), tv = Math.tan(camera.fov * DEG / 2);
      const top = shmStW(m, V[3].set(0, shdCoreY + SHDS.node, 0), V[4]), base = shmStW(m, V[5].set(0, 0, 0), V[6]);
      const stPx = top.distanceTo(base) / (2 * d * tv) * innerHeight;
      B.aimMark.position.copy(c); B.aimMark.scale.setScalar(AP.aimMark * (1 + AP.aimPulse * Math.sin(m.t * AP.aimRate)) / innerHeight * 2 * d * tv);
      B.aimMark.material.opacity = AP.aimOp * (1 - smoothstep(AP.aimPx * 0.8, AP.aimPx * 1.5, stPx)); } }
  if (bx) { B.box.scale.setScalar(s); shmActW(shdA.copy(shdPiv).add(shdOffAct(shdBoxO, shdB)), B.box.position, m); B.box.quaternion.copy(m.camQ); B.boxMat.color.setHex(m.parked ? SHDS.colors.boxIn : SHDS.colors.box); B.box.geometry = m.parked ? B.boxGeoIn : B.boxGeo; B.boxFill.position.copy(B.box.position); B.boxFill.quaternion.copy(B.box.quaternion); B.boxFill.scale.copy(B.box.scale); }
  // the sparks at the joint
  const P = SHD.sparks, spk = !!m && !pieces && !m.gone && m.sparkT >= 0 && m.sparkT < P.life;
  B.sparks.visible = spk;
  if (spk) {
    const pos = B.sparks.geometry.attributes.position, tt = m.sparkT;
    for (let j = 0; j < B.sparkV.length; j++) { const v = B.sparkV[j]; pos.setXYZ(j, B.sparkAt.x + v.x * tt, B.sparkAt.y + v.y * tt, B.sparkAt.z + v.z * tt); }
    pos.needsUpdate = true; B.sparks.material.opacity = 1 - smoothstep(0.5, 1, tt / P.life);
  }
  // the souvenir's flash: the whole station lit, a flash over it
  const U2 = SHD.undock, fl = !!m && !pieces && st.visible && m.flashT >= 0 && m.flashT < U2.flashT;
  B.flash.visible = fl;
  if (fl) { const u = m.flashT / U2.flashT; shmStW(m, shdCoreL, B.flash.position); B.flash.scale.setScalar(U2.flash * s * (0.7 + 0.5 * u)); B.flash.material.opacity = U2.flashOp * (1 - u); }
}
// (Q-44 j) THE WORLD BELOW, not drawn under the act's camera in orbit: every top-level thing of the scene more than
// `world.below` m under him (the toy track, the cities, the ground's things) hidden while the camera is on, each given
// back as it was when the camera goes (the house, the end, a bang, a reset). Never his model, the Earth, a light, a
// sprite or the sky's things (they ride with the camera)
const shdHid = new Set();
function shmDockWorld(on) {
  if (!on) { if (shdHid.size) { for (const o of shdHid) o.visible = true; shdHid.clear(); } return; }
  const lim = sh.P.y - SHD.world.below, E = sh.built && sh.built.earth;
  for (const o of scene.children) {
    if (!o.visible || o.isLight || o.isCamera || o.isSprite || o === vehicleModel || o === E || o.position.y >= lim) continue;
    if (o.userData && o.userData.sky) continue;
    o.visible = false; shdHid.add(o);
  }
}
// the collar's height (0 folded .. 1 up): up with the doors; folded over `downT` once the act is over or on the house
function shmDockExt(m) {
  if (!m) return 0;
  const up = clamp((sh.doors - SHDC.riseFrom) / (1 - SHDC.riseFrom), 0, 1);
  if (m.step === "home") return up * (1 - clamp((m.t - (m.skipT0 || 0)) / SHDC.skipDownT, 0, 1));
  if (m.fin) return up * (1 - clamp(m.finT / SHDC.downT, 0, 1));
  return up;
}
// the station's lights: windows dark until the bell, then lit one by one end to end; the panels gold with them; the
// port bright; the arms' tip lamps off, then blinking red from the approach's payoff, steady green from the contact; the
// berth's ring lit through the module's step; the hooks green as each closes. Written only when what is drawn changes.
function shmDockLights(m, B) {
  const nLit = m.lit >= 1 ? B.nWin : Math.floor(m.lit * B.nWin);
  const blink = m.tipsT < 0 ? 0 : m.contact ? 2 : Math.floor((state.gameT || 0) / SHDS.tipBlink) % 2 ? 1 : 3;
  const hooks = m.hookN || 0, mod = m.k && m.k.i === 9 ? 1 : 0;
  const key = nLit + "/" + blink + "/" + hooks + "/" + mod + "/" + m.lit.toFixed(2);
  if (key === B.lightKey) return;
  B.lightKey = key;
  const C = B.col, set = (id, c) => { for (const [g, map] of B.colSets) if (map[id]) shmDockSetCol(g, map[id], c); };
  for (let w = 0; w < B.nWin; w++) set("win" + w, B.winJ[w] < nLit ? C.lit : C.dark);
  set("port", C.port);
  const tip = blink === 2 ? C.tipLit : blink === 1 ? C.tipOn : C.tipOff;
  for (let j = 0; j < B.nTips; j++) set("tip" + j, tip);
  set("berth", C.tmp.copy(C.berth).multiplyScalar(mod ? 1 : 0.45));
  set("inside", C.inside);
  for (let j = 0; j < SHD.hooks.n; j++) set("hook" + j, j < hooks ? C.lock : C.dark);
  const pc = (C.pc || (C.pc = new THREE.Color())).copy(C.panel).lerp(C.gold, m.lit);
  for (const id of B.panelIds) set(id, pc);
}
// (v240 r3, the parent's "fade the panel") during step 10 the station's core, arms, panels and their windows and lamps --
// straight above the berth --
// ease to `wingFade.op` over `wingFade.inT`, and back to whole over `outT` once it is over; the house eases them
// back over `outT` too; a bang and shmDockReset put them back at once. Nothing is hidden outright; nothing else on the station changes.
function shmDockWingSet(B, op) {
  B.wingOp = op; const see = op < 0.999;
  B.fadeMat.opacity = see ? op : 1;
  B.hull.visible = B.lights.visible = !see; B.hullLow.visible = B.lightsLow.visible = B.fade.visible = see;
}
function shmDockWingFade(B, m, dt) {
  const F = SHD.wingFade, on = F.on && !!m && m.step !== "home" && !m.fin && !m.gone && !state.exploding && !!m.k && m.k.i === 9 && !m.k.fin;
  const to = on ? F.op : 1, T = on ? F.inT : F.outT, st = dt * (1 - F.op) / Math.max(1e-3, T);
  shmDockWingSet(B, B.wingOp + clamp(to - B.wingOp, -st, st));
}
function shmDockReset() {
  const B = shm.built && shm.built.dock;
  mkHide();
  shmDockWorld(false);
  if (!B) return;
  shmDockWingSet(B, 1);
  for (const o of [B.station, B.lockEdge, B.lockRing, B.sparks, B.module, B.dish, B.sweep, B.box, B.boxFill, B.aimMark, B.flash, B.spill, ...B.bags]) o.visible = false;
  B.lightKey = "";
  if (shm.stationHid) { shm.stationHid = false; station.visible = state.spaceF > 0.05; }
  if (typeof vehicleModel !== "undefined" && vehicleModel && vehicleModel.userData && vehicleModel.userData.collar) vehicleModel.userData.collar.visible = false;
}
shmRegister("dock", {
  start: shmDockStart, frame: shmDockFrame, skip: shmDockSkip, reset: shmDockReset, pose: shmDockPose, cam: shmDockCamW,
  aft: shmDockAft, dragMine: shmDockDragMine, ensure: shmDockEnsure, model: shmDockModel, chase: shmDockChase, seat: shmDockSeat,
  houseCalm: shmDockHouseCalm, camHeld: shmDockCamHeld,
  // (v247) its card: the space station -- its long truss, its eight gold wings, its modules -- and the shuttle, seen from
  // above (white, its black nose), joined under its middle by a glowing green ring
  card: '<svg viewBox="0 0 220 160"><path d="M8 34 H212" stroke="#9aa2ad" stroke-width="8"/><rect x="10" y="4" width="22" height="24" fill="#d4a72c" stroke="#8a6a12" stroke-width="2.5"/><rect x="10" y="40" width="22" height="24" fill="#d4a72c" stroke="#8a6a12" stroke-width="2.5"/><rect x="38" y="4" width="22" height="24" fill="#d4a72c" stroke="#8a6a12" stroke-width="2.5"/><rect x="38" y="40" width="22" height="24" fill="#d4a72c" stroke="#8a6a12" stroke-width="2.5"/><rect x="160" y="4" width="22" height="24" fill="#d4a72c" stroke="#8a6a12" stroke-width="2.5"/><rect x="160" y="40" width="22" height="24" fill="#d4a72c" stroke="#8a6a12" stroke-width="2.5"/><rect x="188" y="4" width="22" height="24" fill="#d4a72c" stroke="#8a6a12" stroke-width="2.5"/><rect x="188" y="40" width="22" height="24" fill="#d4a72c" stroke="#8a6a12" stroke-width="2.5"/><rect x="70" y="24" width="80" height="20" rx="9" fill="#cfd6df" stroke="#23282f" stroke-width="3"/><rect x="98" y="38" width="24" height="26" rx="5" fill="#cfd6df" stroke="#23282f" stroke-width="3"/><ellipse cx="110" cy="66" rx="17" ry="6" fill="#36c46a" stroke="#23282f" stroke-width="2.5"/><path d="M110 66 Q124 68 126 92 L127 116 L168 146 L168 154 L52 154 L52 146 L93 116 L94 92 Q96 68 110 66 Z" fill="#f2f4f7" stroke="#23282f" stroke-width="3" stroke-linejoin="round"/><path d="M110 66 Q120 67 122 80 L98 80 Q100 67 110 66 Z" fill="#23282f"/><path d="M100 96 H120 V128 H100 Z" fill="#1f2328" stroke="#9aa2ad" stroke-width="2"/><path d="M70 150 H150" stroke="#1f2328" stroke-width="5"/></svg>',
});

// ===========================================================================================================
// THE TELESCOPE (v241): the third ACT, "fix the space telescope on a spacewalk" -- his request ("longer?"), ten brisk
// steps on the mission kit (missionkit.js), at the other acts' size (the parent's 2026-12-09: about two minutes, no held
// pull over about 5 s, no passive wait over 4 s).
//   1 star      a drag ALONG the dotted path from his nose: the bright star far ahead comes along it only while his
//               finger pulls, and grows into the telescope, stopping over the bay. Payoff: it glints; the arm reaches out
//               to its pin by itself.
//   2 capture   the SIGHT (the satellite's): his drag carries the knob into the socket; it latches green and the hand's
//               snares close on the pin.
//   3 lower     a pull DOWN its way on the screen: the arm lowers it on to the turntable only while he pulls. Payoff: the
//               clamps latch (a clunk, the rim green), the hand lets go and swings to the foot plate's place.
//   4 astronaut a pull along the short way from the astronaut to the foot plate: they step up on to it only while he pulls
//               (along that line and nowhere else). Payoff: their boots click in.
//   5 carry     a pull along the arm's route: the arm carries the astronaut to the glowing door; near it, it snaps in.
//   6 bolts     a tap on each of three bolts: each spins out. Payoff: the door slides open.
//   7 camera    a pull ALONG its track: the old camera slides out and floats to the rack in the bay by itself; then a pull
//               along the same track the other way slides the new one in. Payoff: its lamp lights green.
//   8 wing      a hold anywhere: the bent old wing works loose and drifts away; then a pull ALONG the new wing unrolls it.
//               Payoff: its cells light.
//   9 gyros     three drags TO their shapes (a red ball, a blue cube, a yellow drum): a finger on one carries it; near its
//               own shape it goes in. Payoff: the door shuts, the arm carries the astronaut back and they step home.
//  10 release   a hold anywhere: the clamps open and the telescope rises out of the bay while he holds. Payoff: its lid
//               swings open and its first picture -- a nebula and a galaxy, drawn here -- comes up blurry, sharpens, grows
//               and stays about 4 s (v242, the parent's: his hold, over the passive cap by name).
//  11 gallery   (v242, the parent's) a tap on the picture -- one big target -- shows the next: pillars of gas, a deep
//               field of galaxies, Jupiter, Saturn (drawn here, no text). No timing: nothing moves on until he taps; the
//               help pulses the picture. Payoff: Saturn, a chime; the act ends as before.
// THE ASTRONAUT is living: tethered by a glowing line every frame it is drawn, never solid (it is in no solid list),
// never shattered (in pieces it is not drawn), nothing ever thrown at it, never left outside: the house puts it straight
// back at its place in the bay. Nothing in the act bangs. His ship is never moved (no drawn offset, no drawn turn).
// THE CAMERA is the dock's (A1): each step framed once as it begins, eased only while no finger is down. His drag never
// turns the ship from step 1 to the end (shmDragMine); the house stays shown and steady and takes him home from any step.
// Everything is built on its own random stream (shmTelRnd): the page's, rnd(), shRnd and the other acts' see none.
// ===========================================================================================================
const SHT = SHM.tele, SHTS = SHT.scope;
let shmTelSeed = 241241;
function shmTelRnd() { shmTelSeed = (shmTelSeed * 1664525 + 1013904223) >>> 0; return shmTelSeed / 4294967296; }
function shmTelSeeded(fn) { const R = Math.random; Math.random = shmTelRnd; try { return fn(); } finally { Math.random = R; } }
const SHT_STEPS = ["star", "capture", "lower", "astronaut", "carry", "bolts", "camera", "wing", "gyros", "release", "gallery"];
const shtA = new THREE.Vector3(), shtB = new THREE.Vector3(), shtC = new THREE.Vector3(), shtD = new THREE.Vector3(), shtE = new THREE.Vector3();
const shtQ = new THREE.Quaternion(), shtQ2 = new THREE.Quaternion();
const shtX = new THREE.Vector3(1, 0, 0), shtZ = new THREE.Vector3(0, 0, 1);
// the telescope's places (its base, raw in the act's frame): seated on the turntable, hovering over it
const shtSeat = new THREE.Vector3().fromArray(SHTS.at);
const shtHover = new THREE.Vector3().fromArray(SHTS.at).add(new THREE.Vector3(0, SHTS.hover, 0));
const shtPinL = new THREE.Vector3().fromArray(SHTS.pin);
const shtEqF = SHTS.eqR * Math.cos(Math.PI / 8);            // the equipment section's flat faces, from the axis
const shtDoorL = new THREE.Vector3(shtEqF, SHTS.door.y, 0);  // the door's middle on its face (local)
const shtMidL = new THREE.Vector3(0, SHTS.len / 2, 0);
const shtHome = new THREE.Vector3().fromArray(SHT.astro.home), shtPlate = new THREE.Vector3().fromArray(SHT.arm.plate);
const shtPostTop = new THREE.Vector3().fromArray(SHT.bay.post).add(new THREE.Vector3(0, SHT.bay.postH, 0));
const shtRack = new THREE.Vector3().fromArray(SHT.bay.rack).add(new THREE.Vector3(0, SHT.bay.rackSize[1] / 2 + SHT.camera.size / 2, 0));
const shtNose = new THREE.Vector3(0, 4.5, -19);

// its turn about its own axis (local -> the act's frame), and back
const shtYawQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), SHTS.yaw * Math.PI / 180), shtYawQi = shtYawQ.clone().invert();
// a telescope-local point for a base (raw); in the act's frame (raw) / the world, where the telescope is now
function shmTelAt(base, local, out) { return out.copy(local).applyQuaternion(shtYawQ).add(base); }
function shmTelL(m, local, out) { return shmTelAt(m.base, local, out); }
function shmTelW(m, local, out) { return shmActW(shmTelL(m, local, out), out, m); }
// the pin (raw) for a base; the hand's place off it before the capture
function shmTelPinAt(base, out) { return shmTelAt(base, shtPinL, out); }
function shmTelPre(out) { return shmTelAt(shtHover, shtE.copy(shtPinL).add(shtD.set(-SHTS.pre, 0, 0)), out); }
// the hand at the plate, the plate's top (where his boots go), the hand at the door (the telescope seated)
function shmTelPlateTip(out) { return out.copy(shtPlate); }
function shmTelPlateFeet(tip, out) { return out.copy(tip).add(shtE.set(0, SHT.arm.plateUp, 0)); }
function shmTelDoorTip(out) { return shmTelAt(shtSeat, shtE.copy(shtDoorL).add(shtD.fromArray(SHT.carry.at)), out); }
// the star's way in: a quadratic from far out (u 0) to the hover place (u 1)
const shtP0 = new THREE.Vector3(), shtPc = new THREE.Vector3();
function shmTelApproach(u, out) {
  const S = SHT.star;
  shtP0.copy(shtHover).add(shtE.fromArray(S.far)); shtPc.copy(shtHover).add(shtE.fromArray(S.bow));
  const k = 1 - u;
  return out.copy(shtP0).multiplyScalar(k * k).addScaledVector(shtPc, 2 * k * u).addScaledVector(shtHover, u * u);
}
// the arm's route from the plate to the door (raw): a quadratic bowed out over the sill
const shtR0 = new THREE.Vector3(), shtR1 = new THREE.Vector3(), shtRc = new THREE.Vector3(), shtRa = new THREE.Vector3(), shtRb = new THREE.Vector3();
function shmTelRoute(u, out) {
  shmTelPlateTip(shtR0); shmTelDoorTip(shtR1);
  shtRc.copy(shtR0).add(shtR1).multiplyScalar(0.5).add(shtE.fromArray(SHT.carry.bow));
  const k = clamp(u, 0, 1), j = 1 - k;
  return out.copy(shtR0).multiplyScalar(j * j).addScaledVector(shtRc, 2 * k * j).addScaledVector(shtR1, k * k);
}
let shtRouteLen = 0;
function shmTelRouteLen() { if (shtRouteLen) return shtRouteLen; let L = 0; shmTelRoute(0, shtRa); for (let i = 1; i <= 32; i++) { shmTelRoute(i / 32, shtRb); L += shtRa.distanceTo(shtRb); shtRa.copy(shtRb); } return (shtRouteLen = L); }
// the bolts, the cameras, the gyros and their shapes (telescope-local)
function shmTelBoltL(i, out) { const b = SHT.bolts.at[i]; return out.copy(shtDoorL).add(shtE.set(SHTS.door.gap + SHT.bolts.len / 2, b[1], b[0])); }
function shmTelCamInL(out) { const C = SHT.camera; return out.copy(shtDoorL).add(shtE.set(0.05 - C.size / 2, C.y, 0)); }
function shmTelCamOutL(out) { return shmTelCamInL(out).add(shtE.set(SHT.camera.track, 0, 0)); }
function shmTelGyHome(i, out) { return out.copy(shtDoorL).add(shtE.fromArray(SHT.gyros.homes[i])); }
function shmTelSockL(i, out) { return out.copy(shtDoorL).add(shtE.fromArray(SHT.gyros.sockets[i])).add(shtE.set(0.02, 0, 0)); }
function shmTelGyIn(i, out) { return shmTelSockL(i, out).add(shtE.set(-SHT.gyros.size * 0.75, 0, 0)); }
// (v252) a gyro's own geometry (a red ball, a blue cube, a yellow drum): the gyro, and its socket's outline (mkSeatFlat)
function shmTelGyGeo(i) { const gz = SHT.gyros.size; return i === 0 ? new THREE.SphereGeometry(gz * 0.55, 14, 10) : i === 1 ? new THREE.BoxGeometry(gz * 0.9, gz * 0.9, gz * 0.9) : new THREE.CylinderGeometry(gz * 0.42, gz * 0.42, gz, 14); }
// gyro i's outline where it goes: the gyro on its socket's face, turned and sized as the telescope draws it
function shmTelGySeatW(m, i, out) { return shmTelW(m, shmTelSockL(i, shmSeatT), out); }
function shmTelGyShape(m, i) { const B = shm.built && shm.built.telescope; return B ? mkSeatAt(B.gyros[i].geometry, shmTelGySeatW(m, i, shmSeatB), shmSeatQ.copy(m.camQ).multiply(shtYawQ), shScale()) : null; }
// the wings' roots (telescope-local): the old one's at +z, the new one's in the same place
function shmTelWingRoot(out) { return out.set(0, SHTS.wingY, SHTS.r + SHTS.mast); }

// ---- the start --------------------------------------------------------------------------------------------------
function shmTelStart(m) {
  m.carried = !!state.touching;   // (a finger already down as the act begins: carried in, not the act's)
  Object.assign(m, {
    step: "star", t: 0, arm: true, camQ: sh.Q.clone(), frameP: null, base: new THREE.Vector3(),
    app: 0, glintT: -1,
    tip: shmStow.clone(), fingers: 0, armFrom: null, armTo: null, armT: 0, armDur: 1, stowed: true, held: false,
    mark: [0, 0], captured: false, cap: 0, capFrom: null,
    low: 0, latchT: -1,
    astU: 0, astFrom: 0, astSnapT: -1, onPlate: false, astP: shtHome.clone(), clickT: -1,
    carU: 0, carSnapT: -1, carSnapFrom: 0, atDoor: false,
    bolt: [false, false, false], boltT: [-1, -1, -1], openT: -1, shutT: -1,
    camPh: 0, camOut: 0, camIn: 0, stowT: -1, lampT: -1,
    wOld: 0, wNew: 0, driftT: -1, owP: null, owV: null, litT: -1,
    gyP: [0, 1, 2].map(() => new THREE.Vector3()), gyIn: [false, false, false], gySnap: [null, null, null], gyHeld: -1, gyMoved: false, gyT: -1,
    backT: -1,
    rel: 0, lidT: -1, picT: -1, holdT: -1, gal: 0, galT: -1, galDown: false, chimed: false, skipRise: null, away: false,
    fin: false, finT: 0, given: false, dragHeld: false, gone: false,
    sounds: { chime: 0, clank: 0, clunk: 0, click: 0, whoosh: 0, boing: 0, pop: 0, beep: 0, ting: 0, page: 0 },
    cP: null, cL: null, tP: new THREE.Vector3(), tL: new THREE.Vector3(), camKey: "", cSnap: true, camOff: 0,
    ts: [{ x: 0, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 0 }],
  });
  for (let i = 0; i < 3; i++) shmTelGyHome(i, m.gyP[i]);
  shmTelApproach(0, m.base);
  m.k = mkNew(shmTelRows);
  flags.shmStep = "star";
}

// ---- the steps (the kit's rows) ---------------------------------------------------------------------------------
const SHT_ICON = {
  star: '<svg viewBox="0 0 40 40"><path d="M5 37 Q9 22 23 17" fill="none" stroke="#5ff1ff" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="1 6"/><path d="M30 2 L32.8 10.2 L40 13 L32.8 15.8 L30 24 L27.2 15.8 L20 13 L27.2 10.2 Z" fill="#fff4d0" stroke="#d4a72c" stroke-width="1.4" stroke-linejoin="round"/></svg>',
  capture: '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="16" fill="#1b2a44" stroke="#f2f4f7" stroke-width="2.5"/><circle cx="20" cy="20" r="7" fill="none" stroke="#36c46a" stroke-width="3"/><path d="M20 6 V11 M20 29 V34 M6 20 H11 M29 20 H34" stroke="#f2f4f7" stroke-width="2"/><circle cx="20" cy="20" r="2.5" fill="#ffd23e"/></svg>',
  lower: '<svg viewBox="0 0 40 40"><rect x="13" y="2" width="14" height="19" rx="2" fill="#dfe3e8" stroke="#23282f" stroke-width="1.6"/><rect x="13" y="13" width="14" height="3" fill="#d4a72c"/><path d="M20 30 L26.5 23.5 H22.5 V21 H17.5 V23.5 H13.5 Z" fill="#5ff1ff" stroke="#23282f" stroke-width="1" stroke-linejoin="round"/><ellipse cx="20" cy="35" rx="15" ry="3.6" fill="#6a727d" stroke="#ffd23e" stroke-width="2.4"/></svg>',
  astronaut: '<svg viewBox="0 0 40 40"><circle cx="12" cy="10" r="6" fill="#f2f4f7" stroke="#23282f" stroke-width="1.5"/><rect x="9" y="8" width="7" height="4" rx="2" fill="#d4a72c"/><rect x="7" y="16" width="10" height="12" rx="3" fill="#f2f4f7" stroke="#23282f" stroke-width="1.5"/><path d="M9.5 28 V35 M14.5 28 V35" stroke="#f2f4f7" stroke-width="3.5" stroke-linecap="round"/><path d="M21 22 H30" stroke="#5ff1ff" stroke-width="3" stroke-linecap="round"/><path d="M27 17.5 L31.5 22 L27 26.5" fill="none" stroke="#5ff1ff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><rect x="24" y="33" width="14" height="4.5" rx="1.5" fill="#ffd23e" stroke="#7a5a08" stroke-width="1.2"/></svg>',
  carry: '<svg viewBox="0 0 40 40"><path d="M3 37 L9 22 L21 25" fill="none" stroke="#f2f4f7" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="9" cy="22" r="2.6" fill="#ffd23e"/><circle cx="23" cy="13" r="4" fill="#f2f4f7" stroke="#23282f" stroke-width="1.2"/><rect x="20" y="16.5" width="6" height="7" rx="2" fill="#f2f4f7" stroke="#23282f" stroke-width="1.2"/><rect x="18" y="24" width="10" height="2.6" rx="1" fill="#ffd23e"/><rect x="30" y="8" width="8" height="15" rx="1.5" fill="#e8ecf0" stroke="#5ff1ff" stroke-width="2.6"/></svg>',
  bolts: '<svg viewBox="0 0 40 40"><rect x="4" y="6" width="22" height="30" rx="2" fill="#e8ecf0" stroke="#23282f" stroke-width="1.6"/><g fill="#ffd23e" stroke="#7a5a08" stroke-width="1.2"><path d="M9 9 L13 9 L15 12.5 L13 16 L9 16 L7 12.5 Z"/><path d="M9 26 L13 26 L15 29.5 L13 33 L9 33 L7 29.5 Z"/><path d="M28 8 L32 8 L34 11.5 L32 15 L28 15 L26 11.5 Z"/></g><path d="M30 19 A6 6 0 1 1 24 24" fill="none" stroke="#5ff1ff" stroke-width="2.6" stroke-linecap="round"/><path d="M21.5 21 L24 24.5 L27.5 22.5" fill="none" stroke="#5ff1ff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  camera: '<svg viewBox="0 0 40 40"><rect x="2" y="9" width="10" height="22" rx="1.5" fill="#23282f" stroke="#e8ecf0" stroke-width="2"/><rect x="15" y="13" width="14" height="14" rx="2" fill="#f2f4f7" stroke="#23282f" stroke-width="1.6"/><rect x="15" y="17.5" width="14" height="3.5" fill="#2f6fd0"/><circle cx="25.5" cy="24" r="1.9" fill="#36ff6a"/><path d="M31 20 H38" stroke="#5ff1ff" stroke-width="3" stroke-linecap="round"/><path d="M34.5 16 L38.5 20 L34.5 24" fill="none" stroke="#5ff1ff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  wing: '<svg viewBox="0 0 40 40"><rect x="2" y="15" width="6" height="12" rx="1.5" fill="#dfe3e8" stroke="#23282f" stroke-width="1.4"/><rect x="10" y="17" width="26" height="8" fill="#2b4fb0" stroke="#5ff1ff" stroke-width="1.6"/><path d="M16 17 V25 M22 17 V25 M28 17 V25" stroke="#5ff1ff" stroke-width="1.2"/><path d="M14 9 L25 7 L33 2" fill="none" stroke="#5e6878" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" opacity=".8"/><path d="M14 33 H30" stroke="#5ff1ff" stroke-width="3" stroke-linecap="round"/><path d="M26.5 29.5 L30.5 33 L26.5 36.5" fill="none" stroke="#5ff1ff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  gyros: '<svg viewBox="0 0 40 40"><circle cx="8" cy="12" r="5.5" fill="#e0483e" stroke="#23282f" stroke-width="1.4"/><rect x="15" y="6.5" width="10" height="10" rx="1.5" fill="#2f6fd0" stroke="#23282f" stroke-width="1.4"/><rect x="29" y="6" width="8.5" height="11" rx="3.5" fill="#ffd23e" stroke="#23282f" stroke-width="1.4"/><rect x="2" y="24" width="36" height="13" rx="2" fill="#23282f"/><circle cx="9" cy="30.5" r="4" fill="none" stroke="#e0483e" stroke-width="2.4"/><rect x="16.5" y="26.5" width="7.5" height="7.5" fill="none" stroke="#2f6fd0" stroke-width="2.4"/><rect x="29.5" y="26" width="7" height="9" rx="3" fill="none" stroke="#ffd23e" stroke-width="2.4"/></svg>',
  release: '<svg viewBox="0 0 40 40"><rect x="13" y="11" width="12" height="22" rx="2" fill="#dfe3e8" stroke="#23282f" stroke-width="1.6"/><rect x="13" y="24" width="12" height="3" fill="#d4a72c"/><path d="M13 11 L6 4" stroke="#c9ced6" stroke-width="3.4" stroke-linecap="round"/><rect x="4" y="17" width="8" height="5" fill="#2b4fb0" stroke="#5ff1ff" stroke-width="1.2"/><rect x="26" y="17" width="8" height="5" fill="#2b4fb0" stroke="#5ff1ff" stroke-width="1.2"/><path d="M33 2 L34.6 6.4 L39 8 L34.6 9.6 L33 14 L31.4 9.6 L27 8 L31.4 6.4 Z" fill="#ff7ad9"/><path d="M19 37 V34" stroke="#5ff1ff" stroke-width="2.4" stroke-linecap="round"/></svg>',
  gallery: '<svg viewBox="0 0 40 40"><rect x="3" y="7" width="34" height="26" fill="#04050c" stroke="#5ff1ff" stroke-width="2.4"/><circle cx="20" cy="20" r="7" fill="#f2e2b4"/><ellipse cx="20" cy="20" rx="13" ry="3.6" fill="none" stroke="#f0dca8" stroke-width="2" transform="rotate(-15 20 20)"/><circle cx="31" cy="30" r="5.5" fill="none" stroke="#5ff1ff" stroke-width="2"/></svg>',
};
function shmTelTs(m) { for (const t of m.ts) { t.off = true; t.green = false; } return m.ts; }
// (as the dock's: a step's targets wait for its camera -- it eases only while no finger is down)
function shmTelTsAt(m, i, w) { const t = m.ts[i]; shmPx(w, t); t.green = false; if (shmCamFar(m, SHT.cam.settle)) t.off = true; return t; }
// a straight way on the screen between two world points, as a kit axis
function shmTelAxisW(wa, wb, out) {
  shmPx(wa, shmPxA); shmPx(wb, shmPxB);
  const dx = shmPxB.x - shmPxA.x, dy = shmPxB.y - shmPxA.y, L = Math.hypot(dx, dy);
  out.x0 = shmPxA.x; out.y0 = shmPxA.y; out.x1 = shmPxB.x; out.y1 = shmPxB.y; out.len = L; out.ux = L > 1e-6 ? dx / L : 0; out.uy = L > 1e-6 ? dy / L : 0;
  out.off = shmPxA.off || shmPxB.off || !(L > 1e-6);
  return out;
}
const shtAx = { x0: 0, y0: 0, x1: 0, y1: 0, len: 0, ux: 0, uy: 0, off: true };
const shtWa = new THREE.Vector3(), shtWb = new THREE.Vector3();
// 1: the dotted path: from his nose to the hover place, then out along the telescope's way to where it is now
function shmTelPathPts(m) {
  const n = SHT.star.samples, out = shdWpts;
  let c = 0;
  shmActW(shtNose, out[c++], m);
  for (let i = 0; i <= n; i++) { const v = 1 - (1 - m.app) * i / n; shmActW(shmTelApproach(v, shtA), out[c++], m); }
  return out.slice(0, c);
}
// 3: the whole way down (the telescope's middle, hovering to seated)
function shmTelLowerAxis(m) { return shmTelAxisW(shmActW(shtWa.copy(shtHover).add(shtMidL), shtWa, m), shmActW(shtWb.copy(shtSeat).add(shtMidL), shtWb, m), shtAx); }
// 4: the astronaut's way on to the plate (their chest, at home to on the plate)
function shmTelWalkAxis(m) {
  const ch = SHT.astro.chest;
  return shmTelAxisW(shmShipW(shtWa.copy(shtHome).add(shtE.set(0, ch, 0)), shtWa), shmShipW(shmTelPlateFeet(shmTelPlateTip(shtWb), shtWb).add(shtE.set(0, ch, 0)), shtWb), shtAx);
}
// 7: the camera's track (out, then in)
function shmTelCamAxis(m) {
  const a = m.camPh === 0 ? shmTelCamInL(shtC) : shmTelCamOutL(shtC), b = m.camPh === 0 ? shmTelCamOutL(shtD) : shmTelCamInL(shtD);
  return shmTelAxisW(shmTelW(m, a, shtWa), shmTelW(m, b, shtWb), shtAx);
}
// 8: the new wing, root to tip
function shmTelWingAxis(m) { shmTelWingRoot(shtC); shtD.copy(shtC).add(shtE.set(0, 0, SHTS.wingLen)); return shmTelAxisW(shmTelW(m, shtC, shtWa), shmTelW(m, shtD, shtWb), shtAx); }
// the route on the screen from where the hand is to the door (the ghost's path and the cue's)
function shmTelRoutePts(m) { const out = shdWpts; let c = 0; for (let i = 0; i <= 16; i++) shmShipW(shmTelRoute(m.carU + (1 - m.carU) * i / 16, shtA).add(shtE.set(0, SHT.arm.plateUp + SHT.astro.chest, 0)), out[c++]); return out.slice(0, c); }
const shtPx = { x: 0, y: 0 }, shtPx2 = { x: 0, y: 0 };
// a pull along a straight way: the ghost and the cue from the target, the rest of the way
function shmTelPullGhost(ax, left, rate) { return ax.off ? null : { kind: "pull", x: ax.x0 + ax.ux * ax.len * (1 - left), y: ax.y0 + ax.uy * ax.len * (1 - left), tx: ax.x1, ty: ax.y1, dur: left / rate }; }

const shmTelRows = [
  { key: "star", icon: SHT_ICON.star, gesture: "drag", pay: SHT.star.pay,
    frame(m, g, dt) {
      const ax = shmDockPolyAxis(shmDockPolyPx(shmTelPathPts(m)));
      if (mkAlongStick(g, ax) <= 0) return false;
      m.app = Math.min(1, m.app + SHT.star.creep * dt);
      return true;
    },
    assist(m, dt) { m.app = Math.min(1, m.app + dt / SHT.star.assist); },
    done(m) { return m.app >= 1; },
    end(m) { m.app = 1; m.base.copy(shtHover); shmTelPre(m.tip); m.armFrom = null; m.stowed = false; m.glintT = SHT.star.glint; },
    onDone(m) { m.glintT = 0; m.sounds.chime++; chime(); shmArmTo(m, shmTelPre(shtC), SHT.star.pay); },
    targets(m) { const ts = shmTelTs(m); shmTelTsAt(m, 0, shmActW(shtNose, shtA, m)); return ts; },
    ghost(m) { return shmDockPolyGhost(shmDockPolyPx(shmTelPathPts(m)), (1 - m.app) / SHT.star.creep); },
    cue(m) { return shmDockPolyCue(shmDockPolyPx(shmTelPathPts(m)), m.app < 1); },
    assistTime() { return SHT.star.assist; } },
  { key: "capture", icon: SHT_ICON.capture, gesture: "drag", pay: SHT.capture.pay,
    enter(m) { if (m.armFrom) { m.tip.copy(m.armTo); m.armFrom = null; } const C = SHT.capture; m.mark[0] = C.start[0]; m.mark[1] = C.start[1]; m.captured = false; m.cap = 0; mkCarryBegin(m.k); },
    frame(m, g, dt) {
      if (m.captured) { shmTelCapClose(m, dt); return false; }
      if (mkCarried(m.k, g)) return false;
      if (!g.cmd) return false;
      const C = SHT.capture;
      m.mark[0] += g.bank * C.rate * dt; m.mark[1] += g.pitch * C.rate * dt;
      const r = Math.hypot(m.mark[0], m.mark[1]); if (r > 1) { m.mark[0] /= r; m.mark[1] /= r; }
      if (Math.hypot(m.mark[0], m.mark[1]) < shmCapIn()) shmTelCaptured(m);
      return true;
    },
    assist(m, dt) {
      if (m.captured) return;   // (the close finishes in the step's own frame)
      const u = mkAssistU(m, SHT.capture.assist, dt);
      if (!m.aFrom) m.aFrom = new THREE.Vector3(m.mark[0], m.mark[1], 0);
      const k = 1 - smoothstep(0, 1, u); m.mark[0] = m.aFrom.x * k; m.mark[1] = m.aFrom.y * k;
      if (u >= 1) shmTelCaptured(m);
    },
    done(m) { return m.captured && m.cap >= 1; },
    end(m) { m.mark[0] = m.mark[1] = 0; m.captured = true; m.cap = 1; m.held = true; m.fingers = 0; m.base.copy(shtHover); shmTelPinAt(m.base, m.tip); m.armFrom = null; m.stowed = false; },
    onDone(m) { m.sounds.clunk++; thunk(); },
    targets(m) { return shmTelTs(m); },
    ghost(m) { const S = mk.sight; if (!S) return null; return { kind: "drag", x: S.cx + m.mark[0] * S.R, y: S.cy - m.mark[1] * S.R, tx: S.cx, ty: S.cy }; },
    cue() { return { kind: "sight" }; },
    assistTime() { return SHT.capture.assist + SHT.capture.closeT; } },
  { key: "lower", icon: SHT_ICON.lower, gesture: "drag", pay: SHT.lower.pay,
    enter(m) { m.low = 0; },
    // (hold-to-go: it goes down `creep` of the way a second on a frame his finger is down and pulled along its way on
    // the screen past the deadzone -- and on no other frame)
    frame(m, g, dt) { if (mkAlongStick(g, shmTelLowerAxis(m)) <= 0) return false; m.low = Math.min(1, m.low + SHT.lower.creep * dt); return true; },
    assist(m, dt) { m.low = Math.min(1, m.low + dt / SHT.lower.assist); },
    done(m) { return m.low >= 1; },
    end(m) { m.low = 1; m.base.copy(shtSeat); m.held = false; shmTelPlateTip(m.tip); m.armFrom = null; m.latchT = SHT.lower.latchT; },
    onDone(m) { m.latchT = 0; m.held = false; m.sounds.clunk++; thunk(); shmArmTo(m, shmTelPlateTip(shtC), SHT.lower.pay); },
    targets(m) { const ts = shmTelTs(m); shmTelTsAt(m, 0, shmTelW(m, shtMidL, shtA)); return ts; },
    ghost(m) { const t = m.ts[0]; if (t.off) return null; return shmTelPullGhost(shmTelLowerAxis(m), 1 - m.low, SHT.lower.creep); },
    cue(m, ts) { const t = ts && ts[0]; if (!t || t.off) return null; const ax = shmTelLowerAxis(m); return ax.off ? null : mkCueAlong(t, ax, ax.len * (1 - m.low), m.low < 1); },
    assistTime() { return SHT.lower.assist; } },
  { key: "astronaut", icon: SHT_ICON.astronaut, gesture: "drag", pay: SHT.walk.pay,
    enter(m) { if (m.armFrom) { m.tip.copy(m.armTo); m.armFrom = null; } m.astU = 0; m.astSnapT = -1; m.onPlate = false; },
    frame(m, g, dt) {
      if (m.astSnapT >= 0) { shmTelWalkSnap(m, dt); return false; }
      if (mkAlongStick(g, shmTelWalkAxis(m)) <= 0) return false;
      m.astU = Math.min(1, m.astU + SHT.walk.creep * dt);
      if (m.astU >= SHT.walk.snapU) { m.astSnapT = 0; m.astFrom = m.astU; }
      return true;
    },
    assist(m, dt) { if (m.astSnapT >= 0) return; m.astU = Math.min(1, m.astU + dt / SHT.walk.assist); if (m.astU >= 1) m.onPlate = true; },
    done(m) { return m.onPlate; },
    end(m) { m.astU = 1; m.onPlate = true; m.astSnapT = -1; m.clickT = SHT.walk.pay; },
    onDone(m) { m.clickT = 0; m.sounds.click++; ringNote(3); },
    targets(m) { const ts = shmTelTs(m); shmTelTsAt(m, 0, shmShipW(shtA.copy(m.astP).add(shtE.set(0, SHT.astro.chest, 0)), shtB)); return ts; },
    ghost(m) { const t = m.ts[0]; if (t.off) return null; return shmTelPullGhost(shmTelWalkAxis(m), 1 - m.astU, SHT.walk.creep); },
    cue(m, ts) { const t = ts && ts[0]; if (!t || t.off) return null; const ax = shmTelWalkAxis(m); return ax.off ? null : mkCueAlong(t, ax, ax.len * (1 - m.astU), m.astSnapT < 0 && m.astU < 1); },
    assistTime() { return SHT.walk.assist; } },
  { key: "carry", icon: SHT_ICON.carry, gesture: "drag", pay: SHT.carry.pay,
    enter(m) { if (m.armFrom) { m.tip.copy(m.armTo); m.armFrom = null; } m.carU = 0; m.carSnapT = -1; m.atDoor = false; mkCarryBegin(m.k); },
    frame: shmTelCarryFrame,
    assist(m, dt) {
      if (m.carSnapT >= 0 || m.atDoor) return;
      const u = mkAssistU(m, SHT.carry.assist, dt);
      if (!m.aFrom) { m.aFrom = m.tip.clone(); m.aFromU = m.carU; }
      m.carU = m.aFromU + (1 - m.aFromU) * smoothstep(0, 1, u); shmTelRoute(m.carU, m.tip);
      if (u >= 1) { m.carU = 1; shmTelDoorTip(m.tip); m.atDoor = true; }
    },
    done(m) { return m.atDoor; },
    end(m) { m.carU = 1; shmTelDoorTip(m.tip); m.atDoor = true; m.carSnapT = -1; m.onPlate = true; m.astU = 1; },
    onDone(m) { m.sounds.clank++; thunk(); },
    targets(m) { const ts = shmTelTs(m); shmTelTsAt(m, 0, shmTelW(m, shtDoorL, shtA)); return ts; },
    ghost(m) { const t = m.ts[0]; if (t.off) return null; const pp = shmDockPolyPx(shmTelRoutePts(m)); return pp ? shmDockPolyGhost(pp, (1 - m.carU) * shmTelRouteLen() / SHT.carry.rate) : null; },
    cue(m) { return shmDockPolyCue(shmDockPolyPx(shmTelRoutePts(m)), !m.atDoor && m.carSnapT < 0); },
    assistTime() { return SHT.carry.assist; } },
  { key: "bolts", icon: SHT_ICON.bolts, gesture: "tap", pay: SHT.bolts.pay,
    frame(m, g) { const ts = shmTelRows[5].targets(m), i = mkTap(m.k, g, ts); if (i < 0 || m.bolt[i]) return false; shmTelBoltOut(m, i); return true; },
    assist(m, dt) { const i = m.bolt.indexOf(false); if (i < 0) return; if (m.aLastF !== frameCount - 1 || m.aBolt !== i) { m.aT = 0; m.aBolt = i; } m.aLastF = frameCount; m.aT += dt; if (m.aT >= SHT.bolts.assist) shmTelBoltOut(m, i); },
    done(m) { return m.bolt[0] && m.bolt[1] && m.bolt[2]; },
    end(m) { const B = SHT.bolts; m.bolt = [true, true, true]; m.boltT = [B.spinT, B.spinT, B.spinT]; m.openT = SHTS.door.openT; },
    onDone(m) { m.openT = 0; m.sounds.whoosh++; whoosh(); },
    targets(m) { const ts = shmTelTs(m); for (let i = 0; i < 3; i++) if (!m.bolt[i]) shmTelTsAt(m, i, shmTelW(m, shmTelBoltL(i, shtB), shtA)); return ts; },
    ghost(m) { const i = m.bolt.indexOf(false); if (i < 0) return null; const t = m.ts[i]; return t.off ? null : { kind: "tap", x: t.x, y: t.y }; },
    cue: mkCueTap,
    assistTime() { return 3 * SHT.bolts.assist; } },
  { key: "camera", icon: SHT_ICON.camera, gesture: "drag", pay: SHT.camera.pay,
    enter(m) { m.camPh = 0; m.camOut = 0; m.camIn = 0; m.stowT = -1; },
    frame(m, g, dt) {
      const C = SHT.camera;
      if (m.camPh === 1) { m.stowT = Math.min(C.stowT, m.stowT + dt); if (m.stowT >= C.stowT) m.camPh = 2; return false; }
      if (mkAlongStick(g, shmTelCamAxis(m)) <= 0) return false;
      if (m.camPh === 0) { m.camOut = Math.min(1, m.camOut + C.creep * dt); if (m.camOut >= 1) shmTelCamFree(m); }
      else m.camIn = Math.min(1, m.camIn + C.creep * dt);
      return true;
    },
    assist(m, dt) {
      const C = SHT.camera;
      if (m.camPh === 0) { m.camOut = Math.min(1, m.camOut + dt / C.assist); if (m.camOut >= 1) shmTelCamFree(m); }
      else if (m.camPh === 2) m.camIn = Math.min(1, m.camIn + dt / C.assist);
    },
    done(m) { return m.camPh === 2 && m.camIn >= 1; },
    end(m) { const C = SHT.camera; m.camOut = 1; m.camPh = 2; m.stowT = C.stowT; m.camIn = 1; m.lampT = C.lampT; },
    onDone(m) { m.lampT = 0; m.sounds.clunk++; thunk(); },
    targets(m) { const ts = shmTelTs(m); if (m.camPh !== 1) shmTelTsAt(m, 0, shmTelW(m, shmTelCamFront(m, shtB), shtA)); return ts; },
    ghost(m) { const t = m.ts[0]; if (t.off || m.camPh === 1) return null; return shmTelPullGhost(shmTelCamAxis(m), 1 - (m.camPh === 0 ? m.camOut : m.camIn), SHT.camera.creep); },
    cue(m, ts) { const t = ts && ts[0]; if (!t || t.off || m.camPh === 1) return null; const ax = shmTelCamAxis(m), u = m.camPh === 0 ? m.camOut : m.camIn; return ax.off ? null : mkCueAlong(t, ax, ax.len * (1 - u), u < 1); },
    assistTime() { return 2 * SHT.camera.assist + SHT.camera.stowT; } },
  { key: "wing", icon: SHT_ICON.wing, gesture: "hold", pay: SHT.wing.pay,
    // (a hold anywhere off the buttons works the old wing loose; then his pull along the new one unrolls it)
    frame(m, g, dt) {
      if (m.wOld < 1) { if (!g.touch) return false; m.wOld = Math.min(1, m.wOld + SHT.wing.hold * dt); if (m.wOld >= 1) shmTelWingFree(m); return true; }
      if (mkAlongStick(g, shmTelWingAxis(m)) <= 0) return false;
      m.wNew = Math.min(1, m.wNew + SHT.wing.creep * dt);
      return true;
    },
    assist(m, dt) {
      if (m.wOld < 1) { m.wOld = Math.min(1, m.wOld + dt / SHT.wing.assist); if (m.wOld >= 1) shmTelWingFree(m); }
      else m.wNew = Math.min(1, m.wNew + dt / SHT.wing.assist);
    },
    done(m) { return m.wNew >= 1; },
    end(m) { m.wOld = 1; m.wNew = 1; m.driftT = SHT.wing.driftT; m.litT = SHT.wing.litT; if (!m.owP) { m.owP = shmTelL(m, shmTelWingRoot(shtB), new THREE.Vector3()); } },
    onDone(m) { m.litT = 0; m.sounds.ting++; ringNote(4); },
    targets(m) {
      const ts = shmTelTs(m);
      if (m.wOld < 1) shmTelTsAt(m, 0, shmTelW(m, shmTelWingRoot(shtB).add(shtE.set(0, 0, SHTS.wingLen * 0.5)), shtA));
      else shmTelTsAt(m, 0, shmTelW(m, shmTelWingRoot(shtB).add(shtE.set(0, 0, SHTS.wingLen * m.wNew)), shtA));
      return ts;
    },
    ghost(m) { const t = m.ts[0]; if (t.off) return null; if (m.wOld < 1) return { kind: "hold", x: t.x, y: t.y }; return shmTelPullGhost(shmTelWingAxis(m), 1 - m.wNew, SHT.wing.creep); },
    cue(m, ts) { const t = ts && ts[0]; if (!t || t.off) return null; if (m.wOld < 1) return mkCueHold(ts, m.wOld); const ax = shmTelWingAxis(m); return ax.off ? null : mkCueAlong(t, ax, ax.len * (1 - m.wNew), m.wNew < 1); },
    assistTime() { return 2 * SHT.wing.assist; } },
  { key: "gyros", icon: SHT_ICON.gyros, gesture: "drag", pay: SHT.gyros.pay,
    enter(m) { m.gyHeld = -1; m.gyT = 0; mkCarryBegin(m.k); },
    frame: shmTelGyrosFrame,
    assist(m, dt) {
      const i = shmTelGyNext(m); if (i < 0) return;
      if (m.aLastF !== frameCount - 1 || m.aGy !== i) { m.aFrom = m.gyP[i].clone(); m.aT = 0; m.aGy = i; }
      m.aLastF = frameCount; m.aT += dt;
      m.gyP[i].copy(m.aFrom).lerp(shmTelSockL(i, shtA).add(shtE.set(SHT.gyros.size * 0.6, 0, 0)), smoothstep(0, 1, clamp(m.aT / SHT.gyros.assist, 0, 1)));
      if (m.aT >= SHT.gyros.assist) shmTelGySnap(m, i);
    },
    done(m) { return m.gyIn[0] && m.gyIn[1] && m.gyIn[2]; },
    end(m) {
      for (let i = 0; i < 3; i++) { shmTelGyIn(i, m.gyP[i]); m.gyIn[i] = true; m.gySnap[i] = null; }
      m.gyHeld = -1; m.shutT = SHTS.door.shutT; m.backT = -1; m.carU = 0; shmTelPlateTip(m.tip); m.armFrom = null; m.onPlate = false; m.astU = 0; m.atDoor = false;
    },
    onDone(m) { m.shutT = 0; m.backT = 0; m.sounds.chime++; chime(); },
    targets(m) { const ts = shmTelTs(m); for (let i = 0; i < 3; i++) if (!m.gyIn[i] && !m.gySnap[i]) shmTelTsAt(m, i, shmTelW(m, m.gyP[i], shtA)); return ts; },
    ghost(m) {
      const i = shmTelGyNext(m); if (i < 0) return null;
      shmPx(shmTelW(m, m.gyP[i], shtA), shtPx); shmPx(shmTelGySeatW(m, i, shtC), shtPx2);
      return shtPx.off || shtPx2.off ? null : { kind: "drag", x: shtPx.x, y: shtPx.y, tx: shtPx2.x, ty: shtPx2.y };
    },
    // (the one he carries -- or the next -- and ITS shape: a ring round it, a socket on its shape)
    cue(m) {
      const i = m.gyHeld >= 0 ? m.gyHeld : shmTelGyNext(m); if (i < 0) return null;
      shmPx(shmTelW(m, m.gyP[i], shtA), shtPx); shmPx(shmTelGySeatW(m, i, shtC), shtPx2);
      return shtPx.off || shtPx2.off ? null : { kind: "to", handle: { x: shtPx.x, y: shtPx.y }, socket: { x: shtPx2.x, y: shtPx2.y }, ring: true, shape: shmTelGyShape(m, i), bright: true };
    },
    assistTime() { return 3 * SHT.gyros.assist + SHT.gyros.snapT; } },
  { key: "release", icon: SHT_ICON.release, gesture: "hold", pay: SHT.release.pay,
    enter(m) { if (m.armFrom) { m.tip.copy(m.armTo); m.armFrom = null; } m.backT = -1; m.onPlate = false; m.astU = 0; m.rel = 0; if (!m.stowed) shmArmTo(m, shmStow, SHT.release.stowT); },
    frame(m, g, dt) { if (!g.touch) return false; m.rel = Math.min(1, m.rel + SHT.release.rate * dt); return true; },
    assist(m, dt) { m.rel = Math.min(1, m.rel + dt / SHT.release.assist); },
    done(m) { return m.rel >= 1; },
    end(m) { m.rel = 1; m.lidT = SHT.release.lidT; m.picT = SHT.release.sharpT; m.holdT = SHT.release.hold; m.chimed = true; m.tip.copy(shmStow); m.armFrom = null; m.stowed = true; },
    onDone(m) { m.lidT = 0; m.sounds.whoosh++; whoosh(); },
    targets(m) { const ts = shmTelTs(m); shmTelTsAt(m, 0, shmTelW(m, shtMidL, shtA)); return ts; },
    ghost(m) { const t = m.ts[0]; return t.off ? null : { kind: "hold", x: t.x, y: t.y }; },
    cue(m, ts) { return mkCueHold(ts, m.rel); },
    assistTime() { return SHT.release.assist; } },
  { key: "gallery", icon: SHT_ICON.gallery, gesture: "tap", pay: SHT.gallery.pay,
    enter(m) { m.galDown = false; },
    // (one big target: a finger landing on the picture and lifting on it, anywhere on it)
    frame(m, g) {
      if (g.down) m.galDown = shmTelOnPic(m, m.k.land);
      if (!g.up) return false;
      const ok = m.galDown && shmTelOnPic(m, m.k.now); m.galDown = false;
      if (!ok) return false;
      m.gal++; m.galT = 0; m.sounds.page++; ringNote(m.gal);
      return true;
    },
    assist(m, dt) { if (m.aLastF !== frameCount - 1) m.aT = 0; m.aLastF = frameCount; m.aT += dt; if (m.aT >= SHT.gallery.assist) { m.aT = 0; m.gal++; m.galT = 0; } },
    done(m) { return m.gal >= SHT_GAL; },
    end(m) { m.gal = SHT_GAL; m.galT = SHT.gallery.popT; },
    onDone(m) { m.sounds.chime++; chime(); },
    targets(m) { const ts = shmTelTs(m); shmTelTsAt(m, 0, shmTelPicW(m, shtA)); return ts; },
    ghost(m) { const t = m.ts[0]; return t.off ? null : { kind: "tap", x: t.x, y: t.y }; },
    cue: mkCueTap,
    assistTime() { return SHT_GAL * SHT.gallery.assist; } },
];
// the exact hands-off time of the whole act (the kit's sum)
function shmTelHandsOff() { return mkHandsOff(shmTelRows); }
// (v242) the gallery: how many pictures; the picture's middle (world); a screen point on the picture (its frame's rect as
// drawn, the picture facing him)
const SHT_GAL = 4;
function shmTelPicScale(m) { const R = SHT.release; return m.holdT >= 0 ? 1 + (R.grow - 1) * smoothstep(0, 1, clamp(m.holdT / R.growT, 0, 1)) : 1; }
function shmTelPicW(m, out) { return shmActW(shmTelPicAt(m.base, out, shmTelPicScale(m)), out, m); }
const shtPicC = { x: 0, y: 0 }, shtPicE = { x: 0, y: 0 }, shtCR = new THREE.Vector3(), shtCU = new THREE.Vector3(), shtPW = new THREE.Vector3(), shtPE = new THREE.Vector3();
function shmTelOnPic(m, p) {
  if (!p) return false;
  const P = SHT.release.pic, k = shmTelPicScale(m) * shScale();
  camera.updateMatrixWorld(); shtCR.setFromMatrixColumn(camera.matrixWorld, 0); shtCU.setFromMatrixColumn(camera.matrixWorld, 1);
  shmTelPicW(m, shtPW); shmPx(shtPW, shtPicC); if (shtPicC.off) return false;
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    shtPE.copy(shtPW).addScaledVector(shtCR, a * (P.w / 2 + P.frame) * k).addScaledVector(shtCU, b * (P.h / 2 + P.frame) * k); shmPx(shtPE, shtPicE);
    if (shtPicE.off) return false; x0 = Math.min(x0, shtPicE.x); x1 = Math.max(x1, shtPicE.x); y0 = Math.min(y0, shtPicE.y); y1 = Math.max(y1, shtPicE.y);
  }
  return p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1;
}

// ---- the steps' own parts ---------------------------------------------------------------------------------------
// 2: latched; the snares close and the knob is drawn home over `closeT`
function shmTelCaptured(m) { if (m.captured) return; m.captured = true; m.cap = 0; m.held = true; m.capFrom = [m.mark[0], m.mark[1]]; flags.shmGrips = (flags.shmGrips || 0) + 1; }
function shmTelCapClose(m, dt) {
  m.cap = Math.min(1, m.cap + dt / SHT.capture.closeT);
  const k = 1 - smoothstep(0, 1, m.cap), f = m.capFrom || [0, 0]; m.mark[0] = f[0] * k; m.mark[1] = f[1] * k;
}
// 4: past snapU the step finishes by itself (a lifted finger too)
function shmTelWalkSnap(m, dt) {
  m.astSnapT += dt;
  m.astU = m.astFrom + (1 - m.astFrom) * smoothstep(0, 1, clamp(m.astSnapT / SHT.walk.snapT, 0, 1));
  if (m.astSnapT >= SHT.walk.snapT) { m.astU = 1; m.onPlate = true; m.astSnapT = -1; }
}
// 5: his drag moves the hand along the route the way he pulls along it on the screen (forward or back)
function shmTelCarryFrame(m, g, dt) {
  const P = SHT.carry;
  if (m.carSnapT >= 0) {
    m.carSnapT += dt;
    m.carU = m.carSnapFrom + (1 - m.carSnapFrom) * smoothstep(0, 1, clamp(m.carSnapT / P.snapT, 0, 1)); shmTelRoute(m.carU, m.tip);
    if (m.carSnapT >= P.snapT) { m.carU = 1; shmTelDoorTip(m.tip); m.atDoor = true; m.carSnapT = -1; }
    return false;
  }
  if (m.atDoor) return false;
  if (mkCarried(m.k, g)) return false;
  if (!g.cmd) return false;
  const dir = shmTelCarryDir(m);
  if (!dir) return false;
  const a = g.bank * dir.x - g.pitch * dir.y;
  if (Math.abs(a) < MK.deadzone) return false;
  m.carU = clamp(m.carU + a * P.rate * dt / shmTelRouteLen(), 0, 1);
  shmTelRoute(m.carU, m.tip);
  const e = shmTelDoorTip(shtA);
  let snap = m.tip.distanceTo(e) < P.snapR;
  if (!snap) { shmPx(shmShipW(m.tip, shtB), shtPx); shmPx(shmShipW(e, shtB), shtPx2); snap = !shtPx.off && !shtPx2.off && Math.hypot(shtPx.x - shtPx2.x, shtPx.y - shtPx2.y) < P.snapK * mkHitR(); }
  if (snap) { m.carSnapT = 0; m.carSnapFrom = m.carU; }
  return true;
}
// (the way his drag must go, on the screen: from the hand toward a point well ahead on the route -- the door itself when
// that is drawn too close; v241's first cut looked 3 % ahead, and from the seat the route's start runs straight away from
// the camera, so the two points fell on one pixel and no drag moved it)
const shtDir = { x: 0, y: 0 };
function shmTelCarryDir(m) {
  shmPx(shmShipW(shmTelRoute(m.carU, shtA), shtB), shtPx);
  if (shtPx.off) return null;
  for (const ahead of [0.3, 1]) {
    shmPx(shmShipW(shmTelRoute(Math.min(1, m.carU + ahead), shtA), shtB), shtPx2);
    if (shtPx2.off) continue;
    const dx = shtPx2.x - shtPx.x, dy = shtPx2.y - shtPx.y, d = Math.hypot(dx, dy);
    if (d >= SHT.carry.dirPx) { shtDir.x = dx / d; shtDir.y = dy / d; return shtDir; }
  }
  return null;
}
// 6: a bolt spins out
function shmTelBoltOut(m, i) { if (m.bolt[i]) return; m.bolt[i] = true; m.boltT[i] = 0; m.sounds.boing++; ringNote(1 + i); flags.shmTelBolts = (flags.shmTelBolts || 0) + 1; }
// 7: the old camera, all the way out: it floats to the rack by itself; the new one is at the track's end
function shmTelCamFree(m) { m.camPh = 1; m.stowT = 0; m.sounds.beep++; satBeep(); }
// the front of the camera he pulls (local)
function shmTelCamFront(m, out) {
  const C = SHT.camera;
  if (m.camPh === 0) return shmTelCamInL(out).add(shtE.set(C.track * m.camOut + C.size / 2, 0, 0));
  return shmTelCamOutL(out).add(shtE.set(-C.track * m.camIn + C.size / 2, 0, 0));
}
// 8: the old wing loose: it drifts away from where it is (the act's frame)
function shmTelWingFree(m) { if (m.driftT >= 0) return; m.driftT = 0; m.owP = shmTelL(m, shmTelWingRoot(shtB), new THREE.Vector3()); m.owV = shmTelWingAway(new THREE.Vector3()); m.sounds.whoosh++; whoosh(); }
// (v241 review) the old wing's drift, in the act's frame: away from the lens of the wing step's camera (the view he has),
// and up the tube -- never toward him, and up and away from the astronaut at the bay's far side
function shmTelWingAway(out) {
  const V = SHT.cam.views.wing[state.viewChase ? 0 : 1], e = V[0] * DEG, az = V[1] * DEG, W = SHT.wing;
  return out.set(-Math.sin(az) * Math.cos(e) * W.away, -Math.sin(e) * W.away + W.up, -Math.cos(az) * Math.cos(e) * W.away);
}
// 9: the gyros
function shmTelGyNext(m) { for (let i = 0; i < 3; i++) if (!m.gyIn[i] && !m.gySnap[i]) return i; return -1; }
function shmTelGySnap(m, i) { if (m.gyIn[i] || m.gySnap[i]) return; m.gySnap[i] = { from: m.gyP[i].clone(), t: 0 }; if (m.gyHeld === i) m.gyHeld = -1; }
const shtCamR = new THREE.Vector3(), shtCamU = new THREE.Vector3();
function shmTelGyrosFrame(m, g, dt) {
  for (let i = 0; i < 3; i++) {   // (each snap finishing by itself, a pop)
    const S = m.gySnap[i]; if (!S) continue;
    S.t += dt; mkSnapAt(S.from, shmTelGyIn(i, shtA), S.t, SHT.gyros.snapT, m.gyP[i]);
    if (S.t >= SHT.gyros.snapT) { shmTelGyIn(i, m.gyP[i]); m.gyIn[i] = true; m.gySnap[i] = null; m.sounds.pop++; deepPop(); flags.shmTelGyros = (flags.shmTelGyros || 0) + 1; }
  }
  if (mkCarried(m.k, g)) return false;
  if (g.down) { m.gyHeld = -1; const ts = shmTelRows[8].targets(m), i = mkNearest(ts, g.land.x, g.land.y); if (i >= 0) { m.gyHeld = i; m.gyMoved = true; } }
  const i = m.gyHeld;
  if (i < 0) return false;
  if (g.up || !g.touch) {
    // let go: within its own shape's snap radius it goes in; anywhere else it stays where it was let go
    m.gyHeld = -1;
    if (mkSeatTake(shmTelW(m, m.gyP[i], shmSeatTh), shmTelGySeatW(m, i, shmSeatW), shmTelGyShape(m, i), SHT.gyros.snapK)) shmTelGySnap(m, i);
    return false;
  }
  if (!g.dx && !g.dy) return true;
  // carried with the finger: in its plane facing him (the camera's right and up), at its own depth
  camera.updateMatrixWorld();
  shtCamR.setFromMatrixColumn(camera.matrixWorld, 0); shtCamU.setFromMatrixColumn(camera.matrixWorld, 1);
  const w = shmTelW(m, m.gyP[i], shtA), mpp = shmPxSize(w, 1) / shScale();
  const K = mkCarryKeep(w, g.dx, g.dy);   // (v244, the reach: never carried off the screen or under a control)
  shtB.copy(shtCamR).multiplyScalar(K.dx * mpp).addScaledVector(shtCamU, -K.dy * mpp);
  shtQ.copy(m.camQ).invert(); shtB.applyQuaternion(shtQ).applyQuaternion(shtYawQi);
  m.gyP[i].add(shtB);
  return true;
}
// (the arm) its elbow swung UP (and a touch to port) while it is out of its stow, blended in by how far the hand is from
// home -- the arm then comes down to the plate and the door from above, never across the door's face (v241 r: the
// first cut's port elbow ran the lower boom over the door and the gyros)
const shtPoleV = new THREE.Vector3(), shtPoleS = new THREE.Vector3();
function shmTelPole(m) {
  const w = clamp(m.tip.distanceTo(shmStow) / SHT.arm.poleD, 0, 1);
  return shtPoleV.copy(shmPole).lerp(shtPoleS.fromArray(SHT.arm.pole).normalize(), w).normalize();
}

// ---- every frame ------------------------------------------------------------------------------------------------
function shmTelFrame(m, dt) {
  m.t += dt;
  if (m.carried && !state.touching) m.carried = false;
  if (shmCamCut()) shm.camW = 1;
  if (m.step !== "home") {
    const was = m.k.i + "/" + m.k.phase;
    if (!m.k.fin && m.k.rows[m.k.i].key === "capture" && m.k.phase === "do") shmSightPlace(m);
    mkFrame(m, m.k, dt);
    m.step = m.k.fin ? "done" : SHT_STEPS[m.k.i];
    if (was !== m.k.i + "/" + m.k.phase) flags.shmStep = m.step;
    if (m.k.fin && !m.fin) {
      // the act over: the telescope and its picture left where they are, in space; the astronaut rides home in the bay
      m.fin = true; m.finT = 0; m.given = true; m.dragHeld = !!state.touching;
      m.frameP = sh.P.clone();
      flags.shmPayoffs = (flags.shmPayoffs || 0) + 1;
    }
  }
  if (m.fin) m.finT += dt;
  if (m.dragHeld && !state.touching) m.dragHeld = false;
  // what moves by itself: the glint, the latch, the click, the bolts, the door, the camera's lamp, the old wing's drift,
  // the new wing's cells, the gyros' pop-in, the way back, the lid and the picture
  const S = SHT;
  if (m.glintT >= 0 && m.glintT < S.star.glint) m.glintT += dt;
  if (m.latchT >= 0 && m.latchT < S.lower.latchT) m.latchT = Math.min(S.lower.latchT, m.latchT + dt);
  if (m.clickT >= 0) m.clickT += dt;
  for (let i = 0; i < 3; i++) if (m.boltT[i] >= 0 && m.boltT[i] < S.bolts.spinT) m.boltT[i] = Math.min(S.bolts.spinT, m.boltT[i] + dt);
  if (m.openT >= 0 && m.openT < SHTS.door.openT) m.openT = Math.min(SHTS.door.openT, m.openT + dt);
  if (m.shutT >= 0 && m.shutT < SHTS.door.shutT) m.shutT = Math.min(SHTS.door.shutT, m.shutT + dt);
  if (m.lampT >= 0 && m.lampT < S.camera.lampT) m.lampT = Math.min(S.camera.lampT, m.lampT + dt);
  if (m.driftT >= 0 && m.driftT < S.wing.driftT) m.driftT = Math.min(S.wing.driftT, m.driftT + dt);
  if (m.litT >= 0 && m.litT < S.wing.litT) m.litT = Math.min(S.wing.litT, m.litT + dt);
  if (m.gyT >= 0) m.gyT += dt;
  if (m.lidT >= 0 && m.lidT < S.release.lidT) m.lidT = Math.min(S.release.lidT, m.lidT + dt);
  if (m.lidT >= S.release.lidT && m.picT < 0) m.picT = 0;
  if (m.picT >= 0 && m.picT < S.release.sharpT) { m.picT = Math.min(S.release.sharpT, m.picT + dt); if (m.picT >= S.release.sharpT && !m.chimed) { m.chimed = true; m.sounds.chime++; chime(); } }
  if (m.picT >= S.release.sharpT && m.holdT < 0) m.holdT = 0;
  if (m.holdT >= 0 && m.holdT < S.release.hold) m.holdT = Math.min(S.release.hold, m.holdT + dt);
  if (m.galT >= 0 && m.galT < S.gallery.popT) m.galT = Math.min(S.gallery.popT, m.galT + dt);
  shmArmFrame(m, dt);
  shmTelBody(m, dt);
  if (sh.w && (sh.phase === "reentry" || sh.phase === "glide" || sh.phase === "final" || sh.phase === "rollout" || sh.phase === "stopped")) m.gone = true;
  shmTelCamFrame(m, dt);
  shmTelDraw(m);
}
// where the telescope, the hand and the astronaut are, from the act's state
function shmTelBody(m, dt) {
  const i = m.k.fin ? 10 : m.k.i, home = m.step === "home";
  if (m.skipRise) {
    const R = m.skipRise; R.t += dt;
    m.base.copy(R.from).addScaledVector(shmUp, SHT.skipRise * smoothstep(0, 1, clamp(R.t / SHT.skipT, 0, 1)));
  } else if (!home) {
    if (i === 0) shmTelApproach(m.app, m.base);
    else if (i === 1) m.base.copy(shtHover);
    else if (i === 2) m.base.copy(shtHover).lerp(shtSeat, smoothstep(0, 1, m.low));
    else if (i >= 9) m.base.copy(shtSeat).addScaledVector(shmUp, SHTS.rise * smoothstep(0, 1, m.rel));
    else m.base.copy(shtSeat);
  }
  // the way back (step 9's payoff): the arm carries the astronaut back along the route, then they step home
  if (m.backT >= 0 && !home) {
    const G = SHT.gyros; m.backT += dt;
    if (m.backT < G.backT) { m.carU = 1 - smoothstep(0, 1, m.backT / G.backT); shmTelRoute(m.carU, m.tip); m.onPlate = true; m.astU = 1; m.atDoor = false; }
    else { m.carU = 0; shmTelPlateTip(m.tip); m.onPlate = false; m.astU = 1 - smoothstep(0, 1, clamp((m.backT - G.backT) / G.homeT, 0, 1)); if (m.backT >= G.backT + G.homeT) { m.astU = 0; m.backT = -1; } }
  }
  // the hand: on the pin while it holds the telescope (or off it by the knob before the capture)
  if (!m.armFrom && !home) {
    if (i === 1) {
      const C = SHT.capture, e = m.captured ? smoothstep(0, 1, m.cap) : 0;
      shmTelAt(m.base, shtE.copy(shtPinL).add(shtD.set(-SHTS.pre * (1 - e), -m.mark[1] * C.nudge, -m.mark[0] * C.nudge)), m.tip);
    } else if (i === 2 && m.held) shmTelPinAt(m.base, m.tip);
  }
  // the fingers: open reaching, shut holding the pin or the plate
  const out = !m.stowed || m.armFrom;
  m.fingers = !out ? 0 : m.held ? 0 : i === 1 ? 1 - (m.captured ? m.cap : 0) : (m.onPlate || i === 3 || i === 4) && !m.armFrom ? 0 : 1;
  // the astronaut: on the plate (the hand's end), or along their short way between home and the plate
  if (m.onPlate) shmTelPlateFeet(m.tip, m.astP);
  else {
    const u = clamp(m.astU, 0, 1);
    shmTelPlateFeet(shmTelPlateTip(shtA), shtB);
    m.astP.copy(shtHome).lerp(shtB, u).addScaledVector(shmUp, SHT.walk.hop * Math.sin(Math.PI * u));
  }
}
// the kit's displays for this frame (none in pieces, after the house or the end)
function shmTelDraw(m) {
  if (m.step === "home" || m.fin || state.exploding || !shActive()) { mkHide(); return; }
  m.kitWait = shmKitWait(m, SHT.cam.settle);
  mkDraw(m, m.k, state.gameT || 0);
  const capt = m.k.rows[m.k.i].key === "capture" && m.k.phase === "do" && !m.k.fin;
  mkSightShow(capt, capt ? mk.sight : null);
  if (capt && mk.sight) mkSightDraw(m.mark[0], m.mark[1], shmCapGeo().s, m.captured, m.cap, m.captured ? 0 : (m.k.lvl >= 1 ? MK.pulse.strong : MK.pulse.base) * (0.5 + 0.5 * Math.sin((state.gameT || 0) * MK.pulse.rate)), shmCapGeo().k * mk.sight.R);
}
// the harness's staging door: this flight's telescope put at step n (1-based) -- never called by the game
function shmTelStage(n) {
  if (!shmKitStage("telescope", n, SHT_STEPS)) return false;
  shmTelBody(sh.m, 0);
  return true;
}
// THE HOUSE, at any step: the kit gone that frame; the arm home; the astronaut put straight back at its place in the bay
// (never left outside); the telescope -- with all that is on it -- floats up out of the bay and is left in space (taken
// away once out of his picture); the old camera, if it was on its way to the rack, in the rack
function shmTelSkip(m) {
  mkHide();
  m.frameP = sh.P.clone();
  if (!m.stowed || m.armFrom) shmArmTo(m, shmStow, SHMA.skipStowT);
  m.held = false; m.onPlate = false; m.astU = 0; m.astSnapT = -1; m.backT = -1; m.carSnapT = -1; m.astP.copy(shtHome);
  m.gyHeld = -1;
  if (m.camPh === 1) { m.stowT = SHT.camera.stowT; m.camPh = 2; }
  if (m.k && m.k.i >= 1) m.skipRise = { from: m.base.clone(), t: 0 };
  m.step = "home"; m.skipT0 = m.t;
  m.dragHeld = false;
}
function shmTelDragMine(m) { return (!m.skipped && !m.given) || m.dragHeld; }
// (A1) the chase's weight toward the act's framing: held where it is while a finger is down
function shmTelCamW(m) { return !m.skipped && m.step !== "home" && !m.fin ? (state.touching ? shm.camW : 1) : 0; }
function shmTelAft(m) { return !m.skipped && m.step !== "home" && !m.fin; }
function shmTelHouseCalm(m) { return !m.given && m.step !== "home"; }
function shmTelCamHeld(m) { return !m.skipped && m.step !== "home" && !m.fin && !!state.touching; }
// (Q-44 j, the dock's) the world below not drawn under the act's camera in orbit
function shmTelWorld() { const m = sh.m; return !!(m && m.key === "telescope" && !state.exploding && sh.phase === "orbit" && m.step !== "home" && !m.fin && (shmAftView() || (!!state.viewChase && shm.camW > 0))); }

// ---- THE CAMERAS (the dock's, A1): a step's framing measured ONCE as it begins, over everything the step will move ----
// the picture's middle (raw, the act's frame): beside the risen telescope, to the chase camera's right
// (k: the picture's growth -- v242: it grows outward, its near edge kept off the telescope)
function shmTelPicAt(base, out, k = 1) {
  const P = SHT.release.pic, az = SHT.cam.views.release[0][1] * DEG;
  return out.copy(base).add(shtMidL).add(shtE.set(Math.cos(az), 0, -Math.sin(az)).multiplyScalar(SHTS.eqR + P.side + (P.w / 2 + P.frame) * k - P.frame)).add(shtD.set(0, P.up, 0));
}
const shtRisen = new THREE.Vector3().copy(shtSeat).add(new THREE.Vector3(0, SHTS.rise, 0));
function shmTelCamPts(m, key) {
  shdCamN = 0;
  const L = SHTS.len, ball = (c, r) => shmDockCamBall(m, c, r), ch = SHT.astro.chest + SHT.arm.plateUp;
  const telBall = (base, r) => { ball(shtC.copy(base).add(shtE.set(0, 0.2, 0)), r); ball(shtC.copy(base).add(shtE.set(0, L - 0.2, 0)), r); };
  if (key === "star") {
    for (const p of SHD_SHIP) shmDockCamAdd(m, shtA.fromArray(p));
    const u0 = SHT.cam.appFrom;
    for (let i = 0; i <= 8; i++) shmDockCamAdd(m, shmTelApproach(u0 + (1 - u0) * i / 8, shtC));
    telBall(shtHover, SHTS.eqR);
  } else if (key === "capture") {
    telBall(shtHover, SHTS.eqR); ball(shmTelPre(shtD), 1.4);
  } else if (key === "lower") {
    telBall(shtHover, SHTS.eqR); telBall(shtSeat, SHTS.eqR); ball(shtD.copy(shtSeat).add(shtE.set(0, -0.2, 0)), SHT.bay.tableR);
  } else if (key === "astronaut") {
    ball(shtD.copy(shtHome).add(shtE.set(0, ch, 0)), 1.3); ball(shmTelPlateFeet(shmTelPlateTip(shtD), shtD).add(shtE.set(0, ch, 0)), 1.3); ball(shtPostTop, 0.6);
  } else if (key === "carry") {
    for (let i = 0; i <= 6; i++) ball(shmTelRoute(i / 6, shtD).add(shtE.set(0, ch, 0)), 1.3);
    ball(shmTelAt(shtSeat, shtDoorL, shtD), SHTS.door.h * 0.6);
  } else if (key === "bolts") {
    ball(shmTelAt(shtSeat, shtDoorL, shtD), SHTS.door.h * 0.7); ball(shmTelDoorTip(shtD).add(shtE.set(0, ch, 0)), 1.1);
  } else if (key === "camera") {
    ball(shmTelAt(shtSeat, shtDoorL, shtD), SHTS.door.h * 0.6); ball(shmTelAt(shtSeat, shmTelCamOutL(shtC).add(shtE.set(SHT.camera.size / 2, 0, 0)), shtD), SHT.camera.size * 0.9);
  } else if (key === "wing") {
    ball(shmTelAt(shtSeat, shmTelWingRoot(shtC), shtD), SHTS.wingW * 0.7); ball(shmTelAt(shtSeat, shmTelWingRoot(shtC).add(shtE.set(0, 0, SHTS.wingLen)), shtD), SHTS.wingW * 0.8);
  } else if (key === "gyros") {
    ball(shmTelAt(shtSeat, shtDoorL, shtD), SHTS.door.h * 0.55);
    for (let i = 0; i < 3; i++) ball(shmTelAt(shtSeat, shmTelGyHome(i, shtC), shtD), SHT.gyros.size * 0.8);
  } else if (key === "release") {
    telBall(shtSeat, SHTS.eqR); telBall(shtRisen, SHTS.eqR);
    const P = SHT.release.pic, c = shmTelPicAt(shtRisen, new THREE.Vector3(), SHT.release.grow);
    ball(c, (Math.hypot(P.w, P.h) / 2 + P.frame) * SHT.release.grow);
  } else if (key === "gallery") {
    // (v242: the picture big, the telescope beside it)
    const P = SHT.release.pic, c = shmTelPicAt(m.base, new THREE.Vector3(), SHT.release.grow);
    ball(c, (Math.hypot(P.w, P.h) / 2 + P.frame) * SHT.release.grow);
  }
  return shdCamPts.slice(0, shdCamN);
}
// the picture's rect for a step's framing (ndc): the sight's place taken out at the capture; a ring a touch radius inside
const shtRectN = { x0: 0, x1: 0, y0: 0, y1: 0 };
function shmTelRect(key) {
  const r = shmRectPx(true), W = innerWidth, H = innerHeight, o = { x0: r.x0, x1: r.x1, y0: r.y0, y1: r.y1 };
  if (key === "capture") { const p = mkSightPlace(r, SHS.capture.size, SHS.capture.sizePx), pad = MK.strip.pad; if (p.edge === "right") o.x1 = Math.min(o.x1, p.cx - p.R - 2 * pad); else o.y1 = Math.min(o.y1, p.cy - p.R - 2 * pad); }
  else { const i = mkHitR(); o.x0 += i; o.x1 -= i; o.y0 += i; o.y1 -= i; }
  if (o.x1 - o.x0 < 40) { const c = (o.x0 + o.x1) / 2; o.x0 = c - 20; o.x1 = c + 20; }
  if (o.y1 - o.y0 < 40) { const c = (o.y0 + o.y1) / 2; o.y0 = c - 20; o.y1 = c + 20; }
  shtRectN.x0 = o.x0 / W * 2 - 1; shtRectN.x1 = o.x1 / W * 2 - 1; shtRectN.y0 = 1 - o.y1 / H * 2; shtRectN.y1 = 1 - o.y0 / H * 2;
  return shtRectN;
}
const shtFwd = new THREE.Vector3(), shtUp = new THREE.Vector3(), shtPos = new THREE.Vector3(), shtLook = new THREE.Vector3(), shtCamL0 = new THREE.Vector3();
function shmTelCamFrame(m, dt) {
  const chase = !!state.viewChase;
  if (m.step === "home" || m.fin) { m.cSnap = true; return; }
  const rp = shmRectPx(true), key = SHT_STEPS[m.k.i], ckey = key + "/" + (chase ? 1 : 0) + "/" + innerWidth + "x" + innerHeight + "/" + Math.round(rp.x0) + "," + Math.round(rp.y0) + "," + Math.round(rp.x1) + "," + Math.round(rp.y1);
  if (ckey !== m.camKey) {
    m.camKey = ckey;
    if (shmCamCut()) m.cSnap = true;
    const V = SHT.cam.views[key][chase ? 0 : 1], q = m.camQ;
    shtUp.set(0, 1, 0).applyQuaternion(q);
    const e = V[0] * DEG, az = V[1] * DEG;
    shtFwd.set(-Math.sin(az) * Math.cos(e), -Math.sin(e), -Math.cos(az) * Math.cos(e)).applyQuaternion(q);
    const pts = shmTelCamPts(m, key);
    shmDockFit(shtFwd, shtUp, pts, shmTelRect(key), shtPos, shtLook, SHT.cam.passes, SHT.cam.fill, SHT.cam.near * shScale());
    const o = m.frameP || sh.P;
    m.tP.copy(shtPos).sub(o); m.tL.copy(shtLook).sub(o);
    // (v244, the reach) corrected until every target with its touch radius, its track and where it goes sit in the safe rect
    mkReachFit(m, m.k, o, m.tP, m.tL, shtUp);
    if (!m.cP) { m.cP = m.tP.clone(); m.cL = m.tL.clone(); m.cSnap = false; }
  }
  if (m.cSnap) { m.cP.copy(m.tP); m.cL.copy(m.tL); m.cSnap = false; }
  // (A1) never under his finger: eased only while no finger is down
  else if (!state.touching) { const k = 1 - Math.exp(-dt / (SHM.cam.ease * (m.camOff > SHT.cam.settle ? 1 : MK.reach.tail))); m.cP.lerp(m.tP, k); m.cL.lerp(m.tL, k); }   // (v244: its last half metre quicker)
  m.camOff = Math.max(m.cP.distanceTo(m.tP), m.cL.distanceTo(m.tL)) / shScale();
  shmReachRefit(m, SHT.cam.settle);
}
function shmTelChase(m, nose, out, what) { if (!m.cP) return out.set(0, 0, 0); return out.copy(what === "off" ? m.cP : m.cL); }
function shmTelSeat(m, dt) {
  if (!m.cP) shmTelCamFrame(m, dt);
  camera.position.copy(sh.P).add(m.cP);
  camera.up.set(0, 1, 0).applyQuaternion(m.camQ);
  camera.lookAt(shtCamL0.copy(sh.P).add(m.cL));
}

// ---- built once, on the act's own stream ---------------------------------------------------------------------------
// its first picture: a nebula round a spiral galaxy and its stars, drawn here (no text); and the same, blurred (drawn
// down to a few pixels and back up, smoothed -- no canvas filter)
function shmTelPictures() {
  const W = 320, H = 220, c = document.createElement("canvas"); c.width = W; c.height = H;
  const x = c.getContext("2d");
  if (!x) return null;
  let s = 41241; const r = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };   // (its own: no stream)
  const bg = x.createRadialGradient(W * 0.55, H * 0.5, 10, W * 0.5, H * 0.5, W * 0.7); bg.addColorStop(0, "#1a1440"); bg.addColorStop(1, "#04050c");
  x.fillStyle = bg; x.fillRect(0, 0, W, H);
  x.globalCompositeOperation = "lighter";
  const blob = (cx, cy, rr, col) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, rr); g.addColorStop(0, col); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, rr, 0, Math.PI * 2); x.fill(); };
  // the nebula: pink, orange, cyan and violet clouds
  for (const [cx, cy, rr, col] of [[70, 70, 70, "rgba(255,70,160,0.55)"], [110, 140, 80, "rgba(255,150,60,0.45)"], [60, 160, 55, "rgba(120,90,255,0.5)"], [140, 60, 50, "rgba(60,210,255,0.4)"], [95, 105, 40, "rgba(255,230,180,0.5)"]]) blob(cx, cy, rr, col);
  // the galaxy: a bright middle and two arms of dots
  blob(232, 104, 46, "rgba(255,240,200,0.9)"); blob(232, 104, 16, "rgba(255,255,255,1)");
  for (let arm = 0; arm < 2; arm++) for (let k = 0; k < 90; k++) {
    const t = k / 90, a = arm * Math.PI + t * 4.2, rad = 8 + t * 62, px = 232 + Math.cos(a) * rad * 1.15, py = 104 + Math.sin(a) * rad * 0.62;
    x.fillStyle = `rgba(${150 + 100 * (1 - t) | 0},${200 + 40 * (1 - t) | 0},255,${0.85 - 0.5 * t})`; x.beginPath(); x.arc(px, py, 3.2 - 1.8 * t, 0, Math.PI * 2); x.fill();
  }
  // the stars, a few with crosses
  for (let k = 0; k < 70; k++) { x.fillStyle = "rgba(255,250,235," + (0.5 + 0.5 * r()).toFixed(2) + ")"; x.fillRect(r() * W, r() * H, 1.6, 1.6); }
  x.strokeStyle = "rgba(255,255,255,0.9)"; x.lineWidth = 1.6;
  for (const [px, py, L] of [[28, 26, 9], [292, 30, 8], [170, 190, 10], [300, 186, 7]]) { x.beginPath(); x.moveTo(px - L, py); x.lineTo(px + L, py); x.moveTo(px, py - L); x.lineTo(px, py + L); x.stroke(); blob(px, py, L * 0.8, "rgba(255,255,255,0.8)"); }
  x.globalCompositeOperation = "source-over";
  // blurred: down to 20 x 14 and back up, smoothed, twice
  const b = document.createElement("canvas"); b.width = W; b.height = H;
  const sm = document.createElement("canvas"); sm.width = 20; sm.height = 14;
  const md = document.createElement("canvas"); md.width = 40; md.height = 28;
  const xs = sm.getContext("2d"), xm = md.getContext("2d"), xb = b.getContext("2d");
  if (!xs || !xm || !xb) return null;
  for (const q of [xs, xm, xb]) { q.imageSmoothingEnabled = true; }
  xs.drawImage(c, 0, 0, 20, 14); xm.drawImage(sm, 0, 0, 40, 28); xb.drawImage(md, 0, 0, W, H);
  return { sharp: new THREE.CanvasTexture(c), blur: new THREE.CanvasTexture(b) };
}
// (v242) the gallery's four pictures, drawn here in the first one's style (no text): pillars of gas, a deep field of
// galaxies, Jupiter, Saturn
function shmTelGallery() {
  const W = 320, H = 220;
  let s = 42242; const r = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };   // (its own: no stream)
  const make = (draw) => { const c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d"); if (!x) return null; draw(x); return new THREE.CanvasTexture(c); };
  const blobOn = (x) => (cx, cy, rr, col) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, rr); g.addColorStop(0, col); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, rr, 0, Math.PI * 2); x.fill(); };
  const stars = (x, n) => { for (let k = 0; k < n; k++) { x.fillStyle = "rgba(255,250,235," + (0.4 + 0.6 * r()).toFixed(2) + ")"; x.fillRect(r() * W, r() * H, 1.6, 1.6); } };
  const ball = (x, cx, cy, R, bands) => {
    x.save(); x.beginPath(); x.arc(cx, cy, R, 0, Math.PI * 2); x.clip();
    for (let k = 0; k < bands.length; k++) { x.fillStyle = bands[k]; x.fillRect(cx - R, cy - R + k * 2 * R / bands.length, 2 * R, 2 * R / bands.length + 1); }
    return () => { const g = x.createRadialGradient(cx - R * 0.3, cy - R * 0.3, R * 0.4, cx, cy, R * 1.05); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,0.5)"); x.fillStyle = g; x.fillRect(cx - R, cy - R, 2 * R, 2 * R); x.restore(); };
  };
  const out = [
    // pillars of gas: tall brown columns, lit at their tops, rising out of a glowing orange and teal cloud
    make(x => {
      const bg = x.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, "#0d2a3a"); bg.addColorStop(1, "#3a2010"); x.fillStyle = bg; x.fillRect(0, 0, W, H);
      const b = blobOn(x); x.globalCompositeOperation = "lighter";
      for (const [cx, cy, rr, col] of [[90, 60, 90, "rgba(60,200,220,0.35)"], [230, 70, 100, "rgba(255,170,80,0.35)"], [160, 170, 120, "rgba(255,120,60,0.3)"]]) b(cx, cy, rr, col);
      stars(x, 50); x.globalCompositeOperation = "source-over";
      for (const [px, w, top] of [[70, 44, 40], [160, 54, 18], [250, 40, 70]]) {
        x.fillStyle = "#4a3220"; x.beginPath(); x.moveTo(px - w / 2, H); x.quadraticCurveTo(px - w * 0.6, top + 40, px - w * 0.25, top); x.quadraticCurveTo(px, top - 12, px + w * 0.25, top); x.quadraticCurveTo(px + w * 0.6, top + 40, px + w / 2, H); x.closePath(); x.fill();
        x.strokeStyle = "rgba(255,200,120,0.7)"; x.lineWidth = 2.5; x.stroke();
        x.globalCompositeOperation = "lighter"; b(px, top + 4, 14, "rgba(255,220,160,0.6)"); x.globalCompositeOperation = "source-over";
      }
    }),
    // a deep field: dozens of little galaxies of every colour and shape on black
    make(x => {
      x.fillStyle = "#03040a"; x.fillRect(0, 0, W, H); stars(x, 40);
      const b = blobOn(x); x.globalCompositeOperation = "lighter";
      const cols = ["255,220,150", "150,190,255", "255,150,120", "255,255,230", "200,160,255"];
      for (let k = 0; k < 46; k++) {
        const cx = r() * W, cy = r() * H, rr = 4 + r() * r() * 22, col = cols[(r() * cols.length) | 0];
        x.save(); x.translate(cx, cy); x.rotate(r() * Math.PI); x.scale(1, 0.35 + r() * 0.65);
        b(0, 0, rr, "rgba(" + col + ",0.85)"); b(0, 0, rr * 0.35, "rgba(255,255,255,0.9)"); x.restore();
      }
      x.globalCompositeOperation = "source-over";
    }),
    // Jupiter: a big banded ball, its great red spot
    make(x => {
      x.fillStyle = "#04050c"; x.fillRect(0, 0, W, H); stars(x, 40);
      const cx = W / 2, cy = H / 2, done = ball(x, cx, cy, 92, ["#e8d6b0", "#c8925a", "#f0e2c4", "#b4703e", "#e6cfa0", "#9a5a34", "#efe0c0", "#c48a56", "#e8d6b0"]);
      x.fillStyle = "#c0442e"; x.beginPath(); x.ellipse(cx + 30, cy + 28, 22, 12, 0, 0, Math.PI * 2); x.fill();
      x.fillStyle = "#e07050"; x.beginPath(); x.ellipse(cx + 30, cy + 28, 12, 6, 0, 0, Math.PI * 2); x.fill();
      done();
    }),
    // Saturn: a pale gold ball in its wide rings
    make(x => {
      x.fillStyle = "#04050c"; x.fillRect(0, 0, W, H); stars(x, 40);
      const cx = W / 2, cy = H / 2, tilt = -0.3;
      const ring = (front) => { x.save(); x.translate(cx, cy); x.rotate(tilt); for (const [rr, col, lw] of [[132, "rgba(200,180,140,0.8)", 10], [112, "rgba(240,220,170,0.95)", 16], [94, "rgba(210,190,150,0.7)", 8]]) { x.strokeStyle = col; x.lineWidth = lw; x.beginPath(); x.ellipse(0, 0, rr, rr * 0.28, 0, front ? 0 : Math.PI, front ? Math.PI : 2 * Math.PI); x.stroke(); } x.restore(); };
      ring(false);
      ball(x, cx, cy, 58, ["#f2e2b4", "#e0c890", "#f6e8c4", "#d8bc84", "#f2e2b4"])();
      ring(true);
    }),
  ];
  return out.every(Boolean) ? out : null;
}
function shmTelEnsure() {
  return shmTelSeeded(() => {
    const K = SHTS.colors, B = {}, place = shdPlace, L = SHTS.len;
    // THE TELESCOPE (one merged mesh): the base ring, the octagonal equipment section (its flat faces at +-x), the gold
    // band, the tube, the grapple pin on the -x face, the dark panel behind the door with the gyros' three shapes, the
    // camera port, the masts and the fixed wing (-z)
    const E0 = SHTS.eqY[0], E1 = SHTS.eqY[1], parts = [];
    parts.push(["base", place(new THREE.CylinderGeometry(SHTS.eqR * 0.9, SHTS.eqR * 0.9, E0, 16), 0, E0 / 2, 0), K.base]);
    parts.push(["eq", place(new THREE.CylinderGeometry(SHTS.eqR, SHTS.eqR, E1 - E0, 8, 1, false, Math.PI / 8), 0, (E0 + E1) / 2, 0), K.eq]);
    parts.push(["band", place(new THREE.CylinderGeometry(SHTS.r * 1.05, SHTS.eqR * 0.95, SHTS.band, 16), 0, E1 + SHTS.band / 2, 0), K.band]);
    parts.push(["tube", place(new THREE.CylinderGeometry(SHTS.r, SHTS.r, L - E1 - SHTS.band, 18), 0, (E1 + SHTS.band + L) / 2, 0), K.tube]);
    parts.push(["rim", place(new THREE.TorusGeometry(SHTS.r, 0.09, 6, 24), 0, L, 0, Math.PI / 2), K.band]);
    parts.push(["pin", place(new THREE.CylinderGeometry(0.16, 0.16, 0.5, 8), shtPinL.x + 0.25, shtPinL.y, 0, 0, 0, Math.PI / 2), K.pin]);
    parts.push(["pinKnob", place(new THREE.SphereGeometry(0.24, 8, 6), shtPinL.x, shtPinL.y, 0), K.pin]);
    const D = SHTS.door;
    parts.push(["panel", place(new THREE.BoxGeometry(0.04, D.h, D.w), shtEqF + 0.02, D.y, 0), K.panel]);
    const G = SHT.gyros;
    // (v252, the parent: "the shape doesn't match the thing") each socket IS its gyro's outline seen along the door's face
    // (+x), as it goes in: same shape, same size (v241-v251: `sockR` shapes smaller than the gyros)
    const sockGeo = [0, 1, 2].map(i => mkSeatFlat(shmTelGyGeo(i), 0));
    for (let i = 0; i < 3; i++) { const p = shmTelSockL(i, new THREE.Vector3()); parts.push(["sock" + i, sockGeo[i].translate(p.x + 0.03, p.y, p.z), G.colors[i]]); }
    parts.push(["port", place(new THREE.BoxGeometry(0.03, SHT.camera.size * 1.1, SHT.camera.size * 1.1), shtEqF + 0.035, D.y + SHT.camera.y, 0), K.lens]);
    const WY = SHTS.wingY, M = SHTS.mast;
    for (const sz of [-1, 1]) parts.push(["mast" + sz, place(new THREE.CylinderGeometry(0.08, 0.08, M + 0.2, 6), 0, WY, sz * (SHTS.r + M / 2), Math.PI / 2), K.mast]);
    parts.push(["wingFix", place(new THREE.BoxGeometry(0.06, SHTS.wingW, SHTS.wingLen), 0, WY, -(SHTS.r + M + SHTS.wingLen / 2)), K.wing]);
    for (let j = 1; j < 4; j++) parts.push(["cellFix" + j, place(new THREE.BoxGeometry(0.08, SHTS.wingW, 0.05), 0, WY, -(SHTS.r + M + SHTS.wingLen * j / 4)), K.cell]);
    const mat = new THREE.MeshPhongMaterial({ vertexColors: true, flatShading: true, shininess: SHTS.shine, specular: SHTS.spec, emissive: SHTS.glow });
    const g = shmDockMerge(parts.map(p => [p[1], p[2]])), map = {}; parts.forEach((p, n) => { map[p[0]] = g.userData.ranges[n]; });
    B.mainGeo = g; B.mainMap = map;
    B.main = new THREE.Mesh(g, mat); B.main.name = "shmTelMain";
    B.tel = new THREE.Group(); B.tel.name = "shmTelescope"; B.tel.add(B.main);
    // the lid (hinged on its -x edge), the door (it slides up), the three bolts on it
    B.lid = new THREE.Group(); B.lid.name = "shmTelLid"; B.lid.position.set(-SHTS.lidR, L + 0.05, 0);
    const lidG = shmDockMerge([[place(new THREE.CylinderGeometry(SHTS.lidR, SHTS.lidR, 0.12, 20), SHTS.lidR, 0.06, 0), K.lid], [place(new THREE.CylinderGeometry(SHTS.lidR * 0.9, SHTS.lidR * 0.9, 0.02, 20), SHTS.lidR, -0.005, 0), K.lidIn]]);
    B.lid.add(new THREE.Mesh(lidG, new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x24282e }))); B.tel.add(B.lid);
    B.doorMat = new THREE.MeshLambertMaterial({ color: K.door, emissive: 0x2a2e34 });
    B.door = new THREE.Mesh(new THREE.BoxGeometry(0.08, D.h, D.w), B.doorMat); B.door.name = "shmTelDoor"; B.tel.add(B.door);
    B.doorEdge = new THREE.Mesh(place(new THREE.BoxGeometry(0.02, D.h + 0.14, D.w + 0.14), -0.03, 0, 0), new THREE.MeshBasicMaterial({ color: K.doorGlow, fog: false }));
    B.doorEdge.name = "shmTelDoorEdge"; B.door.add(B.doorEdge);
    const BT = SHT.bolts, boltGeo = place(new THREE.CylinderGeometry(BT.r, BT.r, BT.len, 6), 0, 0, 0, 0, 0, Math.PI / 2), boltMat = new THREE.MeshLambertMaterial({ color: K.bolt, emissive: 0x4a3608 });
    B.bolts = [0, 1, 2].map(i => { const b = new THREE.Mesh(boltGeo, boltMat); b.name = "shmTelBolt" + i; B.tel.add(b); return b; });
    // the cameras: the old (grey, a dark lens) rides on the telescope until it floats to the rack (then the bay's); the
    // new (white, a blue band, a lamp)
    const C = SHT.camera, z = C.size;
    B.camOld = new THREE.Mesh(shmDockMerge([[new THREE.BoxGeometry(z, z, z), K.camOld], [place(new THREE.CylinderGeometry(z * 0.3, z * 0.3, 0.06, 14), z / 2 + 0.02, 0, 0, 0, 0, Math.PI / 2), K.lens]]), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x202428 }));
    B.camOld.name = "shmTelCamOld"; scene.add(B.camOld);
    B.camNew = new THREE.Mesh(shmDockMerge([[new THREE.BoxGeometry(z, z, z), K.camNew], [new THREE.BoxGeometry(z * 1.02, z * 0.24, z * 1.02), K.camBand], [place(new THREE.CylinderGeometry(z * 0.3, z * 0.3, 0.06, 14), z / 2 + 0.02, 0, 0, 0, 0, Math.PI / 2), K.lens]]), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x26292e }));
    B.camNew.name = "shmTelCamNew"; B.tel.add(B.camNew);
    B.lampMat = new THREE.MeshBasicMaterial({ color: K.lampOff, fog: false });
    B.lamp = new THREE.Mesh(new THREE.SphereGeometry(z * 0.11, 10, 8), B.lampMat); B.lamp.position.set(z / 2 + 0.04, -z * 0.3, z * 0.3); B.lamp.name = "shmTelLamp"; B.camNew.add(B.lamp);
    // the wings: the old one (bent, its outer half drooped; its own material, for the fade) and the new one (a roll and
    // its panel, unrolled by a scale along it)
    const WL = SHTS.wingLen, WW = SHTS.wingW;
    B.oldMat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: SHT.wing.oldGlow });
    const half = WL / 2, bend = SHTS.bend * DEG;
    const outer = new THREE.BoxGeometry(0.06, WW, half); outer.translate(0, 0, half / 2); outer.rotateX(bend); outer.translate(0, 0, half);
    B.oldWing = new THREE.Mesh(shmDockMerge([[place(new THREE.BoxGeometry(0.06, WW, half), 0, 0, half / 2), K.wingOld], [outer, K.wingOld], [place(new THREE.BoxGeometry(0.08, WW * 1.02, 0.06), 0, 0, half), K.mast]]), B.oldMat);
    B.oldWing.name = "shmTelOldWing"; scene.add(B.oldWing);
    B.newWing = new THREE.Group(); B.newWing.name = "shmTelNewWing"; B.tel.add(B.newWing);
    B.panel = new THREE.Group(); B.newWing.add(B.panel);
    const pg = shmDockMerge([[place(new THREE.BoxGeometry(0.06, WW, 1), 0, 0, 0.5), K.wing], ...[1, 2, 3].map(j => [place(new THREE.BoxGeometry(0.08, WW, 0.03), 0, 0, j / 4), K.mast])]);
    B.cellMat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x0a1020 });
    B.panel.add(new THREE.Mesh(pg, B.cellMat));
    B.roll = new THREE.Mesh(place(new THREE.CylinderGeometry(0.22, 0.22, WW * 1.04, 12), 0, 0, 0), new THREE.MeshLambertMaterial({ color: K.wing, emissive: 0x101830 }));
    B.roll.name = "shmTelRoll"; B.newWing.add(B.roll);
    // the gyros (a red ball, a blue cube, a yellow drum)
    B.gyros = [0, 1, 2].map(i => { const o = new THREE.Mesh(shmTelGyGeo(i), new THREE.MeshLambertMaterial({ color: G.colors[i], emissive: new THREE.Color(G.colors[i]).multiplyScalar(0.25) })); o.name = "shmTelGyro" + i; B.tel.add(o); return o; });
    B.tel.visible = false; scene.add(B.tel);
    // the bay's things (one mesh, riding with him): the turntable on its pedestal (its rim recoloured by id), the
    // astronaut's post, the rack
    const BY = SHT.bay, KB = BY.colors, top = shtSeat.y, at = shtSeat, pedH = top - BY.tableH - BY.floor, bp = [];
    bp.push(["ped", place(new THREE.CylinderGeometry(BY.pedR, BY.pedR * 1.2, pedH, 14), at.x, BY.floor + pedH / 2, at.z), KB.table]);
    bp.push(["table", place(new THREE.CylinderGeometry(BY.tableR, BY.tableR, BY.tableH, 24), at.x, top - BY.tableH / 2, at.z), KB.table]);
    bp.push(["rim", place(new THREE.TorusGeometry(BY.tableR, 0.12, 6, 28), at.x, top - BY.tableH / 2, at.z, Math.PI / 2), KB.rim]);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; bp.push(["clamp" + i, place(new THREE.BoxGeometry(0.35, 0.4, 0.35), at.x + Math.cos(a) * (BY.tableR - 0.25), top + 0.15, at.z + Math.sin(a) * (BY.tableR - 0.25)), KB.rim]); }
    const P = BY.post; bp.push(["post", place(new THREE.CylinderGeometry(0.12, 0.16, BY.postH, 8), P[0], P[1] + BY.postH / 2, P[2]), KB.post]);
    bp.push(["postTop", place(new THREE.SphereGeometry(0.2, 8, 6), shtPostTop.x, shtPostTop.y, shtPostTop.z), KB.post]);
    const R = BY.rack, RS = BY.rackSize; bp.push(["rack", place(new THREE.BoxGeometry(RS[0], RS[1], RS[2]), R[0], R[1], R[2]), KB.rack]);
    const bg = shmDockMerge(bp.map(p => [p[1], p[2]])), bmap = {}; bp.forEach((p, n) => { bmap[p[0]] = bg.userData.ranges[n]; });
    B.bayGeo = bg; B.bayMap = bmap; B.rimKey = -1;
    B.bay = new THREE.Mesh(bg, new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x1c2026 })); B.bay.name = "shmTelBay"; B.bay.visible = false; scene.add(B.bay);
    // THE ASTRONAUT (one mesh): boots, legs, the body with its stripe, the backpack, the arms, the helmet and its gold
    // visor (facing +z), standing on its feet at 0
    const A = SHT.astro, KA = A.colors, h = A.h, ap = [];
    for (const sx of [-1, 1]) {
      ap.push([place(new THREE.BoxGeometry(0.22, 0.14, 0.32), sx * 0.13, 0.07, 0.04), KA.boot]);
      ap.push([place(new THREE.CylinderGeometry(0.12, 0.13, h * 0.42, 8), sx * 0.13, 0.14 + h * 0.21, 0), KA.suit]);
      ap.push([place(new THREE.CylinderGeometry(0.1, 0.11, h * 0.36, 8), sx * 0.36, h * 0.6, 0.04, 0, 0, sx * 0.35), KA.suit]);
      ap.push([place(new THREE.SphereGeometry(0.12, 8, 6), sx * 0.44, h * 0.43, 0.06), KA.suit]);
    }
    ap.push([place(new THREE.BoxGeometry(0.56, h * 0.36, 0.38), 0, h * 0.62, 0), KA.suit]);
    ap.push([place(new THREE.BoxGeometry(0.58, 0.08, 0.4), 0, h * 0.56, 0), KA.stripe]);
    ap.push([place(new THREE.BoxGeometry(0.5, h * 0.34, 0.24), 0, h * 0.64, -0.3), KA.pack]);
    ap.push([place(new THREE.SphereGeometry(0.25, 14, 10), 0, h * 0.88, 0), KA.suit]);
    ap.push([place(new THREE.SphereGeometry(0.2, 12, 8, -Math.PI / 2.6, Math.PI / 1.3, Math.PI / 3.2, Math.PI / 2.6), 0, h * 0.88, 0.07), KA.visor]);
    B.astro = new THREE.Mesh(shmDockMerge(ap), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: A.glow }));
    B.astro.name = "shmTelAstronaut"; B.astro.visible = false; scene.add(B.astro);
    // the tether: a glowing line (a unit cylinder along y, stretched each frame)
    B.tether = new THREE.Mesh(place(new THREE.CylinderGeometry(A.tether, A.tether, 1, 6, 1, true), 0, 0.5, 0), new THREE.MeshBasicMaterial({ color: KA.tether, fog: false }));
    B.tether.name = "shmTelTether"; B.tether.visible = false; scene.add(B.tether);
    // the foot plate on the arm's hand (a yellow disc, its top `plateUp` over the hand's end)
    const AR = SHT.arm;
    B.plate = new THREE.Mesh(place(new THREE.CylinderGeometry(AR.plateR, AR.plateR * 0.85, 0.1, 18), 0, AR.plateUp - 0.05, 0), new THREE.MeshLambertMaterial({ color: AR.plateCol, emissive: 0x3a2c06 }));
    B.plate.name = "shmTelPlate"; B.plate.visible = false; scene.add(B.plate);
    // the star (step 1), the glint, and the picture (blurred and sharp, in a frame)
    B.star = glowSprite(0xfff4d0, 1, 0); B.star.name = "shmTelStar"; B.star.visible = false; B.star.renderOrder = 4; scene.add(B.star);
    const pics = shmTelPictures(), PI = SHT.release.pic;
    B.pic = new THREE.Group(); B.pic.name = "shmTelPicture";
    B.picFrame = new THREE.Mesh(new THREE.PlaneGeometry(PI.w + 2 * PI.frame, PI.h + 2 * PI.frame), new THREE.MeshBasicMaterial({ color: TUNE.palette.cyan, fog: false }));
    B.picBlurMat = new THREE.MeshBasicMaterial({ map: pics ? pics.blur : null, color: pics ? 0xffffff : 0x1a1440, fog: false });
    B.picSharpMat = new THREE.MeshBasicMaterial({ map: pics ? pics.sharp : null, color: pics ? 0xffffff : 0x1a1440, fog: false, transparent: true, opacity: 0, depthWrite: false });
    const pb = new THREE.Mesh(new THREE.PlaneGeometry(PI.w, PI.h), B.picBlurMat), ps = new THREE.Mesh(new THREE.PlaneGeometry(PI.w, PI.h), B.picSharpMat);
    pb.position.z = 0.02; ps.position.z = 0.04; ps.renderOrder = 2; B.pic.add(B.picFrame); B.pic.add(pb); B.pic.add(ps);
    B.picSharp = pics ? pics.sharp : null; B.gallery = shmTelGallery();
    B.pic.visible = false; scene.add(B.pic);
    B.col = { tmp: new THREE.Color(), rim: new THREE.Color(KB.rim), rimOn: new THREE.Color(KB.rimOn), lampOff: new THREE.Color(K.lampOff), lampOn: new THREE.Color(K.lampOn), door: new THREE.Color(K.door), glow: new THREE.Color(K.doorGlow), cell: new THREE.Color(K.cell), sock: G.colors.map(c => new THREE.Color(c)) };
    B.sockKey = "";
    // what of it the leave matrix asks after (name, thing)
    B.things = [["telescope", B.tel], ["old camera", B.camOld], ["old wing", B.oldWing], ["bay things", B.bay], ["astronaut", B.astro], ["tether", B.tether], ["foot plate", B.plate], ["star", B.star], ["picture", B.pic]];
    return B;
  });
}
// every frame, in pieces too: the telescope and all that is on it, the old camera, the old wing, the bay's things, the
// astronaut and its tether, the star, the picture
const shtQa = new THREE.Quaternion(), shtYaw = new THREE.Vector3(0, 1, 0), shtTa = new THREE.Vector3(), shtTb = new THREE.Vector3();
function shmTelPose(m, g, seat) {
  const B = shm.built && shm.built.telescope;
  if (!B) return;
  const pieces = !!state.exploding, s = shScale(), t = state.gameT || 0;
  if (pieces && m) mkHide();
  const live = !!m && !pieces && !m.gone, i = m && m.k ? (m.k.fin ? 10 : m.k.i) : -1, inPay = !!m && !!m.k && m.k.phase === "pay";
  // (the house or the end: what is left in space is taken away once out of his picture)
  if (live && !m.away && (m.skipped || m.fin) && (m.skipped ? m.t - (m.skipT0 || 0) : m.finT) > SHT.vanish.after) {
    camera.updateMatrixWorld();
    const q = shmTelW(m, shtMidL, shtA).project(camera), N = SHT.vanish.ndc;
    if (q.z >= 1 || Math.abs(q.x) > N || Math.abs(q.y) > N) m.away = true;
  }
  const tel = live && !m.away;
  B.tel.visible = tel;
  if (tel) {
    B.tel.scale.setScalar(s); shmActW(m.base, B.tel.position, m); B.tel.quaternion.copy(m.camQ).multiply(shtYawQ);
    const R = SHT.release, D = SHTS.door;
    B.lid.rotation.z = m.lidT >= 0 ? SHTS.lidOpen * DEG * smoothstep(0, 1, m.lidT / R.lidT) : 0;
    // the door: shut, sliding up open, sliding down shut; glowing while it is where the arm is going
    const op = m.openT >= 0 ? smoothstep(0, 1, m.openT / D.openT) : 0, sh2 = m.shutT >= 0 ? smoothstep(0, 1, m.shutT / D.shutT) : 0;
    B.door.position.copy(shtDoorL).add(shtE.set(D.gap, (D.h + D.gap) * (op - sh2), 0));
    const glow = i === 4 && !inPay ? D.glow * (0.6 + 0.4 * Math.sin(t * D.rate)) : 0;
    B.doorEdge.visible = i === 4 && !inPay;
    B.doorMat.emissive.setHex(0x2a2e34).lerp(B.col.glow, glow);
    // the bolts: on the door until tapped; then spinning out, gone at the end of it
    const BT = SHT.bolts;
    for (let j = 0; j < 3; j++) {
      const o = B.bolts[j], u = m.boltT[j] >= 0 ? m.boltT[j] / BT.spinT : 0;
      o.visible = !m.bolt[j] || u < 1;
      if (o.visible) { shmTelBoltL(j, o.position).add(shtE.set(BT.out * smoothstep(0, 1, u), 0, 0)); o.rotation.set(u * BT.turns * Math.PI * 2, 0, 0); }
    }
    // the new camera: from the track's end, pulled in; its lamp green once in
    B.camNew.visible = (m.camPh === 2 && (i === 6 || i > 6)) || i > 6;
    if (B.camNew.visible) { const C = SHT.camera, u = i > 6 ? 1 : m.camIn; shmTelCamOutL(B.camNew.position).add(shtE.set(-C.track * u, 0, 0)); B.lampMat.color.copy(B.col.lampOff).lerp(B.col.lampOn, m.lampT >= 0 ? clamp(m.lampT / C.lampT, 0, 1) : 0); }
    // the new wing: its roll at the mast once the old one is loose; its panel unrolled along it
    const W = SHT.wing, nw = m.wOld >= 1 || i > 7;
    B.newWing.visible = nw;
    if (nw) {
      shmTelWingRoot(B.newWing.position);
      const u = i > 7 ? 1 : m.wNew;
      B.panel.scale.set(1, 1, Math.max(0.02, u * SHTS.wingLen)); B.roll.position.set(0, 0, u * SHTS.wingLen + 0.15);
      B.cellMat.emissive.setHex(0x0a1020).lerp(B.col.cell, m.litT >= 0 ? 0.55 * clamp(m.litT / W.litT, 0, 1) : 0);
    }
    // the gyros: out from the astronaut's step 9, carried, gone into their shapes
    for (let j = 0; j < 3; j++) {
      const o = B.gyros[j], on = i >= 8 && !m.gyIn[j] && i <= 9;
      o.visible = on;
      if (on) { o.position.copy(m.gyP[j]); const pop = i === 8 && m.gyT >= 0 ? smoothstep(0, 1, m.gyT / SHT.gyros.popT) : 1; o.scale.setScalar(Math.max(0.05, pop)); const dim = m.gyHeld >= 0 && m.gyHeld !== j ? SHT.gyros.dim : 1; o.material.color.setHex(SHT.gyros.colors[j]).multiplyScalar(dim); }
    }
    // the shapes on the panel: filled ones bright, the others dimmed while one is carried
    const sk = m.gyIn.map(Number).join("") + "/" + m.gyHeld + "/" + (i === 8 && !inPay ? 1 : 0);
    if (sk !== B.sockKey) { B.sockKey = sk; for (let j = 0; j < 3; j++) { const c = B.col.tmp.copy(B.col.sock[j]).multiplyScalar(m.gyIn[j] ? 1.25 : m.gyHeld >= 0 && m.gyHeld !== j ? SHT.gyros.dim : 1); shmDockSetCol(B.mainGeo, B.mainMap["sock" + j], c); } }
  }
  // the old camera: in its port (on the telescope), pulled out, floating to the rack, in the rack (the bay's)
  const C = SHT.camera, inRack = !!m && (m.camPh >= 1 || i > 6);
  B.camOld.visible = live && (inRack ? !seat && sh.doors > SHM.doorHide : tel);
  if (B.camOld.visible) {
    B.camOld.scale.setScalar(s);
    if (inRack) {
      const u = m.camPh === 1 ? smoothstep(0, 1, clamp(m.stowT / C.stowT, 0, 1)) : 1;
      const a = shmTelAt(shtSeat, shmTelCamOutL(shtA), shtA), lift = 2.2 * Math.sin(Math.PI * u);
      shmShipW(shtB.copy(a).lerp(shtRack, u).addScaledVector(shmUp, lift), B.camOld.position); B.camOld.quaternion.copy(sh.Q);
    } else { shmTelW(m, shmTelCamInL(shtB).add(shtE.set(C.track * (i === 6 ? m.camOut : 0), 0, 0)), B.camOld.position); B.camOld.quaternion.copy(m.camQ).multiply(shtYawQ); }
  }
  // the old wing: on its mast (wobbling as he works it loose), then drifting away and fading
  const W = SHT.wing, ow = live && (m.driftT < 0 ? tel : m.driftT < W.driftT);
  B.oldWing.visible = ow;
  if (ow) {
    B.oldWing.scale.setScalar(s);
    if (m.driftT < 0) {
      shmTelW(m, shmTelWingRoot(shtB), B.oldWing.position);
      B.oldWing.quaternion.copy(m.camQ).multiply(shtYawQ).multiply(shtQa.setFromAxisAngle(shtZ, W.wob * DEG * m.wOld * Math.sin(t * 14)));
      B.oldMat.transparent = false; B.oldMat.opacity = 1;
    } else {
      const dt2 = m.driftT, v = m.owV || shmTelWingAway(shtC);
      shmActW(shtB.copy(m.owP).addScaledVector(v, dt2), B.oldWing.position, m);
      B.oldWing.scale.setScalar(s * (1 - (1 - W.shrink) * Math.min(1, dt2 / W.driftT)));
      B.oldWing.quaternion.copy(m.camQ).multiply(shtYawQ).multiply(shtQa.setFromAxisAngle(shtX, W.spin * dt2));
      const f = clamp((W.driftT - dt2) / W.fadeT, 0, 1); B.oldMat.transparent = f < 1; B.oldMat.opacity = f;
    }
  }
  // the bay's things (with him): the turntable's rim green once the clamps hold, yellow again as they let go
  const bay = !!m && !pieces && !m.gone && !seat && sh.doors > SHM.doorHide;
  B.bay.visible = bay;
  if (bay) {
    B.bay.scale.setScalar(s); shmShipW(shtA.set(0, 0, 0), B.bay.position); B.bay.quaternion.copy(sh.Q);
    const on = m.latchT >= 0 && i >= 2 && i <= 9 && !(i === 9 && m.rel > 0.02) && m.step !== "home" ? clamp(m.latchT / SHT.lower.latchT, 0, 1) : 0;
    const key = Math.round(on * 20);
    if (key !== B.rimKey) { B.rimKey = key; const c = B.col.tmp.copy(B.col.rim).lerp(B.col.rimOn, on); for (const id of ["rim", "clamp0", "clamp1", "clamp2", "clamp3"]) shmDockSetCol(B.bayGeo, B.bayMap[id], c); }
  }
  // THE ASTRONAUT and the tether, with him in the bay or on the arm (never in pieces; never without its tether)
  const as = bay;
  B.astro.visible = B.tether.visible = as;
  if (as) {
    B.astro.scale.setScalar(s); shmShipW(m.astP, B.astro.position);
    // (facing the telescope's middle, turned about its own up)
    const tm = shtTa.copy(m.base).add(shtMidL).sub(m.astP); const yaw = Math.atan2(tm.x, tm.z);
    B.astro.quaternion.copy(sh.Q).multiply(shtQa.setFromAxisAngle(shtYaw, yaw));
    const w0 = shmShipW(shtTa.copy(m.astP).add(shtE.set(0, SHT.astro.waist, 0)), shtTa), w1 = shmShipW(shtTb.copy(shtPostTop), shtTb);
    const L = w0.distanceTo(w1);
    B.tether.position.copy(w1); B.tether.quaternion.setFromUnitVectors(shmUp, shtA.copy(w0).sub(w1).normalize()); B.tether.scale.set(s, Math.max(1e-3, L), s);
  }
  // the foot plate: on the hand from the astronaut's step until it is back home (the way back included)
  const pl = bay && m.step !== "home" && ((i >= 3 && i <= 8) || m.backT >= 0 || m.onPlate);
  B.plate.visible = pl;
  if (pl) { B.plate.scale.setScalar(s); shmShipW(m.tip, B.plate.position); B.plate.quaternion.copy(sh.Q); }
  // the star (step 1): round the telescope, never under `aimMark` px, pulsing, fading as the telescope grows; its glint
  const S = SHT.star, st = tel && i === 0;
  B.star.visible = st;
  if (st) {
    const c = shmTelW(m, shtMidL, shtA), eye = camera.getWorldPosition(shtB), d = Math.max(1e-3, eye.distanceTo(c)), tv = Math.tan(camera.fov * DEG / 2);
    const telPx = SHTS.len * s / (2 * d * tv) * innerHeight;
    B.star.position.copy(c);
    if (!inPay) { B.star.scale.setScalar(S.aimMark * (1 + S.aimPulse * Math.sin(m.t * S.aimRate)) / innerHeight * 2 * d * tv); B.star.material.opacity = S.aimOp * (1 - smoothstep(S.aimPx * 0.8, S.aimPx * 1.5, telPx)); }
    else { const u = clamp(m.glintT / S.glint, 0, 1); B.star.visible = u < 1; B.star.scale.setScalar(S.glintPx * (0.4 + 0.9 * u) / innerHeight * 2 * d * tv); B.star.material.opacity = S.aimOp * (1 - u); }
  }
  // the picture: beside the risen telescope, facing him, blurred then sharp
  const pc = tel && m.picT >= 0;
  B.pic.visible = pc;
  if (pc) {
    const R = SHT.release, G = SHT.gallery, pop = smoothstep(0, 1, clamp(m.picT / R.popT, 0, 1)), gp = m.galT >= 0 ? G.pop * Math.sin(Math.PI * clamp(m.galT / G.popT, 0, 1)) : 0;
    shmActW(shmTelPicAt(m.base, shtB, shmTelPicScale(m)), B.pic.position, m); B.pic.quaternion.copy(camera.quaternion); B.pic.scale.setScalar(s * (0.6 + 0.4 * pop) * shmTelPicScale(m) * (1 + gp));
    // (the gallery: the picture he has tapped to, sharp at once)
    const gi = Math.min(m.gal, SHT_GAL), map = gi > 0 && B.gallery ? B.gallery[gi - 1] : B.picSharp;
    if (B.picSharpMat.map !== map) { B.picSharpMat.map = map; B.picSharpMat.needsUpdate = true; }
    B.picSharpMat.opacity = gi > 0 ? 1 : smoothstep(0, 1, clamp(m.picT / R.sharpT, 0, 1));
  }
}
function shmTelReset() {
  const B = shm.built && shm.built.telescope;
  mkHide();
  if (!B) return;
  for (const o of [B.tel, B.camOld, B.oldWing, B.bay, B.astro, B.tether, B.plate, B.star, B.pic]) o.visible = false;
  B.oldMat.transparent = false; B.oldMat.opacity = 1; B.picSharpMat.opacity = 0;
  if (B.picSharpMat.map !== B.picSharp) { B.picSharpMat.map = B.picSharp; B.picSharpMat.needsUpdate = true; }
  B.rimKey = -1; B.sockKey = "";
}
shmRegister("telescope", {
  start: shmTelStart, frame: shmTelFrame, skip: shmTelSkip, reset: shmTelReset, pose: shmTelPose, cam: shmTelCamW,
  aft: shmTelAft, dragMine: shmTelDragMine, ensure: shmTelEnsure, chase: shmTelChase, seat: shmTelSeat,
  houseCalm: shmTelHouseCalm, camHeld: shmTelCamHeld,
  // (v247) its card: the tall silver telescope, its lid open, and the astronaut beside it on the arm's yellow foot plate,
  // reaching into its glowing open door with a spanner (no wings: nothing of it reads as a satellite)
  card: '<svg viewBox="0 0 220 160"><circle cx="190" cy="26" r="22" fill="#ff4fa0" opacity=".3"/><path d="M190 17 L192.7 23.3 L199 26 L192.7 28.7 L190 35 L187.3 28.7 L181 26 L187.3 23.3 Z" fill="#fff4d0"/><circle cx="26" cy="20" r="2.5" fill="#fff4d0"/><circle cx="206" cy="120" r="2.5" fill="#fff4d0"/><rect x="112" y="40" width="64" height="104" rx="8" fill="#b9c0c9" stroke="#23282f" stroke-width="3"/><rect x="108" y="118" width="72" height="12" fill="#d4a72c" stroke="#8a6a12" stroke-width="2.5"/><rect x="114" y="22" width="60" height="22" rx="3" fill="#dfe3e8" stroke="#23282f" stroke-width="3"/><ellipse cx="144" cy="22" rx="28" ry="6" fill="#1f2328" stroke="#23282f" stroke-width="3"/><path d="M116 20 L96 4" stroke="#23282f" stroke-width="11" stroke-linecap="round"/><path d="M116 20 L96 4" stroke="#dfe3e8" stroke-width="6" stroke-linecap="round"/><rect x="118" y="64" width="26" height="36" rx="3" fill="#1f2328" stroke="#5ff1ff" stroke-width="3"/><path d="M10 154 L40 136 L64 134" fill="none" stroke="#23282f" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/><path d="M10 154 L40 136 L64 134" fill="none" stroke="#f2f4f7" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><rect x="54" y="126" width="46" height="10" rx="3" fill="#ffd23e" stroke="#23282f" stroke-width="2.5"/><g transform="translate(78 88) scale(1.45)"><rect x="-20" y="-10" width="13" height="28" rx="4" fill="#cfd6df" stroke="#23282f" stroke-width="3"/><rect x="-9" y="17" width="8" height="15" rx="3" fill="#f2f4f7" stroke="#23282f" stroke-width="3"/><rect x="2" y="17" width="8" height="15" rx="3" fill="#f2f4f7" stroke="#23282f" stroke-width="3"/><rect x="-11" y="-6" width="23" height="27" rx="8" fill="#f2f4f7" stroke="#23282f" stroke-width="3"/><path d="M6 0 L22 -6" fill="none" stroke="#23282f" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 0 L22 -6" fill="none" stroke="#f2f4f7" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="1" cy="-17" r="13" fill="#f2f4f7" stroke="#23282f" stroke-width="3"/><rect x="0" y="-24" width="13" height="12" rx="5" fill="#d4a72c" stroke="#23282f" stroke-width="2"/><path d="M20 -6 L32 -10" stroke="#9aa2ad" stroke-width="5" stroke-linecap="round"/></g></svg>',
});

// ===========================================================================================================
// THE RESCUE (v242): the fourth ACT, "rescue the tumbling satellite" -- his request ("longer?"), the parent's plan of
// 2026-12-09 ("fly the jetpack over; circle a finger to match its spin; push the probe in; capture it; plugs into
// sockets; take it home or boost it"), at the parent's length of 2026-12-12 (about two minutes competent, made of MORE
// TO DO, never of slower steps or waits): twenty-three brisk steps on the mission kit, no held pull over about 5 s, no
// passive wait over 4 s.
//   1 jetpack   three taps: the jetpack in the bay (its arms fold round the astronaut), then its two buckles (green).
//   2 fly       three pulls ALONG the dotted path from the bay, hoop to glowing hoop: they fly only while his finger
//               pulls; near each hoop they glide into it by themselves. A ring note at each.
//   3 approach  a pull along the rest of the path to the tumbling satellite: they glide in to a stop behind its cone,
//               on its axis. A beep.
//   4 spin      THE CIRCLE (the act's one new control): his finger going ROUND the satellite the way it spins -- any
//               speed over a low floor, anywhere round it, lifted and put down again -- fills the match, and the tumble
//               slows with it (pointing, never timing: the arrows round it show the way). Payoff: it stops, its top
//               turned toward him (`sat.stop`).
//   5 thrusters three taps: it still wobbles on three puffing thrusters round its cone; each tap caps one (green) and
//               the wobble eases by a third. Payoff: still.
//   6 debris    a drag TO: a part knocked off it, floating by, into the jetpack's net bag (it rides home with them).
//   7 probe     a pull along the short way from the astronaut to the cone: they drift in; the probe slides home by
//               itself near the end; its jaws close (captured).
//   8 fuel      a hold: a hose from the jetpack to its tank; the gauge fills; green.
//   9 panel     four taps on the lid's latches (each pops up green); with the fourth it swings open over three sockets.
//  10 plugs     three drags TO their shapes (a red ball, a blue cube, a yellow drum), each on a cable from the jetpack.
//  11 antenna   a pull along the arc of its bent antenna: it comes up and springs straight; its tip lights.
//  12 wipe      two pulls along its wings, root to tip, one then the other: the space dust wiped off, the cells shine.
//  13 patch     a drag TO: a plate from by the jetpack on to the hole in its top.
//  14 rivets    four taps on the yellow marks at the patch's corners: a rivet in each.
//  15 dish      a pull along the arc of its knocked dish: it turns back; its middle lights.
//  16 crank     THE CIRCLE again: his finger round the crank on its top the way the arrows go winds its battery (the
//               arm turns with him). Its lamp lights.
//  17 wake      a hold anywhere: its lamps light one by one round it. Payoff (THE HERO): its wings flare bright and its
//               beacon flashes -- the jetpack's power woke it.
//  18 unplug    three taps, one on each plug: its cable lets go and reels back into the jetpack.
//  19 photo     a tap on it: a picture of it mended -- it flashes white, a click.
//  20 choose    a tap on one of two big pictures (no text): HOME (the orbiter, the satellite in its bay) or BOOST (the
//               satellite climbing on a flame to a star). The help, after its minute, picks `choose.pick`.
//  21 carry     HOME: a pull along the dotted path tows it over the bay. BOOST: (the astronaut backed off at the choice)
//               a drag TO: the booster to the cone; it clicks in and the satellite turns its booster back.
//  22 ret       either way: the jaws let go, and two pulls along the dotted path fly the astronaut through a hoop and
//               home to the bay.
//  23 finish    HOME: a pull DOWN its way: it sinks into the cradle, its wings drawing in; the cradle latches green.
//               BOOST: a hold anywhere: the flame grows; it climbs away to a star, a chime.
// ===========================================================================================================
const SHR = SHM.rescue, SHRS = SHR.sat, SHRA = SHT.astro;
let shmResSeed = 242242;
function shmResRnd() { shmResSeed = (shmResSeed * 1664525 + 1013904223) >>> 0; return shmResSeed / 4294967296; }
function shmResSeeded(fn) { const R = Math.random; Math.random = shmResRnd; try { return fn(); } finally { Math.random = R; } }
const SHR_STEPS = ["jetpack", "fly", "approach", "spin", "thrusters", "debris", "probe", "fuel", "panel", "plugs", "antenna", "wipe", "patch", "rivets", "dish", "crank", "wake", "unplug", "photo", "choose", "carry", "ret", "finish"];
// each step's index (0-based), by its key
const SHI = {}; SHR_STEPS.forEach((k, i) => { SHI[k] = i; });
const SHN = SHR_STEPS.length;
const shrA = new THREE.Vector3(), shrB = new THREE.Vector3(), shrC = new THREE.Vector3(), shrD = new THREE.Vector3(), shrE = new THREE.Vector3();
const shrQ = new THREE.Quaternion(), shrQ2 = new THREE.Quaternion();
const shrX = new THREE.Vector3(1, 0, 0), shrY = new THREE.Vector3(0, 1, 0), shrZ = new THREE.Vector3(0, 0, 1);
// the places (raw, the act's frame): where it tumbles; the astronaut's home (feet); the cradle (the satellite's middle
// seated in it) and over it; the post's top
const shrSat = new THREE.Vector3().fromArray(SHRS.at);
// the turn it stops at, matched (about its axis): its lid toward +x
const shrStopQ = new THREE.Quaternion();
function shmResStop() { return SHRS.stop * DEG; }
// a satellite-local point where it will be once stopped (the cameras' measure, made before it stops)
function shmResStopL(local, out) { return out.copy(local).applyQuaternion(shrStopQ.setFromAxisAngle(shrZ, shmResStop())).add(shrSat); }
const shrHome = new THREE.Vector3().fromArray(SHR.astro.home);
const shrBH = SHRS.body[1] / 2, shrBD = SHRS.body[2] / 2, shrBW = SHRS.body[0] / 2;
const shrCrad = new THREE.Vector3(SHR.bay.cradle[0], SHR.bay.cradleTop + shrBH, SHR.bay.cradle[2]);
const shrOver = shrCrad.clone().add(new THREE.Vector3(0, SHR.tow.over, 0));
const shrPostTop = new THREE.Vector3().fromArray(SHR.bay.post).add(new THREE.Vector3(0, SHR.bay.postH, 0));
// the astronaut's feet behind the satellite's middle `D` m along its axis (the chest on it)
function shmResBehind(m, D, out) { return out.copy(m.satP).add(shrE.set(0, -SHRA.chest, D)); }
// a satellite-local point in the act's frame, where it is and as it is turned now
function shmResSatL(m, local, out) { return out.copy(local).applyQuaternion(m.satQ).add(m.satP); }
// the world of a raw point of the satellite's things: in the act's frame -- or riding in his bay, once stowed there
function shmResW(m, raw, out) { return m.inBay ? shmShipW(raw, out) : shmActW(raw, out, m); }
// the turn they are drawn with (world)
function shmResFrameQ(m, out) { return out.copy(m.inBay ? sh.Q : m.camQ); }
// the way out and the way home (quadratics, raw)
function shmResQuad(a, c, b, u, out) { const k = clamp(u, 0, 1), j = 1 - k; return out.copy(a).multiplyScalar(j * j).addScaledVector(c, 2 * k * j).addScaledVector(b, k * k); }
const shrHold = shrSat.clone().add(new THREE.Vector3(0, -SHRA.chest, SHR.fly.hold));
const shrFlyC = shrHome.clone().add(shrHold).multiplyScalar(0.5).add(new THREE.Vector3().fromArray(SHR.fly.bow));
function shmResFlyAt(u, out) { return shmResQuad(shrHome, shrFlyC, shrHold, u, out); }
const shrTowC = shrSat.clone().add(shrOver).multiplyScalar(0.5).add(new THREE.Vector3().fromArray(SHR.tow.bow));
function shmResTowAt(u, out) { return shmResQuad(shrSat, shrTowC, shrOver, u, out); }
// the plugs' homes and their sockets (raw), the socket's place to drop one at (over it), the booster's in the cone
function shmResPlugHome(i, out) { return out.copy(shrSat).add(shrE.fromArray(SHR.plugs.homes[i])); }
function shmResSockL(i, out) { return out.fromArray(SHR.plugs.sockets[i]); }
function shmResPlugInL(i, out) { return shmResSockL(i, out).add(shrE.set(0, SHR.plugs.size * 0.3, 0)); }
// (v252) a plug's own geometry (a red ball, a blue cube, a yellow drum lying down -- from above, a bar, not a second
// disc): the plug, and its socket's outline (mkSeatFlat, seen from above)
function shmResPlugGeo(i) { const pz = SHR.plugs.size; return i === 0 ? new THREE.SphereGeometry(pz * 0.55, 14, 10) : i === 1 ? new THREE.BoxGeometry(pz * 0.9, pz * 0.9, pz * 0.9) : new THREE.CylinderGeometry(pz * 0.42, pz * 0.42, pz, 14).rotateZ(Math.PI / 2); }
// each drag-to thing's outline where it goes (v252): the thing as it will sit there, turned and sized as drawn
function shmResSeatQ(m) { return shmResFrameQ(m, shmSeatQ).multiply(m.satQ); }
function shmResPlugSeatW(m, i, out) { return shmResW(m, shmResSatL(m, shmResPlugInL(i, shmSeatT), shmSeatT2), out); }
function shmResDebrisSeatW(m, out) { return shmShipW(shmResBagAt(m, shmSeatT), out); }
function shmResPatchSeatW(m, out) { return shmResW(m, shmResPatchApp(m, shmSeatT), out); }
function shmResBoostSeatW(m, out) { return shmResW(m, shmResBoostSockApp(m, shmSeatT), out); }
function shmResPlugShape(m, i) { const B = shm.built && shm.built.rescue; return B ? mkSeatAt(B.plugs[i].geometry, shmResPlugSeatW(m, i, shmSeatB), shmResSeatQ(m), shScale()) : null; }
function shmResDebrisShape(m) { const B = shm.built && shm.built.rescue; return B ? mkSeatAt(B.debris.geometry, shmResDebrisSeatW(m, shmSeatB), sh.Q, shScale()) : null; }
function shmResPatchShape(m) { const B = shm.built && shm.built.rescue; return B ? mkSeatAt(B.patch.geometry, shmResPatchSeatW(m, shmSeatB), shmResSeatQ(m), shScale()) : null; }
function shmResBoostShape(m) { const B = shm.built && shm.built.rescue; return B ? mkSeatAt(B.booster.geometry, shmResBoostSeatW(m, shmSeatB), shmResSeatQ(m), shScale()) : null; }
const shrBoostInL = new THREE.Vector3(0, 0, shrBD + SHRS.cone.len * 0.4 + SHR.booster.len / 2);
function shmResBoostSockApp(m, out) { return shmResSatL(m, shrBoostInL, out); }
function shmResLidAt(m, out) { return shmResSatL(m, shrE.set(0, shrBH + 0.05, 0), out); }
// the two pictures' middles (raw): either side of the satellite and over it, as the choice's camera sees it
function shmResPicAt(m, i, out) {
  const V = SHR.cam.views.choose[state.viewChase ? 0 : 1], e = V[0] * DEG, az = V[1] * DEG, C = SHR.choose;
  shrD.set(-Math.sin(az) * Math.cos(e), -Math.sin(e), -Math.cos(az) * Math.cos(e));
  shrC.crossVectors(shrD, shrY).normalize(); shrE.crossVectors(shrC, shrD).normalize();
  return out.copy(shrSat).addScaledVector(shrC, (i ? 1 : -1) * C.side).addScaledVector(shrE, C.up);
}
// the plug carried / the next plug to go in
function shmResPlugNext(m) { for (let i = 0; i < 3; i++) if (!m.plIn[i] && !m.plSnap[i]) return i; return -1; }
// (v242, the longer act) the buckles (raw, from the astronaut's feet), the thrusters, the latches and the antenna (the
// satellite's own frame)
function shmResBuckleAt(m, i, out) { return shmShipW(shrC.copy(m.astP).add(shrE.fromArray(SHR.jetpack.buckles[i])), out); }
function shmResThrL(i, out) { return out.fromArray(SHR.thrusters.at[i]); }
function shmResLatchL(i, out) { const L = SHR.lid.latches[i]; return out.set(L[0], shrBH + 0.06, L[1]); }
const shrAntBase = new THREE.Vector3().fromArray(SHR.antenna.base);
// the antenna's tip (its own frame) at straightness u (0 bent, 1 straight): from +x turned `bent` deg about its +y
function shmResAntTipL(u, out) { const a = (1 - u) * SHR.antenna.bent * DEG; return out.set(Math.cos(a), 0, -Math.sin(a)).multiplyScalar(SHR.antenna.len).add(shrAntBase); }
// (v242) the tank (its own frame), the patch on the hole, the rivets round it, the dish's rim where it is at u
const shrTank = new THREE.Vector3().fromArray(SHR.fuel.at), shrDishAt = new THREE.Vector3().fromArray(SHR.dish.at);
// (v242) the loose part's place in the jetpack's net bag (raw: from the astronaut's feet)
function shmResBagAt(m, out) { return out.copy(m.astP).add(shrE.fromArray(SHR.debris.bag)); }
function shmResPatchInL(out) { const H = SHR.patch.hole; return out.set(H[0], shrBH + 0.03, H[1]); }
function shmResPatchApp(m, out) { return shmResSatL(m, shmResPatchInL(shrD).add(shrE.set(0, 0.12, 0)), out); }
function shmResRivetL(i, out) { const H = SHR.patch.hole, q = SHR.rivets.k * SHR.patch.size / 2; return out.set(H[0] + (i === 0 || i === 3 ? -q : q), shrBH + 0.07, H[1] + (i < 2 ? -q : q)); }
function shmResDishRimL(u, out) { const a = (1 - u) * SHR.dish.bent * DEG; return out.set(Math.cos(a), 0, -Math.sin(a)).multiplyScalar(SHR.dish.rim).add(shrDishAt); }
// the wing's root and tip (its own frame: wing -1 along -x, +1 along +x)
function shmResWingL(sx, u, out) { return out.set(sx * (shrBW + SHRS.mast + u * SHRS.wingLen), 0, 0); }

// ---- the start --------------------------------------------------------------------------------------------------
function shmResStart(m) {
  m.carried = !!state.touching;
  Object.assign(m, {
    step: "jetpack", t: 0, camQ: sh.Q.clone(), frameP: null, inBay: false,
    jet: 0, jetT: -1, buck: [false, false], wobK: 1,
    flyU: 0, flySnapT: -1, flyFrom: 0, flyTo: 0, hoopT: SHR.fly.rings.map(() => -1).concat([-1]), fuel: 0, crank: 0, crankT: -1,
    paP: shrSat.clone().add(new THREE.Vector3().fromArray(SHR.patch.home)), paIn: false, paSnap: null, paHeld: false, riv: [false, false, false, false],
    dishU: 0, dishSnapT: -1, dishFrom: 0, dishT: -1, unT: [-1, -1, -1], photo: false, photoT: -1,
    deP: shrSat.clone().add(new THREE.Vector3().fromArray(SHR.debris.home)), deIn: false, deSnap: null, deHeld: false,
    thr: [false, false, false], latch: [false, false, false, false],
    wipe: [0, 0], wipeI: 0, antU: 0, antSnapT: -1, antFrom: 0, antT: -1,
    retU: 0, retSnapT: -1, retFrom: 0, retTo: 0, retA: null, retC: null, atHome: false,
    match: 0, ang: 0, spinLast: null, angFrom: 0, angTo: 0, sense: 1,
    prU: 0, prSnapT: -1, prFrom: 0, docked: false, jawT: -1,
    lidOpen: false, lidT: -1,
    plP: [0, 1, 2].map(i => shmResPlugHome(i, new THREE.Vector3())), plIn: [false, false, false], plSnap: [null, null, null], plHeld: -1, plT: -1,
    wake: 0, flareT: -1,
    choice: null, choT: -1, stageChoice: null, aside: 0,
    towU: 0, towSnapT: -1, towFrom: 0,
    low: 0, latchT: -1,
    bP: shrSat.clone().add(new THREE.Vector3().fromArray(SHR.booster.home)), bIn: false, bSnap: null, bHeld: false, bPop: -1, pitchT: -1,
    fire: 0, climbT: -1, starT: -1, chimed: false,
    satP: shrSat.clone(), satQ: new THREE.Quaternion(), wingK: 1, astP: shrHome.clone(),
    fin: false, finT: 0, given: false, dragHeld: false, gone: false, away: false,
    sounds: { click: 0, beep: 0, chime: 0, clunk: 0, whoosh: 0, pop: 0, chord: 0, ting: 0, ring: 0, puff: 0, latch: 0, shine: 0, twang: 0, fill: 0, patch: 0, rivet: 0, dish: 0, bag: 0, unplug: 0, snap: 0, crank: 0 },
    cP: null, cL: null, tP: new THREE.Vector3(), tL: new THREE.Vector3(), camKey: "", cSnap: true, camOff: 0,
    ts: [{ x: 0, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 0 }],
  });
  m.k = mkNew(shmResRows);
  flags.shmStep = "jetpack";
}

// ---- the steps (the kit's rows) ---------------------------------------------------------------------------------
const SHR_ICON = {
  jetpack: '<svg viewBox="0 0 40 40"><rect x="22" y="10" width="12" height="20" rx="3" fill="#e8ecf0" stroke="#23282f" stroke-width="1.6"/><circle cx="31" cy="14" r="2" fill="#5ff1ff"/><circle cx="31" cy="26" r="2" fill="#5ff1ff"/><circle cx="14" cy="10" r="5.5" fill="#f2f4f7" stroke="#23282f" stroke-width="1.5"/><rect x="11" y="8" width="6" height="4" rx="2" fill="#d4a72c"/><rect x="9" y="16" width="10" height="12" rx="3" fill="#f2f4f7" stroke="#23282f" stroke-width="1.5"/><path d="M11.5 28 V35 M16.5 28 V35" stroke="#f2f4f7" stroke-width="3.5" stroke-linecap="round"/><path d="M20 16 L24 20" stroke="#9aa2ad" stroke-width="3" stroke-linecap="round"/></svg>',
  fly: '<svg viewBox="0 0 40 40"><path d="M6 34 Q10 14 26 12" fill="none" stroke="#5ff1ff" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="1 6"/><rect x="2" y="28" width="9" height="9" rx="2" fill="#f2f4f7" stroke="#23282f" stroke-width="1.4"/><rect x="27" y="7" width="8" height="8" fill="#d4a72c" stroke="#7a5a08" stroke-width="1.2"/><path d="M22 3 L27 9 M35 13 L40 19" stroke="#2b4fb0" stroke-width="3.4" stroke-linecap="round"/></svg>',
  approach: '<svg viewBox="0 0 40 40"><ellipse cx="13" cy="24" rx="5" ry="9" fill="none" stroke="#5ff1ff" stroke-width="3"/><path d="M3 34 Q10 26 13 24 Q20 16 28 13" fill="none" stroke="#5ff1ff" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 5.5"/><rect x="27" y="6" width="9" height="9" fill="#d4a72c" stroke="#7a5a08" stroke-width="1.2"/><path d="M31.5 15 V19" stroke="#cfd6df" stroke-width="3"/></svg>',
  crank: '<svg viewBox="0 0 40 40"><rect x="4" y="26" width="32" height="12" fill="#d4a72c" stroke="#7a5a08" stroke-width="1.4"/><circle cx="20" cy="18" r="4" fill="#6a727d"/><path d="M20 18 L30 12" stroke="#ffd23e" stroke-width="4" stroke-linecap="round"/><circle cx="30" cy="12" r="3" fill="#ffd23e" stroke="#23282f" stroke-width="1"/><path d="M8 14 A13 13 0 0 1 30 4" fill="none" stroke="#5ff1ff" stroke-width="2.6" stroke-linecap="round"/><path d="M26 2 L31 4.5 L28 9" fill="none" stroke="#5ff1ff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="8" cy="31" r="2.4" fill="#36ff6a"/></svg>',
  debris: '<svg viewBox="0 0 40 40"><path d="M22 30 h14 v8 h-14 z" fill="none" stroke="#5ff1ff" stroke-width="2"/><path d="M22 34 h14 M26 30 v8 M30 30 v8 M34 30 v8" stroke="#5ff1ff" stroke-width="1.2"/><g transform="rotate(-25 10 10)"><rect x="3" y="5" width="15" height="10" fill="#9aa2ad" stroke="#23282f" stroke-width="1.3"/><rect x="3" y="9" width="15" height="3" fill="#ffd23e"/></g><path d="M14 17 L26 27" stroke="#5ff1ff" stroke-width="3" stroke-linecap="round"/><path d="M21 27.5 L26.5 27.5 L26 22" fill="none" stroke="#5ff1ff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  unplug: '<svg viewBox="0 0 40 40"><rect x="4" y="22" width="20" height="14" fill="#d4a72c" stroke="#7a5a08" stroke-width="1.4"/><circle cx="10" cy="20" r="4" fill="#e0483e"/><rect x="15" y="16" width="7" height="7" fill="#2f6fd0"/><path d="M10 16 Q14 6 26 8" fill="none" stroke="#e0483e" stroke-width="2" stroke-dasharray="3 3"/><path d="M36 6 V18" stroke="#9aa2ad" stroke-width="6"/><path d="M27 8 L33 8" stroke="#5ff1ff" stroke-width="2.6" stroke-linecap="round"/><path d="M30 5 L33.5 8 L30 11" fill="none" stroke="#5ff1ff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  photo: '<svg viewBox="0 0 40 40"><rect x="5" y="12" width="30" height="22" rx="4" fill="#3a3f46" stroke="#23282f" stroke-width="1.4"/><rect x="13" y="8" width="10" height="5" fill="#3a3f46"/><circle cx="20" cy="23" r="7" fill="#1b2a44" stroke="#cfd6df" stroke-width="2"/><rect x="17.5" y="20.5" width="5" height="5" fill="#d4a72c"/><path d="M33 4 L35 9 M37 8 L32 10 M28 6 L31 9" stroke="#fff4d0" stroke-width="2" stroke-linecap="round"/></svg>',
  fuel: '<svg viewBox="0 0 40 40"><rect x="6" y="14" width="24" height="14" rx="7" fill="#f2f4f7" stroke="#23282f" stroke-width="1.6"/><rect x="10" y="9" width="16" height="4" fill="#3a3f46"/><rect x="10" y="9" width="11" height="4" fill="#36c46a"/><path d="M30 21 Q37 21 36 34" fill="none" stroke="#9aa2ad" stroke-width="3" stroke-linecap="round"/><circle cx="20" cy="34" r="4" fill="none" stroke="#5ff1ff" stroke-width="2.4"/></svg>',
  patch: '<svg viewBox="0 0 40 40"><rect x="4" y="18" width="32" height="18" fill="#d4a72c" stroke="#7a5a08" stroke-width="1.4"/><circle cx="24" cy="27" r="5" fill="#14161a"/><rect x="5" y="3" width="13" height="13" fill="#cfd6df" stroke="#6a727d" stroke-width="1.4"/><path d="M15 15 L21 22" stroke="#5ff1ff" stroke-width="3" stroke-linecap="round"/><path d="M17 22 L21.5 22.5 L21 18" fill="none" stroke="#5ff1ff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  rivets: '<svg viewBox="0 0 40 40"><rect x="8" y="8" width="24" height="24" fill="#cfd6df" stroke="#6a727d" stroke-width="1.6"/><circle cx="12.5" cy="12.5" r="3" fill="#9aa2ad" stroke="#23282f" stroke-width="1"/><circle cx="27.5" cy="12.5" r="3" fill="#9aa2ad" stroke="#23282f" stroke-width="1"/><circle cx="27.5" cy="27.5" r="3" fill="#ffd23e"/><circle cx="12.5" cy="27.5" r="3" fill="#ffd23e"/><circle cx="27.5" cy="27.5" r="6" fill="none" stroke="#5ff1ff" stroke-width="2"/></svg>',
  dish: '<svg viewBox="0 0 40 40"><rect x="22" y="12" width="14" height="22" fill="#d4a72c" stroke="#7a5a08" stroke-width="1.4"/><path d="M8 8 A14 14 0 0 0 8 34 Z" fill="#f2f4f7" stroke="#23282f" stroke-width="1.4"/><circle cx="10" cy="21" r="2.6" fill="#36ff6a"/><path d="M14 21 H22" stroke="#9aa2ad" stroke-width="2.4"/><path d="M3 30 A16 16 0 0 1 3 12" fill="none" stroke="#5ff1ff" stroke-width="2.6" stroke-linecap="round"/><path d="M1 16 L3 11 L7.5 13.5" fill="none" stroke="#5ff1ff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  thrusters: '<svg viewBox="0 0 40 40"><rect x="12" y="12" width="16" height="16" fill="#d4a72c" stroke="#7a5a08" stroke-width="1.4"/><circle cx="9" cy="9" r="4" fill="#dfe8ff" opacity="0.8"/><circle cx="31" cy="9" r="3.4" fill="#36c46a" stroke="#23282f" stroke-width="1.2"/><circle cx="31" cy="31" r="4" fill="#dfe8ff" opacity="0.8"/><rect x="11" y="11" width="4" height="4" fill="#6a727d"/><rect x="25" y="25" width="4" height="4" fill="#6a727d"/></svg>',
  wipe: '<svg viewBox="0 0 40 40"><rect x="2" y="15" width="36" height="10" fill="#2b4fb0" stroke="#5ff1ff" stroke-width="1.6"/><rect x="22" y="15" width="16" height="10" fill="#8a7a5a" opacity="0.9"/><path d="M4 31 H19" stroke="#5ff1ff" stroke-width="3" stroke-linecap="round"/><path d="M15 27.5 L19.5 31 L15 34.5" fill="none" stroke="#5ff1ff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 11 L8 7 M12 11 L14 7" stroke="#fff4d0" stroke-width="2" stroke-linecap="round"/></svg>',
  antenna: '<svg viewBox="0 0 40 40"><rect x="4" y="22" width="16" height="14" fill="#d4a72c" stroke="#7a5a08" stroke-width="1.4"/><path d="M16 22 V6" stroke="#cfd6df" stroke-width="3" stroke-linecap="round"/><circle cx="16" cy="5" r="3" fill="#36ff6a"/><path d="M16 22 L33 26" stroke="#cfd6df" stroke-width="2.4" stroke-dasharray="2 3"/><path d="M30 18 A14 14 0 0 0 22 8" fill="none" stroke="#5ff1ff" stroke-width="2.8" stroke-linecap="round"/><path d="M21 12 L22 7.5 L26.4 8.8" fill="none" stroke="#5ff1ff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  ret: '<svg viewBox="0 0 40 40"><path d="M4 38 L12 24 H28 L36 38 Z" fill="#f2f4f7" stroke="#23282f" stroke-width="1.6" stroke-linejoin="round"/><rect x="15" y="26" width="10" height="8" fill="#23282f"/><path d="M30 4 Q30 16 21 24" fill="none" stroke="#5ff1ff" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 5"/><circle cx="30" cy="5" r="3.4" fill="#f2f4f7" stroke="#23282f" stroke-width="1.2"/><rect x="28" y="8" width="4" height="6" rx="1.5" fill="#f2f4f7" stroke="#23282f" stroke-width="1"/></svg>',
  spin: '<svg viewBox="0 0 40 40"><path d="M20 4 A16 16 0 1 1 6.1 12" fill="none" stroke="#5ff1ff" stroke-width="3.2" stroke-linecap="round"/><path d="M2.5 6.5 L6.4 12.4 L12.5 9.6" fill="none" stroke="#5ff1ff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/><rect x="16" y="16" width="8" height="8" fill="#d4a72c" stroke="#7a5a08" stroke-width="1.2"/><path d="M10 20 H16 M24 20 H30" stroke="#2b4fb0" stroke-width="4" stroke-linecap="round"/></svg>',
  probe: '<svg viewBox="0 0 40 40"><rect x="2" y="12" width="14" height="16" fill="#d4a72c" stroke="#7a5a08" stroke-width="1.4"/><path d="M16 14 L22 17 L22 23 L16 26 Z" fill="#cfd6df" stroke="#23282f" stroke-width="1.2"/><path d="M38 20 H22" stroke="#ffd23e" stroke-width="3" stroke-linecap="round"/><path d="M27 15.5 L22.5 20 L27 24.5" fill="none" stroke="#5ff1ff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  panel: '<svg viewBox="0 0 40 40"><rect x="4" y="20" width="32" height="16" fill="#d4a72c" stroke="#7a5a08" stroke-width="1.4"/><rect x="9" y="17" width="22" height="4" fill="#23282f"/><path d="M9 17 L24 4" stroke="#e8ecf0" stroke-width="4" stroke-linecap="round"/><circle cx="14" cy="19" r="1.6" fill="#e0483e"/><rect x="18.5" y="17.5" width="3" height="3" fill="#2f6fd0"/><rect x="25" y="17.3" width="2.4" height="3.4" fill="#ffd23e"/><path d="M30 10 A6 6 0 0 0 26 4" fill="none" stroke="#5ff1ff" stroke-width="2.6" stroke-linecap="round"/></svg>',
  plugs: '<svg viewBox="0 0 40 40"><circle cx="8" cy="10" r="5" fill="#e0483e" stroke="#23282f" stroke-width="1.4"/><rect x="15.5" y="5" width="9" height="9" rx="1.5" fill="#2f6fd0" stroke="#23282f" stroke-width="1.4"/><rect x="29" y="4.5" width="8" height="10" rx="3.2" fill="#ffd23e" stroke="#23282f" stroke-width="1.4"/><rect x="2" y="25" width="36" height="12" rx="2" fill="#23282f"/><circle cx="8" cy="31" r="3.6" fill="none" stroke="#e0483e" stroke-width="2.4"/><rect x="16.5" y="27.5" width="7" height="7" fill="none" stroke="#2f6fd0" stroke-width="2.4"/><rect x="29.5" y="27" width="7" height="8" rx="3" fill="none" stroke="#ffd23e" stroke-width="2.4"/></svg>',
  wake: '<svg viewBox="0 0 40 40"><rect x="13" y="13" width="14" height="14" fill="#d4a72c" stroke="#7a5a08" stroke-width="1.4"/><path d="M2 20 H13 M27 20 H38" stroke="#5ff1ff" stroke-width="5" stroke-linecap="round"/><circle cx="20" cy="9" r="3" fill="#36ff6a"/><g stroke="#ffe27a" stroke-width="2.4" stroke-linecap="round"><path d="M20 2 V0.5 M12 5 L10.5 3.5 M28 5 L29.5 3.5"/></g><circle cx="15.5" cy="31" r="1.8" fill="#ffe27a"/><circle cx="20" cy="31" r="1.8" fill="#ffe27a"/><circle cx="24.5" cy="31" r="1.8" fill="#ffe27a"/></svg>',
  choose: '<svg viewBox="0 0 40 40"><rect x="1.5" y="8" width="17" height="22" rx="2" fill="#1b2a44" stroke="#5ff1ff" stroke-width="2"/><path d="M10 12 L14 26 L6 26 Z" fill="#f2f4f7"/><rect x="8.5" y="19" width="3" height="4" fill="#d4a72c"/><rect x="21.5" y="8" width="17" height="22" rx="2" fill="#1b2a44" stroke="#5ff1ff" stroke-width="2"/><rect x="27" y="17" width="6" height="5" fill="#d4a72c"/><path d="M28 22 L30 28 L32 22 Z" fill="#ff7a1a"/><path d="M30 10 L31 12.6 L33.6 13.2 L31 14 L30 16.4 L29 14 L26.4 13.2 L29 12.6 Z" fill="#fff4d0"/></svg>',
  // (13 and 15 are his choice's: until he chooses, both halves of a picture; then his ending's. The three differ in
  // length -- the strip rebuilds its pictures when one of them does)
  carry0: '<svg viewBox="0 0 40 40"><path d="M20 3 V37" stroke="#5ff1ff" stroke-width="2" stroke-dasharray="2 4"/><path d="M4 33 L11 22 L18 33 Z" fill="#f2f4f7"/><rect x="9" y="26" width="4" height="4" fill="#d4a72c"/><rect x="26" y="20" width="7" height="6" fill="#d4a72c"/><path d="M27.5 26 L29.5 33 L31.5 26 Z" fill="#ff7a1a"/></svg>',
  carryHome: '<svg viewBox="0 0 40 40"><path d="M30 6 Q22 8 18 20" fill="none" stroke="#5ff1ff" stroke-width="3.2" stroke-linecap="round" stroke-dasharray="1 5.5"/><rect x="27" y="2" width="9" height="8" fill="#d4a72c" stroke="#7a5a08" stroke-width="1.2"/><path d="M4 38 L12 24 H28 L36 38 Z" fill="#f2f4f7" stroke="#23282f" stroke-width="1.6" stroke-linejoin="round"/><rect x="15" y="26" width="10" height="8" fill="#23282f"/></svg>',
  carryBoost: '<svg viewBox="0 0 40 40"><rect x="5" y="12" width="14" height="14" fill="#d4a72c" stroke="#7a5a08" stroke-width="1.4"/><path d="M19 15 L24 17 L24 21 L19 23 Z" fill="#cfd6df" stroke="#23282f" stroke-width="1.1"/><rect x="28" y="14" width="10" height="10" rx="2" fill="#f2f4f7" stroke="#23282f" stroke-width="1.4"/><rect x="28" y="17.5" width="10" height="3" fill="#e0483e"/><path d="M27 31 H18" stroke="#5ff1ff" stroke-width="3" stroke-linecap="round"/><path d="M21.5 27.5 L17.5 31 L21.5 34.5" fill="none" stroke="#5ff1ff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  finish0: '<svg viewBox="0 0 40 40"><rect x="3" y="20" width="14" height="14" rx="2" fill="#23282f" stroke="#f2f4f7" stroke-width="1.6"/><rect x="7" y="24" width="6" height="6" fill="#d4a72c"/><path d="M30 4 L31.4 8 L35.4 9 L31.4 10.4 L30 14.4 L28.6 10.4 L24.6 9 L28.6 8 Z" fill="#fff4d0"/><rect x="26.5" y="22" width="7" height="6" fill="#d4a72c"/><path d="M27.5 28 L30 36 L32.5 28 Z" fill="#ff7a1a"/></svg>',
  finishHome: '<svg viewBox="0 0 40 40"><path d="M4 38 L12 22 H28 L36 38 Z" fill="#f2f4f7" stroke="#23282f" stroke-width="1.6" stroke-linejoin="round"/><rect x="14" y="24" width="12" height="10" fill="#23282f"/><rect x="16.5" y="24" width="7" height="6" fill="#d4a72c"/><ellipse cx="20" cy="33" rx="7" ry="2" fill="none" stroke="#36c46a" stroke-width="2.4"/><path d="M20 4 V15" stroke="#5ff1ff" stroke-width="3" stroke-linecap="round"/><path d="M15.5 11 L20 15.5 L24.5 11" fill="none" stroke="#5ff1ff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  finishBoost: '<svg viewBox="0 0 40 40"><path d="M30 2 L31.6 6.6 L36.2 8 L31.6 9.4 L30 14 L28.4 9.4 L23.8 8 L28.4 6.6 Z" fill="#fff4d0"/><path d="M22 14 L27 10" stroke="#5ff1ff" stroke-width="2" stroke-dasharray="2 3"/><rect x="12" y="12" width="12" height="11" fill="#d4a72c" stroke="#7a5a08" stroke-width="1.4"/><path d="M6 17.5 H12 M24 17.5 H30" stroke="#2b4fb0" stroke-width="3.5" stroke-linecap="round"/><rect x="14" y="23" width="8" height="6" fill="#f2f4f7" stroke="#23282f" stroke-width="1.2"/><path d="M14.5 29 L18 39 L21.5 29 Z" fill="#ff7a1a" stroke="#ffd23e" stroke-width="1.2"/><circle cx="18" cy="31.5" r="1.6" fill="#ffe27a"/></svg>',
};
function shmResTs(m) { for (const t of m.ts) { t.off = true; t.green = false; } return m.ts; }
function shmResTsAt(m, i, w) { const t = m.ts[i]; shmPx(w, t); t.green = false; if (shmCamFar(m, SHR.cam.settle)) t.off = true; return t; }
// the dotted paths on the screen: the astronaut's chest from where it is to the hold place; the satellite from where it
// is to over the bay
// (v242: the way out in two legs -- to the hoop at `ring`, then on to the satellite: the current leg's rest)
function shmResLegEnd(m) { if (m.k && m.k.i <= SHI.fly) { for (const r of SHR.fly.rings) if (m.flyU < r - 1e-6) return r; return SHR.fly.rings[SHR.fly.rings.length - 1]; } return 1; }
function shmResLegStart(m) { let a = 0; for (const r of SHR.fly.rings) if (m.flyU >= r - 1e-6) a = r; return a; }
function shmResFlyPts(m) { const n = SHR.fly.samples, out = shdWpts, e = shmResLegEnd(m); let c = 0; for (let i = 0; i <= n; i++) shmShipW(shmResFlyAt(m.flyU + (e - m.flyU) * i / n, shrA).add(shrE.set(0, SHRA.chest, 0)), out[c++]); return out.slice(0, c); }
// (v242) the way home: from where the astronaut let go, bowed up, to the bay
function shmResRetAt(m, u, out) { return m.retA ? shmResQuad(m.retA, m.retC, shrHome, u, out) : out.copy(shrHome); }
function shmResRetEnd(m) { return m.retU < SHR.ret.ring - 1e-6 ? SHR.ret.ring : 1; }
function shmResRetPts(m) { const n = SHR.ret.samples, out = shdWpts, e = shmResRetEnd(m); let c = 0; for (let i = 0; i <= n; i++) shmShipW(shmResRetAt(m, m.retU + (e - m.retU) * i / n, shrA).add(shrE.set(0, SHRA.chest, 0)), out[c++]); return out.slice(0, c); }
function shmResTowPts(m) { const n = SHR.tow.samples, out = shdWpts; let c = 0; for (let i = 0; i <= n; i++) shmActW(shmResTowAt(m.towU + (1 - m.towU) * i / n, shrA), out[c++], m); return out.slice(0, c); }
// the straight ways: the astronaut's chest from the hold to the dock (4); the satellite from over the cradle into it (10)
const shrAx = { x0: 0, y0: 0, x1: 0, y1: 0, len: 0, ux: 0, uy: 0, off: true }, shrWa = new THREE.Vector3(), shrWb = new THREE.Vector3();
function shmResProbeAxis(m) { return shmTelAxisW(shmShipW(shmResBehind(m, SHR.fly.hold, shrWa).add(shrE.set(0, SHRA.chest, 0)), shrWa), shmShipW(shmResBehind(m, SHR.probe.dock, shrWb).add(shrE.set(0, SHRA.chest, 0)), shrWb), shrAx); }
function shmResStowAxis(m) { return shmTelAxisW(shmActW(shrOver, shrWa, m), shmActW(shrCrad, shrWb, m), shrAx); }
// (v242) the wing being wiped, root to tip (its dust's front to the tip); the antenna's tip, where it is to straight
function shmResWipeAxis(m) { const sx = m.wipeI ? 1 : -1; return shmTelAxisW(shmResW(m, shmResSatL(m, shmResWingL(sx, m.wipe[m.wipeI] || 0, shrD), shrC), shrWa), shmResW(m, shmResSatL(m, shmResWingL(sx, 1, shrD), shrC), shrWb), shrAx); }
function shmResDishAxis(m) { return shmTelAxisW(shmResW(m, shmResSatL(m, shmResDishRimL(m.dishU, shrD), shrC), shrWa), shmResW(m, shmResSatL(m, shmResDishRimL(1, shrD), shrC), shrWb), shrAx); }
function shmResAntAxis(m) { return shmTelAxisW(shmResW(m, shmResSatL(m, shmResAntTipL(m.antU, shrD), shrC), shrWa), shmResW(m, shmResSatL(m, shmResAntTipL(1, shrD), shrC), shrWb), shrAx); }
// THE CIRCLE: the satellite's middle on the screen, the track's radius there (px), and which way round its spin goes on
// the screen (+1 the way the screen's angle grows -- y down: clockwise as drawn)
const shrSpinC = { x: 0, y: 0, r: 0, sense: 1, off: true }, shrPx = { x: 0, y: 0 }, shrPx2 = { x: 0, y: 0 };
const shrCrankAt = new THREE.Vector3().fromArray(SHR.crank.at);
function shmResSpinC(m) {
  // (v242: the crank's step asks the circle round the crank, the arrows' way -- clockwise on the screen)
  const C = shrSpinC, crank = !!m.k && !m.k.fin && SHR_STEPS[m.k.i] === "crank";
  const w = crank ? shmResW(m, shmResSatL(m, shrCrankAt, shrA), shrA) : shmResW(m, m.satP, shrA);
  shmPx(w, C); if (C.off) return C;
  C.r = (crank ? SHR.crank.ringR : SHR.spin.ringR) * shScale() / shmPxSize(w, 1);
  if (crank) { C.sense = 1; return C; }
  // (two points a little way round its axis, as it turns: which way that goes on the screen)
  shmResFrameQ(m, shrQ);
  const ax = shrB.copy(shrZ).applyQuaternion(m.satQ), r0 = shrC.copy(shrX).applyQuaternion(m.satQ), r1 = shrD.copy(r0).applyAxisAngle(ax, 0.3);
  shmPx(shmResW(m, shrE.copy(m.satP).addScaledVector(r0, SHR.spin.ringR), shrE), shrPx); shmPx(shmResW(m, shrE.copy(m.satP).addScaledVector(r1, SHR.spin.ringR), shrE), shrPx2);
  let d = Math.atan2(shrPx2.y - C.y, shrPx2.x - C.x) - Math.atan2(shrPx.y - C.y, shrPx.x - C.x);
  while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
  C.sense = d >= 0 ? 1 : -1;
  return C;
}
// the circle's track: `arc` of a turn from its top, round the spin's way
function shmResSpinPts() {
  const C = shrSpinC, n = SHR.spin.samples, out = [];
  if (C.off) return null;
  for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + C.sense * SHR.spin.arc * 2 * Math.PI * i / n; out.push({ x: C.x + C.r * Math.cos(a), y: C.y + C.r * Math.sin(a) }); }
  return out;
}
// his finger's turn round the middle this frame, the spin's way (rad; 0 if under the floor or too near the middle)
function shmResCircle(m, g, dt) {
  const c = shmResSpinC(m);
  if (c.off || !g.touch || g.down) { m.spinLast = null; return 0; }
  const dx = g.now.x - c.x, dy = g.now.y - c.y;
  if (Math.hypot(dx, dy) < SHR.spin.minR) { m.spinLast = null; return 0; }
  const a = Math.atan2(dy, dx);
  if (m.spinLast === null) { m.spinLast = a; return 0; }
  let d = a - m.spinLast; m.spinLast = a;
  while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
  const w = d * c.sense;
  return w / Math.max(dt, 1e-6) >= SHR.spin.minW ? w : 0;
}
// a drag TO (a plug, the booster): carried with the finger in its plane facing him, at its own depth (raw, the act's frame)
const shrCamR = new THREE.Vector3(), shrCamU = new THREE.Vector3();
function shmResCarry(m, p, g) {
  camera.updateMatrixWorld();
  shrCamR.setFromMatrixColumn(camera.matrixWorld, 0); shrCamU.setFromMatrixColumn(camera.matrixWorld, 1);
  const w = shmResW(m, p, shrA), mpp = shmPxSize(w, 1) / shScale();
  const K = mkCarryKeep(w, g.dx, g.dy);   // (v244, the reach: never carried off the screen or under a control)
  shrB.copy(shrCamR).multiplyScalar(K.dx * mpp).addScaledVector(shrCamU, -K.dy * mpp);
  shmResFrameQ(m, shrQ).invert(); shrB.applyQuaternion(shrQ);
  p.add(shrB);
  // (never carried into the astronaut: held off `keep` m from their chest)
  const ch = shrC.copy(m.astP).add(shrE.set(0, SHRA.chest, 0)), d = p.distanceTo(ch), keep = SHR.plugs.size * 1.6;
  if (d < keep) p.sub(ch).multiplyScalar(keep / Math.max(d, 1e-3)).add(ch);
}
const shrIcon = (k) => (m) => !m || !m.choice ? SHR_ICON[k + "0"] : m.choice === "boost" ? SHR_ICON[k + "Boost"] : SHR_ICON[k + "Home"];
// the poly pull's ghost and cue
function shmResPolyGhost(pp, dur) { return shmDockPolyGhost(pp, dur); }

// (a tap row's help: one more of its targets every `T` s at the help's top rung)
function shmResAssistTap(m, dt, T, fn) { if (m.aLastF !== frameCount - 1) m.aT = 0; m.aLastF = frameCount; m.aT += dt; if (m.aT >= T) { m.aT = 0; fn(); } }
// (a pull with a glide at its end: `u` of [`a`, `b`] while he pulls along `ax`; past `snapU` of the leg it glides on)
function shmResGlide(m, g, dt, k, a, b, ax, C, onEnd) {
  if (m[k + "SnapT"] >= 0) { m[k + "SnapT"] += dt; m[k + "U"] = m[k + "From"] + (b - m[k + "From"]) * smoothstep(0, 1, clamp(m[k + "SnapT"] / C.snapT, 0, 1)); if (m[k + "SnapT"] >= C.snapT) { m[k + "U"] = b; m[k + "SnapT"] = -1; if (onEnd) onEnd(); } return false; }
  if (m[k + "U"] >= b) return false;
  if (mkAlongStick(g, ax) <= 0) return false;
  m[k + "U"] = Math.min(b, m[k + "U"] + C.creep * dt);
  if (m[k + "U"] >= a + (b - a) * C.snapU) { m[k + "SnapT"] = 0; m[k + "From"] = m[k + "U"]; }
  return true;
}
const shmResRows = [
  { key: "jetpack", icon: SHR_ICON.jetpack, gesture: "tap", pay: SHR.jetpack.pay,
    frame(m, g) {
      const ts = shmResRows[SHI.jetpack].targets(m), i = mkTap(m.k, g, ts); if (i < 0) return false;
      if (i === 0) { m.jet = 1; m.jetT = 0; m.sounds.click++; ringNote(2); } else { m.buck[i - 1] = true; m.sounds.click++; ringNote(3); }
      return true;
    },
    assist(m, dt) { shmResAssistTap(m, dt, SHR.jetpack.assist, () => { if (m.jet < 1) { m.jet = 1; m.jetT = 0; } else if (!m.buck[0]) m.buck[0] = true; else m.buck[1] = true; }); },
    done(m) { return m.jet >= 1 && m.buck[0] && m.buck[1]; },
    end(m) { m.jet = 1; m.jetT = SHR.jetpack.foldT; m.buck = [true, true]; },
    onDone(m) { m.sounds.chime++; chime(); },
    targets(m) {
      const ts = shmResTs(m);
      if (m.jet < 1) shmResTsAt(m, 0, shmShipW(shrA.copy(m.astP).add(shrE.set(0, SHR.jet.y, SHR.jet.d + 0.2)), shrB));
      else for (let i = 0; i < 2; i++) if (!m.buck[i]) shmResTsAt(m, i + 1, shmResBuckleAt(m, i, shrB));
      return ts;
    },
    ghost(m) { const t = m.ts.find(t => !t.off); return t ? { kind: "tap", x: t.x, y: t.y } : null; },
    cue: mkCueTap,
    assistTime() { return 3 * SHR.jetpack.assist; } },
  { key: "fly", icon: SHR_ICON.fly, gesture: "drag", pay: SHR.fly.pay,
    frame(m, g, dt) { const a = shmResLegStart(m), b = m.flySnapT >= 0 ? m.flyTo : shmResLegEnd(m); m.flyTo = b; return shmResGlide(m, g, dt, "fly", a, b, shmDockPolyAxis(shmDockPolyPx(shmResFlyPts(m))), SHR.fly, () => shmResHoop(m, b)); },
    assist(m, dt) { if (m.flySnapT >= 0) return; const R = SHR.fly.rings, e = shmResLegEnd(m); m.flyU = Math.min(e, m.flyU + R[R.length - 1] * dt / SHR.fly.assist); if (m.flyU >= e) shmResHoop(m, e); },
    done(m) { const R = SHR.fly.rings; return m.flyU >= R[R.length - 1] && m.flySnapT < 0; },
    end(m) { const R = SHR.fly.rings; m.flyU = R[R.length - 1]; m.flySnapT = -1; R.forEach((_, j) => { m.hoopT[j] = SHR.fly.pay; }); },
    targets(m) { const ts = shmResTs(m); shmResTsAt(m, 0, shmShipW(shrA.copy(m.astP).add(shrE.set(0, SHRA.chest, 0)), shrB)); return ts; },
    ghost(m) { if (m.ts[0].off) return null; return shmResPolyGhost(shmDockPolyPx(shmResFlyPts(m)), (shmResLegEnd(m) - m.flyU) / SHR.fly.creep); },
    cue(m) { return shmDockPolyCue(shmDockPolyPx(shmResFlyPts(m)), m.flySnapT < 0 && !shmResRows[SHI.fly].done(m)); },
    assistTime() { return SHR.fly.assist; } },
  { key: "approach", icon: SHR_ICON.approach, gesture: "drag", pay: SHR.approach.pay,
    enter(m) { m.flySnapT = -1; },
    frame(m, g, dt) { const R = SHR.fly.rings; return shmResGlide(m, g, dt, "fly", R[R.length - 1], 1, shmDockPolyAxis(shmDockPolyPx(shmResFlyPts(m))), SHR.fly); },
    assist(m, dt) { if (m.flySnapT >= 0) return; const R = SHR.fly.rings; m.flyU = Math.min(1, m.flyU + (1 - R[R.length - 1]) * dt / SHR.approach.assist); },
    done(m) { return m.flyU >= 1 && m.flySnapT < 0; },
    end(m) { m.flyU = 1; m.flySnapT = -1; },
    onDone(m) { m.sounds.beep++; satBeep(); },
    targets(m) { const ts = shmResTs(m); shmResTsAt(m, 0, shmShipW(shrA.copy(m.astP).add(shrE.set(0, SHRA.chest, 0)), shrB)); return ts; },
    ghost(m) { if (m.ts[0].off) return null; return shmResPolyGhost(shmDockPolyPx(shmResFlyPts(m)), (1 - m.flyU) / SHR.fly.creep); },
    cue(m) { return shmDockPolyCue(shmDockPolyPx(shmResFlyPts(m)), m.flyU < 1 && m.flySnapT < 0); },
    assistTime() { return SHR.approach.assist; } },
  { key: "spin", icon: SHR_ICON.spin, gesture: "drag", pay: SHR.spin.pay,
    enter(m) { m.spinLast = null; },
    frame(m, g, dt) { const w = shmResCircle(m, g, dt); if (!(w > 0)) return false; m.match = Math.min(1, m.match + w / (SHR.spin.turns * 2 * Math.PI)); return true; },
    assist(m, dt) { m.match = Math.min(1, m.match + dt / SHR.spin.assist); },
    done(m) { return m.match >= 1; },
    end(m) { m.match = 1; m.ang = shmResStop(); m.angFrom = m.angTo = m.ang; },
    onDone(m) { m.angFrom = m.ang; m.angTo = shmResStop() + Math.round((m.ang - shmResStop()) / (2 * Math.PI)) * 2 * Math.PI; m.sounds.chime++; chime(); },
    payFrame(m) { m.ang = m.angFrom + (m.angTo - m.angFrom) * smoothstep(0, 1, clamp(m.k.payT / SHR.spin.pay, 0, 1)); },
    targets(m) { const ts = shmResTs(m); shmResTsAt(m, 0, shmResW(m, m.satP, shrB)); return ts; },
    ghost(m) { if (m.ts[0].off) return null; shmResSpinC(m); const pp = shmResSpinPts(); return pp ? { kind: "pull", x: pp[0].x, y: pp[0].y, tx: pp[pp.length - 1].x, ty: pp[pp.length - 1].y, dur: SHR.spin.arc * 2 * Math.PI / SHR.spin.ghostW, path: pp } : null; },
    cue(m) { if (m.ts[0].off) return null; shmResSpinC(m); const pp = shmResSpinPts(); return pp ? { kind: "along", run: m.match < 1, track: { x0: pp[0].x, y0: pp[0].y, x1: pp[pp.length - 1].x, y1: pp[pp.length - 1].y, pts: pp } } : null; },
    assistTime() { return SHR.spin.assist; } },
  { key: "thrusters", icon: SHR_ICON.thrusters, gesture: "tap", pay: SHR.thrusters.pay,
    frame(m, g) { const ts = shmResRows[SHI.thrusters].targets(m), i = mkTap(m.k, g, ts); if (i < 0) return false; m.thr[i] = true; m.sounds.puff++; ringNote(1); return true; },
    assist(m, dt) { shmResAssistTap(m, dt, SHR.thrusters.assist, () => { const i = m.thr.indexOf(false); if (i >= 0) m.thr[i] = true; }); },
    done(m) { return m.thr.every(Boolean); },
    end(m) { m.thr = [true, true, true]; m.wobK = 0; },
    onDone(m) { m.sounds.beep++; satBeep(); },
    targets(m) { const ts = shmResTs(m); for (let i = 0; i < 3; i++) if (!m.thr[i]) shmResTsAt(m, i, shmResW(m, shmResSatL(m, shmResThrL(i, shrD), shrA), shrB)); return ts; },
    ghost(m) { const t = m.ts.find(t => !t.off); return t ? { kind: "tap", x: t.x, y: t.y } : null; },
    cue: mkCueTap,
    assistTime() { return 3 * SHR.thrusters.assist; } },
  { key: "debris", icon: SHR_ICON.debris, gesture: "drag", pay: SHR.debris.pay,
    enter(m) { m.deHeld = false; mkCarryBegin(m.k); },
    frame: shmResDebrisFrame,
    assist(m, dt) {
      if (m.deIn || m.deSnap) return;
      if (m.aLastF !== frameCount - 1) { m.aFrom = m.deP.clone(); m.aT = 0; }
      m.aLastF = frameCount; m.aT += dt;
      m.deP.copy(m.aFrom).lerp(shmResBagAt(m, shrA), smoothstep(0, 1, clamp(m.aT / SHR.debris.assist, 0, 1)));
      if (m.aT >= SHR.debris.assist) m.deSnap = { from: m.deP.clone(), t: 0 };
    },
    done(m) { return m.deIn; },
    end(m) { m.deIn = true; m.deSnap = null; m.deHeld = false; },
    onDone(m) { m.sounds.bag++; deepPop(); },
    targets(m) { const ts = shmResTs(m); if (!m.deIn && !m.deSnap) shmResTsAt(m, 0, shmResW(m, m.deP, shrB)); return ts; },
    ghost(m) {
      if (m.ts[0].off) return null;
      shmPx(shmResW(m, m.deP, shrA), shrPx); shmPx(shmResDebrisSeatW(m, shrC), shrPx2);
      return shrPx.off || shrPx2.off ? null : { kind: "drag", x: shrPx.x, y: shrPx.y, tx: shrPx2.x, ty: shrPx2.y };
    },
    cue(m) {
      if (m.deIn || m.deSnap) return null;
      shmPx(shmResW(m, m.deP, shrA), shrPx); shmPx(shmResDebrisSeatW(m, shrC), shrPx2);
      return shrPx.off || shrPx2.off ? null : { kind: "to", handle: { x: shrPx.x, y: shrPx.y }, socket: { x: shrPx2.x, y: shrPx2.y }, ring: true, shape: shmResDebrisShape(m) };
    },
    assistTime() { return SHR.debris.assist + SHR.debris.snapT; } },
  { key: "probe", icon: SHR_ICON.probe, gesture: "drag", pay: SHR.probe.pay,
    frame(m, g, dt) {
      if (m.prSnapT >= 0) { m.prSnapT += dt; m.prU = m.prFrom + (1 - m.prFrom) * smoothstep(0, 1, clamp(m.prSnapT / SHR.probe.snapT, 0, 1)); if (m.prSnapT >= SHR.probe.snapT) { m.prU = 1; m.prSnapT = -1; m.docked = true; } return false; }
      if (m.docked) return false;
      if (mkAlongStick(g, shmResProbeAxis(m)) <= 0) return false;
      m.prU = Math.min(1, m.prU + SHR.probe.creep * dt);
      if (m.prU >= SHR.probe.snapU) { m.prSnapT = 0; m.prFrom = m.prU; }
      return true;
    },
    assist(m, dt) { if (m.prSnapT >= 0) return; m.prU = Math.min(1, m.prU + dt / SHR.probe.assist); if (m.prU >= 1) m.docked = true; },
    done(m) { return m.docked; },
    end(m) { m.prU = 1; m.prSnapT = -1; m.docked = true; m.jawT = SHR.probe.jawT; },
    onDone(m) { m.jawT = 0; m.sounds.clunk++; thunk(); flags.shmGrips = (flags.shmGrips || 0) + 1; },
    targets(m) { const ts = shmResTs(m); shmResTsAt(m, 0, shmShipW(shrA.copy(m.astP).add(shrE.set(0, SHRA.chest, 0)), shrB)); return ts; },
    ghost(m) { if (m.ts[0].off) return null; return shmTelPullGhost(shmResProbeAxis(m), 1 - m.prU, SHR.probe.creep); },
    cue(m, ts) { const t = ts && ts[0]; if (!t || t.off) return null; const ax = shmResProbeAxis(m); return ax.off ? null : mkCueAlong(t, ax, ax.len * (1 - m.prU), !m.docked && m.prSnapT < 0); },
    assistTime() { return SHR.probe.assist; } },
  { key: "fuel", icon: SHR_ICON.fuel, gesture: "hold", pay: SHR.fuel.pay,
    frame(m, g, dt) { if (!g.touch) return false; m.fuel = Math.min(1, m.fuel + SHR.fuel.rate * dt); return true; },
    assist(m, dt) { m.fuel = Math.min(1, m.fuel + dt / SHR.fuel.assist); },
    done(m) { return m.fuel >= 1; },
    end(m) { m.fuel = 1; },
    onDone(m) { m.sounds.fill++; ringNote(4); chime(); },
    targets(m) { const ts = shmResTs(m); shmResTsAt(m, 0, shmResW(m, shmResSatL(m, shrTank, shrA), shrB)); return ts; },
    ghost(m) { const t = m.ts[0]; return t.off ? null : { kind: "hold", x: t.x, y: t.y }; },
    cue(m, ts) { return mkCueHold(ts, m.fuel); },
    assistTime() { return SHR.fuel.assist; } },
  { key: "panel", icon: SHR_ICON.panel, gesture: "tap", pay: SHR.lid.pay,
    frame(m, g) { const ts = shmResRows[SHI.panel].targets(m), i = mkTap(m.k, g, ts); if (i < 0) return false; m.latch[i] = true; m.sounds.latch++; ringNote(3 + i); if (m.latch.every(Boolean)) m.lidOpen = true; return true; },
    assist(m, dt) { shmResAssistTap(m, dt, SHR.lid.assist, () => { const i = m.latch.indexOf(false); if (i >= 0) m.latch[i] = true; if (m.latch.every(Boolean)) m.lidOpen = true; }); },
    done(m) { return m.lidOpen; },
    end(m) { m.latch = [true, true, true, true]; m.lidOpen = true; m.lidT = SHR.lid.openT; },
    onDone(m) { m.lidT = 0; m.sounds.whoosh++; whoosh(); },
    targets(m) { const ts = shmResTs(m); for (let i = 0; i < 4; i++) if (!m.latch[i]) shmResTsAt(m, i, shmResW(m, shmResSatL(m, shmResLatchL(i, shrD), shrA), shrB)); return ts; },
    ghost(m) { const t = m.ts.find(t => !t.off); return t ? { kind: "tap", x: t.x, y: t.y } : null; },
    cue: mkCueTap,
    assistTime() { return 4 * SHR.lid.assist; } },
  { key: "plugs", icon: SHR_ICON.plugs, gesture: "drag", pay: SHR.plugs.pay,
    enter(m) { m.plHeld = -1; m.plT = 0; mkCarryBegin(m.k); },
    frame: shmResPlugsFrame,
    assist(m, dt) {
      const i = shmResPlugNext(m); if (i < 0) return;
      if (m.aLastF !== frameCount - 1 || m.aPl !== i) { m.aFrom = m.plP[i].clone(); m.aT = 0; m.aPl = i; }
      m.aLastF = frameCount; m.aT += dt;
      m.plP[i].copy(m.aFrom).lerp(shmResSatL(m, shmResPlugInL(i, shrD), shrA), smoothstep(0, 1, clamp(m.aT / SHR.plugs.assist, 0, 1)));
      if (m.aT >= SHR.plugs.assist) shmResPlugSnap(m, i);
    },
    done(m) { return m.plIn[0] && m.plIn[1] && m.plIn[2]; },
    end(m) { for (let i = 0; i < 3; i++) { shmResSatL(m, shmResPlugInL(i, shrA), m.plP[i]); m.plIn[i] = true; m.plSnap[i] = null; } m.plHeld = -1; },
    targets(m) { const ts = shmResTs(m); for (let i = 0; i < 3; i++) if (!m.plIn[i] && !m.plSnap[i]) shmResTsAt(m, i, shmResW(m, m.plP[i], shrA)); return ts; },
    ghost(m) {
      const i = shmResPlugNext(m); if (i < 0) return null;
      shmPx(shmResW(m, m.plP[i], shrA), shrPx); shmPx(shmResPlugSeatW(m, i, shrC), shrPx2);
      return shrPx.off || shrPx2.off ? null : { kind: "drag", x: shrPx.x, y: shrPx.y, tx: shrPx2.x, ty: shrPx2.y };
    },
    cue(m) {
      const i = m.plHeld >= 0 ? m.plHeld : shmResPlugNext(m); if (i < 0) return null;
      shmPx(shmResW(m, m.plP[i], shrA), shrPx); shmPx(shmResPlugSeatW(m, i, shrC), shrPx2);
      return shrPx.off || shrPx2.off ? null : { kind: "to", handle: { x: shrPx.x, y: shrPx.y }, socket: { x: shrPx2.x, y: shrPx2.y }, ring: true, shape: shmResPlugShape(m, i) };
    },
    assistTime() { return 3 * SHR.plugs.assist + SHR.plugs.snapT; } },
  { key: "antenna", icon: SHR_ICON.antenna, gesture: "drag", pay: SHR.antenna.pay,
    frame(m, g, dt) { return shmResGlide(m, g, dt, "ant", 0, 1, shmResAntAxis(m), SHR.antenna); },
    assist(m, dt) { if (m.antSnapT >= 0) return; m.antU = Math.min(1, m.antU + dt / SHR.antenna.assist); },
    done(m) { return m.antU >= 1 && m.antSnapT < 0; },
    end(m) { m.antU = 1; m.antSnapT = -1; m.antT = SHR.antenna.pay; },
    onDone(m) { m.antT = 0; m.sounds.twang++; satBeep(); },
    targets(m) { const ts = shmResTs(m); shmResTsAt(m, 0, shmResW(m, shmResSatL(m, shmResAntTipL(m.antU, shrD), shrA), shrB)); return ts; },
    ghost(m) { if (m.ts[0].off) return null; return shmTelPullGhost(shmResAntAxis(m), 1 - m.antU, SHR.antenna.creep); },
    cue(m, ts) { const t = ts && ts[0]; if (!t || t.off) return null; const ax = shmResAntAxis(m); return ax.off ? null : mkCueAlong(t, ax, ax.len, m.antU < 1 && m.antSnapT < 0); },
    assistTime() { return SHR.antenna.assist; } },
  { key: "wipe", icon: SHR_ICON.wipe, gesture: "drag", pay: SHR.wipe.pay,
    enter(m) { m.wipeI = 0; },
    frame(m, g, dt) {
      if (m.wipeI > 1) return false;
      if (mkAlongStick(g, shmResWipeAxis(m)) <= 0) return false;
      const j = m.wipeI; m.wipe[j] = Math.min(1, m.wipe[j] + SHR.wipe.creep * dt);
      if (m.wipe[j] >= 1) { m.sounds.shine++; ringNote(6 + j); m.wipeI = j + 1; }
      return true;
    },
    assist(m, dt) { const j = m.wipeI; if (j > 1) return; m.wipe[j] = Math.min(1, m.wipe[j] + dt / SHR.wipe.assist); if (m.wipe[j] >= 1) m.wipeI = j + 1; },
    done(m) { return m.wipe[0] >= 1 && m.wipe[1] >= 1; },
    end(m) { m.wipe = [1, 1]; m.wipeI = 2; },
    onDone(m) { m.sounds.chime++; chime(); },
    targets(m) { const ts = shmResTs(m); if (m.wipeI <= 1) shmResTsAt(m, 0, shmResW(m, shmResSatL(m, shmResWingL(m.wipeI ? 1 : -1, m.wipe[m.wipeI], shrD), shrA), shrB)); return ts; },
    ghost(m) { if (m.ts[0].off || m.wipeI > 1) return null; return shmTelPullGhost(shmResWipeAxis(m), 1 - m.wipe[m.wipeI], SHR.wipe.creep); },
    cue(m, ts) { const t = ts && ts[0]; if (!t || t.off || m.wipeI > 1) return null; const ax = shmResWipeAxis(m); return ax.off ? null : mkCueAlong(t, ax, ax.len, true); },
    assistTime() { return 2 * SHR.wipe.assist; } },
  { key: "patch", icon: SHR_ICON.patch, gesture: "drag", pay: SHR.patch.pay,
    enter(m) { m.paHeld = false; mkCarryBegin(m.k); },
    frame: shmResPatchFrame,
    assist(m, dt) {
      if (m.paIn || m.paSnap) return;
      if (m.aLastF !== frameCount - 1) { m.aFrom = m.paP.clone(); m.aT = 0; }
      m.aLastF = frameCount; m.aT += dt;
      m.paP.copy(m.aFrom).lerp(shmResPatchApp(m, shrA), smoothstep(0, 1, clamp(m.aT / SHR.patch.assist, 0, 1)));
      if (m.aT >= SHR.patch.assist) m.paSnap = { from: m.paP.clone(), t: 0 };
    },
    done(m) { return m.paIn; },
    end(m) { m.paIn = true; m.paSnap = null; m.paHeld = false; },
    onDone(m) { m.sounds.patch++; deepPop(); },
    targets(m) { const ts = shmResTs(m); if (!m.paIn && !m.paSnap) shmResTsAt(m, 0, shmResW(m, m.paP, shrB)); return ts; },
    ghost(m) {
      if (m.ts[0].off) return null;
      shmPx(shmResW(m, m.paP, shrA), shrPx); shmPx(shmResPatchSeatW(m, shrC), shrPx2);
      return shrPx.off || shrPx2.off ? null : { kind: "drag", x: shrPx.x, y: shrPx.y, tx: shrPx2.x, ty: shrPx2.y };
    },
    cue(m) {
      if (m.paIn || m.paSnap) return null;
      shmPx(shmResW(m, m.paP, shrA), shrPx); shmPx(shmResPatchSeatW(m, shrC), shrPx2);
      return shrPx.off || shrPx2.off ? null : { kind: "to", handle: { x: shrPx.x, y: shrPx.y }, socket: { x: shrPx2.x, y: shrPx2.y }, ring: true, shape: shmResPatchShape(m) };
    },
    assistTime() { return SHR.patch.assist + SHR.patch.snapT; } },
  { key: "rivets", icon: SHR_ICON.rivets, gesture: "tap", pay: SHR.rivets.pay,
    frame(m, g) { const ts = shmResRows[SHI.rivets].targets(m), i = mkTap(m.k, g, ts); if (i < 0) return false; m.riv[i] = true; m.sounds.rivet++; ringNote(2 + i); return true; },
    assist(m, dt) { shmResAssistTap(m, dt, SHR.rivets.assist, () => { const i = m.riv.indexOf(false); if (i >= 0) m.riv[i] = true; }); },
    done(m) { return m.riv.every(Boolean); },
    end(m) { m.riv = [true, true, true, true]; },
    onDone(m) { m.sounds.beep++; satBeep(); },
    targets(m) { const ts = shmResTs(m); for (let i = 0; i < 4; i++) if (!m.riv[i]) shmResTsAt(m, i, shmResW(m, shmResSatL(m, shmResRivetL(i, shrD), shrA), shrB)); return ts; },
    ghost(m) { const t = m.ts.find(t => !t.off); return t ? { kind: "tap", x: t.x, y: t.y } : null; },
    cue: mkCueTap,
    assistTime() { return 4 * SHR.rivets.assist; } },
  { key: "dish", icon: SHR_ICON.dish, gesture: "drag", pay: SHR.dish.pay,
    frame(m, g, dt) { return shmResGlide(m, g, dt, "dish", 0, 1, shmResDishAxis(m), SHR.dish); },
    assist(m, dt) { if (m.dishSnapT >= 0) return; m.dishU = Math.min(1, m.dishU + dt / SHR.dish.assist); },
    done(m) { return m.dishU >= 1 && m.dishSnapT < 0; },
    end(m) { m.dishU = 1; m.dishSnapT = -1; m.dishT = SHR.dish.pay; },
    onDone(m) { m.dishT = 0; m.sounds.dish++; ringNote(6); },
    targets(m) { const ts = shmResTs(m); shmResTsAt(m, 0, shmResW(m, shmResSatL(m, shmResDishRimL(m.dishU, shrD), shrA), shrB)); return ts; },
    ghost(m) { if (m.ts[0].off) return null; return shmTelPullGhost(shmResDishAxis(m), 1 - m.dishU, SHR.dish.creep); },
    cue(m, ts) { const t = ts && ts[0]; if (!t || t.off) return null; const ax = shmResDishAxis(m); return ax.off ? null : mkCueAlong(t, ax, ax.len, m.dishU < 1 && m.dishSnapT < 0); },
    assistTime() { return SHR.dish.assist; } },
  { key: "crank", icon: SHR_ICON.crank, gesture: "drag", pay: SHR.crank.pay,
    enter(m) { m.spinLast = null; },
    frame(m, g, dt) { const w = shmResCircle(m, g, dt); if (!(w > 0)) return false; m.crank = Math.min(1, m.crank + w / (SHR.crank.turns * 2 * Math.PI)); return true; },
    assist(m, dt) { m.crank = Math.min(1, m.crank + dt / SHR.crank.assist); },
    done(m) { return m.crank >= 1; },
    end(m) { m.crank = 1; m.crankT = SHR.crank.pay; },
    onDone(m) { m.crankT = 0; m.sounds.crank++; ringNote(6); },
    targets(m) { const ts = shmResTs(m); shmResTsAt(m, 0, shmResW(m, shmResSatL(m, shrCrankAt, shrA), shrB)); return ts; },
    ghost(m) { if (m.ts[0].off) return null; shmResSpinC(m); const pp = shmResSpinPts(); return pp ? { kind: "pull", x: pp[0].x, y: pp[0].y, tx: pp[pp.length - 1].x, ty: pp[pp.length - 1].y, dur: SHR.spin.arc * 2 * Math.PI / SHR.spin.ghostW, path: pp } : null; },
    cue(m) { if (m.ts[0].off) return null; shmResSpinC(m); const pp = shmResSpinPts(); return pp ? { kind: "along", run: m.crank < 1, track: { x0: pp[0].x, y0: pp[0].y, x1: pp[pp.length - 1].x, y1: pp[pp.length - 1].y, pts: pp } } : null; },
    assistTime() { return SHR.crank.assist; } },
  { key: "wake", icon: SHR_ICON.wake, gesture: "hold", pay: SHR.wake.pay,
    frame(m, g, dt) { if (!g.touch) return false; m.wake = Math.min(1, m.wake + SHR.wake.rate * dt); return true; },
    assist(m, dt) { m.wake = Math.min(1, m.wake + dt / SHR.wake.assist); },
    done(m) { return m.wake >= 1; },
    end(m) { m.wake = 1; m.flareT = SHR.wake.flareT; },
    onDone(m) { m.flareT = 0; m.sounds.chord++; chime(); ringNote(5); },
    targets(m) { const ts = shmResTs(m); shmResTsAt(m, 0, shmResW(m, m.satP, shrB)); return ts; },
    ghost(m) { const t = m.ts[0]; return t.off ? null : { kind: "hold", x: t.x, y: t.y }; },
    cue(m, ts) { return mkCueHold(ts, m.wake); },
    assistTime() { return SHR.wake.assist; } },
  { key: "unplug", icon: SHR_ICON.unplug, gesture: "tap", pay: SHR.unplug.pay,
    frame(m, g) { const ts = shmResRows[SHI.unplug].targets(m), i = mkTap(m.k, g, ts); if (i < 0) return false; m.unT[i] = 0; m.sounds.unplug++; ringNote(4 - i); return true; },
    assist(m, dt) { shmResAssistTap(m, dt, SHR.unplug.assist, () => { const i = m.unT.findIndex(v => v < 0); if (i >= 0) m.unT[i] = 0; }); },
    done(m) { return m.unT.every(v => v >= 0); },
    end(m) { m.unT = [SHR.unplug.reelT, SHR.unplug.reelT, SHR.unplug.reelT]; },
    onDone(m) { m.sounds.beep++; satBeep(); },
    targets(m) { const ts = shmResTs(m); for (let i = 0; i < 3; i++) if (m.unT[i] < 0) shmResTsAt(m, i, shmResW(m, m.plP[i], shrB)); return ts; },
    ghost(m) { const t = m.ts.find(t => !t.off); return t ? { kind: "tap", x: t.x, y: t.y } : null; },
    cue: mkCueTap,
    assistTime() { return 3 * SHR.unplug.assist; } },
  { key: "photo", icon: SHR_ICON.photo, gesture: "tap", pay: SHR.photo.pay,
    frame(m, g) { const ts = shmResRows[SHI.photo].targets(m), i = mkTap(m.k, g, ts); if (i < 0) return false; m.photo = true; return true; },
    assist(m, dt) { if (m.aLastF !== frameCount - 1) m.aT = 0; m.aLastF = frameCount; m.aT += dt; if (m.aT >= SHR.photo.assist) m.photo = true; },
    done(m) { return m.photo; },
    end(m) { m.photo = true; m.photoT = SHR.photo.flashT; },
    onDone(m) { m.photoT = 0; m.sounds.snap++; ringNote(7); },
    targets(m) { const ts = shmResTs(m); shmResTsAt(m, 0, shmResW(m, m.satP, shrB)); return ts; },
    ghost(m) { const t = m.ts[0]; return t.off ? null : { kind: "tap", x: t.x, y: t.y }; },
    cue: mkCueTap,
    assistTime() { return SHR.photo.assist; } },
  { key: "choose", icon: SHR_ICON.choose, gesture: "tap", pay: SHR.choose.pay,
    frame(m, g) { const ts = shmResRows[SHI.choose].targets(m), i = mkTap(m.k, g, ts); if (i < 0) return false; m.choice = i === 1 ? "boost" : "home"; return true; },
    assist(m, dt) { if (m.aLastF !== frameCount - 1) m.aT = 0; m.aLastF = frameCount; m.aT += dt; if (m.aT >= SHR.choose.assist) m.choice = SHR.choose.pick === "boost" ? "boost" : "home"; },
    done(m) { return !!m.choice; },
    end(m) { m.choice = m.stageChoice === "boost" || m.stageChoice === "home" ? m.stageChoice : SHR.choose.pick; m.choT = SHR.choose.pay; m.aside = m.choice === "boost" ? 1 : 0; if (m.choice === "boost") m.docked = false; },
    onDone(m) { m.choT = 0; m.sounds.ting++; ringNote(4); if (m.choice === "boost") m.docked = false; },
    payFrame(m, g, dt) { if (m.choice === "boost") m.aside = clamp(m.k.payT / SHR.choose.pay, 0, 1); },
    targets(m) { const ts = shmResTs(m); for (let i = 0; i < 2; i++) shmResTsAt(m, i, shmResW(m, shmResPicAt(m, i, shrA), shrB)); return ts; },
    ghost(m) { const t = m.ts[SHR.choose.pick === "boost" ? 1 : 0]; return t.off ? null : { kind: "tap", x: t.x, y: t.y }; },
    cue: mkCueTap,
    assistTime() { return SHR.choose.assist; } },
  { key: "carry", icon: shrIcon("carry"), gesture: "drag", get pay() { return sh.m && sh.m.choice === "boost" ? SHR.booster.pay : SHR.tow.pay; },
    enter(m) { m.towU = 0; m.towSnapT = -1; if (m.choice === "boost") { m.bP.copy(shrSat).add(shrE.fromArray(SHR.booster.home)); m.bPop = 0; m.bHeld = false; m.bIn = false; m.bSnap = null; } mkCarryBegin(m.k); },
    frame(m, g, dt) { return m.choice === "boost" ? shmResBoosterFrame(m, g, dt) : shmResTowFrame(m, g, dt); },
    assist(m, dt) {
      if (m.choice === "boost") {
        if (m.bIn || m.bSnap) return;
        if (m.aLastF !== frameCount - 1) { m.aFrom = m.bP.clone(); m.aT = 0; }
        m.aLastF = frameCount; m.aT += dt;
        m.bP.copy(m.aFrom).lerp(shmResBoostSockApp(m, shrA), smoothstep(0, 1, clamp(m.aT / SHR.booster.assist, 0, 1)));
        if (m.aT >= SHR.booster.assist) m.bSnap = { from: m.bP.clone(), t: 0 };
      } else { if (m.towSnapT >= 0) return; m.towU = Math.min(1, m.towU + dt / SHR.tow.assist); }
    },
    done(m) { return m.choice === "boost" ? m.bIn : m.towU >= 1 && m.towSnapT < 0; },
    end(m) { if (m.choice === "boost") { m.bIn = true; m.bSnap = null; m.bPop = SHR.booster.popT; m.pitchT = SHR.booster.pitchT; } else { m.towU = 1; m.towSnapT = -1; m.aside = 1; } },
    // (home: through the tow's payoff the astronaut steps out from behind the satellite to its side, where he sees it --
    // from behind its cone the satellite hid it as the way home began, RS15)
    payFrame(m, g, dt) { if (m.choice !== "boost") m.aside = clamp(m.k.payT / SHR.tow.pay, 0, 1); },
    onDone(m) {
      if (m.choice === "boost") { m.sounds.clunk++; thunk(); m.pitchT = 0; }
      else { m.sounds.beep++; satBeep(); }
    },
    targets(m) {
      const ts = shmResTs(m);
      if (m.choice === "boost") { if (!m.bIn && !m.bSnap) shmResTsAt(m, 0, shmResW(m, m.bP, shrB)); }
      else shmResTsAt(m, 0, shmResW(m, m.satP, shrB));
      return ts;
    },
    ghost(m) {
      if (m.ts[0].off) return null;
      if (m.choice !== "boost") return shmResPolyGhost(shmDockPolyPx(shmResTowPts(m)), (1 - m.towU) / SHR.tow.creep);
      shmPx(shmResW(m, m.bP, shrA), shrPx); shmPx(shmResBoostSeatW(m, shrC), shrPx2);
      return shrPx.off || shrPx2.off ? null : { kind: "drag", x: shrPx.x, y: shrPx.y, tx: shrPx2.x, ty: shrPx2.y };
    },
    cue(m) {
      if (m.choice !== "boost") return shmDockPolyCue(shmDockPolyPx(shmResTowPts(m)), m.towU < 1 && m.towSnapT < 0);
      if (m.bIn || m.bSnap) return null;
      shmPx(shmResW(m, m.bP, shrA), shrPx); shmPx(shmResBoostSeatW(m, shrC), shrPx2);
      return shrPx.off || shrPx2.off ? null : { kind: "to", handle: { x: shrPx.x, y: shrPx.y }, socket: { x: shrPx2.x, y: shrPx2.y }, ring: true, shape: shmResBoostShape(m) };
    },
    assistTime(m) { return (m || sh.m) && (m || sh.m).choice === "boost" ? SHR.booster.assist + SHR.booster.snapT : SHR.tow.assist; } },
  { key: "ret", icon: SHR_ICON.ret, gesture: "drag", pay: SHR.ret.pay,
    enter(m) { shmResRetBegin(m); },
    frame(m, g, dt) { const r = SHR.ret.ring, a = m.retU >= r - 1e-6 ? r : 0, b = m.retSnapT >= 0 ? m.retTo : shmResRetEnd(m); m.retTo = b; return shmResGlide(m, g, dt, "ret", a, b, shmDockPolyAxis(shmDockPolyPx(shmResRetPts(m))), SHR.ret, () => { if (b < 1) shmResHoop(m, -1); }); },
    assist(m, dt) { if (m.retSnapT >= 0) return; const e = shmResRetEnd(m); m.retU = Math.min(e, m.retU + dt / SHR.ret.assist); if (m.retU >= e && e < 1) shmResHoop(m, -1); },
    done(m) { return m.retU >= 1 && m.retSnapT < 0; },
    end(m) { if (!m.retA) shmResRetBegin(m); m.retU = 1; m.retSnapT = -1; m.atHome = true; m.hoopT[SHR.fly.rings.length] = SHR.fly.pay; },
    onDone(m) { m.atHome = true; m.sounds.chime++; chime(); },
    targets(m) { const ts = shmResTs(m); shmResTsAt(m, 0, shmShipW(shrA.copy(m.astP).add(shrE.set(0, SHRA.chest, 0)), shrB)); return ts; },
    ghost(m) { if (m.ts[0].off) return null; return shmResPolyGhost(shmDockPolyPx(shmResRetPts(m)), (shmResRetEnd(m) - m.retU) / SHR.ret.creep); },
    cue(m) { return shmDockPolyCue(shmDockPolyPx(shmResRetPts(m)), m.retU < 1 && m.retSnapT < 0); },
    assistTime() { return SHR.ret.assist; } },
  { key: "finish", icon: shrIcon("finish"), gesture: "drag", get pay() { return sh.m && sh.m.choice === "boost" ? SHR.fire.pay : SHR.stow.pay; },
    frame(m, g, dt) {
      if (m.choice === "boost") { if (!g.touch) return false; m.fire = Math.min(1, m.fire + SHR.fire.rate * dt); return true; }
      if (mkAlongStick(g, shmResStowAxis(m)) <= 0) return false;
      m.low = Math.min(1, m.low + SHR.stow.creep * dt); return true;
    },
    assist(m, dt) { if (m.choice === "boost") m.fire = Math.min(1, m.fire + dt / SHR.fire.assist); else m.low = Math.min(1, m.low + dt / SHR.stow.assist); },
    done(m) { return m.choice === "boost" ? m.fire >= 1 : m.low >= 1; },
    end(m) { if (m.choice === "boost") { m.fire = 1; } else { m.low = 1; m.latchT = SHR.stow.latchT; m.inBay = true; } },
    onDone(m) {
      if (m.choice === "boost") { m.climbT = 0; m.sounds.whoosh++; whoosh(); }
      else { m.latchT = 0; m.inBay = true; m.sounds.clunk++; thunk(); }
    },
    targets(m) { const ts = shmResTs(m); shmResTsAt(m, 0, shmResW(m, m.satP, shrB)); return ts; },
    ghost(m) { const t = m.ts[0]; if (t.off) return null; if (m.choice === "boost") return { kind: "hold", x: t.x, y: t.y }; return shmTelPullGhost(shmResStowAxis(m), 1 - m.low, SHR.stow.creep); },
    cue(m, ts) { const t = ts && ts[0]; if (!t || t.off) return null; if (m.choice === "boost") return mkCueHold(ts, m.fire); const ax = shmResStowAxis(m); return ax.off ? null : mkCueAlong(t, ax, ax.len * (1 - m.low), m.low < 1); },
    assistTime(m) { return (m || sh.m) && (m || sh.m).choice === "boost" ? SHR.fire.assist : SHR.stow.assist; } },
];
// the exact hands-off time of the whole act for an ending (the kit's sum: each row's ladder, help and payoff, the
// choice's own for the rows that are his ending's)
function shmResHandsOff(choice) {
  const L = MK.ladder.t4, b = choice === "boost";
  let T = 0;
  for (let i = 0; i < SHN; i++) {
    const k = SHR_STEPS[i];
    if (k === "carry") T += L + (b ? SHR.booster.assist + SHR.booster.snapT : SHR.tow.assist) + (b ? SHR.booster.pay : SHR.tow.pay);
    else if (k === "finish") T += L + (b ? SHR.fire.assist : SHR.stow.assist) + (b ? SHR.fire.pay : SHR.stow.pay);
    else T += L + shmResRows[i].assistTime() + shmResRows[i].pay;
  }
  return T;
}
// 18: the jaws let go; the way home from where the astronaut is, bowed up
function shmResRetFrom(m, out) {
  if (m.choice === "boost") return out.copy(shrSat).add(shrE.fromArray(SHR.choose.aside)).add(shrD.set(0, -SHRA.chest, 0));
  return shmResTowAt(1, out).add(shrE.fromArray(SHR.ret.aside)).add(shrD.set(0, -SHRA.chest, 0));
}
function shmResRetBegin(m) { m.docked = false; m.jawT = -1; m.retA = shmResRetFrom(m, new THREE.Vector3()); m.retC = m.retA.clone().add(shrHome).multiplyScalar(0.5).add(shrE.fromArray(SHR.ret.bow)); m.retU = 0; m.retSnapT = -1; m.aside = 0; }

// ---- the steps' own parts ---------------------------------------------------------------------------------------
// 9: the plugs: a finger on one carries it; let go near ITS socket it goes in (a pop); anywhere else it stays
function shmResPlugSnap(m, i) { if (m.plIn[i] || m.plSnap[i]) return; m.plSnap[i] = { from: m.plP[i].clone(), t: 0 }; if (m.plHeld === i) m.plHeld = -1; }
function shmResPlugsFrame(m, g, dt) {
  for (let i = 0; i < 3; i++) {
    const S = m.plSnap[i]; if (!S) continue;
    S.t += dt; mkSnapAt(S.from, shmResSatL(m, shmResPlugInL(i, shrA), shrA), S.t, SHR.plugs.snapT, m.plP[i]);
    if (S.t >= SHR.plugs.snapT) { shmResSatL(m, shmResPlugInL(i, shrA), m.plP[i]); m.plIn[i] = true; m.plSnap[i] = null; m.sounds.pop++; deepPop(); flags.shmResPlugs = (flags.shmResPlugs || 0) + 1; }
  }
  if (mkCarried(m.k, g)) return false;
  if (g.down) { m.plHeld = -1; const ts = shmResRows[SHI.plugs].targets(m), i = mkNearest(ts, g.land.x, g.land.y); if (i >= 0) m.plHeld = i; }
  const i = m.plHeld;
  if (i < 0) return false;
  if (g.up || !g.touch) {
    m.plHeld = -1;
    if (mkSeatTake(shmResW(m, m.plP[i], shmSeatTh), shmResPlugSeatW(m, i, shmSeatW), shmResPlugShape(m, i), SHR.plugs.snapK)) shmResPlugSnap(m, i);
    return false;
  }
  if (!g.dx && !g.dy) return true;
  shmResCarry(m, m.plP[i], g);
  return true;
}
// 17 (home): his drag tows it along the path; past snapU it glides there by itself
function shmResTowFrame(m, g, dt) {
  const T = SHR.tow;
  if (m.towSnapT >= 0) { m.towSnapT += dt; m.towU = m.towFrom + (1 - m.towFrom) * smoothstep(0, 1, clamp(m.towSnapT / T.snapT, 0, 1)); if (m.towSnapT >= T.snapT) { m.towU = 1; m.towSnapT = -1; } return false; }
  if (m.towU >= 1) return false;
  if (mkCarried(m.k, g)) return false;
  if (mkAlongStick(g, shmDockPolyAxis(shmDockPolyPx(shmResTowPts(m)))) <= 0) return false;
  m.towU = Math.min(1, m.towU + T.creep * dt);
  if (m.towU >= T.snapU) { m.towSnapT = 0; m.towFrom = m.towU; }
  return true;
}
// 6: the loose part carried to the net bag; let go near it, it goes in
function shmResDebrisFrame(m, g, dt) {
  const P = SHR.debris;
  if (m.deSnap) { m.deSnap.t += dt; mkSnapAt(m.deSnap.from, shmResBagAt(m, shrA), m.deSnap.t, P.snapT, m.deP); if (m.deSnap.t >= P.snapT) { m.deSnap = null; m.deIn = true; } return false; }
  if (m.deIn) return false;
  if (mkCarried(m.k, g)) return false;
  if (g.down) { const ts = shmResRows[SHI.debris].targets(m); m.deHeld = mkNearest(ts, g.land.x, g.land.y) === 0; }
  if (!m.deHeld) return false;
  if (g.up || !g.touch) {
    m.deHeld = false;
    if (mkSeatTake(shmResW(m, m.deP, shmSeatTh), shmResDebrisSeatW(m, shmSeatW), shmResDebrisShape(m), P.snapK)) m.deSnap = { from: m.deP.clone(), t: 0 };
    return false;
  }
  if (!g.dx && !g.dy) return true;
  shmResCarry(m, m.deP, g);
  return true;
}
// 13: the patch carried to the hole; let go near it, it goes on
function shmResPatchFrame(m, g, dt) {
  const P = SHR.patch;
  if (m.paSnap) { m.paSnap.t += dt; mkSnapAt(m.paSnap.from, shmResPatchApp(m, shrA), m.paSnap.t, P.snapT, m.paP); if (m.paSnap.t >= P.snapT) { m.paSnap = null; m.paIn = true; } return false; }
  if (m.paIn) return false;
  if (mkCarried(m.k, g)) return false;
  if (g.down) { const ts = shmResRows[SHI.patch].targets(m); m.paHeld = mkNearest(ts, g.land.x, g.land.y) === 0; }
  if (!m.paHeld) return false;
  if (g.up || !g.touch) {
    m.paHeld = false;
    if (mkSeatTake(shmResW(m, m.paP, shmSeatTh), shmResPatchSeatW(m, shmSeatW), shmResPatchShape(m), P.snapK)) m.paSnap = { from: m.paP.clone(), t: 0 };
    return false;
  }
  if (!g.dx && !g.dy) return true;
  shmResCarry(m, m.paP, g);
  return true;
}
// a hoop passed (fly's at u, or -1: the way home's): it brightens, a ring note
function shmResHoop(m, u) { const j = u < 0 ? SHR.fly.rings.length : SHR.fly.rings.indexOf(u); if (j < 0 || m.hoopT[j] >= 0) return; m.hoopT[j] = 0; m.sounds.ring++; ringNote(j); }
// 17 (boost): the booster carried to the cone; let go near it, it slides in
function shmResBoosterFrame(m, g, dt) {
  const B = SHR.booster;
  if (m.bSnap) { m.bSnap.t += dt; mkSnapAt(m.bSnap.from, shmResBoostSockApp(m, shrA), m.bSnap.t, B.snapT, m.bP); if (m.bSnap.t >= B.snapT) { m.bSnap = null; m.bIn = true; } return false; }
  if (m.bIn) return false;
  if (mkCarried(m.k, g)) return false;
  if (g.down) { const ts = shmResRows[SHI.carry].targets(m); m.bHeld = mkNearest(ts, g.land.x, g.land.y) === 0; }
  if (!m.bHeld) return false;
  if (g.up || !g.touch) {
    m.bHeld = false;
    if (mkSeatTake(shmResW(m, m.bP, shmSeatTh), shmResBoostSeatW(m, shmSeatW), shmResBoostShape(m), B.snapK)) m.bSnap = { from: m.bP.clone(), t: 0 };
    return false;
  }
  if (!g.dx && !g.dy) return true;
  shmResCarry(m, m.bP, g);
  return true;
}
// the boost's climb: over its payoff less the star's moment (the star shown as the payoff ends, in the act's picture)
const shrClimbD = new THREE.Vector3().fromArray(SHR.fire.dir).normalize();
function shmResClimbT() { return Math.max(0.1, SHR.fire.pay - SHR.fire.star); }

// ---- every frame ------------------------------------------------------------------------------------------------
function shmResFrame(m, dt) {
  m.t += dt;
  if (m.carried && !state.touching) m.carried = false;
  if (shmCamCut()) shm.camW = 1;
  if (m.step !== "home") {
    const was = m.k.i + "/" + m.k.phase;
    mkFrame(m, m.k, dt);
    m.step = m.k.fin ? "done" : SHR_STEPS[m.k.i];
    if (was !== m.k.i + "/" + m.k.phase) flags.shmStep = m.step;
    if (m.k.fin && !m.fin) {
      // the act over: the astronaut home in the bay; the satellite in the bay (home) or gone to its star (boost)
      m.fin = true; m.finT = 0; m.given = true; m.dragHeld = !!state.touching;
      m.frameP = sh.P.clone();
      flags.shmPayoffs = (flags.shmPayoffs || 0) + 1;
    }
  }
  if (m.fin) m.finT += dt;
  if (m.dragHeld && !state.touching) m.dragHeld = false;
  // what moves by itself: the jetpack's arms, the tumble, the jaws, the lid, the plugs' pop-out, the flare, the
  // pictures, the booster's pop and turn, the cradle's latch, the climb and its star, the way home
  const i = m.k.fin ? SHN : m.k.i, R = SHR;
  if (m.jetT >= 0 && m.jetT < R.jetpack.foldT) m.jetT = Math.min(R.jetpack.foldT, m.jetT + dt);
  if (m.step !== "home" && (i < SHI.spin || (i === SHI.spin && m.k.phase === "do"))) m.ang += SHRS.spin * (1 - smoothstep(0, 1, m.match)) * dt;
  if (m.jawT >= 0 && m.jawT < R.probe.jawT) m.jawT = Math.min(R.probe.jawT, m.jawT + dt);
  if (m.lidT >= 0 && m.lidT < R.lid.openT) m.lidT = Math.min(R.lid.openT, m.lidT + dt);
  if (m.plT >= 0 && m.plT < R.plugs.popT) m.plT = Math.min(R.plugs.popT, m.plT + dt);
  if (m.flareT >= 0) m.flareT += dt;
  if (m.choT >= 0 && m.choT < R.choose.pay) m.choT = Math.min(R.choose.pay, m.choT + dt);
  if (m.bPop >= 0 && m.bPop < R.booster.popT) m.bPop = Math.min(R.booster.popT, m.bPop + dt);
  if (m.pitchT >= 0 && m.pitchT < R.booster.pitchT) m.pitchT = Math.min(R.booster.pitchT, m.pitchT + dt);
  if (m.latchT >= 0 && m.latchT < R.stow.latchT) m.latchT = Math.min(R.stow.latchT, m.latchT + dt);
  if (m.climbT >= 0 && m.step !== "home") { m.climbT += dt; if (m.climbT >= shmResClimbT() && !m.chimed) { m.chimed = true; m.starT = 0; m.sounds.chime++; chime(); } }
  if (m.starT >= 0) m.starT += dt;
  for (let j = 0; j < m.hoopT.length; j++) if (m.hoopT[j] >= 0 && m.hoopT[j] < R.fly.pay) m.hoopT[j] = Math.min(R.fly.pay, m.hoopT[j] + dt);
  if (m.crankT >= 0 && m.crankT < R.crank.pay) m.crankT = Math.min(R.crank.pay, m.crankT + dt);
  if (m.dishT >= 0 && m.dishT < R.dish.pay) m.dishT = Math.min(R.dish.pay, m.dishT + dt);
  for (let j = 0; j < 3; j++) if (m.unT[j] >= 0 && m.unT[j] < R.unplug.reelT) m.unT[j] = Math.min(R.unplug.reelT, m.unT[j] + dt);
  if (m.photoT >= 0 && m.photoT < R.photo.flashT) m.photoT = Math.min(R.photo.flashT, m.photoT + dt);
  if (m.antT >= 0 && m.antT < R.antenna.pay) m.antT = Math.min(R.antenna.pay, m.antT + dt);
  // (the wobble: eased down a third for each thruster capped)
  const wk = 1 - m.thr.filter(Boolean).length / 3; m.wobK = wk > m.wobK ? wk : Math.max(wk, m.wobK - dt / (3 * R.thrusters.ease));
  shmResBody(m, dt);
  if (sh.w && (sh.phase === "reentry" || sh.phase === "glide" || sh.phase === "final" || sh.phase === "rollout" || sh.phase === "stopped")) m.gone = true;
  shmResCamFrame(m, dt);
  shmResDraw(m);
}
// where the satellite and the astronaut are, from the act's state
function shmResBody(m, dt) {
  const i = m.k.fin ? SHN : m.k.i, home = m.step === "home", boost = m.choice === "boost";
  // the satellite: tumbling where it is; towed; sunk into the cradle; climbing away
  if (!home) {
    if (m.inBay || (i >= SHI.finish && !boost)) m.satP.copy(shrOver).lerp(shrCrad, smoothstep(0, 1, m.low));
    else if (i >= SHI.carry && !boost) shmResTowAt(i === SHI.carry ? m.towU : 1, m.satP);
    else if (i >= SHI.finish && boost && m.climbT >= 0) { const u = clamp(m.climbT / shmResClimbT(), 0, 1); m.satP.copy(shrSat).addScaledVector(shrClimbD, SHR.fire.climb * u * u); }
    else m.satP.copy(shrSat);
  }
  m.wingK = 1 - (1 - SHR.stow.fold) * smoothstep(0, 1, m.low);
  // its turn: the booster turned down (boost), the wobble, the spin
  const wob = SHRS.wob * DEG * m.wobK * Math.sin(m.t * SHRS.wobRate), p = m.pitchT >= 0 ? smoothstep(0, 1, m.pitchT / SHR.booster.pitchT) : 0;
  // (home: towed, it turns square again -- its wings level -- to sit in the cradle)
  const sq = !boost && m.choice && i >= SHI.carry ? (i > SHI.carry || m.inBay ? 1 : smoothstep(0, 1, m.towU)) : 0, ang = m.ang + (Math.round(m.ang / (2 * Math.PI)) * 2 * Math.PI - m.ang) * sq;
  m.satQ.setFromAxisAngle(shrX, wob).multiply(shrQ2.setFromAxisAngle(shrZ, ang));
  // (boost: it turns its booster to point back along the way it will climb)
  if (p > 0) m.satQ.slerp(shrQ.setFromUnitVectors(shrZ, shrE.copy(shrClimbD).negate()).multiply(shrQ2.setFromAxisAngle(shrZ, ang)), p);
  // the plugs in their sockets ride with it
  for (let j = 0; j < 3; j++) if (m.plIn[j]) shmResSatL(m, shmResPlugInL(j, shrA), m.plP[j]);
  if (m.bIn) shmResBoostSockApp(m, m.bP);
  if (m.paIn) shmResSatL(m, shmResPatchInL(shrA), m.paP);
  // the astronaut (feet): home; flying out; behind the cone; backed off to the side (boost); flying home
  if (home) m.astP.copy(shrHome);
  else if (m.atHome || i > SHI.ret) m.astP.copy(shrHome);
  else if (i === SHI.ret) shmResRetAt(m, m.retU, m.astP);
  else if (i === SHI.jetpack) m.astP.copy(shrHome);
  else if (i <= SHI.approach) shmResFlyAt(m.flyU, m.astP);
  else {
    const D = i < SHI.probe ? SHR.fly.hold : i === SHI.probe ? SHR.fly.hold + (SHR.probe.dock - SHR.fly.hold) * m.prU : SHR.probe.dock;
    shmResBehind(m, D, m.astP);
    if (m.aside > 0) { (m.choice === "boost" ? shrB.copy(shrSat).add(shrE.fromArray(SHR.choose.aside)) : shmResTowAt(1, shrB).add(shrE.fromArray(SHR.ret.aside))).add(shrD.set(0, -SHRA.chest, 0)); m.astP.lerp(shrB, smoothstep(0, 1, m.aside)); }
  }
}
// the kit's displays for this frame (none in pieces, after the house or the end)
function shmResDraw(m) {
  if (m.step === "home" || m.fin || state.exploding || !shActive()) { mkHide(); return; }
  m.kitWait = shmKitWait(m, SHR.cam.settle);
  mkDraw(m, m.k, state.gameT || 0);
  mkSightShow(false);
}
// the harness's staging door: this flight's rescue put at step n (1-based), the ending `choice` for the last two -- never
// called by the game
function shmResStage(n, choice) {
  const m = sh.m;
  if (!m || m.key !== "rescue") return false;
  m.stageChoice = choice || null;
  if (!shmKitStage("rescue", n, SHR_STEPS)) return false;
  shmResBody(sh.m, 0);
  return true;
}
// THE HOUSE, at any step: the kit gone that frame; the astronaut put straight back home in the bay (never left outside);
// the satellite -- with what is on it -- left where it is in space (taken away once out of his picture); a loose plug or
// booster with it
function shmResSkip(m) {
  mkHide();
  m.frameP = sh.P.clone();
  m.astP.copy(shrHome); m.atHome = true; m.plHeld = -1; m.bHeld = false; m.flySnapT = -1; m.prSnapT = -1; m.towSnapT = -1; m.antSnapT = -1; m.retSnapT = -1; m.dishSnapT = -1; m.paHeld = false; m.deHeld = false; m.docked = false;
  m.step = "home"; m.skipT0 = m.t;
  m.dragHeld = false;
}
function shmResDragMine(m) { return (!m.skipped && !m.given) || m.dragHeld; }
function shmResCamW(m) { return !m.skipped && m.step !== "home" && !m.fin ? (state.touching ? shm.camW : 1) : 0; }
function shmResAft(m) { return !m.skipped && m.step !== "home" && !m.fin; }
function shmResHouseCalm(m) { return !m.given && m.step !== "home"; }
function shmResCamHeld(m) { return !m.skipped && m.step !== "home" && !m.fin && !!state.touching; }
// the doors: the act's own, open over `doorsT` from its start (or the clock's, if that is further)
function shmResDoors(m) { return Math.max(smoothstep(TUNE.shuttle.doorsAfter, TUNE.shuttle.doorsAfter + TUNE.shuttle.doorsT, sh.ot), smoothstep(0, SHR.doorsT, m.T)); }
// (Q-44 j, the dock's) the world below not drawn under the act's camera in orbit
function shmResWorld() { const m = sh.m; return !!(m && m.key === "rescue" && !state.exploding && sh.phase === "orbit" && m.step !== "home" && !m.fin && (shmAftView() || (!!state.viewChase && shm.camW > 0))); }

// ---- THE CAMERAS (the telescope's, A1): a step's framing measured ONCE as it begins, over everything it will move ----
// (the way home on the home ending framed from the tow's own side: a finger put down while the camera still swung round
// from the tow froze it where the astronaut's path ran off the screen, portrait chase -- RS6)
function shmResViewKey(m) { const s = SHR_STEPS[m.k.i]; return s === "carry" ? (m.choice === "boost" ? "booster" : "tow") : s === "finish" ? (m.choice === "boost" ? "fire" : "stow") : s === "ret" && m.choice !== "boost" ? "retHome" : s; }
function shmResCamPts(m, key) {
  shdCamN = 0;
  const ball = (c, r) => shmDockCamBall(m, c, r), ch = SHRA.chest, R = SHRS.wingLen + SHRS.mast + shrBW;
  const astro = (feet, r) => ball(shrC.copy(feet).add(shrE.set(0, ch, 0)), r || 1.2);
  if (key === "jetpack") astro(shrHome, 2.2);
  else if (key === "fly") { const R = SHR.fly.rings, e = R[R.length - 1]; for (let i = 0; i <= 6; i++) astro(shmResFlyAt(e * i / 6, shrD), 1.2); for (const r of R) astro(shmResFlyAt(r, shrD), SHR.fly.hoopR + 0.3); }
  else if (key === "approach") { const a = SHR.fly.rings[SHR.fly.rings.length - 1]; for (let i = 0; i <= 6; i++) astro(shmResFlyAt(a + (1 - a) * i / 6, shrD), 1.2); ball(shrSat, 1.6); }
  else if (key === "thrusters") { ball(shrSat, 1.7); for (let i = 0; i < 3; i++) ball(shmResSatL(m, shmResThrL(i, shrE), shrD), 0.5); }
  else if (key === "wipe") { for (const sx of [-1, 1]) for (const u of [0, 1]) ball(shmResSatL(m, shmResWingL(sx, u, shrE), shrD), 0.7); ball(shrSat, 1.4); }
  else if (key === "antenna") { ball(shrSat, 1.5); for (const u of [0, 0.5, 1]) ball(shmResSatL(m, shmResAntTipL(u, shrE), shrD), 0.5); }
  else if (key === "crank") { ball(shmResSatL(m, shrCrankAt, shrD), SHR.crank.ringR); ball(shrSat, 1.3); }
  else if (key === "debris") { ball(shrD.copy(shrSat).add(shrE.fromArray(SHR.debris.home)), 0.6); astro(shrHold, 1.2); ball(shrSat, 1.3); }
  else if (key === "unplug" || key === "photo") { ball(shrSat, R - 0.4); astro(shrD.copy(shrSat).add(shrE.set(0, -ch, SHR.probe.dock)), 1.0); }
  else if (key === "fuel") { ball(shrSat, 1.5); ball(shmResSatL(m, shrTank, shrD), 0.8); astro(shrD.copy(shrSat).add(shrE.set(0, -ch, SHR.probe.dock)), 1.0); }
  else if (key === "patch") { ball(shrD.copy(shrSat).add(shrE.fromArray(SHR.patch.home)), 0.6); ball(shmResSatL(m, shmResPatchInL(shrE), shrD), 0.6); ball(shrSat, 1.4); }
  else if (key === "rivets") { ball(shmResSatL(m, shmResPatchInL(shrE), shrD), 0.8); ball(shrSat, 1.3); }
  else if (key === "dish") { ball(shrSat, 1.4); for (const u of [0, 0.5, 1]) ball(shmResSatL(m, shmResDishRimL(u, shrE), shrD), 0.5); }
  else if (key === "ret" || key === "retHome") { for (let i = 0; i <= 6; i++) astro(shmResRetAt(m, i / 6, shrD), 1.2); astro(shmResRetAt(m, SHR.ret.ring, shrD), SHR.fly.hoopR + 0.3); }
  else if (key === "spin") { ball(shrSat, SHR.spin.ringR); astro(shrHold, 1.1); }
  else if (key === "probe") { ball(shrSat, 1.7); astro(shrHold, 1.0); astro(shrD.copy(shrSat).add(shrE.set(0, -ch, SHR.probe.dock)), 1.0); }
  else if (key === "panel") { ball(shmResStopL(shrE.set(0, shrBH, 0), shrD), 1.3); ball(shrSat, 1.5); astro(shrD.copy(shrSat).add(shrE.set(0, -ch, SHR.probe.dock)), 1.0); }
  else if (key === "plugs") { for (let i = 0; i < 3; i++) { ball(shmResPlugHome(i, shrD), 0.6); ball(shmResStopL(shrE.fromArray(SHR.plugs.sockets[i]), shrD), 0.5); } ball(shrSat, 1.4); astro(shrD.copy(shrSat).add(shrE.set(0, -ch, SHR.probe.dock)), 1.0); }
  else if (key === "wake") { ball(shrSat, R - 0.4); astro(shrD.copy(shrSat).add(shrE.set(0, -ch, SHR.probe.dock)), 1.0); }
  else if (key === "choose") { const h = SHR.choose.size / 2 + SHR.choose.frame; for (let i = 0; i < 2; i++) ball(shmResPicAt(m, i, shrD), h * 1.15); ball(shrSat, 2.2); }
  else if (key === "tow") { for (let i = 0; i <= 6; i++) ball(shmResTowAt(i / 6, shrD), 2.2); }
  else if (key === "stow") { ball(shrOver, 2.2); ball(shrCrad, 2.2); }
  else if (key === "booster") { ball(shrD.copy(shrSat).add(shrE.fromArray(SHR.booster.home)), 1.1); ball(shmResSatL(m, shrBoostInL, shrD), 1.1); ball(shrSat, 2.0); }
  else if (key === "fire") { ball(shrSat, 2.4); ball(shrD.copy(shrSat).addScaledVector(shrClimbD, 3), 1.5); }
  return shdCamPts.slice(0, shdCamN);
}
const shrRectN = { x0: 0, x1: 0, y0: 0, y1: 0 };
function shmResRect() {
  const r = shmRectPx(true), W = innerWidth, H = innerHeight, o = { x0: r.x0, x1: r.x1, y0: r.y0, y1: r.y1 }, i = mkHitR();
  o.x0 += i; o.x1 -= i; o.y0 += i; o.y1 -= i;
  if (o.x1 - o.x0 < 40) { const c = (o.x0 + o.x1) / 2; o.x0 = c - 20; o.x1 = c + 20; }
  if (o.y1 - o.y0 < 40) { const c = (o.y0 + o.y1) / 2; o.y0 = c - 20; o.y1 = c + 20; }
  shrRectN.x0 = o.x0 / W * 2 - 1; shrRectN.x1 = o.x1 / W * 2 - 1; shrRectN.y0 = 1 - o.y1 / H * 2; shrRectN.y1 = 1 - o.y0 / H * 2;
  return shrRectN;
}
const shrFwd = new THREE.Vector3(), shrUp = new THREE.Vector3(), shrPos = new THREE.Vector3(), shrLook = new THREE.Vector3(), shrCamL0 = new THREE.Vector3();
function shmResCamFrame(m, dt) {
  const chase = !!state.viewChase;
  if (m.step === "home" || m.fin) { m.cSnap = true; return; }
  const rp = shmRectPx(true), key = shmResViewKey(m), ckey = key + "/" + (chase ? 1 : 0) + "/" + innerWidth + "x" + innerHeight + "/" + Math.round(rp.x0) + "," + Math.round(rp.y0) + "," + Math.round(rp.x1) + "," + Math.round(rp.y1);
  if (ckey !== m.camKey) {
    m.camKey = ckey;
    if (shmCamCut()) m.cSnap = true;
    const V = SHR.cam.views[key][chase ? 0 : 1], q = m.camQ;
    shrUp.set(0, 1, 0).applyQuaternion(q);
    const e = V[0] * DEG, az = V[1] * DEG;
    shrFwd.set(-Math.sin(az) * Math.cos(e), -Math.sin(e), -Math.cos(az) * Math.cos(e)).applyQuaternion(q);
    shmDockFit(shrFwd, shrUp, shmResCamPts(m, key), shmResRect(), shrPos, shrLook, SHR.cam.passes, SHR.cam.fill, SHR.cam.near * shScale());
    const o = m.frameP || sh.P;
    m.tP.copy(shrPos).sub(o); m.tL.copy(shrLook).sub(o);
    // (v244, the reach) corrected until every target with its touch radius, its track and where it goes sit in the safe rect
    mkReachFit(m, m.k, o, m.tP, m.tL, shrUp);
    if (!m.cP) { m.cP = m.tP.clone(); m.cL = m.tL.clone(); m.cSnap = false; }
  }
  if (m.cSnap) { m.cP.copy(m.tP); m.cL.copy(m.tL); m.cSnap = false; }
  else if (!state.touching) { const k = 1 - Math.exp(-dt / (SHM.cam.ease * (m.camOff > SHR.cam.settle ? 1 : MK.reach.tail))); m.cP.lerp(m.tP, k); m.cL.lerp(m.tL, k); }   // (v244: its last half metre quicker)
  m.camOff = Math.max(m.cP.distanceTo(m.tP), m.cL.distanceTo(m.tL)) / shScale();
  shmReachRefit(m, SHR.cam.settle);
}
function shmResChase(m, nose, out, what) { if (!m.cP) return out.set(0, 0, 0); return out.copy(what === "off" ? m.cP : m.cL); }
function shmResSeat(m, dt) {
  if (!m.cP) shmResCamFrame(m, dt);
  camera.position.copy(sh.P).add(m.cP);
  camera.up.set(0, 1, 0).applyQuaternion(m.camQ);
  camera.lookAt(shrCamL0.copy(sh.P).add(m.cL));
}

// ---- built once, on the act's own stream ---------------------------------------------------------------------------
// the two pictures (no text): HOME -- his orbiter from above, its bay open with the satellite in it, a green ring; BOOST
// -- the satellite on a flame climbing a dotted way to a star
function shmResPictures() {
  const W = 256, H = 256, mk2 = () => { const c = document.createElement("canvas"); c.width = W; c.height = H; return c; };
  const a = mk2(), b = mk2(), x = a.getContext("2d"), y = b.getContext("2d");
  if (!x || !y) return null;
  for (const q of [x, y]) { const g = q.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#14204a"); g.addColorStop(1, "#060a18"); q.fillStyle = g; q.fillRect(0, 0, W, H); q.fillStyle = "rgba(255,250,235,0.8)"; for (const [sx, sy] of [[30, 40], [210, 30], [60, 200], [220, 210], [140, 20], [20, 130]]) q.fillRect(sx, sy, 3, 3); }
  // HOME: the orbiter from above, nose up
  x.lineJoin = "round"; x.lineWidth = 5; x.strokeStyle = "#23282f";
  x.fillStyle = "#f2f4f7"; x.beginPath(); x.moveTo(128, 22); x.quadraticCurveTo(152, 40, 152, 90); x.lineTo(152, 150); x.lineTo(222, 214); x.lineTo(222, 232); x.lineTo(34, 232); x.lineTo(34, 214); x.lineTo(104, 150); x.lineTo(104, 90); x.quadraticCurveTo(104, 40, 128, 22); x.closePath(); x.fill(); x.stroke();
  x.fillStyle = "#23282f"; x.fillRect(110, 80, 36, 112);
  x.fillStyle = "#d4a72c"; x.fillRect(116, 116, 24, 24); x.fillStyle = "#2b4fb0"; x.fillRect(112, 124, 4, 8); x.fillRect(140, 124, 4, 8);
  x.strokeStyle = "#36c46a"; x.lineWidth = 6; x.beginPath(); x.ellipse(128, 128, 30, 30, 0, 0, Math.PI * 2); x.stroke();
  // BOOST: the satellite on a flame, a dotted way up to a star
  y.strokeStyle = "#5ff1ff"; y.lineWidth = 6; y.setLineDash([4, 14]); y.lineCap = "round"; y.beginPath(); y.moveTo(118, 110); y.quadraticCurveTo(140, 60, 196, 44); y.stroke(); y.setLineDash([]);
  y.fillStyle = "#fff4d0"; y.beginPath(); const sx = 204, sy = 40; for (let k = 0; k < 8; k++) { const r = k % 2 ? 9 : 26, an = k * Math.PI / 4 - Math.PI / 2; y.lineTo(sx + r * Math.cos(an), sy + r * Math.sin(an)); } y.closePath(); y.fill();
  y.fillStyle = "#2b4fb0"; y.strokeStyle = "#5ff1ff"; y.lineWidth = 3; y.fillRect(26, 128, 58, 26); y.strokeRect(26, 128, 58, 26); y.fillRect(152, 128, 58, 26); y.strokeRect(152, 128, 58, 26);
  y.fillStyle = "#d4a72c"; y.strokeStyle = "#7a5a08"; y.lineWidth = 4; y.fillRect(90, 112, 56, 58); y.strokeRect(90, 112, 56, 58);
  y.fillStyle = "#f2f4f7"; y.fillRect(104, 170, 28, 22); y.fillStyle = "#e0483e"; y.fillRect(104, 176, 28, 7);
  const fl = y.createLinearGradient(0, 192, 0, 250); fl.addColorStop(0, "#ffe27a"); fl.addColorStop(1, "rgba(255,122,26,0.2)");
  y.fillStyle = fl; y.beginPath(); y.moveTo(102, 192); y.lineTo(118, 250); y.lineTo(134, 192); y.closePath(); y.fill();
  return { home: new THREE.CanvasTexture(a), boost: new THREE.CanvasTexture(b) };
}
// the astronaut (the telescope's figure, its own mesh): boots, legs, the body with its stripe, the backpack, the arms, the
// helmet and its gold visor (facing +z), standing on its feet at 0
function shmResAstroGeo() {
  const A = SHRA, KA = A.colors, h = A.h, ap = [], place = shdPlace;
  for (const sx of [-1, 1]) {
    ap.push([place(new THREE.BoxGeometry(0.22, 0.14, 0.32), sx * 0.13, 0.07, 0.04), KA.boot]);
    ap.push([place(new THREE.CylinderGeometry(0.12, 0.13, h * 0.42, 8), sx * 0.13, 0.14 + h * 0.21, 0), KA.suit]);
    ap.push([place(new THREE.CylinderGeometry(0.1, 0.11, h * 0.36, 8), sx * 0.36, h * 0.6, 0.04, 0, 0, sx * 0.35), KA.suit]);
    ap.push([place(new THREE.SphereGeometry(0.12, 8, 6), sx * 0.44, h * 0.43, 0.06), KA.suit]);
  }
  ap.push([place(new THREE.BoxGeometry(0.56, h * 0.36, 0.38), 0, h * 0.62, 0), KA.suit]);
  ap.push([place(new THREE.BoxGeometry(0.58, 0.08, 0.4), 0, h * 0.56, 0), KA.stripe]);
  ap.push([place(new THREE.BoxGeometry(0.5, h * 0.34, 0.24), 0, h * 0.64, -0.3), KA.pack]);
  ap.push([place(new THREE.SphereGeometry(0.25, 14, 10), 0, h * 0.88, 0), KA.suit]);
  ap.push([place(new THREE.SphereGeometry(0.2, 12, 8, -Math.PI / 2.6, Math.PI / 1.3, Math.PI / 3.2, Math.PI / 2.6), 0, h * 0.88, 0.07), KA.visor]);
  return shmDockMerge(ap);
}
function shmResEnsure() {
  return shmResSeeded(() => {
    const B = {}, place = shdPlace, S = SHRS, K = S.colors, bw = shrBW, bh = shrBH, bd = shrBD;
    // THE SATELLITE (a group): its body (one merged mesh: the box, a dark band, the cone, the masts, the dish, the
    // socket plate and its three shapes), its wings, its lid, its lamps and its beacon
    B.sat = new THREE.Group(); B.sat.name = "shmResSatellite";
    const C = S.cone, P = SHR.plugs, sr = P.sockR, sp = [];
    sp.push([new THREE.BoxGeometry(2 * bw, 2 * bh, 2 * bd), K.body]);
    sp.push([new THREE.BoxGeometry(2 * bw + 0.04, 0.16, 2 * bd + 0.04), K.band]);
    sp.push([place(new THREE.CylinderGeometry(C.r, C.throat, C.len, 16, 1, true), 0, 0, bd + C.len / 2, -Math.PI / 2), K.cone]);
    sp.push([place(new THREE.CircleGeometry(C.throat + 0.02, 12), 0, 0, bd + 0.02), K.coneIn]);
    for (const sx of [-1, 1]) sp.push([place(new THREE.CylinderGeometry(0.07, 0.07, S.mast, 6), sx * (bw + S.mast / 2), 0, 0, 0, 0, Math.PI / 2), K.mast]);
    // (v242) the hole in its top (the patch's), dark in a grey rim
    { const H = SHR.patch.hole, hr = SHR.patch.size * 0.36; sp.push([place(new THREE.CircleGeometry(hr + 0.05, 14), H[0], bh + 0.012, H[1], -Math.PI / 2), SHR.patch.colors.rim]); sp.push([place(new THREE.CircleGeometry(hr, 7), H[0], bh + 0.02, H[1], -Math.PI / 2), SHR.patch.colors.hole]); }
    sp.push([place(new THREE.BoxGeometry(SHR.lid.w * 0.95, 0.03, SHR.lid.d * 0.95), 0, bh + 0.01, 0), K.plate]);
    // (v252, the parent: "the shape doesn't match the thing") each socket IS its plug's outline seen from above, as it
    // goes in: same shape, same size (v242-v251: `sockR` shapes smaller than the plugs, a bar for an upright drum)
    const sockGeo = [0, 1, 2].map(i => mkSeatFlat(shmResPlugGeo(i), 1));
    B.satSock = [];
    for (let i = 0; i < 3; i++) { const p = shmResSockL(i, new THREE.Vector3()); B.satSock.push(sp.length); sp.push([sockGeo[i].translate(p.x, bh + 0.035, p.z), P.colors[i]]); }
    B.bodyMat = new THREE.MeshPhongMaterial({ vertexColors: true, flatShading: true, shininess: 70, specular: 0x6a5a30, emissive: S.glow });
    B.satBody = new THREE.Mesh(shmDockMerge(sp), B.bodyMat); B.satBody.name = "shmResSatBody"; B.sat.add(B.satBody);
    // the wings: each from its mast's end outward (scaled along x to draw them in), blue with cyan cell lines
    const WL = S.wingLen, WW = S.wingW;
    B.wingMats = [0, 1].map(() => new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x0a1020 }));
    const wg = shmDockMerge([[place(new THREE.BoxGeometry(1, 0.05, WW), 0.5, 0, 0), K.wing], ...[1, 2, 3].map(j => [place(new THREE.BoxGeometry(0.03, 0.07, WW), j / 4, 0, 0), K.cell])]);
    // (v242) each wing's space dust: a slab over it from the wiped front out to its tip
    const WP = SHR.wipe, dg = place(new THREE.BoxGeometry(1, 0.09, WW * 1.04), 0.5, 0, 0);
    B.dust = [];
    B.wings = [-1, 1].map((sx, k) => {
      const g = new THREE.Group(); g.position.set(sx * (bw + S.mast), 0, 0); g.scale.set(sx * WL, 1, 1); g.add(new THREE.Mesh(wg, B.wingMats[k]));
      const d = new THREE.Mesh(dg, new THREE.MeshLambertMaterial({ color: WP.dust, transparent: true, opacity: WP.dustOp, emissive: 0x1a160e })); d.name = "shmResDust" + k; g.add(d); B.dust.push(d);
      B.sat.add(g); return g;
    });
    // (v242) the three thrusters on its cone's face (a nozzle; its cap, green; its puff), the lid's four latches, the
    // bent antenna (a rod and its tip, turning about its foot)
    const TH = SHR.thrusters, KT = TH.colors;
    B.thr = TH.at.map((a, k) => {
      const g = new THREE.Group(); g.position.fromArray(a); g.name = "shmResThruster" + k;
      g.add(new THREE.Mesh(place(new THREE.CylinderGeometry(0.1, 0.14, 0.2, 10), 0, 0, 0.1, Math.PI / 2), new THREE.MeshLambertMaterial({ color: KT.nozzle })));
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), new THREE.MeshLambertMaterial({ color: KT.cap, emissive: 0x0c3a1a })); cap.position.z = 0.22; cap.visible = false; g.add(cap);
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), new THREE.MeshBasicMaterial({ color: KT.puff, transparent: true, opacity: 0.6, depthWrite: false, fog: false })); puff.position.z = 0.2 + TH.puff * 0.5; g.add(puff);
      B.sat.add(g); return { g, cap, puff };
    });
    const LA = SHR.lid, KL = LA.colors;
    B.latches = LA.latches.map((L, k) => { const o = new THREE.Mesh(new THREE.BoxGeometry(LA.latch * 1.6, LA.latch, LA.latch * 1.6), new THREE.MeshLambertMaterial({ color: KL.off, emissive: 0x2a0a08 })); o.name = "shmResLatch" + k; B.sat.add(o); o.position.copy(shmResLatchL(k, new THREE.Vector3())); return o; });
    const AN = SHR.antenna, KA = AN.colors;
    // the dish (its own group, turning about its foot), its lamp; the tank (its gauge filling) on its top; the rivets
    const DI = SHR.dish, FU = SHR.fuel, RV = SHR.rivets;
    B.dish = new THREE.Group(); B.dish.name = "shmResDish"; B.dish.position.copy(shrDishAt);
    B.dish.add(new THREE.Mesh(place(new THREE.CylinderGeometry(0.5, 0.15, 0.25, 14), 0, 0, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color: DI.colors.dish, emissive: 0x2a2e34 })));
    B.dishLampMat = new THREE.MeshBasicMaterial({ color: DI.colors.lamp, fog: false });
    B.dish.add(new THREE.Mesh(place(new THREE.SphereGeometry(0.1, 8, 6), 0, 0, -0.16), B.dishLampMat)); B.sat.add(B.dish);
    B.tank = new THREE.Group(); B.tank.name = "shmResTank"; B.tank.position.copy(shrTank);
    B.tank.add(new THREE.Mesh(place(new THREE.CylinderGeometry(FU.r, FU.r, FU.len, 14), 0, 0, 0, 0, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color: FU.colors.tank, emissive: 0x2a2e34 })));
    B.tank.add(new THREE.Mesh(place(new THREE.BoxGeometry(FU.len * 0.9, 0.05, 0.14), 0, FU.r + 0.02, 0), new THREE.MeshBasicMaterial({ color: FU.colors.empty, fog: false })));
    B.gauge = new THREE.Mesh(place(new THREE.BoxGeometry(1, 0.07, 0.15), 0.5, 0, 0), new THREE.MeshBasicMaterial({ color: FU.colors.full, fog: false }));
    B.gauge.position.set(-FU.len * 0.45, FU.r + 0.03, 0); B.gauge.scale.x = 1e-3; B.tank.add(B.gauge); B.sat.add(B.tank);
    B.rivets = [0, 1, 2, 3].map(k => { const o = new THREE.Mesh(new THREE.CylinderGeometry(RV.r, RV.r, 0.05, 10), new THREE.MeshLambertMaterial({ color: RV.colors.mark, emissive: 0x3a2c06 })); o.name = "shmResRivet" + k; o.position.copy(shmResRivetL(k, new THREE.Vector3())); o.visible = false; B.sat.add(o); return o; });
    // the crank on its top (its arm turning about its foot) and the battery's lamp beside it
    const CR = SHR.crank, KC = CR.colors;
    const crk = new THREE.Group(); crk.position.copy(shrCrankAt); crk.name = "shmResCrank"; B.sat.add(crk);
    crk.add(new THREE.Mesh(place(new THREE.CylinderGeometry(0.09, 0.12, 0.14, 10), 0, 0.07, 0), new THREE.MeshLambertMaterial({ color: KC.base })));
    B.crankLampMat = new THREE.MeshBasicMaterial({ color: KC.lamp, fog: false });
    crk.add(new THREE.Mesh(place(new THREE.SphereGeometry(0.08, 8, 6), -0.3, 0.06, 0.18), B.crankLampMat));
    B.crankArm = new THREE.Group(); B.crankArm.position.y = 0.14; crk.add(B.crankArm);
    B.crankArm.add(new THREE.Mesh(shmDockMerge([[place(new THREE.BoxGeometry(CR.arm, 0.05, 0.08), CR.arm / 2, 0, 0), KC.arm], [place(new THREE.CylinderGeometry(0.06, 0.06, 0.16, 8), CR.arm, 0.08, 0), KC.arm]]), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x3a2c06 })));
    B.ant = new THREE.Group(); B.ant.name = "shmResAntenna"; B.ant.position.copy(shrAntBase);
    B.ant.add(new THREE.Mesh(place(new THREE.CylinderGeometry(0.05, 0.05, AN.len, 6), AN.len / 2, 0, 0, 0, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color: KA.rod, emissive: 0x2a2e34 })));
    B.antTipMat = new THREE.MeshBasicMaterial({ color: KA.tip, fog: false });
    B.ant.add(new THREE.Mesh(place(new THREE.SphereGeometry(0.13, 10, 8), AN.len, 0, 0), B.antTipMat));
    B.ant.add(new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshLambertMaterial({ color: KA.rod }))); B.sat.add(B.ant);
    // the lid (hinged on its -x edge)
    B.lid = new THREE.Group(); B.lid.name = "shmResLid"; B.lid.position.set(-SHR.lid.w / 2, bh + 0.04, 0);
    B.lid.add(new THREE.Mesh(place(new THREE.BoxGeometry(SHR.lid.w, 0.06, SHR.lid.d), SHR.lid.w / 2, 0, 0), new THREE.MeshLambertMaterial({ color: K.lid, emissive: 0x2a2e34 }))); B.sat.add(B.lid);
    // the lamps: `lamps` round the body's four upright edges, dark until it wakes (recoloured by id)
    const lp = [], n = S.lamps;
    for (let j = 0; j < n; j++) { const c = j % 4, sx = c === 0 || c === 3 ? -1 : 1, sz = c < 2 ? -1 : 1, yy = j < 4 ? bh * 0.55 : -bh * 0.55; lp.push([place(new THREE.SphereGeometry(0.09, 8, 6), sx * (bw + 0.02), yy, sz * (bd + 0.02)), K.lampOff]); }
    B.lampGeo = shmDockMerge(lp); B.lampN = n; B.lampKey = -1;
    B.lamps = new THREE.Mesh(B.lampGeo, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })); B.sat.add(B.lamps);
    B.beaconMat = new THREE.MeshBasicMaterial({ color: K.beacon, fog: false });
    B.beacon = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), B.beaconMat); B.beacon.position.set(bw * 0.7, bh + 0.12, -bd * 0.7); B.sat.add(B.beacon);
    B.sat.visible = false; scene.add(B.sat);
    // (its materials, to fade it see-through while it is between him and the astronaut on the way home)
    B.satMats = []; B.sat.traverse(x => { if (x.isMesh && x.material && !B.satMats.some(e => e[0] === x.material)) B.satMats.push([x.material, x.material.transparent, x.material.opacity, x.material.depthWrite]); });
    // THE ASTRONAUT and its tether (the telescope's figure)
    B.astro = new THREE.Mesh(shmResAstroGeo(), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: SHRA.glow }));
    B.astro.name = "shmResAstronaut"; B.astro.visible = false; scene.add(B.astro);
    B.tether = new THREE.Mesh(place(new THREE.CylinderGeometry(SHRA.tether, SHRA.tether, 1, 6, 1, true), 0, 0.5, 0), new THREE.MeshBasicMaterial({ color: SHRA.colors.tether, fog: false }));
    B.tether.name = "shmResTether"; B.tether.visible = false; scene.add(B.tether);
    // THE JETPACK (its chair behind them, facing +z with them; its arms a child that folds down; two lamps) and the probe
    // (its own mesh, at the chest, `len` out ahead, the jaws' cross at its tip)
    const J = SHR.jet, KJ = J.colors;
    B.jet = new THREE.Mesh(shmDockMerge([[place(new THREE.BoxGeometry(J.w, J.h, J.d), 0, J.y, -0.45 - J.d / 2), KJ.pack], [place(new THREE.BoxGeometry(J.w * 1.1, 0.1, J.d * 1.1), 0, J.y + J.h / 2, -0.45 - J.d / 2), KJ.rail]]), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x2a2e34 }));
    B.jet.name = "shmResJetpack"; B.jet.visible = false; scene.add(B.jet);
    // (v242) its two buckles (yellow, green once clicked) and the hoop half way out (a glowing ring across the way)
    B.buckles = [0, 1].map(k => { const o = new THREE.Mesh(new THREE.BoxGeometry(SHR.jetpack.buckle * 1.5, SHR.jetpack.buckle, SHR.jetpack.buckle), new THREE.MeshLambertMaterial({ color: SHR.jetpack.colors.off, emissive: 0x3a2c06 })); o.name = "shmResBuckle" + k; o.visible = false; scene.add(o); return o; });
    const hg = new THREE.TorusGeometry(SHR.fly.hoopR, 0.06, 8, 32);
    B.hoops = SHR.fly.rings.concat([0]).map((_, k) => { const o = new THREE.Mesh(hg, new THREE.MeshBasicMaterial({ color: SHR.fly.hoop, fog: false, transparent: true })); o.name = "shmResHoop" + k; o.visible = false; scene.add(o); return o; });
    // the loose part (grey, a yellow stripe) and the jetpack's net bag (cyan lines)
    const DE = SHR.debris, dz = DE.size;
    B.debris = new THREE.Mesh(shmDockMerge([[new THREE.BoxGeometry(dz, dz * 0.6, dz * 0.4), DE.colors.part], [place(new THREE.BoxGeometry(dz * 1.02, dz * 0.18, dz * 0.42), 0, 0, 0), DE.colors.stripe]]), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x2a2e34 }));
    B.debris.name = "shmResDebris"; B.debris.visible = false; scene.add(B.debris);
    B.bag = new THREE.Mesh(new THREE.BoxGeometry(dz * 1.5, dz * 1.3, dz * 1.5), new THREE.MeshBasicMaterial({ color: DE.colors.bag, wireframe: true, fog: false })); B.bag.name = "shmResBag"; B.bag.visible = false; scene.add(B.bag);
    // the fuel's hose (a unit cylinder stretched each frame) and the patch (a plate)
    B.hose = new THREE.Mesh(place(new THREE.CylinderGeometry(SHR.fuel.hose, SHR.fuel.hose, 1, 6, 1, true), 0, 0.5, 0), new THREE.MeshBasicMaterial({ color: SHR.fuel.colors.hose, fog: false })); B.hose.name = "shmResHose"; B.hose.visible = false; scene.add(B.hose);
    B.patch = new THREE.Mesh(new THREE.BoxGeometry(SHR.patch.size, 0.05, SHR.patch.size), new THREE.MeshLambertMaterial({ color: SHR.patch.colors.plate, emissive: SHR.patch.glow })); B.patch.name = "shmResPatch"; B.patch.visible = false; scene.add(B.patch);
    B.jetArms = new THREE.Group(); B.jetArms.position.set(0, J.y + 0.35, -0.45);
    B.jetArms.add(new THREE.Mesh(shmDockMerge([-1, 1].map(sx => [place(new THREE.BoxGeometry(0.08, 0.08, 0.75), sx * (J.w / 2 + 0.05), 0, 0.37), KJ.rail])), new THREE.MeshLambertMaterial({ vertexColors: true }))); B.jet.add(B.jetArms);
    B.jetLampMat = new THREE.MeshBasicMaterial({ color: J.lampOff, fog: false });
    B.jet.add(new THREE.Mesh(shmDockMerge([-1, 1].map(sx => [place(new THREE.SphereGeometry(0.08, 8, 6), sx * J.w * 0.3, J.y + J.h / 2 - 0.12, -0.45 - J.d - 0.02), 0xffffff])), B.jetLampMat));
    B.probe = new THREE.Mesh(shmDockMerge([[place(new THREE.CylinderGeometry(J.probe.r, J.probe.r, J.probe.len, 8), 0, SHRA.chest, 0.25 + J.probe.len / 2, Math.PI / 2), KJ.probe],
      [place(new THREE.BoxGeometry(J.probe.jaw, 0.05, 0.05), 0, SHRA.chest, 0.25 + J.probe.len), KJ.probe], [place(new THREE.BoxGeometry(0.05, J.probe.jaw, 0.05), 0, SHRA.chest, 0.25 + J.probe.len), KJ.probe]]), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x3a2c06 }));
    B.probe.name = "shmResProbe"; B.probe.visible = false; scene.add(B.probe);
    // THE PLUGS (a red ball, a blue cube, a yellow drum) and their cables (unit cylinders stretched each frame)
    B.plugs = [0, 1, 2].map(i => { const o = new THREE.Mesh(shmResPlugGeo(i), new THREE.MeshLambertMaterial({ color: P.colors[i], emissive: new THREE.Color(P.colors[i]).multiplyScalar(P.glow[i]) })); o.name = "shmResPlug" + i; o.visible = false; scene.add(o); return o; });
    const cg = place(new THREE.CylinderGeometry(P.cable, P.cable, 1, 5, 1, true), 0, 0.5, 0);
    B.cables = [0, 1, 2].map(i => { const o = new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ color: P.colors[i], fog: false })); o.name = "shmResCable" + i; o.visible = false; scene.add(o); return o; });
    // THE BOOSTER (along z, its nozzle at +z) and its flame (a cone, from the nozzle out along +z, scaled each frame)
    const BO = SHR.booster, KB = BO.colors;
    B.booster = new THREE.Mesh(shmDockMerge([[place(new THREE.CylinderGeometry(BO.r, BO.r, BO.len, 16), 0, 0, 0, Math.PI / 2), KB.body], [place(new THREE.CylinderGeometry(BO.r + 0.02, BO.r + 0.02, 0.18, 16), 0, 0, -0.1, Math.PI / 2), KB.band],
      [place(new THREE.CylinderGeometry(BO.r * 0.55, BO.r * 0.85, 0.35, 14, 1, true), 0, 0, BO.len / 2 + 0.17, Math.PI / 2), KB.nozzle]]), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x2a2e34 }));
    B.booster.name = "shmResBooster"; B.booster.visible = false; scene.add(B.booster);
    B.flameMat = new THREE.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    B.flame = new THREE.Mesh(place(new THREE.ConeGeometry(0.5, 1, 14, 1, true), 0, -0.5, 0, Math.PI), B.flameMat); B.flame.name = "shmResFlame"; B.flame.visible = false; scene.add(B.flame);
    // THE TWO PICTURES (home, boost), each in a cyan frame, facing him
    const pics = shmResPictures(), CH = SHR.choose;
    B.picMats = [];
    B.pics = ["home", "boost"].map((k, i) => {
      const g = new THREE.Group(); g.name = "shmResPicture" + (i ? "Boost" : "Home");
      const fm = new THREE.MeshBasicMaterial({ color: TUNE.palette.cyan, fog: false, transparent: true }), pm = new THREE.MeshBasicMaterial({ map: pics ? pics[k] : null, color: pics ? 0xffffff : 0x14204a, fog: false, transparent: true });
      const fr = new THREE.Mesh(new THREE.PlaneGeometry(CH.size + 2 * CH.frame, CH.size + 2 * CH.frame), fm), pc = new THREE.Mesh(new THREE.PlaneGeometry(CH.size, CH.size), pm);
      pc.position.z = 0.02; g.add(fr); g.add(pc); B.picMats.push([fm, pm]); g.visible = false; scene.add(g); return g;
    });
    // the star where it went (boost)
    B.star = glowSprite(0xfff4d0, 1, 0); B.star.name = "shmResStar"; B.star.visible = false; B.star.renderOrder = 4; scene.add(B.star);
    // the bay's things (one mesh, riding with him): the post, the cradle on its pedestal (its rim recoloured by id)
    const BY = SHR.bay, KY = BY.colors, cr = BY.cradle, top = BY.cradleTop, bp = [];
    bp.push(["post", place(new THREE.CylinderGeometry(0.12, 0.16, BY.postH, 8), BY.post[0], BY.post[1] + BY.postH / 2, BY.post[2]), KY.post]);
    bp.push(["postTop", place(new THREE.SphereGeometry(0.2, 8, 6), shrPostTop.x, shrPostTop.y, shrPostTop.z), KY.post]);
    bp.push(["ped", place(new THREE.CylinderGeometry(0.5, 0.7, top - cr[1] - 0.1, 12), cr[0], (cr[1] + top - 0.1) / 2, cr[2]), KY.cradle]);
    bp.push(["rim", place(new THREE.TorusGeometry(BY.cradleR, 0.1, 6, 24), cr[0], top - 0.05, cr[2], Math.PI / 2), KY.rim]);
    for (let j = 0; j < 4; j++) { const a = j * Math.PI / 2 + Math.PI / 4; bp.push(["clamp" + j, place(new THREE.BoxGeometry(0.3, 0.4, 0.3), cr[0] + Math.cos(a) * (BY.cradleR - 0.1), top + 0.15, cr[2] + Math.sin(a) * (BY.cradleR - 0.1)), KY.rim]); }
    const bg = shmDockMerge(bp.map(p => [p[1], p[2]])), bmap = {}; bp.forEach((p, k) => { bmap[p[0]] = bg.userData.ranges[k]; });
    B.bayGeo = bg; B.bayMap = bmap; B.rimKey = -1;
    B.bay = new THREE.Mesh(bg, new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x1c2026 })); B.bay.name = "shmResBay"; B.bay.visible = false; scene.add(B.bay);
    B.col = { flash: new THREE.Color(SHR.photo.flash), rivMark: new THREE.Color(SHR.rivets.colors.mark), rivOn: new THREE.Color(SHR.rivets.colors.on), buckOff: new THREE.Color(SHR.jetpack.colors.off), buckOn: new THREE.Color(SHR.jetpack.colors.on), latOff: new THREE.Color(SHR.lid.colors.off), latOn: new THREE.Color(SHR.lid.colors.on), tmp: new THREE.Color(), rim: new THREE.Color(KY.rim), rimOn: new THREE.Color(KY.rimOn), lampOff: new THREE.Color(K.lampOff), lampOn: new THREE.Color(K.lampOn), glow: new THREE.Color(S.glow), wake: new THREE.Color(S.wake), cell: new THREE.Color(K.cell), jetOff: new THREE.Color(J.lampOff), jetOn: new THREE.Color(J.lampOn) };
    // what of it the leave matrix asks after (name, thing)
    B.things = [["satellite", B.sat], ["astronaut", B.astro], ["tether", B.tether], ["jetpack", B.jet], ["probe", B.probe], ["plug0", B.plugs[0]], ["plug1", B.plugs[1]], ["plug2", B.plugs[2]],
                ["cable0", B.cables[0]], ["cable1", B.cables[1]], ["cable2", B.cables[2]], ["booster", B.booster], ["flame", B.flame], ["picture home", B.pics[0]], ["picture boost", B.pics[1]], ["star", B.star], ["bay things", B.bay],
                ["buckle0", B.buckles[0]], ["buckle1", B.buckles[1]], ...B.hoops.map((o, k) => ["hoop" + k, o]), ["hose", B.hose], ["patch", B.patch], ["debris", B.debris], ["bag", B.bag]];
    return B;
  });
}
// every frame, in pieces too: the satellite, the astronaut, the jetpack and its probe, the tether, the plugs and their
// cables, the booster and its flame, the pictures, the star, the bay's things
const shrYawQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI), shrTa = new THREE.Vector3(), shrTb = new THREE.Vector3(), shrFq = new THREE.Quaternion();
function shmResLine(o, a, b, s) { const L = a.distanceTo(b); o.position.copy(a); o.quaternion.setFromUnitVectors(shmUp, shrTa.copy(b).sub(a).normalize()); o.scale.set(s, Math.max(1e-3, L), s); }
function shmResSatSee(B, op) {
  for (const [mat, tr, o0, dw] of B.satMats) {
    if (op < 1) { if (!mat.transparent || mat.depthWrite) { mat.transparent = true; mat.depthWrite = false; mat.needsUpdate = true; } mat.opacity = o0 * op; }
    else if (mat.transparent !== tr || mat.depthWrite !== dw) { mat.transparent = tr; mat.depthWrite = dw; mat.opacity = o0; mat.needsUpdate = true; }
    else mat.opacity = o0;
  }
}
function shmResPose(m, g, seat) {
  const B = shm.built && shm.built.rescue;
  if (!B) return;
  const pieces = !!state.exploding, s = shScale(), t = state.gameT || 0;
  if (pieces && m) mkHide();
  const live = !!m && !pieces && !m.gone, i = m && m.k ? (m.k.fin ? SHN : m.k.i) : -1, inPay = !!m && !!m.k && m.k.phase === "pay", home = !!m && m.step === "home", boost = !!m && m.choice === "boost";
  const bay = live && !seat && sh.doors > SHM.doorHide;
  // (the house or the end: what is left in space is taken away once out of his picture)
  if (live && !m.away && !m.inBay && (m.skipped || m.fin) && (m.skipped ? m.t - (m.skipT0 || 0) : m.finT) > SHR.vanish.after) {
    camera.updateMatrixWorld();
    const q = shmResW(m, m.satP, shrTa).project(camera), N = SHR.vanish.ndc;
    if (q.z >= 1 || Math.abs(q.x) > N || Math.abs(q.y) > N) m.away = true;
  }
  const climbed = boost && m.climbT >= shmResClimbT();
  // THE SATELLITE: out there (or in his bay, with the bay's things, once stowed)
  const sat = live && !m.away && !climbed && (m.inBay ? bay : true);
  B.sat.visible = sat;
  if (sat) {
    B.sat.scale.setScalar(s); shmResW(m, m.satP, B.sat.position); shmResFrameQ(m, B.sat.quaternion).multiply(m.satQ);
    // (home: as the astronaut steps out from behind it and starts home, it fades see-through -- the station's panel's way,
    // v240 -- and comes back solid as he clears it)
    const R = SHR.ret, f = boost ? 0 : i === SHI.carry && inPay ? clamp(m.k.payT / SHR.tow.pay, 0, 1) : i === SHI.ret ? 1 - smoothstep(R.ring * R.seeTill, R.ring, m.retU) : 0;
    shmResSatSee(B, f > 0 ? 1 - (1 - R.see) * f : 1);
    for (const w of B.wings) w.scale.x = Math.sign(w.scale.x) * SHRS.wingLen * m.wingK;
    B.lid.rotation.z = m.lidT >= 0 ? SHR.lid.open * DEG * smoothstep(0, 1, m.lidT / SHR.lid.openT) : 0;
    // the lamps lit one by one as he holds (and all of them once it is awake); the body and wings glowing with them
    const nLit = m.wake >= 1 ? B.lampN : Math.floor(m.wake * B.lampN + 1e-6);
    if (nLit !== B.lampKey) { B.lampKey = nLit; const r = B.lampGeo.userData.ranges; for (let j = 0; j < B.lampN; j++) shmDockSetCol(B.lampGeo, r[j], j < nLit ? B.col.lampOn : B.col.lampOff); }
    const fl = m.flareT >= 0 ? Math.max(0, 1 - m.flareT / SHR.wake.flareT) : 0;
    B.bodyMat.emissive.copy(B.col.glow).lerp(B.col.wake, clamp(m.wake, 0, 1));
    if (m.photoT >= 0 && m.photoT < SHR.photo.flashT) B.bodyMat.emissive.lerp(B.col.flash, 0.8 * (1 - m.photoT / SHR.photo.flashT));
    for (let k = 0; k < 2; k++) {
      // (each wing: its dust from the wiped front to its tip; wiped, its cells shine)
      const w = clamp(m.wipe[k], 0, 1), d = B.dust[k]; d.visible = w < 0.999; d.position.x = w; d.scale.x = Math.max(1e-3, 1 - w);
      B.wingMats[k].emissive.setHex(0x0a1020).lerp(B.col.cell, Math.min(1, (m.wake >= 1 ? 0.35 : 0.2 * m.wake) + (w >= 1 ? 0.25 : 0) + 0.5 * fl));
    }
    // the thrusters: puffing till capped; the latches red till tapped (popped up a little); the antenna bent till pulled
    for (let k = 0; k < 3; k++) { const T = B.thr[k], on = !!m.thr[k]; T.cap.visible = on; T.puff.visible = !on && !m.fin; if (!on) { const p = 0.5 + 0.5 * Math.sin(t * SHR.thrusters.rate + k * 2.1); T.puff.scale.setScalar(SHR.thrusters.puff * (0.5 + 0.6 * p)); T.puff.material.opacity = 0.35 + 0.4 * p; } }
    for (let k = 0; k < 4; k++) { const o = B.latches[k], on = !!m.latch[k]; o.material.color.copy(on ? B.col.latOn : B.col.latOff); o.position.y = shrBH + 0.06 + (on ? SHR.lid.latch * 0.6 : 0); o.visible = !(m.lidT > 0); }
    B.ant.rotation.y = (1 - m.antU) * SHR.antenna.bent * DEG;
    B.crankArm.rotation.y = -m.crank * SHR.crank.turns * 2 * Math.PI; B.crankLampMat.color.setHex(m.crankT >= 0 ? SHR.crank.colors.lit : SHR.crank.colors.lamp);
    B.dish.rotation.y = (1 - m.dishU) * SHR.dish.bent * DEG; B.dishLampMat.color.setHex(m.dishT >= 0 ? SHR.dish.colors.lit : SHR.dish.colors.lamp);
    B.gauge.scale.x = Math.max(1e-3, SHR.fuel.len * 0.9 * clamp(m.fuel, 0, 1));
    for (let k = 0; k < 4; k++) { const o = B.rivets[k]; o.visible = m.paIn && i >= SHI.rivets; o.material.color.copy(m.riv[k] ? B.col.rivOn : B.col.rivMark); o.scale.y = m.riv[k] ? 2 : 1; }
    B.antTipMat.color.setHex(m.antT >= 0 ? SHR.antenna.colors.lit : SHR.antenna.colors.tip);
    B.beacon.visible = m.wake >= 1 && Math.sin(t * SHRS.beaconRate) > 0;
  }
  // THE ASTRONAUT, the jetpack and the probe, and the tether (with him in the bay or out on the tether; never in pieces;
  // never without the tether)
  B.astro.visible = B.tether.visible = B.jet.visible = B.probe.visible = B.buckles[0].visible = B.buckles[1].visible = bay;
  // the hoops on the way out (while he flies there and on), and on the way home (while he flies it): bright as they pass
  for (let j = 0; j < B.hoops.length; j++) {
    const o = B.hoops[j], out = j < SHR.fly.rings.length, hp = bay && !home && !!m.k && !m.k.fin && (out ? i >= SHI.fly && i <= SHI.approach : i === SHI.ret && !!m.retA);
    o.visible = hp;
    if (!hp) continue;
    const u = out ? SHR.fly.rings[j] : SHR.ret.ring, at = (v, out_) => out ? shmResFlyAt(v, out_) : shmResRetAt(m, v, out_);
    at(u, shrTa).add(shrD.set(0, SHRA.chest, 0)); shmShipW(shrTa, o.position);
    at(u + 0.02, shrTb).sub(at(u - 0.02, shrA)).normalize();
    o.quaternion.copy(sh.Q).multiply(shrFq.setFromUnitVectors(shrZ, shrTb));
    const f = m.hoopT[j] >= 0 ? 1 - m.hoopT[j] / SHR.fly.pay : 0; o.scale.setScalar(s * (1 + 0.3 * f)); o.material.opacity = 0.75 + 0.25 * f;
  }
  if (bay) {
    B.astro.scale.setScalar(s); shmShipW(m.astP, B.astro.position); B.astro.quaternion.copy(sh.Q).multiply(shrYawQ);
    B.jet.scale.setScalar(s); B.jet.position.copy(B.astro.position); B.jet.quaternion.copy(B.astro.quaternion);
    B.probe.scale.setScalar(s); B.probe.position.copy(B.astro.position); B.probe.quaternion.copy(B.astro.quaternion);
    const fold = m.jetT >= 0 ? smoothstep(0, 1, m.jetT / SHR.jetpack.foldT) : 0;
    B.jetArms.rotation.x = -(1 - fold) * 1.2;
    B.jetLampMat.color.copy(B.col.jetOff).lerp(B.col.jetOn, fold * (m.buck[0] && m.buck[1] ? 1 : 0.3));
    for (let k = 0; k < 2; k++) { const o = B.buckles[k]; o.scale.setScalar(s); shmResBuckleAt(m, k, o.position); o.quaternion.copy(B.astro.quaternion); o.material.color.copy(m.buck[k] ? B.col.buckOn : B.col.buckOff); }
    shmResLine(B.tether, shmShipW(shrPostTop, shrTb), shmShipW(shrTa.copy(m.astP).add(shrD.set(0, SHRA.waist, 0)), shrA), s);
  }
  // the plugs: out from the plugs' step on (popping out of the jetpack), carried, in their sockets; the cables from the
  // jetpack to each, through the wake (the jetpack's power wakes it), let go at the choice
  for (let j = 0; j < 3; j++) {
    const o = B.plugs[j], on = live && !m.away && !climbed && i >= SHI.plugs && (m.plIn[j] ? (m.inBay ? bay : true) : !home && i <= SHI.photo);
    o.visible = on;
    if (on) {
      o.scale.setScalar(s * (i === SHI.plugs && m.plT >= 0 && !m.plIn[j] ? Math.max(0.05, smoothstep(0, 1, m.plT / SHR.plugs.popT)) : 1)); shmResW(m, m.plP[j], o.position); shmResFrameQ(m, o.quaternion).multiply(m.plIn[j] ? m.satQ : shrFq.identity());
      o.material.color.setHex(SHR.plugs.colors[j]).multiplyScalar(m.plHeld >= 0 && m.plHeld !== j ? SHR.plugs.dim : 1);
    }
    // (each cable from the plugs' step to its unplugging; then reeling back into the jetpack)
    const reel = m && m.unT[j] >= 0 ? smoothstep(0, 1, m.unT[j] / SHR.unplug.reelT) : 0;
    const c = B.cables[j], con = on && bay && !home && i >= SHI.plugs && i <= SHI.photo && reel < 0.999;
    c.visible = con;
    if (con) { shmShipW(shrTa.copy(m.astP).add(shrD.set(0, SHR.jet.y + 0.3, 0.45)), shrTb); shmResW(m, m.plP[j], shrA).lerp(shrTb, reel); shmResLine(c, shrTb, shrA, s); }
  }
  // the net bag (with the jetpack) and the loose part: floating by, carried, in the bag
  B.bag.visible = bay;
  if (bay) { B.bag.scale.setScalar(s); shmShipW(shmResBagAt(m, shrTa), B.bag.position); B.bag.quaternion.copy(sh.Q); }
  const de = live && (m.deIn ? bay : !home && !m.away && i === SHI.debris);
  B.debris.visible = de;
  if (de) { B.debris.scale.setScalar(s); if (m.deIn) { shmShipW(shmResBagAt(m, shrTa), B.debris.position); B.debris.quaternion.copy(sh.Q); } else { shmResW(m, m.deP, B.debris.position); shmResFrameQ(m, B.debris.quaternion).multiply(shrFq.setFromAxisAngle(shrZ, 0.4 + 0.3 * Math.sin(t * 1.3))); } }
  // the fuel's hose (its step), from the jetpack to the tank's end; the patch (carried, then on the hole)
  const ho = bay && !home && live && !m.away && i === SHI.fuel;
  B.hose.visible = ho;
  if (ho) shmResLine(B.hose, shmShipW(shrTa.copy(m.astP).add(shrD.set(0, SHR.jet.y + 0.3, 0.45)), shrTb), shmResW(m, shmResSatL(m, shrTa.copy(shrTank).add(shrD.set(SHR.fuel.len / 2, 0, 0)), shrTa), shrA), s);
  const pa = live && !m.away && !climbed && (m.paIn ? (m.inBay ? bay : true) : !home && i === SHI.patch);
  B.patch.visible = pa;
  if (pa) { B.patch.scale.setScalar(s); shmResW(m, m.paP, B.patch.position); shmResFrameQ(m, B.patch.quaternion).multiply(m.satQ); }
  // the booster (boost): popped out beside it, carried, in the cone; its flame growing as he holds, roaring as it climbs
  const bo = live && !m.away && !climbed && boost && i >= SHI.carry && !home || (live && boost && m.bIn && !m.away && !climbed);
  B.booster.visible = !!bo;
  if (bo) {
    B.booster.scale.setScalar(s * (m.bPop >= 0 && m.bPop < SHR.booster.popT ? Math.max(0.05, smoothstep(0, 1, m.bPop / SHR.booster.popT)) : 1)); shmResW(m, m.bP, B.booster.position); shmResFrameQ(m, B.booster.quaternion).multiply(m.satQ);
  }
  const F = SHR.fire, fz = bo && m.bIn && (m.fire > 0 || m.climbT >= 0);
  B.flame.visible = fz;
  if (fz) {
    const len = m.climbT >= 0 ? F.flame[1] * (1 + 0.12 * Math.sin(t * 40)) : F.flame[0] + (F.flame[1] - F.flame[0]) * 0.5 * m.fire;
    shmResW(m, shmResSatL(m, shrTa.copy(shrBoostInL).add(shrD.set(0, 0, SHR.booster.len / 2 + 0.3)), shrTa), B.flame.position);
    shmResFrameQ(m, B.flame.quaternion).multiply(m.satQ).multiply(shrFq.setFromAxisAngle(shrX, Math.PI / 2));
    B.flame.scale.set(s * (0.6 + 0.4 * m.fire), s * len, s * (0.6 + 0.4 * m.fire));
  }
  // the pictures (the choice): facing him, the chosen one popping and fading, the other fading
  for (let j = 0; j < 2; j++) {
    const o = B.pics[j], on = live && !home && i === SHI.choose;
    let op = 1, sc = 1;
    if (on && inPay) { const u = clamp(m.choT / SHR.choose.pay, 0, 1), mine = (j === 1) === (m.choice === "boost"); op = mine ? 1 - smoothstep(0.5, 1, u) : 1 - smoothstep(0, 0.4, u); sc = mine ? 1 + SHR.choose.popK * smoothstep(0, SHR.choose.popT / SHR.choose.pay, u) : 1; }
    o.visible = on && op > 0.01;
    if (o.visible) { o.scale.setScalar(s * sc); shmResW(m, shmResPicAt(m, j, shrTa), o.position); o.quaternion.copy(camera.quaternion); for (const mt of B.picMats[j]) mt.opacity = op; }
  }
  // the star where it went
  const st = live && boost && m.starT >= 0 && m.starT < F.star;
  B.star.visible = st;
  if (st) { const u = m.starT / F.star, w = shmResW(m, shrTa.copy(shrSat).addScaledVector(shrClimbD, F.climb), shrTb); B.star.position.copy(w); B.star.scale.setScalar(shmPxSize(w, 90 * (0.5 + u))); B.star.material.opacity = 1 - u; }
  // the bay's things: the cradle's rim green once it latches
  B.bay.visible = bay;
  if (bay) {
    B.bay.scale.setScalar(s); shmShipW(shrTa.set(0, 0, 0), B.bay.position); B.bay.quaternion.copy(sh.Q);
    const on = m.latchT >= 0 ? clamp(m.latchT / SHR.stow.latchT, 0, 1) : 0, key = Math.round(on * 20);
    if (key !== B.rimKey) { B.rimKey = key; const c = B.col.tmp.copy(B.col.rim).lerp(B.col.rimOn, on); for (const id of ["rim", "clamp0", "clamp1", "clamp2", "clamp3"]) shmDockSetCol(B.bayGeo, B.bayMap[id], c); }
  }
}
function shmResReset() {
  const B = shm.built && shm.built.rescue;
  mkHide();
  if (!B) return;
  for (const [, o] of B.things) o.visible = false;
  B.rimKey = -1; B.lampKey = -1;
}
shmRegister("rescue", {
  start: shmResStart, frame: shmResFrame, skip: shmResSkip, reset: shmResReset, pose: shmResPose, cam: shmResCamW,
  aft: shmResAft, dragMine: shmResDragMine, ensure: shmResEnsure, chase: shmResChase, seat: shmResSeat,
  houseCalm: shmResHouseCalm, camHeld: shmResCamHeld, doors: shmResDoors,
  // (v247) its card: the jetpack astronaut (flames out of the pack) flying in, arms out, to catch the satellite tumbling
  // in its two big spinning arrows -- no bay, only space
  card: '<svg viewBox="0 0 220 160"><circle cx="20" cy="18" r="2.5" fill="#fff4d0"/><circle cx="110" cy="150" r="2.5" fill="#fff4d0"/><circle cx="204" cy="150" r="2.5" fill="#fff4d0"/><path d="M100 13 L102.1 17.9 L107 20 L102.1 22.1 L100 27 L97.9 22.1 L93 20 L97.9 17.9 Z" fill="#fff4d0"/><path d="M154 18 A48 48 0 0 1 200 92" fill="none" stroke="#5ff1ff" stroke-width="6" stroke-linecap="round"/><path d="M190 86 L201 96 L208 82" fill="none" stroke="#5ff1ff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M152 130 A48 48 0 0 1 110 64" fill="none" stroke="#5ff1ff" stroke-width="6" stroke-linecap="round"/><path d="M119 68 L108 58 L102 72" fill="none" stroke="#5ff1ff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><g transform="rotate(-35 156 74)"><rect x="104" y="66" width="30" height="16" fill="#2b4fb0" stroke="#5ff1ff" stroke-width="2.5"/><rect x="178" y="66" width="30" height="16" fill="#2b4fb0" stroke="#5ff1ff" stroke-width="2.5"/><rect x="134" y="54" width="44" height="40" rx="5" fill="#d4a72c" stroke="#7a5a08" stroke-width="3"/><path d="M146 94 L156 108 L166 94 Z" fill="#9aa2ad" stroke="#23282f" stroke-width="2.5" stroke-linejoin="round"/></g><g transform="translate(56 92) rotate(18) scale(1.5)"><rect x="-20" y="-10" width="13" height="28" rx="4" fill="#cfd6df" stroke="#23282f" stroke-width="3"/><path d="M-18 18 L-13 34 L-8 18 Z" fill="#ffa040" stroke="#ff7a1a" stroke-width="2" stroke-linejoin="round"/><rect x="-9" y="17" width="8" height="15" rx="3" fill="#f2f4f7" stroke="#23282f" stroke-width="3"/><rect x="2" y="17" width="8" height="15" rx="3" fill="#f2f4f7" stroke="#23282f" stroke-width="3"/><rect x="-11" y="-6" width="23" height="27" rx="8" fill="#f2f4f7" stroke="#23282f" stroke-width="3"/><path d="M6 0 L26 -10 M6 4 L28 2" fill="none" stroke="#23282f" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 0 L26 -10 M6 4 L28 2" fill="none" stroke="#f2f4f7" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="1" cy="-17" r="13" fill="#f2f4f7" stroke="#23282f" stroke-width="3"/><rect x="0" y="-24" width="13" height="12" rx="5" fill="#d4a72c" stroke="#23282f" stroke-width="2"/></g><path d="M8 120 L22 118 M10 132 L24 128" stroke="#ffa040" stroke-width="4" stroke-linecap="round"/></svg>',
});

// ===========================================================================================================
// THE JETPACK RIDE (v243): the fifth ACT -- "a free jetpack ride round the shuttle" (QUEUE, his request after the rescue),
// at the parent's length of 2026-12-12: about two minutes competent, made of MORE TO DO, never of slower steps or waits.
// A playful tour on the mission kit, nineteen brisk steps, no held pull over about 5 s, no passive wait over 4 s. The
// astronaut (living) flies on a long slack tether from the bay's post the whole way: never solid, in no solid list, never
// inside his orbiter, and home in the bay at the end. Nothing here moves his ship or turns it, and the camera never moves
// under his finger (each step framed once as it begins, eased only while no finger is down). Every target he taps has its
// own ring round its WHOLE picture (TUNE ride.<step>.r: the kit's per-target radius, v243), never over it.
//   1 clip      a tap on the tether's hook on its post in the bay: it clicks shut, yellow to green
//   2 go        a tap on the astronaut: the jetpack's lamps light and they rise out of the bay
//   3 hoops     three pulls ALONG the dotted path, hoop of light to hoop of light, forward over the bay to the cabin
//   4 wave      a tap on the little camera pod floating by the cabin: the astronaut waves, its lamp blinks green
//   5 window    a pull along the cabin's window: the space dust wiped off, it shines
//   6 pilot     a tap on the clean window: the pilot pops up at the glass and waves back
//   7 tools     three drags TO, one tool at a time: a wrench, a hammer and a torch into the open toolbox in the bay
//   8 loop      THE CIRCLE (v242's control, no new one): his finger round the astronaut the way the arrows go -- they
//               loop the loop, head over heels once round
//   9 sparkles  a pull along the long dotted path out over the wing: five sparkles pop as they pass
//  10 lights    three taps on the three dim lights along the wing: each blinks on green
//  11 tail      a pull along the path up to the tail's fin
//  12 bell      three taps on the gold bell hung on the fin: ding, ding, ding
//  13 slalom    a pull along the zigzag off the fin, past three glowing buoys, out to look at the Earth
//  14 earth     three taps on three dim cities down on the Earth: each lights up gold
//  15 stars     a pull along the dotted line through five stars: a little rocket drawn in the stars, glowing
//  16 comet     a tap on the comet over them: it zooms away, its tail stretching
//  17 swoop     two pulls along the last swoop, through a hoop and home over the bay
//  18 land      a hold on the astronaut: they settle on their spot in the bay (its ring green), the jetpack goes quiet
//  19 sunrise   a tap on the glint at the Earth's edge -- THE HERO: the sun rises over the Earth, a gold band spreading
//               along its edge, a chord
// ===========================================================================================================
const SHJ = SHM.ride, SHJA = SHT.astro;
let shmJetSeed = 243243;
function shmJetRnd() { shmJetSeed = (shmJetSeed * 1664525 + 1013904223) >>> 0; return shmJetSeed / 4294967296; }
function shmJetSeeded(fn) { const R = Math.random; Math.random = shmJetRnd; try { return fn(); } finally { Math.random = R; } }
const SHJ_STEPS = ["clip", "go", "hoops", "wave", "window", "pilot", "tools", "loop", "sparkles", "lights", "tail", "bell", "slalom", "earth", "stars", "comet", "swoop", "land", "sunrise"];
// each step's index (0-based), by its key
const SHJI = {}; SHJ_STEPS.forEach((k, i) => { SHJI[k] = i; });
const SHJN = SHJ_STEPS.length;
const shjA = new THREE.Vector3(), shjB = new THREE.Vector3(), shjC = new THREE.Vector3(), shjD = new THREE.Vector3(), shjE = new THREE.Vector3(), shjF = new THREE.Vector3();
const shjQ = new THREE.Quaternion(), shjQ2 = new THREE.Quaternion();
const shjX = new THREE.Vector3(1, 0, 0), shjY = new THREE.Vector3(0, 1, 0), shjZ = new THREE.Vector3(0, 0, 1);
// the places (raw, his orbiter's frame): home (feet), the rise's top, the tether's hook, the window's, the tools', the
// Earth's look-out
const shjHome = new THREE.Vector3().fromArray(SHJ.astro.home);
const shjHover = shjHome.clone().add(new THREE.Vector3(0, SHJ.go.rise, 0));
const shjHook = new THREE.Vector3().fromArray(SHJ.post.at).add(new THREE.Vector3(0, SHJ.post.h, 0));
const shjWinAt = new THREE.Vector3().fromArray(SHJ.window.astro), shjToolsAt = new THREE.Vector3().fromArray(SHJ.tools.astro), shjEarthAt = new THREE.Vector3().fromArray(SHJ.earth.astro);
const shjLandFrom = shjHome.clone().add(new THREE.Vector3(0, SHJ.land.lift, 0));
// THE PATHS: smooth curves through their points, by length (the hoops', the sparkles', the tail's and the swoop's carry
// the astronaut's feet; the stars' is the line drawn through them)
const SHJ_PATHS = ["hoops", "sparkles", "tail", "slalom", "stars", "swoop"];
const SHJ_CURVES = {}; for (const k of SHJ_PATHS) SHJ_CURVES[k] = new THREE.CatmullRomCurve3(SHJ[k].pts.map(p => new THREE.Vector3().fromArray(p)), false, "centripetal");
function shmJetCurveAt(key, u, out) { return SHJ_CURVES[key].getPointAt(clamp(u, 0, 1), out); }
const shjHoopsEnd = shmJetCurveAt("hoops", 1, new THREE.Vector3()), shjFin = shmJetCurveAt("tail", 1, new THREE.Vector3());
// each star's place along the line (the share of its length where the curve passes it)
let shjStarU = null;
function shmJetStarU() {
  if (shjStarU) return shjStarU;
  const C = SHJ_CURVES.stars, P = SHJ.stars.pts, q = new THREE.Vector3(), w = new THREE.Vector3();
  shjStarU = P.map((p, i) => { if (i === 0) return 0; if (i === P.length - 1) return 1; q.fromArray(p); let best = 0, bd = Infinity; for (let j = 0; j <= 400; j++) { const d = C.getPointAt(j / 400, w).distanceTo(q); if (d < bd) { bd = d; best = j / 400; } } return best; });
  return shjStarU;
}
// the pod (its middle, bobbing), the window's frame (its middle, its across-way, its up-way), the bell, the toolbox
function shmJetPodAt(m, out) { return out.fromArray(SHJ.wave.pod).add(shjE.set(0, SHJ.wave.bob * Math.sin((m ? m.t : 0) * 1.7), 0)); }
const shjWinMid = new THREE.Vector3().fromArray(SHJ.window.at);
const shjWinQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -SHJ.window.tilt * DEG);
function shmJetWinL(u, out) { return out.set((u - 0.5) * SHJ.window.w, 0, 0).applyQuaternion(shjWinQ).add(shjWinMid); }
const shjBell = new THREE.Vector3().fromArray(SHJ.bell.at), shjBox = new THREE.Vector3().fromArray(SHJ.tools.box);
const shjSparkEnd = shmJetCurveAt("sparkles", 1, new THREE.Vector3()), shjComet = new THREE.Vector3().fromArray(SHJ.comet.at), shjCometDir = new THREE.Vector3().fromArray(SHJ.comet.dir).normalize();
// the comet's head (raw): where it waits, and over the payoff where it zooms to
function shmJetCometAt(m, out) { const u = m && m.cometT >= 0 ? smoothstep(0, 1, clamp(m.cometT / SHJ.comet.pay, 0, 1)) : 0; return out.copy(shjComet).addScaledVector(shjCometDir, SHJ.comet.fly * u * u); }
// the pilot at the window's glass: its middle, `out` m out from the glass along its face
const shjWinN = new THREE.Vector3(0, 1, 0).applyQuaternion(shjWinQ), shjPilot = shjWinMid.clone().addScaledVector(shjWinN, SHJ.pilot.out + SHJ.pilot.head);
// a tool's resting place (raw), and where it is drawn: bobbing there until he first takes it (then where he left it)
function shmJetToolHome(m, i, out) { return out.fromArray(SHJ.tools.homes[i]); }
function shmJetToolDrawn(m, i, out) { out.copy(m.tlP[i]); if (!m.tlMoved[i] && !m.tlIn[i] && !m.tlSnap[i]) out.y += SHJ.tools.bob * Math.sin(m.t * 1.3 + i * 2.1); return out; }
function shmJetSlot(i, out) { return out.fromArray(SHJ.tools.slots[i]).add(shjBox); }
// (v252) tool i's outline where it goes: the tool lying in its slot in the box, turned and sized as drawn there
function shmJetToolSeatW(m, i, out) { return shmShipW(shmJetSlot(i, shmSeatT), out); }
function shmJetToolShape(m, i) { const B = shm.built && shm.built.jetride; return B ? mkSeatAt(B.tools[i].geometry, shmJetToolSeatW(m, i, shmSeatB), shmSeatQ.copy(sh.Q).multiply(shmJetToolLie(shmSeatQ2)), shScale()) : null; }
// (v252) a tool in the box stands up in it, its head out of the top, side by side with the others (it lay flat along the
// box: from the camera above, 11-16 px of it, its outline a sliver)
function shmJetToolLie(out) { return out.identity(); }
function shmJetToolNext(m) { for (let i = 0; i < 3; i++) if (!m.tlIn[i] && !m.tlSnap[i]) return i; return -1; }

// ---- the start --------------------------------------------------------------------------------------------------
function shmJetStart(m) {
  m.carried = !!state.touching;
  const P = {}; for (const k of SHJ_PATHS) P[k] = { u: 0, snapT: -1, from: 0, to: 0 };
  Object.assign(m, {
    step: "clip", t: 0, camQ: sh.Q.clone(), frameP: null,
    clip: false, clipT: -1, lit: false, P, hoopT: [-1, -1, -1, -1], waved: false, waveT: -1, wipe: 0, shineT: -1,
    tlP: [0, 1, 2].map(i => shmJetToolHome(null, i, new THREE.Vector3())), tlIn: [false, false, false], tlSnap: [null, null, null], tlHeld: -1, tlMoved: [false, false, false],
    loop: 0, loopT: -1, spinLast: null, spGot: [false, false, false, false, false], spT: [-1, -1, -1, -1, -1],
    rung: 0, swingT: -1, city: [false, false, false], cityT: [-1, -1, -1], cityW: null, starLit: [false, false, false, false, false], starT: -1,
    land: 0, landT: -1, sun: false, sunT: -1, sunBase: null, glintW: null,
    pilot: false, pilotT: -1, lit2: [false, false, false], lit2T: [-1, -1, -1], gateT: [-1, -1, -1], comet: false, cometT: -1,
    astP: shjHome.clone(), loopA: 0, atHome: false,
    fin: false, finT: 0, given: false, dragHeld: false, gone: false, away: false,
    sounds: { click: 0, whoosh: 0, ring: 0, wave: 0, shine: 0, pop: 0, chime: 0, sparkle: 0, ding: 0, light: 0, star: 0, beep: 0, land: 0, chord: 0, pilot: 0, lamp: 0, gate: 0, comet: 0 },
    cP: null, cL: null, tP: new THREE.Vector3(), tL: new THREE.Vector3(), camKey: "", cSnap: true, camOff: 0,
    ts: [{ x: 0, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 0 }],
  });
  m.k = mkNew(shmJetRows);
  flags.shmStep = "clip";
}

// ---- the steps (the kit's rows) ---------------------------------------------------------------------------------
// (v243 review) a small astronaut for the strip's pictures -- with it a ring is a hoop he flies through, never an O
const shjAstroSvg = (x, y, k) => '<g transform="translate(' + x + ' ' + y + ') scale(' + k + ')"><rect x="-5.5" y="-1" width="3.5" height="8" rx="1" fill="#9aa2ad"/><rect x="-3" y="0" width="6" height="9" rx="2" fill="#f2f4f7" stroke="#23282f" stroke-width="0.8"/><circle cx="0" cy="-3" r="4" fill="#f2f4f7" stroke="#23282f" stroke-width="0.8"/><rect x="-2.4" y="-4.6" width="4.8" height="3" rx="1.4" fill="#d4a72c"/><path d="M-2 9 L-3 13 M2 9 L3 13" stroke="#f2f4f7" stroke-width="2" stroke-linecap="round"/></g>';
const SHJ_ICON = {
  clip: '<svg viewBox="0 0 40 40"><rect x="5" y="22" width="6" height="16" fill="#ffd23e" stroke="#7a5a08" stroke-width="1.4"/><circle cx="8" cy="18" r="6" fill="none" stroke="#36c46a" stroke-width="3.4"/><path d="M13 16 Q24 4 36 14" fill="none" stroke="#f2f4f7" stroke-width="3" stroke-linecap="round"/><circle cx="35" cy="17" r="3.4" fill="#f2f4f7" stroke="#23282f" stroke-width="1.2"/></svg>',
  go: '<svg viewBox="0 0 40 40"><path d="M4 38 L10 28 H30 L36 38 Z" fill="#23282f"/><circle cx="20" cy="9" r="5" fill="#f2f4f7" stroke="#23282f" stroke-width="1.4"/><rect x="15" y="14" width="10" height="11" rx="3" fill="#f2f4f7" stroke="#23282f" stroke-width="1.4"/><rect x="25" y="14" width="5" height="10" rx="1.5" fill="#e8ecf0" stroke="#23282f" stroke-width="1.2"/><path d="M26 25 L27.5 32 L29 25 Z" fill="#ffa040"/><path d="M20 26 V36" stroke="#5ff1ff" stroke-width="2.6" stroke-linecap="round"/><path d="M16.5 30 L20 26 L23.5 30" fill="none" stroke="#5ff1ff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  hoops: '<svg viewBox="0 0 40 40"><circle cx="31" cy="10" r="5" fill="none" stroke="#5ff1ff" stroke-width="2.4" opacity="0.6"/><circle cx="25" cy="16" r="8.5" fill="none" stroke="#5ff1ff" stroke-width="3" opacity="0.8"/><circle cx="17" cy="23" r="13" fill="#1b2a44" fill-opacity="0.5" stroke="#5ff1ff" stroke-width="4.2"/>' + shjAstroSvg(17, 22, 1.0) + '<path d="M5.5 29 A13 13 0 0 0 28.5 29" fill="none" stroke="#5ff1ff" stroke-width="4.2" stroke-linecap="round"/></svg>',
  wave: '<svg viewBox="0 0 40 40"><rect x="22" y="12" width="14" height="11" rx="2" fill="#f2f4f7" stroke="#23282f" stroke-width="1.4"/><circle cx="26" cy="17.5" r="3.2" fill="#1b2a44"/><circle cx="33" cy="15" r="1.8" fill="#36ff6a"/><circle cx="9" cy="22" r="4.5" fill="#f2f4f7" stroke="#23282f" stroke-width="1.3"/><rect x="5" y="27" width="8" height="10" rx="2.5" fill="#f2f4f7" stroke="#23282f" stroke-width="1.3"/><path d="M12 28 L17 19" stroke="#f2f4f7" stroke-width="3.2" stroke-linecap="round"/><path d="M14 10 Q17 7 20 10 M13 6 Q17 2 21 6" fill="none" stroke="#5ff1ff" stroke-width="2" stroke-linecap="round"/></svg>',
  window: '<svg viewBox="0 0 40 40"><path d="M4 30 L10 14 H30 L36 30 Z" fill="#1b2a44" stroke="#f2f4f7" stroke-width="2"/><path d="M20 14 V30" stroke="#f2f4f7" stroke-width="2"/><path d="M22 14 H30 L36 30 H22 Z" fill="#8a7a5a" opacity="0.9"/><path d="M4 36 H20" stroke="#5ff1ff" stroke-width="3" stroke-linecap="round"/><path d="M16 32.5 L20.5 36 L16 39.5" fill="none" stroke="#5ff1ff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 9 L10 5 M14 9 L16 5" stroke="#fff4d0" stroke-width="2" stroke-linecap="round"/></svg>',
  pilot: '<svg viewBox="0 0 40 40"><path d="M2 34 L8 12 H32 L38 34 Z" fill="#1b2a44" stroke="#f2f4f7" stroke-width="2"/><circle cx="20" cy="24" r="8" fill="#f2f4f7" stroke="#23282f" stroke-width="1.4"/><rect x="14.5" y="20" width="11" height="6" rx="3" fill="#d4a72c"/><path d="M30 26 L34 16" stroke="#f2f4f7" stroke-width="3.4" stroke-linecap="round"/><path d="M33 9 Q36 6 39 9 M31 5 Q35 1 39 5" fill="none" stroke="#5ff1ff" stroke-width="1.8" stroke-linecap="round"/></svg>',
  lights: '<svg viewBox="0 0 40 40"><path d="M2 30 L30 8 L38 12 L14 34 Z" fill="#f2f4f7" stroke="#23282f" stroke-width="1.6" stroke-linejoin="round"/><circle cx="12" cy="27" r="3.6" fill="#36ff6a"/><circle cx="21" cy="20" r="3.6" fill="#36ff6a"/><circle cx="30" cy="13" r="3.6" fill="#7a2a22" stroke="#5ff1ff" stroke-width="1.6"/></svg>',
  slalom: '<svg viewBox="0 0 40 40"><path d="M2 26 Q8 14 14 26 Q20 38 26 26 Q30 18 34 24" fill="none" stroke="#5ff1ff" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="1 4.5"/><g fill="#5ff1ff" stroke="#23282f" stroke-width="0.8"><path d="M8 30 L11 21 L14 30 Z"/><path d="M20 21 L23 12 L26 21 Z"/><circle cx="11" cy="19.5" r="2.2"/><circle cx="23" cy="10.5" r="2.2"/></g>' + shjAstroSvg(33, 15, 0.75) + '</svg>',
  comet: '<svg viewBox="0 0 40 40"><path d="M4 36 L26 12" stroke="#8fd8ff" stroke-width="6" stroke-linecap="round" opacity="0.6"/><path d="M10 34 L28 14" stroke="#8fd8ff" stroke-width="2.4" stroke-linecap="round"/><circle cx="29" cy="11" r="6" fill="#fff4d0"/><path d="M33 24 L37 28 M35 20 L39 21" stroke="#5ff1ff" stroke-width="2" stroke-linecap="round"/></svg>',
  tools: '<svg viewBox="0 0 40 40"><rect x="18" y="27" width="20" height="11" fill="#e0483e" stroke="#7a1a12" stroke-width="1.4"/><path d="M18 27 H38" stroke="#5ff1ff" stroke-width="2"/><path d="M4 6 L14 16" stroke="#ffd23e" stroke-width="3.4" stroke-linecap="round"/><circle cx="4.5" cy="6.5" r="3.6" fill="none" stroke="#ffd23e" stroke-width="2.4"/><path d="M16 18 L24 25" stroke="#5ff1ff" stroke-width="2.8" stroke-linecap="round"/><path d="M19.5 25.5 L24.5 25.5 L24 20.5" fill="none" stroke="#5ff1ff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  loop: '<svg viewBox="0 0 40 40"><path d="M20 4 A16 16 0 1 1 6.1 12" fill="none" stroke="#5ff1ff" stroke-width="3.2" stroke-linecap="round"/><path d="M2.5 6.5 L6.4 12.4 L12.5 9.6" fill="none" stroke="#5ff1ff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/><g transform="rotate(150 20 21)"><circle cx="20" cy="15" r="4" fill="#f2f4f7" stroke="#23282f" stroke-width="1.2"/><rect x="16.5" y="19" width="7" height="9" rx="2.5" fill="#f2f4f7" stroke="#23282f" stroke-width="1.2"/></g></svg>',
  sparkles: '<svg viewBox="0 0 40 40"><path d="M3 34 Q14 20 22 26 T38 10" fill="none" stroke="#5ff1ff" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="1 5"/><g fill="#fff4d0"><path d="M10 22 L11.4 25.6 L15 27 L11.4 28.4 L10 32 L8.6 28.4 L5 27 L8.6 25.6 Z"/><path d="M24 18 L25.2 21 L28 22 L25.2 23 L24 26 L22.8 23 L20 22 L22.8 21 Z"/><path d="M34 4 L35.2 7 L38 8 L35.2 9 L34 12 L32.8 9 L30 8 L32.8 7 Z"/></g></svg>',
  tail: '<svg viewBox="0 0 40 40"><path d="M10 38 L24 38 L34 6 L26 6 Z" fill="#f2f4f7" stroke="#23282f" stroke-width="1.6" stroke-linejoin="round"/><path d="M2 30 Q10 18 22 14" fill="none" stroke="#5ff1ff" stroke-width="2.8" stroke-linecap="round" stroke-dasharray="1 5"/><path d="M17.5 11.5 L22.5 14 L19.5 18.5" fill="none" stroke="#5ff1ff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  bell: '<svg viewBox="0 0 40 40"><path d="M20 4 V9" stroke="#9aa2ad" stroke-width="3"/><path d="M11 28 Q11 10 20 9 Q29 10 29 28 Z" fill="#ffd23e" stroke="#7a5a08" stroke-width="1.6" stroke-linejoin="round"/><rect x="8" y="27" width="24" height="4" rx="2" fill="#ffd23e" stroke="#7a5a08" stroke-width="1.4"/><circle cx="20" cy="33" r="3" fill="#7a5a08"/><path d="M4 14 Q2 20 4 26 M36 14 Q38 20 36 26" fill="none" stroke="#5ff1ff" stroke-width="2.4" stroke-linecap="round"/></svg>',
  earth: '<svg viewBox="0 0 40 40"><circle cx="20" cy="40" r="26" fill="#2b6fd0"/><path d="M2 30 Q10 24 16 28 Q22 32 30 26 Q34 23 38 26 V40 H2 Z" fill="#4c9a3a"/><circle cx="12" cy="30" r="3" fill="#ffd23e"/><circle cx="24" cy="32" r="2.4" fill="#8a5a20"/><circle cx="32" cy="28" r="2.4" fill="#8a5a20"/><path d="M12 22 V12 M9 15 L12 12 L15 15" fill="none" stroke="#5ff1ff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  stars: '<svg viewBox="0 0 40 40"><path d="M20 3 Q28 12 27 26 L33 34 L25 32 L15 32 L7 34 L13 26 Q12 12 20 3 Z" fill="#5ff1ff" fill-opacity="0.28" stroke="#5ff1ff" stroke-width="1.8" stroke-dasharray="2 2.5" stroke-linejoin="round"/><circle cx="20" cy="15" r="3.6" fill="#1b2a44" stroke="#5ff1ff" stroke-width="1.4"/><g fill="#fff4d0"><circle cx="20" cy="3.5" r="2.6"/><circle cx="7" cy="34" r="2.6"/><circle cx="33" cy="34" r="2.6"/><circle cx="13" cy="26" r="2.2"/><circle cx="27" cy="26" r="2.2"/></g></svg>',
  swoop: '<svg viewBox="0 0 40 40"><path d="M2 38 L9 29 H31 L38 38 Z" fill="#f2f4f7" stroke="#23282f" stroke-width="1.6" stroke-linejoin="round"/><rect x="14" y="31" width="12" height="6" fill="#23282f"/><path d="M38 2 Q39 20 22 28" fill="none" stroke="#5ff1ff" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="1 5"/><circle cx="22" cy="14" r="11" fill="#1b2a44" fill-opacity="0.5" stroke="#5ff1ff" stroke-width="3.8"/>' + shjAstroSvg(22, 13, 0.9) + '<path d="M12.5 19.5 A11 11 0 0 0 31.5 19.5" fill="none" stroke="#5ff1ff" stroke-width="3.8" stroke-linecap="round"/></svg>',
  land: '<svg viewBox="0 0 40 40"><ellipse cx="20" cy="34" rx="12" ry="3.5" fill="none" stroke="#36c46a" stroke-width="3"/><circle cx="20" cy="9" r="4.5" fill="#f2f4f7" stroke="#23282f" stroke-width="1.3"/><rect x="16" y="14" width="8" height="10" rx="2.5" fill="#f2f4f7" stroke="#23282f" stroke-width="1.3"/><path d="M17.5 24 V31 M22.5 24 V31" stroke="#f2f4f7" stroke-width="3" stroke-linecap="round"/><path d="M33 10 V22 M29.5 18.5 L33 22 L36.5 18.5" fill="none" stroke="#5ff1ff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  sunrise: '<svg viewBox="0 0 40 40"><rect x="0" y="0" width="40" height="40" fill="#0b1024"/><circle cx="20" cy="66" r="44" fill="#2b6fd0"/><path d="M0 26 Q20 18 40 26" fill="none" stroke="#ffb24a" stroke-width="3"/><circle cx="20" cy="17" r="7" fill="#fff1c0"/><g stroke="#ffd23e" stroke-width="2.2" stroke-linecap="round"><path d="M20 4 V7 M9 9 L11 11 M31 9 L29 11 M5 17 H8 M32 17 H35"/></g></svg>',
};
function shmJetTs(m) { for (const t of m.ts) { t.off = true; t.green = false; t.r = 0; } return m.ts; }
// a target at world point `w`, its ring round a thing of raw radius `rr` as drawn there (0: the kit's own radius)
function shmJetTsAt(m, i, w, rr) {
  const t = m.ts[i]; shmPx(w, t); t.green = false;
  t.r = rr > 0 && !t.off ? (rr * shScale() / shmPxSize(w, 1) + MK.ring.width + MK.ring.edge) / (1 - MK.pulse.strong) : 0;
  if (shmCamFar(m, SHJ.cam.settle) || shmJetDoors(m) < 1) t.off = true;   // (nothing to touch until the doors are open)
  return t;
}
// a thing on a path (at `u` of it) goes see-through as the astronaut comes close: never over them as they pass it
function shmJetNear(m, key, u) { const N = SHJ.near; shmJetCurveAt(key, u, shjF); return N.see + (1 - N.see) * smoothstep(N.r0, N.r1, shjF.distanceTo(m.astP)); }
// the astronaut's chest (world) wherever they are
function shmJetChestW(m, out) { return shmShipW(shjF.copy(m.astP).add(shjE.set(0, SHJA.chest, 0)), out); }
// a path's points on the screen from where it is now to the end of its current leg (the cue, the ghost, the pull's way)
function shmJetLegs(key) { return SHJ[key].legs || [1]; }
function shmJetLegEnd(m, key) { const p = m.P[key]; if (p.snapT >= 0) return p.to; for (const r of shmJetLegs(key)) if (p.u < r - 1e-6) return r; return 1; }
function shmJetLegStart(m, key) { const p = m.P[key]; let a = 0; for (const r of shmJetLegs(key)) if (p.u >= r - 1e-6) a = r; return a; }
function shmJetPathW(key, u, out) { shmJetCurveAt(key, u, shjA); if (key !== "stars") shjA.y += SHJA.chest; return shmShipW(shjA, out); }
function shmJetPathPts(m, key) { const C = SHJ[key], n = C.samples, out = shdWpts, p = m.P[key], e = shmJetLegEnd(m, key); let c = 0; for (let i = 0; i <= n; i++) shmJetPathW(key, p.u + (e - p.u) * i / n, out[c++]); return out.slice(0, c); }
// (a pull's way as drawn -- the cue, the ghost -- is off, as its targets are, until the step's camera has come and the
// doors are open; the pull itself (`raw`) works wherever his finger drags, so a finger down early still pulls)
function shmJetAxisOn(m, ax) { if (shmCamFar(m, SHJ.cam.settle) || shmJetDoors(m) < 1) ax.off = true; return ax; }
// (v244, the reach) the whole of a path still to go, every leg of it, as points with his touch radius (the thing he
// pulls travels all of it): measured by the kit's fit only (mkReachPts), so the step is framed once for all its legs
const shjReachW = [], shjReachP = [];
function shmJetPathReach(m, key) {
  const p = m.P[key], n = MK.reach.pathN, R = mkHitR(); shjReachP.length = 0;
  for (let i = 0; i <= n; i++) {
    const w = shjReachW[i] || (shjReachW[i] = new THREE.Vector3());
    shmJetPathW(key, p.u + (1 - p.u) * i / n, w); shmPx(w, shdPx);
    shjReachP.push({ x: shdPx.x, y: shdPx.y, r: R, off: !!shdPx.off });
  }
  return shjReachP;
}
function shmJetPathAxisRaw(m, key) { return shmDockPolyAxis(shmDockPolyPx(shmJetPathPts(m, key))); }
function shmJetPathAxis(m, key) { return shmJetAxisOn(m, shmJetPathAxisRaw(m, key)); }
// a pull along a path: `creep` of the whole way a second while his finger pulls along it; past `snapU` of the leg it
// glides on to the leg's end by itself (`onLeg` there)
function shmJetPull(m, g, dt, key, onLeg) {
  const C = SHJ[key], p = m.P[key];
  if (p.snapT >= 0) { p.snapT += dt; p.u = p.from + (p.to - p.from) * smoothstep(0, 1, clamp(p.snapT / C.snapT, 0, 1)); if (p.snapT >= C.snapT) { p.u = p.to; p.snapT = -1; if (onLeg) onLeg(p.to); } return false; }
  if (p.u >= 1 - 1e-9) return false;
  if (mkCarried(m.k, g)) return false;
  const a = shmJetLegStart(m, key), b = shmJetLegEnd(m, key);
  if (mkAlongStick(g, shmJetPathAxisRaw(m, key)) <= 0) return false;
  p.u = Math.min(b, p.u + C.creep * dt);
  if (p.u >= a + (b - a) * C.snapU) { p.snapT = 0; p.from = p.u; p.to = b; }
  return true;
}
// ... the help: the whole way in its own time, leg by leg
function shmJetPullAssist(m, dt, key, onLeg) {
  const C = SHJ[key], p = m.P[key];
  if (p.snapT >= 0) return;
  const e = shmJetLegEnd(m, key);
  p.u = Math.min(e, p.u + dt / C.assist);
  if (p.u >= e - 1e-9) { p.u = e; if (onLeg) onLeg(e); }
}
function shmJetPathRow(key, icon, extra) {
  const C = SHJ[key];
  const row = {
    key, icon, gesture: "drag", pay: C.pay,
    enter(m) { m.P[key].snapT = -1; mkCarryBegin(m.k); },
    frame(m, g, dt) { return shmJetPull(m, g, dt, key, (e) => shmJetLeg(m, key, e)); },
    assist(m, dt) { shmJetPullAssist(m, dt, key, (e) => shmJetLeg(m, key, e)); },
    done(m) { return m.P[key].u >= 1 - 1e-9 && m.P[key].snapT < 0; },
    end(m) { const p = m.P[key]; p.u = 1; p.snapT = -1; for (const r of shmJetLegs(key)) shmJetLeg(m, key, r, true); },
    targets(m) { const ts = shmJetTs(m); shmJetTsAt(m, 0, shmJetPathW(key, m.P[key].u, shjB), 0); return ts; },
    ghost(m) { if (m.ts[0].off) return null; return shmDockPolyGhost(shmDockPolyPx(shmJetPathPts(m, key)), (shmJetLegEnd(m, key) - m.P[key].u) / C.creep); },
    cue(m) {
      if (m.ts[0].off) return null;
      const c = shmDockPolyCue(shmDockPolyPx(shmJetPathPts(m, key)), m.P[key].u < 1 && m.P[key].snapT < 0);
      if (c) c.reach = shmJetPathReach(m, key);   // (v244, the reach: the whole way still to go, every leg, framed from the start)
      return c;
    },
    assistTime() { return C.assist; },
  };
  return Object.assign(row, extra || {});
}
// a leg's end reached: the hoops' (and the swoop's first) hoop brightens with a ring note; the stars' and the sparkles'
// own are lit by the way itself (shmJetFrame)
function shmJetLeg(m, key, e, quiet) {
  if (key === "hoops") { const j = SHJ.hoops.legs.indexOf(e); if (j >= 0 && m.hoopT[j] < 0) { m.hoopT[j] = quiet ? SHJ.hoops.pay : 0; if (!quiet) { m.sounds.ring++; ringNote(j); } } }
  else if (key === "swoop" && e < 1) { if (m.hoopT[3] < 0) { m.hoopT[3] = quiet ? SHJ.hoops.pay : 0; if (!quiet) { m.sounds.ring++; ringNote(3); } } }
}
// (a tap row's help: one more of its targets every `T` s at the help's top rung)
function shmJetAssistTap(m, dt, T, fn) { if (m.aLastF !== frameCount - 1) m.aT = 0; m.aLastF = frameCount; m.aT += dt; if (m.aT >= T) { m.aT = 0; fn(); } }
function shmJetTapGhost(m) { const t = m.ts.find(t => !t.off); return t ? { kind: "tap", x: t.x, y: t.y } : null; }
// THE CIRCLE round the astronaut (the loop): the chest on the screen, the track's radius there (px), always clockwise
// as drawn (the arrows' way)
const shjSpinC = { x: 0, y: 0, r: 0, sense: 1, off: true };
function shmJetSpinC(m) {
  const C = shjSpinC, w = shmJetChestW(m, shjC);
  shmPx(w, C); if (C.off) return C;
  C.r = SHJ.loop.ringR * shScale() / shmPxSize(w, 1); C.sense = 1;
  return C;
}
function shmJetSpinPts() {
  const C = shjSpinC, n = SHJ.loop.samples, out = [];
  if (C.off) return null;
  for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + C.sense * SHJ.loop.arc * 2 * Math.PI * i / n; out.push({ x: C.x + C.r * Math.cos(a), y: C.y + C.r * Math.sin(a) }); }
  return out;
}
// his finger's turn round the chest this frame, the arrows' way (rad; 0 under the floor or too near the middle)
function shmJetCircle(m, g, dt) {
  const c = shmJetSpinC(m), L = SHJ.loop;
  if (c.off || !g.touch || g.down) { m.spinLast = null; return 0; }
  const dx = g.now.x - c.x, dy = g.now.y - c.y;
  if (Math.hypot(dx, dy) < L.minR) { m.spinLast = null; return 0; }
  const a = Math.atan2(dy, dx);
  if (m.spinLast === null) { m.spinLast = a; return 0; }
  let d = a - m.spinLast; m.spinLast = a;
  while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
  const w = d * c.sense;
  return w / Math.max(dt, 1e-6) >= L.minW ? w : 0;
}
// a drag TO (a tool): carried with the finger in the plane facing him, at its own depth (raw, his orbiter's frame)
const shjCamR = new THREE.Vector3(), shjCamU = new THREE.Vector3();
function shmJetCarry(m, p, g) {
  camera.updateMatrixWorld();
  shjCamR.setFromMatrixColumn(camera.matrixWorld, 0); shjCamU.setFromMatrixColumn(camera.matrixWorld, 1);
  const w = shmShipW(p, shjA), mpp = shmPxSize(w, 1) / shScale();
  const K = mkCarryKeep(w, g.dx, g.dy);   // (v244, the reach: never carried off the screen or under a control)
  shjB.copy(shjCamR).multiplyScalar(K.dx * mpp).addScaledVector(shjCamU, -K.dy * mpp);
  shjQ.copy(sh.Q).invert(); shjB.applyQuaternion(shjQ);
  p.add(shjB);
  // (never carried into the astronaut: held off `keep` m from their chest)
  const ch = shjC.copy(m.astP).add(shjE.set(0, SHJA.chest, 0)), d = p.distanceTo(ch), keep = SHJ.tools.size * 1.4;
  if (d < keep) p.sub(ch).multiplyScalar(keep / Math.max(d, 1e-3)).add(ch);
}
const shjPx = { x: 0, y: 0 }, shjPx2 = { x: 0, y: 0 };
function shmJetToolSnap(m, i) { if (m.tlIn[i] || m.tlSnap[i]) return; m.tlSnap[i] = { from: m.tlP[i].clone(), t: 0 }; if (m.tlHeld === i) m.tlHeld = -1; }
function shmJetToolsFrame(m, g, dt) {
  const T = SHJ.tools;
  for (let i = 0; i < 3; i++) {
    const S = m.tlSnap[i]; if (!S) continue;
    S.t += dt; mkSnapAt(S.from, shmJetSlot(i, shjA), S.t, T.snapT, m.tlP[i]);
    if (S.t >= T.snapT) { shmJetSlot(i, m.tlP[i]); m.tlIn[i] = true; m.tlSnap[i] = null; m.sounds.pop++; deepPop(); ringNote(2 + i); }
  }
  if (mkCarried(m.k, g)) return false;
  if (g.down) { m.tlHeld = -1; const ts = shmJetRows[SHJI.tools].targets(m), j = mkNearest(ts, g.land.x, g.land.y); if (j === 0) m.tlHeld = shmJetToolNext(m); }
  const i = m.tlHeld;
  if (i < 0) return false;
  if (g.up || !g.touch) {
    m.tlHeld = -1;
    if (mkSeatTake(shmShipW(m.tlP[i], shmSeatTh), shmJetToolSeatW(m, i, shmSeatW), shmJetToolShape(m, i), T.snapK)) shmJetToolSnap(m, i);
    return false;
  }
  if (!g.dx && !g.dy) return true;
  m.tlMoved[i] = true; shmJetCarry(m, m.tlP[i], g);
  return true;
}
// the window's wipe: from the dust's front (where it is wiped to) to the window's far side
const shjAx = { x0: 0, y0: 0, x1: 0, y1: 0, len: 0, ux: 0, uy: 0, off: true }, shjWa = new THREE.Vector3(), shjWb = new THREE.Vector3();
function shmJetWinAxisRaw(m) { return shmTelAxisW(shmShipW(shmJetWinL(m.wipe, shjC), shjWa), shmShipW(shmJetWinL(1, shjD), shjWb), shjAx); }
function shmJetWinAxis(m) { return shmJetAxisOn(m, shmJetWinAxisRaw(m)); }
// the cities: where the Earth step's camera (as framed) sees the Earth at `ndc` of its picture -- kept from his middle
function shmJetCities(m) {
  const B = sh.built; if (!B || !B.earth || !m.cP) return null;
  const E = SH.earth, C = B.earth.position, out = [], pos = shjC.copy(sh.P).add(m.tP), fwd = shjD.copy(m.tL).sub(m.tP).normalize();
  const up = shjE.set(0, 1, 0).applyQuaternion(m.camQ), rt = shjF.crossVectors(fwd, up).normalize(); up.crossVectors(rt, fwd).normalize();
  const tv = Math.tan(camera.fov * DEG / 2), th = tv * camera.aspect, K = SHJ.earth, s = shScale();
  // (a sight from the framed camera: where it meets the Earth (game m along it), or -1 if it misses it or passes the
  // orbiter's hull or the astronaut on the way -- tested in his frame against the raw boxes)
  const inv = shjQ.copy(sh.Q).invert(), o0 = shmShipW(shjB.set(0, 0, 0), new THREE.Vector3()), p = pos.clone().sub(o0).applyQuaternion(inv).multiplyScalar(1 / s);
  const ab = K.astroBox, ax = SHJ.earth.astro, boxes = K.hull.concat([[[ax[0] + ab[0][0], ax[1] + ab[0][1], ax[2] + ab[0][2]], [ax[0] + ab[1][0], ax[1] + ab[1][1], ax[2] + ab[1][2]]]]);
  let pad = K.pad;
  const sight = (nx, ny, hull) => {
    const dir = shjA.copy(fwd).addScaledVector(rt, nx * th).addScaledVector(up, ny * tv).normalize();
    const oc = shjB.copy(pos).sub(C), b = oc.dot(dir), c = oc.lengthSq() - E.r * E.r, disc = b * b - c;
    if (disc < 0) return null;
    const t = -b - Math.sqrt(disc), d = dir.clone().applyQuaternion(inv), tr = t / s;
    if (hull) for (const [lo, hi] of boxes) {
      let t0 = 0, t1 = tr, ok = true;
      for (const k of ["x", "y", "z"]) {
        if (Math.abs(d[k]) < 1e-9) { if (p[k] < lo["xyz".indexOf(k)] - pad || p[k] > hi["xyz".indexOf(k)] + pad) { ok = false; break; } continue; }
        let a0 = (lo["xyz".indexOf(k)] - pad - p[k]) / d[k], a1 = (hi["xyz".indexOf(k)] + pad - p[k]) / d[k]; if (a0 > a1) { const q = a0; a0 = a1; a1 = q; }
        t0 = Math.max(t0, a0); t1 = Math.min(t1, a1); if (t0 > t1) { ok = false; break; }
      }
      if (ok) return null;   // (it passes this box)
    }
    return dir.clone().multiplyScalar(t * 0.995).add(pos).sub(sh.P);
  };
  // the candidates inside the picture, the nearest clear one to each city's own spot, apart from the others
  const R = shmResRect(), cand = [];
  const px = (q) => [(q[0] + 1) / 2 * innerWidth, (1 - q[1]) / 2 * innerHeight];
  // (v244, the reach: only where a city with his touch radius sits inside the safe rect -- the camera then needs no turn)
  const S = mkSafeRect(), sr = mkHitR() + MK.reach.slack;
  const inS = (q) => { const p = px(q); return p[0] - sr >= S.x0 && p[0] + sr <= S.x1 && p[1] - sr >= S.y0 && p[1] + sr <= S.y1; };
  for (let nx = R.x0; nx <= R.x1 + 1e-9; nx += K.step) for (let ny = R.y0; ny <= R.y1 + 1e-9; ny += K.step) cand.push([nx, ny]);
  const candS = cand.filter(inS);
  // (and each city's own spot, `ndc` of the screen, taken as that share of the safe rect: the same layout, inside it)
  const qx0 = S.x0 / innerWidth * 2 - 1, qx1 = S.x1 / innerWidth * 2 - 1, qy0 = 1 - S.y1 / innerHeight * 2, qy1 = 1 - S.y0 / innerHeight * 2;
  const wants = K.ndc.map(([x, y]) => [(qx0 + qx1) / 2 + x * (qx1 - qx0) / 2, (qy0 + qy1) / 2 + y * (qy1 - qy0) / 2]);
  // (the clearance steps down -- `pad`, half, none -- until all three find a clear sight; failing that, their own spots.
  // v244: at each clearance, first only where they sit in the safe rect, then anywhere in the picture, the fit turning
  // the camera to bring them in: a clear sight comes before needing no turn)
  for (const pk of [1, 0.5, 0]) for (const C of [candS, cand]) {
    pad = K.pad * pk; const chosen = [];
    for (const want of wants) {
      const order = C.slice().sort((a, b) => Math.hypot(a[0] - want[0], (a[1] - want[1]) / camera.aspect) - Math.hypot(b[0] - want[0], (b[1] - want[1]) / camera.aspect));
      for (const q of order) {
        const qp = px(q); if (chosen.some(c => Math.hypot(c.px[0] - qp[0], c.px[1] - qp[1]) < K.gap)) continue;
        const w = sight(q[0], q[1], true); if (w) { chosen.push({ w, px: qp }); break; }
      }
    }
    if (chosen.length === K.ndc.length) return chosen.map(c => c.w);
  }
  for (const want of K.ndc) { const w = sight(want[0], want[1], false); if (!w) return null; out.push(w); }
  return out;
}
// THE SUNRISE: from where the step's camera is (framed), the way along its look turned level (and `az` round), down to
// the Earth's edge from there (`delta`); the sun `dist` off at `el` deg above that edge
function shmJetSunBase(m) {
  const B = sh.built; if (!B || !B.earth || !m.cP) return null;
  const E = SH.earth, pos = shjC.copy(sh.P).add(m.tP), fwd = shjD.copy(m.tL).sub(m.tP);
  fwd.y = 0; if (fwd.lengthSq() < 1e-9) fwd.set(0, 0, -1); fwd.normalize().applyAxisAngle(shjY, SHJ.sunrise.az * DEG);
  const H = Math.max(1, pos.distanceTo(B.earth.position) - E.r), delta = Math.acos(E.r / (E.r + H));
  return { cam: m.tP.clone(), dir: fwd.clone(), delta };
}
function shmJetSunW(m, el, dist, out) { const S = m.sunBase; const a = el * DEG - S.delta; return out.copy(S.dir).multiplyScalar(Math.cos(a)).add(shjE.set(0, Math.sin(a), 0)).normalize().multiplyScalar(dist).add(sh.P).add(S.cam); }

const shmJetRows = [
  { key: "clip", icon: SHJ_ICON.clip, gesture: "tap", pay: SHJ.clip.pay,
    frame(m, g) { const ts = shmJetRows[SHJI.clip].targets(m), i = mkTap(m.k, g, ts); if (i < 0) return false; m.clip = true; return true; },
    assist(m, dt) { shmJetAssistTap(m, dt, SHJ.clip.assist, () => { m.clip = true; }); },
    done(m) { return m.clip; },
    end(m) { m.clip = true; m.clipT = SHJ.clip.pay; },
    onDone(m) { m.clipT = 0; m.sounds.click++; ringNote(3); },
    targets(m) { const ts = shmJetTs(m); shmJetTsAt(m, 0, shmShipW(shjHook, shjB), SHJ.clip.r); return ts; },
    ghost: shmJetTapGhost, cue: mkCueTap,
    assistTime() { return SHJ.clip.assist; } },
  { key: "go", icon: SHJ_ICON.go, gesture: "tap", pay: SHJ.go.pay,
    frame(m, g) { const ts = shmJetRows[SHJI.go].targets(m), i = mkTap(m.k, g, ts); if (i < 0) return false; m.lit = true; return true; },
    assist(m, dt) { shmJetAssistTap(m, dt, SHJ.go.assist, () => { m.lit = true; }); },
    done(m) { return m.lit; },
    end(m) { m.lit = true; },
    onDone(m) { m.sounds.whoosh++; whoosh(); },
    targets(m) { const ts = shmJetTs(m); shmJetTsAt(m, 0, shmJetChestW(m, shjB), SHJ.go.r); return ts; },
    ghost: shmJetTapGhost, cue: mkCueTap,
    assistTime() { return SHJ.go.assist; } },
  shmJetPathRow("hoops", SHJ_ICON.hoops),
  { key: "wave", icon: SHJ_ICON.wave, gesture: "tap", pay: SHJ.wave.pay,
    frame(m, g) { const ts = shmJetRows[SHJI.wave].targets(m), i = mkTap(m.k, g, ts); if (i < 0) return false; m.waved = true; return true; },
    assist(m, dt) { shmJetAssistTap(m, dt, SHJ.wave.assist, () => { m.waved = true; }); },
    done(m) { return m.waved; },
    end(m) { m.waved = true; m.waveT = SHJ.wave.pay; },
    onDone(m) { m.waveT = 0; m.sounds.wave++; satBeep(); },
    targets(m) { const ts = shmJetTs(m); shmJetTsAt(m, 0, shmShipW(shmJetPodAt(m, shjA), shjB), SHJ.wave.r); return ts; },
    ghost: shmJetTapGhost, cue: mkCueTap,
    assistTime() { return SHJ.wave.assist; } },
  { key: "window", icon: SHJ_ICON.window, gesture: "drag", pay: SHJ.window.pay,
    enter(m) { mkCarryBegin(m.k); },
    frame(m, g, dt) { if (m.wipe >= 1) return false; if (mkCarried(m.k, g)) return false; if (mkAlongStick(g, shmJetWinAxisRaw(m)) <= 0) return false; m.wipe = Math.min(1, m.wipe + SHJ.window.creep * dt); if (m.wipe > 1 - 1e-6) m.wipe = 1; return true; },
    assist(m, dt) { m.wipe = Math.min(1, m.wipe + dt / SHJ.window.assist); if (m.wipe > 1 - 1e-6) m.wipe = 1; },
    done(m) { return m.wipe >= 1; },
    end(m) { m.wipe = 1; m.shineT = SHJ.window.pay; },
    onDone(m) { m.shineT = 0; m.sounds.shine++; chime(); },
    targets(m) { const ts = shmJetTs(m); if (m.wipe < 1) shmJetTsAt(m, 0, shmShipW(shmJetWinL(m.wipe, shjA), shjB), 0); return ts; },
    ghost(m) { if (m.ts[0].off) return null; return shmTelPullGhost(shmJetWinAxis(m), 1 - m.wipe, SHJ.window.creep); },
    cue(m, ts) { const t = ts && ts[0]; if (!t || t.off) return null; const ax = shmJetWinAxis(m); return ax.off ? null : mkCueAlong(t, ax, ax.len, m.wipe < 1); },
    assistTime() { return SHJ.window.assist; } },
  { key: "pilot", icon: SHJ_ICON.pilot, gesture: "tap", pay: SHJ.pilot.pay,
    frame(m, g) { const ts = shmJetRows[SHJI.pilot].targets(m), i = mkTap(m.k, g, ts); if (i < 0) return false; m.pilot = true; return true; },
    assist(m, dt) { shmJetAssistTap(m, dt, SHJ.pilot.assist, () => { m.pilot = true; }); },
    done(m) { return m.pilot; },
    end(m) { m.pilot = true; m.pilotT = SHJ.pilot.pay; },
    onDone(m) { m.pilotT = 0; m.sounds.pilot++; satBeep(); },
    targets(m) { const ts = shmJetTs(m); shmJetTsAt(m, 0, shmShipW(shjWinMid, shjB), SHJ.pilot.r); return ts; },
    ghost: shmJetTapGhost, cue: mkCueTap,
    assistTime() { return SHJ.pilot.assist; } },
  { key: "tools", icon: SHJ_ICON.tools, gesture: "drag", pay: SHJ.tools.pay,
    enter(m) { m.tlHeld = -1; mkCarryBegin(m.k); },
    frame: shmJetToolsFrame,
    assist(m, dt) {
      const i = shmJetToolNext(m); if (i < 0) return;
      if (m.aLastF !== frameCount - 1 || m.aTl !== i) { m.aFrom = m.tlP[i].clone(); m.aT = 0; m.aTl = i; }
      m.aLastF = frameCount; m.aT += dt;
      m.tlMoved[i] = true; m.tlP[i].copy(m.aFrom).lerp(shmJetSlot(i, shjA), smoothstep(0, 1, clamp(m.aT / SHJ.tools.assist, 0, 1)));
      if (m.aT >= SHJ.tools.assist) shmJetToolSnap(m, i);
    },
    done(m) { return m.tlIn[0] && m.tlIn[1] && m.tlIn[2]; },
    end(m) { for (let i = 0; i < 3; i++) { shmJetSlot(i, m.tlP[i]); m.tlIn[i] = true; m.tlSnap[i] = null; } m.tlHeld = -1; },
    onDone(m) { m.sounds.chime++; chime(); },
    // (one tool at a time: the one he has, or the next -- each with its own cue)
    targets(m) { const ts = shmJetTs(m), i = m.tlHeld >= 0 ? m.tlHeld : shmJetToolNext(m); if (i >= 0 && !m.tlSnap[i]) shmJetTsAt(m, 0, shmShipW(shmJetToolDrawn(m, i, shjA), shjB), 0); return ts; },
    ghost(m) {
      const i = shmJetToolNext(m); if (i < 0 || m.ts[0].off) return null;
      shmPx(shmShipW(shmJetToolDrawn(m, i, shjTa), shjA), shjPx); shmPx(shmJetToolSeatW(m, i, shjC), shjPx2);
      return shjPx.off || shjPx2.off ? null : { kind: "drag", x: shjPx.x, y: shjPx.y, tx: shjPx2.x, ty: shjPx2.y };
    },
    cue(m) {
      const i = m.tlHeld >= 0 ? m.tlHeld : shmJetToolNext(m); if (i < 0 || m.tlSnap[i]) return null;
      shmPx(shmShipW(shmJetToolDrawn(m, i, shjTa), shjA), shjPx); shmPx(shmJetToolSeatW(m, i, shjC), shjPx2);
      return shjPx.off || shjPx2.off ? null : { kind: "to", handle: { x: shjPx.x, y: shjPx.y }, socket: { x: shjPx2.x, y: shjPx2.y }, ring: true, shape: shmJetToolShape(m, i) };
    },
    assistTime() { return 3 * SHJ.tools.assist + SHJ.tools.snapT; } },
  { key: "loop", icon: SHJ_ICON.loop, gesture: "drag", pay: SHJ.loop.pay,
    enter(m) { m.spinLast = null; },
    frame(m, g, dt) { const w = shmJetCircle(m, g, dt); if (!(w > 0)) return false; m.loop = Math.min(1, m.loop + w / (SHJ.loop.turns * 2 * Math.PI)); if (m.loop > 1 - 1e-6) m.loop = 1; return true; },
    assist(m, dt) { m.loop = Math.min(1, m.loop + dt / SHJ.loop.assist); },
    done(m) { return m.loop >= 1; },
    end(m) { m.loop = 1; m.loopT = SHJ.loop.pay; },
    onDone(m) { m.loopT = 0; m.sounds.chime++; chime(); ringNote(5); },
    targets(m) { const ts = shmJetTs(m); shmJetTsAt(m, 0, shmJetChestW(m, shjB), 0); return ts; },
    ghost(m) { if (m.ts[0].off) return null; shmJetSpinC(m); const pp = shmJetSpinPts(); return pp ? { kind: "pull", x: pp[0].x, y: pp[0].y, tx: pp[pp.length - 1].x, ty: pp[pp.length - 1].y, dur: SHJ.loop.arc * 2 * Math.PI / SHJ.loop.ghostW, path: pp } : null; },
    cue(m) { if (m.ts[0].off) return null; shmJetSpinC(m); const pp = shmJetSpinPts(); return pp ? { kind: "along", run: m.loop < 1, track: { x0: pp[0].x, y0: pp[0].y, x1: pp[pp.length - 1].x, y1: pp[pp.length - 1].y, pts: pp } } : null; },
    assistTime() { return SHJ.loop.assist; } },
  shmJetPathRow("sparkles", SHJ_ICON.sparkles),
  { key: "lights", icon: SHJ_ICON.lights, gesture: "tap", pay: SHJ.lights.pay,
    frame(m, g) { const ts = shmJetRows[SHJI.lights].targets(m), i = mkTap(m.k, g, ts); if (i < 0) return false; shmJetLamp(m, i); return true; },
    assist(m, dt) { shmJetAssistTap(m, dt, SHJ.lights.assist, () => { const i = m.lit2.indexOf(false); if (i >= 0) shmJetLamp(m, i); }); },
    done(m) { return m.lit2.every(Boolean); },
    end(m) { m.lit2 = [true, true, true]; m.lit2T = [SHJ.lights.pay, SHJ.lights.pay, SHJ.lights.pay]; },
    onDone(m) { m.sounds.chime++; chime(); },
    targets(m) { const ts = shmJetTs(m); for (let i = 0; i < 3; i++) if (!m.lit2[i]) shmJetTsAt(m, i, shmShipW(shjE.fromArray(SHJ.lights.at[i]), shjB), SHJ.lights.size); return ts; },
    ghost: shmJetTapGhost, cue: mkCueTap,
    assistTime() { return 3 * SHJ.lights.assist; } },
  shmJetPathRow("tail", SHJ_ICON.tail, { onDone(m) { m.sounds.beep++; satBeep(); } }),
  { key: "bell", icon: SHJ_ICON.bell, gesture: "tap", pay: SHJ.bell.pay,
    frame(m, g) { const ts = shmJetRows[SHJI.bell].targets(m), i = mkTap(m.k, g, ts); if (i < 0) return false; shmJetDing(m); return true; },
    assist(m, dt) { shmJetAssistTap(m, dt, SHJ.bell.assist, () => shmJetDing(m)); },
    done(m) { return m.rung >= 3; },
    end(m) { m.rung = 3; m.swingT = SHJ.bell.swingT; },
    onDone(m) { m.sounds.chime++; chime(); },
    targets(m) { const ts = shmJetTs(m); if (m.rung < 3) shmJetTsAt(m, 0, shmShipW(shjBell, shjB), SHJ.bell.hitR); return ts; },
    ghost: shmJetTapGhost, cue: mkCueTap,
    assistTime() { return 3 * SHJ.bell.assist; } },
  shmJetPathRow("slalom", SHJ_ICON.slalom),
  { key: "earth", icon: SHJ_ICON.earth, gesture: "tap", pay: SHJ.earth.pay,
    frame(m, g) { const ts = shmJetRows[SHJI.earth].targets(m), i = mkTap(m.k, g, ts); if (i < 0) return false; shmJetLight(m, i); return true; },
    assist(m, dt) { shmJetAssistTap(m, dt, SHJ.earth.assist, () => { const i = m.city.indexOf(false); if (i >= 0) shmJetLight(m, i); }); },
    done(m) { return m.city.every(Boolean); },
    end(m) { m.city = [true, true, true]; m.cityT = [SHJ.earth.pay, SHJ.earth.pay, SHJ.earth.pay]; },
    onDone(m) { m.sounds.chime++; chime(); },
    targets(m) { const ts = shmJetTs(m); if (m.cityW) for (let i = 0; i < 3; i++) if (!m.city[i]) shmJetTsAt(m, i, shjB.copy(sh.P).add(m.cityW[i]), 0); return ts; },
    ghost: shmJetTapGhost, cue: mkCueTap,
    assistTime() { return 3 * SHJ.earth.assist; } },
  shmJetPathRow("stars", SHJ_ICON.stars, { onDone(m) { m.starT = 0; m.sounds.chime++; chime(); } }),
  { key: "comet", icon: SHJ_ICON.comet, gesture: "tap", pay: SHJ.comet.pay,
    frame(m, g) { const ts = shmJetRows[SHJI.comet].targets(m), i = mkTap(m.k, g, ts); if (i < 0) return false; m.comet = true; return true; },
    assist(m, dt) { shmJetAssistTap(m, dt, SHJ.comet.assist, () => { m.comet = true; }); },
    done(m) { return m.comet; },
    end(m) { m.comet = true; m.cometT = SHJ.comet.pay; },
    onDone(m) { m.cometT = 0; m.sounds.comet++; whoosh(); },
    targets(m) { const ts = shmJetTs(m); shmJetTsAt(m, 0, shmShipW(shmJetCometAt(m, shjA), shjB), 0); return ts; },
    ghost: shmJetTapGhost, cue: mkCueTap,
    assistTime() { return SHJ.comet.assist; } },
  shmJetPathRow("swoop", SHJ_ICON.swoop),
  { key: "land", icon: SHJ_ICON.land, gesture: "hold", pay: SHJ.land.pay,
    frame(m, g, dt) { if (!g.touch) return false; const ts = shmJetRows[SHJI.land].targets(m); if (mkHold(m.k, g, ts) < 0) return false; m.land = Math.min(1, m.land + SHJ.land.rate * dt); if (m.land > 1 - 1e-6) m.land = 1; return true; },
    assist(m, dt) { m.land = Math.min(1, m.land + dt / SHJ.land.assist); },
    done(m) { return m.land >= 1; },
    end(m) { m.land = 1; m.landT = SHJ.land.pay; m.atHome = true; },
    onDone(m) { m.landT = 0; m.atHome = true; m.sounds.land++; thunk(); },
    targets(m) { const ts = shmJetTs(m); shmJetTsAt(m, 0, shmJetChestW(m, shjB), SHJ.land.r); return ts; },
    ghost(m) { const t = m.ts[0]; return t.off ? null : { kind: "hold", x: t.x, y: t.y }; },
    cue(m, ts) { const c = mkCueHold(ts, m.land); if (c) c.r = ts[0].r; return c; },
    assistTime() { return SHJ.land.assist; } },
  { key: "sunrise", icon: SHJ_ICON.sunrise, gesture: "tap", pay: SHJ.sunrise.pay,
    frame(m, g) { const ts = shmJetRows[SHJI.sunrise].targets(m), i = mkTap(m.k, g, ts); if (i < 0) return false; m.sun = true; return true; },
    assist(m, dt) { shmJetAssistTap(m, dt, SHJ.sunrise.assist, () => { m.sun = true; }); },
    done(m) { return m.sun; },
    end(m) { m.sun = true; },
    onDone(m) { m.sunT = 0; m.sounds.chord++; chime(); ringNote(5); ringNote(7); },
    targets(m) { const ts = shmJetTs(m); if (m.sunBase) shmJetTsAt(m, 0, shmJetSunW(m, SHJ.sunrise.glintEl, SHJ.sunrise.dist, shjB), 0); return ts; },
    ghost: shmJetTapGhost, cue: mkCueTap,
    assistTime() { return SHJ.sunrise.assist; } },
];
function shmJetDing(m) { if (m.rung >= 3) return; m.rung++; m.swingT = 0; m.sounds.ding++; ringNote(3 + m.rung); }
function shmJetLamp(m, i) { if (m.lit2[i]) return; m.lit2[i] = true; m.lit2T[i] = 0; m.sounds.lamp++; ringNote(3 + i); }
function shmJetLight(m, i) { if (m.city[i]) return; m.city[i] = true; m.cityT[i] = 0; m.sounds.light++; ringNote(2 + i); }
// the exact hands-off time of the whole act (the kit's sum)
function shmJetHandsOff() { return mkHandsOff(shmJetRows); }

// ---- every frame ------------------------------------------------------------------------------------------------
function shmJetFrame(m, dt) {
  m.t += dt;
  if (m.carried && !state.touching) m.carried = false;
  if (shmCamCut()) shm.camW = 1;
  if (m.step !== "home") {
    const was = m.k.i + "/" + m.k.phase;
    mkFrame(m, m.k, dt);
    m.step = m.k.fin ? "done" : SHJ_STEPS[m.k.i];
    if (was !== m.k.i + "/" + m.k.phase) flags.shmStep = m.step;
    if (m.k.fin && !m.fin) {
      m.fin = true; m.finT = 0; m.given = true; m.dragHeld = !!state.touching;
      m.frameP = sh.P.clone();
      flags.shmPayoffs = (flags.shmPayoffs || 0) + 1;
    }
  }
  if (m.fin) m.finT += dt;
  if (m.dragHeld && !state.touching) m.dragHeld = false;
  // what moves by itself: the clip's flash, the hoops', the wave, the shine, the loop's end, the sparkles and the
  // stars lit as the way passes them, the bell's swing, the cities, the landing ring, the sun
  const R = SHJ, up = (k, T) => { if (m[k] >= 0 && m[k] < T) m[k] = Math.min(T, m[k] + dt); };
  up("clipT", R.clip.pay); up("waveT", R.wave.pay); up("shineT", R.window.pay); up("pilotT", R.pilot.pay); up("cometT", R.comet.pay);
  for (let j = 0; j < 3; j++) if (m.lit2T[j] >= 0 && m.lit2T[j] < R.lights.pay) m.lit2T[j] = Math.min(R.lights.pay, m.lit2T[j] + dt);
  const sl = m.P.slalom.u;
  for (let j = 0; j < 3; j++) { if (m.gateT[j] < 0 && sl >= R.slalom.at[j] - 1e-9) { m.gateT[j] = 0; if (m.step === "slalom") { m.sounds.gate++; ringNote(2 + j); } } if (m.gateT[j] >= 0 && m.gateT[j] < R.slalom.pay) m.gateT[j] = Math.min(R.slalom.pay, m.gateT[j] + dt); } up("loopT", R.loop.pay); up("swingT", R.bell.swingT); up("starT", R.stars.pay); up("landT", R.land.pay);
  if (m.sunT >= 0) m.sunT += dt;
  for (let j = 0; j < 4; j++) if (m.hoopT[j] >= 0 && m.hoopT[j] < R.hoops.pay) m.hoopT[j] = Math.min(R.hoops.pay, m.hoopT[j] + dt);
  for (let j = 0; j < 3; j++) if (m.cityT[j] >= 0 && m.cityT[j] < R.earth.pay) m.cityT[j] = Math.min(R.earth.pay, m.cityT[j] + dt);
  const sp = m.P.sparkles.u;
  for (let j = 0; j < 5; j++) { if (!m.spGot[j] && sp >= R.sparkles.at[j] - 1e-9) { m.spGot[j] = true; m.spT[j] = 0; if (m.step === "sparkles") { m.sounds.sparkle++; ringNote(1 + j); } } if (m.spT[j] >= 0 && m.spT[j] < R.sparkles.pay) m.spT[j] = Math.min(R.sparkles.pay, m.spT[j] + dt); }
  const su = shmJetStarU(), st = m.P.stars.u;
  for (let j = 0; j < su.length; j++) if (!m.starLit[j] && st >= su[j] - 1e-6 && (j > 0 || m.k.i >= SHJI.stars)) { m.starLit[j] = true; if (m.step === "stars") { m.sounds.star++; ringNote(2 + j); } }
  shmJetBody(m);
  if (sh.w && (sh.phase === "reentry" || sh.phase === "glide" || sh.phase === "final" || sh.phase === "rollout" || sh.phase === "stopped")) m.gone = true;
  shmJetCamFrame(m, dt);
  shmJetDraw(m);
}
// where the astronaut is (feet, raw) and how they are turned (the loop), from the act's state; the tools floating
function shmJetBody(m) {
  const i = m.k.fin ? SHJN : m.k.i, pay = m.k.phase === "pay", home = m.step === "home";
  const pk = (T) => pay ? smoothstep(0, 1, clamp(m.k.payT / T, 0, 1)) : 0;
  // (a glide in a step's payoff: over its last `share` of the payoff)
  const glide = (a, b, T, share) => m.astP.copy(a).lerp(b, pay ? smoothstep(0, 1, clamp((m.k.payT - T * (1 - share)) / (T * share), 0, 1)) : 0);
  if (home || m.atHome || i > SHJI.land) m.astP.copy(shjHome);
  else if (i === SHJI.clip) m.astP.copy(shjHome);
  else if (i === SHJI.go) m.astP.copy(shjHome).lerp(shjHover, pk(SHJ.go.pay));
  else if (i === SHJI.hoops) shmJetCurveAt("hoops", m.P.hoops.u, m.astP);
  else if (i === SHJI.wave) glide(shjHoopsEnd, shjWinAt, SHJ.wave.pay, 1 - SHJ.wave.waveT / SHJ.wave.pay);
  else if (i === SHJI.window) m.astP.copy(shjWinAt);
  else if (i === SHJI.pilot) glide(shjWinAt, shjToolsAt, SHJ.pilot.pay, 1 - SHJ.pilot.popT * 2 / SHJ.pilot.pay);
  else if (i === SHJI.tools || i === SHJI.loop) m.astP.copy(shjToolsAt);
  else if (i === SHJI.sparkles) shmJetCurveAt("sparkles", m.P.sparkles.u, m.astP);
  else if (i === SHJI.lights) m.astP.copy(shjSparkEnd);
  else if (i === SHJI.tail) shmJetCurveAt("tail", m.P.tail.u, m.astP);
  else if (i === SHJI.bell) m.astP.copy(shjFin);
  else if (i === SHJI.slalom) shmJetCurveAt("slalom", m.P.slalom.u, m.astP);
  else if (i === SHJI.earth || i === SHJI.stars || i === SHJI.comet) m.astP.copy(shjEarthAt);
  else if (i === SHJI.swoop) shmJetCurveAt("swoop", m.P.swoop.u, m.astP);
  else if (i === SHJI.land) m.astP.copy(shjLandFrom).lerp(shjHome, smoothstep(0, 1, m.land));
  // the loop: head over heels about their chest, once round by the end of its payoff
  m.loopA = i === SHJI.loop && !home ? 2 * Math.PI * (pay ? m.loop + (1 - m.loop) * pk(SHJ.loop.pay) : m.loop * 0.8) : 0;
  if (i === SHJI.loop && pay && m.k.payT >= SHJ.loop.pay - 1e-6) m.loopA = 0;
  // the tools not yet his float by; one carried, in the box, or flying to it is where it is
  for (let j = 0; j < 3; j++) if (!m.tlMoved[j] && !m.tlIn[j] && !m.tlSnap[j] && m.tlHeld !== j) shmJetToolHome(m, j, m.tlP[j]);
}
// the kit's displays for this frame (none in pieces, after the house or the end)
function shmJetDraw(m) {
  if (m.step === "home" || m.fin || state.exploding || !shActive()) { mkHide(); return; }
  m.kitWait = shmKitWait(m, SHJ.cam.settle);
  mkDraw(m, m.k, state.gameT || 0);
  mkSightShow(false);
}
// the harness's staging door: this flight's ride put at step n (1-based) -- never called by the game
function shmJetStage(n) {
  const m = sh.m;
  if (!m || m.key !== "jetride") return false;
  if (!shmKitStage("jetride", n, SHJ_STEPS)) return false;
  shmJetBody(sh.m);
  return true;
}
// THE HOUSE, at any step: the kit gone that frame; the astronaut put straight back home in the bay (never left outside);
// what floats out there left where it is (taken away once out of his picture)
function shmJetSkip(m) {
  mkHide();
  m.frameP = sh.P.clone();
  m.astP.copy(shjHome); m.atHome = true; m.loopA = 0; m.tlHeld = -1;
  for (const k of SHJ_PATHS) m.P[k].snapT = -1;
  m.step = "home"; m.skipT0 = m.t;
  m.dragHeld = false;
}
function shmJetDragMine(m) { return (!m.skipped && !m.given) || m.dragHeld; }
function shmJetCamW(m) { return !m.skipped && m.step !== "home" && !m.fin ? (state.touching ? shm.camW : 1) : 0; }
function shmJetAft(m) { return !m.skipped && m.step !== "home" && !m.fin; }
function shmJetHouseCalm(m) { return !m.given && m.step !== "home"; }
function shmJetCamHeld(m) { return !m.skipped && m.step !== "home" && !m.fin && !!state.touching; }
function shmJetDoors(m) { return Math.max(smoothstep(TUNE.shuttle.doorsAfter, TUNE.shuttle.doorsAfter + TUNE.shuttle.doorsT, sh.ot), smoothstep(0, SHJ.doorsT, m.T)); }
// (Q-44 j, the dock's) the world below not drawn under the act's camera in orbit
function shmJetWorld() { const m = sh.m; return !!(m && m.key === "jetride" && !state.exploding && sh.phase === "orbit" && m.step !== "home" && !m.fin && (shmAftView() || (!!state.viewChase && shm.camW > 0))); }

// ---- THE CAMERAS (the rescue's, A1): a step's framing measured ONCE as it begins, over everything it will move ---------
function shmJetCamPts(m, key) {
  shdCamN = 0;
  // (his orbiter's frame: the act's frame is it, as the act began -- his look is held through the act)
  const ball = (c, r) => shmDockCamBall(m, c, r), ch = SHJA.chest;
  const astro = (feet, r) => ball(shjC.copy(feet).add(shjE.set(0, ch, 0)), r || 1.3);
  const path = (k, r) => { for (let i = 0; i <= 8; i++) astro(shmJetCurveAt(k, i / 8, shjD), r || 1.2); };
  if (key === "clip") { astro(shjHome, 1.6); ball(shjHook, 0.9); }
  else if (key === "go") { astro(shjHome, 1.4); astro(shjHover, 1.4); }
  else if (key === "hoops") { path("hoops", 1.2); for (const r of SHJ.hoops.legs) astro(shmJetCurveAt("hoops", r, shjD), SHJ.hoops.hoopR + 0.3); }
  else if (key === "wave") { astro(shjHoopsEnd, 1.3); ball(shmJetPodAt(null, shjD), SHJ.wave.size + 0.4); astro(shjWinAt, 1.2); }
  else if (key === "window") { astro(shjWinAt, 1.2); for (const u of [0, 1]) ball(shmJetWinL(u, shjD), 0.6); astro(shjToolsAt, 1.0); }
  else if (key === "pilot") { astro(shjWinAt, 1.2); ball(shjPilot, SHJ.pilot.r); astro(shjToolsAt, 1.0); }
  else if (key === "lights") { astro(shjSparkEnd, 1.2); for (const p of SHJ.lights.at) ball(shjD.fromArray(p), 0.7); }
  else if (key === "slalom") { path("slalom", 1.2); }
  else if (key === "comet") { astro(shjEarthAt, 1.4); ball(shjComet, 1.6); }
  else if (key === "tools") { astro(shjToolsAt, 1.2); for (let i = 0; i < 3; i++) ball(shmJetToolHome(null, i, shjD), SHJ.tools.size + SHJ.tools.bob); ball(shjBox, 1.0); }
  else if (key === "loop") astro(shjToolsAt, SHJ.loop.ringR + 0.4);
  else if (key === "sparkles") path("sparkles", 1.3);
  else if (key === "tail") { path("tail", 1.2); ball(shjBell, 0.8); }
  else if (key === "bell") { astro(shjFin, 1.2); ball(shjBell, 0.9); astro(shjEarthAt, 1.0); }
  else if (key === "earth") { astro(shjEarthAt, 1.6); }
  else if (key === "stars") { astro(shjEarthAt, 1.4); for (const p of SHJ.stars.pts) ball(shjD.fromArray(p), 1.6); }
  else if (key === "swoop") { path("swoop", 1.2); astro(shmJetCurveAt("swoop", SHJ.swoop.legs[0], shjD), SHJ.hoops.hoopR + 0.3); }
  else if (key === "land") { astro(shjLandFrom, 1.6); astro(shjHome, 1.6); }
  else if (key === "sunrise") { astro(shjHome, SHJ.sunrise.frameR); }
  return shdCamPts.slice(0, shdCamN);
}
const shjRectN = { x0: 0, x1: 0, y0: 0, y1: 0 };
const shjFwd = new THREE.Vector3(), shjUp = new THREE.Vector3(), shjPos = new THREE.Vector3(), shjLook = new THREE.Vector3(), shjCamL0 = new THREE.Vector3();
function shmJetCamFrame(m, dt) {
  const chase = !!state.viewChase;
  if (m.step === "home" || m.fin) { m.cSnap = true; return; }
  const rp = shmRectPx(true), key = SHJ_STEPS[m.k.i], ckey = key + "/" + (chase ? 1 : 0) + "/" + innerWidth + "x" + innerHeight + "/" + Math.round(rp.x0) + "," + Math.round(rp.y0) + "," + Math.round(rp.x1) + "," + Math.round(rp.y1);
  if (ckey !== m.camKey) {
    m.camKey = ckey;
    if (shmCamCut()) m.cSnap = true;
    const V = SHJ.cam.views[key][chase ? 0 : 1], q = m.camQ;
    shjUp.set(0, 1, 0).applyQuaternion(q);
    const e = V[0] * DEG, az = V[1] * DEG;
    shjFwd.set(-Math.sin(az) * Math.cos(e), -Math.sin(e), -Math.cos(az) * Math.cos(e)).applyQuaternion(q);
    const r = shmResRect(); shjRectN.x0 = r.x0; shjRectN.x1 = r.x1; shjRectN.y0 = r.y0; shjRectN.y1 = r.y1;
    // (the sunrise: his orbiter in the lower part of the picture, the Earth's edge and the sky over it)
    if (key === "sunrise") shjRectN.y1 = shjRectN.y0 + (shjRectN.y1 - shjRectN.y0) * SHJ.sunrise.fitTop;
    let pts = shmJetCamPts(m, key);
    // (the Earth: the astronaut in the picture, the camera looking down past them `ahead` m on to the Earth)
    if (key === "earth") { const a = shjA.copy(shjEarthAt).add(shjE.set(0, SHJA.chest, 0)); shmActW(a, shjB, m); shjB.addScaledVector(shjFwd, SHJ.earth.ahead * shScale()); for (const [x, y, z] of [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]]) shmDockCamAdd(m, shjC.copy(a).add(shjD.set(x, y, z).multiplyScalar(1.2))); pts = shdCamPts.slice(0, shdCamN); }
    shmDockFit(shjFwd, shjUp, pts, shjRectN, shjPos, shjLook, SHJ.cam.passes, SHJ.cam.fill, SHJ.cam.near * shScale());
    const o = m.frameP || sh.P;
    m.tP.copy(shjPos).sub(o); m.tL.copy(shjLook).sub(o);
    // (v244, the reach) corrected until every target with its touch radius, its track and where it goes sit in the safe
    // rect. The cities are placed by the framed camera, so placed first (the fit then measures them), the fit made, and
    // placed again from the camera as fitted (seen, and clear of the orbiter and the astronaut from there) and fitted again
    if (key === "earth" && m.cP) m.cityW = shmJetCities(m) || m.cityW;
    mkReachFit(m, m.k, o, m.tP, m.tL, shjUp);
    if (key === "earth" && m.cP) { m.cityW = shmJetCities(m) || m.cityW; mkReachFit(m, m.k, o, m.tP, m.tL, shjUp); }
    if (!m.cP) { m.cP = m.tP.clone(); m.cL = m.tL.clone(); m.cSnap = false; }
    // (what the step's camera decides: where the cities lie on the Earth, where the sun will rise)
    if (key === "earth") m.cityW = shmJetCities(m) || m.cityW;
    if (key === "sunrise") m.sunBase = shmJetSunBase(m) || m.sunBase;
  }
  if (m.cSnap) { m.cP.copy(m.tP); m.cL.copy(m.tL); m.cSnap = false; }
  else if (!state.touching) { const k = 1 - Math.exp(-dt / (SHM.cam.ease * (m.camOff > SHJ.cam.settle ? 1 : MK.reach.tail))); m.cP.lerp(m.tP, k); m.cL.lerp(m.tL, k); }   // (v244: its last half metre quicker)
  m.camOff = Math.max(m.cP.distanceTo(m.tP), m.cL.distanceTo(m.tL)) / shScale();
  shmReachRefit(m, SHJ.cam.settle);
}
function shmJetChase(m, nose, out, what) { if (!m.cP) return out.set(0, 0, 0); return out.copy(what === "off" ? m.cP : m.cL); }
function shmJetSeat(m, dt) {
  if (!m.cP) shmJetCamFrame(m, dt);
  camera.position.copy(sh.P).add(m.cP);
  camera.up.set(0, 1, 0).applyQuaternion(m.camQ);
  camera.lookAt(shjCamL0.copy(sh.P).add(m.cL));
}

// ---- built once, on the act's own stream ---------------------------------------------------------------------------
function shmJetBandTex() {
  const c = document.createElement("canvas"); c.width = 16; c.height = 128;
  const g = c.getContext("2d"); if (!g) return null;
  const gr = g.createLinearGradient(0, 0, 0, 128);
  gr.addColorStop(0, "rgba(255,178,74,0)"); gr.addColorStop(0.42, "rgba(255,200,110,0.55)"); gr.addColorStop(0.5, "rgba(255,240,200,1)"); gr.addColorStop(0.58, "rgba(255,200,110,0.55)"); gr.addColorStop(1, "rgba(255,178,74,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 16, 128);
  return new THREE.CanvasTexture(c);
}
function shmJetEnsure() {
  return shmJetSeeded(() => {
    const B = {}, place = shdPlace, J = SHJ.jet, KJ = J.colors;
    // THE ASTRONAUT (the telescope's figure) in a group turned head over heels for the loop; the jetpack on their back
    // (its lamps and its flame), and a waving arm
    B.astro = new THREE.Group(); B.astro.name = "shmJetAstronaut"; B.astro.visible = false; scene.add(B.astro);
    B.body = new THREE.Mesh(shmResAstroGeo(), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: SHJA.glow })); B.body.name = "shmJetBody"; B.astro.add(B.body);
    B.jet = new THREE.Mesh(shmDockMerge([[place(new THREE.BoxGeometry(J.w, J.h, J.d), 0, J.y, -0.45 - J.d / 2), KJ.pack], [place(new THREE.BoxGeometry(J.w * 1.1, 0.1, J.d * 1.1), 0, J.y + J.h / 2, -0.45 - J.d / 2), KJ.rail]]), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x2a2e34 }));
    B.jet.name = "shmJetJetpack"; B.astro.add(B.jet);
    B.lampMat = new THREE.MeshBasicMaterial({ color: J.lampOff, fog: false });
    B.astro.add(new THREE.Mesh(shmDockMerge([-1, 1].map(sx => [place(new THREE.SphereGeometry(0.08, 8, 6), sx * J.w * 0.3, J.y + J.h / 2 - 0.12, -0.45 - J.d - 0.02), 0xffffff])), B.lampMat));
    B.flameMat = new THREE.MeshBasicMaterial({ color: KJ.flame, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    B.flame = new THREE.Mesh(place(new THREE.ConeGeometry(0.16, 1, 10, 1, true), 0, -0.5, 0, Math.PI), B.flameMat); B.flame.name = "shmJetFlame";
    B.flame.position.set(0, J.y - J.h / 2, -0.45 - J.d / 2); B.astro.add(B.flame);
    B.arm = new THREE.Group(); B.arm.name = "shmJetArm"; B.arm.position.set(-0.32, SHJA.h * 0.74, 0.02); B.astro.add(B.arm);
    B.arm.add(new THREE.Mesh(shmDockMerge([[place(new THREE.CylinderGeometry(0.1, 0.11, 0.62, 8), 0, 0.31, 0), SHJA.colors.suit], [place(new THREE.SphereGeometry(0.13, 8, 6), 0, 0.66, 0), SHJA.colors.suit]]), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: SHJA.glow })));
    B.arm.visible = false;
    // THE TETHER (a slack line of pieces from the hook to the waist) and its post, the hook (yellow, green once clipped)
    const T = SHJ.tether, sg = place(new THREE.CylinderGeometry(1, 1, 1, 6, 1, true), 0, 0.5, 0), tm = new THREE.MeshBasicMaterial({ color: T.color, fog: false });
    B.tether = new THREE.Group(); B.tether.name = "shmJetTether"; B.tether.visible = false; scene.add(B.tether);
    B.segs = []; for (let j = 0; j < T.segs; j++) { const o = new THREE.Mesh(sg, tm); B.tether.add(o); B.segs.push(o); }
    const PO = SHJ.post;
    B.post = new THREE.Mesh(place(new THREE.CylinderGeometry(0.12, 0.16, PO.h, 8), 0, PO.h / 2, 0), new THREE.MeshLambertMaterial({ color: PO.colors.post, emissive: 0x2a2006 })); B.post.name = "shmJetPost"; B.post.visible = false; scene.add(B.post);
    B.hookMat = new THREE.MeshLambertMaterial({ color: PO.colors.off, emissive: 0x2a2006 });
    B.hook = new THREE.Mesh(new THREE.TorusGeometry(PO.hook, 0.05, 6, 16), B.hookMat); B.hook.name = "shmJetHook"; B.hook.visible = false; scene.add(B.hook);
    // THE HOOPS (three on the way out, one on the swoop home)
    const hg = new THREE.TorusGeometry(SHJ.hoops.hoopR, 0.07, 8, 32);
    B.hoops = [0, 1, 2, 3].map(k => { const o = new THREE.Mesh(hg, new THREE.MeshBasicMaterial({ color: SHJ.hoops.color, fog: false, transparent: true })); o.name = "shmJetHoop" + k; o.visible = false; scene.add(o); return o; });
    // THE CAMERA POD (a little white box with a lens, a lamp and two small blue wings)
    const W = SHJ.wave, KW = W.colors, ps = W.size;
    B.pod = new THREE.Group(); B.pod.name = "shmJetPod"; B.pod.visible = false; scene.add(B.pod);
    B.pod.add(new THREE.Mesh(shmDockMerge([[new THREE.BoxGeometry(ps, ps * 0.75, ps * 0.8), KW.body], [place(new THREE.CylinderGeometry(ps * 0.24, ps * 0.28, ps * 0.3, 12), 0, 0, ps * 0.5, Math.PI / 2), KW.lens], [place(new THREE.BoxGeometry(ps * 0.7, 0.04, ps * 0.5), ps * 0.85, 0, 0), KW.wing], [place(new THREE.BoxGeometry(ps * 0.7, 0.04, ps * 0.5), -ps * 0.85, 0, 0), KW.wing]]), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x2a2e34 })));
    B.podLamp = new THREE.MeshBasicMaterial({ color: KW.lamp, fog: false });
    const pl = new THREE.Mesh(new THREE.SphereGeometry(ps * 0.13, 8, 6), B.podLamp); pl.position.set(ps * 0.3, ps * 0.42, ps * 0.2); B.pod.add(pl);
    // THE WINDOW'S DUST (a slab on the window from the wiped front to its far side) and its shine
    const WI = SHJ.window;
    B.win = new THREE.Group(); B.win.name = "shmJetWindow"; B.win.visible = false; scene.add(B.win);
    B.dust = new THREE.Mesh(place(new THREE.BoxGeometry(1, 0.05, WI.d), 0.5, 0, 0), new THREE.MeshLambertMaterial({ color: WI.dust, transparent: true, opacity: WI.dustOp, emissive: 0x1a160e })); B.dust.name = "shmJetDust"; B.win.add(B.dust);
    B.shine = glowSprite(WI.shine, 1, 0); B.shine.name = "shmJetShine"; B.shine.visible = false; scene.add(B.shine);
    // THE TOOLS (a wrench, a hammer, a torch) and THE TOOLBOX (open, a cyan rim)
    const TL = SHJ.tools, KT = TL.colors, z = TL.size;
    const tools = [
      [[place(new THREE.BoxGeometry(z * 0.16, z * 0.9, z * 0.1), 0, -z * 0.05, 0), KT.wrench], [place(new THREE.TorusGeometry(z * 0.17, z * 0.06, 6, 12), 0, z * 0.48, 0), KT.wrench]],
      [[place(new THREE.CylinderGeometry(z * 0.06, z * 0.06, z * 0.85, 8), 0, -z * 0.05, 0), KT.handle], [place(new THREE.BoxGeometry(z * 0.55, z * 0.22, z * 0.22), 0, z * 0.4, 0), KT.hammer]],
      [[place(new THREE.CylinderGeometry(z * 0.13, z * 0.13, z * 0.7, 10), 0, -z * 0.1, 0), KT.torch], [place(new THREE.CylinderGeometry(z * 0.2, z * 0.13, z * 0.2, 10), 0, z * 0.33, 0), KT.lamp]],
    ];
    B.tools = tools.map((p, k) => { const o = new THREE.Mesh(shmDockMerge(p), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x2a2e34 })); o.name = "shmJetTool" + k; o.visible = false; scene.add(o); return o; });
    const bs = TL.boxSize;
    B.box = new THREE.Mesh(shmDockMerge([[place(new THREE.BoxGeometry(bs[0], 0.08, bs[2]), 0, -bs[1] / 2, 0), KT.box], [place(new THREE.BoxGeometry(bs[0], bs[1], 0.08), 0, 0, -bs[2] / 2), KT.box], [place(new THREE.BoxGeometry(bs[0], bs[1], 0.08), 0, 0, bs[2] / 2), KT.box],
      [place(new THREE.BoxGeometry(0.08, bs[1], bs[2]), -bs[0] / 2, 0, 0), KT.box], [place(new THREE.BoxGeometry(0.08, bs[1], bs[2]), bs[0] / 2, 0, 0), KT.box], [place(new THREE.BoxGeometry(bs[0] + 0.1, 0.06, 0.1), 0, bs[1] / 2, -bs[2] / 2), KT.rim], [place(new THREE.BoxGeometry(bs[0] + 0.1, 0.06, 0.1), 0, bs[1] / 2, bs[2] / 2), KT.rim]]),
      new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x2a1010 }));
    B.box.name = "shmJetToolbox"; B.box.visible = false; scene.add(B.box);
    // THE SPARKLES, THE STARS (their line's pieces), THE CITIES, THE SUN, its band and the glint
    B.sparks = [0, 1, 2, 3, 4].map(k => { const o = glowSprite(SHJ.sparkles.color, 1, 1); o.name = "shmJetSparkle" + k; o.visible = false; o.renderOrder = 4; scene.add(o); return o; });
    B.stars = SHJ.stars.pts.map((_, k) => { const o = glowSprite(SHJ.stars.color, 1, 1); o.name = "shmJetStar" + k; o.visible = false; o.renderOrder = 4; scene.add(o); return o; });
    const lm = new THREE.MeshBasicMaterial({ color: SHJ.stars.lineColor, fog: false });
    B.lines = []; for (let k = 0; k < SHJ.stars.lines; k++) { const o = new THREE.Mesh(sg, lm); o.name = "shmJetLine" + k; o.visible = false; scene.add(o); B.lines.push(o); }
    B.cities = [0, 1, 2].map(k => { const o = glowSprite(SHJ.earth.colors.dim, 1, 1); o.name = "shmJetCity" + k; o.visible = false; o.renderOrder = 4; scene.add(o); return o; });
    B.sun = glowSprite(SHJ.sunrise.colors.sun, 1, 1); B.sun.name = "shmJetSun"; B.sun.visible = false; scene.add(B.sun);
    B.glint = glowSprite(SHJ.sunrise.colors.glint, 1, 1); B.glint.name = "shmJetGlint"; B.glint.visible = false; B.glint.renderOrder = 4; scene.add(B.glint);
    const bt = shmJetBandTex();
    B.bandMat = new THREE.MeshBasicMaterial({ map: bt, color: bt ? 0xffffff : SHJ.sunrise.colors.band, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    B.band = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), B.bandMat); B.band.name = "shmJetBand"; B.band.visible = false; scene.add(B.band);
    // THE BELL on the fin (a bracket, the bell swinging under it, its clapper) and THE LANDING RING on the bay floor
    const BE = SHJ.bell, KB = BE.colors;
    B.bell = new THREE.Group(); B.bell.name = "shmJetBell"; B.bell.visible = false; scene.add(B.bell);
    B.bell.add(new THREE.Mesh(place(new THREE.BoxGeometry(0.5, 0.08, 0.12), -0.22, BE.h * 0.55, 0), new THREE.MeshLambertMaterial({ color: KB.bracket })));
    B.bellSwing = new THREE.Group(); B.bellSwing.position.y = BE.h * 0.5; B.bell.add(B.bellSwing);
    B.bellSwing.add(new THREE.Mesh(shmDockMerge([[place(new THREE.CylinderGeometry(BE.r * 0.35, BE.r, BE.h, 14, 1, false), 0, -BE.h / 2, 0), KB.bell], [place(new THREE.TorusGeometry(BE.r, 0.04, 6, 16), 0, -BE.h, 0, Math.PI / 2), KB.bell], [place(new THREE.SphereGeometry(BE.r * 0.28, 8, 6), 0, -BE.h - 0.08, 0), KB.clapper]]), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x3a2c06 })));
    const LA = SHJ.land;
    B.ringMat = new THREE.MeshBasicMaterial({ color: LA.colors.off, fog: false });
    B.spot = new THREE.Mesh(place(new THREE.TorusGeometry(LA.ringR, 0.06, 6, 24), 0, 0.03, 0, Math.PI / 2), B.ringMat); B.spot.name = "shmJetSpot"; B.spot.visible = false; scene.add(B.spot);
    // THE PILOT at the window (a helmet, its gold visor, a waving glove), THE WING LIGHTS, THE SLALOM'S BUOYS, THE COMET
    const PI = SHJ.pilot, KP = PI.colors, hd = PI.head;
    B.pilot = new THREE.Group(); B.pilot.name = "shmJetPilot"; B.pilot.visible = false; scene.add(B.pilot);
    B.pilot.add(new THREE.Mesh(shmDockMerge([[new THREE.SphereGeometry(hd, 14, 10), KP.helmet], [place(new THREE.SphereGeometry(hd * 0.78, 12, 8, 0, Math.PI * 2, Math.PI * 0.3, Math.PI * 0.35), 0, 0, hd * 0.28), KP.visor]]), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x3a3c40 })));
    B.glove = new THREE.Group(); B.glove.position.set(hd * 1.1, -hd * 0.4, 0); B.pilot.add(B.glove);
    B.glove.add(new THREE.Mesh(shmDockMerge([[place(new THREE.CylinderGeometry(hd * 0.2, hd * 0.22, hd * 1.2, 8), 0, hd * 0.6, 0), KP.glove], [place(new THREE.SphereGeometry(hd * 0.3, 8, 6), 0, hd * 1.25, 0), KP.glove]]), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x3a3c40 })));
    const LI = SHJ.lights;
    B.lamps = LI.at.map((_, k) => { const o = new THREE.Mesh(new THREE.SphereGeometry(LI.size, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: LI.colors.off, fog: false })); o.name = "shmJetLamp" + k; o.visible = false; scene.add(o); return o; });
    B.lampGlow = LI.at.map((_, k) => { const o = glowSprite(LI.colors.on, 1, 1); o.name = "shmJetLampGlow" + k; o.visible = false; o.renderOrder = 4; scene.add(o); return o; });
    B.gates = SHJ.slalom.at.map((_, k) => { const o = glowSprite(SHJ.slalom.color, 1, 1); o.name = "shmJetBuoy" + k; o.visible = false; o.renderOrder = 4; scene.add(o); return o; });
    const CO = SHJ.comet;
    B.comet = glowSprite(CO.colors.head, 1, 1); B.comet.name = "shmJetComet"; B.comet.visible = false; B.comet.renderOrder = 4; scene.add(B.comet);
    B.cometTail = new THREE.Mesh(place(new THREE.ConeGeometry(0.5, 1, 10, 1, true), 0, 0.5, 0), new THREE.MeshBasicMaterial({ color: CO.colors.tail, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide }));
    B.cometTail.name = "shmJetCometTail"; B.cometTail.visible = false; scene.add(B.cometTail);
    B.col = { tmp: new THREE.Color(), dim: new THREE.Color(SHJ.earth.colors.dim), lit: new THREE.Color(SHJ.earth.colors.lit), lampOff: new THREE.Color(J.lampOff), lampOn: new THREE.Color(J.lampOn) };
    // what of it the leave matrix asks after (name, thing)
    B.things = [["astronaut", B.astro], ["tether", B.tether], ["post", B.post], ["hook", B.hook], ...B.hoops.map((o, k) => ["hoop" + k, o]), ["pod", B.pod], ["window", B.win], ["shine", B.shine],
                ...B.tools.map((o, k) => ["tool" + k, o]), ["toolbox", B.box], ...B.sparks.map((o, k) => ["sparkle" + k, o]), ...B.stars.map((o, k) => ["star" + k, o]), ...B.lines.map((o, k) => ["line" + k, o]),
                ...B.cities.map((o, k) => ["city" + k, o]), ["sun", B.sun], ["glint", B.glint], ["band", B.band], ["bell", B.bell], ["spot", B.spot],
                ["pilot", B.pilot], ...B.lamps.map((o, k) => ["lamp" + k, o]), ...B.lampGlow.map((o, k) => ["lampGlow" + k, o]), ...B.gates.map((o, k) => ["buoy" + k, o]), ["comet", B.comet], ["cometTail", B.cometTail]];
    return B;
  });
}
// every frame, in pieces too
const shjYawQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI), shjTa = new THREE.Vector3(), shjTb = new THREE.Vector3(), shjTc = new THREE.Vector3();
// (its own scratch: the callers hold their points in the pose's shjT* vectors)
const shjLn = new THREE.Vector3();
function shmJetLine(o, a, b, r) { const L = a.distanceTo(b); shjLn.copy(b).sub(a); o.position.copy(a); o.quaternion.setFromUnitVectors(shmUp, L > 1e-9 ? shjLn.multiplyScalar(1 / L) : shmUp); o.scale.set(r, Math.max(1e-3, L), r); }
function shmJetPose(m, g, seat) {
  const B = shm.built && shm.built.jetride;
  if (!B) return;
  const pieces = !!state.exploding, s = shScale(), t = state.gameT || 0;
  if (pieces && m) mkHide();
  const live = !!m && !pieces && !m.gone, i = m && m.k ? (m.k.fin ? SHJN : m.k.i) : -1, inPay = !!m && !!m.k && m.k.phase === "pay", home = !!m && m.step === "home";
  const bay = live && !seat && sh.doors > SHM.doorHide;
  // (the house: what floats out there is taken away once out of his picture)
  if (live && !m.away && m.skipped && m.t - (m.skipT0 || 0) > SHJ.vanish.after) {
    camera.updateMatrixWorld();
    const q = shmShipW(shmJetPodAt(m, shjTa), shjTb).project(camera), N = SHJ.vanish.ndc;
    if (q.z >= 1 || Math.abs(q.x) > N || Math.abs(q.y) > N) m.away = true;
  }
  const out = live && !m.away && !home && !m.fin;
  // THE ASTRONAUT (with him in the bay or out on the tether; never in pieces; never without the tether)
  B.astro.visible = B.tether.visible = B.post.visible = B.hook.visible = bay;
  if (bay) {
    shmShipW(m.astP, B.astro.position); B.astro.scale.setScalar(s);
    B.astro.quaternion.copy(sh.Q).multiply(shjYawQ);
    if (m.loopA) { B.astro.quaternion.multiply(shjQ.setFromAxisAngle(shjX, m.loopA)); shjTc.set(0, SHJA.chest, 0).applyQuaternion(B.astro.quaternion).multiplyScalar(s); shmShipW(shjTa.copy(m.astP).add(shjE.set(0, SHJA.chest, 0)), shjTb); B.astro.position.copy(shjTb).sub(shjTc); }
    const on = m.lit && !m.atHome && !home;
    B.lampMat.color.copy(on ? B.col.lampOn : B.col.lampOff);
    B.flame.visible = on; if (on) B.flame.scale.set(1, SHJ.jet.flame[0] + (SHJ.jet.flame[1] - SHJ.jet.flame[0]) * (0.5 + 0.5 * Math.sin(t * SHJ.jet.flameRate)), 1);
    // (the wave: the arm up and swinging over the first part of the wave's payoff)
    const wv = i === SHJI.wave && inPay && m.waveT >= 0 && m.waveT < SHJ.wave.waveT;
    B.arm.visible = wv; if (wv) B.arm.rotation.z = -2.4 + 0.5 * Math.sin(m.waveT * SHJ.wave.rate);
    // the tether: from the hook, bowed up, to the waist
    shmShipW(shjHook, shjTa); B.astro.updateMatrixWorld(true); shjTb.set(0, SHJA.waist, 0).applyMatrix4(B.astro.matrixWorld);
    const L = shjTa.distanceTo(shjTb), n = B.segs.length; shjTc.copy(shjTa).add(shjTb).multiplyScalar(0.5).add(shjE.set(0, 1, 0).applyQuaternion(sh.Q).multiplyScalar(L * SHJ.tether.sag * 2));
    let prev = shjD.copy(shjTa);
    for (let j = 0; j < n; j++) { const u = (j + 1) / n, k = 1 - u; const p = shjF.copy(shjTa).multiplyScalar(k * k).addScaledVector(shjTc, 2 * k * u).addScaledVector(shjTb, u * u); shmJetLine(B.segs[j], prev, p, SHJ.tether.r * s); prev = shjC.copy(p); }
    B.post.scale.setScalar(s); shmShipW(shjE.fromArray(SHJ.post.at), B.post.position); B.post.quaternion.copy(sh.Q);
    B.hook.scale.setScalar(s); shmShipW(shjHook, B.hook.position); B.hook.quaternion.copy(sh.Q);
    B.hookMat.color.setHex(m.clip ? SHJ.post.colors.on : SHJ.post.colors.off);
  }
  // THE HOOPS: the hoops' step's three and the swoop's one, each waiting until it is passed (collected: gone at once)
  for (let j = 0; j < 4; j++) {
    const o = B.hoops[j], key = j < 3 ? "hoops" : "swoop", u = j < 3 ? SHJ.hoops.legs[j] : SHJ.swoop.legs[0];
    const hp = bay && out && (j < 3 ? i >= SHJI.hoops && i <= SHJI.wave : i === SHJI.swoop);
    o.visible = hp;
    if (!hp) continue;
    shmJetPathW(key, u, o.position);
    shjTb.copy(shmJetCurveAt(key, Math.min(1, u + 0.02), shjTa)).sub(shmJetCurveAt(key, Math.max(0, u - 0.02), shjC)).normalize();
    o.quaternion.copy(sh.Q).multiply(shjQ.setFromUnitVectors(shjZ, shjTb));
    // (passed: collected, gone at once with its ring -- seen side-on a ring is a line through whoever is inside it)
    if (m.hoopT[j] >= 0) { o.visible = false; continue; }
    o.scale.setScalar(s); o.material.opacity = 0.85 * shmJetNear(m, key, u);
  }
  // THE POD (the whole act, bobbing), its lamp green once waved at
  B.pod.visible = live && !m.away && !m.fin;
  if (B.pod.visible) { B.pod.scale.setScalar(s); shmShipW(shmJetPodAt(m, shjTa), B.pod.position); B.pod.quaternion.copy(sh.Q).multiply(shjQ.setFromAxisAngle(shjY, 0.6 + 0.2 * Math.sin(m.t * 0.7))); B.podLamp.color.setHex(m.waved && Math.sin(t * 9) > -0.3 ? SHJ.wave.colors.lampOn : SHJ.wave.colors.lamp); }
  // THE WINDOW's dust (till wiped) and its shine
  B.win.visible = bay && out && m.wipe < 1;
  if (B.win.visible) { B.win.scale.setScalar(s); shmShipW(shmJetWinL(0, shjTa), B.win.position); B.win.quaternion.copy(sh.Q).multiply(shjWinQ); B.dust.position.x = SHJ.window.w * m.wipe; B.dust.scale.x = Math.max(1e-3, SHJ.window.w * (1 - m.wipe)); }
  const sn = bay && m.shineT >= 0 && m.shineT < SHJ.window.pay;
  B.shine.visible = sn;
  if (sn) { const u = m.shineT / SHJ.window.pay, w = shmShipW(shjWinMid, shjTa); B.shine.position.copy(w); B.shine.scale.setScalar(shmPxSize(w, SHJ.window.shinePx * (0.6 + 0.6 * Math.sin(Math.PI * u)))); B.shine.material.opacity = 1 - u; }
  // THE TOOLS (floating; carried; flying to the box; in it) and THE TOOLBOX (with him in the bay)
  B.box.visible = bay;
  if (bay) { B.box.scale.setScalar(s); shmShipW(shjBox, B.box.position); B.box.quaternion.copy(sh.Q); }
  for (let j = 0; j < 3; j++) {
    const o = B.tools[j], on = live && (m.tlIn[j] ? bay : !home && !m.away && !m.fin);
    o.visible = on;
    if (on) { o.scale.setScalar(s * (m.tlHeld >= 0 && m.tlHeld !== j ? 0.85 : 1)); shmShipW(shmJetToolDrawn(m, j, shjTa), o.position); o.quaternion.copy(sh.Q).multiply(m.tlIn[j] ? shmJetToolLie(shjQ) : shjQ.setFromAxisAngle(shjZ, 0.5 * Math.sin(m.t * 0.9 + j))); }
  }
  // THE SPARKLES (their step: waiting along the way, each popping as it is passed)
  for (let j = 0; j < 5; j++) {
    const o = B.sparks[j], on = bay && out && i === SHJI.sparkles && (!m.spGot[j] || m.spT[j] < SHJ.sparkles.pay);
    o.visible = on;
    if (on) { const w = shmShipW(shmJetCurveAt("sparkles", SHJ.sparkles.at[j], shjTb).add(shjE.set(0, SHJ.sparkles.over, 0)), shjTa); o.position.copy(w); const pop = m.spGot[j] ? m.spT[j] / SHJ.sparkles.pay : 0; o.scale.setScalar(shmPxSize(w, SHJ.sparkles.size * (1 + 0.15 * Math.sin(t * 6 + j)) * (1 + SHJ.sparkles.popGrow * pop))); o.material.opacity = 1 - pop; }
  }
  // THE BELL (on the fin, the whole act: swinging after each ding)
  B.bell.visible = bay;
  if (bay) { B.bell.scale.setScalar(s); shmShipW(shjBell, B.bell.position); B.bell.quaternion.copy(sh.Q); B.bellSwing.rotation.z = m.swingT >= 0 && m.swingT < SHJ.bell.swingT ? SHJ.bell.swing * DEG * Math.sin(m.swingT / SHJ.bell.swingT * Math.PI * 3) * (1 - m.swingT / SHJ.bell.swingT) : 0; }
  // THE CITIES (from his look down at the Earth to the end): dim, then lit gold
  for (let j = 0; j < 3; j++) {
    const o = B.cities[j], on = live && !home && !m.away && !!m.cityW && i >= SHJI.earth && i <= SHJI.stars;
    o.visible = on;
    if (on) { const w = shjTa.copy(sh.P).add(m.cityW[j]); o.position.copy(w); const L = m.city[j], u = L ? clamp(m.cityT[j] / SHJ.earth.pay, 0, 1) : 0; o.scale.setScalar(shmPxSize(w, (L ? SHJ.earth.lit : SHJ.earth.size) * (1 + (L ? 0.5 * Math.sin(Math.PI * u) : 0.12 * Math.sin(t * 5 + j))))); o.material.color.copy(L ? B.col.lit : B.col.dim); }
  }
  // THE STARS (their step and its payoff) and the line drawn through them up to where it is
  const sOn = bay && out && i === SHJI.stars;
  for (let j = 0; j < B.stars.length; j++) {
    const o = B.stars[j]; o.visible = sOn;
    if (sOn) { const w = shmShipW(shjTa.fromArray(SHJ.stars.pts[j]), shjTb); o.position.copy(w); const glow = m.starT >= 0 ? 1 + 0.4 * Math.sin(Math.PI * m.starT / SHJ.stars.pay) : 1; o.scale.setScalar(shmPxSize(w, (m.starLit[j] ? SHJ.stars.lit : SHJ.stars.size) * glow)); o.material.opacity = m.starLit[j] ? 1 : 0.55; }
  }
  { const n = B.lines.length, u1 = sOn ? m.P.stars.u : 0;
    for (let j = 0; j < n; j++) { const a = j / n * u1, b = (j + 1) / n * u1, o = B.lines[j]; o.visible = sOn && u1 > 1e-3; if (o.visible) shmJetLine(o, shmJetPathW("stars", a, shjTa), shmJetPathW("stars", b, shjTb).clone(), SHJ.stars.line * s); } }
  // THE PILOT (from his tap to the end, at the window's glass; popping up, then waving)
  B.pilot.visible = bay && m.pilot && m.pilotT >= 0;
  if (B.pilot.visible) {
    const P = SHJ.pilot, u = smoothstep(0, 1, clamp(m.pilotT / P.popT, 0, 1));
    B.pilot.scale.setScalar(s * Math.max(1e-3, u)); shmShipW(shjPilot, B.pilot.position); B.pilot.quaternion.copy(sh.Q).multiply(shjWinQ).multiply(shjQ.setFromAxisAngle(shjX, -Math.PI / 2));
    B.glove.rotation.z = -0.4 + 0.5 * Math.sin(t * P.rate);
  }
  // THE WING LIGHTS (from their step to the end: dim, then lit green, a glow blinking)
  for (let j = 0; j < 3; j++) {
    const o = B.lamps[j], gl = B.lampGlow[j], on = bay && i >= SHJI.lights;
    o.visible = on; gl.visible = on && m.lit2[j];
    if (!on) continue;
    o.scale.setScalar(s); shmShipW(shjE.fromArray(SHJ.lights.at[j]), o.position); o.quaternion.copy(sh.Q); o.material.color.setHex(m.lit2[j] ? SHJ.lights.colors.on : SHJ.lights.colors.off);
    if (gl.visible) { gl.position.copy(o.position); const u = clamp(m.lit2T[j] / SHJ.lights.pay, 0, 1); gl.scale.setScalar(shmPxSize(o.position, SHJ.lights.glow * (0.8 + 0.4 * Math.abs(Math.sin(t * 4 + j)) + 0.8 * (1 - u)))); }
  }
  // THE SLALOM'S BUOYS (its step: glowing, swelling as they are passed)
  for (let j = 0; j < 3; j++) {
    const o = B.gates[j], on = bay && out && i === SHJI.slalom;
    o.visible = on;
    if (on) { const w = shmJetPathW("slalom", SHJ.slalom.at[j], shjTa); o.position.copy(w); const p = m.gateT[j] >= 0 ? clamp(m.gateT[j] / SHJ.slalom.pay, 0, 1) : 0; o.scale.setScalar(shmPxSize(w, SHJ.slalom.size * (1 + 0.15 * Math.sin(t * 5 + j)) * (1 + 0.8 * Math.sin(Math.PI * p)))); o.material.opacity = (m.gateT[j] >= 0 ? 0.55 : 1) * shmJetNear(m, "slalom", SHJ.slalom.at[j]); }
  }
  // THE COMET (its step and its payoff: waiting over him, then zooming away, its tail stretching)
  const cOn = live && !home && !m.away && i === SHJI.comet && !(m.cometT >= SHJ.comet.pay);
  B.comet.visible = B.cometTail.visible = cOn;
  if (cOn) {
    const C = SHJ.comet, w = shmShipW(shmJetCometAt(m, shjTa), shjTb), u = m.cometT >= 0 ? clamp(m.cometT / C.pay, 0, 1) : 0;
    B.comet.position.copy(w); B.comet.scale.setScalar(shmPxSize(w, C.size * (1 + 0.12 * Math.sin(t * 6)))); B.comet.material.opacity = 1 - u * u;
    const L = (C.tail[0] + (C.tail[1] - C.tail[0]) * u) * s; B.cometTail.position.copy(w); B.cometTail.quaternion.setFromUnitVectors(shmUp, shjTc.copy(shjCometDir).applyQuaternion(sh.Q).negate()); B.cometTail.scale.set(s * 0.6, L, s * 0.6); B.cometTail.material.opacity = 0.55 * (1 - u * u);
  }
  // THE LANDING RING (with him in the bay): green once down
  B.spot.visible = bay;
  if (bay) { B.spot.scale.setScalar(s); shmShipW(shjHome, B.spot.position); B.spot.quaternion.copy(sh.Q); B.ringMat.color.setHex(m.atHome && i >= SHJI.land ? SHJ.land.colors.on : SHJ.land.colors.off); }
  // THE SUNRISE: the glint on the Earth's edge (its step), the sun rising and the band spreading (its payoff, and on)
  const SU = SHJ.sunrise, sb = live && !home && !!m.sunBase && i >= SHJI.sunrise;
  B.glint.visible = sb && !m.sun;
  if (B.glint.visible) { const w = shmJetSunW(m, SU.glintEl, SU.dist, shjTa); B.glint.position.copy(w); B.glint.scale.setScalar(shmPxSize(w, SU.glint * (1 + 0.25 * Math.sin(t * 5)))); }
  const rs = sb && m.sun && m.sunT >= 0;
  B.sun.visible = B.band.visible = rs;
  if (rs) {
    const u = clamp(m.sunT / SU.pay, 0, 1), el = SU.from + (SU.rise - SU.from) * smoothstep(0, 1, u), w = shmJetSunW(m, el, SU.dist, shjTa);
    B.sun.position.copy(w); B.sun.scale.setScalar(shmPxSize(w, SU.sun * (0.7 + 0.3 * u)));
    shmJetSunW(m, 0, SU.dist * 0.97, shjTb); B.band.position.copy(shjTb); B.band.quaternion.copy(camera.quaternion);
    B.band.scale.set(SU.band[0] * (0.3 + 0.7 * smoothstep(0, 1, u)), SU.band[1], 1); B.bandMat.opacity = 0.85 * smoothstep(0, 0.5, u);
  }
}
function shmJetReset() {
  const B = shm.built && shm.built.jetride;
  mkHide();
  if (!B) return;
  for (const [, o] of B.things) o.visible = false;
}
shmRegister("jetride", {
  start: shmJetStart, frame: shmJetFrame, skip: shmJetSkip, reset: shmJetReset, pose: shmJetPose, cam: shmJetCamW,
  aft: shmJetAft, dragMine: shmJetDragMine, ensure: shmJetEnsure, chase: shmJetChase, seat: shmJetSeat,
  houseCalm: shmJetHouseCalm, camHeld: shmJetCamHeld, doors: shmJetDoors,
  // (v247) its card: the astronaut, big, flying a dotted loop-the-loop through two hoops of light over the bay, a star
  card: '<svg viewBox="0 0 220 160"><path d="M196 12 L199 19 L206 22 L199 25 L196 32 L193 25 L186 22 L193 19 Z" fill="#fff4d0"/><circle cx="24" cy="24" r="2.5" fill="#fff4d0"/><circle cx="206" cy="96" r="2.5" fill="#fff4d0"/><circle cx="120" cy="10" r="2.5" fill="#fff4d0"/><path d="M8 156 L56 132 L164 132 L212 156 Z" fill="#1f2328"/><path d="M8 156 L2 126 L48 120 L56 132 Z M212 156 L218 126 L172 120 L164 132 Z" fill="#f2f4f7" stroke="#23282f" stroke-width="3" stroke-linejoin="round"/><path d="M30 126 Q20 40 96 34 Q170 28 172 80 Q172 116 128 108" fill="none" stroke="#5ff1ff" stroke-width="5" stroke-linecap="round" stroke-dasharray="2 11"/><ellipse cx="38" cy="80" rx="11" ry="25" fill="none" stroke="#5ff1ff" stroke-width="6"/><ellipse cx="170" cy="74" rx="11" ry="25" fill="none" stroke="#5ff1ff" stroke-width="6"/><g transform="translate(104 60) rotate(-24) scale(1.6)"><rect x="-20" y="-10" width="13" height="28" rx="4" fill="#cfd6df" stroke="#23282f" stroke-width="3"/><path d="M-18 18 L-13 34 L-8 18 Z" fill="#ffa040" stroke="#ff7a1a" stroke-width="2" stroke-linejoin="round"/><rect x="-9" y="17" width="8" height="15" rx="3" fill="#f2f4f7" stroke="#23282f" stroke-width="3"/><rect x="2" y="17" width="8" height="15" rx="3" fill="#f2f4f7" stroke="#23282f" stroke-width="3"/><rect x="-11" y="-6" width="23" height="27" rx="8" fill="#f2f4f7" stroke="#23282f" stroke-width="3"/><path d="M6 -2 L20 -16" fill="none" stroke="#23282f" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 -2 L20 -16" fill="none" stroke="#f2f4f7" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="1" cy="-17" r="13" fill="#f2f4f7" stroke="#23282f" stroke-width="3"/><rect x="0" y="-24" width="13" height="12" rx="5" fill="#d4a72c" stroke="#23282f" stroke-width="2"/></g></svg>',
});

// ===========================================================================================================
// THE BIG FLIGHT (v244): the parent's "3 or 4 different acts chained with a short steering leg between them, plus a 'big
// flight' card choosing acts he did not do last time" (QUEUE 1). A CARD, not a mission: no act is forked. Each act begins
// through its own entry (shmStartAct: its spec's start, as its own card's flight begins it), plays exactly as on its own
// card, its own payoff and all, and is over when its kit is (m.k.fin, m.fin). The flight's own run (shb) goes on between:
//   THE PICK    `acts` (TUNE big: three, about five minutes competent) of the rotation's cycle (`order`), from where the last
//               flight stopped (lp.bigNext, moved one on as each act is DONE: a relaunch keeps it). Two of every three new
//               each flight, and every act comes round. The satellite flies first whenever it is one of them: its own hold
//               opens the bay doors, so it begins as orbit begins, the doors shut, exactly as on its card.
//   THE LEG     (between acts; the act just over is still sh.m -- its leftovers drawn as after its own card's end, his drag
//               the ship's again) a rail laid as the act ends: from his ship along its nose, an S over to one side and in
//               along the orbit's own way (his look home at its end), `len` m; a hoop of light round the next act's picture near its end, glowing dots along it and the kit's own track cue
//               (chevrons) to the hoop. He flies it with the orbit's own drag (drag up = nose up): his nose on the way ahead
//               is speed; his finger down, faster; lifted, the ship turns itself to the way and coasts slower; never slower
//               than `min`, so nothing he does stops it and nothing fails. Here his drag IS the flight control (the parent's
//               brief): the chase camera follows his ship as it always does in orbit, his ship in the middle of it. The
//               help's clock runs from his last flying of it (t1: the hoop pulses harder).
//   ARRIVAL     through the hoop: a chime, the hoop bursts outward, the ship coasts to rest and levels its nose; the act just
//               over is reset (its spec's reset: nothing of it left drawn) and the next one begins (its spec's start).
//   THE FINAL   after the last act's own payoff: a big gold star in the top of his picture with the flight's act pictures
//               round it; one tap (its ring round the whole star; the help's last rung taps it with him). The pictures pop
//               into stars, lines join them, a chord and a flash: the flight's one hero. The constellation stays in his sky.
// Between acts the STRIP is the kit's own, bigger (TUNE big.strip): the flight's acts as pictures and the final star, the
// current one lit, each done one stamped (each act's own strip is up while it plays). The kit is held up between acts
// (mk.keep: an act that is over hides the kit every frame) and let go by every way out (shmBigOff: the house, a reset, in
// pieces). His drag never turns the ship during an act (each act's own law); in the arrival and the final the ship's look
// is held (shmBigDragMine) and in the final the camera holds still under his finger. The house works everywhere, as ever
// (shmSkip), and leaves nothing. A relaunch with the card chosen flies a FRESH big flight from where the rotation stands
// (no act restores mid-way either). Built once, on its own stream (shmBigRnd): the page's stream never moves.
// ===========================================================================================================
const SHB = SHM.big, SHB_KEY = "big", SHBL = SHB.leg, SHBF = SHB.final;
let shmBigSeed = 244244;
function shmBigRnd() { shmBigSeed = (shmBigSeed * 1664525 + 1013904223) >>> 0; return shmBigSeed / 4294967296; }
function shmBigSeeded(fn) { const R = Math.random; Math.random = shmBigRnd; try { return fn(); } finally { Math.random = R; } }
const shb = { on: false, acts: [], j: 0, ph: "", k: null, T: 0, p0: 0, doneN: 0, leg: null, fin: null, built: null, sounds: null, texN: 0, clr: null, old: null };
const shbA = new THREE.Vector3(), shbB = new THREE.Vector3(), shbC = new THREE.Vector3(), shbD = new THREE.Vector3(), shbE = new THREE.Vector3(), shbF = new THREE.Vector3();
const shbZ = new THREE.Vector3(0, 0, 1), shbY = new THREE.Vector3(0, 1, 0), shbM = new THREE.Matrix4(), shbQI = new THREE.Quaternion(), shbS = new THREE.Vector3(), shbPx = { x: 0, y: 0 };

// ---- the pictures (no text): each act's (the strip, the hoop's picture), the final star's, the card ---------------------
const SHB_ICON = {
  satellite: SHM_ICON.wings,
  dock: '<svg viewBox="0 0 40 40"><path d="M2 7 L11 9 V16 L2 18 Z M2 22 L11 24 V31 L2 33 Z M38 7 L29 9 V16 L38 18 Z M38 22 L29 24 V31 L38 33 Z" fill="#d4a72c" stroke="#8a6a12" stroke-width="1.2"/><path d="M11 20 H29" stroke="#9aa2ad" stroke-width="3"/><rect x="13" y="13" width="14" height="13" rx="5" fill="#cfd6df" stroke="#23282f" stroke-width="1.6"/><circle cx="17" cy="19.5" r="1.7" fill="#ffd23e"/><circle cx="23" cy="19.5" r="1.7" fill="#ffd23e"/><rect x="17" y="26" width="6" height="5" fill="#9aa2ad" stroke="#23282f" stroke-width="1.2"/><ellipse cx="20" cy="34" rx="6.5" ry="2.4" fill="none" stroke="#ff7a1a" stroke-width="2.6"/></svg>',
  telescope: '<svg viewBox="0 0 40 40"><g transform="rotate(-35 20 21)"><rect x="1" y="14" width="9" height="13" fill="#2b4fb0" stroke="#5ff1ff" stroke-width="1.2"/><rect x="30" y="14" width="9" height="13" fill="#2b4fb0" stroke="#5ff1ff" stroke-width="1.2"/><rect x="12" y="7" width="16" height="27" rx="2" fill="#c9ced6" stroke="#23282f" stroke-width="1.6"/><rect x="12" y="24" width="16" height="5" fill="#d4a72c"/><ellipse cx="20" cy="7" rx="8" ry="2.8" fill="#1b2a44" stroke="#23282f" stroke-width="1.2"/></g><path d="M33 2 L34.4 5.6 L38 7 L34.4 8.4 L33 12 L31.6 8.4 L28 7 L31.6 5.6 Z" fill="#fff4d0"/></svg>',
  rescue: '<svg viewBox="0 0 40 40"><path d="M20 4 A16 16 0 0 1 36 20" fill="none" stroke="#5ff1ff" stroke-width="3" stroke-linecap="round"/><path d="M20 36 A16 16 0 0 1 4 20" fill="none" stroke="#5ff1ff" stroke-width="3" stroke-linecap="round"/><path d="M32 17 L36 21.5 L39.5 16.5" fill="none" stroke="#5ff1ff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 23 L4 18.5 L0.5 23.5" fill="none" stroke="#5ff1ff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><g transform="rotate(20 20 20)"><rect x="5" y="17" width="9" height="6" fill="#2b4fb0" stroke="#5ff1ff" stroke-width="1"/><rect x="26" y="17" width="9" height="6" fill="#2b4fb0" stroke="#5ff1ff" stroke-width="1"/><rect x="14" y="14" width="12" height="12" rx="1.5" fill="#d4a72c" stroke="#8a6a12" stroke-width="1.6"/></g></svg>',
  jetride: '<svg viewBox="0 0 40 40"><path d="M5 35 Q1 14 19 7 Q36 2 35 20" fill="none" stroke="#5ff1ff" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="1 5"/><path d="M13 30 L15.5 39 L18 30 Z" fill="#ffa040"/>' + shjAstroSvg(22, 20, 1.5) + '</svg>',
  final: '<svg viewBox="0 0 40 40"><path d="M6 31 L20 5 L34 31 Z" fill="none" stroke="#5ff1ff" stroke-width="1.8" stroke-dasharray="3 2.5" stroke-linejoin="round"/><circle cx="6" cy="31" r="3.4" fill="#fff4d0"/><circle cx="20" cy="5" r="3.4" fill="#8fd8ff"/><circle cx="34" cy="31" r="3.4" fill="#ffb0e0"/><path d="M20 11 L22.8 18 L30.2 18.6 L24.6 23.3 L26.3 30.6 L20 26.7 L13.7 30.6 L15.4 23.3 L9.8 18.6 L17.2 18 Z" fill="#ffd23e" stroke="#7a5a08" stroke-width="1.4" stroke-linejoin="round"/></svg>',
};
// an icon drawn inside another picture at (x, y), s across
function shmBigNest(svg, x, y, s) { return svg.replace("<svg ", '<svg x="' + x + '" y="' + y + '" width="' + s + '" height="' + s + '" '); }
// the card: three act pictures (the satellite, the station, the astronaut) in round windows along one dotted way, his
// orbiter flying it, stars
const SHB_CARD = '<svg viewBox="0 0 220 160"><rect x="0" y="0" width="220" height="160" fill="#0b1024"/>' +
  '<path d="M40 114 Q62 44 110 56 Q160 70 182 42" fill="none" stroke="#5ff1ff" stroke-width="4" stroke-linecap="round" stroke-dasharray="2 10"/>' +
  [[40, 114, "satellite"], [110, 58, "dock"], [182, 42, "jetride"]].map(([x, y, k]) => '<circle cx="' + x + '" cy="' + y + '" r="31" fill="#1b2a44" stroke="#5ff1ff" stroke-width="4"/>' + shmBigNest(SHB_ICON[k], x - 25, y - 25, 50)).join("") +
  '<g transform="translate(150 118) rotate(55)"><path d="M0 -17 L5 -5 L13 9 L4 9 L0 13 L-4 9 L-13 9 L-5 -5 Z" fill="#f2f4f7" stroke="#23282f" stroke-width="2" stroke-linejoin="round"/><path d="M-3 13 L0 22 L3 13 Z" fill="#ffa040"/></g>' +
  '<path d="M204 100 L206.4 106.6 L213 109 L206.4 111.4 L204 118 L201.6 111.4 L195 109 L201.6 106.6 Z" fill="#ffd23e"/><circle cx="84" cy="18" r="2.5" fill="#fff4d0"/><circle cx="20" cy="40" r="2" fill="#fff4d0"/><circle cx="112" cy="140" r="2" fill="#fff4d0"/><circle cx="208" cy="148" r="2.5" fill="#fff4d0"/></svg>';
// a picture drawn on a round dark window with a cyan rim (the hoop's picture, the final's pictures); the svg drawn when
// it has loaded (an image: the texture is updated then)
function shmBigIconTex(svg) {
  const c = document.createElement("canvas"); c.width = c.height = 256;
  const tex = new THREE.CanvasTexture(c), g = c.getContext("2d");
  if (!g) return tex;
  g.fillStyle = "#1b2a44"; g.beginPath(); g.arc(128, 128, 118, 0, Math.PI * 2); g.fill();
  g.lineWidth = 14; g.strokeStyle = "#5ff1ff"; g.stroke();
  const img = new Image();
  img.onload = () => { g.drawImage(img, 40, 40, 176, 176); tex.needsUpdate = true; shb.texN++; };
  img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg.replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" '));
  return tex;
}
// the final's gold star (its five points to 0.45 of the texture's width from its middle: TUNE big.final.coverK rings it)
function shmBigStarTex() {
  const c = document.createElement("canvas"); c.width = c.height = 256;
  const tex = new THREE.CanvasTexture(c), g = c.getContext("2d");
  if (!g) return tex;
  g.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 46 : 115; g[i ? "lineTo" : "moveTo"](128 + r * Math.cos(a), 132 + r * Math.sin(a)); }
  g.closePath(); g.fillStyle = "#ffd23e"; g.fill(); g.lineWidth = 9; g.lineJoin = "round"; g.strokeStyle = "#7a5a08"; g.stroke();
  g.beginPath(); g.arc(128, 132, 22, 0, Math.PI * 2); g.fillStyle = "#fff4d0"; g.fill();
  tex.needsUpdate = true;
  return tex;
}
function shmBigEnsure() {
  if (shb.built) return shb.built;
  shb.built = shmBigSeeded(() => {
    const B = {}, L = SHBL, F = SHBF, add = (o, n) => { o.name = n; o.visible = false; scene.add(o); return o; };
    B.hoop = add(new THREE.Mesh(new THREE.TorusGeometry(L.hoop.r, L.hoop.tube, 10, 56), new THREE.MeshBasicMaterial({ color: L.hoop.color, fog: false, transparent: true, depthWrite: false })), "shmBigHoop");
    B.hoop.renderOrder = 3;
    B.tex = {}; for (const k of Object.keys(SHB_ICON)) B.tex[k] = shmBigIconTex(SHB_ICON[k]);
    B.pic = add(new THREE.Sprite(new THREE.SpriteMaterial({ map: B.tex.satellite, transparent: true, depthWrite: false, fog: false })), "shmBigPic");
    B.dots = add(new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ color: L.dots.color, fog: false }), L.dots.n), "shmBigDots");
    B.dots.frustumCulled = false; B.dots.count = 0;
    // (the final's constellation is drawn over all else -- in the top of his picture, clear of his ship; the act's own
    // camera may still be easing back to the chase when it shows, and his orbiter must never hide it)
    B.star = add(new THREE.Sprite(new THREE.SpriteMaterial({ map: shmBigStarTex(), transparent: true, depthWrite: false, depthTest: false, fog: false })), "shmBigStar");
    B.star.renderOrder = 5;
    B.halo = add(glowSprite(F.colors.halo, 1, 0.6), "shmBigHalo");
    B.pics = [0, 1, 2, 3].map(i => add(new THREE.Sprite(new THREE.SpriteMaterial({ map: B.tex.satellite, transparent: true, depthWrite: false, depthTest: false, fog: false })), "shmBigPicture" + i));
    B.lights = [0, 1, 2, 3].map(i => add(glowSprite(F.colors.lights[i], 1, 1), "shmBigLight" + i));
    const lg = new THREE.CylinderGeometry(1, 1, 1, 6, 1, true);
    B.lines = [0, 1, 2, 3].map(i => add(new THREE.Mesh(lg, new THREE.MeshBasicMaterial({ color: F.colors.line, fog: false, transparent: true, opacity: 0.85, depthWrite: false, depthTest: false })), "shmBigLine" + i));
    B.halo.material.depthTest = false; B.halo.renderOrder = 4;
    for (const o of B.lines) o.renderOrder = 4;
    for (const o of B.pics) o.renderOrder = 6;
    for (const o of B.lights) { o.material.depthTest = false; o.renderOrder = 5; }
    B.things = [["hoop", B.hoop], ["pic", B.pic], ["dots", B.dots], ["star", B.star], ["halo", B.halo], ...B.pics.map((o, i) => ["picture" + i, o]), ...B.lights.map((o, i) => ["light" + i, o]), ...B.lines.map((o, i) => ["line" + i, o])];
    return B;
  });
  return shb.built;
}

// ---- the rotation (lp.bigNext: where the cycle stands) -----------------------------------------------------------------
function shmBigOrder() { return SHB.order.filter(k => Object.prototype.hasOwnProperty.call(SHM_MISSIONS, k)); }
function shmBigPtr() {
  const n = shmBigOrder().length; let p = NaN;
  try { p = parseInt(localStorage.getItem("lp.bigNext"), 10); } catch (err) {}
  return Number.isInteger(p) && p >= 0 && p < n ? p : 0;
}
function shmBigStore(p) { const n = shmBigOrder().length; if (!n) return; try { localStorage.setItem("lp.bigNext", String(((p % n) + n) % n)); } catch (err) {} }
// the next `acts` of the cycle from `p`; the satellite first if it is one of them. (the v244 review) Never begun with
// the act the last flight began with (`last`; unasked, as stored: lp.bigFirst) -- left early, the pointer moves on by
// acts done only, and the satellite first again and again would follow: that act gives way to the next of the cycle
function shmBigLastFirst() { try { return localStorage.getItem("lp.bigFirst"); } catch (err) { return null; } }
function shmBigPick(p, last) {
  if (last === undefined) last = shmBigLastFirst();
  const O = shmBigOrder(), n = O.length, a = [], m = Math.min(SHB.acts, n);
  for (let i = 0; i < m; i++) a.push(O[(p + i) % n]);
  const order = () => { const f = a.indexOf(SHB.first); if (f > 0) { a.splice(f, 1); a.unshift(SHB.first); } };
  order();
  if (last && a[0] === last && n > m) { a.shift(); a.push(O[(p + m) % n]); order(); }
  return a;
}

// ---- the flight's own strip rows: one per act (its leg's row: the way TO it), and the final star ----------------------
function shmBigActRow(key) {
  return { key: "act:" + key, icon: SHB_ICON[key], gesture: "steer", pay: SHBL.arriveT,
    targets() { return null; }, cue() { return shmBigLegCue(); }, ghost() { return shmBigLegGhost(); }, assistTime() { return 0; } };
}
function shmBigFinalRow() {
  return { key: "final", icon: SHB_ICON.final, gesture: "tap", pay: SHBF.pay,
    targets() { return shmBigFinalTs(); }, cue: mkCueTap,
    ghost() { const t = shb.fin && shb.fin.ts[0]; return t && !t.off ? { kind: "tap", x: t.x, y: t.y } : null; }, assistTime() { return SHBF.assist; } };
}

// ---- begun on the card's flight (shmBegin), as orbit begins ---------------------------------------------------------
function shmBigBegin() {
  const p = shmBigPtr(), acts = shmBigPick(p);
  if (!acts.length) return;
  shmBigEnsure();
  Object.assign(shb, { on: true, acts, j: 0, ph: "act", T: 0, p0: p, doneN: 0, leg: null, fin: null, clr: null, old: null, sounds: { chime: 0, pop: 0, chord: 0, tap: 0 } });
  try { localStorage.setItem("lp.bigFirst", acts[0]); } catch (err) {}
  shb.k = mkNew(acts.map(shmBigActRow).concat([shmBigFinalRow()]));
  shb.k.strip = SHB.strip;
  flags.shmBigBegins = (flags.shmBigBegins || 0) + 1;
  flags.shmBigLast = acts.join(",");
  shmStartAct(acts[0]);
}
// every frame of his orbit while a big flight is on (shmFrame, after the act's own frame)
function shmBigFrame(dt) {
  if (!shb.on || !shActive() || sh.phase !== "orbit" || state.exploding) return;
  shb.T += dt;
  if (shb.clr) shmBigClearFrame(dt);
  const m = sh.m;
  if (shb.ph === "act" && m && !m.skipped && m.key === shb.acts[shb.j] && m.fin && m.k && m.k.fin) shmBigActDone();
  if (shb.ph === "leg") shmBigLegFrame(dt);
  else if (shb.ph === "arrive") shmBigArriveFrame(dt);
  else if (shb.ph === "final" || shb.ph === "hero") shmBigFinalFrame(dt);
  shmBigDraw();
}
// an act over (its own payoff played): counted on the rotation; on to the leg to the next, or the final
function shmBigActDone() {
  const k = shb.k;
  shb.doneN++; shmBigStore(shb.p0 + shb.doneN);
  k.done[shb.j] = true; k.phase = "do"; k.payT = 0; k.idle = 0; k.lvl = 0; k.tapIdx = -1;
  flags.shmBigActsDone = (flags.shmBigActsDone || 0) + 1;
  if (shb.j + 1 < shb.acts.length) { k.i = shb.j + 1; shmBigLegBegin(); }
  else { k.i = shb.acts.length; shmBigFinalBegin(); }
  mk.keep = true;
  shmBigClearBegin(sh.m);
}

// ---- (the v244 review) WHAT THE ACT LEFT, out of his way: every thing it built that is drawn in the world as its end
// hands over (the station and all on it, the telescope and its picture, the satellites, ...), his own model's parts
// apart, shrunk away over `clearT` -- then the act is let go (its own reset; sh.m none: its pose shows nothing more).
// The leg's rail runs out along his nose, so a thing left ahead of him would pass between the camera and his ship
function shmBigLeftovers(key) {
  const B = shm.built && shm.built[key], seen = new Set();
  if (!B) return [];
  const take = (v, d) => {
    if (!v || d > 3) return;
    if (v.isObject3D) { seen.add(v); return; }
    if (Array.isArray(v)) { for (const x of v) take(x, d + 1); return; }
    if (typeof v === "object" && v.constructor === Object) for (const k in v) take(v[k], d + 1);
  };
  for (const k in B) take(B[k], 0);
  const top = [];
  for (const o of seen) {
    if (!o.parent) continue;
    let under = false;
    for (let q = o.parent; q; q = q.parent) if (seen.has(q) || q === vehicleModel) { under = true; break; }
    if (!under && o !== vehicleModel) top.push(o);
  }
  return top;
}
function shmBigClearBegin(m) {
  if (!m || !SHM_MISSIONS[m.key]) return;
  // (the astronaut and its tether are never shrunk: a living thing is only ever taken away whole, with the rest at the end)
  const B = shm.built && shm.built[m.key], keep = new Set([B && B.astro, B && B.tether].filter(Boolean));
  const all = shmBigLeftovers(m.key);
  shb.clr = { m, t: 0, objs: all.filter(o => !keep.has(o)).map(o => [o, o.scale.clone()]), whole: all.filter(o => keep.has(o)) };
}
function shmBigClearFrame(dt) {
  const c = shb.clr;
  c.t += dt;
  if (c.t < SHB.clearT) return;
  // (the dock's drawn slide of his model eased home first: let go of it sooner and his model would jump)
  const off = sh.m === c.m && (shmDrawOff(shbE.set(0, 0, 0)).length() > 0.05 * shScale() || (c.m.dq && Math.abs(c.m.dq.w) < 0.9999));
  if (off && c.t < SHB.clearT + SHB.waitMax) return;
  shmBigClearEnd(true);
}
// put back as they were (their sizes), then -- `letGo` -- the act let go: its reset, and no act on until the next begins
function shmBigClearEnd(letGo) {
  const c = shb.clr;
  if (!c) return;
  for (const [o, s0] of c.objs) o.scale.copy(s0);
  shb.clr = null;
  if (!letGo) return;
  if (SHM_MISSIONS[c.m.key]) SHM_MISSIONS[c.m.key].reset();
  if (sh.m === c.m) { shb.old = c.m; sh.m = null; }
}
// (shmBigPose, after the acts' own poses) each still drawn, at its size shrinking to nothing
function shmBigClearPose() {
  const c = shb.clr;
  if (!c) return;
  const u = clamp(c.t / SHB.clearT, 0, 1), k = Math.max(1e-3, (1 - u) * (1 - u));
  for (const [o, s0] of c.objs) if (o.visible) o.scale.copy(s0).multiplyScalar(k);
  // (shrunk away: hidden from here, while the dock's drawn slide may still be easing his model home before the act is let go)
  if (u >= 1) { for (const [o] of c.objs) o.visible = false; for (const o of c.whole) o.visible = false; }
}

// ---- THE LEG ------------------------------------------------------------------------------------------------------------
function shmBigLegBegin() {
  const L = SHBL, P0 = sh.P, n = shb.j;
  shbA.set(0, 0, -1).applyQuaternion(sh.Q);
  // (an S: out along his nose, over to one side, in along the orbit's own way -- the ship's look home at its end)
  const h0 = Math.atan2(-shbA.x, -shbA.z), hb = h0 - sh.look.yaw * DEG, sd = n % 2 ? -1 : 1;
  const dir = (h, k, o) => o.set(-Math.sin(h) * k, 0, -Math.cos(h) * k);
  const A = dir(hb, L.len, shbC).add(P0); A.x += Math.cos(hb) * L.len * L.side * sd; A.z -= Math.sin(hb) * L.len * L.side * sd;
  const C1 = dir(h0, L.len * L.ctrl, shbB).add(P0), C2 = dir(hb, -L.len * L.ctrl, shbD).add(A);
  const N = 72, pts = [], cum = [0];
  for (let i = 0; i <= N; i++) {
    const u = i / N, v = 1 - u, a = v * v * v, b = 3 * u * v * v, c = 3 * u * u * v, d = u * u * u;
    pts.push(new THREE.Vector3(P0.x * a + C1.x * b + C2.x * c + A.x * d, 0, P0.z * a + C1.z * b + C2.z * c + A.z * d));
    if (i) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z));
  }
  const g = shb.leg = { pts, cum, S: cum[N], s: 0, v: 0, lift: 0, align: 0, hb, at: -1, next: shb.acts[shb.j + 1], hoopP: new THREE.Vector3(), hoopN: new THREE.Vector3(), T: 0 };
  g.sHoop = g.S - L.tail;
  shmBigRail(g, g.sHoop, g.hoopP); shmBigTangent(g, g.sHoop, g.hoopN);
  shb.ph = "leg";
  const B = shb.built; B.pic.material.map = B.tex[g.next]; B.pic.material.needsUpdate = true;
  flags.shmBigLegs = (flags.shmBigLegs || 0) + 1;
}
// the rail's point `s` m along it (y 0), and its way there
function shmBigRail(g, s, out) {
  s = clamp(s, 0, g.S);
  let lo = 0, hi = g.cum.length - 1;
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (g.cum[mid] <= s) lo = mid; else hi = mid; }
  const l = g.cum[hi] - g.cum[lo];
  return out.copy(g.pts[lo]).lerp(g.pts[hi], l > 1e-9 ? (s - g.cum[lo]) / l : 0);
}
function shmBigTangent(g, s, out) { shmBigRail(g, Math.max(0, s - 2), shbF); shmBigRail(g, Math.min(g.S, s + 2), out); return out.sub(shbF).normalize(); }
// the way ahead from his ship (level, unit): to the rail `ahead` m on
function shmBigWay(g, out) {
  shmBigRail(g, g.s + SHBL.ahead, out); out.x -= sh.P.x; out.z -= sh.P.z; out.y = 0;
  if (out.lengthSq() < 1) shmBigTangent(g, g.S, out);
  return out.normalize();
}
function shmBigLegFrame(dt) {
  const L = SHBL, g = shb.leg, k = shb.k, touch = !!state.touching;
  g.T += dt;
  g.lift = touch ? 0 : g.lift + dt;
  const way = shmBigWay(g, shbD), nose = shbA.set(0, 0, -1).applyQuaternion(sh.Q);
  const align = g.align = smoothstep(L.cone[0], L.cone[1], nose.dot(way));
  // lifted: the ship turns itself to the way and levels (its look held from the orbit's settle: shmBigDragMine)
  if (!touch && g.lift >= L.steerAfter) {
    const goal = clamp(wrapPi(Math.atan2(-way.x, -way.z) - g.hb) / DEG, -SH.look.yaw, SH.look.yaw);
    sh.look.yaw += clamp(goal - sh.look.yaw, -L.steerRate * dt, L.steerRate * dt);
    sh.look.pitch += clamp(-sh.look.pitch, -L.pitchRate * dt, L.pitchRate * dt);
  }
  const vt = L.vMax * lerp(L.min, touch ? 1 : L.coast, align);
  g.v += (vt - g.v) * (1 - Math.exp(-dt / L.ease));
  g.s = Math.min(g.S, g.s + g.v * dt);
  shmBigRail(g, g.s, shbC); sh.P.x = shbC.x; sh.P.z = shbC.z;
  // the help's clock: from his last flying of it (his finger down, his nose on the way)
  const prog = touch && align >= L.progress;
  k.stepT[k.i] += dt;
  if (prog) { k.idle = 0; k.progressed[k.i]++; } else if (!mk.noLadder) k.idle += dt;
  const LL = MK.ladder; k.lvl = mk.noLadder ? 0 : k.idle >= LL.t4 ? 4 : k.idle >= LL.t3 ? 3 : k.idle >= LL.t1 ? 1 : 0;
  if (g.s >= g.sHoop) shmBigArrive();
}
function shmBigArrive() {
  const g = shb.leg, k = shb.k;
  g.at = 0; shb.ph = "arrive"; k.phase = "pay"; k.payT = 0; k.lvl = 0; k.idle = 0;
  shb.sounds.chime++; chime();
  flags.shmBigArrivals = (flags.shmBigArrivals || 0) + 1;
}
function shmBigArriveFrame(dt) {
  const L = SHBL, g = shb.leg;
  g.at += dt; shb.k.payT = g.at;
  g.v *= Math.exp(-dt / L.stop);
  g.s = Math.min(g.S, g.s + g.v * dt);
  shmBigRail(g, g.s, shbC); sh.P.x = shbC.x; sh.P.z = shbC.z;
  sh.look.pitch += clamp(-sh.look.pitch, -L.pitchRate * dt, L.pitchRate * dt);
  sh.look.yaw += clamp(-sh.look.yaw, -L.steerRate * dt, L.steerRate * dt);
  if (g.at >= L.arriveT) shmBigNextAct();
}
// the act just over reset through its own reset (nothing of it left drawn), the next begun through its own start
function shmBigNextAct() {
  if (shb.clr) shmBigClearEnd(true);
  const old = sh.m || shb.old; shb.old = null;
  mk.keep = false; mkHide();
  shmBigHide();
  if (old && SHM_MISSIONS[old.key]) SHM_MISSIONS[old.key].reset();
  sh.m = null;
  shb.j++; shb.leg = null; shb.ph = "act"; shb.k.phase = "do"; shb.k.payT = 0;
  shmStartAct(shb.acts[shb.j]);
}
// the leg's cue (the kit's own along-track): the rail on the screen from `track.from` m ahead of him to the hoop; the hoop
// off the picture, from the picture's middle toward it
function shmBigLegCue() {
  const g = shb.leg; if (!g || shb.ph !== "leg") return null;
  const T = SHBL.track, pts = [], s0 = Math.min(g.sHoop, g.s + T.from), W = innerWidth, H = innerHeight;
  let on = 0;
  for (let i = 0; i <= T.n; i++) {
    shmBigRail(g, s0 + (g.sHoop - s0) * i / T.n, shbE); shbE.y = sh.P.y;
    shmPx(shbE, shbPx); if (shbPx.off) break;
    pts.push({ x: shbPx.x, y: shbPx.y });
    if (shbPx.x >= 0 && shbPx.x <= W && shbPx.y >= 0 && shbPx.y <= H) on++;
  }
  if (pts.length >= 2 && on >= 2) return { kind: "along", run: true, track: { x0: pts[0].x, y0: pts[0].y, x1: pts[pts.length - 1].x, y1: pts[pts.length - 1].y, pts } };
  const d = shmBigOffDir(g), cx = W / 2, cy = H / 2, R = Math.min(W, H) * 0.42;
  return { kind: "along", run: true, track: { x0: cx + d.x * R * 0.25, y0: cy + d.y * R * 0.25, x1: cx + d.x * R, y1: cy + d.y * R } };
}
// the way on the screen from its middle to the hoop (mirrored behind the camera), unit
function shmBigOffDir(g) {
  shbE.copy(g.hoopP); shbE.y = sh.P.y;
  shbF.copy(shbE).project(camera);
  let x = shbF.x, y = -shbF.y; if (shbF.z > 1) { x = -x; y = -y; }
  const l = Math.hypot(x, y) || 1;
  return { x: x / l, y: y / l };
}
// the ghost (t3): a drag from the picture's middle the way that turns him to the hoop
function shmBigLegGhost() {
  const g = shb.leg; if (!g || shb.ph !== "leg") return null;
  const d = shmBigOffDir(g), cx = innerWidth / 2, cy = innerHeight / 2, sx = d.x >= 0 ? 1 : -1;
  return { kind: "drag", x: cx, y: cy, tx: cx + sx * Math.min(innerWidth, innerHeight) * 0.2, ty: cy };
}

// ---- THE FINAL ----------------------------------------------------------------------------------------------------------
function shmBigFinalBegin() {
  shb.fin = { anchor: new THREE.Vector3(), r: new THREE.Vector3(), u: new THREE.Vector3(), k: 1, heroT: -1, ts: [{ x: 0, y: 0, r: 0, off: true, green: false }], aT: 0, aLastF: -9, sz: null, popped: [false, false, false, false], chord: false, P: [0, 1, 2, 3].map(() => new THREE.Vector3()) };
  shb.ph = "final";
  shmBigPlace(shb.fin);
  flags.shmBigFinals = (flags.shmBigFinals || 0) + 1;
}
// its place: centred across the picture he can see (clear of the buttons and the strip), its top `gap` px under that
// picture's top, `dist` m out along the camera's ray there -- placed again each frame until the hero is over (it stays
// put on the screen while the act's camera eases back), then fixed in his sky
function shmBigPlace(f) {
  const F = SHBF, r = shmRectPx(false), n = shb.acts.length;
  // (its extents round the star: the pictures at their angles, the first straight up)
  let top = F.starPx / 2, bot = F.starPx / 2, side = F.starPx / 2;
  for (let j = 0; j < n; j++) { const a = Math.PI / 2 + j * 2 * Math.PI / n; top = Math.max(top, Math.sin(a) * F.ringPx + F.picPx / 2); bot = Math.max(bot, -Math.sin(a) * F.ringPx + F.picPx / 2); side = Math.max(side, Math.abs(Math.cos(a)) * F.ringPx + F.picPx / 2); }
  f.k = clamp(Math.min(((r.y1 - r.y0) * F.share - F.gap) / (top + bot), ((r.x1 - r.x0) / 2 - F.gap) / side), 0.5, 1);
  // (the pictures' ring never nearer than the star's tap ring at its largest pulse and a picture's half -- the tap ring
  // keeps the kit's floor however small the rest is drawn)
  const K = MK, tr = Math.max(mkHitR(), F.coverK * F.starPx * f.k);
  f.ringPx = Math.max(F.ringPx * f.k, (tr + K.ring.width / 2) * (1 + K.pulse.strong) + F.picPx * f.k / 2 + F.gap / 2);
  const cx = (r.x0 + r.x1) / 2, cy = r.y0 + F.gap + Math.max(top * f.k, f.ringPx + F.picPx * f.k / 2);
  camera.updateMatrixWorld();
  shbA.set(cx / innerWidth * 2 - 1, 1 - cy / innerHeight * 2, 0.5).unproject(camera).sub(camera.position).normalize();
  f.anchor.copy(camera.position).addScaledVector(shbA, F.dist);
  f.r.set(1, 0, 0).applyQuaternion(camera.quaternion); f.u.set(0, 1, 0).applyQuaternion(camera.quaternion);
}
// the sizes (game m) its parts are drawn at: px at the anchor now, fixed once the hero is over
function shmBigSizes(f) {
  if (f.sz) return f.sz;
  const F = SHBF, px = (p) => shmPxSize(f.anchor, p * f.k);
  return { star: px(F.starPx), ring: shmPxSize(f.anchor, f.ringPx), pic: px(F.picPx), line: px(F.linePx) };
}
function shmBigFinalTs() {
  const f = shb.fin, t = f ? f.ts[0] : null;
  if (!t) return null;
  if (shb.ph !== "final") { t.off = true; return f.ts; }
  shmPx(f.anchor, t); t.r = SHBF.coverK * SHBF.starPx * f.k; t.green = false;
  return f.ts;
}
function shmBigFinalFrame(dt) {
  const F = SHBF, f = shb.fin, k = shb.k, g = mkGesture(k);
  if (shb.ph === "final") {
    shmBigPlace(f);
    k.stepT[k.i] += dt;
    const i = mkTap(k, g, shmBigFinalTs());
    if (i >= 0) { k.progressed[k.i]++; shmBigTap(); return; }
    if (!mk.noLadder) k.idle += dt;
    const LL = MK.ladder; k.lvl = mk.noLadder ? 0 : k.idle >= LL.t4 ? 4 : k.idle >= LL.t3 ? 3 : k.idle >= LL.t1 ? 1 : 0;
    // (t4: the help taps it WITH him -- nothing on a frame his finger is down)
    if (k.lvl >= 4 && !g.touch) {
      if (f.aLastF !== frameCount - 1) f.aT = 0;
      f.aLastF = frameCount; f.aT += dt; k.assisted[k.i] += dt;
      if (f.aT >= F.assist) shmBigTap();
    }
    return;
  }
  // THE HERO: the pictures pop into stars one by one, the lines join them, a chord and a flash -- still placed in his
  // picture each frame (the act's camera easing back to the chase meanwhile: the hero never plays off his screen)
  shmBigPlace(f);
  f.heroT += dt; k.payT = f.heroT;
  const n = shb.acts.length;
  for (let j = 0; j < n; j++) if (!f.popped[j] && f.heroT >= F.windT + j * F.popEvery) { f.popped[j] = true; shb.sounds.pop++; ringNote(2 + j); }
  if (!f.chord && f.heroT >= F.windT + n * F.popEvery + F.lineT) { f.chord = true; shb.sounds.chord++; chime(); ringNote(6); flags.shmBigChords = (flags.shmBigChords || 0) + 1; }
  if (f.heroT >= F.pay) {
    k.done[k.i] = true; k.fin = true; k.phase = "pay";
    shb.ph = "done"; f.sz = shmBigSizes(f);   // (fixed in his sky from here: he flies on past it)
    mk.keep = false; mkHide();
    flags.shmBigFins = (flags.shmBigFins || 0) + 1;
  }
}
function shmBigTap() {
  const f = shb.fin, k = shb.k;
  f.heroT = 0;
  shb.ph = "hero"; k.phase = "pay"; k.payT = 0; k.idle = 0; k.lvl = 0;
  shb.sounds.tap++; ringNote(1);   // (a note: the noise of a whoosh draws on the page's stream)
  flags.shmBigTaps = (flags.shmBigTaps || 0) + 1;
}

// ---- the kit's displays between acts ------------------------------------------------------------------------------------
function shmBigDraw() {
  if (!shb.on || state.exploding) return;
  if (shb.ph === "leg" || shb.ph === "arrive" || shb.ph === "final" || shb.ph === "hero") { mk.keep = true; mkDraw(shb, shb.k, state.gameT || 0); mkSightShow(false); }
}
// ---- the world things, every frame (shmPose): none in pieces, none off the flight -------------------------------------
function shmBigHide() { const B = shb.built; if (!B) return; for (const [, o] of B.things) o.visible = false; B.dots.count = 0; }
function shmBigPose() {
  const B = shb.built;
  if (!B) return;
  const on = shb.on && shActive() && sh.phase === "orbit" && !state.exploding;
  if (!on) {
    if (state.exploding && mk.keep) { mk.keep = false; mkHide(); }
    if (B.hoop.visible || B.pic.visible || B.dots.visible || B.star.visible || B.halo.visible || B.lights[0].visible || B.pics[0].visible) shmBigHide();
    return;
  }
  const t = state.gameT || 0, leg = shb.ph === "leg" || shb.ph === "arrive", fin = shb.ph === "final" || shb.ph === "hero" || shb.ph === "done";
  shmBigClearPose();
  if (leg) shmBigPoseLeg(B, t); else { B.hoop.visible = B.pic.visible = B.dots.visible = false; B.dots.count = 0; }
  if (fin) shmBigPoseFinal(B, t); else { B.star.visible = B.halo.visible = false; for (const o of B.pics.concat(B.lights, B.lines)) o.visible = false; }
}
function shmBigPoseLeg(B, t) {
  const L = SHBL, g = shb.leg, arr = shb.ph === "arrive";
  g.hoopP.y = sh.P.y;
  // the hoop, facing the way through it; pulsing (harder from the help's first rung); bursting out as he passes
  let sc = 1 + (shb.k.lvl >= 1 ? L.hoop.strong : L.hoop.pulse) * Math.sin(t * L.hoop.rate), op = 1;
  if (arr) { const u = clamp(g.at / L.burstT, 0, 1); sc = 1 + (L.burst - 1) * u; op = 1 - u; }
  B.hoop.visible = op > 0.01;
  B.hoop.position.copy(g.hoopP); B.hoop.quaternion.setFromUnitVectors(shbZ, g.hoopN); B.hoop.scale.setScalar(sc); B.hoop.material.opacity = op;
  // the next act's picture in it: see-through as his ship nears (it never covers him), gone through the arrival
  const d = Math.hypot(g.hoopP.x - sh.P.x, g.hoopP.z - sh.P.z), see = arr ? 0 : smoothstep(L.pic.near[0], L.pic.near[1], d);
  B.pic.visible = see > 0.01;
  if (B.pic.visible) { B.pic.position.copy(g.hoopP); B.pic.scale.setScalar(Math.max(L.hoop.r * L.pic.k, shmPxSize(g.hoopP, L.pic.minPx))); B.pic.material.opacity = see; }
  // the glowing way: dots on the rail ahead of him to the hoop
  let c = 0;
  if (!arr) for (let i = 0; i < L.dots.n; i++) {
    const s = Math.ceil((g.s + L.dots.from) / L.dots.gap) * L.dots.gap + i * L.dots.gap;
    if (s > g.sHoop) break;
    shmBigRail(g, s, shbE); shbE.y = sh.P.y;
    B.dots.setMatrixAt(c++, shbM.compose(shbE, shbQI, shbS.setScalar(L.dots.r)));
  }
  B.dots.count = c; B.dots.visible = c > 0; if (c) B.dots.instanceMatrix.needsUpdate = true;
}
function shmBigPoseFinal(B, t) {
  const F = SHBF, f = shb.fin; if (!f) return;
  const sz = shmBigSizes(f), n = shb.acts.length, h = f.heroT, hero = shb.ph !== "final", done = shb.ph === "done";
  // the star and its halo: pulsing before his tap; swelling in the wind-up; the flash at the chord; steady after
  const chordAt = F.windT + n * F.popEvery + F.lineT;
  let ss = 1 + 0.06 * Math.sin(t * 4), hs = 1.8, hop = 0.6;
  if (hero) { ss = 1 + 0.3 * smoothstep(0, F.windT, h) - 0.3 * smoothstep(chordAt, chordAt + 0.4, h); const fu = clamp((h - chordAt) / F.flashT, 0, 1); hs = 1.8 + (h >= chordAt ? F.flash * fu : 0.8 * smoothstep(0, F.windT, h)); hop = h >= chordAt ? 0.6 + 0.4 * (1 - fu) : 0.6; }
  if (done) { ss = 1; hs = 1.8; hop = 0.6; }
  B.star.visible = true; B.star.position.copy(f.anchor); B.star.scale.setScalar(sz.star * ss);
  B.halo.visible = true; B.halo.position.copy(f.anchor); B.halo.scale.setScalar(sz.star * hs); B.halo.material.opacity = hop;
  for (let j = 0; j < 4; j++) {
    const pic = B.pics[j], lt = B.lights[j], ln = B.lines[j];
    if (j >= n) { pic.visible = lt.visible = ln.visible = false; continue; }
    const a = Math.PI / 2 + j * 2 * Math.PI / n, P = f.P[j].copy(f.anchor).addScaledVector(f.r, Math.cos(a) * sz.ring).addScaledVector(f.u, Math.sin(a) * sz.ring);
    const pu = hero ? clamp((h - F.windT - j * F.popEvery) / 0.3, 0, 1) : 0, popped = done || pu >= 1;
    pic.visible = !done && pu < 1;
    if (pic.visible) { if (pic.material.map !== B.tex[shb.acts[j]]) { pic.material.map = B.tex[shb.acts[j]]; pic.material.needsUpdate = true; } pic.position.copy(P); pic.scale.setScalar(sz.pic * (1 - pu)); pic.material.opacity = 1 - pu; }
    lt.visible = hero && (popped || pu > 0);
    if (lt.visible) { lt.position.copy(P); lt.scale.setScalar(sz.star * F.lightK * (done ? 1 + F.twinkle * Math.sin(t * 3 + j * 2.1) : smoothstep(0, 1, pu) * (1 + 0.4 * Math.sin(Math.PI * pu)))); }
  }
  // the lines joining them, drawn round from star to star
  const lw = hero ? (done ? 1 : clamp((h - F.windT - n * F.popEvery) / F.lineT, 0, 1)) : 0;
  for (let j = 0; j < Math.min(n, 4); j++) {
    const ln = B.lines[j], a = f.P[j], b = f.P[(j + 1) % n];
    ln.visible = lw > 0 && n > 1;
    if (!ln.visible) continue;
    shbE.copy(b).sub(a); const L = shbE.length() * lw;
    shbE.normalize();
    ln.position.copy(a).addScaledVector(shbE, L / 2); ln.quaternion.setFromUnitVectors(shbY, shbE); ln.scale.set(sz.line / 2, Math.max(1e-3, L), sz.line / 2);
  }
}

// ---- its laws asked by the framework ---------------------------------------------------------------------------------
// the ship's look held while the flight has it: a leg with his finger up (the ship turns itself to the way), the arrival,
// the final (its tap and its hero). A leg with his finger down: his drag is the flight control
function shmBigDragMine() {
  if (!shb.on) return false;
  if (shb.ph === "leg") return !state.touching;
  return shb.ph === "arrive" || shb.ph === "final" || shb.ph === "hero";
}
// the camera never moves under his finger in the final (a leg is flying: the chase camera follows him there)
function shmBigCamHeld() { return shb.on && (shb.ph === "final" || shb.ph === "hero") && !!state.touching; }
function shmBigHouseCalm() { return shb.on && (shb.ph === "leg" || shb.ph === "arrive" || shb.ph === "final" || shb.ph === "hero"); }
// every way out (the house, a reset): its hold on the kit cleared, its things gone that frame, the flight over
function shmBigOff() {
  shmBigClearEnd(false);   // (the sizes put back; the house and the resets hide it all)
  if (mk.keep) { mk.keep = false; mkHide(); }
  shmBigHide();
  if (shb.on) flags.shmBigOffs = (flags.shmBigOffs || 0) + 1;
  shb.on = false; shb.ph = ""; shb.leg = null; shb.fin = null; shb.old = null;
}

// THE POOL (v238): the policy "chosen" (eventpool.js) -- never drawn, he picks the mission on its card. Its members are
// events in the pool's sense, and the three rules are asked of each, begun through its card (event_pool_checks, M10).
const SHM_POOL = evpRegister({
  name: "shuttleMission", policy: "chosen", kind: "event",
  members: Object.keys(SHM_MISSIONS).map(key => ({ key, state: shm, force: () => shmForce(key) })),
});
shmLoadChoice();
shmCards();
