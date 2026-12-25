"use strict";
// ---------------------------------------------------------------------------
// WORKING RULES -- THE MONSTER TRUCK'S BUS RESCUE (v278; the parent, 2026-12-22: "Monster truck: pull a stuck bus out of
// the mud"). A DEF of the rescue kit (rescuekit.js: the call, the hoops, the spot, the shot, the finger, every way out).
// This file owns the mud, the lane with its stop, the school bus and everybody in it, the winch, the two mats and the ten
// steps: hoops to the mud, back up, the hook out, across to the bus, lock it, the mats, the pull (three heaves), tow it
// along the hoops to the road, unhook, and wake the bus up.
//
// THE PLACES (TUNE.rescue.truck.sites) are the monster truck's world only (bzWorld): one bus, stuck at the nearest one,
// there whether a rescue calls or not -- it just waits, everyone on it waving. All of a place is laid out in its own two
// lines: `a` metres along the way he pulls (s.f), `b` to the right of it (s.r); the shot looks across from the right.
// Streamed trees and houses keep off it, only while he is in the truck (bzCovers, asked by scenery.js).
//
// NOBODY IS EVER HURT: the people are noSolid / noShatter; the bus is ONE solid that follows it (bzr.solid), never
// crushed (noShatter, monCanCrush), never stood on (noClimb, monGround), and it never bangs him: his truck is shoved
// off it. The people at the stop skip out of his way (bzFolk).
// THE MUD slows him (bzMudSlow, asked by monster.js) and spatters; it has no edge that holds: he always drives out of it.
// THE TRUCK SENT PLACES: bzr.auto, read by monster.js in place of a finger (bzDrive). His own finger always wins. Its
// drives are plain ones -- the same turn rates, the same ground -- and it never plans a way through water, a tower, the
// motorway or the arena (bzClear, before the call). (v292) The radio button's may start in the arena, where he starts, or behind it: out by its
// nearest side and round its corners (bzRoute). The motorway is never crossed: there are places on both sides of it.
// AT THE SPOT every touch is the rescue's (the kit); one held and dragged well off the ring for `takeT` s takes the wheel
// back, as two quick taps do: he can always drive away.
// A rescue left half way leaves the bus where it is, unhooked (`loose`); once he is `gone` m off it is back in the mud.
// ---------------------------------------------------------------------------
// (v286) THE PARTS (BZ_PARTS, dealt by deck.js; the place by site()): `who` is the bus itself (its colour and what is on its roof: bzLook), `wrong`
// stands across from it, `surprise` turns up as he pulls, `end` waits at the stop. The places (BZ_WHERE) have their own ground. Same ten steps,
// same shot. THE BUS HE CAN SEE NEVER CHANGES: nearer than `stay` m it keeps its place and its look (bzWorld, keep), and the call is about it.
// The animals on the ground skip out of his way as the people do (bzAside).
// (v294) SHARED with the truck's second mission (trucktrain.js), which calls these as they are: the truck sent places and its way round (bzGo, bzWay,
// bzGlide: its train counts as the bus does, ttBoxD), his way round the arena (bzRoute, with its own last stretch), the finger on the spot (bzFinger),
// the winch's line (bzRopeTo), the hook carried (bzCarry), the clods. Whichever of the two he has just helped goes in a puff at the next one's tap.
// ---------------------------------------------------------------------------
const BZ = RSQ.truck;
const BZ_PARTS = { who: ["school", "band", "icecream"], wrong: ["cow", "ducks", "tree"], surprise: ["pig", "frog", "goose"], end: ["family", "party", "sheep"] };
const BZ_WHERE = ["field", "farm", "pond"];
const bzr = {
  built: false, on: false, sites: [], look: "school", offs: {}, bus: null, solid: null, folk: [], kit: null, puffs: [], puffAt: 0, puffMesh: null, seed: 0x3b5d,
  legs: new Map(), auto: null, tow: 0, rev: 0, armed: true, tryT: 0, spitT: 0, squT: 0, beepT: 0,
};
const bzV = new THREE.Vector3(), bzW = new THREE.Vector3(), bzA = new THREE.Vector3(), bzB = new THREE.Vector3(), bzH = new THREE.Vector3(), bzQ = new THREE.Quaternion(), bzM = new THREE.Matrix4(), bzOne = new THREE.Vector3(1, 1, 1), bzE = new THREE.Euler(0, 0, 0, "YXZ"), bzC = new THREE.Color();
const bzUp = new THREE.Vector3(0, 1, 0), bzJ = [1, 0, 0, 1];
function bzRnd() { bzr.seed = (bzr.seed * 1664525 + 1013904223) >>> 0; return bzr.seed / 4294967296; }   // (its own stream)
function bzAt(s, a, b) { return { x: s.x + s.f.x * a + s.r.x * b, z: s.z + s.f.z * a + s.r.z * b }; }
function bzLoc(s, x, z) { const dx = x - s.x, dz = z - s.z; return { a: dx * s.f.x + dz * s.f.z, b: dx * s.r.x + dz * s.r.z }; }
function bzActive() { return typeof monActive === "function" && monActive(); }
function bzNow() { return rsq.m && rsq.m.def === BZ_DEF ? rsq.m : null; }

// ---- what monster.js and scenery.js ask --------------------------------------------------------------------------------
// the ground kept bare: the mud, the way he tows along and the lane
function bzCovers(x, z, extra) {
  bzr.bare = bzActive(); if (!bzr.bare) return false;   // (whether the trees standing now were asked with him in the truck: bzWorld)
  for (const q of BZ.sites) {
    const h = q.h * DEG, dx = x - q.x, dz = z - q.z, a = -dx * Math.sin(h) - dz * Math.cos(h), b = dx * Math.cos(h) - dz * Math.sin(h), e = extra || 0;
    if (a > BZ.bare[0] - e && a < BZ.bare[1] + e && b > BZ.bare[2] - e && b < BZ.bare[3] + e) return true;
  }
  return typeof ttCovers === "function" && ttCovers(x, z, extra || 0);   // (v294) and where the little train may stand
}
function bzMud(x, z) {   // is this in a patch of mud?
  if (!bzr.on) return false;
  return bzr.sites.some(s => { const q = bzLoc(s, x, z); return (q.a / BZ.mud.a) ** 2 + (q.b / BZ.mud.b) ** 2 < 1; });
}
function bzMudSlow() { return bzMud(state.x, state.z) ? BZ.mud.slow : 1; }
function bzRev() { return bzr.rev; }                      // the engine, pulling
function bzTowCam() { return bzr.tow; }                   // the chase stands back and up behind the bus he tows
function bzQuiet() { return !!bzNow() || (typeof ttNow === "function" && !!ttNow()); }                  // no set-piece's count while a rescue is on
// the truck driving itself: null, or { v m/s, bank -1..1 }
function bzDrive(dt) {
  const A = bzr.auto; if (!A) return null;
  if (state.touching && !rsqOwns() && !menuOpen()) { bzr.auto = null; return null; }
  const dx = A.p.x - state.x, dz = A.p.z - state.z, d = Math.hypot(dx, dz);
  A.t += dt;
  if (A.via && A.via.length) {   // (round the bus first: bzWay)
    const w = A.via[0], wx = w.x - state.x, wz = w.z - state.z, e = Math.hypot(wx, wz), err = wrapPi(Math.atan2(-wx, -wz) - state.heading);
    if (e < BZ.near || bzSegOk(state, A.via[1] || A.p)) { A.via.shift(); A.best = Infinity; A.stall = 0; }
    else { if (e < A.best - 0.5) { A.best = e; A.stall = 0; } else if ((A.stall += dt) > BZ.stall) { bzr.auto = null; return null; } return { v: A.v * clamp(Math.cos(err), 0.2, 1), bank: clamp(-err * BZ.steer, -1, 1) }; }
  }
  if (d < BZ.near || (A.kind !== "go" && A.t > A.max)) { bzr.auto = null; return null; }
  if (d < A.best - 0.5) { A.best = d; A.stall = 0; } else if ((A.stall += dt) > BZ.stall) { bzr.auto = null; return null; }
  const err = wrapPi(Math.atan2(-dx, -dz) - state.heading), v = A.v * clamp(Math.cos(err), 0.2, 1);
  return { v: A.p.last ? Math.min(v, Math.max(BZ.slowV, d * 0.8)) : v, bank: clamp(-err * BZ.steer, -1, 1) };
}

// ---- built once ----------------------------------------------------------------------------------------------------------
// a sheet over the ground: rows of [a, b] points draped `up` m over it, each quad a colour
function bzDrape(s, out, rows, up, col) {
  const V = (p) => { const q = bzAt(s, p[0], p[1]); return [q.x - s.x, terrainEff(q.x, q.z) - s.y + up, q.z - s.z]; };
  for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + 1 < rows[i].length; j++) {
    const a = V(rows[i][j]), b = V(rows[i][j + 1]), c = V(rows[i + 1][j + 1]), d = V(rows[i + 1][j]);
    bzC.set(typeof col === "function" ? col(i, j) : col);
    for (const t of [[a, b, c], [a, c, d]]) {
      const n = (t[1][2] - t[0][2]) * (t[2][0] - t[0][0]) - (t[1][0] - t[0][0]) * (t[2][2] - t[0][2]);   // (its normal's y: every face looks up)
      for (const p of n < 0 ? [t[0], t[2], t[1]] : t) { out.pos.push(p[0], p[1], p[2]); out.col.push(bzC.r, bzC.g, bzC.b); }
    }
  }
}
function bzGroundGeo(s) {
  const O = { pos: [], col: [] }, K = TUNE.palette, M = BZ.mud, L = BZ.lane, C = M.cols;
  // the mud: rings out from its middle, the last one ragged; wet and dark, dry at the rim
  const rows = [], N = 40, R = [0, 0.25, 0.5, 0.72, 0.9, 1];
  for (let i = 0; i < R.length; i++) { rows.push([]); for (let j = 0; j <= N; j++) { const t = j / N * Math.PI * 2, k = R[i] * (1 + (i > 3 ? 0.07 * Math.sin(t * 5 + 1) + 0.05 * Math.sin(t * 9) : 0)); rows[i].push([Math.cos(t) * M.a * k, Math.sin(t) * M.b * k]); } }
  bzDrape(s, O, rows, M.up, (i, j) => i === R.length - 2 ? C[2] : (i * 7 + j * 5) % 4 === 0 ? C[1] : C[0]);
  if (s.where === "pond") {   // a pond beyond the bus
    const Q = BZ.pond, r2 = []; for (const k of [0, 0.5, 0.86, 1]) { const r = []; for (let j = 0; j <= 30; j++) { const t = j / 30 * Math.PI * 2, w = k * (1 + 0.06 * Math.sin(t * 3)); r.push([Q[0] + Math.cos(t) * Q[2] * w, Q[1] + Math.sin(t) * Q[3] * w]); } r2.push(r); }
    bzDrape(s, O, r2, M.up, (i, j) => i === 2 ? K.sand : (i + j) % 3 ? K.sea : 0x4a8fd0);
  }
  // the marks the bus left, sliding in
  for (const b of [-1.7, 1.7]) { const q = []; for (let i = 0; i <= 8; i++) { const a = -M.a * 0.85 - i * 4, w = b - i * i * 0.35; q.push([[a, w - 0.6], [a, w + 0.6]]); } bzDrape(s, O, q, M.up * 0.8, C[2]); }
  // the lane: grey, white edges, a broken white line
  const strip = (a0, a1, b0, b1, up, c) => { const n = Math.max(1, Math.ceil((a1 - a0) / 6)), q = []; for (let i = 0; i <= n; i++) { const r = []; for (let j = 0; j <= 4; j++) r.push([a0 + (a1 - a0) * i / n, b0 + (b1 - b0) * j / 4]); q.push(r); } bzDrape(s, O, q, up, c); };
  strip(L.a[0], L.a[1], L.b - L.w / 2, L.b + L.w / 2, L.up, K.slate);
  for (const k of [-1, 1]) { const b = L.b + k * (L.w / 2 - 0.5); strip(L.a[0], L.a[1], b - 0.2, b + 0.2, L.up + 0.08, K.white); }
  for (let a = L.a[0] + 3; a < L.a[1] - 5; a += 10) strip(a, a + 5, L.b - 0.2, L.b + 0.2, L.up + 0.08, K.white);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(O.pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(O.col, 3)); g.computeVertexNormals();
  return g;
}
// what stands about a place (one mesh): pumpkins and hay, or the pond's lilies and reeds
function bzDecor(s) {
  const o = [], P = (a, b) => { const q = bzAt(s, a, b); return [q.x - s.x, terrainEff(q.x, q.z) - s.y, q.z - s.z]; }, K = TUNE.palette;
  if (s.where === "farm") {
    for (let i = 0; i < 12; i++) for (let j = 0; j < 4; j++) { const n = (i * 7 + j * 5) % 5; if (n === 4) continue; o.push(...rpPumpkin(...P(-46 + i * 9 + (j % 2) * 4, -17 - j * 6), 1.5 + n * 0.35)); }
    for (const [a, b] of [[-28, 24], [-36, 28], [58, -16], [64, -22]]) { const p = P(a, b); o.push(rp("C", K.warning, [p[0], p[1] + 2, p[2]], [2.2, 4.4, 2.2], [0, s.h, Math.PI / 2]), rp("C", K.gold, [p[0], p[1] + 2, p[2]], [1.2, 4.5, 1.2], [0, s.h, Math.PI / 2])); }
  }
  if (s.where === "pond") {
    const Q = BZ.pond; for (let i = 0; i < 13; i++) { const t = i * 2.4, r = 0.75 * Math.sqrt(i / 13), p = P(Q[0] + Math.cos(t) * Q[2] * r, Q[1] + Math.sin(t) * Q[3] * r); o.push(...rpLily(p[0], p[1] + 0.35, p[2], 1.5 + (i % 3) * 0.4, i % 2 === 0)); }
    for (let i = 0; i < 22; i++) { const t = i * 0.286, p = P(Q[0] + Math.cos(t) * Q[2] * 1.02, Q[1] + Math.sin(t) * Q[3] * 1.02); if (Math.sin(t) < 0.5) o.push(...rpReed(p[0], p[1], p[2], 3.5 + (i * 5 % 4) * 0.7)); }
  }
  return o;
}
const BZ_LOOK = { school: () => [TUNE.palette.warning, TUNE.palette.white], band: () => [TUNE.palette.red, TUNE.palette.white], icecream: () => [RPC.pink, RPC.cream] };
// what rides on its roof: the band's tuba and drum; an ice cream as big as a car
function bzRoof(who) {
  const K = TUNE.palette, y = 6.1;
  if (who === "band") return rpAt(rpTuba(1.35), 0, y, -1.2, 1).concat(rpAt(RP.drum(), 0, y, 3.4, 1.5));
  if (who === "icecream") return [rp("K", 0xc98a4a, [0, y + 1.9, 0.6], [1.6, 3.8, 1.6], [Math.PI, 0, 0]), rp("T", 0xc98a4a, [0, y + 3.7, 0.6], [1.6, 1.6, 1], [Math.PI / 2, 0, 0]), rp("S", RPC.cream, [0, y + 4.4, 0.6], 1.75), rp("S", 0x8a5a38, [0, y + 6.2, 0.6], 1.45), rp("S", K.white, [0, y + 7.6, 0.6], 1.1), rp("S", K.red, [0, y + 8.8, 0.6], 0.5)];
  return [];
}
// the bus, its wheels' foot at 0, its nose at -z
function bzBusParts(who) {
  const K = TUNE.palette, B = new THREE.BoxGeometry(1, 1, 1), C = new THREE.CylinderGeometry(1, 1, 1, 14), T = new THREE.TorusGeometry(1, 0.26, 8, 20), D = BZ.bus, W = D.w, L = D.len, p = [];
  const box = (c, x, y, z, sx, sy, sz) => p.push({ g: B, c, p: [x, y, z], s: [sx, sy, sz] });
  const [c1, c2] = BZ_LOOK[who]();
  box(c1, 0, 2.35, 1.2, W, 2.5, L - 2.4); box(c1, 0, 5.55, 1.2, W, 0.7, L - 2.4); box(c2, 0, 6.0, 1.2, W - 0.5, 0.3, L - 3);   // the sides under and over the windows, the roof
  box(c1, 0, 2.1, -L / 2 + 1.3, W - 0.7, 2.0, 2.6); box(K.ink, 0, 2.3, -L / 2 - 0.03, W - 1.8, 0.9, 0.1);                                   // the bonnet, its grille
  box(K.night, 0, 4.4, 1.2, W - 0.5, 1.7, L - 2.7);                                                                                                 // the dark inside, behind the open windows
  for (let i = 0; i <= D.win; i++) { const z = -L / 2 + 2.9 + (L - 3.4) * i / D.win; for (const s of [-1, 1]) box(c1, s * (W / 2 - 0.12), 4.4, z, 0.24, 1.7, 0.34); }
  box(K.cyan, 0, 4.4, -L / 2 + 2.33, W - 0.9, 1.5, 0.1);                                                                                             // the windscreen
  for (const s of [-1, 1]) {
    for (const y of [3.3, 2.0]) box(K.ink, s * (W / 2 + 0.02), y, 1.2, 0.08, 0.2, L - 2.5);
    p.push({ g: C, c: K.white, p: [s * 1.75, 2.35, -L / 2 - 0.05], r: [Math.PI / 2, 0, 0], s: [0.42, 0.2, 0.42] });
    box(K.red, s * 1.6, 5.6, -L / 2 + 2.38, 0.7, 0.35, 0.1); box(K.red, s * 1.9, 2.6, L / 2 + 0.02, 0.6, 0.6, 0.1);
  }
  box(K.ink, 0, 1.15, -L / 2 - 0.15, W - 0.2, 0.55, 0.5); box(K.ink, 0, 1.15, L / 2 + 0.1, W - 0.2, 0.55, 0.4); box(K.ink, 0, 1.2, 0.5, W - 1, 0.7, L - 2);
  p.push({ g: T, c: K.red, p: [0, D.eye, -L / 2 - 1.0], r: [0, Math.PI / 2, 0], s: [0.75, 0.75, 0.9] });                                              // the tow eye: big and red
  return p.concat(bzRoof(who));
}
function bzFaces() {   // the driver and the children, at the windows on both sides (their hands apart: they wave)
  const K = TUNE.palette, S = new THREE.SphereGeometry(1, 12, 9), D = BZ.bus, W = D.w, L = D.len, skin = [0xe0a878, 0x8d5a3a, 0xe8b48c, 0xc98a5e, 0x6f4630, 0xf0c39a], hat = [K.red, K.blue, K.ink, K.green, K.rust, K.fire], f = [], h = [[], []];
  for (let i = 0; i < D.win; i++) for (const s of [-1, 1]) {
    const n = i * 2 + (s > 0 ? 1 : 0), z = -L / 2 + 2.9 + (L - 3.4) * (i + 0.5) / D.win, x = s * (W / 2 - 0.05), c = skin[(n * 5 + 1) % 6], y = i ? 4.2 : 4.35;
    f.push({ g: S, c, p: [x, y, z], s: [0.5, 0.56, 0.56] }, { g: S, c: i ? hat[(n * 3 + 2) % 6] : K.slate, p: [x - s * 0.06, y + 0.26, z + 0.04], s: [0.54, 0.44, 0.62] });
    for (const e of [-0.19, 0.19]) f.push({ g: S, c: K.ink, p: [x + s * 0.47, y + 0.02, z + e], s: [0.08, 0.1, 0.08] });
    f.push({ g: S, c: K.white, p: [x + s * 0.45, y - 0.24, z], s: [0.08, 0.07, 0.2] });
    h[(i + (s > 0 ? 1 : 0)) % 2].push({ g: S, c, p: [x + s * 0.45, y + 0.15, z - 0.72], s: [0.17, 0.26, 0.22] });
  }
  return [f, h[0], h[1]];
}
function bzMatGeo() {   // a big orange mat with black bars across it
  const K = TUNE.palette, B = new THREE.BoxGeometry(1, 1, 1), Q = BZ.mat, p = [{ g: B, c: K.fire, p: [0, 0, 0], s: [Q.w, 0.4, Q.len] }];
  for (let i = 0; i < 5; i++) p.push({ g: B, c: K.ink, p: [0, 0.22, (i - 2) * Q.len / 5.4], s: [Q.w - 0.4, 0.1, 0.35] });
  return p;
}
function bzBuild() {
  if (bzr.built) return;
  bzr.built = true;
  vkQuiet(0, () => {
    const K = TUNE.palette, B = new THREE.BoxGeometry(1, 1, 1), C = new THREE.CylinderGeometry(1, 1, 1, 14), S = new THREE.SphereGeometry(1, 12, 9), T = new THREE.TorusGeometry(1, 0.24, 8, 22, Math.PI * 1.55), D = BZ.bus;
    const put = (m) => { m.visible = false; scene.add(m); return m; }, quiet = (m) => { m.userData.noSolid = m.userData.noShatter = true; return m; };
    const flat = new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    for (const q of BZ.sites) {
      const h = q.h * DEG, s = { x: q.x, z: q.z, h, where: q.where, y: terrainEff(q.x, q.z), f: new THREE.Vector3(-Math.sin(h), 0, -Math.cos(h)), r: new THREE.Vector3(Math.cos(h), 0, -Math.sin(h)) };
      s.ground = put(quiet(new THREE.Mesh(bzGroundGeo(s), flat))); s.ground.position.set(s.x, s.y, s.z); s.ground.receiveShadow = true;
      const dc = bzDecor(s); if (dc.length) { s.decor = put(rsqMesh(dc)); s.decor.position.set(s.x, s.y, s.z); }
      // the stop's shelter: a thing, solid (his truck is shoved off it), never crushed
      const e = bzAt(s, BZ.end[0] + BZ.shelter[0], BZ.shelter[1]), y = terrainEff(e.x, e.z);
      s.shelter = put(rsqMesh([{ g: B, c: K.blue, p: [0, 4.6, 0], s: [10, 0.4, 4.4] }, { g: B, c: K.steel, p: [0, 2.3, 1.9], s: [9.4, 4.4, 0.25] }, { g: B, c: K.steel, p: [-4.6, 2.3, 0], s: [0.3, 4.6, 0.3] }, { g: B, c: K.steel, p: [4.6, 2.3, 0], s: [0.3, 4.6, 0.3] }, { g: B, c: K.fire, p: [0, 0.9, 1.1], s: [7.4, 0.3, 1.1] }]));
      s.shelter.userData.noSolid = false; s.shelter.position.set(e.x, y, e.z); s.shelter.rotation.y = h - Math.PI / 2;   // (open to the lane, which is to its right)
      const sb = solidBox3(e.x, y + 2.4, e.z, [s.f.x, 0, s.f.z], [0, 1, 0], [s.r.x, 0, s.r.z], 5, 2.4, 2.2, "wall"); sb.mesh = s.shelter; sb.noClimb = true;
      bzr.sites.push(s);
    }
    // the bus
    const g = new THREE.Group(), bodies = BZ_PARTS.who.map(w => { const b = rsqMesh(bzBusParts(w)); b.castShadow = true; b.visible = w === "school"; return b; }), body = bodies[0], F = bzFaces().map(p => rsqMesh(p));
    const wheels = quiet(new THREE.InstancedMesh(rsqMerge([{ g: C, c: K.ink, r: [0, 0, Math.PI / 2], s: [D.wheel, 0.9, D.wheel] }, { g: C, c: K.white, r: [0, 0, Math.PI / 2], s: [D.wheel * 0.5, 0.96, D.wheel * 0.5] }, { g: B, c: K.red, s: [1.0, D.wheel * 0.9, 0.22] }, { g: B, c: K.red, s: [1.0, 0.22, D.wheel * 0.9] }]), body.material, 4));
    wheels.frustumCulled = false;
    g.rotation.order = "YXZ"; g.add(...bodies, wheels, ...F); g.userData.noShatter = true; put(g);
    bzr.bus = { g, bodies, wheels, hands: [F[1], F[2]], site: bzr.sites[0], st: "mud", x: 0, y: 0, z: 0, h: 0, off: 0, sunk: 1, spin: 0, shake: 0, pitch: 0, yF: 0, yR: 0, hum: 0, wave: 1, rope: 0 };
    const sb = bzr.solid = solidBox3(0, -1e4, 0, [1, 0, 0], [0, 1, 0], [0, 0, 1], D.w / 2, D.h / 2, D.len / 2, "parked"); sb.mesh = g; sb.noClimb = true;
    bzr.folk = [[K.red, K.ink, 0xe8b48c, K.blue], [K.blue, K.slate, 0x8d5a3a, K.white], [K.green, K.night, 0xc98a5e, K.red]].map(q => { const p = put(rsqPerson(...q)); p.userData.o = { x: 0, z: 0 }; return p; });
    // on his truck: the winch, its line and its big yellow hook; the lock; the mats; the box to back into
    const drum = (x, c, r, w) => ({ g: C, c, p: [x, 0.75, 0.2], r: [0, 0, Math.PI / 2], s: [r, w, r] });
    const winch = put(rsqMesh([{ g: B, c: K.ink, p: [0, 0, 0], s: [3.2, 0.5, 1.2] }, drum(0, K.red, 0.7, 2.4), drum(1.35, K.steel, 1, 0.25), drum(-1.35, K.steel, 1, 0.25)]));
    const rope = put(rsqMesh([{ g: C, c: K.ink, p: [0, 0.5, 0], s: [0.13, 1, 0.13] }]));
    const hook = put(rsqMesh([{ g: T, c: K.warning, p: [0, 0, 0], r: [0, 0, -Math.PI * 0.8], s: [0.8, 0.8, 1.0] }, { g: S, c: K.red, p: [-0.85, 0.45, 0], s: [0.42, 0.42, 0.42] }]));
    const lock = put(rsqMesh([{ g: C, c: K.green, r: [Math.PI / 2, 0, 0], s: [0.62, 0.9, 0.62] }, { g: C, c: K.white, r: [Math.PI / 2, 0, 0], s: [0.3, 0.98, 0.3] }]));
    const mats = [0, 1].map(() => put(rsqMesh(bzMatGeo()))), X = BZ.box;
    const box = put(quiet(new THREE.Mesh(rsqMerge([[-1, 0], [1, 0], [0, -1], [0, 1]].map(([x, z]) => ({ g: B, c: K.warning, p: [x * X[0], 0, z * X[1]], s: x ? [0.9, 0.5, X[1] * 2 + 0.9] : [X[0] * 2 + 0.9, 0.5, 0.9] }))), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }))));
    bzr.kit = { winch, rope, hook, lock, mats, box };
    // the clods of mud, and the confetti out of the windows: one draw
    const pm = bzr.puffMesh = put(quiet(new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.7, 0.8), new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: RSQ.lift }), BZ.puffs)));
    pm.setColorAt(0, bzC.set(K.white)); pm.count = 0; pm.frustumCulled = false;
    for (let i = 0; i < BZ.puffs; i++) bzr.puffs.push({ life: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 1, c: 0, r: 0, g: 1, floor: 0 });
  });
}

// ---- clods and confetti ------------------------------------------------------------------------------------------------------
function bzPuff(x, y, z, vx, vy, vz, s, life, c, g) {
  const p = bzr.puffs[bzr.puffAt = (bzr.puffAt + 1) % BZ.puffs];
  p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz; p.s = s; p.life = life; p.c = c; p.g = g; p.r = bzRnd() * 6; p.floor = terrainEff(x, z);
}
function bzSplat(x, z, n, v) {   // n clods thrown up at (x, z)
  const y = terrainEff(x, z);
  for (let i = 0; i < n; i++) { const a = bzRnd() * 6.283, q = v * (0.3 + bzRnd() * 0.7), c = Math.cos(a), w = Math.sin(a); bzPuff(x + c * 1.5, y + 0.4, z + w * 1.5, c * q * 0.6, q * (0.7 + bzRnd() * 0.5), w * q * 0.6, 0.35 + bzRnd() * 0.6, 1.5, BZ.mud.cols[i % 2], 1); }
}
function bzPuffFrame(dt) {
  const pm = bzr.puffMesh; let n = 0;
  for (const p of bzr.puffs) {
    if (p.life <= 0) continue;
    p.life -= dt; if (p.life <= 0) continue;
    p.vy -= BZ.gravity * p.g * dt; if (p.g < 1) { const k = Math.exp(-1.8 * dt); p.vx *= k; p.vy *= k; p.vz *= k; }
    p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.r += dt * 7;
    if (p.y < p.floor + 0.15) { p.y = p.floor + 0.15; p.vx = p.vy = p.vz = 0; }
    const k = p.s * Math.min(1, p.life * 3); bzE.set(p.r, p.r * 0.7, 0);
    pm.setMatrixAt(n, bzM.compose(bzV.set(p.x, p.y, p.z), bzQ.setFromEuler(bzE), bzW.set(k, k, k))); pm.setColorAt(n, bzC.setHex(p.c)); n++;
  }
  pm.count = n; pm.visible = n > 0 && bzr.on; if (n) { pm.instanceMatrix.needsUpdate = true; pm.instanceColor.needsUpdate = true; }
}
function bzPuffsOff() { for (const p of bzr.puffs) p.life = 0; bzr.puffMesh.count = 0; bzr.puffMesh.visible = false; }
function bzGone() {   // the bus he has just helped, away in a puff
  const B = bzr.bus; for (let i = 0; i < 16; i++) { const t = i * 2.4, k = 0.35 + (i % 4) * 0.2; bzPuff(B.x + Math.cos(t) * 8 * k, B.y + 1 + (i % 5) * 1.3, B.z + Math.sin(t) * 8 * k, Math.cos(t) * 5, 3, Math.sin(t) * 5, 2.6, 1.1, TUNE.palette.white, 0); }
}
function bzSquelch(big) { noiseBurst(big ? 0.7 : 0.35, big ? 240 : 320, big ? 0.5 : 0.28, 0); synthBlip("sine", big ? 70 : 90, big ? 320 : 170, big ? 0.55 : 0.3, 0.3, 0); }
function bzHonk() { for (const w of [0, 0.32]) { synthBlip("sawtooth", 311, 311, 0.24, 0.12, w); synthBlip("square", 392, 392, 0.24, 0.07, w); } }

// ---- the bus -------------------------------------------------------------------------------------------------------------------
function bzMudBus(s) { const B = bzr.bus; B.site = s; B.st = "mud"; B.off = 0; B.sunk = 1; B.shake = 0; B.hum = 0; B.wave = 1; B.rope = 0; }
function bzLook(who) { if (bzr.look !== who) document.documentElement.style.setProperty("--rsqBus", "#" + new THREE.Color(BZ_LOOK[who]()[0]).getHexString()); bzr.look = who; bzr.bus.bodies.forEach((b, i) => { b.visible = BZ_PARTS.who[i] === who; }); }
// its drawn place, its wheels and its solid, from where it is
function bzPose() {
  const B = bzr.bus, D = BZ.bus, G = B.g, t = state.gameT, x0 = B.x, z0 = B.z, ax = D.axle, own = B.st === "mud";
  if (own) { const q = bzAt(B.site, D.at + B.off, 0); B.x = q.x; B.z = q.z; B.h = B.site.h; }
  const fx = -Math.sin(B.h), fz = -Math.cos(B.h), foot = (k, y) => { const x = B.x + fx * ax * k, z = B.z + fz * ax * k; return own ? terrainEff(x, z) : monGround(x, z, y).y; };
  if (own || B.st === "tow" || B.st === "drive") { B.yF = foot(1, B.yF); B.yR = foot(-1, B.yR); }
  B.y = (B.yF + B.yR) / 2; B.pitch = Math.atan2(B.yF - B.yR, ax * 2);
  const mv = (B.x - x0) * fx + (B.z - z0) * fz; if (Math.abs(mv) < 3) B.spin += mv / D.wheel;
  G.position.set(B.x, B.y - D.sunk * B.sunk + B.hum * 0.05 * Math.sin(t * 40), B.z);
  G.rotation.set(B.pitch + B.sunk * D.nose * DEG + B.shake * 0.02 * Math.sin(t * 17), B.h, B.sunk * D.roll * DEG + B.shake * 0.05 * Math.sin(t * 13));
  G.updateMatrixWorld(true);
  bzE.set(-B.spin, 0, 0); bzQ.setFromEuler(bzE);
  for (let i = 0; i < 4; i++) B.wheels.setMatrixAt(i, bzM.compose(bzV.set((i % 2 ? 1 : -1) * (D.w / 2 - 0.35), D.wheel, i < 2 ? -ax : ax), bzQ, bzOne));
  B.wheels.instanceMatrix.needsUpdate = true;
  B.hands.forEach((q, i) => q.position.set(0, 0.2 * Math.sin(t * 9 + i * 2), 0.16 * Math.sin(t * 9 + i * 2) * B.wave));
  const o = bzr.solid.o3; o.c[0] = B.x; o.c[1] = B.y + D.h / 2; o.c[2] = B.z; o.u[0] = -fz; o.u[2] = fx; o.w[0] = fx; o.w[2] = fz; solidBound3(bzr.solid);
}
function bzEye(out) { return out.set(0, BZ.bus.eye, -BZ.bus.len / 2 - 1.0).applyMatrix4(bzr.bus.g.matrixWorld); }
// where the line leaves his truck (`dt`: where that will be drawn this frame -- the truck moves after the set-pieces)
function bzHitch(out, dt) {
  const fx = -Math.sin(state.heading), fz = -Math.cos(state.heading), v = (state.speed || 0) * (dt || 0) - BZ.hitch[0];
  return out.set(state.x + fx * v, state.y + BZ.hitch[1] + (mon.bounce || 0), state.z + fz * v);
}
// towed: its nose on the line's end, its back wheels following
function bzTow(dt) {
  const B = bzr.bus, D = BZ.bus, H = bzHitch(bzA, 0), hl = D.len / 2 + 1, fx = -Math.sin(B.h), fz = -Math.cos(B.h), rx = B.x - fx * D.axle, rz = B.z - fz * D.axle;
  B.rope += clamp(BZ.rope - B.rope, -BZ.reel * dt, BZ.reel * dt);
  let nx = B.x + fx * hl, nz = B.z + fz * hl; const dx = H.x - nx, dz = H.z - nz, d = Math.hypot(dx, dz);
  if (d > B.rope) { const k = 1 - B.rope / d; nx += dx * k; nz += dz * k; }
  B.h = Math.atan2(-(nx - rx), -(nz - rz)); B.x = nx + Math.sin(B.h) * hl; B.z = nz + Math.cos(B.h) * hl;
  B.sunk = Math.max(0, B.sunk - dt * 2);
}
// at the end: a curve out round his truck, on to the lane, to the stop
function bzRollStart(m) {
  const B = bzr.bus, s = m.site, E = BZ.end, lb = BZ.lane.b, P = [{ x: B.x, z: B.z }, { x: B.x - Math.sin(B.h) * 6, z: B.z - Math.cos(B.h) * 6 }, bzAt(s, E[0] - 10, lb), bzAt(s, E[0] + 4, lb)], raw = [];
  for (let i = 0; i <= 40; i++) { const u = i / 40, v = 1 - u, c = [v * v * v, 3 * v * v * u, 3 * v * u * u, u * u * u], q = { x: 0, z: 0 }; P.forEach((p, j) => { q.x += p.x * c[j]; q.z += p.z * c[j]; }); raw.push(q); }
  raw.push(bzAt(s, E[0] + BZ.stopA, lb));
  const R = bzEven(raw, 60); m.s.roll = { pts: R.pts, L: R.L, u: 0, v: 0 }; B.st = "drive";
}
function bzRoll(m, dt) {
  const B = bzr.bus, R = m.s.roll; if (!R) return;
  R.v += clamp((R.u > 0.8 ? Math.max(1.5, (1 - R.u) * R.L) : BZ.drive) - R.v, -9 * dt, 5 * dt);
  R.u = Math.min(1, R.u + R.v * dt / R.L);
  const n = R.pts.length - 1, q = R.u * n, i = Math.min(n - 1, Math.floor(q)), k = q - i, a = R.pts[i], b = R.pts[i + 1], c = R.pts[Math.min(n, i + 2)], hd = (p, w) => Math.atan2(-(w.x - p.x), -(w.z - p.z)), h = hd(a, b);
  B.x = a.x + (b.x - a.x) * k; B.z = a.z + (b.z - a.z) * k; B.h = c === b ? h : h + wrapPi(hd(b, c) - h) * k; B.hum = 1;
  if (R.u >= 1) B.st = "stop";
}
// a line of points as n + 1 evenly spaced ones, and its length
function bzEven(P, n) {
  let L = 0; const acc = [0], pts = []; for (let i = 1; i < P.length; i++) acc.push(L += Math.hypot(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z));
  for (let i = 0, j = 1; i <= n; i++) { const w = L * i / n; while (j < P.length - 1 && acc[j] < w) j++; const k = (w - acc[j - 1]) / Math.max(1e-6, acc[j] - acc[j - 1]); pts.push({ x: P[j - 1].x + (P[j].x - P[j - 1].x) * k, z: P[j - 1].z + (P[j].z - P[j - 1].z) * k }); }
  return { pts, L };
}

// ---- every frame he is in the truck, a rescue or not --------------------------------------------------------------------------
function bzWorld(on) {
  const was = bzr.on; bzr.on = on && bzr.built;
  if (!bzr.built) return;
  const B = bzr.bus, dt = 1 / 60;
  if (!bzr.on) {   // out of the truck, or a rescue wiped away by the picker or the house: nothing of it anywhere
    bzHide(); bzPuffsOff(); B.g.visible = false; for (const s of bzr.sites) { s.ground.visible = s.shelter.visible = false; if (s.decor) s.decor.visible = false; }
    bzMudBus(bzr.sites[0]); bzr.tow = 0; bzr.armed = true;
    return;
  }
  if (!was && !bzr.bare) vkQuiet(0, () => updateScenery(state.x, state.z, true));   // (its ground bare: the trees and houses asked again, bzCovers -- only if they were last asked out of the truck, never for the cards alone)
  let near = null, nd = Infinity;
  for (const s of bzr.sites) { const d = Math.hypot(s.x - state.x, s.z - state.z); s.ground.visible = s.shelter.visible = d < BZ.draw; if (s.decor) s.decor.visible = d < BZ.draw; if (d < nd) { nd = d; near = s; } }
  if (!rsq.m && !rsq.after) {
    // (v286) far from him it stands where the next mission is, looking as that one's does; one he can see stays as it is
    const far = Math.hypot(B.x - state.x, B.z - state.z);
    if (B.st !== "mud" ? far > BZ.gone : far > BZ.stay || !was) {
      const D = (s) => Math.hypot(s.x - state.x, s.z - state.z), w = deckPeek("bus.where", BZ_WHERE, q => bzr.sites.some(s => s.where === q && D(s) < BZ.call && (D(s) > BZ.stay || !was)));
      const to = w ? bzr.sites.filter(s => s.where === w && (D(s) > BZ.stay || !was)).sort((a, b) => D(a) - D(b))[0] : near; if (B.st !== "mud" || B.site !== to) bzMudBus(to); bzLook(deckHand("bus").who);
    }
    nd = Math.hypot(B.site.x - state.x, B.site.z - state.z);
    if (B.st === "mud") { B.off *= 0.98; B.shake = 0; B.sunk = Math.min(1, B.sunk + dt); }   // (left half pulled: it settles back)
    B.hum = 0; bzPose();
    // he has come to the bus by himself: the radio calls now, not in a minute
    if (nd > BZ.armR * 1.3) bzr.armed = true;
    if (nd < BZ.armR && bzr.armed && state.touching && rsq.wait > 1) { bzr.armed = false; rsq.wait = 1; }
    bzr.tow = Math.max(0, bzr.tow - dt / BZ.towCam.t); bzr.rev = 0;
  }
  if ((rsq.m || rsq.after || { def: BZ_DEF }).def !== BZ_DEF) bzr.tow = Math.max(0, bzr.tow - dt / BZ.towCam.t);   // (v294: another mission begun with the bus on the line: the camera comes back)
  B.g.visible = Math.hypot(B.x - state.x, B.z - state.z) < BZ.draw;
  // his wheels in the mud: clods
  if (!state.exploding && Math.abs(state.speed) > 2 && !mon.air && bzMud(state.x, state.z)) {
    bzr.spitT -= dt; if (bzr.spitT <= 0) { bzr.spitT = 0.1; const fx = -Math.sin(state.heading), fz = -Math.cos(state.heading), k = bzRnd() < 0.5 ? -4 : 4; bzSplat(state.x - fx * 4 - fz * k, state.z - fz * 4 + fx * k, 3, 7); }
    bzr.squT -= dt; if (bzr.squT <= 0) { bzr.squT = 0.9; bzSquelch(false); }
  }
  bzPuffFrame(dt);
}
// a rescue over: its own things away. The bus stays where it is (bzWorld puts it back in the mud once he is far)
function bzHide() {
  if (!bzr.built) return;
  rpHide();
  const G = bzr.kit, B = bzr.bus; for (const q of [G.winch, G.rope, G.hook, G.lock, G.box, ...G.mats, ...bzr.folk]) q.visible = false;
  if (B.st !== "mud") B.st = "loose";
  bzr.auto = null; bzr.rev = 0;
}

// ---- the truck, sent places (the kit's def doors) ---------------------------------------------------------------------------------
function bzSend(p, v, kind, max) { bzr.auto = { p, v, kind, t: 0, max: max || 0, best: Infinity, stall: 0 }; }
function bzGo(p) { bzSend(p, bzr.bus.st === "tow" ? BZ.towV : BZ.goV, "go"); bzr.auto.via = bzWay(p); }
// HIS WAY ROUND THE BUS. One standing in his way (never the one behind him on the line) is gone round, by its corners: the shortest clear way
function bzBusD(x, z) { const B = bzr.bus, D = BZ.bus, dx = x - B.x, dz = z - B.z, c = Math.cos(B.h), s = Math.sin(B.h); const d = Math.hypot(Math.max(0, Math.abs(dx * c - dz * s) - D.w / 2), Math.max(0, Math.abs(dx * s + dz * c) - D.len / 2)); return typeof ttBoxD === "function" ? Math.min(ttr.noBus ? Infinity : d, ttBoxD(x, z)) : d; }
function bzKeepOff(n, at) {   // is every one of n points on the way (at(0..1)) clear of it? (from beside it: never nearer than he is)
  if (bzr.bus.st === "tow") return true;
  const a = at(0), r = Math.min(MON.hullR + BZ.pass, bzBusD(a.x, a.z) - 0.2); for (let i = 1; i <= n; i++) { const q = at(i / n); if (bzBusD(q.x, q.z) < r) return false; } return true;
}
function bzSegOk(a, b) {   // the same along a straight line, every 2 m: but where it is `d` m clear, the next points nearer than that are clear too, and are not asked (v294)
  if (bzr.bus.st === "tow") return true;
  const L = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(2, Math.ceil(L / 2)), r = Math.min(MON.hullR + BZ.pass, bzBusD(a.x, a.z) - 0.2);
  for (let i = 1; i <= n;) { const d = bzBusD(a.x + (b.x - a.x) * i / n, a.z + (b.z - a.z) * i / n); if (d < r) return false; i += Math.max(1, Math.floor((d - r) * n / Math.max(1e-6, L))); }
  return true;
}
function bzWay(p) {
  if (bzSegOk(state, p)) return [];
  const B = bzr.bus, m = MON.hullR + BZ.pass * 2, c = Math.cos(B.h), s = Math.sin(B.h), C = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const a = i * (BZ.bus.w / 2 + m), b = j * (BZ.bus.len / 2 + m); return { x: B.x + a * c + b * s, z: B.z - a * s + b * c }; }).concat(typeof ttCorners === "function" ? ttCorners(m) : []), D = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  let best = [], bl = Infinity;
  for (const q of C) if (bzSegOk(state, q)) for (const w of [null, ...C]) {
    if (w === q || (w && !bzSegOk(q, w)) || !bzSegOk(w || q, p)) continue;
    const L = D(state, q) + (w ? D(q, w) : 0) + D(w || q, p); if (L < bl) { bl = L; best = w ? [q, w] : [q]; }
  }
  return best;
}
function bzGlideOk(m, p) { if (Math.hypot(p.x - state.x, p.z - state.z) < BZ.near * 2) return true; const g = bzGlide(m, p); return bzKeepOff(24, g.path); }
function bzGoing(p) { return !!bzr.auto && bzr.auto.kind === "go" && bzr.auto.p === p; }
function bzSteered() { return (state.touching && !rsqOwns() && !menuOpen()) || (!!bzr.auto && bzr.auto.kind === "flee"); }
function bzStill() { bzr.auto = null; state.speed = 0; }
function bzPut(x, y, z, h) {
  mon.wheelSpin += ((x - state.x) * -Math.sin(state.heading) + (z - state.z) * -Math.cos(state.heading)) / (1.75 * MON.scale);
  state.x = x; state.z = z; state.heading = h; state.speed = 0; mon.air = false; mon.vy = 0;
  state.y = mon.groundPrev = monGround(x, z, state.y).y;
}
function bzStation(m) {
  const s = m.site, end = m.k.i >= 7, q = end ? bzAt(s, BZ.end[0], BZ.end[1]) : bzAt(s, BZ.at + m.s.a, 0);
  return { x: q.x, y: terrainEff(q.x, q.z), z: q.z, h: s.h };
}
// on to the spot as a truck does it: a curve that ends straight, its nose round first -- backing in when it comes from ahead
function bzGlide(m, p) {
  const fx = -Math.sin(p.h), fz = -Math.cos(p.h), x0 = state.x, z0 = state.z, h0 = state.heading, d = Math.hypot(p.x - x0, p.z - z0), ahead = (x0 - p.x) * fx + (z0 - p.z) * fz > 0 ? 1 : -1, w = ahead * Math.min(d * 0.6, 16), cx = p.x + fx * w, cz = p.z + fz * w;
  m.s.beep = ahead > 0 && d > 8;
  return { T: clamp(d / BZ.back.v, BZ.back.t[0], BZ.back.t[1]), path(e) { const v = 1 - e; return { x: v * v * x0 + 2 * v * e * cx + e * e * p.x, y: p.y, z: v * v * z0 + 2 * v * e * cz + e * e * p.z, h: h0 + wrapPi(p.h - h0) * smoothstep(0, 0.6, e) }; } };
}
// can he be sent straight along these points: no water, no tower, no motorway, not over the arena
const bzNearBy = [];
function bzSolidsBy(a, b) {   // the solids whose boxes are by this leg (asked once a leg: solidCol walks every one there is, for every point)
  const r = MON.hullR + 3, x0 = Math.min(a.x, b.x) - r, x1 = Math.max(a.x, b.x) + r, z0 = Math.min(a.z, b.z) - r, z1 = Math.max(a.z, b.z) + r; bzNearBy.length = 0;
  forEachSolid(q => { const p = r + (q.pad || 0); if (q.x + q.hw > x0 - p && q.x - q.hw < x1 + p && q.z + q.hd > z0 - p && q.z - q.hd < z1 + p) bzNearBy.push(q.x - q.hw - p, q.x + q.hw + p, q.z - q.hd - p, q.z + q.hd + p); });
}
function bzByOne(x, z) { for (let i = 0; i < bzNearBy.length; i += 4) if (x > bzNearBy[i] && x < bzNearBy[i + 1] && z > bzNearBy[i + 2] && z < bzNearBy[i + 3]) return true; return false; }
function bzClear(P, out) {   // (`out`: the leg that takes him out of the arena)
  for (let i = 0; i + 1 < P.length; i++) {
    const a = P[i], b = P[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / BZ.look)); bzSolidsBy(a, b);
    for (let j = i ? 1 : 0; j <= n; j++) {
      const x = a.x + (b.x - a.x) * j / n, z = a.z + (b.z - a.z) * j / n, y = terrainEff(x, z);
      if (y < seaLevelAt(x, z) + 0.5 || (!out && mtCovers(x, z, -10))) return false;
      if (highway.built && Math.abs(hwyNearest(x, z).lateral) < highway.halfW + 4) return false;
      if (bzByOne(x, z) && solidCol(x, z, y + MON.step, y + MON.hullH, MON.hullR + 2, SOLID.CAR, q => q === bzr.solid || monCanCrush(q) || (typeof ttr !== "undefined" && ttr.built && ttr.sol.includes(q)))) return false;   // (v294: the train goes at any call)
    }
  }
  return true;
}
// the bends of his way to the mud: straight to the spot ahead of the bus, round its side if the bus is between
function bzBends(s, p) {
  p = p || state; const q = bzLoc(s, p.x, p.z), P = [{ x: p.x, z: p.z }], A = BZ.from, k = q.b >= 0 ? 1 : -1;
  if (q.a < BZ.mud.a) { const u = clamp(-q.a / Math.max(1, A[0] - q.a), 0, 1), b = q.b + (A[1] - q.b) * u; if (Math.abs(b) < BZ.round) P.push(bzAt(s, 6, k * BZ.round)); }
  P.push(bzAt(s, A[0], A[1])); return P;
}
// the same, or round the arena (its corners, `round` m off it) if that is not clear; null: no way there. P.via: hoops at its bends too
// `bends(s, from)`: the last stretch, from him or a corner to the place (the bus's; or the train's, ttRoute, which may find none)
function bzSide(q) { return highway.built && hwyNearest(q.x, q.z).lateral < 0 ? -1 : 1; }
function bzRoute(s, bends) {
  bends = bends || bzBends;
  if (bzSide(s) !== bzSide(state)) return null;   // (across the motorway: never)
  const P = bends(s); if (P && bzClear(P)) return P;
  if (!mtruck.path.length) return null;
  const T = MTRUCK, R = 20 + BZ.round, X = [-T.loopR - R, mtruck.legLen + T.loopR + R], Y = [-R, 2 * T.loopR + R], at = (a, b) => ({ x: T.n[0] + mtruck.dirX * a + mtruck.west.x * b, z: T.n[1] + mtruck.dirZ * a + mtruck.west.z * b }), D = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const C = [at(X[0], Y[0]), at(X[1], Y[0]), at(X[1], Y[1]), at(X[0], Y[1])], me = { x: state.x, z: state.z }, rx = me.x - T.n[0], rz = me.z - T.n[1], a = rx * mtruck.dirX + rz * mtruck.dirZ, b = rx * mtruck.west.x + rz * mtruck.west.z;
  const from = mtCovers(me.x, me.z, -10) ? [at(X[0], b), at(X[1], b), at(a, Y[0]), at(a, Y[1])].sort((p, q) => D(me, p) - D(me, q)).filter(p => bzClear([me, p], true)).slice(0, 1) : [me], ok = (p, q) => { const i = C.indexOf(p), j = C.indexOf(q), k = (i < 0 ? p.x + "," + p.z : i) + ">" + j, M = i < 0 ? mine : bzr.legs; if (!M.has(k)) M.set(k, bzClear([p, q])); return M.get(k); }, mine = new Map();
  const last = (w) => { const i = C.indexOf(w.q[w.q.length - 1]), k = i + ">" + s.x + "," + s.z; if (i < 0) return bzClear(w.B); if (!bzr.legs.has(k)) bzr.legs.set(k, bzClear(w.B)); return bzr.legs.get(k); };   // (the legs between its corners and the places stay as they are: asked once)
  const L = []; for (const e of from) { L.push([e]); for (let i = 0; i < 4; i++) for (const d of [1, 3]) for (let n = 1; n < 4; n++) L.push([e, ...Array.from({ length: n }, (_, j) => C[(i + d * j) % 4])]); }
  const to = new Map(), end = (p) => { const i = C.indexOf(p), M = i < 0 ? to : bzr.legs, k = i < 0 ? p : "b" + i + ">" + s.x + "," + s.z; if (!M.has(k)) M.set(k, bends(s, p)); return M.get(k); };
  const W = L.map(q => { const B = end(q[q.length - 1]); if (!B) return null; const all = q.concat(B.slice(1)); let l = 0; for (let i = 1; i < all.length; i++) l += D(all[i - 1], all[i]); return { q, B, all, l }; }).filter(Boolean).sort((p, q) => p.l - q.l);
  for (const w of W) if (last(w) && w.q.every((p, i) => !i || ok(w.q[i - 1], p))) { const O = from[0] === me ? w.all : [me, ...w.all]; O.via = true; return O; }
  return null;
}
function bzHoop(p, last) { return { x: p.x, z: p.z, y: terrainEff(p.x, p.z) + BZ.hoopY, last }; }
function bzHoops(P) {   // hoops along those bends, evenly
  if (P.via) {   // (one at every bend, so that his way from hoop to hoop is the clear one)
    const len = P.slice(1).map((p, i) => Math.hypot(p.x - P[i].x, p.z - P[i].z)); let leg = BZ.leg, n; do { n = len.map(l => Math.max(1, Math.round(l / leg))); leg *= 1.1; } while (n.reduce((p, q) => p + q) > RSQ.hoop.max && leg < 5000);
    const out = []; n.forEach((k, i) => { for (let j = 1; j <= k; j++) out.push({ x: P[i].x + (P[i + 1].x - P[i].x) * j / k, z: P[i].z + (P[i + 1].z - P[i].z) * j / k }); }); const H = out.map((p, i) => bzHoop(p, i === out.length - 1)); H.round = true; return H;
  }
  const L = bzEven(P, 1).L, n = clamp(Math.round(L / BZ.leg), 1, RSQ.hoop.max);
  return bzEven(P, n).pts.slice(1).map((p, i) => bzHoop(p, i === n - 1));
}

// ---- the pictures of the ten steps --------------------------------------------------------------------------------------------------
const BZ_I = (d) => `<svg viewBox="0 0 40 40"><g fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="3">${d}</g></svg>`;
const BZ_BUS = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-14 -7 H10 Q14 -7 14 -1 V7 H-14 Z" fill="var(--rsqBus,#ffd23e)" stroke="none"/><path d="M-10 -3 H-6 M-2 -3 H2 M6 -3 H9" stroke="#1f2328" stroke-width="4"/><circle cx="-8" cy="8" r="3.4" fill="#1f2328" stroke="#f2f4f7" stroke-width="1.6"/><circle cx="8" cy="8" r="3.4" fill="#1f2328" stroke="#f2f4f7" stroke-width="1.6"/></g>`;
const BZ_TRUCK = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-11 -4 H-3 L0 -10 H7 L8 -4 H11 V2 H-11 Z" fill="#3f6fe0" stroke="none"/><circle cx="-7" cy="6" r="6" fill="#1f2328" stroke="#ffd23e" stroke-width="2"/><circle cx="7" cy="6" r="6" fill="#1f2328" stroke="#ffd23e" stroke-width="2"/></g>`;
const BZ_MUD = `<path d="M2 35 Q8 27 14 33 Q20 27 26 33 Q32 27 38 35 Z" fill="#8a5a38" stroke="none"/>`;
const BZ_HK = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M0 -20 V-13" stroke="#f2f4f7" stroke-width="3.4"/><circle cx="0" cy="-8.5" r="4" stroke="#ffd23e" stroke-width="3.6"/><path d="M0 -4 V-1 C0 2 8 3 8 9.5 A8.5 8.5 0 0 1 -8.8 10.5 L-9.5 5" stroke="#ffd23e" stroke-width="5.4"/><path d="M-9 4.5 L-1.5 0.5" stroke="#e0483e" stroke-width="2.8"/></g>`;   // a crane's hook: on its line, a closed eye, thick, its red catch shut
const BZ_ICON = {
  go: BZ_I(BZ_BUS(22, 23, 0.85) + BZ_MUD + `<circle cx="9" cy="10" r="6.5" stroke="#ffd23e"/>`),
  back: BZ_I(BZ_TRUCK(24, 17, 0.95) + `<path d="M34 34 H8 M14 29 L8 34 L14 39" stroke="#5ff1ff"/>`),
  line: BZ_I(`<circle cx="9" cy="11" r="6" fill="#e0483e" stroke="#c9ced6"/><path d="M14 11 H28 V14" stroke="#f2f4f7"/>` + BZ_HK(28, 26, 0.72)),
  hook: BZ_I(BZ_HK(12, 20, 1) + `<path d="M24 10 H34 M30 5 L35 10 L30 15" stroke="#5ff1ff"/><circle cx="32" cy="28" r="5" stroke="#e0483e" stroke-width="4"/>`),
  lock: BZ_I(`<rect x="9" y="18" width="22" height="16" rx="4" fill="#36c46a" stroke="none"/><path d="M14 18 V12 A6 6 0 0 1 26 12 V18" stroke="#f2f4f7" stroke-width="4"/><path d="M15 26 L19 30 L26 22" stroke="#f2f4f7"/>`),
  mats: BZ_I(`<circle cx="20" cy="15" r="10" fill="#1f2328" stroke="#f2f4f7"/><path d="M5 32 H35" stroke="#ff7a1a" stroke-width="7"/><path d="M12 32 H13 M20 32 H21 M28 32 H29" stroke="#1f2328" stroke-width="5"/>`),
  pull: BZ_I(BZ_BUS(14, 18, 0.7) + BZ_MUD + `<path d="M26 14 H37 M32 8 L38 14 L32 20" stroke="#ffd23e" stroke-width="4"/>`),
  tow: BZ_I(BZ_BUS(10, 25, 0.55) + BZ_TRUCK(30, 24, 0.6) + `<path d="M17 27 H23" stroke="#f2f4f7"/><circle cx="20" cy="9" r="6" stroke="#ffd23e"/>`),
  free: BZ_I(BZ_HK(13, 20, 1) + `<path d="M31 32 V13 M25 19 L31 12 L37 19" stroke="#36c46a" stroke-width="4"/>`),
  honk: BZ_I(BZ_BUS(16, 24, 0.95) + `<path d="M31 14 L36 10 M33 20 H39 M26 11 L28 5" stroke="#5ff1ff"/>`),
};

// ---- the ten steps ------------------------------------------------------------------------------------------------------------------
const bzP3 = (s, a, b, up) => { const q = bzAt(s, a, b); return new THREE.Vector3(q.x, terrainEff(q.x, q.z) + (up || 0), q.z); };
// the hook on its line: from the truck out to `out` (step 3); then where he has carried it from the eye (`ha` m along, `hy` up)
function bzHook(m, line, out) {
  const S = m.s, O = BZ.out; bzEye(bzB);
  if (S.eyeOn) return out.copy(bzB);
  if (line >= 1) return out.copy(bzB).addScaledVector(m.site.f, S.ha).setY(bzB.y + S.hy);
  bzHitch(bzA, 0); out.copy(bzB).addScaledVector(m.site.f, O[0]).setY(bzB.y + O[1]).lerp(bzA, 1 - line); out.y -= Math.sin(line * Math.PI) * 0.5;
  return out;
}
function bzAxis(p, q) { const a = rsqPx(p, 0), b = rsqPx(q, 0), dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy); return { ux: len ? dx / len : 1, uy: len ? dy / len : 0, len, off: a.off || b.off }; }
const bzGap = (p, q) => { const a = rsqPx(p, 0), b = rsqPx(q, 0); return Math.hypot(a.x - b.x, a.y - b.y); };
// his finger's move carried into the world along two lines (u, v) from the point p: metres along each
function bzCarry(g, p, u, v) {
  const K = mkCarryKeep(p, g.dx, g.dy), J = mkMapping(bzJ, mkMapA.copy(p), mkMapB.copy(p).add(u), mkMapC.copy(p).add(v)), det = J[0] * J[3] - J[1] * J[2], X = K.dx, Y = -K.dy;
  return Math.abs(det) < 1e-6 ? { u: 0, v: 0 } : { u: (J[3] * X - J[1] * Y) / det, v: (-J[2] * X + J[0] * Y) / det };
}
const bzPull = (at, to, dur) => ({   // a pull along a line on the screen: its track, its ghost hand
  cue(m, ts) { const ax = bzAxis(at(m), to(m)); return ax.off ? null : mkCueAlong(ts[0], ax, ax.len, true); },
  ghost(m) { const t = this.targets(m)[0], ax = bzAxis(at(m), to(m)), L = Math.max(60, ax.len); return { kind: "pull", x: t.x, y: t.y, tx: t.x + ax.ux * L, ty: t.y + ax.uy * L, dur }; },
});
const bzMatAt = (m, i) => { const q = m.s.mats[i]; return bzP3(m.site, q.a, q.b, BZ.mat.up); };
const bzSeat = (m, i) => bzP3(m.site, BZ.mat.seat[i][0], BZ.mat.seat[i][1], BZ.mat.up);
const bzMatI = (m) => m.s.mats[0].in ? 1 : 0;
const bzBusMid = () => bzV.set(0, 3.4, 0).applyMatrix4(bzr.bus.g.matrixWorld);
const bzTruckMid = () => bzW.set(state.x, state.y + 4.6, state.z);
const bzPullTo = (m) => bzP3(m.site, BZ.at + BZ.pullA, 0, 4.6);
const bzLineAt = (m) => bzHook(m, m.s.line, bzH), bzLineTo = (m) => bzHook(m, 0.9999, bzW);
const bzTapRow = (key, at, r, set, more) => rsqStationRow(Object.assign({
  key, icon: BZ_ICON[key], gesture: "tap", pay: BZ.pay[key], targets: (m) => [rsqPx(at(m), r)], cue: (m, ts) => mkCueTap(m, ts), ghost(m) { return rsqTapGhost(m, this.targets(m)); },
  frame(m, g) { if (mkTap(m.k, g, this.targets(m)) < 0) return false; m.s[set] = true; return true; }, assist(m) { m.s[set] = true; }, done: (m) => m.s[set],
}, more));
const BZ_ROWS = [
  rsqWayRow({ key: "go", icon: BZ_ICON.go, pay: BZ.pay.go, pts: (m) => bzHoops((m.site.way && Math.hypot(m.site.way[0].x - state.x, m.site.way[0].z - state.z) < 2 && m.site.way) || bzBends(m.site)) }),
  rsqStationRow({ key: "back", icon: BZ_ICON.back, gesture: "tap", pay: BZ.pay.back, targets: () => RSQ_NONE, cue: () => null, ghost: () => null, frame: () => true, assist() {}, done: (m) => m.on && rsq.camU >= 1 }),
  rsqStationRow(Object.assign({ key: "line", icon: BZ_ICON.line, gesture: "drag", pay: BZ.pay.line, targets: (m) => [rsqPx(bzLineAt(m), BZ.touch)],
    frame(m, g, dt) { if (!mkAlongStick(g, bzAxis(bzHook(m, 0, bzH), bzLineTo(m)))) return false; m.s.line = Math.min(1, m.s.line + dt / BZ.lineT); bzClick(m, dt); return true; },
    assist(m, dt) { m.s.line = Math.min(1, m.s.line + dt / BZ.assist); }, done: (m) => m.s.line >= 1, onDone() { thunk(); } }, bzPull(bzLineAt, bzLineTo, 2))),
  rsqStationRow({ key: "hook", icon: BZ_ICON.hook, gesture: "drag", pay: BZ.pay.hook,
    targets: (m) => [rsqPx(bzHook(m, 1, bzH), BZ.touch)],
    cue: (m, ts) => ({ kind: "to", handle: ts[0], socket: rsqPx(bzEye(bzB), 0), ring: true }),
    ghost(m) { const a = this.targets(m)[0], b = rsqPx(bzEye(bzB), 0); return { kind: "drag", x: a.x, y: a.y, tx: b.x, ty: b.y }; },
    frame(m, g) {
      const S = m.s, px = () => bzGap(bzHook(m, 1, bzH), bzEye(bzB));
      if (g.up && px() < BZ.dropHook) { S.hk = true; return true; }
      if (!g.touch || g.down || !(g.dx || g.dy)) return false;
      const was = px(), d = bzCarry(g, bzHook(m, 1, bzH), bzA.copy(m.site.f), bzUp); S.ha = clamp(S.ha + d.u, -1, BZ.out[0] * 1.5); S.hy = clamp(S.hy + d.v, -1.2, 5);
      const now = px(); if (now < BZ.snap) S.hk = true; return now < was;
    },
    assist(m, dt) { const S = m.s, k = Math.hypot(S.ha, S.hy), q = Math.min(1, BZ.out[0] / BZ.assist * dt / Math.max(1e-3, k)); S.ha -= S.ha * q; S.hy -= S.hy * q; if (k < 0.3) S.hk = true; },
    done: (m) => m.s.hk, onDone(m) { m.s.snap = { a: m.s.ha, y: m.s.hy, t: 0 }; synthBlip("square", 1500, 900, 0.06, 0.14, 0); } }),
  bzTapRow("lock", () => bzEye(bzB), BZ.touchBig, "lock", { onDone() { synthBlip("square", 1900, 700, 0.06, 0.18, 0); thunk(); } }),
  rsqStationRow({ key: "mats", icon: BZ_ICON.mats, gesture: "drag", pay: BZ.pay.mats,
    targets: (m) => [rsqPx(bzMatAt(m, bzMatI(m)), BZ.touch)],
    cue(m, ts) { const i = bzMatI(m), p = bzSeat(m, i); return { kind: "to", handle: ts[0], socket: rsqPx(p, 0), ring: true, shape: mkSeatAt(bzr.kit.mats[i].geometry, p, bzQ.setFromAxisAngle(bzUp, m.site.h), 1), bright: true }; },
    ghost(m) { const i = bzMatI(m), a = this.targets(m)[0], b = rsqPx(bzSeat(m, i), 0); return { kind: "drag", x: a.x, y: a.y, tx: b.x, ty: b.y }; },
    frame(m, g) {
      const i = bzMatI(m), q = m.s.mats[i], px = () => bzGap(bzMatAt(m, i), bzSeat(m, i));
      if (g.down) q.held = true;   // (a finger still down from the first mat is not the second's)
      if (g.up) { const ok = q.held && px() < BZ.drop; q.held = false; if (ok) bzMatIn(m, i); return ok; }
      if (!g.touch || g.down || !q.held || !(g.dx || g.dy)) return false;
      const was = px(), d = bzCarry(g, bzMatAt(m, i), bzA.copy(m.site.f), bzB.copy(m.site.r)); q.a += d.u; q.b += d.v;
      const now = px(); if (now < BZ.snap) bzMatIn(m, i); return now < was;
    },
    assist(m, dt) { const i = bzMatI(m), q = m.s.mats[i], s = BZ.mat.seat[i], da = s[0] - q.a, db = s[1] - q.b, d = Math.hypot(da, db), k = Math.min(1, BZ.mat.v * dt / Math.max(1e-3, d)); q.a += da * k; q.b += db * k; if (d < 0.4) bzMatIn(m, i); },
    done: (m) => m.s.mats[1].in }),
  // the pull: three heaves, the bus rocking higher each time; one held pull does all three
  rsqStationRow(Object.assign({ key: "pull", icon: BZ_ICON.pull, gesture: "drag", pay: BZ.pay.pull, targets: () => [rsqPx(bzTruckMid(), BZ.touchBig)],
    // (the truck's own burst is a push up: that pulls as well)
    frame(m, g, dt) { const on = mkAlongStick(g, bzAxis(bzTruckMid(), bzPullTo(m))) > 0 || (g.touch && g.pitch > BZ.burst); if (on) bzHeave(m, dt, 1); return on; },
    assist(m, dt) { bzHeave(m, dt, BZ.help); }, done: (m) => m.s.n >= BZ.heaves,
    onDone(m) { m.s.pop = 0; bzSquelch(true); fanfare(); for (const a of [-7, 0, 6]) { const p = bzAt(m.site, a, 3); bzSplat(p.x, p.z, 20, 16); } } }, bzPull(bzTruckMid, bzPullTo, 2.5))),
  rsqWayRow({ key: "tow", icon: BZ_ICON.tow, pay: BZ.pay.tow,
    enter(m) { const B = bzr.bus, e = bzEye(bzB), H = bzHitch(bzA, 0); if (B.st === "mud") { B.st = "tow"; B.rope = Math.hypot(H.x - e.x, H.z - e.z); } rsqStationOff(m); },
    onDone(m) { rsqStationGo(m); },   // (through the last hoop: on to the spot beside the road by itself)
    pts: (m) => BZ.towWay.map((q) => bzHoop(bzAt(m.site, q[0], q[1]), false)) }),
  bzTapRow("free", () => bzEye(bzB), BZ.touchBig, "off", { onDone() { synthBlip("square", 700, 1900, 0.08, 0.16, 0); } }),
  bzTapRow("honk", bzBusMid, BZ.touchBus, "wake", {
    onDone(m) { m.payShot = true; for (const w of [0, 0.35, 0.7]) noiseBurst(0.22, 130, 0.35, w); synthBlip("sawtooth", 45, 95, 0.9, 0.14, 0.9); },
    payFrame(m) { const t = m.k.payT, S = m.s; for (const b of BZ.show) if (S.beat < b[0] && t >= b[0]) { S.beat = b[0]; for (const w of b[1]) bzShow(m, w); } } }),
];
function bzMatIn(m, i) { const q = m.s.mats[i], w = BZ.mat.seat[i]; if (q.in) return; q.in = true; q.a0 = q.a; q.b0 = q.b; q.t = 0; const p = bzAt(m.site, w[0], w[1]); bzSplat(p.x, p.z, 7, 6); bzSquelch(false); }
function bzClick(m, dt) { m.s.ckT -= dt; if (m.s.ckT <= 0) { m.s.ckT = 0.14; synthBlip("square", 420, 380, 0.03, 0.07, 0); } }
function bzHeave(m, dt, k) {   // one frame of heaving at k of his own strength
  const S = m.s, side = () => bzRnd() < 0.5 ? -1 : 1; S.pullT = 0.12;
  if (S.rest > 0) { S.rest -= dt; return; }
  S.u += k * dt / BZ.heaveT;
  S.spT -= dt; if (S.spT <= 0) { S.spT = 0.09; const p = bzAt(m.site, BZ.at + S.a - 5, 4 * side()), q = bzAt(m.site, BZ.bus.at + BZ.bus.axle * side(), 3.4); bzSplat(p.x, p.z, 2, 8); bzSplat(q.x, q.z, 3, 7 + S.n * 2); }
  if (S.u >= 1) { S.u = 0; S.n++; S.rest = BZ.rest; if (S.n < BZ.heaves) { bzSquelch(false); const p = bzAt(m.site, 0, 3); bzSplat(p.x, p.z, 10, 10); } }
}
function bzShow(m, w) {
  if (w === "honk") bzHonk(); else if (w === "cheer") cheer(); else if (w === "fanfare") fanfare(); else if (w === "roll") bzRollStart(m); else if (w === "party") m.s.party = BZ.partyT;
}

// ---- drawn every frame of a rescue ------------------------------------------------------------------------------------------------------
function bzFinger(m) {
  const k = m.k, live = m === rsq.m, key = live ? k.rows[k.i].key : "", doing = live && k.phase === "do", T = rsq.touch;
  // the finger that wants the wheel back: held, dragged well off the ring, and nothing coming of it
  if (doing && m.on && rsq.own && state.touching && T && T.far && T.moved > BZ.takePx && k.idle > BZ.takeT && m.t - T.t > BZ.takeT) { rsq.own = false; rsq.touch = null; rsqLog("takes the wheel"); }
  // a finger kept down on a hoop goes on to the next (finger down = drive)
  if (doing && m.way && m.way.key === key && m.way.i < m.way.pts.length && rsq.own && state.touching && !bzr.auto) bzGo(m.way.pts[m.way.i]);
}
// the winch on his truck, and its line out to the hook at H
function bzRopeTo(H, dt) {
  const G = bzr.kit; bzHitch(bzA, dt); G.winch.position.set(bzA.x, bzA.y - 0.6, bzA.z); G.winch.rotation.y = state.heading;
  G.hook.position.copy(H); G.hook.rotation.y = state.heading + Math.PI / 2;
  bzV.subVectors(bzA, H); const L = Math.max(0.05, bzV.length()); G.rope.position.copy(H); G.rope.scale.set(1, L, 1); G.rope.quaternion.setFromUnitVectors(bzUp, bzV.multiplyScalar(1 / L));
}
function bzFrame(m, dt) {
  const S = m.s, s = m.site, k = m.k, G = bzr.kit, B = bzr.bus, live = m === rsq.m, i = live ? k.i : k.rows.length;
  bzFinger(m);
  // the pull: the truck and the bus, together
  S.pullT = Math.max(0, S.pullT - dt); const pulling = S.pullT > 0;
  if (B.st === "mud") {
    if (S.pop >= 0) { S.pop += dt; const u = 1 - Math.pow(1 - clamp(S.pop / BZ.popT, 0, 1), 3); S.a = S.a0 + (BZ.popA - S.a0) * u; B.sunk = Math.min(B.sunk, 1 - u); B.shake = 1 - u; }
    else if (i === 6) { const want = S.n * BZ.heaveA[0] + BZ.heaveA[1] * smoothstep(0, 1, S.u); S.a += (want - S.a) * (1 - Math.exp(-(pulling ? 9 : 4) * dt)); S.a0 = S.a; B.sunk = 1 - 0.16 * S.n - 0.1 * S.u; B.shake += ((pulling ? 1 : 0) - B.shake) * (1 - Math.exp(-6 * dt)); }
    B.off = S.a;
  }
  bzr.rev = pulling ? 0.75 : S.pop >= 0 && S.pop < 0.8 ? 0.9 : m.gl ? 0.2 : 0;
  if (B.st === "tow") {
    bzTow(dt);
    // (on the spot at the road: drawn up straight behind him)
    if (m.on && live) { const E = bzAt(s, BZ.end[0] - BZ.hitch[0] - BZ.rope - BZ.bus.len / 2 - 1, BZ.end[1]), q = 1 - Math.exp(-4 * dt); B.x += (E.x - B.x) * q; B.z += (E.z - B.z) * q; B.h += wrapPi(s.h - B.h) * q; }
  }
  if (B.st === "drive") bzRoll(m, dt);
  B.wave = i >= 7 ? 2 : 1;
  bzPose();
  bzr.tow = clamp(bzr.tow + (B.st === "tow" && !m.on ? dt : -dt) / BZ.towCam.t, 0, 1);
  if (m.gl && S.beep) { bzr.beepT -= dt; if (bzr.beepT <= 0) { bzr.beepT = 0.42; synthBlip("square", 1180, 1180, 0.16, 0.07, 0); } }
  // on his truck: the winch, the line, the hook
  const shown = live && !m.call && !state.exploding, hang = (o) => bzHitch(o, dt).setY(o.y - 1.1);
  if (S.snap) { S.snap.t += dt; const u = smoothstep(0, 1, clamp(S.snap.t / 0.25, 0, 1)); S.ha = S.snap.a * (1 - u); S.hy = S.snap.y * (1 - u); if (u >= 1) { S.snap = null; S.eyeOn = true; } }
  if (S.off) S.reel = Math.min(1, S.reel + dt / BZ.reelT);
  G.winch.visible = G.rope.visible = G.hook.visible = shown;
  if (shown) {
    const H = S.line > 0 ? bzHook(m, S.line, bzH) : hang(bzH);
    if (S.off) H.lerp(hang(bzW), S.reel);
    bzRopeTo(H, dt);
  }
  G.lock.visible = shown && S.lock && !S.off; if (G.lock.visible) { bzEye(G.lock.position); G.lock.position.y += 0.75; G.lock.rotation.y = B.h + Math.PI / 2; }
  // the box to back into, the mats
  G.box.visible = live && !m.call && i < 2 && !m.on; if (G.box.visible) { const p = 1 + 0.05 * Math.sin(state.gameT * 5); G.box.position.copy(bzP3(s, BZ.at, 0, 0.5)); G.box.rotation.y = s.h; G.box.scale.set(p, 1, p); }
  G.mats.forEach((q, j) => {
    const M = S.mats[j], w = BZ.mat.seat[j]; q.visible = live && !m.call && i >= 2 && i <= 7; if (!q.visible) return;
    if (M.in) { M.t += dt; const u = smoothstep(0, 1, clamp(M.t / 0.25, 0, 1)); M.a = M.a0 + (w[0] - M.a0) * u; M.b = M.b0 + (w[1] - M.b0) * u; }
    q.position.copy(bzMatAt(m, j)); q.rotation.y = s.h;
  });
  if (S.party > 0) { S.party -= dt; bzParty(); }
  bzScene(m, s, i, dt);
  bzFolk(s, i >= 7 && m.parts.end !== "sheep", i >= 9 && (!live || k.phase === "pay"), dt);
}
function bzParty() {   // confetti out of the bus's windows
  const K = TUNE.palette, D = BZ.bus, M = bzr.bus.g.matrixWorld, cs = [K.red, K.warning, K.green, K.cyan, K.fire, K.white];
  for (let j = 0; j < 3; j++) { const w = bzRnd() < 0.5 ? -1 : 1, v = 4 + bzRnd() * 6; bzV.set(w * (D.w / 2 + 0.3), 4.6, (bzRnd() - 0.4) * (D.len - 5)).applyMatrix4(M); bzW.set(w, 0, 0).transformDirection(M); bzPuff(bzV.x, bzV.y, bzV.z, bzW.x * v, 8 + bzRnd() * 7, bzW.z * v, 0.4 + bzRnd() * 0.35, 3.2, cs[Math.floor(bzRnd() * 6)], 0.35); }
}
// his truck never reaches a living thing: (x, z) moved aside for it, and for the bus on the road; eased back after
function bzAside(key, x, z, dt) {
  const o = bzr.offs[key] || (bzr.offs[key] = { x: 0, z: 0 }), B = bzr.bus;
  for (const [cx, cz, r] of B.st === "mud" ? [[state.x, state.z, BZ.keep]] : [[state.x, state.z, BZ.keep], [B.x, B.z, BZ.bus.len / 2 + 3]]) { const dx = x + o.x - cx, dz = z + o.z - cz, d = Math.hypot(dx, dz) || 1; if (d < r) { o.x += dx / d * (r - d); o.z += dz / d * (r - d); } }
  if (Math.hypot(x - state.x, z - state.z) > BZ.keep * 1.5) { const k = Math.exp(-dt); o.x *= k; o.z *= k; }
  return { x: x + o.x, z: z + o.z };
}
// (v286) the parts he sees: what went wrong, the surprise, who waits at the stop
function bzScene(m, s, i, dt) {
  const S = m.s, t = state.gameT, Q = BZ.parts, p = m.parts, B = bzr.bus, live = m === rsq.m, joy = i >= 9 && (!live || m.k.phase === "pay");
  { const w = Q[p.wrong], a = bzAt(s, w[0], w[1]), q = p.wrong === "tree" ? a : bzAside("wrong", a.x, a.z, dt); rpPut(p.wrong === "tree" ? "log" : p.wrong, q.x, terrainEff(q.x, q.z) + (p.wrong === "ducks" ? 0.12 * Math.abs(Math.sin(t * 7)) : 0), q.z, s.h + w[3], w[2]); }
  if (i >= 6) {   // it comes as the pull begins: the pig trots up behind, the frog and the goose land on the roof
    S.guest = (S.guest || 0) + dt; const n = p.surprise, w = Q[n], u = clamp(S.guest / Q.comeT, 0, 1), arc = Math.sin(u * Math.PI) * 5;
    if (n === "pig") {
      const done = S.pop >= 0 || B.st !== "mud"; if (!done || !S.pig) S.pig = bzAt(s, w[0] + S.a - (1 - u) * 14 - (S.pullT > 0 ? 0 : 0.6), w[1]);
      const q = done ? bzAside("pig", S.pig.x, S.pig.z, dt) : S.pig, g = rpPut("pig", q.x, terrainEff(q.x, q.z) + (done ? Math.abs(Math.sin(t * 6)) * 1.1 : u < 1 ? Math.abs(Math.sin(t * 12)) * 0.4 : 0), q.z, s.h, w[2]);
      g.rotation.x = done || u < 1 ? 0 : S.pullT > 0 ? 0.16 + 0.05 * Math.sin(t * 22) : 0.08;
    } else {
      bzV.set(0, w[0] + arc, w[1]).applyMatrix4(B.g.matrixWorld);
      const hop = u < 1 ? 0 : n === "frog" ? Math.max(0, Math.sin(t * 3.2)) * 1.1 : 0.12 * Math.abs(Math.sin(t * 5)), g = rpPut(n, bzV.x, bzV.y + hop, bzV.z, B.h - Math.PI / 2, w[2]); if (n === "goose") g.rotation.z = 0.1 * Math.sin(t * 6);
      if (u >= 1 && !S.sang) { S.sang = true; for (const v of [0, 0.3]) n === "goose" ? synthBlip("sawtooth", 420, 300, 0.2, 0.09, v) : synthBlip("square", 130, 90, 0.16, 0.1, v); }
    }
  }
  const E = BZ.end[0];
  if (i >= 7 && p.end === "party") { const a = bzAt(s, E + Q.table[0], Q.table[1]); rpPut("table", a.x, terrainEff(a.x, a.z), a.z, s.h + Math.PI / 2, Q.table[2]); }
  if (i >= 7 && p.end === "sheep") BZ.folk.forEach((F, j) => { const a = bzAt(s, E + F[0] + (j - 1) * 1.6, F[1]), q = bzAside("sheep" + j, a.x, a.z, dt); rpPut("sheep:" + j, q.x, terrainEff(q.x, q.z) + (joy ? Math.abs(Math.sin(t * 6 + j * 1.1)) * 1.6 : Math.abs(Math.sin(t * 3 + j)) * 0.2), q.z, Math.atan2(-(B.x - q.x), -(B.z - q.z)), Q.sheepK); });
  if (joy && p.end === "sheep" && !S.baa) { S.baa = true; [2.4, 3.1, 3.9].forEach((w, j) => synthBlip("sawtooth", 330 + j * 50, 290 + j * 50, 0.45, 0.08, w)); }
}
// the families at the stop: waiting, then jumping for joy. His truck never reaches them: they skip out of its way
function bzFolk(s, on, joy, dt) {
  const t = state.gameT, B = bzr.bus;
  bzr.folk.forEach((g, j) => {
    const o = g.userData.o; g.visible = on; if (!on) { o.x = o.z = 0; return; }
    const F = BZ.folk[j], q = bzAt(s, BZ.end[0] + F[0], F[1]);
    for (const [cx, cz, r] of [[state.x, state.z, BZ.keep], [B.x, B.z, BZ.bus.len / 2 + 3]]) { const dx = q.x + o.x - cx, dz = q.z + o.z - cz, d = Math.hypot(dx, dz) || 1; if (d < r) { o.x += dx / d * (r - d); o.z += dz / d * (r - d); } }
    if (Math.hypot(q.x - state.x, q.z - state.z) > BZ.keep * 1.5) { const k = Math.exp(-dt); o.x *= k; o.z *= k; }
    const x = q.x + o.x, z = q.z + o.z; g.position.set(x, terrainEff(x, z) + (joy ? Math.abs(Math.sin(t * 6 + j * 1.1)) * 1.1 : 0), z);
    g.rotation.y = Math.atan2(-(B.x - x), -(B.z - z)); g.scale.setScalar(BZ.person / 2.55 * (j === 2 ? 0.75 : 1)); rsqArms(g, 1, 1, t + j);
  });
}
function bzShot(m) {
  const s = m.site, E = BZ.end, C = BZ.cam, end = m.k.i >= 7, d = end ? C.downEnd : C.down, pts = [], P = (a, b, y) => pts.push(bzP3(s, a, b, y));
  const R = m.payShot ? [E[0] - 18, E[0] + 60] : end ? [E[0] - BZ.hitch[0] - BZ.rope - BZ.bus.len - 2, E[0] + 8] : [BZ.bus.at - BZ.bus.len / 2 - 1.5, BZ.at + 14];
  for (const a of R) for (const y of [0, 10]) P(a, end ? E[1] : 0, y);
  if (!end) for (const q of BZ.mat.from) P(q[0], q[1] + 1.5, 0);
  if (m.payShot) P(E[0] + 20, BZ.lane.b + 4, 0);
  return { fwd: new THREE.Vector3().addScaledVector(s.r, -Math.cos(C.turn)).addScaledVector(s.f, -Math.sin(C.turn)).multiplyScalar(Math.cos(d)).setY(-Math.sin(d)).normalize(), pts };
}

const BZ_DEF = rsqRegister({
  key: "bus", kind: "monster", rows: BZ_ROWS, tune: BZ.kit, build: bzBuild, world: bzWorld, hide: bzHide, frame: bzFrame, station: bzStation, shot: bzShot, glide: bzGlide, clear: bzGlideOk, body: BZ.body, ground: true,
  busy: () => false,
  // his own games in it: the arena (its ramp, its junk cars, the giant truck's show), a count anywhere, the fireworks
  playing: () => mtCovers(state.x, state.z, BZ.arena) || spCounters.some(c => c.counting()) || el.bigNum.classList.contains("on") ||
    (mtruck.phase !== "armed" && Math.hypot(state.x - mtruck.x, state.z - mtruck.z) < TUNE.monsterTruck.monsterQuiet) || (typeof fbarge !== "undefined" && fbarge.phase === "show"),
  mine: () => spCounters.some(c => c.counting()),   // (no radio button in a countdown)
  // not in the middle of a crush or a jump; and not while the last bus is still in front of him
  free: (force) => !!bzr.bus && (force || bzr.bus.st === "mud") && !(mon.lastCrushT > 0) && !mon.air && !eject.active && !(typeof raceOn === "function" && raceOn()) && !(typeof trk !== "undefined" && trk.on),
  parts: BZ_PARTS, where: BZ_WHERE, keep: () => bzr.bus && bzr.on && bzr.bus.st === "mud" && Math.hypot(bzr.bus.x - state.x, bzr.bus.z - state.z) < BZ.stay ? { who: bzr.look } : null,
  // (v286) the place whose turn it is among those he can be sent to; the bus in front of him is the one it is about
  by: (where) => !where && bzr.bus.st === "mud" && Math.hypot(bzr.bus.site.x - state.x, bzr.bus.site.z - state.z) < BZ.stay,
  // (the radio button's, v292: from further off, round the arena too; and not only the one before him, if there is no way to that)
  forget() { bzr.may = null; },
  may() { const M = bzr.may, B = bzr.bus; if (!M || M.site !== B.site || M.st !== B.st || Math.hypot(M.x - state.x, M.z - state.z)  > (M.ok ? 20 : 12)) {
    const D = (s) => Math.hypot(s.x - state.x, s.z - state.z);   // (the nearest he can get to is enough to know)
    bzr.may = { x: state.x, z: state.z, site: B.site, st: B.st, ok: bzr.sites.filter(s => D(s) < BZ.callFar && (s === B.site || D(s) > BZ.stayTap)).sort((a, b) => D(a) - D(b)).some(s => !!bzRoute(s)) };
  } return bzr.may.ok; },
  site(force, where) { return this.find(force, where) || (force && !where ? this.find(force, where, true) : null); },
  find(force, where, any) {
    if (!force && state.gameT < bzr.tryT) return null;
    const can = {}, B = bzr.bus, by = !any && this.by(where), far = force ? BZ.callFar : BZ.call, stay = force ? BZ.stayTap : BZ.stay;
    for (const s of bzr.sites) {
      if (where ? where !== "near" && s.where !== where : by && s !== B.site) continue;
      const d = Math.hypot(s.x - state.x, s.z - state.z), off = Math.abs(wrapPi(Math.atan2(-(s.x - state.x), -(s.z - state.z)) - state.heading)) / DEG;
      if (d > far || (!where && s !== B.site && d < stay) || (can[s.where] && can[s.where].d <= d)) continue;
      if (!force && ((d > BZ.armR && off > BZ.ahead && rsq.wait > -BZ.aheadT) || !bzClear(bzBends(s)))) continue;
      if (force && !where && !(s.way = bzRoute(s))) continue;
      can[s.where] = { s, d };
    }
    let best = null;
    if (where === "near") { for (const q in can) if (!best || can[q].d < can[best].d) best = q; } else best = deckPeek("bus.where", BZ_WHERE, q => !!can[q]);
    if (best) best = can[best].s;
    if (!best) bzr.tryT = state.gameT + BZ.tryT;   // (looked for again in a moment, not every frame)
    return best;
  },
  begin(m) {
    const B = bzr.bus, d = Math.hypot(B.x - state.x, B.z - state.z); if (B.site !== m.site && d < BZ.stay || B.st !== "mud") bzGone();   // (the one he has just helped goes in a puff)
    bzMudBus(m.site); bzLook(m.parts.who); bzr.offs = {}; bzr.auto = null;
    m.s = { line: 0, ckT: 0, ha: BZ.out[0], hy: BZ.out[1], hk: false, snap: null, eyeOn: false, lock: false, mats: BZ.mat.from.map(q => ({ a: q[0], b: q[1], in: false, held: false, t: 0 })), n: 0, u: 0, rest: 0, spT: 0, pullT: 0, a: 0, a0: 0, pop: -1, off: false, reel: 0, wake: false, beat: -1, roll: null, party: 0, beep: false };
  },
  bang() { bzr.auto = null; bzr.rev = 0; },
  flareAt: () => ({ x: bzr.bus.x, y: bzr.bus.y + 7, z: bzr.bus.z }),
  go: bzGo, going: bzGoing, steered: bzSteered, still: bzStill, put: bzPut,
  coast(p) { if (state.touching && rsq.own) bzGo(p); else bzSend(p, bzr.bus.st === "tow" ? BZ.towCoast : BZ.coastV, "coast", BZ.coastT); },
  fly(nx) { const h = state.heading - nx * 1.6; bzSend({ x: state.x - Math.sin(h) * 45, z: state.z - Math.cos(h) * 45 }, BZ.goV, "flee", 2.4); },
  here: () => !!bzr.bus && bzr.on && bzr.bus.st === "mud" && Math.hypot(bzr.bus.site.x - state.x, bzr.bus.site.z - state.z) < BZ.armR,
  far: () => Math.hypot(bzr.bus.x - state.x, bzr.bus.z - state.z) > BZ.gone,
});
