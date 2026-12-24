"use strict";
// CAPTAIN KITE'S ROBBERS (v283, rescuekit.js + kiterobbers.js), played by a real finger on the iPad both ways.
//   KR1  the call comes by itself; ignored it goes quiet and leaves nothing; swung away from, it ends
//   KR2  the whole mission with the finger just held on the ring: nine steps in order, no bang, both behind bars, brisk; the
//        yellow arrow and the ring on the glass, clear of every button, all the way; the robber in the picture as he is wound; zero text
//   KR3  no skill: a finger held to one side, and a scribble, once he has set out: the robber tires and is caught
//   KR4  hands off after joining: the help plays it to its end
//   KR5  every way out at every step (the cards, another vehicle, swung away): nothing left of it
//   KR6  the parts: never the same twice running, every one of them comes, every one has its lines and its route
//   KR7  the routes clear of every solid and of the roofs' own boxes; robbers are no solid; the station is in no registry
//   KR8  with no mission on nothing here touches his swinging
//   KR11 (v286) the bathtub: over four minutes of traffic, no place of its way at any moment is in a car; chased by a finger it is
//        seen, hops the crossings, loses a wheel by itself, he is wrapped out of it or beside it, and it is put away
//   KR10 (v286) the robbers are seen running, whole and with nothing before them, the ring is not on Kite, the ways to the roof are clear, the whoops counted
const { fakeTouchInstall } = require("./noisy_drive.js"), { heliRescueInstall } = require("./heli_rescue_play.js"), { kiteRobbersInstall } = require("./kite_robbers_play.js");
const { fastSkip } = require("./harness_tiers.js");
const STEPS = ["find1", "wrap1", "take1", "drop1", "find2", "wrap2", "take2", "drop2", "home"];
const PARTS = [{ loot: "cake", nick: "tiptoe", paul: "march" }, { loot: "trumpet", nick: "hop", paul: "roll" }, { loot: "teddy", nick: "twirl", paul: "skip" }];
module.exports = async function kiteRobbersChecks({ newPage, check, beat }) {
  for (const [W, HH] of [[1024, 768], [820, 1180]]) {
    const at = `${W}x${HH}`, land = W > HH, { page, ctx, errors } = await newPage(W, HH);
    await page.evaluate(fakeTouchInstall); await page.evaluate(heliRescueInstall); await page.evaluate(kiteRobbersInstall); await page.evaluate(() => { __lp.noRender = true; });
    const lean = !land && fastSkip("kite_robbers_checks", "KR3 to KR8 in portrait", "nothing in them depends on the screen's shape, and landscape asks them all");
    const want = (n) => !(lean && n >= 3) && (!process.env.KR_ONLY || process.env.KR_ONLY.split(",").includes(String(n)));
    const ev = async (tag, f, a) => { const r = await page.evaluate(f, a); if (beat) beat(); console.log(`${tag} ${at} ` + JSON.stringify(r)); return r; };
    if (land && want(1)) {
      const r = await ev("KR1", () => { const H = __HR; H.start(); let t = 0; while (!rsq.m && t < 30) { H.step(1); t += 1 / 60; } H.step(3); const o = { t: +t.toFixed(1), call: !!rsq.m && rsq.m.call, flare: !!rsq.flare && rsq.flare.g.visible, strip: mk.stripOn }; let q = 0; while (rsq.m && q < 60) { H.step(1); q += 1 / 60; } o.quiet = +q.toFixed(1); o.end = rsq.log.slice(-1)[0].what; o.left = H.leaves();
        // joined, then swung away from: a finger always pointing off from the robber
        H.start(); H.call({ nick: "twirl" }); rsqJoin(rsq.m); let a = 0; while (rsq.m && a < 200) { const g = krGoal(rsq.m), c = he.cam ? he.cam.yaw : he.psi, w = wrapPi(Math.atan2(g.x - he.x, g.z - he.z) - c); __lp.api.setTouch(w < 0 ? 0.6 : -0.6, 0.5); if (rsqPxOff(rsq.m, krRingAt(rsq.m), KR.touch).x > innerWidth / 2 === w < 0 && kr.aimed) __lp.api.setTouch(0, 0.9); H.step(1); a += 1 / 60; } __lp.api.clearStick(); o.away = rsq.m ? "still on" : rsq.log.slice(-1)[0].what; o.awayT = +a.toFixed(0); o.left2 = H.leaves(); return o; });
      check("KR1 the call comes by itself (a flare, no strip); ignored it goes quiet; swung away from it ends or lets him be, and nothing is left", r.call && r.flare && !r.strip && r.t < 15 && r.end === "end:ignored" && !r.left.length && /^end:(away|quiet)$/.test(r.away) && r.awayT < 125 && !r.left2.length, r);
    }
    if (want(2)) for (const parts of land ? PARTS : [PARTS[1]]) {
      const p = await ev("KR2", (parts) => {
        const H = __HR, S = __lp.state; H.start(); H.call(parts); const m0 = rsq.m, o = { steps: [], at: {}, bad: [], text: [], arrow: 0, wound: 0, woundOff: 0, off: 0, solid: 0, run: {}, whoops: 0, forced: 0, onKite: 0 }, whoop0 = voHeroWhoop, forced0 = kr.forced || 0, t0 = S.gameT; let n = 0, call = true;
        const inB = (p) => { const v = new THREE.Vector3(p.x, p.y, p.z).project(camera); return v.z < 1 && Math.abs(v.x) < 0.98 && Math.abs(v.y) < 0.98; };
        voHeroWhoop = () => { o.whoops++; whoop0(); };
        H.onFrame = () => {
          const m = rsq.m; if (!m) return; n++; const k = m.k, key = H.row(); if (o.at[key] === undefined) { o.at[key] = +(S.gameT - t0).toFixed(1); o.steps.push(key); }
          if (call && !m.call) { call = false; o.joined = +(S.gameT - t0).toFixed(1); }
          camera.updateMatrixWorld();
          if (/^find/.test(key) && k.phase === "do" && n > 2) { const A = kr.arrow; const v = A.getWorldPosition(new THREE.Vector3()).project(camera); if (!(A.visible && Math.abs(v.x) < 0.97 && Math.abs(v.y) < 0.97)) o.arrow++; }
          // (v286) running after him: in the picture for how much of it; and the ring, the thing far off, never on Kite himself
          if (/^wrap/.test(key) && k.phase === "do") { const R = o.run[key] = o.run[key] || [0, 0]; R[1]++; if (H.whole(krWho(m))) R[0]++; else { const L = o.lost = o.lost || {}, w = `${key} ${H.why} ${he.mode} ${Math.floor(R[1] / 30) / 2}s d${Math.round(krFar(krMid(krWho(m), {})) / 10) * 10}`; L[w] = (L[w] || 0) + 1; } }
          if (/^(find|take)/.test(key) && k.phase === "do" && kr.lift >= 1) { const t = krRing(m), c = rsqPx(he, 1); if (t.off2 < 1 && Math.hypot(t.x - c.x, t.y - c.y) < KR.touch) o.onKite++; }
          if (k.phase === "do" && !m.kitWait && !m.gl && n % 5 === 0) { const R = m.k.rows[k.i].targets(m)[0]; if (R) { const r = R.r * 0.9; if (R.x - r < 0 || R.y - r < 0 || R.x + r > innerWidth || R.y + r > innerHeight) o.bad.push([key, "off", R.x | 0, R.y | 0]); for (const b of H.boxes()) if (Math.hypot(Math.max(b.x0 - R.x, 0, R.x - b.x1), Math.max(b.y0 - R.y, 0, R.y - b.y1)) < r) o.bad.push([key, b.id, R.x | 0, R.y | 0]); } }
          if (/^wrap/.test(key) && k.phase === "pay" && k.payT > 0.35 && k.payT < KR.wind.t) { o.wound++; const q = krMid(krWho(m), {}); if (!inB(q)) { o.woundOff++; const v = new THREE.Vector3(q.x, q.y, q.z).project(camera); (o.woundAt = o.woundAt || []).push([key, +k.payT.toFixed(2), +v.x.toFixed(2), +v.y.toFixed(2), +v.z.toFixed(3)]); } }
          if (n % 6 === 0 && !m.on && !m.payShot && rsq.camU <= 0 && !inB(he)) o.off++;
          if (n % 30 === 0) { const s = [...document.querySelectorAll("#mkStrip, #mkLayer, #mkGhost")].map(e => e.textContent.trim()).join(""); if (s) o.text.push(s.slice(0, 30)); }
        };
        o.T = H.run(240); H.onFrame = null; voHeroWhoop = whoop0; o.forced = (kr.forced || 0) - forced0; o.end = rsq.log.slice(-1)[0].what; o.jail = [kr.rob.nick.st, kr.rob.paul.st]; o.loot = kr.st.loot.map(q => q.visible); o.bangs = H.bangs; o.bad = o.bad.slice(0, 8);
        for (const g of [kr.rob.nick.g, kr.rob.paul.g]) g.traverse(q => { if (q.isMesh && !(q.userData.noSolid && q.userData.noShatter)) o.solid++; });
        // off he goes: the happy scene is put away behind him
        let q = 0; H.down(innerWidth * 0.5, innerHeight * 0.3); while (rsq.after && q < 60) { H.step(1); q += 1 / 60; } H.up(); if (rsq.after) rsqAfterEnd(); H.step(2); o.left = H.leaves(); return o;
      }, parts);
      check(`KR10 (${at}, ${parts.nick}/${parts.paul}) he sees them run: all of him, head to feet, with no building before him, for the whole of Paul's chase but a moment and most of Nick's; the far ring never on Kite; no way to the roof through a wall; whoops as he goes`, p.run.wrap1[0] / p.run.wrap1[1] > 0.7 && p.run.wrap2[0] / p.run.wrap2[1] > 0.85 && !p.onKite && !p.forced && p.whoops >= 3, { run: p.run, lost: p.lost, onKite: p.onKite, forced: p.forced, whoops: p.whoops });
      const tag = `(${at}, ${parts.loot}/${parts.nick}/${parts.paul})`;
      check(`KR2 ${tag} the finger held on the ring: the nine steps in order, both behind bars, the loot home, no bang, nothing left (${p.T} s)`, JSON.stringify(p.steps) === JSON.stringify(STEPS) && p.end === "end:done" && p.jail.every(q => q === "jail") && p.loot.filter(Boolean).length === 1 && !p.bangs && !p.solid && !p.left.length && p.T > 55 && p.T < 170, p);
      check(`KR2 ${tag} what he must point at is always on the glass and clear of the buttons; the yellow arrow there every frame he looks for one; the robber in the picture while he is wound; Kite in it; zero text`, !p.bad.length && !p.text.length && !p.arrow && p.wound > 20 && p.woundOff <= p.wound * 0.15 && !p.off, { bad: p.bad, text: p.text, arrow: p.arrow, wound: p.wound, woundOff: p.woundOff, woundAt: (p.woundAt || []).filter((q, i) => i % 4 === 0), off: p.off });
    }
    if (want(3)) {
      const r = await ev("KR3", (PARTS) => PARTS.flatMap((parts, i) => ["side", "scribble"].map(way => { const H = __HR; H.start(); H.call(parts); H.toRow("wrap1"); H.lift(); let t = 0; const x = i % 2 ? 0.45 : -0.45; H.down(innerWidth * (0.5 + x), innerHeight * 0.4); while (rsq.m && H.row() === "wrap1" && rsq.m.k.phase === "do" && t < 120) { if (way === "scribble" && Math.round(t * 60) % 20 === 0) H.move(innerWidth * (0.15 + 0.7 * H.rnd()), innerHeight * (0.15 + 0.6 * H.rnd())); H.step(1); t += 1 / 60; } H.up(); const ok = !!rsq.m && rsq.m.k.phase === "pay"; const o = { way, nick: parts.nick, t: +t.toFixed(0), ok, end: rsq.m ? "" : rsq.log.slice(-1)[0].what }; rsqReset(); return o; })), PARTS);
      check("KR3 no skill at all: a finger held to one side, or scribbling, and the robber tires, sits down and is caught", r.every(q => q.ok && q.t < 90), r);
    }
    if (want(4)) {
      const r = await ev("KR4", () => { const H = __HR, S = __lp.state; H.start(); H.call(); rsqJoin(rsq.m); const t0 = S.gameT; let last = "", since = t0, worst = 0, where = ""; while (rsq.m && S.gameT - t0 < 900) { H.step(1); const k = rsq.m && H.row() + rsq.m.k.phase; if (k !== last) { last = k; since = S.gameT; } if (S.gameT - since > worst) { worst = S.gameT - since; where = k; } } return { T: +(S.gameT - t0).toFixed(0), worst: +worst.toFixed(0), where, end: rsq.log.slice(-1)[0].what, bangs: H.bangs }; });
      check("KR4 joined and then left alone, the help plays every step with him to its end", r.end === "end:done" && !r.bangs && r.worst < 90, r);
    }
    if (want(5)) {
      const r = await ev("KR5", (STEPS) => STEPS.flatMap((key, i) => ["cards", "vehicle", "pay"].map(way => {
        const H = __HR; H.start(); H.call(); const got = H.toRow(key); if (way === "pay") H.run(60, m => m.k.phase === "pay" && m.k.i >= i); H.step(way === "pay" ? 20 : 5); H.lift();
        if (way === "vehicle") { __lp.api.setVehicle("prop"); __lp.api.spawnAt(0, 0); __lp.api.skipScreens(); } else { const b = !el.menuBtn.classList.contains("hidden") ? el.menuBtn : el.vehBtn, q = b.getBoundingClientRect(); H.tap(q.left + q.width / 2, q.top + q.height / 2); }
        const open = way === "vehicle" || menuOpen(); H.step(3); const left = H.leaves(); __lp.api.skipScreens(); return { key, way, got, open, left };
      })), STEPS);
      check("KR5 the cards and another vehicle, at every step and in every payoff: over that frame, nothing of it left, the station gone too", r.every(q => q.got && q.open && !q.left.length), r.filter(q => !(q.got && q.open && !q.left.length)));
    }
    if (want(6)) {
      const r = await ev("KR6", () => { const o = { twice: 0, seen: {}, lines: [], routes: [] }; let was = {}; for (let i = 0; i < 60; i++) { const p = krPick(); for (const k in p) { if (p[k] === was[k]) o.twice++; (o.seen[k] = o.seen[k] || {})[p[k]] = 1; } was = p; }
        const A = VO_ACTS.robbers, all = voActLines("robbers"); for (const k in KR_PARTS) for (const q of KR_PARTS[k]) { const T = [A.open, A.celebrate, ...Object.values(A.rows)].filter(v => v.by === k); if (!T.length || !T.every(v => v[q])) o.lines.push(q); if (k !== "loot" && !KR.routes[q]) o.routes.push(q); }
        o.n = Object.fromEntries(Object.entries(o.seen).map(([k, v]) => [k, Object.keys(v).length])); o.size = all.length; return o; });
      check("KR6 the parts: at least three of each, never the same twice running, all of them come, each with its spoken lines and its route", !r.twice && Object.values(r.n).every(n => n >= 3) && !r.lines.length && !r.routes.length, r);
    }
    if (want(7)) {
      const r = await ev("KR7", () => { const o = { hit: [], roof: [], reg: 0, null: 0 }; __HR.start(); __HR.step(120);
        for (const n in KR.routes) { const P = krRoute(n); for (let s = 0; s <= P.len; s += 2) { const q = krOn(n, s, {}); if (heHit(q.x, q.y + 3, q.z, 1.2)) o.hit.push([n, s | 0]); if (P.L[0].roof && !q.hop) { const c = heRoofClear({ x: q.x, y: q.y + HE.height / 2, z: q.z }, q.x, q.y + 4, q.z); if (c === false) o.roof.push([n, s | 0]); if (c === null) o.null++; } } }
        const s = kr.st; forEachSolid(b => { if (Math.abs(b.x - s.x) < 11 && Math.abs(b.z - s.z) < 14) o.reg++; }, s.x, s.z, 40); return o; });
      check("KR7 the robbers' ways are clear of every wall and of the roofs' own boxes; the station is a wall to nobody but him", !r.hit.length && !r.roof.length && !r.null && !r.reg, r);
    }
    if (want(8)) {
      const r = await ev("KR8", () => { const H = __HR; H.start(); rsq.off = true; const o = { n: 0, bad: 0 }; H.down(innerWidth * 0.7, innerHeight * 0.4); H.onFrame = () => { o.n++; if (krAim() || krAuto() || krHold() || krDt(0.5) !== 0.5 || krBack() || krLook() !== null) o.bad++; }; H.step(600); H.onFrame = null; H.up(); rsq.off = false; return o; });
      check("KR8 with no mission on, nothing here steers him, holds him or turns the camera", r.n === 600 && !r.bad, r);
    }
    if (want(9)) {   // (the law review: he tapped through the confetti, and swung off out of a picture that did not follow him)
      const r = await ev("KR9", () => ["taps", "held", "late"].map(way => {
        const H = __HR, S = __lp.state; H.start(); H.call(); const got = H.toRow("home", 300); H.run(60, m => m.k.phase === "pay" && m.k.rows[m.k.i].key === "home"); H.lift();
        const o = { way, got, n: 0, early: 0, worst: 0, off: 0, swung: false }, m = rsq.m; let run = 0, down = false;
        while (rsq.m === m && !m.k.fin && o.n < 900) {
          const t = m.k.payT, on = way === "held" ? true : way === "taps" ? o.n % 18 < 6 : t > 7;
          if (on && !down) { H.down(innerWidth * (0.2 + 0.6 * H.rnd()), innerHeight * (0.25 + 0.4 * H.rnd())); down = true; } else if (!on && down) { H.up(); down = false; }
          H.step(1); o.n++; camera.updateMatrixWorld(); const v = new THREE.Vector3(he.x, he.y, he.z).project(camera), out = !(v.z < 1 && Math.abs(v.x) < 0.98 && Math.abs(v.y) < 0.98);
          if (out) { o.off++; run++; if (t < RSQ.payHold) o.early++; if (he.mode !== "stand") o.lost = (o.lost || 0) + 1; } else run = 0; o.worst = Math.max(o.worst, run); if (t < RSQ.payHold && he.mode !== "stand" && he.mode !== "leg") o.swung = he.mode; if (t > RSQ.payHold + 0.5 && he.mode !== "stand") o.free = true;
        }
        if (down) H.up(); const u0 = S.gameT; while (rsq.m && S.gameT - u0 < 20) H.step(1); o.end = rsq.log.slice(-1)[0].what; o.turn = Math.round(RSQ.cam.t * 60); rsqReset(); return o;
      }));
      check("KR9 a finger all through the last scene, tapping or held: Kite stays in the picture among them; after that it is his again and the picture goes with him", r.every(q => q.got && q.n > 200 && !q.early && !q.swung && q.free && !q.lost && q.worst <= q.turn), r);   // (off it only while the camera turns back to him, standing still)
    }
    if (want(11)) {
      const r = await ev("KR11", (secs) => {   // (1.95 m: half of Paul sitting beside it, wider than the tub)
        const H = __HR, S = __lp.state, P = krRoute("tub"), D = KR.tub, o = { cars: 0, near: 0, hits: [], min: 99, samples: 0 }, q = {}, hw = 1.95, hl = D.l / 2, rnd0 = kr.seed;
        // the traffic lives round Kite: he hangs about by the avenue, no mission on
        H.start(); rsq.off = true; const seen = new Set();
        for (let i = 0; i < 60 * secs; i++) {
          if (i % 60 === 0) { he.x = -292; he.z = 4100 + (i / 60 % 5) * 60; he.y = Math.max(he.y, 110); }
          H.step(1); if (i % 6) continue;
          const near = stTraffic.list.filter(v => v.alive && Math.abs(v.wx + 292) < 22 && v.wz > 4100 && v.wz < 4360); if (near.length) o.near++; near.forEach(v => seen.add(v.slot));
          for (const v of near) { const T = ST_TYPES[v.type]; for (let s = 0; s <= P.len; s += 2) { krOn("tub", s, q); if (Math.abs(q.z - v.wz) > 14 || Math.abs(q.x - v.wx) > 14) continue; o.samples++;
            const up = q.y - (krRoad(v.wx, v.wz) + 2 * T.y); if (up > 0) { o.min = Math.min(o.min, up); continue; }
            if (stBoxesTouch(q.x, q.z, -Math.sin(q.h + 0.02), -Math.cos(q.h + 0.02), hw, hl, v.wx, v.wz, v.hx, v.hz, T.hw, T.hl)) o.hits.push([+(i / 60).toFixed(1), v.type, s, +q.y.toFixed(1), +(v.wx + 292).toFixed(1), +(v.wz - q.z).toFixed(1)]); } }
        }
        o.cars = seen.size; o.hitsN = o.hits.length; o.hits = o.hits.slice(0, 8); rsq.off = false;
        // chased by a finger, then with nobody catching him: it stops by itself
        const play = (hold) => { H.start(); H.call({ loot: "trumpet", nick: "hop", paul: "tub" }); H.toRow("wrap2"); const u = { n: 0, inn: 0, boing: 0, tied: 0, wheel: false, out: 0 }; let air = false;
          H.onFrame = () => { const m = rsq.m; if (!m || H.row() !== "wrap2" || m.k.phase !== "do") return; const r = kr.rob.paul, v = krMid(r, new THREE.Vector3()).project(camera); u.n++; if (v.z < 1 && Math.abs(v.x) < 0.98 && Math.abs(v.y) < 0.98) u.inn++; if (kr.tub.air && !air) u.boing++; air = kr.tub.air; if (r.in && kr.st.loot[1].visible) u.tied++; u.out = Math.max(u.out, Math.abs(kr.tub.x + 292)); };
          if (hold) H.run(90, m => H.row() === "take2"); else { H.lift(); for (let i = 0; i < 60 * 22 && rsq.m; i++) { he.x = -292; he.z = kr.rob.paul.z + 60; he.y = 60; H.step(1); } }
          H.onFrame = null; u.row = rsq.m ? H.row() : "none"; u.st = kr.rob.paul.st; u.wheel = kr.tub.off; u.tub = kr.tub.g.visible; u.bangs = H.bangs; u.rot = [+kr.tub.x.toFixed(1), +kr.tub.v.toFixed(1)]; if (hold) { H.run(200); u.end = rsq.log.slice(-1)[0].what; } rsqReset(); H.step(2); u.left = H.leaves().concat(kr.tub.g.visible || kr.tub.wheel.visible ? ["tub"] : []); return u; };
        o.held = play(true); o.alone = play(false); return o;
      }, +(process.env.KR_TUB_S || 240));
      check("KR11 the bathtub never meets the traffic: four minutes of it, every place of its way at every moment", r.cars >= 5 && r.samples > 300 && !r.hitsN, { cars: r.cars, near: r.near, samples: r.samples, over: r.min, hits: r.hits, n: r.hitsN });
      check("KR11 he sees Paul in it, the loot tied on; it is caught by a held finger, stops with a wheel off by itself, no bang, and is put away", r.held.row === "take2" && r.held.end === "end:done" && r.held.inn / r.held.n > 0.55 && r.held.tied > 60 && !r.held.bangs && !r.held.left.length && r.alone.st === "sit" && r.alone.wheel && !r.alone.left.length, r);
    }
    check(`KR0 (${at}) no error on the page`, !errors.length, errors.slice(0, 5));
    await ctx.close();
  }
};
