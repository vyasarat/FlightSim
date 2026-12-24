"use strict";
// Run ONE harness check module on its own, the way headless_test.js runs it --
// same page setup (seeded Math.random, stubbed rAF, skipScreens), same
// newPage/check contract -- on a spare port, in a couple of minutes instead of
// the suite's half hour. For iterating; the full harness is still the gate.
//
//   node scripts/run_module.js solidity_checks [root] [--vp=1024x768,390x844] [--perf=only|skip]
const path = require("path");
const { launch, serve } = require("./art_rig.js");
// (2026-12-13) one browser job at a time: the test lock, taken before anything starts (waits, saying so, up to 20 min;
// a worker of gate --run or race_sweep runs under its parent's lock)
require("./testlock.js").acquire("run_module " + process.argv.slice(2).join(" "));

(async () => {
  const args = process.argv.slice(2);
  const name = args.find(a => !a.startsWith("--"));
  const rootArg = args.filter(a => !a.startsWith("--"))[1];
  const vpArg = (args.find(a => a.startsWith("--vp=")) || "").slice(5);
  const perf = (args.find(a => a.startsWith("--perf=")) || "").slice(7) || undefined;   // (v177) only | skip: a module's timing part
  // (v198) no --vp: the viewports the HARNESS gives this module, read from headless_test.js -- run at
  // 1024x768 alone, slot_checks passed and then failed in the full run at 390x844 (the globe under the HUD)
  const harnessVp = (() => {
    try {
      const src = require("fs").readFileSync(path.join(__dirname, "headless_test.js"), "utf8");
      const m = src.match(new RegExp('\\["\\./' + name + '",[^\\n]*?viewports:\\s*(\\[\\[[\\d,\\[\\]\\s]*\\]\\])'));
      return m ? JSON.parse(m[1]) : null;
    } catch (e) { return null; }
  })();
  const viewports = vpArg ? vpArg.split(",").map(s => s.split("x").map(Number)) : harnessVp || [[1024, 768]];
  if (!vpArg && harnessVp) console.log("INFO  the harness's viewports for " + name + ": " + JSON.stringify(harnessVp));
  const root = path.resolve(rootArg || path.join(__dirname, ".."));
  // (SPEED) the module's GL: HARNESS_GL (harness_gl.js), the pixel and timing modules kept on SwiftShader
  const gl = require("./harness_gl.js").glFor(name);
  if (gl !== "swiftshader") console.log(`INFO  GL: ${gl} (HARNESS_GL)`);
  // (2026-12-12) HARNESS_TIER=fast: the module's fast tier (harness_tiers.js), as gate.js --run runs it
  if (require("./harness_tiers.js").tier() === "fast") console.log("INFO  tier: FAST (HARNESS_TIER=fast) -- the groups it leaves to the nightly print SKIP lines");
  if (process.env.HARNESS_ENGINE) console.log(`INFO  engine: three.js r${process.env.HARNESS_ENGINE} (HARNESS_ENGINE) -- NOT the engine the game ships on; never a shipping verdict`);
  if (process.env.HARNESS_STREAM) console.log(`INFO  stream: ${process.env.HARNESS_STREAM} (HARNESS_STREAM) -- the engine's draws apart; never a shipping verdict`);
  const port = +(process.env.PORT || 8191), srv = serve(root, port), browser = await launch(gl);
  // (SPEED, step A) HARNESS_PROFILE=1: where the wall clock goes (harness_profile.js); nothing the module sees changes
  const PROF = process.env.HARNESS_PROFILE ? require("./harness_profile.js") : null, prof = PROF && PROF.makeProfile();
  const procDone = PROF ? PROF.procSampler(browser, prof) : null, profPages = [];
  const URL = `http://127.0.0.1:${port}/cockpit/index.html`;
  async function newPage(w, h) {
    if (!PROF) return newPageBare(w, h);
    const t0 = Date.now(), r = await newPageBare(w, h);
    prof.boots++; prof.bootS += (Date.now() - t0) / 1000;
    await PROF.instrumentPageSide(r.page);
    PROF.instrumentPage(r.page, prof);
    const close = r.page.close.bind(r.page);
    r.page.close = async (...a) => { await PROF.harvestPageSide(r.page, prof); return close(...a); };
    const cclose = r.ctx.close.bind(r.ctx);   // (a module that closes the context, not the page)
    r.ctx.close = async (...a) => { await PROF.harvestPageSide(r.page, prof); return cclose(...a); };
    profPages.push(r.page);
    return r;
  }
  async function newPageBare(w, h) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    // SEED=<n> runs the page on another random stream (for a check run many times
    // over, each on different traffic); unset, the harness's own
    await ctx.addInitScript((s0) => {
      try { localStorage.clear(); } catch (e) {}
      let seed = s0;
      Math.random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    }, process.env.SEED ? (0x2F6E2B1 ^ (+process.env.SEED * 2654435761)) >>> 0 : 0x2F6E2B1);
    // (v262) HARNESS_STREAM=game, for telling a stream difference from an engine difference: a draw whose caller is the
    // engine's own file is served from a second generator, so r128 (which draws four numbers per object from the page's
    // Math.random) deals the game exactly the numbers r187 does (cockpit/three187.js draws none). A check that fails on
    // r187 and fails the same way on r128 under this switch failed on the NUMBERS, not on the engine.
    if (process.env.HARNESS_STREAM === "game") await ctx.addInitScript(() => {
      let seedE = 0x51ED270B;
      const game = Math.random, NL = String.fromCharCode(10), ENGINE = /\/(three\.min|GLTFLoader|three187)\.js/;
      Math.random = function () {
        if (ENGINE.test(new Error().stack.split(NL)[2] || "")) { seedE = (seedE * 1664525 + 1013904223) >>> 0; return seedE / 4294967296; }
        return game();
      };
    });
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", e => errors.push("pageerror: " + e.message));
    page.on("console", m => { if (m.type() === "error") errors.push("console: " + m.text()); if (process.env.LOG) console.log("[page]", m.text()); });
    await page.addInitScript(`window.__rafQueue = []; window.__simTime = 0;
      window.requestAnimationFrame = cb => { __rafQueue.push(cb); return __rafQueue.length; };`);
    await page.goto(URL, { timeout: 120000 });
    await page.waitForFunction(() => !!window.__lp, null, { timeout: 60000 });
    await page.waitForFunction(() => !window.__lp.artReady || window.__lp.artReady(), null, { timeout: 60000 });
    await page.evaluate(() => { window.__lp.api.skipScreens(); if (typeof dc !== "undefined") dc.off = true; });   // (v285: as headless_test.js)
    // (v262) HARNESS_ENGINE=187 (polish_check.js serve()): a page that came up on another engine is no evidence of r187
    if (process.env.HARNESS_ENGINE) { const rev = await page.evaluate(() => THREE.REVISION); if (rev !== process.env.HARNESS_ENGINE) throw new Error(`HARNESS_ENGINE=${process.env.HARNESS_ENGINE}, and the page runs three.js r${rev}`); }
    return { ctx, page, errors };
  }
  let pass = 0, fail = 0;
  function check(label, ok, detail) {
    if (ok) pass++; else fail++;
    console.log(`${ok ? "PASS" : "FAIL"} ${label}${detail !== undefined ? "  " + (typeof detail === "string" ? detail : JSON.stringify(detail)) : ""}`);
  }
  // (v235) the module's heartbeat, as headless_test.js hands it (there it feeds the stall watchdog): here a timed line
  const T0 = Date.now();
  const beat = (label) => console.log(`BEAT  ${path.basename(name, ".js")}: ${label}  (${((Date.now() - T0) / 1000).toFixed(0)} s)`);
  const SHOTS = path.resolve(__dirname, "..", "evidence", "module");
  require("fs").mkdirSync(SHOTS, { recursive: true });
  // (A1) a throw is one FAIL, `<module>: module threw`, the same guard the harness runs every module through
  // -- and then, here, the whole stack as before A1: this is the tool for hunting the throw (the harness log keeps the one line)
  // (SPEED) RUN_EXPORT=<fn>: one exported part of the module instead of the whole (titan_checks' noisyFinger, for
  // measuring) -- unset, the module itself (M.call(null, ctx))
  const threw = await require("./harness_shards.js").guardModule(path.basename(name, ".js"),
    () => require(name.startsWith("/") ? name : "./" + name)[process.env.RUN_EXPORT || "call"](...(process.env.RUN_EXPORT ? [] : [null]), { newPage, check, shots: SHOTS, viewports, perf, beat }), check);
  if (threw) console.log(String(threw.stack || threw));
  // (SPEED) the contexts it left open are closed in its time, as headless_test.js's runModule does: closing one runs
  // the GL work its frames queued (on SwiftShader, minutes of it), which the harness's clock counts and this one did not
  if (PROF) for (const p of profPages) await PROF.harvestPageSide(p, prof);
  for (const c of browser.contexts()) await c.close().catch(() => {});
  console.log(`TIME  ${((Date.now() - T0) / 1000).toFixed(1)} s, the module and its pages closed (GL ${gl})`);
  if (PROF) { procDone(); PROF.report(prof, path.basename(name, ".js"), gl, (Date.now() - T0) / 1000); }
  console.log(`\n${pass} passed, ${fail} failed`);
  await browser.close(); srv.close();
  process.exit(fail ? 1 : 0);
})();
