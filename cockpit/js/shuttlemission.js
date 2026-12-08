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
// THE SATELLITE (mission a). In orbit, the doors open: a gold satellite lies in the bay, its lamp blinking, the white
// robot arm (yellow bands, a yellow hand) folded along the port side.
//   wait     `startAfter` after the doors are open the arm reaches for it (his drag still turns the ship)
//   lift     the hand closes on it (a clank) and lifts it up out of the bay to the middle of the cap
//   aim      a glowing HOOP at one of the cap's three corners -- left, right, toward the nose (one per flight, never the
//            same twice running): put it THERE. His drag pushes the arm, by the
//            SCREEN: drag right moves it right on his screen, drag up moves it up, in the chase view and from the seat
//            alike; rate control, his command whole, never blended. The cap is a diamond cut at its middle row, so a
//            full drag in one plain direction comes to rest IN that corner. Let go -- lift the finger -- inside it and
//            the hand opens on that frame; held in it `holdMax`, or left there `settle`, it opens too. Lifted outside:
//            nothing drops. Nothing expires on him: hands-off the arm waits `firstWait` before it coasts in by itself
//            (`back` once he has pushed it), and lets go there. The house stays up, steady (it pulses again at the payoff)
//   release  the hoop pops green, a clank, the fingers open, the satellite floats free
//   unfold   its panels swing out (a beep); his drag is the ship's again once he lifts or centres it
//   done     a flash and a burst of sparks, a chime: panels lit, its tip glowing, its lamp blinking; it drifts
//            slowly up and ahead; the arm folds away. Nothing is counted; the next flight brings a fresh one.
//   the house, at any step: a satellite in the hand is whisked up and away (ship-heights clear before the doors are
//            half shut, opening as it goes -- no flash); the arm snaps down in `skipStowT`, under the closing doors; one
//            still in the bay rides home there, hidden once the doors shut; a free one is gone when the burn ends.
// THE CAMERAS fit what he needs into the part of the screen he can see (between the dash and the brow, inside the
// pillars, clear of the buttons), each looking along a line fixed in the ship's frame as it was when the aim began --
// a ship he turned before, or turns after, never swings the shot. Chase: from behind and above, eased in from the grip.
// The seat: the mission's WINDOW, high over the tail looking down into the bay, from the moment the doors
// begin to open through the payoff's hold; a cut in and out, as the seat's other beats are. Both hold the satellite at rest, every corner
// and the hoop through the aim, and the satellite let go through the payoff's sparks.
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
// THE SATELLITE
// ===========================================================================================================
const SHMA = SHM.arm, SHMS = SHM.sat, SHMI = SHM.aim, SHMR = SHM.release, SHMP = SHM.payoff;
const shmUp = new THREE.Vector3(0, 1, 0), shmZ = new THREE.Vector3(0, 0, 1);
const shmA = new THREE.Vector3(), shmB = new THREE.Vector3(), shmC = new THREE.Vector3(), shmD = new THREE.Vector3(), shmE = new THREE.Vector3();
const shmQ = new THREE.Quaternion(), shmQ2 = new THREE.Quaternion();
const shmPole = new THREE.Vector3().fromArray(SHMA.pole).normalize(), shmShoulder = new THREE.Vector3().fromArray(SHMA.shoulder), shmPivot = new THREE.Vector3().fromArray(SHMI.pivot), shmStow = new THREE.Vector3().fromArray(SHMA.stowTip);
const shmBay = new THREE.Vector3().fromArray(SHMS.bayAt);
// the satellite on its side in the bay, its dish forward: its x (the panels' hinge) up, its y (dish) to the nose
const shmQBay = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, -1), new THREE.Vector3(-1, 0, 0)));
const SHM_STEPS = ["wait", "lift", "aim", "release", "unfold", "done", "home"];

// the hand's end on the cap, in the orbiter's frame (raw), at (lat, fore) degrees: lat + to starboard, fore + to the nose
function shmCapPoint(lat, fore, out) {
  const l = lat * DEG, f = fore * DEG, R = SHMI.reach;
  return out.set(shmPivot.x + R * Math.cos(f) * Math.sin(l), shmPivot.y + R * Math.cos(f) * Math.cos(l), shmPivot.z - R * Math.sin(f));
}
function shmGrapple(out) { return out.copy(shmBay).addScaledVector(shmUp, SHMS.grip); }
function shmSpotLF(i) { const c = SHMI.corners[i]; return [SHMI.center[0] + c[0] * SHMI.lat, SHMI.center[1] + c[1] * SHMI.fore]; }
// raw (orbiter frame) -> world, as he is drawn this frame (or in the frame `q` if given)
function shmWorld(raw, out, q) { return out.copy(raw).multiplyScalar(shScale()).applyQuaternion(q || sh.Q).add(sh.P); }
// the cap: the diamond |u| + |v| <= 1, (u, v) = (lat, fore) from its middle over its half-sizes, cut at v >= vMin -- the
// nearest point inside
function shmDiamond(m) {
  let u = (m.lat - SHMI.center[0]) / SHMI.lat, v = (m.fore - SHMI.center[1]) / SHMI.fore;
  const a = Math.abs(u), b = Math.abs(v);
  if (a + b > 1) {
    let pa, pb;
    if (a - b >= 1) { pa = 1; pb = 0; } else if (b - a >= 1) { pa = 0; pb = 1; } else { const th = (a + b - 1) / 2; pa = a - th; pb = b - th; }
    u = Math.sign(u) * pa; v = Math.sign(v) * pb;
  }
  if (v < SHMI.vMin) { v = SHMI.vMin; u = clamp(u, -(1 - Math.abs(v)), 1 - Math.abs(v)); }
  m.lat = SHMI.center[0] + u * SHMI.lat; m.fore = SHMI.center[1] + v * SHMI.fore;
}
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
  // elbow up: in the plane of the reach and the arm's `pole` (up, leaning to starboard: a reach straight up
  // folds the elbow over the bay, never over the port door; its starboard if he reaches along the pole itself)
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
// where the held satellite's middle is for a hand's end there (raw): `grip` under it
function shmHeldAt(tip, out) { return out.copy(tip).addScaledVector(shmUp, -SHMS.grip); }

// ---- the mission's steps ------------------------------------------------------------------------------------------
function shmSatStart(m) {
  Object.assign(m, {
    step: "wait", t: 0, tip: shmStow.clone(), fingers: 1, held: false, inBay: true,
    lat: SHMI.center[0], fore: SHMI.center[1], spot: -1, inside: false, holdT: 0, settleT: 0, idleT: 0, commanded: false,
    carry: false, carryAt: null, assistDeg: 0, popT: -1, wasTouch: !!state.touching, lastF: -9, dragHeld: false, sx: 1, sy: 1,
    free: null, unfold: 0, lit: 0, payT: -1, sparkT: -1, stowFrom: null, stowT: 0, stowDur: SHMA.stowT, stowed: true,
    releaseBy: null, gripAt: -1, sounds: { clank: 0, release: 0, beep: 0, chime: 0 }, gone: false,
    camQ: null, cP: null, cL: null, cSnap: true,
  });
}
function shmSatSetStep(m, s) { m.step = s; m.t = 0; flags.shmStep = s; }
function shmSatFrame(m, dt) {
  m.t += dt;
  const live = m.lastF === frameCount - 1;   // (a frame skipped -- the picker held the world -- forgets the finger)
  m.lastF = frameCount;
  const touch = !!state.touching;
  const lifted = live && m.wasTouch && !touch;
  m.wasTouch = touch;
  const mag = touch ? Math.hypot(state.ctrlBank, state.ctrlPitch) : 0;
  const cmd = touch && mag >= SHMI.deadzone;
  // the drag handed back to the ship only once he lifts or centres it; a carried-over drag his own once it has too
  if (m.dragHeld && (!touch || mag < SHMI.deadzone)) m.dragHeld = false;
  if (m.carry && (!touch || mag < SHMI.deadzone)) m.carry = false;
  if (m.step === "wait") {
    m.tip.copy(shmStow);
    if (sh.doors < 1) m.t = 0;
    else if (m.t >= SHM.startAfter) { shmSatSetStep(m, "lift"); m.stowed = false; }
  } else if (m.step === "lift") {
    const u = clamp(m.t / SHMS.liftT, 0, 1), g = SHMS.gripAt;
    const grap = shmGrapple(shmE);
    if (u < g) {
      const k = smoothstep(0, 1, u / g);
      shmBez(shmStow, shmA.copy(shmStow).addScaledVector(shmUp, SHMA.bez.reach[0]), shmB.copy(grap).addScaledVector(shmUp, SHMA.bez.reach[1]), grap, k, m.tip);
      m.fingers = 1;
    } else {
      if (!m.held) {
        m.held = true; m.inBay = false; m.gripAt = m.T; m.sounds.clank++;
        stageSep();
        flags.shmGrips = (flags.shmGrips || 0) + 1;
      }
      m.fingers = Math.max(0, 1 - (u - g) * SHMS.liftT / SHMS.closeT);
      const k = smoothstep(0, 1, (u - g) / (1 - g));
      const top = shmCapPoint(SHMI.center[0], SHMI.center[1], shmC);
      shmBez(grap, shmA.copy(grap).addScaledVector(shmUp, SHMA.bez.lift[0]), shmB.copy(top).addScaledVector(shmUp, SHMA.bez.lift[1]), top, k, m.tip);
    }
    if (u >= 1) {
      shmSatSetStep(m, "aim");
      // one spot a flight, on the missions' own stream, never the same twice running
      const n = SHMI.corners.length;
      let i = Math.floor(shmRnd() * (shm.lastSpot >= 0 ? n - 1 : n));
      if (shm.lastSpot >= 0 && i >= shm.lastSpot) i++;
      m.spot = Math.min(n - 1, i); shm.lastSpot = m.spot;
      m.lat = SHMI.center[0]; m.fore = SHMI.center[1];
      // the cameras' frame, as it is now: a ship he turns from here on never swings the shot
      m.camQ = sh.Q.clone();
      // a finger already pushed over: it moves the arm, but it is not yet his first command (B-8)
      m.carry = cmd; m.carryAt = cmd ? [m.lat, m.fore] : null;
      flags.shmAims = (flags.shmAims || 0) + 1; flags.shmSpot = m.spot;
    }
  } else if (m.step === "aim") {
    shmSatAim(m, dt, cmd, lifted);
    if (m.step === "aim") shmCapPoint(m.lat, m.fore, m.tip);
  } else if (m.step === "release") {
    m.fingers = smoothstep(0, SHMR.openT, m.t);
    if (m.t >= SHMR.openT) { shmSatSetStep(m, "unfold"); shmStowBegin(m, SHMA.stowT); }
  } else if (m.step === "unfold") {
    if (m.t >= SHMR.unfoldAfter && !m.sounds.beep) { m.sounds.beep++; satBeep(); }
    if (m.t >= SHMR.unfoldAfter + SHMR.unfoldT) {
      shmSatSetStep(m, "done");
      m.payT = 0; m.sounds.chime++; chime();
      shmSparks(m);
      flags.shmPayoffs = (flags.shmPayoffs || 0) + 1;
    }
  }
  if (m.popT >= 0) m.popT += dt;
  // the satellite let go: unfolding, lit, drifting; the arm folding home
  shmSatFree(m, dt);
  shmStowFrame(m, dt);
  if (m.payT >= 0) m.payT += dt;
  if (m.sparkT >= 0) m.sparkT += dt;
  // gone when the burn ends (the way home moves him a long way: nothing of it is left floating behind)
  if (sh.w && (sh.phase === "reentry" || sh.phase === "glide" || sh.phase === "final" || sh.phase === "rollout" || sh.phase === "stopped")) m.gone = true;
  shmSatCamFrame(m, dt);
}
// THE AIM: his drag pushes the arm by the screen; nothing he does or does not do can fail it
function shmSatAim(m, dt, cmd, lifted) {
  // (the frame the view button changes the view, the camera is still the old view's: the arm waits that one frame, so
  // his drag never goes by the other view's screen)
  const switched = m.mapView !== undefined && m.mapView !== !!state.viewChase;
  m.mapView = !!state.viewChase;
  if (!switched) shmSatMapping(m);
  const spot = shmSpotLF(m.spot);
  if (cmd && switched) m.idleT = 0;
  else if (cmd) {
    m.lat += m.sx * clamp(state.ctrlBank, -1, 1) * SHMI.rate * dt;
    m.fore += m.sy * clamp(state.ctrlPitch, -1, 1) * SHMI.rate * dt;
    shmDiamond(m);
    m.idleT = 0;
    // his own command -- unless it is a drag carried over from before the aim that has not yet moved it `carry` deg
    if (m.carry && Math.hypot(m.lat - m.carryAt[0], m.fore - m.carryAt[1]) > SHMI.carry) m.carry = false;
    if (!m.carry) m.commanded = true;
  } else {
    m.idleT += dt;
    // nothing expires on him: the first wait is long; once he has pushed it, a short one
    if (m.idleT >= (m.commanded ? SHMI.back : SHMI.firstWait)) {
      const dl = spot[0] - m.lat, df = spot[1] - m.fore, d = Math.hypot(dl, df), step = SHMI.assistRate * dt;
      if (d > 1e-6) { const k = Math.min(1, step / d); m.lat += dl * k; m.fore += df * k; m.assistDeg += Math.min(d, step); flags.shmAssistDeg = (flags.shmAssistDeg || 0) + Math.min(d, step); }
      flags.shmAssistFrames = (flags.shmAssistFrames || 0) + 1;
    }
  }
  const d = Math.hypot(m.lat - spot[0], m.fore - spot[1]);
  const was = m.inside;
  m.inside = m.inside ? d < SHMI.rOut : d < SHMI.rIn;
  if (m.inside && !was) m.popT = 0;   // (the hoop turns green: one pop)
  if (!m.inside) { m.holdT = 0; m.settleT = 0; return; }
  if (lifted) return shmSatRelease(m, "lift");
  if (cmd) { m.holdT += dt; m.settleT = 0; if (m.holdT >= SHMI.holdMax) return shmSatRelease(m, "hold"); }
  else { m.settleT += dt; if (m.settleT >= SHMI.settle) return shmSatRelease(m, m.assistDeg > 0 ? "assist" : "settle"); }
}
// which way on his screen the cap's two axes go, from the camera he has (the view button never moves the arm)
const shmP0 = new THREE.Vector3(), shmP1 = new THREE.Vector3();
function shmSatMapping(m) {
  camera.updateMatrixWorld();
  const a = shmWorld(shmCapPoint(m.lat, m.fore, shmA), shmP0).project(camera);
  const bx = shmWorld(shmCapPoint(m.lat + 1, m.fore, shmB), shmP1).project(camera);
  if (Math.abs(bx.x - a.x) > 1e-5 && a.z < 1 && bx.z < 1) m.sx = Math.sign(bx.x - a.x);
  const a2 = shmWorld(shmCapPoint(m.lat, m.fore, shmA), shmP0).project(camera);
  const by = shmWorld(shmCapPoint(m.lat, m.fore + 1, shmB), shmP1).project(camera);
  if (Math.abs(by.y - a2.y) > 1e-5 && a2.z < 1 && by.z < 1) m.sy = Math.sign(by.y - a2.y);
}
function shmSatRelease(m, by) {
  m.releaseBy = by;
  flags.shmReleases = (flags.shmReleases || 0) + 1;
  flags.shmReleaseBy = by;
  m.dragHeld = !!state.touching;
  shmSatSetStep(m, "release");
  shmLetGo(m, SHMR.push, null, SHMR.bleed);
  m.sounds.release++; thunk();
}
// the satellite out of the hand: a free body, its offset from him kept in the world's frame. Pushed at `push` (game
// m/s) out along the arm, or along `dir` (raw, the ship's frame) if given; its push bleeding off over `bleed` s
function shmLetGo(m, push, dir, bleed, unfoldAfter) {
  if (!m.held) return;
  m.held = false;
  const at = shmWorld(shmHeldAt(m.tip, shmA), new THREE.Vector3());
  const out = (dir ? shmB.copy(dir) : shmB.copy(m.tip).sub(shmShoulder)).normalize().applyQuaternion(sh.Q);
  m.free = {
    off: at.sub(sh.P), v: out.clone().multiplyScalar(push), bleed, ua: unfoldAfter == null ? SHMR.unfoldAfter : unfoldAfter,
    drift: new THREE.Vector3().fromArray(SHM.drift).applyQuaternion(sh.Q),
    q0: sh.Q.clone().multiply(shmQBay), q1: sh.Q.clone(), q: sh.Q.clone().multiply(shmQBay), t: 0, spin: 0,
  };
}
function shmSatFree(m, dt) {
  const f = m.free;
  if (!f) return;
  f.t += dt;
  // its push bleeds into the slow drift; it turns its panels out to the sides as it goes
  const k = Math.min(1, dt / f.bleed);
  f.v.lerp(f.drift, k);
  f.off.addScaledVector(f.v, dt);
  f.spin += SHMR.spin * dt * smoothstep(f.ua, f.ua + SHMR.unfoldT, f.t);
  f.q.copy(f.q0).slerp(f.q1, smoothstep(0, f.ua + 0.4, f.t));
  f.q.premultiply(shmQ.setFromAxisAngle(shmUp, f.spin));
  // the panels: out with a little overshoot; lit once open
  const u = clamp((f.t - f.ua) / SHMR.unfoldT, 0, 1);
  m.unfold = u <= 0 ? 0 : u < 1 ? smoothstep(0, 1, u) * (1 + SHMR.overshoot * Math.sin(Math.PI * u)) : 1;
  m.lit = smoothstep(0.7, 1, u);
}
// the arm folding home (after a release; on the house, quickly)
function shmStowBegin(m, dur) { m.stowFrom = m.tip.clone(); m.stowT = 0; m.stowDur = dur; m.stowed = false; }
function shmStowFrame(m, dt) {
  if (!m.stowFrom) return;
  m.stowT += dt;
  const k = smoothstep(0, 1, clamp(m.stowT / m.stowDur, 0, 1));
  // up and over, then down along the port side (a straight line cuts through the bay's sill and floor), quick or slow
  shmBez(m.stowFrom, shmA.copy(m.stowFrom).addScaledVector(shmUp, SHMA.bez.stow[0]), shmB.copy(shmStow).addScaledVector(shmUp, SHMA.bez.stow[1]), shmStow, k, m.tip);
  m.fingers = Math.max(0, 1 - k * 2) * (m.held ? 0 : 1);
  if (m.stowT >= m.stowDur) { m.tip.copy(shmStow); m.stowFrom = null; m.stowed = true; m.fingers = 0; flags.shmStows = (flags.shmStows || 0) + 1; }
}
// THE HOUSE, at any step: let go what is held -- whisked up and away, ship-heights clear before the doors are half
// shut, opening as it goes -- and fold the arm home under the closing doors; no flash. Still in the bay: it rides home.
const shmSkipDir = new THREE.Vector3();
function shmSatSkip(m) {
  if (m.held) {
    shmSkipDir.copy(m.tip).sub(shmShoulder).setY(0);
    if (shmSkipDir.lengthSq() > 1e-6) shmSkipDir.normalize();
    shmSkipDir.multiplyScalar(Math.sqrt(1 - SHMR.skipUp * SHMR.skipUp)).addScaledVector(shmUp, SHMR.skipUp);
    shmLetGo(m, SHMR.skipPush * shScale(), shmSkipDir, SHMR.skipBleed, SHMR.skipUnfoldAfter);
    m.releaseBy = "house";
  }
  if (!m.stowed || m.stowFrom) shmStowBegin(m, SHMA.skipStowT);
  shmSatSetStep(m, "home");
  m.inside = false;
  m.dragHeld = false;
  m.carry = false;
}
function shmSatDragMine(m) { return m.step === "aim" || m.dragHeld; }
// the payoff's hold: from the flash until `hold` s after it
function shmSatPayHold(m) { return m.step === "done" && m.payT >= 0 && m.payT < SHMP.flashT + SHMP.hold; }
function shmSatCamW(m) {
  if (m.step === "lift") return m.held ? 1 : 0;
  return m.step === "aim" || m.step === "release" || m.step === "unfold" || shmSatPayHold(m) ? 1 : 0;
}
// the seat's mission window from the doors opening (he sees them open on it) through the payoff's flash and sparks
// (the arm is home before the hold ends: the lit satellite seen drifting off), then the cut back
function shmSatAft(m) { return (m.step === "wait" && sh.doors > 0) || m.step === "lift" || m.step === "aim" || m.step === "release" || m.step === "unfold" || shmSatPayHold(m); }
// the house is steady (shown, never pulsing) while he aims and until it has opened: it pulses again from the payoff
function shmSatHouseCalm(m) { return m.step === "aim" || m.step === "release" || m.step === "unfold"; }

// ---- THE CAMERAS: fit what he needs into what he can see -----------------------------------------------------------
// the part of the screen he can see, as ndc: between the dash and the brow, inside the pillars, beside the buttons on a
// wide screen and under them on a tall one, `pad` px in. Measured once per screen and view (never every frame).
const shmRectC = { key: "", r: { x0: -1, x1: 1, y0: -1, y1: 1 } };
function shmRect() {
  // (the key: the screen, the view, the dash, and which buttons are up -- one coming or going re-measures it)
  let btns = ""; for (const id in BUTTONS) if (el[id] && !el[id].classList.contains("hidden")) btns += id[0] + id.length;
  const W = innerWidth, H = innerHeight, key = W + "x" + H + (state.viewChase ? "c" : "s") + (el.dash && el.dash.offsetHeight ? "d" : "") + btns;
  if (shmRectC.key === key) return shmRectC.r;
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
  const p = SHM.cam.pad;
  shmRectC.r = { x0: (x0 + p) / W * 2 - 1, x1: (x1 - p) / W * 2 - 1, y0: 1 - (y1 - p) / H * 2, y1: 1 - (y0 + p) / H * 2 };
  return shmRectC.r;
}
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
// what each camera must hold, in the orbiter's frame (raw): the satellite at rest in the middle and at each corner (its
// box's corners as held), and the hoop at each corner (its rim's extremes)
let shmAimPts = null;
// (the hoop's size in the view he is looking through: the seat's window draws it `aft.spot` x)
function shmSpotView() { return state.viewChase ? 1 : SHM.aft.spot; }
function shmAimRaw() {
  const sv = shmSpotView();
  if (shmAimPts && shmAimPts.sv === sv) return shmAimPts;
  const out = [], c = new THREE.Vector3(), k = SHMS.scale, Ro = SHM.spot.r * sv * (1 + SHM.spot.tubeIn / 2 + SHM.spot.edge);
  out.sv = sv;
  const pos = [[SHMI.center[0], SHMI.center[1]]].concat(SHMI.corners.map((_, i) => shmSpotLF(i)));
  pos.forEach(([la, fo], j) => {
    const at = shmHeldAt(shmCapPoint(la, fo, new THREE.Vector3()), new THREE.Vector3());
    for (let q = 0; q < 8; q++) out.push(c.set(q & 1 ? 0.6 : -0.6, q & 2 ? 1.2 : -0.8, q & 4 ? 0.8 : -0.8).multiplyScalar(k).applyQuaternion(shmQBay).add(at).clone());
    // (the hoop faces the camera: its rim is a sphere's outline to the fit -- 26 directions round it, at its pulse's peak
    // and a little more, so no direction of view sees it narrower than it is drawn)
    if (j > 0) for (let q = 0; q < 27; q++) { if (q === 13) continue; out.push(at.clone().add(c.set(q % 3 - 1, (q / 3 | 0) % 3 - 1, (q / 9 | 0) - 1).normalize().multiplyScalar(Ro * (1 + SHM.spot.pulse) * 1.08))); }
  });
  return (shmAimPts = out);
}
// each frame: where the mission wants the chase camera and the aft window (offsets from him, world), eased
const shmCamPts = [], shmCamFwd = new THREE.Vector3(), shmCamUp = new THREE.Vector3(), shmCamPos = new THREE.Vector3(), shmCamLook = new THREE.Vector3();
const shmCamP0 = new THREE.Vector3(), shmCamL0 = new THREE.Vector3(), shmCamC = new THREE.Vector3();
// the seat window's eye (raw, the ship's frame): `dist` behind and above `look`, `elev` deg down -- lower on a taller
// screen (round 4: from a tall screen's steep line the hoop toward the nose sat on the nose; from a wide one's low line
// it met the satellite)
function shmAftEye(out) {
  const A = SHM.aft, k = clamp((camera.aspect - A.aspect[0]) / (A.aspect[1] - A.aspect[0]), 0, 1), e = (A.elev[0] + (A.elev[1] - A.elev[0]) * k) * DEG;
  return out.fromArray(A.look).add(shmFD.set(0, Math.sin(e), Math.cos(e)).multiplyScalar(A.dist));
}
// (six points `r` round `c`: a thing's size, for the fit)
function shmCamBall(pts, c, r) { for (const [x, y, z] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) pts.push(new THREE.Vector3(x, y, z).multiplyScalar(r).add(c)); }
function shmSatCamFrame(m, dt) {
  const chase = !!state.viewChase;
  if (chase ? shm.camW <= 0 && shmSatCamW(m) <= 0 : !shmAftView()) { m.cSnap = true; return; }
  if (m.cView !== chase) { m.cView = chase; m.cSnap = true; }   // (the view button: the other camera, cut to)
  const q = m.camQ || sh.Q, s = shScale(), A = SHM.aft;
  shmCamUp.set(0, 1, 0).applyQuaternion(q);
  if (chase) {
    const C = SHM.cam, e = C.elev * DEG, az = C.az * DEG;
    shmCamFwd.set(-Math.sin(az) * Math.cos(e), -Math.sin(e), -Math.cos(az) * Math.cos(e)).applyQuaternion(q);
  } else shmCamFwd.fromArray(A.look).sub(shmAftEye(shmA)).normalize().applyQuaternion(q);
  shmCamPts.length = 0;
  const B = shm.built && shm.built.satellite;
  const pts = shmCamPts;
  if (m.free && B) {
    // let go: the satellite, its panels' full span round it
    const R = 4 * SHMS.scale * s;
    for (const [x, y, z] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) pts.push(new THREE.Vector3(x, y, z).multiplyScalar(R).add(B.sat.position));
    // (round 4) and through the seat's window the hand too, folding home: where it is and where it ends (the window
    // looks at his own arm, so it never sinks under the dash on its way)
    if (!chase) { shmCamBall(pts, shmWorld(m.tip, shmCamC, q), A.hand * s); shmCamBall(pts, shmWorld(shmA.fromArray(SHMA.stowTip), shmCamC, q), A.hand * s); }
  } else if (m.step === "aim" || m.step === "lift") for (const p of shmAimRaw()) pts.push(shmWorld(p, new THREE.Vector3(), q));
  if (chase) { if (!pts.length) return; shmFit(shmCamFwd, shmCamUp, pts, shmRect(), shmCamPos, shmCamLook); }
  else {
    // the window: down into the bay at the arm and the satellite in it, the same fit as the chase camera's along this
    // window's line (round 3: a window that TURNED to hold them rolled the ship across the picture). Before the grip:
    // the satellite in the bay, `bay` m round it, and the hand. Round 4: the satellite held at the window's middle --
    // every point mirrored about it (at rest in the aim: the camera never follows his drag), `centre` of the way
    if (B && !m.free) {
      // (where the satellite lies in the bay, or will be held in the aim -- never B.sat's position before the grip: it
      // can still be the last flight's, whisked away into the distance)
      const c = shmWorld(m.held ? shmHeldAt(shmCapPoint(SHMI.center[0], SHMI.center[1], shmA), shmB) : shmB.copy(shmBay), shmCamC, q);
      if (!pts.length) {
        shmCamBall(pts, c, A.bay * s);
        shmCamBall(pts, shmWorld(m.tip, new THREE.Vector3(), q), A.hand * s);   // (the hand, its whole size)
      }
      for (let i = 0, n = pts.length; i < n; i++) pts.push(c.clone().addScaledVector(shmFD.subVectors(pts[i], c), -A.centre));
    }
    if (pts.length) shmFit(shmCamFwd, shmCamUp, pts, shmRect(), shmCamPos, shmCamLook);
    else {
      const look = shmWorld(shmA.fromArray(A.look), shmCamLook, q), eye = shmWorld(shmAftEye(shmB), shmC, q);
      const dist = eye.distanceTo(look) / s, tanH = Math.tan(camera.fov * DEG / 2) * Math.min(1, camera.aspect);
      shmCamPos.copy(look).addScaledVector(eye.sub(look), Math.max(1, A.fit / (dist * tanH)));
    }
  }
  shmCamPos.sub(sh.P); shmCamLook.sub(sh.P);
  if (m.cSnap || !m.cP) { m.cP = shmCamPos.clone(); m.cL = shmCamLook.clone(); m.cSnap = false; }
  else { const k = 1 - Math.exp(-dt / SHM.cam.ease); m.cP.lerp(shmCamPos, k); m.cL.lerp(shmCamLook, k); }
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
  camera.up.set(0, 1, 0).applyQuaternion(m.camQ || sh.Q);   // (the ship's up, as the fit assumed)
  camera.lookAt(shmCamL0.copy(sh.P).add(m.cL));
}

// ---- built once (the satellite, the hoop, the flash, the sparks; the arm's shapes and paints) ------------
function shmSatEnsure() {
  const P = TUNE.palette, B = {}, SP = SHM.spot;
  // the arm's shapes, each made along +z from its own origin (posed by pointing it), and its paints
  const box = (w, h, d) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(0, 0, d / 2); return g; };
  const cyl = (r, h) => { const g = new THREE.CylinderGeometry(r, r, h, 14); return g; };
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
  // the satellite: the rocket's own, built here once and kept (never in rocket.js's satellites[], never disposed)
  const sat = buildSatellite();
  sat.visible = false;
  const blue = [];
  sat.traverse(o => { if (o.isMesh && o.material && o.material.color && o.material.color.getHex() === 0x2b4fb0 && !blue.includes(o.material)) blue.push(o.material); });
  B.sat = sat; B.panelMats = blue.map(mt => ({ mt, e0: mt.emissive.clone() }));
  B.lamp = sat.userData.lamp; B.lampC0 = B.lamp.material.color.clone();
  scene.add(sat);
  // its tip's glow, lit at the payoff
  B.tipGlow = glowSprite(0xfff0a0, 1, 0); B.tipGlow.visible = false; scene.add(B.tipGlow);
  // THE SPOT: a HOOP -- a dark edge, a bright rim (yellow; thicker and green when it is in), drawn over everything, and
  // a faint fill; never painted (he acts on it)
  const top = (mt) => { mt.depthTest = false; mt.depthWrite = false; mt.fog = false; mt.transparent = true; return mt; };
  B.spotGlow = glowSprite(P.warning, 1, SP.fill); B.spotGlow.visible = false; B.spotGlow.renderOrder = 3; scene.add(B.spotGlow);
  B.spotEdge = new THREE.Mesh(new THREE.TorusGeometry(1, SP.tubeIn / 2 + SP.edge, 6, 48), top(new THREE.MeshBasicMaterial({ color: P.ink, opacity: 0.85 })));
  B.spotEdge.visible = false; B.spotEdge.renderOrder = 5; scene.add(B.spotEdge);
  B.ringGeoY = new THREE.TorusGeometry(1, SP.tube / 2, 6, 48); B.ringGeoG = new THREE.TorusGeometry(1, SP.tubeIn / 2, 6, 48);
  B.spotRing = new THREE.Mesh(B.ringGeoY, top(new THREE.MeshBasicMaterial({ color: P.warning, opacity: 1 })));
  B.spotRing.visible = false; B.spotRing.renderOrder = 6; scene.add(B.spotRing);
  // the payoff's one flash, and its sparks: additive points, one call
  B.flash = glowSprite(0xfff4d0, 1, 0); B.flash.visible = false; B.flash.renderOrder = 4; scene.add(B.flash);
  const n = SHMP.sparks, pos = new Float32Array(n * 3);
  const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  sg.attributes.position.setUsage(THREE.DynamicDrawUsage);
  B.sparks = new THREE.Points(sg, new THREE.PointsMaterial({ map: glowTex, color: 0xfff6c8, size: SHMP.sparkSize, sizeAttenuation: true, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  B.sparks.frustumCulled = false; B.sparks.visible = false; B.sparks.renderOrder = 4; scene.add(B.sparks);
  B.sparkV = [];
  for (let i = 0; i < n; i++) B.sparkV.push(new THREE.Vector3());
  B.sparkAt = new THREE.Vector3();
  return B;
}
// the arm, with every model of him: meshes of the shapes and paints made once
function shmSatModel(root, s) {
  const B = shm.built.satellite, G = B.geo, Mt = B.mat;
  const arm = new THREE.Group(); arm.name = "shmArm"; arm.scale.setScalar(s);
  const mk = (geo, mat, name) => { const o = new THREE.Mesh(geo, mat); o.name = name; o.castShadow = false; arm.add(o); return o; };
  const parts = {
    post: mk(G.post, Mt.slate, "armPost"), shoulder: mk(G.drum, Mt.ink, "armShoulder"), upper: mk(G.upper, Mt.white, "armUpper"),
    bandU: mk(G.band, Mt.yellow, "armBandU"),
    elbow: mk(G.drum, Mt.ink, "armElbow"), lower: mk(G.lower, Mt.white, "armLower"), bandL: mk(G.bandL, Mt.yellow, "armBandL"),
    wrist: mk(G.wrist, Mt.ink, "armWrist"),
    hand: mk(G.hand, Mt.yellow, "armHand"), fA: mk(G.finger, Mt.ink, "armFingerA"), fB: mk(G.finger, Mt.ink, "armFingerB"),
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
  // the fingers at the hand's end, opening apart across the arm's plane
  const a = (6 + SHMA.fingerOpen * clamp(fingers, 0, 1)) * DEG;
  for (const [f, sd] of [[p.fA, 1], [p.fB, -1]]) {
    const dir = shmE.copy(ik.dL).multiplyScalar(Math.cos(a)).addScaledVector(ik.n, sd * Math.sin(a)).normalize();
    shmPoint(f, shmD.copy(ik.tip).addScaledVector(ik.n, sd * 0.3).addScaledVector(ik.dL, -0.25), dir);
  }
  arm.userData.err = ik.err;
}
// every frame: the arm, the satellite, the hoop, the flash and the sparks where the mission has them
function shmSatPose(m, g, seat) {
  const B = shm.built && shm.built.satellite;
  if (!B) return;
  const U = g && g.userData, arm = U && U.arm, s = shScale();
  const pieces = !!state.exploding;
  if (arm) {
    arm.visible = !seat && !pieces;
    if (arm.visible) shmSatPoseArm(arm, m ? m.tip : shmStow, m ? m.fingers : 0);
  }
  // the satellite
  const sat = B.sat;
  const inBay = m && !m.held && !m.free;
  sat.visible = !!m && !pieces && !m.gone && (inBay ? sh.doors > SHM.doorHide : true);
  if (sat.visible) {
    sat.scale.setScalar(SHMS.scale * s);
    if (m.free) { sat.position.copy(sh.P).add(m.free.off); sat.quaternion.copy(m.free.q); }
    else { shmWorld(m.held ? shmHeldAt(m.tip, shmA) : shmBay, sat.position); sat.quaternion.copy(sh.Q).multiply(shmQBay); }
    for (const pv of sat.userData.panels) pv.scale.x = Math.max(0.03, m.unfold);
    const lk = m.lit * SHMP.lit;
    for (const p of B.panelMats) p.mt.emissive.copy(p.e0).lerp(shmLitC, lk);
    const on = Math.floor((state.gameT || 0) / (SHMP.blink / 2)) % 2 === 0;
    B.lamp.material.color.copy(on ? B.lampC0 : shmLampOff);
  }
  // the tip's glow, lit with the panels
  B.tipGlow.visible = sat.visible && m.lit > 0.05;
  if (B.tipGlow.visible) {
    B.tipGlow.position.copy(shmA.set(0, 1.0, 0).applyQuaternion(sat.quaternion).multiplyScalar(SHMS.scale * s).add(sat.position));
    B.tipGlow.scale.setScalar(SHMP.tipGlow * (1 + 0.12 * Math.sin((state.gameT || 0) * 5)));
    B.tipGlow.material.opacity = 0.85 * m.lit;
  }
  // the hoop: in the aim, and green through the let-go (round 3: no ghost in it -- it never read as the satellite)
  const SP = SHM.spot, spotOn = !!m && !pieces && m.spot >= 0 && (m.step === "aim" || m.step === "release");
  B.spotGlow.visible = B.spotRing.visible = B.spotEdge.visible = spotOn;
  if (spotOn) {
    const lf = shmSpotLF(m.spot);
    const at = shmWorld(shmHeldAt(shmCapPoint(lf[0], lf[1], shmB), shmA), shmC);
    const green = m.step === "release" || m.inside;
    const pop = m.popT >= 0 && m.popT < SP.popT ? 1 + (SP.pop - 1) * Math.sin(Math.PI * m.popT / SP.popT) : 1;
    // (every hoop the size on the screen of the left and right ones: one nearer or farther scaled by its distance)
    let ref = 0;
    for (const i of [0, 1]) { const q = shmSpotLF(i); ref += camera.position.distanceTo(shmWorld(shmHeldAt(shmCapPoint(q[0], q[1], shmD), shmD), shmE)) / 2; }
    const near = clamp(camera.position.distanceTo(at) / Math.max(1e-3, ref), SP.nearClamp[0], SP.nearClamp[1]);
    // (green, the rim is thicker and its glow pops -- the rim itself keeps its size, so it never leaves the picture)
    const r = SP.r * shmSpotView() * s * near * (green ? 1 : 1 + SP.pulse * Math.sin((state.gameT || 0) * SP.pulseRate));
    const col = green ? TUNE.palette.green : TUNE.palette.warning;
    B.spotGlow.position.copy(at); B.spotGlow.scale.setScalar(r * 2.2 * pop); B.spotGlow.material.color.setHex(col);
    for (const o of [B.spotRing, B.spotEdge]) { o.position.copy(at); o.quaternion.copy(camera.quaternion); o.scale.setScalar(r); }
    B.spotRing.geometry = green ? B.ringGeoG : B.ringGeoY;
    B.spotRing.material.color.setHex(col);
  }
  // the flash: up fast, then fading, at the satellite
  const fl = m && !pieces && !m.gone && m.payT >= 0 && m.payT < SHMP.flashT;
  B.flash.visible = !!fl;
  if (fl) {
    const u = m.payT / SHMP.flashT, k = u < SHMP.flashRise ? u / SHMP.flashRise : 1 - smoothstep(SHMP.flashRise, 1, u);
    B.flash.position.copy(sat.position); B.flash.scale.setScalar(Math.min(SHMP.flash, SHMP.flashNear * camera.position.distanceTo(sat.position)) * (0.4 + 0.6 * k)); B.flash.material.opacity = k;
  }
  // the sparks: out from where it opened, fading
  const sp = m && !pieces && !m.gone && m.sparkT >= 0 && m.sparkT < SHMP.sparkLife;
  B.sparks.visible = !!sp;
  if (sp) {
    const pos = B.sparks.geometry.attributes.position, t = m.sparkT;
    for (let i = 0; i < B.sparkV.length; i++) {
      const v = B.sparkV[i];
      pos.setXYZ(i, B.sparkAt.x + v.x * t, B.sparkAt.y + v.y * t, B.sparkAt.z + v.z * t);
    }
    pos.needsUpdate = true;
    B.sparks.material.opacity = 1 - smoothstep(0.5, 1, t / SHMP.sparkLife);
  }
}
const shmLitC = new THREE.Color(0x6fb6ff), shmLampOff = new THREE.Color(0x3a0c0a);
function shmSparks(m) {
  const B = shm.built.satellite;
  B.sparkAt.copy(sh.P).add(m.free ? m.free.off : shmA.set(0, 0, 0));
  for (const v of B.sparkV) {
    const z = shmRnd() * 2 - 1, a = shmRnd() * Math.PI * 2, r = Math.sqrt(1 - z * z);
    v.set(r * Math.cos(a), z, r * Math.sin(a)).multiplyScalar(SHMP.sparkV * (0.6 + 0.4 * shmRnd()));
  }
  m.sparkT = 0;
}
function shmSatReset() {
  const B = shm.built && shm.built.satellite;
  if (!B) return;
  B.sat.visible = false;
  for (const pv of B.sat.userData.panels) pv.scale.x = 0.03;
  for (const p of B.panelMats) p.mt.emissive.copy(p.e0);
  B.lamp.material.color.copy(B.lampC0);
  B.tipGlow.visible = B.spotGlow.visible = B.spotRing.visible = B.spotEdge.visible = B.flash.visible = B.sparks.visible = false;
  // (the model's arm: posed folded by the next pose; nothing of it is kept)
  if (typeof vehicleModel !== "undefined" && vehicleModel && vehicleModel.userData && vehicleModel.userData.arm) shmSatPoseArm(vehicleModel.userData.arm, shmStow, 0);
}

shmRegister("satellite", {
  start: shmSatStart, frame: shmSatFrame, skip: shmSatSkip, reset: shmSatReset, pose: shmSatPose, cam: shmSatCamW,
  aft: shmSatAft, dragMine: shmSatDragMine, ensure: shmSatEnsure, model: shmSatModel, chase: shmSatChase, seat: shmSatSeat,
  houseCalm: shmSatHouseCalm,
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
