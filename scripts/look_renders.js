"use strict";
// The art slice's before / after pictures (ART.md step 2, behind `?look=new`; v248 on): the same spots, the same
// seeded stream, drawn by the game as it ships and with the param, at the iPad's two shapes.
//
//   node scripts/look_renders.js [step-name]        (default look-1) -> evidence/<step-name>/<spot>-<WxH>-<before|after>.png
//   node scripts/look_renders.js look-2 [--root=DIR] [--tag=before|after]   (v249, step 2: the sky. Both sides drawn
//        WITH ?look=new -- "before" served from DIR, a worktree of the step before; only that one side when --tag is
//        given -- at day, dusk and night (lookTod) for the take-off, and the climb and the edge of space)
//   node scripts/look_renders.js look-3 [--root=DIR] [--tag=before|after]   (v254, step 3: the lighting rig, and the
//        sky's seam. The take-off, the climb, the edge and a landing approach at day, dusk and night; the sun)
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
const arg = k => { const a = process.argv.find(x => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : null; };
const SERVE = arg("root") ? path.resolve(arg("root")) : ROOT, ONLY = arg("tag");
const PORT = 8193;
const STEP2 = STEP !== "look-1";
const TODS = ["day", "dusk", "night"];
// (v254) look-3: the take-off, the climb, the edge of space and a landing approach (the runway and the rings from
// about 1 km), a junction's signals, his car on its road and his boat on the sea at day, dusk and night, and the
// take-off spot turned toward the sun at day and dusk ("sun")
const SPOTS = STEP === "look-3"
  ? [...["takeoff", "climb", "edge", "approach", "junction", "car", "boat"].flatMap(sc => TODS.map(t => [sc, "chase", t])), ["sun", "chase", "day"], ["sun", "chase", "dusk"]]
  : STEP2
  ? [["takeoff", "chase", "day"], ["takeoff", "chase", "dusk"], ["takeoff", "chase", "night"], ["climb", "chase", "day"], ["edge", "chase", "day"]]
  : [["takeoff", "chase"], ["takeoff", "seat"], ["climb", "chase"], ["orbit", "moon"], ["orbit", "mars"]];
const SIDES = (STEP2 ? [["before", "?rig=1&look=new"], ["after", "?rig=1&look=new"]] : [["before", "?rig=1"], ["after", "?rig=1&look=new"]])
  .filter(([t]) => !ONLY || t === ONLY);

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = serve(SERVE, PORT), browser = await launch("swiftshader");
  for (const [w, h] of [[1024, 768], [820, 1180]]) for (const [tag, q] of SIDES) {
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
    await pg.addScriptTag({ content: [LK.lookScene, LK.lookDrawRead, LK.lookTod, LK.lookAtSun].map(f => f.toString()).join("\n") });
    for (const [scene, view, tod] of SPOTS) {
      const r = await pg.evaluate(([scene, view, tod]) => {
        window.__lookCam = null;
        const s = lookScene(scene === "sun" ? "takeoff" : scene, view);
        if (scene !== "orbit" && scene !== "edge" && scene !== "junction") window.__lookCam = null;
        if (tod) lookTod(tod);
        if (scene === "sun") s.sun = lookAtSun(12);
        const info = renderer.info; info.autoReset = true;
        lookDrawRead();
        return { s, near: camera.near, far: camera.far, log: !!renderer.capabilities.logarithmicDepthBuffer, calls: info.render.calls };
      }, [scene, view, tod]);
      const file = path.join(OUT, `${scene}-${view}${tod ? "-" + tod : ""}-${w}x${h}-${tag}.png`);
      await pg.screenshot({ path: file });
      console.log(`${path.relative(ROOT, file)}  ${JSON.stringify(r)}`);
    }
    if (errors.length) console.log(`ERRORS ${tag} ${w}x${h}: ${errors.slice(0, 3).join(" | ")}`);
    await pg.close();
  }
  await browser.close();
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
