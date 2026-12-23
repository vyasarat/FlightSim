"use strict";
// Pictures of the bus rescue (v278), every step, on the iPad both ways: played by the checks' own hand.
//   node scripts/truck_rescue_renders.js [outDir] [--only=<substring>]
const fs = require("fs"), path = require("path");
const { launch, openGame, serve } = require("./art_rig.js");
const { fakeTouchInstall } = require("./noisy_drive.js");
const { heliRescueInstall } = require("./heli_rescue_play.js"), { truckRescueInstall } = require("./truck_rescue_play.js");
require("./testlock.js").acquire("truck_rescue_renders");
const OUT = path.resolve(process.argv.slice(2).find(a => !a.startsWith("--")) || path.join(__dirname, "..", "evidence", "v278")), ONLY = (process.argv.find(a => a.startsWith("--only=")) || "").slice(7);
const BIG = (svg) => svg.map(q => `<div style="width:88px;height:88px;flex:none">${q}</div>`).join("");
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const port = 8198, srv = serve(path.join(__dirname, ".."), port), browser = await launch(process.env.HARNESS_GL || "swiftshader");
  for (const [W, HH, site] of [[1024, 768, 0], [820, 1180, 1]]) {
    const page = await openGame(browser, port, { width: W, height: HH, errors: [] });
    await page.evaluate(() => __lp.api.skipScreens()); await page.evaluate(fakeTouchInstall); await page.evaluate(heliRescueInstall); await page.evaluate(truckRescueInstall);
    const shot = async (name) => { if (ONLY && !name.includes(ONLY)) return; const i = await page.evaluate(() => { renderer.render(scene, camera); return { calls: renderer.info.render.calls, at: __HR.row(), y: Math.round(__lp.state.y) }; }); await page.screenshot({ path: path.join(OUT, `${W}x${HH}-${name}.png`), timeout: 180000 }); console.log(`${W}x${HH}-${name}`, JSON.stringify(i)); };
    const go = (f, a) => page.evaluate(f, a);
    const upto = (key, name, n) => go(([key, n]) => { __HR.to(key); __HR.step(n || 1); }, [key, n]).then(() => shot(name));
    await go((i) => { __HR.start(i); rsqForce("bus"); __HR.step(120); }, site); await shot("01a-call-flare-up");
    await go(() => { __HR.act({}); __HR.step(90); }); await shot("01b-driving-the-hoops");
    await go(() => __HR.play({}, m => m.way && m.way.i >= m.way.pts.length - 1)); await shot("01c-by-the-bus");
    await upto("back", "02a-the-box"); await go(() => { __HR.act({}); __HR.step(70); }); await shot("02b-backing-up");
    await upto("line", "03a-hook-out"); await go(() => { rsq.m.s.line = 0.5; __HR.step(2); }); await shot("03b-half-way");
    await upto("hook", "04-to-the-red-ring"); await upto("lock", "05a-lock"); await go(() => { __HR.act({}); __HR.step(30); }); await shot("05b-locked");
    await upto("mats", "06a-first-mat"); await go(() => { __HR.act({}); __HR.step(30); }); await shot("06b-second-mat");
    await upto("pull", "07a-pull"); await go(() => { const t = __HR.ready()[0]; __HR.down(t.x, t.y); for (let i = 0; i < 110; i++) { __HR.move(t.x + i * 2, t.y); __HR.step(1); } }); await shot("07b-heaving");
    await go(() => { for (let i = 0; i < 260 && rsq.m.k.phase === "do"; i++) __HR.step(1); __HR.up(); __HR.step(25); }); await shot("07c-out");
    await upto("tow", "08a-tow"); await go(() => { __HR.act({}); __HR.step(110); }); await shot("08b-towing");
    await go(() => __HR.play({}, m => m.k.rows[m.k.i].key === "free" && m.k.phase === "do" && !!__HR.ready())); await shot("09a-at-the-road");
    await upto("free", "09b-unhook", 60); await upto("honk", "10a-wake-the-bus");
    await go(() => { __HR.act({}); __HR.play({}, m => m.k.phase === "pay" && m.k.payT > 3.2); }); await shot("10b-off-it-goes");
    await go(() => __HR.play({}, m => m.k.payT > 6.6)); await shot("10c-the-stop"); await go(() => __HR.play({}, m => m.k.payT > 9)); await shot("10d-hooray");
    await go(() => { __HR.play({}); __HR.step(90); }); await shot("10e-after");
    await go((i) => { rsqReset(); __HR.start(i, undefined, undefined, false); rsqForce("bus"); __HR.step(120); }, site); await shot("11-seat-call");
    await go(() => { __HR.to("line"); }); await shot("12-seat-hook");
    // the strip, three times its size: are the hooks hooks?
    if (!ONLY || "13-strip-large".includes(ONLY)) { const b = await go(() => { const e = document.getElementById("mkStrip"); return { svg: [...e.querySelectorAll("svg")].map(q => q.outerHTML) }; });
      const big = await browser.newPage({ viewport: { width: 1000, height: 120 } }); await big.setContent(`<body style="margin:0;background:#5c6672;display:flex;gap:8px;padding:12px">${BIG(b.svg)}</body>`); await big.screenshot({ path: path.join(OUT, `${W}x${HH}-13-strip-large.png`) }); await big.close(); }
    await page.close();
  }
  await browser.close(); srv.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
