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
//   --moments: the eject with its rotor folding, a bang and the coming back, and the body landing late under him
//   --time --root=<the older build>: ms a frame, that build and this one in turn, the same scene (never an iPad's ms)
const VIEWS = { "1-front": [[2.6, 0.9, -12.5], [0, 0.1, 0]], "2-side": [[14, 0.9, 0.6], [0, 0.2, 0.6]], "3-rear": [[5.2, 6.2, 11.5], [0, 0.2, 0.6]], "4-top": [[0, 16, 0.5], [0, 0, 0.5]], "7-front-quarter": [[8, 2.4, -9.5], [0, 0.1, 0.3]] };

async function moments() {
  const cost = {};
  fs.mkdirSync(OUT, { recursive: true });
  const port = 8199, OLD = arg("root", "") !== "", srv = serve(ROOT, port), browser = await launch("swiftshader");
  const page = await openGame(browser, port, { width: 1024, height: 768, errors: [] });
  await page.evaluate(() => __lp.api.skipScreens()); await page.evaluate(fakeTouchInstall); await page.evaluate(heliRescueInstall);
  if (!OLD) await page.waitForFunction(() => heliBody.state === "ready");
  const shot = async (n) => { const i = await page.evaluate(() => { const count = () => { renderer.info.autoReset = false; renderer.info.reset(); renderer.render(scene, camera); const r = renderer.info.render, o = [r.calls, r.triangles]; renderer.info.autoReset = true; return o; };
    // his helicopter and whatever hatch is on it
    const v = vehicleModel.visible, p = eject.pool && eject.pool.hatch, w = p && p.visible; vehicleModel.visible = false; if (p) p.visible = false; const b = count(); vehicleModel.visible = v; if (p) p.visible = w; const a = count();
    return { heliDraws: a[0] - b[0], heliTris: a[1] - b[1], eject: eject.phase, exploding: !!state.exploding, seen: vehicleModel.visible, body: !!vehicleModel.userData.heliBody, y: Math.round(state.y) }; }); await page.screenshot({ path: path.join(OUT, `moment-${n}.png`), timeout: 180000 }); cost[n] = i; console.log(n, JSON.stringify(i)); };
  const near = (n, p, l) => page.evaluate(([p, l]) => { const m = vehicleModel, q = { p: camera.position.clone(), r: camera.quaternion.clone() }; m.updateMatrixWorld(true); camera.position.set(...p).applyMatrix4(m.matrixWorld); camera.lookAt(new THREE.Vector3(...l).applyMatrix4(m.matrixWorld)); camera.updateMatrixWorld(); window.__cam = q; }, [p, l]).then(() => shot(n)).then(() => page.evaluate(() => { camera.position.copy(__cam.p); camera.quaternion.copy(__cam.r); }));
  await page.evaluate(() => { __HR.start(0, true); __HR.step(60); ejectStart(); for (let i = 0; i < 600 && eject.phase !== "open"; i++) __HR.step(1); __HR.step(Math.round(eject.openT * 60 * 0.85)); });
  await shot("1-eject-rotor-folding");
  await near("1b-eject-near", [7, 5.5, 8.5], [0, 0.8, 0.6]); await near("1c-eject-front", [7, 4.5, -8], [0, 0.8, 0.6]);
  await page.evaluate(() => { for (let i = 0; i < 600 && eject.phase !== "launch"; i++) __HR.step(1); __HR.step(20); }); await shot("2-eject-seat-away");
  await page.evaluate(() => { for (let i = 0; i < 6000 && eject.active; i++) __HR.step(1); __HR.step(30); }); await shot("3-eject-back-again");
  await page.evaluate(() => { __HR.start(0, true); shatterAround(state.x, state.y, state.z); triggerExplosion(state.x, state.y, state.z, 0.6); state.exploding = true; state.explodeTimer = TUNE.reassembleDelay; safePos.x = state.x; safePos.y = state.y + 40; safePos.z = state.z; __HR.step(12); }); await shot("4-bang");
  await page.evaluate(() => { for (let i = 0; i < 1200 && state.exploding; i++) __HR.step(1); __HR.step(8); }); await shot("5-back-together");
  await page.evaluate(() => __HR.step(60)); await shot("6-flying-again");
  await page.close();
  fs.writeFileSync(path.join(OUT, "cost-moments.json"), JSON.stringify(cost, null, 1));
  if (OLD) { await browser.close(); srv.close(); process.exit(0); }
  // how long after the page is up the file is there, and the swap when it is held back
  const late = await browser.newPage({ viewport: { width: 1024, height: 768 } }); let go; const held = new Promise(r => { go = r; });
  await late.route("**/helicopter.glb", async r => { await held; await r.continue(); });
  await late.addInitScript(() => { try { localStorage.clear(); } catch (e) {} window.requestAnimationFrame = () => 1; });
  await late.goto(`http://127.0.0.1:${port}/cockpit/index.html`, { timeout: 120000 }); await late.waitForFunction(() => window.__lp && window.__lp.state && __lp.artReady());
  await late.evaluate(() => { __lp.noRender = true; __lp.api.skipScreens(); }); await late.evaluate(fakeTouchInstall); await late.evaluate(heliRescueInstall);
  const snap = async (n) => { console.log(n, JSON.stringify(await late.evaluate(() => { renderer.render(scene, camera); return { body: !!vehicleModel.userData.heliBody, kids: vehicleModel.children.length, y: +vehicleModel.position.y.toFixed(3) }; }))); await late.screenshot({ path: path.join(OUT, `moment-${n}.png`), timeout: 180000 }); };
  await late.evaluate(() => __HR.start(0, true)); await snap("7-file-held-back"); go(); await late.waitForFunction(() => heliBody.state === "ready", null, { polling: 50 }); await snap("8-file-landed-same-frame");
  await late.close();
  const quick = await browser.newPage({ viewport: { width: 1024, height: 768 } });
  await quick.addInitScript(() => { const t = setInterval(() => { try { if (heliBody.state === "ready") { window.__heliAt = performance.now(); clearInterval(t); } } catch (e) {} }, 5); });
  await quick.goto(`http://127.0.0.1:${port}/cockpit/index.html`, { timeout: 120000 }); await quick.waitForFunction(() => window.__heliAt, null, { polling: 100 });
  console.log("the body landed", JSON.stringify(await quick.evaluate(() => ({ ms: Math.round(window.__heliAt), domReady: Math.round(performance.getEntriesByType("navigation")[0].domContentLoadedEventEnd), load: Math.round(performance.getEntriesByType("navigation")[0].loadEventEnd) }))));
  await browser.close(); srv.close(); process.exit(0);
}
async function timeIt() {
  for (const gl of ["metal", "swiftshader"]) {
    const ports = [8201, 8202], srvs = [serve(ROOT, ports[0]), serve(path.join(__dirname, ".."), ports[1])], browser = await launch(gl), pages = [];
    for (const p of ports) { const page = await openGame(browser, p, { width: 1024, height: 768, errors: [] }); await page.evaluate(() => __lp.api.skipScreens()); await page.evaluate(fakeTouchInstall); await page.evaluate(heliRescueInstall); pages.push(page); }
    await pages[1].waitForFunction(() => heliBody.state === "ready");
    for (const [scene, set] of [["chase", () => { __HR.start(0, true); __HR.step(120); }], ["rescue", () => { rsqReset(); __HR.start(0); rsqForce("climber"); __HR.to("clip"); }]]) {
      for (const page of pages) await page.evaluate(set);
      const ms = [[], []], off = [[], []];
      const run = (page, show) => page.evaluate((show) => {
        const gl = renderer.getContext(), px = new Uint8Array(4), v = vehicleModel.visible, out = []; if (!show) vehicleModel.visible = false;
        for (let i = 0; i < 12; i++) { const t = performance.now(); renderer.render(scene, camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); if (i > 1) out.push(performance.now() - t); }
        vehicleModel.visible = v; return out;
      }, show);
      for (let k = 0; k < 16; k++) for (const j of k % 2 ? [1, 0] : [0, 1]) { ms[j].push(...await run(pages[j], true)); off[j].push(...await run(pages[j], false)); }
      const q = (a, f) => { a = a.slice().sort((x, y) => x - y); return +a[Math.floor(a.length * f)].toFixed(2); };
      console.log("FRAME", gl, scene, JSON.stringify({ old: { med: q(ms[0], 0.5), p95: q(ms[0], 0.95), without: q(off[0], 0.5) }, new: { med: q(ms[1], 0.5), p95: q(ms[1], 0.95), without: q(off[1], 0.5) }, n: ms[0].length }));
    }
    await browser.close(); srvs.forEach(q => q.close());
  }
  process.exit(0);
}
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  if (process.argv.includes("--time")) return timeIt();
  if (process.argv.includes("--moments")) return moments();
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
