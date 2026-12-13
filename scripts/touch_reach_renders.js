"use strict";
// v244: the before and after frames of every step the reach check (touch_reach_checks.js) caught -- the same play, the
// same step, the same moment (a competent play: the step's time of the first caught sample; a thing dragged astray: the
// same aim, its finger held there), on the build in `root`, the iPad only.
//   node scripts/touch_reach_renders.js <root> <before|after> <caught.json> [outDir]
// caught.json: the TR1 failures as the check logs them (evidence/v244-reach/caught.json)
const path = require("path"), fs = require("fs");
const { launch, openGame, serve } = require("./art_rig.js");
const { satSetup } = require("./shuttle_sat_checks.js");
const { shmInstall } = require("./shuttle_mission_checks.js");
const { daInstall } = require("./shuttle_dock_checks.js");
const { teInstall } = require("./shuttle_tele_checks.js");
const { rsInstall } = require("./shuttle_rescue_checks.js");
const { jrInstall } = require("./shuttle_ride_checks.js");
const { trInstall } = require("./touch_reach_checks.js");

const [ROOT, TAG, LIST, OUTA] = process.argv.slice(2);
const OUT = path.resolve(OUTA || path.join(__dirname, "..", "evidence", "v244-reach", "renders"));

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const cases = JSON.parse(fs.readFileSync(LIST, "utf8"));
  const port = 8201 + (TAG === "after" ? 1 : 0), srv = serve(path.resolve(ROOT), port), browser = await launch();
  const log = [];
  const byVp = {};
  for (const c of cases) (byVp[c.vp] = byVp[c.vp] || []).push(c);
  for (const vp of Object.keys(byVp)) {
    const [W, Hh] = vp.split("x").map(Number), errors = [];
    const page = await openGame(browser, port, { width: W, height: Hh, errors });
    await page.evaluate(() => window.__lp.api.skipScreens());
    await satSetup(page);
    for (const f of [shmInstall, daInstall, teInstall, rsInstall, jrInstall, trInstall]) await page.evaluate(f);
    await page.waitForFunction(() => { window.__lp.api.setVehicle("shuttle"); return modelState.shuttleOrbiter === "ready" && modelState.shuttleStack === "ready"; }, null, { timeout: 90000, polling: 250 }).catch(() => {});
    for (const c of byVp[vp]) {
      const end = c.end && c.end.startsWith("sat") ? { sel: +c.end.slice(3) } : c.end ? { choice: c.end } : {};
      const name = `${c.act}-${String(c.step).padStart(2, "0")}-${c.key}${c.end ? "-" + c.end : ""}-${vp}-${c.view}-${c.how === "wander" ? "astray" + c.aim : "play"}-${TAG}`;
      const got = await page.evaluate(([c, end]) => {
        const T = window.__trH; const e = T.begin(c.act, c.view === "chase", end); if (e) return e;
        const m = sh.m, here = () => m.k && !m.k.fin && m.k.rows[m.k.i].key === c.key && m.k.phase === "do";
        const ok = c.how === "wander" ? T.advance(() => here() && T.wandering && T.aimI === c.aim && T.holdF === 10, 60 * 900)
                                      : T.advance(() => here() && !T.wandering && m.k.stepT[m.k.i] >= c.t, 60 * 900);
        return { ok, key: m.k && !m.k.fin ? m.k.rows[m.k.i].key : "fin", t: m.k && !m.k.fin ? +m.k.stepT[m.k.i].toFixed(2) : -1 };
      }, [c, end]);
      await page.evaluate(() => { const e = document.getElementById("flash"); if (e) { e.style.transition = "none"; e.classList.remove("on"); } window.__paint(); });
      await page.screenshot({ path: path.join(OUT, name + ".png"), timeout: 180000 });
      await page.evaluate(() => { window.__trH.finish(); });
      log.push(`${got.ok ? "OK  " : "MISS"} ${name}  ${JSON.stringify(got)}`);
      console.log(log[log.length - 1]);
    }
    await page.close();
  }
  fs.appendFileSync(path.join(OUT, "renders-log.txt"), log.join("\n") + "\n");
  await browser.close(); srv.close();
})();
