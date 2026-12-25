"use strict";
// ---------------------------------------------------------------------------
// WORKING RULES -- CAPTAIN KITE AND THE CAT ON THE ROOF (v293; the parent, 2026-12-24: "Captain Kite: a cat on a roof"). A DEF of the rescue
// kit made with kitemission.js (read its rules first: the rows, the places, every way out). This file owns the three cats, what they sit
// on, the pigeons, the cardboard box and the three endings.
//
// SHE IS SHY, NEVER FRIGHTENED, and never falls: she purrs, she hides, she hops for fun, and she climbs on to him by herself.
// THE STEPS: find her; the surprise (asleep: a tickle / pigeons all round her: they fly up / she hops into a box on the next roof: hello,
// and after her); up on to his head; down to whoever is waiting; into their arms; the big soft ending with all the cats of the street.
// THE PARTS (KC_PARTS): `who` the cat and whose she is, `where` what she sits on (TUNE.rescue.cat.spots: roofs surveyed clear for her, for Kite
// beside her and for the picture; the one about `start` m away is used), `sur` the surprise, `end`. voice.js says each part's own line.
// THE CALL SHOWS HER FACE: a round white card with this very cat on it, at the ring (kcSign, TUNE.rescue.cat.sign), till he sets off; a finger on it is one on the ring.
// Another cat: a row in KC_CATS, an owner in kitemission.js kmWho, its lines in VOICE.md. Another roof: a row in `spots` (scripts/kite_missions_survey.js finds them).
// ---------------------------------------------------------------------------
const KC = RSQ.cat;
const KC_PARTS = { who: ["pumpkin", "socks", "button"], where: ["tower", "garden", "washing"], sur: ["sleep", "birds", "hop"], end: ["milk", "wool", "nap"] };
const KC_CATS = {   // fur, its light part, the paws, the stripes, the collar; round / small / fluffy
  pumpkin: { c: 0xe8893a, c2: 0xf6d9a8, paw: 0xf6d9a8, dark: 0xb85a1c, collar: "teal", eye: 0x7fd66a, w: 1.28, head: 1.0, ear: 0.9, k: 1.5, ride: 0.6, voice: 1, own: "baker" },
  socks: { c: 0x2b2f38, c2: 0x3d434f, paw: 0xf2f4f7, dark: null, collar: "red", eye: 0xffd23e, w: 0.82, head: 1.08, ear: 1.35, k: 1.35, ride: 0.62, voice: 1.45, own: "girl" },
  button: { c: 0x8fa3cc, c2: 0xf2f4f7, paw: 0xf2f4f7, dark: null, collar: "blue", eye: 0x5fb8ff, w: 1.1, head: 1.04, ear: 0.85, k: 1.5, ride: 0.58, voice: 0.85, own: "granny", fluff: true },
};
const kc = { cats: {}, signs: {}, sign: { m: null, i: 0, u: 0, v: 0, t: 0 }, props: {}, ends: {}, c: null, mob: null, birds: null, bs: [], g: { x: 0, y: 0, z: 0 }, r: { x: 0, y: 0, z: 0 } };

// ---- the cats --------------------------------------------------------------------------------------------------------------------------
// sitting, feet at 0, facing -z, about 2.5 high: body, head (it turns), lids (asleep), tail (it swishes)
function kcBody(o) {
  const w = o.w, p = [rp("S", o.c, [0, 0.8, 0.12], [0.62 * w, 0.82, 0.6 * w]), rp("S", o.c2, [0, 0.76, -0.2 * w], [0.42 * w, 0.6, 0.38 * w])];
  for (const s of [-1, 1]) p.push(rp("S", o.c, [s * 0.5 * w, 0.36, 0.3], [0.3 * w, 0.38, 0.46]), rp("C", o.c, [s * 0.24 * w, 0.45, -0.45 * w], [0.13, 0.8, 0.13]), rp("S", o.paw, [s * 0.24 * w, 0.13, -0.56 * w], [0.18, 0.14, 0.26]), rp("S", o.paw, [s * 0.56 * w, 0.11, -0.16], [0.18, 0.12, 0.28]));
  if (o.dark) for (let i = 0; i < 4; i++) { const y = 0.5 + i * 0.25, r = 0.635 * w * Math.sqrt(1 - Math.pow((y - 0.8) / 0.84, 2)); p.push(rp("T", o.dark, [0, y, 0.15], [r * 0.86, r * 0.86, 0.36], [Math.PI / 2, 0, 0])); }
  if (o.fluff) for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283; p.push(rp("S", i % 2 ? o.c2 : o.c, [Math.sin(a) * 0.52, 1.3 + 0.08 * (i % 3), -0.02 - Math.cos(a) * 0.46], [0.27, 0.34, 0.27])); }
  p.push(rp("T", TUNE.palette[o.collar], [0, 1.48, -0.04], [0.38 * (o.fluff ? 1.25 : 1), 0.38 * (o.fluff ? 1.2 : 1), 0.7], [Math.PI / 2, 0, 0]), rp("S", TUNE.palette.warning, [0, 1.36, -0.5 * (o.fluff ? 1.25 : 1)], 0.14));
  return p;
}
function kcHead(o) {   // its neck at 0
  const K = TUNE.palette, p = [rp("S", o.c, [0, 0.44, 0], [0.68, 0.57, 0.56]), rp("S", o.c2, [0, 0.25, -0.42], [0.35, 0.24, 0.26]), rp("S", RPC.pink, [0, 0.37, -0.67], [0.11, 0.08, 0.07]), rp("B", K.ink, [0, 0.2, -0.665], [0.03, 0.14, 0.03])];
  for (const s of [-1, 1]) {
    p.push(rp("S", K.white, [s * 0.27, 0.53, -0.43], [0.215, 0.24, 0.14]), rp("S", o.eye, [s * 0.27, 0.53, -0.47], [0.18, 0.21, 0.13]), rp("S", K.ink, [s * 0.255, 0.53, -0.56], [0.085, 0.16, 0.06]), rp("S", K.white, [s * 0.255 + 0.05, 0.62, -0.61], 0.04),
      rp("K", o.c, [s * 0.42, 0.9 + 0.12 * o.ear, 0.02], [0.24, 0.5 * o.ear, 0.15], [0, 0, -s * 0.26]), rp("K", RPC.pink, [s * 0.415, 0.88 + 0.1 * o.ear, -0.08], [0.14, 0.34 * o.ear, 0.08], [0, 0, -s * 0.26]));
    for (const i of [-1, 0, 1]) p.push(rp("B", o.c === 0x2b2f38 ? K.white : K.ink, [s * 0.62, 0.26 + i * 0.09, -0.52], [0.52, 0.022, 0.022], [0, 0, s * i * 0.2]));
    if (o.fluff) p.push(rp("S", o.c2, [s * 0.58, 0.24, -0.08], [0.24, 0.3, 0.28]), rp("S", o.c, [s * 0.66, 0.42, 0.06], [0.2, 0.26, 0.26]));
  }
  if (o.dark) for (const x of [-0.17, 0, 0.17]) p.push(rp("S", o.dark, [x, 0.93, -0.18], [0.055, 0.1, 0.26]));
  return p.map(q => Object.assign(q, { p: q.p.map(v => v * o.head), s: q.s.map(v => v * o.head) }));
}
function kcLids(o) { const p = []; for (const s of [-1, 1]) p.push(rp("S", o.c, [s * 0.27, 0.53, -0.47], [0.225, 0.25, 0.165]), rp("B", o.c === 0x2b2f38 ? TUNE.palette.white : TUNE.palette.ink, [s * 0.35, 0.47, -0.63], [0.17, 0.05, 0.04], [0, 0, s * 0.35]), rp("B", o.c === 0x2b2f38 ? TUNE.palette.white : TUNE.palette.ink, [s * 0.19, 0.47, -0.645], [0.17, 0.05, 0.04], [0, 0, -s * 0.35])); return p.map(q => Object.assign(q, { p: q.p.map(v => v * o.head), s: q.s.map(v => v * o.head) })); }
function kcTail(o) { const p = [], f = o.fluff ? 1.9 : 1; for (let i = 0; i < 9; i++) { const a = i * 0.28; p.push(rp("S", i > 7 ? o.paw : o.dark && i % 2 ? o.dark : o.c, [0, 0.16 + Math.sin(a * 0.8) * i * 0.17, 0.2 + i * 0.17 - i * i * 0.012], [0.13 * f, 0.15 * f, 0.17 * f])); } return p; }
for (const n in KC_CATS) kmLater(() => {
  const o = KC_CATS[n], g = new THREE.Group(), body = rsqMesh(kcBody(o)), head = rsqMesh(kcHead(o)), lids = rsqMesh(kcLids(o)), tail = rsqMesh(kcTail(o));
  head.position.set(0, 1.42, -0.12); head.add(lids); tail.position.set(0, 0.1, 0.5 * o.w); head.rotation.order = "YXZ"; g.add(body, head, tail); kmPut(g); g.visible = false;
  kc.cats[n] = { g, body, head, lids, tail, o, st: "away", t: 0, x: 0, y: 0, z: 0, h: 0, k: o.k, look: 0, nod: 0, sq: 1, a: null, arc: null };
});
// her face on its card, its middle at 0: flat colours, as the strip's pictures are, and drawn over everything but the yellow arrow
for (const n in KC_CATS) kmLater(() => {
  const K = TUNE.palette, C = new THREE.CylinderGeometry(1, 1, 1, 40), F = KC.sign.face, card = (c, r, z) => ({ g: C, c, p: [0, 0, z], s: [r, 0.06, r], r: [Math.PI / 2, 0, 0] });
  const g = kc.signs[n] = kmPut(new THREE.Mesh(rsqMerge([card(K.ink, F.edge, 0.95), card(K.white, F.card, 0.85), ...kcHead(KC_CATS[n]).map(q => Object.assign(q, { p: [q.p[0], q.p[1] - F.mid, q.p[2]] }))]), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, transparent: true }))); g.renderOrder = 40;
});

// ---- what she sits on: its foot at 0 on the roof, her seat at KC.seat[name] ------------------------------------------------------------------
const KC_PROP = {
  tower() {   // a wooden water tower with a flat lid
    const K = TUNE.palette, p = [], w = 0xa8693c; for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) p.push(rp("C", K.slate, [x * 1.6, 1.1, z * 1.6], [0.2, 2.2, 0.2])); p.push(rp("C", K.slate, [0, 2.3, 0], [2.7, 0.3, 2.7]), rp("C", w, [0, 4.1, 0], [2.4, 3.4, 2.4]));
    for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; p.push(rp("B", i % 2 ? 0x8a5a38 : 0xbd7c4a, [Math.cos(a) * 2.38, 4.1, Math.sin(a) * 2.38], [0.12, 3.4, 0.8], [0, -a, 0])); }
    for (const y of [2.9, 4.1, 5.3]) p.push(rp("T", K.steel, [0, y, 0], [2.48, 2.48, 0.5], [Math.PI / 2, 0, 0])); p.push(rp("C", K.red, [0, 5.95, 0], [2.75, 0.3, 2.75])); return p;
  },
  garden() {   // a garden on the roof: boxes of big flowers round a bench, and a stripy sunshade
    const K = TUNE.palette, p = [rp("B", K.grassMid, [0, 0.06, 0], [6.4, 0.12, 5.4]), rp("B", 0x9a6238, [0, 0.95, 0], [2.6, 0.22, 1.3])], fl = [K.red, K.warning, RPC.pink, K.white, K.fire]; for (const s of [-1, 1]) p.push(rp("B", 0x7a4b28, [s * 1.0, 0.45, 0], [0.24, 0.9, 1.1]));
    for (const [x, z, a, l] of [[0, 2.3, 0, 6], [-2.9, 0.2, Math.PI / 2, 3.6], [2.9, 0.2, Math.PI / 2, 3.6]]) { p.push(rp("B", 0x7a4b28, [x, 0.45, z], [l, 0.8, 0.85], [0, a, 0])); const n = Math.round(l * 1.3); for (let i = 0; i < n; i++) { const u = (i + 0.5) / n - 0.5, X = x + (a ? 0 : u * l), Z = z + (a ? u * l : 0), y = 1.45 + (i * 7 % 3) * 0.28; p.push(rp("C", RPC.leaf, [X, y / 2 + 0.4, Z], [0.07, y - 0.6, 0.07]), rp("S", fl[(i + (a ? 2 : 0)) % 5], [X, y, Z], [0.36, 0.3, 0.36]), rp("S", i % 2 ? K.warning : K.rust, [X, y + 0.12, Z], [0.17, 0.24, 0.17])); } }
    p.push(rp("C", K.white, [1.95, 2.3, 1.2], [0.08, 4.6, 0.08])); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; p.push(rp("S", i % 2 ? K.white : K.teal, [1.95 + Math.cos(a) * 0.95, 4.5, 1.2 + Math.sin(a) * 0.95], [0.85, 0.42, 0.85])); } p.push(rp("S", K.red, [1.95, 4.95, 1.2], 0.2)); return p;
  },
  washing() {   // the washing, out to dry: stripy pyjamas, spotted pants, socks; she sits in the basket
    const K = TUNE.palette, p = [], y = 5.2; for (const s of [-1, 1]) p.push(rp("C", K.white, [s * 3.6, 2.8, 1], [0.12, 5.6, 0.12]), rp("B", K.white, [s * 3.6, y + 0.2, 1], [0.16, 0.16, 1.5])); p.push(rp("C", K.white, [0, y, 1], [0.05, 7.2, 0.05], [0, 0, Math.PI / 2]));
    for (let i = 0; i < 5; i++) p.push(rp("B", i % 2 ? K.white : K.blue, [-2.35, y - 0.25 - i * 0.36, 1], [1.5, 0.36, 0.1])); for (const s of [-1, 1]) p.push(rp("B", K.blue, [-2.35 + s * 0.95, y - 0.5, 1], [0.6, 0.55, 0.1], [0, 0, s * 0.5]));   // the pyjama jacket
    p.push(rp("B", K.warning, [-0.15, y - 0.45, 1], [1.5, 0.9, 0.1])); for (const s of [-1, 1]) p.push(rp("B", K.warning, [-0.15 + s * 0.45, y - 1.05, 1], [0.6, 0.6, 0.1])); for (const [a, b] of [[-0.45, -0.3], [0.3, -0.35], [0, -0.7], [-0.5, -1.0], [0.5, -1.05]]) p.push(rp("S", K.red, [-0.15 + a, y + b, 1], [0.14, 0.14, 0.09]));   // the spotted pants
    for (const [x, c] of [[1.25, K.red], [1.95, K.green], [2.65, K.fire]]) p.push(rp("B", c, [x, y - 0.65, 1], [0.42, 1.3, 0.12]), rp("B", c, [x + 0.2, y - 1.35, 1], [0.8, 0.4, 0.14]), rp("B", K.white, [x, y - 0.15, 1], [0.44, 0.24, 0.14]));   // socks
    p.push(rp("C", 0xc58a4e, [0, 0.62, -0.9], [1.35, 1.2, 1.15]), rp("T", 0x9a6238, [0, 1.2, -0.9], [1.36, 1.16, 0.7], [Math.PI / 2, 0, 0]), rp("T", 0x9a6238, [0, 0.6, -0.9], [1.36, 1.16, 0.6], [Math.PI / 2, 0, 0]), rp("S", K.white, [0.2, 1.18, -0.8], [1.05, 0.28, 0.85]), rp("S", K.cyan, [-0.5, 1.24, -1.1], [0.5, 0.25, 0.45])); return p;
  },
  box() {   // a cardboard box, its flaps open: of course
    const b = 0xc99a62, d = 0xa97c48, p = [rp("B", d, [0, 0.08, 0], [2.7, 0.16, 2.5])]; for (const s of [-1, 1]) p.push(rp("B", b, [s * 1.35, 0.72, 0], [0.12, 1.44, 2.6]), rp("B", b, [0, 0.72, s * 1.27], [2.8, 1.44, 0.12]), rp("B", d, [s * 1.75, 1.42, 0], [0.95, 0.1, 2.4], [0, 0, -s * 0.5]), rp("B", d, [0, 1.42, s * 1.68], [2.5, 0.1, 0.95], [s * 0.5, 0, 0]));
    p.push(rp("S", TUNE.palette.red, [-0.2, 0.75, -1.33], [0.24, 0.24, 0.04]), rp("S", TUNE.palette.red, [0.2, 0.75, -1.33], [0.24, 0.24, 0.04]), rp("K", TUNE.palette.red, [0, 0.42, -1.33], [0.38, 0.5, 0.04], [Math.PI, 0, 0])); return p;
  },
};
for (const n in KC_PROP) kmLater(() => { kc.props[n] = kmPut(rsqMesh(KC_PROP[n]())); });

// ---- the ending's big things, their middle on the ground at 0 --------------------------------------------------------------------------------
const KC_END = {
  milk() { const K = TUNE.palette, r = KC.big.milk; return [rp("C", K.white, [0, 0.35, 0], [r * 0.62, 0.7, r * 0.62]), { g: new THREE.CylinderGeometry(1, 0.62, 1, 30), c: K.white, p: [0, 1.0, 0], s: [r, 1.1, r] }, { g: new THREE.TorusGeometry(1, 0.06, 8, 36), c: K.sea, p: [0, 1.55, 0], r: [Math.PI / 2, 0, 0], s: [r, r, 4] }, rp("C", 0xfffdf4, [0, 1.52, 0], [r * 0.93, 0.12, r * 0.93]), ...Array.from({ length: 14 }, (q, i) => rp("S", K.sea, [Math.cos(i * 0.4488) * r * 0.86, 1.02, Math.sin(i * 0.4488) * r * 0.86], [0.3, 0.3, 0.3]))]; },
  wool() { const r = KC.big.wool, p = [{ g: new THREE.SphereGeometry(1, 24, 18), c: RPC.pink, p: [0, 0, 0], s: [r, r, r] }], T = new THREE.TorusGeometry(1, 0.045, 6, 40), c = [0xe0608c, 0xf7b4cb, RPC.pink]; for (let i = 0; i < 15; i++) p.push({ g: T, c: c[i % 3], p: [0, 0, 0], r: [i * 0.42, i * 1.13, i * 0.7], s: [r, r, r] }); return p; },   // (about its own middle: it rolls)
  nap() { const K = TUNE.palette, r = KC.big.nap, p = [rp("S", RPC.purple, [0, 1.0, 0], [r, 1.0, r * 0.82]), rp("S", 0xa27fe0, [0, 1.45, 0], [r * 0.8, 0.72, r * 0.62]), rp("S", K.warning, [0, 2.1, 0], [0.4, 0.2, 0.4])]; for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) p.push(rp("S", K.warning, [x * r * 0.74, 0.9, z * r * 0.6], 0.42), rp("K", K.warning, [x * r * 0.86, 0.6, z * r * 0.7], [0.36, 1.0, 0.36], [0, 0, x * 0.9])); return p; },
};
for (const n in KC_END) kmLater(() => { kc.ends[n] = kmPut(rsqMesh(KC_END[n]())); });
// the cats of the street (one draw: white fur, each its own colour), and the pigeons, sitting and flying (one draw each)
kmLater(() => {
  const o = { c: 0xffffff, c2: 0xffffff, paw: 0xffffff, dark: 0xd2d2d2, collar: "red", eye: 0xffffff, w: 1, head: 1, ear: 1 }, at = (L, x, y, z) => L.map(q => Object.assign(q, { p: [q.p[0] + x, q.p[1] + y, q.p[2] + z] }));
  const im = (g, n) => { const m = kmPut(new THREE.InstancedMesh(rsqMerge(g), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: RSQ.lift }), n)); m.setColorAt(0, kmC.set(TUNE.palette.white)); m.count = 0; m.frustumCulled = false; return m; };
  const S = new THREE.SphereGeometry(1, 9, 6), few = (L) => L.map(q => q.g === rpGeo().S ? Object.assign(q, { g: S }) : q);   // (eight of them: rounder than they need be, one of them alone)
  kc.mob = im(few([...kcBody(o), ...at(kcHead(o), 0, 1.42, -0.12), ...at(kcTail(o), 0, 0.1, 0.5)]), KC.mob);
  const K = TUNE.palette, b = [rp("S", 0x8f9bb0, [0, 0.62, 0.05], [0.34, 0.34, 0.56]), rp("S", 0x5c8f86, [0, 0.95, -0.36], [0.22, 0.3, 0.22]), rp("S", 0x8f9bb0, [0, 1.2, -0.44], [0.22, 0.22, 0.24]), rp("K", K.flame, [0, 1.17, -0.72], [0.07, 0.2, 0.07], [-Math.PI / 2, 0, 0]), rp("S", K.fire, [-0.16, 1.25, -0.52], 0.06), rp("S", K.fire, [0.16, 1.25, -0.52], 0.06), rp("B", 0x6f7b90, [0, 0.62, 0.72], [0.34, 0.08, 0.5])];
  kc.sit = im(b.concat([-1, 1].flatMap(s => [rp("C", K.fire, [s * 0.12, 0.16, 0], [0.04, 0.32, 0.04]), rp("S", 0x7683a0, [s * 0.3, 0.68, 0.12], [0.1, 0.26, 0.48])])), KC.birds.n);
  kc.fly = im(b.concat([-1, 1].map(s => rp("S", K.steel, [s * 0.85, 0.75, 0.05], [0.72, 0.06, 0.36]))), KC.birds.n);
  kc.bs = Array.from({ length: KC.birds.n }, () => ({ x: 0, y: 0, z: 0, h: 0, a: 0, r: 0 }));
});

// ---- sounds ------------------------------------------------------------------------------------------------------------------------------------
function kcMew(v, big) { synthBlip("triangle", 560 * v, 900 * v, 0.14, 0.16, 0); synthBlip("triangle", 900 * v, 480 * v, big ? 0.5 : 0.3, 0.16, 0.13); synthBlip("sine", 1800 * v, 960 * v, 0.28, 0.04, 0.13); }
function kcPurr() { for (let i = 0; i < 9; i++) synthBlip("triangle", 74, 62, 0.07, i < 5 ? 0.09 : 0.06, i * 0.085); }
function kcCoo() { synthBlip("sine", 430, 390, 0.16, 0.07, 0); synthBlip("sine", 470, 380, 0.3, 0.08, 0.2); }
function kcFlap() { for (let i = 0; i < 12; i++) noiseBurst(0.05, 900 + 60 * i, 0.12, i * 0.07); }
function kcLap() { for (let i = 0; i < 4; i++) synthBlip("sine", 700, 1150, 0.05, 0.05, i * 0.14); }
function kcLull() { [659, 523, 587, 392, 440, 523, 392].forEach((f, i) => { synthBlip("triangle", f, f, 0.7, 0.1, i * 0.42); synthBlip("sine", f / 2, f / 2, 0.8, 0.07, i * 0.42); }); }

// ---- where she is --------------------------------------------------------------------------------------------------------------------------------------
// a row of `spots`: the thing on its roof, Kite beside it; the box on the next roof, and Kite beside that
function kcSpot(where) {
  let best = null, bd = 1e9; KC.spots[where].forEach((q, i) => { const d = kmFar(Math.hypot(q[0] - he.x, q[2] - he.z), KC.start); if (d < bd) { bd = d; best = i; } });
  const [x, y, z, kx, kz, bx, by, bz, jx, jz] = KC.spots[where][best], s = KC.seat[where], a = Math.atan2(-(kx - x), -(kz - z)), c = Math.cos(a), n = Math.sin(a), on = (o, X, Y, Z, C, N) => ({ x: X + o[0] * C + o[2] * N, y: Y + o[1], z: Z - o[0] * N + o[2] * C });
  const b = Math.atan2(-(jx - bx), -(jz - bz));
  return { where, i: best, x, y, z, h: a, seat: on(s, x, y, z, c, n), perch: kmPerch(kx, y, kz, x, z), box: { x: bx, y: by, z: bz, h: b, seat: on(KC.seat.box, bx, by, bz, Math.cos(b), Math.sin(b)), perch: kmPerch(jx, by, jz, bx, bz) } };
}
const kcMid = (c, out) => { out.x = c.x; out.y = c.y + 1.3 * c.k; out.z = c.z; return out; };
const kcHer = (m) => kcMid(kc.c, kc.r);
function kcBig(h) { const p = kmAt(h, KM.bigAt, KM.bigOut); return p; }
function kcRing(m) { const r = krRow(m); return r.at ? r.at(m) : r.home ? Object.assign(kc.r, kmAt(m.st.home, KM.ownerAt, 0, 3)) : kcHer(m); }
function kcTo(c, st) { c.st = st; c.t = 0; }
// a leap of hers: from where she is to `b` in T s, so high; her size on the way to k1
function kcLeap(c, b, T, up, k1, then) { c.arc = { x: c.x, y: c.y, z: c.z, b, T, up, k0: c.k, k1, h0: c.h, then }; kcTo(c, "leap"); kcMew(c.o.voice); synthBlip("sine", 380, 900, 0.22, 0.12, 0.05); }

// ---- the steps -----------------------------------------------------------------------------------------------------------------------------------------------
const kcFace = (x, y, k, f) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-9 -4 L-9 -15 L-2 -9 Z M9 -4 L9 -15 L2 -9 Z" fill="${f || "#e8893a"}" stroke="none"/><ellipse cx="0" cy="0" rx="11" ry="9.5" fill="${f || "#e8893a"}" stroke="none"/><circle cx="-4" cy="-1" r="1.8" fill="#1f2328" stroke="none"/><circle cx="4" cy="-1" r="1.8" fill="#1f2328" stroke="none"/><circle cx="0" cy="3" r="1.4" fill="#f08fb0" stroke="none"/></g>`;
const kcRoof = `<path d="M4 38 V28 H36 V38" fill="#9a9ea6" stroke="none"/>`, kcMan = (x) => `<circle cx="${x}" cy="17" r="5" fill="#e0a878" stroke="none"/><path d="M${x - 7} 37 V29 Q${x} 20 ${x + 7} 29 V37 Z" fill="#20a39e" stroke="none"/>`;
const KC_ROWS = [
  kmGoRow({ key: "find", icon: KR_I(kcRoof + kcFace(16, 20, 0.85) + `<path d="M34 3 V14 M30 10 L34 15 L38 10" stroke="#ffd23e"/>`), perch: (m) => m.st.perch, onDone(m) { kcMew(kc.c.o.voice); } }),
  kmTapRow({ key: "wake", only: ["sur", "sleep"], pay: KC.pay.wake, perch: (m) => m.st.perch, at: kcHer, icon: KR_I(kcFace(20, 24, 1.1) + `<path d="M12 6 Q15 2 18 6 M22 6 Q25 2 28 6" stroke="#f08fb0"/>`),
    onDone(m) { kcTo(kc.c, "wake"); [0, 0.09, 0.18, 0.27, 0.36].forEach((t, i) => synthBlip("sine", 900 + i * 130, 1000 + i * 130, 0.06, 0.09, t)); kcMew(kc.c.o.voice, true); }, payFrame(m) { if (kmRnd() < 0.12) kmHeart(kc.c.x, kc.c.y + 3 * kc.c.k, kc.c.z, 0.5); } }),
  kmTapRow({ key: "birds", only: ["sur", "birds"], pay: KC.pay.birds, perch: (m) => m.st.perch, at: kcHer, icon: KR_I(`<path d="M6 20 Q13 8 20 18 Q27 8 34 20 Q27 16 20 24 Q13 16 6 20 Z" fill="#8f9bb0" stroke="none"/><path d="M20 38 V29 M15 33 L20 28 L25 33" stroke="#ffd23e"/>`),
    onDone(m) { m.s.up = 1e-3; kcFlap(); kcCoo(); kcMew(kc.c.o.voice); } }),
  kmTapRow({ key: "hello", only: ["sur", "hop"], pay: KC.pay.hello, perch: (m) => m.st.perch, at: kcHer, icon: KR_I(kcFace(15, 25, 0.95) + `<path d="M22 12 Q30 2 36 12 M36 12 L31 11 M36 12 L37 6" stroke="#ffd23e"/>`),
    onDone(m) { kcTo(kc.c, "wiggle"); }, payFrame(m) { const S = m.s, B = m.st.box; if (S.beat < 1 && m.k.payT > 0.7) { S.beat = 1; kcLeap(kc.c, B.seat, KC.hopT, KC.hopUp, kc.c.k, "box"); m.st.hopped = true; m.st.miss = { x: B.x, z: B.z, r: KC.room.box, y1: B.seat.y }; } if (S.beat < 2 && m.k.payT > 1.1) { S.beat = 2; rsqStationOff(m); } } }),
  kmGoRow({ key: "after", only: ["sur", "hop"], perch: (m) => m.st.box.perch, icon: KR_I(`<path d="M8 22 H32 V37 H8 Z" fill="#c99a62" stroke="none"/><path d="M8 22 L3 16 M32 22 L37 16" stroke="#a97c48"/>` + kcFace(20, 18, 0.75)), onDone(m) { kcMew(kc.c.o.voice); } }),
  kmTapRow({ key: "climb", pay: KC.pay.climb, perch: (m) => m.st.hopped ? m.st.box.perch : m.st.perch, at: kcHer, icon: KR_I(kcFace(20, 12, 0.75) + `<circle cx="20" cy="26" r="5" fill="#20a39e" stroke="none"/><path d="M12 38 Q20 26 28 38" stroke="#ff7a1a" stroke-width="5"/>`),
    onDone(m) { kcLeap(kc.c, "head", KC.climbT, 2.4, kc.c.o.ride, "ride"); }, payFrame(m) { if (m.k.payT > KC.climbT && kmRnd() < 0.2) kmHeart(he.x, he.y + 3, he.z, 0.45); if (m.s.beat < 1 && m.k.payT > KC.climbT) { m.s.beat = 1; kcPurr(); kmPop(); } } }),
  kmGoRow({ key: "carry", home: true, back: true, perch: (m) => m.st.hp, enter() { voHeroWhoop(); }, icon: KR_I(kcMan(12) + kcFace(29, 13, 0.6) + `<path d="M29 23 V33 M25 29 L29 34 L33 29" stroke="#ffd23e"/>`) }),
  kmTapRow({ key: "give", home: true, pay: KC.pay.give, perch: (m) => m.st.hp, at: (m) => Object.assign(kc.r, kmAt(m.st.home, KM.ownerAt, 0, 2.4)), icon: KR_I(kcMan(20) + kcFace(20, 30, 0.55) + `<path d="M30 9 C26 5 27 2 29.5 3 C31 3.5 31 5 31 5 C31 5 31 3.5 33 3 C35.500 2 36 5 31 10 Z" fill="#f08fb0" stroke="none"/>`),
    onDone(m) { const p = kmAt(m.st.home, KM.ownerAt, 0.75, KC.arms); kcLeap(kc.c, p, 0.9, 2, KC.armK, "arms"); }, payFrame(m) { const c = kc.c; if (m.k.payT > 0.9) { if (m.s.beat < 1) { m.s.beat = 1; kcPurr(); kmPop(); } if (kmRnd() < 0.25) kmHeart(c.x, c.y + 2, c.z, 0.55); } } }),
  kmEndRow({ key: "party", home: true, perch: (m) => m.st.hp, ready: (m) => m.s.bigT > 0.8, at: (m) => { const p = kcBig(m.st.home); p.y += KC.bigRing[m.parts.end]; return p; }, enter(m) { m.s.bigT = 0; thunk(); synthBlip("sine", 200, 700, 0.5, 0.14, 0); },
    icon: KR_I(`<path d="M5 25 H35 L30 34 H10 Z" fill="#f2f4f7" stroke="#2f74b8"/>` + kcFace(12, 16, 0.55) + kcFace(28, 16, 0.55, "#aab3c2")), onDone(m) { m.s.fin = true; const c = kc.c; kcLeap(c, Object.assign({}, kcBig(m.st.home)), 1.1, 4, c.o.k * 0.9, "party"); m.s.mobT = 0; },
    show: KC.show, say(m, w) { const e = m.parts.end; if (w === "big") { if (e === "milk") { kcLap(); noiseBurst(0.3, 1400, 0.2, 0); } else if (e === "wool") boing(); else { noiseBurst(0.35, 300, 0.25, 0); kcLull(); } } else if (w === "mew") { kcMew(1.2); kcMew(0.8); } else if (w === "purr") { if (e === "milk") kcLap(); kcPurr(); } } }),
];

// ---- every frame ----------------------------------------------------------------------------------------------------------------------------------------------
function kcPose(c, dt) {   // from what she is doing
  const t = state.gameT, st = c.st, G = c.g; let nod = 0, look = 0.35 * Math.sin(t * 0.8), sq = 1 + 0.02 * Math.sin(t * 3), lids = false, roll = 0, y = c.y, wag = 0.4 * Math.sin(t * 2.4);
  if (st === "sleep") { lids = true; nod = -0.55; look = 0; sq = 0.8 + 0.05 * Math.sin(t * 2); wag = 0.1 * Math.sin(t); }
  else if (st === "wake") { sq = 1 + 0.28 * Math.max(0, Math.sin(Math.min(c.t, 1.4) / 1.4 * Math.PI)); nod = 0.4 * Math.sin(Math.min(1, c.t) * Math.PI); }
  else if (st === "wiggle") { roll = 0.14 * Math.sin(c.t * 24); sq = 0.86; nod = -0.15; look = 0; wag = 0.9 * Math.sin(c.t * 20); }
  else if (st === "leap") { sq = 1.12; look = 0; nod = 0.2; wag = 0; }
  else if (st === "box") { y += c.t < 0.5 ? 0 : 0.25 * Math.max(0, Math.sin(t * 2.2)); look = 0.7 * Math.sin(t * 1.4); }
  else if (st === "ride") { look = 0.5 * Math.sin(t * 1.1); lids = Math.sin(t * 0.9) > 0.93; }
  else if (st === "arms") { lids = c.t > 0.6; nod = 0.18; look = 0.3; sq = 0.92 + 0.02 * Math.sin(t * 6); }
  else if (st === "peep") { look = 0.6 * Math.sin(t * 1.3); nod = -0.12; }
  G.visible = true; G.position.set(c.x, y, c.z); G.rotation.set(0, c.h, roll); G.scale.set(c.k, c.k * sq, c.k);
  c.look += (look - c.look) * Math.min(1, 6 * dt); c.nod += (nod - c.nod) * Math.min(1, 7 * dt); c.head.rotation.set(c.nod, c.look, 0); c.lids.visible = lids; c.tail.rotation.set(0, wag, 0);
}
// the pigeons: all round her; up they go, round once, and away over the roofs
function kcBirdsFrame(m, dt, on) {
  const B = KC.birds, s = m.st, up = m.s.up || 0; if (up) m.s.up += dt; const show = on && up < B.t; kc.sit.visible = show && !up; kc.fly.visible = show && !!up; if (!show) return;
  const t = state.gameT, M = up ? kc.fly : kc.sit;
  for (let i = 0; i < B.n; i++) {
    const a = i / B.n * 6.283 + (i % 3) * 0.2, r = B.r[s.where] * (0.72 + 0.28 * ((i * 5) % 3) / 2), w = kmEase(up / 1.2), R = r + up * (3.4 + (i % 3)), A = a + up * 0.75; let y = s.seat.y - (s.where === "tower" ? 0 : B.low[s.where]);
    const x = s.seat.x + Math.cos(A) * R, z = s.seat.z + Math.sin(A) * R; y += up ? w * 2 + up * up * 1.5 + (i % 4) * w : Math.max(0, Math.sin(t * 3 + i * 1.7) - 0.8) * 1.2;
    const h = up ? Math.atan2(Math.sin(A), -Math.cos(A)) : Math.atan2(x - s.seat.x, z - s.seat.z) + 0.4 * Math.sin(t * 1.3 + i), k = B.k;
    M.setMatrixAt(i, kmM.compose(kmV.set(x, y, z), kmQ.setFromEuler(kmE.set(up ? 0.25 : 0.15 * Math.max(0, Math.sin(t * 5 + i * 2)), h, 0, "YXZ")), kmS.set(k * (up ? 0.55 + 0.45 * Math.abs(Math.sin(t * 17 + i)) : 1), k, k))); M.setColorAt(i, kmC.setHex(i % 4 === 1 ? 0xffffff : i % 4 === 2 ? 0xe8d8d0 : 0xcfd6e6));
  }
  M.count = B.n; M.instanceMatrix.needsUpdate = M.instanceColor.needsUpdate = true;
}
// the cats of the street: running in from both sides, then round the saucer lapping / after the wool / curled up on the cushion
function kcMobFrame(m, t1) {
  const h = m.st.home, e = m.parts.end, p = kcBig(h), n = KC.mob, t = state.gameT, M = kc.mob, r = KC.big[e]; M.visible = true;
  for (let i = 0; i < n; i++) {
    const w = kmEase((t1 - 0.25 - i * 0.12) / 1.5), s = i % 2 ? 1 : -1, a0 = (i + 0.5) / n * 6.283; let a = a0, R = r + 1.3, y = 0, hd, sq = 1, rx = 0;
    if (e === "wool") { a = a0 * 0.62 - t1 * KC.roll; R = KC.rollR; }
    if (e === "nap") { R = r * (i % 3 ? 0.62 : 0.3); }
    const q = kmAt(h, KM.bigAt + Math.cos(a) * R, KM.bigOut + Math.sin(a) * R * (e === "nap" ? 0.75 : 1)), o = kmAt(h, KM.bigAt + s * 15, KM.bigOut - 5 + (i % 3) * 2), x = lerp(o.x, q.x, w), z = lerp(o.z, q.z, w); y = p.y;
    if (w < 1 || e === "wool") { y += Math.abs(Math.sin(t * 11 + i)) * 0.7; hd = w < 1 ? Math.atan2(-(q.x - o.x), -(q.z - o.z)) : Math.atan2(h.fz * Math.sin(a) * -1 + h.fx * Math.cos(a), -h.fx * Math.sin(a) * -1 + h.fz * Math.cos(a)); }
    else if (e === "milk") { hd = Math.atan2(-(p.x - x), -(p.z - z)); rx = 0.3 + 0.12 * Math.sin(t * 9 + i * 1.3); rx = -rx; }
    else { y += 1.5 * w; hd = kmFront(h) + s * 0.6 + i; sq = 0.62 + 0.05 * Math.sin(t * 2 + i); }
    const k = KC.mobK * (0.85 + 0.3 * ((i * 7) % 5) / 4);
    M.setMatrixAt(i, kmM.compose(kmV.set(x, y, z), kmQ.setFromEuler(kmE.set(rx, hd, 0, "YXZ")), kmS.set(k, k * sq, k))); M.setColorAt(i, kmC.setHex(KC.mobCol[i % KC.mobCol.length]));
  }
  M.count = n; M.instanceMatrix.needsUpdate = M.instanceColor.needsUpdate = true;
}
function kcFrame(m, dt) {
  const live = m === rsq.m, k = m.k, S = m.s, T = m.st, key = live ? krRow(m).key : "over", c = kc.c, h = T.home, t = state.gameT; if (!c) return;
  c.t += dt; if (!live || !m.call) for (const n in kc.signs) kc.signs[n].visible = false;
  // her: on her way somewhere, or where she sits
  if (c.st === "leap") {
    const A = c.arc, u = clamp(c.t / A.T, 0, 1), e = kmEase(u), b = A.b === "head" ? { x: he.x, y: he.y + 1.7, z: he.z } : A.b; c.x = lerp(A.x, b.x, e); c.z = lerp(A.z, b.z, e); c.y = lerp(A.y, b.y, e) + 4 * u * (1 - u) * A.up; c.k = lerp(A.k0, A.k1, e); if (u < 0.9 && Math.hypot(b.x - A.x, b.z - A.z) > 0.5) c.h += wrapPi(Math.atan2(-(b.x - A.x), -(b.z - A.z)) - c.h) * Math.min(1, 9 * dt);
    if (u >= 1) kcTo(c, A.then);
  } else if (c.st === "arms") { const p = kmAt(h, KM.ownerAt, 0.75, KC.arms); c.x = p.x; c.y = p.y + 0.12 * Math.sin(t * 2); c.z = p.z; c.h += wrapPi(kmFront(h) - c.h) * Math.min(1, 5 * dt); }
  else if (c.st !== "ride" && c.st !== "party" && he.mode === "stand" && T.view) { const p = T.hopped ? T.box : T, a = Math.atan2(c.x - he.x, c.z - he.z), v = Math.atan2(T.view[0], T.view[1]); c.h += wrapPi(a + clamp(wrapPi(v - a), -0.9, 0.9) - c.h) * Math.min(1, 4 * dt); }   // (half to Kite, half to the picture)
  else if (c.st === "party") {   // the last scene, in the middle of it
    const p = kcBig(h), e = m.parts.end; if (e === "wool") { const a = -(S.mobT || 0) * KC.roll + 0.55, q = kmAt(h, KM.bigAt + Math.cos(a) * KC.rollR, KM.bigOut + Math.sin(a) * KC.rollR); c.x = q.x; c.z = q.z; c.y = p.y + Math.abs(Math.sin(t * 11)) * 0.9; c.h = Math.atan2(-h.fz * Math.sin(a) + h.fx * Math.cos(a), h.fx * Math.sin(a) + h.fz * Math.cos(a)); }
    else { c.x = p.x; c.z = p.z; c.y = p.y + (e === "nap" ? 2.0 : 1.55); c.h = kmFront(h); }
  }
  const nap = c.st === "party" && m.parts.end === "nap" && c.t > 1; if (c.st !== "away") kcPose(nap ? Object.assign(c, { st: "sleep" }) : c, dt); if (nap) c.st = "party";
  if ((c.st === "sleep" || c.st === "ride" || c.st === "arms") && (S.purr = (S.purr || 0) - dt) <= 0) { S.purr = 2.6; if (krFar(kcMid(c, kc.g)) < 60) { kcPurr(); if (c.st === "sleep") kmHeart(c.x, c.y + 2.6 * c.k, c.z, 0.5); } }
  if (key === "find" && (S.mew = (S.mew || 1) - dt) <= 0) { S.mew = 5; if (krFar(kcMid(c, kc.g)) < 160 && c.st !== "sleep") kcMew(c.o.voice); }
  // what she sits on, while Kite is still up there
  const top = live && !/^(give|party)/.test(key); for (const n in kc.props) kc.props[n].visible = top && (n === T.where || (n === "box" && m.parts.sur === "hop"));
  if (live) kcBirdsFrame(m, dt, top && m.parts.sur === "birds");
  // whoever is waiting, and the end
  const who = c.o.own, near = !live || /^(carry|give|party)/.test(key), won = !live || S.fin; if (near) kmStand(who, h, KM.ownerAt, 0, 0.2, won ? 1 : key === "carry" ? 0.9 : 0.42, won);
  const last = !live || key === "party"; if (last && live) S.bigT += dt; if (S.fin) S.mobT += dt;
  for (const n in kc.ends) { const g = kc.ends[n]; g.visible = last && n === m.parts.end; if (!g.visible) continue; const p = kcBig(h), u = live && !S.fin ? clamp(S.bigT / 0.7, 0, 1) : 1, b = u < 1 ? kmEase(u) * (1 + 0.35 * Math.sin(u * Math.PI)) : 1 + (S.fin ? 0 : 0.03 * Math.sin(t * 5));
    let x = p.x, z = p.z, y = p.y; if (n === "wool") { y += KC.big.wool * b; if (S.fin) { const a = -S.mobT * KC.roll + 1.25, q = kmAt(h, KM.bigAt + Math.cos(a) * KC.rollR, KM.bigOut + Math.sin(a) * KC.rollR), w = kmEase(S.mobT); x = lerp(x, q.x, w); z = lerp(z, q.z, w); y += Math.abs(Math.sin(S.mobT * 4)) * 0.8; g.rotation.set(S.mobT * 2.2, a, 0); } else g.rotation.set(0, t * 0.4, 0); } else g.rotation.set(0, 0, 0);
    if (n === "nap" && S.fin) { g.scale.set(b, b * (1 + 0.12 * Math.sin(Math.min(1, S.mobT) * 12) * Math.max(0, 1 - S.mobT)), b); } else g.scale.setScalar(Math.max(0.01, b)); g.position.set(x, y, z); }
  kc.mob.visible = false; if (S.fin) { kcMobFrame(m, S.mobT); if (kmRnd() < (m.parts.end === "nap" ? 0.16 : 0.08)) { const p = kcBig(h); kmHeart(p.x + (kmRnd() - 0.5) * 6, p.y + 3, p.z, 0.8); } }
  if (last) kmCrowdAt(h, won);
  kmFrame(m, dt);
}
// (after he is posed) she rides on his head, holding on
function kcLate(m) {
  for (const n in kc.signs) kc.signs[n].visible = false; m.sign = null;
  const c = kc.c; if (c && c.st === "ride") { const G = vehicleModel.userData.g; if (G) { kmV.set(0, 1.0, 0.06).applyMatrix4(G.matrixWorld); c.x = kmV.x; c.y = kmV.y; c.z = kmV.z; c.h = he.psi; c.g.position.copy(kmV); c.g.quaternion.copy(G.getWorldQuaternion(kmQ)); } }
  const t = kmLate(m); if (t && m.call) kcSign(m, t);
}
// at the ring `t`: over it if there is room, else beside it, else under it; never where the arrow is, nor over Kite, nor off the clear part of the glass
function kcSign(m, t) {
  const Q = KC.sign, s = kc.sign, R = rsqRect(), B = t.body, g = kc.signs[m.parts.who], off = KR.touch + Q.px - Q.lap, fresh = s.m !== m; if (!g) return; let bi = 0, bs = Infinity;
  Q.at.forEach(([u, v], i) => {
    const x = t.x + u * off, y = t.y + v * off, out = Math.max(0, R.x0 + Q.px - x, x + Q.px - R.x1) + Math.max(0, R.y0 + Q.px - y, y + Q.px - R.y1), on = Math.max(0, B.r + Q.px - kmOffBar(B, x, y));
    const w = i * Q.next + (out + on) * Q.bad + (v && v === t.side ? Q.arrow : 0) - (!fresh && i === s.i ? Q.keep : 0); if (w < bs) { bs = w; bi = i; }
  });
  const e = fresh ? 1 : 1 - Math.exp(-Q.rate * Math.max(0, state.gameT - s.t)); s.m = m; s.i = bi; s.t = state.gameT; s.u += (Q.at[bi][0] - s.u) * e; s.v += (Q.at[bi][1] - s.v) * e;
  const x = clamp(t.x + s.u * off, R.x0 + Q.px, R.x1 - Q.px), y = clamp(t.y + s.v * off, R.y0 + Q.px, R.y1 - Q.px); m.sign = { x, y };
  g.visible = !state.exploding && !menuOpen(); rsqOut(x, y, Q.deep, g.position); const k = Q.px / Q.face.edge / rsqPxM(Q.deep); g.scale.set(k, k, k * Q.face.flat); g.quaternion.copy(camera.quaternion); g.rotateY(Math.PI); g.rotateZ(Q.sway * Math.sin(state.gameT * Q.swayV));
}
function kcShot(m) {
  const r = krRow(m), T = m.st, h = T.home;
  if (m.shotN || r.key === "party") return kmHomeShot(h, KM.wide[0], KM.wide[1], 7.5, KM.look.end);
  if (r.home) return kmHomeShot(h, KM.near[0], KM.near[1], 5.6, KM.look.near);
  const P = r.perch(m), her = T.hopped ? T.box.seat : T.seat, foot = P.y - HE.height / 2, top = her.y + 2.9 * kc.c.o.k, pts = [[P.x, foot, P.z], [P.x, foot + 4, P.z], [her.x, foot, her.z], [her.x, top, her.z], [P.x * 2 - her.x * 1 - (P.x - her.x) * 0.7, foot, P.z * 2 - her.z - (P.z - her.z) * 0.7]].map(q => new THREE.Vector3(...q)), W = KC.wide[T.hopped ? "box" : T.where];
  for (const [x, z] of [[W, 0], [-W, 0], [0, W], [0, -W]]) pts.push(new THREE.Vector3(her.x + x, her.y + 1, her.z + z));   // (all of her, upright too: not only her middle)
  const a = Math.atan2(her.x - P.x, her.z - P.z), ways = KC.ways.flatMap(w => KC.down.map(d => [Math.sin(a + w), -d, Math.cos(a + w)]));
  const S = kmView(pts, ways, [{ x: P.x, y: P.y + 0.4, z: P.z }, { x: her.x, y: her.y + 1.4 * kc.c.o.k, z: her.z }], foot); T.view = [S.fwd.x, S.fwd.z]; return S;
}
const KC_DEF = kmDef({
  key: "cat", rows: KC_ROWS, parts: KC_PARTS, frame: kcFrame, late: kcLate, shot: kcShot,
  kite: { ring: kcRing, rider: () => kc.c.st === "ride", who: (m, out) => { const q = kcRing(m); out.x = q.x; out.y = q.y; out.z = q.z; return out; }, dive: () => null,
    goal(m) { const p = krRow(m).perch(m); kc.g.x = p.x; kc.g.y = p.y + KR.over; kc.g.z = p.z; return kc.g; },
    chase(m) { const r = krRow(m); return r.go && !r.home ? 1 - smoothstep(KR.chase.near, KR.chase.far, krFar(kcHer(m))) : 0; } },
  site() { kmBuild(true); const s = kcSpot(rsqHand(KC_DEF).where); return { x: s.x, z: s.z }; },
  begin(m) {
    m.k = mkNew(kmRows(KC_ROWS, m.parts)); m.s = { beat: 0 }; const s = m.st = kcSpot(m.parts.where); m.site.x = s.x; m.site.z = s.z;
    s.home = kmHomePick(s.x, s.z); s.hp = kmHomePerch(s.home); s.miss = { x: s.x, z: s.z, r: KC.room[s.where], y1: s.seat.y };
    for (const n in kc.cats) { kc.cats[n].g.visible = false; kc.cats[n].st = "away"; } const c = kc.c = kc.cats[m.parts.who]; c.x = s.seat.x; c.y = s.seat.y; c.z = s.seat.z; c.k = c.o.k; c.h = s.h; kcTo(c, m.parts.sur === "sleep" ? "sleep" : m.parts.sur === "hop" ? "peep" : "sit");
    const P = kc.props[s.where], B = kc.props.box; P.position.set(s.x, s.y, s.z); P.rotation.set(0, s.h, 0); B.position.set(s.box.x, s.box.y, s.box.z); B.rotation.set(0, s.box.h, 0);
  },
  flareAt: () => ({ x: kc.c.x, y: kc.c.y + 4, z: kc.c.z }),
});
