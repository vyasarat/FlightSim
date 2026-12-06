"use strict";
// THE SHUTTLE NOISY FLIGHT, TRACED: one seed of shuttle_checks' noisy finger (shbNoisyFlight) flown on the
// harness's own page setup, with a per-frame record of what the game READ (state.touching, the drag) and where
// he went (position, heading, speed), plus the page's input and random-stream counters -- so two runs can be
// compared frame for frame and the first divergent frame named. A debugging tool, not a harness module.
//
//   node scripts/shuttle_trace.js <seed> <runs> [--after=<seed>] [--tag=name]
//     each run on a FRESH page; --after flies that seed first on the same page (carried state)
//   writes evidence/module/shuttle_trace_<tag>_<run>.txt (one line per frame) and prints a hash per run and
//   the first frame where any run differs from run 0.
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const { launch, serve } = require("./art_rig.js");
// SHUTTLE_CHECKS=<path>: fly another copy of the module's driver (an older one, to compare it frame for frame)
const SC = require(process.env.SHUTTLE_CHECKS ? path.resolve(process.env.SHUTTLE_CHECKS) : "./shuttle_checks.js");

(async () => {
  const args = process.argv.slice(2);
  const seed = +(args[0] || 4), runs = +(args[1] || 2);
  const after = (args.find(a => a.startsWith("--after=")) || "").slice(8);
  const tag = (args.find(a => a.startsWith("--tag=")) || "").slice(6) || ("s" + seed + (after ? "after" + after : ""));
  const port = +(process.env.PORT || 8193), srv = serve(path.resolve(__dirname, ".."), port), browser = await launch(require("./harness_gl.js").glFor("shuttle_checks"));
  const URL = `http://127.0.0.1:${port}/cockpit/index.html`;
  async function newPage(w, h) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    await ctx.addInitScript((s0) => {
      try { localStorage.clear(); } catch (e) {}
      let seed = s0;
      window.__mrN = 0;
      Math.random = () => { window.__mrN++; seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    }, 0x2F6E2B1);
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", e => errors.push("pageerror: " + e.message));
    await page.addInitScript(`window.__rafQueue = []; window.__simTime = 0;
      window.requestAnimationFrame = cb => { __rafQueue.push(cb); return __rafQueue.length; };`);
    await page.goto(URL, { timeout: 120000 });
    await page.waitForFunction(() => !!window.__lp, null, { timeout: 60000 });
    await page.waitForFunction(() => !window.__lp.artReady || window.__lp.artReady(), null, { timeout: 60000 });
    await page.evaluate(() => window.__lp.api.skipScreens());
    return { ctx, page, errors };
  }
  // the per-frame trace, wrapped round __shb.step in the page (the check itself is untouched)
  function traceInstall() {
    const L = window.__lp, S = L.state, B = window.__shb;
    if (B.__traced) return;
    B.__traced = true;
    const EV = window.__trEv = { mv: 0, co: 0, raw: 0, dn: 0, up: 0, lost: 0, timers: 0 };
    window.__trMv = [];
    window.addEventListener("pointermove", (e) => { window.__trMv.push([window.__shb.R ? window.__shb.R.frames : -1, e.clientX, e.clientY, e.getCoalescedEvents ? e.getCoalescedEvents().length : 1]); EV.mv++; EV.co += e.getCoalescedEvents ? e.getCoalescedEvents().length : 1; }, true);
    window.addEventListener("pointerrawupdate", (e) => { EV.raw++; window.__trMv.push([window.__shb.R ? window.__shb.R.frames : -1, "raw", e.clientX, e.clientY]); }, true);
    window.addEventListener("pointerdown", () => { EV.dn++; }, true);
    window.addEventListener("pointerup", () => { EV.up++; }, true);
    document.addEventListener("lostpointercapture", () => { EV.lost++; }, true);
    const step = B.step;
    window.__tr = [];
    B.step = function (dt) {
      const pre = [S.touching ? 1 : 0, S.ctrlBank, S.ctrlPitch, S.startX, S.startY];
      const mr0 = window.__mrN;
      const R = step.call(this, dt);
      const f = (v) => typeof v === "number" ? +v.toFixed(5) : v;
      window.__tr.push([R.frames, ...pre.map(f), EV.mv, EV.co, EV.raw, EV.dn, EV.up, EV.lost, window.__mrN - mr0, window.__mrN,
        sh.phase, f(S.x), f(S.y), f(S.z), f(S.heading), f(S.speed), f(sh.P.x), f(sh.P.y), f(sh.P.z)].join(" "));
      return R;
    };
  }
  const F0 = SC.SHB_NOISY_ALL.find(f => f.seed === seed), FA = after ? SC.SHB_NOISY_ALL.find(f => f.seed === +after) : null;
  const out = [];
  for (let k = 0; k < runs; k++) {
    const { page, ctx, errors } = await newPage(390, 844);
    await page.evaluate(SC.shbInstall);
    await page.evaluate(traceInstall);
    if (FA) { const ra = await SC.shbNoisyFlight(page, FA); console.log(`run ${k}: first seed ${FA.seed}: TD ${ra.td && ra.td.along} t ${ra.t} timeouts ${ra.inputTimeouts}`); }
    await page.evaluate(() => { window.__tr = []; window.__trMv = []; });
    const sends = [];
    const ctx0 = page.context(), ncs = ctx0.newCDPSession.bind(ctx0);
    ctx0.newCDPSession = async (pg) => { const c = await ncs(pg); const s0 = c.send.bind(c);
      c.send = (m, p) => { if (m === "Input.dispatchTouchEvent") sends.push(p.type + " " + (p.touchPoints[0] ? p.touchPoints[0].x + "," + p.touchPoints[0].y : "")); return s0(m, p); }; return c; };
    const ev0 = page.evaluate.bind(page); let nStep = 0;
    page.evaluate = (fn, arg) => { if (String(fn).includes("__shb.step")) sends.push("STEP " + (++nStep)); return ev0(fn, arg); };
    const tw = Date.now();
    const r = await SC.shbNoisyFlight(page, F0);
    const wallS = ((Date.now() - tw) / 1000).toFixed(1);
    page.evaluate = ev0;
    const mvLog = await page.evaluate(() => window.__trMv);
    fs.writeFileSync(path.join(__dirname, "..", "evidence", "module", `shuttle_trace_${tag}_${k}.events.txt`), mvLog.map(e => e.join(" ")).join("\n") + "\n");
    fs.writeFileSync(path.join(__dirname, "..", "evidence", "module", `shuttle_trace_${tag}_${k}.sends.txt`), sends.join("\n") + "\n");
    const tr = await page.evaluate(() => window.__tr);
    const waits = await page.evaluate(() => window.__shbIn.waits);
    const file = path.join(__dirname, "..", "evidence", "module", `shuttle_trace_${tag}_${k}.txt`);
    fs.writeFileSync(file, tr.join("\n") + "\n");
    const h = crypto.createHash("sha1").update(tr.join("\n")).digest("hex").slice(0, 12);
    console.log(`run ${k}: wall ${wallS} s seed ${seed} TD ${r.td && r.td.along} try ${JSON.stringify(r.tries)} t ${r.t} frames ${tr.length} hash ${h} timeouts ${r.inputTimeouts} waits ${waits} errors ${errors.length}  -> ${file}`);
    out.push(tr);
    await ctx.close();
  }
  // the first frame where a run differs from run 0 (the input/counter columns and the state columns apart)
  for (let k = 1; k < out.length; k++) {
    const a = out[0], b = out[k];
    let i = 0; while (i < Math.min(a.length, b.length) && a[i] === b[i]) i++;
    if (i === a.length && i === b.length) console.log(`run ${k} == run 0, every frame`);
    else console.log(`run ${k} first differs at line ${i}:\n  0: ${a[i - 1]}\n  0: ${a[i]}\n  ${k}: ${b[i]}\n  0: ${a[i + 1]}\n  ${k}: ${b[i + 1]}`);
  }
  console.log("cols: frame touching bank pitch startX startY | mv coalesced raw down up lost | mrDraws mrTotal | phase x y z heading speed Px Py Pz");
  await browser.close(); srv.close();
})();
