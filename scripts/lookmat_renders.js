"use strict";
// The materials / shadow / water track's before and after pictures (v259, behind `?look=new`; cockpit/js/lookmat.js).
// Both sides are drawn WITH ?look=new -- "before" served from a worktree of the build before -- from the same spots
// and cameras (lookmat_checks.js's lmScene: so a picture is a checked spot), the DOM overlays hidden, the iPad's
// landscape shape.
//
//   node scripts/lookmat_renders.js [--root=DIR] [--tag=before|after] [--only=plane,car,boat] [--out=DIR] [--tod=day]
//     -> evidence/look-mat/<spot>-<tod>-<tag>.png
const fs = require("fs"), path = require("path");
const { launch, serve } = require("./art_rig.js");
const LK = require("./look_checks.js"), LM = require("./lookmat_checks.js");

const ROOT = path.resolve(__dirname, "..");
const arg = k => { const a = process.argv.find(x => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : null; };
const SERVE = arg("root") ? path.resolve(arg("root")) : ROOT, TAG = arg("tag") || (arg("root") ? "before" : "after");
const OUT = path.resolve(arg("out") || path.join(ROOT, "evidence", "look-mat"));
const ONLY = (arg("only") || "plane,car,boat").split(","), TOD = arg("tod") || "day";
const PORT = 8197;

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = serve(SERVE, PORT), browser = await launch("swiftshader");
  const pg = await browser.newPage({ viewport: { width: 1024, height: 768 }, deviceScaleFactor: 1 });
  const errors = [];
  pg.on("pageerror", e => errors.push(e.message));
  pg.on("console", m => { if (m.type() === "error" || m.type() === "warning") errors.push(m.text().slice(0, 400)); });
  await pg.addInitScript(() => {
    try { localStorage.clear(); } catch (e) {}
    let seed = 0x2F6E2B1;
    Math.random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    window.__rafQueue = []; window.__simTime = 0;
    window.requestAnimationFrame = cb => { window.__rafQueue.push(cb); return window.__rafQueue.length; };
  });
  await pg.goto(`http://127.0.0.1:${PORT}/cockpit/index.html?rig=1&look=new`, { timeout: 120000 });
  await pg.waitForFunction(() => window.__lp && window.__lp.state && (!window.__lp.artReady || window.__lp.artReady()), null, { timeout: 120000 });
  await pg.waitForFunction(() => typeof cities === "undefined" || Object.values(cities).every(c => c.ready || c.failed), null, { timeout: 120000 });
  await pg.waitForFunction(() => typeof modelState === "undefined" || ["car"].every(k => modelState[k] === "ready" || modelState[k] === "failed"), null, { timeout: 120000 });
  await pg.addStyleTag({ content: "body > *:not(#gl) { visibility: hidden !important; }" });   // the picture is the 3D frame alone
  await pg.addScriptTag({ content: [LK.lookScene, LK.lookDrawRead, LK.lookTod, LM.lmScene].map(f => f.toString()).join("\n") });
  for (const spot of ONLY) {
    const r = await pg.evaluate(([spot, tod]) => {
      const s = lmScene(spot);
      lookTod(tod);
      const info = renderer.info; info.autoReset = true;
      lookDrawRead(); lookDrawRead();
      return { s, calls: info.render.calls, tris: info.render.triangles, programs: info.programs.length };
    }, [spot, TOD]);
    const file = path.join(OUT, `${spot}-${TOD}-${TAG}.png`);
    await pg.screenshot({ path: file });
    console.log(`${file}  ${JSON.stringify(r)}`);
  }
  if (errors.length) console.log(`ERRORS: ${[...new Set(errors)].slice(0, 6).join(" | ")}`);
  await browser.close();
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
