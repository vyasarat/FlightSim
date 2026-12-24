"use strict";
// ---------------------------------------------------------------------------
// WORKING RULES -- THE SPEEDBOAT'S SHIP RESCUE (v279; the parent, 2026-12-22: "Speedboat: tow a drifting ship off the
// rocks before it hits"). A DEF of the rescue kit (rescuekit.js: the call, the hoops, the spot, the camera, the finger,
// every way out). This file owns the rocks, the little cargo ship and its crew, the tow line, the rescue quay and its
// people, and the ten steps: hoops out, alongside, throw the line, tie it, point away, pull, tow, bridge, in, let go.
//
// "BEFORE IT HITS" IS DRAMA, NEVER FAILURE: the ship's drift eases to nothing `gap` m short of the rocks (breDrift), so it
// cannot reach them however long he takes. Nothing bangs the ship, and nothing of this file is a solid: the rocks, the
// ship and the quay turn his hull aside (breSoft), as a beach does. While the rescue drives him or he has the ship in
// tow, a touch of anything else is a bump, never a bang (breSafe, asked by boat.js boatHitTest and boatRampTest).
// THE SHIP IN TOW follows his own wake (breTow): the points his hull has passed, so it is always on water and never cuts a
// corner. The drawbridge opens for it at his tap, or by itself as he comes near; it never stops him.
// THE CREW wave from the deck and are nowhere else (rsqMesh: noSolid, noShatter).
// HIS DRAG IS STILL HIS: the kit's rings take a tap; a drag that starts on one is handed back (def.dragDrives).
// Zero text. No Math.random: the meshes are built in vkQuiet.
// ---------------------------------------------------------------------------
// (v286) THE PARTS (BR_PARTS, dealt by deck.js; the place by site()): `who` is what the ship carries (its own body, bre.bodies), `wrong` is on the
// ship until the pull has it off the rocks, `surprise` comes along on the way home, `end` waits on the quay. Every place (BRQ.sites) has its own
// rocks, all of them standing in the speedboat's world; bre.site is the one the mission is at (bre.a, bre.r: its two lines). Same steps, same shot.
// ---------------------------------------------------------------------------
const BRQ = RSQ.boat;
const BR_PARTS = { who: ["sailors", "cake", "duck"], wrong: ["smoke", "octopus", "weed"], surprise: ["dolphins", "gull", "seal"], end: ["family", "band", "dogs"] };
const BR_WHERE = ["rocks", "light", "palm"];
const bre = { sites: [], site: null, bodies: [], arms: [], built: false, on: false, ship: null, crew: [], folk: [], rocks: null, quay: null, rope: null, buoy: null, auto: null, a: null, r: null, dummy: null, trail: [], bridge: false, bump: 0 };
const breV = new THREE.Vector3(), breW = new THREE.Vector3(), breU = new THREE.Vector3(), breR0 = new THREE.Vector3(), breR1 = new THREE.Vector3(), breR2 = new THREE.Vector3(), breY = new THREE.Vector3(0, 1, 0);
const breH = (dx, dz) => Math.atan2(-dx, -dz);   // the heading that looks along (dx, dz)

// ---- what it is made of ---------------------------------------------------------------------------------------------
function breShipGeo(who) {   // bow at -z, the waterline at y 0
  const K = TUNE.palette, L = BRQ.ship.len, W = BRQ.ship.beam, B = new THREE.BoxGeometry(1, 1, 1), C = new THREE.CylinderGeometry(1, 1, 1, 14);
  const deck = (k, h) => {
    const s = new THREE.Shape(), w = W / 2 * k, l = L / 2 * k;
    s.moveTo(-w, -l); s.lineTo(w, -l); s.lineTo(w, l * 0.35); s.quadraticCurveTo(w * 0.9, l * 0.8, 0, l); s.quadraticCurveTo(-w * 0.9, l * 0.8, -w, l * 0.35); s.closePath();
    return new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 8 });
  };
  const up = [-Math.PI / 2, 0, 0];
  return [
    { g: deck(0.96, 2), c: K.red, p: [0, -1.4, 0], r: up }, { g: deck(1, 2.6), c: K.blue, p: [0, 0.6, 0], r: up }, { g: deck(1.02, 0.5), c: K.white, p: [0, 3.2, 0], r: up }, { g: deck(0.93, 0.2), c: K.rust, p: [0, 3.65, 0], r: up },
    { g: B, c: K.white, p: [0, 6.2, L * 0.3], s: [W * 0.72, 5, 7] }, { g: B, c: K.white, p: [0, 9.8, L * 0.28], s: [W * 0.6, 2.6, 5] }, { g: B, c: K.night, p: [0, 10, L * 0.28 - 2.55], s: [W * 0.52, 1.2, 0.1] },
    { g: B, c: K.night, p: [0, 7, L * 0.3 - 3.55], s: [W * 0.6, 1.1, 0.1] }, { g: C, c: K.fire, p: [0, 11.6, L * 0.4], s: [1.3, 4.4, 1.3] }, { g: C, c: K.ink, p: [0, 13.7, L * 0.4], s: [1.35, 0.7, 1.35] },
    ...(who === "cake" ? rpAt(rpCake(2.75), 0, 3.85, 1.2, 1) : who === "duck" ? rpAt(rpDuck(K.warning, K.fire), 0, 3.9, 1.6, 4.3) :
      [{ g: B, c: K.warning, p: [-1.8, 5, 1], s: [3.2, 2.6, 6] }, { g: B, c: K.green, p: [1.8, 5, 1], s: [3.2, 2.6, 6] }, { g: B, c: K.cyan, p: [0, 7.4, 1], s: [3.2, 2.2, 6] }]),
    { g: C, c: K.white, p: [0, 9, -L * 0.2], s: [0.22, 11, 0.22] }, { g: B, c: K.fire, p: [0, 12.6, -L * 0.2], s: [4.4, 0.2, 0.2] },
    { g: C, c: K.warning, p: [0, 4.3, -L * 0.4], s: [0.45, 1.3, 0.45] }, { g: B, c: K.warning, p: [0, 4.7, -L * 0.4], s: [1.9, 0.35, 0.35] },
  ];
}
function breRockGeo(where) {
  const K = TUNE.palette, G = new THREE.DodecahedronGeometry(1, 0), T = new THREE.TorusGeometry(1, 0.1, 5, 22), out = [];
  for (const [x, z, r, h] of BRQ.rocks.list) out.push({ g: G, c: r > 9 ? K.slate : K.grey, p: [x, h * 0.25, z], r: [x, z, r], s: [r, h, r] }, { g: T, c: K.white, p: [x, 0.25, z], r: [Math.PI / 2, 0, 0], s: [r * 1.12, r * 1.12, 2] });
  if (where === "light") out.push(...rpAt(rpLight(), 0, -1, 0, 1));
  if (where === "palm") out.push(rp("S", K.sand, [0, -1.5, 0], [21, 7.5, 19]), ...rpAt(rpPalm(17), -3, 4, 0, 1), ...rpAt(rpPalm(12), 5, 4, 6, 0.9));
  return out;
}
function breQuayGeo() {   // along x, its water side at +z; an orange and white kerb, bollards, a lifebelt on its stand
  const K = TUNE.palette, Q = BRQ.quay, B = new THREE.BoxGeometry(1, 1, 1), C = new THREE.CylinderGeometry(1, 1, 1, 12), T = new THREE.TorusGeometry(1, 0.3, 8, 18), out = [{ g: B, c: K.concrete, p: [0, Q.y / 2 - 2, 0], s: [Q.len, Q.y + 4, Q.w] }], n = 10;
  for (let i = 0; i < n; i++) out.push({ g: B, c: i % 2 ? K.white : K.fire, p: [(i + 0.5) / n * Q.len - Q.len / 2, Q.y + 0.1, Q.w / 2 - 0.5], s: [Q.len / n, 0.5, 1] });
  for (const x of [-0.32, 0, 0.32]) out.push({ g: C, c: K.ink, p: [x * Q.len, Q.y + 0.7, Q.w / 2 - 1.8], s: [0.5, 1.4, 0.5] });
  out.push({ g: B, c: K.white, p: [-Q.len * 0.42, Q.y + 1.6, -1], s: [0.3, 3.2, 0.3] }, { g: T, c: K.red, p: [-Q.len * 0.42, Q.y + 3, -0.6], s: [1.1, 1.1, 1] });
  return out;
}
function breBuild() {
  if (bre.built) return;
  bre.built = true;
  for (const S of [BRQ.site, ...BRQ.sites]) {   // a: from the rocks to the open water, the way he pulls
    const d = Math.hypot(S.away[0], S.away[1]), a = new THREE.Vector3(S.away[0] / d, 0, S.away[1] / d); bre.sites.push({ x: S.x, z: S.z, where: S.where, a, r: new THREE.Vector3(-a.z, 0, a.x), rocks: null });
  }
  breSet(bre.sites[0]);
  vkQuiet(0, () => {
    const K = TUNE.palette, put = (o) => { o.visible = false; scene.add(o); return o; };
    for (const s of bre.sites) { s.rocks = put(rsqMesh(breRockGeo(s.where))); s.rocks.position.set(s.x, TUNE.waterLevel, s.z); }
    bre.rocks = bre.sites[0].rocks;
    bre.quay = put(rsqMesh(breQuayGeo())); bre.quay.position.set(BRQ.quay.x, TUNE.waterLevel, BRQ.quay.z);
    bre.ship = put(new THREE.Group()); bre.ship.rotation.order = "YXZ"; bre.bodies = BR_PARTS.who.map(w => rsqMesh(breShipGeo(w))); bre.ship.add(...bre.bodies);
    bre.crew = [[K.warning, K.slate, 0x8d5a3a, K.red], [K.fire, K.blue, 0xe8b48c, K.white]].map(q => rsqPerson(...q));
    bre.crew[0].position.set(1.6, 3.85, -BRQ.ship.len * 0.33); bre.crew[1].position.set(-1.5, 3.85, -BRQ.ship.len * 0.12);
    bre.ship.add(...bre.crew);
    bre.folk = [[K.red, K.ink, 0xe0a878, K.warning], [K.green, K.slate, 0x8d5a3a, K.white], [K.blue, K.ink, 0xe8b48c, K.fire]].map(q => put(rsqPerson(...q)));
    bre.band = [[K.red, K.ink, 0xe0a878, K.ink, rpDress.tuba()], [K.red, K.ink, 0x8d5a3a, K.ink, rpDress.drum()], [K.red, K.ink, 0xe8b48c, K.ink, rpDress.tuba()]].map(q => put(rsqPerson(...q)));
    // the line: short round links end to end, one draw
    const C = new THREE.CylinderGeometry(BRQ.rope.r, BRQ.rope.r, 1, 6);
    bre.rope = put(new THREE.InstancedMesh(C, new THREE.MeshLambertMaterial({ color: K.warning, emissive: RSQ.lift }), BRQ.rope.n)); bre.rope.frustumCulled = false; bre.rope.userData.noSolid = bre.rope.userData.noShatter = true;
    bre.dummy = new THREE.Object3D();
    // the marker he points at: open water, a big yellow and white float
    const S1 = new THREE.SphereGeometry(1, 14, 10), C1 = new THREE.CylinderGeometry(1, 1, 1, 12);
    bre.buoy = put(rsqMesh([{ g: S1, c: K.warning, p: [0, 0.9, 0], s: [2.6, 2.2, 2.6] }, { g: C1, c: K.white, p: [0, 1, 0], s: [2.66, 0.7, 2.66] }, { g: C1, c: K.ink, p: [0, 4.4, 0], s: [0.16, 3.4, 0.16] }, { g: S1, c: K.green, p: [0, 6.4, 0], s: [0.9, 0.9, 0.9] }]));
  });
}
function breSet(s) { bre.site = s; bre.a = s.a; bre.r = s.r; }
function breWorld(on) {
  bre.on = on && bre.built; if (!bre.built) return;
  const near = (o) => bre.on && Math.hypot(o.position.x - state.x, o.position.z - state.z) < BRQ.draw;
  for (const s of bre.sites) s.rocks.visible = near(s.rocks); bre.quay.visible = near(bre.quay);
  if (!bre.on) bre.auto = null;
}
function breHide() {
  if (!bre.built) return;
  rpHide();
  for (const g of [bre.ship, bre.rope, bre.buoy, ...bre.folk, ...bre.band]) g.visible = false;
  bre.auto = null; bre.trail.length = 0;
  if (bre.bridge) breDown();
}

// ---- where things are --------------------------------------------------------------------------------------------------
const breKey = (m) => m.k.rows[m.k.i].key;
function breDrift(t) { return BRQ.drift.m * Math.exp(-t / BRQ.drift.t); }   // m still to drift before it lies still, `gap` m off the rocks
function breShipPut(S, x, z, h) { S.x = x; S.z = z; S.h = h; S.bx = x - Math.sin(h) * BRQ.ship.len / 2; S.bz = z - Math.cos(h) * BRQ.ship.len / 2; }
// before the tow: where the drift and his pull have it
function breShipAt(m) {
  const S = m.s, q = bre.site, off = BRQ.rocks.r + BRQ.drift.gap + BRQ.ship.len / 2 + breDrift(S.t) + S.pull * BRQ.pullM;
  breShipPut(S, q.x + bre.a.x * off, q.z + bre.a.z * off, breH(bre.a.x, bre.a.z) + BRQ.ship.turn * DEG * (1 - smoothstep(0, 1, S.pull)));
}
function breStation(m) {
  const key = breKey(m), S = m.s, W = TUNE.waterLevel;
  if (key === "loose") return { x: BRQ.berth[0] + BRQ.ship.len / 2 + BRQ.lead, y: W, z: BRQ.berth[1], h: breH(1, 0) };
  if (m.k.i >= 6) return { x: BRQ.lift[0], y: W, z: BRQ.lift[1], h: breH(0, 1) };
  return { x: S.bx + bre.a.x * BRQ.lead, y: W, z: S.bz + bre.a.z * BRQ.lead, h: breH(bre.a.x, bre.a.z) + BRQ.side * DEG * (1 - S.turn) };
}
function breStern(out) { return out.set(state.x + Math.sin(state.heading) * BRQ.stern, state.y + 1.2, state.z + Math.cos(state.heading) * BRQ.stern); }
function breCleat(m, out) { const S = m.s; return out.set(S.x - Math.sin(S.h) * BRQ.ship.len * 0.4, TUNE.waterLevel + 4.8, S.z - Math.cos(S.h) * BRQ.ship.len * 0.4); }
function breSailor(m) { return bre.crew[0].getWorldPosition(breW).setY(TUNE.waterLevel + 5.4); }
function breMarkAt(m, out) { const p = breStation(m); return out.set(p.x + bre.a.x * BRQ.mark, TUNE.waterLevel + 1.5, p.z + bre.a.z * BRQ.mark); }
function breBoatAt(out) { return out.set(state.x, state.y + 1, state.z); }

// ---- the way over the water: straight where it is open, else by the harbour's mouth ---------------------------------------
// (v281) A tap on a hoop asked every solid in the world at every 12 m of every leg: up to 1.6 s of a slow CPU. Now one walk
// of them a search (breNear: those that could touch a leg between these points), and the exact question (solidCol) only
// where a sample is inside one of their boxes: the same answers.
function breNear(pts) {
  const W = BRQ.way, lo = TUNE.waterLevel + W.y[0], hi = TUNE.waterLevel + W.y[1], out = []; let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const p of pts) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); }
  forEachSolid(b => {
    const r = b.pad ? Math.max(0.3, BRQ.wide + b.pad) : BRQ.wide, ex = b.hw + r, ez = b.hd + r;   // (solidCol's own box)
    if (b.x + ex > x0 && b.x - ex < x1 && b.z + ez > z0 && b.z - ez < z1 && b.y1 >= lo && b.y0 <= hi && solidBlocks(b, SOLID.BOAT)) out.push({ x0: b.x - ex, x1: b.x + ex, z0: b.z - ez, z1: b.z + ez });
  });
  return out;
}
function breOpen(a, b, near) {
  const W = BRQ.way, N = near || breNear([a, b]), L = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.ceil(L / W.step));
  for (let i = 1; i < n; i++) {
    const x = a.x + (b.x - a.x) * i / n, z = a.z + (b.z - a.z) * i / n;
    if (bre.sites.some(s => Math.hypot(x - s.x, z - s.z) < BRQ.rocks.r + BRQ.wide) || !boatWaterAt(x, z)) return false;
    if (N.some(q => x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1) && solidCol(x, z, TUNE.waterLevel + W.y[0], TUNE.waterLevel + W.y[1], BRQ.wide, SOLID.BOAT)) return false;
  }
  return true;
}
// the shortest way through BRQ.nodes; [b] if there is none. Every leg is taken as open until the shortest way uses it: only
// then is it tried (breOpen), and if it is shut, the next shortest -- the straight way is tried first, and is mostly the answer
function breRoute(a, b) {
  const N = [{ x: a.x, z: a.z }, ...BRQ.nodes.map(q => ({ x: q[0], z: q[1] })), { x: b.x, z: b.z }], n = N.length, last = n - 1, leg = N.map(() => []), near = breNear(N);   // leg[i][j]: undefined not tried, true, false
  for (;;) {
    const D = N.map(() => Infinity), P = N.map(() => -1), S = N.map(() => false); D[0] = 0;
    for (;;) {
      let i = -1; for (let j = 0; j < n; j++) if (!S[j] && D[j] < Infinity && (i < 0 || D[j] < D[i])) i = j;
      if (i < 0 || i === last) break; S[i] = true;
      for (let j = 1; j < n; j++) if (!S[j] && leg[i][j] !== false) { const d = D[i] + Math.hypot(N[j].x - N[i].x, N[j].z - N[i].z); if (d < D[j]) { D[j] = d; P[j] = i; } }
    }
    if (P[last] < 0) return [N[last]];
    let shut = false; const out = [];
    for (let i = last; i > 0; i = P[i]) { const p = P[i]; if (leg[p][i] === undefined) leg[p][i] = breOpen(N[p], N[i], near); if (!leg[p][i]) { shut = true; break; } out.unshift(N[i]); }
    if (!shut) return out;
  }
}
// hoops along a way, one every `leg` m or so, the last at its end
function breHoops(path, leg) {
  const from = { x: state.x, z: state.z }; let L = 0, p = from; for (const q of path) { L += Math.hypot(q.x - p.x, q.z - p.z); p = q; }
  const n = clamp(Math.round(L / leg), 1, RSQ.hoop.max), out = [];
  for (let i = 1; i <= n; i++) {
    let d = L * i / n, a = from, at = path[path.length - 1];
    for (const q of path) { const l = Math.hypot(q.x - a.x, q.z - a.z); if (d <= l) { at = { x: a.x + (q.x - a.x) * d / (l || 1), z: a.z + (q.z - a.z) * d / (l || 1) }; break; } d -= l; a = q; }
    out.push({ x: at.x, y: TUNE.waterLevel + BRQ.hoopY, z: at.z });
  }
  return out;
}

// ---- the speedboat, sent places (the kit's def doors) ------------------------------------------------------------------------
function breTowing() { return !!rsq.m && rsq.m.key === "ship" && rsq.m.s.tow; }
function breHand() { return !!state.touching && !rsq.own && !menuOpen(); }          // his own finger drives
function breGo(p, coast) { bre.auto = { p, path: breRoute(state, p), i: 0, coast: coast || 0, best: Infinity, t: 0, n: 0 }; }
// boat.js updateBoat asks every frame: the stick the rescue holds for him, or null (his own)
function breDrive(dt) {
  const A = bre.auto; if (!A) return null;
  const drop = () => { bre.auto = null; return null; };
  if (breHand() || state.exploding || !rsq.m) return drop();
  let q = A.path[A.i], d = Math.hypot(q.x - state.x, q.z - state.z);
  if (d < BRQ.turnIn && A.i < A.path.length - 1) { q = A.path[++A.i]; d = Math.hypot(q.x - state.x, q.z - state.z); A.best = Infinity; }
  if (A.i === A.path.length - 1 && d < BRQ.there) return drop();
  if (A.coast) { A.coast -= state.speed * dt; if (A.coast <= 0) return drop(); }
  // no nearer for a while (a ferry in the way): another way; three of those and he has it back, the ring still there
  if (d < A.best - 1) { A.best = d; A.t = 0; }
  else if ((A.t += dt) > BRQ.stall) { if (++A.n > 3 || !A.p) return drop(); A.path = breRoute(state, A.p); A.i = 0; A.best = Infinity; A.t = 0; q = A.path[0]; d = Math.hypot(q.x - state.x, q.z - state.z); }
  let want = breH(q.x - state.x, q.z - state.z), slow = 1;
  const hit = (h) => BRQ.look.some(l => l < d && !!solidCol(state.x - Math.sin(h) * l, state.z - Math.cos(h) * l, TUNE.waterLevel + BRQ.way.y[0], TUNE.waterLevel + BRQ.way.y[1], BT.hullR + 2, SOLID.BOAT));
  if (hit(want)) { slow = 0.4; for (const o of [0.5, -0.5, 1, -1, 1.5, -1.5]) if (!hit(want + o)) { want += o; break; } }
  const err = wrapPi(want - state.heading);
  return { go: true, bank: clamp(-err * BRQ.helm, -1, 1), max: (breTowing() ? BRQ.speed.tow : BRQ.speed.out) * slow * clamp(1.25 - Math.abs(err), 0.3, 1) };
}
// the top speed with the ship on the line, whoever steers
function breTop() { return breTowing() ? BRQ.speed.tow : Infinity; }
function breSafe() { const m = rsq.m; return !!m && m.key === "ship" && (!!bre.auto || m.on || !!m.gl || m.s.tow); }
// the rocks, the ship and the quay turn his hull aside: no bang, no stop
function breSoft(dt) {
  if (!bre.on || state.exploding || boat.air > 0) return;
  const m = rsq.m || rsq.after; if (rsq.m && (rsq.m.on || rsq.m.gl)) return;
  bre.bump = Math.max(0, bre.bump - dt);
  const push = (ax, az, bx, bz, r) => {
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz, t = l2 ? clamp(((state.x - ax) * dx + (state.z - az) * dz) / l2, 0, 1) : 0, cx = ax + dx * t, cz = az + dz * t, R = r + BT.hullR;
    let ox = state.x - cx, oz = state.z - cz, d = Math.hypot(ox, oz); if (d >= R) return;
    if (d < 0.01) { ox = Math.cos(state.heading); oz = -Math.sin(state.heading); d = 1; }
    state.x = cx + ox / d * R; state.z = cz + oz / d * R; state.speed *= Math.max(0, 1 - 1.5 * dt);
    if (!bre.bump) splashAt(state.x, boatSeaY(), state.z, 0.8);
    bre.bump = 0.5;
  };
  for (const s of bre.sites) if (s.rocks.visible && Math.hypot(s.x - state.x, s.z - state.z) < BRQ.rocks.r * 2) for (const [x, z, r] of BRQ.rocks.list) push(s.x + x, s.z + z, s.x + x, s.z + z, r);
  if (bre.quay.visible) { const Q = BRQ.quay, h = Q.len / 2 - Q.w / 2; push(Q.x - h, Q.z, Q.x + h, Q.z, Q.w / 2 + 1); }
  if (bre.ship.visible && m) { const S = m.s, l = (BRQ.ship.len - BRQ.ship.beam) / 2, sx = Math.sin(S.h) * l, sz = Math.cos(S.h) * l; push(S.x - sx, S.z - sz, S.x + sx, S.z + sz, BRQ.ship.beam / 2); }
}

// ---- the tow: the ship on his wake ---------------------------------------------------------------------------------------------
function breTowOn(m) {
  const S = m.s, T = bre.trail, st = breStern(breV), sx = Math.sin(S.h) * BRQ.ship.len, sz = Math.cos(S.h) * BRQ.ship.len;
  T.length = 0; T.push({ x: S.x + sx * 2, z: S.z + sz * 2 }, { x: S.x + sx / 2, z: S.z + sz / 2 }, { x: S.bx, z: S.bz }, { x: st.x, z: st.z });
  S.gap = Math.hypot(st.x - S.bx, st.z - S.bz); S.v = 0; S.tow = true;
}
function breTrailAt(d, out) {   // the point `d` m back along it from his stern
  const T = bre.trail, st = breStern(breV); let ax = st.x, az = st.z;
  for (let i = T.length - 1; i >= 0; i--) { const l = Math.hypot(T[i].x - ax, T[i].z - az); if (d <= l && l > 0) { out.x = ax + (T[i].x - ax) * d / l; out.z = az + (T[i].z - az) * d / l; return out; } d -= l; ax = T[i].x; az = T[i].z; }
  out.x = ax; out.z = az; return out;
}
// put far away with the ship on the line (never by driving: the line is let go, it ends quietly and calls again)
function breLost(m) { const l = bre.trail[bre.trail.length - 1]; if (!m.s.tow || !l || state.exploding) return false; const st = breStern(breV); return Math.hypot(st.x - l.x, st.z - l.z) > BRQ.lost; }
const breP1 = { x: 0, z: 0 }, breP2 = { x: 0, z: 0 };
function breTow(m, dt) {
  const S = m.s, T = bre.trail, st = breStern(breV), l = T[T.length - 1]; let step = Math.hypot(st.x - l.x, st.z - l.z);
  if (step > BRQ.lost) return;   // (put far away: breLost, and the kit ends it)
  if (step > 2) { T.push({ x: st.x, z: st.z }); S.gap += step; step = 0; if (T.length > 200) T.splice(0, T.length - 200); }
  const over = S.gap + step - BRQ.rope.len;
  S.v = over > 0 ? Math.min(BRQ.speed.reel, over * 4) : S.v * Math.exp(-BRQ.slide * dt);   // taut: drawn along; slack: it slides on a little
  if (S.gap > BRQ.rope.least) S.gap -= S.v * dt;
  breTrailAt(S.gap + step, breP1); breTrailAt(S.gap + step + BRQ.ship.len, breP2);
  S.h += wrapPi(breH(breP1.x - breP2.x, breP1.z - breP2.z) - S.h) * (1 - Math.exp(-3 * dt));
  S.bx = breP1.x; S.bz = breP1.z; S.x = S.bx + Math.sin(S.h) * BRQ.ship.len / 2; S.z = S.bz + Math.cos(S.h) * BRQ.ship.len / 2;
}

// ---- the drawbridge ----------------------------------------------------------------------------------------------------------------
function breLift(m) {
  if (m.s.lift) return;
  m.s.lift = true; const b = harbor.bridge; if (!b) return;
  bre.bridge = true; hbBridgeBells(); hbHorn(m.s.x, 10, m.s.z, BRQ.horn, 0.9);
  if (b.want > 0) return;                                              // (up already)
  b.state = "warn"; b.t = BRQ.warn; b.hornT = BRQ.warn;               // the bells and the lamps first, as for the yacht (yacht.js yachtDrawbridge)
}
// the bridge let go: it comes down by itself, and a warning not yet over is called off (nothing else counts it down, and the cars would wait for ever)
function breDown() { bre.bridge = false; const b = harbor.bridge; if (!b) return; b.want = 0; if (b.state === "warn") { b.state = b.open > 0.02 ? "lifting" : "shut"; b.hornT = 0; } }
function breLifting(dt) { const b = harbor.bridge; if (!bre.bridge || !b || b.state !== "warn") return; b.t -= dt; if (b.t <= 0) { b.state = "lifting"; b.want = 1; hbBridgeHydraulics(); } }

// ---- the ten steps ---------------------------------------------------------------------------------------------------------------------
const BR_I = (d) => `<svg viewBox="0 0 40 40"><g fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="3">${d}</g></svg>`;
const BR_SHIP = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})" stroke="none"><path d="M-16 0 H16 L12 9 H-13 Z" fill="#3f6fe0"/><path d="M-12 -9 H-3 V0 H-12 Z" fill="#f2f4f7"/><path d="M-10 -15 H-6 V-9 H-10 Z" fill="#ff7a1a"/><path d="M0 -6 H10 V0 H0 Z" fill="#ffd23e"/></g>`;
const BR_BOAT = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})" stroke="none"><path d="M-11 0 H12 L6 7 H-9 Z" fill="#f2f4f7"/><path d="M-10 2 H10" stroke="#e0483e" stroke-width="2.5"/><path d="M-4 0 L0 -5 H4 L2 0 Z" fill="#5ff1ff"/></g>`;
const BR_SEA = `<path d="M3 35 Q8 31 13 35 T23 35 T33 35 T38 34" stroke="#5ff1ff"/>`;
const BR_ICON = {
  out: BR_I(BR_SHIP(27, 19, 0.65) + `<circle cx="10" cy="17" r="7" stroke="#ffd23e"/>` + BR_SEA),
  along: BR_I(BR_SHIP(15, 14, 0.75) + BR_BOAT(27, 27, 0.8)),
  throw: BR_I(BR_BOAT(12, 28, 0.75) + BR_SHIP(31, 15, 0.5) + `<path d="M13 22 Q16 6 26 11" stroke="#ffd23e"/>`),
  tie: BR_I(`<path d="M14 34 V14 M26 34 V14 M7 14 H33" stroke="#8a93a0" stroke-width="5"/><path d="M8 22 H32 M8 27 H32" stroke="#ffd23e" stroke-width="4"/>`),
  turn: BR_I(BR_BOAT(12, 26, 0.75) + `<path d="M12 16 A11 11 0 0 1 29 13 M23 9 L30 13 L25 19" stroke="#ffd23e"/><circle cx="32" cy="28" r="5" fill="#36c46a" stroke="#f2f4f7" stroke-width="2"/>`),
  pull: BR_I(BR_SHIP(11, 21, 0.5) + BR_BOAT(31, 24, 0.55) + `<path d="M19 22 H25" stroke="#ffd23e"/><path d="M14 9 H29 M24 4 L30 9 L24 14" stroke="#5ff1ff"/>`),
  tow: BR_I(BR_SHIP(10, 22, 0.5) + `<path d="M18 23 H24" stroke="#ffd23e"/><circle cx="31" cy="21" r="7" stroke="#ffd23e"/>` + BR_SEA),
  bridge: BR_I(`<path d="M7 34 V20 M33 34 V20" stroke="#8a93a0" stroke-width="5"/><path d="M7 20 L16 7 M33 20 L24 7" stroke="#e0483e" stroke-width="4"/><path d="M20 30 V17 M15 21 L20 16 L25 21" stroke="#ffd23e"/>`),
  in: BR_I(BR_SHIP(17, 20, 0.6) + `<path d="M29 33 V24 H38 V33 Z" fill="#9a9ea6" stroke="none"/><path d="M33 7 V18 M28 14 L33 19 L38 14" stroke="#ffd23e"/>` + BR_SEA),
  loose: BR_I(`<path d="M4 20 Q10 12 15 20 M25 20 Q30 28 36 20" stroke="#ffd23e" stroke-width="4"/><path d="M20 8 V12 M12 10 L14 13 M28 10 L26 13" stroke="#f2f4f7"/><path d="M14 33 L19 37 L28 28" stroke="#36c46a"/>`),
};
const breTap = (key, at, flag, extra) => rsqStationRow(Object.assign({ key, icon: BR_ICON[key], gesture: "tap", pay: BRQ.pay[key],
  targets: (m) => [rsqPx(at(m), BRQ.touchBig)], cue: (m, ts) => mkCueTap(m, ts), ghost(m) { return rsqTapGhost(m, this.targets(m)); },
  frame(m, g) { if (mkTap(m.k, g, this.targets(m)) < 0) return false; m.s[flag] = true; return true; }, assist(m) { m.s[flag] = true; }, done: (m) => m.s[flag] }, extra));
// from where his boat lies, `p` m the way he pulls, on the glass
function breAxis(m, p) {
  const s = breStation(m), a = rsqPx(breV.set(s.x, s.y + 1, s.z), 0), b = rsqPx(breU.set(s.x + bre.a.x * p, s.y + 1, s.z + bre.a.z * p), 0), dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy);
  return { ux: len ? dx / len : 1, uy: len ? dy / len : 0, len, off: a.off || b.off };
}
const BR_ROWS = [
  rsqWayRow({ key: "out", icon: BR_ICON.out, pay: BRQ.pay.out, pts(m) { const p = breStation(m); return breHoops(breRoute(state, { x: p.x + bre.a.x * BRQ.stop, z: p.z + bre.a.z * BRQ.stop }), BRQ.leg.out); } }),
  rsqStationRow({ key: "along", icon: BR_ICON.along, gesture: "tap", pay: BRQ.pay.along, targets: () => RSQ_NONE, cue: () => null, ghost: () => null, frame: () => true, assist() {}, done: (m) => m.on && rsq.camU >= 1 }),
  breTap("throw", breSailor, "thrown", { onDone(m) { m.s.fly = 0.001; whoosh(); } }),
  breTap("tie", (m) => breCleat(m, breV), "tied", { onDone(m) { m.s.fly = 1; thunk(); } }),
  rsqStationRow({ key: "turn", icon: BR_ICON.turn, gesture: "drag", pay: BRQ.pay.turn,
    targets(m) { const a = rsqPx(breBoatAt(breV), BRQ.touch), b = rsqPx(breMarkAt(m, breU), 0), u = m.s.turn * 0.8; return [{ x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, r: a.r, off: a.off || b.off }]; },
    cue(m, ts) { return { kind: "to", handle: ts[0], socket: rsqPx(breMarkAt(m, breU), 0), ring: true }; },
    ghost(m) { const a = this.targets(m)[0], b = rsqPx(breMarkAt(m, breU), 0); return { kind: "drag", x: a.x, y: a.y, tx: b.x, ty: b.y }; },
    frame(m, g) {
      if (!g.touch || g.down) return false;
      const a = rsqPx(breBoatAt(breV), 0), b = rsqPx(breMarkAt(m, breU), 0), dx = b.x - a.x, dy = b.y - a.y, L = Math.max(60, Math.hypot(dx, dy)), d = (g.dx * dx + g.dy * dy) / (L * L * 0.8);
      if (!(d > 0)) return false;
      m.s.turn = Math.min(1, m.s.turn + d); return true;
    },
    assist(m, dt) { m.s.turn = Math.min(1, m.s.turn + dt / BRQ.assist); }, done: (m) => m.s.turn > BRQ.snap, onDone(m) { m.s.snap = true; } }),
  rsqStationRow({ key: "pull", icon: BR_ICON.pull, gesture: "drag", pay: BRQ.pay.pull,
    targets: () => [rsqPx(breBoatAt(breV), BRQ.touch)],
    cue(m, ts) { const ax = breAxis(m, BRQ.mark); if (ax.off) return null;
      const o = MK.cue.handle + MK.cue.chev, t = ts[0]; return Object.assign(mkCueAlong({ x: t.x + ax.ux * o, y: t.y + ax.uy * o }, ax, Math.max(MK.cue.chev * 2, ax.len - o), m.s.pull < 1), { handle: t, ring: true }); },   // the ring stays on his boat, the arrows start clear of it
    ghost(m) { const t = this.targets(m)[0], ax = breAxis(m, BRQ.mark), L = Math.max(60, ax.len); return { kind: "pull", x: t.x, y: t.y, tx: t.x + ax.ux * L, ty: t.y + ax.uy * L, dur: 2 }; },
    frame(m, g, dt) { if (!mkAlongStick(g, breAxis(m, BRQ.mark))) return false; m.s.pull = Math.min(1, m.s.pull + dt / BRQ.pull); breFoam(m, dt); return true; },
    assist(m, dt) { m.s.pull = Math.min(1, m.s.pull + dt / BRQ.assist); breFoam(m, dt); }, done: (m) => m.s.pull >= 1, onDone(m) { m.s.waveT = 3; } }),
  rsqWayRow({ key: "tow", icon: BR_ICON.tow, pay: BRQ.pay.tow, enter(m) { rsqStationOff(m); m.s.turn = m.s.pull = m.s.fly = 1; breShipAt(m); breTowOn(m); }, pts() {   // round to the breakwater's gap first, so the bridge is straight ahead as he comes to it
      const v = { x: BRQ.via[0], z: BRQ.via[1] }, l = { x: BRQ.lift[0], z: BRQ.lift[1] };
      return breHoops(state.z < v.z ? breRoute(state, v).concat(breRoute(v, l)) : breRoute(state, l), BRQ.leg.tow);
    } }),
  { key: "bridge", icon: BR_ICON.bridge, gesture: "tap", pay: BRQ.pay.bridge,
    targets: () => [rsqPx(breV.set(HB.cx, HB_DECK_Y, HB_ROAD_Z), RSQ.hoop.touch)], cue: (m, ts) => mkCueTap(m, ts), ghost(m) { return rsqTapGhost(m, this.targets(m)); },
    enter(m) { m.way = null; },
    frame(m, g) { if (!rsqPick(m, g)) return false; breLift(m); return true; }, assist(m) { breLift(m); }, done: (m) => m.s.lift },
  rsqWayRow({ key: "in", icon: BR_ICON.in, pay: BRQ.pay.in, pts: () => breHoops(breRoute(state, { x: BRQ.berthIn[0], z: BRQ.berthIn[1] }), BRQ.leg.tow), onDone(m) { m.s.moor = 0.001; m.s.from = { x: m.s.x, z: m.s.z, h: m.s.h }; m.s.tow = false; bre.auto = null; } }),
  breTap("loose", (m) => breCleat(m, breV), "loosed", { enter(m) { rsqStationGo(m); }, onDone(m) { m.payShot = true; m.s.beat = 0; },
    payFrame(m) { for (const b of BRQ.show) if (m.s.beat < b[0] && m.k.payT >= b[0]) { m.s.beat = b[0]; for (const w of b[1]) breShow(m, w); } } }),
];
// how hard his engine works in the pull, held on the spot as he is (boat.js boatSound): up while the pull is on, else 0
function breRev() { return rsq.m && rsq.m.key === "ship" && rsq.m.on && state.gameT - (bre.revT || -9) < 0.15 ? BRQ.rev : 0; }
function breFoam(m, dt) { bre.revT = state.gameT;
  m.s.foamT -= dt; if (m.s.foamT > 0) return; const F = BRQ.foam, p = breStern(breV); m.s.foamT = F.every;
  for (const s of [-1, 1]) wakePuff(p.x + Math.cos(state.heading) * s * F.side, boatSeaY() + 0.3, p.z - Math.sin(state.heading) * s * F.side, TUNE.palette.white, F.size, F.rise, F.life);
}
function breShow(m, what) {
  if (what === "fanfare") fanfare(); else if (what === "cheer") cheer(); else if (what === "confetti") confettiBurst();
  else if (what === "horn") hbHorn(m.s.x, 12, m.s.z, BRQ.horn, 1.8);
  else if (what === "arcs" && m.parts.end === "band") [392, 392, 523, 392, 659, 523, 392, 523].forEach((f, i) => { synthBlip("sawtooth", f, f, 0.18, 0.07, i * 0.24); synthBlip("sine", i % 2 ? 90 : 62, 45, 0.16, 0.3, i * 0.24); });   // the band's own tune
  else if (what === "arcs" && m.parts.end === "dogs") [0, 0.22, 0.6, 0.82].forEach((w, i) => synthBlip("square", 340 + (i % 2) * 60, 190, 0.11, 0.13, w));
  else if (what === "arcs" && sea.fboat.g) { sea.fboat.state = "show"; sea.fboat.t = BRQ.arcs; whoosh(); }   // the harbour's own fireboat, moored by the quay, throws her three arcs over them
}

// ---- drawn every frame ----------------------------------------------------------------------------------------------------------------------
function breRope(m, shown) {
  const S = m.s, R = bre.rope, on = shown && S.fly > 0 && !S.loosed; R.visible = on; if (!on) return;
  const a = breStern(breV), b = breCleat(m, breU), n = BRQ.rope.n, D = bre.dummy, e = S.fly, d = a.distanceTo(b);
  const sag = e < 1 ? 0 : S.pull > 0 && !S.tow ? 0.15 : clamp((BRQ.rope.len - d) * 0.3, 0.15, 3.2);
  const P = (u, out) => out.set(a.x + (b.x - a.x) * u * e, Math.max(TUNE.waterLevel + 0.1, a.y + (b.y - a.y) * u * e - 4 * sag * u * (1 - u) + (e < 1 ? BRQ.rope.arc * Math.sin(u * e * Math.PI) : 0)), a.z + (b.z - a.z) * u * e);
  const p = P(0, breR0), q = breR1, v = breR2, w = rsqShotOn() ? BRQ.rope.shot : 1;   // (thicker in the far shot, to be seen)
  for (let i = 0; i < n; i++) { P((i + 1) / n, q); v.subVectors(q, p); D.position.copy(p).addScaledVector(v, 0.5); D.scale.set(w, Math.max(0.01, v.length() * 1.05), w); if (v.lengthSq() > 1e-8) D.quaternion.setFromUnitVectors(breY, v.normalize()); D.updateMatrix(); R.setMatrixAt(i, D.matrix); p.copy(q); }
  R.instanceMatrix.needsUpdate = true;
}
function breFrame(m, dt) {
  const S = m.s, t = state.gameT, live = m === rsq.m, last = BR_ROWS.length - 1, i = live ? m.k.i : last + 1, W = TUNE.waterLevel, happy = !live || (i === last && m.k.phase === "pay");
  if (S.fly > 0 && S.fly < 1) S.fly = Math.min(1, S.fly + dt / BRQ.throwT);
  if (S.snap && S.turn < 1) S.turn = Math.min(1, S.turn + dt * 2);
  if (S.moor > 0) {
    S.moor = Math.min(1, S.moor + dt / BRQ.moorT); const e = smoothstep(0, 1, S.moor), f = S.from;
    breShipPut(S, f.x + (BRQ.berth[0] - f.x) * e, f.z + (BRQ.berth[1] - f.z) * e, f.h + wrapPi(breH(1, 0) - f.h) * e);
  } else if (S.tow) {
    if (live && !state.exploding) { breTow(m, dt); if (!S.lift && i >= 6 && Math.hypot(HB.cx - state.x, HB_ROAD_Z - state.z) < BRQ.liftR) breLift(m); }
  } else { if (!m.call) S.t += dt; breShipAt(m); }
  breLifting(dt);
  if (bre.bridge && S.z > HB_ROAD_Z + BRQ.ship.len) { breDown(); }   // through it: it comes down behind them
  const G = bre.ship; G.visible = true;
  G.position.set(S.x, W + Math.sin(t * 1.1) * 0.25, S.z); G.rotation.set(Math.sin(t * 0.9) * 0.02, S.h, Math.sin(t * 1.3) * (S.moor || S.pull > 0 ? 0.015 : 0.05));
  S.waveT = Math.max(0, S.waveT - dt);
  bre.crew.forEach((c, j) => {
    const joy = happy || S.waveT > 0, busy = !j && !happy && i >= 2 && i <= 3;
    c.position.y = 3.85 + (joy ? Math.abs(Math.sin(t * 6 + j)) * 0.8 : 0); c.rotation.y = BRQ.crewTurn[j]; rsqArms(c, busy ? 0.55 : 1, busy ? 0.3 : 1, t + j * 0.7);
  });
  breRope(m, live && !m.call && !state.exploding);
  bre.buoy.visible = live && m.on && (i === 4 || i === 5);
  if (bre.buoy.visible) { if (i === 4 || !S.mark) S.mark = breMarkAt(m, S.mark || new THREE.Vector3()); bre.buoy.position.set(S.mark.x, W + Math.sin(t * 2) * 0.3, S.mark.z); }
  breScene(m, i, live, happy, dt);
  bre.band.forEach((g, j) => {
    g.visible = i >= 7 && m.parts.end === "band"; if (!g.visible) return;
    const Q = BRQ.quay, w = BRQ.parts.quay; g.scale.setScalar(w[2]); g.position.set(Q.x + w[0] + (j - 1) * w[1], W + Q.y + Math.abs(Math.sin(t * 5 + j * 1.6)) * (happy ? 0.9 : 0.35), Q.z + Q.w / 2 - 5); g.rotation.y = Math.PI + (j - 1) * 0.25; rsqArms(g, 0.35, happy ? 1 : 0.5, t + j);
  });
  bre.folk.forEach((g, j) => {
    g.visible = i >= 7 && m.parts.end === "family"; if (!g.visible) return;
    const Q = BRQ.quay, w = BRQ.parts.quay; g.scale.setScalar(w[2]); g.position.set(Q.x + w[0] + (j - 1) * w[1], W + Q.y + (happy ? Math.abs(Math.sin(t * 6 + j * 1.1)) * 0.9 : 0), Q.z + Q.w / 2 - 5); g.rotation.y = Math.PI + (j - 1) * 0.25; rsqArms(g, 1, 1, t + j);
  });
}
// (v286) the parts he sees: what is wrong with the ship, who comes along, the dogs on the quay
function breScene(m, i, live, happy, dt) {
  const S = m.s, t = state.gameT, Q = BRQ.parts, W = TUNE.waterLevel, M = bre.ship, p = m.parts, off = smoothstep(0.35, 1, S.pull);
  M.updateMatrixWorld(true);
  const on = (x, y, z) => breW.set(x, y, z).applyMatrix4(M.matrixWorld), hid = (n) => { if (rpHeld[n]) rpHeld[n].visible = false; };
  if (p.wrong === "smoke" && !S.tow && !S.moor && !happy) { S.puffT -= dt; if (S.puffT <= 0) { S.puffT = Q.smoke[0]; on(0, 14.5, BRQ.ship.len * 0.4); wakePuff(breW.x, breW.y, breW.z, S.dark = S.dark === TUNE.palette.slate ? TUNE.palette.grey : TUNE.palette.slate, Q.smoke[1], Q.smoke[2], Q.smoke[3]); } }
  if (p.wrong === "octopus") {   // it lets go as the ship comes free, and waves from the water
    const w = Q.octopus; if (i >= 7) hid("octopus"); else {
      if (!S.octo || off < 1) { on(w[0] + (w[0] > 0 ? 7 : -7) * off, 0, w[2]); S.octo = { x: breW.x, z: breW.z, h: M.rotation.y + (w[0] > 0 ? Math.PI / 2 : -Math.PI / 2) }; }
      const g = rpPut("octopus", S.octo.x, W + w[1] * (1 - off) - 0.6 * off + 0.25 * Math.sin(t * 1.4), S.octo.z, S.octo.h, w[3]); g.rotation.z = 0.08 * Math.sin(t * 1.4); }
  }
  if (p.wrong === "weed") { if (off >= 1 || S.tow || i > 5) hid("weed"); else { const g = rpPut("weed", M.position.x, M.position.y - off * 7, M.position.z, 0, 1); g.quaternion.copy(M.quaternion); } }
  const going = i === 6 && S.tow;
  if (p.surprise === "dolphins") for (let j = 0; j < 2; j++) {   // over and over, out of the water beside his boat
    const n = "dolphin:" + j; if (i < 6 || i > 8 || state.exploding || rsqShotOn()) { hid(n); continue; }
    const D = Q.dolphin, u = (t * D[0] + j * 0.5) % 1, y = Math.sin(u * Math.PI * 2), fx = -Math.sin(state.heading), fz = -Math.cos(state.heading), s = j ? 1 : -1, a = D[1] + (u - 0.25) * 9 - j * 3;
    const x = state.x + fx * a - fz * s * D[2], z = state.z + fz * a + fx * s * D[2]; if (y < -0.35 || !boatWaterAt(x, z)) { hid(n); if (S.spl) S.spl[j] = 0; continue; }
    const g = rpPut(n, x, W + y * D[3], z, state.heading, D[4]); g.rotation.x = Math.cos(u * Math.PI * 2) * 0.9;
    S.spl = S.spl || [0, 0]; if (S.spl[j] === 0 && y > 0) { S.spl[j] = 1; wakePuff(x, W + 0.3, z, TUNE.palette.white, 1.6, 2, 0.6); } if (S.spl[j] === 1 && y < 0) { S.spl[j] = 2; wakePuff(x, W + 0.3, z, TUNE.palette.white, 1.6, 2, 0.6); }
  }
  if (p.surprise === "gull") {   // on the line, half way along
    if (!(i >= 6 && i <= 8 && S.fly >= 1) || !live || state.exploding) hid("gull"); else { S.gullT = Math.min(1, (S.gullT || 0) + dt / Q.comeT); const a = breStern(breV), b = breCleat(m, breU), u = Q.gull[0], e = 1 - smoothstep(0, 1, S.gullT); rpPut("gull", a.x + (b.x - a.x) * u + e * 14, a.y + (b.y - a.y) * u + Q.gull[1] + e * 9 + 0.15 * Math.sin(t * 3), a.z + (b.z - a.z) * u, S.h + Math.PI * 0.8, Q.gull[2]); }
  }
  if (p.surprise === "seal") {   // it hops up on his own bow and claps at him all the way home; at the quay, on the ship's
    const w = Q.seal, o = Q.sealOn, his = i >= 6 && i <= 8 && live && !rsqShotOn(); if (i < 6 || state.exploding) { hid("seal"); hid("sealArm:0"); hid("sealArm:1"); S.sealT = 0; } else {
      if (S.sealHis !== his) { S.sealHis = his; S.sealT = 0; }
      S.sealT = Math.min(1, S.sealT + dt / Q.comeT); const e = 1 - S.sealT, up = Math.sin(S.sealT * Math.PI) * 5 - e * 5, k = his ? o[2] : w[3];
      if (his) breW.set(state.x - Math.sin(state.heading) * o[0] + Math.cos(state.heading) * e * 9, state.y + o[1] + up, state.z - Math.cos(state.heading) * o[0] - Math.sin(state.heading) * e * 9); else on(w[0] + e * 9, w[1] + up, w[2]);
      const h = his ? state.heading + Math.PI + o[3] : S.h + w[4], x = breW.x, y = breW.y, z = breW.z, c = Math.cos(h), s = Math.sin(h), clap = 0.5 + 0.5 * Math.sin(t * 11);
      rpPut("seal", x, y, z, h, k);
      for (const q of [-1, 1]) { const g = rpPut("sealArm:" + (q > 0 ? 1 : 0), x + (q * 0.55 * c - 0.75 * s) * k, y + 1.45 * k, z + (-q * 0.55 * s - 0.75 * c) * k, h, k); g.rotation.set(1.2, h, q * (0.75 - clap * 0.95)); }
    }
  }
  if (p.end === "dogs") { if (i >= 7) rpAnimals("dog", 3, BRQ.quay.x + Q.quay[0], W + BRQ.quay.y, BRQ.quay.z + BRQ.quay.w / 2 - 6.5, Math.PI, happy, Q.dogs[0], Q.dogs[1]); else for (let j = 0; j < 3; j++) hid("dog:" + j); }
}
function breShot(m) {
  const pts = [], P = (x, y, z) => pts.push(new THREE.Vector3(x, TUNE.waterLevel + y, z)), C = BRQ.cam;
  if (m.payShot || breKey(m) === "loose") {
    const p = m.payShot ? C.pay : C.berth;
    for (const a of p.x) for (const y of p.y) { P(BRQ.berth[0] + a, y, BRQ.berth[1]); if (m.payShot) P(BRQ.berth[0] + a, y, BRQ.quay.z + BRQ.quay.w / 2 - 5); }
    return { fwd: new THREE.Vector3(...p.fwd).normalize(), pts };
  }
  // (v281) from off his bow, looking back: his boat near and big, the ship behind it, and the rocks it must not reach behind that
  // (his boat where it is and where the pull ends, the ship straight behind it by then: its bow comes further out as it turns)
  const s = breStation(m), a = bre.a, H = C.help, q = bre.site, B = BRQ.body;
  const e = BRQ.rocks.r + BRQ.drift.gap + breDrift(m.s.t) + BRQ.pullM + BRQ.ship.len + BRQ.lead + H.end;
  for (const y of [0, B[1]]) for (const k of [-B[0], B[0]]) { P(s.x + bre.r.x * k, y, s.z + bre.r.z * k); P(q.x + a.x * e + bre.r.x * k, y, q.z + a.z * e + bre.r.z * k); }
  P(m.s.x, 14, m.s.z);
  for (const k of [-1, 1]) P(q.x + bre.r.x * H.rocks * k, 10, q.z + bre.r.z * H.rocks * k);
  return { fwd: new THREE.Vector3().addScaledVector(a, -H.back).addScaledVector(bre.r, H.side).setY(-H.down).normalize(), pts, deep: true };
}

rsqRegister({
  key: "ship", kind: "boat", rows: BR_ROWS, build: breBuild, world: breWorld, hide: breHide, frame: breFrame, station: breStation, shot: breShot,
  dragDrives: true, ground: true, body: BRQ.body, tune: { hoop: { got: BRQ.got } }, dim: ["fastBtn", "slowBtn"],
  busy: () => false, lost: breLost,
  free: () => !eject.active && boat.air <= 0 && boat.beach <= 0 && boatOnWater() && seaLevelAt(state.x, state.z) === TUNE.waterLevel && !(typeof raceOn === "function" && raceOn()),
  // at something of his own on the water: the fire, the ski jump, the lock and its dock, the jet-ski's race, the yacht's garage
  playing() {
    const near = (x, z, r) => Math.hypot(state.x - x, state.z - z) < r, R = harbor.ramp, L = BRQ.keep.lock;
    return boatCannonCan() || boat.air > 0 || (!!R && near(R.x, R.z, BRQ.keep.ramp)) || (state.x > L[0] && state.x < L[1] && state.z > L[2]) || (lock.state !== "idle" && lock.state !== "done") || sea.ski.state === "race" || yachtGarageCan();
  },
  mine: () => (lock.state !== "idle" && lock.state !== "done") || sea.ski.state === "race",   // (the lock is filling round him, or he is racing: no radio button)
  parts: BR_PARTS, where: BR_WHERE,
  // (v286) the place whose turn it is among those he can reach and has in front of him
  site(force, where) {
    const can = {};
    for (const q of bre.sites) {
      if (where && where !== "near" && q.where !== where) continue;
      const d = Math.hypot(q.x - state.x, q.z - state.z), off = Math.abs(wrapPi(breH(q.x - state.x, q.z - state.z) - state.heading)) / DEG;
      if (d < BRQ.call[0] || d > BRQ.call[1] || (!force && off > BRQ.ahead && rsq.wait > -BRQ.aheadT)) continue;
      can[q.where] = { x: q.x, z: q.z, where: q.where, d, site: q };
    }
    let w = null; if (where === "near") { for (const k in can) if (!w || can[k].d < can[w].d) w = k; } else w = deckPeek("ship.where", BR_WHERE, k => !!can[k]);
    return w ? can[w] : null;
  },
  begin(m) { breSet(m.site.site); bre.bodies.forEach((b, i) => { b.visible = BR_PARTS.who[i] === m.parts.who; }); m.s = { puffT: 0, t: 0, x: 0, z: 0, h: 0, bx: 0, bz: 0, thrown: false, fly: 0, tied: false, turn: 0, snap: false, pull: 0, tow: false, gap: 0, v: 0, lift: false, moor: 0, from: null, loosed: false, waveT: 0, foamT: 0, beat: -1, mark: null }; breShipAt(m); },
  bang() { bre.auto = null; },
  flareAt: (m) => ({ x: m.s.x, y: TUNE.waterLevel + 12, z: m.s.z }),
  go: (p) => breGo(p), going: (p) => !!bre.auto && bre.auto.p === p && !bre.auto.coast, coast: (p) => breGo(p, BRQ.coast),
  steered: () => breHand() || !!bre.auto,
  still() { bre.auto = null; state.speed = 0; boat.steer = boat.burst = 0; },
  put(x, y, z, h) { state.x = x; state.z = z; state.heading = h; },
  fly(nx) { const h = state.heading - nx, d = BRQ.leave; bre.auto = { p: null, path: [{ x: state.x - Math.sin(h) * d, z: state.z - Math.cos(h) * d }], i: 0, coast: d, best: Infinity, t: 0, n: 3 }; },
  far: (m) => Math.hypot(BRQ.berth[0] - state.x, BRQ.berth[1] - state.z) > BRQ.gone,
});
