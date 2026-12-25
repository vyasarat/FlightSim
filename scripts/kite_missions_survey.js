"use strict";
// Finds the places of Captain Kite's cat and balloon (v290) in the city as it is drawn: TUNE.rescue.cat.spots and TUNE.rescue.kiteMore.homes.
//   node scripts/kite_missions_survey.js [roofs|homes]
// A roof: room for what she sits on and for Kite beside it, nothing of the roof's own there, a clear picture, ways on to it from the air, and the next
// roof for her box the same. A home: room on the pavement for the whole ending, both its pictures clear at both iPad shapes, ways down to it.
const { launch, openGame, serve } = require("./art_rig.js"), path = require("path"), { fakeTouchInstall } = require("./noisy_drive.js");
const { heliRescueInstall } = require("./heli_rescue_play.js"), { kiteRobbersInstall } = require("./kite_robbers_play.js"), { kiteMissionsInstall } = require("./kite_missions_play.js");
require("./testlock.js").acquire("kite_missions_survey");
const what = process.argv[2] || "roofs";
(async () => {
  const port = 8251, srv = serve(path.join(__dirname, ".."), port), b = await launch(process.env.GL || "metal"), errors = [], p = await openGame(b, port, { width: 1024, height: 768, errors });
  for (const f of [fakeTouchInstall, heliRescueInstall, kiteRobbersInstall, kiteMissionsInstall]) await p.evaluate(f);
  await p.evaluate(() => { __lp.noRender = true; __HR.start(); __HR.step(180); kmBuild(true); });
  await p.evaluate(() => {
    // how many of 12 ways round there is a clear leg on to this perch, from `r` m off and so far up
    window.__ways = (pp, r, ups) => { const s = { x: he.x, y: he.y, z: he.z, vx: he.vx, vy: he.vy, vz: he.vz }; let n = 0; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; for (const up of ups) { he.x = pp.x + Math.cos(a) * r; he.z = pp.z + Math.sin(a) * r; he.y = pp.y + up; he.vx = -Math.cos(a) * 18; he.vz = -Math.sin(a) * 18; he.vy = 0; if (!heBlocked(he.x, he.y, he.z, 2) && krLeg(false, pp)) { n++; break; } } } Object.assign(he, s); return n; };
  });
  if (what === "roofs") {
    const R = await p.evaluate(() => {
      const c = cities.ny, D = c.data, out = [], own = (x, z, y) => { const L = []; for (let i = 0; i < D.buildings.length; i++) { const q = D.buildings[i], t = D.types[q[0]].tiers[0], w = Math.max(t[2], t[3]) + 1; if (Math.abs(x - q[1]) < w && Math.abs(z - q[2]) < w) L.push(...heRoofThings(c, i, y)); } return L; };
      const free = (L, x, z, r, y) => { for (let k = 0; k < L.length; k += 6) if (L[k + 3] > y + 0.35 && L[k + 2] < y + 9 && x + r > L[k] && x - r < L[k + 1] && z + r > L[k + 4] && z - r < L[k + 5]) return false; return true; };
      const inB = (b, x, z, m) => Math.abs(x - b.x) < b.hw - m && Math.abs(z - b.z) < b.hd - m;
      const G = he.grid.boxes.filter(b => !b.o3 && !b.cap && !b.ramp && b.hw >= 6 && b.hd >= 6 && b.x > -905 && b.x < -135 && b.z > 3800 && b.z < 4435 && b.y1 - heGround(b.x, b.z) > 40 && b.y1 - heGround(b.x, b.z) < 130);
      const find = (b, rP, dist, step, seat, tall) => {
        const y = b.y1, got = [], L = own(b.x, b.z, y);
        for (let x = b.x - b.hw + rP + 0.6; x <= b.x + b.hw - rP - 0.6; x += step) for (let z = b.z - b.hd + rP + 0.6; z <= b.z + b.hd - rP - 0.6; z += step) {
          if (!free(L, x, z, rP, y) || heBlocked(x, y + rP + 0.4, z, rP)) continue;
          for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, kx = x + Math.cos(a) * dist, kz = z + Math.sin(a) * dist; if (!inB(b, kx, kz, 1.3) || !free(L, kx, kz, 1.2, y) || heBlocked(kx, y + 1.9, kz, 1.6)) continue;
            const pp = kmPerch(kx, y, kz, x, z), her = { x, y: y + seat, z }, top = her.y + tall, pts = [[kx, y, kz], [kx, y + 4, kz], [x, y, z], [x, top, z], [kx + 0.3 * (kx - x), y, kz + 0.3 * (kz - z)]].map(q => new THREE.Vector3(...q)), A = Math.atan2(x - kx, z - kz), ways = KC.ways.flatMap(w => KC.down.map(d => [Math.sin(A + w), -d, Math.cos(A + w)]));
            const S = kmView(pts, ways, [{ x: kx, y: pp.y + 0.4, z: kz }, { x, y: her.y + 2, z }, { x, y: y + 0.8, z }], y); if (S.shut > 0) continue;
            const n = __ways(pp, 55, [12, 2, 25]); if (n < 4) continue; got.push({ x: +x.toFixed(1), y: +y.toFixed(2), z: +z.toFixed(1), kx: +kx.toFixed(1), kz: +kz.toFixed(1), n }); break; }
        }
        got.sort((q, w) => w.n - q.n); return got.slice(0, 2);
      };
      const big = [], small = []; for (const b of G) { big.push(...find(b, 4.1, 6.6, 3, 3, 4)); small.push(...find(b, 2.1, 4.8, 3, 0.3, 4)); }
      for (const q of big) { let best = null; for (const w of small) { const d = Math.hypot(w.x - q.x, w.z - q.z); if (d < 28 || d > 75 || Math.abs(w.y - q.y) > 24) continue; const a = kmPerch(q.kx, q.y, q.kz, w.x, w.z), u = heClearTo(a.x, a.y + 4, a.z, w.x, w.y + 3, w.z, 0.5), s = (u >= 1 ? 0 : 60) + d + Math.abs(w.y - q.y) * 1.5 - w.n * 2; if (u < 0.97) continue; if (!best || s < best.s) best = { w, s, d }; } if (best) out.push([q.x, q.y, q.z, q.kx, q.kz, best.w.x, best.w.y, best.w.z, best.w.kx, best.w.kz, q.n, best.w.n, +best.d.toFixed(0)]); }
      return { boxes: G.length, big: big.length, small: small.length, out };
    });
    console.log("roofs", R.boxes, "with room", R.big, "for a box", R.small, "pairs", R.out.length);
    // the same pictures upright, and nothing of the roofs' own; then five for each thing she sits on, so that from anywhere one is about `start` m away
    await p.setViewportSize({ width: 820, height: 1180 }); await p.evaluate(() => { window.dispatchEvent(new Event("resize")); __HR.step(30); });
    const L = await p.evaluate((L) => L.filter(q => [[...q.slice(0, 5), 4.2, 7.1], [...q.slice(5, 10), 2.2, 4.4]].every(([x, y, z, kx, kz, r, top]) => {
      if (heBlocked(x, y + r + 0.4, z, r * 0.8) || heRoofClear({ x, y: y + HE.height / 2, z }, kx, y + 1, kz) !== true || Math.abs(heTop(x, z) - HE.grid.over - y) > 0.6) return false;
      const pts = [[kx, y, kz], [kx, y + 4, kz], [x, y, z], [x, y + top, z], [kx + 0.3 * (kx - x), y, kz + 0.3 * (kz - z)]].map(q => new THREE.Vector3(...q)), A = Math.atan2(x - kx, z - kz), ways = KC.ways.flatMap(w => KC.down.map(d => [Math.sin(A + w), -d, Math.cos(A + w)])); return kmView(pts, ways, [{ x: kx, y: y + 2, z: kz }, { x, y: y + 2, z }, { x, y: y + top - 1, z }], y).shut === 0;
    })), R.out); console.log("both ways", L.length);
    const S0 = [-226, 4196], from = Array(12).fill(S0); for (let x = -880; x <= -140; x += 90) for (let z = 3810; z <= 4430; z += 90) from.push([x, z]);
    const kmFar = (d, s) => d < s ? (s - d) * 2 : d - s, used = [], miss = (S) => from.reduce((t, f) => t + Math.pow(Math.min(400, ...S.map(q => kmFar(Math.hypot(q[0] - f[0], q[2] - f[1]), 170))), 1.5), 0), spots = { tower: [], garden: [], washing: [] };
    for (let i = 0; i < 5; i++) for (const w in spots) { const C = L.filter(q => !used.some(u => Math.hypot(u[0] - q[0], u[2] - q[2]) < 40)); if (!C.length) break; const q = C.reduce((a, b) => miss([...spots[w], b]) < miss([...spots[w], a]) ? b : a); spots[w].push(q); used.push(q); }
    for (const w in spots) console.log(w + ": " + JSON.stringify(spots[w].map(q => q.slice(0, 10))) + ",   from the start " + spots[w].map(q => Math.hypot(q[0] - S0[0], q[2] - S0[1]) | 0));
  } else {
    const at = async () => p.evaluate((cand) => {
      const out = [], L = cand || []; if (!cand) for (let x = -900; x <= -140; x += 4) for (let z = 3800; z <= 4435; z += 4) for (const f of [[1, 0], [-1, 0], [0, 1], [0, -1]]) L.push([x, z, ...f]);
      for (const [x, z, fx, fz] of L) {
        const h = { x, z, fx, fz, y: krFeet(x, z) }; let ok = terrainEff(x, z) > seaLevelAt(x, z) + 1; for (let s = -11; s <= 9 && ok; s += 2) for (let o = -9; o <= 4 && ok; o += 2) { const q = kmAt(h, s, o); if (heBlocked(q.x, q.y + 3, q.z, 1.6) || Math.abs(q.y - h.y) > 0.6) ok = false; } if (!ok) continue;
        // (nobody waits in the road: the ground under him and the big thing is pavement)
        const road = (q) => { const X = [-940, -832, -724, -616, -508, -400, -292, -184].some(a => Math.abs(q.x - a) < 7.5), Z = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].some(n => Math.abs(q.z - 3767 - n * 66) < 5); return X || Z; }; let r = 0, deep = 7; for (let s = -13; s <= 11; s += 2) for (let o = -7; o <= 7; o += 2) if (road(kmAt(h, s, o))) r++; if (r) continue; while (deep < 40 && ![-9, -5, -1, 3, 7].some(s => road(kmAt(h, s, deep + 1)))) deep++;   // (how far before them it is still pavement: a car there would pass before the picture)
        const a = kmHomeShot(h, KM.near[0], KM.near[1], 5.6, KM.look.near), e = kmHomeShot(h, KM.wide[0], KM.wide[1], KB.top, KM.look.end); if (a.shut || e.shut) continue;
        const n = __ways(kmHomePerch(h), 58, [30, 18, 45]); if (n < 3) continue; out.push([x, z, fx, fz, n, deep]);
      } return out;
    }, at.cand);
    at.cand = await at(); console.log("wide", at.cand.length); await p.setViewportSize({ width: 820, height: 1180 }); await p.evaluate(() => { window.dispatchEvent(new Event("resize")); __HR.step(30); }); const R = await at(); console.log("both", R.length);
    const seen = {}; for (const q of R.sort((a, b) => b[5] * 1.5 + b[4] - a[5] * 1.5 - a[4])) { const k = Math.floor((q[0] + 940) / 108) + "," + Math.floor((q[1] - 3767) / 66); (seen[k] = seen[k] || []).push(q); } for (const k in seen) console.log(k, seen[k].length, JSON.stringify(seen[k].slice(0, 5)));
  }
  console.log("errors", errors.slice(0, 5)); await b.close(); srv.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
