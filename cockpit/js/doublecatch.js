"use strict";
// ---------------------------------------------------------------------------
// WORKING RULES -- THE DOUBLE CATCH (v285; the parent, 2026-12-24: "HE moves the tower's arms: drag them to line up with it,
// and they close by themselves. Clang."). The Starship's long mission: the tower catches the booster (doublecatch.js),
// then he flies on and it catches the ship too (doublecatch2.js: steps 13 to 24). Our own story, told after a real flight; no real name or logo anywhere.
//
// WHAT IT IS: a run of missionkit.js's steps (mkNew, mkFrame) with its own pictures. rocket.js asks dcHolds() and, while it
// says yes, does not fly: the ship climbs, the booster falls and hovers on paths of their own, so there is nothing to hit
// and NO BANG IS POSSIBLE. Not joined, no line of this file touches the rocket.
//
// EVERY LAUNCH FROM THE PAD IS THIS (v292; the parent, 2026-12-24, who launched straight away and never saw it: "EVERY Starship launch from
// the pad is the catch mission. No radio call to wait for, no ordinary flight in between. He can still leave it at any time."). He stands on
// the pad -> it is there, `first` s later or the moment his finger is on the fire button, whichever comes first (the voice, a ring on the
// button; the tower's lights run for `lights` s) -> he launches, as he always does: he has JOINED. It waits for him as long as he stands
// there. Come down at home and the fire button held before the new rocket is out: it is out at once (dcFresh). After leaving one he
// flies an ordinary ship from where he is, until he is on the pad again.
// The way out is always up: the go button (rocketSkipToLanding) and the house. Every way out is dcEnd: nothing left drawn,
// the arms given back to rocket.js updatePad, the ship his to fly from where it is.
//
// WHERE HE "IS": state.x/y/z is what he LOOKS AT -- the ship, then the booster, then the tower -- so the sky, the light, the
// scenery and the altimeter are right for the picture; the ship itself waits in m.ship and is given back at the end.
// THE CAMERA: a SHOT is fitted once (mkFit, in the part of the glass clear of every button, the strip and the dials) and then
// rides its anchor without turning. It eases to another shot of the same thing and cuts to one of another, and only while no
// finger is down (m.kitWait: nothing is asked meanwhile). A step's `begin` runs as its picture arrives, never before.
// THE CATCH's shot (`tower`) is LOW, near the pad, looking up between the arms, one shot for steps 9 to 11; from its fall on the booster is
// drawn DCQ.big times its size, as a real one stands beside its tower. The ship's own catch uses the same shot, arms and size.
// THE CATCH (row `arms`): his finger's dx swings the arms, their middle following it across the glass. Over the beam's foot
// (`tol` m) for `hold` s: they close by themselves. Not over it: the booster hovers, for ever. The help swings them (assist).
// DATA: DC_ROWS (the second half adds rows), DC_ENDINGS, DC_SURPRISES, TUNE.doubleCatch.starts -- each picked by dcPick, never the
// same twice running, from the mission's own count: no Math.random here. Meshes are built in vkQuiet, at the first call.
// HARNESS DOORS (nothing under cockpit/ calls them): dc.off (no mission: an ordinary flight), dcForce().
// ---------------------------------------------------------------------------
const DCQ = TUNE.doubleCatch;
const dc = { off: false, m: null, wait: DCQ.first, put: null, lamp: null, n: 0, last: {}, log: [], kit: null, shot: null, hud: false, drawn: false, armY: null, armA: null };
const dcV = new THREE.Vector3(), dcW = new THREE.Vector3(), dcN = new THREE.Vector3(), dcM4 = new THREE.Matrix4(), dcUp = new THREE.Vector3(0, 1, 0), dcNose = new THREE.Vector3(0, 0, -1), dcZ = new THREE.Vector3(0, 0, 1);
const DC_FREE = [];

// ---- who asks ------------------------------------------------------------------------------------------------------
function dcAct() { return dc.m; }                               // voice.js: from the call to the end
function dcHolds() { return !!dc.m && !dc.m.call; }             // rocket.js, traffic.js, flight.js, buttons.js: the mission flies
function dcShotOn() { return dcHolds() && !!dc.shot; }          // vehicle.js: seen from outside, from the seat too
function dcSeesShip() { return dcHolds() && dc.m.see === "ship" && !dc.m.two; }   // (the second half draws a ship of its own, m.v)
function dcTower() { return airports.find(r => r.idx === state.originIdx && r.catchArms) || null; }
function dcOnPad() {
  if (!state.vp || !state.vp.starship || vehKind() !== "rocket") return false;
  const a = dcTower(); if (!a) return false;
  return state.phase === "TAXI" && !rk.onBody && rk.stage === 0 && !(rk.refitT > 0) && !recoveryActive() && !state.exploding && Math.hypot(state.x - a.padX, state.z - a.padZ) < 20;
}
function dcLog(what) { dc.log.push({ t: +state.gameT.toFixed(2), what, step: dc.m && !dc.m.k.fin ? dc.m.k.rows[dc.m.k.i].key : "" }); if (dc.log.length > 60) dc.log.shift(); }
// one of a list, in turn, never the last one again
function dcPick(name, list) { let i = (dc.n - 1) % list.length; if (i === dc.last[name] && list.length > 1) i = (i + 1) % list.length; dc.last[name] = i; return list[i]; }

// ---- its things ------------------------------------------------------------------------------------------------------
function dcPut(o, order) { o.traverse(q => { q.userData.noSolid = q.userData.noShatter = true; if (order) q.renderOrder = order; }); o.visible = false; scene.add(o); return o; }
function dcBuild() {
  if (dc.kit) return dc.kit;
  return vkQuiet(0, () => {
    const K = TUNE.palette, B = new THREE.BoxGeometry(1, 1, 1), C = new THREE.CylinderGeometry(1, 1, 1, 12), F = DCQ.fire;
    // the flame under whatever burns: a wide orange tongue, a white-hot one in it (its root at 0, streaming along +y)
    const cone = (c, o) => new THREE.Mesh(new THREE.ConeGeometry(1, 1, 12, 1, true).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    const fire = new THREE.Group(), out = cone(K.flame, 0.85), inn = cone(0xfff2b0, 0.95), glow = glowSprite(F.glow, 1, 0.8);
    inn.scale.set(0.5, 0.6, 0.5); fire.userData.glow = glow; fire.add(out, inn, glow);
    // the beam from the booster to the arms, and the round light it makes there: yellow, green once lined up
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 18, 1, true), new THREE.MeshBasicMaterial({ color: K.warning, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    const spot = new THREE.Mesh(new THREE.RingGeometry(0.62, 1, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: K.warning, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthTest: false, fog: false }));
    const puffs = []; for (let i = 0; i < DCQ.puff.n; i++) { const s = glowSprite(0xf2f4f7, 1, 0); s.material.blending = THREE.NormalBlending; s.userData.t = 9; puffs.push(dcPut(s, 4)); }
    // the crew's carrier: a low flat bed on many wheels, a cab, a cradle for the booster's foot
    const T = DCQ.truck, L = T.len, parts = [{ g: B, c: K.warning, p: [0, 1.5, 0], s: [L, 1.1, 5.2] }, { g: B, c: K.fire, p: [L / 2 + 1.7, 2.3, 0], s: [3.2, 3.2, 4.6] }, { g: B, c: K.sea, p: [L / 2 + 3.32, 2.9, 0], s: [0.12, 1.3, 3.8] }, { g: C, c: K.slate, p: [0, 2.5, 0], s: [2.3, 1.0, 2.3] }];
    for (let i = 0; i < 5; i++) for (const z of [-2.4, 2.4]) parts.push({ g: C, c: K.ink, p: [-L / 2 + 1.4 + i * (L + 1) / 4, 0.85, z], r: [Math.PI / 2, 0, 0], s: [0.85, 0.7, 0.85] });
    const truck = rsqMesh(parts), folk = [[K.fire, K.slate, 0xc98a5e, K.warning], [K.warning, K.slate, 0x8d5a3a, K.white]].map(q => dcPut(rsqPerson(...q)));
    folk.forEach(g => g.scale.multiplyScalar(T.person));
    truck.scale.multiplyScalar(T.size);
    const beacons = []; for (let i = 0; i < DCQ.beacon.n; i++) beacons.push(dcPut(glowSprite(i % 2 ? K.fire : K.warning, DCQ.beacon.size, 1), 5));
    return dc.kit = { beacons, fire: dcPut(fire, 3), beam: dcPut(beam, 2), spot: dcPut(spot, 6), puffs, truck: dcPut(truck), folk, pn: 0, paint: [K.fire, K.warning].map(c => new THREE.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: 0.3 })) };
  });
}
function dcThings() { const Q = dc.kit; return Q ? [["fire", Q.fire], ["beam", Q.beam], ["spot", Q.spot], ["carrier", Q.truck], ...Q.puffs.map((s, i) => ["puff " + i, s]), ...Q.beacons.map((s, i) => ["beacon " + i, s]), ...Q.folk.map((g, i) => ["crew " + i, g]), ...dc2Things()] : []; }
// what hangs in the arms: the booster, or in the second half the ship ({ x, y, z }: y is what rests on them); m from there to its engines; how far over the arms it rests
const dcHB = (m) => m.two ? m.v.h : m.b, dcHF = (m) => m.two ? DCQ.two.hang * dcSize() * DCQ.big : dcFootB(m), dcRest = (m) => m.two ? DCQ.two.rest : DCQ.arm.rest;
function dcHideKit() { for (const [, o] of dcThings()) { o.visible = false; if (o.userData.life) o.userData.t = 9; } }
// a soft round puff of steam or dust, at (x, y, z), moving (vx, vy, vz) m/s
function dcPuff(x, y, z, size, vx, vy, vz, color, life) {
  const Q = dc.kit, s = Q.puffs[Q.pn++ % Q.puffs.length], u = s.userData; s.position.set(x, y, z); s.material.color.setHex(color || 0xf2f4f7);
  u.t = 0; u.life = life || DCQ.puff.life; u.s = size; u.vx = vx; u.vy = vy; u.vz = vz; s.visible = true;
}
function dcPuffs(dt) {
  for (const s of dc.kit.puffs) {
    const u = s.userData; if (u.t >= (u.life || 0)) { s.visible = false; continue; }
    u.t += dt; const k = Math.min(1, u.t / u.life); s.position.x += u.vx * dt; s.position.y += u.vy * dt; s.position.z += u.vz * dt; s.scale.setScalar(u.s * (1 + 1.6 * k)); s.material.opacity = 0.75 * Math.min(1, k * 6) * (1 - k);
  }
}
// `n` times a second (game time): true on the frame
const dcEvery = (m, n, dt) => Math.floor(m.t * n) !== Math.floor((m.t - dt) * n);

// ---- the booster (m.b): its own pose, `a` radians its nose is up from the way they fly --------------------------------------
function dcBoosterMake(m) {   // the stack's own, taken off it where it is
  const p = vehicleModel.userData.rocket, b = m.b;
  vehicleModel.updateMatrixWorld(true);
  const g = vkQuiet(0, () => p.booster.clone()); p.booster.matrixWorld.decompose(g.position, g.quaternion, g.scale); g.visible = true;
  g.traverse(q => { q.userData.noSolid = q.userData.noShatter = true; if (q.isMesh && !Array.isArray(q.material) && q.material.emissive) { q.material = vkQuiet(0, () => q.material.clone()); q.material.emissive.setHex(q.material.color.r > 0.3 ? DCQ.lit : DCQ.litDark); } }); scene.add(g);   // (its shaded side still reads against the dark tower)
  b.g = g; b.x = state.x; b.y = state.y; b.z = state.z; b.a = state.pitch * DEG;
  // (its four little wings are one mesh on the stack, toyfinish.js: four of its own here, that fold)
  const old = g.children.find(q => q.isMesh && q.material.color && q.material.color.getHex() === RK.starship.lit.of[1]); if (old) old.visible = false;
  b.fins = vkQuiet(0, () => { const geo = new THREE.BoxGeometry(1.2, 0.16, 0.95), mat = new THREE.MeshLambertMaterial({ color: TUNE.palette.slate, emissive: DCQ.litDark }); return [0, 1, 2, 3].map(i => { const a = i * Math.PI / 2 + Math.PI / 4, q = new THREE.Mesh(geo, mat); q.position.set(Math.cos(a) * 1.65, Math.sin(a) * 1.65, 1); q.rotation.z = a; q.userData.noSolid = q.userData.noShatter = true; g.add(q); return q; }); });
  b.g0 = g.scale.x; b.fins.forEach(q => { q.userData.dcS = q.scale.clone(); q.userData.dcA = q.rotation.z; q.userData.dcR = Math.hypot(q.position.x, q.position.y); q.rotation.order = "ZYX"; });
  rk.stage = 1; rocketApplyStages(vehicleModel); stageSep(); flags.stageDrops = (flags.stageDrops || 0) + 1;
}
function dcBoosterPose(m) {
  const b = m.b; if (!b.g) return;
  b.g.position.set(b.x, b.y, b.z); b.g.scale.setScalar(b.g0 * (b.big || 1));
  if (b.up) b.g.quaternion.setFromAxisAngle(dcZ, b.sway || 0).multiply(Q_UPRIGHT);
  else b.g.quaternion.setFromUnitVectors(dcNose, dcN.set(m.hx * Math.cos(b.a), Math.sin(b.a), m.hz * Math.cos(b.a)));
  const f = b.fin === undefined ? 1 : b.fin; b.fins.forEach((q, i) => {   // (folded flat on its side at 0, out at 1: about their own arm)
    const u = q.userData, r = u.dcR - 0.55 * (1 - f); q.position.x = Math.cos(u.dcA) * r; q.position.y = Math.sin(u.dcA) * r; q.scale.x = u.dcS.x * (0.1 + 0.9 * f); q.rotation.set(b.wag ? 0.6 * Math.sin(m.t * 16 + i * 1.6) * b.wag : 0, 0, u.dcA);
  });
}
const dcSize = () => state.vp.size || 1;
const dcFoot = () => DCQ.foot * dcSize();                        // m from the booster's top (its y) to its engines
// a point of the booster, or of the ship, `d` m from its top toward its engines
const dcFootB = (m) => dcFoot() * (m.b.big || 1);
function dcAlongB(m, d, out) { const b = m.b; if (b.up) return out.set(b.x, b.y - d, b.z); return out.set(b.x - m.hx * Math.cos(b.a) * d, b.y - Math.sin(b.a) * d, b.z - m.hz * Math.cos(b.a) * d); }
function dcAlongS(d, out) { const a = state.pitch * DEG; return out.set(state.x + Math.sin(state.heading) * Math.cos(a) * d, state.y - Math.sin(a) * d, state.z + Math.cos(state.heading) * Math.cos(a) * d); }
// the flame, at a point, streaming along `dir` (away from the engines), `k` 0..1 strong
function dcFire(m, p, dir, k, w) {
  const Q = dc.kit.fire, F = DCQ.fire; Q.visible = k > 0.02; if (!Q.visible) return;
  Q.position.copy(p); Q.quaternion.setFromUnitVectors(dcUp, dir);
  const f = 1 + 0.12 * Math.sin(m.t * 47) + 0.08 * Math.sin(m.t * 31); Q.scale.set((w || 1) * F.w, F.len * k * f, (w || 1) * F.w); Q.userData.glow.scale.set(F.halo, F.halo * Q.scale.x / Q.scale.y, 1);   // (round, whatever the flame's length)
}

// ---- the tower's arms: `open` rad each way, `sw` rad both together, `drop` m let down ----------------------------------------------
function dcArmsSet(m) {   // rocket.js, after updatePad has had its say
  const T = m.tw; T.a.catchArms.forEach((h, i) => { h.rotation.y = (i ? 1 : -1) * T.open + T.sw + (T.shud || 0); h.position.y = dc.armY - T.drop - (T.dip || 0); });
}
function dcArmsBack() { if (dc.armA) for (const h of dc.armA.catchArms) { h.position.y = dc.armY; for (const q of h.children) if (q.userData.dcM) { q.material = q.userData.dcM; q.userData.dcM = null; } } if (dc.armA) for (const lt of dc.armA.catchLights) lt.scale.setScalar(1); dc.armY = dc.armA = null; }
// painted bright while they are his to move (black arms on a black tower were lost)
function dcArmsPaint(a) { for (const lt of a.catchLights) lt.scale.setScalar(DCQ.beacon.lamp); const M = dc.kit.paint; for (const h of a.catchArms) h.children.forEach((q, i) => { if (!q.userData.dcM) { q.userData.dcM = q.material; q.material = M[i ? 1 : 0]; } }); }
// green, the whole of them, while the booster is over them and as they hold it
function dcArmsHue(on) { const K = TUNE.palette; dc.kit.paint.forEach((q, i) => { const c = on ? K.green : i ? K.warning : K.fire; q.color.setHex(c); q.emissive.setHex(c); q.emissiveIntensity = on ? 0.55 : 0.4; }); }
const dcMidX = (m) => m.tw.x + Math.sin(m.tw.sw) * DCQ.arm.reach;                       // the arms' middle, where the booster comes down
const dcMidZ = (m) => m.tw.z + (Math.cos(m.tw.sw) - 1) * DCQ.arm.reach;
const dcBeamX = (m) => m.tw.x + m.s.at + Math.sin(m.t * DCQ.drift.rate) * DCQ.drift.amp * ((m.two && m.sup.drift) || 1);
const dcArmsWant = (m) => Math.asin(clamp((dcBeamX(m) - m.tw.x) / DCQ.arm.reach, -DCQ.arm.max, DCQ.arm.max));

// ---- the shots ---------------------------------------------------------------------------------------------------------------
// `at`: what it rides; `fwd`: which way it looks, in the flight's own axes for the ship and the booster ([along, up, across]: across
// 1 looks with the way they fly going to the right), in the world's for the tower; `box`: [x0, x1, y0, y1, z0, z1] m kept in the picture
function dcAnchor(m, at, out) {
  if (at === "ship") return out.set(m.ship.x, m.ship.y, m.ship.z);
  if (at === "globe") return out.set(m.tw.x, m.tw.gy + DCQ.two.high, m.tw.z);
  if (at === "v") return out.set(m.v.c.x, m.v.c.y, m.v.c.z);
  if (at === "boost") return dcAlongB(m, dcFootB(m) / 2, out);   // (its middle)
  return out.set(m.tw.x, m.tw.gy, m.tw.z);
}
function dcFit(m, S, key) {
  const D = DCQ.shots[key], R = rsqRect(), W = innerWidth, H = innerHeight, p = DCQ.cam.pad, X = (H > W && D.tall) || D.box, own = D.at !== "tower", pts = [];
  const v = (a, b, c) => own ? new THREE.Vector3(m.hx * a - m.hz * c, b, m.hz * a + m.hx * c) : new THREE.Vector3(a, b, c);
  for (const a of [X[0], X[1]]) for (const b of [X[2], X[3]]) for (const c of [X[4], X[5]]) pts.push(v(a, b, c));
  const f = (H > W && D.tallFwd) || D.fwd, fwd = own ? new THREE.Vector3(m.hz * f[2] + m.hx * f[0], f[1], -m.hx * f[2] + m.hz * f[0]).normalize() : new THREE.Vector3(...f).normalize();
  const rc = { x0: (R.x0 + p) / W * 2 - 1, x1: (R.x1 - p) / W * 2 - 1, y0: 1 - (R.y1 - p) / H * 2, y1: 1 - (R.y0 + p) / H * 2 };
  mkFit(fwd, dcUp, pts, rc, S.p, dcW); dcM4.lookAt(S.p, dcW, dcUp); S.q.setFromRotationMatrix(dcM4);
}
const dcRectKey = () => { rsqRect(); return rsq.rectKey; };
function dcStart(m) { const k = m.k, row = k.rows[k.i]; if (m.begun !== k.i && k.phase === "do") { m.begun = k.i; if (row.begin) row.begin(m); } }
// once a frame, before the steps: the shot this step wants; true while it is on its way
function dcShotTick(m, dt) {
  const k = m.k, row = k.rows[k.i], S = dc.shot, free = !state.touching, want = k.phase === "pay" ? m.payShot || (S && S.key) || row.shot : row.shot;
  if (!S || S.key !== want) {
    if (!free && S) return true;
    const at = DCQ.shots[want].at, same = !S || (DCQ.shots[S.key].at === at && !(row.cut && k.phase === "do"));
    dcStart(m); m.noStrip = at === "tower";   // (at the tower the whole height is the picture's)
    const N = { key: want, at, p: new THREE.Vector3(), q: new THREE.Quaternion(), p0: new THREE.Vector3(), q0: new THREE.Quaternion(), u: same ? 0 : 1, rect: dcRectKey() };
    N.p0.copy(camera.position).sub(dcAnchor(m, at, dcV)); N.q0.copy(camera.quaternion); dcSee(m, at); dcFit(m, N, want); dc.shot = N; return true;
  }
  dcStart(m);
  if (S.u >= 1 && free && S.rect !== dcRectKey()) { S.rect = rsq.rectKey; S.p0.copy(S.p); S.q0.copy(S.q); dcFit(m, S, S.key); if (S.p0.distanceTo(S.p) > 0.5) S.u = 0; }   // (the strip came, a button went, the screen turned)
  if (S.u < 1 && free) S.u = Math.min(1, S.u + dt / DCQ.cam.t);
  return S.u < 1;
}
// what the picture is of: he is there
function dcSee(m, at) { if (m.see === at) return; m.see = at; dcWhere(m); dcSpace(m); }
function dcSpace(m) { state.spaceF = clamp((state.y - m.tw.gy - TUNE.spaceAltitude) / TUNE.spaceBlendBand, 0, 1); }
function dcWhere(m) {
  const h = m.see === "ship" ? m.ship : m.see === "boost" ? m.b : m.see === "v" ? m.v.c : m.see === "globe" ? { x: m.tw.x, y: m.tw.gy + DCQ.two.high, z: m.tw.z } : { x: m.tw.x, y: m.tw.arm, z: m.tw.z };
  state.x = h.x; state.y = Math.max(h.y, m.tw.gy + 4); state.z = h.z;
}
// vehicle.js applyCamera's first line: true, it has set the camera
function dcCamera() {
  if (!dcShotOn() || state.exploding) return false;
  const m = dc.m, S = dc.shot, e = smoothstep(0, 1, S.u); dcAnchor(m, S.at, dcV);
  camera.position.lerpVectors(S.p0, S.p, e).add(dcV); camera.quaternion.copy(S.q0).slerp(S.q, e); camera.up.set(0, 1, 0);
  if (m.shake > 0.002 && !state.touching) { const a = m.shake * DCQ.shake.amp; camera.position.x += a * Math.sin(m.t * 61); camera.position.y += a * Math.sin(m.t * 73); }
  camera.updateMatrixWorld(); return true;
}

// ---- the steps ---------------------------------------------------------------------------------------------------------------
const dcI = (s) => `<svg viewBox="0 0 40 40">${s}</svg>`, dcTube = (x, y, h, c) => `<rect x="${x}" y="${y}" width="8" height="${h}" rx="1.5" fill="${c || "#c9ced6"}"/>`, dcFl = (x, y) => `<path d="M${x} ${y}h8l-4 9z" fill="#ff7a1a"/>`;
const DC_ICON = {
  go: dcI(`<path d="M16 12l4-9 4 9v16h-8z" fill="#c9ced6"/>${dcFl(16, 28)}`),
  tip: dcI(`<g transform="rotate(38 20 20)"><path d="M16 14l4-9 4 9v13h-8z" fill="#c9ced6"/>${dcFl(16, 27)}</g><path d="M6 14a17 17 0 0 1 9-9" fill="none" stroke="#5ff1ff" stroke-width="3"/>`),
  light: dcI(`<path d="M16 10l4-7 4 7v7h-8z" fill="#c9ced6"/>${dcFl(16, 17)}${dcTube(16, 27, 11, "#8a93a0")}`),
  split: dcI(`<path d="M16 10l4-7 4 7v6h-8z" fill="#c9ced6"/>${dcTube(16, 25, 12)}<path d="M8 20h24" stroke="#5ff1ff" stroke-width="2.5" stroke-dasharray="4 3"/>`),
  turn: dcI(`${dcTube(16, 13, 14)}<path d="M7 25a14 14 0 1 1 9 8" fill="none" stroke="#5ff1ff" stroke-width="3"/><path d="M11 33l8-4v7z" fill="#5ff1ff"/>`),
  burn: dcI(`<g transform="rotate(-60 20 20)">${dcTube(16, 8, 16)}${dcFl(16, 24)}</g>`),
  fins: dcI(`<path d="M11 39V11q0-8 9-8t9 8v28z" fill="#e3e7ec"/><path d="M11 27h18v3H11z" fill="#8a93a0"/><path d="M4 11h8v8H4zM28 11h8v8h-8zM16.5 11h7v8h-7z" fill="#1f2328" stroke="#8a93a0" stroke-width="1"/>`),
  slow: dcI(`${dcTube(16, 3, 18)}<path d="M13 21h14l-7 16z" fill="#ff7a1a"/><path d="M17 21h6l-3 9z" fill="#fff2b0"/>`),
  open: dcI(`<path d="M1 39V2h8v37z" fill="#1f2328" stroke="#8a93a0" stroke-width="1.2"/><path d="M1 11l8 7M1 21l8 7M1 31l8 7" stroke="#8a93a0" stroke-width="1.2"/><path d="M20 17V8q0-5 5-7 5 2 5 7v9z" fill="#f2f4f7"/><path d="M20 17h10l-5 9z" fill="#ffd23e"/><path d="M9 23h4q0 9 12 10 12-1 12-10h3q1 15-15 16Q9 38 9 23z" fill="#ff7a1a"/>`),
  arms: dcI(`<path d="M1 39V2h8v37z" fill="#1f2328" stroke="#8a93a0" stroke-width="1.2"/><path d="M1 11l8 7M1 21l8 7M1 31l8 7" stroke="#8a93a0" stroke-width="1.2"/><path d="M17 34V10q0-6 7-9 7 3 7 9v24z" fill="#f2f4f7"/><path d="M9 14h29q2 0 2 3v3H9z" fill="#ff7a1a"/><path d="M17 34h3l1.5 4 1.5-4h2l1.5 4 1.5-4h3v-3H17z" fill="#8a93a0"/>`),
  horn: dcI(`<path d="M5 16h8L28 6v28L13 24H5z" fill="#ffd23e"/><path d="M32 13q4 7 0 14" fill="none" stroke="#f2f4f7" stroke-width="3"/>`),
  crew: dcI(`${dcTube(10, 3, 20)}<path d="M3 24h22v6H3z" fill="#ffd23e"/><path d="M26 18h9v12h-9z" fill="#ff7a1a"/><circle cx="9" cy="32" r="4" fill="#5c6672"/><circle cx="20" cy="32" r="4" fill="#5c6672"/><circle cx="31" cy="32" r="4" fill="#5c6672"/>`),
};
// a step that is one touch on a thing: `at(m, out)` the thing, `r` px its ring
function dcTapRow(o) {
  const ts = (m) => [rsqPx(o.at(m, dcV), o.r || DCQ.touch)];
  return Object.assign({ gesture: "tap", targets: ts, cue: (m, t) => mkCueTap(m, t), ghost: (m) => { const t = ts(m)[0]; return { kind: "tap", x: t.x, y: t.y }; },
    enter(m) { m.hit = false; }, frame(m, g) { if (mkTap(m.k, g, ts(m)) >= 0) { m.hit = true; chirp(); return true; } return false; }, assist(m) { m.hit = true; }, done: (m) => m.hit, end(m) { m.hit = true; } }, o);
}
// a step that is one drag: `u` names its 0..1 in m.s; `px` of finger along `way` ([x, y] on the glass, y down) do it all
function dcDragRow(o) {
  const L = Math.hypot(...o.way), from = (m) => rsqPx(o.at(m, dcV), DCQ.touch);
  const trk = (m) => { const a = from(m), R = rsqRect(); return { x0: a.x, y0: a.y, x1: clamp(a.x + o.way[0] / L * DCQ.track, R.x0, R.x1), y1: clamp(a.y + o.way[1] / L * DCQ.track, R.y0, R.y1) }; };
  return Object.assign({ gesture: "drag", targets: (m) => [from(m)], cue: (m) => { const T = trk(m); return { kind: "along", track: T, ring: true, handle: { x: T.x0, y: T.y0 } }; }, ghost: (m) => { const T = trk(m); return { kind: "drag", x: T.x0, y: T.y0, tx: T.x1, ty: T.y1 }; },
    enter(m) { m.s[o.u] = 0; },
    frame(m, g) { if (!g.touch || g.down) return false; const d = (g.dx * o.way[0] + g.dy * o.way[1]) / L, u = m.s[o.u]; m.s[o.u] = clamp(u + d / o.px, 0, 1); return m.s[o.u] > u; },
    assist(m, dt) { m.s[o.u] = Math.min(1, m.s[o.u] + dt / DCQ.assist); }, done: (m) => m.s[o.u] >= 1, end(m) { m.s[o.u] = 1; } }, o);
}
const DC_P = DCQ.pay;
// THE CATCH, a row: his drag swings the arms (the booster's, and in the second half the ship's)
function dcArmsStart(m, at) { Object.assign(m.s, { at, on: 0, lock: 0, hov: 0, caught: 0, said: false, was: false, lined: false, wide: true }); }
function dcArmsRow(o) {
  return Object.assign({ icon: DC_ICON.arms, gesture: "drag", pay: DC_P.arms, shot: "tower",
    targets: (m) => [rsqPx(dcV.set(dcMidX(m), m.tw.arm, dcMidZ(m)), DCQ.touch)],
    cue(m) { if (m.s.lock) return null; const h = rsqPx(dcV.set(dcMidX(m), m.tw.arm, dcMidZ(m)), DCQ.touch), s = rsqPx(dcV.set(dcBeamX(m), m.tw.arm, m.tw.z), DCQ.touch); return { kind: "along", ring: true, track: { x0: h.x, y0: h.y, x1: s.x, y1: s.y }, handle: { x: h.x, y: h.y }, socket: { x: s.x, y: s.y } }; },
    ghost(m) { const c = this.cue(m); return c && { kind: "drag", x: c.handle.x, y: c.handle.y, tx: c.socket.x, ty: c.socket.y }; },
    frame(m, g, dt) {
      const T = m.tw, s = m.s; if (s.lock) return true;
      const off = Math.abs(dcBeamX(m) - dcMidX(m));
      if (g.touch && !g.down && g.dx) {   // (1:1: the arms' middle goes across the glass as far as his finger)
        const x0 = dcV.set(T.x, T.arm, T.z).project(camera).x, px = Math.max(1, (dcV.set(T.x + 1, T.arm, T.z).project(camera).x - x0) / 2 * innerWidth);
        T.sw = Math.asin(clamp(Math.sin(T.sw) + g.dx / px / DCQ.arm.reach, -DCQ.arm.max, DCQ.arm.max));
      }
      const now = Math.abs(dcBeamX(m) - dcMidX(m)), there = dcHB(m).y - dcHF(m) <= T.arm + DCQ.come.hover + 1;
      s.lined = now < DCQ.tol; s.on = s.lined && there ? s.on + dt : 0;
      if (s.lined && !s.was) chime(); s.was = s.lined;
      if (there && !s.lined) { s.hov += dt; if (s.hov > DCQ.hoverSay && !s.said) { s.said = true; m.say.push("hover"); } }
      if (s.on >= DCQ.hold) { s.lock = m.t; s.ly = dcHB(m).y; dcLog("lined up"); }
      return g.touch && (now < off - 0.01 || s.lined);
    },
    assist(m, dt) { const T = m.tw; T.sw += clamp(dcArmsWant(m) - T.sw, -DCQ.arm.help * dt, DCQ.arm.help * dt); },
    done: (m) => !!m.s.caught, end(m) { dcCaught(m, true); }}, o);
}
const DC_ROWS = [
  // THE CALL and the launch: his own (rocket.js): the ring is only drawn round his fire button
  { key: "go", icon: DC_ICON.go, gesture: "hold", pay: DC_P.go, shot: "ship",
    targets() { const r = el.throttleBtn.getBoundingClientRect(); return r.width ? [{ x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2 + DCQ.btnRing }] : DC_FREE; },
    cue: (m, t) => mkCueTap(m, t), ghost(m) { const t = this.targets(m)[0]; return t ? { kind: "hold", x: t.x, y: t.y } : null; },
    frame: () => state.throttleHeld, done: () => state.phase === "AIRBORNE", end() {} },
  dcDragRow({ key: "tip", icon: DC_ICON.tip, pay: DC_P.tip, shot: "ship", u: "tip", px: 190, way: [1, 0.35], at: (m, o) => dcAlongS(-DCQ.nose * dcSize(), o) }),
  dcTapRow({ key: "light", icon: DC_ICON.light, pay: DC_P.light, shot: "joint", at: (m, o) => dcAlongS(0, o), onDone(m) { m.s.lit = m.t; m.shake = 0.5; liftoffRoar(); } }),
  dcTapRow({ key: "split", icon: DC_ICON.split, pay: DC_P.split, shot: "joint", at: (m, o) => dcAlongS(dcFoot() * 0.6, o), onDone(m) { dcBoosterMake(m); m.s.sep = m.t; m.payShot = "part"; } }),
  // (his ship is safe: said here)
  dcDragRow({ key: "turn", icon: DC_ICON.turn, pay: DC_P.turn, shot: "boost", u: "turn", px: 210, way: [1, 0], at: (m, o) => dcAlongB(m, 0, o), begin(m) { m.b.a0 = m.b.a; m.say.push("safe"); } }),
  dcTapRow({ key: "burn", icon: DC_ICON.burn, pay: DC_P.burn, shot: "boost", at: (m, o) => dcAlongB(m, dcFootB(m), o), onDone(m) { m.s.burn = m.t; liftoffRoar(); } }),
  dcTapRow({ key: "fins", icon: DC_ICON.fins, pay: DC_P.fins, shot: "fall", cut: true, at: (m, o) => dcAlongB(m, 1.25 * DCQ.big, o),
    begin(m) { Object.assign(m.b, { x: m.tw.x, z: m.tw.z, y: m.tw.gy + DCQ.fall.y0, up: true, fin: 0, big: DCQ.big }); m.s.v = DCQ.fall.v; sonicBoom(); }, onDone(m) { m.s.fin = m.t; noiseBurst(0.5, 700, 0.18, 0); } }),
  dcTapRow({ key: "slow", icon: DC_ICON.slow, pay: DC_P.slow, shot: "fall", at: (m, o) => dcAlongB(m, dcFootB(m), o), onDone(m) { m.s.slow = m.t; m.shake = 0.6; liftoffRoar(); if (m.sup.line) m.say.push(m.sup.line); } }),
  dcTapRow({ key: "open", icon: DC_ICON.open, pay: DC_P.open, shot: "tower", r: DCQ.touchBig, at: (m, o) => o.set(m.tw.x, m.tw.arm, m.tw.z), begin(m) { m.b.hide = true; }, onDone(m) { m.s.wide = true; stageSep(); } }),
  dcArmsRow({ key: "arms", begin(m) { dcArmsStart(m, m.s.start); m.b.hide = false; m.b.y = m.tw.arm + DCQ.come.from; } }),
  dcTapRow({ key: "horn", icon: DC_ICON.horn, pay: DC_P.horn, shot: "tower", r: DCQ.touchBig, at: (m, o) => o.set(m.tw.x, m.tw.arm - 12, m.tw.z - DCQ.arm.reach), onDone(m) { m.s.truck = m.t; dcShow("sweep"); dcShow("horn"); dcShow("confetti"); } }),
  dcTapRow({ key: "crew", icon: DC_ICON.crew, pay: DC_P.crew, shot: "crew", at: (m, o) => o.set(m.tw.x + m.s.tx - DCQ.truck.len * DCQ.truck.size / 2, m.tw.gy + 3, m.tw.z), onDone(m) { m.s.roll = m.t; m.showN = 0; m.say.push(m.choice === "boost" ? "half2" : "half"); } }),   // (the first half's own ending: he may leave after it)
];
// ---- what is shuffled: the endings (their line: voice.js's `half`, `half2`; their show: [s after the tap, what]) and the surprises
// (`fail`: s one engine will not light for; `line`, `okLine` said as it shows and as it is mended; `drift` x the booster's drifting)
const DC_ENDINGS = [
  { key: "horns", choice: "home", show: [[0.1, "fanfare"], [0.3, "confetti"], [1.4, "horn"], [2.4, "cheer"], [3.2, "sweep"], [4.2, "horn"], [5.2, "confetti"]] },
  { key: "lights", choice: "boost", show: [[0.1, "sweep"], [0.4, "cheer"], [1.6, "confetti"], [2.4, "fanfare"], [3.6, "sweep"], [4.2, "horn"], [5.2, "confetti"]] },
];
// One a flight, dealt by deck.js (kept over a relaunch): the very first is the engine's; the other three are the second half's: `sky` state.sky,
// `mist` 0..1 (dcSky), `lamps` the tower's lights stay on, `drift` x how far the ship drifts, `at` the step it is said at
const DC_SURPRISES = [{ key: "engine", fail: 1.4, line: "s_engine", okLine: "s_engine_ok" }, { key: "wind", drift: 1.7, line2: "s_wind", at: "arms2" }, { key: "night", sky: 3, lamps: true, line2: "s_night", at: "point" }, { key: "fog", mist: 1, lamps: true, line2: "s_fog", at: "point" }];
function dcSurprise() { deckLoad(); const all = DC_SURPRISES.map(q => q.key), first = !deckWas("catch.surprise", all).out.length; if (first) deckDealt("catch.surprise", all, "engine"); const id = first ? "engine" : deckTake("catch.surprise", all); return DC_SURPRISES.find(q => q.key === id); }
function dcShow(what) { if (what === "sweep") tcatch.sweep = TC.sweepTime; else ({ horn: boatHorn, confetti: confettiBurst, cheer, fanfare })[what](); }

function dcCaught(m, quiet) {
  const s = m.s, T = m.tw; if (s.caught) return; s.caught = m.t; s.lock = s.lock || m.t; s.wide = false; if (!m.two) { m.b.hide = false; m.b.up = true; m.b.fin = 1; } const h = dcHB(m);
  if (quiet) { T.sw = 0; T.open = DCQ.arm.shut; return; }
  clang(); deepPop(); noiseBurst(0.4, 110, 0.45, 0); m.shake = 1; flags.dcCatches = (flags.dcCatches || 0) + 1; dcLog("caught");
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; dcPuff(h.x + Math.cos(a) * 3, h.y - dcHF(m) - 2, h.z + Math.sin(a) * 3, 9, Math.cos(a) * 15, -3 + (i % 3) * 3, Math.sin(a) * 15, 0xf2f4f7, 1.8); }   // (the engines cut: a burst of steam where the flame was)
}

// the flame's light on everything near: the ship's own plume lamp, lent to the scene while the ship is not in the picture (one light
// more or less would make every shader again)
function dcLamp(m, b) {
  const L = vehicleModel.userData.plumeLight, Q = DCQ.lamp; if (!L || (m.see === "ship" && !m.two)) { dcLampBack(); return; }
  if (!dc.lamp) { dc.lamp = { L, home: vehicleModel, p: L.position.clone(), d: L.distance }; scene.add(L); }
  L.distance = Q.range; L.intensity = b.hide ? 0 : Q.power * m.fire * (0.9 + 0.1 * Math.sin(m.t * 43)); L.position.set(b.x + Q.off[0], b.y - dcHF(m) + Q.off[1], b.z + Q.off[2]);
}
function dcLampBack() { const q = dc.lamp; if (!q) return; dc.lamp = null; q.L.intensity = 0; q.L.distance = q.d; q.L.position.copy(q.p); q.home.add(q.L); }

// it comes down on its flame between the arms (`b`: the booster, or the ship's h) and hovers till they are under it; gives how strong the flame is
function dcComing(m, b, dt) {
  const s = m.s, T = m.tw; let fire = 1;
  if (!s.lock) { b.x = dcBeamX(m); b.z = T.z; b.y += (T.arm + DCQ.come.hover + dcHF(m) + Math.sin(m.t * 1.7) * 0.5 - b.y) * (1 - Math.exp(-DCQ.come.k * dt)); b.sway = Math.sin(m.t * 1.1) * 0.02; }
  else { const u = clamp((m.t - s.lock) / DCQ.come.down, 0, 1), e = u * u * (3 - 2 * u), g = Math.min(1, 5 * dt); b.y = s.ly + (T.arm + dcRest(m) - s.ly) * e; b.x += (dcMidX(m) - b.x) * g; b.z += (dcMidZ(m) - b.z) * g; s.wide = u < DCQ.come.shutAt; fire = 1 - 0.45 * e; if (u >= 1) dcCaught(m); }
  if (dcEvery(m, 8, dt)) { const c = Math.floor(m.t * 8) * 2.4; dcPuff(b.x + Math.cos(c) * 9, T.gy + DCQ.puff.dust, T.z + Math.sin(c) * 5, 10, Math.cos(c) * 13, 4, Math.sin(c) * 5, Math.floor(m.t * 8) % 3 ? 0xe6e9ee : 0xffd9a0, 2.2); }   // (dust and steam rolling up off the pad, into the foot of the picture)
  return fire;
}
// it hangs there: its weight pulls the arms down and they spring back
function dcHang(m, b, dt) {
  const s = m.s, T = m.tw, D = DCQ.arm, w = m.t - s.caught, sh = Math.exp(-D.dipFade * w);
  T.sw -= T.sw * Math.min(1, 1.6 * dt); T.dip = D.dip * sh * Math.sin(D.dipRate * w); T.shud = D.shudder * sh * Math.sin(w * 70);
  b.x = dcMidX(m); b.z = dcMidZ(m); b.y = T.arm - T.drop + dcRest(m) - T.dip; b.sway = Math.exp(-w * 0.5) * 0.07 * Math.sin(w * 2.4);
}

// ---- the world, every frame -------------------------------------------------------------------------------------------------
function dcWorld(m, dt) {
  const k = m.k, row = k.rows[k.i], key = row.begin && m.begun !== k.i ? "" : row.key, b = m.b, s = m.s, T = m.tw, S = m.ship, Q = dc.kit, A = DCQ.climb;   // (a step whose picture is still to come moves nothing)
  m.shake = Math.max(0, m.shake - dt * DCQ.shake.fade); m.fire = 0; Q.fire.visible = false;
  if (m.two) dc2World(m, dt, key); else {
  // the ship: up and up, then steadily slower toward `top`: it never stops, and never gets anywhere he could miss
  if (m.see === "ship") {
    S.v = Math.min(S.v + A.a * dt, Math.max(A.least, Math.min(A.v, (T.gy + A.top - S.y) * A.k)));
    S.tip += ((s.tip || 0) - S.tip) * Math.min(1, 5 * dt); const a = Math.PI / 2 - S.tip * A.tip * DEG;
    S.y += S.v * dt; S.x += m.hx * Math.cos(a) * S.v * dt; S.z += m.hz * Math.cos(a) * S.v * dt; state.pitch = a / DEG; state.bank = 0;
    if (s.lit && !s.sep) {
      dcAlongS(0.3, dcV); dcFire(m, dcV, dcN.set(-m.hx * Math.cos(a), -Math.sin(a), -m.hz * Math.cos(a)), DCQ.fire.lift, 1.5);
      if (m.t - s.lit < 1.4 && dcEvery(m, 14, dt)) { const c = m.t * 9; dcAlongS(0.3, dcV); dcPuff(dcV.x + Math.cos(c) * 2, dcV.y, dcV.z + Math.sin(c) * 2, 4, Math.cos(c) * 14, S.v - 6, Math.sin(c) * 14, 0xffd9a0, 0.7); }
    }
  }
  if (b.g) {
    let fire = 0;
    if (key === "split") {   // falling back from the ship, along its own way
      const u = m.t - s.sep, d = u * u * 3 + u * 4; b.a = state.pitch * DEG; b.x = S.x - m.hx * Math.cos(b.a) * d; b.y = S.y - Math.sin(b.a) * d; b.z = S.z - m.hz * Math.cos(b.a) * d;
    } else if (key === "turn") {   // about its middle
      const h = dcFoot() / 2; dcAlongB(m, h, dcW); b.a = b.a0 + s.turn * Math.PI * DCQ.turnBy; b.x = dcW.x + m.hx * Math.cos(b.a) * h; b.y = dcW.y + Math.sin(b.a) * h; b.z = dcW.z + m.hz * Math.cos(b.a) * h;
    }
    else if (key === "burn") { if (k.phase === "pay") { fire = smoothstep(0, 0.4, m.t - s.burn); b.x -= m.hx * 60 * dt * fire; b.z -= m.hz * 60 * dt * fire; } }
    else if (key === "fins" || key === "slow") {
      const on = key === "slow" && k.phase === "pay", bad = on && m.sup.fail && m.t - s.slow < m.sup.fail; fire = on ? (bad ? 0.35 + 0.2 * Math.sin(m.t * 23) : 1) : 0;
      s.v += ((on ? DCQ.fall.slow : clamp((b.y - T.gy - DCQ.fall.y1) * 0.4, 3, DCQ.fall.v)) - s.v) * Math.min(1, 2.5 * dt); b.y = Math.max(T.arm + 60, b.y - s.v * dt);
      if (s.fin) { b.fin = Math.min(1, b.fin + dt * 3); b.wag = Math.max(0, 1 - (m.t - s.fin) / 1.6); }
      if (bad && dcEvery(m, 7, dt)) dcPuff(b.x + 1.5, b.y - dcFootB(m), b.z, 5, 3, 14, 0, 0x5c6672, 1);   // (the one that will not light: grey smoke)
      if (on && !bad && m.sup.okLine && !s.okSaid) { s.okSaid = true; m.say.push(m.sup.okLine); m.shake = 0.5; deepPop(); }
      if (!on && dcEvery(m, 5, dt)) { const i = Math.floor(m.t * 5) % 4 * 2.1; dcPuff(b.x + Math.cos(i) * 8, b.y - 40, b.z + Math.sin(i) * 6, 2.5, 0, 40, 0, 0xf2f4f7, 1.1); }   // (the air going by)
    } else if (key === "arms" && !s.caught) {
      b.up = true; b.fin = 1; b.wag = 0;
      fire = dcComing(m, b, dt);
    } else if (s.caught) {
      const R = DCQ.truck; dcHang(m, b, dt);
      if (s.truck && !s.roll) { const u = clamp((m.t - s.truck) / R.come, 0, 1); s.tx = -R.from * (1 - u) * (1 - u); }   // (the carrier drives in while the horns sound)
      if (s.roll) {   // let down on to the carrier, the arms open, and off it goes
        const z = m.t - s.roll, u = Math.max(0, z - R.letDown - 0.9), all = T.arm - T.gy + DCQ.arm.rest - dcFootB(m) - R.deck * R.size, e = smoothstep(0, R.letDown, z);
        T.drop = all * e; T.dip = 0; b.sway = 0; s.wide = z > R.letDown + 0.2; s.tx = Math.min(R.v * u, u * u * R.a); b.x = T.x + s.tx; b.z = T.z; b.y = T.arm - T.drop + DCQ.arm.rest;
      }
      Q.truck.visible = !!s.truck; Q.truck.position.set(T.x + s.tx, T.gy, T.z);
      Q.folk.forEach((g, i) => { const f = R.folk[i]; g.visible = !!s.truck; g.position.set(T.x + f[0], T.gy, T.z + f[1]); g.rotation.y = f[2]; rsqArms(g, 1, 1, m.t + i); });
    }
    b.g.visible = !b.hide; dcBoosterPose(m);
    if (fire > 0 && !b.hide) { dcAlongB(m, dcFootB(m), dcV); if (b.up) dcN.set(0, -1, 0); else dcN.set(-m.hx * Math.cos(b.a), -Math.sin(b.a), -m.hz * Math.cos(b.a)); dcFire(m, dcV, dcN, fire, b.big); m.fire = fire; }
  }
  }
  if (m.lamps && tcatch.sweep < 0.5) tcatch.sweep = TC.sweepTime;   // (the tower's own lights stay lit)
  const arms = key === "arms" || key === "arms2", h = dcHB(m);
  const want = s.wide ? DCQ.arm.open : s.lock ? DCQ.arm.shut : DCQ.arm.idle; T.open += clamp(want - T.open, -DCQ.arm.rate * dt, DCQ.arm.rate * dt);
  // the beam and its light
  const lit = arms && k.phase === "do" && !h.hide && !s.lock; Q.beam.visible = Q.spot.visible = lit;
  if (lit) {
    const c = s.lined ? TUNE.palette.green : TUNE.palette.warning, H = Math.max(0.5, h.y - dcHF(m) - T.arm); Q.beam.material.color.setHex(c); Q.spot.material.color.setHex(c);
    Q.beam.position.set(h.x, T.arm + H / 2, h.z); Q.beam.scale.set(DCQ.beam, H, DCQ.beam); Q.spot.position.set(h.x, T.arm + 0.4, h.z); Q.spot.scale.setScalar(DCQ.beam * (1.35 + 0.12 * Math.sin(m.t * 6)));
  }
  dcArmsHue(arms && ((s.lined && k.phase === "do") || (!!s.lock && !s.roll)));
  // the horns: lights running up the tower
  const N = DCQ.beacon, run = (tcatch.sweep > 0 && !!s.caught) || !!m.lamps; Q.beacons.forEach((g, i) => { g.visible = run; if (run) { const u = ((m.t * N.rate + i * N.span / N.n) % N.span); g.position.set(T.x + (i % 2 ? -1 : 1) * N.side, T.gy + N.from + u, T.a.padZ + TUNE.rocketTune.catch.dz - 18 + N.front); g.scale.setScalar(N.size * (0.8 + 0.3 * Math.sin(m.t * 20 + i))); } });
  dcLamp(m, h);
  dcPuffs(dt); dcWhere(m);
  if (s.roll && !m.two) while (m.showN < m.end.show.length && m.t - s.roll >= m.end.show[m.showN][0]) dcShow(m.end.show[m.showN++][1]);
}

// flight.js updateSky: the mist of the fog surprise, over the sky's two colours; gives the fog's [near, far] or null
const dcMistC = new THREE.Color();
function dcSky(top, hor) { const f = dc.m ? dc.m.mist : 0; if (!(f > 0)) return null; dcMistC.setHex(DCQ.two.mist.color); top.lerp(dcMistC, f * 0.75); hor.lerp(dcMistC, f); return DCQ.two.mist.fog; }

// ---- the life ---------------------------------------------------------------------------------------------------------------
function dcLightsOff(a) { tcatch.sweep = 0; for (const lt of a.catchLights || []) lt.material.color.setHex(0x2a2f38); }
function dcBegin() {
  const a = dcTower(), C = TUNE.rocketTune.catch, gy = AIRPORTS[a.idx].elev + 0.5; dcBuild(); dc.n++;
  dc.m = { key: "catch", call: true, t: 0, k: mkNew(DC_ROWS), noStrip: true, kitWait: false, gone: false, fin: false, pic: 0, step: "", skipped: false, say: [], s: { start: dcPick("start", DCQ.starts), tx: 0 }, sup: dcSurprise(), two: false, v: null, lamps: false, mist: 0, end: dcPick("ending", DC_ENDINGS), see: "", shake: 0, begun: -1,
    hx: -Math.sin(state.heading), hz: -Math.cos(state.heading), ship: { x: state.x, y: state.y, z: state.z, v: 0, tip: 0 }, b: { x: 0, y: 0, z: 0, a: 0, g: null, fins: [] },
    tw: { a, x: a.padX, z: a.padZ + C.dz, gy, arm: gy + C.armY, open: DCQ.arm.idle, sw: 0, drop: 0 } };
  dc.m.k.half = DC_HALF; dc.m.choice = dc.m.end.choice; tcatch.sweep = TC.sweepTime;
  dcLog("call"); flags.dcCalls = (flags.dcCalls || 0) + 1;
  [0, 0.16, 0.42, 0.58].forEach((w, i) => synthBlip("square", i % 2 ? 1180 : 940, i % 2 ? 1180 : 940, 0.1, 0.07, w));
  return true;
}
function dcForce() { if (!dcOnPad()) return false; if (dc.m) dcEnd("left"); return dcBegin(); }
function dcJoin(m) {
  m.call = false; m.noStrip = false; m.ship.x = state.x; m.ship.y = state.y; m.ship.z = state.z; m.see = "ship";
  dc.armA = m.tw.a; dc.armY = m.tw.a.catchArms[0].position.y; dcArmsPaint(m.tw.a); dcLightsOff(m.tw.a);
  releaseThrottle(); dcLog("join"); flags.dcJoins = (flags.dcJoins || 0) + 1;
}
// over, whatever the reason. `pose`: he goes on flying the ship from where it is (not where something else is placing him)
function dcEnd(why, pose) {
  const m = dc.m; if (!m) return; dcLog("end:" + why); flags.dcEnds = (flags.dcEnds || 0) + 1; if (why === "done") flags.dcDone = (flags.dcDone || 0) + 1;
  const held = !m.call; dcLampBack(); dc.m = null; dc.shot = null;
  m.gone = true; dc.wait = DCQ.first;
  if (dc.drawn) { mkHide(); dc.drawn = false; } dcHideKit(); dcArmsBack(); dcLightsOff(m.tw.a); if (m.b.g) scene.remove(m.b.g); if (m.two) dc2Off(m);
  if (dc.hud) { dc.hud = false; el.hud.classList.toggle("chase", state.viewChase); }
  if (!held || !pose) return;
  eventsArm();   // (what waits for this flight up there: rocket.js left it to us)
  const S = m.ship, safe = why === "done" || why === "bang" || m.two; if (safe) { S.y = Math.max(S.y, m.tw.gy + DCQ.after.y); state.pitch = 90; }   // (straight up and as fast as he climbs by himself: the camera looks up at the sky, 137 draws; not over the whole city, 1460)
  state.x = S.x; state.y = S.y; state.z = S.z; const a = state.pitch * DEG, v = safe ? DCQ.after.v : S.v;
  rk.vx = m.hx * Math.cos(a) * v; rk.vy = Math.sin(a) * v; rk.vz = m.hz * Math.cos(a) * v; state.speed = v; state.phase = "AIRBORNE"; dcSpace(m);
  camera.position.set(S.x - m.hx * 34, S.y + 8 - 35 * Math.sin(a), S.z - m.hz * 34);   // (the chase camera's own place: it eases from there, not across the sky)
}
// state.js LEAVE row `rescue`, eject.js, the go button: `at` says who asks
function dcReset(at) { dcEnd("left", at === "go" || at === "eject"); dc.wait = DCQ.first; }

// his ship without its booster, on the ground at home. On the pad with no new rocket on its way (the ejector seat puts him back so): the whole
// one is there at once. Come down anywhere but the drone ship's deck and the new one not out yet: it is out as his finger is on the fire button, under it
function dcFresh() {
  if (!state.vp || !state.vp.starship || vehKind() !== "rocket" || state.phase !== "TAXI" || rk.onBody || state.exploding || recoveryActive()) return;
  const a = dcTower(), held = state.throttleHeld, z = rocketLandingZone(); if (!a) return;
  if (rk.refitT > 0 ? !held || z === "deck" : rk.stage === 0 || !/^(pad|catch)$/.test(z || "")) return;
  spawnForTakeoff(state.originIdx, state.dirIdx); chime(); flags.refits = (flags.refits || 0) + 1;
  if (held) { state.throttleHeld = true; el.throttleBtn.classList.add("pressed"); }
}
// setpieces.js updateSetpieces: before the rocket moves
function dcTick(dt) {
  if (menuOpen()) return;
  const m = dc.m;
  if (dc.put && !state.exploding) { if (vehKind() === "rocket" && state.phase === "AIRBORNE") [rk.vx, rk.vy, rk.vz] = dc.put; dc.put = null; }
  if (!m) {
    if (dc.off || eject.active || dadActive()) return;
    dcFresh();
    if (!dcOnPad()) return;
    dc.wait -= dt; if (dc.wait <= 0 || state.throttleHeld) dcBegin();   // (his finger is on the fire button already: now, well before it lifts off)
    return;
  }
  if (state.exploding) { dcEnd("bang", true); safePos.x = state.x; safePos.y = state.y; safePos.z = state.z; dc.put = [rk.vx, rk.vy, rk.vz]; return; }   // (none is possible; if one ever is, he comes back high up and flying)
  m.t += dt; const k = m.k;
  if (m.call) {
    if (state.phase === "AIRBORNE") dcJoin(m);
    else if (!dcOnPad()) { dcEnd("ignored"); return; }
    else { if (tcatch.sweep < 0.5 && m.t < DCQ.lights) tcatch.sweep = TC.sweepTime; mkFrame(m, k, dt); return; }
  }
  m.kitWait = dcShotTick(m, dt);
  if (!m.kitWait || k.phase === "pay") {
    const i = k.i, ph = k.phase; mkFrame(m, k, dt); if (ph === "do" && k.phase === "pay") { rsqDing(); dcLog("step"); }
    if (k.fin) { k.i = k.rows.length - 1; dcEnd("done"); spawnForTakeoff(state.originIdx, state.dirIdx); camera.updateMatrixWorld(); return; }   // (the whole rocket on its pad again, ready to fly)
    if (k.i !== i) { m.payShot = null; m.kitWait = true; }   // (the next step's picture and `begin` come first)
  }
  dcWorld(m, dt);
}
// rocket.js updateRocket, in its flight's place: nothing of the flight model runs
function dcFly() {
  const m = dc.m; dcArmsSet(m); rk.vx = rk.vy = rk.vz = 0; rk.igniteT = 0; rk.reentry = 0; state.speed = 0; state.airVy = null; forward.set(0, 1, 0);
  setEngine(0); setReentryRoar(0); setRocketEngine(m.see === "ship" && !m.two ? 1 : m.fire || 0, state.spaceF); rumble = 0;
}
// flight.js framePicture's end: the camera is set; the kit's strip, rings and hand over it
function dcLate() {
  const m = dc.m, on = !!m && !state.exploding && !menuOpen();
  if (on) { if (m.noStrip && mk.stripOn) mkHide(); mkDraw(m, m.k, state.gameT); dc.drawn = true; } else if (dc.drawn) { mkHide(); dc.drawn = false; }
  const hud = dcShotOn(); if (hud && birdMesh) birdMesh.visible = false;
  if (hud || dc.hud) { el.hud.classList.toggle("chase", state.viewChase || hud); dc.hud = hud; }
}
