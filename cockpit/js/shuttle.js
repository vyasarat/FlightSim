"use strict";
// ---------------------------------------------------------------------------
// WORKING RULES -- THE SPACE SHUTTLE (v235: stage 1, part A).
//
// A card in the picker. He stands on the launch site's pad (rocketPad/heavyPad
// answer it, and the site's own stack steps aside), beside the tower, the
// orbiter on the north face of the orange tank between its two white boosters.
//
//   pad    parked: the picker's place. Hold the throttle and it counts.
//   count  3-2-1 on the one numeral (owner "shuttle", spCountStep). The three
//          main engines light with `mainsAt` left and steam pours out of the
//          trench; let go and it stands down, free. At zero the boosters
//          light: the shockwave, the roar, lift-off.
//   climb  a PATH, not a flight model: hands-off it reaches orbit every time,
//          nothing to hold, nothing to steer. It clears the tower, rolls on to
//          its back (180 deg about its own long axis, the orbiter swinging
//          round to under the tank) and arcs over. Both boosters let go on the
//          same frame at `sepT`, tumble out, drop their parachutes and splash
//          into the SEA (terrainEff < seaLevelAt, searched along the heading),
//          then are gone. It rolls back over, heads up; and at the edge of
//          space the engines cut and the tank drops away below it (stageSep).
//   coast  the orbiter alone levels its nose, bay up, and rises
//          to its orbit, slowing to a coast.
//   orbit  stars, the Earth below (his own sphere, shEarth: the rocket's is
//          untouched), the bay doors swing open. His drag turns it gently and
//          it settles back; nothing he does can fail. The go button is a
//          HOUSE (#skipBtn, data-target "house", pulsing): shHome.
//
// THE WAY HOME (part B). The house is the only thing he presses; hands-off it
// lands, every time, at every airport, from both sides.
//   turn     the doors close and it turns TAIL-FIRST (the camera holds still, so
//            he sees it turn). The runway is chosen here: the airport nearest a
//            point `home.ahead` in front of him, its threshold the one his heading
//            arrives at (shPickRunway). Its ring path is laid then.
//   burn     its engines fire, the bass voice; nothing else moves.
//   reentry  it turns nose-forward, nose high, and sinks into the air with the
//            glow on its belly. Its start is moved, in space, where his Earth hides
//            the ground, to a curve that ENDS at the top of the ring path on the
//            path's heading, height and speed: nothing jumps that he can see
//            (shuttle_checks m). His drag swings it in lazy S-turns; nothing he
//            does can fail it.
//   glide    a glider, no engine: gravity along the path less drag (k V^2). His
//   final    stick is the plane's -- attitude targets eased by the shared
//            controlResponse / autoLevelResponse -- and NEVER blended with the
//            assist: touching, his command goes through whole; let go, the wings
//            level for `assist.back`, then pure pursuit flies the path again.
//            Energy is not his job: a speed-only helper (the speed brake) sets k
//            between its limits so a path-following glide arrives neither short
//            nor hot -- within `glide.band` of the path only; away from it the
//            glider has its plain drag (`kOff`), so a try that has left the path
//            ends in well under a minute, never a float out to sea. The home
//            arrow (main.js) points at the next ring whenever it is off screen. Slow, the nose can only come up so far (`glide.capLow`
//            at vStall: the brick mushes down): a drag up held when slow flies
//            the nose DOWN, to capLow, until the speed is back. The wheels come
//            down by themselves on short final; the flare is automatic -- and is the plane's own, the one
//            place a target is eased whatever his stick says: the PITCH target, low over a landing, toward the
//            flare's (flight.js:723-726, `targetPitch = lerp(targetPitch, 1.5, k)` on an engaged approach, stick or
//            no stick). His bank goes through whole there, as the plane's does. One difference, and it is wider:
//            the plane's flare holds only on its engaged approach to the runway; the shuttle's holds anywhere over
//            the airfield (`land.field`, the grass beside the runway too) within `headTol` of the runway's heading.
//   A LANDING is one test (shWouldLand), asked by the touchdown, the flare and
//            the crash alarm alike: wheels down, over the airfield's measured
//            flat, solid-free ground (`land.field`, per airport -- the grass
//            beside the runway counts; a standing check sweeps it), within
//            `headTol` of the runway's heading, onto dry ground, at no more than
//            `sinkMax`. The alarm is its own (shAlarm): the GROUND alarm is
//            silent exactly where he will come down on a landing; a WALL ahead
//            (the registry, as his bang asks it) always sounds, over the field
//            and rolling out too.
//   rollout  touchdown on the main wheels, the nose comes down, the drag chute
//            pops out of the tail, brakes; off the paving it is eased back to
//            the centreline as it rolls; the chute goes before the stop.
//   stopped  the celebration, then a fresh stack on the pad.
//   A MISS is the standard bang and a free try at THE LAST RING he PASSED along
//   the path, flown through or not (the first, if none), on the path's heading,
//   speed and height; a bang turning, burning or re-entering comes back at the
//   path's top. His finger is read at once, as the plane's is (a finger held
//   hard over can fly the same bang again, free); let go, it lands.
//   A glider cannot go round: off the runway's end it
//   just stops; after any stop the pad follows. Nothing counts.
//
// His drag in the climb only LEANS it (`leanPitch`/`leanYaw`, drag up = nose
// up), and only once it is over `leanFrom`, above the tower: it can never
// fail, crash or touch the tower. A bang (there is nothing in its way) is the
// standard bang and a free fresh stack on the pad.
// Every exit from every phase leaves nothing on: shReset (state.js LEAVE).
// The cameras keep the world's up: the roll never turns his picture over.
// Everything here is built the first time he picks it, on its own random
// stream (shSeeded): the load-time stream is the game's, untouched. The two
// GLBs are fetched then too (models.js modelLoad, `lazy`): their parse lands
// later, at a time the network decides, and draws ids from the runtime stream
// -- never at load, never before he has picked the shuttle; nothing seeded at
// load reads that stream after (stream_compare stays SAME).
// ---------------------------------------------------------------------------
const SH = TUNE.shuttle;
// per phase: parked (the picker's place), solid (in the one solids registry), flying (state.phase AIRBORNE)
const SH_PHASE = {
  pad:   { parked: true,  solid: false, flying: false },
  count: { parked: false, solid: false, flying: false },
  climb: { parked: false, solid: true,  flying: true },
  coast: { parked: false, solid: true,  flying: true },
  orbit: { parked: false, solid: true,  flying: true },
  // part B: the way home
  turn:    { parked: false, solid: true,  flying: true },
  burn:    { parked: false, solid: true,  flying: true },
  reentry: { parked: false, solid: true,  flying: true },
  glide:   { parked: false, solid: true,  flying: true },
  final:   { parked: false, solid: true,  flying: true },
  rollout: { parked: false, solid: true,  flying: false },
  stopped: { parked: false, solid: false, flying: false },
};
const SH_HOME_PHASES = ["turn", "burn", "reentry", "glide", "final", "rollout", "stopped"];
const sh = {
  phase: "pad", c: { t: 0 }, t: 0, ot: 0,
  mains: false, srbLit: false, srbGone: false, tankGone: false,
  B: new THREE.Vector3(), v: 0, gam: 0, az: 0, roll: 0, rollMax: 0,
  lean: { p: 0, y: 0 }, look: { yaw: 0, pitch: 0 },
  P: new THREE.Vector3(), V: new THREE.Vector3(),
  Q: new THREE.Quaternion(), qSep: new THREE.Quaternion(), qOrb: new THREE.Quaternion(), freeT: 0,
  doors: 0, boosters: [], tank: null, trailT: 0, steamT: 0,
  camOff: new THREE.Vector3(), camInit: false, seatLook: new THREE.Vector3(), seatInit: false,
  built: null, sepAt: -1, tankAt: -1, splashes: 0, chutes: 0,
  w: null,          // part B: the way home, while it is on (shHome .. the pad)
  hidRings: false,  // the plane's own rings and guide lines put away while he is in the shuttle
  m: null,          // (v236) the mission in orbit, while one is on (shuttlemission.js)
};
const shV1 = new THREE.Vector3(), shV2 = new THREE.Vector3(), shV3 = new THREE.Vector3(), shV4 = new THREE.Vector3();
const shX = new THREE.Vector3(), shY = new THREE.Vector3(), shZ = new THREE.Vector3(), shM = new THREE.Matrix4();
const shQ1 = new THREE.Quaternion(), shQ2 = new THREE.Quaternion(), shUp = new THREE.Vector3(0, 1, 0);
const shN = new THREE.Vector3(), shO = new THREE.Vector3(), shD = new THREE.Vector3();

function shActive() { return !!(state.vp && state.vp.shuttle); }
function shScale() { return MODELS.shuttleOrbiter.length / MODELS.shuttleOrbiter.raw; }
function shParked() { return (SH_PHASE[sh.phase] || SH_PHASE.pad).parked && !state.exploding; }
function shSolid() { return (SH_PHASE[sh.phase] || SH_PHASE.pad).solid; }
function shCanThrottle() { return shActive() && (sh.phase === "pad" || sh.phase === "count") && !state.exploding; }
function shHomeCan() { return shActive() && sh.phase === "orbit" && !state.exploding && !menuOpen(); }
// (the one numeral: riding it, the only count on the screen is his own)
function shCountQuiet(me) { return shActive() && me !== "shuttle" && me !== "shuttleMission"; }   // (v239: and the satellite's booster, in orbit)
spCountRegister("shuttle", () => shActive() && sh.phase === "count");

// ---- its own random stream: three.js draws Math.random for every object's id ------------------
let shSeed = 235235;
function shRnd() { shSeed = (shSeed * 1664525 + 1013904223) >>> 0; return shSeed / 4294967296; }
function shSeeded(fn) {
  const R = Math.random;
  Math.random = shRnd;
  try { return fn(); } finally { Math.random = R; }
}

// ---- the frame: X = o x (-n), Y = o (the orbiter's top), Z = -n (n: up the stack, the orbiter's nose) ----
function shBasisQ(n, o, q) {
  shZ.copy(n).negate();
  shX.crossVectors(o, shZ).normalize();
  shY.crossVectors(shZ, shX);
  shM.makeBasis(shX, shY, shZ);
  return q.setFromRotationMatrix(shM);
}
// the downrange heading, its climb axis and the orbiter's side, from gam / az / roll
function shAxes() {
  const g = sh.gam * DEG;
  shD.set(-Math.sin(sh.az), 0, -Math.cos(sh.az));
  shN.set(0, Math.cos(g), 0).addScaledVector(shD, Math.sin(g));
  const p = shV1.set(0, -Math.sin(g), 0).addScaledVector(shD, Math.cos(g));     // up-and-downrange, square to n
  const L = shV2.crossVectors(shN, p).normalize();                                // its side (west, at az 0): the roll goes past the camera
  shO.copy(p).multiplyScalar(-Math.cos(sh.roll)).addScaledVector(L, Math.sin(sh.roll)).normalize();
}

// ---- the pad ----------------------------------------------------------------------------------------
function shPadBase(out) {
  const hp = typeof heavyPad === "function" ? heavyPad() : null;
  const x = (hp ? hp.x : LSITE.x) + SH.padOff[0], z = (hp ? hp.z : LSITE.z) + SH.padOff[1];
  const y = (hp ? hp.ground : terrainEff(x, z)) + SH.baseLift;
  return out.set(x, y, z);
}
function shPadTop() { return typeof lsite !== "undefined" && lsite.padY !== undefined ? lsite.padY : shPadBase(shV4).y - SH.baseLift; }
// the orbiter's origin from the stack's base, in the current frame
function shOrbiterFromBase(out) {
  const s = shScale();
  shV3.set(SH.seat[0] * s, SH.seat[1] * s, SH.seat[2] * s).applyQuaternion(sh.Q);
  return out.copy(sh.B).add(shV3);
}
function shWritePose() {
  state.x = sh.P.x; state.y = sh.P.y; state.z = sh.P.z;
  sh.wrote = sh.wrote || new THREE.Vector3();
  sh.wrote.copy(sh.P);
  // what the rest of the game reads: heading and pitch of the nose (-Z), no bank
  const nose = shV1.set(0, 0, -1).applyQuaternion(sh.Q);
  const h = Math.hypot(nose.x, nose.z);
  if (h > 0.05) state.heading = Math.atan2(-nose.x, -nose.z);
  state.pitch = Math.atan2(nose.y, h) / DEG;
  state.bank = 0;
}

// A fresh stack on the pad: where every start, a bang and (part A) the house put him.
function shSpawn() {
  shReset();
  shEnsure();
  sh.az = SH.az * DEG; sh.gam = 0; sh.roll = 0;
  shPadBase(sh.B);
  shAxes(); shBasisQ(shN, shO, sh.Q);
  shOrbiterFromBase(sh.P);
  shWritePose();
  state.phase = "TAXI"; state.speed = 0; state.airVy = null;
  state.spaceF = 0;
  flags.shuttleSpawns = (flags.shuttleSpawns || 0) + 1;
}

// Everything of it off: the numeral, the voice, the flames and smoke, the falling boosters and tank,
// the doors, the Earth, the house. (state.js LEAVE `shuttle`, and the start of every spawn.)
function shReset() {
  if (bigNumOwner === "shuttle") { if (countdownClear("shuttle")) el.bigNum.classList.remove("sky"); }
  // (only a voice that exists is silenced: picking any vehicle runs this, and must build no rocket nodes)
  if (typeof rocketNodes !== "undefined" && rocketNodes && typeof setRocketEngine === "function") setRocketEngine(0, 0);
  sh.phase = "pad"; sh.c.t = 0; sh.t = 0; sh.ot = 0; sh.v = 0;
  sh.mains = false; sh.srbLit = false; sh.srbGone = false; sh.tankGone = false;
  sh.lean.p = sh.lean.y = 0; sh.look.yaw = sh.look.pitch = 0; sh.doors = 0; sh.rollMax = 0;
  sh.camInit = false; sh.seatInit = false; sh.sepAt = -1; sh.tankAt = -1; sh.trailT = 0; sh.steamT = 0;
  for (const b of sh.boosters) shDropPiece(b);
  sh.boosters.length = 0;
  if (sh.tank) shDropPiece(sh.tank);
  sh.tank = null;
  if (sh.built) {
    for (const p of sh.built.puffs) p.life = 0;
    sh.built.puffMesh.count = 0;
    sh.built.earth.visible = false;
    for (const c of sh.built.chutes) { c.visible = false; c.scale.set(1, 1, 1); }
    if (sh.built.rings) { sh.built.rings.visible = false; sh.built.rings.count = 0; }
  }
  if (el.skipBtn && el.skipBtn.dataset.target === "house") el.skipBtn.dataset.target = "home";
  if (el.skipBtn) el.skipBtn.removeAttribute("data-calm");
  // part B: the way home -- the glow, the window's edge, the roar and the rush, the rings, the gear, the chute,
  // the remembered ring, the camera -- all of it off
  sh.w = null; sh.burnOn = false; sh.heat = 0; sh.gear = 0; sh.chuteT = -1; sh.chuteGone = 0; sh.holdCam = 0;
  for (const m of shHeatMats) m.mat.emissive.copy(m.e0);   // (round 3: the ship's glow from within, off)
  if (sh.built && sh.built.burnGlow) for (const g of sh.built.burnGlow) g.visible = false;
  shHomeOverlay(0, 0);
  if (sh.hidRings && typeof ringsGroup !== "undefined") { ringsGroup.visible = true; guideGroup.visible = true; }
  sh.hidRings = false;
  if (typeof shmReset === "function") shmReset();   // (v236) and the mission's: nothing of it drawn, sounding or remembered
}
// the window's orange edge and the re-entry roar (shared with the rocket's capsule, which writes its own each frame:
// reentryShown is reset so the capsule's next write is never skipped as "unchanged")
function shHomeOverlay(edge, roar) {
  if (el.reentryGlow) { const o = edge < 0.02 ? 0 : edge; if (sh.edgeShown !== o) { el.reentryGlow.style.opacity = o.toFixed(2); sh.edgeShown = o; if (typeof reentryShown !== "undefined") reentryShown = -1; } }
  if (typeof setReentryRoar === "function" && (roar > 0 || sh.roarOn)) { setReentryRoar(roar); sh.roarOn = roar > 0; }
}
function shDropPiece(b) {
  if (b.pivot && b.pivot.parent) b.pivot.parent.remove(b.pivot);
  if (b.pivot) b.pivot.traverse(o => { if (o.isMesh && o.material && o.material.userData.shOwn) o.material.dispose(); });
}
// (round 3) a falling booster stays WHITE: its own copies of its materials, lit a little from within, so the side away
// from the sun is not the grass's olive bounce light (the stack's own materials are untouched)
function shKeepWhite(g) {
  g.traverse(o => {
    if (!o.isMesh || !o.material || !o.material.emissive) return;
    o.material = o.material.clone(); o.material.userData.shOwn = true;
    o.material.emissive.copy(o.material.color).multiplyScalar(SH.boosterLit);
  });
}

// ---- PART B: THE WAY HOME ----------------------------------------------------------------------------
const SHH = SH.home, SHG = SH.glide, SHP = SH.path, SHA = SH.assist, SHL = SH.land;
const shCurve = { n: 64, s: new Float32Array(65) };   // the re-entry curve's arc-length table

// The runway: the airport nearest the point `ahead` metres in front of him along his heading, and the threshold
// his heading arrives at (heading -z: the +z end, flying -z). Every runway lies on x = 0 along z (AIRPORTS).
function shPickRunway(x, z, heading) {
  const fx = -Math.sin(heading), fz = -Math.cos(heading);
  const qx = x + fx * SHH.ahead, qz = z + fz * SHH.ahead;
  let idx = 0, best = Infinity;
  for (let i = 0; i < AIRPORTS.length; i++) { const d = Math.hypot(qx, qz - AIRPORTS[i].cz); if (d < best) { best = d; idx = i; } }
  // heading along the runway's line: arrive the way he is going; heading across it: from the side he is on
  const dz = Math.abs(fz) >= SHH.pickAlong ? Math.sign(fz) : (z > AIRPORTS[idx].cz ? -1 : 1);
  return { idx, dz, qx, qz };
}
// The way down from the hand-over to the threshold, sampled every `step` m, s measured back from the threshold.
// Heights are of the orbiter's origin (its belly): wheels on the ground at `aim` past the threshold.
function shLayPath(idx, dz) {
  const ap = AIRPORTS[idx], P = SHP, tz = ap.cz - dz * TUNE.runwayLength / 2;
  const slope = Math.tan(P.slope * DEG), u1 = P.final, u2 = u1 + P.sLen, uEnd = u2 + P.lead;
  const xs = [], zs = [], ss = [];
  let s = 0, px = 0, pz = tz;
  // past the threshold too, along the runway (the pursuit's look-ahead, the flare, the roll-out)
  const past = TUNE.runwayLength + P.past;
  for (let u = -past; u <= uEnd + 1e-6; u += P.step) {
    let w = 0;
    if (u > u1 && u < u2) { const t = (u - u1) / P.sLen; w = P.amp * Math.sin(P.swings * Math.PI * t) * Math.sin(Math.PI * t); }
    const x = w, z = tz - dz * u;
    if (xs.length) s += Math.hypot(x - px, z - pz);
    else s = -past;
    xs.push(x); zs.push(z); ss.push(s); px = x; pz = z;
  }
  // re-base s on the threshold (u = 0): the samples before it were counted from -past
  const i0 = Math.round(past / P.step), s0 = ss[i0];
  const n = xs.length, X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n), S = new Float32Array(n), H = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    X[i] = xs[i]; Z[i] = zs[i]; S[i] = ss[i] - s0;
    Y[i] = ap.elev + SHL.wheel + slope * Math.max(0, S[i] + P.aim);
  }
  // heading at each sample: toward the threshold (decreasing s), the game's convention (forward = -sin h, -cos h)
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1);
    H[i] = Math.atan2(X[b] - X[a], Z[b] - Z[a]);   // (travel is toward a: forward = (X[a]-X[b], Z[a]-Z[b]) = (-sin h, -cos h))
  }
  const path = { idx, dz, tz, elev: ap.elev, X, Y, Z, S, H, n, top: n - 1, slope, rings: [] };
  // the rings: from near the top down to the last one before the threshold
  for (let sr = S[n - 1] - P.ringFirst; sr >= P.ringLast - 1e-6; sr -= P.ringEvery) {
    const i = shPathIndexAt(path, sr);
    const h = H[i];
    const nrm = new THREE.Vector3(-Math.sin(h) * Math.cos(Math.atan(slope)), -Math.sin(Math.atan(slope)), -Math.cos(h) * Math.cos(Math.atan(slope)));
    path.rings.push({ i, s: S[i], p: new THREE.Vector3(X[i], Y[i], Z[i]), n: nrm, h, eaten: false, prev: null });
  }
  return path;
}
function shPathIndexAt(path, s) {
  // S rises with i: binary search
  let lo = 0, hi = path.n - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (path.S[m] < s) lo = m; else hi = m; }
  return Math.abs(path.S[lo] - s) < Math.abs(path.S[hi] - s) ? lo : hi;
}
// the nearest sample to (x, z), searched about the last one (or everywhere, when far from it)
function shPathNearest(path, x, z, from) {
  const d2 = i => (path.X[i] - x) * (path.X[i] - x) + (path.Z[i] - z) * (path.Z[i] - z);
  let best = from === undefined || from < 0 ? -1 : from, bd = best >= 0 ? d2(best) : Infinity;
  if (best < 0 || bd > SHP.nearFar * SHP.nearFar) {
    for (let i = 0; i < path.n; i += 4) { const d = d2(i); if (d < bd) { bd = d; best = i; } }
  }
  for (let moved = true; moved;) {
    moved = false;
    for (const j of [best - 1, best + 1]) if (j >= 0 && j < path.n) { const d = d2(j); if (d < bd) { bd = d; best = j; moved = true; } }
  }
  return best;
}
// the speed the path wants at s
function shPathV(s) { return lerp(SHP.vLand, SHP.vGlide, smoothstep(0, SHP.vFrom, s)); }

// The house, pressed in orbit: the way home starts.
function shHome() {
  if (!shHomeCan()) return false;
  shmSkip();   // (v236) a mission hands back at once: the way home never waits for it
  flags.shuttleHomes = (flags.shuttleHomes || 0) + 1;
  shEnsure();
  const fwdH = state.heading;
  const pick = shPickRunway(state.x, state.z, fwdH);
  const path = shLayPath(pick.idx, pick.dz);
  sh.w = {
    t: 0, path, idx: pick.idx, dz: pick.dz, pick, fwd: fwdH, q0: sh.Q.clone(),
    last: -1, passed: -1, eaten: 0, V: 0, heading: fwdH, pitch: 0, bank: 0, gam: 0, k: SHG.kMin, iNear: path.top, sNear: path.S[path.top],
    relT: 0, vy: 0, bangPh: null, re: null, sway: { b: 0, o: 0 }, touchT: -1, tdAt: null, rollT: 0, stopT: 0, landed: false, moved: null,
    flare: false, touchdowns: [], bangs: 0, celebrated: false, startPad: null,
  };
  sh.phase = "turn"; sh.t = 0;
  flags.shuttleRunway = pick.idx; flags.shuttleArriveDz = pick.dz;
  whoosh(); chime();
  return true;
}

// After a bang: in the glide, a free try at the last ring he PASSED along the path, flown through or not (the
// first, if none) -- on the path's heading, speed and height there; turning, burning or re-entering, the top of the
// path. Anywhere else (the pad, the climb, orbit; or it was over), a fresh stack on the pad.
function shComeBack() {
  const w = sh.w, path = w.path;
  if (w.bangPh === "turn" || w.bangPh === "burn" || w.bangPh === "reentry") return { i: path.top, s: path.S[path.top], top: true };
  const r = path.rings[Math.max(0, w.passed)];
  return { i: r.i, s: r.s, p: r.p, top: false };
}
function shAfterBang() {
  const w = sh.w;
  if (!w || sh.phase === "stopped") { shSpawn(); return; }
  const c = shComeBack();
  shGlideAt(c.i);
  w.bangs++; w.bangPh = null;
  flags.shuttleRetries = (flags.shuttleRetries || 0) + 1;
  flags.shuttleRetryAt = c.s;
}
// put him into the glide at path sample i: its point, heading, angle and speed; the wheels and the chute as they
// should be there; every ring past it lit again (every reward re-arms)
function shGlideAt(i) {
  const w = sh.w, path = w.path;
  sh.P.set(path.X[i], path.Y[i], path.Z[i]);
  w.heading = path.H[i]; w.pitch = w.gam = -SHP.slope; w.bank = 0;
  w.V = shPathV(path.S[i]); w.iNear = i; w.sNear = path.S[i]; w.relT = 0; w.flare = false; w.vy = 0;
  // (his finger is read at once, as the plane's is: a finger held hard over can fly the same bang again -- free)
  w.k = SHG.kMin; w.touchT = -1; w.rollT = 0; w.stopT = 0; w.landed = false;
  sh.gear = 0; w.gearCalled = false;   // (round 3: the wheels come down again where they would, with their sound)
  sh.chuteT = -1; sh.chuteGone = 0; sh.heat = 0; sh.burnOn = false;
  for (const r of path.rings) { if (r.s < path.S[i] - 1) r.eaten = false; r.prev = null; }
  w.eaten = path.rings.filter(r => r.eaten).length;
  w.passed = Math.max(-1, path.rings.findIndex(r => r.i === i));
  sh.phase = path.S[i] <= SHP.final ? "final" : "glide"; sh.t = 0;
  sh.camInit = false; sh.seatInit = false;
  shGlidePose();
  shWritePose();   // (state and what was written agree: the next frame must not read this as a move from outside)
  state.speed = w.V; state.airVy = null;
}
// the attitude from the glide's heading, pitch and bank (the orbiter's nose is -Z)
const shEu = new THREE.Euler(0, 0, 0, "YXZ");
function shGlidePose() {
  const w = sh.w;
  shEu.set(w.pitch * DEG, w.heading, -w.bank * DEG);
  sh.Q.setFromEuler(shEu);
  forward.set(-Math.sin(w.heading) * Math.cos(w.gam * DEG), Math.sin(w.gam * DEG), -Math.cos(w.heading) * Math.cos(w.gam * DEG));
}
// a bang of his own (the ground, or the registry's wall): the standard one, his pieces gathering at the ring he
// will come back at
function shBang(x, y, z) {
  if (state.exploding) return;
  const w = sh.w;
  shatterAround(x, y, z);
  triggerExplosion(x, y, z, clamp(state.speed / 80, 0, 1));
  state.exploding = true;
  state.explodeTimer = TUNE.reassembleDelay;
  if (w) {
    w.bangPh = sh.phase;
    const c = shComeBack(), path = w.path;
    safePos.x = path.X[c.i]; safePos.y = path.Y[c.i]; safePos.z = path.Z[c.i];
  }
  else { safePos.x = x; safePos.y = y + 40; safePos.z = z; }
  shHomeOverlay(0, 0);
  sh.burnOn = false; sh.heat = 0;
  flags.shuttleBangs = (flags.shuttleBangs || 0) + 1;
}
function shWallHit() { sh.bangBy = "wall"; shBang(state.x, state.y, state.z); return true; }

// ---- the way home, frame by frame -----------------------------------------------------------------------
function shHomeFrame(dt) {
  const w = sh.w;
  sh.t += dt; w.t += dt;
  if (sh.phase === "turn") {
    // the doors close; then it turns tail-first, about the world's up, while the camera holds still
    if (w.doors0 === undefined) w.doors0 = sh.doors;
    sh.doors = w.doors0 * (1 - smoothstep(0, SHH.doorsT, sh.t));
    const u = smoothstep(SHH.turnAfter, SHH.turnAfter + SHH.turnT, sh.t);
    shQ2.setFromAxisAngle(shUp, Math.PI * u);
    sh.Q.copy(shQ2).multiply(w.q0);
    state.speed = 0;
    if (sh.t >= SHH.turnAfter + SHH.turnT) { sh.phase = "burn"; sh.t = 0; sh.burnOn = true; flags.shuttleBurns = (flags.shuttleBurns || 0) + 1; liftoffRoar(); cameraPunch(0.6); }
  } else if (sh.phase === "burn") {
    sh.doors = 0;
    if (sh.t >= SHH.burnT) { sh.burnOn = false; shReentryStart(); }
  } else if (sh.phase === "reentry") shReentryFrame(dt);
  else if (sh.phase === "glide" || sh.phase === "final") shGlideFrame(dt);
  else if (sh.phase === "rollout") shRollFrame(dt);
  else if (sh.phase === "stopped") shStoppedFrame(dt);
  shRingsFrame(dt);
}

// Re-entry: a curve from where it starts to the top of the ring path, ending on the path's heading, height and
// speed. Its start is put AHEAD of the hand-over along a blend of his heading and the path's, at his height, while
// he is in space and his Earth hides the ground: the move is never seen.
function shReentryStart() {
  const w = sh.w, path = w.path, top = path.top;
  const P1 = new THREE.Vector3(path.X[top], path.Y[top], path.Z[top]);
  const h1 = path.H[top], d1 = new THREE.Vector3(-Math.sin(h1), 0, -Math.cos(h1));
  const d0 = new THREE.Vector3(-Math.sin(w.fwd), 0, -Math.cos(w.fwd));
  const chord = d0.clone().add(d1); if (chord.lengthSq() < 1e-3) chord.copy(d1); chord.normalize();
  const D = SHH.reLen * SHH.reChord;
  const P0 = P1.clone().addScaledVector(chord, -D); P0.y = sh.P.y;
  const re = { P0, P1, T0: d0.multiplyScalar(D), T1: d1.multiplyScalar(D), len: 0, s: 0, h0: sh.P.y, from: sh.P.clone() };
  // its length, by a table, for an arc-length walk
  let L = 0, prev = shHermite(re, 0, shV1).clone();
  shCurve.s[0] = 0;
  for (let k = 1; k <= shCurve.n; k++) { const p = shHermite(re, k / shCurve.n, shV2); L += Math.hypot(p.x - prev.x, p.z - prev.z); shCurve.s[k] = L; prev.copy(p); }
  re.len = L;
  // the speed: from fast, easing to the glide's, covering exactly L in reT
  const T = SHH.reT, tau = SHH.reTau, vEnd = shPathV(path.S[top]);
  re.vEnd = vEnd; re.v0 = vEnd + (L - vEnd * T) / (tau * (1 - Math.exp(-T / tau)));
  // the move: everything of his goes with him (the world's pieces stay)
  w.moved = { from: sh.P.clone(), to: P0.clone(), spaceF: state.spaceF, earthOpaque: !!(sh.built && sh.built.earthSphere.material.opacity >= 0.999 && sh.built.earth.visible) };
  sh.P.copy(P0);
  shWritePose();
  if (typeof updateChunks === "function") updateChunks(sh.P.x, sh.P.z, true);
  if (typeof updateScenery === "function") updateScenery(sh.P.x, sh.P.z, true);
  w.re = re; w.qTail = sh.Q.clone();
  sh.phase = "reentry"; sh.t = 0;
  flags.shuttleReentries = (flags.shuttleReentries || 0) + 1;
  // the plane's rings and lines belong to the plane's destination: away while the shuttle's own are up
  if (typeof ringsGroup !== "undefined" && (ringsGroup.visible || guideGroup.visible)) { ringsGroup.visible = false; guideGroup.visible = false; sh.hidRings = true; }
}
function shHermite(re, q, out) {
  const q2 = q * q, q3 = q2 * q;
  const h00 = 2 * q3 - 3 * q2 + 1, h10 = q3 - 2 * q2 + q, h01 = -2 * q3 + 3 * q2, h11 = q3 - q2;
  return out.set(h00 * re.P0.x + h10 * re.T0.x + h01 * re.P1.x + h11 * re.T1.x, 0,
                 h00 * re.P0.z + h10 * re.T0.z + h01 * re.P1.z + h11 * re.T1.z);
}
function shReentryFrame(dt) {
  const w = sh.w, re = w.re, path = w.path, top = path.top;
  const T = SHH.reT, t = Math.min(sh.t, T), tau = SHH.reTau;
  // distance along the curve: v(t) = vEnd + (v0 - vEnd) e^(-t / tau)
  re.s = re.vEnd * t + (re.v0 - re.vEnd) * tau * (1 - Math.exp(-t / tau));
  const v = re.vEnd + (re.v0 - re.vEnd) * Math.exp(-t / tau);
  // s -> q by the table
  let k = 0; while (k < shCurve.n && shCurve.s[k + 1] < re.s) k++;
  const a = shCurve.s[k], b = shCurve.s[Math.min(shCurve.n, k + 1)];
  const q = clamp((k + (b > a ? (re.s - a) / (b - a) : 0)) / shCurve.n, 0, 1);
  const p = shHermite(re, q, shV1);
  const p2 = shHermite(re, Math.min(1, q + 0.002), shV2);
  let hd = Math.hypot(p2.x - p.x, p2.z - p.z) > 1e-6 ? Math.atan2(-(p2.x - p.x), -(p2.z - p.z)) : path.H[top];
  if (q >= 0.998) hd = path.H[top];
  // height: level at the start, the path's angle at the end
  const D = re.len, m1 = -path.slope;
  const q2 = q * q, q3 = q2 * q;
  const y = (2 * q3 - 3 * q2 + 1) * re.h0 + (-2 * q3 + 3 * q2) * path.Y[top] + (q3 - q2) * D * m1;
  // his drag: lazy S-turns, sideways at most `off`, all of it gone by the hand-over
  const S = SHH.sway, sw = w.sway;
  const bWant = state.touching ? clamp(state.ctrlBank, -1, 1) * S.bank : 0;
  sw.b += (bWant - sw.b) * Math.min(1, S.ease * dt);
  const room = S.off * (1 - smoothstep(S.gone[0], S.gone[1], q));
  sw.o += sw.b / S.bank * S.rate * dt;
  if (!state.touching) sw.o *= Math.exp(-dt * S.home);
  sw.o = clamp(sw.o, -room, room);
  const sx = Math.cos(hd), sz = -Math.sin(hd);   // his right, square to the curve
  sh.P.set(p.x + sx * sw.o, y, p.z + sz * sw.o);
  if (w.reOff) sh.P.add(w.reOff);
  // the heading he shows: the curve's, swung by his sway's rate
  const swing = Math.atan2(sw.b / S.bank * S.rate, Math.max(v, 60));
  w.heading = hd - swing; w.V = v;
  // attitude: nose forward, nose high; settling to the glide's angle for the hand-over
  const nose = lerp(SHH.reNose, -SHP.slope, smoothstep(0.7, 1, q));
  w.pitch = nose; w.bank = sw.b; w.gam = Math.atan2(y - (sh.reY === undefined ? y : sh.reY), Math.max(1e-3, v * dt)) / DEG;
  sh.reY = y;
  shEu.set(nose * DEG, w.heading, -sw.b * DEG);
  shQ1.setFromEuler(shEu);
  sh.Q.copy(w.qTail).slerp(shQ1, smoothstep(0, SHH.flipT, sh.t));
  forward.set(-Math.sin(w.heading), 0, -Math.cos(w.heading));
  state.speed = v;
  // the glow on its belly: up, then gone before the glide
  const G = SHH.glow;
  sh.heat = G.peak * smoothstep(G.rise[0], G.rise[1], q) * (1 - smoothstep(G.fall[0], G.fall[1], q));
  if (q >= 1 || sh.t >= T) {
    sh.heat = 0; sh.reY = undefined;
    w.iNear = top; w.sNear = path.S[top];
    w.heading = path.H[top]; w.pitch = w.gam = -SHP.slope; w.bank = 0; w.V = re.vEnd; w.relT = SHA.back;
    sh.P.set(path.X[top], path.Y[top], path.Z[top]);
    if (w.reOff) sh.P.add(w.reOff);
    sh.phase = "glide"; sh.t = 0;
    flags.shuttleHandovers = (flags.shuttleHandovers || 0) + 1;
    shGlidePose();
  }
}

// The glider. His stick is the plane's; the assist flies the path only when he has let go (after `back`).
function shGlideFrame(dt) {
  const w = sh.w, path = w.path, G = SHG, A = SHA;
  const P = sh.P;
  w.iNear = shPathNearest(path, P.x, P.z, w.iNear);
  w.sNear = path.S[w.iNear];
  const yPath = path.Y[w.iNear];
  const ground = Math.max(terrainEff(P.x, P.z), seaLevelAt(P.x, P.z));
  const agl = P.y + shV3.set(0, -SHL.wheel * sh.gear, SHL.wheelZ).applyQuaternion(sh.Q).y - ground;
  // ---- targets: his whole, or (let go long enough) the path's
  let tBank = 0, tPitch = 0, resp;
  if (state.touching) {
    tBank = clamp(state.ctrlBank, -1, 1) * G.bankLimit;
    tPitch = state.ctrlPitch >= 0 ? clamp(state.ctrlPitch, 0, 1) * G.pitchLimit : clamp(state.ctrlPitch, -1, 0) * G.diveLimit;
    resp = TUNE.controlResponse; w.relT = 0;
  } else {
    w.relT += dt;
    resp = TUNE.autoLevelResponse;
    if (w.relT >= A.back) {
      // pure pursuit: a point down the path
      const L = Math.max(A.lookMin, w.V * A.look);
      const j = shPathIndexAt(path, w.sNear - L);
      const tx = path.X[j], tz = path.Z[j];
      const want = Math.atan2(-(tx - P.x), -(tz - P.z));
      const e = wrapPi(want - w.heading);
      const dist = Math.max(A.distMin, Math.hypot(tx - P.x, tz - P.z));
      // (facing away -- past 90 deg off -- sin(e) shrinks toward nothing: it turns back at its fullest instead)
      const omega = 2 * w.V * (Math.abs(e) > Math.PI / 2 ? Math.sign(e) : Math.sin(e)) / dist;   // rad/s
      tBank = clamp(-omega / (G.turnRateDeg * DEG) * G.bankLimit, -G.bankLimit * A.bankMax, G.bankLimit * A.bankMax);
      tPitch = -SHP.slope + clamp((yPath - P.y) * A.kH, -A.gMax, A.gMax);
      flags.shuttleAssistFrames = (flags.shuttleAssistFrames || 0) + 1;
    }
  }
  // the envelope: slow, the nose can only come up so far (a limit, never a vote: it applies to whoever flies)
  const cap = lerp(G.capLow, G.pitchLimit, clamp((w.V - G.vStall) / (G.vFull - G.vStall), 0, 1));
  tPitch = clamp(tPitch, -G.diveLimit, cap);
  // ---- the auto-flare: over the airfield, wheels down, pointing along it, low (what counts as a landing)
  const along = (P.z - path.tz) * path.dz;          // metres past the threshold
  const lat = P.x;
  const lined = shWouldLand(0);
  let flareK = 0;
  const glideAngle = tPitch;   // (the angle it would glide at: the flare settles from this rate, whatever the nose shows)
  if (lined && agl < SHL.flareAgl && sh.gear >= 1) {
    flareK = 1 - clamp(agl / SHL.flareAgl, 0, 1);
    // (the plane's own flare, flight.js:723-726: its pitch target eased to the flare's whatever the stick says; his bank
    // goes through whole, as the plane's does. Wider than the plane's: anywhere over the field within headTol, not only
    // on an engaged approach to the runway)
    tPitch = lerp(tPitch, SHL.flarePitch, flareK);
    if (!w.flare) { w.flare = true; flags.shuttleFlares = (flags.shuttleFlares || 0) + 1; }
  }
  const k = Math.min(1, resp * dt);
  w.bank += (tBank - w.bank) * k;
  w.pitch += (tPitch - w.pitch) * k;
  w.heading -= G.turnRateDeg * DEG * (w.bank / G.bankLimit) * dt;
  // ---- energy: the speed brake sets drag between its limits (a speed-only helper: it never steers)
  const V = Math.max(w.V, 20), gam = w.pitch * DEG;
  const Ew = 0.5 * (V * V - shPathV(w.sNear) ** 2) + G.g * (P.y - yPath);
  const lossWant = G.g * Math.sin(path.slope === 0 ? 0 : Math.atan(path.slope)) * V + G.kE * Ew;
  // (round 3) ... and only on the way down drawn for him: within `band` of the path (the aiming hands' worst excursion,
  // with margin). Away from it the glider has its plain drag, `kOff` -- no helper holding a slow, flat float for minutes
  // out over the sea -- so a try that has left the path comes down in well under a minute. (Drag only: it never steers.)
  const off = smoothstep(G.band, G.band + G.bandEase, Math.hypot(P.x - path.X[w.iNear], P.z - path.Z[w.iNear]));
  w.k = lerp(clamp(lossWant / (V * V * V), G.kMin, G.kMax), G.kOff, off);
  let vy;
  if (flareK > 0) {
    // the flare: nose up, settling at the flare's sink, the speed bleeding off
    vy = lerp(V * Math.sin(Math.min(glideAngle, w.pitch) * DEG), -SHL.flareSink, flareK);
    w.V += (-G.g * vy / V - Math.max(w.k, G.kMax * SHL.flareBrake) * V * V) * dt;
  } else {
    vy = V * Math.sin(gam);
    w.V += (-G.g * Math.sin(gam) - w.k * V * V) * dt;
  }
  w.gam = Math.asin(clamp(vy / V, -1, 1)) / DEG; w.vy = vy;
  const vh = Math.sqrt(Math.max(0, V * V - vy * vy));
  P.x += -Math.sin(w.heading) * vh * dt;
  P.z += -Math.cos(w.heading) * vh * dt;
  P.y += vy * dt;
  state.speed = w.V;
  // ---- the wheels: down by themselves on short final (or low anywhere)
  const gearWant = (sh.phase === "final" && w.sNear < SHL.gearS && Math.abs(lat) < SHL.gearLat) || agl < SHL.gearAgl;
  if (gearWant && !w.gearCalled) { w.gearCalled = true; gearSound(true); flags.shuttleGearDowns = (flags.shuttleGearDowns || 0) + 1; w.gearAt = { s: w.sNear, agl: +agl.toFixed(1) }; }
  if (w.gearCalled) sh.gear = Math.min(1, sh.gear + dt / SHL.gearT);
  if (sh.phase === "glide" && w.sNear <= SHP.final) { sh.phase = "final"; flags.shuttleFinals = (flags.shuttleFinals || 0) + 1; }
  shGlidePose();
  // ---- the ground: on the airfield, on the wheels, a landing; anywhere else, a bang and the last ring passed
  const wheelsNow = P.y + shV3.set(0, -SHL.wheel * sh.gear, SHL.wheelZ).applyQuaternion(sh.Q).y;
  if (wheelsNow <= ground) {
    if (shWouldLand(-vy)) {
      P.y += ground - wheelsNow;
      w.landed = true; w.touchT = 0; w.rollT = 0; w.tdPitch = w.pitch;
      const td = { idx: w.idx, dz: w.dz, along: +along.toFixed(1), lat: +lat.toFixed(1), v: +w.V.toFixed(1), sink: +(-vy).toFixed(2), rings: w.eaten, of: path.rings.length };
      w.touchdowns.push(td); flags.shuttleTouchdown = td;
      flags.shuttleLandings = (flags.shuttleLandings || 0) + 1;
      sh.phase = "rollout"; sh.t = 0;
      chirp();
      if (typeof tyrePuffAt === "function") { shV3.set(0, -SHL.wheel, SHL.wheelZ).applyQuaternion(sh.Q).add(P); tyrePuffAt(shV3.x, shV3.y - 0.4, shV3.z); }
      if (w.eaten >= SHL.chordRings) landingChord();
    } else {
      sh.bangBy = "ground"; shBang(P.x, Math.max(P.y - 2, ground + 1), P.z);
    }
  }
}

// On the runway: the nose comes down, the chute pops out of the tail, the brakes; it stops on the runway.
function shRollFrame(dt) {
  const w = sh.w, path = w.path, P = sh.P;
  w.rollT += dt;
  const R = SHL.roll, rwyH = path.dz < 0 ? 0 : Math.PI;
  // along the runway, and (off the paving, on the grass) eased back toward its centreline: aimed at a point on it ahead
  const look = Math.max(R.centreMin, w.V * R.centreLook);
  const back = clamp(Math.atan2(P.x, look), -R.centreMax * DEG, R.centreMax * DEG);   // (+x of it: turn toward -x)
  const want = rwyH + (path.dz < 0 ? 1 : -1) * back * (w.V > 1 ? 1 : 0);
  w.heading += wrapPi(want - w.heading) * Math.min(1, R.head * dt);
  w.bank += (0 - w.bank) * Math.min(1, R.bank * dt);
  w.pitch = (w.tdPitch || 0) * (1 - smoothstep(0, SHL.derotT, w.rollT));
  const along = (P.z - path.tz) * path.dz;
  // the drag chute: out after the main wheels are on, gone before the stop
  if (sh.chuteT < 0 && w.rollT >= SHL.chuteAfter && w.V > SHL.chuteOff) { sh.chuteT = 0; chutePop(true); flags.shuttleDragChutes = (flags.shuttleDragChutes || 0) + 1; w.chuteAtV = +w.V.toFixed(1); w.chuteAtRoll = +w.rollT.toFixed(2); }
  if (sh.chuteT >= 0) sh.chuteT += dt;
  const chuteOut = sh.chuteT >= 0 && !sh.chuteGone;
  if (chuteOut && w.V <= SHL.chuteOff) { sh.chuteGone = 1e-6; flags.shuttleChuteDrops = (flags.shuttleChuteDrops || 0) + 1; rustle(); }
  if (sh.chuteGone > 0) sh.chuteGone += dt;
  let decel = SHL.brake * smoothstep(0, R.brakeIn, w.rollT) + (chuteOut ? SHL.chuteK * w.V * w.V * smoothstep(0, R.chuteIn, sh.chuteT) : 0);
  if (along > TUNE.runwayLength || !shOnField(P.x, along, 0)) decel += SHL.offEnd;   // off the end (or the field): it just stops
  // (round 3) ... and whatever it touched down at, it is stopped by `stopBy` past the runway's far end: the measured
  // flat, solid-free ground ends not far beyond it (speed only: it never steers)
  const left = TUNE.runwayLength + SHL.stopBy - along;
  decel = Math.max(decel, left > 1 ? w.V * w.V / (2 * left) : w.V / Math.max(dt, 1e-3));
  w.V = Math.max(0, w.V - decel * dt);
  P.x += -Math.sin(w.heading) * w.V * dt;
  P.z += -Math.cos(w.heading) * w.V * dt;
  const ground = Math.max(terrainEff(P.x, P.z), seaLevelAt(P.x, P.z));
  w.gam = 0;
  state.speed = w.V;
  shGlidePose();
  P.y = ground - shV3.set(0, -SHL.wheel, SHL.wheelZ).applyQuaternion(sh.Q).y;   // on its main wheels, the nose coming down
  if (w.V <= 0.05) {
    w.V = 0; sh.phase = "stopped"; sh.t = 0; w.stopT = 0;
    w.stopAt = { along: +along.toFixed(1), lat: +P.x.toFixed(1), chuteGone: sh.chuteT < 0 || sh.chuteGone > 0 };
    flags.shuttleStops = (flags.shuttleStops || 0) + 1;
    shCelebrate(w.idx);
  }
}
function shStoppedFrame(dt) {
  const w = sh.w;
  w.stopT += dt;
  state.speed = 0;
  if (sh.chuteGone > 0) sh.chuteGone += dt;
  shGlidePose();
  if (w.stopT >= SHL.stopT) { flags.shuttleBackToPad = (flags.shuttleBackToPad || 0) + 1; shSpawn(); }
}
// the payoff the plane gets: confetti, a cheer, the airport's fireworks (London's are its own, at its runway)
function shCelebrate(idx) {
  if (typeof confettiBurst === "function") confettiBurst();
  if (typeof cheer === "function") cheer();
  const a = typeof airports !== "undefined" ? airports.find(r => r.idx === idx) : null;
  if (a) arrivalShow(idx);
  else if (typeof fwQueue !== "undefined") {
    const ap = AIRPORTS[idx];
    for (let i = 0; i < 7; i++) {
      fwQueue.push({ t: 0.3 + i * 0.55, x: (ap.side || 1) * (150 + (shRnd() - 0.5) * 160), y: ap.elev + 70 + shRnd() * 50, z: ap.cz + (shRnd() - 0.5) * 300, c: fireworkColors[i % fireworkColors.length] });
      fireworkSound(0.3 + i * 0.55 - 1.0 > 0 ? i * 0.55 - 0.7 : 0);
    }
  }
  flags.shuttleCelebrations = (flags.shuttleCelebrations || 0) + 1;
}

// The rings: one instanced mesh, the next one pulsing; flown through (crossing its plane inside it), it turns green,
// plays the next note and is remembered as THE LAST RING.
const shRingC = new THREE.Color(), shHeatC = new THREE.Color(0xff6a20);
const shHeatMats = [];   // (round 3) every orbiter material re-entry has lit from within, with its own emissive: put back by shReset
let shRingO = null;   // (an Object3D draws Math.random for its id: made in shEnsure, on the shuttle's own stream)
function shRingsFrame(dt) {
  const w = sh.w, B = sh.built;
  if (!w || !B || !B.rings) return;
  const path = w.path, rings = path.rings;
  const showRings = (sh.phase === "reentry" && w.re && w.re.s > w.re.len * SHH.ringsShowAt) || sh.phase === "glide" || sh.phase === "final";
  B.rings.visible = showRings && !state.exploding;
  // passed: the last ring behind him along the path, while he is anywhere near it (flown through or not) -- the one
  // a bang brings him back at
  if ((sh.phase === "glide" || sh.phase === "final") && !state.exploding &&
      Math.hypot(sh.P.x - path.X[w.iNear], sh.P.z - path.Z[w.iNear]) <= SHP.passWin) {
    for (let k = rings.length - 1; k > w.passed; k--) if (rings[k].s >= w.sNear) { w.passed = k; break; }
  }
  // flown through
  if ((sh.phase === "glide" || sh.phase === "final") && !state.exploding) {
    for (let k = 0; k < rings.length; k++) {
      const r = rings[k];
      const dx = sh.P.x - r.p.x, dy = sh.P.y - r.p.y, dz = sh.P.z - r.p.z;
      const d = dx * r.n.x + dy * r.n.y + dz * r.n.z;
      if (!r.eaten && r.prev !== null && r.prev < 0 && d >= 0) {
        const lx = dx - r.n.x * d, ly = dy - r.n.y * d, lz = dz - r.n.z * d;
        if (Math.hypot(lx, ly, lz) <= SHP.ringR * SHP.ringTol) {
          r.eaten = true; w.eaten++; w.last = k;
          ringNote(w.eaten - 1);
          flags.shuttleRings = (flags.shuttleRings || 0) + 1;
        }
      }
      r.prev = d;
    }
  }
  let next = -1;
  for (let k = 0; k < rings.length; k++) if (!rings[k].eaten && rings[k].s < w.sNear + SHP.nextWin) { next = k; break; }
  w.next = next;
  if (!B.rings.visible) return;
  for (let k = 0; k < rings.length; k++) {
    const r = rings[k];
    shRingO.position.copy(r.p);
    shRingO.lookAt(shV1.copy(r.p).add(r.n));
    // (round 2) the next ring is the clearest thing on screen: full size, bright, pulsing; the ones after it smaller
    // and quieter; one behind him shrinks away (a flown one, green, as it goes)
    const behind = w.sNear - r.s < 0 ? r.s - w.sNear : 0;
    const sc = k === next ? 1 + SHP.ringPulse * Math.sin(state.gameT * 6)
             : behind > 0 ? Math.max(0.001, 1 - behind / SHP.ringGone) : SHP.ringAhead;
    shRingO.scale.setScalar(sc);
    shRingO.updateMatrix();
    B.rings.setMatrixAt(k, shRingO.matrix);
    B.rings.setColorAt(k, shRingC.setHex(r.eaten ? 0x3fdc6a : k === next ? 0x36e0ff : SHP.ringAheadColor));
  }
  B.rings.count = rings.length;
  B.rings.instanceMatrix.needsUpdate = true;
  if (B.rings.instanceColor) B.rings.instanceColor.needsUpdate = true;
}
// the window's edge, the roar, the rush: what the way home sounds and looks like, each frame
function shHomeFx() {
  const w = sh.w;
  if (!w || state.exploding) { shHomeOverlay(0, 0); return; }
  const edge = sh.heat * SHH.vignette * (state.viewChase ? 0.5 : 1);
  let roar = 0;
  if (sh.phase === "reentry") roar = Math.max(sh.heat * SHH.roar, SHH.rush);
  else if (sh.phase === "glide" || sh.phase === "final") roar = SHH.rush * clamp(w.V / SHP.vGlide, 0.4, 1.2);
  else if (sh.phase === "rollout") roar = SHH.rush * 0.6 * clamp(w.V / SHP.vLand, 0, 1);
  shHomeOverlay(edge, roar);
}
// WHAT COUNTS AS A LANDING -- one test, asked by the touchdown, the auto-flare and the alarm: the wheels down, over
// the airfield's flat, solid-free ground (SHL.field, measured per airport), pointing along the runway within headTol,
// over dry ground, coming down no faster than sinkMax.
function shOnField(lat, along, margin) {
  const F = SHL.field[sh.w ? sh.w.idx : 0] || SHL.field[0];
  return lat >= F.lat[0] - margin && lat <= F.lat[1] + margin && along >= -SHL.fieldEnd[0] - margin && along <= TUNE.runwayLength + SHL.fieldEnd[1] + margin;
}
function shWouldLand(sink, x, z) {
  const w = sh.w; if (!w) return false;
  if (x === undefined) { x = sh.P.x; z = sh.P.z; }
  const path = w.path, along = (z - path.tz) * path.dz;
  if (!shOnField(x, along, 0) || sh.gear < 0.99) return false;
  if (Math.abs(wrapPi(w.heading - (path.dz < 0 ? 0 : Math.PI))) > SHL.headTol * DEG) return false;
  if (terrainEff(x, z) < seaLevelAt(x, z)) return false;
  return sink <= SHL.sinkMax;
}
// THE ALARM (flight.js updateCrashWarning hands it here, as it hands the helicopter's to heliWarnAhead): asked the
// way he bangs. Up there -- the pad, the climb, orbit, the turn, the burn, re-entry -- nothing can be hit: silent.
// On the way down and rolling out, two questions:
//   a WALL ahead (shWarnAhead): always, over the field and on it too -- the registry bangs him anywhere;
//   the GROUND ahead (the plane's own two tests): never where coming down would be a landing (shGroundMuted).
function shAlarm() {
  if (!shActive() || !sh.w || state.exploding) return false;
  const ph = sh.phase;
  if (ph !== "glide" && ph !== "final" && ph !== "rollout") return false;
  const vx = forward.x * state.speed, vy = forward.y * state.speed, vz = forward.z * state.speed;
  if (shWarnAhead(vx, vy, vz)) return true;
  if (ph === "rollout" || shGroundMuted()) return false;
  const agl = state.y - Math.max(terrainEff(state.x, state.z), TUNE.waterLevel);
  if (vy < -0.5 && agl / -vy < TUNE.crashWarnTime) return true;
  for (let t = 0.5; t <= TUNE.crashWarnTime; t += 0.5) {
    const px = state.x + vx * t, pz = state.z + vz * t, py = state.y + vy * t;
    if (py - Math.max(terrainEff(px, pz), TUNE.waterLevel) < TUNE.terrainClearance) return true;
  }
  return false;
}
// the GROUND alarm's mute: silent exactly when coming down would be a landing -- asked where he WILL come down (his
// line carried on to the ground, at the flare's sink once the flare holds him, no further than the alarm looks), at
// the sink the flare leaves him. Drifting off the field's edge in a flare, the alarm sounds as soon as the place he
// will come down is off it -- not when he crosses it. (Walls are never muted: shWarnAhead.)
function shGroundMuted() {
  if (!shActive() || !sh.w) return false;
  const P = sh.P, agl = P.y + shV3.set(0, -SHL.wheel * sh.gear, SHL.wheelZ).applyQuaternion(sh.Q).y - Math.max(terrainEff(P.x, P.z), TUNE.waterLevel);
  const sink = Math.max(SHL.flareSink, -(sh.w.vy || 0));
  const t = clamp(agl / sink, 0, TUNE.crashWarnTime), vh = Math.sqrt(Math.max(0, sh.w.V * sh.w.V - (sh.w.vy || 0) ** 2));
  return shWouldLand(SHL.flareSink, P.x - Math.sin(sh.w.heading) * vh * t, P.z - Math.cos(sh.w.heading) * vh * t);
}
// a wall ahead of him: the one solids question his bang is asked, along his line, from where he is, with a margin (a
// thin crane's jib taken in a banked turn is beside his line, not on it). Rolling out, asked from the wheels up, as
// the roll-out's own resolveSolidWalls asks it.
function shWarnAhead(vx, vy, vz) {
  if (!shActive() || !sh.w || !(sh.phase === "glide" || sh.phase === "final" || sh.phase === "rollout")) return false;
  const base = sh.phase === "rollout" ? shRollBase() : undefined;
  for (let t = 0; t <= TUNE.crashWarnTime + 1e-6; t += SHL.warnStep)
    if (solidQuery(state.x + vx * t, state.y + vy * t, state.z + vz * t, vehSolidR() + SHL.warnMargin, vehSolidClass(), base, null, false)) return true;
  return false;
}
function shRollBase() { return Math.max(terrainEff(state.x, state.z), TUNE.waterLevel) + SHL.rollBase; }
// (round 3) where the home arrow points (main.js updateHomeArrow): gliding home, the next ring -- or, past the last,
// the runway's aim point. Nothing up there, on the ground, or in pieces.
// (round 4) with what the arrow needs to tell whether the ring is WHOLLY off his screen: its outer radius (at the
// top of its pulse) and the way it faces; the runway's point has no size.
const shArrowP = new THREE.Vector3(), shArrowT = { x: 0, y: 0, z: 0, r: 0, n: new THREE.Vector3() };
function shArrowAt() {
  const w = sh.w;
  if (!shActive() || !w || state.exploding || !(sh.phase === "glide" || sh.phase === "final")) return null;
  const path = w.path, r = w.next >= 0 ? path.rings[w.next] : null;
  if (r) { shArrowP.copy(r.p); shArrowT.r = SHP.ringR * (1 + SHP.ringPulse) + SHP.ringTube; shArrowT.n.copy(r.n); }
  else { const i = shPathIndexAt(path, -SHP.aim); shArrowP.set(path.X[i], path.elev, path.Z[i]); shArrowT.r = 0; }
  shArrowT.x = shArrowP.x; shArrowT.y = shArrowP.y; shArrowT.z = shArrowP.z;
  return shArrowT;
}
// (round 4) the airport he is coming home to keeps its apron trucks at home (landmarks.js updateAirports asks this
// every frame): a landing's celebration sends them out beside the plane, on the runway's edge, and nothing sent them
// back when he picked the shuttle -- he would meet them rolling out. Out of the shuttle, or off the way home, no.
function shHoldsApron(idx) { return shActive() && !!sh.w && sh.w.idx === idx; }
// the ground's haze before his Earth fades in (flight.js updateSky): nothing of the ground shows through it
function shFogVeil(sf) { return shActive() ? smoothstep(SH.fogVeil[0], SH.fogVeil[1], sf) : 0; }
// (round 2) what of the world steps out of his picture, asked every frame by its owner (nothing kept here: out of
// the shuttle, or once sh.w is gone -- shReset -- the answer is no and it is back):
// the toy world's colour hoops over the airport he is coming home to (toyworld.js twUpdateTrails) ...
function shHidesHoops(x, z) { return shActive() && !!sh.w && Math.hypot(x, z - AIRPORTS[sh.w.idx].cz) < SH.hideNear; }
// ... and the fire rig's black smoke column (setpieces.js), which stood against space and among his rings
function shHidesSmoke() { return shActive() && sh.phase !== "pad" && sh.phase !== "count"; }
// The seat steps OUTSIDE for the two beats he would otherwise miss: the boosters going (their canopies) and the
// tank dropping away -- then comes back. A new touch ends the beat. (The heavy rocket's heavyCamera does the same.)
function shBeat() {
  if (sh.phase === "climb" && sh.srbGone && sh.sepAt >= 0 && state.gameT - sh.sepAt < SH.holdCam.to) return sh.sepAt;
  if (sh.tankGone && sh.tankAt >= 0 && !sh.w && state.gameT - sh.tankAt < SH.tankHold.to) return sh.tankAt;
  return -1;
}
function shSeatOut() {
  if (state.viewChase || state.exploding) return false;
  const b = shBeat();
  return b >= 0 && !(sh.touchAt > b);
}
// how far the camera is swung to hold the tank and him side by side (0..1)
function shTankHold() {
  if (!sh.tank || !sh.tank.pivot || sh.tankAt < 0 || sh.w) return 0;
  const H = SH.tankHold, t = state.gameT - sh.tankAt;
  if (!state.viewChase && !shSeatOut()) return 0;
  return smoothstep(0, H.ease, t) * (1 - smoothstep(H.to - H.ease, H.to, t));
}

// ---- the frame ----------------------------------------------------------------------------------------
function shUpdate(dt) {
  if (!sh.built) shEnsure();
  // put somewhere else from outside (a teleport, a harness): the flight goes on from there, all of it moved
  if (sh.wrote && Math.hypot(state.x - sh.wrote.x, state.y - sh.wrote.y, state.z - sh.wrote.z) > 0.5) {
    shV1.set(state.x - sh.wrote.x, state.y - sh.wrote.y, state.z - sh.wrote.z);
    sh.B.add(shV1); sh.P.add(shV1);
    // (re-entry is laid on its curve each frame: the move is carried as an offset to it, to the glide)
    if (sh.phase === "reentry" && sh.w && sh.w.re) (sh.w.reOff || (sh.w.reOff = new THREE.Vector3())).add(shV1);
  }
  // (round 2) a new touch ends a beat the seat stepped outside for
  if (state.touching && !sh.wasTouch) sh.touchAt = state.gameT;
  sh.wasTouch = !!state.touching;
  shmFrame(dt);   // (v236) the mission, when one is on (shuttlemission.js)
  const ph = sh.phase;
  if (ph === "pad" || ph === "count") shPadFrame(dt);
  else if (ph === "climb") shClimbFrame(dt);
  else if (sh.w && SH_HOME_PHASES.includes(ph)) shHomeFrame(dt);
  else shFreeFrame(dt);
  if (!SH_PHASE[sh.phase]) return;   // (shHomeFrame may have put him back on the pad: shSpawn wrote all of it)
  state.phase = SH_PHASE[sh.phase].flying ? "AIRBORNE" : "TAXI";
  shWritePose();
  // (on the runway the registry is asked from the wheels up, as the plane's ground phase asks it)
  if (SH_PHASE[sh.phase].solid && !state.exploding) resolveSolidWalls(sh.phase === "rollout" ? shRollBase() : undefined);
  shPieces(dt);
  shPuffs(dt);
  shEarthFrame(dt);
  shHomeFx();
  // the plane's rings and guide lines are the plane's: away while he is in the shuttle (the pad's start puts them back on leaving)
  if (typeof ringsGroup !== "undefined" && sh.phase !== "pad" && (ringsGroup.visible || guideGroup.visible)) { ringsGroup.visible = false; guideGroup.visible = false; sh.hidRings = true; }
  // the voice: the main engines alone on the pad, everything off the pad, silence after the tank; the burn home
  const lvl = sh.srbLit && !sh.srbGone ? SH.roar : sh.mains ? (sh.phase === "count" ? SH.mainsRoar : SH.roar * 0.8) : sh.burnOn ? SHH.burnRoar : 0;
  setRocketEngine(lvl, state.spaceF);
  // the go button's picture: the house, in orbit
  const want = shHomeCan() ? "house" : "home";
  if (el.skipBtn.dataset.target !== want) el.skipBtn.dataset.target = want;
  // (v236) steady, not pulsing, while a mission has his eyes on its hoop (index.html: [data-calm] stops the pulse)
  const calm = want === "house" && shmHouseCalm();
  if (el.skipBtn.hasAttribute("data-calm") !== calm) el.skipBtn.toggleAttribute("data-calm", calm);
}

function shPadFrame(dt) {
  state.speed = 0;
  if (sh.phase === "pad") {
    if (state.throttleHeld && !menuOpen() && !spCountBusy("shuttle")) { sh.phase = "count"; sh.c.t = SH.count; flags.shuttleCounts = (flags.shuttleCounts || 0) + 1; }
  }
  if (sh.phase === "count") {
    const r = spCountStep("shuttle", sh.c, dt, SH.count, !state.throttleHeld || menuOpen(), false);
    if (r === "stood") {
      sh.phase = "pad"; sh.mains = false;
      flags.shuttleStoodDown = (flags.shuttleStoodDown || 0) + 1;
    } else {
      if (!sh.mains && sh.c.t <= SH.mainsAt) { sh.mains = true; flags.shuttleMainsAt = state.gameT; noiseBurst(0.8, 300, 0.25, 0); }
      if (r === "go") shLiftoff();
    }
  }
  if (sh.mains) shSteam(dt);
}
function shLiftoff() {
  sh.phase = "climb"; sh.t = 0; sh.v = 0; sh.srbLit = true;
  flags.shuttleBoostersAt = state.gameT;
  flags.shuttleLiftoffs = (flags.shuttleLiftoffs || 0) + 1;
  liftoffShockwave(); liftoffRoar(); cameraPunch(1);
}
function shSteam(dt) {
  if (!sh.built) return;
  sh.steamT -= dt;
  if (sh.steamT > 0) return;
  const S = SH.steamSide;
  sh.steamT = S.every;
  // (part B fix) a big white cloud billowing out SIDEWAYS from both sides of the pad -- seen from the chase camera
  // behind the stack, left and right of it; starting `from` out of the stack's middle, clear of its flames
  const top = shPadTop(), base = shPadBase(shV4);
  const dx = -Math.sin(SH.az * DEG), dz = -Math.cos(SH.az * DEG);   // downrange
  const sx = -dz, sz = dx;                                          // across it
  for (const sd of [-1, 1]) for (let k = 0; k < S.n; k++) {
    const r = S.from * (0.85 + 0.3 * shRnd()), fw = (shRnd() - 0.5) * 30;
    const out = S.out * (0.7 + 0.5 * shRnd());
    shPuff(base.x + sx * sd * r + dx * fw, top + 3 + shRnd() * 4, base.z + sz * sd * r + dz * fw,
      sx * sd * out + (shRnd() - 0.5) * 6, S.up * (0.5 + shRnd()), sz * sd * out + (shRnd() - 0.5) * 6,
      S.r0, S.r1 * (0.8 + 0.4 * shRnd()), S.life * (0.8 + 0.4 * shRnd()), 0xf6f8fa);
  }
  flags.shuttleSteamPuffs = (flags.shuttleSteamPuffs || 0) + 2 * S.n;
}

function shClimbFrame(dt) {
  sh.t += dt;
  const t = sh.t;
  sh.v = Math.min(SH.vMax, sh.v + (SH.accel + SH.accelGain * t) * dt);
  // his lean: only over the tower, bounded, easing back when he lets go
  const high = sh.B.y - shPadTop() > SH.leanFrom;
  const wp = high && state.touching ? clamp(state.ctrlPitch, -1, 1) * SH.leanPitch : 0;
  const wy = high && state.touching ? clamp(state.ctrlBank, -1, 1) * SH.leanYaw : 0;
  const k = Math.min(1, SH.leanRate * dt);
  sh.lean.p += (wp - sh.lean.p) * k; sh.lean.y += (wy - sh.lean.y) * k;
  sh.gam = clamp(SH.pitchMax * smoothstep(SH.pitchStart, SH.pitchEnd, t) - sh.lean.p, 0, 89);
  sh.az = SH.az * DEG - sh.lean.y * DEG;
  // on to its back once clear of the tower; and over again, heads up, before the tank goes (it falls away BELOW him)
  sh.roll = Math.PI * (smoothstep(SH.rollStart, SH.rollStart + SH.rollT, t) - smoothstep(SH.rollUpAt, SH.rollUpAt + SH.rollUpT, t));
  sh.rollMax = Math.max(sh.rollMax, sh.roll);
  shAxes(); shBasisQ(shN, shO, sh.Q);
  sh.B.addScaledVector(shN, sh.v * dt);
  // a floor under the path, `climbFloor` m over the hills it arcs out across -- only once it is that far over the
  // pad: below that it is still on its way up past the tower, and lifting it there would be a jump
  const floor = Math.max(terrainEff(sh.B.x, sh.B.z), TUNE.waterLevel) + SH.climbFloor;
  if (sh.B.y - shPadTop() > SH.climbFloor && sh.B.y < floor) sh.B.y = floor;
  shOrbiterFromBase(sh.P);
  state.speed = sh.v;
  if (sh.srbLit && !sh.srbGone) shTrails(dt);
  if (t < 4) shSteam(dt);
  if (!sh.srbGone && t >= SH.sepT) shSeparateBoosters();
  if (!sh.tankGone && (state.spaceF >= SH.tankF || t >= SH.tankMaxT)) shDropTank();
}

// after the tank: the orbiter alone, rolling back over to bay-up, rising to its orbit, slowing to a coast
function shFreeFrame(dt) {
  sh.freeT += dt;
  const yT = Math.max(shPadTop() + SH.orbitAlt, terrainEff(sh.P.x, sh.P.z) + SH.orbitAlt * 0.85);
  const kh = Math.exp(-dt * 3 / SH.coastT);
  sh.V.x *= kh; sh.V.z *= kh;
  sh.V.y += ((yT - sh.P.y) * SH.orbitHold[0] - sh.V.y) * Math.min(1, SH.orbitHold[1] * dt);
  sh.P.addScaledVector(sh.V, dt);
  state.speed = sh.V.length();
  // attitude: from where the tank let go to bay-up, nose level; then his look on top
  shQ1.copy(sh.qSep).slerp(sh.qOrb, smoothstep(0, SH.rollBackT, sh.freeT));
  if (sh.phase === "coast" && sh.freeT >= SH.coastT) { sh.phase = "orbit"; sh.ot = 0; flags.shuttleOrbits = (flags.shuttleOrbits || 0) + 1; shmBegin(); }   // (v236: a mission drawn)
  if (sh.phase === "orbit") {
    sh.ot += dt;
    const L = SH.look, rate = L.rate * dt;
    const mine = shmDragMine();   // (v236) his drag is the mission's: the ship's look HOLDS, neither turning nor settling
    if (mine) { /* held */ }
    else if (state.touching) {
      sh.look.yaw = clamp(sh.look.yaw - clamp(state.ctrlBank, -1, 1) * rate, -L.yaw, L.yaw);
      sh.look.pitch = clamp(sh.look.pitch + clamp(state.ctrlPitch, -1, 1) * rate, -L.pitch, L.pitch);
    } else {
      const e = Math.exp(-dt * L.settle);
      sh.look.yaw *= e; sh.look.pitch *= e;
    }
    const md = shmDoors();   // (v239, A1) the satellite's: his hold opens them; every other flight's, the clock's
    sh.doors = md !== null ? md : smoothstep(SH.doorsAfter, SH.doorsAfter + SH.doorsT, sh.ot);
    if (sh.doors >= 1 && !flags.shuttleDoorsOpen) flags.shuttleDoorsOpen = 1;
  }
  shQ2.setFromAxisAngle(shUp, sh.look.yaw * DEG);
  sh.Q.copy(shQ2).multiply(shQ1);
  shQ2.setFromAxisAngle(shV1.set(1, 0, 0), sh.look.pitch * DEG);
  sh.Q.multiply(shQ2);
}

// ---- the boosters: both on the same frame, tumbling out, parachutes, the sea --------------------------
function shSeaPoint(x0, z0, out) {
  const dx = -Math.sin(SH.az * DEG), dz = -Math.cos(SH.az * DEG);
  const wet = (x, z) => terrainEff(x, z) < seaLevelAt(x, z);
  for (let d = 0; d < 30000; d += 100) {
    const x = x0 + dx * d, z = z0 + dz * d;
    if (wet(x, z) && wet(x + dx * 600, z + dz * 600) && wet(x + dx * 1200, z + dz * 1200) && wet(x + dx * 2400, z + dz * 2400)) {
      return out.set(x + dx * SH.seaAhead, 0, z + dz * SH.seaAhead);
    }
  }
  return out.set(SH.seaAt[0], 0, SH.seaAt[1]);
}
// a piece of the model, cloned into the world where it is, about a pivot at its own middle
function shClonePiece(name) { return shSeeded(() => shClonePieceNow(name)); }   // (its own stream: clones draw ids)
function shClonePieceNow(name) {
  const m = vehicleModel && vehicleModel.getObjectByName(name);
  if (!m) return null;
  vehicleModel.updateMatrixWorld(true);
  const g = m.clone(true);
  m.updateWorldMatrix(true, false);
  g.matrixAutoUpdate = true;
  m.matrixWorld.decompose(g.position, g.quaternion, g.scale);
  const box = new THREE.Box3().setFromObject(m);
  const pivot = new THREE.Group();
  box.getCenter(pivot.position);
  pivot.quaternion.copy(sh.Q);
  scene.add(pivot);
  pivot.updateMatrixWorld(true);
  pivot.attach(g);
  g.visible = true;
  return { pivot, g, half: box.getSize(shV4).length() * 0.5 };
}
function shSeparateBoosters() {
  sh.srbGone = true; sh.srbLit = false; sh.sepAt = state.gameT;
  flags.shuttleBoosterSeps = (flags.shuttleBoosterSeps || 0) + 1;
  stageSep();
  const s = shScale();
  shX.set(1, 0, 0).applyQuaternion(sh.Q);   // the stack's across: srbL at -X, srbR at +X
  const sea = shSeaPoint(sh.P.x, sh.P.z, new THREE.Vector3());
  let i = 0;
  for (const name of ["srbL", "srbR"]) {
    const sd = name === "srbL" ? -1 : 1;
    const c = shClonePiece(name);
    if (c) shSeeded(() => shKeepWhite(c.g));
    const out = shX.clone().multiplyScalar(sd);
    const b = {
      name, pivot: c ? c.pivot : null, half: c ? c.half : 21 * s,
      mode: "free", t: 0, p: c ? c.pivot.position.clone() : sh.P.clone(),
      v: shN.clone().multiplyScalar(sh.v * SH.sepKeep).addScaledVector(out, SH.sepPush),
      axis: new THREE.Vector3().crossVectors(shN, out).normalize(),
      splash: new THREE.Vector3(sea.x + out.x * 150, 0, sea.z + out.z * 150),
      chute: sh.built.chutes[i++], p0: null, v0: null, q0: null, gone: false,
    };
    b.splash.y = seaLevelAt(b.splash.x, b.splash.z);
    sh.boosters.push(b);
  }
}
function shDropTank() {
  sh.tankGone = true; sh.mains = false; sh.tankAt = state.gameT;
  flags.shuttleTankSeps = (flags.shuttleTankSeps || 0) + 1;
  flags.shuttleTankSpaceF = state.spaceF;
  stageSep();
  const c = shClonePiece("tank");
  shY.set(0, 1, 0).applyQuaternion(sh.Q);    // the orbiter's top: the tank is on the other side
  const back = shN.clone().negate(); back.y = 0; back.normalize();
  sh.tank = c ? { pivot: c.pivot, t: 0, rel: c.pivot.position.clone().sub(sh.P), back, side: new THREE.Vector3(back.z, 0, -back.x),
                  axis: shX.set(1, 0, 0).applyQuaternion(sh.Q).clone() } : null;
  // the orbiter goes on alone from here
  sh.V.copy(shN).multiplyScalar(sh.v);
  sh.qSep.copy(sh.Q);
  shD.set(-Math.sin(sh.az), 0, -Math.cos(sh.az));
  shBasisQ(shD, shUp, sh.qOrb);
  sh.freeT = 0; sh.phase = "coast";
}
function shPieces(dt) {
  const G = SHG.g;
  for (const b of sh.boosters) {
    if (b.gone) continue;
    b.t += dt;
    if (b.mode === "free") {
      b.v.y -= G * dt;
      b.p.addScaledVector(b.v, dt);
      if (b.pivot) b.pivot.quaternion.premultiply(shQ1.setFromAxisAngle(b.axis, SH.sepSpin * dt));
      // (part B fix) the canopies open close by, where the chase camera holds them in frame with him
      if (b.t >= SH.chuteAt) {
        b.mode = "open"; b.t = 0; b.q0 = b.pivot ? b.pivot.quaternion.clone() : null;
        sh.chutes++; flags.shuttleChutes = (flags.shuttleChutes || 0) + 1;
        if (b.chute) b.chute.visible = true;
        if (b === sh.boosters[0]) chutePop(true);
      }
    } else if (b.mode === "open") {
      // under the canopy: its speed bleeds away to the canopy's sink, hanging straight
      const e = Math.exp(-dt / SH.chuteBleed);
      b.v.x *= e; b.v.z *= e; b.v.y = -SH.chuteV + (b.v.y + SH.chuteV) * e;
      b.p.addScaledVector(b.v, dt);
      if (b.pivot && b.q0) { shBasisQ(shUp, shX.set(1, 0, 0), shQ1); b.pivot.quaternion.copy(b.q0).slerp(shQ1, smoothstep(0, SH.boosterSettle, b.t)); }
      if (b.t >= SH.chuteHold) { b.mode = "fall"; b.t = 0; b.p0 = b.p.clone(); b.v0 = b.v.clone(); b.q0 = b.pivot ? b.pivot.quaternion.clone() : null; }
    } else if (b.mode === "fall") {
      // a curve from where it is to over its splash, arriving at the parachute's speed
      const D = SH.fallT, u = clamp(b.t / D, 0, 1);
      const h00 = 2 * u * u * u - 3 * u * u + 1, h10 = u * u * u - 2 * u * u + u, h01 = -2 * u * u * u + 3 * u * u, h11 = u * u * u - u * u;
      const P1y = b.splash.y + SH.chuteH;
      b.p.set(h00 * b.p0.x + h10 * D * b.v0.x + h01 * b.splash.x,
              h00 * b.p0.y + h10 * D * b.v0.y + h01 * P1y + h11 * D * -SH.chuteV,
              h00 * b.p0.z + h10 * D * b.v0.z + h01 * b.splash.z);
      if (b.pivot) { shBasisQ(shUp, shX.set(1, 0, 0), shQ1); b.pivot.quaternion.copy(b.q0).slerp(shQ1, smoothstep(0.3, 1, u)); }
      if (u >= 1) { b.mode = "chute"; b.t = 0; }
    } else if (b.mode === "chute") {
      b.p.y -= SH.chuteV * dt;
      if (b.p.y - b.half * 0.9 <= b.splash.y) {
        b.mode = "sink"; b.t = 0;
        sh.splashes++; flags.shuttleSplashes = (flags.shuttleSplashes || 0) + 1;
        flags.shuttleSplashWet = (flags.shuttleSplashWet || 0) + (terrainEff(b.p.x, b.p.z) < seaLevelAt(b.p.x, b.p.z) ? 1 : 0);
        splashAt(b.p.x, b.splash.y, b.p.z, 6);
        for (let k = 0; k < 14; k++) shPuff(b.p.x + (shRnd() - 0.5) * 30, b.splash.y + 2, b.p.z + (shRnd() - 0.5) * 30, (shRnd() - 0.5) * 8, 10 + shRnd() * 12, (shRnd() - 0.5) * 8, 5, 16, 3, 0xf2f4f7);
        noiseBurst(0.7, 700, 0.3, 0);
      }
    } else if (b.mode === "sink") {
      b.p.y -= SH.sinkV * dt;
      if (b.chute) b.chute.scale.y = Math.max(0.05, 1 - b.t / SH.sinkT);
      if (b.t >= SH.sinkT) { b.gone = true; shDropPiece(b); if (b.chute) { b.chute.visible = false; b.chute.scale.y = 1; } }
    }
    if (b.pivot) b.pivot.position.copy(b.p);
    if (b.chute && b.chute.visible) {
      const pop = b.mode === "open" ? smoothstep(0, 0.7, b.t) : 1;
      b.chute.position.set(b.p.x, b.p.y + b.half, b.p.z);
      b.chute.scale.x = b.chute.scale.z = 0.25 + 0.75 * pop;
      if (b.mode !== "sink") b.chute.scale.y = 0.25 + 0.75 * pop;
    }
  }
  for (let i = sh.boosters.length - 1; i >= 0; i--) if (sh.boosters[i].gone) sh.boosters.splice(i, 1);
  const T = sh.tank;
  if (T) {
    T.t += dt;
    const t = T.t;
    // down and away below him, a little behind and to the side -- never up at the camera over his back
    T.pivot.position.copy(sh.P).add(T.rel).addScaledVector(T.side, SH.tankSide * t).addScaledVector(T.back, 2 * t);
    T.pivot.position.y -= SH.tankDrop * t + 0.75 * t * t;
    T.pivot.quaternion.premultiply(shQ1.setFromAxisAngle(T.axis, SH.tankSpin * dt));
    if (t >= SH.tankLife) { shDropPiece(T); sh.tank = null; }
  }
}

// ---- smoke: one instanced pool --------------------------------------------------------------------------
function shPuff(x, y, z, vx, vy, vz, r0, r1, life, color) {
  const B = sh.built; if (!B) return;
  let p = B.puffs.find(q => q.life <= 0);
  if (!p) { p = B.puffs[B.cursor]; B.cursor = (B.cursor + 1) % B.puffs.length; }
  p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz; p.r0 = r0; p.r1 = r1; p.life = p.max = life; p.c = color;
}
function shTrails(dt) {
  if (sh.B.y - shPadTop() > SH.trailTop) return;
  sh.trailT -= dt;
  if (sh.trailT > 0) return;
  sh.trailT = SH.trailEvery;
  const s = shScale();
  for (const q of SH.srb) {
    shV1.set(q[0] * s, q[1] * s, 4 * s).applyQuaternion(sh.Q).add(sh.B);
    shPuff(shV1.x, shV1.y, shV1.z, (shRnd() - 0.5) * 4, (shRnd() - 0.5) * 4, (shRnd() - 0.5) * 4, 4.5, 15, SH.trailLife, 0xe6e9ee);
  }
}
// (an Object3D draws Math.random for its id: made with the rest, the first time he picks it, never at load)
let shTmpO = null;
const shTmpC = new THREE.Color();
function shPuffs(dt) {
  const B = sh.built; if (!B) return;
  const pm = B.puffMesh, cam = camera.position;
  let n = 0;
  const drag = Math.exp(-dt * 0.6);
  for (const p of B.puffs) {
    if (p.life <= 0) continue;
    p.life -= dt;
    if (p.life <= 0) continue;
    p.vx *= drag; p.vy *= drag; p.vz *= drag;
    p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    const k = 1 - p.life / p.max;
    const r = lerp(p.r0, p.r1, Math.sqrt(k)) * (k > 0.75 ? 1 - (k - 0.75) / 0.25 * 0.85 : 1);
    // a puff about the camera would fill his screen with white: it is not drawn
    if (Math.hypot(p.x - cam.x, p.y - cam.y, p.z - cam.z) < r + SH.camClear) continue;
    shTmpO.position.set(p.x, p.y, p.z); shTmpO.scale.setScalar(r); shTmpO.updateMatrix();
    pm.setMatrixAt(n, shTmpO.matrix);
    pm.setColorAt(n, shTmpC.setHex(p.c));
    n++;
  }
  pm.count = n;
  pm.instanceMatrix.needsUpdate = true;
  if (pm.instanceColor) pm.instanceColor.needsUpdate = true;
}

// ---- the Earth below him ----------------------------------------------------------------------------------
function shEarthFrame(dt) {
  const B = sh.built; if (!B) return;
  const E = SH.earth, k = smoothstep(E.fadeFrom, 1, state.spaceF);
  B.earth.visible = k > 0.01 && shActive();
  if (!B.earth.visible) return;
  B.earth.position.set(state.x, state.y - E.gap - E.r, state.z);
  B.earth.rotation.y = sh.az;
  B.earthSphere.rotation.y += E.spin * dt;
  B.earthSphere.material.opacity = k;
  B.earthSphere.material.transparent = k < 0.999;
  B.limb.material.opacity = 0.5 * k;
}
function shEarthTexture() {
  const E = SH.earth, W = E.tex[0], H = E.tex[1];
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const g = cv.getContext("2d");
  const P = TUNE.palette;
  const hex = c => "#" + c.toString(16).padStart(6, "0");
  // the oceans
  const grad = g.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, "#1d4f8f"); grad.addColorStop(0.5, hex(P.sea)); grad.addColorStop(1, "#1d4f8f");
  g.fillStyle = grad; g.fillRect(0, 0, W, H);
  // the land: lumpy continents, most of them on the band he flies over (the equator, on top), wrapped east-west
  const blob = (cx, cy, r, col) => {
    g.fillStyle = col;
    for (let i = 0; i < 26; i++) {
      const a = shRnd() * Math.PI * 2, d = Math.sqrt(shRnd()) * r, rr = r * (0.25 + shRnd() * 0.45);
      const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d * 0.8;
      for (const ox of [-W, 0, W]) { g.beginPath(); g.arc(x + ox, y, rr, 0, Math.PI * 2); g.fill(); }
    }
  };
  for (let i = 0; i < E.lands; i++) {
    const cx = shRnd() * W, cy = H * (0.5 + (shRnd() - 0.5) * 0.55), r = 30 + shRnd() * 60;
    blob(cx, cy, r, hex(P.grassMid));
    blob(cx + (shRnd() - 0.5) * r, cy + (shRnd() - 0.5) * r * 0.6, r * 0.45, hex(shRnd() < 0.5 ? P.sand : P.grassHigh));
  }
  // the ice at the top and bottom
  g.fillStyle = "#f2f4f7"; g.fillRect(0, 0, W, H * 0.05); g.fillRect(0, H * 0.95, W, H * 0.05);
  // the clouds: soft white streaks
  for (let i = 0; i < E.clouds; i++) {
    const x = shRnd() * W, y = shRnd() * H, len = 20 + shRnd() * 70, th = 4 + shRnd() * 9;
    g.fillStyle = "rgba(255,255,255," + (0.45 + shRnd() * 0.4).toFixed(2) + ")";
    for (const ox of [-W, 0, W]) { g.beginPath(); g.ellipse(x + ox, y, len, th, (shRnd() - 0.5) * 0.5, 0, Math.PI * 2); g.fill(); }
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

// ---- built the first time he picks it ------------------------------------------------------------------
function shEnsure() {
  for (const k of ["shuttleOrbiter", "shuttleStack"]) if (typeof modelLoad === "function") modelLoad(k);
  if (sh.built) return sh.built;
  sh.built = shSeeded(() => {
    const B = { puffs: [], cursor: 0, chutes: [] };
    shTmpO = new THREE.Object3D();
    shRingO = new THREE.Object3D();   // (round 3: here, on its own stream, not the first time a ring is laid)
    // the smoke
    const pm = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1),
      new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x6a6a6a, transparent: true, opacity: 0.9, depthWrite: false }), SH.puffs);
    pm.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    pm.setColorAt(0, new THREE.Color(0xffffff));
    pm.count = 0; pm.frustumCulled = false;
    scene.add(pm);
    B.puffMesh = pm;
    for (let i = 0; i < SH.puffs; i++) B.puffs.push({ life: 0, max: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, r0: 1, r1: 2, c: 0xffffff });
    // the boosters' parachutes: a canopy and its lines each
    for (let i = 0; i < 2; i++) {
      const c = new THREE.Group();
      const R = SH.chuteR, h = R * 1.6;
      const canopy = buildCanopy(R, TUNE.palette.red); canopy.position.y = h; c.add(canopy);
      const pts = [];
      for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; pts.push(new THREE.Vector3(0, 0, 0), new THREE.Vector3(Math.cos(a) * R * 0.95, h, Math.sin(a) * R * 0.95)); }
      c.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xf2f4f7 })));
      c.visible = false;
      scene.add(c);
      B.chutes.push(c);
    }
    // the Earth: a sphere with the equator over the top, spun under him; a blue rim round it
    const E = SH.earth;
    const earth = new THREE.Group(); earth.rotation.order = "YXZ";
    const tilt = new THREE.Group(); tilt.rotation.z = Math.PI / 2; earth.add(tilt);
    const sphere = new THREE.Mesh(new THREE.SphereGeometry(E.r, 96, 64),
      new THREE.MeshBasicMaterial({ map: shEarthTexture(), transparent: true, opacity: 0, fog: false }));
    tilt.add(sphere);
    const limb = new THREE.Mesh(new THREE.SphereGeometry(E.r * 1.02, 64, 32),
      new THREE.MeshBasicMaterial({ color: 0x7fc4ff, transparent: true, opacity: 0, side: THREE.BackSide, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    earth.add(limb);
    earth.visible = false;
    scene.add(earth);
    B.earth = earth; B.earthSphere = sphere; B.limb = limb;
    // (part B) the landing rings: one instanced mesh for the whole path (rings he acts on: never art-painted)
    const rm = new THREE.InstancedMesh(new THREE.TorusGeometry(SH.path.ringR, SH.path.ringTube, 8, 32),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, fog: false }), 24);
    rm.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    rm.setColorAt(0, new THREE.Color(0x36e0ff));
    rm.count = 0; rm.frustumCulled = false; rm.visible = false;
    scene.add(rm);
    B.rings = rm;
    // (round 3) from the seat the burn home is seen at the window's lower edges: two additive glows that ride with the
    // camera (no full-screen pass), shown only in the seat, only while the engines fire
    B.burnGlow = [-1, 1].map(() => { const g = glowSprite(0xff8a3a, 1, 0); g.visible = false; g.renderOrder = 3; g.material.depthTest = false; scene.add(g); return g; });
    return B;
  });
  shmEnsure();   // (v236) the missions' things, once, on their own stream
  return sh.built;
}

// The vehicle model: the Discovery orbiter seated on its stack (both GLBs, once they land), with its
// flames, glows and gear; a hand-built stand-in with the same named nodes until then.
function shBuildModel() {
  shEnsure();
  return shSeeded(() => {
    const s = shScale(), P = TUNE.palette;
    const root = new THREE.Group();
    const orbIn = typeof modelInstance === "function" ? modelInstance("shuttleOrbiter") : null;
    const stkIn = typeof modelInstance === "function" ? modelInstance("shuttleStack") : null;
    const orb = orbIn || shFallbackOrbiter(s);
    const stack = stkIn || shFallbackStack(s);
    root.add(orb);
    stack.position.set(-SH.seat[0] * s, -SH.seat[1] * s, -SH.seat[2] * s);
    root.add(stack);
    castsShadow(root);
    // the bay doors: their closed angle, kept
    for (const n of ["doorL", "doorR"]) { const d = root.getObjectByName(n); if (d) d.userData.z0 = d.rotation.z; }
    // the flames: blue-white main engines on the orbiter, orange-white boosters on the stack
    const flame = (len, r, col, core) => {
      const g = new THREE.Group();
      const outer = new THREE.Mesh(new THREE.ConeGeometry(r, len, 14, 1, true),
        new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
      outer.rotation.x = Math.PI / 2; outer.position.z = len / 2; g.add(outer);
      const inner = new THREE.Mesh(new THREE.ConeGeometry(r * 0.5, len * 0.55, 10, 1, true),
        new THREE.MeshBasicMaterial({ color: core, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
      inner.rotation.x = Math.PI / 2; inner.position.z = len * 0.275; g.add(inner);
      g.visible = false;
      return g;
    };
    const mains = [], srbs = [], glows = [];
    for (const q of SH.ssme) {
      const f = flame(16 * s, 1.3 * s, 0x9fd4ff, 0xffffff); f.position.set(q[0] * s, q[1] * s, q[2] * s); root.add(f); mains.push(f);
      const gl = glowSprite(0xbfe3ff, 14 * s, 0.9); gl.position.set(q[0] * s, q[1] * s, (q[2] + 1.5) * s); gl.visible = false; gl.userData.size0 = gl.scale.x; root.add(gl); glows.push([gl, "mains"]);
    }
    for (const q of SH.srb) {
      const f = flame(30 * s, 2.3 * s, 0xffb43a, 0xfff2c8); f.position.set(q[0] * s, q[1] * s, q[2] * s); f.userData.srb = q[0] < 0 ? "srbL" : "srbR"; stack.add(f); srbs.push(f);
      const gl = glowSprite(0xffc060, 26 * s, 0.95); gl.position.set(q[0] * s, q[1] * s, (q[2] + 3) * s); gl.visible = false; stack.add(gl); glows.push([gl, "srb"]);
    }
    // the gear: hand-built, folded away (part B lets it down)
    const gear = new THREE.Group(); gear.name = "gear";
    // (round 2: to read from behind and on the ground -- white legs and doors against the black belly, twin tyres
    // with white hubs; the tyres' bottoms where they always were, SHL.wheel under the belly)
    const strut = new THREE.MeshLambertMaterial({ color: P.white }), tyre = new THREE.MeshLambertMaterial({ color: P.ink }), hub = new THREE.MeshLambertMaterial({ color: P.white });
    const GR = SH.gearLook, rT = GR.tyre * s, yC = -(SHL.wheel / s - GR.tyre) * s;
    for (const [x, z] of [[0, -14], [-3.6, 4], [3.6, 4]]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(GR.leg * s, -yC, GR.leg * s), strut); leg.position.set(x * s, yC / 2, z * s); gear.add(leg);
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.12 * s, GR.door[1] * s, GR.door[0] * s), strut); door.position.set(x * s + (x < 0 ? -1 : 1) * GR.leg * s, -GR.door[1] * s / 2, z * s); gear.add(door);
      for (const sd of [-1, 1]) {
        const w = new THREE.Mesh(new THREE.CylinderGeometry(rT, rT, GR.width * s, 14), tyre); w.rotation.z = Math.PI / 2; w.position.set(x * s + sd * (GR.leg / 2 + GR.width / 2) * s, yC, z * s); gear.add(w);
        const h = new THREE.Mesh(new THREE.CylinderGeometry(rT * 0.45, rT * 0.45, GR.width * s * 1.04, 10), hub); h.rotation.z = Math.PI / 2; h.position.copy(w.position); gear.add(h);
      }
    }
    gear.visible = false;
    root.add(gear);
    // (part B) the glow on its belly in re-entry: additive billboards on the one glow texture, under the nose, along
    // the belly and at the wings' leading edges -- out past its outline, never over the top of it
    const heat = [];
    for (const [x, y, z, size, op] of SH.heatAt) {
      const gl = glowSprite(0xff8a3a, size, 0); gl.position.set(x, y, z); gl.visible = false; gl.userData.op = op; gl.renderOrder = 2; root.add(gl); heat.push(gl);
    }
    // (part B) the drag chute: packed in the tail; out on its lines, streaming behind, once the main wheels are on
    const dchute = new THREE.Group(); dchute.name = "dragChute";
    {
      const L = SH.land, R = L.chuteR, h = L.chuteLine;
      // (round 3) an OPEN canopy, not a ball: a shallow bowl of eight gores, white and red, a vent at its crown, its
      // mouth toward the ship (the crown points away, down its lines)
      const canopy = new THREE.Group(), C = L.chuteShape;
      const wm = new THREE.MeshLambertMaterial({ color: 0xf2f4f7, emissive: 0x8a93a0, side: THREE.DoubleSide });
      const rm = new THREE.MeshLambertMaterial({ color: P.red, emissive: 0x7a2420, side: THREE.DoubleSide });
      for (let k = 0; k < 8; k++) canopy.add(new THREE.Mesh(new THREE.SphereGeometry(R, 3, 6, k * Math.PI / 4, Math.PI / 4, C.vent, C.cap - C.vent), k % 2 ? rm : wm));
      canopy.scale.set(1, C.depth, 1);
      canopy.rotation.x = Math.PI / 2; canopy.position.z = h - R * Math.cos(C.cap) * C.depth; dchute.add(canopy);
      // (round 2) its lines: real rods he can see, from the tail to the canopy's rim, and a riser to the tail
      const lm = new THREE.MeshBasicMaterial({ color: 0xf2f4f7 }), lw = L.chuteLineW;
      const riser = h * 0.25;
      for (let k = 0; k < 6; k++) {
        const a = k / 6 * Math.PI * 2, end = new THREE.Vector3(Math.cos(a) * R * 0.92, Math.sin(a) * R * 0.92, h), from = new THREE.Vector3(0, 0, riser);
        const len = end.distanceTo(from);
        const rod = new THREE.Mesh(new THREE.BoxGeometry(lw, lw, len), lm);
        rod.position.copy(from).add(end).multiplyScalar(0.5); rod.lookAt(end); dchute.add(rod);
      }
      const rr = new THREE.Mesh(new THREE.BoxGeometry(lw * 1.6, lw * 1.6, riser), lm); rr.position.z = riser / 2; dchute.add(rr);
      dchute.userData.canopy = canopy;
    }
    dchute.position.set(SH.chuteFrom[0], SH.chuteFrom[1], SH.chuteFrom[2]);
    dchute.visible = false;
    root.add(dchute);
    root.userData = { shuttle: true, orb, stack, mains, srbs, glows, gear, heat, dchute, imported: !!(orbIn && stkIn) };
    root.userData.gear = gear;
    shmBuildModel(root, s);   // (v236) the robot arm, on the missions' stream
    flags.shuttleModelBuilds = (flags.shuttleModelBuilds || 0) + 1;
    return root;
  });
}
// the stand-ins, in the files' own frames and names (scripts/build_models.js): white orbiter, orange tank, white boosters
function shFallbackOrbiter(s) {
  const P = TUNE.palette, g = new THREE.Group(); g.scale.setScalar(s);
  const white = new THREE.MeshLambertMaterial({ color: P.white }), ink = new THREE.MeshLambertMaterial({ color: P.ink });
  const body = new THREE.Mesh(new THREE.BoxGeometry(5.2, 5.4, 32), white); body.position.set(0, 3.4, 1); g.add(body);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(2.7, 6, 12), white); nose.rotation.x = -Math.PI / 2; nose.position.set(0, 3.2, -18); g.add(nose);
  const wingShape = new THREE.Shape([new THREE.Vector2(0, -8), new THREE.Vector2(12, 12), new THREE.Vector2(0, 12)].map(v => v));
  for (const sd of [-1, 1]) {
    const w = new THREE.Mesh(new THREE.ExtrudeGeometry(wingShape, { depth: 0.8, bevelEnabled: false }), ink);
    w.rotation.x = Math.PI / 2; w.scale.x = sd; w.position.set(0, 1.4, 4); g.add(w);
  }
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.6, 7, 6), white); fin.position.set(0, 9.5, 14); g.add(fin);
  for (const [n, sd] of [["doorL", -1], ["doorR", 1]]) {
    const d = new THREE.Group(); d.name = n; d.position.set(sd * 2.6, 6.2, 0);
    const pane = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.25, 18.6), white); pane.position.x = -sd * 1.3; d.add(pane);
    g.add(d);
  }
  return g;
}
function shFallbackStack(s) {
  const P = TUNE.palette, g = new THREE.Group(); g.scale.setScalar(s);
  const orange = new THREE.MeshLambertMaterial({ color: 0xe07a2e }), white = new THREE.MeshLambertMaterial({ color: P.white });
  const tank = new THREE.Group(); tank.name = "tank";
  const tb = new THREE.Mesh(new THREE.CylinderGeometry(5.4, 5.4, 40, 18), orange); tb.rotation.x = Math.PI / 2; tb.position.z = -27.2; tank.add(tb);
  const tn = new THREE.Mesh(new THREE.ConeGeometry(5.4, 8, 18), orange); tn.rotation.x = -Math.PI / 2; tn.position.z = -51; tank.add(tn);
  g.add(tank);
  for (const [n, x] of [["srbL", -7.48], ["srbR", 7.54]]) {
    const b = new THREE.Group(); b.name = n;
    const bb = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 38, 14), white); bb.rotation.x = Math.PI / 2; bb.position.set(x, 0, -19); b.add(bb);
    const bn = new THREE.Mesh(new THREE.ConeGeometry(1.9, 4, 14), white); bn.rotation.x = -Math.PI / 2; bn.position.set(x, 0, -40); b.add(bn);
    g.add(b);
  }
  return g;
}

// Pose: the model where the flight says, the pieces that have gone hidden, the flames lit, the doors.
function shPoseModel(g, dt) {
  const U = g.userData;
  if (!U || !U.shuttle) return;
  g.visible = !state.exploding;
  // (round 2) from the seat none of his own body is drawn -- it stood over the dash line (the nose, the tank, a
  // wheel); the flames and the glow are not his body and stay. (v236) From the mission's aft window it is drawn.
  const seat = !state.viewChase && !shSeatOut() && !shmAftView();
  shmPose(g, seat);   // (v236) the arm, the satellite, the spot (hidden with him in pieces)
  if (!g.visible) return;
  g.position.set(sh.P.x, sh.P.y, sh.P.z);
  shmDrawOff(g.position);   // (v237) the dock's slide: a DRAWN offset of the model only -- sh.P, sh.V and the cameras never see it
  g.quaternion.copy(sh.Q);
  shmDrawRot(g.quaternion);   // (v240, A2) the dock's drawn turn of the model (the backflip, the loop): never sh.Q's
  const stack = U.stack;
  U.orb.visible = !seat;
  stack.visible = !sh.tankGone && !seat;
  for (const n of ["srbL", "srbR"]) { const m = stack.getObjectByName(n); if (m) m.visible = !sh.srbGone; }
  const tk = stack.getObjectByName("tank"); if (tk) tk.visible = !sh.tankGone;
  const fl = 1 + 0.08 * Math.sin(state.gameT * 41) + 0.05 * Math.sin(state.gameT * 67);
  for (const f of U.mains) { f.visible = sh.mains || !!sh.burnOn; f.scale.set(sh.burnOn ? SHH.burnFlame[0] : 1, sh.burnOn ? SHH.burnFlame[0] : 1, fl * (sh.burnOn ? SHH.burnFlame[1] : 1)); }
  for (const f of U.srbs) { f.visible = sh.srbLit && !sh.srbGone; f.scale.set(1, 1, fl * (sh.phase === "climb" ? 1 + Math.min(1, sh.t / 3) * 0.4 : 1)); }
  for (const [gl, kind] of U.glows) { gl.visible = kind === "mains" ? sh.mains || !!sh.burnOn : sh.srbLit && !sh.srbGone; if (kind === "mains") gl.scale.setScalar(gl.userData.size0 * (sh.burnOn ? SHH.burnFlame[0] : 1)); }
  // (part B) the belly's glow, the wheels, the drag chute
  if (U.heat) {
    const flick = 0.9 + 0.1 * Math.sin(state.gameT * 37) * Math.sin(state.gameT * 23);
    for (const gl of U.heat) { gl.visible = sh.heat > 0.01; gl.material.opacity = sh.heat * gl.userData.op * flick; }
    // (round 3) ... and the ship itself glows with it, from within: its black tiles read against black space
    if (!U.heatMats) {
      U.heatMats = [];
      U.orb.traverse(o => {
        if (!o.isMesh || !o.material || !o.material.emissive || U.heatMats.some(m => m.mat === o.material)) return;
        let m = shHeatMats.find(q => q.mat === o.material);
        if (!m) { m = { mat: o.material, e0: o.material.emissive.clone() }; shHeatMats.push(m); }
        U.heatMats.push(m);
      });
    }
    const hk = sh.heat * SHH.glow.body * flick;
    for (const m of U.heatMats) m.mat.emissive.copy(m.e0).lerp(shHeatC, hk);
  }
  if (U.gear) {
    const gk = sh.gear || 0, s0 = shScale();
    U.gear.visible = gk > 0.01 && !seat;
    U.gear.position.y = (1 - gk) * 2.4 * s0;
    U.gear.scale.y = 0.25 + 0.75 * gk;
  }
  if (U.dchute) {
    const out = sh.chuteT >= 0 && !(sh.chuteGone > SH.land.chuteDropT);
    U.dchute.visible = out && !seat;
    if (out) {
      const pop = Math.min(1, sh.chuteT / 0.7);
      let sc = pop < 1 ? 0.15 + 0.85 * (1 - Math.pow(1 - pop, 3)) * (1 + 0.12 * Math.sin(pop * Math.PI)) : 1;
      let sz = sc, drop = 0;
      if (sh.chuteGone > 0) { const c = sh.chuteGone / SH.land.chuteDropT; sc *= 1 - 0.85 * c; sz = Math.max(0.05, 1 - c); drop = c; }
      U.dchute.scale.set(sc, sc, sz);
      U.dchute.rotation.set(-0.06 - drop * 0.5 + 0.03 * Math.sin(state.gameT * 3.1), 0.05 * Math.sin(state.gameT * 2.3), 0);
    }
  }
  const a = sh.doors * SH.doorsOpen * DEG;
  const dl = g.getObjectByName("doorL"), dr = g.getObjectByName("doorR");
  if (dl) dl.rotation.z = (dl.userData.z0 || 0) + a;
  if (dr) dr.rotation.z = (dr.userData.z0 || 0) - a;
}

// ---- the cameras: the world's up, always ---------------------------------------------------------------
function shCamera(dt) {
  camera.up.set(0, 1, 0);
  const BG = sh.built && sh.built.burnGlow;
  if (BG) for (const g of BG) g.visible = false;   // (the seat's burn glows: shown below, in the seat, while it burns)
  const C = SH.cam, s = shScale();
  const homeCam = !!sh.w && SH_HOME_PHASES.includes(sh.phase);
  const out = shSeatOut();
  if (out !== !!sh.wasOut) { sh.camInit = false; sh.seatInit = false; sh.wasOut = out; }   // (a cut, out and back)
  if (state.viewChase || state.exploding || out) {
    const k = sh.camInit ? 1 - Math.exp(-C.blend * dt) : 1;
    const first = !sh.camInit;
    sh.camInit = true;
    if (sh.phase === "orbit" || sh.phase === "coast" || sh.phase === "turn" || sh.phase === "burn") {
      // above and behind, looking down past it at the Earth. (Turning for home it holds still on the way he was
      // going, so he sees it turn tail-first and fire.)
      const nose = shV1;
      if (homeCam) {
        // (round 2) swinging round to the side as it turns, so the engines are seen to fire
        const sw = SHH.burnSwing * DEG * (sh.phase === "burn" ? 1 : smoothstep(0, SHH.turnAfter + SHH.turnT, sh.t));
        nose.set(-Math.sin(sh.w.fwd + sw), 0, -Math.cos(sh.w.fwd + sw));
      }
      else { nose.set(0, 0, -1).applyQuaternion(sh.Q); nose.y = 0; }
      if (nose.lengthSq() < 1e-4) nose.set(-Math.sin(sh.az), 0, -Math.cos(sh.az)); nose.normalize();
      // (as far back as it takes for its wings to fit the screen's width: a tall screen backs off)
      const fit = Math.max(1, C.orbitFit / (Math.tan(camera.fov * DEG / 2) * camera.aspect) / C.orbit[0]);
      shV2.copy(nose).multiplyScalar(-C.orbit[0] * fit); shV2.y = C.orbit[1] * fit;
      shmCamChase(nose, shV2, "off");   // (v236) eased toward the mission's framing while one is on
      // (v240, A1) the act's camera never moves under his finger: held where it is while it says so
      const held = shmCamHeld() && !first;
      sh.camOff.lerp(shV2, shmCamCut() ? 1 : held ? 0 : k);   // (v240 r2: the dock's first framing cut to)
      sh.camLag = sh.camOff.distanceTo(shV2);   // (v244, the reach: how far this ease still has to go, asked by shmCamFar)
      camera.position.copy(sh.P).add(sh.camOff);
      shV3.copy(nose).multiplyScalar(C.orbitLook[0] * fit); shV3.y += C.orbitLook[1] * fit;
      shmCamChase(nose, shV3, "look");
      if (first || !sh.lookOff) sh.lookOff = shV3.clone(); else sh.lookOff.lerp(shV3, shmCamCut() ? 1 : held ? 0 : k);
      sh.camLag = Math.max(sh.camLag, sh.lookOff.distanceTo(shV3));
      shV4.copy(sh.P).add(sh.lookOff);
      // (round 2) the tank going: from the side, the two of them in frame with clear sky growing between
      const tk = shTankHold();
      if (tk > 0) {
        const H = SH.tankHold, tp = sh.tank.pivot.position;
        const mid = shV2.copy(sh.P).add(tp).multiplyScalar(0.5);
        const side = shV3.set(-nose.z, 0, nose.x);
        const span = sh.P.distanceTo(tp) / 2 + 40;
        const tanH = Math.tan(camera.fov * DEG / 2) * Math.min(1, camera.aspect);
        const d = Math.max(H.near, span / tanH);
        camera.position.lerp(shV1.copy(mid).addScaledVector(side, d).addScaledVector(shUp, d * H.up), tk);
        shV4.lerp(mid, tk);
        sh.tankHoldK = tk; flags.shuttleTankHold = (flags.shuttleTankHold || 0) + dt * (tk > 0.99 ? 1 : 0);
      }
      camera.lookAt(shV4);
    } else if (homeCam) {
      // re-entry, the glide, the runway: behind along his heading, the world's up, backed off for a tall screen;
      // looking ahead of him, where the next rings are
      const H = SH.homeCam, w = sh.w;
      const q = sh.phase === "reentry" && w.re ? clamp(w.re.s / Math.max(1, w.re.len), 0, 1) : 1;
      const m = smoothstep(0.55, 0.95, q);
      let back = lerp(H.re[0], H.glide[0], m), up = lerp(H.re[1], H.glide[1], m), ahead = lerp(H.re[2], H.glide[2], m), lookUp = lerp(H.re[3], H.glide[3], m);
      // (round 3) on the runway it swings out to a three-quarter view from behind and to the side, looking back between
      // the ship and its drag chute: the canopy beside him, open, above the dash -- not under the camera
      let side = 0;
      if (sh.phase === "rollout" || sh.phase === "stopped") {
        const r = sh.phase === "stopped" ? 1 : smoothstep(0, H.rollIn, w.rollT);
        back = lerp(back, H.roll[0], r); up = lerp(up, H.roll[1], r); ahead = lerp(ahead, H.roll[2], r); lookUp = lerp(lookUp, H.roll[3], r);
        side = H.rollSide * r;
      }
      const fit = Math.max(1, H.span / (Math.tan(camera.fov * DEG / 2) * camera.aspect) / back);
      const fwdH = shV1.set(-Math.sin(w.heading), 0, -Math.cos(w.heading));
      shV2.copy(fwdH).multiplyScalar(-back * fit); shV2.y = up * fit;
      shV2.x += -fwdH.z * side * fit; shV2.z += fwdH.x * side * fit;   // (his right: the side away from the terminal at either end is not known: the right, always)
      sh.camOff.lerp(shV2, k);
      camera.position.copy(sh.P).add(sh.camOff);
      const gnd = Math.max(terrainEff(camera.position.x, camera.position.z), TUNE.waterLevel) + 4;
      if (camera.position.y < gnd) camera.position.y = gnd;
      shV3.copy(fwdH).multiplyScalar(ahead * fit); shV3.y = lookUp * fit;
      if (first || !sh.lookOff) sh.lookOff = shV3.clone(); else sh.lookOff.lerp(shV3, k);
      camera.lookAt(shV4.copy(sh.P).add(sh.lookOff));
    } else {
      // behind (uprange) and to the west of the stack -- the tower stands on its other side -- looking at its middle
      const d = shV1.set(-Math.sin(sh.az), 0, -Math.cos(sh.az));
      const west = shV2.set(d.z, 0, -d.x);
      const cfg = sh.phase === "climb" ? C.climb : C.pad;
      const az = cfg[2] * DEG;
      shV3.copy(d).multiplyScalar(-Math.cos(az) * cfg[0]).addScaledVector(west, Math.sin(az) * cfg[0]); shV3.y = cfg[1];
      sh.camOff.lerp(shV3, k);
      const mid = shV4.set(0, 0, (SH.stackMid) * s).applyQuaternion(sh.Q).add(sh.B);
      if (sh.phase === "climb" && sh.tankGone) mid.copy(sh.P);
      camera.position.copy(mid).add(sh.camOff);
      // (part B fix) the boosters' canopies: for a moment after they open the camera widens to hold both of them
      // and his own ship in frame -- from behind the canopies, looking up the climb at him
      const hk = shCanopyHold();
      if (hk > 0) {
        const H = SH.holdCam, b0 = sh.boosters[0], b1 = sh.boosters[1] || b0;
        const cx = (b0.p.x + b1.p.x) / 2, cy = (b0.p.y + b1.p.y) / 2 + b0.half * 0.8, cz = (b0.p.z + b1.p.z) / 2;
        const toMe = shV2.set(mid.x - cx, mid.y - cy, mid.z - cz);
        const far = toMe.length(); toMe.normalize();
        const spread = Math.hypot(b0.p.x - b1.p.x, b0.p.y - b1.p.y, b0.p.z - b1.p.z) / 2 + SH.chuteR * 1.3;
        const tanH = Math.tan(camera.fov * DEG / 2) * Math.min(1, camera.aspect);
        const back = Math.max(160, spread / (tanH * H.back));
        // behind the canopies along the line to him, a little to the west and above
        const hx = cx - toMe.x * back + west.x * back * 0.25, hy = cy - toMe.y * back + back * 0.18, hz = cz - toMe.z * back + west.z * back * 0.25;
        camera.position.set(lerp(camera.position.x, hx, hk), lerp(camera.position.y, hy, hk), lerp(camera.position.z, hz, hk));
        // looking between them: a third of the way from the canopies to him (far as he is, he stays in frame)
        mid.set(lerp(mid.x, cx + (mid.x - cx) * 0.38, hk), lerp(mid.y, cy + (mid.y - cy) * 0.38, hk), lerp(mid.z, cz + (mid.z - cz) * 0.38, hk));
        sh.holdCam = hk; flags.shuttleCanopyHold = (flags.shuttleCanopyHold || 0) + dt * (hk > 0.99 ? 1 : 0);
        void far;
      }
      const gnd = Math.max(terrainEff(camera.position.x, camera.position.z), TUNE.waterLevel) + 3;
      if (camera.position.y < gnd) camera.position.y = gnd;
      camera.lookAt(mid);
    }
    return;
  }
  // (v236) a mission's own window (high behind the tail, looking down and forward into the bay at the arm and the
  // satellite, fitted along that line: TUNE.shuttle.mission.aft): a cut, in and out
  if (shmSeatCam(dt)) return;
  // the seat: over the cockpit, looking out along the orbiter's top and nose -- never down the tank, never upside down
  shV1.set(SH.eye[0] * s, SH.eye[1] * s, SH.eye[2] * s).applyQuaternion(sh.Q).add(sh.P);
  camera.position.copy(shV1);
  const look = shV4;
  if (homeCam && sh.phase !== "turn" && sh.phase !== "burn") {
    // home: along the way he is going (his heading, the flight path's angle), a little down: the rings, then
    // the runway over the nose
    const w = sh.w;
    let g = clamp(w.gam || 0, -20, 10) * DEG - SH.homeCam.seatDown * DEG;
    // (re-entering nose high: the eyes stay over the nose, never down through it)
    if (sh.phase === "reentry") g = Math.max(g, ((w.pitch || 0) - 22) * DEG);
    // in a turn the next ring swings off to the side of a tall screen: the eyes turn just enough to keep it in
    // the middle part of the screen (inside 60% of the half-width), never more than 50 degrees
    let yaw = w.heading;
    const next = w.path && w.path.rings.find(r => !r.eaten && r.s < w.sNear - 60);
    if (next && (sh.phase === "glide" || sh.phase === "final")) {
      const e = wrapPi(Math.atan2(-(next.p.x - sh.P.x), -(next.p.z - sh.P.z)) - w.heading);
      const half = Math.atan(Math.tan(camera.fov * DEG / 2) * camera.aspect) * 0.6;
      yaw += clamp(e - clamp(e, -half, half), -50 * DEG, 50 * DEG);
    }
    look.set(-Math.sin(yaw) * Math.cos(g), Math.sin(g), -Math.cos(yaw) * Math.cos(g));
  } else {
    const nose = shV2.set(0, 0, -1).applyQuaternion(sh.Q);
    const orbitish = sh.phase === "orbit" || sh.phase === "coast" || sh.phase === "turn" || sh.phase === "burn";
    // (round 2) on the pad and in the climb: along the body, as the rocket's seat looks -- the launch goes UP
    look.copy(nose);
    let h = Math.hypot(look.x, look.z);
    if (h < 0.05) { look.x = -Math.sin(sh.az) * 0.05; look.z = -Math.cos(sh.az) * 0.05; h = 0.05; }
    const el0 = Math.atan2(look.y, h), lo = -C.seatDown, hi = orbitish ? C.seatUp : C.seatUpClimb;
    const elv = clamp(orbitish ? el0 - 10 * DEG : el0, lo * DEG, hi * DEG);
    look.set(look.x / h * Math.cos(elv), Math.sin(elv), look.z / h * Math.cos(elv));
  }
  if (!sh.seatInit) { sh.seatLook.copy(look); sh.seatInit = true; }
  sh.seatLook.lerp(look, 1 - Math.exp(-3 * dt)).normalize();
  // (round 3) the burn home, felt from the seat: the cabin shakes (the game's clock, never the wall's), and the
  // engines' light comes up at the window's lower edges
  const burning = !!sh.burnOn && !state.exploding, SB = SHH.seatBurn;
  const shake = burning ? SB.shake * smoothstep(0, 0.4, sh.t) : 0;
  if (shake > 0) camera.position.set(camera.position.x + shake * Math.sin(state.gameT * 53), camera.position.y + shake * Math.sin(state.gameT * 71 + 1.3), camera.position.z + shake * Math.sin(state.gameT * 61 + 2.1));
  camera.lookAt(shV1.addScaledVector(sh.seatLook, 100));
  if (BG && burning) {
    camera.updateMatrixWorld();
    const e = camera.matrixWorld.elements, hy = Math.tan(camera.fov * DEG / 2) * SB.dist, hx = hy * camera.aspect;
    for (let i = 0; i < 2; i++) {
      const g = BG[i], sx = i ? 1 : -1;
      g.position.set(camera.position.x - e[8] * SB.dist + e[0] * sx * hx * SB.at[0] - e[4] * hy * SB.at[1],
                     camera.position.y - e[9] * SB.dist + e[1] * sx * hx * SB.at[0] - e[5] * hy * SB.at[1],
                     camera.position.z - e[10] * SB.dist + e[2] * sx * hx * SB.at[0] - e[6] * hy * SB.at[1]);
      g.scale.setScalar(hy * SB.size);
      g.material.opacity = SB.op * smoothstep(0, 0.4, sh.t) * (0.85 + 0.15 * Math.sin(state.gameT * 29 + i));
      g.visible = true;
    }
  }
}
// how far the climb's chase camera is widened to hold the boosters' canopies with him (0..1)
function shCanopyHold() {
  if (sh.phase !== "climb" || !sh.srbGone || sh.boosters.length < 2 || sh.sepAt < 0) return 0;
  if (!sh.boosters.every(b => b.mode === "free" || b.mode === "open")) return 0;
  const H = SH.holdCam, ts = sh.t - SH.sepT;
  return smoothstep(H.from, H.from + H.ease, ts) * (1 - smoothstep(H.to - H.ease, H.to, ts));
}
