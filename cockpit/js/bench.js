"use strict";
// WORKING RULES -- THE BENCH (v246; ART.md, the art sprint's step 1). The parent's measuring page, never the boy's.
//
// What it is: `/cockpit/?bench=1` flies a fixed 20-second path over the New York runway at take-off (the prop, full
// throttle, rotate at Vr, climb, level off, straight at the city and the harbour), once per setting, and draws the
// result as big green / amber / red bars for the parent to photograph on the real iPad. Every "too slow for an
// iPad" rule in ART.md is a guess until that photo arrives.
//
// - It exists ONLY behind `?bench=1`: main.js injects this file on that param and on nothing else, and this file
//   injects its vendored post-processing (js/vendor/three-r128/, three.js r128's own examples/js, MIT, CREDITS.md)
//   only when the run reaches bloom (v262: on the game's own engine, r128, only -- on r187, index.html's engine
//   switch, the bloom setting is left out and none of those files is fetched). Without the param no byte of it is parsed. Like dad mode it is the parent's:
//   it shows TEXT (he cannot reach it, and the parent must be able to read the photo).
// - It owns the frame while it runs (main.js hands it each rAF through window.__benchFrame), so the time is fixed:
//   the game is stepped at BENCH.dt per frame and the input is scripted, so every setting sees the same frames
//   whatever its speed. Math.random is re-seeded at each setting's start (this page only).
// - One setting at a time against the BASE (the game as it ships: its pixel ratio, log depth on, its shadow map,
//   no bloom, no tone map, no extra props). Each setting flies the whole path; its frames are dealt out in blocks of
//   BENCH.block frames to the 1x / 2x / 4x multipliers (the scene drawn that many times a frame: the screen caps at
//   60, so the 2x and 4x say how much is spare), so every multiplier samples the whole path.
// - Measured: frame time from rAF deltas (mean fps, p95 ms), renderer.info's draw calls and triangles per drawing,
//   and a GPU-finish proxy: every BENCH.syncEvery frames a 1-pixel readPixels after the drawing, timed from the
//   frame's start (the frame's CPU work plus the GPU finishing it); the rAF delta after such a frame is not counted.
// - Every number is in BENCH below (not TUNE: the game never reads one of them).
// - (v263) THE NOISE. The first photo (v262) had rows that disagreed with BASE by more than their own effect: BASE ran
//   first, cold. So: (1) before the first measurement the whole path is flown and drawn for BENCH.warmS seconds (shader
//   compiles, uploads, the JIT, the GPU's clocks), then he is put back at the start; (2) every row, after its setting
//   is applied, draws BENCH.rowWarmS seconds parked at the start before it is measured; (3) BASE runs FIRST AND AGAIN
//   LAST ("base", "base2") and the page states the DRIFT between the two: a row whose difference from BASE is smaller
//   than the drift says nothing.
// - (v263) A row per win of the release (perf.js's PERF.wins, each with set(on)): "<win> OFF" turns that one win off
//   for the row, so before and after are on one page. PERF absent: no such rows.
// - (v263) The CPU split: performance.now around the game's update and around the draw call, per counted frame; a row
//   shows the 1x means ("update", "draw"). The draw figure is what renderer.render takes on the CPU side (three.js's
//   own work and the GL commands' submission), NOT the GPU's time: "frame done" is the proxy for that.
// - (v263) THE DUSK ROW, "the new look at dusk over the river": present only when the dusk branch's entry point is on
//   the page, absent otherwise. What that branch must expose, a global:
//     window.lookDuskBench = {
//       available()      -> true when the look can be shown on this page load (without ?look=new if need be)
//       apply()          turn the dusk look on        undo()   back to the game exactly as shipped
//       draw(renderer)   optional: draw ONE frame the look's way (lookRender); absent: renderer.render(scene, camera)
//       path             optional: { spawn(L) puts him over the river (L = window.__lp), input(L, tSeconds) the
//                        scripted input for game second t }; absent: the bench's own path
//     }
//   The bench calls spawn, then apply, measures, then undo, and puts its own vehicle back.
// - It changes nothing it does not put back: each setting is undone before the next, the run ends on the base, and
//   the lp.* keys in localStorage are restored. It reads `window.__lp`; it adds no mesh, draw or listener to the
//   game when the param is absent (bench_checks proves both).
const BENCH = {
  pathS: 20,                 // the path's length, in game seconds
  dt: 1 / 60,                // game seconds per frame: fixed, so the frames are the same whatever the speed
  warmS: 4,                  // (v263) game seconds of the path flown and drawn once, before the first measurement
  rowWarmS: 1,               // (v263) game seconds drawn parked at the start after a setting is applied, before it is measured
  block: 30,                 // frames per multiplier block
  blockSkip: 3,              // the first frames of a block are not counted (the change of multiplier)
  mults: [1, 2, 4],
  capS: 40,                  // wall seconds a setting may take at most (a very slow setting stops early, marked)
  syncEvery: 12,             // the GPU-finish proxy's frame interval
  refreshFrames: 60,         // idle frames to measure the screen's refresh before the run
  readyMaxS: 60,             // how long to wait for the world (atlas, cities, models) before starting anyway
  seed: 0x2F6E2B1,
  holdFps: 57,               // "holds 60": a mean of at least this ...
  holdP95: 20,               // ... and a p95 frame no longer than this (ms)
  amberFps: 45,              // a bar under holdFps but at least this is amber; below it, red
  pixelRatios: [1, 1.5, 2],
  shadowSizes: [1024, 2048],
  bloom: { strength: 0.6, radius: 0.4, threshold: 0.85 },   // r128's UnrealBloomPass: its first mip is half resolution
  toneExposure: 1.0,
  props: { n: 3000, seed: 0x5EED1, xHalf: 800, zNear: -1400, zFar: 600, runwayClear: 70 },   // z from NY's runway centre
  path: { vehicle: "prop", airport: 0, dir: 0, pull: 1, climb: 0.5, levelAt: 8, level: 0.1 },
  quick: { pathS: 0.4, warmS: 0.1, rowWarmS: 2 / 60, block: 4, blockSkip: 1, refreshFrames: 4, syncEvery: 5, capS: 60 },   // &quick=1: the harness
  vendor: ["CopyShader", "LuminosityHighPassShader", "EffectComposer", "RenderPass", "ShaderPass", "UnrealBloomPass"],
  vendorDir: "js/vendor/three-r128/",
  vendorRevision: "128",     // the three.js those files are written for; on another engine (index.html's engine switch) there is no bloom setting
  colours: { green: "#2fbf4f", amber: "#f0a020", red: "#e0483e", track: "#2a313b", bg: "#12161c", ink: "#f2f4f7", dim: "#9aa4b2" },
};

const benchQuick = /[?&]quick=1(&|$)/.test(location.search);
const BQ = benchQuick ? Object.assign({}, BENCH, BENCH.quick) : BENCH;

const bench = {
  phase: "wait", quick: benchQuick, done: false, error: null, t0: null, startedAt: null,
  settings: [], results: [], cur: null, refreshHz: null, gpu: "", cache: "",
  R: null, gameR: null, composer: null, bloomPass: null, props: null, vendorLoaded: false,
  lastNow: null, waitFrames: 0, warmFrames: 0, rowWarmFrames: 0, final: null, base: null, lsSnap: null,
};
window.__bench = bench;

// ---- the page ---------------------------------------------------------------------------------------------------
function benchUi() {
  const C = BENCH.colours, st = document.createElement("style");
  st.textContent = `
  #bench { position:fixed; inset:0; z-index:9999; font-family:-apple-system,Helvetica,Arial,sans-serif; color:${C.ink}; pointer-events:none; }
  #benchTop { position:absolute; left:0; right:0; top:0; padding:10px 16px; background:rgba(18,22,28,.86); pointer-events:auto; }
  #benchTop b { font-size:20px; } #benchNow { font-size:16px; color:${C.dim}; margin-left:10px; }
  #benchProg { height:16px; background:${C.track}; border-radius:8px; margin-top:8px; overflow:hidden; }
  #benchProg i { display:block; height:100%; width:0; background:${C.green}; }
  #benchResult { position:absolute; inset:0; background:${C.bg}; display:none; flex-direction:column; padding:10px 14px; box-sizing:border-box; pointer-events:auto; overflow:auto; }
  #benchResult.on { display:flex; }
  .bHead { font-size:clamp(15px,2.3vw,22px); font-weight:700; }
  .bDev { font-size:17px; color:${C.ink}; margin-top:3px; font-weight:600; line-height:1.25; }
  .bRule { font-size:16px; color:#dfe4ea; margin-top:3px; line-height:1.25; }
  .bWarn { font-size:17px; color:${C.amber}; font-weight:700; margin-top:3px; }
  .bDrift { font-size:17px; color:#fff; font-weight:700; margin-top:4px; line-height:1.25; padding:4px 8px; border-radius:8px; background:${C.track}; }
  .bRows { flex:1 0 auto; display:flex; flex-direction:column; justify-content:space-evenly; margin-top:6px; }
  .bRow { display:flex; align-items:stretch; gap:8px; flex:1 0 auto; max-height:96px; min-height:58px; margin:2px 0; }
  .bLab { width:38%; display:flex; flex-direction:column; justify-content:center; min-width:0; }
  .bName { font-size:clamp(13px,1.9vw,18px); font-weight:700; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  .bInfo { font-size:16px; color:#dfe4ea; line-height:1.15; white-space:normal; overflow:hidden; }
  .bChip { display:inline-block; padding:1px 7px; border-radius:6px; font-size:clamp(11px,1.5vw,14px); font-weight:800; color:#111; margin-right:6px; }
  .bBars { flex:1; display:flex; gap:6px; min-width:0; }
  .bbar { flex:1; position:relative; background:${C.track}; border-radius:8px; overflow:hidden; min-width:0; }
  .bbar i { position:absolute; left:0; top:0; bottom:0; }
  .bbar.g i { background:${C.green}; } .bbar.a i { background:${C.amber}; } .bbar.r i { background:${C.red}; }
  .bbar span { position:absolute; left:8px; bottom:4px; font-weight:800; font-size:clamp(18px,2.6vw,28px); line-height:1; color:#fff; text-shadow:0 1px 3px #000; white-space:nowrap; }
  .bbar b { position:absolute; left:6px; top:3px; padding:0 5px; border-radius:5px; background:#111; color:#fff; font-size:15px; line-height:20px; }
  @media (orientation: portrait) { .bbar span { font-size:clamp(28px,5.2vw,46px); } .bInfo { white-space:normal; } .bbar b { top:28px; font-size:17px; line-height:22px; } }
  .bbar small { font-size:.55em; font-weight:600; margin-left:4px; }
  .bbar em { position:absolute; right:6px; top:3px; font-style:normal; font-size:16px; font-weight:700; color:#fff; text-shadow:0 1px 2px #000; }
  .bFoot { display:flex; gap:10px; align-items:center; margin-top:6px; }
  .bFoot button { font-size:18px; padding:8px 18px; border-radius:10px; border:0; background:${C.track}; color:${C.ink}; }
  .bErr { color:${C.red}; font-weight:700; font-size:16px; }`;
  document.head.appendChild(st);
  const d = document.createElement("div");
  d.id = "bench";
  d.innerHTML = `<div id="benchTop"><b>Bench</b><span id="benchNow">preparing</span><div id="benchProg"><i></i></div><div id="benchDuskTop" class="bWarn"></div></div><div id="benchResult"></div>`;
  document.body.appendChild(d);
  try { document.getElementById("benchDuskTop").textContent = benchDuskNote(); } catch (e) {}   // (v264) said while it runs, and again on the result
}
function benchSay(s, frac) {
  const n = document.getElementById("benchNow"), p = document.querySelector("#benchProg i");
  if (n) n.textContent = s;
  if (p && frac !== undefined) p.style.width = (Math.max(0, Math.min(1, frac)) * 100).toFixed(1) + "%";
}

// ---- the device ---------------------------------------------------------------------------------------------------
function benchDevice() {
  try {
    const gl = renderer.getContext(), ext = gl.getExtension("WEBGL_debug_renderer_info");
    bench.gpu = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : String(gl.getParameter(gl.RENDERER)) + " (unmasked not allowed)";
  } catch (e) { bench.gpu = "unknown"; }
  try { if (window.caches) caches.keys().then(k => { bench.cache = k.filter(n => /little-pilot-cockpit-/.test(n)).sort().pop() || ""; }); } catch (e) {}
}

// ---- the settings -------------------------------------------------------------------------------------------------
function benchMaterials(fn) {
  const seen = new Set();
  scene.traverse(o => { const m = o.material; for (const x of Array.isArray(m) ? m : m ? [m] : []) if (!seen.has(x)) { seen.add(x); fn(x); } });
}
const benchRecompile = () => benchMaterials(m => { m.needsUpdate = true; });
function benchShadowSize(n) {
  const sh = sunLight.shadow;
  if (sh.mapSize.x === n && sh.mapSize.y === n) return;
  sh.mapSize.set(n, n);
  if (sh.map) { sh.map.dispose(); sh.map = null; }
}
function benchSettings() {
  const B = bench.base, S = [];
  const label = `BASE: the game today (pixel ratio ${B.pr}, log depth on, shadows ${B.shadow ? B.mapSize : "off"}, ${B.tone ? "tone map" : "no tone map"}, no bloom)`;
  S.push({ id: "base", name: "BASE (the game today)", info: label, expect: {} });
  // (v263) the release's wins, one at a time: the row is the game with that one win turned off
  for (const w of benchWins()) S.push({ id: "off-" + w.id, name: `${w.name} OFF`, info: w.info || "", expect: { perfOff: w.id },
    apply() { w.set(false); }, undo() { w.set(true); } });
  for (const pr of BENCH.pixelRatios) {
    if (pr === B.pr) continue;
    S.push({ id: "px" + pr, name: `pixel ratio ${pr}`, expect: { pr },
      apply() { bench.R.setPixelRatio(pr); }, undo() { bench.R.setPixelRatio(B.pr); } });
  }
  if (B.shadow) S.push({ id: "shOff", name: "shadows OFF", expect: { shadow: false },
    apply() { bench.R.shadowMap.enabled = false; benchRecompile(); }, undo() { bench.R.shadowMap.enabled = true; benchRecompile(); } });
  for (const n of BENCH.shadowSizes) {
    if (B.shadow && n === B.mapSize) continue;
    S.push({ id: "sh" + n, name: `shadows ${n}`, expect: { shadow: true, mapSize: n },
      apply() { bench.R.shadowMap.enabled = true; benchShadowSize(n); benchRecompile(); },
      undo() { bench.R.shadowMap.enabled = B.shadow; benchShadowSize(B.mapSize); benchRecompile(); } });
  }
  // (v262) the vendored bloom is r128's own (js/vendor/three-r128/): on any other engine the setting is left out
  if (THREE.REVISION === BENCH.vendorRevision) S.push({ id: "bloom", name: "bloom ON", info: "UnrealBloomPass, half resolution", expect: { bloom: true },
    apply() { benchBloom(true); }, undo() { benchBloom(false); } });
  if (B.tone !== THREE.ACESFilmicToneMapping) S.push({ id: "aces", name: "tone map ACES", info: "ACESFilmic (the base has none)", expect: { tone: THREE.ACESFilmicToneMapping },
    apply() { bench.R.toneMapping = THREE.ACESFilmicToneMapping; bench.R.toneMappingExposure = BENCH.toneExposure; benchRecompile(); },
    undo() { bench.R.toneMapping = B.tone; bench.R.toneMappingExposure = B.exposure; benchRecompile(); } });
  else S.push({ id: "toneNone", name: "tone map NONE", info: "no tone map (the base has ACES)", expect: { tone: THREE.NoToneMapping },
    apply() { bench.R.toneMapping = THREE.NoToneMapping; benchRecompile(); }, undo() { bench.R.toneMapping = B.tone; benchRecompile(); } });
  S.push({ id: "propsInst", name: `${BENCH.props.n} props instanced`, info: "one InstancedMesh per prop shape", expect: { props: "instanced" },
    apply() { benchProps("instanced"); }, undo() { benchProps(null); } });
  S.push({ id: "propsMerged", name: `${BENCH.props.n} props merged`, info: "the same props, one merged mesh per shape", expect: { props: "merged" },
    apply() { benchProps("merged"); }, undo() { benchProps(null); } });
  // (v263) the new look at dusk over the river: only when the dusk branch's entry point is on the page (the header)
  const D = benchDusk();
  // (v264) `expect.pr`: the hook's own pixel ratio (lookDuskBench.pixelRatio, his iPad's 2) is the row's -- benchKeepSize
  // holds every row at its expected ratio each frame, and without it put the dusk row back to the base's at once
  if (D) S.push({ id: "dusk", name: "the new look at dusk over the river", info: "the dusk look (lookDuskBench)" + (typeof D.pixelRatio === "number" ? `, pixel ratio ${D.pixelRatio}` : ""),
    expect: typeof D.pixelRatio === "number" ? { dusk: true, pr: D.pixelRatio } : { dusk: true },
    apply() { D.apply(); }, undo() { D.undo(); }, draw: typeof D.draw === "function" ? R => D.draw(R) : null, path: D.path || null });
  // a second WebGL context is the one setting that can cost the page its context (iOS, memory)
  S.push({ id: "logOff", name: "log depth OFF", info: "a rebuilt renderer without the logarithmic depth buffer", expect: { logDepth: false },
    apply() { benchRebuild(false); }, undo() { benchRebuild(true); } });
  // (v263) BASE again, last: the drift between the two is the page's noise
  S.push({ id: "base2", name: "BASE again (last)", info: label, expect: {} });
  return S;
}
const benchWins = () => (typeof PERF !== "undefined" && PERF && Array.isArray(PERF.wins) ? PERF.wins.filter(w => w && w.id && typeof w.set === "function") : []);
function benchDusk() {
  try { const D = typeof lookDuskBench === "object" ? lookDuskBench : null; return D && typeof D.available === "function" && D.available() && typeof D.apply === "function" && typeof D.undo === "function" ? D : null; }
  catch (e) { return null; }
}

// (v264) what the page says about the dusk row, in plain words (the parent's page: text is fine here). No row: why,
// and the address that has it. A row: what the other rows on this address are.
function benchDuskNote() {
  const isNew = typeof LOOK !== "undefined" && LOOK && LOOK.isNew;
  if (benchDusk()) return isNew ? "This address has look=new: the whole page is the new look, and only the row \"the new look at dusk over the river\" is drawn the new look's way, at its own pixel ratio. BASE and the other rows here are NOT his game today: measure those on ?bench=1 alone." : "";
  if (!isNew) return "NO DUSK ROW: the row \"the new look at dusk over the river\" is absent because this address lacks look=new. Open ?bench=1&look=new to measure it.";
  return "NO DUSK ROW: this address has look=new, but the dusk look is not available on this page (TUNE.dusk.on is off, or lookdusk.js did not load).";
}

// log depth is a constructor flag: a second renderer, built like scene.js's, takes the canvas's place for the setting
function benchRebuild(logDepth) {
  const B = bench.base;
  if (logDepth) {
    if (bench.R !== bench.gameR) {
      const old = bench.R;
      old.domElement.remove();
      old.dispose(); try { old.forceContextLoss(); } catch (e) {}
      bench.R = bench.gameR;
      bench.R.domElement.style.display = "";
    }
    return;
  }
  const R = new THREE.WebGLRenderer({ antialias: true, logarithmicDepthBuffer: false });
  R.setPixelRatio(B.pr);
  R.setSize(window.innerWidth, window.innerHeight);
  R.toneMapping = B.tone; R.toneMappingExposure = B.exposure;
  R.shadowMap.enabled = B.shadow; R.shadowMap.type = bench.gameR.shadowMap.type;
  R.info.autoReset = false;
  R.domElement.id = "benchGl";
  bench.gameR.domElement.style.display = "none";
  bench.gameR.domElement.after(R.domElement);
  bench.R = R;
  benchRecompile();
}

function benchBloom(on) {
  if (!on) {
    if (bench.composer) {
      bench.bloomPass.dispose();
      bench.composer.renderTarget1.dispose(); bench.composer.renderTarget2.dispose();
      bench.composer = null; bench.bloomPass = null;
    }
    return;
  }
  const R = bench.R, size = R.getSize(new THREE.Vector2()), C = new THREE.EffectComposer(R);
  C.addPass(new THREE.RenderPass(scene, camera));
  const b = BENCH.bloom, p = new THREE.UnrealBloomPass(new THREE.Vector2(size.x, size.y), b.strength, b.radius, b.threshold);
  C.addPass(p);
  bench.composer = C; bench.bloomPass = p;
}

// a synthetic field of small props around the runway: the same transforms and colours both ways, on its own stream
function benchPropDefs() {
  if (bench.propDefs) return bench.propDefs;
  const P = BENCH.props, ap = AIRPORTS[BENCH.path.airport];
  let s = P.seed;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const pal = TUNE.palette, cols = [pal.rust, pal.gold, pal.red, pal.green, pal.blue, pal.white, pal.steel, pal.warning];
  const shapes = [
    () => new THREE.BoxGeometry(1.4, 1.4, 1.4),            // a crate
    () => new THREE.ConeGeometry(1.0, 3.2, 7),              // a tree
    () => new THREE.CylinderGeometry(0.18, 0.18, 4, 6),     // a post
  ];
  const items = [];
  let guard = 0;
  while (items.length < P.n && guard++ < P.n * 20) {
    const x = (rnd() * 2 - 1) * P.xHalf, z = ap.cz + P.zNear + rnd() * (P.zFar - P.zNear);
    const k = Math.floor(rnd() * shapes.length), c = cols[Math.floor(rnd() * cols.length)], rot = rnd() * Math.PI, sc = 0.8 + rnd() * 0.6;
    if (Math.abs(x) < P.runwayClear) continue;
    if (terrainEff(x, z) < seaLevelAt(x, z)) continue;   // the one water test
    items.push({ k, x, y: terrainEff(x, z), z, rot, sc, c });
  }
  const geos = shapes.map(f => { const g = f(); g.computeBoundingBox(); g.translate(0, -g.boundingBox.min.y, 0); return g; });
  bench.propDefs = { items, geos };
  return bench.propDefs;
}
function benchProps(mode) {
  if (bench.props) {
    scene.remove(bench.props);
    bench.props.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
    bench.props = null;
  }
  if (!mode) return;
  const { items, geos } = benchPropDefs(), g = new THREE.Group(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color();
  const up = new THREE.Vector3(0, 1, 0), pos = new THREE.Vector3(), scl = new THREE.Vector3();
  g.name = "benchProps";
  const mat = o => new THREE.MeshLambertMaterial(o);
  geos.forEach((geo, k) => {
    const mine = items.filter(it => it.k === k);
    if (!mine.length) return;
    let mesh;
    if (mode === "instanced") {
      mesh = new THREE.InstancedMesh(geo.clone(), mat({}), mine.length);
      mine.forEach((it, i) => {
        m4.compose(pos.set(it.x, it.y, it.z), q.setFromAxisAngle(up, it.rot), scl.set(it.sc, it.sc, it.sc));
        mesh.setMatrixAt(i, m4); mesh.setColorAt(i, col.setHex(it.c));
      });
      mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    } else {
      const src = geo.index ? geo.toNonIndexed() : geo, n = src.attributes.position.count;
      const P = new Float32Array(n * 3 * mine.length), N = new Float32Array(n * 3 * mine.length), C = new Float32Array(n * 3 * mine.length);
      const tmp = new THREE.BufferGeometry();
      mine.forEach((it, i) => {
        tmp.setAttribute("position", src.attributes.position.clone());
        tmp.setAttribute("normal", src.attributes.normal.clone());
        m4.compose(pos.set(it.x, it.y, it.z), q.setFromAxisAngle(up, it.rot), scl.set(it.sc, it.sc, it.sc));
        tmp.applyMatrix4(m4);
        P.set(tmp.attributes.position.array, i * n * 3); N.set(tmp.attributes.normal.array, i * n * 3);
        col.setHex(it.c);
        for (let v = 0; v < n; v++) { C[(i * n + v) * 3] = col.r; C[(i * n + v) * 3 + 1] = col.g; C[(i * n + v) * 3 + 2] = col.b; }
      });
      const mg = new THREE.BufferGeometry();
      mg.setAttribute("position", new THREE.BufferAttribute(P, 3));
      mg.setAttribute("normal", new THREE.BufferAttribute(N, 3));
      mg.setAttribute("color", new THREE.BufferAttribute(C, 3));
      mesh = new THREE.Mesh(mg, mat({ vertexColors: true }));
      if (src !== geo) src.dispose();
    }
    mesh.castShadow = true; mesh.receiveShadow = false; mesh.frustumCulled = false;
    mesh.userData.noSolid = true; mesh.userData.benchProps = mode;
    g.add(mesh);
  });
  scene.add(g);
  bench.props = g;
}

// what is really applied, read off the renderer and the scene (never the setting's own intent)
function benchProbe() {
  const R = bench.R, gl = R.getContext(), o = {};
  o.pr = R.getPixelRatio();
  o.bufW = gl.drawingBufferWidth; o.cssW = window.innerWidth;
  o.logDepth = !!R.capabilities.logarithmicDepthBuffer;
  o.rebuilt = R !== bench.gameR;
  o.shadow = !!R.shadowMap.enabled;
  o.mapSize = sunLight.shadow.map ? sunLight.shadow.map.width : null;
  o.tone = R.toneMapping;
  const bp = bench.composer && bench.composer.passes.find(p => p instanceof THREE.UnrealBloomPass);
  o.bloom = !!bp;
  o.bloomW = bp ? bp.renderTargetBright.width : null;
  try { o.perf = typeof PERF !== "undefined" && PERF && typeof PERF.state === "function" ? Object.assign({}, PERF.state()) : null; } catch (e) { o.perf = null; }
  const props = scene.children.filter(c => c.name === "benchProps");
  o.propGroups = props.length;
  o.inst = 0; o.instances = 0; o.merged = 0; o.mergedVerts = 0;
  for (const g of props) g.traverse(m => {
    if (m.isInstancedMesh) { o.inst++; o.instances += m.count; }
    else if (m.isMesh) { o.merged++; o.mergedVerts += m.geometry.attributes.position.count; }
  });
  return o;
}

// ---- the flight ---------------------------------------------------------------------------------------------------
function benchSeed() {
  let s = BENCH.seed;
  Math.random = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
function benchSpawn(S) {
  const L = window.__lp, P = BENCH.path;
  benchSeed();
  if (typeof eventsReset === "function") eventsReset();
  L.api.clearStick(); L.api.setThrottle(false);
  if (S && S.path && typeof S.path.spawn === "function") S.path.spawn(L); else L.api.spawnAt(P.airport, P.dir);
}
function benchInput(t, S) {
  const L = window.__lp, st = L.state, P = BENCH.path;
  if (S && S.path && typeof S.path.input === "function") { S.path.input(L, t); return; }
  L.api.setThrottle(true);
  if (st.phase === "TAXI" || st.phase === "ROLL") { if (st.speed >= TUNE.rotateSpeed) L.api.setStick(0, P.pull); else L.api.clearStick(); }
  else L.api.setStick(0, t < P.levelAt ? P.climb : P.level);
}
function benchDraw(k, S) {
  const R = bench.R;
  for (let i = 0; i < k; i++) {
    if (bench.composer) bench.composer.render(); else if (S && S.draw) S.draw(R); else R.render(scene, camera);
  }
}

// ---- the run ------------------------------------------------------------------------------------------------------
const benchPathFrames = () => Math.max(1, Math.round(BQ.pathS / BENCH.dt));
function benchMultAt(f) { const b = Math.floor(f / BQ.block); return BENCH.mults[b % BENCH.mults.length]; }

function benchStartSetting(i) {
  const S = bench.settings[i];
  if (S.apply && S.id === "bloom" && !bench.vendorLoaded) { bench.phase = "vendor"; benchLoadVendor(); return; }
  benchSpawn(S);
  if (S.apply) S.apply();
  bench.cur = { i, S, f: 0, warm: 0, t0: null, segs: BENCH.mults.map(k => ({ k, d: [], calls: 0, tris: 0, n: 0, sync: [], upd: 0, draw: 0 })), skipNext: false, probe: null, capped: false };
  bench.phase = "warm";
}
function benchFinishSetting() {
  const c = bench.cur, S = c.S;
  window.__lp.api.clearStick(); window.__lp.api.setThrottle(false);
  if (S.undo) S.undo();
  if (S.path) { try { window.__lp.api.setVehicle(BENCH.path.vehicle); } catch (e) {} }   // a row with its own path may have changed his vehicle
  const segs = c.segs.map(s => {
    const d = s.d.slice().sort((a, b) => a - b), sum = s.d.reduce((a, b) => a + b, 0);
    const fps = sum > 0 ? 1000 * s.d.length / sum : 0, p95 = d.length ? d[Math.min(d.length - 1, Math.floor(d.length * 0.95))] : 0;
    const hold = fps >= BENCH.holdFps && p95 <= BENCH.holdP95;
    return { k: s.k, frames: s.d.length, fps: +fps.toFixed(1), p95: +p95.toFixed(1), hold,
      colour: hold ? "g" : fps >= BENCH.amberFps ? "a" : "r",
      calls: s.n ? Math.round(s.calls / s.n) : 0, tris: s.n ? Math.round(s.tris / s.n) : 0,
      updMs: s.n ? +(s.upd / s.n).toFixed(2) : null, drawMs: s.n ? +(s.draw / s.n).toFixed(2) : null,   // (v263) the CPU split
      gpuMs: s.sync.length ? +(s.sync.reduce((a, b) => a + b, 0) / s.sync.length).toFixed(1) : null };
  });
  const one = segs.find(s => s.k === 1), two = segs.find(s => s.k === 2);
  const lost = benchLost() || c.lost;
  const verdict = lost ? "CONTEXT LOST" : !one.hold ? "RED" : two && two.hold ? "GREEN" : "AMBER";
  bench.results.push({ id: S.id, name: S.name, info: S.info || "", expect: S.expect, probe: c.probe, segs, verdict, capped: c.capped, wallS: +((c.tEnd - c.t0) / 1000).toFixed(1), pathFrames: c.f });
  const next = c.i + 1;
  bench.cur = null;
  if (bench.gameR && bench.gameR.getContext().isContextLost()) { bench.error = bench.error || "the game's WebGL context was lost; the run stopped"; benchEnd(); return; }
  if (next < bench.settings.length) benchStartSetting(next);
  else benchEnd();
}

// either context (the game's, or the rebuilt one) lost
function benchLost() {
  try { return !!((bench.gameR && bench.gameR.getContext().isContextLost()) || (bench.R && bench.R.getContext().isContextLost())); } catch (e) { return true; }
}
function benchFrame(now) {
  if (bench.done) return;
  if (bench.cur && benchLost()) { bench.cur.lost = true; bench.cur.tEnd = now; benchFinishSetting(); return; }
  try { benchStep(now); }
  catch (e) {
    bench.error = String(e && e.stack || e);
    console.error("bench", e);
    benchEnd();
  }
}
function benchStep(now) {
  const L = window.__lp, last = bench.lastNow; bench.lastNow = now;
  if (bench.phase === "wait") {
    bench.waitFrames++;
    if (bench.t0 === null) { bench.t0 = now; L.api.skipScreens(); }
    L.update(BENCH.dt); renderer.render(scene, camera);   // the game runs on (the cities build in its frames) until the world is ready
    const ready = (!L.artReady || L.artReady()) && Object.keys(typeof MODELS !== "undefined" ? MODELS : {}).every(k => MODELS[k].lazy || modelState[k] !== "loading");
    benchSay(ready ? "starting" : "waiting for the world", 0);
    if (ready || now - bench.t0 > BENCH.readyMaxS * 1000) { bench.phase = "refresh"; bench.refresh = []; bench.readyLate = !ready; }
    return;
  }
  if (bench.phase === "refresh") {   // the screen's own rate, drawing nothing
    if (last !== null) bench.refresh.push(now - last);
    if (bench.refresh.length >= BQ.refreshFrames) {
      const d = bench.refresh.slice().sort((a, b) => a - b), med = d[Math.floor(d.length / 2)] || 16.7;
      bench.refreshHz = Math.round(1000 / med);
      benchBegin();
    }
    return;
  }
  if (bench.phase === "vendor") { benchSay("loading bloom", benchProgress()); return; }
  if (bench.phase === "warmup") {   // (v263) the whole page's warm-up: the path flown and drawn, measured by nobody
    const n = Math.max(1, Math.round(BQ.warmS / BENCH.dt));
    benchSay(`warming up  ${Math.ceil((n - bench.warmFrames) * BENCH.dt)} s`, 0);
    benchInput(bench.warmFrames * BENCH.dt);
    L.update(BENCH.dt);
    bench.R.info.reset();
    benchDraw(1);
    if (++bench.warmFrames >= n) { L.api.clearStick(); L.api.setThrottle(false); bench.startedAt = new Date(); benchStartSetting(0); }
    return;
  }
  const c = bench.cur;
  if (!c) return;
  benchKeepSize();
  const total = benchPathFrames();
  if (bench.phase === "warm") {
    benchSay(`${c.i + 1}/${bench.settings.length}  ${c.S.name}  (warming up)`, benchProgress());
    window.__lp.update(BENCH.dt);   // parked at the start, no input: the camera and the world settle
    bench.R.info.reset();
    benchDraw(1, c.S);
    bench.rowWarmFrames++;
    if (++c.warm >= Math.max(1, Math.round(BQ.rowWarmS / BENCH.dt))) { bench.phase = "run"; c.t0 = now; c.prevNow = null; }
    return;
  }
  // "run": the delta since the last frame belongs to the frame drawn then
  if (c.prevNow !== null && !c.skipNext && c.prevSeg) c.prevSeg.d.push(now - c.prevNow);
  c.skipNext = false; c.prevSeg = null;
  if (c.f >= total || now - c.t0 > BQ.capS * 1000) {
    c.capped = c.f < total; c.tEnd = now;
    benchFinishSetting();
    return;
  }
  const k = benchMultAt(c.f), seg = c.segs[BENCH.mults.indexOf(k)];
  const counted = (c.f % BQ.block) >= BQ.blockSkip;
  const sync = counted && (c.f % BQ.syncEvery === 0);
  const tw = sync ? performance.now() : 0;
  benchInput(c.f * BENCH.dt, c.S);
  const tu0 = performance.now();
  L.update(BENCH.dt);
  const tu1 = performance.now();
  bench.R.info.reset();
  const td0 = performance.now();
  benchDraw(k, c.S);
  const td1 = performance.now();
  if (counted) { seg.calls += bench.R.info.render.calls / k; seg.tris += bench.R.info.render.triangles / k; seg.n++; seg.upd += tu1 - tu0; seg.draw += (td1 - td0) / k; }
  if (sync) {
    const gl = bench.R.getContext();
    bench.R.setRenderTarget(null);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, bench.px || (bench.px = new Uint8Array(4)));
    seg.sync.push(performance.now() - tw);
    c.skipNext = true;
  }
  if (!c.probe) c.probe = benchProbe();
  c.prevNow = now; c.prevSeg = counted ? seg : null;
  if (c.f % BQ.block === 0) benchSay(`${c.i + 1}/${bench.settings.length}  ${c.S.name}  ${k}x`, benchProgress());   // once a block: the page's text is work too
  c.f++;
}
function benchProgress() {
  const n = bench.settings.length || 1, c = bench.cur;
  return ((c ? c.i : bench.results.length) + (c ? c.f / benchPathFrames() : 0)) / n;
}
// a turn of the iPad mid-run: input.js resets the game's renderer to the base; the setting is put back
function benchKeepSize() {
  const R = bench.R, want = bench.cur && bench.cur.S.expect.pr !== undefined ? bench.cur.S.expect.pr : bench.base.pr;
  if (R.getPixelRatio() !== want) R.setPixelRatio(want);
  const sz = R.getSize(new THREE.Vector2());
  if (sz.x !== window.innerWidth || sz.y !== window.innerHeight) { R.setSize(window.innerWidth, window.innerHeight); if (bench.composer) bench.composer.setSize(window.innerWidth, window.innerHeight); }
}

function benchLoadVendor() {
  const names = BENCH.vendor.slice();
  const next = () => {
    if (!names.length) { bench.vendorLoaded = true; benchStartSetting(bench.settings.findIndex(s => s.id === "bloom")); return; }
    const s = document.createElement("script");
    s.src = BENCH.vendorDir + names.shift() + ".js";
    s.dataset.bench = "vendor";
    s.onload = next;
    s.onerror = () => { bench.error = "could not load " + s.src; benchEnd(); };
    document.head.appendChild(s);
  };
  next();
}

function benchBegin() {
  const L = window.__lp, R = renderer;
  bench.gameR = R; bench.R = R;
  bench.base = { pr: R.getPixelRatio(), shadow: !!R.shadowMap.enabled, mapSize: sunLight.shadow.mapSize.x, tone: R.toneMapping, exposure: R.toneMappingExposure };
  R.info.autoReset = false;
  benchDevice();
  L.api.skipScreens();
  L.api.setVehicle(BENCH.path.vehicle);
  bench.settings = benchSettings();
  bench.duskNote = benchDuskNote();   // (v264)
  { const t = document.getElementById("benchDuskTop"); if (t) t.textContent = bench.duskNote; }
  bench.startedAt = new Date();
  // (v263) warm up first: the path flown and drawn for BENCH.warmS, then every row starts from a fresh spawn
  benchSpawn();
  bench.warmFrames = 0; bench.phase = "warmup";
}

function benchEnd() {
  if (bench.done) return;
  try {
    if (bench.cur && bench.cur.S.undo) bench.cur.S.undo();
    if (bench.cur && bench.cur.S.path) { try { window.__lp.api.setVehicle(BENCH.path.vehicle); } catch (e) {} }   // (v264) a run stopped inside a row with its own path: his vehicle back, as benchFinishSetting does
    benchBloom(false); benchProps(null);
    if (bench.R && bench.R !== bench.gameR) benchRebuild(true);
    if (bench.gameR) bench.gameR.info.autoReset = true;
    bench.final = bench.gameR ? benchProbe() : null;
  } catch (e) { bench.error = bench.error || String(e); }
  try { const L = window.__lp; L.api.clearStick(); L.api.setThrottle(false); } catch (e) {}
  benchRestoreStorage();
  bench.done = true; bench.phase = "done";
  bench.endedAt = new Date();
  benchShowResult();
}

// ---- the result: big bars, for a photograph -----------------------------------------------------------------------
function benchShowResult() {
  const box = document.getElementById("benchResult"), top = document.getElementById("benchTop");
  if (!box) return;
  if (top) top.style.display = "none";
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const C = BENCH.colours, chip = v => `<span class="bChip" style="background:${v === "GREEN" ? C.green : v === "AMBER" ? C.amber : v === "RED" ? C.red : "#b8c0cc"}">${v}</span>`;
  const when = (bench.startedAt || new Date());
  const pad = n => String(n).padStart(2, "0");
  const date = `${when.getFullYear()}-${pad(when.getMonth() + 1)}-${pad(when.getDate())} ${pad(when.getHours())}:${pad(when.getMinutes())}`;
  const mins = bench.startedAt && bench.endedAt ? ((bench.endedAt - bench.startedAt) / 60000).toFixed(1) : "?";
  const kTri = t => t >= 1e6 ? (t / 1e6).toFixed(1) + "M" : Math.round(t / 1000) + "k";
  let rows = "";
  for (const r of bench.results) {
    const one = r.segs.find(s => s.k === 1) || r.segs[0];
    const info = `${one.calls} draws · ${kTri(one.tris)} tris${one.gpuMs !== null ? ` · frame done ≈ ${one.gpuMs} ms` : ""}` +
      `${typeof one.updMs === "number" ? ` · update ${one.updMs.toFixed(1)} ms · draw ${one.drawMs.toFixed(1)} ms` : ""}${r.capped ? " · stopped early" : ""}`;
    rows += `<div class="bRow" data-id="${esc(r.id)}" data-verdict="${r.verdict}"><div class="bLab"><div class="bName">${chip(r.verdict)}${esc(r.name)}</div><div class="bInfo">${esc(info)}</div></div><div class="bBars">`;
    for (const s of r.segs) {
      const w = Math.max(2, Math.min(100, s.fps / 60 * 100));
      rows += `<div class="bbar ${s.colour}" data-k="${s.k}"><i style="width:${w.toFixed(1)}%"></i>${s.colour === "a" ? "<b>AMBER</b>" : s.colour === "r" ? "<b>RED</b>" : ""}<span>${Math.round(s.fps)}<small>fps</small></span><em>${s.k}x · p95 ${Math.round(s.p95)}ms</em></div>`;
    }
    rows += `</div></div>`;
  }
  // (v263) the drift: BASE first against BASE last
  let drift = "";
  {
    const a = bench.results.find(r => r.id === "base"), b = bench.results.find(r => r.id === "base2");
    const one = r => r && (r.segs.find(s => s.k === 1) || r.segs[0]);
    const A = one(a), B2 = one(b);
    if (A && B2) {
      const ms = A.gpuMs !== null && B2.gpuMs !== null;
      bench.drift = { fps: +(B2.fps - A.fps).toFixed(1), ms: ms ? +(B2.gpuMs - A.gpuMs).toFixed(1) : null };
      const sign = v => (v > 0 ? "+" : "") + v;
      drift = `<div class="bDrift" id="benchDrift">DRIFT (the page's own noise): BASE first ${A.fps.toFixed(1)} fps${ms ? ` · frame done ${A.gpuMs} ms` : ""}, BASE again last ${B2.fps.toFixed(1)} fps${ms ? ` · ${B2.gpuMs} ms` : ""}: ` +
        `${sign(bench.drift.fps)} fps${ms ? `, ${sign(bench.drift.ms)} ms` : ""} with nothing changed. A row that differs from BASE by less than this says nothing.</div>`;
    } else if (a) drift = `<div class="bDrift" id="benchDrift">DRIFT unknown: the run stopped before BASE ran again.</div>`;
  }
  const scr = `${screen.width}x${screen.height}`, vp = `${window.innerWidth}x${window.innerHeight}`;
  box.innerHTML =
    `<div class="bHead">Little Pilot bench · ${esc(date)}${bench.quick ? " · QUICK (harness)" : ""}</div>` +
    `<div class="bDev">GPU: ${esc(bench.gpu)} · devicePixelRatio ${window.devicePixelRatio} · screen ${scr} · view ${vp} · refresh ${bench.refreshHz || "?"} Hz · ${bench.cache ? esc(bench.cache) + " · " : ""}${mins} min</div>` +
    `<div class="bRule">Bars: mean fps of the scene drawn 1x · 2x · 4x a frame. Holds 60 = mean ≥ ${BENCH.holdFps} fps and p95 ≤ ${BENCH.holdP95} ms. ` +
    `GREEN: holds 60 at 2x (headroom) · AMBER: holds 60 at 1x only · RED: below 60 at 1x. Bar: green holds 60, amber ≥ ${BENCH.amberFps} fps, red below. ` +
    `"Frame done" = ms from a frame's start until the GPU has finished it, at 1x (sampled every ${BQ.syncEvery} frames). ` +
    `"Update" = the game's own step; "draw" = the render call on the CPU side (three.js and the GL commands), not the GPU's time. ` +
    `Warmed up ${BQ.warmS} s before the first row and ${+BQ.rowWarmS.toFixed(2)} s before each.</div>` + drift +
    (bench.readyLate ? `<div class="bWarn">The world had not finished loading after ${BENCH.readyMaxS} s when the run started: the numbers may be low on draws.</div>` : "") +
    (bench.results.some(r => r.verdict === "CONTEXT LOST") ? `<div class="bWarn">CONTEXT LOST: the iPad dropped a WebGL context during that setting (memory); its numbers mean nothing.</div>` : "") +
    (bench.duskNote ? `<div class="bWarn" id="benchDuskNote">${esc(bench.duskNote)}</div>` : "") +
    (bench.error ? `<div class="bErr">Error: ${esc(bench.error.split("\n")[0])}</div>` : "") +
    `<div class="bRows">${rows}</div>` +
    `<div class="bFoot"><button id="benchAgain">Run again</button><span class="bRule">${esc(bench.results[0] ? bench.results[0].info : "")}</span></div>`;
  box.classList.add("on");
  const again = document.getElementById("benchAgain");
  if (again) again.onclick = () => location.reload();
}

// the lp.* keys as they were before the run: at its end, and if the page goes away mid-run
function benchRestoreStorage() {
  try { if (bench.lsSnap) { for (const k of Object.keys(localStorage)) if (/^lp\./.test(k) && !(k in bench.lsSnap)) localStorage.removeItem(k); for (const k in bench.lsSnap) localStorage.setItem(k, bench.lsSnap[k]); } } catch (e) {}
}

// ---- go -------------------------------------------------------------------------------------------------------------
try { bench.lsSnap = {}; for (const k of Object.keys(localStorage)) if (/^lp\./.test(k)) bench.lsSnap[k] = localStorage.getItem(k); } catch (e) { bench.lsSnap = null; }
benchUi();
window.addEventListener("pagehide", benchRestoreStorage);
window.addEventListener("beforeunload", benchRestoreStorage);
// input.js reloads the page 3 s after a lost context (right for him); here a reload would throw away the results, so the
// bench answers its timer with the restore event it waits for, stops, and shows CONTEXT LOST
renderer.domElement.addEventListener("webglcontextlost", () => {
  renderer.domElement.dispatchEvent(new Event("webglcontextrestored"));
  if (bench.cur) { bench.cur.lost = true; bench.cur.tEnd = bench.lastNow; try { benchFinishSetting(); } catch (e) { benchEnd(); } }
});
window.__benchFrame = benchFrame;
