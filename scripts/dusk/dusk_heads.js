"use strict";
// DK14 -- EVERY HEAD THAT FACES HIM SHOWS ITS LAMP, AND GO IS AS EASY TO SEE AS STOP (v266; part of
// scripts/dusk_checks.js). The parent, 2026-12-15, on v265's seat picture: "the green lamp is a tiny dot, far smaller
// than the red disc, and the right-hand head looks fully dark where today's game shows a large green glow. Green and
// amber must be the same size and brightness as red: a full lamp-sized disc, saturated, and every head that faces him
// shows its lit lamp ... check each head in the frame, not just the nearest."
//
// From the driving seat at the stop line and one block back, each orientation, every junction held on each phase in
// turn (so every head shows green, amber and red in its turn). The frame is drawn three times: as it is, without the
// signals' discs (what differs by 60 is a lamp's lit pixels), and with the discs drawn over everything (a lamp lit
// there and not in the frame is behind something: not counted). For EVERY lit lamp in the frame within `REACH` m whose
// lens face he can see (the face's normal toward him by more than EDGE; less is edge-on):
//   - it has lit pixels: no head with a visible lens face is dark;
//   - RED is a full disc: its lit pixels over the pixels a lamp-sized disc has there (its size by distance, narrowed as
//     the lens itself is seen narrowed) are at least 0.8 of the same share on the head that faces him squarest;
//   - GREEN and AMBER on that same head: at least 0.8 of red's lit pixels, and their mean brightness and saturation
//     (of the brighter half of the lit pixels: the disc, not its soft rim) within 10 % of red's;
// (landscape at the stop line has three such heads in frame -- his own and the cross street's two; the others one)
// and a lamp seen from behind draws nothing.
const REACH = 200, EDGE = 0.2;   // EDGE: the lens face's normal toward him by less than this (under 12 degrees off its plane) is edge-on
function dk14Heads(view, REACH, EDGE) {
  const L = window.__lp, st = L.state, out = { view, heads: {}, behind: 0, hidden: 0 };
  duskView(view); duskSettle();
  const K = TUNE.dusk.signal, v = new THREE.Vector3();
  const hsv = (r, g, b) => { const mx = Math.max(r, g, b), mn = Math.min(r, g, b); return [mx ? (mx - mn) / mx : 0, mx]; };
  const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (const ph of ["mainGreen", "crossGreen", "mainAmber", "crossAmber", "allRedA"]) {
    for (let i = 0; i < lights.junctions.length; i++) ltForce(i, ph);
    for (const j of lights.junctions) j.blink = 0.15;
    dkPump(2); duskSettle();
    const A = lookDrawRead(), a = A.px, W = A.W, H = A.H, d = lookAtmo.sigDisc;
    if (!d || !d.m.visible) { out.err = "no disc drawn"; return out; }
    let b, c;
    { const keep = d.m.position.y; d.m.position.y = -1e6; d.m.updateMatrixWorld(true); try { b = lookDrawRead().px; } finally { d.m.position.y = keep; d.m.updateMatrixWorld(true); } }   // (away, not hidden: the frame's own update sets its visibility and its alpha)
    d.m.material.depthTest = false; try { c = lookDrawRead().px; } finally { d.m.material.depthTest = true; }
    { let t = 0, x0 = W, x1 = 0, y0 = H, y1 = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const q = (y * W + x) * 4; if (Math.abs(a[q] - b[q]) + Math.abs(a[q + 1] - b[q + 1]) + Math.abs(a[q + 2] - b[q + 2]) > 60) { t++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } } (out.dbg = out.dbg || []).push([ph, t, x0, x1, y0, y1, W, H]); }
    const P = d.m.geometry.attributes.position.array, N = d.m.geometry.attributes.aN.array, n = d.n, g = d.m.parent.getWorldPosition(new THREE.Vector3()), U = d.m.material.uniforms;
    const pr = camera.projectionMatrix.elements[5];
    for (let k = 0; k < 3; k++) for (let i = 0; i < n; i++) {
      const o = (k * n + i) * 3; if (P[o + 1] < -9000) continue;
      const wx = P[o] + g.x, wy = P[o + 1] + g.y, wz = P[o + 2] + g.z, nx = N[(k * n + i) * 2], nz = N[(k * n + i) * 2 + 1];
      const dist = Math.hypot(wx - camera.position.x, wy - camera.position.y, wz - camera.position.z); if (dist > REACH) continue;
      const hl = Math.hypot(camera.position.x - wx, camera.position.z - wz) || 1, dot = nx * nx + nz * nz < 0.5 ? 1 : ((camera.position.x - wx) * nx + (camera.position.z - wz) * nz) / hl;
      v.set(wx, wy, wz).applyMatrix4(camera.matrixWorldInverse); const vz = -v.z; if (vz < 1) continue;
      v.applyMatrix4(camera.projectionMatrix); if (Math.abs(v.x) > 0.97 || Math.abs(v.y) > 0.97) continue;
      const sx = (v.x + 1) / 2 * W, sy = (v.y + 1) / 2 * H;
      const size = Math.max(U.uSize.value * pr * U.uH.value * 0.5 / vz, U.uH.value * U.uMin.value * (1 - smooth(U.uFar.value.x, U.uFar.value.y, dist)));
      const R = Math.ceil(size / 2) + 2, narrow = K.oblique ? Math.max(K.oblique, smooth(K.obliqueBy[0], K.obliqueBy[1], dot)) : 1;
      let lit = 0, over = 0, sS = 0, sV = 0; const px = [];
      for (let y = Math.max(0, Math.floor(sy - R)); y <= Math.min(H - 1, Math.ceil(sy + R)); y++) for (let x = Math.max(0, Math.floor(sx - R)); x <= Math.min(W - 1, Math.ceil(sx + R)); x++) {
        const q = (y * W + x) * 4;
        if (Math.abs(c[q] - b[q]) + Math.abs(c[q + 1] - b[q + 1]) + Math.abs(c[q + 2] - b[q + 2]) > 60) over++;
        if (Math.abs(a[q] - b[q]) + Math.abs(a[q + 1] - b[q + 1]) + Math.abs(a[q + 2] - b[q + 2]) > 60) { lit++; px.push(hsv(a[q], a[q + 1], a[q + 2])); }
      }
      if (dot < -EDGE) { out.behind += lit; continue; }
      if (dot <= EDGE) continue;                          // edge-on
      if (over > 0 && lit < 0.9 * over) { out.hidden++; continue; }   // behind something in the frame
      let hi = -1, hd = 9; (lights.heads || []).forEach((h, q) => { const e = Math.hypot(h.x - wx, h.z - wz) + (Math.abs(h.y - wy) > h.h ? 99 : 0); if (e < hd) { hd = e; hi = q; } });
      const key = hi >= 0 ? "h" + hi : "l" + Math.round(wx) + "_" + Math.round(wz), col = ["red", "amber", "green"][k];
      const rec = out.heads[key] || (out.heads[key] = { dist: Math.round(dist), dot: +dot.toFixed(2), at: [Math.round(sx), Math.round(H - sy)] });
      px.sort((x, y) => y[1] - x[1]); const half = px.slice(0, Math.ceil(px.length / 2)); for (const p of half) { sS += p[0]; sV += p[1]; }   // (brightness and saturation: of the brighter half, the disc itself and not its soft rim)
      const e = { n: lit, exp: Math.round(Math.PI * (size / 2 * K.edge) * (size / 2 * K.edge) * narrow), s: lit ? +(sS / half.length).toFixed(3) : 0, v: lit ? Math.round(sV / half.length) : 0 };
      if (!rec[col] || e.n < rec[col].n) rec[col] = e;   // (two phases can show the same colour: the worse)
    }
  }
  out.frameErrors = L.frameErrors || 0;
  return out;
}

module.exports = async function duskHeads({ newPage, check, beat, open, J, fast }) {
  const table = {};
  for (const [W, H, tag] of fast ? [[1024, 768, "landscape"]] : [[1024, 768, "landscape"], [820, 1180, "upright"]]) {
    const r = await open(newPage, W, H);
    for (const view of ["seat", "seatFar"]) {
      const o = await r.page.evaluate(([v, a, b]) => dk14Heads(v, a, b), [view, REACH, EDGE]);
      const heads = Object.entries(o.heads || {}), bad = [];
      const q = e => e && e.exp ? e.n / e.exp : 0;
      const ref = heads.filter(([, h]) => h.red).sort((x, y) => y[1].dot - x[1].dot || x[1].dist - y[1].dist)[0];
      for (const [k, h] of heads) {
        for (const c of ["red", "amber", "green"]) if (h[c] && h[c].n === 0) bad.push([k, c, "dark"]);
        if (h.red && ref && q(h.red) < 0.8 * q(ref[1].red)) bad.push([k, "red", "small", +q(h.red).toFixed(2), +q(ref[1].red).toFixed(2)]);
        for (const c of ["amber", "green"]) if (h[c] && h.red && h.red.n) {
          if (h[c].n < 0.8 * h.red.n) bad.push([k, c, "smaller than red", h[c].n, h.red.n]);
          if (Math.abs(h[c].v - h.red.v) > 0.1 * h.red.v) bad.push([k, c, "brightness", h[c].v, h.red.v]);
          if (Math.abs(h[c].s - h.red.s) > 0.1 * h.red.s) bad.push([k, c, "saturation", h[c].s, h.red.s]);
        }
      }
      table[tag + " " + view] = heads.map(([k, h]) => `${k} at ${h.at} ${h.dist} m facing ${h.dot}: red ${h.red ? h.red.n : "-"} amber ${h.amber ? h.amber.n : "-"} green ${h.green ? h.green.n : "-"}`);
      check(`DK14 ${tag} ${view}: every head in the frame within ${REACH} m whose lens face he can see shows its lit lamp -- red a full lamp-sized disc on each (at least 0.8 of the share of its disc the squarest head's red fills), green and amber at least 0.8 of red's lit pixels on the same head with brightness and saturation within 10 % of red's, no such head dark; a lamp seen from behind draws nothing`,
        !o.err && heads.filter(([, h]) => h.red && h.green && h.amber).length >= (tag === "landscape" && view === "seat" ? 3 : 1) && bad.length === 0 && o.behind === 0 && o.frameErrors === 0, J({ err: o.err, heads: heads.length, bad: bad.slice(0, 8), behind: o.behind, hidden: o.hidden }));
    }
    await r.ctx.close();
    beat("DK14 " + tag);
  }
  console.log("INFO  DK14 heads [lit pixels per head and colour]: " + JSON.stringify(table));
};
module.exports.pageFns = [dk14Heads];
