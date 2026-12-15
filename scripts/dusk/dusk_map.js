"use strict";
// A character map of New York's water, land, city and bridge (the dusk cameras were placed from it). Under the test lock.
const path = require("path");
const { launch, serve } = require("../art_rig.js");
const { openPage } = require("../next/next_probe.js");
const ROOT = path.resolve(__dirname, "..", "..");
(async () => {
  const srv = serve(ROOT, 8199), browser = await launch("metal");
  try {
    const { pg } = await openPage(browser, 8199, { old: true, q: "rig=1" });
    const r = await pg.evaluate(() => {
      const L = window.__lp, rows = [];
      for (let z = 3000; z <= 6800; z += 50) {
        let s = "";
        for (let x = -1700; x <= 1300; x += 25) {
          const h = terrainEff(x, z), w = h < seaLevelAt(x, z);
          s += w ? "~" : h > 40 ? "^" : h > 12 ? "+" : ".";
        }
        rows.push(String(z).padStart(5) + " " + s);
      }
      const lm = (typeof routeLandmarks !== "undefined" ? routeLandmarks : []).map(l => [l.name, Math.round(l.x), Math.round(l.z)]);
      const roads = L.streets.cities.ny.roads.map(r => [Math.round(r.pts[0].x), Math.round(r.pts[0].z), Math.round(r.pts[r.pts.length - 1].x), Math.round(r.pts[r.pts.length - 1].z)]);
      return { rows, lm, roads, ap: AIRPORTS.map(a => [a.cz, a.elev]), water: TUNE.waterLevel, keys: Object.keys(L).join(" "),
               lightsKeys: typeof lights !== "undefined" ? Object.keys(lights).join(" ") : null,
               boats: typeof harbor !== "undefined" ? Object.keys(harbor).join(" ") : null };
    });
    console.log("x from -1700 step 25");
    console.log(r.rows.join("\n"));
    console.log(JSON.stringify({ lm: r.lm, ap: r.ap, water: r.water, lightsKeys: r.lightsKeys, boats: r.boats }));
    console.log("roads", JSON.stringify(r.roads));
    console.log("lp keys", r.keys);
  } catch (e) { console.error(e); }
  await browser.close(); srv.close(); process.exit(0);
})();
