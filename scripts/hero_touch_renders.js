"use strict";
// CAPTAIN KITE GOES WHERE HE IS TOUCHED (v286), for the review: the ring on the roof touched, on the way, round a tower, coming in,
// landed; let go in the air; the street; a wall. node scripts/hero_touch_renders.js <out dir>   (1024x768 and 820x1180)
const path = require("path"), fs = require("fs");
const { launch, openGame, serve } = require("./art_rig.js"), { ROOFS, heroRoofsInstall } = require("./hero_roofs.js");
require("./testlock.js").acquire("hero_touch_renders");
const OUT = process.argv[2] || path.join(__dirname, "..", "evidence", "v286", "touch");
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); const srv = serve(path.join(__dirname, ".."), 8236), b = await launch("metal"), errors = []; let worst = 0;
  for (const [W, H] of [[1024, 768], [820, 1180]]) {
    const p = await openGame(b, 8236, { width: W, height: H, errors });
    const shot = async (n) => { worst = Math.max(worst, await p.evaluate(() => { window.__paint(); return window.__lp.renderer.info.render.calls; })); await p.screenshot({ path: path.join(OUT, `${n}-${W}x${H}.jpg`), type: "jpeg", quality: 85 }); };
    await p.evaluate(heroRoofsInstall);
    await p.evaluate(() => { const L = window.__lp; rsq.off = true; L.api.setVehicle("hero"); L.api.spawnAt(0, 0); L.api.skipScreens(); for (let i = 0; i < 40; i++) L.update(1 / 60);
      window.__go = (n, w, until) => { const f = until && new Function("he", "return " + until); let i = 0; for (; i < n; i++) { if (w) L.api.setTouch(w[0], w[1]); else L.api.clearStick(); L.update(1 / 60); if (f && f(L.he)) break; } const g = L.he.goal; return [L.he.mode, i, L.he.x | 0, L.he.y | 0, L.he.z | 0, g ? "to " + [g.x | 0, g.y | 0, g.z | 0, g.done] : "-"].join(" "); }; });
    const go = (n, w, u) => p.evaluate(([n, w, u]) => window.__go(n, w, u), [n, w, u]);
    const put = (q) => p.evaluate(q => { __TR.put(q); const a = __TR.at({ x: q[5], y: q[6], z: q[7] }); return [a.x, a.y]; }, q);
    for (const [k, i] of [["a", 1], ["b", 4], ["c", 6], ["d", 9]]) {
      const q = ROOFS[i], w = await put(q), left = `Math.hypot(he.x-(${q[5]}),he.z-(${q[7]}))`;
      await go(8, w); await shot(`1${k}-touched`); await go(1500, w, `${left} < ${(0.6 * Math.hypot(q[5] - q[0], q[7] - q[2])).toFixed(0)}`); await shot(`2${k}-on-the-way`);
      await go(1500, w, `${left} < 45`); await shot(`3${k}-coming-in`); await go(1500, w, "he.mode==='stand'"); await go(20, w); await shot(`4${k}-landed`); await go(60, null); await shot(`5${k}-standing`);
    }
    let w = await put(ROOFS[8]); await go(170, w); await go(3, null); console.log(await go(1, null)); await shot("6-let-go-1"); await go(40, null); await shot("6-let-go-2"); await go(600, null, "he.mode==='stand'"); await go(30, null); await shot("6-let-go-3");
    // the street, a wall: the first of either his eye meets, from a roof
    for (const [n, want] of [["7-street", "R.ground&&R.t>60&&R.t<160"], ["8-wall", "R.b&&!R.up&&R.t>50&&R.t<140"]]) {
      await put(ROOFS[2]); w = await p.evaluate(want => { const f = new Function("R", "return " + want); for (let y = -0.1; y > -0.9; y -= 0.05) for (const x of [0, 0.2, -0.2, 0.4, -0.4]) { const R = heRayAt(x, y); if (f(R)) return [x, y]; } return null; }, want);
      if (!w) { console.log(n, "none"); continue; } await go(10, w); await shot(n + "-1"); await go(50, w); await shot(n + "-2"); await go(900, w, "he.mode==='stand'"); await go(30, w); await shot(n + "-3");
    }
    console.log(W, "errors", errors.length, errors.slice(0, 3), "most draws", worst); await p.close();
  }
  await b.close(); srv.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
