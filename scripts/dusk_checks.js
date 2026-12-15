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

async function open(newPage, w, h) {
  const r = await newPage(w, h);
  await r.page.goto(r.page.url().replace(/[?#].*$/, "") + "?look=new", { timeout: 120000 });
  await r.page.waitForFunction(() => !!window.__lp, null, { timeout: 180000 });
  await r.page.waitForFunction(() => !window.__lp.artReady || window.__lp.artReady(), null, { timeout: 180000 });
  await r.page.evaluate(() => window.__lp.api.skipScreens());
  await r.page.waitForFunction(() => typeof cities === "undefined" || Object.values(cities).every(c => c.ready || c.failed), null, { timeout: 120000 });
  await r.page.waitForFunction(() => typeof lookCity === "undefined" || lookCity.state === "off" || (lookCityUpdate(), lookCity.state !== "loading"), null, { timeout: 120000 });
  await r.page.addScriptTag({ content: [LK.lookScene, LK.lookDrawRead, LK.lookHide, LK.lookPlane, LK.lookPts, LC.lcScene, DR.duskView, DR.duskSettle, DR.duskMeasure, dkPump, dkCulled, dkSignals, dkCullHidden, dkBench].concat(module.exports.pageFns || []).map(f => f.toString()).join("\n") });
  return r;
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
    await r.ctx.close();
  }
  for (const part of module.exports.parts || []) await part({ newPage, check, beat, open });
  // ---- DK5: the budget -- the pictures' fixed views, the iPad both ways ----
  {
    const VIEWS = ["river", "canyon", "roofs", "approach", "street", "seat"], out = {};
    for (const [w, h] of [[1024, 768], [820, 1180]]) {
      const r = await open(newPage, w, h);
      out[w + "x" + h] = await r.page.evaluate(vs => { const o = {}; for (const v of vs) { duskView(v); duskSettle(); o[v] = duskMeasure(4, v).calls; } o.frameErrors = window.__lp.frameErrors || 0; return o; }, VIEWS);
      await r.ctx.close();
    }
    const all = Object.values(out).flatMap(o => VIEWS.map(v => o[v]));
    check(`DK5: the dusk's budget -- each of the pictures' fixed views (${VIEWS.join(", ")}) is drawn in at most ${DRAWS_MAX} draw calls, the iPad landscape and upright (the look's two passes counted)`,
      all.every(c => c > 50 && c <= DRAWS_MAX) && Object.values(out).every(o => o.frameErrors === 0), J(out));
    beat("DK5");
  }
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
    const p = await newPage(1024, 768);
    const n = await p.page.evaluate(() => ({ has: typeof window.lookDuskBench === "object", available: window.lookDuskBench.available(), isNew: LOOK.isNew, atmo: lookAtmo === null, sol: typeof lkSol !== "undefined" ? lkSol === null : null, tiles: solidRegions.filter(R => /^dusk:/.test(R.name)).length }));
    check("DK4: without the param lookDuskBench.available() is false (the look cannot be turned on at run time: the bench's row appears on ?bench=1&look=new only), and nothing of the dusk is built or registered (no dusk region in the solids registry)",
      n.has && n.available === false && n.isNew === false && n.atmo && n.sol === true && n.tiles === 0, J(n));
    await p.ctx.close();
    beat("DK4");
  }
};
module.exports.open = open;
{ const SOL = require("./dusk/dusk_solids.js"); module.exports.parts = [ctx => SOL(Object.assign({ J,
    // (the fast tier drives one New York street in 8; the nightly every one: 177 streets, six drives of 9 s each, is a quarter of an hour)
    streetsEvery: fastSkip("dusk_checks", "DK3c on every New York street (the fast tier drives one in 8)", "the same drive on every street: a post is placed by one rule, and the three-minute loop runs per change") ? 8 : 1 }, ctx))]; module.exports.pageFns = SOL.pageFns; }
module.exports.J = J;
