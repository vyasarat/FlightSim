"use strict";
// THE MONSTER TRUCK'S BUS RESCUE (v278, rescuekit.js + truckrescue.js), played by real touches on the iPad both ways.
//   TR1  the call comes by itself in free driving; ignored it goes quiet, leaves nothing, and calls again; driven up to by
//        himself the bus calls at once
//   TR2  a whole competent rescue: the ten steps in order, no bang, brisk (no wait over 4 s, no pull over 5 s)
//   TR3  everything he must touch, every frame of it: on the screen, clear of every button; zero text; draws in budget
//   TR4  hands off after joining: never fails, never sticks, the help brings the bus home
//   TR5  he drives away at every step (two taps, or a finger held off the ring -- not at the pull, where that finger pulls): it ends, nothing left, the bus waits
//   TR6  a bang forced at every step: nobody in it, the bus whole, and the rescue goes on to its end
//   TR7  every other way out (the two buttons to the cards, another vehicle; he has no house here) at three steps: nothing left, the mud gone too
//   TR8  the places: dry, flat, clear of every solid and of the motorway and the arena
//   TR9  the bus and its people: driven at from every side, at full speed and landed on -- never crushed, never climbed,
//        never a bang; the people at the stop always out of his way
//   TR10 the mud never holds him: from anywhere in it, any way he points, he is out in a few seconds
//   TR11 never called away from his own games: the arena, a crush, a count; a call goes quiet if he makes for the arena
//   TR12 from the seat, and the seat given back; a wild finger for two minutes never bangs or sticks it
//   TR13 the ring and the hoop he must tap, as drawn: whole and clear of every control whichever way he looks, chase and seat
//   TR14 (the v278 review) the way back to his camera never jumps; behind the cards nothing is built or put out, and coming back from
//        them grows no trees again; the sky's gates are out of its pictures; a moved ring is not on his truck; the ring back to the
//        spot takes him round the bus, never into it
const { fakeTouchInstall } = require("./noisy_drive.js");
const { heliRescueInstall } = require("./heli_rescue_play.js");
const { truckRescueInstall } = require("./truck_rescue_play.js");
const { fastSkip } = require("./harness_tiers.js");
const STEPS = ["go", "back", "line", "hook", "lock", "mats", "pull", "tow", "free", "honk"];
module.exports = async function truckRescueChecks({ newPage, check, beat }) {
  for (const [W, HH] of [[1024, 768], [820, 1180]]) {
    const at = `${W}x${HH}`, { page, ctx, errors } = await newPage(W, HH), tick = () => { if (beat) beat(); };
    await page.evaluate(fakeTouchInstall); await page.evaluate(heliRescueInstall); await page.evaluate(truckRescueInstall);
    await page.evaluate(() => { __lp.noRender = true; });
    await page.evaluate(() => { const o = synthBlip; window.__nanBlips = []; window.synthBlip = function (...a) { if (a.some(q => q !== undefined && typeof q !== "string" && !Number.isFinite(q))) { __nanBlips.push(new Error().stack.split("\n").slice(2, 5).map(l => l.trim().replace(/\(.*\/js\//, "(")).join(" < ")); return; } return o(...a); }; });
    const land = W > HH;
    // (iterating, never the gate) TR_ONLY=5,7: those groups alone
    const lean = !land && fastSkip("truck_rescue_checks", "TR4 to TR7 in portrait", "nothing in them depends on the screen's shape, and landscape asks them all");
    const want = (n) => !(lean && n >= 4 && n <= 7) && (!process.env.TR_ONLY || process.env.TR_ONLY.split(",").includes(String(n)));
    const ev = async (tag, f, a) => { const r = await page.evaluate(f, a); tick(); console.log(`${tag} ${at} ` + JSON.stringify(r)); return r; };
    if (land && want(1)) {
      const r = await ev("TR1", () => bzr.built || (__HR.start(0), 1) ? bzr.sites.map((s, i) => {
        const H = __HR, S = __lp.state; H.start(i); if (bzr.bus.site !== s) { bzMudBus(s); bzPose(); } let t = 0; H.down(innerWidth / 2, innerHeight * 0.5);   // (v292: five places; the bus stands at this one: another never comes up within `stay` m of him)
        while (t < 60 && !rsq.m) { H.step(1); t += 1 / 60; }
        H.up(); const first = rsq.m ? +t.toFixed(1) : null; H.step(5); const strip = !document.getElementById("mkStrip").classList.contains("mkHidden"), d = rsq.m ? Math.round(rsq.m.d0) : 0, flare = !!rsq.flare && rsq.flare.g.visible;
        S.speed = 0; let q = 0; while (rsq.m && q < 40) { H.step(1); q += 1 / 60; }
        const left = H.leaves(), ends = rsq.log.slice(-1)[0], bus = bzr.bus.g.visible && bzr.bus.st === "mud"; let a = 0; while (!rsq.m && a < 130) { H.step(1); a += 1 / 60; }
        const again = rsq.m ? +a.toFixed(1) : null; rsqReset(); for (let w = 0; w < 60 * 120 && mtruck.phase !== "armed"; w++) H.step(1);   // (the giant truck's show, if his drive set it off: nothing calls him away from it)
        rsqReset(); H.start(i, 20, 200); if (bzr.bus.site !== s) { bzMudBus(s); bzPose(); } rsq.wait = 60;   // (v286: the bus stands at one of the three)
        const p = bzAt(s, 40, 45); let n = 0; H.down(innerWidth / 2, innerHeight * 0.5); while (!rsq.m && n < 20) { S.heading = Math.atan2(-(p.x - S.x), -(p.z - S.z)); H.step(1); n += 1 / 60; } H.up();
        return { i, first, d, strip, flare, q: +q.toFixed(1), left, ends, bus, again, near: rsq.m ? +n.toFixed(1) : null, bangs: H.bangs };
      }) : []);
      check("TR1 the call comes by itself within a minute of free driving at each place (a flare, no strip); ignored it goes quiet leaving nothing but the bus waiting, and calls again; driven up to, the bus calls at once",
        r.length > 0 && r.every(q => q.first !== null && !q.strip && q.flare && q.ends.what === "end:ignored" && !q.left.length && q.bus && q.again !== null && q.near !== null && !q.bangs), r);
    }
    if (land && want(8)) {
      const w = await ev("TR8", () => { __HR.start(0); return bzr.sites.map((s, i) => { __HR.start(i, -40, 60); const o = { i, solids: [], wet: 0, road: 1e9, arena: 0, steep: 0 }, T = TUNE.rescue.truck.bare;
        for (let a = T[0]; a <= T[1]; a += 12) for (let b = T[2]; b <= T[3]; b += 12) { const p = bzAt(s, a, b), y = __lp.terrainEff(p.x, p.z), q = bzAt(s, a + 6, b); if (y < __lp.seaLevelAt(p.x, p.z) + 0.3) o.wet++; o.road = Math.min(o.road, Math.round(Math.abs(hwyNearest(p.x, p.z).lateral))); if (mtCovers(p.x, p.z, 0)) o.arena++; o.steep = Math.max(o.steep, Math.abs(__lp.terrainEff(q.x, q.z) - y) / 6); const h = solidCol(p.x, p.z, y + 1, y + 30, 6, SOLID.ALL, k => k === bzr.solid || k.noClimb); if (h) o.solids.push([a, b, h.kind]); }
        o.steep = +o.steep.toFixed(3); o.solids = o.solids.slice(0, 5); return o; }); });
      check("TR8 each place is dry, gently level, clear of every solid, of the motorway and of the arena", w.length > 0 && w.every(q => !q.solids.length && !q.wet && !q.arena && q.road > 25 && q.steep < 0.12), w);
    }
    if (want(2)) {
      const p = await ev("TR2", (site) => {
        const H = __HR, S = __lp.state; H.start(site, -60, 240); rsqForce("bus"); H.hold = 0;
        const o = { steps: [], wait: 0, waitAt: "", bad: [], text: [], t0: S.gameT, at: {}, hid: 0 }; let idle = 0, n = 0; const done0 = flags.rsqDone || 0;
        const boxes = () => Object.keys(BUTTONS).map(id => el[id]).filter(e => e && !e.classList.contains("hidden") && e.offsetWidth > 0).map(e => { const r = e.getBoundingClientRect(); return { id: e.id, x0: r.left, y0: r.top, x1: r.right, y1: r.bottom }; });
        H.onFrame = () => {
          const m = rsq.m; if (!m) return; const k = m.k, key = k.rows[k.i].key; n++; if (n % 60 === 0 && n < 3000 && key === "go") (o.tr = o.tr || []).push([Math.round(S.x - m.site.x), Math.round(S.z - m.site.z), Math.round(S.speed), bzr.auto ? bzr.auto.kind : "", m.way ? m.way.i : -1, S.touching ? 1 : 0]);
          if (o.at[key] === undefined) { o.at[key] = +(S.gameT - o.t0).toFixed(1); o.steps.push(key); }
          const rd = H.ready(), last = key === "honk" && k.phase === "pay";
          idle = rd || S.touching || last || m.call ? 0 : idle + 1 / 60; if (idle > o.wait) { o.wait = idle; o.waitAt = key; }
          if (n % 10 === 0 && !last) { const q = new THREE.Vector3(S.x, S.y + 5, S.z).project(camera); if (!(q.z < 1 && Math.abs(q.x) < 1 && Math.abs(q.y) < 1) || !vehicleModel.visible) o.hid++; }
          if (rd && n % 6 === 0) { const B = boxes(); for (const t of rd) { const r = Math.min(48, mkTR(t)); if (t.x - r < 0 || t.y - r < 0 || t.x + r > innerWidth || t.y + r > innerHeight) o.bad.push([key, "off", Math.round(t.x), Math.round(t.y)]); for (const b of B) { const d = Math.hypot(Math.max(b.x0 - t.x, 0, t.x - b.x1), Math.max(b.y0 - t.y, 0, t.y - b.y1)); if (d < r) o.bad.push([key, b.id, Math.round(d)]); } } }
          if (rd && !S.touching && n % 3 === 0) o.bad.push(...H.clear());
          if (n % 30 === 0) { const s = [...document.querySelectorAll("#mkStrip, #mkLayer, #mkGhost")].map(e => e.textContent.trim()).join(""); if (s) o.text.push(s.slice(0, 40)); }
        };
        H.play({ react: 1.3 }); H.onFrame = null;
        o.total = +(S.gameT - o.t0).toFixed(1); o.hold = +H.hold.toFixed(2); o.wait = +o.wait.toFixed(2); o.bangs = H.bangs; o.done = (flags.rsqDone || 0) - done0; o.end = rsq.log.slice(-1)[0]; o.bad = o.bad.slice(0, 12); o.crushes = flags.monCrushes || 0;
        o.solid = 0; for (const g of [...bzr.folk, ...bzr.bus.g.children]) g.traverse(q => { if (q.isMesh && !(q.userData.noSolid && q.userData.noShatter)) o.solid++; }); o.st = bzr.bus.st;
        const h = S.heading; H.down(innerWidth / 2, innerHeight * 0.5); let q = 0; while (rsq.after && q < 60) { S.heading = h; H.step(1); q += 1 / 60; } H.up(); o.far = +q.toFixed(1); H.step(5); o.left = H.leaves(); o.back = bzr.bus.st; o.voice = vo.log.map(e => e.id).slice(-14); return o;
      }, land ? 0 : 1);
      check(`TR2 (${at}) a whole competent rescue by real touches: the ten steps in order, the bus at its stop, no bang, nothing left once he drives off and the bus back in its mud`, JSON.stringify(p.steps) === JSON.stringify(STEPS) && p.done === 1 && p.end.what === "end:done" && p.st === "stop" && !p.bangs && !p.left.length && !p.solid && p.back === "mud", p);
      check(`TR2 (${at}) brisk: about two minutes at the most (${p.total} s), no wait over 4 s (${p.wait} s, ${p.waitAt}), no pull over 5 s (${p.hold} s)`, p.total > 80 && p.total < 150 && p.wait <= 4 && p.hold <= 5, { total: p.total, wait: p.wait, waitAt: p.waitAt, hold: p.hold });
      check(`TR3 (${at}) every ring and hoop he must touch, as drawn, is whole on the screen and clear of every button, the strip and the dials, every step; his truck always in the picture; zero text`, !p.bad.length && !p.text.length && !p.hid, { bad: p.bad, text: p.text, hid: p.hid });
    }
    if (want(4)) {
      const h = await ev("TR4", (i) => { const H = __HR, S = __lp.state; H.start(i); rsqForce("bus"); H.act({ react: 0.5 }); const t0 = S.gameT; let worst = 0, last = "", since = S.gameT; while (rsq.m && S.gameT - t0 < 1500) { H.step(1); const k = H.row() + (rsq.m && rsq.m.way ? rsq.m.way.i : "") + (rsq.m ? rsq.m.s.mats[0].in : ""); if (k !== last) { last = k; since = S.gameT; } worst = Math.max(worst, S.gameT - since); } return { t: Math.round(S.gameT - t0), worst: Math.round(worst), end: rsq.log.slice(-1)[0], bangs: H.bangs }; }, land ? 1 : 0);
      check(`TR4 (${at}) joined and then left alone, the help does every step with him: the bus home, no bang, no step stuck`, h.end.what === "end:done" && !h.bangs && h.worst < 90, h);
    }
    if (want(5)) {
      const a = await ev("TR5", (STEPS) => STEPS.map((key, i) => {
        const H = __HR, S = __lp.state; H.start(i % bzr.sites.length); rsqForce("bus"); if (i === 0) H.act({ react: 0.1 }); const got = H.to(key), on = !!rsq.m && rsq.m.on, x0 = S.x, z0 = S.z; H.step(on ? 50 : 1);
        // on the spot: two quick taps off the ring, or a finger held and dragged off it (the odd ones); then a long way off
        const R = rsqRect(), t = rsq.m && H.ready() ? H.ready()[0] : { x: 0, y: 0 }, far = [[R.x0 + 8, R.y1 - 8], [R.x1 - 8, R.y1 - 8], [R.x0 + 8, R.y0 + 8], [R.x1 - 8, R.y0 + 8]].sort((p, q) => Math.hypot(q[0] - t.x, q[1] - t.y) - Math.hypot(p[0] - t.x, p[1] - t.y))[0];
        if (on && (i % 2 || key === "pull")) for (let k = 0; k < 2; k++) { H.down(...far); H.step(4); H.up(); H.step(10); }
        else if (on) { H.down(...far); H.step(2); H.move(far[0] + (far[0] < innerWidth / 2 ? 70 : -70), far[1]); H.step(100); H.move(far[0], far[1]); H.step(150); H.up(); }
        H.step(110); const off = !!rsq.m && !rsq.m.on, moved = Math.round(Math.hypot(S.x - x0, S.z - z0)), s = rsq.m && rsq.m.site; let t1 = 0;
        // he drives on, away from it all
        const h = (s ? Math.atan2(-(S.x - s.x || 1), -(S.z - s.z || 1)) : 0) + (key === "tow" ? Math.PI / 2 : 0);   // (off to the side of the tow: straight on is the way to the stop)
        H.down(innerWidth / 2, innerHeight * 0.45); while (rsq.m && t1 < 60) { S.heading = h; S.speed = Math.max(S.speed, 24); H.step(1); t1 += 1 / 60; } H.up();
        const end = rsq.log.slice(-1)[0], bus = bzr.bus.g.visible || Math.hypot(bzr.bus.x - S.x, bzr.bus.z - S.z) > 200; H.step(80); return { key, got, on, off, moved, end: end && end.what, t: Math.round(t1), left: H.leaves(), bus, wait: Math.round(rsq.wait), bangs: H.bangs };
      }), STEPS);
      const ok = q => q.got && q.off && q.end === "end:away" && !q.left.length && q.bus && !q.bangs && q.wait <= 81;
      check(`TR5 (${at}) he drives away at each of the ten steps: it ends by itself, nothing is left, the bus just waits, and it will call again`, a.every(ok), a.filter(q => !ok(q)));
    }
    if (want(6)) {
      const b = await ev("TR6", (STEPS) => STEPS.map((key, i) => {
        const H = __HR, S = __lp.state; H.start(i % bzr.sites.length); rsqForce("bus"); if (i === 0) H.act({ react: 0.1 }); const got = H.to(key);
        // (his truck never bangs by itself: this one is forced, as a blast in the game makes it)
        shatterAround(S.x, S.y, S.z); triggerExplosion(S.x, S.y, S.z, 0.5); S.exploding = true; S.explodeTimer = TUNE.reassembleDelay; safePos.x = S.x; safePos.z = S.z; safePos.y = S.y;
        let bang = false, safe = true, n = 0; while (S.exploding && n < 900) { H.step(1); n++; if (!rsq.m) { safe = false; break; } bang = bang || rsq.m.bang; if (!bzr.bus.g.visible || bzr.bus.bodies.filter(q => q.visible).length !== 1 || bzr.look !== rsq.m.parts.who) safe = false; }
        H.play({ react: 0.5, max: 200 }); return { key, got, bang, safe, back: !S.exploding, end: rsq.log.slice(-1)[0].what, bangs: H.bangs };
      }), STEPS);
      const ok = q => q.got && q.safe && q.back && q.end === "end:done" && q.bang && !q.bangs;
      check(`TR6 (${at}) a bang forced at each of the ten steps: the bus and everyone on it whole all through it, and the rescue goes on to its happy end`, b.every(ok), b.filter(q => !ok(q)));
    }
    if (want(7)) {
      const x = await ev("TR7", () => ["cards", "vehicles", "vehicle"].flatMap(way => ["go", "pull", "tow"].map(key => {
        const H = __HR; H.start(0); rsqForce("bus"); H.act({ react: 0.1 }); const got = H.to(key); if (key === "tow") { H.act({ react: 0.1 }); H.step(60); }
        const no = []; if (way === "vehicles") { bzr.auto = null; __lp.state.speed = 0; H.step(3); }   /* (that button shows once he stands) */
        if (way !== "vehicle") { const b = way === "cards" ? el.menuBtn : el.vehBtn, r = b.getBoundingClientRect(); if (r.width < 2 || b.classList.contains("hidden")) no.push("no button"); H.tap(r.left + r.width / 2, r.top + r.height / 2); if (!menuOpen()) no.push("not opened"); } else { __lp.api.setVehicle("prop"); __lp.api.spawnAt(0, 0); }
        const now = !rsq.m; if (way === "vehicle") H.step(30); const left = way === "vehicle" ? H.leaves() : H.leaves().concat(bzr.bus.st !== "mud" ? ["the bus out of its mud"] : []); H.step(30); __lp.api.skipScreens(); return { way, key, got, now, left, no };
      })));
      check(`TR7 (${at}) both buttons that open the cards and another vehicle, at three steps each: over that frame, nothing left (the mud, the bus and its lane are the truck's alone)`, x.every(q => q.got && q.now && !q.left.length && !q.no.length), x.filter(q => !(q.got && q.now && !q.left.length && !q.no.length)));
    }
    if (land && want(9)) {
      const r = await ev("TR9", () => { const H = __HR, S = __lp.state, out = []; rsq.off = true; const c0 = flags.monCrushes || 0;
        for (let j = 0; j < 8; j++) { H.start(0, 0, 60); rsq.off = true; const B = bzr.bus, a = j * Math.PI / 4; S.x = B.x + Math.cos(a) * 55; S.z = B.z + Math.sin(a) * 55; S.heading = Math.atan2(-(B.x - S.x), -(B.z - S.z)); S.y = __lp.terrainEff(S.x, S.z); mon.groundPrev = S.y; S.speed = 34; let top = 0, deep = 9; H.down(innerWidth / 2, innerHeight * 0.6); H.step(2); H.move(innerWidth / 2, innerHeight * 0.2); for (let i = 0; i < 300; i++) { H.step(1); top = Math.max(top, S.y - __lp.terrainEff(S.x, S.z)); const fx = -Math.sin(B.h), fz = -Math.cos(B.h), dx = S.x - B.x, dz = S.z - B.z, u = Math.abs(dx * fx + dz * fz) - 8.5, v = Math.abs(dx * -fz + dz * fx) - 2.5; deep = Math.min(deep, Math.hypot(Math.max(0, u), Math.max(0, v))); } H.up();
          out.push({ j, top: +top.toFixed(1), deep: +deep.toFixed(1), bus: B.g.visible && B.st === "mud" }); }
        // dropped on to it
        H.start(0, 0, 60); rsq.off = true; S.x = bzr.bus.x + 2; S.z = bzr.bus.z; S.y += 25; mon.air = true; mon.vy = -5; let rest = 0; for (let i = 0; i < 300; i++) { H.step(1); } rest = S.y - __lp.terrainEff(S.x, S.z); const drop = { rest: +rest.toFixed(1), bus: bzr.bus.g.visible, off: +Math.hypot(S.x - bzr.bus.x, S.z - bzr.bus.z).toFixed(1) };
        // the people at the stop, run at
        // (v288: whoever waits there this time -- the families, or the sheep -- everyone he can see)
        let near = 99; const nears = {}; rsq.off = false;
        for (const end of ["family", "sheep"]) {
          rsqReset(); H.start(0); rsqForce("bus"); rsq.m.parts.end = end; H.play({ react: 0.3 }); let most = 99, seen = 0; H.down(innerWidth / 2, innerHeight * 0.5);
          const who = () => bzr.folk.concat(Object.keys(rpHeld).filter(k => /^(sheep|dog):/.test(k)).map(k => rpHeld[k])).filter(g => g.visible);
          for (let i = 0; i < 900 && rsq.after; i++) { const W = who(), g = W[i < 450 ? 0 : 1]; if (g) S.heading = Math.atan2(-(g.position.x - S.x), -(g.position.z - S.z)); H.step(1); for (const p of who()) { seen++; most = Math.min(most, Math.hypot(p.position.x - S.x, p.position.z - S.z)); } } H.up();
          nears[end] = [+most.toFixed(1), seen]; near = seen > 300 ? Math.min(near, most) : 0;
        }
        const res = { out, drop, near: +near.toFixed(1), nears, crushes: (flags.monCrushes || 0) - c0, can: monCanCrush(bzr.solid), bangs: H.bangs }; rsqReset(); return res; });
      check("TR9 the bus driven at from eight sides at full speed, and dropped on: never crushed, never climbed, never a bang, his wheels never into it", r.out.every(q => q.top < 2.5 && q.deep > 3 && q.bus) && !r.can && !r.crushes && r.drop.bus && r.drop.rest < 2 && !r.bangs, r);
      check("TR9 the people at the stop, chased by his truck: they skip away, never nearer his wheels than 9 m (the families, and the sheep)", r.near > 9, r.nears);
    }
    if (land && want(10)) {
      const r = await ev("TR10", () => { const H = __HR, S = __lp.state, out = []; for (let i = 0; i < bzr.sites.length; i++) for (let j = 0; j < 12; j++) { H.start(i, -200, 0); rsq.off = true; const s = bzr.sites[i], a = j * Math.PI / 6, p = bzAt(s, Math.cos(a) * 11, Math.sin(a) * 10.5); S.x = p.x; S.z = p.z; S.heading = s.h + j * 1.7; S.speed = 0; S.speedStep = 0; let t = 0; H.down(innerWidth / 2, innerHeight * 0.5); H.step(3); if (j % 3 === 2) H.move(innerWidth / 2, innerHeight * 0.95); while (bzMud(S.x, S.z) && t < 30) { H.step(1); t += 1 / 60; if (t > 6 && Math.abs(S.speed) < 1 && j % 3 !== 2) { H.move(innerWidth * 0.9, innerHeight * 0.95); } } H.up(); out.push(+t.toFixed(1)); } rsq.off = false; return { worst: Math.max(...out), out, bangs: H.bangs }; });
      check(`TR10 the mud never holds him: from twelve spots in it, at the slowest step, he is always out (worst ${r.worst} s)`, r.worst < 20 && !r.bangs, r);
    }
    if (land && want(11)) {
      const r = await ev("TR11", () => { const H = __HR, S = __lp.state, o = {}, at0 = () => { H.start(0); const s = bzr.sites[0]; if (bzr.bus.site !== s) { bzMudBus(s); bzPose(); } }; H.start(0); rsqReset(); __lp.api.setVehicle("monster"); __lp.api.spawnAt(0, 0); __lp.api.skipScreens(); H.step(5); rsq.wait = 0; let t = 0; while (t < 60 && !rsq.m) { H.step(1); t += 1 / 60; } o.arena = !rsq.m;
        at0(); rsq.wait = 0; mon.lastCrushT = 3; H.step(100); o.crush = !rsq.m; at0(); rsq.wait = 0; el.bigNum.classList.add("on"); H.step(100); o.count = !rsq.m; el.bigNum.classList.remove("on");
        at0(); rsq.wait = -20; let u = 0; while (u < 20 && !rsq.m) { H.step(1); u += 1 / 60; } o.call = !!rsq.m; const L = mtLanding(); S.x = L.x; S.z = L.z + 5; S.y = monGround(S.x, S.z, __lp.terrainEff(S.x, S.z)).y; H.step(3); o.quiet = !rsq.m && rsq.log.slice(-1)[0].what === "end:ignored"; o.left = H.leaves(); return o; });
      check("TR11 in the arena, just after a crush and while anything counts down nothing calls him away; a call that is up goes quiet when he is back in the arena", r.arena && r.crush && r.count && r.call && r.quiet && !r.left.length, r);
    }
    if (want(12)) {
      const s = await ev("TR12", () => {
        const H = __HR, S = __lp.state; H.start(0, undefined, undefined, false); rsqForce("bus"); let hid = 0; H.onFrame = () => { const m = rsq.m; if (m && m.on && rsq.camU >= 1 && !(vehicleModel.visible && vehicleModel.userData.cab.visible)) hid++; };
        H.play({ react: 0.6 }); H.onFrame = null; H.step(120); const seat = { end: rsq.log.slice(-1)[0].what, hid, view: S.viewChase, chase: el.hud.classList.contains("chase"), cab: vehicleModel.userData.cab.visible, camOff: Math.round(camera.position.distanceTo(new THREE.Vector3(S.x, S.y, S.z))) };
        H.start(bzr.sites.length - 1); rsqForce("bus"); H.act({ react: 0.3 }); const steps = {}, R0 = rsqRect(), any = () => [R0.x0 + H.rnd() * (R0.x1 - R0.x0), R0.y0 + H.rnd() * (R0.y1 - R0.y0)]; let nan = 0;   /* (between the buttons: a button is another way out, TR7) */
        for (let i = 0; i < 260; i++) { if (!rsq.m) rsqForce("bus"); H.down(...any()); for (let k = 0; k < 14; k++) { if (k % 4 === 0) H.move(...any()); H.step(1); } H.up(); H.step(12); if (rsq.m) steps[H.row()] = 1; if (!isFinite(S.x + S.y + S.z + camera.position.x + bzr.bus.x + bzr.bus.h)) nan++; }
        const bangs = H.bangs; H.start(1 % bzr.sites.length); const fin = rsqForce("bus") && (H.play({ react: 0.5 }), rsq.log.slice(-1)[0].what);
        return { seat, wild: { steps: Object.keys(steps), nan, bangs, fin } };
      });
      check(`TR12 (${at}) from the seat: his whole truck shown in every step on the spot, the whole rescue driven, the seat given back`, s.seat.end === "end:done" && !s.seat.hid && !s.seat.view && !s.seat.chase && !s.seat.cab && s.seat.camOff < 20, s.seat);
      check(`TR12 (${at}) a wild finger for two minutes: no bang, nothing broken, and the next rescue goes to its end`, !s.wild.nan && !s.wild.bangs && s.wild.fin === "end:done", s.wild);
      const d = await ev("TR3 draws", () => { const H = __HR; H.start(0); rsqForce("bus"); const out = {}, own = () => [bzr.bus.g, ...bzr.folk, ...bzr.sites.flatMap(s => [s.ground, s.shelter]), bzr.puffMesh, bzr.kit.winch, bzr.kit.rope, bzr.kit.hook, bzr.kit.lock, bzr.kit.box, ...bzr.kit.mats, rsq.flare && rsq.flare.g, ...(rsq.hoops ? rsq.hoops.list : [])].filter(q => q && q.visible);
        const see = (n) => { const draw = () => { renderer.render(scene, camera); return renderer.info.render.calls; }, a = draw(), V = own(); V.forEach(q => { q.visible = false; }); const b = draw(); V.forEach(q => { q.visible = true; }); out[n] = { all: a, ours: a - b }; };
        H.step(120); see("call"); H.act({}); H.to("line"); see("station"); H.to("pull"); see("pull"); H.to("tow"); H.step(60); see("tow"); H.to("honk"); see("road"); H.act({}); H.play({}, m => m.k.phase === "pay" && m.k.payT > 5); see("home"); return out; });
      check(`TR3 (${at}) the rescue's own things are few draws (under 45) in every picture of it`, Object.values(d).every(q => q.ours < 45 && q.all > 0), d);
    }
    if (want(13)) {
      const c = await ev("TR13", () => { const H = __HR, S = __lp.state, out = [];
        for (let i = 0; i < bzr.sites.length; i++) for (const chase of [true, false]) for (const turn of [0, 90, 180, 270]) {
          H.start(i, undefined, undefined, chase); if (!rsqForce("bus")) { out.push({ i, chase, turn, bad: ["no call"] }); continue; }
          const bad = [], face = (p) => { S.heading = Math.atan2(-(p.x - S.x), -(p.z - S.z)) + turn * Math.PI / 180; S.speed = 0; bzr.auto = null; monSnapCamera(); }, look = (n) => { for (let q = 0; q < n; q++) { H.step(1); if (q > 1) bad.push(...H.clear()); } }; let seen = 0;
          face(rsq.m.site); look(60); if (H.ready()) seen++;
          for (const key of ["go", "back", "tow"]) {   // every hoop of both ways, and the box, met from that side
            if (key === "tow") { rsqJoin(rsq.m); mkStageTo(rsq.m, rsq.m.k, 8); H.step(2); }
            const m = rsq.m; if (!m) break;
            if (key === "back") { face(bzStation(m)); look(40); if (H.ready()) seen++; continue; }
            for (let g = 0; rsq.m === m && H.row() === key && m.way && g < 12; g++) { const p = m.way.pts[m.way.i]; if (!p) { H.step(1); continue; } face(p); look(40); if (H.ready()) seen++; bzPut(p.x, 0, p.z, S.heading); if (key === "go" && p.last) { H.step(40); break; } H.step(8); }
          }
          out.push({ i, chase, turn, seen, n: bad.length, bad: [...new Set(bad.map(q => q.join(" ")))].slice(0, 6) }); rsqEnd("left");
        } return out; });
      check(`TR13 (${at}) looking toward it, side on or away, in the chase and from the seat, at each place: at the call, every hoop of both ways and the box, the ring and the hoop as drawn are whole and clear of every control, and one moved from its place points the way`, c.every(q => q.seen > 5 && !q.bad.length), c.filter(q => !(q.seen > 5 && !q.bad.length)));
    }
    if (want(14)) {
      const r = await ev("TR14 ring", (i) => { const H = __HR, o = { n: 0, on: 0, worst: 99, away: 0, gates: 0, back: 0 }; H.start(i); rsqForce("bus"); H.act({ react: 0.1 });
        const see = () => { const m = rsq.m; if (!m) return; if (rsqShotOn() || !m.call) o.gates += __lp.gates.filter(g => g.mesh.visible).length;
          const ts = H.ready(), t = ts && ts[0]; if (!t || m.on || !(t.off2 > RSQ.lead.off)) return; camera.updateMatrixWorld(); const B = rsqBody(m); if (!B) return;
          o.n++; const d = Math.hypot(Math.max(B.x0 - t.x, 0, t.x - B.x1), Math.max(B.y0 - t.y, 0, t.y - B.y1)) - t.r; o.worst = Math.min(o.worst, +d.toFixed(1)); if (d < -t.r * 0.7) o.on++;   /* (landscape has no room for all of it over the truck: its lower edge may graze it, its middle never) */ const T = rsqPx(m.way && m.way.pts[m.way.i] || m.def.station(m), t.r); if ((t.x - T.x) * T.ux + (t.y - T.y) * T.uy < -t.r) o.away++; };
        H.to("tow", { react: 0.1 }); H.onFrame = see; H.step(150); H.play({ react: 1 }, m => H.row() === "free"); H.onFrame = null; rsqReset(); H.step(80); o.back = __lp.gates.filter(g => !g.mesh.visible).length; return o; }, land ? 0 : 1);
      check(`TR14 (${at}) from the pull to the road a ring moved off its thing never lies on his truck (its edge at most) nor back away from where he must go, and none of the sky's gold gates hangs in the picture (all back after)`, r.n > 0 && !r.on && !r.away && !r.gates && !r.back, r);
    }
    if (land && want(14)) {
      const c = await ev("TR14 camera", () => { const H = __HR, out = [], P = new THREE.Vector3(); for (const late of [0.1, 0.35, 0.6, 2]) { H.start(0); rsqForce("bus"); H.to("honk"); H.act({}); H.play({}, m => m.k.phase === "pay" && m.payShot);
          for (let g = 0; g < 200 && !(rsq.ease < 1); g++) H.step(1); H.step(Math.max(1, Math.round(late * 60 * RSQ.cam.t))); const ease = +rsq.ease.toFixed(2); H.step(1); P.copy(camera.position); const D = P.distanceTo(rsq.bP); rsqEnd("left");
          let worst = 0, first = null; for (let i = 0; i < 60; i++) { H.step(1); const d = P.distanceTo(camera.position); if (first === null) first = +d.toFixed(2); worst = Math.max(worst, d); P.copy(camera.position); } out.push({ late, ease, D: Math.round(D), first, worst: +worst.toFixed(2), most: +(D * 1.5 / (60 * RSQ.cam.t) * 1.15 + 0.5).toFixed(2), u: rsq.camU }); } return out; });
      check("TR14 a rescue ended while its last shot is still easing: the picture goes back to his own camera with no jump", c.some(q => q.ease < 1) && c.every(q => q.first < 1 && q.worst < q.most && !q.u), c);
      const b = await ev("TR14 cards", () => { const H = __HR; H.start(0); H.step(60); const o = { built: 0, put: 0, grown: 0 }, D = RSQ_DEFS.find(d => d.key === "bus"), b0 = D.build, w0 = D.world, u0 = window.updateScenery;
        D.build = () => { o.built++; b0(); }; D.world = (on) => { if (on) o.put++; w0(on); }; window.updateScenery = (x, z, f) => { if (f) o.grown++; u0(x, z, f); };
        for (let i = 0; i < 3; i++) { const r = el.menuBtn.getBoundingClientRect(); H.tap(r.left + r.width / 2, r.top + r.height / 2); o.open = menuOpen(); H.step(30); if (i === 0) o.behind = [o.built, o.put, bzr.bus.g.visible]; __lp.api.skipScreens(); H.step(30); }
        o.shown = bzr.bus.g.visible; D.build = b0; D.world = w0; window.updateScenery = u0; return o; });
      check("TR14 behind the open cards nothing is built or put out; back from them the bus is there and no tree is grown again", b.open && !b.behind[0] && !b.behind[1] && !b.behind[2] && b.shown && b.grown === 0, b);
      const w = await ev("TR14 way back", () => { const H = __HR, S = __lp.state, out = []; for (let i = 0; i < bzr.sites.length; i++) for (const d of [32, 100]) for (let j = 0; j < 8; j++) { H.start(i); rsqForce("bus"); H.to("line"); if (H.row() !== "line") { out.push({ i, d, j, at: H.row() }); continue; }
          const a = j * Math.PI / 4, B = bzr.bus; rsqStationOff(rsq.m); bzPut(B.x + Math.cos(a) * d, 0, B.z + Math.sin(a) * d, a * 3); monSnapCamera(); H.step(60); let near = 99, taps = 0, t = 0; H.onFrame = () => { near = Math.min(near, bzBusD(S.x, S.z)); };
          while (rsq.m && !rsq.m.on && t < 30) { if (H.ready()) { taps++; H.act({ react: 0.1 }); } H.step(1); t += 1 / 60; } H.onFrame = null; out.push({ i, d, j, on: !!rsq.m && rsq.m.on, near: +near.toFixed(1), taps, t: +t.toFixed(1) }); }
        return out; });
      const wok = q => q.on && q.near >= 5.5 && q.taps <= 2;
      check("TR14 from eight sides of the bus, near and far, the ring back takes him round it to the spot: on it in a tap or two, his truck never into the bus", w.length > 0 && w.every(wok), { bad: w.filter(q => !wok(q)), nearest: Math.min(...w.map(q => q.near)), longest: Math.max(...w.map(q => q.t)) });
    }
    const nan = await page.evaluate(() => [...new Set(__nanBlips)].slice(0, 4));
    check(`TR (${at}) no page error, no sound asked for with a broken number`, !(errors || []).length && !nan.length, { errors: (errors || []).slice(0, 4), nan });
    if (ctx) await ctx.close().catch(() => {}); else await page.close();
  }
};
