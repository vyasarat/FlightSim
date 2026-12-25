"use strict";
// ---------------------------------------------------------------------------
// WORKING RULES -- CAPTAIN KITE'S OTHER MISSIONS: WHAT THEY SHARE (v293; the parent, 2026-12-24: "Captain Kite: a cat on a roof, a runaway
// balloon"). kitecat.js and kiteballoon.js are two DEFs of the rescue kit (rescuekit.js); kiterobbers.js holds the pointing, the ring, the
// yellow arrow, the line and the confetti, and all three use them. This file is the rest that both have:
//
//   kmDef        a DEF with everything the two do alike. Its `kite` hooks are what hero.js asks (kiterobbers.js, "THE OTHER MISSIONS").
//   kmGoRow      a step he swings to: his finger near the ring steers Kite there (krPoint), and near it Kite lands by himself. One that starts
//                near its place already (she hops to the next roof) waits for that finger, or for the help: no step is over by itself.
//   kmTapRow     a step on the spot: one thing in the ring, and any touch is it.
//   m.st         where the mission is: m.st.home, whoever is waiting and the end (kmHome: a place on the pavement with room, TUNE homes).
//   kmView       a picture of some points that no wall stands in: the first way of looking, of those asked, that is clear.
//   kmPlace      THE RING IS NEVER OVER KITE: on the glass he is a rounded bar from his feet to his head (kmBody), and a ring that would be over it goes
//                out past him, only as far as it must (up, if what he looks for is right behind him); where that is off the picture, under a button or the
//                strip, round him the short way to where it is not. A finger on the thing itself counts as well (kiterobbers.js krPoint).
//
// EVERY MISSION'S ROWS are all of them, in order, in def.rows (voice.js numbers its lines by that); `begin` keeps the ones its parts use
// (kmRows: a row with `only: [part, choice]` belongs to that choice).
// NOTHING IS BUILT until he is Kite, and then a piece a frame (kmLater), so nothing hitches. Every mesh goes through kmPut: hidden,
// noSolid, noShatter, and in km.all, which kmHide puts away: that is every way out. Nothing of theirs is in the solids or his height map.
// NOBODY IS EVER HURT, dropped or frightened; an animal is shy at most. No timers: whatever moves gets slower and lower, never away.
// ---------------------------------------------------------------------------
const KM = RSQ.kiteMore;
const km = { q: [], built: false, all: [], home: null, lastHome: "", seed: 0x51d7, hearts: [], heartAt: 0, folk: {}, hang: null, party: 0, props: {}, turn: null, want: 0 };
const kmV = new THREE.Vector3(), kmW = new THREE.Vector3(), kmS = new THREE.Vector3(), kmQ = new THREE.Quaternion(), kmE = new THREE.Euler(), kmM = new THREE.Matrix4(), kmC = new THREE.Color(), kmF = new THREE.Vector3(0, 0, 1);
function kmRnd() { km.seed = (km.seed * 1664525 + 1013904223) >>> 0; return km.seed / 4294967296; }   // (its own stream)
const kmEase = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };

// ---- built once, a piece a frame ----------------------------------------------------------------------------------------------
function kmLater(fn) { km.q.push(fn); }
function kmPut(m) { m.visible = false; m.userData.noSolid = m.userData.noShatter = true; m.traverse(o => { o.userData.noSolid = o.userData.noShatter = true; }); m.rotation.order = "YXZ"; scene.add(m); km.all.push(m); return m; }
function kmBuild(all) {
  if (km.built || !kr.built) return;
  do { const f = km.q.shift(); if (f) vkQuiet(0, f); } while (all && km.q.length);
  km.built = !km.q.length;
}
function kmHide() {
  if (km.hang) { if (he.leg === km.hang) { he.line.on = false; he.line.back = 0; heFree(); } km.hang = null; }
  for (const o of km.all) o.visible = false;
  for (const q of km.hearts) q.life = 0;
  km.party = 0; km.turn = null; krHide();
  if (kr.built) kr.st.beam.visible = kr.on;   // (kmFrame put the police station's light out: back for the robbers and for plain swinging)
}
kmLater(() => {   // hearts (one draw), the light over whoever is waiting, the crowd (the robbers' own shapes)
  const h = new THREE.Shape(); h.moveTo(0, -1); h.bezierCurveTo(-0.5, -0.45, -1.1, 0, -1, 0.5); h.bezierCurveTo(-0.9, 1, -0.2, 1, 0, 0.45); h.bezierCurveTo(0.2, 1, 0.9, 1, 1, 0.5); h.bezierCurveTo(1.1, 0, 0.5, -0.45, 0, -1);
  km.hm = kmPut(new THREE.InstancedMesh(new THREE.ShapeGeometry(h, 8), new THREE.MeshBasicMaterial({ color: TUNE.palette.white, side: THREE.DoubleSide }), KM.hearts)); km.hm.count = 0; km.hm.frustumCulled = false; km.hm.setColorAt(0, kmC.set(RPC.pink));
  km.hearts = Array.from({ length: KM.hearts }, () => ({ life: 0, x: 0, y: 0, z: 0, s: 1, c: 0, w: 0 }));
  const B = KM.beam; km.beam = kmPut(new THREE.Mesh(new THREE.CylinderGeometry(B.r * 1.6, B.r, B.up, 18, 1, true), new THREE.MeshBasicMaterial({ color: TUNE.palette.warning, transparent: true, opacity: B.op, depthWrite: false, fog: false, side: THREE.DoubleSide })));
  km.crowd = kr.st.crowd.map(q => kmPut(new THREE.Mesh(q.geometry, q.material)));
});

// ---- hearts ---------------------------------------------------------------------------------------------------------------------
function kmHeart(x, y, z, s) { const q = km.hearts[km.heartAt = (km.heartAt + 1) % km.hearts.length]; q.x = x + (kmRnd() - 0.5) * 1.6; q.y = y; q.z = z + (kmRnd() - 0.5) * 1.6; q.s = s * (0.7 + 0.6 * kmRnd()); q.life = KM.heartT; q.c = Math.floor(kmRnd() * 3); q.w = kmRnd() * 6.283; }
function kmHeartsFrame(dt) {
  const M = km.hm, cs = [RPC.pink, TUNE.palette.red, TUNE.palette.white]; let n = 0;
  for (const q of km.hearts) {
    if (q.life <= 0) continue; q.life -= dt; if (q.life <= 0) continue;
    const u = 1 - q.life / KM.heartT; q.y += dt * 2.2;
    M.setMatrixAt(n, kmM.compose(kmV.set(q.x + Math.sin(q.w + u * 7) * 0.6, q.y, q.z), camera.quaternion, kmS.setScalar(q.s * Math.min(1, u * 6) * Math.min(1, q.life * 2.5)))); M.setColorAt(n++, kmC.setHex(cs[q.c]));
  }
  M.count = n; M.visible = n > 0; if (n) { M.instanceMatrix.needsUpdate = true; M.instanceColor.needsUpdate = true; }
}

// ---- the places -------------------------------------------------------------------------------------------------------------------
// a home: its middle on the pavement and the way its front looks, to the camera; kmAt: `side` m to the right in that picture, `out` m nearer
function kmHomeOf(name) { const H = KM.homes[name], l = Math.hypot(H[2], H[3]); return { name, x: H[0], z: H[1], y: krFeet(H[0], H[1]), fx: H[2] / l, fz: H[3] / l }; }
function kmAt(h, side, out, up = 0) { const x = h.x + h.fz * side + h.fx * out, z = h.z - h.fx * side + h.fz * out; return { x, y: krFeet(x, z) + up, z }; }
const kmFront = (h) => Math.atan2(-h.fx, -h.fz);   // (the heading of someone who looks out of the picture)
// how wrong a place `d` m off is where `s` was wanted: too near is worse (no swing in it)
const kmFar = (d, s) => d < s ? (s - d) * 2 : d - s;
// the one about `homeD` m from (x, z), and not the last one
function kmHomePick(x, z) {
  let best = null, bd = 1e9; for (const n in KM.homes) { const H = KM.homes[n], d = kmFar(Math.hypot(H[0] - x, H[1] - z), KM.homeD) + (n === km.lastHome ? KM.homeD : 0); if (d < bd) { bd = d; best = n; } }
  km.lastHome = best; return kmHomeOf(best);
}
// a place for Kite to stand, his feet at y, looking at (tx, tz): his own, not one of the city's
function kmPerch(x, y, z, tx, tz) { const d = Math.hypot(tx - x, tz - z) || 1; return { x, y: y + HE.height / 2, z, nx: (tx - x) / d, nz: (tz - z) / d, open: true }; }
// where he stands at home: beside whoever is waiting, looking half at them and half out of the picture
function kmHomePerch(h) { const p = kmAt(h, KM.kiteAt, 0.4), o = kmAt(h, KM.ownerAt + 1, 5); return kmPerch(p.x, p.y, p.z, o.x, o.z); }

// ---- the people: whoever is waiting ---------------------------------------------------------------------------------------------------
const kmDress = {
  girl: () => { const K = TUNE.palette; return [rp("S", RPC.brown, [-0.52, 2.0, 0.05], [0.2, 0.36, 0.2]), rp("S", RPC.brown, [0.52, 2.0, 0.05], [0.2, 0.36, 0.2]), rp("S", K.red, [-0.46, 2.32, 0], 0.12), rp("S", K.red, [0.46, 2.32, 0], 0.12), rp("K", K.warning, [0, 0.95, 0], [0.62, 0.9, 0.55])]; },   // two bunches with red bobbles, a yellow dress
  granny: () => { const K = TUNE.palette; return [rp("S", K.steel, [0, 2.62, 0.12], [0.26, 0.24, 0.26]), rp("T", K.ink, [-0.15, 2.05, -0.42], [0.12, 0.12, 0.12]), rp("T", K.ink, [0.15, 2.05, -0.42], [0.12, 0.12, 0.12]), rp("K", RPC.purple, [0, 0.85, 0], [0.66, 1.5, 0.6]), rp("S", K.white, [0, 1.62, -0.02], [0.46, 0.16, 0.38])]; },   // a bun, round glasses, a long purple dress and a white shawl
  poppy: () => { const K = TUNE.palette; return rpDress.party().concat([rp("K", K.red, [0, 0.95, 0], [0.64, 0.9, 0.56]), rp("S", K.white, [0, 1.25, -0.34], 0.1), rp("S", K.white, [0, 1.0, -0.42], 0.1)]); },   // a red party dress and a paper hat
  drum: () => rpDress.drum(),
  seller: () => { const K = TUNE.palette; return [rp("C", K.red, [0, 2.5, 0], [0.72, 0.08, 0.72]), rp("C", K.white, [0, 2.72, 0], [0.46, 0.5, 0.46]), rp("C", K.red, [0, 2.6, 0], [0.48, 0.14, 0.48]), rp("S", K.ink, [-0.13, 1.93, -0.42], [0.16, 0.07, 0.06], [0, 0, 0.25]), rp("S", K.ink, [0.13, 1.93, -0.42], [0.16, 0.07, 0.06], [0, 0, -0.25]), rp("B", K.red, [0, 1.0, -0.36], [0.62, 0.8, 0.1])]; },   // a straw hat, a fine moustache, a red apron
  baker: () => { const K = TUNE.palette; return [rp("C", K.white, [0, 2.65, 0], [0.4, 0.5, 0.4]), ...[0, 1, 2, 3, 4].map(i => rp("S", K.white, [Math.cos(i * 1.26) * 0.3, 2.98, Math.sin(i * 1.26) * 0.3], 0.31)), rp("B", K.white, [0, 0.95, -0.38], [0.7, 1.0, 0.08]), rp("S", RPC.brown, [-0.12, 1.92, -0.42], [0.15, 0.07, 0.06]), rp("S", RPC.brown, [0.12, 1.92, -0.42], [0.15, 0.07, 0.06])]; },   // a tall white hat and an apron
};
// top, bottom, skin, hair, size; turned (from the front: his drum is not before his face)
const kmWho = { baker: ["white", "steel", 0, "white", 1.6], girl: ["warning", "white", 1, null, 1.25], granny: [null, null, 2, "steel", 1.45], poppy: ["red", "white", 4, null, 1.3], drum: ["red", "white", 3, "red", 1.65, -1.05], seller: ["cyan", "blue", 5, "ink", 1.6] };
for (const k in kmWho) kmLater(() => {
  const [a, b, s, h, z] = kmWho[k], K = TUNE.palette, c = (n) => n ? K[n] : RPC.purple, g = rsqPerson(c(a), c(b), KR.col.skins[s], h ? K[h] : RPC.brown, kmDress[k]()); g.userData.k = g.scale.x * z; km.folk[k] = kmPut(g);
});
// shown this frame: `up` 0..1 its arms, `glad` it jumps
function kmStand(who, h, side, out, turn, up, glad) {
  const g = km.folk[who], p = kmAt(h, side, out), t = state.gameT, j = glad ? Math.abs(Math.sin(t * 5.5)) * KM.jump : 0;
  g.visible = true; g.position.set(p.x, p.y + j, p.z); g.rotation.set(0, kmFront(h) + (kmWho[who][5] || turn), 0); g.scale.setScalar(g.userData.k); rsqArms(g, up, up > 0.5 ? 1 : 0, t); return g;
}
// the people of the street behind, jumping by turns
function kmCrowdAt(h, joy) {
  const p = kmAt(h, KM.crowd[0], KM.crowd[1]), t = state.gameT; km.crowd.forEach((q, i) => { q.visible = true; q.position.set(p.x, p.y + (joy ? Math.abs(Math.sin(t * 6 + i * 1.6)) * 1.3 : 0), p.z); q.rotation.y = Math.atan2(h.fz, -h.fx); });
}

// ---- the pictures ---------------------------------------------------------------------------------------------------------------------
const kmP = [0, 1, 2].map(() => new THREE.Vector3()), kmPq = new THREE.Quaternion();
// what is in the way of seeing these from there: 0 nothing .. 1 all of them. `roof`: that roof's own drawn things too (hero.js heRoofThings)
function kmShut(eye, see, roof) {
  if (heBlocked(eye.x, eye.y, eye.z, 1) || eye.y < heGround(eye.x, eye.z) + 1.5) return 1;
  let bad = 0; for (const q of see) { const own = roof !== undefined && heRoofClear({ x: q.x, y: roof + HE.height / 2, z: q.z }, eye.x, eye.y, eye.z) === false; if (own || heClearTo(q.x, q.y, q.z, eye.x, eye.y, eye.z, 0.2) < 1) bad++; } return bad / see.length;
}
// the shot (rescuekit.js def.shot) of `pts` along the first of `ways` (unit-ish [x, y, z]) that keeps all of `see` in the clear; else the clearest
function kmView(pts, ways, see, roof) {
  kmP[0].copy(rsq.sP); kmP[1].copy(rsq.sL); kmPq.copy(rsq.sQ); let best = null, bs = 2;
  for (const w of ways) { const S = { fwd: new THREE.Vector3(...w).normalize(), pts }; rsqShotFit(S); const s = kmShut(rsq.sP, see, roof); if (s < bs) { bs = s; best = S; } if (s === 0) break; }
  rsq.sP.copy(kmP[0]); rsq.sL.copy(kmP[1]); rsq.sQ.copy(kmPq); best.shut = bs; return best;
}
// at home: `a` .. `b` m across, so high
function kmHomeShot(h, a, b, top, down) {
  const pts = []; for (const s of [a, b]) for (const o of [-1, 2]) for (const y of [0, top]) { const p = kmAt(h, s, o, y); pts.push(new THREE.Vector3(p.x, p.y, p.z)); }
  const see = [a * 0.8, (a + b) / 2, b * 0.8].map(s => kmAt(h, s, 0, 2.5)), c = (t) => { const x = -h.fx * Math.cos(t) - h.fz * Math.sin(t), z = -h.fz * Math.cos(t) + h.fx * Math.sin(t); return [x, z]; };
  return kmView(pts, KM.look.turn.flatMap(t => down.map(d => { const q = c(t); return [q[0], -d, q[1]]; })), see);
}

// ---- the ring and Kite ------------------------------------------------------------------------------------------------------------------
// Kite on the glass (px): his middle, half of him from there to his head, how thick he is, and how near that bar the ring's middle may be
const kmB = { x: 0, y: 0, hx: 0, hy: 0, r: 0, R: 0 }, kmBv = new THREE.Vector3(), kmBo = new THREE.Vector3(), kmBq = new THREE.Quaternion(), kmBe = new THREE.Euler(0, 0, 0, "YXZ");
function kmBody(m) {   // (with whoever rides on his head: the cat, the duck)
  const C = KM.clear, hat = m.def.kite.rider(m) ? C.hat : 0, B = kmB, W = innerWidth / 2, H = innerHeight / 2, p = (y) => kmBv.set(0, y, 0).applyQuaternion(kmBq).add(kmBo);
  kmBq.setFromEuler(kmBe.set(he.bp || 0, he.psi, -he.roll || 0)); kmBo.set(he.x, he.y, he.z);
  const deep = -p(0).applyMatrix4(camera.matrixWorldInverse).z; p(C.head + hat).project(camera); const x = (kmBv.x + 1) * W, y = (1 - kmBv.y) * H; p(C.feet).project(camera); const u = (kmBv.x + 1) * W, v = (1 - kmBv.y) * H;
  B.x = (x + u) / 2; B.y = (y + v) / 2; B.hx = (x - u) / 2; B.hy = (y - v) / 2; B.r = Math.min(C.most, C.r * rsqPxM(Math.max(1, deep))); B.R = B.r + KR.touch + C.pad; return B;
}
// from his middle along (ux, uy), how far out the ring is clear of him; and how far a place is from the bar's middle line
function kmOut(B, ux, uy) { const H = Math.hypot(B.hx, B.hy), a = Math.abs(ux * B.hx + uy * B.hy), c = Math.abs(ux * B.hy - uy * B.hx); return B.R * a < H * c ? B.R * H / c : a + Math.sqrt(Math.max(0, B.R * B.R - c * c)); }
function kmOffBar(B, x, y) { const n = B.hx * B.hx + B.hy * B.hy, u = n ? clamp(((x - B.x) * B.hx + (y - B.y) * B.hy) / n, -1, 1) : 0; return Math.hypot(x - B.x - u * B.hx, y - B.y - u * B.hy); }
function kmPlace(m, t) {
  const C = KM.clear, B = t.body = kmBody(m), dx = t.x - B.x, dy = t.y - B.y, d = Math.hypot(dx, dy), D = d ? kmOut(B, dx / d, dy / d) : kmOut(B, 0, -1); km.want = 0; if (d >= D) return t;
  const R = rsqRect(), q = KR.touch, a = Math.atan2(dy - D + d, dx), P = { x: 0, y: 0 }, at = (e) => { const c = Math.cos(e), s = Math.sin(e), k = kmOut(B, c, s); P.x = B.x + c * k; P.y = B.y + s * k; return P.x >= R.x0 + q && P.x <= R.x1 - q && P.y >= R.y0 + q && P.y <= R.y1 - q; };
  if (!at(a)) {   // (round him, either way, to the first place that is inside; the side it is on already, unless the other is much nearer)
    const go = (s) => { let u = C.step; while (u < Math.PI && !at(a + s * u)) u += C.step; if (u >= Math.PI) return 9; let lo = u - C.step; for (let i = 0; i < 5; i++) { const e = (lo + u) / 2; if (at(a + s * e)) u = e; else lo = e; } return u; };
    const l = go(-1), r = go(1), was = km.turn || 0; if (Math.min(l, r) < 9) km.want = l + (was > 0 ? C.side : 0) < r + (was < 0 ? C.side : 0) ? -l : r;
  }
  at(a + (km.turn === null ? km.want : km.turn)); const x = clamp(P.x, R.x0 + q, R.x1 - q), y = clamp(P.y, R.y0 + q, R.y1 - q);
  // (the arrow in it: on past him; the way to the thing itself once that is off the picture)
  const w = smoothstep(0, RSQ.lead.off, t.off2), vx = t.x + t.ux * t.off2 - x, vy = t.y + t.uy * t.off2 - y, n = Math.hypot(vx, vy) || 1, ux = lerp(Math.cos(a), vx / n, w), uy = lerp(Math.sin(a), vy / n, w), l = Math.hypot(ux, uy) || 1;
  t.push = Math.hypot(x - t.x, y - t.y); t.x = x; t.y = y; t.ux = ux / l; t.uy = uy / l; return t;
}
// the yellow arrow outside the ring, under it or over it: on the other side when it would be over Kite there and is not here (the robbers' has no `body`: as asked)
function kmArrowSide(t, below) {
  const B = t.body, R = rsqRect(), o = KR.arrow.px, y = (b) => t.y + (b ? 1 : -1) * (KR.touch + o), on = (b) => kmOffBar(B, t.x, y(b)) < B.r + o, fits = (b) => y(b) - o >= R.y0 && y(b) + o <= R.y1;
  return B && on(below) && !on(!below) && fits(!below) ? !below : below;
}

// ---- the rows --------------------------------------------------------------------------------------------------------------------------
const kmFlat = (p) => Math.hypot(p.x - he.x, p.z - he.z);
// on to a place, clear of what stands there (m.st.miss: { x, z, r, y1 })
function kmLeg(m, p, any) { const M = m.st.miss; return krLeg(any, p, M ? (l) => { for (let u = 0.3; u < 0.97; u += 0.06) { heLegAt(l, u, krLp); if (krLp[1] < M.y1 + 2 && Math.hypot(krLp[0] - M.x, krLp[2] - M.z) < M.r + 1.2) return false; } return true; } : null); }
// SWING TO IT. o: { key, icon, perch(m), enter, onDone, back: the camera further off (he carries something) }
function kmGoRow(o) {
  return Object.assign({ gesture: "hold", pay: 0 }, krRings, o, {
    go: true, enter(m) { rsqStationOff(m); m.s.hold = false; m.s.pt = 0; m.s.best = undefined; m.s.nearT = 0; m.s.here = kmFlat(o.perch(m)) < KR.land; m.s.meant = 0; m.s.was = krTouch(); if (o.enter) o.enter(m); },
    frame(m, g, dt) {
      const near = krPoint(m, dt, o.key, null), S = m.s, t = krTouch(); if (kmFlat(o.perch(m)) < KR.land) S.nearT += dt; else S.here = false;
      if (near) S.meant = t && !S.was ? KR.keepT : S.meant + dt; S.was = t; return krProg(m, near);   // (a new touch on it, or one kept down as long as on the spot)
    },
    done(m) { const p = o.perch(m), S = m.s; return !m.call && kmFlat(p) < KR.land && (!S.here || S.meant >= KR.keepT || kr.auto) && he.y > p.y + KM.above && (!!kmLeg(m, p) || S.nearT > KR.landT); },
  });
}
// ON THE SPOT, ONE THING TO DO. o: { key, icon, perch(m), at(m): what the ring is on, ready(m), enter, onDone, payFrame }. Any new touch is it, and so is a finger kept down
function kmTapRow(o) {
  const ok = (m) => !o.ready || o.ready(m);
  return rsqStationRow(Object.assign({ gesture: "tap" }, o, {
    enter(m) { m.s.held = 0; m.s.go = false; m.s.beat = 0; if (o.enter) o.enter(m); if (!m.on && !o.air) rsqStationGo(m); },
    targets: (m) => ok(m) ? [rsqPx(o.at(m), KR.touchBig)] : RSQ_NONE, cue: (m, ts) => mkCueTap(m, ts), ghost(m) { return rsqTapGhost(m, this.targets(m)); },
    frame(m, g, dt) { if (!ok(m)) return true; m.s.held = krTouch() ? m.s.held + dt : 0; if (g.down || m.s.held > KR.keepT) { m.s.go = true; return true; } return false; },
    assist(m) { if (ok(m)) m.s.go = true; }, done: (m) => m.s.go === true,
    onDone(m) { m.s.go = false; m.s.beat = 0; o.onDone(m); },
  }));
}
// THE BIG ENDING: the picture stays till a finger after payHold s (o.busy(m): not while Kite is up on something that goes away); then Kite is his again, and the radio button is there (rescuekit.js rsqOver); o.show: [[s, [what, ...]], ...], o.say(m, what)
function kmEndRow(o) {
  return kmTapRow(Object.assign({ pay: KM.endT }, o, { enter(m) { m.shotN = 1; if (o.enter) o.enter(m); }, onDone(m) { m.payShot = true; o.onDone(m); },
    payFrame(m) { const t = m.k.payT, S = m.s; if (!S.free && t >= RSQ.payHold && state.touching && (!o.busy || !o.busy(m))) { rsqStationOff(m); m.payShot = false; S.free = true; } kmBeats(m, o.show, o.say); } }));
}
function kmBeats(m, list, say) { const t = m.k.payT, S = m.s; for (const b of list) if (S.beat < b[0] && t >= b[0]) { S.beat = b[0]; for (const w of b[1]) { if (w === "cheer") cheer(); else if (w === "fanfare") fanfare(); else if (w === "whoop") voHeroWhoop(); else if (w === "party") km.party = KM.partyT; else if (w === "flip") !S.free && kmHop(he.perch, KM.hop[0], true); else say(m, w); } } }
function kmRows(rows, parts) { return rows.filter(r => !r.only || parts[r.only[0]] === r.only[1]); }
// Kite hops, on the spot or on to another: `up` m/s, and over backwards if he likes
function kmHop(p, up, flip) {
  if (he.mode !== "stand" || !p) return; const T = up / KM.hop[1], l = { p0: [he.x, he.y, he.z], v0: [0, up, 0], p1: [p.x, p.y, p.z], v1: [0, -up, 0], T, t: 0, to: p };
  he.leg = l; heMode("leg"); he.leg = l; if (flip) heFlip();
}

// ---- every frame -------------------------------------------------------------------------------------------------------------------------
function kmFrame(m, dt) {
  const live = m === rsq.m, k = m.k, r = live ? krRow(m) : null, h = m.st.home;
  if (!live || k.lvl < 4 || state.touching || k.phase !== "do") kr.auto = false;
  if (!live || !r.go || (k.phase !== "do" && !r.keep)) { kr.aimed = false; kr.latch = null; }
  const bk = live && !m.on && (r.back || krChase() > 0.3) ? 1 : 0; kr.back = clamp(kr.back + (bk ? dt : -dt) / KR.backT, 0, 1);
  if (km.party > 0) { km.party -= dt; for (let i = 0; i < 3; i++) { const p = kmAt(h, KM.wide[0] + kmRnd() * (KM.wide[1] - KM.wide[0]), -4 + kmRnd() * 7), q = krThrow(kr.bits, p.x, p.y + 14 + kmRnd() * 6, p.z, 4, 4, p.y + 0.1, 5); q.vy -= 3; } }
  krBitsFrame(dt); kmHeartsFrame(dt);
  const lit = live && r.home && r.go && k.phase === "do"; if (kr.st.beam) kr.st.beam.visible = false;   // (one light in the sky: his; the police station's own is back after: kmHide)
  km.beam.visible = !!lit; if (lit) { const p = kmAt(h, KM.ownerAt, 0); km.beam.position.set(p.x, p.y + KM.beam.up / 2, p.z); }
  if (!live) kr.arrow.visible = kr.line.visible = false;
  km.turn = !live || !r.go || k.phase !== "do" ? null : km.turn === null ? km.want : km.turn + (km.want - km.turn) * Math.min(1, KM.clear.rate * dt);   // (kmPlace: eased)
}
// (after the frame's camera is set) the big yellow arrow while he looks for something (`under`: from below, it is what hangs over the ring that he looks for)
function kmLate(m, under) { const r = krRow(m), t = r.go && m.k.phase === "do" ? krRing(m) : null; krArrow(t, under); return t; }
const kmPop = () => { synthBlip("sine", 300, 1500, 0.09, 0.2, 0); chime(); };

// ---- a DEF: what the two do alike ----------------------------------------------------------------------------------------------------------
function kmDef(o) {
  o.kite.place = kmPlace;
  return rsqRegister(Object.assign({
    kind: "hero", tune: KR.kit, pointing: true, body: KR.body, build: () => kmBuild(false), hide: kmHide, world(on) { if (!on && km.built) kmHide(); },
    busy: () => false, playing: () => false, free: () => kr.built && !dadActive(), bang() {}, clear: () => true,
    glide(m) { const p = krRow(m).perch(m), l = kmLeg(m, p) || krLeg(false, p) || (kr.forced = (kr.forced || 0) + 1, krLeg(true, p)); he.leg = l; heMode("leg"); he.leg = l; heShoot(l); whoosh(); return { T: l.T + 0.15, path: () => ({ x: he.x, y: he.y, z: he.z, h: he.psi }) }; },
    go() { kr.auto = true; }, going: () => kr.auto, coast() {}, steered: () => false, still() {}, put() {}, fly() {}, late: kmLate,
    station(m) { const r = krRow(m), p = r.perch ? r.perch(m) : o.kite.ring(m); return { x: p.x, y: p.y, z: p.z, h: p.nx === undefined ? 0 : Math.atan2(-p.nx, -p.nz) }; },
    far: (m) => Math.hypot(m.st.home.x - he.x, m.st.home.z - he.z) > KR.gone,
  }, o));
}
