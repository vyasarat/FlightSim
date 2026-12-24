"use strict";
// THE TEN ROOFS (v286; the parent, 2026-12-24: "Prove it with a wobbly four-year-old's finger, both iPad ways up: pick ten roofs around
// the city, near and far, and he must reach and land on each one without circling or overshooting"). Ten places to start from and the roof
// he touches from there, 48 to 571 m off, each in his sight; and the finger: it trembles (some 15 px), it slides, it is late.
//   "follow"  it keeps to the roof as the roof moves on the glass;  "hold"  it touches and stays put;  "tap"  one quick touch
// If the ring shows on another roof than the one he means, he lifts and touches again, as anyone does. The old steering, the same finger,
// 60 s a roof: 1 of the 10 in landscape, 1 in portrait. page.evaluate(heroRoofsInstall), then window.__TR.fly(roof, way, seconds, seed).
const ROOFS = [
  [-166.4, 62.15, 4405, -1, 0, -208.6, 55.45, 4381.5],
  [-697.4, 67.58, 4208.5, -1, 0, -751.6, 38.32, 4249.5],
  [-493.4, 67.99, 3812.5, -1, 0, -588, 57.65, 3803.6],
  [-221.74, 124.88, 4199.2, 0, 1, -256.6, 76.12, 4339],
  [-601.4, 81.13, 4383, -1, 0, -798, 18.13, 4372.6],
  [-565.4, 69.3, 4142.5, -1, 0, -802.4, 34.34, 4117.5],
  [-385.4, 56.78, 4208.5, -1, 0, -697.5, 61.48, 4133.6],
  [-670.5, 74.71, 4265.6, 0, -1, -634.6, 72.61, 3878.5],
  [-445.5, 74.14, 4397.6, 0, -1, -355.11, 122.39, 4001.2],
  [-904.6, 37.85, 4051.5, 1, 0, -354.28, 132.55, 4205],
];
function heroRoofsInstall() {
  const T = {}, v = new THREE.Vector3(); let seed = 1; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  T.frame = (dt) => { window.__lp.update(dt); camera.updateMatrixWorld(true); };
  T.at = (p) => { const r = v.set(p.x, p.y - HE.height / 2 + 0.3, p.z).project(camera); return { x: r.x, y: r.y, z: r.z }; };
  T.put = (s) => { state.touching = false; state.touchIsPoint = false; hePutOn({ x: s[0], y: s[1], z: s[2], nx: s[3], nz: s[4], open: true }, true); if ("goal" in he) { he.goal = null; he.down = false; } he.line.on = false; he.line.back = 0; he.flip = 0; he.held = he.wasHeld = false; he.cam = null; for (let i = 0; i < 40; i++) T.frame(1 / 60); };
  // on that roof: the same flat top, or within 14 m of the spot at its height
  T.on = (x, y, z, t) => Math.abs(y - t.y) < 3 && (Math.hypot(x - t.x, z - t.z) < 14 || he.grid.boxes.some(b => Math.abs(b.y1 - (t.y - HE.height / 2)) < 1 && [[x, z], [t.x, t.z]].every(q => Math.abs(q[0] - b.x) < b.hw + 1 && Math.abs(q[1] - b.z) < b.hd + 1)));
  // a four-year-old's finger: it trembles, it slides, it is late. way "follow": keeps to the roof as the roof moves on the glass, lifts over it (old: that is how one lands);
  // "hold": touches it and holds; "tap": a quick touch
  T.fly = (q, way, max, sd, trace) => { seed = sd || 7; T.put(q); const t = { x: q[5], y: q[6], z: q[7] }, D0 = Math.hypot(t.x - he.x, t.z - he.z), W = innerWidth / 2, H = innerHeight / 2;
    const r = { d: Math.round(D0), t: -1, path: 0, turn: 0, over: 0, touches: 0, wrong: 0, bang: 0, in: 0, top: 0 }; const b0 = flags.exploded || 0;
    let f = null, wait = 0.35, dx = 0, dy = 0, vx = 0, vy = 0, near = false, hold = 0, ph = rnd() * 9, px = he.x, pz = he.z, ps = he.psi, still = 0, lastTouch = 0;
    for (let i = 0; i < max * 60; i++) {
      const s = i / 60, a = T.at(t), d = Math.hypot(t.x - he.x, t.z - he.z);
      let gx = a.x, gy = a.y; if (a.z >= 1) { gx = -gx; gy = -gy; } if (a.z >= 1 || Math.abs(gx) > 0.85 || Math.abs(gy) > 0.85) { const k = 0.85 / Math.max(Math.abs(gx), Math.abs(gy), 1e-3); gx *= k; gy *= k; }
      if (wait > 0) { wait -= 1 / 60; f = null; }
      else if (!f && way === "tap" && r.touches && (he.mode !== "stand" || T.on(he.x, he.y, he.z, t)) && !(s - lastTouch > 1 && a.z < 1 && Math.abs(a.x) < 0.85 && Math.abs(a.y) < 0.85 && he.goal && !he.goal.done && !T.on(he.goal.x, he.goal.y, he.goal.z, t))) f = null;
      else if (!f) { f = { x: gx, y: gy }; dx = dy = 0; r.touches++; hold = 0; lastTouch = s; }
      if (f) { hold += 1 / 60;
        if (way === "follow") { const k = Math.min(1, 1 / 60 / 0.35); f.x += (gx - f.x) * k; f.y += (gy - f.y) * k; }
        vx += (rnd() - 0.5) * 9; vy += (rnd() - 0.5) * 9; vx *= 0.97; vy *= 0.97; dx = Math.max(-26, Math.min(26, dx + vx / 60)); dy = Math.max(-26, Math.min(26, dy + vy / 60));
        const wx = 11 * Math.sin(s * 10.7 + ph) + 5 * Math.sin(s * 19 + ph * 2) + dx, wy = 10 * Math.sin(s * 9.1 + ph * 3) + 5 * Math.sin(s * 22 + ph) + dy;
        if (f) state.touching = true; state.touchIsPoint = true; state.touchNX = Math.max(-0.99, Math.min(0.99, f.x + wx / W)); state.touchNY = Math.max(-0.99, Math.min(0.99, f.y + wy / H));
        if (way === "follow" && d < 42 && he.y > t.y - 6) { wait = 999; }
        if (way === "tap" && hold > 0.18) { f = null; wait = 0.3; }
        // (new steering: he sees the ring on another roof than the one he means, lifts and touches again)
        if (way !== "tap" && hold > 0.7 && he.goal && !he.goal.done && typeof hePick === "function" && he.goal.p) { const g = T.at(he.goal), gx2 = g.x, gy2 = g.y, b = T.at(t); if (b.z < 1 && Math.abs(b.x) < 0.9 && Math.abs(b.y) < 0.9 && !T.on(he.goal.x, he.goal.y, he.goal.z, t) && Math.hypot((gx2 - b.x) * W, (gy2 - b.y) * H) > 40) { f = null; wait = 0.3; } }
      } else { state.touching = false; state.touchIsPoint = false; }
      T.frame(1 / 60);
      const m = Math.hypot(he.x - px, he.z - pz); r.path += m; px = he.x; pz = he.z; r.turn += Math.abs(wrapPi(he.psi - ps)); ps = he.psi; r.top = Math.max(r.top, state.speed);
      if (heHit(he.x, he.y, he.z, he.mode === "stand" || he.mode === "leg" ? 0.5 : 0.9)) r.in++;
      if (d < 15) near = true; if (near) r.over = Math.max(r.over, d);
      if (trace && i % trace === 0) (r.trace = r.trace || []).push([+s.toFixed(1), he.mode, he.x | 0, he.y | 0, he.z | 0, d | 0, +state.speed.toFixed(0)]);
      still = he.mode === "stand" ? still + 1 : 0;
      if (still === 6 && s > 0.8) { if (T.on(he.x, he.y, he.z, t)) { r.t = +(s - 0.1).toFixed(1); break; } r.wrong++; }
      if (still > 6 && still % 40 === 0 && s - lastTouch > 1 && !T.on(he.x, he.y, he.z, t)) { f = null; wait = 0.35; still = 1; }
    }
    state.touching = false; state.touchIsPoint = false; r.ratio = +(r.path / D0).toFixed(2); r.turn = Math.round(r.turn * 57.3); r.path = Math.round(r.path); r.over = Math.round(r.over); r.top = Math.round(r.top); r.bang = (flags.exploded || 0) - b0; r.end = [he.mode, he.x | 0, he.y | 0, he.z | 0]; return r; };
  window.__TR = T;
}
module.exports = { ROOFS, heroRoofsInstall };
