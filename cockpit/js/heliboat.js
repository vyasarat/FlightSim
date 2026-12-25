"use strict";
// ---------------------------------------------------------------------------
// WORKING RULES -- THE HELICOPTER'S SECOND MISSION: PEOPLE OFF A LITTLE BOAT (v294; the parent, 2026-12-24: "Helicopter: people off a boat"). A DEF
// of the rescue kit (rescuekit.js), act `littleboat`. The winch, the door, the hover and the landing are the mountain rescue's own, called as they are
// (helirescue.js "SHARED": this file's `m.s` and `m.site` have its fields); this file owns the boat, the crews, the basket, Granny and the nine steps:
// hoops out, hover, door, basket down, one up, two up, three up, hoops home, land.
//
// THREE GO UP, ONE PULL EACH. S.got: how many he has pulled up; S.n: how many are in at the door. Between two pulls it all goes by itself (hsLift): in at
// the door, the empty basket down again, the next one hops in. Someone on the line is always taken in: he leaves the spot and the line comes up by itself.
// NOBODY IS EVER IN THE WATER, and nobody is frightened: they wave, they are glad. The whale, the fish and the cat only play. All of it is rsqMesh: no
// solid, nothing to hit; over the boat the down button stops above them (hsKeepUp), as the kit's floor does at the spot.
// THE PARTS (HS_PARTS): `who` is the crew, funniest last; `wrong` is the boat itself; `surprise` comes after the first one is up; `end` is what Granny
// has at home. THE PLACES (TUNE.rescue.littleboat.sites) are water by terrainEff < seaLevelAt, clear of the ships' ways, each with its pad on the land.
// The boat, the pad and its floor (hsGround) are there only while the mission is; nothing of it stands about before or after.
// ---------------------------------------------------------------------------
const HSQ = RSQ.littleboat;
const HS_PARTS = { who: ["band", "grandad", "pirates"], wrong: ["engine", "sandbank", "sail"], surprise: ["whale", "fish", "cat"], end: ["cake", "kites", "dance"] };
const HS_WHERE = ["sea", "lake", "harbour", "river"];
const hsr = { built: false, on: false, sites: [], site: null, boat: null, hulls: {}, rag: null, sand: null, crews: {}, folk: [], basket: null, pad: null };
const hsH = new THREE.Vector3(), hsV = new THREE.Vector3(), hsD = new THREE.Vector3(), hsB = new THREE.Vector3();

// the pad's top, while the mission is on (hrGround asks)
function hsGround(x, z) { const s = hsr.on && hsr.site; return s && Math.hypot(x - s.pad.x, z - s.pad.z) < HRQ.pad.r ? s.pad.y : -Infinity; }

// ---- the figures ------------------------------------------------------------------------------------------------------------
// one of them: two draws -- the body, and both arms up in the air (they wave together, and hold on in the basket)
function hsPerson(jacket, trousers, skin, hat, more, k) {
  const g = rsqPerson(jacket, trousers, skin, hat, more); for (const a of g.userData.arms) g.remove(a);
  const up = rsqMesh([-1, 1].flatMap(s => [rp("C", jacket, [s * 0.62, 0.32, 0], [0.13, 0.74, 0.13], [0, 0, -s * 0.5]), rp("S", skin, [s * 0.82, 0.7, 0], 0.17)]));
  up.position.set(0, 1.5, 0); g.add(up); g.userData.up = up; g.userData.k = k || 1; g.visible = false; scene.add(g); return g;
}
function hsStand(g, x, y, z, h, k, t) { g.visible = true; g.position.set(x, y, z); g.rotation.y = h; g.scale.setScalar(RSQ.person / 2.55 * g.userData.k * k); g.userData.up.rotation.z = 0.24 * Math.sin(t * 8); }
const hsBand = () => { const K = TUNE.palette; return [rp("C", K.white, [0, 2.6, 0], [0.42, 0.5, 0.42]), rp("C", K.red, [0, 2.4, 0], [0.45, 0.12, 0.45]), rp("S", K.warning, [0, 3.02, -0.1], [0.14, 0.32, 0.14])]; };
const hsPirate = (more) => { const K = TUNE.palette; return [rp("S", K.ink, [0, 2.5, 0], [0.86, 0.34, 0.4]), rp("S", K.ink, [0, 2.72, 0], [0.4, 0.34, 0.36]), rp("S", K.white, [0, 2.58, -0.36], [0.17, 0.17, 0.08]), rp("S", K.ink, [0.16, 2.05, -0.39], [0.13, 0.12, 0.06]), rp("T", K.white, [0, 1.05, 0], [0.4, 0.33, 0.5], [Math.PI / 2, 0, 0]), rp("T", K.white, [0, 1.35, 0], [0.4, 0.33, 0.5], [Math.PI / 2, 0, 0])].concat(more); };
const HS_CREW = {   // [jacket, trousers, skin, hat, what they wear and carry, size]; the funniest goes up last. What they carry never hides a face
  band: () => { const K = TUNE.palette; return [
    [K.red, K.ink, 0x8d5a3a, K.ink, hsBand().concat([rp("K", K.warning, [0, 1.86, -1.35], [0.42, 0.6, 0.42], [Math.PI / 2, 0, 0]), rp("C", K.gold, [0, 1.86, -0.8], [0.09, 0.9, 0.09], [Math.PI / 2, 0, 0])])],
    [K.red, K.ink, 0xe8b48c, K.ink, hsBand().concat(rpAt(RP.drum(), 0, 0.2, -0.7, 0.64))],
    [K.red, K.ink, 0xc98a5e, K.ink, hsBand().concat(rpAt(rpTuba(0.72), 0.12, 0.3, -0.42, 1)), 1.08]]; },
  grandad: () => { const K = TUNE.palette; return [
    [K.warning, K.sea, 0xe8b48c, K.rust, [rp("S", K.rust, [-0.52, 1.95, 0.05], [0.18, 0.36, 0.2]), rp("S", K.rust, [0.52, 1.95, 0.05], [0.18, 0.36, 0.2]), rp("C", RPC.brown, [0.75, 1.9, -0.25], [0.06, 2.6, 0.06]), rp("T", K.green, [0.75, 3.55, -0.25], [0.46, 0.46, 0.5]), rp("S", K.white, [0.75, 3.4, -0.05], [0.36, 0.4, 0.34])], 0.76],
    [K.night, K.slate, 0xe8b48c, K.slate, [rp("S", K.white, [0, 1.76, -0.26], [0.4, 0.36, 0.26]), rp("S", K.white, [0, 2.16, -0.36], [0.24, 0.05, 0.06]), rp("C", K.slate, [0, 2.3, -0.32], [0.4, 0.07, 0.34]), rp("T", K.white, [0, 1.0, 0], [0.42, 0.34, 0.5], [Math.PI / 2, 0, 0]), rp("C", RPC.brown, [-0.7, 2.2, 0.2], [0.05, 3.4, 0.05], [0.12, 0, 0.1]), rp("S", K.steel, [-0.95, 3.2, 0.2], [0.14, 0.5, 0.3]), rp("K", K.steel, [-0.95, 2.65, 0.2], [0.1, 0.35, 0.26])], 1.05]]; },
  pirates: () => { const K = TUNE.palette; return [
    [K.red, K.ink, 0xe0a878, K.ink, hsPirate([rp("C", K.warning, [-0.18, 2.06, -0.75], [0.12, 0.7, 0.12], [Math.PI / 2, 0, 0]), rp("C", K.gold, [-0.18, 2.06, -1.12], [0.17, 0.16, 0.17], [Math.PI / 2, 0, 0])]), 0.82],
    [K.green, K.ink, 0x8d5a3a, K.ink, hsPirate([rp("C", K.white, [-0.5, 1.3, 0.35], [0.3, 0.1, 0.3], [0.4, 0, 0])]), 0.72],
    [K.sea, K.ink, 0xf0c39a, K.ink, hsPirate([rp("B", RPC.brown, [0, 0.95, -0.95], [1.5, 0.8, 0.9]), rp("C", RPC.brown, [0, 1.35, -0.95], [0.45, 1.5, 0.45], [0, 0, Math.PI / 2]), rp("B", K.warning, [0, 1.0, -1.42], [0.34, 0.42, 0.08]), rp("B", K.warning, [-0.55, 1.05, -0.95], [0.12, 1.0, 1.0]), rp("B", K.warning, [0.55, 1.05, -0.95], [0.12, 1.0, 1.0]), rp("S", K.warning, [0, 1.86, -0.95], [0.4, 0.16, 0.25])]), 0.64]]; },
};
RP.seaparrot = () => { const K = TUNE.palette, r = K.red; return [rp("S", r, [0, 1.0, 0], [0.55, 0.78, 0.5]), rp("S", K.warning, [0, 0.9, -0.28], [0.36, 0.52, 0.3]), rp("S", r, [0, 1.95, -0.08], [0.46, 0.46, 0.46]), rp("S", K.white, [0, 1.95, -0.3], [0.36, 0.26, 0.24]), rp("S", K.gold, [0, 1.88, -0.6], [0.17, 0.2, 0.26]), rp("K", K.ink, [0, 1.68, -0.74], [0.11, 0.26, 0.11], [Math.PI, 0, 0]),
  ...[-1, 1].flatMap(s => [rp("S", K.sea, [s * 0.62, 1.35, 0.05], [0.16, 0.62, 0.4], [0, 0, s * 0.7]), rp("S", K.green, [s * 0.86, 1.62, 0.05], [0.12, 0.42, 0.3], [0, 0, s * 0.9])]), rp("B", K.sea, [0, 0.35, 0.62], [0.3, 1.1, 0.12], [0.6, 0, 0]), rp("B", r, [0.14, 0.4, 0.55], [0.2, 1.0, 0.1], [0.6, 0, 0.1]), rp("K", r, [0, 2.5, 0.05], [0.16, 0.42, 0.16], [0.4, 0, 0]), ...rpEyes(0.24, 2.03, -0.5, 0.085)]; };
RP.shipcat = () => { const o = 0xe08a3c, w = TUNE.palette.white; return [rp("S", o, [0, 0.55, 0.12], [0.42, 0.55, 0.5]), rp("S", w, [0, 0.55, -0.25], [0.26, 0.4, 0.2]), rp("S", o, [0, 1.3, -0.18], [0.42, 0.38, 0.38]), rp("K", o, [-0.26, 1.72, -0.15], [0.14, 0.32, 0.1]), rp("K", o, [0.26, 1.72, -0.15], [0.14, 0.32, 0.1]), rp("S", w, [0, 1.2, -0.5], [0.2, 0.13, 0.1]), rp("S", RPC.pink, [0, 1.27, -0.6], 0.05), rp("C", w, [0, 0.12, -0.35], [0.3, 0.2, 0.16]), rp("C", o, [0.4, 0.85, 0.5], [0.08, 1.2, 0.08], [0.2, 0, -0.35]), rp("C", TUNE.palette.sea, [0, 0.98, -0.12], [0.33, 0.1, 0.32]), ...rpEyes(0.17, 1.38, -0.52, 0.07)]; };
RP.bigwhale = () => { const K = TUNE.palette, c = 0x3f6fa8, w = K.white; return [rp("S", c, [0, 0.4, 0], [2.7, 2.5, 5]), rp("S", w, [0, -0.35, -0.75], [2.5, 2.1, 4.5]), rp("S", c, [0, 0.5, 4.6], [0.9, 0.8, 2.2], [0.35, 0, 0]), rp("S", c, [-1.3, 2.0, 6.4], [1.5, 0.25, 0.75], [0.3, 0.5, 0.25]), rp("S", c, [1.3, 2.0, 6.4], [1.5, 0.25, 0.75], [0.3, -0.5, -0.25]), rp("S", c, [-3.0, -0.2, -0.5], [1.5, 0.22, 0.7], [0, 0.4, 0.5]), rp("S", c, [3.0, -0.2, -0.5], [1.5, 0.22, 0.7], [0, -0.4, -0.5]),
  ...[-1, 1].flatMap(s => [rp("S", w, [s * 2.05, 0.95, -2.7], [0.42, 0.46, 0.46]), rp("S", K.ink, [s * 2.3, 0.98, -2.85], [0.26, 0.3, 0.3]), rp("S", RPC.pink, [s * 2.2, 0.25, -3.0], [0.3, 0.22, 0.34]), ...[0, 1, 2, 3].map(i => rp("S", K.ink, [s * (2.45 - i * 0.42), 0.05 + (i < 1 ? 0.2 : 0), -2.6 - i * 0.62], [0.16, 0.1, 0.36], [0, s * (0.4 + i * 0.2), 0]))])]; };
RP.shipfish = () => {   // five fish on a wheel: turned round it, they leap out of the water one after another and dive in again
  const K = TUNE.palette, c = [K.fire, K.warning, RPC.pink, K.green, K.cyan], o = [];
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2, y = Math.cos(a) * 4, z = Math.sin(a) * 4, x = (i % 3 - 1) * 1.3; o.push(rp("S", c[i], [x, y, z], [0.36, 0.52, 0.95], [a, 0, 0]), rp("S", c[i], [x, y - Math.sin(a) * 1.05, z + Math.cos(a) * 1.05], [0.1, 0.55, 0.3], [a, 0, 0]), rp("S", K.white, [x, y - Math.cos(a) * 0.22, z - Math.sin(a) * 0.22], [0.3, 0.32, 0.7], [a, 0, 0])); for (const s of [-1, 1]) o.push(rp("S", K.ink, [x + s * 0.32, y + Math.sin(a) * 0.6 + Math.cos(a) * 0.12, z - Math.cos(a) * 0.6 + Math.sin(a) * 0.12], 0.1)); }
  return o; };
RP.shipcake = () => { const K = TUNE.palette, o = rpCake(1.15), c = [K.sea, K.green, K.fire, K.warning, K.red]; for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2, x = Math.cos(a) * 0.46, z = Math.sin(a) * 0.46; o.push(rp("C", c[i], [x, 3.55, z], [0.08, 0.6, 0.08]), rp("S", K.flame, [x, 3.98, z], [0.11, 0.19, 0.11])); } return o; };
RP.shipkite = () => { const K = TUNE.palette, o = [], q = [[K.red, -1, 1], [K.warning, 1, 1], [K.sea, -1, -1], [K.green, 1, -1]];   // a big square on its corner, four colours, bows down its tail
  for (const [c, x, y] of q) { const g = new THREE.BufferGeometry(), P = [0, 0, 0, x * 1.6, 0, 0, 0, y > 0 ? 1.7 : -2.5, 0], F = P.slice(0, 3).concat(P.slice(6, 9), P.slice(3, 6)); g.setAttribute("position", new THREE.Float32BufferAttribute(P.concat(F), 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); o.push({ g, c, p: [0, 0, 0], s: [1, 1, 1] }); }   // (lit as if from above: as bright from either side)
  for (let i = 0; i < 5; i++) { const y = -3 - i * 0.85, x = Math.sin(i * 1.3) * 0.45; o.push(rp("C", K.white, [x * 0.8, y + 0.3, 0], [0.04, 0.95, 0.04]), rp("S", q[i % 4][0], [x - 0.28, y, 0], [0.3, 0.17, 0.08], [0, 0, 0.4]), rp("S", q[i % 4][0], [x + 0.28, y, 0], [0.3, 0.17, 0.08], [0, 0, -0.4])); } return o; };

// ---- the boat ------------------------------------------------------------------------------------------------------------------
// a hull from its cross-sections, stern (+z) to bow (-z): [x, y, z] rows skinned into quads, both faces drawn
function hsSkin(rows) {
  const p = [], q = (a, b, c, d) => p.push(...a, ...b, ...c, ...a, ...c, ...d, ...a, ...c, ...b, ...a, ...d, ...c);
  for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + 1 < rows[i].length; j++) q(rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j]);
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g;
}
function hsHull(c1, c2) {   // the water's line at 0, the floor they stand on at HSQ.deck
  const B = HSQ.boat, n = 12, K = TUNE.palette, at = (i) => { const u = i / n, w = B.w / 2 * (u < 0.5 ? 0.86 + 0.14 * Math.sin(u * Math.PI) : Math.sqrt(Math.max(0, 1 - Math.pow((u - 0.5) / 0.5, 2.4)))); return { u, w, z: B.len / 2 - B.len * u, top: B.side + 0.9 * u * u }; };
  const band = (y0, y1, k0, k1) => { const r = []; for (let i = 0; i <= n; i++) { const a = at(i), f = (y) => typeof y === "function" ? y(a) : y; r.push([[-a.w * k0, f(y0), a.z], [-a.w * k1, f(y1), a.z]]); } const l = r.map(q => q.map(([x, y, z]) => [-x, y, z])); return [hsSkin(r), hsSkin(l)]; };
  const top = (a) => a.top, mid = (a) => a.top - 0.55, o = [], add = (gs, c) => gs.forEach(g => o.push({ g, c, p: [0, 0, 0], s: [1, 1, 1] }));
  add(band(-1.1, mid, 0.62, 0.96), c1); add(band(mid, top, 0.96, 1), c2);
  const rim = []; for (let i = 0; i <= n; i++) { const a = at(i); rim.push([[-a.w * 1.05, a.top + 0.02, a.z], [-a.w * 0.88, a.top + 0.02, a.z]]); } add([hsSkin(rim), hsSkin(rim.map(q => q.map(([x, y, z]) => [-x, y, z])))], RPC.brown);
  const fl = []; for (let i = 0; i <= n; i++) { const a = at(i); fl.push([[-a.w * 0.9, HSQ.deck, a.z], [a.w * 0.9, HSQ.deck, a.z]]); } add([hsSkin(fl)], 0xc99a62);
  add([hsSkin([[[-B.w * 0.43, -1.1, B.len / 2], [B.w * 0.43, -1.1, B.len / 2]], [[-B.w * 0.43, B.side, B.len / 2], [B.w * 0.43, B.side, B.len / 2]]])], c1);
  return o;
}
function hsHulls() {
  const K = TUNE.palette, d = HSQ.deck, house = (c) => [rp("B", K.white, [0, d + 1.25, -3.5], [2.7, 2.5, 2.5]), rp("B", c, [0, d + 2.62, -3.5], [3.2, 0.3, 3.1]), rp("B", K.sea, [1.37, d + 1.55, -3.5], [0.06, 1.0, 1.5]), rp("B", K.sea, [-1.37, d + 1.55, -3.5], [0.06, 1.0, 1.5]), rp("B", K.sea, [0, d + 1.55, -4.77], [1.9, 1.0, 0.06])];
  const flags = (x0, y0, z0, x1, y1, z1, n) => { const o = [], c = [K.red, K.warning, K.sea, K.green, K.fire]; for (let i = 0; i < n; i++) { const u = (i + 0.5) / n; o.push(rp("K", c[i % 5], [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u - 0.9 * Math.sin(u * Math.PI) - 0.25, z0 + (z1 - z0) * u], [0.24, 0.55, 0.05], [Math.PI, Math.PI / 2, 0])); } return o; };
  const HU = {
    // a motor boat, its engine at the back with the lid up: it smokes (hsScene)
    engine: () => hsHull(K.red, K.white).concat(house(K.red), [rp("B", K.slate, [0, 1.5, 7.35], [1.5, 1.5, 0.9]), rp("B", K.warning, [0, 2.75, 7.75], [1.5, 0.16, 1.1], [0.9, 0, 0]), rp("C", K.ink, [0, 0.1, 7.5], [0.22, 2.4, 0.22]), rp("S", K.ink, [-0.35, 2.3, 7.3], 0.28), rp("S", K.ink, [0.3, 2.35, 7.3], 0.34)]),
    // the same, aground, flags out on a pole
    sandbank: () => hsHull(K.green, K.white).concat(house(K.warning), [rp("C", RPC.brown, [0, d + 4.0, -3.5], [0.09, 2.8, 0.09])], flags(0, d + 5.3, -3.5, 0, 2.4, -6.8, 6), [rp("S", K.fire, [-1.3, 1.6, -5.9], [0.5, 0.36, 0.5])]),
    // a sailing boat, its big sail torn right across
    sail: () => hsHull(K.fire, K.white).concat([rp("C", RPC.brown, [0, d + 3.9, -2.6], [0.14, 7.8, 0.14]), rp("C", RPC.brown, [0, d + 1.3, -4.5], [0.1, 3.9, 0.1], [Math.PI / 2, 0, 0]), rp("S", K.red, [0, d + 7.95, -2.6], 0.24)],
      [[[[0, d + 1.5, -2.75], [0, d + 1.5, -6.2]], [[0, d + 3.0, -2.75], [0, d + 2.75, -5.4]], K.white, 0],   // under the tear
        [[[0, d + 4.2, -2.75], [0, d + 3.6, -4.7]], [[0, d + 7.6, -2.75], [0, d + 7.4, -2.95]], K.white, 0], [[[0, d + 5.4, -2.75], [0, d + 5.0, -3.9]], [[0, d + 6.2, -2.75], [0, d + 5.9, -3.55]], K.sea, 0.03]].map(([r0, r1, c, x]) => ({ g: hsSkin([r0, r1]), c, p: [x, 0, 0], s: [1, 1, 1] }))),
  };
  return HU;
}
function hsBuild() {
  if (hsr.built || !hr.built) return;   // (its pad and winch are the mountain rescue's)
  hsr.built = true;
  vkQuiet(0, () => {
    const K = TUNE.palette, put = (m) => { m.visible = false; scene.add(m); return m; };
    for (const q of HSQ.sites) {
      const w = seaLevelAt(q.x, q.z), s = { x: q.x, z: q.z, where: q.where, water: w, top: w + HSQ.deck, pad: { x: q.pad[0], z: q.pad[1], y: -Infinity } };
      hrSiteSet(s, q.flip); hsr.sites.push(s);
    }
    const g = hsr.boat = put(new THREE.Group()), HU = hsHulls(); g.rotation.order = "YXZ";
    for (const n of HS_PARTS.wrong) { const b = hsr.hulls[n] = rsqMesh(HU[n]()); b.castShadow = true; b.visible = false; g.add(b); }
    // the torn piece, flapping; the sandbank, with a bucket, a spade and a red crab
    hsr.rag = rsqMesh([{ g: hsSkin([[[0, 0, 0], [0, 0.7, 0]], [[0, -0.5, -1.5], [0, 0.35, -1.6]], [[0, -0.9, -2.3], [0, -0.5, -2.5]]]), c: K.white, p: [0, 0, 0], s: [1, 1, 1] }]); hsr.rag.position.set(0, HSQ.deck + 3.4, -2.75); g.add(hsr.rag);
    hsr.sand = put(rsqMesh([rp("S", K.sand, [0, -0.55, 0], [5.6, 1.5, 10.5]), rp("S", 0xe6d08f, [1.6, -0.35, 5], [4.2, 1.3, 5]), rp("K", K.red, [4.1, 0.85, 4.2], [0.5, 0.8, 0.5], [Math.PI, 0, 0]), rp("B", K.sea, [4.8, 1.1, 3.0], [0.12, 1.3, 0.12], [0, 0, -0.25]), rp("S", K.sea, [4.95, 0.55, 3.0], [0.28, 0.36, 0.08]),
      rp("S", K.red, [4.2, 0.62, -2.4], [0.7, 0.36, 0.5]), rp("S", K.red, [4.8, 0.95, -3.0], 0.27), rp("S", K.red, [4.8, 0.95, -1.8], 0.27), rp("S", K.ink, [4.65, 1.0, -2.55], 0.08), rp("S", K.ink, [4.65, 1.0, -2.25], 0.08)]));
    for (const n of HS_PARTS.who) hsr.crews[n] = HS_CREW[n]().map(q => hsPerson(...q));
    hsr.folk = [hsPerson(RPC.purple, RPC.purple, 0xe8b48c, K.white, [rp("K", RPC.purple, [0, 0.75, 0], [0.62, 1.5, 0.56]), rp("S", K.white, [0, 2.62, 0.12], 0.24), rp("B", K.white, [0, 1.0, -0.42], [0.55, 0.8, 0.12]), rp("T", K.gold, [-0.16, 2.06, -0.38], [0.11, 0.11, 0.2]), rp("T", K.gold, [0.16, 2.06, -0.38], [0.11, 0.11, 0.2])], 1),
      hsPerson(K.sea, K.fire, 0x8d5a3a, K.red, [rp("C", K.red, [0, 2.24, -0.34], [0.36, 0.06, 0.3])], 0.74)];
    hsr.basket = put(rsqMesh([rp("C", K.fire, [0, 0.08, 0], [1.05, 0.16, 1.05]), rp("T", K.fire, [0, 0.95, 0], [1.08, 1.08, 0.7], [Math.PI / 2, 0, 0]), rp("T", K.white, [0, 0.52, 0], [1.05, 1.05, 0.5], [Math.PI / 2, 0, 0]), ...[0, 1, 2, 3].flatMap(i => { const a = i * Math.PI / 2 + Math.PI / 4, c = Math.cos(a), d = Math.sin(a); return [rp("C", K.fire, [c * 1.05, 0.5, d * 1.05], [0.07, 0.95, 0.07]), rp("C", K.warning, [c * 0.55, 1.98, d * 0.55], [0.045, 2.25, 0.045], [-d * 0.47, 0, c * 0.47])]; })]));
    hsr.pad = put(new THREE.Mesh(hr.pads[0].geometry, hr.pads[0].material)); hsr.pad.userData.noSolid = hsr.pad.userData.noShatter = true;
  });
}
function hsWorld(on) { hsr.on = on && hsr.built; if (!hsr.on) hsHide(); }
function hsHide() {
  if (!hsr.built) return;
  hrHide(); hsr.site = null;
  for (const g of [hsr.boat, hsr.sand, hsr.basket, hsr.pad, ...hsr.folk, ...HS_PARTS.who.flatMap(n => hsr.crews[n])]) g.visible = false;
}

// ---- the lifts ---------------------------------------------------------------------------------------------------------------------
function hsReel(m, j, v) {   // the one in the basket, `v` further up
  const S = m.s; if (S.got >= j || !(S.hop >= 1)) return false;
  S.lift = Math.min(1, S.lift + v); if (S.lift >= 1) { S.got = j; S.inP = 0; synthBlip("triangle", 700, 1100, 0.12, 0.12, 0); } return true;
}
function hsLift(m, dt) {   // what goes by itself: in at the door, the basket down again, the next one in
  const S = m.s;
  if (S.got > S.n) { S.inP = Math.min(1, S.inP + dt / HSQ.inT); if (S.inP >= 1) { S.n++; S.inP = 0; S.hop = 0; if (S.n >= 3) { S.inOn = true; S.in = 1; } } }
  else if (S.n < 3 && S.lift > 0 && S.hop <= 0) S.lift = Math.max(0, S.lift - dt / HSQ.downT);
  else if (S.n < 3 && S.lift <= 0) { const w = m.on && S.line >= 1 && S.vis >= 1; if (w && S.hop <= 0) { S.hopped = true; synthBlip("sine", 420, 760, 0.18, 0.1, 0); } S.hop = clamp(S.hop + (w ? dt : -dt) / HSQ.hopT, 0, 1); }
}
// over the boat before he is at the spot: the down button stops above them (the kit's own floor begins at the spot)
function hsKeepUp(m, dt) {
  const p = hrStation(m), lo = p.y - RSQ.floor.sink; if (m.gl || state.phase !== "AIRBORNE" || state.y >= lo || Math.hypot(p.x - state.x, p.z - state.z) > HSQ.keep) return;
  hrPut(state.x, Math.min(lo, state.y + RSQ.floor.lift * dt), state.z, state.heading);
}

// ---- the nine steps ------------------------------------------------------------------------------------------------------------------
const HS_BOAT = (x, y, k, c) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-15 0 H15 L10 9 H-11 Z" fill="${c || "#e0483e"}" stroke="none"/><path d="M-15 0 H15" stroke="#f2f4f7"/></g>`;
const HS_SEA = `<path d="M2 35 Q7 31 12 35 T22 35 T32 35 T42 35" stroke="#5ff1ff"/>`;
const HS_BASKET = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M0 -14 L-8 0 M0 -14 L8 0" stroke="#ffd23e"/><path d="M-9 0 H9 L7 9 H-7 Z" fill="#ff7a1a" stroke="#f2f4f7" stroke-width="2"/></g>`;
const HS_UP = (n) => HR_I(HS_BASKET(25, 27, 1.05) + `<circle cx="25" cy="20" r="5" fill="#ffd23e" stroke="none"/><path d="M9 34 V8 M3 14 L9 7 L15 14" stroke="#ffd23e"/>` + [0, 1, 2].map(i => `<circle cx="${20 + i * 7}" cy="4.5" r="2.6" fill="${i < n ? "#36c46a" : "#3c4350"}" stroke="#f2f4f7" stroke-width="1"/>`).join(""));
const HS_ICON = {
  fly: HR_I(HS_BOAT(22, 24, 0.9) + HS_SEA + `<circle cx="11" cy="10" r="7" stroke="#ffd23e"/>`),
  hover: HR_I(HR_HELI(20, 12, 0.8) + HS_BOAT(20, 29, 0.8)),
  lower: HR_I(`<path d="M20 3 V12" stroke="#f2f4f7"/>` + HS_BASKET(20, 26, 0.95) + `<path d="M34 8 V30 M29 25 L34 31 L39 25" stroke="#ffd23e"/>`),
};
const hsRow = (key, icon, pay, g, more) => rsqStationRow(Object.assign({ key, icon, gesture: "tap", pay }, g, more));
// the chest of the one in the basket (or the basket, while they climb in)
const hsRider = (m) => { const h = hrHook(m, m.s.line, m.s.lift, hsB); return h.setY(h.y - HRQ.grab + RSQ.person * 0.55); };
const hsUp = (j) => hsRow("up" + j, HS_UP(j), HSQ.pay.up[j - 1], hrPull(hsRider, (m) => [1, m.s.lift], () => [1, 1], (m) => 1 - m.s.lift), {
  gesture: "drag", done: (m) => m.s.got >= j, assist(m, dt) { hsReel(m, j, dt / HRQ.assist); },
  frame(m, g, dt) { return mkAlongStick(g, hrAxis(m, [1, 0], [1, 1])) ? hsReel(m, j, dt / HSQ.pull) || m.s.hop < 1 : false; },
  away(m, dt) { if (!(m.s.lift > 0) || m.s.hop < 1 || m.s.got >= j) return false; hsReel(m, j, dt / HRQ.reel); return true; },
  onDone(m) { if (j === 1) hsSurprise(m); } });
const HS_ROWS = [
  rsqWayRow({ key: "fly", icon: HS_ICON.fly, pay: HRQ.pay.fly, pts: (m) => hrWay({ x: state.x, y: state.y, z: state.z }, Object.assign(hrStation(m), { y: m.site.top + HRQ.over + 6 }), HRQ.stop) }),
  hsRow("hover", HS_ICON.hover, HRQ.pay.hover, { targets: () => RSQ_NONE, cue: () => null, ghost: () => null, frame: () => true, assist() {}, done: (m) => m.on && rsq.camU >= 1 }),
  hsRow("door", HR_ICON.door, HSQ.pay.door, hrTap("door", hrDoor, HRQ.touchBig), { frame(m, g) { if (mkTap(m.k, g, this.targets(m)) < 0) return false; m.s.doorOn = true; return true; }, assist(m) { m.s.doorOn = true; }, done: (m) => m.s.doorOn, onDone() { noiseBurstQuiet(); } }),
  hsRow("lower", HS_ICON.lower, HSQ.pay.lower, hrPull(hrHookNow, (m) => [m.s.line, 0], () => [1, 0], (m) => 1 - m.s.line), {
    gesture: "drag", assist(m, dt) { m.s.line = Math.min(1, m.s.line + dt / HRQ.assist); }, done: (m) => m.s.line >= 1,
    frame(m, g, dt) { if (!mkAlongStick(g, hrAxis(m, [0, 0], [1, 0]))) return false; m.s.line = Math.min(1, m.s.line + dt / HSQ.pull); return true; } }),
  hsUp(1), hsUp(2), hsUp(3),
  rsqWayRow({ key: "home", icon: HR_ICON.home, pay: HRQ.pay.home, enter(m) { const S = m.s; S.n = S.got = 3; S.lift = 1; S.inOn = true; S.in = 1; rsqStationOff(m); },
    pts: (m) => hrWay({ x: state.x, y: state.y, z: state.z }, { x: m.site.pad.x, y: m.site.pad.y + HSQ.pad.over, z: m.site.pad.z }, HSQ.pad.stop) }),
  Object.assign({}, HR_ROWS[HR_ROWS.length - 1], { pay: HSQ.pay.land, payFrame(m, g, dt) {
    const t = m.k.payT, S = m.s; for (const b of HSQ.show) if (S.beat < b[0] && t >= b[0]) { S.beat = b[0]; for (const w of b[1]) hsShow(m, w); }
    if (state.phase === "AIRBORNE" && t > 1) m.k.payT = Math.max(m.k.payT, HSQ.pay.land);   // (off again: it is over)
  } }),
];
function hsSurprise(m) {
  const n = m.parts.surprise; m.s.sup = 0.001;
  if (n === "whale") { synthBlip("sine", 130, 240, 1.1, 0.2, 0.2); noiseBurst(0.8, 900, 0.16, 1.3); } else if (n === "fish") [0, 0.2, 0.4, 0.6].forEach((w, i) => synthBlip("sine", 700 + i * 90, 1300 + i * 90, 0.12, 0.1, w)); else for (const w of [0.2, 0.75]) synthBlip("sawtooth", 620, 430, 0.32, 0.06, w);
}
function hsShow(m, w) {
  if (w === "fanfare") fanfare(); else if (w === "cheer") cheer(); else if (w === "confetti") confettiBurst();
  else if (w === "big") {
    m.s.big = 0.001;
    if (m.parts.end === "dance") for (let i = 0; i < 16; i++) { synthBlip("square", i % 2 ? 196 : 131, i % 2 ? 196 : 131, 0.16, 0.1, i * 0.27); synthBlip("triangle", [523, 659, 784, 659, 587, 698, 880, 698][i % 8], [523, 659, 784, 659, 587, 698, 880, 698][i % 8], 0.2, 0.12, i * 0.27 + 0.13); }
    else if (m.parts.end === "kites") whoosh(); else [784, 988, 1175, 1568].forEach((f, i) => synthBlip("triangle", f, f, 0.3, 0.13, i * 0.16));
  }
}

// ---- drawn every frame ------------------------------------------------------------------------------------------------------------------
// a point on the boat (its own right, up, ahead of the stern) in the world
const hsOn = (x, y, z, out) => out.set(x, y, z).applyMatrix4(hsr.boat.matrixWorld);
// a point by the pad as the last picture sees it: `u` m to the left of the helicopter on the glass, `v` m nearer
function hsHome(s, u, v, out) { const a = HRQ.payCam[0], c = Math.cos(a), d = Math.sin(a); return out.set(s.pad.x + (s.r.x * c - s.f.x * d) * u + (s.f.x * c + s.r.x * d) * v, s.pad.y, s.pad.z + (s.r.z * c - s.f.z * d) * u + (s.f.z * c + s.r.z * d) * v); }
function hsFrame(m, dt) {
  const k = m.k, S = m.s, s = m.site, t = state.gameT, live = m === rsq.m, last = k.rows.length - 1, i = live ? k.i : k.rows.length, p = m.parts;
  hsLift(m, dt); if (live && i === 0 && !state.exploding) hsKeepUp(m, dt);
  const h = hsH.copy(hrKitFrame(m, dt, live && !(k.phase === "pay" && i === last && k.payT > HRQ.out[0])));
  hsr.pad.visible = true; hsr.pad.position.set(s.pad.x, s.pad.y, s.pad.z); hsr.pad.rotation.y = s.h;
  // the boat, rocking; on the sandbank it leans
  const B = hsr.boat, sand = p.wrong === "sandbank"; B.visible = true;
  B.position.set(s.x, s.water + (sand ? 0.15 : 0.12 * Math.sin(t * 1.5)), s.z); B.rotation.set(sand ? 0.05 : 0.018 * Math.sin(t * 1.1), s.sh, sand ? -0.075 : 0.03 * Math.sin(t * 1.3 + 1));
  for (const n of HS_PARTS.wrong) hsr.hulls[n].visible = n === p.wrong;
  hsr.rag.visible = p.wrong === "sail"; hsr.rag.rotation.set(0.12 * Math.sin(t * 5), 0.55 * Math.sin(t * 3.3) + 0.25, 0);
  hsr.sand.visible = sand; hsr.sand.position.set(s.x, s.water, s.z); hsr.sand.rotation.y = s.sh; B.updateMatrixWorld(true);
  if (p.wrong === "engine" && !state.exploding && (S.puffT -= dt) <= 0) { S.puffT = HSQ.smoke[0]; hsOn(0, 2.6, 7.3, hsV); wakePuff(hsV.x, hsV.y, hsV.z, S.dark = S.dark === TUNE.palette.slate ? TUNE.palette.grey : TUNE.palette.slate, HSQ.smoke[1], HSQ.smoke[2], HSQ.smoke[3]); }
  // the basket on the hook: out of the door with the line
  const bk = hsr.basket, line = hr.kit.hook.visible, feet = h.y - HRQ.grab, grow = smoothstep(0, 0.12, S.line * S.vis); bk.visible = line && grow > 0.02;
  if (bk.visible) { bk.position.set(h.x, h.y - 0.35 - (HRQ.grab - 0.35) * grow, h.z); bk.scale.setScalar(grow); bk.rotation.y = s.sh + 0.12 * Math.sin(t * 1.6) * (S.lift > 0 ? 1 : 0); }
  // the crew
  const out = i >= last && (k.phase === "pay" || !live) && S.in >= 1, ot = live ? k.payT : k.payT + 9, face = s.sh - Math.PI / 2 + 0.3, crew = hsr.crews[p.who];
  for (let j = 0; j < 3; j++) hsOne(m, j, crew[j], out, ot, h, feet, face, t);
  hsScene(m, h, feet, dt, t, i >= 7, out, ot);
}
// how the parrot and the people are shown alike
function hsPut(m, j, g, x, y, z, h, k, t) { if (g) hsStand(g, x, y, z, h, k, t); else { const q = rpPut("seaparrot", x, y, z, h, HSQ.parrot * k); q.rotation.z = 0.16 * Math.sin(t * 9); } }
function hsOne(m, j, g, out, ot, h, feet, face, t) {   // the crew's j-th: in the boat, in the basket, in at the door, or out on the pad (the grandad's third is the parrot: no person)
  const S = m.s, s = m.site, Q = HSQ.queue[j], away = S.n > j; if (g) g.visible = false; else rpGet("seaparrot").visible = false;
  if (out && ot > HRQ.out[0] + j * HSQ.outGap) { const u = clamp((ot - HRQ.out[0] - j * HSQ.outGap) / HRQ.out[1], 0, 1), q = hsPlace(m, j, t, hsV), a = hsHome(s, 2.6, 0.8, hsD); hsPut(m, j, g, a.x + (q.x - a.x) * u, s.pad.y + (u < 1 ? Math.abs(Math.sin(u * Math.PI * 4)) * 0.6 : Math.abs(Math.sin(t * 5.5 + j * 1.1)) * 0.75), a.z + (q.z - a.z) * u, q.h, 1, t + j); return; }
  if (away || (state.exploding && S.n + (S.got > S.n ? 1 : 0) > j)) return;
  hsOn(Q[0], HSQ.deck, Q[1], hsV);
  if (S.n < j || S.hop <= 0) { hsPut(m, j, g, hsV.x, hsV.y + Math.abs(Math.sin(t * 4 + j * 1.7)) * 0.16, hsV.z, face, 1, t + j * 0.7); return; }
  if (S.hop < 1) { const u = smoothstep(0, 1, S.hop); hsPut(m, j, g, hsV.x + (h.x - hsV.x) * u, hsV.y + (feet + 0.16 - hsV.y) * u + Math.sin(u * Math.PI) * 1.5, hsV.z + (h.z - hsV.z) * u, face, 1, t); return; }
  const e = S.got > S.n ? smoothstep(0, 1, S.inP) : 0, d = hrDoor();
  hsPut(m, j, g, h.x + (d.x - h.x) * e, feet + 0.16 + (d.y - 1.1 - feet - 0.16) * e, h.z + (d.z - h.z) * e, face, 1 - 0.45 * e, t);
}
// where they stand at home, by the last picture: in a row toward the camera, or round and round in a ring
function hsPlace(m, n, t, out) {   // n: 0..2 the crew, 3 Granny, 4 the boy
  const s = m.site, S = m.s, P = HSQ.home[n];
  if (m.parts.end === "dance" && S.big > 0) { const a = S.big * 1.15 + n * Math.PI * 2 / 5, e = smoothstep(0, 1, S.big / 0.8), R = HSQ.ring; hsHome(s, P[0] + (R[0] + Math.cos(a) * R[2] - P[0]) * e, P[1] + (R[1] + Math.sin(a) * R[2] - P[1]) * e, out); } else hsHome(s, P[0], P[1], out);
  const a = HRQ.payCam[0], vx = s.f.x * Math.cos(a) + s.r.x * Math.sin(a), vz = s.f.z * Math.cos(a) + s.r.z * Math.sin(a); out.h = Math.atan2(-vx, -vz) + (m.parts.end === "dance" && S.big > 0 ? 0.5 * Math.sin(t * 5.5 + n) : 0); return out;
}
// what else there is to see: the surprise by the boat (and the cat, wherever it has got to), and home with what Granny has
function hsScene(m, h, feet, dt, t, home, out, ot) {
  const S = m.s, s = m.site, p = m.parts, Q = HSQ.sup; if (S.sup > 0) S.sup += dt; if (S.big > 0) S.big += dt;
  const u = S.sup > 0 ? clamp(S.sup / Q.t, 0, 1) : 0, far = s.sr;
  if (p.surprise === "whale" && u > 0) {
    const y = s.water + Q.whale[2] - (1 - smoothstep(0, 1, u)) * 6 + 0.25 * Math.sin(t * 1.2); hsV.set(s.x, y, s.z).addScaledVector(far, Q.whale[0]).addScaledVector(s.sf, Q.whale[1]);
    const g = rpPut("bigwhale", hsV.x, hsV.y, hsV.z, s.sh - Math.PI / 2 + Q.whale[3], Q.whale[4]); g.rotation.x = 0.1 * Math.sin(t * 1.2) + (1 - u) * 0.5;
    if (u >= 1 && (S.sup % 3) < 1.3 && (S.spout -= dt) <= 0 && !state.exploding) { S.spout = 0.07; wakePuff(hsV.x, hsV.y + 3.0 * Q.whale[4], hsV.z, TUNE.palette.white, 0.75, 9, 0.8); }
  }
  if (p.surprise === "fish" && u > 0) { hsV.set(s.x, s.water - 1.7 - (1 - u) * 3.5, s.z).addScaledVector(far, Q.fish[0]).addScaledVector(s.sf, Q.fish[1]); rpPut("shipfish", hsV.x, hsV.y, hsV.z, s.sh + Q.fish[2], Q.fish[3]).rotation.x = -t * 2.1; }
  if (p.surprise === "cat") hsCat(m, h, feet, t, out, ot);
  // home
  const all = home && !state.exploding; hsr.folk.forEach((g, j) => { g.visible = false; if (!all) return; const q = hsPlace(m, 3 + j, t, hsV); hsStand(g, q.x, s.pad.y + Math.abs(Math.sin(t * (out ? 6 : 4) + j)) * (out ? 0.7 : 0.25), q.z, q.h, 1, t + j); });
  if (p.end === "cake") { const g = rpGet("shipcake"); g.visible = false; if (home) { hsHome(s, HSQ.cake[0], HSQ.cake[1], hsV); rpPut("shipcake", hsV.x, s.pad.y, hsV.z, 0, HSQ.cake[2] * (1 + (S.big > 0 && S.big < 4 ? 0.04 * Math.sin(t * 14) : 0)));
    if (S.big > 0 && S.big < 4.5 && (S.spark -= dt) <= 0) { S.spark = 0.09; const c = TUNE.palette, a = t * 7.3, L = [c.red, c.warning, c.green, c.cyan, c.fire, RPC.pink]; S.sn = (S.sn || 0) + 1; wakePuff(hsV.x + Math.cos(a) * 0.9, s.pad.y + 4.4 * HSQ.cake[2], hsV.z + Math.sin(a) * 0.9, L[S.sn % 6], 0.45, 7, 1.3); } } }
  if (p.end === "kites") for (let j = 0; j < 3; j++) {
    const g = rpGet("shipkite:" + j); g.visible = false; if (!home) continue; const K = HSQ.kites[j], b = S.big > 0 ? smoothstep(0, 1, S.big / 2.2) : 0, a = t * (1 + b * 1.4) + j * 2.1;
    hsHome(s, K[0] + Math.sin(a) * (0.7 + b * 2.2), K[1], hsV); rpPut("shipkite:" + j, hsV.x, s.pad.y + K[2] + b * HSQ.kiteUp + Math.cos(a) * (0.4 + b * 1.8), hsV.z, hsPlace(m, 3, t, hsD).h, K[3]).rotation.z = 0.3 * Math.sin(a * 1.3) * (1 + b); }
}
function hsCat(m, h, feet, t, out, ot) {   // on the bow, till it hops along with the second one; at home, by Granny
  const S = m.s, s = m.site, k = HSQ.sup.cat[3], g = rpGet("shipcat"); g.visible = false;
  if (out) { if (ot > HRQ.out[0] + 1) { hsHome(s, HSQ.sup.catHome[0], HSQ.sup.catHome[1], hsV); rpPut("shipcat", hsV.x, s.pad.y + Math.abs(Math.sin(t * 6)) * 0.5, hsV.z, hsPlace(m, 3, t, hsD).h, k); } return; }
  if (S.n > 1 || (state.exploding && S.n + (S.got > S.n ? 1 : 0) > 1)) return;
  const C = HSQ.sup.cat; hsOn(C[0], C[1], C[2], hsV); if (S.n < 1 || S.hop <= 0) { rpPut("shipcat", hsV.x, hsV.y + (S.sup > 0 ? Math.abs(Math.sin(t * 5)) * 0.3 : 0), hsV.z, s.sh - Math.PI / 2 + 0.2, k); return; }
  // (on the basket's rim, on the camera's side)
  const u = smoothstep(0, 1, S.hop), e = S.got > S.n ? smoothstep(0, 1, S.inP) : 0, d = hrDoor(), x = h.x + s.sf.x * 1.0 + s.sr.x * 0.5, z = h.z + s.sf.z * 1.0 + s.sr.z * 0.5, y = feet + 1.0;
  const px = hsV.x + (x - hsV.x) * u, py = hsV.y + (y - hsV.y) * u + Math.sin(u * Math.PI) * 2, pz = hsV.z + (z - hsV.z) * u; rpPut("shipcat", px + (d.x - px) * e, py + (d.y - 0.8 - py) * e, pz + (d.z - pz) * e, s.sh - Math.PI / 2 + 0.2, k * (1 - 0.4 * e));
}
function hsShot(m) {
  const s = m.site, k = state.vp.size || 1, pts = [], P = (x, y, z) => { const v = new THREE.Vector3(x, y, z); pts.push(v); return v; };
  if (m.payShot) {
    const f = HRQ.payCam, top = m.parts.end === "kites" ? HSQ.cam.kites : HSQ.cam.home[2];
    for (const u of [HSQ.cam.home[0], HSQ.cam.home[1]]) for (const y of [0, top]) { hsHome(s, u, 0, hsV); P(hsV.x, s.pad.y + y, hsV.z); }
    return { fwd: new THREE.Vector3().addScaledVector(s.f, -Math.cos(f[0])).addScaledVector(s.r, -Math.sin(f[0])).setY(-f[1]).normalize(), pts };
  }
  const st = hrStation(m), y0 = st.y - hrOff();
  for (const a of [-5.4 * k, 5.4 * k]) for (const y of [-1, 2.6 * k]) P(st.x + s.sf.x * a, y0 + y, st.z + s.sf.z * a);
  for (const a of HSQ.cam.boat) P(s.x + s.sf.x * a, s.water - 0.6, s.z + s.sf.z * a);
  return { fwd: new THREE.Vector3().addScaledVector(s.sr, -1).setY(-HSQ.cam.down).normalize(), pts };
}

const HS_DEF = rsqRegister(Object.assign({}, HR_DEF, {   // (when it may call, how he is sent and held, how far he may go: the mountain rescue's)
  key: "littleboat", rows: HS_ROWS, build: hsBuild, world: hsWorld, hide: hsHide, frame: hsFrame, shot: hsShot, parts: HS_PARTS, where: HS_WHERE,
  site: (force, where) => hrSiteOf(hsr.sites, "littleboat.where", HS_WHERE, force, where),
  // two quick taps off the ring let him go: but the sea they touch is right beside him, nearer than the hold's own reach, so he is sent `flyOff` m that way
  fly(nx, ny) {
    HR_DEF.fly(nx, ny); const T = heli.target; if (!T) return;
    const dx = T.x - state.x, dz = T.z - state.z, d = Math.hypot(dx, dz), F = HSQ.flyOff; if (d >= F) return;
    const x = d > 1 ? dx / d : -Math.sin(state.heading), z = d > 1 ? dz / d : -Math.cos(state.heading);
    heli.target = { x: state.x + x * F, y: state.y, z: state.z + z * F }; heli.sky = true; heli.followPad = false;
  },
  begin(m) {
    hsr.site = m.site;
    m.s = { doorOn: false, door: 0, line: 0, off: 0, snap: false, lift: 0, inOn: false, in: 0, vis: 0, beat: -1, got: 0, n: 0, hop: 0, inP: 0, sup: 0, big: 0, puffT: 0, spout: 0, spark: 0 };
  },
  // (a bang: whoever was on the line is in, or back in the boat; the ones he has stay with him)
  bang(m) { const S = m.s; if (S.got > S.n) S.n = S.got; if (S.n >= 3) { S.lift = 1; S.inOn = true; S.in = 1; } else S.lift = 0; S.hop = S.inP = 0; hr.goP = hr.tgt = hr.climb = null; },
  flareAt: (m) => ({ x: m.site.x, y: m.site.top + 5, z: m.site.z }),
}));
