"use strict";
// THE BENCH (v246; ART.md step 1): the parent's measuring page, `/cockpit/?bench=1` (cockpit/js/bench.js). Run here in
// its quick mode (&quick=1: a few frames per setting), on the harness's stubbed rAF, so it judges the page's wiring and
// what each setting really does -- never a number of frames per second (the iPad's photo is the only judge of those).
//   BN1  ?bench=1&quick=1 runs every setting to the result screen: no throw, no page error, every setting measured at
//        1x, 2x and 4x, the vendored post-processing loaded for it (and only then)
//   BN2  every setting is really applied, read off the renderer and the scene on its first measured frame: the pixel
//        ratio (and the drawing buffer), log depth (a rebuilt renderer), the shadow map's size (the map itself) or
//        none, the tone-mapping constant, the bloom pass present at half resolution, the props instanced (one
//        InstancedMesh a shape, every prop an instance) or merged (one plain mesh a shape, the same props); the base
//        is the game as it ships; and after the run everything is the base again
//   BN3  the bars: a row per setting, three bars each (1x 2x 4x) coloured green / amber / red (an amber or red one also
//        saying so in words), a verdict chip, the small lines at least 16 px and near-white, the
//        device line (the GPU, devicePixelRatio, the screen), a run date and the thresholds on screen; every bar inside
//        the iPad's screen both ways (1024x768 and 820x1180)
//   BN4  without the param nothing of the bench exists: no __bench, no frame hook, no overlay, no bench.js or vendored
//        script loaded or fetched, no EffectComposer
//   (v263)
//   BN5  the noise: the page warms up before the first measurement (the path flown and drawn, BENCH.warmS) and before
//        every row (BENCH.rowWarmS); BASE is measured first AND again last, and the result states the drift between them
//   BN6  a row per win of the release (perf.js's PERF.wins): "<win> OFF", whose probe reads that one win off and the
//        others on; after the run every win is on again
//   BN7  (v264) the dusk row ("the new look at dusk over the river"): on ?bench=1 the settings hold no such row and
//        the page says so in plain words, naming look=new; on ?bench=1&look=new the row is there and runs through the
//        REAL hook (window.lookDuskBench, lookdusk.js: its spawn and input, apply before the first frame, every frame
//        drawn its way) at the hook's pixel ratio 2 on its first measured frame, and undo() puts the base back for the
//        rows after it
//   BN8  the CPU split: every row carries the ms in the game's update and in the render call, finite and >= 0, and
//        shows them
const path = require("path");
const { fastSkip } = require("./harness_tiers.js");
const ROOT = path.resolve(__dirname, "..");

const EXPECT_IDS = (dpr, perfIds = [], dusk = false) => {
  const base = Math.min(dpr, 1.5), ids = ["base"].concat(perfIds.map(id => "off-" + id));   // (v263) the release's wins, right after BASE
  for (const pr of [1, 1.5, 2]) if (pr !== base) ids.push("px" + pr);
  // log depth (a second context) last of the settings; (v263) the dusk row before it when its entry point exists, BASE again at the very end
  return ids.concat(["shOff", "sh2048", "bloom", "aces", "propsInst", "propsMerged"], dusk ? ["dusk"] : [], ["logOff", "base2"]);
};

async function pumpUntil(page, cond, maxFrames, chunk = 6) {
  for (let n = 0; n < maxFrames; n += chunk) {
    const done = await page.evaluate(([chunk, cond]) => {
      for (let i = 0; i < chunk; i++) {
        const q = window.__rafQueue; window.__rafQueue = [];
        window.__simTime += 1000 / 60;
        for (const cb of q) cb(window.__simTime);
      }
      return !!(new Function("return (" + cond + ")"))();
    }, [chunk, cond]);
    if (done) return true;
  }
  return false;
}

// nothing of the bench on a page opened without the param
async function absent(page) {
  return page.evaluate(() => {
    const srcs = [...document.scripts].map(s => s.src || "");
    const res = performance.getEntriesByType("resource").map(e => e.name);
    return {
      bench: typeof window.__bench, hook: typeof window.__benchFrame, overlay: !!document.getElementById("bench"),
      tags: srcs.filter(s => /bench\.js|vendor\/three-r128/.test(s)),
      fetched: res.filter(s => /bench\.js|vendor\/three-r128/.test(s)),
      composer: typeof THREE.EffectComposer, bloom: typeof THREE.UnrealBloomPass,
      benchGlobals: ["BENCH", "benchFrame", "benchProbe"].filter(n => typeof window[n] !== "undefined"),
    };
  });
}
const absentOk = a => a.bench === "undefined" && a.hook === "undefined" && !a.overlay && !a.tags.length && !a.fetched.length &&
  a.composer === "undefined" && a.bloom === "undefined" && !a.benchGlobals.length;

// what a setting's probe must read (base: the game's own settings, B)
function judgeProbe(r, B, dpr) {
  const p = r.probe, bad = [];
  if (!p) return ["no probe"];
  const want = Object.assign({ pr: B.pr, logDepth: true, shadow: B.shadow, mapSize: B.shadow ? B.mapSize : undefined, tone: B.tone, bloom: false, props: null }, r.expect);
  if (Math.abs(p.pr - want.pr) > 1e-9) bad.push(`pixel ratio ${p.pr}, not ${want.pr}`);
  if (Math.abs(p.bufW - Math.round(p.cssW * want.pr)) > 1) bad.push(`drawing buffer ${p.bufW} wide, not ${p.cssW} x ${want.pr}`);
  if (p.logDepth !== want.logDepth) bad.push(`log depth ${p.logDepth}`);
  if (p.rebuilt !== !want.logDepth) bad.push(`renderer rebuilt ${p.rebuilt}`);
  if (p.shadow !== want.shadow) bad.push(`shadows ${p.shadow}`);
  if (want.shadow && p.mapSize !== want.mapSize) bad.push(`shadow map ${p.mapSize}, not ${want.mapSize}`);
  if (p.tone !== want.tone) bad.push(`tone mapping ${p.tone}, not ${want.tone}`);
  if (p.bloom !== want.bloom) bad.push(`bloom pass ${p.bloom}`);
  if (want.bloom && Math.abs(p.bloomW - Math.round(p.bufW / 2)) > 1) bad.push(`bloom at ${p.bloomW} wide, not half of ${p.bufW}`);
  if (want.props === "instanced" && !(p.propGroups === 1 && p.inst === 3 && p.merged === 0 && p.instances === B.propsN)) bad.push(`instanced props ${JSON.stringify(p)}`);
  if (want.props === "merged" && !(p.propGroups === 1 && p.merged === 3 && p.inst === 0 && p.mergedVerts === B.propsVerts)) bad.push(`merged props ${JSON.stringify(p)}`);
  if (!want.props && (p.propGroups || p.inst || p.merged)) bad.push(`props left in the scene ${JSON.stringify(p)}`);
  // (v263) the release's wins: all on, but the one a row turns off
  if (p.perf) for (const id in p.perf) if (p.perf[id] !== (id !== want.perfOff)) bad.push(`win ${id} is ${p.perf[id] ? "on" : "off"}`);
  if (want.perfOff && !(p.perf && want.perfOff in p.perf)) bad.push(`no state for the win ${want.perfOff}`);
  return bad;
}

module.exports = async function benchChecks({ newPage, check, beat }) {
  beat = beat || (() => {});
  const { page, errors } = await newPage(1024, 768);

  // ---- BN4: the game as it opens, no param --------------------------------------------------------------------------
  await pumpUntil(page, "true", 30);
  const a0 = await absent(page);
  check("BN4: without ?bench=1 nothing of the bench exists -- no __bench, no frame hook, no overlay, no bench.js or vendored script loaded or fetched, no EffectComposer",
    absentOk(a0), JSON.stringify(a0));

  // ---- BN1: the quick run ---------------------------------------------------------------------------------------------
  const url = page.url().replace(/[?#].*$/, "") + "?bench=1&quick=1&look=v265";   // (v266) the bench is measured here on the game as v265 shipped it: its rows and words still speak of ?look=new and a dusk row (QUEUE: the bench on the live game)
  await page.goto(url, { timeout: 120000 });
  await page.waitForFunction(() => !!window.__lp, null, { timeout: 60000 });
  const loaded = await pumpUntil(page, "window.__bench", 600);
  const before = loaded ? await page.evaluate(() => ({ composer: typeof THREE.EffectComposer, vendorTags: document.querySelectorAll('script[data-bench="vendor"]').length })) : null;
  beat("bench page loaded");
  const finished = loaded && await pumpUntil(page, "window.__bench.done", 20000, 8);
  beat("bench quick run " + (finished ? "done" : "NOT done"));
  const out = await page.evaluate(() => {
    const b = window.__bench;
    if (!b) return null;
    let propsN = 0, propsVerts = 0;
    try {
      const d = b.propDefs;
      if (d) { propsN = d.items.length; for (const it of d.items) { const g = d.geos[it.k]; propsVerts += g.index ? g.index.count : g.attributes.position.count; } }
    } catch (e) {}
    return {
      done: b.done, error: b.error, quick: b.quick, dpr: window.devicePixelRatio,
      ids: b.settings.map(s => s.id), base: Object.assign({}, b.base, { propsN, propsVerts }),
      results: b.results.map(r => ({ id: r.id, name: r.name, expect: r.expect, probe: r.probe, verdict: r.verdict, segs: r.segs.map(s => ({ k: s.k, frames: s.frames, fps: s.fps, colour: s.colour, calls: s.calls, updMs: s.updMs, drawMs: s.drawMs })) })),
      // (v263)
      warmFrames: b.warmFrames, rowWarmFrames: b.rowWarmFrames, warmWant: Math.round(BQ.warmS / BENCH.dt), rowWarmWant: Math.max(1, Math.round(BQ.rowWarmS / BENCH.dt)),
      warmFull: [BENCH.warmS, BENCH.rowWarmS], drift: b.drift || null,
      perf: typeof PERF !== "undefined" && PERF && PERF.wins ? { ids: PERF.wins.map(w => w.id), names: PERF.wins.map(w => w.name), state: Object.assign({}, PERF.state()) } : null,
      duskNote: (() => { const d = document.getElementById("benchDuskNote"); return d ? { t: d.innerText, px: parseFloat(getComputedStyle(d).fontSize), vis: d.getBoundingClientRect().height > 0 } : null; })(),
      duskTop: (document.getElementById("benchDuskTop") || {}).textContent || "",
      duskHook: typeof window.lookDuskBench === "object" ? window.lookDuskBench.available() : null,
      vehicle: window.__lp.state.vehicle || (window.__lp.state.vp && window.__lp.state.vp.id) || null,
      final: b.final, gameCanvas: renderer.domElement.style.display !== "none" && document.body.contains(renderer.domElement),
      stray: document.getElementById("benchGl") ? 1 : 0,
      vendorTags: document.querySelectorAll('script[data-bench="vendor"]').length, composer: typeof THREE.EffectComposer, bloom: typeof THREE.UnrealBloomPass,
      rev: THREE.REVISION,
    };
  });
  // (v262, ENGINE-AWARE) the bloom setting is three.js r128's own vendored pass (cockpit/js/vendor/three-r128/): on
  // another engine (HARNESS_ENGINE=187) bench.js leaves that setting out, and here its row, its files and its BN2 line
  // are not expected -- everything else is asked as on r128.
  const r128 = !out || out.rev === "128";
  const perfIds = out && out.perf ? out.perf.ids : [];
  const want = EXPECT_IDS(out ? out.dpr : 1, perfIds, false).filter(id => r128 || id !== "bloom");   // (v264) no look=new in this address: no dusk row
  const errs = errors.filter(e => !/flatShading/.test(e));
  const ran = !!out && out.done && !out.error && out.quick && JSON.stringify(out.ids) === JSON.stringify(want) &&
    out.results.length === want.length && out.results.every((r, i) => r.id === want[i] && r.segs.length === 3 && r.segs.every(s => s.frames > 0 && s.calls > 0));
  check("BN1: ?bench=1&quick=1 runs every setting to the result screen -- no throw, no page error, each measured at 1x, 2x and 4x",
    ran && !errs.length, JSON.stringify({ finished, error: out && out.error, ids: out && out.ids, want, errs: errs.slice(0, 4), segs: out && out.results.map(r => r.id + ":" + r.segs.map(s => s.frames + "/" + s.calls).join(",")) }));
  check("BN1: the vendored post-processing (three.js r128's examples/js) is loaded for the bloom setting and not before",
    !!before && before.composer === "undefined" && before.vendorTags === 0 && !!out && (r128 ? out.vendorTags === 6 && out.composer === "function" && out.bloom === "function" : out.vendorTags === 0 && out.composer === "undefined"),
    JSON.stringify({ before, after: out && { tags: out.vendorTags, composer: out.composer, bloom: out.bloom } }));

  // ---- BN2: every setting really applied -------------------------------------------------------------------------------
  const byKind = { "pixel ratio": /^(base|base2|px[\d.]+)$/, "log depth (a rebuilt renderer)": /^logOff$/, "shadows (the map's own size, or none)": /^sh/, "bloom (the pass, at half resolution)": /^bloom$/,
    "tone mapping (the constant)": /^(aces|toneNone)$/, "props (instanced: an InstancedMesh a shape; merged: a plain mesh a shape; the same props)": /^props/ };
  for (const [kind, re] of Object.entries(byKind)) {
    if (!r128 && /^bloom/.test(kind)) { console.log(`SKIP  bench_checks: BN2 ${kind} -- three.js r${out.rev}: the bloom is r128's own, bench.js leaves the setting out`); continue; }
    const rs = out ? out.results.filter(r => re.test(r.id)) : [];
    const bad = rs.map(r => ({ id: r.id, bad: judgeProbe(r, out.base, out.dpr) })).filter(x => x.bad.length);
    check(`BN2: ${kind} is really applied, read off the renderer and the scene on the setting's first measured frame`,
      rs.length > 0 && !bad.length, JSON.stringify(bad.length ? bad : rs.map(r => ({ id: r.id, probe: r.probe }))).slice(0, 1500));
  }
  {
    const f = out && out.final, B = out && out.base;
    const ok = !!f && f.pr === B.pr && f.logDepth && !f.rebuilt && f.shadow === B.shadow && (!B.shadow || f.mapSize === B.mapSize) && f.tone === B.tone && !f.bloom &&
      !f.propGroups && out.gameCanvas && !out.stray;
    check("BN2: after the run everything is the base again -- the game's own renderer and canvas, its pixel ratio, shadows and tone, no bloom, no props",
      ok, JSON.stringify({ final: f, base: B, gameCanvas: out && out.gameCanvas, stray: out && out.stray }));
  }

  // ---- BN5 (v263): the noise ------------------------------------------------------------------------------------------
  {
    const ok = !!out && out.warmFrames >= out.warmWant && out.warmWant >= 2 && out.rowWarmFrames >= out.rowWarmWant * want.length && out.warmFull[0] >= 3 && out.warmFull[1] >= 0.5;
    check("BN5: the page warms up before it measures -- the path flown and drawn before the first row (BENCH.warmS, at least 3 s on the iPad) and every row drawn again after its setting is applied (BENCH.rowWarmS)",
      ok, JSON.stringify(out && { warmFrames: out.warmFrames, warmWant: out.warmWant, rowWarmFrames: out.rowWarmFrames, rowWarmWant: out.rowWarmWant, rows: want.length, onTheIpad: out.warmFull }));
    const ids = out ? out.results.map(r => r.id) : [];
    const b1 = out && out.results[0], b2 = out && out.results[out.results.length - 1];
    const text = await page.evaluate(() => { const d = document.getElementById("benchDrift"); return d ? { t: d.innerText, px: parseFloat(getComputedStyle(d).fontSize), vis: d.getBoundingClientRect().height > 0 } : null; });
    const twice = ids[0] === "base" && ids[ids.length - 1] === "base2" && ids.filter(i => /^base/.test(i)).length === 2 && JSON.stringify(b1.expect) === "{}" && JSON.stringify(b2.expect) === "{}" && !judgeProbe(b2, out.base, out.dpr).length;
    check("BN5: BASE is measured first AND again last (the game as it ships both times), and the result states the drift between the two in fps, with what it means",
      twice && !!text && text.vis && text.px >= 16 && /DRIFT/.test(text.t) && /BASE first [\d.]+ fps/.test(text.t) && /last [\d.]+ fps/.test(text.t) && /[+-]?[\d.]+ fps(, [+-]?[\d.]+ ms)? with nothing changed/.test(text.t) && /less than this says nothing/.test(text.t) && !!out.drift && Number.isFinite(out.drift.fps),
      JSON.stringify({ ids, text, drift: out && out.drift }).slice(0, 900));
  }
  // ---- BN6 (v263): the release's wins, one row each ------------------------------------------------------------------
  {
    const rows = out ? out.results.filter(r => /^off-/.test(r.id)) : [];
    const bad = rows.map(r => ({ id: r.id, bad: judgeProbe(r, out.base, out.dpr) })).filter(x => x.bad.length);
    const named = rows.every((r, i) => r.id === "off-" + perfIds[i] && r.name === out.perf.names[i] + " OFF" && r.expect.perfOff === perfIds[i]);
    const allOn = !!out && !!out.perf && Object.values(out.perf.state).every(v => v === true) && !!out.final && !!out.final.perf && Object.values(out.final.perf).every(v => v === true);
    check("BN6: every win of the release (PERF.wins) has its own row, '<win> OFF', whose first measured frame reads that one win off and every other on; after the run every win is on again",
      perfIds.length > 0 && rows.length === perfIds.length && named && !bad.length && allOn,
      JSON.stringify({ perf: out && out.perf, rows: rows.map(r => ({ id: r.id, perf: r.probe && r.probe.perf })), bad }).slice(0, 1200));
  }
  // ---- BN7 (v264): the dusk row. This address lacks look=new: no row, and the page says why ------------------------------
  {
    const n = out && out.duskNote;
    check("BN7: on ?bench=1 (no look=new) the settings hold no dusk row, and the result says so in plain words a photograph can read (NO DUSK ROW ... lacks look=new ... ?bench=1&look=new), as the bar at the top did while it ran",
      !!out && !out.ids.includes("dusk") && out.duskHook === false && !!n && n.vis && n.px >= 16 && /NO DUSK ROW/.test(n.t) && /lacks look=new/.test(n.t) && /\?bench=1&look=new/.test(n.t) && out.duskTop === n.t,
      JSON.stringify({ ids: out && out.ids, hook: out && out.duskHook, note: n, top: out && out.duskTop }).slice(0, 700));
  }
  // ---- BN8 (v263): the CPU split ---------------------------------------------------------------------------------------
  {
    const segs = out ? out.results.flatMap(r => r.segs.map(s => ({ id: r.id, k: s.k, updMs: s.updMs, drawMs: s.drawMs }))) : [];
    const bad = segs.filter(s => !(Number.isFinite(s.updMs) && s.updMs >= 0 && Number.isFinite(s.drawMs) && s.drawMs >= 0));
    const shown = await page.evaluate(() => [...document.querySelectorAll("#benchResult .bInfo")].map(e => e.innerText));
    check("BN8: every row carries the CPU split -- ms in the game's update and ms in the render call, finite and not negative -- and shows both at 1x; the page says the draw figure is CPU side, not the GPU's time",
      segs.length === want.length * 3 && !bad.length && shown.length === want.length && shown.every(t => /update [\d.]+ ms · draw [\d.]+ ms/.test(t)) && /not the GPU's time/.test(await page.evaluate(() => document.getElementById("benchResult").innerText)),
      JSON.stringify({ bad: bad.slice(0, 4), shown: shown.slice(0, 2) }));
  }

  // ---- BN3: the bars --------------------------------------------------------------------------------------------------
  for (const [w, h] of [[1024, 768], [820, 1180]]) {
    await page.setViewportSize({ width: w, height: h });
    await page.waitForTimeout(150);
    const ui = await page.evaluate(() => {
      const box = document.getElementById("benchResult");
      box.scrollTop = 0;
      // (v263) more rows than a landscape screen holds: the list scrolls, and every bar must be reachable by it
      const reach = [...document.querySelectorAll("#benchResult .bbar")].map(b => { b.scrollIntoView({ block: "nearest" }); const r = b.getBoundingClientRect(); return r.top >= -0.5 && r.bottom <= innerHeight + 0.5; });
      box.scrollTop = 0;
      const vis = el => { const r = el.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; };
      const rows = [...document.querySelectorAll("#benchResult .bRow")];
      const bars = [...document.querySelectorAll("#benchResult .bbar")];
      const text = box ? box.innerText : "";
      return {
        on: !!box && box.classList.contains("on") && getComputedStyle(box).display !== "none",
        rows: rows.map(r => ({ id: r.dataset.id, verdict: r.dataset.verdict, chip: !!r.querySelector(".bChip"), bars: r.querySelectorAll(".bbar").length })),
        bars: bars.map(b => ({ c: [...b.classList].filter(c => /^[gar]$/.test(c)), k: b.dataset.k, box: vis(b), fill: vis(b.querySelector("i")).w, label: b.innerText })),
        // (v246 round 2) legible in a phone photo: the small lines at least 16 px and near-white
        small: [".bDev", ".bRule", ".bInfo", ".bbar em"].map(sel => [...document.querySelectorAll("#benchResult " + sel)].map(e => {
          const cs = getComputedStyle(e), m = cs.color.match(/\d+/g).map(Number);
          return { sel, px: parseFloat(cs.fontSize), lum: (m[0] + m[1] + m[2]) / 3 };
        })).flat(),
        fpsPx: bars.map(b => parseFloat(getComputedStyle(b.querySelector("span")).fontSize)),
        dev: (box && box.querySelector(".bDev") || {}).innerText || "", head: (box && box.querySelector(".bHead") || {}).innerText || "", rule: text,
        W: innerWidth, H: innerHeight, reach, scroll: getComputedStyle(box).overflowY,
      };
    });
    const rowsOk = ui.rows.length === want.length && ui.rows.every((r, i) => r.id === want[i] && r.bars === 3 && r.chip && /^(GREEN|AMBER|RED)$/.test(r.verdict));
    const barsOk = ui.bars.length === want.length * 3 && ui.bars.every(b => b.c.length === 1 && b.fill > 0 && /fps/.test(b.label) && /p95/.test(b.label));
    // (v263) the rows no longer all fit a landscape screen: every bar inside its width and big, the first row (BASE) on the
    // screen as it opens, and every other bar reached by scrolling the list (never cut off for good)
    const inside = ui.bars.every(b => b.box.l >= 0 && b.box.t >= 0 && b.box.r <= ui.W + 0.5 && b.box.h >= 30 && b.box.w >= 60) &&
      ui.bars.slice(0, 3).every(b => b.box.b <= ui.H + 0.5) && ui.reach.length === ui.bars.length && ui.reach.every(Boolean) && /auto|scroll/.test(ui.scroll);
    const devOk = /GPU: \S/.test(ui.dev) && /devicePixelRatio \d/.test(ui.dev) && /screen \d+x\d+/.test(ui.dev) && /\d{4}-\d\d-\d\d \d\d:\d\d/.test(ui.head);
    const legible = ui.small.length > 0 && ui.small.every(x => x.px >= 16 && x.lum >= 200) && ui.fpsPx.every(px => px >= (h > w ? 28 : 18));
    const ruleOk = /Holds 60 = mean ≥ \d+ fps and p95 ≤ \d+ ms/.test(ui.rule) && /GREEN/.test(ui.rule) && /AMBER/.test(ui.rule) && /RED/.test(ui.rule);
    check(`BN3: the result screen at ${w}x${h} -- a row per setting with a verdict chip and three green/amber/red bars (1x 2x 4x), the device line, the run date and the thresholds, every bar inside the screen's width, big, and on the screen or reached by scrolling the list`,
      ui.on && rowsOk && barsOk && inside && devOk && ruleOk && legible && !/· ·/.test(ui.dev),
      JSON.stringify({ on: ui.on, rowsOk, barsOk, inside, devOk, ruleOk, legible, small: ui.small.filter(x => !(x.px >= 16 && x.lum >= 200)).slice(0, 3), fpsPx: ui.fpsPx[0], dev: ui.dev, head: ui.head, rows: ui.rows.length, unreached: ui.reach.filter(x => !x).length, bad: ui.bars.filter(b => !(b.box.r <= ui.W + 0.5 && b.box.h >= 30 && b.box.w >= 60)).slice(0, 3) }).slice(0, 1500));
  }
  // ---- BN3: an amber or red bar carries its word, not colour alone (the run's numbers doctored on the page, re-shown, put back)
  {
    const marks = await page.evaluate(() => {
      const keep = JSON.stringify(__bench.results);
      __bench.results.forEach((r, i) => { if (i % 3) r.segs.forEach((s, j) => { s.colour = (i + j) % 2 ? "a" : "r"; s.fps = s.colour === "a" ? 50 : 30; }); });
      benchShowResult();
      const bars = [...document.querySelectorAll("#benchResult .bbar")].map(b => ({ c: [...b.classList].find(c => /^[gar]$/.test(c)), t: b.innerText }));
      __bench.results = JSON.parse(keep); benchShowResult();
      return bars;
    });
    const bad = marks.filter(b => (b.c === "a" && !/AMBER/.test(b.t)) || (b.c === "r" && !/RED/.test(b.t)) || (b.c === "g" && /AMBER|RED/.test(b.t)));
    check("BN3: every amber bar says AMBER and every red bar says RED (never colour alone); a green bar says neither",
      marks.some(b => b.c === "a") && marks.some(b => b.c === "r") && !bad.length, JSON.stringify(bad.slice(0, 4)));
  }
  await page.close();

  // ---- BN7 (v264): ?bench=1&look=new -- the row, through the real hook ------------------------------------------------
  // (v265) a second whole quick run of the bench, twelve minutes: the nightly's. Per change the hook itself is asked by
  // dusk_checks DK4 (spawn, apply, the path flown and drawn, undo) and the bench's own run by BN1 above.
  if (!fastSkip("bench_checks", "BN7: the second quick run of the whole bench, under ?look=new", "dusk_checks DK4 uses the same hook the way bench.js does per change; BN1 runs the bench itself")) {
    const { page: pl, errors: el } = await newPage(1024, 768);
    // the hook's own functions counted (wrapped the moment lookdusk.js puts the global on the page)
    await pl.addInitScript(() => {
      const calls = window.__duskCalls = { apply: 0, undo: 0, draw: 0, spawn: 0, input: 0, drawnOn: 0, prAtDraw: {}, prAfterUndo: null };
      let hook;
      Object.defineProperty(window, "lookDuskBench", { configurable: true, get() { return hook; }, set(D) {
        hook = D;
        if (!D || D.__counted) return;
        D.__counted = true;
        const wrap = (o, k, fn) => { const f = o[k]; o[k] = function () { const r = f.apply(this, arguments); fn(); return r; }; };
        wrap(D, "apply", () => { calls.apply++; }); wrap(D, "undo", () => { calls.undo++; calls.prAfterUndo = renderer.getPixelRatio(); });
        wrap(D, "draw", () => { calls.draw++; if (D.applied()) calls.drawnOn++; const pr = renderer.getPixelRatio(); calls.prAtDraw[pr] = (calls.prAtDraw[pr] || 0) + 1; });
        wrap(D.path, "spawn", () => { calls.spawn++; }); wrap(D.path, "input", () => { calls.input++; });
      } });
    });
    await pl.goto(pl.url().replace(/[?#].*$/, "") + "?bench=1&quick=1&look=new", { timeout: 120000 });
    await pl.waitForFunction(() => !!window.__lp, null, { timeout: 180000 });
    const loadedL = await pumpUntil(pl, "window.__bench", 1200);
    const finishedL = loadedL && await pumpUntil(pl, "window.__bench.done", 30000, 8);
    beat("bench quick run under look=new " + (finishedL ? "done" : "NOT done"));
    const o = await pl.evaluate(() => {
      const b = window.__bench; if (!b) return null;
      const n = document.getElementById("benchDuskNote");
      return { done: b.done, error: b.error, ids: b.settings.map(s => s.id), base: b.base, final: b.final, calls: window.__duskCalls, hookPr: window.lookDuskBench.pixelRatio, applied: window.lookDuskBench.applied(),
        results: b.results.map(r => ({ id: r.id, name: r.name, info: r.info, expect: r.expect, verdict: r.verdict, pr: r.probe && r.probe.pr, bufW: r.probe && r.probe.bufW, cssW: r.probe && r.probe.cssW, segs: r.segs.map(s => ({ k: s.k, frames: s.frames, calls: s.calls })) })),
        note: n ? n.innerText : "", vehicle: window.__lp.state.vehicleKey || null, wantVehicle: BENCH.path.vehicle, isNew: LOOK.isNew, nightF: window.__lp.state.nightF, budget: 300 };
    });
    const errsL = el.filter(e => !/flatShading/.test(e));
    const i = o ? o.results.findIndex(r => r.id === "dusk") : -1, row = i >= 0 ? o.results[i] : null, after = o ? o.results.slice(i + 1) : [], c = o && o.calls;
    const frames = row ? row.segs.reduce((a, s) => a + s.frames, 0) : 0;
    check("BN7: ?bench=1&quick=1&look=new runs every setting to the result screen with no throw and no page error, and the row 'the new look at dusk over the river' is among them, before the rebuilt renderer and BASE again",
      !!o && o.done && !o.error && o.isNew && !errsL.length && i > 0 && o.ids.join() === o.results.map(r => r.id).join() && o.ids.slice(-2).join() === "logOff,base2" && o.ids[o.ids.length - 3] === "dusk" && o.results.every(r => r.segs.every(s => s.frames > 0 && s.calls > 0)),
      JSON.stringify({ finishedL, error: o && o.error, ids: o && o.ids, errs: errsL.slice(0, 4) }).slice(0, 900));
    check("BN7: the row runs through the real hook -- its own spawn (once) and input, apply once before the first frame, every frame drawn the hook's way with the look applied, undo once, and nothing left applied",
      !!row && row.name === "the new look at dusk over the river" && !!c && c.spawn === 1 && c.apply === 1 && c.undo === 1 && c.input > 0 && c.draw >= frames && c.drawnOn === c.draw && o.applied === false,
      JSON.stringify({ row: row && { name: row.name, info: row.info, segs: row.segs }, c }).slice(0, 700));
    check("BN7: the row is measured at the hook's pixel ratio 2 -- its first measured frame reads 2 off the renderer and a drawing buffer twice the page's width, and every frame the hook drew was drawn at 2 (the page's keep-the-size step holds it there)",
      !!row && o.hookPr === 2 && row.expect.pr === 2 && row.pr === 2 && Math.abs(row.bufW - row.cssW * 2) <= 1 && !!c && Object.keys(c.prAtDraw).join() === "2" && /pixel ratio 2/.test(row.info),
      JSON.stringify({ hookPr: o && o.hookPr, row: row && { expect: row.expect, pr: row.pr, bufW: row.bufW, cssW: row.cssW }, prAtDraw: c && c.prAtDraw }));
    check("BN7: each frame of the row is drawn within the dusk's budget (at most 300 draw calls at 1x), and at dusk",
      !!row && row.segs.every(s => s.calls > 50 && s.calls <= 300), JSON.stringify(row && row.segs));
    check("BN7: undo() restores for the rows after it -- the renderer reads the base's pixel ratio straight after undo, on the first measured frame of every later row and at the end; his vehicle is the bench's own again",
      !!row && !!c && c.prAfterUndo === o.base.pr && after.length === 2 && after.every(r => r.pr === o.base.pr && Math.abs(r.bufW - Math.round(r.cssW * o.base.pr)) <= 1) && !!o.final && o.final.pr === o.base.pr && o.vehicle === o.wantVehicle,
      JSON.stringify({ basePr: o && o.base.pr, prAfterUndo: c && c.prAfterUndo, after: after.map(r => ({ id: r.id, pr: r.pr, bufW: r.bufW })), final: o && o.final && o.final.pr, vehicle: o && o.vehicle }));
    check("BN7: on that address the page says in plain words that every other row is the new look's page and not his game today (no 'NO DUSK ROW')",
      !!o && /look=new/.test(o.note) && !/NO DUSK ROW/.test(o.note) && /NOT his game today/.test(o.note), JSON.stringify(o && o.note));
    await pl.close();
  }

  // ---- BN4 again: a fresh page with no param after the bench ran (the cache holds the files; nothing loads them) --------
  {
    const { page: p2 } = await newPage(820, 1180);
    await pumpUntil(p2, "true", 30);
    const a1 = await absent(p2);
    check("BN4: a fresh launch without the param after a bench run -- still nothing of it", absentOk(a1), JSON.stringify(a1));
    await p2.close();
  }
};
module.exports.EXPECT_IDS = EXPECT_IDS;
module.exports.judgeProbe = judgeProbe;
