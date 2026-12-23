"use strict";
// CAPTAIN KITE (v276), for the review: the card, one whole swing, the letting-go, a catch low over the street, the landing
// and the hop, a tight street, him close up. node scripts/hero_renders.js <out dir>   (1024x768 and 820x1180)
const path = require("path"), fs = require("fs");
const { launch, openGame, serve } = require("./art_rig.js");
require("./testlock.js").acquire("hero_renders");
const OUT = process.argv[2] || path.join(__dirname, "..", "evidence", "v276"), ROOT = path.join(__dirname, "..");
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = serve(ROOT, 8236), b = await launch("metal"); let worst = 0;
  for (const [W, H] of [[1024, 768], [820, 1180]]) {
    const errors = [], p = await openGame(b, 8236, { width: W, height: H, errors });
    const shot = async (n) => { worst = Math.max(worst, await p.evaluate(() => { window.__paint(); return window.__lp.renderer.info.render.calls; })); await p.screenshot({ path: path.join(OUT, `${n}-${W}x${H}.jpg`), type: "jpeg", quality: 88 }); };
    const go = (n, t) => p.evaluate(([n, t]) => { const L = window.__lp; for (let i = 0; i < n; i++) { if (t) L.api.setTouch(t[0], t[1]); else L.api.clearStick(); L.update(1 / 60); } return [L.he.mode, L.he.x | 0, L.he.y | 0, L.he.z | 0].join(" "); }, [n, t]);
    const until = (max, t, cond) => p.evaluate(([max, t, cond]) => { const L = window.__lp, he = L.he, f = new Function("he", "L", "return " + cond); for (let i = 0; i < max; i++) { if (t) L.api.setTouch(t[0], t[1]); else L.api.clearStick(); L.update(1 / 60); if (f(he, L)) return i; } return -1; }, [max, t, cond]);
    const start = () => p.evaluate(() => { const L = window.__lp; L.api.clearStick(); L.api.setVehicle("hero"); L.api.spawnAt(0, 0); L.api.skipScreens(); for (let i = 0; i < 40; i++) L.update(1 / 60); });
    await p.evaluate(() => { const e = document.getElementById("screenVehicle"); e.classList.remove("hiddenS"); const c = e.querySelector('[data-v="hero"]'); c.scrollIntoView({ block: "center" }); });
    await p.waitForTimeout(400); await p.screenshot({ path: path.join(OUT, `1-card-${W}x${H}.jpg`), type: "jpeg", quality: 88 });
    await start(); await shot("2-standing");
    await go(60, [0, 0]); for (let i = 0; i < 8; i++) { await go(32, [0, 0]); await shot("3-swing-" + (i + 1)); }
    await start(); await until(900, [0, 0], 'he.mode === "swing" && he.phi > 0.5 && he.swings > 0'); for (let i = 0; i < 4; i++) { await go(i ? 14 : 4, null); await shot("4-letgo-" + (i + 1)); }
    await start(); await until(1800, [0, -0.8], 'he.mode === "swing" && Math.abs(he.phi) < 0.1 && he.y - L.heGround(he.x, he.z) < 24'); await shot("5-low-over-the-street-1"); await go(25, [0, -0.8]); await shot("5-low-over-the-street-2");
    await start(); await go(400, [0.1, 0]); for (let k = 0; k < 9; k++) { const n = await until(3600, null, 'he.mode === "leg" && he.leg.to.street && he.leg.t > he.leg.T * 0.6'); if (n >= 0) break; await go(300, [0.3, 0]); }
    await shot("6-pavement-1"); await until(400, null, 'he.mode === "stand"'); await go(6, null); await shot("6-pavement-2"); await until(400, null, 'he.mode !== "stand"'); await go(18, null); await shot("6-pavement-3"); await until(900, null, 'he.mode === "stand" && !he.street'); await go(50, null); await shot("6-pavement-4-roof");
    await start(); for (const [i, t] of [[1, [-0.6, -0.3]], [2, [-0.6, -0.3]], [3, [0.6, -0.5]], [4, [0.6, -0.5]]]) { await go(150, t); await shot("7-tight-" + i); }
    // the frames the review asked for: a corner between him and the camera; a wall; the edge of town; the bottom of an arc, 0.1 s apart
    await start(); await until(5400, [0.55, -0.5], 'he.cam.elev > 0.3 && he.mode !== "stand" && he.swings > 1'); await shot("9-corner-1"); await go(8, [0.55, -0.5]); await shot("9-corner-2");
    await start(); await p.evaluate(() => { const L = window.__lp, he = L.he, q = he.grid.perches.find(q => q.y > 60 && q.y < 100 && !L.heHit(q.x + q.nx * 12, q.y - 26, q.z + q.nz * 12, 6)); he.x = q.x + q.nx * 12; he.y = q.y - 26; he.z = q.z + q.nz * 12; he.psi = he.want = he.psiT = Math.atan2(q.nx, q.nz); he.s = 22; he.phi = 0; he.mode = "fly"; he.held = he.wasHeld = true; he.cam = null; for (let i = 0; i < 60 && he.mode !== "wall"; i++) { he.planT = 99; L.api.setTouch(0, 0); L.update(1 / 60); } });
    await shot("9-wall-1"); await go(12, [0, 0]); await shot("9-wall-2"); await go(9, [0.8, 0]); await shot("9-wall-3-pushed-off"); await go(20, [0.8, 0]); await shot("9-wall-4");
    await start(); await until(5400, [0.98, 0], 'he.mode === "swing" && he.line.k >= 1 && Math.min(he.x + 961, -77 - he.x, he.z - 3746, 4489 - he.z) < 75'); await shot("9-edge-1"); await go(40, [0.98, 0]); await shot("9-edge-2");
    await start(); await until(1800, [0, 0], 'he.mode === "swing" && he.phi > -0.16 && he.phi < 0 && he.swings > 1'); for (let i = 1; i <= 3; i++) { await shot("9-bottom-" + i); await go(6, [0, 0]); }
    await start(); await p.evaluate(() => { const L = window.__lp, he = L.he, c = L.camera; window.__paint(); c.position.set(he.x - Math.sin(he.psi + 0.5) * 5, he.y + 1.2, he.z - Math.cos(he.psi + 0.5) * 5); c.lookAt(he.x, he.y + 0.3, he.z); c.fov = 45; c.updateProjectionMatrix(); L.renderer.render(L.scene, c); });
    await p.screenshot({ path: path.join(OUT, `8-front-${W}x${H}.jpg`), type: "jpeg", quality: 90 });
    console.log(W, "errors", errors.length, errors.slice(0, 3), "most draws", worst);
    await p.close();
  }
  await b.close(); srv.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
