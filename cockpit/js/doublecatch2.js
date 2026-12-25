"use strict";
// ---------------------------------------------------------------------------
// WORKING RULES -- THE DOUBLE CATCH, THE SHIP (v289): steps 13 to 24 of doublecatch.js's mission, its rows added to DC_ROWS. He flies on:
// satellites, round the Earth, home belly-first, the flip, the same arms, and the whole rocket stacked again. Read that file's rules first.
//
// THE FIRST HALF STANDS ALONE: its last step (`crew`) has an ending of its own; nothing here starts before `off` begins (dc2On sets m.two).
// THE SHIP HERE is a model of its own (dc2Ship: one mesh, its black belly under it and its flaps level), m.v: `c` its middle, `h` where the
// arms take it (dcHB); `hang` says which of the two is moved. vehicleModel stays hidden; dcEnd gives it back.
// HIS DRAG MOVES ONLY THE GLOWING HANDLE on its track (dc2DragRow) and the arms. The ship eases round after the handle by itself (v.e), never
// past the track's end; let go or pull the other way and nothing is undone; the camera stands still under his finger.
// EVERY `begin` CALLS dc2On AND PUTS EVERYTHING WHERE ITS STEP NEEDS IT, so a step can be reached from any other.
// THE EARTH is one ball in the kit: big under him in orbit, small and whole in `earth`. Gone from `belly` on.
// SURPRISES (DC_SURPRISES): night comes while he is in space, mist and the lit tower at `point`, the wind at the arms. dc2Off gives the sky back.
// ---------------------------------------------------------------------------
const D2Q = DCQ.two;
const dc2Q1 = new THREE.Quaternion(), dc2Q2 = new THREE.Quaternion(), dc2N = new THREE.Vector3(), dc2D = new THREE.Vector3(), dc2X = new THREE.Vector3(), dc2Z = new THREE.Vector3(), dc2P = new THREE.Vector3(), dc2M = new THREE.Matrix4();
const dc2Lit = new THREE.Color(D2Q.lit);
const dc2Scale = (m) => dcSize() * DCQ.big * m.v.k;

// ---- its things ------------------------------------------------------------------------------------------------------
function dc2Ship() {
  const K = TUNE.palette, R = 1.15, S = 0xc9ced6, T = 0x343b45, G = 0x6b7078, C = (r, h, a, l) => new THREE.CylinderGeometry(r, r, h, 18, 1, false, a || 0, l || Math.PI * 2), N = (r, a, l) => new THREE.ConeGeometry(r, 3, 18, 1, false, a || 0, l || Math.PI * 2), B = new THREE.BoxGeometry(1, 1, 1), E = new THREE.ConeGeometry(0.24, 0.7, 8), h = Math.PI / 2, parts = [];
  // (nose along -z, its back up +y; the tiles are the half of the tube at -y)
  parts.push({ g: C(R, 5.5), c: S, p: [0, 0, -2.25], r: [h, 0, 0] }, { g: C(R + 0.03, 5.5, -h, Math.PI), c: T, p: [0, 0, -2.25], r: [h, 0, 0] }, { g: N(R), c: S, p: [0, 0, -6.5], r: [-h, 0, 0] }, { g: N(R + 0.03, h, Math.PI), c: T, p: [0, 0, -6.5], r: [-h, 0, 0] });
  for (const z of [-4.75, -0.2]) parts.push({ g: C(R + 0.05, 0.12), c: 0x9aa3ae, p: [0, 0, z], r: [h, 0, 0] });
  for (const s of [-1, 1]) parts.push({ g: B, c: T, p: [s * (R + 0.55), 0, -5.2], s: [1.3, 0.16, 1.2] }, { g: B, c: T, p: [s * (R + 0.9), 0, -0.6], s: [2, 0.18, 2] });
  for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; parts.push({ g: E, c: G, p: [Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0.75], r: [h, 0, 0] }); }
  parts.push({ g: B, c: K.sea, p: [0, 0.66, -6.0], r: [0.37, 0, 0], s: [0.8, 0.08, 0.7] }, { g: B, c: 0x11151b, p: [0, R - 0.02, -2.5], s: [1.3, 0.1, 3.9] });   // (its window; the hold under the door)
  return rsqMesh(parts);
}
function dc2Build() {
  const Q = dcBuild(); if (Q.two) return Q.two;
  return vkQuiet(0, () => {
    const K = TUNE.palette, B = new THREE.BoxGeometry(1, 1, 1), g = new THREE.Group(), ship = dc2Ship(); ship.material = ship.material.clone();   // (its own light: more at night)
    const door = rsqMesh([{ g: B, c: K.white, p: [0, 0, 0], s: [1.5, 0.14, 4.1] }, { g: B, c: K.fire, p: [0, 0.08, -1.7], s: [1.5, 0.06, 0.35] }, { g: B, c: K.fire, p: [0, 0.08, 1.7], s: [1.5, 0.06, 0.35] }]);
    g.add(ship, door);
    // the three flames, a wide orange one and a white-hot one in it each
    const cone = new THREE.ConeGeometry(1, 1, 10, 1, true).translate(0, 0.5, 0).rotateX(Math.PI / 2), flames = new THREE.Group();
    [[K.flame, 0.85, 0.58, 1], [0xfff2b0, 0.95, 0.32, 0.6]].forEach(([c, o, w, l]) => {
      const q = new THREE.InstancedMesh(cone, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide, fog: false }), 3); q.frustumCulled = false;
      for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; q.setMatrixAt(i, dc2M.makeScale(w, w, l).setPosition(Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0)); }
      flames.add(q);
    });
    flames.position.z = 1; g.add(flames);
    // the hot air under its belly: a glowing skin on the tiles, and three soft lights behind and under it (sprites: as wide as they are drawn)
    const heat = new THREE.Group(); {
      const q = new THREE.Mesh(new THREE.CylinderGeometry(1.22, 1.22, 5.7, 18, 1, true, -Math.PI / 2, Math.PI), new THREE.MeshBasicMaterial({ color: 0xff8a2a, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false, fog: false })); q.rotation.x = Math.PI / 2; q.position.z = -2.25; q.userData.o = 0.7; heat.add(q);
      const n = new THREE.Mesh(new THREE.ConeGeometry(1.22, 3.1, 18, 1, true, Math.PI / 2, Math.PI), q.material); n.rotation.x = -Math.PI / 2; n.position.z = -6.55; n.userData.o = 0.7; heat.add(n);
    }
    [[0xfff0b8, 0.95, 13, 5.5, -1.3], [0xff9a3a, 0.95, 17, 9, -1.9], [0xff5a1a, 0.8, 23, 13, -2.4]].forEach(([c, o, w, t, y]) => { const q = glowSprite(c, 1, o); q.scale.set(w, t, 1); q.position.set(0, y, -3.4); q.userData.o = o; heat.add(q); });
    g.add(heat);
    // the satellites, the game's own (rocket.js); the last one has a camera, and holds up what it sees
    const sats = [0, 1, 2].map(() => dcPut(buildSatellite()));
    const cv = document.createElement("canvas"); cv.width = 192; cv.height = 144; const x = cv.getContext("2d");
    x.fillStyle = "#0b1020"; x.fillRect(0, 0, 192, 144); x.fillStyle = "#f2f4f7"; for (let i = 0; i < 26; i++) x.fillRect((i * 67) % 190, (i * 41) % 80, 2, 2);
    x.fillStyle = "#2f7fc4"; x.beginPath(); x.arc(96, 250, 160, 0, 7); x.fill(); x.fillStyle = "#5c9c45"; x.beginPath(); x.ellipse(60, 118, 30, 12, -0.3, 0, 7); x.ellipse(140, 126, 26, 10, 0.4, 0, 7); x.fill();
    x.fillStyle = "#2b3038"; x.fillRect(44, 66, 84, 12); x.fillRect(38, 72, 22, 12); x.fillRect(108, 72, 14, 10); x.fillStyle = "#d7dbe1"; x.beginPath(); x.moveTo(44, 46); x.lineTo(128, 46); x.quadraticCurveTo(152, 50, 164, 66); x.lineTo(44, 66); x.fill(); x.fillStyle = "#8a93a0"; x.fillRect(34, 50, 10, 24);
    const board = new THREE.Group(); board.add(new THREE.Mesh(B, new THREE.MeshBasicMaterial({ color: K.white, fog: false }))); board.children[0].scale.set(6.6, 5.1, 0.2);
    const pic = new THREE.Mesh(new THREE.PlaneGeometry(6, 4.5), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), fog: false })); pic.position.z = 0.14; board.add(pic);
    // the Earth (the shuttle's own picture of it), its blue rim, and the way round it
    const E = D2Q.globe, tex = sh.built ? sh.built.earthSphere.material.map : shSeeded(shEarthTexture), ball = new THREE.Mesh(new THREE.SphereGeometry(1, 72, 48), new THREE.MeshBasicMaterial({ map: tex, fog: false }));
    const rim = new THREE.Mesh(new THREE.SphereGeometry(1.03, 48, 32), new THREE.MeshBasicMaterial({ color: 0x7fc4ff, transparent: true, opacity: 0.5, side: THREE.BackSide, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    const globe = new THREE.Group(), tilt = new THREE.Group(); tilt.add(ball); globe.add(tilt, rim);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(E.way, 0.22, 6, 72), new THREE.MeshBasicMaterial({ color: 0x5ff1ff, transparent: true, opacity: 0.7, fog: false }));
    return Q.two = { g: dcPut(g), ship, day: ship.material.emissive.clone(), door, flames, heat, sats, board: dcPut(board), globe: dcPut(globe), tilt, ball, ring: dcPut(ring) };
  });
}
function dc2Things() { const G = dc.kit && dc.kit.two; return G ? [["ship of the second half", G.g], ["Earth", G.globe], ["way round", G.ring], ["picture", G.board], ...G.sats.map((g, i) => ["satellite " + i, g])] : []; }

// ---- the ship's pose: nose along `n`, its back toward `d` --------------------------------------------------------------------
function dc2Face(n, d, q) { dc2Z.copy(n).normalize().negate(); dc2X.crossVectors(d, dc2Z).normalize(); dc2M.makeBasis(dc2X, dc2P.crossVectors(dc2Z, dc2X), dc2Z); return q.setFromRotationMatrix(dc2M); }
// level at 0, straight up at a quarter turn, flying his way
function dc2Pitch(m, a) { m.v.a = a; const c = Math.cos(a), s = Math.sin(a); dc2Face(dc2N.set(m.hx * c, s, m.hz * c), dc2D.set(-m.hx * s, c, -m.hz * s), m.v.q); }
// a point of it: `z` along the model (nose -8, engines 0.75), `y` over its middle line
function dc2At(m, z, y, out) { const v = m.v, s = dc2Scale(m); return out.set(0, y * s, z * s).applyQuaternion(v.q).add(v.o); }
// from its middle (`c`), in his own axes: [along, up, across] m
const dc2Off3 = (m, p, out) => out.set(m.v.c.x + m.hx * p[0] - m.hz * p[2], m.v.c.y + p[1], m.v.c.z + m.hz * p[0] + m.hx * p[2]);
function dc2Draw(m) {
  const v = m.v, G = dc.kit.two, s = dc2Scale(m), ref = v.hang ? v.h : v.c;
  if (v.hang) v.q.setFromAxisAngle(dcZ, v.h.sway || 0).multiply(dc2Face(dc2N.set(0, 1, 0), dc2D.set(0, 0, 1), dc2Q2));   // (upright, its bright back to him)
  dc2P.set(0, 0, (v.hang ? D2Q.hp : D2Q.mid) * s).applyQuaternion(v.q); v.o.set(ref.x, ref.y, ref.z).add(dc2P);
  if (v.hang) { dc2At(m, -D2Q.mid, 0, dc2P); v.c.x = dc2P.x; v.c.y = dc2P.y; v.c.z = dc2P.z; }
  G.g.visible = !v.h.hide; G.g.position.copy(v.o); G.g.quaternion.copy(v.q); G.g.scale.setScalar(s);
  G.door.position.set(0, 1.21, -2.5 - 3.4 * v.door); G.door.scale.z = 1 - 0.55 * v.door;
  G.ship.material.emissive.copy(G.day).lerp(dc2Lit, Math.max(state.nightF * (1 - state.spaceF), v.key === "point" ? 1 : 0));
  G.flames.visible = v.fire > 0.02; if (G.flames.visible) G.flames.scale.set(1, 1, D2Q.flame * v.fire * (1 + 0.1 * Math.sin(m.t * 47) + 0.07 * Math.sin(m.t * 31)));
  G.heat.visible = v.heat > 0.01; if (G.heat.visible) G.heat.children.forEach((q, i) => { q.material.opacity = q.userData.o * v.heat * (0.86 + 0.14 * Math.sin(m.t * (23 + i * 9))); if (q.isSprite) q.material.rotation = v.a; });
}

// ---- in and out -----------------------------------------------------------------------------------------------------------
function dc2On(m) {
  if (m.two) return; dc2Build(); m.two = true;
  m.v = { c: { x: m.tw.x, y: m.tw.gy + D2Q.high, z: m.tw.z }, h: { x: m.tw.x, y: m.tw.arm + DCQ.come.from, z: m.tw.z, sway: 0, hide: false }, o: new THREE.Vector3(), q: new THREE.Quaternion(), k: 1, hang: false, e: 0, fire: 0, heat: 0, door: 0, spin: 0, sky: null, out: [0, 0, 0], low: 0, slow: 1, key: "off", a: 0 };
  Object.assign(m.s, { caught: 0, lock: 0, wide: false, truck: 0, roll: 0, tx: 0 }); m.tw.drop = m.tw.dip = m.tw.shud = m.tw.sw = 0; tcatch.sweep = 0;
  if (m.b.g) { m.b.hide = true; m.b.g.visible = false; } dc.kit.truck.visible = false; dc.kit.folk.forEach(g => { g.visible = false; });
}
function dc2Off(m) { const v = m.v; if (v && v.sky !== null) { state.sky = v.sky; state.nightF = v.sky === 3 ? 1 : 0; v.sky = null; } m.mist = 0; m.lamps = false; }
// a step's own start: what of the last one is put away, where the ship is
function dc2Set(m, o) { dc2On(m); const v = m.v; Object.assign(v, { key: m.k.rows[m.k.i].key, hang: false, k: 1, e: 0, fire: 0, heat: 0 }, o); v.h.hide = false; }
function dc2Orbit(m) { m.v.c.x = m.tw.x; m.v.c.y = m.tw.gy + D2Q.high; m.v.c.z = m.tw.z; }
function dc2Sky(m) { const v = m.v; if (m.sup.sky !== undefined && v.sky === null) { v.sky = state.sky | 0; state.sky = m.sup.sky; } }
function dc2Home(m) { dc2Sky(m); m.mist = m.sup.mist || 0; m.lamps = !!m.sup.lamps; }

// ---- the steps ---------------------------------------------------------------------------------------------------------------
// a drag along a track that stands still: the handle goes with his finger, `u` (0..1) only ever grows, and the ship follows it (v.e)
function dc2DragRow(o) {
  const L = Math.hypot(...o.way);
  const trk = (m) => { const a = rsqPx(o.at(m, dcV), DCQ.touch), R = rsqRect(), x0 = a.x, y0 = a.y, x1 = clamp(x0 + o.way[0] / L * o.px, R.x0 + DCQ.touch, R.x1 - DCQ.touch), y1 = clamp(y0 + o.way[1] / L * o.px, R.y0 + DCQ.touch, R.y1 - DCQ.touch), u = m.s[o.u] || 0; return { x0, y0, x1, y1, hx: x0 + (x1 - x0) * u, hy: y0 + (y1 - y0) * u }; };
  return Object.assign({ gesture: "drag", targets: (m) => { const T = trk(m); return [{ x: T.hx, y: T.hy, r: DCQ.touch, off: false }]; },
    cue: (m) => { const T = trk(m); return { kind: "along", track: { x0: T.x0, y0: T.y0, x1: T.x1, y1: T.y1 }, ring: true, handle: { x: T.hx, y: T.hy } }; }, ghost: (m) => { const T = trk(m); return { kind: "drag", x: T.hx, y: T.hy, tx: T.x1, ty: T.y1 }; },
    enter(m) { m.s[o.u] = 0; },
    frame(m, g) { if (!g.touch || g.down) return false; const d = (g.dx * o.way[0] + g.dy * o.way[1]) / L, u = m.s[o.u]; m.s[o.u] = clamp(u + Math.max(0, d) / o.px, 0, 1); return m.s[o.u] > u; },
    assist(m, dt) { m.s[o.u] = Math.min(1, m.s[o.u] + dt / D2Q.assist); }, done: (m) => m.s[o.u] >= 1, end(m) { m.s[o.u] = 1; } }, o);
}
const dc2I = (s) => dcI(`<circle cx="20" cy="20" r="19" fill="#0b1020"/>${s}`), DC2_SHIP = `<path d="M6 17h20q7 1 9 5H6z" fill="#e3e7ec"/><path d="M6 22h29q-3 3-9 3H6z" fill="#1f2328" stroke="#8a93a0" stroke-width=".8"/>`, DC2_FL = `<path d="M6 17v8l-6-4z" fill="#ff7a1a"/>`;
const DC2_ICON = {
  off: dc2I(`<g transform="translate(2 0)">${DC2_SHIP}</g><path d="M3 15l-1-2M2 21H0M3 27l-1 2" stroke="#8a93a0" stroke-width="2"/>`),
  door: dc2I(`${DC2_SHIP}<path d="M9 13h11v3H9z" fill="#ff7a1a"/><path d="M22 13h11" stroke="#5ff1ff" stroke-width="2.5"/><path d="M31 9l5 4-5 4z" fill="#5ff1ff"/>`),
  sats: dc2I(`<path d="M3 16h11v8H3zM26 16h11v8H26z" fill="#2b6fd0"/><path d="M14 13h12v14H14z" fill="#ffd23e"/><path d="M14 9a7 5 0 0 0 12 0z" fill="#f2f4f7"/>`),
  photo: dc2I(`<path d="M5 9h30v22H5z" fill="#f2f4f7"/><path d="M8 12h24v16H8z" fill="#0b1020"/><path d="M8 28q12-9 24 0z" fill="#2f7fc4"/><path d="M12 17h11q4 0 6 3H12z" fill="#c9ced6"/>`),
  earth: dc2I(`<circle cx="20" cy="20" r="10" fill="#2f7fc4"/><path d="M13 16q5-5 9-1t-3 6-6-5zM22 24q4-3 6-1-1 4-5 5z" fill="#5c9c45"/><path d="M6 26a16 9 -20 0 0 28-9" fill="none" stroke="#5ff1ff" stroke-width="3"/><path d="M37 21l-1-8-6 5z" fill="#5ff1ff"/>`),
  brake: dc2I(`<g transform="rotate(180 20 21)">${DC2_SHIP}</g><path d="M34 16l6 5-6 5z" fill="#ff7a1a"/><path d="M34 18l4 3-4 3z" fill="#fff2b0"/>`),
  belly: dcI(`<g transform="translate(0 2)">${DC2_SHIP}</g><path d="M10 38v-7M20 38v-7M30 38v-7" stroke="#ff7a1a" stroke-width="3"/>`),
  glow: dcI(`<path d="M2 21q4 16 20 15 13-1 17-13z" fill="#ff7a1a"/><path d="M5 21q5 10 17 10 10-1 13-8z" fill="#ffd23e"/>${DC2_SHIP}`),
  point: dcI(`<path d="M2 39V8h8v31z" fill="#1f2328" stroke="#8a93a0" stroke-width="1.2"/><path d="M10 16h9v3h-9z" fill="#ff7a1a"/><g transform="translate(40 -6) scale(-.62 .62) rotate(-14 20 20) translate(-4 8)">${DC2_SHIP}</g><path d="M32 22L20 28" stroke="#5ff1ff" stroke-width="3"/><path d="M15 31l4-6 3 5z" fill="#5ff1ff"/>`),
  flip: dcI(`<path d="M16 13q0-8 4-11 4 3 4 11v13h-8z" fill="#e3e7ec"/><path d="M15 26l1.5 8 1.5-8zM18.5 26l1.5 10 1.5-10zM22 26l1.5 8 1.5-8z" fill="#ff7a1a"/><path d="M34 27a15 15 0 0 0-5-19" fill="none" stroke="#5ff1ff" stroke-width="3"/><path d="M25 9l8-4-1 8z" fill="#5ff1ff"/>`),
  arms2: dcI(`<path d="M1 39V2h8v37z" fill="#1f2328" stroke="#8a93a0" stroke-width="1.2"/><path d="M18 30V12q0-7 5-10 5 3 5 10v18z" fill="#f2f4f7"/><path d="M13 12h5v5h-5zM28 12h5v5h-5zM12 23h6v7h-6zM28 23h6v7h-6z" fill="#1f2328" stroke="#8a93a0" stroke-width=".8"/><path d="M9 18h29q2 0 2 3v2H9z" fill="#ff7a1a"/>`),
  stack: dcI(`<path d="M16 14q0-8 4-12 4 4 4 12v3h-8z" fill="#f2f4f7"/><path d="M16 23h8v15h-8z" fill="#c9ced6"/><path d="M20 17v3" stroke="#5ff1ff" stroke-width="2.5"/><path d="M5 9v7M1.500 12.500h7M34 26v7M30.500 29.500h7" stroke="#ffd23e" stroke-width="2.5"/>`),
};
const DC_P2 = D2Q.pay;
DC_ROWS.push(
  dcTapRow({ key: "off", icon: DC2_ICON.off, pay: DC_P2.off, shot: "orbit", at: (m, o) => dc2At(m, 0.9, 0, o), begin(m) { dc2Set(m, { door: 0, out: [0, 0, 0] }); dc2Orbit(m); }, onDone(m) { m.s.off = m.t; noiseBurst(0.5, 300, 0.2, 0); } }),
  dcTapRow({ key: "door", icon: DC2_ICON.door, pay: DC_P2.door, shot: "bay", at: (m, o) => dc2At(m, -2.5, 1.2, o), begin(m) { dc2Set(m, { door: 0, out: [0, 0, 0] }); dc2Orbit(m); }, onDone(m) { m.s.door = m.t; stageSep(); } }),
  // each satellite one touch, in any order
  { key: "sats", icon: DC2_ICON.sats, gesture: "tap", pay: DC_P2.sats, shot: "bay",
    targets(m) { return m.v ? [0, 1, 2].filter(i => !m.v.out[i]).map(i => { const t = rsqPx(dc2Sat(m, i, dcV), D2Q.satR); t.i = i; return t; }) : DC_FREE; },
    cue: (m, t) => mkCueTap(m, t), ghost(m) { const t = this.targets(m)[0]; return t ? { kind: "tap", x: t.x, y: t.y } : null; }, begin(m) { dc2Set(m, { door: 1, out: [0, 0, 0] }); dc2Orbit(m); },
    frame(m, g) { const ts = this.targets(m), i = mkTap(m.k, g, ts); if (i < 0) return false; dc2Out(m, ts[i].i); return true; },
    assist(m) { const i = m.v.out.findIndex(q => !q); if (i >= 0 && m.t - (m.s.satT || 0) > 0.8) dc2Out(m, i); }, done: (m) => !!m.v && m.v.out.every(q => q), end(m) { if (m.v) m.v.out = m.v.out.map(q => q || m.t); } },
  dcTapRow({ key: "photo", icon: DC2_ICON.photo, pay: DC_P2.photo, shot: "orbit", r: DCQ.touchBig, at: (m, o) => dc2Off3(m, D2Q.board, o), begin(m) { dc2Set(m, { door: 1 }); dc2Orbit(m); m.v.out = m.v.out.map(q => q || m.t - 9); }, onDone(m) { m.payShot = "selfie"; shutter(); } }),
  dc2DragRow({ key: "earth", icon: DC2_ICON.earth, pay: DC_P2.earth, shot: "globe", cut: true, u: "round", px: 230, way: [1, 0], at: (m, o) => o.set(m.tw.x - m.hx * 9, m.tw.gy + D2Q.high, m.tw.z - m.hz * 9), begin(m) { dc2Set(m, { k: D2Q.globe.ship, door: 0 }); dc2Orbit(m); } }),
  dcTapRow({ key: "brake", icon: DC2_ICON.brake, pay: DC_P2.brake, shot: "orbit", cut: true, at: (m, o) => dc2At(m, 0.9, 0, o), begin(m) { dc2Set(m, { door: 0 }); dc2Orbit(m); }, onDone(m) { m.s.brake = m.t; m.shake = 0.5; liftoffRoar(); } }),
  dc2DragRow({ key: "belly", icon: DC2_ICON.belly, pay: DC_P2.belly, shot: "dive", cut: true, u: "belly", px: 190, way: [0.2, -1], at: (m, o) => dc2Off3(m, [7, -7, 0], o), begin(m) { dc2Set(m, { door: 0 }); dc2Orbit(m); dc2Sky(m); } }),
  dc2DragRow({ key: "glow", icon: DC2_ICON.glow, pay: DC_P2.glow, shot: "entry", u: "calm", px: 200, way: [1, 0], at: (m, o) => dc2Off3(m, [-6, 0, 0], o), begin(m) { dc2Set(m, { door: 0, low: 0 }); dc2Orbit(m); dc2Sky(m); noiseBurst(1.6, 220, 0.35, 0); }, onDone(m) { m.s.boom = m.t; m.s.boomed = false; sonicBoom(); m.shake = 1; m.say.push("boom"); } }),
  dc2DragRow({ key: "point", icon: DC2_ICON.point, pay: DC_P2.point, shot: "home", u: "point", px: 190, way: [-1, 0.25], at: (m, o) => o.set(m.tw.x + D2Q.point.from[0], m.tw.gy + D2Q.point.from[1], m.tw.z), begin(m) { dc2Set(m); dc2Home(m); if (m.sup.at === "point") m.say.push(m.sup.line2); } }),
  dcTapRow({ key: "flip", icon: DC2_ICON.flip, pay: DC_P2.flip, shot: "tummy", cut: true, at: (m, o) => dc2At(m, 0.9, 0, o), begin(m) { dc2Set(m); dc2Home(m); m.s.flip = 0; Object.assign(m.v.c, { x: m.tw.x, y: m.tw.gy + D2Q.flip.y0, z: m.tw.z }); }, onDone(m) { m.s.flip = m.t; m.shake = 0.7; liftoffRoar(); } }),
  dcArmsRow({ key: "arms2", icon: DC2_ICON.arms2, shot: "tower2", begin(m) { dc2Set(m, { hang: true }); dc2Home(m); dcArmsStart(m, -m.s.start); m.v.h.y = m.tw.arm + DCQ.come.from; if (m.sup.at === "arms2") m.say.push(m.sup.line2); } }),
  dcTapRow({ key: "stack", icon: DC2_ICON.stack, pay: DC_P2.stack, shot: "stack", r: DCQ.touchBig, at: (m, o) => o.set(m.v.c.x, m.v.c.y, m.v.c.z), begin(m) { dc2Set(m, { hang: true }); dc2Home(m); const s = m.s; s.caught = s.caught || m.t - 9; s.lock = s.lock || s.caught; s.wide = false; s.truck = m.t; s.stack = 0; s.clank = false; }, onDone(m) { m.s.stack = m.t; m.showN = 0; } }),
);
const DC_HALF = DC_ROWS.findIndex(r => r.key === "off");   // (the strip shows the pictures of the half he is in)

// where satellite `i` is: in the hold, sliding out to its own place (D2Q.sats, [along, up, across] m), its wings unfolding
function dc2Sat(m, i, out) {
  const v = m.v, t = v.out[i], e = t ? smoothstep(0, 1, (m.t - t) / 1.5) : 0; dc2At(m, -4.05 + i * 1.55, 1.5, out); if (e > 0) out.lerp(dc2Off3(m, D2Q.sats[i], dcW), e); return out;
}
function dc2Out(m, i) { m.v.out[i] = m.t; m.s.satT = m.t; chirp(); satBeep(); dcLog("satellite " + i); }

// ---- the world, every frame (dcWorld asks, in place of the first half's) ----------------------------------------------------------
function dc2World(m, dt, key) {
  const v = m.v, s = m.s, T = m.tw, k = m.k, G = dc.kit.two, pay = k.phase === "pay", H = [m.hx, m.hz], ease = (to, rate) => { v.e += clamp((to - v.e) * Math.min(1, 4 * dt), -rate * dt, rate * dt); return v.e; };
  const space = DC2_SPACE.includes(v.key), whole = v.key === "earth";
  if (key === "off") { v.fire = pay ? Math.max(0, 1 - (m.t - s.off) * 2.5) : 1; dc2Pitch(m, 0); }
  else if (key === "door") { v.door = pay ? smoothstep(0, 1, (m.t - s.door) / 1.1) : 0; dc2Pitch(m, 0); }
  else if (key === "sats" || key === "photo") dc2Pitch(m, 0);
  else if (key === "earth") {   // round the world after the handle, on a way that leans toward him: over the top of it behind
    const a = ease(s.round || 0, D2Q.globe.rate) * Math.PI * 2, W = D2Q.globe.way, c = Math.cos(D2Q.globe.lean), n = Math.sin(D2Q.globe.lean), O = [m.tw.x, T.gy + D2Q.high, m.tw.z], x = Math.sin(a) * W, z = Math.cos(a) * W, dx = Math.cos(a), dz = -Math.sin(a);
    // (z: across, toward him; his side is lower than the far one)
    v.c.x = O[0] + H[0] * x - H[1] * z * c; v.c.y = O[1] - z * n; v.c.z = O[2] + H[1] * x + H[0] * z * c;
    dc2Face(dc2N.set(H[0] * dx - H[1] * dz * c, -dz * n, H[1] * dx + H[0] * dz * c), dc2D.set(v.c.x - O[0], v.c.y - O[1], v.c.z - O[2]).normalize(), v.q);
  } else if (key === "brake") { dc2Pitch(m, 0); dc2Q1.setFromAxisAngle(dcUp, Math.PI); v.q.premultiply(dc2Q1); v.fire = pay ? smoothstep(0, 0.4, m.t - s.brake) : 0; }
  else if (key === "belly") dc2Pitch(m, lerp(D2Q.dive, D2Q.flat, ease(s.belly || 0, 1.6)) * DEG);
  else if (key === "glow") {   // the hot air; its rocking settles after the handle, and stays settled
    const e = ease(s.calm || 0, 1.3); v.heat += ((pay ? clamp(1 - (m.t - s.boom) / 1.2, 0, 1) : 1) - v.heat) * Math.min(1, 3 * dt); dc2Pitch(m, (D2Q.flat + D2Q.rock * (1 - e) * Math.sin(m.t * 3.1)) * DEG);
    if (pay) v.low = Math.min(1, v.low + dt / 1.4); v.c.y = T.gy + lerp(D2Q.edge[0], D2Q.edge[1], v.low);   // (out of the black into the blue)
    if (dcEvery(m, 10, dt) && v.heat > 0.4) { const i = Math.floor(m.t * 10), a = (i * 0.37) % 1 * 18 - 9; dc2Off3(m, [a, -3, (i % 3 - 1) * 3], dcV); dcPuff(dcV.x, dcV.y, dcV.z, 3, 0, 34, 0, i % 2 ? 0xffb43a : 0xff7a1a, 0.6); }
    if (pay && !s.boomed && m.t - s.boom > 0.9) { s.boomed = true; sonicBoom(); m.shake = 1; }
  } else if (key === "point") {
    const e = ease(s.point || 0, 1.2), P = D2Q.point, u = pay ? smoothstep(0, P.t, k.payT) : 0; v.c.x = T.x + lerp(lerp(P.from[0], P.to[0], e), P.over[0], u); v.c.y = T.gy + lerp(lerp(P.from[1], P.to[1], e), P.over[1], u); v.c.z = T.z;
    dc2D.set(0, 0.55, 0.85); dc2Face(dc2N.set(0.75, 0.1, 0.6), dc2D, dc2Q1); dc2Face(dc2N.set(-1, -0.1, 0.12), dc2D, dc2Q2);   // (leaning, its bright back to him)
    v.q.copy(dc2Q1).slerp(dc2Q2, e);
    if (dcEvery(m, 2, dt)) { const i = Math.floor(m.t * 2) % 4 * 1.9; dcPuff(v.c.x + Math.cos(i) * 9, v.c.y - 5, v.c.z + Math.sin(i) * 4, 3, 0, 22, 0, 0xf2f4f7, 0.9); }
  } else if (key === "flip") {
    const F = D2Q.flip, u = s.flip ? clamp((m.t - s.flip) / F.t, 0, 1) : 0, e = u * u * (3 - 2 * u); v.c.y = Math.max(T.gy + F.y1, v.c.y - lerp(F.v, F.slow, e) * dt); v.fire = s.flip ? smoothstep(0, 0.35, m.t - s.flip) : 0;
    dc2Pitch(m, (e * 90 + F.over * Math.sin(u * Math.PI) * e + (1 - e) * 3 * Math.sin(m.t * 2)) * DEG);
    if (dcEvery(m, 7, dt)) { const i = Math.floor(m.t * 7); dc2Off3(m, [(i * 0.37 % 1) * 24 - 12, -10, (i % 3 - 1) * 5], dcV); dcPuff(dcV.x, dcV.y, dcV.z, 2.6, 0, 40, 0, 0xf2f4f7, 0.8); }   // (the air it falls through)
  } else if (key === "arms2" && !s.caught) {
    v.fire = dcComing(m, v.h, dt);
    if (m.sup.key === "wind" && dcEvery(m, 9, dt)) { const i = Math.floor(m.t * 9); dcPuff(T.x - 16, T.arm - 8 + (i * 7 % 24), T.z + (i % 3 - 1) * 4, 3, 34, 0, 0, 0xf2f4f7, 1); }   // (the wind goes by)
  } else if (s.caught && v.hang) {
    v.fire = 0; dcHang(m, v.h, dt);
    if (key === "stack") {   // the booster comes back under it on the crew's carrier, and the arms let the ship down on it
      const R = DCQ.truck, b = m.b, Q = dc.kit, u = clamp((m.t - s.truck) / R.come, 0, 1), foot = dcFoot() * DCQ.big, top = T.gy + R.deck * R.size + foot; s.tx = -R.from * (1 - u) * (1 - u);
      if (s.stack) { const w = m.t - s.stack; T.dip = 0; v.h.sway = 0; T.drop = (T.arm + dcRest(m) - dcHF(m) - top) * smoothstep(0, D2Q.down, w); v.h.y = T.arm - T.drop + dcRest(m); if (w > D2Q.down) { s.wide = true; if (!s.clank) { s.clank = true; clang(); m.shake = 0.8; for (let i = 0; i < 10; i++) dcPuff(v.h.x, top, v.h.z, 6, Math.cos(i * 0.63) * 12, 2, Math.sin(i * 0.63) * 12, 0xf2f4f7, 1.2); } }
        while (m.showN < m.end.show.length && w - D2Q.down >= m.end.show[m.showN][0]) dcShow(m.end.show[m.showN++][1]); }
      if (b.g) { Object.assign(b, { x: T.x + s.tx, y: top, z: T.z, up: true, fin: 1, wag: 0, sway: 0, big: DCQ.big, hide: false }); b.g.visible = true; dcBoosterPose(m); }
      Q.truck.visible = true; Q.truck.position.set(T.x + s.tx, T.gy, T.z); Q.folk.forEach((g, i) => { const f = R.folk[i]; g.visible = true; g.position.set(T.x + f[0], T.gy, T.z + f[1]); g.rotation.y = f[2]; rsqArms(g, 1, 1, m.t + i); });
    }
  }
  dc2Draw(m); m.fire = v.fire;
  // the Earth: under him in orbit, whole in front of him in `earth`
  const E = D2Q.globe; if (key === "brake" && pay) v.slow = Math.max(0.25, v.slow - dt * 0.4); v.spin += dt * E.spin * v.slow;
  G.globe.visible = space || whole; G.ring.visible = whole;
  if (whole) { G.globe.position.set(m.tw.x, T.gy + D2Q.high, m.tw.z); G.globe.scale.setScalar(E.small); G.globe.rotation.set(0, Math.atan2(-H[1], H[0]) + Math.PI / 2, 0); G.tilt.rotation.set(0.35, v.e * 5 + v.spin, 0); G.ring.position.copy(G.globe.position); G.ring.quaternion.setFromUnitVectors(dcZ, dc2D.set(-H[1] * Math.sin(E.lean), Math.cos(E.lean), H[0] * Math.sin(E.lean)).normalize()); }
  else if (space) { G.globe.position.set(m.tw.x, T.gy + D2Q.high - E.r - E.gap, m.tw.z); G.globe.scale.setScalar(E.r); G.globe.rotation.set(0, Math.atan2(-H[1], H[0]), 0); G.tilt.rotation.set(0.5, 0, v.spin); }
  // the satellites, and the picture the last one holds up
  G.sats.forEach((g, i) => { const t = v.out[i], K = v.key; g.visible = K === "photo" || K === "sats" || (K === "door" && v.door > 0.3); if (!g.visible) return; dc2Sat(m, i, g.position); g.scale.setScalar(D2Q.satS); g.rotation.set(0, Math.atan2(-H[1], H[0]), 0); g.rotateX(t ? 0.95 * smoothstep(0, 1, (m.t - t - 0.3) / 1.2) + 0.1 * Math.sin(m.t * 0.7 + i) : 0);   // (their wings turned to him)
    g.userData.panels.forEach(q => { q.scale.x = lerp(0.03, 1, t ? smoothstep(0, 1, (m.t - t - 0.6) / 1) : 0); }); });
  G.board.visible = key === "photo" && !pay; if (G.board.visible) { dc2Off3(m, D2Q.board, G.board.position); G.board.quaternion.copy(camera.quaternion); }
  dcSpace(m);
}
const DC2_SPACE = ["off", "door", "sats", "photo", "brake"];
