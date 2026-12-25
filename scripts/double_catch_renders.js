"use strict";
// Pictures of the Starship's double catch (v285, the ship's half v289), every step, on the iPad both ways: played by the checks' own hand.
//   node scripts/double_catch_renders.js [outDir] [--only=<substring>] [--half=2] [--sup=night|fog|wind|engine] [--size=0|1]
const fs = require("fs"), path = require("path");
const { launch, openGame, serve } = require("./art_rig.js"), { fakeTouchInstall } = require("./noisy_drive.js"), { doubleCatchInstall } = require("./double_catch_play.js");
require("./testlock.js").acquire("double_catch_renders");
const OUT = path.resolve(process.argv.slice(2).find(a => !a.startsWith("--")) || path.join(__dirname, "..", "evidence", "v289")), ONLY = (process.argv.find(a => a.startsWith("--only=")) || "").slice(7);
const arg = (n) => (process.argv.find(a => a.startsWith(`--${n}=`)) || "").slice(n.length + 3), HALF = arg("half"), SUP = arg("sup"), SIZE = arg("size");
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const port = 8199, srv = serve(path.join(__dirname, ".."), port), browser = await launch(process.env.HARNESS_GL || "swiftshader");
  for (const [W, HH, ap] of [[1024, 768, 0], [820, 1180, 1]].filter((q, i) => !SIZE || +SIZE === i)) {
    const errors = [], page = await openGame(browser, port, { width: W, height: HH, errors });
    await page.evaluate(() => __lp.api.skipScreens()); await page.evaluate(fakeTouchInstall); await page.evaluate(doubleCatchInstall);
    const shot = async (name) => { if (ONLY && !name.includes(ONLY)) return; const i = await page.evaluate(() => { renderer.render(scene, camera); return { calls: renderer.info.render.calls, at: __DC.row(), t: dc.m && +dc.m.t.toFixed(1), y: Math.round(__lp.state.y) }; }); await page.screenshot({ path: path.join(OUT, `${W}x${HH}-${name}.png`) }); console.log(`${W}x${HH} ${name}`, JSON.stringify(i)); };
    const go = (f, a) => page.evaluate(f, a), upto = async (key, name, n) => { await go(([k, n]) => { __DC.to(k); __DC.step(n || 1); }, [key, n]); await shot(name); };
    const pay = async (name, n) => { await go((n) => { const i = dc.m.k.i; __DC.play({ react: 0.1 }, m => m.k.i !== i || m.k.phase === "pay"); __DC.step(n); }, n); await shot(name); };
    await go((i) => { __DC.start(i); __DC.step(60); }, ap); await shot("01a-call"); await go(() => { __DC.launch(); __DC.step(70); }); await shot("01b-lift-off");
if (HALF !== "2") {
    await upto("tip", "02a-tip", 30); await pay("02b-tipped", 50); await upto("light", "03a-light"); await pay("03b-lit", 60);
    await upto("split", "04a-let-go"); await pay("04b-parting", 100); await upto("turn", "05a-turn"); await pay("05b-turned", 30);
    await upto("burn", "06a-fly-back"); await pay("06b-burning", 90); await upto("fins", "07a-little-wings"); await pay("07b-wings-out", 60);
    await upto("slow", "08a-slow"); await pay("08b-one-will-not-light", 60); await go(() => __DC.step(90)); await shot("08c-the-others-save-it");
    await upto("open", "09a-open-the-arms"); await pay("09b-arms-opening", 14); await upto("arms", "10a-here-it-comes", 60);
    await go(() => __DC.step(260)); await shot("10b-hovering-not-lined-up");
    await go(() => { const m = dc.m, t = __DC.ready()[0]; let x = t.x; __DC.down(x, t.y); for (let i = 0; i < 300 && !m.s.lined; i++) { const c = m.k.rows[m.k.i].cue(m); x += Math.sign(c.socket.x - c.handle.x) * 4; __DC.move(x, t.y); __DC.step(1); } __DC.step(6); }); await shot("10c-green");
    await go(() => { for (let i = 0; i < 90; i++) { const m = dc.m, c = m.k.rows[m.k.i].cue(m); __DC.step(1); if (m.s.lock) break; } __DC.up(); __DC.step(80); }); await shot("10d-coming-through"); await go(() => { for (let i = 0; i < 200 && dc.m.s.wide; i++) __DC.step(1); __DC.step(12); }); await shot("10d2-arms-closing");
    await go(() => { __DC.play({ react: 0.1 }, m => !!m.s.caught); __DC.step(6); }); await shot("10e-caught"); await go(() => __DC.step(30)); await shot("10f-steam");
    await upto("horn", "11a-tell-everybody"); await pay("11b-horns", 100); await upto("crew", "12a-the-truck"); await pay("12b-let-down", 120); await go(() => __DC.step(140)); await shot("12c-rolling-away"); await go(() => __DC.step(120)); await shot("12d-hooray");
    }
    // the ship's half
    if (SUP) await go((q) => { dc.m.sup = DC_SURPRISES.find(x => x.key === q); }, SUP);
    await upto("off", "13a-engines-off"); await pay("13b-quiet", 60); await upto("door", "14a-little-door"); await pay("14b-open", 70);
    await upto("sats", "15a-satellites"); await go(() => { const t = __DC.ready()[0]; __DC.tap(t.x, t.y); __DC.step(50); }); await shot("15b-first-one-out"); await pay("15c-all-out", 90);
    await upto("photo", "16a-picture"); await pay("16b-your-ship", 100); await upto("earth", "17a-round-the-earth"); await go(() => { const t = __DC.ready()[0]; window.__tx = t.x; __DC.down(t.x, t.y); }); for (const [n, a, b] of [["17a2-a-quarter", 1, 12], ["17b-half-way", 12, 24], ["17b2-three-quarters", 24, 35]]) { await go(([a, b]) => { const t = __DC.ready()[0]; for (let i = a; i < b; i++) { __DC.move(__tx + i * 5, t.y); __DC.step(2); } __DC.step(50); }, [a, b]); await shot(n); } await go(() => __DC.up()); await pay("17c-nearly-round", 70);
    await upto("brake", "18a-slow-down"); await pay("18b-burning", 60); await upto("belly", "19a-nose-down"); await pay("19b-flat", 60);
    await upto("glow", "20a-glowing", 50); await pay("20b-boom", 20); await go(() => __DC.step(80)); await shot("20c-blue-sky"); await upto("point", "21a-the-tower"); await pay("21b-pointed", 60);
    await upto("flip", "22a-on-its-tummy", 30); await pay("22b-flipping", 55); await go(() => __DC.step(50)); await shot("22c-upright");
    await upto("arms2", "23a-the-same-arms", 90); await go(() => __DC.step(260)); await shot("23b-hovering"); await go(() => { __DC.play({ react: 0.1 }, m => !!m.s.lock && m.two); __DC.step(90); }); await shot("23c-coming-through"); await go(() => { __DC.play({ react: 0.1 }, m => !!m.s.caught && m.two); __DC.step(20); }); await shot("23d-caught");
    await upto("stack", "24a-put-it-back", 170); await pay("24b-let-down", 80); await go(() => __DC.step(110)); await shot("24c-hooray"); await go(() => __DC.step(200)); await shot("24d-more");
    await go(() => { __DC.play({}); __DC.step(60); }); await shot("25-on-the-pad-again");
    if (!ONLY) { const svg = await go(() => Object.values(DC_ICON).concat(Object.values(DC2_ICON))); const big = await browser.newPage({ viewport: { width: 2200, height: 120 } }); await big.setContent(`<body style="margin:0;background:#5c6672;display:flex;gap:8px;padding:12px">${svg.map(q => `<div style="width:88px;height:88px;flex:none">${q}</div>`).join("")}</body>`); await big.screenshot({ path: path.join(OUT, `${W}x${HH}-14-strip-large.png`) }); await big.close(); }
    if (errors.length) console.log("ERRORS", errors.slice(0, 5)); await page.close();
  }
  await browser.close(); srv.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
