"use strict";
// THE SPEEDBOAT'S SHIP RESCUE (v279, rescuekit.js + boatrescue.js), played by real touches on the iPad both ways.
//   BR1  the call comes by itself in free play; ignored, it goes quiet, leaves nothing, and calls again
//   BR2  a whole competent rescue: the ten steps in order, no bang, about two minutes (no wait over 4 s, no pull over 5 s)
//   BR3  everything he must touch, every step: on the screen, clear of every button; zero text; few draws
//   BR4  hands off after joining: never fails, never sticks, the ship is brought in; it never reaches the rocks
//   BR5  he drives away at every step: it ends quietly, nothing left, and it re-arms
//   BR6  a bang at every step: the ship and its crew untouched, and the rescue goes on to its end
//   BR7  every other way out (eject, the picker, another vehicle): nothing left, the bridge comes down
//   BR8  the places: ship, rocks and quay on water, clear of every solid; the rocks turn him aside at full speed
//   BR9  from the seat, and the seat given back; a wild finger for two minutes never bangs or sticks it
//   BR10 never forced on him at his other boat games; the jet-ski does not break in
//   BR12 the ring and the hoop he must tap, as drawn: clear of every control whichever way he looks, chase and seat
//   BR13 the drawbridge: bells before it moves, and no road car drawn in the air while it is up
//   BR15 at the ship: his boat, the ship and the rocks all in the picture
//   BR16 his whole boat in the safe part of the screen in every frame of the shots and on the way out of them
//   BR14 put far away with the ship in tow: it ends quietly
//   BR11 the drag is still his: a drag that starts on a hoop steers, joins nothing; a tap on it goes
const { fakeTouchInstall } = require("./noisy_drive.js");
const { heliRescueInstall } = require("./heli_rescue_play.js");
const { boatRescueInstall } = require("./boat_rescue_play.js");
const { fastSkip } = require("./harness_tiers.js");
const STEPS = ["out", "along", "throw", "tie", "turn", "pull", "tow", "bridge", "in", "loose"];
module.exports = async function boatRescueChecks({ newPage, check, beat }) {
  for (const [W, HH] of [[1024, 768], [820, 1180]]) {
    const at = `${W}x${HH}`, { page, ctx, errors } = await newPage(W, HH), tick = () => { if (beat) beat(); };
    await page.evaluate(fakeTouchInstall); await page.evaluate(heliRescueInstall); await page.evaluate(boatRescueInstall);
    await page.evaluate(() => { __lp.noRender = true; });
    await page.evaluate(() => { const o = synthBlip; window.__nanBlips = []; window.synthBlip = function (...a) { if (a.some(q => q !== undefined && typeof q !== "string" && !Number.isFinite(q))) { __nanBlips.push(new Error().stack.split("\n").slice(2, 5).map(l => l.trim().replace(/\(.*\/js\//, "(")).join(" < ")); return; } return o(...a); }; });
    const land = W > HH;
    // (iterating, never the gate) BR_ONLY=5,7: those groups alone
    const lean = !land && fastSkip("boat_rescue_checks", "BR4 to BR7 in portrait", "nothing in them depends on the screen's shape, and landscape asks them all");
    const want = (n) => !(lean && n >= 4 && n <= 7) && (!process.env.BR_ONLY || process.env.BR_ONLY.split(",").includes(String(n)));
    if (land && want(8)) {
      const W3 = await page.evaluate(() => bre.sites.map(Q => {
        const H = __HR, S = __lp.state; H.start(); breSet(Q); const dry = [], near = [];
        const clear = (n, x, z, r) => { for (let i = 0; i < 16; i++) for (const k of [0, 0.5, 1]) { const px = x + Math.cos(i * Math.PI / 8) * r * k, pz = z + Math.sin(i * Math.PI / 8) * r * k; if (!boatWaterAt(px, pz)) { dry.push(n); return; } if (solidCol(px, pz, TUNE.waterLevel - 0.5, TUNE.waterLevel + 14, 2, SOLID.BOAT)) { near.push(n); return; } } };
        clear("rocks", Q.x, Q.z, BRQ.rocks.r + 90); clear("berth", BRQ.berth[0], BRQ.berth[1] + 6, 20); clear("lift", BRQ.lift[0], BRQ.lift[1], 40);
        // the boat's way to the ship and home, from the marina
        const m = { x: S.x, z: S.z }, e = { x: Q.x + bre.a.x * 120, z: Q.z + bre.a.z * 120 }, lift = { x: BRQ.lift[0], z: BRQ.lift[1] }, inn = { x: BRQ.berthIn[0], z: BRQ.berthIn[1] };
        const legs = [[m, e], [e, lift], [lift, inn]].map(([a, b]) => { const r = breRoute(a, b); let p = a, ok = true, L = 0; for (const q of r) { ok = ok && breOpen(p, q); L += Math.hypot(q.x - p.x, q.z - p.z); p = q; } return { ok, L: Math.round(L), n: r.length }; });
        return { where: Q.where, dry, near, legs };
      })), w = { dry: W3.flatMap(q => q.dry.map(n => q.where +  + n)), near: W3.flatMap(q => q.near.map(n => q.where +  + n)), legs: W3.flatMap(q => q.legs.map(l => ({ where: q.where, ...l }))) };
      const f = await page.evaluate(() => { const H = __HR, S = __lp.state; rsq.off = true; const out = [];
        for (const Q of bre.sites) for (let a = 0; a < 8; a++) { H.start(); const c = Math.cos(a * 0.785), q = Math.sin(a * 0.785); S.x = Q.x + c * 170; S.z = Q.z + q * 170; S.heading = Math.atan2(c, q); S.speed = 60; H.bangs = 0; H.down(innerWidth / 2, innerHeight * 0.75); let inn = 9, jump = 0, px = S.x, pz = S.z; for (let i = 0; i < 480; i++) { if (i === 300) H.move(innerWidth * 0.8, innerHeight * 0.75); H.step(1); for (const [x, z, r] of BRQ.rocks.list) inn = Math.min(inn, Math.hypot(S.x - Q.x - x, S.z - Q.z - z) - r); jump = Math.max(jump, Math.hypot(S.x - px, S.z - pz)); px = S.x; pz = S.z; } H.up(); const d0 = [S.x, S.z]; H.down(innerWidth / 2, innerHeight * 0.75); H.step(1); H.move(innerWidth * 0.8, innerHeight * 0.75); H.step(360); H.up(); out.push({ where: Q.where, a, bang: H.bangs, inn: +inn.toFixed(1), jump: +jump.toFixed(1), goes: Math.hypot(S.x - d0[0], S.z - d0[1]) > 8 }); }
        rsq.off = false; return out; });
      tick(); console.log("BR8 " + JSON.stringify({ w, f }));
      check("BR8 the rocks, the quay's berth and the bridge's waiting place are on open water, clear of every solid, and every leg of the way is open", !w.dry.length && !w.near.length && w.legs.every(q => q.ok), w);
      check("BR8 driven at the rocks at full speed from eight sides: turned aside, never a bang, never inside them, no leap, and he drives on", f.every(q => !q.bang && q.inn > 1 && q.jump < 5 && q.goes), f);
    }
    if (land && want(1)) {
      const r = await page.evaluate(() => {
        const H = __HR, S = __lp.state; H.start(); let t = 0; const cs = flags.rsqCalls || 0;
        while (t < 60 && !rsq.m) { if (Math.round(t * 60) % 300 === 0) { H.down(innerWidth / 2, innerHeight * 0.8); } if (Math.round(t * 60) % 300 === 90) H.up(); H.step(1); t += 1 / 60; } H.up();
        const first = rsq.m ? +t.toFixed(1) : null, strip = !document.getElementById("mkStrip").classList.contains("mkHidden"), d = rsq.m ? Math.round(rsq.m.d0) : 0;
        let q = 0; while (rsq.m && q < 40) { H.step(1); q += 1 / 60; }
        const left = H.leaves(), ends = rsq.log.slice(-1)[0]; let a = 0; while (!rsq.m && a < 130) { H.step(1); a += 1 / 60; }
        return { first, d, strip, q: +q.toFixed(1), left, ends, again: rsq.m ? +a.toFixed(1) : null, bangs: H.bangs, calls: (flags.rsqCalls || 0) - cs };
      });
      tick(); console.log("BR1 " + JSON.stringify(r));
      check("BR1 the call comes by itself within a minute of free play, shows no strip, ignored it goes quiet by itself leaving nothing, and calls again", r.first !== null && !r.strip && r.ends.what === "end:ignored" && !r.left.length && r.again !== null && !r.bangs, r);
    }
    if (land && want(10)) {
      const g = await page.evaluate(() => {
        const H = __HR, S = __lp.state, out = {}, sit = (x, z) => { H.start(); S.x = x; S.z = z; S.speed = 0; rsq.wait = 0; };
        const none = () => { let t = 0; while (t < 40 && !rsq.m) { rsq.wait = Math.min(rsq.wait, -20); H.step(1); t += 1 / 60; } const q = !rsq.m; if (rsq.m) rsqEnd("left"); return q; };
        sit(HB.ramp.x + 60, HB.ramp.z - 40); out.ramp = none(); sit(1450, -6070); out.lock = none();
        sit(fire.x + 120, fire.z - 60); out.fireOn = boatCannonCan(); out.fire = none();
        __lp.api.setVehicle("yacht"); __lp.api.spawnAt(1, 1); H.step(20); yacht.tender = false; const y = yachtGarageMouth(); sit(y.x, y.z);   // (the yacht at its berth: it is built when he first takes it)
        out.garageOn = yachtGarageCan(); out.garage = none();
        H.near(500); sea.ski.state = "race"; out.ski = !BRQ.x && rsqDefNow().playing(); sea.ski.state = "away";
        // up already, and he makes for the ramp: it goes quiet
        H.near(500); H.call(); rsq.m.forced = false; const up = !!rsq.m; S.x = HB.ramp.x + 90; S.z = HB.ramp.z - 60; H.step(3); out.quiet = up && !rsq.m && /end:(ignored|left)/.test(rsq.log.slice(-1)[0].what); out.left = H.leaves();
        // the jet-ski's race does not start while a ship calls, and does after
        H.start(); S.x = 1300; S.z = -7300; S.heading = 0; S.speed = 40; H.call(); sea.ski.cool = 0; H.down(innerWidth / 2, innerHeight * 0.75); H.step(60); out.skiHeld = sea.ski.state === "away"; rsqEnd("left"); S.x = 1300; S.z = -7300; H.step(30); out.skiAfter = sea.ski.state === "race"; H.up(); return out;
      });
      tick(); console.log("BR10 " + JSON.stringify(g));
      check("BR10 at the ski jump, the lock, the fire and the yacht's garage nothing calls him away; a call that is up goes quiet when he makes for one; the jet-ski waits for the ship", g.ramp && g.lock && g.fire && g.fireOn && g.garage && g.garageOn && g.ski && g.quiet && !g.left.length && g.skiHeld && g.skiAfter, g);
    }
    if (want(11)) {
      const d = await page.evaluate(() => {
        const H = __HR, S = __lp.state, out = {}; H.near(600); H.call(); H.step(30);
        let t = H.ready()[0]; const h0 = S.heading; H.down(t.x, t.y); H.step(2); for (let i = 1; i <= 20; i++) { H.move(t.x + i * 8, t.y); H.step(1); } H.step(40); out.steers = Math.abs(wrapPi(S.heading - h0)) > 0.15; out.moves = S.speed > 10; out.call = !!rsq.m && rsq.m.call && !bre.auto; H.up(); H.step(5);
        H.near(600); H.call(); H.step(30); t = H.ready()[0]; H.tap(t.x, t.y); H.step(30); out.tap = !!rsq.m && !rsq.m.call && !!bre.auto && S.speed > 5;
        // a finger down on the water drives, whatever the rescue is doing, and the burst is still the burst
        H.down(innerWidth * 0.5, innerHeight * 0.85); H.step(2); out.his = !bre.auto; H.step(60); H.move(innerWidth * 0.5, innerHeight * 0.45); const b = flags.boatBursts || 0; H.step(20); out.burst = (flags.boatBursts || 0) > b; H.up(); rsqEnd("left");
        // (v281) the bridge's own ring, and the ring back to a step at the ship: a drag from either is his steering too
        const drag = (t) => { const h = S.heading; H.down(t.x, t.y); H.step(2); for (let i = 1; i <= 20; i++) { H.move(t.x + (t.x > innerWidth / 2 ? -8 : 8) * i, t.y); H.step(1); } H.step(40); const r = Math.abs(wrapPi(S.heading - h)) > 0.15; H.up(); H.step(5); return r; };
        H.reach("bridge"); t = H.ready()[0]; out.bridge = !!t && drag(t) && !bre.bridge;
        H.reach("along"); { const R = rsqRect(); for (let k = 0; k < 3 && rsq.m && (rsq.m.on || rsq.m.gl); k++) { H.down(R.x0 + 8, R.y1 - 8); H.step(4); H.up(); H.step(10); } H.step(60); } t = H.ready()[0]; out.back = !!t && !rsq.m.on && drag(t) && !!rsq.m && !rsq.m.on && !rsq.m.gl; if (rsq.m) rsqEnd("left"); return out;
      });
      tick(); console.log(`BR11 ${at} ` + JSON.stringify(d));
      check(`BR11 (${at}) the drag is his: one that starts on a hoop steers and joins nothing, a tap on it goes, and his finger on the water always takes the wheel, burst and all`, Object.values(d).every(Boolean), d);
    }
    if (want(2)) {
      const p = await page.evaluate(() => {
        const H = __HR, S = __lp.state; H.start(); H.call(); H.hold = 0;
        const o = { steps: [], wait: 0, waitAt: "", bad: [], text: [], t0: S.gameT, at: {}, gap: Infinity, sea: 0 }; let idle = 0, n = 0;
        const boxes = () => Object.keys(BUTTONS).map(id => el[id]).filter(e => e && !e.classList.contains("hidden") && e.offsetWidth > 0).map(e => { const r = e.getBoundingClientRect(); return { id: e.id, x0: r.left, y0: r.top, x1: r.right, y1: r.bottom }; });
        H.onFrame = () => {
          const m = rsq.m; if (!m) return; const k = m.k, key = k.rows[k.i].key; n++;
          if (o.at[key] === undefined) { o.at[key] = +(S.gameT - o.t0).toFixed(1); o.steps.push(key); }
          if (key === "pull" && m.s.pull > 0 && m.s.pull < 1 && S.touching) o.rev = Math.max(o.rev || 0, engineLevelNow());
          o.gap = Math.min(o.gap, H.shipGap()); if (n % 10 === 0 && !m.s.moor && !boatWaterAt(m.s.x, m.s.z)) o.sea++;
          const rd = H.ready(), last = key === "loose" && k.phase === "pay"; idle = rd || S.touching || last || m.call ? 0 : idle + 1 / 60; if (idle > o.wait) { o.wait = idle; o.waitAt = key; }
          if (rd && n % 6 === 0) { const B = boxes(); for (const t of rd) { const r = Math.min(48, mkTR(t)); if (t.x - r < 0 || t.y - r < 0 || t.x + r > innerWidth || t.y + r > innerHeight) o.bad.push([key, "off", Math.round(t.x), Math.round(t.y)]); for (const b of B) { const d = Math.hypot(Math.max(b.x0 - t.x, 0, t.x - b.x1), Math.max(b.y0 - t.y, 0, t.y - b.y1)); if (d < r) o.bad.push([key, b.id, Math.round(d)]); } } }
          if (rd && !S.touching && n % 3 === 0) o.bad.push(...H.clear());
          if (n % 30 === 0) { const s = [...document.querySelectorAll("#mkStrip, #mkLayer, #mkGhost")].map(e => e.textContent.trim()).join(""); if (s) o.text.push(s.slice(0, 40)); }
        };
        H.play({ react: 1.3 }); H.onFrame = null;
        o.total = +(S.gameT - o.t0).toFixed(1); o.hold = +(H.hold || 0).toFixed(2); o.wait = +o.wait.toFixed(2); o.gap = +o.gap.toFixed(1); o.bangs = H.bangs; o.end = rsq.log.slice(-1)[0]; o.bad = o.bad.slice(0, 12);
        o.solid = 0; for (const g of [bre.ship, bre.rocks, bre.quay, bre.rope, bre.buoy, ...bre.folk]) g.traverse(q => { if ((q.isMesh || q.isInstancedMesh) && !(q.userData.noSolid && q.userData.noShatter)) o.solid++; });
        o.arcs = sea.fboat.state === "show" || !!flags.fireboatShows; let q = 0; H.down(innerWidth / 2, innerHeight * 0.8); while (rsq.after && q < 60) { H.step(1); q += 1 / 60; } H.up(); H.step(200); o.left = H.leaves(); return o;
      });
      tick(); console.log(`BR2 ${at} ` + JSON.stringify(p));
      check(`BR2 (${at}) a whole competent rescue by real touches: the ten steps in order, the ship safe at the quay, no bang, his engine roaring in the pull, nothing left once he drives off`, JSON.stringify(p.steps) === JSON.stringify(STEPS) && p.end.what === "end:done" && !p.bangs && !p.left.length && !p.solid && p.arcs && p.rev > 0.8, p);
      check(`BR2 (${at}) brisk: about two minutes (${p.total} s), no wait over 4 s (${p.wait} s, ${p.waitAt}), no pull over 5 s (${p.hold} s)`, p.total < 150 && p.wait <= 4 && p.hold <= 5, { total: p.total, wait: p.wait, waitAt: p.waitAt, hold: p.hold });
      check(`BR2 (${at}) the ship never comes within 5 m of the rocks, and is on water all the way home`, p.gap >= 5 && !p.sea, { gap: p.gap, dry: p.sea });
      check(`BR3 (${at}) every ring and hoop he must touch, as drawn, is whole on the screen and clear of every button, the strip and the dials, every step; zero text`, !p.bad.length && !p.text.length, { bad: p.bad, text: p.text });
    }
    if (want(12)) {
      const c = await page.evaluate(() => { const H = __HR, S = __lp.state, out = [];
        const look = (key) => { for (const chase of [true, false]) { let seen = 0; const bad = [];
          __lp.api.setView(chase);
          for (let g = 0; g < 12; g++) { const m = rsq.m; if (!m || H.row() !== key) break; const w = m.way, p = w && w.pts[w.i] ? w.pts[w.i] : H.placeOf(m), i = w ? w.i : -1, x = S.x, z = S.z;
            for (const turn of [0, 90, 180, 270]) { S.heading = Math.atan2(-(p.x - x), -(p.z - z)) + turn * Math.PI / 180; S.x = x; S.z = z; S.speed = 0; if (m.s.tow) breTowOn(m); for (let n = 0; n < 40; n++) { m.k.idle = 0; H.step(1); if (rsq.m !== m || H.row() !== key) break; if (n > 1) { if (H.ready()) seen++; bad.push(...H.clear()); } } }
            if (!w || i + 1 >= w.pts.length || rsq.m !== m) break;   // on to the next hoop, but never through the last of them: the other view looks at these too
            S.x = p.x; S.z = p.z; if (m.s.tow) breTowOn(m); H.step(12); }
          out.push({ key, chase, seen, n: bad.length, bad: [...new Set(bad.map(q => q.join(" ")))].slice(0, 6) }); } };
        H.start(); H.call(); look("out");   // the call itself, from the marina
        for (const key of ["out", "tow", "bridge", "in"]) { if (rsq.m) rsqEnd("left"); if (!H.reach(key)) { out.push({ key, bad: ["not reached"] }); continue; } look(key); }
        if (rsq.m) rsqEnd("left"); __lp.api.setView(true); return out; });
      tick(); console.log(`BR12 ${at} ` + JSON.stringify(c));
      check(`BR12 (${at}) looking toward it, side on or away, in the chase and from the seat: at the call, the hoops of every leg and the bridge, the ring and the hoop as drawn are whole and clear of every control, and one moved from its place points the way`, c.every(q => q.seen > 20 && !q.bad.length), c.filter(q => !(q.seen > 20 && !q.bad.length)));
    }
    if (want(15)) {
      // the picture at the ship: the camera close by, and his boat, the ship and the rocks all in it, his boat a fair size
      const v = await page.evaluate(() => ["throw", "tie", "turn", "pull"].map(key => {
        const H = __HR, S = __lp.state, got = H.reach(key); H.step(70); if (key === "pull") { while (rsq.m.s.pull < 0.5) { rsq.m.s.pull += 1 / 156; H.step(1); } }
        const P = (x, y, z) => { const p = new THREE.Vector3(x, y, z).project(camera); return { x: Math.round((p.x + 1) / 2 * innerWidth), y: Math.round((1 - p.y) / 2 * innerHeight), z: p.z }; }, m = rsq.m, w = TUNE.waterLevel, h = S.heading;
        const ps = { boat: P(S.x, w + 1, S.z), ship: P(m.s.x, w + 5, m.s.z), rocks: P(m.site.x, w + 8, m.site.z) }, a = P(S.x - Math.sin(h) * 6, w, S.z - Math.cos(h) * 6), b = P(S.x + Math.sin(h) * 6, w, S.z + Math.cos(h) * 6);
        const r = { key, got, held: m.on, far: Math.round(camera.position.distanceTo(new THREE.Vector3(S.x, S.y, S.z))), up: Math.round(camera.position.y - w), px: Math.round(Math.hypot(a.x - b.x, a.y - b.y)), ps, inn: Object.values(ps).every(q => q.z < 1 && q.x > 0 && q.x < innerWidth && q.y > 0 && q.y < innerHeight * 0.85) }; rsqEnd("left"); return r;
      }));
      tick(); console.log(`BR15 ${at} ` + JSON.stringify(v));
      check(`BR15 (${at}) throw, tie, turn and pull: his boat, the ship and the rocks are all in the picture, seen from close by`, v.every(q => q.got && q.held && q.inn && q.up > 3 && q.far < 260) && v[3].px > 40, v);
    }
    if (want(16)) {
      // his whole boat in the safe part of the screen (off the dash, clear of the buttons), in every frame of the shots: from
      // the throw to the pull's end, on the way back to the chase as the tow's ring comes, and at the quay
      const v = await page.evaluate(() => {
        const H = __HR, S = __lp.state, V = new THREE.Vector3(), B = BRQ.body, out = {}; H.near(420); H.call(); H.to("throw");
        const box = () => { const s = Math.sin(S.heading), c = Math.cos(S.heading), b = [1e9, -1e9, 1e9, -1e9]; let z = true; for (const f of [-B[2], B[2]]) for (const r of [-B[0], B[0]]) for (const y of [0, 2]) { V.set(S.x + s * f + c * r, S.y + y, S.z + c * f - s * r).project(camera); z = z && V.z < 1; const x = (V.x + 1) / 2 * innerWidth, q = (1 - V.y) / 2 * innerHeight; b[0] = Math.min(b[0], x); b[1] = Math.max(b[1], x); b[2] = Math.min(b[2], q); b[3] = Math.max(b[3], q); } return z ? b : null; };
        let px = null; H.onFrame = () => {
          const m = rsq.m; const was = px; px = null; if (!m || S.exploding) return; const key = H.row(); if (!["throw", "tie", "turn", "pull", "tow", "loose"].includes(key) || (m.k.phase === "pay" && m.payShot)) return;
          if (key === "loose" ? !(m.on && rsq.camU >= 1) : key === "tow" && m.way.go) return;
          const R = rsqRect(), b = box(), o = out[key] || (out[key] = { n: 0, bad: 0, over: 0, at: null, jump: 0 }), over = b ? Math.max(R.x0 - b[0], b[1] - R.x1, R.y0 - b[2], b[3] - R.y1) : 999; o.n++;
          if (over > 0) { o.bad++; if (over > o.over) { o.over = Math.round(over); o.at = [b && b.map(Math.round), [R.x0, R.x1, R.y0, R.y1].map(Math.round), +rsq.camU.toFixed(2), +m.s.pull.toFixed(2)]; } }
          const c = b && [(b[0] + b[1]) / 2, (b[2] + b[3]) / 2]; if (c && was && was.key === key) o.jump = Math.max(o.jump, Math.round(Math.hypot(c[0] - was.c[0], c[1] - was.c[1]))); px = c && { key, c };
        };
        H.to("tow"); H.step(120); H.to("loose"); H.step(60); H.onFrame = null; rsqEnd("left"); return out;
      });
      tick(); console.log(`BR16 ${at} ` + JSON.stringify(v));
      check(`BR16 (${at}) his whole boat is in the safe part of the screen in every frame at the ship, as the tow's ring comes and at the quay, and never leaps across it`, ["throw", "tie", "turn", "pull", "tow", "loose"].every(k => v[k] && v[k].n > 20 && !v[k].bad && v[k].jump < 15), v);
    }
    if (land && want(13)) {
      // the drawbridge for the ship: bells and lamps first, and no road car ever drawn over a span that is not there
      const g = await page.evaluate(() => {
        const H = __HR, S = __lp.state, b = harbor.bridge, T = harbor.traffic, M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), K = new THREE.Vector3(), runs = [];
        for (const [name, x0] of [["on the spans", HB_TOWER_X[0] + 40], ["at the line", HB_TOWER_X[0] - 30]]) {
          H.near(420); H.call(); const got = H.to("bridge"); T.cars.forEach((c, i) => { c.x = x0 + i * 26; }); H.step(1);
          const o = { name, got, warn: 0, air: 0, onAtLift: null, max: 0, jump: 0 }; breLift(rsq.m); o.state = b.state; o.lamps = b.hornT > 0;
          let px = T.cars.map(c => c.x);
          for (let i = 0; i < 900; i++) {
            H.step(1); if (b.state === "warn" && b.open <= 0) o.warn++; o.max = Math.max(o.max, b.open);
            const over = (x) => x > HB_TOWER_X[0] + 13 && x < HB_TOWER_X[1] - 13;
            if (o.onAtLift === null && b.state === "lifting") o.onAtLift = T.cars.filter(c => over(c.x)).length;
            if (b.open > 0.02) for (let k = 0; k < T.cars.length; k++) { T.mesh.getMatrixAt(k, M); M.decompose(P, Q, K); if (over(P.x) && K.x > 0.01) o.air++; }
            if (i === 700) o.wait = T.cars.filter((c, k) => Math.abs(c.x - px[k]) < 0.001 && (c.dir > 0 ? c.x < HB_TOWER_X[0] - 20 && c.x > HB_TOWER_X[0] - 90 : c.x > HB_TOWER_X[1] + 20 && c.x < HB_TOWER_X[1] + 90)).length;
            T.cars.forEach((c, k) => { const d = Math.abs(c.x - px[k]); if (d < 500) o.jump = Math.max(o.jump, d); }); px = T.cars.map(c => c.x);
          }
          o.warn = +(o.warn / 60).toFixed(2); o.jump = +o.jump.toFixed(2); if (rsq.m) rsqEnd("left"); let t = 0; while (b.open > 0 && t < 900) { H.step(1); t++; } H.step(2);
          o.back = T.cars.every((c, k) => { T.mesh.getMatrixAt(k, M); M.decompose(P, Q, K); return K.x > 0.9; }); runs.push(o);
        }
        // and driven for real, tapped at once or never tapped: the spans are up before the boat and the ship are under them
        for (const tap of [true, false]) {
          H.near(420); H.call(); const got = H.to("bridge"); let least = 1, under = 0; if (tap) H.act({ react: 0.1 });
          H.onFrame = () => { const m = rsq.m; if (!m || !m.s.tow) return; if (Math.abs(m.s.z - HB_ROAD_Z) < BRQ.ship.len / 2 + 6) { under++; least = Math.min(least, b.open); } };
          const t0 = S.gameT; if (tap) H.play({ react: 0.5, max: 120 }, m => m.k.i >= 8 && m.s.z > HB_ROAD_Z + BRQ.ship.len); else { while (rsq.m && S.gameT - t0 < 200 && rsq.m.s.z < HB_ROAD_Z + BRQ.ship.len) H.step(1); }
          H.onFrame = null; runs.under = (runs.under || []).concat({ tap, got, under, least: +least.toFixed(2) }); if (rsq.m) rsqEnd("left"); H.step(600);
        }
        return { runs, under: runs.under };
      });
      tick(); console.log("BR13 " + JSON.stringify(g));
      check("BR13 the drawbridge rings its bells and lights its lamps before it moves, the cars on it drive off first, none is ever drawn in the air, and one that comes later waits at the line; they are all back after", g.runs.every(q => q.got && q.state === "warn" && q.lamps && q.warn >= 2.5 && q.warn <= 3.6 && q.max > 0.9 && !q.onAtLift && !q.air && q.jump < 3 && q.back) && g.runs[1].wait > 0, g);
      check("BR13 tapped or left to open by itself, the drawbridge is well up before the ship is under it", g.under.every(q => q.got && q.under > 0 && q.least > 0.8), g.under);
    }
    if (land && want(14)) {
      const f = await page.evaluate(() => ["tow", "bridge", "in", "loose"].map(key => {
        const H = __HR, S = __lp.state, got = H.reach(key), tow = !!rsq.m && rsq.m.s.tow; S.x = 2500; S.z = -8300; H.step(6);
        const end = rsq.log.slice(-1)[0], r = { key, got, tow, end: end && end.what, on: !!rsq.m, rope: bre.rope.visible }; H.step(300); r.left = H.leaves(); r.wait = Math.round(rsq.wait); r.bangs = H.bangs; return r;
      }));
      tick(); console.log("BR14 " + JSON.stringify(f));
      // (at `loose` the ship lies at the quay, nothing on the line: the kit's own way of leaving)
      check("BR14 put far away with the ship on his line: the rescue ends at once and quietly, no line across the harbour, nothing left, and it will call again", f.every(q => q.got && !q.on && (q.key === "loose" ? !q.tow && q.end === "end:away" : q.tow && q.end === "end:left") && !q.rope && !q.left.length && q.wait > 0 && !q.bangs), f);
    }
    if (want(4)) {
      const h = await page.evaluate(() => { const H = __HR, S = __lp.state; H.start(); H.call(); H.act({ react: 0.5 }); const t0 = S.gameT; let worst = 0, last = "", since = 0, gap = Infinity; while (rsq.m && S.gameT - t0 < 1500) { H.step(1); if (rsq.m) gap = Math.min(gap, H.shipGap()); const k = H.row() + (rsq.m && rsq.m.way ? rsq.m.way.i : ""); if (k !== last) { last = k; since = S.gameT; } worst = Math.max(worst, S.gameT - since); } return { t: Math.round(S.gameT - t0), worst: Math.round(worst), end: rsq.log.slice(-1)[0], bangs: H.bangs, gap: +gap.toFixed(1) }; });
      // and called, joined, and left to drift for a quarter of an hour (the help off): it lies still short of the rocks
      const l = await page.evaluate(() => { const H = __HR; H.near(420); H.call(); rsqJoin(rsq.m); rsq.m.s.t = 900; H.step(5); const g = H.shipGap(); rsqEnd("left"); return +g.toFixed(1); });
      tick(); console.log(`BR4 ${at} ` + JSON.stringify({ h, l }));
      check(`BR4 (${at}) joined and then left alone, the help does every step with him: the ship in, no bang, no step stuck, and the ship never at the rocks, however long`, h.end.what === "end:done" && !h.bangs && h.worst < 90 && h.gap >= 5 && l >= 5, { h, l });
    }
    if (want(5)) {
      const a = await page.evaluate((STEPS) => STEPS.map((key) => {
        const H = __HR, S = __lp.state; const got = H.reach(key), on = !!rsq.m && rsq.m.on;
        if (on) { const R = rsqRect(); for (let k = 0; k < 2; k++) { H.down(R.x0 + 8, R.y1 - 8); H.step(4); H.up(); H.step(10); } H.step(150); }
        const off = !!rsq.m && !rsq.m.on; let t = 0;
        // his own finger, off and away (from the harbour's steps out to sea, by the mouth): put on open water a way off, as a long drive leaves him
        H.down(innerWidth / 2, innerHeight * 0.8); H.step(30); if (rsq.m) { S.x = 2500; S.z = -8300; bre.trail.length = 0; if (rsq.m.s.tow) breTowOn(rsq.m); } while (rsq.m && t < 60) { H.step(1); t += 1 / 60; } H.up();
        const end = rsq.log.slice(-1)[0]; H.step(300); return { key, got, on, off, end: end && end.what, left: H.leaves(), wait: Math.round(rsq.wait), bangs: H.bangs };
      }), STEPS);
      tick(); console.log(`BR5 ${at} ` + JSON.stringify(a));
      const ok = (q) => q.got && q.off && q.end === "end:away" && !q.left.length && q.wait > 0 && q.wait <= 81 && !q.bangs;
      check(`BR5 (${at}) he drives away at each of the ten steps: it ends by itself, nothing is left, and it will call again`, a.every(ok), a.filter(q => !ok(q)));
    }
    if (want(6)) {
      const b = await page.evaluate((STEPS) => STEPS.map((key) => {
        const H = __HR, S = __lp.state; const got = H.reach(key); if (key === "pull") { rsq.m.s.pull = 0.5; H.step(2); }
        const s0 = { x: rsq.m.s.x, z: rsq.m.s.z }; shatterAround(S.x, S.y, S.z); boat.crashCool = 0; boatCrash(); let bang = false, safe = true, n = 0;
        while (S.exploding && n < 900) { H.step(1); n++; const m = rsq.m; if (!m) { safe = false; break; } bang = bang || m.bang; if (!bre.ship.visible || bre.crew.some(c => !c.visible || c.position.y < 3.8) || Math.hypot(m.s.x - s0.x, m.s.z - s0.z) > 40) safe = false; }
        H.play({ react: 0.5, max: 300 }); return { key, got, bang, safe, back: !S.exploding, end: rsq.log.slice(-1)[0].what, bangs: H.bangs };
      }), STEPS);
      tick(); console.log(`BR6 ${at} ` + JSON.stringify(b));
      const ok = (q) => q.got && q.safe && q.back && q.end === "end:done" && q.bang && q.bangs <= 1;
      check(`BR6 (${at}) a bang at each of the ten steps: the ship and its crew are untouched, and the rescue goes on to its happy end`, b.every(ok), b.filter(q => !ok(q)));
    }
    if (want(7)) {
      const x = await page.evaluate(() => ["eject", "picker", "vehicle"].flatMap(way => ["out", "pull", "in"].map(key => {
        const H = __HR; const got = H.reach(key);
        let went = true; if (way === "eject") { const r = el.ejectBtn.getBoundingClientRect(); H.tap(r.left + r.width / 2, r.top + r.height / 2); went = eject.active; } else if (way === "picker") openPickerAnywhere(); else { __lp.api.setVehicle("prop"); __lp.api.spawnAt(0, 0); }
        const now = !rsq.m; H.step(30); const left = H.leaves(), own = way === "vehicle" && (bre.rocks.visible || bre.quay.visible); __lp.api.skipScreens(); if (eject.active) ejectRestore(); return { way, key, got, went, now, left, own };
      })));
      tick(); const ok = (q) => q.got && q.went && q.now && !q.left.length && !q.own;
      check(`BR7 (${at}) eject, the picker and another vehicle (a boat has no house button), at three steps each: over that frame, nothing left (the rocks and the quay are the speedboat's alone)`, x.every(ok), x.filter(q => !ok(q)));
    }
    if (want(9)) {
      const s = await page.evaluate(() => {
        const H = __HR, S = __lp.state; H.near(420, false); H.call(); let hid = 0, helm = 0; H.onFrame = () => { const m = rsq.m; if (m && m.on && rsq.camU >= 1) { if (!vehicleModel.visible) hid++; if (boat.helm && boat.helm.visible) helm++; } };
        H.play({ react: 0.6 }); H.onFrame = null; H.step(120); const seat = { end: rsq.log.slice(-1)[0].what, hid, helm, view: S.viewChase, chase: el.hud.classList.contains("chase"), back: !!boat.helm && boat.helm.visible, camOff: Math.round(camera.position.distanceTo(new THREE.Vector3(S.x, S.y, S.z))) };
        H.near(420); H.call(); H.act({ react: 0.3 }); const steps = {}; let nan = 0; const bangAt = [];
        for (let i = 0; i < 260; i++) { if (!rsq.m) { H.near(420); H.call(); } const b0 = H.bangs; H.down(40 + H.rnd() * (innerWidth - 80), innerHeight * (0.2 + 0.6 * H.rnd())); for (let k = 0; k < 14; k++) { if (k % 4 === 0) H.move(40 + H.rnd() * (innerWidth - 80), innerHeight * (0.2 + 0.6 * H.rnd())); H.step(1); } H.up(); H.step(12); if (rsq.m) steps[H.row()] = 1; if (H.bangs > b0) bangAt.push([H.row(), !!rsq.m && rsq.m.s.tow, Math.round(S.x), Math.round(S.z)]); if (!isFinite(S.x + S.y + S.z + camera.position.x)) nan++; }
        if (rsq.m) rsqEnd("left"); H.near(420); H.call(); H.play({ react: 0.5 }); return { seat, wild: { steps: Object.keys(steps), nan, bangAt, fin: rsq.log.slice(-1)[0].what } };
      });
      tick(); console.log(`BR9 ${at} ` + JSON.stringify(s));
      check(`BR9 (${at}) from the seat: his boat shown in every step at the ship, the whole rescue driven, the seat given back`, s.seat.end === "end:done" && !s.seat.hid && !s.seat.helm && !s.seat.view && !s.seat.chase && s.seat.back && s.seat.camOff < 4, s.seat);
      check(`BR9 (${at}) a wild finger for two minutes: no bang, nothing broken, and the next rescue goes to its end`, !s.wild.nan && !s.wild.bangAt.length && s.wild.fin === "end:done", s.wild);
      const d = await page.evaluate(() => { const H = __HR; H.near(420); H.call(); const out = {}, own = () => [bre.ship, bre.rope, bre.buoy, bre.rocks, bre.quay, ...bre.folk, rsq.flare && rsq.flare.g, ...(rsq.hoops ? rsq.hoops.list : [])].filter(q => q && q.visible);
        const see = (n) => { const draw = () => { renderer.render(scene, camera); return renderer.info.render.calls; }, a = draw(), V = own(); V.forEach(q => { q.visible = false; }); const b = draw(); V.forEach(q => { q.visible = true; }); out[n] = { all: a, ours: a - b }; };
        H.step(120); see("call"); H.act({}); H.to("turn"); see("station"); H.to("bridge"); see("bridge"); H.act({}); H.play({}, m => m.k.phase === "pay" && H.row() === "loose" && m.k.payT > 3); see("home"); return out; });
      console.log(`BR3 ${at} draws ` + JSON.stringify(d));
      check(`BR3 (${at}) the rescue's own things are few draws (under 45) in every picture of it`, Object.values(d).every(q => q.ours < 45 && q.all > 0), d);
    }
    const nan = await page.evaluate(() => [...new Set(__nanBlips)].slice(0, 4));
    check(`BR (${at}) no page error, no sound asked for with a broken number`, !(errors || []).length && !nan.length, { errors: (errors || []).slice(0, 4), nan });
    if (ctx) await ctx.close().catch(() => {}); else await page.close();
  }
};
