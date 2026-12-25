"use strict";
// THE MONSTER TRUCK'S SECOND MISSION, A STUCK TRAIN (v294, rescuekit.js + trucktrain.js), by real touches on the iPad both ways.
//   TT1  the places: dry, level, clear of every solid, the motorway, the streets, the arena and the bus's places; a call can come at each; two of different kinds on each side of the motorway
//   TT2  a whole play: the eight steps in order, the train away, no bang, brisk, nothing left once he drives off
//   TT3  everything he must touch on the screen and clear of the controls; his truck and the train in the picture; zero text; draws
//   TT4  hands off, at every place, with every choice of every part drawn between them: the help alone frees the train
//   TT5  he drives away at every step; TT6 a bang at every step; TT7 the other ways out
//   TT8  the train and the living: driven at from every side it is never crushed, climbed or a bang; people, cows, mole and snail out of his way
//   TT9  a wild finger; the seat
// (iterating, never the gate) TT_ONLY=4,5: those groups alone; TT_SIZE=land|port
const { fakeTouchInstall } = require("./noisy_drive.js"), { heliRescueInstall } = require("./heli_rescue_play.js"), { truckRescueInstall } = require("./truck_rescue_play.js"), { truckTrainInstall } = require("./truck_train_play.js"), { heliBoatInstall } = require("./heli_boat_play.js"), { fastSkip } = require("./harness_tiers.js"), { PREFIX: HIDDEN_SWITCH } = require("./harness_hidden.js");   // (inside dad mode: INFO; what it leaves after its exit counts)
const STEPS = ["go", "back", "tie", "clear", "hook", "pull", "free", "whistle"];
module.exports = async function truckTrainChecks({ newPage, check, beat }) {
  for (const [W, HH] of [[1024, 768], [820, 1180]]) {
    const land = W > HH; if (process.env.TT_SIZE && (process.env.TT_SIZE === "land") !== land) continue;
    const at = `${W}x${HH}`, { page, ctx, errors } = await newPage(W, HH);
    for (const f of [fakeTouchInstall, heliRescueInstall, truckRescueInstall, truckTrainInstall, heliBoatInstall]) await page.evaluate(f);
    await page.evaluate(() => { __lp.noRender = true; const o = synthBlip; window.__nanBlips = []; window.synthBlip = function (...a) { if (a.some(q => q !== undefined && typeof q !== "string" && !Number.isFinite(q))) { __nanBlips.push(new Error().stack.split("\n").slice(2, 5).map(l => l.trim()).join(" < ")); return; } return o(...a); }; });
    await page.evaluate(() => { __HR.start(0); __HR.step(3); });   // (its places built, whichever group is asked for)
    const lean = !land && fastSkip("truck_train_checks", "TT4 to TT9 in portrait", "nothing in them depends on the screen's shape, and landscape asks them all");
    const want = (n) => !(lean && n >= 4) && (!process.env.TT_ONLY || process.env.TT_ONLY.split(",").includes(String(n)));
    const ev = async (tag, f, a) => { const r = await page.evaluate(f, a); if (beat) beat(); console.log(`${tag} ${at} ` + JSON.stringify(r)); return r; };
    if (land && want(1)) {
      const w = await ev("TT1", () => { __HR.start(0); return ttr.sites.map((s, i) => { __HR.startT(i, 10, 160); const o = { where: s.where, side: bzSide(s), solids: [], wet: 0, road: 1e9, arena: 0, bus: 0, steep: 0, call: false, route: false }, T = TUNE.rescue.train.bare, B = TUNE.rescue.truck;
        for (let a = T[0]; a <= T[1]; a += 9) for (let b = T[2]; b <= T[3]; b += 8) { const p = bzAt(s, a, b), y = __lp.terrainEff(p.x, p.z), q = bzAt(s, a + 6, b); if (y < __lp.seaLevelAt(p.x, p.z) + 0.3) o.wet++; o.road = Math.min(o.road, Math.round(Math.abs(hwyNearest(p.x, p.z).lateral))); if (mtCovers(p.x, p.z, 0)) o.arena++; for (const u of bzr.sites) { const l = bzLoc(u, p.x, p.z); if (l.a > B.bare[0] && l.a < B.bare[1] && l.b > B.bare[2] && l.b < B.bare[3]) o.bus++; } if (Math.abs(b) < 26) o.steep = Math.max(o.steep, Math.abs(__lp.terrainEff(q.x, q.z) - y) / 6); const h = solidCol(p.x, p.z, y + 1, y + 30, 5, SOLID.ALL, k => k === bzr.solid || ttr.sol.includes(k)); if (h) o.solids.push([a, b, h.kind]); }
        o.steep = +o.steep.toFixed(3); o.solids = o.solids.slice(0, 5); rsq.wait = -30; ttr.tryT = 0; o.call = TT_DEF.site(false, s.where) === s; o.route = !!ttRoute(s); return o; }); });
      check("TT1 each place is dry, gently level, clear of every solid, of the motorway, the arena and the bus's places, and a call can come there; on each side of the motorway, which he is never sent across, there are two of different kinds", [-1, 1].every(k => new Set(w.filter(q => q.side === k).map(q => q.where)).size >= 2) && w.every(q => !q.solids.length && !q.wet && !q.arena && !q.bus && q.road > 25 && q.steep < 0.12 && q.call && q.route), w);
    }
    if (land && want(1)) {
      const q = await ev("TT1 parts", () => { __HR.start(0); __HR.step(3); return __HR.parts("train"); });
      check("TT1 every choice of every part has its line in the voice's table, none comes twice running, and all come before one comes back", !q.bad.length, q);
    }
    if (want(2)) {
      const p = await ev("TT2", (i) => { const H = __HR, S = __lp.state; H.startT(i, -20, 170); const o = H.whole("train", { where: ttr.sites[i].where }); o.solid = 0; for (const q of [ttr.wheels, ...Object.values(ttr.looks).flatMap(L => [L.eng, ...L.cars, ...L.in]), ...Object.values(rpHeld)]) q.traverse(g => { if (g.isMesh && !(g.userData.noSolid && g.userData.noShatter)) o.solid++; });
        const h = S.heading; H.down(innerWidth / 2, innerHeight * 0.5); let q = 0; while (rsq.after && q < 60) { S.heading = h; H.step(1); q += 1 / 60; } H.up(); H.step(5); o.far = +q.toFixed(1); o.left = H.leaves(); return o; }, land ? 0 : 1);
      check(`TT2 (${at}) a whole play by real touches: the eight steps in order, the train away, no bang, nothing left once he drives off`, JSON.stringify(p.steps) === JSON.stringify(STEPS) && p.done === 1 && p.end === "end:done" && !p.bangs && !p.left.length && !p.solid, p);
      check(`TT2 (${at}) brisk: about two minutes at the most (${p.total} s), no wait over 4 s (${p.wait} s, ${p.waitAt}), no pull over 5 s (${p.hold} s)`, p.total < 140 && p.wait <= 4 && p.hold <= 5, p.secs);
      check(`TT3 (${at}) every ring and hoop he must touch is whole on the screen and clear of every control; his truck and the train in the picture at the spot; zero text`, !p.bad.length && !p.text.length && !p.hid.length && !p.cut.length, { bad: p.bad, text: p.text, hid: p.hid, cut: p.cut });
      const d = await ev("TT3 draws", (i) => { const H = __HR; H.startT(i, -20, 170); rsqForce("train", { who: "zoo", wrong: "cows", surprise: "hen", end: "balloons", where: ttr.sites[i].where }); const out = {}, own = () => [ttr.wheels, ttr.eye, ttr.site && ttr.site.track, ttr.site && ttr.site.things, ...Object.values(ttr.looks).flatMap(L => [L.eng, ...L.cars, ...L.in]), ...Object.values(rpHeld), bzr.kit.winch, bzr.kit.rope, bzr.kit.hook, bzr.kit.lock, bzr.kit.box, bzr.puffMesh, rsq.flare && rsq.flare.g, ...(rsq.hoops ? rsq.hoops.list : [])]; const see = (n) => { out[n] = H.draws(own); }; H.step(120); see("call"); H.act({}); H.to("tie"); see("tie"); H.to("pull"); see("pull"); H.to("whistle"); H.act({}); H.play({}, m => m.k.phase === "pay" && m.k.payT > 5); see("away"); return out; }, land ? 0 : 1);
      check(`TT3 (${at}) its own things are few draws (under 45, as the bus rescue's) in every picture of it`, Object.values(d).every(q => q.ours < 45 && q.all > 0), d);
    }
    if (want(4)) {
      const h = await ev("TT4", () => ttr.built || (__HR.start(0), 1) ? ttr.sites.map((s, i) => { const H = __HR; H.startT(i, [10, 150, -80][i % 3], [160, 90, -90][i % 3]); const P = TT_PARTS, j = i % 3; rsqForce("train", { who: P.who[j], wrong: P.wrong[(j + 1) % 3], surprise: P.surprise[(j + 2) % 3], end: P.end[j], where: s.where }); if (!rsq.m) return { where: s.where, none: true }; const m = rsq.m, r = H.alone(); return Object.assign(r, { where: s.where, parts: Object.values(m.parts).join(" "), saw: m.site === s }); }) : []);
      check(`TT4 (${at}) joined and left alone at every place, from three sides, every choice of every part drawn between them: the help does every step, no bang, no step stuck`, h.length >= 3 && h.every(q => q.end === "end:done" && !q.bangs && q.worst < 30 && q.saw), h);
    }
    const some = land && (want(5) || want(6)) && fastSkip("truck_train_checks", "TT5 and TT6 at the other four steps", "the same ways out, from the same four spots") ? STEPS.filter((q, i) => i % 2) : STEPS;
    if (want(5)) {
      const a = await ev("TT5", (STEPS) => STEPS.map((key, i) => { const H = __HR, S = __lp.state; H.startT(i % ttr.sites.length, 0, 110); rsqForce("train"); if (i === 0) H.act({ react: 0.1 }); const got = H.to(key), on = !!rsq.m && rsq.m.on, x0 = S.x, z0 = S.z, s = rsq.m && rsq.m.site; H.step(on ? 50 : 1); const R = rsqRect(), t = rsq.m && H.ready() ? H.ready()[0] : { x: 0, y: 0 }, far = [[R.x0 + 8, R.y1 - 8], [R.x1 - 8, R.y1 - 8], [R.x0 + 8, R.y0 + 8], [R.x1 - 8, R.y0 + 8]].sort((p, q) => Math.hypot(q[0] - t.x, q[1] - t.y) - Math.hypot(p[0] - t.x, p[1] - t.y))[0];
        if (on && (i % 2 || key === "clear" || key === "pull")) for (let k = 0; k < 2; k++) { H.down(...far); H.step(4); H.up(); H.step(10); } else if (on) { H.down(...far); H.step(2); H.move(far[0] + (far[0] < innerWidth / 2 ? 70 : -70), far[1]); H.step(100); H.move(far[0], far[1]); H.step(150); H.up(); }
        H.step(110); const off = !!rsq.m && !rsq.m.on, h0 = s ? Math.atan2(-(S.x - s.x || 1), -(S.z - s.z || 1)) : 0, dry = q => { for (let d = 10; d < 360; d += 10) { const x = S.x - Math.sin(q) * d, z = S.z - Math.cos(q) * d; if (__lp.terrainEff(x, z) < __lp.seaLevelAt(x, z) + 0.5) return false; } return true; }, h = [0, 0.6, -0.6, 1.2, -1.2].map(q => h0 + q).find(dry) || h0; /* (the shore stops him, as it always does: by the castle it is 170 m off, so he goes the way that is land) */ let t1 = 0; const T = (H.ready() || []).filter(q => !q.off), clear = u => Math.min(...T.map(q => Math.hypot(q.x - u * innerWidth, q.y - innerHeight * 0.45)), 9e9); H.down([0.5, 0.35, 0.65].sort((p, q) => clear(q) - clear(p))[0] * innerWidth, innerHeight * 0.45); /* (off the ring that would take him back) */ while (rsq.m && t1 < 60) { S.heading = h; S.speed = Math.max(S.speed, 24); H.step(1); t1 += 1 / 60; } H.up(); const end = rsq.log.slice(-1)[0]; H.step(80); return { key, got, off, end: end && end.what, t: Math.round(t1), left: H.leaves(), wait: Math.round(rsq.wait), bangs: H.bangs }; }), some);
      const ok = q => q.got && q.off && q.end === "end:away" && !q.left.length && !q.bangs && q.wait <= 81;
      check(`TT5 (${at}) he drives away at every step: it ends by itself, nothing is left (track, train and solids gone), and it will call again`, a.every(ok), a.filter(q => !ok(q)));
    }
    if (want(6)) {
      const b = await ev("TT6", (STEPS) => STEPS.map((key, i) => { const H = __HR; H.startT(i % ttr.sites.length, 0, 110); rsqForce("train"); if (i === 0) H.act({ react: 0.1 }); const got = H.to(key), safe = H.bang(0, m => ttr.looks[m.parts.who].eng.visible && ttr.looks[m.parts.who].in.every(q => q.visible)); H.play({ react: 0.4, max: 200 }); return { key, got, safe, end: rsq.log.slice(-1)[0].what, bangs: H.bangs }; }), some);
      const ok = q => q.got && q.safe && q.end === "end:done" && !q.bangs;
      check(`TT6 (${at}) a bang forced at every step: the train and everyone in it whole all through it, and it goes on to its happy end`, b.every(ok), b.filter(q => !ok(q)));
    }
    if (want(7)) {
      const x = await ev("TT7", () => ["cards", "vehicles", "vehicle", "place", "dad"].flatMap(way => ["go", "clear", "free"].map(key => { const H = __HR; H.startT(0, 0, 110); rsqForce("train"); H.act({ react: 0.1 }); const got = H.to(key), no = []; if (way === "vehicles") { bzr.auto = null; __lp.state.speed = 0; H.step(3); }
        if (way === "cards" || way === "vehicles") { const b = way === "cards" ? el.menuBtn : el.vehBtn, r = b.getBoundingClientRect(); if (r.width < 2 || b.classList.contains("hidden")) no.push("no button"); H.tap(r.left + r.width / 2, r.top + r.height / 2); if (!menuOpen()) no.push("not opened"); } else if (way === "place") __lp.api.spawnAt(1, 0); else if (way === "dad") __lp.dadEnter("canyon"); else { __lp.api.setVehicle("prop"); __lp.api.spawnAt(0, 0); }
        const now = !rsq.m; if (way === "vehicle" || way === "dad") H.step(30); let inside = []; if (way === "dad") { inside = H.leaves().filter(q => q !== "chase class"); __lp.dadExit(); H.step(30); } const left = H.leaves(); H.step(30); __lp.api.skipScreens(); if (way === "place" || way === "dad") __lp.api.setVehicle("prop"); return { way, key, got, now, left, inside, no }; })));
      check(`TT7 (${at}) both buttons that open the cards, another vehicle, another place and dad mode, at three steps each: over that frame, nothing left`, x.every(q => q.got && q.now && !q.left.length && !q.no.length), x.filter(q => !(q.got && q.now && !q.left.length && !q.no.length)));
      check(`${HIDDEN_SWITCH}TT7 (${at}) inside dad mode nothing of it is there`, x.every(q => !q.inside.length), x.filter(q => q.inside.length));
    }
    if (want(8)) {
      const r = await ev("TT8", () => { const H = __HR, S = __lp.state, out = [], c0 = flags.monCrushes || 0;
        for (const wrong of ["cows", "snow"]) for (const [a, b] of [[-10, 60], [-12, -60], [50, 50], [52, -50], [-15, 25], [15, 60], [15, -60]]) { H.startT(0, 0, 170); rsqForce("train", { who: "zoo", wrong, surprise: "snail", end: "flowers", where: ttr.sites[0].where }); H.step(30); const m = rsq.m; rsqJoin(m); H.step(5); mkStageTo(m, m.k, 4); H.step(3); rsqStationOff(m); const s = m.site, p = bzAt(s, a, b); S.x = p.x; S.z = p.z; S.y = monGround(p.x, p.z, terrainEff(p.x, p.z)).y; m.gl = null; bzr.auto = null; let up = 0, near = 9e9;
          const t = bzAt(s, a < 20 && a > -14 ? 14 : a > 20 ? 10 : -12, 0), h = Math.atan2(-(t.x - S.x), -(t.z - S.z)); H.down(innerWidth / 2, innerHeight * 0.5); for (let i = 0; i < 260 && rsq.m === m; i++) { S.heading = h; S.speed = Math.max(S.speed, 30); m.gl = null; m.wantP = null; H.step(1); up = Math.max(up, S.y - __lp.terrainEff(S.x, S.z)); for (const n in rpHeld) if (/cow|snail|mole|man/.test(n) && rpHeld[n].visible) near = Math.min(near, Math.hypot(rpHeld[n].position.x - S.x, rpHeld[n].position.z - S.z)); } H.up();
          const inside = ttBoxD(S.x, S.z); out.push({ wrong, a, b, up: +up.toFixed(1), near: +near.toFixed(1), inside: +inside.toFixed(1), bangs: H.bangs, eng: ttr.looks.zoo.eng.visible }); rsqEnd("left"); }
        return { out, crushes: (flags.monCrushes || 0) - c0 }; });
      check(`TT8 (${at}) driven at from every side at full speed the train is never crushed, never climbed, never a bang; cows and snail skip clear of his wheels`, !r.crushes && r.out.every(q => !q.bangs && q.up < 6 && q.near > 3), r);
    }
    if (want(9)) {
      const s = await ev("TT9", () => { const H = __HR, S = __lp.state; H.startT(0, 0, 110, false); rsqForce("train"); let hid = 0; H.onFrame = () => { const m = rsq.m; if (m && m.on && rsq.camU >= 1 && !vehicleModel.visible) hid++; }; H.play({ react: 0.4 }); H.onFrame = null; H.step(150); const seat = { end: rsq.log.slice(-1)[0].what, hid, view: S.viewChase };
        H.startT(1, 0, 110); rsqForce("train"); H.act({ react: 0.3 }); const wild = H.wild("train", 110); if (rsq.m) rsqEnd("left"); H.startT(1, 0, 110); const fin = rsqForce("train") && (H.play({ react: 0.4 }), rsq.log.slice(-1)[0].what); return { seat, wild, fin }; });
      check(`TT9 (${at}) from the seat: his truck shown at the spot, it plays to its end, the seat given back`, s.seat.end === "end:done" && !s.seat.hid && !s.seat.view, s.seat);
      check(`TT9 (${at}) a wild finger: never a bang, nothing broken, and the next one plays to its end`, !s.wild.nan && !s.wild.bangs && s.fin === "end:done", { wild: s.wild, fin: s.fin });
    }
    const nan = await page.evaluate(() => [...new Set(__nanBlips)].slice(0, 4));
    check(`TT (${at}) no page error, no sound asked for with a broken number`, !(errors || []).length && !nan.length, { errors: (errors || []).slice(0, 4), nan });
    if (ctx) await ctx.close().catch(() => {}); else await page.close();
  }
};
