"use strict";
// THE PLACE SCREEN (v253), rendered to look at, the iPad both ways (1024x768, 820x1180):
//   <vp>-screen-<vehicle>   the second screen after that vehicle's card, tapped as he taps it
//   <vp>-ldn-<vehicle>      a London start: the London card tapped (on a build without one, v252's globe's London card)
//   <vp>-skip-<vehicle>     a one-place vehicle: what one tap on its card gives (v252: its two-card screen)
//   <vp>-start-<v>-<place>-first|-1s   the start a card gives, its first frames and a second on (v253 review)
//   node scripts/picker_renders.js [root] [tag]   -> evidence/v253/renders/<tag>/   (tag: before | after)
const path = require("path"), fs = require("fs");
const { launch, openGame, serve } = require("./art_rig.js");

const VPS = [[1024, 768], [820, 1180]];
const MULTI = ["prop", "helicopter", "airlinerDelta", "airlinerEmirates", "fighter", "car", "cybertruck", "corvette", "speedboat", "rocket", "starship"];
const LONDON = ["prop", "helicopter", "airlinerDelta", "airlinerEmirates", "fighter", "car", "cybertruck", "corvette", "speedboat"];
const ONE = ["monster", "sled", "crane", "yacht", "heavy"];

(async () => {
  const root = path.resolve(process.argv[2] || path.join(__dirname, ".."));
  const tag = process.argv[3] || "after";
  const out = path.resolve(path.join(__dirname, "..", "evidence", "v253", "renders", tag));
  fs.mkdirSync(out, { recursive: true });
  const port = 8241, srv = serve(root, port), browser = await launch("swiftshader");
  for (const [w, h] of VPS) {
    const errors = [];
    const page = await openGame(browser, port, { width: w, height: h, errors });
    const vp = `${w}x${h}`;
    const tap = (sel) => page.evaluate((sel) => {
      const e = document.querySelector(sel); if (!e) return false;
      const r = e.getBoundingClientRect(), o = { bubbles: true, cancelable: true, pointerId: 7, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 };
      e.dispatchEvent(new PointerEvent("pointerdown", o)); e.dispatchEvent(new PointerEvent("pointerup", o)); return true;
    }, sel);
    const menu = () => page.evaluate(() => { const L = window.__lp; L.api.skipScreens(); L.openPickerAnywhere(); });
    const settle = (n) => page.evaluate((n) => { const L = window.__lp; for (let i = 0; i < n; i++) L.update(1 / 60); window.__paint(); }, n);
    const shot = (name) => page.screenshot({ path: path.join(out, `${vp}-${name}.png`) });
    for (const v of MULTI.concat(ONE)) {
      await menu(); await settle(2);
      await tap(`.vehCard[data-v="${v}"]`); await settle(2);
      await shot((ONE.includes(v) ? "skip-" : "screen-") + v);
      await page.evaluate(() => window.__lp.api.skipScreens());
    }
    // (v253 review) the START each card gives, as he sees it: its first frames (2) and a second on (60), each start
    // made from the last as he makes them -- the plane, the car, the speedboat by the New York and California cards
    // (the speedboat has California's only: its New York card was the same marina), the rocket by a place card then
    // the Moon, and the one-place vehicles (on a build with a direction screen, by the card of their place) with the
    // crane right before the yacht, as the render-critic's dark yacht frame had it
    const STARTS = [["prop", "0"], ["prop", "1"], ["car", "0"], ["car", "1"], ["speedboat", "1"], ["rocket", "0"], ["rocket", "1"],
                    ["monster", "0"], ["sled", "1"], ["heavy", "1"], ["crane", "0"], ["yacht", "1"]];
    // (v253 review 2, after only) the starship, the helicopter, an airliner, the fighter, the cybertruck, the corvette
    if (tag === "after") for (const v of ["starship", "helicopter", "airlinerDelta", "fighter", "cybertruck", "corvette"]) STARTS.push([v, "0"], [v, "1"]);
    // a magnified look at the picture under (x, y): the camera's field narrowed onto what is there
    const zoom = (name, x, y) => page.evaluate(([x, y]) => {
      const rc = new THREE.Raycaster(); rc.setFromCamera(new THREE.Vector2(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1), camera);
      const hit = rc.intersectObjects(scene.children, true).find(h => h.object.visible);
      if (!hit) return false;
      const fov = camera.fov; camera.fov = 2.5; camera.updateProjectionMatrix(); camera.lookAt(hit.point);
      renderer.render(scene, camera); camera.fov = fov; camera.updateProjectionMatrix();
      return true;
    }, [x, y]).then(ok => ok && shot(name));
    for (const [v, d] of STARTS) {
      await menu(); await settle(2);
      await tap(`.vehCard[data-v="${v}"]`); await settle(1);
      if (await page.evaluate(() => !document.getElementById("screenDir").classList.contains("hiddenS"))) await tap(`#screenDir .dirCard[data-d="${d}"]`);
      if (await page.evaluate(() => !document.getElementById("screenDest").classList.contains("hiddenS"))) await tap('.destCard[data-dest="moon"]');
      const name = `start-${v}-${d === "1" ? "ca" : "ny"}`;
      await settle(2); await shot(name + "-first");
      await settle(58); await shot(name + "-1s");
      // the blue boards beside the motorway, magnified (an icon, never a letter): the sled's at (760, 272) landscape;
      // the car's, found on the picture by its colour
      if (tag === "after" && w === 1024 && v === "sled") await zoom("zoom-sled-board", 760, 272);
      if (tag === "after" && w === 1024 && v === "car") {
        const p = await page.evaluate(() => {
          const c = renderer.domElement, g = document.createElement("canvas"); g.width = c.width / 4; g.height = c.height / 4;
          const x = g.getContext("2d"); x.drawImage(c, 0, 0, g.width, g.height); const d = x.getImageData(0, 0, g.width, g.height).data;
          let best = null;
          for (let i = 0; i < d.length; i += 4) if (d[i] < 50 && d[i + 1] > 50 && d[i + 1] < 110 && d[i + 2] > 120 && (i / 4 / g.width) < g.height * 0.6) { best = i / 4; break; }
          return best === null ? null : { x: (best % g.width) * 4 * innerWidth / c.width, y: Math.floor(best / g.width) * 4 * innerHeight / c.height };
        });
        if (p) await zoom(`zoom-car-${d === "1" ? "ca" : "ny"}-board`, p.x, p.y);
      }
    }
    if (tag === "after") {
      // A RE-PICK: flying in the plane from New York, his menu, the plane's card, California's card
      await menu(); await settle(2); await tap('.vehCard[data-v="prop"]'); await settle(1); await tap('#screenDir .dirCard[data-d="0"]');
      await page.evaluate(() => { const L = window.__lp; L.api.setView(true); L.api.setThrottle(true); for (let i = 0; i < 60 * 30 && L.state.phase !== "AIRBORNE"; i++) { if (L.state.canRotate) L.api.setStick(0, 1); L.update(1 / 60); } for (let i = 0; i < 120; i++) L.update(1 / 60); L.api.clearStick(); });
      await settle(1); await shot("repick-flying");
      await page.evaluate(() => window.__lp.openPickerAnywhere()); await settle(1);
      await tap('.vehCard[data-v="prop"]'); await settle(1); await tap('#screenDir .dirCard[data-d="1"]');
      await page.evaluate(() => window.__lp.api.setThrottle(false));
      await settle(2); await shot("repick-first"); await settle(58); await shot("repick-1s");
      // A RELAUNCH: the car in California stored, the page's restore, then a tap on the lit card
      await page.evaluate(() => { const L = window.__lp; L.api.skipScreens(); localStorage.setItem("lp.vehicle", "car"); localStorage.setItem("lp.dir", "1"); localStorage.removeItem("lp.start"); L.lpRestoreChoice(); });
      await settle(2); await shot("relaunch-picker");
      await tap('.vehCard.sel'); await settle(1);
      if (await page.evaluate(() => !document.getElementById("screenDir").classList.contains("hiddenS"))) { await shot("relaunch-places"); await tap('#screenDir .dirCard.sel'); }
      await settle(2); await shot("relaunch-first"); await settle(58); await shot("relaunch-1s");
      await page.evaluate(() => window.__lp.api.skipScreens());
    }
    for (const v of LONDON) {
      await menu(); await settle(2);
      await tap(`.vehCard[data-v="${v}"]`); await settle(1);
      const card = await page.evaluate(() => !!document.querySelector('#screenDir .dirCard[data-place="ldn"]'));
      if (card) await tap('#screenDir .dirCard[data-place="ldn"]');
      else { await page.evaluate(() => { window.__lp.api.skipScreens(); window.__lp.ldGlobePick("ldn"); }); }
      await page.evaluate(() => { window.__lp.api.setView(true); });
      await settle(90);
      await shot("ldn-" + v);
    }
    console.log(vp, "errors:", JSON.stringify(errors.slice(0, 3)));
    await page.close();
  }
  await browser.close(); srv.close();
  console.log("renders in", out);
})();
