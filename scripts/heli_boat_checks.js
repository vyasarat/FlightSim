"use strict";
// THE HELICOPTER'S SECOND MISSION, PEOPLE OFF A LITTLE BOAT (v294, rescuekit.js + heliboat.js), by real touches on the iPad both ways.
//   HB1  the places: the boat in water all round and clear of every solid, the pad dry and clear; a call can come at each city's
//   HB2  a whole play: the nine steps in order, all three up and home, no bang, brisk, nothing left once he flies off
//   HB3  everything he must touch on the screen and clear of the controls; the boat and his helicopter whole in the picture; zero text; draws
//   HB4  hands off, at every place, with every choice of every part drawn between them: the help alone brings them home
//   HB5  he flies away at every step; HB6 a bang at every step: nobody is ever off the boat, the line or the helicopter; HB7 the other ways out
//   HB8  a wild finger; the seat; the down button held over them
//   HB9  the radio button from as far as it reaches, from the three places it once flew him into something: twice a town built on the way after the tap, once
//        the giant robot off New York, which hit him as the mission flew him by. No bang on the way there, and the robot never goes for him in a mission
// (iterating, never the gate) HB_ONLY=4,5: those groups alone; HB_SIZE=land|port
const { fakeTouchInstall } = require("./noisy_drive.js"), { heliRescueInstall } = require("./heli_rescue_play.js"), { heliBoatInstall } = require("./heli_boat_play.js"), { fastSkip } = require("./harness_tiers.js"), { PREFIX: HIDDEN_SWITCH } = require("./harness_hidden.js");   // (inside dad mode: INFO; what it leaves after its exit counts)
const STEPS = ["fly", "hover", "door", "lower", "up1", "up2", "up3", "home", "land"];
module.exports = async function heliBoatChecks({ newPage, check, beat }) {
  for (const [W, HH] of [[1024, 768], [820, 1180]]) {
    const land = W > HH; if (process.env.HB_SIZE && (process.env.HB_SIZE === "land") !== land) continue;
    const at = `${W}x${HH}`, { page, ctx, errors } = await newPage(W, HH);
    for (const f of [fakeTouchInstall, heliRescueInstall, heliBoatInstall]) await page.evaluate(f);
    await page.evaluate(() => { __lp.noRender = true; const o = synthBlip; window.__nanBlips = []; window.synthBlip = function (...a) { if (a.some(q => q !== undefined && typeof q !== "string" && !Number.isFinite(q))) { __nanBlips.push(new Error().stack.split("\n").slice(2, 5).map(l => l.trim()).join(" < ")); return; } return o(...a); };
      // up in the air `d` m from place i, on the side its pad is not
      __HR.startB = (i, d, chase) => { const H = __HR, S = __lp.state; if (S.vehicleKey !== "helicopter" || menuOpen() || !hsr.built) H.start(0, chase); else { rsqReset(); __lp.api.setView(chase !== false); } H.step(2); const s = hsr.sites[i], a = Math.atan2(s.z - s.pad.z, s.x - s.pad.x); S.x = s.x + Math.cos(a) * (d || 420); S.z = s.z + Math.sin(a) * (d || 420); S.y = heliGround(S.x, S.z) + 62; S.phase = "AIRBORNE"; S.exploding = false; S.speed = 0; S.heading = Math.atan2(-(s.x - S.x), -(s.z - S.z)); heli.altitude = S.y; heli.facing = null; heliHover(); updateScenery(S.x, S.z, true); rsq.off = true; H.step(30); rsq.off = false; rsq.wait = 60; H.bangs = 0; }; });
    await page.evaluate(() => { __HR.start(0); __HR.step(3); });   // (its places built, whichever group is asked for)
    const lean = !land && fastSkip("heli_boat_checks", "HB4 to HB8 in portrait", "nothing in them depends on the screen's shape, and landscape asks them all");
    const want = (n) => !(lean && n >= 4) && (!process.env.HB_ONLY || process.env.HB_ONLY.split(",").includes(String(n)));
    const ev = async (tag, f, a) => { const r = await page.evaluate(f, a); if (beat) beat(); console.log(`${tag} ${at} ` + JSON.stringify(r)); return r; };
    if (land && want(1)) {
      const w = await ev("HB1", () => { const H = __HR; H.start(0); H.step(3); return hsr.sites.map((s, i) => {
        H.startB(i); const L = __lp, wet = (x, z) => L.terrainEff(x, z) < L.seaLevelAt(x, z), o = { where: s.where, dry: 0, dryFar: 0, wetPad: 0, solids: [], call: false, apart: Math.round(Math.hypot(s.x - s.pad.x, s.z - s.pad.z)) };
        for (let r = 0; r <= 14; r += 7) for (let a = 0; a < 6.3; a += 0.52) { if (!wet(s.x + Math.cos(a) * r, s.z + Math.sin(a) * r)) o.dry++; if (wet(s.pad.x + Math.cos(a) * r, s.pad.z + Math.sin(a) * r)) o.wetPad++; }
        for (const q of [TUNE.rescue.littleboat.sup.whale, TUNE.rescue.littleboat.sup.fish]) for (let a = 0; a < 6.3; a += 0.52) if (!wet(s.x + s.sr.x * q[0] + s.sf.x * q[1] + Math.cos(a) * 5, s.z + s.sr.z * q[0] + s.sf.z * q[1] + Math.sin(a) * 5)) o.dryFar++;
        for (const [n, x, z, R] of [["boat", s.x, s.z, 26], ["pad", s.pad.x, s.pad.z, 24]]) forEachSolid(b => { if (!isSolidHidden(b) && Math.hypot(Math.max(0, Math.abs(b.x - x) - b.hw), Math.max(0, Math.abs(b.z - z) - b.hd)) < R) o.solids.push([n, b.kind, Math.round(b.x - x), Math.round(b.z - z)]); }, x, z, R + 80);
        rsq.wait = -30; o.call = !!HS_DEF.site(false, s.where); return o; }); });
      check("HB1 every place: the boat (and the whale and the fish by it) in water all round, the pad on dry land, both clear of every solid, and a call can come there", w.length >= 3 && w.every(q => !q.dry && !q.dryFar && !q.wetPad && !q.solids.length && q.call), w);
    }
    if (land && want(1)) {
      const q = await ev("HB1 parts", () => { __HR.start(0); __HR.step(3); return __HR.parts("littleboat"); });
      check("HB1 every choice of every part has its line in the voice's table, none comes twice running, and all come before one comes back", !q.bad.length, q);
    }
    if (want(2)) {
      const p = await ev("HB2", (i) => { const H = __HR, S = __lp.state; H.startB(i, 620); heli.target = { x: hsr.sites[i].x, y: S.y, z: hsr.sites[i].z }; H.step(75);   /* (flying, as a call finds him) */ const o = H.whole("littleboat", { where: hsr.sites[i].where }); o.solid = 0; for (const g of [hsr.boat, hsr.sand, hsr.basket, hsr.pad, ...hsr.folk, ...Object.values(hsr.crews).flat()]) g.traverse(q => { if (q.isMesh && !(q.userData.noSolid && q.userData.noShatter)) o.solid++; });
        let q = 0; heli.vertical = 1; H.step(90); heli.vertical = 0; heli.target = { x: S.x + 900, y: S.y, z: S.z + 500 }; while (rsq.after && q < 60) { H.step(1); q += 1 / 60; } heliHover(); H.step(5); o.left = H.leaves(); return o; }, land ? 0 : 1);
      check(`HB2 (${at}) a whole play by real touches: the nine steps in order, everybody home, no bang, nothing left once he flies off`, JSON.stringify(p.steps) === JSON.stringify(STEPS) && p.done === 1 && p.end === "end:done" && !p.bangs && !p.left.length && !p.solid, p);
      check(`HB2 (${at}) brisk: about two minutes at the most (${p.total} s), no wait over 4 s (${p.wait} s, ${p.waitAt}), no pull over 5 s (${p.hold} s)`, p.total < 140 && p.wait <= 4 && p.hold <= 5, p.secs);
      check(`HB3 (${at}) every ring and hoop he must touch is whole on the screen and clear of every control; his helicopter and the whole boat in the picture at the spot; zero text`, !p.bad.length && !p.text.length && !p.hid.length && !p.cut.length, { bad: p.bad, text: p.text, hid: p.hid, cut: p.cut });
      const d = await ev("HB3 draws", (i) => { const H = __HR; H.startB(i); rsqForce("littleboat", { who: "band", wrong: "engine", surprise: "whale", end: "cake", where: hsr.sites[i].where }); const out = {}, own = () => [hsr.boat, hsr.sand, hsr.basket, hsr.pad, ...hsr.folk, ...Object.values(hsr.crews).flat(), ...Object.values(rpHeld), hr.kit.g, hr.kit.rope, hr.kit.hook, rsq.flare && rsq.flare.g, ...(rsq.hoops ? rsq.hoops.list : [])]; const see = (n) => { out[n] = H.draws(own); }; H.step(120); see("call"); H.act({}); H.to("up2"); H.step(60); see("up2"); H.to("land"); see("land"); H.act({}); H.play({}, m => m.k.phase === "pay" && m.k.payT > 5); see("home"); return out; }, land ? 0 : 1);
      check(`HB3 (${at}) its own things are few draws (under 45, as the mountain rescue's) in every picture of it`, Object.values(d).every(q => q.ours < 45 && q.all > 0), d);
    }
    if (want(4)) {
      const h = await ev("HB4", () => hsr.built || (__HR.start(0), __HR.step(3), 1) ? hsr.sites.map((s, i) => { const H = __HR; H.startB(i, 330); const P = HS_PARTS, j = i % 3; rsqForce("littleboat", { who: P.who[j], wrong: P.wrong[(j + 1) % 3], surprise: P.surprise[(j + 2) % 3], end: P.end[j], where: s.where }); const m = rsq.m, r = H.alone(); return Object.assign(r, { where: s.where, parts: Object.values(m.parts).join(" "), saw: m.site === s }); }) : []);
      check(`HB4 (${at}) joined and left alone at every place, every choice of every part drawn between them: the help does every step, no bang, no step stuck`, h.length >= 3 && h.every(q => q.end === "end:done" && !q.bangs && q.worst < 30 && q.saw), h);
    }
    const some = land && (want(5) || want(6)) && fastSkip("heli_boat_checks", "HB5 and HB6 at the other four steps", "the same ways out, from the same two spots") ? STEPS.filter((q, i) => i % 2 === 0) : STEPS;
    if (want(5)) {
      const a = await ev("HB5", (STEPS) => STEPS.map((key, i) => { const H = __HR, S = __lp.state; H.startB(i % hsr.sites.length, key === "fly" ? 900 : 340); rsqForce("littleboat"); if (i === 0) H.act({ react: 0.1 }); const got = H.to(key), on = rsq.m && rsq.m.on, s = rsq.m.site, dip = btnBucketShows(); if (on && i % 2) { const R = rsqRect(); for (let k = 0; k < 2; k++) { H.down(R.x0 + 8, R.y1 - 8); H.step(4); H.up(); H.step(10); } H.step(80); } else if (on) { heli.vertical = 1; H.step(150); heli.vertical = 0; }
        const off = !!rsq.m && !rsq.m.on; let t = 0; while (rsq.m && t < 60) { if (!heli.target) heli.target = { x: S.x - (s.pad.x - s.x) * 3, y: S.y + 60, z: S.z - (s.pad.z - s.z) * 3 }; heli.altitude = Math.max(heli.altitude, S.y); H.step(1); t += 1 / 60; }
        const end = rsq.log.slice(-1)[0]; H.step(80); return { key, got, off, dip, end: end && end.what, t: Math.round(t), left: H.leaves(), wait: Math.round(rsq.wait), bangs: H.bangs }; }), some);
      const ok = q => q.got && q.off && !q.dip && q.end === "end:away" && !q.left.length && !q.bangs && q.wait > 0 && q.wait <= 81;
      check(`HB5 (${at}) he flies away at every step: it ends by itself, nothing is left, and it will call again; the water bucket's button is away the whole while`, a.every(ok), a.filter(q => !ok(q)));
    }
    if (want(6)) {
      const b = await ev("HB6", (STEPS) => STEPS.map((key, i) => { const H = __HR; H.startB(i % hsr.sites.length, key === "fly" ? 900 : 340); rsqForce("littleboat", { who: ["band", "pirates"][i % 2] }); if (i === 0) H.act({ react: 0.1 }); const got = H.to(key); if (/^up/.test(key)) { rsq.m.s.lift = 0.5; H.step(2); }
        const safe = H.bang(40, m => hsr.crews[m.parts.who].every((g, j) => !g.visible || g.position.y > m.site.water + 0.4)); H.play({ react: 0.4, max: 200 }); return { key, got, safe, end: rsq.log.slice(-1)[0].what, bangs: H.bangs }; }), some);
      const ok = q => q.got && q.safe && q.end === "end:done" && !q.bangs;
      check(`HB6 (${at}) a bang forced at every step: everybody stays on the boat or aboard, never in the water, and it goes on to its happy end`, b.every(ok), b.filter(q => !ok(q)));
    }
    if (want(7)) {
      const x = await ev("HB7", () => ["house", "picker", "vehicle", "eject", "place", "dad"].flatMap(way => ["fly", "up2", "land"].map(key => { const H = __HR; H.startB(0, key === "fly" ? 900 : 340); rsqForce("littleboat"); H.act({ react: 0.1 }); const got = H.to(key); if (way === "house") { const r = el.skipBtn.getBoundingClientRect(); H.tap(r.left + r.width / 2, r.top + r.height / 2); } else if (way === "picker") openPickerAnywhere(); else if (way === "eject") ejectStart(); else if (way === "place") __lp.api.spawnAt(1, 0); else if (way === "dad") __lp.dadEnter("canyon"); else { __lp.api.setVehicle("prop"); __lp.api.spawnAt(0, 0); } const now = !rsq.m; H.step(30); let inside = []; if (way === "dad") { inside = H.leaves().filter(q => q !== "chase class"); __lp.dadExit(); H.step(30); } const left = H.leaves(); if (way === "eject") for (let i = 0; i < 3000 && eject.active; i++) H.step(1); __lp.api.skipScreens(); if (way !== "house" && way !== "picker") __lp.api.setVehicle("prop"); return { way, key, got, now, left, inside }; })));
      check(`HB7 (${at}) the house, the picker, another vehicle, the ejector seat, another place and dad mode, at three steps each: over that frame, nothing left`, x.every(q => q.got && q.now && !q.left.length), x.filter(q => !(q.got && q.now && !q.left.length)));
      check(`${HIDDEN_SWITCH}HB7 (${at}) inside dad mode nothing of it is there`, x.every(q => !q.inside.length), x.filter(q => q.inside.length));
    }
    if (want(8)) {
      const s = await ev("HB8", () => { const H = __HR, S = __lp.state; H.startB(0, 340, false); rsqForce("littleboat"); let hid = 0; H.onFrame = () => { const m = rsq.m; if (m && m.on && rsq.camU >= 1 && !vehicleModel.visible) hid++; }; H.play({ react: 0.4 }); H.onFrame = null; H.step(120); const seat = { end: rsq.log.slice(-1)[0].what, hid, view: S.viewChase };
        H.startB(1, 340); rsqForce("littleboat"); H.act({ react: 0.1 }); H.to("up1"); const st = rsq.m.site, r = el.heliDownBtn.getBoundingClientRect(); let low = 99; H.down(r.left + r.width / 2, r.top + r.height / 2); for (let i = 0; i < 400; i++) { H.step(1); low = Math.min(low, S.y - TUNE.gearHeight - st.top); } H.up(); const down = { low: +low.toFixed(1), bangs: H.bangs };
        H.startB(1, 340); rsqForce("littleboat"); H.act({ react: 0.3 }); const wild = H.wild("littleboat", 110); return { seat, down, wild }; });
      check(`HB8 (${at}) from the seat: his helicopter shown at the spot, it plays to its end, the seat given back; the down button held stays well above them`, s.seat.end === "end:done" && !s.seat.hid && !s.seat.view && s.down.low > 6 && !s.down.bangs, s);
      check(`HB8 (${at}) a wild finger: nothing broken, and the mission never flies him into anything`, !s.wild.nan && s.wild.hits.length === s.wild.bangs && s.wild.hits.every(h => !h.helped && !h.led), s.wild);
    }
    if (land && want(9)) {
      const r = await ev("HB9", () => [[450, 1018], [-700, -2718], [3670, 7230]].map(([x, z]) => { const H = __HR, S = __lp.state, K = rsqDefsNow().map(d => d.key), o = { at: [x, z], robot: 0, near: 9e9, why: {} };
        H.start(0); S.x = x; S.z = z; S.y = heli.altitude = Math.max(S.y, terrainEff(x, z) + 120); heli.target = null; H.step(5); for (const k of K) if (k !== "littleboat") deckDealt("kind.heli", K, k); rsq.radioT = 0; H.step(30); H.bangs = 0;
        rsqRadioTap(); const m = rsq.m; o.key = m && m.key; if (!m) return o; o.far = Math.round(Math.hypot(m.site.x - S.x, m.site.z - S.z));
        H.onFrame = () => { if (titan.atk && titan.atk.on) o.robot++; if (rsq.m && titan.phase === "up") { titan.provoked = true; o.near = Math.min(o.near, Math.round(tnDist())); const w = tnAtkWhyNot() || "it may"; o.why[w] = (o.why[w] || 0) + 1; } }; H.play({ react: 0.3 }, () => H.row() !== "fly"); H.onFrame = null; o.row = H.row(); o.bangs = H.bangs; titan.provoked = false; return o; }));
      check(`HB9 (${at}) the radio button from far off: flown all the way to the boat, never into a town built on the way, and the giant robot never goes for him`, r.every(o => o.key === "littleboat" && o.far > 3000 && o.row === "hover" && !o.bangs && !o.robot && !o.why["it may"]) && r.some(o => o.why.rescue), r);
    }
    const nan = await page.evaluate(() => [...new Set(__nanBlips)].slice(0, 4));
    check(`HB (${at}) no page error, no sound asked for with a broken number`, !(errors || []).length && !nan.length, { errors: (errors || []).slice(0, 4), nan });
    if (ctx) await ctx.close().catch(() => {}); else await page.close();
  }
};
