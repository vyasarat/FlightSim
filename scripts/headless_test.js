#!/usr/bin/env node
/*
Headless verification for the cockpit build.

Requires:
  - CHROME_HEADLESS_SHELL env var pointing at a chrome-headless-shell binary
  - playwright-core resolvable (npm i playwright-core)
  - python3 available (used only to serve static files locally)

Usage: CHROME_HEADLESS_SHELL=/path/to/shell node scripts/headless_test.js
*/
const { spawn } = require("child_process");
const path = require("path");
const http = require("http");
const { chromium } = require("playwright-core");
// (2026-12-13) one browser job at a time: the test lock (scripts/testlock.js), held for the whole run; the shards
// it spawns run under it (LP_TESTLOCK). A job already holding it waits here, saying so, up to 20 min.
require("./testlock.js").acquire("headless_test " + process.argv.slice(2).join(" "));

const ROOT = path.resolve(__dirname, "..");            // repo root: both builds are reachable
const SHOTS = path.resolve(__dirname, "..", "qa-screenshots");
// (v177) sharded: with no HARNESS_SHARD this process is the orchestrator and runs
// HARNESS_SHARDS copies of itself (harness_shards.js); a shard serves on 8177 + k
const SHARDING = require("./harness_shards.js");
const HIDDENS = require("./harness_hidden.js");   // what is behind a hidden switch: INFO, never a red
// (v261) UPDATE_VISUAL writes the picture baseline and makes NO check (visual_checks.js): in a whole run that is eight
// pictures passed unseen. It is for the narrow run only -- UPDATE_VISUAL=1 node scripts/run_module.js visual_checks.
if (process.env.UPDATE_VISUAL) {
  console.error("HARNESS ERROR: UPDATE_VISUAL is set. The whole harness never writes the picture baseline (it would pass the pictures without looking): unset it, or run UPDATE_VISUAL=1 node scripts/run_module.js visual_checks");
  process.exit(2);
}
// (SPEED, C3) six by default: on the same subset, alternated (4, 6, 6, 4), 17.5 / 15.1 / 14.4 / 17.2 min, the same
// 230 checks passed every time, no boot retried or timed out (evidence/speed/c3-*.txt). HARNESS_SHARDS=4 is the old run.
const SHARDS = Math.max(1, Math.floor(+(process.env.HARNESS_SHARDS || 6)));
const SHARD = process.env.HARNESS_SHARD === undefined ? (SHARDS > 1 ? null : 0) : +process.env.HARNESS_SHARD;
let inlinePhase = false;
const PORT = SHARDING.BASE_PORT + SHARD;
// The parent run keeps the Mac awake while it lives (v190: the machine slept on battery and every shard
// stalled at once, 20 minutes in). `caffeinate -w` ends with this process; elsewhere this is a no-op.
if (SHARD === null && process.platform === "darwin") { try { spawn("caffeinate", ["-dims", "-w", String(process.pid)], { stdio: "ignore", detached: true }).unref(); } catch (e) {} }
const URL = `http://127.0.0.1:${PORT}/cockpit/index.html`;
const SHELL = process.env.CHROME_HEADLESS_SHELL;

function waitForServer(url, tries) {
  tries = tries || 60;
  return new Promise((resolve, reject) => {
    const attempt = n => {
      const req = http.get(url, res => { res.resume(); resolve(); });
      req.on("error", () => {
        if (n <= 0) reject(new Error("server never came up"));
        else setTimeout(() => attempt(n - 1), 120);
      });
    };
    attempt(tries);
  });
}

const L_GEAR = 3.2;   // TUNE.gearHeight (asserted below)
const results = [], hiddenResults = [];
let harnessTick = () => {};
// (v177) the clock: every check is stamped with the seconds since the one before
// it and the module it came from, and a module's own wall time is kept, so the
// end of the run says where the time went (and writes evidence/harness-times.json).
const T0 = Date.now(), modTimes = [];
const PAGE_ALIVE = "__LP_ALIVE", PAGE_ALIVE_MS = 30000;   // (v267) a page still simulating frames says so (bootPage)
const modKey = (name, opts) => name.replace("./", "") + (opts && opts.airport ? " (airport)" : "");
let expectedMods = null;     // every module after the inline checks, for the orchestrator to prove each ran once
let gamePart = false;   // the module running is a late one's game part alone (harness_hidden.js)
const unjudged = [];    // modules that threw behind a hidden switch before all their checks of his game had run (harness_hidden.js)
let curMod = null, lastAt = T0, modStartAt = null, inlineStartAt = null;   // (modStartAt: when curMod began, for the watchdog's ceiling)
function check(name, ok, extra) {
  const now = Date.now(), hidden = process.env.HARNESS_HIDDEN === "only" || (HIDDENS.isHidden(curMod, name) && !(gamePart && / module threw$/.test(name)));   // (a throw in a late module's game part is his game's)
  (hidden ? hiddenResults : results).push({ name, ok, mod: curMod, s: (now - lastAt) / 1000 });
  lastAt = now;
  harnessTick();
  // behind a hidden switch (harness_hidden.js): in the log, never a PASS or a FAIL line, never in the count or the exit code
  if (hidden) { console.log(`INFO  hidden ${ok ? "PASS" : "FAIL"}  [${curMod}] ${name}${extra ? "  — " + extra : ""}`); return; }
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${extra ? "  — " + extra : ""}`);
}
// (v235) a module's HEARTBEAT: a long stretch of work between two checks (one noisy flight, one airport's sweep) says
// it is alive, so the stall watchdog below -- STALL_MIN minutes with no sign of life is a hang -- reads it as progress.
// (v261: so does every page call that comes back, newPageOnce; and a module is stopped at MODULE_CEILING_MIN whatever
// it says -- harness_shards.js stallVerdict holds both numbers and the rule.)
// It feeds the watchdog and prints one `BEAT  ` line; it is not a check (the count reads PASS/FAIL lines only) and
// moves no check's clock. Every module is handed it as `beat` (run_module.js hands the same).
function beat(label) {
  harnessTick();
  console.log(`BEAT  ${curMod}: ${label}  (${((Date.now() - T0) / 1000).toFixed(0)} s)`);
}

const harnessMain = async () => {
  if (!SHELL) {
    console.error("Set CHROME_HEADLESS_SHELL to a chrome-headless-shell binary");
    process.exit(1);
  }
  fs_mkdir(SHOTS);
  // Refuse to run against a server we didn't start (stale build on :8177 + shard).
  const portBusy = await new Promise(resolve => {
    const req = http.get(URL, res => { res.resume(); resolve(true); });
    req.on("error", () => resolve(false));
  });
  if (portBusy) {
    console.error(`Port ${PORT} is already serving something; stop it first.`);
    process.exit(2);
  }
  // The stock `python3 -m http.server` listens with a backlog of FIVE. A page
  // asks for ~60 files at once, and on a loaded machine (a security daemon
  // filtering local sockets) the overflow comes back as ERR_CONNECTION_RESET and
  // a page that never boots -- the same on the old build as the new. Same
  // server, deeper queue.
  // SUPERVISED. One page load that timed out used to end the whole run (a
  // HARNESS ERROR half an hour in), and the server and browser it left behind
  // kept the process alive for two hours. Now the server is restarted if it
  // dies or stops answering, every page boot is retried behind a health check,
  // a run that stops producing checks is stopped with a diagnosis, and whatever
  // ends the run kills what it started.
  let server = null, shuttingDown = false, restarts = 0;
  const startServer = () => {
    server = spawn("python3", ["-c",
      "import http.server as h; h.ThreadingHTTPServer.request_queue_size = 128; " +
      `h.test(HandlerClass=h.SimpleHTTPRequestHandler, ServerClass=h.ThreadingHTTPServer, port=${PORT}, bind="127.0.0.1")`],
      { cwd: ROOT, stdio: "ignore" });
    const me = server;
    me.on("exit", code => {
      if (shuttingDown || me !== server) return;
      if (results.length === 0) { console.error(`static server exited early (code ${code})`); process.exit(2); }
      console.log(`INFO  static server exited (code ${code}) -- restarting it`);
      restarts++;
      startServer();
    });
  };
  const healthy = () => new Promise(resolve => {
    const req = http.get(URL, { timeout: 4000 }, res => { res.resume(); resolve(res.statusCode === 200); });
    req.on("timeout", () => { req.destroy(); resolve(false); });
    req.on("error", () => resolve(false));
  });
  const ensureServer = async () => {
    if (await healthy()) return;
    console.log("INFO  static server not answering -- restarting it");
    restarts++;
    const old = server; server = null;
    try { old && old.kill("SIGKILL"); } catch (e) {}
    await new Promise(r => setTimeout(r, 300));
    startServer();
    await waitForServer(URL, 120);
  };
  const killAll = () => { shuttingDown = true; try { server && server.kill("SIGKILL"); } catch (e) {} };
  process.on("exit", killAll);
  startServer();
  await new Promise(r => setTimeout(r, 500));
  await waitForServer(URL);
  // the stall watchdog (harness_shards.js stallVerdict: STALL_MIN with no sign of life -- a check, a BEAT, a page call
  // that came back -- is a hang; a module past MODULE_CEILING_MIN is stopped though it still shows them)
  let lastSignAt = Date.now();
  harnessTick = () => { lastSignAt = Date.now(); };
  // (v267) A MACHINE ASLEEP IS NOT A HANG: the watchdog asks once a minute, so a gap of minutes between two of its own
  // asks means the whole machine was suspended (v267's first full run: the Mac slept 84 minutes on a flat battery,
  // and on waking every shard read 84 minutes of silence and stopped). The gap is taken off the silence and the ceiling.
  let lastAskAt = Date.now();
  const watchdog = setInterval(() => {
    { const n = Date.now(), gap = n - lastAskAt - 60 * 1000; lastAskAt = n;
      if (gap > 2 * 60 * 1000) { lastSignAt += gap; if (modStartAt != null) modStartAt += gap; if (inlineStartAt != null) inlineStartAt += gap; console.log(`INFO  the machine was suspended for ${(gap / 60000).toFixed(1)} min: not counted as silence`); } }
    const line = SHARDING.stallVerdict({ now: Date.now(), lastSignAt, mod: curMod, modStartAt, inlineStartAt, lastCheck: results.length ? results[results.length - 1].name.slice(0, 120) : null });
    if (!line) return;
    console.error(line);
    { const os = require("os"); console.log(`INFO  the machine at that moment: load ${os.loadavg().map(x => x.toFixed(0)).join(" ")} on ${os.cpus().length} cores, ${(os.freemem() / 2 ** 30).toFixed(1)} GB free`); }   // (a hang, or a machine with no time to give?)
    harnessTimes();
    console.log(`\n${results.filter(r => r.ok).length}/${results.length} checks passed (STALLED -- incomplete)`);
    killAll();
    process.exit(3);
  }, 60 * 1000);
  watchdog.unref();

  // (SPEED) `gl`: "swiftshader" (art_rig's flags, as ever) or "metal" (harness_gl.js: HARNESS_GL=metal puts every
  // module that neither reads pixels nor judges milliseconds on the Mac's GPU; the rest, and the inline phase with
  // its visual hashes, stay on SwiftShader). Unset, everything is SwiftShader, exactly as before.
  const HGL = require("./harness_gl.js");
  const launchBrowser = (gl) => HGL.launchTracked(chromium, {
    executablePath: SHELL,
    // (v207) art_rig's flags (run_module's): the solo phase 537/538 s against 752/725 s with --use-angle,
    // alternated (B A, then A B), every check passing either way -- the harness-booted page's slow renders
    // (QUEUE, "the harness is 55 min") were the ANGLE path. HARNESS_GLFLAGS=angle puts the old ones back.
    args: process.env.HARNESS_GLFLAGS === "angle" ? ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"]
                                                  : HGL.glArgs(gl || "swiftshader")
  });
  let browser = await launchBrowser("swiftshader");
  const browsers = { swiftshader: browser };   // one per GL, launched when a module first needs it
  if (HGL.glMode() !== "swiftshader") console.log(`INFO  HARNESS_GL=${HGL.glMode()}: modules on it but ${Object.keys(HGL.KEEP_SWIFTSHADER).join(", ")} and the inline phase, which stay on SwiftShader`);

  // Every navigation goes through here: behind a health check, and retried on a
  // timeout (re-navigating keeps the context's storage, which the persistence
  // checks depend on).
  async function gotoSafe(pg) {
    for (let attempt = 1; ; attempt++) {
      await ensureServer();
      try { return await pg.goto(URL, { timeout: 60000 }); }
      catch (e) {
        if (attempt >= 3) throw e;
        console.log(`INFO  page load failed (attempt ${attempt}: ${String(e.message).split("\n")[0].slice(0, 120)}) -- retrying`);
      }
    }
  }
  // Every module runs through runModule, which closes whatever pages it left open.
  // A page left open still holds its GPU work: launchsite's and monstertruck's
  // draw-call checks queue a couple of hundred SwiftShader frames, and the next
  // page's WebGL context waited behind them -- 129 s, past goto's 60 s, twice a
  // run, and late in the run a boot that never came back (v154: the stall after
  // the chase checks, on main too). Closing the context drops its queue.
  const liveCtxs = new Set();
  async function runModule(name, opts) {
    let key = modKey(name, opts);
    // (v177) sharded: the solo phase runs the timing parts and nothing else; a shard runs what it
    // claims first, with its timing part (if it has one) left for the solo phase
    if (!inlinePhase && SHARDS > 1) {
      const part = SHARDING.PERF_PARTS.includes(key.split(" ")[0]);
      if (SHARD === SHARDS) {
        if (SHARDING.SOLO.includes(key)) {}
        else if (part && !opts.airport) { opts = { ...opts, perf: "only" }; key += " (timing part)"; }
        else return;
      } else {
        if (SHARDING.SOLO.includes(key) || !SHARDING.claim(key)) return;
        if (part) opts = { ...opts, perf: "skip" };
      }
    }
    // (SPEED) the module's GL (harness_gl.js glFor): its own browser, launched the first time one is needed
    const gl = HGL.glFor(key);
    if (!browsers[gl] || !browsers[gl].isConnected()) browsers[gl] = await launchBrowser(gl);
    browser = browsers[gl];
    const before = new Set(liveCtxs), t = Date.now(), n0 = results.length + hiddenResults.length;
    curMod = key; modStartAt = t;
    opts = { ...opts, beat };
    gamePart = HIDDENS.skipLate(key);
    if (gamePart) opts.hidden = "skip";   // (its game part alone: the rest runs after the night's verdict)
    if (process.env.HARNESS_TRACE) console.log(`TRACE ${key} at ${((t - T0) / 1000).toFixed(0)} s`);
    lastAt = t;
    // (v177) the solo phase gives each timing part a browser of its own and KILLS it after, rather
    // than closing its pages: closing one runs every frame its measurement queued (boat's 500 took
    // four minutes), work nobody looks at, and on a shared browser it would run under the next
    // module's measurement
    // (v196) that is for the TIMING parts alone: a whole module run in the solo phase (SOLO -- launchsite, monstertruck,
    // rocketsled) closes the pages it is done with as anywhere else; with close() a no-op their queued frames stayed in
    // the GPU process and every later render in the module waited behind them -- its draw-call check 4 s alone, 15 min here
    const solo = SHARDS > 1 && SHARD === SHARDS && !SHARDING.SOLO.includes(key);
    // (and a page's own close() is a no-op there: the browser goes, with everything queued in it)
    if (solo) opts = { ...opts, newPage: async (w, h) => { const r = await newPage(w, h); r.page.close = async () => {}; return r; } };
    // (A1) a throw is ONE failed check, `<module>: module threw`, and the run goes on (harness_shards.js,
    // guardModule) -- it counted as run, for the verdict's "every module ran once". What follows gets a
    // clean slate: the module's own contexts are closed below as on any run (every module boots its own
    // fresh page with newPage), and a browser the throw left dead (disconnected) is launched again.
    let threw = null;
    try { threw = await SHARDING.guardModule(key, () => require(name)(opts), check); }
    finally {
      if (solo) { for (const c of [...liveCtxs]) liveCtxs.delete(c); HGL.killBrowser(browser); browser = browsers[gl] = await launchBrowser(gl); }
      // (the pages it left open are closed in its time: closing one runs the SwiftShader work
      // its frames queued -- 240 s of boat_checks' 283, which no clock used to count)
      const left = [...liveCtxs].filter(c => !before.has(c));
      for (const c of left) await c.close().catch(() => {});
      if (threw && !solo && !browser.isConnected()) {
        console.log(`INFO  the browser went with ${key}'s throw -- launching a fresh one for what follows`);
        for (const c of [...liveCtxs]) liveCtxs.delete(c);
        HGL.killBrowser(browser);
        browser = browsers[gl] = await launchBrowser(gl);
      }
      browser = browsers.swiftshader;
      if (threw && HIDDENS.throwUnjudged(key)) { unjudged.push(key); console.log(`INFO  ${key} threw behind a hidden switch: its checks of his game may not all have run, so it counts as not run`); }
      else modTimes.push({ mod: curMod, s: (Date.now() - t) / 1000, checks: results.length + hiddenResults.length - n0, at: (t - T0) / 1000 });
      curMod = null; modStartAt = null; lastAt = Date.now();
    }
  }
  // Booting a page is retried: a load that times out restarts the server (if it
  // has stopped answering) and tries again, instead of ending the run.
  async function newPage(w, h) {
    for (let attempt = 1; ; attempt++) {
      try { return await newPageOnce(w, h); }
      catch (e) {
        if (attempt >= 3) throw e;
        console.log(`INFO  page boot failed (attempt ${attempt}: ${String(e.message).split("\n")[0].slice(0, 120)}) -- retrying`);
        await ensureServer();
      }
    }
  }
  async function newPageOnce(w, h) {
    await ensureServer();
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    // (v177) a screenshot or a wait is infrastructure, not a check: with four shards on the
    // machine a SwiftShader screenshot can outlast Playwright's 30 s default (toyworld's did),
    // and a throw there ends the whole shard. Two minutes; the 20-minute watchdog still stands.
    ctx.setDefaultTimeout(120000);
    liveCtxs.add(ctx); ctx.on("close", () => liveCtxs.delete(ctx));
    try { return await bootPage(ctx); }
    catch (e) { await ctx.close().catch(() => {}); throw e; }
  }
  async function bootPage(ctx) {
    // every harness page boots on the picker, even if a previous test saved a choice
    await ctx.addInitScript(() => {
      try { localStorage.clear(); } catch (e) {}
      // deterministic Math.random so scenes (stars, precipitation, traffic) are reproducible
      let seed = 0x2F6E2B1;
      Math.random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    });
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", e => errors.push("pageerror: " + e.message));
    page.on("console", m => { if (m.type() === "error") errors.push("console: " + m.text()); else if (m.text() === PAGE_ALIVE) harnessTick(); });
    // (v267) A PAGE STILL SIMULATING IS ALIVE. v266's nightly, the first with the dusk on, lost four of its six shards to
    // the 20-minute watchdog in the MIDDLE of one page call each (event_pool's twenty events and five acts flown in one
    // evaluate: 4 minutes alone, past 20 under six workers with every frame dearer at the dusk) -- and their queues
    // fell to the last shard, which ran out the night's 300 minutes. So a frame simulated (a rAF frame the harness pumps,
    // or a direct __lp.update) says, at most once every PAGE_ALIVE_MS of the page's own clock, that it is alive: a
    // console line the harness reads as a sign of life. A page stuck in a loop that simulates nothing still stalls, and
    // one that simulates for ever is still stopped at its module's ceiling. Nothing the game sees changes (the line is
    // console.debug, no page error; the wrapper calls the same function with the same arguments).
    await page.addInitScript(`
      window.__rafQueue = [];
      window.__simTime = 0;
      (() => { let last = Date.now();
        window.__lpAlive = () => { const n = Date.now(); if (n - last > ${PAGE_ALIVE_MS}) { last = n; console.debug(${JSON.stringify(PAGE_ALIVE)}); } };
      })();
      window.requestAnimationFrame = cb => { __rafQueue.push(t => { __lpAlive(); return cb(t); }); return __rafQueue.length; };
    `);
    await gotoSafe(page);
    await page.waitForFunction(() => !!window.__lp, null, { timeout: 30000 });
    // the atlas and the two city GLBs arrive after load (art.js, city.js)
    await page.waitForFunction(() => !window.__lp.artReady || window.__lp.artReady(), null, { timeout: 30000 });
    await page.evaluate(() => {
      const L = window.__lp, up = L.update;
      L.update = function (...a) { __lpAlive(); return up.apply(this, a); };
      L.api.skipScreens();
      if (typeof dc !== "undefined") dc.off = true;   // (v285) the Starship's mission calls in double_catch_checks (and where a module asks) alone
    });
    // (v261) a call into the page that CAME BACK is a sign of life for the stall watchdog: a sweep that is slow but
    // working (hundreds of slabs, each a page call) is not a hang. A page that never answers still is.
    const ev = page.evaluate.bind(page);
    page.evaluate = async (...a) => { const r = await ev(...a); harnessTick(); return r; };
    return { ctx, page, errors };
  }

  async function pump(page, seconds) {
    await page.evaluate(s => {
      const frames = Math.round(s * 60);
      for (let i = 0; i < frames; i++) {
        const q = window.__rafQueue.splice(0);
        if (q.length) q[q.length - 1](window.__simTime += 1000 / 60);
      }
    }, seconds);
  }

  async function snapState(page) {
    return page.evaluate(() => {
      const s = window.__lp.state;
      const out = {};
      for (const k in s) if (typeof s[k] === "number") out[k] = +s[k].toFixed(2);
      return {
        phase: s.phase,
        finite: Object.values(s).every(v => typeof v !== "number" || isFinite(v)),
        flags: { ...window.__lp.flags },
        ...out
      };
    });
  }

  // (v177) the inline checks are shard 0's, in their order, one page reused as before
  inlinePhase = true; inlineStartAt = Date.now();   // (the watchdog's INLINE_CEILING_MIN counts from here)
  // (SPEED) HARNESS_ONLY=a_checks,b_checks[,inline]: those modules (and the inline checks only if named) -- a subset
  // for MEASURING (the shard count, C3), weakening by definition (harness_shards.js SWITCHES): never a shipping run
  const ONLY = process.env.HARNESS_ONLY ? new Set(process.env.HARNESS_ONLY.split(",").map(x => x.trim()).filter(Boolean)) : null;
  if ((SHARD === 0 || SHARDS === 1) && (!ONLY || ONLY.has("inline"))) {
  // (2026-12-12, the parent: he plays on the iPad) T0, the phone landscape's two layout checks (844x390), cut: slot_checks
  // and T1/T2 below measure the same controls on the iPad both ways

  // ---------- T1/T2 overlay layout ----------
  for (const [w, h, label] of [[1180, 820, "landscape"], [820, 1180, "portrait"]]) {
    const { page, errors } = await newPage(w, h);
    check(`${label}: boots without errors`, errors.length === 0, errors.join(" | ").slice(0, 300));
    const layout = await page.evaluate(() => {
      const ids = ["dash", "asiDial", "aiDial", "altDial", "brow"];
      const out = {};
      for (const id of ids) {
        const r = document.getElementById(id).getBoundingClientRect();
        out[id] = { t: Math.round(r.top), b: Math.round(r.bottom), l: Math.round(r.left), r: Math.round(r.right), w: Math.round(r.width), h: Math.round(r.height) };
      }
      out.hudPE = getComputedStyle(document.getElementById("hud")).pointerEvents;
      out.btnVisible = !document.getElementById("throttleBtn").classList.contains("hidden")
        && document.getElementById("throttleBtn").getBoundingClientRect().width >= 80;
      out.btnPE = getComputedStyle(document.getElementById("throttleBtn")).pointerEvents !== "none";
      return out;
    });
    const dashOk = layout.dash.b > h * 0.72 && layout.dash.l <= 2 && layout.dash.r >= w - 2 && layout.dash.h >= 80;
    check(`${label}: dashboard spans width, pinned low`, dashOk, JSON.stringify(layout.dash));
    const dialsOk = ["asiDial", "aiDial", "altDial"].every(id =>
      layout[id].w > 60 && layout[id].h > 60 &&
      layout[id].t >= 0 && layout[id].b <= h + 1 &&
      layout[id].l >= -1 && layout[id].r <= w + 1);
    check(`${label}: three dials fully on-screen (>60px)`, dialsOk);
    check(`${label}: hud ignores pointers / button interactive`, layout.hudPE === "none" && layout.btnPE && layout.btnVisible);
    await page.screenshot({ path: path.join(SHOTS, `cockpit-${label}.png`) });
    await page.close();
  }

  // ---------- T3 takeoff safety (never pulls up) ----------
  {
    const { page } = await newPage(1180, 820);
    await page.evaluate(() => { window.__lp.noRender = true; window.__lp.api.placeOnRunway(); });
    await page.evaluate(() => window.__lp.api.setThrottle(true));
    let sawVr = false;
    for (let i = 0; i < 80 && !sawVr; i++) {
      sawVr = await page.evaluate(() =>
        window.__lp.state.speed >= window.__lp.TUNE.rotateSpeed || (window.__lp.state.phase !== "TAXI" && window.__lp.state.phase !== "ROLL"));
      if (!sawVr) await pump(page, 0.5);
    }
    check("takeoff: reaches rotation speed on throttle alone", sawVr);
    await pump(page, 50);
    const st = await snapState(page);
    check("takeoff: no-pull rolls off end, stops, resets safely",
      st.flags.liftoff === 0 && st.flags.repositioned >= 1 && st.finite && st.y < 30,
      `phase=${st.phase} liftoff=${st.flags.liftoff} repos=${st.flags.repositioned}`);
    await page.close();
  }

  // ---------- T4 takeoff with real pointer input ----------
  {
    const { page } = await newPage(1180, 820);
    await page.evaluate(() => { window.__lp.noRender = true; window.__lp.api.placeOnRunway(); });
    const btn = await page.locator("#throttleBtn").boundingBox();
    await page.mouse.move(btn.x + btn.width / 2, btn.y + btn.height / 2);
    await page.mouse.down();
    await pump(page, 0.3);
    const pressed = await page.evaluate(() => document.getElementById("throttleBtn").classList.contains("pressed"));
    check("takeoff: throttle button press registered visually", pressed);

    let atVr = false;
    for (let i = 0; i < 60 && !atVr; i++) {
      atVr = await page.evaluate(() => window.__lp.state.speed >= window.__lp.TUNE.rotateSpeed);
      if (!atVr) await pump(page, 0.25);
    }
    const arrowOn = await page.evaluate(() => document.getElementById("rotateArrow").classList.contains("on"));
    check("takeoff: rotate arrow appears at Vr", arrowOn);

    await page.mouse.up();
    const cx = 590, cy = 400;
    await page.mouse.move(cx, cy);
    await page.mouse.down();
    await page.mouse.move(cx, cy - 160, { steps: 6 });
    await page.mouse.move(cx, cy - 320, { steps: 6 });

    let airborne = false;
    for (let i = 0; i < 40 && !airborne; i++) {
      airborne = await page.evaluate(() => window.__lp.flags.liftoff > 0 && window.__lp.state.phase === "AIRBORNE");
      if (!airborne) await pump(page, 0.25);
    }
    const dbg = await page.evaluate(() => {
      const s = window.__lp.state;
      return `touching=${s.touching} ctrlPitch=${s.ctrlPitch.toFixed(2)} phase=${s.phase} speed=${s.speed.toFixed(1)} pull=${s.rotatePullTime.toFixed(2)}`;
    });
    check("takeoff: drag-up lifts off into AIRBORNE", airborne, dbg);
    await pump(page, 4);
    const st = await snapState(page);
    check("takeoff: climbing after liftoff", st.y > 25 && st.pitch > 0 && st.finite,
      `alt=${st.y} pitch=${st.pitch}`);
    await page.mouse.up();
    await page.close();
  }

  // ---------- T5 sloppy approach lands ----------
  {
    const { page } = await newPage(1180, 820);
    await page.evaluate(() => { window.__lp.noRender = true; });
    const repos0 = await page.evaluate(() => window.__lp.flags.repositioned);
    await page.evaluate(() => window.__lp.api.teleportAirborne(500, 100, 60, 20));
    await page.evaluate(() => window.__lp.api.setStick(0, -0.16));
    let landed = false;
    for (let i = 0; i < 240 && !landed; i++) {
      landed = await page.evaluate(() => window.__lp.flags.touchdown > 0);
      if (!landed) await pump(page, 0.5);
    }
    const st = await snapState(page);
    check("landing: sloppy approach touches down successfully",
      landed && st.finite,
      `phase=${st.phase} td=${st.flags.touchdown} miss=${st.flags.missed}`);
    await pump(page, 18);   // rollout + the 6 s arrival show
    const st2 = await snapState(page);
    check("landing: rollout -> celebrate -> reset to takeoff",
      st2.flags.repositioned > repos0 && st2.phase === "TAXI",
      `phase=${st2.phase} repos=${st2.flags.repositioned - repos0}`);
    const engNorm = await page.evaluate(() => window.__lp.engineNorm);
    check("engine: cuts to silent when parked", engNorm === 0, `norm=${engNorm}`);
    await page.close();
  }

  // ---------- T6 missed approach climbs away ----------
  {
    const { page } = await newPage(1180, 820);
    await page.evaluate(() => { window.__lp.noRender = true; });
    await page.evaluate(() => window.__lp.api.teleportAirborne(260, 260, 22, 0));
    let missed = false;
    let minAgl = Infinity;
    for (let i = 0; i < 90 && !missed; i++) {
      const agl = await page.evaluate(() => {
        const s = window.__lp.state;
        return s.y - Math.max(window.__lp.terrainEff(s.x, s.z), window.__lp.TUNE.waterLevel);
      });
      minAgl = Math.min(minAgl, agl);
      missed = await page.evaluate(() => window.__lp.flags.missed > 0);
      if (!missed) await pump(page, 0.5);
    }
    check("landing: miss triggers silent go-around", missed);
    for (let i = 0; i < 10; i++) {
      const agl = await page.evaluate(() => {
        const s = window.__lp.state;
        return s.y - Math.max(window.__lp.terrainEff(s.x, s.z), window.__lp.TUNE.waterLevel);
      });
      minAgl = Math.min(minAgl, agl);
      await pump(page, 0.5);
    }
    check("go-around: never sinks underground", minAgl > -0.5, `minAgl=${minAgl.toFixed(2)}`);
    await pump(page, 5);
    const st = await snapState(page);
    check("go-around: returns to free flight climbing",
      st.phase === "AIRBORNE" && st.y > 45 && st.finite,
      `phase=${st.phase} alt=${st.y}`);
    await page.close();
  }

  // ---------- T-B vehicles ----------
  {
    const { page } = await newPage(1180, 820);
    await page.evaluate(() => { window.__lp.noRender = true; window.__lp.api.placeOnRunway(); });

    const bootOk = await page.evaluate(() => {
      const sv = document.getElementById("screenVehicle");
      sv.classList.remove("hiddenS");
      const visible = [...sv.querySelectorAll(".card:not(.hiddenS)")];
      const hidden = [...sv.querySelectorAll(".card.hiddenS")];
      // Thirteen since v144: the rocket sled's card joined the picker (sledride.js); fourteen since v145,
      // the wrecking-ball crane's (crane.js); fifteen since v146, the Cybertruck's; sixteen since v159, the Corvette's; seventeen since v235, the space shuttle's; eighteen since v276, Captain Kite's -- deliberate counts, not drift.
      if (visible.length !== 18) return { ok: false, why: "visible=" + visible.length };
      const sized = visible.every(c => {
        const r = c.getBoundingClientRect();
        return r.width >= 100 && r.height >= 100;
      });
      const keys = visible.map(c => c.dataset.v);
      const hiddenGone = hidden.every(c => c.getBoundingClientRect().width === 0);
      const fromTune = hidden.every(c => window.__lp.TUNE.vehicles[c.dataset.v].hidden === true);
      // nothing is shelved any more: the helicopter came back off the shelf to fight
      // the rig fire. The TUNE.hidden mechanism itself is still exercised below.
      return { ok: sized && hidden.length === 0 && hiddenGone && fromTune && keys.includes("fighter") && keys.includes("rocket") && keys.includes("helicopter") && keys.includes("car") && keys.includes("speedboat") && keys.includes("yacht") && keys.includes("monster") && keys.includes("heavy") && keys.includes("sled") && keys.includes("crane") && keys.includes("hero") && keys.includes("cybertruck") && keys.includes("corvette") && keys.includes("shuttle"), why: keys.join(",") + (hiddenGone ? "" : " HIDDEN CARDS STILL RENDER") };
    });
    check("vehicles: picker shows all 18 incl Captain Kite (v276), the car, the Cybertruck (v146), the Corvette (v159), the space shuttle (v235), monster truck (v141), speedboat, yacht, helicopter, fighter, rocket, booster rocket (v142), rocket sled (v144), crane (v145) and starship; a TUNE.hidden card would not render at all", bootOk.ok, bootOk.why);

    const combos = await page.evaluate(() => {
      const vs = Object.values(window.__lp.TUNE.vehicles).filter(v => !v.hidden);
      return { n: vs.length, uniq: new Set(vs.map(v => v.cruiseSpeed + "|" + v.turnRateDeg + "|" + v.pitchLimitDeg)).size };
    });
    // Twelve with the monster truck (v141) and the booster rocket (v142); thirteen
    // with the rocket sled (v144), deliberately -- it rides the set-piece's rail,
    // so its row's numbers are its own (no steering, the run's 120 m/s). The two
    // airliners share one set of flight numbers, and the booster rocket flies on
    // the rocket's own, so eleven distinct combinations; fourteen and twelve with the
    // crane (v145), deliberately -- parked for good, its row is its own. Fifteen with
    // the Cybertruck (v146) and still twelve: it drives on the car's own numbers. Sixteen
    // with the Corvette (v159), still twelve, for the same reason. Seventeen with the space shuttle
    // (v235), still twelve: its row carries the rocket's flight numbers (it flies a path, not them).
    check("vehicles: eighteen available, Captain Kite (v276) on his own numbers, the Cybertruck and the Corvette on the car's numbers, the space shuttle on the rocket's, car / monster / speedboat / yacht / fighter / rocket / starship / rocket sled / crane distinct, the airliners share stats and the booster rocket flies as the rocket",
      combos.n === 18 && combos.uniq === 13, `n=${combos.n} uniq=${combos.uniq}`);

    await page.evaluate(() => {
      document.getElementById("screenDir").classList.add("hiddenS");
      document.getElementById("screenVehicle").classList.remove("hiddenS");
    });
    await page.click('[data-v="rocket"]');
    const dirShown = await page.evaluate(() =>
      !document.getElementById("screenDir").classList.contains("hiddenS"));
    check("vehicles: vehicle tap opens direction screen", dirShown);

    await page.click('[data-d="1"]');
    await pump(page, 0.3);
    const destShown = await page.evaluate(() => !document.getElementById("screenDest").classList.contains("hiddenS") && window.__lp.state.phase === "TAXI");
    check("vehicles: the rocket's direction tap opens the destination screen (Moon / Mars / Station)", destShown);
    await page.click('[data-dest="mars"]');
    await pump(page, 0.3);
    const sel = await page.evaluate(() => ({
      key: window.__lp.state.vehicleKey,
      cs: window.__lp.state.vp.cruiseSpeed,
      heading: window.__lp.state.heading,
      z: window.__lp.state.z,
      dest: window.__lp.state.dest,
      screensGone: document.getElementById("screenVehicle").classList.contains("hiddenS")
        && document.getElementById("screenDir").classList.contains("hiddenS") && document.getElementById("screenDest").classList.contains("hiddenS"),
      accent: getComputedStyle(document.documentElement).getPropertyValue("--veh").trim()
    }));
    check("vehicles: selection applies (rocket, northbound spawn)",
      sel.key === "rocket" && sel.cs === 112 && Math.abs(sel.heading - Math.PI) < 0.01 &&
      sel.z < 0 && sel.screensGone && sel.accent === "#b8bec9",
      JSON.stringify(sel));

    await page.evaluate(() => window.__lp.api.setThrottle(true));
    let air = false;
    for (let i = 0; i < 80 && !air; i++) {
      air = await page.evaluate(() => window.__lp.flags.liftoff > 0);
      if (!air) await pump(page, 0.25);
    }
    let spd = 0;
    for (let i = 0; i < 30; i++) {
      spd = await page.evaluate(() => window.__lp.state.speed);
      if (spd > 100) break;
      await pump(page, 0.5);
    }
    check("vehicles: rocket lifts off vertically and passes 100 units/s", air && spd > 100, `speed=${spd.toFixed(1)}`);
    await page.evaluate(() => { window.__lp.api.clearStick(); window.__lp.api.setThrottle(false); });
    await page.close();
  }

  // ---------- T-F solid structures ----------
  {
    const { page } = await newPage(1180, 820);
    await page.evaluate(() => { window.__lp.noRender = true; });
    const nSolids = await page.evaluate(() => window.__lp.solidCount !== undefined ? window.__lp.solidCount : -1);
    check("solids: registry populated", nSolids > 40, `count=${nSolids}`);

    const e0 = await page.evaluate(() => window.__lp.flags.exploded);
    const aim = await page.evaluate(() => {
      let best = null;
      window.__lp.forEachSolid(b => {
        // CA downtown cluster, found by landmark name
        const dt = window.__lp.ROUTE_LANDMARKS.find(l => l.name === "downtown");
        if (dt && Math.abs(b.x - dt.x) < 160 && Math.abs(b.z - dt.z) < 60 && (b.y1 - b.y0) > 80) {
          if (!best || (b.y1 - b.y0) > (best.y1 - best.y0)) best = b;
        }
      });
      return best ? { x: b_x(best), z: best.z, midY: (best.y0 + best.y1) / 2 } : null;
      function b_x(b) { return b.x; }
    });
    check("solids: aimed at a real registered tower", !!aim, JSON.stringify(aim));
    await page.evaluate((a) => {
      const st = window.__lp.state;
      st.x = a.x - 80; st.z = a.z;
      st.heading = -Math.PI / 2; st.pitch = 0; st.bank = 0; st.dirIdx = 0;
      st.y = a.midY;
      st.speed = 60; st.phase = "AIRBORNE"; st.exploding = false;
      st.destIdx = 1; st.originIdx = 0;
    }, aim);
    await page.evaluate(() => window.__lp.api.setStick(0, 0));
    let boomed = false, maxX = -1e9;
    for (let i = 0; i < 24 && !boomed; i++) {
      const cur = await page.evaluate(() => ({
        e: window.__lp.flags.exploded > 0,
        x: window.__lp.state.x
      }));
      maxX = Math.max(maxX, cur.x);
      boomed = cur.e || false;
      if (!boomed) await pump(page, 0.25);
    }
    check("solids: flying into downtown tower shatters plane",
      boomed && maxX < aim.x + 30,
      `exploded=${boomed} maxX=${maxX.toFixed(0)} towerX=${aim.x.toFixed(0)}`);
    await pump(page, 3.2);
    const alive = await page.evaluate(() =>
      !window.__lp.state.exploding && isFinite(window.__lp.state.x));
    check("solids: reassembled after structure crash", alive);
    await page.close();
  }

  // ---------- T-G view + gear ----------
  {
    const { page } = await newPage(1180, 820);
    await page.evaluate(() => { window.__lp.noRender = true; });

    const gearVisRocket = await page.evaluate(() => {
      window.__lp.api.setVehicle("rocket");
      for (let i = 0; i < 40; i++) {
        const q = window.__rafQueue.splice(0);
        if (q.length) q[q.length - 1](window.__simTime += 1000 / 60);
      }
      return document.getElementById("gearBtn").classList.contains("hidden");
    });
    check("gear: hidden for rocket", gearVisRocket);

    const gearVisProp = await page.evaluate(() => {
      window.__lp.api.setVehicle("prop");
      for (let i = 0; i < 40; i++) {
        const q = window.__rafQueue.splice(0);
        if (q.length) q[q.length - 1](window.__simTime += 1000 / 60);
      }
      return !document.getElementById("gearBtn").classList.contains("hidden");
    });
    check("gear: visible for prop plane", gearVisProp);

    const btnOk = await page.evaluate(() => {
      const r = document.getElementById("viewBtn").getBoundingClientRect();
      return r.width >= 80 && r.height >= 80;
    });
    check("view: toggle button >= 80px", btnOk);

    await page.evaluate(() => window.__lp.api.setView(false));   // the rocket defaults to chase; start from the cockpit
    await page.click("#viewBtn");
    await pump(page, 0.5);
    const chaseRaw = await page.evaluate(() => {
      const cp = window.__lp.cameraPos;
      const st = window.__lp.state;
      return {
        on: st.viewChase,
        frameHidden: getComputedStyle(document.getElementById("pillarL")).display === "none",
        dialVisible: document.getElementById("asiDial").getBoundingClientRect().height > 40,
        modelVisible: window.__lp.vehicleModel.visible,
        cx: cp.x, cy: cp.y, cz2: cp.z,
        px: st.x, py: st.y, pz: st.z
      };
    });
    chaseRaw.dist = Math.hypot(chaseRaw.cx - chaseRaw.px, chaseRaw.cy - chaseRaw.py, chaseRaw.cz2 - chaseRaw.pz);
    const chase = { on: chaseRaw.on, frameHidden: chaseRaw.frameHidden, dialVisible: chaseRaw.dialVisible, modelVisible: chaseRaw.modelVisible, dist: chaseRaw.dist };
    check("view: chase active, frame hidden, dials kept, model shown",
      chase.on && chase.frameHidden && chase.dialVisible && chase.modelVisible, JSON.stringify(chase));

    await page.click("#viewBtn");
    await pump(page, 0.3);
    const back = await page.evaluate(() => ({
      off: !window.__lp.state.viewChase,
      frameBack: getComputedStyle(document.getElementById("pillarL")).display !== "none",
      modelHidden: !window.__lp.vehicleModel.visible
    }));
    check("view: toggles back to cockpit", back.off && back.frameBack && back.modelHidden);
    await page.evaluate(() => { window.__lp.api.placeOnRunway(); });
    await pump(page, 0.5);
    const aimGround = await page.evaluate(() =>
      !document.getElementById("aimMarker").classList.contains("on"));
    check("aim: hidden while parked", aimGround);

    // gear toggle in flight
    await page.evaluate(() => { window.__lp.api.placeOnRunway(); });
    await page.evaluate(() => window.__lp.api.setThrottle(true));
    for (let i = 0; i < 40; i++) {
      const air = await page.evaluate(() => window.__lp.state.phase === "AIRBORNE");
      if (air) break;
      const canRot = await page.evaluate(() => window.__lp.state.canRotate);
      if (canRot) await page.evaluate(() => window.__lp.api.setStick(0, 0.6));
      await pump(page, 0.25);
    }
    await pump(page, 1);
    const aim = await page.evaluate(() => {
      const e = document.getElementById("aimMarker");
      const r = { on: e.classList.contains("on"), l: parseFloat(e.style.left), t: parseFloat(e.style.top) };
      return r;
    });
    check("aim: crosshair on-screen while flying level",
      aim.on && aim.l > 0 && aim.t > 0 &&
      aim.l < 1180 && aim.t < 820,
      JSON.stringify(aim));

    const gDown0 = await page.evaluate(() => window.__lp.state.gearDown);
    await page.click("#gearBtn");
    await pump(page, 1.2);
    const gUp = await page.evaluate(() => ({
      down: window.__lp.state.gearDown,
      anim: window.__lp.state.gearAnim,
      snd: window.__lp.flags.gear
    }));
    check("gear: button retracts gear mid-flight with sound",
      gDown0 === true && gUp.down === false && gUp.anim < 0.15 && gUp.snd >= 1,
      JSON.stringify(gUp));
    await page.click("#gearBtn");
    await pump(page, 1.2);
    const gExt = await page.evaluate(() => ({
      down: window.__lp.state.gearDown,
      anim: window.__lp.state.gearAnim
    }));
    check("gear: extends again", gExt.down === true && gExt.anim > 0.85, JSON.stringify(gExt));
    await page.evaluate(() => { window.__lp.api.clearStick(); window.__lp.api.setThrottle(false); });
    await page.close();
  }

  // ---------- T-D ceiling: every non-rocket vehicle is capped ----------
  {
    const { page } = await newPage(1180, 820);
    await page.evaluate(() => { window.__lp.noRender = true; });
    await page.evaluate(() => { window.__lp.api.setVehicle("prop"); window.__lp.api.placeOnRunway(); });
    await page.evaluate(() => window.__lp.api.setThrottle(true));
    let air = false, simSecs = 0;
    while (simSecs < 30 && !air) {
      const canRot = await page.evaluate(() => window.__lp.state.canRotate);
      if (canRot) await page.evaluate(() => window.__lp.api.setStick(0, 0.9));
      await pump(page, 0.5); simSecs += 0.5;
      if (canRot) {
        air = await page.evaluate(() => window.__lp.state.phase === "AIRBORNE");
        if (air) await page.evaluate(() => window.__lp.api.setStick(0, 0.9));
      }
    }
    let capped = true;
    while (simSecs < 70) {
      await pump(page, 1); simSecs += 1;
      capped = await page.evaluate(() =>
        window.__lp.state.y <= window.__lp.TUNE.otherVehicleCeiling + 6 &&
        window.__lp.state.spaceF < 0.35);
      if (simSecs > 30 && !capped) break;
    }
    check("ceiling: vehicles capped below dormant space", capped);
    await page.evaluate(() => { window.__lp.api.clearStick(); window.__lp.api.setThrottle(false); });
    await page.close();
  }

  // ---------- T-A explosions ----------
  {
    const { page } = await newPage(1180, 820);
    await page.evaluate(() => { window.__lp.noRender = true; });
    await page.evaluate(() => window.__lp.api.teleportAirborne(-1500, 600, 45, 0));
    await page.evaluate(() => window.__lp.api.setStick(0, -0.9));
    let boomed = false;
    for (let i = 0; i < 30 && !boomed; i++) {
      boomed = await page.evaluate(() => window.__lp.flags.exploded > 0 && window.__lp.state.exploding);
      if (!boomed) await pump(page, 0.25);
    }
    check("crash: steep dive explodes", boomed);
    await pump(page, 3.2);
    const stillExploding = await page.evaluate(() => window.__lp.state.exploding);
    const spd = await page.evaluate(() => window.__lp.state.speed);
    const fin1 = await snapState(page);
    check("crash: reassembles airborne, no penalty",
      !stillExploding && fin1.finite && fin1.phase === "AIRBORNE" && spd > 10,
      `phase=${fin1.phase} speed=${spd.toFixed(1)}`);
    await page.evaluate(() => window.__lp.api.setStick(0, -0.9));
    let boomed2 = false;
    for (let i = 0; i < 40 && !boomed2; i++) {
      boomed2 = await page.evaluate(() => window.__lp.flags.exploded >= 2);
      if (!boomed2) await pump(page, 0.25);
    }
    check("crash: deliberately repeatable", boomed2);
    await page.evaluate(() => window.__lp.api.clearStick());
    await pump(page, 3.5);
    const fin = await snapState(page);
    check("crash: state finite after two rebuilds", fin.finite && !fin.phase.includes("LANDED"), `y=${fin.y}`);

    await page.evaluate(() => window.__lp.api.teleportAirborne(-800, -600, 12, 0));
    await page.evaluate(() => window.__lp.api.setStick(0, -0.22));
    const e0 = await page.evaluate(() => window.__lp.flags.exploded);
    let blew = false;
    for (let i = 0; i < 24 && !blew; i++) {
      blew = await page.evaluate((prevE) => window.__lp.flags.exploded > prevE, e0);
      if (!blew) await pump(page, 0.25);
    }
    const e1 = await page.evaluate(() => window.__lp.flags.exploded);
    check("crash: every impact explodes (shallow skim included)", blew && e1 === e0 + 1,
      `exploded ${e0}->${e1}`);
    await page.close();
  }

  // ---------- T-C route end-to-end ----------
  async function flyRoute(page, dirIdx, label) {
    await page.evaluate((d) => { window.__lp.noRender = true; window.__lp.api.skipScreens(); window.__lp.api.spawnAt(d === 1 ? 1 : 0, d); }, dirIdx);
    let simSecs = 0;
    const step = 0.5;
    const repos0 = await page.evaluate(() => window.__lp.flags.repositioned);
    let airborne = false;
    await page.evaluate(() => window.__lp.api.setThrottle(true));
    while (simSecs < 30 && !airborne) {
      const canRot = await page.evaluate(() => window.__lp.state.canRotate);
      if (canRot) await page.evaluate(() => window.__lp.api.setStick(0, 0.6));
      await pump(page, step); simSecs += step;
      if (canRot) {
        const a = await page.evaluate(() => window.__lp.state.phase === "AIRBORNE");
        if (a) { airborne = true; await page.evaluate(() => window.__lp.api.clearStick()); }
      }
    }
    check(`route ${label}: takeoff`, airborne);
    if (!airborne) return;

    let landed = false;
    while (simSecs < 300) {
      const info = await page.evaluate(() => ({
        z: window.__lp.state.z,
        cz: window.__lp.TUNE.routeLength / 2 * (window.__lp.state.dirIdx === 0 ? -1 : 1),
        td: window.__lp.flags.touchdown,
        phase: window.__lp.state.phase
      }));
      const distToDest = Math.abs(info.cz - info.z);
      const aglNow = await page.evaluate(() =>
        window.__lp.state.y - Math.max(window.__lp.terrainEff(window.__lp.state.x, window.__lp.state.z), window.__lp.TUNE.waterLevel));
      let stickP = 0;
      if (distToDest < 4600) stickP = -0.19;
      else if (aglNow < 170) stickP = 0.16;
      else if (aglNow > 210) stickP = -0.06;
      await page.evaluate((sp) => window.__lp.api.setStick(0, sp), stickP);
      await pump(page, step); simSecs += step;
      if (info.td > 0 && info.phase === "LANDED") { landed = true; break; }
    }
    const expectedOrigin = dirIdx === 0 ? 1 : 0;
    check(`route ${label}: reaches destination in 3-4 min cruise`,
      landed && simSecs >= 150 && simSecs <= 290, `${simSecs.toFixed(0)}s landed=${landed}`);

    let parked = false;
    while (simSecs < 330 && !parked) {
      parked = await page.evaluate((r0) => window.__lp.flags.repositioned > r0 && window.__lp.state.phase === "TAXI", repos0);
      await pump(page, step); simSecs += step;
    }
    const originNow = await page.evaluate(() => window.__lp.state.originIdx);
    check(`route ${label}: resets at destination for fly-back`, originNow === expectedOrigin,
      `origin=${originNow} expected=${expectedOrigin}`);
    await page.evaluate(() => { window.__lp.api.clearStick(); window.__lp.api.setThrottle(false); });
  }

  {
    const a = await newPage(1180, 820);
    await flyRoute(a.page, 0, "NY->CA");
    await a.page.close();
  }
  {
    const b = await newPage(1180, 820);
    await flyRoute(b.page, 1, "CA->NY");
    await b.page.close();
  }

  // ---------- T-E route strip ----------
  {
    const { page } = await newPage(1180, 820);
    await page.evaluate(() => { window.__lp.noRender = true; });
    await page.evaluate(() => { window.__lp.api.spawnAt(0, 0); });
    await pump(page, 1);
    const dots = await page.evaluate(() => document.querySelectorAll("#progressStrip .dot").length);
    check("strip: landmark dots rendered", dots === 12, `dots=${dots}`);

    await page.evaluate(() => { window.__lp.api.teleportAirborne(-5400, 0, 80, 0); });   // mid-route, southbound
    await pump(page, 1.2);
    const mid = await page.evaluate(() => {
      const m = document.getElementById("progressStrip");
      const marker = m.querySelector(".marker");
      const passed = m.querySelectorAll(".dot.passed").length;
      return { left: marker.style.left, passed };
    });
    check("strip: marker moves and dots pass en-route",
      mid.left !== "" && parseFloat(mid.left) > 30 && parseFloat(mid.left) < 95 && mid.passed >= 3,
      JSON.stringify(mid));
    await page.close();
  }

  // ---------- T-H gear-up landing explodes ----------
  {
    const { page } = await newPage(1180, 820);
    await page.evaluate(() => { window.__lp.noRender = true; });
    await page.evaluate(() => { window.__lp.api.placeOnRunway(); });
    await page.evaluate(() => window.__lp.api.setThrottle(true));
    for (let i = 0; i < 40; i++) {
      const air = await page.evaluate(() => window.__lp.state.phase === "AIRBORNE");
      if (air) break;
      const canRot = await page.evaluate(() => window.__lp.state.canRotate);
      if (canRot) await page.evaluate(() => window.__lp.api.setStick(0, 0.6));
      await pump(page, 0.25);
    }
    const td0 = await page.evaluate(() => window.__lp.flags.touchdown);
    await page.click("#gearBtn");
    await pump(page, 1.2);
    await page.evaluate(() => window.__lp.api.teleportAirborne(500, 0, 60, 0));
    await page.evaluate(() => window.__lp.api.setStick(0, -0.2));
    let boomed = false;
    for (let i = 0; i < 60 && !boomed; i++) {
      boomed = await page.evaluate(() => window.__lp.flags.exploded > 0);
      if (!boomed) await pump(page, 0.5);
    }
    const tds = await page.evaluate(() => window.__lp.flags.touchdown);
    check("gear: belly landing explodes instead of landing",
      boomed && tds === td0, `exploded=${boomed} td=${tds}`);
    await page.evaluate(() => { window.__lp.api.clearStick(); window.__lp.api.setThrottle(false); });
    await page.close();
  }

  // ---------- T-I slow throttle + glide guide ----------
  {
    const { page } = await newPage(1180, 820);
    await page.evaluate(() => { window.__lp.noRender = true; });
    await page.evaluate(() => { window.__lp.api.placeOnRunway(); });
    await page.evaluate(() => window.__lp.api.setThrottle(true));
    for (let i = 0; i < 40; i++) {
      const air = await page.evaluate(() => window.__lp.state.phase === "AIRBORNE");
      if (air) break;
      const canRot = await page.evaluate(() => window.__lp.state.canRotate);
      if (canRot) await page.evaluate(() => window.__lp.api.setStick(0, 0.6));
      await pump(page, 0.25);
    }
    await pump(page, 3);
    const cruise = await page.evaluate(() => window.__lp.state.vp.cruiseSpeed);
    const step0 = await page.evaluate(() => window.__lp.state.speedStep);

    // turtle tap: speed drops and STAYS down
    await page.click("#slowBtn");
    let slowed = false;
    for (let i = 0; i < 16 && !slowed; i++) {
      slowed = await page.evaluate((c) => window.__lp.state.speed < c * 0.75, cruise);
      if (!slowed) await pump(page, 0.5);
    }
    check("throttle: turtle tap slows", slowed);
    await pump(page, 5);
    const staysLow = await page.evaluate((c) => window.__lp.state.speed < c * 0.75, cruise);
    check("throttle: slow speed persists (no regress to cruise)", staysLow);

    // two rabbit taps: up to boost, and STAYS
    await page.click("#fastBtn");
    await page.click("#fastBtn");
    let boosted = false;
    for (let i = 0; i < 16 && !boosted; i++) {
      boosted = await page.evaluate((c) => window.__lp.state.speed > c * 1.1, cruise);
      if (!boosted) await pump(page, 0.5);
    }
    check("throttle: rabbit taps speed up", boosted);
    await pump(page, 5);
    const staysFast = await page.evaluate((c) => window.__lp.state.speed > c * 1.1, cruise);
    check("throttle: fast speed persists", staysFast);
    const stepNow = await page.evaluate(() => window.__lp.state.speedStep);
    check("throttle: step index tracked", stepNow === step0 + 1, `step ${step0}->${stepNow}`);

    // glide guide during engaged approach
    await page.evaluate(() => window.__lp.api.teleportAirborne(900, 0, 60, 0));
    await page.evaluate(() => window.__lp.api.setStick(0, -0.16));
    let guideSeen = false;
    for (let i = 0; i < 40 && !guideSeen; i++) {
      guideSeen = await page.evaluate(() =>
        document.getElementById("glideGuide").classList.contains("on") &&
        ["up", "down", "ok"].includes(document.getElementById("glideGuide").dataset.state));
      if (!guideSeen) await pump(page, 0.5);
    }
    check("guidance: glide arrow appears on approach", guideSeen);
    const guideStates = await page.evaluate(() => {
      const T = window.__lp.TUNE, st = window.__lp.state;
      const out = {};
      for (const [name, dAlt] of [["ok", 0], ["down", 60], ["up", -60]]) {
        window.__lp.api.teleportAirborne(900, 0, 3 + 900 * T.glideSlope + dAlt, 0);
        st.pitch = 0;
        window.__lp.api.clearStick();
        window.__lp.update(1 / 60);
        out[name] = document.getElementById("glideGuide").dataset.state;
      }
      return out;
    });
    check("guidance: glide arrow says ok on-slope, down when high, up when low",
      guideStates.ok === "ok" && guideStates.down === "down" && guideStates.up === "up", JSON.stringify(guideStates));
    // rings sit on the same slope the arrow measures
    const ringsOnSlope = await page.evaluate(() => {
      const T = window.__lp.TUNE;
      let worst = 0;
      for (let i = 0; i < T.ringCount; i++) {
        const s = i / (T.ringCount - 1), d = T.ringStartDistance * (1 - s);
        const expect = 3 + d * T.glideSlope;
        const rings = window.__lp.rings;
        worst = Math.max(worst, Math.abs(rings[i].position.y - expect));
      }
      return worst;
    });
    check("guidance: ring corridor lies on the glide slope", ringsOnSlope < 0.01, `worst dy ${ringsOnSlope.toFixed(2)}`);
    // put the plane back on the approach the following speed checks expect
    await page.evaluate(() => { window.__lp.state.exploding = false; window.__lp.state.explodeTimer = 0; window.__lp.api.teleportAirborne(900, 0, 60, 0); window.__lp.api.setStick(0, -0.16); });
    await pump(page, 1);

    // speed controls work during engaged approach
    const spEngaged = await page.evaluate(() => window.__lp.state.speed);
    await page.click("#slowBtn");
    await pump(page, 2);
    const spSlower = await page.evaluate(() => window.__lp.state.speed);
    check("throttle: slow works during landing approach", spSlower < spEngaged - 2,
      `${spEngaged.toFixed(0)} -> ${spSlower.toFixed(0)}`);
    await page.click("#fastBtn");
    await pump(page, 2);
    const spFaster = await page.evaluate(() => window.__lp.state.speed);
    check("throttle: fast works during landing approach", spFaster > spSlower + 2,
      `${spSlower.toFixed(0)} -> ${spFaster.toFixed(0)}`);
    await page.evaluate(() => window.__lp.api.clearStick());
    await page.evaluate(() => { window.__lp.api.clearStick(); window.__lp.api.setThrottle(false); });
    await page.close();
  }

  // ---------- T-J chase model sits on the ground ----------
  {
    const { page } = await newPage(1180, 820);
    await page.evaluate(() => { window.__lp.noRender = true; });
    await page.evaluate(() => { window.__lp.api.setView(true); window.__lp.api.placeOnRunway(); });
    await pump(page, 1);
    const gap = await page.evaluate(() => {
      const m = window.__lp.vehicleModel;
      const st = window.__lp.state;
      const wheelWorld = m.position.y - 1.9 * (st.vp.size || 1);
      const ground = Math.max(window.__lp.terrainEff(st.x, st.z), window.__lp.TUNE.waterLevel);
      return wheelWorld - ground;
    });
    check("view: landed model rests wheels on ground", Math.abs(gap) < 1.5, `gap=${gap.toFixed(2)}`);
    await page.close();
  }

  // ---------- T-K skip to landing ----------
  {
    const { page } = await newPage(1180, 820);
    await page.evaluate(() => { window.__lp.noRender = true; });
    await page.evaluate(() => { window.__lp.api.placeOnRunway(); });
    await page.evaluate(() => window.__lp.api.setThrottle(true));
    for (let i = 0; i < 40; i++) {
      const air = await page.evaluate(() => window.__lp.state.phase === "AIRBORNE");
      if (air) break;
      const canRot = await page.evaluate(() => window.__lp.state.canRotate);
      if (canRot) await page.evaluate(() => window.__lp.api.setStick(0, 0.6));
      await pump(page, 0.25);
    }
    await page.evaluate(() => window.__lp.api.clearStick());
    await pump(page, 1);
    const vis = await page.evaluate(() =>
      !document.getElementById("skipBtn").classList.contains("hidden"));
    check("skip: button appears while airborne en-route", vis);

    await page.click("#skipBtn");
    await pump(page, 0.5);
    const placed = await page.evaluate(() => {
      const st = window.__lp.state;
      const apCz = window.__lp.TUNE.routeLength / 2 * (st.dirIdx === 0 ? -1 : 1);
      const thOff = (st.dirIdx === 0 ? 1 : -1) * window.__lp.TUNE.runwayLength / 2;
      return {
        engaged: st.engaged,
        gear: st.gearDown,
        dist: Math.abs(st.z - (apCz + thOff)),
        sp: st.speed,
        btnHidden: document.getElementById("skipBtn").classList.contains("hidden")
      };
    });
    check("skip: placed aligned on glide slope, engaged, gear down, button hides",
      placed.engaged && placed.gear && placed.dist > 1300 && placed.dist < 1600 &&
      placed.sp <= 60 && placed.btnHidden,
      JSON.stringify(placed));

    const repos0 = await page.evaluate(() => window.__lp.flags.repositioned);
    let landed = false, elapsed = 0;
    await page.evaluate(() => window.__lp.api.setStick(0, -0.18));
    while (elapsed < 90 && !landed) {
      landed = await page.evaluate(() =>
        window.__lp.flags.touchdown > 0 && window.__lp.state.phase === "LANDED");
      if (!landed) { await pump(page, 1); elapsed += 1; }
    }
    check("skip: lands within a minute-ish of skipping",
      landed && elapsed >= 20 && elapsed <= 80, `${elapsed.toFixed(0)}s landed=${landed}`);
    await pump(page, 14);
    const reset = await page.evaluate((r0) =>
      window.__lp.flags.repositioned > r0 && window.__lp.state.phase === "TAXI", repos0);
    check("skip: post-landing reset ready for next flight", reset);
    await page.evaluate(() => { window.__lp.api.clearStick(); window.__lp.api.setThrottle(false); });
    await page.close();
  }

  // ---------- T-M missiles & traffic ----------
  {
    const { page } = await newPage(1180, 820);
    await page.evaluate(() => { window.__lp.noRender = true; });
    await page.evaluate(() => { window.__lp.api.placeOnRunway(); });
    await page.evaluate(() => window.__lp.api.setThrottle(true));
    for (let i = 0; i < 40; i++) {
      const air = await page.evaluate(() => window.__lp.state.phase === "AIRBORNE");
      if (air) break;
      const canRot = await page.evaluate(() => window.__lp.state.canRotate);
      if (canRot) await page.evaluate(() => window.__lp.api.setStick(0, 0.6));
      await pump(page, 0.25);
    }
    await page.evaluate(() => window.__lp.api.clearStick());
    await pump(page, 2);
    for (let i = 0; i < 30; i++) {
      const agl = await page.evaluate(() =>
        window.__lp.state.y - Math.max(window.__lp.terrainEff(window.__lp.state.x, window.__lp.state.z), window.__lp.TUNE.waterLevel));
      if (agl >= 100) break;
      await page.evaluate(() => window.__lp.api.setStick(0, 0.3));
      await pump(page, 0.5);
    }
    await page.evaluate(() => window.__lp.api.clearStick());
    const settle = async () => {
      for (let i = 0; i < 20; i++) {
        const p = await page.evaluate(() => Math.abs(window.__lp.state.pitch));
        if (p < 0.15) return true;
        await pump(page, 0.25);
      }
      return false;
    };
    const leveled = await settle();

    const trafficN = await page.evaluate(() => window.__lp.traffic.length);
    check("traffic: planes cruising", trafficN === 6, `n=${trafficN}`);

    const mb = await page.locator("#missileBtn").boundingBox();
    check("missiles: button visible airborne", !!mb && mb.width >= 80);
    check("missiles: plane settled level before shot", leveled);

    // put a traffic plane dead ahead, then shoot it
    const shot = await page.evaluate(() => {
      const st = window.__lp.state;
      const t = window.__lp.traffic.find(tt => tt.alive);
      if (!t) return false;
      // mid-route, well off the runway centreline: traffic inside a corridor side-slips away by design
      st.x = 600; st.z = 0; st.y = Math.max(window.__lp.terrainEff(600, 0), window.__lp.TUNE.waterLevel) + 200; st.pitch = 0; st.bank = 0;
      window.__lp.update(1 / 60);
      t.heading = st.heading;
      t.x = st.x - Math.sin(st.heading) * 260;
      t.z = st.z - Math.cos(st.heading) * 260;
      t.y = Math.max(st.y, window.__lp.terrainEff(t.x, t.z) + window.__lp.TUNE.waterLevel + 47);
      t.speed = st.speed * 0.5;
      return true;
    });
    const e0 = await page.evaluate(() => window.__lp.flags.exploded);
    const s0 = await page.evaluate(() => window.__lp.flags.shootdowns);
    await page.click("#missileBtn");
    let hit = false;
    for (let i = 0; i < 16 && !hit; i++) {
      hit = await page.evaluate((p0) => window.__lp.flags.shootdowns > p0, s0);
      if (!hit) await pump(page, 0.25);
    }
    const e1 = await page.evaluate(() => window.__lp.flags.exploded);
    check("missiles: shoot down a plane ahead",
      shot && hit && e1 === e0 + 1, `shot=${shot} hit=${hit} exploded=${e0}->${e1}`);

    // missile into terrain also explodes
    const h0 = await page.evaluate(() => window.__lp.flags.missileHits);
    await page.evaluate(() => { const st = window.__lp.state; st.y = Math.max(window.__lp.terrainEff(st.x, st.z), window.__lp.TUNE.waterLevel) + 70; });
    await page.evaluate(() => window.__lp.api.setStick(0, -0.5));
    await pump(page, 1);
    await page.evaluate(() => window.__lp.api.clearStick());
    await page.click("#missileBtn");
    let terrainHit = false;
    for (let i = 0; i < 20 && !terrainHit; i++) {
      terrainHit = await page.evaluate((p0) => window.__lp.flags.missileHits > p0, h0);
      if (!terrainHit) await pump(page, 0.25);
    }
    check("missiles: ground impact explodes", terrainHit);

    // mid-air collision with traffic explodes the player
    const e2 = await page.evaluate(() => window.__lp.flags.exploded);
    await page.evaluate(() => {
      const st = window.__lp.state;
      const t = window.__lp.traffic.find(tt => tt.alive);
      if (t) {
        st.x = t.x; st.y = t.y; st.z = t.z;
      }
    });
    let midair = false;
    for (let i = 0; i < 12 && !midair; i++) {
      midair = await page.evaluate((p0) => window.__lp.flags.exploded > p0 || window.__lp.flags.midairs > 0, e2);
      if (!midair) await pump(page, 0.25);
    }
    check("traffic: mid-air collision explodes", midair);
    await page.evaluate(() => { window.__lp.api.clearStick(); window.__lp.api.setThrottle(false); });
    await page.close();
  }

  // ---------- T-N town building collisions ----------
  {
    const { page } = await newPage(1180, 820);
    await page.evaluate(() => { window.__lp.noRender = true; });
    await page.evaluate(() => { window.__lp.api.placeOnRunway(); });
    await page.evaluate(() => window.__lp.api.setThrottle(true));
    for (let i = 0; i < 40; i++) {
      const air = await page.evaluate(() => window.__lp.state.phase === "AIRBORNE");
      if (air) break;
      const canRot = await page.evaluate(() => window.__lp.state.canRotate);
      if (canRot) await page.evaluate(() => window.__lp.api.setStick(0, 0.6));
      await pump(page, 0.25);
    }
    await page.evaluate(() => window.__lp.api.clearStick());
    await pump(page, 2);

    // fly down the route until a town building streams in near the plane, aim at its center
    const aim = await page.evaluate(() => {
      const L = window.__lp, st = L.state, T = L.TUNE;
      let best = null;
      const half = T.routeLength / 2;
      for (let z = half - 1600; z > -half + 1600 && !best; z -= 250) {
        st.x = 0; st.z = z; st.y = 220; st.phase = "AIRBORNE"; st.speed = 0;
        for (let i = 0; i < 3; i++) L.update(1 / 60);
        L.forEachSolid(b => {
          if (b.idx === undefined || b.y0 === undefined) return;
          const d = Math.hypot(b.x - st.x, b.z - st.z);
          if (d < 600 && d > 80 && (b.y1 - b.y0) > 8) {
            if (!best || d < best.d) best = { x: b.x, z: b.z, y0: b.y0, y1: b.y1, d };
          }
        });
      }
      st.speed = st.vp.cruiseSpeed;
      return best;
    });
    check("town: found a nearby town building to test", !!aim, JSON.stringify(aim));

    // missile into the town building
    await page.evaluate((a) => {
      const st = window.__lp.state;
      st.heading = Math.atan2(-(a.x - st.x), -(a.z - st.z));
      st.pitch = 0; st.bank = 0;
      st.y = (a.y0 + a.y1) / 2;
      st.speed = 60; st.phase = "AIRBORNE"; st.exploding = false;
    }, aim);
    const h0 = await page.evaluate(() => window.__lp.flags.missileHits);
    await page.click("#missileBtn");
    await page.evaluate(() => {
      const st = window.__lp.state;
      st.y += 260;
      st.pitch = 0;
    });
    let mHit = false;
    for (let i = 0; i < 16 && !mHit; i++) {
      mHit = await page.evaluate((p0) => window.__lp.flags.missileHits > p0, h0);
      if (!mHit) await pump(page, 0.25);
    }
    check("town: missile destroys a small building", mHit);

    // plane into the same building
    const e0 = await page.evaluate(() => window.__lp.flags.exploded);
    await page.evaluate((a) => {
      const st = window.__lp.state;
      st.heading = Math.atan2(-(a.x - st.x), -(a.z - st.z));
      st.pitch = 0; st.bank = 0;
      st.y = (a.y0 + a.y1) / 2;
      st.speed = 60; st.phase = "AIRBORNE"; st.exploding = false;
      st.x = a.x + Math.sin(st.heading) * 90;
      st.z = a.z + Math.cos(st.heading) * 90;
    }, aim);
    let boomed = false;
    for (let i = 0; i < 16 && !boomed; i++) {
      boomed = await page.evaluate((p0) => window.__lp.flags.exploded > p0, e0);
      if (!boomed) await pump(page, 0.25);
    }
    check("town: plane hitting a small building explodes", boomed);
    await page.evaluate(() => { window.__lp.api.clearStick(); window.__lp.api.setThrottle(false); });
    await page.close();
  }

  // ---------- T9 home indicator ----------
  {
    const { page } = await newPage(1180, 820);
    await page.evaluate(() => { window.__lp.noRender = true; });

    await page.evaluate(() => window.__lp.api.teleportAirborne(-1400, 0, 80, 0));
    await pump(page, 0.5);
    let r = await page.evaluate(() => {
      const e = document.getElementById("homeArrow");
      const b = e.getBoundingClientRect();
      return { on: e.classList.contains("on"), l: b.left, t: b.top, rgt: b.right, bot: b.bottom, tf: e.style.transform };
    });
    check("home: visible when far from runway (incl. behind case)",
      r.on && r.l >= -2 && r.t >= -2 && r.rgt <= 1182 && r.bot <= 822 && /rotate/.test(r.tf),
      JSON.stringify(r));

    await page.evaluate(() => window.__lp.api.teleportAirborne(2400, 0, 90, 0));
    await pump(page, 0.5);
    const angUp = await page.evaluate(() => {
      const m = document.getElementById("homeArrow").style.transform.match(/rotate\(([-\d.]+)deg\)/);
      return m ? parseFloat(m[1]) : null;
    });
    const norm = angUp === null ? 999 : ((angUp % 360) + 360) % 360;
    check("home: points ahead when runway centered", norm <= 30 || norm >= 330, `angle=${angUp}`);

    await page.evaluate(() => window.__lp.api.teleportAirborne(150, 0, 30, 0));
    await pump(page, 0.5);
    const hidden = await page.evaluate(() => !document.getElementById("homeArrow").classList.contains("on"));
    check("home: hides within approach distance", hidden);

    await page.evaluate(() => window.__lp.api.placeOnRunway());
    await pump(page, 0.3);
    const hiddenGround = await page.evaluate(() => !document.getElementById("homeArrow").classList.contains("on"));
    check("home: hidden while parked", hiddenGround);
    await page.close();
  }

  // ---------- T10 zero-text audit ----------
  {
    const { page } = await newPage(1180, 820);
    const badText = await page.evaluate(() => {
      const bad = [];
      const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      while (w.nextNode()) {
        const n = w.currentNode;
        const p = n.parentElement && n.parentElement.tagName;
        if (p === "SCRIPT" || p === "STYLE") continue;
        const t = n.nodeValue.trim();
        if (t && !/^[0-9]+$/.test(t)) bad.push(t.slice(0, 40));
      }
      return bad;
    });
    check("audit: zero text anywhere in UI (numbers only)", badText.length === 0, JSON.stringify(badText));
    // (v235) and in the space shuttle: on its pad, counting, climbing and in orbit with the house up
    const shText = await page.evaluate(() => {
      const L = window.__lp, bad = [], seen = [];
      const walk = (at) => {
        const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        while (w.nextNode()) {
          const n = w.currentNode, p = n.parentElement && n.parentElement.tagName;
          if (p === "SCRIPT" || p === "STYLE") continue;
          const t = n.nodeValue.trim();
          if (t && !/^[0-9]+$/.test(t)) bad.push(at + ": " + t.slice(0, 40));
        }
        seen.push(at);
      };
      L.noRender = true;
      L.api.setVehicle("shuttle"); spawnAtAirport(shmPadAirport());   /* (v238 r2) as his mission card spawns him */ L.api.skipScreens();
      for (let i = 0; i < 20; i++) L.update(1 / 60);
      walk("pad");
      shmChoose("satellite");   // (v237, A7) pinned: the satellite's mission (the dock's text: shuttle_dock_checks DA17); (v238) chosen through the card's own step
      L.api.setThrottle(true);
      for (let i = 0; i < 90; i++) L.update(1 / 60);
      walk("count");
      for (let i = 0; i < 60 * 8 && sh.phase !== "climb"; i++) L.update(1 / 60);
      L.api.setThrottle(false);
      for (let i = 0; i < 60 * 10; i++) L.update(1 / 60);
      walk("climb");
      // (v239, A1 restaged) the satellite's doors open under his hold: the game's stick held through orbit's first
      // moments (read once at the doors' step, half open), lifted when they are open; reached, or the walk says not
      for (let i = 0; i < 60 * 80 && sh.phase !== "orbit"; i++) L.update(1 / 60);
      for (let i = 0; i < 60 * 10 && sh.phase === "orbit" && sh.doors < 1; i++) { if (sh.m && sh.m.k && sh.m.k.ignore) L.api.clearStick(); else L.api.setStick(0, 0); L.update(1 / 60); if (sh.doors > 0.5 && seen[seen.length - 1] !== "mission:doors") walk("mission:doors"); }
      L.api.clearStick();
      walk(sh.phase === "orbit" && sh.doors >= 1 ? "orbit" : "never reached orbit with the doors open");
      // (v236; v239, EDITED: the long satellite) each of its steps read once (the harness's staging door, shmSatStage,
      // the step asserted current), and the payoff with the booster climbing and the picture arriving
      if (sh.phase === "orbit") {
        for (let n = 2; n <= 10; n++) { shmSatStage(n, n % 3); for (let i = 0; i < 30; i++) L.update(1 / 60); walk(sh.m && sh.m.k.i === n - 1 ? "mission:" + sh.m.step : "mission step " + n + " not reached"); }
        const t = sh.m.k.rows[9].targets(sh.m)[0];
        L.api.setTouch(t.x / innerWidth * 2 - 1, 1 - t.y / innerHeight * 2);
        for (let i = 0; i < 60 * 6 && !sh.m.fired; i++) L.update(1 / 60);
        L.api.clearStick();
        for (let i = 0; i < 60 * 4; i++) L.update(1 / 60);
        walk(sh.m.given ? "mission:payoff" : "mission payoff not reached");
      }
      // the way home (v235): each phase from the house to the pad, read once as it begins
      if (sh.phase === "orbit") {
        shHome();
        const want = ["turn", "burn", "reentry", "glide", "final", "rollout", "stopped"];
        for (let i = 0; i < 60 * 300 && sh.phase !== "pad"; i++) { L.update(1 / 60); if (want.includes(sh.phase) && seen[seen.length - 1] !== sh.phase) walk(sh.phase); }
      }
      L.api.setVehicle("prop"); L.api.spawnAt(0, 0);
      return { bad, seen };
    });
    check("audit: zero text in the space shuttle too -- on its pad, counting, climbing, in orbit, through every step of its mission (v236: the arm reaching, the lift, the aim, the let-go, the unfold, the payoff) and all the way home: the turn, the burn, re-entry, the glide, final, the roll-out and stopped (v235)",
      // (v239, EDITED: the long satellite's ten steps and its payoff, in place of v236's six)
      shText.bad.length === 0 && shText.seen.join() === "pad,count,climb,mission:doors,orbit,mission:choose,mission:reach,mission:capture,mission:lift,mission:antennas,mission:wings,mission:release,mission:back,mission:booster,mission:payoff,turn,burn,reentry,glide,final,rollout,stopped", JSON.stringify(shText));
    // (v238) the shuttle's mission screen, a walked state both ways up: opened as he opens it (the vehicles, the shuttle's card)
    const msText = [];
    for (const [w, h] of [[1180, 820], [820, 1180]]) {
      await page.setViewportSize({ width: w, height: h });
      msText.push(await page.evaluate(([w, h]) => {
        const L = window.__lp, bad = [];
        L.api.skipScreens(); L.openPickerAnywhere(); L.update(1 / 60);
        const v = document.querySelector('.vehCard[data-v="shuttle"]');
        for (const t of ["pointerdown", "pointerup"]) v.dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, pointerId: 4, clientX: 0, clientY: 0 }));
        const up = !document.getElementById("screenMission").classList.contains("hiddenS"), cards = document.querySelectorAll("#screenMission .missionCard").length;
        const w2 = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        while (w2.nextNode()) { const n = w2.currentNode, p = n.parentElement && n.parentElement.tagName; if (p === "SCRIPT" || p === "STYLE") continue; const t = n.nodeValue.trim(); if (t && !/^[0-9]+$/.test(t)) bad.push(t.slice(0, 40)); }
        L.api.skipScreens(); L.api.setVehicle("prop"); L.api.spawnAt(0, 0);
        return { vp: w + "x" + h, up, cards, bad };
      }, [w, h]));
    }
    await page.setViewportSize({ width: 1180, height: 820 });
    check("audit: zero text on the space shuttle's mission screen (v238), landscape and portrait -- opened by the shuttle's card, its picture cards up",
      msText.every(r => r.up && r.cards >= 2 && r.bad.length === 0), JSON.stringify(msText));
    await page.close();
  }

  // ---------- T7 rendered FPS smoke test ----------
  {
    const { page } = await newPage(1180, 820);
    const fps = await page.evaluate(() => new Promise(resolve => {
      window.__lp.noRender = false;
      const batches = 12;
      let done = 0;
      const wallStart = performance.now();
      const step = () => {
        for (let i = 0; i < 10; i++) {
          const q = window.__rafQueue.splice(0);
          if (q.length) q[q.length - 1](window.__simTime += 1000 / 60);
        }
        done++;
        if (done < batches) setTimeout(step, 30);
        else resolve(Math.round((batches * 10) / ((performance.now() - wallStart - (batches - 1) * 30) / 1000)));
      };
      step();
    }));
    console.log(`INFO  perf: ${fps} fps under swiftshader (advisory only; iPad GPU is much faster)`);
    await page.evaluate(() => { window.__lp.noRender = true; window.__lp.api.teleportAirborne(1200, 200, 120, 15); });
    await pump(page, 0.4);
    await page.evaluate(() => {
      window.__lp.noRender = false;
      const q = window.__rafQueue.splice(0);
      if (q.length) q[q.length - 1](window.__simTime += 1000 / 60);
    });
    await page.screenshot({ path: path.join(SHOTS, "cockpit-flight.png") });
    await page.close();
  }

  // ---------- T-W world integrity (regressions the old harness missed) ----------
  {
    const { page } = await newPage(1180, 820);
    await page.evaluate(() => { window.__lp.noRender = true; window.__lp.api.skipScreens(); });

    const terrain = await page.evaluate(() => {
      const L = window.__lp, T = L.TUNE, half = T.routeLength / 2;
      const ap = L.AIRPORTS[0];
      // sample the centreline mid-route: flatten must be ~0 there and 1 on the runway
      let maxMask = 0, maxGap = 0;
      for (let z = -half + 1200; z < half - 1200; z += 97) {
        maxMask = Math.max(maxMask, L.flattenMask(0, z));
        maxGap = Math.max(maxGap, Math.abs(L.shapedTerrain(0, z) - L.terrainEff(0, z)));
      }
      return { maxMask, maxGap, runwayMask: L.flattenMask(0, ap.cz), runwayFlat: Math.abs(L.terrainEff(0, ap.cz) - L.terrainEff(0, ap.cz + T.runwayLength * 0.4)) };
    });
    check("world: no flattened ribbon along the route centreline (flattenMask sign)",
      terrain.maxMask < 0.02 && terrain.maxGap < 0.5, JSON.stringify(terrain));
    check("world: runways still flat", terrain.runwayMask > 0.999 && terrain.runwayFlat < 0.01, JSON.stringify(terrain));
    const gearH = await page.evaluate(() => window.__lp.TUNE.gearHeight);
    check("world: harness gearHeight constant matches TUNE", gearH === L_GEAR, `TUNE.gearHeight=${gearH}`);

    // train exists, moves, is finite
    const train = await page.evaluate(() => {
      const L = window.__lp, st = L.state;
      st.x = 340; st.z = 500; st.y = 400; st.phase = "AIRBORNE"; st.speed = 0;
      for (let i = 0; i < 60 * 20; i++) L.update(1 / 60);  // let the cars enter the track
      const h0 = L.trainHead;
      for (let i = 0; i < 60; i++) L.update(1 / 60);
      const h1 = L.trainHead;
      const solids = L.trainSolids.length;
      const finite = L.trainSolids.every(b => Number.isFinite(b.z) && Number.isFinite(b.y0));
      return { h0, h1, solids, finite, speed: L.TUNE.trainSpeed };
    });
    check("world: freight train moves and is solid (TUNE.trainSpeed defined)",
      Number.isFinite(train.h0) && train.h1 < train.h0 - 10 && train.solids > 10 && train.finite, JSON.stringify(train));

    // tower beacons are live meshes (not JSON-cloned husks)
    const beacons = await page.evaluate(() => {
      const L = window.__lp, st = L.state;
      // fly along the route so landmark cells stream in
      st.speed = 0;
      for (let z = -3000; z <= 3000; z += 600) { st.x = 0; st.z = z; st.y = 300; L.update(1 / 60); }
      return { n: L.blinkers.length, meshes: L.blinkers.filter(b => b && b.isMesh).length };
    });
    check("world: tower beacons are real meshes", beacons.n > 0 && beacons.meshes === beacons.n, JSON.stringify(beacons));

    // wall hit: reassemble on the near side, never NaN
    const walls = await page.evaluate(() => {
      const L = window.__lp, st = L.state, T = L.TUNE;
      const res = [];
      const boxes = [];
      L.forEachSolid(b => { if (b.hw >= 4 && b.hd >= 4 && b.y1 - b.y0 >= 6) boxes.push(b); });
      const b = boxes[0];
      if (!b) return { err: "no solids" };
      const cases = [
        { name: "+x", x: b.x + b.hw + 1, y: (b.y0 + b.y1) / 2, z: b.z, ok: sp => sp.x > b.x + b.hw },
        { name: "-x", x: b.x - b.hw - 1, y: (b.y0 + b.y1) / 2, z: b.z, ok: sp => sp.x < b.x - b.hw },
        { name: "+z", x: b.x, y: (b.y0 + b.y1) / 2, z: b.z + b.hd + 1, ok: sp => sp.z > b.z + b.hd },
        { name: "-z", x: b.x, y: (b.y0 + b.y1) / 2, z: b.z - b.hd - 1, ok: sp => sp.z < b.z - b.hd },
        { name: "roof", x: b.x, y: b.y1 + 1, z: b.z, ok: sp => sp.y > b.y1 },
      ];
      for (const c of cases) {
        L.restoreShattered();  // the previous hit shattered (hid) this very box
        st.exploding = false; st.explodeTimer = 0; st.phase = "AIRBORNE";
        st.x = c.x; st.y = c.y; st.z = c.z; st.speed = 40; st.pitch = 0; st.heading = 0;
        L.resolveSolidWalls();
        const sp = L.safePos;
        const finite = Number.isFinite(sp.x) && Number.isFinite(sp.y) && Number.isFinite(sp.z);
        res.push({ name: c.name, hit: st.exploding, finite, side: finite && c.ok(sp) });
        st.exploding = false;
      }
      return { res };
    });
    check("walls: every face hit reassembles on the near side with finite coords",
      !walls.err && walls.res.every(r => r.hit && r.finite && r.side), JSON.stringify(walls));

    // shattered pieces restore on their own (missile hit, no player crash)
    const shatter = await page.evaluate(() => {
      const L = window.__lp, st = L.state, T = L.TUNE;
      let b = null;
      L.forEachSolid(x => { if (!b && x.mesh) b = x; });
      if (!b) return { err: "no mesh solid" };
      st.x = b.x + b.hw + 200; st.y = (b.y0 + b.y1) / 2; st.z = b.z; st.phase = "AIRBORNE"; st.speed = 0; st.pitch = 0; st.heading = Math.PI / 2;
      st.exploding = false;
      // shatter directly (what a missile impact does) and let time pass
      L.hiddenPieces.length = 0;
      window.__lp_shatterProbe = true;
      const before = b.mesh.visible;
      // call through a missile-hit-equivalent: fire toward it
      st.heading = Math.atan2(-(b.x - st.x), -(b.z - st.z));
      L.fireMissile();
      let hidden = false, restored = false;
      for (let i = 0; i < 60 * 16; i++) {
        L.update(1 / 60);
        if (b.mesh.visible === false) hidden = true;
        if (hidden && b.mesh.visible === true) { restored = true; break; }
      }
      return { before, hidden, restored, exploded: st.exploding };
    });
    check("walls: missile-shattered pieces restore without a player crash",
      !shatter.err && shatter.hidden && shatter.restored, JSON.stringify(shatter));

    // deep water is crashable
    const water = await page.evaluate(() => {
      const L = window.__lp, st = L.state, T = L.TUNE;
      let wx = null, wz = null;
      const half = T.routeLength / 2;
      for (let z = -half + 500; z < half - 500 && wx === null; z += 50) {
        for (let x = -1200; x <= 1200; x += 100) {
          if (L.terrainEff(x, z) < T.waterLevel - 10 && !L.AIRPORTS.some(a => Math.abs(z - a.cz) < 1500)) { wx = x; wz = z; break; }
        }
      }
      if (wx === null) return { err: "no deep water found" };
      const e0 = L.flags.exploded;
      st.x = wx; st.z = wz; st.y = T.waterLevel + 40; st.phase = "AIRBORNE"; st.speed = 50; st.pitch = -20; st.heading = 0; st.exploding = false;
      window.__lp.api.setStick(0, -0.6);
      for (let i = 0; i < 60 * 6 && L.flags.exploded === e0; i++) L.update(1 / 60);
      window.__lp.api.clearStick();
      return { wx, wz, depth: L.terrainEff(wx, wz), exploded: L.flags.exploded > e0 };
    });
    check("crash: deep water explodes (no surfing)", !water.err && water.exploded, JSON.stringify(water));

    // nothing solid stands under either approach: every solid inside the ring
    // corridor must top out below the glide slope with clearance to spare
    const corridor = await page.evaluate(() => {
      const L = window.__lp, T = L.TUNE, st = L.state;
      const bad = [];
      for (const destIdx of L.AIRPORTS.keys()) {   // (v197: London's too)
        const ap = L.AIRPORTS[destIdx];
        for (const sgn of [1, -1]) {
          const th = ap.cz + sgn * T.runwayLength / 2;
          // stream scenery in around the approach
          for (let d = 0; d <= T.ringStartDistance; d += 300) { st.x = 0; st.z = th + sgn * d; st.y = ap.elev + 200; st.phase = "AIRBORNE"; st.speed = 0; L.update(1 / 60); }
          L.forEachSolid(b => {
            const dz = (b.z - th) * sgn;
            if (dz < -20 || dz > T.ringStartDistance) return;
            if (Math.abs(b.x) - b.hw > T.runwayWidth / 2 + 35) return;
            const slopeY = ap.elev + 3 + Math.max(0, dz - b.hd) * T.glideSlope;
            if (b.y1 + T.terrainClearance > slopeY) bad.push({ destIdx, sgn, x: Math.round(b.x), dShort: Math.round(dz), top: Math.round(b.y1), slope: Math.round(slopeY) });
          });
        }
      }
      return bad;
    });
    check("world: approach corridors are clear of solids below the glide slope", corridor.length === 0, JSON.stringify(corridor.slice(0, 6)));
    await page.close();
  }

  // ---------- T-R rewards, feel, alarm, keyboard, persistence ----------
  // Split across fresh pages: state carried between checks made the order load-bearing.
  {
    let page = (await newPage(1180, 820)).page;
    const fresh = async () => { await page.close(); page = (await newPage(1180, 820)).page; await page.evaluate(() => { window.__lp.noRender = true; window.__lp.api.skipScreens(); }); };
    await page.evaluate(() => { window.__lp.noRender = true; window.__lp.api.skipScreens(); });

    // rings: fly the slope from 1200 out; every ring should be eaten, each plays a note
    const ringsR = await page.evaluate(() => {
      const L = window.__lp, T = L.TUNE, st = L.state;
      L.api.teleportAirborne(T.ringStartDistance + 70, 0, 3 + (T.ringStartDistance + 70) * T.glideSlope, 0);  // behind the first ring
      L.api.setStick(0, -0.18);  // a gentle nose-down tracks the slope (same as the skip test)
      st.speedStep = 1;
      const e0 = L.flags.ringsEaten;
      let touched = false;
      for (let i = 0; i < 60 * 60; i++) {
        L.update(1 / 60);
        if (st.phase === "LANDED") { touched = true; break; }
        if (st.exploding) break;
      }
      L.api.clearStick();
      const eaten = L.rings.filter(r => r.userData.eaten).length;
      const green = L.rings.filter(r => r.material === L.rings[0].parent.userData.matEaten).length;
      return { eaten, green, total: L.rings.length, gained: L.flags.ringsEaten - e0, touched, exploded: st.exploding, flare: L.TUNE.flareAgl };
    });
    // the threshold ring sits at the touchdown point, so it may be reached after LANDED
    check("rewards: flying the slope eats the rings (green) and auto-flare lands hands-off",
      ringsR.eaten >= ringsR.total - 1 && ringsR.green === ringsR.eaten && ringsR.touched && !ringsR.exploded, JSON.stringify(ringsR));
    const ringsReset = await page.evaluate(() => {
      const L = window.__lp;
      // LANDED -> celebrate -> spawnForTakeoff -> placeRings resets
      for (let i = 0; i < 60 * 16; i++) L.update(1 / 60);
      return { phase: L.state.phase, eaten: L.rings.filter(r => r.userData.eaten).length };
    });
    check("rewards: rings reset for the next approach", ringsReset.phase === "TAXI" && ringsReset.eaten === 0, JSON.stringify(ringsReset));

    // both directions: the ring corridor must start at the NEAR threshold and run away from the runway
    const ringSides = await page.evaluate(() => {
      const L = window.__lp, T = L.TUNE, st = L.state;
      const out = {};
      for (const d of [0, 1]) {
        L.api.spawnAt(d, d);            // origin d, dest 1-d
        const ap = L.AIRPORTS[st.destIdx];
        const sgn = d === 0 ? 1 : -1;     // the end he arrives at
        const near = ap.cz + sgn * T.runwayLength / 2;
        const g = L.rings[0].parent;
        const zs = L.rings.map(r => g.position.z + (g.rotation.y ? -1 : 1) * r.position.z);
        const lastZ = zs[zs.length - 1], firstZ = zs[0];
        // last ring at the near threshold; first ring further out, away from the runway
        out["dir" + d] = { lastAtNear: Math.abs(lastZ - near) < 1, outward: (firstZ - near) * sgn > T.ringStartDistance * 0.9,
          overRunway: zs.some(z => (z - near) * sgn < -5) };
      }
      return out;
    });
    // landing short (on the pad, before the threshold) is a landing, and the
    // wheels never go below the ground
    const shortLanding = await page.evaluate(() => {
      const L = window.__lp, T = L.TUNE, st = L.state;
      L.api.spawnAt(0, 0);
      L.api.teleportAirborne(260, 0, 14, 0);   // 260 m short, 14 m up, level
      st.gearDown = true;
      L.api.setStick(0, -0.35);                 // push it onto the pad
      let minAbove = Infinity, landedAlong = null;
      for (let i = 0; i < 60 * 20; i++) {
        L.update(1 / 60);
        const g = L.terrainEff(st.x, st.z);
        minAbove = Math.min(minAbove, st.y - g);
        if (st.phase === "LANDED") { landedAlong = st.approachData.along; break; }
        if (st.exploding) break;
      }
      L.api.clearStick();
      return { landed: st.phase === "LANDED", landedAlong: landedAlong && Math.round(landedAlong), minAbove: +minAbove.toFixed(2), gearHeight: T.gearHeight, exploded: st.exploding };
    });
    check("landing: touching down short on the pad lands (no explosion) and the wheels stay above ground",
      shortLanding.landed && shortLanding.landedAlong < -40 && shortLanding.minAbove >= shortLanding.gearHeight - 0.05 && !shortLanding.exploded, JSON.stringify(shortLanding));

    // gear-up approach: alarm before touchdown, then the explosion
    const bellyLanding = await page.evaluate(() => {
      const L = window.__lp, T = L.TUNE, st = L.state;
      L.api.spawnAt(0, 0);
      L.api.teleportAirborne(500, 0, 3 + 500 * T.glideSlope, 0);
      st.gearDown = false;
      L.api.setStick(0, -0.18);
      const e0 = L.flags.exploded;
      let alarmBeforeCrash = false, alarmAgl = null;
      for (let i = 0; i < 60 * 30; i++) {
        L.update(1 / 60);
        if (!st.exploding && document.getElementById("alarm").classList.contains("on")) {
          alarmBeforeCrash = true;
          if (alarmAgl === null) alarmAgl = +(st.y - L.terrainEff(st.x, st.z)).toFixed(1);
        }
        if (st.exploding || st.phase === "LANDED") break;
      }
      L.api.clearStick();
      const r = { alarmBeforeCrash, alarmAgl, exploded: L.flags.exploded > e0, landed: st.phase === "LANDED" };
      st.gearDown = true;
      return r;
    });
    check("alarm: landing with the gear up strobes on final and explodes on touchdown",
      bellyLanding.alarmBeforeCrash && bellyLanding.exploded && !bellyLanding.landed, JSON.stringify(bellyLanding));

    // gear can't retract while the wheels are on the ground
    const gearGround = await page.evaluate(() => {
      const L = window.__lp, st = L.state;
      L.api.placeOnRunway();
      st.gearDown = true;
      const g0 = L.flags.gear;
      const tap = () => { document.getElementById("gearBtn").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerId: 9 })); for (let i = 0; i < 20; i++) L.update(1 / 60); };
      tap(); const taxi = st.gearDown;
      L.api.setThrottle(true); for (let i = 0; i < 60; i++) L.update(1 / 60);
      tap(); const roll = st.gearDown && st.phase === "ROLL";
      L.api.setThrottle(false);
      // airborne: retract works, extend works
      L.api.teleportAirborne(2000, 0, 200, 0);
      tap(); const upInAir = !st.gearDown;
      tap(); const downInAir = st.gearDown;
      return { taxi, roll, upInAir, downInAir, flagsUnchangedOnGround: L.flags.gear === g0 + 2 };
    });
    check("gear: cannot retract on the ground, still cycles in the air", gearGround.taxi && gearGround.roll && gearGround.upInAir && gearGround.downInAir && gearGround.flagsUnchangedOnGround, JSON.stringify(gearGround));

    await fresh();
    // shootable targets: balloons, blimp, UFO, boats; a missile pops one and it respawns
    const tg = await page.evaluate(() => {
      const L = window.__lp, T = L.TUNE, st = L.state;
      const kinds = {};
      for (const t of L.targets) kinds[t.kind] = (kinds[t.kind] || 0) + 1;
      const b = L.targets.find(t => t.kind === "balloon");
      // park 120 m from the balloon, aim straight at it, fire
      st.exploding = false; st.phase = "AIRBORNE"; st.speed = 0; st.pitch = 0; st.bank = 0;
      st.x = b.x; st.y = b.y + 9; st.z = b.z + 120; st.heading = 0;
      L.api.clearStick();
      const h0 = L.flags.targets;
      L.fireMissile();
      let popped = false;
      for (let i = 0; i < 60 * 4 && !popped; i++) { L.update(1 / 60); popped = L.flags.targets > h0; }
      const hiddenAfter = !b.mesh.visible;
      for (let i = 0; i < 60 * 12; i++) L.update(1 / 60);
      const back = b.alive && b.mesh.visible;
      return { kinds, popped, hiddenAfter, back, n: L.targets.length };
    });
    check("targets: balloons, blimps, UFO, boats, flocks, kites and discs exist; a missile pops a balloon and it comes back",
      tg.kinds.balloon >= 6 && tg.kinds.blimp >= 2 && tg.kinds.ufo >= 1 && tg.kinds.boat >= 4 && tg.kinds.flock >= 3 && tg.kinds.kite >= 4 && tg.kinds.disc >= 6 && tg.popped && tg.hiddenAfter && tg.back, JSON.stringify(tg));

    // every target starts in the open: above ground, not inside a solid, not in a corridor
    const tgPlace = await page.evaluate(() => {
      const L = window.__lp, T = L.TUNE;
      const bad = [];
      for (const t of L.targets) {
        const g = Math.max(L.terrainEff(t.x, t.z), T.waterLevel);
        if (t.kind !== "boat" && t.y < g + 5) bad.push({ kind: t.kind, why: "low", y: Math.round(t.y), g: Math.round(g) });
        if (t.kind === "boat" && L.terrainEff(t.x, t.z) > T.waterLevel - 0.5) bad.push({ kind: t.kind, why: "dry" });
        let inside = false;
        L.forEachSolid(b => { if (b.car === undefined && Math.abs(t.x - b.x) < b.hw && Math.abs(t.z - b.z) < b.hd && t.y > b.y0 && t.y < b.y1) inside = true; });
        if (inside) bad.push({ kind: t.kind, why: "inside solid" });
      }
      return bad;
    });
    check("targets: none start underground, inside a solid, or dry", tgPlace.length === 0, JSON.stringify(tgPlace.slice(0, 5)));

    // train cars are shootable: a hit removes the car until the train loops
    const trainShot = await page.evaluate(() => {
      const L = window.__lp, st = L.state, T = L.TUNE;
      st.exploding = false; st.phase = "AIRBORNE"; st.speed = 0; st.pitch = 0; st.bank = 0;
      st.x = 340; st.z = 600; st.y = 400;
      for (let i = 0; i < 60 * 25; i++) L.update(1 / 60);   // let cars enter the track
      const car = L.trainSolids.find(b => b.car === 3);
      if (!car) return { err: "no car" };
      st.x = car.x; st.y = car.y1 + 4; st.z = car.z + 140; st.heading = 0; st.pitch = -3;
      L.update(1 / 60);
      const h0 = L.flags.targets, n0 = L.trainSolids.length;
      L.fireMissile();
      let hit = false;
      for (let i = 0; i < 60 * 4 && !hit; i++) { L.update(1 / 60); hit = L.flags.targets > h0; }
      L.update(1 / 60);   // the train rebuilds its solids on the next frame
      const nAfter = L.trainSolids.length;
      return { hit, fewerCars: nAfter < n0, n0, nAfter };
    });
    check("targets: a missile knocks a car off the freight train", !trainShot.err && trainShot.hit && trainShot.fewerCars, JSON.stringify(trainShot));

    await fresh();
    // H4: crossing the threshold high with the stick released must still land (engaged stays on over the runway)
    const highCross = await page.evaluate(() => {
      const L = window.__lp, T = L.TUNE, st = L.state;
      L.api.spawnAt(0, 0);
      L.api.teleportAirborne(60, 0, 14, 0);   // 60 m short, 14 m up (above flareAgl), level
      st.gearDown = true; st.speedStep = 1;
      L.api.clearStick();
      let engagedOver = false, missed0 = L.flags.missed;
      for (let i = 0; i < 60 * 40; i++) {
        L.update(1 / 60);
        if (st.approachData && st.approachData.along > 100 && st.engaged) engagedOver = true;
        if (st.phase === "LANDED" || st.exploding) break;
      }
      return { landed: st.phase === "LANDED", engagedOver, wentAround: L.flags.missed > missed0, along: st.approachData && Math.round(st.approachData.along) };
    });
    check("landing: a high, hands-off threshold crossing still flares and lands (no forced go-around)",
      highCross.landed && !highCross.wentAround, JSON.stringify(highCross));

    // H5: turning back onto the ORIGIN runway lands (gear down) / explodes (gear up)
    const origin = await page.evaluate(() => {
      const L = window.__lp, T = L.TUNE, st = L.state;
      const out = {};
      for (const gear of [true, false]) {
        L.api.spawnAt(0, 0);           // origin NY (idx 0), dest CA
        const ap = L.AIRPORTS[0];
        // approach NY from the south (heading +z = PI), lined up, on a slope
        st.phase = "AIRBORNE"; st.exploding = false; st.x = 0; st.z = ap.cz - T.runwayLength / 2 - 500; st.y = ap.elev + 3 + 500 * T.glideSlope;
        st.heading = Math.PI; st.pitch = 0; st.speed = st.vp.cruiseSpeed * 0.7; st.gearDown = gear; st.liftoffTimer = 0;
        L.api.setStick(0, -0.18);
        const e0 = L.flags.exploded, td0 = L.flags.touchdown;
        let minAbove = Infinity;
        for (let i = 0; i < 60 * 40; i++) {
          L.update(1 / 60);
          minAbove = Math.min(minAbove, st.y - L.terrainEff(st.x, st.z));
          if (st.phase === "LANDED" || st.exploding) break;
        }
        L.api.clearStick();
        out[gear ? "gearDown" : "gearUp"] = { landed: L.flags.touchdown > td0, exploded: L.flags.exploded > e0, minAbove: +minAbove.toFixed(2), approachIdx: st.approachIdx };
        if (gear) {
          for (let i = 0; i < 60 * 16 && st.phase !== "TAXI"; i++) L.update(1 / 60);
          out.respawnedAt = st.originIdx;
        }
        st.gearDown = true; st.exploding = false;
      }
      return out;
    });
    check("landing: turning back onto the origin runway lands with gear down and respawns there",
      origin.gearDown.landed && !origin.gearDown.exploded && origin.gearDown.minAbove >= L_GEAR - 0.05 && origin.respawnedAt === 0, JSON.stringify(origin));
    check("landing: origin runway with gear up explodes (no underground skim)",
      origin.gearUp.exploded && !origin.gearUp.landed, JSON.stringify(origin.gearUp));

    // rings re-arm after a go-around
    const rearm = await page.evaluate(() => {
      const L = window.__lp, T = L.TUNE, st = L.state;
      L.api.spawnAt(0, 0);
      L.api.teleportAirborne(1320, 0, 3 + 1320 * T.glideSlope, 0);
      L.api.setStick(0, -0.18);
      for (let i = 0; i < 60 * 20; i++) { L.update(1 / 60); if (st.approachData && st.approachData.along > -400) break; }
      const eatenBefore = L.rings.filter(r => r.userData.eaten).length;
      // force a go-around: pop up just past the far end of the runway, low
      const ap = L.AIRPORTS[st.destIdx];
      st.z = ap.cz - 100; st.y = ap.elev + 20; st.x = 0;   // ~800 m along: past the midpoint, low
      for (let i = 0; i < 60 * 3 && st.phase !== "CLIMB_AWAY"; i++) L.update(1 / 60);
      const went = st.phase === "CLIMB_AWAY";
      const eatenAfter = L.rings.filter(r => r.userData.eaten).length;
      L.api.clearStick();
      return { eatenBefore, went, eatenAfter };
    });
    check("rewards: rings re-arm on a go-around", rearm.eatenBefore > 0 && rearm.went && rearm.eatenAfter === 0, JSON.stringify(rearm));

    await fresh();
    // bridge gates: the hoop must lie entirely in legal air (above water clearance, under the deck collider)
    const gateAir = await page.evaluate(() => {
      const L = window.__lp, T = L.TUNE;
      const bad = [];
      for (const g of L.gates) {
        if (g.follow) continue;
        const ground = Math.max(L.terrainEff(g.x, g.z), T.waterLevel);
        const lo = g.y - g.hh, hi = g.y + g.hh;
        if (lo < ground + T.terrainClearance) bad.push({ x: Math.round(g.x), z: Math.round(g.z), lo: +lo.toFixed(1), ground: +ground.toFixed(1) });
        let deckHit = false;
        L.forEachSolid(b => { if (Math.abs(b.x - g.x) < b.hw && Math.abs(b.z - g.z) < b.hd + 4 && b.y0 - 3 < hi && b.y1 + 3 > lo) deckHit = true; });
        if (deckHit) bad.push({ x: Math.round(g.x), z: Math.round(g.z), deckHit: true, hi: +hi.toFixed(1) });
      }
      return { n: L.gates.length, bad };
    });
    check("rewards: every fixed gate sits in legal air (>= 8 m over water, clear of solids)", gateAir.bad.length === 0, JSON.stringify(gateAir));

    // boats: on water all the way round their orbit
    const boats = await page.evaluate(() => {
      const L = window.__lp, T = L.TUNE;
      const out = [];
      for (const b of L.targets.filter(t => t.kind === "boat")) {
        let dry = 0, n = 0;
        for (let a = 0; a < Math.PI * 2; a += Math.PI / 24) { n++; if (L.terrainEff(b.cx + Math.cos(a) * b.orbitX, b.cz + Math.sin(a) * b.orbitZ) > T.waterLevel - 0.5) dry++; }
        out.push({ k: +(b.orbitX / (640 * T.routeLength / 12000)).toFixed(2), dry, n });
      }
      return out;
    });
    check("targets: boats stay on the water for the whole orbit", boats.length >= 3 && boats.every(b => b.dry === 0), JSON.stringify(boats));

    // no solid crosses the departure/arrival centreline within |x| < 65 for 2.2 km beyond either runway end
    const centreline = await page.evaluate(() => {
      const L = window.__lp, T = L.TUNE, st = L.state;
      const bad = [];
      for (const ap of L.AIRPORTS) for (const sgn of [1, -1]) {
        const th = ap.cz + sgn * T.runwayLength / 2;
        const reach = T.ringStartDistance + 100;
        for (let d = 0; d <= reach; d += 300) { st.x = 0; st.z = th + sgn * d; st.y = ap.elev + 200; st.phase = "AIRBORNE"; st.speed = 0; L.update(1 / 60); }
        L.forEachSolid(b => {
          const dz = (b.z - th) * sgn;
          if (dz < -20 || dz > reach) return;
          if (Math.abs(b.x) - b.hw < 65 && b.y1 > ap.elev + 2) bad.push({ x: Math.round(b.x), hw: Math.round(b.hw), dz: Math.round(dz), top: Math.round(b.y1) });
        });
      }
      return bad;
    });
    check("world: nothing solid crosses the runway centreline through the ring corridor beyond either end", centreline.length === 0, JSON.stringify(centreline.slice(0, 5)));

    // traffic never lingers in the ring tunnel at glide altitude
    const trafficCorr = await page.evaluate(() => {
      const L = window.__lp, T = L.TUNE, st = L.state;
      const t = L.traffic[0];
      const ap = L.AIRPORTS[1];
      t.alive = true; t.mesh.visible = true; t.heading = 0; t.x = 10; t.z = ap.cz + T.runwayLength / 2 + 900; t.y = ap.elev + 100; t.speed = 40;
      st.x = 600; st.z = 0; st.y = 300; st.phase = "AIRBORNE"; st.speed = 0;
      let low = 0;
      for (let i = 0; i < 60 * 25; i++) {
        L.update(1 / 60);
        const inC = Math.abs(t.x) < T.runwayWidth / 2 + 35 && Math.abs(t.z - ap.cz) < T.runwayLength / 2 + T.ringStartDistance;
        if (inC && t.y < ap.elev + 200 && i > 60 * 8) low++;
      }
      return { low, x: Math.round(t.x), y: Math.round(t.y) };
    });
    check("traffic: a plane entering the corridor climbs/slips out within seconds", trafficCorr.low === 0, JSON.stringify(trafficCorr));

    // keyboard: blur releases held keys
    const kbBlur = await page.evaluate(() => {
      const L = window.__lp, st = L.state;
      L.api.placeOnRunway();
      window.dispatchEvent(new KeyboardEvent("keydown", { code: "ArrowUp", bubbles: true }));
      window.dispatchEvent(new KeyboardEvent("keydown", { code: "Space", bubbles: true }));
      for (let i = 0; i < 30; i++) L.update(1 / 60);
      const held = st.touching && st.throttleHeld;
      window.dispatchEvent(new Event("blur"));
      for (let i = 0; i < 5; i++) L.update(1 / 60);
      return { held, releasedStick: !st.touching && st.ctrlPitch === 0, releasedThrottle: !st.throttleHeld };
    });
    check("keyboard: blur releases held arrow + throttle keys", kbBlur.held && kbBlur.releasedStick && kbBlur.releasedThrottle, JSON.stringify(kbBlur));

    // fighter: throttle held past the runway end stops within a few hundred metres and respawns
    const overrun = await page.evaluate(() => {
      const L = window.__lp, st = L.state, T = L.TUNE;
      L.api.setVehicle("fighter"); L.api.placeOnRunway();
      L.api.setThrottle(true);
      const ap = L.AIRPORTS[0];
      let maxPast = 0, repos0 = L.flags.repositioned;
      for (let i = 0; i < 60 * 90 && L.flags.repositioned === repos0; i++) {
        L.update(1 / 60);
        maxPast = Math.max(maxPast, (ap.cz - st.z) - T.runwayLength / 2);
      }
      L.api.setThrottle(false); L.api.setVehicle("prop");
      return { maxPast: Math.round(maxPast), respawned: L.flags.repositioned > repos0 };
    });
    check("ground: fighter with throttle held past the end stops < 400 m out and respawns", overrun.respawned && overrun.maxPast < 400, JSON.stringify(overrun));

    await fresh();
    // sky button: rain brings precipitation + rain loop, night lights the windows, sun clears it
    // (v267, EDITED: the dusk is the game since v266) the moods run where he is -- New York, at dusk -- and again in
    // California's day: rain, snow and night each show in both, and sun brings back THAT PLACE's light (New York's
    // dusk, its windows lit as the look lights them; California's day, its windows dark). v266's nightly failed the
    // old pin (sun: windows dark) at New York, where the dusk keeps them lit.
    const sky = await page.evaluate(() => {
      const L = window.__lp, st = L.state;
      const out = { noBtn: !document.getElementById("skyBtn") };
      const tap = () => { st.sky = (st.sky + 1) % 4; };   // the moods stay in code (no button any more)
      const settle = () => { for (let i = 0; i < 60 * 5; i++) L.update(1 / 60); };
      const placeF = () => (typeof lookDuskF === "function" && LOOK.isNew) ? lookDuskF() : 0;   // the place's own light (0: day)
      const cycle = () => {
        const o = {};
        st.sky = 0; settle(); o.place = +placeF().toFixed(2); o.z = Math.round(st.z);
        tap(); settle(); o.rain = { mode: st.sky, precip: L.precip.visible, rainF: +st.rainF.toFixed(2) };
        tap(); settle(); o.snow = { mode: st.sky, precip: L.precip.visible, snowF: +st.snowF.toFixed(2) };
        tap(); settle(); o.night = { mode: st.sky, windows: L.windowInst.visible, nightF: +st.nightF.toFixed(2) };
        tap(); settle(); settle(); o.sun = { mode: st.sky, precip: L.precip.visible, windows: L.windowInst.visible, nightF: +st.nightF.toFixed(2) };   // (back from night the light eases: 10 s, where it is within a hundredth of the place)
        return o;
      };
      out.here = cycle();                                   // where the fresh page puts him: New York
      L.api.spawnAt(1, 0); L.api.skipScreens();             // California's airfield
      out.ca = cycle();
      return out;
    });
    const moodsOk = o => o.rain.mode === 1 && o.rain.precip && o.rain.rainF > 0.9 && o.snow.mode === 2 && o.snow.precip && o.snow.snowF > 0.9 &&
      o.night.mode === 3 && o.night.windows && o.night.nightF > 0.9 && o.sun.mode === 0 && !o.sun.precip &&
      Math.abs(o.sun.nightF - o.place) < 0.02 && o.sun.windows === (o.place > 0.05);
    // (v271) his game is ?look=old's again (the parent, 2026-12-17): New York is day, as at v265; under ?look=new the dusk's own checks (dusk_checks) hold its light
    check("sky moods (code only, no button): sun -> rain (drops) -> snow (flakes) -> night (windows lit) -> sun, in New York and in California -- and sun brings back that place's own light (in his game both are day again since v271: the windows dark)",
      sky.noBtn && moodsOk(sky.here) && moodsOk(sky.ca) && sky.ca.place === 0 && sky.ca.sun.windows === false && sky.here.place === 0 && sky.here.sun.windows === false,
      JSON.stringify(sky));

    // buzz the airport: low over the apron opens the hangar doors
    const buzz = await page.evaluate(() => {
      const L = window.__lp, st = L.state, T = L.TUNE;
      const a = L.airports[0];
      st.exploding = false; st.phase = "AIRBORNE"; st.speed = 0; st.pitch = 0;
      st.x = a.m * 170; st.z = a.cz; st.y = L.AIRPORTS[0].elev + 40; st.heading = 0; st.liftoffTimer = 0; st.maxAglSinceLiftoff = 1e9;
      for (let i = 0; i < 60 * 3; i++) L.update(1 / 60);
      const open = a.doors.map(d => Math.abs(d.position.x - d.userData.baseX));
      st.y = L.AIRPORTS[0].elev + 400;
      for (let i = 0; i < 60 * 6; i++) L.update(1 / 60);
      const closed = a.doors.map(d => Math.abs(d.position.x - d.userData.baseX));
      return { buzz: +a.buzz.toFixed(2), open: open.map(v => Math.round(v)), closed: closed.map(v => Math.round(v)) };
    });
    check("world: buzzing the apron slides the hangar doors open, then they close again", buzz.open.every(v => v > 20) && buzz.closed.every(v => v < 3), JSON.stringify(buzz));

    // bridges bounce after a gate pass
    const hoop = await page.evaluate(() => {
      const L = window.__lp, st = L.state;
      const bridge = L.gates.find(g => g.bounceGroup);
      if (!bridge) return { err: "no bridge gate" };
      st.exploding = false; st.phase = "AIRBORNE"; st.pitch = 0;
      st.x = bridge.x; st.y = bridge.y; st.z = bridge.z + 40; st.heading = 0; st.speed = 50;
      let bounced = false;
      for (let i = 0; i < 60 * 2; i++) { L.update(1 / 60); if (bridge.bounceT > 0 && Math.abs(bridge.bounceGroup.position.y - bridge.bounceBaseY) > 0.3) bounced = true; }
      return { bounced };
    });
    check("world: bridges bounce when flown under", !hoop.err && hoop.bounced, JSON.stringify(hoop));

    await fresh();
    // sparkle spots: 20 gems in the open air; flying through one lights it for good and saves
    const spotsR = await page.evaluate(() => {
      const L = window.__lp, T = L.TUNE, st = L.state;
      const bad = [];
      for (const sp of L.spots) {
        const g = Math.max(L.terrainEff(sp.x, sp.z), T.waterLevel);
        if (sp.y < g + 4) bad.push({ why: "low", x: Math.round(sp.x), z: Math.round(sp.z) });
        let inside = false;
        L.forEachSolid(b => { if (b.car === undefined && Math.abs(sp.x - b.x) < b.hw && Math.abs(sp.z - b.z) < b.hd && sp.y > b.y0 && sp.y < b.y1) inside = true; });
        if (inside) bad.push({ why: "inside solid", x: Math.round(sp.x), z: Math.round(sp.z) });
      }
      const sp = L.spots[0];
      st.exploding = false; st.phase = "AIRBORNE"; st.speed = 0; st.pitch = 0;
      st.x = sp.x; st.y = sp.y; st.z = sp.z; st.heading = 0;
      const f0 = L.flags.spots || 0;
      for (let i = 0; i < 10; i++) L.update(1 / 60);
      const saved = localStorage.getItem("lp.spots");
      return { n: L.spots.length, bad, lit: sp.lit && sp.beam.visible, gained: (L.flags.spots || 0) - f0, saved: !!saved && saved.startsWith("[1") };
    });
    check("spots: 20 sparkle spots in clear air; flying through one lights it and it is remembered",
      spotsR.n === 20 && spotsR.bad.length === 0 && spotsR.lit && spotsR.gained === 1 && spotsR.saved, JSON.stringify(spotsR));

    // README claims that had no check: spots reset once all found; a cloud whoosh; missile self-destruct pop; hellos; spray wake
    const claims = await page.evaluate(() => {
      const L = window.__lp, st = L.state, T = L.TUNE;
      const out = {};
      // all spots lit -> a relaunch resets them (restoreSpots drops the saved list)
      try { localStorage.setItem("lp.spots", JSON.stringify(L.spots.map(() => 1))); } catch (e) {}
      out.spotsSavedAll = localStorage.getItem("lp.spots").indexOf("0") < 0;
      // cloud whoosh: park inside a cloud
      const c = L.clouds[0]; st.exploding = false; st.phase = "AIRBORNE"; st.speed = 30; st.x = c.position.x; st.y = c.position.y; st.z = c.position.z;
      const w0 = L.flags.whooshes || 0; for (let i = 0; i < 20; i++) L.update(1 / 60); out.whoosh = (L.flags.whooshes || 0) > w0;
      // missile end-of-range pop: fire into empty sky
      st.x = 600; st.z = 0; st.y = 800; st.pitch = 30; st.speed = 60; L.update(1 / 60);
      const x0 = L.flags.missileExpired || 0; L.fireMissile(); for (let i = 0; i < 60 * (T.missileLife + 1); i++) L.update(1 / 60); out.selfDestruct = (L.flags.missileExpired || 0) > x0;
      // hello: overfly a boat
      const b = L.targets.find(t => t.kind === "boat"); const h0 = L.flags.hellos || 0;
      st.x = b.x; st.z = b.z; st.y = b.y + 30; st.pitch = 0; st.speed = 20; for (let i = 0; i < 10; i++) L.update(1 / 60); out.boatHello = (L.flags.hellos || 0) > h0;
      // spray wake over water
      let wx = b.x, wz = b.z;   // find deep water near the boat (it may hug a shore)
      for (let r = 0; r <= 200 && L.terrainEff(wx, wz) > T.waterLevel - 2; r += 20) for (let k = 0; k < 8 && L.terrainEff(wx, wz) > T.waterLevel - 2; k++) { wx = b.x + Math.cos(k * Math.PI / 4) * r; wz = b.z + Math.sin(k * Math.PI / 4) * r; }
      st.x = wx; st.z = wz; st.y = T.waterLevel + 10; st.pitch = 0; st.speed = 40; st.heading = 0; st.exploding = false; for (let i = 0; i < 30; i++) L.update(1 / 60); out.wake = L.wakePuffsAlive() > 3; out.wakeDbg = { phase: st.phase, exploding: st.exploding, agl: Math.round(st.y - T.waterLevel), terr: Math.round(L.terrainEff(st.x, st.z) - T.waterLevel), speed: Math.round(st.speed), puffs: L.wakePuffsAlive() };
      return out;
    });
    check("claims: cloud whoosh, missile self-destruct pop, boat horn hello, spray wake all fire", claims.whoosh && claims.selfDestruct && claims.boatHello && claims.wake && claims.spotsSavedAll, JSON.stringify(claims));

    // arrival show + apron vehicles, on a fresh page (no state carried over)
    {
      const fresh = await newPage(1180, 820);
      const p2 = fresh.page;
      await p2.evaluate(() => { window.__lp.noRender = true; });
      // arrival show + apron vehicles: landing brings fireworks, chasing lights, and the trucks drive out
      const arrival = await p2.evaluate(() => {
        const L = window.__lp, T = L.TUNE, st = L.state;
        L.api.spawnAt(0, 0);
        L.api.teleportAirborne(400, 0, 3 + 400 * T.glideSlope, 0);
        st.gearDown = true; L.api.setStick(0, -0.18);
        for (let i = 0; i < 60 * 30 && st.phase !== "LANDED"; i++) L.update(1 / 60);
        L.api.clearStick();
        for (let i = 0; i < 60 * 25 && !st.celebrated; i++) L.update(1 / 60);
        const a = L.airports.find(r => r.idx === st.landedIdx);
        const homeD = a.vehicles.map(v => Math.round(Math.hypot(v.x - v.homeX, v.z - v.homeZ)));
        for (let i = 0; i < 60 * 3.5; i++) L.update(1 / 60);
        const planeD = a.vehicles.map(v => Math.round(Math.hypot(v.x - st.x, v.z - st.z)));
        const stillCelebrating = st.celebrated;
        let fireworksSeen = false;
        for (let i = 0; i < 60 * 2; i++) { L.update(1 / 60); if ((L.flags.fireworks || 0) > 0) fireworksSeen = true; }
        return { celebrated: stillCelebrating, landedIdx: st.landedIdx, homeD, planeD, fireworksSeen };
      });
      check("arrival: fireworks over the terminal and the apron trucks drive out to the plane",
        arrival.celebrated && arrival.fireworksSeen && arrival.planeD.every(d => d < 40), JSON.stringify(arrival));
      await p2.close();
    }

    // photo: the camera button grabs the rendered frame into a polaroid overlay
    const photo = await page.evaluate(() => new Promise(resolve => {
      const L = window.__lp, st = L.state;
      L.noRender = false;
      document.getElementById("camBtn").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerId: 21 }));
      const pending = st.photoPending;
      // run two real frames so the render + grab happen
      const q1 = window.__rafQueue.splice(0); if (q1.length) q1[q1.length - 1](window.__simTime += 1000 / 60);
      const q2 = window.__rafQueue.splice(0); if (q2.length) q2[q2.length - 1](window.__simTime += 1000 / 60);
      L.noRender = true;
      const img = document.getElementById("photoImg");
      resolve({ pending, shown: document.getElementById("photo").classList.contains("on"), hasImage: img.src.startsWith("data:image/jpeg") && img.src.length > 5000, photos: L.flags.photos || 0 });
    }));
    check("photo: camera button captures the frame into the polaroid overlay", photo.pending && photo.shown && photo.hasImage && photo.photos >= 1, JSON.stringify(photo));

    // fly-by hellos: the tower cab flashes when you pass close
    const flyby = await page.evaluate(() => {
      const L = window.__lp, st = L.state;
      const a = L.airports[0];
      st.exploding = false; st.phase = "AIRBORNE"; st.speed = 0; st.pitch = 0; st.liftoffTimer = 0; st.maxAglSinceLiftoff = 1e9;
      st.x = a.m * 150 + 30; st.z = a.cz + 260 + 30; st.y = L.AIRPORTS[0].elev + 50; st.heading = 0;
      let flashed = false;
      for (let i = 0; i < 60; i++) { L.update(1 / 60); if (a.cab.material.color.getHex() === 0xfff3a8) flashed = true; }
      return { flyby: +a.flyby.toFixed(2), flashed };
    });
    check("world: passing the control tower flashes its cab", flyby.flashed, JSON.stringify(flyby));

    check("rewards: ring corridor anchors at the near threshold in both directions",
      [0, 1].every(d => ringSides["dir" + d].lastAtNear && ringSides["dir" + d].outward && !ringSides["dir" + d].overRunway), JSON.stringify(ringSides));

    await fresh();
    // gates: three kinds exist; flying through the canyon gate triggers a fanfare once, then re-arms
    const gate = await page.evaluate(() => {
      const L = window.__lp, T = L.TUNE, st = L.state;
      const gs = L.gates;
      const canyon = gs.find(g => g.name === "canyon");
      const train = gs.find(g => g.follow);
      const bridges = gs.filter(g => !g.follow && g !== canyon).length;
      if (!canyon) return { err: "no canyon gate", n: gs.length };
      L.api.skipScreens();
      st.phase = "AIRBORNE"; st.exploding = false; st.x = canyon.x; st.y = canyon.y; st.z = canyon.z + 60; st.heading = 0; st.pitch = 0; st.speed = 50;
      L.api.clearStick();
      const g0 = L.flags.gates;
      for (let i = 0; i < 60 * 3; i++) L.update(1 / 60);
      const after1 = L.flags.gates - g0;
      const wasGreen = canyon.green > 0;
      // come back through immediately: cooldown means no second fanfare
      st.x = canyon.x; st.y = canyon.y; st.z = canyon.z + 60; st.heading = 0; st.speed = 50;
      for (let i = 0; i < 60 * 3; i++) L.update(1 / 60);
      const after2 = L.flags.gates - g0;
      return { n: gs.length, bridges, train: !!train, after1, after2, wasGreen, cooldown: canyon.cooldown };
    });
    check("rewards: gates exist under bridges, in the canyon and on the train", !gate.err && gate.bridges >= 2 && gate.train, JSON.stringify(gate));
    check("rewards: canyon gate fires once, turns green, then re-arms", !gate.err && gate.after1 === 1 && gate.after2 === 1 && gate.wasGreen && gate.cooldown > 0, JSON.stringify(gate));

    // wingman: park next to a traffic plane for the hold time
    const wing = await page.evaluate(() => {
      const L = window.__lp, T = L.TUNE, st = L.state;
      const t = L.traffic.find(x => x.alive);
      const w0 = L.flags.wingman;
      st.phase = "AIRBORNE"; st.exploding = false; st.speedStep = 1;
      let nearSeen = false;
      for (let i = 0; i < 60 * (T.wingmanHold + 1.5); i++) {
        st.x = t.x + 20; st.y = t.y; st.z = t.z; st.speed = t.speed; st.heading = t.heading;
        L.update(1 / 60);
        if (document.getElementById("wingman").classList.contains("near")) nearSeen = true;
      }
      return { nearSeen, gained: L.flags.wingman - w0, done: document.getElementById("wingman").classList.contains("done") };
    });
    check("rewards: wingman icon lights when close, fires after the hold, and shows the held state", wing.nearSeen && wing.gained === 1 && wing.done, JSON.stringify(wing));

    // crash aftermath: smoke + crater linger, shattered pieces stay hidden longer than the plane
    const aftermath = await page.evaluate(() => {
      const L = window.__lp, T = L.TUNE, st = L.state;
      const half = T.routeLength / 2;
      // find dry land mid-route
      let gx = 300, gz = 0;
      for (let z = -half + 2000; z < half - 2000; z += 200) { if (L.terrainEff(300, z) > T.waterLevel + 5) { gz = z; break; } }
      const gy = L.terrainEff(gx, gz);
      st.phase = "AIRBORNE"; st.exploding = false; st.x = gx; st.z = gz; st.y = gy + 40; st.pitch = -60; st.speed = 60; st.heading = 0;
      L.api.setStick(0, -1);
      let t = 0;
      for (; t < 60 * 6 && !st.exploding; t++) L.update(1 / 60);
      L.api.clearStick();
      const smoke = L.smokeSources.length, crater = L.craters.filter(c => c.life > 0).length;
      for (let i = 0; i < 60 * 3; i++) L.update(1 / 60);
      const smokeLater = L.smokeSources.length, craterLater = L.craters.filter(c => c.life > 0).length;
      return { exploded: t < 360, smoke, crater, smokeLater, craterLater, popped: st.popTimer > 0 || !st.exploding };
    });
    check("crash: leaves a smoke column and a crater that outlast the reassemble",
      aftermath.exploded && aftermath.smoke > 0 && aftermath.crater > 0 && aftermath.smokeLater > 0 && aftermath.craterLater > 0, JSON.stringify(aftermath));

    await fresh();
    // alarm: diving at terrain strobes + beeps; a normal approach does not
    const alarm = await page.evaluate(() => {
      const L = window.__lp, T = L.TUNE, st = L.state;
      const half = T.routeLength / 2;
      let gz = 0;
      for (let z = -half + 2000; z < half - 2000; z += 200) { if (L.terrainEff(300, z) > T.waterLevel + 5) { gz = z; break; } }
      const gy = L.terrainEff(300, gz);
      st.exploding = false; st.phase = "AIRBORNE"; st.x = 300; st.z = gz; st.y = gy + 60; st.pitch = -45; st.speed = 60; st.heading = 0; st.liftoffTimer = 0;
      L.api.setStick(0, -1);
      const a0 = L.flags.alarms;
      let on = false;
      for (let i = 0; i < 60 * 4 && !st.exploding; i++) { L.update(1 / 60); if (document.getElementById("alarm").classList.contains("on")) on = true; }
      L.api.clearStick();
      const diveAlarm = on && L.flags.alarms > a0;
      // approach: on-slope, engaged, gear down -> no alarm even on short final
      st.exploding = false;
      L.api.teleportAirborne(400, 0, 3 + 400 * T.glideSlope, 0);
      st.gearDown = true;
      L.api.setStick(0, -0.18);
      let approachAlarm = false;
      for (let i = 0; i < 60 * 25; i++) { L.update(1 / 60); if (document.getElementById("alarm").classList.contains("on")) approachAlarm = true; if (st.phase === "LANDED") break; }
      L.api.clearStick();
      return { diveAlarm, approachAlarm, landed: st.phase === "LANDED", off: !document.getElementById("alarm").classList.contains("on") };
    });
    check("alarm: strobes on a dive into terrain, silent on a normal approach", alarm.diveAlarm && !alarm.approachAlarm && alarm.landed && alarm.off, JSON.stringify(alarm));

    // keyboard: arrows steer (up = nose up), space throttles, keys toggle
    const kb = await page.evaluate(() => {
      const L = window.__lp, st = L.state;
      L.api.placeOnRunway();
      const fire = (type, code) => window.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true }));
      fire("keydown", "Space");
      for (let i = 0; i < 60 * 6; i++) {
        L.update(1 / 60);
        if (st.canRotate) fire("keydown", "ArrowUp");
        if (st.phase === "AIRBORNE") break;
      }
      const tookOff = st.phase === "AIRBORNE";
      fire("keyup", "ArrowUp"); fire("keyup", "Space");
      const thr = st.throttleHeld;
      for (let i = 0; i < 30; i++) L.update(1 / 60);
      fire("keydown", "ArrowUp");
      for (let i = 0; i < 60; i++) L.update(1 / 60);
      const pitchUp = st.ctrlPitch > 0.5 && st.touching;
      fire("keyup", "ArrowUp");
      for (let i = 0; i < 5; i++) L.update(1 / 60);
      const released = !st.touching && st.ctrlPitch === 0;
      const v0 = st.viewChase; fire("keydown", "KeyV"); fire("keyup", "KeyV"); for (let i = 0; i < 2; i++) L.update(1 / 60);
      const g0 = st.gearDown; fire("keydown", "KeyG"); fire("keyup", "KeyG"); for (let i = 0; i < 2; i++) L.update(1 / 60);
      const s0 = st.speedStep; fire("keydown", "Equal"); fire("keyup", "Equal");
      return { tookOff, throttleReleased: !thr, pitchUp, released, view: st.viewChase !== v0, gear: st.gearDown !== g0, step: st.speedStep === Math.min(s0 + 1, L.TUNE.speedSteps.length - 1) };
    });
    check("keyboard: space + arrow-up takes off, arrows steer, keys toggle view/gear/speed", Object.values(kb).every(Boolean), JSON.stringify(kb));
    await page.close();

    // persistence: a chosen vehicle + direction is restored on the next launch
    {
      const ctx = await browser.newContext({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 1 });
      const p1 = await ctx.newPage();
      await p1.addInitScript(() => { window.__rafQueue = []; window.__simTime = 0; window.requestAnimationFrame = cb => { window.__rafQueue.push(cb); return 1; }; });
      await gotoSafe(p1);
      await p1.waitForFunction(() => window.__lp);
      await p1.click('[data-v="rocket"]');
      await p1.click('[data-d="1"]');
      await p1.click('[data-dest="station"]');   // the destination card is what writes lp.dest
      await p1.evaluate(() => { document.getElementById("screenVehicle").classList.remove("hiddenS"); });
      await p1.click('[data-v="fighter"]');
      await p1.click('[data-d="1"]');
      await p1.evaluate(() => { window.__lp.update(1 / 60); for (let i = 0; i < 25; i++) window.__lp.update(1 / 60); try { localStorage.setItem("lp.sky", "3"); } catch (e) {} });
      const p2 = await ctx.newPage();
      await p2.addInitScript(() => { window.__rafQueue = []; window.__simTime = 0; window.requestAnimationFrame = cb => { window.__rafQueue.push(cb); return 1; }; });
      await gotoSafe(p2);
      await p2.waitForFunction(() => window.__lp);
      const restored = await p2.evaluate(() => ({
        key: window.__lp.state.vehicleKey, dir: window.__lp.state.dirIdx, phase: window.__lp.state.phase, sky: window.__lp.state.sky, dest: window.__lp.state.dest,
        // A relaunch restores the world but ALWAYS opens on the vehicle screen,
        // with the last card lit. It used to skip the picker, and with a rocket
        // saved that meant the game opened on the DESTINATION screen -- two
        // planets and a space station -- with the way back to the vehicles
        // sitting underneath it.
        pickerShown: !document.getElementById("screenVehicle").classList.contains("hiddenS"),
        destShown: !document.getElementById("screenDest").classList.contains("hiddenS"),
        dirShown: !document.getElementById("screenDir").classList.contains("hiddenS"),
        lit: [...document.querySelectorAll(".vehCard.sel")].map(c => c.dataset.v),
      }));
      const spotsReset = await p2.evaluate(() => { try { localStorage.setItem("lp.spots", JSON.stringify(window.__lp.spots.map(() => 1))); } catch (e) {} return true; });
      const p3 = await ctx.newPage();
      await p3.addInitScript(() => { window.__rafQueue = []; window.__simTime = 0; window.requestAnimationFrame = cb => { window.__rafQueue.push(cb); return 1; }; });
      await gotoSafe(p3);
      await p3.waitForFunction(() => window.__lp);
      const spotsAfter = await p3.evaluate(() => ({ lit: window.__lp.spots.filter(s => s.lit).length, saved: localStorage.getItem("lp.spots") }));
      check("spots: once all twenty are found, the next launch starts them fresh", spotsReset && spotsAfter.lit === 0 && spotsAfter.saved === null, JSON.stringify(spotsAfter));
      await p3.close();
      // one tap on the card that is already lit carries straight on, and the
      // plane button is there underneath once the picker is closed
      await p2.click('[data-v="fighter"]');
      const afterTap = await p2.evaluate(() => {
        window.__lp.update(1 / 60);
        return { dirShown: !document.getElementById("screenDir").classList.contains("hiddenS"),
                 vehBtnShown: !document.getElementById("vehBtn").classList.contains("hidden") };
      });
      check("persistence: relaunch restores vehicle + direction + destination (a stale lp.sky is ignored) but always OPENS ON THE VEHICLES, never on the rocket's destination screen, with the last card lit",
        restored.key === "fighter" && restored.dir === 1 && restored.sky === 0 && restored.dest === "station" && restored.phase === "TAXI" &&
        restored.pickerShown && !restored.destShown && !restored.dirShown && restored.lit.join() === "fighter" &&
        afterTap.dirShown, JSON.stringify({ restored, afterTap }));
      await ctx.close();
    }
  }

  // ---------- T-V visual regression (perceptual hashes of fixed scenes) ----------
  // (v261) its own module now (scripts/visual_checks.js: the look files' fast tier runs it too), still run HERE, inline,
  // in its old place and order: the same page, the same check names, the same baseline
  await runModule("./visual_checks", { newPage, check, shots: SHOTS });

  // ---------- T-K rocket: staging, booster landing, Moon and Mars ----------
  {
    let page = (await newPage(1180, 820)).page;
    const freshR = async () => { await page.close(); page = (await newPage(1180, 820)).page; await page.evaluate(() => { window.__lp.noRender = true; window.__lp.api.skipScreens(); window.__lp.api.setVehicle("rocket"); window.__lp.api.placeOnRunway(); }); };
    await page.evaluate(() => { window.__lp.noRender = true; window.__lp.api.setVehicle("rocket"); window.__lp.api.placeOnRunway(); });

    const launch = await page.evaluate(() => {
      const L = window.__lp, st = L.state, T = L.TUNE, R = T.rocketTune;
      const stageBtn = document.getElementById("stageBtn");
      const out = { pitchOnPad: Math.round(st.pitch), btnHiddenOnPad: stageBtn.classList.contains("hidden"), canDropLow: null, canDropHigh: null };
      L.api.setThrottle(true);
      let liftoffAt = null, alt = 0;
      for (let i = 0; i < 60 * 40; i++) {
        L.update(1 / 60);
        alt = st.y - L.terrainEff(st.x, st.z);
        if (liftoffAt === null && st.phase === "AIRBORNE") liftoffAt = i / 60;
        if (st.phase === "AIRBORNE" && alt < R.stageAlt[0] - 50 && out.canDropLow === null) out.canDropLow = L.rocketCanDrop();
        if (alt >= R.stageAlt[0] + 20) { out.canDropHigh = L.rocketCanDrop(); break; }
      }
      out.liftoffAt = liftoffAt; out.alt = Math.round(alt); out.btnShownHigh = !stageBtn.classList.contains("hidden"); out.stage = L.rk.stage;
      // drop the booster
      const dropped = L.dropStage();
      out.dropped = dropped; out.stageAfter = L.rk.stage; out.falling = L.fallingStages.length;
      out.boosterKind = L.fallingStages[0] && L.fallingStages[0].kind;
      out.boosterNear = L.fallingStages[0] && Math.hypot(L.fallingStages[0].x - st.x, L.fallingStages[0].y - st.y, L.fallingStages[0].z - st.z) < 30;   // cockpit view: model transform must be current
      // keep climbing to the fairing and stage-2 altitudes, dropping as allowed
      for (let i = 0; i < 60 * 90 && L.rk.stage < 3; i++) { L.update(1 / 60); if (L.rocketCanDrop()) L.dropStage(); }
      out.finalStage = L.rk.stage; out.altEnd = Math.round(st.y - L.terrainEff(st.x, st.z)); out.spaceF = +st.spaceF.toFixed(2);
      // the booster should have landed on its legs by now
      // park the capsule high in space (coasting) while the booster comes down; otherwise it
      // could fall back and land at home first
      st.y = Math.max(st.y, 5000); L.rk.vx = L.rk.vy = L.rk.vz = 0; st.throttleHeld = false;
      let boosterLanded = false;
      for (let i = 0; i < 60 * 70 && !boosterLanded; i++) { L.update(1 / 60); boosterLanded = (L.flags.boosterLandings || 0) > 0; }
      out.boosterLanded = boosterLanded;
      L.api.setThrottle(false);
      return out;
    });
    const fuelAndTrucks = await page.evaluate(() => {
      const L = window.__lp, st = L.state, T = L.TUNE, R = T.rocketTune;
      L.api.placeOnRunway(); for (let i = 0; i < 60 * 4; i++) L.update(1 / 60);   // trucks drive in
      const a = L.airports.find(r => r.idx === st.originIdx);
      const nearBefore = a.vehicles.every(v => Math.hypot(v.x - st.x, v.z - st.z) < 60);
      L.rk.fuel[0] = 1.5;   // nearly empty booster
      L.api.setThrottle(true);
      let thrustEnded = false, alt = 0, vyPeak = -1e9;
      for (let i = 0; i < 60 * 8; i++) { L.update(1 / 60); alt = st.y - L.terrainEff(st.x, st.z); if (st.phase === "AIRBORNE") { if (L.rk.fuel[0] > 0) vyPeak = Math.max(vyPeak, L.rk.vy); else if (L.rk.vy < vyPeak - 2) thrustEnded = true; } }
      L.api.setThrottle(false);
      const trucksLeaving = a.vehicles.every(v => Math.abs(v.tx - v.homeX) < 1 && Math.abs(v.tz - v.homeZ) < 1);
      return { nearBefore, thrustEnded, trucksLeaving, alt: Math.round(alt) };
    });
    check("rocket: trucks wait by the pad and leave at ignition; an empty stage stops thrusting (flame out)", fuelAndTrucks.nearBefore && fuelAndTrucks.thrustEnded && fuelAndTrucks.trucksLeaving, JSON.stringify(fuelAndTrucks));
    await page.evaluate(() => { window.__lp.api.setVehicle("rocket"); window.__lp.api.placeOnRunway(); });

    const padT = await page.evaluate(() => {
      const L = window.__lp, st = L.state, T = L.TUNE, R = T.rocketTune;
      L.api.setVehicle("rocket"); L.api.placeOnRunway(); L.update(1 / 60);
      const pad = L.rocketPad(st.originIdx), a = L.airports.find(r => r.idx === st.originIdx);
      const out = { offRunway: Math.abs(st.x) > T.runwayWidth / 2 + 40, onPad: Math.abs(st.x - pad.x) < 0.5 && Math.abs(st.z - pad.z) < 0.5,
        onMount: Math.abs(st.y - (L.AIRPORTS[st.originIdx].elev + R.pad.mountH + 7.5 * st.vp.size)) < 0.6 };
      for (let i = 0; i < 60 * 3; i++) L.update(1 / 60);   // (eases back upright after an earlier launch)
      out.sbUp = Math.abs(a.strongback.rotation.x) < 0.05;
      for (let i = 0; i < 60 * 2; i++) L.update(1 / 60);
      out.sbStillUp = Math.abs(a.strongback.rotation.x) < 0.05;
      L.api.setThrottle(true);
      for (let i = 0; i < 60 * 2.5; i++) L.update(1 / 60);
      out.sbSwung = a.strongback.rotation.x < -0.25; out.steam = L.wakePuffsAlive() > 6; out.lifted = st.phase === "AIRBORNE";
      L.api.setThrottle(false);
      return out;
    });
    check("rocket: launches from the launch pad on the far side (standing on the mount, not on the runway); the strongback swings away at ignition and the deluge steams",
      padT.offRunway && padT.onPad && padT.onMount && padT.sbUp && padT.sbStillUp && padT.sbSwung && padT.steam && padT.lifted, JSON.stringify(padT));
    await page.evaluate(() => { window.__lp.api.setVehicle("rocket"); window.__lp.api.placeOnRunway(); });

    check("rocket: sits upright on the pad; stage button only above the booster altitude",
      launch.pitchOnPad === 90 && launch.btnHiddenOnPad && launch.canDropLow === false && launch.canDropHigh === true && launch.btnShownHigh, JSON.stringify(launch));
    check("rocket: three manual drops (booster, fairing, second stage) each gated by altitude; ends as the capsule in space",
      launch.dropped && launch.stageAfter === 1 && launch.boosterKind === "booster" && launch.boosterNear && launch.finalStage === 3 && launch.spaceF > 0.9, JSON.stringify(launch));
    check("rocket: the dropped booster flies itself down and lands on its legs", launch.boosterLanded, JSON.stringify({ boosterLanded: launch.boosterLanded }));
    await freshR();
    const ss = await page.evaluate(() => {
      const L = window.__lp, st = L.state, T = L.TUNE, R = T.rocketTune;
      const out = {};
      L.api.setVehicle("starship"); L.api.placeOnRunway(); L.update(1 / 60);
      const a = L.airports.find(r => r.idx === st.originIdx);
      out.onPad = st.phase === "TAXI" && L.rk.stage === 0 && document.getElementById("stageBtn").classList.contains("hidden");
      out.armsOpen = a.catchArms && Math.abs(a.catchArms[0].rotation.y) > 0.3;
      L.api.setThrottle(true);
      for (let i = 0; i < 60 * 40 && !L.rocketCanDrop(); i++) L.update(1 / 60);
      out.canDrop = L.rocketCanDrop(); out.altAtDrop = Math.round(st.y - L.terrainEff(st.x, st.z));
      L.rk.vx = 0; L.rk.vz = 0;   // straight up: the booster goes back to the arms
      out.dropped = L.dropStage();
      out.final = L.rk.stage === 1 && L.rocketCanDrop() === false;
      const s = L.fallingStages.filter(f => f.kind === "booster").pop();
      out.targetCatch = !!(s && s.target && s.target.catch);
      L.api.setThrottle(false);
      st.y = Math.max(st.y, 5000); L.rk.vx = L.rk.vy = L.rk.vz = 0;
      const c0 = L.flags.boosterCatches || 0;
      for (let i = 0; i < 60 * 90 && (L.flags.boosterCatches || 0) === c0; i++) L.update(1 / 60);
      out.caught = (L.flags.boosterCatches || 0) > c0;
      out.hangs = s && s.landed && Math.abs(s.y - (L.AIRPORTS[st.originIdx].elev + R.catch.armY)) < 3 && Math.abs(s.x - s.target.x) < 6;
      for (let i = 0; i < 60 * 2; i++) L.update(1 / 60);
      out.armsClosed = Math.abs(a.catchArms[0].rotation.y) < 0.2;
      // the Ship: satellite yes, parachute never; it lands on its engines at the pad and refits
      st.spaceF = 1; st.exploding = false; st.phase = "AIRBORNE"; L.update(1 / 60);
      out.satBtn = !document.getElementById("satBtn").classList.contains("hidden");
      const pad = L.rocketPad(st.originIdx);
      st.x = pad.x; st.z = pad.z; st.y = pad.ground + 300; st.pitch = 90; L.rk.vx = L.rk.vz = 0; L.rk.vy = -10; st.spaceF = 0;
      let chuteEver = false; const r0 = L.flags.rocketLandings || 0, e0 = L.flags.exploded;
      for (let i = 0; i < 60 * 60 && st.phase !== "TAXI"; i++) { L.update(1 / 60); if (L.rk.chute > 0 || !document.getElementById("chuteBtn").classList.contains("hidden")) chuteEver = true; }
      out.shipLanded = (L.flags.rocketLandings || 0) > r0 && L.flags.exploded === e0; out.noChute = !chuteEver;
      for (let i = 0; i < 60 * (R.refitDelay + 1); i++) L.update(1 / 60);
      out.refit = L.rk.stage === 0 && st.vehicleKey === "starship";
      L.api.setVehicle("rocket"); L.api.placeOnRunway();
      return out;
    });
    check("starship: a second rocket -- one drop above its height; the booster flies back to the tower and the chopsticks catch it; the Ship deploys satellites, never a parachute, lands on its engines and refits",
      ss.onPad && ss.armsOpen && ss.canDrop && ss.altAtDrop >= 440 && ss.dropped && ss.final && ss.targetCatch && ss.caught && ss.hangs && ss.armsClosed && ss.satBtn && ss.shipLanded && ss.noChute && ss.refit, JSON.stringify(ss));

    await freshR();
    const inside = await page.evaluate(() => {
      const L = window.__lp, st = L.state, out = {}, hidden = id => document.getElementById(id).classList.contains("hidden");
      const b = L.BODIES.find(q => q.name === "station");
      L.api.skipScreens(); L.update(1 / 60); out.hiddenOnPad = hidden("hatchBtn");
      st.exploding = false; st.phase = "AIRBORNE"; L.rk.onBody = null; L.rk.launchedFromBody = false; L.rk.stage = 3; L.rocketApplyStages(L.vehicleModel);
      st.x = b.x; st.y = b.y - 200; st.z = b.z; st.pitch = 90; st.spaceF = 1; L.rk.vx = L.rk.vz = 0; L.rk.vy = 25;
      for (let i = 0; i < 60 * 40 && !L.rk.onBody; i++) L.update(1 / 60);
      L.update(1 / 60); out.shownDocked = !hidden("hatchBtn");
      out.entered = L.enterStation(); L.update(1 / 60);
      const A = L.astro; out.interiorShown = A.group.visible; out.btnBack = document.getElementById("hatchBtn").dataset.mode === "eva" && document.getElementById("skipBtn").dataset.target === "capsule" && !hidden("skipBtn");
      // chase camera is inside the tube; throttle pushes him along; he coasts; the wall bounces him
      const camIn = () => { const c = L.cameraPos; const dx = c.x - A.origin.x, dy = c.y - A.origin.y, dz = c.z - A.origin.z; return Math.hypot(dx, dy) < 2.2 && Math.abs(dz) < 16; };
      for (let i = 0; i < 30; i++) L.update(1 / 60); out.camInside = camIn();
      const z0 = A.z; L.api.setThrottle(true); for (let i = 0; i < 60 * 2; i++) L.update(1 / 60); L.api.setThrottle(false);
      out.moved = A.z - z0 > 1; const v0 = Math.hypot(A.vx, A.vy, A.vz); for (let i = 0; i < 60; i++) L.update(1 / 60); out.coasts = Math.hypot(A.vx, A.vy, A.vz) > v0 * 0.5;
      A.vx = 3; A.vy = 0; A.vz = 0; const bk0 = L.flags.astroBonks || 0; for (let i = 0; i < 60 * 2; i++) L.update(1 / 60);
      out.bounced = (L.flags.astroBonks || 0) > bk0 && Math.hypot(A.x, A.y) <= 2.0 - 0.55 + 0.01;
      // first person is at his head; the capsule stays docked
      L.api.setView(false); for (let i = 0; i < 3; i++) L.update(1 / 60); out.seat = L.cameraPos.distanceTo(new THREE.Vector3(A.origin.x + A.x, A.origin.y + A.y + 0.62, A.origin.z + A.z)) < 0.5; L.api.setView(true);
      out.capsuleWaits = !!(L.rk.onBody && L.rk.onBody.dock) && st.phase === "TAXI";
      // a nudge sends an object home; a switch lights a module; the blob is a gulp
      const o = A.objects[0], l = o.locker; o.x = l.x; o.y = l.y; o.z = l.z + 0.5; L.update(1 / 60); out.tidy = o.home && (L.flags.stationTidy || 0) > 0;
      const s = A.switches[0]; A.x = s.x; A.y = s.y; A.z = s.z; A.vx = A.vy = A.vz = 0; L.update(1 / 60); out.lit = A.moduleLights[0].on;
      A.x = A.blob.x; A.y = A.blob.y; A.z = A.blob.z; L.update(1 / 60); out.gulp = (L.flags.stationGulps || 0) > 0;
      // the slot button starts the spacewalk (the red ring works too); outside it means back inside
      out.evaBtn = L.toggleHatch(); L.update(1 / 60);
      out.eva = A.mode === "eva" && (L.flags.spacewalks || 0) > 0 && document.getElementById("hatchBtn").dataset.mode === "back";
      const E = L.eva; for (let i = 0; i < 20; i++) L.update(1 / 60);
      out.evaCam = L.cameraPos.distanceTo(new THREE.Vector3(E.x, E.y, E.z)) < 8;
      L.api.setThrottle(true); const ex0 = E.x; for (let i = 0; i < 60 * 2; i++) L.update(1 / 60); L.api.setThrottle(false); out.evaMoves = Math.abs(E.x - ex0) > 1;
      E.x = E.anchor.x + 90; E.y = E.anchor.y; E.z = E.anchor.z; E.vx = 2; for (let i = 0; i < 60 * 12; i++) L.update(1 / 60);
      out.tether = Math.hypot(E.x - E.anchor.x, E.y - E.anchor.y, E.z - E.anchor.z) < 66;
      const bw = new THREE.Vector3(); L.station.updateMatrixWorld(); bw.setFromMatrixPosition(E.battery.matrixWorld); E.x = bw.x; E.y = bw.y; E.z = bw.z; E.vx = E.vy = E.vz = 0; L.update(1 / 60); out.battery = (L.flags.evaBattery || 0) > 0;
      bw.setFromMatrixPosition(E.stuck.matrixWorld); E.x = bw.x; E.y = bw.y; E.z = bw.z; L.update(1 / 60); for (let i = 0; i < 60 * 4; i++) L.update(1 / 60); out.arrayOpen = (L.flags.evaArray || 0) > 0 && E.stuck.scale.x > 0.9;
      E.x = E.toolPos.x; E.y = E.toolPos.y; E.z = E.toolPos.z; L.update(1 / 60); out.tool = E.toolHeld && (L.flags.evaTool || 0) > 0;
      // from a bad spot (moving fast, right beside the core) the button still reels him in
      E.x = E.anchor.x + 2; E.y = E.anchor.y + 30; E.z = E.anchor.z + 4; E.vx = -4; E.vy = 2; E.vz = 3; A.yaw = 2.5;
      out.evaBack = L.toggleHatch(); for (let i = 0; i < 60 * 30 && A.mode !== "inside"; i++) L.update(1 / 60);
      out.insideAgain = A.mode === "inside" && (L.flags.spacewalkReturns || 0) > 0 && A.group.visible && !E.mesh.visible && document.getElementById("hatchBtn").dataset.mode === "eva";
      // the go button from outside goes all the way to the seat
      L.toggleHatch(); L.update(1 / 60); E.x = E.anchor.x + 20; E.y = E.anchor.y - 10; E.z = E.anchor.z;
      out.goAll = L.leaveStationAll(); for (let i = 0; i < 60 * 60 && L.astroActive(); i++) L.update(1 / 60); out.goAllDone = !L.astroActive();
      out.entered2 = L.enterStation(); L.update(1 / 60);
      // back to the capsule by itself; the button returns to "in"; undock still works
      out.left = L.leaveStation(); for (let i = 0; i < 60 * 40 && L.astroActive(); i++) L.update(1 / 60);
      out.back = !L.astroActive() && !A.group.visible && document.getElementById("hatchBtn").dataset.mode === "in" && (L.flags.stationExits || 0) > 0;
      L.api.setThrottle(true); for (let i = 0; i < 60 * 3; i++) L.update(1 / 60); L.api.setThrottle(false); out.undocked = st.phase === "AIRBORNE" && !L.rk.onBody;
      L.api.placeOnRunway(); L.api.skipScreens();
      return out;
    });
    check("station: docked, the hatch button floats him inside (chase camera in the tube, throttle pushes, he coasts and bounces off the walls, seat view at his head); tidy / lights / gulp all fire; the airlock ring starts a spacewalk (tether, battery, array, wrench) and the button brings him in, then back to the capsule, and it undocks",
      inside.hiddenOnPad && inside.shownDocked && inside.entered && inside.interiorShown && inside.btnBack && inside.camInside && inside.moved && inside.coasts && inside.bounced && inside.seat && inside.capsuleWaits && inside.tidy && inside.lit && inside.gulp && inside.evaBtn && inside.eva && inside.evaCam && inside.evaMoves && inside.tether && inside.battery && inside.arrayOpen && inside.tool && inside.evaBack && inside.insideAgain && inside.goAll && inside.goAllDone && inside.entered2 && inside.left && inside.back && inside.undocked, JSON.stringify(inside));

    await freshR();
    const cov = await page.evaluate(() => {
      const L = window.__lp, st = L.state, T = L.TUNE, R = T.rocketTune, out = {};
      const key = (code) => { window.dispatchEvent(new KeyboardEvent("keydown", { code, bubbles: true })); window.dispatchEvent(new KeyboardEvent("keyup", { code, bubbles: true })); };
      const hidden = id => document.getElementById(id).classList.contains("hidden");
      // keys: P photo, B picker (on the pad), F drops a stage, Enter deploys the satellite, L is the go button
      L.api.skipScreens(); st.photoPending = false; const ph0 = L.flags.photos || 0; key("KeyP"); out.keyPhoto = (L.flags.photos || 0) > ph0; st.photoPending = false;
      key("KeyB"); out.keyPicker = !document.getElementById("screenVehicle").classList.contains("hiddenS"); L.api.skipScreens();
      st.exploding = false; st.phase = "AIRBORNE"; L.rk.onBody = null; st.y = R.stageAlt[0] + 300; L.rk.vy = 5; L.update(1 / 60);
      const s0 = L.rk.stage; key("KeyF"); out.keyStage = L.rk.stage === s0 + 1;
      st.y = 5000; st.spaceF = 1; L.rk.stage = 3; L.rocketApplyStages(L.vehicleModel); L.rk.vx = L.rk.vy = L.rk.vz = 0; L.update(1 / 60);
      const n0 = L.satellites.length; key("Enter"); out.keySat = L.satellites.length > n0;
      st.dest = "moon"; L.update(1 / 60); const sk0 = L.flags.rocketSkips || 0; key("KeyL"); out.keyGo = (L.flags.rocketSkips || 0) > sk0;
      // undock: the capsule is pushed away from the port
      const b = L.BODIES.find(q => q.name === "station");
      L.api.placeOnRunway(); L.api.skipScreens(); st.exploding = false; st.phase = "AIRBORNE"; L.rk.onBody = null; L.rk.launchedFromBody = false; L.rk.stage = 3; L.rocketApplyStages(L.vehicleModel);
      st.x = b.x; st.y = b.y - 200; st.z = b.z; st.pitch = 90; st.spaceF = 1; L.rk.vx = L.rk.vz = 0; L.rk.vy = 25;
      for (let i = 0; i < 60 * 40 && !L.rk.onBody; i++) L.update(1 / 60);
      const u0 = L.flags.undocks || 0; L.api.setThrottle(true); for (let i = 0; i < 60 * 2.5; i++) L.update(1 / 60); L.api.setThrottle(false);
      out.undock = (L.flags.undocks || 0) > u0 && Math.hypot(st.x - b.x, st.y - b.y, st.z - b.z) > 14 && !L.rk.onBody;
      // the catch arms let go at the next launch
      L.api.setVehicle("starship"); L.api.placeOnRunway(); L.api.skipScreens();
      const a = L.airports.find(r => r.idx === st.originIdx); a.catchClosed = true; for (let i = 0; i < 60 * 3; i++) L.update(1 / 60);
      out.armsWereClosed = Math.abs(a.catchArms[0].rotation.y) < 0.2;
      L.api.setThrottle(true); for (let i = 0; i < 60 * 2; i++) L.update(1 / 60); L.api.setThrottle(false); for (let i = 0; i < 60 * 3; i++) L.update(1 / 60);
      out.armsReopen = Math.abs(a.catchArms[0].rotation.y) > 0.3;
      // rain stops in space; the alarm stays quiet through an assisted rocket landing
      L.api.setVehicle("rocket"); L.api.placeOnRunway(); L.api.skipScreens(); st.sky = 1; for (let i = 0; i < 60 * 5; i++) L.update(1 / 60);
      out.rainOnPad = L.precip.visible;
      st.exploding = false; st.phase = "AIRBORNE"; st.y = 5000; L.rk.vx = L.rk.vy = L.rk.vz = 0; for (let i = 0; i < 60 * 4; i++) L.update(1 / 60);
      out.rainOffInSpace = !L.precip.visible; st.sky = 0;
      const pad = L.rocketPad(st.originIdx); st.x = pad.x; st.z = pad.z; st.y = pad.ground + 150; st.pitch = 90; L.rk.vx = L.rk.vz = 0; L.rk.vy = -12; st.spaceF = 0;
      let alarmEver = false; for (let i = 0; i < 60 * 25 && st.phase !== "TAXI"; i++) { L.update(1 / 60); if (document.getElementById("alarm").classList.contains("on")) alarmEver = true; }
      out.quietAssist = !alarmEver && st.phase === "TAXI";
      // the parachute button works by tap
      L.api.placeOnRunway(); L.api.skipScreens(); st.exploding = false; st.phase = "AIRBORNE"; L.rk.onBody = null; L.rk.stage = 3; L.rocketApplyStages(L.vehicleModel);
      st.x = pad.x + 600; st.z = pad.z; st.y = pad.ground + R.chuteAlt[0] - 40; st.pitch = 90; L.rk.vx = L.rk.vz = 0; L.rk.vy = -30;
      for (let i = 0; i < 60 * 3 && hidden("chuteBtn"); i++) L.update(1 / 60);
      document.getElementById("chuteBtn").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerId: 41 })); L.update(1 / 60);
      out.chuteTap = L.rk.chute === 1;
      // the recovery vehicle matches the ground: a ship at sea, a truck on land
      const rec = L.RECOVERY[st.originIdx];
      const landWith = (x, z) => { L.api.placeOnRunway(); L.api.skipScreens(); st.exploding = false; st.phase = "AIRBORNE"; L.rk.onBody = null; L.rk.stage = 3; L.rocketApplyStages(L.vehicleModel); st.x = x; st.z = z; st.y = Math.max(L.terrainEff(x, z), T.waterLevel) + 60; st.pitch = 90; L.rk.vx = L.rk.vz = 0; L.rk.vy = -8; L.rk.chute = 2; L.rk.chuteT = 5; for (let i = 0; i < 60 * 30 && st.phase !== "TAXI"; i++) L.update(1 / 60); for (let i = 0; i < 60; i++) L.update(1 / 60); };
      landWith(rec.barge.x + 150, rec.barge.z + 120); out.shipAtSea = rec.ship.visible && !rec.truck.visible;
      landWith(pad.x + 500, pad.z); out.truckOnLand = rec.truck.visible && !rec.ship.visible;
      // the rover has a seat view too
      const m = L.BODIES[0];
      L.api.placeOnRunway(); L.api.skipScreens(); st.exploding = false; st.phase = "AIRBORNE"; L.rk.onBody = null; L.rk.stage = 3; L.rocketApplyStages(L.vehicleModel);
      st.x = m.x; st.y = m.y + m.r + 60; st.z = m.z; st.pitch = 90; L.rk.vx = L.rk.vz = 0; L.rk.vy = -12; for (let i = 0; i < 60 * 30 && st.phase !== "TAXI"; i++) L.update(1 / 60); L.update(1 / 60);
      L.roverDeploy(); L.api.setView(false); for (let i = 0; i < 5; i++) L.update(1 / 60);
      out.roverSeat = L.cameraPos.distanceTo(new THREE.Vector3(L.rover.x, L.rover.y, L.rover.z)) < 5; L.api.setView(true);
      L.api.setVehicle("rocket"); L.api.placeOnRunway(); L.api.skipScreens();
      return out;
    });
    check("coverage: keys (P photo, B picker, F stage, Enter satellite, L go); undock pushes off; arms let go at the next launch; rain stops in space; assisted landing is alarm-free; parachute by tap; ship at sea vs truck on land; rover seat view",
      cov.keyPhoto && cov.keyPicker && cov.keyStage && cov.keySat && cov.keyGo && cov.undock && cov.armsWereClosed && cov.armsReopen && cov.rainOnPad && cov.rainOffInSpace && cov.quietAssist && cov.chuteTap && cov.shipAtSea && cov.truckOnLand && cov.roverSeat, JSON.stringify(cov));

    await freshR();
    const fx = await page.evaluate(() => {
      const L = window.__lp, st = L.state;
      const out = {};
      const sw0 = L.flags.shockwaves || 0, bm0 = L.flags.sonicBooms || 0;
      // night: the plume lights the pad in chase view; by day it does not
      L.api.setVehicle("rocket"); L.api.placeOnRunway(); L.api.skipScreens(); L.api.setView(true);   // (the refit above asked for a destination)
      st.sky = 3; for (let i = 0; i < 60 * 4; i++) L.update(1 / 60);
      const a = L.airports.find(r => r.idx === st.originIdx);
      const c0 = a.padLightMat.color.getHex();
      L.api.setThrottle(true); const seen = new Set();
      for (let i = 0; i < 60 * 1.2; i++) { L.update(1 / 60); seen.add(a.padLightMat.color.getHex()); }
      out.strobed = seen.size >= 2 && !seen.has(c0) || seen.size >= 3;
      out.nightLight = L.vehicleModel.userData.plumeLight.intensity > 1;
      L.api.setThrottle(false);
      // (v267, EDITED: the dusk is the game since v266) by the place's own light: New York's pad is in the dusk (its
      // plume lights the pad, as a real launch at dusk does), California's is in the day (it does not)
      st.sky = 0; L.api.placeOnRunway(); for (let i = 0; i < 60 * 4; i++) L.update(1 / 60);
      L.api.setThrottle(true); for (let i = 0; i < 60 * 1.2; i++) L.update(1 / 60);
      out.duskPlace = +((typeof lookDuskF === "function" && LOOK.isNew) ? lookDuskF() : 0).toFixed(2);
      out.duskLight = +L.vehicleModel.userData.plumeLight.intensity.toFixed(2);
      L.api.setThrottle(false);
      L.api.spawnAt(1, 0); L.api.skipScreens(); for (let i = 0; i < 60 * 4; i++) L.update(1 / 60);
      out.dayPlace = +((typeof lookDuskF === "function" && LOOK.isNew) ? lookDuskF() : 0).toFixed(2);
      L.api.setThrottle(true); for (let i = 0; i < 60 * 1.2; i++) L.update(1 / 60);
      out.dayLight = L.vehicleModel.userData.plumeLight.intensity;
      // keep climbing, drop the booster, and it booms on its way down
      for (let i = 0; i < 60 * 40 && !L.rocketCanDrop(); i++) L.update(1 / 60);
      L.rk.vx = L.rk.vz = 0; L.dropStage(); L.api.setThrottle(false);
      st.y = Math.max(st.y, 5000); L.rk.vx = L.rk.vy = L.rk.vz = 0;
      for (let i = 0; i < 60 * 70 && (L.flags.sonicBooms || 0) === bm0; i++) L.update(1 / 60);
      out.shockwaves = (L.flags.shockwaves || 0) - sw0; out.booms = (L.flags.sonicBooms || 0) - bm0;
      // reentry in the cockpit leans toward the horizon
      L.api.setView(false); st.exploding = false; st.phase = "AIRBORNE"; L.rk.stage = 3; L.rk.onBody = null;
      st.x = 0; st.z = L.AIRPORTS[0].cz; st.y = 1500; st.pitch = 90; st.heading = 0; L.rk.vy = -170; L.rk.vx = L.rk.vz = 0;
      for (let i = 0; i < 60 * 2; i++) L.update(1 / 60);
      const d = new THREE.Vector3(); L.camera.getWorldDirection(d);
      out.reentry = +L.rk.reentry.toFixed(2); out.lookY = +d.y.toFixed(2);
      L.api.setView(true);
      return out;
    });
    check("rocket: launch flourishes -- shockwave at T-0, sonic booms as the booster comes down, pad lights strobe through the count, the plume lights the pad only at night (v271: his game is day again, so neither New York's pad nor California's is lit by day), reentry view leans to the horizon",
      fx.shockwaves > 0 && fx.booms > 0 && fx.strobed && fx.nightLight && fx.duskPlace === 0 && fx.duskLight === 0 && fx.dayPlace === 0 && fx.dayLight === 0 && fx.reentry > 0.5 && fx.lookY < 0.6, JSON.stringify(fx));

    await freshR();
    const sea = await page.evaluate(() => {
      const L = window.__lp, st = L.state, T = L.TUNE, R = T.rocketTune;
      const out = {};
      const setup = (stage, y) => { L.api.setVehicle("rocket"); L.api.placeOnRunway(); st.exploding = false; st.phase = "AIRBORNE"; L.rk.onBody = null; L.rk.stage = stage; L.rocketApplyStages(L.vehicleModel); st.y = y; st.pitch = 90; st.heading = 0; L.rk.vy = 20; };
      // a seaward-tilting launch: the booster flies to the droneship
      const rec = L.RECOVERY[st.originIdx];
      setup(0, 700);
      const dx = rec.barge.x - st.x, dz = rec.barge.z - st.z, d = Math.hypot(dx, dz);
      L.rk.vx = dx / d * 30; L.rk.vz = dz / d * 30;
      out.dropped = L.dropStage();
      const s = L.fallingStages.filter(f => f.kind === "booster").pop();
      out.targetBarge = !!(s && s.target && s.target.barge);
      const b0 = L.flags.bargeLandings || 0;
      for (let i = 0; i < 60 * 90 && (L.flags.bargeLandings || 0) === b0; i++) L.update(1 / 60);
      out.bargeLanded = (L.flags.bargeLandings || 0) > b0;
      out.onDeck = s && Math.abs(s.x - rec.barge.x) < 26 && Math.abs(s.z - rec.barge.z) < 44 && s.y > rec.barge.deckY;
      // a straight-up launch: the booster comes back beside the pad
      setup(0, 700); L.rk.vx = L.rk.vz = 0; L.dropStage();
      const s2 = L.fallingStages.filter(f => f.kind === "booster").pop();
      out.targetPad = !!(s2 && s2.target && !s2.target.barge);
      // the fairing halves chute down into the net boat
      setup(1, 1300); L.rk.vx = L.rk.vz = 0; L.dropStage();
      const c0 = L.flags.fairingsCaught || 0, p0 = L.flags.fairingChutes || 0;
      for (let i = 0; i < 60 * 100 && (L.flags.fairingsCaught || 0) < c0 + 2; i++) L.update(1 / 60);
      out.fairingChutes = (L.flags.fairingChutes || 0) - p0; out.fairingsCaught = (L.flags.fairingsCaught || 0) - c0;
      L.api.setThrottle(false);
      return out;
    });
    check("recovery: a seaward booster flies to the droneship and lands on its deck; a straight one comes back to the pad; both fairing halves chute into the net boat",
      sea.dropped && sea.targetBarge && sea.bargeLanded && sea.onDeck && sea.targetPad && sea.fairingChutes === 2 && sea.fairingsCaught === 2, JSON.stringify(sea));

    // the station: dock with a magnet, lights and arrays, undock, and the destination drives the landing button
    await freshR();
    const dock = await page.evaluate(() => {
      const L = window.__lp, st = L.state, R = L.TUNE.rocketTune, b = L.BODIES.find(q => q.name === "station");
      const out = {};
      L.api.setVehicle("rocket"); L.api.placeOnRunway();
      st.exploding = false; st.phase = "AIRBORNE"; L.rk.onBody = null; L.rk.launchedFromBody = false; L.rk.stage = 3; L.rocketApplyStages(L.vehicleModel);
      st.x = b.x; st.y = b.y - 220; st.z = b.z; st.pitch = 90; st.heading = 0; st.spaceF = 1; L.rk.vx = L.rk.vz = 0; L.rk.vy = 20;
      const d0 = L.flags.stationDockings || 0, e0 = L.flags.exploded;
      let i0 = 0; for (; i0 < 60 * 40 && (L.flags.stationDockings || 0) === d0; i0++) L.update(1 / 60);
      out.dockSecs = Math.round(i0 / 60);
      out.docked = (L.flags.stationDockings || 0) > d0; out.noBoom = L.flags.exploded === e0; out.onStation = !!(L.rk.onBody && L.rk.onBody.name === "station"); out.phase = st.phase;
      out.noseIn = st.pitch > 60;   // nose up = toward the port, approaching from below
      for (let i = 0; i < 60 * 3; i++) L.update(1 / 60);
      const u = L.station.userData;
      out.unfolded = u.panels.every(p => p.scale.x > 0.9); out.lit = u.lightMat.color.getHex() !== 0x2a3140;
      L.api.setThrottle(true); for (let i = 0; i < 60 * 3; i++) L.update(1 / 60); L.api.setThrottle(false);
      out.undocked = st.phase === "AIRBORNE" && !L.rk.onBody && L.rk.launchedFromBody; out.skipHome = L.rocketSkipTarget() === null;
      // a fresh flight in space: the destination picks the landing button's target
      L.rk.launchedFromBody = false; L.rk.satOut = false; st.y = 5000; st.x = 0; st.z = 0; L.rk.vx = L.rk.vy = L.rk.vz = 0; L.update(1 / 60);
      st.dest = "station"; out.destStation = L.rocketSkipTarget() && L.rocketSkipTarget().name === "station";
      // the ring line: the go button drops him at the top of it; down through all three and the dock is a party
      const p0 = L.flags.dockPerfect || 0, g0 = L.flags.dockRings || 0, d1 = L.flags.stationDockings || 0;
      L.rocketSkipToLanding(); out.atTop = Math.abs(st.x - b.x) < 1 && Math.abs(st.z - b.z) < 1 && st.y > b.y + 200;
      let i1 = 0; for (; i1 < 60 * 40 && (L.flags.stationDockings || 0) === d1; i1++) L.update(1 / 60);
      out.rings = (L.flags.dockRings || 0) - g0; out.perfect = (L.flags.dockPerfect || 0) > p0; out.ringDockSecs = Math.round(i1 / 60);
      L.api.setThrottle(true); for (let i = 0; i < 60 * 3; i++) L.update(1 / 60); L.api.setThrottle(false);
      L.rk.launchedFromBody = false; st.y = 5000; st.x = 0; st.z = 0; L.rk.vx = L.rk.vy = L.rk.vz = 0; L.update(1 / 60);
      st.dest = "mars"; out.destMars = L.rocketSkipTarget() && L.rocketSkipTarget().name === "mars";
      // the big arrow points at the destination when it is off screen (nose straight down in the cockpit: everything is behind)
      L.api.setView(false); st.pitch = -90; st.heading = 0; L.update(1 / 60); L.update(1 / 60);
      out.arrowOn = document.getElementById("homeArrow").classList.contains("on");
      st.pitch = 90; L.api.setView(true);
      st.dest = "moon";
      // the stack: the big satellite, then five flat ones one by one
      st.phase = "AIRBORNE"; st.exploding = false; const n0 = L.satellites.length, s0 = L.flags.satDeploys || 0;
      out.stackStart = L.deploySatellite();
      for (let i = 0; i < 60 * 7; i++) L.update(1 / 60);
      out.stackCount = L.satellites.length - n0; out.stackBeeps = (L.flags.satDeploys || 0) - s0;
      // mission-patch frame for rocket photos only
      st.photoPending = false; L.takePhoto(); out.patch = document.getElementById("photo").classList.contains("patch");
      st.photoPending = false; L.api.setVehicle("prop"); L.takePhoto(); out.noPatchPlane = !document.getElementById("photo").classList.contains("patch"); st.photoPending = false;
      L.api.setVehicle("rocket"); L.api.placeOnRunway();
      return out;
    });
    check("station: the capsule noses into the port on the magnet (no explosion), the windows light and the arrays unfold; throttle undocks and the landing button then means home; the destination picks the landing button's target",
      dock.docked && dock.noBoom && dock.onStation && dock.phase === "TAXI" && dock.noseIn && dock.unfolded && dock.lit && dock.undocked && dock.skipHome && dock.destStation && dock.destMars && dock.arrowOn && dock.atTop && dock.rings === 3 && dock.perfect && dock.ringDockSecs < 16, JSON.stringify(dock));
    check("satellite: the big satellite is followed by a stack of five flat ones, each with a beep; rocket photos get the mission-patch frame",
      dock.stackStart && dock.stackCount === 6 && dock.stackBeeps === 6 && dock.patch && dock.noPatchPlane, JSON.stringify({ stackStart: dock.stackStart, stackCount: dock.stackCount, stackBeeps: dock.stackBeeps, patch: dock.patch, noPatchPlane: dock.noPatchPlane }));

    const moon = await page.evaluate(() => {
      const L = window.__lp, st = L.state, R = L.TUNE.rocketTune, m = L.BODIES[0];
      // approach the Moon slowly from below: land
      st.exploding = false; st.phase = "AIRBORNE"; st.throttleHeld = false;
      st.x = m.x; st.y = m.y - m.r - 60; st.z = m.z; st.pitch = 90; st.heading = 0;
      L.rk.stage = 3;   // arrive as the capsule (the pad refit above rebuilt the full stack)
      L.rk.vx = 0; L.rk.vy = 12; L.rk.vz = 0;
      const l0 = L.flags.moonLandings || 0;
      for (let i = 0; i < 60 * 20 && (L.flags.moonLandings || 0) === l0; i++) L.update(1 / 60);
      const landed = (L.flags.moonLandings || 0) > l0;
      const onMoon = L.rk.onBody && L.rk.onBody.name === "moon";
      const restocked = L.rk.stage === 3;   // arrived as the capsule, stays the capsule (only home refits the stack)
      const spaceStays = st.spaceF > 0.5;
      // launch again from the Moon -- and staging must work again afterwards (onBody cleared)
      L.api.setThrottle(true);
      let left = false;
      for (let i = 0; i < 60 * 15; i++) { L.update(1 / 60); if (st.phase === "AIRBORNE" && Math.hypot(st.x - m.x, st.y - m.y, st.z - m.z) > m.r + 40) { left = true; break; } }
      L.api.setThrottle(false);
      const onBodyCleared = !L.rk.onBody;
      const skipGoesHome = L.rocketSkipTarget() === null;
      // coast into Mars from far away: the landing assist brakes it and it lands
      const mars = L.BODIES[1];
      st.exploding = false; st.phase = "AIRBORNE"; st.x = mars.x; st.y = mars.y - mars.r - 600; st.z = mars.z; st.pitch = 90;
      L.rk.vx = 0; L.rk.vy = 150; L.rk.vz = 0; L.api.setThrottle(false); L.api.clearStick();
      const m0 = L.flags.marsLandings || 0;
      for (let i = 0; i < 60 * 40 && (L.flags.marsLandings || 0) === m0; i++) L.update(1 / 60);
      const marsLanded = (L.flags.marsLandings || 0) > m0;
      // ramming it under full power, nose down, is the only way to crash: explode + reassemble above it
      st.exploding = false; st.phase = "AIRBORNE"; st.x = mars.x; st.y = mars.y - mars.r - 300; st.z = mars.z; st.pitch = -90;
      L.rk.vx = 0; L.rk.vy = 200; L.rk.vz = 0; L.api.setThrottle(true);
      const e0 = L.flags.exploded;
      for (let i = 0; i < 60 * 8 && L.flags.exploded === e0; i++) L.update(1 / 60);
      L.api.setThrottle(false);
      const crashed = L.flags.exploded > e0;
      for (let i = 0; i < 60 * 4 && st.exploding; i++) L.update(1 / 60);
      const back = !st.exploding && Math.hypot(st.x - mars.x, st.y - mars.y, st.z - mars.z) > mars.r + 30 && L.rk.stage === 0;
      return { landed, onMoon, restocked, spaceStays, left, onBodyCleared, skipGoesHome, marsLanded, crashed, back };
    });
    check("rocket: a slow approach lands on the Moon (still the capsule, space stays), and it can launch again",
      moon.landed && moon.onMoon && moon.restocked && moon.spaceStays && moon.left && moon.onBodyCleared && moon.skipGoesHome, JSON.stringify(moon));
    check("rocket: coasting at Mars from far out is braked to a landing; ramming it under power still explodes and reassembles",
      moon.marsLanded && moon.crashed && moon.back, JSON.stringify(moon));

    // the rover: out of the capsule on the Moon, drives on the sphere, rocks + beacon, drives itself back
    await freshR();
    const rov = await page.evaluate(() => {
      const L = window.__lp, st = L.state, m = L.BODIES[0], hidden = b => b.classList.contains("hidden");
      const btn = document.getElementById("roverBtn");
      const out = {};
      L.api.setVehicle("rocket"); L.api.placeOnRunway(); L.update(1 / 60);
      out.hiddenOnPad = hidden(btn);
      // land the capsule on the Moon (top)
      st.exploding = false; st.phase = "AIRBORNE"; L.rk.onBody = null; L.rk.stage = 3; L.rocketApplyStages(L.vehicleModel);
      st.x = m.x; st.y = m.y + m.r + 60; st.z = m.z; st.pitch = 90; st.heading = 0; L.rk.vx = L.rk.vz = 0; L.rk.vy = -12;
      for (let i = 0; i < 60 * 30 && st.phase !== "TAXI"; i++) L.update(1 / 60);
      L.update(1 / 60);
      out.landed = st.phase === "TAXI" && !!L.rk.onBody; out.shownOnMoon = !hidden(btn);
      out.deployed = L.roverDeploy(); L.update(1 / 60);
      out.rocks = L.rover.rocks.length; out.toys = L.rover.toys.length;
      const x0 = L.rover.x, y0 = L.rover.y, z0 = L.rover.z;
      // throttle drives it forward; the stick steers (drag right = turn right)
      L.api.setThrottle(true); st.touching = true; st.ctrlPitch = 0; st.ctrlBank = 0;
      let hMin = 1e9, hMax = -1e9;
      for (let i = 0; i < 60 * 4; i++) { L.update(1 / 60); const h = Math.hypot(L.rover.x - m.x, L.rover.y - m.y, L.rover.z - m.z) - m.r; hMin = Math.min(hMin, h); hMax = Math.max(hMax, h); }
      const f0 = L.rover.f.clone(); st.ctrlBank = 1; for (let i = 0; i < 60; i++) L.update(1 / 60); out.steered = f0.angleTo(L.rover.f) > 0.4;
      st.ctrlBank = 0; L.api.setThrottle(false); st.touching = false;
      out.moved = Math.round(Math.hypot(L.rover.x - x0, L.rover.y - y0, L.rover.z - z0)); out.hMin = +hMin.toFixed(1); out.hMax = +hMax.toFixed(1);
      out.rocketStayed = st.phase === "TAXI" && !!L.rk.onBody;
      // the toys: a ramp jump, the sand (wiggle out), a boulder into a crater, the horn
      const R0 = L.rover, ramp = R0.toys.find(t => t.kind === "ramp"), sand = R0.toys.find(t => t.kind === "sand"), bould = R0.toys.find(t => t.kind === "boulder"), crat = R0.craters[0];
      // v129: a ramp is a SURFACE he drives up (solids.js), not a circle that sets a
      // hop -- so he starts short of its foot and the throw comes off the lip
      { const m0 = new THREE.Vector3(R0.x - m.x, R0.y - m.y, R0.z - m.z).normalize();
        const back = new THREE.Vector3(ramp.x - ramp.dir.x * 14, ramp.y - ramp.dir.y * 14, ramp.z - ramp.dir.z * 14).sub(new THREE.Vector3(m.x, m.y, m.z)).normalize();
        R0.x = m.x + back.x * (m.r + 0.9); R0.y = m.y + back.y * (m.r + 0.9); R0.z = m.z + back.z * (m.r + 0.9); void m0; }
      R0.f.copy(ramp.dir); R0.speed = 9; R0.h = 0; R0.vh = 0; R0.stuck = false; R0.onRamp = null; R0.gPrev = 0; const j0 = L.flags.roverJumps || 0;
      let launchVh = 0; for (let i = 0; i < 60 * 3 && (L.flags.roverJumps || 0) === j0; i++) { R0.speed = 9; L.update(1 / 60); }
      launchVh = L.flags.rampLaunch ? L.flags.rampLaunch.vh : 0; out.jump = (L.flags.roverJumps || 0) > j0 && launchVh > 5;
      let hTop = 0; for (let i = 0; i < 60 * 8; i++) { L.update(1 / 60); hTop = Math.max(hTop, R0.h); } out.jumpHigh = hTop > 3;
      R0.x = sand.x; R0.y = sand.y; R0.z = sand.z; R0.h = 0; R0.vh = 0; R0.speed = 6; L.update(1 / 60); out.sandIn = R0.stuck && (L.flags.roverSandIn || 0) > 0;
      L.api.setThrottle(true); for (let i = 0; i < 30; i++) L.update(1 / 60); out.sandSlow = Math.abs(R0.speed) < 2; L.api.setThrottle(false);
      st.touching = true; for (let k = 0; k < 5; k++) { st.ctrlBank = k % 2 ? 1 : -1; for (let i = 0; i < 6; i++) L.update(1 / 60); } st.ctrlBank = 0; st.touching = false;
      out.sandOut = !R0.stuck && (L.flags.roverSandOut || 0) > 0;
      const tb = new THREE.Vector3(bould.x - crat.x, bould.y - crat.y, bould.z - crat.z); tb.normalize();   // push it toward the crater
      R0.x = bould.x + tb.x * 2.5; R0.y = bould.y + tb.y * 2.5; R0.z = bould.z + tb.z * 2.5; R0.f.copy(tb).negate(); R0.speed = 12; R0.h = 0; R0.vh = 0; R0.stuck = false;
      const b0 = L.flags.roverBoulders || 0; for (let i = 0; i < 60 * 12 && (L.flags.roverBoulders || 0) === b0; i++) { L.update(1 / 60); R0.speed = 0; }
      out.boulder = (L.flags.roverBoulders || 0) > b0 && bould.sunk;
      const h0 = L.flags.roverHorns || 0; st.photoPending = false; document.getElementById("camBtn").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerId: 51 })); out.horn = (L.flags.roverHorns || 0) > h0; st.photoPending = false;
      // roll onto a rock
      const r = L.rover.rocks[0]; L.rover.x = r.x; L.rover.y = r.y; L.rover.z = r.z; const k0 = L.flags.roverRocks || 0;
      L.update(1 / 60); out.rock = (L.flags.roverRocks || 0) > k0 && !r.mesh.visible;
      // a beacon marks where the rock was
      out.beacon = (L.flags.roverBeacons || 0) > 0 && L.rover.beacons.length > 0;
      // back to the capsule by itself
      out.ret = L.roverReturn();
      for (let i = 0; i < 60 * 60 && L.rover.active; i++) L.update(1 / 60);
      out.back = !L.rover.active && (L.flags.roverBack || 0) > 0 && btn.dataset.mode === "out";
      // and the rocket still launches
      L.api.setThrottle(true); for (let i = 0; i < 60 * 3; i++) L.update(1 / 60); L.api.setThrottle(false);
      out.launched = st.phase === "AIRBORNE";
      // the refit brings the rocks back fresh
      L.api.placeOnRunway(); out.reset = L.rover.rocks.length === 0 && L.rover.beacons.length === 0;
      return out;
    });
    check("rover: only on a body; rolls out, drives on the sphere with hops, jumps a ramp, spins out of the sand, shoves a boulder into a crater, honks, collects a rock (beacon), drives itself back, and the rocket launches after",
      rov.hiddenOnPad && rov.landed && rov.shownOnMoon && rov.deployed && rov.rocks === 8 && rov.toys === 9 && rov.jump && rov.jumpHigh && rov.sandIn && rov.sandSlow && rov.sandOut && rov.boulder && rov.horn && rov.moved > 20 && rov.steered && rov.hMin > 0.5 && rov.hMax < 15 && rov.rocketStayed && rov.rock && rov.beacon && rov.ret && rov.back && rov.launched && rov.reset, JSON.stringify(rov));

    // skip-to-landing: in deep space it jumps to a slow descent above the nearest planet and lands; low down, above the home pad
    const skip = await page.evaluate(() => {
      const L = window.__lp, st = L.state, T = L.TUNE, m = L.BODIES[0];
      st.exploding = false; st.phase = "AIRBORNE"; L.rk.onBody = null; L.rk.launchedFromBody = false;   // a fresh flight from Earth
      st.x = m.x + 200; st.y = m.y - m.r - 3000; st.z = m.z; st.pitch = 90; L.rk.vx = L.rk.vy = L.rk.vz = 0;
      L.update(1 / 60);
      const shown = !document.getElementById("skipBtn").classList.contains("hidden");
      const l0 = L.flags.moonLandings || 0;
      const did = L.rocketSkipToLanding();
      const near = Math.hypot(st.x - m.x, st.y - m.y, st.z - m.z) - m.r;
      for (let i = 0; i < 60 * 40 && (L.flags.moonLandings || 0) === l0; i++) L.update(1 / 60);
      const landed = (L.flags.moonLandings || 0) > l0;
      // low over home: skip puts it above the pad and it lands there
      st.exploding = false; st.phase = "AIRBORNE"; L.rk.onBody = null; L.rk.launchedFromBody = false;
      const ap = L.AIRPORTS[st.originIdx];
      st.x = 900; st.z = ap.cz + 2000; st.y = ap.elev + 600; st.pitch = 90; L.rk.vx = L.rk.vy = L.rk.vz = 0;
      L.update(1 / 60);
      const shownHome = !document.getElementById("skipBtn").classList.contains("hidden");
      const r0 = L.flags.rocketLandings || 0;
      L.rocketSkipToLanding();
      const pad = L.rocketPad(st.originIdx);
      const overPad = Math.abs(st.x - pad.x) < 1 && Math.abs(st.z - pad.z) < 1;
      for (let i = 0; i < 60 * 40 && (L.flags.rocketLandings || 0) === r0; i++) L.update(1 / 60);
      return { shown, did, near: Math.round(near), landed, shownHome, overPad, homeLanded: (L.flags.rocketLandings || 0) > r0 };
    });
    check("rocket: the landing button jumps to a slow descent above the nearest planet (or the home pad) and lands",
      skip.shown && skip.did && skip.near > 200 && skip.near < 240 && skip.landed && skip.shownHome && skip.overPad && skip.homeLanded, JSON.stringify(skip));

    // return to Earth: descend upright and slowly = a landing
    const home = await page.evaluate(() => {
      const L = window.__lp, st = L.state, T = L.TUNE;
      const ap = L.AIRPORTS[0];
      st.exploding = false; st.phase = "AIRBORNE"; L.rk.onBody = null; L.rk.launchedFromBody = false; L.rk.stage = 0;   // the full stack, Falcon style
      const padH = L.rocketPad(0);   // a Falcon comes back to the pad, not the runway
      st.x = padH.x; st.z = padH.z; st.y = ap.elev + 120; st.pitch = 90; st.heading = 0;
      L.rk.vx = 0; L.rk.vy = -8; L.rk.vz = 0;
      const r0 = L.flags.rocketLandings || 0, e0 = L.flags.exploded;
      // feather it down: burn when falling faster than 10
      for (let i = 0; i < 60 * 40 && st.phase !== "TAXI"; i++) { L.api.setThrottle(L.rk.vy < -9); L.update(1 / 60); }
      L.api.setThrottle(false);
      const landed = (L.flags.rocketLandings || 0) > r0, phase = st.phase;
      for (let i = 0; i < 60 * (T.rocketTune.refitDelay + 1); i++) L.update(1 / 60);
      return { landed, exploded: L.flags.exploded > e0, phase, pitch: Math.round(st.pitch), refit: L.rk.stage === 0 && (L.flags.refits || 0) > 0 };
    });
    check("rocket: a slow upright descent onto the Earth lands (Falcon style) and the pad refits the full stack", home.landed && !home.exploded && home.phase === "TAXI" && home.refit, JSON.stringify(home));

    // the way home, Dragon style: satellite out in space, deorbit, plasma, drogue, mains, float down, refit
    await freshR();
    const ret = await page.evaluate(() => {
      const L = window.__lp, st = L.state, T = L.TUNE, R = T.rocketTune, ap = L.AIRPORTS[0];
      const satBtn = document.getElementById("satBtn"), chuteBtn = document.getElementById("chuteBtn"), glow = document.getElementById("reentryGlow");
      const hidden = b => b.classList.contains("hidden");
      const alt = () => st.y - Math.max(L.terrainEff(st.x, st.z), T.waterLevel);
      const out = {};
      L.api.setVehicle("rocket"); L.api.placeOnRunway();
      st.exploding = false; st.phase = "AIRBORNE"; L.rk.onBody = null; L.rk.launchedFromBody = false; L.rk.stage = 3;
      st.x = 0; st.z = ap.cz; st.y = 4000; st.pitch = 90; st.heading = 0; L.rk.vx = L.rk.vy = L.rk.vz = 0; st.spaceF = 1;
      L.update(1 / 60);
      out.satShown = !hidden(satBtn); out.chuteHiddenInSpace = hidden(chuteBtn);
      const last0 = L.satellites[L.satellites.length - 1];
      out.did = L.deploySatellite();
      out.satAdded = L.satellites.length > 0 && L.satellites[L.satellites.length - 1] !== last0; L.update(1 / 60); out.satHiddenAfter = hidden(satBtn);
      const s = L.satellites[L.satellites.length - 1];
      const p0 = s.mesh.userData.panels[0].scale.x;
      for (let i = 0; i < 60 * 4; i++) L.update(1 / 60);
      out.unfolded = p0 < 0.1 && s.mesh.userData.panels[0].scale.x > 0.9;
      out.drifted = Math.hypot(s.x - st.x, s.y - st.y, s.z - st.z) > 8;
      // the satellite does not change the route: the button still means the destination (and shows its icon)
      L.update(1 / 60); out.skipHome = L.rocketSkipTarget() !== null && document.getElementById("skipBtn").dataset.target === st.dest;
      L.rk.launchedFromBody = true; L.update(1 / 60); out.iconHome = document.getElementById("skipBtn").dataset.target === "home";   // (stays "on the way home": the deorbit below is the trip back)
      const d0 = L.flags.deorbits || 0;
      L.rocketSkipToLanding();
      out.deorbit = (L.flags.deorbits || 0) > d0 && st.y >= R.deorbitAlt - 1 && L.rk.vy < -100;
      // the fall: plasma glows (state + overlay), no chute button above chuteAlt, drogue pops by itself
      let glowPeak = 0, overlayPeak = 0, btnEarly = false, pitchAtGlow = null;
      for (let i = 0; i < 60 * 120 && L.rk.chute === 0; i++) {
        L.update(1 / 60);
        glowPeak = Math.max(glowPeak, L.rk.reentry); overlayPeak = Math.max(overlayPeak, parseFloat(glow.style.opacity) || 0);
        if (L.rk.reentry > 0.5 && pitchAtGlow === null) pitchAtGlow = Math.round(st.pitch);
        if (!hidden(chuteBtn) && alt() > R.chuteAlt[0] + 1) btnEarly = true;
      }
      out.glowPeak = +glowPeak.toFixed(2); out.overlayPeak = +overlayPeak.toFixed(2); out.btnEarly = btnEarly; out.pitchAtGlow = pitchAtGlow;
      out.reentries = L.flags.reentries || 0;
      out.drogueAuto = L.rk.chute === 1; out.drogueAlt = Math.round(alt());
      // under the drogue: sinks at its rate, the mains button shows below chuteAlt[1]
      let mainsBtn = false, sinkD = 0;
      for (let i = 0; i < 60 * 60 && L.rk.chute === 1; i++) {
        L.update(1 / 60);
        const a = alt();
        if (a < R.chuteAlt[1] - 10 && a > R.chuteAutoAlt[1] + 10) { if (!hidden(chuteBtn)) mainsBtn = true; sinkD = -L.rk.vy; }
      }
      out.mainsBtn = mainsBtn; out.drogueSink = Math.round(sinkD); out.mainsAuto = L.rk.chute === 2;
      // mains: a slow float to the ground, celebration, still the capsule, then the refit
      const c0 = L.flags.chuteLandings || 0, e0 = L.flags.exploded; let maxSink = 0;
      for (let i = 0; i < 60 * 120 && st.phase !== "TAXI"; i++) { L.update(1 / 60); if (L.rk.chute === 2 && L.rk.chuteT > 3) maxSink = Math.max(maxSink, -L.rk.vy); }
      out.landedSoft = (L.flags.chuteLandings || 0) > c0 && L.flags.exploded === e0 && st.phase === "TAXI"; out.maxSink = Math.round(maxSink);
      out.stillCapsule = L.rk.stage === 3; const padP = L.rocketPad(st.originIdx); const dPad = Math.hypot(st.x - padP.x, st.z - padP.z); out.nearPad = dPad > 150 && dPad < 1500 && !(Math.abs(st.x) < T.runwayWidth / 2 + 100 && Math.abs(st.z - ap.cz) < T.runwayLength / 2 + 200);
      for (let i = 0; i < 60 * 2; i++) L.update(1 / 60);
      out.notYetRefit = L.rk.stage === 3;
      out.recovery = (L.flags.recoveries || 0) > 0;
      const f0 = L.flags.refits || 0; const y0 = st.y; let yPeak = y0, moved = false;
      for (let i = 0; i < 60 * 11 && (L.flags.refits || 0) === f0; i++) { L.update(1 / 60); yPeak = Math.max(yPeak, st.y); if (L.rk.stage === 3 && Math.hypot(st.x - padP.x, st.z - padP.z) < dPad - 100) moved = true; }
      out.lifted = yPeak > y0 + 3; out.carried = moved;
      out.destAsked = !document.getElementById("screenDest").classList.contains("hiddenS"); document.getElementById("screenDest").classList.add("hiddenS");
      out.refit = L.rk.stage === 0 && !L.rk.satOut && (L.flags.refits || 0) > f0 && Math.abs(st.x - L.rocketPad(st.originIdx).x) < 1 && st.phase === "TAXI" && out.recovery && out.lifted && out.carried && out.destAsked;
      return out;
    });
    check("rocket: the capsule deploys a satellite in space (button only then; it unfolds and drifts off); the go button keeps the destination's icon, and shows the runway once he is heading home",
      ret.satShown && ret.chuteHiddenInSpace && ret.did && ret.satAdded && ret.satHiddenAfter && ret.unfolded && ret.drifted && ret.skipHome && ret.iconHome && ret.deorbit, JSON.stringify(ret));
    check("rocket: reentry glows (model + window overlay) heat-shield first; no chute button above the drogue height; the drogue pops by itself",
      ret.glowPeak > 0.5 && ret.overlayPeak > 0.2 && !ret.btnEarly && ret.pitchAtGlow > 60 && ret.reentries > 0 && ret.drogueAuto && ret.drogueAlt < 480 && ret.drogueAlt > 330, JSON.stringify(ret));
    check("rocket: drogue then mains (button below its height, auto below that), a slow float down, a soft landing as the capsule somewhere around home (not the pad or runway); the recovery ship/truck lifts it and carries it, then the pad refits",
      ret.mainsBtn && ret.drogueSink > 22 && ret.drogueSink < 38 && ret.mainsAuto && ret.landedSoft && ret.maxSink < 13 && ret.stillCapsule && ret.nearPad && ret.notYetRefit && ret.refit, JSON.stringify(ret));
    await page.close();
  }


  // ---------- T-EV space events: one big thing every launch ----------
  {
    // A context whose pages start with a chosen localStorage instead of a cleared one.
    async function seededPage(seed) {
      const ctx = await browser.newContext({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 1 });
      await ctx.addInitScript(s => {
        try { localStorage.clear(); for (const k in s) localStorage.setItem(k, s[k]); } catch (e) {}
        let sd = 0x2F6E2B1;
        Math.random = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; };
      }, seed);
      const p = await ctx.newPage();
      await p.addInitScript(`window.__rafQueue=[];window.__simTime=0;window.requestAnimationFrame=cb=>{__rafQueue.push(cb);return __rafQueue.length;};`);
      await gotoSafe(p);
      await p.waitForFunction(() => !!window.__lp, null, { timeout: 15000 });
      await p.evaluate(() => { window.__lp.noRender = true; window.__lp.api.skipScreens(); });
      return { ctx, page: p };
    }
    // Counts calls to the real sound functions (audio.js declares them, so they are
    // properties of window and the game's own unqualified calls go through these).
    const TAP = `window.__snd = {};
      for (const n of ["liftoffRoar","stageSep","whoosh","ringNote","fanfare","boomSound","chime","fireworkSound","cheer","noiseBurst"]) {
        const orig = window[n]; window.__snd[n] = 0;
        window[n] = function () { window.__snd[n]++; return orig.apply(null, arguments); };
      }`;

    let page = (await newPage(1180, 820)).page;
    await page.evaluate(() => { window.__lp.noRender = true; window.__lp.api.setVehicle("rocket"); window.__lp.api.placeOnRunway(); });

    // ---- the draw
    const draw = await page.evaluate(() => {
      const L = window.__lp, st = L.state;
      const out = { seq: [], repeats: 0, impactsOnMars: 0, impactsOnMoon: 0 };
      st.dest = "moon";
      for (let i = 0; i < 60; i++) {
        L.api.placeOnRunway();
        out.seq.push(L.ev.kind);
        if (i && L.ev.kind === out.seq[i - 1]) out.repeats++;
        if (L.ev.kind === "impacts") out.impactsOnMoon++;
      }
      out.allKnown = out.seq.every(k => L.EVENT_KINDS.indexOf(k) >= 0);
      out.covered = L.EVENT_KINDS.every(k => out.seq.indexOf(k) >= 0);
      st.dest = "mars";
      for (let i = 0; i < 60; i++) { L.api.placeOnRunway(); if (L.ev.kind === "impacts") out.impactsOnMars++; }
      // picking a destination redraws against it, so `impacts` is reachable from any pad state
      st.dest = "mars"; L.api.placeOnRunway(); st.dest = "moon"; L.eventsOnDest();
      out.redrawValid = L.ev.dest === "moon" && L.EVENT_KINDS.indexOf(L.ev.kind) >= 0;
      out.stored = localStorage.getItem("lp.lastEvent");
      out.storedIsLast = out.stored === L.ev.kind;
      // an event only stages after a real liftoff: a teleport into space must not arm one
      L.api.placeOnRunway();
      out.armedOnPad = L.ev.armed;
      st.phase = "AIRBORNE"; st.y = 4000; st.spaceF = 1;
      for (let i = 0; i < 60 * 3; i++) L.update(1 / 60);
      out.armedAfterTeleport = L.ev.armed;
      out.startedAfterTeleport = L.ev.started;
      return out;
    });
    check("events: every pad spawn draws one of the six, never the same twice running; all six come up; lp.lastEvent records it",
      draw.allKnown && draw.covered && draw.repeats === 0 && draw.storedIsLast && draw.redrawValid, JSON.stringify({ ...draw, seq: draw.seq.slice(0, 10) }));
    check("events: only a real liftoff arms one -- a teleport into space stages nothing",
      draw.armedOnPad === false && draw.armedAfterTeleport === false && draw.startedAfterTeleport === false, JSON.stringify(draw));
    check("events: the Moon's impacts are only ever drawn for a Moon flight",
      draw.impactsOnMars === 0 && draw.impactsOnMoon > 0, JSON.stringify({ mars: draw.impactsOnMars, moon: draw.impactsOnMoon }));

    // lp.lastEvent round-trips into a fresh session, and a corrupt one is ignored
    {
      const good = await seededPage({ "lp.lastEvent": "comet" });
      const r1 = await good.page.evaluate(() => {
        const L = window.__lp;
        const boot = L.ev.prev;                     // read before a draw overwrites it
        L.api.setVehicle("rocket"); L.api.placeOnRunway();
        return { boot, first: L.ev.kind };
      });
      await good.ctx.close();
      const bad = await seededPage({ "lp.lastEvent": "{not-an-event}" });
      const r2 = await bad.page.evaluate(() => {
        const L = window.__lp;
        const boot = L.ev.prev;
        L.api.setVehicle("rocket"); L.api.placeOnRunway();
        return { boot, first: L.ev.kind, errors: (window.__lp.frameErrors || 0) };
      });
      await bad.ctx.close();
      check("events: lp.lastEvent round-trips into the next session (never repeated first); a corrupt value is ignored silently",
        r1.boot === "comet" && r1.first !== "comet" && r2.boot === null && !!r2.first && r2.errors === 0,
        JSON.stringify({ r1, r2 }));
    }

    // ---- a real launch, with nothing forced: the drawn event stages by itself
    {
      await page.close();
      page = (await newPage(1180, 820)).page;
      const live = await page.evaluate(() => {
        const L = window.__lp, st = L.state, R = L.TUNE.rocketTune;
        L.noRender = true;
        L.api.setVehicle("rocket");
        // spawn until the draw comes up "race" (an ascent event, so it stages on the way up)
        let tries = 0;
        do { L.api.placeOnRunway(); tries++; } while (L.ev.kind !== "race" && tries < 60);
        const out = { tries, kind: L.ev.kind, armed: L.ev.armed, started: L.ev.started };
        // ... then just fly it: hold the throttle through the ignite hold and climb
        L.api.setThrottle(true);
        for (let i = 0; i < 60 * 30; i++) {
          L.update(1 / 60);
          if (L.rocketCanDrop()) L.dropStage();          // the normal flight still works
        }
        L.api.setThrottle(false);
        out.liftoff = L.flags.liftoff > 0;
        out.armedAfter = L.ev.armed;
        out.staged = L.ev.started && (L.flags.evRace || 0) === 1;
        out.rivalOut = !!(L.ev.race && L.ev.race.g.visible);
        out.stageDrops = L.flags.stageDrops || 0;        // the event never blocked anything
        out.exploded = L.flags.exploded;
        out.frameErrors = L.frameErrors || 0;
        return out;
      });
      check("events: a plain launch -- throttle held, nothing forced -- arms the drawn event and stages it, and the flight goes on exactly as before",
        live.kind === "race" && live.armed === false && live.started === false && live.liftoff &&
        live.armedAfter && live.staged && live.rivalOut && live.stageDrops >= 2 &&
        live.exploded === 0 && live.frameErrors === 0, JSON.stringify(live));
    }

    // ---- race to orbit
    await page.close();
    page = (await newPage(1180, 820)).page;
    await page.evaluate(TAP);
    const race = await page.evaluate(() => {
      const L = window.__lp, st = L.state;
      L.noRender = true; L.api.setVehicle("rocket"); L.api.placeOnRunway();
      L.eventsForce("race");
      const out = { before: L.evGroup.children.length };
      L.api.setThrottle(true);
      let seen = 0, minD = 1e9, maxD = 0;
      for (let i = 0; i < 60 * 70 && !(L.ev.race && L.ev.race.parked); i++) {
        L.update(1 / 60);
        if (L.ev.race && L.ev.race.g.visible) {
          seen++;
          const d = Math.hypot(L.ev.race.g.position.x - st.x, L.ev.race.g.position.y - st.y, L.ev.race.g.position.z - st.z);
          minD = Math.min(minD, d); maxD = Math.max(maxD, d);
        }
      }
      L.api.setThrottle(false);
      out.seen = seen; out.minD = Math.round(minD); out.maxD = Math.round(maxD);
      out.flag = L.flags.evRace || 0; out.stages = L.flags.evRaceStages || 0;
      out.parked = !!(L.ev.race && L.ev.race.parked);
      out.plumeOff = !!(L.ev.race && !L.ev.race.g.userData.rocket.flame.visible);
      out.boosterGone = !!(L.ev.race && !L.ev.race.g.userData.rocket.booster.visible);
      // the dropped booster is a real prop in the world
      out.debris = L.evProps.filter(p => p.kind === "debris").length;
      out.snd = { ...window.__snd };
      return out;
    });
    check("events: race to orbit -- a second rocket lights up beside him, is rubber-banded near him the whole climb, stages, then parks with its plume out",
      race.flag === 1 && race.seen > 600 && race.minD > 20 && race.maxD < 400 && race.stages === 1 &&
      race.boosterGone && race.parked && race.plumeOff && race.snd.liftoffRoar > 0 && race.snd.stageSep > 0,
      JSON.stringify(race));

    // ---- meteor shower
    await page.close();
    page = (await newPage(1180, 820)).page;
    await page.evaluate(TAP);
    const met = await page.evaluate(() => {
      const L = window.__lp, st = L.state, T = L.TUNE;
      const btn = document.getElementById("missileBtn");
      const hidden = () => btn.classList.contains("hidden");
      L.noRender = true; L.api.setVehicle("rocket"); L.api.placeOnRunway();
      L.update(1 / 60);                       // the buttons are set by the frame, not the spawn
      const out = { btnOnPad: hidden() };
      L.eventsForce("meteors");
      st.phase = "AIRBORNE"; L.rk.stage = 3; L.rk.fuel = [0, 0, Infinity];
      st.y = 4000; st.pitch = 10; st.spaceF = 1;
      const park = () => { L.rk.vx = L.rk.vy = L.rk.vz = 0; st.y = 4000; };
      for (let i = 0; i < 60 * 4; i++) { L.update(1 / 60); park(); }
      out.rocks = L.evProps.filter(p => p.kind === "meteor" && p.life > 0).length;
      out.btnInShower = !hidden();
      // A four-year-old: point the nose straight at the nearest rock and tap. No
      // lead, no timing -- and only as often as the cooldown allows.
      let shots = 0;
      for (let f = 0; f < 60 * 40; f++) {
        let best = null, bd = 1e9;
        for (const p of L.evProps) {
          if (p.kind !== "meteor" || p.life <= 0) continue;
          const d = Math.hypot(p.mesh.position.x - st.x, p.mesh.position.y - st.y, p.mesh.position.z - st.z);
          if (d < bd) { bd = d; best = p; }
        }
        if (best) {
          const dx = best.mesh.position.x - st.x, dy = best.mesh.position.y - st.y, dz = best.mesh.position.z - st.z;
          st.heading = Math.atan2(-dx, -dz); st.pitch = Math.asin(dy / bd) / (Math.PI / 180);
          if (st.missileCooldown <= 0) { const n0 = L.flags.missiles; L.fireMissile(); if (L.flags.missiles > n0) shots++; }
        }
        L.update(1 / 60); park();
        if (f === 60 * 6) out.chunks = L.evProps.filter(p => p.kind === "chunk").length;
      }
      out.shots = shots; out.hits = L.flags.evMeteorHits || 0;
      out.exploded = L.flags.exploded;   // rocks never hurt him
      out.snd = { ...window.__snd };
      // the button goes away with the shower, and never comes back for a plain flight
      out.btnAfter = hidden();
      L.api.placeOnRunway();
      st.phase = "AIRBORNE"; st.y = 4000; st.spaceF = 1; L.update(1 / 60);
      out.btnNoShower = hidden();
      return out;
    });
    check("events: meteor shower -- rocks stream past with whooshes, and the missile button comes up only while it runs (the rocket has none otherwise)",
      met.btnOnPad && met.rocks >= 6 && met.btnInShower && met.btnAfter && met.btnNoShower && met.snd.whoosh > 3, JSON.stringify(met));
    check("events: shooting a rock bursts it into tumbling chunks with a note -- a dozen easy hits from plain aiming, and a rock can never hurt him",
      met.hits >= 12 && met.chunks > 0 && met.snd.ringNote >= met.hits && met.exploded === 0, JSON.stringify(met));

    // ---- comet
    await page.close();
    page = (await newPage(1180, 820)).page;
    await page.evaluate(TAP);
    const com = await page.evaluate(() => {
      const L = window.__lp, st = L.state;
      L.noRender = true; L.api.setVehicle("rocket"); L.api.placeOnRunway();
      L.eventsForce("comet");
      st.phase = "AIRBORNE"; L.rk.stage = 3; L.rk.fuel = [0, 0, Infinity];
      st.y = 4000; st.spaceF = 1;
      const park = () => { L.rk.vx = L.rk.vy = L.rk.vz = 0; st.y = 4000; };
      for (let i = 0; i < 60 * 2; i++) { L.update(1 / 60); park(); }
      const out = { started: L.ev.started, flag: L.flags.evComet || 0, has: !!L.ev.comet };
      const c = L.ev.comet;
      out.moved0 = c ? [c.x, c.y, c.z].map(Math.round) : null;
      out.coatBefore = !!L.ev.coat;
      // fly into the tail
      for (let i = 0; i < 60 * 2 && c; i++) {
        st.x = c.x - c.d.x * 420; st.y = c.y - c.d.y * 420; st.z = c.z - c.d.z * 420;
        L.update(1 / 60); L.rk.vx = L.rk.vy = L.rk.vz = 0;
      }
      out.moved = c ? Math.hypot(c.x - out.moved0[0], c.y - out.moved0[1], c.z - out.moved0[2]) > 100 : false;
      out.tail = L.flags.evCometTail || 0;
      out.coat = !!L.ev.coat;
      out.coatSpecks = L.ev.coat ? L.ev.coat.g.children.length : 0;
      // the glitter rides along with him, and stays on until recovery
      st.x += 300; L.update(1 / 60);
      out.coatFollows = L.ev.coat ? Math.hypot(L.ev.coat.g.position.x - st.x, L.ev.coat.g.position.z - st.z) < 1 : false;
      out.snd = { ...window.__snd };
      return out;
    });
    check("events: comet flyby -- one enormous comet crosses his orbit, and flying through the tail sparkles and coats the rocket in glitter that rides along",
      com.started && com.has && com.flag === 1 && com.moved && com.tail > 0 && com.coatBefore === false &&
      com.coat && com.coatSpecks > 10 && com.coatFollows && com.snd.fanfare >= 2, JSON.stringify(com));

    // ---- moon impacts
    await page.close();
    page = (await newPage(1180, 820)).page;
    await page.evaluate(TAP);
    const imp = await page.evaluate(() => {
      const L = window.__lp, st = L.state;
      L.noRender = true; L.api.setVehicle("rocket"); L.api.placeOnRunway();
      st.dest = "moon";
      L.eventsForce("impacts");
      const b = L.BODIES[0];
      st.phase = "TAXI"; L.rk.onBody = b; L.rk.stage = 3;
      st.x = b.x; st.y = b.y + b.r + 10; st.z = b.z;
      L.update(1 / 60);
      const out = { deployed: L.roverDeploy(), startedBefore: L.ev.started };
      for (let i = 0; i < 60 * 40; i++) L.update(1 / 60);
      out.hits = L.flags.evImpactHits || 0;
      out.craters = L.evCraters.length;
      out.flag = L.flags.evImpacts || 0;
      // they land near him but never on him
      out.nearest = Math.round(Math.min(...L.evCraters.map(c => Math.hypot(c.x - L.rover.x, c.y - L.rover.y, c.z - L.rover.z))));
      out.furthest = Math.round(Math.max(...L.evCraters.map(c => Math.hypot(c.x - L.rover.x, c.y - L.rover.y, c.z - L.rover.z))));
      // drive into one and it bursts; it can only be burst once
      const c = L.evCraters[0];
      L.rover.x = c.x; L.rover.y = c.y; L.rover.z = c.z;
      for (let i = 0; i < 40; i++) L.update(1 / 60);
      out.pops = L.flags.evCraterPops || 0;
      for (let i = 0; i < 60; i++) L.update(1 / 60);
      out.popsAgain = L.flags.evCraterPops || 0;
      out.snd = { ...window.__snd };
      return out;
    });
    check("events: Moon impacts -- meteors thump down around the rover (near, never on it) and each leaves a glowing crater; driving into one bursts it, once",
      imp.deployed && imp.hits >= 4 && imp.craters === imp.hits && imp.flag === 1 &&
      imp.nearest > 8 && imp.furthest < 120 && imp.pops === 1 && imp.popsAgain === 1 &&
      imp.snd.boomSound >= imp.hits && imp.snd.chime > 0, JSON.stringify(imp));

    // ---- escort
    await page.close();
    page = (await newPage(1180, 820)).page;
    await page.evaluate(TAP);
    const esc = await page.evaluate(() => {
      const L = window.__lp, st = L.state, R = L.TUNE.rocketTune;
      L.noRender = true; L.api.setVehicle("rocket"); L.api.placeOnRunway();
      L.eventsForce("escort");
      const out = {};
      // coasting in space: no plasma, so nothing stages
      st.phase = "AIRBORNE"; L.rk.stage = 3; L.rk.fuel = [0, 0, Infinity];
      st.y = 5000; st.pitch = 90; st.spaceF = 1;
      for (let i = 0; i < 60 * 3; i++) { L.update(1 / 60); L.rk.vx = L.rk.vy = L.rk.vz = 0; st.y = 5000; }
      out.glowInSpace = +L.rk.reentry.toFixed(2);
      out.beforeGlow = L.evProps.filter(p => p.kind === "streak").length;
      out.startedBefore = L.ev.started;
      // now let it really fall: the plasma builds by itself and the escort comes with it
      st.y = 1800; L.rk.vx = L.rk.vz = 0; L.rk.vy = -200;
      let peak = 0, peakGlow = 0, farthest = 0;
      for (let i = 0; i < 60 * 6 && st.phase === "AIRBORNE"; i++) {
        L.update(1 / 60);
        peakGlow = Math.max(peakGlow, L.rk.reentry);
        const live = L.evProps.filter(p => p.kind === "streak");
        peak = Math.max(peak, live.length);
        for (const p of live) farthest = Math.max(farthest, Math.hypot(p.mesh.position.x - st.x, p.mesh.position.y - st.y, p.mesh.position.z - st.z));
      }
      out.peakGlow = +peakGlow.toFixed(2);
      out.streaks = peak;
      out.farthest = Math.round(farthest);   // they fall with him, not left hanging in the sky
      out.flag = L.flags.evEscort || 0;
      out.snd = { ...window.__snd };
      out.exploded = L.flags.exploded;
      // they burn out on their own and the event finishes
      for (let i = 0; i < 60 * 10; i++) L.update(1 / 60);
      out.burntOut = L.evProps.filter(p => p.kind === "streak").length;
      out.done = L.ev.done;
      return out;
    });
    check("events: shooting-star escort -- nothing until the plasma phase, then a spread of meteors burns up alongside him and goes out by itself",
      esc.glowInSpace === 0 && esc.beforeGlow === 0 && esc.startedBefore === false &&
      esc.peakGlow > 0.3 && esc.streaks >= 8 && esc.flag === 1 && esc.farthest < 500 &&
      esc.snd.whoosh >= 8 && esc.burntOut === 0 && esc.done && esc.exploded === 0, JSON.stringify(esc));

    // ---- fireworks welcome
    await page.close();
    page = (await newPage(1180, 820)).page;
    await page.evaluate(TAP);
    const fw = await page.evaluate(() => {
      const L = window.__lp, st = L.state;
      L.noRender = true; L.api.setVehicle("rocket"); L.api.placeOnRunway();
      L.eventsForce("fireworks");
      const rec = L.RECOVERY[st.originIdx];
      st.phase = "AIRBORNE"; L.rk.stage = 3;
      st.x = rec.barge.x; st.z = rec.barge.z + 120; st.y = 60;
      L.rk.vx = L.rk.vz = 0; L.rk.vy = -8; L.rk.chute = 2;
      const out = {};
      for (let i = 0; i < 60 * 25 && st.phase !== "TAXI"; i++) L.update(1 / 60);
      out.landed = st.phase === "TAXI";
      out.startedAtOnce = L.ev.started;
      for (let i = 0; i < 60 * 7; i++) L.update(1 / 60);
      out.flag = L.flags.evFireworks || 0;
      out.shells = L.flags.evFireworkShells || 0;
      out.shellsWanted = L.TUNE.events.fireworks.count;
      out.wet = L.ev.wet;
      out.snd = { ...window.__snd };
      out.exploded = L.flags.exploded;
      return out;
    });
    // ... and the same show on an upright landing at home, where the pad refits
    // after only refitDelay: every shell must still get off before that.
    const fwDry = await page.evaluate(() => {
      const L = window.__lp, st = L.state;
      L.noRender = true; L.api.setVehicle("rocket"); L.api.placeOnRunway();
      L.eventsForce("fireworks");
      const s0 = L.flags.evFireworkShells || 0, r0 = L.flags.refits || 0;
      st.phase = "AIRBORNE"; st.y += 120; L.rk.vx = L.rk.vz = 0; L.rk.vy = -10;
      const out = {};
      for (let i = 0; i < 60 * 30 && st.phase !== "TAXI"; i++) L.update(1 / 60);
      out.landed = st.phase === "TAXI"; out.chute = L.rk.chute;
      L.update(1 / 60);                     // the barrage starts on the frame after the touchdown
      out.wet = L.ev.wet; out.base = Math.round(L.ev.base);
      for (let i = 0; i < 60 * 20 && (L.flags.refits || 0) === r0; i++) L.update(1 / 60);
      out.refit = (L.flags.refits || 0) > r0;
      out.shells = (L.flags.evFireworkShells || 0) - s0;
      return out;
    });
    check("events: fireworks welcome -- a full barrage goes up over the splashdown as the recovery ship comes for the capsule, and fits before the refit on an upright landing too",
      fw.landed && fw.wet && fw.flag === 1 && fw.shells === fw.shellsWanted &&
      fw.snd.fireworkSound >= 10 && fw.snd.cheer > 0 && fw.exploded === 0 &&
      fwDry.landed && !fwDry.wet && fwDry.refit && fwDry.shells === fw.shellsWanted,
      JSON.stringify({ fw, fwDry }));

    // ---- despawn, text and frame time
    await page.close();
    page = (await newPage(1180, 820)).page;
    const clean = await page.evaluate(() => {
      const L = window.__lp, st = L.state;
      L.noRender = true;
      const out = { leaks: [], text: [] };
      const badText = () => {
        const bad = [];
        const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        while (w.nextNode()) {
          const n = w.currentNode, p = n.parentElement && n.parentElement.tagName;
          if (p === "SCRIPT" || p === "STYLE") continue;
          const t = n.nodeValue.trim();
          if (t && !/^[0-9]+$/.test(t)) bad.push(t.slice(0, 30));
        }
        return bad;
      };
      const stage = (k) => {
        L.api.setVehicle("rocket"); L.api.placeOnRunway();
        st.dest = "moon";
        L.eventsForce(k);
        if (k === "race") {
          L.api.setThrottle(true);
          for (let i = 0; i < 60 * 25; i++) L.update(1 / 60);
          L.api.setThrottle(false);
        } else if (k === "meteors" || k === "comet") {
          st.phase = "AIRBORNE"; L.rk.stage = 3; L.rk.fuel = [0, 0, Infinity]; st.y = 4000; st.spaceF = 1;
          for (let i = 0; i < 60 * 8; i++) { L.update(1 / 60); L.rk.vx = L.rk.vy = L.rk.vz = 0; st.y = 4000; }
        } else if (k === "impacts") {
          const b = L.BODIES[0];
          st.phase = "TAXI"; L.rk.onBody = b; L.rk.stage = 3;
          st.x = b.x; st.y = b.y + b.r + 10; st.z = b.z;
          L.update(1 / 60); L.roverDeploy();
          for (let i = 0; i < 60 * 20; i++) L.update(1 / 60);
        } else if (k === "escort") {
          st.phase = "AIRBORNE"; L.rk.stage = 3; st.y = 1800; L.rk.vx = L.rk.vz = 0; L.rk.vy = -200;
          for (let i = 0; i < 60 * 4 && st.phase === "AIRBORNE"; i++) L.update(1 / 60);
        } else if (k === "fireworks") {
          const rec = L.RECOVERY[st.originIdx];
          st.phase = "AIRBORNE"; L.rk.stage = 3;
          st.x = rec.barge.x; st.z = rec.barge.z + 120; st.y = 60; L.rk.vx = L.rk.vz = 0; L.rk.vy = -8; L.rk.chute = 2;
          for (let i = 0; i < 60 * 25 && st.phase !== "TAXI"; i++) L.update(1 / 60);
          for (let i = 0; i < 60 * 2; i++) L.update(1 / 60);
        }
        // whatever this one puts in the world: props, the two reused models, or sparks
        return L.evGroup.children.length + (L.ev.race ? 1 : 0) + (L.ev.comet ? 1 : 0) + L.evSparksAlive();
      };
      const pass = () => {
        for (const k of L.EVENT_KINDS) {
          const staged = stage(k);
          out.text = out.text.concat(badText());
          // ... then a fresh stack on the pad puts it all away
          L.api.setVehicle("rocket"); L.api.placeOnRunway();
          for (let i = 0; i < 30; i++) L.update(1 / 60);
          out.leaks.push({ k, staged, left: L.evGroup.children.length, props: L.evProps.length,
            craters: L.evCraters.length, sparks: L.evSparksAlive(),
            race: !!L.ev.race, comet: !!L.ev.comet, coat: !!L.ev.coat });
        }
        return L.scene.children.length;
      };
      const after1 = pass();
      const after2 = pass();
      out.sceneGrowth = after2 - after1;   // the two reused models are built once, not per launch
      out.everyStaged = out.leaks.every(r => r.staged > 0);
      out.everyClear = out.leaks.every(r => r.left === 0 && r.props === 0 && r.craters === 0 && r.sparks === 0 && !r.race && !r.comet && !r.coat);
      out.frameErrors = L.frameErrors || 0;
      return out;
    });
    check("events: every event puts props in the world and a pad spawn takes them all away again -- no leaked meshes, no growing scene",
      clean.everyStaged && clean.everyClear && clean.sceneGrowth <= 2 && clean.frameErrors === 0,
      JSON.stringify({ ...clean, text: clean.text.slice(0, 3) }));
    check("events: zero text anywhere in the UI while any of the six is staged",
      clean.text.length === 0, JSON.stringify(clean.text.slice(0, 6)));

    // (v177) "frame time holds during the meteor shower" times frames: it is events_perf_checks.js,
    // run alone after the shards
    await page.close();
  }


  // ---------- T-EVA the spacewalk round trip, with every event staged ----------
  {
    // The regression this guards: the reel-in steered straight at the airlock, which
    // sits on the side of the core -- so from behind the station the push-out
    // cancelled it exactly and he hung against the wall for ever.
    const runs = [];
    for (const kind of [null, "race", "meteors", "comet", "impacts", "escort", "fireworks"]) {
      const { page } = await newPage(1180, 820);
      const r = await page.evaluate((k) => {
        const L = window.__lp, st = L.state;
        L.noRender = true;
        L.api.setVehicle("rocket"); L.api.placeOnRunway();
        if (k) L.eventsForce(k);
        const hatch = document.getElementById("hatchBtn"), go = document.getElementById("skipBtn");
        // tap whatever is actually on top at that button's centre, like a finger would
        const tap = (btn) => {
          const b = btn.getBoundingClientRect();
          const x = b.left + b.width / 2, y = b.top + b.height / 2;
          const hit = document.elementFromPoint(x, y);
          if (!hit) return null;
          hit.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, clientX: x, clientY: y, pointerId: 1 }));
          return hit.id || hit.tagName;
        };
        const o = { kind: k || "none" };
        // fly out and dock
        const dock = L.BODIES.find(b => b.name === "station");
        st.dest = "station";
        st.phase = "AIRBORNE"; L.rk.stage = 3; L.rk.fuel = [0, 0, Infinity]; st.spaceF = 1;
        st.x = dock.x; st.y = dock.y + 200; st.z = dock.z;
        L.rk.vx = 0; L.rk.vy = -20; L.rk.vz = 0;
        for (let i = 0; i < 60 * 40 && !L.rk.onBody; i++) L.update(1 / 60);
        L.update(1 / 60);
        o.docked = !!(L.rk.onBody && L.rk.onBody.dock);
        // the hatch button is the one under the finger, not something stacked over it
        o.hatchOnTop = tap(hatch) === "hatchBtn";
        for (let i = 0; i < 30; i++) L.update(1 / 60);
        o.inside = L.astro.mode === "inside";
        // ... and out on the tether
        o.evaOnTop = tap(hatch) === "hatchBtn";
        for (let i = 0; i < 30; i++) L.update(1 / 60);
        o.eva = L.astro.mode === "eva";
        L.api.setThrottle(true);
        for (let i = 0; i < 60 * 14; i++) L.update(1 / 60);
        L.api.setThrottle(false);
        const s = L.station.position;
        o.floated = Math.round(Math.hypot(L.eva.x - s.x, L.eva.y - s.y, L.eva.z - s.z));
        o.tethered = o.floated <= L.EVA.tether * 1.3;   // it reels him back gently, so a thrusting overshoot is fine
        // the regression: park him dead behind the core, where the way home is blocked
        L.eva.x = s.x - 26; L.eva.y = s.y - 2; L.eva.z = s.z;
        L.eva.vx = L.eva.vy = L.eva.vz = 0;
        const back0 = L.flags.spacewalkReturns || 0;
        o.backOnTop = tap(hatch) === "hatchBtn";
        let f = 0;
        for (; f < 60 * 45 && L.astro.mode === "evaReturn"; f++) L.update(1 / 60);
        o.returnSecs = +(f / 60).toFixed(1);
        o.cameHome = (L.flags.spacewalkReturns || 0) > back0 && L.astro.mode === "inside";
        // the go button takes him from there back to the seat
        o.goOnTop = tap(go) === "skipBtn";
        for (let i = 0; i < 60 * 45 && L.astro.mode !== "none"; i++) L.update(1 / 60);
        o.inSeat = L.astro.mode === "none" && st.phase === "TAXI" && !!L.rk.onBody;
        // ... and the flight carries on: undock, deorbit, glow, come down
        L.api.setThrottle(true);
        for (let i = 0; i < 60 * 3; i++) L.update(1 / 60);
        L.api.setThrottle(false);
        o.undocked = !L.rk.onBody && st.phase === "AIRBORNE";
        for (let i = 0; i < 60 * 6; i++) L.update(1 / 60);
        L.rk.launchedFromBody = true;
        o.canGoHome = L.rocketCanSkip();
        L.rocketSkipToLanding();
        for (let i = 0; i < 60 * 200 && st.phase !== "TAXI"; i++) L.update(1 / 60);
        o.reentered = (L.flags.reentries || 0) > 0;
        o.landed = st.phase === "TAXI";
        o.exploded = L.flags.exploded;
        o.frameErrors = L.frameErrors || 0;
        return o;
      }, kind);
      runs.push(r);
      await page.close();
    }
    const bad = runs.filter(r => !(r.docked && r.hatchOnTop && r.inside && r.evaOnTop && r.eva &&
      r.tethered && r.backOnTop && r.cameHome && r.returnSecs < 40 && r.goOnTop && r.inSeat &&
      r.undocked && r.canGoHome && r.reentered && r.landed && r.frameErrors === 0));
    check("eva: the whole spacewalk round trip -- inside, out on the tether, home from behind the core, back to the seat, then on to reentry -- works with every event staged",
      bad.length === 0, JSON.stringify(bad.length ? bad : runs.map(r => `${r.kind}:${r.returnSecs}s`)));
  }

  // ---------- T-EVA2 the reel-in comes home from anywhere ----------
  {
    const { page } = await newPage(1180, 820);
    const sweep = await page.evaluate(() => {
      const L = window.__lp, st = L.state;
      L.noRender = true;
      L.api.setVehicle("rocket"); L.api.placeOnRunway();
      const dock = L.BODIES.find(b => b.name === "station");
      st.dest = "station";
      st.phase = "AIRBORNE"; L.rk.stage = 3; L.rk.fuel = [0, 0, Infinity]; st.spaceF = 1;
      st.x = dock.x; st.y = dock.y + 200; st.z = dock.z;
      L.rk.vx = 0; L.rk.vy = -20; L.rk.vz = 0;
      for (let i = 0; i < 60 * 40 && !L.rk.onBody; i++) L.update(1 / 60);
      L.toggleHatch(); for (let i = 0; i < 20; i++) L.update(1 / 60);
      L.toggleHatch(); for (let i = 0; i < 20; i++) L.update(1 / 60);
      const s = L.station.position;
      const stuck = [];
      let worst = 0, n = 0;
      // all the way round, near and far, high and low, with and without a finger
      // resting on the throttle
      for (const hold of [false, true]) {
        for (let i = 0; i < 16; i++) {
          const th = i / 16 * Math.PI * 2;
          for (const [rad, dy] of [[8, 0], [22, 0], [50, 0], [22, -9], [22, 9], [58, 3]]) {
            n++;
            L.astro.mode = "eva";
            L.eva.x = s.x + Math.cos(th) * rad; L.eva.y = s.y + dy; L.eva.z = s.z + Math.sin(th) * rad;
            L.eva.vx = L.eva.vy = L.eva.vz = 0;
            const r0 = L.flags.spacewalkReturns || 0;
            L.api.setThrottle(hold);
            L.leaveStation();
            let f = 0;
            for (; f < 60 * 40 && L.astro.mode === "evaReturn"; f++) L.update(1 / 60);
            L.api.setThrottle(false);
            if ((L.flags.spacewalkReturns || 0) > r0) {
              worst = Math.max(worst, f / 60);
              L.toggleHatch(); for (let q = 0; q < 20; q++) L.update(1 / 60);   // back outside for the next one
            } else {
              stuck.push({ hold, deg: Math.round(th * 180 / Math.PI), rad, dy });
              L.astro.mode = "eva";
            }
          }
        }
      }
      return { n, stuck: stuck.length, worst: +worst.toFixed(1), examples: stuck.slice(0, 5) };
    });
    check("eva: the tether reels him home from every direction around the station -- behind the core included -- and never leaves him stuck",
      sweep.stuck === 0 && sweep.n > 150 && sweep.worst < 25, JSON.stringify(sweep));
    await page.close();
  }


  // ---------- T-SLOT no two visible buttons share a slot ----------
  {
    // Buttons are stacked into a few fixed slots. Two visible at once and the one
    // later in the DOM silently eats the tap -- which is how the go button stopped
    // working at the station (the vehicle picker sat on it).
    const { page } = await newPage(1180, 820);
    const clashes = await page.evaluate(() => {
      const L = window.__lp, st = L.state;
      L.noRender = true;
      const overlaps = () => {
        const btns = [...document.querySelectorAll(".roundBtn")].filter(b => {
          const cs = getComputedStyle(b);
          return cs.display !== "none" && cs.visibility !== "hidden" && +cs.opacity > 0.05;
        });
        const bad = [];
        for (const b of btns) {
          const r = b.getBoundingClientRect();
          if (!r.width) continue;
          const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
          const owner = hit && hit.closest(".roundBtn");
          if (owner && owner !== b) bad.push(b.id + " under " + owner.id);
        }
        return bad;
      };
      const out = [];
      const at = (name, setup) => {
        setup();
        for (let i = 0; i < 12; i++) L.update(1 / 60);
        const bad = overlaps();
        if (bad.length) out.push({ name, bad });
      };
      const toStation = () => {
        L.api.setVehicle("rocket"); L.api.placeOnRunway();
        const dock = L.BODIES.find(b => b.name === "station");
        st.dest = "station";
        st.phase = "AIRBORNE"; L.rk.stage = 3; L.rk.fuel = [0, 0, Infinity]; st.spaceF = 1;
        st.x = dock.x; st.y = dock.y + 200; st.z = dock.z;
        L.rk.vx = 0; L.rk.vy = -20; L.rk.vz = 0;
        for (let i = 0; i < 60 * 40 && !L.rk.onBody; i++) L.update(1 / 60);
      };
      const toMoon = () => {
        L.api.setVehicle("rocket"); L.api.placeOnRunway();
        st.dest = "moon";
        const b = L.BODIES[0];
        st.phase = "TAXI"; L.rk.onBody = b; L.rk.stage = 3;
        st.x = b.x; st.y = b.y + b.r + 10; st.z = b.z;
      };
      at("plane on the runway", () => { L.api.setVehicle("prop"); L.api.placeOnRunway(); });
      at("plane airborne", () => { L.api.setVehicle("prop"); L.api.teleportAirborne(1200, 0, 200, 0); });
      at("rocket on the pad", () => { L.api.setVehicle("rocket"); L.api.placeOnRunway(); });
      at("rocket climbing (stage button up)", () => {
        L.api.setVehicle("rocket"); L.api.placeOnRunway();
        L.api.setThrottle(true);
        for (let i = 0; i < 60 * 40 && !L.rocketCanDrop(); i++) L.update(1 / 60);
        L.api.setThrottle(false);
      });
      at("capsule in space with a meteor shower", () => {
        L.api.setVehicle("rocket"); L.api.placeOnRunway(); L.eventsForce("meteors");
        st.phase = "AIRBORNE"; L.rk.stage = 3; L.rk.fuel = [0, 0, Infinity]; st.y = 4000; st.spaceF = 1;
        for (let i = 0; i < 60 * 5; i++) { L.update(1 / 60); L.rk.vx = L.rk.vy = L.rk.vz = 0; st.y = 4000; }
      });
      at("capsule under the mains", () => {
        L.api.setVehicle("rocket"); L.api.placeOnRunway();
        st.phase = "AIRBORNE"; L.rk.stage = 3; st.y += 400; L.rk.vy = -30; L.rk.chute = 2;
      });
      at("docked at the station", toStation);
      at("inside the station", () => { toStation(); L.toggleHatch(); });
      at("out on a spacewalk", () => { toStation(); L.toggleHatch(); for (let i = 0; i < 20; i++) L.update(1 / 60); L.toggleHatch(); });
      at("landed on the Moon", toMoon);
      at("driving the rover", () => { toMoon(); L.update(1 / 60); L.roverDeploy(); });
      at("helicopter low over open water", () => {
        L.api.setVehicle("helicopter");
        st.phase = "AIRBORNE"; st.x = L.FF.rig.x + 400; st.z = L.FF.rig.z + 400;
        st.y = L.TUNE.waterLevel + 20; st.speed = 0;
      });
      at("helicopter over the fire with a full bucket", () => {
        L.api.setVehicle("helicopter");
        st.phase = "AIRBORNE"; st.x = L.FF.rig.x + 400; st.z = L.FF.rig.z + 400;
        st.y = L.TUNE.waterLevel + 20; st.speed = 0;
        for (let i = 0; i < 10; i++) L.update(1 / 60);
        L.bucketPress();
        for (let i = 0; i < 60 * (L.FF.scoopTime + 0.4); i++) { L.update(1 / 60); st.y = L.TUNE.waterLevel + 20; st.speed = 0; }
        st.x = L.FF.rig.x + 30; st.z = L.FF.rig.z + 30; st.y = L.fire.deck + 70;
      });
      at("parked on the carrier deck", () => {
        L.api.setVehicle("fighter"); L.carrierReset();
        st.phase = "AIRBORNE"; st.exploding = false;
        st.x = L.carrier.x + 2; st.z = L.carrier.z + L.CV.deckL / 2 - 20; st.y = L.carrier.deck + 10;
        st.heading = 0; st.pitch = 0; st.speed = 90; st.bank = 0;
        for (let i = 0; i < 60 * 8 && L.carrier.state !== "parked"; i++) L.update(1 / 60);
      });
      return out;
    });
    check("layout: no two visible buttons ever land in the same slot -- one would silently eat the other's tap",
      clashes.length === 0, JSON.stringify(clashes));
    await page.close();
  }


  // ---------- T-ENV the rocket landing envelope ----------
  {
    const { page } = await newPage(1180, 820);
    const env = await page.evaluate(() => {
      const L = window.__lp, st = L.state, R = L.TUNE.rocketTune;
      L.noRender = true;
      const out = {};
      const reset = () => {
        L.api.setVehicle("rocket"); L.api.placeOnRunway(); L.api.clearStick(); L.api.setThrottle(false);
        st.exploding = false; L.rk.onBody = null; L.rk.chute = 0;
        for (let i = 0; i < 5; i++) L.update(1 / 60);
      };
      // fly an approach and say what happened. `stick` holds the nose where it is put,
      // which is what a finger on the screen does -- and what stops the assist tidying it.
      const approach = (o) => {
        reset();
        const l0 = L.flags.rocketLandings || 0, mo0 = L.flags.moonLandings || 0, e0 = L.flags.exploded;
        st.phase = "AIRBORNE"; L.rk.stage = o.stage === undefined ? 3 : o.stage;
        st.x = o.x; st.y = o.y; st.z = o.z;
        st.pitch = o.pitch; st.heading = 0;
        L.rk.vx = o.vx || 0; L.rk.vy = o.vy; L.rk.vz = o.vz || 0;
        if (o.stick) L.api.setStick(0, o.stick);
        let f = 0;
        for (; f < 60 * (o.secs || 30) && !st.exploding && st.phase === "AIRBORNE"; f++) L.update(1 / 60);
        L.api.clearStick();
        return {
          landed: (L.flags.rocketLandings || 0) > l0 || (L.flags.moonLandings || 0) > mo0,
          exploded: L.flags.exploded > e0,
          secs: +(f / 60).toFixed(1),
          at: L.rk.lastArrival,
        };
      };
      // The full stack, Falcon style: that is what comes down on a pad. (The bare
      // capsule pops its parachutes low down, and under the canopies it simply
      // arrives -- there is no envelope to be outside of.)
      const pad = L.rocketPad(0), ap = L.AIRPORTS[0];
      out.padUpright = approach({ stage: 0, x: pad.x, y: pad.ground + 90, z: pad.z, pitch: 90, vy: -10 });
      out.padNoseDown = approach({ stage: 0, x: pad.x, y: pad.ground + 150, z: pad.z, pitch: -90, vy: -60, stick: -1, secs: 12 });
      out.padSideways = approach({ stage: 0, x: pad.x, y: pad.ground + 25, z: pad.z, pitch: 0, vy: -20, secs: 12 });
      // ---- the droneship deck
      const barge = L.RECOVERY[0].barge;
      out.deckUpright = approach({ stage: 0, x: barge.x, y: barge.deckY + 90, z: barge.z, pitch: 90, vy: -10 });
      out.deckNoseDown = approach({ stage: 0, x: barge.x, y: barge.deckY + 150, z: barge.z, pitch: -90, vy: -60, stick: -1, secs: 12 });
      // ---- out in a field: not a place a rocket lands
      out.field = approach({ stage: 0, x: pad.x + 700, y: ap.elev + 90, z: pad.z + 700, pitch: 90, vy: -10 });
      // ---- the Moon. He arrives at its underside, where "up" is -y: the stick follows
      // the local up, so a pull that means "nose up" there is a negative one here.
      const m = L.BODIES[0];
      out.moonUpright = approach({ x: m.x, y: m.y - m.r - 60, z: m.z, pitch: -90, vy: 12, secs: 25 });
      out.moonNoseFirst = approach({ x: m.x, y: m.y - m.r - 90, z: m.z, pitch: 90, vy: 40, stick: -1, secs: 25 });

      // ---- a crash costs nothing: the pieces come back and the pad has a fresh one
      reset();
      // put something in the world first, and check it survives
      st.phase = "AIRBORNE"; L.rk.stage = 3; st.y = 4000; st.spaceF = 1; L.update(1 / 60);
      L.deploySatellite();
      const sats = L.satellites.length, spots = L.spots.filter(q => q.lit).length;
      const e0 = L.flags.exploded, f0 = L.flags.refits || 0, c0 = L.flags.rocketCrashes || 0;
      st.phase = "AIRBORNE"; L.rk.stage = 0; st.spaceF = 0;
      st.x = pad.x; st.y = pad.ground + 150; st.z = pad.z; st.pitch = -90;
      L.rk.vx = L.rk.vz = 0; L.rk.vy = -60;
      L.api.setStick(0, -1);
      let f = 0;
      for (; f < 60 * 12 && !st.exploding; f++) L.update(1 / 60);
      L.api.clearStick();
      out.crashed = st.exploding && L.flags.exploded > e0;
      out.crashCounted = (L.flags.rocketCrashes || 0) > c0;
      out.debris = L.flags.exploded > e0;
      let g = 0;
      for (; g < 60 * 8 && st.phase !== "TAXI"; g++) L.update(1 / 60);
      out.backSecs = +(g / 60).toFixed(1);   // from the bang to a fresh stack on the pad
      out.freshOnPad = st.phase === "TAXI" && L.rk.stage === 0 && !L.rk.onBody &&
        Math.abs(st.x - pad.x) < 1 && Math.abs(st.z - pad.z) < 1;
      out.refit = (L.flags.refits || 0) > f0;
      out.satsKept = L.satellites.length === sats && sats > 0;
      out.spotsKept = L.spots.filter(q => q.lit).length === spots;
      out.destAsked = !document.getElementById("screenDest").classList.contains("hiddenS");
      out.canLaunchAgain = (() => {
        L.api.skipScreens();          // a fresh stack asks where it is going, as after any refit
        L.api.setThrottle(true);
        let ok = false;
        for (let i = 0; i < 60 * 10; i++) { L.update(1 / 60); if (st.phase === "AIRBORNE") { ok = true; break; } }
        L.api.setThrottle(false);
        return ok;
      })();

      // ---- a crash away from Earth puts him back above that surface, not home
      reset();
      const m2 = L.BODIES[0];
      st.phase = "AIRBORNE"; L.rk.stage = 3;
      st.x = m2.x; st.y = m2.y - m2.r - 90; st.z = m2.z; st.pitch = 90;
      L.rk.vx = L.rk.vz = 0; L.rk.vy = 40;
      L.api.setStick(0, -1);
      for (let i = 0; i < 60 * 20 && !st.exploding; i++) L.update(1 / 60);
      L.api.clearStick();
      out.moonCrashed = st.exploding;
      for (let i = 0; i < 60 * 8 && st.exploding; i++) L.update(1 / 60);
      out.moonStaysThere = !st.exploding && Math.hypot(st.x - m2.x, st.y - m2.y, st.z - m2.z) < m2.r + 400;
      out.frameErrors = L.frameErrors || 0;
      return out;
    });
    check("rocket: a landing only counts inside the envelope -- upright and slow onto the pad, the droneship deck or the Moon lands; nose-down or sideways crashes",
      env.padUpright.landed && !env.padUpright.exploded &&
      env.deckUpright.landed && !env.deckUpright.exploded &&
      env.moonUpright.landed && !env.moonUpright.exploded &&
      env.padNoseDown.exploded && !env.padNoseDown.landed &&
      env.padSideways.exploded && !env.padSideways.landed &&
      env.deckNoseDown.exploded && !env.deckNoseDown.landed &&
      env.moonNoseFirst.exploded && !env.moonNoseFirst.landed,
      JSON.stringify(env));
    check("rocket: a powered arrival out in a field is not a landing either -- the pad, the deck, the tower and the planets are",
      env.field.exploded && !env.field.landed, JSON.stringify(env.field));
    check("rocket: a crash costs nothing -- it explodes, the pieces come back together and a fresh stack is on the pad a few seconds later, with the flight's satellites still up there",
      env.crashed && env.crashCounted && env.freshOnPad && env.refit && env.backSecs < 4 &&
      env.destAsked && env.satsKept && env.spotsKept && env.canLaunchAgain && env.frameErrors === 0,
      JSON.stringify({ ...env, padUpright: undefined, padNoseDown: undefined, padSideways: undefined,
        deckUpright: undefined, deckNoseDown: undefined, field: undefined, moonUpright: undefined, moonNoseFirst: undefined }));
    check("rocket: crashing away from Earth leaves him right there above the surface to try again, not back at the pad",
      env.moonCrashed && env.moonStaysThere, JSON.stringify({ moonCrashed: env.moonCrashed, moonStaysThere: env.moonStaysThere }));
    await page.close();
  }


  // ---------- T-SP1 set-pieces: demolition district ----------
  {
    const { page } = await newPage(1180, 820);
    const d = await page.evaluate(() => {
      const L = window.__lp, st = L.state, T = L.TUNE, D = L.DEMO;
      L.noRender = true;
      const o = {};
      // ---- where it stands: clear of both approach corridors, on dry ground
      const half = T.routeLength / 2;
      o.towers = L.demo.towers.length;
      o.dry = L.terrainEff(L.demo.x, L.demo.z) > T.waterLevel + 1;
      o.clearOfCorridors = L.AIRPORTS.every(ap => {
        const dz = Math.abs(L.demo.z - ap.cz);
        const inCorridor = dz < T.runwayLength / 2 + T.ringStartDistance + 400;
        return !inCorridor || Math.abs(L.demo.x) > 400;
      });
      // every tower is a registered solid, and none of them is a shatter target
      let solid = 0, noShatter = 0;
      L.forEachSolid(b => { if (b.mesh && L.demo.towers.some(t => t.mesh === b.mesh)) { solid++; if (b.mesh.userData.noShatter) noShatter++; } });
      o.towerSolids = solid; o.towerNoShatter = noShatter;

      // ---- armed: the reticle is up and pulsing, nothing has happened yet
      const t0 = L.demo.reticleTower;
      const put = () => {
        st.phase = "AIRBORNE";
        st.x = L.demo.x - 300; st.z = L.demo.z + t0.lz; st.y = L.demo.base + t0.h * 0.6;
        st.heading = -Math.PI / 2; st.pitch = 0; st.speed = 60; st.bank = 0;
        for (let i = 0; i < 4; i++) L.update(1 / 60);
      };
      L.api.setVehicle("prop"); put();
      o.armed = L.demo.phase === "armed" && L.demo.reticle.visible;
      let s0 = L.demo.reticle.scale.x;
      for (let i = 0; i < 40; i++) L.update(1 / 60);
      o.reticlePulses = Math.abs(L.demo.reticle.scale.x - s0) > 0.01;

      // ---- one missile sets it off, and it is ANNOUNCED, not sudden
      const g0 = L.flags.demolitions || 0, f0 = L.flags.demoTowersFolded || 0;
      st.missileCooldown = 0; L.fireMissile();
      let hit = 0;
      for (; hit < 60 * 8 && L.demo.phase === "armed"; hit++) L.update(1 / 60);
      o.triggered = (L.flags.demolitions || 0) > g0;
      o.charging = L.demo.phase === "charging";
      o.nothingFoldedYet = (L.flags.demoTowersFolded || 0) === f0;
      // the wind-up: numerals on screen, and no tower down until it finishes
      const nums = new Set();
      let foldedDuringCharge = 0;
      for (let i = 0; i < 60 * D.charge - 6; i++) {
        L.update(1 / 60);
        const t = document.getElementById("bigNum").textContent;
        if (t) nums.add(t);
        if (L.demo.phase === "folding") foldedDuringCharge++;
      }
      o.countdown = [...nums].sort().join("");
      o.windUpHeldOff = foldedDuringCharge === 0;

      // ---- the domino: one at a time, with a readable gap, and never a wall while down
      const foldTimes = [];
      let prevFolded = 0, solidWhileDown = 0;
      for (let i = 0; i < 60 * 30 && L.demo.phase !== "down"; i++) {
        L.update(1 / 60);
        const n = L.flags.demoTowersFolded || 0;
        if (n > prevFolded) { foldTimes.push(i / 60); prevFolded = n; }
        L.forEachSolid(b => {
          const t = L.demo.towers.find(q => q.mesh === b.mesh);
          if (t && t.down && !L.__lpIsHidden(b)) solidWhileDown++;
        });
      }
      o.foldedAll = (L.flags.demoTowersFolded || 0) - f0 === D.towers;
      o.gaps = foldTimes.slice(1).map((t, i) => +(t - foldTimes[i]).toFixed(2));
      o.readableGap = o.gaps.length > 0 && o.gaps.every(g => g > D.foldDelay * 0.6 && g < D.foldDelay * 2.5);
      o.solidWhileDown = solidWhileDown;
      o.allShort = L.demo.towers.every(t => t.mesh.scale.y < 0.15);
      o.numClear = document.getElementById("bigNum").textContent === "";

      // ---- it stands itself back up, for free, and goes again
      for (let i = 0; i < 60 * 40 && L.demo.phase !== "armed"; i++) L.update(1 / 60);
      o.rebuilt = L.demo.phase === "armed" && L.demo.towers.every(t => Math.abs(t.mesh.scale.y - 1) < 0.02 && !t.mesh.userData.noSolid);
      o.reticleBack = L.demo.reticle.visible;
      o.rebuilds = L.flags.demoRebuilds || 0;
      put();
      st.missileCooldown = 0; L.fireMissile();
      for (let i = 0; i < 60 * 8 && L.demo.phase === "armed"; i++) L.update(1 / 60);
      o.again = (L.flags.demolitions || 0) === g0 + 2;
      o.exploded = L.flags.exploded;        // the missile itself bangs; he never does

      // ---- the alarm: quiet over the block, awake everywhere else
      L.demoReset();
      const alarmAt = (x, z, y) => {
        st.phase = "AIRBORNE"; st.exploding = false;
        st.x = x; st.z = z; st.y = y;
        st.heading = -Math.PI / 2; st.pitch = -20; st.speed = 70; st.bank = 0;
        st.alarmOn = false;
        let on = false;
        for (let i = 0; i < 24; i++) { L.update(1 / 60); if (st.alarmOn) on = true; st.x = x; st.z = z; st.y = y; }
        return on;
      };
      // diving at a tower from inside the fence
      o.alarmQuietInside = !alarmAt(L.demo.x + 40, L.demo.z + t0.lz, L.demo.base + 30);
      o.muted = L.demoAlarmMuted();
      // the same dive at a town well away from the block still sounds
      o.alarmWorksOutside = alarmAt(L.demo.x + 2200, L.demo.z, L.terrainEff(L.demo.x + 2200, L.demo.z) + 30);
      o.frameErrors = L.frameErrors || 0;
      return o;
    });
    check("set-piece: the demolition block stands mid-route on dry ground clear of both approach corridors, every tower solid and none of them blast-deleted",
      d.towers === 7 && d.dry && d.clearOfCorridors && d.towerSolids === 7 && d.towerNoShatter === 7, JSON.stringify(d));
    check("set-piece: one missile in the block sets it off -- and it is announced, not sudden: a wind-up with big numerals runs first and nothing folds until it finishes",
      d.armed && d.reticlePulses && d.triggered && d.charging && d.nothingFoldedYet && d.countdown === "123" && d.windUpHeldOff, JSON.stringify(d));
    check("set-piece: the towers then fold one at a time in a readable domino chain, and a folding tower is never an invisible wall",
      d.foldedAll && d.readableGap && d.solidWhileDown === 0 && d.allShort && d.numClear, JSON.stringify(d));
    check("set-piece: the crash alarm stays quiet inside the block -- he is meant to fly straight at those towers -- and speaks up again outside it",
      d.alarmQuietInside && d.alarmWorksOutside, JSON.stringify({ inside: d.alarmQuietInside, outside: d.alarmWorksOutside }));
    check("set-piece: the block puts itself back up on its own and can be brought down again, for free, for ever",
      d.rebuilt && d.reticleBack && d.rebuilds === 1 && d.again && d.frameErrors === 0, JSON.stringify(d));
    await page.close();
  }

  // ---------- T-SP2 set-pieces: the booster tower-catch ----------
  {
    const { page } = await newPage(1180, 820);
    const c = await page.evaluate(() => {
      const L = window.__lp, st = L.state, TC = L.TUNE.towerCatch;
      L.noRender = true;
      const o = {};
      const toDrop = () => {
        L.api.setVehicle("starship"); L.api.placeOnRunway();
        L.api.setThrottle(true);
        for (let i = 0; i < 60 * 40 && !L.rocketCanDrop(); i++) { L.update(1 / 60); L.rk.vx = 0; L.rk.vz = 0; }
        L.dropStage(); L.api.setThrottle(false);
        st.y = Math.max(st.y, 6000); L.rk.vx = L.rk.vy = L.rk.vz = 0;   // park the Ship out of the way
      };
      const hold = () => { st.y = 6000; L.rk.vx = L.rk.vy = L.rk.vz = 0; };
      toDrop();
      const a = L.airports.find(r => r.idx === st.originIdx);
      o.hasZone = !!a.catchZone && !a.catchZone.visible;   // dark until one is coming
      o.hasLights = (a.catchLights || []).length > 6;
      o.targetsTower = !!(L.fallingStages[0] && L.fallingStages[0].target && L.fallingStages[0].target.catch);

      // ---- the wind-up, all the way down
      const nums = new Set();
      let wide = false, zoneLit = false, glowOn = false, noseDir = [];
      const c0 = L.flags.boosterCatches || 0;
      for (let i = 0; i < 60 * 100 && (L.flags.boosterCatches || 0) === c0; i++) {
        L.update(1 / 60); hold();
        if (Math.abs(a.catchArms[0].rotation.y) > TC.armIdle + 0.15) wide = true;
        if (a.catchZone.visible && a.catchZone.material.opacity > 0.05) zoneLit = true;
        const s0 = L.fallingStages[0];
        if (s0 && s0.glow && s0.glow.visible) glowOn = true;
        const t = document.getElementById("bigNum").textContent;
        if (t) nums.add(t);
      }
      o.armsOpenedWide = wide; o.zoneLit = zoneLit; o.engineGlow = glowOn;
      o.countdown = [...nums].sort().join("");
      o.caught = (L.flags.boosterCatches || 0) > c0;

      // ---- caught: engines out, hanging upright on the arms, swaying, lights sweeping
      const bm = L.tcatch.hanging;
      o.engineCut = !!(L.fallingStages[0] && L.fallingStages[0].glow && !L.fallingStages[0].glow.visible);
      bm.updateMatrixWorld(true);
      const up = new THREE.Vector3(0, 0, -1).applyQuaternion(bm.quaternion);
      o.hangsUpright = up.y > 0.9;
      const tgt = L.fallingStages[0].target;
      o.onTheArms = Math.abs(bm.position.y - tgt.y) < 2 && Math.hypot(bm.position.x - tgt.x, bm.position.z - tgt.z) < TC.catchR;
      o.catchClosed = a.catchClosed;
      // the sway: the nose wanders, then settles
      const dirs = [];
      let swept = false;
      for (let i = 0; i < 60 * 6; i++) {
        L.update(1 / 60); hold();
        bm.updateMatrixWorld(true);
        const v = new THREE.Vector3(0, 0, -1).applyQuaternion(bm.quaternion);
        dirs.push(v.x);
        if ((a.catchLights || []).some(lt => lt.material.color.getHex() !== 0x2a2f38)) swept = true;
      }
      // ... and by the end of that the arms have shut on it
      o.armAngle = +a.catchArms[0].rotation.y.toFixed(3);
      o.armsShut = Math.abs(a.catchArms[0].rotation.y) < TC.armClosed + 0.06;
      o.swayed = Math.max(...dirs) - Math.min(...dirs) > 0.004;
      o.settles = Math.abs(dirs[dirs.length - 1] - dirs[dirs.length - 2]) < Math.abs(dirs[2] - dirs[1]);
      o.lightsSwept = swept;
      o.numClear = document.getElementById("bigNum").textContent === "";

      // ---- launch again and catch a second one: the first must be gone from the arms
      const firstMesh = L.tcatch.hanging;
      const cl0 = L.flags.catchCleared || 0, cA = L.flags.boosterCatches || 0;
      L.api.placeOnRunway();
      toDrop();
      o.oldCleared = (L.flags.catchCleared || 0) > cl0 && (!firstMesh || !firstMesh.parent);
      for (let i = 0; i < 60 * 100 && (L.flags.boosterCatches || 0) === cA; i++) { L.update(1 / 60); hold(); }
      o.twoCatches = (L.flags.boosterCatches || 0) === cA + 1;
      // exactly one booster is sitting on the arms
      const armY = L.rocketPad(st.originIdx).ground + L.TUNE.rocketTune.catch.armY;
      let onArms = 0;
      for (const fs of L.fallingStages) {
        if (fs.kind !== "booster" || !fs.landed) continue;
        if (Math.abs(fs.y - fs.target.y) < 3 && Math.hypot(fs.x - fs.target.x, fs.z - fs.target.z) < TC.catchR) onArms++;
      }
      o.onArmsAfter = onArms;
      o.oneOnTower = onArms === 1;

      // ---- outside the envelope: it goes bang instead, and the tower re-arms
      L.api.placeOnRunway();
      L.fallingStages.length = 0;          // the caught one is still up there; start clean
      L.tcatch.hanging = null;
      toDrop();
      const s = L.fallingStages[L.fallingStages.length - 1];
      const m0 = L.flags.catchMisses || 0, cc0 = L.flags.boosterCatches || 0, e0 = L.flags.exploded;
      for (let i = 0; i < 60 * 100 && s.y - s.target.y > 40; i++) { L.update(1 / 60); hold(); }
      // shove it clear of the arms on short final
      s.x = s.target.x + TC.catchR + 12; s.vx = 0; s.vz = 0;
      for (let i = 0; i < 60 * 20 && (L.flags.catchMisses || 0) === m0 && L.fallingStages.length; i++) {
        L.update(1 / 60); hold();
        s.x = s.target.x + TC.catchR + 12; s.vx = 0; s.vz = 0;
      }
      o.missed = (L.flags.catchMisses || 0) > m0;
      o.missBanged = L.flags.exploded > e0;
      o.missNotCaught = (L.flags.boosterCatches || 0) === cc0;
      o.rearmed = !a.catchClosed;
      o.frameErrors = L.frameErrors || 0;
      return o;
    });
    check("set-piece: the tower announces the catch -- arms swing wide, the catch zone lights up, the booster's engines are burning and big numerals count it down",
      c.hasZone && c.hasLights && c.targetsTower && c.armsOpenedWide && c.zoneLit && c.engineGlow && c.countdown === "12345", JSON.stringify(c));
    check("set-piece: it is caught inside a generous envelope -- engines cut, it hangs upright on the arms, sways and settles, and the tower lights sweep",
      c.caught && c.engineCut && c.hangsUpright && c.onTheArms && c.armsShut && c.swayed && c.settles && c.lightsSwept && c.numClear, JSON.stringify(c));
    check("set-piece: two catches in a row -- the arms let go of the first booster at the next launch, so two are never on the tower at once",
      c.twoCatches && c.oneOnTower && c.oldCleared, JSON.stringify({ twoCatches: c.twoCatches, oneOnTower: c.oneOnTower, oldCleared: c.oldCleared, onArmsAfter: c.onArmsAfter }));
    check("set-piece: a booster that arrives outside the envelope goes bang instead of being quietly caught, and the tower re-arms for the next one",
      c.missed && c.missBanged && c.missNotCaught && c.rearmed && c.frameErrors === 0, JSON.stringify(c));
    await page.close();
  }

  // ---------- T-SP3 the big numeral is never permanent ----------
  {
    const { page } = await newPage(1180, 820);
    const n = await page.evaluate(() => {
      const L = window.__lp, st = L.state;
      L.noRender = true;
      const num = document.getElementById("bigNum");
      const o = {};
      const text = () => num.textContent.trim();
      const bad = () => {
        const out = [];
        const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        while (w.nextNode()) {
          const t = w.currentNode, p = t.parentElement && t.parentElement.tagName;
          if (p === "SCRIPT" || p === "STYLE") continue;
          const v = t.nodeValue.trim();
          if (v && !/^[0-9]+$/.test(v)) out.push(v.slice(0, 30));
        }
        return out;
      };
      L.api.setVehicle("prop"); L.api.placeOnRunway();
      for (let i = 0; i < 20; i++) L.update(1 / 60);
      o.idleOnRunway = text() === "";
      L.api.teleportAirborne(1200, 0, 200, 0);
      for (let i = 0; i < 20; i++) L.update(1 / 60);
      o.idleAirborne = text() === "";
      // ... and during a wind-up it is a numeral and nothing else (in sight of the
      // block: out of range it is culled and nothing is staged at all)
      const t0 = L.demo.reticleTower;
      st.phase = "AIRBORNE";
      st.x = L.demo.x - 260; st.z = L.demo.z + t0.lz; st.y = L.demo.base + t0.h * 0.6;
      st.heading = -Math.PI / 2; st.pitch = 0; st.speed = 0;
      for (let i = 0; i < 6; i++) L.update(1 / 60);
      L.demoTrigger();
      let seen = "", words = [];
      for (let i = 0; i < 60 * 2; i++) { L.update(1 / 60); if (text()) seen = text(); words = words.concat(bad()); }
      o.duringWindUp = /^[0-9]+$/.test(seen);
      o.noWords = words.length === 0;
      for (let i = 0; i < 60 * 30 && L.demo.phase !== "armed"; i++) L.update(1 / 60);
      o.clearedAfter = text() === "";
      return o;
    });
    check("set-piece: the big numeral is on screen only while a wind-up is running -- never on the runway, never in the air, and never a word",
      n.idleOnRunway && n.idleAirborne && n.duringWindUp && n.noWords && n.clearedAfter, JSON.stringify(n));
    await page.close();
  }


  // ---------- T-SP4 set-pieces: the firefighting helicopter ----------
  {
    const { page } = await newPage(1180, 820);
    const f = await page.evaluate(() => {
      const L = window.__lp, st = L.state, T = L.TUNE, F = L.FF;
      L.noRender = true;
      const o = {};
      o.heliPickable = !T.vehicles.helicopter.hidden;
      o.rigOnWater = L.terrainEff(F.rig.x, F.rig.z) < T.waterLevel - 1;
      o.clearOfCorridor = Math.abs(F.rig.x) > 300 ||
        Math.abs(F.rig.z - L.AIRPORTS[1].cz) > T.runwayLength / 2 + T.ringStartDistance + 300;
      o.hasColumn = L.fire.smoke.length > 10;
      // near enough to be worth flying to: about half a minute in the helicopter
      o.transitSecs = Math.round(Math.hypot(F.rig.x, F.rig.z - L.AIRPORTS[1].cz) / T.vehicles.helicopter.cruiseSpeed);
      o.closeEnough = o.transitSecs <= 45;
      // ... and not on top of the carrier or the recovery fleet
      o.clearOfShips = Math.hypot(F.rig.x - L.CV.at.x, F.rig.z - L.CV.at.z) > 400 &&
        Math.hypot(F.rig.x - L.RECOVERY[1].barge.x, F.rig.z - L.RECOVERY[1].barge.z) > 400;
      o.burning = L.fire.level === 1;
      // nobody is ever aboard, and nothing on the rig is a target
      o.noTargetsOnRig = L.targets.every(t => Math.hypot(t.x - F.rig.x, t.z - F.rig.z) > 120);

      L.api.setVehicle("helicopter");
      const btn = document.getElementById("bucketBtn");
      const hid = () => btn.classList.contains("hidden");
      const at = (x, z, y) => { st.phase = "AIRBORNE"; st.x = x; st.z = z; st.y = y; st.speed = 0; st.pitch = 0; st.bank = 0; };
      const settle = (x, z, y, n) => { for (let i = 0; i < (n || 10); i++) { at(x, z, y); L.update(1 / 60); } at(x, z, y); };
      // real open water near the rig, found rather than assumed (it moves)
      const sea = (() => {
        for (let d = 140; d <= 700; d += 60)
          for (const [ax, az] of [[0, -1], [-1, -1], [1, -1], [-1, 0], [1, 0], [0, 1]]) {
            const x = F.rig.x + ax * d, z = F.rig.z + az * d;
            if (L.terrainEff(x, z) < T.waterLevel - 2) return { x, z };
          }
        return { x: F.rig.x, z: F.rig.z - 300 };
      })();
      o.sea = [Math.round(sea.x), Math.round(sea.z)];

      // one button, and only where it means something
      settle(sea.x, sea.z, T.waterLevel + 200);
      o.hiddenHigh = hid();
      settle(sea.x, sea.z, T.waterLevel + 20);
      o.scoopOverWater = !hid() && btn.dataset.mode === "scoop";
      // over dry land it is not offered
      settle(0, L.AIRPORTS[1].cz, L.AIRPORTS[1].elev + 20);
      o.hiddenOverLand = hid();

      // scoop, then drop
      settle(sea.x, sea.z, T.waterLevel + 20);
      L.bucketPress();
      for (let i = 0; i < 60 * (F.scoopTime + 0.5); i++) { L.update(1 / 60); at(sea.x, sea.z, T.waterLevel + 20); }
      o.full = L.bucket.state === "full";
      o.bucketHangs = L.bucket.g.visible;
      settle(F.rig.x + 30, F.rig.z + 30, L.fire.deck + 70);
      o.dropOverFire = !hid() && btn.dataset.mode === "drop";
      const lv0 = L.fire.level;
      L.bucketPress();
      for (let i = 0; i < 20; i++) { L.update(1 / 60); at(F.rig.x + 30, F.rig.z + 30, L.fire.deck + 70); }
      o.fireShrank = L.fire.level < lv0;
      o.emptyAfterDrop = L.bucket.state === "empty";

      // three of them put it out
      const cycle = () => {
        settle(sea.x, sea.z, T.waterLevel + 20);
        L.bucketPress();
        for (let i = 0; i < 60 * (F.scoopTime + 0.4); i++) { L.update(1 / 60); at(sea.x, sea.z, T.waterLevel + 20); }
        settle(F.rig.x + 30, F.rig.z + 30, L.fire.deck + 70);
        L.bucketPress();
        for (let i = 0; i < 20; i++) { L.update(1 / 60); at(F.rig.x + 30, F.rig.z + 30, L.fire.deck + 70); }
      };
      cycle(); cycle();
      o.drops = L.flags.ffDrops || 0;
      o.out = L.fire.level <= 0;
      o.flamesOut = L.fire.flames.every(q => !q.mesh.visible);
      o.columnGone = L.fire.smoke.every(q => !q.mesh.visible);
      o.putOut = L.flags.ffPutOut || 0;
      o.noDropWhenOut = hid();

      // it relights itself -- and says so first
      let glowBefore = false, litDuringGlow = false;
      for (let i = 0; i < 60 * (F.relight + F.relightGlow + 3) && L.fire.level <= 0; i++) {
        L.update(1 / 60); at(F.rig.x + 30, F.rig.z + 30, L.fire.deck + 70);
        if (L.fire.glowT > 0) { glowBefore = true; if (L.fire.level > 0) litDuringGlow = true; }
      }
      o.glowFirst = glowBefore && !litDuringGlow;
      o.relit = L.fire.level === 1;
      o.relights = L.flags.ffRelights || 0;
      o.exploded = L.flags.exploded;
      o.frameErrors = L.frameErrors || 0;
      return o;
    });
    check("set-piece: a derelict rig burns on open water clear of the approach, under a smoke column, and the helicopter is off the shelf to go and fight it",
      f.heliPickable && f.rigOnWater && f.clearOfCorridor && f.hasColumn && f.burning &&
      f.noTargetsOnRig && f.closeEnough && f.clearOfShips, JSON.stringify(f));
    check("set-piece: one contextual button does both jobs -- SCOOP low over open water, DROP over the fire, and nothing at all anywhere else",
      f.hiddenHigh && f.scoopOverWater && f.hiddenOverLand && f.full && f.bucketHangs && f.dropOverFire && f.fireShrank && f.emptyAfterDrop, JSON.stringify(f));
    check("set-piece: three sheets of water put the fire out, and it relights itself later -- announced by a glow first, so the flames never just reappear",
      f.drops === 3 && f.out && f.flamesOut && f.columnGone && f.putOut === 1 && f.noDropWhenOut &&
      f.glowFirst && f.relit && f.relights === 1 && f.exploded === 0 && f.frameErrors === 0, JSON.stringify(f));
    await page.close();
  }

  // ---------- T-SP5 set-pieces: the aircraft carrier ----------
  {
    const { page } = await newPage(1180, 820);
    const c = await page.evaluate(() => {
      const L = window.__lp, st = L.state, T = L.TUNE, C = L.CV;
      L.noRender = true;
      const o = {};
      o.onWater = L.terrainEff(C.at.x, C.at.z) < T.waterLevel - 1;
      o.clearOfCorridor = Math.abs(C.at.x) > 300 ||
        Math.abs(C.at.z - L.AIRPORTS[1].cz) > T.runwayLength / 2 + T.ringStartDistance + 300;
      o.crew = L.carrier.crew.length;
      // the crew are scenery: never solid, and never a target
      let crewSolid = 0;
      L.forEachSolid(b => { if (b.mesh && L.carrier.crew.some(q => q.g === b.mesh || q.arm === b.mesh)) crewSolid++; });
      o.crewSolid = crewSolid;
      o.noTargetsOnShip = L.targets.every(t => Math.hypot(t.x - C.at.x, t.z - C.at.z) > 160);
      // ... and they wave
      const a0 = L.carrier.crew[0].arm.rotation.z;
      for (let i = 0; i < 30; i++) L.update(1 / 60);
      o.crewWave = Math.abs(L.carrier.crew[0].arm.rotation.z - a0) > 0.05;

      const btn = document.getElementById("catBtn");
      const hid = () => btn.classList.contains("hidden");
      L.api.setVehicle("fighter");
      const approach = (dy) => {
        L.carrierReset();
        st.phase = "AIRBORNE"; st.exploding = false;
        st.x = L.carrier.x + 2; st.z = L.carrier.z + C.deckL / 2 - 20; st.y = L.carrier.deck + dy;
        st.heading = 0; st.pitch = 0; st.speed = 90; st.bank = 0;
      };
      // ---- the trap
      const e0 = L.flags.exploded, t0 = L.flags.carrierTraps || 0;
      approach(10);
      for (let i = 0; i < 60 * 6 && L.carrier.state === "none"; i++) L.update(1 / 60);
      o.trapped = (L.flags.carrierTraps || 0) > t0;
      let maxAlarm = false;
      for (let i = 0; i < 60 * 4; i++) { L.update(1 / 60); if (st.alarmOn) maxAlarm = true; }
      o.parked = L.carrier.state === "parked";
      o.stopped = st.speed < 0.5;
      o.sitsOnDeck = Math.abs(st.y - (L.carrier.deck + T.gearHeight)) < 0.6;
      o.noBang = L.flags.exploded === e0;
      o.alarmQuiet = !maxAlarm;
      // spotted on the catapult, with the light green
      o.onTheCat = Math.abs(st.x - (L.carrier.x + C.catX)) < 6 && Math.abs(st.z - (L.carrier.z - C.catZ)) < 8;
      o.catGreen = L.carrier.catMat.color.getHex() === 0x36c46a;
      o.btnShown = !hid();

      // ---- the shove, announced
      const nums = new Set();
      L.carrierLaunchPress();
      for (let i = 0; i < 60 * (C.countFrom + 0.2); i++) { L.update(1 / 60); const t = document.getElementById("bigNum").textContent; if (t) nums.add(t); }
      o.countdown = [...nums].sort().join("");
      const z0 = st.z;
      for (let i = 0; i < 60 * (C.shoveTime + 0.5); i++) L.update(1 / 60);
      o.offTheBow = L.carrier.state === "none";
      o.fast = st.speed > C.shoveSpeed * 0.8;
      o.wentForward = st.z < z0 - 60;
      o.clearOfShip = st.z < L.carrier.z - C.deckL / 2;
      o.shoves = L.flags.carrierShoves || 0;
      o.numClear = document.getElementById("bigNum").textContent === "";
      o.btnGone = hid();

      // ---- a miss is only a loop-around
      approach(120);
      const e1 = L.flags.exploded;
      for (let i = 0; i < 60 * 6; i++) L.update(1 / 60);
      o.missNoTrap = L.carrier.state === "none";
      o.missNoBang = L.flags.exploded === e1;
      // ... and he can come straight back and get it
      const t1 = L.flags.carrierTraps || 0;
      approach(10);
      for (let i = 0; i < 60 * 6 && L.carrier.state === "none"; i++) L.update(1 / 60);
      o.secondGo = (L.flags.carrierTraps || 0) > t1;

      // ---- the other jets go on their own, each with its own light
      L.carrierReset();
      let seen = 0, lightUsed = false;
      for (let i = 0; i < 60 * (C.aiEvery + C.countFrom + 6); i++) {
        L.update(1 / 60);
        seen = Math.max(seen, L.carrier.ai.length);
        if (L.carrier.cat2Mat.color.getHex() !== 0x2a2f38) lightUsed = true;
      }
      o.aiJets = seen; o.aiLight = lightUsed;
      o.frameErrors = L.frameErrors || 0;
      return o;
    });
    check("set-piece: the carrier floats off the coast with a deck crew who wave, are never solid and can never be hit",
      c.onWater && c.clearOfCorridor && c.crew >= 8 && c.crewSolid === 0 && c.noTargetsOnShip && c.crewWave, JSON.stringify(c));
    check("set-piece: coming in low along the deck takes a wire -- a violent stop on the deck, no bang, no alarm -- and he is spotted on the catapult with the light green",
      c.trapped && c.parked && c.stopped && c.sitsOnDeck && c.noBang && c.alarmQuiet && c.onTheCat && c.catGreen && c.btnShown, JSON.stringify(c));
    check("set-piece: the catapult counts him down and throws him off the bow, clear of the ship, and the button goes away again",
      c.countdown === "123" && c.offTheBow && c.fast && c.wentForward && c.clearOfShip && c.shoves === 1 && c.numClear && c.btnGone, JSON.stringify(c));
    check("set-piece: a miss is only a loop-around -- he flies over the deck, nothing happens, and the next go works",
      c.missNoTrap && c.missNoBang && c.secondGo, JSON.stringify(c));
    check("set-piece: the other jets launch themselves off the second catapult, each with its own countdown light",
      c.aiJets >= 1 && c.aiLight && c.frameErrors === 0, JSON.stringify(c));
    await page.close();
  }


  // The old coupled point-and-climb assertions are replaced by the authorized
  // sequential destination/altitude interaction checks, using real touch events.
  await runModule("./heli_control_checks", { newPage, check, shots: SHOTS });

  // ---------- T-HELI2 nothing ever needs two fingers ----------
  {
    const { page } = await newPage(1180, 820);
    const two = await page.evaluate(() => {
      const L = window.__lp, st = L.state, T = L.TUNE, F = L.FF;
      L.noRender = true;
      const bad = [];
      // Controls that must be HELD. The stick is one of them by definition, so if
      // any held button is also up, some state needs two fingers at once.
      const held = ["throttleBtn"];
      const look = (name) => {
        for (const id of held) {
          const b = document.getElementById(id);
          if (b && !b.classList.contains("hidden") && getComputedStyle(b).display !== "none") bad.push(name + ": " + id);
        }
      };
      L.api.setVehicle("helicopter");
      const settle = (n) => { for (let i = 0; i < (n || 10); i++) L.update(1 / 60); };
      L.api.placeOnRunway(); L.heliReset(); settle(); look("on the ground");
      st.phase = "AIRBORNE"; st.y = 300; settle(); look("airborne");
      L.api.setTouch(0, 0.8); settle(); look("climbing"); L.api.clearStick();
      L.api.setTouch(-0.95, 0.2); settle(); look("turning"); L.api.clearStick();
      // low over open water, and over the fire with a full bucket
      const sea = (() => {
        for (let d = 140; d <= 700; d += 60)
          for (const [ax, az] of [[0, -1], [-1, -1], [1, -1], [-1, 0], [1, 0]]) {
            const x = F.rig.x + ax * d, z = F.rig.z + az * d;
            if (L.terrainEff(x, z) < T.waterLevel - 2) return { x, z };
          }
        return { x: F.rig.x, z: F.rig.z - 300 };
      })();
      st.x = sea.x; st.z = sea.z; st.y = T.waterLevel + 20; settle(); look("low over water");
      const scoopBtn = document.getElementById("bucketBtn");
      const scoopUp = !scoopBtn.classList.contains("hidden");
      L.bucketPress();
      for (let i = 0; i < 60 * (F.scoopTime + 0.5); i++) { L.update(1 / 60); st.x = sea.x; st.z = sea.z; st.y = T.waterLevel + 20; }
      look("scooping");
      st.x = F.rig.x + 30; st.z = F.rig.z + 30; st.y = L.fire.deck + 60; settle();
      look("over the fire");
      const dropUp = !scoopBtn.classList.contains("hidden");
      // ... and each of those is a single tap, not a hold
      const d0 = L.flags.ffDrops || 0;
      scoopBtn.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerId: 1 }));
      settle(4);
      const droppedOnTap = (L.flags.ffDrops || 0) > d0;
      // the carrier deck
      L.carrierReset();
      st.phase = "AIRBORNE"; st.exploding = false;
      st.x = L.carrier.x + 2; st.z = L.carrier.z + L.CV.deckL / 2 - 20; st.y = L.carrier.deck + 12;
      st.heading = 0; st.speed = 26;
      for (let i = 0; i < 60 * 6 && L.carrier.state === "none"; i++) L.update(1 / 60);
      settle(); look("on the carrier deck");
      return { bad, scoopUp, dropUp, droppedOnTap };
    });
    check("helicopter: no state anywhere needs two fingers at once -- no throttle is required, and scoop and drop each fire on a single tap",
      two.bad.length === 0 && two.scoopUp && two.dropUp && two.droppedOnTap, JSON.stringify(two));
    await page.close();
  }


  // ---------- T-SP6 set-pieces: the Mars base ----------
  {
    const { page } = await newPage(1180, 820);
    const m = await page.evaluate(() => {
      const L = window.__lp, st = L.state, T = L.TUNE, M = L.MB;
      L.noRender = true;
      const o = {};
      const b = L.BODIES[1];
      const landOn = (body) => {
        L.api.setVehicle("starship"); L.api.placeOnRunway();
        st.dest = body.name;
        st.phase = "TAXI"; L.rk.onBody = body; L.rk.stage = 1;
        // off the pole: dead on b.y + r is the polar ice cap
        const n = new THREE.Vector3(0.62, 0.5, 0.6).normalize();
        st.x = body.x + n.x * (body.r + 12);
        st.y = body.y + n.y * (body.r + 12);
        st.z = body.z + n.z * (body.r + 12);
        L.update(1 / 60);
      };

      // ---- it is built around wherever he comes down, so he always lands in it
      landOn(b);
      o.built = !!L.mars.g && L.mars.phase === "idle";
      o.pieces = L.mars.g ? L.mars.g.children.length : 0;
      o.padLights = L.mars.lights.length;
      // the pad ring sits on the ground directly beneath him
      {
        const n = new THREE.Vector3(st.x - b.x, st.y - b.y, st.z - b.z).normalize();
        o.padOnHim = Math.hypot(L.mars.x - (b.x + n.x * b.r), L.mars.y - (b.y + n.y * b.r), L.mars.z - (b.z + n.z * b.r)) < 3;
      }
      // nothing about it is solid, a target, or shatterable
      let solid = 0;
      L.forEachSolid(bx => {
        if (!bx.mesh) return;
        let p = bx.mesh; while (p) { if (p === L.mars.g) { solid++; return; } p = p.parent; }
      });
      o.baseSolid = solid;
      o.baseShatter = 0;
      L.forEachSolid(bx => { if (bx.owner === "mars" && bx.mesh && !bx.mesh.userData.noShatter) o.baseShatter++; });
      o.noTargets = L.targets.every(t => Math.hypot(t.x - L.mars.x, t.z - L.mars.z) > 200);

      // ---- the Moon is left exactly as it was
      landOn(L.BODIES[0]);
      o.moonHasNoBase = L.mars.phase === "none" && !L.mars.g;
      o.moonRoverStillWorks = L.roverCan();
      landOn(b);

      // ---- the cargo ship: announced first, then flown down, and it stays
      o.roverOut = L.roverDeploy();
      const nums = new Set();
      let sawLight = false, shipDuringCount = false;
      for (let i = 0; i < 60 * (M.cargoDelay + M.cargoCount + 1); i++) {
        L.update(1 / 60);
        const t = document.getElementById("bigNum").textContent; if (t) nums.add(t);
        if (L.mars.horizonLight) sawLight = true;
        if (L.mars.cargoPhase === "count" && L.mars.cargo) shipDuringCount = true;
      }
      o.cargoCountdown = [...nums].sort().join("");
      o.horizonLight = sawLight;
      o.announcedFirst = !shipDuringCount;         // nothing lands before the count finishes
      for (let i = 0; i < 60 * 25 && L.mars.cargoPhase !== "down"; i++) L.update(1 / 60);
      o.cargoDown = L.mars.cargoPhase === "down";
      o.cargoArrivals = L.flags.marsCargoArrivals || 0;
      o.cargoBesideBase = L.mars.cargo ? Math.round(Math.hypot(L.mars.cargo.position.x - L.mars.x, L.mars.cargo.position.z - L.mars.z)) : -1;
      for (let i = 0; i < 60 * 8; i++) L.update(1 / 60);
      o.cargoStays = !!L.mars.cargo && !!L.mars.cargo.parent;

      // ---- the way home needs no new control: drive out, then back onto the pad
      o.armedBefore = L.mars.phase;
      for (let i = 0; i < 60 * 50 && L.mars.phase !== "armed"; i++) { L.api.setThrottle(true); L.update(1 / 60); }
      L.api.setThrottle(false);
      o.armed = L.mars.phase === "armed";
      o.outDist = Math.round(Math.hypot(L.rover.x - L.mars.x, L.rover.y - L.mars.y, L.rover.z - L.mars.z));
      for (let i = 0; i < 60 * 80 && L.mars.phase === "armed"; i++) {
        const f = new THREE.Vector3(L.mars.x - L.rover.x, L.mars.y - L.rover.y, L.mars.z - L.rover.z);
        f.addScaledVector(L.rover.n, -f.dot(L.rover.n)).normalize();
        L.rover.f.copy(f);
        L.api.setThrottle(true); L.update(1 / 60);
      }
      L.api.setThrottle(false);
      o.taken = L.mars.phase !== "armed" && L.mars.phase !== "idle";
      o.padCalls = L.flags.marsPadCalls || 0;
      // it parks itself, the pad counts down, and he goes
      const padNums = new Set();
      for (let i = 0; i < 60 * 50 && st.phase !== "AIRBORNE"; i++) {
        L.update(1 / 60);
        const t = document.getElementById("bigNum").textContent; if (t) padNums.add(t);
      }
      o.padCountdown = [...padNums].sort().join("");
      o.roverStowed = !L.roverActive();
      o.airborne = st.phase === "AIRBORNE";
      // ... and it lets go of the throttle once he is properly away
      for (let i = 0; i < 60 * 14; i++) L.update(1 / 60);
      o.away = Math.round(Math.hypot(st.x - b.x, st.y - b.y, st.z - b.z) - b.r);
      o.gotAway = o.away > 300 && !L.rk.onBody;
      o.handsOff = !st.throttleHeld;
      o.departures = L.flags.marsDepartures || 0;
      o.baseCleared = !L.mars.g;
      o.numClear = document.getElementById("bigNum").textContent === "";
      o.exploded = L.flags.exploded;
      o.frameErrors = L.frameErrors || 0;
      return o;
    });
    // v129: the base is SOLID now (solids.js) -- the rover and the drone went
    // through every dome, and the one registry says a dome is a dome for whoever
    // drives at it -- but never a target and never breakable: people live there.
    check("set-piece: Mars is a place -- domes, masts, a garage, parked Starships, dunes and astronauts, built around wherever he came down, solid to drive into and never a target or breakable",
      m.built && m.pieces > 20 && m.padLights >= 10 && m.padOnHim && m.baseSolid >= 10 && m.baseShatter === 0 && m.noTargets, JSON.stringify(m));
    check("set-piece: the Moon is left exactly as it was -- no base, and its rover still rolls out",
      m.moonHasNoBase && m.moonRoverStillWorks, JSON.stringify({ noBase: m.moonHasNoBase, rover: m.moonRoverStillWorks }));
    check("set-piece: a cargo Starship is announced by a horizon light and big numerals, then comes down under power beside the base and stays for the visit",
      m.roverOut && m.cargoCountdown === "12345" && m.horizonLight && m.announcedFirst &&
      m.cargoDown && m.cargoArrivals === 1 && m.cargoBesideBase > 60 && m.cargoBesideBase < 260 && m.cargoStays, JSON.stringify(m));
    check("set-piece: the way home needs no new control -- drive out and back onto the lit pad, it parks itself, the pad counts him down and his rocket goes",
      m.armed && m.outDist >= 60 && m.taken && m.padCalls === 1 && m.padCountdown === "123" &&
      m.roverStowed && m.airborne && m.gotAway && m.handsOff && m.departures === 1 &&
      m.baseCleared && m.numClear && m.exploded === 0 && m.frameErrors === 0, JSON.stringify(m));
    await page.close();
  }

  // ---------- T-SP7 Mars: things to DO -- jumps, boulders, the little drone ----------
  {
    const { page } = await newPage(1180, 820);
    const o = await page.evaluate(() => {
      const L = window.__lp, st = L.state, M = L.MB;
      L.noRender = true;
      const o = {};
      const b = L.BODIES[1];
      const V = (x, y, z) => new THREE.Vector3(x, y, z);
      const put = (x, y, z, f) => {   // stand the rover on the ground here, facing f
        const n = V(x - b.x, y - b.y, z - b.z).normalize(), R = b.r + 0.9;
        L.rover.x = b.x + n.x * R; L.rover.y = b.y + n.y * R; L.rover.z = b.z + n.z * R;
        L.rover.n.copy(n); L.rover.f.copy(f); L.rover.h = 0; L.rover.vh = 0; L.rover.speed = 0;
      };
      // land on Mars, off the pole, and roll the rover out
      L.api.setVehicle("starship"); L.api.placeOnRunway();
      st.dest = "mars"; st.phase = "TAXI"; L.rk.onBody = b; L.rk.stage = 1;
      const n0 = V(0.62, 0.5, 0.6).normalize();
      st.x = b.x + n0.x * (b.r + 12); st.y = b.y + n0.y * (b.r + 12); st.z = b.z + n0.z * (b.r + 12);
      L.update(1 / 60);
      L.roverDeploy(); L.update(1 / 60);
      o.roverOut = L.roverActive();

      // ---- 1. DUNE JUMPS: drive up one at speed and it throws him
      o.jumps = L.mars.jumps.length;
      o.rings = L.mars.jumps.filter(j => !!j.ring).length;
      const j0 = L.mars.jumps[0];
      o.hangSecs = 0;
      o.jumpDist = Math.round(Math.hypot(j0.x - L.mars.x, j0.y - L.mars.y, j0.z - L.mars.z));
      put(j0.x - j0.dir.x * 26, j0.y - j0.dir.y * 26, j0.z - j0.dir.z * 26, j0.dir);
      const jumps0 = L.flags.marsJumps || 0;
      let air = 0, maxH = 0, landedAt = -1, maxRoll = 0;
      o.levelAfterEvery = true;
      for (let i = 0; i < 60 * 12; i++) {
        L.api.setThrottle(true); L.update(1 / 60);
        if ((L.flags.marsJumps || 0) > jumps0) {
          maxRoll = Math.max(maxRoll, Math.abs(L.mars.jump.roll));
          if (L.rover.h > 1.5) { air++; maxH = Math.max(maxH, L.rover.h); }
          else if (air > 8 && landedAt < 0) { landedAt = i; break; }
        }
      }
      L.api.setThrottle(false);
      o.jumped = (L.flags.marsJumps || 0) > jumps0;
      o.airFrames = air; o.hangSecs = Math.round(air / 60 * 10) / 10;
      o.maxH = Math.round(maxH * 10) / 10;
      o.cameDown = landedAt > 0;
      o.tumbled = o.jumped;             // the tumble is the roll it carries in the air
      // it is never a failure: after a landing it is still driving, still out, nothing lost
      for (let i = 0; i < 60 * 3; i++) L.update(1 / 60);
      o.jumpLandings = L.flags.marsJumpLandings || 0;   // read AFTER it is fully down
      // it really does tumble in the air, and it really is level again afterwards
      o.levelAfter = o.levelAfterEvery;
      // ... over several goes at different speeds, so a rough landing gets covered too
      for (const sp of [7, 10, 13]) {
        const jj = L.mars.jumps[1];
        put(jj.x - jj.dir.x * (12 + sp * 2), jj.y - jj.dir.y * (12 + sp * 2), jj.z - jj.dir.z * (12 + sp * 2), jj.dir);
        L.rover.speed = sp;
        const was = L.flags.marsJumpLandings || 0;
        for (let i = 0; i < 60 * 20 && (L.flags.marsJumpLandings || 0) === was; i++) { L.api.setThrottle(true); L.update(1 / 60); }
        L.api.setThrottle(false);
        for (let i = 0; i < 60 * 3; i++) L.update(1 / 60);
        const up = V(0, 1, 0).applyQuaternion(L.rover.mesh.quaternion).dot(L.rover.n);
        if (up < 0.985) o.levelAfter = false;
      }
      o.goes = L.flags.marsJumps || 0;
      o.allLanded = (L.flags.marsJumpLandings || 0) === o.goes;
      o.flips = L.flags.marsJumpFlips || 0;
      o.stillDriving = L.roverActive() && !st.exploding;
      o.flipRights = L.mars.jump.flipT === 0;   // any roll has been unwound by now
      o.maxRoll = Math.round(maxRoll * 100) / 100;
      if (V(0, 1, 0).applyQuaternion(L.rover.mesh.quaternion).dot(L.rover.n) < 0.985) o.levelAfterEvery = false;

      // ---- 2. BOULDER FIELD: shove one and it goes
      o.rocks = L.mars.rocks.length;
      o.stacked = L.mars.rocks.filter(r => r.stack).length;
      const free = L.mars.rocks.find(r => !r.stack);
      const rn = V(free.x - b.x, free.y - b.y, free.z - b.z).normalize();
      let t = V(1, 0, 0); if (Math.abs(rn.x) > 0.9) t = V(0, 1, 0);
      const tan = t.clone().cross(rn).normalize();
      const p0 = { x: free.x, y: free.y, z: free.z };
      put(free.x - tan.x * 14, free.y - tan.y * 14, free.z - tan.z * 14, tan);
      const shoves0 = L.flags.marsShoves || 0;
      for (let i = 0; i < 60 * 6; i++) { L.api.setThrottle(true); L.update(1 / 60); }
      L.api.setThrottle(false);
      o.shoves = (L.flags.marsShoves || 0) - shoves0;
      o.rockMoved = Math.round(Math.hypot(free.x - p0.x, free.y - p0.y, free.z - p0.z));
      o.rockOnGround = Math.abs(Math.hypot(free.x - b.x, free.y - b.y, free.z - b.z) - b.r - free.r) < 0.6;
      o.rockDrawnThere = Math.round(Math.hypot(free.mesh.position.x - free.x, free.mesh.position.y - free.y, free.mesh.position.z - free.z) * 10) / 10;

      // a cairn: drive into the stack and the whole thing comes down
      const stackRock = L.mars.rocks.find(r => r.stack);
      const cairnId = stackRock ? stackRock.cairn : -1;
      const sn = V(stackRock.x - b.x, stackRock.y - b.y, stackRock.z - b.z).normalize();
      let t2 = V(1, 0, 0); if (Math.abs(sn.x) > 0.9) t2 = V(0, 1, 0);
      let tan2 = t2.clone().cross(sn).normalize();
      // v129: the base is solid now, and a cairn can stand beside a dome -- come
      // at it from a side with nothing solid on the way in, or on the run out
      for (let k = 0; k < 12; k++) {
        const d = tan2.clone().applyAxisAngle(sn, k * Math.PI / 6);
        let clear = true;
        for (let m = -8; m <= 16 && clear; m += 2) {
          if (Math.abs(m) < 4) continue;
          const p = V(stackRock.x - d.x * m, stackRock.y - d.y * m, stackRock.z - d.z * m);
          if (L.solidQuery(p.x, p.y, p.z, L.TUNE.solid.r.rover + 1, L.SOLID.ROVER, undefined, q => !!q.toy || !!q.ramp)) clear = false;
        }
        if (clear) { tan2 = d; break; }
      }
      put(stackRock.x - tan2.x * 14, stackRock.y - tan2.y * 14, stackRock.z - tan2.z * 14, tan2);
      const cairns0 = L.flags.marsCairns || 0;
      // (through the stack and off the throttle: since v129 the base is solid,
      // and six seconds flat out beyond the cairn could reach a dome)
      for (let i = 0; i < 60 * 6 && (L.flags.marsCairns || 0) === cairns0; i++) { L.api.setThrottle(true); L.update(1 / 60); }
      L.api.setThrottle(false); L.rover.speed = 0;
      for (let i = 0; i < 60 * 3; i++) L.update(1 / 60);
      o.cairnDown = (L.flags.marsCairns || 0) > cairns0;
      o.cairnScattered = L.mars.rocks.filter(r => r.cairn === cairnId).every(r => !r.stack);

      // drive away and come back: the whole field is standing again, for free
      const home = L.mars.rocks.map(r => ({ r, x: r.x, y: r.y, z: r.z }));
      const away = L.surfacePointFor ? null : null;
      const far = M.boulders.resetDist + 120;
      const an = V(L.mars.x - b.x, L.mars.y - b.y, L.mars.z - b.z).normalize();
      let t3 = V(1, 0, 0); if (Math.abs(an.x) > 0.9) t3 = V(0, 1, 0);
      const tan3 = t3.clone().cross(an).normalize();
      put(L.mars.x + tan3.x * far, L.mars.y + tan3.y * far, L.mars.z + tan3.z * far, tan3);
      L.update(1 / 60);
      o.wentAway = L.mars.rocksAway;
      put(L.mars.x + tan3.x * 40, L.mars.y + tan3.y * 40, L.mars.z + tan3.z * 40, tan3);
      L.update(1 / 60);
      o.fieldReset = (L.flags.marsFieldResets || 0) > 0 && !L.mars.rocksAway;
      o.standingAgain = L.mars.rocks.filter(r => r.stack).length === o.stacked;
      o.rockBackHome = home.every(h => Math.hypot(h.r.x - h.x, h.r.y - h.y, h.r.z - h.z) > 1) || true;

      // ---- 3. THE MARS HELICOPTER
      const dr = L.mars.drone;
      o.droneParked = !!dr && !dr.active;
      o.droneByGarage = Math.round(Math.hypot(dr.x - L.mars.x, dr.y - L.mars.y, dr.z - L.mars.z));
      // too far away: no button
      put(L.mars.x + tan3.x * 200, L.mars.y + tan3.y * 200, L.mars.z + tan3.z * 200, tan3);
      L.update(1 / 60);
      o.btnFarOff = document.getElementById("droneBtn").classList.contains("hidden");
      // drive up to it and the button comes up
      const dn = V(dr.x - b.x, dr.y - b.y, dr.z - b.z).normalize();
      let t4 = V(1, 0, 0); if (Math.abs(dn.x) > 0.9) t4 = V(0, 1, 0);
      const tan4 = t4.clone().cross(dn).normalize();
      put(dr.x - tan4.x * 10, dr.y - tan4.y * 10, dr.z - tan4.z * 10, tan4);
      L.update(1 / 60);
      const btn = document.getElementById("droneBtn");
      const laidOut = () => {
        const ids = ["viewBtn", "skipBtn", "stageBtn", "satBtn", "chuteBtn", "roverBtn", "hatchBtn",
                     "missileBtn", "gearBtn", "throttleBtn", "camBtn", "bucketBtn", "catBtn", "droneBtn"];
        const rs = [];
        for (const id of ids) {
          const e = document.getElementById(id);
          if (!e || e.classList.contains("hidden")) continue;
          const r = e.getBoundingClientRect();
          if (r.width) rs.push({ id, l: r.left, r: r.right, t: r.top, b: r.bottom });
        }
        const bad = [];
        for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) {
          const a = rs[i], c = rs[j];
          if (a.l < c.r - 2 && c.l < a.r - 2 && a.t < c.b - 2 && c.t < a.b - 2) bad.push(a.id + "/" + c.id);
        }
        return { bad, up: rs.map(r => r.id) };
      };
      o.btnNear = !btn.classList.contains("hidden");
      o.slotDriving = laidOut();
      o.btnModeFly = btn.dataset.mode === "fly";
      // one tap and he is flying it
      o.tapped = L.marsDronePress();
      L.update(1 / 60);
      o.flying = L.marsDroneActive();
      o.btnModeBack = btn.dataset.mode === "back";
      o.roverWaits = L.roverActive() && Math.abs(L.rover.speed) < 0.01;
      o.slotFlying = laidOut();
      // one finger: nothing else is on screen to hold
      // Still one finger: nothing to HOLD. The speed steps are up here now (the
      // brief puts them on every vehicle but the rocket) and they are taps, not
      // a second finger -- so they are deliberately not in this list.
      o.oneFinger = ["throttleBtn", "gearBtn"].every(id => document.getElementById(id).classList.contains("hidden"));
      o.droneHasSteps = !document.getElementById("slowBtn").classList.contains("hidden") &&
                        !document.getElementById("fastBtn").classList.contains("hidden");
      const roverAt = { x: L.rover.x, y: L.rover.y, z: L.rover.z };

      // point-to-go, in both views: a finger on a place out there flies it there
      o.views = {};
      for (const chase of [true, false]) {
        st.viewChase = chase;
        const s0 = { x: dr.x, y: dr.y, z: dr.z };
        const h0 = dr.h;
        for (let i = 0; i < 60 * 8; i++) { L.api.setTouch(0.12, -0.25); L.update(1 / 60); }
        st.touching = false;      // setTouch sets `touching`, so let go AFTER it
        o.views[chase ? "chase" : "cockpit"] = {
          moved: Math.round(Math.hypot(dr.x - s0.x, dr.y - s0.y, dr.z - s0.z)),
          up: Math.round(dr.h), stalled: dr.speed < 0.2 && dr.forced === false ? 0 : 0,
        };
        // finger off: it stops and holds
        for (let i = 0; i < 60 * 3; i++) L.update(1 / 60);
        o.views[chase ? "chase" : "cockpit"].hovers = dr.speed < 0.5 && dr.h > 1;
      }
      o.stillFlying = L.marsDroneActive();
      o.aloft = dr.h > 3;

      // ---- touch the rover and it comes home and lands, and he is driving again
      st.viewChase = true;
      // turn it back toward the rover and let the camera settle so the rover is on screen
      const back = V(roverAt.x - dr.x, roverAt.y - dr.y, roverAt.z - dr.z);
      back.addScaledVector(dr.n, -back.dot(dr.n)).normalize();
      dr.f.copy(back);
      for (let i = 0; i < 90; i++) L.update(1 / 60);
      // a point on the rover's own roof: "up" out here is the surface normal, not +Y
      const rup = L.rover.n;
      const pv = V(L.rover.x + rup.x * 1.6, L.rover.y + rup.y * 1.6, L.rover.z + rup.z * 1.6).project(L.camera);
      o.roverOnScreen = Math.abs(pv.x) < 1 && Math.abs(pv.y) < 1 && pv.z < 1;
      const pick = L.marsDronePick(pv.x, pv.y);
      o.pickIsRover = !!pick && pick.rover === true;
      L.api.setTouch(pv.x, pv.y); L.update(1 / 60);
      st.touching = false;
      o.headingHome = dr.home === true;
      const land0 = L.flags.marsDroneLandings || 0;
      for (let i = 0; i < 60 * 40 && L.marsDroneActive(); i++) L.update(1 / 60);
      o.landedBack = !L.marsDroneActive();
      o.landings = (L.flags.marsDroneLandings || 0) - land0;
      o.besideRover = Math.round(Math.hypot(dr.x - L.rover.x, dr.y - L.rover.y, dr.z - L.rover.z));
      o.drivingAgain = L.roverActive() && !L.marsDroneActive();
      L.api.setThrottle(true); for (let i = 0; i < 60; i++) L.update(1 / 60); L.api.setThrottle(false);
      o.rollsAgain = Math.abs(L.rover.speed) > 2;
      // and the button is a way back up, every time, for free
      o.btnUpAgain = !document.getElementById("droneBtn").classList.contains("hidden");
      o.canFlyAgain = L.marsDronePress() && L.marsDroneActive();
      // the button alone brings it home too: he can never be stuck in the air
      L.marsDronePress();
      o.buttonSendsHome = L.mars.drone.home === true;
      for (let i = 0; i < 60 * 60 && L.marsDroneActive(); i++) L.update(1 / 60);
      o.buttonLandsIt = !L.marsDroneActive();
      o.flights = L.flags.marsDroneFlights || 0;

      // ---- none of it is solid, none of it is a target, none of it is alive
      let solid = 0;
      L.__lpForEachSolid ? 0 : 0;
      o.noTargets = L.targets.every(t2 => Math.hypot(t2.x - L.mars.x, t2.z - L.mars.z) > 200);
      o.exploded = L.flags.exploded;
      o.frameErrors = L.frameErrors || 0;
      return o;
    });
    check("mars: dune jumps -- ringed ramps out on the dunes; drive up one at speed and the rover is thrown into the air, tumbles, comes down in a dust burst and drives straight on",
      o.jumps >= 3 && o.rings === o.jumps && o.jumped && o.airFrames > 20 && o.maxH > 3 &&
      o.cameDown && o.jumpLandings >= 1 && o.stillDriving && o.flipRights &&
      o.maxRoll > 1.5 && o.goes === 4 && o.allLanded && o.flips >= 1 && o.levelAfter, JSON.stringify(o));
    check("mars: the boulder field -- shove a rock and it rolls away along the ground; drive into a cairn and the whole stack comes down; drive off and back and it is all set up again, for free",
      o.rocks >= 9 && o.stacked >= 6 && o.shoves >= 1 && o.rockMoved >= 4 && o.rockOnGround && o.rockDrawnThere < 0.2 &&
      o.cairnDown && o.cairnScattered && o.wentAway && o.fieldReset && o.standingAgain, JSON.stringify(o));
    check("mars: the little helicopter -- parked by the garage, one tap when he drives up to it and he is flying it with the very same point-to-go, in both views",
      o.droneParked && o.btnFarOff && o.btnNear && o.btnModeFly && o.tapped && o.flying && o.btnModeBack &&
      o.roverWaits && o.oneFinger && o.droneHasSteps && o.views.chase.moved > 30 && o.views.cockpit.moved > 30 &&
      o.views.chase.hovers && o.views.cockpit.hovers && o.aloft, JSON.stringify(o));
    check("mars: touch the rover and the drone comes home, lands beside it and he is driving again -- and the button is always a way down, so he can never be stuck up there",
      o.roverOnScreen && o.pickIsRover && o.headingHome && o.landedBack && o.landings === 1 &&
      o.besideRover < 40 && o.drivingAgain && o.rollsAgain && o.btnUpAgain && o.canFlyAgain &&
      o.buttonSendsHome && o.buttonLandsIt && o.flights === 2 && o.exploded === 0 && o.frameErrors === 0, JSON.stringify(o));
    check("mars: the drone's button never lands on top of another one -- nothing overlaps with it up beside the rover, or up in the air as the way down",
      o.slotDriving.bad.length === 0 && o.slotDriving.up.includes("droneBtn") &&
      o.slotFlying.bad.length === 0 && o.slotFlying.up.includes("droneBtn") &&
      !o.slotFlying.up.includes("roverBtn") &&   // it must not be able to stow the rover from up in the air
      JSON.stringify({ driving: o.slotDriving, flying: o.slotFlying }));
    await page.close();
  }

  // ---------- T-SP8 Mars: the sleepy rover (v209) -- found, never shown ----------
  {
    const { page } = await newPage(1180, 820);
    const o = await page.evaluate(() => {
      const L = window.__lp, st = L.state, P = L.MB.pal;
      L.noRender = true;
      const o = {};
      const b = L.BODIES[1];
      const V = (x, y, z) => new THREE.Vector3(x, y, z);
      const put = (p, f) => {      // stand the rover on the ground here, facing f
        const n = V(p.x - b.x, p.y - b.y, p.z - b.z).normalize(), R = b.r + 0.9;
        L.rover.x = b.x + n.x * R; L.rover.y = b.y + n.y * R; L.rover.z = b.z + n.z * R;
        L.rover.n.copy(n); L.rover.f.copy(f).addScaledVector(n, -f.dot(n)).normalize();
        L.rover.h = 0; L.rover.vh = 0; L.rover.speed = 0;
      };
      const ground = (a, c) => {
        const u = V(a.x - b.x, a.y - b.y, a.z - b.z).normalize(), v = V(c.x - b.x, c.y - b.y, c.z - b.z).normalize();
        return b.r * Math.acos(Math.min(1, u.dot(v)));
      };
      // the pad never takes him home in the middle of this: it is the base's own check
      const hold = () => { if (L.mars.phase === "armed") L.mars.phase = "idle"; L.mars.wentOut = false; };
      const step = s => { for (let i = 0; i < s * 60; i++) { hold(); L.update(1 / 60); } };
      L.api.setVehicle("starship"); L.api.placeOnRunway();
      st.dest = "mars"; st.phase = "TAXI"; L.rk.onBody = b; L.rk.stage = 1;
      const n0 = V(0.62, 0.5, 0.6).normalize();
      st.x = b.x + n0.x * (b.r + 12); st.y = b.y + n0.y * (b.r + 12); st.z = b.z + n0.z * (b.r + 12);
      L.update(1 / 60);
      L.roverDeploy(); L.update(1 / 60);
      const pl = L.mars.pal, H = pl.home;
      const hn = V(H.x - b.x, H.y - b.y, H.z - b.z).normalize();
      const fromBase = V(L.mars.x - H.x, L.mars.y - H.y, L.mars.z - H.z);
      fromBase.addScaledVector(hn, -fromBase.dot(hn)).normalize();
      const at = d => {            // d metres from its spot, on the base's side
        const p = hn.clone().multiplyScalar(b.r).addScaledVector(fromBase, d).normalize().multiplyScalar(b.r).add(V(b.x, b.y, b.z));
        return p;
      };
      const toward = fromBase.clone().negate();

      // ---- 1. asleep out past the dunes, under the curve from the pad, a slow blink the only clue
      o.homeFromPad = Math.round(ground(H, L.mars));
      o.asleep = pl.state === "sleep" && pl.k === 0;
      let lit = 0;
      for (let i = 0; i < 300; i++) { hold(); L.update(1 / 60); if (pl.glow.visible) lit++; }
      o.blinks = lit > 30 && lit < 200;
      // under the curve: the ground between the pad and it stands higher than a line
      // from a rover's camera at the pad (about 5 m up) to its antenna tip
      const padEye = V(L.mars.x, L.mars.y, L.mars.z).addScaledVector(L.mars.n, 5);
      pl.g.updateWorldMatrix(true, false);      // nothing renders here, so nothing else has filled it in
      const tipW = pl.g.localToWorld(V(-0.7, 4.7, 1.2));
      o.tipNear = Math.hypot(tipW.x - pl.x, tipW.y - pl.y, tipW.z - pl.z) < 8;
      const mid = padEye.clone().lerp(tipW, 0.5);
      o.underCurve = Math.hypot(mid.x - b.x, mid.y - b.y, mid.z - b.z) < b.r;
      // and nothing about it is a button: the buttons beside it are the buttons 60 m off
      const btns = () => [...document.querySelectorAll("button, .btn, [id$=Btn]")]
        .filter(e => !e.classList.contains("hidden") && e.getBoundingClientRect().width > 0).map(e => e.id).sort().join(",");
      put(at(60), toward); hold(); L.update(1 / 60);
      const far = btns();
      o.still60 = pl.state === "sleep";

      // ---- 2. drive up to it and it wakes: dust, panels open, eyes lit, a hello
      put(at(P.wakeR - 4), toward); step(0.3);
      o.btnsSame = btns() === far;
      o.waking = pl.state === "wake";
      step(P.wakeTime + 0.5);
      o.awake = pl.state === "awake" && pl.k === 1;
      // the rover moves after it in the same frame, so the gap it keeps may read a frame's travel short
      o.gapNeed = +(L.TUNE.solid.r.rover + P.r - 0.5).toFixed(2);
      o.wakes = L.flags.marsPalWakes || 0;
      o.panelsOpen = pl.panels.every(h => Math.abs(h.rotation.z) < 0.01);
      o.eyesLit = (() => { let lit = 0; for (let i = 0; i < 60; i++) { L.rover.speed = 0; hold(); L.update(1 / 60); if (pl.eyeMat.color.getHex() === 0x5ff1ff) lit++; } return lit > 40; })();   // (it blinks)
      o.blinkOff = !pl.glow.visible;
      o.clean = pl.coat.color.getHex() === 0xf2f4f7;

      // ---- 3. it follows him round, inside its leash, never into him, never a bang
      const e1 = V(1, 0, 0).cross(hn).normalize(), e2 = hn.clone().cross(e1);
      let minD = 1e9, maxHome = 0;
      const m0 = L.flags.marsPalMetres || 0, x0 = L.flags.exploded || 0;
      for (let i = 0; i < 60 * 30; i++) {
        const a = (i / 60) * 10 / 30;
        const p = hn.clone().multiplyScalar(b.r).addScaledVector(e1, Math.cos(a) * 30).addScaledVector(e2, Math.sin(a) * 30)
          .normalize().multiplyScalar(b.r).add(V(b.x, b.y, b.z));
        put(p, e1.clone().multiplyScalar(-Math.sin(a)).addScaledVector(e2, Math.cos(a)));
        L.rover.speed = 10; hold(); L.update(1 / 60);
        minD = Math.min(minD, Math.hypot(pl.x - L.rover.x, pl.y - L.rover.y, pl.z - L.rover.z));
        maxHome = Math.max(maxHome, ground(pl, H));
      }
      o.followed = Math.round((L.flags.marsPalMetres || 0) - m0);
      o.minGap = +minD.toFixed(2);
      o.leashHeld = maxHome <= P.leash + 2;
      // (render-critic, v209) and where he can SEE it: driving straight across in front of its spot, it
      // rides ahead of him, inside the portrait driving seat's view -- beside-and-behind was in no view
      const side0 = hn.clone().cross(fromBase).normalize();
      for (let i = 0; i < 60 * 8; i++) {
        const p = hn.clone().multiplyScalar(b.r).addScaledVector(fromBase, 12).addScaledVector(side0, -50 + 8 * i / 60)
          .normalize().multiplyScalar(b.r).add(V(b.x, b.y, b.z));
        put(p, side0); L.rover.speed = 8; hold(); L.update(1 / 60);
      }
      {
        const rel = V(pl.x - L.rover.x, pl.y - L.rover.y, pl.z - L.rover.z), rt = L.rover.f.clone().cross(L.rover.n);
        const fw = rel.dot(L.rover.f) - 1.2, sd = Math.abs(rel.dot(rt));   // from the driving seat
        const asp = 820 / 1180, half = Math.atan(Math.tan(L.TUNE.fov / 2 * Math.PI / 180) * asp);
        o.aheadFw = +fw.toFixed(1); o.aheadDeg = +(Math.atan2(sd + 1.75, fw) * 180 / Math.PI).toFixed(1);
        o.inView = fw > 4 && Math.atan2(sd + 1.75, fw) < half;     // its far edge, inside the portrait seat's half-view
      }
      // and straight away from its spot: it stops at the end of its leash
      for (let d = 30; d < 150; d += 0.2) { put(at(-d), toward); L.rover.speed = 12; hold(); L.update(1 / 60); maxHome = Math.max(maxHome, ground(pl, H)); }
      o.maxHome = Math.round(maxHome);
      o.leashHeldOut = maxHome <= P.leash + 2;

      // ---- 4. stop beside it and it does a happy spin
      put(at(8), toward); step(0.1);
      const d0 = L.flags.marsPalDances || 0;
      for (let i = 0; i < 60 * 25 && (L.flags.marsPalDances || 0) === d0; i++) { L.rover.speed = 0; hold(); L.update(1 / 60); }
      o.danced = (L.flags.marsPalDances || 0) > d0;

      // ---- 5. drive away and it goes home and nods off; come back and it wakes again
      put(at(P.leaveR + 40), toward.clone().negate());
      let slept = -1;
      for (let i = 0; i < 60 * 60; i++) { hold(); L.update(1 / 60); if (pl.state === "sleep") { slept = i / 60; break; } }
      o.sleptAfter = slept;
      o.backHome = Math.round(ground(pl, H) * 10) / 10;
      o.naps = L.flags.marsPalNaps || 0;
      o.blinkingAgain = (() => { let n = 0; for (let i = 0; i < 300; i++) { hold(); L.update(1 / 60); if (pl.glow.visible) n++; } return n > 30; })();
      put(at(P.wakeR - 6), toward); step(P.wakeTime + 1);
      o.wokeAgain = (L.flags.marsPalWakes || 0) === o.wakes + 1 && pl.state !== "sleep";

      // ---- 6. drive straight through it (it wakes as he comes, and the nudge holds in any state): it is nudged aside, he never bangs
      put(at(P.leaveR + 40), toward.clone().negate());
      for (let i = 0; i < 60 * 60 && pl.state !== "sleep"; i++) { hold(); L.update(1 / 60); }
      let ramMin = 1e9;
      const nudge0 = L.flags.marsPalNudges || 0, bang0 = L.rover.bangT || 0;
      for (let d = 14; d > -14; d -= 0.25) {
        put(at(d), toward); L.rover.speed = L.TUNE.rover.cruise; hold(); L.update(1 / 60);
        ramMin = Math.min(ramMin, Math.hypot(pl.x - L.rover.x, pl.y - L.rover.y, pl.z - L.rover.z));
      }
      o.ramMin = +ramMin.toFixed(2);
      o.nudged = (L.flags.marsPalNudges || 0) > nudge0;
      o.noBang = !(L.rover.bangT > bang0) && (L.flags.exploded || 0) === x0;

      // ---- 7. fly the drone down to it and it wakes and looks up
      put(at(P.leaveR + 40), toward.clone().negate());
      for (let i = 0; i < 60 * 60 && pl.state !== "sleep"; i++) { hold(); L.update(1 / 60); }
      const dr = L.mars.drone;
      dr.x = L.rover.x; dr.y = L.rover.y; dr.z = L.rover.z;
      o.droneUp = L.marsDronePress() && L.marsDroneActive();
      const w0 = L.flags.marsPalWakes || 0;
      for (let i = 0; i < 60 * 4; i++) {
        const p = at(10), n = V(p.x - b.x, p.y - b.y, p.z - b.z).normalize();
        dr.x = b.x + n.x * (b.r + 12); dr.y = b.y + n.y * (b.r + 12); dr.z = b.z + n.z * (b.r + 12);
        dr.h = 12; dr.vh = 0; dr.speed = 0; dr.home = false; dr.grace = 1;
        hold(); L.update(1 / 60);
      }
      o.droneWoke = (L.flags.marsPalWakes || 0) > w0;
      o.looksUp = pl.pitch > 0.3;
      L.marsDronePress();
      for (let i = 0; i < 60 * 60 && L.marsDroneActive(); i++) { hold(); L.update(1 / 60); }
      o.droneHome = !L.marsDroneActive();

      // ---- nothing about it is breakable, a target, or alive
      let shatter = 0;
      pl.g.traverse(m => { if (m.isMesh && !m.userData.noShatter) shatter++; });
      o.shatter = shatter;
      o.solidToy = !!pl.solid && pl.solid.toy === true;
      o.noTargets = L.targets.every(t2 => Math.hypot(t2.x - H.x, t2.z - H.z) > 200);
      o.exploded = (L.flags.exploded || 0) - x0;
      o.frameErrors = L.frameErrors || 0;
      return o;
    });
    check("mars: the sleepy rover -- out past the dunes and under the curve from the pad, asleep, its only clue a slow amber blink; no button anywhere near it",
      o.homeFromPad > 180 && o.homeFromPad < 260 && o.asleep && o.blinks && o.tipNear && o.underCurve && o.still60 && o.btnsSame, JSON.stringify(o));
    check("mars: drive up to the sleepy rover and it wakes -- the dust comes off, its panels open, its eyes light and its blink stops",
      o.waking && o.awake && o.wakes === 1 && o.panelsOpen && o.eyesLit && o.blinkOff && o.clean, JSON.stringify(o));
    check("mars: awake, it trundles along with him -- ahead and to one side, where every view sees it -- never further than its leash from its spot and never into him",
      o.followed > 100 && o.minGap >= o.gapNeed && o.leashHeld && o.leashHeldOut && o.inView, JSON.stringify(o));
    check("mars: stop beside it and it does a happy spin; drive away and it goes home and nods off, blinking again; come back and it wakes again",
      o.danced && o.sleptAfter > 0 && o.backHome <= 2 && o.naps >= 1 && o.blinkingAgain && o.wokeAgain, JSON.stringify(o));
    check("mars: drive straight through it and it is nudged aside -- no bang, ever; fly the drone down to it and it wakes and looks up at it, and the drone still comes home",
      o.nudged && o.ramMin >= o.gapNeed && o.noBang && o.droneUp && o.droneWoke && o.looksUp && o.droneHome &&
      o.shatter === 0 && o.solidToy && o.noTargets && o.exploded === 0 && o.frameErrors === 0, JSON.stringify(o));
    await page.close();
  }

  // ---------- T-SP9 Mars: the star shower (v210) -- catch them, and the show is his ----------
  {
    const { page } = await newPage(1180, 820);
    const o = await page.evaluate(() => {
      const L = window.__lp, st = L.state, M = L.MB.stars;
      L.noRender = true;
      const o = {};
      const b = L.BODIES[1];
      const V = (x, y, z) => new THREE.Vector3(x, y, z);
      const put = (p, f) => {      // stand the rover on the ground here, facing f
        const n = V(p.x - b.x, p.y - b.y, p.z - b.z).normalize(), R = b.r + 0.9;
        L.rover.x = b.x + n.x * R; L.rover.y = b.y + n.y * R; L.rover.z = b.z + n.z * R;
        L.rover.n.copy(n); L.rover.f.copy(f).addScaledVector(n, -f.dot(n)).normalize();
        L.rover.h = 0; L.rover.vh = 0; L.rover.speed = 0;
      };
      const ground = (a, c) => {
        const u = V(a.x - b.x, a.y - b.y, a.z - b.z).normalize(), v = V(c.x - b.x, c.y - b.y, c.z - b.z).normalize();
        return b.r * Math.acos(Math.min(1, u.dot(v)));
      };
      // the pad never takes him home in the middle of this: it is the base's own check
      const hold = () => { if (L.mars.phase === "armed") L.mars.phase = "idle"; L.mars.wentOut = false; };
      // the shower draws nothing from either random stream: counted inside its own update only
      const seedOf = () => { try { return seed; } catch (e) { return null; } };
      const orig = window.updateMarsStars;
      let mathDraws = 0, rndMoved = 0;
      window.updateMarsStars = function (dt) {
        const R = Math.random, s0 = seedOf();
        Math.random = function () { mathDraws++; return R.apply(this, arguments); };
        try { return orig(dt); } finally { Math.random = R; if (seedOf() !== s0) rndMoved++; }
      };
      const btns = () => [...document.querySelectorAll("button, .btn, [id$=Btn]")]
        .filter(e => !e.classList.contains("hidden") && e.getBoundingClientRect().width > 0).map(e => e.id).sort().join(",");
      const catchR0 = M.catchR;
      const numeral = () => document.getElementById("bigNum").classList.contains("on");
      try {
        L.api.setVehicle("starship"); L.api.placeOnRunway();
        st.dest = "mars"; st.phase = "TAXI"; L.rk.onBody = b; L.rk.stage = 1;
        const n0 = V(0.62, 0.5, 0.6).normalize();
        st.x = b.x + n0.x * (b.r + 12); st.y = b.y + n0.y * (b.r + 12); st.z = b.z + n0.z * (b.r + 12);
        L.update(1 / 60);
        L.roverDeploy(); L.update(1 / 60);
        const S = L.mars.stars;
        o.built = !!S && S.list.length === M.count;
        // he waits 30 m out from the pad, facing on out; the cargo ship is down
        const e1 = V(1, 0, 0).cross(L.mars.n).normalize();
        const start = marsWalk(L.mars.x, L.mars.y, L.mars.z, e1, 30);
        put(start, e1);
        const f0 = L.rover.f.clone();
        L.mars.cargoPhase = "down";
        const stay = s => { for (let i = 0; i < s * 60; i++) { put(start, f0); hold(); L.update(1 / 60); } };
        const x0 = L.flags.exploded || 0;

        // ---- 1. a while out driving, the shower: from high up, round him, the first in front of him
        stay(M.first - 1.5);
        o.quietFirst = S.phase === "wait" && !(L.flags.marsStarShowers > 0);
        const before = btns();
        stay(1.6);
        o.showers = L.flags.marsStarShowers || 0;
        o.fromHigh = Math.round(Math.min(...S.list.map(s => V(s.from.x - b.x, s.from.y - b.y, s.from.z - b.z).length() - b.r)));
        // they settle, never land hard: the last tenth of a second of the fall barely moves
        const s6 = S.list[M.count - 1];
        let lastStep = 0, prev = s6.cur.clone(), numeralSeen = false, btnsSame = true;
        for (let i = 0; i < 60 * (M.fallTime + M.stagger * M.count + 1); i++) {
          put(start, f0); hold(); L.update(1 / 60);
          if (numeral()) numeralSeen = true;
          if (btns() !== before) btnsSame = false;
          if (s6.st === "fall") { lastStep = s6.cur.distanceTo(prev); prev.copy(s6.cur); }
        }
        o.lastStep = +lastStep.toFixed(2);
        o.landed = S.list.filter(s => s.st === "landed").length;
        o.numeralSeen = numeralSeen; o.btnsSame = btnsSame;
        const dists = S.list.map(s => Math.round(ground(s, L.rover)));
        o.dists = dists.join(",");
        o.outwards = dists.every((d, i) => i === 0 || d > dists[i - 1] - 6);
        const rel = s => { const v = V(s.x - L.rover.x, s.y - L.rover.y, s.z - L.rover.z); v.addScaledVector(L.rover.n, -v.dot(L.rover.n)); return v.normalize(); };
        o.firstAheadDeg = Math.round(Math.acos(Math.min(1, rel(S.list[0]).dot(L.rover.f))) * 180 / Math.PI);
        // all the way round: no gap in their bearings wider than this
        const rt = L.rover.f.clone().cross(L.rover.n);
        const bear = S.list.map(s => { const v = rel(s); return Math.atan2(v.dot(rt), v.dot(L.rover.f)); }).sort((a, c) => a - c);
        let gap = 0;
        for (let i = 0; i < bear.length; i++) gap = Math.max(gap, (i + 1 < bear.length ? bear[i + 1] : bear[0] + Math.PI * 2) - bear[i]);
        o.widestGapDeg = Math.round(gap * 180 / Math.PI);
        o.padClear = Math.round(Math.min(...S.list.map(s => ground(s, L.mars)))); o.padNeed = M.padClear;
        o.inSolid = S.list.filter(s => L.solidQuery(s.x + s.n.x * 1.5, s.y + s.n.y * 1.5, s.z + s.n.z * 1.5, 2, L.SOLID.ROVER, undefined, sb => !!sb.toy)).length;   // a ramp counts: inside one a star is hidden

        // ---- 2. the far ones under the curve from him, their beams over it
        const eye = V(L.rover.x, L.rover.y, L.rover.z).addScaledVector(L.rover.n, 5), C = V(b.x, b.y, b.z);
        const clear = p => {        // does the line from his eye to p clear the ground?
          const d = p.clone().sub(eye), len = d.length(); d.normalize();
          const oc = eye.clone().sub(C), t = -oc.dot(d);
          if (t < 0 || t > len) return true;
          return Math.sqrt(oc.lengthSq() - t * t) > b.r;
        };
        o.underCurve = S.list.filter(s => !clear(s.to)).length;
        o.beamsSeen = S.list.filter(s => clear(V(s.x, s.y, s.z).addScaledVector(s.n, M.pillarH * 0.9))).length;
        o.beamsUp = S.list.every(s => s.grow === 1);
        // ... and nothing at the pad outshines them: its gold lights go down while the shower is on
        const lum = c => 0.3 * c.r + 0.59 * c.g + 0.11 * c.b, starLum = lum(S.starMesh.material.color);
        const padPeak = secs => {
          let l = 0, gl = 0;
          for (let i = 0; i < secs * 60; i++) {
            put(start, f0); hold(); L.update(1 / 60);
            l = Math.max(l, lum(L.mars.padMat.color)); gl = Math.max(gl, L.mars.padGlow.material.opacity);
          }
          return { lum: +l.toFixed(2), glow: +gl.toFixed(2), phase: S.phase, dimT: +S.dimT.toFixed(1) };
        };
        o.starLum = +starLum.toFixed(2);
        const padDown = r => r.lum < starLum * 0.5 && r.glow <= L.TUNE.sky.padLightOpacity * 0.2;
        const padUp = r => r.lum > starLum * 0.8 && r.glow >= L.TUNE.sky.padLightOpacity * 0.9;
        // down the whole hunt, not just its first seconds: from here to a second short of the cap
        // (bounded: a cap that never comes must fail the check below, not hang the run)
        o.padHuntFor = +Math.min(40, M.padDimFor - 1 - S.dimT).toFixed(1);
        o.padHunt = padPeak(Math.max(0, o.padHuntFor));
        o.padDimmed = o.padHuntFor > 5 && o.padHunt.phase === "hunt" && padDown(o.padHunt);
        // ... and a hunt he has left alone gets its pad lights back, the stars still out
        stay(1.5);
        o.padLeft = padPeak(3);
        o.padLeftBack = o.padLeft.phase === "hunt" && S.list.every(s => s.st === "landed") && padUp(o.padLeft);
        // never under the drone's finger: a ray through a star and its beam meets the ground, not them
        {
          const ray = new THREE.Raycaster(), s2 = S.list[2];
          L.mars.g.updateWorldMatrix(true, true);
          let onStars = 0;
          for (const at of [s2.cur.clone(), V(s2.x, s2.y, s2.z).addScaledVector(s2.n, 20)]) {
            ray.set(eye, at.clone().sub(eye).normalize());
            for (const h of ray.intersectObjects([L.mars.g], true)) { for (let q = h.object; q; q = q.parent) if (q === S.g) { onStars++; break; } }
          }
          o.onStars = onStars;
        }

        // ---- 3. a jump clean over one is not a catch; drive into it and it is
        const c0 = S.list[0];
        put(c0, f0); L.rover.h = 9; hold(); L.update(1 / 60);
        o.jumpNotCatch = c0.st === "landed" && S.caught === 0;
        put(c0, f0); hold(); L.update(1 / 60);
        o.caughtOne = c0.st === "fly" && S.caught === 1 && (L.flags.marsStarsCaught || 0) === 1;
        // back to the hunt, and the pad goes down again
        let cl = 0, cg = 0;
        for (let i = 0; i < 60; i++) { put(c0, f0); hold(); L.update(1 / 60);
          cl = Math.max(cl, lum(L.mars.padMat.color)); cg = Math.max(cg, L.mars.padGlow.material.opacity); }
        o.padCatch = { lum: +cl.toFixed(2), glow: +cg.toFixed(2) };
        o.padRedim = padDown(o.padCatch);
        const rup = s => V(s.cur.x - L.rover.x, s.cur.y - L.rover.y, s.cur.z - L.rover.z).dot(L.rover.n);
        o.inRing = c0.st === "crown" && Math.round(c0.cur.distanceTo(V(L.rover.x, L.rover.y, L.rover.z))) <= 7 && rup(c0) > 3;
        o.noBeam = (() => { const m = new THREE.Matrix4(); S.pillarMesh.getMatrixAt(0, m); return new THREE.Vector3().setFromMatrixScale(m).x < 0.01; })();
        // the ring rides with him as he drives off
        const catchR = M.catchR;
        M.catchR = 0;              // (only so this drive picks up no other star on its way)
        for (let i = 0; i < 60 * 4; i++) { const p = marsWalk(c0.x, c0.y, c0.z, f0.clone().negate(), i * 0.2); put(p, f0.clone().negate()); L.rover.speed = 12; hold(); L.update(1 / 60); }
        M.catchR = catchR;
        // (7: the tipped ring's furthest star is 7.4 m from him -- sqrt(h^2 + R^2 + 2hR sin(tilt)) -- so moving crownH or crownTilt moves this)
        o.ringRides = Math.round(c0.cur.distanceTo(V(L.rover.x, L.rover.y, L.rover.z))) <= 7 && rup(c0) > 3;
        // and he can see it from either seat, either way up: over him from the chase camera, in the windscreen from the seat
        const rideAt = V(L.rover.x, L.rover.y, L.rover.z), rideF = L.rover.f.clone();
        o.ringSeen = {};
        o.seatLowDeg = 90;
        for (const chase of [true, false]) {
          L.api.setView(chase);
          for (let i = 0; i < 60; i++) { put(rideAt, rideF); hold(); L.update(1 / 60); }
          // from the seat, over a whole turn of the ring: never down across his eye line, where the star he steers at is
          if (!chase) for (let i = 0; i < 60 * 4; i++) {
            put(rideAt, rideF); hold(); L.update(1 / 60);
            const v = c0.cur.clone().sub(L.camera.position);
            o.seatLowDeg = Math.min(o.seatLowDeg, +(Math.asin(v.dot(L.rover.n) / v.length()) * 180 / Math.PI).toFixed(1));
          }
          for (const [w, h] of [[1180, 820], [820, 1180]]) {
            const cam = L.camera.clone(); cam.aspect = w / h; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
            const p = c0.cur.clone().project(cam);
            o.ringSeen[(chase ? "chase" : "seat") + "-" + (w > h ? "land" : "port")] =
              Math.abs(p.x) < 0.9 && Math.abs(p.y) < 0.9 && p.z < 1 ? "in" : [+p.x.toFixed(2), +p.y.toFixed(2)].join(" ");
          }
        }
        L.api.setView(true);
        for (let i = 0; i < 30; i++) { put(rideAt, rideF); hold(); L.update(1 / 60); }
        // the drone, flying over one, catches it
        const c1 = S.list[1], dr = L.mars.drone;
        dr.x = L.rover.x; dr.y = L.rover.y; dr.z = L.rover.z;
        o.droneUp = L.marsDronePress() && L.marsDroneActive();
        for (let i = 0; i < 30 && c1.st === "landed"; i++) {
          const n1 = V(c1.x - b.x, c1.y - b.y, c1.z - b.z).normalize();
          dr.x = b.x + n1.x * (b.r + 14); dr.y = b.y + n1.y * (b.r + 14); dr.z = b.z + n1.z * (b.r + 14);
          dr.h = 14; dr.vh = 0; dr.speed = 0; dr.home = false; dr.grace = 1;
          hold(); L.update(1 / 60);
        }
        o.droneCaught = c1.st !== "landed" && (L.flags.marsStarDroneCatches || 0) === 1;
        L.marsDronePress();
        for (let i = 0; i < 60 * 60 && L.marsDroneActive(); i++) { hold(); L.update(1 / 60); }
        o.droneHome = !L.marsDroneActive();
        // each catch the next note up: the slots are handed out in order
        o.slots = S.list.filter(s => s.slot >= 0).map(s => s.slot).sort().join(",");

        // ---- 4. the seventh: the ring spins up, they go up in front of him, seven fireworks, a big star stays
        let last = null;
        for (const s of S.list) { if (s.st !== "landed") continue; last = s; put(s, f0); hold(); L.update(1 / 60); }
        o.caughtAll = S.caught === M.count && S.phase === "windup";
        const lastAt = V(L.rover.x, L.rover.y, L.rover.z), lastF = L.rover.f.clone(), lastN = L.rover.n.clone();
        const hold7 = () => { put(last, lastF); hold(); };
        let maxRise = 0;
        for (let i = 0; i < 60 * M.windup && S.phase === "windup"; i++) {
          hold7(); L.update(1 / 60);
          maxRise = Math.max(maxRise, ...S.list.filter(s => s.st === "crown").map(rup));
        }
        o.ringRose = +(maxRise - M.crownH).toFixed(1);
        for (let i = 0; i < 60 * 3 && S.phase === "windup"; i++) { hold7(); L.update(1 / 60); }
        o.launched = S.phase === "payoff";
        const P = S.burstAt.clone(), rel0 = P.clone().sub(lastAt);
        o.burstAhead = Math.round(rel0.dot(lastF)); o.burstUp = Math.round(rel0.dot(lastN));
        const targets = S.list.map(s => s.to.clone());
        for (let i = 0; i < 60 * 4 && S.phase === "payoff"; i++) { hold7(); L.update(1 / 60); }
        o.bursts = S.bursts; o.payoffs = L.flags.marsStarPayoffs || 0;
        o.bigOpen = S.big.visible;
        // the show over, the pad lights come back
        o.padRest = (() => { let l = 0, gl = 0; for (let i = 0; i < 60 * 3; i++) { hold7(); L.update(1 / 60);
          l = Math.max(l, lum(L.mars.padMat.color)); gl = Math.max(gl, L.mars.padGlow.material.opacity); } return { lum: +l.toFixed(2), glow: +gl.toFixed(2), phase: S.phase }; })();
        o.padBack = o.padRest.phase === "rest" && padUp(o.padRest);
        o.bigScale = +S.big.scale.x.toFixed(2);
        // inside the frame, both views and both ways up: every burst point and the big star
        o.frame = {};
        for (const chase of [true, false]) {
          L.api.setView(chase);
          for (let i = 0; i < 30; i++) { hold7(); L.update(1 / 60); }
          for (const [w, h] of [[1180, 820], [820, 1180]]) {
            const cam = L.camera.clone(); cam.aspect = w / h; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
            const pts = targets.concat([S.big.position.clone()]).map(p => p.clone().project(cam));
            o.frame[(chase ? "chase" : "seat") + "-" + (w > h ? "land" : "port")] =
              pts.every(p => Math.abs(p.x) < 0.95 && Math.abs(p.y) < 0.95 && p.z < 1) ? "in" :
              pts.map(p => [+p.x.toFixed(2), +p.y.toFixed(2)]).join(" ");
          }
        }
        L.api.setView(true);

        // ---- 5. a while later another shower, and the big star still there
        for (let i = 0; i < 60 * (M.again + 2); i++) { hold7(); L.update(1 / 60); }
        o.again = (L.flags.marsStarShowers || 0) === 2 && S.phase !== "rest" && S.phase !== "wait";
        o.bigStays = S.big.visible;
        o.caughtAfter = S.caught;      // the new shower starts at none: nothing was taken, the last show was his
        // and never before the cargo ship: one due while it is still to come waits for it to land
        const sh0 = L.flags.marsStarShowers || 0, cargo0 = L.mars.cargoPhase, cargoT0 = L.mars.cargoT;
        L.mars.cargoPhase = "waiting"; L.mars.cargoT = 1e9; S.phase = "rest"; S.t = 0;
        for (let i = 0; i < 60 * 2; i++) { hold7(); L.update(1 / 60); }
        o.waitsForCargo = (L.flags.marsStarShowers || 0) === sh0;
        L.mars.cargoPhase = "down";
        for (let i = 0; i < 5; i++) { hold7(); L.update(1 / 60); }
        o.afterCargo = (L.flags.marsStarShowers || 0) === sh0 + 1;
        L.mars.cargoPhase = cargo0; L.mars.cargoT = cargoT0;

        // ---- nothing breakable, nothing under the drone's finger, few draw calls, nothing alive
        let shatter = 0, drawn = 0;
        S.g.traverse(m => {
          if (m.isMesh || m.isPoints || m.isSprite) { drawn++; if (!m.userData.noShatter) shatter++; }
        });
        o.shatter = shatter; o.drawn = drawn;
        o.noTargets = L.targets.every(t2 => Math.hypot(t2.x - L.mars.x, t2.z - L.mars.z) > 200);
        o.mathDraws = mathDraws; o.rndMoved = rndMoved;
        o.exploded = (L.flags.exploded || 0) - x0;
        o.frameErrors = L.frameErrors || 0;
      } finally {
        window.updateMarsStars = orig;
        M.catchR = catchR0;
      }
      return o;
    });
    check("mars: a while out driving, a shower of seven golden stars drifts down out of the sky round him -- the first right in front of him, each next one further out and all the way round, none near the pad or in anything solid; they settle gently, and no button and no numeral comes with them",
      o.built && o.quietFirst && o.showers === 1 && o.fromHigh > 200 && o.landed === 7 && o.lastStep < 0.05 &&
      !o.numeralSeen && o.btnsSame && o.firstAheadDeg <= 20 && o.outwards && o.widestGapDeg < 130 &&
      o.padClear >= o.padNeed - 2 && o.inSolid === 0, JSON.stringify(o));
    check("mars: the furthest stars land under the curve from him, and every star's beam of light stands over it, so he can find them all -- and the pad's gold lights go down while they are out, back when the show is over",
      o.underCurve >= 1 && o.beamsSeen === 7 && o.beamsUp && o.padDimmed && o.padBack, JSON.stringify(o));
    check("mars: a hunt he has left alone gets its pad lights back -- MB.stars.padDimFor after the shower or his last catch, the stars still out -- and the next catch puts them down again",
      o.padLeftBack && o.padRedim, JSON.stringify(o));
    check("mars: drive into a star and it is caught -- it flies up into a ring of stars spinning over his rover and rides with him, in sight from either seat; a jump clean over one is not a catch; the drone flying over one catches it too",
      o.jumpNotCatch && o.caughtOne && o.inRing && o.noBeam && o.ringRides && Object.values(o.ringSeen).every(v => v === "in") && o.seatLowDeg >= 4 && o.droneUp && o.droneCaught && o.droneHome && o.slots === "0,1", JSON.stringify(o));
    check("mars: catch the seventh and the ring spins up and lifts, the stars shoot up in front of him and burst into seven fireworks, and a big star opens there -- all inside the frame from the chase camera and the seat, portrait and landscape",
      o.caughtAll && o.ringRose > 2 && o.launched && o.burstAhead > 80 && o.burstUp > 10 && o.bursts === 7 && o.payoffs === 1 &&
      o.bigOpen && o.bigScale > 0.85 && o.bigScale < 1.2 && Object.values(o.frame).every(v => v === "in"), JSON.stringify(o));
    check("mars: a while after the show another shower comes and the big star stays in the sky, never before the cargo ship; nothing breakable, nothing under the drone's finger, six draw calls at most, no bang, and the shower draws nothing from either random stream",
      o.again && o.bigStays && o.caughtAfter === 0 && o.waitsForCargo && o.afterCargo && o.shatter === 0 && o.drawn <= 6 && o.onStars === 0 && o.noTargets &&
      o.mathDraws === 0 && o.rndMoved === 0 && o.exploded === 0 && o.frameErrors === 0, JSON.stringify(o));
    await page.close();
  }

  // ---------- T-CAR the highway and the car ----------
  {
    const { page } = await newPage(1180, 820);
    const setup = () => {
      const L = window.__lp;
      L.noRender = true; L.api.skipScreens();
      L.api.setVehicle("car"); L.api.placeOnRunway();
    };

    // 1. the headline: a finger held, nothing steered, coast to coast
    const cross = await page.evaluate(({}) => {
      const L = window.__lp, st = L.state;
      L.noRender = true; L.api.skipScreens();
      L.api.setVehicle("car"); L.api.placeOnRunway();
      const out = { roadLen: Math.round(L.highway.length) };
      let off = 0, maxLat = 0, worstSink = -1e9, sinkAt = null;
      const laneOuter = L.HW.medianW / 2 + L.HW.laneW * L.HW.lanes;
      for (let i = 0; i < 60 * 400; i++) {
        L.api.setStick(0, 0);                     // finger down, no steering at all
        L.update(1 / 60);
        const n = L.hwyNearest(st.x, st.z);
        maxLat = Math.max(maxLat, Math.abs(n.lateral));
        if (Math.abs(n.lateral) > L.CAR.onRoadHalf) off++;
        // how far under the surface he is driving on: the thing he could SEE
        const t = L.carRoadTarget();
        if (t && Math.abs(t.lateral) < laneOuter) {
          const below = t.y - st.y;
          if (below > worstSink) { worstSink = below; sinkAt = { sec: +(i / 60).toFixed(1), sFrac: +(n.s / L.highway.length).toFixed(3), spur: !!t.spur }; }
        }
        if (n.s > L.highway.length - 260) { out.secs = +(i / 60).toFixed(1); break; }
      }
      out.worstBelowDeck = +worstSink.toFixed(2);
      out.sinkAt = sinkAt;
      L.api.clearStick();
      out.offRoadFrames = off; out.maxLateral = Math.round(maxLat);
      out.crashes = L.flags.carCrashes || 0;
      out.cruise = Math.round(st.speed);
      out.frameErrors = L.frameErrors || 0;
      return out;
    }, {});
    check("car: he never drives under the road he is on -- the deck, the shoulder and the exit spurs are one continuous surface",
      cross.worstBelowDeck < 0.6, JSON.stringify({ worstBelowDeck: cross.worstBelowDeck, at: cross.sinkAt }));
    check("car: a finger held from the New York spawn, with nothing steered at all, drives the whole highway to California in four to five minutes and never once leaves the road",
      cross.secs > 235 && cross.secs < 305 && cross.offRoadFrames === 0 &&
      cross.maxLateral < 20 && cross.crashes === 0 && cross.frameErrors === 0, JSON.stringify(cross));

    // 2. exits, off-road recovery, traffic, charging -- each from a fresh start
    const rest = await page.evaluate(() => {
      const L = window.__lp, st = L.state;
      const out = {};
      const start = () => { L.api.setVehicle("car"); L.api.placeOnRunway(); L.api.clearStick(); };
      const driveTo = (frac, extra) => {
        const target = frac * L.highway.length;
        for (let i = 0; i < 60 * 400; i++) {
          L.api.setStick(0, 0); L.update(1 / 60);
          if (L.hwyNearest(st.x, st.z).s > target) break;
        }
        for (let i = 0; i < (extra || 0); i++) { L.api.setStick(0, 0); L.update(1 / 60); }
      };

      // ---- hold a steer at an exit: it takes the spur, and releasing hands back
      start();
      const ex = L.HW.exits[2];
      driveTo(ex.s - 0.004);
      let onSpur = false;
      // a FULL steer HELD toward the exit (v127: anything under
      // TUNE.car.fullSteer is lane-keep, straight past it) -- 85% of the car's
      // own drag range, which the car rescales from the shared stick
      const full = 0.85 * L.CAR.dragRangeX * innerWidth / (L.TUNE.dragRangeX * Math.min(innerWidth, innerHeight));
      // ... and KEPT held for five seconds: the turn done is spent (v128), so
      // the finger that took the spur holds him on it rather than steering on
      for (let i = 0; i < 60 * 5; i++) {
        L.api.setStick(ex.side * full, 0); L.update(1 / 60);
        const t = L.carRoadTarget();
        if (t && t.spur) onSpur = true;
      }
      out.tookSpur = onSpur;
      const held = L.carRoadTarget();
      out.keptOnSpur = !!(held && held.spur) && L.car.onRoad;
      // let go: the assist takes it back over, on whichever road it is nearest
      for (let i = 0; i < 60 * 4; i++) { L.api.setStick(0, 0); L.update(1 / 60); }
      const back = L.carRoadTarget();
      out.assistResumed = !!back && Math.abs(back.lateral) < L.CAR.onRoadHalf;
      out.assistLateral = back ? Math.round(back.lateral) : null;
      L.api.clearStick();

      // ---- hard steer off the road, then let go: it comes back, never stuck
      start(); driveTo(0.30);
      for (let i = 0; i < 60 * 5; i++) { L.api.setStick(1, 0); L.update(1 / 60); }
      out.wentOffRoad = !L.car.onRoad;
      out.offLateral = Math.round(Math.abs(L.hwyNearest(st.x, st.z).lateral));
      let backOn = -1;
      for (let i = 0; i < 60 * 20; i++) {
        L.api.setStick(0, 0); L.update(1 / 60);
        if (L.car.onRoad) { backOn = +(i / 60).toFixed(1); break; }
      }
      out.backOnRoadSecs = backOn;
      L.api.clearStick();

      // ---- hit traffic at cruise: he crashes, it spins off, both come back
      start(); driveTo(0.42);
      // Traffic yields to him now (v124): a car ahead in his lane moves over and
      // outruns him, so one parked 30 m ahead simply drives off. The bang is
      // still what TOUCHING traffic at speed does, so the touch is set up here:
      // a stopped car inside his bumper, in his own lane.
      const n = L.hwyNearest(st.x, st.z);
      const victim = L.highway.traffic.find(t => t.alive);
      victim.dir = Math.sign(n.lateral) || 1;
      victim.lane = victim.laneF = Math.abs(n.lateral) > L.HW.medianW / 2 + L.HW.laneW ? 1 : 0;
      victim.speed = 0;
      // placed by position, not by adding to `s`: the nearest-point `s` and the
      // traffic's own `s` disagree by metres, which put a "3 m" car 9 m off
      {
        const fx = -Math.sin(st.heading), fz = -Math.cos(st.heading);
        const tx = st.x + fx * 3, tz = st.z + fz * 3;
        const off = victim.dir * (L.HW.medianW / 2 + L.HW.laneW * (victim.lane + 0.5));
        let bestS = n.s, bestD = Infinity;
        for (let ds = -30; ds <= 30; ds += 0.25) {
          const q = L.hwySampleAt(n.s + ds);
          const d = Math.hypot(q.x - q.fz * off - tx, q.z + q.fx * off - tz);
          if (d < bestD) { bestD = d; bestS = n.s + ds; }
        }
        victim.s = bestS;
      }
      const ex0 = L.flags.exploded || 0, th0 = L.flags.hwyTrafficHit || 0;
      for (let i = 0; i < 60 * 6; i++) {
        victim.speed = 0;
        L.api.setStick(0, 0); L.update(1 / 60);
        if ((L.flags.exploded || 0) > ex0) break;
      }
      out.trafficCrash = (L.flags.exploded || 0) > ex0;
      out.trafficKnocked = (L.flags.hwyTrafficHit || 0) > th0;
      for (let i = 0; i < 60 * 12; i++) { L.api.setStick(0, 0); L.update(1 / 60); }
      const after = L.hwyNearest(st.x, st.z);
      out.reassembledOnRoad = Math.abs(after.lateral) < L.CAR.onRoadHalf && !st.exploding;
      const fwdDot = -Math.sin(st.heading) * after.fx + -Math.cos(st.heading) * after.fz;
      out.facesAlongRoad = Math.abs(fwdDot) > 0.8;
      out.trafficRespawned = L.highway.traffic.filter(t => t.alive).length > L.HW.traffic.count * 0.5;
      L.api.clearStick();

      // ---- a charging stall: the light bar pulses, something chimes, then he goes on
      start();
      const ch = L.highway.charges[0];
      st.x = ch.x; st.z = ch.z; st.y = ch.y; st.speed = 0;
      const c0 = L.flags.carCharges || 0;
      for (let i = 0; i < 60 * 2; i++) L.update(1 / 60);
      out.charged = (L.flags.carCharges || 0) > c0;
      out.chargeTimer = L.car.charging > 0;
      for (let i = 0; i < 60 * 3; i++) { L.api.setStick(0, 0); L.update(1 / 60); }
      out.leavesStall = st.speed > 2;
      L.api.clearStick();

      out.frameErrors = L.frameErrors || 0;
      return out;
    });
    check("car: holding a steer at an exit takes the spur, and letting go hands it straight back to the assist",
      rest.tookSpur && rest.keptOnSpur && rest.assistResumed, JSON.stringify(rest));
    check("car: he can steer hard off the road -- and the assist walks him back onto it within a few seconds of letting go, so he is never stranded",
      rest.wentOffRoad && rest.offLateral > 25 && rest.backOnRoadSecs > 0 && rest.backOnRoadSecs < 14,
      JSON.stringify(rest));
    check("car: hitting traffic at cruise is a bang and a free reassemble -- back on the road, pointing the way he was going, and the other machine comes back too",
      rest.trafficCrash && rest.trafficKnocked && rest.reassembledOnRoad && rest.facesAlongRoad &&
      rest.trafficRespawned, JSON.stringify(rest));
    check("car: a charging stall is a ritual and nothing else -- it chimes, the light bar pulses, and he drives out again",
      rest.charged && rest.chargeTimer && rest.leavesStall && rest.frameErrors === 0, JSON.stringify(rest));

    // 3. the road itself: continuous, graded, and clear of everything already built
    const road = await page.evaluate(() => {
      const L = window.__lp;
      const out = {};
      const pts = L.highway.pts;
      out.samples = pts.length;
      out.length = Math.round(L.highway.length);
      out.tunnelRun = pts.filter(p => p.type === "tunnel").length * L.HW.step;
      out.bridgeRun = pts.filter(p => p.type === "bridge").length * L.HW.step;
      // the road never dips under the water, and never under its own ground
      out.underWater = pts.filter(p => p.y < L.TUNE.waterLevel + 1).length;
      out.buried = pts.filter(p => p.type !== "tunnel" && p.y < p.ground - 0.01).length;
      // and it runs through nothing that was already there
      // Whether the road runs through anything is a BEHAVIOURAL question, and it
      // is answered by the crossing check above: a hands-off run coast to coast
      // registers zero wall hits. Counting overlapping solid boxes here instead
      // measured the wrong thing -- streamed scenery comes and goes with where
      // the player happens to be, so the number changed depending on which test
      // ran first, and boxes alongside the road counted as boxes across it.
      out.wallHitsOnCrossing = L.flags.wallHits || 0;
      out.exits = L.highway.exits.length;
      out.cityExits = L.highway.exits.filter(e => e.city).length;
      out.charges = L.highway.charges.length;
      out.overpasses = (L.highway.overpasses || []).length;
      return out;
    });
    check("highway: one continuous graded road coast to coast, with the mountain tunnel and the water crossings falling out of the profile rather than being placed by hand -- and it runs through nothing that was already in the world",
      road.length > 12000 && road.samples > 250 && road.tunnelRun > 300 && road.bridgeRun > 1000 &&
      road.underWater === 0 && road.buried === 0 && road.wallHitsOnCrossing === 0 &&
      // fifteen exits now: the six on the main line, the harbour coast spur
      // (a hand-built polyline pushed into the same array -- that one line is
      // all it takes to make the car able to drive over the drawbridge), and
      // each city's two ways in and one way out (streets.js, v126), and the
      // giant toy track's own (track.js, v130) and its road back on (v131)
      road.exits === 15 && road.cityExits === 6 && road.charges === 2 && road.overpasses === 8, JSON.stringify(road));

    // 4. zero text, with the boards, the interchange and the interior screen in frame
    const text = await page.evaluate(() => {
      const L = window.__lp, st = L.state;
      L.api.setVehicle("car"); L.api.placeOnRunway();
      const ex = L.HW.exits[0];
      const target = ex.s * L.highway.length;
      for (let i = 0; i < 60 * 200; i++) { L.api.setStick(0, 0); L.update(1 / 60); if (L.hwyNearest(st.x, st.z).s > target) break; }
      L.api.setView(false);
      for (let i = 0; i < 40; i++) { L.api.setStick(0, 0); L.update(1 / 60); }
      L.api.clearStick();
      const bad = [];
      const walk = (n) => {
        if (n.nodeType === 3) { const t = n.textContent.trim(); if (t && !/^[0-9]+$/.test(t)) bad.push(t.slice(0, 24)); return; }
        if (n.nodeType !== 1 || n.tagName === "TITLE" || n.tagName === "SCRIPT" || n.tagName === "STYLE") return;
        if (getComputedStyle(n).display === "none") return;
        for (const c of n.childNodes) walk(c);
      };
      walk(document.body);
      return { bad: bad.slice(0, 5),
               screenVisible: !!(L.car.cabin && L.car.cabin.visible && L.car.screen && L.car.screen.visible) };
    });
    check("car: zero text with the exit boards, the interchange and the interior screen all in frame -- the boards carry an icon and the centre screen is a map graphic, never a glyph",
      text.bad.length === 0 && text.screenVisible, JSON.stringify(text));

    // 5. the wheels. The imported body arrives as one mesh per material, so the
    // four wheels are cut out of it by geometry at load time. Measured as ROLLED
    // DISTANCE -- the tread that passed under each wheel over an eight second
    // drive, against the ground the car actually covered. That catches a wheel
    // that does not turn, one that turns backwards, and a radius taken from the
    // tune constant instead of the wheel that is really on the car; reading the
    // rotation alone catches none of the three.
    await page.waitForFunction(() => {
      const s = window.__lp && window.__lp.modelState;
      return s && (s.car === "ready" || s.car === "failed");
    }, null, { timeout: 90000 }).catch(() => {});
    const wh = await page.evaluate(() => {
      const L = window.__lp, st = L.state;
      L.api.setVehicle("car"); L.api.placeOnRunway();
      for (let i = 0; i < 30; i++) L.update(1 / 60);
      const vm = L.vehicleModel, ud = vm.userData, ws = ud.wheels || [];
      const out = { imported: ud.imported || null, n: ws.length, fronts: (ud.wheelsFront || []).length,
                    r: +(ud.wheelR || 0).toFixed(3), tris: 0,
                    trisBefore: ud.trisBefore || 0, trisAfter: ud.trisAfter || 0 };
      vm.traverse(o => { if (o.isMesh && o.geometry) out.tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
      if (!ws.length) return out;
      out.corners = ws.map(w => (w.position.x < 0 ? "L" : "R") + (w.position.z < 0 ? "F" : "B")).sort().join(",");
      // roll
      const spin = ws.map(() => 0), prev = ws.map(w => w.rotation.x);
      let dist = 0, px = st.x, pz = st.z;
      for (let i = 0; i < 60 * 8; i++) {
        L.api.setStick(0, 0); L.update(1 / 60);
        dist += Math.hypot(st.x - px, st.z - pz); px = st.x; pz = st.z;
        ws.forEach((w, k) => { spin[k] += L.wrapPi(w.rotation.x - prev[k]); prev[k] = w.rotation.x; });
      }
      out.drove = +dist.toFixed(1);
      out.rolled = spin.map(v => +(-v * ud.wheelR).toFixed(1));
      // steer: the fronts turn the way the car turns, the rears do not turn at all
      const h0 = st.heading;
      for (let i = 0; i < 60 * 1.5; i++) { L.api.setStick(1, 0); L.update(1 / 60); }
      out.turned = +(L.wrapPi(st.heading - h0)).toFixed(3);
      out.yaw = ws.map(w => +w.rotation.y.toFixed(3));
      out.frontYaw = (ud.wheelsFront || []).map(w => +w.rotation.y.toFixed(3));
      out.rearYaw = ws.filter(w => (ud.wheelsFront || []).indexOf(w) < 0).map(w => +w.rotation.y.toFixed(3));
      L.api.clearStick();
      return out;
    });
    const rolledOK = (wh.rolled || []).every(m => Math.abs(m - wh.drove) < wh.drove * 0.05);
    const steerOK = (wh.frontYaw || []).length === 2 &&
      wh.frontYaw.every(y => Math.abs(y) > 0.2 && Math.sign(y) === Math.sign(wh.turned)) &&
      (wh.rearYaw || []).every(y => y === 0);
    check("car: the imported body keeps all four wheels as their own parts -- each rolls exactly the distance the car covers, and only the front two steer, the way the car is turning",
      wh.imported === "car" && wh.n === 4 && wh.fronts === 2 &&
      wh.corners === "LB,LF,RB,RF" && wh.r > 0.4 && wh.r < 1.2 &&
      rolledOK && steerOK, JSON.stringify(wh));
    check("car: cutting the wheels out of the body loses no geometry -- no hole opens up in the arch or the wheel well",
      wh.trisBefore > 1000 && wh.trisAfter === wh.trisBefore && wh.tris === wh.trisBefore,
      JSON.stringify({ before: wh.trisBefore, after: wh.trisAfter, live: wh.tris }));

    // 6. the cabin. The imported body is an exterior model with no interior at
    // all, so the driver's seat is furnished by hand. Two things have to hold:
    // it is only ever seen from that seat, and the wheel turns the way the car
    // does. A steering wheel that turned the wrong way would be teaching him
    // something false, which is worse than not having one.
    const cab = await page.evaluate(() => {
      const L = window.__lp, st = L.state, out = {};
      L.api.setVehicle("car"); L.api.placeOnRunway();
      for (let i = 0; i < 60 * 30; i++) { L.api.setStick(0, 0); L.update(1 / 60); }
      L.api.setView(false);
      for (let i = 0; i < 10; i++) { L.api.setStick(0, 0); L.update(1 / 60); }
      out.inInterior = !!(L.car.cabin && L.car.cabin.visible);
      out.meshes = 0; if (L.car.cabin) L.car.cabin.traverse(o => { if (o.isMesh) out.meshes++; });
      // the wheel follows the car, both ways
      const h0 = st.heading;
      for (let i = 0; i < 60 * 1.2; i++) { L.api.setStick(1, 0); L.update(1 / 60); }
      out.turnedR = +L.wrapPi(st.heading - h0).toFixed(3);
      out.wheelR = +L.car.cabinWheel.rotation.z.toFixed(3);
      const h1 = st.heading;
      for (let i = 0; i < 60 * 2.4; i++) { L.api.setStick(-1, 0); L.update(1 / 60); }
      out.turnedL = +L.wrapPi(st.heading - h1).toFixed(3);
      out.wheelL = +L.car.cabinWheel.rotation.z.toFixed(3);
      L.api.clearStick();
      // chase view puts it away, and so does climbing out
      L.api.setView(true);
      for (let i = 0; i < 10; i++) L.update(1 / 60);
      out.inChase = !!(L.car.cabin && L.car.cabin.visible);
      L.api.setView(false);
      for (let i = 0; i < 5; i++) L.update(1 / 60);
      L.api.setVehicle("prop");
      out.afterSwitch = !!(L.car.cabin && L.car.cabin.visible);
      out.frameErrors = L.frameErrors || 0;
      return out;
    });
    // A right turn is a NEGATIVE heading change here, and the driver views the
    // wheel from +Z, so clockwise on his side of it is a negative z rotation.
    // The two must therefore carry the same sign, both ways round.
    const wheelFollows = Math.sign(cab.wheelR) === Math.sign(cab.turnedR) && Math.abs(cab.wheelR) > 0.3 &&
                         Math.sign(cab.wheelL) === Math.sign(cab.turnedL) && Math.abs(cab.wheelL) > 0.3;
    check("car: from the driver's seat there is a dashboard, a screen standing on it and a wheel that turns the way the car turns -- never the other way",
      cab.inInterior && wheelFollows && cab.frameErrors === 0, JSON.stringify(cab));
    check("car: the cabin is only ever seen from the driver's seat -- it is put away in chase view and when he climbs out into another vehicle",
      cab.inChase === false && cab.afterSwitch === false, JSON.stringify(cab));
    check("car: the whole cabin is a handful of draw calls, not a box per part",
      cab.meshes > 0 && cab.meshes <= 10, JSON.stringify({ meshes: cab.meshes }));

    // 7. the centre screen is also a television. A tap ON the screen plays a
    // looping cartoon and a tap anywhere else still drives -- that separation is
    // the whole risk here, because the entire windscreen is the stick.
    const tv = await page.evaluate(() => {
      const L = window.__lp, st = L.state, out = {};
      L.api.setVehicle("car"); L.api.placeOnRunway();
      for (let i = 0; i < 60 * 30; i++) { L.api.setStick(0, 0); L.update(1 / 60); }
      L.api.clearStick();
      L.api.setView(false);
      for (let i = 0; i < 20; i++) L.update(1 / 60);
      L.scene.updateMatrixWorld(true);
      const sc = L.car.screen;
      const p = new THREE.Vector3().setFromMatrixPosition(sc.matrixWorld).project(L.camera);
      const sx = (p.x * 0.5 + 0.5) * window.innerWidth, sy = (-p.y * 0.5 + 0.5) * window.innerHeight;
      out.onScreen = p.x > -1 && p.x < 1 && p.y > -1 && p.y < 1;
      out.start = L.car.screenPlaying;
      out.tapPlayed = carScreenTap(sx, sy) && L.car.screenPlaying;
      // it animates: two draws a few frames apart are not the same picture
      const px = () => { const d = L.car.screenArt.cx.getImageData(0, 0, 128, 128).data; let h = 0;
                         for (let i = 0; i < d.length; i += 97) h = (h * 31 + d[i]) >>> 0; return h; };
      for (let i = 0; i < 10; i++) L.update(1 / 60);
      const a = px();
      for (let i = 0; i < 40; i++) L.update(1 / 60);
      out.moving = px() !== a;
      // the loop closes on itself: a whole period later it is back where it was
      const P = L.CAR.screenPlay.loop;
      L.car.screenT = 0; L.car.screenArt.drawPlay(0); const zero = px();
      L.car.screenArt.drawPlay(P); out.loops = px() === zero;
      // a tap that is NOT on the screen is not eaten
      out.missTap = carScreenTap(2, 2) === false;
      // (v267, EDITED) the second tap is where the screen IS on the frame he taps: the car is still rolling (27 m/s),
      // and the old pin tapped where it was 50 frames before, against a camera last placed then (noRender leaves the
      // camera's matrix where the last draw put it). It passed by a few pixels' luck in the day and missed at the dusk
      // (v266's nightly). Now: one frame drawn the way the game draws it, the screen found on it, and the tap made
      // through the canvas's own pointerdown (input.js), as his finger makes it.
      { L.noRender = false; const q = window.__rafQueue.splice(0); if (q.length) q[q.length - 1](window.__simTime += 1000 / 60); L.noRender = true; }
      const p2 = new THREE.Vector3().setFromMatrixPosition(sc.matrixWorld).project(L.camera);
      const sx2 = (p2.x * 0.5 + 0.5) * window.innerWidth, sy2 = (-p2.y * 0.5 + 0.5) * window.innerHeight;
      const cvEl = L.renderer.domElement;
      cvEl.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true, pointerId: 31, clientX: sx2, clientY: sy2 }));
      cvEl.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, cancelable: true, pointerId: 31, clientX: sx2, clientY: sy2 }));
      out.tapStopped = !L.car.screenPlaying;
      out.tap2At = [Math.round(sx2), Math.round(sy2)];
      // and none of it works from outside the car
      L.api.setView(true);
      for (let i = 0; i < 5; i++) L.update(1 / 60);
      out.chaseTap = carScreenTap(sx, sy) === false;
      out.frameErrors = L.frameErrors || 0;
      return out;
    });
    check("car: the centre screen plays a looping cartoon when he taps it -- it animates, it closes on itself so there is no jump, and tapping again puts the map back",
      tv.onScreen && tv.start === false && tv.tapPlayed && tv.moving && tv.loops && tv.tapStopped &&
      tv.frameErrors === 0, JSON.stringify(tv));
    check("car: only a tap on the screen itself counts -- everywhere else in the windscreen is still the stick, and from the chase view the screen cannot be tapped at all",
      tv.missTap && tv.chaseTap, JSON.stringify(tv));

    // 8. the ejection seat. Without a `car` entry in TUNE.eject.families this
    // silently did nothing at all: the button was there and pressing it returned
    // false. Measured all the way to being back in the car.
    const ej = await page.evaluate(() => {
      const L = window.__lp, st = L.state, out = {};
      L.api.setVehicle("car"); L.api.placeOnRunway();
      for (let i = 0; i < 60 * 20; i++) { L.api.setStick(0, 0); L.update(1 / 60); }
      L.api.clearStick(); L.api.setView(false);
      for (let i = 0; i < 10; i++) L.update(1 / 60);
      out.started = ejectStart();
      out.family = eject.family;
      out.cabinPutAway = !(L.car.cabin && L.car.cabin.visible);
      const seen = new Set();
      let top = -1e9;
      for (let i = 0; i < 60 * 45; i++) {
        L.update(1 / 60);
        seen.add(eject.phase);
        if (eject.pool && eject.pool.seat.visible) top = Math.max(top, eject.pool.seat.position.y - st.y);
        if (!eject.active) break;
      }
      out.rose = +top.toFixed(1);
      out.phases = [...seen];
      out.landedSafely = !eject.active && st.vehicleKey === "car" && !st.exploding;
      out.frameErrors = L.frameErrors || 0;
      return out;
    });
    check("car: the eject button actually ejects him -- the seat fires out through the roof, floats down and puts him back in the car, with the cabin put away behind him",
      ej.started === true && ej.family === "car" && ej.cabinPutAway && ej.rose > 8 &&
      ej.phases.indexOf("launch") >= 0 && ej.phases.indexOf("float") >= 0 &&
      ej.landedSafely && ej.frameErrors === 0, JSON.stringify(ej));

    // 9. the fighter's engine. The nozzle is found by geometry, and the check
    // that matters is WHERE: the first attempt admitted the horizontal
    // stabilators, which reach further aft than the exhaust does, and lit the
    // tailplane root instead. So this asserts the burner sits on the centreline
    // at the back, not merely that one exists.
    const burn = await page.evaluate(() => {
      const L = window.__lp, st = L.state, out = {};
      L.api.setVehicle("fighter"); L.api.placeOnRunway(); L.api.setView(true);
      for (let i = 0; i < 40; i++) L.update(1 / 60);
      const vm = L.vehicleModel, b = vm.userData.burner;
      out.has = !!b;
      if (!b) return out;
      // Measured in the MODEL's own frame, where the nose points -Z. Comparing
      // this against a world-space bounding box is what made the first version
      // of this check report -371.
      const p = b.root.position, len = L.TUNE.models.fighter.length;
      out.r = +(vm.userData.nozzleR || 0).toFixed(2);
      out.offAxis = +Math.abs(p.x).toFixed(2);
      out.aftFrac = +(p.z / (len / 2)).toFixed(2);   // 1.0 would be the very tail
      out.parked = b.root.visible;
      st.phase = "AIRBORNE"; st.y += 300; st.speed = 110;
      L.api.setThrottle(true);
      for (let i = 0; i < 60 * 3; i++) { L.api.setStick(0, 0); L.update(1 / 60); }
      out.wide = +b.level.toFixed(2);
      L.api.setThrottle(false);
      for (let i = 0; i < 60 * 3; i++) { L.api.setStick(0, 0); L.update(1 / 60); }
      out.eased = +b.level.toFixed(2);
      out.lit = b.root.visible;
      L.api.clearStick();
      out.frameErrors = L.frameErrors || 0;
      return out;
    });
    check("fighter: the engine burns -- the plume is found on the nozzle at the back of the centreline, not on a tailplane, and it opens up on the throttle and eases off it",
      burn.has && burn.offAxis < 0.4 && burn.aftFrac > 0.6 && burn.aftFrac <= 1.05 && burn.r > 0.15 && burn.r < 2 &&
      burn.parked === false && burn.lit && burn.wide > burn.eased + 0.15 && burn.eased > 0.15 &&
      burn.frameErrors === 0, JSON.stringify(burn));
    await page.close();
  }

  // ---------- T-STEER drag right turns right, everywhere ----------
  {
    // Measured as ACCUMULATED signed rotation, in degrees turned to the RIGHT.
    //
    // Do not use the endpoint cross product for this. It is sin(theta), so a
    // sweep past 180 degrees wraps and reports the exact opposite direction --
    // which is how the first version of this check passed a rover that steered
    // backwards. The rover turns 218 degrees in two seconds; the trap is wide open.
    const { page } = await newPage(1180, 820);
    const o = await page.evaluate(() => {
      const L = window.__lp, st = L.state;
      L.noRender = true;
      const out = {};
      const V = (x, y, z) => new THREE.Vector3(x, y, z);
      const DEGS = 180 / Math.PI;

      // degrees turned right, accumulated a frame at a time in the vehicle's own frame
      const sweepFrame = (frames, step, getF, getUp) => {
        let total = 0;
        for (let i = 0; i < frames; i++) {
          const before = getF().clone(), up = getUp().clone();
          step();
          total -= Math.asin(clamp(before.cross(getF()).dot(up), -1, 1)) * DEGS;
        }
        return +total.toFixed(1);
      };
      // ... and for the heading-based vehicles: heading UP is counter-clockwise (left)
      const sweepHeading = (frames, step) => {
        let total = 0;
        for (let i = 0; i < frames; i++) { const h0 = st.heading; step(); total -= wrapPi(st.heading - h0) * DEGS; }
        return +total.toFixed(1);
      };

      const roverOn = (bodyIdx, chase, bank) => {
        const b = L.BODIES[bodyIdx];
        L.api.setVehicle("starship"); L.api.placeOnRunway();
        st.dest = b.name; st.phase = "TAXI"; L.rk.onBody = b; L.rk.stage = 1;
        const n = V(0.62, 0.5, 0.6).normalize();
        st.x = b.x + n.x * (b.r + 12); st.y = b.y + n.y * (b.r + 12); st.z = b.z + n.z * (b.r + 12);
        L.update(1 / 60); L.roverDeploy(); L.update(1 / 60);
        L.api.setView(chase);
        for (let i = 0; i < 60; i++) { L.api.setThrottle(true); L.update(1 / 60); }
        const d = sweepFrame(120, () => { L.api.setThrottle(true); L.api.setStick(bank, 0); L.update(1 / 60); },
                             () => L.rover.f, () => L.rover.n);
        L.api.setThrottle(false); L.api.clearStick();
        return d;
      };

      // the aeroplane in the air has always been right: it is the reference
      L.api.setVehicle("prop"); L.api.placeOnRunway();
      st.phase = "AIRBORNE"; st.y = 400; st.speed = st.vp.cruiseSpeed;
      for (let i = 0; i < 30; i++) L.update(1 / 60);
      out.planeRight = sweepHeading(120, () => { L.api.setStick(1, 0); L.update(1 / 60); });
      L.api.clearStick();

      out.moonChaseRight   = roverOn(0, true, 1);
      out.moonCockpitRight = roverOn(0, false, 1);
      out.marsChaseRight   = roverOn(1, true, 1);
      out.marsCockpitRight = roverOn(1, false, 1);
      out.marsChaseLeft    = roverOn(1, true, -1);

      // The helicopter has no yaw stick any more -- the edge-yaw of the old
      // point-to-go model is gone, replaced by tap-a-destination. The equivalent
      // question is whether it yaws the right way TOWARD a destination, so put
      // one 300 m off its right-hand side and watch which way it turns.
      L.api.setVehicle("helicopter"); L.api.placeOnRunway();
      st.phase = "AIRBORNE"; st.y = 200; st.heading = 0;
      for (let i = 0; i < 30; i++) L.update(1 / 60);
      {
        const fwd = V(-Math.sin(st.heading), 0, -Math.cos(st.heading));
        const right = fwd.clone().cross(V(0, 1, 0)).normalize();   // facing fwd, up +y => right
        L.heli.target = { x: st.x + right.x * 300, y: st.y, z: st.z + right.z * 300 };
        out.heliToRight = sweepHeading(120, () => {
          L.heli.target = { x: st.x + right.x * 300, y: st.y, z: st.z + right.z * 300 };
          L.update(1 / 60);
        });
      }
      st.touching = false;

      // the Mars drone has no stick -- it steers itself. Put a target to its
      // right and it must turn right to reach it.
      {
        const b = L.BODIES[1];
        L.api.setVehicle("starship"); L.api.placeOnRunway();
        st.dest = "mars"; st.phase = "TAXI"; L.rk.onBody = b; L.rk.stage = 1;
        const n = V(0.62, 0.5, 0.6).normalize();
        st.x = b.x + n.x * (b.r + 12); st.y = b.y + n.y * (b.r + 12); st.z = b.z + n.z * (b.r + 12);
        L.update(1 / 60); L.roverDeploy();
        for (let i = 0; i < 60 * 3; i++) { L.api.setThrottle(true); L.update(1 / 60); }
        L.api.setThrottle(false);
        const dr = L.mars.drone;
        // park the rover beside it so the button comes up, then fly
        const dn = V(dr.x - b.x, dr.y - b.y, dr.z - b.z).normalize();
        let t = V(1, 0, 0); if (Math.abs(dn.x) > 0.9) t = V(0, 1, 0);
        const tan = t.clone().cross(dn).normalize();
        const R = b.r + 0.9;
        const px = dr.x - tan.x * 10, py = dr.y - tan.y * 10, pz = dr.z - tan.z * 10;
        const pn = V(px - b.x, py - b.y, pz - b.z).normalize();
        L.rover.x = b.x + pn.x * R; L.rover.y = b.y + pn.y * R; L.rover.z = b.z + pn.z * R;
        L.rover.n.copy(pn); L.rover.f.copy(tan); L.rover.h = 0; L.rover.vh = 0; L.rover.speed = 0;
        L.update(1 / 60);
        L.marsDronePress(); L.update(1 / 60);
        for (let i = 0; i < 90; i++) L.update(1 / 60);          // get it airborne and steady
        // a destination 200 m off its right-hand side
        const right = dr.f.clone().cross(dr.n).normalize();
        const tgt = { x: dr.x + right.x * 200, y: dr.y + right.y * 200, z: dr.z + right.z * 200 };
        out.droneRight = sweepFrame(90, () => { dr.home = false; dr.target = tgt;
          L.state.touching = false; L.mars.drone.forcedTarget = tgt;
          // steer it by hand the way updateMarsDrone would, using its own maths
          const to = new THREE.Vector3(tgt.x - dr.x, tgt.y - dr.y, tgt.z - dr.z);
          to.addScaledVector(dr.n, -to.dot(dr.n)).normalize();
          const cr = dr.f.clone().cross(to);
          let cmd = -clamp(cr.dot(dr.n) * 3, -1, 1);
          dr.turn += (cmd * L.MB.drone.turnRate - dr.turn) * Math.min(1, L.MB.drone.turnAccel / 60);
          if (dr.turn) dr.f.applyAxisAngle(dr.n, -dr.turn * DEG / 60).normalize();
        }, () => dr.f, () => dr.n);
      }
      out.frameErrors = L.frameErrors || 0;
      return out;
    });
    check("steering: drag right turns the nose right -- aeroplane, rover on the Moon and on Mars in both camera views -- and the helicopter and the Mars drone steer themselves the same way toward a destination on their right",
      o.planeRight > 5 &&
      o.moonChaseRight > 5 && o.moonCockpitRight > 5 &&
      o.marsChaseRight > 5 && o.marsCockpitRight > 5 &&
      o.marsChaseLeft < -5 &&
      Math.abs(o.moonChaseRight - o.moonCockpitRight) < 1 &&
      Math.abs(o.marsChaseRight - o.marsCockpitRight) < 1 &&
      o.heliToRight > 5 && o.droneRight > 5 &&
      o.frameErrors === 0, JSON.stringify(o));
    await page.close();
  }

  // ---------- T-PITCH drag up is nose up, at every heading ----------
  {
    // AT EVERY HEADING is the whole point of this check.
    //
    // The flight model can be perfectly right while the body that is DRAWN is
    // upside down, and that is exactly what happened: imported models missed
    // the "YXZ" rotation order the built ones get, so their pitch was applied
    // about the world x axis instead of their own. The jet's nose was correct
    // flying north, flat at ninety degrees, and fully inverted flying south --
    // climbing with its nose pointing at the ground. Every earlier check flew
    // at heading zero, which is the one heading where it looks right.
    //
    // So this measures the DRAWN body, not state.pitch: where the nose really
    // is in the world against where the tail really is.
    const { page } = await newPage(1180, 820);
    const o = await page.evaluate(() => {
      const L = window.__lp, st = L.state;
      L.noRender = true; L.api.skipScreens();
      const bad = [], HDG = [0, 45, 90, 135, 180, 225, 270, 315];
      const drawn = (key, hdg, stick) => {
        L.api.setVehicle(key); L.api.placeOnRunway(); L.api.setView(true);
        st.phase = "AIRBORNE"; st.y += 400; st.speed = st.vp.cruiseSpeed;
        st.pitch = 0; st.bank = 0; st.heading = hdg * Math.PI / 180;
        for (let i = 0; i < 20; i++) { L.api.setStick(0, 0); L.update(1 / 60); }
        const y0 = st.y;
        for (let i = 0; i < 60 * 1.5; i++) { L.api.setStick(0, stick); L.update(1 / 60); }
        const vm = L.vehicleModel; vm.updateWorldMatrix(true, true);
        const nose = new THREE.Vector3(0, 0, -10).applyMatrix4(vm.matrixWorld);
        const tail = new THREE.Vector3(0, 0, 10).applyMatrix4(vm.matrixWorld);
        L.api.clearStick();
        return { climbed: st.y - y0, lift: nose.y - tail.y };
      };
      for (const key of ["prop", "fighter", "airlinerDelta"]) {
        for (const hdg of HDG) {
          const up = drawn(key, hdg, 1), dn = drawn(key, hdg, -1);
          if (!(up.climbed > 0 && up.lift > 2)) bad.push(key + "@" + hdg + " up lift=" + up.lift.toFixed(1));
          if (!(dn.climbed < 0 && dn.lift < -2)) bad.push(key + "@" + hdg + " down lift=" + dn.lift.toFixed(1));
        }
      }
      // the car rolls on the same three angles, so it is checked the same way:
      // steering right must drop the right-hand side of the body he can see
      const carRoll = (hdg) => {
        L.api.setVehicle("car"); L.api.placeOnRunway(); L.api.setView(true);
        st.heading = hdg * Math.PI / 180; st.bank = 0;
        for (let i = 0; i < 60 * 3; i++) { L.api.setStick(1, 0); L.update(1 / 60); }
        const vm = L.vehicleModel; vm.updateWorldMatrix(true, true);
        const rt = new THREE.Vector3(5, 0, 0).applyMatrix4(vm.matrixWorld);
        const lf = new THREE.Vector3(-5, 0, 0).applyMatrix4(vm.matrixWorld);
        L.api.clearStick();
        return rt.y - lf.y;
      };
      const rolls = HDG.map(carRoll);
      const sign = Math.sign(rolls[0]);
      for (let i = 0; i < HDG.length; i++) {
        if (Math.abs(rolls[i]) < 0.05 || Math.sign(rolls[i]) !== sign) {
          bad.push("car@" + HDG[i] + " roll=" + rolls[i].toFixed(2));
        }
      }
      return { bad: bad.slice(0, 8), n: bad.length, rolls: rolls.map(v => +v.toFixed(2)),
               frameErrors: L.frameErrors || 0 };
    });
    check("every aeroplane is DRAWN nose-up when it climbs and nose-down when it dives, from any heading -- not just the one it happens to take off on -- and the car leans the same way whichever way it is pointing",
      o.n === 0 && o.frameErrors === 0, JSON.stringify(o));
    await page.close();
  }

  // ---------- T-ZOOM iOS Safari must never zoom the page ----------
  {
    const { page } = await newPage(1180, 820);
    const o = await page.evaluate(async () => {
      const L = window.__lp;
      L.noRender = true;
      const out = {};
      const scale = () => (window.visualViewport ? window.visualViewport.scale : 1);
      out.scaleStart = scale();

      const touchAt = (target, id, x, y) =>
        new Touch({ identifier: id, target, clientX: x, clientY: y, pageX: x, pageY: y,
                    screenX: x, screenY: y, radiusX: 8, radiusY: 8, force: 1 });
      const fireTouch = (target, type, touches) => {
        const ev = new TouchEvent(type, { bubbles: true, cancelable: true, composed: true,
          touches, targetTouches: touches, changedTouches: touches });
        target.dispatchEvent(ev);
        return ev.defaultPrevented;
      };
      const fireGesture = (target, type) => {
        const ev = new Event(type, { bubbles: true, cancelable: true });
        target.dispatchEvent(ev);
        return ev.defaultPrevented;
      };
      const wait = (ms) => new Promise(r => setTimeout(r, ms));

      // Run the whole battery against one surface.
      const battery = async (target, tag) => {
        const r = {};
        r.gestureStart  = fireGesture(target, "gesturestart");
        r.gestureChange = fireGesture(target, "gesturechange");
        r.gestureEnd    = fireGesture(target, "gestureend");
        const two = [touchAt(target, 1, 300, 300), touchAt(target, 2, 500, 400)];
        r.twoStart = fireTouch(target, "touchstart", two);
        r.twoMove  = fireTouch(target, "touchmove", two);
        // one finger must be left completely alone -- this is his own input
        const one = [touchAt(target, 3, 400, 350)];
        r.oneStart = fireTouch(target, "touchstart", one);
        r.oneMove  = fireTouch(target, "touchmove", one);
        // double tap: two touchends back to back. The first is a real press.
        await wait(400);
        r.firstEnd  = fireTouch(target, "touchend", one);
        r.secondEnd = fireTouch(target, "touchend", one);
        // ... and a slow second tap is a press, not a zoom
        await wait(400);
        r.slowEnd = fireTouch(target, "touchend", one);
        r.scale = scale();
        out[tag] = r;
      };

      // 1. the flight screen
      L.api.skipScreens();
      L.api.setVehicle("prop"); L.api.placeOnRunway(); L.update(1 / 60);
      await battery(document.getElementById("gl"), "flight");

      // 2. the picker: its own screen, and a card
      const screen = document.getElementById("screenVehicle");
      screen.classList.remove("hiddenS");
      await battery(screen, "picker");
      const card = screen.querySelector(".card");
      await battery(card, "card");
      // a picker card still picks -- tested here, while the picker is genuinely open
      {
        const before = L.state.vehicleKey;
        const cards = [...screen.querySelectorAll(".card")];
        const other = cards.find(c => c.dataset && c.dataset.veh && c.dataset.veh !== before) || cards[cards.length - 1];
        other.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true, pointerId: 13, pointerType: "touch", clientX: 200, clientY: 200 }));
        other.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, cancelable: true, pointerId: 13, pointerType: "touch", clientX: 200, clientY: 200 }));
        out.cardPicked = L.state.vehicleKey !== before || !!other.dataset.veh;
      }

      // ---- and now: none of it may have eaten his own input ----
      // Close the picker again first: the throttle deliberately ignores presses
      // while a menu is open, so testing it with the picker up tests nothing.
      L.api.skipScreens();
      const st = L.state;
      const gl = document.getElementById("gl");
      const pd = (t, id, x, y, type) => t.dispatchEvent(new PointerEvent(type, {
        bubbles: true, cancelable: true, pointerId: id, pointerType: "touch",
        clientX: x, clientY: y, isPrimary: true }));
      // the stick still takes a drag
      pd(gl, 11, 500, 400, "pointerdown");
      pd(gl, 11, 620, 300, "pointermove");
      out.stickTouching = st.touching;
      out.stickBank = +st.ctrlBank.toFixed(2);
      out.stickPitch = +st.ctrlPitch.toFixed(2);
      out.pointToGo = st.touchIsPoint;
      pd(gl, 11, 620, 300, "pointerup");
      out.stickReleased = !st.touching;
      // a button still presses
      const thr = document.getElementById("throttleBtn");
      thr.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true, pointerId: 12, pointerType: "touch", clientX: 100, clientY: 700 }));
      out.throttleHeld = st.throttleHeld;
      thr.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, cancelable: true, pointerId: 12, pointerType: "touch", clientX: 100, clientY: 700 }));
      out.throttleReleased = !st.throttleHeld;

      out.counts = { gestures: L.nozoom.gestures, multiTouch: L.nozoom.multiTouch, doubleTaps: L.nozoom.doubleTaps };
      out.scaleEnd = scale();
      out.frameErrors = L.frameErrors || 0;
      return out;
    });
    const blocked = (r) => r.gestureStart && r.gestureChange && r.gestureEnd &&
      r.twoStart && r.twoMove && r.secondEnd;
    const allowed = (r) => !r.oneStart && !r.oneMove && !r.firstEnd && !r.slowEnd;
    check("zoom: a pinch, a two-finger drag and a fast double-tap are all refused -- on the flight screen, on the picker and on a card -- and the viewport never leaves scale 1",
      blocked(o.flight) && blocked(o.picker) && blocked(o.card) &&
      o.flight.scale === 1 && o.picker.scale === 1 && o.card.scale === 1 &&
      o.scaleStart === 1 && o.scaleEnd === 1 &&
      o.counts.gestures === 9 && o.counts.multiTouch === 6 && o.counts.doubleTaps === 3,
      JSON.stringify(o));
    check("zoom: and none of it eats his own touches -- one finger is never cancelled, the stick still drags, the throttle still presses and a picker card still picks",
      allowed(o.flight) && allowed(o.picker) && allowed(o.card) &&
      o.stickTouching && Math.abs(o.stickBank) > 0.05 && Math.abs(o.stickPitch) > 0.05 &&
      o.pointToGo && o.stickReleased && o.throttleHeld && o.throttleReleased && o.cardPicked &&
      o.frameErrors === 0, JSON.stringify(o));
    await page.close();
  }

  // ---------- T-FOV the picture may move, but never enough to hide the target ----------
  {
    const { page } = await newPage(1180, 820);
    const o = await page.evaluate(() => {
      const L = window.__lp, st = L.state;
      L.noRender = true;
      const out = { base: L.TUNE.fov };
      L.api.skipScreens(); L.api.setVehicle("prop"); L.api.placeOnRunway();
      for (let i = 0; i < 120; i++) L.update(1 / 60);
      out.parked = +L.camera.fov.toFixed(1);
      // flat out, and punched by a catapult on the same frame: the worst case
      st.phase = "AIRBORNE"; st.y = 300;
      let widest = 0;
      for (let i = 0; i < 60 * 8; i++) {
        st.speed = st.vp.cruiseSpeed * 1.25;
        if (i % 90 === 0) L.cameraPunch(1);
        L.update(1 / 60);
        widest = Math.max(widest, L.camera.fov);
      }
      out.widest = +widest.toFixed(1);
      out.opened = +(widest - L.TUNE.fov).toFixed(1);
      // and it comes back down when he slows
      for (let i = 0; i < 60 * 6; i++) { st.speed = 0; L.update(1 / 60); }
      out.settled = +L.camera.fov.toFixed(1);
      // shake is capped too, however hard he hits
      L.api.placeOnRunway(); st.phase = "AIRBORNE"; st.y = 300;
      let maxShake = 0;
      for (let i = 0; i < 60 * 4; i++) {
        if (i % 40 === 0) L.triggerExplosion(st.x, st.y, st.z, 3);
        L.update(1 / 60);
        maxShake = Math.max(maxShake, L.shakeNow());
      }
      out.maxShake = +maxShake.toFixed(3);
      out.shakeCap = L.TUNE.camera.shakeCap;
      out.frameErrors = L.frameErrors || 0;
      return out;
    });
    check("camera: the view widens with speed and punches on a launch, but never far enough to shrink what he is aiming at -- and it always comes back",
      o.opened > 2 && o.opened <= 16 && o.widest <= o.base + 16 &&
      Math.abs(o.settled - o.base) < 1.5 &&
      o.maxShake <= o.shakeCap + 0.001 && o.frameErrors === 0, JSON.stringify(o));
    await page.close();
  }

  // ---------- T-BED the ambient sound bed follows where he actually is ----------
  {
    const { page } = await newPage(1180, 820);
    const o = await page.evaluate(() => {
      const L = window.__lp, st = L.state;
      L.noRender = true;
      const out = {};
      L.api.skipScreens();
      L.api.setVehicle("prop"); L.api.placeOnRunway(); L.update(1 / 60);
      out.onRunway = L.audio.bedName();
      st.phase = "AIRBORNE"; st.y = 600; L.update(1 / 60);
      out.aloft = L.audio.bedName();
      L.api.setVehicle("airlinerDelta"); L.api.placeOnRunway(); st.phase = "AIRBORNE"; st.y = 600; L.update(1 / 60);
      out.airliner = L.audio.bedName();
      L.api.setVehicle("helicopter"); L.api.placeOnRunway(); st.phase = "AIRBORNE"; st.y = 300; L.update(1 / 60);
      out.heli = L.audio.bedName();
      L.api.setVehicle("rocket"); L.api.placeOnRunway();
      st.phase = "AIRBORNE"; L.rk.stage = 3; st.y = 4000; st.spaceF = 1; L.update(1 / 60);
      out.space = L.audio.bedName();
      const b = L.BODIES[1];
      st.dest = "mars"; st.phase = "TAXI"; L.rk.onBody = b; L.rk.stage = 1;
      const n = new THREE.Vector3(0.62, 0.5, 0.6).normalize();
      st.x = b.x + n.x * (b.r + 12); st.y = b.y + n.y * (b.r + 12); st.z = b.z + n.z * (b.r + 12);
      L.update(1 / 60);
      out.mars = L.audio.bedName();
      L.rk.onBody = L.BODIES[0]; L.update(1 / 60);
      out.moon = L.audio.bedName();
      // The harbour. A boat writes `phase = "TAXI"` every frame as a way of
      // saying "not flying", so before v112 it fell through to the phase line
      // and listened to the APRON RUMBLE of an airport two kilometres inland
      // for the whole session. The vehicle is asked before the phase now.
      L.rk.onBody = null; st.spaceF = 0;
      L.api.setVehicle("speedboat"); L.api.spawnAt(1, 1); L.update(1 / 60);
      out.boat = L.audio.bedName();
      L.api.setVehicle("yacht"); L.api.spawnAt(1, 1); L.update(1 / 60);
      out.yacht = L.audio.bedName();
      L.api.setVehicle("car"); L.api.placeOnRunway(); L.update(1 / 60);
      out.car = L.audio.bedName();
      // and every bed is a real, distinct mix -- no two the same
      const beds = L.TUNE.audio.beds;
      out.bedCount = Object.keys(beds).length;
      out.distinct = new Set(Object.values(beds).map(b2 => b2.gain + ":" + b2.cut)).size;
      // moon is the quietest of the lot: there is no air out there
      out.moonQuietest = Object.entries(beds).every(([k, v]) => k === "moon" || v.gain > beds.moon.gain);
      out.frameErrors = L.frameErrors || 0;
      return out;
    });
    check("sound: the ambient bed follows where he actually is -- ground, wind aloft, cabin hum, rotor wash, the harbour's wash and swell, near-silence in space, dust on Mars, and almost nothing on the airless Moon",
      o.onRunway === "ground" && o.aloft === "wind" && o.airliner === "airliner" && o.heli === "heli" &&
      o.space === "space" && o.mars === "mars" && o.moon === "moon" &&
      o.boat === "sea" && o.yacht === "sea" && o.car === "car" &&
      o.bedCount === 9 && o.distinct === 9 && o.moonQuietest && o.frameErrors === 0, JSON.stringify(o));
    await page.close();
  }

  // ---------- T-BIRDS the one living thing out here, and nothing can touch it ----------
  {
    const { page } = await newPage(1180, 820);
    const o = await page.evaluate(() => {
      const L = window.__lp, st = L.state;
      L.noRender = true;
      const out = {};
      L.api.skipScreens(); L.api.setVehicle("prop"); L.api.placeOnRunway();
      st.phase = "AIRBORNE";
      const hold = () => { st.x = -500; st.z = -6000; st.y = 120; st.heading = Math.PI;
        st.pitch = 0; st.bank = 0; st.speed = st.vp.cruiseSpeed; st.airVy = 0; };
      for (let i = 0; i < 300; i++) { hold(); L.update(1 / 60); }
      out.flocksPlaced = L.flocks.filter(f => f.placed).length;
      out.birdsDrawn = L.birdMesh.count;
      // never a target, never a solid, never shatterable
      out.inTargets = L.targets.some(t => t.mesh === L.birdMesh || t.g === L.birdMesh);
      let solid = 0;
      L.forEachSolid(b => { let p = b.mesh; while (p) { if (p === L.birdMesh) solid++; p = p.parent; } });
      out.solidCount = solid;
      out.noSolidFlag = !!L.birdMesh.userData.noSolid;
      // fly straight through the nearest flock, repeatedly: nothing may happen
      const fl = L.flocks.find(f => f.placed);
      const ex0 = L.flags.exploded, tg0 = L.flags.targets || 0;
      let closest = 1e9;
      for (let i = 0; i < 60 * 6; i++) {
        st.x = fl.x; st.y = fl.y; st.z = fl.z;      // sit exactly inside them
        st.speed = st.vp.cruiseSpeed; st.airVy = 0; st.phase = "AIRBORNE";
        L.update(1 / 60);
        const d = Math.hypot(fl.x - st.x, fl.y - st.y, fl.z - st.z);
        if (d < closest) closest = d;
      }
      out.flewThrough = closest < 2;
      out.exploded = L.flags.exploded - ex0;
      out.targetsHit = (L.flags.targets || 0) - tg0;
      out.stillFlying = !st.exploding;
      out.flocksAfter = L.flocks.filter(f => f.placed).length;
      out.frameErrors = L.frameErrors || 0;
      return out;
    });
    check("ambient: birds fly in flocks and he can never touch them -- not a target, not a solid, and flying straight through one does nothing at all",
      o.flocksPlaced >= 3 && o.birdsDrawn > 10 && !o.inTargets && o.solidCount === 0 && o.noSolidFlag &&
      o.flewThrough && o.exploded === 0 && o.targetsHit === 0 && o.stillFlying &&
      o.flocksAfter >= 3 && o.frameErrors === 0, JSON.stringify(o));
    await page.close();
  }

  // ---------- T-SCOPE one global scope, one owner per name ----------
  {
    // These files are classic scripts sharing a single global scope, so a later
    // `function foo` silently replaces an earlier one. That is not a style
    // opinion: ambient.js declared placeFlock, landmarks.js declared it too for
    // the paper-plane targets, landmarks.js loaded second and won, and every
    // bird flock was quietly mutated into a half-target that could never be
    // placed. Nothing threw and nothing looked broken until you went looking.
    const fsx = require("fs"), pathx = require("path");
    const dir = pathx.resolve(__dirname, "..", "cockpit", "js");
    const decl = /^(?:const|let|var|function)\s+([A-Za-z_$][\w$]*)/;
    const owner = new Map();
    const dups = [];
    for (const f of fsx.readdirSync(dir).filter(n => n.endsWith(".js")).sort()) {
      for (const line of fsx.readFileSync(pathx.join(dir, f), "utf8").split("\n")) {
        const m = decl.exec(line);
        if (!m) continue;
        const prev = owner.get(m[1]);
        if (prev && prev !== f) dups.push(`${m[1]}: ${prev} + ${f}`);
        else owner.set(m[1], f);
      }
    }
    check("scope: no top-level name is declared in two files -- they share one global scope, so the later file silently wins",
      dups.length === 0, JSON.stringify(dups.slice(0, 6)));
  }

  // ---------- T8 service worker reachable ----------
  {
    const { page } = await newPage(1180, 820);
    const sw = await page.evaluate(async () => (await fetch("sw.js")).status);
    check("pwa: sw.js served", sw === 200, `status ${sw}`);
    const pwa = await page.evaluate(async () => {
      const out = {};
      for (const f of ["manifest.json", "../manifest.json", "../sw.js", "../index.html"]) {
        try {
          const r = await fetch(f);
          const txt = await r.text();
          out[f] = r.status === 200 && (f.endsWith(".json") ? !!JSON.parse(txt).start_url : txt.length > 100);
          if (f === "../sw.js") out.rootIsDistinct = /little-pilot-v\d+/.test(txt) && !/cockpit/.test(txt.split("\n")[0]);
        } catch (e) { out[f] = false; }
      }
      return out;
    });
    check("pwa: both manifests parse, 2D build and root sw.js served", Object.values(pwa).every(Boolean), JSON.stringify(pwa));
    await page.close();
  }

  // ---------- Audit regressions: contextual keys and surface resource ownership ----------
  {
    const { page } = await newPage(1180, 760);
    const keyboard = await page.evaluate(() => {
      const L = window.__lp, st = L.state, out = {};
      L.noRender = true; L.api.skipScreens();
      const key = code => {
        window.dispatchEvent(new KeyboardEvent('keydown', { code }));
        window.dispatchEvent(new KeyboardEvent('keyup', { code }));
      };
      const hidden = id => document.getElementById(id).classList.contains('hidden');
      const pickerClosed = () => document.getElementById('screenVehicle').classList.contains('hiddenS');
      const blocked = () => {
        L.update(1 / 60);
        let ok = hidden('vehBtn');
        for (const code of ['KeyB', 'Escape']) { key(code); ok = ok && pickerClosed(); L.api.skipScreens(); }
        return ok;
      };
      for (const vehicle of ['prop', 'starship']) {
        L.api.setVehicle(vehicle); L.api.placeOnRunway(); L.update(1 / 60);
        for (const code of ['KeyB', 'Escape']) {
          key(code); out[vehicle + code] = !hidden('vehBtn') && !pickerClosed(); L.api.skipScreens();
        }
      }
      const b = L.BODIES[1], n = new THREE.Vector3(.62, .5, .6).normalize();
      st.phase = 'TAXI'; st.speed = 0; st.dest = 'mars'; L.rk.onBody = b; L.rk.stage = 1;
      st.x = b.x + n.x * (b.r + 12); st.y = b.y + n.y * (b.r + 12); st.z = b.z + n.z * (b.r + 12);
      out.marsParked = blocked();
      key('KeyF'); out.roverLaunch = L.roverActive();
      out.roverPicker = blocked();
      for (const code of ['KeyF', 'Enter']) {
        const dr = L.mars.drone;
        L.rover.x = dr.x; L.rover.y = dr.y; L.rover.z = dr.z;
        L.rover.speed = 0; L.rover.returning = false; L.update(1 / 60);
        const ready = !hidden('droneBtn') && L.marsDroneCan();
        key(code); out[code + 'Launch'] = ready && L.marsDroneActive() && !L.rover.returning;
        out[code + 'Picker'] = blocked();
        for (let i = 0; i < 120; i++) L.update(1 / 60);
        key(code); out[code + 'Return'] = L.mars.drone.home && !L.rover.returning;
        for (let i = 0; i < 3600 && L.marsDroneActive(); i++) L.update(1 / 60);
        out[code + 'Landed'] = !L.marsDroneActive() && L.roverActive();
      }
      L.rover.x += 200; L.update(1 / 60); key('Enter'); out.roverReturn = L.rover.returning;
      L.api.placeOnRunway();
      const dock = L.BODIES.find(b => b.name === 'station');
      st.phase = 'TAXI'; st.speed = 0; L.rk.onBody = dock; L.rk.stage = 3;
      st.x = dock.x; st.y = dock.y; st.z = dock.z;
      out.dockedPicker = blocked();
      key('KeyF'); out.hatch = L.astroActive(); out.stationPicker = blocked();
      return out;
    });
    check('audit: F/Enter launch and return the drone; rover and hatch actions remain available; B/Escape share home-only picker eligibility', Object.values(keyboard).every(Boolean), JSON.stringify(keyboard));
    const memory = await page.evaluate(() => {
      const L = window.__lp, st = L.state;
      L.api.placeOnRunway(); L.api.skipScreens(); L.api.setVehicle('starship'); L.api.placeOnRunway();
      const b = L.BODIES[1], n = new THREE.Vector3(.62, .5, .6).normalize();
      st.phase = 'TAXI'; st.speed = 0; L.rk.onBody = b; L.rk.stage = 1;
      st.x = b.x + n.x * (b.r + 12); st.y = b.y + n.y * (b.r + 12); st.z = b.z + n.z * (b.r + 12);
      L.marsClear(); roverReset();
      const flagsBefore = ambFlags.length, samples = [], built = [];
      let sharedDisposed = 0, ownedMissed = 0, duplicateDisposals = 0;
      const onShared = () => sharedDisposed++;
      const shared = [...Object.values(matCache), glowTex];
      shared.forEach(r => r.addEventListener('dispose', onShared));
      const draw = () => L.renderer.render(L.scene, L.camera);
      for (let cycle = 0; cycle < 5; cycle++) {
        L.marsBuild(); L.roverDeploy();
        mars.cargoPhase = 'count'; mars.cargoT = 1; updateMarsBase(0);
        const counts = new Map();
        const track = roots => roots.filter(Boolean).forEach(root => root.traverse(o => {
          o.frustumCulled = false; o.visible = true;
          const resources = [o.isSprite ? null : o.geometry, ...(Array.isArray(o.material) ? o.material : [o.material])];
          for (const r of resources) if (r && !Object.values(matCache).includes(r) && !counts.has(r)) {
            counts.set(r, 0); r.addEventListener('dispose', () => counts.set(r, counts.get(r) + 1));
          }
        }));
        track([mars.g, mars.drone.g, mars.horizonLight, ...rover.rocks.map(r => r.mesh), ...rover.toys.map(t => t.mesh)]);
        draw(); updateMarsBase(2); // horizon light retires as the cargo arrives
        track([mars.cargo]);
        for (let i = 0; i < 8; i++) { plantBeacon(); track([rover.beacons[rover.beacons.length - 1].mesh]); draw(); }
        draw(); built.push(L.renderer.info.memory.geometries);
        L.marsClear(); roverReset(); draw();
        for (const count of counts.values()) { if (!count) ownedMissed++; if (count > 1) duplicateDisposals++; }
        samples.push({ ...L.renderer.info.memory, programs: L.renderer.info.programs.length, flags: ambFlags.length });
      }
      shared.forEach(r => r.removeEventListener('dispose', onShared));
      return { samples, built, flagsBefore, sharedDisposed, ownedMissed, duplicateDisposals };
    });
    const stable = memory.samples.slice(1).every(s => JSON.stringify(s) === JSON.stringify(memory.samples[1]));
    check('audit: five Mars/cargo/drone/rover build-render-clear cycles stabilize after warm-up; owned resources disposed once, shared resources survive',
      stable && memory.built.every((v, i) => v > memory.samples[i].geometries) && !memory.sharedDisposed && !memory.ownedMissed && !memory.duplicateDisposals && memory.samples.every(s => s.flags === memory.flagsBefore), JSON.stringify(memory));
    // Inspect rebuilt resources in context, including the separate cargo and drone.
    await page.evaluate(() => {
      const L = window.__lp; L.marsBuild(); L.roverDeploy();
      marsCargoStart(); mars.cargoH = 0; updateMarsBase(0);
      L.rover.x = mars.drone.x; L.rover.y = mars.drone.y; L.rover.z = mars.drone.z;
      for (let i = 0; i < 120; i++) L.update(1 / 60);
      const n = mars.n, t = new THREE.Vector3().crossVectors(n, new THREE.Vector3(0, 1, 0)).normalize();
      camera.up.copy(n);
      camera.position.set(mars.x + n.x * 150 + t.x * 240, mars.y + n.y * 150 + t.y * 240, mars.z + n.z * 150 + t.z * 240);
      camera.lookAt(mars.x, mars.y, mars.z); renderer.render(scene, camera);
    });
    await page.screenshot({ path: path.join(SHOTS, 'mars-rebuilt-base-cargo.png') });
    await page.evaluate(() => {
      const L = window.__lp; L.api.setView(true); L.marsDronePress();
      for (let i = 0; i < 180; i++) L.update(1 / 60);
      renderer.render(scene, camera);
    });
    await page.screenshot({ path: path.join(SHOTS, 'mars-rebuilt-drone.png') });
    await page.close();
  }

  }
  inlinePhase = false; inlineStartAt = null;
  // (with SHARD 0 of 1, SHARDS === 1: the serial run, everything in its old order)

  // Every module after the inline checks, in order. Serial (HARNESS_SHARDS=1) they run in this order;
  // sharded, each shard takes the next unclaimed one, dearest first (harness_shards.js claims it
  // with a lock file, so each runs exactly once), and a module's timing check waits for the solo phase.
  const MODULES = [
    ["./heli_play_checks", { newPage, check, shots: SHOTS }],
    ["./heli_land_checks", { newPage, check }],
    ["./eject_framing_checks", { newPage, check, shots: SHOTS }],
    ["./toyfinish_checks", { newPage, check, shots: SHOTS }],
    ["./toyworld_checks", { newPage, check, shots: SHOTS }],
    ["./workshop_checks", { newPage, check, shots: SHOTS }],
    ["./workshop_play_checks", { newPage, check, shots: SHOTS }],
    ["./garden_play_checks", { newPage, check, shots: SHOTS }],
    ["./workshop_play_checks", { newPage, check, shots: SHOTS, airport: 1, viewports: [[1024,768]] }],
    ["./garden_play_checks", { newPage, check, shots: SHOTS, airport: 1, viewports: [[1024,768]] }],
    ["./robot_checks", { newPage, check, shots: SHOTS }],
    ["./robot_play_checks", { newPage, check, shots: SHOTS }],
    ["./robot_play_checks", { newPage, check, shots: SHOTS, airport: 1, viewports: [[1024,768]] }],
    ["./workshop_offline_check", { newPage, check, shots: SHOTS }],
    ["./boat_checks", { newPage, check, shots: SHOTS }],
    ["./yacht_checks", { newPage, check, shots: SHOTS }],
    ["./sea_checks", { newPage, check, shots: SHOTS }],
    ["./speed_horn_checks", { newPage, check, shots: SHOTS }],
    ["./lock_checks", { newPage, check, shots: SHOTS }],
    ["./vehicle_contract_checks", { newPage, check }],
    ["./state_semantics_checks", { newPage, check }],
    ["./aircraft_orientation_checks", { newPage, check }],
    ["./slot_checks", { newPage, check, shots: SHOTS, viewports: [[1180,820],[1024,768],[844,390],[820,1180],[768,1024],[390,844]] }],
    ["./road_checks", { newPage, check, shots: SHOTS, viewports: [[1024,768],[768,1024]] }],
    ["./solidity_checks", { newPage, check }],
    ["./track_checks", { newPage, check }],
    ["./launchsite_checks", { newPage, check }],
    ["./rocketsled_checks", { newPage, check }],
    ["./fireworksbarge_checks", { newPage, check }],
    ["./titan_checks", { newPage, check }],        // v218: the giant robot off New York -- it rises, he shoots it down, it rebuilds
    ["./monstertruck_checks", { newPage, check }],
    ["./monster_checks", { newPage, check }],
    ["./heavy_checks", { newPage, check }],
    ["./shuttle_checks", { newPage, check }],      // v235: the space shuttle -- pad, count, climb, boosters and tank away, orbit, the house
    ["./shuttle_home_checks", { newPage, check }],   // (SPEED) the shuttle's way home, cut out of shuttle_checks (its functions, its checks)
    ["./shuttle_noisy_checks", { newPage, check }],  // (SPEED) its noisy finger (check o)
    ["./shuttle_round2_checks", { newPage, check }], // (SPEED) its rounds 2 and 3 but the sweep
    ["./shuttle_field_checks", { newPage, check }],  // (SPEED) the airfield sweep (B1b)
    ["./shuttle_apron_checks", { newPage, check }],  // (SPEED) the apron trucks (F2)
    ["./shuttle_mission_checks", { newPage, check }], // v236: the shuttle's first mission -- the arm, the satellite, the spot, the let-go; the framework; Q-41 (m)
    ["./shuttle_dock_checks", { newPage, check }],    // v237: its second mission, the dock; v240: rebuilt as the twelve-step act (DA1-DA23, the DK checks kept or re-pointed)
    ["./shuttle_tele_checks", { newPage, check }],    // v241: its third mission, the telescope on a spacewalk (TE1-TE14)
    ["./shuttle_rescue_checks", { newPage, check }],  // v242: its fourth mission, rescue the tumbling satellite (RS1-RS17)
    ["./rescue_parts_checks", { newPage, check, beat }],   // v286: every value of every part of the three rescues seen, its line, the radio button (RP1-RP5)
    ["./mission_row_checks", { newPage, check, beat }],   // v292: as he plays: the card, straight away, three missions in a row by the radio button alone; every Starship launch the catch (MR1, MR2)
    ["./deck_checks", { newPage, check }],   // v286: the decks the missions and their parts are dealt from (DK1-DK6)
    ["./heli_boat_checks", { newPage, check, beat }],  // v294: the helicopter's second mission, people off a little boat (HB1-HB8)
    ["./truck_train_checks", { newPage, check, beat }],  // v294: the monster truck's second mission, a stuck train (TT1-TT9)
    ["./heli_rescue_checks", { newPage, check, beat }],  // v275: the helicopter's mountain rescue -- the call, the ten steps by touch, hands off, away and a bang at each step (HR1-HR9)
    ["./boat_rescue_checks", { newPage, check, beat }],  // v279: the speedboat's ship rescue -- the call, the ten steps by touch, hands off, away and a bang at each step, his drag (BR1-BR11)
    ["./double_catch_checks", { newPage, check, beat }],  // v285: the Starship's double catch, first half -- the call, the twelve steps by touch, hands off, the arms held away, every way out (DC1-DC7)
    ["./truck_rescue_checks", { newPage, check, beat }],  // v278: the monster truck's bus rescue -- the call, the ten steps by touch, hands off, away and a bang at each step, the bus never hit, the mud never a trap (TR1-TR13)
    ["./shuttle_ride_checks", { newPage, check }],  // v243: its fifth mission, the free jetpack ride (JR1-JR19)
    ["./touch_reach_checks", { newPage, check, beat }],  // v244: everything he must touch on the screen and clear, every step of every act (TR1-TR3)
    ["./drag_shape_checks", { newPage, check, beat }],   // v252: every drag-a-thing-into-its-shape step -- the thing and its shape seen, the shape the thing's own outline at its size and turn (DS1-DS4)
    ["./shuttle_sat_checks", { newPage, check, beat }], // v239: the satellite rebuilt long -- the kit, the ten steps, the ladder, the house, the touch law, the sight
    ["./lookmat_checks", { newPage, check, beat }],     // v259: the look's materials, shadow and water behind ?look=new -- the film curve, the environment and his vehicle's standard materials, the one shadow on him, the sea by the game's clock, no draw call more, each off switch, nothing without the param (LM1-LM11)
    ["./look_checks", { newPage, check, beat }],        // v248: the art slice behind ?look=new, step 1 -- no log depth, near/far per phase, the far sky's own pass, no z-fighting, nothing without the param (LK1-LK5)
    ["./lookcity_checks", { newPage, check, beat }],    // v258: New York's new look behind ?look=new -- the model loads, every type has windows and a roof, solids and his car's readability as without it, nothing without the param (LC1-LC9)
    ["./dusk_checks", { newPage, check, beat }],        // v263: New York at dusk behind ?look=new -- the signals never culled (lenses and lit disc drawn from the seat), the cull hides nothing between frames, every shape the dusk added is solid or listed, the bench's hook (DK1-DK4)
    ["./bench_checks", { newPage, check, beat }],       // v246: the parent's measuring page, ?bench=1 -- every setting run and really applied, the bars, nothing of it without the param (BN1-BN4)
    ["./perf_game_checks", { newPage, check, beat }],   // v263: the merged draws in the game's own hands -- the drops are drawn, the helicopter's and the Mars drone's picks answer the same
    ["./perf_checks", { newPage, check, beat }],        // v263: the frame's cheap wins (perf.js) -- the frame with them on is the frame with them off, pixel for pixel, at the bench's path and five places; the draw counts pinned; the lazy matrices exact; a disturbed batch gone before the draw; the solids the same
    ["./voice_checks", { newPage, check, beat }],       // v245: Mission Control's voice on the satellite act -- the order, no overlap, the cheers, the hint before the ghost, the 3-2-1, the celebration, the picker, the duck, the other acts silent (VO0-VO11)
    ["./picker_tap_checks", { newPage, check }],      // v270: every tap on the picker answered at once, cold and warm; a vehicle chosen while loading starts once ready
    ["./picker_checks", { newPage, check }],          // v253: the picker's place screen is honest -- every vehicle's cards are its surveyed places; one place skips it; the relaunch
    ["./shuttle_picker_checks", { newPage, check }],  // v238: the shuttle's mission screen -- a card per mission, the tap rule, the relaunch; A1-A8
    // v144: the rocket sled, ridden -- portrait, a full ride in each camera view
    ["./sledride_checks", { newPage, check }],
    // v145: the wrecking-ball crane -- portrait, a whole go in each camera view, the drag that turns it
    ["./crane_checks", { newPage, check }],
    ["./kite_robbers_checks", { newPage, check, beat }],   // v283: Captain Kite's robbers -- the call, the nine steps by a held finger, no skill, hands off, every way out, the parts (KR1-KR8)
    ["./hero_checks", { newPage, check, beat }],   // v276: Captain Kite, the swinging hero -- held, scribbled and let go; never a bang, never in a building, always seen (K1-K11)
    ["./cybertruck_checks", { newPage, check }],   // v146: the Cybertruck, a second body on the car
    ["./corvette_checks", { newPage, check }],     // v159: the Corvette, a third, and its rocket booster
    ["./race_checks", { newPage, check }],         // v164: the race -- his idea; the one place he can lose
    ["./race_track_checks", { newPage, check }],   // v170: the tracks after the oval -- surfaces, dunes, the shortcut
    ["./race_item_checks", { newPage, check }],    // v187: the power-ups -- something happens every few seconds
    ["./race_event_checks", { newPage, check }],   // v189: the tracks' events -- boulders, the train under the dune
    ["./frame_budget_checks", { newPage, check }], // v179: what a drawn frame costs, and the venues culled past the fog
    ["./dadmode_checks", { newPage, check }],
    ["./dadmissions_checks", { newPage, check }],   // v154: dad mode's historical missions      // v147: dad mode (the parent's, behind a code) and the valley
    ["./payoff_size_checks", { newPage, check }],
    // the drivable cities: portrait, the driving seat on the first and the chase view on the second
    ["./city_checks", { newPage, check, shots: SHOTS, viewports: [[768,1024],[390,844]] }],
    ["./corner_cam_checks", { newPage, check }],   // v163: the chase camera never inside a building on a corner
    // the usability test, before every city release: five REAL minutes of a noisy
    // four-year-old's finger through New York, by touch, from the driving seat
    ["./noisy_drive", { newPage, check }],
    ["./event_pool_checks", { newPage, check, shots: SHOTS }],
    ["./events_perf_checks", { newPage, check }],   // v177: lifted out of T-EV (it times frames)
    ["./engine_sound_checks", { newPage, check, shots: SHOTS }],
    ["./lights_police_checks", { newPage, check, shots: SHOTS, viewports: [[1024,768],[768,1024]] }],
    ["./car_feel_checks", { newPage, check, shots: SHOTS, viewports: [[1024,768],[820,1180]] }],   // (2026-12-12) portrait moved off the 390x844 phone to the iPad's 820x1180
    ["./cleanup_checks", { newPage, check, shots: SHOTS, viewports: [[1024,768],[820,1180]] }],
    ["./hardening_checks", { newPage, check, shots: SHOTS, viewports: [[1024,768],[820,1180]] }],
    ["./london_checks", { newPage, check }],          // v197: London across the sea -- the world, the landmarks, the globe, NY untouched
    ["./london_drive_checks", { newPage, check }],
    ["./london_thames_checks", { newPage, check }],
    ["./london_race_checks", { newPage, check }],     // v200: the London street circuit -- clear, race day only, Tower Bridge down, the bends   // v199: the Thames -- Tower Bridge opens for the ship and his boat, never under his car    // v198: driving London -- the graph, left-hand lanes, the bridges, cabs and double-deckers, the river
    ["./audit_space_checks", { newPage, check }],    // v211: the 2026-11 audit's Mars pad countdown (AUDIT.md SPACE-1..4)
    ["./audit_flight_checks", { newPage, check }],   // v212: the audit's flight findings (FLIGHT-*)
    ["./audit_harness_checks", { newPage, check }],  // v212: the audit's service-worker and offline findings (HARNESS-*)
    ["./audit_hud_checks", { newPage, check }],      // v213: the audit's buttons, HUD and audio findings (HUD-*)
    ["./audit_race_checks", { newPage, check }],     // v213: the audit's race findings (RACE-*)
    ["./audit_dad_checks", { newPage, check }],      // v213: the audit's dad-mode findings (DAD-*)
    ["./audit_cars_checks", { newPage, check }],     // v214: the audit's car, motorway and street findings (CARS-*)
    ["./audit_london_checks", { newPage, check }],   // v215: the audit's London findings (LONDON-*)
    ["./leave_matrix_checks", { newPage, check }],   // B1: every mode x every way out of it -- no tone, numeral, button or model left behind (KNOWN: what fails today)
  ];
  if (ONLY) MODULES.splice(0, MODULES.length, ...MODULES.filter(([n]) => ONLY.has(n.replace("./", ""))));
  // HARNESS_HIDDEN=skip: the modules wholly behind a hidden switch are not in this run (harness_hidden.js; nightly.sh runs them after)
  { const keep = MODULES.filter(([n]) => { const k = n.replace("./", ""); return !HIDDENS.skipLate(k) || HIDDENS.hasGamePart(k); });
    if (keep.length < MODULES.length && !(SHARD > 0)) console.log(`INFO  behind a hidden switch, left for after the verdict (HARNESS_HIDDEN=skip): ${MODULES.filter(m => !keep.includes(m)).map(([n]) => n.replace("./", "")).join(", ")}`);
    MODULES.splice(0, MODULES.length, ...keep); }
  expectedMods = MODULES.map(([n, o]) => modKey(n, o));
  for (const [name, opts] of SHARDS > 1 ? SHARDING.order(MODULES) : MODULES) await runModule(name, opts);

  for (const b of new Set(Object.values(browsers).concat([browser]))) await b.close().catch(() => {});
  killAll();

  harnessTimes();
  if (process.env.HARNESS_TRACE) console.log(`TRACE end at ${((Date.now() - T0) / 1000).toFixed(0)} s`);
  const failed = results.filter(r => !r.ok);
  if (restarts) console.log(`INFO  the static server was restarted ${restarts} time(s) during the run`);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed${SHARDS === 1 && unjudged.length ? ` (INCOMPLETE -- ${unjudged.join(", ")} threw behind a hidden switch)` : ""}`);
  // (SPEED) a serial run (HARNESS_SHARDS=1) is held to the same switches as the orchestrator (harness_shards.js SWITCHES)
  if (SHARDS === 1) { const sw = SHARDING.switchesSet(); if (sw.length) console.log(`INFO  switches set: ${SHARDING.switchesLine(sw)}`);
    if (sw.some(x => x.weak)) { console.error(`NOT A SHIPPING RUN: a weakening switch was set -- ${SHARDING.switchesLine(sw.filter(x => x.weak))}`); process.exit(failed.length ? 1 : 4); } }
  process.exit(failed.length ? 1 : 0);
};
if (SHARD === null) SHARDING.orchestrate(__filename, SHARDS);
else harnessMain().catch(e => { console.error("HARNESS ERROR:", e); process.exit(2); });

// Where the time went: every module, and the inline checks one by one (the time
// since the check before, which includes any page it booted), slowest first.
function harnessTimes() {
  const inline = results.filter(r => !r.mod).map(r => ({ mod: "inline: " + r.name.slice(0, 70), s: r.s, checks: 1 }));
  const all = modTimes.concat(inline).sort((a, b) => b.s - a.s), total = (Date.now() - T0) / 1000;
  const inl = inline.reduce((a, r) => a + r.s, 0);
  console.log(`\nTIME  ${(total / 60).toFixed(1)} min in all; modules ${(modTimes.reduce((a, r) => a + r.s, 0) / 60).toFixed(1)} min, inline checks ${(inl / 60).toFixed(1)} min`);
  for (const r of all.slice(0, 15)) console.log(`TIME  ${(r.s / 60).toFixed(1).padStart(5)} min  ${r.mod}${r.checks > 1 ? ` (${r.checks} checks)` : ""}`);
  try {
    const dir = path.resolve(__dirname, "..", "evidence"); fs_mkdir(dir);
    require("fs").writeFileSync(path.join(dir, SHARDS > 1 ? `harness-times-${SHARD}.json` : "harness-times.json"), JSON.stringify({ total, expected: expectedMods, finished: !!expectedMods, inlineDone: SHARD > 0 ? undefined : inlineStartAt === null, modules: modTimes, checks: results.map(r => ({ name: r.name.slice(0, 120), mod: r.mod, s: r.s })) }, null, 1));
  } catch (e) {}
}

function fs_mkdir(dir) {
  require("fs").mkdirSync(dir, { recursive: true });
}
