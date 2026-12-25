"use strict";
// ---------------------------------------------------------------------------
// WORKING RULES -- THE MONSTER TRUCK'S SECOND MISSION: A STUCK TRAIN (v294; the parent, 2026-12-24: "Monster truck: a stuck train"). A DEF of the
// rescue kit (rescuekit.js), act `train`. The truck, its winch, the finger on the spot and the clods are the bus rescue's own, called as they are
// (truckrescue.js "SHARED"); this file owns the track, the train and who rides in it, what lies on the line, and the eight steps: hoops there, back up,
// the hook on what is in the way, pull it off, the hook on the train, pull it free, unhook, the whistle.
//
// A PLACE (TUNE.rescue.train.sites) is laid out as the bus's are: `a` metres along the line the way the train goes, `b` to its right (bzAt); the train's
// nose is at a 0, the shots look across from +b, and he works on the far side, so nothing of his is ever between him and the train. Out of a tunnel
// behind it and into one ahead. IT IS THERE ONLY WHILE THE MISSION IS: built at the call, away with it (ttHide), its solids sunk under the world
// (ttSolids). Never called with him standing where it would be (ttIn). Surveyed clear of the motorway, the streets, the arena, the bus's places and water.
// TWO PLACES ON EACH SIDE OF THE MOTORWAY, which he is never sent across: so by the radio button, bus and train by turns, no train stands where the last
// one did. The radio's goes round the arena as the bus's does (bzRoute with ttRoute as its last stretch), and what he has just helped goes in a puff.
// THE TRUCK DRIVES ITSELF between his spots with the shot still on: the station moves along a line (ttStation, S.leg) and the kit's hold takes him along.
//   leg 0 beside the line, pulling what is on it away; 1 backing round to the train; 2 in front of it, pulling; 3 driving out of its way; 4 beside it.
// NOBODY IS EVER HURT: people, cows, hen, mole and snail are rsqMesh (no solid) and stand or skip clear of his wheels (bzAside); the train is one solid
// that follows it, never crushed, never stood on, and it never goes while he is on the line: it leaves only from his tap at leg 4.
// THE PARTS (TT_PARTS): `who` is the train itself and its riders, `wrong` what is on the line, `surprise` comes for the pull, `end` as it steams away.
// ---------------------------------------------------------------------------
const TTQ = RSQ.train;
const TT_PARTS = { who: ["zoo", "snowmen", "bakers"], wrong: ["snow", "tree", "cows"], surprise: ["hen", "mole", "snail"], end: ["balloons", "colours", "flowers"] };
const TT_WHERE = ["mill", "halt", "castle"];
const ttr = { built: false, on: false, sites: [], site: null, probe: null, noBus: false, may: null, looks: {}, wheels: null, eye: null, sol: null, tryT: 0, blooms: null, bl: [] };
const ttA = new THREE.Vector3(), ttB = new THREE.Vector3(), ttC = new THREE.Vector3(), ttH = new THREE.Vector3(), ttV = new THREE.Vector3(), ttU = new THREE.Vector3(), ttQ1 = new THREE.Quaternion(), ttQ2 = new THREE.Quaternion(), ttM = new THREE.Matrix4(), ttE = new THREE.Euler(0, 0, 0, "YXZ");

function ttNow() { return rsq.m && rsq.m.def === TT_DEF ? rsq.m : null; }
// ---- what truckrescue.js asks for it ------------------------------------------------------------------------------------------------
function ttCovers(x, z, e) {   // the ground kept bare of trees and houses, while he is in the truck
  for (const q of TTQ.sites) { const h = q.h * DEG, dx = x - q.x, dz = z - q.z, a = -dx * Math.sin(h) - dz * Math.cos(h), b = dx * Math.cos(h) - dz * Math.sin(h), R = TTQ.bare; if (a > R[0] - e && a < R[1] + e && b > R[2] - e && b < R[3] + e) return true; }
  return false;
}
// the boxes he drives round, [a0, a1, b0, b1]: the train with what is on its line, both tunnels, what stands by it
function ttBoxes(s) { return [TTQ.box, ...TTQ.hills, TTQ.decor[s.where]]; }
function ttBoxD(x, z) {
  const s = ttr.probe || ttr.site; if (!s) return Infinity;
  const q = bzLoc(s, x, z), S = !ttr.probe && ttNow() && rsq.m.s; let d = Infinity;
  ttBoxes(s).forEach((c, i) => { const [a0, a1] = i || !S || S.leg < 1 ? c : [c[0] + S.a, S.a + 1]; d = Math.min(d, Math.hypot(Math.max(0, a0 - q.a, q.a - a1), Math.max(0, c[2] - q.b, q.b - c[3]))); });   // (the line cleared: the train alone, where it is)
  return d;
}
function ttCorners(m) { const s = ttr.probe || ttr.site; return s ? ttBoxes(s).flatMap(([a0, a1, b0, b1]) => [[a0 - m, b0 - m], [a1 + m, b0 - m], [a1 + m, b1 + m], [a0 - m, b1 + m]].map(q => bzAt(s, q[0], q[1]))) : []; }
// his way there: round the boxes by their corners, the shortest clear one; null if there is none. (`from`: from a corner of the arena, bzRoute, and the bus
// not asked: it may be gone from there when he comes, and he goes round one that is not, bzWay)
function ttRoute(s, from) {
  ttr.probe = s; ttr.noBus = !!from; from = from || state;
  try {
    const E = bzAt(s, TTQ.from[0], TTQ.from[1]), P = [{ x: from.x, z: from.z }, E, ...ttCorners(MON.hullR + BZ.pass * 2)]; if (bzSegOk(P[0], E)) return [P[0], E];
    const D = P.map((p, i) => i ? Infinity : 0), via = [], todo = new Set(P.keys());
    while (todo.size) {
      let u = -1; for (const i of todo) if (u < 0 || D[i] < D[u]) u = i; if (!isFinite(D[u])) return null; todo.delete(u); if (u === 1) break;
      for (const i of todo) { const L = D[u] + Math.hypot(P[i].x - P[u].x, P[i].z - P[u].z); if (L < D[i] && bzSegOk(P[u], P[i])) { D[i] = L; via[i] = u; } }
    }
    const out = []; for (let i = 1; i !== undefined; i = via[i]) out.unshift(P[i]); return out;
  } finally { ttr.probe = null; ttr.noBus = false; }
}
function ttIn(s, x, z, e) { const q = bzLoc(s, x, z), R = TTQ.bare; return q.a > R[0] - e && q.a < R[1] + e && q.b > R[2] - e && q.b < R[3] + e; }

// ---- the figures: heads and shoulders over the side of a wagon, facing -z ----------------------------------------------------------
const ttArm = (c, skin, x, y) => [-1, 1].flatMap(s => [rp("C", c, [x + s * 0.72, y + 0.45, 0], [0.16, 1.0, 0.16], [0, 0, -s * 0.5]), rp("S", skin, [x + s * 0.98, y + 0.98, 0], 0.22)]);
const TT_RIDER = {
  giraffe: () => { const g = TUNE.palette.warning, b = RPC.brown; return [rp("S", g, [0, 0.5, 0.1], [0.9, 1.0, 0.8]), rp("C", g, [0, 2.6, -0.1], [0.42, 4.2, 0.42]), rp("S", g, [0, 4.9, -0.35], [0.56, 0.56, 0.72]), rp("S", RPC.cream, [0, 4.72, -0.95], [0.42, 0.36, 0.42]), ...[-1, 1].flatMap(s => [rp("C", b, [s * 0.22, 5.6, -0.15], [0.07, 0.6, 0.07]), rp("S", b, [s * 0.22, 5.95, -0.15], 0.15), rp("S", g, [s * 0.68, 5.1, -0.1], [0.34, 0.14, 0.16])]), ...[[0.3, 1.4], [-0.3, 2.1], [0.32, 2.9], [-0.25, 3.7], [0.1, 1.0], [0.05, 3.3]].map(([x, y]) => rp("S", b, [x, y, -0.38], [0.2, 0.26, 0.14])), ...rpEyes(0.36, 5.08, -0.82, 0.11), rp("C", TUNE.palette.red, [0, 1.7, -0.1], [0.5, 0.3, 0.5])]; },
  lion: () => { const K = TUNE.palette, o = []; for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; o.push(rp("S", K.rust, [Math.cos(a) * 0.85, 1.75 + Math.sin(a) * 0.85, 0.1], 0.48)); } return o.concat([rp("S", K.gold, [0, 0.4, 0], [0.8, 0.8, 0.6]), rp("S", K.gold, [0, 1.75, -0.2], [0.82, 0.82, 0.7]), rp("S", RPC.cream, [0, 1.5, -0.8], [0.42, 0.32, 0.3]), rp("S", K.ink, [0, 1.68, -1.05], [0.16, 0.12, 0.1]), ...rpEyes(0.32, 1.98, -0.8, 0.11), ...ttArm(K.gold, K.gold, 0, 0.6)]); },
  elephant: () => { const c = 0x9aa8b8, o = [rp("S", c, [0, 0.6, 0.2], [1.4, 1.1, 1.0]), rp("S", c, [0, 2.0, 0], [1.1, 1.1, 1.0]), rp("S", c, [-1.35, 2.1, 0.2], [0.85, 1.05, 0.2]), rp("S", c, [1.35, 2.1, 0.2], [0.85, 1.05, 0.2]), rp("S", RPC.pink, [-1.35, 2.05, 0.08], [0.6, 0.78, 0.14]), rp("S", RPC.pink, [1.35, 2.05, 0.08], [0.6, 0.78, 0.14]), ...rpEyes(0.42, 2.35, -0.88, 0.13)]; [[1.75, -1.05, 0.36], [1.5, -1.5, 0.33], [1.5, -1.95, 0.3], [1.8, -2.25, 0.28], [2.2, -2.35, 0.26], [2.6, -2.3, 0.26]].forEach(([y, z, r]) => o.push(rp("S", c, [0, y, z], r))); return o; },
  penguin: () => { const K = TUNE.palette; return [rp("S", K.ink, [0, 0.9, 0], [0.72, 1.1, 0.62]), rp("S", K.white, [0, 0.8, -0.28], [0.52, 0.85, 0.42]), rp("S", K.ink, [0, 2.15, 0], 0.58), rp("S", K.white, [0, 2.08, -0.26], [0.4, 0.36, 0.38]), rp("K", K.fire, [0, 2.02, -0.8], [0.14, 0.45, 0.12], [-Math.PI / 2, 0, 0]), rp("S", K.ink, [-0.85, 1.35, 0], [0.42, 0.16, 0.26], [0, 0, -0.7]), rp("S", K.ink, [0.85, 1.35, 0], [0.42, 0.16, 0.26], [0, 0, 0.7]), ...rpEyes(0.22, 2.25, -0.58, 0.09)]; },
  snowman: (hat, scarf) => { const K = TUNE.palette; return [rp("S", K.white, [0, 0.4, 0], [1.0, 0.95, 0.95]), rp("S", K.white, [0, 1.75, 0], 0.72), rp("K", K.fire, [0, 1.72, -1.05], [0.15, 0.8, 0.15], [-Math.PI / 2, 0, 0]), rp("T", scarf, [0, 1.18, 0], [0.62, 0.62, 1.1], [Math.PI / 2, 0, 0]), rp("B", scarf, [0.35, 0.75, -0.82], [0.28, 0.8, 0.14]), rp("C", hat, [0, 2.35, 0], [0.78, 0.1, 0.78]), rp("C", hat, [0, 2.72, 0], [0.5, 0.75, 0.5]), rp("C", scarf, [0, 2.48, 0], [0.52, 0.16, 0.52]), ...rpEyes(0.25, 1.95, -0.62, 0.1), rp("S", K.ink, [0, 0.75, -0.9], 0.1), rp("S", K.ink, [0, 0.35, -0.95], 0.1), ...[-1, 1].flatMap(s => [rp("C", RPC.brown, [s * 1.15, 1.2, 0], [0.06, 1.1, 0.06], [0, 0, -s * 0.75]), rp("C", RPC.brown, [s * 1.6, 1.75, 0], [0.05, 0.4, 0.05], [0, 0, s * 0.3])])]; },
  baker: (skin) => { const K = TUNE.palette; return [rp("S", K.white, [0, 0.5, 0], [0.68, 0.85, 0.5]), rp("S", skin, [0, 1.75, 0], 0.6), rp("S", K.ink, [0, 1.62, -0.56], [0.3, 0.08, 0.08]), rp("C", K.white, [0, 2.45, 0], [0.55, 0.7, 0.55]), ...[0, 1, 2, 3, 4].map(i => rp("S", K.white, [Math.cos(i * 1.26) * 0.4, 2.95, Math.sin(i * 1.26) * 0.4], 0.42)), rp("S", K.red, [0, 1.12, -0.42], [0.3, 0.16, 0.14]), ...rpEyes(0.22, 1.86, -0.54, 0.09), ...ttArm(K.white, skin, 0, 0.75)]; },
};
// each train: the engine's two colours, its wagons' two, and who is in them, two or three to a wagon
const TT_LOOK = {
  zoo: () => { const K = TUNE.palette, R = TT_RIDER; return { eng: [K.red, K.warning], cars: [K.sea, K.green], in: [rpAt(R.giraffe(), 2.3, 0, 0, 1).concat(rpAt(R.lion(), -1.7, 0, 0, 1.1)), rpAt(R.elephant(), 1.4, 0, 0, 1.1).concat(rpAt(R.penguin(), -2.4, 0, 0, 1.15))] }; },
  snowmen: () => { const K = TUNE.palette, R = TT_RIDER; return { eng: [K.sea, K.white], cars: [K.fire, K.warning], in: [[2.4, 0, -2.4], [2.4, 0, -2.4]].map((L, j) => L.flatMap((x, i) => rpAt(R.snowman([K.ink, K.blue, K.red][(i + j) % 3], [K.red, K.green, RPC.purple][(i + j * 2) % 3]), x, 0, 0, i === 1 ? 1.25 : 1))) }; },
  bakers: () => { const K = TUNE.palette, R = TT_RIDER; return { eng: [K.green, K.warning], cars: [K.red, RPC.pink], in: [[[2.4, 0xe0a878], [0, 0x8d5a3a], [-2.4, 0xf0c39a]].flatMap(([x, c]) => rpAt(R.baker(c), x, 0, 0, 1.1)), rpAt(rpCake(1.45), 0, -0.4, 0, 1)] }; },
};
RP.trainsnow = () => { const K = TUNE.palette, w = K.white, c = 0xdce8f4; return [rp("S", w, [0, 0.6, 0], [5, 3.6, 4.6]), rp("S", w, [-2.6, 0.5, 1.4], [3, 2.4, 3]), rp("S", c, [2.7, 0.4, 1.2], [2.8, 2.2, 2.9]), rp("S", w, [1.2, 2.8, 0.4], [2.2, 1.7, 2]), rp("S", c, [-1.3, 2.9, -0.7], [1.8, 1.4, 1.8]), rp("S", w, [0.4, 0.4, -3], [2.8, 1.9, 2.4]), rp("K", RPC.leaf, [-2.8, 3.4, 1.2], [0.9, 1.9, 0.9], [0, 0, 0.4]), rp("K", RPC.leaf, [-3.1, 4.4, 1.2], [0.6, 1.4, 0.6], [0, 0, 0.4])]; };
RP.trainman = () => TT_RIDER.snowman(TUNE.palette.ink, TUNE.palette.red);
RP.trainhay = () => { const K = TUNE.palette, o = [rp("C", K.warning, [0, 3.1, 0], [1.9, 3.6, 1.9], [0, 0, Math.PI / 2]), rp("C", K.gold, [0, 3.1, 0], [1.15, 3.7, 1.15], [0, 0, Math.PI / 2]), rp("B", K.red, [0, 1.35, 0], [4, 0.4, 3.8])]; for (const x of [-2.1, 2.1]) o.push(rp("C", K.ink, [x, 0.9, 0], [0.9, 0.35, 0.9], [0, 0, Math.PI / 2]), rp("C", K.white, [x, 0.9, 0], [0.42, 0.42, 0.42], [0, 0, Math.PI / 2])); return o; };
RP.trainhen = () => { const K = TUNE.palette, w = K.white; return [rp("S", w, [0, 0.62, 0.1], [0.62, 0.58, 0.8]), rp("S", w, [0, 1.05, 0.85], [0.3, 0.5, 0.35], [0.5, 0, 0]), rp("S", w, [0, 1.35, -0.45], [0.34, 0.45, 0.34]), rp("K", K.warning, [0, 1.42, -0.9], [0.13, 0.36, 0.12], [-Math.PI / 2, 0, 0]), ...[0, 1, 2].map(i => rp("S", K.red, [0, 1.86 - i * 0.05, -0.6 + i * 0.22], [0.09, 0.2, 0.14])), rp("S", K.red, [0, 1.15, -0.78], [0.1, 0.17, 0.08]), rp("S", K.steel, [-0.6, 0.72, 0.15], [0.12, 0.34, 0.52]), rp("S", K.steel, [0.6, 0.72, 0.15], [0.12, 0.34, 0.52]), ...rpEyes(0.22, 1.5, -0.68, 0.07)]; };
RP.trainmole = () => { const K = TUNE.palette, b = 0x4a3a3a, o = [rp("S", RPC.brown, [0, -0.2, 0], [2.0, 1.1, 2.0]), rp("S", RPC.dark, [0.9, 0.2, -0.9], 0.55), rp("S", RPC.dark, [-1.0, 0.2, -0.6], 0.45), rp("S", b, [0, 1.6, 0], [0.8, 1.2, 0.75]), rp("S", b, [0, 2.6, -0.1], [0.66, 0.6, 0.66]), rp("S", RPC.pink, [0, 2.45, -0.82], [0.22, 0.2, 0.24]), rp("H", K.warning, [0, 2.8, -0.05], [0.72, 0.62, 0.74]), rp("C", K.warning, [0, 2.82, -0.1], [0.86, 0.08, 0.9]), rp("S", K.white, [0, 3.05, -0.72], 0.17)];
  for (const s of [-1, 1]) o.push(rp("T", K.ink, [s * 0.26, 2.62, -0.68], [0.2, 0.2, 0.4]), rp("S", K.white, [s * 0.26, 2.62, -0.66], [0.17, 0.17, 0.06]), rp("S", K.ink, [s * 0.26, 2.62, -0.72], 0.06), rp("C", b, [s * 0.95, 2.35, -0.1], [0.17, 1.0, 0.17], [0, 0, -s * 0.6]), rp("S", RPC.pink, [s * 1.28, 2.85, -0.1], [0.3, 0.3, 0.14])); return o; };
RP.trainsnail = () => { const K = TUNE.palette, c = 0xd9b06a; return [rp("S", c, [0, 0.35, 0.1], [0.6, 0.4, 2.3]), rp("S", c, [0, 1.0, -1.9], [0.5, 0.9, 0.5], [-0.3, 0, 0]), rp("S", c, [0, 1.75, -2.1], [0.55, 0.5, 0.55]), rp("S", K.fire, [0, 1.75, 0.4], [0.75, 1.5, 1.5]), rp("T", K.warning, [0, 1.75, 0.4], [1.1, 1.1, 3.9], [0, Math.PI / 2, 0]), rp("T", K.red, [0, 1.75, 0.4], [0.6, 0.6, 4.6], [0, Math.PI / 2, 0]), ...[-1, 1].flatMap(s => [rp("C", c, [s * 0.28, 2.45, -2.2], [0.07, 0.9, 0.07], [0, 0, -s * 0.2]), rp("S", K.white, [s * 0.36, 2.95, -2.25], 0.24), rp("S", K.ink, [s * 0.36, 2.97, -2.44], 0.12)]), rp("B", K.ink, [0, 1.6, -2.6], [0.4, 0.07, 0.08])]; };

// ---- the train ----------------------------------------------------------------------------------------------------------------------------
function ttEngine([c1, c2]) {   // its wheels' foot at 0, its nose at -z
  const K = TUNE.palette, L = TTQ.len[0], H = Math.PI / 2, o = [
    rp("B", K.ink, [0, 1.55, 0], [3.4, 0.7, L - 0.4]), rp("C", c1, [0, 3.65, -1.5], [1.6, 6.2, 1.6], [H, 0, 0]), ...[-3.9, -1.6, 0.6].map(z => rp("C", c2, [0, 3.65, z], [1.68, 0.3, 1.68], [H, 0, 0])),
    rp("C", K.ink, [0, 3.65, -4.75], [1.45, 0.4, 1.45], [H, 0, 0]), rp("T", K.gold, [0, 3.65, -4.95], [1.2, 1.2, 0.6]), rp("S", K.gold, [0, 3.65, -4.95], [0.35, 0.35, 0.15]),
    rp("C", K.ink, [0, 5.9, -3.6], [0.55, 1.9, 0.55]), rp("K", c2, [0, 6.8, -3.6], [1.05, 1.5, 1.05], [Math.PI, 0, 0]), rp("C", K.ink, [0, 7.5, -3.6], [0.8, 0.12, 0.8]), rp("S", K.gold, [0, 5.3, -0.9], [0.8, 0.85, 0.8]), rp("K", K.gold, [0, 5.75, -2.2], [0.4, 0.7, 0.4]),
    rp("B", c1, [0, 3.2, 3.2], [4.2, 2.9, 3.4]), rp("B", c2, [0, 4.72, 3.2], [4.4, 0.25, 3.6]), rp("B", c1, [0, 7.35, 3.2], [5, 0.4, 4.4]), rp("B", c2, [0, 7.62, 3.2], [4, 0.25, 3.4]), rp("B", K.night, [0, 6, 4.3], [3.6, 2.4, 0.5]), ...[[-1.95, 1.7], [1.95, 1.7], [-1.95, 4.7], [1.95, 4.7]].map(([x, z]) => rp("B", c1, [x, 6, z], [0.3, 2.6, 0.3])),
    rp("S", 0xe8b48c, [1.2, 5.75, 3.1], [0.62, 0.66, 0.62]), rp("S", K.sea, [1.2, 6.2, 3.1], [0.7, 0.4, 0.7]), rp("B", K.sea, [1.85, 6.1, 3.1], [0.5, 0.1, 0.8]), rp("S", K.ink, [1.78, 5.85, 2.88], 0.09), rp("S", K.ink, [1.78, 5.85, 3.32], 0.09), rp("S", K.red, [1.2, 5.05, 3.1], [0.5, 0.25, 0.5]), rp("C", K.sea, [2.35, 5.3, 2.3], [0.16, 1.2, 0.16], [0, 0, -0.5]), rp("S", 0xe8b48c, [2.7, 5.85, 2.3], 0.22),
    rp("C", K.white, [0, 5.75, -4.85], [0.5, 0.35, 0.5], [H, 0, 0]), rp("C", K.warning, [0, 5.75, -5.05], [0.4, 0.1, 0.4], [H, 0, 0]), rp("B", K.red, [0, 1.75, -L / 2 + 0.05], [4.2, 0.85, 0.4]), ...[-1.5, 1.5].map(x => rp("C", K.steel, [x, 1.8, -L / 2 - 0.35], [0.35, 0.5, 0.35], [H, 0, 0])), ...[-1, 1].map(s => rp("B", K.steel, [s * 2.12, 1.35, -0.6], [0.14, 0.32, 5.6])),
    rp("T", K.red, [0, 1.95, -L / 2 - 0.95], [0.78, 0.78, 1.1], [0, H, 0])];
  return o;
}
function ttWagon(c) {
  const K = TUNE.palette, L = TTQ.len[1], W = 4.4, o = [rp("B", K.ink, [0, 1.45, 0], [3.2, 0.5, L]), rp("B", c, [0, 2.0, 0], [W, 0.6, L]), rp("B", K.white, [0, 3.62, L / 2 - 0.12], [W + 0.1, 0.22, 0.4]), rp("B", K.white, [0, 3.62, -L / 2 + 0.12], [W + 0.1, 0.22, 0.4]), rp("C", K.ink, [0, 1.6, -L / 2 - 0.7], [0.18, 1.6, 0.18], [Math.PI / 2, 0, 0])];
  for (const s of [-1, 1]) o.push(rp("B", c, [s * (W / 2 - 0.15), 2.85, 0], [0.3, 1.5, L]), rp("B", c, [0, 2.85, s * (L / 2 - 0.15)], [W, 1.5, 0.3]), rp("B", K.white, [s * (W / 2 - 0.05), 3.62, 0], [0.4, 0.22, L]), ...[-2.6, 0, 2.6].map(z => rp("S", K.white, [s * (W / 2 + 0.02), 2.7, z], [0.08, 0.45, 0.45])));
  return o;
}
function ttLook(who) {   // that train's five meshes, made the first time it comes
  if (ttr.looks[who]) return ttr.looks[who];
  return vkQuiet(0, () => {
    const Q = TT_LOOK[who](), put = (p) => { const m = rsqMesh(p); m.visible = false; m.castShadow = true; m.rotation.order = "YXZ"; scene.add(m); return m; };
    return ttr.looks[who] = { eng: put(ttEngine(Q.eng)), cars: Q.cars.map(c => put(ttWagon(c))), in: Q.in.map(put) };
  });
}

// ---- the place ------------------------------------------------------------------------------------------------------------------------------
function ttTrack(s) {   // the bed, its sleepers and rails, laid over the ground
  const O = { pos: [], col: [] }, K = TUNE.palette, R = TTQ.track, sheet = (a0, a1, b0, b1, up, c, w) => { const n = Math.max(1, Math.ceil((a1 - a0) / 4)), q = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, g = w ? w * Math.sin(i * 1.9) : 0; q.push([[a, b0 - g], [a, (b0 + b1) / 2], [a, b1 + g]]); } bzDrape(s, O, q, up, c); };
  sheet(R[0], R[1], -3.6, 3.6, 0.14, 0x9c9284, 0.25);
  for (let a = R[0] + 1; a < R[1]; a += 2.3) sheet(a, a + 0.85, -2.7, 2.7, 0.24, RPC.brown);
  for (const b of [-1.55, 1.55]) sheet(R[0], R[1], b - 0.17, b + 0.17, 0.42, K.steel);
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(O.pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(O.col, 3)); g.computeVertexNormals(); return g;
}
const TT_DECOR = {   // in a place's own right, up and back; `y` the ground's height there
  mill: (P) => { const K = TUNE.palette, o = [], [x, y, z] = P(-13, -30); o.push(rp("C", K.white, [x, y + 6, z], [3.6, 13, 3.6]), rp("K", K.red, [x, y + 14.6, z], [4.4, 4.4, 4.4]), rp("B", RPC.brown, [x + 3.5, y + 1.8, z], [0.4, 3.6, 2.2]), rp("B", K.sea, [x + 3.5, y + 8, z], [0.4, 1.8, 1.5])); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.5; o.push(rp("B", RPC.brown, [x + 4.7, y + 12 + Math.cos(a) * 4.4, z + Math.sin(a) * 4.4], [0.3, 9, 0.4], [a, 0, 0]), rp("B", i % 2 ? K.warning : K.white, [x + 4.75, y + 12 + Math.cos(a) * 5 - Math.sin(a) * 0.9, z + Math.sin(a) * 5 + Math.cos(a) * 0.9], [0.14, 6.6, 1.6], [a, 0, 0])); } o.push(rp("S", K.gold, [x + 4.9, y + 12, z], 0.7));
    for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) { const [a, b, c] = P(-29 + i * 3.6, -12.5 - r * 2.6); o.push(rp("C", RPC.leaf, [a, b + 0.6, c], [0.1, 1.2, 0.1]), rp("S", [K.red, K.warning, RPC.pink][r], [a, b + 1.45, c], [0.5, 0.6, 0.5])); } return o; },
  halt: (P) => { const K = TUNE.palette, o = [], [x, y, z] = P(-15, -8.8), B = (c, a, b, d, s) => o.push(rp("B", c, [x + a, y + b, z + d], s)); B(K.concrete, 0, 0.4, 0, [6, 2, 24]); B(K.white, 2.8, 1.45, 0, [0.5, 0.12, 24]); B(K.red, -0.6, 7.4, 0, [6, 0.5, 15]); B(K.white, -0.6, 7.0, 0, [5.4, 0.4, 14.4]); for (const d of [-6.5, 0, 6.5]) B(K.white, -1.6, 4.2, d, [0.4, 5.6, 0.4]); B(K.sea, -1.6, 2.2, -3.2, [1.2, 0.3, 3.6]); B(K.sea, -2.2, 3.0, -3.2, [0.25, 1.4, 3.6]);
    for (const d of [-10.5, 10.5]) o.push(rp("C", K.fire, [x, y + 1.9, z + d], [0.8, 1.1, 0.8]), rp("S", RPC.leaf, [x, y + 2.8, z + d], 1.0), rp("S", K.red, [x + 0.5, y + 3.4, z + d], 0.35), rp("S", K.warning, [x - 0.4, y + 3.5, z + d + 0.3], 0.35)); o.push(rp("C", K.white, [x + 0.6, y + 5.9, z + 3.2], [0.95, 0.3, 0.95], [0, 0, Math.PI / 2]), rp("B", K.ink, [x + 0.8, y + 6.2, z + 3.2], [0.1, 0.7, 0.12]), rp("B", K.ink, [x + 0.8, y + 5.9, z + 3.45], [0.1, 0.12, 0.5])); return o; },
  castle: (P) => { const K = TUNE.palette, o = [], c = 0xc4bba8, d = 0xb0a692, T = (a, b, r, h, f) => { const [x, y, z] = P(a, b); o.push(rp("C", c, [x, y + h / 2 - 1, z], [r, h + 2, r]), rp("C", d, [x, y + h + 0.5, z], [r * 1.18, 1.1, r * 1.18])); for (let i = 0; i < 7; i++) { const t = i / 7 * Math.PI * 2; o.push(rp("B", c, [x + Math.cos(t) * r, y + h + 1.6, z + Math.sin(t) * r], [0.9, 1.2, 0.9], [0, -t, 0])); } o.push(rp("C", RPC.brown, [x, y + h + 3.2, z], [0.12, 4.4, 0.12]), rp("K", f, [x, y + h + 4.8, z + 1], [0.7, 2, 0.12], [Math.PI / 2, 0, 0]), rp("B", K.ink, [x + r, y + h * 0.62, z], [0.3, 1.8, 0.7])); };
    T(-26, -24, 2.6, 9, K.red); T(-4, -24, 2.6, 9, K.warning); T(-15, -31, 3.6, 15, K.sea); const [x, y, z] = P(-15, -24); o.push(rp("B", d, [x, y + 2.4, z], [1.8, 6.8, 20])); for (let i = 0; i < 7; i++) o.push(rp("B", c, [x, y + 6.4, z - 8.4 + i * 2.8], [1.8, 1.2, 1.4])); o.push(rp("B", RPC.brown, [x + 0.8, y + 1.8, z], [0.5, 3.8, 3.4]), rp("C", RPC.brown, [x + 0.8, y + 3.7, z], [1.7, 0.5, 1.7], [0, 0, Math.PI / 2])); return o; },
};
function ttThings(s) {   // both tunnels in their green hills, and what stands by the line
  const K = TUNE.palette, P = (a, b) => { const q = bzAt(s, a, b); return [b, terrainEff(q.x, q.z) - s.y, -a]; }, o = [];
  TTQ.hills.forEach((c, i) => { const mid = (c[0] + c[1]) / 2, f = i ? c[0] : c[1], w = i ? 1 : -1, [, y, z] = P(mid, 0), [, y1, z1] = P(f, 0), H = (c[1] - c[0]) / 2;
    o.push(rp("S", K.grassMid, [0, y - 1, z], [12.5, 14, H]), rp("S", 0x5a9c56, [6.5, y - 1, z - w * 2], [7, 9, H * 0.7]), rp("B", K.concrete, [0, y1 + 4.4, z1 - w * 1.4], [9.4, 11, 2.4]), rp("B", K.rust, [0, y1 + 9.9, z1 - w * 1.4], [10.2, 0.9, 3]), rp("B", K.night, [0, y1 + 3.1, z1 - w * 0.4], [6.2, 6.8, 0.6]), rp("C", K.night, [0, y1 + 6.4, z1 - w * 0.4], [3.1, 0.6, 3.1], [Math.PI / 2, 0, 0]));
    for (const [x, d, k] of [[-5, 1, 1.2], [3, 3, 1], [7, 0, 0.8]]) o.push(rp("K", RPC.leaf, [x, y + 13.6 - Math.abs(x) * 0.75, z - w * d], [2 * k, 6 * k, 2 * k])); });
  return o.concat(TT_DECOR[s.where](P));
}
function ttBuild() {
  if (ttr.built || !bzr.built) return;   // (its truck's winch is the bus rescue's)
  ttr.built = true;
  vkQuiet(0, () => {
    for (const q of TTQ.sites) { const h = q.h * DEG; ttr.sites.push({ x: q.x, z: q.z, h, where: q.where, y: terrainEff(q.x, q.z), f: new THREE.Vector3(-Math.sin(h), 0, -Math.cos(h)), r: new THREE.Vector3(Math.cos(h), 0, -Math.sin(h)) }); }
    const K = TUNE.palette, r = TTQ.wheel, C = rpGeo().C, B = rpGeo().B;
    ttr.wheels = new THREE.InstancedMesh(rsqMerge([{ g: C, c: K.ink, r: [0, 0, Math.PI / 2], s: [r, 0.5, r] }, { g: C, c: K.white, r: [0, 0, Math.PI / 2], s: [r * 0.8, 0.56, r * 0.8] }, { g: B, c: K.red, s: [0.62, r * 1.5, 0.24] }, { g: B, c: K.red, s: [0.62, 0.24, r * 1.5] }]), rsqMesh([{ g: B, c: K.white }]).material, 14);
    ttr.wheels.userData.noSolid = ttr.wheels.userData.noShatter = true; ttr.wheels.frustumCulled = false; ttr.wheels.visible = false; scene.add(ttr.wheels);
    // the flowers they throw at the end: one mesh, a daisy tinted as it is thrown
    ttr.blooms = new THREE.InstancedMesh(rsqMerge([0, 1, 2, 3, 4].map(i => rp("S", K.white, [Math.cos(i * 1.257) * 0.62, 0, Math.sin(i * 1.257) * 0.62], [0.46, 0.13, 0.46])).concat(rp("S", K.warning, [0, 0.1, 0], [0.36, 0.2, 0.36]))), rsqMatV.clone(), TTQ.bloom.n);   // (its own material: the wheels', compiled first, knows no tint)
    for (let i = 0; i < TTQ.bloom.n; i++) ttr.blooms.setColorAt(i, new THREE.Color([RPC.pink, K.white, K.warning, RPC.purple, K.cyan][i % 5]));
    ttr.blooms.userData.noSolid = ttr.blooms.userData.noShatter = true; ttr.blooms.frustumCulled = false; ttr.blooms.visible = false; scene.add(ttr.blooms);
    ttr.eye = rsqMesh([rp("T", K.red, [0, 0, 0], [0.95, 0.95, 1.3]), rp("C", K.white, [0, -1.1, 0], [0.16, 0.8, 0.16])]); ttr.eye.visible = false; scene.add(ttr.eye);
    // four solids, under the world until a train stands: the train, both hills, what is by the line. His truck is shoved off them, nothing more
    ttr.sol = [0, 1, 2, 3].map(() => { const b = solidBox3(0, -1e4, 0, [1, 0, 0], [0, 1, 0], [0, 0, 1], 1, 1, 1, "wall"); b.noClimb = true; b.mesh = ttr.eye.clone(); b.mesh.visible = true; return b; });   // (`mesh`: noShatter, so it is never crushed; its own, never in the scene: it stands as long as it is up)
  });
}
function ttPlace(s) {   // this place's two meshes, made the first time it comes
  if (s.track) return;
  vkQuiet(0, () => {
    s.track = new THREE.Mesh(ttTrack(s), new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); s.track.userData.noSolid = s.track.userData.noShatter = true; s.track.receiveShadow = true; s.track.visible = false; s.track.position.set(s.x, s.y, s.z); scene.add(s.track);
    s.things = rsqMesh(ttThings(s)); s.things.visible = false; s.things.position.set(s.x, s.y, s.z); s.things.rotation.y = s.h; scene.add(s.things);
  });
}
function ttSolid(i, s, c, up) {   // box c [a0, a1, b0, b1] of place s, `up` m high; none: sunk
  const b = ttr.sol[i], o = b.o3; if (!c) { o.c[1] = -1e4; solidBound3(b); return; }
  const q = bzAt(s, (c[0] + c[1]) / 2, (c[2] + c[3]) / 2); o.c[0] = q.x; o.c[1] = terrainEff(q.x, q.z) + up / 2; o.c[2] = q.z; o.u[0] = s.f.x; o.u[2] = s.f.z; o.w[0] = s.r.x; o.w[2] = s.r.z; o.e[0] = (c[1] - c[0]) / 2; o.e[1] = up / 2; o.e[2] = (c[3] - c[2]) / 2; solidBound3(b);
}
function ttWorld(on) { ttr.on = on && ttr.built; if (!ttr.on) ttHide(); }
function ttGone() {   // the one he has just helped, put away while he is still by it: a row of puffs down its line
  const s = ttr.site, G = TTQ.puffs; if (Math.hypot(s.x - state.x, s.z - state.z) > TTQ.gone) return;
  for (let i = 0; i < G[0]; i++) { const a = TTQ.track[0] + (TTQ.track[1] - TTQ.track[0]) * (i + 0.5) / G[0], q = bzAt(s, a, (i % 3 - 1) * G[1]), t = i * 2.4; bzPuff(q.x, terrainEff(q.x, q.z) + 1 + (i % 4) * G[2], q.z, Math.cos(t) * G[3], G[3], Math.sin(t) * G[3], G[4], G[5], TUNE.palette.white, 0); }
}
function ttHide() {
  if (!ttr.built) return;
  if (rsq.after && rsq.after.def === TT_DEF && ttr.site) ttGone();
  bzHide(); ttr.site = null; ttr.blooms.visible = false; ttr.bl.length = 0; ttr.sol.forEach((b, i) => ttSolid(i, null, null)); ttr.wheels.visible = ttr.eye.visible = false;
  for (const s of ttr.sites) if (s.track) s.track.visible = s.things.visible = false;
  for (const w in ttr.looks) { const L = ttr.looks[w]; for (const q of [L.eng, ...L.cars, ...L.in]) q.visible = false; }
}

// ---- where the truck is to be ------------------------------------------------------------------------------------------------------------------
const ttBez = (P, u, d) => { const v = 1 - u, c = d ? [-3 * v * v, 3 * v * v - 6 * v * u, 6 * v * u - 3 * u * u, 3 * u * u] : [v * v * v, 3 * v * v * u, 3 * v * u * u, u * u * u]; let a = 0, b = 0; P.forEach((p, i) => { a += p[0] * c[i]; b += p[1] * c[i]; }); return [a, b]; };
function ttStation(m) {
  const S = m.s, s = m.site, Q = TTQ, end = Q.aside; let a, b, h = s.h;
  if (S.leg === 0) { a = Q.beside[0]; b = Q.beside[1] - Q.clearB * S.p; h = s.h + Math.PI / 2; }
  else if (S.leg === 1 || S.leg === 3) {
    const u = smoothstep(0, 1, clamp(S.mv, 0, 1)), P = S.leg === 1 ? [[Q.beside[0], Q.beside[1] - Q.clearB], ...Q.round, [Q.at, 0]] : [[Q.at + S.a, 0], ...Q.off, end], w = S.leg === 1 ? -1 : 1, d = ttBez(P, clamp(u, 0.01, 0.99), true);
    [a, b] = ttBez(P, u); const x = (s.f.x * d[0] + s.r.x * d[1]) * w, z = (s.f.z * d[0] + s.r.z * d[1]) * w; h = Math.atan2(-x, -z);
  } else if (S.leg === 2) { a = Q.at + S.a; b = 0; } else [a, b] = end;
  const q = bzAt(s, a, b); return { x: q.x, y: terrainEff(q.x, q.z), z: q.z, h };
}

// ---- the hook, on what is in the way or on the train ----------------------------------------------------------------------------------------------
function ttWrong(S) { const e = S.p, k = TTQ.drag; return [TTQ.block + k[0] * e, -k[1] * e]; }   // where what lies on the line has got to (a, b)
function ttEye(m, out) {   // the red ring the hook is for now
  const S = m.s, s = m.site; if (S.leg < 1) { const w = ttWrong(S), e = TTQ.eye[m.parts.wrong], q = bzAt(s, w[0] + e[0], w[1] + e[1]); return out.set(q.x, terrainEff(q.x, q.z) + e[2], q.z); }
  const a = S.a + 0.95, q = bzAt(s, a, 0); return out.set(q.x, terrainEff(q.x, q.z) + 1.95 + TTQ.rail, q.z);
}
const ttHang = (out) => bzHitch(out, 0).setY(out.y - 1.1);
function ttHook(m, out) { const S = m.s; if (S.tied) return ttEye(m, out); ttHang(ttA); ttEye(m, ttC); return out.lerpVectors(ttA, ttC, S.hu).setY(ttA.y + (ttC.y - ttA.y) * S.hu + S.hw); }
const ttBar = (m) => { const q = bzAt(m.site, m.s.a - 5, 0); return ttV.set(q.x, terrainEff(q.x, q.z) + 4, q.z); };
const ttGoal = (m) => { const S = m.s, s = m.site, q = S.leg < 1 ? bzAt(s, TTQ.beside[0], TTQ.beside[1] - TTQ.clearB) : bzAt(s, TTQ.at + TTQ.pullA + 4, 0); return ttU.set(q.x, terrainEff(q.x, q.z) + 4.6, q.z); };

// ---- the eight steps -----------------------------------------------------------------------------------------------------------------------------------
const TT_ENG = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-14 -12 H-4 V-3 H12 V7 H-14 Z" fill="#e0483e" stroke="none"/><path d="M6 -3 V-10 M3 -11 H9" stroke="#ffd23e" stroke-width="3.6"/><path d="M-16 -13 H-2" stroke="#ffd23e"/><circle cx="-9" cy="9" r="4" fill="#1f2328" stroke="#f2f4f7" stroke-width="1.6"/><circle cx="0" cy="9" r="4" fill="#1f2328" stroke="#f2f4f7" stroke-width="1.6"/><circle cx="8.6" cy="9" r="4" fill="#1f2328" stroke="#f2f4f7" stroke-width="1.6"/></g>`;
const TT_RAIL = `<path d="M2 36 H38" stroke="#c9ced6"/><path d="M7 36 V39 M16 36 V39 M25 36 V39 M34 36 V39" stroke="#8a5a38"/>`;
const TT_STOP = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-9 -9 L9 9 M9 -9 L-9 9" stroke="#e0483e" stroke-width="5"/></g>`;
const TT_ICON = {
  go: BZ_I(TT_ENG(23, 22, 0.82) + TT_RAIL + `<circle cx="8" cy="9" r="6.5" stroke="#ffd23e"/>`),
  back: BZ_ICON.back,
  tie: BZ_I(BZ_HK(12, 20, 1) + `<path d="M23 10 H33 M29 5 L34 10 L29 15" stroke="#5ff1ff"/>` + TT_STOP(31, 28, 0.75)),
  clear: BZ_I(TT_RAIL + TT_STOP(14, 25, 0.9) + `<path d="M26 22 V6 M20 12 L26 5 L32 12" stroke="#ffd23e" stroke-width="4"/>`),
  hook: BZ_I(BZ_HK(9, 19, 0.85) + `<path d="M17 9 H25 M21 5 L26 9 L21 13" stroke="#5ff1ff"/>` + TT_ENG(29, 27, 0.62)),
  pull: BZ_I(TT_ENG(15, 21, 0.75) + TT_RAIL + `<path d="M27 14 H37 M32 8 L38 14 L32 20" stroke="#ffd23e" stroke-width="4"/>`),
  free: BZ_ICON.free,
  whistle: BZ_I(TT_ENG(17, 25, 0.9) + `<path d="M24 9 C22 5 27 3 28 6 C31 3 35 6 33 9" stroke="#f2f4f7"/><path d="M33 16 L38 13 M34 21 H40" stroke="#5ff1ff"/>`),
};
// the hook dragged to the red ring, whichever it is
const ttHookRow = (key) => rsqStationRow({ key, icon: TT_ICON[key], gesture: "drag", pay: TTQ.pay[key],
  targets: (m) => [rsqPx(ttHook(m, ttH), BZ.touch)],
  cue: (m, ts) => ({ kind: "to", handle: ts[0], socket: rsqPx(ttEye(m, ttB), 0), ring: true }),
  ghost(m) { const a = this.targets(m)[0], b = rsqPx(ttEye(m, ttB), 0); return { kind: "drag", x: a.x, y: a.y, tx: b.x, ty: b.y }; },
  frame(m, g) {
    const S = m.s, px = () => bzGap(ttHook(m, ttH), ttEye(m, ttB));
    if (g.up && px() < BZ.dropHook) { S.tied = true; return true; }
    if (!g.touch || g.down || !(g.dx || g.dy)) return false;
    const was = px(), L = ttU.subVectors(ttEye(m, ttB), ttHang(ttA)).length(), d = bzCarry(g, ttHook(m, ttH), ttU.multiplyScalar(1 / L), bzUp); S.hu = clamp(S.hu + d.u / L, -0.1, 1.25); S.hw = clamp(S.hw + d.v, -1.5, 5);
    const now = px(); if (now < BZ.snap) S.tied = true; return now < was;
  },
  assist(m, dt) { const S = m.s, k = dt / BZ.assist; S.hu += clamp(1 - S.hu, -k, k); S.hw -= clamp(S.hw, -k * 8, k * 8); if (Math.abs(1 - S.hu) < 0.02 && Math.abs(S.hw) < 0.1) S.tied = true; },
  done: (m) => m.s.tied, onDone(m) { m.s.hu = 1; m.s.hw = 0; synthBlip("square", 1500, 900, 0.06, 0.14, 0); synthBlip("square", 1900, 700, 0.06, 0.16, 0.14); thunk(); } });
// one held pull of the truck: along the way to `ttGoal`, or the truck's own push up
const ttPullRow = (key, step, more) => rsqStationRow(Object.assign({ key, icon: TT_ICON[key], gesture: "drag", pay: TTQ.pay[key], targets: () => [rsqPx(bzTruckMid(), BZ.touchBig)],
  frame(m, g, dt) { const on = mkAlongStick(g, bzAxis(bzTruckMid(), ttGoal(m))) > 0 || (g.touch && g.pitch > BZ.burst); if (on) step(m, dt); return on; }, assist(m, dt) { step(m, dt * BZ.help); } }, bzPull(bzTruckMid, ttGoal, 2.3), more));
const ttTap = (key, at, r, set, more) => Object.assign({}, bzTapRow("lock", at, r, set, more), { key, icon: TT_ICON[key], pay: TTQ.pay[key] });
const TT_ROWS = [
  rsqWayRow({ key: "go", icon: TT_ICON.go, pay: BZ.pay.go, pts: (m) => bzHoops((m.site.way && Math.hypot(m.site.way[0].x - state.x, m.site.way[0].z - state.z) < 2 && m.site.way) || ttRoute(m.site) || [{ x: state.x, z: state.z }, bzAt(m.site, TTQ.from[0], TTQ.from[1])]) }),
  rsqStationRow({ key: "back", icon: TT_ICON.back, gesture: "tap", pay: BZ.pay.back, targets: () => RSQ_NONE, cue: () => null, ghost: () => null, frame: () => true, assist() {}, done: (m) => m.on && rsq.camU >= 1 }),
  ttHookRow("tie"),
  ttPullRow("clear", (m, dt) => { const S = m.s; S.pullT = 0.12; S.p = Math.min(1, S.p + dt / TTQ.clearT); ttScrape(m, dt); }, { done: (m) => m.s.p >= 1, onDone(m) { ttLetGo(m, 1, -TTQ.wait); ttCleared(m); } }),
  ttHookRow("hook"),
  ttPullRow("pull", (m, dt) => { const S = m.s; S.pullT = 0.12; S.q = Math.min(1, S.q + dt / TTQ.pullT); ttSqueak(m, dt); }, { done: (m) => m.s.q >= 1, onDone(m) { m.s.pop = 0; m.s.a0 = m.s.a; fanfare(); ttToot(1); } }),
  ttTap("free", (m) => ttEye(m, ttB), BZ.touchBig, "off", { onDone(m) { ttLetGo(m, 3, -0.25); synthBlip("square", 700, 1900, 0.08, 0.16, 0); } }),
  ttTap("whistle", ttBar, BZ.touchBus, "wake", { onDone(m) { m.payShot = true; ttToot(2); }, payFrame(m) { const t = m.k.payT, S = m.s; for (const b of TTQ.show) if (S.beat < b[0] && t >= b[0]) { S.beat = b[0]; for (const w of b[1]) ttShow(m, w); } } }),
];
function ttLetGo(m, leg, t) { const S = m.s; S.tied = false; S.hu = S.hw = 0; S.reel = 1; S.leg = leg; S.mv = t; }   // the hook off, reeled in, and the truck away to its next spot in -t s
function ttToot(n) { for (let i = 0; i < n; i++) for (const f of [622, 740, 932]) { synthBlip("triangle", f * 0.97, f, i === n - 1 ? 0.6 : 0.25, 0.12, i * 0.38); synthBlip("square", f * 0.97, f, i === n - 1 ? 0.6 : 0.25, 0.025, i * 0.38); } }
function ttScrape(m, dt) {   // it slides: clods of it, or of the ground
  const S = m.s; S.spT -= dt; if (S.spT > 0) return; S.spT = 0.1; const w = ttWrong(S), q = bzAt(m.site, w[0] + (bzRnd() - 0.5) * 6, w[1] + 3), snow = m.parts.wrong === "snow";
  if (snow) ttFling(q.x, 1, q.z, 3, 7, TT_SNOW); else bzSplat(q.x, q.z, 2, 6);
  S.sqT = (S.sqT || 0) - 0.1; if (S.sqT <= 0) { S.sqT = 0.5; noiseBurst(0.3, snow ? 1200 : 300, 0.18, 0); }
}
const TT_SNOW = [0xf2f4f7, 0xdce8f4];
function ttFling(x, up, z, n, v, cols) { const y = terrainEff(x, z) + up; for (let i = 0; i < n; i++) { const a = bzRnd() * 6.283, q = v * (0.3 + bzRnd() * 0.7); bzPuff(x + Math.cos(a), y, z + Math.sin(a), Math.cos(a) * q * 0.6, q * (0.7 + bzRnd() * 0.5), Math.sin(a) * q * 0.6, 0.5 + bzRnd() * 0.7, 1.6, cols[i % cols.length], 1); } }
function ttCleared(m) {
  const w = ttWrong(m.s), q = bzAt(m.site, w[0], w[1]); chime();
  if (m.parts.wrong === "snow") { ttFling(q.x, 2, q.z, 40, 15, TT_SNOW); noiseBurst(0.5, 900, 0.35, 0); m.s.burst = 0.001; } else if (m.parts.wrong === "cows") for (const [i, f] of [150, 175, 130].entries()) synthBlip("sawtooth", f, f * 0.8, 0.6, 0.09, 0.2 + i * 0.45); else bzSquelch(true);
}
function ttSqueak(m, dt) { const S = m.s; S.sqT = (S.sqT || 0) - dt; if (S.sqT > 0) return; S.sqT = 0.55; synthBlip("sawtooth", 880 + S.q * 300, 1250 + S.q * 300, 0.32, 0.035, 0); noiseBurst(0.3, 220, 0.2, 0); for (const b of [-1.6, 1.6]) { const q = bzAt(m.site, S.a - 4 + bzRnd() * 3, b * 1.4); bzPuff(q.x, terrainEff(q.x, q.z) + 0.8, q.z, (bzRnd() - 0.5) * 6, 5 + bzRnd() * 4, (bzRnd() - 0.5) * 6, 0.3, 0.7, TUNE.palette.warning, 1); } }
function ttShow(m, w) {
  if (w === "go") m.s.go = 0.001; else if (w === "toot") ttToot(2); else if (w === "cheer") cheer(); else if (w === "fanfare") fanfare(); else if (w === "confetti") confettiBurst(); else if (w === "end") { m.s.end = 0.001; if (m.parts.end === "colours") [523, 587, 659, 698, 784, 880].forEach((f, i) => synthBlip("triangle", f, f, 0.35, 0.13, i * 0.2)); else whoosh(); } else if (w === "away") m.shotN = 9;
}

// ---- drawn every frame ----------------------------------------------------------------------------------------------------------------------------------------
function ttFrame(m, dt) {
  const k = m.k, S = m.s, s = m.site, live = m === rsq.m, i = live ? k.i : k.rows.length, G = bzr.kit, t = state.gameT, Q = TTQ;
  bzFinger(m);
  S.pullT = Math.max(0, S.pullT - dt); const pulling = S.pullT > 0;
  if ((S.leg === 1 || S.leg === 3) && !state.exploding) {   // the truck on its way from spot to spot
    const T = S.leg === 1 ? Q.moveT : Q.asideT; S.mv += S.mv < 0 ? dt : dt / T; if (S.leg === 1 && S.mv > 0) { m.shotN = 1; if (S.mv < 1 && live && m.on && (bzr.beepT -= dt) <= 0) { bzr.beepT = 0.42; synthBlip("square", 1180, 1180, 0.16, 0.07, 0); } }
    if (S.leg === 3 && S.mv > 0) m.shotN = 2; if (S.mv >= 1) { S.leg++; S.mv = 0; S.hu = 0; S.hw = 0; }
  }
  // the train: creeping as he pulls, free and rolling, and at the whistle away
  if (S.pop >= 0 && S.pop < 1) { S.pop = Math.min(1, S.pop + dt / Q.popT); S.a = S.a0 + (Q.pullA - S.a0) * (1 - Math.pow(1 - S.pop, 2)); } else if (S.pop < 0) { const w = Q.creep * (S.q + 0.07 * Math.sin(S.q * 12.5)); S.a += (w - S.a) * (1 - Math.exp(-9 * dt)); }
  if (S.go > 0) { S.go += dt; S.v = Math.min(Q.v, S.v + Q.accel * dt); S.a += S.v * dt; }
  S.shake += ((pulling && S.leg === 2 ? 1 : 0) - S.shake) * (1 - Math.exp(-6 * dt));
  if (m.gl && S.beep && (bzr.beepT -= dt) <= 0) { bzr.beepT = 0.42; synthBlip("square", 1180, 1180, 0.16, 0.07, 0); }
  bzr.rev = !live ? 0 : pulling ? 0.75 : S.pop >= 0 && S.pop < 0.6 ? 0.9 : m.gl || ((S.leg & 1) && m.on) ? 0.2 : 0;
  ttTrain(m, s, S, dt, t);
  // the winch, its line, its hook
  const shown = live && !m.call && !state.exploding; G.winch.visible = G.rope.visible = G.hook.visible = shown;
  if (S.reel > 0) S.reel = Math.max(0, S.reel - dt / BZ.reelT);
  if (shown) {
    if (S.tied) { ttEye(m, ttH); S.last = S.last || new THREE.Vector3(); S.last.copy(ttH); } else { ttHook(m, ttH); if (S.reel > 0 && S.last) ttH.lerp(S.last, smoothstep(0, 1, S.reel)); }
    bzRopeTo(ttH, dt);
  }
  G.lock.visible = shown && S.tied && i >= 5; if (G.lock.visible) { ttEye(m, G.lock.position); G.lock.position.y += 0.85; G.lock.rotation.y = s.h + Math.PI / 2; }
  G.box.visible = live && !m.call && i < 2 && !m.on; if (G.box.visible) { const p = 1 + 0.05 * Math.sin(t * 5), q = bzAt(s, Q.beside[0], Q.beside[1]); G.box.position.set(q.x, terrainEff(q.x, q.z) + 0.5, q.z); G.box.rotation.y = s.h + Math.PI / 2; G.box.scale.set(p, 1, p); }
  ttScene(m, s, S, i, dt, t, live);
}
function ttTrain(m, s, S, dt, t) {
  const L = ttr.looks[m.parts.who], Q = TTQ, D = Q.len, h2 = [D[0] / 2, D[1] / 2, D[1] / 2], mid = [-D[0] / 2, -D[0] - Q.gap - D[1] / 2, -D[0] - Q.gap * 2 - D[1] * 1.5]; let n = 0;
  S.roll += (S.a - S.aw) / Q.wheel; S.aw = S.a;
  const axles = [[-3.2, -0.6, 2.8], [-2.4, 2.4], [-2.4, 2.4]], out = Q.hills[1][0] + 3;
  mid.forEach((c, j) => {
    const a = S.a + c, show = a + h2[j] * -1 < out, q0 = bzAt(s, a + h2[j] * 0.7, 0), q1 = bzAt(s, a - h2[j] * 0.7, 0), y0 = terrainEff(q0.x, q0.z), y1 = terrainEff(q1.x, q1.z), g = j ? L.cars[j - 1] : L.eng, r = j ? L.in[j - 1] : null;
    g.visible = show; if (r) r.visible = show; if (!show) return;
    const jog = S.go > 0 ? 0.05 * Math.sin(t * 17 + j) : 0.03 * S.shake * Math.sin(t * 43 + j); g.position.set((q0.x + q1.x) / 2, (y0 + y1) / 2 + Q.rail + jog, (q0.z + q1.z) / 2); g.rotation.set(Math.atan2(y0 - y1, h2[j] * 1.4), s.h, 0.012 * S.shake * Math.sin(t * 31)); g.updateMatrixWorld();
    if (r) { r.position.copy(g.position); r.position.y += 2.1 + 0.16 * Math.abs(Math.sin(t * 5 + j)); r.rotation.set(0, s.h - Math.PI / 2 + 0.3, 0.075 * Math.sin(t * 5 + j * 1.3)); }
    for (const z of axles[j]) for (const x of [-1.75, 1.75]) ttr.wheels.setMatrixAt(n++, ttM.compose(ttV.set(x, Q.wheel, z), ttQ1.setFromEuler(ttE.set(-S.roll, 0, 0)), bzOne).premultiply(g.matrixWorld));
  });
  ttr.wheels.count = n; ttr.wheels.visible = n > 0; ttr.wheels.instanceMatrix.needsUpdate = true;
  const tail = mid[2] - h2[2]; ttSolid(0, s, S.a + tail < out - 2 ? [S.a + tail, Math.min(S.a + 0.6, out), -2.4, 2.4] : null, 7);
  // its breath: waiting, a little; rolling, a chuff for every turn
  if (S.a - 3.6 - D[0] / 2 + 5 < out && !state.exploding) {
    const q = bzAt(s, S.a - 1.4, 0), y = terrainEff(q.x, q.z) + Q.rail + 7.7, go = S.go > 0; S.puffT -= dt * (go ? 0.35 + S.v * 0.16 : 0.5);
    if (S.puffT <= 0) { S.puffT = Q.puff[0]; S.pn = (S.pn || 0) + 1; const K = TUNE.palette, C = [K.red, K.fire, K.warning, K.green, K.sea, RPC.purple], col = m.parts.end === "colours" && S.end > 0; wakePuff(q.x, y, q.z, col ? C[S.pn % 6] : K.white, col ? Q.puff[1] * 1.45 : Q.puff[1] * (go ? 1 : 0.6), Q.puff[2], Q.puff[3] * (col ? 1.5 : 1)); if (go) noiseBurst(0.12, 380, 0.16, 0); }
  }
}
function ttFlowers(cars, S, s, dt) {   // up out of the wagons, down on both sides of the line, and there they lie
  const Q = TTQ.bloom, F = ttr.bl; if (state.exploding) return;
  if (S.end < Q.t && (S.fl = (S.fl || 0) - dt) <= 0) { S.fl = Q.every; for (const g of cars) if (g.visible) { const c = bzRnd() < 0.5 ? -1 : 1, v = Q.v[0] + bzRnd() * Q.v[1]; if (F.length < Q.n) F.push({ x: g.position.x + s.f.x * (bzRnd() - 0.5) * 7, y: g.position.y + 4.5, z: g.position.z + s.f.z * (bzRnd() - 0.5) * 7, vx: s.r.x * c * v, vz: s.r.z * c * v, vy: Q.up[0] + bzRnd() * Q.up[1], r: bzRnd() * 6, k: Q.k[0] + bzRnd() * Q.k[1], on: false }); } }
  F.forEach((p, i) => {
    if (!p.on) { p.vy -= Q.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.r += dt * 4; const y = terrainEff(p.x, p.z) + 0.25; if (p.y < y) { p.y = y; p.on = true; } }
    ttr.blooms.setMatrixAt(i, ttM.compose(ttV.set(p.x, p.y, p.z), ttQ1.setFromEuler(ttE.set(p.on ? 0 : 0.9 * Math.sin(p.r), p.r, 0)), ttU.setScalar(p.k)));
  });
  ttr.blooms.count = F.length; ttr.blooms.visible = F.length > 0; ttr.blooms.instanceMatrix.needsUpdate = true;
}
function ttScene(m, s, S, i, dt, t, live) {
  const p = m.parts, Q = TTQ, at = (a, b) => { const q = bzAt(s, a, b); q.y = terrainEff(q.x, q.z); return q; }, w = ttWrong(S), e = at(w[0], w[1]);
  s.track.visible = s.things.visible = true;
  // what lies on the line
  if (p.wrong === "tree") { rpPut("log", e.x, e.y + 0.4 * (1 - S.p), e.z, s.h + Q.tree[0] + 0.35 * S.p, Q.tree[1]); }
  else if (p.wrong === "snow") {
    if (S.burst > 0) S.burst += dt; const u = S.burst > 0 ? clamp(S.burst / 0.35, 0, 1) : 0, g = rpGet("trainsnow"); g.visible = false; if (u < 1) rpPut("trainsnow", e.x, e.y, e.z, s.h, (1 - 0.25 * S.p) * (1 - u)).rotation.z = 0.05 * Math.sin(t * 20) * (S.pullT > 0 ? 1 : 0);
    if (u > 0) { const q = bzAside("man", e.x, e.z, dt), g2 = rpPut("trainman", q.x, terrainEff(q.x, q.z) + Math.abs(Math.sin(t * 5)) * 0.7, q.z, s.h - Math.PI / 2 + 0.2, 1.5 * smoothstep(0, 1, u)); g2.rotation.z = 0.1 * Math.sin(t * 5); }
  } else {
    rpPut("trainhay", e.x, e.y, e.z, s.h + Math.PI / 2 * 0, 1);
    // the cows: on the line, munching; the hay goes, and off they trot after it
    Q.cows.forEach((c, j) => { const u = clamp(S.p * 1.25 - j * 0.12, 0, 1), a = c[0] + (w[0] + c[2] - c[0]) * u, b = c[1] + (w[1] + c[3] - c[1]) * u, q0 = bzAt(s, a, b), q = bzAside("cow" + j, q0.x, q0.z, dt), trot = u > 0 && u < 1 && S.pullT > 0; rpPut("cow:" + j, q.x, terrainEff(q.x, q.z) + (trot ? Math.abs(Math.sin(t * 9 + j)) * 0.5 : 0), q.z, u > 0 ? s.h + Math.PI / 2 + 0.3 * (j - 1) : s.h + c[4], Q.cowK).rotation.x = trot ? 0 : -0.05 - 0.05 * Math.sin(t * 3 + j); });
  }
  ttr.eye.visible = live && S.leg < 1 && !state.exploding; if (ttr.eye.visible) { ttEye(m, ttr.eye.position); ttr.eye.rotation.y = s.h + Math.PI / 2; ttr.eye.scale.setScalar(1); }
  // the surprise, from the hook on
  if (i >= 4) {
    S.sup += dt; const u = clamp(S.sup / 0.9, 0, 1), n = p.surprise;
    if (S.sup > 0.5 && !S.sang) { S.sang = true; for (const v of n === "hen" ? [0, 0.18, 0.36] : [0]) n === "snail" ? synthBlip("sine", 300, 520, 0.4, 0.1, v) : n === "hen" ? synthBlip("sawtooth", 620, 760, 0.1, 0.07, v) : synthBlip("triangle", 260, 640, 0.25, 0.14, v); }
    if (n === "hen") { const g = rpGet("trainhen"); g.visible = false; if (ttr.looks[p.who].eng.visible) { ttV.set(0, 7.55 + Math.sin(u * Math.PI) * 5 + (S.go > 0 ? Math.abs(Math.sin(t * 7)) * 1.3 : 0.1 * Math.abs(Math.sin(t * 6))), -3.6).applyMatrix4(ttr.looks[p.who].eng.matrixWorld); rpPut("trainhen", ttV.x, ttV.y, ttV.z, s.h - Math.PI / 2 + 0.5 + 0.3 * Math.sin(t * 2), 1.6 * smoothstep(0, 0.4, u)); } }
    if (n === "mole") { const q = at(Q.mole[0], Q.mole[1]); rpPut("trainmole", q.x, q.y - (1 - u) * 3.4 + 0.18 * Math.sin(t * 6), q.z, s.h - Math.PI / 2 + 0.15, Q.mole[2]).rotation.z = 0.08 * Math.sin(t * 6); }
    if (n === "snail") { S.sn = (S.sn || 0) + dt * (S.go > 0 ? Math.min(Q.snail[3], (S.go) * 9) : 0.8); const a = Q.snail[0] + S.sn, g = rpGet("trainsnail"); g.visible = false; if (a < Q.snail[4]) { const q0 = bzAt(s, a, Q.snail[1]), q = bzAside("snail", q0.x, q0.z, dt); rpPut("trainsnail", q.x, terrainEff(q.x, q.z) + (S.go > 0 ? 0.25 * Math.abs(Math.sin(t * 12)) : 0), q.z, s.h, Q.snail[2] * smoothstep(0, 1, u)); } }
  }
  // steaming away
  if (S.end > 0) {
    S.end += dt; const L = ttr.looks[p.who];
    if (p.end === "balloons") L.cars.concat(L.eng).forEach((g, j) => { const up = Math.max(0, S.end - j * 0.5), b = rpGet("balls:" + j); if (!S.bz) S.bz = []; if (up <= 0) { b.visible = false; return; } if (!S.bz[j]) S.bz[j] = { x: g.position.x, y: g.position.y + 3, z: g.position.z }; const o = S.bz[j]; o.x += s.f.x * dt * 5; o.z += s.f.z * dt * 5; const y = o.y + up * up * 0.9; if (y - o.y > 70) { b.visible = false; return; } rpPut("balls:" + j, o.x + Math.sin(t * 1.3 + j) * up * 0.2, y, o.z, t * 0.3 + j, 1.7); });
    if (p.end === "flowers") ttFlowers(L.cars, S, s, dt);
  }
}
function ttShot(m) {
  const s = m.site, C = TTQ.cam, port = innerHeight > innerWidth, n = m.shotN, c = n === 9 ? C.away : m.payShot || n === 2 ? C.leave : n === 1 ? C.train : C.clear, pts = c.pts.map(q => bzP3(s, q[0], q[1], q[2])), t = port ? c.turnP : c.turn;
  return { fwd: new THREE.Vector3().addScaledVector(s.r, -Math.cos(t)).addScaledVector(s.f, -Math.sin(t)).multiplyScalar(Math.cos(c.down)).setY(-Math.sin(c.down)).normalize(), pts, deep: true };
}

const TT_DEF = rsqRegister(Object.assign({}, BZ_DEF, {   // (how the truck is sent, held, steered and driven off: the bus rescue's)
  key: "train", rows: TT_ROWS, tune: Object.assign({}, BZ.kit, TTQ.kit), build: ttBuild, world: ttWorld, hide: ttHide, frame: ttFrame, station: ttStation, shot: ttShot, parts: TT_PARTS, where: TT_WHERE, keep: undefined, here: undefined, by: undefined, find: undefined,
  free: (force) => ttr.built && (force || !bzr.bus || bzr.bus.st !== "mud" || Math.hypot(bzr.bus.x - state.x, bzr.bus.z - state.z) > BZ.stay) && BZ_DEF.free(true),   // (the stuck bus before him is what a call there is about)
  // the radio button's (v292's rule): from further off and round the arena too; asked again when he has gone a little way
  forget() { ttr.may = null; },
  may() { const M = ttr.may, D = (s) => Math.hypot(s.x - state.x, s.z - state.z); if (!M || Math.hypot(M.x - state.x, M.z - state.z) > TTQ.mayR[M.ok ? 0 : 1])
    ttr.may = { x: state.x, z: state.z, ok: ttr.sites.filter(s => D(s) < BZ.callFar && !ttIn(s, state.x, state.z, TTQ.clearOf)).sort((a, b) => D(a) - D(b)).some(s => !!bzRoute(s, ttRoute)) };
  return ttr.may.ok; },
  site(force, where) {
    if (!force && state.gameT < ttr.tryT) return null;
    const can = {}, far = force ? BZ.callFar : TTQ.call;
    for (const s of ttr.sites) {
      if (where && where !== "near" && s.where !== where) continue;
      const d = Math.hypot(s.x - state.x, s.z - state.z), off = Math.abs(wrapPi(Math.atan2(-(s.x - state.x), -(s.z - state.z)) - state.heading)) / DEG;
      if (d > far || ttIn(s, state.x, state.z, TTQ.clearOf) || (can[s.where] && can[s.where].d <= d) || (!force && off > BZ.ahead && rsq.wait > -BZ.aheadT)) continue;
      if (force && !where) { if (!(s.way = bzRoute(s, ttRoute))) continue; } else if (!where || where === "near") { const R = ttRoute(s); if (!R || !bzClear(R)) continue; }
      can[s.where] = { s, d };
    }
    let best = null;
    if (where === "near") { for (const q in can) if (!best || can[q].d < can[best].d) best = q; } else best = deckPeek("train.where", TT_WHERE, q => !!can[q]);
    if (!best) { ttr.tryT = state.gameT + BZ.tryT; return null; }
    return can[best].s;
  },
  begin(m) {
    const B = bzr.bus, D = (s) => Math.hypot(s.x - state.x, s.z - state.z); if (B.st !== "mud") { if (D(B) < BZ.stay) bzGone(); bzMudBus([...bzr.sites].sort((a, b) => D(b) - D(a))[0]); }   // (the bus he has just helped: in the mud again, far from here)
    const s = ttr.site = m.site; bzr.offs = {}; bzr.auto = null; ttLook(m.parts.who); ttPlace(s);
    TTQ.hills.forEach((c, i) => ttSolid(1 + i, s, c, 13)); ttSolid(3, s, TTQ.decor[s.where], 9);
    m.shotN = 0; m.s = { leg: 0, mv: 0, p: 0, q: 0, a: 0, a0: 0, aw: 0, pop: -1, go: 0, v: 0, hu: 0, hw: 0, tied: false, reel: 0, off: false, wake: false, pullT: 0, spT: 0, puffT: 0, roll: 0, shake: 0, sup: 0, end: 0, burst: 0, beat: -1, beep: false };
  },
  flareAt: (m) => { const q = bzAt(m.site, -5, 0); return { x: q.x, y: terrainEff(q.x, q.z) + 8, z: q.z }; },
  far: (m) => Math.hypot(m.site.x - state.x, m.site.z - state.z) > TTQ.gone,
}));
