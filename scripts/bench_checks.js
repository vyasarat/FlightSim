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
const path = require("path");
const ROOT = path.resolve(__dirname, "..");

const EXPECT_IDS = (dpr) => {
  const base = Math.min(dpr, 1.5), ids = ["base"];
  for (const pr of [1, 1.5, 2]) if (pr !== base) ids.push("px" + pr);
  return ids.concat(["shOff", "sh2048", "bloom", "aces", "propsInst", "propsMerged", "logOff"]);   // log depth (a second context) last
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
  const url = page.url().replace(/[?#].*$/, "") + "?bench=1&quick=1";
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
      results: b.results.map(r => ({ id: r.id, expect: r.expect, probe: r.probe, verdict: r.verdict, segs: r.segs.map(s => ({ k: s.k, frames: s.frames, fps: s.fps, colour: s.colour, calls: s.calls })) })),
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
  const want = EXPECT_IDS(out ? out.dpr : 1).filter(id => r128 || id !== "bloom");
  const errs = errors.filter(e => !/flatShading/.test(e));
  const ran = !!out && out.done && !out.error && out.quick && JSON.stringify(out.ids) === JSON.stringify(want) &&
    out.results.length === want.length && out.results.every((r, i) => r.id === want[i] && r.segs.length === 3 && r.segs.every(s => s.frames > 0 && s.calls > 0));
  check("BN1: ?bench=1&quick=1 runs every setting to the result screen -- no throw, no page error, each measured at 1x, 2x and 4x",
    ran && !errs.length, JSON.stringify({ finished, error: out && out.error, ids: out && out.ids, want, errs: errs.slice(0, 4), segs: out && out.results.map(r => r.id + ":" + r.segs.map(s => s.frames + "/" + s.calls).join(",")) }));
  check("BN1: the vendored post-processing (three.js r128's examples/js) is loaded for the bloom setting and not before",
    !!before && before.composer === "undefined" && before.vendorTags === 0 && !!out && (r128 ? out.vendorTags === 6 && out.composer === "function" && out.bloom === "function" : out.vendorTags === 0 && out.composer === "undefined"),
    JSON.stringify({ before, after: out && { tags: out.vendorTags, composer: out.composer, bloom: out.bloom } }));

  // ---- BN2: every setting really applied -------------------------------------------------------------------------------
  const byKind = { "pixel ratio": /^(base|px)/, "log depth (a rebuilt renderer)": /^logOff$/, "shadows (the map's own size, or none)": /^sh/, "bloom (the pass, at half resolution)": /^bloom$/,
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

  // ---- BN3: the bars --------------------------------------------------------------------------------------------------
  for (const [w, h] of [[1024, 768], [820, 1180]]) {
    await page.setViewportSize({ width: w, height: h });
    await page.waitForTimeout(150);
    const ui = await page.evaluate(() => {
      const box = document.getElementById("benchResult");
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
        W: innerWidth, H: innerHeight,
      };
    });
    const rowsOk = ui.rows.length === want.length && ui.rows.every((r, i) => r.id === want[i] && r.bars === 3 && r.chip && /^(GREEN|AMBER|RED)$/.test(r.verdict));
    const barsOk = ui.bars.length === want.length * 3 && ui.bars.every(b => b.c.length === 1 && b.fill > 0 && /fps/.test(b.label) && /p95/.test(b.label));
    const inside = ui.bars.every(b => b.box.l >= 0 && b.box.t >= 0 && b.box.r <= ui.W + 0.5 && b.box.b <= ui.H + 0.5 && b.box.h >= 30 && b.box.w >= 60);
    const devOk = /GPU: \S/.test(ui.dev) && /devicePixelRatio \d/.test(ui.dev) && /screen \d+x\d+/.test(ui.dev) && /\d{4}-\d\d-\d\d \d\d:\d\d/.test(ui.head);
    const legible = ui.small.length > 0 && ui.small.every(x => x.px >= 16 && x.lum >= 200) && ui.fpsPx.every(px => px >= (h > w ? 28 : 18));
    const ruleOk = /Holds 60 = mean ≥ \d+ fps and p95 ≤ \d+ ms/.test(ui.rule) && /GREEN/.test(ui.rule) && /AMBER/.test(ui.rule) && /RED/.test(ui.rule);
    check(`BN3: the result screen at ${w}x${h} -- a row per setting with a verdict chip and three green/amber/red bars (1x 2x 4x), the device line, the run date and the thresholds, every bar on the screen and big`,
      ui.on && rowsOk && barsOk && inside && devOk && ruleOk && legible && !/· ·/.test(ui.dev),
      JSON.stringify({ on: ui.on, rowsOk, barsOk, inside, devOk, ruleOk, legible, small: ui.small.filter(x => !(x.px >= 16 && x.lum >= 200)).slice(0, 3), fpsPx: ui.fpsPx[0], dev: ui.dev, head: ui.head, rows: ui.rows.length, bad: ui.bars.filter(b => !(b.box.b <= ui.H + 0.5 && b.box.h >= 30)).slice(0, 3) }).slice(0, 1500));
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
