"use strict";
// The art slice's before / after pictures (ART.md step 2, behind `?look=new`; v248 on): the same spots, the same
// seeded stream, drawn by the game as it ships and with the param, at the iPad's two shapes.
//
//   node scripts/look_renders.js [step-name]        (default look-1) -> evidence/<step-name>/<spot>-<WxH>-<before|after>.png
//
// The spots are look_checks.js's own scenes (so a picture is a checked spot): take-off at the New York threshold
// (chase and seat) looking down the runway at the city and the sea, the climb 14 s on, and orbit with the Earth below
// and the Moon (or Mars) ahead. `?rig=1` keeps the drawing buffer for the screenshot (scene.js), the HUD included.
const fs = require("fs"), path = require("path");
const { launch, serve } = require("./art_rig.js");
const LK = require("./look_checks.js");

const STEP = process.argv[2] || "look-1";
const OUT = path.resolve(__dirname, "..", "evidence", STEP);
const ROOT = path.resolve(__dirname, "..");
const PORT = 8193;
const SPOTS = [["takeoff", "chase"], ["takeoff", "seat"], ["climb", "chase"], ["orbit", "moon"], ["orbit", "mars"]];

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = serve(ROOT, PORT), browser = await launch("swiftshader");
  for (const [w, h] of [[1024, 768], [820, 1180]]) for (const [tag, q] of [["before", "?rig=1"], ["after", "?rig=1&look=new"]]) {
    const pg = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    const errors = [];
    pg.on("pageerror", e => errors.push(e.message));
    await pg.addInitScript(() => {
      try { localStorage.clear(); } catch (e) {}
      let seed = 0x2F6E2B1;
      Math.random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
      window.__rafQueue = []; window.__simTime = 0;
      window.requestAnimationFrame = cb => { window.__rafQueue.push(cb); return window.__rafQueue.length; };
    });
    await pg.goto(`http://127.0.0.1:${PORT}/cockpit/index.html${q}`, { timeout: 120000 });
    await pg.waitForFunction(() => window.__lp && window.__lp.state && (!window.__lp.artReady || window.__lp.artReady()), null, { timeout: 120000 });
    await pg.waitForFunction(() => typeof cities === "undefined" || Object.values(cities).every(c => c.ready || c.failed), null, { timeout: 120000 });
    await pg.addScriptTag({ content: [LK.lookScene, LK.lookDrawRead].map(f => f.toString()).join("\n") });
    for (const [scene, view] of SPOTS) {
      const r = await pg.evaluate(([scene, view]) => {
        window.__lookCam = null;
        const s = lookScene(scene, view);
        if (scene !== "orbit") window.__lookCam = null;
        lookDrawRead();
        return { s, near: camera.near, far: camera.far, log: !!renderer.capabilities.logarithmicDepthBuffer };
      }, [scene, view]);
      const file = path.join(OUT, `${scene}-${view}-${w}x${h}-${tag}.png`);
      await pg.screenshot({ path: file });
      console.log(`${path.relative(ROOT, file)}  ${JSON.stringify(r)}`);
    }
    if (errors.length) console.log(`ERRORS ${tag} ${w}x${h}: ${errors.slice(0, 3).join(" | ")}`);
    await pg.close();
  }
  await browser.close();
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
