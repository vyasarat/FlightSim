"use strict";
// THE DRAG-A-THING-INTO-ITS-SHAPE STEPS (v252; the parent, 2026-12-13, after he played all five voiced missions: "the
// drag-into-its-shape steps are janky: sometimes he can't see where the thing goes, and sometimes the shape doesn't match
// the thing"). Every drag step of every act whose cue is a drag TO a place (missionkit.js's "to" cue: a handle on the
// thing, its destination drawn where it goes), found from the registry's rows themselves (a new one is walked the moment
// it is added; one this module has no seat for FAILS), at the moment it starts -- staged to it, its camera come, as he
// first sees it -- on the iPad both ways (1024x768, 820x1180), from the seat and in chase, each of its things in turn:
//   DS1  SEEN: the thing (its mesh, projected whole) and its destination (the outline the kit draws, read from the live
//        page) are both inside the screen less `kit.reach.margin`, and touch no button, no picture of the strip or its
//        band, not the dials, not the cockpit's frame -- the control rects read from the live DOM (touch_reach's own).
//   DS2  ITS OWN SHAPE: the destination's outline as drawn (the kit's socket, read back from the page) against the thing
//        itself rasterized at the pose it will sit in once dropped (this module's own reading of each act's seat: the
//        position, the turn and the size the act draws it with once it is in) -- the two shapes' IoU, the ratio of their
//        areas, and the angle of their long axes (where they have one) -- and the act's own drawn shape in the world (the
//        dock's shapes on the rack, the telescope's sockets, the rescue's plug sockets) against the thing the same way.
//   DS3  PLANTED: an outline drawn at the wrong size (x1.35), at the wrong angle (a long thing's, turned 35 degrees), or of another shape
//        (a triangle; a round disc, v251's sockets, where the thing is not round; at the same area) IS caught; a target off the screen
//        or under the house button IS caught.
//   DS4  every act registered has its drag-to steps walked here (none without a seat), and every walk finished.
//   DS5  (v252 r2, the review: "the marked place must be the place") THE DROP: each thing carried by a real finger drag
//        (the page's touches, from its handle) and let go ON its drawn outline -- at the outline's middle, and at its edge
//        (most of the way out to its farthest point, inside the outline) -- GOES IN; let go off it by a planted offset
//        (past the outline by 2.5 touch radii) it does NOT; and the ghost hand's drag and the cue's socket end on the
//        outline (inside it, or within 8 px of its middle).
// Renders: scripts/drag_shape_renders.js (each step's start, as he first sees it, painted for real).
const fs = require("fs");
const path = require("path");
const { satSetup } = require("./shuttle_sat_checks.js");
const { shmInstall } = require("./shuttle_mission_checks.js");
const { daInstall } = require("./shuttle_dock_checks.js");
const { teInstall } = require("./shuttle_tele_checks.js");
const { rsInstall } = require("./shuttle_rescue_checks.js");
const { jrInstall } = require("./shuttle_ride_checks.js");
const { trInstall } = require("./touch_reach_checks.js");

// the law (DS2), on the numbers measured -- node-side so the planted ones are judged by the same code
// (`px`: the thing at its seat at least this big, the square root of its area -- the acts' own floors for what he drags
// are 26-28 px across, a disc that wide is 23-25 px by this measure; `iou` 0.75: on a tool's 5 px handle one px of edge is a fifth)
// `fill`: how much of its tightest box (at any turn) each fills -- a ball's disc 0.79, a box's square 1.0, a pyramid's
// triangle 0.5 -- the two within this (a ball's disc and a box's square of one area overlap by 0.9: IoU alone passes them)
const LAW = { iou: 0.75, area: [0.8, 1.25], angle: 12, elong: 1.25, iou3d: 0.8, area3d: [0.8, 1.25], px: 24, fill: 0.1 };
function judgeShape(s, three) {
  if (!s) return ["no measurement"];
  const bad = [], L = LAW, A = three ? L.area3d : L.area;
  if (!(s.thingPx >= L.px)) bad.push(`the thing ${s.thingPx} px at its seat: too small to see`);
  if (!(s.iou >= (three ? L.iou3d : L.iou))) bad.push(`shape: IoU ${s.iou}`);
  if (!(s.area >= A[0] && s.area <= A[1])) bad.push(`size: area x${s.area}`);
  if (s.eThing >= L.elong && s.eOut >= L.elong && !(s.dAng <= L.angle)) bad.push(`angle: ${s.dAng} deg apart`);
  if (s.eThing >= L.elong && s.eOut < 1.08) bad.push(`angle: the thing is long (x${s.eThing}), the outline round`);
  if (!(Math.abs(s.fThing - s.fOut) <= L.fill)) bad.push(`shape: fills ${s.fOut} of its box, the thing ${s.fThing}`);
  return bad;
}

// ---- in the page ----------------------------------------------------------------------------------------------------
function dsInstall() {
  if (window.__dsH) return;
  const L = window.__lp, T = window.__trH;
  const V = () => new THREE.Vector3(), Qn = () => new THREE.Quaternion();
  const a = V(), b = V(), c = V(), q = Qn(), q2 = Qn(), zA = new THREE.Vector3(0, 0, 1), xA = new THREE.Vector3(1, 0, 0), one = new THREE.Vector3(1, 1, 1);
  const B = () => shm.built;
  const M4 = (P, Q, S) => new THREE.Matrix4().compose(P, Q, S);
  const s1 = () => new THREE.Vector3(1, 1, 1).multiplyScalar(shScale());
  // each drag-to step this module knows: `things` how many, `next` the one the cue is on, `obj` its mesh, `seat` the world
  // matrix it is drawn with once it is in (this module's reading of the act's helpers: where it goes, turned and sized as
  // drawn there), `put` it in (the harness's staging, to walk to the next), `shape3d` the act's own shape in the world
  const STEPS = {
    "satellite.reach": { place: true },   // (the arm's hand onto the satellite's pin: a place, not a shape -- DS1 only)
    "dock.bags": { things: 3, next: m => m.bagHeld >= 0 ? m.bagHeld : shmDockBagNext(m), obj: (i) => B().dock.bags[i],
      seat: (m, i) => M4(shmStW(m, shmDockSlotBag(i, a), b).clone(), m.camQ, s1()),
      put: (m, i) => { shmDockSlotBag(i, m.bagP[i]); m.bagIn[i] = true; m.bagSnap[i] = null; },
      shape3d: (i) => { const o = B().dock.slots[i]; return { obj: o, geo: o.geometry, ax: 0 }; } },
    "telescope.gyros": { things: 3, next: m => m.gyHeld >= 0 ? m.gyHeld : shmTelGyNext(m), obj: (i) => B().telescope.gyros[i],
      seat: (m, i) => { const t = B().telescope.tel; t.updateWorldMatrix(true, false); return t.matrixWorld.clone().multiply(M4(shmTelSockL(i, a), q.identity(), one)); },
      put: (m, i) => { shmTelGyIn(i, m.gyP[i]); m.gyIn[i] = true; m.gySnap[i] = null; },
      shape3d: (i) => { const T0 = B().telescope; return T0.mainGeo && T0.mainMap && T0.mainMap["sock" + i] ? { geo: T0.mainGeo, range: T0.mainMap["sock" + i], obj: T0.main, ax: 0 } : null; } },
    "rescue.debris": { things: 1, next: () => 0, obj: () => B().rescue.debris,
      seat: (m) => M4(shmShipW(shmResBagAt(m, a), b).clone(), sh.Q, s1()), put: () => {} },
    "rescue.plugs": { things: 3, next: m => m.plHeld >= 0 ? m.plHeld : shmResPlugNext(m), obj: (i) => B().rescue.plugs[i],
      seat: (m, i) => M4(shmResW(m, shmResSatL(m, shmResPlugInL(i, a), c), b).clone(), shmResFrameQ(m, q).clone().multiply(m.satQ), s1()),
      put: (m, i) => { shmResSatL(m, shmResPlugInL(i, a), m.plP[i]); m.plIn[i] = true; m.plSnap[i] = null; },
      shape3d: (i) => { const R0 = B().rescue, g = R0.satBody && R0.satBody.geometry, rg = g && g.userData.ranges && (R0.satSock ? g.userData.ranges[R0.satSock[i]] : g.userData.ranges[9 + i]); return rg ? { geo: g, range: rg, obj: R0.satBody, ax: 1 } : null; } },
    "rescue.patch": { things: 1, next: () => 0, obj: () => B().rescue.patch,
      seat: (m) => M4(shmResW(m, shmResPatchApp(m, a), b).clone(), shmResFrameQ(m, q).clone().multiply(m.satQ), s1()), put: () => {} },
    "rescue.carry": { choice: "boost", things: 1, next: () => 0, obj: () => B().rescue.booster,
      seat: (m) => M4(shmResW(m, shmResBoostSockApp(m, a), b).clone(), shmResFrameQ(m, q).clone().multiply(m.satQ), s1()), put: () => {} },
    "jetride.tools": { things: 3, next: m => m.tlHeld >= 0 ? m.tlHeld : shmJetToolNext(m), obj: (i) => B().jetride.tools[i],
      seat: (m, i) => M4(shmShipW(shmJetSlot(i, a), b).clone(), sh.Q.clone(), s1()),   // (v252: standing up in the box)
      put: (m, i) => { shmJetSlot(i, m.tlP[i]); m.tlIn[i] = true; m.tlSnap[i] = null; } },
  };
  // DS5: each step's thing's place, its in and its snap (the act's own fields)
  const FIELDS = { "dock.bags": ["bagP", "bagIn", "bagSnap", 1], "telescope.gyros": ["gyP", "gyIn", "gySnap", 1], "rescue.debris": ["deP", "deIn", "deSnap", 0],
    "rescue.plugs": ["plP", "plIn", "plSnap", 1], "rescue.patch": ["paP", "paIn", "paSnap", 0], "rescue.carry": ["bP", "bIn", "bSnap", 0], "jetride.tools": ["tlP", "tlIn", "tlSnap", 1] };
  const fget = (m, F, k, j) => F[3] ? m[F[k]][j] : m[F[k]];
  const fset = (m, F, k, j, v) => { if (F[3]) m[F[k]][j] = v; else m[F[k]] = v; };
  const ROWS = { satellite: () => shmSatRows, dock: () => shmDockRows, telescope: () => shmTelRows, rescue: () => shmResRows, jetride: () => shmJetRows };
  const STAGE = { satellite: (n) => shmSatStage(n, 0), dock: (n) => shmDockStage(n), telescope: (n) => shmTelStage(n), rescue: (n, ch) => shmResStage(n, ch), jetride: (n) => shmJetStage(n) };
  const px = (v) => ({ x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight, z: v.z });
  // the triangles of a geometry (or the index range [start, count] of one) drawn with matrix `M`, in px
  function tris(geo, M, range) {
    const pa = geo.attributes.position, idx = geo.index, out = [], v = V();
    const n = idx ? idx.count : pa.count, i0 = range ? range[0] : 0, i1 = range ? Math.min(n, range[0] + range[1]) : n;
    camera.updateMatrixWorld(); camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
    const P = (k) => { v.fromBufferAttribute(pa, idx ? idx.getX(k) : k).applyMatrix4(M).project(camera); return px(v); };
    for (let k = i0; k + 2 < i1; k += 3) { const t = [P(k), P(k + 1), P(k + 2)]; if (t.every(p => p.z < 1)) out.push(t); }
    return out;
  }
  // the outline the kit draws for the destination now, as a polygon (px) -- read from the page: the socket's shape path
  // (v252) or, without one, its circle
  function outline() {
    const g = document.getElementById("mkCueTo");
    if (!g || g.classList.contains("mkHidden")) return null;
    const sh_ = g.querySelector(".shape");
    if (sh_ && sh_.style.display !== "none" && sh_.getAttribute("d")) {
      const nums = sh_.getAttribute("d").match(/-?\d+(\.\d+)?/g).map(Number), P = [];
      for (let i = 0; i + 1 < nums.length; i += 2) P.push({ x: nums[i], y: nums[i + 1] });
      return { kind: "shape", P };
    }
    const s = g.querySelector(".socket"); if (!s || s.style.display === "none") return null;
    const cx = +s.getAttribute("cx"), cy = +s.getAttribute("cy"), r = +s.getAttribute("r"), P = [];
    for (let i = 0; i < 48; i++) P.push({ x: cx + r * Math.cos(i / 48 * 2 * Math.PI), y: cy + r * Math.sin(i / 48 * 2 * Math.PI) });
    return { kind: "circle", P };
  }
  // two shapes on one grid: a set of triangles (the thing) and a polygon or a second set of triangles (the outline)
  const rnd = (p) => ({ x: Math.round(p.x), y: Math.round(p.y) });
  function inPoly(P, x, y) { let c2 = false; for (let i = 0, k = P.length - 1; i < P.length; k = i++) if ((P[i].y > y) !== (P[k].y > y) && x < (P[k].x - P[i].x) * (y - P[i].y) / (P[k].y - P[i].y) + P[i].x) c2 = !c2; return c2; }
  // a polygon's middle: its area's centroid (its points' mean where it has no area)
  function polyMid(P) {
    let A = 0, x = 0, y = 0;
    for (let i = 0, k = P.length - 1; i < P.length; k = i++) { const cr = P[k].x * P[i].y - P[i].x * P[k].y; A += cr; x += (P[k].x + P[i].x) * cr; y += (P[k].y + P[i].y) * cr; }
    if (Math.abs(A) < 1e-6) { x = 0; y = 0; for (const p of P) { x += p.x; y += p.y; } return { x: x / P.length, y: y / P.length }; }
    return { x: x / (3 * A), y: y / (3 * A) };
  }
  function boxOfPts(pts) { const bx = { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 }; for (const p of pts) { bx.x0 = Math.min(bx.x0, p.x); bx.y0 = Math.min(bx.y0, p.y); bx.x1 = Math.max(bx.x1, p.x); bx.y1 = Math.max(bx.y1, p.y); } return bx; }
  function rasterTris(T3, G) {
    const m = new Uint8Array(G.w * G.h);
    for (const t of T3) {
      const [p, r, s] = t, x0 = Math.max(0, Math.floor((Math.min(p.x, r.x, s.x) - G.x0) / G.c)), x1 = Math.min(G.w - 1, Math.ceil((Math.max(p.x, r.x, s.x) - G.x0) / G.c));
      const y0 = Math.max(0, Math.floor((Math.min(p.y, r.y, s.y) - G.y0) / G.c)), y1 = Math.min(G.h - 1, Math.ceil((Math.max(p.y, r.y, s.y) - G.y0) / G.c));
      const d = (r.x - p.x) * (s.y - p.y) - (r.y - p.y) * (s.x - p.x); if (Math.abs(d) < 1e-9) continue;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const X = G.x0 + (x + 0.5) * G.c, Y = G.y0 + (y + 0.5) * G.c;
        const w0 = ((r.x - X) * (s.y - Y) - (r.y - Y) * (s.x - X)) / d, w1 = ((s.x - X) * (p.y - Y) - (s.y - Y) * (p.x - X)) / d, w2 = 1 - w0 - w1;
        if (w0 >= 0 && w1 >= 0 && w2 >= 0) m[y * G.w + x] = 1;
      }
    }
    return m;
  }
  function rasterPoly(P, G) {
    const m = new Uint8Array(G.w * G.h);
    for (let y = 0; y < G.h; y++) {
      const Y = G.y0 + (y + 0.5) * G.c, xs = [];
      for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const A = P[i], C = P[j]; if ((A.y > Y) !== (C.y > Y)) xs.push(A.x + (Y - A.y) / (C.y - A.y) * (C.x - A.x)); }
      xs.sort((u, w) => u - w);
      for (let k = 0; k + 1 < xs.length; k += 2) { const a0 = Math.max(0, Math.ceil((xs[k] - G.x0) / G.c - 0.5)), a1 = Math.min(G.w - 1, Math.floor((xs[k + 1] - G.x0) / G.c - 0.5)); for (let x = a0; x <= a1; x++) m[y * G.w + x] = 1; }
    }
    return m;
  }
  // a mask's area (px^2), middle, long axis's angle (deg) and elongation
  function moments(m, G) {
    let n = 0, sx = 0, sy = 0;
    for (let y = 0; y < G.h; y++) for (let x = 0; x < G.w; x++) if (m[y * G.w + x]) { n++; sx += x; sy += y; }
    if (!n) return { area: 0, cx: 0, cy: 0, ang: 0, e: 1, fill: 0 };
    const mx = sx / n, my = sy / n; let xx = 0, yy = 0, xy = 0;
    for (let y = 0; y < G.h; y++) for (let x = 0; x < G.w; x++) if (m[y * G.w + x]) { const dx = x - mx, dy = y - my; xx += dx * dx; yy += dy * dy; xy += dx * dy; }
    xx /= n; yy /= n; xy /= n;
    const tr = xx + yy, det = xx * yy - xy * xy, l1 = tr / 2 + Math.sqrt(Math.max(0, tr * tr / 4 - det)), l2 = tr / 2 - Math.sqrt(Math.max(0, tr * tr / 4 - det));
    // the tightest box at any turn (5 degree steps): the share of it the shape fills
    let best = 1e18;
    for (let k = 0; k < 90; k += 5) {
      const cs = Math.cos(k * Math.PI / 180), sn = Math.sin(k * Math.PI / 180); let u0 = 1e9, u1 = -1e9, w0 = 1e9, w1 = -1e9;
      for (let y = 0; y < G.h; y++) for (let x = 0; x < G.w; x++) if (m[y * G.w + x]) { const u = x * cs + y * sn, w = -x * sn + y * cs; if (u < u0) u0 = u; if (u > u1) u1 = u; if (w < w0) w0 = w; if (w > w1) w1 = w; }
      best = Math.min(best, (u1 - u0 + 1) * (w1 - w0 + 1));
    }
    return { area: n * G.c * G.c, cx: G.x0 + (mx + 0.5) * G.c, cy: G.y0 + (my + 0.5) * G.c, ang: 0.5 * Math.atan2(2 * xy, xx - yy) * 180 / Math.PI, e: Math.sqrt(l1 / Math.max(1e-9, l2)), fill: n / best };
  }
  // the two compared: IoU, area ratio (outline / thing), the angle between their long axes, each one's elongation
  function compare(thingT, out) {
    const pts = thingT.flat().concat(out.P || (out.T || []).flat());
    const bx = boxOfPts(pts), span = Math.max(bx.x1 - bx.x0, bx.y1 - bx.y0, 1), c = Math.max(0.5, span / 160);
    const G = { x0: bx.x0 - 2 * c, y0: bx.y0 - 2 * c, c }; G.w = Math.ceil((bx.x1 - G.x0) / c) + 3; G.h = Math.ceil((bx.y1 - G.y0) / c) + 3;
    const A = rasterTris(thingT, G), Bm = out.P ? rasterPoly(out.P, G) : rasterTris(out.T, G);
    let i = 0, u = 0; for (let k = 0; k < A.length; k++) { if (A[k] && Bm[k]) i++; if (A[k] || Bm[k]) u++; }
    const ma = moments(A, G), mb = moments(Bm, G);
    let d = Math.abs(ma.ang - mb.ang) % 180; if (d > 90) d = 180 - d;
    return { iou: +(i / Math.max(1, u)).toFixed(3), area: +(mb.area / Math.max(1, ma.area)).toFixed(3), dAng: +d.toFixed(1), eThing: +ma.e.toFixed(2), eOut: +mb.e.toFixed(2), fThing: +ma.fill.toFixed(2), fOut: +mb.fill.toFixed(2),
             thingPx: Math.round(Math.sqrt(ma.area)), outPx: Math.round(Math.sqrt(mb.area)), off: Math.round(Math.hypot(ma.cx - mb.cx, ma.cy - mb.cy)), mid: { x: Math.round(mb.cx), y: Math.round(mb.cy) } };
  }
  // triangles' area-weighted middle (px)
  function triMid(T3) { let A = 0, x = 0, y = 0; for (const [p, q2_, r_] of T3) { const a2 = Math.abs((q2_.x - p.x) * (r_.y - p.y) - (q2_.y - p.y) * (r_.x - p.x)) / 2; A += a2; x += a2 * (p.x + q2_.x + r_.x) / 3; y += a2 * (p.y + q2_.y + r_.y) / 3; } return A > 0 ? { x: x / A, y: y / A } : { x: 0, y: 0 }; }
  // the planted outlines (DS3): scaled, turned, or another shape at the same area -- about the outline's own middle
  function plant(P, how, other) {
    const mid = P.reduce((s, p) => ({ x: s.x + p.x / P.length, y: s.y + p.y / P.length }), { x: 0, y: 0 });
    if (how === "scale") return P.map(p => ({ x: mid.x + (p.x - mid.x) * 1.35, y: mid.y + (p.y - mid.y) * 1.35 }));
    if (how === "turn") { const k = 35 * Math.PI / 180, cs = Math.cos(k), sn = Math.sin(k); return P.map(p => ({ x: mid.x + (p.x - mid.x) * cs - (p.y - mid.y) * sn, y: mid.y + (p.x - mid.x) * sn + (p.y - mid.y) * cs })); }
    // another shape: `other` (px points) moved onto this middle and scaled to this area
    const area = (Q) => { let s = 0; for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) s += (Q[j].x + Q[i].x) * (Q[j].y - Q[i].y); return Math.abs(s / 2); };
    const om = other.reduce((s, p) => ({ x: s.x + p.x / other.length, y: s.y + p.y / other.length }), { x: 0, y: 0 }), k = Math.sqrt(area(P) / Math.max(1e-6, area(other)));
    return other.map(p => ({ x: mid.x + (p.x - om.x) * k, y: mid.y + (p.y - om.y) * k }));
  }
  // the convex hull of triangles' corners (for a planted "another thing's shape")
  function hull(T3) {
    const P = T3.flat().map(p => [p.x, p.y]).sort((u, w) => u[0] - w[0] || u[1] - w[1]);
    const cr = (o, A, C) => (A[0] - o[0]) * (C[1] - o[1]) - (A[1] - o[1]) * (C[0] - o[0]);
    const lo = [], up = [];
    for (const p of P) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
    for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
    return lo.slice(0, -1).concat(up.slice(0, -1)).map(p => ({ x: p[0], y: p[1] }));
  }
  const H = window.__dsH = {
    STEPS, LAW: null,
    // every row of every act whose cue is a drag TO a place (read from the row's own cue), "act.key"
    found() {
      const out = [];
      for (const act of Object.keys(SHM_MISSIONS)) { const R = ROWS[act] ? ROWS[act]() : null; if (!R) { out.push(act + ".?"); continue; } R.forEach((r, i) => { if (r.cue && /kind:\s*"to"/.test(String(r.cue))) out.push(act + "." + r.key); }); }
      return out;
    },
    // the act begun, staged to the step, its camera come
    begin(id, chase) {
      const [act, key] = id.split("."), S = STEPS[id] || {};
      T.PLAYERS[act].start(!!chase);
      const m = sh.m; if (!m || m.key !== act) return { err: "not begun" };
      const R = ROWS[act](), n = R.findIndex(r => r.key === key) + 1;
      STAGE[act](n, S.choice || null);
      for (let f = 0; f < 60 * 12; f++) {
        L.update(1 / 60);
        if (m.k.i === n - 1 && m.k.phase === "do" && !m.kitWait && T.settled(m) && f > 20) { const row = m.k.rows[m.k.i], c = row.cue ? row.cue(m, row.targets ? row.targets(m) : null) : null; if (c && c.kind === "to") break; }
      }
      for (let f = 0; f < 3; f++) L.update(1 / 60);
      return { n, i: m.k.i, ok: m.k.i === n - 1 && m.k.phase === "do" };
    },
    // the step as he sees it now: the thing `j`'s DS1 and DS2 (and the shape in the world's)
    measure(id) {
      const S = STEPS[id], m = sh.m, row = m.k.rows[m.k.i], ts = row.targets ? row.targets(m) : null, cue = row.cue ? row.cue(m, ts) : null;
      const r = { id, vp: innerWidth + "x" + innerHeight, view: state.viewChase ? "chase" : "seat", cue: !!cue && cue.kind };
      if (!cue || cue.kind !== "to") return Object.assign(r, { err: "no drag-to cue" });
      const ol = outline(); r.outline = ol && ol.kind;
      // DS1: the thing (its mesh projected whole, or its handle where it is a place) and the outline, by their boxes
      const pts = [], R0 = mkHitR();
      const j = S.place ? -1 : S.next(m); r.thing = j;
      if (S.place) pts.push({ what: "thing", x: cue.handle.x, y: cue.handle.y, r: R0 });
      else { S.obj(j).updateWorldMatrix(true, true); const bx = T.boxOf(S.obj(j)); if (bx) pts.push({ what: "thing", box: bx, x: (bx.x0 + bx.x1) / 2, y: (bx.y0 + bx.y1) / 2, r: 0 }); else r.thingOff = true; }
      if (ol) { const bx = boxOfPts(ol.P), sw = 5; pts.push({ what: "target", box: { x0: bx.x0 - sw, y0: bx.y0 - sw, x1: bx.x1 + sw, y1: bx.y1 + sw }, x: (bx.x0 + bx.x1) / 2, y: (bx.y0 + bx.y1) / 2, r: 0 }); } else r.targetOff = true;
      r.seen = T.judge(pts, T.controls());
      r.boxes = pts.map(p => ({ what: p.what, box: p.box ? [p.box.x0, p.box.y0, p.box.x1, p.box.y1].map(Math.round) : [Math.round(p.x - p.r), Math.round(p.y - p.r), Math.round(p.x + p.r), Math.round(p.y + p.r)] }));
      if (S.place || !ol) return r;
      // DS2: the outline against the thing at its seat
      const o = S.obj(j), Ms = S.seat(m, j), tt = tris(o.geometry, Ms);
      r.shape = compare(tt, ol);
      r.seatMid = (() => { const b2 = boxOfPts(tt.flat()); return { x: Math.round((b2.x0 + b2.x1) / 2), y: Math.round((b2.y0 + b2.y1) / 2) }; })();
      // the act's own shape in the world, where it has one
      const s3 = S.shape3d ? S.shape3d(j) : null;
      if (s3) {
        s3.obj.updateWorldMatrix(true, false);
        const rg = s3.range ? (Array.isArray(s3.range) ? s3.range : [s3.range.start, s3.range.count]) : null;
        // the shape's own middle (in its object's frame), and the thing there flattened along the face's axis
        const pa = s3.geo.attributes.position, n = s3.geo.index ? s3.geo.index.count : pa.count, k0 = rg ? rg[0] : 0, k1 = rg ? Math.min(n, rg[0] + rg[1]) : n, mid = V();
        for (let k = k0; k < k1; k++) mid.add(c.fromBufferAttribute(pa, s3.geo.index ? s3.geo.index.getX(k) : k));
        mid.multiplyScalar(1 / Math.max(1, k1 - k0));
        const fl = new THREE.Matrix4().makeScale(s3.ax === 0 ? 0 : 1, s3.ax === 1 ? 0 : 1, s3.ax === 2 ? 0 : 1);
        const Mf = s3.obj.matrixWorld.clone().multiply(new THREE.Matrix4().makeTranslation(mid.x, mid.y, mid.z)).multiply(fl);
        // (the two laid on one middle: where the world shape sits is the game's; this compares shape, size and turn)
        const tw = tris(s3.geo, s3.obj.matrixWorld, rg), tf = tris(o.geometry, Mf), cw = triMid(tw), cf = triMid(tf);
        r.shape3d = compare(tf.map(t => t.map(p => ({ x: p.x + cw.x - cf.x, y: p.y + cw.y - cf.y, z: p.z }))), { T: tw });
      }
      // DS3: planted outlines judged by the same law -- another shape: a triangle, and a round disc (v251's sockets) at the
      // same area; the next thing's own silhouette at this seat (reported: from some views two things look alike)
      const tri = [{ x: 0, y: -10 }, { x: 9, y: 6 }, { x: -9, y: 6 }], disc = [];
      for (let k = 0; k < 48; k++) disc.push({ x: 10 * Math.cos(k / 48 * 2 * Math.PI), y: 10 * Math.sin(k / 48 * 2 * Math.PI) });
      const next = S.things > 1 ? hull(tris(S.obj((j + 1) % S.things).geometry, Ms)) : tri;
      r.planted = { scale: compare(tt, { P: plant(ol.P, "scale") }), turn: compare(tt, { P: plant(ol.P, "turn") }), other: compare(tt, { P: plant(ol.P, "other", tri) }),
                    disc: compare(tt, { P: plant(ol.P, "other", disc) }), next: compare(tt, { P: plant(ol.P, "other", next) }) };
      return r;
    },
    // DS5: the thing let go `how` ("mid", "edge", "off") of its drawn outline after a real finger drag from its handle;
    // whether it went in (its snap begun), then undone (the thing back where it was, not in) so the next look starts as before
    drop(id, how, keep, dir) {
      const F = FIELDS[id], S = STEPS[id], m = sh.m, W = window.__satH; if (!F) return { err: "no fields" };
      for (let f = 0; f < 120 && !T.settled(m); f++) L.update(1 / 60);
      const j = S.next(m), row = m.k.rows[m.k.i], cueNow = () => row.cue(m, row.targets ? row.targets(m) : null);
      const c0 = cueNow(), ol = outline(); if (!c0 || c0.kind !== "to" || !ol) return { err: "no cue or outline", how };
      const P = ol.P, ctr = polyMid(P), R = mkHitR(), out = { how, j, centre: rnd(ctr) };
      let far = P[0]; for (const v of P) if (Math.hypot(v.x - ctr.x, v.y - ctr.y) > Math.hypot(far.x - ctr.x, far.y - ctr.y)) far = v;
      const rOut = Math.hypot(far.x - ctr.x, far.y - ctr.y);
      let to = null;
      if (how === "mid") to = ctr;
      else if (how === "edge") { for (const k of [0.8, 0.7, 0.6, 0.5]) { const q2_ = { x: ctr.x + (far.x - ctr.x) * k, y: ctr.y + (far.y - ctr.y) * k }; if (inPoly(P, q2_.x, q2_.y)) { to = q2_; out.k = k; break; } } }
      else {
        const hx = ctr.x - c0.handle.x, hy = ctr.y - c0.handle.y, hl = Math.hypot(hx, hy) || 1, d = rOut + 2.5 * R;
        const D4 = [[hx / hl, hy / hl], [-hy / hl, hx / hl], [hy / hl, -hx / hl], [-hx / hl, -hy / hl]], u = D4[dir || 0];
        if (!u) return Object.assign(out, { err: "no point" });
        const q2_ = { x: ctr.x + u[0] * d, y: ctr.y + u[1] * d }; if (q2_.x > 40 && q2_.x < innerWidth - 40 && q2_.y > 40 && q2_.y < innerHeight - 40) to = q2_;
        out.need = Math.round(rOut + 2 * R);
        if (!to) return Object.assign(out, { skip: true });
      }
      if (!to) return Object.assign(out, { err: "no point" });
      out.to = rnd(to);
      const P0 = fget(m, F, 0, j).clone();
      // his finger: down on the handle, carried in steps of at most 8 px a frame, held still, lifted
      let x = c0.handle.x, y = c0.handle.y; W.down(x, y); L.update(1 / 60); L.update(1 / 60);
      for (let n = 0; n < 400; n++) { const dx = to.x - x, dy = to.y - y, dd = Math.hypot(dx, dy); if (dd < 0.5) break; const st = Math.min(8, dd); x += dx / dd * st; y += dy / dd * st; W.move(x, y); L.update(1 / 60); }
      for (let f = 0; f < 3; f++) L.update(1 / 60);
      const c1 = cueNow(); out.letGo = c1 && c1.handle ? rnd(c1.handle) : null; out.held = fget(m, F, 0, j).distanceTo(P0) > 1e-4;
      // (the thing let go where it really is: the carry keeps it on the screen and off the controls -- an "off" drop counts
      // only where it really got past the outline by 2 touch radii)
      if (how === "off") { out.away = out.letGo ? Math.round(Math.hypot(out.letGo.x - ctr.x, out.letGo.y - ctr.y)) : 0; out.skip = out.away < rOut + 2 * R; }
      W.up(); L.update(1 / 60); L.update(1 / 60);
      out.took = !!(fget(m, F, 1, j) || fget(m, F, 2, j));
      if (keep) { for (let f = 0; f < 40; f++) L.update(1 / 60); out.inNow = !!fget(m, F, 1, j); return out; }   // (the drop renders: left in)
      // undone
      fset(m, F, 2, j, null); fset(m, F, 1, j, false); fget(m, F, 0, j).copy(P0);
      for (let f = 0; f < 6; f++) L.update(1 / 60);
      for (let f = 0; f < 120 && !T.settled(m); f++) L.update(1 / 60);
      return out;
    },
    // DS5: the ghost hand's drag and the cue's socket against the drawn outline
    ghostEnd(id) {
      const m = sh.m, row = m.k.rows[m.k.i], ts = row.targets ? row.targets(m) : null, c = row.cue(m, ts), gh = row.ghost ? row.ghost(m) : null, ol = outline();
      if (!ol || !c) return { err: "no outline" };
      const ctr = polyMid(ol.P), on = (x, y) => inPoly(ol.P, x, y) || Math.hypot(x - ctr.x, y - ctr.y) <= 8;
      return { ghost: gh ? { at: rnd({ x: gh.tx, y: gh.ty }), on: on(gh.tx, gh.ty), d: Math.round(Math.hypot(gh.tx - ctr.x, gh.ty - ctr.y)) } : null,
               socket: c.socket ? { on: on(c.socket.x, c.socket.y), d: Math.round(Math.hypot(c.socket.x - ctr.x, c.socket.y - ctr.y)) } : null, centre: rnd(ctr) };
    },
    put(id) { const S = STEPS[id], m = sh.m, j = S.next(m); S.put(m, j); for (let f = 0; f < 60 * 4; f++) { L.update(1 / 60); if (f > 20 && T.settled(m) && S.next(m) !== j) break; } for (let f = 0; f < 3; f++) L.update(1 / 60); return S.next(m); },
    // DS3: a target planted off the screen, and under the house button: judged by DS1's own code
    plantedSeen() {
      const b = el.skipBtn.getBoundingClientRect(), ctl = T.controls();
      const off = T.judge([{ what: "target", box: { x0: innerWidth - 30, y0: 100, x1: innerWidth + 40, y1: 170 }, x: innerWidth, y: 135, r: 0 }], ctl);
      const under = T.judge([{ what: "target", box: { x0: b.left + 4, y0: b.top + 4, x1: b.right - 4, y1: b.bottom - 4 }, x: b.left + b.width / 2, y: b.top + b.height / 2, r: 0 }], ctl);
      const clear = T.judge([{ what: "target", box: { x0: innerWidth / 2 - 30, y0: innerHeight / 2 - 30, x1: innerWidth / 2 + 30, y1: innerHeight / 2 + 30 }, x: innerWidth / 2, y: innerHeight / 2, r: 0 }], ctl);
      return { off, under, clear, house: !el.skipBtn.classList.contains("hidden") };
    },
  };
}

module.exports = async function dragShapeChecks({ newPage, check, beat }) {
  beat = beat || (() => {});
  const { page, errors } = await newPage(1024, 768);
  const resize = async (w, h) => { await page.setViewportSize({ width: w, height: h }); await page.evaluate(() => window.dispatchEvent(new Event("resize"))); };
  await satSetup(page);
  for (const f of [shmInstall, daInstall, teInstall, rsInstall, jrInstall, trInstall, dsInstall]) await page.evaluate(f);
  await page.waitForFunction(() => { window.__lp.api.setVehicle("shuttle"); return modelState.shuttleOrbiter === "ready" && modelState.shuttleStack === "ready"; }, null, { timeout: 90000, polling: 250 }).catch(() => {});
  const found = await page.evaluate(() => window.__dsH.found());
  const known = await page.evaluate(() => Object.keys(window.__dsH.STEPS));
  const only = process.env.DS_ONLY ? process.env.DS_ONLY.split(",") : null;   // (iterating only)
  const walk = found.filter(id => known.includes(id) && (!only || only.some(o => id.startsWith(o))));
  const rows = [];
  for (const [w, h] of [[1024, 768], [820, 1180]]) {
    await resize(w, h);
    for (const chase of [false, true]) {
      for (const id of walk) {
        const b = await page.evaluate(([id, c]) => window.__dsH.begin(id, c), [id, chase]);
        if (!b.ok) { rows.push({ id, vp: w + "x" + h, view: chase ? "chase" : "seat", err: "staging: " + JSON.stringify(b) }); continue; }
        const n = await page.evaluate((id) => window.__dsH.STEPS[id].things || 1, id);
        for (let t = 0; t < n; t++) {
          const r = await page.evaluate((id) => window.__dsH.measure(id), id);
          if (!r.err && id !== "satellite.reach" && !process.env.DS_NODROP) {
            r.ghostEnd = await page.evaluate((id) => window.__dsH.ghostEnd(id), id);
            r.drops = [];
            for (let dir = 0; dir < 4; dir++) { const d = await page.evaluate(([id, dir]) => window.__dsH.drop(id, "off", false, dir), [id, dir]); if (!d.skip || dir === 3) { r.drops.push(d); break; } }
            for (const how of ["edge", "mid"]) r.drops.push(await page.evaluate(([id, how]) => window.__dsH.drop(id, how), [id, how]));
          }
          rows.push(r);
          if (t + 1 < n) await page.evaluate((id) => window.__dsH.put(id), id);
        }
        beat(`${id} ${w}x${h} ${chase ? "chase" : "seat"}`);
      }
    }
  }
  const tag = (r) => `${r.id}#${r.thing} ${r.vp} ${r.view}`;
  if (process.env.DS_JSON) fs.writeFileSync(process.env.DS_JSON, JSON.stringify(rows, null, 1));
  // DS1
  {
    const bad = rows.filter(r => r.err || r.thingOff || r.targetOff || (r.seen && r.seen.length)).map(r => ({ at: tag(r), err: r.err, thingOff: r.thingOff, targetOff: r.targetOff, outline: r.outline, seen: r.seen, boxes: r.boxes }));
    console.log("DS1 ROWS " + JSON.stringify(rows.map(r => [tag(r), r.outline, (r.seen || []).map(s => s.what + ">" + s.hit).join(" ")])));
    check(`drag shape DS1: every drag-to step of every act (${walk.join(", ")}), the iPad both ways, seat and chase, each of its things in turn, at the moment it starts (its camera come) -- the thing and the outline of where it goes are both whole on the screen less the margin and touch no button, no picture of the strip, not the dials, not the cockpit's frame (live DOM rects; ${rows.length} looks)`,
      rows.length >= 4 * walk.length && !bad.length, JSON.stringify({ caught: bad.length, first: bad.slice(0, 10) }));
  }
  // DS2
  {
    const shapes = rows.filter(r => r.shape || (!r.err && known.includes(r.id) && r.id !== "satellite.reach"));
    const bad = shapes.map(r => [tag(r), judgeShape(r.shape, false).map(x => "outline " + x).concat(r.shape3d ? judgeShape(r.shape3d, true).map(x => "world shape " + x) : [])]).filter(b => b[1].length);
    console.log("DS2 ROWS " + JSON.stringify(shapes.map(r => [tag(r), r.outline, r.shape, r.shape3d || null])));
    check(`drag shape DS2: the outline of where each thing goes is the thing's OWN silhouette as it will sit there -- the drawn outline (read from the page) against the thing rasterized at its seated pose: IoU >= ${LAW.iou}, area x${LAW.area[0]}-${LAW.area[1]}, long axes within ${LAW.angle} deg; and the act's own shape in the world (the rack's, the sockets) against it (IoU >= ${LAW.iou3d}, area x${LAW.area3d[0]}-${LAW.area3d[1]}) -- every thing of every drag-to step, the iPad both ways, seat and chase (${shapes.length} things)`,
      shapes.length > 0 && !bad.length, JSON.stringify({ caught: bad.length, first: bad.slice(0, 12) }));
  }
  // DS3
  {
    const pl = rows.filter(r => r.planted && r.shape && !judgeShape(r.shape, false).length);
    // (a turn is asked to be caught only on a long thing: a ball's or a cube's outline turned is still near enough itself)
    // (the triangle and the disc, each asked to be caught on a thing that does not itself look like one from there: long, or
    // filling its box clearly otherwise -- a pyramid IS a triangle from the side, a cube seen corner-on nearly a disc)
    const like = (r, f) => r.shape.eThing < LAW.elong && Math.abs(r.shape.fThing - f) <= 2 * LAW.fill;
    const ask = (r, k) => k === "turn" ? r.shape.eThing >= LAW.elong : k === "other" ? !like(r, 0.5) : k === "disc" ? !like(r, Math.PI / 4) : true;
    const miss = pl.map(r => [tag(r), ["scale", "turn", "other", "disc"].filter(k => ask(r, k) && !judgeShape(r.planted[k], false).length)]).filter(x => x[1].length);
    const turns = pl.filter(r => ask(r, "turn")).length, discs = pl.filter(r => ask(r, "disc")).length;
    const nextCaught = pl.filter(r => judgeShape(r.planted.next, false).length).length;
    await resize(1024, 768);
    const ps = await page.evaluate(() => window.__dsH.plantedSeen());
    const seenOk = ps.house && ps.off.some(b => b.hit === "edge") && ps.under.some(b => b.hit === "skipBtn") && ps.clear.length === 0;
    check("drag shape DS3: planted -- an outline at the wrong size (x1.35), turned 35 degrees (a long thing's), a triangle, or a round disc where the thing is not round (v251's sockets), each at the same area, IS caught on every good looking thing; a target off the screen's edge and one under the house button ARE caught (and one in the open is not)",
      pl.length > 0 && turns > 0 && discs > 0 && !miss.length && seenOk, JSON.stringify({ judged: pl.length, turnsJudged: turns, discsJudged: discs, nextThingCaught: nextCaught + "/" + pl.length, missed: miss.slice(0, 8), seen: { off: ps.off, under: ps.under, clear: ps.clear } }));
  }
  // DS5
  if (!process.env.DS_NODROP) {
    const dr = rows.filter(r => r.drops);
    const bad = [];
    for (const r of dr) {
      for (const d of r.drops) {
        if (d.err) bad.push([tag(r), d.how, d.err]);
        else if (d.skip) bad.push([tag(r), "off", "no way to carry it past its outline (the reach keeps it near)", { away: d.away, need: d.need }]);
        else if (d.how === "off" ? d.took : !d.took) bad.push([tag(r), d.how, d.took ? "went in off its outline" : "refused on its outline", { to: d.to, letGo: d.letGo, centre: d.centre, held: d.held }]);
      }
      const g = r.ghostEnd;
      if (!g || g.err) bad.push([tag(r), "ghost", g ? g.err : "none"]);
      else { if (g.ghost && !g.ghost.on) bad.push([tag(r), "ghost hand ends off the outline", g.ghost, g.centre]); if (!g.socket || !g.socket.on) bad.push([tag(r), "socket off the outline", g.socket, g.centre]); }
    }
    console.log("DS5 ROWS " + JSON.stringify(dr.map(r => [tag(r), r.drops.map(d => d.how + ":" + (d.err || (d.took ? "in" : "out"))).join(" "), r.ghostEnd && r.ghostEnd.ghost ? r.ghostEnd.ghost.d : null])));
    check(`drag shape DS5: the marked place is the place -- every thing of every drag-to step, the iPad both ways, seat and chase, carried by a real finger drag and let go on the middle of its drawn outline, and at its edge (most of the way out, inside it), GOES IN; let go past it by a planted offset (2.5 touch radii beyond the outline) it does NOT; the ghost hand's drag and the cue's socket end on the outline (${dr.length} things, ${dr.length * 3} drops)`,
      dr.length >= 4 * (walk.length - (walk.includes("satellite.reach") ? 1 : 0)) && !bad.length, JSON.stringify({ caught: bad.length, first: bad.slice(0, 12) }));
  }
  // DS4
  {
    const noSeat = found.filter(id => !known.includes(id)), errs = rows.filter(r => r.err).map(r => [tag(r), r.err]);
    check("drag shape DS4: every drag-to step the acts register is walked here (none without a seat), and every walk staged and measured",
      !noSeat.length && !errs.length && found.length >= 8, JSON.stringify({ found, noSeat, errs: errs.slice(0, 6) }));
  }
  check("drag shape: no page errors", errors.length === 0, JSON.stringify(errors.slice(0, 5)));
  await page.close();
};
module.exports.judgeShape = judgeShape;
module.exports.dsInstall = dsInstall;
