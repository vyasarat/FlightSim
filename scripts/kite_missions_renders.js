"use strict";
// Captain Kite's cat on the roof and his runaway balloon (v293) as he sees them, at both iPad shapes, played by a real finger.
//   node scripts/kite_missions_renders.js [outDir] [--key=cat|balloon] [--set=0|1|2] [--only=<parts of shots' names, with commas>] [--vp=1024x768]
// Each says what it costs: "draws 640 own 9" -- the whole picture with the still things merged as they are in his game (perf.js merges them only after 90 frames
// drawn, so this draws those first: counted without that, a view over the city is about 200 too many), and what is the mission's own. Over `MANY`: whose the most are.
const path = require("path"), fs = require("fs");
const { launch, openGame, serve } = require("./art_rig.js"), { fakeTouchInstall } = require("./noisy_drive.js");
const { heliRescueInstall } = require("./heli_rescue_play.js"), { kiteRobbersInstall } = require("./kite_robbers_play.js"), { kiteMissionsInstall } = require("./kite_missions_play.js");
require("./testlock.js").acquire("kite_missions_renders");
const arg = (n, d) => (process.argv.find(a => a.startsWith(`--${n}=`)) || `--${n}=${d}`).slice(n.length + 3);
const out = process.argv[2] && !process.argv[2].startsWith("--") ? process.argv[2] : path.join(__dirname, "..", "evidence", "v293"), only = arg("only", "").split(",").filter(Boolean), keys = arg("key", "cat,balloon").split(","), sets = arg("set", "0,1,2").split(",").map(Number), vps = arg("vp", "1024x768,820x1180").split(",").map(v => v.split("x").map(Number));
const MANY = 450;
// each: the row and phase it is taken in, and s after that began
const SHOTS = {
  cat: [["01-call", "find", "call", 2.2], ["02-find", "find", "do", 2.5], ["03-find-near", "find", "near", 104], ["04-surprise", "wake|birds|hello", "on", 0.6], ["05-surprise-pay", "wake|birds|hello", "pay", 1.0], ["06-after", "after", "do", 0.8], ["07-climb", "climb", "on", 0.6], ["08-climb-pay", "climb", "pay", 1.3],
    ["09-carry", "carry", "do", 1.6], ["10-carry-near", "carry", "near", 95], ["11-give", "give", "on", 0.6], ["12-give-pay", "give", "pay", 1.6], ["13-party", "party", "on", 1.6], ["14-ending", "party", "pay", 3.0], ["15-ending-late", "party", "pay", 6.5], ["16-radio", "party", "free", 0.8]],
  balloon: [["01-call", "find", "call", 2.2], ["02-find", "find", "do", 1.0], ["03-catch", "catch", "do", 0.25], ["04-catch-near", "catch", "near", 50], ["05-caught", "catch", "pay", 0.9], ["05b-zoom", "catch", "pay", 1.4], ["06-zoom", "catch", "pay", 2.2], ["06b-zoom", "catch", "pay", 3.1], ["07-surprise", "again|duck|lift", "any", 0.7], ["08-surprise-pay", "again|duck|lift", "pay", 0.7], ["08b-surprise-late", "duck|lift", "pay", 2.4],
    ["09-tow", "tow", "do", 1.8], ["10-tow-near", "tow", "near", 95], ["11-tie", "tie", "on", 0.6], ["12-pump", "pump", "on", 0.6], ["13-pump-pay", "pump", "pay", 1.4], ["14-party", "party", "on", 1.6], ["15-ending", "party", "pay", 3.0], ["16-ending-late", "party", "pay", 6.3], ["17-radio", "party", "free", 0.8]],
};
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const port = 8249, srv = serve(path.join(__dirname, ".."), port), b = await launch(process.env.GL || "metal"), errors = [];
  for (const [W, H] of vps) {
    const p = await openGame(b, port, { width: W, height: H, errors });
    for (const f of [fakeTouchInstall, heliRescueInstall, kiteRobbersInstall, kiteMissionsInstall]) await p.evaluate(f);
    // (as in his game after two seconds of it: a still thing is merged once it has been seen to stand still for 90 frames drawn)
    await p.evaluate(() => { __HR.start(); __HR.step(30); __lp.noRender = false; window.__paint(); PERF.flush(); for (let i = 0; i < TUNE.perf.stableFrames + 5; i++) { __HR.step(1); window.__paint(); } PERF.flush(); __lp.noRender = true; });
    for (const key of keys) for (const n of sets) {
      const name0 = `${key}${n + 1}`; if (only.length && !SHOTS[key].some(s => only.some(o => `${name0}-${s[0]}`.includes(o)))) continue;
      const parts = await p.evaluate(([key, n]) => { __lp.noRender = true; window.__km = null; __HR.start(); __HR.step(60); const q = __HR.sets(key)[n]; __HR.mission(key, q); return q; }, [key, n]); console.log(name0, JSON.stringify(parts));
      for (const [name, row, ph, at] of SHOTS[key]) {
        const ok = await p.evaluate(([row, ph, at]) => {
          const H = __HR, S = __lp.state, G = window.__km || (window.__km = { key: "", t: 0 }), t0 = S.gameT, L = row.split("|"); if (!rsq.m || !rsq.m.k.rows.some(q => L.includes(q.key))) return null;
          while (rsq.m && S.gameT - t0 < 90) {
            const m = rsq.m, k = m.k, here = L.includes(H.row()), key = H.row() + (m.call ? "call" : m.on && k.phase === "do" && rsq.camU >= 1 ? "on" : k.phase); if (key !== G.key) { G.key = key; G.t = S.gameT; }
            if (!here && k.rows.findIndex(q => L.includes(q.key)) < k.i) return false;
            if (ph === "do" && here && !m.call && k.phase !== "do") return false;   // (over sooner than that: missed, and what follows it is not)
            if (ph === "near") { if (here && k.phase === "do" && !m.call && krFar(m.def.kite.ring(m)) < at) return true; if (here && k.phase !== "do") return false; }
            else if (here && (ph === "any" ? !/pay$/.test(key) : key === H.row() + ph) && S.gameT - G.t >= at) return true;
            if (ph === "free" && here && k.phase === "pay") {   // (a finger, and Kite is his again: the radio button is there)
              if (rsqOver(m)) { H.step(1); if (S.gameT - G.f >= at) return true; } else { if (!H.held) { H.down(innerWidth * 0.3, innerHeight * 0.55); H.held = true; } H.step(1); if (rsqOver(m)) { H.lift(); G.f = S.gameT; } }
            } else if (m.call && ph === "call") H.step(1); else if (here && (ph === "on" || ph === "any") && m.on) H.step(1); else H.point();
          }
          return false;
        }, [row, ph, at]);
        if (ok === null) continue; const nm = `${name0}-${name}`; if (!ok) { console.log("MISSED", nm, W); continue; } if (only.length && !only.some(o => nm.includes(o))) continue;
        const q = await p.evaluate((MANY) => { __lp.noRender = false; window.__paint(); PERF.flush(); window.__paint(); const c = __lp.renderer.info.render.calls, on = km.all.filter(o => o.visible); for (const o of on) scene.remove(o); window.__paint(); const own = c - __lp.renderer.info.render.calls; for (const o of on) scene.add(o); window.__paint(); __lp.noRender = true;
          let why = ""; if (c > MANY) { const F = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)), n = {}; scene.traverseVisible(o => { if (!(o.isMesh || o.isPoints || o.isLine || o.isSprite) || !o.layers.test(camera.layers) || PERF.hidden(o) || (o.isInstancedMesh && !o.count)) return; if (o.frustumCulled && !(o.isSprite ? F.intersectsSprite(o) : F.intersectsObject(o))) return; let t = o; while (t.parent && t.parent !== scene) t = t.parent; const k = t.name || t.userData.name || `${t.type}@${Math.round(t.position.x)},${Math.round(t.position.z)}`; n[k] = (n[k] || 0) + 1; }); why = " most: " + Object.entries(n).sort((a, b) => b[1] - a[1]).slice(0, 9).map(q => q.join(" ")).join(", "); }
          return c + " own " + own + why; }, MANY); await p.screenshot({ path: path.join(out, `${nm}-${W}x${H}.jpg`), type: "jpeg", quality: 84 }); console.log(nm, W + "x" + H, "draws", q);
      }
    }
    await p.close();
  }
  console.log("errors", errors.slice(0, 5)); await b.close(); srv.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
