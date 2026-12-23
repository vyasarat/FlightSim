"use strict";
// Pictures of the helicopter's rescue (v275), every step, on the iPad both ways: played by the checks' own hand.
//   node scripts/heli_rescue_renders.js [outDir] [--only=<substring>]
const fs = require("fs"), path = require("path");
const { launch, openGame, serve } = require("./art_rig.js");
const { fakeTouchInstall } = require("./noisy_drive.js");
const { heliRescueInstall } = require("./heli_rescue_play.js");
require("./testlock.js").acquire("heli_rescue_renders");
const OUT = path.resolve(process.argv.slice(2).find(a => !a.startsWith("--")) || path.join(__dirname, "..", "evidence", "v275")), ONLY = (process.argv.find(a => a.startsWith("--only=")) || "").slice(7);
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const port = 8197, srv = serve(path.join(__dirname, ".."), port), browser = await launch(process.env.HARNESS_GL || "swiftshader");
  for (const [W, HH, ap] of [[1024, 768, 0], [820, 1180, 1]]) {
    const page = await openGame(browser, port, { width: W, height: HH, errors: [] });
    await page.evaluate(() => __lp.api.skipScreens()); await page.evaluate(fakeTouchInstall); await page.evaluate(heliRescueInstall);
    const shot = async (name) => { if (ONLY && !name.includes(ONLY)) return; const i = await page.evaluate(() => { renderer.render(scene, camera); return { calls: renderer.info.render.calls, at: __HR.row(), y: Math.round(__lp.state.y) }; }); await page.screenshot({ path: path.join(OUT, `${W}x${HH}-${name}.png`), timeout: 180000 }); console.log(`${W}x${HH}-${name}`, JSON.stringify(i)); };
    const go = (f, a) => page.evaluate(f, a);
    await go((ap) => { __HR.start(ap); rsqForce("climber"); __HR.step(120); }, ap); await shot("01a-call-flare-up");
    await go(() => __HR.step(100)); await shot("01b-call-flare-falling");
    await go(() => { __HR.act({}); __HR.step(70); }); await shot("01c-flying-the-hoops");
    await go(() => __HR.to("hover")); await shot("02-over-the-climber");
    await go(() => __HR.to("door")); await shot("03-door");
    await go(() => __HR.to("lower")); await shot("04a-lower");
    await go(() => { rsq.m.s.line = 0.5; __HR.step(2); }); await shot("04b-half-down");
    await go(() => __HR.to("hook")); await shot("05-hook");
    await go(() => __HR.to("clip")); await shot("06-clip");
    await go(() => { __HR.act({}); __HR.step(50); }); await shot("06b-clipped-waves");
    await go(() => __HR.to("up")); await go(() => { rsq.m.s.lift = 0.5; __HR.step(2); }); await shot("07-up");
    await go(() => __HR.to("aboard")); await shot("08a-at-the-door");
    await go(() => { __HR.act({}); __HR.step(110); }); await shot("08b-thumbs-up");
    await go(() => __HR.to("home")); await shot("09-home");
    await go(() => __HR.to("land")); await shot("10a-the-pad");
    await go(() => { __HR.act({}); __HR.play({}, m => m.k.phase === "pay" && m.k.payT > 1.6); }); await shot("10b-hops-out");
    await go(() => __HR.play({}, m => m.k.payT > 4.4)); await shot("10c-happy"); await go(() => __HR.play({}, m => m.k.payT > 6.2)); await shot("10d-rainbow");
    await go((ap) => { rsqReset(); __HR.start(ap, false); rsqForce("climber"); __HR.step(120); }, ap); await shot("11-seat-call");
    await go(() => { __HR.to("lower"); }); await shot("12-seat-lower");
    for (const [n, turn, chase] of [["13-call-side-on", 90, true], ["14-call-behind-him", 180, true], ["15-seat-call-side-on", -90, false]]) {
      await go(([ap, turn, chase]) => { rsqReset(); __HR.start(ap, chase); heliHover(); __HR.step(30); rsqForce("climber"); const s = rsq.m.site, S = __lp.state; S.heading = Math.atan2(-(s.x - S.x), -(s.z - S.z)) + turn * Math.PI / 180; __HR.step(110); }, [ap, turn, chase]); await shot(n);
    }
    await page.close();
  }
  await browser.close(); srv.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
