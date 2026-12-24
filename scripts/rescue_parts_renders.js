"use strict";
// Pictures of the rescues' parts (v286), every value of every part, on the iPad both ways: played by the checks' own hands.
//   node scripts/rescue_parts_renders.js [outDir] [--only=<substring of a name>] [--vp=1024x768]
const fs = require("fs"), path = require("path");
const { launch, openGame, serve } = require("./art_rig.js"), { fakeTouchInstall } = require("./noisy_drive.js");
const { heliRescueInstall } = require("./heli_rescue_play.js"), { boatRescueInstall } = require("./boat_rescue_play.js"), { truckRescueInstall } = require("./truck_rescue_play.js");
require("./testlock.js").acquire("rescue_parts_renders");
const arg = (n) => (process.argv.find(a => a.startsWith(`--${n}=`)) || "").slice(n.length + 3), ONLY = arg("only"), VP = arg("vp");
const OUT = path.resolve(process.argv.slice(2).find(a => !a.startsWith("--")) || path.join(__dirname, "..", "evidence", "v286"));
// [step to come to, what to do there, the picture's name]
const SETS = {
  heli: { act: "climber", hands: 4, install: [heliRescueInstall], shots: [
    ["fly", "near", "1-coming-up"], ["door", "", "2-over-them"], ["up", "clip", "3-up"], ["land", "", "4-the-pad"], ["land", "pay", "5-home"]] },
  boat: { act: "ship", hands: 3, install: [heliRescueInstall, boatRescueInstall], shots: [
    ["out", "near", "1-coming-out"], ["throw", "", "2-alongside"], ["pull", "half", "3-pull"], ["tow", "run", "4-tow"], ["loose", "", "5-the-quay"], ["loose", "pay", "6-home"]] },
  truck: { act: "bus", hands: 3, install: [heliRescueInstall, truckRescueInstall], shots: [
    ["go", "near", "1-coming-up"], ["line", "", "2-backed-up"], ["pull", "half", "3-pull"], ["tow", "run", "4-tow"], ["honk", "", "5-the-stop"], ["honk", "pay", "6-home"]] },
};
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const port = +(process.env.PORT || 8198), srv = serve(path.join(__dirname, ".."), port), browser = await launch(process.env.HARNESS_GL || "swiftshader"), errors = [];
  for (const [W, HH] of [[1024, 768], [820, 1180]]) for (const [name, Q] of Object.entries(SETS)) {
    if (VP && VP !== `${W}x${HH}` || ONLY && !Q.shots.some(s => [0, 1, 2, 3].some(n => `${name}-${n}-${s[2]}`.includes(ONLY)))) continue;
    const page = await openGame(browser, port, { width: W, height: HH, errors });
    await page.evaluate(() => __lp.api.skipScreens()); await page.evaluate(fakeTouchInstall); for (const f of Q.install) await page.evaluate(f);
    for (let n = 0; n < Q.hands; n++) {
      if (ONLY && !Q.shots.some(s => `${name}-${n}-${s[2]}`.includes(ONLY))) continue;
      const hand = await page.evaluate(([name, act, n]) => {
        const H = __HR, S = __lp.state, D = RSQ_DEFS.find(d => d.key === act), p = {}; for (const k in D.parts) p[k] = D.parts[k][n % D.parts[k].length]; p.where = D.where[n % D.where.length]; window.__hand = p;
        if (name === "heli") { rsqReset(); H.start(n % 3); const s = hr.sites.filter(q => q.where === p.where).sort((a, b) => Math.hypot(a.x - S.x, a.z - S.z) - Math.hypot(b.x - S.x, b.z - S.z))[0]; S.x = s.x - s.f.x * 420 + s.r.x * 90; S.z = s.z - s.f.z * 420 + s.r.z * 90; S.y = s.top + 14; heliHover(); S.heading = Math.atan2(-(s.x - S.x), -(s.z - S.z)); }
        if (name === "boat") { rsqReset(); H.start(); const q = bre.sites.find(q => q.where === p.where) || bre.sites[0]; breSet(q); S.x = q.x + q.a.x * 420; S.z = q.z + q.a.z * 420; S.heading = Math.atan2(q.a.x, q.a.z); S.speed = 0; H.step(5); }
        if (name === "truck") { rsqReset(); if (!bzr.sites.length) H.start(); H.start(Math.max(0, bzr.sites.findIndex(s => s.where === p.where)), 95, 95); }
        const ok = rsqForce(act, p); H.step(20); return { ok, p, got: rsq.m && rsq.m.parts }; }, [name, Q.act, n]);
      console.log(name, n, JSON.stringify(hand)); if (!hand.ok) continue;
      for (const [step, what, tag] of Q.shots) {
        const r = await page.evaluate(([step, what]) => {
          const H = __HR, S = __lp.state; let m = rsq.m; if (!m) return { over: rsq.log.slice(-2) };
          if (what === "near") { rsqJoin(m); H.act({ react: 0.1 }); let k = 0; const d0 = Math.hypot(m.site.x - S.x, m.site.z - S.z); while (rsq.m === m && H.row() === step && k++ < 1500 && Math.hypot(m.site.x - S.x, m.site.z - S.z) > Math.min(d0 * 0.6, m.kind === "monster" ? 75 : 170)) { if (H.ready()) H.act({ react: 0.1 }); else H.step(2); } }
          else if (what === "clip") { H.to("up"); H.step(100); m.s.lift = 0.45; H.step(25); }
          else if (what === "half") { H.to(step); H.step(30); if (m.s.n !== undefined) { m.s.n = 1; m.s.u = 0.5; m.s.pullT = 1; H.step(40); } else { m.s.pull = 0.35; H.step(20); } }
          else if (what === "run") { H.to(step); H.act({ react: 0.1 }); H.step(m.kind === "boat" ? 330 : 200); }
          else if (what === "pay") { H.play({ react: 0.2 }, q => q.k.i === q.k.rows.length - 1 && q.k.phase === "pay" && q.k.payT > (q.kind === "monster" ? 9 : 4.6)); }
          else { H.to(step); H.step(40); }
          renderer.info.autoReset = true; renderer.render(scene, camera); return { step: H.row(), draws: renderer.info.render.calls, bangs: H.bangs }; }, [step, what]).catch(e => ({ err: String(e).slice(0, 400) }));
        console.log("  ", tag, JSON.stringify(r)); await page.screenshot({ path: path.join(OUT, `${W}x${HH}-${name}-${n}-${tag}.png`), timeout: 180000 });
      }
    }
    await page.close();
  }
  console.log("errors", JSON.stringify(errors.slice(0, 5))); await browser.close(); srv.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
