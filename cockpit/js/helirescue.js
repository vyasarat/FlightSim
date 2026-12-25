"use strict";
// ---------------------------------------------------------------------------
// WORKING RULES -- THE HELICOPTER'S MOUNTAIN RESCUE (v275; the parent, 2026-12-22: "Helicopter: winch a stranded climber
// off a mountain peak and fly him home"). The first DEF of the rescue kit (rescuekit.js: the call, the hoops, the hover,
// the camera, the finger, every way out). This file owns the mountain, the pad, the climber, the family, the winch and
// the ten steps: hoops to the peak, hover, door, line down, hook across, clip, line up, aboard, hoops home, land.
//
// THE MOUNTAIN stands in the helicopter's world only (hrWorld), one by each city (TUNE.rescue.heli.sites), built behind
// the picker so it never pops in. It is a FLOOR (hrGround, asked by heli.js heliGround and nothing else): he rides over
// it and may set down on it; it is no solid, so it can never bang him. The terrain does not know it (terrainEff feeds
// the streamed ground, the trees and the page's random stream).
// THE CLIMBER is never dropped, hit or banged: on the ledge, on the line, or aboard. If he leaves the spot with the
// climber on the line, the line comes up by itself and they are taken in; a bang on the way puts them back on the ledge.
// Nothing here is a solid or shatters (rsqMesh). Zero text: the pad's mark is a heart.
// ---------------------------------------------------------------------------
// (v286) THE PARTS (HR_PARTS, dealt by deck.js; the place by site()): `who` is up there (hr.who: what they carry is part of them, so it comes
// along), `wrong` stands beside them on the top, `surprise` waits there and rides up with them, `end` is who is on the pad. Same ten
// steps, same shot, same time: only the pictures (rescueparts.js) and the words change. Every place has its own mountain (HRQ.peaks).
// (v294) SHARED with the helicopter's second mission (heliboat.js), which has the same `m.s` and `m.site` fields and calls these as they are: the winch
// (hrKitFrame, hrHook, hrPull, hrTap, hrDoor), the hover and the landing (hrSiteSet, hrStation, hrLand, hrWay), the pad's heart, the places' turn (hrSiteOf), and HR_DEF's doors.
// ---------------------------------------------------------------------------
const HRQ = RSQ.heli;
const HR_PARTS = { who: ["climber", "painter", "baker", "tuba"], wrong: ["balloon", "snowball", "ladder"], surprise: ["goat", "gull", "gust"], end: ["family", "dogs", "party"] };
const HR_WHERE = ["snow", "red", "green"];
const hr = { built: false, on: false, mts: [], pads: [], cl: null, who: {}, bow: null, folk: [], kit: null, sites: [], goP: null, tgt: null, climb: null };

// ---- the mountain as a floor -------------------------------------------------------------------------------------
function hrShape(r, a, M) {   // its height over its foot at r m from the middle, bearing a
  const t = clamp((r - M.flat) / (M.r - M.flat), 0, 1);
  return M.h * Math.pow(1 - t, M.pow) * (1 + M.ridge * t * (1 - t) * 4 * (Math.sin(a * 5 + 1) + 0.5 * Math.sin(a * 11 + 2.4))) - M.skirt * t;
}
function hrGround(x, z) {
  if (!hr.on) return -Infinity;
  let y = -Infinity;
  for (const s of hr.sites) {
    const dx = x - s.x, dz = z - s.z, r = Math.hypot(dx, dz);
    if (r < s.M.r) y = Math.max(y, s.base + hrShape(r, Math.atan2(dz, dx), s.M));
    const q = Math.hypot(x - s.pad.x, z - s.pad.z);
    if (q < HRQ.pad.r) y = Math.max(y, s.pad.y);
  }
  if (typeof hsGround === "function") y = Math.max(y, hsGround(x, z));   // (v294) the little boat's pad (heliboat.js)
  return y;
}
function hrMountain(M) {
  const K = TUNE.palette, pos = [], col = [], c = new THREE.Color();
  const rs = [0, M.flat]; for (let i = 1; i <= M.rings; i++) rs.push(M.flat + (M.r - M.flat) * i / M.rings);
  const P = (i, j) => { const a = j / M.seg * Math.PI * 2, r = rs[i], A = Math.atan2(Math.sin(a), Math.cos(a)); return [Math.cos(a) * r, hrShape(r, A, M), Math.sin(a) * r]; };
  const tri = (a, b, d) => {
    const h = (a[1] + b[1] + d[1]) / 3 / M.h, n = Math.abs(Math.sin(a[0] * 12.9 + b[2] * 78.2 + d[0] * 3.1) * 437.5) % 1;
    if (M.look === "red") c.set(h > 0.93 ? K.flame : Math.floor(h * 7 + n * 0.5) % 2 ? K.rust : K.fire);           // red rock, in bands
    else if (M.look === "green") c.set(h > 0.8 + n * 0.1 ? K.green : n > 0.5 ? K.grassMid : 0x5a9c56);
    else c.set(h > M.snow + n * 0.12 ? K.white : h > 0.2 + n * 0.12 ? (n > 0.5 ? K.grey : K.concrete) : K.grassMid);
    for (const p of [a, b, d]) { pos.push(p[0], p[1], p[2]); col.push(c.r, c.g, c.b); }
  };
  for (let i = 0; i + 1 < rs.length; i++) for (let j = 0; j < M.seg; j++) { const a = P(i, j), b = P(i + 1, j), d = P(i + 1, j + 1), e = P(i, j + 1); tri(a, d, b); if (i) tri(a, e, d); }
  // the green hill's waterfalls: blue and white down two sides, a pool at the foot
  if (M.look === "green") for (const A of M.falls) for (let i = 0; i < 26; i++) for (let w = -2; w < 2; w++) {
    const V = (u, v) => { const r = M.flat + (M.r * 0.9 - M.flat) * u / 26, b = A + v * (M.fallW + r * 0.03) / r; return [Math.cos(b) * r, hrShape(r, Math.atan2(Math.sin(b), Math.cos(b)), M) + M.fallUp, Math.sin(b) * r]; }, a = V(i, w), b = V(i + 1, w), d = V(i + 1, w + 1), e = V(i, w + 1);
    c.set((i * 3 + w * 5 + 40) % 4 < 1 || w === -2 || w === 1 && i % 2 ? K.white : i % 3 ? K.cyan : K.sea);
    for (const p of [a, d, b, a, e, d]) { pos.push(p[0], p[1], p[2]); col.push(c.r, c.g, c.b); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  return g;
}
function hrPadGeo() {   // a green disc with a white rim and a big white heart: a safe place, no letter on it
  const K = TUNE.palette, R = HRQ.pad.r, C = new THREE.CylinderGeometry(1, 1, 1, 36), h = new THREE.Shape();
  h.moveTo(0, -0.95); h.bezierCurveTo(-1.5, 0.1, -0.85, 1.15, 0, 0.45); h.bezierCurveTo(0.85, 1.15, 1.5, 0.1, 0, -0.95);
  return rsqMerge([
    { g: C, c: K.concrete, p: [0, -3, 0], s: [R, 5.9, R] }, { g: C, c: K.white, p: [0, -0.1, 0], s: [R * 0.97, 0.12, R * 0.97] },
    { g: C, c: K.green, p: [0, -0.04, 0], s: [R * 0.88, 0.12, R * 0.88] }, { g: new THREE.ShapeGeometry(h, 14), c: K.white, p: [0, 0.05, 0], r: [-Math.PI / 2, 0, 0], s: [R * 0.45, R * 0.45, 1] },
  ]);
}
// a place's pad over the ground under it, and its ways: home from the spot (how he lands), and how he hovers
function hrSiteSet(s, flip) {
  for (let i = 0; i < 24; i++) for (const r of [0, 0.5, 1]) s.pad.y = Math.max(s.pad.y, terrainEff(s.pad.x + Math.cos(i * Math.PI / 12) * r * HRQ.pad.r, s.pad.z + Math.sin(i * Math.PI / 12) * r * HRQ.pad.r) + 0.3);
  s.h = Math.atan2(-(s.pad.x - s.x), -(s.pad.z - s.z));   // the way home from the peak: how he hovers and how he lands
  s.f = new THREE.Vector3(-Math.sin(s.h), 0, -Math.cos(s.h)); s.r = new THREE.Vector3(Math.cos(s.h), 0, -Math.sin(s.h));
  // (`flip`: how he hovers turned right round, so the shot looks out over the open side, not the city's: half the draws)
  s.sh = s.h + (flip ? Math.PI : 0); s.sf = s.f.clone().multiplyScalar(flip ? -1 : 1); s.sr = s.r.clone().multiplyScalar(flip ? -1 : 1);
}
function hrBuild() {
  if (hr.built) return;
  hr.built = true;
  vkQuiet(0, () => {
    const K = TUNE.palette, B = new THREE.BoxGeometry(1, 1, 1), S = new THREE.SphereGeometry(1, 14, 10), C = new THREE.CylinderGeometry(1, 1, 1, 14), T = new THREE.TorusGeometry(1, 0.18, 8, 22);
    const rock = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), geo = {}, pad = hrPadGeo(), flat = new THREE.MeshLambertMaterial({ vertexColors: true });
    const put = (g, mat) => { const m = new THREE.Mesh(g, mat); m.userData.noSolid = m.userData.noShatter = true; m.visible = false; scene.add(m); return m; };
    for (const q of HRQ.sites) {
      const M = Object.assign({}, HRQ.peak, HRQ.peaks[q.where], { look: q.where }), base = terrainEff(q.x, q.z), s = { x: q.x, z: q.z, where: q.where, M, base, top: base + M.h, pad: { x: q.pad[0], z: q.pad[1], y: -Infinity } };
      hrSiteSet(s, q.flip); hr.sites.push(s);
      const m = put(geo[q.where] || (geo[q.where] = hrMountain(M)), rock); m.position.set(s.x, base, s.z); hr.mts.push(m);
      const p = put(pad, flat); p.position.set(s.pad.x, s.pad.y, s.pad.z); p.rotation.y = s.h; hr.pads.push(p);
    }
    hr.who = { climber: rsqPerson(K.fire, K.blue, 0xe0a878, K.warning), painter: rsqPerson(K.sea, K.slate, 0xe8b48c, K.ink, rpDress.painter()), baker: rsqPerson(K.white, K.sea, 0x8d5a3a, K.white, rpDress.baker()), tuba: rsqPerson(K.red, K.ink, 0xc98a5e, K.ink, rpDress.tuba()) };
    for (const n of HR_PARTS.who) { const p = hr.who[n]; p.userData.belt = rsqMesh([{ g: T, c: K.green, p: [0, 1.15, 0], r: [Math.PI / 2, 0, 0], s: [0.52, 0.44, 0.7] }, { g: B, c: K.green, p: [0, 2.0, 0.42], s: [0.1, 1.6, 0.06] }]); p.add(p.userData.belt); }
    hr.cl = hr.who.climber;
    hr.folk = [[K.blue, K.slate, 0x8d5a3a, K.red], [K.red, K.ink, 0xe8b48c, K.blue], [K.warning, K.green, 0xc98a5e, K.white]].map(q => rsqPerson(...q));
    hr.folk[2].scale.multiplyScalar(0.7);
    for (const g of [...Object.values(hr.who), ...hr.folk]) { g.visible = false; scene.add(g); }
    // the winch, the door with its round window, and who looks out of it: on the helicopter's right side
    const g = new THREE.Group(), z = HRQ.winch;
    g.add(rsqMesh([{ g: B, c: K.ink, p: [1.6, -0.05, 0.3], s: [0.2, 1.75, 1.6] }, { g: B, c: K.flame, p: [1.68, 0.1, 0.3], s: [0.1, 1.2, 1.2] }]));
    const door = rsqMesh([{ g: B, c: K.warning, p: [0, 0, 0], s: [0.12, 1.85, 1.7] }, { g: C, c: K.white, p: [0.05, 0.22, 0], r: [0, 0, Math.PI / 2], s: [0.72, 0.1, 0.72] }, { g: C, c: K.sea, p: [0.08, 0.22, 0], r: [0, 0, Math.PI / 2], s: [0.58, 0.1, 0.58] }]);
    const arm = rsqMesh([{ g: B, c: K.fire, p: [z[0] / 2 + 0.55, z[1] + 0.12, z[2]], s: [z[0] - 0.9, 0.22, 0.26] }, { g: C, c: K.ink, p: [z[0], z[1], z[2]], r: [Math.PI / 2, 0, 0], s: [0.26, 0.4, 0.26] }]);
    const face = rsqMesh([{ g: S, c: 0xe0a878, p: [0, 0, 0], s: [0.2, 0.36, 0.36] }, { g: S, c: K.warning, p: [-0.02, 0.17, 0], s: [0.22, 0.27, 0.4] }, { g: S, c: K.ink, p: [0.19, 0.0, -0.13], s: [0.04, 0.06, 0.05] }, { g: S, c: K.ink, p: [0.19, 0.0, 0.13], s: [0.04, 0.06, 0.05] }, { g: B, c: K.white, p: [0.18, -0.17, 0], s: [0.05, 0.06, 0.2] }]);
    const thumb = rsqMesh([{ g: S, c: 0xe0a878, p: [0, 0, 0], s: [0.14, 0.17, 0.17] }, { g: C, c: 0xe0a878, p: [0, 0.22, 0], s: [0.07, 0.3, 0.07] }, { g: C, c: K.fire, p: [0, -0.26, 0], s: [0.12, 0.26, 0.12] }]);
    g.add(door, arm, face, thumb); g.visible = false; g.rotation.order = "YXZ"; scene.add(g);
    const rope = rsqMesh([{ g: C, c: K.ink, p: [0, 0.5, 0], s: [0.07, 1, 0.07] }]), hook = rsqMesh([{ g: T, c: K.warning, p: [0, 0, 0], s: [0.42, 0.42, 0.7] }, { g: S, c: K.red, p: [0, 0.5, 0], s: [0.26, 0.26, 0.26] }]);
    rope.visible = hook.visible = false; scene.add(rope, hook);
    hr.bow = new THREE.Mesh(hrBowGeo(), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: HRQ.bow.o, side: THREE.DoubleSide, depthWrite: false, fog: false })); hr.bow.userData.noSolid = hr.bow.userData.noShatter = true; hr.bow.visible = false; scene.add(hr.bow);
    hr.kit = { g, door, arm, face, thumb, rope, hook };
  });
}
function hrWorld(on) {
  hr.on = on && hr.built;
  for (let i = 0; i < hr.mts.length; i++) { const s = hr.sites[i], near = Math.hypot(s.x - state.x, s.z - state.z) < HRQ.draw; hr.mts[i].visible = hr.pads[i].visible = hr.on && near; }
}
function hrHide() {
  if (!hr.built) return;
  rpHide();
  for (const g of [...Object.values(hr.who), ...hr.folk, hr.bow, hr.kit.g, hr.kit.rope, hr.kit.hook]) g.visible = false;
  hr.goP = hr.tgt = hr.climb = null;
}

// ---- where things are ------------------------------------------------------------------------------------------------
function hrOff() { return TUNE.gearHeight - (vehicleModel && vehicleModel.userData.groundOffset || 2) * (state.vp.size || 1); }   // (his y over the drawn body's middle)
const hrW = new THREE.Vector3(), hrH = new THREE.Vector3(), hrA = new THREE.Vector3(), hrB = new THREE.Vector3();
function hrStation(m) {
  const s = m.site, z = HRQ.winch, k = state.vp.size || 1;
  if (m.k.rows[m.k.i].key === "land") return { x: s.pad.x, y: s.pad.y + TUNE.gearHeight, z: s.pad.z, h: s.h };
  return { x: s.x - s.sr.x * z[0] * k + s.sf.x * z[2] * k, y: s.top + HRQ.over + hrOff(), z: s.z - s.sr.z * z[0] * k + s.sf.z * z[2] * k, h: s.sh };
}
// the winch's end, and the hook on its line, now -- or with its line at `line`, lifted `lift` (the pulls' ends)
function hrWinch() { const g = hr.kit.g; return hrW.set(...HRQ.winch).multiplyScalar(g.scale.x).applyQuaternion(g.quaternion).add(g.position); }
function hrHook(m, line, lift, out) {
  const w = hrWinch(), S = m.s, lo = m.site.top + HRQ.grab, up = w.y - HRQ.stow, y = line < 1 ? up + (lo - up) * line : lo + (up - lo) * lift;
  return out.set(w.x, y, w.z).addScaledVector(m.site.sf, S.off * line * (1 - lift));
}
function hrAxis(m, a0, a1) {   // the pull's line on the screen
  const a = rsqPx(hrHook(m, a0[0], a0[1], hrA), 0), b = rsqPx(hrHook(m, a1[0], a1[1], hrB), 0), dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy);
  return { ux: len ? dx / len : 0, uy: len ? dy / len : 1, len, off: a.off || b.off };
}

// ---- the helicopter, sent places (the kit's def doors) ---------------------------------------------------------------------
function hrSend() { const p = hr.goP; heli.target = hr.tgt = { x: p.x, y: p.y, z: p.z }; heli.sky = false; heli.followPad = false; heli.stallBest = undefined; heli.stallT = 0; }
function hrGo(p) {
  hr.goP = p; hr.climb = null; heli.altitude = p.y;
  // something solid on the way at his height now: up first, then across
  const L = Math.hypot(p.x - state.x, p.z - state.z), n = Math.ceil(L / RSQ.hoop.look); let low = false;
  if (state.y < p.y - 3) for (let i = 1; i <= n && !low; i++) low = !!solidQuery(state.x + (p.x - state.x) * i / n, state.y, state.z + (p.z - state.z) * i / n, vehSolidR() + 2, vehSolidClass(), state.y - TUNE.gearHeight);
  if (low) { hr.climb = p; heli.target = hr.tgt = null; if (state.phase !== "AIRBORNE") { state.phase = "AIRBORNE"; heli.vy = H.liftKick; } } else hrSend();
}
function hrGoing(p) { return hr.goP === p && (hr.climb ? !heli.target && !heli.vertical : !!heli.target && heli.target === hr.tgt); }
function hrSteered() { return !!heli.vertical || !!heli.target; }
function hrStill() { heli.vx = heli.vz = heli.vy = heli.speed = heli.turn = 0; heli.target = hr.tgt = hr.goP = hr.climb = null; heli.facing = null; heli.sky = false; heli.altitude = state.y; state.speed = 0; }
function hrPut(x, y, z, h) { state.x = x; state.y = y; state.z = z; state.heading = h; heli.altitude = y; }

// the one big thing at the end: a rainbow drawn over the pad behind them, from one side to the other
function hrBowGeo() {
  const W = HRQ.bow, K = TUNE.palette, cs = [K.red, K.fire, K.warning, K.green, K.sea, 0x8a5fd0], pos = [], col = [], c = new THREE.Color();
  for (let i = 0; i < W.seg; i++) cs.forEach((q, b) => {
    const P = (u, r) => [-Math.cos(u * Math.PI) * r, Math.sin(u * Math.PI) * r, 0], r0 = W.r - b * W.w, r1 = r0 - W.w, a = i / W.seg, d = (i + 1) / W.seg; c.set(q);
    for (const p of [P(a, r0), P(a, r1), P(d, r1), P(a, r0), P(d, r1), P(d, r0)]) { pos.push(...p); col.push(c.r, c.g, c.b); }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); return g;
}

// ---- the ten steps -----------------------------------------------------------------------------------------------------------
const HR_I = (d) => `<svg viewBox="0 0 40 40"><g fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="3">${d}</g></svg>`;
const HR_HELI = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-9 0 A9 7 0 0 1 9 0 A9 6 0 0 1 -9 0 Z" fill="#20a39e" stroke="none"/><path d="M-20 -1 H-8" stroke="#20a39e" stroke-width="4"/><path d="M-12 -10 H12 M0 -10 V-6" stroke="#f2f4f7"/><path d="M-7 9 H8" stroke="#f2f4f7"/></g>`;
const HR_MAN = (x, y, k, c) => `<g transform="translate(${x} ${y}) scale(${k})"><circle cx="0" cy="-8" r="4" fill="#ffd23e" stroke="none"/><path d="M0 -4 V5 M0 5 L-4 12 M0 5 L4 12 M0 -1 L-6 -7 M0 -1 L6 -7" stroke="${c || "#ff7a1a"}" stroke-width="3.5"/></g>`;
const HR_ICON = {
  fly: HR_I(`<path d="M3 36 L21 9 L38 36 Z" fill="#8a93a0" stroke="none"/><path d="M15 18 L21 9 L27 18 L21 21 Z" fill="#f2f4f7" stroke="none"/><circle cx="11" cy="11" r="7" stroke="#ffd23e"/>`),
  hover: HR_I(HR_HELI(20, 14, 0.85) + `<path d="M9 36 L20 25 L31 36 Z" fill="#f2f4f7" stroke="none"/>`),
  door: HR_I(`<rect x="9" y="6" width="22" height="28" rx="4" fill="#ffd23e" stroke="#1f2328" stroke-width="2"/><circle cx="20" cy="16" r="6" fill="#2f74b8" stroke="#f2f4f7"/><path d="M26 27 V30" stroke="#1f2328"/>`),
  lower: HR_I(HR_HELI(20, 11, 0.6) + `<path d="M20 18 V34 M14 29 L20 35 L26 29" stroke="#ffd23e"/>`),
  hook: HR_I(`<circle cx="10" cy="14" r="6" stroke="#ffd23e"/><path d="M18 14 H25 M22 10 L26 14 L22 18" stroke="#5ff1ff"/>` + HR_MAN(33, 22, 0.8)),
  clip: HR_I(HR_MAN(20, 22, 1.2) + `<circle cx="20" cy="24" r="6" stroke="#36c46a" stroke-width="4"/>`),
  up: HR_I(HR_MAN(26, 22, 0.95) + `<path d="M10 34 V8 M4 14 L10 7 L16 14" stroke="#ffd23e"/>`),
  aboard: HR_I(HR_HELI(21, 21, 1.05) + `<circle cx="21" cy="20" r="5" fill="#ffd23e" stroke="#f2f4f7" stroke-width="2"/>`),
  home: HR_I(`<circle cx="13" cy="20" r="10" stroke="#ffd23e"/><path d="M23 20 H36 M31 15 L36 20 L31 25" stroke="#5ff1ff"/>`),
  land: HR_I(`<ellipse cx="20" cy="28" rx="17" ry="9" fill="#36c46a" stroke="#f2f4f7" stroke-width="2.5"/><path d="M20 34 C9 26 14 21 20 26 C26 21 31 26 20 34 Z" fill="#f2f4f7" stroke="none"/><path d="M20 4 V16 M15 11 L20 17 L25 11" stroke="#ffd23e"/>`),
};
// the way from `a` to `b`: a hoop every `leg` m or so (never more than there are: from far off they stand further apart), stopping `short` m from it, its height eased and kept clear
function hrWay(a, b, short) {
  const L = Math.hypot(b.x - a.x, b.z - a.z), run = Math.max(RSQ.hoop.leg * 0.5, L - short), n = clamp(Math.round(run / RSQ.hoop.leg), 1, RSQ.hoop.max), out = [];
  let p = a;
  for (let i = 1; i <= n; i++) { const u = run * i / n / L, q = { x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u, y: 0 }; q.y = rsqClearY(p, q, a.y + (b.y - a.y) * (i / n), heliGround); out.push(q); p = q; }
  return out;
}
const hrTap = (key, at, r) => ({ targets: (m) => [rsqPx(at(m), r)], cue: (m, ts) => mkCueTap(m, ts), ghost(m) { return rsqTapGhost(m, this.targets(m)); } });
const hrPull = (at, a0, a1, left) => ({
  targets: (m) => [rsqPx(at(m), HRQ.touch)],
  cue(m, ts) { const ax = hrAxis(m, a0(m), a1(m)); return ax.off ? null : mkCueAlong(ts[0], ax, ax.len, left(m) > 0); },
  ghost(m) { const t = this.targets(m)[0], ax = hrAxis(m, a0(m), a1(m)); return { kind: "pull", x: t.x, y: t.y, tx: t.x + ax.ux * Math.max(60, ax.len), ty: t.y + ax.uy * Math.max(60, ax.len), dur: 2 }; },
});
const hrHookNow = (m) => hrHook(m, m.s.line, m.s.lift, hrH);
const hrChest = (m) => hrB.copy(hr.cl.position).setY(hr.cl.position.y + RSQ.person * 0.5);
const hrDoor = () => hrA.set(1.75, 0, 0.3).multiplyScalar(hr.kit.g.scale.x).applyQuaternion(hr.kit.g.quaternion).add(hr.kit.g.position);
const HR_ROWS = [
  rsqWayRow({ key: "fly", icon: HR_ICON.fly, pay: HRQ.pay.fly, pts: (m) => hrWay({ x: state.x, y: state.y, z: state.z }, Object.assign(hrStation(m), { y: m.site.top + HRQ.over + 6 }), HRQ.stop) }),
  rsqStationRow({ key: "hover", icon: HR_ICON.hover, gesture: "tap", pay: HRQ.pay.hover, targets: () => RSQ_NONE, cue: () => null, ghost: () => null, frame: () => true, assist() {}, done: (m) => m.on && rsq.camU >= 1 }),
  rsqStationRow(Object.assign({ key: "door", icon: HR_ICON.door, gesture: "tap", pay: HRQ.pay.door, assist(m) { m.s.doorOn = true; }, done: (m) => m.s.doorOn, onDone() { noiseBurstQuiet(); } },
    hrTap("door", hrDoor, HRQ.touchBig), { frame(m, g) { if (mkTap(m.k, g, this.targets(m)) < 0) return false; m.s.doorOn = true; return true; } })),
  rsqStationRow(Object.assign({ key: "lower", icon: HR_ICON.lower, gesture: "drag", pay: HRQ.pay.lower, assist(m, dt) { m.s.line = Math.min(1, m.s.line + dt / HRQ.assist); }, done: (m) => m.s.line >= 1 },
    hrPull(hrHookNow, (m) => [m.s.line, 0], () => [1, 0], (m) => 1 - m.s.line), { frame(m, g, dt) { const a = mkAlongStick(g, hrAxis(m, [0, 0], [1, 0])); if (!a) return false; m.s.line = Math.min(1, m.s.line + dt / HRQ.pull); return true; } })),
  rsqStationRow({ key: "hook", icon: HR_ICON.hook, gesture: "drag", pay: HRQ.pay.hook,
    targets: (m) => [rsqPx(hrHookNow(m), HRQ.touch)],
    cue(m, ts) { return { kind: "to", handle: ts[0], socket: rsqPx(hrHandAt(m), 0), ring: true }; },
    ghost(m) { const a = this.targets(m)[0], b = rsqPx(hrHandAt(m), 0); return { kind: "drag", x: a.x, y: a.y, tx: b.x, ty: b.y }; },
    frame(m, g) {
      if (!g.touch || g.down || !g.dx) return false;
      const a = rsqPx(hrHookNow(m), 0), b = rsqPx(hrHandAt(m), 0), px = b.x - a.x; if (Math.abs(px) < 1) { m.s.off = 0; return true; }
      const was = m.s.off; m.s.off = clamp(m.s.off * (1 - g.dx / px), HRQ.off * 1.1, 0);
      return Math.abs(m.s.off) < Math.abs(was);
    },
    assist(m, dt) { m.s.off = Math.min(0, m.s.off - HRQ.off * dt / HRQ.assist); }, done: (m) => m.s.off > -HRQ.snap, onDone(m) { m.s.snap = true; } }),
  rsqStationRow(Object.assign({ key: "clip", icon: HR_ICON.clip, gesture: "tap", pay: HRQ.pay.clip, assist(m) { m.s.clip = true; }, done: (m) => m.s.clip, onDone(m) { m.s.waveT = 2; synthBlip("square", 1900, 700, 0.06, 0.16, 0); } },
    hrTap("clip", hrChest, HRQ.touchBig), { frame(m, g) { if (mkTap(m.k, g, this.targets(m)) < 0) return false; m.s.clip = true; return true; } })),
  rsqStationRow(Object.assign({ key: "up", icon: HR_ICON.up, gesture: "drag", pay: HRQ.pay.up, assist(m, dt) { m.s.lift = Math.min(1, m.s.lift + dt / HRQ.assist); }, done: (m) => m.s.lift >= 1,
    away(m, dt) { if (!(m.s.lift > 0)) return false; m.s.lift = Math.min(1, m.s.lift + dt / HRQ.reel); return true; } },
    hrPull(hrChest, (m) => [1, m.s.lift], () => [1, 1], (m) => 1 - m.s.lift), { frame(m, g, dt) { const a = mkAlongStick(g, hrAxis(m, [1, 0], [1, 1])); if (!a) return false; m.s.lift = Math.min(1, m.s.lift + dt / HRQ.pull); return true; } })),
  rsqStationRow(Object.assign({ key: "aboard", icon: HR_ICON.aboard, gesture: "tap", pay: HRQ.pay.aboard, assist(m) { m.s.inOn = true; }, done: (m) => m.s.inOn,
    away(m, dt) { if (dt > 0) m.s.inOn = true; return true; } },
    hrTap("aboard", hrDoor, HRQ.touchBig), { frame(m, g) { if (mkTap(m.k, g, this.targets(m)) < 0) return false; m.s.inOn = true; return true; } })),
  rsqWayRow({ key: "home", icon: HR_ICON.home, pay: HRQ.pay.home, enter(m) { m.s.inOn = true; m.s.in = 1; rsqStationOff(m); },
    pts: (m) => hrWay({ x: state.x, y: state.y, z: state.z }, { x: m.site.pad.x, y: m.site.pad.y + HRQ.pad.over, z: m.site.pad.z }, HRQ.pad.stop) }),
  { key: "land", icon: HR_ICON.land, gesture: "tap", pay: HRQ.pay.land,
    targets: (m) => m.gl ? RSQ_NONE : [rsqPx(m.site.pad, RSQ.hoop.touch)], cue: (m, ts) => mkCueTap(m, ts), ghost(m) { return rsqTapGhost(m, this.targets(m)); },
    frame(m, g) { if (g.down && rsq.hit === 0) { hrLand(m); chirp(); return true; } return !!m.gl; },
    assist(m) { if (!m.gl) hrLand(m); },
    done: (m) => (state.phase === "TAXI" || state.phase === "ROLL") && Math.hypot(state.x - m.site.pad.x, state.z - m.site.pad.z) < HRQ.pad.r + 3,
    onDone(m) { m.payShot = true; m.s.beat = 0; m.s.h = state.heading; m.s.x = state.x; m.s.z = state.z; },
    payFrame(m, g, dt) {
      const t = m.k.payT, S = m.s;
      for (const b of HRQ.show) if (S.beat < b[0] && t >= b[0]) { S.beat = b[0]; for (const w of b[1]) hrShow(m, w); }
      if (state.phase === "AIRBORNE" && t > 1) m.k.payT = Math.max(m.k.payT, HRQ.pay.land);   // (off again: it is over)
    } },
];
function noiseBurstQuiet() { synthBlip("triangle", 260, 180, 0.35, 0.16, 0); synthBlip("square", 90, 120, 0.25, 0.05, 0.05); }
function hrHandAt(m) { return hrB.set(m.site.x, m.site.top + HRQ.grab, m.site.z); }
function hrLand(m) {
  const p = hrStation(m), d = Math.hypot(p.x - state.x, p.y - state.y, p.z - state.z);
  if (d > RSQ.glide.far) { hrGo(m.s.padP = m.s.padP || { x: p.x, y: p.y + HRQ.pad.over, z: p.z }); return; }
  rsqGlide(m, p, clamp(d / HRQ.pad.v, HRQ.pad.t[0], HRQ.pad.t[1]), () => { heli.altitude = p.y - 2; heli.vy = -0.5; });
}
function hrShow(m, what) {
  if (what === "fanfare") fanfare(); else if (what === "cheer") cheer(); else if (what === "confetti") confettiBurst();
  else if (what === "rainbow") { if (m.parts.end === "party") { m.s.balls = 0.001; whoosh(); return; } if (m.parts.end === "dogs") { [0, 0.22, 0.6, 0.82].forEach((w, i) => synthBlip("square", 340 + (i % 2) * 60, 190, 0.11, 0.13, w)); return; } m.s.bow = 0.001; [523, 587, 659, 698, 784, 880].forEach((f, i) => synthBlip("triangle", f, f, 0.35, 0.14, i * 0.2)); }
}

// ---- drawn every frame ----------------------------------------------------------------------------------------------------------
// (v294) the helicopter's own side of it: a climb sent on, the door, the arm, the face at the door, the line and its hook. `look`: they may look out,
// once they are in. The hook's place now
function hrKitFrame(m, dt, look) {
  const S = m.s, t = state.gameT, G = hr.kit, live = m === rsq.m, vm = vehicleModel;
  if (hr.climb && live) { if (heli.target || heli.vertical) hr.climb = null; else if (state.y > hr.climb.y - 4) { hr.climb = null; hrSend(); } }
  const shown = live && !m.call && !state.exploding && !!vm && (state.viewChase || rsqShotOn());
  S.door += ((S.doorOn && !(S.in >= 1) ? 1 : 0) - S.door) * (1 - Math.exp(-6 * dt));
  if (S.inOn) S.in = Math.min(1, S.in + dt / HRQ.inT);
  const vis = m.on || S.lift > 0 ? 1 : 0; S.vis += (vis - S.vis) * (1 - Math.exp(-4 * dt)); if (vis && S.vis > 0.98) S.vis = 1;
  // on the helicopter: as its body is posed this frame
  G.g.visible = shown;
  G.g.position.set(state.x, state.y - hrOff(), state.z); G.g.rotation.set(state.pitch * DEG, state.heading, -state.bank * DEG); G.g.scale.setScalar(state.vp.size || 1);
  G.door.position.set(1.78, 0, 0.3 + 1.75 * S.door); G.arm.visible = S.door > 0.05; G.arm.scale.x = Math.max(0.05, S.door);
  const inside = S.in >= 1 && look;
  G.face.visible = G.thumb.visible = inside; G.face.position.set(1.95, 0.16, 0.36); G.thumb.position.set(2.0, 0.02 + 0.06 * Math.sin(t * 7), -0.16);
  // the line and its hook
  const line = shown && S.door > 0.5 && !(S.in > 0);
  G.rope.visible = G.hook.visible = line;
  const h = hrHook(m, S.line * (S.lift > 0 ? 1 : S.vis), S.lift, hrH);
  if (S.snap && S.lift <= 0) S.off *= Math.exp(-8 * dt);
  if (line) { const w = hrWinch(); hrA.subVectors(w, h); G.rope.position.copy(h); G.rope.scale.set(1, hrA.length(), 1); G.rope.quaternion.setFromUnitVectors(rsqV.set(0, 1, 0), hrA.normalize()); G.hook.position.copy(h); G.hook.position.y -= 0.35; }
  return h;
}
function hrFrame(m, dt) {
  const k = m.k, S = m.s, s = m.site, t = state.gameT, live = m === rsq.m, i = live ? k.i : k.rows.length;
  const h = hrKitFrame(m, dt, live && !(k.phase === "pay" && i === k.rows.length - 1 && k.payT > HRQ.out[0]));
  // the climber: on the ledge, on the line, in, or out on the pad
  const c = hr.cl, out = i >= k.rows.length - 1 && (k.phase === "pay" || !live) && S.in >= 1, ot = live ? k.payT : m.k.payT + 9;
  c.userData.belt.visible = S.clip && !out;
  if (state.exploding && S.in > 0) c.visible = false;
  else if (out && ot > HRQ.out[0]) {
    const u = clamp((ot - HRQ.out[0]) / HRQ.out[1], 0, 1), hop = u < 1 ? Math.abs(Math.sin(u * Math.PI * 4)) * 0.7 : Math.abs(Math.sin(t * 5)) * 0.8, a = 2.2 + (HRQ.folk - 2.6 - 2.2) * u;
    c.visible = true; c.scale.setScalar(RSQ.person / 2.55);
    c.position.set(s.pad.x + s.r.x * a + s.f.x * 1.2, s.pad.y + hop, s.pad.z + s.r.z * a + s.f.z * 1.2); c.rotation.y = s.h + (u < 1 ? -Math.PI / 2 : Math.PI + 0.6);
    rsqArms(c, 1, 1, t);
  } else if (S.in >= 1) c.visible = false;
  else {
    c.visible = true; c.rotation.y = s.sh - Math.PI / 2 + 0.35;   // (facing the camera's side)
    const e = smoothstep(0, 1, S.in), sc = RSQ.person / 2.55 * (1 - 0.45 * e);
    if (S.lift > 0) { const w = hrWinch(); c.position.set(h.x, h.y - HRQ.grab, h.z); hrDoor(); c.position.lerp(rsqW.set(hrA.x, hrA.y - 1.1, hrA.z), e); if (S.in <= 0) c.position.addScaledVector(s.sf, (m.parts.surprise === "gust" ? HRQ.mate.sway : 0.12) * Math.sin(t * 2.2) * Math.min(1, S.lift * 5)); }
    else c.position.set(s.x, s.top, s.z);
    c.scale.setScalar(sc);
    S.waveT = Math.max(0, S.waveT - dt);
    const wave = i < 3 || S.waveT > 0; if (S.waveT > 0 && S.lift <= 0) c.position.y += Math.abs(Math.sin(t * 8)) * 0.35;
    rsqArms(c, 1, wave ? 1 : 0.1, t);
  }
  // what went wrong, beside them on the top, on the far side of the shot
  { const w = HRQ.wrong[m.parts.wrong]; rsqV.set(s.x, s.top + w[3], s.z).addScaledVector(s.sr, w[0]).addScaledVector(s.sf, w[1]); rpPut(m.parts.wrong, rsqV.x, rsqV.y, rsqV.z, s.sh - Math.PI / 2 + w[4], w[2]); }
  hrMate(m, S, s, c, out, ot, h, t);
  if (S.bow > 0) {
    S.bow = Math.min(1, S.bow + dt / HRQ.bow.t); const B = hr.bow, n = Math.ceil(S.bow * HRQ.bow.seg) * 36; B.visible = true; B.geometry.setDrawRange(0, n);
    B.position.set(s.pad.x - s.f.x * HRQ.bow.back, s.pad.y - 1, s.pad.z - s.f.z * HRQ.bow.back); B.rotation.y = s.h + Math.PI;
  } else hr.bow.visible = false;
  // the family on the pad: waiting, then jumping for joy
  const joy = out;
  hr.folk.forEach((g, j) => {
    g.visible = i >= 7 && m.parts.end !== "dogs"; if (!g.visible) return;
    const u = (j - 1) * (m.parts.end === "party" ? 2.6 : 1.9);
    g.position.set(s.pad.x + s.r.x * (HRQ.folk + (j === 2 ? -0.8 : 0)) + s.f.x * (u - 0.8), s.pad.y + (joy ? Math.abs(Math.sin(t * 6 + j * 1.1)) * 0.9 : 0), s.pad.z + s.r.z * (HRQ.folk + (j === 2 ? -0.8 : 0)) + s.f.z * (u - 0.8));
    g.rotation.y = s.h + Math.PI / 2 + 0.75 * Math.PI * 0.5; rsqArms(g, 1, 1, t + j);
    // the party's balloons: in their hands, and away up into the sky once they are home
    if (m.parts.end === "party") { const up = S.balls > 0 ? S.balls * S.balls * HRQ.balls.up : 0; if (up < HRQ.balls.top) rpPut("balls:" + j, g.position.x + s.f.x * 0.9 + Math.sin(t * 1.3 + j) * up * 0.05, (up ? s.pad.y : g.position.y) + 1.2 + up, g.position.z + s.f.z * 0.9, t * 0.3 + j, HRQ.balls.k); else rpGet("balls:" + j).visible = false; }
  });
  if (S.balls > 0) S.balls += dt;
  if (m.parts.end === "dogs") { if (i >= 7) rpAnimals("dog", 3, s.pad.x + s.r.x * HRQ.dogs[0], s.pad.y, s.pad.z + s.r.z * HRQ.dogs[0], s.h + Math.PI / 2 + 1.2, joy, HRQ.dogs[1], HRQ.dogs[2]); else for (let j = 0; j < 3; j++) if (rpHeld["dog:" + j]) rpHeld["dog:" + j].visible = false; }
}
// the surprise: on the top beside them, up the line with them, in at the door, and out on the pad
function hrMate(m, S, s, c, out, ot, h, t) {
  const n = m.parts.surprise, Q = HRQ.mate, name = n === "gust" ? "umbrella" : n, g = rpGet(name); g.visible = false;
  if (state.exploding && S.in > 0) return;
  if (out ? !c.visible : S.in >= 1) return;
  const e = out ? 0 : smoothstep(0, 1, S.in), k = Q.k[n] * (1 - 0.45 * e);
  if (n === "gull") {   // on the hook's top as soon as the line is down; at home, on their head
    if (out) { rpPut(name, c.position.x, c.position.y + RSQ.person * 1.12, c.position.z, c.rotation.y, k); return; }
    if (S.clip) { if (S.gullT === undefined) S.gullT = t; const u = clamp((t - S.gullT) / Q.inT, 0, 1), a = 1 - smoothstep(0, 1, u), y = (S.in > 0 ? c.position.y + HRQ.grab : h.y) + 0.35; rpPut(name, h.x + s.sf.x * a * 11, y + a * 7, h.z + s.sf.z * a * 11, s.sh - 0.9 + 0.4 * Math.sin(t * 1.7), k * Q.line); }
    return;
  }
  if (n === "gust") { if (!S.clip) return; const a = Q.gust; g.rotation.order = "YXZ"; rpPut(name, c.position.x + s.sf.x * a[0], c.position.y + a[1], c.position.z + s.sf.z * a[0], t * (S.lift > 0 && !out ? 2.2 : 0.3), k); g.rotation.z = 0.18 * Math.sin(t * 2.4); return; }
  const hang = !out && S.lift > 0, w = Q.goat, hop = out ? Math.abs(Math.sin(t * 6.5)) * 0.9 : hang ? 0 : Math.abs(Math.sin(t * 5)) * 0.3;
  if (out) rpPut(name, c.position.x + s.r.x * w[2] + s.f.x * w[3], s.pad.y + hop, c.position.z + s.r.z * w[2] + s.f.z * w[3], c.rotation.y - 0.5, k);
  else { rpPut(name, c.position.x + s.sf.x * w[0], c.position.y + (hang ? w[1] : hop), c.position.z + s.sf.z * w[0], s.sh - Math.PI / 2 + 0.5, k); if (hang) g.rotation.z = 0.12 * Math.sin(t * 7); }
}
function hrShot(m) {
  const s = m.site, k = state.vp.size || 1, pts = [], P = (x, y, z) => { const v = new THREE.Vector3(x, y, z); pts.push(v); return v; };
  if (m.payShot) {
    const f = HRQ.payCam, b = { x: s.pad.x, y: s.pad.y, z: s.pad.z };
    for (const a of [-3.5, HRQ.folk + 1.5]) for (const y of [0, 6]) P(b.x + s.r.x * a, b.y + y, b.z + s.r.z * a);
    return { fwd: new THREE.Vector3().addScaledVector(s.f, -Math.cos(f[0])).addScaledVector(s.r, -Math.sin(f[0])).setY(-f[1]).normalize(), pts };
  }
  const st = hrStation(m), y0 = st.y - hrOff();
  for (const a of [-5.4 * k, 5.4 * k]) for (const y of [-1, 2.6 * k]) P(st.x + s.sf.x * a, y0 + y, st.z + s.sf.z * a);
  for (const a of [HRQ.off - 1, 2]) P(s.x + s.sf.x * a, s.top - 0.6, s.z + s.sf.z * a);
  return { fwd: new THREE.Vector3().addScaledVector(s.sr, -1).setY(-HRQ.camDown).normalize(), pts };
}

// the place whose turn it is among `sites`: those he can reach and has in front of him. (v292) The radio button's, with none of them in range: the nearest
// within `callFar`; and (v294) not the place its last one was, while there is another as near as that (London, with two missions by turns)
function hrSiteOf(sites, deck, wheres, force, where) {
  const can = {};
  for (const s of sites) {
    if (where && where !== "near" && s.where !== where) continue;
    const d = Math.hypot(s.x - state.x, s.z - state.z), off = Math.abs(wrapPi(Math.atan2(-(s.x - state.x), -(s.z - state.z)) - state.heading)) / DEG;
    if (d < HRQ.call[0] || d > HRQ.call[1] || (can[s.where] && can[s.where].d <= d)) continue;
    if (!force && off > HRQ.ahead && rsq.wait > -HRQ.aheadT) continue;   // ahead of him first; after a while, wherever it is
    can[s.where] = { s, d };
  }
  if (where === "near") { let b = null; for (const q in can) if (!b || can[q].d < b.d) b = can[q]; return b && b.s; }
  const w = deckPeek(deck, wheres, q => !!can[q]), own = w ? can[w].s : null; if (!force || where) return own;
  const been = deckWas(deck, wheres).out.pop(); if (own && w !== been) return own;
  const far = (no) => { let b = null, bd = HRQ.callFar; for (const s of sites) { const d = Math.hypot(s.x - state.x, s.z - state.z); if (d >= HRQ.call[0] && d < bd && s.where !== no) { bd = d; b = s; } } return b; };
  return far(been) || own || far();
}
const HR_DEF = rsqRegister({
  dim: ["heliUpBtn", "heliDownBtn"],
  key: "climber", kind: "heli", rows: HR_ROWS, build: hrBuild, world: hrWorld, hide: hrHide, frame: hrFrame, station: hrStation, shot: hrShot,
  // a call only when he is free: no water in the bucket, no robot going for him, no rescue seat, no race. (A toy on his
  // magnet does not stop a call: he keeps it until he touches the ring; then the magnet lets it down, toyworld.js)
  busy: () => !!toyWorld.held,
  // at a toy yard, or on his way to one: the blocks are his game, and a flare's ring over them would take his taps
  playing: () => toyWorld.yards.some(y => Math.hypot(state.x - y.x, state.z - y.z) < HRQ.toys || (heli.target && Math.hypot(heli.target.x - y.x, heli.target.z - y.z) < TUNE.toyWorld.playground.radius)),
  free: () => !((typeof bucket !== "undefined" && bucket.state !== "empty") || eject.active || (typeof titan !== "undefined" && titan.atk && titan.atk.on) || (typeof raceOn === "function" && raceOn())),
  parts: HR_PARTS, where: HR_WHERE,
  // (v286) the place whose turn it is (deck.js) among those he can reach and has in front of him
  site: (force, where) => hrSiteOf(hr.sites, "climber.where", HR_WHERE, force, where),
  begin(m) { for (const g of Object.values(hr.who)) g.visible = false; hr.cl = hr.who[m.parts.who]; m.s = { balls: 0, gullT: undefined, doorOn: false, door: 0, line: 0, off: HRQ.off, snap: false, clip: false, lift: 0, inOn: false, in: 0, vis: 0, waveT: 0, beat: -1, bow: 0 }; },
  bang(m) { const S = m.s; if (S.lift >= 1 || S.inOn) { S.lift = 1; S.inOn = true; S.in = 1; } else S.lift = 0; hr.goP = hr.tgt = hr.climb = null; },
  flareAt: (m) => ({ x: m.site.x, y: m.site.top + 3, z: m.site.z }),
  go: hrGo, going: hrGoing, steered: hrSteered, still: hrStill, put: hrPut,
  coast(p) { const d = Math.hypot(p.x - state.x, p.z - state.z), k = Math.min(1, RSQ.hoop.coast / Math.max(1, d)); hr.goP = null; hr.climb = null; heli.altitude = p.y; heli.target = { x: state.x + (p.x - state.x) * k, y: p.y, z: state.z + (p.z - state.z) * k }; heli.sky = false; heli.stallBest = undefined; },
  fly(nx, ny) { heliBeginGesture(nx, ny); heliEndGesture(); },
  far: (m) => Math.hypot(m.site.pad.x - state.x, m.site.pad.z - state.z) > HRQ.gone,
});
