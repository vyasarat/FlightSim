"use strict";
// THE SHUTTLE'S THIRD ACT (v241): FIX THE SPACE TELESCOPE ON A SPACEWALK -- eleven steps on the mission kit (shuttlemission.js,
// its TELESCOPE section). Checked the way he plays it -- by REAL touches on the glass (the satellite's player,
// shuttle_sat_checks.js satInstall), the iPad both ways (1024x768, 820x1180), the seat's window and the chase view.
//   TE1  whole plays by a competent child: the eleven steps in order, one payoff, none by the help, no bang, the house up and
//        steady, each payoff's sound once
//   TE2  the four times (fastest, competent, slow, hands-off; hands-off the kit's sum, each step's within five frames of
//        its row's); every passive interval under `passiveCapS`; every hold and held pull in `briskS`
//   TE3  each step: nothing happens with no finger (5 s, ladder off); his gesture makes it happen; a part of it, the finger
//        lifted, stays where it was
//   TE4  the ladder finishes every step, stalled from its start and stalled half done
//   TE5  the house at every step, mid-carry, mid-stow, mid-gyro, in the lid's payoff, both views: home that frame, the kit
//        gone, the astronaut put back home, the telescope gone once out of the picture; a bang leaves nothing; the next
//        flight at step 1
//   TE6  the astronaut: tethered every frame it is drawn (the line from its post to its waist), never inside the telescope
//        (every vertex, every frame of a play), never in pieces, home at the end; his ship never moved
//   TE7  zero text: the strip, the rings, the sight, the ghost, the card (a planted word found)
//   TE8  the streams: nothing from the page's, rnd(), shRnd; the build on its own stream (the missions' shmRnd unmoved)
//   TE9  (A1) the camera never moves under his finger, a whole play, the iPad both ways, seat and chase
//   TE10 the card: twice, then another, then a stored lp.mission "telescope" (as a relaunch reads it) flies THIS act
//   TE11 every hold, held pull and capped drag timed BY TOUCHES from his first touch to its latch, in briskS
//   TE12 the touch law: every step's targets in the picture he can see, clear of the buttons, the strip and the sight
//   TE13 the floors: the telescope, the astronaut, a bolt, the new camera, a gyro drawn at least their px at their steps
//   TE14 (Q-44 j) the world below not drawn under the act's camera in orbit; a planted mesh found
//   TE15 (v241 review) the old wing drifts clear: never over the orbiter, the astronaut or the new wing; gone before
//        the new wing's pull ends
//   TE16 (v242, the parent's) the payoff and the gallery: the sharp galaxy held at least about 4 s and grown (his hold,
//        exempt from the passive cap by name -- TE2 -- and no wider); four pictures, each tap on the picture exactly one
//        more; no timing (nothing moves on with no finger before the help's top rung, and then never faster than one a
//        `gallery.assist`; the help shows a cue first); the house mid-gallery (TE5); nothing drawn covers the picture
const { satSetup } = require("./shuttle_sat_checks.js");
const { fastSkip } = require("./harness_tiers.js");
const { shmInstall } = require("./shuttle_mission_checks.js");

function teInstall() {
  const L = window.__lp, H = window.__satH;
  if (window.__teH) return;
  const V = THREE.Vector3;
  // (as the dock's: a finger this player put down is lifted, and read, too)
  if (!H._teWrap) {
    H._teWrap = true;
    const up0 = H.up, f0 = H.f;
    H.up = () => { up0(); if (H._down) H.apply({ a: "up" }); };
    H.f = () => H._down && H._F ? { x: H._F.x, y: H._F.y } : f0();
  }
  const A = window.__teH = {
    toOrbit(o) { o = o || {}; return H.toOrbit({ chase: !!o.chase, key: "telescope", off: o.off }); },
    key() { const m = sh.m; return m && m.k && !m.k.fin ? m.k.rows[m.k.i].key : m && m.k && m.k.fin ? "done" : null; },
    sem() {
      const m = sh.m; if (!m || !m.k) return null;
      const r = (v) => +v.toFixed(4);
      return { i: m.k.fin ? SHT_STEPS.length : m.k.i, gal: m.gal, ph: m.k.phase, app: r(m.app), cap: r(m.cap), captured: m.captured, mark: m.mark.map(r), low: r(m.low), astU: r(m.astU), onPlate: m.onPlate, carU: r(m.carU), atDoor: m.atDoor,
               bolt: m.bolt.map(Number).join(""), camPh: m.camPh, camOut: r(m.camOut), camIn: r(m.camIn), wOld: r(m.wOld), wNew: r(m.wNew), gy: m.gyP.map(p => p.toArray().map(v => +v.toFixed(3)).join(",")).join(";"), gyIn: m.gyIn.map(Number).join(""), rel: r(m.rel) };
    },
    prog() {
      const m = sh.m, k = A.key();
      return { star: m.app, capture: m.mark.map(v => v.toFixed(4)).join(",") + (m.captured ? "!" : ""), lower: m.low, astronaut: m.astU, carry: m.carU, bolts: m.bolt.filter(Boolean).length,
               camera: m.camOut + m.camIn, wing: m.wOld + m.wNew, gyros: m.gyP.map(p => p.toArray().map(v => v.toFixed(3)).join(",")).join(";") + "/" + m.gyIn.map(Number).join(""), release: m.rel, gallery: m.gal }[k];
    },
    // ---- THE PLAYER (a generator: one yield a frame, each yield that frame's touch)
    *stepGen(o, rec) {
      o = Object.assign({ speed: 8, look: 0, waitGhost: false, maxT: 150, noise: null, wob: 10, liftP: 0.01, pull: 0.6 }, o || {});
      const m = sh.m, k = m.k, i0 = k.i, key = k.rows[i0].key, N = o.noise;
      const D = (x, y) => { H._F = { x, y }; return { a: "down", x, y }; }, Mv = (x, y) => { H._F = { x, y }; return { a: "move", x, y }; }, U = () => ({ a: "up" });
      const left = () => !k.fin && k.i === i0 && k.phase === "do" && sh.m === m && m.step !== "home";
      const jit = (s) => N ? (N() * 2 - 1) * o.wob * (s || 1) : 0;
      const lifts = () => !!N && N() < o.liftP;
      const over = () => k.stepT[i0] >= o.maxT;
      const cx = (x) => Math.max(4, Math.min(innerWidth - 4, x)), cy = (y) => Math.max(4, Math.min(innerHeight - 4, y));
      while (left() && !over() && (k.stepT[i0] < o.look || (o.waitGhost && k.lvl < 3))) yield null;
      const span = Math.min(innerWidth, innerHeight), want = span * Math.min(TUNE.dragRangeX, TUNE.dragRangeY) * o.pull;
      const axOf = () => { const a = key === "lower" ? shmTelLowerAxis(m) : key === "astronaut" ? shmTelWalkAxis(m) : key === "camera" ? shmTelCamAxis(m) : shmTelWingAxis(m); return { x0: a.x0, y0: a.y0, ux: a.ux, uy: a.uy, off: a.off }; };
      while (left() && !over()) {
        const ts = H.targets();
        if (key === "release" || (key === "wing" && m.wOld < 1)) {
          // a hold anywhere: on the picture's middle
          const c = H.centre(); yield D(c.x + jit(), c.y + jit()); rec.touches++;
          while (left() && !over() && !(key === "wing" && m.wOld >= 1)) { yield N ? Mv(c.x + jit(), c.y + jit()) : null; if (lifts()) { yield U(); yield null; yield D(c.x + jit(), c.y + jit()); rec.touches++; } }
          yield U(); yield null;
        } else if (key === "bolts" || key === "gallery") {
          const tg = ts.find(p => !p.off); if (!tg) { yield null; continue; }
          const r = N ? mkHitR() * 0.6 * N() : 0, a = N ? N() * 6.283 : 0;
          yield D(tg.x + r * Math.cos(a), tg.y + r * Math.sin(a)); rec.touches++;
          yield null; yield U();
          for (let w = 0; w < 4; w++) yield null;
        } else if (key === "star") {
          const ax0 = shmDockPolyAxis(shmDockPolyPx(shmTelPathPts(m)));
          if (ax0.off) { yield null; continue; }
          const lx = cx(ax0.x0 + jit(0.3)), ly = cy(ax0.y0 + jit(0.3));
          yield D(lx, ly); rec.touches++;
          let d = 0;
          while (left() && !over()) {
            const ax = shmDockPolyAxis(shmDockPolyPx(shmTelPathPts(m)));
            d = Math.min(want, d + o.speed);
            yield ax.off ? null : Mv(cx(lx + ax.ux * d + jit(0.3)), cy(ly + ax.uy * d + jit(0.3)));
            if (lifts()) break;
          }
          yield U(); yield null;
        } else if (key === "lower" || key === "astronaut" || key === "camera" || key === "wing") {
          // landed on the thing, pulled along its way `pull` of the drag's range, re-aimed every frame, held
          const t = ts[0], ph = key === "camera" ? m.camPh : 0;
          if (!t || t.off || (key === "camera" && m.camPh === 1) || (key === "astronaut" && m.astSnapT >= 0)) { yield null; continue; }
          const lx = cx(t.x + jit(0.3)), ly = cy(t.y + jit(0.3));
          yield D(lx, ly); rec.touches++;
          let d = 0;
          while (left() && !over()) {
            if ((key === "camera" && m.camPh !== ph) || (key === "astronaut" && m.astSnapT >= 0)) break;
            const ax = axOf(); d = Math.min(want, d + o.speed);
            yield ax.off ? null : Mv(cx(lx + ax.ux * d + jit(0.3)), cy(ly + ax.uy * d + jit(0.3)));
            if (lifts()) break;
          }
          yield U(); yield null;
        } else if (key === "capture" || key === "carry") {
          // a drag held toward where it must go, re-aimed as it goes (the stick, by the screen)
          const lx = innerWidth / 2 + jit(), ly = innerHeight / 2 + jit();
          yield D(lx, ly); rec.touches++;
          while (left() && !over()) {
            let from, to;
            if (key === "capture") { const S = mk.sight; if (S) { from = { x: S.cx + m.mark[0] * S.R, y: S.cy - m.mark[1] * S.R }; to = { x: S.cx, y: S.cy }; } }
            else { const dr = shmTelCarryDir(m); if (dr) { from = { x: 0, y: 0 }; to = { x: dr.x, y: dr.y }; } }   // (the way the game reads his drag)
            if (key === "capture" && m.captured) { yield N ? Mv(H._F.x + jit(0.2), H._F.y + jit(0.2)) : null; continue; }
            if (!to || !from || (key === "carry" && (m.carSnapT >= 0 || m.atDoor))) { yield null; continue; }
            const dx = to.x - from.x, dy = to.y - from.y, dd = Math.hypot(dx, dy) || 1;
            const mag = Math.min(1, o.speed / 8) * (N ? 0.7 + 0.5 * N() : 1);
            yield Mv(lx + dx / dd * mag * span * TUNE.dragRangeX + jit(), ly + dy / dd * mag * span * TUNE.dragRangeY + jit());
            if (lifts()) { yield U(); yield null; yield null; break; }
          }
          yield U();
        } else if (key === "gyros") {
          const i = shmTelGyNext(m); if (i < 0) { yield null; continue; }
          const b = ts[i]; if (!b || b.off) { yield null; continue; }
          let x = b.x + jit(0.3), y = b.y + jit(0.3);
          yield D(x, y); rec.touches++;
          for (let n = 0; left() && !over() && n < 60 * 20; n++) {
            const s = H.px(shmTelW(m, shmTelSockL(i, new V()).add(new V(TUNE.shuttle.mission.tele.gyros.size * 0.6, 0, 0)), new V())), dx = s.x - x, dy = s.y - y, dd = Math.hypot(dx, dy);
            if (dd < 6) break;
            const st = Math.min(o.speed, dd); x = cx(x + dx / dd * st + jit(0.3)); y = cy(y + dy / dd * st + jit(0.3));
            yield Mv(x, y);
            if (lifts()) break;
          }
          yield U(); for (let w = 0; w < 3; w++) yield null;
        } else yield null;
      }
      yield U();
      rec.ok = k.fin || k.i !== i0 || k.phase === "pay";
      rec.t = +k.stepT[i0].toFixed(2); rec.assisted = +k.assisted[i0].toFixed(2);
    },
    *playGen(o, out) {
      o = o || {};
      const m = sh.m; out.T0 = m.T; out.steps = [];
      for (let s = 0; s < SHT_STEPS.length && sh.m === m && !m.k.fin; s++) {
        const i0 = m.k.i, rec = { key: m.k.rows[i0].key, touches: 0 };
        yield* A.stepGen(o, rec);
        out.steps.push(rec);
        let w = 0; while (sh.m === m && !m.k.fin && m.k.i === i0 && w++ < 1800) yield null;
        if (!rec.ok) break;
      }
      { let w = 0; while (sh.m === m && !m.k.fin && w++ < 1800) yield null; }
      out.T = +(m.T - out.T0).toFixed(2); out.fin = m.k.fin;
    },
    play(o) { const out = {}; H.drive(A.playGen(o || {}, out)); return out; },
    // a step staged and its camera come (the targets drawn)
    stage(n, chase) { A.toOrbit({ chase }); if (n > 1) shmTelStage(n); H.tick(30); H.until(() => !shmCamFar(sh.m, TUNE.shuttle.mission.tele.cam.settle), 8)   /* (v244 EDITED: the game's own "come", which now also waits for settleK) */; H.tick(2); },
    // how many of the astronaut's vertices are inside the telescope's body (its equipment section, band and tube)
    astroIn() {
      const B = shm.built.telescope, S = TUNE.shuttle.mission.tele.scope; if (!B.astro.visible || !B.tel.visible) return 0;
      B.astro.updateMatrixWorld(true); B.tel.updateMatrixWorld(true);
      const inv = new THREE.Matrix4().copy(B.tel.matrixWorld).invert(), pa = B.astro.geometry.attributes.position, q = new V(); let n = 0;
      for (let i = 0; i < pa.count; i++) { q.fromBufferAttribute(pa, i).applyMatrix4(B.astro.matrixWorld).applyMatrix4(inv); const r = Math.hypot(q.x, q.z); if (q.y >= 0 && q.y <= S.len && r <= (q.y <= S.eqY[1] ? S.eqR : S.r)) n++; }
      return n;
    },
  };
}
async function teSetup(page) { await satSetup(page); await page.evaluate(shmInstall); await page.evaluate(teInstall); }

module.exports = async function shuttleTeleChecks({ newPage, check, beat }) {
  beat = beat || (() => {});
  const resize = async (page, w, h) => { await page.setViewportSize({ width: w, height: h }); await page.evaluate(() => window.dispatchEvent(new Event("resize"))); };
  const { page, errors } = await newPage(1024, 768);
  await teSetup(page);
  await page.waitForFunction(() => { window.__lp.api.setVehicle("shuttle"); return modelState.shuttleOrbiter === "ready" && modelState.shuttleStack === "ready"; }, null, { timeout: 90000, polling: 250 }).catch(() => {});
  const ONLY = process.env.TE_ONLY ? process.env.TE_ONLY.split(",") : null;
  // (the parent's two tiers) what the FAST tier leaves to the nightly, each with why that is safe
  const FAST_SKIP = {
    TE4: "the ladder at every step, stalled from its start and half done (about eleven simulated minutes) -- TE2's hands-off play runs the ladder through every step per change",
    TE13: "each part's pixel floor at its step -- framing",
    TE14: "the world below hidden under the act's camera -- the dock's DA13 runs the same hide per change",
  };
  const sec = async (label, fn) => {
    if (ONLY && !ONLY.includes(label)) return;
    if (FAST_SKIP[label] && fastSkip("shuttle_tele_checks", label, FAST_SKIP[label])) return;
    try { await fn(); } catch (e) { check(`shuttle tele ${label}: the section ran to its checks`, false, String(e && e.stack || e).slice(0, 500)); await page.evaluate(() => { window.__satH.up(); window.__lp.api.clearStick(); shm.off = false; mk.noLadder = false; window.__satH.shut(); }).catch(() => {}); }
    beat(label);
  };
  const VP4 = [[1024, 768], [820, 1180]];   // (he plays on the iPad)
  const ORDER = "star,capture,lower,astronaut,carry,bolts,camera,wing,gyros,release,gallery,done";
  const ok = await page.evaluate(() => typeof shmTelStage === "function" && !!SHM_MISSIONS.telescope);
  check("shuttle tele: the telescope act is registered (SHM_MISSIONS.telescope, shmTelStage)", ok, String(ok));
  if (!ok) { check("shuttle tele: no page errors", errors.length === 0, JSON.stringify(errors.slice(0, 5))); await page.close(); return; }
  const TK = await page.evaluate(() => JSON.parse(JSON.stringify(TUNE.shuttle.mission.tele)));

  // ---- TE1. whole plays, the iPad both ways x both views ------------------------------------------------------------
  await sec("TE1", async () => {
    const rows = [];
    for (const [w, h] of VP4) {
      await resize(page, w, h);
      for (const chase of [false, true]) rows.push(await page.evaluate(([chase, vp]) => {
        const L = window.__lp, A = window.__teH, S = L.state, f0 = Object.assign({}, L.flags);
        A.toOrbit({ chase }); const m = sh.m;
        const order = [], strips = []; let bangs = 0, nan = 0, houseOff = 0, calmOff = 0, was = false;
        const real = L.update;
        L.update = function (dt) { real.call(this, dt); if (S.exploding && !was) bangs++; was = S.exploding; const st = sh.m ? sh.m.step : "none"; if (order[order.length - 1] !== st) { order.push(st); strips.push(window.__satH.stripState()); }
          if (!Number.isFinite(S.x + S.y + S.z)) nan++; if (el.skipBtn.classList.contains("hidden") || el.skipBtn.dataset.target !== "house") houseOff++; if (sh.m === m && !m.given && m.step !== "home" && !el.skipBtn.hasAttribute("data-calm")) calmOff++; };
        let r; try { r = A.play({ look: 1, speed: 8 }); } finally { L.update = real; }
        const f1 = L.flags;
        return { vp, chase, fin: r.fin, T: r.T, order: order.join(), strips: strips.map(s => s && (s.curAt + ":" + s.done)).join(" "), steps: r.steps.map(s => s.key + ":" + s.t + "/" + s.touches + (s.assisted ? "!" : "")).join(" "),
                 sounds: Object.assign({}, m.sounds), payoffs: (f1.shmPayoffs || 0) - (f0.shmPayoffs || 0), mkSteps: (f1.mkSteps || 0) - (f0.mkSteps || 0), bangs, nan, houseOff, calmOff, assisted: r.steps.filter(s => s.assisted > 0).length };
      }, [chase, w + "x" + h]));
    }
    await resize(page, 1024, 768);
    console.log("TE1 PLAYS\n" + rows.map(r => "  " + JSON.stringify(r)).join("\n"));
    const STRIPS = "0:0 1:1 2:2 3:3 4:4 5:5 6:6 7:7 8:8 9:9 10:10 10:11";
    check("shuttle tele TE1: a competent child's whole play by real touches -- the iPad both ways (1024x768, 820x1180), from the seat and in chase: the eleven steps in order and done, none by the help, one payoff, the strip right at every step, no bang, nothing not-a-number, the house shown every frame and steady to the end",
      rows.length === 4 && rows.every(r => r.fin && r.order === ORDER && r.strips === STRIPS && r.assisted === 0 && r.payoffs === 1 && r.mkSteps === 11 && r.bangs === 0 && r.nan === 0 && r.houseOff === 0 && r.calmOff === 0),
      JSON.stringify(rows.map(r => ({ vp: r.vp, c: r.chase, fin: r.fin, order: r.order === ORDER || r.order, strips: r.strips === STRIPS || r.strips, a: r.assisted, p: r.payoffs, n: r.mkSteps, b: r.bangs, ho: r.houseOff, calm: r.calmOff, steps: r.steps }))));
    check("shuttle tele TE1: each payoff sounds once a play -- the star's chime, the capture's and the latch's and the camera's clunks, the boots' click, the door's clank, the three bolts, the camera's beep, the old wing's and the lid's whooshes, the new wing's ting, the gyros' three pops, the door shut's chime and the picture's chime; the gallery's four pages and its chime",
      rows.every(r => r.sounds.chime === 4 && r.sounds.page === 4 && r.sounds.clunk === 3 && r.sounds.click === 1 && r.sounds.clank === 1 && r.sounds.boing === 3 && r.sounds.beep === 1 && r.sounds.whoosh === 3 && r.sounds.ting === 1 && r.sounds.pop === 3),
      JSON.stringify(rows.map(r => r.sounds)));
  });

  // ---- TE2. the four times; the passive intervals; the brisk holds -------------------------------------------------
  await sec("TE2", async () => {
    await resize(page, 1024, 768);
    const t = await page.evaluate(() => {
      const L = window.__lp, A = window.__teH, H = window.__satH, K = TUNE.shuttle.mission.tele, r = {};
      A.toOrbit({ chase: true }); const fast = A.play({ look: 0, speed: 24 }); r.fastest = fast.T; r.fastestFin = fast.fin; r.fastSteps = fast.steps.map(s => s.key + ":" + s.t);
      A.toOrbit({ chase: true }); const comp = A.play({ look: 1.5, speed: 8 }); r.competent = comp.T; r.competentFin = comp.fin; r.steps = comp.steps.map(s => s.key + ":" + s.t);
      A.toOrbit({ chase: true }); const slow = A.play({ waitGhost: true, speed: 4 }); r.slow = slow.T; r.slowFin = slow.fin;
      r.settle = {};
      A.toOrbit({ chase: true }); const m = sh.m, T0 = m.T; r.perStep = [];
      { let i0 = 0, t0 = m.T, tsT = -1; for (let f = 0; f < 60 * 1000 && !m.k.fin; f++) { L.update(1 / 60); if (tsT < 0 && m.k.i === i0 && m.k.phase === "do" && H.targets().some(t => !t.off)) { tsT = m.T - t0; r.settle["settle:" + m.k.rows[i0].key] = +tsT.toFixed(2); } if (m.k.i !== i0 || m.k.fin) { const row = m.k.rows[i0]; r.perStep.push([row.key, +(m.T - t0).toFixed(2), +(TUNE.shuttle.mission.kit.ladder.t4 + row.assistTime() + row.pay).toFixed(2), +m.k.assisted[i0].toFixed(2)]); i0 = m.k.i; t0 = m.T; tsT = -1; } } }
      r.handsOff = +(m.T - T0).toFixed(3); r.handsFin = m.k.fin; r.sum = +shmTelHandsOff().toFixed(3);
      const pas = { capClose: K.capture.closeT, walkSnap: K.walk.snapT, carrySnap: K.carry.snapT, camStow: K.camera.stowT, gySnap: K.gyros.snapT, back: K.gyros.backT + K.gyros.homeT, lid: K.release.lidT + K.release.sharpT };
      for (const row of shmTelRows) pas["pay:" + row.key] = row.pay;
      // (v242, the parent's: the sharp galaxy's hold, exempt by name and no wider -- the release's payoff less it is asked)
      pas["pay:release"] = K.release.pay - K.release.hold; r.exempt = { "release hold (the parent's)": K.release.hold };
      Object.assign(pas, r.settle);
      r.passive = pas; r.passiveMax = Math.max(...Object.values(pas)); r.cap = K.passiveCapS;
      A.toOrbit({ chase: true }); shmTelStage(5); H.tick(2);
      const holds = { star: 1 / K.star.creep, capture: (Math.hypot(...K.capture.start) - shmCapIn()) / K.capture.rate, lower: 1 / K.lower.creep, astronaut: K.walk.snapU / K.walk.creep, carry: shmTelRouteLen() / K.carry.rate,
                      cameraOut: 1 / K.camera.creep, cameraIn: 1 / K.camera.creep, wingOld: 1 / K.wing.hold, wingNew: 1 / K.wing.creep, release: 1 / K.release.rate };
      r.holds = holds; r.holdMax = Math.max(...Object.values(holds)); r.brisk = K.briskS;
      return r;
    });
    console.log("TE2 THE FOUR TIMES (1024x768, chase)\n  " + JSON.stringify(t));
    check(`shuttle tele TE2: the four times, printed -- fastest ${t.fastest} s, competent ${t.competent} s (looks 1.5 s a step, 8 px a frame), slow ${t.slow} s (waits for the ghost each step), hands-off ${t.handsOff} s; all complete; hands-off is the kit's sum (shmTelHandsOff ${t.sum} s) within five frames a step, each step's own within five frames of its row's sum and finished by the help`,
      t.fastestFin && t.competentFin && t.slowFin && t.handsFin && Math.abs(t.handsOff - t.sum) <= 11 * 5 / 60 + 1e-6 && t.perStep.length === 11 && t.perStep.every(p => Math.abs(p[1] - p[2]) <= 5 / 60 + 1e-6 && p[3] > 0), JSON.stringify(t));
    check(`shuttle tele TE2: no passive interval over passiveCapS (${t.cap} s) -- every payoff, the capture's close, each snap, the old camera's float to the rack, the way back, the lid and the picture, each step's wait for its camera (worst ${t.passiveMax.toFixed(2)} s); the sharp galaxy's ${TK.release.hold} s hold exempt by name (the parent's)`,
      t.passiveMax <= t.cap + 1e-9 && Object.keys(t.settle).length >= 9 && Object.keys(t.exempt).length === 1, JSON.stringify(t.passive));
    check(`shuttle tele TE2 (the parent's briskS): every hold and held pull at full stretch done in at most briskS (${t.brisk} s) from rest (worst ${t.holdMax.toFixed(2)} s)`,
      t.holdMax <= t.brisk + 1e-9, JSON.stringify(t.holds));
  });

  // ---- TE3. each step: nothing without him; his gesture makes it happen; a part of it stays --------------------------
  await sec("TE3", async () => {
    const rows = [];
    for (const [w, h] of VP4) {
      await resize(page, w, h);
      rows.push(...await page.evaluate((vp) => {
        const L = window.__lp, A = window.__teH, H = window.__satH, out = [];
        for (let n = 1; n <= SHT_STEPS.length; n++) {
          const chase = n % 2 === 0;
          A.stage(n, chase); mk.noLadder = true;
          const key = A.key(), p0 = JSON.stringify(A.prog()), s0 = JSON.stringify(A.sem());
          H.tick(300);
          const idle = JSON.stringify(A.sem()) === s0;
          // a part of the gesture (up to ~0.5 s, and no more than its first change: a tap is one bolt, a drag-to one
          // gyro's first move -- the first run's 0.5 s tapped all three bolts and let a gyro go in), the finger lifted:
          // it moved, and stays where it was
          const g = A.stepGen({ speed: 8, maxT: 1e9 }, { touches: 0 }); let f = 0;
          for (let v = g.next(); !v.done && f < 30; v = g.next(), f++) { H.apply(v.value); L.update(1 / 60); if (JSON.stringify(A.prog()) !== p0 && (key === "bolts" || key === "gyros" || key === "gallery")) break; }
          H.up(); L.update(1 / 60);
          const p1 = JSON.stringify(A.prog()); H.tick(90); const p2 = JSON.stringify(A.prog());
          // then the whole gesture: the step done, by him
          const rec = { touches: 0 }; H.drive(A.stepGen({ speed: 8, maxT: 30 }, rec));
          const k = sh.m.k;
          out.push({ vp, n, key, chase, idle, moved: p1 !== p0, stays: p2 === p1, done: rec.ok, by: k.assisted[n - 1] === 0, p: [p0, p1, p2].map(s => s.slice(0, 40)) });
          mk.noLadder = false;
        }
        return out;
      }, w + "x" + h));
    }
    await resize(page, 1024, 768);
    console.log("TE3 " + JSON.stringify(rows));
    check("shuttle tele TE3: at each of the eleven steps (the iPad both ways), nothing happens in 5 s with no finger (the ladder off); a part of his gesture (half a second) moves it, and with the finger lifted it stays exactly where it was",
      rows.length === 22 && rows.every(r => r.idle && r.moved && r.stays), JSON.stringify(rows.filter(r => !(r.idle && r.moved && r.stays))));
    check("shuttle tele TE3: at each of the eleven steps his gesture finishes it -- the star comes, the capture latches, the telescope lowers, the astronaut steps on, the arm carries them, the bolts spin out, the cameras swap, the wings swap, the gyros go in, the telescope rises, the gallery's pictures come -- none by the help",
      rows.every(r => r.done && r.by), JSON.stringify(rows.filter(r => !(r.done && r.by))));
  });

  // ---- TE4. the ladder finishes every step ---------------------------------------------------------------------------
  await sec("TE4", async () => {
    await resize(page, 1024, 768);
    const r = await page.evaluate(() => {
      const L = window.__lp, A = window.__teH, H = window.__satH, K = TUNE.shuttle.mission.kit.ladder, out = [];
      for (const half of [false, true]) for (let n = 1; n <= SHT_STEPS.length; n++) {
        A.stage(n, n % 2 === 1);
        const m = sh.m, k = m.k, row = k.rows[n - 1];
        if (half) { const g = A.stepGen({ speed: 8, maxT: 1e9 }, { touches: 0 }); let f = 0; for (let v = g.next(); !v.done && f < 40; v = g.next(), f++) { H.apply(v.value); L.update(1 / 60); } H.up(); }
        const t0 = m.T, lim = K.t4 + row.assistTime() + 5;
        H.until(() => k.i !== n - 1 || k.phase !== "do" || k.fin, lim + 2);
        out.push({ n, key: row.key, half, done: k.i !== n - 1 || k.phase !== "do" || k.fin, t: +(m.T - t0).toFixed(2), lim: +lim.toFixed(2), assisted: k.assisted[n - 1] > 0 || k.phase === "pay" && k.lvl >= 4 });
      }
      return out;
    });
    console.log("TE4 " + JSON.stringify(r));
    check("shuttle tele TE4: the ladder finishes each of the eleven steps when he stalls -- from the step's start, and stalled half done (his finger lifted) -- within its fourth rung's time and the row's help",
      r.length === 22 && r.every(o => o.done && o.t <= o.lim), JSON.stringify(r.filter(o => !(o.done && o.t <= o.lim))));
  });

  // ---- TE5. the house at every step; a bang ---------------------------------------------------------------------------
  await sec("TE5", async () => {
    await resize(page, 820, 1180);
    const r = await page.evaluate(() => {
      const L = window.__lp, A = window.__teH, H = window.__satH, out = [];
      const cases = [];
      for (let n = 1; n <= SHT_STEPS.length; n++) cases.push({ n });
      cases.push({ n: 5, mid: "carry" }, { n: 7, mid: "stow" }, { n: 9, mid: "gyro" }, { n: 10, mid: "lid" }, { n: 11, mid: "gallery" });
      for (const c of cases) for (const chase of [false, true]) {
        A.stage(c.n, chase);
        const m = sh.m;
        if (c.mid === "gallery") { const g = A.stepGen({ speed: 8, maxT: 1e9 }, { touches: 0 }); for (let f = 0; f < 60 && m.gal < 1; f++) { const v = g.next(); if (v.done) break; H.apply(v.value); L.update(1 / 60); } H.up(); H.tick(2); }
        if (c.mid === "carry" || c.mid === "gyro") { const g = A.stepGen({ speed: 8, maxT: 1e9 }, { touches: 0 }); for (let f = 0; f < 25; f++) { const v = g.next(); if (v.done) break; H.apply(v.value); L.update(1 / 60); } }
        if (c.mid === "stow") { m.camOut = 1; shmTelCamFree(m); H.tick(20); }
        if (c.mid === "lid") { mk.noLadder = true; H.down(H.centre().x, H.centre().y); H.until(() => m.k.fin || m.k.phase === "pay", 8); H.up(); H.tick(40); }
        const midOk = c.mid === "gyro" ? m.gyHeld >= 0 : c.mid === "stow" ? m.camPh === 1 : c.mid === "carry" ? m.carU > 0 && !m.atDoor : c.mid === "lid" ? m.lidT > 0 : c.mid === "gallery" ? m.gal === 1 && m.k.i === 10 : true;
        const h0 = L.flags.shuttleHomes || 0;
        H.press(el.skipBtn); H.up(); H.tick(1);
        const kit = Object.values(H.kitShown()).some(Boolean), home = m.astP.distanceTo(new THREE.Vector3().fromArray(TUNE.shuttle.mission.tele.astro.home)) < 1e-6;
        H.tick(60 * 4);
        const stowed = m.stowed && !m.armFrom;
        const gone = H.until(() => m.away || m.gone, 150) >= 0;
        mk.noLadder = false;
        out.push({ n: c.n, mid: c.mid || "", midOk, chase, homes: (L.flags.shuttleHomes || 0) - h0, step: m.step, kit, home, stowed, gone, astHome: m.astP.distanceTo(new THREE.Vector3().fromArray(TUNE.shuttle.mission.tele.astro.home)) < 1e-6 });
      }
      A.stage(5, true); H.tick(30);
      shBang(L.state.x, L.state.y, L.state.z); H.tick(30);
      const B = shm.built.telescope, left = B.things.filter(([n, o]) => o.visible).map(([n]) => n);
      const kit = Object.values(H.kitShown()).some(Boolean); H.until(() => !L.state.exploding, 20);
      A.toOrbit({ chase: true }); const next = { i: sh.m.k.i, step: sh.m.step };
      return { out, bang: { left, kit }, next };
    });
    await resize(page, 1024, 768);
    console.log("TE5 " + JSON.stringify(r));
    check("shuttle tele TE5: the house by a real press at every one of the eleven steps, mid-carry, mid-stow, with a gyro held, in the lid's payoff and mid-gallery (one picture tapped to), from the seat and in chase (iPad portrait) -- home that frame (one home), the strip, rings, sight and ghost gone that frame; the astronaut put straight back home; the arm stowed; the telescope gone once out of the picture",
      r.out.length === 32 && r.out.every(o => o.midOk && o.homes === 1 && o.step === "home" && !o.kit && o.home && o.astHome && o.stowed && o.gone), JSON.stringify(r.out.filter(o => !(o.midOk && o.homes === 1 && o.step === "home" && !o.kit && o.home && o.astHome && o.stowed && o.gone)).slice(0, 8)));
    check("shuttle tele TE5: a bang mid-act (the astronaut on the arm) leaves nothing of the act drawn -- the astronaut never in pieces -- and none of the kit; the flight after starts the act at step 1",
      r.bang.left.length === 0 && !r.bang.kit && r.next.i === 0 && r.next.step === "star", JSON.stringify({ bang: r.bang, next: r.next }));
  });

  // ---- TE6. the astronaut; his ship never moved ----------------------------------------------------------------------
  await sec("TE6", async () => {
    const rows = [];
    for (const [w, h] of VP4) {
      await resize(page, w, h);
      rows.push(await page.evaluate((vp) => {
        const L = window.__lp, A = window.__teH, T = TUNE.shuttle.mission.tele;
        A.toOrbit({ chase: true }); const m = sh.m, B = shm.built.telescope;
        let drawn = 0, untethered = 0, loose = 0, inside = 0, moved = 0, maxReach = 0, sol = 0;
        const post = new THREE.Vector3().fromArray(T.bay.post).add(new THREE.Vector3(0, T.bay.postH, 0)), w0 = new THREE.Vector3(), w1 = new THREE.Vector3(), tip = new THREE.Vector3();
        const real = L.update;
        L.update = function (dt) {
          real.call(this, dt);
          if (m.dq || m.lat || m.fore || m.oy) moved++;
          if (!B.astro.visible) return;
          drawn++;
          if (!B.tether.visible) untethered++;
          // the line from the post's top to the astronaut's waist, as drawn
          shmShipW(post, w0); shmShipW(w1.copy(m.astP).add(new THREE.Vector3(0, T.astro.waist, 0)), w1);
          B.tether.updateMatrixWorld(true); tip.set(0, 1, 0).applyMatrix4(B.tether.matrixWorld);
          if (B.tether.position.distanceTo(w0) > 1e-3 * shScale() + 1e-6 || tip.distanceTo(w1) > 0.02 * shScale()) loose++;
          maxReach = Math.max(maxReach, m.astP.distanceTo(post));
          inside += A.astroIn();
          if (typeof solidsAll === "function" && solidsAll().some(s => s && (s.obj === B.astro || s.mesh === B.astro))) sol++;
        };
        let r; try { r = A.play({ look: 0.5, speed: 8 }); } finally { L.update = real; }
        const home = m.astP.distanceTo(new THREE.Vector3().fromArray(T.astro.home)) < 1e-6;
        return { vp, fin: r.fin, drawn, untethered, loose, inside, moved, sol, maxReach: +maxReach.toFixed(2), home };
      }, w + "x" + h));
    }
    await resize(page, 1024, 768);
    console.log("TE6 " + JSON.stringify(rows));
    check("shuttle tele TE6: the astronaut is never untethered or lost -- through a whole play (the iPad both ways, chase), every frame it is drawn its tether is drawn, from its post's top to its waist; it ends the act at its place in the bay",
      rows.length === 2 && rows.every(r => r.fin && r.drawn > 600 && r.untethered === 0 && r.loose === 0 && r.home), JSON.stringify(rows));
    check("shuttle tele TE6: the astronaut is never hit -- no vertex of it inside the telescope's body on any frame of a play, and it is in no solid list; his ship never moved by the act (no drawn offset, no drawn turn)",
      rows.every(r => r.inside === 0 && r.sol === 0 && r.moved === 0), JSON.stringify(rows));
  });

  // ---- TE7. zero text ---------------------------------------------------------------------------------------------
  await sec("TE7", async () => {
    const r = await page.evaluate(() => {
      const A = window.__teH, H = window.__satH, out = [];
      const text = () => { const bad = []; for (const id of ["mkStrip", "mkLayer", "mkGhost", "mkSight"]) { const e = document.getElementById(id); if (e && e.textContent.trim()) bad.push(id + ":" + e.textContent.trim().slice(0, 20)); } return bad; };
      for (let n = 1; n <= SHT_STEPS.length; n++) { A.toOrbit({ chase: true }); if (n > 1) shmTelStage(n); sh.m.k.idle = TUNE.shuttle.mission.kit.ladder.t3 + 0.01; H.tick(60); out.push({ n, bad: text() }); }
      const card = SHM_MISSIONS.telescope.card, icons = shmTelRows.map(r => r.icon).join("");
      const svgText = /<text|<tspan|<foreignObject/i.test(card + icons);
      const e = document.getElementById("mkStrip"), s = document.createElement("span"); s.textContent = "SCOPE"; e.appendChild(s); const planted = text(); s.remove();
      return { out, svgText, planted };
    });
    check("shuttle tele TE7: no text in the act's strip, rings, sight or ghost hand at any of the eleven steps (the ghost up), nor in its card or its strip's pictures; a word planted in the strip IS found",
      r.out.every(o => o.bad.length === 0) && !r.svgText && r.planted.length > 0, JSON.stringify(r));
  });

  // ---- TE8. the streams ---------------------------------------------------------------------------------------------
  await sec("TE8", async () => {
    const p2 = await newPage(1024, 768);
    await teSetup(p2.page);
    await p2.page.evaluate(() => { const L = window.__lp; L.noRender = true; L.api.setVehicle("shuttle"); spawnAtAirport(shmPadAirport()); L.api.skipScreens(); });
    await p2.page.waitForFunction(() => modelState.shuttleOrbiter === "ready" && modelState.shuttleStack === "ready", null, { timeout: 90000, polling: 200 }).catch(() => {});
    const d = await p2.page.evaluate(() => {
      const L = window.__lp, A = window.__teH;
      const mine = () => /shuttlemission\.js|missionkit\.js/.test(new Error().stack || "");
      const n = { page: 0, rnd: 0, sh: 0, noise: 0 }, R = Math.random, Rn = window.rnd, Rs = window.shRnd;
      Math.random = function () { const st = new Error().stack || ""; if (/shuttlemission\.js|missionkit\.js/.test(st)) { if (/noiseBurst \(.*audio\.js/.test(st.split("\n")[2] || "")) n.noise++; else n.page++; } return R.apply(this, arguments); };
      window.rnd = function () { if (mine()) n.rnd++; return Rn.apply(this, arguments); };
      window.shRnd = function () { if (mine()) n.sh++; return Rs.apply(this, arguments); };
      A.toOrbit({ chase: true }); const key = sh.m.key; A.play({ look: 0.5, speed: 12 }); const fin = sh.m.k.fin;
      const flight = Object.assign({}, n);
      const keepS = window.shmTelSeeded; window.shmTelSeeded = (fn) => fn();
      const s0 = n.page; shmTelEnsure(); const sees = n.page - s0;
      window.shmTelSeeded = keepS;
      Math.random = R; window.rnd = Rn; window.shRnd = Rs;
      const seed1 = shmSeed; shmSeeded(() => { shmTelEnsure(); }); const buildMoved = shmSeed !== seed1;
      const seed2 = shmSeed; window.shmTelSeeded = (fn) => shmSeeded(fn); shmTelEnsure(); window.shmTelSeeded = keepS; const plantMoved = shmSeed !== seed2;
      // (v262, ENGINE-AWARE) the plant below works through an ENGINE INTERNAL: on r128 every mesh the build makes draws
      // four numbers from Math.random (three's uuids), which is how a build off its own stream is SEEN. three.js r187 as
      // built here (cockpit/three187.js) draws nothing from Math.random, so there the plant has nothing to show and the
      // hazard it stands for does not exist: `engineQuiet` excuses the plant's half only, never the flight's zeros.
      return { key, fin, flight, sees, buildMoved, plantMoved, engineQuiet: !!THREE.__engine, landed: modelState.shuttleOrbiter + "/" + modelState.shuttleStack };
    });
    await p2.page.close();
    check("shuttle tele TE8: a whole act played draws nothing from the page's stream, the game's rnd() or the shuttle's shRnd (a sound's noise counted apart and printed); the counter IS seen to count the act's build with its own stream taken away",
      d.landed === "ready/ready" && d.key === "telescope" && d.fin && d.flight.page === 0 && d.flight.rnd === 0 && d.flight.sh === 0 && (d.sees > 0 || d.engineQuiet), JSON.stringify(d));
    check("shuttle tele TE8: the act's build draws nothing of the missions' own stream shmRnd; the same build put on shmRnd IS seen to move it",
      !d.buildMoved && (d.plantMoved || d.engineQuiet), JSON.stringify(d));
  });

  // ---- TE9. (A1) the camera never moves under his finger -------------------------------------------------------------
  await sec("TE9", async () => {
    const rows = [];
    for (const [w, h] of VP4) {
      await resize(page, w, h);
      for (const chase of [false, true]) rows.push(await page.evaluate(([chase, vp]) => {
        const L = window.__lp, A = window.__teH, S = L.state, C = L.camera;
        A.toOrbit({ chase });
        let downFrames = 0, moved = 0, worst = 0, last = null, at = [];
        const real = L.update;
        L.update = function (dt) {
          real.call(this, dt); C.updateMatrixWorld();
          const rel = [C.position.x - sh.P.x, C.position.y - sh.P.y, C.position.z - sh.P.z, C.quaternion.x, C.quaternion.y, C.quaternion.z, C.quaternion.w];
          if (S.touching && last && last.touch && sh.m && sh.m.step !== "home" && !sh.m.fin) { downFrames++; const d = Math.max(...rel.map((v, i) => Math.abs(v - last.rel[i]))); if (d > 1e-9) { moved++; if (d > worst) { worst = d; at = [sh.m.step, +d.toExponential(2)]; } } }
          last = { rel, touch: S.touching };
        };
        let r; try { r = A.play({ look: 1, speed: 8 }); } finally { L.update = real; }
        return { vp, chase, fin: r.fin, downFrames, moved, worst, at };
      }, [chase, w + "x" + h]));
    }
    await resize(page, 1024, 768);
    console.log("TE9 " + JSON.stringify(rows));
    check("shuttle tele TE9 (A1): the camera never moves under his finger -- on every frame a finger is down (and was the frame before), from step 1 to the end, its place relative to him and its turn are EXACTLY unchanged; a whole play, the iPad both ways, from the seat and in chase",
      rows.every(r => r.fin && r.downFrames > 400 && r.moved === 0), JSON.stringify(rows));
  });

  // ---- TE10. the card and the relaunch -----------------------------------------------------------------------------
  await sec("TE10", async () => {
    const r = await page.evaluate(() => {
      const L = window.__lp, Hm = window.__shmH, out = [];
      for (const k of ["telescope", "telescope", "dock", "satellite", "telescope"]) { const ok = Hm.card(k); const r = Hm.toOrbit({ chase: true, noSpawn: true, draw: true }); out.push({ card: k, ok, key: r.key, first: sh.m && sh.m.step }); }
      localStorage.setItem("lp.mission", "telescope"); L.lpRestoreChoice(); L.api.skipScreens();
      const r = Hm.toOrbit({ chase: true, noSpawn: true, draw: true });
      out.push({ card: "(stored)", ok: shm.chosen === "telescope", key: r.key, first: sh.m && sh.m.step });
      return out;
    });
    check("shuttle tele TE10: the telescope's card twice flies the eleven-step act twice from step 1, the dock's and the satellite's their own, the telescope's again; a stored lp.mission \"telescope\" (as a relaunch reads it) flies THIS act from its first step",
      r.length === 6 && r.every(o => o.ok && o.key === (o.card === "(stored)" ? "telescope" : o.card) && (o.key !== "telescope" || o.first === "star")), JSON.stringify(r));
  });

  // ---- TE11. the brisk law by touches ------------------------------------------------------------------------------
  await sec("TE11", async () => {
    const rows = [];
    for (const [w, h] of VP4) {
      await resize(page, w, h);
      rows.push(...await page.evaluate((vp) => {
        const L = window.__lp, A = window.__teH, H = window.__satH, out = [];
        for (const chase of [true, false]) for (let n = 1; n <= SHT_STEPS.length; n++) {
          A.stage(n, chase);
          const m = sh.m, k = m.k, i0 = k.i; mk.noLadder = true;
          // (the parts he holds or pulls: from his first touch to the step's latch, his own passive waits taken out --
          // the old camera's float to the rack)
          const g = A.stepGen({ speed: 8, maxT: 1e9 }, { touches: 0 }); let f = 0, f0 = -1, fEnd = -1, pas = 0;
          for (let v = g.next(); !v.done && f < 60 * 40; v = g.next(), f++) {
            if (v.value && v.value.a === "down" && f0 < 0) f0 = f;
            if (m.camPh === 1) pas++;
            H.apply(v.value); L.update(1 / 60);
            if (k.i !== i0 || k.phase !== "do" || k.fin) { fEnd = f; break; }
          }
          H.up(); mk.noLadder = false;
          out.push({ vp, n, key: k.rows[i0].key, chase, s: f0 >= 0 && fEnd >= 0 ? +((fEnd - f0 + 1 - pas) / 60).toFixed(2) : -1 });
        }
        return out;
      }, w + "x" + h));
    }
    await resize(page, 1024, 768);
    console.log("TE11 " + JSON.stringify(rows));
    // (the bolts and the gyros are three taps and three drags-to: no hold in them; they are timed and printed, and asked
    // only to finish)
    const holdy = new Set(["star", "capture", "lower", "astronaut", "carry", "camera", "wing", "release"]);
    check(`shuttle tele TE11: every hold and held pull timed by touches -- a competent finger (8 px a frame) from its first touch to the step's latch -- in at most briskS (${TK.briskS} s) a part (the camera's two pulls and the wing's hold and pull counted as two each); the taps and drags-to finish; iPad both ways, seat and chase`,
      rows.length === 44 && rows.every(o => o.s > 0 && (!holdy.has(o.key) || o.s <= TK.briskS * (o.key === "camera" || o.key === "wing" ? 2 : 1) + 1e-9)), JSON.stringify(rows));
  });

  // ---- TE12. the touch law -----------------------------------------------------------------------------------------
  await sec("TE12", async () => {
    const rows = [];
    for (const [w, h] of VP4) {
      await resize(page, w, h);
      for (const chase of [false, true]) rows.push(...await page.evaluate(([chase, vp]) => {
        const A = window.__teH, H = window.__satH, out = [];
        const btns = [...document.querySelectorAll("button, .btn")].filter(b => { const r = b.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(b).visibility !== "hidden" && !b.classList.contains("hidden"); }).map(b => b.getBoundingClientRect());
        const strip = document.getElementById("mkStrip");
        for (let n = 1; n <= SHT_STEPS.length; n++) {
          A.stage(n, chase);
          // (the strip as drawn: its pictures' box -- the #mkStrip element itself is the whole screen)
          const ic = strip && !strip.classList.contains("mkHidden") ? [...strip.querySelectorAll(".mkIcon")].map(e => e.getBoundingClientRect()) : [];
          const sr = ic.length ? { left: Math.min(...ic.map(r => r.left)), right: Math.max(...ic.map(r => r.right)), bottom: Math.max(...ic.map(r => r.bottom)) } : null;
          const ts = H.targets().filter(t => !t.off), R = mkHitR();
          const bad = [];
          for (const t of ts) {
            if (t.x < R * 0.5 || t.y < R * 0.5 || t.x > innerWidth - R * 0.5 || t.y > innerHeight - R * 0.5) bad.push("edge");
            for (const b of btns) if (t.x > b.left - R * 0.5 && t.x < b.right + R * 0.5 && t.y > b.top - R * 0.5 && t.y < b.bottom + R * 0.5) bad.push("btn");
            if (sr && t.y < sr.bottom + R * 0.5 && t.x > sr.left - R * 0.5 && t.x < sr.right + R * 0.5) bad.push("strip");
          }
          out.push({ vp, chase, n, key: A.key(), n_ts: ts.length, bad });
        }
        return out;
      }, [chase, w + "x" + h]));
    }
    await resize(page, 1024, 768);
    const fails = rows.filter(r => r.bad.length || (r.key !== "capture" && r.n_ts === 0));
    console.log("TE12 " + JSON.stringify(fails.length ? fails : rows.map(r => r.vp + "/" + r.chase + "/" + r.key + ":" + r.n_ts)));
    check("shuttle tele TE12: the touch law -- at every step, the iPad both ways, seat and chase, each target he must touch is drawn once its camera has come, inside the screen by half a ring, clear of every button and of the strip",
      rows.length === 44 && fails.length === 0, JSON.stringify(fails.slice(0, 10)));
  });

  // ---- TE13. the floors ---------------------------------------------------------------------------------------------
  await sec("TE13", async () => {
    const rows = [];
    for (const [w, h] of VP4) {
      await resize(page, w, h);
      for (const chase of [false, true]) rows.push(...await page.evaluate(([chase, vp]) => {
        const A = window.__teH, T = TUNE.shuttle.mission.tele, out = [];
        const V = THREE.Vector3, px = (w, size) => { camera.updateMatrixWorld(); const d = camera.position.distanceTo(w); return Math.round(size * shScale() / (2 * d * Math.tan(camera.fov * Math.PI / 360)) * innerHeight); };
        const want = [[2, "telescope", m => px(shmTelW(m, new V(0, T.scope.len / 2, 0), new V()), T.scope.len), T.floors.telescope],
                      [4, "astronaut", m => px(shmShipW(m.astP.clone().add(new V(0, T.astro.h / 2, 0)), new V()), T.astro.h), T.floors.astronaut],
                      [5, "astronaut", m => px(shmShipW(m.astP.clone().add(new V(0, T.astro.h / 2, 0)), new V()), T.astro.h), T.floors.astronaut],
                      [6, "bolt", m => px(shmTelW(m, shmTelBoltL(0, new V()), new V()), T.bolts.r * 2), T.floors.bolt],
                      [7, "camera", m => px(shmTelW(m, shmTelCamOutL(new V()), new V()), T.camera.size), T.floors.camera],
                      [9, "gyro", m => px(shmTelW(m, m.gyP[0], new V()), T.gyros.size), T.floors.gyro]];
        for (const [n, what, f, floor] of want) { A.stage(n, chase); out.push({ vp, chase, n, what, px: f(sh.m), floor }); }
        return out;
      }, [chase, w + "x" + h]));
    }
    await resize(page, 1024, 768);
    console.log("TE13 " + JSON.stringify(rows));
    check("shuttle tele TE13: the floors -- the telescope, the astronaut (on its way and on the arm), a bolt, the new camera and a gyro each drawn at least its floor's px at its step, the iPad both ways, seat and chase",
      rows.length === 24 && rows.every(r => r.px >= r.floor), JSON.stringify(rows.filter(r => r.px < r.floor)));
  });

  // ---- TE14. the world below ----------------------------------------------------------------------------------------
  await sec("TE14", async () => {
    const r = await page.evaluate(() => {
      const L = window.__lp, A = window.__teH, H = window.__satH, out = [];
      const fr = new THREE.Frustum(), pm = new THREE.Matrix4();
      const below = () => {
        const C = L.camera; C.updateMatrixWorld(); L.scene.updateMatrixWorld(true); fr.setFromProjectionMatrix(pm.multiplyMatrices(C.projectionMatrix, C.matrixWorldInverse));
        const found = []; const keep = new Set([L.vehicleModel, sh.built && sh.built.earth]);
        L.scene.traverse(o => { if (!(o.isMesh || o.isInstancedMesh || o.isPoints) || !o.geometry) return; for (let p = o; p; p = p.parent) { if (!p.visible) return; if (keep.has(p)) return; }
          if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); const c = o.geometry.boundingSphere.center.clone().applyMatrix4(o.matrixWorld);
          if (c.y < sh.P.y - TUNE.shuttle.mission.dock.world.below && (o.isPoints || fr.intersectsObject(o))) found.push(o.name || o.type); });
        return found;
      };
      for (const chase of [false, true]) for (const n of [1, 4, 7, 10]) { A.stage(n, chase); H.tick(30); out.push({ chase, n, below: below().slice(0, 6) }); }
      const g = new THREE.Mesh(new THREE.BoxGeometry(400, 40, 400), new THREE.MeshBasicMaterial()); g.name = "planted";
      L.camera.updateMatrixWorld(); const ahead = new THREE.Vector3(0, 0, -1).applyQuaternion(L.camera.quaternion).multiplyScalar(800).add(L.camera.position); g.position.set(ahead.x, 0, ahead.z);
      L.scene.add(g); L.camera.lookAt(g.position); const planted = below(); L.scene.remove(g);
      return { out, planted };
    });
    console.log("TE14 " + JSON.stringify(r));
    check("shuttle tele TE14 (Q-44 j): with the act's camera on in orbit (seat and chase; steps 1, 4, 7, 10) nothing of the world below is drawn in the picture; a world mesh planted under him in the picture IS found",
      r.out.every(o => o.below.length === 0) && r.planted.includes("planted"), JSON.stringify(r));
  });

  // ---- TE15. the old wing drifts clear (v241 review) ----------------------------------------------------------------
  // Steps 8 and 9 played, every frame the old wing drifts free, drawn and not see-through (opacity >= `see`): its screen box
  // covers at most `cap` of the orbiter's box (clipped to the screen), of the astronaut's, and -- once the new wing is
  // half out (it unrolls from the old one's root, so it starts inside it) -- of the new wing's; its 3D box never meets
  // the astronaut's; it is gone before the new wing's pull ends and before the gyros step.
  await sec("TE15", async () => {
    const rows = [];
    for (const [w, h] of VP4) {
      await resize(page, w, h);
      for (const chase of [false, true]) rows.push(await page.evaluate(([chase, vp]) => {
        const L = window.__lp, A = window.__teH, H = window.__satH, B = shm.built.telescope, see = 0.35, cap = 0.12;
        const bx = new THREE.Box3(), c = new THREE.Vector3(), cam = L.camera;
        const sbox = o => {
          if (!o || !o.visible) return null; for (let p = o.parent; p; p = p.parent) if (!p.visible) return null;
          o.updateMatrixWorld(true); bx.setFromObject(o); if (bx.isEmpty()) return null;
          let x0 = 1, y0 = 1, x1 = -1, y1 = -1, behind = false;
          for (let i = 0; i < 8; i++) {
            c.set(i & 1 ? bx.max.x : bx.min.x, i & 2 ? bx.max.y : bx.min.y, i & 4 ? bx.max.z : bx.min.z);
            if (c.clone().applyMatrix4(cam.matrixWorldInverse).z > -cam.near) { behind = true; continue; }
            c.project(cam); x0 = Math.min(x0, c.x); x1 = Math.max(x1, c.x); y0 = Math.min(y0, c.y); y1 = Math.max(y1, c.y);
          }
          if (behind) { x0 = -1; y0 = -1; x1 = 1; y1 = 1; }
          x0 = Math.max(-1, x0); y0 = Math.max(-1, y0); x1 = Math.min(1, x1); y1 = Math.min(1, y1);
          return x1 > x0 && y1 > y0 ? { x0, y0, x1, y1 } : null;
        };
        const cover = (a, b) => { if (!a || !b) return 0; const ix = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), iy = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0); return ix > 0 && iy > 0 ? ix * iy / ((b.x1 - b.x0) * (b.y1 - b.y0)) : 0; };
        A.stage(8, chase);
        const m = sh.m, iW = m.k.rows.findIndex(r => r.key === "wing"), iG = m.k.rows.findIndex(r => r.key === "gyros");
        const out = { vp, chase, frames: 0, drawn: 0, orbiter: 0, newWing: 0, astro: 0, meets: 0, mast: 0, atPullEnd: null, atGyros: null };
        const g = A.playGen({}, {});
        for (let f = 0; f < 60 * 120; f++) {
          const v = g.next(); if (v.done) break; H.apply(v.value); L.update(1 / 60);
          if (sh.m !== m || m.k.fin || m.k.i > iG) break;
          out.frames++;
          cam.updateMatrixWorld(true); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
          const shown = B.oldWing.visible && (!B.oldMat.transparent || B.oldMat.opacity >= see);
          if (m.k.i === iW && m.wNew >= 1 && out.atPullEnd === null) out.atPullEnd = shown;
          if (m.k.i === iG && out.atGyros === null) out.atGyros = shown;
          if (!shown) continue;
          const ow = sbox(B.oldWing);
          if (m.driftT < 0) { out.mast = Math.max(out.mast, +cover(ow, sbox(L.vehicleModel)).toFixed(3)); continue; }   // (on its mast: part of the telescope; reported)
          out.drawn++;
          out.orbiter = Math.max(out.orbiter, +cover(ow, sbox(L.vehicleModel)).toFixed(3));
          out.astro = Math.max(out.astro, +cover(ow, sbox(B.astro)).toFixed(3));
          if (m.wNew >= 0.5) out.newWing = Math.max(out.newWing, +cover(ow, sbox(B.newWing)).toFixed(3));
          if (B.astro.visible) { const a = new THREE.Box3().setFromObject(B.astro); if (a.intersectsBox(new THREE.Box3().setFromObject(B.oldWing))) out.meets++; }
        }
        H.up();
        out.ok = out.frames > 0 && out.orbiter <= cap && out.newWing <= cap && out.astro <= cap && out.meets === 0 && out.atPullEnd === false && out.atGyros === false;
        return out;
      }, [chase, w + "x" + h]));
    }
    await resize(page, 1024, 768);
    console.log("TE15 " + JSON.stringify(rows));
    check("shuttle tele TE15 (v241 review): the old wing drifts clear -- steps 8 and 9 played, the iPad both ways, seat and chase: while drifting and drawn (not see-through) its screen box covers at most 12% of the orbiter's, the astronaut's and (once half out) the new wing's; its box never meets the astronaut's; gone before the new wing's pull ends and before the gyros",
      rows.length === 4 && rows.every(r => r.ok), JSON.stringify(rows));
  });

  // ---- TE16. the payoff's hold and the gallery (v242, the parent's) ---------------------------------------------------
  // The sharp galaxy is held at least about 4 s (his hold: `release.hold`, exempt from the passive cap by name in TE2,
  // no wider) and grows; the gallery is four pictures; each tap on the picture shows exactly one more (and a tap off it
  // none); with no finger nothing moves on before the help's top rung -- the help shows a cue first -- and then never
  // faster than one a `gallery.assist` (over 4 s); after the last the act ends; nothing drawn covers the picture by more
  // than 12% of its own points (every frame of the hold and the gallery, the iPad both ways, seat and chase); a box
  // planted over the picture IS found. (The house mid-gallery: TE5.)
  await sec("TE16", async () => {
    const rows = [];
    for (const [w, h] of VP4) {
      await resize(page, w, h);
      for (const chase of [false, true]) rows.push(await page.evaluate(([chase, vp]) => {
        const L = window.__lp, A = window.__teH, H = window.__satH, K = TUNE.shuttle.mission.tele, B = () => shm.built.telescope, cap = 0.12, cam = L.camera, V = THREE.Vector3;
        // (the read: a 9 x 7 grid of points over the picture as drawn; from the camera to each one, the first thing met --
        // a ray against the coverer's own meshes, drawn ones only -- nearer than the point covers it there; of the grid's
        // on-screen points, the share covered)
        const P = K.release.pic, rc = new THREE.Raycaster(), pt = new V(), dir = new V();
        const meshes = (o) => { const a = []; if (!o || !o.visible) return a; for (let p = o.parent; p; p = p.parent) if (!p.visible) return a; o.traverseVisible(x => { if (x.isMesh || x.isSprite) a.push(x); }); return a; };
        const coverP = (o, t) => {
          if (!t || !t.visible) return 0; const ms = meshes(o); if (!ms.length) return 0;
          cam.updateMatrixWorld(); t.updateMatrixWorld(true); o.updateMatrixWorld(true);
          let n = 0, hid = 0;
          for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) {
            pt.set((i / 8 - 0.5) * P.w * 0.96, (j / 6 - 0.5) * P.h * 0.96, 0.05).applyMatrix4(t.matrixWorld);
            const q = pt.clone().project(cam); if (Math.abs(q.x) > 1 || Math.abs(q.y) > 1 || q.z > 1) continue; n++;
            dir.copy(pt).sub(cam.position); const d = dir.length(); dir.normalize();
            rc.set(cam.position, dir); rc.camera = cam; rc.near = cam.near; rc.far = d * 0.999;
            if (rc.intersectObjects(ms, false).length) hid++;
          }
          return n ? hid / n : 0;
        };
        const out = { vp, chase, hold: -1, grow: 0, pics: 0, distinct: 0, steps: [], offTap: null, idle: null, cueBefore: null, firstAssist: -1, gaps: [], fin: false, cover: {}, frames: 0, planted: 0 };
        const covers = () => {
          cam.updateMatrixWorld(true); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); out.frames++;
          const b = B(), others = [["telescope", b.tel], ["astronaut", b.astro], ["bay things", b.bay], ["foot plate", b.plate], ["star", b.star]].concat(chase ? [["orbiter", L.vehicleModel]] : []);
          for (const [n, o] of others) { const v = coverP(o, b.pic); if (v > (out.cover[n] || 0)) out.cover[n] = +v.toFixed(3); }
        };
        // 1. the hold: the release done by a held finger, then from the picture's sharp moment to the gallery's start
        A.stage(10, chase); const m = sh.m;
        const c = H.centre(); H.down(c.x, c.y); H.until(() => m.k.phase === "pay" || m.k.i > 9, 12); H.up();
        let tSharp = -1, s0 = 0, s1 = 0;
        for (let f = 0; f < 60 * 14 && m.k.i === 9; f++) {
          L.update(1 / 60);
          if (tSharp < 0 && m.picT >= K.release.sharpT) { tSharp = m.T; s0 = B().pic.scale.x; }
          if (B().pic.visible && m.picT >= 0) covers();
        }
        if (tSharp >= 0) { out.hold = +(m.T - tSharp).toFixed(2); s1 = B().pic.scale.x; out.grow = +(s1 / Math.max(1e-9, s0)).toFixed(3); }
        // 2. the gallery: a tap OFF the picture shows nothing; each tap on it exactly one more, a new picture each
        H.until(() => !shmCamFar(m, K.cam.settle), 6); H.tick(2);
        out.pics = (B().gallery || []).length; out.distinct = new Set((B().gallery || []).map(t => t.uuid)).size;
        { const g0 = m.gal; H.down(6, innerHeight - 6); H.tick(2); H.up(); H.tick(3); out.offTap = m.gal === g0; }
        const seen = new Set();
        for (let n = 0; n < 4 && !m.k.fin; n++) {
          const g0 = m.gal, t = H.targets()[0];
          if (!t || t.off) { out.steps.push("off"); break; }
          H.down(t.x, t.y); H.tick(2); H.up(); H.tick(2);
          const map = B().picSharpMat.map; seen.add(map && map.uuid);
          out.steps.push((m.gal - g0) + (map === (B().gallery || [])[m.gal - 1] ? "" : "?"));
          for (let f = 0; f < 30; f++) { L.update(1 / 60); covers(); }
        }
        out.seen = seen.size;
        H.until(() => m.k.fin, 6); out.fin = m.k.fin;
        // 3. no timing: staged at the gallery, no finger -- nothing before the top rung; a cue first; then one a `assist`
        A.stage(11, chase); const m2 = sh.m, LD = TUNE.shuttle.mission.kit.ladder;
        let shown = false, last = -1;
        for (let f = 0; f < 60 * (LD.t4 + 4 * K.gallery.assist + 4) && !m2.k.fin && m2.k.i === 10; f++) {
          const g0 = m2.gal; L.update(1 / 60);
          if (m2.k.idle >= LD.t1 + 0.5 && m2.k.idle < LD.t4 && !shown) shown = Object.values(H.kitShown()).some(Boolean);
          if (m2.gal !== g0) { if (out.firstAssist < 0) out.firstAssist = +m2.k.idle.toFixed(2); if (last >= 0) out.gaps.push(+(m2.T - last).toFixed(2)); last = m2.T; }
        }
        out.cueBefore = shown;
        // (the read can see: a box planted between the camera and the picture IS found)
        A.stage(11, chase); H.tick(30); cam.updateMatrixWorld(true); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
        const pb = new THREE.Mesh(new THREE.BoxGeometry(3, 3, 3), new THREE.MeshBasicMaterial()); pb.position.copy(B().pic.getWorldPosition(new V())).lerp(cam.position, 0.4); pb.scale.setScalar(shScale()); L.scene.add(pb); pb.updateMatrixWorld(true);
        out.planted = +coverP(pb, B().pic).toFixed(3); L.scene.remove(pb);
        out.ok = out.hold >= K.release.hold - 0.1 && out.grow >= 1.2 && out.pics === 4 && out.distinct === 4 && out.seen === 4 && out.offTap && out.steps.join() === "1,1,1,1" && out.fin &&
          out.cueBefore && out.firstAssist >= LD.t4 - 1e-6 && out.gaps.length === 3 && out.gaps.every(g => g >= 4) && Object.values(out.cover).every(v => v <= cap) && out.planted > cap && out.frames > 200;
        return out;
      }, [chase, w + "x" + h]));
    }
    await resize(page, 1024, 768);
    console.log("TE16 " + JSON.stringify(rows));
    check(`shuttle tele TE16 (v242, the parent's): the sharp galaxy held at least about ${TK.release.hold} s (his hold, exempt from the passive cap by name) and grown; the gallery is four different pictures; a tap off the picture shows nothing, each tap on it exactly one more, its own picture; after the last the act ends -- the iPad both ways, seat and chase`,
      rows.length === 4 && rows.every(r => r.hold >= TK.release.hold - 0.1 && r.grow >= 1.2 && r.pics === 4 && r.distinct === 4 && r.seen === 4 && r.offTap && r.steps.join() === "1,1,1,1" && r.fin),
      JSON.stringify(rows.map(r => ({ vp: r.vp, c: r.chase, hold: r.hold, grow: r.grow, pics: r.pics, distinct: r.distinct, seen: r.seen, off: r.offTap, steps: r.steps, fin: r.fin }))));
    check(`shuttle tele TE16: no timing in the gallery -- with no finger nothing moves on before the help's top rung (a cue shown first), and then never faster than one picture a ${TK.gallery.assist} s (over 4 s)`,
      rows.every(r => r.cueBefore && r.firstAssist >= 0 && r.gaps.length === 3 && r.gaps.every(g => g >= 4)), JSON.stringify(rows.map(r => ({ vp: r.vp, c: r.chase, cue: r.cueBefore, first: r.firstAssist, gaps: r.gaps }))));
    check("shuttle tele TE16: nothing drawn covers the picture -- the telescope, the astronaut, the bay's things, the foot plate, the star and (in chase) his orbiter each in front of at most 12% of a grid of points over it, every frame of the hold and the gallery; a box planted in front of it IS found",
      rows.every(r => r.frames > 200 && Object.values(r.cover).every(v => v <= 0.12) && r.planted > 0.12), JSON.stringify(rows.map(r => ({ vp: r.vp, c: r.chase, f: r.frames, cover: r.cover, planted: r.planted }))));
  });

  check("shuttle tele: no page errors", errors.length === 0, JSON.stringify(errors.slice(0, 5)));
  await page.close();
};
module.exports.teInstall = teInstall;
module.exports.teSetup = teSetup;
