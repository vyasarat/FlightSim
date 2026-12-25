"use strict";
// ---------------------------------------------------------------------------
// WORKING RULES -- THE RESCUES' FIGURES (v286): the people's dress, the animals and the things the rescues' parts are made of
// (who needs help, what went wrong, the surprise, who is waiting). Each is ONE mesh, one draw (rsqMesh: noSolid, noShatter -- never a
// wall, never hit), feet or foot at 0, facing -z, in metres as big as it must be to be known from his vehicle in two seconds.
// rpGet(name) builds one the first time it is wanted (vkQuiet: the page's random stream is not touched) and keeps it, hidden; a
// name may end in ":2" for another of the same. Whoever shows one hides it (rpHide, in the def's hide). A picture, never a letter.
// ---------------------------------------------------------------------------
const RP = {}, rpHeld = {}, rpG = {};
function rpGeo() {
  if (rpG.B) return rpG;
  rpG.B = new THREE.BoxGeometry(1, 1, 1); rpG.S = new THREE.SphereGeometry(1, 14, 10); rpG.C = new THREE.CylinderGeometry(1, 1, 1, 14); rpG.K = new THREE.ConeGeometry(1, 1, 14);
  rpG.T = new THREE.TorusGeometry(1, 0.2, 8, 20); rpG.H = new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2); rpG.D = new THREE.DodecahedronGeometry(1, 0);
  return rpG;
}
// a part: shape letter, colour, where, how big, how turned
const rp = (g, c, p, s, r) => ({ g: rpGeo()[g], c, p, s: typeof s === "number" ? [s, s, s] : s, r });
const rpAt = (parts, dx, dy, dz, k) => parts.map(q => Object.assign({}, q, { p: [q.p[0] * k + dx, q.p[1] * k + dy, q.p[2] * k + dz], s: (q.s || [1, 1, 1]).map(v => v * k) }));   // (the same, moved and scaled)
const RPC = { pink: 0xf08fb0, purple: 0x8a5fd0, brown: 0x8a5a38, dark: 0x5a3a26, cream: 0xf3e2c0, seal: 0x6b7785, dolphin: 0x5f8fc0, leaf: 0x3f8f4a };
const rpEyes = (x, y, z, r) => [-1, 1].map(s => rp("S", TUNE.palette.ink, [s * x, y, z], r));
const rpLegs = (c, x, z, h, r) => [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([i, j]) => rp("C", c, [i * x, h / 2, j * z], [r, h, r]));

// ---- things ----------------------------------------------------------------------------------------------------------
function rpCake(k) {   // three white tiers with pink icing and cherries, a heart's red on top; its foot at 0, 3.4 k high
  const K = TUNE.palette, o = [];
  [[1.3, 0, 1.1], [0.95, 1.1, 1.0], [0.6, 2.1, 0.8]].forEach(([r, y, h], i) => {
    o.push(rp("C", K.white, [0, y + h / 2, 0], [r, h, r]), rp("C", RPC.pink, [0, y + h - 0.1, 0], [r * 1.05, 0.26, r * 1.05]));
    for (let j = 0; j < 8; j++) { const a = j * Math.PI / 4 + i * 0.4; o.push(rp("S", RPC.pink, [Math.cos(a) * r * 1.02, y + h - 0.32, Math.sin(a) * r * 1.02], [0.15, 0.26, 0.15])); }
  });
  o.push(rp("S", K.red, [-0.17, 3.12, 0], 0.27), rp("S", K.red, [0.17, 3.12, 0], 0.27)); return rpAt(o, 0, 0, 0, k);
}
function rpTuba(k) {   // a big gold bell looking up and forward, its coil below
  const K = TUNE.palette, g = K.warning, d = K.gold;
  return rpAt([rp("T", g, [0, 0.9, 0], [0.8, 1.0, 1.1]), rp("T", d, [0, 0.9, 0.22], [0.5, 0.66, 1.0]), rp("C", g, [0.75, 1.9, 0], [0.22, 1.9, 0.22]),
    { g: rpGeo().bell || (rpGeo().bell = new THREE.CylinderGeometry(1, 0.25, 1, 18, 1, false)), c: g, p: [0.75, 3.1, -0.1], s: [1.05, 1.1, 1.05], r: [-0.25, 0, 0] }, rp("C", K.rust, [0.75, 3.62, -0.24], [0.86, 0.06, 0.86], [-0.25, 0, 0]),
    rp("C", K.white, [-0.2, 1.1, -0.35], [0.1, 0.7, 0.1]), rp("C", K.white, [0.1, 1.1, -0.35], [0.1, 0.7, 0.1])], 0, 0, 0, k);
}
RP.balloon = () => {   // the hot air balloon, out of puff: its striped skin slumped, its basket on its side
  const K = TUNE.palette, o = [], c = [K.red, K.warning, K.sea, K.fire, K.green, RPC.purple];
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; o.push(rp("S", c[i % 6], [Math.cos(a) * 1.9, 0.9, Math.sin(a) * 1.9], [1.5, i % 2 ? 1.7 : 2.3, 1.5])); }
  o.push(rp("S", K.warning, [0, 1.9, 0], [1.9, 1.5, 1.9]), rp("B", RPC.brown, [3.9, 0.9, 0.6], [1.9, 1.7, 1.9], [0, 0.3, 0.5]), rp("B", RPC.dark, [3.1, 1.3, 0.35], [0.25, 2, 2.1], [0, 0.3, 0.5])); return o;
};
RP.snowball = () => { const K = TUNE.palette, o = [rp("S", K.white, [0, 2.7, 0], 3), rp("S", K.steel, [1.2, 1.4, -2.1], [0.7, 0.5, 0.5]), rp("S", K.steel, [-1.5, 3.6, -1.9], [0.6, 0.6, 0.5])];
  o.push(rp("C", RPC.brown, [0.5, 6.0, 0], [0.2, 1.2, 0.2], [0, 0, -0.25])); for (const [y, w] of [[6.9, 1.25], [7.7, 0.95], [8.4, 0.6]]) o.push(rp("K", RPC.leaf, [0.5 + (y - 6) * 0.25, y, 0], [w, 1.3, w], [0, 0, -0.25])); return o; };   // (it rolled over a little fir and took it along: twigs on its front made an angry face)
RP.ladder = () => { const K = TUNE.palette, o = [], one = (x, y, z, n, rz) => { const c = Math.cos(rz), s = Math.sin(rz), P = (a, b) => [x + a * c - b * s, y + a * s + b * c, z]; for (const a of [-0.8, 0.8]) o.push(rp("B", K.fire, P(a, n * 0.45), [0.32, n * 0.95, 0.32], [0, 0, rz])); for (let i = 0; i < n; i++) o.push(rp("B", K.warning, P(0, 0.4 + i * 0.9), [1.7, 0.24, 0.26], [0, 0, rz])); };
  one(-1.2, 0, 0, 6, 0.32); one(1.8, 0.3, -0.6, 5, -1.15); return o; };
RP.umbrella = () => { const K = TUNE.palette, o = [rp("C", K.ink, [0, 1.3, 0], [0.07, 2.6, 0.07]), rp("C", K.red, [0, 2.95, 0], [0.12, 0.4, 0.12])]; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; o.push(rp("S", i % 2 ? K.white : K.red, [Math.cos(a) * 0.95, 2.35, Math.sin(a) * 0.95], [0.72, 0.4, 0.72])); } o.push(rp("S", K.red, [0, 2.55, 0], [0.95, 0.35, 0.95])); return o; };
const rpBalls = (n, w) => { const K = TUNE.palette, c = [K.red, K.warning, K.sea, K.green, K.fire, RPC.pink], o = []; for (let i = 0; i < n; i++) { const a = i * 2.4, r = w * Math.sqrt(i / n), x = Math.cos(a) * r, z = Math.sin(a) * r, y = 3.4 + (i % 3) * 0.7; o.push(rp("S", c[i % 6], [x, y, z], [0.56, 0.68, 0.56]), rp("C", K.white, [x / 2, y / 2, z / 2], [0.025, y - 0.6, 0.025], [z / y, 0, -x / y])); } return o; };
RP.balls = () => rpBalls(6, 1.3);
RP.table = () => { const K = TUNE.palette, o = [rp("B", K.white, [0, 1.5, 0], [7, 0.25, 2.6]), rp("B", K.red, [0, 1.25, -1.32], [7, 0.6, 0.08]), rp("B", K.red, [0, 1.25, 1.32], [7, 0.6, 0.08])];   // a party's table: the cake, presents, balloons at both ends
  for (const x of [-3.1, 3.1]) o.push(rp("B", K.steel, [x, 0.7, 0], [0.25, 1.4, 2]), ...rpAt(rpBalls(5, 1.1), x, 1.2, 0, 1.15));
  o.push(...rpAt(rpCake(0.85), 0, 1.6, 0, 1)); for (const [x, c, d] of [[-1.9, K.sea, K.warning], [1.9, K.green, K.red]]) o.push(rp("B", c, [x, 2.1, 0], [1.1, 1, 1.1]), rp("B", d, [x, 2.12, 0], [0.25, 1.04, 1.14]), rp("S", d, [x, 2.7, 0], [0.4, 0.2, 0.25])); return o; };
RP.log = () => { const o = [rp("C", RPC.brown, [0, 1.1, 0], [1.1, 13, 1.1], [0, 0, Math.PI / 2]), rp("C", RPC.cream, [6.55, 1.1, 0], [1, 0.1, 1], [0, 0, Math.PI / 2])]; for (const [x, y, z, r] of [[-6, 2.2, 0, 2.8], [-8, 1.9, 1.7, 2.3], [-8.4, 2.4, -1.4, 2.4], [-10, 1.9, 0.2, 2.2]]) o.push(rp("D", r > 2.5 ? RPC.leaf : TUNE.palette.grassMid, [x, y, z], r)); return o; };
RP.weed = () => { const o = []; for (const s of [-1, 1]) for (let i = 0; i < 8; i++) { const z = -11 + i * 3.4, h = 3 + (i * 5 % 3); o.push(rp("S", i % 2 ? RPC.leaf : 0x57a845, [s * 4.75, 4.3 - h / 2, z], [0.4, h / 2 + 0.4, 1.15], [0.15 * (i % 3 - 1), 0, 0]), rp("S", RPC.leaf, [s * 3.7, 4.1, z + 1], [1.4, 0.35, 0.8])); } return o; };
RP.drum = () => { const K = TUNE.palette; return [rp("C", K.red, [0, 1.1, 0], [1.05, 0.9, 1.05], [Math.PI / 2, 0, 0]), rp("C", K.white, [0, 1.1, 0], [0.98, 0.96, 0.98], [Math.PI / 2, 0, 0]), rp("T", K.warning, [0, 1.1, -0.45], [1.05, 1.05, 0.5]), rp("T", K.warning, [0, 1.1, 0.45], [1.05, 1.05, 0.5])]; };
RP.tubas = () => rpTuba(0.8);
// ---- the places' own things (joined into one mesh with the rest of a place) ------------------------------------------------
function rpLight() { const K = TUNE.palette, o = []; for (let i = 0; i < 5; i++) { const r = 4 - i * 0.45; o.push(rp("C", i % 2 ? K.white : K.red, [0, 13 + i * 5, 0], [r, 5, r])); } return o.concat([rp("C", K.ink, [0, 35.8, 0], [3.2, 0.7, 3.2]), rp("C", K.warning, [0, 37.7, 0], [1.9, 3.2, 1.9]), rp("K", K.red, [0, 40.6, 0], [2.9, 2.8, 2.9])]); }
function rpPalm(h) { const o = []; for (let i = 0; i < 6; i++) o.push(rp("C", i % 2 ? RPC.brown : 0xa9784f, [i * i * 0.13, (i + 0.5) * h / 6, 0], [0.95 - i * 0.07, h / 6 + 0.3, 0.95 - i * 0.07], [0, 0, -0.05 * i])); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; o.push(rp("S", i % 2 ? RPC.leaf : TUNE.palette.green, [3.3 + Math.cos(a) * 3.4, h - 0.4, Math.sin(a) * 3.4], [3.9, 0.35, 1.05], [0, -a, -0.38])); } o.push(...[0, 2, 4].map(a => rp("S", RPC.dark, [3.3 + Math.cos(a) * 0.9, h - 0.9, Math.sin(a) * 0.9], 0.65))); return o; }
const rpPumpkin = (x, y, z, r) => [0, 1, 2].map(i => rp("S", i % 2 ? TUNE.palette.flame : TUNE.palette.fire, [x + Math.cos(i * 2.1) * r * 0.3, y + r * 0.7, z + Math.sin(i * 2.1) * r * 0.3], [r * 0.8, r * 0.78, r * 0.8])).concat(rp("C", RPC.leaf, [x, y + r * 1.55, z], [r * 0.14, r * 0.5, r * 0.14]));
const rpLily = (x, y, z, r, f) => [rp("C", TUNE.palette.green, [x, y, z], [r, 0.12, r])].concat(f ? [rp("S", RPC.pink, [x, y + 0.45, z], [r * 0.42, 0.45, r * 0.42]), rp("S", TUNE.palette.warning, [x, y + 0.85, z], r * 0.16)] : []);
const rpReed = (x, y, z, h) => [rp("C", RPC.leaf, [x, y + h / 2, z], [0.12, h, 0.12]), rp("C", RPC.brown, [x, y + h, z], [0.3, 1.5, 0.3])];

// ---- animals (all of them ours, round and friendly) -----------------------------------------------------------------------------
RP.goat = () => { const K = TUNE.palette, w = K.white; return [...rpLegs(K.steel, 0.26, 0.5, 0.75, 0.12), rp("S", w, [0, 1.1, 0.05], [0.5, 0.52, 0.85]), rp("S", w, [0, 1.75, -0.8], [0.32, 0.38, 0.45]), rp("S", RPC.pink, [0, 1.64, -1.2], [0.17, 0.14, 0.12]), rp("K", RPC.brown, [-0.17, 2.3, -0.66], [0.1, 0.65, 0.1], [0.5, 0, 0.15]), rp("K", RPC.brown, [0.17, 2.3, -0.66], [0.1, 0.65, 0.1], [0.5, 0, -0.15]), rp("K", K.steel, [0, 1.3, -1.05], [0.13, 0.45, 0.13], [Math.PI, 0, 0]), rp("S", w, [-0.42, 1.85, -0.7], [0.24, 0.1, 0.13]), rp("S", w, [0.42, 1.85, -0.7], [0.24, 0.1, 0.13]), rp("S", w, [0, 1.5, 0.9], [0.12, 0.25, 0.12]), ...rpEyes(0.2, 1.88, -1.1, 0.07)]; };
RP.dog = () => { const K = TUNE.palette, c = 0xc98a4a, d = RPC.dark; return [...rpLegs(c, 0.32, 0.62, 0.8, 0.16), rp("S", c, [0, 1.15, 0], [0.55, 0.52, 1.0]), rp("S", c, [0, 1.85, -0.95], [0.5, 0.48, 0.5]), rp("S", RPC.cream, [0, 1.7, -1.4], [0.28, 0.23, 0.34]), rp("S", K.ink, [0, 1.8, -1.7], 0.12), rp("S", RPC.pink, [0, 1.47, -1.52], [0.13, 0.2, 0.09]), rp("S", d, [-0.5, 1.75, -0.9], [0.14, 0.45, 0.24]), rp("S", d, [0.5, 1.75, -0.9], [0.14, 0.45, 0.24]), rp("C", K.red, [0, 1.5, -0.72], [0.45, 0.14, 0.45], [0.7, 0, 0]), rp("C", c, [0, 1.75, 1.05], [0.1, 0.9, 0.1], [0.5, 0, 0]), ...rpEyes(0.2, 2.0, -1.38, 0.08)]; };
RP.sheep = () => { const K = TUNE.palette, o = [...rpLegs(K.ink, 0.45, 0.6, 0.8, 0.15)]; for (let i = 0; i < 9; i++) { const a = i * 2.4; o.push(rp("S", K.white, [Math.cos(a) * 0.42, 1.4 + (i % 3) * 0.3, Math.sin(a) * 0.7], 0.62)); } return o.concat([rp("S", K.ink, [0, 1.95, -1.25], [0.36, 0.45, 0.42]), rp("S", K.white, [0, 2.4, -1.1], [0.42, 0.28, 0.36]), rp("S", K.ink, [-0.5, 2.05, -1.1], [0.28, 0.1, 0.14]), rp("S", K.ink, [0.5, 2.05, -1.1], [0.28, 0.1, 0.14]), rp("S", K.white, [-0.17, 2.08, -1.6], 0.11), rp("S", K.white, [0.17, 2.08, -1.6], 0.11), rp("S", K.ink, [-0.17, 2.08, -1.69], 0.06), rp("S", K.ink, [0.17, 2.08, -1.69], 0.06)]); };
RP.cow = () => { const K = TUNE.palette, w = K.white; return [...rpLegs(w, 0.62, 1.1, 1.4, 0.24), rp("S", w, [0, 2.2, 0], [1.05, 1.0, 1.9]), rp("S", K.ink, [0.62, 2.5, 0.5], [0.52, 0.62, 0.7]), rp("S", K.ink, [-0.65, 2.3, -0.4], [0.5, 0.6, 0.65]), rp("S", K.ink, [0.55, 2.4, -1.0], [0.45, 0.4, 0.4]), rp("S", RPC.pink, [0, 1.35, 0.8], [0.45, 0.35, 0.45]), rp("S", w, [0, 3.0, -1.95], [0.55, 0.65, 0.62]), rp("S", RPC.pink, [0, 2.72, -2.42], [0.45, 0.34, 0.3]), rp("K", RPC.cream, [-0.42, 3.75, -1.85], [0.13, 0.5, 0.13], [0, 0, 0.5]), rp("K", RPC.cream, [0.42, 3.75, -1.85], [0.13, 0.5, 0.13], [0, 0, -0.5]), rp("S", K.ink, [-0.8, 3.25, -1.8], [0.38, 0.16, 0.2]), rp("S", w, [0.8, 3.25, -1.8], [0.38, 0.16, 0.2]), rp("C", w, [0, 1.8, 1.95], [0.08, 1.5, 0.08], [0.2, 0, 0]), ...rpEyes(0.28, 3.2, -2.42, 0.1)]; };
const rpDuck = (c, b) => [rp("S", c, [0, 0.62, 0.1], [0.6, 0.52, 0.85]), rp("S", c, [0, 1.35, -0.5], 0.42), rp("S", b, [0, 1.28, -0.98], [0.26, 0.1, 0.28]), rp("S", c, [0, 0.95, 0.95], [0.28, 0.22, 0.3], [0.6, 0, 0]), rp("S", c, [-0.56, 0.72, 0.15], [0.14, 0.3, 0.5]), rp("S", c, [0.56, 0.72, 0.15], [0.14, 0.3, 0.5]), ...rpEyes(0.2, 1.48, -0.84, 0.07)];
RP.ducks = () => { const K = TUNE.palette, o = rpAt(rpDuck(K.white, K.fire), 0, 0, 0, 1.6); for (let i = 1; i < 5; i++) o.push(...rpAt(rpDuck(K.warning, K.fire), i % 2 ? 0.25 : -0.25, 0, 1.4 + i * 1.7, 0.95)); return o; };   // the mother and four behind her
RP.pig = () => { const p = RPC.pink, m = 0x7a4e30; return [...rpLegs(m, 0.55, 0.75, 0.8, 0.24), rp("S", p, [0, 1.4, 0], [0.95, 0.9, 1.35]), rp("S", m, [0, 0.95, 0.1], [0.9, 0.55, 1.25]), rp("S", p, [0, 1.75, -1.3], [0.66, 0.62, 0.55]), rp("C", 0xe06f96, [0, 1.65, -1.85], [0.3, 0.25, 0.3], [Math.PI / 2, 0, 0]), rp("S", m, [-0.1, 1.67, -1.99], 0.07), rp("S", m, [0.1, 1.67, -1.99], 0.07), rp("K", p, [-0.42, 2.35, -1.2], [0.24, 0.5, 0.12], [0, 0, 0.4]), rp("K", p, [0.42, 2.35, -1.2], [0.24, 0.5, 0.12], [0, 0, -0.4]), rp("T", p, [0, 1.7, 1.4], [0.22, 0.22, 0.5], [0, 0.6, 0]), ...rpEyes(0.27, 1.98, -1.75, 0.09)]; };
RP.frog = () => { const K = TUNE.palette, g = K.green; return [rp("S", g, [0, 0.85, 0], [1.1, 0.85, 1.1]), rp("S", RPC.cream, [0, 0.65, -0.55], [0.8, 0.6, 0.62]), rp("S", g, [-1.0, 0.5, 0.45], [0.42, 0.5, 0.75]), rp("S", g, [1.0, 0.5, 0.45], [0.42, 0.5, 0.75]), rp("S", g, [-0.95, 0.12, -0.6], [0.45, 0.12, 0.5]), rp("S", g, [0.95, 0.12, -0.6], [0.45, 0.12, 0.5]), rp("B", K.red, [0, 1.0, -1.03], [0.95, 0.09, 0.14]), ...[-1, 1].flatMap(s => [rp("S", g, [s * 0.5, 1.72, -0.35], 0.4), rp("S", K.white, [s * 0.5, 1.78, -0.62], 0.25), rp("S", K.ink, [s * 0.5, 1.78, -0.82], 0.13)])]; };
RP.goose = () => { const K = TUNE.palette, w = K.white; return [rp("S", w, [0, 0.8, 0.2], [0.8, 0.7, 1.15]), rp("S", w, [0, 1.15, 1.35], [0.35, 0.25, 0.45], [0.6, 0, 0]), rp("C", w, [0, 1.95, -0.62], [0.2, 1.9, 0.2], [-0.12, 0, 0]), rp("S", w, [0, 2.95, -0.8], [0.33, 0.32, 0.4]), rp("K", K.fire, [0, 2.9, -1.4], [0.2, 0.75, 0.16], [-Math.PI / 2, 0, 0]), rp("S", K.steel, [-0.74, 0.9, 0.3], [0.16, 0.45, 0.85]), rp("S", K.steel, [0.74, 0.9, 0.3], [0.16, 0.45, 0.85]), ...rpEyes(0.2, 3.05, -1.06, 0.07)]; };
RP.gull = () => { const K = TUNE.palette, w = K.white; return [rp("C", K.fire, [-0.12, 0.15, 0], [0.05, 0.3, 0.05]), rp("C", K.fire, [0.12, 0.15, 0], [0.05, 0.3, 0.05]), rp("S", w, [0, 0.6, 0.1], [0.36, 0.36, 0.62]), rp("S", w, [0, 1.12, -0.36], 0.28), rp("K", K.fire, [0, 1.08, -0.78], [0.1, 0.45, 0.1], [-Math.PI / 2, 0, 0]), rp("S", K.grey, [-0.35, 0.68, 0.22], [0.1, 0.24, 0.6]), rp("S", K.grey, [0.35, 0.68, 0.22], [0.1, 0.24, 0.6]), rp("S", K.ink, [0, 0.66, 0.78], [0.16, 0.08, 0.24]), ...rpEyes(0.17, 1.2, -0.55, 0.055)]; };
RP.seal = () => { const K = TUNE.palette, c = RPC.seal; return [rp("S", c, [0, 0.75, 0.35], [0.72, 0.68, 1.4]), rp("S", c, [0, 1.5, -0.55], [0.55, 0.95, 0.55], [-0.35, 0, 0]), rp("S", c, [0, 2.3, -0.85], [0.45, 0.42, 0.48]), rp("S", K.steel, [0, 2.15, -1.22], [0.28, 0.2, 0.2]), rp("S", K.ink, [0, 2.26, -1.4], 0.09), rp("S", K.steel, [0, 1.25, -0.95], [0.4, 0.7, 0.3]), rp("S", c, [-0.3, 0.3, 1.85], [0.45, 0.12, 0.5], [0, 0.5, 0]), rp("S", c, [0.3, 0.3, 1.85], [0.45, 0.12, 0.5], [0, -0.5, 0]), ...rpEyes(0.22, 2.45, -1.2, 0.09)]; };
RP.sealArm = () => [rp("S", RPC.seal, [0, -0.5, 0], [0.13, 0.62, 0.3])];
RP.dolphin = () => { const c = RPC.dolphin, w = TUNE.palette.white; return [rp("S", c, [0, 0, 0], [0.62, 0.62, 1.7]), rp("S", w, [0, -0.2, -0.15], [0.5, 0.5, 1.35]), rp("S", c, [0, -0.05, -1.75], [0.2, 0.17, 0.55]), rp("K", c, [0, 0.75, 0.2], [0.16, 0.85, 0.5], [0.5, 0, 0]), rp("S", c, [0, 0, 1.85], [0.95, 0.1, 0.35]), rp("S", c, [0, 0, 1.55], [0.2, 0.26, 0.5]), rp("S", c, [-0.65, -0.3, -0.4], [0.5, 0.09, 0.24], [0, 0.4, 0.4]), rp("S", c, [0.65, -0.3, -0.4], [0.5, 0.09, 0.24], [0, -0.4, -0.4]), ...rpEyes(0.46, 0.12, -1.15, 0.08)]; };
RP.octopus = () => { const K = TUNE.palette, c = RPC.purple, o = [rp("S", c, [0, 3.4, 0], [2.1, 2.5, 2.0]), rp("S", c, [0, 1.6, 0], [1.6, 1.0, 1.6])];   // sleepy: its eyes half shut; the arms reach out over what it hugs (-z)
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; for (let j = 0; j < 5; j++) { const r = 1.3 + j * 0.85; o.push(rp("S", j % 2 ? 0xa27fe0 : c, [Math.cos(a + j * 0.13) * r, 1.2 - j * 0.12 + 0.35 * Math.sin(j * 1.7 + i), Math.sin(a + j * 0.13) * r], 0.62 - j * 0.08)); } }
  for (const s of [-1, 1]) o.push(rp("S", K.white, [s * 0.8, 3.4, -1.65], [0.6, 0.6, 0.35]), rp("S", K.ink, [s * 0.8, 3.2, -1.97], [0.26, 0.26, 0.12]), rp("S", c, [s * 0.8, 3.75, -1.72], [0.68, 0.42, 0.42])); o.push(rp("B", K.ink, [0, 2.5, -1.85], [0.7, 0.12, 0.2])); return o; };

// ---- people in their dress: what a rsqPerson wears more (js/rescuekit.js rsqPerson's last argument) -----------------------------------
const rpDress = {
  painter: () => { const K = TUNE.palette; return [rp("C", K.red, [0.08, 2.52, 0.03], [0.58, 0.14, 0.58], [0, 0, -0.2]), rp("S", K.red, [0.12, 2.65, 0.03], 0.11), rp("B", RPC.brown, [0, 1.55, 0.75], [2.5, 1.95, 0.12]), rp("B", K.white, [0, 1.55, 0.82], [2.3, 1.75, 0.1]), rp("B", K.white, [0, 1.55, 0.68], [2.3, 1.75, 0.1]),
    ...[0.9, 0.6].flatMap(z => [rp("S", K.warning, [0.62, 2.0, z], [0.3, 0.3, 0.04]), rp("S", K.green, [-0.45, 1.05, z], [0.65, 0.4, 0.04]), rp("S", K.sea, [0.5, 1.0, z], [0.62, 0.3, 0.05])])]; },   // a red beret, and the big picture on their back
  baker: () => { const K = TUNE.palette; return [rp("C", K.white, [0, 2.65, 0], [0.4, 0.5, 0.4]), ...[0, 1, 2, 3, 4].map(i => rp("S", K.white, [Math.cos(i * 1.26) * 0.3, 2.98, Math.sin(i * 1.26) * 0.3], 0.31)), ...rpAt(rpCake(0.78), 0, 0.75, -1.3, 1), rp("C", K.steel, [0, 0.72, -1.3], [1.2, 0.08, 1.2])]; },   // the tall white hat, the wedding cake held in front
  tuba: () => { const K = TUNE.palette; return [rp("C", K.red, [0, 2.6, 0], [0.42, 0.5, 0.42]), rp("C", K.warning, [0, 2.4, 0], [0.45, 0.1, 0.45]), rp("S", K.white, [0, 3.0, -0.1], [0.12, 0.3, 0.12]), ...rpAt(rpTuba(0.95), 0.05, 0.25, -0.4, 1)]; },   // a bandsman's tall red hat, the tuba round them
  band: () => { const K = TUNE.palette; return [rp("C", K.red, [0, 2.6, 0], [0.42, 0.5, 0.42]), rp("C", K.warning, [0, 2.4, 0], [0.45, 0.1, 0.45]), rp("S", K.white, [0, 3.0, -0.1], [0.12, 0.3, 0.12])]; },
  drum: () => rpDress.band().concat(rpAt(RP.drum(), 0, 0.15, -0.95, 0.95)),
  party: () => { const K = TUNE.palette; return [rp("K", K.warning, [0, 2.95, 0], [0.32, 0.9, 0.32]), rp("S", K.red, [0, 3.42, 0], 0.15)]; },
};

// ---- kept, shown, put away -----------------------------------------------------------------------------------------------------------------
function rpGet(name) {
  let g = rpHeld[name]; if (g) return g;
  vkQuiet(0, () => { g = rsqMesh(RP[name.split(":")[0]]()); g.rotation.order = "YXZ"; g.visible = false; scene.add(g); }); return rpHeld[name] = g;
}
// shown this frame at (x, y, z), its nose to heading h, k times its size
function rpPut(name, x, y, z, h, k) { const g = rpGet(name); g.visible = true; g.position.set(x, y, z); g.rotation.set(0, h || 0, 0); g.scale.setScalar(k || 1); return g; }
// whoever is waiting for him, `n` animals: standing and hopping, or -- `glad` -- racing round and round in a ring of radius r (dogs), jumping (the rest)
function rpAnimals(kind, n, x, y, z, h, glad, r, k) {
  const t = state.gameT;
  for (let j = 0; j < n; j++) {
    const run = glad && kind === "dog", a = run ? t * 2.6 + j * Math.PI * 2 / n : 0, w = (j - (n - 1) / 2) * r * 0.95, c = Math.cos(h), s = Math.sin(h);
    const g = rpPut(kind + ":" + j, run ? x + Math.cos(a) * r : x + w * c, y + (glad ? Math.abs(Math.sin(t * (run ? 9 : 6) + j)) * (run ? 0.45 : 1.3) : Math.abs(Math.sin(t * 4 + j * 1.3)) * 0.25), run ? z + Math.sin(a) * r : z - w * s, run ? Math.PI - a : h, k);
    if (!run && kind === "dog") g.rotation.z = 0.1 * Math.sin(t * 14 + j);
  }
}
function rpHide() { for (const n in rpHeld) rpHeld[n].visible = false; }
