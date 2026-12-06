"use strict";
// THE NOISY DRIVE: a four-year-old's hand, through New York, five minutes of driving.
//
// One finger on the glass, portrait, from the driving seat, 60 frames a second of game time, every touch seen by the
// page before the frame it is for. From the command line by the browser's own touch input (CDP
// Input.dispatchTouchEvent -> the page's pointer handlers -> input.js), which Chrome hands over on its own 60 Hz frame
// clock, so a drive takes about real time; NOISY_PACED=1 also paces it to the wall clock, as every run before SPEED
// did. In the harness the same touches are dispatched in the page (input "page", ~40 s), held frame-identical to the
// real ones by scripts/noisy_prove.js.
// The hand is noisy on purpose:
//   - every drag wobbles by up to +-15% of the car's drag range (a tremor of a
//     few hertz, on both axes);
//   - every 12-30 s the finger comes off the glass for 300 ms and goes back
//     down wherever it lands, then finds its drag again;
//   - after a turn or the way in, half the time it stays down 1-3.5 s;
//   - every 8-20 s it overshoots: for a second it swings 35-45% of the range
//     PAST where it meant to be (held full, further out; meaning straight,
//     either way) -- and letting go of a turn, half the time it swings past the
//     middle the other way.
// What it MEANS to do: straight on down the motorway, take New York's way in
// by holding right at the gantry, then in the city hold a FULL turn at five
// junctions (alternating sides where it can), and otherwise just drive -- the
// finger down and meaning straight -- until the way out takes it back to the
// motorway. After that, straight on until the five minutes are up.
//
// Every event is logged with the real clock and the game clock: every junction
// passed, what the hand meant and what the car did; every lift and overshoot;
// the way in and the way out; every bang, touch of traffic, wall, and every
// time he leaves the road. The verdict is the log: an unintended turn, a
// missed turn, a bang.
//
//   [NOISY_VEH=cybertruck] node scripts/noisy_drive.js [seconds=300] [seed=1] [root]
//   NOISY_STEP=4 ...                       at that speed step (0 is the slowest)
//   NOISY_VEH=corvette NOISY_BOOST=1 ...   (v159) the finger also dragged UP the whole way, so the
//                                          Corvette's booster burns -- wobble and lifts as ever
//   NOISY_CITY=ldn ...                     (v198) through LONDON instead, keeping left: started on the
//                                          way in from its airport, the same five held turns, and the
//                                          way out is back on to the airport road (London's goal)
// or, from the harness: require("./noisy_drive")({ newPage, check }).
const fs = require("fs"), path = require("path");

const FPS = 60;

// a seeded stream for the hand, never the game's
function mulberry(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// (SPEED) the finger IN THE PAGE (input "page"), installed once per page (page.evaluate(fakeTouchInstall)) and used by
// noisy_drive's drive and shuttle_checks' noisy flights alike:
// the same touches as Chrome's own touch input makes of them, as DOM events -- pointerdown then touchstart on what is
// under the finger; every move a pointermove then a touchmove to the element it went down on (a touch is captured there
// implicitly); a lift a pointerup, lostpointercapture, pointerout, touchend -- dispatched in the frame's own evaluate,
// before it steps. Untrusted events: setPointerCapture on them throws (input.js catches it) and Chrome's rAF alignment
// and coalescing are not in it -- why noisy_prove.js and shuttle_trace.js compare it, frame for frame, with real CDP
// touches.
function fakeTouchInstall() {
  if (window.__fakeTouch) return;
  window.__fakeTouch = (evs) => {
    const F = window.__ndF || (window.__ndF = { id: 1, tgt: null, x: 0, y: 0 });
    const pe = (type, x, y, buttons, button) => new PointerEvent(type, { bubbles: true, cancelable: true, composed: true, view: window,
      pointerId: F.id, pointerType: "touch", isPrimary: true, clientX: x, clientY: y, screenX: x, screenY: y, width: 16, height: 16,
      pressure: buttons ? 0.5 : 0, buttons, button });
    const te = (type, x, y, live) => {
      const t = new Touch({ identifier: 0, target: F.tgt, clientX: x, clientY: y, screenX: x, screenY: y, pageX: x, pageY: y, radiusX: 8, radiusY: 8, force: 1 });
      return new TouchEvent(type, { bubbles: true, cancelable: true, composed: true, view: window, touches: live ? [t] : [], targetTouches: live ? [t] : [], changedTouches: [t] });
    };
    for (const e of evs) {
      if (e.type === "touchStart") {
        F.tgt = document.elementFromPoint(e.x, e.y) || document.body; F.x = e.x; F.y = e.y;
        F.tgt.dispatchEvent(pe("pointerover", e.x, e.y, 1, -1)); F.tgt.dispatchEvent(pe("pointerdown", e.x, e.y, 1, 0));
        F.tgt.dispatchEvent(te("touchstart", e.x, e.y, true));
      } else if (e.type === "touchMove") {
        if (!F.tgt) continue;
        F.x = e.x; F.y = e.y;
        F.tgt.dispatchEvent(pe("pointermove", e.x, e.y, 1, -1)); F.tgt.dispatchEvent(te("touchmove", e.x, e.y, true));
      } else if (F.tgt) {
        const t = F.tgt;
        t.dispatchEvent(pe("pointerup", F.x, F.y, 0, 0)); t.dispatchEvent(pe("lostpointercapture", F.x, F.y, 0, -1));
        t.dispatchEvent(pe("pointerout", F.x, F.y, 0, -1)); t.dispatchEvent(te("touchend", F.x, F.y, false));
        F.tgt = null; F.id++;
      }
    }
  };
}

// (SPEED, C2) THE FINGER for any module's frame loop (titan_checks' and track_checks' noisy fingers): the same touches,
// by real CDP touch events or dispatched in the page, and either way every touch seen by the page before the frame it
// is for. makeFinger(page, { input, paced }) -> await f.init(); per frame: f.pace(frame) (only if paced: the real
// clock, as before SPEED), f.send(type, x, y) for each touch, then the frame's own evaluate takes f.args() and first
// does `await window.__ndArrive(...args)`; at the end f.stats() says how many frames waited and how many stepped
// without a touch they were owed (a timeout: the check must hold it to 0). What the page is owed is what Chrome would
// hand it: every press and lift, every move that changes the finger's place (none for a move to where it is).
function fingerPageInstall() {
  if (!window.__ndIn) {
    const IN = window.__ndIn = { down: 0, up: 0, moves: 0, x: NaN, y: NaN, waits: 0, timeouts: 0 };
    const at = (e) => { IN.x = Math.round(e.clientX); IN.y = Math.round(e.clientY); };
    window.addEventListener("pointerdown", (e) => { IN.down++; at(e); }, true);
    window.addEventListener("pointermove", (e) => { IN.moves += e.getCoalescedEvents ? Math.max(1, e.getCoalescedEvents().length) : 1; at(e); }, true);
    window.addEventListener("pointerup", () => { IN.up++; }, true);
    window.addEventListener("pointercancel", () => { IN.up++; }, true);
  }
  window.__ndArrive = async (evs, want, wait) => {
    if (evs && evs.length) window.__fakeTouch(evs);
    const IN = window.__ndIn, ok = () => IN.down >= want.down && IN.up >= want.up && IN.moves >= want.moves && (!want.pos || (IN.x === want.x && IN.y === want.y));
    if (ok()) return;
    if (wait) { IN.waits++; const t0 = Date.now(); while (!ok() && Date.now() - t0 < 3000) await new Promise(r => setTimeout(r, 1)); }
    if (!ok()) IN.timeouts++;
  };
}
function makeFinger(page, { input = "page", paced = false, sync = true } = {}) {
  let cdp = null, want = null, IN0 = null, t0 = 0;
  const pend = [];
  return {
    input, paced,
    async init() {
      await page.evaluate(fakeTouchInstall); await page.evaluate(fingerPageInstall);
      if (input === "cdp") cdp = await page.context().newCDPSession(page);
      IN0 = await page.evaluate(() => Object.assign({}, window.__ndIn));
      want = { down: IN0.down, up: IN0.up, moves: IN0.moves, pos: false, x: 0, y: 0 };
      t0 = Date.now();
    },
    async pace(frame) {
      if (!paced) return;
      const due = t0 + frame * 1000 / 60, now = Date.now();
      if (due > now) await new Promise(r => setTimeout(r, due - now));
    },
    async send(type, x, y) {
      if (type === "touchEnd") {
        want.up++; want.pos = false;
        if (input === "page") { pend.push({ type }); return; }
        return cdp.send("Input.dispatchTouchEvent", { type, touchPoints: [] });
      }
      const nx = Math.round(x), ny = Math.round(y);
      if (type === "touchStart") { want.down++; want.pos = true; want.x = nx; want.y = ny; }
      else { if (want.pos && nx === want.x && ny === want.y) return; want.moves++; want.pos = true; want.x = nx; want.y = ny; }
      if (input === "page") { pend.push({ type, x: nx, y: ny }); return; }
      return cdp.send("Input.dispatchTouchEvent", { type, touchPoints: [{ x: nx, y: ny, id: 1, radiusX: 8, radiusY: 8, force: 1 }] });
    },
    // (sync false: the old send-then-step, nothing waited for -- for measuring only; its timeouts say what it missed)
    args() { return [pend.splice(0), Object.assign({}, want), input === "cdp" && sync]; },
    // the touches sent after the last frame (a final lift), delivered and waited for
    async flush() { await page.evaluate(async (a) => window.__ndArrive(...a), this.args()); },
    async stats() {
      const n = await page.evaluate(() => Object.assign({}, window.__ndIn));
      if (cdp) await cdp.detach().catch(() => {});
      return { input, paced, sync, inputWaits: n.waits - IN0.waits, inputTimeouts: n.timeouts - IN0.timeouts };
    },
  };
}

// In the page, once: the probe the driver reads each frame, and one frame.
function install() {
  const L = window.__lp, st = L.state;
  L.noRender = true;
  // (SPEED) what the page has really been handed of the finger, counted as shuttle_checks counts it (shbInstall):
  // Chrome hands a touch's pointer events over on its own frame clock (rAF-aligned), not when the CDP call returns,
  // so the driver waits, before each frame, until every touch sent for it has arrived -- a frame's input is then the
  // same whatever the machine's load or pace, and the real clock is no longer needed to give Chrome time to deliver.
  if (!window.__ndIn) {
    const IN = window.__ndIn = { down: 0, up: 0, moves: 0, x: NaN, y: NaN, waits: 0, timeouts: 0 };
    const at = (e) => { IN.x = Math.round(e.clientX); IN.y = Math.round(e.clientY); };
    window.addEventListener("pointerdown", (e) => { IN.down++; at(e); }, true);
    window.addEventListener("pointermove", (e) => { IN.moves += e.getCoalescedEvents ? Math.max(1, e.getCoalescedEvents().length) : 1; at(e); }, true);
    window.addEventListener("pointerup", () => { IN.up++; }, true);
    window.addEventListener("pointercancel", () => { IN.up++; }, true);
  }
  window.__ndTrace = null;
  window.__nd = {
    setup(where) {
      if (window.__ndCity === "ldn") {
        // (v198) London: on the way in from its airport, as a car started there stands
        L.api.skipScreens(); L.api.setVehicle(window.__ndVeh || "car"); L.ldStart();
        for (let i = 0; i < 10; i++) L.update(1 / 60);
        L.spdReset(); L.api.setView(false);
        if (window.__ndStep !== undefined) st.speedStep = window.__ndStep;
        window.__nd.prev = null;
        return { width: innerWidth, height: innerHeight, dragPx: L.CAR.dragRangeX * innerWidth,
                 dragYPx: L.TUNE.dragRangeY * Math.min(innerWidth, innerHeight), gantryS: 0, c: 1, fullSteer: L.CAR.fullSteer,
                 liftGrace: L.CAR.liftGrace, centreBelow: L.CAR.centreBelow, ldn: true };
      }
      L.api.skipScreens(); L.api.setVehicle(window.__ndVeh || "car"); L.api.spawnAt(0, 0);   // NOISY_VEH=cybertruck (v146) drives it in the Cybertruck
      for (let i = 0; i < 10; i++) L.update(1 / 60);
      L.spdReset(); L.api.setView(false);
      if (window.__ndStep !== undefined) st.speedStep = window.__ndStep;   // NOISY_STEP=<i>: at that speed step
      const rec = L.streets.cities.ny.ramps.inFar, g = rec.gantry, c = g.c;
      const s0 = g.s - c * where;
      const q = L.hwySampleAt(s0), lat = c * (L.HW.medianW / 2 + L.HW.laneW * 0.5);
      st.x = q.x - q.fz * lat; st.z = q.z + q.fx * lat; st.y = q.y; st.heading = Math.atan2(-q.fx * c, -q.fz * c);
      st.speed = L.CAR.cruise; st.exploding = false;
      L.car.yield = 1; L.car.steer = 0; L.car.onSpurRoad = false; L.car.spurRec = null; L.stPlan.road = null; L.stPlan.turn = null;
      // he is not dropped into traffic: nothing within a few hundred metres to start
      for (const t of L.highway.traffic) if (t.alive && Math.abs(t.s - s0) < 300) { t.alive = false; t.respawn = 3; }
      window.__nd.prev = null;
      return { width: innerWidth, height: innerHeight, dragPx: L.CAR.dragRangeX * innerWidth,
               dragYPx: L.TUNE.dragRangeY * Math.min(innerWidth, innerHeight), gantryS: g.s, c, fullSteer: L.CAR.fullSteer,
               liftGrace: L.CAR.liftGrace, centreBelow: L.CAR.centreBelow };
    },
    // one frame, and what the driver can see: where he is, the junction ahead
    // and its streets, his road, and the counters
    step() {
      // (SPEED) NOISY_FRAMES: the per-frame trace -- what the game READS of the finger this frame, and where he goes
      if (window.__ndTrace) {
        const f5 = v => typeof v === "number" ? +v.toFixed(5) : v;
        window.__ndTrace.push([st.touching ? 1 : 0, f5(st.ctrlBank), f5(st.ctrlPitch), f5(st.startX), f5(st.startY)].join(" "));
      }
      L.update(1 / 60);
      if (st.exploding) { st.explodeTimer = 0; L.update(1 / 60); }
      const P = L.stPlan, road = P.road;
      // the way out of the city: New York's on-ramp, or (v198) London's road to its airport
      const OUT = window.__ndCity === "ldn" ? L.ldn.roads.airport : L.streets.cities.ny.ramps.out;
      const n = L.hwyNearest(st.x, st.z);
      const out = {
        x: st.x, z: st.z, v: st.speed, h: st.heading, bank: st.ctrlBank, touching: st.touching,
        onStreet: !!L.car.onStreet, offRoad: L.car.offRoad, onRoad: !!L.car.onRoad, lat: L.car.lateral, spur: L.car.spurRec ? L.car.spurRec.to : null,
        road: road ? road.id : null, kind: road ? road.kind : null, city: road ? road.city : null,
        hwyLat: n.lateral, hwyS: n.s, hwyDir: Math.sign(-Math.sin(st.heading) * n.fx + -Math.cos(st.heading) * n.fz),
        crashes: L.flags.carCrashes || 0, walls: L.flags.wallHits || 0,
        ct: L.flags.cityTrafficHit || 0, ht: L.flags.hwyTrafficHit || 0, reds: L.flags.redsRun || 0,
        burning: !!(L.cv && L.cv.on), spent: L.car.spent || 0, relatch: +(L.car.relatch || 0).toFixed(2), onOut: road === OUT,
        onLine: !!P.onLine, holding: !!(L.car.road && L.car.road.holding), plan: P.turn ? (P.turn.held ? "held" : P.turn.forced ? "forced" : "straight") : null,
        steerIn: +(L.car.dbgSteer || 0).toFixed(2), cap: L.car.road && L.car.road.cap < 999 ? +L.car.road.cap.toFixed(1) : null,
      };
      // the junction ahead, as a four-year-old sees it: how far, and whether
      // there is a street to the left and to the right
      if (road && P.turn && P.turn.node && L.car.onStreet) {
        const node = P.turn.node, dir = P.dir;
        const p = L.stProject(road, st.x, st.z), toGo = dir > 0 ? road.len - p.s : p.s;
        const inArm = L.stArrivalArm(node, road, dir);
        const ch = inArm ? L.stChoices(node, inArm).filter(c => c.arm.road.kind === "grid") : [];
        out.jn = { id: node.id, toGo, left: ch.some(c => c.ang < -45 * Math.PI / 180 && c.ang > -135 * Math.PI / 180),
                   right: ch.some(c => c.ang > 45 * Math.PI / 180 && c.ang < 135 * Math.PI / 180),
                   straight: !!L.stStraight(ch), plan: P.turn.held ? "held" : P.turn.forced ? "forced" : "straight",
                   leadsOut: P.turn.arm.road === OUT };
      }
      // a junction passed: the road changed across a node -- which way did he go?
      if (window.__nd.prev && road && window.__nd.prev.road && road !== window.__nd.prev.road) {
        const a = window.__nd.prev, ax = a.hx, az = a.hz;
        const q = {}; L.stPointAt(road, P.dir > 0 ? 0 : road.len, P.dir, 0, q);
        // the planner's own measure (stArmAngle): + is a turn to his right
        const ang = Math.atan2(-q.fx * az + q.fz * ax, ax * q.fx + az * q.fz);
        out.passed = { from: a.road.id, to: road.id, fromKind: a.road.kind, toKind: road.kind, ang: +(ang * 180 / Math.PI).toFixed(0),
                       wasPlan: a.plan, node: a.node };
      }
      if (road) {
        const q = {}; L.stPointAt(road, P.dir > 0 ? road.len : 0, P.dir, 0, q);
        window.__nd.prev = { road, hx: q.fx, hz: q.fz, plan: P.turn ? (P.turn.held ? "held" : P.turn.forced ? "forced" : "straight") : null,
                             node: P.turn && P.turn.node ? P.turn.node.id : null };
      } else window.__nd.prev = null;
      out.dbg = P.dbg ? { ...P.dbg, node: P.turn && P.turn.node ? P.turn.node.id : null, yld: +(L.car.yield || 0).toFixed(2), hold: L.car.lastHeld } : null;
      out.lastTouch = L.stTraffic.lastTouch || null;
      if (window.__ndTrace) { const f5 = v => +v.toFixed(5); window.__ndTrace[window.__ndTrace.length - 1] += " | " + [f5(st.x), f5(st.y), f5(st.z), f5(st.heading), f5(st.speed), L.flags.carCrashes || 0].join(" "); }
      // the nearest city car, for the log when something is hit
      let nv = null, nd = 25;
      for (const v of L.stTraffic.list) { if (!v.alive) continue; const d = Math.hypot(v.wx - st.x, v.wz - st.z); if (d < nd) { nd = d; nv = v; } }
      if (nv) {
        const fx = -Math.sin(st.heading), fz = -Math.cos(st.heading), dx = nv.wx - st.x, dz = nv.wz - st.z;
        out.nearCar = { d: +nd.toFixed(1), ahead: +(dx * fx + dz * fz).toFixed(1), side: +(dx * -fz + dz * fx).toFixed(1), sp: +(nv.sp || 0).toFixed(1),
                        sameWay: +(nv.hx * fx + nv.hz * fz).toFixed(2), road: nv.road && nv.road.id, turning: !!nv.path, type: nv.type };
      }
      return out;
    },
  };
}

// The hand. `intent` is -1, 0 or +1 (left, straight, right) and it is what the
// finger MEANS; the drag it makes is that, plus the wobble, the overshoot and
// the lifts.
function makeHand(rand, geo) {
  const H = { down: false, ox: 0, oy: 0, x: 0, y: 0, intent: 0, target: 0, cur: 0, liftUntil: -1,
              overUntil: -1, overAmt: 0, nextLift: 12 + rand() * 18, nextOver: 8 + rand() * 12,
              ph: [rand() * 6.28, rand() * 6.28, rand() * 6.28, rand() * 6.28], f: [1.6 + rand() * 1.8, 2.7 + rand() * 1.5, 1.2 + rand() * 1.4, 3.1 + rand() * 1.2],
              reacquire: 0 };
  const base = { x: geo.width * 0.42, y: geo.height * 0.40 };
  // what the hand does this frame; returns the touch events to send
  H.frame = (t, log) => {
    const ev = [];
    // a lift: off the glass for 300 ms, then down again somewhere near where it was
    if (t >= H.nextLift && H.liftUntil < 0 && H.down) {
      H.liftUntil = t + 0.3; H.nextLift = t + 12 + rand() * 18;
      ev.push({ type: "touchEnd" }); H.down = false;
      log("lift", { ms: 300, meant: H.intent });
    }
    if (H.liftUntil >= 0 && t >= H.liftUntil) {
      H.liftUntil = -1;
      H.ox = base.x + (rand() - 0.5) * 40; H.oy = base.y + (rand() - 0.5) * 40;
      H.cur = 0; H.reacquire = t;                                   // it finds its drag again from here
      ev.push({ type: "touchStart", x: H.ox, y: H.oy }); H.down = true;
    }
    if (!H.down && H.liftUntil < 0) {                               // the first touch
      H.ox = base.x; H.oy = base.y; ev.push({ type: "touchStart", x: H.ox, y: H.oy }); H.down = true; H.cur = 0;
    }
    if (!H.down) return ev;
    // an overshoot: for a second it swings well past where it meant to be
    if (t >= H.nextOver && H.overUntil < 0) {
      H.overUntil = t + 1; H.nextOver = t + 8 + rand() * 12;
      // PAST where it means to be: held full, that is further out; meaning
      // straight, either way
      H.overAmt = (H.intent !== 0 ? H.intent : (rand() < 0.5 ? -1 : 1)) * (0.35 + rand() * 0.10);
      H.overFor = H.intent;
      log("overshoot", { by: +H.overAmt.toFixed(2), meant: H.intent });
    }
    if (H.overUntil >= 0 && t >= H.overUntil) H.overUntil = -1;
    // it is PAST where the hand means to be: when the hand means somewhere else,
    // that overshoot is over (one begun meaning straight pulled a new hold short)
    if (H.overUntil >= 0 && H.overFor !== H.intent) H.overUntil = -1;
    // the drag it is going for, reached over ~150 ms the way a hand moves
    H.target = H.intent;
    const k = Math.min(1, (1 / FPS) / 0.15);
    H.cur += (H.target - H.cur) * k;
    const over = H.overUntil >= 0 ? H.overAmt : 0;
    const wob = 0.15 * (0.6 * Math.sin(t * H.f[0] * 6.283 + H.ph[0]) + 0.4 * Math.sin(t * H.f[1] * 6.283 + H.ph[1]));
    const wobY = 0.15 * (0.6 * Math.sin(t * H.f[2] * 6.283 + H.ph[2]) + 0.4 * Math.sin(t * H.f[3] * 6.283 + H.ph[3]));
    // (NOISY_BOOST: dragged up past the booster's mark too, and wobbling about it)
    const dx = (H.cur + over + wob) * geo.dragPx, dy = (wobY - (geo.boostUp || 0)) * geo.dragYPx;
    ev.push({ type: "touchMove", x: H.ox + dx, y: H.oy + dy });
    H.lastDrag = (H.cur + over + wob);
    return ev;
  };
  // letting go of a turn: half the time it swings past the middle the other way
  H.release = (t, log) => {
    const was = H.intent; H.intent = 0;
    if (rand() < 0.5) { H.overUntil = t + 1; H.overAmt = -was * (0.35 + rand() * 0.10); H.overFor = 0; log("overshoot", { by: +H.overAmt.toFixed(2), meant: 0, onRelease: true }); }
  };
  return H;
}

// `paced` (NOISY_PACED=1): frame f is sent at t0 + f/60 s of the real clock, as every run before SPEED. Unset, frames go
// as fast as the page takes them. `sync` (default on; NOISY_SYNC=0 is the old send-and-step): each frame waits in the
// page until every touch sent for it has arrived. With it, paced and unpaced give the same frames (scripts/noisy_prove.js).
// `input` (NOISY_INPUT): "cdp", real touches through Chrome's input (CDP Input.dispatchTouchEvent), or "page", the
// same touches dispatched as DOM events in the frame's own evaluate (__ndFake).
async function drive(page, { seconds = 300, seed = 1, onLog, paced = !!+(process.env.NOISY_PACED || 0), sync = process.env.NOISY_SYNC !== "0", frames: traceFrames = !!process.env.NOISY_FRAMES, input = process.env.NOISY_INPUT || "cdp" } = {}) {
  await page.evaluate((v) => { window.__ndVeh = v; }, process.env.NOISY_VEH || "car");
  await page.evaluate((c) => { window.__ndCity = c; }, process.env.NOISY_CITY || "ny");
  if (process.env.NOISY_STEP !== undefined) await page.evaluate((k) => { window.__ndStep = k; }, +process.env.NOISY_STEP);
  await page.evaluate(install);
  if (input === "page") await page.evaluate(fakeTouchInstall);
  const cdp = await page.context().newCDPSession(page);
  const geo = await page.evaluate(() => window.__nd.setup(800));
  if (traceFrames) await page.evaluate(() => { window.__ndTrace = []; });
  geo.boostUp = process.env.NOISY_BOOST ? 0.75 : 0;
  const rand = mulberry(seed);
  // how long the finger stays down after a turn is done: its own stream, so a
  // seed drives the same streets it always did. Half the time it lets go at
  // once; half the time it stays down 1-3.5 s -- a turn done is spent (v128),
  // and the held finger must keep him on the new road, not steer him off it.
  const keepRand = mulberry(seed ^ 0x5eed);
  const keepFor = () => keepRand() < 0.5 ? 0 : 1 + keepRand() * 2.5;
  const log = [];
  let t = 0, simT = 0;
  const t0 = Date.now();
  const L = (type, info) => { const e = { real: +((Date.now() - t0) / 1000).toFixed(2), sim: +simT.toFixed(2), type, ...info }; log.push(e); if (onLog) onLog(e); };
  const hand = makeHand(rand, geo);
  const S = { phase: "motorway", turnsWanted: 5, turnsDone: 0, turn: null, lastTurnNode: null, sinceTurn: 99, prev: null,
              junctions: [], offRoad: false, lastSide: 1, late: 0, reachedOut: false };
  // what the page must have seen before the frame steps (sync): every press and lift sent, every move that changes
  // the finger's place (Chrome sends nothing for a move to where it already is, so neither is one owed), and the last place
  const IN0 = await page.evaluate(() => ({ down: window.__ndIn.down, up: window.__ndIn.up, moves: window.__ndIn.moves, timeouts: window.__ndIn.timeouts, waits: window.__ndIn.waits }));
  const want = { down: IN0.down, up: IN0.up, moves: IN0.moves, pos: false, x: 0, y: 0 };
  const pend = [];   // (input "page") this frame's touches, dispatched in its step's evaluate
  const send = async (e) => {
    if (e.type === "touchEnd") { want.up++; want.pos = false; if (input === "page") { pend.push({ type: "touchEnd" }); return; } return cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); }
    const nx = Math.round(e.x), ny = Math.round(e.y);
    if (e.type === "touchStart") { want.down++; want.pos = true; want.x = nx; want.y = ny; }
    else { if (want.pos && nx === want.x && ny === want.y) return; want.moves++; want.pos = true; want.x = nx; want.y = ny; }
    if (input === "page") { pend.push({ type: e.type, x: nx, y: ny }); return; }
    return cdp.send("Input.dispatchTouchEvent", { type: e.type, touchPoints: [{ x: nx, y: ny, id: 1, radiusX: 8, radiusY: 8, force: 1 }] });
  };
  if (geo.ldn) S.phase = "airport";
  L("start", { seed, seconds, where: geo.ldn ? "London, on the way in from its airport, its left lane" : "motorway, 800 m before New York's far gantry, inner lane" });
  const frames = seconds * FPS;
  for (let f = 0; f < frames; f++) {
    // real-clock pacing (paced): frame f is due at t0 + f/60 s
    if (paced) {
      const due = t0 + (f * 1000) / FPS, now = Date.now();
      if (due > now) await new Promise(r => setTimeout(r, due - now));
      else if (now - due > 50) S.late++;
    }
    t = f / FPS; simT = t;
    for (const e of hand.frame(t, L)) await send(e);
    // (v160) the hand's own record since the last turn it made: its longest lift, and how near
    // the middle its drag came while down -- what the turn rule reads as letting go
    S.hr = S.hr || { lift: 0, maxLift: 0, minDrag: Infinity };
    if (!hand.down) { S.hr.lift += 1 / FPS; S.hr.maxLift = Math.max(S.hr.maxLift, S.hr.lift); }
    else { S.hr.lift = 0; S.hr.minDrag = Math.min(S.hr.minDrag, Math.abs(hand.lastDrag || 0)); }
    const o = input === "page" ? await page.evaluate(([evs, want]) => {
      window.__fakeTouch(evs);
      const IN = window.__ndIn;   // (they are synchronous: anything not seen now never will be)
      if (!(IN.down >= want.down && IN.up >= want.up && IN.moves >= want.moves && (!want.pos || (IN.x === want.x && IN.y === want.y)))) IN.timeouts++;
      return window.__nd.step();
    }, [pend.splice(0), want]) : sync ? await page.evaluate(async (want) => {
      const IN = window.__ndIn, ok = () => IN.down >= want.down && IN.up >= want.up && IN.moves >= want.moves && (!want.pos || (IN.x === want.x && IN.y === want.y));
      if (!ok()) { IN.waits++; const t0 = Date.now(); while (!ok() && Date.now() - t0 < 3000) await new Promise(r => setTimeout(r, 1)); if (!ok()) IN.timeouts++; }
      return window.__nd.step();
    }, want) : await page.evaluate(() => window.__nd.step());
    // ---- what the hand means next
    if (S.phase === "airport") {
      // (v198) London: finger down meaning straight, along the airport road and into the grid
      if (o.onStreet && o.kind === "grid") { S.phase = "city"; L("way in", { took: "the airport road", road: o.road }); }
    } else if (S.phase === "motorway") {
      const along = (o.hwyS - geo.gantryS) * geo.c;
      if (along > -260 && hand.intent === 0 && !o.spur) { hand.intent = 1; L("hold", { side: "right", why: "New York's way in: the gantry", gantryIn: Math.round(-along) }); }
      if (o.spur === "nyCityInFar" && o.onStreet === false && hand.intent === 1 && S.inRampSince === undefined) S.inRampSince = t;
      if (S.inRampSince !== undefined && S.rampKeep === undefined) { S.rampKeep = keepFor(); if (S.rampKeep) L("keeps holding", { for: +S.rampKeep.toFixed(1), after: "the ramp" }); }
      if (S.inRampSince !== undefined && t > S.inRampSince + 1.2 + S.rampKeep && hand.intent === 1) { hand.release(t, L); L("let go", { why: "on the ramp" }); }
      if (o.onStreet && o.city === "ny") { S.phase = "city"; L("way in", { took: "nyCityInFar", road: o.road }); }
      if (along > 400 && !o.spur && !o.onStreet && S.phase === "motorway") { L("missed the way in", {}); S.phase = "after"; }
    } else if (S.phase === "city") {
      // a junction passed: what did he mean, what did the car do?
      if (o.passed && (o.passed.fromKind === "grid" || o.passed.toKind === "grid")) {
        const a = o.passed.ang, did = Math.abs(a) < 30 ? "straight" : Math.abs(a) > 150 ? "u-turn" : a > 0 ? "right" : "left";
        const meant = S.turn && S.turn.node === o.passed.node ? S.turn.side : "straight";
        const forced = o.passed.wasPlan === "forced";
        let verdict = "ok";
        if (meant === "straight" && did !== "straight") verdict = forced ? "ok (the road ended: taken round)" : "UNINTENDED TURN";
        // "clearly held": the finger itself at full (the rule's 70%) for most of
        // the approach -- its wobble and overshoots are real, and a hold the
        // hand MEANT but never reached is straight on, as the rule says
        const heldShare = meant !== "straight" && S.turn.appr ? +((S.turn.full || 0) / S.turn.appr).toFixed(2) : null;
        if (meant !== "straight" && did !== meant) verdict = heldShare >= 0.8 ? "MISSED TURN" : "not held full (" + Math.round(heldShare * 100) + "% of the approach): straight on, as the rule says";
        // (v160) the finger that took the LAST turn never let go -- by the HAND's own record since
        // that turn, no lift past liftGrace and the drag never back under centreBelow -- and the
        // game agrees (car.spent set the whole approach): one hold, no fresh steer, straight on,
        // as the rule says. Both must say so: the game alone would hide a spent that stuck.
        const neverLet = S.hr && S.hr.maxLift <= geo.liftGrace && S.hr.minDrag >= geo.centreBelow;
        if (verdict === "MISSED TURN" && S.turn && S.turn.spentAll && neverLet) verdict = "spent: the last turn's finger never let go, straight on, as the rule says";
        S.junctions.push({ meant, did, verdict });
        L("junction", { node: o.passed.node, meant, did, angle: a, plan: o.passed.wasPlan, verdict, ...(heldShare !== null ? { heldFull: heldShare } : {}) });
        if (S.turn && S.turn.node === o.passed.node) {
          if (did === meant) { S.turnsDone++; S.hr = null; }   // the hand's record starts again from a turn made
          S.lastTurnNode = o.passed.node;
          S.turn.done = t;
        }
        S.sinceTurn++;
      }
      // how much of the approach the finger was really at full (lifts under
      // the grace count as held: the rule does too)
      if (S.turn && S.turn.done === undefined && hand.intent !== 0 && o.jn && o.jn.id === S.turn.node && o.jn.toGo > 10) {
        S.turn.appr = (S.turn.appr || 0) + 1;
        S.turn.spentAll = (S.turn.spentAll === undefined || S.turn.spentAll) && !!o.spent;
        if (!hand.down || (hand.lastDrag || 0) * hand.intent >= geo.fullSteer) S.turn.full = (S.turn.full || 0) + 1;
      }
      // letting go once the turn is done and he is lined up with the new street
      if (S.turn && S.turn.done !== undefined && S.turn.keep === undefined) { S.turn.keep = keepFor(); if (S.turn.keep) L("keeps holding", { for: +S.turn.keep.toFixed(1), after: "the turn" }); }
      // (a finger kept down after a turn is no choice of the next junction; with
      // turns still to make and that junction leading out, it lets go in time)
      const leaving = S.turnsDone < S.turnsWanted && o.jn && o.jn.leadsOut && S.turn && o.jn.id !== S.turn.node && o.jn.toGo < 90;
      if (S.turn && S.turn.done !== undefined && hand.intent !== 0 && (t > S.turn.done + S.turn.lateBy + S.turn.keep || leaving)) {
        hand.release(t, L); L("let go", { why: "turned" }); S.turn = null; S.sinceTurn = 0;
      }
      // a held finger that has run out of junction (the turn was not possible)
      if (S.turn && S.turn.done === undefined && o.jn && o.jn.id !== S.turn.node && hand.intent !== 0) {
        hand.release(t, L); L("let go", { why: "passed that junction" }); S.turn = null;
      }
      // choose the next turn: a street that way, a block since the last one
      // (which junctions it turns at is up to the hand: a seed-dependent coin at
      // each one it could, so different seeds drive different streets)
      if (o.jn && o.jn.id !== S.coinFor) { S.coinFor = o.jn.id; S.coin = rand() < 0.55; }
      // ... but with turns still to make it does not drive out of the city
      if (o.jn && o.jn.leadsOut && S.turnsDone < S.turnsWanted) S.coin = true;
      if (!S.turn && S.coin && S.turnsDone < S.turnsWanted && o.jn && o.jn.id !== S.lastTurnNode && o.jn.toGo < 130 && o.jn.toGo > 45) {
        const want = rand() < 0.5 ? "left" : "right", other = want === "left" ? "right" : "left";
        const side = o.jn[want] ? want : o.jn[other] ? other : null;
        if (side) {
          // it starts holding somewhere in the block, not at a fixed mark
          S.turn = { node: o.jn.id, side, startAt: 30 + rand() * Math.min(80, o.jn.toGo - 30), lateBy: rand() * 0.4 };
          S.lastSide = side === "right" ? 1 : -1;
        }
      }
      if (S.turn && hand.intent === 0 && S.turn.done === undefined && o.jn && o.jn.id === S.turn.node && o.jn.toGo < S.turn.startAt) {
        hand.intent = S.turn.side === "right" ? 1 : -1;
        L("hold", { side: S.turn.side, why: `turn ${S.turnsDone + 1} of ${S.turnsWanted}`, junctionIn: Math.round(o.jn.toGo) });
      }
      if (geo.ldn && o.onOut && S.turnsDone >= S.turnsWanted && !S.reachedOut) { S.reachedOut = true; L("way out", { after: `${S.turnsDone} turns`, to: "the airport road" }); S.phase = "after"; }
      if (o.spur === "nyCityOut" || (!o.onStreet && S.turnsDone >= S.turnsWanted && o.kind === null && Math.abs(o.hwyLat) < 22 && o.spur === null)) {
        if (!S.reachedOut && o.spur === "nyCityOut") { S.reachedOut = true; L("way out", { after: `${S.turnsDone} turns` }); S.phase = "after"; }
      }
    } else if (S.phase === "after") {
      if (o.spur === null && !o.onStreet && Math.abs(o.hwyLat) < 20 && !S.merged && S.reachedOut) {
        S.merged = true; L("merged", { lat: Math.round(o.hwyLat), travelling: o.hwyDir > 0 ? "+s" : "-s", rightSide: Math.sign(o.hwyLat) === o.hwyDir });
      }
    }
    // ---- what happened to him
    if (S.prev) {
      if (o.crashes > S.prev.crashes) L("BANG", { x: Math.round(S.prev.x), z: Math.round(S.prev.z), v: Math.round(S.prev.v), road: S.prev.kind, onStreet: S.prev.onStreet,
        wall: o.walls > S.prev.walls, cityTraffic: o.ct > S.prev.ct, motorwayTraffic: o.ht > S.prev.ht, meant: hand.intent,
        drag: +(hand.lastDrag || 0).toFixed(2), bank: +(S.prev.bank || 0).toFixed(2), plan: S.prev.plan, onLine: S.prev.onLine, nearCar: S.prev.nearCar, myRoad: S.prev.road, holding: S.prev.holding, junctionIn: S.prev.jn ? Math.round(S.prev.jn.toGo) : null });
      else {
        if (o.ct > S.prev.ct) L("TOUCH", { what: o.lastTouch && o.lastTouch.parked ? "a parked car" : "city traffic", touched: o.lastTouch, v: Math.round(o.v), x: Math.round(o.x), z: Math.round(o.z), plan: S.prev.plan, nearCar: S.prev.nearCar, myRoad: S.prev.road, junctionIn: S.prev.jn ? Math.round(S.prev.jn.toGo) : null });
        if (o.ht > S.prev.ht) L("TOUCH", { what: "motorway traffic", v: Math.round(o.v) });
        if (o.walls > S.prev.walls) L("TOUCH", { what: "a wall, at a crawl", v: Math.round(o.v) });
      }
      if (o.reds > S.prev.reds) L("red run", {});
      const off = o.offRoad > 0.6;
      if (off && !S.offRoad) L("off the road", { x: Math.round(o.x), z: Math.round(o.z), v: Math.round(o.v), meant: hand.intent });
      if (!off && S.offRoad) L("back on the road", {});
      S.offRoad = off;
    }
    if (process.env.NOISY_TRACE) { const [a, b] = process.env.NOISY_TRACE.split(",").map(Number); if (t >= a && t <= b) L("trace", { v: +o.v.toFixed(1), bank: +(o.bank || 0).toFixed(2), touching: o.touching, spent: o.spent, relatch: o.relatch, jn: o.jn ? Math.round(o.jn.toGo) : null, onRoad: o.onRoad, lat: +(o.lat || 0).toFixed(1), hwyLat: +o.hwyLat.toFixed(1), spur: o.spur, offRoad: +o.offRoad.toFixed(2) }); }
    S.frames = (S.frames || 0) + 1; if (o.burning) S.burnF = (S.burnF || 0) + 1;
    // v160: how fast he goes in the city (the Corvette's booster now boosts there)
    if (o.onStreet && o.kind === "grid") { S.cityF = (S.cityF || 0) + 1; S.cityV = (S.cityV || 0) + o.v; S.cityMax = Math.max(S.cityMax || 0, o.v); }
    S.prev = o;
    S.ring = S.ring || []; S.ring.push({ t: +t.toFixed(2), x: Math.round(o.x), z: Math.round(o.z), v: +(o.v || 0).toFixed(1), plan: o.plan, dbg: o.dbg, bank: +(o.bank || 0).toFixed(2), road: o.road, nearCar: o.nearCar });
    if (S.ring.length > 360) S.ring.shift();
    const lastLog = log[log.length - 1];
    if (lastLog && lastLog !== S.dumpedFor && (lastLog.type === "BANG" || lastLog.type === "TOUCH" || lastLog.verdict === "MISSED TURN" || lastLog.verdict === "UNINTENDED TURN")) {
      S.dumpedFor = lastLog; lastLog.frames = S.ring.filter((r, i) => i % 6 === 0 || i > S.ring.length - 8);
    }
  }
  const wall = (Date.now() - t0) / 1000;
  L("end", { realSeconds: +wall.toFixed(1), simSeconds: seconds, lateFrames: S.late });
  await cdp.detach().catch(() => {});
  const IN1 = await page.evaluate(() => ({ waits: window.__ndIn.waits, timeouts: window.__ndIn.timeouts }));
  const trace = traceFrames ? await page.evaluate(() => { const t = window.__ndTrace; window.__ndTrace = null; return t; }) : null;
  const count = (ty) => log.filter(e => e.type === ty).length;
  const J = S.junctions;
  const summary = {
    seed, realSeconds: +wall.toFixed(1), simSeconds: seconds, frames: S.frames || 0, lateFrames: S.late,
    wayIn: log.some(e => e.type === "way in"), wayOut: S.reachedOut, merged: !!S.merged,
    junctions: J.length, turnsMeant: J.filter(j => j.meant !== "straight").length, turnsMade: S.turnsDone,
    unintended: J.filter(j => j.verdict === "UNINTENDED TURN").length, missed: J.filter(j => j.verdict === "MISSED TURN").length,
    notHeldFull: J.filter(j => j.verdict.startsWith("not held full")).length,
    spentHold: J.filter(j => j.verdict.startsWith("spent")).length,   // v160: the last turn's finger never let go
    bangs: count("BANG"), touches: count("TOUCH"), offRoad: count("off the road"), lifts: count("lift"), overshoots: count("overshoot"),
    boosting: Math.round(100 * (S.burnF || 0) / Math.max(1, S.frames || 0)) + "%",   // v159: of the frames, the Corvette's booster burning
    cityMean: +((S.cityV || 0) / Math.max(1, S.cityF || 0)).toFixed(1), cityMax: Math.round(S.cityMax || 0),   // v160: m/s on the city's grid streets
  };
  // (SPEED) how the frames went: paced or not, and the touches waited for (a timeout is a frame stepped without its touch)
  const pace = { paced, sync, input, inputWaits: IN1.waits - IN0.waits, inputTimeouts: IN1.timeouts - IN0.timeouts };
  return { summary, log, pace, trace };
}

// ---- the harness check ----------------------------------------------------
// (SPEED) the module drives its five minutes with the finger in the page (input "page", unpaced: ~40 s, not 300):
// noisy_prove.js showed it the same as real CDP touches with each frame waiting for them, frame for frame, seeds 1-3
// (and the old send-and-step, no wait, read a move a frame late at Chrome's whim: not even the same twice). The real
// touch path keeps its witness in shuttle_checks' CDP flight; NOISY_INPUT=cdp drives this one on it too.
async function harness({ newPage, check }) {
  const { page, errors } = await newPage(820, 1180);
  const { summary, log, pace } = await drive(page, { seconds: 300, seed: 1, input: process.env.NOISY_INPUT || "page" });
  const out = path.resolve(__dirname, "..", "evidence", "noisy");
  try { fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, "harness-seed1.json"), JSON.stringify({ summary, log }, null, 1)); } catch (e) {}
  const ok = summary.wayIn && summary.wayOut && summary.unintended === 0 && summary.missed === 0 && summary.spentHold === 0 && summary.bangs === 0 &&
             summary.turnsMade >= 5 && summary.touches === 0 && summary.offRoad === 0 && errors.length === 0 &&
             !pace.inputTimeouts;   // (SPEED) and every touch arrived before the frame it was sent for
  const tail = log.filter(e => !["lift", "overshoot"].includes(e.type)).map(e => `${e.sim}s ${e.type}${e.verdict ? " " + e.meant + "->" + e.did + " " + e.verdict : ""}${e.why ? " (" + e.why + ")" : ""}`).join("; ");
  const how = pace.input === "page" ? "the touches dispatched in the page" : "real touch events";
  check(`noisy drive: five minutes of driving (${summary.frames} frames at 60 Hz, ${pace.paced ? "paced to the real clock" : "unpaced"}) of a four-year-old's hand through New York (${how}${pace.sync ? ", each seen before its frame" : ""}, portrait, driving seat, +-15% wobble, ${summary.lifts} lifts, ${summary.overshoots} overshoots) -- way in, ${summary.turnsMade}/5 held turns made, ${summary.junctions} junctions, ${summary.unintended} unintended turns, ${summary.missed} missed, ${summary.spentHold} held on from the last turn, ${summary.bangs} bangs, ${summary.touches} touches, ${summary.offRoad} times off the road, way out`,
    ok, JSON.stringify(summary) + " " + JSON.stringify(pace) + " || " + tail.slice(0, 2500));
  await page.context().close();
}

module.exports = harness;
module.exports.drive = drive;
module.exports.makeHand = makeHand;      // the track drives the same hand (track_checks.js)
module.exports.mulberry = mulberry;
module.exports.fakeTouchInstall = fakeTouchInstall;
module.exports.makeFinger = makeFinger;   // (SPEED, C2) titan_checks' and track_checks' noisy fingers   // (SPEED) shuttle_checks' noisy flights dispatch the same way

if (require.main === module) {
  (async () => {
    const [secs, seed, rootArg] = process.argv.slice(2);
    const { launch, openGame, serve } = require("./art_rig.js");
    const root = path.resolve(rootArg || path.join(__dirname, ".."));
    const port = +(process.env.PORT || 8199), srv = serve(root, port), browser = await launch();
    const errors = [];
    const page = await openGame(browser, port, { width: 820, height: 1180, errors });
    const res = await drive(page, { seconds: +(secs || 300), seed: +(seed || 1),
      onLog: e => { if (!["lift", "overshoot"].includes(e.type) || process.env.ALL) console.log(JSON.stringify(e)); } });
    console.log("SUMMARY " + JSON.stringify(res.summary));
    console.log("PACE " + JSON.stringify(res.pace));
    if (errors.length) console.log("ERRORS", errors.slice(0, 5));
    const out = path.resolve(__dirname, "..", "evidence", "noisy");
    fs.mkdirSync(out, { recursive: true });
    fs.writeFileSync(path.join(out, `seed${seed || 1}.json`), JSON.stringify(res, null, 1));
    await browser.close(); srv.close();
  })();
}
