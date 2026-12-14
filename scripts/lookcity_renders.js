"use strict";
// THE NEW YORK BLOCKS' NEW LOOK (v258, behind `?look=new`; cockpit/js/lookcity.js): the before / after pictures.
//
//   node scripts/lookcity_renders.js [--root=DIR] [--tag=before|after] [--out=DIR] [--tod=day|dusk|night]
//        -> <out>/city-<tod>-<tag>.png    from above the blocks, across the roofs and a street toward the water, his
//                                         car on the street (a render-only camera; buttons and dials hidden)
//           <out>/street-<tod>-<tag>.png  his car's own chase camera on the same street
//   Both sides are drawn WITH ?look=new; "before" is served from --root (a worktree of origin/main).
//   --cam=x,y,z,tx,ty,tz overrides the high camera (for finding a view); --only=city|street one of the two.
// The spots are lookcity_checks.js's own scenes, so a picture is a checked spot. 1024x768, the iPad, only.
const fs = require("fs"), path = require("path");
const { launch, serve } = require("./art_rig.js");
const LK = require("./look_checks.js"), LC = require("./lookcity_checks.js");

const ROOT = path.resolve(__dirname, "..");
const arg = k => { const a = process.argv.find(x => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : null; };
const SERVE = arg("root") ? path.resolve(arg("root")) : ROOT, TAG = arg("tag") || "after", TOD = arg("tod") || "day";
const OUT = path.resolve(arg("out") || path.join(ROOT, "evidence", "look-city"));
const ONLY = arg("only") && arg("only").split(","), SPOT = arg("spot") ? +arg("spot") : null;
// --cams=name:x,y,z,tx,ty,tz;name2:... : more pictures from the high camera's spot, each from its own camera
const CAMS = (arg("cams") || "").split(";").filter(Boolean).map(s => { const [n, v] = s.split(":"); return ["city", n, v.split(",").map(Number)]; });
const PORT = 8197;

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = serve(SERVE, PORT), browser = await launch("swiftshader");
  const pg = await browser.newPage({ viewport: { width: 1024, height: 768 }, deviceScaleFactor: 1 });
  const errors = [];
  pg.on("pageerror", e => errors.push(e.message));
  await pg.addInitScript(() => {
    try { localStorage.clear(); } catch (e) {}
    let seed = 0x2F6E2B1;
    Math.random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    window.__rafQueue = []; window.__simTime = 0;
    window.requestAnimationFrame = cb => { window.__rafQueue.push(cb); return window.__rafQueue.length; };
  });
  await pg.goto(`http://127.0.0.1:${PORT}/cockpit/index.html?rig=1&look=new${arg("q") ? "&" + arg("q") : ""}`, { timeout: 120000 });
  await pg.waitForFunction(() => window.__lp && window.__lp.state && (!window.__lp.artReady || window.__lp.artReady()), null, { timeout: 120000 });
  await pg.waitForFunction(() => typeof cities === "undefined" || Object.values(cities).every(c => c.ready || c.failed), null, { timeout: 120000 });
  await pg.waitForFunction(() => typeof lookCity === "undefined" || (lookCityUpdate(), lookCity.state !== "loading"), null, { timeout: 120000 });
  console.log("look city: " + await pg.evaluate(() => typeof lookCity === "undefined" ? "none" : lookCity.state + (lookCity.error ? " " + lookCity.error : "")));
  await pg.addScriptTag({ content: [LK.lookDrawRead, LK.lookTod, LC.lcScene].map(f => f.toString()).join("\n") });
  await pg.addStyleTag({ content: "body *{visibility:hidden!important} canvas{visibility:visible!important}" });
  for (const [view, name, cam] of [["city", "city", null], ["street", "street", null], ["corner", "corner", null], ["block", "block", null], ...CAMS]) {
    if (ONLY ? !ONLY.includes(name) && !cam : name === "block") continue;
    const r = await pg.evaluate(([view, tod, cam, spot]) => {
      const s = lcScene(view, cam, spot);
      lookTod(tod);
      const info = renderer.info; info.autoReset = true;
      lookDrawRead();
      return { s, calls: info.render.calls, tris: info.render.triangles };
    }, [view, TOD, cam, SPOT]);
    const file = path.join(OUT, `${name}-${TOD}-${TAG}.png`);
    await pg.screenshot({ path: file });
    console.log(`${file}  ${JSON.stringify(r)}`);
  }
  if (errors.length) console.log(`ERRORS: ${errors.slice(0, 3).join(" | ")}`);
  await browser.close();
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
