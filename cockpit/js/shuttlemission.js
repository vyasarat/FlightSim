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
// below; the only one with someone living in it (the astronaut: tethered, never solid, never left outside).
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
function shmValid(key) { return typeof key === "string" && Object.prototype.hasOwnProperty.call(SHM_MISSIONS, key); }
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
  scr.dataset.n = String(n);   // (index.html: three cards lay out in one row, four two to a row, five three to a row)
  return n;
}

function shmBegin() {
  if (shm.off || !shActive() || sh.m) return;
  const key = shm.forced || (shmValid(shm.chosen) ? shm.chosen : shmDefault());
  shm.forced = null;
  if (!key || !SHM_MISSIONS[key]) return;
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
  const M = shmMission();
  if (M) { sh.m.T += dt; M.frame(sh.m, dt); }
  // the chase camera's weight toward the mission's framing, eased both ways (no mission: none)
  const want = M && !sh.m.skipped ? M.cam(sh.m) : 0;
  shm.camW = clamp(shm.camW + Math.sign(want - shm.camW) * dt / SHM.cam.blend, 0, 1);
  if (Math.abs(want - shm.camW) < dt / SHM.cam.blend) shm.camW = want;
}
// (v239, A1) the doors: a mission's own hook (the satellite's: his hold opens them), or null -- the orbit's clock, as
// every flight's were before (the dock's and a mission-off flight's, frame-identical)
function shmDoors() { const M = shmMission(); return M && M.doors && !sh.m.skipped ? M.doors(sh.m) : null; }
function shmDragMine() { const M = shmMission(); return !!(M && M.dragMine(sh.m)); }
// (v240, A1) the act's camera never moves under his finger: the chase camera's easing held while it says so
function shmCamHeld() { const M = shmMission(); return !!(M && M.camHeld && !sh.m.skipped && M.camHeld(sh.m)); }
// the house steady (shown, not pulsing) while the mission asks for his eyes elsewhere (shuttle.js sets data-calm)
function shmHouseCalm() { const M = shmMission(); return !!(M && !sh.m.skipped && M.houseCalm && M.houseCalm(sh.m)); }
function shmSkip() {
  const M = shmMission();
  if (!M || sh.m.skipped) return;
  M.skip(sh.m);
  sh.m.skipped = true;
  flags.shmSkips = (flags.shmSkips || 0) + 1;
}
function shmReset() {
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
// (v241) and the telescope's, the same way
function shmCamCut() { const m = sh.m; return !!(m && (m.key === "dock" || m.key === "telescope") && !m.skipped && m.step !== "home" && m.k && m.k.i === 0 && m.T < (m.key === "dock" ? SHD.cam.cutIn : SHT.cam.cutIn) && (!state.touching || m.carried)); }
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
      if (shmSatPartsOf(m).skirt) { shmSkirtTrack(m, ax); return { kind: "along", run: true, track: { x0: shmSkT.x0, y0: shmSkT.y0, x1: shmSkT.x1, y1: shmSkT.y1 } }; }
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
      shmPx(shmShipW(shmA.set(0, SHS.bay[0][1], 0), shmB), shmPxA); shmPx(shmWorld(shmA.set(0, SHS.bay[0][1], SHS.back.fore), shmB), shmPxB);
      if (shmPxA.off || shmPxB.off) return null;
      return { kind: "dest", dest: { x: shmPxB.x, y: shmPxB.y }, track: { x0: shmPxA.x, y0: shmPxA.y, x1: shmPxB.x, y1: shmPxB.y } };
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
  if (m.cSnap || !m.cP) { m.cP = shmCamPos.clone(); m.cL = shmCamLook.clone(); m.cSnap = false; }
  else { const k = 1 - Math.exp(-dt / SHM.cam.ease); m.cP.lerp(shmCamPos, k); m.cL.lerp(shmCamLook, k); }
  // (v239 r5) how far the camera still has to come to its framing (raw m): a cue that must lie inside the picture waits
  m.camOff = Math.max(m.cP.distanceTo(shmCamPos), m.cL.distanceTo(shmCamLook)) / shScale();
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
  const ringOn = !!m && !pieces && m.step === "back";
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
  // (v238) its card on the mission screen: the gold satellite with its blue panels, tilted, on the white arm's hand over
  // the open bay -- in colour and at an angle, so no part of it reads as a letter
  card: '<svg viewBox="0 0 220 160"><path d="M8 156 L56 118 L164 118 L212 156 Z" fill="#1f2328"/><path d="M8 156 L2 112 L48 106 L56 118 Z M212 156 L218 112 L172 106 L164 118 Z" fill="#f2f4f7" stroke="#23282f" stroke-width="3" stroke-linejoin="round"/><path d="M44 132 L60 66 L104 84" fill="none" stroke="#f2f4f7" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/><circle cx="60" cy="66" r="7" fill="#ffd23e"/><circle cx="104" cy="84" r="7" fill="#ffd23e"/><g transform="rotate(-24 146 70)"><rect x="86" y="60" width="40" height="20" fill="#2b4fb0" stroke="#5ff1ff" stroke-width="3"/><rect x="166" y="60" width="40" height="20" fill="#2b4fb0" stroke="#5ff1ff" stroke-width="3"/><path d="M99 60 V80 M112 60 V80 M179 60 V80 M192 60 V80" stroke="#5ff1ff" stroke-width="2"/><rect x="126" y="52" width="40" height="36" rx="6" fill="#d4a72c" stroke="#8a6a12" stroke-width="3"/><path d="M134 52 Q146 30 158 52 Z" fill="#f2f4f7" stroke="#23282f" stroke-width="3"/><circle cx="146" cy="70" r="5" fill="#e0483e"/></g></svg>',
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
function shmDockTsAt(m, i, w) { const t = m.ts[i]; shmPx(w, t); t.green = false; if (m.camOff > SHD.cam.settle) t.off = true; return t; }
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
    cue(m) { return shmDockPolyCue(shmDockPolyPx(shmDockModPts(m)), !m.berthed && m.modSnapT < 0); },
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
      shmPx(shmStW(m, m.bagP[i], shdA), shdPx); shmPx(shmStW(m, shmDockSlot(i, shdB), shdC), shdPx2);
      return shdPx.off || shdPx2.off ? null : { kind: "drag", x: shdPx.x, y: shdPx.y, tx: shdPx2.x, ty: shdPx2.y };
    },
    // (A5) the bag he carries (or the next) and ITS shape: a ring round it (hollow: the bag's colour and shape are what
    // he matches), a socket on its shape
    cue(m) {
      const i = m.bagHeld >= 0 ? m.bagHeld : shmDockBagNext(m); if (i < 0) return null;
      shmPx(shmStW(m, m.bagP[i], shdA), shdPx); shmPx(shmStW(m, shmDockSlot(i, shdB), shdC), shdPx2);
      return shdPx.off || shdPx2.off ? null : { kind: "to", handle: { x: shdPx.x, y: shdPx.y }, socket: { x: shdPx2.x, y: shdPx2.y }, ring: true };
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
    shmPx(shmStW(m, m.bagP[i], shdA), shdPx); shmPx(shmStW(m, shmDockSlot(i, shdB), shdC), shdPx2);
    if (!shdPx.off && !shdPx2.off && Math.hypot(shdPx.x - shdPx2.x, shdPx.y - shdPx2.y) <= SHD.bags.snapK * mkHitR()) shmDockBagSnap(m, i);
    return false;
  }
  if (!g.dx && !g.dy) return true;
  // carried with the finger: in its plane facing him (the camera's right and up), at its own depth
  camera.updateMatrixWorld();
  shdCamR.setFromMatrixColumn(camera.matrixWorld, 0); shdCamU.setFromMatrixColumn(camera.matrixWorld, 1);
  const w = shmStW(m, m.bagP[i], shdA), mpp = shmPxSize(w, 1) / shScale();
  shdB.copy(shdCamR).multiplyScalar(g.dx * mpp).addScaledVector(shdCamU, -g.dy * mpp);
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
    if (!m.cP) { m.cP = m.tP.clone(); m.cL = m.tL.clone(); m.cSnap = false; }
  }
  if (m.cSnap) { m.cP.copy(m.tP); m.cL.copy(m.tL); m.cSnap = false; }
  // (A1) never under his finger: eased only while no finger is down
  else if (!state.touching) { const k = 1 - Math.exp(-dt / SHM.cam.ease); m.cP.lerp(m.tP, k); m.cL.lerp(m.tL, k); }
  m.camOff = Math.max(m.cP.distanceTo(m.tP), m.cL.distanceTo(m.tL)) / shScale();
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
    const zs = z * Q.slotK / 1.08;   // (v240 r2: the shapes `slotK` of `size` across)
    const slotGeo = [place(new THREE.PlaneGeometry(zs * 1.08, zs * 1.08), 0, 0, 0, 0, Math.PI / 2), place(new THREE.CircleGeometry(zs * 0.62, 20), 0, 0, 0, 0, Math.PI / 2), place(new THREE.CircleGeometry(zs * 0.68, 3, Math.PI / 2), 0, 0, 0, 0, Math.PI / 2)];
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
  shmDockWorld((!!m && !pieces && sh.phase === "orbit" && m.step !== "home" && !m.fin && (shmAftView() || (!!state.viewChase && shm.camW > 0))) || shmTelWorld());   // (v241: the telescope's act asks the same)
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
  card: '<svg viewBox="0 0 220 160"><path d="M8 156 L56 118 L164 118 L212 156 Z" fill="#1f2328"/><path d="M8 156 L2 112 L48 106 L56 118 Z M212 156 L218 112 L172 106 L164 118 Z" fill="#f2f4f7" stroke="#23282f" stroke-width="3" stroke-linejoin="round"/><rect x="100" y="96" width="20" height="26" fill="#9aa2ad" stroke="#23282f" stroke-width="3"/><ellipse cx="110" cy="96" rx="17" ry="6" fill="none" stroke="#ff7a1a" stroke-width="5"/><g transform="rotate(-12 110 46)"><path d="M12 22 L50 30 L50 44 L12 36 Z M12 54 L50 50 L50 64 L12 68 Z M208 22 L170 30 L170 44 L208 36 Z M208 54 L170 50 L170 64 L208 68 Z" fill="#d4a72c" stroke="#8a6a12" stroke-width="2"/><path d="M50 47 H170" stroke="#9aa2ad" stroke-width="6"/><rect x="62" y="34" width="96" height="26" rx="12" fill="#cfd6df" stroke="#23282f" stroke-width="3"/><circle cx="76" cy="47" r="4" fill="#ffd23e"/><circle cx="92" cy="47" r="4" fill="#ffd23e"/><circle cx="108" cy="47" r="4" fill="#ffd23e"/><circle cx="124" cy="47" r="4" fill="#ffd23e"/><circle cx="140" cy="47" r="4" fill="#ffd23e"/><rect x="101" y="60" width="18" height="12" fill="#9aa2ad" stroke="#23282f" stroke-width="3"/><circle cx="110" cy="76" r="4" fill="#36c46a"/></g></svg>',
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
//               swings open and its first picture -- a nebula and a galaxy, drawn here -- comes up blurry and sharpens.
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
const SHT_STEPS = ["star", "capture", "lower", "astronaut", "carry", "bolts", "camera", "wing", "gyros", "release"];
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
    rel: 0, lidT: -1, picT: -1, chimed: false, skipRise: null, away: false,
    fin: false, finT: 0, given: false, dragHeld: false, gone: false,
    sounds: { chime: 0, clank: 0, clunk: 0, click: 0, whoosh: 0, boing: 0, pop: 0, beep: 0, ting: 0 },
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
};
function shmTelTs(m) { for (const t of m.ts) { t.off = true; t.green = false; } return m.ts; }
// (as the dock's: a step's targets wait for its camera -- it eases only while no finger is down)
function shmTelTsAt(m, i, w) { const t = m.ts[i]; shmPx(w, t); t.green = false; if (m.camOff > SHT.cam.settle) t.off = true; return t; }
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
      shmPx(shmTelW(m, m.gyP[i], shtA), shtPx); shmPx(shmTelW(m, shmTelSockL(i, shtB), shtC), shtPx2);
      return shtPx.off || shtPx2.off ? null : { kind: "drag", x: shtPx.x, y: shtPx.y, tx: shtPx2.x, ty: shtPx2.y };
    },
    // (the one he carries -- or the next -- and ITS shape: a ring round it, a socket on its shape)
    cue(m) {
      const i = m.gyHeld >= 0 ? m.gyHeld : shmTelGyNext(m); if (i < 0) return null;
      shmPx(shmTelW(m, m.gyP[i], shtA), shtPx); shmPx(shmTelW(m, shmTelSockL(i, shtB), shtC), shtPx2);
      return shtPx.off || shtPx2.off ? null : { kind: "to", handle: { x: shtPx.x, y: shtPx.y }, socket: { x: shtPx2.x, y: shtPx2.y }, ring: true };
    },
    assistTime() { return 3 * SHT.gyros.assist + SHT.gyros.snapT; } },
  { key: "release", icon: SHT_ICON.release, gesture: "hold", pay: SHT.release.pay,
    enter(m) { if (m.armFrom) { m.tip.copy(m.armTo); m.armFrom = null; } m.backT = -1; m.onPlate = false; m.astU = 0; m.rel = 0; if (!m.stowed) shmArmTo(m, shmStow, SHT.release.stowT); },
    frame(m, g, dt) { if (!g.touch) return false; m.rel = Math.min(1, m.rel + SHT.release.rate * dt); return true; },
    assist(m, dt) { m.rel = Math.min(1, m.rel + dt / SHT.release.assist); },
    done(m) { return m.rel >= 1; },
    end(m) { m.rel = 1; m.lidT = SHT.release.lidT; m.picT = SHT.release.sharpT; m.chimed = true; m.tip.copy(shmStow); m.armFrom = null; m.stowed = true; },
    onDone(m) { m.lidT = 0; m.sounds.whoosh++; whoosh(); },
    targets(m) { const ts = shmTelTs(m); shmTelTsAt(m, 0, shmTelW(m, shtMidL, shtA)); return ts; },
    ghost(m) { const t = m.ts[0]; return t.off ? null : { kind: "hold", x: t.x, y: t.y }; },
    cue(m, ts) { return mkCueHold(ts, m.rel); },
    assistTime() { return SHT.release.assist; } },
];
// the exact hands-off time of the whole act (the kit's sum)
function shmTelHandsOff() { return mkHandsOff(shmTelRows); }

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
    shmPx(shmTelW(m, m.gyP[i], shtA), shtPx); shmPx(shmTelW(m, shmTelSockL(i, shtB), shtC), shtPx2);
    if (!shtPx.off && !shtPx2.off && Math.hypot(shtPx.x - shtPx2.x, shtPx.y - shtPx2.y) <= SHT.gyros.snapK * mkHitR()) shmTelGySnap(m, i);
    return false;
  }
  if (!g.dx && !g.dy) return true;
  // carried with the finger: in its plane facing him (the camera's right and up), at its own depth
  camera.updateMatrixWorld();
  shtCamR.setFromMatrixColumn(camera.matrixWorld, 0); shtCamU.setFromMatrixColumn(camera.matrixWorld, 1);
  const w = shmTelW(m, m.gyP[i], shtA), mpp = shmPxSize(w, 1) / shScale();
  shtB.copy(shtCamR).multiplyScalar(g.dx * mpp).addScaledVector(shtCamU, -g.dy * mpp);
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
function shmTelPicAt(base, out) {
  const P = SHT.release.pic, az = SHT.cam.views.release[0][1] * DEG;
  return out.copy(base).add(shtMidL).add(shtE.set(Math.cos(az), 0, -Math.sin(az)).multiplyScalar(SHTS.eqR + P.side + P.w / 2)).add(shtD.set(0, P.up, 0));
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
    const P = SHT.release.pic, c = shmTelPicAt(shtRisen, new THREE.Vector3());
    ball(c, Math.hypot(P.w, P.h) / 2 + P.frame);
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
    if (!m.cP) { m.cP = m.tP.clone(); m.cL = m.tL.clone(); m.cSnap = false; }
  }
  if (m.cSnap) { m.cP.copy(m.tP); m.cL.copy(m.tL); m.cSnap = false; }
  // (A1) never under his finger: eased only while no finger is down
  else if (!state.touching) { const k = 1 - Math.exp(-dt / SHM.cam.ease); m.cP.lerp(m.tP, k); m.cL.lerp(m.tL, k); }
  m.camOff = Math.max(m.cP.distanceTo(m.tP), m.cL.distanceTo(m.tL)) / shScale();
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
    const G = SHT.gyros, sr = G.sockR;
    const sockGeo = [place(new THREE.CircleGeometry(sr, 18), 0, 0, 0, 0, Math.PI / 2), place(new THREE.PlaneGeometry(sr * 1.75, sr * 1.75), 0, 0, 0, 0, Math.PI / 2), place(new THREE.PlaneGeometry(sr * 1.4, sr * 2.1), 0, 0, 0, 0, Math.PI / 2)];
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
    const gz = G.size, gyGeo = [new THREE.SphereGeometry(gz * 0.55, 14, 10), new THREE.BoxGeometry(gz * 0.9, gz * 0.9, gz * 0.9), new THREE.CylinderGeometry(gz * 0.42, gz * 0.42, gz, 14)];
    B.gyros = [0, 1, 2].map(i => { const o = new THREE.Mesh(gyGeo[i], new THREE.MeshLambertMaterial({ color: G.colors[i], emissive: new THREE.Color(G.colors[i]).multiplyScalar(0.25) })); o.name = "shmTelGyro" + i; B.tel.add(o); return o; });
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
    const R = SHT.release, pop = smoothstep(0, 1, clamp(m.picT / R.popT, 0, 1));
    shmActW(shmTelPicAt(m.base, shtB), B.pic.position, m); B.pic.quaternion.copy(camera.quaternion); B.pic.scale.setScalar(s * (0.6 + 0.4 * pop));
    B.picSharpMat.opacity = smoothstep(0, 1, clamp(m.picT / R.sharpT, 0, 1));
  }
}
function shmTelReset() {
  const B = shm.built && shm.built.telescope;
  mkHide();
  if (!B) return;
  for (const o of [B.tel, B.camOld, B.oldWing, B.bay, B.astro, B.tether, B.plate, B.star, B.pic]) o.visible = false;
  B.oldMat.transparent = false; B.oldMat.opacity = 1; B.picSharpMat.opacity = 0;
  B.rimKey = -1; B.sockKey = "";
}
shmRegister("telescope", {
  start: shmTelStart, frame: shmTelFrame, skip: shmTelSkip, reset: shmTelReset, pose: shmTelPose, cam: shmTelCamW,
  aft: shmTelAft, dragMine: shmTelDragMine, ensure: shmTelEnsure, chase: shmTelChase, seat: shmTelSeat,
  houseCalm: shmTelHouseCalm, camHeld: shmTelCamHeld,
  // its card: the telescope standing over the open bay, its lid open, its two blue wings out, a nebula's glow behind it
  card: '<svg viewBox="0 0 220 160"><circle cx="176" cy="34" r="30" fill="#ff4fa0" opacity=".35"/><circle cx="160" cy="50" r="22" fill="#5ff1ff" opacity=".3"/><circle cx="186" cy="52" r="14" fill="#ffa040" opacity=".4"/><path d="M178 20 L181 29 L190 32 L181 35 L178 44 L175 35 L166 32 L175 29 Z" fill="#fff4d0"/><path d="M8 156 L56 118 L164 118 L212 156 Z" fill="#1f2328"/><path d="M8 156 L2 112 L48 106 L56 118 Z M212 156 L218 112 L172 106 L164 118 Z" fill="#f2f4f7" stroke="#23282f" stroke-width="3" stroke-linejoin="round"/><ellipse cx="110" cy="122" rx="30" ry="7" fill="#6a727d" stroke="#ffd23e" stroke-width="4"/><g transform="rotate(14 110 70)"><rect x="18" y="56" width="52" height="22" fill="#2b4fb0" stroke="#5ff1ff" stroke-width="3"/><rect x="150" y="56" width="52" height="22" fill="#2b4fb0" stroke="#5ff1ff" stroke-width="3"/><path d="M31 56 V78 M44 56 V78 M57 56 V78 M163 56 V78 M176 56 V78 M189 56 V78" stroke="#5ff1ff" stroke-width="2"/><path d="M70 67 H150" stroke="#9aa2ad" stroke-width="5"/><rect x="88" y="58" width="44" height="58" rx="6" fill="#b9c0c9" stroke="#23282f" stroke-width="3"/><rect x="104" y="74" width="16" height="22" rx="2" fill="#23282f" stroke="#5ff1ff" stroke-width="2.5"/><rect x="86" y="50" width="48" height="8" fill="#d4a72c" stroke="#8a6a12" stroke-width="2"/><rect x="92" y="14" width="36" height="38" rx="4" fill="#dfe3e8" stroke="#23282f" stroke-width="3"/><path d="M92 14 L76 0" stroke="#c9ced6" stroke-width="7" stroke-linecap="round"/></g></svg>',
});

// THE POOL (v238): the policy "chosen" (eventpool.js) -- never drawn, he picks the mission on its card. Its members are
// events in the pool's sense, and the three rules are asked of each, begun through its card (event_pool_checks, M10).
const SHM_POOL = evpRegister({
  name: "shuttleMission", policy: "chosen", kind: "event",
  members: Object.keys(SHM_MISSIONS).map(key => ({ key, state: shm, force: () => shmForce(key) })),
});
shmLoadChoice();
shmCards();
