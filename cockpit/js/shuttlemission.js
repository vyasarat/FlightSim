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
// own section below. THE DOCK (mission b, v237): as built, on its own code (it does not use the kit yet).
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
  scr.dataset.n = String(n);   // (index.html: four cards lay out two to a row)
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
const shmOffV = new THREE.Vector3();
function shmShipW(raw, out) { shmWorld(raw, out); const m = sh.m; if (m && m.key === "satellite" && (m.lat || m.fore)) out.add(shmOffV.set(m.lat, 0, -m.fore).multiplyScalar(shScale()).applyQuaternion(sh.Q)); return out; }
// a cubic Bezier from a to d by way of b and c (the arm's paths, so it lifts clear of the bay before it moves along it)
function shmBez(a, b, c, d, u, out) {
  const k = 1 - u;
  return out.set(0, 0, 0).addScaledVector(a, k * k * k).addScaledVector(b, 3 * k * k * u).addScaledVector(c, 3 * k * u * u).addScaledVector(d, u * u * u);
}
// ---- the arm's pose: analytic two links, elbow always up, from the hand's end (raw) ----------------------------------
const shmIK = { el: new THREE.Vector3(), wr: new THREE.Vector3(), tip: new THREE.Vector3(), dU: new THREE.Vector3(), dL: new THREE.Vector3(), n: new THREE.Vector3(), err: 0 };
function shmArmPose(tip) {
  const L1 = SHMA.upper, L2 = SHMA.lower + SHMA.hand;
  const d = shmA.copy(tip).sub(shmShoulder);
  let dist = d.length();
  const dn = shmB.copy(d).divideScalar(Math.max(1e-6, dist));
  dist = clamp(dist, Math.abs(L1 - L2) + 0.05, L1 + L2 - 0.02);
  const a = Math.acos(clamp((L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist), -1, 1));
  const pole = shmPole, perp = shmC.copy(pole).addScaledVector(dn, -pole.dot(dn));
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
// the help, doing a part with him: from where it is when it (re)starts, over its own fixed time
function shmAssistU(m, dur, dt) {
  // (a fresh help when the last frame was not one of its own: a step's help that keeps no start point -- the choice --
  // runs on as well as one that does; a step's start point is dropped with it)
  if (m.aLastF !== frameCount - 1) { m.aFrom = null; m.aT = 0; }
  m.aLastF = frameCount;
  m.aT += dt;
  return clamp(m.aT / dur, 0, 1);
}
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
    cue(m, ts) { return shmCueHold(ts, m.doors); },
    assistTime() { return SHS.doors.assist; } },
  { key: "choose", icon: SHM_ICON.choose, gesture: "tap", pay: SHS.choose.pay,
    targets(m) { const ts = shmTsReset(m); for (let i = 0; i < 3; i++) shmTsAt(m, i, shmShipW(shmBayV[i], shmB)); return ts; },
    frame(m, g) { const i = mkTap(m.k, g, shmSatRows[1].targets(m)); if (i < 0) return false; m.sel = i; return true; },
    assist(m, dt) { if (shmAssistU(m, SHS.choose.assist, dt) >= 1) m.sel = SHS.choose.pick; },
    done(m) { return m.sel >= 0; }, end(m) { m.sel = m.stageSel; shmReady(m.tip); m.stowed = false; },
    onDone(m) { m.sounds.beep++; satBeep(); shmArmTo(m, shmReady(shmC), SHS.choose.pay); flags.shmChosen = SHM_SAT_KINDS[m.sel]; },
    ghost(m) { const t = m.ts[SHS.choose.pick]; return t.off ? null : { kind: "tap", x: t.x, y: t.y }; },
    cue: shmCueTap,
    assistTime() { return SHS.choose.assist; } },
  { key: "reach", icon: SHM_ICON.reach, gesture: "drag", pay: SHS.reach.pay,
    enter(m) { shmReachEnter(m); },
    frame: shmReachFrame,
    assist(m, dt) {
      if (m.snapT >= 0) return;
      const u = shmAssistU(m, SHS.reach.assist, dt);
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
    enter(m) { m.mark[0] = SHS.capture.start[0]; m.mark[1] = SHS.capture.start[1]; m.captured = false; m.cap = 0; m.capOld = !!state.touching; },
    frame(m, g, dt) {
      if (m.captured) { shmCapClose(m, dt); return false; }
      if (m.capOld) { if (g.touch && !g.dx && !g.dy) return false; m.capOld = false; }
      if (!g.cmd) return false;
      m.mark[0] += g.bank * SHS.capture.rate * dt; m.mark[1] += g.pitch * SHS.capture.rate * dt;
      const r = Math.hypot(m.mark[0], m.mark[1]); if (r > 1) { m.mark[0] /= r; m.mark[1] /= r; }
      if (Math.hypot(m.mark[0], m.mark[1]) < shmCapIn()) shmCaptured(m);
      return true;
    },
    assist(m, dt) {
      if (m.captured) { shmCapClose(m, dt); return; }
      const u = shmAssistU(m, SHS.capture.assist, dt);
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
      if (shmAlongStick(g, shmLiftAxis(m)) <= 0) return false;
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
    cue(m, ts) { const t = ts && ts[0]; if (!t || t.off) return null; const ax = shmLiftAxis(m); return shmCueAlong(t, ax, (1 - m.lift) * ax.len, m.lift < 1); },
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
    cue: shmCueTap,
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
      const u = Math.max(m.wing[j], SHS.wings.ringAt); t.x = ax.x0 + (ax.x1 - ax.x0) * u; t.y = ax.y0 + (ax.y1 - ax.y0) * u; t.off = ax.off; t.green = false;
      return ts;
    },
    // (v239 r5: a HELD pull, as the lift's: along the track he follows, in the time his own held pull takes)
    ghost(m) {
      const j = shmWingCur(m); if (j < 0 || !shmCamSettled(m)) return null;
      const ax = shmWingAxis(m, j), dur = (1 - m.wing[j]) / SHS.wings.creep;
      if (shmSatPartsOf(m).skirt) { shmSkirtTrack(m, ax); return { kind: "pull", x: shmSkT.x0, y: shmSkT.y0, tx: shmSkT.x1, ty: shmSkT.y1, dur }; }
      const u = Math.max(m.wing[j], SHS.wings.ringAt);
      return { kind: "pull", x: ax.x0 + (ax.x1 - ax.x0) * u, y: ax.y0 + (ax.y1 - ax.y0) * u, tx: ax.x1, ty: ax.y1, dur };
    },
    cue(m, ts) {
      const j = shmWingCur(m); if (j < 0) return null;
      const t = ts && ts[j]; if (!t || t.off) return null;
      const ax = shmWingAxis(m, j);
      if (shmSatPartsOf(m).skirt) { shmSkirtTrack(m, ax); return { kind: "along", run: true, track: { x0: shmSkT.x0, y0: shmSkT.y0, x1: shmSkT.x1, y1: shmSkT.y1 } }; }
      return shmCueAlong(t, ax, (1 - Math.max(m.wing[j], SHS.wings.ringAt)) * ax.len, m.wing[j] < 1);   // (v239 r5: to the wing's tip, no floor)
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
    cue(m, ts) { return shmCueHold(ts, m.open); },
    assistTime() { return SHS.release.assist; } },
  { key: "back", icon: SHM_ICON.back, gesture: "steer", pay: SHS.back.pay,
    enter(m) { shmArmTo(m, shmStow, SHMA.stowT); m.lat = 0; m.fore = 0; m.inRing = false; },
    frame: shmBackFrame,
    assist(m, dt) {
      const u = shmAssistU(m, SHS.back.assist, dt);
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
    cue(m, ts) { return shmCueHold(ts, m.counting ? clamp(1 - m.cnt.t / SHS.booster.count, 0, 1) : 0); },
    assistTime() { return SHS.booster.count * SHS.booster.beat; } },
];
// the cues (C5): a hold's ring filling on its target, a tap's rings popping, a track from the thing `len` px along its line
const shmPxC = { x: 0, y: 0 };
function shmCueHold(ts, fill) { const t = ts && ts[0]; return !t || t.off ? null : { kind: "hold", x: t.x, y: t.y, fill: clamp(fill, 0, 1) }; }
function shmCueTap(m, ts) { const t = ts && ts.find(q => !q.off); return t ? { kind: "tap", x: t.x, y: t.y } : null; }
// (`run`: its chevrons run only while the thing can still move)
function shmCueAlong(t, ax, len, run) { const L = Math.max(len, MK.cue.chev * 2); return { kind: "along", run: run !== false, track: { x0: t.x, y0: t.y, x1: t.x + ax.ux * L, y1: t.y + ax.uy * L } }; }
// the exact hands-off time of a whole mission (A4): each step's minute of nothing, its help's own time, its payoff
function shmSatHandsOff(kind) {
  let T = 0;
  for (const r of shmSatRows) T += MK.ladder.t4 + r.assistTime(kind) + r.pay;
  return T;
}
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
  camera.updateMatrixWorld();
  const hw = innerWidth / 2, hh = innerHeight / 2;
  const a = shmShipW(m.tip, shmD).project(camera), ax = a.x * hw, ay = a.y * hh, az = a.z;
  const bx = shmShipW(shmA.copy(m.tip).add(shmB.set(1, 0, 0)), shmE).project(camera), j0 = bx.x * hw - ax, j2 = bx.y * hh - ay, bz = bx.z;
  const by = shmShipW(shmA.copy(m.tip).add(shmB.set(0, 0, -1)), shmE).project(camera), j1 = by.x * hw - ax, j3 = by.y * hh - ay;
  if (az < 1 && bz < 1 && by.z < 1 && Math.abs(j0 * j3 - j1 * j2) > 1e-6) { m.J[0] = j0; m.J[1] = j1; m.J[2] = j2; m.J[3] = j3; }
}
// his drag (the stick, by the screen) to a move in a plane whose two axes the screen draws as J (the dock's law)
function shmSlideBy(J, bank, pitch, rate, dt, out) {
  const mag = Math.min(1, Math.hypot(bank, pitch)), det = J[0] * J[3] - J[1] * J[2];
  let wa = (J[3] * bank - J[1] * pitch) / det, wb = (-J[2] * bank + J[0] * pitch) / det;
  const wn = Math.hypot(wa, wb);
  if (!(wn > 1e-9)) { out[0] = out[1] = 0; return out; }
  const k = rate * mag * dt / wn; out[0] = wa * k; out[1] = wb * k;
  return out;
}
const shmMv = [0, 0];
function shmReachFrame(m, g, dt) {
  if (m.snapT >= 0) { shmSnapFrame(m, dt); return false; }
  shmReachMapping(m);
  if (!g.cmd) return false;
  shmSlideBy(m.J, g.bank, g.pitch, SHS.reach.rate, dt, shmMv);
  m.tip.x = clamp(m.tip.x + shmMv[0], m.box.x0, m.box.x1); m.tip.z = clamp(m.tip.z - shmMv[1], m.box.z0, m.box.z1);
  const pin = shmPin(m.sel, shmA);
  if (Math.hypot(m.tip.x - pin.x, m.tip.z - pin.z) < SHS.reach.snapR) shmSnapBegin(m);
  else { shmPx(shmShipW(m.tip, shmB), shmPxA); shmPx(shmShipW(pin, shmB), shmPxB); if (!shmPxA.off && !shmPxB.off && Math.hypot(shmPxA.x - shmPxB.x, shmPxA.y - shmPxB.y) < SHS.reach.snapK * mkHitR()) shmSnapBegin(m); }
  return true;
}
function shmSnapBegin(m) { if (m.snapT >= 0 || m.snapped) return; m.snapFrom = m.tip.clone(); m.snapT = 0; }
function shmSnapFrame(m, dt) {
  m.snapT += dt;
  const k = smoothstep(0, 1, clamp(m.snapT / SHS.reach.snapT, 0, 1));
  m.tip.copy(m.snapFrom).lerp(shmPin(m.sel, shmA), k);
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
// (v239 r3, hold-to-go) his pull along a line on the screen: the drag (the stick: his finger from where it landed, by
// the screen -- right is +bank, UP is +pitch) along the line's way, if his finger is down and that is past the deadzone;
// else 0. Re-read every frame against the line as the camera draws it this frame (A4: the mapping re-measured)
function shmAlongStick(g, ax) {
  if (!g.touch || ax.off || !(ax.len > 1e-6)) return 0;
  const a = g.bank * ax.ux - g.pitch * ax.uy;
  return a >= MK.deadzone ? a : 0;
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
    const a = shmAlongStick(g, shmWingAxis(m, j));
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
  camera.updateMatrixWorld();
  const hw = innerWidth / 2, hh = innerHeight / 2, y = SHS.bay[0][1];
  const a = shmShipW(shmA.set(0, y, 0), shmD).project(camera), ax = a.x * hw, ay = a.y * hh, az = a.z;
  const bx = shmWorld(shmA.set(m.lat + 1, y, -m.fore), shmE).project(camera), j0 = bx.x * hw - ax, j2 = bx.y * hh - ay, bz = bx.z;
  const by = shmWorld(shmA.set(m.lat, y, -(m.fore + 1)), shmE).project(camera), j1 = by.x * hw - ax, j3 = by.y * hh - ay;
  if (az < 1 && bz < 1 && by.z < 1 && Math.abs(j0 * j3 - j1 * j2) > 1e-6) { m.J[0] = j0; m.J[1] = j1; m.J[2] = j2; m.J[3] = j3; }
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
  shmSlideBy(m.J, g.bank, g.pitch, SHS.back.rate, dt, shmMv);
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
// the model's drawn offset (step 9), added by shPoseModel
function shmSatDrawOff(m, v) {
  if (m.lat === 0 && m.fore === 0) return v;
  return v.add(shmD.set(m.lat, 0, -m.fore).multiplyScalar(shScale()).applyQuaternion(sh.Q));
}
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
// a camera looking along `fwd` (its up as near `up0` as it can be) placed so every point lands inside `rect` (ndc)
const shmFR = new THREE.Vector3(), shmFU = new THREE.Vector3(), shmFD = new THREE.Vector3();
function shmFit(fwd, up0, pts, rect, pos, look) {
  const tv = Math.tan(camera.fov * DEG / 2), th = tv * camera.aspect, n = pts.length;
  shmFR.crossVectors(fwd, up0).normalize(); shmFU.crossVectors(shmFR, fwd).normalize();
  look.set(0, 0, 0); for (const p of pts) look.add(p); look.multiplyScalar(1 / n);
  let D = 1; for (const p of pts) D = Math.max(D, p.distanceTo(look));
  D = D / Math.min(tv, th) * 1.5;
  const cx = (rect.x0 + rect.x1) / 2, cy = (rect.y0 + rect.y1) / 2, hx = (rect.x1 - rect.x0) / 2, hy = (rect.y1 - rect.y0) / 2;
  for (let it = 0; it < 8; it++) {
    pos.copy(look).addScaledVector(fwd, -D);
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const p of pts) {
      shmFD.subVectors(p, pos);
      const z = Math.max(1e-3, shmFD.dot(fwd)), x = shmFD.dot(shmFR) / (z * th), y = shmFD.dot(shmFU) / (z * tv);
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
    look.addScaledVector(shmFR, ((x0 + x1) / 2 - cx) * D * th).addScaledVector(shmFU, ((y0 + y1) / 2 - cy) * D * tv);
    D *= Math.max((x1 - x0) / 2 / hx, (y1 - y0) / 2 / hy);
  }
  pos.copy(look).addScaledVector(fwd, -D);
}
// ... and on from there until the points' extremes sit on `fill` of the rect (the dock's passes, its numbers its own)
// (v239 r3: `near`, if given, the least depth any point may have -- a fill never carries the camera past its nearest
// thing; points far apart in depth, the climb's, were filled through the near one)
function shmFitFill(fwd, pts, rect, pos, look, passes, fill, near) {
  const tv = Math.tan(camera.fov * DEG / 2), th = tv * camera.aspect;
  const cx = (rect.x0 + rect.x1) / 2, cy = (rect.y0 + rect.y1) / 2, hx = (rect.x1 - rect.x0) / 2, hy = (rect.y1 - rect.y0) / 2;
  let D = pos.distanceTo(look);
  for (let it = 0; it < passes; it++) {
    pos.copy(look).addScaledVector(fwd, -D);
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const p of pts) {
      shmFD.subVectors(p, pos);
      const z = Math.max(1e-3, shmFD.dot(fwd)), x = shmFD.dot(shmFR) / (z * th), y = shmFD.dot(shmFU) / (z * tv);
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
    const zc = shmFD.subVectors(look, pos).dot(fwd);
    look.addScaledVector(shmFR, ((x0 + x1) / 2 - cx) * zc * th).addScaledVector(shmFU, ((y0 + y1) / 2 - cy) * zc * tv);
    D *= Math.max((x1 - x0) / 2 / hx, (y1 - y0) / 2 / hy) / fill;
    if (near > 0) for (const p of pts) D = Math.max(D, near - shmFD.subVectors(p, look).dot(fwd));
  }
  pos.copy(look).addScaledVector(fwd, -D);
}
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
  if (chase ? shm.camW <= 0 && shmSatCamW(m) <= 0 : !shmAftView()) { m.cSnap = true; return; }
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
  if (!pts.length) return;
  // (a step whose targets get a ring: the rect `hit` px in, so every ring is inside it whole)
  // (v239 r3: once fired there is nothing left to touch -- the climb gets the whole picture)
  const rect = SHM_TAP_STEPS[step] && !(step === "booster" && m.climbT >= 0) ? shmRectIn(mkHitR()) : shmRect();
  shmFit(shmCamFwd, shmCamUp, pts, rect, shmCamPos, shmCamLook);
  // (v239 r5: a view may fill the picture further than the rest -- the skirt's, framed close)
  shmFitFill(shmCamFwd, pts, rect, shmCamPos, shmCamLook, SHS.cam.passes, (SV && SV.fill) || SHS.cam.fill, SHS.cam.near * shScale());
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
  B.star = glowSprite(0xfff4d0, 1, 0); B.star.visible = false; B.star.renderOrder = 4; scene.add(B.star);
  B.glow = glowSprite(0xffe9a0, 1, 0); B.glow.visible = false; B.glow.renderOrder = 2; scene.add(B.glow);
  // what of it the leave matrix asks after (name, thing)
  B.things = [["satellite gold", B.sats[0]], ["satellite dish", B.sats[1]], ["satellite drum", B.sats[2]], ["control screen", B.screen], ["ring", B.ring], ["ring edge", B.ringEdge], ["sun sweep", B.sweep], ["flame", B.flame], ["star", B.star], ["glow", B.glow]];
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
function shmSatPoseArm(arm, tip, fingers) {
  const p = arm.userData.parts, ik = shmArmPose(tip);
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
    if (arm.visible) shmSatPoseArm(arm, m ? m.tip : shmStow, m ? m.fingers : 0);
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
  B.flame.visible = !!fl && m.climbT < SHS.booster.climbT;
  B.star.visible = !!fl;
  if (fl) {
    const o = B.sats[m.sel], u = clamp(m.climbT / SHS.booster.climbT, 0, 1), BS = SHS.booster;
    // (v239 r3, the critic: no flame, no star in the picture) the flame under it, back along its way, never under
    // `flamePx` across as the camera draws it; the star it becomes never under `starPx`, and it STAYS -- drawn while it
    // is inside the picture he can see (so never over the house or the strip, wherever the camera goes next)
    B.flame.position.copy(o.position).addScaledVector(shmA.copy(shmClimbDir).applyQuaternion(m.free.q), -(SHM_SAT_PARTS[m.sel].half + BS.flameBack) * s);
    B.flame.scale.setScalar(Math.max(BS.flame * s, shmPxSize(B.flame.position, BS.flamePx)) * (1 + BS.flicker * (0.5 + 0.5 * Math.sin(t * BS.flickerRate)))); B.flame.material.opacity = BS.flameOp;   // (its flicker only ever over its floor)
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
  B.screen.visible = B.ring.visible = B.ringEdge.visible = B.sweep.visible = B.flame.visible = B.star.visible = B.glow.visible = false;
  B.picMat.color.setHex(0x0b0e14);
  if (typeof vehicleModel !== "undefined" && vehicleModel && vehicleModel.userData && vehicleModel.userData.arm) shmSatPoseArm(vehicleModel.userData.arm, shmStow, 0);
}

shmRegister("satellite", {
  start: shmSatStart, frame: shmSatFrame, skip: shmSatSkip, reset: shmSatReset, pose: shmSatPose, cam: shmSatCamW,
  aft: shmSatAft, dragMine: shmSatDragMine, ensure: shmSatEnsure, model: shmSatModel, chase: shmSatChase, seat: shmSatSeat,
  houseCalm: shmSatHouseCalm, doors: shmSatDoors, drawOff: shmSatDrawOff,
  // (v238) its card on the mission screen: the gold satellite with its blue panels, tilted, on the white arm's hand over
  // the open bay -- in colour and at an angle, so no part of it reads as a letter
  card: '<svg viewBox="0 0 220 160"><path d="M8 156 L56 118 L164 118 L212 156 Z" fill="#1f2328"/><path d="M8 156 L2 112 L48 106 L56 118 Z M212 156 L218 112 L172 106 L164 118 Z" fill="#f2f4f7" stroke="#23282f" stroke-width="3" stroke-linejoin="round"/><path d="M44 132 L60 66 L104 84" fill="none" stroke="#f2f4f7" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/><circle cx="60" cy="66" r="7" fill="#ffd23e"/><circle cx="104" cy="84" r="7" fill="#ffd23e"/><g transform="rotate(-24 146 70)"><rect x="86" y="60" width="40" height="20" fill="#2b4fb0" stroke="#5ff1ff" stroke-width="3"/><rect x="166" y="60" width="40" height="20" fill="#2b4fb0" stroke="#5ff1ff" stroke-width="3"/><path d="M99 60 V80 M112 60 V80 M179 60 V80 M192 60 V80" stroke="#5ff1ff" stroke-width="2"/><rect x="126" y="52" width="40" height="36" rx="6" fill="#d4a72c" stroke="#8a6a12" stroke-width="3"/><path d="M134 52 Q146 30 158 52 Z" fill="#f2f4f7" stroke="#23282f" stroke-width="3"/><circle cx="146" cy="70" r="5" fill="#e0483e"/></g></svg>',
});

// ===========================================================================================================
// THE DOCK (v237)
// ===========================================================================================================
const SHD = SHM.dock, SHDC = SHD.collar, SHDS = SHD.station, SHDL = SHD.slide, SHDH = SHD.hoop, SHDP = SHD.payoff;
// its things are built on a stream of their own (three.js draws an id per object): the satellite's draws, and every
// satellite flight's spots, stay exactly where they were before the dock joined
let shmDockSeed = 237237;
function shmDockRnd() { shmDockSeed = (shmDockSeed * 1664525 + 1013904223) >>> 0; return shmDockSeed / 4294967296; }
function shmDockSeeded(fn) { const R = Math.random; Math.random = shmDockRnd; try { return fn(); } finally { Math.random = R; } }
const SHD_STEPS = ["wait", "close", "aim", "join", "lit", "done", "home"];
const shdA = new THREE.Vector3(), shdB = new THREE.Vector3(), shdC = new THREE.Vector3(), shdQ = new THREE.Quaternion();
const shdFoot = new THREE.Vector3().fromArray(SHDC.at);
// the hoop's corner (lat, fore) for start k, metres
function shmDockT(k) { const c = SHDL.starts[k]; return [c[0] * SHDL.lat, c[1] * SHDL.fore]; }
// raw (the ship's frame, no offset): the collar ring's centre up (ext 1) or folded (ext 0), the hoop's centre, the port's
function shmDockRing(ext, out) { return out.set(shdFoot.x, SHDC.low + (SHDC.top - SHDC.low) * ext, shdFoot.z); }
function shmDockHoop(k, out) { const T = shmDockT(k); return out.set(shdFoot.x + T[0], SHDC.top, shdFoot.z - T[1]); }
function shmDockPortY() { return SHDC.ringTube + SHDS.gap + SHDS.portTube; }
function shmDockPort(k, up, out) { return shmDockHoop(k, out).add(shdC.set(0, shmDockPortY() + up, 0)); }
// the drawn offset (raw): (lat, oy, -fore)
function shmDockOffRaw(m, out) { return out.set(m.lat, m.oy, -m.fore); }
// the model's drawn offset (world), added by shPoseModel: the slide, the rise, the sink back. sh.P never sees it
function shmDrawOff(v) {
  const m = sh.m;
  if (m && m.key === "satellite") return shmSatDrawOff(m, v);   // (v239: step 9's slide, the same law)
  if (!m || m.key !== "dock" || (m.lat === 0 && m.oy === 0 && m.fore === 0)) return v;
  return v.add(shmDockOffRaw(m, shdA).multiplyScalar(shScale()).applyQuaternion(sh.Q));
}
// the diamond, about the start: the nearest point inside (cut at fore <= 0: corners left, right, toward the tail)
function shmDockDiamond(m) {
  let u = m.lat / SHDL.lat, v = m.fore / SHDL.fore;
  const a = Math.abs(u), b = Math.abs(v);
  if (a + b > 1) {
    let pa, pb;
    if (a - b >= 1) { pa = 1; pb = 0; } else if (b - a >= 1) { pa = 0; pb = 1; } else { const th = (a + b - 1) / 2; pa = a - th; pb = b - th; }
    u = Math.sign(u) * pa; v = Math.sign(v) * pb;
  }
  if (v > 0) { v = 0; u = clamp(u, -1, 1); }
  m.lat = u * SHDL.lat; m.fore = v * SHDL.fore;
}

function shmDockStart(m) {
  // one start a flight, on the missions' stream, never the same twice running
  const n = SHDL.starts.length;
  let k = Math.floor(shmRnd() * (shm.lastStart >= 0 ? n - 1 : n));
  if (shm.lastStart >= 0 && k >= shm.lastStart) k++;
  k = Math.min(n - 1, k); shm.lastStart = k;
  Object.assign(m, {
    step: "wait", t: 0, k, ext: 0, down: 0, lat: 0, fore: 0, oy: 0, inside: false, holdT: 0, settleT: 0, idleT: 0, commanded: false,
    carry: false, carryAt: null, assistM: 0, popT: -1, wasTouch: !!state.touching, lastF: -9, dragHeld: false, J: [1, 0, 0, 1],
    releaseBy: null, sounds: { clunk: 0, chime: 0 }, lit: 0, payT: -1, sparkT: -1, sFree: null, gone: false,
    offFrom: null, offT: 0, offDur: 1, joinFrom: null, foldFrom: -1, foldT: 0, foldDur: 1, undocked: false,
    camQ: null, cP: null, cL: null, cSnap: true,
  });
  flags.shmDockStart = k;
}
function shmDockSetStep(m, s) { m.step = s; m.t = 0; flags.shmStep = s; }
function shmDockFrame(m, dt) {
  m.t += dt;
  const live = m.lastF === frameCount - 1;
  m.lastF = frameCount;
  const touch = !!state.touching;
  const lifted = live && m.wasTouch && !touch;
  m.wasTouch = touch;
  const mag = touch ? Math.hypot(state.ctrlBank, state.ctrlPitch) : 0;
  const cmd = touch && mag >= SHDL.deadzone;
  if (m.dragHeld && (!touch || mag < SHDL.deadzone)) m.dragHeld = false;
  if (m.carry && (!touch || mag < SHDL.deadzone)) m.carry = false;
  // (r2) a finger dragging while docked stays the mission's until it lifts or centres, past the undock too (as A9's join)
  if (cmd && (m.step === "lit" || m.step === "done" || (m.step === "home" && !m.skipped && !m.undocked))) m.dragHeld = true;
  if (m.step === "wait") {
    m.ext = smoothstep(SHDC.riseFrom, 1, sh.doors);
    if (sh.doors < 1) m.t = 0;
    else if (m.t >= SHD.startAfter) shmDockSetStep(m, "close");
  } else if (m.step === "close") {
    m.ext = 1;
    m.down = smoothstep(0, 1, clamp(m.t / SHD.closeT, 0, 1));
    if (m.t >= SHD.closeT) {
      m.down = 1;
      shmDockSetStep(m, "aim");
      m.camQ = sh.Q.clone();   // (the cameras' frame from here: a ship he turns never swings the shot)
      m.carry = cmd; m.carryAt = cmd ? [m.lat, m.fore] : null;
      flags.shmAims = (flags.shmAims || 0) + 1;
    }
  } else if (m.step === "aim") {
    shmDockAim(m, dt, cmd, lifted);
  } else if (m.step === "join") {
    if (cmd) m.dragHeld = true;
    const u = smoothstep(0, 1, clamp(m.t / SHD.joinT, 0, 1)), T = shmDockT(m.k);
    m.lat = m.joinFrom[0] + (T[0] - m.joinFrom[0]) * u; m.fore = m.joinFrom[1] + (T[1] - m.joinFrom[1]) * u; m.oy = SHDS.gap * u;
    if (m.t >= SHD.joinT) {
      m.lat = T[0]; m.fore = T[1]; m.oy = SHDS.gap;
      shmDockSetStep(m, "lit");
      m.payT = 0; m.sounds.clunk++; thunk();
      shmDockSparks(m);
      flags.shmPayoffs = (flags.shmPayoffs || 0) + 1;
    }
  } else if (m.step === "lit") {
    m.lit = clamp(m.t / SHDS.litT, 0, 1);
    if (m.t >= SHDS.litT) { m.lit = 1; m.sounds.chime++; chime(); shmDockSetStep(m, "done"); }
  } else if (m.step === "done") {
    if (m.t >= SHDP.hold) {
      // the ship lets go by itself and sinks back; the station drifts off, still lit; the collar folds
      shmDockSetStep(m, "home");
      shmDockFree(m, true);
      shmDockOffOut(m, SHDP.undockT);
      shmDockFold(m, SHDC.downT);
    }
  }
  if (m.popT >= 0) m.popT += dt;
  if (m.payT >= 0) m.payT += dt;
  if (m.sparkT >= 0) m.sparkT += dt;
  // the offset easing out (the undock, or the house): never snapped, exactly zero at its end
  if (m.offFrom) {
    m.offT += dt;
    const k = 1 - smoothstep(0, 1, clamp(m.offT / m.offDur, 0, 1));
    m.lat = m.offFrom[0] * k; m.fore = m.offFrom[1] * k; m.oy = m.offFrom[2] * k;
    if (m.offT >= m.offDur) { m.lat = m.fore = m.oy = 0; m.offFrom = null; if (!m.skipped) m.undocked = true; flags.shmDockOffOuts = (flags.shmDockOffOuts || 0) + 1; }
  }
  if (m.foldFrom >= 0) {
    m.foldT += dt;
    m.ext = m.foldFrom * (1 - smoothstep(0, 1, clamp(m.foldT / m.foldDur, 0, 1)));
    if (m.foldT >= m.foldDur) { m.ext = 0; m.foldFrom = -1; }
  }
  // the station let go drifts on (the house: it stays where it was)
  if (m.sFree) {
    m.sFree.pos.addScaledVector(m.sFree.v, dt);
    m.sFree.spin += SHDP.spin * dt;
  }
  if (sh.w && (sh.phase === "reentry" || sh.phase === "glide" || sh.phase === "final" || sh.phase === "rollout" || sh.phase === "stopped")) m.gone = true;
  shmDockCamFrame(m, dt);
}
// THE AIM: his drag slides the ship (the drawn model) by the screen; nothing he does or does not do can fail it
function shmDockAim(m, dt, cmd, lifted) {
  const switched = m.mapView !== undefined && m.mapView !== !!state.viewChase;
  m.mapView = !!state.viewChase;
  if (!switched) shmDockMapping(m);
  const T = shmDockT(m.k);
  if (cmd && switched) m.idleT = 0;
  else if (cmd) {
    // (A1) straight at the hoop on his screen is straight at it in the slide: his drag's direction on the screen taken
    // back through the camera into the slide's plane (a straight line on the picture of a plane is a straight line in
    // it), at the slide's rate times how far he drags
    const b = clamp(state.ctrlBank, -1, 1), p = clamp(state.ctrlPitch, -1, 1), mag = Math.min(1, Math.hypot(b, p)), J = m.J;
    const det = J[0] * J[3] - J[1] * J[2];
    let wl = (J[3] * b - J[1] * p) / det, wf = (-J[2] * b + J[0] * p) / det;
    const wn = Math.hypot(wl, wf);
    if (wn > 1e-9) { const k = SHDL.rate * mag * dt / wn; m.lat += wl * k; m.fore += wf * k; }
    shmDockDiamond(m);
    m.idleT = 0;
    if (m.carry && Math.hypot(m.lat - m.carryAt[0], m.fore - m.carryAt[1]) > SHDL.carry) m.carry = false;
    if (!m.carry) m.commanded = true;
  } else {
    m.idleT += dt;
    if (m.idleT >= (m.commanded ? SHDL.back : SHDL.firstWait)) {
      const dl = T[0] - m.lat, df = T[1] - m.fore, d = Math.hypot(dl, df), step = SHDL.assistRate * dt;
      if (d > 1e-6) { const k = Math.min(1, step / d); m.lat += dl * k; m.fore += df * k; m.assistM += Math.min(d, step); flags.shmAssistDeg = (flags.shmAssistDeg || 0) + Math.min(d, step); }
      flags.shmAssistFrames = (flags.shmAssistFrames || 0) + 1;
    }
  }
  const d = Math.hypot(m.lat - T[0], m.fore - T[1]);
  const was = m.inside;
  m.inside = m.inside ? d < SHDL.rOut : d < SHDL.rIn;
  if (m.inside && !was) m.popT = 0;
  if (!m.inside) { m.holdT = 0; m.settleT = 0; return; }
  if (lifted) return shmDockRelease(m, "lift");
  if (cmd) { m.holdT += dt; m.settleT = 0; if (m.holdT >= SHDL.holdMax) return shmDockRelease(m, "hold"); }
  else { m.settleT += dt; if (m.settleT >= SHDL.settle) return shmDockRelease(m, m.assistM > 0 ? "assist" : "settle"); }
}
// which way on his screen the slide's two axes take the collar's ring, from the camera he has
const shdP0 = new THREE.Vector3(), shdP1 = new THREE.Vector3();
function shmDockRingW(m, dLat, dFore, out) {
  shmDockRing(m.ext, out).add(shdB.set(m.lat + dLat, m.oy, -(m.fore + dFore)));
  return shmWorld(out, out);
}
// (the screen's metres: x across, y up, in pixels -- each slide axis's step of one metre as the camera draws it, J)
function shmDockMapping(m) {
  camera.updateMatrixWorld();
  const hw = innerWidth / 2, hh = innerHeight / 2;
  const a = shmDockRingW(m, 0, 0, shdP0).project(camera), ax = a.x * hw, ay = a.y * hh, az = a.z;
  const bx = shmDockRingW(m, 1, 0, shdP1).project(camera), j0 = bx.x * hw - ax, j2 = bx.y * hh - ay, bz = bx.z;
  const by = shmDockRingW(m, 0, 1, shdP1).project(camera), j1 = by.x * hw - ax, j3 = by.y * hh - ay;
  if (az < 1 && bz < 1 && by.z < 1 && Math.abs(j0 * j3 - j1 * j2) > 1e-6) { m.J[0] = j0; m.J[1] = j1; m.J[2] = j2; m.J[3] = j3; }
}
function shmDockRelease(m, by) {
  m.releaseBy = by;
  flags.shmReleases = (flags.shmReleases || 0) + 1;
  flags.shmReleaseBy = by;
  m.dragHeld = !!state.touching;   // (a finger held through the join is ignored until it lifts or centres)
  m.joinFrom = [m.lat, m.fore];
  m.inside = true;
  shmDockSetStep(m, "join");
}
function shmDockOffOut(m, dur) { m.offFrom = [m.lat, m.fore, m.oy]; m.offT = 0; m.offDur = dur; }
function shmDockFold(m, dur) { m.foldFrom = m.ext; m.foldT = 0; m.foldDur = dur; }
// the station off the ship: its world place kept, drifting (`drift`) or still
function shmDockFree(m, drift) {
  if (m.sFree) return;
  const B = shm.built && shm.built.dock;
  const pos = shmWorld(shmDockPort(m.k, SHD.farUp * (1 - m.down), shdA), new THREE.Vector3());
  m.sFree = { pos, q: sh.Q.clone(), spin: 0, v: drift ? new THREE.Vector3().fromArray(SHD.drift).applyQuaternion(sh.Q) : new THREE.Vector3() };
  if (B) B.station.position.copy(pos);
}
// THE HOUSE, at any step: the ship backs straight down and away (the offset eased out), the collar folds under the
// closing doors, the station stays where it is (hidden once out of his picture); nothing is drawn of the hoop
function shmDockSkip(m) {
  shmDockFree(m, false);
  if (m.lat !== 0 || m.fore !== 0 || m.oy !== 0) shmDockOffOut(m, SHD.offOut);
  if (m.ext > 0) shmDockFold(m, SHDC.skipDownT);
  shmDockSetStep(m, "home");
  m.inside = false; m.dragHeld = false; m.carry = false;
}
// (A9) the join is the mission's own: a finger that lands in it is ignored, and held on, until it lifts or centres.
// (r2) and so are the lit, the done and the undock, until the ship is clear of the station: docked, the ship does not turn
// (the station lit stays whole in the picture; nothing of the ship swings through the station drifting off). The house
// gives the drag back at once (the turn for home is the game's own)
function shmDockDragMine(m) { return m.step === "aim" || m.step === "join" || m.step === "lit" || m.step === "done" || (m.step === "home" && !m.skipped && !m.undocked) || m.dragHeld; }
// the mission's camera, chase and seat: from the doors opening through the undock
function shmDockCamW(m) { return (m.step === "wait" && sh.doors > 0) || m.step === "close" || m.step === "aim" || m.step === "join" || m.step === "lit" || m.step === "done" || (m.step === "home" && !m.skipped && !m.undocked) ? 1 : 0; }
function shmDockAft(m) { return shmDockCamW(m) > 0; }
function shmDockHouseCalm(m) { return m.step === "close" || m.step === "aim" || m.step === "join"; }

// ---- THE CAMERAS: the satellite's fit along the dock's lines; the points precomputed (raw), moved to the world in place
let shdAimRaw = null, shdLitRaw = null;
const shdWorldPts = [];
function shmDockBall(out, c, r) { for (const [x, y, z] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) out.push(new THREE.Vector3(x, y, z).multiplyScalar(r).add(c)); }
function shmDockPts() {
  if (shdAimRaw) return;
  const R = SHDC.ringR + SHDC.ringTube, ring = shmDockRing(1, new THREE.Vector3()), ball = SHD.cam.ball;
  shdAimRaw = []; shdLitRaw = [];
  for (let k = 0; k < SHDL.starts.length; k++) {
    const out = [];
    // the collar's ring over the whole slide (its start and the three corners), at the hold and at the port
    for (const [la, fo] of [[0, 0], [-SHDL.lat, 0], [SHDL.lat, 0], [0, -SHDL.fore]]) shmDockBall(out, ring.clone().add(new THREE.Vector3(la, 0, -fo)), R * ball);
    // the hoop's rim (at its pulse's peak), the port at the hold and coming down, the tunnel's foot
    const h = shmDockHoop(k, new THREE.Vector3()), hr = SHDH.r * (1 + SHDH.pulse) * (1 + SHDH.tubeIn / 2 + SHDH.edge);
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; out.push(h.clone().add(new THREE.Vector3(Math.cos(a) * hr, 0, Math.sin(a) * hr))); }
    for (const up of [0, SHD.farUp]) shmDockBall(out, shmDockPort(k, up, new THREE.Vector3()), (SHDS.portR + SHDS.portTube) * ball);
    shmDockBall(out, shmDockPort(k, SHDS.tunnel, new THREE.Vector3()), SHDS.tunnelR * 1.5);
    shdAimRaw.push(out);
    // from the payoff: the whole station (its box, docked) and the ring at the port
    const lit = [], bb = shmDockStationBox();
    const p = shmDockPort(k, 0, new THREE.Vector3());
    for (let q = 0; q < 8; q++) lit.push(new THREE.Vector3(q & 1 ? bb.max.x : bb.min.x, q & 2 ? bb.max.y : bb.min.y, q & 4 ? bb.max.z : bb.min.z).add(p));
    shmDockBall(lit, ring.clone().add(new THREE.Vector3(shmDockT(k)[0], SHDS.gap, -shmDockT(k)[1])), R * ball);
    // (and through the undock: the ring back down at its start, up and folding into the bay)
    shmDockBall(lit, ring.clone(), R * ball);
    shmDockBall(lit, shmDockRing(0, new THREE.Vector3()), R * ball);
    shdLitRaw.push(lit);
  }
  for (let i = 0; i < 80; i++) shdWorldPts.push(new THREE.Vector3());
}
const shdFwd = new THREE.Vector3(), shdUp = new THREE.Vector3(), shdPos = new THREE.Vector3(), shdLook = new THREE.Vector3();
function shmDockCamFrame(m, dt) {
  const chase = !!state.viewChase;
  if (chase ? shm.camW <= 0 && shmDockCamW(m) <= 0 : !shmAftView()) { m.cSnap = true; return; }
  if (m.cView !== chase) { m.cView = chase; m.cSnap = true; }
  shmDockPts();
  const q = m.camQ || sh.Q, C = SHD.cam;
  shdUp.set(0, 1, 0).applyQuaternion(q);
  const e = (chase ? C.elev : C.seatElev) * DEG, az = (chase ? C.az : C.seatAz) * DEG;
  shdFwd.set(-Math.sin(az) * Math.cos(e), -Math.sin(e), -Math.cos(az) * Math.cos(e)).applyQuaternion(q);
  const wide = m.step === "lit" || m.step === "done" || m.step === "home";
  const raw = (wide ? shdLitRaw : shdAimRaw)[m.k];
  const pts = shdWorldPts.slice(0, raw.length);
  for (let i = 0; i < raw.length; i++) shmWorld(raw[i], pts[i], q);
  shmFit(shdFwd, shdUp, pts, shmRect(), shdPos, shdLook);
  shmDockFitMore(shdFwd, pts, shmRect(), shdPos, shdLook);
  shdPos.sub(sh.P); shdLook.sub(sh.P);
  if (m.cSnap || !m.cP) { m.cP = shdPos.clone(); m.cL = shdLook.clone(); m.cSnap = false; }
  else { const k = 1 - Math.exp(-dt / SHM.cam.ease); m.cP.lerp(shdPos, k); m.cL.lerp(shdLook, k); }
}
// (the satellite's fit leaves a deep set -- the whole station, 29 m across and as deep -- off centre: its eight passes
// centre on the look's depth. The dock's own passes on from where it stopped, measured from the camera it found, until the
// points' extremes sit on the rect -- the satellite's camera is not touched)
function shmDockFitMore(fwd, pts, rect, pos, look) {
  const tv = Math.tan(camera.fov * DEG / 2), th = tv * camera.aspect;
  const cx = (rect.x0 + rect.x1) / 2, cy = (rect.y0 + rect.y1) / 2, hx = (rect.x1 - rect.x0) / 2, hy = (rect.y1 - rect.y0) / 2;
  let D = pos.distanceTo(look);
  for (let it = 0; it < SHD.cam.passes; it++) {
    pos.copy(look).addScaledVector(fwd, -D);
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const p of pts) {
      shmFD.subVectors(p, pos);
      const z = Math.max(1e-3, shmFD.dot(fwd)), x = shmFD.dot(shmFR) / (z * th), y = shmFD.dot(shmFU) / (z * tv);
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
    // (the shift as seen at the points' own depth: the camera moves, so a shift of s at depth z moves them s / z)
    const zc = shmFD.subVectors(look, pos).dot(fwd);
    look.addScaledVector(shmFR, ((x0 + x1) / 2 - cx) * zc * th).addScaledVector(shmFU, ((y0 + y1) / 2 - cy) * zc * tv);
    D *= Math.max((x1 - x0) / 2 / hx, (y1 - y0) / 2 / hy) / SHD.cam.fill;
  }
  pos.copy(look).addScaledVector(fwd, -D);
}
function shmDockSeat(m, dt) {
  if (!m.cP) shmDockCamFrame(m, dt);
  camera.position.copy(sh.P).add(m.cP);
  camera.up.set(0, 1, 0).applyQuaternion(m.camQ || sh.Q);
  camera.lookAt(shmCamL0.copy(sh.P).add(m.cL));
}

// ---- built once: the station (the rocket's, scene.js, turned over on a docking tunnel), its lights, the hoop, sparks
// one geometry of boxes and cylinders, each placed (local: the port's middle at 0, up +y) and coloured per vertex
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
let shdBox = null;
function shmDockStationBox() { return shdBox; }
function shmDockEnsure() {
  return shmDockSeeded(() => {
    const S = SHDS, k = S.scale, K = S.colors, M = S.model, B = {};
    const place = (g, x, y, z, rx, ry) => { if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); g.translate(x, y, z); return g; };
    const coreY = S.tunnel + M.coreUp * k;
    // the hull: the tunnel, the core, two arms (as scene.js's), four panels open
    const hull = [
      [place(new THREE.CylinderGeometry(S.tunnelR, S.tunnelR, S.tunnel - S.portTube, 12), 0, S.portTube + (S.tunnel - S.portTube) / 2, 0), K.hull],
      [place(new THREE.CylinderGeometry(M.coreR * k, M.coreR * k, M.coreLen * k, 12), 0, coreY, 0), K.hull],
    ];
    const panels = [];
    for (const sy of [-M.armY, M.armY]) {
      hull.push([place(new THREE.BoxGeometry(M.armLen * k, M.armH * k, M.armD * k), 0, coreY + sy * k, 0), K.arm]);
      for (const sx of [-M.panelX, M.panelX]) panels.push([place(new THREE.BoxGeometry(M.panelW * k, M.panelH * k, M.panelD * k), sx * k, coreY + sy * k, 0), K.panel]);
    }
    const hg = shmDockMerge(hull.concat(panels));
    B.panelRange = hg.userData.ranges.slice(hull.length);
    B.hullMat = new THREE.MeshPhongMaterial({ vertexColors: true, flatShading: true, shininess: M.shine, specular: M.spec, emissive: S.glow });
    B.hull = new THREE.Mesh(hg, B.hullMat); B.hull.name = "shmDockHull";
    // the lights: windows round the core in rings and along the arms (both faces), the port's ring, the lamp
    const lights = [], wins = [];
    for (let r = 0; r < S.rings; r++) for (let i = 0; i < M.winPer; i++) {
      const a = i / M.winPer * Math.PI * 2 + Math.PI / M.winPer, y = S.tunnel + (M.winUp + r * (M.winSpan / Math.max(1, S.rings - 1))) * k;
      lights.push([place(new THREE.BoxGeometry(M.win[0] * k, M.win[1] * k, M.win[2] * k), Math.sin(a) * M.winR * k, y, Math.cos(a) * M.winR * k, 0, a), K.dark]);
      wins.push(new THREE.Vector3(Math.sin(a) * M.winR * k, y, Math.cos(a) * M.winR * k));
    }
    for (const sy of [-M.armY, M.armY]) for (const sx of [-1, 1]) for (let i = 0; i < S.arm; i++) for (const sz of [-1, 1]) {
      const x = sx * (M.armWin0 + i * M.armWinStep) * k, y = coreY + sy * k, z = sz * M.armWinZ * k;
      lights.push([place(new THREE.BoxGeometry(M.armWin[0] * k, M.armWin[1] * k, M.armWin[2] * k), x, y, z), K.dark]);
      wins.push(new THREE.Vector3(x, y, z));
    }
    const nWin = lights.length;
    lights.push([place(new THREE.TorusGeometry(S.portR, S.portTube, 8, 28), 0, 0, 0, Math.PI / 2), K.port]);
    lights.push([place(new THREE.OctahedronGeometry(M.lampR), 0, S.portTube + M.lampUp, S.tunnelR + M.lampOut), K.lampOff]);
    const lg = shmDockMerge(lights);
    B.lightRange = lg.userData.ranges;
    B.lights = new THREE.Mesh(lg, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })); B.lights.name = "shmDockLights";
    // the order they light in: end to end, from the port up the core and out along the arms
    B.winOrder = wins.map((w, i) => [i, w.y + Math.abs(w.x) * M.order]).sort((a, b) => a[1] - b[1]).map(([i]) => i);
    B.winJ = new Int16Array(nWin); B.winOrder.forEach((i, j) => { B.winJ[i] = j; });
    B.wins = wins; B.nWin = nWin; B.lightKey = "";
    B.station = new THREE.Group(); B.station.name = "shmDockStation"; B.station.add(B.hull); B.station.add(B.lights);
    B.station.visible = false; scene.add(B.station);
    hg.computeBoundingBox(); lg.computeBoundingBox();
    shdBox = hg.boundingBox.clone().union(lg.boundingBox);
    B.col = { dark: new THREE.Color(K.dark), lit: new THREE.Color(K.lit), port: new THREE.Color(K.port), lampOff: new THREE.Color(K.lampOff), lampOn: new THREE.Color(K.lampOn), lampDocked: new THREE.Color(K.lampDocked), panel: new THREE.Color(K.panel), gold: new THREE.Color(K.gold), tmp: new THREE.Color() };
    // the hoop: flat (its plane the collar ring's), a dark edge and a bright rim over everything, never painted
    const H = SHDH, top = (mt) => { mt.depthTest = false; mt.depthWrite = false; mt.fog = false; mt.transparent = true; return mt; };
    const flat = (g) => { g.rotateX(Math.PI / 2); return g; };
    B.hoopEdge = new THREE.Mesh(flat(new THREE.TorusGeometry(1, H.tubeIn / 2 + H.edge, 6, 64)), top(new THREE.MeshBasicMaterial({ color: TUNE.palette.ink, opacity: H.edgeOpacity })));
    B.ringGeoY = flat(new THREE.TorusGeometry(1, H.tube / 2, 6, 64)); B.ringGeoG = flat(new THREE.TorusGeometry(1, H.tubeIn / 2, 6, 64));
    B.hoopRing = new THREE.Mesh(B.ringGeoY, top(new THREE.MeshBasicMaterial({ color: TUNE.palette.warning, opacity: 1 })));
    B.hoopEdge.renderOrder = 5; B.hoopRing.renderOrder = 6;
    B.hoopEdge.visible = B.hoopRing.visible = false; scene.add(B.hoopEdge); scene.add(B.hoopRing);
    // the joint's ring of sparks: additive points, one call
    const n = SHDP.sparks, sg = new THREE.BufferGeometry();
    sg.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3)); sg.attributes.position.setUsage(THREE.DynamicDrawUsage);
    B.sparks = new THREE.Points(sg, new THREE.PointsMaterial({ map: glowTex, color: SHDP.sparkColor, size: SHDP.sparkSize, sizeAttenuation: true, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    B.sparks.frustumCulled = false; B.sparks.visible = false; B.sparks.renderOrder = 4; scene.add(B.sparks);
    B.sparkV = []; for (let i = 0; i < n; i++) B.sparkV.push(new THREE.Vector3());
    B.sparkAt = new THREE.Vector3();
    // the collar's shapes and paints (meshes of them with every model of him)
    B.tubeGeo = new THREE.CylinderGeometry(SHDC.r, SHDC.r * SHDC.flare, 1, 14); B.tubeGeo.translate(0, 0.5, 0);
    B.ringGeo = flat(new THREE.TorusGeometry(SHDC.ringR, SHDC.ringTube, 8, 32));
    B.tubeMat = new THREE.MeshLambertMaterial({ color: K.collar, emissive: SHDC.tubeGlow });
    B.ringMat = new THREE.MeshLambertMaterial({ color: K.ring, emissive: SHDC.ringGlow });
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
    c.userData.parts = { tube, ring };
    root.add(c); root.userData.collar = c;
  });
}
const shdSpinQ = new THREE.Quaternion();
function shmDockPose(m, g, seat) {
  const B = shm.built && shm.built.dock;
  if (!B) return;
  const pieces = !!state.exploding, s = shScale();
  // the collar, in the model (it moves with the drawn ship)
  const U = g && g.userData, col = U && U.collar;
  if (col) {
    col.visible = !!m && !seat && !pieces && sh.doors > SHM.doorHide;
    if (col.visible) {
      const y = shmDockRing(m.ext, shdA).y, P = col.userData.parts;
      P.tube.scale.y = Math.max(0.05, y - shdFoot.y); P.ring.position.set(shdFoot.x, y, shdFoot.z);
    }
  }
  // the station: over the bay, or let go where it was
  const st = B.station;
  st.visible = !!m && !pieces && !m.gone;
  if (st.visible) {
    st.scale.setScalar(s);
    if (m.sFree) { st.position.copy(m.sFree.pos); st.quaternion.copy(m.sFree.q).multiply(shdSpinQ.setFromAxisAngle(shmUp, m.sFree.spin)); }
    else { shmWorld(shmDockPort(m.k, SHD.farUp * (1 - m.down), shdA), st.position); st.quaternion.copy(sh.Q); }
    shmDockLights(m, B);
    // (the house pressed: once it is out of his picture, it is gone)
    if (m.skipped && m.sFree && m.t > SHD.vanish.after) {
      camera.updateMatrixWorld();
      const q = shdB.copy(st.position).project(camera), far = st.position.distanceTo(camera.position) > SHD.vanish.far * s, N = SHD.vanish.ndc;
      if (q.z >= 1 || Math.abs(q.x) > N || Math.abs(q.y) > N || far && sh.phase !== "orbit") { m.gone = true; st.visible = false; }
    }
  }
  // (A5) the rocket's own station is not drawn while this one is
  if (st.visible) { if (station.visible) { station.visible = false; shm.stationHid = true; } }
  else if (shm.stationHid) { shm.stationHid = false; station.visible = state.spaceF > 0.05; }
  // the hoop: from the aim through the join
  const hoopOn = !!m && !pieces && (m.step === "aim" || m.step === "join");
  B.hoopEdge.visible = B.hoopRing.visible = hoopOn;
  if (hoopOn) {
    const H = SHDH, green = m.inside || m.step === "join";
    const r = H.r * s * (green ? 1 : 1 + H.pulse * Math.sin((state.gameT || 0) * H.pulseRate));
    const at = shmWorld(shmDockHoop(m.k, shdA), shdC);
    for (const o of [B.hoopEdge, B.hoopRing]) { o.position.copy(at); o.quaternion.copy(sh.Q); o.scale.setScalar(r); }
    B.hoopRing.geometry = green ? B.ringGeoG : B.ringGeoY;
    B.hoopRing.material.color.setHex(green ? TUNE.palette.green : TUNE.palette.warning);
  }
  // the sparks at the joint, flying out round it
  const sp = !!m && !pieces && !m.gone && m.sparkT >= 0 && m.sparkT < SHDP.sparkLife;
  B.sparks.visible = sp;
  if (sp) {
    const pos = B.sparks.geometry.attributes.position, t = m.sparkT;
    for (let i = 0; i < B.sparkV.length; i++) { const v = B.sparkV[i]; pos.setXYZ(i, B.sparkAt.x + v.x * t, B.sparkAt.y + v.y * t, B.sparkAt.z + v.z * t); }
    pos.needsUpdate = true;
    B.sparks.material.opacity = 1 - smoothstep(0.5, 1, t / SHDP.sparkLife);
  }
}
// the station's lights: windows dark until the payoff, then lit one by one end to end; the panels gold; the port
// bright; the lamp blinking until docked, then steady green. Written only when what is drawn changes.
function shmDockLights(m, B) {
  const nLit = m.lit >= 1 ? B.nWin : Math.floor(m.lit * B.nWin);
  const docked = m.payT >= 0;
  const blink = docked ? 2 : Math.floor((state.gameT || 0) / (SHDS.blink / 2)) % 2;
  const key = nLit + "/" + blink + "/" + (docked ? 1 : 0) + "/" + m.lit.toFixed(2);
  if (key === B.lightKey) return;
  B.lightKey = key;
  const ca = B.lights.geometry.attributes.color, C = B.col, set = (rg, c) => { for (let i = rg[0]; i < rg[0] + rg[1]; i++) ca.setXYZ(i, c.r, c.g, c.b); };
  for (let w = 0; w < B.nWin; w++) set(B.lightRange[w], B.winJ[w] < nLit ? C.lit : C.dark);
  set(B.lightRange[B.nWin], C.tmp.copy(C.port).multiplyScalar(docked ? 1 : SHDS.portDim));
  set(B.lightRange[B.nWin + 1], docked ? C.lampDocked : blink ? C.lampOn : C.lampOff);
  ca.needsUpdate = true;
  const hc = B.hull.geometry.attributes.color;
  C.tmp.copy(C.panel).lerp(C.gold, m.lit);
  for (const rg of B.panelRange) for (let i = rg[0]; i < rg[0] + rg[1]; i++) hc.setXYZ(i, C.tmp.r, C.tmp.g, C.tmp.b);
  hc.needsUpdate = true;
}
function shmDockSparks(m) {
  const B = shm.built.dock;
  shmWorld(shmDockRing(1, shdA).add(shdB.set(m.lat, m.oy + SHDC.ringTube, -m.fore)), B.sparkAt);
  const right = shdB.set(1, 0, 0).applyQuaternion(sh.Q), fwd = shdC.set(0, 0, 1).applyQuaternion(sh.Q);
  for (let i = 0; i < B.sparkV.length; i++) {
    const a = i / B.sparkV.length * Math.PI * 2 + shmRnd() * SHDP.sparkJitter;
    B.sparkV[i].set(0, 0, 0).addScaledVector(right, Math.cos(a)).addScaledVector(fwd, Math.sin(a)).multiplyScalar(SHDP.sparkV * (1 - SHDP.sparkSlow + SHDP.sparkSlow * shmRnd()));
  }
  m.sparkT = 0;
}
function shmDockReset() {
  const B = shm.built && shm.built.dock;
  if (!B) return;
  B.station.visible = B.hoopEdge.visible = B.hoopRing.visible = B.sparks.visible = false;
  B.lightKey = "";
  if (shm.stationHid) { shm.stationHid = false; station.visible = state.spaceF > 0.05; }
  if (typeof vehicleModel !== "undefined" && vehicleModel && vehicleModel.userData && vehicleModel.userData.collar) vehicleModel.userData.collar.visible = false;
}
shmRegister("dock", {
  start: shmDockStart, frame: shmDockFrame, skip: shmDockSkip, reset: shmDockReset, pose: shmDockPose, cam: shmDockCamW,
  aft: shmDockAft, dragMine: shmDockDragMine, ensure: shmDockEnsure, model: shmDockModel, chase: shmSatChase, seat: shmDockSeat,
  houseCalm: shmDockHouseCalm,
  // (v238) its card: the station with its windows lit and its gold panels, tilted, the orange collar rising to its port
  // out of the open bay -- unlike the rocket's plain station card (blue panels, no bay)
  card: '<svg viewBox="0 0 220 160"><path d="M8 156 L56 118 L164 118 L212 156 Z" fill="#1f2328"/><path d="M8 156 L2 112 L48 106 L56 118 Z M212 156 L218 112 L172 106 L164 118 Z" fill="#f2f4f7" stroke="#23282f" stroke-width="3" stroke-linejoin="round"/><rect x="100" y="96" width="20" height="26" fill="#9aa2ad" stroke="#23282f" stroke-width="3"/><ellipse cx="110" cy="96" rx="17" ry="6" fill="none" stroke="#ff7a1a" stroke-width="5"/><g transform="rotate(-12 110 46)"><path d="M12 22 L50 30 L50 44 L12 36 Z M12 54 L50 50 L50 64 L12 68 Z M208 22 L170 30 L170 44 L208 36 Z M208 54 L170 50 L170 64 L208 68 Z" fill="#d4a72c" stroke="#8a6a12" stroke-width="2"/><path d="M50 47 H170" stroke="#9aa2ad" stroke-width="6"/><rect x="62" y="34" width="96" height="26" rx="12" fill="#cfd6df" stroke="#23282f" stroke-width="3"/><circle cx="76" cy="47" r="4" fill="#ffd23e"/><circle cx="92" cy="47" r="4" fill="#ffd23e"/><circle cx="108" cy="47" r="4" fill="#ffd23e"/><circle cx="124" cy="47" r="4" fill="#ffd23e"/><circle cx="140" cy="47" r="4" fill="#ffd23e"/><rect x="101" y="60" width="18" height="12" fill="#9aa2ad" stroke="#23282f" stroke-width="3"/><circle cx="110" cy="76" r="4" fill="#36c46a"/></g></svg>',
});

// THE POOL (v238): the policy "chosen" (eventpool.js) -- never drawn, he picks the mission on its card. Its members are
// events in the pool's sense, and the three rules are asked of each, begun through its card (event_pool_checks, M10).
const SHM_POOL = evpRegister({
  name: "shuttleMission", policy: "chosen", kind: "event",
  members: Object.keys(SHM_MISSIONS).map(key => ({ key, state: shm, force: () => shmForce(key) })),
});
shmLoadChoice();
shmCards();
