"use strict";
// THE DUSK'S OWN CHECKS (v263; `?look=new` only: New York at dusk, lookdusk.js). What the look must never cost him.
//
//   node scripts/run_module.js dusk_checks            (under the test lock, as every module)
//
//   DK1  THE SIGNALS ARE NEVER CULLED. From the driving seat at the stop line and one block back, reached the way the
//        render tool reaches them (a flight over the river first: round 63 lost the lenses after one), the three
//        lenses of the facing head and the lit disc are DRAWN (each hidden in turn, the frame changes), and no part of
//        the signals (lights.js's group) is on the cull's list -- with the cull's numbers as shipped and tightened the
//        way round 63 tightened them.
//   DK2  THE CULL HIDES NOTHING BETWEEN FRAMES. After a frame in which the cull has hidden something: (a) every
//        object's `layers` is its own again and on the layer it was built on; (b) a `.clone()` of a hidden object is
//        drawn when it is put in front of him; (c) a THREE.Raycaster finds a hidden object; (d) a clone of an instanced
//        field the cull has measured does not throw in the next frames; (e) while the picture is drawn the hidden
//        things are not (the draw count is lower with the cull than without).
//   DK3  (solids, see below)   DK4  (the bench's hook)   DK5  (at most 300 draw calls in each fixed view, both ways)
//   DK6  THE CULL AND THE MERGED DRAWS (perf.js, v263) SHARE A DRAW (v264). Both hide a thing by its `layers` for the
//        length of a draw. At the five views, the iPad both ways: no batch is dissolved by the cull, no stand-in of
//        either is left on anything, the draw count with both is at most the cull's alone and the budget, the merged
//        picture is the unmerged one, a clone of a mesh both hold is drawn and a ray finds the original.
const DR = require("./dusk/dusk_renders.js");
const { fastSkip } = require("./harness_tiers.js");
const DRAWS_MAX = 300;   // the parent's budget (his iPad: 51 fps at 587 draws; at most 300 a view)
const LK = require("./look_checks.js"), LC = require("./lookcity_checks.js");
const J = o => JSON.stringify(o).slice(0, 1200);

// DK1: the least the lenses and the lit disc change the frame when hidden (pixels differing by more than 12; measured
// 2026-12-15 on Metal and SwiftShader, about a third of what was measured)
const LENS_MIN = { seat: 300, seatFar: 25 }, DISC_MIN = { seat: 150, seatFar: 25 };

// ---- in the page ----
function dkPump(n) { for (let i = 0; i < n; i++) { const q = window.__rafQueue; window.__rafQueue = []; window.__simTime += 1000 / 60; for (const cb of q) cb(window.__simTime); } }
function dkCulled(o) { const C = lookAtmo.cull; return o.layers.mask !== 1 || !!(C && C.off && C.off.has(o)); }
// the seat at the stop line (or a block back), a signal colour held, the dusk settled
function dkSignals(view, tight) {
  const K = TUNE.dusk.cull, keep = [K.pxUnlit, K.back];
  if (tight) { K.pxUnlit = 1.8; K.back = 1.12; }
  try {
    duskView("river"); duskSettle();
    duskView(view);
    for (let i = 0; i < lights.junctions.length; i++) ltForce(i, "allRedA");
    dkPump(2); duskSettle();
    const m = lights.lampMesh, D = lookAtmo.sigDisc && lookAtmo.sigDisc.m, out = { view, tight: !!tight, tries: 0 };
    // (the street's own traffic may stand between him and the head: wait for it to move on, a few times)
    for (; out.tries < 5; out.tries++) {
      out.lens = lookHide([m]).n;
      out.disc = D ? lookHide([lights.glows.red, lights.glows.amber, lights.glows.green]).n : -1;   // (a field somebody hides gives no disc; the halos themselves are not drawn at dusk)
      if (out.lens > 0 && out.disc > 0) break;
      dkPump(90); for (let i = 0; i < lights.junctions.length; i++) ltForce(i, "allRedA"); dkPump(2); duskSettle();
    }
    { const v = new THREE.Vector3(); let on = 0, near = 1e9; for (const j of lights.junctions) if (j.awake) for (const l of j.lamps) { v.set(l.x, l.y, l.z); const d = v.distanceTo(camera.position); v.project(camera); if (v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1) { on++; if (d < near) near = d; } } out.onScreen = on; out.nearest = Math.round(near); }
    out.at = [Math.round(state.x), Math.round(state.z)];
    const parts = []; lights.g.traverse(o => { if (o !== lights.g && (o.isMesh || o.isPoints) && o !== lights.glows.red && o !== lights.glows.amber && o !== lights.glows.green) parts.push(o); });
    out.parts = parts.length;
    out.culled = parts.filter(dkCulled).length + (D && dkCulled(D) ? 1 : 0);
    out.instColor = !!m.instanceColor; out.count = m.count;
    return out;
  } finally { K.pxUnlit = keep[0]; K.back = keep[1]; }
}
// DK2: what the cull has hidden in this view, and what becomes of a clone, a ray, the layers
function dkCullHidden() {
  duskView("river"); duskSettle();
  const C = lookAtmo.cull, out = {};
  const hid = [], inst = [];
  scene.traverse(o => { if (!o.isMesh) return; const off = C.off ? C.off.has(o) : o.layers.mask === (1 << (TUNE.dusk.cull.layer || 7)); if (off) (o.isInstancedMesh ? inst : hid).push(o); });
  out.hidden = hid.length; out.hiddenInst = inst.length;
  // (a) between frames: what the cull holds hidden is on the world's layer with a Layers of its own, and a drawn frame
  // leaves every object in the scene with the very `layers` it had
  let odd = 0; for (const o of hid.concat(inst)) if (!(o.layers instanceof THREE.Layers) || o.layers.mask !== 1) odd++;
  { const was = new Map(); scene.traverse(o => was.set(o, [o.layers, o.layers.mask])); lookDrawRead(); scene.traverse(o => { const w = was.get(o); if (w && (w[0] !== o.layers || w[1] !== o.layers.mask)) odd++; }); }
  out.oddLayers = odd;
  // (e) the hidden are not drawn
  const info = renderer.info, calls = () => { info.autoReset = false; info.reset(); lookDrawRead(); const c = info.render.calls; info.autoReset = true; return c; };
  out.calls = calls();
  const K = TUNE.dusk.cull; K.on = false; lookDuskCull(true); out.callsNoCull = calls(); K.on = true; lookDuskCull(true); lookDuskCull(true); out.callsAgain = calls();
  // (b) a clone of a hidden mesh, put 30 m in front of him, is drawn; (c) a ray finds the hidden mesh itself
  const h = hid.find(o => o.geometry && o.geometry.boundingSphere && o.geometry.boundingSphere.radius > 0.2);
  if (h) {
    const c = h.clone(); c.material = new THREE.MeshBasicMaterial({ color: 0xff00ff, fog: false }); c.frustumCulled = false;
    const f = new THREE.Vector3(); camera.getWorldDirection(f);
    c.position.copy(camera.position).addScaledVector(f, 30); c.scale.setScalar(4 / h.geometry.boundingSphere.radius); c.rotation.set(0, 0, 0);
    scene.add(c); c.updateMatrixWorld(true);
    out.cloneMask = c.layers.mask;
    out.clonePx = lookHide([c]).n;       // (drawn straight away: the frame differs with it and without it)
    scene.remove(c);
    const w = new THREE.Vector3(); h.updateMatrixWorld(true); w.copy(h.geometry.boundingSphere.center).applyMatrix4(h.matrixWorld);
    const rc = new THREE.Raycaster(camera.position.clone(), w.clone().sub(camera.position).normalize());
    const side = [].concat(h.material).map(m => m.side); [].concat(h.material).forEach(m => { m.side = THREE.DoubleSide; });
    out.rayHits = rc.intersectObject(h, false).length;
    [].concat(h.material).forEach((m, i) => { m.side = side[i]; });
  }
  // (d) a clone of a measured instanced field: the cull's next frames do not throw
  const im = (C.inst || []).find(o => o.count > 0);
  if (im) {
    const c2 = im.clone(); scene.add(c2);
    try { lookDuskCull(true); lookDrawRead(); lookDuskCull(true); lookDrawRead(); out.instClone = "ok"; } catch (e) { out.instClone = String(e.message).slice(0, 120); }
    scene.remove(c2); lookDuskCull(true);
  }
  out.frameErrors = window.__lp.frameErrors || 0;
  return out;
}

// DK4: the bench's hook, used the way bench.js uses it (spawn, apply, the path flown and drawn, undo)
function dkBench(secs) {
  const L = window.__lp, st = L.state, D = window.lookDuskBench, out = { has: !!D };
  if (!D) return out;
  out.available = D.available(); out.fns = ["apply", "undo", "draw"].every(k => typeof D[k] === "function") && !!D.path && typeof D.path.spawn === "function" && typeof D.path.input === "function";
  if (!out.available) return out;
  L.noRender = true;
  const before = { pr: renderer.getPixelRatio(), nightF: st.nightF, sky: st.sky, w: renderer.domElement.width };
  D.path.spawn(L); D.apply();
  out.applied = { pr: renderer.getPixelRatio(), nightF: +st.nightF.toFixed(3), duskF: lookDuskF(), w: renderer.domElement.width };
  const info = renderer.info, calls = () => { info.autoReset = false; info.reset(); D.draw(renderer); const c = info.render.calls; info.autoReset = true; return c; };
  const b0 = L.flags.exploded || 0; let alarm = 0, maxCalls = 0, minCalls = 1e9;
  const z0 = st.z, lm = ROUTE_LANDMARKS.find(l => l.name === "bridgeNY1"), v = new THREE.Vector3();
  out.ahead = [];
  for (let f = 0; f < secs * 60; f++) {
    D.path.input(L, f / 60); L.update(1 / 60);
    if (st.alarmOn) alarm++;
    if (f % 60 === 30) {
      const c = calls(); if (c > maxCalls) maxCalls = c; if (c < minCalls) minCalls = c;
      v.set(lm.x, lm.g.position.y + lm.g.userData.bridgeDeckY, lm.z).project(camera); out.ahead.push(v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1 ? 1 : 0);
    }
  }
  out.bangs = (L.flags.exploded || 0) - b0; out.exploding = !!st.exploding; out.alarm = alarm; out.flown = Math.round(z0 - st.z); out.toBridge = Math.round(st.z - lm.z);
  out.calls = [minCalls, maxCalls]; out.over = Math.round(st.y - TUNE.waterLevel);
  D.undo();
  out.undone = { pr: renderer.getPixelRatio() === before.pr, nightF: st.nightF === before.nightF || Math.abs(st.nightF - before.nightF) < 1e-9, sky: st.sky === before.sky, w: renderer.domElement.width === before.w, applied: D.applied() };
  out.frameErrors = L.frameErrors || 0;
  return out;
}

// DK6: the two hiders in one draw (v264). The dusk's cull and perf.js's merged draws, at a fixed view: the layers of
// everything after drawn frames, the draw counts and the picture with the merging on and off, a clone and a ray.
function dkTwo(view) {
  const L = window.__lp, info = renderer.info, K = TUNE.dusk.cull, out = { view };
  const calls = () => { info.autoReset = false; info.reset(); lookDrawRead(); const c = info.render.calls; info.autoReset = true; return c; };
  const diff = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 40) n++; return n; };
  const settlePerf = () => { PERF.flush(); for (let i = 0; i < TUNE.perf.stableFrames + 5; i++) { scene.updateMatrixWorld(); scene.onBeforeRender(renderer, scene, camera); } scene.onAfterRender(renderer, scene, camera); PERF.idle(); PERF.flush(); };
  // every object's `layers`: a batch's stand-in on a mesh no batch holds (never drawn again), the cull's stand-in left
  // behind, a batch's original without its stand-in, anything that is not a THREE.Layers
  const census = () => {
    const srcs = new Set(); for (const b of PERF.batches()) for (const s of b.srcs) srcs.add(s.o);
    const c = { orphan: 0, cullLeft: 0, lost: 0, odd: 0 };
    scene.traverse(o => { const l = o.layers; if (l.isLookDuskOff) c.cullLeft++; else if (!(l instanceof THREE.Layers)) c.odd++; else if (l.__ph && !srcs.has(o)) c.orphan++; });
    for (const o of srcs) if (!o.layers.__ph) c.lost++;
    return c;
  };
  duskView(view); duskSettle();
  PERF.wins[0].set(true); settlePerf(); duskSettle();
  const C = lookAtmo.cull, s0 = PERF.stats();
  // the case in question: originals of a batch that the cull, too, would hide
  let both = 0, pick = null, whole = 0;
  for (const b of PERF.batches()) { let n = 0; for (const s of b.srcs) if (C.off.has(s.o)) { n++; if (!pick && s.o.geometry.boundingSphere && s.o.geometry.boundingSphere.radius > 0.2) pick = s.o; } both += n; if (n === b.srcs.length) whole++; }
  out.batches = s0.batches; out.sources = s0.sources; out.both = both; out.wholeBatches = whole; out.cullOff = C.off.size;
  const held = PERF.batches().slice();
  for (let i = 0; i < 6; i++) lookDrawRead();
  const s1 = PERF.stats();
  out.dissolved = s1.dissolved - s0.dissolved; out.batchesAfter = s1.batches;
  // (which: a batch the game itself disturbs in a drawn frame is the game's to dissolve -- named, so it can be told from the cull's doing)
  { const now = new Set(PERF.batches()); out.gone = held.filter(b => !now.has(b)).map(b => { const o = b.srcs[0].o; let n = []; for (let p = o; p && p !== scene && n.length < 4; p = p.parent) n.push(p.name || p.type); return n.join("<") + " x" + b.srcs.length + (b.srcs.some(x => x.o.__pbNo) ? " (changed)" : "") + (b.mat.__pbNo ? " (material)" : ""); }).slice(0, 4); }
  out.census = census();
  out.callsOn = calls();
  const A = lookDrawRead().px, A1 = lookDrawRead().px;
  out.noise = diff(A, A1);
  // (e) a clone of an original both hiders hold is drawn; a ray finds the original
  if (pick) {
    const c = pick.clone(); c.material = new THREE.MeshBasicMaterial({ color: 0xff00ff, fog: false }); c.frustumCulled = false;
    const f = new THREE.Vector3(); camera.getWorldDirection(f);
    c.position.copy(camera.position).addScaledVector(f, 30); c.scale.setScalar(4 / pick.geometry.boundingSphere.radius); c.rotation.set(0, 0, 0);
    scene.add(c); c.updateMatrixWorld(true);
    out.cloneLayers = c.layers instanceof THREE.Layers && !c.layers.__ph && c.layers.mask === 1;
    out.clonePx = lookHide([c]).n;
    scene.remove(c);
    const w = new THREE.Vector3(); pick.updateMatrixWorld(true); w.copy(pick.geometry.boundingSphere.center).applyMatrix4(pick.matrixWorld);
    const rc = new THREE.Raycaster(camera.position.clone(), w.clone().sub(camera.position).normalize());
    const side = pick.material.side; pick.material.side = THREE.DoubleSide;
    out.rayHits = rc.intersectObject(pick, false).length;
    pick.material.side = side;
    settlePerf(); duskSettle();
  }
  // a hider that is nobody's (a tool, a pass to come) swaps a batched original's `layers` for a draw and puts back what
  // it found: the batch dissolves in that draw, and what is put back hides nothing afterwards
  { const b = PERF.batches().find(q => q.mesh.visible);
    if (b) {
      const o = b.srcs[0].o, keep = o.layers;
      o.layers = { mask: 0, test() { return false; } };
      try { lookDrawRead(); } finally { o.layers = keep; }
      const drawn = new Set(), rbd = renderer.renderBufferDirect;
      renderer.renderBufferDirect = function (cam, sc, geo, mat, obj) { drawn.add(obj); return rbd.apply(this, arguments); };
      const fc = o.frustumCulled; o.frustumCulled = false; K.on = false;   // (wherever it is, whatever its size: is it handed to the draw)
      try { lookRender(); } finally { renderer.renderBufferDirect = rbd; o.frustumCulled = fc; K.on = true; }
      out.foreign = { standIn: !!o.layers.__ph, held: !!o.__pb, drawn: drawn.has(o), orphan: census().orphan };
      settlePerf(); duskSettle();
    } }
  // the merging off: the cull alone (the draw count before v264's merge), and the picture
  PERF.wins[0].set(false); duskSettle();
  out.censusOff = census();
  out.callsOff = calls();
  const B = lookDrawRead().px;
  out.px40 = diff(A, B);
  // the cull off: the merged picture against the unmerged one, every speck drawn in both (the dusk's materials on a batch)
  K.on = false;
  try {
    duskSettle(); const B2 = lookDrawRead().px; out.callsOffNoCull = calls();
    PERF.wins[0].set(true); settlePerf(); duskSettle(); const A2 = lookDrawRead().px; out.callsOnNoCull = calls();
    out.px40NoCull = diff(A2, B2);
    if (out.px40NoCull) { const W = renderer.getContext().drawingBufferWidth; let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1; for (let i = 0; i < A2.length; i += 4) if (Math.abs(A2[i] - B2[i]) + Math.abs(A2[i + 1] - B2[i + 1]) + Math.abs(A2[i + 2] - B2[i + 2]) > 40) { const x = (i / 4) % W, y = Math.floor(i / 4 / W); if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } out.box = [x0, y0, x1, y1]; }
  } finally { K.on = true; }
  PERF.wins[0].set(true); settlePerf(); duskSettle();
  out.callsAgain = calls();
  out.censusEnd = census();
  // the cull's shared stand-in takes no write (race.js writes layers.mask on its venue pieces inside the draw)
  { LK_CULL_OFF.mask = 1; LK_CULL_OFF.set(0); LK_CULL_OFF.enable(0); out.sharedMask = LK_CULL_OFF.mask; out.sharedTest = LK_CULL_OFF.test(camera.layers); }
  out.frameErrors = L.frameErrors || 0;
  return out;
}

// (v266) the look is the game now: "his game today / without the param" in the checks below is `?look=v265`, the game
// as v265 shipped it (no dusk, the old renderer; look.js)
async function openV265(newPage, w, h) {
  const r = await newPage(w, h);
  await r.page.goto(r.page.url().replace(/[?#].*$/, "") + "?look=v265", { timeout: 120000 });
  await r.page.waitForFunction(() => !!window.__lp, null, { timeout: 180000 });
  await r.page.waitForFunction(() => !window.__lp.artReady || window.__lp.artReady(), null, { timeout: 180000 });
  return r;
}
async function open(newPage, w, h) {
  const r = await newPage(w, h);
  await r.page.goto(r.page.url().replace(/[?#].*$/, "") + "?look=new", { timeout: 120000 });
  await r.page.waitForFunction(() => !!window.__lp, null, { timeout: 180000 });
  await r.page.waitForFunction(() => !window.__lp.artReady || window.__lp.artReady(), null, { timeout: 180000 });
  await r.page.evaluate(() => window.__lp.api.skipScreens());
  await r.page.waitForFunction(() => typeof cities === "undefined" || Object.values(cities).every(c => c.ready || c.failed), null, { timeout: 120000 });
  await r.page.waitForFunction(() => typeof lookCity === "undefined" || lookCity.state === "off" || (lookCityUpdate(), lookCity.state !== "loading"), null, { timeout: 120000 });
  await r.page.addScriptTag({ content: [LK.lookScene, LK.lookDrawRead, LK.lookHide, LK.lookPlane, LK.lookPts, LC.lcScene, DR.duskView, DR.duskSettle, DR.duskMeasure, dkPump, dkCulled, dkSignals, dkCullHidden, dkBench, dkTwo, dkCullPlace, dkBlob, dkTable, dkPosts, dkBlendFly, dkPlaceView].concat(module.exports.pageFns || []).map(f => f.toString()).join("\n") });
  return r;
}

// ---- DK6: the cull and the merged draws in one draw (v264) ----
const TWO_VIEWS = ["river", "canyon", "roofs", "approach", "street"];
const PX40_MAX = 1500;     // pixels differing by more than 40 between the merged and the unmerged picture, the cull on: specks the cull hides one by one and a batch with something bigger in it draws whole -- more is drawn, never less (measured 2026-12-15: at most 851 of 967,600, the river upright; 431 the approach, 351 the canyon; 14 to 126 at the roofs and the street)
const PX40_SAME = 100;     // the same with the cull off: a batch under the dusk's materials is its originals (measured: 0 in nine of the ten, 30 in the canyon upright, in one small patch: `box` in the detail)
const BATCHES_MIN = 60;    // batches standing at each view once settled (measured: 189 at the river; with the two hiders undoing each other, 24)
async function dk6({ newPage, check, beat }) {
  // (v265) the fast tier: the river, landscape -- the two hiders meet in every view the same way (one
  // list, one stand-in); the nightly asks all five views both ways
  const fast = fastSkip("dusk_checks", "DK6 at the canyon, the roofs, the approach and the street, and all five views upright (the fast tier: the river, landscape)", "the cull and perf.js's batches meet through one stand-in and one list whatever the view; one view stands for the five per change");
  for (const [w, h] of fast ? [[1024, 768]] : [[1024, 768], [820, 1180]]) {
    const r = await open(newPage, w, h), all = [];
    for (const v of fast ? ["river"] : TWO_VIEWS) all.push(await r.page.evaluate(v => dkTwo(v), v));
    const tag = `(${w}x${h})`, clean = c => c.orphan === 0 && c.cullLeft === 0 && c.lost === 0 && c.odd === 0;
    const brief = all.map(o => J(o)).join("\n      ");
    check(`DK6 ${tag}: the cull and the merged draws meet -- in the ${fast ? "one view" : "five views"} there are batches, and originals of batches that the cull also holds too small to draw`,
      all.every(o => o.batches >= BATCHES_MIN) && all.every(o => o.both > 0), brief);
    check(`DK6 ${tag}: neither undoes the other -- at least ${BATCHES_MIN} batches stand at each view and six drawn frames leave them standing (at most two dissolved, the game's own doing), and afterwards every object's layers is its own: no batch's stand-in on a mesh no batch holds (it would never be drawn again), none of the cull's left behind (its shared stand-in takes no write: its mask reads 0 whatever is written to it), every original of a batch with its stand-in; the same with the merging off and on again`,
      all.every(o => o.sharedMask === 0 && o.sharedTest === false && o.batches >= BATCHES_MIN && o.dissolved <= 2 && o.batchesAfter >= o.batches - 2 && clean(o.census) && clean(o.censusOff) && clean(o.censusEnd) && o.frameErrors === 0), all.map(o => J({ view: o.view, batches: o.batches, dissolved: o.dissolved, gone: o.gone, census: o.census, off: o.censusOff, end: o.censusEnd })).join(" "));
    check(`DK6 ${tag}: the draws -- each view is drawn in at most ${DRAWS_MAX} draw calls with the merging on, never more than with the cull alone, and the same count when the merging has been off and on again`,
      all.every(o => o.callsOn > 50 && o.callsOn <= DRAWS_MAX && o.callsOn <= o.callsOff && Math.abs(o.callsAgain - o.callsOn) <= 12), all.map(o => `${o.view}: ${o.callsOn} merged, ${o.callsOff} the cull alone, ${o.callsOnNoCull} merged without the cull, ${o.callsOffNoCull} neither`).join("; "));
    check(`DK6 ${tag}: the picture -- a batch under the dusk's materials is its originals (the cull off: at most ${PX40_SAME} pixels differ by more than 40 between the merged frame and the unmerged), and with the cull on at most ${PX40_MAX} (two frames of one setting: the noise)`,
      all.every(o => o.px40NoCull <= PX40_SAME && o.px40 <= PX40_MAX && o.noise <= PX40_SAME), all.map(o => `${o.view}: ${o.px40NoCull} cull off${o.box ? " (box " + o.box.join(",") + ")" : ""}, ${o.px40} cull on, noise ${o.noise}`).join("; "));
    { const withPick = all.filter(o => o.clonePx !== undefined);
      check(`DK6 ${tag}: a clone of a mesh both hold (a batch's original the cull finds too small) has a plain layers of its own and is drawn in front of him, and a THREE.Raycaster finds the original`,
        withPick.length > 0 && withPick.every(o => o.cloneLayers && o.clonePx > 200 && o.rayHits > 0), withPick.map(o => J({ view: o.view, cloneLayers: o.cloneLayers, clonePx: o.clonePx, rayHits: o.rayHits })).join(" ")); }
    { const f = all.map(o => o.foreign).filter(Boolean);
      check(`DK6 ${tag}: a hider that is nobody's swaps a batched original's layers for one draw and puts back what it found -- the batch has dissolved, and the mesh is drawn in the next frame (what was put back hides nothing)`,
        f.length > 0 && f.every(x => !x.standIn && !x.held && x.drawn && x.orphan === 0), J(f)); }
    await r.ctx.close();
    beat("DK6 " + tag);
  }
}

// ---- DK8 (v265): THE SIGNALS TABLE. The parent: "At dusk he must read green, amber and red at least as easily as by
// day, from the driving seat." Each lit lamp's contrast (the mean change of the pixels it changes, against the same
// frame with the signals' lamps hidden: dusk_renders.js duskLookalike) at the stop line and one block back, the three
// colours, the iPad both ways -- his game by day (no param) against the look at each share of the way from
// California's day to New York's dusk (BLENDS). At dusk's own (1) the lit lamp is also a crisp disc of its colour
// (CORE_MIN pixels of the pure colour at the stop line, CORE_FAR one block back).
const CORE_MIN = 250, CORE_FAR = 90;
function dkTable(view, blends) {
  const out = {};
  for (const b of blends) {
    if (b === null) delete window.__duskBlend; else window.__duskBlend = b;
    duskView(view); duskSettle();
    const r = duskLookalike(), row = {};
    if (b === 1 && view === "seat" && typeof lookAtmo !== "undefined" && lookAtmo && lookAtmo.sigDisc) {
      // the lenses' own glass, and the lit lamps of his approach from the two kerb lanes (3.5 m either side)
      const c = lights.lampMesh.material.color, D = lookAtmo.sigDisc, K = TUNE.dusk.signal, st = window.__lp.state;
      out.lens = [c.r, c.g, c.b].map(v => +v.toFixed(3));
      out.orders = [lookAtmo.sigBack.m.renderOrder, D.m.renderOrder, Math.max.apply(null, lookAtmo.glows.map(g => g.renderOrder))];
      out.streetGlow = lookAtmo.glowMatStreet ? +lookAtmo.glowMatStreet.uniforms.uSeatW.value.toFixed(2) : null;
      const rx = Math.cos(st.heading), rz = -Math.sin(st.heading); let seen = 0, whole = 0;
      for (const side of [-3.5, 0, 3.5]) { const cx = camera.position.x + rx * side, cz = camera.position.z + rz * side;
        for (const j of lights.junctions) if (j.awake) for (const l of j.lamps) { const f = D.face.get(D.key(l.x, l.z)); if (!f) continue;
          const dx = cx - l.x, dz = cz - l.z, d = Math.hypot(dx, dz); if (d > 45 || d < 4) continue;
          const cs = (dx * f[0] + dz * f[1]) / d; if (cs < Math.cos(50 * Math.PI / 180)) continue;   // within 50 degrees of the head's axis: its normal viewing cone
          seen++; const t = Math.min(1, Math.max(0, (cs - K.cone[0]) / (K.cone[1] - K.cone[0]))); if (t * t * (3 - 2 * t) >= 0.95) whole++; } }
      out.kerb = [seen, whole];
    }
    for (const c of ["green", "amber", "red"]) row[c] = r[c] ? [r[c].contrast, r[c].core, r[c].lit] : null;
    out[b === null ? "day" : b] = row;
  }
  delete window.__duskBlend;
  out.frameErrors = window.__lp.frameErrors || 0;
  return out;
}
async function dk8({ newPage, check, beat, blends, sizes }) {
  // every share of the way from California's day (0) to New York's dusk (1); the fast tier the two ends and the middle
  const BL = blends || (fastSkip("dusk_checks", "DK8 by day, a half and three quarters of the way from day to dusk (the fast tier: a quarter of the way, where the signals stand out least, and the dusk)", "the halo thins and the disc comes in by one eased number; its weakest place and its end are measured per change") ? [0.25, 1] : [0, 0.25, 0.5, 0.75, 1]), T = {};
  const fast = !sizes && fastSkip("dusk_checks", "DK8, the signals table, upright (the fast tier measures it landscape)", "the lamps and their discs are the same objects either way; the upright picture is taller, never tighter");
  for (const [w, h] of sizes || (fast ? [[1024, 768]] : [[1024, 768], [820, 1180]])) {
    const tag = w + "x" + h; T[tag] = {};
    const d = await openV265(newPage, w, h);
    await d.page.evaluate(() => window.__lp.api.skipScreens());
    await d.page.waitForFunction(() => typeof cities === "undefined" || Object.values(cities).every(c => c.ready || c.failed), null, { timeout: 120000 });
    await d.page.addScriptTag({ content: [LK.lookScene, LK.lookDrawRead, LK.lookHide, LC.lcScene, DR.duskView, DR.duskSettle, DR.duskLookalike, dkTable].map(f => f.toString()).join("\n") });
    const n = await open(newPage, w, h);
    await n.page.addScriptTag({ content: [DR.duskLookalike, dkTable].map(f => f.toString()).join("\n") });
    for (const view of ["seat", "seatFar"]) {
      const day = (await d.page.evaluate(v => dkTable(v, [null]), view)).day, dusk = await n.page.evaluate(([v, b]) => dkTable(v, b), [view, BL]);
      T[tag][view] = { day, dusk };
      for (const b of BL) {
        const bad = ["green", "amber", "red"].filter(c => !(day[c] && dusk[b] && dusk[b][c] && dusk[b][c][0] >= day[c][0] && (b !== 1 || dusk[b][c][1] >= (view === "seat" ? CORE_MIN : CORE_FAR))));
        check(`DK8 ${tag}: the signals from the driving seat ${view === "seat" ? "at the stop line" : "one block back"}, ${b === 1 ? "New York's dusk" : b === 0 ? "the look by day (California)" : "the light " + b + " of the way from day to dusk"} -- green, amber and red each stand out at least as much as in his game by day${b === 1 ? ", each a crisp disc of its own colour (" + (view === "seat" ? CORE_MIN : CORE_FAR) + " pixels of it or more)" : ""}`,
          bad.length === 0 && dusk.frameErrors === 0, J({ bad, day, look: dusk[b] }));
      }
      if (view === "seat" && BL.includes(1)) {
        const pure = ["green", "amber", "red"].map(c => +(dusk[1][c][1] / Math.max(1, dusk[1][c][2])).toFixed(2));
        check(`DK8 ${tag}: at the stop line no other light is on the lit lens -- the signals' backing and disc are drawn after every lamp glow the dusk adds, the street's own lamps are tamed from the seat, and at least 0.75 of each lit lamp's pixels are its pure colour (the rest its own rim)`,
          dusk.orders && dusk.orders[0] > dusk.orders[2] && dusk.orders[1] > dusk.orders[0] && dusk.streetGlow > 0.2 && pure.every(p => p >= 0.75), J({ orders: dusk.orders, streetGlow: dusk.streetGlow, pure }));
        check(`DK8 ${tag}: an unlit lens is neutral dark glass (no tint of its own colour, nothing coloured edge-on), and from either kerb lane at the stop line every lamp of a head within 50 degrees of its axis is drawn whole`,
          dusk.lens && dusk.lens.every(v => v <= 0.02) && dusk.kerb && dusk.kerb[0] >= 6 && dusk.kerb[1] === dusk.kerb[0], J({ lens: dusk.lens, kerb: dusk.kerb }));
      }
    }
    await d.ctx.close(); await n.ctx.close();
    beat("DK8 " + tag);
  }
  console.log("INFO  DK8 table [contrast, pure-colour pixels, lit pixels]: " + JSON.stringify(T));
}
// ---- DK10 (v265): THE LIGHT IS A FUNCTION OF WHERE HE IS. The parent: "New York is always at dusk; California stays as
// sunny as it is today; London keeps its current light for now ... The change of light between places must be gradual
// as he travels, never a snap." A straight flight from California to New York at FLY_V m/s, every frame his game's
// own: the time of day never goes back, and from one frame to the next no colour of the sky or the fog, no light's
// strength, no share of the dusk moves by more than STEP_MAX; the same flown back, and to and fro across each edge of
// the blend. No program is compiled again for it (the third leg, over ground already seen: not one material's version
// moves, the sun's castShadow is never switched). Put somewhere (the picker, a relaunch) the light is that place's at once.
const FLY_V = 150, STEP_MAX = 0.012;
function dkBlendFly(FLY_V) {
  const L = window.__lp, st = L.state, P = lookDuskBand(), out = { legs: [] };
  L.api.skipScreens(); L.api.setVehicle("prop"); L.api.setView(true); L.api.spawnAt(0, 0); st.spaceF = 0; dkPump(5);
  L.api.setThrottle(true); L.api.clearStick();
  const put = z => { st.phase = "AIRBORNE"; st.x = 620; st.y = 420; st.z = z; st.heading = Math.PI; st.pitch = 0; st.roll = 0; st.bank = 0; st.speed = TUNE.cruiseSpeed; st.exploding = false; };
  const read = () => {
    const f = scene.fog, s = sunLight, h = hemiLight, U = skyUniforms, v = [st.nightF, lookAtmo.u.value[2], lookAtmo.u2.value[0], s.intensity / 3, h.intensity / 3, f.near / 20000, f.far / 20000, sunDir.y,
      f.color.r, f.color.g, f.color.b, s.color.r, s.color.g, s.color.b, h.color.r, h.color.g, h.color.b, U.topColor.value.r, U.topColor.value.g, U.topColor.value.b, U.horizonColor.value.r, U.horizonColor.value.g, U.horizonColor.value.b];
    return v;
  };
  const NAMES = ["nightF", "dusk share", "shadow gone", "sun", "hemi", "fog near", "fog far", "sun height", "fog r", "fog g", "fog b", "sun r", "sun g", "sun b", "sky light r", "sky light g", "sky light b", "top r", "top g", "top b", "horizon r", "horizon g", "horizon b"];
  const vers = () => { const m = new Map(); scene.traverse(o => { if (o.material) for (const x of [].concat(o.material)) if (x) m.set(x, x.version); }); return m; };
  const leg = (name, z0, z1, drawEvery) => {
    const step = FLY_V / 60 * Math.sign(z1 - z0), r = { name, frames: 0, max: 0, what: null, up: 0, down: 0, cast: new Set(), auto: new Set() };
    L.noRender = true; put(z0); dkPump(90);   // (he is put there: the place's light at once, and its eases settled)
    const before = vers(); let last = read(), n0 = last[0];
    for (let z = z0; (z1 - z) * step > 0; z += step) {
      put(z); dkPump(1);
      if (drawEvery && r.frames % drawEvery === 0) lookDrawRead();
      const now = read();
      for (let i = 0; i < now.length; i++) { const d = Math.abs(now[i] - last[i]); if (d > r.max) { r.max = d; r.what = NAMES[i] + " at z " + Math.round(z); } }
      if (now[0] - last[0] > 1e-4) r.up++; else if (now[0] - last[0] < -1e-4) r.down++;   // (under 0.0001 a frame: the tail of an ease settling)
      last = now; r.frames++; r.cast.add(sunLight.castShadow); r.auto.add(renderer.shadowMap.enabled);
    }
    let moved = 0; for (const [m, v] of vers()) if (before.has(m) && before.get(m) !== v) moved++;
    r.back = Math.min(r.up, r.down);   // (frames the time of day went against its own way on this leg)
    r.recompiled = moved; r.cast = [...r.cast]; r.enabled = [...r.auto]; delete r.auto; r.max = +r.max.toFixed(5); r.from = +n0.toFixed(3); r.to = +last[0].toFixed(3);
    out.legs.push(r); return r;
  };
  const A = P[0] - 500, B = P[1] + 500;
  leg("California to New York", A, B, 40);
  leg("New York back to California", B, A, 40);
  leg("California to New York again", A, B, 40);
  // to and fro across each edge of the blend, and of New York's far side
  for (const e of [P[0], P[1], P[2], P[3]]) { leg("out over the edge at z " + e, e - 60, e + 60, 0); leg("back over the edge at z " + e + " (back)", e + 60, e - 60, 0); }
  // put somewhere: that place's light at once
  put(-TUNE.routeLength / 2); dkPump(2); out.cutCA = +st.nightF.toFixed(3);
  put(4800); dkPump(2); out.cutNY = +st.nightF.toFixed(3);
  put(TUNE.london.airport.cz); dkPump(2); out.cutLondon = +st.nightF.toFixed(3);
  out.duskF = TUNE.dusk.f; out.shadowFade = lookAtmo.shadowFade; out.programs = renderer.info.programs.length;
  out.frameErrors = L.frameErrors || 0;
  return out;
}
// a place's picture as a 64 x 48 grid of mean colours, its draw calls, and what light it is drawn in
function dkPlaceView(x, y, z, heading, pitch) {
  const L = window.__lp, st = L.state;
  window.__lookCam = null; L.noRender = true;
  L.api.skipScreens(); L.api.setVehicle("prop"); L.api.setView(true); L.api.spawnAt(0, 0); st.spaceF = 0; dkPump(5);
  L.api.setThrottle(true); L.api.clearStick();
  const fx = -Math.sin(heading), fz = -Math.cos(heading);
  for (let i = 90; i >= 0; i--) { st.phase = "AIRBORNE"; st.x = x - fx * i * 0.9; st.y = y; st.z = z - fz * i * 0.9; st.heading = heading; st.pitch = pitch || 0; st.roll = 0; st.speed = TUNE.cruiseSpeed; st.exploding = false; dkPump(1); }
  if (typeof cityUpdate === "function") cityUpdate(1);
  duskSettle();
  const info = renderer.info; info.autoReset = false; info.reset(); const A = lookDrawRead(); const calls = info.render.calls; info.autoReset = true;
  const GW = 64, GH = 48, g = new Array(GW * GH * 3).fill(0), cw = A.W / GW, ch = A.H / GH, cnt = new Array(GW * GH).fill(0);
  for (let yy = 0; yy < A.H; yy += 2) for (let xx = 0; xx < A.W; xx += 2) { const c = Math.min(GH - 1, Math.floor(yy / ch)) * GW + Math.min(GW - 1, Math.floor(xx / cw)), i = (yy * A.W + xx) * 4; g[c * 3] += A.px[i]; g[c * 3 + 1] += A.px[i + 1]; g[c * 3 + 2] += A.px[i + 2]; cnt[c]++; }
  for (let c = 0; c < GW * GH; c++) for (let k = 0; k < 3; k++) g[c * 3 + k] = Math.round(g[c * 3 + k] / Math.max(1, cnt[c]));
  return { calls, grid: g, nightF: +st.nightF.toFixed(3), pr: renderer.getPixelRatio(), cast: sunLight.castShadow, gone: typeof lookAtmo !== "undefined" && lookAtmo ? +lookAtmo.u2.value[0].toFixed(3) : null, culled: typeof lookAtmo !== "undefined" && lookAtmo && lookAtmo.cull ? lookAtmo.cull.off.size : 0, frameErrors: L.frameErrors || 0 };
}
const PLACES = {   // [x, y above the sea, z, heading, pitch]: an airfield, a city and a coast view of each place that is not New York
  "California's airfield": [0, 130, -5100, Math.PI, -4], "California's city": [640, 190, -4200, Math.PI, -6], "California's coast": [-900, 160, -3600, Math.PI, -3],
  "London's airfield": [0, 130, 12400, 0, -4], "London's city": [-800, 200, 13300, 0, -6], "London's coast": [-600, 160, 10900, 0, -3],
};
const CA_MEAN_MAX = 15, CA_CELL_MAX = 0.02;   // the look's California against his game's: mean difference of the grid's cells (a channel, of 255), and the share of cells off by more than 40 (measured 9.4 to 10.8 and 0.1% to 0.4%: the look's own sky, light rig and sea are a shade off his game's, nothing of the dusk)
async function dk10({ newPage, check, beat }) {
  const r = await open(newPage, 1024, 768);
  const f = await r.page.evaluate(v => dkBlendFly(v), FLY_V);
  const L3 = f.legs.slice(0, 3), edges = f.legs.slice(3);
  check(`DK10: flying from California to New York at ${FLY_V} m/s the light comes gradually -- the time of day goes from the day's to the dusk's and never back, and from one frame to the next nothing of the sky, the fog or the lights moves by more than ${STEP_MAX}; the same flown back`,
    L3[0].from < 0.01 && Math.abs(L3[0].to - f.duskF) < 0.01 && L3[1].to < 0.01 && L3.every(l => l.frames > 1500 && l.back === 0 && l.max <= STEP_MAX) && f.frameErrors === 0, J(L3));
  check(`DK10: no snap and no flicker at a boundary -- to and fro across each edge of the blend (and of New York's far side) nothing moves by more than ${STEP_MAX} a frame`,
    edges.length === 8 && edges.every(l => l.max <= STEP_MAX), J(edges.map(l => [l.name, l.max, l.what])));
  check("DK10: the blend compiles nothing again -- flown a third time over ground already seen, not one material's version moves and the sun's castShadow and the shadow map are never switched (the shadows fade by a uniform)",
    f.shadowFade === true && L3[2].recompiled === 0 && L3.every(l => l.cast.length === 1 && l.enabled.length === 1), J({ shadowFade: f.shadowFade, legs: L3.map(l => [l.name, l.recompiled, l.cast, l.enabled]), programs: f.programs }));
  check("DK10: put somewhere, he finds that place's light there at once (a card of the picker and a relaunch are a cut) -- California the day, New York the dusk, London the day",
    f.cutCA < 0.01 && Math.abs(f.cutNY - f.duskF) < 0.01 && f.cutLondon < 0.01, J({ CA: f.cutCA, NY: f.cutNY, London: f.cutLondon }));
  beat("DK10 flight");
  if (fastSkip("dusk_checks", "DK10's pictures of California and London under the param against his game today", "the flight above already says the light over them is the day's; the pictures are a second page and a minute")) { await r.ctx.close(); return; }
  // the places that are not New York, under the param and without it
  const d = await openV265(newPage, 1024, 768);
  await d.page.evaluate(() => window.__lp.api.skipScreens());
  await d.page.waitForFunction(() => typeof cities === "undefined" || Object.values(cities).every(c => c.ready || c.failed), null, { timeout: 120000 });
  await d.page.addScriptTag({ content: [LK.lookDrawRead, DR.duskSettle, dkPump, dkPlaceView].map(x => x.toString()).join("\n") });
  const rows = {};
  for (const name in PLACES) {
    const a = await d.page.evaluate(p => dkPlaceView.apply(null, p), PLACES[name]), b = await r.page.evaluate(p => dkPlaceView.apply(null, p), PLACES[name]);
    let sum = 0, off = 0; const n = a.grid.length / 3;
    for (let c = 0; c < n; c++) { const dd = (Math.abs(a.grid[c * 3] - b.grid[c * 3]) + Math.abs(a.grid[c * 3 + 1] - b.grid[c * 3 + 1]) + Math.abs(a.grid[c * 3 + 2] - b.grid[c * 3 + 2])) / 3; sum += dd; if (dd > 40) off++; }
    rows[name] = { today: a.calls, look: b.calls, mean: +(sum / n).toFixed(1), off: +(off / n).toFixed(3), nightF: b.nightF, gone: b.gone, culled: b.culled, cast: [a.cast, b.cast], pr: [a.pr, b.pr], errs: a.frameErrors + b.frameErrors };
  }
  await d.ctx.close(); await r.ctx.close();
  console.log("INFO  DK10 places [draw calls today / under the param, mean cell difference, share of cells off by more than 40]: " + JSON.stringify(rows));
  const all = Object.values(rows);
  check("DK10: California and London under the param are drawn by day -- the time of day is the day's, the sun's shadows whole, nothing held hidden by the dusk's cull, no frame error",
    all.every(x => x.nightF < 0.01 && x.gone === 0 && x.culled === 0 && x.cast[1] === x.cast[0] && x.errs === 0), J(rows));
  check(`DK10: California under the param against his game today -- each view's picture within the stated tolerance (the 64 x 48 grid's cells differ by at most ${CA_MEAN_MAX} of 255 on average, at most ${CA_CELL_MAX * 100}% of them by more than 40)`,
    Object.keys(rows).filter(k => /California/.test(k)).every(k => rows[k].mean <= CA_MEAN_MAX && rows[k].off <= CA_CELL_MAX), J(Object.fromEntries(Object.entries(rows).map(([k, v]) => [k, [v.today, v.look, v.mean, v.off]]))));
  beat("DK10 places");
}
// ---- DK9 (v265): a post is never an invisible wall, a wake has no stairs, the cabin is not a black hole ----
function dkPosts() {
  const out = {}, S = lookAtmo;
  // what hiding `objs` changes: how many pixels, their mean change, the share of them darker than 30 as drawn
  const seen = objs => {
    // (hidden by their materials: the dusk's own frame sets a post mesh's `visible` by his distance, every frame)
    const mats = [...new Set(objs.flatMap(o => { const l = []; o.traverse(c => { if (c.material) l.push(...[].concat(c.material)); }); return l; }))];
    const a = lookDrawRead().px, vis = mats.map(m => m.visible); mats.forEach(m => { m.visible = false; });
    let b; try { b = lookDrawRead().px; } finally { mats.forEach((m, i) => { m.visible = vis[i]; }); }
    let n = 0, s = 0, dark = 0;
    for (let i = 0; i < b.length; i += 4) { const d = Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]); if (d > 12) { n++; s += d; if (Math.max(a[i], a[i + 1], a[i + 2]) < 30) dark++; } }
    lookDrawRead();
    return { n, mean: n ? Math.round(s / n) : 0, dark: n ? +(dark / n).toFixed(2) : 0 };
  };
  duskView("street"); duskSettle();
  const posts = []; scene.traverse(o => { if (o.isMesh && o.userData.lookDusk && o.material && o.material.isMeshLambertMaterial && o.material.vertexColors) posts.push(o); });
  out.meshes = posts.length;
  out.street = seen(posts);
  window.__duskAlt = 6; duskView("runwayLow"); duskSettle(); window.__duskAlt = 0; out.field = seen(posts);
  duskView("seat"); duskSettle(); out.cabin = typeof car !== "undefined" && car.cabin ? seen([car.cabin]) : null;
  out.wake = /lump/.test(lookDuskWakeGLSL().pars + lookDuskWakeGLSL().main) ? "lump" : "smooth";
  out.frameErrors = window.__lp.frameErrors || 0;
  return out;
}
async function dk9({ newPage, check, beat, page }) {
  const r = page ? null : await open(newPage, 1024, 768);
  const p = await (page || r.page).evaluate(() => dkPosts());
  if (r) await r.ctx.close();
  check("DK9: a lamp post and a mast are seen now that they are solid -- from the street and from low over the airfield the dusk's posts change at least 150 pixels of the picture by 40 or more on average (a shaft lighter than the dusk behind it), and at most a third of them are near black",
    p.meshes >= 2 && p.street.n >= 150 && p.street.mean >= 40 && p.street.dark <= 0.34 && p.field.n >= 150 && p.field.mean >= 40 && p.field.dark <= 0.34 && p.frameErrors === 0, J(p));
  check("DK9: the two boats' wakes are drawn with a smooth edge (no wobble taken from the sea's blocky noise)", p.wake === "smooth", J({ wake: p.wake }));
  check("DK9: from the driving seat the cabin and the steering wheel are not near black (at most a quarter of the cabin's pixels darker than 30)", p.cabin && p.cabin.n > 2000 && p.cabin.dark <= 0.25, J(p.cabin));
  beat("DK9");
}
// ---- DK7 (v265): the shadow under him -- his height cue near the ground, never a black hole from altitude ----
function dkBlob() {
  const out = { alt: {} }, B = () => lookAtmo.blob;
  const px = () => {
    const a = lookDrawRead().px; lookAtmo.blobOff = true; let b; try { b = lookDrawRead().px; } finally { lookAtmo.blobOff = false; }
    let n = 0, s = 0; for (let i = 0; i < b.length; i += 4) { const d = Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]); if (d > 24) { n++; s += d; } }
    lookDrawRead();
    return { n, mean: n ? Math.round(s / n) : 0, op: +B().m.material.uniforms.uOp.value.toFixed(3), vis: B().m.visible };
  };
  // over the runway at these heights (m over the asphalt), the touchdown first
  for (const alt of [TUNE.gearHeight + 0.05, 3, 6, 12, 27, 46, 110]) { window.__duskAlt = alt; duskView("runwayLow"); duskSettle(); out.alt[alt === TUNE.gearHeight + 0.05 ? 0 : alt] = px(); }
  window.__duskAlt = 0;
  for (const v of ["river", "canyon", "roofs"]) { duskView(v); duskSettle(); out[v] = px(); }
  // on the steepest open land: the whole disc is drawn (as many pixels as with no depth test at all)
  // (the view is 7 m over the slope, under the plane's own floor: its last frame banged him. Put back 3 m higher and flown on two frames.)
  { const s = duskView("slope"), st = window.__lp.state; out.slopeAt = s.found || null;
    if (s.found) { st.exploding = false; st.phase = "AIRBORNE"; st.x = s.found.x; st.z = s.found.z; st.y = s.found.y + 3; st.heading = s.found.hd; st.pitch = 0; st.speed = TUNE.cruiseSpeed; dkPump(2); st.exploding = false; }
    duskSettle(); }
  const M = B().m.material; out.offset = M.polygonOffset === true ? [M.polygonOffsetFactor, M.polygonOffsetUnits] : false;
  { const hid = []; vehicleModel.traverse(o => { if (o.isMesh && o.visible) { o.visible = false; hid.push(o); } });   // (his own plane stands in front of part of it)
    out.slope = px().n; M.depthTest = false; out.slopeAll = px().n; M.depthTest = true; M.polygonOffset = false; out.slopeNoOffset = px().n; M.polygonOffset = true; TUNE.dusk.blob.lift += 1; out.slopeHigh = px().n; TUNE.dusk.blob.lift -= 1; for (const o of hid) o.visible = true; }
  out.frameErrors = window.__lp.frameErrors || 0;
  return out;
}
async function dk7({ newPage, check, beat, page }) {
  const r = page ? null : await open(newPage, 1024, 768);
  const b = await (page || r.page).evaluate(() => dkBlob());
  if (r) await r.ctx.close();
  const A = b.alt, low = Object.keys(A).map(Number).filter(h => h <= 6), LAND_PX = 150;   // (0: the touchdown itself, his wheels on the asphalt)
  check(`DK7: the shadow under him is his height cue -- on the runway at touchdown and to 6 m over it the disc is strong (at least 0.85 dark) and big in the picture (at least ${LAND_PX} pixels changed), and still plain at 12 m (at least 0.5)`,
    low.length >= 3 && low.every(h => A[h].vis && A[h].op >= 0.85 && A[h].n >= LAND_PX) && A[12].op >= 0.5 && A[12].n >= LAND_PX && b.frameErrors === 0, J(b.alt));
  check("DK7: from altitude it is never a black hole -- darker the lower he is, at most 0.35 at 27 m, at most 0.12 at 46 m, gone by 110 m; over the river, the canyon (some 38 m over its street) and the roofs the same (0.35, 0.2, 0.05)",
    A[3].op >= A[6].op && A[6].op > A[12].op && A[12].op > A[27].op && A[27].op <= 0.35 && A[46].op <= 0.12 && (!A[110].vis || A[110].op <= 0.02) && b.river.op <= 0.35 && b.canyon.op <= 0.2 && b.roofs.op <= 0.05,
    J({ alt: Object.fromEntries(Object.entries(A).map(([k, v]) => [k, v.op])), river: b.river, canyon: b.canyon, roofs: b.roofs }));
  check("DK7: what runs is what is meant -- the disc's material really has its polygon offset (look.js turns every other one off), and on the steepest open land the ground does not cut the disc (it is in the picture, with no fewer pixels than with the offset off, and at least 0.9 of what it has lifted another metre clear of the ground)",
    b.offset !== false && b.slope > 50 && b.slope >= b.slopeNoOffset && b.slope >= 0.9 * b.slopeHigh, J({ offset: b.offset, slope: b.slope, slopeAll: b.slopeAll, slopeNoOffset: b.slopeNoOffset, slopeHigh: b.slopeHigh, at: b.slopeAt }));
  beat("DK7");
}
// ---- DK2b (v265): the cull runs only where it was judged, never on what he aims at, never on his vehicle ----
function dkCullPlace() {
  const out = {}, L = window.__lp, st = L.state;
  duskView("river"); duskSettle(); lookDuskCull(true); lookDuskCull(true);
  let C = lookAtmo.cull;
  out.ny = C.off.size;
  const T = new Set(); for (const t of targets) if (t.mesh) t.mesh.traverse(o => T.add(o));
  { const v = new THREE.Vector3(), R = TUNE.dusk.cull.aimR; let near = 0, hid = 0;
    for (const o of T) { if (!o.isMesh || !o.geometry) continue; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); if (v.copy(o.geometry.boundingSphere.center).applyMatrix4(o.matrixWorld).distanceTo(camera.position) < R - 5) { near++; if (C.off.has(o)) hid++; } }
    out.targets = T.size; out.targetsNear = near; out.targetsHidden = hid; }
  // a thing the cull already holds too small becomes his vehicle: out of the cull on the very next frame
  const g = new THREE.Group(), tiny = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.04), new THREE.MeshStandardMaterial({ color: 0x808080 }));
  g.add(tiny); const f = new THREE.Vector3(); camera.getWorldDirection(f); g.position.copy(camera.position).addScaledVector(f, 15); scene.add(g); g.updateMatrixWorld(true);
  lookDuskCull(true); lookDuskCull(true);
  out.tinyCulled = lookAtmo.cull.off.has(tiny);
  const keep = vehicleModel; vehicleModel = g;
  lookDuskCull(false);
  out.tinyHisNext = lookAtmo.cull.off.has(tiny);
  vehicleModel = keep; scene.remove(g); lookDuskCull(true);
  // the places it was never judged in
  const at = (z, y, sp) => {
    st.phase = "AIRBORNE"; st.x = 0; st.z = z; st.y = y; st.exploding = false; dkPump(3); duskSettle();
    if (sp) { st.spaceF = sp; lookDuskCull(false); lookDuskCull(true); } else { lookDuskCull(true); lookDuskCull(true); }
    const n = lookAtmo.cull.off.size; if (sp) st.spaceF = 0; return n;
  };
  out.london = at(TUNE.london.airport.cz + 600, 260);
  out.california = at(-TUNE.routeLength / 2 + 700, 260);
  out.space = at(4800, 260, 1);
  out.nyAgain = at(4850, 80);
  out.frameErrors = L.frameErrors || 0;
  return out;
}
async function dk2b(page, check) {
  const c = await page.evaluate(() => dkCullPlace());
  check("DK2b: the cull runs only where it was judged -- over New York at dusk it has work (and again when he is back there); over London, over California by day and in space it holds nothing hidden",
    c.ny > 20 && c.nyAgain > 20 && c.london === 0 && c.california === 0 && c.space === 0 && c.frameErrors === 0, J(c));
  check("DK2b: what he shoots at (the balloons, the blimp, the saucer, the boats: landmarks.js targets) -- no part of one within the cull's aimR of him is held hidden, whatever its size", c.targets > 0 && c.targetsNear > 0 && c.targetsHidden === 0, J(c));
  check("DK2b: a thing the cull holds too small that becomes his vehicle is out of the cull on the very next frame (not at the next rescan)", c.tinyCulled === true && c.tinyHisNext === false, J(c));
}
// ---- DK5: the budget -- the pictures' fixed views, the iPad both ways ----
async function dk5({ newPage, check, beat }) {
  const VIEWS = ["river", "canyon", "roofs", "approach", "street", "seat"], out = {};
  const fast5 = fastSkip("dusk_checks", "DK5, the budget, upright (the fast tier counts the six views landscape)", "upright he sees less to either side: every view's count is lower upright than landscape (measured, v264 and v265)");
  for (const [w, h] of fast5 ? [[1024, 768]] : [[1024, 768], [820, 1180]]) {
    const r = await open(newPage, w, h);
    out[w + "x" + h] = await r.page.evaluate(vs => { const o = {}; for (const v of vs) { duskView(v); duskSettle(); o[v] = duskMeasure(4, v).calls; } o.frameErrors = window.__lp.frameErrors || 0; return o; }, VIEWS);
    await r.ctx.close();
  }
  const all = Object.values(out).flatMap(o => VIEWS.map(v => o[v]));
  check(`DK5: the dusk's budget -- each of the pictures' fixed views (${VIEWS.join(", ")}) is drawn in at most ${DRAWS_MAX} draw calls, the iPad landscape${fast5 ? "" : " and upright"} (the look's two passes counted)`,
    all.every(c => c > 50 && c <= DRAWS_MAX) && Object.values(out).every(o => o.frameErrors === 0), J(out));
  beat("DK5");
}
module.exports = async function duskChecks({ newPage, check, beat }) {
  // ---- DK1: the signals are never culled ----
  {
    const r = await open(newPage, 1024, 768);
    for (const tight of [false, true]) for (const view of ["seat", "seatFar"]) {
      const s = await r.page.evaluate(([v, t]) => dkSignals(v, t), [view, tight]);
      check(`DK1: from the driving seat ${view === "seat" ? "at the stop line" : "one block back"}${tight ? ", the cull tightened as round 63 did" : ""}, after a flight over the river -- the facing head's lenses are drawn (hidden, at least ${LENS_MIN[view]} pixels change), the lit disc is drawn (at least ${DISC_MIN[view]}), and no part of the signals is on the cull's list`,
        s.lens >= LENS_MIN[view] && s.disc >= DISC_MIN[view] && s.culled === 0 && s.parts >= 3, J(s));
    }
    beat("DK1");
    // ---- DK2: the cull hides nothing between frames ----
    const c = await r.page.evaluate(() => dkCullHidden());
    check("DK2: the cull has work to do over the river (it hides meshes and instanced fields), and while the picture is drawn they are not (fewer draw calls than with the cull off, and the same again when it is back on)",
      c.hidden > 20 && c.hiddenInst > 5 && c.calls < c.callsNoCull - 40 && Math.abs(c.callsAgain - c.calls) <= 12, J(c));
    check("DK2: between frames the cull leaves nothing changed -- what it holds hidden is on the world's layer with a THREE.Layers of its own, and a drawn frame leaves every object's `layers` the very one it had", c.oddLayers === 0, J(c));
    check("DK2: a clone of a mesh the cull has hidden is drawn when it is put in front of him (heavy.js's boosters, rocket.js's stage)", c.cloneMask === 1 && c.clonePx > 200, J(c));
    check("DK2: a THREE.Raycaster finds a mesh the cull has hidden (heli.js heliPick, marsbase.js marsDronePick)", c.rayHits > 0, J(c));
    check("DK2: a clone of an instanced field the cull has measured does not throw in the frames after", c.instClone === "ok" && c.frameErrors === 0, J(c));
    beat("DK2");
    await dk2b(r.page, check);
    await r.ctx.close();
  }
  for (const part of module.exports.parts || []) await part({ newPage, check, beat, open });
  await dk6({ newPage, check, beat });
  await dk5({ newPage, check, beat });
  { const r = await open(newPage, 1024, 768);   // (one page for the two: a page is half a minute to open)
    await dk9({ newPage, check, beat, page: r.page });
    await dk7({ newPage, check, beat, page: r.page });
    await r.ctx.close(); }
  await dk8({ newPage, check, beat });
  await dk10({ newPage, check, beat });
  // ---- DK4: the bench's hook ----
  {
    const r = await open(newPage, 1024, 768);
    const b = await r.page.evaluate(() => dkBench(20));
    check("DK4: under ?look=new window.lookDuskBench is there and available, with apply, undo, draw and a path (spawn, input)", b.has && b.available && b.fns, J(b));
    check("DK4: the bench's row -- spawn and apply put him over the river at dusk at pixel ratio 2; twenty seconds of the path flown level with the bridge ahead in every second's frame, no alarm and no bang, short of the bridge; each frame drawn the look's way within the budget (at most 300 draw calls)",
      b.available && b.applied.pr === 2 && Math.abs(b.applied.nightF - b.applied.duskF) < 1e-6 && b.bangs === 0 && !b.exploding && b.alarm === 0 && b.flown > 300 && b.toBridge > 40 && b.ahead.length >= 19 && b.ahead.every(x => x === 1) && b.calls[0] > 50 && b.calls[1] <= 300 && b.frameErrors === 0, J(b));
    check("DK4: undo puts back exactly what apply found (the pixel ratio and the canvas's size, the time of day, the sky's mood)", b.available && b.undone.pr && b.undone.nightF && b.undone.sky && b.undone.w && b.undone.applied === false, J(b.undone || {}));
    await r.ctx.close();
    // without the param: the global is there and says no
    const p = await openV265(newPage, 1024, 768);
    const n = await p.page.evaluate(() => ({ has: typeof window.lookDuskBench === "object", available: window.lookDuskBench.available(), isNew: LOOK.isNew, atmo: lookAtmo === null, sol: typeof lkSol !== "undefined" ? lkSol === null : null, tiles: solidRegions.filter(R => /^dusk:/.test(R.name)).length }));
    check("DK4: without the param lookDuskBench.available() is false (the look cannot be turned on at run time: the bench's row appears on ?bench=1&look=new only), and nothing of the dusk is built or registered (no dusk region in the solids registry)",
      n.has && n.available === false && n.isNew === false && n.atmo && n.sol === true && n.tiles === 0, J(n));
    await p.ctx.close();
    beat("DK4");
  }
};
module.exports.open = open;
module.exports.dk5 = dk5; module.exports.dk7 = dk7; module.exports.dk8 = dk8; module.exports.dk9 = dk9; module.exports.dk10 = dk10; module.exports.dk6 = dk6;   // (RUN_EXPORT=dk6: this part alone)
module.exports.dk2b = async ({ newPage, check }) => { const r = await open(newPage, 1024, 768); await dk2b(r.page, check); await r.ctx.close(); };   // (RUN_EXPORT=dk2b)
{ const SOL = require("./dusk/dusk_solids.js"); module.exports.parts = [ctx => SOL(Object.assign({ J,
    // (the fast tier drives one New York street in 8; v267: the nightly one in 4, a different quarter each night -- every
    // street within four nights -- not every one: 177 streets, six drives of 9 s each, was a long stretch of v266's night)
    streetsEvery: fastSkip("dusk_checks", "DK3c on one New York street in 4 (the fast tier drives one in 8)", "the same drive on every street: a post is placed by one rule, and the three-minute loop runs per change") ? 8 : 4 }, ctx))]; module.exports.pageFns = SOL.pageFns; }
{ const RD = require("./dusk/dusk_roads.js");   // (v266) DK11: nothing of the dusk stands on a road (RUN_EXPORT=dk11)
  module.exports.dk11 = ctx => RD(Object.assign({ J, open, openV265, fast: fastSkip("dusk_checks", "DK11b on the whole motorway in every lane, the exit spurs and every ramp and link (the fast tier: the motorway through New York, one lane each way)", "DK11a's sweep asks every dusk solid against every road he drives, per change; the drives say the same of the same posts") }, ctx));
  module.exports.parts.push(module.exports.dk11); module.exports.pageFns = module.exports.pageFns.concat(RD.pageFns); }
{ const PL = require("./dusk/dusk_place.js");   // (v266) DK12: nothing of the dusk outside its place (RUN_EXPORT=dk12; DK12_ONLY=a..e)
  module.exports.dk12 = ctx => PL(Object.assign({ J, open, openV265, only: process.env.DK12_ONLY, fast: fastSkip("dusk_checks", "DK12a on the Moon and climbed into orbit, DK12b's drawn tree over the two cities, DK12e's two rescues (the fast tier: Mars, the registry, the airfields, the put-back, the cut)", "Mars is the one off-Earth place inside New York's band; the registry's count is the whole of California and London; a rescue asks no solids") }, ctx));
  module.exports.parts.push(module.exports.dk12); module.exports.pageFns = module.exports.pageFns.concat(PL.pageFns); }
{ const KP = require("./dusk/dusk_keep.js");   // (v266) DK13: the cull never hides a thing of the game's (RUN_EXPORT=dk13)
  module.exports.dk13 = ctx => KP(Object.assign({ J, open, openV265, fast: fastSkip("dusk_checks", "DK13 over the sky race and the river, and 45 s of each race (the fast tier: 20 s of the beach race, the approach)", "the never-list is one rule for every owner; the beach race is the one wholly inside the dusk") }, ctx));
  module.exports.parts.push(module.exports.dk13); module.exports.pageFns = module.exports.pageFns.concat(KP.pageFns); }
{ const HD = require("./dusk/dusk_heads.js");   // (v266) DK14: every head that faces him shows its lamp, green and amber as red (RUN_EXPORT=dk14)
  module.exports.dk14 = ctx => HD(Object.assign({ J, open, openV265, fast: fastSkip("dusk_checks", "DK14 upright (the fast tier: landscape, the stop line and a block back)", "the disc's rule is one shader for every head; the orientation changes its size only") }, ctx));
  module.exports.parts.push(module.exports.dk14); module.exports.pageFns = module.exports.pageFns.concat(HD.pageFns); }
module.exports.J = J;
