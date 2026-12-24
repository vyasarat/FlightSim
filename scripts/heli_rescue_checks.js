"use strict";
// THE HELICOPTER'S MOUNTAIN RESCUE (v275, rescuekit.js + helirescue.js), played by real touches on the iPad both ways.
//   HR1  the call comes by itself in free flight, at each city; ignored, it goes quiet, leaves nothing, and calls again
//   HR2  a whole competent rescue: the ten steps in order, no bang, brisk (no wait over 4 s, no pull over 5 s)
//   HR3  everything he must touch, every frame of it: on the screen, clear of every button; zero text; draws in budget
//   HR4  hands off after joining: never fails, never sticks, it is flown home
//   HR5  he flies away at every step (up button, two taps): it ends quietly, nothing left, and it re-arms
//   HR6  a bang at every step: the climber is on the ledge or aboard, and the rescue goes on to its end
//   HR7  every other way out (the house, the picker, another vehicle) at three steps: nothing left
//   HR8  the places: mountain and pad clear of every solid, on dry land; the mountain is a floor, met at full speed
//   HR12 the help never ends the rescue it is flying; the down button never sets him on the climber
//   HR11 the ring and the hoop he must tap, as drawn: clear of every control whichever way he looks, chase and seat
//   HR10 never forced on him at the toy blocks
//   HR9  from the seat, and the seat given back; under a wild finger the rescue never brings the bang (heli_rescue_play.js whose)
const { fakeTouchInstall } = require("./noisy_drive.js");
const { heliRescueInstall } = require("./heli_rescue_play.js");
const { fastSkip } = require("./harness_tiers.js");
const STEPS = ["fly", "hover", "door", "lower", "hook", "clip", "up", "aboard", "home", "land"];
module.exports = async function heliRescueChecks({ newPage, check, beat }) {
  for (const [W, HH] of [[1024, 768], [820, 1180]]) {
    const at = `${W}x${HH}`, { page, ctx, errors } = await newPage(W, HH), tick = () => { if (beat) beat(); };
    await page.evaluate(fakeTouchInstall); await page.evaluate(heliRescueInstall);
    await page.evaluate(() => { __lp.noRender = true; });
    // a sound asked for with a number that is no number throws inside the game's frame on the iPad: found here, by its caller
    await page.evaluate(() => { const o = synthBlip; window.__nanBlips = []; window.synthBlip = function (...a) { if (a.some(q => q !== undefined && typeof q !== "string" && !Number.isFinite(q))) { __nanBlips.push(new Error().stack.split("\n").slice(2, 5).map(l => l.trim().replace(/\(.*\/js\//, "(")).join(" < ")); return; } return o(...a); }; });
    const land = W > HH;
    // (iterating, never the gate) HR_ONLY=5,7: those groups alone
    const lean = !land && fastSkip("heli_rescue_checks", "HR4 to HR7 in portrait", "nothing in them depends on the screen's shape, and landscape asks them all");
    const want = (n) => !(lean && n >= 4 && n <= 7) && (!process.env.HR_ONLY || process.env.HR_ONLY.split(",").includes(String(n)));
    if (land && want(1)) {
      const r = await page.evaluate(() => [0, 1, 2].map(ap => {
        const H = __HR, S = __lp.state; H.start(ap); let t = 0, first = null, d = 0;
        while (t < 60 && !rsq.m) { if (Math.round(t * 60) % 180 === 0) H.tap(innerWidth / 2, innerHeight * 0.42); H.step(1); t += 1 / 60; }
        first = rsq.m ? +t.toFixed(1) : null; const strip = !document.getElementById("mkStrip").classList.contains("mkHidden");
        d = rsq.m ? Math.round(rsq.m.d0) : 0;
        // he goes on with his own things: hovers where he is
        heliHover(); let q = 0; while (rsq.m && q < 40) { H.step(1); q += 1 / 60; }
        const left = H.leaves(), ends = rsq.log.slice(-1)[0];
        let a = 0; while (!rsq.m && a < 130) { H.step(1); a += 1 / 60; }
        return { ap, first, d, strip, q: +q.toFixed(1), left, ends, again: rsq.m ? +a.toFixed(1) : null, bangs: H.bangs };
      }));
      tick(); console.log("HR1 " + JSON.stringify(r));
      check(`HR1 the call comes by itself at each city within a minute of free flight, shows no strip, ignored it goes quiet by itself leaving nothing, and calls again`,
        r.every(q => q.first !== null && !q.strip && q.ends.what === "end:ignored" && !q.left.length && q.again !== null && !q.bangs), r);
      // HR10: never forced on him at the toys: no call near the blocks, and one that is up goes quiet when he makes for them
      const g = await page.evaluate(() => { const H = __HR, S = __lp.state, y = toyWorld.yards[0]; H.start(0); S.x = y.x + 150; S.z = y.z; S.y = Math.max(S.y, 70); heliHover(); let t = 0; rsq.wait = 0; while (t < 60 && !rsq.m) { H.step(1); t += 1 / 60; }
        const at = !rsq.m; H.start(0); S.x = y.x - 560; S.z = y.z + 40; heliHover(); rsq.wait = 0; let u = 0; while (u < 40 && !rsq.m) { H.step(1); u += 1 / 60; } const call = !!rsq.m; heli.target = { x: y.x, y: S.y, z: y.z }; H.step(3);
        return { at, call, u: +u.toFixed(1), quiet: !rsq.m && rsq.log.slice(-1)[0].what === "end:ignored", left: H.leaves() }; });
      check("HR10 at the toy blocks nothing calls him away in a minute, and a call that is up goes quiet by itself when he makes for them", g.at && g.call && g.quiet && !g.left.length, g);
      const w = await page.evaluate(() => hr.sites.map(s => {
        const near = (x, z, R) => { let n = 0; forEachSolid(b => { if (!isSolidHidden(b) && Math.hypot(Math.max(0, Math.abs(b.x - x) - b.hw), Math.max(0, Math.abs(b.z - z) - b.hd)) < R) n++; }, x, z, R + 60); return n; };
        const wet = (x, z, R) => { for (let i = 0; i < 24; i++) if (__lp.terrainEff(x + Math.cos(i) * R, z + Math.sin(i) * R) < __lp.seaLevelAt(x + Math.cos(i) * R, z + Math.sin(i) * R)) return true; return false; };
        return { x: s.x, z: s.z, peak: near(s.x, s.z, TUNE.rescue.heli.peak.r), pad: near(s.pad.x, s.pad.z, 35), wetPeak: wet(s.x, s.z, 100), wetPad: wet(s.pad.x, s.pad.z, 13), apart: Math.round(Math.hypot(s.x - s.pad.x, s.z - s.pad.z)) };
      }));
      const f = await page.evaluate(() => { const H = __HR, S = __lp.state; rsq.off = true; const out = [];
        for (const s of hr.sites) for (let a = 0; a < 6; a++) { __lp.heliReset(); S.phase = "AIRBORNE"; S.exploding = false; const c = Math.cos(a * 1.05), q = Math.sin(a * 1.05); S.x = s.x + c * 330; S.z = s.z + q * 330; S.y = heliGround(S.x, S.z) + 26; heli.altitude = S.y; heli.target = { x: s.x - c * 330, y: 0, z: s.z - q * 330 }; const b = H.bangs; let low = 9, jump = 0, py = S.y; for (let i = 0; i < 1300; i++) { H.step(1); low = Math.min(low, S.y - TUNE.gearHeight - heliGround(S.x, S.z)); jump = Math.max(jump, S.y - py); py = S.y; } out.push({ s: s.x, a, bang: H.bangs - b, low: +low.toFixed(2), jump: +jump.toFixed(2), over: Math.hypot(S.x - s.x, S.z - s.z) > 200 }); }
        rsq.off = false; return out; });
      tick(); console.log("HR8 " + JSON.stringify({ w, worst: { low: Math.min(...f.map(q => q.low)), jump: Math.max(...f.map(q => q.jump)) } }));
      check("HR8 each mountain and pad stands clear of every solid and on dry land", w.length === 9 && w.every(q => !q.peak && !q.pad && !q.wetPeak && !q.wetPad), w);
      check("HR8 flown straight at from six sides at each city, the mountain is climbed over: never a bang, never inside it, no leap", f.every(q => !q.bang && q.low > -0.8 && q.jump < 0.8 && q.over), f.filter(q => q.bang || q.low <= -0.8 || q.jump >= 0.8 || !q.over));
    }
    // ---- HR2, HR3: a whole competent rescue
    if (want(2)) {
    const p = await page.evaluate((ap) => {
      const H = __HR, S = __lp.state; H.start(ap); rsqForce("climber"); H.hold = 0;
      const o = { steps: [], wait: 0, waitAt: "", bad: [], text: [], frames: 0, t0: S.gameT, at: {} }; let idle = 0, n = 0;
      const boxes = () => Object.keys(BUTTONS).map(id => el[id]).filter(e => e && !e.classList.contains("hidden") && e.offsetWidth > 0).map(e => { const r = e.getBoundingClientRect(); return { id: e.id, x0: r.left, y0: r.top, x1: r.right, y1: r.bottom }; });
      H.onFrame = () => {
        const m = rsq.m; if (!m) return; const k = m.k, key = k.rows[k.i].key; n++;
        if (o.at[key] === undefined) { o.at[key] = +(S.gameT - o.t0).toFixed(1); o.steps.push(key); }
        const rd = H.ready(), last = key === "land" && k.phase === "pay";
        idle = rd || S.touching || last || m.call ? 0 : idle + 1 / 60; if (idle > o.wait) { o.wait = idle; o.waitAt = key; }
        if (rd && n % 6 === 0) { const B = boxes(); for (const t of rd) { const r = Math.min(48, mkTR(t)); if (t.x - r < 0 || t.y - r < 0 || t.x + r > innerWidth || t.y + r > innerHeight) o.bad.push([key, "off", Math.round(t.x), Math.round(t.y)]); for (const b of B) { const d = Math.hypot(Math.max(b.x0 - t.x, 0, t.x - b.x1), Math.max(b.y0 - t.y, 0, t.y - b.y1)); if (d < r) o.bad.push([key, b.id, Math.round(d)]); } } }
        if (rd && !S.touching && n % 3 === 0) o.bad.push(...H.clear());
        if (n % 30 === 0) { const s = [...document.querySelectorAll("#mkStrip, #mkLayer, #mkGhost")].map(e => e.textContent.trim()).join(""); if (s) o.text.push(s.slice(0, 40)); }
      };
      H.play({ react: 1.3 }); H.onFrame = null;
      o.total = +(S.gameT - o.t0).toFixed(1); o.hold = +H.hold.toFixed(2); o.wait = +o.wait.toFixed(2); o.bangs = H.bangs; o.done = flags.rsqDone || 0; o.end = rsq.log.slice(-1)[0]; o.bad = o.bad.slice(0, 12);
      o.solid = 0; for (const g of [hr.cl, ...Object.values(rpHeld), ...hr.folk]) g.traverse(q => { if (q.isMesh && !(q.userData.noSolid && q.userData.noShatter)) o.solid++; });
      // he flies off: the happy scene goes too
      let q = 0; heli.target = { x: S.x + 700, y: S.y, z: S.z + 500 }; while (rsq.after && q < 60) { H.step(1); q += 1 / 60; } heliHover(); o.left = H.leaves(); o.voice = vo.log.map(e => e.id).slice(-14); return o;
    }, land ? 0 : 1);
    tick(); console.log(`HR2 ${at} ` + JSON.stringify(p));
    check(`HR2 (${at}) a whole competent rescue by real touches: the ten steps in order, the climber home, no bang, nothing left once he flies off`, JSON.stringify(p.steps) === JSON.stringify(STEPS) && p.done >= 1 && p.end.what === "end:done" && !p.bangs && !p.left.length && !p.solid, p);
    check(`HR2 (${at}) brisk: about two minutes at the most (${p.total} s), no wait over 4 s (${p.wait} s, ${p.waitAt}), no pull over 5 s (${p.hold} s)`, p.total < 150 && p.wait <= 4 && p.hold <= 5, { total: p.total, wait: p.wait, waitAt: p.waitAt, hold: p.hold });
    check(`HR3 (${at}) every ring and hoop he must touch, as drawn, is whole on the screen and clear of every button, the strip and the dials, every step; zero text`, !p.bad.length && !p.text.length, { bad: p.bad, text: p.text });
    }
    // ---- HR12: the help never flies him into its own end; the down button never sets him on the climber
    if (land && want(12)) {
    const h = await page.evaluate(() => [0, 1, 2].map(ap => { const H = __HR, S = __lp.state; H.start(ap); const s = hr.sites[ap]; let d = 0;   // joined from as far as a call comes
      for (const a of [0, 1.57, 3.14, 4.71]) { S.x = s.x + Math.cos(a) * (TUNE.rescue.heli.call[1] - 30); S.z = s.z + Math.sin(a) * (TUNE.rescue.heli.call[1] - 30); if (!solidQuery(S.x, heliGround(S.x, S.z) + 60, S.z, 30, vehSolidClass(), heliGround(S.x, S.z))) break; }
      S.y = heliGround(S.x, S.z) + 60; S.phase = "AIRBORNE"; heliHover(); H.step(10); rsqForce("climber", { who: "climber", wrong: "balloon", surprise: "goat", end: "family", where: "snow" }); if (!rsq.m) return { ap, none: true }; d = Math.round(rsq.m.d0); rsqJoin(rsq.m); const t0 = S.gameT; while (rsq.m && S.gameT - t0 < 1500) H.step(1); return { ap, d, end: rsq.log.slice(-1)[0].what, t: Math.round(S.gameT - t0), bangs: H.bangs }; }));
    tick(); console.log("HR12 " + JSON.stringify(h));
    check("HR12 joined from the farthest a call comes and left alone: the help flies him all the way, it never ends quietly under it", h.every(q => q.d > 1300 && q.end === "end:done" && !q.bangs), h);
    const f = await page.evaluate(() => ["door", "clip", "up"].map(key => { const H = __HR, S = __lp.state; H.start(1); rsqForce("climber"); H.act({ react: 0.1 }); const got = H.to(key), s = rsq.m.site; const r = el.heliDownBtn.getBoundingClientRect(), bt = H.bangs; let low = 99;
      H.down(r.left + r.width / 2, r.top + r.height / 2); for (let i = 0; i < 480; i++) { H.step(1); low = Math.min(low, S.y - TUNE.gearHeight - s.top); } const pressed = heli.vertical < 0; H.up(); H.step(60);
      const still = !!rsq.m && rsq.m.on; heli.vertical = 1; H.step(150); heli.vertical = 0; const up = !rsq.m || !rsq.m.on; const p = hrStation(rsq.m || { site: s, k: { rows: HR_ROWS, i: 2 } }); return { key, got, pressed, low: +low.toFixed(1), still, up, phase: S.phase, bangs: H.bangs - bt }; }));
    tick(); console.log("HR12 " + JSON.stringify(f));
    check("HR12 the down button held for eight seconds over the climber stops well above them, at three steps; the up button still takes him away", f.every(q => q.got && q.pressed && q.low > 6 && q.still && q.up && q.phase === "AIRBORNE" && !q.bangs), f);
    }
    // ---- HR11: the call and every leg, whichever way he is looking: toward it, side on, away; from the chase and from the seat
    if (want(11)) {
    const c = await page.evaluate(() => { const H = __HR, S = __lp.state, out = [];
      for (const ap of [0, 1, 2]) for (const chase of [true, false]) for (const turn of [0, 90, 180, 270]) {
        H.start(ap, chase); heliHover(); H.step(30); if (!rsqForce("climber")) { out.push({ ap, chase, turn, bad: ["no call"] }); continue; }
        const bad = [], look = (n) => { for (let i = 0; i < n; i++) { H.step(1); if (i > 1) bad.push(...H.clear()); } }, face = (p) => { S.heading = Math.atan2(-(p.x - S.x), -(p.z - S.z)) + turn * Math.PI / 180; heli.facing = null; heliHover(); };
        let seen = 0; face(rsq.m.site); look(100); if (H.ready()) seen++;
        for (const key of ["fly", "home"]) {   // every hoop of both ways, met from that side
          if (key === "home") { while (rsq.m && rsq.m.k.rows[rsq.m.k.i].key !== "home") { rsqJoin(rsq.m); mkStageTo(rsq.m, rsq.m.k, 9); H.step(2); } }
          const m = rsq.m; if (!m) break;
          for (let g = 0; rsq.m === m && H.row() === key && m.way && g < 12; g++) { const p = m.way.pts[m.way.i]; if (!p) { H.step(1); continue; } face(p); look(50); if (H.ready()) seen++; hrPut(p.x, p.y, p.z, S.heading); H.step(12); }
        }
        if (rsq.m && H.row() === "land") { face(rsq.m.site.pad); look(50); if (H.ready()) seen++; }
        out.push({ ap, chase, turn, seen, n: bad.length, bad: [...new Set(bad.map(q => q.join(" ")))].slice(0, 6) }); rsqEnd("left");
      } return out; });
    tick(); console.log(`HR11 ${at} ` + JSON.stringify(c));
    check(`HR11 (${at}) looking toward it, side on or away, in the chase and from the seat, at each city: at the call, every hoop of both ways and the pad, the ring and the hoop as drawn are whole and clear of every control, and one moved from its place points the way`, c.every(q => q.seen > 3 && !q.bad.length), c.filter(q => !(q.seen > 3 && !q.bad.length)));
    }
    // ---- HR4: hands off
    if (want(4)) {
    const h = await page.evaluate((ap) => { const H = __HR, S = __lp.state; H.start(ap); rsqForce("climber"); H.act({ react: 0.5 }); const t0 = S.gameT; let worst = 0, last = "", since = 0; while (rsq.m && S.gameT - t0 < 1500) { H.step(1); const k = H.row() + (rsq.m && rsq.m.way ? rsq.m.way.i : ""); if (k !== last) { last = k; since = S.gameT; } worst = Math.max(worst, S.gameT - since); } return { t: Math.round(S.gameT - t0), worst: Math.round(worst), end: rsq.log.slice(-1)[0], bangs: H.bangs }; }, land ? 1 : 2);
    tick(); console.log(`HR4 ${at} ` + JSON.stringify(h));
    check(`HR4 (${at}) joined and then left alone, the help does every step with him: home, no bang, no step stuck`, h.end.what === "end:done" && !h.bangs && h.worst < 90, h);
    }
    // ---- HR5: away at every step; HR6: a bang at every step
    if (want(5)) {
    const a = await page.evaluate((STEPS) => STEPS.map((key, i) => {
      const H = __HR, S = __lp.state; H.start(i % 3); rsqForce("climber"); if (i === 0) H.act({ react: 0.1 }); const got = H.to(key), on = rsq.m && rsq.m.on;
      // the up button if he is on the spot (two quick taps off the ring at the odd ones), then a long way off
      if (on && i % 2) { const R = rsqRect(); for (let k = 0; k < 2; k++) { H.down(R.x0 + 8, R.y1 - 8); H.step(4); H.up(); H.step(10); } H.step(80); } else if (on) { heli.vertical = 1; H.step(150); heli.vertical = 0; }
      const off = !!rsq.m && !rsq.m.on; const s = rsq.m && rsq.m.site, dx = S.x - s.x || 1, dz = S.z - s.z || 1, L = Math.hypot(dx, dz) || 1; let t = 0;
      while (rsq.m && t < 60) { if (!heli.target) heli.target = { x: S.x - (s.pad.x - s.x) * 3, y: S.y + 60, z: S.z - (s.pad.z - s.z) * 3 }; heli.altitude = Math.max(heli.altitude, S.y); H.step(1); t += 1 / 60; }
      const end = rsq.log.slice(-1)[0]; H.step(80); return { key, got, on, off, end: end && end.what, t: Math.round(t), left: H.leaves(), wait: Math.round(rsq.wait), bangs: H.bangs };
    }), STEPS);
    tick(); console.log(`HR5 ${at} ` + JSON.stringify(a));
    check(`HR5 (${at}) he flies away at each of the ten steps: it ends by itself, nothing is left, and it will call again`, a.every(q => q.got && q.off && q.end === "end:away" && !q.left.length && q.wait > 0 && q.wait <= 81), a.filter(q => !(q.got && q.off && q.end === "end:away" && !q.left.length)));
    }
    if (want(6)) {
    const b = await page.evaluate((STEPS) => STEPS.map((key, i) => {
      const H = __HR, S = __lp.state; H.start(i % 3); rsqForce("climber"); if (i === 0) H.act({ react: 0.1 }); const got = H.to(key); if (key === "up") { rsq.m.s.lift = 0.5; H.step(2); }
      // the bang as the game makes it (collision.js resolveSolidWalls): in pieces, the fireball, put back above where it was
      shatterAround(S.x, S.y, S.z); triggerExplosion(S.x, S.y, S.z, 0.5); S.exploding = true; S.explodeTimer = TUNE.reassembleDelay; safePos.x = S.x + 30; safePos.z = S.z; safePos.y = S.y + 40;
      let bang = false;   /* (the rescue itself took it as a bang) */ let safe = true, n = 0, held = 0; while (S.exploding && n < 900) { H.step(1); n++; const c = hr.cl, m = rsq.m; if (!m) { safe = false; break; } bang = bang || m.bang; if (c.visible && Math.abs(c.position.y - m.site.top) > 1.2) safe = false; }
      H.play({ react: 0.5, max: 200 }); return { key, got, bang, safe, back: !S.exploding, end: rsq.log.slice(-1)[0].what, bangs: H.bangs };
    }), STEPS);
    tick(); console.log(`HR6 ${at} ` + JSON.stringify(b));
    check(`HR6 (${at}) a bang at each of the ten steps: the climber is on the ledge or aboard all through it, and the rescue goes on to its happy end`, b.every(q => q.got && q.safe && q.back && q.end === "end:done" && q.bang && !q.bangs), b.filter(q => !(q.got && q.safe && q.back && q.end === "end:done" && q.bang && !q.bangs)));
    }
    // ---- HR7: every other way out
    if (want(7)) {
    const x = await page.evaluate(() => ["house", "picker", "vehicle"].flatMap(way => ["fly", "up", "land"].map(key => {
      const H = __HR; H.start(0); rsqForce("climber"); H.act({ react: 0.1 }); const got = H.to(key);
      if (way === "house") { const r = el.skipBtn.getBoundingClientRect(); H.tap(r.left + r.width / 2, r.top + r.height / 2); } else if (way === "picker") openPickerAnywhere(); else { __lp.api.setVehicle("prop"); __lp.api.spawnAt(0, 0); }
      const now = !rsq.m; H.step(30); const left = H.leaves(), mt = way === "vehicle" && hr.mts.some(q => q.visible); __lp.api.skipScreens(); return { way, key, got, now, left, mt };
    })));
    tick();
    check(`HR7 (${at}) the house, the picker and another vehicle, at three steps each: over that frame, nothing left (the mountain is the helicopter's alone)`, x.every(q => q.got && q.now && !q.left.length && !q.mt), x.filter(q => !(q.got && q.now && !q.left.length && !q.mt)));
    }
    // ---- HR9: the seat; a wild finger; the draws
    if (want(9)) {
    const s = await page.evaluate(() => {
      const H = __HR, S = __lp.state; H.start(0, false); rsqForce("climber"); const seen = []; H.onFrame = () => { const m = rsq.m; if (m && m.on && rsq.camU >= 1 && !vehicleModel.visible) seen.push(H.row()); };
      H.play({ react: 0.6 }); H.onFrame = null; H.step(120); const seat = { end: rsq.log.slice(-1)[0].what, hid: seen.length, view: S.viewChase, chase: el.hud.classList.contains("chase"), camOff: Math.round(camera.position.distanceTo(new THREE.Vector3(S.x, S.y, S.z))) };
      H.start(1); rsqForce("climber"); H.act({ react: 0.3 }); const steps = {}; let nan = 0; const W = H.whose();
      for (let i = 0; i < 260; i++) { if (!rsq.m) rsqForce("climber"); H.down(40 + H.rnd() * (innerWidth - 80), innerHeight * (0.2 + 0.6 * H.rnd())); for (let k = 0; k < 14; k++) { if (k % 4 === 0) H.move(40 + H.rnd() * (innerWidth - 80), innerHeight * (0.2 + 0.6 * H.rnd())); H.step(1); } H.up(); H.step(12); if (rsq.m) steps[H.row()] = 1; if (!isFinite(S.x + S.y + S.z + camera.position.x)) nan++; }
      const bangs = H.bangs, w = W.stop(); let fin = null; if (rsq.m) rsqEnd("left"); H.start(1); fin = rsqForce("climber") && (H.play({ react: 0.5 }), rsq.log.slice(-1)[0].what);
      return { seat, wild: { steps: Object.keys(steps), nan, bangs, ...w, fin } };
    });
    tick(); console.log(`HR9 ${at} ` + JSON.stringify(s));
    check(`HR9 (${at}) from the seat: his helicopter shown in every winch step, the whole rescue flown, the seat given back`, s.seat.end === "end:done" && !s.seat.hid && !s.seat.view && !s.seat.chase && s.seat.camOff < 3, s.seat);
    check(`HR9 (${at}) a wild finger for two minutes: the rescue never flies him into anything nor hands him back with something solid newly ahead, never keeps the alarm quiet, nothing broken, and the next rescue flies to its end (his own finger into a wall is the helicopter's one bang, v139, the same with no rescue)`, !s.wild.nan && s.wild.hits.length === s.wild.bangs && s.wild.hits.every(h => h.kind && !h.helped && !h.led) && !s.wild.mute && s.wild.fin === "end:done", s.wild);
    // (the same picture with and without the rescue's own things: what it costs, wherever he is)
    const d = await page.evaluate(() => { const H = __HR; H.start(0); rsqForce("climber"); const out = {}, own = () => [hr.cl, ...Object.values(rpHeld), hr.bow, ...hr.folk, hr.kit.g, hr.kit.rope, hr.kit.hook, ...hr.mts, ...hr.pads, rsq.flare && rsq.flare.g, ...(rsq.hoops ? rsq.hoops.list : [])].filter(q => q && q.visible);
      const see = (n) => { const draw = () => { renderer.render(scene, camera); return renderer.info.render.calls; }, a = draw(), V = own(); V.forEach(q => { q.visible = false; }); const b = draw(); V.forEach(q => { q.visible = true; }); out[n] = { all: a, ours: a - b }; };
      H.step(120); see("call"); H.act({}); H.to("lower"); see("station"); H.to("land"); see("land"); H.act({}); H.play({}, m => m.k.phase === "pay" && m.k.payT > 5); see("home"); return out; });
    console.log(`HR3 ${at} draws ` + JSON.stringify(d));
    check(`HR3 (${at}) the rescue's own things are few draws (under 45) in every picture of it`, Object.values(d).every(q => q.ours < 45 && q.all > 0), d);
    }
    const nan = await page.evaluate(() => [...new Set(__nanBlips)].slice(0, 4));
    check(`HR (${at}) no page error, no sound asked for with a broken number`, !(errors || []).length && !nan.length, { errors: (errors || []).slice(0, 4), nan });
    if (ctx) await ctx.close().catch(() => {}); else await page.close();
  }
};
