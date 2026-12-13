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
    for (const [v, d] of STARTS) {
      await menu(); await settle(2);
      await tap(`.vehCard[data-v="${v}"]`); await settle(1);
      if (await page.evaluate(() => !document.getElementById("screenDir").classList.contains("hiddenS"))) await tap(`#screenDir .dirCard[data-d="${d}"]`);
      if (await page.evaluate(() => !document.getElementById("screenDest").classList.contains("hiddenS"))) await tap('.destCard[data-dest="moon"]');
      const name = `start-${v}-${d === "1" ? "ca" : "ny"}`;
      await settle(2); await shot(name + "-first");
      await settle(58); await shot(name + "-1s");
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
