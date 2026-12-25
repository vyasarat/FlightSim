"use strict";
// Pictures of v294's two missions, every step, on the iPad both ways: played by the checks' own hand.
//   node scripts/v294_renders.js boat|train [outDir] [--size=land|port] [--only=<substring>] [--parts=who:band,wrong:engine,...,where:sea] [--site=<index of the place>] [--tag=<added to the names>]
const fs = require("fs"), path = require("path"), args = process.argv.slice(2), what = args[0] === "train" ? "train" : "boat";
const { launch, openGame, serve } = require("./art_rig.js"), { fakeTouchInstall } = require("./noisy_drive.js"), { heliRescueInstall } = require("./heli_rescue_play.js"), { truckRescueInstall } = require("./truck_rescue_play.js"), { truckTrainInstall } = require("./truck_train_play.js"), { heliBoatInstall } = require("./heli_boat_play.js");
require("./testlock.js").acquire("v294_renders " + args.join(" "));
const opt = (k) => (args.find(a => a.startsWith("--" + k + "=")) || "").slice(k.length + 3), OUT = path.resolve(args.slice(1).find(a => !a.startsWith("--")) || path.join(__dirname, "..", "evidence", "v294")), ONLY = opt("only"), PARTS = Object.fromEntries(opt("parts").split(",").filter(Boolean).map(q => q.split(":")));
const SETS = { boat: { land: { who: "band", wrong: "engine", surprise: "whale", end: "cake", where: "sea" }, port: { who: "pirates", wrong: "sail", surprise: "cat", end: "kites", where: "lake" } },
  train: { land: { who: "zoo", wrong: "cows", surprise: "hen", end: "balloons", where: "mill" }, port: { who: "snowmen", wrong: "snow", surprise: "snail", end: "colours", where: "halt" } } };
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const port = 8198, srv = serve(path.join(__dirname, ".."), port), browser = await launch(process.env.HARNESS_GL || "swiftshader");
  for (const [size, W, HH] of [["land", 1024, 768], ["port", 820, 1180]]) {
    if (opt("size") && opt("size") !== size) continue;
    const page = await openGame(browser, port, { width: W, height: HH, errors: [] }), go = (f, a) => page.evaluate(f, a), parts = Object.assign({ site: opt("site") === "" ? -1 : +opt("site") }, SETS[what][size], PARTS);
    await go(() => __lp.api.skipScreens()); for (const f of [fakeTouchInstall, heliRescueInstall].concat(what === "train" ? [truckRescueInstall, truckTrainInstall] : [], [heliBoatInstall])) await go(f);
    const shot = async (name) => { if (ONLY && !name.includes(ONLY)) return; const i = await go(() => { renderer.render(scene, camera); return { calls: renderer.info.render.calls, row: __HR.row(), y: Math.round(__lp.state.y) }; }); await page.screenshot({ path: path.join(OUT, `${what}${opt("tag")}-${W}x${HH}-${name}.png`) }); console.log(name, JSON.stringify(i)); };
    const upto = async (key, name, n) => { await go(([key, n]) => { __HR.to(key); __HR.step(n || 1); }, [key, n]); await shot(name); };
    const act = async (name, n) => { await go((n) => { __HR.act({}); __HR.step(n); }, n); await shot(name); };
    const pay = async (t, name) => { await go((t) => __HR.play({}, m => m.k.i === m.k.rows.length - 1 && m.k.phase === "pay" && m.k.payT > t), t); await shot(name); };
    if (what === "boat") {
      await go((p) => { const H = __HR, S = __lp.state; H.start(0); H.step(3); const s = hsr.sites[p.site] || hsr.sites.find(q => q.where === p.where), a = Math.atan2(s.z - s.pad.z, s.x - s.pad.x); S.x = s.x + Math.cos(a + 0.7) * 420; S.z = s.z + Math.sin(a + 0.7) * 420; S.y = heliGround(S.x, S.z) + 62; S.heading = Math.atan2(-(s.x - S.x), -(s.z - S.z)); heli.altitude = S.y; heli.facing = null; heliHover(); updateScenery(S.x, S.z, true); rsqForce("littleboat", Object.assign(p, { site: undefined })); H.step(120); }, parts); await shot("01a-call");
      await act("01b-hoops", 90); await go(() => __HR.play({}, m => m.way && m.way.i >= m.way.pts.length - 1)); await shot("01c-near");
      await upto("hover", "02-over-the-boat"); await upto("door", "03-door", 20); await upto("lower", "04a-basket", 30); await go(() => { rsq.m.s.line = 0.55; __HR.step(2); }); await shot("04b-half-down");
      await upto("up1", "05a-one", 40); await go(() => { rsq.m.s.lift = 0.45; __HR.step(2); }); await shot("05b-one-up");
      await upto("up2", "06a-two", 100); await go(() => { rsq.m.s.lift = 0.45; __HR.step(2); }); await shot("06b-two-up");
      await upto("up3", "07a-three", 100); await go(() => { rsq.m.s.lift = 0.45; __HR.step(2); }); await shot("07b-three-up");
      await upto("home", "08a-hoops-home", 40); await go(() => __HR.play({}, m => m.way && m.way.key === "home" && m.way.i >= m.way.pts.length - 1)); await shot("08b-near-home");
      await upto("land", "09a-land", 30); await pay(1.2, "09b-down"); await pay(3.4, "09c-out"); await pay(6, "09d-hooray"); await go(() => { __HR.play({}); __HR.step(90); }); await shot("09e-after");
      await go(() => { const r = el.radioBtn.getBoundingClientRect(); __HR.tap(r.left + r.width / 2, r.top + r.height / 2); __HR.step(75); }); await shot("10-radio-off-again");
    } else {
      await go((p) => { const H = __HR; H.start(0); H.step(3); const i = p.site >= 0 ? p.site : ttr.sites.findIndex(s => s.where === p.where); H.startT(i, 60, 190); rsqForce("train", Object.assign(p, { where: ttr.sites[i].where, site: undefined })); H.step(120); }, parts); await shot("01a-call");
      await act("01b-hoops", 90); await go(() => __HR.play({}, m => m.way && m.way.i >= m.way.pts.length - 1)); await shot("01c-near");
      await upto("back", "02a-the-box"); await act("02b-backing", 60); await upto("tie", "03-hook-to-it", 20);
      await upto("clear", "04a-pull", 20); await go(() => { const m = rsq.m; for (let i = 0; i < 70; i++) { TT_ROWS[3].assist(m, 1 / 60 / TUNE.rescue.truck.help); __HR.step(1); } }); await shot("04b-half"); await go(() => __HR.play({}, m => m.k.phase === "pay")); await go(() => __HR.step(45)); await shot("04c-clear"); await go(() => __HR.step(85)); await shot("04d-driving-round");
      await upto("hook", "05-hook-to-train", 50); await upto("pull", "06a-pull", 20); await go(() => { const m = rsq.m; for (let i = 0; i < 80; i++) { TT_ROWS[5].assist(m, 1 / 60 / TUNE.rescue.truck.help); __HR.step(1); } }); await shot("06b-heaving"); await go(() => __HR.play({}, m => m.k.phase === "pay")); await go(() => __HR.step(80)); await shot("06c-rolling");
      await upto("free", "07a-unhook", 10); await upto("whistle", "08a-whistle", 10); await pay(2.5, "08b-off"); await pay(4.6, "08c-ending"); await pay(7, "08d-away"); await pay(10.5, "08e-tunnel"); await go(() => { __HR.play({}); __HR.step(90); }); await shot("08f-after");
      await go(() => { const r = el.radioBtn.getBoundingClientRect(); __HR.tap(r.left + r.width / 2, r.top + r.height / 2); __HR.step(8); }); await shot("09-radio-a-puff");
    }
    await page.close();
  }
  await browser.close(); srv.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
