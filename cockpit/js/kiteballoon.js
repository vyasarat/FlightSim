"use strict";
// ---------------------------------------------------------------------------
// WORKING RULES -- CAPTAIN KITE AND THE RUNAWAY BALLOON (v293; the parent, 2026-12-24: "a runaway balloon"). A DEF of the rescue kit made with
// kitemission.js (read its rules first: the rows, the places, every way out). This file owns the balloons -- a giant snail, a giant octopus, a
// bunch of a child's balloons; all of them ours --, the sleepy duck, the pump and the three endings.
//
// IT ALWAYS GETS EASIER. It drifts down the middle of an avenue (kbOn: there and back, never off), slower and lower as time goes on
// (`tire`), and his line reaches further the longer it takes; so pointing always catches it. Never popped, never lost.
// THE STEPS: find it; the yellow line catches its string; the surprise (it goes pffft and zooms about, and he catches it again / a duck is asleep on
// top / it lifts him up over the roofs); tow it home; tie it up; blow it up; the ending.
// THE PARTS (KB_PARTS): `which` balloon, `whose` it is, `where` = how it drifts (TUNE.rescue.balloon.ways: avenues, the nearest to `start` m off is
// used), `sur`, `end`. voice.js says each part's own line. TOWED it is small, at his right shoulder and a little ahead: under the picture strip, never between him and the camera.
// HANGING ON IT (the duck, the lift) he is held by km.hang, a leg of hero.js that stands still: kbHangAt moves it, kbHangOff lets him go; kmHide does too.
// ---------------------------------------------------------------------------
const KB = RSQ.balloon;
const KB_PARTS = { which: ["snail", "octopus", "bunch"], whose: ["poppy", "drum", "seller"], where: ["zigzag", "bob", "round"], sur: ["zoom", "duck", "lift"], end: ["hundred", "parade", "bounce"] };
const kb = { list: {}, b: null, look: null, rope: null, duck: null, props: {}, many: null, g: { x: 0, y: 0, z: 0 }, r: { x: 0, y: 0, z: 0 }, d: { x: 0, y: 0, z: 0 } };

// ---- the balloons: the knot at 0, all of it above, facing -z, about 10 m ------------------------------------------------------------------------
const KB_SHAPE = {
  snail() {
    const K = TUNE.palette, y = 0xf7c948, p = [rp("K", K.red, [0, 0.35, 0], [0.4, 0.8, 0.4]), rp("S", y, [0, 1.9, 0.1], [1.75, 1.35, 4.7]), rp("S", y, [0, 3.2, -3.5], [1.45, 2.1, 1.3]), rp("S", y, [0, 5.0, -3.9], [1.6, 1.45, 1.5]), rp("S", RPC.pink, [0, 5.3, 1.0], [2.3, 3.5, 3.5])], T = new THREE.TorusGeometry(1, 0.13, 8, 30);
    for (const s of [-1, 1]) {
      for (const [q, c, dy, dz] of [[2.7, K.white, 0, 0], [1.9, K.red, 0.15, -0.1], [1.1, K.white, 0.25, -0.15]]) p.push({ g: T, c, p: [s * (2.35 - q * 0.42), 5.3 + dy, 1.0 + dz], r: [0, Math.PI / 2, 0], s: [q, q, 1.6] }); p.push(rp("S", K.red, [s * 2.2, 5.6, 0.85], [0.3, 0.55, 0.55]));
      p.push(rp("C", y, [s * 0.75, 7.0, -4.0], [0.24, 1.9, 0.24], [0, 0, -s * 0.2]), rp("S", K.white, [s * 0.95, 8.1, -4.05], 0.75), rp("S", K.ink, [s * 0.95, 8.15, -4.65], [0.34, 0.42, 0.2]), rp("S", K.white, [s * 1.05, 8.32, -4.82], 0.1), rp("S", RPC.pink, [s * 1.1, 4.8, -4.95], [0.36, 0.26, 0.2]));
    }
    for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * 1.7; p.push(rp("S", K.red, [Math.sin(a) * 0.85, 4.55 - Math.cos(a) * 0.35, -5.3 + Math.abs(a) * 0.22], 0.14)); } return p;
  },
  octopus() {
    const K = TUNE.palette, c = K.teal, l = 0x6fd6cf, p = [rp("K", K.red, [0, 0.35, 0], [0.4, 0.8, 0.4]), rp("S", c, [0, 6.4, 0], [3.3, 3.5, 3.1]), rp("S", c, [0, 3.7, 0], [2.4, 1.5, 2.3])];
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + 0.39, w = i % 2 ? 1 : -1; for (let j = 0; j < 7; j++) { const r = 1.9 + j * 0.42 + Math.sin(j * 1.1) * 0.35, b = a + w * j * 0.05; p.push(rp("S", j % 2 ? l : c, [Math.sin(b) * r, 3.3 - j * 0.52 + (j > 4 ? (j - 4) * 0.62 : 0), Math.cos(b) * r], 0.72 - j * 0.055)); } }
    for (const s of [-1, 1]) p.push(rp("S", K.white, [s * 1.15, 6.5, -2.65], [0.95, 1.1, 0.6]), rp("S", K.ink, [s * 1.05, 6.4, -3.2], [0.42, 0.55, 0.2]), rp("S", K.white, [s * 0.95, 6.7, -3.36], 0.14), rp("S", RPC.pink, [s * 2.0, 5.2, -2.45], [0.5, 0.34, 0.28]));
    for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * 1.9; p.push(rp("S", K.ink, [Math.sin(a) * 0.95, 5.3 - Math.cos(a) * 0.45, -3.02 + Math.abs(a) * 0.12], 0.13)); }
    for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.4 + i * 0.22; p.push(rp("S", l, [Math.cos(a) * r, 6.4 + 3.5 * Math.sqrt(Math.max(0, 1 - r * r / 10.6)) - 0.1, Math.sin(a) * r], [0.42, 0.16, 0.42])); } return p;
  },
  bunch() {
    const K = TUNE.palette, c = [K.red, K.warning, K.sea, K.green, K.fire, RPC.pink, RPC.purple], p = [rp("S", K.warning, [0, 0.1, 0], 0.3)];
    for (let i = 0; i < 15; i++) { const u = i / 14, a = i * 2.4, r = 3.1 * Math.sqrt(1 - Math.pow(u * 1.7 - 0.8, 2) * 0.75), x = Math.cos(a) * r, y = 4.6 + u * 5.0, z = Math.sin(a) * r, q = 1.42, d = Math.hypot(x, y - q, z); p.push(rp("S", c[i % 7], [x, y, z], [q, q * 1.18, q]), rp("K", c[i % 7], [x, y - q * 1.2, z], [0.28, 0.4, 0.28]), rp("S", K.white, [x + q * 0.4, y + q * 0.55, z - q * 0.75], [0.2, 0.3, 0.14]));
      p.push({ g: rpGeo().C, c: K.white, p: [x / 2, (y - q * 1.2) / 2, z / 2], s: [0.035, d - 0.4, 0.035], r: [Math.atan2(z, y - q), 0, -Math.atan2(x, Math.hypot(y - q, z))] }); }
    return p;
  },
};
const KB_TOP = { snail: [0, 8.8, 1.0], octopus: [0, 9.9, 0], bunch: [0, 10.9, 0] };   // (where the duck sleeps; everybody bounces a little under it)
for (const n in KB_SHAPE) kmLater(() => { kb.list[n] = kmPut(rsqMesh(KB_SHAPE[n]())); });
kmLater(() => {   // the string with a big red bow at its end; the duck and its wings; the pump and its handle; the basket and its lid; the drum
  const K = TUNE.palette, L = KB.rope, w = rp("C", K.white, [0, -L / 2, 0], [0.13, L, 0.13]), bow = [w]; for (const s of [-1, 1]) bow.push(rp("S", K.red, [s * 0.62, -L, 0], [0.66, 0.44, 0.3], [0, 0, s * 0.35]), rp("B", K.red, [s * 0.3, -L - 0.75, 0], [0.3, 1.1, 0.12], [0, 0, s * 0.3])); bow.push(rp("S", K.warning, [0, -L, 0], 0.34));
  kb.rope = kmPut(rsqMesh(bow)); const d = [rp("S", K.warning, [0, 0.62, 0.1], [0.6, 0.52, 0.85]), rp("S", K.warning, [0, 1.35, -0.5], 0.42), rp("S", K.fire, [0, 1.28, -0.98], [0.26, 0.1, 0.28]), rp("S", K.warning, [0, 0.95, 0.95], [0.28, 0.22, 0.3], [0.6, 0, 0]), rp("C", K.fire, [-0.2, 0.08, 0], [0.09, 0.2, 0.2]), rp("C", K.fire, [0.2, 0.08, 0], [0.09, 0.2, 0.2])];
  const eyes = (o) => [-1, 1].map(s => o ? rp("S", K.ink, [s * 0.2, 1.46, -0.84], 0.08) : rp("B", K.ink, [s * 0.2, 1.44, -0.87], [0.17, 0.045, 0.05])), wing = (o) => [-1, 1].map(s => o ? rp("S", K.flame, [s * 1.0, 0.95, 0.1], [0.7, 0.1, 0.42], [0, 0, s * 0.35]) : rp("S", K.flame, [s * 0.56, 0.72, 0.15], [0.14, 0.34, 0.6]));
  kb.duck = { sit: kmPut(rsqMesh(d.concat(eyes(true), wing(false)))), nap: kmPut(rsqMesh(d.concat(eyes(false), wing(false)))), fly: kmPut(rsqMesh(d.concat(eyes(true), wing(true)))), st: "off", t: 0, x: 0, y: 0, z: 0, h: 0 };
  kb.props.pump = kmPut(rsqMesh([rp("B", K.slate, [0, 0.15, 0], [2.6, 0.3, 1.4]), rp("C", K.red, [0, 1.7, 0], [0.62, 2.9, 0.62]), rp("C", K.warning, [0, 3.1, 0], [0.7, 0.25, 0.7]), rp("C", K.warning, [0, 0.55, 0], [0.7, 0.25, 0.7]), rp("C", K.ink, [-1.2, 0.6, 0], [0.13, 1.7, 0.13], [0, 0, Math.PI / 2])]));
  kb.props.handle = kmPut(rsqMesh([rp("C", K.steel, [0, 0.9, 0], [0.14, 1.8, 0.14]), rp("C", K.ink, [0, 1.8, 0], [0.2, 1.9, 0.2], [0, 0, Math.PI / 2])]));
  const wk = 0xb9793f, bk = [rp("C", wk, [0, 1.1, 0], [1.9, 2.2, 1.9])]; for (let i = 0; i < 4; i++) bk.push(rp("T", i % 2 ? 0x8a5a38 : 0xd49a5a, [0, 0.35 + i * 0.55, 0], [1.95, 1.95, 1.1], [Math.PI / 2, 0, 0])); for (let i = 0; i < 9; i++) bk.push(rp("S", [K.red, K.warning, K.sea, K.green, RPC.pink][i % 5], [Math.cos(i * 2.4) * 1.1 * Math.sqrt(i / 9), 2.35, Math.sin(i * 2.4) * 1.1 * Math.sqrt(i / 9)], [0.55, 0.6, 0.55]));
  kb.props.basket = kmPut(rsqMesh(bk)); kb.props.drum = kmPut(rsqMesh(RP.drum()));
  const im = (g, n) => { const m = kmPut(new THREE.InstancedMesh(rsqMerge(g), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: RSQ.lift }), n)); m.setColorAt(0, kmC.set(K.white)); m.count = 0; m.frustumCulled = false; return m; };
  kb.many = im([rp("S", 0xffffff, [0, 1.0, 0], [0.8, 0.95, 0.8]), rp("K", 0xffffff, [0, -0.05, 0], [0.18, 0.28, 0.18]), rp("C", K.white, [0, -1.2, 0], [0.03, 2.2, 0.03])], KB.many);
});

// ---- sounds -----------------------------------------------------------------------------------------------------------------------------------------
function kbPfft(T) { for (let i = 0; i < T * 14; i++) { noiseBurst(0.09, 500 + 260 * Math.sin(i * 0.9), 0.16, i / 14); synthBlip("sawtooth", 150 + 60 * Math.sin(i * 1.3), 120, 0.07, 0.05, i / 14); } }
function kbQuack(n = 2) { for (let i = 0; i < n; i++) { synthBlip("sawtooth", 520, 330, 0.13, 0.09, i * 0.2); synthBlip("square", 300, 210, 0.12, 0.04, i * 0.2); } }
function kbPuff(i) { noiseBurst(0.35, 700 + i * 160, 0.22, 0); synthBlip("sine", 180 + i * 60, 320 + i * 90, 0.35, 0.14, 0.05); }
function kbBoing(i) { synthBlip("triangle", 220 + (i % 3) * 60, 90, 0.3, 0.16, 0); synthBlip("sine", 440 + (i % 3) * 120, 180, 0.3, 0.07, 0); }
function kbDrum(i) { synthBlip("sine", 130, 55, 0.22, 0.3, 0); if (i % 2) noiseBurst(0.07, 2400, 0.12, 0.17); if (i % 4 === 3) noiseBurst(0.3, 5200, 0.1, 0.02); }

// ---- its way: down the middle of an avenue -----------------------------------------------------------------------------------------------------------
function kbSite(where) { let best = null, bd = 1e9; KB.ways[where].forEach((q, i) => { const x = q[2] === undefined ? q[0] : (q[0] + q[2]) / 2, z = q[2] === undefined ? q[1] : (q[1] + q[3]) / 2, d = kmFar(Math.hypot(x - he.x, z - he.z), KB.start); if (d < bd) { bd = d; best = { where, q, x, z, i }; } }); return best; }
// the knot, `s` m along, `t` s after it was found
function kbOn(T, s, t, out) {
  const q = T.q, a = 1 - Math.exp(-t / KB.tire * 1.6); let x, z, y = lerp(KB.high, KB.low, a);
  if (T.where === "round") { const w = s / KB.round[2]; x = q[0] + Math.cos(w) * KB.round[0]; z = q[1] + Math.sin(w) * KB.round[1]; }
  else {
    const L = Math.hypot(q[2] - q[0], q[3] - q[1]), u = ((s % (2 * L)) + 2 * L) % (2 * L), w = (u > L ? 2 * L - u : u) / L, dx = (q[2] - q[0]) / L, dz = (q[3] - q[1]) / L; x = lerp(q[0], q[2], w); z = lerp(q[1], q[3], w);
    if (T.where === "zigzag") { const o = Math.sin(s * KB.zig[1]) * KB.zig[0]; x -= dz * o; z += dx * o; } else y += Math.sin(s * KB.bob[1]) * KB.bob[0];
  }
  out.x = x; out.z = z; out.y = krFeet(x, z) + y; return out;
}
const kbV = (t) => lerp(KB.v[0], KB.v[1], clamp(t / KB.tire, 0, 1));
const kbBow = (out) => { const b = kb.b, L = (KB.rope + 0.3) * b.rk; out.x = b.x + Math.sin(b.sw) * L * 0.4; out.y = b.y - L; out.z = b.z; return out; };
const kbHangY = 2.35;   // (his middle under the bow he holds)
// he holds on under it: a leg that stands still, moved with it
function kbHangOn(m) { const p = [he.x, he.y, he.z], l = { p0: p, v0: [0, 0, 0], p1: p, v1: [0, 0, 0], T: 1e7, t: 0, to: null }; km.hang = l; m.s.hold = true; m.s.hu = 0; m.s.h0 = { x: he.x, y: he.y, z: he.z }; heLetGo(); he.leg = l; heMode("leg"); he.leg = l; }
function kbHangAt(m, dt) {
  const l = km.hang, S = m.s; if (!l || he.leg !== l) return; S.hu = Math.min(1, S.hu + dt / KB.haul); const e = kmEase(S.hu), q = kbBow(kb.d); l.t = 0;
  l.p0[0] = lerp(S.h0.x, q.x, e); l.p0[1] = lerp(S.h0.y, q.y - kbHangY, e) + Math.sin(S.hu * Math.PI) * 1.5; l.p0[2] = lerp(S.h0.z, q.z, e); if (l.p1 !== l.p0) l.p1 = l.p0;
  // (his arm up along the string: hero.js poses him so while a line is on; never quite out, so no splat is drawn on the bow)
  const n = he.line; n.on = true; n.k = 0.7; n.taut = 1; n.back = 0; n.x = he.x + (q.x - he.x) * 1.25; n.y = he.y + (q.y - he.y) * 1.25; n.z = he.z + (q.z - he.z) * 1.25; n.nx = 0; n.nz = 1;
}
function kbHangOff(m) { const l = km.hang; km.hang = null; m.s.hold = false; if (l && he.leg === l) { he.line.on = false; he.line.back = 0; heFree(); } }

// ---- the steps ------------------------------------------------------------------------------------------------------------------------------------------
function kbAimed(m, dt, key) { const b = kb.b, worn = b.t > KB.tire + KR.anyT ? kbBow(kb.d) : null; return krProg(m, krPoint(m, dt, key, worn)); }
function kbTarget() { const b = kb.b, o = kb.t || (kb.t = { mid: 0, o: { k: 1 }, st: "drift", at: (t, out) => { const L = (KB.rope + 0.3) * b2().rk; kbOn(kb.T, b2().s + kbV(b2().t) * t, b2().t + t, out); out.y -= L; return out; } }); const q = kbBow(kb.d); o.x = q.x; o.y = q.y; o.z = q.z; o.t = b.t; return o; }
const b2 = () => kb.b;
function kbSeen(m, far) { const q = kbBow(kb.d); return krFar(q) < far && krSeen(q) && rsqPx(q, 1).off2 <= 1; }
const kbCatch = (o) => Object.assign({ gesture: "hold" }, krRings, o, {
  go: true, enter(m) { m.s.best = undefined; if (kb.b.st !== "drift") kbTo("drift"); }, frame(m, g, dt) { return kbAimed(m, dt, "balloon"); },
  done(m) { const b = kb.b, R = KB.reach; return !m.call && b.t > KB.least && (kr.aimed || kr.auto || (b.t > KB.tire + KR.anyT && state.touching)) && kbSeen(m, lerp(R[0], R[1], clamp(b.t / KB.tire, 0, 1))); },
  onDone(m) { m.s.beat = 0; m.s.line = 1e-3; noiseBurst(0.11, 2600, 0.14, 0); synthBlip("triangle", 900, 1500, 0.1, 0.07, 0); voHeroWhoop(); kbTo("caught"); if (o.then) o.then(m); },
});
function kbTo(st) { const b = kb.b; b.st = st; b.st0 = 0; b.f = { x: b.x, y: b.y, z: b.z, k: b.k }; }
const kbBal = (x, y, k, c) => `<g transform="translate(${x} ${y}) scale(${k})"><ellipse cx="0" cy="0" rx="9" ry="11" fill="${c}" stroke="none"/><path d="M-3 14 L0 10 L3 14 Z" fill="${c}" stroke="none"/><ellipse cx="-3" cy="-4" rx="2" ry="3" fill="#f2f4f7" stroke="none"/></g>`;
const kbRing = (m) => kbBow(kb.r), kbOwner = (m) => Object.assign(kb.r, kmAt(m.st.home, KM.ownerAt, 0, 2.6)), kbSpot = (h) => kmAt(h, KM.bigAt, KM.bigOut), kbPump = (h) => kmAt(h, KB.pumpAt[0], KB.pumpAt[1]);
const KB_ROWS = [
  Object.assign({ key: "find", icon: KR_I(kbBal(17, 15, 1, "#e0483e") + `<path d="M17 30 Q12 34 17 38" stroke="#f2f4f7" stroke-width="2"/><path d="M34 20 V31 M30 27 L34 32 L38 27" stroke="#ffd23e"/>`), gesture: "hold", pay: 0.15, go: true, keep: true }, krRings, {
    enter(m) { rsqStationOff(m); m.s.hold = false; m.s.pt = 0; m.s.best = undefined; m.s.seeN = 0; }, frame(m, g, dt) { return kbAimed(m, dt, "balloon"); },
    done(m) { if (m.call) return false; const S = m.s; if (kbSeen(m, KB.see)) S.seeN += 1 / 60; return S.seeN > (krFar(kbBow(kb.d)) < 40 ? 0.05 : KB.seeT); }, onDone() { chirp(); } }),
  kbCatch({ key: "catch", pay: KB.pay.catch, icon: KR_I(kbBal(27, 13, 0.85, "#e0483e") + `<path d="M27 26 L20 31 L5 36" stroke="#ffd23e" stroke-width="4"/>`), then(m) { if (m.parts.sur !== "zoom") kbHangOn(m); },
    payFrame(m) { const S = m.s, t = m.k.payT; if (S.beat < 1 && t > 0.3) { S.beat = 1; heTwang(); if (m.parts.sur !== "zoom") kmPop(); } if (m.parts.sur === "zoom" && S.beat < 2 && t > KB.zoom.at) { S.beat = 2; S.line = 0; const b = kb.b, F = KB.zoom.far, d = (f) => { const q = kbOn(m.st, b.s + f, b.t, kb.d); return Math.hypot(q.x - he.x, q.z - he.z); }; S.zf = d(F) >= d(-F) ? F : -F; kbTo("zoom"); kbPfft(KB.zoom.t); } } }),
  kbCatch({ key: "again", only: ["sur", "zoom"], pay: KB.pay.again, icon: KR_I(kbBal(27, 13, 0.7, "#e0483e") + `<path d="M4 8 Q12 4 10 12 Q8 20 17 17" stroke="#f2f4f7" stroke-width="2.500"/><path d="M27 24 L20 31 L5 36" stroke="#ffd23e" stroke-width="4"/>`),
    payFrame(m) { if (m.s.beat < 1 && m.k.payT > 0.3) { m.s.beat = 1; heTwang(); kmPop(); } } }),
  kmTapRow({ key: "duck", only: ["sur", "duck"], air: true, pay: KB.pay.duck, perch: () => kbHangPos(), icon: KR_I(kbBal(20, 27, 0.85, "#e0483e") + `<circle cx="17" cy="8" r="4.500" fill="#ffd23e" stroke="none"/><ellipse cx="23" cy="13" rx="8" ry="5" fill="#ffd23e" stroke="none"/><path d="M8 8 L13 7 L13 10 Z" fill="#ff7a1a" stroke="none"/>`),
    at() { const d = kb.duck; kb.r.x = d.x; kb.r.y = d.y + 1.1 * KB.duckK; kb.r.z = d.z; return kb.r; }, enter(m) { m.on = true; rsq.shot = null; }, onDone() { kbDuckTo("wake"); kbQuack(3); }, payFrame(m) { if (m.s.beat < 1 && m.k.payT > 0.9) { m.s.beat = 1; kbDuckTo("fly"); kcFlap(); } if (m.s.beat < 2 && m.k.payT > 2.3) { m.s.beat = 2; kbQuack(2); kmPop(); } } }),
  kmTapRow({ key: "lift", only: ["sur", "lift"], air: true, back: true, pay: KB.pay.lift, perch: () => kbHangPos(), icon: KR_I(kbBal(20, 13, 0.9, "#e0483e") + `<path d="M8 36 V24 M3 29 L8 23 L13 29 M32 36 V24 M27 29 L32 23 L37 29" stroke="#ffd23e"/>`),
    at: () => kbBow(kb.r), enter(m) { m.on = true; rsq.shot = null; }, onDone(m) { m.s.up = 1e-3; rsqStationOff(m); synthBlip("sine", 280, 1500, 2.4, 0.14, 0); voHeroWhoop(); whoosh(); }, payFrame(m) { if (m.s.beat < 1 && m.k.payT > 2.8) { m.s.beat = 1; chime(); voHeroWhoop(); } } }),
  kmGoRow({ key: "tow", home: true, back: true, perch: (m) => m.st.hp, enter(m) { kbHangOff(m); kbTo("tow"); }, icon: KR_I(kcMan(10) + kbBal(30, 13, 0.7, "#e0483e") + `<path d="M30 23 V33 M26 29 L30 34 L34 29" stroke="#ffd23e"/>`) }),
  kmTapRow({ key: "tie", home: true, pay: KB.pay.tie, perch: (m) => m.st.hp, at: kbOwner, icon: KR_I(kcMan(12) + `<path d="M18 26 Q26 24 29 16" stroke="#ffd23e"/>` + kbBal(30, 9, 0.5, "#e0483e")), onDone(m) { kbTo("tied"); m.s.line = 0; whoosh(); kbQuack(m.parts.sur === "duck" ? 2 : 0); }, payFrame(m) { if (m.s.beat < 1 && m.k.payT > 1) { m.s.beat = 1; thunk(); kmPop(); } } }),
  kmTapRow({ key: "pump", home: true, pay: KB.pay.pump, perch: (m) => m.st.hp, at: (m) => { const p = kbPump(m.st.home); p.y += 3.4; return p; }, icon: KR_I(`<path d="M12 36 V18 H22 V36 Z" fill="#e0483e" stroke="none"/><path d="M17 18 V8 M10 7 H24" stroke="#c9ced6"/><path d="M8 37 H28" stroke="#3c4350"/>` + kbBal(32, 14, 0.5, "#ffd23e")), onDone() {},
    payFrame(m) { const S = m.s, t = m.k.payT; for (let i = 0; i < 3; i++) if (S.beat <= i && t > i * KB.puff + 0.1) { S.beat = i + 1; S.puffs = i + 1; S.puffT = 0; kbPuff(i); } if (S.beat < 4 && t > 3 * KB.puff + 0.1) { S.beat = 4; kmPop(); } } }),
  kmEndRow({ key: "party", home: true, perch: (m) => m.st.hp, ready: (m) => m.s.bigT > 0.8, enter(m) { m.s.bigT = 0; if (m.parts.end === "bounce") { kbTo("down"); synthBlip("sine", 700, 220, 0.7, 0.12, 0); } else thunk(); },
    at(m) { const h = m.st.home, e = m.parts.end, p = e === "bounce" ? kbSpot(h) : e === "parade" && m.parts.whose === "drum" ? kmAt(h, KM.ownerAt - 1.2, 0.5) : kbPump(h); p.y += e === "bounce" ? 4 : 2; return p; }, icon: KR_I(kbBal(10, 14, 0.55, "#36c46a") + kbBal(20, 11, 0.65, "#e0483e") + kbBal(30, 14, 0.55, "#4aa3ff") + `<path d="M10 22 L20 36 L30 22 M20 20 V36" stroke="#f2f4f7" stroke-width="1.500"/>`),
    onDone(m) { m.s.fin = true; m.s.endT = 0; m.s.n = 0; if (m.parts.end === "hundred") { boing(); noiseBurst(0.4, 900, 0.2, 0); } }, busy: (m) => m.parts.end === "bounce" && (he.mode !== "stand" || he.perch !== m.st.hp), show: KB.show, say(m, w) { if (w === "duck") kbQuack(m.parts.sur === "duck" ? 3 : 0); else if (w === "home" && m.parts.end === "bounce" && he.mode === "stand" && he.perch !== m.st.hp && !m.s.free) kmHop(m.st.hp, KM.hop[0], true); } }),
];
function kbHangPos() { const q = kbBow(kb.d); return { x: q.x, y: q.y - kbHangY, z: q.z, nx: -Math.sin(he.psi), nz: -Math.cos(he.psi) }; }   // (nx, nz: the way he looks already; hero.js hePutOn asks every place for one)

// ---- every frame -----------------------------------------------------------------------------------------------------------------------------------------------
function kbDuckTo(st) { const d = kb.duck; d.st = st; d.t = 0; d.f = { x: d.x, y: d.y, z: d.z }; }
function kbDuckFrame(m, dt, live) {
  const d = kb.duck, b = kb.b, o = KB_TOP[m.parts.which], t = state.gameT; d.t += dt; const top = { x: b.x + o[2] * b.k * Math.sin(b.h), y: b.y + o[1] * b.k * b.sq, z: b.z + o[2] * b.k * Math.cos(b.h) }; let k = KB.duckK, y = 0;
  if (d.st === "nap" || d.st === "wake" || (d.st === "head" && !live)) { d.x = top.x; d.y = top.y - 0.1; d.z = top.z; d.h = b.h + 0.5; if (d.st === "wake") y = Math.abs(Math.sin(d.t * 9)) * 0.6; }
  else if (d.st === "fly") { const u = Math.min(1, d.t / 1.3), e = kmEase(u), a = u * 5; d.h = he.psi + a; d.x = lerp(d.f.x, he.x, e) + Math.sin(a) * 4 * Math.sin(u * Math.PI); d.z = lerp(d.f.z, he.z, e) + Math.cos(a) * 4 * Math.sin(u * Math.PI); d.y = lerp(d.f.y, he.y + 1.6, e); k = lerp(KB.duckK, KB.duckRide, e); if (u >= 1) kbDuckTo("head"); }
  else if (d.st === "head") k = KB.duckRide;
  const g = d.st === "nap" ? d.nap : d.st === "fly" ? d.fly : d.sit; for (const q of [d.sit, d.nap, d.fly]) q.visible = q === g && d.st !== "off";
  g.position.set(d.x, d.y + y, d.z); g.rotation.set(0, d.h, 0); g.scale.set(d.st === "fly" ? k * (0.6 + 0.4 * Math.abs(Math.sin(t * 16))) : k, d.st === "nap" ? k * (0.9 + 0.05 * Math.sin(t * 2)) : k, k);
}
function kbFrame(m, dt) {
  const live = m === rsq.m, S = m.s, T = m.st, b = kb.b, h = T.home, t = state.gameT, key = live ? krRow(m).key : "over", e = m.parts.end; if (!b) return;
  if (S.line) S.line += dt;
  const zip = live && key === "catch" && m.k.phase === "pay" && m.parts.sur === "zoom"; kr.slow = zip ? KR.wind.slow : 1; if (!zip) kb.look = null;   // (he hangs in the air and watches it go: kiterobbers.js krLook)
  b.st0 += dt; b.sw = 0.12 * Math.sin(t * 1.3); b.sq = 1; let turn = 0.25 * Math.sin(t * 0.7); const u0 = b.st0, home = kbSpot(h);
  if (b.st === "drift") { if (!m.call) b.t += dt; b.s += kbV(b.t) * dt; const q = kbOn(T, b.s, b.t, kb.d), l = kmEase(u0 / 1.2); b.x = lerp(b.f.x, q.x, l); b.y = lerp(b.f.y, q.y, l) + 0.5 * Math.sin(t * 1.1); b.z = lerp(b.f.z, q.z, l); b.k = KB.k; }
  else if (b.st === "caught") { b.y += dt * 0.3 * Math.sin(t * 2); if (km.hang && T.view) { b.h += wrapPi(Math.atan2(T.view[0], T.view[1]) + 0.3 - b.h) * Math.min(1, 1.6 * dt); turn *= 0.6; } }   // (it turns its face to the picture)
  else if (b.st === "zoom") {   // pffft: round and round and up and down, to a little further along its way
    const Z = KB.zoom, u = clamp(u0 / Z.t, 0, 1), q = kbOn(T, b.s + S.zf, b.t, kb.d), w = Math.sin(u * Math.PI), a = u * Z.turns * 6.283; b.x = lerp(b.f.x, q.x, kmEase(u)) + Math.sin(a) * Z.r[0] * w; b.z = lerp(b.f.z, q.z, kmEase(u)) + Math.sin(a * 0.5) * Z.r[1] * w; b.y = lerp(b.f.y, q.y, kmEase(u)) + (1 - Math.cos(a)) * Z.r[2] * w; b.sw = Math.sin(t * 20) * 0.5; turn = a; b.sq = 1 + 0.12 * Math.sin(t * 40) * w;
    kb.look = { x: lerp(b.f.x, q.x, kmEase(u)), y: b.y * 0.35 + 0.65 * lerp(b.f.y, q.y, kmEase(u)), z: lerp(b.f.z, q.z, kmEase(u)) };   // (the camera goes with it, not round and round with it)
    if (u >= 1) { b.s += S.zf; b.t = Math.max(b.t, KB.tire * 0.45); kbTo("drift"); }
  } else if (b.st === "tow") {   // at his shoulder and a little ahead, after him as he swings
    const O = KB.tow, l = kmEase(u0 / O.t), c = Math.cos(he.psi), s = Math.sin(he.psi), f = O.at[2] - state.speed * O.lag, x = he.x - s * f + c * O.at[0], z = he.z - c * f - s * O.at[0], y = he.y + O.at[1] + 0.45 * Math.sin(t * 2.6) - clamp(he.vy * 0.05, -1.2, 1.2);
    b.x = lerp(b.f.x, x, l); b.y = lerp(b.f.y, y, l); b.z = lerp(b.f.z, z, l); b.k = lerp(b.f.k, O.k, l); b.h += wrapPi(he.psi - b.h) * Math.min(1, 3 * dt); turn = 0.15 * Math.sin(t * 1.7);
  } else if (b.st === "tied" || b.st === "down") {
    const l = kmEase(u0 / 1.1), n = S.puffs || 0; S.puffT = (S.puffT || 0) + dt; const w = lerp(KB.tiedK, KB.bigK, (Math.max(0, n - 1) + (n ? kmEase(S.puffT / 0.4) : 0)) / 3), k = w * (n && S.puffT < 0.7 ? 1 + 0.09 * Math.sin(S.puffT * 16) * (1 - S.puffT / 0.7) : 1), low = b.st === "down" ? 0.15 : KB.rope * KB.ropeHome;
    b.x = lerp(b.f.x, home.x, l); b.y = lerp(b.f.y, home.y + low + (b.st === "down" ? 0 : 0.25 * Math.sin(t * 1.5)), l); b.z = lerp(b.f.z, home.z, l); b.k = b.st === "tied" ? lerp(b.f.k, k, l) : KB.bigK; b.h += wrapPi(kmFront(h) + 0.55 - b.h) * Math.min(1, 3 * dt);
  }
  if (S.up) {   // it lifts him, over all the roofs
    S.up += dt; const L = KB.lift; b.y = S.y0 + L.h * (S.up < L.t[0] ? kmEase(S.up / L.t[0]) : 1 - (1 - L.end) * kmEase((S.up - L.t[1]) / (KB.pay.lift - L.t[1]))); if (key !== "lift") S.up = 0; }
  else S.y0 = b.y;
  if (S.fin && live) S.endT += dt;
  if (b.st === "down" && (S.fin || !live)) b.sq = 1 - 0.16 * Math.max(0, Math.sin((live ? S.endT : t) * 5.5 - 0.6)); else if (b.st === "caught" && u0 < 0.8) b.sq = 1 - 0.1 * Math.sin(u0 * 18) * (1 - u0 / 0.8);
  if (km.hang) kbHangAt(m, dt);
  // the balloon, its string, and in the parade the other two
  const drawn = (n, x, y, z, hd, k, q) => { const g = kb.list[n]; g.visible = true; g.position.set(x, y, z); g.rotation.set(0.05 * Math.sin(t * 1.9 + x), hd, 0.07 * Math.sin(t * 1.4 + z)); g.scale.set(k * (2 - q), k * q, k * (2 - q)); };
  for (const n in kb.list) kb.list[n].visible = false; const par = (S.fin || !live) && e === "parade", beat = Math.abs(Math.sin(t * 4.2));
  drawn(m.parts.which, b.x, b.y + (par ? beat * 0.9 : 0), b.z, b.h + turn, b.k, b.sq);
  if (par) Object.keys(kb.list).filter(n => n !== m.parts.which).forEach((n, i) => { const l = kmEase((live ? S.endT : 9) / 2.2), q = kmAt(h, KB.pals[i][0], KB.pals[i][1]), o = kmAt(h, KB.pals[i][0] * 2.4, KB.pals[i][1] - 6); drawn(n, lerp(o.x, q.x, l), q.y + KB.pals[i][2] + Math.abs(Math.sin(t * 4.2 + 1.5 * (i + 1))) * 0.9, lerp(o.z, q.z, l), kmFront(h) + (i ? -0.5 : 0.5) + 0.2 * Math.sin(t * 2.1), KB.pals[i][3], 1); });
  b.rk = b.st === "tow" ? 0.12 : b.st === "tied" ? lerp(0.12, KB.ropeHome, kmEase(u0)) : b.st === "down" ? 0.02 : 1; const R = kb.rope; R.visible = b.st !== "down" && b.rk > 0.2; if (R.visible) { R.position.set(b.x, b.y, b.z); R.rotation.set(0, 0, b.sw); R.scale.set(1, b.rk, 1); }
  if (m.parts.sur === "duck") kbDuckFrame(m, dt, live);
  // home: whoever's it is, the pump, the basket or the drum, the end
  const near = !live || r1(key), won = !live || S.fin; if (near) { const p = kbSpot(h), on = won && e === "bounce" && S.endT > 0.6; if (on) { const g = kmStand(m.parts.whose, h, KM.bigAt + 1.5, KM.bigOut, 0.2, 1, false); g.position.y = p.y + KB_TOP[m.parts.which][1] * KB.bigK * KB.on + Math.abs(Math.sin((live ? S.endT : t) * 2.75 + 0.9)) * 3; } else kmStand(m.parts.whose, h, KM.ownerAt, 0, 0.2, won ? 1 : key === "tow" ? 0.9 : 0.4, won); }
  const pump = live && /^(tie|pump)/.test(key), P = kb.props, pp = kbPump(h), put = (g, on, y, k) => { g.visible = on; if (on) { g.position.set(pp.x, pp.y + y, pp.z); g.rotation.set(0, kmFront(h), 0); g.scale.setScalar(k); } }; put(P.pump, pump, 0, 1); put(P.handle, pump, 2.1 + (S.puffs && S.puffT < 0.5 ? Math.cos(S.puffT * 12.5) * 0.7 - 0.2 : 0.5), 1);
  const last = !live || key === "party", his = m.parts.whose === "drum"; if (last && live) S.bigT += dt; const gu = live && !S.fin ? kmEase((S.bigT || 0) / 0.6) : 1; put(P.basket, last && e === "hundred", 0, Math.max(0.01, gu)); put(P.drum, last && e === "parade" && !his, 0.2 + (par ? beat * 0.3 : 0), Math.max(0.01, 1.9 * gu));
  kbManyFrame(h, S, live, last && won && e === "hundred", dt);
  if (S.fin && live) { const n = Math.floor(S.endT / 0.571); if (n > S.n) { S.n = n; if (e === "bounce") { kbBoing(n); if (he.mode === "stand" && n > 0 && S.endT < KB.bounceT && !S.free) kbBounce(m); } else if (e === "parade") kbDrum(n); else if (n < 14) synthBlip("sine", 500 + 60 * (n % 7), 900 + 60 * (n % 7), 0.12, 0.08, 0); } }
  if (last) kmCrowdAt(h, won);
  kmFrame(m, dt);
}
const r1 = (key) => /^(tow|tie|pump|party)/.test(key);
// Kite on top of it, up and down, till bounceT; then over backwards to the pavement again
function kbBounce(m) { const h = m.st.home, p = kmAt(h, KM.bigAt - 1.6, KM.bigOut + 0.4), y = kbSpot(h).y + KB_TOP[m.parts.which][1] * KB.bigK * KB.on, back = m.s.endT > KB.bounceT - 1.3; kmHop(back ? m.st.hp : kmPerch(p.x, y, p.z, p.x + h.fx * 5, p.z + h.fz * 5), back ? KM.hop[0] : KB.bounceUp, m.s.n % 3 === 0 || back); }
// a hundred little balloons, up and up
function kbManyFrame(h, S, live, on, dt) {
  const M = kb.many; M.visible = false; if (!on) return; const t = live ? S.endT : (S.endT += dt), cs = [TUNE.palette.red, TUNE.palette.warning, TUNE.palette.sea, TUNE.palette.green, TUNE.palette.fire, RPC.pink, RPC.purple]; let n = 0;
  for (let i = 0; i < KB.many; i++) {
    const a = t - i * KB.manyEvery; if (a < 0) continue; const u = (i * 0.618) % 1, w = (i * 0.383) % 1, side = lerp(KM.wide[0], KM.wide[1], u), l = kmEase(a / 1.4), y = 2 + a * (3.2 + 1.6 * w) + 0.3 * Math.sin(a * 2 + i); if (y > KB.manyUp) continue;
    const p = kmAt(h, lerp(KB.pumpAt[0], side, l), lerp(KB.pumpAt[1], -5 + 7 * w, l)), k = Math.min(1, a * 3) * (0.8 + 0.5 * w); M.setMatrixAt(n, kmM.compose(kmV.set(p.x + 0.5 * Math.sin(a * 1.3 + i), p.y + y, p.z), kmQ.setFromEuler(kmE.set(0, i, 0.12 * Math.sin(a * 2 + i))), kmS.setScalar(k))); M.setColorAt(n++, kmC.setHex(cs[i % 7]));
  }
  M.count = n; M.visible = n > 0; if (n) { M.instanceMatrix.needsUpdate = true; M.instanceColor.needsUpdate = true; }
}
// (after he is posed) the yellow line to it from his hand; the duck on his head
function kbLate(m) {
  const S = m.s, b = kb.b, d = kb.duck, on = !!S.line && !m.call && !km.hang;
  if (on) krString(krPalm(), b.st === "tow" ? krW.set(b.x, b.y, b.z) : krW.copy(kbBow(kb.d)), clamp(S.line / KR.wind.out, 0, 1), b.st === "tow" ? 0.07 : 0.16); else kr.line.visible = false;
  if (d.st === "head") { const G = vehicleModel.userData.g; if (G) { kmV.set(0, 1.03, 0).applyMatrix4(G.matrixWorld); d.x = kmV.x; d.y = kmV.y; d.z = kmV.z; d.h = he.psi; d.sit.position.copy(kmV); d.sit.quaternion.copy(G.getWorldQuaternion(kmQ)); } }
  kmLate(m, !krRow(m).home);
}
function kbShot(m) {
  const r = krRow(m), h = m.st.home; if (m.shotN || r.key === "party") return kmHomeShot(h, KM.wide[0], KM.wide[1], KB.top, KM.look.end); if (r.home) return kmHomeShot(h, KB.wide[0], KB.wide[1], KB.top, KM.look.end);
  const b = kb.b, p = kbHangPos(), up = b.y + KB_TOP[m.parts.which][1] * b.k + (m.parts.sur === "duck" ? 3 : 0), pts = []; for (const [x, z] of [[-5, 0], [5, 0], [0, -5], [0, 5]]) pts.push(new THREE.Vector3(b.x + x, up, b.z + z), new THREE.Vector3(b.x + x * 0.5, p.y - 2.5, b.z + z * 0.5));
  const V = kmView(pts, KB.look, [{ x: b.x, y: up, z: b.z }, { x: b.x, y: b.y + 3, z: b.z }, p]); m.st.view = [V.fwd.x, V.fwd.z]; return V;
}
const KB_DEF = kmDef({
  key: "balloon", rows: KB_ROWS, parts: KB_PARTS, frame: kbFrame, late: kbLate, shot: kbShot,
  kite: { ring: (m) => krRow(m).home ? kbOwner(m) : kbRing(m), rider: () => kb.duck.st === "head", who: (m, out) => { const q = krRow(m).home ? kbOwner(m) : kb.look || kbBow(kb.d); out.x = q.x; out.y = q.y; out.z = q.z; return out; },
    goal(m) { const g = kb.g; if (krRow(m).home) { const p = m.st.hp; g.x = p.x; g.y = p.y + KR.over; g.z = p.z; } else { kbBow(g); g.y += 2; } return g; },
    chase(m) { return krRow(m).home || !krRow(m).go ? 0 : 1 - smoothstep(KR.chase.near, KR.chase.far, krFar(kbBow(kb.d))); }, dive: (m) => /^(catch|again)/.test(krRow(m).key) && kb.b.st === "drift" ? kbTarget() : null },
  site() { kmBuild(true); const s = kbSite(rsqHand(KB_DEF).where); return { x: s.x, z: s.z }; },
  begin(m) {
    m.k = mkNew(kmRows(KB_ROWS, m.parts).map(r => r.key === "catch" && m.parts.sur === "zoom" ? Object.assign({}, r, { pay: KB.pay.slip }) : r)); m.s = { beat: 0, line: 0 }; const s = m.st = kb.T = kbSite(m.parts.where); m.site.x = s.x; m.site.z = s.z; s.home = kmHomePick(s.x, s.z); s.hp = kmHomePerch(s.home); s.miss = null;
    for (const n in kb.list) kb.list[n].visible = false; const b = kb.b = { x: 0, y: 0, z: 0, k: KB.k, h: 0, s: 0, t: 0, st: "drift", st0: 9, f: null, sw: 0, sq: 1, rk: 1 }; kbOn(s, 0, 0, b); b.f = { x: b.x, y: b.y, z: b.z, k: b.k };
    b.h = Math.atan2(-(he.x - b.x), -(he.z - b.z)); kb.duck.st = m.parts.sur === "duck" ? "nap" : "off";
  },
  flareAt: () => ({ x: kb.b.x, y: kb.b.y + 6, z: kb.b.z }), station(m) { const r = krRow(m); if (!r.home) { const q = r.air ? kbHangPos() : kbBow({}); return { x: q.x, y: q.y, z: q.z, h: he.psi }; } const p = m.st.hp; return { x: p.x, y: p.y, z: p.z, h: Math.atan2(-p.nx, -p.nz) }; },
});
