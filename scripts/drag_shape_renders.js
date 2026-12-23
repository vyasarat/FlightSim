"use strict";
// v252: renders of every drag-a-thing-into-its-shape step (drag_shape_checks.js finds them), at the moment each starts --
// staged to it, its camera come, as he first sees it -- each of its things in turn, on the iPad both ways (1024x768,
// 820x1180), from the seat and in chase. Painted for real (art_rig). Beside each frame, its measurements
// (renders-facts.txt): DS1's boxes and what they hit, DS2's IoU, area ratio and angle of the outline against the thing.
//   node scripts/drag_shape_renders.js [outDir] [--only=<act.step>]
const path = require("path"), fs = require("fs");
const { launch, openGame, serve } = require("./art_rig.js");
const { satSetup } = require("./shuttle_sat_checks.js");
const { shmInstall } = require("./shuttle_mission_checks.js");
const { daInstall } = require("./shuttle_dock_checks.js");
const { teInstall } = require("./shuttle_tele_checks.js");
const { rsInstall } = require("./shuttle_rescue_checks.js");
const { jrInstall } = require("./shuttle_ride_checks.js");
const { trInstall } = require("./touch_reach_checks.js");
const { dsInstall, judgeShape } = require("./drag_shape_checks.js");

const OUT = path.resolve(process.argv.slice(2).find(a => !a.startsWith("--")) || path.join(__dirname, "..", "evidence", "v252", "drag", "after"));
const ONLY = (process.argv.find(a => a.startsWith("--only=")) || "").slice(7);
// --drop: one render per step of the moment after a correct drop -- its things before put in, the last carried by a real
// finger drag and let go on its outline's middle, seated, its outline gone (the iPad landscape from the seat, portrait in chase)
const DROP = process.argv.includes("--drop");

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const port = +(process.env.PORT || 8197), srv = serve(path.join(__dirname, ".."), port), browser = await launch();
  const facts = [];
  const VIEWS = DROP ? [[1024, 768, false], [820, 1180, true]] : [[1024, 768, false], [1024, 768, true], [820, 1180, false], [820, 1180, true]];
  for (const [W, Hh, chase] of VIEWS) {
    const errors = [];
    const page = await openGame(browser, port, { width: W, height: Hh, errors });
    await page.evaluate(() => window.__lp.api.skipScreens());
    await satSetup(page);
    for (const f of [shmInstall, daInstall, teInstall, rsInstall, jrInstall, trInstall, dsInstall]) await page.evaluate(f);
    await page.waitForFunction(() => { window.__lp.api.setVehicle("shuttle"); return modelState.shuttleOrbiter === "ready" && modelState.shuttleStack === "ready"; }, null, { timeout: 90000, polling: 250 }).catch(() => {});
    await page.waitForTimeout(3000);   // (the picker's screens fade out on the page's own clock)
    const ids = (await page.evaluate(() => window.__dsH.found())).filter(id => !ONLY || id.startsWith(ONLY));
    for (const id of ids) {
      const b = await page.evaluate(([id, c]) => window.__dsH.begin(id, c), [id, chase]);
      if (!b.ok) { facts.push(`ERR  ${id} ${W}x${Hh} ${chase ? "chase" : "seat"}: ${JSON.stringify(b)}`); continue; }
      const n = await page.evaluate((id) => window.__dsH.STEPS[id].things || 1, id);
      if (DROP) {
        if (id === "satellite.reach") continue;
        for (let t = 0; t + 1 < n; t++) await page.evaluate((id) => window.__dsH.put(id), id);
        const d = await page.evaluate((id) => window.__dsH.drop(id, "mid", true), id);
        const cue = await page.evaluate(() => { const g = document.getElementById("mkCueTo"); return !!g && !g.classList.contains("mkHidden") && getComputedStyle(g).display !== "none"; });
        await page.evaluate(() => { const e = document.getElementById("flash"); e.style.transition = "none"; e.classList.remove("on"); window.__paint(); });
        const name = `${id.replace(".", "_")}_drop_${W}x${Hh}_${chase ? "chase" : "seat"}`;
        await page.screenshot({ path: path.join(OUT, name + ".png"), timeout: 180000 });
        facts.push(`${d.took && d.inNow && !cue ? "OK  " : "FAIL"} ${name}: let go at ${JSON.stringify(d.to)} (outline middle ${JSON.stringify(d.centre)}), went in ${!!d.took}, seated ${!!d.inNow}, outline shown after ${cue}${d.err ? " ERR " + d.err : ""}`);
        console.log(facts[facts.length - 1]);
        continue;
      }
      for (let t = 0; t < n; t++) {
        const r = await page.evaluate((id) => window.__dsH.measure(id), id);
        await page.evaluate(() => { const e = document.getElementById("flash"); e.style.transition = "none"; e.classList.remove("on"); window.__paint(); });
        const name = `${id.replace(".", "_")}_${t}_${W}x${Hh}_${chase ? "chase" : "seat"}`;
        await page.screenshot({ path: path.join(OUT, name + ".png"), timeout: 180000 });
        const bad = (r.seen || []).map(s => `${s.what} hits ${s.hit}`).concat(r.shape ? judgeShape(r.shape, false).map(x => "outline " + x) : [], r.shape3d ? judgeShape(r.shape3d, true).map(x => "world shape " + x) : []);
        facts.push(`${bad.length ? "FAIL" : "OK  "} ${name}: outline ${r.outline}${r.shape ? ` IoU ${r.shape.iou} area x${r.shape.area} angle ${r.shape.dAng} (thing ${r.shape.thingPx} px)` : ""}${r.shape3d ? `; world shape IoU ${r.shape3d.iou} area x${r.shape3d.area}` : ""}${bad.length ? " -- " + bad.join("; ") : ""}  ${JSON.stringify(r.boxes)}`);
        console.log(facts[facts.length - 1]);
        if (t + 1 < n) await page.evaluate((id) => window.__dsH.put(id), id);
      }
    }
    if (errors.length) facts.push(`ERR  page errors ${W}x${Hh}: ${errors.slice(0, 3).join(" | ")}`);
    await page.close();
  }
  fs.writeFileSync(path.join(OUT, "renders-facts.txt"), facts.join("\n") + "\n");
  await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
