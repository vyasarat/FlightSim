"use strict";
// Pictures and costs of the helicopter's own model (v282): six angles at both iPad sizes, the same camera, place and
// light on whatever build --root names, so today's and yesterday's can be laid side by side.
//   node scripts/heli_model_renders.js [outDir] [--root=<dir holding cockpit/>] [--only=<substring>] [--quick]
// The pictures go to the gitignored evidence/. Prints the draws and triangles, with his helicopter and without it.
const fs = require("fs"), path = require("path");
const { launch, openGame, serve } = require("./art_rig.js");
const { fakeTouchInstall } = require("./noisy_drive.js");
const { heliRescueInstall } = require("./heli_rescue_play.js");
require("./testlock.js").acquire("heli_model_renders");
const arg = (k, d) => { const a = process.argv.find(q => q.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const OUT = path.resolve(process.argv.slice(2).find(a => !a.startsWith("--")) || path.join(__dirname, "..", "evidence", "v282"));
const ROOT = path.resolve(arg("root", path.join(__dirname, ".."))), ONLY = arg("only", ""), QUICK = process.argv.includes("--quick");
// the camera, in the helicopter's own frame (m; x right, y up, z behind), and what it looks at
const VIEWS = { "1-front": [[2.6, 0.9, -12.5], [0, 0.1, 0]], "2-side": [[14, 0.9, 0.6], [0, 0.2, 0.6]], "3-rear": [[5.2, 6.2, 11.5], [0, 0.2, 0.6]], "4-top": [[0, 16, 0.5], [0, 0, 0.5]], "7-front-quarter": [[8, 2.4, -9.5], [0, 0.1, 0.3]] };
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const port = 8199, srv = serve(ROOT, port), browser = await launch(process.env.HARNESS_GL || "swiftshader"), cost = {};
  for (const [W, HH] of QUICK ? [[1024, 768]] : [[1024, 768], [820, 1180]]) {
    const errors = [], page = await openGame(browser, port, { width: W, height: HH, errors });
    await page.evaluate(() => __lp.api.skipScreens()); await page.evaluate(fakeTouchInstall); await page.evaluate(heliRescueInstall);
    if (ROOT === path.resolve(__dirname, "..")) await page.waitForFunction(() => typeof heliBody !== "undefined" && heliBody.state !== "loading", null, { timeout: 30000 });
    const shot = async (name) => {
      if (ONLY && !name.includes(ONLY)) return;
      const c = await page.evaluate(() => {
        // every draw of the frame, the shadow's included, and what is left of them with his helicopter out of the picture
        const count = () => { renderer.info.autoReset = false; renderer.info.reset(); renderer.render(scene, camera); const r = renderer.info.render, o = [r.calls, r.triangles]; renderer.info.autoReset = true; return o; };
        const v = vehicleModel.visible; vehicleModel.visible = false; const b = count(); vehicleModel.visible = v; const a = count();
        return { draws: a[0], tris: a[1], heliDraws: a[0] - b[0], heliTris: a[1] - b[1] };
      });
      cost[`${W}x${HH}-${name}`] = c; console.log(`${W}x${HH}-${name}`, JSON.stringify(c));
      await page.screenshot({ path: path.join(OUT, `${W}x${HH}-${name}.png`), timeout: 180000 });
    };
    const bare = (on) => page.evaluate((on) => { let s = document.getElementById("__bare"); if (!s) { s = document.createElement("style"); s.id = "__bare"; document.head.appendChild(s); } s.textContent = on ? "body > *:not(canvas):not(script){visibility:hidden!important} canvas{visibility:visible!important}" : ""; }, on);
    const hover = (chase) => page.evaluate((chase) => { rsqReset(); __HR.start(0, chase); __HR.step(120); }, chase);
    await hover(true); await shot("3b-chase-in-play");
    await bare(true);
    for (const [n, [p, l]] of Object.entries(VIEWS)) {
      await page.evaluate(([p, l, tall]) => {
        const m = vehicleModel, k = tall ? 1.1 : 0.72; m.rotation.x = m.rotation.z = 0; m.userData.rotor.rotation.y = 0.35; m.userData.tailRotor.rotation.x = 0.5; m.updateMatrixWorld(true);
        const at = new THREE.Vector3(...l).applyMatrix4(m.matrixWorld), q = new THREE.Vector3(...p).sub(new THREE.Vector3(...l)).multiplyScalar(k).add(new THREE.Vector3(...l)).applyMatrix4(m.matrixWorld);
        camera.up.set(0, 1, 0); if (l[0] === p[0] && p[1] > 12) camera.up.set(-Math.sin(state.heading), 0, -Math.cos(state.heading));
        camera.position.copy(q); camera.lookAt(at); camera.updateMatrixWorld();
      }, [p, l, HH > W]);
      await shot(n);
    }
    await bare(false); await page.evaluate(() => camera.up.set(0, 1, 0));
    await hover(false); await shot("5-seat");
    await page.evaluate(() => { rsqReset(); __HR.start(0); rsqForce("climber"); __HR.to("clip"); });
    await shot("6-rescue-hoist");
    await bare(true);
    await page.evaluate((tall) => {
      const m = vehicleModel, k = tall ? 1.5 : 1; m.updateMatrixWorld(true);
      camera.up.set(0, 1, 0); camera.position.set(0.5 + 6.5 * k, 0.4 + 1.2 * k, 0.4 - 3 * k).applyMatrix4(m.matrixWorld); camera.lookAt(new THREE.Vector3(1.2, 0.1, 0.4).applyMatrix4(m.matrixWorld)); camera.updateMatrixWorld();
    }, HH > W);
    await shot("6b-door-close");
    await bare(false);
    await page.evaluate(() => { rsqReset(); __HR.start(0, false); rsqForce("climber"); __HR.to("lower"); }); await shot("5b-seat-rescue");
    if (errors.length) console.log("PAGE ERRORS", errors);
    await page.close();
  }
  fs.writeFileSync(path.join(OUT, "cost.json"), JSON.stringify(cost, null, 1));
  await browser.close(); srv.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
