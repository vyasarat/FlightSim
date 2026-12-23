"use strict";
// THE SHUTTLE'S SECOND ACT, REBUILT (v240): DOCK AND UNLOAD AT THE STATION -- twelve steps on the mission kit, replacing
// v237's dock under the same key and card (this module REWRITTEN: v237's DK rows kept, re-pointed or retired, below).
// Checked the way he plays it -- by REAL touches on the glass (the satellite's player, shuttle_sat_checks.js satInstall),
// the iPad both ways (1024x768, 820x1180; the phones cut 2026-12-12), the seat's window and the chase view, spawned as his card spawns him.
//   DA1  whole plays by a competent child: the twelve steps in order, one payoff, none by the help, no bang, the house up
//        and steady, each payoff's sound once
//   DA2  the four times (fastest, competent, slow, hands-off; hands-off EXACTLY the kit's sum); every passive interval
//        under `passiveCapS`, every hold, held pull and capped drag in `briskS`
//   DA3  per gesture: a hold creeps and stops on release (2, 7, 12); a drag-along moves only while pulled and its path
//        does not move (1, 5, 8); a lifted drag-to leaves the thing where it is (3, 10)
//   DA4  nothing times out: every step stalled five minutes with the ladder off -- unchanged
//   DA5  the house at all twelve steps, mid-roll, mid-carry, mid-loop, both views: home that frame, the kit gone, the
//        drawn pose eased to zero (never a jump), the station gone once out of the picture; the next flight at step 1; a
//        bang mid-act leaves nothing
//   DA6  (A2) the drawn pose: sh.P, sh.V and sh.Q a mission-off flight's, frame for frame, through a whole play
//   DA7  (A1) the camera never moves under his finger (its pose relative to him exactly unchanged on every frame a finger
//        is down), every step, both views; each step's framing holds what the step moves
//   DA8  (A3) the backflip: the roll only while no finger is down; a patch's ring only once the roll has stopped there; 10 s
//        untapped (ladder off) and 10 s held -- the roll unchanged
//   DA9  (A4) cross-on-cross: the start the next of the set each flight; the snap; snapped through a wobbling finger;
//        creep only while down and snapped; a lift keeps the snap; green exactly when it creeps; the hold within briskS
//   DA10 (A5) the bags: carried, only its own shape lit; let go off its shape it stays (no sound); on it, it pops in
//   DA11 (A9, DK8 re-pointed) nothing of his ship ever inside the station: every start, the park, the arc, the backflip,
//        the module's carry, the loop, the houses; a planted pose IS found
//   DA12 (A9, DK13 re-pointed) the streams: nothing from the page's, rnd(), shRnd; the build on its own stream (the
//        satellite's spots unmoved); the counters seen to count
//   DA13 (A9, Q-44 j) the world below not drawn in orbit under the act's camera: the toy track out of the picture, the
//        draw calls printed; a world mesh planted in the picture IS found
//   DA14 (A9, DK16 re-pointed) noisy fingers on six seeds: complete, no bang
//   DA15 (A9) the view button pressed mid-drag at steps 1, 3, 5, 6, 8, 10, 11: nothing jumps, the act goes on
//   DA16 (A9, DK11 re-pointed) nothing accumulates over three acts, a satellite act, a dock
//   DA17 zero text through every step (a planted word found)
//   DA18 (A10) the floors, each part on its own mesh (the ship's cross, the hatch wheel, each bag, the module, each patch,
//        each hook); each payoff in the clear picture and unoccluded at its frame
//   DA19 (A10) the hatch's curved track inside the picture, both ends and its whole length; the ghost follows the curve
//   DA20 (A13) a stored lp.mission "dock" flies THIS act; the card twice, then the other, then after a reload (DK10)
//   DA21 the touch law: every target's ring in the picture, clear of the buttons, the strip and the sight, over its floor
//   DA22 the drag's way by the screen: the park, the cross, the module move the way the finger moves
//   DA23 (note d) a jittering finger carried into a drag-to step is not its drag until it moves past the deadzone
//   DA24 (R1's coverage) from the seat outside the act's window: nothing of his body over the dash line; planted found
//   DA25 (v240 r2, A4) every hold, held pull and capped drag timed BY TOUCHES from his first touch to its latch, in briskS
//   DA26 (v240 r2) step 1: the station and its path's far end inside the picture he can see from its first frame
//   DA27 (v240 r2) step 6: a handle ring on his cross; snapped, his cross sits on the station's within 3 px
//   DA28 (v240 r2) step 7: no closed hook under the hold ring once the hold has begun, at six and at all twelve
//   DA30 (v240 r3) the shapes on the rack AS DRAWN (pixels read back); a bag released sits in its silhouette, clear of the hull
//   DA31 (v240 r3) step 10: the berth's whole ring and the module unoccluded, in the picture
//   DA32 (v240 r3) the act's camera never inside the station or his ship, any step, the iPad both ways; r2's [55,-100] found
//   DA33 (v240 r3) a finger carried over a step's end: the station in the picture while held, targets within passiveCapS
//   DA34 (v240 r3, the parent's fade) the station's core, arms and panels whole again after step 10, the house, a bang
//   DA29 (v240 r2) step 10: the berth's ring over the module's floor, a colour apart from the docking ring's; the ghost
//        hand never covers the path (the path at least twice the hand)
//   DK6  (re-pointed) the rocket's own station never drawn with this one; put back after
//   DK14 (re-pointed) the seat's window: what he needs above the dash in every step; the house pulsing after
//   DK15 (kept) Tower Bridge shutting is heard only near London
//   DK17 (re-pointed) the way home whole after a completed act, a skipped one, and the next flight
// RETIRED with v237's act (its hoop, its slide, its join are gone): DK1 (its hands-off bound -- DA2), DK2 (the slide by the
// hoop -- DA6/DA22), DK3 (a drag held into the hoop -- DA9), DK4 (green inside the hoop -- DA9), DK5 (its framing -- DA7/
// DA18), DK7 (its house at six steps -- DA5), DK9 (the lift outside the hoop -- no hoop), DKT (-- DA17), DK18 (a drag after
// the join -- DA6/DA7: his drag never turns the ship to the end).
const { satInstall, satSetup } = require("./shuttle_sat_checks.js");
const { fastSkip } = require("./harness_tiers.js");
const { shmInstall } = require("./shuttle_mission_checks.js");

function daInstall() {
  const L = window.__lp, H = window.__satH;
  if (window.__daH) return;
  const V = THREE.Vector3;
  const K = () => TUNE.shuttle.mission.dock;
  // (the satellite's lift and finger know only the satellite player's own touches: a finger the dock's player put down
  // is lifted, and read, too)
  const up0 = H.up, f0 = H.f;
  H.up = () => { up0(); if (H._down) H.apply({ a: "up" }); };
  H.f = () => H._down && H._F ? { x: H._F.x, y: H._F.y } : f0();
  const A = window.__daH = {
    toOrbit(o) { o = o || {}; return H.toOrbit({ chase: !!o.chase, key: "dock", off: o.off }); },
    stage(n) { return shmDockStage(n); },
    key() { const m = sh.m; return m && m.k && !m.k.fin ? m.k.rows[m.k.i].key : m && m.k && m.k.fin ? "done" : null; },
    // the act's progress, step by step (for "unchanged" and "never back")
    sem() {
      const m = sh.m; if (!m || !m.k) return null;
      return { i: m.k.fin ? 12 : m.k.i, ph: m.k.phase, app: +m.app.toFixed(4), lock: +m.lock.toFixed(4), park: [+m.pLat.toFixed(3), +m.pFore.toFixed(3), m.parked], roll: +m.roll.toFixed(3), stop: m.stop,
               photo: m.photo.map(Number).join(""), arc: +m.arc.toFixed(4), mark: m.mark.map(v => +v.toFixed(4)), snapped: m.snapped, creep: +m.creep.toFixed(4), hooks: +m.hooks.toFixed(4),
               hatch: +m.hatch.toFixed(4), rung: m.rung, tip: m.tip.toArray().map(v => +v.toFixed(3)), berthed: m.berthed, bags: m.bagP.map(p => p.toArray().map(v => +v.toFixed(3)).join(",")).join(";"), bagIn: m.bagIn.map(Number).join(""), und: +m.und.toFixed(4) };
    },
    // the step's own progress as one number (for "creeps only while ...")
    prog() { const m = sh.m, k = A.key(); return { approach: m.app, lock: m.lock, park: m.pFore, flip: m.roll, arc: m.arc, cross: m.creep, hooks: m.hooks, hatch: m.hatch, bell: +m.rung, module: m.tip.length(), bags: m.bagIn.filter(Boolean).length, undock: m.und }[k]; },
    px(w) { return H.px(w); },
    // ---- THE PLAYER (a generator: one yield a frame, each yield that frame's touch -- the satellite's conventions)
    *stepGen(o, rec) {
      o = Object.assign({ speed: 8, look: 0, waitGhost: false, maxT: 150, noise: null, wob: 10, liftP: 0.01, pull: 0.6 }, o || {});
      const m = sh.m, k = m.k, i0 = k.i, key = k.rows[i0].key, N = o.noise;
      const D = (x, y) => { H._F = { x, y }; return { a: "down", x, y }; }, Mv = (x, y) => { H._F = { x, y }; return { a: "move", x, y }; }, U = () => ({ a: "up" });
      const left = () => !k.fin && k.i === i0 && k.phase === "do" && sh.m === m && m.step !== "home";
      const jit = (s) => N ? (N() * 2 - 1) * o.wob * (s || 1) : 0;
      const lifts = () => !!N && N() < o.liftP;
      const over = () => k.stepT[i0] >= o.maxT;
      const clampX = (x) => Math.max(4, Math.min(innerWidth - 4, x)), clampY = (y) => Math.max(4, Math.min(innerHeight - 4, y));
      while (left() && !over() && (k.stepT[i0] < o.look || (o.waitGhost && k.lvl < 3))) yield null;
      const span = Math.min(innerWidth, innerHeight), want = span * Math.min(TUNE.dragRangeX, TUNE.dragRangeY) * o.pull;
      while (left() && !over()) {
        const ts = H.targets();
        if (key === "lock" || key === "hooks" || key === "undock") {
          const c = H.centre(); yield D(c.x + jit(), c.y + jit()); rec.touches++;
          while (left() && !over()) { yield N ? Mv(c.x + jit(), c.y + jit()) : null; if (lifts()) { yield U(); yield null; yield D(c.x + jit(), c.y + jit()); rec.touches++; } }
          yield U();
        } else if (key === "flip" || key === "bell") {
          const tg = ts.find(p => !p.off); if (!tg) { yield null; continue; }
          const r = N ? mkHitR() * 0.6 * N() : 0, a = N ? N() * 6.283 : 0;
          yield D(tg.x + r * Math.cos(a), tg.y + r * Math.sin(a)); rec.touches++;
          yield null; yield U();
          for (let w = 0; w < 4; w++) yield null;
        } else if (key === "approach" || key === "arc") {
          // landed on the path's start, pulled along its way `pull` of the drag's range, re-aimed as the path turns, held
          const ax0 = shmDockPolyAxis(shmDockPolyPx(key === "approach" ? shmDockPathPts(m) : shmDockArcPts(m)));
          if (ax0.off) { yield null; continue; }
          const lx = clampX(ax0.x0 + jit(0.3)), ly = clampY(ax0.y0 + jit(0.3));
          yield D(lx, ly); rec.touches++;
          let d = 0;
          while (left() && !over()) {
            const ax = shmDockPolyAxis(shmDockPolyPx(key === "approach" ? shmDockPathPts(m) : shmDockArcPts(m)));
            d = Math.min(want, d + o.speed);
            yield ax.off ? null : Mv(clampX(lx + ax.ux * d + jit(0.3)), clampY(ly + ax.uy * d + jit(0.3)));
            if (lifts()) break;
          }
          yield U(); yield null;
        } else if (key === "hatch") {
          // round the wheel: landed on the track's start, his finger carried on round the whole track (and on round the
          // circle through its gap) at `speed` px a frame, until the wheel is turned
          const pp = shmDockPolyPx(shmDockHatchPts(m, 0)); if (!pp) { yield null; continue; }
          const P = pp.map(p => ({ x: p.x, y: p.y })); P.push({ x: P[0].x, y: P[0].y });
          const tot = mkPathLen(P); let d = 0, q = mkPathAt(P, 0);
          yield D(q.x + jit(0.3), q.y + jit(0.3)); rec.touches++;
          while (left() && !over()) { d = (d + o.speed) % tot; q = mkPathAt(P, d / tot); yield Mv(clampX(q.x + jit(0.3)), clampY(q.y + jit(0.3))); if (lifts()) break; }
          yield U(); yield null;
        } else if (key === "park" || key === "cross" || key === "module") {
          // a drag held toward where it must go, re-aimed as it goes (the stick, by the screen)
          const lx = innerWidth / 2 + jit(), ly = innerHeight / 2 + jit();
          yield D(lx, ly); rec.touches++;
          while (left() && !over()) {
            let from, to;
            if (key === "park") { from = H.px(shmShipW(shdPiv, new V())); to = H.px(shmActW(new V().copy(shdPiv).add(shdOffAct(shdBoxO, new V())), new V(), m)); }
            else if (key === "cross") { const S = mk.sight; if (S) { from = { x: S.cx + m.mark[0] * S.R, y: S.cy - m.mark[1] * S.R }; to = { x: S.cx, y: S.cy }; } }
            else { from = H.px(shmShipW(shmDockModRoute(m, m.modU, new V()), new V())); to = H.px(shmShipW(shmDockModRoute(m, Math.min(1, m.modU + 0.05), new V()), new V())); if (to.off || from.off) to = null; }   // (along the module's route, where it is)
            if (key === "cross" && m.snapped) { yield N ? Mv(H._F.x + jit(0.2), H._F.y + jit(0.2)) : null; continue; }
            if (!to || !from || (key === "park" && (m.snapT >= 0 || m.parked)) || (key === "module" && (m.modSnapT >= 0 || m.berthed))) { yield null; continue; }
            const dx = to.x - from.x, dy = to.y - from.y, dd = Math.hypot(dx, dy) || 1;
            const mag = Math.min(1, o.speed / 8) * (N ? 0.7 + 0.5 * N() : 1);
            yield Mv(lx + dx / dd * mag * span * TUNE.dragRangeX + jit(), ly + dy / dd * mag * span * TUNE.dragRangeY + jit());
            if (lifts()) { yield U(); yield null; yield null; break; }
          }
          yield U();
        } else if (key === "bags") {
          const i = shmDockBagNext(m); if (i < 0) { yield null; continue; }
          const b = ts[i]; if (!b || b.off) { yield null; continue; }
          let x = b.x + jit(0.3), y = b.y + jit(0.3);
          yield D(x, y); rec.touches++;
          for (let n = 0; left() && !over() && n < 60 * 20; n++) {
            const s = H.px(shmDockBagSeatW(m, i, new V())), dx = s.x - x, dy = s.y - y, dd = Math.hypot(dx, dy);
            if (dd < 6) break;
            const st = Math.min(o.speed, dd); x = clampX(x + dx / dd * st + jit(0.3)); y = clampY(y + dy / dd * st + jit(0.3));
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
      const m = sh.m; out.T0 = m.T; out.steps = []; out.sems = [];
      for (let s = 0; s < 12 && sh.m === m && !m.k.fin; s++) {
        if (o.upTo && m.k.i + 1 >= o.upTo) break;
        const i0 = m.k.i, rec = { key: m.k.rows[i0].key, touches: 0, strip: H.stripState() };
        yield* A.stepGen(o, rec);
        out.steps.push(rec); out.sems.push(A.sem());
        let w = 0; while (sh.m === m && !m.k.fin && m.k.i === i0 && w++ < 1800) yield null;
        if (!rec.ok) break;
      }
      if (!o.upTo) { let w = 0; while (sh.m === m && !m.k.fin && w++ < 1800) yield null; }
      out.T = +(m.T - out.T0).toFixed(2); out.fin = m.k.fin; out.log = m.k.log.slice();
    },
    play(o) { const out = {}; H.drive(A.playGen(o || {}, out)); return out; },
    // the drawn ship's vertices against the station's shapes (raw, the station's frame): how many inside, and where first
    prims() {
      const S = K().station, M = S.model, k = S.scale, coreY = shdCoreY, nodeY = shdNodeY;
      const p = [{ n: "tunnel", cyl: [S.tunnelR, S.portTube, S.tunnel] }, { n: "node", box: [0, nodeY, 0, S.node / 2, S.node / 2, S.node / 2] }, { n: "core", cyl: [M.coreR * k, coreY - M.coreLen * k / 2, coreY + M.coreLen * k / 2] }, { n: "port", tor: [S.portR, S.portTube] }];
      for (const sy of [-M.armY, M.armY]) { p.push({ n: "arm", box: [0, coreY + sy * k, 0, M.armLen * k / 2, M.armH * k / 2, M.armD * k / 2] }); for (const sx of [-M.panelX, M.panelX]) p.push({ n: "panel", box: [sx * k, coreY + sy * k, 0, M.panelW * k / 2, M.panelH * k / 2, M.panelD * k / 2] }); }
      return p;
    },
    inPrims(p, prims, tol) {
      tol = tol || 0;
      for (const q of prims) {
        if (q.cyl && p.y >= q.cyl[1] - tol && p.y <= q.cyl[2] + tol && Math.hypot(p.x, p.z) <= q.cyl[0] + tol) return q.n;
        if (q.tor && Math.hypot(Math.hypot(p.x, p.z) - q.tor[0], p.y) <= q.tor[1] + tol) return q.n;
        if (q.box && Math.abs(p.x - q.box[0]) <= q.box[3] + tol && Math.abs(p.y - q.box[1]) <= q.box[4] + tol && Math.abs(p.z - q.box[2]) <= q.box[5] + tol) return q.n;
      }
      return null;
    },
    // every vertex of the built hull inside the sweep's shapes (the sweep judges the shape drawn)
    covers() { const B = shm.built.dock, prims = A.prims(), v = new V(); let n = 0, out = 0; for (const g of [B.hull.geometry]) { const pa = g.attributes.position; for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i); n++; if (!A.inPrims(v, prims, 1e-3)) out++; } } return { n, out }; },   // (v240 r3: the full hull, as drawn outside step 10's fade)
    sweep(label) {
      const B = shm.built.dock; if (!B.station.visible) return { label, hits: 0, n: 0 };
      shPoseModel(L.vehicleModel, 0);
      const prims = A.prims(), q = new V(), drawn = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
      L.vehicleModel.updateMatrixWorld(true); B.station.updateMatrixWorld(true);
      const inv = new THREE.Matrix4().copy(B.station.matrixWorld).invert(), s = shScale();
      let hits = 0, what = null, n = 0;
      L.vehicleModel.traverse(o => {
        if (!o.isMesh || !drawn(o) || !o.geometry || o.material.blending === THREE.AdditiveBlending || /^shmDockPatch/.test(o.name)) return;
        const pa = o.geometry.attributes.position;
        for (let i = 0; i < pa.count; i += 1) { n++; q.fromBufferAttribute(pa, i).applyMatrix4(o.matrixWorld).applyMatrix4(inv); const w = A.inPrims(q, prims); if (w) { hits++; what = what || (o.name || "?") + ">" + w; } }
      });
      // (the module carried: the same against the station)
      if (B.module.visible && !sh.m.berthed) { B.module.updateMatrixWorld(true); const pa = B.module.geometry.attributes.position; for (let i = 0; i < pa.count; i++) { n++; q.fromBufferAttribute(pa, i).applyMatrix4(B.module.matrixWorld).applyMatrix4(inv); const w = A.inPrims(q, prims, -0.05); if (w) { hits++; what = what || "module>" + w; } } }
      return { label, hits, what, n, s };
    },
  };
}
async function daSetup(page) { await satSetup(page); await page.evaluate(shmInstall); await page.evaluate(daInstall); }

module.exports = async function shuttleDockChecks({ newPage, check, beat }) {
  beat = beat || (() => {});
  const resize = async (page, w, h) => { await page.setViewportSize({ width: w, height: h }); await page.evaluate(() => window.dispatchEvent(new Event("resize"))); };
  const { page, errors } = await newPage(1024, 768);
  await daSetup(page);
  await page.waitForFunction(() => { window.__lp.api.setVehicle("shuttle"); return modelState.shuttleOrbiter === "ready" && modelState.shuttleStack === "ready"; }, null, { timeout: 90000, polling: 250 }).catch(() => {});
  const ONLY = process.env.DK_ONLY ? process.env.DK_ONLY.split(",") : null;
  // (2026-12-12, the parent's two tiers) the groups the FAST tier (gate.js --run, HARNESS_TIER=fast) leaves to the nightly
  // run, each with why that is safe; it keeps DA1 (the act end to end), DA2, DA3, DA5-10, DA12, DA13, DA15-17, DA19, DA20,
  // DA22, DA23, DK6, DK14, DK15, DA25
  const FAST_SKIP = {
    DA4: "five stalled minutes a step (stuck) -- the engine has no fail transition; DA5's house is the way out at every step per change",
    DA11: "his ship and the module against the station's shapes, vertex by vertex -- a drawing check; DA1's plays dock without a bang per change",
    DA14: "the noisy finger on six seeds -- the parent: noisy runs are nightly",
    DA18: "each part's pixel floor and the payoffs unoccluded -- framing",
    DA21: "the touch law's ring placement on every step -- framing; DA1's real-touch plays hit every target per change",
    DK17: "the way home after a completed and a skipped act -- shuttle_home's hands-off flights land at every airport per change",
    DA24: "the seat outside the act's window at every step -- a drawing check",
    DA26: "step 1's station and path inside the picture -- framing",
    DA27: "the handle ring round his cross -- a cue's look",
    DA28: "no closed hook under the hold ring -- a cue's look",
    DA29: "the berth's ring size and colour -- a cue's look",
    DA30: "the rack's shapes as drawn, read back from the frame -- pixels",
    DA31: "step 10's faded station, ray by ray -- the parent's fade, a drawing check",
    DA32: "the camera never inside the station or the ship -- framing at every step's set framing",
    DA33: "a finger held over a step's end keeps the station in the picture -- framing",
    DA34: "the station whole before and after step 10's fade -- a drawing check",
  };
  const sec = async (label, fn) => {
    if (ONLY && !ONLY.includes(label)) return;
    if (FAST_SKIP[label] && fastSkip("shuttle_dock_checks", label, FAST_SKIP[label])) return;
    try { await fn(); } catch (e) { check(`shuttle dock ${label}: the section ran to its checks`, false, String(e && e.stack || e).slice(0, 500)); await page.evaluate(() => { window.__satH.up(); window.__lp.api.clearStick(); shm.off = false; mk.noLadder = false; window.__satH.shut(); }).catch(() => {}); }
    beat(label);
  };
  const VP4 = [[1024, 768], [820, 1180]];   // (2026-12-12, the parent: the phones cut; he plays on the iPad)
  const ORDER = "approach,lock,park,flip,arc,cross,hooks,hatch,bell,module,bags,undock,done";
  const TK = await page.evaluate(() => JSON.parse(JSON.stringify(TUNE.shuttle.mission.dock)));

  // ---- DA1. whole plays, the iPad both ways x both views ------------------------------------------------------------------
  await sec("DA1", async () => {
    const rows = [];
    for (const [w, h] of VP4) {
      await resize(page, w, h);
      for (const chase of [false, true]) rows.push(await page.evaluate(([chase, vp]) => {
        const L = window.__lp, A = window.__daH, S = L.state, f0 = Object.assign({}, L.flags);
        A.toOrbit({ chase }); const m = sh.m;
        const order = [], strips = []; let bangs = 0, nan = 0, houseOff = 0, calmOff = 0, was = false;
        const real = L.update;
        L.update = function (dt) { real.call(this, dt); if (S.exploding && !was) bangs++; was = S.exploding; const st = sh.m ? sh.m.step : "none"; if (order[order.length - 1] !== st) { order.push(st); strips.push(window.__satH.stripState()); }
          if (!Number.isFinite(S.x + S.y + S.z)) nan++; if (el.skipBtn.classList.contains("hidden") || el.skipBtn.dataset.target !== "house") houseOff++; if (sh.m === m && !m.given && m.step !== "home" && !el.skipBtn.hasAttribute("data-calm")) calmOff++; };
        let r; try { r = A.play({ look: 1, speed: 8 }); } finally { L.update = real; }
        const f1 = L.flags;
        return { vp, chase, fin: r.fin, T: r.T, order: order.join(), strips: strips.map(s => s && (s.curAt + ":" + s.done)).join(" "), steps: r.steps.map(s => s.key + ":" + s.t + (s.assisted ? "!" : "")).join(" "),
                 sounds: Object.assign({}, m.sounds), payoffs: (f1.shmPayoffs || 0) - (f0.shmPayoffs || 0), mkSteps: (f1.mkSteps || 0) - (f0.mkSteps || 0), bangs, nan, houseOff, calmOff, assisted: r.steps.filter(s => s.assisted > 0).length };
      }, [chase, w + "x" + h]));
    }
    await resize(page, 1024, 768);
    console.log("DA1 PLAYS\n" + rows.map(r => "  " + JSON.stringify(r)).join("\n"));
    const STRIPS = "0:0 1:1 2:2 3:3 4:4 5:5 6:6 7:7 8:8 9:9 10:10 11:11 11:12";
    check("shuttle dock DA1: a competent child's whole play by real touches -- the iPad both ways (1024x768, 820x1180), from the seat and in chase: the twelve steps in order and done, none by the help, one payoff, the strip's current picture and its stars right at every step, no bang, nothing not-a-number, the house shown every frame and steady to the end",
      rows.length === 4 && rows.every(r => r.fin && r.order === ORDER && r.strips === STRIPS && r.assisted === 0 && r.payoffs === 1 && r.mkSteps === 12 && r.bangs === 0 && r.nan === 0 && r.houseOff === 0 && r.calmOff === 0),
      JSON.stringify(rows.map(r => ({ vp: r.vp, c: r.chase, fin: r.fin, order: r.order === ORDER || r.order, strips: r.strips === STRIPS || r.strips, a: r.assisted, p: r.payoffs, n: r.mkSteps, b: r.bangs, ho: r.houseOff, calm: r.calmOff, steps: r.steps }))));
    check("shuttle dock DA1: each payoff sounds once a play -- the lamps' chime, the lock's, the park's note, the three shutters and the photos' chime, the arc's beep, the contact's clunk, the hooks' clicks and clunk, the hatch's whoosh, the bell's ding, the module's clunk, the bags' three pops and chime, the loop's whoosh and the souvenir's shutter",
      rows.every(r => r.sounds.lock === 1 && r.sounds.gong === 1 && r.sounds.pop === 3 && r.sounds.shutter === 4 && r.sounds.clunk === 3 && r.sounds.whoosh === 2 && r.sounds.click === TK.hooks.n && r.sounds.beep === 2 && r.sounds.chime === 3),
      JSON.stringify(rows.map(r => r.sounds)));
  });

  // ---- DA2. the four times; the passive intervals; the brisk holds -------------------------------------------------
  await sec("DA2", async () => {
    await resize(page, 1024, 768);
    const t = await page.evaluate(() => {
      const L = window.__lp, A = window.__daH, H = window.__satH, K = TUNE.shuttle.mission.dock, r = { t3: TUNE.shuttle.mission.kit.ladder.t3 };
      A.toOrbit({ chase: true }); const fast = A.play({ look: 0, speed: 24 }); r.fastest = fast.T; r.fastestFin = fast.fin;
      A.toOrbit({ chase: true }); const comp = A.play({ look: 1.5, speed: 8 }); r.competent = comp.T; r.competentFin = comp.fin; r.steps = comp.steps.map(s => s.key + ":" + s.t);
      A.toOrbit({ chase: true }); const slow = A.play({ waitGhost: true, speed: 4 }); r.slow = slow.T; r.slowFin = slow.fin; r.slowAssisted = slow.steps.filter(s => s.assisted > 0).length;
      // (each step's own hands-off time printed beside its row's sum: the kit moves on the frame after, so a step may run a
      // few frames over its sum)
      // (v240 r2: and each step's wait for its camera before its targets are drawn -- passive, under passiveCapS)
      r.settle = {};
      A.toOrbit({ chase: true }); const m = sh.m, T0 = m.T; r.perStep = []; { let i0 = 0, t0 = m.T, tsT = -1; for (let f = 0; f < 60 * 1000 && !m.k.fin; f++) { L.update(1 / 60); if (tsT < 0 && m.k.i === i0 && m.k.phase === "do" && H.targets().some(t => !t.off)) { tsT = m.T - t0; r.settle["settle:" + m.k.rows[i0].key] = +tsT.toFixed(2); } if (m.k.i !== i0 || m.k.fin) { const row = m.k.rows[i0]; r.perStep.push([row.key, +(m.T - t0).toFixed(2), +(TUNE.shuttle.mission.kit.ladder.t4 + row.assistTime() + row.pay).toFixed(2)]); i0 = m.k.i; t0 = m.T; tsT = -1; } } }
      r.handsOff = +(m.T - T0).toFixed(3); r.handsFin = m.k.fin; r.sum = +shmDockHandsOff().toFixed(3);
      // the passive intervals (A8): every payoff, the roll between patches and after the third, the bell's arm reaching
      const F = K.flip, pas = { roll1: F.stops[0] / F.roll, roll2: (F.stops[1] - F.stops[0]) / F.roll, roll3: (F.stops[2] - F.stops[1]) / F.roll, grab: K.module.grabT, snapPark: K.park.snapT, snapMod: K.module.snapT };
      for (const row of shmDockRows) pas["pay:" + row.key] = row.pay;
      Object.assign(pas, r.settle);
      r.passive = pas; r.passiveMax = Math.max(...Object.values(pas)); r.cap = K.passiveCapS;
      // the holds and held pulls (from rest, at full pull): every rate's whole way, and each capped drag's whole way at full
      const tip0 = new THREE.Vector3().fromArray(K.module.bay).addScaledVector(new THREE.Vector3(0, 1, 0), K.module.grip);
      A.toOrbit({ chase: true }); shmDockStage(10); H.tick(2); const e = shmDockBerthTip(sh.m, new THREE.Vector3());
      const holds = { approach: 1 / K.approach.creep, lock: 1 / K.lock.rate, arc: 1 / K.arc.creep, cross: 1 / K.cross.creep, hooks: 1 / K.hooks.rate, hatch: 1 / K.hatch.creep, undock: 1 / K.undock.rate,
                      park: Math.hypot(K.at.box[0], K.at.box[2]) / K.park.rate, module: shmDockModRouteLen(sh.m) / K.module.rate };
      r.holds = holds; r.holdMax = Math.max(...Object.values(holds)); r.brisk = K.briskS;
      return r;
    });
    console.log("DA2 THE FOUR TIMES (1024x768, chase)\n  " + JSON.stringify(t));
    check(`shuttle dock DA2: the four times, printed -- fastest ${t.fastest} s, competent ${t.competent} s (looks 1.5 s a step, 8 px a frame), slow ${t.slow} s (waits for the ghost each step), hands-off ${t.handsOff} s; the fastest, competent and slow plays complete, and hands-off is the kit's sum (shmDockHandsOff ${t.sum} s) within five frames a step, each step's own within five frames of its row's sum`,
      t.fastestFin && t.competentFin && t.slowFin && t.handsFin && Math.abs(t.handsOff - t.sum) <= 12 * 5 / 60 + 1e-6 && t.perStep.length === 12 && t.perStep.every(p => Math.abs(p[1] - p[2]) <= 5 / 60 + 1e-6), JSON.stringify(t));
    check(`shuttle dock DA2 (A8): no passive interval over passiveCapS (${t.cap} s) -- every payoff, each roll between the patches, the arm's reach in the bell's payoff, each snap, each step's wait for its camera before its targets (worst ${t.passiveMax.toFixed(2)} s)`,
      t.passiveMax <= t.cap + 1e-9 && Object.keys(t.settle).length >= 8, JSON.stringify(t.passive));
    check(`shuttle dock DA2 (the parent's briskS): every hold, held pull and capped drag at full stretch done in at most briskS (${t.brisk} s) from rest (worst ${t.holdMax.toFixed(2)} s)`,
      t.holdMax <= t.brisk + 1e-9, JSON.stringify(t.holds));
  });

  // ---- DA3. per gesture -----------------------------------------------------------------------------------------
  await sec("DA3", async () => {
    await resize(page, 1024, 768);
    const r = await page.evaluate(() => {
      const L = window.__lp, A = window.__daH, H = window.__satH, out = [];
      for (const n of [1, 2, 5, 7, 8, 12, 3, 10]) {
        // (v240 r2, EDITED staging -- "in order to pass" by the retro's rule: the gesture begun once the step's camera has come,
        // as every other staged step now; 1 s in, the park's camera was still 55 m off and his short drag read as reaching the box)
        A.toOrbit({ chase: n % 2 === 0 }); if (n > 1) shmDockStage(n); H.tick(60); H.until(() => sh.m.camOff <= TUNE.shuttle.mission.dock.cam.settle, 8);
        mk.noLadder = true;
        const key = A.key(), p0 = A.prog();
        // a part of the gesture (the player's own, ~1 s), then the finger lifted
        const rec = { touches: 0 }, g = A.stepGen({ speed: 8, maxT: 1e9 }, rec); let f = 0;
        for (let v = g.next(); !v.done && f < 70; v = g.next(), f++) { H.apply(v.value); L.update(1 / 60); }
        H.up(); L.update(1 / 60);
        const wp = () => JSON.stringify(shmDockPathPts(sh.m).slice(0, 6).map(p => p.clone().sub(sh.P).toArray().map(v => +v.toFixed(3))));   // (in the world from him: after a lift the camera eases, moving its picture, not the path; his orbit moves sh.P)
        const p1 = A.prog(), s1 = JSON.stringify(A.sem()), path1 = n === 1 ? wp() : null;
        H.tick(120);
        const p2 = A.prog(), s2 = JSON.stringify(A.sem()), path2 = n === 1 ? wp() : null;
        out.push({ n, key, moved: +Math.abs(p1 - p0).toFixed(4), still: s1 === s2, path: path1 === path2, i: sh.m.k.i });
        mk.noLadder = false;
      }
      // the bags: let go off its shape it stays (no pop); within its shape's radius it pops in
      A.toOrbit({ chase: false }); shmDockStage(11); H.tick(90); H.until(() => H.targets().some(t => !t.off), 6);   /* (v240, EDITED staging: the targets wait for the step's camera) */
      const m = sh.m, b = H.targets()[0], pops0 = m.sounds.pop;
      // (dragged AWAY from its own shape, 60 px: let go there it is off its shape whichever way the shape lies)
      const s0 = H.px(shmStW(m, shmDockSlot(0, new THREE.Vector3()), new THREE.Vector3())), ox = b.x - s0.x, oy = b.y - s0.y, ol = Math.hypot(ox, oy) || 1;
      H.down(b.x, b.y); H.tick(2); for (let i = 1; i <= 20; i++) { H.move(b.x + ox / ol * i * 3, b.y + oy / ol * i * 3); H.tick(1); } H.up(); H.tick(30);
      const off = { stays: !m.bagIn[0] && !m.bagSnap[0], pops: m.sounds.pop - pops0, at: m.bagP[0].toArray().map(v => +v.toFixed(2)) };
      const s = H.px(shmDockBagSeatW(m, 0, new THREE.Vector3())), b2 = H.targets()[0];
      H.down(b2.x, b2.y); H.tick(2); for (let i = 1; i <= 20; i++) { H.move(b2.x + (s.x - b2.x) * i / 20, b2.y + (s.y - b2.y) * i / 20); H.tick(1); } H.up(); H.tick(40);
      const on = { inside: m.bagIn[0], pops: m.sounds.pop - pops0 };
      return { out, bags: { off, on } };
    });
    console.log("DA3 " + JSON.stringify(r));
    const by = (n) => r.out.find(o => o.n === n);
    check("shuttle dock DA3: a hold (the lock, the hooks, the undock) creeps while the finger is down and stops when it lifts -- 2 s on nothing more; a drag along (the approach, the arc, the hatch's turn) moves only while pulled and stops where it is (the approach's dotted path does not move after the lift); a drag to (the park, the module) leaves the thing where it is when the finger lifts",
      [1, 2, 5, 7, 8, 12, 3, 10].every(n => by(n) && by(n).moved > 0 && by(n).still) && by(1).path, JSON.stringify(r.out));
    check("shuttle dock DA3 (A5): a bag let go off its own shape stays where it was let go -- no pop, no sound, no return; let go on its shape it pops in (one pop)",
      r.bags.off.stays && r.bags.off.pops === 0 && r.bags.on.inside && r.bags.on.pops === 1, JSON.stringify(r.bags));
  });

  // ---- DA4. nothing times out ------------------------------------------------------------------------------------
  await sec("DA4", async () => {
    await resize(page, 1024, 768);
    const r = await page.evaluate(() => {
      const A = window.__daH, H = window.__satH, out = [];
      for (let n = 1; n <= 12; n++) {
        A.toOrbit({ chase: n % 2 === 0 }); if (n > 1) shmDockStage(n);
        mk.noLadder = true; H.tick(30);
        // (the flip: stalled at its first patch -- the roll stops there by itself)
        if (n === 4) H.until(() => shmDockAtPatch(sh.m) === 0, 10);
        const s0 = JSON.stringify(A.sem());
        H.tick(60 * 300);
        out.push({ n, same: JSON.stringify(A.sem()) === s0, lvl: sh.m.k.lvl, assisted: sh.m.k.assisted[n - 1] });
        mk.noLadder = false;
      }
      return { out, table: mkTransitions.slice() };
    });
    check("shuttle dock DA4: nothing expires -- each of the twelve steps, stalled five minutes hands-off with the ladder held off, is exactly as it was (the station's growth, the lock, the park, the roll at its patch, the arc, the cross, the hooks, the wheel, the bell, the module, the bags, the undock)",
      r.out.length === 12 && r.out.every(o => o.same && o.lvl === 0 && o.assisted === 0) && r.table.join() === "do->do,do->pay,pay->pay,pay->do(next),pay->fin", JSON.stringify(r));
  });

  // ---- DA5. the house at every step, mid-roll, mid-carry, mid-loop, both views; a bang ---------------------------------
  await sec("DA5", async () => {
    await resize(page, 820, 1180);
    const r = await page.evaluate(() => {
      const L = window.__lp, A = window.__daH, H = window.__satH, out = [];
      const cases = [];
      for (let n = 1; n <= 12; n++) cases.push({ n });
      cases.push({ n: 4, mid: "roll" }, { n: 10, mid: "carry" }, { n: 12, mid: "loop" });
      for (const c of cases) for (const chase of [false, true]) {
        A.toOrbit({ chase }); if (c.n > 1) shmDockStage(c.n); H.tick(90);
        const m = sh.m;
        if (c.mid === "roll") H.until(() => m.roll > 20 && m.roll < 100, 6);
        if (c.mid === "carry") { const g = A.stepGen({ speed: 8, maxT: 1e9 }, { touches: 0 }); for (let f = 0; f < 50; f++) { const v = g.next(); if (v.done) break; H.apply(v.value); L.update(1 / 60); } }
        if (c.mid === "loop") { H.until(() => m.k.phase === "pay" || m.loopT >= 0, 30, () => {}); shmDockRows[11].end(m); m.k.phase = "pay"; m.k.payT = 0; m.k.done[11] = true; m.loopT = 0; H.tick(80); }
        const before = H.kitShown(), h0 = L.flags.shuttleHomes || 0, off0 = L.vehicleModel.position.distanceTo(sh.P);
        H.press(el.skipBtn); H.up(); H.tick(1);
        const after = H.kitShown();
        // the drawn pose eased out: never a jump (the model's offset from sh.P per frame), zero once it is done
        let jump = 0, last = L.vehicleModel.position.distanceTo(sh.P), zeroAt = -1;
        for (let f = 0; f < 60 * 6; f++) { L.update(1 / 60); const d = L.vehicleModel.position.distanceTo(sh.P); jump = Math.max(jump, Math.abs(d - last)); last = d; if (zeroAt < 0 && d < 1e-6 && !m.dq) zeroAt = f; }
        const gone = H.until(() => m.gone, 120) >= 0;
        out.push({ n: c.n, mid: c.mid || "", chase, homes: (L.flags.shuttleHomes || 0) - h0, step: m.step, kitAfter: Object.values(after).some(Boolean), stripBefore: before.strip, off0: +off0.toFixed(2), jump: +jump.toFixed(3), zeroAt, gone, dq: !!m.dq });
      }
      // a bang mid-act: nothing of the act left
      A.toOrbit({ chase: true }); shmDockStage(10); H.tick(60);
      shBang(L.state.x, L.state.y, L.state.z); H.tick(30);
      const B = shm.built.dock, left = [["station", B.station], ["module", B.module], ["box", B.box], ["sweep", B.sweep], ["lock", B.lockRing], ["flash", B.flash], ["bags", B.bags[0]]].filter(([n, o]) => o.visible).map(([n]) => n);
      const kit = H.kitShown(); H.until(() => !L.state.exploding, 20);
      A.toOrbit({ chase: true }); const next = { i: sh.m.k.i, step: sh.m.step };
      return { out, bang: { left, kit: Object.values(kit).some(Boolean) }, next };
    });
    await resize(page, 1024, 768);
    console.log("DA5 " + JSON.stringify(r));
    check("shuttle dock DA5 (A9): the house by a real press at every one of the twelve steps, mid-roll, mid-carry and mid-loop, from the seat and in chase (iPad portrait) -- home that frame (one home), the strip, rings, sight and ghost gone that frame; his ship's drawn pose eased out (never more than 1.2 m of model a frame) to zero; the station left behind and gone once out of the picture",
      r.out.length === 30 && r.out.every(o => o.homes === 1 && o.step === "home" && !o.kitAfter && o.stripBefore && o.jump <= 1.2 && o.zeroAt >= 0 && !o.dq && o.gone), JSON.stringify(r.out.filter(o => !(o.homes === 1 && o.step === "home" && !o.kitAfter && o.jump <= 1.2 && o.zeroAt >= 0 && o.gone)).slice(0, 8)));
    check("shuttle dock DA5: a bang mid-act (the module on the arm) leaves nothing of the act drawn and none of the kit; the flight after starts the act at step 1",
      r.bang.left.length === 0 && !r.bang.kit && r.next.i === 0 && r.next.step === "approach", JSON.stringify({ bang: r.bang, next: r.next }));
  });

  // ---- DA6 (A2). sh.P, sh.V, sh.Q a mission-off flight's, frame for frame -------------------------------------------
  await sec("DA6", async () => {
    await resize(page, 1024, 768);
    const r = await page.evaluate(() => {
      const L = window.__lp, A = window.__daH, H = window.__satH;
      const rec = (off) => {
        A.toOrbit({ chase: true, off });
        const out = []; const real = L.update;
        L.update = function (dt) { real.call(this, dt); out.push([sh.P.x, sh.P.y, sh.P.z, sh.V.x, sh.V.y, sh.V.z, sh.Q.x, sh.Q.y, sh.Q.z, sh.Q.w]); };
        // the same finger, frame for frame: the competent player's, recorded on the act and replayed on the mission-off flight
        // (the act played by real touches; the mission-off flight flown the same number of frames with NO finger: off the
        // act a drag is his and turns the ship, so "his drag never turns the ship" is the untouched flight's sh.P/V/Q)
        try { if (!off) { A.play({ look: 1, speed: 8 }); H.up(); L.update(1 / 60); window.__daN = out.length; } else { while (out.length < window.__daN) L.update(1 / 60); } } finally { L.update = real; }
        return out;
      };
      const a = rec(false), b = rec(true);
      const n = Math.min(a.length, b.length); let worst = 0, at = -1;
      for (let i = 0; i < n; i++) for (let j = 0; j < 10; j++) { const d = Math.abs(a[i][j] - b[i][j]); if (d > worst) { worst = d; at = i; } }
      return { frames: [a.length, b.length], worst, at, moved: Math.hypot(a[n - 1][0] - a[0][0], a[n - 1][2] - a[0][2]) };
    });
    console.log("DA6 " + JSON.stringify(r));
    check("shuttle dock DA6 (A2): through a whole play by real touches, his ship's sh.P, sh.V and sh.Q are EXACTLY an untouched mission-off flight's, frame for frame (the slide, the roll, the arc, the cross's creep, the loop all drawn poses of the model only); the flight moves",
      r.frames[0] > 600 && r.frames[0] === r.frames[1] && r.worst === 0 && r.moved > 1, JSON.stringify(r));
  });

  // ---- DA7 (A1). the camera never moves under his finger; the framing -----------------------------------------------
  await sec("DA7", async () => {
    const rows = [];
    for (const [w, h] of [[1024, 768], [820, 1180]]) {
      await resize(page, w, h);
      for (const chase of [false, true]) rows.push(await page.evaluate(([chase, vp]) => {
        const L = window.__lp, A = window.__daH, S = L.state, C = L.camera;
        A.toOrbit({ chase });
        let downFrames = 0, moved = 0, worst = 0, last = null, at = [];
        const real = L.update;
        L.update = function (dt) {
          real.call(this, dt); C.updateMatrixWorld();
          const rel = [C.position.x - sh.P.x, C.position.y - sh.P.y, C.position.z - sh.P.z, C.quaternion.x, C.quaternion.y, C.quaternion.z, C.quaternion.w];
          if (S.touching && last && last.touch && sh.m && sh.m.step !== "home" && !sh.m.fin) { downFrames++; const d = Math.max(...rel.map((v, i) => Math.abs(v - last.rel[i]))); if (d > 1e-9) { /* (a float's rounding of sh.P's metres under its subtraction, 1e-13, is not a move) */ moved++; if (d > worst) { worst = d; at = [sh.m.step, +d.toExponential(2)]; } } }
          last = { rel, touch: S.touching };
        };
        let r; try { r = A.play({ look: 1, speed: 8 }); } finally { L.update = real; }
        return { vp, chase, fin: r.fin, downFrames, moved, worst, at };
      }, [chase, w + "x" + h]));
    }
    await resize(page, 1024, 768);
    console.log("DA7 " + JSON.stringify(rows));
    check("shuttle dock DA7 (A1): the camera never moves under his finger -- on every frame a finger is down (and was the frame before), from step 1 to the end, its place relative to him and its turn are EXACTLY unchanged; a whole play, the iPad both ways, from the seat and in chase",
      rows.every(r => r.fin && r.downFrames > 500 && r.moved === 0), JSON.stringify(rows));
  });

  // ---- DA8 (A3). the backflip ---------------------------------------------------------------------------------------
  await sec("DA8", async () => {
    const r = await page.evaluate(() => {
      const L = window.__lp, A = window.__daH, H = window.__satH, out = {};
      A.toOrbit({ chase: false }); shmDockStage(4); const m = sh.m;
      // a finger down from the step's start: the roll does not go on
      const c = H.centre(); H.down(c.x + 150, c.y + 150); const r0 = m.roll; H.tick(60 * 10); out.held = { r0, r1: m.roll, targets: H.targets().filter(t => !t.off).length }; H.up();
      // no finger: it rolls to the first patch and stops; the patch's ring only then
      let ringBefore = 0; H.until(() => { if (shmDockAtPatch(m) < 0 && H.targets().some(t => !t.off)) ringBefore++; return shmDockAtPatch(m) === 0; }, 10);
      // (v240, EDITED staging: the targets wait for the step's camera, held short while his finger was down -- the ring read
      // once it has come, the roll unchanged meanwhile)
      const rStop = m.roll; H.until(() => H.targets().some(t => !t.off), 6);
      out.stop0 = { roll: m.roll, rollKept: m.roll === rStop, ring: H.targets().filter(t => !t.off).length, ringBefore };
      // ten seconds untapped, the ladder off: the roll unchanged
      mk.noLadder = true; const r2 = m.roll; H.tick(60 * 10); out.untapped = { r2, r3: m.roll }; mk.noLadder = false;
      // tapped: a press and lift inside the ring photographs it
      const t = H.targets().find(q => !q.off); H.down(t.x + 10, t.y - 8); H.tick(3); H.up(); H.tick(2);
      out.tapped = { photo: m.photo.slice(), shutter: m.sounds.shutter };
      return out;
    });
    console.log("DA8 " + JSON.stringify(r));
    check("shuttle dock DA8 (A3): the backflip rolls only while no finger is down -- 10 s held from the step's start, the roll unchanged and no patch ring; let go, it rolls to the first patch and stops there, its ring shown only then (none while rolling); 10 s untapped with the ladder off, the roll unchanged; a press and lift inside the ring photographs it (a shutter)",
      r.held.r1 === r.held.r0 && r.held.targets === 0 && r.stop0.ring === 1 && r.stop0.rollKept && r.stop0.ringBefore === 0 && r.untapped.r2 === r.untapped.r3 && r.tapped.photo[0] && r.tapped.shutter === 1, JSON.stringify(r));
  });

  // ---- DA9 (A4). cross-on-cross ---------------------------------------------------------------------------------
  await sec("DA9", async () => {
    const r = await page.evaluate(() => {
      const L = window.__lp, A = window.__daH, H = window.__satH, K = TUNE.shuttle.mission.dock.cross, out = { starts: [] };
      for (let i = 0; i < 6; i++) { A.toOrbit({ chase: true }); out.starts.push(sh.m.k0); }
      A.toOrbit({ chase: true }); shmDockStage(6); H.tick(60); const m = sh.m, S = mk.sight;
      out.start = m.mark.slice();
      // a drag toward the middle (the player's), until it snaps
      const g = A.stepGen({ speed: 8, maxT: 1e9 }, { touches: 0 }); let f = 0, snapF = -1, greenWrong = 0, creepOff = 0;
      for (let v = g.next(); !v.done && f < 60 * 12; v = g.next(), f++) {
        H.apply(v.value); const c0 = m.creep; L.update(1 / 60);
        const green = document.getElementById("mkSight").classList.contains("green"), crept = m.creep > c0;
        if (green !== crept && m.k.phase === "do") greenWrong++;
        if (!m.snapped && crept) creepOff++;
        if (m.snapped && snapF < 0) { snapF = f; break; }
      }
      out.snapF = snapF;
      // snapped and held, the finger wobbling within `release`: stays snapped and creeps
      const p = H.f ? H.f() : { x: innerWidth / 2, y: innerHeight / 2 }, c1 = m.creep;
      for (let i = 0; i < 60; i++) { H.move(p.x + Math.sin(i) * K.release * 0.5, p.y + Math.cos(i * 1.3) * K.release * 0.5); L.update(1 / 60); }
      out.wobble = { snapped: m.snapped, crept: +(m.creep - c1).toFixed(3) };
      // lifted: the snap kept, nothing creeps
      H.up(); const c2 = m.creep; H.tick(90); out.lift = { snapped: m.snapped, crept: m.creep - c2, green: document.getElementById("mkSight").classList.contains("green") };
      // a fresh hold anywhere: creeps on to the contact in briskS
      const c = H.centre(); H.down(c.x, c.y); const t0 = m.T; H.until(() => m.creep >= 1, 10); out.hold = +(m.T - t0).toFixed(2); H.up();
      out.greenWrong = greenWrong; out.creepOff = creepOff;
      return out;
    });
    console.log("DA9 " + JSON.stringify(r));
    const n = TK.cross.starts.length;
    check("shuttle dock DA9 (A4): his cross starts at a fixed offset, the next of the set each flight (never the same twice running, every one used); his drag snaps it on; snapped, a finger wobbling within the release distance keeps it snapped and creeping; lifted, the snap is kept and nothing creeps; held again it creeps on to the contact within briskS; the ring and cross green on exactly the frames it creeps, and nothing creeps unsnapped",
      r.starts.every((k, i) => i === 0 || k !== r.starts[i - 1]) && new Set(r.starts).size === n && r.snapF > 0 && r.wobble.snapped && r.wobble.crept > 0 && r.lift.snapped && r.lift.crept === 0 && !r.lift.green && r.hold > 0 && r.hold <= TK.briskS + 1 / 60 && r.greenWrong === 0 && r.creepOff === 0, JSON.stringify(r));
  });

  // ---- DA10 (A5). the bags: carried, only its own shape lit ------------------------------------------------------
  await sec("DA10", async () => {
    const r = await page.evaluate(() => {
      const A = window.__daH, H = window.__satH, out = [];
      A.toOrbit({ chase: true }); shmDockStage(11); H.tick(90); H.until(() => H.targets().some(t => !t.off), 6);   /* (v240, EDITED staging: the targets wait for the step's camera) */ const m = sh.m, B = shm.built.dock;
      for (let i = 0; i < 3; i++) {
        const b = H.targets()[i]; if (!b || b.off) { out.push({ i, none: true }); continue; }
        H.down(b.x, b.y); H.tick(2); H.move(b.x + 20, b.y + 10); H.tick(2);
        out.push({ i, held: m.bagHeld, lit: B.slotMats.map(mt => +(mt.color.r + mt.color.g + mt.color.b).toFixed(3)) });
        H.up(); H.tick(5);
      }
      return out;
    });
    check("shuttle dock DA10 (A5): while a bag is carried, only its own shape on the rack is lit -- each other shape dimmed to `dim` of its colour; the shape a filled silhouette in the bag's colour",
      r.length === 3 && r.every(o => !o.none && o.held === o.i && o.lit.every((l, j) => j === o.i ? l > o.lit[(o.i + 1) % 3] * 1.5 : true)), JSON.stringify(r));
  });

  // ---- DA11 (A9; DK8 re-pointed). nothing of his ship inside the station ------------------------------------------
  await sec("DA11", async () => {
    const r = await page.evaluate(() => {
      const L = window.__lp, A = window.__daH, H = window.__satH, out = { cov: A.covers(), sweeps: [] };
      const watch = (label, frames) => { let worst = { hits: 0 }; for (let f = 0; f < frames; f++) { L.update(1 / 60); if (f % 4) continue; const s = A.sweep(label); if (s.hits > worst.hits) worst = s; } out.sweeps.push({ label, hits: worst.hits, what: worst.what || null }); };
      for (let k0 = 0; k0 < TUNE.shuttle.mission.dock.cross.starts.length; k0++) {
        A.toOrbit({ chase: true }); sh.m.k0 = k0;
        // the whole act hands-off (the help, every step), swept every 4th frame
        const m = sh.m; let worst = { hits: 0 }, f = 0;
        while (!m.k.fin && f < 60 * 1000) { L.update(1 / 60); f++; if (f % 4) continue; if (m.k.phase === "do" && m.k.lvl < 4) continue; const s = A.sweep("k" + k0); if (s.hits > worst.hits) worst = s; }
        out.sweeps.push({ label: "hands-off k" + k0, hits: worst.hits, what: worst.what || null, fin: m.k.fin });
      }
      // the park pressed past the box (the clamps), the module carried along its pad, the houses mid-roll, mid-loop, docked
      A.toOrbit({ chase: true }); shmDockStage(3); L.api.setStick(0, 1); watch("park clamp", 60 * 6); L.api.clearStick();
      A.toOrbit({ chase: true }); shmDockStage(10); H.tick(30); for (const [b, p] of [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1]]) { L.api.setStick(b, p); watch("module " + b + "," + p, 60 * 3); } L.api.clearStick();
      for (const [n, label] of [[4, "house mid-roll"], [7, "house docked"], [12, "house undocking"]]) { A.toOrbit({ chase: false }); shmDockStage(n); H.tick(70); shHome(); watch(label, 60 * 2); }
      // the planted pose: his ship put up into the node -- found
      A.toOrbit({ chase: true }); shmDockStage(7); H.tick(30); sh.m.oy += 6; const pl = A.sweep("planted"); out.planted = pl.hits;
      return out;
    });
    console.log("DA11 " + JSON.stringify(r));
    check("shuttle dock DA11 (A9; DK8 re-pointed): nothing of his ship (every drawn vertex: the orbiter, the doors, the collar, the arm) nor the carried module is ever inside the station's shapes -- the whole act hands-off from each of the cross's starts (the approach, the park, the roll, the arc, the cross, the hooks, the loop), the park pressed against its clamps, the module carried every way, the house mid-roll, docked and undocking; the shapes cover every vertex of the built hull; a pose planted into the node IS found",
      r.cov.out === 0 && r.sweeps.every(s => s.hits === 0 && s.fin !== false) && r.planted > 0, JSON.stringify(r));
  });

  // ---- DA12 (A9; DK13 re-pointed). the streams ----------------------------------------------------------------------
  await sec("DA12", async () => {
    const p2 = await newPage(1024, 768);
    await daSetup(p2.page);
    await p2.page.evaluate(() => { const L = window.__lp; L.noRender = true; L.api.setVehicle("shuttle"); spawnAtAirport(shmPadAirport()); L.api.skipScreens(); });
    await p2.page.waitForFunction(() => modelState.shuttleOrbiter === "ready" && modelState.shuttleStack === "ready", null, { timeout: 90000, polling: 200 }).catch(() => {});
    const d = await p2.page.evaluate(() => {
      const L = window.__lp, A = window.__daH;
      const mine = () => /shuttlemission\.js|missionkit\.js/.test(new Error().stack || "");
      // (as the satellite's M9 (d): the page played by real touches has its audio running, so a sound's noise -- audio.js's
      // noiseBurst, drawn for every sound in the game -- is counted apart, `noise`, and printed)
      const n = { page: 0, rnd: 0, sh: 0, noise: 0 }, R = Math.random, Rn = window.rnd, Rs = window.shRnd;
      Math.random = function () { const st = new Error().stack || ""; if (/shuttlemission\.js|missionkit\.js/.test(st)) { if (/noiseBurst \(.*audio\.js/.test(st.split("\n")[2] || "")) n.noise++; else n.page++; } return R.apply(this, arguments); };
      window.rnd = function () { if (mine()) n.rnd++; return Rn.apply(this, arguments); };
      window.shRnd = function () { if (mine()) n.sh++; return Rs.apply(this, arguments); };
      const seed0 = shmSeed;
      A.toOrbit({ chase: true }); const key = sh.m.key; A.play({ look: 0.5, speed: 12 }); const fin = sh.m.k.fin;
      const flight = Object.assign({}, n), sparksDrew = shmSeed !== seed0;
      const keepS = window.shmDockSeeded; window.shmDockSeeded = (fn) => fn();
      const s0 = n.page; shmDockEnsure(); const sees = n.page - s0;
      window.shmDockSeeded = keepS;
      Math.random = R; window.rnd = Rn; window.shRnd = Rs;
      const seed1 = shmSeed; shmSeeded(() => { shmDockEnsure(); }); const buildMoved = shmSeed !== seed1;
      const seed2 = shmSeed; window.shmDockSeeded = (fn) => shmSeeded(fn); shmDockEnsure(); window.shmDockSeeded = keepS; const plantMoved = shmSeed !== seed2;
      // (v262, ENGINE-AWARE) the plant below works through an ENGINE INTERNAL: on r128 every mesh the build makes draws
      // four numbers from Math.random (three's uuids), which is how a build off its own stream is SEEN. three.js r187 as
      // built here (cockpit/three187.js) draws nothing from Math.random, so there the plant has nothing to show and the
      // hazard it stands for does not exist: `engineQuiet` excuses the plant's half only, never the flight's zeros.
      return { key, fin, flight, sees, sparksDrew, buildMoved, plantMoved, engineQuiet: !!THREE.__engine, landed: modelState.shuttleOrbiter + "/" + modelState.shuttleStack };
    });
    await p2.page.close();
    check("shuttle dock DA12 (A9; DK13 re-pointed): a whole act played draws nothing from the page's stream, the game's rnd() or the shuttle's shRnd (shuttlemission.js and missionkit.js on the stack; both GLBs landed first; a sound's noise counted apart and printed, as the satellite's M9 d); the counter IS seen to count the act's build with its own stream taken away",
      d.landed === "ready/ready" && d.key === "dock" && d.fin && d.flight.page === 0 && d.flight.rnd === 0 && d.flight.sh === 0 && (d.sees > 0 || d.engineQuiet), JSON.stringify(d));
    check("shuttle dock DA12 (A9): the act's build draws nothing of the missions' own stream shmRnd (the satellite's spots unmoved); the same build put on shmRnd IS seen to move it",
      !d.buildMoved && (d.plantMoved || d.engineQuiet), JSON.stringify(d));
  });

  // ---- DA13 (A9, Q-44 j). the world below not drawn under the act's camera ---------------------------------------------
  await sec("DA13", async () => {
    const r = await page.evaluate(() => {
      const L = window.__lp, A = window.__daH, H = window.__satH, out = [];
      const fr = new THREE.Frustum(), pm = new THREE.Matrix4();
      const below = () => {
        const C = L.camera; C.updateMatrixWorld(); L.scene.updateMatrixWorld(true); fr.setFromProjectionMatrix(pm.multiplyMatrices(C.projectionMatrix, C.matrixWorldInverse));
        const found = []; const keep = new Set([L.vehicleModel, sh.built && sh.built.earth]);
        L.scene.traverse(o => { if (!(o.isMesh || o.isInstancedMesh || o.isPoints) || !o.geometry) return; for (let p = o; p; p = p.parent) { if (!p.visible) return; if (keep.has(p)) return; }
          if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); const c = o.geometry.boundingSphere.center.clone().applyMatrix4(o.matrixWorld);
          if (c.y < sh.P.y - TUNE.shuttle.mission.dock.world.below && (o.isPoints || fr.intersectsObject(o))) found.push(o.name || o.type); });
        return found;
      };
      const draw = () => { const info = L.renderer.info, was = info.autoReset; info.autoReset = false; info.reset(); L.renderer.render(L.scene, L.camera); const c = info.render.calls; info.autoReset = was; return c; };
      for (const chase of [false, true]) for (const n of [1, 3, 5, 10, 12]) {
        A.toOrbit({ chase }); if (n > 1) shmDockStage(n); H.tick(90);
        out.push({ chase, n, below: below().slice(0, 6), calls: draw(), track: typeof trk !== "undefined" && trk.group ? trk.group.visible : null });
      }
      // a world mesh planted under him, in the picture: found
      const g = new THREE.Mesh(new THREE.BoxGeometry(400, 40, 400), new THREE.MeshBasicMaterial()); g.name = "planted";
      L.camera.updateMatrixWorld(); const ahead = new THREE.Vector3(0, 0, -1).applyQuaternion(L.camera.quaternion).multiplyScalar(800).add(L.camera.position); g.position.set(ahead.x, 0, ahead.z);
      L.scene.add(g); L.camera.lookAt(g.position); const planted = below(); L.scene.remove(g);
      return { out, planted };
    });
    console.log("DA13 " + JSON.stringify(r));
    check("shuttle dock DA13 (A9, Q-44 j): with the act's camera on in orbit (seat and chase; steps 1, 3, 5, 10, 12) nothing of the world below is drawn in the picture -- the toy track, the cities, the ground's things hidden while it is on; the draw calls printed; a world mesh planted under him in the picture IS found",
      r.out.every(o => o.below.length === 0) && r.planted.includes("planted"), JSON.stringify(r));
  });

  // ---- DA14 (A9; DK16 re-pointed). noisy fingers, six seeds ---------------------------------------------------------
  await sec("DA14", async () => {
    await resize(page, 820, 1180);
    const res = [];
    for (let seed = 1; seed <= 6; seed++) res.push(await page.evaluate(([seed]) => {
      const L = window.__lp, A = window.__daH, H = window.__satH, S = L.state;
      A.toOrbit({ chase: seed % 2 === 1 }); const m = sh.m;
      let bangs = 0, was = false; const real = L.update;
      L.update = function (dt) { real.call(this, dt); if (S.exploding && !was) bangs++; was = S.exploding; };
      let r; try { r = A.play({ look: 0.5, speed: 7, noise: H.rng(seed * 7919), wob: 14, liftP: 0.012 }); } finally { L.update = real; }
      return { seed, fin: r.fin, T: r.T, bangs, assisted: r.steps.filter(s => s.assisted > 0).map(s => s.key) };
    }, [seed]));
    await resize(page, 1024, 768);
    console.log("DA14 NOISY FINGERS (820x1180)\n" + res.map(r => "  " + JSON.stringify(r)).join("\n"));
    check("shuttle dock DA14 (A9; DK16 re-pointed): a noisy finger (wobbling, lifting, tapping a little off) on six seeds, iPad portrait, seat and chase -- every act completes, no bang; the steps the help finished printed",
      res.every(r => r.fin && r.bangs === 0), JSON.stringify(res));
  });

  // ---- DA15 (A9). the view button pressed mid-drag ----------------------------------------------------------------
  await sec("DA15", async () => {
    const r = await page.evaluate(() => {
      const L = window.__lp, A = window.__daH, H = window.__satH, out = [];
      for (const n of [1, 3, 5, 6, 8, 10, 11]) {
        A.toOrbit({ chase: n % 2 === 0 }); if (n > 1) shmDockStage(n); H.tick(60);
        const g = A.stepGen({ speed: 8, maxT: 1e9 }, { touches: 0 }); let f = 0;
        // (a step's progress is in its own units -- metres for the park and the module -- so the press frame's change is
        // judged against the frame before it: a jump is more than twice an ordinary frame's move, and over 0.05)
        let pPrev = A.prog();
        for (let v = g.next(); !v.done && f < 30; v = g.next(), f++) { H.apply(v.value); pPrev = A.prog(); L.update(1 / 60); }
        const p0 = A.prog(), view0 = L.state.viewChase, frameMove = Math.abs(p0 - pPrev);
        H.press(el.viewBtn); H.tick(1);
        const p1 = A.prog();
        for (let v = g.next(); !v.done && f < 60 * 40; v = g.next(), f++) { H.apply(v.value); L.update(1 / 60); }
        H.up(); H.tick(240);
        out.push({ n, jump: +Math.abs(p1 - p0).toFixed(4), frame: +frameMove.toFixed(4), viewed: L.state.viewChase !== view0, on: sh.m.k.i >= n || sh.m.k.fin, step: sh.m.step });
      }
      return out;
    });
    console.log("DA15 " + JSON.stringify(r));
    check("shuttle dock DA15 (A9): the view button pressed in the middle of a drag at steps 1, 3, 5, 6, 8, 10 and 11 -- the view changes, the step's progress does not jump on that frame, and the step goes on to done",
      r.length === 7 && r.every(o => o.viewed && o.jump <= Math.max(0.05, 2 * o.frame) && o.on && o.step !== "home"), JSON.stringify(r));
  });

  // ---- DA16 (A9; DK11 re-pointed). nothing accumulates ----------------------------------------------------------------
  await sec("DA16", async () => {
    const r = await page.evaluate(() => {
      const L = window.__lp, A = window.__daH, H = window.__satH;
      // (the ACT's things: his model and everything the missions built, and every top-level object named for them -- the
      // whole scene's count moves with the streamed world under his flight, 4 either way between flights)
      const mine = () => { const s = new Set([L.vehicleModel]); for (const B of Object.values(shm.built || {})) if (B) for (const v of Object.values(B)) for (const o of (Array.isArray(v) ? v : [v])) if (o && o.isObject3D && o.parent === L.scene) s.add(o); for (const c of L.scene.children) if (/^(shm|mk)/.test(c.name || "")) s.add(c); return [...s].filter(o => o.parent === L.scene); };
      const count = () => { let n = 0; const tops = mine(); for (const t of tops) t.traverse(() => n++); return { objs: n, kids: tops.length, scene: L.scene.children.length, strip: document.getElementById("mkStrip").childElementCount, geo: L.renderer.info.memory.geometries, tex: L.renderer.info.memory.textures }; };
      const play = () => { A.toOrbit({ chase: true }); A.play({ look: 0, speed: 16 }); return sh.m.k.fin; };
      play(); const c1 = count();
      const fins = [play(), play()];
      H.toOrbit({ chase: true }); shmSatStage(10, 0); H.tick(30);
      play(); const c3 = count();
      return { c1, c3, fins };
    });
    check("shuttle dock DA16 (A9; DK11 re-pointed): nothing accumulates -- after three acts, a satellite act and a fourth dock, the act's objects (his model and everything the missions built), their top-level count, the strip's pictures and the renderer's geometries and textures are where they were after the first",
      r.fins.every(Boolean) && r.c3.objs === r.c1.objs && r.c3.kids === r.c1.kids && r.c3.strip === r.c1.strip && r.c3.geo <= r.c1.geo && r.c3.tex <= r.c1.tex, JSON.stringify(r));
  });

  // ---- DA17. zero text ---------------------------------------------------------------------------------------------
  await sec("DA17", async () => {
    const r = await page.evaluate(() => {
      const A = window.__daH, H = window.__satH, out = [];
      const text = () => { const bad = []; for (const id of ["mkStrip", "mkLayer", "mkGhost"]) { const e = document.getElementById(id); if (e && e.textContent.trim()) bad.push(id + ":" + e.textContent.trim().slice(0, 20)); } return bad; };
      for (let n = 1; n <= 12; n++) { A.toOrbit({ chase: true }); if (n > 1) shmDockStage(n); H.tick(60); out.push({ n, bad: text() }); }
      const e = document.getElementById("mkStrip"), s = document.createElement("span"); s.textContent = "DOCK"; e.appendChild(s); const planted = text(); s.remove();
      return { out, planted };
    });
    check("shuttle dock DA17: no text in the act's strip, rings, sight or ghost hand at any of the twelve steps; a word planted in the strip IS found",
      r.out.every(o => o.bad.length === 0) && r.planted.length > 0, JSON.stringify(r));
  });

  // ---- DA18 (A10). the floors on each part's own mesh; each payoff seen ----------------------------------------------
  await sec("DA18", async () => {
    const rows = [];
    for (const [w, h] of VP4) {   // (2026-12-12, the parent: the phones cut; he plays on the iPad)
      await resize(page, w, h);
      for (const chase of [false, true]) rows.push(await page.evaluate(([chase, vp]) => {
        const L = window.__lp, A = window.__daH, H = window.__satH, B = shm.built.dock, K = TUNE.shuttle.mission.dock, out = { vp, chase, parts: {}, pays: {} };
        const sizePx = (o) => { const b = H.boxPx(H.outlineObb(o)); return Math.max(b.w, b.h); };
        // (v240 r2) a round part's size across, from its own radius at its place, by the same projection as every place on
        // the screen: the wheel's box read points off the screen (2393 px on the portrait phone's seat), and the seat's
        // camera is not the scene's child, so shmPxSize's distance is not the eye's
        const diaPx = (o, rLocal) => { const c = o.getWorldPosition(new THREE.Vector3()), R = rLocal * o.getWorldScale(new THREE.Vector3()).x, e = L.camera.matrixWorld, q = H.px(c);
          if (q.off) return 0; let d = 0; for (const col of [0, 1]) { const u = new THREE.Vector3().setFromMatrixColumn(e, col).normalize(); for (const sg of [-1, 1]) { const p = H.px(c.clone().addScaledVector(u, sg * R)); if (!p.off) d = Math.max(d, 2 * Math.hypot(p.x - q.x, p.y - q.y)); } } return Math.round(d); };
        const seen = (o) => { const pts = H.outlineObb(o), c = pts[pts.length - 1], q = H.px(c), r = shmRectPx(false); const all = []; L.scene.traverse(x => { if (x.isMesh && x !== o && H.drawn(x) && !x.material.blending && !(x.material.transparent && x.material.opacity < 0.5)) { let p = x; for (; p; p = p.parent) if (p === o) return; all.push(x); } });
          return { inRect: !q.off && q.x >= r.x0 && q.x <= r.x1 && q.y >= r.y0 && q.y <= r.y1, clear: H.seen([c], all)[0] }; };
        // (v240 r2, EDITED measurement -- "in order to pass" by the retro's rule: each part measured where he acts on it, once
        // the step's camera has come (its targets drawn); 120 frames read the camera mid-ease, 0.7 m short of its framing)
        const at = (n, wait) => { A.toOrbit({ chase }); if (n > 1) shmDockStage(n); H.tick(wait || 30); H.until(() => sh.m.camOff <= K.cam.settle, 8); H.tick(2); H.pose(); };
        at(4); H.until(() => shmDockAtPatch(sh.m) === 0, 6); H.pose(); out.parts.patch = L.vehicleModel.userData.collar.userData.parts.patches.map(p => sizePx(p));
        at(6); { const e = document.querySelector("#mkSight .hx .xL"), b = e && e.getBoundingClientRect(); out.parts.cross = b ? Math.round(Math.max(b.width, b.height)) : 0; }   // (v240 r3: his cross as DRAWN, not the formula)
        at(7); { const w = shmStW(sh.m, new THREE.Vector3(K.hooks.r, -K.station.portTube, 0), new THREE.Vector3()); out.parts.hook = Math.round(K.hooks.size[2] * shScale() / shmPxSize(w, 1)); }
        at(8); out.parts.wheel = diaPx(B.wheel, K.hatch.wheelR + 0.13);   // (v240 r2, EDITED measurement: see diaPx)
        at(10); out.parts.module = sizePx(B.module);
        at(11); out.parts.bags = B.bags.map(b => sizePx(b));
        // (v240 r2, A5) the three filled shapes on the rack: each its own mesh's size (its diameter at its place), in the
        // picture, unoccluded, and no glow (the hatch's light) over it
        { const r = shmRectPx(false), all = []; L.scene.traverse(x => { if (x.isMesh && !B.slots.includes(x) && H.drawn(x) && !x.material.blending && !(x.material.transparent && x.material.opacity < 0.5)) all.push(x); });
          out.parts.slots = B.slots.map(o => diaPx(o, K.bags.size * K.bags.slotK / 2));
          const sp = B.spill.visible && B.spill.material.opacity > 0.08 ? (() => { const c = B.spill.getWorldPosition(new THREE.Vector3()), q = H.px(c), e = H.px(c.clone().add(new THREE.Vector3().setFromMatrixColumn(L.camera.matrixWorld, 0).multiplyScalar(B.spill.scale.x / 2))); return { q, R: Math.hypot(e.x - q.x, e.y - q.y) }; })() : null;
          out.pays.slots = B.slots.map(o => { const c = o.getWorldPosition(new THREE.Vector3()), q = H.px(c); return { on: H.drawn(o), inRect: !q.off && q.x >= r.x0 && q.x <= r.x1 && q.y >= r.y0 && q.y <= r.y1, clear: H.seen([c], all)[0], glow: !!sp && Math.hypot(q.x - sp.q.x, q.y - sp.q.y) < sp.R * 0.6 }; }); }
        // the payoffs, each at its frame
        at(2); sh.m.lock = 1; H.tick(Math.round(K.lock.snapT * 60) + 4); H.pose(); out.pays.lock = seen(B.lockRing);
        at(3); shmDockRows[2].end(sh.m); H.tick(4); H.pose(); out.pays.box = seen(B.box);
        at(8); shmDockRows[7].end(sh.m); sh.m.openT = 0; H.tick(Math.round(K.hatch.openT * 60)); H.pose(); out.pays.spill = seen(B.hatch);
        // (each window AS IT LIGHTS: the bell rung as his tap rings it, then every frame the windows that lit on it, in the rect)
        at(9); { const m = sh.m; m.rung = true; let prev = 0, ok = 0; const r = shmRectPx(false);
          for (let f = 0; f < Math.round((K.bell.litWait + K.bell.litT) * 60) + 30; f++) { H.tick(1); H.pose(); const nL = m.lit >= 1 ? B.nWin : Math.floor(m.lit * B.nWin);
            for (let j = prev; j < nL; j++) { const q = H.px(shmStW(m, B.wins[B.winOrder[j]], new THREE.Vector3())); if (!q.off && q.x >= r.x0 && q.x <= r.x1 && q.y >= r.y0 && q.y <= r.y1) ok++; } prev = Math.max(prev, nL); }
          out.pays.windows = ok + "/" + B.nWin; }
        at(10); shmDockRows[9].end(sh.m); H.tick(10); H.pose(); out.pays.module = seen(B.module);
        at(12); shmDockRows[11].end(sh.m); sh.m.loopT = 0; let inRect = 0, n = 0; for (let f = 0; f < Math.round(K.undock.loopT * 60); f += 6) { H.tick(6); H.pose(); n++; if (seen(B.hull).inRect) inRect++; } out.pays.loop = inRect + "/" + n;
        return out;
      }, [chase, w + "x" + h]));
    }
    await resize(page, 1024, 768);
    console.log("DA18 " + JSON.stringify(rows));
    // (v240 r2, the law-reviewer: the plan's floors on ALL FOUR screens -- no ungranted floor; a shape on the rack over the
    // bag's floor)
    const partsOk = (r, F) => r.parts.patch.every(p => p >= F.patch) && r.parts.hook >= F.hook && r.parts.cross >= F.cross && r.parts.wheel >= F.wheel && r.parts.module >= F.module && r.parts.bags.every(b => b >= F.bag) && r.parts.slots.every(b => b >= F.bag);
    console.log("DA18 FLOORS\n" + rows.map(r => `  ${r.vp} ${r.chase ? "chase" : "seat "} ${JSON.stringify(r.parts)}`).join("\n"));
    check("shuttle dock DA18 (A10; v240 r2, every screen): each part he acts on, measured on its own mesh where he acts on it, is over the plan's floor (`floors`: patch 24, cross 34, hook 6, wheel 40, module 44, bag 28) on all the iPad both ways, seat and chase -- each tile patch, his cross, each hook, the hatch's wheel, the module, each bag, each shape on the rack",
      rows.length === 4 && TK.floorsShort === undefined && rows.every(r => partsOk(r, TK.floors)), JSON.stringify(rows.map(r => ({ vp: r.vp, c: r.chase, p: r.parts }))));
    check("shuttle dock DA18 (A5; v240 r2): the three filled shapes on the rack drawn in the picture he can see, unoccluded, no glow over them -- the iPad both ways, seat and chase",
      rows.every(r => r.pays.slots.length === 3 && r.pays.slots.every(o => o.on && o.inRect && o.clear && !o.glow)), JSON.stringify(rows.map(r => ({ vp: r.vp, c: r.chase, s: r.pays.slots }))));
    check("shuttle dock DA18 (A10): each payoff in the clear picture and unoccluded at its frame -- the lock ring, the green box, the open hatch and its light, every window as it lights, the module docked, the whole station through the loop",
      rows.every(r => r.pays.lock.inRect && r.pays.box.inRect && r.pays.spill.inRect && r.pays.spill.clear && r.pays.module.inRect && r.pays.module.clear && r.pays.windows.split("/")[0] === r.pays.windows.split("/")[1] && r.pays.loop.split("/")[0] === r.pays.loop.split("/")[1]), JSON.stringify(rows.map(r => ({ vp: r.vp, c: r.chase, p: r.pays }))));
  });

  // ---- DA19 (A10). the hatch's curved track inside the picture; the ghost follows the curve ----------------------------
  await sec("DA19", async () => {
    const rows = [];
    for (const [w, h] of VP4) {   // (2026-12-12, the parent: the phones cut; he plays on the iPad)
      await resize(page, w, h);
      for (const chase of [false, true]) rows.push(await page.evaluate(([chase, vp]) => {
        const A = window.__daH, H = window.__satH;
        A.toOrbit({ chase }); shmDockStage(8); H.tick(120);
        const pp = shmDockPolyPx(shmDockHatchPts(sh.m)), r = shmRectPx(false), R = TUNE.shuttle.mission.kit.cue.chev / 2;
        const out = pp ? pp.filter(p => p.x - R < r.x0 || p.x + R > r.x1 || p.y - R < r.y0 || p.y + R > r.y1).length : -1;
        // the ghost at t3: its hand on the curve through its pull
        sh.m.k.idle = TUNE.shuttle.mission.kit.ladder.t3 + 0.01; H.tick(1);
        const gh = sh.m.k.rows[7].ghost(sh.m), track = document.querySelector("#mkCueTrack .line").getAttribute("d");
        let off = 0; const path = gh && gh.path; if (path) for (let i = 0; i <= 10; i++) { const p = mkGhostAt(gh, i / 10); const d = Math.min(...path.map(q => Math.hypot(q.x - p.x, q.y - p.y))); off = Math.max(off, d); }
        return { vp, chase, n: pp ? pp.length : 0, out, curved: (track.match(/L/g) || []).length, ghostOff: Math.round(off) };
      }, [chase, w + "x" + h]));
    }
    await resize(page, 1024, 768);
    console.log("DA19 " + JSON.stringify(rows));
    check("shuttle dock DA19 (A10): the hatch's curved track lies wholly inside the picture he can see (both ends and every point along it, with its chevron's half-width), the iPad both ways, seat and chase; it is drawn as a curve (many segments); the ghost hand's pull follows the curve (never more than 12 px off it)",
      rows.every(r => r.n >= 10 && r.out === 0 && r.curved >= 10 && r.ghostOff <= 12), JSON.stringify(rows));
  });

  // ---- DA20 (A13; DK10 re-pointed). the stored choice flies this act; the card ------------------------------------------
  await sec("DA20", async () => {
    const r = await page.evaluate(() => {
      const L = window.__lp, Hm = window.__shmH, out = [];
      for (const k of ["dock", "dock", "satellite", "dock"]) { const ok = Hm.card(k); const r = Hm.toOrbit({ chase: true, noSpawn: true, draw: true }); out.push({ card: k, ok, key: r.key, act: !!(sh.m && sh.m.k && sh.m.k.rows && sh.m.k.rows.length === (k === "dock" ? 12 : 10)), first: sh.m && sh.m.step }); }
      localStorage.setItem("lp.mission", "dock"); L.lpRestoreChoice(); L.api.skipScreens();
      const r = Hm.toOrbit({ chase: true, noSpawn: true, draw: true });
      out.push({ card: "(stored)", ok: shm.chosen === "dock", key: r.key, act: !!(sh.m && sh.m.k && sh.m.k.rows.length === 12), first: sh.m && sh.m.step });
      return out;
    });
    check("shuttle dock DA20 (A13; DK10 re-pointed): the dock's card twice flies the twelve-step act twice from step 1, the satellite's its ten, the dock's again; and a stored lp.mission \"dock\" (as a reload reads it) flies THIS act from its first step",
      r.length === 5 && r.every(o => o.ok && o.key === (o.card === "satellite" ? "satellite" : "dock") && o.act && (o.card === "satellite" || o.first === "approach")), JSON.stringify(r));
  });

  // ---- DA21. the touch law ---------------------------------------------------------------------------------------
  await sec("DA21", async () => {
    const all = [];
    for (const [w, h] of VP4) {
      await resize(page, w, h);
      all.push(await page.evaluate(([w, h]) => {
        const A = window.__daH, H = window.__satH, out = [];
        const btnRects = () => Object.keys(BUTTONS).map(id => el[id]).filter(e => e && !e.classList.contains("hidden") && getComputedStyle(e).display !== "none" && e.offsetWidth > 0).map(e => { const r = e.getBoundingClientRect(); return { id: e.id, x0: r.left, x1: r.right, y0: r.top, y1: r.bottom }; });
        const dRect = (p, r) => Math.hypot(Math.max(r.x0 - p.x, 0, p.x - r.x1), Math.max(r.y0 - p.y, 0, p.y - r.y1));
        const reader = (t, R) => { const bad = []; for (const b of btnRects()) if (dRect(t, b) < R) bad.push(b.id); const S = mk.stripOn && mk.strip; if (S && dRect(t, S) < R) bad.push("strip"); const G = mk.sightOn && mk.sight; if (G && Math.hypot(t.x - G.cx, t.y - G.cy) < G.R + R) bad.push("sight"); const C = shmRectPx(false); if (t.x - R < C.x0 - 2 || t.x + R > C.x1 + 2 || t.y - R < C.y0 - 2 || t.y + R > C.y1 + 2) bad.push("rect"); return bad; };
        for (const chase of [false, true]) for (let n = 1; n <= 12; n++) {
          A.toOrbit({ chase }); if (n > 1) shmDockStage(n); H.tick(240);
          if (n === 4) H.until(() => shmDockAtPatch(sh.m) === 0, 8);
          const R = mkHitR(), row = sh.m.k.rows[n - 1];
          // (the hold steps: anywhere off the buttons -- their ring only says where; a drag-along's start; the tap's and the bags' every target)
          const ts = H.targets().filter(t => !t.off);
          let minSep = Infinity; for (let a = 0; a < ts.length; a++) for (let b = a + 1; b < ts.length; b++) minSep = Math.min(minSep, Math.hypot(ts[a].x - ts[b].x, ts[a].y - ts[b].y));
          out.push({ chase, n, nT: ts.length, bad: ts.map(t => reader(t, R)).flat(), minSep: ts.length > 1 ? Math.round(minSep) : null, R });
        }
        return { vp: w + "x" + h, out, R: mkHitR(), floor: TUNE.shuttle.mission.kit.hit.floor };
      }, [w, h]));
    }
    await resize(page, 1024, 768);
    // (the park, step 3, and his cross, step 6, are dragged from anywhere: no ring, no target)
    const badOf = (a) => a.out.filter(o => o.bad.length || (o.minSep !== null && o.minSep < 2 * o.R) || (o.n === 3 || o.n === 6 ? o.nT !== 0 : o.nT < 1));
    console.log("DA21\n" + all.map(a => "  " + JSON.stringify({ vp: a.vp, bad: badOf(a) })).join("\n"));
    check("shuttle dock DA21: every target of every step the act draws a ring for -- the iPad both ways, seat and chase -- its whole ring (the hit radius, over its floor) inside the picture he can see, clear of every button, the strip and the sight; more than one target, at least two radii apart",
      all.every(a => a.R >= a.floor && a.out.every(o => (o.n === 3 || o.n === 6 ? o.nT === 0 : o.nT >= 1) && o.bad.length === 0 && (o.minSep === null || o.minSep >= 2 * o.R))), JSON.stringify(all.map(a => ({ vp: a.vp, bad: badOf(a).slice(0, 6) }))));
  });

  // ---- DA22. the drag's way by the screen ------------------------------------------------------------------------------
  await sec("DA22", async () => {
    const r = await page.evaluate(() => {
      const L = window.__lp, A = window.__daH, H = window.__satH, out = [], V = THREE.Vector3;
      // (the module goes along its ROUTE -- the station is solid between the bay and the berth -- so its two ways are along
      // the route's way on the screen and back)
      const ways = (n) => n === 10 ? [["along", 1], ["back", -1]] : [["right", 1, 0], ["left", -1, 0], ["up", 0, 1], ["down", 0, -1]];
      for (const chase of [false, true]) for (const n of [3, 6, 10]) for (let [nm, b, p] of ways(n)) {
        A.toOrbit({ chase }); shmDockStage(n); H.tick(240); const m = sh.m;
        if (n === 10) {
          if (nm === "back") { m.modU = 0.4; shmDockModRoute(m, m.modU, m.tip); H.tick(2); }
          const q0 = H.px(shmShipW(shmDockModRoute(m, m.modU, new V()), new V())), q1 = H.px(shmShipW(shmDockModRoute(m, Math.min(1, m.modU + 0.03), new V()), new V()));
          const tx = q1.x - q0.x, ty = q1.y - q0.y, tl = Math.hypot(tx, ty) || 1, sg = b; b = sg * tx / tl; p = -sg * ty / tl;
        }
        const where = () => n === 3 ? H.px(shmShipW(shdPiv, new V())) : n === 6 ? { x: mk.sight.cx + m.mark[0] * mk.sight.R, y: mk.sight.cy - m.mark[1] * mk.sight.R } : H.px(shmShipW(m.tip, new V()));
        const a = where(); L.api.setStick(b, p); for (let i = 0; i < 20; i++) { L.update(1 / 60); if (n === 10 ? m.modSnapT >= 0 : (m.snapped || m.snapT >= 0)) break; } L.api.clearStick(); H.tick(1);
        const c = where(), dx = c.x - a.x, dy = c.y - a.y, d = Math.hypot(dx, dy);
        out.push({ chase, n, nm, d: +d.toFixed(1), cos: d > 0.5 ? +((dx * b - dy * p) / d).toFixed(3) : null });
      }
      return out;
    });
    console.log("DA22 " + JSON.stringify(r));
    check("shuttle dock DA22: the park's slide (step 3) and his cross (step 6) move the way his finger moves on the screen -- right, left, up, down; the module on the arm (step 10) along its route the way he pulls along it and back -- seat and chase (cos >= 0.9 wherever it moves, and each moves at least two ways)",
      r.every(o => o.cos === null || o.cos >= 0.9) && [3, 6, 10].every(n => [false, true].every(c => r.filter(o => o.n === n && o.chase === c && o.cos !== null).length >= 2)), JSON.stringify(r));
  });

  // ---- DA23 (QUEUE note d). a jittering finger carried into a drag-to step -----------------------------------------------
  await sec("DA23", async () => {
    const r = await page.evaluate(() => {
      const L = window.__lp, A = window.__daH, H = window.__satH, out = {};
      // the dock: a finger held from the arc into the cross, jittering 3 px -- the cross does not move; moved past the deadzone, it is his
      A.toOrbit({ chase: true }); shmDockStage(5); H.tick(60); const m = sh.m;
      const c = H.centre(); H.down(c.x, c.y); shmDockRows[4].end(m); H.tick(1);
      H.until(() => m.k.i === 5, 6, () => {});
      const m0 = m.mark.slice(); for (let i = 0; i < 90; i++) { H.move(c.x + (i % 2 ? 3 : -3), c.y + (i % 3) - 1); L.update(1 / 60); }
      out.dockJitter = { moved: Math.hypot(m.mark[0] - m0[0], m.mark[1] - m0[1]), carried: !!m.k.carried };
      for (let i = 1; i <= 30; i++) { H.move(c.x - i * 6, c.y - i * 4); L.update(1 / 60); }
      out.dockDrag = { moved: Math.hypot(m.mark[0] - m0[0], m.mark[1] - m0[1]) }; H.up();
      // the satellite's capture: the same (v239's guard reset on the first 1 px)
      H.toOrbit({ chase: true }); shmSatStage(3, 0); H.tick(60); const s = sh.m;
      H.down(c.x, c.y); shmSatStage(4, 0); H.tick(2);
      const s0 = s.mark.slice(); for (let i = 0; i < 90; i++) { H.move(c.x + (i % 2 ? 3 : -3), c.y + (i % 3) - 1); L.update(1 / 60); }
      out.satJitter = { moved: Math.hypot(s.mark[0] - s0[0], s.mark[1] - s0[1]) };
      for (let i = 1; i <= 30; i++) { H.move(c.x + i * 6, c.y + i * 4); L.update(1 / 60); }
      out.satDrag = { moved: Math.hypot(s.mark[0] - s0[0], s.mark[1] - s0[1]) }; H.up();
      return out;
    });
    check("shuttle dock DA23 (QUEUE note d, the kit's): a finger carried into a drag step (held from the step before) and jittering 3 px moves nothing for 1.5 s -- the dock's cross and the satellite's sight alike; moved past the deadzone it is his drag",
      r.dockJitter.moved === 0 && r.dockDrag.moved > 0.01 && r.satJitter.moved === 0 && r.satDrag.moved > 0.01, JSON.stringify(r));
  });

  // ---- DK6 (re-pointed). the rocket's station never drawn with this one ---------------------------------------------------
  await sec("DK6", async () => {
    const r = await page.evaluate(() => {
      const L = window.__lp, A = window.__daH, H = window.__satH, out = { both: 0, frames: 0 };
      A.toOrbit({ chase: true }); const real = L.update;
      L.update = function (dt) { real.call(this, dt); out.frames++; if (station.visible && shm.built.dock.station.visible) out.both++; };
      try { A.play({ look: 0, speed: 16 }); for (let i = 0; i < 120; i++) L.update(1 / 60); shHome(); for (let i = 0; i < 60 * 40 && sh.phase !== "reentry"; i++) L.update(1 / 60); } finally { L.update = real; }
      out.after = { ours: shm.built.dock.station.visible, hid: !!shm.stationHid };
      return out;
    });
    check("shuttle dock DK6 (re-pointed to the act): the rocket's own station is never drawn on a frame this one is, through a whole act and the way home; after it, ours is gone and the rocket's is put back (nothing left hidden)",
      r.frames > 600 && r.both === 0 && !r.after.ours && !r.after.hid, JSON.stringify(r));
  });

  // ---- DK14 (re-pointed). the seat's window: what he needs above the dash in every step; the house pulsing after --------
  await sec("DK14", async () => {
    const rows = [];
    for (const [w, h] of VP4) {
      await resize(page, w, h);
      rows.push(await page.evaluate(([vp]) => {
        const L = window.__lp, A = window.__daH, H = window.__satH, out = { vp, under: [], steps: {}, planted: 0 };
        A.toOrbit({ chase: false }); let f = 0; const real = L.update;
        L.update = function (dt) { real.call(this, dt); if (++f % 6 || !shmAftView() || !sh.m || sh.m.step === "home" || sh.m.fin) return;
          const dashTop = el.dash.getBoundingClientRect().top; out.steps[sh.m.step] = (out.steps[sh.m.step] || 0) + 1;
          for (const t of H.targets()) if (!t.off && t.y + mkHitR() * 0.5 > dashTop && out.under.length < 6) out.under.push([sh.m.step, Math.round(dashTop - t.y)]);
          const p = H.px(shmStW(sh.m, new THREE.Vector3(0, 0, 0), new THREE.Vector3())); if (!p.off && p.y > dashTop && out.under.length < 6) out.under.push([sh.m.step, "port", Math.round(dashTop - p.y)]);
          if (f % 120 === 0) out.planted += H.targets().some(t => !t.off && t.y > 0) ? 1 : 0; };
        try { A.play({ look: 0.5, speed: 10 }); } finally { L.update = real; }
        for (let i = 0; i < 60 * 5; i++) L.update(1 / 60);
        const hb = el.skipBtn, cs = getComputedStyle(hb);
        out.house = { shown: !hb.classList.contains("hidden") && cs.display !== "none", target: hb.dataset.target, calm: hb.hasAttribute("data-calm"), anim: cs.animationName, win: shmAftView(), camW: shm.camW };
        return out;
      }, [w + "x" + h]));
    }
    await resize(page, 1024, 768);
    console.log("DK14 " + JSON.stringify(rows));
    check("shuttle dock DK14 (R4, re-pointed to the act): through the seat's mission window, at every one of the twelve steps, every target he touches (its ring's middle half) and the station's port lie above the dash line -- the iPad both ways (a dash line at the top of the screen IS seen to catch them: every sample has a target on the screen)",
      rows.every(r => r.under.length === 0 && Object.keys(r.steps).length === 12 && r.planted > 0), JSON.stringify(rows.map(r => ({ vp: r.vp, under: r.under, steps: Object.keys(r.steps).length }))));
    check("shuttle dock DK14 (R4b): once the act is over and its window has shut, the house is shown again and pulsing -- the iPad both ways",
      rows.every(r => r.house.shown && r.house.target === "house" && !r.house.calm && r.house.anim === "homePulse" && !r.house.win && r.house.camW === 0), JSON.stringify(rows.map(r => r.house)));
  });

  // ---- DK15 (kept). Tower Bridge's leaves coming down shut: heard only near London ------------------------------------
  await sec("DK15", async () => {
    const r15 = await page.evaluate(() => {
      const L = window.__lp, A = window.__daH, H = window.__satH, out = {};
      const listen = () => { const n = { thunk: 0, noise: 0 }, t = window.thunk, b = window.noiseBurst;
        window.thunk = function () { if (/london\.js/.test(new Error().stack || "")) n.thunk++; return t.apply(this, arguments); };
        window.noiseBurst = function () { if (/london\.js/.test(new Error().stack || "")) n.noise++; return b.apply(this, arguments); };
        return () => { window.thunk = t; window.noiseBurst = b; return n; }; };
      const shut = () => { const T = ldn.tb, asks = window.ldTbAsks; window.ldTbAsks = () => false; T.state = "fall"; T.open = 1e-4; ldTbUpdate(1 / 60); window.ldTbAsks = asks; return T.state; };
      // (v240, staging re-pointed: mid-act, the cross -- v237's "aim" is gone)
      A.toOrbit({ chase: true }); shmDockStage(6); H.tick(30);
      let stop = listen(); out.orbit = { state: shut(), far: Math.round(Math.hypot(L.state.x - ldn.tb.x, L.state.z - ldn.tb.z)) }; Object.assign(out.orbit, stop());
      L.api.setVehicle("prop"); L.api.spawnAt(0, 0); L.api.skipScreens(); for (let i = 0; i < 3; i++) L.update(1 / 60);
      L.state.x = ldn.tb.x + 300; L.state.z = ldn.tb.z; L.state.y = 120;
      stop = listen(); out.near = { state: shut(), far: Math.round(Math.hypot(L.state.x - ldn.tb.x, L.state.z - ldn.tb.z)) }; Object.assign(out.near, stop());
      return out;
    });
    check("shuttle dock DK15 (Q-43 b): Tower Bridge's leaves coming down shut make their thunk and its rumble only near London -- none heard in orbit mid-dock (the shuttle's own clank is the dock's), and both heard over the river by the bridge",
      r15.orbit.state === "settle" && r15.orbit.thunk === 0 && r15.orbit.noise === 0 && r15.near.state === "settle" && r15.near.thunk === 1 && r15.near.noise >= 1 && r15.near.far < 3200, JSON.stringify(r15));
  });

  // ---- DK17 (re-pointed). the way home whole: after a COMPLETED act, after a SKIPPED one, and on the next flight ------------
  await sec("DK17", async () => {
    const r17 = await page.evaluate(() => {
      const L = window.__lp, A = window.__daH, H = window.__satH, S = L.state, out = [];
      const fr = new THREE.Frustum(), pm = new THREE.Matrix4();
      const inPic = (root) => { let any = false; root.traverse(o => { if (any || !(o.isMesh || o.isPoints || o.isSprite) || !o.geometry) return; for (let p = o; p; p = p.parent) if (!p.visible) return; if (o.isPoints || o.isSprite || fr.intersectsObject(o)) any = true; }); return any; };
      const dockDrawn = () => { const B = shm.built.dock, C = L.camera; C.updateMatrixWorld(); L.scene.updateMatrixWorld(true); fr.setFromProjectionMatrix(pm.multiplyMatrices(C.projectionMatrix, C.matrixWorldInverse));
        return [B.station, B.module, B.box, B.sweep, B.lockRing, B.sparks, B.flash, ...B.bags].some(o => inPic(o)); };
      const fly = (watch) => {
        const R = { order: [], bangs: 0, gearTd: null, drawnFromRe: 0, idx: sh.w ? sh.w.idx : null, l0: L.flags.shuttleLandings || 0 };
        for (let i = 0; i < 60 * 400; i++) {
          const was = S.exploding; L.update(1 / 60); if (S.exploding && !was) R.bangs++;
          const ph = sh.phase; if (R.order[R.order.length - 1] !== ph) { R.order.push(ph); if (ph === "rollout") R.gearTd = sh.gear; }
          if (watch && ph !== "turn" && ph !== "burn" && dockDrawn()) R.drawnFromRe++;
          if (ph === "stopped" && sh.t > 0.5) break;
        }
        R.stop = [+S.x.toFixed(1), +S.z.toFixed(1)]; R.landings = (L.flags.shuttleLandings || 0) - R.l0; return R;
      };
      const ref = (ot) => { A.toOrbit({ chase: true, off: true }); H.until(() => sh.ot >= ot - 1e-9, 900); shm.off = false; shHome(); return fly(false); };
      const one = (name, setup) => { const key = setup(); const ot = sh.ot; if (!shHome()) return { name, noHome: true, key }; const run = fly(true); const r = ref(ot); return { name, key, ot: +ot.toFixed(2), run, ref: { order: r.order, idx: r.idx, stop: r.stop } }; };
      out.push(one("completed", () => { A.toOrbit({ chase: true }); A.play({ look: 0, speed: 16 }); H.tick(60); return sh.m.key + ":" + (sh.m.k.fin ? "fin" : sh.m.step); }));
      out.push(one("skipped", () => { A.toOrbit({ chase: false }); shmDockStage(3); H.tick(30); L.api.setStick(1, 0); H.tick(20); L.api.clearStick(); return sh.m.key + ":" + sh.m.step; }));
      out.push(one("next", () => { H.toOrbit({ chase: true }); H.tick(60); return sh.m.key + ":" + sh.m.step + ":" + (dockDrawn() ? "drawn" : "clear"); }));
      return out;
    });
    console.log("DK17 " + JSON.stringify(r17));
    const ORD = "turn,burn,reentry,glide,final,rollout,stopped";
    check("shuttle dock DK17 (re-pointed to the act): the way home after a COMPLETED act, after a SKIPPED one (the house in the park, slid), and on the next flight (the satellite's card) -- flown hands-off from the house to the stop: every phase in order, no bang, wheels down, one landing, the same runway and the same stop (to the metre) as a flight with no mission pressed at the same orbit time; nothing of the act in the picture from re-entry on, nor on the next flight",
      r17.length === 3 && r17.every(r => !r.noHome && r.run.order.join() === ORD && r.run.bangs === 0 && r.run.gearTd >= 0.99 && r.run.landings === 1 && r.run.idx === r.ref.idx && Math.hypot(r.run.stop[0] - r.ref.stop[0], r.run.stop[1] - r.ref.stop[1]) <= 1 && r.run.drawnFromRe === 0) &&
      /^dock:fin$/.test(r17[0].key) && /^dock:park$/.test(r17[1].key) && /^satellite:.*:clear$/.test(r17[2].key), JSON.stringify(r17));
  });

  // ---- DA24 (v240, the supervisor: R1's coverage, re-pointed). from the seat outside the act's window: no body over the dash
  // (R1 flies with no mission now: here, every step's seat view once the act's window has shut -- the house pressed at
  // that step, and after a completed act -- is scanned as R1 scans: nothing of his own body drawn over the dash line)
  await sec("DA24", async () => {
    const rows = [];
    for (const [w, h] of VP4) {
      await resize(page, w, h);
      rows.push(await page.evaluate(([w, h]) => {
        const L = window.__lp, A = window.__daH, H = window.__satH, V = new THREE.Vector3(), box = new THREE.Box3(), out = { vp: w + "x" + h, scanned: 0, bad: [], planted: null };
        const shown = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
        const dashEl = document.getElementById("dash");
        const dashTop = () => { const r = dashEl && getComputedStyle(dashEl).display !== "none" ? dashEl.getBoundingClientRect() : null; return r && r.height > 0 ? r.top : innerHeight; };
        const rect = (o) => { box.setFromObject(o); if (box.isEmpty()) return null; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, any = false;
          for (let k = 0; k < 8; k++) { V.set(k & 1 ? box.max.x : box.min.x, k & 2 ? box.max.y : box.min.y, k & 4 ? box.max.z : box.min.z).project(L.camera); if (V.z > 1) continue; any = true;
            const sx = (V.x + 1) / 2 * innerWidth, sy = (1 - V.y) / 2 * innerHeight; x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy); }
          return any ? { x0, y0, x1, y1 } : null; };
        // (R1's scan: every mesh of his model drawn, its box on the screen, over the dash line; additive glows apart)
        const scan = (label, frames, plant) => { let n = 0; const bad = new Set();
          for (let f = 0; f < frames; f++) { L.update(1 / 60);
            if (f % 15 || shmAftView() || shSeatOut() || L.state.exploding || L.state.viewChase) continue;
            if (plant) plant();
            L.camera.updateMatrixWorld(); L.scene.updateMatrixWorld(true);
            const top = dashTop(); n++;
            L.vehicleModel.traverse(o => { if (!o.isMesh || !shown(o)) return; const mt = o.material; if (mt && mt.blending === THREE.AdditiveBlending) return;
              const r = rect(o); if (r && r.y0 < top && r.x1 > 0 && r.x0 < innerWidth && r.y1 > 0) bad.add(label + ":" + (o.name || (o.parent && o.parent.name) || "mesh")); }); }
          return { n, bad: [...bad].slice(0, 4) }; };
        for (let n = 1; n <= 12; n++) {
          A.toOrbit({ chase: false }); if (n > 1) shmDockStage(n); H.tick(60); shHome();
          const r = scan("house@" + n, 60 * 4); out.scanned += r.n; out.bad.push(...r.bad);
        }
        // after a completed act: the twelfth step done, the loop flown, the act over
        A.toOrbit({ chase: false }); shmDockStage(12); H.tick(30); sh.m.k.rows[11].end(sh.m); H.until(() => sh.m.fin, 40);
        { const r = scan("after", 60 * 4); out.scanned += r.n; out.bad.push(...r.bad); out.afterFin = sh.m.fin; }
        // planted: his whole hull drawn in the seat (nothing of it hidden) and the eye tipped down over his nose -- found
        A.toOrbit({ chase: false }); shmDockStage(7); H.tick(60); shHome();
        { const r = scan("planted", 60 * 4, () => { L.vehicleModel.traverse(o => { o.visible = true; }); L.camera.rotateX(-0.8); });
          out.planted = r.bad.length; out.plantedN = r.n; H.tick(2); }
        return out;
      }, [w, h]));
    }
    await resize(page, 1024, 768);
    console.log("DA24 " + JSON.stringify(rows));
    check("shuttle dock DA24 (v240, R1's coverage re-pointed): from the seat outside the act's window -- the house pressed at each of the twelve steps, and after a completed act -- nothing of his own body is drawn over the dash line, the iPad both ways (R1's scan, every quarter second); planted, his whole hull drawn in the seat and the eye tipped down over his nose, IS found",
      rows.every(r => r.scanned >= 12 && r.bad.length === 0 && r.afterFin && r.planted > 0), JSON.stringify(rows));
  });


  // ---- DA30 (v240 r3, A5; the critic). the shapes on the rack AS DRAWN: the GL picture's own pixels at each shape's place ---
  // (DA18's shape rows passed while nothing was drawn: the shapes stood inside the node's hull, and seen()'s occluders drop
  // every mesh with a blending mode, NormalBlending included. Here the frame is rendered and read back.)
  await sec("DA30", async () => {
    const rows = [];
    for (const [w, h] of VP4) {   // (2026-12-12, the parent: the phones cut; he plays on the iPad)
      await resize(page, w, h);
      for (const chase of [false, true]) rows.push(await page.evaluate(([chase, vp]) => {
        const L = window.__lp, A = window.__daH, H = window.__satH, B = shm.built.dock, K = TUNE.shuttle.mission.dock, V = THREE.Vector3, out = { vp, chase };
        // (2026-12-13, the nightly: since v244 a step's targets wait for its camera within reach.settleK of its distance as well as
        // cam.settle -- waiting on cam.settle alone left every bag still undrawn here, so nothing was carried and `carried` was
        // never written. EDITED staging: wait for the bags as DA6/DA19 do; a carry that cannot start is recorded, not skipped)
        A.toOrbit({ chase }); shmDockStage(11); H.tick(30); H.until(() => sh.m.camOff <= K.cam.settle, 8); H.until(() => H.targets().some(t => !t.off), 6); H.tick(2); H.pose(); const m = sh.m;
        const gl = L.renderer.getContext(), dpr = gl.drawingBufferWidth / innerWidth;
        const grab = () => { const W = gl.drawingBufferWidth, Hh = gl.drawingBufferHeight, a = new Uint8Array(W * Hh * 4); L.renderer.render(L.scene, L.camera); gl.readPixels(0, 0, W, Hh, gl.RGBA, gl.UNSIGNED_BYTE, a); return { a, W, Hh }; };
        const dia = (o, r) => { const c = o.getWorldPosition(new V()), R = r * o.getWorldScale(new V()).x, q = H.px(c), u = new V().setFromMatrixColumn(L.camera.matrixWorld, 0).normalize(), p = H.px(c.clone().addScaledVector(u, R)); return q.off || p.off ? 0 : 2 * Math.hypot(p.x - q.x, p.y - q.y); };
        // the share of pixels in the middle of a shape's place whose colour is the shape's own (as its material is set now)
        const share = (g, o, mt) => { const q = H.px(o.getWorldPosition(new V())); if (q.off) return 0; const r = Math.max(2, dia(o, K.bags.size * (K.bags.slotK || 1.08) / 2) * 0.22);
          const want = new THREE.Color().copy(mt.color), tr = Math.round(want.r * 255), tg = Math.round(want.g * 255), tb = Math.round(want.b * 255); let n = 0, ok = 0;
          for (let dy = -r; dy <= r; dy += Math.max(1, r / 4)) for (let dx = -r; dx <= r; dx += Math.max(1, r / 4)) { const x = Math.round((q.x + dx) * dpr), y = Math.round(g.Hh - (q.y + dy) * dpr); if (x < 0 || y < 0 || x >= g.W || y >= g.Hh) continue; const i = (y * g.W + x) * 4; n++;
            if (Math.hypot(g.a[i] - tr, g.a[i + 1] - tg, g.a[i + 2] - tb) < 60) ok++; }
          return n ? +(ok / n).toFixed(2) : 0; };
        // (each material's display colour: its hex, which is what is drawn with no light, no fog and no tone map)
        const disp = (mt) => ({ color: new THREE.Color(mt.color.getHex()) });
        let g = grab(); out.idle = B.slots.map((o, j) => ({ px: Math.round(dia(o, K.bags.size * (K.bags.slotK || 1.08) / 2)), share: share(g, o, disp(B.slotMats[j])) }));
        // a bag carried: the others' shapes dimmed, still drawn
        const b = H.targets()[0]; if (b && !b.off) { H.down(b.x, b.y); H.tick(2);
          // (staging, r3: the bag lifted 30 px AWAY from the rack -- moved +30 px across it lay over the square's middle on the
          // portrait phone, so the shape read as hidden by the bag in his hand, not as gone; changed after the run, in order to pass)
          const sc0 = B.slots.map(o => H.px(o.getWorldPosition(new V()))), mx = sc0.reduce((s, q) => s + q.x, 0) / 3, my = sc0.reduce((s, q) => s + q.y, 0) / 3, dl = Math.hypot(b.x - mx, b.y - my) || 1;
          H.move(b.x + (b.x - mx) / dl * 30, b.y + (b.y - my) / dl * 30); H.tick(3); H.pose(); g = grab(); out.carried = B.slots.map((o, j) => ({ dim: +(B.slotMats[j].color.r + B.slotMats[j].color.g + B.slotMats[j].color.b).toFixed(2), share: share(g, o, disp(B.slotMats[j])) })); H.up(); H.tick(3); } else out.carried = [{ noBag: true, share: 0 }];
        // delivered: each bag released on its shape sits in its silhouette, out of the hull
        A.toOrbit({ chase }); shmDockStage(11); H.tick(30); H.until(() => sh.m.camOff <= K.cam.settle, 8); H.tick(2); const m2 = sh.m;
        out.sits = [];
        for (let i = 0; i < 3; i++) { shmDockBagSnap(m2, i); H.until(() => m2.bagIn[i], 4); H.tick(4); H.pose();
          const bp = H.px(B.bags[i].getWorldPosition(new V())), sp = H.px(shmStW(m2, shmDockSlot(i, new V()), new V())), loc = B.station.worldToLocal(B.bags[i].getWorldPosition(new V()));
          out.sits.push({ i, in: !!m2.bagIn[i], off: Math.round(Math.hypot(bp.x - sp.x, bp.y - sp.y)), r: Math.round(dia(B.slots[i], K.bags.size * (K.bags.slotK || 1.08) / 2) / 2), clearHull: +(loc.x - shdHatchL.x - K.bags.size * K.bags.bagK * 0.5).toFixed(2) }); }
        return out;
      }, [chase, w + "x" + h]));
    }
    await resize(page, 1024, 768);
    console.log("DA30 " + JSON.stringify(rows));
    check("shuttle dock DA30 (v240 r3, A5; the critic): the three shapes on the rack AS DRAWN -- the rendered frame read back at each shape's place shows its own colour over most of its middle (idle, and dimmed but drawn while another bag is carried), each over the bag's floor (28 px; 40 on the iPad); a bag released on its shape sits in its silhouette (its middle inside the shape) and clear of the hull -- the iPad both ways, seat and chase",
      rows.length === 4 && rows.every(r => r.idle.every(s => s.share >= 0.6 && s.px >= (Math.min(...r.vp.split("x").map(Number)) >= 700 ? 40 : TK.floors.bag)   /* (the iPad by its short side: by width >= 820 the landscape phone, 844 wide, was held to the iPad's floor -- a fix of this check after the run) */) && r.carried && r.carried.every(s => s.share >= 0.6) && r.sits.length === 3 && r.sits.every(s => s.in && s.off <= s.r && s.clearHull >= 0)), JSON.stringify(rows));
  });

  // ---- DA31 (v240 r3; the critic). step 10: the berth's whole ring and the module unoccluded ------------------------------
  await sec("DA31", async () => {
    const rows = [];
    for (const [w, h] of VP4) {   // (2026-12-12, the parent: the phones cut; he plays on the iPad)
      await resize(page, w, h);
      for (const chase of [false, true]) rows.push(await page.evaluate(([chase, vp]) => {
        const L = window.__lp, A = window.__daH, H = window.__satH, B = shm.built.dock, K = TUNE.shuttle.mission.dock, V = THREE.Vector3, out = { vp, chase };
        A.toOrbit({ chase }); shmDockStage(10); H.tick(30); H.until(() => sh.m.camOff <= K.cam.settle, 8); H.tick(Math.ceil(K.wingFade.inT * 60) + 4); H.pose(); const m = sh.m;
        // (the arm, his tool, found by its own name up the tree -- getObjectByName on his model missed it, the arm is not under it)
        const isArm = (x) => { for (let p = x; p; p = p.parent) if (p.name === "shmArm") return true; return false; }, ship = new Set(); L.vehicleModel.traverse(o => ship.add(o));
        // (v240 r3, the parent's fade) a faded mesh is see-through only at or under `wingFade.op`; everything else drawn stops
        // a ray (the generic "transparent under 0.5" pass is gone); the berth's ring does not hide itself
        const faded = (x) => x === B.fade && x.material.opacity <= K.wingFade.op + 1e-3;
        const occOf = () => { const o = []; L.scene.traverse(x => { if (x.isMesh && H.drawn(x) && !isArm(x) && x !== B.module && x.material.blending !== THREE.AdditiveBlending && !faded(x)) o.push(x); }); return o; };
        let occ = occOf();
        const occAll = occ, occSt = occ.filter(x => !ship.has(x));
        const eye = L.camera.getWorldPosition(new V()), rc = new THREE.Raycaster(), sc = B.station.getWorldScale(new V()).x, br = null;
        const self = (x) => { const r = x.object.geometry.userData.idRange && x.object.geometry.userData.idRange.berth; return !!r && x.faceIndex * 3 >= r[0] && x.faceIndex * 3 < r[0] + r[1]; };
        const clear = (p, back) => { const d = p.clone().sub(eye), len = d.length(); rc.set(eye, d.normalize()); rc.near = 0; rc.far = Math.max(0, len - back); return rc.intersectObjects(occ, false).filter(x => !self(x)).length === 0; };
        const r = shmDockRect ? shmRectPx(false) : null; let ringSeen = 0, ringIn = 0;
        const R = K.module.r * K.module.berthR;
        for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, p = shmStW(m, new V(shdBerthL.x - 0.05, shdNodeY + Math.cos(a) * R, Math.sin(a) * R), new V());
          if (clear(p, (K.module.berthTube + 0.15) * sc)) ringSeen++; const q = H.px(p); if (!q.off && q.x >= r.x0 && q.x <= r.x1 && q.y >= r.y0 && q.y <= r.y1) ringIn++; }
        const mp = H.outlineObb(B.module); let modSeen = 0; for (const p of mp) if (clear(p, 0.08 * sc)) modSeen++;
        occ = occSt; let modSt = 0; for (const p of mp) if (clear(p, 0.08 * sc)) modSt++; occ = occAll;
        out.ring = ringSeen + "/16"; out.ringIn = ringIn + "/16"; out.module = modSeen + "/" + mp.length; out.moduleSt = modSt + "/" + mp.length; out.op = +(B.fade.visible ? B.fadeMat.opacity : 1).toFixed(2);
        // (the plant) the same rays with the fade switched off: the ring hidden -- the check sees the station's arms
        const was = K.wingFade.on; K.wingFade.on = false; H.tick(Math.ceil(K.wingFade.outT * 60) + 4); H.pose(); occ = occOf(); let off = 0;
        for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, p = shmStW(m, new V(shdBerthL.x - 0.05, shdNodeY + Math.cos(a) * R, Math.sin(a) * R), new V()); if (clear(p, (K.module.berthTube + 0.15) * sc)) off++; }
        K.wingFade.on = was; out.ringUnfaded = off + "/16";
        return out;
      }, [chase, w + "x" + h]));
    }
    await resize(page, 1024, 768);
    console.log("DA31 " + JSON.stringify(rows));
    const frac = (s) => +s.split("/")[0] / +s.split("/")[1], K_FADE_OP = await page.evaluate(() => TUNE.shuttle.mission.dock.wingFade.op);
    check("shuttle dock DA31 (v240 r3; the critic; the parent's fade): step 10, once the station's core, arms and panels have faded (to `wingFade.op`, and see-through only at or under it) -- the berth's ring unoccluded round its WHOLE circle (rays to 16 points on it, none stopped by anything drawn but the arm and the module) and all of it in the picture, and the module unoccluded -- nothing of the station over any of its box's corners or its middle, and his own bay's sills over at most one of them -- the iPad both ways, seat and chase; and with the fade switched off the same rays find the ring hidden on every screen (the plant)",
      rows.length === 4 && rows.every(r => r.op <= K_FADE_OP + 1e-3 && r.ring === "16/16" && r.ringIn === "16/16" && r.moduleSt === "9/9" && frac(r.module) >= 8 / 9 && frac(r.ringUnfaded) < 1), JSON.stringify(rows));
  });

  // ---- DA34 (v240 r3, the parent's fade). the faded core, arms and panels whole again after step 10, the house and a bang ---
  await sec("DA34", async () => {
    const r = await page.evaluate(() => {
      const L = window.__lp, A = window.__daH, H = window.__satH, B = shm.built.dock, K = TUNE.shuttle.mission.dock, F = K.wingFade;
      // (the station drawn whole: the full hull and lights shown, the faded mesh not; faded: the reverse, at `op`)
      const st = () => ({ op: +B.fadeMat.opacity.toFixed(2), fade: B.fade.visible, low: B.hullLow.visible && B.lightsLow.visible, full: B.hull.visible && B.lights.visible });
      const whole = (s) => s.full && !s.fade && !s.low, low = (s) => s.fade && s.low && !s.full && s.op <= F.op + 1e-3;
      const fadeIn = Math.ceil(F.inT * 60) + 4, fadeOut = Math.ceil(F.outT * 60) + 4, out = {};
      // the materials its own: nothing else on the station shares them
      let shared = 0; L.scene.traverse(o => { if (o.isMesh && o !== B.fade && o.material === B.fadeMat) shared++; });
      out.own = B.fadeMat !== B.hullMat && shared === 0;
      // before step 10: whole; in it: faded; its end (the next step): whole again within outT
      A.toOrbit({ chase: true }); shmDockStage(9); H.tick(fadeIn); out.before = st();
      shmDockStage(10); H.tick(fadeIn); out.during = st();
      shmDockStage(11); H.tick(fadeOut); out.after = st();
      // the house mid-fade: eased back, whole within outT (EDITED after its first run, in order to pass: it asked for whole
      // the frame after the press; the parent's spec is "ease back when it ends, on the house and on a bang")
      A.toOrbit({ chase: true }); shmDockStage(10); H.tick(fadeIn); out.houseIn = st(); H.press(el.skipBtn); H.up(); H.tick(fadeOut); out.house = st(); H.tick(60 * 3); out.houseLater = st();
      // a bang mid-fade: the station is not drawn while he is in pieces (DA5); whole once the bang is over (EDITED likewise:
      // it asked for whole within outT of the bang, while nothing of the act runs)
      A.toOrbit({ chase: true }); shmDockStage(10); H.tick(fadeIn); out.bangIn = st(); shBang(L.state.x, L.state.y, L.state.z); H.tick(2); out.bangDrawn = B.station.visible; H.until(() => !L.state.exploding, 20); H.tick(fadeOut); out.bang = st(); out.bangLater = st();
      // the hull's own material never touched
      out.hull = { op: B.hullMat.opacity, tr: B.hullMat.transparent };
      out.ok = out.own && whole(out.before) && low(out.during) && whole(out.after) && low(out.houseIn) && whole(out.house) && whole(out.houseLater) && low(out.bangIn) && !out.bangDrawn && whole(out.bang) && whole(out.bangLater) && out.hull.op === 1 && !out.hull.tr;
      return out;
    });
    console.log("DA34 " + JSON.stringify(r));
    check("shuttle dock DA34 (v240 r3, the parent's fade): the station's core, arms, panels, windows and lamps whole before step 10, faded to `wingFade.op` in it, whole again within `outT` of its end and of the house, and once a bang is over (the station not drawn while he is in pieces); their materials their own (shared with nothing else), the hull's own never touched", r.ok, JSON.stringify(r));
  });

  // ---- DA32 (v240 r3; the gap found in r2). the act's camera never inside the station or his ship, at any step's framing ---
  await sec("DA32", async () => {
    const rows = [];
    for (const [w, h] of VP4) {   // (2026-12-12, the parent: the phones cut; he plays on the iPad)
      await resize(page, w, h);
      rows.push(await page.evaluate((vp) => {
        const L = window.__lp, A = window.__daH, H = window.__satH, B = shm.built.dock, K = TUNE.shuttle.mission.dock, V = THREE.Vector3, out = { vp, inside: [], n: 0 };
        // inside a closed shape: most rays out of the eye meet a BACK face first (the shapes' sides forced double for the test)
        const inside = () => { const meshes = []; B.station.traverse(o => { if (o.isMesh && H.drawn(o)) meshes.push(o); }); L.vehicleModel.traverse(o => { if (o.isMesh && H.drawn(o)) meshes.push(o); });
          const sides = meshes.map(o => o.material.side); meshes.forEach(o => { o.material.side = THREE.DoubleSide; });
          const eye = L.camera.getWorldPosition(new V()), rc = new THREE.Raycaster(); let back = 0, hits = 0;
          for (const d of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1], [0.58, 0.58, 0.58], [-0.58, -0.58, 0.58]]) { rc.set(eye, new V(...d).normalize()); const hh = rc.intersectObjects(meshes, false)[0]; if (!hh || !hh.face) continue; hits++; const nrm = hh.face.normal.clone().transformDirection(hh.object.matrixWorld); if (nrm.dot(rc.ray.direction) > 0) back++; }
          meshes.forEach((o, i) => { o.material.side = sides[i]; }); return back >= 5; };
        const run = (tag) => { for (const chase of [false, true]) for (let n = 1; n <= 12; n++) { A.toOrbit({ chase }); if (n > 1) shmDockStage(n); H.tick(30); H.until(() => sh.m.camOff <= K.cam.settle, 8); H.tick(2); H.pose(); out.n++; if (inside()) out.inside.push(tag + ":" + (chase ? "chase" : "seat") + ":" + n); } };
        run("now");
        // planted: the eye put in the middle of the station's node (a camera truly inside) -- found. (r2's [55,-100] landscape
        // module view is NOT inside: its eye stands 22 m from every surface -- r2's "inside the hull" was wrong; its white
        // third was a near panel, now DA31's business)
        for (const chase of [false, true]) { A.toOrbit({ chase }); shmDockStage(10); H.tick(30); H.until(() => sh.m.camOff <= K.cam.settle, 8); H.tick(2); H.pose();
          const p0 = L.camera.position.clone(), c = shmStW(sh.m, new V(0, shdNodeY, 0), new V()); L.camera.parent ? L.camera.position.copy(L.camera.parent.worldToLocal(c.clone())) : L.camera.position.copy(c); L.camera.updateMatrixWorld(true);
          out.planted = (out.planted || 0) + (inside() ? 1 : 0); L.camera.position.copy(p0); L.camera.updateMatrixWorld(true); }
        return out;
      }, w + "x" + h));
    }
    await resize(page, 1024, 768);
    console.log("DA32 " + JSON.stringify(rows));
    check("shuttle dock DA32 (v240 r3): the act's camera is never inside the station or his ship (most rays out of the eye meeting a back face first) at any of the twelve steps' framings, the iPad both ways, seat and chase; an eye planted in the station's node IS found (seat and chase, every screen)",
      rows.length === 2 && rows.every(r => r.n === 24 && r.inside.length === 0 && r.planted === 2), JSON.stringify(rows));
  });

  // ---- DA33 (v240 r3). a finger carried over a step's end: what he sees while it is held, and the targets soon after it lifts
  await sec("DA33", async () => {
    const rows = [];
    for (const [w, h] of [[820, 1180], [1024, 768]]) {   // (2026-12-12, the parent: the phones cut; he plays on the iPad) -- the portrait moved off the 390x844 phone
      await resize(page, w, h);
      rows.push(await page.evaluate((vp) => {
        const L = window.__lp, A = window.__daH, H = window.__satH, K = TUNE.shuttle.mission.dock, out = { vp, runs: [] };
        for (const n of [2, 10]) {
          A.toOrbit({ chase: true }); shmDockStage(n); H.tick(30); H.until(() => sh.m.camOff <= K.cam.settle, 8); H.tick(2); const m = sh.m, k = m.k, i0 = k.i; mk.noLadder = true;
          // his gesture to the step's end, the finger NOT lifted; then held through the payoff into the next step
          const g = A.stepGen({ speed: 8, maxT: 1e9 }, { touches: 0 }); let f = 0, last = null;
          for (let v = g.next(); !v.done && f < 60 * 20; v = g.next(), f++) { if (v.value && v.value.a === "up") break; if (v.value) last = v.value; H.apply(v.value); L.update(1 / 60); if (k.i !== i0 || k.phase !== "do") break; }
          let held = 0, empty = 0; const r = shmRectPx(false);
          for (let t = 0; t < 60 * 8 && k.i === i0; t++) { L.update(1 / 60); }
          for (let t = 0; t < 60 * 2; t++) { L.update(1 / 60); H.pose(); held++; const q = H.px(shmStW(m, new THREE.Vector3(0, shdNodeY, 0), new THREE.Vector3())); if (q.off || q.x < r.x0 || q.x > r.x1 || q.y < r.y0 || q.y > r.y1) empty++; }
          const stillDown = !!state.touching, key = k.rows[k.i] && k.rows[k.i].key;
          H.up(); const tUp = m.T; let shown = -1;
          for (let t = 0; t < 60 * 10; t++) { L.update(1 / 60); const ts = H.targets(); if (ts.some(q => !q.off) || (key === "park" && mk.cue && mk.cue.kind)) { shown = +(m.T - tUp).toFixed(2); break; } }
          mk.noLadder = false;
          out.runs.push({ from: n, to: key, stillDown, held, empty, shown });
        }
        return out;
      }, w + "x" + h));
    }
    await resize(page, 1024, 768);
    console.log("DA33 " + JSON.stringify(rows));
    check(`shuttle dock DA33 (v240 r3): a finger held over a step's end into the next (step 2 into 3, step 10 into 11): while it is held the station stays in the picture he can see (never an empty picture), and once it lifts the next step's targets (the park's cue) appear within passiveCapS (${TK.passiveCapS} s) -- portrait phone and iPad`,
      rows.every(r => r.runs.length === 2 && r.runs.every(x => x.stillDown && x.held > 0 && x.empty === 0 && x.shown >= 0 && x.shown <= TK.passiveCapS)), JSON.stringify(rows));
  });

  // ---- DA25 (v240 r2, A4). every hold, held pull and capped drag BY TOUCHES: his first touch to its latch, in briskS -------
  await sec("DA25", async () => {
    await resize(page, 1024, 768);
    const r = await page.evaluate(() => {
      const L = window.__lp, A = window.__daH, H = window.__satH, out = [];
      for (const chase of [true, false]) for (const n of [1, 2, 3, 5, 6, 7, 8, 10, 12]) {
        A.toOrbit({ chase }); if (n > 1) shmDockStage(n); H.tick(30); H.until(() => sh.m.camOff <= TUNE.shuttle.mission.dock.cam.settle, 8); H.tick(2);
        const m = sh.m, k = m.k, i0 = k.i; mk.noLadder = true;
        const g = A.stepGen({ speed: 8, maxT: 1e9 }, { touches: 0 }); let f = 0, f0 = -1, fEnd = -1;
        for (let v = g.next(); !v.done && f < 60 * 30; v = g.next(), f++) {
          if (v.value && v.value.a === "down" && f0 < 0) f0 = f;
          H.apply(v.value); L.update(1 / 60);
          if (k.i !== i0 || k.phase !== "do" || k.fin) { fEnd = f; break; }
        }
        H.up(); mk.noLadder = false;
        out.push({ n, key: k.rows[i0].key, chase, s: f0 >= 0 && fEnd >= 0 ? +((fEnd - f0 + 1) / 60).toFixed(2) : -1 });
      }
      return out;
    });
    console.log("DA25 " + JSON.stringify(r));
    check(`shuttle dock DA25 (v240 r2, A4): every hold, held pull and capped drag timed by touches -- a competent finger (8 px a frame) from its first touch to the step's latch -- in at most briskS (${TK.briskS} s): the approach, the lock, the park, the arc, the cross (drag to the snap AND the creep), the hooks, the hatch, the module's carry, the undock; iPad, seat and chase`,
      r.length === 18 && r.every(o => o.s > 0 && o.s <= TK.briskS + 1e-9), JSON.stringify(r));
  });

  // ---- DA26 (v240 r2). step 1: the station and the path's far end inside the picture he can see, from the first frame ----
  await sec("DA26", async () => {
    const rows = [];
    for (const [w, h] of VP4) {   // (2026-12-12, the parent: the phones cut; he plays on the iPad)
      await resize(page, w, h);
      for (const chase of [false, true]) for (const held of [false, true]) rows.push(await page.evaluate(([chase, vp, held]) => {
        const L = window.__lp, A = window.__daH, H = window.__satH, out = { vp, chase, held, n: 0, bad: 0, first: null, small: 0, minPx: 1e9 };
        // (v240 r3, the law-reviewer: and with a finger already down as orbit begins, carried in from the flight)
        if (held) { H.down(innerWidth * 0.5, innerHeight * 0.45); }
        A.toOrbit({ chase }); const m = sh.m;
        // what he can aim at: the station's own size on the screen, or its marker's while it is drawn (the larger)
        const B = shm.built.dock, V = THREE.Vector3, aimPx = () => { const c = shmStW(m, new V(0, 0, 0), new V()), q = H.px(c), u = new V().setFromMatrixColumn(L.camera.matrixWorld, 1).normalize(); let st = 0;
          const top = shmStW(m, new V(0, shdCoreY + TUNE.shuttle.mission.dock.station.node, 0), new V()), qt = H.px(top); if (!q.off && !qt.off) st = Math.hypot(qt.x - q.x, qt.y - q.y);
          let mk = 0; if (B.aimMark && B.aimMark.visible && B.aimMark.material.opacity > 0.3) { const a = B.aimMark.getWorldPosition(new V()), qa = H.px(a), qb = H.px(a.clone().addScaledVector(u, B.aimMark.scale.y * 0.5)); if (!qa.off && !qb.off) mk = 2 * Math.hypot(qb.x - qa.x, qb.y - qa.y); }
          return Math.max(st, mk); };
        for (let f = 0; f < 60 * 3; f++) {
          H.tick(1); H.pose(); if (m.k.i !== 0 || m.k.fin) break;
          { const a = aimPx(); out.minPx = Math.min(out.minPx, Math.round(a)); if (a < (TUNE.shuttle.mission.dock.approach.aimPx || 1e9)) out.small++; }
          if (!document.querySelector("#mkStrip") || getComputedStyle(document.querySelector("#mkStrip")).display === "none") continue;
          const r = shmRectPx(false), pp = shmDockPathPts(m), st = H.px(shmStW(m, new THREE.Vector3(0, 0, 0), new THREE.Vector3())), end = H.px(pp[pp.length - 1]);
          for (const [nm, q] of [["station", st], ["end", end]]) { out.n++; if (q.off || q.x < r.x0 || q.x > r.x1 || q.y < r.y0 || q.y > r.y1) { out.bad++; if (!out.first) out.first = { f, nm, x: Math.round(q.x), y: Math.round(q.y), r: [r.x0, r.y0, r.x1, r.y1].map(Math.round) }; } }
        }
        if (held) H.up();
        return out;
      }, [chase, w + "x" + h, held]));
    }
    await resize(page, 1024, 768);
    console.log("DA26 " + JSON.stringify(rows));
    check("shuttle dock DA26 (v240 r2, the critic): step 1 -- the station (its dot at the start) and the path's far end inside the picture he can see (below the strip, inside the dials and the frame) on every frame from the step's first, 3 s, the iPad both ways, seat and chase; (v240 r3) and on every one of those frames something to aim at at least `approach.aimPx` (60 px) -- the station itself or its glowing marker; and all of it again with a finger already down as orbit begins",
      rows.length === 8 && rows.every(r => r.n >= 100 && r.bad === 0 && r.small === 0), JSON.stringify(rows));
  });

  // ---- DA27 (v240 r2). step 6: a handle ring on his cross; snapped, his cross on the station's -----------------------------
  await sec("DA27", async () => {
    const rows = [];
    for (const [w, h] of VP4) {   // (2026-12-12, the parent: the phones cut; he plays on the iPad)
      await resize(page, w, h);
      rows.push(await page.evaluate((vp) => {
        const L = window.__lp, A = window.__daH, H = window.__satH, K = TUNE.shuttle.mission.dock.cross, out = { vp };
        A.toOrbit({ chase: true }); shmDockStage(6); H.tick(30); H.until(() => sh.m.camOff <= TUNE.shuttle.mission.dock.cam.settle, 8); H.tick(2); const m = sh.m;
        const ctr = (sel) => { const e = document.querySelector(sel); if (!e) return null; const b = e.getBoundingClientRect(); return b.width > 0 ? { x: b.x + b.width / 2, y: b.y + b.height / 2, w: b.width } : null; };
        const hr = ctr("#mkSight .hx .hr"), hx = ctr("#mkSight .hx .xL");
        out.ring = hr && hx ? { on: getComputedStyle(document.querySelector("#mkSight .hx .hr")).display !== "none", off: Math.round(Math.hypot(hr.x - hx.x, hr.y - hx.y)), w: Math.round(hr.w), crossW: Math.round(hx.w) } : null;
        const g = A.stepGen({ speed: 8, maxT: 1e9 }, { touches: 0 }); let f = 0;
        for (let v = g.next(); !v.done && f < 60 * 12 && !m.snapped; v = g.next(), f++) { H.apply(v.value); L.update(1 / 60); }
        H.up(); H.tick(Math.round(K.snapT * 60) + 6);
        const a = ctr("#mkSight .hx .xL"), b = ctr("#mkSight .stX .xL");
        out.snapped = m.snapped; out.d = a && b ? +Math.hypot(a.x - b.x, a.y - b.y).toFixed(1) : -1;
        return out;
      }, w + "x" + h));
    }
    await resize(page, 1024, 768);
    console.log("DA27 " + JSON.stringify(rows));
    check("shuttle dock DA27 (v240 r2): step 6 -- a handle ring drawn round his yellow cross (centred on it, wider than it), as on every other drag in the act; and snapped, his cross sits on the station's cross within 3 px -- the iPad both ways",
      rows.length === 2 && rows.every(r => r.ring && r.ring.on && r.ring.off <= 2 && r.ring.w > r.ring.crossW && r.snapped && r.d >= 0 && r.d <= 3), JSON.stringify(rows));
  });

  // ---- DA28 (v240 r2). step 7: the hooks read -- none under the hold ring once the hold has begun -------------------------
  await sec("DA28", async () => {
    const rows = [];
    for (const [w, h] of VP4) {   // (2026-12-12, the parent: the phones cut; he plays on the iPad)
      await resize(page, w, h);
      for (const chase of [false, true]) rows.push(await page.evaluate(([chase, vp]) => {
        const A = window.__daH, H = window.__satH, K = TUNE.shuttle.mission.dock, out = { vp, chase };
        A.toOrbit({ chase }); shmDockStage(7); H.tick(30); H.until(() => H.targets().some(t => !t.off), 8); H.tick(2); const m = sh.m;
        const under = () => { const e = document.querySelector("#mkCueHold"); if (!e || e.classList.contains("mkHidden") || getComputedStyle(e).display === "none") return { ring: false, n: 0 };
          const b = e.querySelector(".edge").getBoundingClientRect(), c = { x: b.x + b.width / 2, y: b.y + b.height / 2 }, R = b.width / 2;
          let n = 0; const closed = Math.min(K.hooks.n, Math.floor(m.hooks * K.hooks.n + 1e-9));
          for (let i = 0; i < closed; i++) { const a = i / K.hooks.n * Math.PI * 2, q = H.px(shmStW(m, new THREE.Vector3(Math.cos(a) * K.hooks.r, -K.station.portTube, Math.sin(a) * K.hooks.r), new THREE.Vector3())); if (!q.off && Math.hypot(q.x - c.x, q.y - c.y) < R) n++; }
          return { ring: true, n, closed }; };
        const t = H.targets().find(q => !q.off) || H.centre(); H.down(t.x, t.y);
        H.until(() => m.hooks >= 0.5, 8); out.six = under();
        H.until(() => m.hooks >= 1 || m.k.phase !== "do", 8); out.twelve = under(); H.up(); H.tick(2);
        return out;
      }, [chase, w + "x" + h]));
    }
    await resize(page, 1024, 768);
    console.log("DA28 " + JSON.stringify(rows));
    check("shuttle dock DA28 (v240 r2, the critic): step 7 -- once the hold has begun, no closed hook under the hold ring (its dark edge included), at six of twelve and at all twelve; the iPad both ways, seat and chase",
      rows.length === 4 && rows.every(r => r.six.n === 0 && r.twelve.n === 0 && (!r.six.ring || r.six.closed >= 6)), JSON.stringify(rows));
  });

  // ---- DA29 (v240 r2). step 10: the berth's ring seen; the ghost hand never covers the path --------------------------------
  await sec("DA29", async () => {
    const rows = [];
    for (const [w, h] of VP4) {   // (2026-12-12, the parent: the phones cut; he plays on the iPad)
      await resize(page, w, h);
      for (const chase of [false, true]) rows.push(await page.evaluate(([chase, vp]) => {
        const H = window.__satH, A = window.__daH, K = TUNE.shuttle.mission.dock, out = { vp, chase };
        A.toOrbit({ chase }); shmDockStage(10); H.tick(30); H.until(() => sh.m.camOff <= K.cam.settle, 8); H.tick(2); H.pose(); const m = sh.m;
        const bc = shmStW(m, new THREE.Vector3(shdBerthL.x - 0.05, shdNodeY, 0), new THREE.Vector3());
        // (the ring as drawn: across its outer edge)
        { const R = (K.module.r * (K.module.berthR || 1.05) + (K.module.berthTube || 0.18)) * shm.built.dock.station.getWorldScale(new THREE.Vector3()).x, q = H.px(bc); let d = 0;
          for (const col of [0, 1]) { const u = new THREE.Vector3().setFromMatrixColumn(window.__lp.camera.matrixWorld, col).normalize(); for (const sg of [-1, 1]) { const p = H.px(bc.clone().addScaledVector(u, sg * R)); if (!q.off && !p.off) d = Math.max(d, 2 * Math.hypot(p.x - q.x, p.y - q.y)); } }
          out.berthPx = Math.round(d); }
        const pp = shmDockPolyPx(shmDockModPts(m)); let len = 0; if (pp) for (let i = 1; i < pp.length; i++) len += Math.hypot(pp[i].x - pp[i - 1].x, pp[i].y - pp[i - 1].y);
        m.k.idle = TUNE.shuttle.mission.kit.ladder.t3 + 0.01; H.tick(20);
        const hb = document.querySelector("#mkGhost .hand"), b = hb && hb.getBoundingClientRect();
        out.path = Math.round(len); out.hand = b ? Math.round(Math.max(b.width, b.height)) : -1;
        return out;
      }, [chase, w + "x" + h]));
    }
    await resize(page, 1024, 768);
    console.log("DA29 " + JSON.stringify(rows));
    const C = TK.station.colors, apart = (a, b) => { const d = [16, 8, 0].map(s => ((a >> s) & 255) - ((b >> s) & 255)); return Math.hypot(...d) > 120; };
    const palette = Object.values(await page.evaluate(() => TUNE.palette));
    check("shuttle dock DA29 (v240 r2, the critic): step 10 -- the berth's ring at least the module's floor across (44 px) on the iPad both ways, seat and chase, in a palette colour well apart from the docking ring's cyan and green; and the ghost hand never covers the whole path (the path drawn at least twice the hand)",
      rows.length === 4 && rows.every(r => r.berthPx >= TK.floors.module && r.hand > 0 && r.path >= 2 * r.hand) && palette.includes(C.berth) && apart(C.berth, C.port) && apart(C.berth, C.lock) && apart(C.berth, 0x5ff1ff) && apart(C.berth, 0x36c46a), JSON.stringify({ rows, berth: C.berth.toString(16) }));
  });

  check("shuttle dock: no page errors", errors.length === 0, JSON.stringify(errors.slice(0, 5)));
  await page.close();
};
module.exports.daInstall = daInstall;
module.exports.daSetup = daSetup;
