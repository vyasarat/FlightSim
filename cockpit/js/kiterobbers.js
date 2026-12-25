"use strict";
// ---------------------------------------------------------------------------
// WORKING RULES -- CAPTAIN KITE CATCHES THE ROBBERS (v283; the parent, 2026-12-24: "Cartoon robbers with sacks of loot run
// over New York's roofs and streets ... The yellow kite line wraps him up like a parcel, legs wiggling"). A DEF of the
// rescue kit (rescuekit.js: the call, the flare, joining, the strip, every way out). This file owns the two robbers, the
// police station on New York's empty square with its shop, the yellow arrow, the parcel, the ducks and the nine steps:
// find Noodle Nick, wrap him, carry him, down the chute; find Pudding Paul, wrap him, carry him, down the chute; and the
// loot goes home.
//
// NOBODY IS EVER HURT. A robber is noSolid / noShatter, never hit, dropped or frightened: he is wound up, he grumbles, he
// sulks. The names, the looks and the sounds are ours: striped jumpers in our own colours, bobble hats, big noses.
//
// A MISSION IS MADE OF PARTS (KR_PARTS): what was taken and whose it is, how and where each robber runs. krPick draws them on this
// file's own stream, no part the same twice running; m.parts holds the choice, and voice.js says the lines of that choice
// (`by` in VO_ACTS). A new loot or route is a row here, its place in TUNE.rescue.kite.routes and its lines in VOICE.md.
//
// THE BATHTUB (v286, the parent: "or flee in a silly car") is one more way for Paul to go: a route with `tub`, down the
// MIDDLE of an avenue without signals, between the two lanes, and over every crossing in one jump on its springs (a leg in
// `hops`), and round at the ends in the air. So it never meets the traffic, and the traffic never knows of it: no solid, no
// stream drawn, nothing of streets.js touched. It tires as they all do: a wheel comes off, it stops, he hops out and sits.
// Never a crash. Wrapped while still in it, he is lifted out and the tub finishes its jump and rolls to a stop by itself.
//
// POINTING IS THE WHOLE CONTROL. The finger names the place he goes to as it always does; on or near the ring round what he is
// after (`aimPx`), he goes to THAT (krAim, read by hero.js), and holds on to it as it runs (`kr.latch`) till the finger is dragged elsewhere. Near enough, and seen, the line goes out by itself:
// a touch that slides on to the robber counts like a fresh one. The reach grows as the robber tires; at last he sits
// down, and then any finger will do. Hands off, the kit's ladder: a hint, a hand, then the help flies him (the same aim).
// On the station's roof (the kit's spot) every touch is the step's, and there is one thing to do.
//
// HE SEES HIM RUN (KR10): a robber is found (krFound), and a line in is chosen (krWayIn), where he stays in sight all the way in, from Kite AND from the
// picture behind Kite (v293: from Kite alone, Nick was behind a tower for the first second and a half).
//
// THE ARROW: big, yellow, always on the glass while he looks for something: over its head, or at the edge pointing the way.
// THE STATION is in the hero's world only: its box goes into HIS height map, never into the solids registry.
// With no mission on, krAim, krHold, krDt and krBack answer nothing: his plain swinging is untouched.
//
// THE OTHER MISSIONS OF HIS (v293: kitecat.js, kiteballoon.js) point, chase and draw with this file's own pieces. What hero.js asks (the
// functions below) goes to whichever mission is on: its DEF's `kite` { goal(m): where he is to go; ring(m): what the ring is on; who(m, out): what
// the camera looks at; chase(m): how much, 0..1; dive(m): the thing a line takes him in to, or null }. m.s.hold: his finger is not his line's for now.
// ---------------------------------------------------------------------------
const KR = RSQ.kite;
const KR_PARTS = deckParts("robbers", {
  loot: ["cake", "trumpet", "teddy"],          // the baker's, the music shop's, the toy shop's
  nick: ["tiptoe", "hop", "twirl"],            // over the roofs: TUNE.rescue.kite.routes
  paul: ["roll", "march", "skip", "tub"],      // down on the street; "tub": in his bathtub on wheels
});
const kr = { built: false, on: false, seed: 0x2c91, last: {}, st: null, auto: false, aimed: false, latch: null, latchN: 0, rob: {}, slow: 1, back: 0, hangT: 0, bits: [], bitAt: 0, sq: 0, lift: 0 };
const krV = new THREE.Vector3(), krW = new THREE.Vector3(), krU = new THREE.Vector3(), krC = new THREE.Color(), krQ = new THREE.Quaternion(), krE = new THREE.Euler(), krM = new THREE.Matrix4(), krUp = new THREE.Vector3(0, 1, 0);
function krRnd() { kr.seed = (kr.seed * 1664525 + 1013904223) >>> 0; return kr.seed / 4294967296; }   // (its own stream)
function krNow() { return rsq.m && rsq.m.def.kite ? rsq.m : null; }   // (any mission of his)
function krSubject(out) { return rsq.m.def.kite.who(rsq.m, out); }
function krRow(m) { return m.k.rows[m.k.i]; }
function krPick() { return deckHand("robbers", true); }   // (v286: js/deck.js)

// ---- what hero.js asks ---------------------------------------------------------------------------------------------------
// where he is to go, or null: { x, y, z } (his finger near the ring, or the help)
function krAim() { return (kr.aimed || kr.auto) && krNow() ? rsq.m.def.kite.goal(rsq.m) : null; }
// (the help flies him, or he touched the robber and let go: he goes after him by himself)
function krAuto() { return (kr.auto || (!!kr.latch && kr.aimed && !state.touching)) && !!krNow(); }
// his finger is not his line's now: he is on his way on to the station's roof, or on it
// (or in the last scene: the picture is the square's and stands still, so he stands in it; payFrame gives him back (and with him the radio button: rescuekit.js rsqOver), and
// he goes as soon as the picture is behind him again)
function krHold() { const m = krNow(); return !!m && (m.on || !!m.gl || !!m.payShot || !!m.s.hold || (!!m.s.free && rsq.camU > 0)); }
// a robber is just being wound up, or has just been found: something to see, nowhere new to go (no ring of his own meanwhile, and no new place out of a finger still down)
function krPayoff() { const m = krNow(); return !!m && !m.call && m.k.phase !== "do"; }
// time for him goes slowly while the line winds a robber up: he hangs in the air and watches
function krDt(dt) { return kr.slow === 1 ? dt : dt * kr.slow; }
// the way the camera turns (rad) while the line winds a robber up, or null: to him, a little to the side, so that Kite is not over him
function krLook() {
  if (kr.slow === 1 || !krNow()) { kr.side = 0; return null; }
  const r = krSubject(krV), y = Math.atan2(he.x - r.x, he.z - r.z), a = KR.wind.aside * Math.min(1, camera.aspect), C = HE.cam;
  if (!kr.side) {   // (once: the side the camera has room on; with both, the nearer)
    const free = (q) => heClearTo(he.x, he.y + 0.6, he.z, he.x + Math.sin(y + q) * C.back, he.y + 0.6 + C.up, he.z + Math.cos(y + q) * C.back, C.clear), l = free(-a), g = free(a);
    kr.side = Math.abs(l - g) > 0.05 ? (l > g ? -1 : 1) : wrapPi((he.cam ? he.cam.yaw : he.psi) - y) < 0 ? -1 : 1;
  }
  return y + a * kr.side;
}
// he is after a robber and not far: the camera looks part of the way down to him, so that he is seen running
function krChase() { const m = krNow(); return m && m.k.phase === "do" && (kr.aimed || kr.auto) ? m.def.kite.chase(m) : 0; }
// and it looks part of the way to him meanwhile (real time: only Kite's own is slowed), and back again after
function krLookAt(out, c, on, dt) {
  const w = c.wd || 0, ch = on ? 0 : krChase(), to = on ? KR.wind.look : KR.chase.look * ch; if (!to && w < 0.002) { c.wd = 0; return; }
  c.wd = w + (to - w) * (1 - Math.exp(-KR.wind.yaw * dt / kr.slow));
  if (to) { const q = krSubject(krV); c.wx = q.x; c.wy = q.y; c.wz = q.z; }
  out.x += (c.wx - out.x) * c.wd; out.y += (c.wy - out.y) * c.wd; out.z += (c.wz - out.z) * c.wd;
}
// the camera stands this much further back (m) and up with a parcel under him
function krBack() { return kr.back ? smoothstep(0, 1, kr.back) : 0; }

// ---- routes ---------------------------------------------------------------------------------------------------------------
function krFeet(x, z) { return terrainMeshY(x, z) + CITY.sidewalkLift; }
function krRoad(x, z) { return terrainMeshY(x, z) + CITY.groundLift; }
// a route: points [x, z] (y: a roof's, or the pavement's), there and back again; a leg marked in `hops` is jumped
function krRoute(name) {
  const R = KR.routes[name];
  if (R.path) return R.path;
  const P = R.pts.map(q => ({ x: q[0], z: q[1], y: q[2] === undefined ? (R.tub ? krRoad : krFeet)(q[0], q[1]) : q[2] })), L = [];
  let len = 0;
  for (let i = 0; i + 1 < P.length; i++) { const a = P[i], b = P[i + 1], d = Math.hypot(b.x - a.x, b.z - a.z); L.push({ a, b, d, s: len, hop: R.hops.includes(i), roof: a.y === R.pts[i][2] && a.y !== undefined }); len += d; }
  return R.path = { L, len, tub: !!R.tub };
}
function krOn(name, s, out) {
  const P = krRoute(name), T = 2 * P.len, u = ((s % T) + T) % T, back = u > P.len, w = back ? T - u : u;
  const l = P.L.find(q => w <= q.s + q.d) || P.L[P.L.length - 1], k = clamp((w - l.s) / l.d, 0, 1);
  out.x = lerp(l.a.x, l.b.x, k); out.z = lerp(l.a.z, l.b.z, k);
  out.y = l.hop ? lerp(l.a.y, l.b.y, k) + (P.tub ? (1 - Math.pow(Math.abs(2 * k - 1), 3)) * KR.tub.hop : 4 * k * (1 - k) * (KR.run.hop[0] + l.d * KR.run.hop[1])) : l.roof ? l.a.y : (P.tub ? krRoad : krFeet)(out.x, out.z);
  out.h = Math.atan2(-(l.b.x - l.a.x), -(l.b.z - l.a.z)) + (back ? Math.PI : 0); out.hop = l.hop; out.k = k; out.left = (back ? k : 1 - k) * l.d;
  // (the tub turns round in the air, over the lanes it would swing its ends across)
  if (P.tub) { const D = KR.tub.turn, e = Math.min(w, P.len - w); if (e < D[0]) { out.y += D[1] * (1 - (e / D[0]) * (e / D[0])); out.hop = true; } }
  return out;
}

// ---- built once --------------------------------------------------------------------------------------------------------------
function krParts() { return { B: new THREE.BoxGeometry(1, 1, 1), S: new THREE.SphereGeometry(1, 14, 10), C: new THREE.CylinderGeometry(1, 1, 1, 16), K: TUNE.palette }; }
// a robber, feet at 0, facing -z. o: { h tall, w round, col, col2, neck }
function krRobber(o) {
  const { B, S, C, K } = krParts(), g = new THREE.Group(), p = [], w = o.w, leg = o.leg, y0 = leg, y1 = leg + o.body, hy = y1 + o.neck + 0.62, n = 6;
  // the striped jumper, a band at a time, round as he is
  for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, r = w * Math.sqrt(Math.max(0.12, 1 - Math.pow(Math.abs(u - 0.42) * 1.75, 2.4))); p.push({ g: C, c: i % 2 ? o.col2 : o.col, p: [0, lerp(y0, y1, u), 0], s: [r, o.body / n * 1.02, r * 0.88] }); }
  if (o.neck > 0.2) p.push({ g: C, c: o.skin, p: [0, y1 + o.neck / 2, 0], s: [0.24, o.neck + 0.3, 0.24] });
  p.push({ g: S, c: o.skin, p: [0, hy, 0], s: [0.72, 0.72, 0.68] }, { g: S, c: o.nose, p: [0, hy - 0.08, -0.8], s: [0.27, 0.27, 0.3] },   // the head, the big nose
    { g: C, c: K.ink, p: [0, hy + 0.2, 0], s: [0.75, 0.34, 0.71] });                                                                       // the mask, right round
  for (const s of [-1, 1]) p.push({ g: S, c: K.white, p: [s * 0.27, hy + 0.2, -0.62], s: [0.2, 0.22, 0.14] }, { g: S, c: K.ink, p: [s * 0.24, hy + 0.18, -0.75], s: [0.08, 0.1, 0.06] });
  p.push({ g: B, c: K.ink, p: [0, hy - 0.42, -0.6], s: [0.36, 0.09, 0.1] }, { g: S, c: o.hat, p: [0, hy + 0.55, 0.05], s: [0.74, o.hatH, 0.72] }, { g: C, c: o.col2, p: [0, hy + 0.45, 0.02], s: [0.77, 0.2, 0.74] }, { g: S, c: o.col2, p: [0, hy + 0.55 + o.hatH, 0.05], s: [0.27, 0.27, 0.27] });
  const body = rsqMesh(p), limb = (parts, x, y) => { const m = rsqMesh(parts); m.position.set(x, y, 0); g.add(m); return m; };
  g.add(body);
  const legs = [-1, 1].map(s => limb([{ g: C, c: K.night, p: [0, -leg / 2, 0], s: [0.24, leg, 0.24] }, { g: B, c: o.hat, p: [0, -leg + 0.16, -0.18], s: [0.44, 0.32, 0.86] }], s * w * 0.45, leg));
  const L = o.arm, arms = limb([-1, 1].flatMap(s => [{ g: C, c: o.col, p: [s * (w * 0.75 + 0.2), -L / 2, 0], r: [0, 0, s * 0.35], s: [0.19, L, 0.19] }, { g: S, c: K.white, p: [s * (w * 0.75 + 0.2 + L * 0.18), -L, 0], s: [0.27, 0.27, 0.27] }]), 0, y1 - 0.2);
  // the yellow line wound round him, and a bow on top: grown in as it winds
  const T = new THREE.TorusGeometry(1, 0.13, 6, 20), wrap = [], low = y0 + 0.25, top = y1 - KR.coilTop, r = w + 0.16, coils = 6;   // (to the shoulders: his face and his feet stay out)
  for (let i = 0; i < coils; i++) wrap.push({ g: T, c: i % 2 ? K.flame : K.warning, p: [0, lerp(low, top, i / (coils - 1)), 0], r: [Math.PI / 2 + (i % 2 ? 0.13 : -0.13), 0, 0], s: [r, r, 1.8] });
  wrap.push({ g: C, c: K.warning, p: [0, (low + top) / 2, 0], s: [r * 0.94, top - low, r * 0.94] });
  for (const s of [-1, 1]) wrap.push({ g: S, c: K.red, p: [s * 0.55, top - 0.45, -r - 0.2], r: [0, 0, s * 0.45], s: [0.52, 0.3, 0.2] }, { g: B, c: K.red, p: [s * 0.27, top - 0.95, -r - 0.12], r: [0, 0, s * 0.3], s: [0.22, 0.7, 0.12] });
  wrap.push({ g: S, c: K.flame, p: [0, top - 0.45, -r - 0.32], s: [0.24, 0.24, 0.2] });
  const W = rsqMesh(wrap); W.visible = false; g.add(W);
  // caught, he is cross: the lids down over his eyes, the corners of his mouth down (one draw); and behind the bars his arms are crossed
  const cross = [];
  for (const s of [-1, 1]) cross.push({ g: B, c: K.rust, p: [s * 0.29, hy + 0.36, -0.74], r: [0, 0, s * 0.5], s: [0.52, 0.17, 0.22] }, { g: B, c: K.ink, p: [s * 0.26, hy - 0.52, -0.6], r: [0, 0, -s * 0.75], s: [0.3, 0.1, 0.12] });
  const face = rsqMesh(cross), ay = lerp(y0, y1, 0.62), az = -w * 0.88 - 0.2;
  const folded = rsqMesh([-1, 1].flatMap(s => [{ g: C, c: o.col, p: [s * w * 0.45, ay + s * 0.12, az - (s > 0 ? 0.16 : 0)], r: [0, 0, Math.PI / 2 + s * 0.22], s: [0.21, w * 1.3 + 0.3, 0.21] }, { g: S, c: K.white, p: [-s * (w * 0.2 + 0.3), ay - s * 0.02, az - (s > 0 ? 0.2 : 0.04)], s: [0.27, 0.27, 0.22] }]));
  face.visible = folded.visible = false; g.add(face, folded);
  // the sack over his shoulder, fat and bright, a patch on it
  const k = o.sack, sack = rsqMesh([{ g: S, c: o.bag, p: [0, -k * 0.9, 0], s: [k, k, k * 0.92] }, { g: S, c: o.bag, p: [k * 0.4, -k * 0.55, 0.1], s: [k * 0.62, k * 0.6, k * 0.6] }, { g: C, c: K.white, p: [0, -0.02, 0], s: [k * 0.34, 0.2, k * 0.34] }, { g: C, c: o.bag, p: [0, 0.22, 0], s: [k * 0.42, 0.34, k * 0.42] },
    { g: B, c: o.patch, p: [0, -k, k * 0.86], s: [k * 0.7, k * 0.7, 0.14] }, { g: B, c: o.patch, p: [0, -k, -k * 0.86], s: [k * 0.7, k * 0.7, 0.14] }]);
  sack.position.set(w * 0.4, y1 + 0.6, w + k * 0.75); g.add(sack);
  g.rotation.order = "YXZ"; g.visible = false; scene.add(g);
  g.scale.setScalar(o.k);
  return { g, legs, arms, wrap: W, face, folded, top: hy + 0.55 + o.hatH, sack, o, tall: hy + 1.2, mid: (y0 + y1) / 2, st: "away", s: 0, x: 0, y: 0, z: 0, h: 0, v: 0, t: 0, spin: 0, w: 0, puff: 0 };
}
function krLoot(kind) {   // what was taken, 0 at its foot, about 5 m tall
  const { B, S, C, K } = krParts(), p = [];
  if (kind === "cake") {
    for (let i = 0; i < 3; i++) { const r = 2.6 - i * 0.7, y = i * 1.35; p.push({ g: C, c: [KR.col.pink, K.white, KR.col.pink][i], p: [0, y + 0.65, 0], s: [r, 1.3, r] }, { g: C, c: [K.white, KR.col.pink, K.white][i], p: [0, y + 1.25, 0], s: [r + 0.12, 0.28, r + 0.12] }); for (let j = 0; j < 9 - i * 2; j++) { const a = j / (9 - i * 2) * 6.283; p.push({ g: S, c: K.red, p: [Math.cos(a) * r * 0.92, y + 1.5, Math.sin(a) * r * 0.92], s: [0.22, 0.22, 0.22] }); } }
    p.push({ g: S, c: K.red, p: [0, 4.6, 0], s: [0.55, 0.55, 0.55] });
  } else if (kind === "trumpet") {   // on its end, the bell up
    const T = new THREE.TorusGeometry(1, 0.17, 8, 24);
    p.push({ g: new THREE.CylinderGeometry(1.9, 0.28, 1.9, 20), c: K.warning, p: [0, 4.4, 0] }, { g: C, c: K.gold, p: [0, 5.37, 0], s: [1.95, 0.12, 1.95] }, { g: C, c: K.ink, p: [0, 5.42, 0], s: [1.6, 0.08, 1.6] }, { g: C, c: K.warning, p: [0, 2, 0], s: [0.26, 3.6, 0.26] }, { g: C, c: K.white, p: [0, 0.2, 0], s: [0.5, 0.4, 0.5] },
      { g: T, c: K.warning, p: [0.95, 2.3, 0], s: [0.95, 1.35, 1.3] });
    for (let i = 0; i < 3; i++) p.push({ g: C, c: K.gold, p: [-0.75, 1.7 + i * 0.62, 0], r: [0, 0, Math.PI / 2], s: [0.24, 1.1, 0.24] }, { g: S, c: K.white, p: [-1.4, 1.7 + i * 0.62, 0], s: [0.24, 0.24, 0.24] });
  } else {
    const c = KR.col.bear, l = KR.col.bearLight;
    p.push({ g: S, c, p: [0, 1.7, 0], s: [1.7, 1.8, 1.4] }, { g: S, c: l, p: [0, 1.6, -0.75], s: [1.1, 1.25, 0.8] }, { g: S, c, p: [0, 4.1, 0], s: [1.35, 1.25, 1.2] }, { g: S, c: l, p: [0, 3.8, -1], s: [0.62, 0.5, 0.5] }, { g: S, c: K.ink, p: [0, 4.0, -1.5], s: [0.24, 0.18, 0.16] });
    for (const s of [-1, 1]) p.push({ g: S, c, p: [s * 1.05, 5.1, 0], s: [0.5, 0.5, 0.3] }, { g: S, c: l, p: [s * 1.05, 5.1, -0.2], s: [0.28, 0.28, 0.16] }, { g: S, c: K.ink, p: [s * 0.5, 4.35, -1.1], s: [0.15, 0.18, 0.12] }, { g: S, c, p: [s * 1.7, 2.5, -0.3], r: [0, 0, s * 0.8], s: [0.5, 1.1, 0.5] }, { g: S, c, p: [s * 1, 0.55, -1.2], s: [0.6, 0.6, 1.0] }, { g: S, c: K.red, p: [s * 0.5, 3.0, -1.2], r: [0, 0, s * 0.4], s: [0.5, 0.3, 0.2] });
  }
  return p;
}
// the bathtub, on the road at 0, its taps forward (-z), in metres: white enamel with a teal belly, gold taps and claw feet on
// four fat wheels, a shower head for a horn and a rubber duck on the bow. One draw; the wheel that comes off is another
function krWheel(x, y, z) { const { S, C, K } = krParts(); return [{ g: C, c: K.ink, p: [x, y, z], r: [0, 0, Math.PI / 2], s: [0.85, 0.6, 0.85] }, { g: C, c: K.warning, p: [x, y, z], r: [0, 0, Math.PI / 2], s: [0.45, 0.68, 0.45] }, { g: S, c: K.red, p: [x + Math.sign(x || 1) * 0.36, y, z], s: [0.16, 0.2, 0.2] }]; }
function krTubParts() {
  const { B, S, C, K } = krParts(), D = KR.tub, w = D.w / 2, l = D.l / 2, h = D.h, p = [], wall = new THREE.CylinderGeometry(1, 0.82, 1, 24, 1, true), rim = new THREE.TorusGeometry(1, 0.09, 8, 28);
  p.push({ g: wall, c: K.white, p: [0, 1 + h * 0.62, 0], s: [w, h * 0.76, l] }, { g: wall, c: K.teal, p: [0, 1 + h * 0.2, 0], s: [w * 0.86, h * 0.3, l * 0.86] }, { g: wall, c: K.steel, p: [0, 1 + h * 0.6, 0], s: [-w * 0.93, h * 0.74, l * 0.95] }, { g: C, c: K.steel, p: [0, 1 + h * 0.12, 0], s: [w * 0.76, 0.2, l * 0.76] }, { g: rim, c: K.white, p: [0, 1 + h, 0], r: [Math.PI / 2, 0, 0], s: [w, l, 2.4] });
  for (const x of [-1, 1]) for (const z of [-1, 1]) { p.push({ g: S, c: K.gold, p: [x * w * 0.6, 1.05, z * l * 0.55], s: [0.36, 0.5, 0.36] }); if (!(x > 0 && z < 0)) p.push(...krWheel(x * (w - 0.35), 0.85, z * l * 0.6)); }   // (the fourth is the one that comes off)
  // taps, a spout, the shower head up on its pipe
  for (const x of [-1, 1]) p.push({ g: C, c: K.gold, p: [x * 0.75, 1.35 + h, -l * 0.86], s: [0.13, 0.7, 0.13] }, { g: S, c: x < 0 ? K.red : K.blue, p: [x * 0.75, 1.8 + h, -l * 0.86], s: [0.36, 0.2, 0.36] });
  p.push({ g: C, c: K.gold, p: [w * 0.62, 2.5 + h, -l * 0.7], s: [0.11, 3.2, 0.11] }, { g: C, c: K.gold, p: [w * 0.62, 4.05 + h, -l * 0.86], r: [Math.PI / 2, 0, 0], s: [0.11, 1.1, 0.11] }, { g: new THREE.CylinderGeometry(0.2, 0.62, 0.5, 14), c: K.gold, p: [w * 0.62, 3.85 + h, -l * 1.0] });
  p.push({ g: S, c: K.warning, p: [0, 1.45 + h, -l * 1.0], s: [0.42, 0.34, 0.55] }, { g: S, c: K.warning, p: [0, 1.95 + h, -l * 1.08], s: [0.3, 0.3, 0.3] }, { g: B, c: K.fire, p: [0, 1.9 + h, -l * 1.17], s: [0.24, 0.12, 0.26] });   // the duck on the bow
  p.push({ g: B, c: K.red, p: [0, 1.1 + h, l * 0.72], s: [w * 1.7, 0.14, 0.3] }, { g: B, c: K.red, p: [0, 1.1 + h, l * 0.5], s: [w * 1.86, 0.14, 0.3] });   // the straps the loot stands under
  return p;
}
function krStarGeo() { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, r = i % 2 ? 0.46 : 1; s[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r); } return new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: false }); }
function krStation() {
  const { B, S, C, K } = krParts(), D = KR.station, w = D.hw, d = D.hd, H = D.h, W = D.win, p = [], box = (c, x, y, z, sx, sy, sz) => p.push({ g: B, c, p: [x, y, z], s: [sx, sy, sz] });
  // (its front looks to +x, over the square) the walls round a room open to the front, the roof and its edge
  const base = K.blue, trim = K.white;
  box(trim, 0, -1, 0, 2 * w + 2.4, 3, 2 * d + 2.4);
  box(base, -1.5 - W.deep / 2, H / 2, 0, 2 * w - 3 - W.deep + 3, H, 2 * d);
  const fx = w - W.deep / 2 - 0.0, side = d - W.w / 2;
  box(base, fx, W.y0 / 2, 0, W.deep, W.y0, 2 * d); box(base, fx, (W.y1 + H) / 2, 0, W.deep, H - W.y1, 2 * d);
  for (const s of [-1, 1]) box(base, fx, (W.y0 + W.y1) / 2, s * (W.w / 2 + side / 2), W.deep, W.y1 - W.y0, side);
  box(KR.col.room, w - W.deep + 0.12, (W.y0 + W.y1) / 2, 0, 0.2, W.y1 - W.y0, W.w); box(K.concrete, fx, W.y0 + 0.1, 0, W.deep, 0.2, W.w); box(K.rust, w - W.deep + 1.4, W.y0 + 1.0, 0, 1.6, 0.4, W.w - 1);   // the lit room, its floor and bench
  for (const y of [W.y0, W.y1]) box(trim, w + 0.1, y, 0, 0.7, 0.8, W.w + 1.6); for (const s of [-1, 1]) box(trim, w + 0.1, (W.y0 + W.y1) / 2, s * W.w / 2, 0.7, W.y1 - W.y0, 0.8);
  box(trim, 0, H + 0.1, 0, 2 * w + 1, 0.6, 2 * d + 1); box(K.slate, 0, H + 0.36, 0, 2 * w - 0.6, 0.2, 2 * d - 0.6);
  // the front door and its steps; the big star badge over it all
  box(K.night, w + 0.05, 2.6, 0, 0.3, 5.2, 5); box(K.warning, w + 0.25, 2.6, 0, 0.15, 5.2, 0.25); box(trim, w + 1, 0.3, 0, 2.2, 0.6, 7);
  const sg = krStarGeo();
  p.push({ g: C, c: trim, p: [w + 0.1, H - 2.3, 0], r: [0, 0, Math.PI / 2], s: [2.5, 0.4, 2.5] }, { g: sg, c: K.warning, p: [w + 0.3, H - 2.35, 0], r: [0, Math.PI / 2, 0], s: [2.2, 2.2, 1] });
  // the chute: a big round mouth on the roof, a slide's stripes round it
  const Q = D.chute, y = H + 0.4;
  p.push({ g: new THREE.CylinderGeometry(Q.r, Q.r * 0.55, Q.h, 24, 1, true), c: K.red, p: [Q.x, y + Q.h / 2, Q.z] }, { g: new THREE.CylinderGeometry(Q.r * 0.94, Q.r * 0.5, Q.h, 24, 1, true), c: K.ink, p: [Q.x, y + Q.h / 2, Q.z], s: [-1, 1, 1] }, { g: C, c: K.ink, p: [Q.x, y + 0.2, Q.z], s: [Q.r * 0.6, 0.2, Q.r * 0.6] },
    { g: new THREE.TorusGeometry(Q.r, 0.42, 8, 28), c: K.white, p: [Q.x, y + Q.h, Q.z], r: [Math.PI / 2, 0, 0] }, { g: new THREE.TorusGeometry(Q.r * 0.8, 0.3, 8, 28), c: K.white, p: [Q.x, y + Q.h * 0.5, Q.z], r: [Math.PI / 2, 0, 0] });
  // the lamp's foot, at the back
  p.push({ g: C, c: trim, p: [D.lamp.x, H + 1.6, D.lamp.z], s: [2.3, 3, 2.3] }, { g: C, c: trim, p: [D.lamp.x, H + 3.2, D.lamp.z], s: [3, 0.5, 3] });
  return p;
}
function krShop() {   // whose it was: its awning by the loot (the parts' order), a stand on its roof for it to come home to
  const { B, C, K } = krParts(), D = KR.shop;
  return KR_PARTS.loot.map((q, n) => {
    const p = [], a = [KR.col.pink, K.teal, K.red][n], w = D.w, h = D.h;
    p.push({ g: B, c: [KR.col.cream, K.sand, K.sea][n], p: [0, h / 2 - 1, 0], s: [D.d, h + 2, w] }, { g: B, c: K.white, p: [0, h, 0], s: [D.d + 0.8, 0.6, w + 0.8] }, { g: B, c: K.cyan, p: [D.d / 2 + 0.05, 2.6, -1.6], s: [0.2, 3, w * 0.5] }, { g: B, c: K.night, p: [D.d / 2 + 0.05, 2.1, w * 0.3], s: [0.2, 4.2, 2.2] });
    for (let i = 0; i < 8; i++) p.push({ g: B, c: i % 2 ? K.white : a, p: [D.d / 2 + 1.1, h - 1.7, (i - 3.5) * w / 8], r: [0, 0, -0.45], s: [2.6, 0.25, w / 8] });
    p.push({ g: C, c: a, p: [0, h + 0.8, 0], s: [3.2, 1.2, 3.2] }, { g: C, c: K.white, p: [0, h + 1.45, 0], s: [3.4, 0.25, 3.4] });
    return p;
  });
}
function krCrowd() {   // the people of the square, in two halves that jump by turns
  const { B, S, C, K } = krParts(), D = KR.crowd, skin = KR.col.skins, cs = [K.red, K.teal, K.warning, K.blue, K.green, K.fire, K.white, K.sea], h = [[], []];
  for (let i = 0; i < D.n; i++) {
    const x = (i % 2) * 2.6 + krRnd() * 0.8, z = (i - (D.n - 1) / 2) * D.gap, k = i % 4 === 3 ? 0.72 : 1, s = skin[(i * 5) % 6], c = cs[i % 8], y = (v) => v * k, out = h[i % 2];
    out.push({ g: C, c: K.night, p: [x, y(0.45), z], s: [0.36 * k, 0.9 * k, 0.3 * k] }, { g: S, c, p: [x, y(1.35), z], s: [0.48 * k, 0.66 * k, 0.56 * k] }, { g: S, c: s, p: [x, y(2.2), z], s: [0.42 * k, 0.44 * k, 0.42 * k] }, { g: S, c: [K.ink, K.rust, K.slate][i % 3], p: [x - 0.08, y(2.36), z], s: [0.44 * k, 0.36 * k, 0.45 * k] });
    for (const e of [-1, 1]) out.push({ g: C, c, p: [x, y(1.95), z + e * 0.62 * k], r: [e * 0.45, 0, 0], s: [0.13 * k, 0.95 * k, 0.13 * k] }, { g: S, c: s, p: [x, y(2.42), z + e * 0.84 * k], s: [0.17 * k, 0.17 * k, 0.17 * k] });
  }
  return h;
}
function krBuild() {
  if (kr.built || !he.grid) return;
  kr.built = true;
  vkQuiet(0, () => {
    const D = KR.station, K = TUNE.palette, { B, S, C } = krParts(), put = (m) => { m.visible = false; m.userData.noSolid = m.userData.noShatter = true; scene.add(m); return m; };
    const y = krFeet(D.x, D.z), st = kr.st = { x: D.x, y, z: D.z };
    st.body = put(rsqMesh(krStation())); st.body.position.set(D.x, y, D.z); st.body.castShadow = true;
    // the bars, which come down with a clang
    const W = D.win, bars = []; for (let i = 0; i <= 8; i++) bars.push({ g: C, c: K.steel, p: [0, 0, (i / 8 - 0.5) * (W.w - 0.6)], s: [0.17, W.y1 - W.y0, 0.17] }); for (const u of [-0.48, 0, 0.48]) bars.push({ g: B, c: K.steel, p: [0, u * (W.y1 - W.y0), 0], s: [0.3, 0.3, W.w - 0.3] });
    st.bars = put(rsqMesh(bars));
    // the blue light, and its beam up over the tallest roof
    const lm = new THREE.MeshBasicMaterial({ color: D.lamp.color, fog: false }), bm = new THREE.MeshBasicMaterial({ color: D.lamp.color, transparent: true, opacity: D.lamp.beam, depthWrite: false, fog: false, side: THREE.DoubleSide });
    st.lamp = put(new THREE.Mesh(new THREE.SphereGeometry(D.lamp.r, 18, 12), lm)); st.beam = put(new THREE.Mesh(new THREE.CylinderGeometry(D.lamp.r * D.lamp.wide, D.lamp.r * 0.8, D.lamp.up, 18, 1, true), bm));
    st.lamp.position.set(D.x + D.lamp.x, y + D.h + 4.6, D.z + D.lamp.z); st.beam.position.copy(st.lamp.position); st.beam.position.y += D.lamp.up / 2;
    st.perch = { x: D.x + D.perch.x, y: y + D.h + 0.46 + HE.height / 2, z: D.z + D.perch.z, nx: 1, nz: 0, open: true };
    st.shops = krShop().map(q => { const m = put(rsqMesh(q)); m.position.set(D.x + KR.shop.x, krFeet(D.x + KR.shop.x, D.z + KR.shop.z), D.z + KR.shop.z); return m; });
    st.loot = KR_PARTS.loot.map(q => put(rsqMesh(krLoot(q))));
    st.crowd = krCrowd().map(q => { const m = put(rsqMesh(q)); m.position.set(D.x + KR.crowd.x, krFeet(D.x + KR.crowd.x, D.z + KR.crowd.z), D.z + KR.crowd.z); return m; });
    const N = KR.nick, P = KR.paul;
    kr.rob.nick = krRobber(Object.assign({ col: K.green, col2: K.white, hat: K.green, skin: KR.col.skins[2], nose: K.red, patch: K.warning, bag: K.red }, N));
    kr.rob.paul = krRobber(Object.assign({ col: K.red, col2: K.white, hat: K.blue, skin: KR.col.skins[3], nose: K.fire, patch: K.white, bag: K.cyan }, P));
    st.star = put(new THREE.Mesh(krStarGeo(), new THREE.MeshBasicMaterial({ color: K.warning })));   // the gold star of the end
    kr.tub = { g: put(rsqMesh(krTubParts())), wheel: put(rsqMesh(krWheel(0, 0, 0))), x: 0, y: 0, z: 0, h: 0, v: 0, s: 0, up: 0, off: false, t: 0, honk: 0, wt: 0 };
    // the line from his hand; the arrow; ducks and confetti (one draw each)
    kr.line = put(new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 8, 1, true), new THREE.MeshBasicMaterial({ color: K.warning }))); kr.line.frustumCulled = false;
    const A = (k) => { const s = new THREE.Shape(); [[1, 0], [0, 0.95], [0, 0.42], [-1, 0.42], [-1, -0.42], [0, -0.42], [0, -0.95]].forEach((q, i) => s[i ? "lineTo" : "moveTo"](q[0] * k, q[1] * k)); return new THREE.ShapeGeometry(s); };
    kr.arrow = put(new THREE.Mesh(rsqMerge([{ g: A(1.25), c: K.ink, p: [0, 0, 0] }, { g: A(1), c: K.warning, p: [0.02, 0, 0.02] }]), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, depthTest: false, depthWrite: false, transparent: true, side: THREE.DoubleSide })));
    kr.arrow.renderOrder = 43; kr.arrow.frustumCulled = false;
    const im = (geo, mat, n) => { const m = put(new THREE.InstancedMesh(geo, mat, n)); if (!mat.vertexColors) m.setColorAt(0, krC.set(K.white)); m.count = 0; m.frustumCulled = false; return m; };
    kr.ducks = im(rsqMerge([{ g: S, c: K.warning, p: [0, 0.5, 0.1], s: [0.62, 0.5, 0.8] }, { g: S, c: K.warning, p: [0, 1.15, -0.4], s: [0.42, 0.42, 0.42] }, { g: B, c: K.fire, p: [0, 1.08, -0.88], s: [0.36, 0.16, 0.36] }, { g: S, c: K.ink, p: [-0.26, 1.28, -0.68], s: [0.1, 0.1, 0.1] }, { g: S, c: K.ink, p: [0.26, 1.28, -0.68], s: [0.1, 0.1, 0.1] }, { g: S, c: K.warning, p: [0, 0.8, 0.85], s: [0.22, 0.26, 0.3] }]), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: RSQ.lift }), KR.ducks.n + 2);
    kr.conf = im(new THREE.BoxGeometry(1, 0.15, 0.7), new THREE.MeshBasicMaterial({ color: K.white }), KR.confetti);
    const mk = (n) => Array.from({ length: n }, () => ({ life: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, r: 0, c: 0, floor: 0, s: 1 }));
    kr.duckP = mk(KR.ducks.n); kr.bits = mk(KR.confetti);
    krInGrid(st);
  });
}
// the station and its shop in the hero's own height map: he swings round them, and may stand on the roof
function krInGrid(st) {
  const g = he.grid, G = HE.grid, D = KR.station, Sh = KR.shop;
  for (const b of [{ x: st.x, z: st.z, hw: D.hw, hd: D.hd, y0: st.y - 2, y1: st.y + D.h + 0.46 }, { x: st.x + D.lamp.x, z: st.z + D.lamp.z, hw: 3, hd: 3, y0: st.y + D.h, y1: st.y + D.h + 9 }, { x: st.x + D.chute.x, z: st.z + D.chute.z, hw: D.chute.r, hd: D.chute.r, y0: st.y + D.h, y1: st.y + D.h + D.chute.h + 0.8 }, { x: st.x + Sh.x, z: st.z + Sh.z, hw: Sh.d / 2, hd: Sh.w / 2, y0: st.y - 2, y1: st.y + Sh.h + 8 }]) {
    b.kind = "building"; b.blocks = SOLID.ALL; b.noAnchor = b.hw < 9; g.boxes.push(b);
    const r = G.clear + G.cell / 2;
    for (let j = 0; j < g.nz; j++) for (let i = 0; i < g.nx; i++) { const x = g.x0 + (i + 0.5) * G.cell, z = g.z0 + (j + 0.5) * G.cell; if (Math.abs(x - b.x) > b.hw + r || Math.abs(z - b.z) > b.hd + r) continue; const k = j * g.nx + i; if (b.y1 + G.over > g.top[k]) g.top[k] = b.y1 + G.over; }
    const q = G.bucket, p = G.pad;
    for (let j = Math.floor((b.z - b.hd - p) / q); j <= Math.floor((b.z + b.hd + p) / q); j++) for (let i = Math.floor((b.x - b.hw - p) / q); i <= Math.floor((b.x + b.hw + p) / q); i++) { const key = i + "," + j; if (!g.buckets.has(key)) g.buckets.set(key, []); g.buckets.get(key).push(b); }
  }
  g.perches.push(st.perch);
}
function krWorld(on) {
  if (!kr.built) return;
  if (!on) krHide();
  if (kr.on === on) return;
  kr.on = on;
  const s = kr.st; s.body.visible = s.lamp.visible = s.beam.visible = s.bars.visible = on;
  s.shops.forEach((q, i) => { q.visible = on && i === (kr.shopN || 0); });
}
function krHide() {
  kr.auto = kr.aimed = false; kr.latch = null; kr.slow = 1; kr.back = 0;
  if (!kr.built) return;
  for (const k in kr.rob) { const r = kr.rob[k]; r.g.visible = false; r.st = "away"; }
  kr.tub.on = false;
  for (const o of [kr.tub.g, kr.tub.wheel, kr.line, kr.arrow, kr.ducks, kr.conf, kr.st.star, ...kr.st.loot, ...kr.st.crowd]) o.visible = false;
  for (const q of [...kr.duckP, ...kr.bits]) q.life = 0;
  kr.barsU = 1;
}

// ---- sounds: he grumbles, he squeaks, the chute whistles, the bars clang ----------------------------------------------------
function krGrumble(r) { const b = r.o.voice; [0, 0.13, 0.25, 0.42, 0.53].forEach((t, i) => synthBlip("sawtooth", b * (1 + 0.22 * Math.sin(i * 2.1)), b * (0.8 + 0.1 * (i % 2)), 0.12, 0.09, t)); }
function krEep(r) { synthBlip("sine", r.o.voice * 6, r.o.voice * 9, 0.13, 0.12, 0); }
function krSlide() { synthBlip("sine", 1900, 320, 1.0, 0.16, 0); synthBlip("triangle", 950, 160, 1.0, 0.06, 0); }
function krClang() { synthBlip("square", 210, 190, 0.5, 0.16, 0); synthBlip("triangle", 523, 510, 0.9, 0.14, 0); synthBlip("triangle", 811, 800, 0.7, 0.09, 0.01); noiseBurst(0.12, 1500, 0.3, 0); cameraPunch(0.25); }

// ---- ducks and confetti -------------------------------------------------------------------------------------------------------
function krThrow(list, x, y, z, v, up, floor, life) {
  kr.bitAt = (kr.bitAt + 1) % list.length; const q = list[kr.bitAt], a = krRnd() * 6.283, r = v * (0.3 + 0.7 * krRnd());
  q.x = x; q.y = y; q.z = z; q.vx = Math.cos(a) * r; q.vz = Math.sin(a) * r; q.vy = up * (0.6 + 0.6 * krRnd()); q.floor = floor; q.life = life * (0.8 + 0.4 * krRnd()); q.r = krRnd() * 6.283; q.c = Math.floor(krRnd() * 6); q.s = 0.8 + 0.4 * krRnd();
  return q;
}
function krBitsFrame(dt) {
  const K = TUNE.palette, cs = [K.red, K.warning, K.green, K.cyan, K.fire, K.white];
  const run = (P, M, duck) => {
    let n = 0;
    for (const q of P) {
      if (q.life <= 0) continue;
      q.life -= dt; if (q.life <= 0) continue;
      q.vy -= (duck ? KR.ducks.g : 9) * dt; if (!duck) { const k = Math.exp(-1.6 * dt); q.vx *= k; q.vz *= k; q.vy = Math.max(q.vy, -3.2); }
      q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt;
      if (q.y < q.floor) { q.y = q.floor; if (duck && q.vy < -3) { q.vy *= -0.55; synthBlip("square", 900 + 300 * krRnd(), 1400, 0.05, 0.035, 0); } else q.vy = 0; q.vx *= duck ? 0.75 : 0; q.vz *= duck ? 0.75 : 0; }
      if (!duck) q.r += dt * 6;
      const k = (duck ? KR.ducks.k : 0.55) * q.s * Math.min(1, q.life * 2.5);
      M.setMatrixAt(n, krM.compose(krV.set(q.x, q.y, q.z), krQ.setFromEuler(krE.set(duck ? 0 : q.r, q.r, duck ? 0 : q.r * 0.7)), krW.setScalar(k))); if (!duck) M.setColorAt(n, krC.setHex(cs[q.c])); n++;
    }
    if (duck) for (const w of [kr.rob.nick, kr.rob.paul]) if (w.st === "jail" && w.duck) { const y = w.top * w.k, lean = w.g.rotation.x, k = KR.ducks.k * 0.9; M.setMatrixAt(n++, krM.compose(krV.set(w.x - Math.sin(w.h) * -Math.sin(lean) * y, w.y + Math.cos(lean) * y - 0.15, w.z - Math.cos(w.h) * -Math.sin(lean) * y), krQ.setFromEuler(krE.set(0, w.h + 0.6 * Math.sin(state.gameT * 2), 0)), krW.setScalar(k))); }
    M.count = n; M.visible = n > 0 && kr.on; if (n) { M.instanceMatrix.needsUpdate = true; if (M.instanceColor && !duck) M.instanceColor.needsUpdate = true; }
  };
  run(kr.duckP, kr.ducks, true); run(kr.bits, kr.conf, false);
}

// ---- what he is after -----------------------------------------------------------------------------------------------------------
function krWho(m) { return m.k.i < 4 ? kr.rob.nick : kr.rob.paul; }
function krMid(r, out) { out.x = r.x; out.y = r.y + r.mid * r.o.k; out.z = r.z; return out; }
const krG = { x: 0, y: 0, z: 0 }, krT = { x: 0, y: 0, z: 0 };
function krGoal(m) {   // where he should go, now
  const k = krRow(m).key;
  if (/^(find|wrap)/.test(k)) { const r = krMid(krWho(m), krG); r.y += KR.over; return r; }
  const p = kr.st.perch; krG.x = p.x; krG.y = p.y + KR.over; krG.z = p.z; return krG;
}
function krRingAt(m) { const k = krRow(m).key; if (/^(find|wrap)/.test(k)) return krMid(krWho(m), krT); return krChuteAt(); }
function krChuteAt() { const s = kr.st, Q = KR.station.chute; krT.x = s.x + Q.x; krT.y = s.y + KR.station.h + 1; krT.z = s.z + Q.z; return krT; }
// THE RING on what he is after (the robbers'; the cat's and the balloon's keeps off Kite by its own rule, kitemission.js kmPlace). Where that is far off or behind a wall and Kite is in front of it on the glass, the ring stands
// off him, above him if in doubt, and the arrow in it points on past him: never at his own hero.
function krRing(m) {
  const t = rsqPxOff(m, m.def.kite.ring(m), KR.touch), L = KR.lift, w = kr.lift * (1 - smoothstep(0, RSQ.lead.off, t.off2)); t.push = 0; t.rx = t.x; t.ry = t.y;
  if (m.def.kite.place) return m.def.kite.place(m, t);   // (v293: his other missions' own: kitemission.js kmPlace)
  if (w <= 0.01) return t;
  const c = rsqPx(krV.set(he.x, he.y, he.z), 1), R = rsqRect(), dx = t.x - c.x, dy = t.y - c.y, d = Math.hypot(dx, dy); if (d >= L.px) return t;
  const vy = dy - L.px * (1 - d / L.px), n = Math.hypot(dx, vy) || 1, x = clamp(lerp(t.x, c.x + dx / n * L.px, w), R.x0 + KR.touch, R.x1 - KR.touch), y = clamp(lerp(t.y, c.y + vy / n * L.px, w), R.y0 + KR.touch, R.y1 - KR.touch);
  t.push = Math.hypot(x - t.x, y - t.y); t.x = x; t.y = y; t.ux = dx / n; t.uy = vy / n; return t;
}
function krLiftFrame(m, dt) {   // (eased: the ring never jumps)
  const p = m.def.kite.ring(m), on = !krSeen(p) || krFar(p) > KR.lift.from; kr.lift = clamp((kr.lift || 0) + (on ? dt : -dt) / KR.lift.t, 0, 1);
}
function krFar(p) { return Math.hypot(p.x - he.x, p.y - he.y, p.z - he.z); }
function krSeen(p) { return heClearTo(he.x, he.y + 0.6, he.z, p.x, p.y, p.z, 0.15) > 0.9; }
// (every step of his swinging) the finger near the ring is on it: hero.js goes to the thing itself
function krTouch() { return !!state.touching && !state.exploding && !menuOpen(); }
// `key`: what it is he holds on to (a robber through both his steps); `worn`: where it is, once any finger will do (he has sat down puffing a while)
const krWn = { x: 0, y: 0, z: 0 };
function krWorn(m) { const r = krWho(m); return /^wrap/.test(krRow(m).key) && r.st === "sit" && r.t > KR.run.tire + KR.anyT ? krMid(r, krWn) : null; }
function krPoint(m, dt, key = krRow(m).key.replace(/^(find|wrap)/, "rob"), worn = krWorn(m)) {
  // (his finger is read as it is, not through the kit's gesture: one already down when the call comes is swinging him, and counts)
  krLiftFrame(m, dt); const t = krRing(m), x = (state.touchNX + 1) / 2 * innerWidth, y = (1 - state.touchNY) / 2 * innerHeight, d = krTouch() ? Math.min(Math.hypot(x - t.x, y - t.y), Math.hypot(x - t.rx, y - t.ry), m.call && m.sign ? Math.hypot(x - m.sign.x, y - m.sign.y) : 1e9) : 1e9, near = d < KR.aimPx;   // (`sign`: the picture at the ring that says what the call is about, kitecat.js: touching that is touching the ring)
  // a touch on him holds on to him: the finger need not keep up with him as he runs, and a quick tap is enough. Dragged off to another
  // place (hero.js counts the places he chooses: he.picks), or lifted after a longer hold, he is let go
  if (kr.latch !== key || (krTouch() ? !near && he.picks !== kr.latchN : he.pressT > HE.touch.tap)) kr.latch = null;
  if (near && (!m.call || d < KR.touch)) { kr.latch = key; kr.latchN = he.picks; }
  // (he has sat down puffing, and Kite rests on a roof somewhere with the finger simply left down: off he goes to fetch him)
  if (!kr.latch && worn && krTouch() && he.mode === "stand" && he.modeT > KR.restT) { kr.latch = key; kr.latchN = he.picks; }
  // (he has sat down puffing a while, and Kite is about with a finger down: any finger will do)
  const any = !!worn && krTouch() && krFar(worn) < KR.anyR, on = near || !!kr.latch;
  kr.aimed = on || any;
  if (m.call && on && (m.s.pt = (m.s.pt || 0) + dt) > KR.joinT) rsqJoin(m);
  return on;
}
const krRings = { targets: (m) => [krRing(m)], cue: (m, ts) => mkCueTap(m, ts), ghost(m) { return rsqTapGhost(m, this.targets(m)); }, assist() { kr.auto = true; } };
function krProg(m, near) { const d = krFar(m.def.kite.goal(m)), ok = near || d < (m.s.best === undefined ? 1e9 : m.s.best) - 2; if (d < (m.s.best === undefined ? 1e9 : m.s.best)) m.s.best = d; return ok; }
// a robber set off on his way
function krOut(m, who, name) {
  const r = kr.rob[who], P = krRoute(name); r.name = name; r.in = !!KR.routes[name].tub; r.leapT = 0; r.duck = false; r.flip = 0; r.st = "sneak"; r.t = 0; r.w = 0; r.spin = 0; r.puff = 0; r.v = KR.run.sneak; r.seen = false; r.g.visible = true;
  // at the end of it that is nearer the middle of his picture: not right under him
  let best = 0, bd = Infinity; for (const s of [0, P.len * 0.33, P.len * 0.66, P.len]) { krOn(name, s, krT); const d = Math.abs(Math.hypot(krT.x - he.x, krT.z - he.z) - KR.start); if (d < bd) { bd = d; best = s; } }
  r.s = best; m.s.best = undefined;
  if (r.in) Object.assign(kr.tub, { on: true, off: false, t: 0, v: 0, up: 0, honk: 1.5, s: best });
}

// ---- the nine steps ----------------------------------------------------------------------------------------------------------------
const KR_I = (d) => `<svg viewBox="0 0 40 40"><g fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="3">${d}</g></svg>`;
const KR_FACE = (x, y, k, hat, w) => `<g transform="translate(${x} ${y}) scale(${k})"><ellipse cx="0" cy="0" rx="${w}" ry="10" fill="#e8b48c" stroke="none"/><path d="M${-w} -3 H${w}" stroke="#1f2328" stroke-width="7"/><circle cx="-4" cy="-3" r="1.6" fill="#f2f4f7" stroke="none"/><circle cx="4" cy="-3" r="1.6" fill="#f2f4f7" stroke="none"/><path d="M${-w} -8 Q0 -22 ${w} -8 Z" fill="${hat}" stroke="none"/><circle cx="0" cy="-17" r="3" fill="#f2f4f7" stroke="none"/><circle cx="0" cy="3" r="3" fill="#e0483e" stroke="none"/></g>`;
const KR_ICON = {
  find: (h, w) => KR_I(KR_FACE(20, 26, 0.95, h, w) + `<path d="M34 4 V14 M30 10 L34 15 L38 10" stroke="#ffd23e"/>`),
  wrap: (h, w) => KR_I(KR_FACE(20, 15, 0.7, h, w) + `<path d="M9 25 H31 M9 30 H31 M9 35 H31" stroke="#ffd23e" stroke-width="4"/>`),
  take: () => KR_I(`<path d="M10 36 V22 H30 V36 Z" fill="#2b4fb0" stroke="#f2f4f7"/><path d="M16 26 V34 M20 26 V34 M24 26 V34" stroke="#f2f4f7" stroke-width="2"/><circle cx="20" cy="14" r="5" fill="#4aa3ff" stroke="#f2f4f7" stroke-width="2"/><path d="M20 5 V2 M29 9 L32 6 M11 9 L8 6" stroke="#4aa3ff"/>`),
  drop: () => KR_I(`<path d="M10 20 H30 L27 37 H13 Z" fill="#e0483e" stroke="none"/><path d="M11.5 27 H28.5" stroke="#f2f4f7"/><path d="M6 19 H34" stroke="#f2f4f7" stroke-width="5"/><path d="M20 2 V12 M15 8 L20 13 L25 8" stroke="#ffd23e" stroke-width="3.5"/>`),
  home: () => KR_I(`<path d="M8 18 H32 V35 H8 Z" fill="#f0d8b0" stroke="none"/><path d="M5 18 L9 9 H31 L35 18 Z" fill="#e0483e" stroke="#f2f4f7"/><path d="M20 31 C12 25 14 20 17 21 C19 21 20 24 20 24 C20 24 21 21 23 21 C26 20 28 25 20 31 Z" fill="#36c46a" stroke="none"/>`),
};
function krThree(who, n, hat, w) {   // the four steps of one robber
  return [
    Object.assign({ key: "find" + n, icon: KR_ICON.find(hat, w), gesture: "hold", pay: KR.pay.find, onDone(m) { krWho(m).seen = true; krEep(krWho(m)); },
      enter(m) { krOut(m, who, m.parts[who]); rsqStationOff(m); m.s.pt = 0; m.s.seeN = 0; if (n > 1) m.s.next = true; },
      frame(m, g, dt) { return krProg(m, krPoint(m, dt)); },
      done: krFound }, krRings),
    Object.assign({ key: "wrap" + n, icon: KR_ICON.wrap(hat, w), gesture: "hold", pay: KR.pay.wrap,
      enter(m) { const r = krWho(m); r.st = "run"; r.t = 0; m.s.best = undefined; },
      frame(m, g, dt) { return krProg(m, krPoint(m, dt)); },
      done(m) {
        const r = krWho(m), p = krMid(r, krG), R = KR.reach, d = krFar(p), worn = r.st === "sit";
        if (d > (worn ? R[3] : lerp(R[0], R[1], clamp(r.t / R[2], 0, 1))) || r.t < KR.least) return false;
        const t = rsqPx(p, 1); if (t.off2 > 1 && !worn) return false;      // (he sees it happen)
        return (kr.aimed || kr.auto || (worn && state.touching)) && (krSeen(p) || r.t > KR.run.tire * 1.6);
      },
      onDone(m) { const r = krWho(m); r.out = r.in ? 1 : 0; if (r.in) r.leapT = 1e-3; r.in = false; r.st = "wound"; r.t = 0; r.w = 0; m.s.wx = 0; noiseBurst(0.11, 2600, 0.14, 0); synthBlip("triangle", 900, 1500, 0.1, 0.07, 0); krGrumble(r); voHeroWhoop(); } }, krRings),
    Object.assign({ key: "take" + n, icon: KR_ICON.take(), gesture: "hold", pay: 0, enter(m) { m.s.best = undefined; m.s.nearT = 0; },
      frame(m, g, dt) { const near = krPoint(m, dt); if (Math.hypot(kr.st.perch.x - he.x, kr.st.perch.z - he.z) < KR.land) m.s.nearT += dt; return krProg(m, near); },
      done: (m) => Math.hypot(kr.st.perch.x - he.x, kr.st.perch.z - he.z) < KR.land && he.y > kr.st.y + 8 && (!!krLeg() || m.s.nearT > KR.landT) }, krRings),
    rsqStationRow({ key: "drop" + n, icon: KR_ICON.drop(), gesture: "tap", pay: KR.pay.drop, enter(m) { rsqStationGo(m); m.s.held = 0; },
      targets: (m) => [rsqPx(krRingAt(m), KR.touchBig)], cue: (m, ts) => mkCueTap(m, ts), ghost(m) { return rsqTapGhost(m, this.targets(m)); },
      // (one thing to do here: any new touch is it, and so is a finger he simply keeps down)
      frame(m, g, dt) { m.s.held = krTouch() ? m.s.held + dt : 0; if (g.down || m.s.held > KR.keepT) { m.s.go = true; return true; } return false; },
      assist(m) { m.s.go = true; }, done: (m) => m.s.go === true,
      onDone(m) { m.s.go = false; const r = krWho(m); r.st = "chute"; r.t = 0; r.from = { x: r.x, y: r.y, z: r.z, k: r.g.scale.x }; m.s.beat = 0; whoosh(); krEep(r); } }),
  ];
}
const KR_ROWS = [
  ...krThree("nick", 1, "#36c46a", 9), ...krThree("paul", 2, "#2b4fb0", 13),
  rsqStationRow({ key: "home", icon: KR_ICON.home(), gesture: "tap", pay: KR.pay.home, enter(m) { m.shotN = 1; m.s.held = 0; m.s.lootT = 0; m.s.ready = 0; },
    targets: (m) => m.s.ready < KR.lootT ? RSQ_NONE : [rsqPx(krV.copy(krLootAt(m)).setY(krV.y + 2.4), KR.touchBig)], cue: (m, ts) => mkCueTap(m, ts), ghost(m) { return rsqTapGhost(m, this.targets(m)); },
    frame(m, g, dt) { m.s.ready += dt; if (m.s.ready < KR.lootT) return true; m.s.held = krTouch() ? m.s.held + dt : 0; if (g.down || m.s.held > KR.keepT) { m.s.go = true; return true; } return false; },
    assist(m) { m.s.go = true; }, done: (m) => m.s.go === true,
    // (Kite comes down to stand among them: a leg to a place in the square, tried clear; if it is not, he stays on the roof)
    onDone(m) { m.payShot = true; m.s.beat = 0; krBow(); whoosh(); synthBlip("sine", 400, 1300, 0.5, 0.12, 0); },
    // (a finger after payHold s: Kite is his again, and the picture goes back to him)
    payFrame(m) { const t = m.k.payT, S = m.s; if (t >= RSQ.payHold && state.touching && !m.on) { m.payShot = false; S.free = true; } for (const b of KR.show) if (S.beat < b[0] && t >= b[0]) { S.beat = b[0]; for (const w of b[1]) krShow(m, w); } } }),
];
function krShow(m, w) {
  if (w === "home") { thunk(); synthBlip("triangle", 784, 1568, 0.4, 0.14, 0); if (m.parts.loot === "trumpet") [523, 659, 784, 1047].forEach((f, i) => synthBlip("sawtooth", f, f, i > 2 ? 0.5 : 0.14, 0.09, 0.2 + i * 0.16)); }
  else if (w === "cheer") cheer(); else if (w === "fanfare") fanfare(); else if (w === "whoop") voHeroWhoop(); else if (w === "party") m.s.party = KR.partyT; else if (w === "ducks") {   // a fountain of them, up out of the chute and down into the square; one stays on Paul's head
    const s = kr.st, Q = KR.station.chute, D = KR.ducks.end; krSlide(); for (let i = 0; i < KR.ducks.n; i++) { const q = krThrow(kr.duckP, s.x + Q.x, s.y + KR.station.h + Q.h, s.z + Q.z, 1, D.up, krFeet(s.x + KR.crowd.x, s.z) + 0.05, KR.ducks.life); q.vx = D.x[0] + krRnd() * D.x[1]; q.vz = (krRnd() - 0.35) * D.z; } kr.rob.paul.duck = true;
  } else if (w === "sulk") { krGrumble(kr.rob.nick); krGrumble(kr.rob.paul); }
}
function krLootAt(m, out) {   // where the loot is: waiting before the door, or on its way up on to its shop's stand
  const s = kr.st, a = KR.loot, b = KR.shop, t = m.k.phase === "pay" || m.k.fin ? clamp((m.k.fin ? 9 : m.k.payT) / a.fly, 0, 1) : 0, e = t * t * (3 - 2 * t), x0 = s.x + a.x, z0 = s.z + a.z, x1 = s.x + b.x, z1 = s.z + b.z, y0 = krFeet(x0, z0), y1 = krFeet(x1, z1) + b.h + 1.55;
  return (out || krV).set(lerp(x0, x1, e), lerp(y0, y1, e) + 4 * e * (1 - e) * a.arc, lerp(z0, z1, e));
}

// ---- on to the roof ------------------------------------------------------------------------------------------------------------------
function krLeg(any, p = kr.st.perch, ok = null) {   // (`ok`: what else a way on to it must keep clear of)
  const d = Math.hypot(p.x - he.x, p.z - he.z) || 1, D = Math.hypot(d, p.y - he.y), P = HE.perch;
  for (const [k, up] of any ? [[1.3, 0]] : KR.legs) {   // (straight in, slower, then over the top of what is in the way)
    const l = { p0: [he.x, he.y, he.z], v0: [he.vx * (up ? 0.3 : 1), up || he.vy, he.vz * (up ? 0.3 : 1)], p1: [p.x, p.y, p.z], v1: [(p.x - he.x) / d * 4, -9, (p.z - he.z) / d * 4], T: clamp(D / P.speed, P.tMin, P.tMax) * k, t: 0, to: p };
    if (any || (heLegClear(l) && (!ok || ok(l)))) return l;
  }
  return null;
}

const krD = { x: 0, y: 0, z: 0 }, krLp = [0, 0, 0, 0, 0, 0];
// near a robber he is on, and in the clear: a line takes him in to him, not past him (hero.js, before each step of his swinging)
function krDive() {
  const m = krNow(), r = m && m.k.phase === "do" && (kr.aimed || kr.auto) ? m.def.kite.dive(m) : null; if (!r) return;
  const D = KR.dive, d = krFar(krMid(r, krG));
  if (r.t < D.after || d > D.from || d < D.off * D.again || (kr.diveT = (kr.diveT || 0) - 1) > 0) return;
  kr.diveT = D.every; const w = krWayIn(r, d); if (!w) return;
  he.leg = w.l; heMode("leg"); he.leg = w.l; heShoot(w.l); whoosh();
}
// (v286) the line in: to where the robber will be by then, not where he is; and of the ways that are clear, the one that has him in
// sight the most of it (`n` of 5 looks), or null
function krWayIn(r, d) {
  const D = KR.dive, dx = he.x - r.x, dz = he.z - r.z, h = Math.hypot(dx, dz), a0 = h > 4 ? Math.atan2(dz, dx) : he.psi;
  const w = D.aside * Math.min(1, camera.aspect) * (kr.sq = kr.sq > 0 ? -1 : 1);   // (looking a little past him: Kite's own back is not over him)
  const T = clamp(d / D.v, D.t[0], D.t[1]), v = r.st === "sit" ? 0 : lerp(KR.run.v, KR.run.puffed, clamp(((r.st === "run" ? r.t : 0) + T / 2) / KR.run.tire, 0, 1));
  const on = r.at ? (t) => r.at(t, krD) : (t) => { if (v) krOn(r.name, r.s + v * t, krD); else { krD.x = r.x; krD.y = r.y; krD.z = r.z; } krD.y += r.mid * r.o.k; return krD; };
  let best = null, bs = -1; const e = on(T), ex = e.x, ey = e.y, ez = e.z, ox = camera.position.x - he.x, oy = camera.position.y - he.y, oz = camera.position.z - he.z;   // (v293: and the picture's, which comes behind him)
  for (const a of D.round) {
    const c = Math.cos(a0 + a), s = Math.sin(a0 + a), l = { p0: [he.x, he.y, he.z], v0: [he.vx, he.vy, he.vz], p1: [ex + c * D.off, ey + D.up, ez + s * D.off], v1: [-Math.cos(a0 + a + w) * D.v1, 2, -Math.sin(a0 + a + w) * D.v1], T, t: 0, to: null };
    if (!heLegClear(l)) continue;
    let n = 0; for (const u of [0.1, 0.3, 0.5, 0.75, 1]) { heLegAt(l, u, krLp); const q = on(T * u); if (heClearTo(krLp[0], krLp[1] + 1.5, krLp[2], q.x, q.y, q.z, 0.3) > 0.97 && heClearTo(krLp[0] + ox, krLp[1] + oy, krLp[2] + oz, q.x, q.y, q.z, 0.1) > 0.985) n++; }
    if (n > bs) { bs = n; best = l; } if (n === 5) break;
  }
  return best && { l: best, n: bs };
}
// (v286) found: near, in sight, and with a line in to him that keeps him there -- not a glimpse between two towers --, and in the picture; or near and in sight for so long
function krFound(m) {
  const r = krWho(m), d = krFar(krMid(r, krG)); if (m.call || d >= KR.see || !krSeen(krG)) return false;
  const S = m.s; S.seeN = (S.seeN || 0) + 1; if (S.seeN > KR.seeMost * 60 || d < KR.dive.off * 2) return true;
  if (S.seeN % 4 !== 1 || he.mode === "stand" || rsqPx(krMid(r, krT), 1).off2 > KR.chase.in) return false;   // (and in the picture: the camera is turning to him)
  const w = krWayIn(r, d); if (!w || w.n < 5) return false;
  const c = camera.position, q = krMid(r, krT), h = r.mid * r.o.k; for (const u of [-0.8, 0, 0.9]) if (heClearTo(c.x, c.y, c.z, q.x, q.y + u * h, q.z, 0.1) < 0.985) return false;   // (and he sees him too, feet to head, not only Kite)
  return true;
}

function krBow() {
  const s = kr.st, b = KR.bow, x = s.x + b.x, z = s.z + b.z, to = { x, y: krFeet(x, z) + HE.height / 2, z, nx: 1, nz: 0 };
  const l = { p0: [he.x, he.y, he.z], v0: [10, 16, 0], p1: [to.x, to.y, to.z], v1: [6, -8, 0], T: b.t, t: 0, to };
  if (heLegClear(l)) { he.leg = l; heMode("leg"); he.leg = l; heFlip(); }
}

// ---- drawn every frame -----------------------------------------------------------------------------------------------------------------
function krPose(r, dt, t) {
  const o = r.o, G = r.g, run = r.st === "run" || r.st === "sneak", gait = r.name, f = r.s * 1.15 / o.k;
  let y = r.y, rx = 0, rz = 0, h = r.h, armX = 0, a = Math.sin(f * 1.6);
  r.legs[0].rotation.x = r.legs[1].rotation.x = 0; r.sack.visible = true; r.arms.visible = r.w < 0.3 && r.st !== "jail"; r.wrap.visible = r.w > 0.02; r.folded.visible = r.st === "jail"; r.face.visible = r.st === "jail" || r.st === "hang" || r.st === "chute" || r.w > 0.5;
  if (run && !r.hop) {
    r.legs[0].rotation.x = a * 0.95; r.legs[1].rotation.x = -a * 0.95; armX = -1.1 + a * 0.5; y += Math.abs(a) * 0.35 * o.k;
    if (gait === "tiptoe") { rx = -0.16; armX = -1.5 + 0.2 * a; y += Math.abs(Math.sin(f * 1.6)) * 0.4; }
    else if (gait === "hop") { const q = Math.abs(Math.sin(f * 0.8)); y += q * 2.4; r.legs[0].rotation.x = r.legs[1].rotation.x = 0.9 * (1 - q) - 0.3; armX = -2.7 * q; }
    else if (gait === "twirl") { h += f * 0.9; armX = -1.45; rz = 0.12 * Math.sin(f); }
    else if (gait === "roll") { rx = -f * 0.55; y += 0; }
    else if (gait === "march") { r.legs[0].rotation.x = Math.max(0, a) * 1.45; r.legs[1].rotation.x = Math.max(0, -a) * 1.45; armX = a * 1.1; }
    else if (gait === "tub") { const T = kr.tub.g; r.legs[0].rotation.x = r.legs[1].rotation.x = 1.45; armX = -1.25 + 0.12 * Math.sin(t * 9); r.sack.visible = false; y = T.position.y + KR.tub.seat; rz = T.rotation.z * 1.4; rx = 0.05 * Math.sin(t * 5); }
    else if (gait === "skip") { const q = Math.abs(Math.sin(f * 0.9)); y += q * 1.7; rz = 0.2 * Math.sin(f * 0.9); armX = -2 + a; }
  } else if (r.hop && r.in) { r.legs[0].rotation.x = r.legs[1].rotation.x = 1.45; armX = -2.9; r.sack.visible = false; y += KR.tub.seat; rx = kr.tub.g.rotation.x; }
  else if (r.hop) { r.legs[0].rotation.x = 1.1; r.legs[1].rotation.x = -1.1; armX = -2.8 + 0.4 * Math.sin(t * 22); }
  else if (r.st === "sit") { r.legs[0].rotation.x = r.legs[1].rotation.x = 1.5; y -= o.leg * o.k * 0.82; armX = -0.4; const q = Math.sin(t * 7); G.userData.sy = 1 + 0.045 * q; }
  else if (r.st === "wound" || r.st === "hang" || r.st === "chute") { const q = Math.sin(t * 15); r.legs[0].rotation.x = q * 1.15; r.legs[1].rotation.x = -q * 1.15; r.legs[0].rotation.z = 0.15 * q; if (r.flip) { rx = Math.PI * r.flip; r.sack.visible = r.flip < 0.5; } }
  else if (r.st === "jail") { r.legs[0].rotation.x = r.legs[1].rotation.x = 1.45; armX = -0.75; rx = -0.26 + 0.05 * Math.sin(t * 1.3); r.sack.visible = false; if (Math.sin(t * 1.1 + o.voice) > 0.93) r.legs[0].rotation.x += 0.4 * Math.abs(Math.sin(t * 14)); }
  if (r.st !== "chute") r.flip = 0;
  if (r.st === "wound") h += r.spin;
  r.arms.rotation.x = armX;
  r.sack.rotation.set(0.12 * Math.sin(f * 1.6), 0, 0.2 * Math.sin(f * 0.8) + (r.st === "hang" ? 0.25 * Math.sin(t * 3) : 0));
  // (rolling, he turns about his own middle)
  if (gait === "roll" && run && !r.hop) { const c = r.mid * o.k; krW.set(0, -c, 0).applyEuler(krE.set(rx, h, 0, "YXZ")); G.position.set(r.x + krW.x, r.y + c + krW.y, r.z + krW.z); }
  else G.position.set(r.x, y, r.z);
  G.rotation.set(rx, h, rz);
  const sy = r.st === "sit" ? G.userData.sy : 1; G.scale.set(r.k, r.k * sy, r.k);
  if (r.wrap.visible) { const q = clamp(r.w, 0, 1), pop = r.w >= 1 && r.st === "wound" ? 1 + 0.35 * Math.max(0, 1 - (r.t - KR.wind.t) * 5) * (r.t > KR.wind.t ? 1 : 0) : 1; r.wrap.scale.set(pop, q * pop, pop); r.wrap.position.y = r.o.leg * (1 - q); }
}
function krFrame(m, dt) {
  const live = m === rsq.m, k = m.k, S = m.s, key = live ? krRow(m).key : "over", t = state.gameT, st = kr.st, N = kr.rob.nick, P = kr.rob.paul;
  if (!live || k.lvl < 4 || state.touching || k.phase !== "do") kr.auto = false;
  if (!live || !/^(find|wrap|take)/.test(key) || (k.phase !== "do" && !/^find/.test(key))) { kr.aimed = false; kr.latch = null; }   // (found: straight on after him, held as he was)
  for (const r of [N, P]) {
    if (r.st === "away") continue;
    r.t += dt; r.k = r.st === "jail" ? r.o.jail : r.in ? KR.tub.k : r.leapT && (r.st === "sit" || r.st === "wound") ? KR.tub.kOut : r.o.k; r.hop = false;
    if (r.st === "sneak" || r.st === "run") {
      const R = KR.run; let v = r.st === "sneak" ? R.sneak : lerp(R.v, R.puffed, clamp(r.t / R.tire, 0, 1));
      krOn(r.name, r.s, krT); if (krT.hop) v = Math.max(v, r.in ? KR.tub.hopV : R.hopV);
      r.s += v * dt; krOn(r.name, r.s, krT); r.x = krT.x; r.y = krT.y; r.z = krT.z; r.h += wrapPi(krT.h - r.h) * (1 - Math.exp(-(r.in ? 6 : 9) * dt)); r.hop = krT.hop;
      if (krT.hop && !r.hopped) krEep(r); r.hopped = krT.hop;
      if (r.st === "run" && r.t > R.tire && !krT.hop && (!r.in || krT.left > KR.tub.out + 1)) {   // (from his bath, only with room to climb out short of the next crossing)
        if (r.in) krTubStop(r); else { r.st = "sit"; krGrumble(r); } }
    } else if (r.st === "sit") {
      if (r.t < r.leapT) { const u = 1 - (r.leapT - r.t) / KR.tub.leap; r.x = lerp(r.l0.x, r.l1.x, u); r.z = lerp(r.l0.z, r.l1.z, u); r.y = lerp(r.l0.y, r.l1.y, u) + 4 * u * (1 - u) * 3.2; }
      r.puff -= dt; if (r.puff <= 0) { r.puff = 0.9; noiseBurst(0.25, 700, 0.05, 0); } }
    else if (r.st === "wound") {
      const W = KR.wind; r.spin += dt * 22 * (1 - clamp(r.t / W.t, 0, 1)); r.w = clamp((r.t - W.out) / (W.t - W.out), 0, 1);
      if (r.w >= 1 && !S["pop" + k.i]) { S["pop" + k.i] = true; synthBlip("sine", 300, 1500, 0.09, 0.2, 0); chime(); for (let i = 0; i < 14; i++) krThrow(kr.bits, r.x, r.y + 3, r.z, 9, 9, r.y, 1.2); }
      if (r.out && r.t < W.t) r.y += dt * KR.tub.lift / W.t;   // (up out of his bath, which rolls on)
      if (r.t < W.t) { S.gx = r.x; S.gy = r.y; S.gz = r.z; } else { const u = clamp((r.t - W.t) / W.up, 0, 1), e = u * u * (3 - 2 * u); krHang(krU, r, dt); r.x = lerp(S.gx, krU.x, e); r.y = lerp(S.gy, krU.y, e) + 4 * e * (1 - e) * W.arc; r.z = lerp(S.gz, krU.z, e); r.k = lerp(r.o.k, r.o.hang, e); if (u >= 1) { r.st = "hang"; krGrumble(r); r.puff = 4; } }
    } else if (r.st === "hang") { krHang(krU, r, dt); r.x = krU.x; r.y = krU.y; r.z = krU.z; r.k = r.o.hang; r.h = he.psi + 0.5 * Math.sin(t * 1.7); r.puff -= dt; if (r.puff <= 0) { r.puff = 5; krGrumble(r); } }
    else if (r.st === "chute") krDown(m, r, dt);
    if (r.st !== "away") krPose(r, dt, t);
  }
  krTubFrame(m, dt);
  // time and the camera for it
  kr.slow = live && k.phase === "pay" && /^wrap/.test(key) && k.payT < KR.wind.t ? KR.wind.slow : 1;
  const bk = live && (/^take/.test(key) || krChase() > 0.3) ? 1 : 0; kr.back = clamp(kr.back + (bk ? dt : -dt) / KR.backT, 0, 1);
  // the bars: up while one comes down the chute, down with a clang
  kr.barsU = kr.barsU === undefined ? 1 : kr.barsU; const up = S.barsUp ? 0 : 1; kr.barsU = up ? Math.min(1, kr.barsU + dt / 0.22) : Math.max(0, kr.barsU - dt / 0.35);
  krBarsPut();
  // the loot, the crowd, the confetti
  const last = key === "home" || !live, li = KR_PARTS.loot.indexOf(m.parts.loot);
  st.loot.forEach((q, i) => {
    const T = kr.tub, tied = !last && live && P.in && (P.st === "sneak" || P.st === "run"); q.visible = (last || tied) && i === li;
    if (q.visible && tied) { q.position.set(0, KR.tub.h + 1.15, KR.tub.l * 0.3).applyEuler(T.g.rotation).add(T.g.position); q.rotation.copy(T.g.rotation); q.scale.setScalar(KR.tub.loot); }
    else if (q.visible) { const s = live && k.phase === "do" ? smoothstep(0, KR.lootT, S.ready) * (1 + 0.05 * Math.sin(t * 5)) : 1; q.position.copy(krLootAt(m, krU)); q.rotation.y = -Math.PI / 2 + (live && k.phase === "do" ? 0.25 * Math.sin(t * 1.5) : 0); q.rotation.x = q.rotation.z = 0; q.scale.setScalar(Math.max(0.01, s * KR.loot.k)); } });
  const joy = !live || (last && k.phase === "pay");
  st.crowd.forEach((q, i) => { q.visible = last; if (last) q.position.y = krFeet(q.position.x, q.position.z) + (joy ? Math.abs(Math.sin(t * 6 + i * 1.6)) * 1.3 : 0); });
  const won = !live ? 9 : last && k.phase === "pay" ? k.payT - KR.loot.fly : 0; st.star.visible = won > 0;
  if (won > 0) { const u = Math.min(1, won / 0.5), q = krLootAt(m, krU); st.star.position.set(q.x, q.y + KR.starUp, q.z); st.star.rotation.y = Math.PI / 2 + 0.5 * Math.sin(t * 2); st.star.scale.setScalar(KR.starR * u * (1 + 0.6 * Math.sin(u * Math.PI))); }
  if (S.party > 0) { S.party -= dt; for (let i = 0; i < 3; i++) { const q = krThrow(kr.bits, st.x + KR.crowd.x + (krRnd() - 0.5) * 12, st.y + 17 + krRnd() * 6, st.z + (krRnd() - 0.4) * 34, 5, 4, st.y + 0.3, 5); q.vy -= 3; } }
  krBitsFrame(dt);
  if (!live) kr.arrow.visible = kr.line.visible = false;
}
// the tub stops, a wheel off it; he hops out in front of it, still between the lanes, and sits
function krTubStop(r) {
  const T = kr.tub, D = KR.tub, fx = -Math.sin(r.h), fz = -Math.cos(r.h); r.in = false; r.st = "sit"; r.puff = 0; r.leapT = r.t + D.leap; r.l0 = { x: r.x, y: r.y, z: r.z };
  const x = r.x + fx * D.out, z = r.z + fz * D.out; r.l1 = { x, y: krRoad(x, z), z }; krTubWheel(); krGrumble(r); synthBlip("sine", 700, 180, 0.35, 0.12, 0); noiseBurst(0.4, 500, 0.09, 0);
}
function krTubWheel() { const T = kr.tub; if (T.off) return; T.off = true; T.wt = 0; synthBlip("triangle", 420, 900, 0.09, 0.16, 0); }
function krTubFrame(m, dt) {
  const T = kr.tub, D = KR.tub, r = kr.rob.paul, t = state.gameT; if (!T.on) return;
  if (m !== rsq.m || /^(take2|drop2|home)/.test(krRow(m).key) && Math.hypot(T.x - he.x, T.z - he.z) > D.gone) { T.on = T.g.visible = T.wheel.visible = false; return; }
  if (r.in) {
    const was = T.air; T.x = r.x; T.z = r.z; T.y = r.y; T.h = r.h; T.s = r.s; T.air = r.hop; T.v = lerp(KR.run.v, KR.run.puffed, clamp(r.st === "run" ? r.t / KR.run.tire : 0, 0, 1));
    if (T.air && !was) synthBlip("sine", 180, 620, 0.3, 0.14, 0);                          // boing
    if (!T.air && was) { T.squash = 1; synthBlip("sine", 300, 120, 0.16, 0.14, 0); }
    if ((T.honk -= dt) <= 0) { T.honk = D.honk; synthBlip("square", 330, 310, 0.13, 0.07, 0); synthBlip("square", 440, 415, 0.2, 0.07, 0.17); }
    if ((T.t -= dt) <= 0) { T.t = D.bubble; const q = krThrow(kr.bits, T.x + Math.sin(T.h) * D.l * 0.5, T.y + D.h + 1, T.z + Math.cos(T.h) * D.l * 0.5, 1.5, 5, T.y, 1.6); q.c = 5; }   // suds
  } else if (!T.off) {   // (he is lifted out of it: it rolls on a little, still on its way, and never stops in the air)
    T.v = Math.max(T.air ? D.hopV * 0.8 : 0, T.v - D.brake * dt); T.s += T.v * dt; krOn("tub", T.s, krT); T.x = krT.x; T.y = krT.y; T.z = krT.z; T.air = krT.hop; if (T.v < 0.1 && !T.air) krTubWheel();
  }
  T.squash = Math.max(0, (T.squash || 0) - dt * 3.5);
  const run = r.in || !T.off, k = 1 - 0.22 * Math.sin(T.squash * Math.PI) * (T.squash > 0 ? 1 : 0), dip = T.off ? 0.13 : 0;
  T.g.visible = T.wheel.visible = kr.on; T.g.rotation.order = "YXZ";
  T.g.position.set(T.x, T.y + (run && !T.air ? 0.12 * Math.abs(Math.sin(t * 11)) : 0), T.z);
  T.g.rotation.set(T.air ? 0.1 * Math.sin(t * 7) : 0, T.h + (run ? 0.02 * Math.sin(t * 5.3) : 0), (run ? 0.07 * Math.sin(t * 6.1) : 0) - dip); T.g.scale.set(1, k, 1);
  // the wheel: on it, or hopping off ahead of it to lie down flat
  const wx = D.w / 2 - 0.35, wz = -D.l * 0.3;
  if (!T.off) { krV.set(wx, 0.85, wz).applyEuler(T.g.rotation).add(T.g.position); T.wheel.position.copy(krV); T.wheel.rotation.copy(T.g.rotation); }
  else { T.wt = Math.min(1.4, T.wt + dt); const u = T.wt / 1.4; krV.set(wx, 0, wz - 3.2 * u).applyEuler(krE.set(0, T.h, 0)); T.wheel.position.set(T.x + krV.x, krRoad(T.x + krV.x, T.z + krV.z) + lerp(0.85, 0.32, u) + 1.5 * Math.abs(Math.cos(u * Math.PI * 2.5)) * (1 - u), T.z + krV.z); T.wheel.rotation.set(0, T.h, Math.PI / 2 * u * u); }
}
function krBarsPut() { const W = KR.station.win, s = kr.st; s.bars.position.set(s.x + KR.station.hw - 0.15, s.y + (W.y0 + W.y1) / 2 + (1 - kr.barsU) * (W.y1 - W.y0) * 0.97, s.z); s.bars.scale.y = Math.max(0.05, kr.barsU); s.bars.visible = kr.on && kr.barsU > 0.08; }
// under him on the line, swinging a little behind the way he goes
function krHang(out, r, dt) { const H = KR.hang, sx = -Math.sin(he.psi), sz = -Math.cos(he.psi), sw = 0.5 * Math.sin(state.gameT * 2.3); return out.set(he.x + sx * H.fwd + Math.cos(he.psi) * (H.side + sw), he.y - H.down - r.tall * r.o.hang * 0.75, he.z + sz * H.fwd - Math.sin(he.psi) * (H.side + sw)); }
// into the chute, down it, out in the room behind the bars; and there he sits
function krDown(m, r, dt) {
  const s = kr.st, D = KR.station, Q = D.chute, S = m.s, T = KR.down, F = r.from, t = r.t, nick = r === kr.rob.nick, mx = s.x + Q.x, mz = s.z + Q.z, my = s.y + D.h + Q.h, bx = s.x + D.hw - D.win.deep + 2.4, bz = s.z + (nick ? -1 : 1) * D.win.w * 0.24, by = s.y + D.win.y0 + 0.2;
  S.barsUp = t < T[2];
  const big = r.o.k * KR.chuteK, stuck = my + r.o.leg * big * 1.05 + KR.chuteUp;
  if (t < T[0]) { const u = t / T[0], e = u * u * (3 - 2 * u); r.x = lerp(F.x, mx, e); r.z = lerp(F.z, mz, e); r.y = lerp(F.y, stuck, e) + 4 * e * (1 - e) * 5; r.k = lerp(F.k, big, e); r.flip = e; r.h += wrapPi(-Math.PI / 2 - r.h) * e; }
  else if (t < T[1]) { r.flip = 1; r.k = big; r.x = mx; r.z = mz; const u = clamp((t - T[1] + 0.35) / 0.35, 0, 1); r.y = stuck - 0.35 * Math.abs(Math.sin(t * 9)) - 14 * u * u; if (u > 0 && !S["slide" + m.k.i]) { S["slide" + m.k.i] = true; krSlide(); } if (u > 0.75) r.k = 0.001; }
  else {   // (he comes out of the ceiling of the room and bounces once)
    const u = clamp((t - T[1]) / (T[2] - T[1] - 0.15), 0, 1), b = Math.abs(Math.cos(u * Math.PI * 1.5)) * (1 - u);
    r.flip = 0; r.x = bx; r.z = bz; r.y = by + b * (D.win.y1 - D.win.y0 - 3); r.k = r.o.jail; r.h = -Math.PI / 2;
    if (!S["thud" + m.k.i]) { S["thud" + m.k.i] = true; thunk(); }
    if (t >= T[2]) { if (!S["clang" + m.k.i]) { S["clang" + m.k.i] = true; krClang(); } r.w = Math.max(0, r.w - dt * 3); }
    if (nick && t > T[3]) {   // out of his sack, up out of the chute after him: rubber ducks
      const n = Math.floor((t - T[3]) / KR.ducks.every); S.duck = S.duck || 0;
      while (S.duck < n && S.duck < KR.ducks.n) { S.duck++; const q = krThrow(kr.duckP, bx + 2, by + 3.4, bz + 1.6, 3, 5, krFeet(s.x + D.hw + 6, s.z) + 0.05, KR.ducks.life); q.vx = 7 + krRnd() * 7; q.vz = (krRnd() - 0.35) * 9; q.r = krRnd() * 6.28; }
      r.sackOut = S.duck < KR.ducks.n;
    }
    if (t >= T[4]) { r.st = "jail"; r.duck = nick; if (nick) synthBlip("square", 1000, 1500, 0.07, 0.05, 0); r.y = by + 0.7 - r.o.leg * r.o.jail; r.w = 0; r.puff = 0; krGrumble(r); }
  }
}
// (rescuekit.js rsqLate: the frame's own camera is set) the yellow line from his hand, and the big yellow arrow
function krLate(m) {
  const r = krWho(m), k = m.k, key = krRow(m).key, on = (r.st === "wound" || r.st === "hang") && !m.call;
  // from his palm to the bow on top of the parcel; on its way out while he is still running
  if (on) krString(krPalm(), krW.set(r.x, r.y + (r.st === "wound" && r.t < KR.wind.t ? r.mid : r.o.leg + r.o.body) * r.k, r.z), r.st === "wound" ? clamp(r.t / KR.wind.out, 0, 1) : 1, r.st === "hang" ? 0.09 : 0.2); else kr.line.visible = false;
  // (the parcel is up: the arrow already shows the way to the station, before the next step's ring)
  const up = k.phase === "pay" && /^wrap/.test(key) && k.payT > KR.wind.t + KR.wind.up * 0.5;
  krArrow(up ? rsqPxOff(m, krChuteAt(), KR.touch) : k.phase === "do" && /^(find|wrap|take)/.test(key) ? krRing(m) : null);
}
function krPalm() { const J = vehicleModel.userData.J; return J ? krV.set(0, -0.39, 0).applyMatrix4(J.eL.matrixWorld) : krV.set(he.x, he.y, he.z); }   // his left hand
// the line between two places (`b` is used up), so much of it out, so thick
function krString(a, b, u, w) {
  const L = kr.line; L.visible = true; b.sub(a); const d = Math.max(0.05, b.length() * u); b.normalize();
  L.position.copy(a).addScaledVector(b, d / 2); L.quaternion.setFromUnitVectors(krUp, b); L.scale.set(w, d, w);
}
// the big yellow arrow at the ring `t`, or put away
function krArrow(t, under) {
  const A = kr.arrow, show = !!t && !state.exploding && !menuOpen(); A.visible = show; if (!show) return;
  const o = KR.arrow, bob = Math.sin(state.gameT * 6) * o.bob;
  if (t.off2 > RSQ.lead.off || t.push > KR.touch * 0.4) { t.side = 0; const c = o.edge + bob; rsqOut(clamp(t.x + t.ux * c * 0.3, o.px * 1.3, innerWidth - o.px * 1.3), clamp(t.y + t.uy * c * 0.3, o.px * 1.3, innerHeight - o.px * 1.3), RSQ.lead.at, A.position); A.quaternion.copy(camera.quaternion); A.rotateZ(Math.atan2(-t.uy, t.ux)); }
  else { const y = t.y - KR.touch - o.px + bob, R = rsqRect(), below = kmArrowSide(t, under ? t.y + KR.touch + o.px * 2 < R.y1 : y - o.px < R.y0); t.side = below ? 1 : -1; rsqOut(t.x, below ? t.y + KR.touch + o.px - bob : y, RSQ.lead.at, A.position); A.quaternion.copy(camera.quaternion); A.rotateZ(below ? Math.PI / 2 : -Math.PI / 2); }
  A.scale.setScalar(o.px / rsqPxM(RSQ.lead.at));
  if (rsqLd.arrow) rsqLd.arrow.visible = false;   // (one arrow: this one)
}
function krShot(m) {
  const s = kr.st, D = KR.station, pts = [], P = (x, y, z) => pts.push(new THREE.Vector3(s.x + x, s.y + y, s.z + z)), C = KR.cam;
  if (!m.shotN) { for (const z of [-C.w, C.w]) for (const y of [C.y[0], D.h + C.y[1]]) P(D.hw, y, z); }
  else for (const q of C.end) P(...q);
  const f = m.shotN ? C.fwdEnd : C.fwd; return { fwd: new THREE.Vector3(...f).normalize(), pts };
}

rsqRegister({
  kite: { goal: krGoal, ring: krRingAt, who: (m, out) => krMid(krWho(m), out), dive: (m) => /^wrap/.test(krRow(m).key) ? krWho(m) : null,
    chase: (m) => /^(find|wrap)/.test(krRow(m).key) ? 1 - smoothstep(KR.chase.near, KR.chase.far, krFar(krMid(krWho(m), krG))) : 0 },
  key: "robbers", kind: "hero", rows: KR_ROWS, tune: KR.kit, pointing: true, body: KR.body, build: krBuild, world: krWorld, hide: krHide, frame: krFrame, late: krLate, shot: krShot,
  busy: () => false, playing: () => false, free: () => kr.built && !dadActive(),
  site() {
    const parts = krPick(), P = krRoute(parts.nick).L, a = P[0].a, b = P[P.length - 1].b;
    return { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, parts };
  },
  begin(m) {
    m.parts = m.site.parts; m.s = { beat: 0, party: 0 }; kr.rob.nick.st = kr.rob.paul.st = "away"; kr.rob.nick.g.visible = kr.rob.paul.g.visible = false;
    kr.shopN = KR_PARTS.loot.indexOf(m.parts.loot); kr.st.shops.forEach((q, i) => { q.visible = i === kr.shopN; });
  },
  bang() {}, flareAt: () => { const r = kr.rob.nick; return { x: r.x, y: r.y + KR.flareUp, z: r.z }; },
  // what the step is about: how far off he may go (rescuekit.js `away`); on the roof, his place there
  station(m) { const k = krRow(m).key, p = kr.st.perch; return /^(find|wrap)/.test(k) ? krMid(krWho(m), {}) : { x: p.x, y: p.y, z: p.z, h: -Math.PI / 2 }; },
  clear: () => true, glide() { const l = krLeg() || (kr.forced = (kr.forced || 0) + 1, krLeg(true)); he.leg = l; heMode("leg"); he.leg = l; heShoot(l); whoosh(); return { T: l.T + 0.15, path: () => ({ x: he.x, y: he.y, z: he.z, h: he.psi }) }; },
  go() { kr.auto = true; }, going: () => kr.auto, coast() {}, steered: () => false, still() {}, put() {},
  fly() {}, far: (m) => Math.hypot(kr.st.x - he.x, kr.st.z - he.z) > KR.gone,
});
