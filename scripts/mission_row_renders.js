"use strict";
// Pictures of v292: the radio button on the ground, the helicopter off by itself, the truck led out of its arena, the bus's two new places, the Starship straight away.
//   node scripts/mission_row_renders.js [outDir] [--only=<substring of a name>] [--vp=1024x768]
const fs = require("fs"), path = require("path");
const { launch, openGame, serve } = require("./art_rig.js"), { fakeTouchInstall } = require("./noisy_drive.js");
const { heliRescueInstall } = require("./heli_rescue_play.js"), { truckRescueInstall } = require("./truck_rescue_play.js"), { doubleCatchInstall } = require("./double_catch_play.js");
require("./testlock.js").acquire("mission_row_renders");
const arg = (n) => (process.argv.find(a => a.startsWith(`--${n}=`)) || "").slice(n.length + 3), ONLY = arg("only"), VP = arg("vp");
const OUT = path.resolve(process.argv.slice(2).find(a => !a.startsWith("--")) || path.join(__dirname, "..", "evidence", "v292"));
const tapRadio = `(() => { const r = el.radioBtn.getBoundingClientRect(); if (r.width) __HR.tap(r.left + r.width / 2, r.top + r.height / 2); return !!r.width; })()`;
const SETS = {
  heli: [[heliRescueInstall], [
    ["1-landed-at-the-start", `__lp.api.setVehicle("helicopter"); __lp.api.spawnAt(0, 0); __lp.api.skipScreens(); __HR.step(40)`],
    ["2-tapped-off-by-itself", `${tapRadio}; __HR.step(75)`],
    ["3-over-landed-the-button-again", `(() => { const m = rsq.m; __HR.play({ react: 0.2 }); __HR.step(8); })()`],
    ["3b-two-seconds-later", `__HR.step(120)`],
    ["4-the-next-one", `${tapRadio}; __HR.step(75)`]]],
  truck: [[heliRescueInstall, truckRescueInstall], [
    ["1-in-the-arena-at-the-start", `__lp.api.setVehicle("monster"); __lp.api.spawnAt(0, 0); __lp.api.skipScreens(); __HR.step(40)`],
    ["2-tapped-the-first-hoop", `${tapRadio}; __HR.step(30)`],
    ["3-round-the-corner", `(() => { for (let i = 0; i < 900 && rsq.m && rsq.m.way && rsq.m.way.i < 2; i++) __HR.act({ react: 0.1 }); __HR.step(20); })()`],
    ["4-over-the-button-again", `(() => { __HR.play({ react: 0.2 }); __HR.step(8); })()`],
    ["5-tapped-the-old-bus-in-a-puff", `${tapRadio}; __HR.step(12)`],
    ["5b-two-seconds-later", `__HR.step(110)`],
    ["6-the-new-field", `(() => { rsqReset(); const i = bzr.sites.findIndex(s => s.x === -450); __HR.start(i, 95, 95); bzMudBus(bzr.sites[i]); __HR.step(60); })()`],
    ["7-the-new-field-the-pull", `(() => { const s = bzr.sites.find(q => q.x === -450); rsqCall(BZ_DEF, Object.assign(s), { who: "band", wrong: "tree", surprise: "frog", end: "party", where: "field" }); rsqJoin(rsq.m); __HR.to("pull"); __HR.step(30); })()`],
    ["8-the-new-field-the-stop", `(() => { __HR.to("honk"); __HR.step(20); })()`],
    ["9-the-new-farm", `(() => { rsqReset(); const i = bzr.sites.findIndex(s => s.x === 950); __HR.start(i, 95, 95); bzMudBus(bzr.sites[i]); __HR.step(60); })()`]]],
  star: [[doubleCatchInstall], [
    ["1-on-the-pad-at-once", `dc.off = false; __lp.api.setVehicle("starship"); __lp.api.spawnAt(0, 0); __lp.api.skipScreens(); __DC.step(3)`],
    ["2-finger-down-at-once", `__DC.press(true, el.throttleBtn.getBoundingClientRect()); __DC.step(50)`],
    ["3-up-it-is-the-mission", `__DC.step(150); __DC.press(false, el.throttleBtn.getBoundingClientRect()); __DC.step(30)`]]],
};
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const port = +(process.env.PORT || 8199), srv = serve(path.join(__dirname, ".."), port), browser = await launch(process.env.HARNESS_GL || "swiftshader"), errors = [];
  for (const [W, HH] of [[1024, 768], [820, 1180]]) for (const [name, [inst, shots]] of Object.entries(SETS)) {
    if (VP && VP !== `${W}x${HH}` || ONLY && !name.includes(ONLY)) continue;
    const page = await openGame(browser, port, { width: W, height: HH, errors }); await page.evaluate(() => __lp.api.skipScreens()); await page.evaluate(fakeTouchInstall); for (const f of inst) await page.evaluate(f);
    for (const [tag, js] of shots) { await page.evaluate(() => { __lp.noRender = true; }); await page.evaluate(js + "; 0"); await page.evaluate(() => { __lp.api.setView(true); __lp.update(1 / 60); renderer.info.autoReset = true; renderer.render(scene, camera); }); await page.screenshot({ path: path.join(OUT, `${name}-${tag}-${W}x${HH}.png`) }); console.log(name, tag, W, await page.evaluate(() => JSON.stringify({ m: rsq.m && [rsq.m.key, rsq.m.k.rows[rsq.m.k.i].key], dc: dcHolds(), radio: rsqRadioShows(), draws: renderer.info.render.calls }))); }
    await page.close();
  }
  await browser.close(); srv.close(); console.log("errors", errors.length, errors.slice(0, 3)); process.exit(0);
})().catch(e => { console.error("render threw", e); process.exit(1); });
