"use strict";
// THE SATELLITE, REBUILT LONG (v239): the shuttle's first mission as ten steps on the mission kit (missionkit.js,
// shuttlemission.js). Checked the way he plays it -- by REAL touches on the glass (pointer events on the canvas, the
// game's own input), portrait and landscape, the seat's window and the chase view, spawned as his card spawns him.
//   SAT1  whole plays by a competent child, each satellite, four ways (portrait/landscape x seat/chase): every step in
//         order, each payoff's sound once, the strip's current picture and its stars per step, no bang, the house up
//   SAT2  the four times (A12 c): fastest, competent, slow (waits for the ghost hand), hands-off -- all printed with each
//         script's assumptions; asserted only that the hands-off one is EXACTLY the sum TUNE gives (shmSatHandsOff) and that
//         the fastest play completes
//   SAT3  per gesture: a hold creeps and stops on release (the doors never close); a lifted finger leaves the hand where
//         it is; the snap finishes by itself; a tap off every target costs nothing; the count stands down on release
//   SAT4  nothing times out: every step stalled five minutes with the ladder off -- unchanged; the engine's table has no
//         fail transition and every play's transitions are in it; a step left alone is open one frame before t4
//   SAT5  the house at each of the ten steps, by a real tap: home that frame, the kit gone, the numeral down; the next
//         flight starts at step 1
//   SAT6  the touch law (A3): every target's ring inside the picture, clear of every button, the strip and the sight,
//         two radii apart, the radius over its floor -- four screens, both views, each satellite; planted targets found
//   SAT7  the strip's box (A5) at 390x844 and 844x390 for 10 and 13 pictures, both views: on the screen, clear of the
//         buttons, pictures at least `min`
//   SAT8  steps 9 and 10 by the screen (A7): pure drags rest where they should; the count's law; the digit clear of the strip
//   SAT9  the ladder never runs under his finger; the camera rung (t2) is gone (v239 r5); the clock stands still
//         behind the picker (A4)
//   SAT10 the staging door (A12 a): the real play's state at each step equals the staged one, field by field
//   SAT11 random touches: progress never goes back; noisy fingers complete (A12 d)
//   SAT12 the view button pressed mid-drag at steps 3, 4, 5, 7, 9; the picker opened mid-step (A12 e)
//   SAT13 his drag never turns the ship until the tenth star, and is given back after; every other flight's doors are
//         the clock's (A1)
//   SAT14 zero text through every step (a planted word found); no draw from the page's random stream
//   SAT15 drag directions by the screen (A3/A6): the hand (step 3), the sight's mark (step 4) and the slide (step 9)
//         move the way the finger moves, both views, both orientations
//   SAT16 the arm on the landed GLB: its booms never through the doors or the hull through a whole play, and the house
//         from steps 3-8 never puts the satellite through the hull
//   SAT17 the inset (A6): what a rendered arm-eye inset would cost (calls, tris) against the threshold
//   SAT18 (v239 r3/r5) hold-to-go on the lift, the wings, the skirt; each wing's own line and each skirt half's own drop
//         on the screen over its floor; every held pull, hold and capped drag done in `briskS` (the parent's 5 s)
//   SAT28 (v239 r5) every pull-track wholly inside the picture, both ends, every screen; the lift's track ends where it ends
//   SAT29 (v239 r5) the two unchecked payoffs seen: step 1's sun sweep and the choice's halo
//   SAT30 (v239 r6) the 3-2-1 at 3, 2 and 1 clear of every button, the strip, the satellite and his hold ring, on screen
//   SAT32 (v240 r2) the satellite drawn over its flame through the firing and the climb, four screens; planted found
const { fakeTouchInstall, makeFinger } = require("./noisy_drive.js");

// ---- in the page, once --------------------------------------------------------------------------------------------
function satInstall() {
  const L = window.__lp;
  if (window.__satH) return;
  L.noRender = true;
  const V = THREE.Vector3;
  // his one finger (the page's touches, as Chrome makes them: noisy_drive.js fakeTouchInstall -- pointer and touch events
  // on what is under it), rounded to whole px as a real touch is; a move to where it already is sends nothing
  const F = { on: false, x: 0, y: 0, sx: NaN, sy: NaN };
  const send = (type, x, y) => {
    if (type === "touchEnd") { window.__fakeTouch([{ type }]); return; }
    const nx = Math.round(x), ny = Math.round(y);
    if (type === "touchMove" && nx === F.sx && ny === F.sy) return;
    F.sx = nx; F.sy = ny; window.__fakeTouch([{ type, x: nx, y: ny }]);
  };
  // the player's touches for one frame: { a: down | move | up, x, y } or null
  const D = (x, y) => { F.on = true; F.x = x; F.y = y; return { a: "down", x, y }; };
  const Mv = (x, y) => { if (!F.on) return null; F.x = x; F.y = y; return { a: "move", x, y }; };
  const U = () => { if (!F.on) return null; F.on = false; return { a: "up" }; };
  const H = window.__satH = {
    // a fresh flight to the first frame of orbit, spawned as his card spawns him; the satellite unless `key`; `off`: none
    toOrbit(o) {
      o = o || {};
      H.up();
      L.api.setVehicle("shuttle"); spawnAtAirport(shmPadAirport());
      L.api.skipScreens(); L.api.clearStick(); L.api.setView(!!o.chase);
      for (let i = 0; i < 10; i++) L.update(1 / 60);
      shm.off = !!o.off;
      shmChoose(o.key || "satellite");
      mk.noLadder = false;
      L.api.setThrottle(true);
      for (let i = 0; i < 12 * 140 && sh.phase !== "orbit"; i++) { if (sh.phase !== "pad" && sh.phase !== "count") L.api.setThrottle(false); L.update(1 / 12); }
      L.api.setThrottle(false);
      for (let i = 0; i < 2; i++) L.update(1 / 60);
      return { phase: sh.phase, key: sh.m ? sh.m.key : null, step: sh.m ? sh.m.step : null };
    },
    // one frame's touch, applied (the page's input), then nothing else
    apply(t) {
      if (!t) return;
      if (t.a === "down") { if (H._down) send("touchEnd"); H._down = true; send("touchStart", t.x, t.y); }
      else if (t.a === "move") { if (H._down) send("touchMove", t.x, t.y); }
      else if (H._down) { H._down = false; send("touchEnd"); }
    },
    down(x, y) { H.apply(D(x, y)); },
    move(x, y) { H.apply(Mv(x, y)); },
    up() { H.apply(U()); },
    on() { return F.on; },
    f() { return { x: F.x, y: F.y }; },
    // a real press on a button (its own pointer handlers)
    press(e) { e.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true, pointerId: 21, pointerType: "touch", clientX: 0, clientY: 0 })); e.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, cancelable: true, pointerId: 21, pointerType: "touch", clientX: 0, clientY: 0 })); },
    shut() { for (const id of ["screenVehicle", "screenDir", "screenDest", "screenMission"]) el[id] && el[id].classList.add("hiddenS"); },
    tick(n) { for (let i = 0; i < (n || 1); i++) L.update(1 / 60); },
    k() { return sh.m && sh.m.k; },
    idx() { const k = H.k(); return k ? (k.fin ? 10 : k.i) : -1; },
    nDone() { const k = H.k(); return k ? k.done.filter(Boolean).length : -1; },
    // the current step's targets (px), as the game reads them this frame
    targets() { const m = sh.m, k = m && m.k; if (!k || k.fin || m.step === "home") return []; const r = k.rows[k.i]; const ts = r.targets ? r.targets(m) : []; return ts.map(t => ({ x: t.x, y: t.y, off: !!t.off })); },
    rect() { return Object.assign({}, shmRectPx(false)); },
    centre() { const r = H.rect(); return { x: (r.x0 + r.x1) / 2, y: (r.y0 + r.y1) / 2 }; },
    px(w) { L.camera.updateMatrixWorld(); const p = w.clone().project(L.camera); return { x: (p.x + 1) / 2 * innerWidth, y: (1 - p.y) / 2 * innerHeight, off: p.z >= 1 }; },
    // the semantic state of the mission (A12 a: the staged, the played and the witnessed compared field by field)
    sem() {
      const m = sh.m; if (!m || !m.k) return null;
      return { i: m.k.fin ? 10 : m.k.i, phase: m.k.phase, done: m.k.done.map(d => d ? 1 : 0).join(""), doors: +m.doors.toFixed(3), sel: m.sel, snapped: m.snapped, captured: m.captured, held: m.held,
               lift: +m.lift.toFixed(3), ant: m.ant.map(a => a ? 1 : 0).join(""), wing: m.wing.map(w => +w.toFixed(3)).join(","), open: +m.open.toFixed(3), free: !!m.free, inRing: m.inRing, fired: m.fired };
    },
    until(test, maxT) { let t = 0; for (let i = 0; i < (maxT || 60) * 60; i++) { if (test()) return t; L.update(1 / 60); t += 1 / 60; } return test() ? t : -1; },
    stripState() {
      const e = document.getElementById("mkStrip"); if (!e) return null;
      const kids = [...e.querySelectorAll(".mkIcon")];   // (v239 r2: the pictures only -- the band behind them is not one)
      return { n: kids.length, cur: kids.filter(c => c.classList.contains("cur")).length, curAt: kids.findIndex(c => c.classList.contains("cur")), done: kids.filter(c => c.classList.contains("done")).length, shown: !e.classList.contains("mkHidden") };
    },
    kitShown() {
      const sh_ = (id) => { const e = document.getElementById(id); return !!e && !e.classList.contains("mkHidden") && getComputedStyle(e).display !== "none"; };
      return { strip: sh_("mkStrip"), layer: sh_("mkLayer"), sight: !!mk.sightOn, ghost: !!mk.ghostOn, num: el.bigNum.classList.contains("on") };
    },
    // a seeded stream of the harness's own (never the page's)
    rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; },
    // ---- THE PLAYER, a generator: one yield a frame, each yield that frame's touch -- the same player for the page's
    // touches (H.drive) and for real CDP touches (the witness, SAT10). The current step done as a child does it:
    // `speed` px a frame of a dragging finger; `look` s he looks first; `waitGhost` he waits for the ghost hand; `noise`
    // (a stream): his finger wobbles `wob` px, lifts now and then mid-drag (`liftP` a frame), taps a little off.
    *stepGen(o, rec) {
      o = Object.assign({ speed: 8, look: 0, waitGhost: false, sel: 0, maxT: 150, noise: null, wob: 10, liftP: 0.01, pull: 0.6 }, o || {});
      const m = sh.m, k = m.k, i0 = k.i, key = k.rows[i0].key, N = o.noise, SB = TUNE.shuttle.mission.sat;
      const left = () => !k.fin && k.i === i0 && k.phase === "do" && sh.m === m && m.step !== "home";
      const jit = (s) => N ? (N() * 2 - 1) * o.wob * (s || 1) : 0;
      const lifts = () => !!N && N() < o.liftP;
      const over = () => k.stepT[i0] >= o.maxT;
      while (left() && !over() && (k.stepT[i0] < o.look || (o.waitGhost && k.lvl < 3))) yield null;
      const span = Math.min(innerWidth, innerHeight);
      while (left() && !over()) {
        const ts = H.targets();
        if (key === "doors") {
          const c = H.centre(); yield D(c.x + jit(), c.y + jit()); rec.touches++;
          while (left() && !over()) { yield N ? Mv(c.x + jit(), c.y + jit()) : null; if (lifts()) { yield U(); yield null; yield D(c.x + jit(), c.y + jit()); rec.touches++; } }
          yield U();
        } else if (key === "choose" || key === "antennas") {
          const tg = key === "choose" ? (ts[o.sel] && !ts[o.sel].off ? ts[o.sel] : null) : ts.find(p => !p.off);
          if (!tg) { yield null; continue; }
          const r = N ? mkHitR() * 0.6 * N() : 0, a = N ? N() * 6.283 : 0;
          yield D(tg.x + r * Math.cos(a), tg.y + r * Math.sin(a)); rec.touches++;
          yield null;
          if (N) for (let w = Math.floor(N() * 20); w > 0; w--) yield Mv(F.x + jit(0.3), F.y + jit(0.3));
          yield U();
          for (let w = 0; w < 6; w++) yield null;
        } else if (key === "release" || key === "booster") {
          const tg = ts[0]; if (!tg || tg.off) { yield null; continue; }
          yield D(tg.x + jit(0.4), tg.y + jit(0.4)); rec.touches++;
          // (his finger stays on the thing as it moves -- the satellite still rising, the camera settling)
          while (left() && !over()) { const t2 = H.targets()[0]; yield t2 && !t2.off ? Mv(t2.x + jit(0.4), t2.y + jit(0.4)) : null; if (lifts()) break; }
          yield U(); yield null;
        } else if (key === "reach" || key === "capture" || key === "back") {
          // a drag held toward where it must go, re-aimed as it goes (the stick, by the screen)
          const lx = innerWidth / 2 + jit(), ly = innerHeight / 2 + jit();
          yield D(lx, ly); rec.touches++;
          while (left() && !over()) {
            let from, to;
            if (key === "reach") { from = H.px(shmShipW(m.tip, new V())); to = H.targets()[0]; }
            else if (key === "capture") { const S = mk.sight; if (S) { from = { x: S.cx + m.mark[0] * S.R, y: S.cy - m.mark[1] * S.R }; to = { x: S.cx, y: S.cy }; } }
            else { from = H.px(shmShipW(new V(0, SB.bay[0][1], 0), new V())); to = H.px(shmWorld(new V(0, SB.bay[0][1], SB.back.fore), new V())); }
            if (!to || !from) { yield null; continue; }
            const dx = to.x - from.x, dy = to.y - from.y, d = Math.hypot(dx, dy) || 1;
            const mag = Math.min(1, o.speed / 8) * (N ? 0.7 + 0.5 * N() : 1);
            yield Mv(lx + dx / d * mag * span * TUNE.dragRangeX + jit(), ly + dy / d * mag * span * TUNE.dragRangeY + jit());
            if ((key === "reach" && m.snapT >= 0) || (key === "capture" && m.captured)) { yield U(); while (left() && !over()) yield null; }
            if (lifts()) { yield U(); yield null; yield null; break; }
          }
          yield U();
        } else if (key === "lift" || key === "wings") {
          // (v239 r3, hold-to-go) landed on the thing, pulled along its line `pull` of the drag's range at `speed` px a
          // frame, then HELD there while it goes -- a part at a time (the next wing: a new pull)
          const tg = ts.find(p => !p.off); if (!tg) { yield null; continue; }
          const part = () => key === "lift" ? 0 : shmWingCur(m), p0 = part();
          const axOf = () => key === "lift" ? shmLiftAxis(m) : shmWingAxis(m, Math.max(0, part()));
          let x = tg.x + jit(0.3), y = tg.y + jit(0.3), d = 0;
          const want = span * Math.min(TUNE.dragRangeX, TUNE.dragRangeY) * o.pull;
          yield D(x, y); rec.touches++;
          for (let n = 0; left() && !over() && part() === p0 && n < 60 * 90; n++) {
            if (d < want) { const ax = axOf(), st = Math.min(o.speed, want - d); x = Math.max(4, Math.min(innerWidth - 4, x + ax.ux * st + jit(0.3))); y = Math.max(4, Math.min(innerHeight - 4, y + ax.uy * st + jit(0.3))); d += st; yield Mv(x, y); }
            else yield N ? Mv(x + jit(0.2), y + jit(0.2)) : null;
            if (lifts()) break;
          }
          yield U(); yield null;
        } else yield null;
      }
      yield U();
      rec.ok = k.fin || k.i !== i0 || k.phase === "pay";
      rec.t = +k.stepT[i0].toFixed(2); rec.assisted = +k.assisted[i0].toFixed(2);
    },
    // a whole mission (or up to step `upTo`, 1-based, current): each step done, its payoff waited out; per step the
    // state as it is done (`sems`)
    *playGen(o, out) {
      o = o || {};
      const m = sh.m; out.T0 = m.T; out.steps = []; out.sems = [];
      for (let s = 0; s < 10 && sh.m === m && !m.k.fin; s++) {
        if (o.upTo && m.k.i + 1 >= o.upTo) break;
        const i0 = m.k.i, rec = { key: m.k.rows[i0].key, touches: 0, strip: H.stripState() };
        yield* H.stepGen(o, rec);
        out.steps.push(rec); out.sems.push(H.sem());
        let w = 0; while (sh.m === m && !m.k.fin && m.k.i === i0 && w++ < 1800) yield null;
        if (!rec.ok) break;
      }
      if (!o.upTo) { let w = 0; while (sh.m === m && !m.k.fin && w++ < 1800) yield null; }
      out.T = +(m.T - out.T0).toFixed(2); out.fin = m.k.fin; out.sem = H.sem(); out.log = m.k.log.slice();
    },
    // ---- (v239 r2) what is drawn where: the model posed as the frame would (noRender), boxes and rays
    pose() {
      shPoseModel(L.vehicleModel, 0); L.vehicleModel.updateWorldMatrix(true, true);
      const U = L.vehicleModel.userData; if (U.arm) U.arm.updateWorldMatrix(true, true);
      for (const o of shm.built.satellite.sats) o.updateMatrixWorld(true);
      // (v240 r3) and the station's act, as the frame draws it: without this every ray at the station met its LAST drawn
      // pose -- DA31 passed alone on a stale station and failed after a check that renders
      const D = shm.built.dock; if (D) for (const o of [D.station, D.module, ...(D.bags || []), ...(D.slots || [])]) if (o) o.updateWorldMatrix(true, true);
      L.camera.updateMatrixWorld();
    },
    drawn(o) { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; },
    // the corners of every drawn mesh's box under `o` (world), and its middle
    outline(o) {
      const pts = [], bb = new THREE.Box3(), all = new THREE.Box3();
      o.updateMatrixWorld(true);
      o.traverse(q => { if (!q.isMesh || !H.drawn(q)) return; if (!q.geometry.boundingBox) q.geometry.computeBoundingBox(); bb.copy(q.geometry.boundingBox).applyMatrix4(q.matrixWorld); all.union(bb); });
      if (all.isEmpty()) return pts;
      for (let k = 0; k < 8; k++) pts.push(new V(k & 1 ? all.max.x : all.min.x, k & 2 ? all.max.y : all.min.y, k & 4 ? all.max.z : all.min.z));
      pts.push(all.getCenter(new V()));
      return pts;
    },
    // (v239 r3) the corners of every drawn mesh's OWN box under `o` (each mesh's geometry box carried by its matrix: what
    // is drawn, not a world-axis box round a turned mesh, which overstates a turned one by up to its diagonal), and the
    // middle of them all
    outlineObb(o) {
      const pts = [], c = new V(); let n = 0;
      o.updateMatrixWorld(true);
      o.traverse(q => { if (!q.isMesh || !H.drawn(q)) return; if (!q.geometry.boundingBox) q.geometry.computeBoundingBox(); const b = q.geometry.boundingBox;
        for (let k = 0; k < 8; k++) { const p = new V(k & 1 ? b.max.x : b.min.x, k & 2 ? b.max.y : b.min.y, k & 4 ? b.max.z : b.min.z).applyMatrix4(q.matrixWorld); pts.push(p); c.add(p); n++; } });
      if (n) pts.push(c.multiplyScalar(1 / n));
      return pts;
    },
    boxPx(pts) {
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, off = 0;
      for (const p of pts) { const q = H.px(p); if (q.off) { off++; continue; } x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); }
      return { x0: Math.round(x0), x1: Math.round(x1), y0: Math.round(y0), y1: Math.round(y1), w: Math.round(x1 - x0), h: Math.round(y1 - y0), off };
    },
    // his orbiter's drawn meshes (the arm apart: it is what he moves), less any named
    orbMeshes(skip) {
      const U = L.vehicleModel.userData, out = [], sk = new Set();
      for (const n of skip || []) { const d = L.vehicleModel.getObjectByName(n); if (d) d.traverse(o => sk.add(o)); }
      U.orb.traverse(o => { if (o.isMesh && H.drawn(o) && !sk.has(o)) out.push(o); });
      return out;
    },
    // which of these world points the camera sees past `meshes` (a ray from the eye, stopped short of the point)
    seen(pts, meshes) {
      const rc = new THREE.Raycaster(), eye = L.camera.getWorldPosition(new V()), d = new V();
      return pts.map(p => { d.subVectors(p, eye); const len = d.length(); rc.set(eye, d.normalize()); rc.near = 0; rc.far = Math.max(0, len - 0.06 * shScale()); return rc.intersectObjects(meshes, false).filter(h => H.drawn(h.object)).length === 0; });
    },
    // a satellite's brightness as its materials are set this frame (colour + glow, mean over its paints)
    lum(i) { const U = shm.built.satellite.sats[i].userData; let s = 0; for (const mt of U.mats) s += (mt.color.r + mt.color.g + mt.color.b + 2 * (mt.emissive.r + mt.emissive.g + mt.emissive.b)) / 3; return s / U.mats.length; },
    lum0(i) { const U = shm.built.satellite.sats[i].userData; let s = 0; for (const mt of U.mats) { const c = mt.userData.c0, e = mt.userData.e0; s += (c.r + c.g + c.b + 2 * (e.r + e.g + e.b)) / 3; } return s / U.mats.length; },
    drive(g) { for (let r = g.next(); !r.done; r = g.next()) { H.apply(r.value); L.update(1 / 60); } H.up(); },
    play(o) { const out = {}; H.drive(H.playGen(o || {}, out)); return out; },
  };
}
// the page set up for the player: the page's touches (noisy_drive's), then the helpers
async function satSetup(page) { await page.evaluate(fakeTouchInstall); await page.evaluate(satInstall); }

module.exports = async function shuttleSatChecks({ newPage, check, beat }) {
  beat = beat || (() => {});
  const resize = async (page, w, h) => { await page.setViewportSize({ width: w, height: h }); await page.evaluate(() => window.dispatchEvent(new Event("resize"))); };
  const { page, errors } = await newPage(1024, 768);
  await satSetup(page);
  await page.waitForFunction(() => { window.__lp.api.setVehicle("shuttle"); return modelState.shuttleOrbiter === "ready" && modelState.shuttleStack === "ready"; }, null, { timeout: 90000, polling: 250 }).catch(() => {});
  const landed = await page.evaluate(() => modelState.shuttleOrbiter + "/" + modelState.shuttleStack);
  const ONLY = process.env.SAT_ONLY ? process.env.SAT_ONLY.split(",") : null;
  const sec = async (label, fn) => {
    if (ONLY && !ONLY.includes(label)) return;
    try { await fn(); } catch (e) { check(`shuttle sat ${label}: the section ran to its checks`, false, String(e && e.stack || e).slice(0, 500)); await page.evaluate(() => { window.__satH.up(); window.__lp.api.clearStick(); shm.off = false; mk.noLadder = false; window.__satH.shut(); }).catch(() => {}); }
    beat(label);
  };
  const FOUR = [["portrait", 390, 844], ["landscape", 844, 390]];
  const VP4 = [[390, 844], [844, 390], [1024, 768], [820, 1180]];

  // ---- SAT1. whole plays: each satellite, portrait and landscape, seat and chase -------------------------------------
  await sec("SAT1", async () => {
    const rows = [];
    // (v239 r2, N4 b: and the iPad's 820x1180, seat and chase, the gold one)
    for (const [orient, w, h] of FOUR.concat([["ipad", 820, 1180]])) {
      await resize(page, w, h);
      for (const chase of [false, true]) for (let sel = 0; sel < (orient === "ipad" ? 1 : 3); sel++) {
        rows.push(await page.evaluate(([chase, sel, orient]) => {
          const L = window.__lp, H = window.__satH, S = L.state;
          const f0 = Object.assign({}, L.flags);
          H.toOrbit({ chase });
          const m = sh.m;
          const order = [], strips = [];
          let bangs = 0, nan = 0, houseOff = 0, calmOff = 0, frames = 0;
          const was = { ex: false };
          // (each frame watched: the step order, the house shown and steady until the tenth star)
          const realUpdate = L.update;
          L.update = function (dt) {
            realUpdate.call(this, dt); frames++;
            if (S.exploding && !was.ex) bangs++; was.ex = S.exploding;
            const st = sh.m ? sh.m.step : "none";
            if (order[order.length - 1] !== st) { order.push(st); strips.push(H.stripState()); }
            if (!Number.isFinite(S.x + S.y + S.z)) nan++;
            if (el.skipBtn.classList.contains("hidden") || el.skipBtn.dataset.target !== "house") houseOff++;
            if (sh.m === m && !m.given && m.step !== "home" && !el.skipBtn.hasAttribute("data-calm")) calmOff++;
          };
          let r;
          try { r = H.play({ look: 1, speed: 8, sel }); } finally { L.update = realUpdate; }
          const f1 = L.flags;
          return { orient, chase, kind: ["gold", "dish", "drum"][sel], fin: r.fin, T: r.T, order: order.join(), strips: strips.map(s => s && (s.curAt + ":" + s.done)).join(" "),
                   steps: r.steps.map(s => s.key + ":" + s.t + (s.assisted ? "!" : "")).join(" "), sounds: Object.assign({}, m.sounds), chosen: f1.shmChosen,
                   payoffs: (f1.shmPayoffs || 0) - (f0.shmPayoffs || 0), mkSteps: (f1.mkSteps || 0) - (f0.mkSteps || 0), bangs, nan, houseOff, calmOff, assisted: r.steps.filter(s => s.assisted > 0).length };
        }, [chase, sel, orient]));
      }
    }
    console.log("SAT1 PLAYS\n" + rows.map(r => "  " + JSON.stringify(r)).join("\n"));
    const ORDER = "doors,choose,reach,capture,lift,antennas,wings,release,back,booster,done";
    // (read as each step begins; the last, at the tenth's payoff: its picture still current, stamped -- as every step's is
    // through its own payoff -- until the kit is put away)
    const STRIPS = "0:0 1:1 2:2 3:3 4:4 5:5 6:6 7:7 8:8 9:9 9:10";
    check("shuttle sat SAT1: a competent child's whole play by real touches -- each satellite (gold, dish, drum), portrait and landscape, from the seat and in chase (and the gold one on the iPad's 820x1180, both views): the ten steps in order and done, none by the help, one payoff, the strip's current picture and its stars right at every step (step n current with n-1 stars), no bang, nothing not-a-number, the house shown every frame and steady from step 1 to the tenth star",
      rows.length === 14 && rows.every(r => r.fin && r.order === ORDER && r.strips === STRIPS && r.assisted === 0 && r.payoffs === 1 && r.mkSteps === 10 && r.bangs === 0 && r.nan === 0 && r.houseOff === 0 && r.calmOff === 0 && r.chosen === r.kind),
      JSON.stringify(rows.map(r => ({ o: r.orient, c: r.chase, k: r.kind, fin: r.fin, order: r.order === ORDER || r.order, strips: r.strips === STRIPS || r.strips, a: r.assisted, p: r.payoffs, n: r.mkSteps, b: r.bangs, ho: r.houseOff, calm: r.calmOff }))));
    check("shuttle sat SAT1: each payoff sounds once a play -- the doors' sweep and the arm's rise, the clank, the clunk, the boing of the lift and each antenna, the chime of the wings, the whoosh, the picture's chime",
      rows.every(r => r.sounds.clank === 1 && r.sounds.clunk === 1 && r.sounds.whoosh === 2 /* the doors' sweep, the booster */ && r.sounds.chime >= 2 && r.sounds.boing >= 1 + (r.kind === "dish" ? 3 : 2)), JSON.stringify(rows.map(r => ({ k: r.kind, s: r.sounds }))));
  });

  // ---- SAT2. the four times --------------------------------------------------------------------------------------
  await sec("SAT2", async () => {
    await resize(page, 1024, 768);
    const t = await page.evaluate(() => {
      const L = window.__lp, H = window.__satH, out = [];
      for (let sel = 0; sel < 3; sel++) {
        const kind = ["gold", "dish", "drum"][sel], r = { kind, t3: TUNE.shuttle.mission.kit.ladder.t3 };
        H.toOrbit({ chase: true }); const fast = H.play({ look: 0, speed: 24, sel }); r.fastest = fast.T; r.fastestFin = fast.fin;
        H.toOrbit({ chase: true }); r.competent = H.play({ look: 1.5, speed: 8, sel }).T;
        H.toOrbit({ chase: true }); const slow = H.play({ waitGhost: true, speed: 4, sel }); r.slow = slow.T; r.slowAssisted = slow.steps.filter(s => s.assisted > 0).length;
        // hands-off: nothing touched; the help does every step with him (it picks TUNE's `pick`)
        H.toOrbit({ chase: true }); const m = sh.m, T0 = m.T;
        H.until(() => m.k.fin, 900);
        r.handsOff = +(m.T - T0).toFixed(3); r.fin = m.k.fin; r.sum = +shmSatHandsOff(TUNE.shuttle.mission.sat.choose.pick === sel ? kind : ["gold", "dish", "drum"][TUNE.shuttle.mission.sat.choose.pick]).toFixed(3);
        r.handsKind = shmSatKind(m);
        out.push(r);
      }
      return out;
    });
    console.log("SAT2 THE FOUR TIMES (s of mission time; chase, 1024x768)\n" +
      "  fastest: no look, a finger at 24 px a frame, each pull to 0.6 of the drag's range and held, taps at once\n" +
      "  competent: looks 1.5 s at each step first, 8 px a frame, the same pulls and holds\n" +
      "  slow: waits each step for the ghost hand (t3, " + (t[0] && t[0].t3) + " s), then 4 px a frame\n" +
      "  hands-off: touches nothing; the help does every step with him after its minute\n" +
      t.map(r => "  " + JSON.stringify(r)).join("\n"));
    // (v239 r3: the floor on the fastest is gone -- it pinned padding; the harness measures its scripts, only the playtest
    // can say how long he takes. Each step ends a frame after its condition is met; ten steps: within 20 frames of the sum)
    check("shuttle sat SAT2 (A12 c): hands-off, nothing touched, the help completes the mission in EXACTLY the time TUNE gives -- each step's t4 + its help's own time + its payoff, summed (shmSatHandsOff), within 20 frames; the fastest possible play completes; every time printed (fastest, competent, slow, hands-off) with its script's assumptions",
      t.every(r => r.fin && Math.abs(r.handsOff - r.sum) <= 20 / 60 && r.fastestFin), JSON.stringify(t));
  });

  // ---- SAT3. per gesture ----------------------------------------------------------------------------------------
  await sec("SAT3", async () => {
    await resize(page, 1024, 768);
    const g = await page.evaluate(() => {
      const L = window.__lp, H = window.__satH, out = {};
      // (a) the doors creep only while a finger is held, stop on release, never close, his hold anywhere off the buttons
      H.toOrbit({ chase: true });
      const m = sh.m, c = H.centre();
      const d0 = m.doors; H.tick(60); const dIdle = m.doors - d0;
      H.down(c.x + 60, c.y - 40); H.tick(60); const dHeld = m.doors; H.up(); H.tick(60); const dAfter = m.doors;
      let back = 0, prev = m.doors; for (let i = 0; i < 120; i++) { H.tick(); if (m.doors < prev - 1e-9) back++; prev = m.doors; }
      out.doors = { dIdle, dHeld: +dHeld.toFixed(3), dAfter: +dAfter.toFixed(3), back, shipDoors: +sh.doors.toFixed(3) };
      // (b) a tap off every target at the choice costs nothing
      shmSatStage(2, 0); H.tick(240);
      const ts = H.targets(), r = H.rect();
      let far = null; for (const [x, y] of [[r.x0 + 4, r.y0 + 4], [r.x1 - 4, r.y0 + 4], [r.x0 + 4, r.y1 - 4], [r.x1 - 4, r.y1 - 4]]) if (ts.every(q => q.off || Math.hypot(q.x - x, q.y - y) > mkHitR() * 1.2)) { far = { x, y }; break; }
      const s0 = JSON.stringify(H.sem()); H.down(far.x, far.y); H.tick(2); H.up(); H.tick(30);
      out.offTap = { far, same: JSON.stringify(H.sem()) === s0, sel: m.sel };
      // (c) the reach: a drag moves the hand; a lifted finger leaves it where it is (below t4); the snap finishes by itself
      H.toOrbit({ chase: true }); const m2 = sh.m; shmSatStage(3, 0); H.tick(240);
      const lx = innerWidth / 2, ly = innerHeight / 2, span = Math.min(innerWidth, innerHeight);
      const tip0 = m2.tip.clone(); H.down(lx, ly); H.move(lx + span * 0.2, ly); H.tick(45);   /* (v239 r2: the reach's slower rate) */ const tip1 = m2.tip.clone(); H.up(); H.tick(240); const tip2 = m2.tip.clone();
      out.reach = { moved: +tip1.distanceTo(tip0).toFixed(3), driftAfterLift: +tip2.distanceTo(tip1).toFixed(5) };
      // the snap: put him just inside snapR and lift at once
      const pin = shmPin(m2.sel, new THREE.Vector3()); m2.tip.x = pin.x + TUNE.shuttle.mission.sat.reach.snapR * 0.9; m2.tip.z = pin.z;
      H.down(lx, ly); H.move(lx - span * 0.15, ly); H.tick(2); H.up();
      out.snap = { began: m2.snapT >= 0 || m2.snapped, t: H.until(() => m2.snapped || m2.k.i > 2, 5) };
      // (d) the hold at the release: progress only while held on the hand; lifted, the snares stay as they were
      shmSatStage(8, 0); H.tick(240);
      const tr = H.targets()[0]; H.down(tr.x, tr.y); H.tick(20); const o1 = m2.open; H.up(); H.tick(60); const o2 = m2.open;
      out.release = { o1: +o1.toFixed(3), o2: +o2.toFixed(3) };
      // (e) the count: held, 3-2-1; released at "2", it stands down (the digit down that frame); held again, from 3
      shmSatStage(10, 0); H.tick(240);
      const tb = H.targets()[0]; const seen = [];
      H.down(tb.x, tb.y);
      const BT = TUNE.shuttle.mission.sat.booster.beat;   // (v239 r2: one digit every `beat` s)
      for (let i = 0; i < 60 * BT * 1.5; i++) { H.tick(); const n = el.bigNum.classList.contains("on") ? el.bigNum.textContent : ""; if (seen[seen.length - 1] !== n) seen.push(n); }
      H.up(); H.tick(); const downAfter = !el.bigNum.classList.contains("on") || !/[123]/.test(el.bigNum.textContent);
      H.tick(30); const again = []; H.down(tb.x, tb.y);
      for (let i = 0; i < 60 * (3 * BT + 1) && !m2.fired; i++) { H.tick(); const n = el.bigNum.classList.contains("on") ? el.bigNum.textContent : ""; if (again[again.length - 1] !== n) again.push(n); }
      H.up();
      out.count = { seen, downAfter, again, fired: m2.fired, stood: L.flags.shmCountStood || 0 };
      return out;
    });
    console.log("SAT3 " + JSON.stringify(g));
    check("shuttle sat SAT3 (step 1): the doors creep open only while a finger is held (anywhere off the buttons), stop when it lifts, never close again; the ship's doors are the mission's",
      g.doors.dIdle === 0 && g.doors.dHeld > 0.05 && g.doors.dAfter === g.doors.dHeld && g.doors.back === 0 && g.doors.shipDoors === g.doors.dAfter, JSON.stringify(g.doors));
    check("shuttle sat SAT3 (step 2): a tap off every target costs nothing -- the mission's state unchanged, nothing chosen",
      !!g.offTap.far && g.offTap.same && g.offTap.sel === -1, JSON.stringify(g.offTap));
    check("shuttle sat SAT3 (steps 3, 8): his drag moves the hand and a lifted finger leaves it where it is (no drift, the help not yet due); within snapR the snap begins on his drag and finishes by itself after he lifts; the snares open only while he holds the hand, and stay as they were when he lifts",
      g.reach.moved > 0.2 && g.reach.driftAfterLift === 0 && g.snap.began && g.snap.t >= 0 && g.release.o1 > 0.05 && g.release.o2 === g.release.o1, JSON.stringify({ reach: g.reach, snap: g.snap, release: g.release }));
    check("shuttle sat SAT3 (step 10, A7: the launch's law): held on the satellite the count goes 3, 2; lifted it stands down, the digit gone that frame; held again it starts from 3 and goes 3, 2, 1 to the booster",
      g.count.seen.filter(Boolean).slice(0, 2).join() === "3,2" && g.count.downAfter && g.count.again.filter(Boolean).join() === "3,2,1" && g.count.fired && g.count.stood >= 1, JSON.stringify(g.count));
  });

  // ---- SAT4. nothing times out ------------------------------------------------------------------------------------
  await sec("SAT4", async () => {
    await resize(page, 1024, 768);
    const r = await page.evaluate(() => {
      const L = window.__lp, H = window.__satH, out = { stall: [], open: [] };
      for (let n = 1; n <= 10; n++) {
        H.toOrbit({ chase: n % 2 === 0 }); if (n > 1) shmSatStage(n, (n - 1) % 3);
        mk.noLadder = true;
        H.tick(30); const s0 = JSON.stringify(H.sem()), st0 = sh.m.step;
        H.tick(60 * 300);
        out.stall.push({ n, same: JSON.stringify(H.sem()) === s0, step: sh.m.step === st0, lvl: sh.m.k.lvl, assisted: sh.m.k.assisted[n - 1] });
        mk.noLadder = false;
      }
      // the ladder on: a step left alone is still open one frame before t4, and the help then finishes it in its own time
      const L4 = TUNE.shuttle.mission.kit.ladder.t4;
      for (const n of [1, 3, 7, 9]) {
        H.toOrbit({ chase: true }); if (n > 1) shmSatStage(n, 0);
        const m = sh.m, k = m.k; k.idle = 0;
        let f = 0; while (k.idle < L4 - 1.5 / 60 && f < 60 * 70) { H.tick(); f++; }
        const before = { open: k.i === n - 1 && k.phase === "do", lvl: k.lvl, assisted: k.assisted[n - 1] };
        H.tick(3);
        const at = { lvl: k.lvl, assisting: k.assisted[n - 1] > 0 };
        const tDone = H.until(() => k.i !== n - 1 || k.phase !== "do", 30);
        out.open.push({ n, before, at, tDone: +tDone.toFixed(2), want: +sh.m.k.rows[n - 1].assistTime(shmSatKind(m)).toFixed(2) });
      }
      out.table = mkTransitions.slice();
      return out;
    });
    console.log("SAT4 " + JSON.stringify(r));
    check("shuttle sat SAT4 (A4): nothing expires -- each of the ten steps, stalled five minutes hands-off with the ladder held off, is exactly as it was (the same step, the same state, nothing done for him)",
      r.stall.length === 10 && r.stall.every(s => s.same && s.step && s.lvl === 0 && s.assisted === 0), JSON.stringify(r.stall));
    check("shuttle sat SAT4 (A4): the step engine's whole table is do->do, do->pay, pay->pay, pay->do(next), pay->fin -- no fail, no expiry, no way back",
      r.table.join() === "do->do,do->pay,pay->pay,pay->do(next),pay->fin", JSON.stringify(r.table));
    check("shuttle sat SAT4 (A4): with the ladder on, a step left alone is still open one frame before t4 (nothing done for him yet), and from t4 the help finishes it in its own fixed time (within 3 frames)",
      r.open.every(o => o.before.open && o.before.lvl === 3 && o.before.assisted === 0 && o.at.lvl === 4 && o.at.assisting && Math.abs(o.tDone + 3 / 60 - o.want) <= 3 / 60 + 1e-6), JSON.stringify(r.open));
  });

  // ---- SAT5. the house at each step -------------------------------------------------------------------------------
  await sec("SAT5", async () => {
    await resize(page, 390, 844);
    const r = await page.evaluate(() => {
      const L = window.__lp, H = window.__satH, out = [];
      for (let n = 1; n <= 10; n++) {
        H.toOrbit({ chase: n % 2 === 1 }); if (n > 1) shmSatStage(n, (n + 1) % 3);
        H.tick(120);
        if (n === 4) { const c = H.centre(); H.down(c.x, c.y); H.move(c.x + 40, c.y); H.tick(5); }
        if (n === 10) { const t = H.targets()[0]; H.down(t.x, t.y); H.tick(40); }
        const before = H.kitShown(), m = sh.m, h0 = L.flags.shuttleHomes || 0;
        H.press(el.skipBtn); H.up(); H.tick(1);
        const after = H.kitShown();
        out.push({ n, before, after, step: m.step, homes: (L.flags.shuttleHomes || 0) - h0, phase: sh.phase });
        H.tick(180);
        const later = H.kitShown();
        out[out.length - 1].later = Object.values(later).some(Boolean);
      }
      // the next flight: at step 1
      H.toOrbit({ chase: true });
      out.push({ next: { step: sh.m.step, i: sh.m.k.i, doors: sh.m.doors } });
      return out;
    });
    console.log("SAT5 " + JSON.stringify(r));
    const ten = r.slice(0, 10), next = r[10].next;
    check("shuttle sat SAT5 (A10): the house by a real press at each of the ten steps -- home that frame (one home, the mission's step 'home'), and on that frame the strip, the rings, the sight and the ghost gone and the numeral down (each shown before where the step shows it: the strip always, the sight at 4, the count at 10); nothing of the kit 3 s on",
      ten.every(o => o.homes === 1 && o.step === "home" && !Object.values(o.after).some(Boolean) && o.before.strip && !o.later) && ten[3].before.sight && ten[9].before.num, JSON.stringify(ten));
    check("shuttle sat SAT5: the flight after a house starts the mission at step 1 (the doors shut, nothing kept)", next.step === "doors" && next.i === 0 && next.doors === 0, JSON.stringify(next));
  });

  // ---- SAT6. the touch law (A3) ---------------------------------------------------------------------------------
  await sec("SAT6", async () => {
    const all = [];
    for (const [w, h] of VP4) {
      await resize(page, w, h);
      all.push(await page.evaluate(([w, h]) => {
        const L = window.__lp, H = window.__satH, out = [], SB = TUNE.shuttle.mission.sat, V = THREE.Vector3;
        const btnRects = () => Object.keys(BUTTONS).map(id => el[id]).filter(e => e && !e.classList.contains("hidden") && getComputedStyle(e).display !== "none" && e.offsetWidth > 0).map(e => { const r = e.getBoundingClientRect(); return { id: e.id, x0: r.left, x1: r.right, y0: r.top, y1: r.bottom }; });
        const dRect = (p, r) => Math.hypot(Math.max(r.x0 - p.x, 0, p.x - r.x1), Math.max(r.y0 - p.y, 0, p.y - r.y1));
        // the reader: what of a ring (centre, radius) lies under a button, the strip, the sight, off the screen -- or
        // outside the part of the picture he can see (v239 r2, L1: shmRectPx -- the dash, the brow, the pillars, the
        // buttons' rows and the kit's bands cut away); `self` the band a thing may lie in (the sight itself: its rect is
        // the one without the sight)
        window.__satReader = (t, R, self) => {
          const bad = [];
          for (const b of btnRects()) if (dRect(t, b) < R) bad.push(b.id);
          const S = mk.stripOn && mk.strip; if (S && dRect(t, { x0: S.x0, x1: S.x1, y0: S.y0, y1: S.y1 }) < R) bad.push("strip");
          const G = mk.sightOn && mk.sight; if (self !== "sight" && G && Math.hypot(t.x - G.cx, t.y - G.cy) < G.R + R) bad.push("sight");
          if (t.x - R < 0 || t.x + R > innerWidth || t.y - R < 0 || t.y + R > innerHeight) bad.push("offscreen");
          const C = shmRectPx(self === "sight"); if (t.x - R < C.x0 - 2 || t.x + R > C.x1 + 2 || t.y - R < C.y0 - 2 || t.y + R > C.y1 + 2) bad.push("rect");
          return bad;
        };
        const read = (chase, n, sel, atT3) => {
          const R = mkHitR(), ts = H.targets().filter(t => !t.off);
          let minSep = Infinity; for (let a = 0; a < ts.length; a++) for (let b = a + 1; b < ts.length; b++) minSep = Math.min(minSep, Math.hypot(ts[a].x - ts[b].x, ts[a].y - ts[b].y));
          const bad = ts.map(t => window.__satReader(t, R)).flat();
          // step 9: the ring he steers to, eight points round its rim; step 4: the sight's whole circle
          if (n === 9) { const y = SB.bay[0][1]; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; const p = H.px(shmWorld(new V(Math.cos(a) * SB.back.ringR, y, SB.back.fore + Math.sin(a) * SB.back.ringR), new V())); for (const b of window.__satReader(p, 0)) bad.push("ring:" + b); } }
          if (n === 4) { const G = mk.sight; if (!G) bad.push("no sight"); else for (const b of window.__satReader({ x: G.cx, y: G.cy }, G.R, "sight")) bad.push("sight:" + b); }
          out.push({ chase, n, sel, atT3, nT: ts.length, gesture: sh.m.k.rows[n - 1].gesture, bad, minSep: ts.length > 1 ? Math.round(minSep) : null, R });
        };
        for (const chase of [false, true]) for (let n = 1; n <= 10; n++) for (let sel = 0; sel < (n <= 2 ? 1 : 3); sel++) {
          H.toOrbit({ chase }); if (n > 1) shmSatStage(n, sel); H.tick(330);
          read(chase, n, sel, false);
          // (v239 r5, EDITED: t2 "the camera closes in" is gone, the parent's "moves or goes") the same with the ladder at
          // its ghost rung, t3 (the help showing the move: nothing he must touch moved by it)
          const k = sh.m.k; k.idle = TUNE.shuttle.mission.kit.ladder.t3; H.tick(300);
          read(chase, n, sel, k.lvl === 3);
        }
        // the reader can see: a target planted under the strip, under the sight (staged at 4), under the house -- and from
        // the seat, under the dash and under a pillar
        H.toOrbit({ chase: true }); shmSatStage(4, 0); H.tick(60);
        const S = mk.strip, G = mk.sight, hb = el.skipBtn.getBoundingClientRect(), R = mkHitR();
        const planted = { strip: window.__satReader({ x: (S.x0 + S.x1) / 2, y: (S.y0 + S.y1) / 2 }, R), sight: window.__satReader({ x: G.cx, y: G.cy }, R), house: window.__satReader({ x: hb.left + hb.width / 2, y: hb.top + hb.height / 2 }, R) };
        H.toOrbit({ chase: false }); shmSatStage(5, 0); H.tick(60);
        const dash = el.dash.getBoundingClientRect(), pl = document.getElementById("pillarL"), pr = pl && getComputedStyle(pl).display !== "none" ? pl.getBoundingClientRect() : null;
        planted.dash = window.__satReader({ x: innerWidth / 2, y: dash.top + 10 }, R);
        planted.pillar = pr && pr.width > 0 ? window.__satReader({ x: (pr.left + pr.right) / 2, y: (pr.top + pr.bottom) / 2 }, R) : ["no pillar"];
        delete window.__satReader;
        return { vp: w + "x" + h, out, planted, R: mkHitR(), floor: TUNE.shuttle.mission.kit.hit.floor };
      }, [w, h]));
    }
    const badOf = (a) => a.out.filter(o => o.bad.length || (o.minSep !== null && o.minSep < 2 * o.R));
    console.log("SAT6\n" + all.map(a => "  " + JSON.stringify({ vp: a.vp, planted: a.planted, bad: badOf(a) })).join("\n"));
    check("shuttle sat SAT6 (A3; v239 r2, L1): every target of every step (each satellite), on four screens, from the seat and in chase, settled and again at the ladder's ghost rung (t3; v239 r5: t2 is gone) -- its whole ring (the hit radius, never under its floor) inside the part of the picture he can see (clear of the dash, the brow, the pillars), clear of every button, the strip and the sight; step 9's ring (eight points of its rim) and step 4's whole sight the same; where a step has more than one target, at least two radii apart",
      // (a step steered to a place drawn in the world -- step 9's ring -- has no target to touch: every other has one)
      all.every(a => a.R >= a.floor && a.out.length > 0 && a.out.every(o => (o.gesture === "steer" || o.n === 4 ? o.nT === 0 : o.nT >= 1) && o.bad.length === 0 && (o.minSep === null || o.minSep >= 2 * o.R)) && a.out.filter(o => o.atT3).length * 2 === a.out.length),
      JSON.stringify(all.map(a => ({ vp: a.vp, n: a.out.length, atT3: a.out.filter(o => o.atT3).length, bad: badOf(a).slice(0, 6), none: a.out.filter(o => (o.gesture === "steer" || o.n === 4) !== (o.nT === 0)).map(o => o.n + ":" + o.sel + (o.chase ? "c" : "s")) }))));
    check("shuttle sat SAT6 (A5; v239 r2, L1): the same reader finds a target planted under the strip, under the sight and under the house, and from the seat under the dash and under a pillar -- four screens",
      all.every(a => a.planted.strip.includes("strip") && a.planted.sight.includes("sight") && a.planted.house.includes("skipBtn") && a.planted.dash.includes("rect") && a.planted.pillar.includes("rect")), JSON.stringify(all.map(a => ({ vp: a.vp, p: a.planted }))));
  });

  // ---- SAT7. the strip's box -----------------------------------------------------------------------------------
  await sec("SAT7", async () => {
    const boxes = [];
    for (const [w, h] of [[390, 844], [844, 390], [1024, 768], [820, 1180]]) {
      await resize(page, w, h);
      boxes.push(await page.evaluate(([w, h]) => {
        const L = window.__lp, H = window.__satH, out = { vp: w + "x" + h };
        for (const chase of [false, true]) {
          H.toOrbit({ chase }); H.tick(30);
          const btns = Object.keys(BUTTONS).map(id => el[id]).filter(e => e && !e.classList.contains("hidden") && getComputedStyle(e).display !== "none" && e.offsetWidth > 0).map(e => e.getBoundingClientRect());
          for (const n of [10, 13]) {
            const b = mkStripBox(n), need = (n - 1) * b.icon + b.cur + (n - 1) * b.gap, x0 = (b.x0 + b.x1) / 2 - need / 2, x1 = x0 + need;
            const clash = btns.filter(r => !(r.right <= x0 || r.left >= x1 || r.bottom <= b.y0 || r.top >= b.y1)).length;
            out[(chase ? "chase" : "seat") + n] = { mode: b.mode, x0: Math.round(x0), x1: Math.round(x1), y0: Math.round(b.y0), y1: Math.round(b.y1), icon: +b.icon.toFixed(1), cur: +b.cur.toFixed(1), clash, inside: x0 >= 0 && x1 <= w && b.y0 >= 0 && b.y1 <= h };
          }
          // the strip as drawn (10 pictures): its real box, clear of the buttons
          // (the strip's node is a full-screen layer, inset 0, that takes no touch: its pictures are what is drawn)
          const rs = [...document.querySelectorAll("#mkStrip .mkIcon")].map(c => c.getBoundingClientRect());
          const e = { left: Math.min(...rs.map(r => r.left)), right: Math.max(...rs.map(r => r.right)), top: Math.min(...rs.map(r => r.top)), bottom: Math.max(...rs.map(r => r.bottom)) };
          // (v239 r2) flat pictures on a band, nothing like a button: no frame, no fill, no ring of shadow round any picture
          const ics = [...document.querySelectorAll("#mkStrip .mkIcon")].map(e => getComputedStyle(e)), band = document.querySelector("#mkStrip .mkBand");
          out[(chase ? "chase" : "seat") + "style"] = { flat: ics.every(c => parseFloat(c.borderTopLeftRadius) === 0 && c.boxShadow === "none" && /rgba\(0, 0, 0, 0\)|transparent/.test(c.backgroundColor) && c.borderTopStyle === "none"), band: !!band && getComputedStyle(band).display !== "none" && band.getBoundingClientRect().width > 0 };
          out[(chase ? "chase" : "seat") + "drawn"] = { x0: Math.round(e.left), x1: Math.round(e.right), y0: Math.round(e.top), y1: Math.round(e.bottom), clash: btns.filter(r => !(r.right <= e.left || r.left >= e.right || r.bottom <= e.top || r.top >= e.bottom)).length };
        }
        return out;
      }, [w, h]));
    }
    console.log("SAT7 THE STRIP'S BOX (px)\n" + boxes.map(b => "  " + JSON.stringify(b)).join("\n"));
    const MIN = 24;
    check(`shuttle sat SAT7 (A5): the strip's box for 10 and 13 pictures on four screens (390x844 and 844x390 printed), from the seat and in chase -- on the screen, over no button, its pictures at least ${MIN} px; the strip as drawn over no button`,
      boxes.every(b => ["seat10", "seat13", "chase10", "chase13"].every(k => b[k].inside && b[k].clash === 0 && b[k].icon >= MIN) && b.seatdrawn.clash === 0 && b.chasedrawn.clash === 0), JSON.stringify(boxes));
    check("shuttle sat SAT7 (v239 r2, the critic): the strip reads as pictures on a band, not as buttons -- no picture has a frame, a fill or a ring of shadow, and a band lies behind them; four screens, both views",
      boxes.every(b => b.seatstyle.flat && b.seatstyle.band && b.chasestyle.flat && b.chasestyle.band), JSON.stringify(boxes.map(b => ({ vp: b.vp, s: b.seatstyle, c: b.chasestyle }))));
  });

  // ---- SAT8. steps 9 and 10 by the screen -------------------------------------------------------------------------
  await sec("SAT8", async () => {
    const res = [];
    for (const [w, h] of [[390, 844], [844, 390]]) {
      await resize(page, w, h);
      res.push(await page.evaluate(([w, h]) => {
        const L = window.__lp, H = window.__satH, out = { vp: w + "x" + h, dirs: {} }, SB = TUNE.shuttle.mission.sat;
        const span = Math.min(innerWidth, innerHeight);
        for (const chase of [false, true]) {
          // step 9: pure drags (a finger held one plain way on the screen, 8 s): where each comes to rest
          for (const [nm, ux, uy] of [["right", 1, 0], ["left", -1, 0], ["up", 0, -1], ["down", 0, 1]]) {
            H.toOrbit({ chase }); shmSatStage(9, 0); H.tick(240);
            const m = sh.m, lx = innerWidth / 2, ly = innerHeight / 2;
            const ring = H.px(shmWorld(new THREE.Vector3(0, SB.bay[0][1], SB.back.fore), new THREE.Vector3())), ship = H.px(shmShipW(new THREE.Vector3(0, SB.bay[0][1], 0), new THREE.Vector3()));
            H.down(lx, ly); H.move(lx + ux * span * 0.3, ly + uy * span * 0.3);
            for (let i = 0; i < 60 * 16 && !m.inRing; i++) H.tick();   // (v239 r2: the slide's slower rate)
            H.up();
            const toRing = [(ring.x - ship.x), (ring.y - ship.y)], d = Math.hypot(toRing[0], toRing[1]) || 1;
            out.dirs[(chase ? "c" : "s") + ":" + nm] = { lat: +m.lat.toFixed(2), fore: +m.fore.toFixed(2), inRing: m.inRing, cosToRing: +((ux * toRing[0] + uy * toRing[1]) / d).toFixed(2) };
          }
        }
        // step 10: the satellite's target over the floor, the digit below the strip
        H.toOrbit({ chase: false }); shmSatStage(10, 0); H.tick(240);
        const t = H.targets()[0]; H.down(t.x, t.y); H.tick(40);
        const nb = el.bigNum.getBoundingClientRect(), S = mk.strip;
        // (its box at the START of each digit's beat, the largest it is drawn: numBeat scales it from 1.5 -- CSS time, so
        // the rect read here may be anywhere in that beat; its middle is not)
        const cy = (nb.top + nb.bottom) / 2, beatTop = cy - el.bigNum.offsetHeight * 1.5 / 2;
        out.digit = { top: Math.round(beatTop), stripBottom: Math.round(S.y1), shown: el.bigNum.classList.contains("on"), txt: el.bigNum.textContent };
        // the picker opened mid-count: behind its cards the world is held (flight.js, v212), the count with it -- its
        // clock and digit unchanged, the cards over the digit; shut with his finger up, it stands down that frame
        // (menuOpen() is passed as busy: the frame the world runs under an open picker, it stands down)
        H.press(el.menuBtn); H.tick(3); const c0 = sh.m.cnt.t, d0 = el.bigNum.textContent; H.tick(60);
        const scr = document.querySelector(".screen:not(.hiddenS)"), zs = scr ? +getComputedStyle(scr).zIndex : 0;
        out.menuHeld = { open: L.menuOpen(), same: sh.m.cnt.t === c0 && el.bigNum.textContent === d0, counting: sh.m.counting, covered: zs > +getComputedStyle(el.bigNum).zIndex };
        H.up(); H.shut(); H.tick(1);
        out.menuBusy = { counting: sh.m.counting, num: el.bigNum.classList.contains("on") && /[123]/.test(el.bigNum.textContent) }; H.tick(3);
        return out;
      }, [w, h]));
    }
    console.log("SAT8 " + JSON.stringify(res));
    // the drag toward the ring on the screen is the one that reaches it; the others rest at the slide's corners or its start
    check("shuttle sat SAT8 (A7, step 9): pure drags on the screen, portrait and landscape, seat and chase -- the one of the four ways that points at the ring (on the picture) brings it into the ring; the ones pointing away rest outside it, still, never through the ring",
      res.every(r => ["s", "c"].every(v => { const ds = ["right", "left", "up", "down"].map(n => r.dirs[v + ":" + n]); const best = ds.reduce((a, b) => b.cosToRing > a.cosToRing ? b : a); return best.inRing && ds.filter(d => d.cosToRing < 0).every(d => !d.inRing); })),
      JSON.stringify(res.map(r => r.dirs)));
    check("shuttle sat SAT8 (A7, step 10): the count's digit drawn below the strip (its box's top under the strip's bottom); the picker opened mid-count holds it with the world behind the cards (its clock and digit unchanged, the cards over it) and, shut with his finger up, it stands down that frame",
      res.every(r => r.digit.shown && r.digit.top >= r.digit.stripBottom && r.menuHeld.open && r.menuHeld.same && r.menuHeld.covered && !r.menuBusy.counting && !r.menuBusy.num), JSON.stringify(res.map(r => ({ d: r.digit, h: r.menuHeld, m: r.menuBusy }))));
  });

  // ---- SAT9. the ladder and the finger -------------------------------------------------------------------------
  await sec("SAT9", async () => {
    await resize(page, 1024, 768);
    const r = await page.evaluate(() => {
      const L = window.__lp, H = window.__satH, out = {}, K = TUNE.shuttle.mission.kit.ladder;
      // a finger resting (centred: no command) through t4 + 10 s at the reach: the help never moves the hand and the
      // camera holds its framing; lifted, the help begins (v239 r5: the camera rung, t2, is gone)
      H.toOrbit({ chase: true }); shmSatStage(3, 0); H.tick(60);
      const m = sh.m, k = m.k, c = H.centre();
      H.down(c.x, c.y);
      const tip0 = m.tip.clone();
      for (let i = 0; i < 60 * (K.t4 + 10); i++) H.tick();
      out.under = { lvl: k.lvl, assisted: k.assisted[2], tipMoved: +m.tip.distanceTo(tip0).toFixed(5) };
      // with the finger down past every rung: the camera's place not moved (cP the same over a second)
      const cp0 = m.cP.clone(); H.tick(60); out.camUnder = +m.cP.distanceTo(cp0).toFixed(4);
      H.up(); H.tick(2); out.lifted = { lvl: k.lvl };
      H.tick(60); out.liftedHelp = { assisted: +k.assisted[2].toFixed(2) };
      // (v239 r5) the rung is gone: no `tight` state in the engine, no t2 in TUNE, the other rungs' times as they were
      out.noTight = { inK: "tight" in k, t2: "t2" in K, times: [K.t1, K.t3, K.t4].join() };
      // the clock stands still behind the picker: idle frozen while it is open
      H.toOrbit({ chase: true }); shmSatStage(5, 1); H.tick(60 * 5);
      const k2 = sh.m.k, i0 = k2.idle, T0 = sh.m.T;
      H.press(el.menuBtn); for (let i = 0; i < 60 * 20; i++) H.tick();
      out.picker = { open: menuOpen(), dIdle: +(k2.idle - i0).toFixed(4), dT: +(sh.m.T - T0).toFixed(4) };
      H.shut(); H.tick(2);
      return out;
    });
    console.log("SAT9 " + JSON.stringify(r));
    check("shuttle sat SAT9 (A4; v239 r5, EDITED: the camera rung removed): a finger resting on the glass through t4 + 10 s -- the help never runs under it (nothing assisted, the hand not moved) and the camera holds still; lifted, the help begins",
      r.under.assisted === 0 && r.under.tipMoved === 0 && r.camUnder < 1e-3 && r.lifted.lvl === 4 && r.liftedHelp.assisted > 0, JSON.stringify(r));
    check("shuttle sat SAT9 (v239 r5, the parent's \"visibly moves or goes\"): the camera rung is GONE for the whole mission -- no `tight` state in the step engine, no `t2` in TUNE's ladder; the other rungs keep their times (t1 6, t3 24, t4 60)",
      r.noTight.inK === false && r.noTight.t2 === false && r.noTight.times === "6,24,60", JSON.stringify(r.noTight));
    check("shuttle sat SAT9 (A4): the picker open 20 s mid-step holds the world -- the ladder's clock and the mission's time unmoved",
      r.picker.open && r.picker.dIdle === 0 && r.picker.dT === 0, JSON.stringify(r.picker));
  });

  // ---- SAT10. the staging door against the real play --------------------------------------------------------------
  await sec("SAT10", async () => {
    await resize(page, 1024, 768);
    // the witness: one whole play by REAL touches (CDP's own touch events, each seen by the page before its frame), the
    // very same player, against the page's touches -- field by field at every step's end
    const witness = {};
    for (const input of ["page", "cdp"]) {
      await page.evaluate(() => { const H = window.__satH; H.toOrbit({ chase: false }); window.__satOut = {}; window.__satGen = H.playGen({ look: 0.5, speed: 9, sel: 2 }, window.__satOut); });
      const finger = makeFinger(page, { input });
      await finger.init();
      let frames = 0;
      for (; frames < 60 * 240; frames++) {
        const r = await page.evaluate(() => { const g = window.__satGen.next(); return g.done ? null : (g.value || 0); });
        if (r === null) break;
        if (r) { if (r.a === "down") await finger.send("touchStart", r.x, r.y); else if (r.a === "move") await finger.send("touchMove", r.x, r.y); else await finger.send("touchEnd"); }
        await page.evaluate(async (a) => { await window.__ndArrive(...a); window.__lp.update(1 / 60); }, finger.args());
      }
      await finger.flush();
      const st = await finger.stats();
      witness[input] = Object.assign(await page.evaluate(() => { const o = window.__satOut; delete window.__satGen; return { T: o.T, fin: o.fin, sems: o.sems, steps: o.steps.map(s => s.key + ":" + s.t) }; }), { frames, timeouts: st.inputTimeouts });
    }
    const wDiff = witness.page.sems.map((s, i) => JSON.stringify(s) === JSON.stringify(witness.cdp.sems[i]) ? null : { i, page: s, cdp: witness.cdp.sems[i] }).filter(Boolean);
    console.log("SAT10 WITNESS " + JSON.stringify({ page: { T: witness.page.T, frames: witness.page.frames, steps: witness.page.steps }, cdp: { T: witness.cdp.T, frames: witness.cdp.frames, timeouts: witness.cdp.timeouts }, wDiff }));
    check("shuttle sat SAT10 (A12 a): the witness -- the same player's whole play (the drum, from the seat) by REAL CDP touches and by the page's touches: both complete, every touch seen before its frame (no timeout), the same state field by field at each of the ten steps' ends and the same mission time",
      witness.page.fin && witness.cdp.fin && witness.cdp.timeouts === 0 && witness.page.sems.length === 10 && wDiff.length === 0 && witness.page.T === witness.cdp.T && witness.page.frames === witness.cdp.frames, JSON.stringify({ wDiff, T: [witness.page.T, witness.cdp.T], frames: [witness.page.frames, witness.cdp.frames], timeouts: witness.cdp.timeouts }));
    const r = await page.evaluate(() => {
      const H = window.__satH, out = [];
      const KEYS = ["i", "phase", "done", "doors", "sel", "snapped", "captured", "held", "lift", "ant", "wing", "open", "free", "inRing", "fired"];
      for (let sel = 0; sel < 3; sel++) for (let n = 2; n <= 10; n++) {
        H.toOrbit({ chase: true }); H.play({ look: 0, speed: 12, sel, upTo: n }); const played = H.sem();
        H.toOrbit({ chase: true }); shmSatStage(n, sel); const staged = H.sem();
        const diff = KEYS.filter(k => JSON.stringify(played[k]) !== JSON.stringify(staged[k]));
        out.push({ sel, n, diff, played: diff.length ? played : undefined, staged: diff.length ? staged : undefined });
      }
      return out;
    });
    console.log("SAT10 " + JSON.stringify(r.filter(o => o.diff.length)));
    check("shuttle sat SAT10 (A12 a): the harness's staging door puts the mission exactly where a real play by touches leaves it -- each step 2..10, each satellite, field by field (the step, its phase, what is done, the doors, the choice, the grip, the lift, the antennas, the wings, the snares, free, the ring, the booster)",
      r.length === 27 && r.every(o => o.diff.length === 0), JSON.stringify(r.filter(o => o.diff.length)));
  });

  // ---- SAT11. random touches; noisy fingers -----------------------------------------------------------------------
  await sec("SAT11", async () => {
    const res = [];
    // (v239 r2, N4 b: the iPad's 820x1180 too, with three more noisy seeds there)
    for (const [w, h] of [[390, 844], [844, 390], [820, 1180]]) {
      await resize(page, w, h);
      res.push(await page.evaluate(([w, h]) => {
        const L = window.__lp, H = window.__satH, out = { vp: w + "x" + h, random: [], noisy: [] };
        const onBtn = (x, y) => Object.keys(BUTTONS).some(id => { const e = el[id]; if (!e || e.classList.contains("hidden") || e.offsetWidth === 0) return false; const r = e.getBoundingClientRect(); return x >= r.left - 8 && x <= r.right + 8 && y >= r.top - 8 && y <= r.bottom + 8; });
        // random touches anywhere off the buttons, two minutes, the ladder on: progress never goes back
        for (const seed of [1, 2, 3]) {
          const N = H.rng(seed * 7919);
          H.toOrbit({ chase: seed !== 2 });
          const m = sh.m; let back = 0, prev = H.nDone(), nan = 0, prevI = m.k.i;
          for (let f = 0; f < 60 * 120 && !m.k.fin; f++) {
            const q = N();
            if (!H.on() && q < 0.08) { let x, y, tries = 0; do { x = N() * w; y = N() * h; } while (onBtn(x, y) && ++tries < 20); if (!onBtn(x, y)) H.down(x, y); }
            else if (H.on() && q < 0.05) H.up();
            else if (H.on()) H.move(Math.max(2, Math.min(w - 2, H.f().x + (N() * 2 - 1) * 30)), Math.max(2, Math.min(h - 2, H.f().y + (N() * 2 - 1) * 30)));
            H.tick();
            const nd = H.nDone(); if (nd < prev || m.k.i < prevI) back++; prev = nd; prevI = m.k.i;
            if (!Number.isFinite(sh.P.x + m.lat + m.fore + m.lift + m.doors)) nan++;
          }
          H.up();
          out.random.push({ seed, back, nan, reached: H.nDone(), step: m.step });
        }
        // noisy fingers: wobbling, lifting, overshooting, taps a little off -- each completes, no bang
        for (const seed of w === 820 ? [11, 12, 13, 14, 15, 16] : [11, 12, 13]) {
          const N = H.rng(seed * 104729), sel = seed % 3;
          H.toOrbit({ chase: seed !== 12 });
          const b0 = L.flags.shuttleBangs || 0;
          const r = H.play({ look: 0.5, speed: 7, sel, noise: N, wob: 14, liftP: 0.008 });
          out.noisy.push({ seed, fin: r.fin, T: r.T, bangs: (L.flags.shuttleBangs || 0) - b0, assisted: r.steps.filter(s => s.assisted > 0).map(s => s.key), touches: r.steps.reduce((a, s) => a + s.touches, 0) });
        }
        return out;
      }, [w, h]));
    }
    console.log("SAT11 " + JSON.stringify(res));
    check("shuttle sat SAT11 (A12 d): random touches anywhere off the buttons for two minutes, three seeds, portrait, landscape and the iPad -- progress never goes back (no step undone, never an earlier step), nothing not-a-number",
      res.every(r => r.random.every(o => o.back === 0 && o.nan === 0)), JSON.stringify(res.map(r => r.random)));
    check("shuttle sat SAT11 (A12 d): a noisy finger (wobbling 14 px, lifting mid-drag, taps up to 0.6 of a radius off) completes the mission on three seeds in portrait and landscape and six on the iPad (820x1180), no bang (the log: its time, its touches, which steps the help joined)",
      res.every(r => r.noisy.every(o => o.fin && o.bangs === 0)), JSON.stringify(res.map(r => r.noisy)));
  });

  // ---- SAT12. the view button mid-drag; the picker mid-step ---------------------------------------------------------
  await sec("SAT12", async () => {
    await resize(page, 844, 390);
    const r = await page.evaluate(() => {
      const L = window.__lp, H = window.__satH, out = { view: [], picker: [] };
      const prog = () => { const m = sh.m; return m.k.i * 10 + (m.doors + (m.snapped ? 1 : 0) + m.cap + m.lift + m.wing[0] + m.wing[1] + m.open + (m.inRing ? 1 : 0) + (m.fired ? 1 : 0)); };
      for (const n of [3, 4, 5, 7, 9]) {
        H.toOrbit({ chase: true }); shmSatStage(n, 0); H.tick(240);
        const m = sh.m, c = H.centre(), span = Math.min(innerWidth, innerHeight);
        // a drag in progress (for 5 and 7 along the thing's own line; else held over)
        let x = c.x, y = c.y, ux = 0.6, uy = -0.8;
        if (n === 5) { const t = H.targets()[0], a = shmLiftAxis(m); x = t.x; y = t.y; ux = a.ux; uy = a.uy; }
        if (n === 7) { const t = H.targets().find(q => !q.off), a = shmWingAxis(m, 0); x = t.x; y = t.y; ux = a.ux; uy = a.uy; }
        H.down(x, y);
        const p0 = prog(); let back = 0, prev = p0;
        const stepIt = (k) => { for (let i = 0; i < k; i++) { if (n === 5 || n === 7) { x += ux * 3; y += uy * 3; H.move(x, y); } else H.move(c.x + ux * span * 0.15, c.y + uy * span * 0.15); H.tick(); const p = prog(); if (p < prev - 1e-9) back++; prev = p; } };
        // (what his drag moves at 3, 4 and 9 -- the hand, the sight's mark, the slide -- is no part of prog(): read itself)
        const pos = () => n === 3 ? [m.tip.x, m.tip.z] : n === 4 ? [m.mark[0], m.mark[1]] : n === 9 ? [m.lat, m.fore] : [prog(), 0];
        if (n === 9) { m.lat = 0; m.fore = -TUNE.shuttle.mission.sat.back.fore / 2; }
        stepIt(10);
        const v0 = !!L.state.viewChase; H.press(el.viewBtn); const v1 = !!L.state.viewChase;
        const q0 = pos(); stepIt(20); const q1 = pos();
        H.up(); H.tick(2);
        out.view.push({ n, switched: v0 !== v1, back, moved: +Math.hypot(q1[0] - q0[0], q1[1] - q0[1]).toFixed(3), step: m.step, touchKept: true });
      }
      // the picker opened mid-step with the finger down: the world holds; shut, the old finger is ignored until it lifts
      for (const n of [1, 3, 5]) {
        H.toOrbit({ chase: true }); if (n > 1) shmSatStage(n, 0); H.tick(240);
        const m = sh.m, c = H.centre();
        H.down(c.x, c.y); H.move(c.x + 30, c.y - 30); H.tick(5);
        const p0 = prog(), T0 = m.T;
        H.press(el.menuBtn); H.tick(60); const held = { dT: +(m.T - T0).toFixed(4), dP: +(prog() - p0).toFixed(4) };
        H.shut(); H.move(c.x + 80, c.y - 80); H.tick(60); const stale = +(prog() - p0).toFixed(4);
        H.up(); H.tick(2);
        out.picker.push({ n, held, stale, ignore: m.k.ignore });
      }
      return out;
    });
    console.log("SAT12 " + JSON.stringify(r));
    check("shuttle sat SAT12 (A12 e): the view button pressed mid-drag at steps 3, 4, 5, 7 and 9 -- the view changes, the drag goes on making progress, nothing goes back",
      r.view.length === 5 && r.view.every(o => o.switched && o.back === 0 && o.moved > 0), JSON.stringify(r.view));
    check("shuttle sat SAT12 (A12 e): the picker opened mid-step with a finger down holds the world (no mission time, no progress); shut, the finger left down from before it is ignored (no progress) until it lifts",
      r.picker.every(o => o.held.dT === 0 && o.held.dP === 0 && o.stale === 0 && o.ignore === false), JSON.stringify(r.picker));
  });

  // ---- SAT13. his drag and the ship; the doors of every other flight -----------------------------------------------
  await sec("SAT13", async () => {
    await resize(page, 1024, 768);
    const r = await page.evaluate(() => {
      const L = window.__lp, H = window.__satH, out = {};
      // through a whole competent play: the look never moves
      H.toOrbit({ chase: true });
      const m = sh.m, look0 = [sh.look.yaw, sh.look.pitch]; let maxLook = 0;
      const realUpdate = L.update;
      L.update = function (dt) { realUpdate.call(this, dt); if (sh.m === m && !m.given) maxLook = Math.max(maxLook, Math.abs(sh.look.yaw - look0[0]), Math.abs(sh.look.pitch - look0[1])); };
      let r1; try { r1 = H.play({ look: 0.5, speed: 10, sel: 0, upTo: 10 }); } finally { L.update = realUpdate; }
      // the tenth star with the finger still down and dragging: the look still his only after he lifts
      const t = H.targets()[0]; H.down(t.x, t.y);
      H.until(() => m.fired, 12);
      const y0 = sh.look.yaw; H.move(t.x + 200, t.y); H.tick(30); const heldTurn = Math.abs(sh.look.yaw - y0);
      H.up(); H.tick(10); const c = H.centre(); H.down(c.x, c.y); H.move(c.x + 200, c.y); H.tick(60); const freshTurn = Math.abs(sh.look.yaw - y0); H.up();
      out.look = { maxLook: +maxLook.toFixed(5), steps: r1.steps.length, heldTurn: +heldTurn.toFixed(4), freshTurn: +freshTurn.toFixed(4), given: m.given };
      // every other flight: the dock's doors and no mission's open by the orbit's clock, nothing touched
      const doors = {};
      for (const o of [{ key: "dock" }, { off: true }]) {
        H.toOrbit(Object.assign({ chase: true }, o));
        const t1 = H.until(() => sh.doors >= 1, 20);
        doors[o.key || "none"] = { t: +t1.toFixed(2), want: +(TUNE.shuttle.doorsAfter + TUNE.shuttle.doorsT).toFixed(2), ot: +sh.ot.toFixed(2) };
        shm.off = false;
      }
      out.doors = doors;
      return out;
    });
    console.log("SAT13 " + JSON.stringify(r));
    check("shuttle sat SAT13 (the parent's default): his drag never turns the ship from step 1 to the tenth star (the look unmoved through a whole play of nine steps by touches and the tenth's hold); a finger still dragging after the star does not turn it until it lifts; a fresh drag then does",
      r.look.maxLook === 0 && r.look.steps === 9 && r.look.heldTurn === 0 && r.look.freshTurn > 0.02 && r.look.given, JSON.stringify(r.look));
    check("shuttle sat SAT13 (A1): the doors' hold is the satellite's only -- a dock flight and a flight with no mission open them by the orbit's clock, nothing touched, open by doorsAfter + doorsT",
      Object.values(r.doors).every(d => d.t >= 0 && d.ot <= d.want + 2 / 60), JSON.stringify(r.doors));
  });

  // ---- SAT14. zero text; no draw from the page's stream ---------------------------------------------------------------
  await sec("SAT14", async () => {
    const res = [];
    for (const [w, h] of [[390, 844], [844, 390]]) {
      await resize(page, w, h);
      res.push(await page.evaluate(([w, h]) => {
        const L = window.__lp, H = window.__satH, out = { vp: w + "x" + h, words: [] };
        // every text node in the page (shown or not: MT's walk, v236), none but numerals
        const words = () => {
          const found = [];
          const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
          while (tw.nextNode()) {
            const n = tw.currentNode, p = n.parentElement && n.parentElement.tagName;
            if (p === "SCRIPT" || p === "STYLE") continue;
            const t = n.nodeValue.trim();
            if (t && !/^[0-9]+$/.test(t)) found.push(t.slice(0, 20));
          }
          return found;
        };
        // (a sound's noise is drawn by audio.js's noiseBurst for every sound in the game, the mission's chimes among them --
        // counted apart and printed: the mission's OWN code is what must draw nothing)
        let draws = 0, noise = 0; const R = Math.random;
        Math.random = function () { const st = new Error().stack || ""; if (/shuttlemission\.js|missionkit\.js/.test(st)) { if (/noiseBurst \(.*audio\.js/.test(st.split("\n")[2] || "")) noise++; else draws++; } return R.apply(this, arguments); };
        try {
          for (const chase of [false, true]) {
            H.toOrbit({ chase });
            const m = sh.m;
            for (let n = 1; n <= 10; n++) { if (n > 1) H.play({ look: 0, speed: 12, sel: 1, upTo: n }); H.tick(30); const f = words(); if (f.length) out.words.push({ chase, n, f }); }
            H.play({ look: 0, speed: 12, sel: 1 });
          }
          // the reader can see: a word planted on the strip
          const sp = document.createElement("span"); sp.textContent = "Lift"; document.getElementById("mkStrip").appendChild(sp);
          H.toOrbit({ chase: true }); H.tick(5); out.planted = words(); sp.remove();
          // the counter can see: a draw made with the mission's own file on the stack (the stream routed through the page's)
          // (shmSeeded swaps Math.random for its own stream while it runs: the counted one is taken first and called inside)
          { const W = Math.random; shmSeeded(() => W()); }
        } finally { Math.random = R; }
        out.draws = draws; out.noise = noise;
        return out;
      }, [w, h]));
    }
    console.log("SAT14 " + JSON.stringify(res));
    check("shuttle sat SAT14: zero text on the screen at every step of the mission, from the seat and in chase, portrait and landscape (the count's digit and the altimeter's apart; a word planted on the strip IS found)",
      res.every(r => r.words.length === 0 && r.planted.includes("Lift")), JSON.stringify(res.map(r => ({ vp: r.vp, words: r.words.slice(0, 4), planted: r.planted }))));
    check("shuttle sat SAT14 (M9 d): the mission and its kit draw nothing from the page's random stream over four whole plays (the counter IS seen to count one draw routed through it; the sounds' noise, audio.js's noiseBurst for every sound in the game, counted apart and printed)",
      res.every(r => r.draws === 1), JSON.stringify(res.map(r => ({ draws: r.draws, soundNoise: r.noise }))));
  });

  // ---- SAT15. drag directions by the screen ------------------------------------------------------------------------
  await sec("SAT15", async () => {
    const res = [];
    for (const [w, h] of [[390, 844], [844, 390]]) {
      await resize(page, w, h);
      res.push(await page.evaluate(([w, h]) => {
        const L = window.__lp, H = window.__satH, out = [], SB = TUNE.shuttle.mission.sat, V = THREE.Vector3;
        const span = Math.min(innerWidth, innerHeight);
        for (const chase of [false, true]) for (const n of [3, 4, 9]) for (const [nm, ux, uy] of [["right", 1, 0], ["left", -1, 0], ["up", 0, -1], ["down", 0, 1]]) {
          H.toOrbit({ chase }); shmSatStage(n, 0); H.tick(330);
          const m = sh.m;
          const where = () => n === 3 ? H.px(shmShipW(m.tip, new V())) : n === 4 ? { x: mk.sight.cx + m.mark[0] * mk.sight.R, y: mk.sight.cy - m.mark[1] * mk.sight.R } : H.px(shmShipW(new V(0, SB.bay[0][1], 0), new V()));
          // (9: from the middle of the slide, so every way has room to move -- staged at its start, the corner, a drag
          // with any part into the nose is clamped and slides along the edge)
          if (n === 9) { m.lat = 0; m.fore = -SB.back.fore / 2; H.tick(2); }
          const a = where(); const c = H.centre();
          H.down(c.x, c.y); H.move(c.x + ux * span * 0.2, c.y + uy * span * 0.2); H.tick(n === 4 ? 30 : 10);   // (v239 r2: the sight's slower mark)
          const b = where(); H.up(); H.tick(1);
          const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
          out.push({ chase, n, nm, d: +d.toFixed(1), cos: d > 0.5 ? +((dx * ux + dy * uy) / d).toFixed(3) : null });
        }
        return { vp: w + "x" + h, out };
      }, [w, h]));
    }
    console.log("SAT15 " + JSON.stringify(res));
    // (step 9's slide is the dock's diamond with no way forward past the start: from the start a drag toward the nose rests)
    check("shuttle sat SAT15 (A3, A6): the hand (step 3), the sight's mark (step 4) and the slide (step 9) move the way his finger moves on the screen -- right, left, up, down, both views, portrait and landscape (cos >= 0.9 wherever it moves; it moves every way but step 9's into the nose)",
      res.every(r => r.out.every(o => o.cos === null ? o.n === 9 : o.cos >= 0.9) && r.out.filter(o => o.n !== 9).every(o => o.cos !== null)), JSON.stringify(res.map(r => ({ vp: r.vp, bad: r.out.filter(o => o.cos === null ? o.n !== 9 : o.cos < 0.9) }))));
  });

  // ---- SAT16. the arm in the bay, on the landed GLB ------------------------------------------------------------------
  await sec("SAT16", async () => {
    await resize(page, 1024, 768);
    const r = await page.evaluate(() => {
      const L = window.__lp, H = window.__satH, U = () => L.vehicleModel.userData, M = TUNE.shuttle.mission;
      const out = { imported: !!U().imported, hits: [], ikMax: 0, skips: [] };
      let doors = [], body = [], of = null;
      const meshes = () => {
        if (of === L.vehicleModel) return;
        of = L.vehicleModel; doors = []; body = [];
        for (const n of ["doorL", "doorR"]) { const d = of.getObjectByName(n); if (d) d.traverse(o => { if (o.isMesh) doors.push(o); }); }
        U().orb.traverse(o => { if (o.isMesh && !doors.includes(o)) body.push(o); });
      };
      const drawnM = (o) => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; };
      const rc = new THREE.Raycaster(), a = new THREE.Vector3(), b = new THREE.Vector3(), e1 = new THREE.Vector3();
      // (the harness runs with noRender: nothing poses the model between frames -- posed here, as the frame would, so the
      // rays meet the arm and the satellite where they are drawn this frame and not where the last render left them)
      const pose = () => { shPoseModel(L.vehicleModel, 0); L.vehicleModel.updateWorldMatrix(true, true); if (U().arm) U().arm.updateWorldMatrix(true, true); };
      const probe = (label) => {
        meshes(); pose();
        const arm = U().arm; if (!arm || !drawnM(arm)) return;
        const P = arm.userData.parts;
        out.ikMax = Math.max(out.ikMax, shmIK.err || 0);
        for (const [nm, len, th] of [["upper", M.arm.upper, M.arm.thick], ["lower", M.arm.lower, M.arm.thick * 0.9], ["hand", M.arm.hand, M.arm.joint * 1.05]]) {
          const o = P[nm]; o.updateMatrixWorld(true);
          for (const [ox, oy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
            a.set(ox * th / 2, oy * th / 2, 0).applyMatrix4(o.matrixWorld); b.set(ox * th / 2, oy * th / 2, len).applyMatrix4(o.matrixWorld);
            const dir = e1.subVectors(b, a), d = dir.length(); rc.set(a, dir.normalize()); rc.far = d;
            const hd = rc.intersectObjects(doors, false).filter(h => drawnM(h.object)), hb = nm === "hand" ? [] : rc.intersectObjects(body, false).filter(h => drawnM(h.object));
            if (hd.length || hb.length) out.hits.push({ label, part: nm, door: hd.length, body: hb.length, what: (hd[0] || hb[0]).object.name, at: sh.m ? { phase: sh.m.k.phase, lift: +sh.m.lift.toFixed(3), armFrom: !!sh.m.armFrom, tip: sh.m.tip.toArray().map(v => +v.toFixed(2)) } : null });
          }
        }
      };
      // the satellite's boxes against the doors and the hull (rays along each box edge)
      const satWhat = {}; out.satWhat = satWhat;
      const satRays = () => {
        meshes(); pose(); for (const S of shm.built.satellite.sats) S.updateMatrixWorld(true);
        let n = 0; const B = shm.built.satellite, sel = Math.max(0, sh.m.sel), o0 = B.sats[sel]; if (!o0.visible) return 0;
        o0.updateMatrixWorld(true);
        o0.traverse(o => { if (!o.isMesh || !drawnM(o)) return; o.geometry.computeBoundingBox(); const gb = o.geometry.boundingBox;
          const cs = []; for (let k = 0; k < 8; k++) cs.push(new THREE.Vector3(k & 1 ? gb.max.x : gb.min.x, k & 2 ? gb.max.y : gb.min.y, k & 4 ? gb.max.z : gb.min.z).applyMatrix4(o.matrixWorld));
          for (let i = 0; i < 8; i++) for (const bit of [1, 2, 4]) { if (i & bit) continue; const d = e1.subVectors(cs[i | bit], cs[i]), len = d.length(); if (len < 1e-4) continue; rc.set(cs[i], d.normalize()); rc.far = len;
            const hh = rc.intersectObjects(doors.concat(body), false).filter(h => drawnM(h.object)); if (hh.length) { n++; const kk = o.name + ">" + hh[0].object.name; satWhat[kk] = (satWhat[kk] || 0) + 1; if (!out.satFirst) { const A = U().arm, raw = (v) => A.worldToLocal(v.clone()).toArray().map(x => +x.toFixed(2)); out.satFirst = { mesh: o.geometry.type, step: sh.m && sh.m.step, from: raw(cs[i]), to: raw(cs[i | bit]), hit: raw(hh[0].point), lift: sh.m && +sh.m.lift.toFixed(2), sel: sh.m && sh.m.sel }; } } } });
        return n;
      };
      // a whole play by touches, each satellite, probed every third frame; the satellite's own boxes from the lift on
      for (let sel = 0; sel < 3; sel++) {
        H.toOrbit({ chase: true });
        const m = sh.m; let f = 0, satHits = 0;
        const realUpdate = L.update;
        L.update = function (dt) { realUpdate.call(this, dt); if (++f % 3 === 0 && sh.m === m) { probe(m.step + ":" + sel); if (m.held && m.lift > 0.3) satHits += satRays(); } };
        try { H.play({ look: 0, speed: 10, sel }); } finally { L.update = realUpdate; }
        out["sat" + sel] = satHits;
      }
      // the house from steps 3..8: the held satellite whisked clear, never through the hull; the arm home against the doors
      for (const n of [3, 4, 5, 6, 7, 8]) {
        H.toOrbit({ chase: true }); shmSatStage(n, n % 3); H.tick(60);
        const m = sh.m; shHome();
        let hits = 0; for (let i = 0; i < 60 * 3; i++) { L.update(1 / 60); probe("skip" + n); if (m.free || m.held) hits += satRays(); }
        out.skips.push({ n, held: m.held, free: !!m.free, hits });
      }
      return out;
    });
    const hist = {}; for (const h of r.hits) { const k = h.label + "/" + h.part + "/" + h.what; hist[k] = (hist[k] || 0) + 1; }
    console.log("SAT16 " + JSON.stringify(Object.assign({}, r, { hits: r.hits.slice(0, 10), nHits: r.hits.length, hist })));
    check("shuttle sat SAT16: on the landed GLB -- the arm's reach solved within 0.05 m on every frame; its booms never through the doors or the body through a whole play of each satellite and the stow on the house from steps 3-8; the satellite, lifted and held, never through the doors or the hull, nor whisked away on the house",
      r.imported && r.ikMax < 0.05 && r.hits.length === 0 && r.sat0 === 0 && r.sat1 === 0 && r.sat2 === 0 && r.skips.every(s => s.hits === 0), JSON.stringify(Object.assign({}, r, { hits: r.hits.slice(0, 8), nHits: r.hits.length })));
  });

  // ---- SAT17. the inset: what a rendered arm-eye view would cost --------------------------------------------------------
  await sec("SAT17", async () => {
    await resize(page, 1024, 768);
    const r = await page.evaluate(() => {
      const L = window.__lp, H = window.__satH, R = L.renderer;
      H.toOrbit({ chase: true }); shmSatStage(4, 0); H.tick(120);
      // the inset's scene would be his orbiter, the arm and the satellites (the bay's own things): drawn alone into a small
      // target from the hand's eye, its calls and triangles counted (built here, in the check: the game builds nothing)
      const rt = new THREE.WebGLRenderTarget(256, 256), cam = new THREE.PerspectiveCamera(50, 1, 0.1, 400);
      const tip = shmShipW(sh.m.tip, new THREE.Vector3()), pin = shmShipW(shmPin(0, new THREE.Vector3()), new THREE.Vector3());
      cam.position.copy(tip); cam.lookAt(pin);
      const keep = new Map(); for (const o of L.scene.children) { keep.set(o, o.visible); o.visible = false; }
      if (L.vehicleModel) L.vehicleModel.visible = true;
      for (const o of shm.built.satellite.sats) { o.visible = true; if (o.parent) { let q = o.parent; while (q && q !== L.scene) { q.visible = true; q = q.parent; } } }
      R.info.reset(); const auto = R.info.autoReset; R.info.autoReset = false;
      R.setRenderTarget(rt); R.render(L.scene, cam); R.setRenderTarget(null);
      const calls = R.info.render.calls, tris = R.info.render.triangles;
      R.info.autoReset = auto;
      for (const [o, v] of keep) o.visible = v;
      rt.dispose();
      return { calls, tris, sight: "drawn" };
    });
    console.log("SAT17 THE INSET " + JSON.stringify(r));
    // (v239 r2, N2: a price, not a judge -- INFO. Priced with the whole orbiter, the arm and the three satellites drawn
    // from the hand's eye: the drawn 2-D sight ships; the game builds no inset)
    console.log(`INFO  shuttle sat SAT17 (A6): the rendered inset priced -- ${r.calls} calls and ${r.tris} triangles (the whole orbiter drawn) against the threshold (12, 6000); the drawn 2-D sight ships, no inset is built`);
  });

  // ---- SAT18 (v239 r3, the parent's "hold-to-go creeps, letting go stops"). the lift and each wing (the skirt's halves) --
  // (replaces r2's SAT18, which measured a drag's LENGTH: the lift and the wings no longer go by how far he drags, only
  // while he pulls -- its "travel fits in the picture" and "the floor is real" have nothing left to judge; the wings' line
  // not foreshortened under its floor, A3, is kept here)
  await sec("SAT18", async () => {
    const res = [];
    for (const [w, h] of VP4) {
      await resize(page, w, h);
      res.push(await page.evaluate(([w, h]) => {
        const L = window.__lp, H = window.__satH, SB = TUNE.shuttle.mission.sat, K = TUNE.shuttle.mission.kit, out = { vp: w + "x" + h, cases: [] };
        const span = Math.min(innerWidth, innerHeight), RG = span * Math.min(TUNE.dragRangeX, TUNE.dragRangeY);
        const cl = (v, a, b) => Math.max(a, Math.min(b, v));
        for (const chase of [false, true]) for (let sel = 0; sel < 3; sel++) for (const n of [5, 7]) {
          H.toOrbit({ chase }); shmSatStage(n, sel); H.tick(330); mk.noLadder = true;
          // (v239 r6) the picture's height (the clear rect, SAT26's and SAT6's) at step 7: what says a short picture
          if (n === 7) { const C = shmRectPx(false); out.pic = Math.min(out.pic || Infinity, Math.round(C.y1 - C.y0)); }
          const m = sh.m, nParts = n === 5 ? 1 : shmSatPartsOf(m).wings.length;
          const val = (j) => n === 5 ? m.lift : m.wing[j];
          const axOf = (j) => n === 5 ? shmLiftAxis(m) : shmWingAxis(m, j);
          let bad = 0, frames = 0, pulledFrames = 0, firstBad = null;
          // one frame, judged: progress only on a frame his finger is down and pulled along the line (as the camera draws
          // it that frame) past the deadzone, on every such frame until it is out, never back
          // (every part judged each frame: the gold's and the dish's wings answer opposite lines, and the skirt's halves drop
          // in turn -- the one with the cue)
          const watch = (j, k) => { for (let i = 0; i < k; i++) {
            const S = L.state, cur = n === 7 ? shmWingCur(m) : 0, skirt = n === 7 && shmSatPartsOf(m).skirt;
            const v0 = [], pl = [];
            for (let q = 0; q < nParts; q++) { v0.push(val(q)); const ax = axOf(q); pl.push(!!S.touching && v0[q] < 1 && (!skirt || q === cur) && (S.ctrlBank * ax.ux - S.ctrlPitch * ax.uy) >= K.deadzone); }
            H.tick(); frames++;
            const dv = v0.map((v, q) => val(q) - v), anyPl = pl.some(Boolean);
            if (anyPl) pulledFrames++;
            const b = dv.some((d, q) => d < -1e-9 || (d > 1e-9 && !pl[q])) || (anyPl && !dv.some(d => d > 1e-9));
            if (b) { bad++; if (!firstBad) firstBad = { j, v0, dv, pl }; }
          } };
          // a pull: landed on the thing, carried `k` of the drag's range along (or against) its line over 10 frames
          const pull = (j, k) => { const t = H.targets().find(q => !q.off) || H.centre(), ax = axOf(j); H.down(t.x, t.y); for (let i = 1; i <= 10; i++) { H.move(cl(t.x + ax.ux * RG * k * i / 10, 2, innerWidth - 2), cl(t.y + ax.uy * RG * k * i / 10, 2, innerHeight - 2)); watch(j, 1); } };
          const c = { chase, sel, n, parts: [] };
          for (let j = 0; j < nParts; j++) {
            // (v239 r5, staging: a wing's line read once its target is drawn -- the camera turns to each wing in turn and the
            // wing's target, track and ghost wait until it has settled, shmCamSettled)
            H.until(() => !!H.targets().find(q => !q.off), 5);
            const p = { j, len: Math.round(axOf(j).len) }, v = () => +val(j).toFixed(4);
            let a = v(); watch(j, 60); p.idle = +(v() - a).toFixed(4);
            a = v(); pull(j, -0.6); watch(j, 120); H.up(); watch(j, 2); p.wrong = +(v() - a).toFixed(4);
            { const T = mk.cue && mk.cue.track; p.track = T ? Math.round(Math.hypot(T.x1 - T.x0, T.y1 - T.y0)) : 0; }
            const a0 = v(); a = a0; pull(j, 0.6); watch(j, 60); H.up(); watch(j, 1); p.a1 = +(v() - a).toFixed(4);
            a = v(); watch(j, 300); p.frozen5s = +(v() - a).toFixed(4);
            const b1 = v(); pull(j, 0.6); watch(j, 60); H.up(); watch(j, 1); p.a2 = +(v() - b1).toFixed(4); p.sum = +(v() - a0).toFixed(4);
            const t0 = sh.m.T; pull(j, 0.6); let f = 0; while (val(j) < 1 && f++ < 60 * 60) watch(j, 1); H.up(); watch(j, 2);
            p.done = val(j) >= 1; p.tDone = +(sh.m.T - t0).toFixed(2);
            c.parts.push(p);
          }
          H.tick(60 * 3);
          c.stepDone = m.k.i !== n - 1 || m.k.phase !== "do";
          c.bad = bad; c.frames = frames; c.pulled = pulledFrames; c.firstBad = firstBad;
          mk.noLadder = false;
          // (v239 r5, brisk) each part from REST, by a pull held: the time from his finger down to the part out
          { H.toOrbit({ chase }); shmSatStage(n, sel); H.tick(330); mk.noLadder = true; c.fresh = []; c.freshTrack = [];
            const m2 = sh.m, val2 = (j) => n === 5 ? m2.lift : m2.wing[j], ax2 = (j) => n === 5 ? shmLiftAxis(m2) : shmWingAxis(m2, j);
            for (let j = 0; j < nParts; j++) {
              const jj = n === 5 ? 0 : shmWingCur(m2); H.until(() => !!H.targets().find(q => !q.off), 5); H.tick(1);
              { const T = mk.cue && mk.cue.track; c.freshTrack.push(T ? Math.round(Math.hypot(T.x1 - T.x0, T.y1 - T.y0)) : 0); }
              const t = H.targets().find(q => !q.off) || H.centre(), T0 = m2.T; H.down(t.x, t.y);
              for (let f = 0; f < 60 * 30 && val2(jj) < 1; f++) { const a = ax2(jj); H.move(cl(t.x + a.ux * RG * 0.6, 2, innerWidth - 2), cl(t.y + a.uy * RG * 0.6, 2, innerHeight - 2)); H.tick(); }
              c.fresh.push(val2(jj) >= 1 ? +(m2.T - T0).toFixed(3) : -1); H.up(); H.tick(2);
            }
            mk.noLadder = false; }
          out.cases.push(c);
        }
        // (v239 r5, brisk) the holds and the capped drags, by a competent finger: held on the thing, or a full drag toward
        // where it goes re-aimed each frame -- the time his finger is down until the step's own condition is met
        out.holds = [];
        for (const chase of [false, true]) {
          const t = {};
          const go = (n, fn) => { H.toOrbit({ chase }); if (n > 1) shmSatStage(n, 0); H.tick(330); mk.noLadder = true; const m = sh.m, T0 = m.T; const ok = fn(m); const dt = ok ? +(m.T - T0).toFixed(3) : -1; H.up(); H.tick(2); mk.noLadder = false; return dt; };
          const full = (m, from, to, done) => { const lx = innerWidth / 2, ly = innerHeight / 2; H.down(lx, ly); for (let f = 0; f < 60 * 30 && !done(); f++) { const a = from(), b = to(); if (a && b) { const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1; H.move(lx + dx / d * span * TUNE.dragRangeX, ly + dy / d * span * TUNE.dragRangeY); } H.tick(); } return done(); };
          t.doors = go(1, m => { const c = H.centre(); H.down(c.x, c.y); return H.until(() => m.doors >= 1, 30) >= 0; });
          t.reach = go(3, m => full(m, () => H.px(shmShipW(m.tip, new THREE.Vector3())), () => H.targets()[0], () => m.snapT >= 0 || m.snapped));
          t.capture = go(4, m => full(m, () => { const S = mk.sight; return S && { x: S.cx + m.mark[0] * S.R, y: S.cy - m.mark[1] * S.R }; }, () => mk.sight && { x: mk.sight.cx, y: mk.sight.cy }, () => m.captured));
          t.release = go(8, m => { const q = H.targets()[0]; H.down(q.x, q.y); for (let f = 0; f < 60 * 30 && m.open < 1; f++) { const q2 = H.targets()[0]; if (q2 && !q2.off) H.move(q2.x, q2.y); H.tick(); } return m.open >= 1; });
          t.back = go(9, m => full(m, () => H.px(shmShipW(new THREE.Vector3(0, SB.bay[0][1], 0), new THREE.Vector3())), () => H.px(shmWorld(new THREE.Vector3(0, SB.bay[0][1], SB.back.fore), new THREE.Vector3())), () => m.inRing));
          t.booster = go(10, m => { const q = H.targets()[0]; H.down(q.x, q.y); for (let f = 0; f < 60 * 30 && !m.fired; f++) { const q2 = H.targets()[0]; if (q2 && !q2.off) H.move(q2.x, q2.y); H.tick(); } return m.fired; });
          out.holds.push({ chase, t });
        }
        out.floorW = SB.wings.floorPx; out.briskS = SB.briskS;
        // (v239 r6, the parent's, 2026-12-10: a named exception, like the lift's) on a picture shorter than `lift.shortPic`
        // -- the one definition of a short picture -- the skirt half's floor is `wings.skirtFloorPxShort`
        out.short = out.pic < SB.lift.shortPic; out.floorSkirt = out.short ? SB.wings.skirtFloorPxShort : SB.wings.skirtFloorPx;
        return out;
      }, [w, h]));
    }
    console.log("SAT18 HOLD-TO-GO (each part: its line px, idle, a wrong-way pull, a short pull, 5 s let go, a second short pull, to the end)\n" + res.map(r => "  " + r.vp + " " + JSON.stringify(r.cases.map(c => ({ v: (c.chase ? "c" : "s") + c.sel + ":" + c.n, parts: c.parts, done: c.stepDone, bad: c.bad, frames: c.frames, pulled: c.pulled, firstBad: c.firstBad || undefined })))).join("\n"));
    const all = res.flatMap(r => r.cases.map(c => Object.assign({ vp: r.vp }, c)));
    check("shuttle sat SAT18 (v239 r3, hold-to-go): the lift and each wing (the skirt's halves) move ONLY on a frame his finger is down and pulled along its line on the screen past the deadzone, and on every such frame until out, never back -- every frame judged, four screens, both views, each satellite",
      all.length === 48 && all.every(c => c.bad === 0 && c.pulled > 0), JSON.stringify(all.filter(c => c.bad || !c.pulled).slice(0, 6)));
    check("shuttle sat SAT18 (v239 r3, hold-to-go): untouched it does not move; a pull the wrong way does nothing; a short pull moves it and, let go, it stays exactly where it is for 5 s; a second short pull carries on from there (the two add up); pulled and held, it is out, and the step done -- each part, four screens, both views, each satellite",
      all.every(c => c.stepDone && c.parts.every(p => p.idle === 0 && p.wrong === 0 && p.a1 > 0 && p.frozen5s === 0 && p.a2 > 0 && Math.abs(p.sum - (p.a1 + p.a2)) < 1e-3 && p.done)), JSON.stringify(all.filter(c => !(c.stepDone && c.parts.every(p => p.idle === 0 && p.wrong === 0 && p.a1 > 0 && p.frozen5s === 0 && p.a2 > 0 && p.done))).slice(0, 6)));
    // (v239 r5, RESTORED: r4 judged the drawn guide track here -- clamped to `trackPx` -- and the law-reviewer blocked it as
    // a moved goalpost; the parent: "the skirt check must measure the skirt, not the guide track". Judged now on each
    // part's OWN line on the screen as the camera draws it at the part's start: a wing's root to its tip; a skirt half's
    // own drop, its rim at rest to its rim dropped)
    // (v239 r6, the parent's, 2026-12-10: "extend the landscape-phone exception to cover the skirt at about 55 pixels"
    // -- a named exception, like the lift's: on a picture shorter than `lift.shortPic` (of the four, only the 844x390
    // phone's) the skirt half's floor is `wings.skirtFloorPxShort`. The landscape phone's WINGS are judged apart from its
    // skirt, at their own unchanged `floorPx` -- the law-reviewer: a check already red would mask a wing regression)
    const vpOf = {}; for (const r of res) vpOf[r.vp] = r;
    const floorOf = (c) => c.sel === 2 ? vpOf[c.vp].floorSkirt : vpOf[c.vp].floorW;
    const ownOk = (c) => c.parts.every(p => p.len >= floorOf(c));
    const own7 = (cs) => JSON.stringify(cs.map(c => ({ vp: c.vp, pic: vpOf[c.vp].pic, short: vpOf[c.vp].short, v: (c.chase ? "c" : "s") + c.sel, own: c.parts.map(p => p.len), floor: floorOf(c), tracks: c.freshTrack })));
    const w7 = all.filter(c => c.n === 7), w7L = w7.filter(c => c.vp === "844x390"), w7O = w7.filter(c => c.vp !== "844x390");
    const w7LW = w7L.filter(c => c.sel !== 2), w7LS = w7L.filter(c => c.sel === 2);
    const shortOnly = res.every(r => r.short === (r.vp === "844x390"));
    check("shuttle sat SAT18 (A3; v239 r5, restored: the skirt measured, not its track): each wing's own line on the screen at least `wings.floorPx`, and each skirt half's own DROP on the screen at least `wings.skirtFloorPx` (the parent's: a drop he plainly sees) -- the iPad both ways and the portrait phone, both views, each satellite (v239 r6: their pictures none of them under `lift.shortPic`)",
      w7O.length === 18 && w7O.every(ownOk) && shortOnly, own7(w7O));
    check("shuttle sat SAT18 (A3; v239 r6, split): the LANDSCAPE phone's (844x390) WINGS -- each wing's own line at least `wings.floorPx` (no exception), both views, the gold and the dish",
      w7LW.length === 4 && w7LW.every(ownOk), own7(w7LW));
    check("shuttle sat SAT18 (A3; v239 r6, the parent's named exception, 2026-12-10): the LANDSCAPE phone's (844x390) SKIRT -- its picture under `lift.shortPic`, each skirt half's own drop at least `wings.skirtFloorPxShort`, both views",
      w7LS.length === 2 && w7LS.every(ownOk) && shortOnly, own7(w7LS));
    // (the guide track keeps its own assertion: drawn at least its floor long -- v239 r5: it is no longer clamped, it runs
    // from where his finger lands to where the part ends, so this is a fact about the framing too)
    // (v239 r5, EDITED staging: each part's track read at its start in a FRESH staging, each part untouched (the brisk
    // block below) -- r3 read it after this block's wrong-way pull, which on the gold and the dish pulls the OTHER wing
    // (they answer opposite lines), so it measured a part-pulled wing's remaining track; r4's floor clamp hid that)
    // (v239 r6: a skirt half's track at the skirt's floor -- it ends where the half ends, its length the half's drop --
    // `skirtFloorPx` 90, the wings' own on these three screens; the short picture's at `skirtFloorPxShort`)
    const trkOk = (c) => c.freshTrack && c.freshTrack.length === c.parts.length && c.freshTrack.every(t => t >= floorOf(c));
    check("shuttle sat SAT18 (A3): each wing's track (the skirt's halves) drawn on the screen at least `wings.floorPx` long (v239 r5: the track unclamped, from where he lands to where the part ends; v239 r6: the skirt's at `wings.skirtFloorPx`, the same 90) -- the iPad both ways and the portrait phone, both views, each satellite",
      w7O.every(trkOk), own7(w7O));
    check("shuttle sat SAT18 (A3; v239 r6, split): the LANDSCAPE phone's (844x390) WINGS -- each wing's track at least `wings.floorPx` long (no exception), both views, the gold and the dish",
      w7LW.length === 4 && w7LW.every(trkOk), own7(w7LW));
    check("shuttle sat SAT18 (A3; v239 r6, the parent's named exception, 2026-12-10): the LANDSCAPE phone's (844x390) SKIRT -- each skirt half's track at least `wings.skirtFloorPxShort` long, both views",
      w7LS.length === 2 && w7LS.every(trkOk) && shortOnly, own7(w7LS));
    // (v239 r5, the parent's: "no single held pull longer than about 5 seconds") each part from rest, pulled and held:
    // done within `briskS` and a frame
    const B5 = res[0].briskS + 1 / 60 + 1e-6;
    check("shuttle sat SAT18 (v239 r5, the parent's briskS): every held pull done from rest in at most `briskS` s (and a frame) -- the lift and each wing (skirt half), pulled and held -- four screens, both views, each satellite",
      all.every(c => c.fresh && c.fresh.length === c.parts.length && c.fresh.every(t => t > 0 && t <= B5)), JSON.stringify(all.map(c => ({ vp: c.vp, v: (c.chase ? "c" : "s") + c.sel + ":" + c.n, fresh: c.fresh })).filter(o => !(o.fresh && o.fresh.every(t => t > 0 && t <= B5))).slice(0, 8).concat([{ briskS: res[0].briskS }])));
    console.log("SAT18 BRISK (s of continuous holding, from rest: the lift; each wing / skirt half; the doors, the release, the booster's count held; the reach, the sight, the slide at a full drag)\n" + res.map(r => "  " + r.vp + " " + JSON.stringify({ pulls: r.cases.map(c => (c.chase ? "c" : "s") + c.sel + ":" + c.n + " " + c.fresh.join("/")).join(", "), holds: r.holds })).join("\n"));
    check("shuttle sat SAT18 (v239 r5, the parent's briskS): every hold and every rate-capped drag done in at most `briskS` s (and a frame) of holding -- the doors held, the snares' release held on the hand, the booster's 3-2-1 held, the reach, the sight's knob and the slide back each at a full drag toward where it goes -- four screens, both views",
      res.every(r => r.holds.length === 2 && r.holds.every(h => Object.values(h.t).every(t => t > 0 && t <= B5))), JSON.stringify(res.map(r => ({ vp: r.vp, holds: r.holds }))));
  });

  // ---- SAT19 (v239 r2, C2). what he needs, big and clear of his own ship ---------------------------------------------
  await sec("SAT19", async () => {
    const res = [];
    for (const [w, h] of VP4) {
      await resize(page, w, h);
      res.push(await page.evaluate(([w, h]) => {
        const L = window.__lp, H = window.__satH, SB = TUNE.shuttle.mission.sat, out = [], B = shm.built.satellite;
        for (const chase of [false, true]) for (let sel = 0; sel < 3; sel++) for (let n = 1; n <= 10; n++) {
          if (n <= 2 && sel > 0) continue;
          H.toOrbit({ chase }); if (n > 1) shmSatStage(n, sel); H.tick(330);
          if (n === 1) { const c = H.centre(); H.down(c.x, c.y); H.tick(Math.round(60 * 0.5 / SB.doors.rate)); H.up(); H.tick(2); }
          H.pose();
          const m = sh.m, U = L.vehicleModel.userData, AP = U.arm.userData.parts;
          // (v239 r3: the hand from the reach to the release, its wrist where it is above the satellite -- the strip over
          // neither; the wrist judged for that only)
          const objs = n === 1 ? [["doors", ["doorL", "doorR"].map(nm => L.vehicleModel.getObjectByName(nm)).filter(Boolean)]]
            : n === 2 ? B.sats.map((o, i) => ["sat" + i, [o]])
            : [["sat", [B.sats[sel]]]].concat(n >= 3 && n <= 8 ? [["hand", [AP.hand]]] : []).concat([3, 4, 5, 6, 8].includes(n) ? [["wrist", [AP.wrist]]] : []);
          const occ = H.orbMeshes(n === 1 ? ["doorL", "doorR"] : []);
          const rows = objs.map(([nm, os]) => { const pts = os.flatMap(o => H.outlineObb(o)); const bx = H.boxPx(pts), seen = H.seen(pts, occ); return { nm, size: Math.max(bx.w, bx.h), seen: +(seen.filter(Boolean).length / Math.max(1, seen.length)).toFixed(2), mid: seen[seen.length - 1], bx }; });
          const sightOver = [], stripOver = [];
          if (n === 4 && mk.sightOn && mk.sight) { const G = mk.sight; for (const r of rows) { const b = r.bx, dx = Math.max(b.x0 - G.cx, 0, G.cx - b.x1), dy = Math.max(b.y0 - G.cy, 0, G.cy - b.y1); if (Math.hypot(dx, dy) < G.R) sightOver.push(r.nm); } }
          const S = mk.stripOn && mk.strip; if (S) for (const r of rows) if (r.bx.y0 < S.y1 && r.bx.x1 > S.x0 && r.bx.x0 < S.x1) stripOver.push(r.nm);
          out.push({ chase, sel, n, rows: rows.map(r => ({ nm: r.nm, size: r.size, seen: r.seen, mid: r.mid })), sightOver, stripOver });
        }
        return { vp: w + "x" + h, out, minPx: SB.view && SB.view.minPx, handPx: SB.view && SB.view.handPx, wingPx: SB.view && SB.view.wingPx, seenK: SB.view && SB.view.seen };
      }, [w, h]));
    }
    // (v239 r3: the chase judged as the seat is; step 7's satellite its own, higher floor -- framed close on the wing)
    const floorOf = (r, o, q) => q.nm === "hand" ? r.handPx : o.n === 7 ? r.wingPx : r.minPx;
    const badRow = (r, o) => o.rows.some(q => q.nm !== "wrist" && !(q.size >= floorOf(r, o, q) && q.seen >= r.seenK && q.mid));
    console.log("SAT19 WHAT HE NEEDS, BIG AND CLEAR\n" + res.map(r => "  " + r.vp + " " + JSON.stringify(r.out.map(o => ({ v: (o.chase ? "c" : "s") + o.sel + ":" + o.n, rows: o.rows.map(q => q.nm + " " + q.size + "px " + q.seen + (q.mid ? "" : " MID HIDDEN")).join(", "), sight: o.sightOver.join() || undefined, strip: o.stripOver.join() || undefined })))).join("\n"));
    check("shuttle sat SAT19 (v239 r2, C2; r3: the chase too, four screens): from the seat AND in chase, phones both ways and the iPad both ways, each satellite, at every step -- the step's thing (the doors, the three satellites, the chosen one, the hand from step 3 to 8) drawn at least TUNE's floor across (the hand its own; step 7's satellite `wingPx`) and seen past his own ship (its middle, and its outline's share at least TUNE's `seen`, by rays from the eye)",
      res.length === 4 && res.every(r => r.minPx > 0 && r.handPx > 0 && r.wingPx > 0 && r.seenK > 0 && r.out.length > 0 && !r.out.some(o => badRow(r, o))), JSON.stringify(res.map(r => ({ vp: r.vp, minPx: r.minPx, wingPx: r.wingPx, seen: r.seenK, bad: r.out.filter(o => badRow(r, o)).slice(0, 8) }))));
    check("shuttle sat SAT19 (v239 r2, C2; r3: four screens, the hand and its wrist too): the sight's disc over none of the hand, its wrist and the chosen satellite, and the strip over none of them, at every step -- both views, phones both ways and the iPad both ways",
      res.every(r => r.out.every(o => o.sightOver.length === 0 && o.stripOver.length === 0)), JSON.stringify(res.map(r => ({ vp: r.vp, bad: r.out.filter(o => o.sightOver.length || o.stripOver.length).map(o => ({ v: (o.chase ? "c" : "s") + o.sel + ":" + o.n, sight: o.sightOver, strip: o.stripOver })) }))));
  });

  // ---- SAT20 (v239 r2, C3). the count's digit clear of his finger, the satellite and the strip --------------------------
  await sec("SAT20", async () => {
    const res = [];
    for (const [w, h] of VP4) {
      await resize(page, w, h);
      res.push(await page.evaluate(([w, h]) => {
        const L = window.__lp, H = window.__satH, out = [], B = shm.built.satellite, beat = TUNE.shuttle.mission.kit.num.beat;
        for (const chase of [false, true]) for (let sel = 0; sel < 3; sel++) {
          H.toOrbit({ chase }); shmSatStage(10, sel); H.tick(330);
          const t = H.targets()[0]; H.down(t.x, t.y); H.tick(40);
          H.pose();
          const e = el.bigNum, r = e.getBoundingClientRect(), cx = (r.left + r.right) / 2, cy = (r.top + r.bottom) / 2;
          const hw = e.offsetWidth * beat / 2, hh = e.offsetHeight * beat / 2, half = Math.max(e.offsetWidth, e.offsetHeight) / 2;
          const box = { x0: cx - hw, x1: cx + hw, y0: cy - hh, y1: cy + hh };
          const tt = H.targets()[0], d = Math.hypot(cx - tt.x, cy - tt.y);
          const sb = H.boxPx(H.outline(B.sats[sel])), S = mk.strip;
          const hit = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
          out.push({ chase, sel, on: e.classList.contains("on"), d: Math.round(d), need: Math.round(mkHitR() + half), overSat: hit(box, sb), overStrip: !!S && hit(box, S), onScreen: box.x0 >= 0 && box.x1 <= innerWidth && box.y0 >= 0 && box.y1 <= innerHeight });
          H.up(); H.tick(2);
        }
        return { vp: w + "x" + h, out };
      }, [w, h]));
    }
    console.log("SAT20 " + JSON.stringify(res));
    check("shuttle sat SAT20 (v239 r2, C3): the 3-2-1 drawn clear of what he holds -- its middle at least the hit radius + the digit's half-size from his target, its box (at the start of its beat) over neither the satellite nor the strip, on the screen -- four screens, both views, each satellite",
      res.every(r => r.out.every(o => o.on && o.d >= o.need && !o.overSat && !o.overStrip && o.onScreen)), JSON.stringify(res.map(r => ({ vp: r.vp, bad: r.out.filter(o => !(o.on && o.d >= o.need && !o.overSat && !o.overStrip && o.onScreen)) }))));
  });

  // ---- SAT30 (v239 r6, the render-critic's block: on the iPad the numeral was drawn over the camera button). the
  // 3-2-1 clear of EVERY button on every screen, at 3, 2 and 1 ------------------------------------------------------------
  // At the booster step, his finger held on the satellite, the count at 3, at 2 and at 1: the numeral's drawn box (the
  // element painted, #bigNum, at its LARGEST scale -- the start of its beat, `kit.num.beat`) overlaps no visible button
  // (every one buttons.js shows that frame: the house, the camera, the view button...), not the strip, not the
  // satellite's drawn box, not his finger's hold ring (its drawn box, and the touch radius round his target), and is
  // wholly on the screen -- four screens, both views, each satellite. Its size is printed (its font px and the kit's
  // shrink factor) so a placement that passed by shrinking it shows.
  await sec("SAT30", async () => {
    const res = [];
    for (const [w, h] of VP4) {
      await resize(page, w, h);
      res.push(await page.evaluate(([w, h]) => {
        const H = window.__satH, B = shm.built.satellite, beat = TUNE.shuttle.mission.kit.num.beat, out = [];
        const vis = (e) => { if (!e || e.classList.contains("hidden") || e.classList.contains("mkHidden")) return false; const cs = getComputedStyle(e); return cs.display !== "none" && cs.visibility !== "hidden" && +cs.opacity > 0.01 && e.getBoundingClientRect().width > 0; };
        const box = (r) => ({ x0: r.left, x1: r.right, y0: r.top, y1: r.bottom });
        const hit = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
        const gap = (a, b) => Math.max(b.x0 - a.x1, a.x0 - b.x1, b.y0 - a.y1, a.y0 - b.y1);
        for (const chase of [false, true]) for (let sel = 0; sel < 3; sel++) {
          H.toOrbit({ chase }); shmSatStage(10, sel); H.tick(330);
          const t0 = H.targets()[0]; H.down(t0.x, t0.y);
          for (const d of ["3", "2", "1"]) {
            const up = H.until(() => el.bigNum.classList.contains("on") && el.bigNum.textContent === d, 12) >= 0;
            H.tick(1); H.pose();
            const e = el.bigNum, r = e.getBoundingClientRect(), cx = (r.left + r.right) / 2, cy = (r.top + r.bottom) / 2;
            const hw = e.offsetWidth * beat / 2, hh = e.offsetHeight * beat / 2;
            const nb = { x0: cx - hw, x1: cx + hw, y0: cy - hh, y1: cy + hh };
            const btns = Object.keys(BUTTONS).map(id => el[id]).filter(vis).map(b => Object.assign({ id: b.id }, box(b.getBoundingClientRect())));
            const over = btns.filter(b => hit(nb, b)).map(b => b.id);
            let near = null; for (const b of btns) { const g = gap(nb, b); if (!near || g < near.g) near = { id: b.id, g: Math.round(g) }; }
            const sb = H.boxPx(H.outline(B.sats[sel])), S = mk.stripOn && mk.strip;
            const hr = document.getElementById("mkCueHold"), ring = vis(hr) ? box(hr.getBoundingClientRect()) : null;
            const t = H.targets()[0], dT = Math.hypot(Math.max(nb.x0 - t.x, 0, t.x - nb.x1), Math.max(nb.y0 - t.y, 0, t.y - nb.y1));
            out.push({ chase, sel, d, up, at: [Math.round(cx), Math.round(cy)], size: [Math.round(hw * 2), Math.round(hh * 2)], font: Math.round(parseFloat(getComputedStyle(e).fontSize)), k: mk.numK,
              over, near, overSat: hit(nb, sb), overStrip: !!S && hit(nb, S), overRing: !!ring && hit(nb, ring), ringShown: !!ring, dT: Math.round(dT), hitR: Math.round(mkHitR()),
              onScreen: nb.x0 >= 0 && nb.x1 <= innerWidth && nb.y0 >= 0 && nb.y1 <= innerHeight, nBtn: btns.length, btns: btns.map(b => b.id) });
          }
          H.up(); H.tick(2);
        }
        return { vp: w + "x" + h, out };
      }, [w, h]));
    }
    console.log("SAT30 THE 3-2-1 AND THE BUTTONS (each: view, digit, middle px, box w x h at its beat's start, font px, shrink, the nearest button and its gap px, what it is over)\n" + res.map(r => "  " + r.vp + " " + JSON.stringify(r.out.map(o => [(o.chase ? "c" : "s") + o.sel + ":" + o.d, o.at.join(","), o.size.join("x"), o.font, o.k, o.near && (o.near.id + " " + o.near.g), (o.over.length ? "OVER " + o.over : "") + (o.overSat ? " SAT" : "") + (o.overStrip ? " STRIP" : "") + (o.overRing ? " RING" : "") + (o.onScreen ? "" : " OFFSCREEN")].join(" ")))).join("\n"));
    // (v239 r6, the supervisor's ruling) the scale it is drawn at (`MK.place.shrink`, the game's existing rung): full size
    // (1.0) on both iPads and the landscape phone -- in the 820x1180 chase the gold and the dish at 0.8, as before this
    // round (red-sat18-at90-sat30-before.txt: no smaller than before); on the 390x844 phone at least 0.8 -- the
    // arithmetic: the "3" at its beat's start (x1.5) is 176 px wide against a ~178 px gap between the two top button
    // columns, the strip above it and the satellite below, so the 3 and the 2 come up at the 0.8 rung there (the drum's
    // already did before this round)
    const minK = (vp, o) => vp === "390x844" ? 0.8 : vp === "820x1180" && o.chase && o.sel < 2 ? 0.8 : 1;
    console.log("SAT30 SCALES (per screen: the scales used, the least, the worst gap to a button px)\n" + res.map(r => "  " + r.vp + " " + JSON.stringify({ k: [...new Set(r.out.map(o => o.k))], least: Math.min(...r.out.map(o => o.k)), worstGap: Math.min(...r.out.map(o => o.near ? o.near.g : Infinity)) })).join("\n"));
    check("shuttle sat SAT30 (v239 r6, the supervisor's ruling): the numeral drawn at full size (scale 1.0) on the iPad both ways and the landscape phone (the 820x1180 chase's gold and dish no smaller than before this round, 0.8); on the 390x844 phone at least 0.8 -- the 3-2-1, both views, each satellite",
      res.length === 4 && res.every(r => r.out.length === 18 && r.out.every(o => o.k >= minK(r.vp, o) - 1e-9)), JSON.stringify(res.map(r => ({ vp: r.vp, bad: r.out.filter(o => o.k < minK(r.vp, o) - 1e-9).map(o => (o.chase ? "c" : "s") + o.sel + ":" + o.d + " " + o.k) }))));
    const ok = (o) => o.up && o.over.length === 0 && o.nBtn > 0 && !o.overSat && !o.overStrip && !o.overRing && o.ringShown && o.dT >= o.hitR && o.onScreen;
    check("shuttle sat SAT30 (v239 r6, the render-critic's block; the parent's \"keep the 3-2-1 clear of every button on every screen\"): at the booster step, his finger held on the satellite, the count at 3, 2 and 1 -- the numeral's drawn box at its largest (its beat's start) overlaps no visible button (every one buttons.js shows: the house, the camera, the view button...), not the strip, not the satellite's drawn box, not his finger's hold ring nor the touch radius round his target, and is wholly on the screen -- four screens, both views, each satellite",
      res.length === 4 && res.every(r => r.out.length === 18 && r.out.every(ok)), JSON.stringify(res.map(r => ({ vp: r.vp, bad: r.out.filter(o => !ok(o)).slice(0, 6).map(o => Object.assign({}, o, { btns: undefined })) }))));
  });

  // ---- SAT21 (v239 r2, C4). the chosen one: its ring on it, it lit, the others dimmed ------------------------------------
  await sec("SAT21", async () => {
    const res = [];
    for (const [w, h] of VP4) {
      await resize(page, w, h);
      res.push(await page.evaluate(([w, h]) => {
        const L = window.__lp, H = window.__satH, out = { ring: [], lum: [] }, B = shm.built.satellite;
        const inB = (p, b) => p.x >= b.x0 && p.x <= b.x1 && p.y >= b.y0 && p.y <= b.y1;
        for (const chase of [false, true]) for (let sel = 0; sel < 3; sel++) {
          H.toOrbit({ chase }); shmSatStage(3, sel); H.tick(330); H.pose();
          const t = H.targets()[0], bx = B.sats.map(o => H.boxPx(H.outline(o)));
          out.ring.push({ chase, sel, onChosen: inB(t, bx[sel]), onOther: bx.map((b, i) => i !== sel && inB(t, b)).some(Boolean) });
        }
        // the brightness: just after his tap (by touches) and at steps 3..10, the chosen against its own paint, the others
        H.toOrbit({ chase: false }); H.play({ look: 0, speed: 12, sel: 1, upTo: 3 }); H.tick(1);
        const rd = (n) => { const sel = sh.m.sel; out.lum.push({ n, sel, chosen: +(H.lum(sel) / H.lum0(sel)).toFixed(2), others: [0, 1, 2].filter(i => i !== sel && B.sats[i].visible).map(i => +(H.lum(i) / H.lum0(i)).toFixed(2)) }); };
        rd(2.5);
        for (const n of [3, 5, 8, 10]) { H.toOrbit({ chase: true }); shmSatStage(n, n % 3); H.tick(60); rd(n); }
        // (v239 r3, the critic: the lit dish and drum bloomed to a white ball) every paint's glow, lit, at most `emMax` a
        // channel or its own unlit glow, whichever is more -- each satellite, chosen, at steps 3 and 8
        out.em = [];
        for (let sel = 0; sel < 3; sel++) for (const n of [3, 8]) {
          H.toOrbit({ chase: true }); shmSatStage(n, sel); H.tick(60);
          // (the solar cells apart: lit blue as each wing locks out, step 7's payoff, flat panels with no detail to lose --
          // printed, not judged)
          const EM = TUNE.shuttle.mission.sat.choose.emMax, U = B.sats[sel].userData, cellM = new Set((U.cells || []).map(c => c.mt)); let worst = -1, cells = -1;
          for (const mt of U.mats) { const e0 = mt.userData.e0; for (const c of ["r", "g", "b"]) { const o = mt.emissive[c] - Math.max(e0[c], EM); if (cellM.has(mt)) cells = Math.max(cells, o); else worst = Math.max(worst, o); } }
          out.em.push({ sel, n, over: +worst.toFixed(3), cellsOver: +cells.toFixed(3), lit: +(H.lum(sel) / H.lum0(sel)).toFixed(2) });
        }
        return { vp: w + "x" + h, out };
      }, [w, h]));
    }
    console.log("SAT21 " + JSON.stringify(res));
    check("shuttle sat SAT21 (v239 r2, C4): the reach's ring lies on the chosen satellite (its centre inside the chosen one's drawn box) and on no other -- four screens, both views, each satellite",
      res.every(r => r.out.ring.length === 6 && r.out.ring.every(o => o.onChosen && !o.onOther)), JSON.stringify(res.map(r => ({ vp: r.vp, bad: r.out.ring.filter(o => !o.onChosen || o.onOther) }))));
    check("shuttle sat SAT21 (v239 r2, C4): from his tap to the end the chosen one is lit (at least 1.15 x its own paint's brightness) and the others in the bay dimmed (at most 0.6 x theirs)",
      res.every(r => r.out.lum.length === 5 && r.out.lum.every(o => o.chosen >= 1.15 && o.others.every(v => v <= 0.6))), JSON.stringify(res.map(r => r.out.lum)));
    check("shuttle sat SAT21 (v239 r3, item 10): the chosen one's glow capped -- no paint's glow, lit, over `choose.emMax` a channel (or its own unlit glow, if more; the solar cells, lit by step 7, apart), so the lit dish and drum keep their detail; still lit (1.15 x) -- each satellite at steps 3 and 8, four screens",
      res.every(r => r.out.em.length === 6 && r.out.em.every(o => o.over <= 1e-6 && o.lit >= 1.15)), JSON.stringify(res.map(r => ({ vp: r.vp, em: r.out.em }))));
  });

  // ---- SAT22 (v239 r2, C5). one cue per gesture -----------------------------------------------------------------------
  await sec("SAT22", async () => {
    const res = [];
    for (const [w, h] of [[390, 844], [844, 390]]) {
      await resize(page, w, h);
      res.push(await page.evaluate(([w, h]) => {
        const L = window.__lp, H = window.__satH, SB = TUNE.shuttle.mission.sat, V = THREE.Vector3, out = [];
        const WANT = { 1: "hold", 2: "tap", 3: "to", 4: "sight", 5: "along", 6: "tap", 7: "along", 8: "hold", 9: "dest", 10: "hold" };
        const shown = (id) => { const e = document.getElementById(id); return !!e && getComputedStyle(e).display !== "none" && !e.classList.contains("mkHidden"); };
        for (const chase of [false, true]) for (let n = 1; n <= 10; n++) {
          H.toOrbit({ chase }); if (n > 1) shmSatStage(n, (n + chase) % 3); H.tick(330);
          const m = sh.m, c0 = mk.cue ? JSON.parse(JSON.stringify(mk.cue)) : null, r = { chase, n, kind: c0 && c0.kind, want: WANT[n], facts: {} };
          const ts = H.targets().filter(q => !q.off), t = ts[0];
          if (WANT[n] === "hold") {
            const at = n === 1 ? H.centre() : t; H.down(at.x, at.y); H.tick(45);
            const c1 = mk.cue; r.facts = { fill0: c0 && c0.fill, fill1: c1 && c1.fill, grows: !!c1 && c1.fill > (c0 ? c0.fill : 0) + 0.01, dom: shown("mkCueHold") };
            const fe = document.querySelector("#mkCueHold .fill"); if (fe && c1) { const da = (fe.getAttribute("stroke-dasharray") || "0").split(/[ ,]+/).map(Number); r.facts.dash = +(da[0] / (2 * Math.PI * +fe.getAttribute("r"))).toFixed(2); r.facts.drawn = Math.abs(r.facts.dash - c1.fill) < 0.03; }
            H.up(); H.tick(2);
          } else if (WANT[n] === "tap") {
            const p = () => { const e = document.querySelector("#mkCueTap .pop"); return e ? +e.getAttribute("r") : -1; };
            const a = p(); H.tick(10); const b = p();
            r.facts = { dom: shown("mkCueTap"), pops: a > 0 && b > 0 && a !== b, onTarget: !!c0 && !!t && Math.hypot(c0.x - t.x, c0.y - t.y) < 2 };
          } else if (WANT[n] === "along") {
            const ax = n === 5 ? shmLiftAxis(m) : shmWingAxis(m, 0), T = c0 && c0.track;
            const len = T ? Math.hypot(T.x1 - T.x0, T.y1 - T.y0) : 0;
            const ch = () => [...document.querySelectorAll("#mkCueTrack .chev")].map(e => e.getAttribute("transform")).join("|");
            const a = ch(); H.tick(10); const b = ch();
            r.facts = { dom: shown("mkCueTrack"), fromThing: !!T && !!t && Math.hypot(T.x0 - t.x, T.y0 - t.y) <= mkHitR(), cos: T && len > 0 ? +(((T.x1 - T.x0) * ax.ux + (T.y1 - T.y0) * ax.uy) / len).toFixed(3) : null, chevrons: document.querySelectorAll("#mkCueTrack .chev").length, moving: a !== b && a.length > 0 };
          } else if (WANT[n] === "to") {
            const hand = H.px(shmShipW(m.tip, new V()));
            r.facts = { dom: shown("mkCueTo"), handle: !!c0 && !!c0.handle && Math.hypot(c0.handle.x - hand.x, c0.handle.y - hand.y) <= 14, socket: !!c0 && !!c0.socket && !!t && Math.hypot(c0.socket.x - t.x, c0.socket.y - t.y) <= 4 };
          } else if (WANT[n] === "dest") {
            const y = SB.bay[0][1], dst = H.px(shmWorld(new V(0, y, SB.back.fore), new V())), ship = H.px(shmShipW(new V(0, y, 0), new V())), T = c0 && c0.track;
            const len = T ? Math.hypot(T.x1 - T.x0, T.y1 - T.y0) : 0;
            const icon = SHM_ICON.back, dir = (icon.match(/data-dir="(\w+)"/) || [])[1];
            const DIRS = { down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0] }, dv = DIRS[dir] || [0, 0];
            r.facts = { dom: shown("mkCueTrack") && shown("mkCueDest"), dest: !!c0 && !!c0.dest && Math.hypot(c0.dest.x - dst.x, c0.dest.y - dst.y) <= 4, fromShip: !!T && Math.hypot(T.x0 - ship.x, T.y0 - ship.y) <= 6,
              iconDir: dir || null, cosIcon: T && len > 0 ? +(((T.x1 - T.x0) * dv[0] + (T.y1 - T.y0) * dv[1]) / len).toFixed(3) : null };
          } else {
            // (v239 r3, item 6) the sight: the knob is step 3's handle (its radius the kit's cue.handle px), pulsing; the
            // ring step 3's dashed socket, the knob able to sit inside it; dragged home it latches, goes green (solid),
            // and the knob is drawn inside the socket
            const kb = () => { const e = document.querySelector("#mkSight .mark .hb"); const b = e && e.getBoundingClientRect(); return b ? { x: b.left + b.width / 2, y: b.top + b.height / 2, r: b.width / 2 } : null; };
            const sb = () => { const e = document.querySelector("#mkSight .big"); const b = e && e.getBoundingClientRect(); return b ? { x: b.left + b.width / 2, y: b.top + b.height / 2, r: b.width / 2 } : null; };
            const big = document.querySelector("#mkSight .big"), sightEl = document.getElementById("mkSight");
            const rs = []; for (let i = 0; i < Math.ceil(60 * 2 * Math.PI / TUNE.shuttle.mission.kit.pulse.rate); i++) { H.tick(1); rs.push(kb().r); }   // (one whole beat of its pulse)
            const k0 = kb(), s0 = sb(), dash0 = getComputedStyle(big).strokeDasharray;
            const c = H.centre(), span = Math.min(innerWidth, innerHeight); H.down(c.x, c.y);
            for (let f = 0; f < 3600 && !m.captured; f++) { const dx = -m.mark[0], dy = m.mark[1], d = Math.hypot(dx, dy) || 1; H.move(c.x + dx / d * span * TUNE.dragRangeX * 0.8, c.y + dy / d * span * TUNE.dragRangeY * 0.8); H.tick(); }
            H.up(); H.tick(Math.round(60 * SB.capture.closeT * 0.8));
            const k1 = kb(), s1 = sb();
            r.facts = { dom: mk.sightOn, knobR: Math.round(Math.min(...rs)), handle: TUNE.shuttle.mission.kit.cue.handle, pulses: Math.max(...rs) - Math.min(...rs) > 0.5, socketR: s0 && Math.round(s0.r), fitsIn: !!k0 && !!s0 && s0.r > k0.r, dashed: !!dash0 && dash0 !== "none",
              captured: m.captured, green: sightEl.classList.contains("green"), solid: getComputedStyle(big).strokeDasharray === "none", inside: !!k1 && !!s1 && Math.hypot(k1.x - s1.x, k1.y - s1.y) + k1.r <= s1.r + 1 };
          }
          out.push(r);
        }
        // the antennas: a folded one's ball unlike any other ball on it (the pin's), a sprung one's unlike a folded one's
        H.toOrbit({ chase: true }); shmSatStage(6, 0); H.tick(240);
        const Us = shm.built.satellite.sats[0].userData, hex = (mt) => mt ? "#" + mt.color.getHexString() : null;
        const folded = Us.antBalls ? hex(Us.antBalls[0].material) : null;
        const t6 = H.targets().find(q => !q.off); H.down(t6.x, t6.y); H.tick(2); H.up(); H.tick(60);
        const ant = { folded, sprung: Us.antBalls ? hex(Us.antBalls[sh.m.ant.indexOf(true)].material) : null, pin: Us.pinBall ? hex(Us.pinBall.material) : null, n: sh.m.ant.filter(Boolean).length };
        return { vp: w + "x" + h, out, ant };
      }, [w, h]));
    }
    console.log("SAT22 THE CUES\n" + res.map(r => "  " + r.vp + " " + JSON.stringify(r.out)).join("\n"));
    const good = (o) => o.kind === o.want && (
      o.want === "hold" ? o.facts.dom && o.facts.grows && o.facts.drawn :
      o.want === "tap" ? o.facts.dom && o.facts.pops && o.facts.onTarget :
      o.want === "along" ? o.facts.dom && o.facts.fromThing && o.facts.cos >= 0.95 && o.facts.chevrons >= 2 && o.facts.moving :
      o.want === "to" ? o.facts.dom && o.facts.handle && o.facts.socket :
      o.want === "dest" ? o.facts.dom && o.facts.dest && o.facts.fromShip && o.facts.cosIcon >= 0.7 :
      o.facts.dom && o.facts.knobR >= o.facts.handle - 0.5 && o.facts.pulses && o.facts.fitsIn && o.facts.dashed && o.facts.captured && o.facts.green && o.facts.solid && o.facts.inside);
    check("shuttle sat SAT22 (v239 r2, C5; r3: the sight's knob is step 3's handle, pulsing, in step 3's dashed socket, and dragged home sits inside it, green): one cue per gesture, pictures only -- HOLD (1, 8, 10) a ring that fills as he holds (its arc drawn to the fill), TAP (2, 6) a ring that pops in place on the target, DRAG ALONG (5, 7) a track from the thing the way it goes with moving chevrons, DRAG TO (3) a handle on the hand and a socket on the target, step 9 the place the ship goes with a track to it that runs the way its strip picture points -- both views, portrait and landscape",
      res.every(r => r.out.length === 20 && r.out.every(good)), JSON.stringify(res.map(r => ({ vp: r.vp, bad: r.out.filter(o => !good(o)) }))));
    check("shuttle sat SAT22 (v239 r2): a folded antenna's ball is unlike the pin's ball, and a sprung one's unlike a folded one's",
      res.every(r => r.ant && r.ant.folded && r.ant.sprung && r.ant.pin && r.ant.folded !== r.ant.pin && r.ant.sprung !== r.ant.folded && r.ant.n === 1), JSON.stringify(res.map(r => r.ant)));
  });

  // ---- SAT23 (v239 r2, C7). the picture at the payoff, big enough to see --------------------------------------------------
  await sec("SAT23", async () => {
    const res = [];
    for (const [w, h] of VP4) {
      await resize(page, w, h);
      res.push(await page.evaluate(([w, h, plant]) => {
        const L = window.__lp, H = window.__satH, SB = TUNE.shuttle.mission.sat, out = [], B = shm.built.satellite, V = THREE.Vector3;
        // (SAT_PLANT=white: the picture's map swapped for a white one -- the texture check must go red)
        const keepMap = B.picMat.map;
        if (plant === "white") { const c = document.createElement("canvas"); c.width = c.height = 8; const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, 8, 8); B.picMat.map = new THREE.CanvasTexture(c); }
        for (const chase of [false, true]) {
          H.toOrbit({ chase }); shmSatStage(10, chase ? 2 : 0); H.tick(330);
          const t = H.targets()[0]; H.down(t.x, t.y); H.until(() => sh.m.fired, 12); H.up();
          // (measured at the end of the payoff, the camera settled on the screen, the mission's camera still on)
          const m = sh.m; H.until(() => m.pic >= 1, 20); H.until(() => m.k.payT >= m.k.rows[9].pay - 0.3 || m.k.fin, 10); H.pose();
          B.screen.updateMatrixWorld(true);
          const S = SB.screen, cs = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => B.pic.localToWorld(new V(a * S.w / 2, b * S.h / 2, 0)));
          const bx = H.boxPx(cs);
          // (v239 r5, the law-reviewer) the picture is a real texture, not a white pane: its map exists and its mean colour,
          // times the pane's own, is not white
          const tex = (() => { const mp = B.picMat.map, im = mp && mp.image; if (!im || !im.getContext) return { map: !!mp, mean: null };
            const d = im.getContext("2d").getImageData(0, 0, im.width, im.height).data; let r = 0, g = 0, b = 0; const n = d.length / 4;
            for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; }
            const c = B.picMat.color; return { map: true, mean: [r / n / 255 * c.r, g / n / 255 * c.g, b / n / 255 * c.b].map(v => +v.toFixed(3)) }; })();
          out.push({ chase, pic: +m.pic.toFixed(2), w: bx.w, h: bx.h, off: bx.off, mission: chase ? shm.camW > 0.99 : shmAftView(), shown: H.drawn(B.pic), tex });
        }
        B.picMat.map = keepMap;
        return { vp: w + "x" + h, out, minPx: SB.screen.minPx };
      }, [w, h, process.env.SAT_PLANT || ""]));
    }
    console.log("SAT23 " + JSON.stringify(res));
    check("shuttle sat SAT23 (v239 r2, C7): the payoff's picture from the satellite drawn on the control screen at least TUNE's floor across (its short side), the mission's camera still on it -- four screens, both views",
      res.every(r => r.minPx > 0 && r.out.every(o => o.pic >= 1 && o.shown && o.off === 0 && Math.min(o.w, o.h) >= r.minPx && o.mission)), JSON.stringify(res));
    const notWhite = (t) => t.map && !!t.mean && Math.min(...t.mean) < 0.8;
    check("shuttle sat SAT23 (v239 r5, the law-reviewer): the control screen's picture is a real drawing -- its texture there, and its mean colour (as the pane draws it) not white (a channel under 0.8) -- four screens, both views",
      res.every(r => r.out.every(o => notWhite(o.tex))), JSON.stringify(res.map(r => r.out.map(o => o.tex))));
  });

  // ---- SAT24 (v239 r2, N4). what was unchecked --------------------------------------------------------------------------
  await sec("SAT24", async () => {
    const res = [];
    for (const [w, h] of [[390, 844], [844, 390]]) {
      await resize(page, w, h);
      res.push(await page.evaluate(([w, h]) => {
        const L = window.__lp, H = window.__satH, S = L.state, SB = TUNE.shuttle.mission.sat, V = THREE.Vector3, B = shm.built.satellite, out = { vp: w + "x" + h };
        const inR = (p, r) => !p.off && p.x >= r.x0 - 2 && p.x <= r.x1 + 2 && p.y >= r.y0 - 2 && p.y <= r.y1 + 2;
        // (a) the help's framing keeps the thing he drags on the picture: the hand (3), the satellite and where it goes (5),
        // the wing's root and tip (7), the ship and the ring (9) -- (v239 r5, EDITED staging: read at the ghost rung, t3;
        // t2's close framing is gone, the parent's "moves or goes")
        out.atT3 = [];
        for (const chase of [false, true]) for (const n of [3, 5, 7, 9]) {
          H.toOrbit({ chase }); shmSatStage(n, n % 3); H.tick(120);
          const m = sh.m, k = m.k; k.idle = TUNE.shuttle.mission.kit.ladder.t3; H.tick(300);
          const r = shmRectPx(false), y = SB.bay[0][1];
          const pts = n === 3 ? [shmShipW(m.tip, new V())] : n === 5 ? [shmShipW(shmSatMid(m, new V()), new V()), shmShipW(shmHeldAt(shmTopV, new V()), new V())]
            : n === 7 ? (() => { const ax = shmWingAxis(m, 0); return [{ px: { x: ax.x0, y: ax.y0, off: ax.off } }, { px: { x: ax.x1, y: ax.y1, off: ax.off } }]; })()
            : [shmShipW(new V(0, y, 0), new V()), shmWorld(new V(0, y, SB.back.fore), new V())];
          const ps = pts.map(p => p.px || H.px(p));
          out.atT3.push({ chase, n, rung: k.lvl, inside: ps.every(p => inR(p, r)) });
        }
        // (c) the doors closing on the way home over what still stands in the bay: nothing through them
        out.close = [];
        const rc = new THREE.Raycaster(), e1 = new V();
        for (const n of [2, 4, 9]) {
          H.toOrbit({ chase: true }); shmSatStage(n, 1); H.tick(120);
          H.press(el.skipBtn); let hits = 0, frames = 0;
          for (let i = 0; i < 60 * 8 && sh.doors > 0; i++) {
            H.tick(); if (i % 2) continue; frames++; H.pose();
            const doors = H.orbMeshes().filter(o => { for (let q = o; q; q = q.parent) if (q.name === "doorL" || q.name === "doorR") return true; return false; });
            for (const o0 of B.sats) {
              if (!H.drawn(o0)) continue;
              o0.traverse(o => { if (!o.isMesh || !H.drawn(o)) return; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); const gb = o.geometry.boundingBox;
                const cs = []; for (let q = 0; q < 8; q++) cs.push(new V(q & 1 ? gb.max.x : gb.min.x, q & 2 ? gb.max.y : gb.min.y, q & 4 ? gb.max.z : gb.min.z).applyMatrix4(o.matrixWorld));
                for (let a = 0; a < 8; a++) for (const bit of [1, 2, 4]) { if (a & bit) continue; const d = e1.subVectors(cs[a | bit], cs[a]), len = d.length(); if (len < 1e-4) continue; rc.set(cs[a], d.normalize()); rc.near = 0; rc.far = len; if (rc.intersectObjects(doors, false).filter(x => H.drawn(x.object)).length) hits++; } });
            }
          }
          out.close.push({ n, hits, frames });
        }
        // (d) the payoff's flame and star: bounded (never over 30% of the picture) and never over the house
        {
          H.toOrbit({ chase: true }); shmSatStage(10, 0); H.tick(240);
          const t = H.targets()[0]; H.down(t.x, t.y); H.until(() => sh.m.fired, 12); H.up();
          const hb = el.skipBtn.getBoundingClientRect(); let maxK = 0, overHouse = 0, seen = 0;
          const m = sh.m;
          for (let i = 0; i < 60 * (SB.booster.climbT + 1); i++) {
            H.tick(); L.camera.updateMatrixWorld();
            for (const sp of [B.flame, B.star]) {
              if (!sp.visible || sp.material.opacity < 0.05) continue; seen++;
              const p = H.px(sp.position), dist = sp.position.distanceTo(L.camera.position), rpx = sp.scale.x / 2 / (dist * Math.tan(L.camera.fov * Math.PI / 360)) * innerHeight / 2;
              maxK = Math.max(maxK, Math.PI * rpx * rpx / (innerWidth * innerHeight));
              if (p.x + rpx > hb.left && p.x - rpx < hb.right && p.y + rpx > hb.top && p.y - rpx < hb.bottom) overHouse++;
            }
          }
          out.payoff = { seen, maxK: +maxK.toFixed(3), overHouse };
        }
        // (e) hit.keep both sides: a hold slid out to keep x R - 8 px still holds; to keep x R + 8 px it lets go
        {
          H.toOrbit({ chase: true }); shmSatStage(8, 0); H.tick(330);
          const m = sh.m, t = H.targets()[0], R = mkHitR(), K = TUNE.shuttle.mission.kit.hit.keep;
          H.down(t.x, t.y); H.tick(10);
          const dir = t.x < innerWidth / 2 ? 1 : -1;
          const slide = (to) => { let x = H.f().x; while (Math.abs(x - t.x) < to) { x += dir * 4; H.move(x, t.y); H.tick(); } };
          slide(K * R - 8); const o0 = m.open; H.tick(20); const inside = m.open > o0;
          slide(K * R + 8); H.tick(2); const o1 = m.open; H.tick(20); const outside = m.open === o1;
          H.up(); H.tick(2);
          out.keep = { inside, outside, R: Math.round(R), keep: K };
        }
        // (f) the ladder's clock stands still in pieces
        {
          H.toOrbit({ chase: true }); shmSatStage(5, 0); H.tick(120);
          const m = sh.m, k = m.k, i0 = k.idle; shBang(S.x, S.y, S.z);
          let moved = 0, frames = 0; for (let i = 0; i < 60 * 8 && S.exploding; i++) { H.tick(); frames++; if (sh.m === m && k.idle !== i0) moved++; }
          out.pieces = { frames, moved };
        }
        // (g) from the seat after the tenth star and on the way home: nothing of the satellites or the screen over the dash
        {
          H.toOrbit({ chase: false }); H.play({ look: 0, speed: 16, sel: 1 });
          const dashTop = () => el.dash.getBoundingClientRect().top; let over = 0, frames = 0, phases = {};
          for (let i = 0; i < 60 * 40 && sh.phase !== "reentry"; i++) {
            H.tick(); if (shmAftView() || i % 3) continue; frames++; phases[sh.phase] = 1; H.pose();
            for (const o of B.sats.concat([B.screen])) { if (!H.drawn(o)) continue; const bx = H.boxPx(H.outline(o)); if (bx.off < 9 && bx.y0 < dashTop() && bx.x1 > 0 && bx.x0 < innerWidth && bx.y1 > 0) over++; }
          }
          out.seatHome = { frames, over, phases: Object.keys(phases) };
        }
        // (h) after the payoff, in his state: he yaws the ship with his drag, then the house -- landed on the runway the
        // real shPickRunway gives for where he is and faces at the press, hands-off, no bang
        {
          H.toOrbit({ chase: true }); H.play({ look: 0, speed: 16, sel: 2 });
          const m = sh.m; H.tick(30);
          const h0 = S.heading, c = H.centre(); H.down(c.x, c.y); H.move(c.x + Math.min(innerWidth, innerHeight) * 0.35, c.y); H.tick(240); H.up(); H.tick(2);
          const yawed = Math.round(Math.abs(L.wrapPi(S.heading - h0)) * 180 / Math.PI), want = shPickRunway(S.x, S.z, S.heading), b0 = L.flags.shuttleBangs || 0;
          H.press(el.skipBtn);
          const w0 = sh.w; let t = 0; for (; t < 60 * 900 && !(sh.w && sh.w.landed && sh.phase === "stopped"); t++) L.update(1 / 60);
          out.yawHome = { yawed, want: [want.idx, want.dz], got: w0 ? [w0.idx, w0.dz] : null, landed: !!(sh.w && sh.w.landed), phase: sh.phase, bangs: (L.flags.shuttleBangs || 0) - b0, given: m.given };
        }
        return out;
      }, [w, h]));
    }
    console.log("SAT24 " + JSON.stringify(res));
    check("shuttle sat SAT24 (v239 r2, N4 a; v239 r5, EDITED: at the ghost rung t3, t2 gone): with the help showing the move, what he drags stays in the part of the picture he can see -- the hand (3), the satellite and where it goes (5), the wing's root and tip (7), the ship and its ring (9); both views, portrait and landscape",
      res.every(r => r.atT3.length === 8 && r.atT3.every(o => o.rung === 3 && o.inside)), JSON.stringify(res.map(r => r.atT3)));
    check("shuttle sat SAT24 (v239 r2, N4 c): the house at steps 2, 4 and 9 -- as the doors close on the way home, nothing standing in the bay goes through them (rays along every drawn box edge of every satellite still drawn)",
      res.every(r => r.close.length === 3 && r.close.every(o => o.hits === 0 && o.frames > 0)), JSON.stringify(res.map(r => r.close)));
    check("shuttle sat SAT24 (v239 r2, N4 d; v236's M13): the booster's flame and star drawn at the payoff, never over 30% of the picture and never over the house",
      res.every(r => r.payoff.seen > 0 && r.payoff.maxK <= 0.3 && r.payoff.overHouse === 0), JSON.stringify(res.map(r => r.payoff)));
    check("shuttle sat SAT24 (v239 r2, N4 e): hit.keep both sides -- a hold on the hand slid out to keep x R - 8 px still opens the snares; past keep x R + 8 px it lets go",
      res.every(r => r.keep.inside && r.keep.outside), JSON.stringify(res.map(r => r.keep)));
    check("shuttle sat SAT24 (v239 r2, N4 f): in pieces the ladder's clock stands still (a bang at step 5: the step's idle time unmoved through every frame of the explosion)",
      res.every(r => r.pieces.frames > 0 && r.pieces.moved === 0), JSON.stringify(res.map(r => r.pieces)));
    check("shuttle sat SAT24 (v239 r2, N4 g): from the seat after the tenth star and on the way home -- the mission's window shut, nothing of the satellites or the control screen drawn over the dash line",
      res.every(r => r.seatHome.frames > 0 && r.seatHome.over === 0), JSON.stringify(res.map(r => r.seatHome)));
    check("shuttle sat SAT24 (v239 r2, N4 h): after the payoff, in his state, a yaw by his own drag and then the house -- landed hands-off on the runway the real shPickRunway gives for where he is and faces at the press, no bang",
      res.every(r => r.yawHome.given && r.yawHome.yawed >= 20 && r.yawHome.got && r.yawHome.got[0] === r.yawHome.want[0] && r.yawHome.got[1] === r.yawHome.want[1] && r.yawHome.landed && r.yawHome.bangs === 0), JSON.stringify(res.map(r => r.yawHome)));
  });

  // ---- SAT25 (v239 r3, the critic's N1). the payoff in the picture -----------------------------------------------------
  await sec("SAT25", async () => {
    const res = [];
    for (const [w, h] of VP4) {
      await resize(page, w, h);
      res.push(await page.evaluate(([w, h]) => {
        const L = window.__lp, H = window.__satH, SB = TUNE.shuttle.mission.sat, BS = SB.booster, B = shm.built.satellite, V = THREE.Vector3, out = [];
        const C = L.camera;
        // a sprite's size on the screen (px across), as the camera draws it now
        const spritePx = (sp) => { C.updateMatrixWorld(); const d = sp.position.distanceTo(C.position); return sp.scale.x / (2 * d * Math.tan(C.fov * Math.PI / 360)) * innerHeight; };
        const inR = (p, r) => !p.off && p.x >= r.x0 && p.x <= r.x1 && p.y >= r.y0 && p.y <= r.y1;
        for (const chase of [false, true]) for (let sel = 0; sel < (w === 390 || w === 844 ? 3 : 1); sel++) {
          H.toOrbit({ chase }); shmSatStage(10, sel); H.tick(330);
          const t = H.targets()[0]; H.down(t.x, t.y); H.until(() => sh.m.fired, 12); H.up();
          const m = sh.m, o = B.sats[sel], at = (ct) => H.until(() => m.climbT >= ct, 20);
          // (the ship in the picture: its orbiter's drawn outline overlapping the picture he can see by at least shipPx a side)
          const SHIPPX = 60, shipIn = (r) => { const b = H.boxPx(H.orbMeshes([]).flatMap(q => H.outlineObb(q))); return Math.min(b.x1, r.x1) - Math.max(b.x0, r.x0) >= SHIPPX && Math.min(b.y1, r.y1) - Math.max(b.y0, r.y0) >= SHIPPX; };
          const snap = () => { H.pose(); const r = shmRectPx(false), p = H.px(o.position), bx = H.boxPx(H.outlineObb(o)); return { r, p, size: Math.max(bx.w, bx.h), shipIn: shipIn(r) }; };
          at(0.25); const f0 = snap(); const flame = { on: H.drawn(B.flame), px: Math.round(spritePx(B.flame)), p: H.px(B.flame.position), op: B.flame.material.opacity };
          at(1.5); const a = snap();
          at(BS.climbT * 0.75); const b = snap();
          at(BS.climbT + 0.3); H.pose(); const r = shmRectPx(false), sp = H.px(B.star.position);
          const star = { on: H.drawn(B.star), px: Math.round(spritePx(B.star)), op: +B.star.material.opacity.toFixed(2), p: { x: Math.round(sp.x), y: Math.round(sp.y) }, inside: inR(sp, r), satHidden: !H.drawn(o) };
          out.push({ chase, sel, flame: Object.assign(flame, { inside: inR(flame.p, f0.r), p: undefined }), up: Math.round(f0.p.y - b.p.y), shrink: [a.size, b.size], ship: [f0.shipIn, a.shipIn, b.shipIn], satIn: [inR(a.p, a.r), inR(b.p, b.r)], star });
        }
        return { vp: w + "x" + h, out, flamePx: BS.flamePx, starPx: BS.starPx, starOp: BS.starOp, upPx: BS.upPx };
      }, [w, h]));
    }
    console.log("SAT25 THE PAYOFF IN THE PICTURE\n" + res.map(r => "  " + r.vp + " " + JSON.stringify(r.out)).join("\n"));
    const ok = (r, o) => o.flame.on && o.flame.op >= 0.9 && o.flame.px >= r.flamePx && o.flame.inside && o.up >= r.upPx && o.shrink[1] < o.shrink[0] && o.ship.every(Boolean) && o.satIn.every(Boolean) && o.star.on && o.star.px >= r.starPx && o.star.op >= r.starOp - 1e-6 && o.star.inside && o.star.satHidden;
    check("shuttle sat SAT25 (v239 r3, N1): after the 3-2-1 he SEES it -- the flame under it drawn (opacity 0.9 or more) at least `flamePx` across, inside the picture he can see; the satellite climbing UP the picture at least `upPx` between the firing and 3/4 of its climb (the camera cut to the climb as it fires), and shrinking (1.5 s to 3/4); the ship in the picture all the while (its outline over at least 60 px of it each way); at the top a star drawn at least `starPx` across at `starOp`, inside the picture, the satellite gone into it -- four screens, both views (each satellite on the phones)",
      res.every(r => r.flamePx > 0 && r.starPx > 0 && r.upPx > 0 && r.out.length > 0 && r.out.every(o => ok(r, o))), JSON.stringify(res.map(r => ({ vp: r.vp, bad: r.out.filter(o => !ok(r, o)) }))));
  });

  // ---- SAT26 (v239 r3, the critic's N5). the lift runs UP the picture ---------------------------------------------------
  await sec("SAT26", async () => {
    const res = [];
    for (const [w, h] of VP4) {
      await resize(page, w, h);
      res.push(await page.evaluate(([w, h]) => {
        const L = window.__lp, H = window.__satH, SB = TUNE.shuttle.mission.sat, B = shm.built.satellite, out = [];
        const segHits = (T, b) => { // the track's segment against a box (px): sampled finely
          for (let i = 0; i <= 40; i++) { const x = T.x0 + (T.x1 - T.x0) * i / 40, y = T.y0 + (T.y1 - T.y0) * i / 40; if (x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1) return true; } return false; };
        for (const chase of [false, true]) for (let sel = 0; sel < 3; sel++) {
          H.toOrbit({ chase }); shmSatStage(5, sel); H.tick(330); H.pose();
          const m = sh.m, ax = shmLiftAxis(m), ang = Math.round(Math.acos(Math.max(-1, Math.min(1, -ax.uy))) * 180 / Math.PI);
          const T = mk.cue && mk.cue.track, others = [0, 1, 2].filter(i => i !== sel && H.drawn(B.sats[i])).map(i => ({ i, b: H.boxPx(H.outlineObb(B.sats[i])) }));
          const crosses = T ? others.filter(q => segHits(T, q.b)).map(q => q.i) : ["no track"];
          const size = (() => { const b = H.boxPx(H.outlineObb(B.sats[sel])); return Math.max(b.w, b.h); })();
          const p0 = H.px(B.sats[sel].position);
          // the whole lift, by his pull held
          mk.noLadder = true; const t = H.targets()[0]; H.down(t.x, t.y); H.move(t.x + ax.ux * 80, t.y + ax.uy * 80);
          H.until(() => m.lift >= 1, 60); H.up(); H.tick(1); H.pose(); mk.noLadder = false;
          const p1 = H.px(B.sats[sel].position);
          out.push({ chase, sel, ang, len: Math.round(ax.len), travel: Math.round(Math.hypot(p1.x - p0.x, p1.y - p0.y)), rose: Math.round(p0.y - p1.y), crosses, size, lifted: m.lift >= 1, pic: (r => Math.round(r.y1 - r.y0))(shmRectPx(false)) });
        }
        // (v239 r5, the parent's named exception: a picture shorter than `lift.shortPic` px takes `lift.floorPxShort`)
        const pic = Math.min(...out.map(o => o.pic)), short = pic < SB.lift.shortPic;
        return { vp: w + "x" + h, out, floorPx: short ? SB.lift.floorPxShort : SB.lift.floorPx, short, pic };
      }, [w, h]));
    }
    console.log("SAT26 THE LIFT UP THE PICTURE (deg from up, its line px, the satellite's travel px, other satellites its track crosses, the chosen one's size px)\n" + res.map(r => "  " + r.vp + " " + JSON.stringify(r.out)).join("\n"));
    const ok = (r, o) => o.lifted && o.ang <= 35 && o.travel >= r.floorPx && o.rose > 0 && o.crosses.length === 0;
    check("shuttle sat SAT26 (v239 r3, N5; v239 r5, the parent's named exception): the lift runs visibly UP the picture -- its line within 35 deg of up, the satellite's own travel on the screen over the whole lift at least `lift.floorPx` (and upward), its cue's track crossing no other satellite's drawn box -- four screens, both views, each satellite; on a picture shorter than `lift.shortPic` (of the four, only the 844x390 phone's) the travel floor is `lift.floorPxShort`, the other three facts unchanged",
      res.every(r => r.out.length === 6 && r.out.every(o => ok(r, o))), JSON.stringify(res.map(r => ({ vp: r.vp, pic: r.pic, short: r.short, floor: r.floorPx, bad: r.out.filter(o => !ok(r, o)) }))));
    check("shuttle sat SAT26 (v239 r5): the named exception reaches only the 844x390 phone -- its picture under `lift.shortPic`, the other three screens' over it",
      res.every(r => r.short === (r.vp === "844x390")), JSON.stringify(res.map(r => ({ vp: r.vp, pic: r.pic, short: r.short }))));
  });

  // ---- SAT28 (v239 r5, the parent's item 2: "check where it ends, not only where it starts"). every pull-track wholly
  // inside the picture -------------------------------------------------------------------------------------------------
  // The lift's, each wing's, each skirt half's and step 9's track: BOTH ends and points along it (each a chevron's half
  // size round it) inside the clear picture SAT6 uses (shmRectPx: clear of the strip, the buttons, the dash, the brow,
  // the pillars, the dials) and clear of every button, the strip and the sight -- four screens, both views, each
  // satellite; at the step's start, and with the first part done (one wing out, one skirt half down: every frame of the
  // 300 after it, the camera free to move), and step 9 half way. The lift's track ends where the satellite's lift ends.
  await sec("SAT28", async () => {
    const res = [];
    for (const [w, h] of VP4) {
      await resize(page, w, h);
      res.push(await page.evaluate(([w, h, plant]) => {
        const L = window.__lp, H = window.__satH, SB = TUNE.shuttle.mission.sat, out = [], V = THREE.Vector3;
        // (SAT_PLANT=fill: the cameras fill past the picture -- the check must go red)
        const keepFill = [SB.cam.fill, SB.cam.views.skirt.fill];
        if (plant === "fill") { SB.cam.fill = 1.6; SB.cam.views.skirt.fill = 1.6; }
        const span = Math.min(innerWidth, innerHeight), RG = span * Math.min(TUNE.dragRangeX, TUNE.dragRangeY);
        const cl = (v, a, b) => Math.max(a, Math.min(b, v));
        const btn = () => Object.keys(BUTTONS).map(id => el[id]).filter(e => e && !e.classList.contains("hidden") && getComputedStyle(e).display !== "none" && e.offsetWidth > 0).map(e => { const r = e.getBoundingClientRect(); return { id: e.id, x0: r.left, x1: r.right, y0: r.top, y1: r.bottom }; });
        const dR = (p, r) => Math.hypot(Math.max(r.x0 - p.x, 0, p.x - r.x1), Math.max(r.y0 - p.y, 0, p.y - r.y1));
        // the track as drawn this frame: its worst margin (px) inside the clear picture, its ends, what it is under
        const judge = () => {
          const T = mk.cue && mk.cue.track; if (!T) return null;
          const C = shmRectPx(false), R = MK.cue.chev / 2, bad = [];
          let worst = Infinity;
          for (let i = 0; i <= 10; i++) {
            const p = { x: T.x0 + (T.x1 - T.x0) * i / 10, y: T.y0 + (T.y1 - T.y0) * i / 10 };
            worst = Math.min(worst, p.x - C.x0 - R, C.x1 - p.x - R, p.y - C.y0 - R, C.y1 - p.y - R);
            for (const b of btn()) if (dR(p, b) < R) bad.push(b.id);
            const S = mk.stripOn && mk.strip; if (S && dR(p, S) < R) bad.push("strip");
            const G = mk.sightOn && mk.sight; if (G && Math.hypot(p.x - G.cx, p.y - G.cy) < G.R + R) bad.push("sight");
          }
          return { m: Math.round(worst), s: [Math.round(T.x0), Math.round(T.y0)], e: [Math.round(T.x1), Math.round(T.y1)], len: Math.round(Math.hypot(T.x1 - T.x0, T.y1 - T.y0)), bad: [...new Set(bad)] };
        };
        for (const chase of [false, true]) for (let sel = 0; sel < 3; sel++) {
          const o = { chase, sel, v: (chase ? "c" : "s") + sel };
          // the lift: at its start; its track ends where the lift ends (the satellite's own travel on the screen)
          H.toOrbit({ chase }); shmSatStage(5, sel); H.tick(330); H.pose();
          { const B = shm.built.satellite, p0 = H.px(B.sats[sel].position); o.lift = judge();
            mk.noLadder = true; const t = H.targets()[0], ax = shmLiftAxis(sh.m); H.down(t.x, t.y); H.move(cl(t.x + ax.ux * RG * 0.6, 2, innerWidth - 2), cl(t.y + ax.uy * RG * 0.6, 2, innerHeight - 2));
            H.until(() => sh.m.lift >= 1, 60); H.up(); H.tick(1); H.pose(); mk.noLadder = false;
            const p1 = H.px(B.sats[sel].position); o.lift.travel = Math.round(Math.hypot(p1.x - p0.x, p1.y - p0.y)); }
          // the wings (the skirt's halves): at the start; then the first one out by a held pull, and every frame of the
          // 300 after it (the second one's track from the frame it is drawn)
          H.toOrbit({ chase }); shmSatStage(7, sel); H.tick(330); mk.noLadder = true;
          const m = sh.m; o.w0 = judge();
          { const j = shmWingCur(m), t = H.targets().find(q => !q.off); H.down(t.x, t.y);
            for (let f = 0; f < 3600 && m.wing[j] < 1; f++) { const a = shmWingAxis(m, j); H.move(cl(t.x + a.ux * RG * 0.6, 2, innerWidth - 2), cl(t.y + a.uy * RG * 0.6, 2, innerHeight - 2)); H.tick(); }
            H.up(); }
          o.w1 = null;
          // (the second part's target, track and ghost wait for the camera to settle on it, ~1.5 s: watched 300 frames, and
          // it must be drawn on some of them)
          for (let f = 0; f < 300; f++) { H.tick(); const q = judge(); if (q && (!o.w1 || q.m < o.w1.m || q.bad.length)) o.w1 = q; }
          mk.noLadder = false;
          // step 9: at its start and half way
          H.toOrbit({ chase }); shmSatStage(9, sel); H.tick(330); o.b0 = judge();
          sh.m.fore = -SB.back.fore / 2; H.tick(2); o.b1 = judge();
          out.push(o);
        }
        SB.cam.fill = keepFill[0]; SB.cam.views.skirt.fill = keepFill[1];
        return { vp: w + "x" + h, out };
      }, [w, h, process.env.SAT_PLANT || ""]));
    }
    const parts = ["lift", "w0", "w1", "b0", "b1"];
    console.log("SAT28 THE TRACKS, BOTH ENDS (each: worst margin px inside the clear picture, start, end, length)\n" + res.map(r => "  " + r.vp + " " + JSON.stringify(r.out.map(o => [o.v].concat(parts.map(k => o[k] ? k + " " + o[k].m + " " + o[k].s + ">" + o[k].e + " " + o[k].len + (o[k].bad.length ? " UNDER " + o[k].bad : "") + (k === "lift" ? " travel " + o[k].travel : "") : k + " NONE")).join("; ")))).join("\n"));
    const okT = (q) => !!q && q.m >= 0 && q.bad.length === 0;
    check("shuttle sat SAT28 (v239 r5, the parent's item 2): every pull-track wholly inside the picture he can see -- the lift's, each wing's and each skirt half's (at the step's start and, the first one done, on every frame of the 300 after it that draws it -- drawn on at least one), step 9's (at its start and half way): both ends and every point along it, a chevron's half size round each, inside the clear picture (SAT6's: clear of the strip, the dash, the brow, the pillars, the dials) and under no button, the strip or the sight -- four screens, both views, each satellite",
      res.every(r => r.out.length === 6 && r.out.every(o => parts.every(k => okT(o[k])))), JSON.stringify(res.map(r => ({ vp: r.vp, bad: r.out.filter(o => !parts.every(k => okT(o[k]))).map(o => ({ v: o.v, bad: parts.filter(k => !okT(o[k])).map(k => [k, o[k]]) })) }))));
    check("shuttle sat SAT28 (v239 r5, the law-reviewer): the lift's track ENDS where the lift ends -- its length the satellite's own travel on the screen over the whole lift, within 3 px -- four screens, both views, each satellite",
      res.every(r => r.out.every(o => o.lift && Math.abs(o.lift.len - o.lift.travel) <= 3)), JSON.stringify(res.map(r => ({ vp: r.vp, lift: r.out.map(o => o.v + " " + (o.lift && o.lift.len) + "/" + (o.lift && o.lift.travel)) }))));
  });

  // ---- SAT29 (v239 r5, the law-reviewer: two payoffs no check saw). step 1's sun sweep and the choice's halo DRAWN --
  // visible, bright (opacity over a floor), big (its projected size over a floor) and inside the picture -- four
  // screens, both views. (SAT_PLANT=op0 sets both opacities to 0 in the page: the check must go red.)
  await sec("SAT29", async () => {
    const res = [];
    for (const [w, h] of VP4) {
      await resize(page, w, h);
      res.push(await page.evaluate(([w, h, plant]) => {
        const H = window.__satH, SB = TUNE.shuttle.mission.sat, B = shm.built.satellite, V = THREE.Vector3, out = [];
        const keep = [SB.doors.sweepOp, SB.choose.haloOp];
        if (plant === "op0") { SB.doors.sweepOp = 0; SB.choose.haloOp = 0; }
        // a sprite as drawn this frame: shown, its opacity, its size on the screen (px), its middle's margin in the picture
        const look = (o) => {
          H.pose(); L_cam().updateMatrixWorld();
          const c = H.px(o.position), r = new V(1, 0, 0).applyQuaternion(L_cam().quaternion).multiplyScalar(o.scale.x / 2).add(o.position), e = H.px(r);
          const R = shmRectPx(false);
          return { shown: H.drawn(o), op: +o.material.opacity.toFixed(3), px: Math.round(2 * Math.hypot(e.x - c.x, e.y - c.y)), m: Math.round(Math.min(c.x - R.x0, R.x1 - c.x, c.y - R.y0, R.y1 - c.y)) };
        };
        function L_cam() { return window.__lp.camera; }
        for (const chase of [false, true]) {
          // the sweep: the doors held open; read half way through it
          H.toOrbit({ chase }); H.tick(330); mk.noLadder = true;
          const m = sh.m, c = H.centre(); H.down(c.x, c.y); H.until(() => m.sweepT >= 0, 30); H.up();
          H.until(() => m.sweepT >= SB.doors.sweepT / 2, 5);
          const sweep = look(B.sweep);
          // the halo: the dish tapped; read a third of the way through the choice's payoff
          shmSatStage(2, 1); H.tick(330);
          const t = H.targets()[1]; H.down(t.x, t.y); H.tick(2); H.up(); H.tick(Math.round(60 * SB.choose.pay / 3));
          const halo = Object.assign(look(B.glow), { step: sh.m.step, sel: sh.m.sel });
          mk.noLadder = false;
          out.push({ chase, sweep, halo });
        }
        SB.doors.sweepOp = keep[0]; SB.choose.haloOp = keep[1];
        return { vp: w + "x" + h, out };
      }, [w, h, process.env.SAT_PLANT || ""]));
    }
    console.log("SAT29 THE SWEEP AND THE HALO (shown, opacity, size px, middle's margin in the picture px)\n" + res.map(r => "  " + JSON.stringify(r)).join("\n"));
    // (the check's own floors: plainly seen -- a third bright or more, 60 px across or more, its middle in the picture)
    const seen = (q) => q.shown && q.op >= 0.3 && q.px >= 60 && q.m >= 0;
    check("shuttle sat SAT29 (v239 r5, the law-reviewer): step 1's sun sweep is SEEN half way through it -- drawn, at least a third bright, at least 60 px across, its middle inside the picture -- four screens, both views",
      res.every(r => r.out.length === 2 && r.out.every(o => seen(o.sweep))), JSON.stringify(res.map(r => ({ vp: r.vp, sweep: r.out.map(o => o.sweep) }))));
    check("shuttle sat SAT29 (v239 r5, the law-reviewer): the choice's halo is SEEN round the one he tapped -- drawn, at least a third bright, at least 60 px across, its middle inside the picture -- four screens, both views",
      res.every(r => r.out.length === 2 && r.out.every(o => o.halo.sel === 1 && seen(o.halo))), JSON.stringify(res.map(r => ({ vp: r.vp, halo: r.out.map(o => o.halo) }))));
  });

  // ---- SAT27 (v239 r3, the law-reviewer's unchecked). a drag held across a step change; half a drag at the sight; the
  // finger on the bullseye ------------------------------------------------------------------------------------------------
  await sec("SAT27", async () => {
    const res = [];
    for (const [w, h] of [[844, 390], [1024, 768], [390, 844]]) {
      await resize(page, w, h);
      res.push(await page.evaluate(([w, h]) => {
        const L = window.__lp, H = window.__satH, SB = TUNE.shuttle.mission.sat, K = TUNE.shuttle.mission.kit, B = shm.built.satellite, V = THREE.Vector3, out = { vp: w + "x" + h, across: [], half: [], bull: [], carry: [], help: [], view: [] };
        const span = Math.min(innerWidth, innerHeight), RG = span * Math.min(TUNE.dragRangeX, TUNE.dragRangeY);
        const cl = (v, a, b) => Math.max(a, Math.min(b, v));
        if (w !== 390) for (const chase of [false, true]) {
          // (a) capture -> lift: the finger that brought the knob home stays down, still, through the payoff and into the
          // lift; then pulls along the lift's line as the camera turns. Each frame: the lift moves only when pulled along the
          // line as drawn THAT frame, never more than its creep a frame; the satellite never jumps on the screen
          H.toOrbit({ chase }); shmSatStage(4, 0); H.tick(330); mk.noLadder = true;
          const m = sh.m, c = H.centre(); H.down(c.x, c.y);
          for (let f = 0; f < 60 * 30 && !m.captured; f++) { const S = mk.sight, dx = -m.mark[0], dy = m.mark[1], d = Math.hypot(dx, dy) || 1; H.move(c.x + dx / d * RG * 0.8, c.y + dy / d * RG * 0.8); H.tick(); }
          const row = { chase, from: "capture", captured: m.captured, maxJump: 0, maxStep: 0, bad: 0, frames: 0, liftAtTurn: 0 };
          let prev = null;
          const look = () => { H.pose(); const p = H.px(B.sats[0].position); if (prev) row.maxJump = Math.max(row.maxJump, Math.hypot(p.x - prev.x, p.y - prev.y)); prev = p; };
          const judge = (k) => { for (let i = 0; i < k; i++) { const lift = m.k.rows[m.k.i].key === "lift" && m.k.phase === "do", v0 = m.lift, ax = shmLiftAxis(m), S = L.state; const pulled = lift && S.touching && (S.ctrlBank * ax.ux - S.ctrlPitch * ax.uy) >= K.deadzone; H.tick(); look(); row.frames++; const dv = m.lift - v0; row.maxStep = Math.max(row.maxStep, dv); if ((dv > 1e-9 && !pulled) || dv > SB.lift.creep / 60 + 1e-9) row.bad++; } };
          judge(Math.round(60 * (SB.capture.closeT + SB.capture.pay + 0.5)));
          row.liftAtTurn = +m.lift.toFixed(4); row.step = m.step;
          // now his finger pulls up the lift's line, from where it is, re-aimed each frame at the line as drawn
          const f0 = H.f(); let x = f0.x, y = f0.y; for (let i = 0; i < 90; i++) { const ax = shmLiftAxis(m); x = cl(x + ax.ux * 3, 2, innerWidth - 2); y = cl(y + ax.uy * 3, 2, innerHeight - 2); H.move(x, y); judge(1); }
          judge(60 * 3); row.lift = +m.lift.toFixed(3); H.up(); H.tick(2);
          row.maxJump = Math.round(row.maxJump); row.maxStep = +row.maxStep.toFixed(5);
          out.across.push(row);
          // (b) lift -> antennas: pulled up to the top and held, still, through the payoff into the antennas; then lifted --
          // the old finger's lift is no tap (nothing sprung); the camera's turn never jumps the satellite; a fresh tap springs one
          H.toOrbit({ chase }); shmSatStage(5, 0); H.tick(330);
          const m2 = sh.m, t = H.targets()[0], ax0 = shmLiftAxis(m2); H.down(t.x, t.y); H.move(cl(t.x + ax0.ux * RG * 0.6, 2, innerWidth - 2), cl(t.y + ax0.uy * RG * 0.6, 2, innerHeight - 2));
          const row2 = { chase, from: "lift", maxJump: 0, frames: 0 }; prev = null;
          const look2 = () => { H.pose(); const p = H.px(B.sats[0].position); if (prev) row2.maxJump = Math.max(row2.maxJump, Math.hypot(p.x - prev.x, p.y - prev.y)); prev = p; };
          for (let f = 0; f < 60 * 60 && m2.lift < 1; f++) { H.tick(); look2(); }
          for (let f = 0; f < 60 * (SB.lift.pay + 3); f++) { H.tick(); look2(); row2.frames++; }
          row2.step = m2.step; H.up(); H.tick(30); row2.antAfterLift = m2.ant.filter(Boolean).length;
          const t6 = H.targets().find(q => !q.off); if (t6) { H.down(t6.x, t6.y); H.tick(2); H.up(); H.tick(30); }
          row2.antAfterTap = m2.ant.filter(Boolean).length; row2.maxJump = Math.round(row2.maxJump);
          mk.noLadder = false;
          out.across.push(row2);
        }
        if (w !== 390) for (const chase of [false, true]) {
          // (v239 r5, the law-reviewer) (e) reach into capture: the finger that took the hand home at a full drag stays down,
          // still, through the clank into the sight -- the knob never jumps (at most its rate a frame) and never runs away
          // on that old finger (it moves only once the finger moves again); (f) wings into release: the finger that pulled
          // the last wing out stays down, still, into the release -- nothing opens on it
          H.toOrbit({ chase }); shmSatStage(3, 0); H.tick(330); mk.noLadder = true;
          const m = sh.m, lx = innerWidth / 2, ly = innerHeight / 2; H.down(lx, ly);
          for (let f = 0; f < 60 * 30 && !m.snapped; f++) { const a = H.px(shmShipW(m.tip, new V())), b = H.targets()[0]; if (b) { const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1; H.move(lx + dx / d * span * TUNE.dragRangeX, ly + dy / d * span * TUNE.dragRangeY); } H.tick(); }
          const e = { chase, from: "reach", snapped: m.snapped, jump: 0, ran: 0, frames: 0 };
          let mk0 = null;
          for (let f = 0; f < 60 * (SB.reach.pay + 3); f++) { H.tick(); if (m.step === "capture") { const q = [m.mark[0], m.mark[1]]; if (mk0) e.jump = Math.max(e.jump, Math.hypot(q[0] - mk0[0], q[1] - mk0[1])); else e.at = q.slice(); mk0 = q; e.frames++; } }
          if (e.at) e.ran = +Math.hypot(m.mark[0] - e.at[0], m.mark[1] - e.at[1]).toFixed(4);
          e.jump = +e.jump.toFixed(4); e.step = m.step; e.rateF = +(SB.capture.rate / 60).toFixed(4); H.up(); H.tick(2);
          out.carry.push(e);
          H.toOrbit({ chase }); shmSatStage(7, 0); H.tick(330);
          const m7 = sh.m, np = shmSatPartsOf(m7).wings.length; let tl = null;
          for (let j = 0; j < np; j++) { H.until(() => !!H.targets().find(q => !q.off), 5); const jj = shmWingCur(m7), t = H.targets().find(q => !q.off); H.down(t.x, t.y);
            for (let f = 0; f < 60 * 30 && m7.wing[jj] < 1; f++) { const a = shmWingAxis(m7, jj); tl = { x: cl(t.x + a.ux * RG * 0.6, 2, innerWidth - 2), y: cl(t.y + a.uy * RG * 0.6, 2, innerHeight - 2) }; H.move(tl.x, tl.y); H.tick(); }
            if (j + 1 < np) H.up(); }
          const g = { chase, from: "wings", open: 0, frames: 0 };
          for (let f = 0; f < 60 * (SB.wings.pay + 3); f++) { H.tick(); if (m7.step === "release") { g.frames++; g.open = Math.max(g.open, m7.open); } }
          g.step = m7.step; g.open = +g.open.toFixed(4); H.up(); H.tick(2);
          out.carry.push(g);
          // (g) the top rung (t4) on a part pulled half way: the help carries it on from where he left it -- never back,
          // never a jump -- and the step is done
          for (const n of [5, 7]) {
            H.toOrbit({ chase }); shmSatStage(n, 0); H.tick(330);
            const mm = sh.m, val = () => n === 5 ? mm.lift : mm.wing[shmWingCur(mm)], ax = () => n === 5 ? shmLiftAxis(mm) : shmWingAxis(mm, shmWingCur(mm));
            const t = H.targets().find(q => !q.off); H.down(t.x, t.y);
            for (let f = 0; f < 60 * 10 && val() < 0.5; f++) { const a = ax(); H.move(cl(t.x + a.ux * RG * 0.6, 2, innerWidth - 2), cl(t.y + a.uy * RG * 0.6, 2, innerHeight - 2)); H.tick(); }
            H.up(); H.tick(2); mk.noLadder = false;
            const hp = { chase, n, from: +val().toFixed(3), back: 0, jump: 0 }; const j0 = n === 5 ? 0 : shmWingCur(mm); const v0 = () => n === 5 ? mm.lift : mm.wing[j0];
            let pv = v0();
            for (let f = 0; f < 60 * (K.ladder.t4 + 15) && mm.k.i === n - 1 && mm.k.phase === "do"; f++) { H.tick(); const v = v0(); hp.back = Math.max(hp.back, pv - v); hp.jump = Math.max(hp.jump, v - pv); pv = v; }
            hp.lvl = mm.k.lvl; hp.assisted = +(mm.k.assisted[n - 1] || 0).toFixed(2); hp.v = +v0().toFixed(3); hp.done = mm.k.done[n - 1]; hp.back = +hp.back.toFixed(4); hp.jump = +hp.jump.toFixed(4);
            mk.noLadder = true; out.help.push(hp);
          }
          // (h) the drum, a skirt half pulled part way, the finger lifted, the VIEW changed: the half keeps what it has, its
          // target and track drawn inside the picture in the new view, and a pull from there finishes it
          H.toOrbit({ chase }); shmSatStage(7, 2); H.tick(330);
          { const md = sh.m, jj = shmWingCur(md), t = H.targets().find(q => !q.off); H.down(t.x, t.y);
            for (let f = 0; f < 60 * 10 && md.wing[jj] < 0.4; f++) { const a = shmWingAxis(md, jj); H.move(cl(t.x + a.ux * RG * 0.6, 2, innerWidth - 2), cl(t.y + a.uy * RG * 0.6, 2, innerHeight - 2)); H.tick(); }
            H.up(); H.tick(2); const had = md.wing[jj];
            H.press(el.viewBtn); H.tick(60);
            const vr = { chase, to: !!L.state.viewChase, kept: +(md.wing[jj] - had).toFixed(4), had: +had.toFixed(3) };
            const t2 = H.targets().find(q => !q.off), R = shmRectPx(false), T = mk.cue && mk.cue.track;
            vr.tgtIn = !!t2 && t2.x >= R.x0 && t2.x <= R.x1 && t2.y >= R.y0 && t2.y <= R.y1;
            vr.trkIn = !!T && [[T.x0, T.y0], [T.x1, T.y1]].every(([x, y]) => x >= R.x0 && x <= R.x1 && y >= R.y0 && y <= R.y1);
            if (t2) { H.down(t2.x, t2.y); for (let f = 0; f < 60 * 10 && md.wing[jj] < 1; f++) { const a = shmWingAxis(md, jj); H.move(cl(t2.x + a.ux * RG * 0.6, 2, innerWidth - 2), cl(t2.y + a.uy * RG * 0.6, 2, innerHeight - 2)); H.tick(); } H.up(); H.tick(2); }
            vr.done = md.wing[jj] >= 1; out.view.push(vr); }
          mk.noLadder = false;
        }
        for (const chase of [false, true]) {
          // (c) half a drag at the sight: the knob carried home at half the drag's range, re-aimed at the socket each frame
          H.toOrbit({ chase }); shmSatStage(4, 1); H.tick(330); mk.noLadder = true;
          const m = sh.m, c = H.centre(), T0 = m.T; H.down(c.x, c.y);
          for (let f = 0; f < 60 * 60 && !m.captured; f++) { const dx = -m.mark[0], dy = m.mark[1], d = Math.hypot(dx, dy) || 1; H.move(c.x + dx / d * span * TUNE.dragRangeX * 0.5, c.y + dy / d * span * TUNE.dragRangeY * 0.5); H.tick(); }
          out.half.push({ chase, captured: m.captured, t: +(m.T - T0).toFixed(2), stick: +Math.hypot(L.state.ctrlBank, L.state.ctrlPitch).toFixed(2) });
          H.up(); H.tick(2); mk.noLadder = false;
          // (d) the slide begun with the finger ON the bullseye, against one begun in the middle of the picture: the same
          // drag (toward the ring on the screen) brings the ship in, in the same time
          const rows = {};
          for (const from of ["middle", "bullseye"]) {
            H.toOrbit({ chase }); shmSatStage(9, 0); H.tick(330);
            const m9 = sh.m, ring = H.px(shmWorld(new V(0, SB.bay[0][1], SB.back.fore), new V())), ship = H.px(shmShipW(new V(0, SB.bay[0][1], 0), new V()));
            const at = from === "middle" ? H.centre() : { x: mk.cue.dest.x, y: mk.cue.dest.y }, dx = ring.x - ship.x, dy = ring.y - ship.y, d = Math.hypot(dx, dy) || 1;
            const T0 = m9.T; H.down(at.x, at.y); H.move(cl(at.x + dx / d * span * 0.3, 2, innerWidth - 2), cl(at.y + dy / d * span * 0.3, 2, innerHeight - 2));
            const tIn = H.until(() => m9.inRing, 30); H.up(); H.tick(2);
            rows[from] = { inRing: m9.inRing, t: +tIn.toFixed(3), at: { x: Math.round(at.x), y: Math.round(at.y) } };
          }
          out.bull.push({ chase, rows });
        }
        return out;
      }, [w, h]));
    }
    console.log("SAT27\n" + res.map(r => "  " + JSON.stringify(r)).join("\n"));
    const across = res.flatMap(r => r.across.map(a => Object.assign({ vp: r.vp }, a)));
    check("shuttle sat SAT27 (v239 r3, item 13): a finger held ACROSS a step change while the camera turns, on wide screens, both views -- capture into the lift: the lift moves only on a frame the finger is pulled along its line as drawn that frame (the mapping re-measured), never more than its creep a frame, and pulled on it is lifted; lift into the antennas: the old finger's lift springs nothing, a fresh tap does; the satellite never jumps on the screen through the camera's turn (under 16 px a frame)",
      across.length === 8 && across.every(a => a.from === "capture" ? a.captured && a.bad === 0 && a.lift > a.liftAtTurn && a.maxJump < 16 : a.step === "antennas" && a.antAfterLift === 0 && a.antAfterTap === 1 && a.maxJump < 16), JSON.stringify(across));
    check("shuttle sat SAT27 (v239 r3, item 13): half a drag at the sight (the stick at half its range, re-aimed at the socket) brings the knob home -- both views, three screens (its time printed)",
      res.every(r => r.half.length === 2 && r.half.every(o => o.captured)), JSON.stringify(res.map(r => ({ vp: r.vp, half: r.half }))));
    const carry = res.flatMap(r => r.carry.map(a => Object.assign({ vp: r.vp }, a)));
    check("shuttle sat SAT27 (v239 r5, the law-reviewer): a finger held ACROSS two more changes, wide screens, both views -- reach into capture: the knob never jumps (at most its rate a frame) and does not run away on the old, still finger (moves under 0.01 in all); the last wing into the release: nothing opens on the old finger",
      carry.length === 8 && carry.every(a => a.from === "reach" ? a.snapped && a.step === "capture" && a.frames > 0 && a.jump <= a.rateF + 1e-6 && a.ran < 0.01 : a.step === "release" && a.frames > 0 && a.open === 0), JSON.stringify(carry));
    const help = res.flatMap(r => r.help.map(a => Object.assign({ vp: r.vp }, a)));
    check("shuttle sat SAT27 (v239 r5, the law-reviewer): the help's top rung (t4) on a lift and a wing he pulled half way -- it carries the part on from where he left it, never back, and the step is done -- wide screens, both views",
      help.length === 8 && help.every(a => a.from >= 0.45 && a.from < 1 && a.back === 0 && a.done && a.assisted > 0), JSON.stringify(help));
    const view = res.flatMap(r => r.view.map(a => Object.assign({ vp: r.vp }, a)));
    check("shuttle sat SAT27 (v239 r5, the law-reviewer): the drum's skirt half pulled part way, then the view changed -- the half keeps what it had, its target and its track inside the picture in the new view, and a pull from there finishes it -- wide screens, from either view",
      view.length === 4 && view.every(a => a.to !== a.chase && a.kept === 0 && a.had > 0.3 && a.tgtIn && a.trkIn && a.done), JSON.stringify(view));
    check("shuttle sat SAT27 (v239 r3, the critic): the slide begun with his finger ON the bullseye works as well as one begun anywhere else -- the same drag brings the ship into the ring, in the same time (within 2 frames) -- both views, three screens",
      res.every(r => r.bull.length === 2 && r.bull.every(b => b.rows.middle.inRing && b.rows.bullseye.inRing && Math.abs(b.rows.middle.t - b.rows.bullseye.t) <= 2 / 60 + 1e-6)), JSON.stringify(res.map(r => ({ vp: r.vp, bull: r.bull }))));
  });

  // ---- SAT31 (v240, QUEUE note a). the second wing's ring and track start clear of the dimmed neighbours ---------------
  await sec("SAT31", async () => {
    const res = [];
    for (const [w, h] of VP4) {
      await resize(page, w, h);
      res.push(await page.evaluate(([w, h]) => {
        const H = window.__satH, B = shm.built.satellite, W = TUNE.shuttle.mission.sat.wings, out = [];
        // (each other satellite's drawn box on the screen, from its mesh; the ring's middle inside it by half a radius)
        const boxes = (sel) => B.sats.map((o, i) => i === sel || !H.drawn(o) ? null : H.boxPx(H.outlineObb(o))).filter(Boolean);
        const over = (t, bx, pad) => bx.some(b => t.x >= b.x0 - pad && t.x <= b.x0 + b.w + pad && t.y >= b.y0 - pad && t.y <= b.y0 + b.h + pad);
        const keep = W.clearMax, VW = TUNE.shuttle.mission.sat.cam.views.wings, keepE = VW.elev.slice();
        for (const planted of [false, true]) for (const chase of [false, true]) for (const sel of [0, 1]) {
          // (planted: v239's framing -- the wings seen 60 deg down on a tall screen -- with the clearing taken away, the start
          // back at `ringAt` whatever is under it)
          if (planted) { W.clearMax = W.ringAt; VW.elev = [60, 45]; }
          try {
            H.toOrbit({ chase }); shmSatStage(7, sel); H.tick(330); mk.noLadder = true;
            const m = sh.m, row = m.k.rows[m.k.i]; m.wing[0] = 1; m.wingLit[0] = 1; H.tick(120);
            const ts = row.targets(m).filter(t => !t.off), t = ts[0];
            out.push({ planted, chase, sel, j: shmWingCur(m), t: t ? { x: Math.round(t.x), y: Math.round(t.y) } : null, over: t ? over(t, boxes(sel), mkHitR() / 2 - 2) : null });
          } finally { W.clearMax = keep; VW.elev = keepE.slice(); mk.noLadder = false; }
        }
        return { vp: w + "x" + h, out };
      }, [w, h]));
    }
    await resize(page, 1024, 768);
    console.log("SAT31 " + JSON.stringify(res));
    const rows = res.flatMap(r => r.out.map(o => Object.assign({ vp: r.vp }, o)));
    check("shuttle sat SAT31 (v240, QUEUE note a): the second wing's ring (where its track starts) is clear of every other satellite's drawn box -- the gold and the dish, four screens, both views; with v239's framing and the clearing taken away a start over a neighbour IS found",
      rows.filter(o => !o.planted).every(o => o.j === 1 && o.t && o.over === false) && rows.some(o => o.planted && o.over === true), JSON.stringify(rows));
  });


  // ---- SAT32 (v240 r2, the critic). the satellite drawn over its flame through the firing and the climb -------------------
  // (judged by the renderer's own order: a flame part over the satellite's middle, nearer the eye (or not depth-tested), and
  // drawn AFTER it -- opaque before transparent, then by renderOrder -- hides it)
  await sec("SAT32", async () => {
    const rows = [];
    for (const [w, h] of [[390, 844], [844, 390], [1024, 768], [820, 1180]]) {
      await resize(page, w, h);
      rows.push(await page.evaluate((vp) => {
        const L = window.__lp, H = window.__satH, B = shm.built.satellite, SB = TUNE.shuttle.mission.sat, V = THREE.Vector3;
        const key = (o) => [o.material && o.material.transparent ? 1 : 0, o.renderOrder || 0];
        const after = (a, b) => { const x = key(a), y = key(b); return x[0] !== y[0] ? x[0] > y[0] : x[1] > y[1]; };
        const eye = () => L.camera.getWorldPosition(new V());
        const run = (plant) => { const res = [];
          for (const sel of [0, 1, 2]) for (const chase of [false, true]) {
            H.toOrbit({ chase }); shmSatStage(10, sel); H.tick(30); H.until(() => H.targets().some(t => !t.off), 10);
            const t = H.targets().find(q => !q.off); if (!t) { res.push({ sel, chase, n: 0, hid: 0, none: true }); continue; }
            H.down(t.x, t.y); H.until(() => sh.m.fired, 12); H.up();
            let n = 0, hid = 0, first = null;
            for (let f = 0; f < 60 * 8 && sh.m.climbT < SB.booster.climbT; f++) {
              H.tick(1); H.pose(); if (plant) plant(); if (!(sh.m.climbT >= 0)) continue;   // (the plant after the pose: the pose sets the order each frame)
              const S = B.sats[sel]; if (!S.visible) continue;
              const sm = []; S.traverse(o => { if (o.isMesh && H.drawn(o)) sm.push(o); }); if (!sm.length) continue;
              const c = new V(); new THREE.Box3().setFromObject(S).getCenter(c); const q = H.px(c); if (q.off) continue; n++;
              const dS = c.distanceTo(eye());
              let over = null;
              for (const o of [B.flame, ...B.flameCone.children]) {
                if (!o.visible || (o.parent && o.parent !== L.scene && o.parent.visible === false)) continue;
                const oc = o.getWorldPosition(new V()); let cover = false;
                if (o.isSprite) { const p = H.px(oc), e = H.px(oc.clone().add(new V().setFromMatrixColumn(L.camera.matrixWorld, 0).multiplyScalar(o.scale.x * 0.35))); cover = !p.off && Math.hypot(q.x - p.x, q.y - p.y) < Math.hypot(e.x - p.x, e.y - p.y); }
                else { const b = H.boxPx(H.outlineObb(o)); cover = q.x >= b.x0 && q.x <= b.x1 && q.y >= b.y0 && q.y <= b.y1; new THREE.Box3().setFromObject(o).getCenter(oc); }
                if (!cover) continue;
                const nearer = o.material.depthTest === false || oc.distanceTo(eye()) < dS;
                if (nearer && sm.some(x => after(o, x))) { over = o.isSprite ? "glow" : "cone"; break; }
              }
              if (over) { hid++; if (!first) first = { f, over, climbT: +sh.m.climbT.toFixed(2) }; }
            }
            res.push({ sel, chase, n, hid, first });
          }
          return res; };
        const res = run(null);
        // planted: the satellite put back among the opaque (drawn BEFORE its flame, as it was) -- found
        const plant = () => { for (const g of B.sats) g.traverse(o => { if (o.isMesh) { o.renderOrder = 0; o.material.transparent = false; } }); };
        const pl = run(plant); H.toOrbit({ chase: true });
        return { vp, res, planted: pl.reduce((a, r) => a + r.hid, 0) };
      }, w + "x" + h));
    }
    await resize(page, 1024, 768);
    console.log("SAT32 " + JSON.stringify(rows));
    check("shuttle sat SAT32 (v240 r2, the critic): through the firing and the whole climb, the satellite's body is drawn over its flame (no glow or cone over its middle drawn after it) -- gold, dish and drum, four screens, seat and chase; the satellite put back under its flame IS found",
      rows.length === 4 && rows.every(r => r.res.length === 6 && r.res.every(o => o.n >= 60 && o.hid === 0) && r.planted > 0), JSON.stringify(rows));
  });

  check("shuttle sat: no page errors (models " + landed + ")", errors.length === 0, JSON.stringify(errors.slice(0, 5)));
  await page.close();
};
module.exports.satInstall = satInstall;
module.exports.satSetup = satSetup;
