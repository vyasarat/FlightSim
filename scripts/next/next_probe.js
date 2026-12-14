"use strict";
// The new engine's probe: does his game boot on r187 (cockpit/three187.js, through the page's own engine switch,
// `?engine=new`), and what does the console say?
//
//   node scripts/next/next_probe.js [--gl=metal|swiftshader] [--q=<more query>] [--old] [--frames=N] [--shot=file.png]
//
// Opens the page with the harness's rAF stub and seeded Math.random (art_rig.openGame's), steps N frames, prints
// every console warning and error once with its count, the shim's report, renderer.info and the draws made from
// Math.random. --old opens the same page on r128 (`?engine=old`), for the same numbers. Under the test lock.
const path = require("path");
const { launch, serve } = require("../art_rig.js");
const { rendererString } = require("../harness_gl.js");
const arg = (k, d) => { const a = process.argv.find(x => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const ROOT = path.resolve(__dirname, "..", ".."), PORT = 8196, GL = arg("gl", "metal"), OLD = process.argv.includes("--old");
const FRAMES = +arg("frames", 30), Q = arg("q", "");

async function openPage(browser, port, { old = false, q = "", width = 1024, height = 768, log = null } = {}) {
  const pg = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  const seen = log || new Map();
  const note = (k) => seen.set(k, (seen.get(k) || 0) + 1);
  pg.on("pageerror", e => note("PAGEERROR " + String(e.message).slice(0, 600)));
  pg.on("console", m => { const t = m.type(); if (t === "error" || t === "warning") note(t.toUpperCase() + " " + m.text().slice(0, 900)); });
  pg.on("requestfailed", r => note("REQUESTFAILED " + r.url()));
  pg.on("response", r => { if (r.status() >= 400) note("HTTP " + r.status() + " " + r.url()); });
  await pg.addInitScript(() => {
    try { localStorage.clear(); } catch (e) {}
    let seed = 0x2F6E2B1, draws = 0;
    Math.random = () => { draws++; seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    window.__draws = () => draws;
    window.__rafQueue = []; window.__simTime = 0;
    window.requestAnimationFrame = cb => { window.__rafQueue.push(cb); return window.__rafQueue.length; };
  });
  const url = `http://127.0.0.1:${port}/cockpit/index.html?engine=${old ? "old" : "new"}${q ? "&" + q : ""}`;
  await pg.goto(url, { timeout: 120000 });
  await pg.waitForFunction(() => window.__lp && window.__lp.state, null, { timeout: 120000, polling: 250 });
  const rev = await pg.evaluate(() => THREE.REVISION);
  if (rev !== (old ? "128" : "187")) throw new Error(`asked for ${old ? "r128" : "r187"}, the page runs r${rev}`);
  try { await pg.waitForFunction(() => !window.__lp.artReady || window.__lp.artReady(), null, { timeout: 60000, polling: 250 }); }
  catch (e) {
    const d = await pg.evaluate(() => ({ art: [art.ready, art.failed], cities: typeof cities === "undefined" ? null : Object.fromEntries(Object.entries(cities).map(([k, c]) => [k, [!!c.ready, !!c.failed]])), settled: typeof citiesSettled === "function" && citiesSettled(), lookCity: typeof lookCitySettled === "function" ? lookCitySettled() : null, models: typeof modelState === "undefined" ? null : modelState }));
    throw new Error("artReady never came: " + JSON.stringify(d));
  }
  try { await pg.waitForFunction(() => typeof cities === "undefined" || Object.values(cities).every(c => c.ready || c.failed), null, { timeout: 90000, polling: 250 }); }
  catch (e) {
    const d = await pg.evaluate(() => ({ art: [art.ready, art.failed], cities: Object.fromEntries(Object.entries(cities).map(([k, c]) => [k, [!!c.ready, !!c.failed, c.state || null]])), models: typeof modelState === "undefined" ? null : modelState }));
    throw new Error("the cities never settled: " + JSON.stringify(d));
  }
  await pg.evaluate(() => {
    window.__step = (n, draw) => {
      const L = window.__lp;
      for (let i = 0; i < (n || 1); i++) {
        L.noRender = !(draw === true || (draw === "last" && i === n - 1));
        const q = window.__rafQueue; window.__rafQueue = [];
        window.__simTime += 1000 / 60;
        if (q.length) q[q.length - 1](window.__simTime);
      }
      L.noRender = true;
    };
  });
  return { pg, seen };
}
module.exports = { openPage };

if (require.main === module) (async () => {
  const srv = serve(ROOT, PORT), browser = await launch(GL);
  let code = 0;
  const seen = new Map();
  try {
    const { pg } = await openPage(browser, PORT, { old: OLD, q: Q, log: seen });
    console.log("GL:", await rendererString(pg));
    const r = await pg.evaluate((frames) => {
      const d0 = window.__draws();
      window.__step(frames, true);
      const info = renderer.info;
      return {
        rev: THREE.REVISION, drawsAtBoot: d0, drawsAfter: window.__draws(), frameErrors: window.__lp.frameErrors || 0,
        calls: info.render.calls, tris: info.render.triangles, programs: (info.programs || []).length, geometries: info.memory.geometries, textures: info.memory.textures,
        phase: state.phase, shim: THREE.__engine ? { patched: THREE.__engine.report.patched, missed: THREE.__engine.report.missed, uv2: THREE.__engine.report.uv2 } : null,
        log: !!renderer.capabilities.logarithmicDepthBuffer,
      };
    }, FRAMES);
    if (r.shim) { r.shimPatched = r.shim.patched.length; r.shimMissed = r.shim.missed; delete r.shim; }
    console.log(JSON.stringify(r));
    if (arg("shot")) { await pg.screenshot({ path: arg("shot") }); console.log("wrote", arg("shot")); }
    for (const [k, n] of seen) console.log(`x${n}  ${k}`);
    if (r.frameErrors || (r.shimMissed && r.shimMissed.length) || [...seen.keys()].some(k => /^PAGEERROR|^ERROR/.test(k))) code = 1;
  } catch (e) { console.error(String(e && e.message || e).slice(0, 400)); for (const [k, n] of seen) console.log(`x${n}  ${k}`); code = 1; }
  await browser.close(); srv.close();
  process.exit(code);
})();
