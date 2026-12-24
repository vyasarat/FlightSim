"use strict";
// Captain Kite's robbers (v283) as he sees them, at both iPad shapes, played by a real finger.
//   node scripts/kite_robbers_renders.js [outDir] [--only=<substring of a shot's name>]
const path = require("path"), fs = require("fs");
const { launch, openGame, serve } = require("./art_rig.js"), { fakeTouchInstall } = require("./noisy_drive.js");
const { heliRescueInstall } = require("./heli_rescue_play.js"), { kiteRobbersInstall } = require("./kite_robbers_play.js");
require("./testlock.js").acquire("kite_robbers_renders");
const out = process.argv[2] && !process.argv[2].startsWith("--") ? process.argv[2] : path.join(__dirname, "..", "evidence", "v283"), only = (process.argv.find(a => a.startsWith("--only=")) || "").slice(7);
// each: the row and phase it is taken in, and s after that began
// --parts=loot,nick,paul: another mission (the default: the cake, tiptoeing, marching)
const PP = (process.argv.find(a => a.startsWith("--parts=")) || "--parts=cake,tiptoe,march").slice(8).split(","), PARTS = { loot: PP[0], nick: PP[1], paul: PP[2] };
const SHOTS = [["01-call", "find1", "call", 2.2], ["02-find", "find1", "do", 3.5], ["03-roof-chase", "wrap1", "do", 1.6], ["04-roof-chase-near", "wrap1", "do", 4.4], ["05-wrap-line", "wrap1", "pay", 0.55], ["06-wrap", "wrap1", "pay", 1.2], ["07-parcel-up", "wrap1", "pay", 2.1],
  ["08-parcel-flying", "take1", "do", 1.5], ["09-chute-ring", "drop1", "on", 0.4], ["10-chute", "drop1", "pay", 1.2], ["11-ducks", "drop1", "pay", 3.4], ["12-jail", "drop1", "pay", 5.6], ["13-find-two", "find2", "do", 1.2], ["14b-street-chase-near", "wrap2", "near", 0], ["14-street-chase", "wrap2", "do", 2.6], ["14c-street-chase-late", "wrap2", "do", 4.8], ["15-street-wrap", "wrap2", "pay", 1.2],
  ["16-parcel-two", "take2", "do", 0.8], ["17-chute-two", "drop2", "pay", 1.3], ["17b-jail-two", "drop2", "pay", 5.6], ["18-loot", "home", "on", 0.5], ["18b-loot-ring", "home", "on", 1.8], ["19-ending", "home", "pay", 2.4], ["20-ending-late", "home", "pay", 5.9]];
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const port = 8247, srv = serve(path.join(__dirname, ".."), port), b = await launch(process.env.GL || "metal"), errors = [];
  for (const [W, H] of [[1024, 768], [820, 1180]]) {
    const p = await openGame(b, port, { width: W, height: H, errors });
    await p.evaluate(fakeTouchInstall); await p.evaluate(heliRescueInstall); await p.evaluate(kiteRobbersInstall);
    await p.evaluate(() => { __lp.noRender = true; __HR.start(); });
    const snap = async (name) => { if (only && !name.includes(only)) return; const q = await p.evaluate(() => { __lp.noRender = false; window.__paint(); const c = __lp.renderer.info.render.calls; __lp.noRender = true; return c; }); await p.screenshot({ path: path.join(out, `${name}-${W}x${H}.jpg`), type: "jpeg", quality: 84 }); console.log(name, W + "x" + H, "draws", q); };
    await p.evaluate((parts) => { __HR.call(parts); }, PARTS);
    for (const [name, row, ph, at] of SHOTS) {
      const ok = await p.evaluate(([row, ph, at]) => {
        const H = __HR, S = __lp.state, G = window.__kr || (window.__kr = { key: "", t: 0 }), t0 = S.gameT;
        while (rsq.m && S.gameT - t0 < 90) {
          const m = rsq.m, k = m.k, key = H.row() + (m.call ? "call" : m.on && k.phase === "do" && rsq.camU >= 1 ? "on" : k.phase); if (key !== G.key) { G.key = key; G.t = S.gameT; }
          if (ph === "near") {   // (he is running, close by and well inside the picture)
            if (H.row() !== row) { if (k.rows.findIndex(q => q.key === row) < k.i) return false; H.point(); continue; }
            if (k.phase !== "do") return false;
            const w = krWho(m), q = krMid(w, new THREE.Vector3()); camera.updateMatrixWorld(); const d = krFar(q), seen = krSeen(q); q.project(camera);
            if (w.st === "run" && d < 95 && seen && q.z < 1 && Math.abs(q.x) < 0.8 && Math.abs(q.y) < 0.8) return true;
          }
          if (key === row + ph && S.gameT - G.t >= at) return true;
          if (m.call && ph === "call") H.step(1);
          else if (ph === "on" && m.on) H.step(1);                                  // (the ring, before he taps it)
          else H.point();
        }
        return false;
      }, [row, ph, at]);
      if (!ok) { console.log("MISSED", name, W); continue; }
      await snap(name);
    }
    // the station, from far off and from the street, with no mission on
    await p.evaluate(() => { __HR.start(); rsq.off = true; __HR.step(30); }); await snap("21-station-from-his-start");
    await p.close();
  }
  console.log("errors", errors.slice(0, 5)); await b.close(); srv.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
