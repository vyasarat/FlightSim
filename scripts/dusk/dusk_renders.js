"use strict";
// THE DUSK LOOP'S PICTURES (2026-12-14, the parent's brief: New York from a small plane at dusk, behind ?look=new).
// Five FIXED views, each reached the way he would reach it (his vehicle put there, his own chase camera settled):
//   river    his plane low over the harbour water, the bridge ahead, looking into the afterglow
//   canyon   his plane low down an avenue between the blocks
//   roofs    his plane over New York's rooftops
//   approach his plane on the rings' glide path to New York's runway
//   street   his car on a New York street, a signal ahead
// Each is drawn TODAY (the default page, no look param: his game as it is, by day) and NEW (`?look=new`: dusk), HUD
// hidden, 1024x768:  <view>-today.png  <view>-new.png  <view>-pair.png (today left, new right, a thin gap).
// Each line printed: draw calls, triangles, the median ms of 16 draws, his vehicle's contrast (look_checks lookPlane),
// and for `street` the signal lamps' and the road edge's contrast; `approach` the runway against its grass.
//
//   node scripts/dusk/dusk_renders.js [--out=DIR] [--views=a,b] [--sides=today,new] [--gl=metal]
// Under the test lock (run it via `node scripts/testlock.js run -- ...`).
const fs = require("fs"), path = require("path");
const { launch, serve } = require("../art_rig.js");
const { rendererString } = require("../harness_gl.js");
const LK = require("../look_checks.js"), LC = require("../lookcity_checks.js");
const { openPage } = require("../next/next_probe.js");

const arg = (k, d) => { const a = process.argv.find(x => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const ROOT = path.resolve(__dirname, "..", "..");
const OUT = path.resolve(arg("out", path.join(ROOT, "evidence", "dusk", "wip")));
const PORT = 8197, GL = arg("gl", "metal");
const VIEWS = arg("views", "river,canyon,roofs,approach,street").split(",");
const SIDES = arg("sides", "today,new").split(",");
const W = +arg("w", 1024), H = +arg("h", 768), DRAWS = 16;   // --w=820 --h=1180: the iPad upright; --night=1: the look's night

// in the page: put him there, settle his chase camera
function duskView(view) {
  const L = window.__lp, st = L.state;
  const pump = n => { for (let i = 0; i < n; i++) { const q = window.__rafQueue; window.__rafQueue = []; window.__simTime += 1000 / 60; for (const cb of q) cb(window.__simTime); } };
  window.__lookCam = null;
  L.noRender = true;
  const fly = (x, y, z, heading, pitch, n) => {
    L.api.skipScreens();
    L.api.setVehicle("prop"); L.api.setView(true); L.api.spawnAt(0, 0); st.spaceF = 0; pump(5);
    L.api.setThrottle(true); L.api.clearStick();
    const fx = -Math.sin(heading), fz = -Math.cos(heading);
    for (let i = n; i >= 0; i--) {
      st.phase = "AIRBORNE"; st.x = x - fx * i * 0.9; st.y = y; st.z = z - fz * i * 0.9;
      st.heading = heading; st.pitch = pitch || 0; st.roll = 0; st.speed = TUNE.cruiseSpeed; st.exploding = false; pump(1);
    }
  };
  let s = { ok: true };
  if (view === "river") fly(-560, TUNE.waterLevel + 27, 4850, 0.05, 0, 90);
  else if (view === "riverB") fly(380, TUNE.waterLevel + 26, 4700, 0.0, 0, 90);
  else if (view === "riverC") fly(330, TUNE.waterLevel + 30, 4760, 0.22, 0, 90);
  else if (view === "riverD") fly(-640, TUNE.waterLevel + 30, 4800, 0.0, 0, 90);
  else if (view === "canyon") fly(-616, 46, 4330, 0, -2, 90);
  else if (view === "roofs") fly(-470, 150, 4640, 0.25, -4, 90);
  else if (view === "approach") s = lookScene("approach", 330);
  else if (view === "approachLow") s = lookScene("approach", 60);   // the same approach, 60 m out and low: where he judges his height by his shadow
  else if (view === "touchdown") { const ap = AIRPORTS[0]; fly(0, ap.elev + TUNE.gearHeight + 0.05, ap.cz + 380, 0, 0, 90); }   // (v265) his wheels on the asphalt: the shadow meets him
  else if (/^blend[0-4]$/.test(view)) {   // (v265) five places on the straight flight from California's light into New York's dusk (lookDuskPlace 0 .. 1)
    const P = lookDuskBand(), z = P[0] + (P[1] - P[0]) * (+view.slice(5)) / 4; let top = 0;
    for (let d = -200; d <= 900; d += 50) top = Math.max(top, terrainEff(620, z + d));
    fly(620, Math.max(top, TUNE.waterLevel) + 140, z, Math.PI, -3, 90);
  }
  else if (view === "toys") { const ap = AIRPORTS[0]; fly(0, ap.elev + 130, ap.cz + 760, 0, 0, 90); }   // (v266) the paint clouds over New York's runway: its rings, rainbow and paint clouds keep their colour
  else if (view === "runwayLow") { const ap = AIRPORTS[0]; fly(0, ap.elev + (window.__duskAlt || 5), ap.cz + 420, 0, 0, 90); }   // the last seconds of a landing: over the asphalt, a few m up
  else if (view === "slope" || view === "deck") {
    // slope: the steepest open land (to 0.3) within 1.5 km of the airport, 7 m over it; deck: the first solid top 6 to 80 m over the sea ahead of the river view, 7 m over it
    let best = null;
    if (view === "slope") {
      const ap = AIRPORTS[0];
      for (let x = -1500; x <= 1500; x += 60) for (let z = ap.cz - 1500; z <= ap.cz + 1500; z += 60) {
        const h = terrainEff(x, z); if (h < seaLevelAt(x, z) + 6) continue;
        const sl = Math.hypot(terrainEff(x + 10, z) - terrainEff(x - 10, z), terrainEff(x, z + 10) - terrainEff(x, z - 10)) / 20;
        if (sl > 0.3 || (best && sl <= best.sl)) continue;
        if (solidCol(x, z, h - 1, h + 30, 30, SOLID.ALL)) continue;
        best = { x, z, y: h + 7, sl: +sl.toFixed(2), hd: Math.atan2(-(terrainEff(x, z + 10) - terrainEff(x, z - 10)), terrainEff(x + 10, z) - terrainEff(x - 10, z)) };   // along the contour
      }
    } else {
      for (let z = 4800; z > 3400 && !best; z -= 4) for (const x of [-560, -500, -620, -440, -680]) {
        const sea = seaLevelAt(x, z); if (terrainEff(x, z) >= sea) continue;
        let top = sea; forEachSolid(b => { if (b.cap || b.ramp || b.o3 || x < b.x - b.hw || x > b.x + b.hw || z < b.z - b.hd || z > b.z + b.hd) return; if (b.y1 > top && b.y1 < sea + 80 && b.y1 - b.y0 < 12) top = b.y1; }, x, z, 1);
        if (top > sea + 6) { best = { x, z, y: top + 7, top: +(top - sea).toFixed(1), hd: 0 }; break; }
      }
    }
    if (!best) return { ok: false, err: "no " + view + " found" };
    fly(best.x, best.y, best.z, best.hd, 0, 90);
    s = { ok: true, found: best };
  }
  else if (view === "street") s = lcScene("corner", null, 1);
  else if (view === "seat") { s = lcScene("corner", null, 1); L.api.setView(false); pump(40); }
  else if (view === "seatFar") {   // the same crossing from the driving seat, a block back
    s = lcScene("corner", null, 1); L.api.setView(false); pump(10);
    const D = window.__duskBack || 85; st.x += Math.sin(st.heading) * D; st.z += Math.cos(st.heading) * D;
    const y = typeof stSurfaceAt === "function" ? stSurfaceAt(st.x, st.z) : null; st.y = (y == null ? terrainEff(st.x, st.z) : y) + (st.y - (L.stSurfaceAt ? (L.stSurfaceAt(st.x - Math.sin(st.heading) * D, st.z - Math.cos(st.heading) * D) ?? st.y) : st.y));
    st.speed = 0; pump(40);
  }   // the same crossing from the driving seat
  if (typeof cityUpdate === "function") cityUpdate(1);
  return Object.assign({ at: [Math.round(st.x), Math.round(st.y), Math.round(st.z)], phase: st.phase, cam: camera.position.toArray().map(Math.round) }, s);
}
// the look's dusk, settled on the spot (the eases of the sky and the light run over seconds in his game)
function duskSettle() {
  const st = window.__lp.state;
  if (typeof waterClock !== "undefined") waterClock = 40;   // the sea, and the look's boats on it, at the same moment in every picture
  if (typeof LOOK !== "undefined" && LOOK.isNew) {
    // (v265) __duskBlend: the light of a place part-way between California's day (0) and New York's dusk (1), wherever he is put
    st.nightF = window.__duskNight ? 1 : typeof window.__duskBlend === "number" ? TUNE.dusk.f * window.__duskBlend : typeof lookDuskF === "function" ? lookDuskF() : 0.5; st.rainF = 0; st.snowF = 0;
    if (typeof lookAtmo !== "undefined" && lookAtmo) { lookAtmo.frame = Math.max(lookAtmo.frame, 60 * 120); lookAtmo.seat = typeof vehIsCar === "function" && vehIsCar() ? 1 : 0; }   // two minutes into the evening: most of the windows are on
    stars.material.opacity = Math.max(st.spaceF, lookDuskStars(st.nightF));
    updateSky(0); updateLightMood(10, st.nightF, SKY_MOODS[st.sky]); updateSky(0); updateAtmosphere(0); updateSunRig();
  }
  if (typeof lookDuskClutter === "function" && typeof LOOK !== "undefined" && LOOK.isNew) { scene.updateMatrixWorld(true); lookDuskClutter(); }   // (his game asks every few seconds)
  for (let i = 0; i < 4; i++) { if (typeof lookDuskCull === "function" && typeof LOOK !== "undefined" && LOOK.isNew) { scene.updateMatrixWorld(true); lookDuskCull(true); } lookDrawRead(); }
  // (v264) perf.js's merged draws as they stand once he has been here a few seconds (his game forms them over some
  // hundreds of drawn frames; these views are jumped to and drawn a handful of times): the scene looked over and
  // batched at once, by the game's own hook -- under ?look=new with the dusk's cull holding what it hides, as in a draw
  // of his game (a thing the cull hides is not gathered into a batch). Then the cull and the picture settled again.
  if (typeof PERF !== "undefined" && PERF.state().batch) {
    const dusk = typeof LOOK !== "undefined" && LOOK.isNew && typeof lookDuskCullDraw === "function";
    if (dusk) lookDuskCullDraw(true);
    try {
      PERF.flush();
      for (let i = 0; i < TUNE.perf.stableFrames + 5; i++) { scene.updateMatrixWorld(); scene.onBeforeRender(renderer, scene, camera); }
      scene.onAfterRender(renderer, scene, camera);
      PERF.flush();
    } finally { PERF.idle(); if (dusk) lookDuskCullDraw(false); }
    for (let i = 0; i < 2; i++) { if (dusk) { scene.updateMatrixWorld(true); lookDuskCull(true); } lookDrawRead(); }
  }
}
function duskMeasure(draws, view) {
  const gl = renderer.getContext(), info = renderer.info, px = new Uint8Array(4), ts = [];
  const auto = info.autoReset;
  let calls = 0, tris = 0;
  const draw = () => { if (window.__lookCam) window.__lookCam(); if (typeof LOOK !== "undefined" && LOOK.isNew) lookRender(); else renderer.render(scene, camera); };
  for (let i = 0; i < draws; i++) {
    info.autoReset = false; info.reset();
    const t0 = performance.now();
    draw();
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    ts.push(performance.now() - t0);
    calls = info.render.calls; tris = info.render.triangles;
  }
  info.autoReset = auto;
  ts.sort((a, b) => a - b);
  const r = { calls, tris, ms: +ts[ts.length >> 1].toFixed(2), frameErrors: window.__lp.frameErrors || 0 };
  if (typeof lookAtmo !== "undefined" && lookAtmo && lookAtmo.traffic) r.trafficLamps = Array.from(lookAtmo.traffic.geometry.attributes.gSize.array).filter(x => x > 0).length;
  if (window.__duskOwners) {
    // --owners: every draw of one frame, by the scene's child it hangs under and by its second-level group
    const orig = renderer.renderBufferDirect, tally = {}, mats = {}, sizes = {};
    const nm = o => o.name || (o.userData && (o.userData.name || o.userData.kind || (o.userData.lookDusk && "lookDusk") || Object.keys(o.userData).slice(0, 2).join("+"))) || "";
    renderer.renderBufferDirect = function (cam, sc, geo, mat, obj, grp) {
      let top = obj, sec = obj; while (top.parent && top.parent !== scene) { sec = top; top = top.parent; }
      const k = scene.children.indexOf(top) + ":" + (nm(top) || top.type + "/" + top.children.length) + " > " + (sec === top ? "" : (nm(sec) || sec.type + "/" + sec.children.length)) + (top.parent ? "" : " [not in scene]");
      tally[k] = (tally[k] || 0) + 1; (mats[k] = mats[k] || new Set()).add(mat.uuid);
      { if (!geo.boundingSphere) geo.computeBoundingSphere(); const bs = geo.boundingSphere, e = obj.matrixWorld.elements, sc2 = Math.sqrt(Math.max(e[0] * e[0] + e[1] * e[1] + e[2] * e[2], e[4] * e[4] + e[5] * e[5] + e[6] * e[6], e[8] * e[8] + e[9] * e[9] + e[10] * e[10]));
        const c = bs.center.clone().applyMatrix4(obj.matrixWorld), d = c.distanceTo(cam.position), px = 2 * bs.radius * sc2 / Math.max(d, 1) * (renderer.domElement.height / 2 / Math.tan(cam.fov * Math.PI / 360));
        const kind = obj.isInstancedMesh ? "inst" : obj.isPoints ? "points" : obj.isLine ? "line" : obj.isSprite ? "sprite" : !obj.frustumCulled ? "meshNoCull" : mat.type === "MeshBasicMaterial" || mat.type === "ShaderMaterial" ? "meshUnlit" : mat.transparent ? "meshTransp" : "mesh";
        const bk = px < 3 ? "<3" : px < 6 ? "<6" : px < 12 ? "<12" : px < 24 ? "<24" : px < 60 ? "<60" : "big";
        sizes[kind + " " + bk] = (sizes[kind + " " + bk] || 0) + 1; const dk = d < 300 ? "d<300" : d < 800 ? "d<800" : d < 1500 ? "d<1500" : d < 2500 ? "d<2500" : "far"; if (kind === "mesh") sizes["mesh " + dk] = (sizes["mesh " + dk] || 0) + 1; }
      return orig.apply(this, arguments);
    };
    try { draw(); } finally { renderer.renderBufferDirect = orig; }
    const byTop = {};
    for (const k in tally) { const t = k.split(" > ")[0]; (byTop[t] = byTop[t] || { n: 0, sub: [] }).n += tally[k]; byTop[t].sub.push([tally[k], k.split(" > ")[1], mats[k].size]); }
    r.sizes = Object.keys(sizes).sort().map(k => k + ":" + sizes[k]).join(", ");
    r.owners = Object.entries(byTop).sort((a, b) => b[1].n - a[1].n).slice(0, 30).map(([t, v]) => v.n + " " + t + " {" + v.sub.sort((a, b) => b[0] - a[0]).slice(0, 6).map(x => x[0] + "x" + (x[1] || ".") + "(" + x[2] + "m)").join(", ") + (v.sub.length > 6 ? ", +" + (v.sub.length - 6) + " more" : "") + "}");
  }
  if (window.__duskBreak) {
    // --breakdown: the draw calls each of the scene's own children costs in this view (hidden, drawn again, the difference)
    const count = () => { info.autoReset = false; info.reset(); draw(); const c = info.render.calls; info.autoReset = auto; return c; };
    const base = count(), rows = [];
    const name = o => (o.userData && (o.userData.name || (o.userData.lookDusk && "lookDusk"))) || o.name || o.type + (o.isInstancedMesh ? ":inst" : "") + (o.material && o.material.type ? ":" + o.material.type : "") + ":" + o.children.length;
    for (const o of scene.children) { if (!o.visible) continue; o.visible = false; const d = base - count(); o.visible = true; if (d > 0) rows.push([d, name(o)]); }
    rows.sort((a, b) => b[0] - a[0]);
    r.breakdown = rows.slice(0, 45).map(x => x[0] + " " + x[1]).join(" | ");
  }
  try { const p = lookPlane(); r.veh = { n: p.n, contrast: p.contrast, n60: p.n60, c60: p.c60 }; } catch (e) { r.veh = { err: String(e.message) }; }
  if (view === "approach") { try { const q = lookRunway(); r.runway = q.contrast; } catch (e) { r.runway = String(e.message); } }
  if (view === "street") {
    // the signal lamps: each lit lamp's glow against the frame with the signals' glows hidden; the road against the kerb beside it
    try { const g = lookSignals(); r.signals = { n: g.n, contrast: g.contrast, n60: g.n60 }; } catch (e) { r.signals = { err: String(e.message) }; }
    try {
      const st = window.__lp.state, fx = -Math.sin(st.heading), fz = -Math.cos(st.heading), rx = -fz, rz = fx, m = window.__lp.vehicleModel, keep = m.visible;
      m.visible = false;
      const road = [], side = [];
      for (let d = 14; d < 60; d += 4) { road.push([st.x + fx * d, st.y + 0.1, st.z + fz * d]); for (const s of [-1, 1]) side.push([st.x + fx * d + rx * s * 9.5, st.y + 0.3, st.z + fz * d + rz * s * 9.5]); }
      const A = lookPts(road), B = lookPts(side);
      m.visible = keep;
      r.road = { road: A.rgb, kerb: B.rgb, contrast: Math.abs(A.rgb[0] - B.rgb[0]) + Math.abs(A.rgb[1] - B.rgb[1]) + Math.abs(A.rgb[2] - B.rgb[2]) };
    } catch (e) { r.road = { err: String(e.message) }; }
  }
  lookDrawRead();
  return r;
}

// THE SIGNALS, COLOUR BY COLOUR (the parent, 2026-12-14: "he must read green, amber and red at least as easily as by
// day, from the driving seat"). Every junction is forced to a phase that shows the colour, and that colour's own lamps'
// glow is measured against the same frame without it: how many pixels stand out by 60 (n60), and by how much (c60).
// Twice: from his chase camera and from the seat.
function duskSignals3() {
  const L = window.__lp, out = {};
  const pump = n => { for (let i = 0; i < n; i++) { const q = window.__rafQueue; window.__rafQueue = []; window.__simTime += 1000 / 60; for (const cb of q) cb(window.__simTime); } };
  const one = tag => {
    for (const [col, phases] of [["green", ["mainGreen", "crossGreen"]], ["amber", ["mainAmber", "crossAmber"]], ["red", ["allRedA"]]]) {
      let best = null;
      for (const ph of phases) {
        for (let i = 0; i < lights.junctions.length; i++) ltForce(i, ph);
        pump(2); duskSettle();
        const g = lookHide([lights.glows[col], lights.lampMesh]);
        if (!best || g.n60 > best.n60) best = g;
      }
      out[tag + col] = [best.n60, best.c60];
    }
  };
  one("chase_");
  L.api.setView(false); pump(40); one("seat_");
  L.api.setView(true); pump(40);
  return out;
}
// WHAT ELSE LOOKS LIKE A SIGNAL (round 50): from where he is, each colour forced in turn; the signal's own pixels are
// those that change by 60 when the signals are hidden. Of the REST of the picture, how many pixels are bright,
// saturated and within `hueTol` degrees of that signal colour's hue: all of them, and those in the rows the signals occupy.
function duskLookalike(only) {
  const pump = n => { for (let i = 0; i < n; i++) { const q = window.__rafQueue; window.__rafQueue = []; window.__simTime += 1000 / 60; for (const cb of q) cb(window.__simTime); } };
  const hsv = (r, g, b) => { const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; let h = 0; if (d > 0) { if (mx === r) h = ((g - b) / d) % 6; else if (mx === g) h = (b - r) / d + 2; else h = (r - g) / d + 4; h *= 60; if (h < 0) h += 360; } return [h, mx ? d / mx : 0, mx]; };
  const out = {}, C = TUNE.lights.colors, objs = [lights.lampMesh, lights.glows.red, lights.glows.amber, lights.glows.green];
  for (const [col, ph] of [["green", "mainGreen"], ["amber", "mainAmber"], ["red", "allRedA"]]) {
    if (only && col !== only) continue;
    for (let i = 0; i < lights.junctions.length; i++) ltForce(i, ph);
    for (const j of lights.junctions) j.blink = 0.15;   // (v265) the amber blinks (lights.js, 3.2 Hz): measured lit, never at a dark moment (v264's "amber one block back" was one)
    pump(2); duskSettle();
    const A = lookDrawRead(), a = A.px, W = A.W, H = A.H;
    let nS = 0, hx = 0, hy = 0, sS = 0, vS = 0, dS = 0, core = 0;
    objs.forEach(o => { o.visible = false; });
    let b; try { b = lookDrawRead().px; } finally { objs.forEach(o => { o.visible = true; }); }
    const hex = C[col], h0 = hsv(hex >> 16 & 255, hex >> 8 & 255, hex & 255)[0];
    let sig = 0, y0 = H, y1 = 0, all = 0, band = 0;
    const like = new Uint8Array(W * H), cells = {};   // cells: where they are, in 64 px squares (column,row from the top left)
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4, d = Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]);
      if (d > 60) { sig++; if (y < y0) y0 = y; if (y > y1) y1 = y;
        const p = hsv(a[i], a[i + 1], a[i + 2]); if (p[2] < 110) continue;
        { let d0 = Math.abs(p[0] - h0); if (d0 > 180) d0 = 360 - d0; if (d0 > 25 && p[1] > 0.5) continue; }   // (v266) another colour's lamp: the cross street's heads show theirs now (every head that faces him), and this row is this colour's
        nS++; hx += Math.cos(p[0] * Math.PI / 180); hy += Math.sin(p[0] * Math.PI / 180); sS += p[1]; vS += p[2]; dS += d;
        let dp = Math.abs(p[0] - h0); if (dp > 180) dp = 360 - dp; if (dp < 16 && p[1] > 0.7 && p[2] > 180) core++;
        continue; }
      const q = hsv(b[i], b[i + 1], b[i + 2]); let dh = Math.abs(q[0] - h0); if (dh > 180) dh = 360 - dh;
      if (q[2] > 165 && q[1] > 0.5 && dh < 16) { all++; like[y * W + x] = 1; const cx = x >> 6, cy = (H - 1 - y) >> 6, k = cx + "," + cy; cells[k] = (cells[k] || 0) + 1; }
    }
    for (let y = y0; y <= y1; y++) for (let x = 0; x < W; x++) band += like[y * W + x];
    out[col] = { hue: nS ? Math.round((Math.atan2(hy, hx) * 180 / Math.PI + 360) % 360) : null, hue0: Math.round(h0), sat: nS ? +(sS / nS).toFixed(2) : 0, val: nS ? Math.round(vS / nS) : 0, contrast: nS ? Math.round(dS / nS) : 0, core, lit: nS, glowR: core ? +Math.sqrt(nS / core).toFixed(2) : null,
      signal: sig, like: all, likeInRows: band, where: Object.entries(cells).sort((p, q) => q[1] - p[1]).slice(0, 5).map(e => e[0] + ":" + e[1]).join(" ") };
  }
  lookDrawRead();
  return out;
}
// THE SHADOW UNDER HIM: today's (the sun's shadow pass) and the dusk's disc, each against the same frame without it
function duskShadow() {
  const diff = (off, on) => {
    const a = lookDrawRead().px; off(); let b; try { b = lookDrawRead().px; } finally { on(); }
    let n60 = 0, s60 = 0;
    for (let i = 0; i < b.length; i += 4) { const d = Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]); if (d > 60) { n60++; s60 += d; } }
    lookDrawRead();
    return [n60, n60 ? Math.round(s60 / n60) : 0];
  };
  if (typeof LOOK !== "undefined" && LOOK.isNew && lookAtmo.blob) return diff(() => { lookAtmo.blobOff = true; }, () => { lookAtmo.blobOff = false; });
  const cast = [];
  scene.traverse(o => { if (o.isLight && o.castShadow) cast.push(o); });
  return diff(() => { cast.forEach(o => { o.castShadow = false; }); lookDrawRead(); }, () => { cast.forEach(o => { o.castShadow = true; }); lookDrawRead(); });   // (every shadow in the frame, not his alone: an upper bound for the day)
}

async function side(browser, name, views, rows) {
  const seen = new Map();
  const { pg } = await openPage(browser, PORT, { old: true, q: "rig=1" + (name === "new" ? "" : "&look=v265"), width: W, height: H, log: seen });
  if (!rows.gl) { rows.gl = await rendererString(pg); console.log("GL:", rows.gl); }
  await pg.addScriptTag({ content: [LK.lookScene, LK.lookDrawRead, LK.lookPlane, LK.lookPts, LK.lookRunway, LK.lookHide, LK.lookSignals, LC.lcScene, duskView, duskSettle, duskMeasure, duskSignals3, duskShadow, duskLookalike].map(f => f.toString()).join("\n") });
  for (const view of views) {
    let r;
    try {
      const s = await pg.evaluate(v => duskView(v), view);
      await pg.evaluate(n => { window.__duskNight = n; }, arg("night", "") === "1");
      await pg.evaluate(() => duskSettle());
      if (process.argv.includes("--owners")) await pg.evaluate(() => { window.__duskOwners = true; });
      if (process.argv.includes("--breakdown")) await pg.evaluate(() => { window.__duskBreak = true; });
      r = await pg.evaluate(([d, v]) => duskMeasure(d, v), [DRAWS, view]);
      r.at = s.at; r.cam = s.cam; if (s.found) r.found = s.found;
      try { r.shadow = await pg.evaluate(() => duskShadow()); } catch (e) { r.shadow = String(e.message).slice(0, 120); }
      if (arg("eval", "")) console.log("EVAL " + view + "-" + name + ": " + JSON.stringify(await pg.evaluate(arg("eval", ""))));
    } catch (e) { r = { err: String(e.message).slice(0, 400) }; }
    const base = path.join(OUT, `${view}-${name}`);
    const tag = await pg.addStyleTag({ content: "body > *:not(#gl), body > *:not(#gl) * { visibility: hidden !important; opacity: 0 !important; transition: none !important; animation: none !important; }" });
    await pg.screenshot({ path: base + ".png" });
    await tag.evaluate(n => n.remove());
    if ((view === "seat" || view === "seatFar") && !r.err) {
      r.alike = {};
      for (const col of ["green", "amber", "red"]) {
        try { Object.assign(r.alike, await pg.evaluate(c => duskLookalike(c), col)); } catch (e) { r.alike[col] = String(e.message).slice(0, 200); }
        const tag2 = await pg.addStyleTag({ content: "body > *:not(#gl), body > *:not(#gl) * { visibility: hidden !important; opacity: 0 !important; transition: none !important; animation: none !important; }" });
        await pg.screenshot({ path: path.join(OUT, `${view}-${col}-${name}.png`) });
        await tag2.evaluate(n => n.remove());
      }
    }
    if (view === "street" && !r.err) { try { r.sig3 = await pg.evaluate(() => duskSignals3()); } catch (e) { r.sig3 = String(e.message).slice(0, 200); } }
    rows.push(Object.assign({ view, side: name }, r));
    console.log(`${view}-${name}: ${JSON.stringify(r)}`);
  }
  for (const [k, n] of seen) console.log(`  (${name}) x${n}  ${k.slice(0, 400)}`);
  await pg.close();
}

async function pairs(browser, views) {
  const pg = await browser.newPage({ viewport: { width: W * 2 + 12, height: H }, deviceScaleFactor: 1 });
  for (const v of views) {
    const a = path.join(OUT, `${v}-today.png`), b = path.join(OUT, `${v}-new.png`);
    if (!fs.existsSync(a) || !fs.existsSync(b)) continue;
    const u = f => "data:image/png;base64," + fs.readFileSync(f).toString("base64");
    await pg.setContent(`<body style="margin:0;background:#101014;display:flex;gap:12px"><img src="${u(a)}"><img src="${u(b)}"></body>`);
    await pg.waitForFunction(() => [...document.images].every(i => i.complete));
    await pg.screenshot({ path: path.join(OUT, `${v}-pair.png`) });
  }
  // sheet.png: the five NEW pictures at half size on one sheet (the loop's own look at a round)
  const cells = views.map(v => path.join(OUT, `${v}-new.png`)).filter(f => fs.existsSync(f));
  if (cells.length) {
    await pg.setViewportSize({ width: W / 2 * 3 + 8, height: Math.ceil(cells.length / 3) * (H / 2 + 4) });
    await pg.setContent(`<body style="margin:0;background:#101014;display:flex;flex-wrap:wrap;gap:4px">${cells.map(f => `<img width="${W / 2}" height="${H / 2}" src="data:image/png;base64,${fs.readFileSync(f).toString("base64")}">`).join("")}</body>`);
    await pg.waitForFunction(() => [...document.images].every(i => i.complete));
    await pg.screenshot({ path: path.join(OUT, "sheet.png") });
  }
  // strip.png (v265): the five blend pictures in one row, California's light on the left, New York's dusk on the right
  const strip = views.filter(v => /^blend[0-4]$/.test(v)).sort().map(v => path.join(OUT, `${v}-new.png`)).filter(f => fs.existsSync(f));
  if (strip.length) {
    await pg.setViewportSize({ width: strip.length * (W / 2 + 4), height: H / 2 });
    await pg.setContent(`<body style="margin:0;background:#101014;display:flex;gap:4px">${strip.map(f => `<img width="${W / 2}" height="${H / 2}" src="data:image/png;base64,${fs.readFileSync(f).toString("base64")}">`).join("")}</body>`);
    await pg.waitForFunction(() => [...document.images].every(i => i.complete));
    await pg.screenshot({ path: path.join(OUT, "strip.png") });
  }
  await pg.close();
}

module.exports = { duskView, duskSettle, duskMeasure, duskLookalike };
if (require.main === module) (async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = serve(ROOT, PORT), browser = await launch(GL);
  const rows = [];
  let code = 0;
  try {
    for (const s of SIDES) await side(browser, s, VIEWS, rows);
    await pairs(browser, VIEWS);
    fs.writeFileSync(path.join(OUT, "renders.json"), JSON.stringify({ gl: rows.gl, rows }, null, 1));
  } catch (e) { console.error(e); code = 1; }
  await browser.close(); srv.close();
  process.exit(code);
})();
