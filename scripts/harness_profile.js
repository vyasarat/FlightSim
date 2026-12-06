"use strict";
// WHERE A MODULE'S WALL CLOCK GOES (the SPEED brief, step A). run_module.js with HARNESS_PROFILE=1 runs the module
// as ever and, on the side, counts: page boots and their time; every CDP round trip the module makes (page.evaluate,
// waitForFunction, touchscreen/mouse/keyboard, screenshot, waitForTimeout) and the node-side time in each kind; in the
// page, the time inside update() (the sim, JS) and inside renderer.render() (three.js issuing the frame), how many
// frames were drawn, readPixels calls; and the CPU each Chrome process type used (the GPU process is where SwiftShader
// rasterises, asynchronously to the page's JS), sampled once a second so a renderer that exits is still counted.
// Writes evidence/speed/profile-<module>-<gl>.json and prints a one-line summary. Changes nothing the module sees.
const fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");

function makeProfile() {
  return { boots: 0, bootS: 0, cdp: {}, page: { updN: 0, updMs: 0, renN: 0, renMs: 0, readPixels: 0, rafFrames: 0 }, proc: {} };
}
const now = () => Number(process.hrtime.bigint()) / 1e6;

// node side: every page method that is a CDP round trip, counted and timed
const WRAP = ["evaluate", "evaluateHandle", "waitForFunction", "waitForTimeout", "screenshot", "goto", "waitForSelector", "click", "$eval", "$$eval", "setViewportSize", "dispatchEvent"];
const SUB = { touchscreen: ["tap"], mouse: ["move", "down", "up", "click", "wheel"], keyboard: ["down", "up", "press", "type"] };
function instrumentPage(page, prof) {
  const rec = (k, t0) => { const c = prof.cdp[k] || (prof.cdp[k] = { n: 0, ms: 0 }); c.n++; c.ms += now() - t0; };
  for (const m of WRAP) if (typeof page[m] === "function") {
    const orig = page[m].bind(page);
    page[m] = async (...a) => { const t0 = now(); try { return await orig(...a); } finally { rec(m, t0); } };
  }
  for (const [o, ms] of Object.entries(SUB)) for (const m of ms) if (page[o] && typeof page[o][m] === "function") {
    const orig = page[o][m].bind(page[o]);
    page[o][m] = async (...a) => { const t0 = now(); try { return await orig(...a); } finally { rec(o + "." + m, t0); } };
  }
  // CDP sessions a module opens itself (Input.dispatchTouchEvent for real touches)
  const ctx = page.context();
  if (!ctx.__profWrapped) {
    ctx.__profWrapped = true;
    const origNew = ctx.newCDPSession.bind(ctx);
    ctx.newCDPSession = async (...a) => {
      const s = await origNew(...a), send = s.send.bind(s);
      s.send = async (method, params) => { const t0 = now(); try { return await send(method, params); } finally { rec("cdp:" + method, t0); } };
      return s;
    };
  }
}
// page side, after boot: update() and renderer.render() timed; drawn frames and readPixels counted
async function instrumentPageSide(page) {
  await page.evaluate(() => {
    const P = window.__prof = { updN: 0, updMs: 0, renN: 0, renMs: 0, readPixels: 0, rafFrames: 0 };
    const pn = performance.now.bind(performance);
    const u = window.update;
    if (typeof u === "function") {
      const w = function (dt) { const t = pn(); try { return u.apply(this, arguments); } finally { P.updN++; P.updMs += pn() - t; } };
      window.update = w; if (window.__lp && window.__lp.update === u) window.__lp.update = w;
    }
    /* global renderer */
    const r = renderer, rr = r.render;
    r.render = function () { const t = pn(); try { return rr.apply(this, arguments); } finally { P.renN++; P.renMs += pn() - t; } };
    const gl = r.getContext(), rp = gl.readPixels;
    gl.readPixels = function () { P.readPixels++; return rp.apply(this, arguments); };
  });
}
async function harvestPageSide(page, prof) {
  if (page.__profHarvested || page.isClosed()) return;
  page.__profHarvested = true;
  try {
    const p = await page.evaluate(() => window.__prof || null);
    if (p) for (const k in p) prof.page[k] += p[k];
  } catch (e) {}
}

// Chrome's processes under the browser: CPU seconds by --type, the max seen per pid summed
function procSampler(browser, prof) {
  // (this playwright's Browser has no process(): the browser is the chrome child of this node process)
  const seen = {};
  let root = null;
  const sample = () => {
    let out;
    try { out = execFileSync("ps", ["-A", "-ww", "-o", "pid=,ppid=,time=,command="], { encoding: "utf8", maxBuffer: 64 << 20 }); } catch (e) { return; }
    const rows = out.split("\n").map(l => l.trim().match(/^(\d+)\s+(\d+)\s+([\d:.\-]+)\s+(.*)$/)).filter(Boolean)
      .map(m => ({ pid: +m[1], ppid: +m[2], t: m[3], cmd: m[4] }));
    if (!root) { const b = rows.find(r => r.ppid === process.pid && /headless-shell|chrom/i.test(r.cmd)); if (!b) return; root = b.pid; }
    const kids = new Set([root]);
    for (let grew = true; grew;) { grew = false; for (const r of rows) if (!kids.has(r.pid) && kids.has(r.ppid)) { kids.add(r.pid); grew = true; } }
    for (const r of rows) if (kids.has(r.pid)) {
      const p = r.t.split(/[:\-]/).map(Number); let s = 0; for (const x of p) s = s * 60 + x;
      const type = r.pid === root ? "browser" : ((r.cmd.match(/--type=([\w-]+)/) || [])[1] || "other") + (/--utility-sub-type=([\w.]+)/.test(r.cmd) ? ":" + r.cmd.match(/--utility-sub-type=([\w.]+)/)[1].split(".").pop() : "");
      seen[r.pid] = { type, s: Math.max((seen[r.pid] || {}).s || 0, s) };
    }
  };
  const iv = setInterval(sample, 1000); iv.unref();
  sample();
  return () => {
    clearInterval(iv); sample();
    for (const { type, s } of Object.values(seen)) prof.proc[type] = +(((prof.proc[type] || 0) + s)).toFixed(1);
  };
}

function report(prof, mod, gl, wallS) {
  const cdpMs = Object.values(prof.cdp).reduce((a, c) => a + c.ms, 0), cdpN = Object.values(prof.cdp).reduce((a, c) => a + c.n, 0);
  const out = { mod, gl, wallS: +wallS.toFixed(1), boots: prof.boots, bootS: +prof.bootS.toFixed(1),
    cdpN, cdpS: +(cdpMs / 1000).toFixed(1),
    cdp: Object.fromEntries(Object.entries(prof.cdp).sort((a, b) => b[1].ms - a[1].ms).map(([k, c]) => [k, { n: c.n, s: +(c.ms / 1000).toFixed(1) }])),
    page: { updN: prof.page.updN, updS: +(prof.page.updMs / 1000).toFixed(1), renN: prof.page.renN, renS: +(prof.page.renMs / 1000).toFixed(1), readPixels: prof.page.readPixels },
    procCpuS: prof.proc };
  const dir = path.resolve(__dirname, "..", "evidence", "speed");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `profile-${mod}-${gl}${process.env.PROFILE_TAG ? "-" + process.env.PROFILE_TAG : ""}.json`), JSON.stringify(out, null, 1));
  console.log("PROFILE " + JSON.stringify(out));
  return out;
}

module.exports = { makeProfile, instrumentPage, instrumentPageSide, harvestPageSide, procSampler, report };
