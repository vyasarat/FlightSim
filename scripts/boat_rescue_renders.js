"use strict";
// Pictures of the speedboat's ship rescue (v279), every step, on the iPad both ways: played by the checks' own hand.
//   node scripts/boat_rescue_renders.js [outDir] [--only=<substring>]
const fs = require("fs"), path = require("path");
const { launch, openGame, serve } = require("./art_rig.js");
const { fakeTouchInstall } = require("./noisy_drive.js");
const { heliRescueInstall } = require("./heli_rescue_play.js");
const { boatRescueInstall } = require("./boat_rescue_play.js");
require("./testlock.js").acquire("boat_rescue_renders");
const OUT = path.resolve(process.argv.slice(2).find(a => !a.startsWith("--")) || path.join(__dirname, "..", "evidence", "v281")), ONLY = (process.argv.find(a => a.startsWith("--only=")) || "").slice(7);
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const port = 8199, srv = serve(path.join(__dirname, ".."), port), browser = await launch(process.env.HARNESS_GL || "swiftshader");
  for (const [W, HH] of [[1024, 768], [820, 1180]]) {
    const page = await openGame(browser, port, { width: W, height: HH, errors: [] });
    await page.evaluate(() => __lp.api.skipScreens());
    for (const f of [fakeTouchInstall, heliRescueInstall, boatRescueInstall]) await page.evaluate(f);
    const shot = async (name) => { if (ONLY && !name.includes(ONLY)) return; const i = await page.evaluate(() => { renderer.render(scene, camera); return { calls: renderer.info.render.calls, at: __HR.row(), x: Math.round(__lp.state.x), z: Math.round(__lp.state.z) }; }); await page.screenshot({ path: path.join(OUT, `${W}x${HH}-${name}.png`), timeout: 180000 }); console.log(`${W}x${HH}-${name}`, JSON.stringify(i)); };
    const go = (f, a) => page.evaluate(f, a);
    await go(() => { __HR.start(); __HR.call(); __HR.step(110); }); await shot("01a-call-from-the-marina");
    await go(() => { __HR.near(420); __HR.call(); __HR.step(110); }); await shot("01b-call-at-sea");
    await go(() => { __HR.act({}); __HR.step(70); }); await shot("01c-the-hoops");
    await go(() => __HR.to("along")); await shot("02-along");
    await go(() => __HR.to("throw")); await shot("03a-throw");
    await go(() => { __HR.act({}); __HR.step(24); }); await shot("03b-line-flying");
    await go(() => __HR.to("tie")); await shot("04-tie");
    await go(() => __HR.to("turn")); await shot("05-turn");
    await go(() => __HR.to("pull")); await shot("06a-pull");
    await go(() => { while (rsq.m.s.pull < 0.5) { rsq.m.s.pull += 1 / 156; __HR.step(1); } }); await shot("06b-half-off");
    await go(() => __HR.to("tow")); await shot("07a-tow");
    await go(() => { __HR.act({}); __HR.step(90); }); await shot("07b-towing");
    await go(() => __HR.to("bridge")); await shot("08a-bridge");
    await go(() => { harbor.traffic.cars.forEach((c, i) => { c.x = i < 4 ? HB_TOWER_X[0] + 40 + i * 40 : c.dir > 0 ? HB_TOWER_X[0] - 60 - i * 9 : HB_TOWER_X[1] + 60 + i * 9; }); __HR.act({}); __HR.step(50); }); await shot("08b-bridge-bells"); await go(() => __HR.step(200)); await shot("08c-bridge-lifting");
    await go(() => __HR.to("in")); await go(() => __HR.play({}, m => m.s.tow && m.s.z > HB_ROAD_Z - 6));
    // (a camera of the picture's own, from the sea side, low as he is: the ship between the lifted spans, the road's ends and who waits there)
    await go(() => { camera.position.set(HB.cx - 30, 17, HB_ROAD_Z - (innerWidth > innerHeight ? 190 : 320)); camera.up.set(0, 1, 0); camera.lookAt(HB.cx, 20, HB_ROAD_Z); camera.updateMatrixWorld(); const q = document.createElement("style"); q.id = "bare"; q.textContent = "body *:not(canvas) { visibility: hidden !important; }"; document.head.appendChild(q); }); await shot("09c-ship-under-the-bridge"); await go(() => { document.getElementById("bare").remove(); });
    await go(() => __HR.play({}, m => m.way && m.way.i >= m.way.pts.length - 1)); await shot("09b-the-quay");
    await go(() => __HR.to("loose")); await shot("10a-let-go"); await go(() => { __HR.act({}); __HR.step(45); }); await shot("10a2-after-let-go");
    await go(() => __HR.play({}, m => m.k.phase === "pay" && __HR.row() === "loose" && m.k.payT > 1.2)); await shot("10b-the-horn");
    await go(() => __HR.play({}, m => m.k.payT > 3.8)); await shot("10c-the-fireboat"); await go(() => __HR.play({}, m => m.k.payT > 6.5)); await shot("10d-everybody");
    await go(() => { rsqReset(); __HR.near(420, false); __HR.call(); __HR.step(110); }); await shot("11-seat-call");
    await go(() => { __HR.to("throw"); }); await shot("12-seat-throw");
    await page.close();
  }
  await browser.close(); srv.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
