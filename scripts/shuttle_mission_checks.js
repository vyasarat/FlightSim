"use strict";
// THE SHUTTLE'S FIRST MISSION (v236): the robot arm lifts a satellite out of the bay, he aims it at a glowing spot and
// lets go, it unfolds and lights up -- and the small framework every later mission joins (shuttlemission.js). Checked
// the way he plays it: hands-off it completes; his drag moves it by the SCREEN in the chase view and from the seat's
// aft window, portrait and landscape; a full drag in one plain direction comes to rest in a spot; lifting his finger
// inside lets go, outside nothing drops; nothing expires on him; a noisy finger (one seed on real touches) lets go by
// its own act; the house works at every step and the way home is the same with or without it; nothing is added or
// taken (buttons, solids, streams, tones); the picker, a bang and a relaunch leave nothing of it; the arm fits the bay
// and clears the doors; the cameras show what he aims at; and (Q-41 m) air traffic never bangs the shuttle.
const { makeFinger } = require("./noisy_drive.js");

// ---- in the page, once --------------------------------------------------------------------------------------------
function shmInstall() {
  const L = window.__lp, S = L.state;
  L.noRender = true;
  const V = new THREE.Vector3();
  if (window.__shmH) return;
  const H = window.__shmH = {
    // a fresh shuttle, hands-off at a twelfth of a second through the climb, to the first frame of orbit
    toOrbit(o) {
      o = o || {};
      // (v238 r2) as his mission card spawns him; `oldSpawn`: v237's spawn (origin 0), kept for M11 alone -- see there
      if (!o.noSpawn) { L.api.setVehicle("shuttle"); if (o.oldSpawn) L.api.spawnAt(0, 0); else spawnAtAirport(shmPadAirport()); }
      L.api.skipScreens(); L.api.clearStick(); L.api.setView(o.chase !== false);
      for (let i = 0; i < 10; i++) L.update(1 / 60);
      // (v238) CHOSEN: this flight's mission is `o.key` (the satellite unless named), chosen through the card's own step
      // (shmChoose: stored and chosen, as his touch on its card does) -- `o.draw`: nothing chosen here, his last card flies
      if (!o.draw) H.pin(o.key || "satellite");
      L.api.setThrottle(true);
      for (let i = 0; i < 12 * 140 && sh.phase !== "orbit"; i++) { if (sh.phase !== "pad" && sh.phase !== "count") L.api.setThrottle(false); L.update(1 / 12); }
      L.api.setThrottle(false);
      return { phase: sh.phase, m: !!sh.m, key: sh.m ? sh.m.key : null };
    },
    // (v238) his card's choice: the card's own step (shmChoose), replacing v237's pin on the pool's memory
    pin(key) { shmChoose(key); },
    // (v238) the whole card path, by the game's own handlers: the vehicles screen, the shuttle's card, the frames the tap
    // rule asks, the mission's card (which stores, chooses and spawns); true when the flight is set up on the pad
    card(key) {
      L.api.clearStick(); L.api.setThrottle(false); L.api.skipScreens(); L.openPickerAnywhere(); L.update(1 / 60);
      const tap = (e, t) => e && e.dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, pointerId: 6, clientX: 0, clientY: 0 }));
      const v = document.querySelector('.vehCard[data-v="shuttle"]'); tap(v, "pointerdown"); tap(v, "pointerup");
      for (let i = 0; i < TUNE.shuttle.mission.picker.freshFrames + 2; i++) L.update(1 / 60);
      tap(document.querySelector(`#screenMission .missionCard[data-m="${key}"]`), "pointerdown");
      return !L.menuOpen() && shm.chosen === key && sh.phase === "pad";
    },
    // step at 1/60 until test() or maxT, running each(i) first
    until(test, maxT, each) {
      let t = 0;
      for (let i = 0; i < (maxT || 60) * 60; i++) { if (test()) return t; if (each) each(i, t); L.update(1 / 60); t += 1 / 60; }
      return test() ? t : -1;
    },
    // what of the mission is drawn and where (px)
    px(p) { L.camera.updateMatrixWorld(); V.copy(p).project(L.camera); return { x: (V.x + 1) / 2 * innerWidth, y: (1 - V.y) / 2 * innerHeight, z: V.z }; },
    snap() {
      const B = shm.built.satellite, m = sh.m, U = L.vehicleModel && L.vehicleModel.userData;
      const drawn = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return !!o; };
      return { step: m ? m.step : null, t: m ? +m.t.toFixed(2) : null, T: m ? +m.T.toFixed(2) : null, lat: m ? +m.lat.toFixed(2) : null, fore: m ? +m.fore.toFixed(2) : null,
               inside: m ? m.inside : null, held: m ? m.held : null, free: !!(m && m.free), unfold: m ? +m.unfold.toFixed(2) : null, lit: m ? +m.lit.toFixed(2) : null,
               by: m ? m.releaseBy : null, spot: m ? m.spot : null, stowed: m ? m.stowed : null, sounds: m ? Object.assign({}, m.sounds) : null,
               sat: B.sat.visible, spotOn: B.spotRing.visible, flash: B.flash.visible, sparks: B.sparks.visible, tip: B.tipGlow.visible,
               arm: !!(U && U.arm && drawn(U.arm)), orb: !!(U && drawn(U.orb)), phase: sh.phase, look: [+sh.look.yaw.toFixed(3), +sh.look.pitch.toFixed(3)] };
    },
    // the spot's place (world) and the held satellite's
    spotW() { const m = sh.m, lf = shmSpotLF(m.spot); return shmWorld(shmHeldAt(shmCapPoint(lf[0], lf[1], new THREE.Vector3()), new THREE.Vector3()), new THREE.Vector3()); },
    satW() { return shm.built.satellite.sat.position.clone(); },
    // stage the drawn spot (the check's own, so each corner is reached)
    spotIs(i) { sh.m.spot = i; },
    flags() { const f = L.flags; return { begins: f.shmBegins || 0, grips: f.shmGrips || 0, releases: f.shmReleases || 0, payoffs: f.shmPayoffs || 0, skips: f.shmSkips || 0, homes: f.shuttleHomes || 0, bangs: f.shuttleBangs || 0, aims: f.shmAims || 0 }; },
    // the full mission's hands-off bound, from TUNE: the doors, the wait, the lift, the first wait, the longest coast in,
    // the settle, the let-go, the unfold -- and a second for the frames between
    bound() {
      const T = TUNE.shuttle, M = T.mission, A = M.aim, R = M.release;
      return T.doorsAfter + T.doorsT + M.startAfter + M.sat.liftT + A.firstWait + Math.max(A.lat, A.fore) / A.assistRate + A.settle + R.openT + R.unfoldAfter + R.unfoldT + 1;
    },
  };
  void S;
}

module.exports = async function shuttleMissionChecks({ newPage, check, beat }) {
  beat = beat || (() => {});
  const VPS = [[1024, 768], [390, 844]];
  const VP4 = [[1024, 768], [390, 844], [1280, 800], [820, 1180]];
  const resize = async (page, w, h) => { await page.setViewportSize({ width: w, height: h }); await page.evaluate(() => window.dispatchEvent(new Event("resize"))); };
  const { page, errors } = await newPage(1024, 768);
  await page.evaluate(shmInstall);
  await page.waitForFunction(() => { window.__lp.api.setVehicle("shuttle"); return modelState.shuttleOrbiter === "ready" && modelState.shuttleStack === "ready"; }, null, { timeout: 90000, polling: 250 }).catch(() => {});
  const landed = await page.evaluate(() => modelState.shuttleOrbiter + "/" + modelState.shuttleStack);

  // each section on its own: one that throws (a mission missing, say) fails by name and the next still runs
  // (for iterating and for red runs, never the harness: SHM_ONLY=M20,R2 runs those sections; SHM_RED='{"shuttle.traffic.aside":0.0167}'
  // sets those TUNE numbers first)
  const ONLY = process.env.SHM_ONLY ? process.env.SHM_ONLY.split(",") : null;
  if (process.env.SHM_RED) await page.evaluate((red) => { for (const [k, v] of Object.entries(JSON.parse(red))) { const ks = k.split("."), last = ks.pop(); ks.reduce((o, x) => o[x], TUNE)[last] = v; } }, process.env.SHM_RED);
  const sec = async (label, fn) => { if (ONLY && !ONLY.some(o => label.split(/[ ,/]+/).includes(o))) return; try { await fn(); } catch (e) { check(`shuttle mission ${label}: the section ran to its checks`, false, String(e && e.stack || e).slice(0, 400)); await page.evaluate(() => { window.__lp.api.clearStick(); shm.off = false; }).catch(() => {}); } };
  // ---- M1. hands-off, every view and screen: steps in order, the payoff, inside the TUNE bound; then 30 s of nothing
  await sec('M1', async () => {
    const m1 = [];
    for (const [w, h] of VPS) for (const chase of [true, false]) {
      await resize(page, w, h);
      m1.push(await page.evaluate(([chase, w, h]) => {
        const L = window.__lp, H = window.__shmH, S = L.state;
        const f0 = H.flags();   // (before the flight: the mission begins on the coast's last frame, inside toOrbit)
        H.toOrbit({ chase });
        const order = [], bound = H.bound();
        let t = 0, payAt = -1, nan = 0, houseOff = 0, bangs = 0;
        for (let i = 0; i < 60 * 70; i++) {
          const was = S.exploding;
          L.update(1 / 60); t += 1 / 60;
          if (S.exploding && !was) bangs++;
          const st = sh.m ? sh.m.step : "none";
          if (order[order.length - 1] !== st) order.push(st);
          if (payAt < 0 && (L.flags.shmPayoffs || 0) > f0.payoffs) payAt = +(sh.ot).toFixed(2);
          if (!Number.isFinite(S.x + S.y + S.z)) nan++;
          if (el.skipBtn.classList.contains("hidden") || el.skipBtn.dataset.target !== "house") houseOff++;
          if (payAt >= 0 && t > payAt + 1) break;
        }
        const atPay = H.snap();
        for (let i = 0; i < 60 * 30; i++) L.update(1 / 60);
        const after = H.snap(), f1 = H.flags();
        return { vp: w + "x" + h, chase, order, payAt, bound: +bound.toFixed(1), atPay, after, payoffs: f1.payoffs - f0.payoffs, begins: f1.begins - f0.begins, bangs, nan, houseOff };
      }, [chase, w, h]));
    }
    console.log("MISSION HANDS-OFF\n" + m1.map(r => "  " + JSON.stringify(r)).join("\n"));
    const ORDER = "wait,lift,aim,release,unfold,done";
    check("shuttle mission M1: hands-off, chase and seat, portrait and landscape -- the satellite mission begins in orbit, its steps in order (wait, lift, aim, release, unfold, done), the payoff once, panels open and lit, no bang, the house up every frame, inside the bound computed from TUNE (doors + wait + lift + firstWait + the coast in + settle + let-go + unfold)",
      m1.length === 4 && m1.every(r => r.order.join(",") === ORDER && r.payoffs === 1 && r.begins === 1 && r.bangs === 0 && r.nan === 0 && r.houseOff === 0 && r.payAt > 0 && r.payAt <= r.bound &&
        r.atPay.unfold === 1 && r.atPay.lit >= 0.99 && r.atPay.by === "assist"), JSON.stringify(m1.map(r => ({ vp: r.vp, chase: r.chase, order: r.order, payAt: r.payAt, bound: r.bound, by: r.atPay.by }))));
    check("shuttle mission M1: and 30 s on, nothing changes -- still done, the satellite drawn, lit, the arm folded in the bay, no second payoff",
      m1.every(r => r.after.step === "done" && r.after.sat && r.after.lit >= 0.99 && r.after.stowed === true && r.payoffs === 1), JSON.stringify(m1.map(r => r.after)));
    beat("M1");

  });
  // ---- MT. zero text through every step (the same walk as headless_test.js's audit, which runs in the full harness only)
  await sec('MT', async () => {
    const mt = [];
    for (const [w, h] of VPS) {
      await resize(page, w, h);
      mt.push(await page.evaluate(([w, h]) => {
        const L = window.__lp, H = window.__shmH, bad = [], seen = [];
        const walk = (at) => {
          const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
          while (tw.nextNode()) {
            const n = tw.currentNode, p = n.parentElement && n.parentElement.tagName;
            if (p === "SCRIPT" || p === "STYLE") continue;
            const t = n.nodeValue.trim();
            if (t && !/^[0-9]+$/.test(t)) bad.push(at + ": " + t.slice(0, 40));
          }
          seen.push(at);
        };
        H.toOrbit({ chase: true });
        // (the probe can see: one planted word is read, then taken away)
        const plant = document.createElement("div"); plant.textContent = "GO"; document.body.appendChild(plant); walk("planted"); plant.remove();
        const sees = bad.length === 1; bad.length = 0; seen.length = 0;
        for (let i = 0; i < 60 * (TUNE.shuttle.mission.aim.firstWait + 30) && !(sh.m && sh.m.step === "done" && sh.m.payT > 0.2); i++) { L.update(1 / 60); const st = sh.m && "mission:" + sh.m.step; if (st && seen[seen.length - 1] !== st) walk(st); }
        walk("mission:payoff");
        return { vp: w + "x" + h, sees, bad, seen };
      }, [w, h]));
    }
    check("shuttle mission MT: zero text through every step of the mission -- the arm reaching, the lift, the aim, the let-go, the unfold, the payoff -- portrait and landscape (a planted word IS read)",
      mt.every(r => r.sees && r.bad.length === 0 && r.seen.join() === "mission:wait,mission:lift,mission:aim,mission:release,mission:unfold,mission:done,mission:payoff"), JSON.stringify(mt));
  });
  // ---- M2 / A3 / M21 / M22. his drag, by the screen; each corner by a full drag; nothing expires
  await sec('M2 / A3 / M21 / M22', async () => {
    const m2 = [];
    for (const [w, h] of VPS) for (const chase of [true, false]) {
      await resize(page, w, h);
      m2.push(await page.evaluate(([chase, w, h]) => {
        const L = window.__lp, H = window.__shmH, S = L.state, A = TUNE.shuttle.mission.aim, s = shScale();
        const out = { vp: w + "x" + h, chase, dirs: {}, corners: [], aft: null };
        const toAim = () => { H.toOrbit({ chase }); H.until(() => sh.m && sh.m.step === "aim", 40); };
        toAim();
        // the seat's window: really it (the orbiter drawn, the camera looking along TUNE's line from its eye to its look)
        if (!chase) {
          L.update(1 / 60);
          const look = shmWorld(new THREE.Vector3().fromArray(TUNE.shuttle.mission.aft.look), new THREE.Vector3());
          const eye = shmWorld(shmAftEye(new THREE.Vector3()), new THREE.Vector3());
          const onLine = new THREE.Vector3(0, 0, -1).applyQuaternion(L.camera.quaternion).dot(new THREE.Vector3().subVectors(look, eye).normalize());
          out.aft = { onLine: +onLine.toFixed(4), orb: H.snap().orb, aftView: shmAftView() };
        }
        // each direction: held 0.25 s from the middle, the satellite's picture moves that way and the cap's angle at `rate`
        for (const [name, b, p] of [["right", 1, 0], ["left", -1, 0], ["up", 0, 1], ["down", 0, -1]]) {
          sh.m.lat = A.center[0]; sh.m.fore = A.center[1]; sh.m.idleT = 0;
          L.api.clearStick(); L.update(1 / 60);
          const p0 = H.px(H.satW()), a0 = [sh.m.lat, sh.m.fore];
          for (let i = 0; i < 15; i++) { L.api.setStick(b, p); L.update(1 / 60); }
          const p1 = H.px(H.satW()), a1 = [sh.m.lat, sh.m.fore];
          const dA = Math.hypot(a1[0] - a0[0], a1[1] - a0[1]);
          out.dirs[name] = { dx: Math.round(p1.x - p0.x), dy: Math.round(p1.y - p0.y), rate: +(dA / (15 / 60)).toFixed(2), step: sh.m.step };
        }
        L.api.clearStick();
        // the view button mid-aim: a real press; the tip does not move, nothing is let go, the view really changed
        // (B-5) INSIDE the spot, his finger down (resting, centred), as he presses with the other hand
        { const lf = shmSpotLF(sh.m.spot); sh.m.lat = lf[0]; sh.m.fore = lf[1]; }
        L.api.setStick(0, 0); L.update(1 / 60);
        const tipB = [sh.m.lat, sh.m.fore], rel0 = L.flags.shmReleases || 0, view0 = S.viewChase, in0 = sh.m.inside, t0 = !!S.touching;
        el.viewBtn.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true, pointerType: "touch" }));
        el.viewBtn.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, cancelable: true, pointerType: "touch" }));
        for (let i = 0; i < 3; i++) L.update(1 / 60);
        out.viewBtn = { inside: in0, touching: t0, changed: S.viewChase !== view0, moved: +Math.hypot(sh.m.lat - tipB[0], sh.m.fore - tipB[1]).toFixed(3), releases: (L.flags.shmReleases || 0) - rel0, step: sh.m.step };
        L.api.setView(chase); toAim(); L.api.clearStick(); L.update(1 / 60);
        // after a drag: the assist waits `back`, then moves
        L.api.setStick(0.5, 0); for (let i = 0; i < 6; i++) L.update(1 / 60);
        L.api.clearStick();
        const at = [sh.m.lat, sh.m.fore]; let firstMove = -1;
        for (let i = 0; i < 60 * 2 && firstMove < 0; i++) { L.update(1 / 60); if (Math.hypot(sh.m.lat - at[0], sh.m.fore - at[1]) > 1e-6) firstMove = +((i + 1) / 60).toFixed(3); }
        out.back = firstMove;
        // M21: each corner, by a full drag held in ITS plain direction on the screen (where it is drawn from the satellite)
        for (let k = 0; k < TUNE.shuttle.mission.aim.corners.length; k++) {
          toAim(); H.spotIs(k); L.update(1 / 60);
          const ps = H.px(H.spotW()), pt = H.px(H.satW()), dx = ps.x - pt.x, dy = ps.y - pt.y;
          const plain = Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, -Math.sign(dy)];
          const ratio = Math.abs(dx) > Math.abs(dy) ? Math.abs(dy) / Math.max(1, Math.abs(dx)) : Math.abs(dx) / Math.max(1, Math.abs(dy));
          let inAt = -1, out1 = 0, rel = -1;
          const rel0 = L.flags.shmReleases || 0;
          for (let i = 0; i < 60 * 5; i++) {
            L.api.setStick(plain[0], plain[1]); L.update(1 / 60);
            if (sh.m.inside && inAt < 0) inAt = +((i + 1) / 60).toFixed(2);
            if (inAt >= 0 && !sh.m.inside && sh.m.step === "aim") out1++;
            if ((L.flags.shmReleases || 0) > rel0) { rel = +((i + 1) / 60).toFixed(2); break; }
          }
          const by = sh.m.releaseBy;
          // and again, this time lifting 0.4 s after it is in: let go on that frame
          toAim(); H.spotIs(k); L.update(1 / 60);
          let inAt2 = -1, liftFrame = null;
          for (let i = 0; i < 60 * 4; i++) {
            if (inAt2 >= 0 && i / 60 >= inAt2 + 0.4) { L.api.clearStick(); const r0 = L.flags.shmReleases || 0; L.update(1 / 60); liftFrame = { released: (L.flags.shmReleases || 0) - r0, by: sh.m.releaseBy, step: sh.m.step }; break; }
            L.api.setStick(plain[0], plain[1]); L.update(1 / 60);
            if (sh.m.inside && inAt2 < 0) inAt2 = i / 60;
          }
          L.api.clearStick();
          out.corners.push({ k, plain, ratio: +ratio.toFixed(2), inAt, out: out1, rel, by, liftFrame });
        }
        // M22: a first drag a second before the first wait runs out finds it still held, in the middle, and moves it at `rate`
        toAim();
        for (let i = 0; i < 60 * (A.firstWait - 1); i++) L.update(1 / 60);
        const m22 = { step: sh.m.step, held: sh.m.held, still: +Math.hypot(sh.m.lat - A.center[0], sh.m.fore - A.center[1]).toFixed(3) };
        const a0 = sh.m.lat; for (let i = 0; i < 12; i++) { L.api.setStick(1, 0); L.update(1 / 60); }
        m22.rate = +(Math.abs(sh.m.lat - a0) / (12 / 60)).toFixed(2); L.api.clearStick();
        out.m22 = m22;
        return out;
      }, [chase, w, h]));
    }
    console.log("MISSION DRAG BY THE SCREEN\n" + m2.map(r => "  " + JSON.stringify(r)).join("\n"));
    const RATE = await page.evaluate(() => TUNE.shuttle.mission.aim.rate);
    // (round 2: the tail spot dropped, the satellite at rest sits on the diamond's bottom edge -- down from the middle holds)
    check("shuttle mission M2/A3: his drag moves the satellite BY THE SCREEN -- right goes right, left left, up up (its picture), at the aim's rate within 2%; down from the middle holds it where it is (the bottom edge: no spot that way) -- in the chase view and from the seat's aft window, portrait and landscape",
      m2.length === 4 && m2.every(r => r.dirs.right.dx > 3 && r.dirs.left.dx < -3 && r.dirs.up.dy < -3 && r.dirs.down.rate === 0 &&
        ["right", "left", "up"].every(k => Math.abs(r.dirs[k].rate - RATE) <= RATE * 0.02 && r.dirs[k].step === "aim") && r.dirs.down.step === "aim"), JSON.stringify(m2.map(r => ({ vp: r.vp, chase: r.chase, dirs: r.dirs }))));
    // (round 2: the window TURNS to hold the satellite and the hoops, and steps back only if they cannot fit -- so the
    // camera sits within a few degrees of the line, no longer on it)
    check("shuttle mission A3: the seat's view in the aim really is the mission window -- the orbiter drawn, the camera looking along it (within 5 deg of the line from TUNE's eye to its look; round 3: placed to fit the satellite and the hoops along that line, as the chase camera is)",
      m2.filter(r => !r.chase).every(r => r.aft && r.aft.orb && r.aft.aftView && r.aft.onLine > Math.cos(5 * Math.PI / 180)), JSON.stringify(m2.map(r => r.aft)));
    check("shuttle mission M2/A3: the view button pressed mid-aim, inside the spot with his finger down, changes the view and moves nothing -- the arm where it was, nothing let go; and after a drag the coast-in waits `back` (0.5 s) before it moves",
      m2.every(r => r.viewBtn.inside === true && r.viewBtn.touching && r.viewBtn.changed && r.viewBtn.moved === 0 && r.viewBtn.releases === 0 && r.viewBtn.step === "aim" && r.back >= 0.49 && r.back <= 0.55), JSON.stringify(m2.map(r => ({ view: r.viewBtn, back: r.back }))));
    check("shuttle mission M21 (A1): every spot is where a FULL drag in one plain direction on the screen comes to rest -- held, it goes in and stays in until it lets go by holdMax with his command in; lifted 0.4 s after going in, it lets go on that frame -- each of the three (left, right, nose), chase and aft window, portrait and landscape",
      m2.every(r => r.corners.length === 3 && r.corners.every(c => c.ratio < 0.5 && c.inAt > 0 && c.inAt < 2 && c.out === 0 && c.by === "hold" && c.rel > c.inAt &&
        c.liftFrame && c.liftFrame.released === 1 && c.liftFrame.by === "lift")), JSON.stringify(m2.map(r => ({ vp: r.vp, chase: r.chase, corners: r.corners }))));
    check("shuttle mission M22 (A2): nothing expires on him -- a first drag firstWait - 1 s (24 s) after the spot appears finds the satellite still held, still in the middle, and moves it at the aim's rate",
      m2.every(r => r.m22.step === "aim" && r.m22.held && r.m22.still < 1e-6 && Math.abs(r.m22.rate - RATE) <= RATE * 0.02), JSON.stringify(m2.map(r => r.m22)));
    beat("M2 M21 M22");

  });
  // ---- M3, M4, A5 (the finger's states). real touches for the lift: outside nothing drops, inside it lets go
  await sec('M3, M4, A5', async () => {
    const TUNE_RATE = await page.evaluate(() => TUNE.shuttle.mission.aim.rate);
    await resize(page, 1024, 768);
    const finger = makeFinger(page, { input: "cdp" });
    await finger.init();
    const stepF = (o) => page.evaluate(async ([a, o]) => {
      await window.__ndArrive(...a);
      const L = window.__lp, r0 = L.flags.shmReleases || 0, wasT = !!(sh.m && sh.m.wasTouch);   // (the finger as the last frame had it)
      L.update(1 / 60);
      return { released: (L.flags.shmReleases || 0) - r0, by: sh.m && sh.m.releaseBy, inside: sh.m && sh.m.inside, step: sh.m && sh.m.step, touching: !!L.state.touching, wasT, held: sh.m && sh.m.held };
    }, [finger.args(), o || {}]);
    const m3 = {};
    for (const [w, h] of VPS) { await resize(page, w, h); const cx = Math.round(w / 2), cy = Math.round(h / 2);
    for (const chase of [true, false]) {
      const row = {};
      await page.evaluate((chase) => { const H = window.__shmH; H.toOrbit({ chase }); H.until(() => sh.m && sh.m.step === "aim", 40); H.spotIs(1); window.__lp.update(1 / 60); }, chase);
      // 20 deg outside the spot: down, a little drag, up -- the lift seen, outside, nothing drops
      await page.evaluate(() => { const A = TUNE.shuttle.mission.aim, lf = shmSpotLF(sh.m.spot); sh.m.lat = lf[0] - 20; sh.m.fore = lf[1]; sh.m.inside = false; });
      await finger.send("touchStart", cx, cy); await stepF();
      await finger.send("touchMove", cx + 8, cy); await stepF();
      await finger.send("touchEnd"); row.outside = await stepF();
      row.after = await page.evaluate(() => ({ held: sh.m.held, step: sh.m.step }));
      // hands-off from there it arrives and goes (back, the coast in, settle)
      row.coast = await page.evaluate(() => { const L = window.__lp, r0 = L.flags.shmReleases || 0; const t = window.__shmH.until(() => (L.flags.shmReleases || 0) > r0, TUNE.shuttle.mission.aim.firstWait + 8); return { t: +t.toFixed(2), by: sh.m.releaseBy }; });
      // inside: a tap with no drag lets go on its lift
      await page.evaluate(() => { const H = window.__shmH; H.toOrbit({ chase: window.__lp.state.viewChase }); H.until(() => sh.m && sh.m.step === "aim", 40); H.spotIs(1); const lf = shmSpotLF(1); sh.m.lat = lf[0]; sh.m.fore = lf[1]; window.__lp.update(1 / 60); });
      await finger.send("touchStart", cx, cy); row.tapDown = await stepF();
      await finger.send("touchEnd"); row.tapLift = await stepF();
      m3[w + "x" + h + (chase ? " chase" : " seat")] = row;
    } }
    await resize(page, 1024, 768);
    // (B-7) a REAL second finger mid-aim: two touch points by CDP, the second landing and lifting while the first drags
    const second = await (async () => {
      const cdp = await page.context().newCDPSession(page);
      const pt = (x, y, id) => ({ x, y, id, radiusX: 8, radiusY: 8, force: 1 });
      const step = (n) => page.evaluate((n) => { const L = window.__lp; for (let i = 0; i < n; i++) L.update(1 / 60); return { lat: sh.m.lat, fore: sh.m.fore, step: sh.m.step, held: sh.m.held, rel: L.flags.shmReleases || 0, touching: !!L.state.touching }; }, n);
      await page.evaluate(() => { const H = window.__shmH; H.toOrbit({ chase: true }); H.until(() => sh.m && sh.m.step === "aim", 40); H.spotIs(1); const lf = shmSpotLF(1); sh.m.lat = lf[0] - 20; sh.m.fore = lf[1]; sh.m.inside = false; window.__lp.update(1 / 60); });
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [pt(512, 400, 1)] }); await step(1);
      await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [pt(530, 400, 1)] }); const a = await step(3);
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [pt(530, 400, 1), pt(900, 700, 2)] }); const b = await step(5);
      await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [pt(530, 400, 1), pt(960, 650, 2)] }); const c = await step(5);
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [pt(530, 400, 1)] }); const d = await step(5);
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); const e = await step(1);
      await cdp.detach();
      const jump = Math.max(...[[a, b], [b, c], [c, d]].map(([p, q]) => Math.hypot(q.lat - p.lat, q.fore - p.fore)));
      return { a, b, c, d, e, jump: +jump.toFixed(2), maxStep: +(TUNE_RATE * 5 / 60).toFixed(2) };
    })().catch(e => ({ err: String(e) }));
    console.log("MISSION SECOND FINGER (real CDP touches)\n  " + JSON.stringify(second));
    check("shuttle mission M3 (B-7): a REAL second finger landing, moving and lifting mid-aim (the first dragging outside the spot) lets nothing go, moves the satellite no faster than the aim's rate, and the first finger is still his until it lifts -- then, outside, nothing drops",
      !second.err && second.e.rel === second.a.rel && second.e.step === "aim" && second.e.held && second.b.touching && second.c.touching && second.d.touching && !second.e.touching && second.jump <= second.maxStep + 0.01, JSON.stringify(second));
    const fst = await finger.stats();
    console.log("MISSION LIFT, REAL TOUCHES\n  " + JSON.stringify(m3) + "  " + JSON.stringify(fst));
    check("shuttle mission M3: on real touches -- lifted 20 deg OUTSIDE the spot (the lift seen, not inside) nothing drops: no release, the satellite still held; hands-off it then coasts in and lets go by itself; a tap with no drag INSIDE lets go on its lift's frame -- chase and seat, landscape and portrait",
      Object.keys(m3).length === 4 && Object.keys(m3).every(k => { const r = m3[k]; return r && r.outside.wasT && !r.outside.touching && r.outside.inside === false && r.outside.released === 0 && r.after.held && r.after.step === "aim" &&
        r.coast.t > 0 && r.coast.by === "assist" && r.tapDown.released === 0 && r.tapLift.released === 1 && r.tapLift.by === "lift"; }) && fst.inputTimeouts === 0, JSON.stringify({ m3, fst }));

    const m4s = [];
    for (const [w, h] of VPS) { await resize(page, w, h); m4s.push(await page.evaluate(() => {
      const L = window.__lp, H = window.__shmH, A = TUNE.shuttle.mission.aim, out = { vp: innerWidth + "x" + innerHeight };
      // held inside with his command in: it goes after holdMax
      H.toOrbit({ chase: true }); H.until(() => sh.m && sh.m.step === "aim", 40); H.spotIs(1);
      const lf = shmSpotLF(1); sh.m.lat = lf[0]; sh.m.fore = lf[1];
      let t = 0; const r0 = L.flags.shmReleases || 0;
      for (let i = 0; i < 60 * 4 && (L.flags.shmReleases || 0) === r0; i++) { L.api.setStick(1, 0); L.update(1 / 60); t += 1 / 60; }
      out.hold = { t: +t.toFixed(2), by: sh.m.releaseBy };
      // the handback: still held over after the let-go, the ship does not turn; centred, it is his again
      const y0 = sh.look.yaw;
      for (let i = 0; i < 30; i++) { L.api.setStick(1, 0); L.update(1 / 60); }
      out.handback = { turnedWhileHeld: +Math.abs(sh.look.yaw - y0).toFixed(4), step: sh.m.step };
      L.api.setStick(0, 0); L.update(1 / 60);
      const y1 = sh.look.yaw;
      for (let i = 0; i < 30; i++) { L.api.setStick(1, 0); L.update(1 / 60); }
      out.handback.turnedAfterCentre = +Math.abs(sh.look.yaw - y1).toFixed(4);
      L.api.clearStick();
      // a still finger held down from orbit on (no drag): it completes, by the coast in
      H.toOrbit({ chase: true });
      const p0 = L.flags.shmPayoffs || 0;
      t = 0;
      for (let i = 0; i < 60 * 60 && (L.flags.shmPayoffs || 0) === p0; i++) { L.api.setStick(0, 0); L.update(1 / 60); t += 1 / 60; }
      out.still = { t: +t.toFixed(1), payoffs: (L.flags.shmPayoffs || 0) - p0, by: sh.m.releaseBy, bound: +H.bound().toFixed(1) };
      L.api.clearStick();
      // the ship's look HOLDS while the drag is the arm's (the chase camera does not swing under his finger)
      H.toOrbit({ chase: true }); H.until(() => sh.m && sh.m.step === "aim", 40); H.spotIs(0);
      const lk = [sh.look.yaw, sh.look.pitch]; let camYaw = null, camSwing = 0;
      for (let i = 0; i < 60; i++) { L.api.setStick(i < 30 ? 1 : 0.3, i % 20 < 10 ? 0.6 : -0.6); L.update(1 / 60); const d = L.camera.getWorldDirection(new THREE.Vector3()); const y = Math.atan2(d.x, d.z); if (camYaw !== null) camSwing = Math.max(camSwing, Math.abs(y - camYaw)); camYaw = y; }
      out.freeze = { look: +Math.hypot(sh.look.yaw - lk[0], sh.look.pitch - lk[1]).toFixed(5), camSwing: +camSwing.toFixed(4) };
      L.api.clearStick();
      // a finger already pushed over when the aim begins: it is his drag at once (the kindest: it moves the arm, whole)
      H.toOrbit({ chase: true });
      H.until(() => sh.m && sh.m.step === "lift" && sh.m.t > TUNE.shuttle.mission.sat.liftT - 0.3, 30, () => L.api.setStick(1, 0));
      const lat0 = sh.m.lat;
      for (let i = 0; i < 30; i++) { L.api.setStick(1, 0); L.update(1 / 60); }
      out.preheld = { step: sh.m.step, moved: +(sh.m.lat - lat0).toFixed(2) };
      L.api.clearStick();
      // a second finger landing and lifting mid-aim (the stick stays the first's): nothing let go outside
      H.toOrbit({ chase: true }); H.until(() => sh.m && sh.m.step === "aim", 40); H.spotIs(1);
      const r1 = L.flags.shmReleases || 0;
      L.api.setStick(-0.5, 0); for (let i = 0; i < 10; i++) L.update(1 / 60);
      out.second = { releases: (L.flags.shmReleases || 0) - r1 };
      L.api.clearStick();
      return out;
    })); }
    await resize(page, 1024, 768);
    console.log("MISSION HOLD, STILL FINGER, HANDBACK, FREEZE\n" + m4s.map(r => "  " + JSON.stringify(r)).join("\n"));
    const HOLD = await page.evaluate(() => TUNE.shuttle.mission.aim.holdMax);
    for (const m4 of m4s) {
    check("shuttle mission M4: held inside with his command in, it lets go after holdMax; a still finger held down from orbit on (no drag at all) completes by the coast in, inside the TUNE bound -- " + m4.vp,
      Math.abs(m4.hold.t - HOLD) < 0.05 && m4.hold.by === "hold" && m4.still.payoffs === 1 && m4.still.by === "assist" && m4.still.t <= m4.still.bound, JSON.stringify(m4));
    check("shuttle mission A5: the ship's look holds while the drag is the arm's (look unchanged, the chase camera not swung), a finger still held over after the let-go does not turn the ship until he centres it, and a finger pushed over as the aim begins moves the arm at once -- " + m4.vp,
      m4.freeze.look === 0 && m4.freeze.camSwing < 0.002 && m4.handback.turnedWhileHeld === 0 && m4.handback.turnedAfterCentre > 0.01 && m4.preheld.step === "aim" && m4.preheld.moved > 5,
      JSON.stringify({ freeze: m4.freeze, handback: m4.handback, preheld: m4.preheld }));
    }
    // a rotate mid-aim, a finger resting: nothing let go, still aiming, and drag right still moves it right on the new screen
    await page.evaluate(() => { const H = window.__shmH; H.toOrbit({ chase: true }); H.until(() => sh.m && sh.m.step === "aim", 40); H.spotIs(0); window.__lp.api.setStick(0, 0); window.__lp.update(1 / 60); window.__shmR0 = window.__lp.flags.shmReleases || 0; });
    await resize(page, 768, 1024);
    const rot = await page.evaluate(() => {
      const L = window.__lp, H = window.__shmH;
      for (let i = 0; i < 3; i++) { L.api.setStick(0, 0); L.update(1 / 60); }
      const p0 = H.px(H.satW());
      for (let i = 0; i < 15; i++) { L.api.setStick(1, 0); L.update(1 / 60); }
      const p1 = H.px(H.satW());
      L.api.clearStick();
      return { releases: (L.flags.shmReleases || 0) - window.__shmR0, step: sh.m.step, dx: Math.round(p1.x - p0.x) };
    });
    await resize(page, 1024, 768);
    check("shuttle mission A5: the screen rotated mid-aim with a finger resting lets nothing go, and drag right still moves the satellite right on the turned screen",
      rot.releases === 0 && rot.step === "aim" && rot.dx > 3, JSON.stringify(rot));
    beat("M3 M4");

  });
  // ---- R2 (v236 round 2). what he sees: the satellite and the hoop framed and apart, the hoop whole inside the glass, the
  // house steady while he aims; the seat's cut to the bay at the doors; the ship turned hard; the carried-over drag; the
  // spot never twice running; the bay satellite under the doors; the coast-in's travel kept; the seat with no mission
  await sec('R2', async () => {
    await page.evaluate(() => {
      // the picture of one aim frame: per corner, the satellite's size, the hoop's (against the house), the gap between
      // them, the hoop whole inside the picture's clear rect (the glass in the seat, the buttons in either)
      window.__r2meas = () => {
        const L = window.__lp, C = L.camera, B = shm.built.satellite, SP = TUNE.shuttle.mission.spot, out = [];
        const hr = el.skipBtn.getBoundingClientRect(), keep = sh.m.spot;
        for (let k = 0; k < TUNE.shuttle.mission.aim.corners.length; k++) {
          sh.m.spot = k; L.update(1 / 60);
          L.scene.updateMatrixWorld(true); C.updateMatrixWorld();
          const P = p => { const q = p.clone().project(C); return [(q.x + 1) / 2 * innerWidth, (1 - q.y) / 2 * innerHeight, q.z]; };
          let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
          for (const o of B.sat.children.slice(0, 2)) { o.geometry.computeBoundingBox(); const gb = o.geometry.boundingBox; for (let q = 0; q < 8; q++) { const v = new THREE.Vector3(q & 1 ? gb.max.x : gb.min.x, q & 2 ? gb.max.y : gb.min.y, q & 4 ? gb.max.z : gb.min.z).applyMatrix4(o.matrixWorld); const [x, y] = P(v); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }
          const c = P(B.spotRing.position), right = new THREE.Vector3().setFromMatrixColumn(C.matrixWorld, 0);
          const e = P(B.spotRing.position.clone().addScaledVector(right, B.spotRing.scale.x * (1 + SP.tubeIn / 2 + SP.edge)));
          // (yellow, it pulses: its size read at the pulse's middle, its gap and its fit at the pulse's peak -- the worst)
          const f = sh.m.inside ? 1 : 1 + SP.pulse * Math.sin((L.state.gameT || 0) * SP.pulseRate), rB = Math.hypot(e[0] - c[0], e[1] - c[1]) / f, rpx = rB * (sh.m.inside ? 1 : 1 + SP.pulse);
          const dx = Math.max(x0 - c[0], 0, c[0] - x1), dy = Math.max(y0 - c[1], 0, c[1] - y1);
          const R = shmRect(), nx = q => q / innerWidth * 2 - 1, ny = q => 1 - q / innerHeight * 2;
          out.push({ k, sat: +(Math.max(x1 - x0, y1 - y0) / Math.min(innerWidth, innerHeight)).toFixed(3), ring: +(2 * rB / hr.width).toFixed(2), gap: Math.round(Math.hypot(dx, dy) - rpx),
                     inRect: c[2] < 1 && nx(c[0] - rpx) >= R.x0 - 0.005 && nx(c[0] + rpx) <= R.x1 + 0.005 && ny(c[1] + rpx) >= R.y0 - 0.005 && ny(c[1] - rpx) <= R.y1 + 0.005,
                     shown: B.spotRing.visible });
        }
        sh.m.spot = keep; L.update(1 / 60);
        return out;
      };
    });
    const r2 = [];
    for (const [w, h] of VP4) for (const chase of [true, false]) {
      await resize(page, w, h);
      r2.push(await page.evaluate(([chase, w, h]) => {
        const L = window.__lp, H = window.__shmH, B = shm.built.satellite, M = TUNE.shuttle.mission, out = { vp: w + "x" + h, chase };
        const anim = () => getComputedStyle(el.skipBtn).animationName;
        H.toOrbit({ chase });
        // the wait: the seat cuts to the bay on the frame the doors begin to open (not before); a touch does not end it;
        // the bay satellite drawn only once the doors are open more than doorHide; the house pulsing (not yet calm)
        let cutAt = null, cutBefore = 0, cutLost = 0, hideBad = 0, pulseWait = 0, waitN = 0;
        H.until(() => sh.m && sh.m.step === "lift", 40, (i) => {
          if (i % 40 < 15) L.api.setStick(0.6, 0.2); else L.api.clearStick();
          const av = shmAftView();
          if (sh.doors <= 0 && av) cutBefore++;
          if (sh.doors > 0 && cutAt === null && av) cutAt = +sh.doors.toFixed(4);
          if (cutAt !== null && !av) cutLost++;
          if (sh.m && sh.m.step === "wait" && B.sat.visible !== (sh.doors > M.doorHide)) hideBad++;
          if (sh.m && sh.m.step === "wait") { waitN++; if (anim() === "homePulse") pulseWait++; }
        });
        L.api.clearStick();
        out.wait = { cutAt, cutBefore, cutLost, hideBad, pulseWait, waitN };
        // the aim: the house steady every frame; the picture as the hoop appears (the satellite at rest in the middle)
        H.until(() => sh.m.step === "aim", 20);
        out.atRest = +Math.hypot(sh.m.lat - M.aim.center[0], sh.m.fore - M.aim.center[1]).toFixed(3);
        sh.m.cSnap = true; L.update(1 / 60);
        out.pic = window.__r2meas();
        let pulseAim = 0, aimN = 0;
        const r0 = L.flags.shmReleases || 0;
        H.until(() => (L.flags.shmReleases || 0) > r0, 30, () => { aimN++; if (anim() !== "none") pulseAim++; });
        H.until(() => sh.m.step === "done", 20, () => { if (anim() !== "none") pulseAim++; });
        for (let i = 0; i < 5; i++) L.update(1 / 60);
        out.house = { pulseAim, aimN, done: anim() };
        // the ship turned hard in the lift (his drag at the look's limits), then: the picture, each spot reached by a full
        // drag in its plain direction on the screen, and after the let-go the freed satellite in the picture as it settles
        H.toOrbit({ chase });
        H.until(() => sh.m && sh.m.step === "aim", 40, () => { if (sh.m && sh.m.step === "lift") L.api.setStick(1, 1); else L.api.clearStick(); });
        L.api.clearStick(); sh.m.cSnap = true; L.update(1 / 60);
        out.turned = { look: [+sh.look.yaw.toFixed(1), +sh.look.pitch.toFixed(1)], pic: window.__r2meas(), reach: [], free: null };
        const camQ = sh.m.camQ.clone(), look = [sh.look.yaw, sh.look.pitch];
        for (let k = 0; k < M.aim.corners.length; k++) {
          if (k) {   // (the same turned ship each time: the look and the frame restored, the satellite back in the middle)
            sh.look.yaw = look[0]; sh.look.pitch = look[1]; sh.m.camQ.copy(camQ); sh.m.lat = M.aim.center[0]; sh.m.fore = M.aim.center[1]; sh.m.inside = false; sh.m.cSnap = true; L.update(1 / 60);
          }
          H.spotIs(k); L.update(1 / 60);
          const ps = H.px(H.spotW()), pt = H.px(H.satW()), dx = ps.x - pt.x, dy = ps.y - pt.y;
          const plain = Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, -Math.sign(dy)];
          let inAt = -1;
          for (let i = 0; i < 60 * 3 && inAt < 0; i++) { L.api.setStick(plain[0], plain[1]); L.update(1 / 60); if (sh.m.inside) inAt = +((i + 1) / 60).toFixed(2); }
          out.turned.reach.push({ k, plain, inAt });
          if (k === M.aim.corners.length - 1) {
            // let go there (a lift inside), then 3 s as the ship's look settles: the satellite and the flash in the picture
            L.api.clearStick(); let outPic = 0, n = 0, flashOut = 0, flashN = 0;
            const R = shmRect();
            const inPic = (p) => { const q = p.clone().project(L.camera); return q.z < 1 && q.x >= R.x0 - 0.02 && q.x <= R.x1 + 0.02 && q.y >= R.y0 - 0.02 && q.y <= R.y1 + 0.02; };
            for (let i = 0; i < 60 * 4; i++) {
              L.update(1 / 60); L.camera.updateMatrixWorld();
              if (!sh.m.free) continue;
              n++; if (!inPic(B.sat.position)) outPic++;
              if (B.flash.visible) { flashN++; if (!inPic(B.flash.position)) flashOut++; }
            }
            out.turned.free = { n, outPic, flashN, flashOut, by: sh.m.releaseBy, lookAfter: [+sh.look.yaw.toFixed(1), +sh.look.pitch.toFixed(1)] };
          }
        }
        L.api.clearStick();
        return out;
      }, [chase, w, h]));
    }
    console.log("MISSION R2 PICTURE\n" + r2.map(r => "  " + JSON.stringify(r)).join("\n"));
    const SATMIN = { chase: 0.22, seat: 0.15 }, RINGMIN = { chase: 1.5, seat: 1.3 }, GAPMIN = 8, PAD = r => r.vp !== "390x844", PHONESEAT = r => r.vp === "390x844" && !r.chase;
    check(`shuttle mission R2 (A-1): as the hoop appears the satellite fills at least ${SATMIN.chase * 100}% of the short side in the chase view (${SATMIN.seat * 100}% from the seat's mission window) and the hoop's outer diameter is at least ${RINGMIN.chase}x the house's (${RINGMIN.seat}x from the window) -- every spot, the three iPad screens (the phone's printed: its house is a third of its width)`,
      r2.length === 8 && r2.filter(PAD).every(r => r.pic.length === 3 && r.pic.every(p => p.shown && p.sat >= SATMIN[r.chase ? "chase" : "seat"] && p.ring >= RINGMIN[r.chase ? "chase" : "seat"])), JSON.stringify(r2.map(r => [r.vp, r.chase, r.pic.map(p => [p.sat, p.ring])])));
    check(`shuttle mission R2 (A-2, A-8): as the hoop appears the satellite is at rest in the middle and the hoop stands APART from it (a gap of at least ${GAPMIN} px) and whole inside the picture's clear rect (inside the glass in the seat, clear of every button) -- every spot, both views, four screens (the phone's seat: whole in the glass, its gap printed -- the hoop toward the nose meets the satellite there)`,
      r2.every(r => r.atRest < 1e-6 && r.pic.every(p => (PHONESEAT(r) || p.gap >= GAPMIN) && p.inRect)), JSON.stringify(r2.map(r => [r.vp, r.chase, r.atRest, r.pic.map(p => [p.gap, p.inRect])])));
    check("shuttle mission R2 (A-1): the house is steady (its pulse stopped, still shown) every frame of the aim, the let-go and the unfold, and pulses again once it is done -- and in the wait it IS pulsing (the reader sees a pulse) -- four screens, both views",
      r2.every(r => r.house.aimN > 0 && r.house.pulseAim === 0 && r.house.done === "homePulse" && r.wait.waitN > 0 && r.wait.pulseWait === r.wait.waitN), JSON.stringify(r2.map(r => [r.vp, r.chase, r.house, r.wait.pulseWait, r.wait.waitN])));
    check("shuttle mission R2 (A-5): from the seat the view cuts to the bay on the frame the doors BEGIN to open (never before), and his drag in the wait does not end it; in the chase view never",
      r2.every(r => r.chase ? r.wait.cutAt === null && r.wait.cutBefore === 0 : r.wait.cutAt !== null && r.wait.cutAt < 0.02 && r.wait.cutBefore === 0 && r.wait.cutLost === 0), JSON.stringify(r2.map(r => [r.vp, r.chase, r.wait])));
    check("shuttle mission R2 (B-7): the satellite left in the bay is drawn only while the doors are open more than doorHide -- every frame of the wait, four screens",
      r2.every(r => r.wait.hideBad === 0), JSON.stringify(r2.map(r => r.wait.hideBad)));
    check(`shuttle mission R2 (B-6): the ship turned hard in the lift (his drag at the look's limits) -- the hoop still apart from the satellite and whole in the picture at every spot, each spot reached by a full drag in its plain direction on the screen inside 2 s, and after the let-go the freed satellite and the flash stay in the picture every frame as the ship settles -- four screens, both views`,
      r2.every(r => Math.abs(r.turned.look[0]) > 10 && r.turned.pic.every(p => (PHONESEAT(r) || p.gap >= GAPMIN) && p.inRect) && r.turned.reach.length === 3 && r.turned.reach.every(c => c.inAt > 0 && c.inAt <= 2) &&
        r.turned.free && r.turned.free.n > 60 && r.turned.free.outPic === 0 && r.turned.free.flashN > 0 && r.turned.free.flashOut === 0), JSON.stringify(r2.map(r => [r.vp, r.chase, r.turned])));
    beat("R2 picture");

    const r2b = await page.evaluate(() => {
      const L = window.__lp, H = window.__shmH, M = TUNE.shuttle.mission, out = {};
      // B-8: a finger pushed over through the lift into the aim moves it, but is not his first command until it has moved
      // it `carry` deg; lifted before that, the coast-in still waits firstWait (not `back`)
      H.toOrbit({ chase: true });
      H.until(() => sh.m && sh.m.step === "aim", 40, () => L.api.setStick(1, 0));
      out.carry = { first: { carry: sh.m.carry, commanded: sh.m.commanded } };
      const at = [sh.m.lat, sh.m.fore];
      H.until(() => sh.m.commanded, 3, () => L.api.setStick(1, 0));
      out.carry.cleared = { moved: +Math.hypot(sh.m.lat - at[0], sh.m.fore - at[1]).toFixed(2), carry: sh.m.carry, commanded: sh.m.commanded };
      L.api.clearStick();
      H.toOrbit({ chase: true });
      H.until(() => sh.m && sh.m.step === "aim", 40, () => L.api.setStick(1, 0));
      L.api.setStick(1, 0); L.update(1 / 60); L.api.clearStick();
      const at2 = [sh.m.lat, sh.m.fore]; let firstMove = -1;
      for (let i = 0; i < 60 * (M.aim.firstWait + 1) && firstMove < 0; i++) { L.update(1 / 60); if (Math.hypot(sh.m.lat - at2[0], sh.m.fore - at2[1]) > 1e-6) firstMove = +((i + 1) / 60).toFixed(2); }
      out.carry.lifted = { commanded: sh.m.commanded, firstMove };
      // (B-8, round 3) a drag held right through a view-button press: every frame the satellite moves the way his drag
      // points ON THE PICTURE DRAWN THAT FRAME; the switch flips the screen's sense of the cap (so the old view's camera
      // would have sent it the wrong way on that frame), and on that frame it waits
      out.switch = [];
      for (const chase of [true, false]) {
        H.toOrbit({ chase }); H.until(() => sh.m && sh.m.step === "aim", 40);
        const sxNow = () => { const C = L.camera; C.updateMatrixWorld(); const a = shmWorld(shmCapPoint(sh.m.lat, sh.m.fore, new THREE.Vector3()), new THREE.Vector3()).project(C), b = shmWorld(shmCapPoint(sh.m.lat + 1, sh.m.fore, new THREE.Vector3()), new THREE.Vector3()).project(C); return Math.sign(b.x - a.x); };
        let wrong = 0, flipped = 0, waitedOnFlip = 0, moved = 0, prev = sxNow(), waitedOnSwitch = null;
        for (let i = 0; i < 24; i++) {
          if (i === 10) { el.viewBtn.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true, pointerType: "touch" })); el.viewBtn.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, cancelable: true, pointerType: "touch" })); }
          const l0 = sh.m.lat; L.api.setStick(1, 0); L.update(1 / 60);
          const dl = sh.m.lat - l0, now = sxNow();
          if (dl !== 0) { moved++; if (Math.sign(dl) * now < 0) wrong++; }
          if (now !== prev) { flipped++; if (dl === 0) waitedOnFlip++; }
          if (i === 10) waitedOnSwitch = dl === 0;
          prev = now;
        }
        L.api.clearStick(); L.api.setView(true);
        out.switch.push({ chase, wrong, flipped, waitedOnFlip, waitedOnSwitch, moved, step: sh.m.step });
      }
      // B-1: the coast-in's travel is kept -- one frame of his command after it does not wipe it
      H.toOrbit({ chase: true }); H.until(() => sh.m && sh.m.step === "aim", 40);
      H.until(() => sh.m.assistDeg > 2, M.aim.firstWait + 3);
      const a0 = sh.m.assistDeg; L.api.setStick(0.6, 0); L.update(1 / 60); L.api.setStick(0.6, 0); L.update(1 / 60); L.api.clearStick();
      out.kept = { before: +a0.toFixed(2), after: +sh.m.assistDeg.toFixed(2) };
      // B-7: over nine orbits the spot is never the same twice running, and every one comes up
      const spots = [];
      for (let i = 0; i < 9; i++) { H.toOrbit({ chase: true }); H.until(() => sh.m && sh.m.step === "aim", 40); spots.push(sh.m ? sh.m.spot : null); }
      out.spots = spots;
      // A-5: with the mission off, the seat is v235's -- never the bay window, no mission camera, no mission
      shm.off = true; H.toOrbit({ chase: false });
      let av = 0, camW = 0, n = 0; H.until(() => sh.ot > 20, 30, () => { n++; if (shmAftView()) av++; if (shm.camW > 0) camW++; });
      out.off = { m: !!sh.m, n, av, camW, doors: +sh.doors.toFixed(2) };
      shm.off = false;
      return out;
    });
    console.log("MISSION R2 FINGER, STREAM, OFF\n  " + JSON.stringify(r2b));
    check("shuttle mission R2 (B-8): a finger pushed over from the lift into the aim moves the satellite but is not his first command until it has moved it `carry` deg; lifted before that, the coast-in still waits firstWait, not `back`",
      r2b.carry.first.carry === true && r2b.carry.first.commanded === false && r2b.carry.cleared.commanded && r2b.carry.cleared.moved > 4 - 1e-6 && r2b.carry.cleared.moved < 4 + 1.5 && r2b.carry.lifted.commanded === false && r2b.carry.lifted.firstMove >= 24.9, JSON.stringify(r2b.carry));
    check("shuttle mission R2 (B-8): a drag held right through a view-button press mid-aim, both ways -- every frame the satellite moves the way his drag points on the picture drawn that frame, and on the frame of the switch the arm waits (round 3: both views now look from behind, so the switch no longer flips the screen's sense; any frame that did flip it waited too)",
      r2b.switch.length === 2 && r2b.switch.every(r => r.wrong === 0 && r.waitedOnSwitch === true && r.waitedOnFlip === r.flipped && r.moved >= 20 && r.step === "aim"), JSON.stringify(r2b.switch));
    check("shuttle mission R2 (B-1): the coast-in's travel is kept on the mission -- one frame of his command after it does not wipe it",
      r2b.kept.before > 2 && r2b.kept.after >= r2b.kept.before, JSON.stringify(r2b.kept));
    check("shuttle mission R2 (B-7): over nine orbits the spot is never the same twice running, and every spot comes up",
      r2b.spots.length === 9 && r2b.spots.every((k, i) => k !== null && (i === 0 || k !== r2b.spots[i - 1])) && new Set(r2b.spots).size === 3, JSON.stringify(r2b.spots));
    check("shuttle mission R2 (A-5): with the mission off the seat is v235's through 20 s of orbit with the doors open -- never the bay window, no mission camera weight, no mission",
      r2b.off.m === false && r2b.off.n > 600 && r2b.off.av === 0 && r2b.off.camW === 0 && r2b.off.doors === 1, JSON.stringify(r2b.off));
    beat("R2 finger");
  });
  // ---- R4 (v236 round 4, the parent's). The seat's mission window looks at his own bay, so shuttle R1 (none of his body
  // over the dash line) leaves it out; here instead: in every mission step the window shows, the satellite, the hoop and
  // the arm's hand are never under the dash line, on every screen. The scan also counts what of his ship R1 would see
  // there (it must: the hand IS his ship), and a planted dash line at the top of the screen is seen to catch them.
  await sec('R4', async () => {
    const r4 = [];
    for (const [w, h] of VP4) {
      await resize(page, w, h);
      r4.push(await page.evaluate(([w, h]) => {
        const L = window.__lp, H = window.__shmH, C = L.camera, V = THREE.Vector3, box = new THREE.Box3();
        const rectOf = (o) => { box.setFromObject(o); if (box.isEmpty()) return null; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
          for (let k = 0; k < 8; k++) { const q = new V(k & 1 ? box.max.x : box.min.x, k & 2 ? box.max.y : box.min.y, k & 4 ? box.max.z : box.min.z).project(C); if (q.z > 1) continue; const x = (q.x + 1) / 2 * innerWidth, y = (1 - q.y) / 2 * innerHeight; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
          return { x0, x1, y0, y1 }; };
        const drawn = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
        const out = { vp: w + "x" + h, steps: {}, under: [], minClear: 1e9, ownOver: 0, planted: 0, heldAt: {}, heldScan: {} };
        const B = () => shm.built.satellite, hand = () => L.vehicleModel.userData.arm.userData.parts.hand;
        const scan = (dashTop, planted) => {
          C.updateMatrixWorld(); L.scene.updateMatrixWorld(true);
          const parts = [["satellite", B().sat], ["hoop", B().spotEdge], ["hand", hand()]].filter(([, o]) => drawn(o));
          let bad = 0;
          for (const [n, o] of parts) { const r = rectOf(o); if (!r) continue; const clear = dashTop - r.y1; if (!planted) out.minClear = Math.min(out.minClear, Math.round(clear)); if (clear < 0) { bad++; if (!planted && out.under.length < 6) out.under.push([sh.m.step, n, Math.round(clear)]); } }
          return bad;
        };
        H.toOrbit({ chase: false });
        let f = 0; const p0 = L.flags.shmPayoffs || 0;
        const aimed = {};
        for (; f < 60 * 80 && !((L.flags.shmPayoffs || 0) > p0 && !shmAftView()); f++) {
          // the aim: each hoop in turn, then in to the last
          // (round 5: and the satellite HELD at each hoop in turn -- left and right sit lower on the glass -- each for
          // 0.6 s, its settle held off; then in to the last, let go)
          if (sh.m && sh.m.step === "aim") {
            const k = Math.min(2, Math.floor(sh.m.t / 1.2)); if (!aimed[k]) { aimed[k] = 1; sh.m.spot = k; }
            const ph = sh.m.t - k * 1.2;
            if (ph > 0.6 || k === 2 && sh.m.t > 3.0) { const lf = shmSpotLF(sh.m.spot); sh.m.lat = lf[0]; sh.m.fore = lf[1]; out.heldAt[k] = (out.heldAt[k] || 0) + 1; if (!(k === 2 && sh.m.t > 3.0)) { sh.m.settleT = 0; sh.m.idleT = 0; } }
            else if (k < 2) { sh.m.lat = TUNE.shuttle.mission.aim.center[0]; sh.m.fore = TUNE.shuttle.mission.aim.center[1]; sh.m.inside = false; sh.m.idleT = 0; }
          }
          L.update(1 / 60);
          if (!shmAftView() || f % 6) continue;
          const st = sh.m ? sh.m.step : "none"; out.steps[st] = (out.steps[st] || 0) + 1;
          const dashTop = el.dash.getBoundingClientRect().top;
          scan(dashTop, false);
          if (sh.m && sh.m.step === "aim" && sh.m.inside) out.heldScan[sh.m.spot] = (out.heldScan[sh.m.spot] || 0) + 1;
          // what of his own ship R1 would count here
          let own = 0; L.vehicleModel.traverse(o => { if (!o.isMesh || !drawn(o)) return; const r = rectOf(o); if (r && r.y0 < dashTop) own++; }); out.ownOver = Math.max(out.ownOver, own);
          if (f % 60 === 0) out.planted += scan(0, true) > 0 ? 1 : 0;
        }
        out.done = (L.flags.shmPayoffs || 0) > p0;
        // (item 5) the mission over and its window shut: the house is back -- shown, the house picture, pulsing again
        for (let i = 0; i < 60 * 4 && (shm.camW > 0 || i < 30); i++) L.update(1 / 60);
        const hb = el.skipBtn, cs = getComputedStyle(hb), r = hb.getBoundingClientRect();
        out.house = { shown: !hb.classList.contains("hidden") && cs.display !== "none" && cs.visibility !== "hidden" && +cs.opacity > 0.5 && r.width > 20 && r.right > 0 && r.left < innerWidth && r.bottom > 0 && r.top < innerHeight,
          target: hb.dataset.target, calm: hb.hasAttribute("data-calm"), anim: cs.animationName, win: shmAftView(), camW: shm.camW };
        return out;
      }, [w, h]));
    }
    console.log("MISSION WINDOW ABOVE THE DASH (R4)\n" + r4.map(r => "  " + JSON.stringify(r)).join("\n"));
    check("shuttle mission R4 (the parent's, round 4): through the seat's mission window, in every step it shows (the doors and the wait, the lift, the aim with the satellite held at each hoop -- left, right and nose -- the let-go, the unfold, the payoff), the satellite, the hoop and the arm's hand are never under the dash line -- four screens; a dash line planted at the top of the screen is seen to catch them, and his own ship IS in this window (why shuttle R1 leaves it out)",
      r4.length === 4 && r4.every(r => r.done && r.under.length === 0 && ["wait", "lift", "aim", "release", "unfold", "done"].every(st => r.steps[st] > 0) && r.planted > 0 && r.ownOver > 0 && [0, 1, 2].every(k => r.heldScan[k] > 0)),
      JSON.stringify(r4.map(r => ({ vp: r.vp, under: r.under, minClear: r.minClear, steps: r.steps, heldScan: r.heldScan, planted: r.planted, ownOver: r.ownOver }))));
    check("shuttle mission R4b (round 4, item 5): once the mission is over and its window has shut, the house is shown again on the screen and pulsing (its house picture, not held steady, its pulse running) -- four screens",
      r4.every(r => r.house.shown && r.house.target === "house" && !r.house.calm && r.house.anim === "homePulse" && !r.house.win && r.house.camW === 0),
      JSON.stringify(r4.map(r => ({ vp: r.vp, house: r.house }))));
    // R4c (round 4's render run): the house pressed in the lift sends the satellite away for good; the NEXT mission's
    // window, from the doors on, frames the bay -- never that satellite, wherever it went (it once fitted the camera to
    // it, 900 km off, and the window showed black)
    await resize(page, 1280, 800);
    const r4c = await page.evaluate(() => {
      const L = window.__lp, H = window.__shmH, C = L.camera, out = { worst: 0 };
      H.toOrbit({ chase: false });
      H.until(() => sh.m && sh.m.step === "lift" && sh.m.held && sh.m.t >= TUNE.shuttle.mission.sat.liftT * 0.7, 40);
      shHome();
      for (let i = 0; i < 60 * 30 && !(sh.phase === "turn" && sh.doors <= 0.5); i++) L.update(1 / 60);
      out.skipped = sh.phase === "turn";
      H.toOrbit({ chase: false });
      for (let i = 0; i < 60 * 40 && !(sh.m && sh.m.step === "aim" && sh.m.t >= 0.5); i++) {
        L.update(1 / 60);
        if (shmAftView()) out.worst = Math.max(out.worst, Math.round(C.position.distanceTo(sh.P)));
      }
      C.updateMatrixWorld();
      const q = shm.built.satellite.sat.position.clone().project(C);
      out.sat = [+q.x.toFixed(2), +q.y.toFixed(2), +q.z.toFixed(3)];
      out.onGlass = Math.abs(q.x) < 1 && Math.abs(q.y) < 1 && q.z < 1;
      return out;
    });
    check("shuttle mission R4c (round 4): after a mission the house cut short in the lift, the next mission's seat window frames his own bay -- the camera never further than 150 m from him from the doors to the aim, the satellite on the glass",
      r4c.skipped && r4c.worst > 0 && r4c.worst < 150 && r4c.onGlass, JSON.stringify(r4c));
    // R4d (round 5): from the seat, the house pressed in the lift, in the aim and in the release -- the mission's window
    // shut on the frame after the press and his own body hidden again (the seat's own view), and so for the 3 s after
    const r4d = await page.evaluate(() => {
      const L = window.__lp, H = window.__shmH, out = [];
      for (const st of ["lift", "aim", "release"]) {
        H.toOrbit({ chase: false });
        H.until(() => sh.m && sh.m.step === st && sh.m.t >= 0.2, 60);
        const before = { step: sh.m.step, win: shmAftView(), orb: H.snap().orb };
        shHome();
        let open = 0, drawn = 0, n = 0;
        for (let i = 0; i < 180; i++) { L.update(1 / 60); if (shSeatOut()) continue; n++; if (shmAftView()) open++; if (H.snap().orb) drawn++; }
        out.push({ st, before, after: { n, open, drawn, phase: sh.phase, view: L.state.viewChase ? "chase" : "seat" } });
      }
      return out;
    });
    check("shuttle mission R4d (round 5): from the seat, the house pressed in the lift, the aim and the release -- the mission's window open before (his ship drawn in it), shut from the frame after the press and his own body hidden again, for the 3 s after, still in the seat",
      r4d.length === 3 && r4d.every(r => r.before.step === r.st && r.before.win && r.before.orb && r.after.n > 60 && r.after.open === 0 && r.after.drawn === 0 && r.after.view === "seat"), JSON.stringify(r4d));
    await resize(page, 1024, 768);
    beat("R4");
  });
  // ---- M5. hard over, each of four ways, 30 s: harmless, the house up every frame; lifted, it completes
  await sec('M5', async () => {
    const m5 = await page.evaluate(() => {
      const L = window.__lp, H = window.__shmH, S = L.state, out = [];
      for (const [b, p] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        H.toOrbit({ chase: true }); H.until(() => sh.m && sh.m.step === "aim", 40);
        const f0 = H.flags(); let bad = 0, nan = 0, houseOff = 0;
        for (let i = 0; i < 60 * 30; i++) {
          L.api.setStick(b, p); const was = S.exploding; L.update(1 / 60);
          if (S.exploding && !was) bad++;
          if (!Number.isFinite(S.x + S.y + S.z + sh.m.lat + sh.m.fore)) nan++;
          if (el.skipBtn.classList.contains("hidden") || el.skipBtn.dataset.target !== "house") houseOff++;
        }
        L.api.clearStick();
        const t = H.until(() => (L.flags.shmPayoffs || 0) > f0.payoffs, 30);
        out.push({ dir: [b, p], bangs: bad, nan, houseOff, completed: t >= 0, by: sh.m.releaseBy, spot: sh.m.spot });
      }
      return out;
    });
    check("shuttle mission M5: a finger held hard over each of the four ways for 30 s parks the arm harmlessly (no bang, nothing not-a-number, the house up every frame); lifted, it completes",
      m5.length === 4 && m5.every(r => r.bangs === 0 && r.nan === 0 && r.houseOff === 0 && r.completed), JSON.stringify(m5));
    beat("M5");

  });
  // ---- M6. the noisy finger: 16 seeds from the pad on the iPad held upright (820x1180), both views; one seed on real
  // touches (the witness); and two seeds on the phone (390x844), which the framing floors leave out, for no bang only
  await sec('M6', async () => {
    const NOISY = Array.from({ length: 16 }, (_, i) => ({ seed: i + 1, chase: i % 2 === 0, input: i === 0 ? "cdp" : "page" }));
    const noisy = [];
    await resize(page, 820, 1180);
    for (const F of NOISY) { noisy.push(await shmNoisyRun(page, F)); }
    const phone = [];
    await resize(page, 390, 844);
    for (const F of [{ seed: 17, chase: true, input: "page" }, { seed: 18, chase: false, input: "page" }]) phone.push(await shmNoisyRun(page, F));
    await resize(page, 1024, 768);
    beat("M6 noisy");
    // (B-1) his own act: let go by a lift inside or held there, with the coast-in having moved it NOT AT ALL (a settle is
    // the coast-in's end, not his act; a coast that moved it and then a lift is the assist's work)
    const own = noisy.filter(r => (r.by === "lift" || r.by === "hold") && r.assistDeg === 0).length;
    const OWN_MIN = 12;   // (measured round 3, each seed on its own stream, iPad portrait: 13 of 16 in evidence/v236/r3/g2 and g3 (two deals); pinned one seed below)
    const NOISY_T = 20;   // (measured: the slowest seed's payoff 14.8 s of orbit, evidence/v236/g1 and g2; pinned with headroom)
    console.log("MISSION NOISY FINGER (iPad portrait 820x1180; seed 1 on real touches; seeds 17-18 the phone)\n" + noisy.map(r => `  seed ${String(r.seed).padStart(2)} ${r.input === "cdp" ? "real touches" : "in the page "} ${r.chase ? "chase" : "seat "} spot ${r.spot}  released by ${String(r.by).padEnd(6)} (assist ${r.assistDeg} deg, ${r.assistFrames} frames; flag ${r.assistFlagDeg} deg) at ${r.relAt} s, payoff at ${r.payAt} s  bangs ${r.bangs}  lifts ${r.lifts}  inside-lifts ${r.insideLifts}  timeouts ${r.timeouts}`).join("\n") +
      `\n  by his own act (a lift or a hold, no coast-in travel): ${own} of ${noisy.length}\n` +
      phone.map(r => `  phone seed ${r.seed} ${r.chase ? "chase" : "seat "} spot ${r.spot} released by ${r.by} payoff at ${r.payAt} s bangs ${r.bangs}`).join("\n"));
    check(`shuttle mission M6 (A1): a noisy finger (wobbling, lifting, overshooting) from the pad on 16 seeds, iPad portrait 820x1180, chase and seat, each seed dealt its hoop off its own stream (seed 1 on REAL touches, the witness): no bang, every one completes inside ${NOISY_T} s of orbit, and at least ${OWN_MIN} of 16 let go by his own act (a lift inside, or held there, the coast-in having moved it not at all) -- ${own} of 16; every seed's coast-in travel reported`,
      noisy.length === 16 && noisy.every(r => r.bangs === 0 && r.payAt > 0 && r.payAt <= NOISY_T && r.timeouts === 0 && r.assistDeg !== null) && own >= OWN_MIN && noisy[0].input === "cdp" && noisy[0].payAt > 0, JSON.stringify(noisy.map(r => [r.seed, r.spot, r.by, r.payAt, r.bangs])));
    check(`shuttle mission M6 (B-3): two noisy seeds on the phone (390x844), chase and seat: no bang, both complete inside ${NOISY_T} s`,
      phone.length === 2 && phone.every(r => r.bangs === 0 && r.payAt > 0 && r.payAt <= NOISY_T && r.timeouts === 0), JSON.stringify(phone.map(r => [r.seed, r.spot, r.by, r.payAt, r.bangs])));

  });
  // ---- M7, M8, M10, M19. the house at seven moments; the way home the same as with no mission; nothing added or taken
  await sec('M7, M8, M19', async () => {
    await resize(page, 1024, 768);
    const MOMENTS = [["wait", "sh.m.step === 'wait' && sh.doors >= 1"], ["lift", "sh.m.step === 'lift' && sh.m.held && sh.m.t > 2"], ["aimOut", "sh.m.step === 'aim'"], ["aimIn", "sh.m.step === 'aim' && sh.m.inside"],
      ["release", "sh.m.step === 'release'"], ["unfold", "sh.m.step === 'unfold' && sh.m.t > 1"], ["stowing", "sh.m.step === 'done' && !sh.m.stowed"]];
    // the reference: the same flight with no mission (shm.off: the harness's switch, never the game's), pressed at the same orbit time
    const homeRun = (o) => page.evaluate(async (o) => {
      const L = window.__lp, H = window.__shmH, S = L.state;
      shm.off = !!o.off;
      H.toOrbit({ chase: true });
      const test = new Function("return " + o.until);
      if (o.off) H.until(() => sh.ot >= o.ot - 1e-9, 60);
      else {
        H.until(() => sh.m && test(), 60, () => { if (o.name === "aimIn" && sh.m && sh.m.step === "aim") { const lf = shmSpotLF(sh.m.spot); sh.m.lat = lf[0]; sh.m.fore = lf[1]; L.api.setStick(0, 0); } });
      }
      const ot = sh.ot, h0 = L.flags.shuttleHomes || 0;
      const r = el.skipBtn.getBoundingClientRect();
      shm.off = false;
      return { ot, cx: r.left + r.width / 2, cy: r.top + r.height / 2, h0, step: sh.m ? sh.m.step : null, inside: sh.m ? sh.m.inside : null };
    }, o);
    const tapHouse = async (at) => {
      const cdp = await page.context().newCDPSession(page);
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: Math.round(at.cx), y: Math.round(at.cy), id: 2, radiusX: 8, radiusY: 8, force: 1 }] });
      await page.waitForFunction((h0) => (window.__lp.flags.shuttleHomes || 0) > h0, at.h0, { timeout: 5000, polling: 20 }).catch(() => {});
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      await cdp.detach();
    };
    const timeline = (o) => page.evaluate((o) => {
      const L = window.__lp, S = L.state;
      L.api.clearStick();   // (his finger off once the house is pressed: the way home hands-off)
      const out = { homes: (L.flags.shuttleHomes || 0) - o.h0, phase0: sh.phase, frames: {}, ends: {}, tones: {}, buttons: [], stepHome: sh.m ? sh.m.step : null };
      // the turn, the burn, re-entry, frame by frame; and (two of them) on to the pad
      const real = window.setTone, seen = {};
      out.mine = [];
      window.setTone = function (name, type, f, g) { if (g > 1e-4) seen[name] = 1; if (/shuttlemission\.js/.test(new Error().stack || "")) out.mine.push(name); return real.apply(this, arguments); };
      let prev = sh.phase, armClash = 0, satShown = [];
      for (let i = 0; i < 60 * (o.land ? 420 : 30); i++) {
        // (the probe can see: one tone planted on one row, heard by the same wrapper)
        if (o.plant && i < 2) window.setTone("shmPlanted", "sine", 440, i === 0 ? 0.02 : 0);
        L.update(1 / 60);
        if (out.bodies0 === undefined && shm.camW === 0 && !shmAftView()) out.bodies0 = BODIES.filter(b => !b.dock && b.mesh && !b.mesh.visible).length + (el.skipBtn.hasAttribute("data-calm") ? 10 : 0);
        out.frames[sh.phase] = (out.frames[sh.phase] || 0) + 1;
        if (sh.phase !== prev) { out.ends[prev] = { x: +S.x.toFixed(2), y: +S.y.toFixed(2), z: +S.z.toFixed(2), q: sh.Q.toArray().map(v => +v.toFixed(4)) }; prev = sh.phase; }
        if (sh.phase === "turn" || sh.phase === "burn") { const B = shm.built.satellite; satShown.push(B.sat.visible ? (sh.m && !sh.m.free && !sh.m.held ? "bay" : "free") : "-"); }
        if (!o.land && sh.phase === "glide") break;
        if (o.land && sh.phase === "pad") break;
      }
      window.setTone = real;
      out.tones = Object.keys(seen).sort();
      out.landed = (L.flags.shuttleLandings || 0); out.endPhase = sh.phase;
      out.satAtReentry = shm.built.satellite.sat.visible;
      out.satShown = [...new Set(satShown)];
      out.bodiesEnd = BODIES.filter(b => !b.dock && b.mesh && !b.mesh.visible).length + (el.skipBtn.hasAttribute("data-calm") ? 10 : 0);
      return out;
    }, o);
    const m7 = [];
    for (const [name, until] of MOMENTS) {
      const at = await homeRun({ name, until });
      await tapHouse(at);
      const tl = await timeline({ h0: at.h0, land: name === "aimIn" || name === "unfold", plant: name === "wait" });
      const ref0 = await homeRun({ off: true, ot: at.ot });
      await page.evaluate(() => shHome());
      const ref = await timeline({ h0: ref0.h0, land: name === "aimIn" || name === "unfold" });
      const same = ["turn", "burn", "reentry"].every(p => tl.frames[p] === ref.frames[p] && JSON.stringify(tl.ends[p]) === JSON.stringify(ref.ends[p]));
      m7.push({ name, step: at.step, inside: at.inside, homes: tl.homes, phase0: tl.phase0, stepHome: tl.stepHome, same, frames: [tl.frames.turn, tl.frames.burn, tl.frames.reentry], refFrames: [ref.frames.turn, ref.frames.burn, ref.frames.reentry],
        landedPad: tl.endPhase, bodies: [tl.bodies0, tl.bodiesEnd], mine: tl.mine, tones: tl.tones, refTones: ref.tones, satAtReentry: tl.satAtReentry, satShown: tl.satShown });
      beat("M7 " + name);
    }
    console.log("MISSION THE HOUSE AT SEVEN MOMENTS\n" + m7.map(r => "  " + JSON.stringify(r)).join("\n"));
    check("shuttle mission M7: the house by a real tap at seven moments (waiting, lifting, aiming outside, aiming inside with the finger down, letting go, unfolding, the arm folding) -- home on that frame (turn), the mission handed back (B-6: the Moon and Mars drawn and the house no longer calm from the first frame the mission's camera has let go, and still at the end), and the turn, the burn and re-entry frame for frame the same as a flight with no mission; the two flown on land hands-off on the pad",
      m7.length === 7 && m7.every(r => r.homes === 1 && r.phase0 === "turn" && r.stepHome === "home" && r.same && r.bodies[0] === 0 && r.bodies[1] === 0) && m7.filter(r => r.name === "aimIn" || r.name === "unfold").every(r => r.landedPad === "pad") &&
        m7.find(r => r.name === "aimIn").inside === true, JSON.stringify(m7.map(r => ({ n: r.name, step: r.step, homes: r.homes, ph: r.phase0, same: r.same, f: r.frames, ref: r.refFrames, pad: r.landedPad, bodies: r.bodies }))));
    check("shuttle mission M19: the mission writes no tone on the way home -- no setTone with shuttlemission.js on the stack, at any of the seven moments (its sounds are one-shots; the wrapper that listens IS heard to hear one planted tone), and the satellite is gone by re-entry -- in the bay under the doors, or floating free, never at re-entry",
      m7.every(r => r.mine.length === 0 && !r.satAtReentry) && m7.find(r => r.name === "wait").tones.includes("shmPlanted") && !m7.some(r => r.refTones.includes("shmPlanted")), JSON.stringify(m7.map(r => ({ n: r.name, mine: r.mine, tones: r.tones, ref: r.refTones, sat: r.satShown }))));

    // M8: the buttons at every step, against the orbit with no mission, on four screens; the registry's keys as v235's
    const m8 = [];
    for (const [w, h] of VP4) {
      await resize(page, w, h);
      m8.push(await page.evaluate(([w, h]) => {
        const L = window.__lp, H = window.__shmH;
        const shown = () => Object.keys(BUTTONS).filter(id => el[id] && !el[id].classList.contains("hidden") && getComputedStyle(el[id]).display !== "none").sort().join(",");
        shm.off = true; H.toOrbit({ chase: true }); H.until(() => sh.doors >= 1, 20); L.update(1 / 60);
        const ref = shown(); shm.off = false;
        H.toOrbit({ chase: true });
        const per = {}; let clash = 0, blocked = 0;
        for (let i = 0; i < 60 * (TUNE.shuttle.mission.aim.firstWait + 30) && !(sh.m && sh.m.step === "done" && sh.m.t > 1); i++) {
          L.update(1 / 60);
          if (sh.ot < TUNE.shuttle.doorsAfter + TUNE.shuttle.doorsT) continue;
          const st = sh.m ? sh.m.step : "none";
          per[st] = per[st] || shown();
          if (btnSlotClashes().length) clash++;
          if (btnObstructions().length) blocked++;
        }
        return { vp: w + "x" + h, ref, per, clash, blocked, keys: Object.keys(BUTTONS).length, done: !!(sh.m && sh.m.step === "done") };
      }, [w, h]));
    }
    const V235_BUTTONS = 42;   // (BUTTONS' keys on HEAD 688e8e7, counted from git show before the first edit)
    check("shuttle mission M8: nothing added, nothing taken -- the buttons drawn at every step of the mission are exactly an orbit's with no mission (the house, the view, the camera, the picker's menu), on four screens, no slot clash, nothing drawn over a control; BUTTONS has v235's keys",
      m8.every(r => r.done && ["wait", "lift", "aim", "release", "unfold", "done"].every(st => r.per[st]) && Object.values(r.per).every(v => v === r.ref) && r.clash === 0 && r.blocked === 0 && r.keys === V235_BUTTONS), JSON.stringify(m8));
    beat("M7 M8 M19");

  });
  // ---- M9. (v238, EDITED to the parent's brief of 2026-12-07: he picks the mission on its card; v236-v237 asked the
  // pool's draw here) the card is the mission; a stub mission's card; a bang on the climb; a skip
  await sec('M9', async () => {
    const m9 = await page.evaluate(() => {
      const L = window.__lp, H = window.__shmH, out = {};
      // (a) each card, twice running, through the card's own path: the same mission twice, then the other
      out.one = [];
      for (const key of ["satellite", "satellite", "dock", "dock", "satellite"]) { const ok = H.card(key); const r = H.toOrbit({ chase: true, noSpawn: true, draw: true }); out.one.push({ key, ok, got: r.key }); }
      out.remembered = localStorage.getItem("lp.mission");
      // (b) a stub mission registered: its card is on the screen and flies it; removed, the registry and the cards as before
      shmRegister("stub", { start: (m) => { m.step = "stub"; }, frame() {}, skip() {}, reset() {}, pose() {}, cam: () => 0, aft: () => false, dragMine: () => false, ensure: () => ({}), chase() {}, seat() {}, card: '<svg viewBox="0 0 10 10"><circle cx="5" cy="5" r="4" fill="#ffd23e"/></svg>' });
      out.stubOk = H.card("stub");
      out.stubCards = [...document.querySelectorAll("#screenMission .missionCard")].map(c => c.dataset.m);
      out.stub = H.toOrbit({ chase: true, noSpawn: true, draw: true }).key;
      L.api.setVehicle("shuttle"); spawnAtAirport(shmPadAirport());   /* (v238 r2) as his mission card spawns him */ L.api.skipScreens();
      delete SHM_MISSIONS.stub; shmCards(); shmChoose("satellite");
      out.restored = { missions: Object.keys(SHM_MISSIONS), cards: [...document.querySelectorAll("#screenMission .missionCard")].map(c => c.dataset.m), pool: L.evpPool("shuttleMission").members.map(m => m.key) };
      // (c) a bang on the climb begins nothing (its stream unmoved); after a skip, the next orbit is his choice again
      L.api.setVehicle("shuttle"); spawnAtAirport(shmPadAirport());   /* (v238 r2) as his mission card spawns him */ L.api.skipScreens();
      const b0 = L.flags.shmBegins || 0, seed0 = shmSeed;
      L.api.setThrottle(true);
      for (let i = 0; i < 60 * 30 && !(sh.phase === "climb" && sh.t > 10); i++) { if (sh.phase === "climb") L.api.setThrottle(false); L.update(1 / 60); }
      shBang(L.state.x, L.state.y, L.state.z);
      for (let i = 0; i < 60 * 6 && (L.state.exploding || sh.phase !== "pad"); i++) L.update(1 / 60);
      out.climbBang = { begins: (L.flags.shmBegins || 0) - b0, seedMoved: shmSeed !== seed0, phase: sh.phase };
      H.card("dock"); H.toOrbit({ chase: true, noSpawn: true, draw: true }); H.until(() => sh.m && sh.m.step === "aim", 30);
      shHome();
      H.toOrbit({ chase: true, draw: true });
      out.skipThenNext = { key: sh.m && sh.m.key };
      return out;
    });
    check("shuttle mission M9 (a) (v238, EDITED: the card is the mission): through the card's own path, the satellite's card twice running flies the satellite twice, then the dock's card twice the dock twice, then the satellite -- each card's choice stored (lp.mission), never drawn",
      m9.one.length === 5 && m9.one.every(r => r.ok && r.got === r.key) && m9.remembered === "satellite", JSON.stringify(m9.one));
    check("shuttle mission M9 (b): a mission registered (a harness stub with its picture) gets its own card and its card flies it; removed, the registry, the cards and the pool are as before",
      m9.stubOk && m9.stubCards.join() === "satellite,dock,stub" && m9.stub === "stub" && m9.restored.missions.join() === "satellite,dock" && m9.restored.cards.join() === "satellite,dock" && m9.restored.pool.join() === "satellite,dock", JSON.stringify(m9));
    check("shuttle mission M9 (c): a bang on the climb begins nothing (no mission begun, its stream unmoved); after a mission skipped by the house, the next flight from the pad -- spawned as his card spawns him (round 2), no picker shown -- is his last card's again",
      m9.climbBang.begins === 0 && !m9.climbBang.seedMoved && m9.skipThenNext.key === "dock", JSON.stringify({ climb: m9.climbBang, skip: m9.skipThenNext }));
    beat("M9");

    // (d) the streams, on a fresh page, both GLBs landed first: Math.random (the page's), rnd() and shRnd -- delta 0 across
    // the build and the draw; each counter shown to see one planted draw
    {
      const p2 = await newPage(1024, 768);
      await p2.page.evaluate(shmInstall);
      // (the card picked ONCE, then waited for: a poll that picked it again would draw shRnd once per poll)
      await p2.page.evaluate(() => { const L = window.__lp; L.noRender = true; L.api.setVehicle("shuttle"); spawnAtAirport(shmPadAirport());   /* (v238 r2) as his mission card spawns him */ L.api.skipScreens(); });
      await p2.page.waitForFunction(() => modelState.shuttleOrbiter === "ready" && modelState.shuttleStack === "ready", null, { timeout: 90000, polling: 200 }).catch(() => {});
      const d = await p2.page.evaluate(() => {
        const L = window.__lp, H = window.__shmH;
        // every draw on the three streams, counted when the mission's own file is on the stack (wrapped by name: the game
        // calls them by name, and shSeeded hands three.js shRnd by name)
        const mine = () => /shuttlemission\.js/.test(new Error().stack || "");
        const n = { page: 0, rnd: 0, sh: 0 }, R = Math.random, Rn = window.rnd, Rs = window.shRnd;
        Math.random = function () { if (mine()) n.page++; return R.apply(this, arguments); };
        window.rnd = function () { if (mine()) n.rnd++; return Rn.apply(this, arguments); };
        window.shRnd = function () { if (mine()) n.sh++; return Rs.apply(this, arguments); };
        // (M9 d, v238 r3) the flight IN HIS STATE -- spawned as his mission card spawns him (origin 1), the satellite chosen
        // -- from the pad through its payoff: the draws counted over this flight alone
        const c0 = Object.assign({}, n);
        H.toOrbit({ chase: true });
        const cardFlight = { key: sh.m && sh.m.key, origin: state.originIdx, dir: state.dirIdx, dest: state.destIdx };
        { const q0 = L.flags.shmPayoffs || 0; H.until(() => (L.flags.shmPayoffs || 0) > q0 && sh.m.t > 2, 60); cardFlight.payoff = (L.flags.shmPayoffs || 0) - q0; }
        const flight = Object.assign(cardFlight, { page: n.page - c0.page, rnd: n.rnd - c0.rnd, sh: n.sh - c0.sh });
        // (M11) the same flight from the same seeds with no mission first (shm.off): where it leaves shSeed and rnd's seed
        // (a page's first flight draws for the world's first-time builds, so a warm-up flight with no mission comes first)
        // (v238 r2) these three flights keep v237's spawn (origin 0, `oldSpawn`): from the card's (origin 1) two flights with
        // NO mission from the same seeds already disagree -- scenery.js streams in near California's airport on the climb
        // and draws rnd (120 draws against 42), so the pair's premise fails without any mission (evidence/v238/r2/diag-m11.txt)
        shm.off = true; H.toOrbit({ chase: true, oldSpawn: true }); shm.off = false;
        const sh0 = shSeed, r0 = seed;
        H.toOrbit({ chase: true, oldSpawn: true });
        const atOrbit = { sh: shSeed, rnd: seed, key: sh.m && sh.m.key, off: null };
        const p0 = L.flags.shmPayoffs || 0;
        H.until(() => (L.flags.shmPayoffs || 0) > p0 && sh.m.t > 2, 60);
        atOrbit.payoff = (L.flags.shmPayoffs || 0) - p0;
        shSeed = sh0; seed = r0; shm.off = true; H.toOrbit({ chase: true, oldSpawn: true }); atOrbit.off = { sh: shSeed, rnd: seed }; shm.off = false;
        // the counters can see: the mission's things built with its stream switched off (the page's draws), inside the
        // shuttle's (shRnd's), and a draw with the pool's own stream taken away (rnd's)
        const keep = window.shmSeeded, built = shm.built;
        window.shmSeeded = (fn) => fn();
        const s0 = Object.assign({}, n);
        shm.built = null; shmEnsure();
        shSeeded(() => { shm.built = null; shmEnsure(); });
        window.shmSeeded = keep; shm.built = built;
        // (v238, EDITED: the pool no longer draws) the mission's stream routed through the game's rnd() for one burst of
        // the satellite's sparks: rnd's counter must see those draws
        { const keepS = window.shmRnd, sd = shmSeed; window.shmRnd = () => window.rnd(); shmSparks({ free: null, sparkT: -1 }); window.shmRnd = keepS; shmSeed = sd; }
        const sees = { page: n.page - s0.page, rnd: n.rnd - s0.rnd, sh: n.sh - s0.sh };
        Math.random = R; window.rnd = Rn; window.shRnd = Rs;
        return { flight, sees, atOrbit, landed: modelState.shuttleOrbiter + "/" + modelState.shuttleStack };
      });
      check("shuttle mission M9 (d): the mission draws nothing from the page's stream, the game's rnd() or the shuttle's shRnd -- over a flight in HIS state (spawned as his card spawns him: origin 1, dir 1, dest 0; v238 r3), from the pad through its payoff, no draw on any of the three with shuttlemission.js on the stack (both GLBs landed first: " + d.landed + "); each counter seen to count the mission's draws when its own stream is taken away",
        d.landed === "ready/ready" && d.flight.key === "satellite" && d.flight.origin === 1 && d.flight.dir === 1 && d.flight.dest === 0 && d.flight.payoff === 1 && d.flight.page === 0 && d.flight.rnd === 0 && d.flight.sh === 0 && d.sees.page > 0 && d.sees.rnd > 0 && d.sees.sh > 0, JSON.stringify(d));
      // M11: shSeed and rnd's seed at orbit entry where a flight with no mission leaves them, from the same seeds. (Pinned
      // to HEAD's absolute value it passed twice and moved once: what the first pick of the card draws depends on whether
      // the GLBs had landed yet -- HEAD's own value, evidence/v236/m11-v235-seed.txt, is a race; the pair is not.)
      check("shuttle mission M11 (the draw at orbit entry): what the mission draws as orbit begins (v238: no longer which mission -- his card says that) and the build of its arm and satellite leave shSeed and rnd's seed exactly where the same flight with no mission leaves them, from the same seeds (" + JSON.stringify(d.atOrbit) + ") -- the climb before it is the same flight either way",
        d.atOrbit.key === "satellite" && d.atOrbit.sh === d.atOrbit.off.sh && d.atOrbit.rnd === d.atOrbit.off.rnd, JSON.stringify(d.atOrbit));
      await p2.page.close();
    }

  });
  // ---- M10. the three rules: never blocks (no live solid near him, nothing at the tip -- one planted there IS found)
  await sec('M10', async () => {
    // (v238, EDITED: A7) the three rules asked of EVERY registered mission, each begun through its card: never blocks
    // (the live solids round him never rise), never takes away (no flag goes backwards, no control he had goes)
    const m10all = await page.evaluate(() => {
      const L = window.__lp, H = window.__shmH, S = L.state, out = [];
      const live = () => { let n = 0; L.forEachSolid(b => { if (!L.isSolidHidden(b) && Math.hypot(b.x - S.x, b.z - S.z) < 400) n++; }); return n; };
      // the COUNTS only: a flag that reads a state (which hoop, which start, which runway, a time) is not a tally
      const NOT_COUNTS = new Set(["shmSpot", "shmDockStart", "shuttleRunway", "shuttleArriveDz", "shuttleRetryAt", "shuttleMainsAt"]);
      const flagsNow = () => { const f = {}; for (const k in L.flags) if (typeof L.flags[k] === "number" && !NOT_COUNTS.has(k)) f[k] = L.flags[k]; return f; };
      const btns = () => Object.keys(BUTTONS).filter(id => el[id] && !el[id].classList.contains("hidden") && getComputedStyle(el[id]).display !== "none");
      for (const key of Object.keys(SHM_MISSIONS)) {
        const ok = H.card(key); const r = H.toOrbit({ chase: true, noSpawn: true, draw: true });
        const n0 = live(), f0 = flagsNow(), b0 = btns(); let nMax = n0;
        const p0 = L.flags.shmPayoffs || 0;
        H.until(() => (L.flags.shmPayoffs || 0) > p0 && sh.m && sh.m.t > 2, 70, (i) => { if (i % 15 === 0) nMax = Math.max(nMax, live()); });
        const f1 = flagsNow(), b1 = btns();
        out.push({ key, ok, got: r.key, n0, nMax, payoff: (L.flags.shmPayoffs || 0) - p0, back: Object.keys(f0).filter(k => (f1[k] || 0) < f0[k]), gone: b0.filter(id => !b1.includes(id)) });
      }
      return out;
    });
    check("shuttle mission M10 (v238: every registered mission, each begun through its card): never blocks -- no live solid round him rises from orbit to the payoff; never takes away -- no flag goes backwards and no control he had goes",
      m10all.length >= 2 && m10all.every(r => r.ok && r.got === r.key && r.payoff === 1 && r.nMax === r.n0 && r.back.length === 0 && r.gone.length === 0), JSON.stringify(m10all));
    const m10 = await page.evaluate(() => {
      const L = window.__lp, H = window.__shmH, S = L.state;
      H.toOrbit({ chase: true });
      const live = () => { let n = 0; L.forEachSolid(b => { if (!L.isSolidHidden(b) && Math.hypot(b.x - S.x, b.z - S.z) < 400) n++; }); return n; };
      const n0 = live(); let hits = 0, nMax = 0;
      H.until(() => sh.m && sh.m.step === "done" && sh.m.t > 2, 60, () => {
        nMax = Math.max(nMax, live());
        const p = shm.built.satellite.sat.position;
        if (shm.built.satellite.sat.visible && L.solidQuery(p.x, p.y, p.z, 6, L.SOLID.AIR)) hits++;
      });
      // the probe can see: a solid planted where the satellite is, found
      const p = shm.built.satellite.sat.position;
      const b = addSolidBox(p.x, p.y - 4, p.z, 4, 4, p.y + 4, null, "building");
      const planted = !!L.solidQuery(p.x, p.y, p.z, 6, L.SOLID.AIR);
      const Ls = solidList(); Ls.splice(Ls.indexOf(b), 1);
      return { n0, nMax, hits, planted, gone: !L.solidQuery(p.x, p.y, p.z, 6, L.SOLID.AIR) };
    });
    check("shuttle mission M10: never blocks -- through the whole mission no live solid near him rises and nothing solid is ever at the satellite (a solid planted at it IS found by the same question)",
      m10.nMax === m10.n0 && m10.hits === 0 && m10.planted && m10.gone, JSON.stringify(m10));

  });
  // ---- M12, M13. the cameras: each spot, four screens, both views
  await sec('M12, M13', async () => {
    const m12 = [];
    for (const [w, h] of VP4) {
      await resize(page, w, h);
      for (const chase of [true, false]) m12.push(await page.evaluate(([w, h, chase]) => {
        const L = window.__lp, H = window.__shmH, cam = L.camera, out = { vp: w + "x" + h, chase, spots: [], camUpMin: 1, flash: null };
        const rects = () => Object.keys(BUTTONS).filter(id => el[id] && !el[id].classList.contains("hidden") && getComputedStyle(el[id]).display !== "none").map(id => [id, el[id].getBoundingClientRect()]);
        const orbMeshes = []; L.vehicleModel.userData.orb.traverse(o => { if (o.isMesh) orbMeshes.push(o); });
        const rc = new THREE.Raycaster();
        const blockedRays = (target, half) => {
          let n = 0;
          for (const [ox, oy] of [[0, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
            const p = target.clone().add(new THREE.Vector3(ox * half, oy * half, 0));
            const dir = p.clone().sub(cam.position), d = dir.length(); rc.set(cam.position, dir.normalize()); rc.far = d;
            if (rc.intersectObjects(orbMeshes, false).length) n++;
          }
          return n;
        };
        for (let k = 0; k < TUNE.shuttle.mission.aim.corners.length; k++) {
          H.toOrbit({ chase }); H.until(() => sh.m && sh.m.step === "aim", 40); H.spotIs(k);
          for (let i = 0; i < 90; i++) L.update(1 / 60);
          L.scene.updateMatrixWorld(true); cam.updateMatrixWorld();
          out.camUpMin = Math.min(out.camUpMin, cam.matrixWorld.elements[5]);
          const s = shScale(), satR = TUNE.shuttle.mission.sat.scale * s * 0.8, spotR = TUNE.shuttle.mission.spot.r * s;
          const sat = H.px(H.satW()), spot = H.px(H.spotW());
          const inPic = (q, r) => q.z < 1 && q.x - r >= 0 && q.x + r <= innerWidth && q.y - r >= 0 && q.y + r <= innerHeight;
          const pxR = (p, r) => { const d = p.distanceTo(cam.position); return r / (d * Math.tan(cam.fov * Math.PI / 360)) * innerHeight / 2; };
          const sr = pxR(H.satW(), satR), pr = pxR(H.spotW(), spotR);
          const under = rects().filter(([id, r]) => [[sat, sr], [spot, pr]].some(([q, rr]) => q.x + rr > r.left && q.x - rr < r.right && q.y + rr > r.top && q.y - rr < r.bottom)).map(([id]) => id);
          out.spots.push({ k, sat: [Math.round(sat.x), Math.round(sat.y), Math.round(sr)], spot: [Math.round(spot.x), Math.round(spot.y), Math.round(pr)], satIn: inPic(sat, sr), spotIn: inPic(spot, pr), under,
            blocked: blockedRays(H.satW(), satR * 0.7), aft: shmAftView(), orb: H.snap().orb,
            // (B-7, round 3) the arm drawn, its elbow and its hand on the picture
            arm: H.snap().arm && ["elbow", "hand"].every(n => { const o = L.vehicleModel.userData.arm.userData.parts[n]; return o.visible && inPic(H.px(o.getWorldPosition(new THREE.Vector3())), 0); }) });
        }
        // the probe can see: the camera moved behind the fin, the same rays are blocked
        if (!chase) {
          const keep = cam.position.clone();
          cam.position.copy(shmWorld(new THREE.Vector3(0, 8, 24), new THREE.Vector3())); cam.lookAt(H.satW()); cam.updateMatrixWorld();
          out.seeBlocked = blockedRays(H.satW(), 0.5);
          cam.position.copy(keep);
        }
        // M13: the payoff's flash at its peak: big on the screen, never over the house
        H.toOrbit({ chase }); H.until(() => sh.m && sh.m.step === "done" && sh.m.payT >= TUNE.shuttle.mission.payoff.flashT * 0.15, 60);
        L.scene.updateMatrixWorld(true); cam.updateMatrixWorld();
        const B = shm.built.satellite, fp = H.px(B.flash.position), d = B.flash.position.distanceTo(cam.position);
        const r = B.flash.scale.x / 2 * 0.6 / (d * Math.tan(cam.fov * Math.PI / 360)) * innerHeight / 2;
        const hr = el.skipBtn.getBoundingClientRect(), hx = hr.left + hr.width / 2, hy = hr.top + hr.height / 2;
        out.flash = { vis: B.flash.visible, op: +B.flash.material.opacity.toFixed(2), at: [Math.round(fp.x), Math.round(fp.y)], r: Math.round(r), share: +(Math.PI * r * r / (innerWidth * innerHeight)).toFixed(3), house: Math.round(Math.hypot(fp.x - hx, fp.y - hy) - r), inPic: fp.z < 1 && fp.x > 0 && fp.x < innerWidth && fp.y > 0 && fp.y < innerHeight };
        return out;
      }, [w, h, chase]));
    }
    console.log("MISSION CAMERAS\n" + m12.map(r => "  " + JSON.stringify(r)).join("\n"));
    check("shuttle mission M12: every spot, four screens, chase and the aft window -- the satellite and the spot inside the picture and clear of every button, the camera's up never under the horizon, no ray to the held satellite blocked by his own ship, the arm drawn with its hand on the picture (and in the aft window the orbiter drawn, and the same rays from behind the fin ARE blocked)",
      m12.length === 8 && m12.every(r => r.camUpMin > 0.05 && r.spots.length === 3 && r.spots.every(s => s.satIn && s.spotIn && s.under.length === 0 && s.blocked === 0 && s.arm && (r.chase || (s.aft && s.orb)))) && m12.filter(r => !r.chase).every(r => r.seeBlocked >= 3),
      JSON.stringify(m12.map(r => ({ vp: r.vp, chase: r.chase, spots: r.spots, see: r.seeBlocked }))));
    check("shuttle mission M13: the payoff's flash at its peak is big and on the picture (at least 4% of it) but bounded (at most 30%) and never over the house -- four screens, both views",
      m12.every(r => r.flash.vis && r.flash.op > 0.5 && r.flash.inPic && r.flash.share >= 0.04 && r.flash.share <= 0.3 && r.flash.house > 0), JSON.stringify(m12.map(r => ({ vp: r.vp, chase: r.chase, flash: r.flash }))));
    await resize(page, 1024, 768);
    beat("M10 M12 M13");

  });
  // ---- M14, M15, M16, A5 sounds. the picker, a bang, a relaunch
  await sec('M14, M15, M16, A5 sounds', async () => {
    const m14 = await page.evaluate(() => {
      const L = window.__lp, H = window.__shmH, S = L.state, out = {};
      const shut = () => { for (const id of ["screenVehicle", "screenDir", "screenDest"]) el[id] && el[id].classList.add("hiddenS"); };
      // inside the spot with the finger down: the menu by a press; the world holds; shut without picking: no phantom let-go
      H.toOrbit({ chase: true }); H.until(() => sh.m && sh.m.step === "aim", 40); H.spotIs(1);
      const lf = shmSpotLF(1); sh.m.lat = lf[0]; sh.m.fore = lf[1];
      L.api.setStick(0, 0); L.update(1 / 60);
      const drawn0 = { sat: shm.built.satellite.sat.visible, spot: shm.built.satellite.spotRing.visible, inside: sh.m.inside, touching: !!S.touching, wasTouch: !!sh.m.wasTouch };
      const T0 = sh.m.T, r0 = L.flags.shmReleases || 0;
      el.menuBtn.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true, pointerType: "touch" }));
      const open = menuOpen();
      for (let i = 0; i < 60; i++) L.update(1 / 60);
      out.held = { open, dT: +(sh.m.T - T0).toFixed(3), releases: (L.flags.shmReleases || 0) - r0, drawn0, touchingBehind: S.touching };
      shut();
      L.update(1 / 60); L.update(1 / 60);
      out.resumed = { inside: sh.m.inside, releases: (L.flags.shmReleases || 0) - r0, step: sh.m.step, menu: menuOpen() };
      // the picker opened in the release and in the unfold: held, then resumed
      for (const st of ["release", "unfold"]) {
        H.toOrbit({ chase: true }); H.until(() => sh.m && sh.m.step === st, 60);
        const t0 = sh.m.T; el.menuBtn.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true, pointerType: "touch" }));
        for (let i = 0; i < 30; i++) L.update(1 / 60);
        const dT = sh.m.T - t0; shut();
        const p0 = L.flags.shmPayoffs || 0; H.until(() => (L.flags.shmPayoffs || 0) > p0, 10);
        out[st] = { dT: +dT.toFixed(3), payoff: (L.flags.shmPayoffs || 0) - p0 };
      }
      // another card from the aim: nothing of it drawn
      H.toOrbit({ chase: true }); H.until(() => sh.m && sh.m.step === "aim", 40);
      const before = { sat: shm.built.satellite.sat.visible, spot: shm.built.satellite.spotRing.visible, bodiesHidden: BODIES.some(b => !b.dock && !b.mesh.visible) };
      L.api.setVehicle("prop"); L.api.spawnAt(0, 0); L.api.skipScreens();
      for (let i = 0; i < 20; i++) L.update(1 / 60);
      const B = shm.built.satellite;
      out.bodiesBack = BODIES.every(b => b.dock || b.mesh.visible);
      out.card = { before, after: { m: !!sh.m, sat: B.sat.visible, spot: B.spotRing.visible, glow: B.spotGlow.visible, flash: B.flash.visible, sparks: B.sparks.visible, tip: B.tipGlow.visible, camW: shm.camW } };
      return out;
    });
    check("shuttle mission M14: the picker opened inside the spot with the finger down (his touch seen the frame before, by the game and by the mission) holds the world (mission time unmoved, nothing let go, and no touch in the game behind the cards); shut without picking, two live frames on it is still inside and nothing was let go (no phantom lift); opened in the let-go and the unfold it holds them too, and they finish after",
      m14.held.open && m14.held.dT === 0 && m14.held.releases === 0 && m14.held.drawn0.touching === true && m14.held.drawn0.wasTouch === true && m14.held.touchingBehind === false && m14.held.drawn0.sat && m14.held.drawn0.spot && m14.held.drawn0.inside && m14.resumed.inside && m14.resumed.releases === 0 && m14.resumed.step === "aim" && !m14.resumed.menu &&
        m14.release.dT === 0 && m14.release.payoff === 1 && m14.unfold.dT === 0 && m14.unfold.payoff === 1, JSON.stringify(m14));
    check("shuttle mission M14: another card picked mid-aim leaves nothing of the mission drawn (it WAS drawn before: the satellite and the spot), and the Moon and Mars the mission's camera hid (hidden before) are drawn again",
      m14.card.before.bodiesHidden && m14.bodiesBack && m14.card.before.sat && m14.card.before.spot && !m14.card.after.m && Object.entries(m14.card.after).every(([k, v]) => k === "m" || k === "camW" ? !v : v === false), JSON.stringify(m14.card));

    // (B-6, round 3) the payoff's hold ending in chase: the Moon and Mars back the frame the mission camera has let go;
    // (A-4) in the seat the mission window holds until the arm is home, the lit satellite seen drifting off, then the cut
    const hold = await page.evaluate(() => {
      const L = window.__lp, H = window.__shmH, out = {};
      const hid = () => BODIES.filter(b => !b.dock && b.mesh && !b.mesh.visible).length;
      H.toOrbit({ chase: true }); H.until(() => sh.m && sh.m.step === "done" && sh.m.payT >= 0, 60);
      out.during = hid();
      H.until(() => shm.camW === 0 && !shmAftView(), 20);
      L.update(1 / 60);
      out.after = hid(); out.payT = +sh.m.payT.toFixed(2);
      H.toOrbit({ chase: false }); H.until(() => sh.m && sh.m.step === "done" && sh.m.payT >= 0, 60);
      let lastAft = -1, satSeenLast = false, stowedAtCut = null;
      H.until(() => { if (shmAftView()) { lastAft = sh.m.T; const q = H.px(H.satW()); satSeenLast = shm.built.satellite.sat.visible && q.z < 1 && q.x > 0 && q.x < innerWidth && q.y > 0 && q.y < innerHeight; } else if (stowedAtCut === null) stowedAtCut = sh.m.stowed; return !shmAftView() && sh.m.stowed; }, 30);
      L.update(1 / 60);
      const hidCut = hid();
      out.seat = { hidAtCut: hidCut, stowedAtCut, satSeenLast, lit: +sh.m.lit.toFixed(2), aftNow: shmAftView(), hidden: hid() };
      return out;
    });
    check("shuttle mission B-6/A-4: the payoff's hold ends in chase with the Moon and Mars drawn again (hidden during it); in the seat the mission window holds until the arm is home -- the cut forward comes with it stowed, the lit satellite on the glass to the last aft frame -- and the bodies are back after",
      hold.during >= 2 && hold.after === 0 && hold.seat.stowedAtCut === true && hold.seat.satSeenLast && hold.seat.lit > 0.5 && !hold.seat.aftNow && hold.seat.hidden === 0, JSON.stringify(hold));

    const m15 = await page.evaluate(() => {
      const L = window.__lp, H = window.__shmH, S = L.state, out = {};
      H.toOrbit({ chase: true }); H.until(() => sh.m && sh.m.step === "aim", 40);
      const B = shm.built.satellite;
      out.before = { sat: B.sat.visible, spot: B.spotRing.visible, arm: H.snap().arm, hidden: BODIES.filter(b => !b.dock && b.mesh && !b.mesh.visible).length + (el.skipBtn.hasAttribute("data-calm") ? 10 : 0) };
      shBang(S.x, S.y, S.z);
      let drawn = 0, frames = 0;
      for (let i = 0; i < 60 * 8 && (S.exploding || frames === 0); i++) {
        L.update(1 / 60); frames++;
        if (S.exploding && (B.sat.visible || B.spotRing.visible || B.spotGlow.visible || B.flash.visible || B.sparks.visible || H.snap().arm)) drawn++;
      }
      for (let i = 0; i < 30; i++) L.update(1 / 60);
      out.after = { phase: sh.phase, m: !!sh.m, drawn, frames, hidden: BODIES.filter(b => !b.dock && b.mesh && !b.mesh.visible).length + (el.skipBtn.hasAttribute("data-calm") ? 10 : 0) };
      const p0 = L.flags.shmPayoffs || 0;
      H.toOrbit({ chase: true, noSpawn: true });
      H.until(() => (L.flags.shmPayoffs || 0) > p0, 60);
      out.again = (L.flags.shmPayoffs || 0) - p0;
      return out;
    });
    check("shuttle mission M15: a bang mid-aim (staged: nothing is solid up there) -- the satellite, the spot and the arm drawn before; nothing of the mission drawn while he is in pieces; back on the pad with none on (B-6: the Moon and Mars, hidden before, drawn again and the house not calm); the next flight pays off again",
      m15.before.sat && m15.before.spot && m15.before.arm && m15.before.hidden >= 2 && m15.after.hidden === 0 && m15.after.drawn === 0 && m15.after.phase === "pad" && !m15.after.m && m15.again === 1, JSON.stringify(m15));

    const m16 = await page.evaluate(() => {
      const L = window.__lp, H = window.__shmH, out = { flights: [] };
      // (drawn once first: with nothing rendered the GPU's counts read 0, and the check would see nothing)
      const mem = () => {
        L.renderer.render(L.scene, L.camera); const i = L.renderer.info.memory, ids = new Set(), B = shm.built.satellite, arm = L.vehicleModel.userData.arm;
        // every geometry and material of the mission (its world things, and the arm in the model he is in now)
        for (const root of [B.sat, B.flash, B.sparks, B.tipGlow, B.spotGlow, B.spotRing, B.spotEdge, arm]) root && root.traverse(o => { if (o.geometry) ids.add(o.geometry.uuid); if (o.material) ids.add(o.material.uuid); });
        return { geo: i.geometries, tex: i.textures, kids: L.scene.children.length, byWho: L.scene.children.reduce((a, o) => { const w = window.__m16adds ? window.__m16adds(o) : "?"; a[w] = (a[w] || 0) + 1; return a; }, {}), mine: [...ids].sort().join(), nMine: ids.size };
      };
      // (thunk() is the world's too: the let-go's clank is a thunk with the mission's own file on the stack -- any
      // second one from the mission fails it; the world's are counted apart, `world`, with who called them)
      const calls = { clank: 0, release: 0, beep: 0, chime: 0, world: 0 }, worldBy = [];
      const wrap = (n, k) => { const f = window[n]; window[n] = function () {
        const st = new Error().stack || "";
        if (k === "release" && !/shuttlemission\.js/.test(st)) { calls.world++; worldBy.push({ by: st.split("\n").slice(2, 5).map(l => l.trim().replace(/https?:\/\/[^/]+\/cockpit\/js\//, "")).join(" < "), phase: sh.phase, step: sh.m ? sh.m.step : null, gain: typeof sfxGain === "undefined" ? null : sfxGain }); }
        else calls[k]++;
        return f.apply(this, arguments); }; return () => { window[n] = f; }; };
      const un = [wrap("stageSep", "clank"), wrap("thunk", "release"), wrap("satBeep", "beep"), wrap("chime", "chime")];
      // (round 5) what is added to the scene and by whom: every scene.add with its caller; the mission's own counted by
      // its file on the stack (as M9d and M19 do), from the second flight on
      const where = () => (new Error().stack || "").split("\n").slice(3).filter(l => /cockpit\/js\//.test(l)).slice(0, 4).map(l => l.replace(/^\s*at\s*/, "").replace(/\(?https?:\/\/[^/]+\/cockpit\/js\//, "").replace(/\)$/, "")).join(" < ");
      const adds = new Map(), sAdd = L.scene.add, aiT0 = carrier.aiT;   // (v237, Q-43 l: the carrier's jet clock, put back at the end)
      window.__m16adds = (o) => { const w = adds.get(o.uuid); if (w) return w.split(" < ")[0].replace(/:\d+:\d+$/, ""); return "before M16: " + (o.name || o.type) + (o.isMesh ? "/" + o.geometry.type : "") + "/" + o.children.length; };
      let mineAdds = 0, counting = false;
      L.scene.add = function (...objs) { const w = where(); for (const o of objs) adds.set(o.uuid, w); if (counting && /shuttlemission\.js/.test(new Error().stack || "")) mineAdds++; return sAdd.apply(this, objs); };

      for (let k = 0; k < 3; k++) {
        // a relaunch mid-mission, then a whole one
        H.toOrbit({ chase: true }); H.until(() => sh.m && sh.m.step === "aim", 40);
        L.api.spawnAt(0, 0); L.api.skipScreens(); for (let i = 0; i < 5; i++) L.update(1 / 60);
        const relaunch = { m: !!sh.m, phase: sh.phase, sat: shm.built.satellite.sat.visible, hidden: BODIES.filter(b => !b.dock && b.mesh && !b.mesh.visible).length + (el.skipBtn.hasAttribute("data-calm") ? 10 : 0) };
        H.toOrbit({ chase: true, noSpawn: true });
        for (const key in calls) calls[key] = 0;   // (from orbit on: the boosters and the tank going are stageSep's too)
        const p0 = L.flags.shmPayoffs || 0; H.until(() => (L.flags.shmPayoffs || 0) > p0 && sh.m.t > 1, 60);
        const sounds = Object.assign({}, calls);
        // the card picked again (a new model of him, its arm with it)
        L.api.setVehicle("shuttle"); spawnAtAirport(shmPadAirport());   /* (v238 r2) as his mission card spawns him */ L.api.skipScreens(); for (let i = 0; i < 5; i++) L.update(1 / 60);
        // (round 5) the carrier's own jets (setpieces.js updateCarrier: one off its catapult every aiEvery s, gone 9 s
        // after its run) are a scene child or not by the page's clock, carried in from every section before this one --
        // the one the scene total differed by. Cleared and its clock reset before each count, so the counts compare.
        for (const a of carrier.ai) { L.scene.remove(a.g); a.g.traverse(o => { if (o.userData.ownGeo && o.geometry) o.geometry.dispose(); }); }
        carrier.ai.length = 0; carrier.aiT = TUNE.carrier.aiEvery;
        out.flights.push({ relaunch, sounds, mem: mem() });
        counting = true;   // (from the second flight on)
      }
      // the counter can see: the mission's things built again (its own file adding them to the scene), then put back
      const built = shm.built, before = mineAdds, kids0 = L.scene.children.slice();
      shm.built = null; shmEnsure();
      out.planted = mineAdds - before;
      for (const o of L.scene.children.slice()) if (!kids0.includes(o)) L.scene.remove(o);
      shm.built = built;
      out.mineAdds = before;
      L.scene.add = sAdd;
      // the scene's children that differ between the flights, named
      const keys = new Set(out.flights.flatMap(f => Object.keys(f.mem.byWho)));
      out.byWhoDiff = [...keys].map(k => [k, out.flights.map(f => f.mem.byWho[k] || 0)]).filter(([, n]) => n[0] !== n[1] || n[1] !== n[2]);
      for (const f of out.flights) delete f.mem.byWho;
      delete window.__m16adds;
      carrier.aiT = aiT0;   // (Q-43 l) the page's carrier clock as M16 found it
      un.forEach(f => f());
      out.worldBy = worldBy;
      return out;
    });
    const [, f2, f3] = m16.flights;
    console.log("M16 SCENE\n  " + JSON.stringify({ kids: m16.flights.map(f => f.mem.kids), mineAdds: m16.mineAdds, planted: m16.planted, byWhoDiff: m16.byWhoDiff }));
    check("shuttle mission M16: a relaunch mid-aim leaves no mission on (back on the pad, nothing drawn; B-6: the Moon and Mars drawn, the house not calm); three flights with the card picked again between them -- nothing of the mission accumulates: no scene.add with shuttlemission.js on the stack from the second flight on (the counter IS seen to see the mission's things built once more), the scene's children the same number after each of the three (the carrier's own jets, on the page's clock, cleared first), and every geometry and material of the mission (its world things and the arm of the new model) the very same objects each time (the GPU's own totals are printed: the world streams beside it)",
      m16.flights.every(f => !f.relaunch.m && f.relaunch.phase === "pad" && !f.relaunch.sat && f.relaunch.hidden === 0) && m16.mineAdds === 0 && m16.planted > 0 && f2.mem.kids === m16.flights[0].mem.kids && f3.mem.kids === m16.flights[0].mem.kids && f2.mem.nMine > 10 && m16.flights.every(f => f.mem.mine === m16.flights[0].mem.mine), JSON.stringify(m16.flights.map(f => ({ relaunch: f.relaunch, geo: f.mem.geo, tex: f.mem.tex, kids: f.mem.kids, nMine: f.mem.nMine })).concat([{ mineAdds: m16.mineAdds, planted: m16.planted, byWhoDiff: m16.byWhoDiff }])));
    check("shuttle mission A5: the clank as the hand closes, the clank of the let-go, the beep and the chime each sound exactly once a mission, and none after a relaunch until the next mission plays them",
      m16.flights.every(f => f.sounds.clank === 1 && f.sounds.release === 1 && f.sounds.beep === 1 && f.sounds.chime === 1), JSON.stringify(m16.flights.map(f => f.sounds).concat([{ worldThunks: m16.worldBy }])));
    beat("M14 M15 M16");

  });
  // ---- M17. the arm in the bay, on the landed GLB: the IK, the doors, the sill, the stowed satellite
  await sec('M17', async () => {
    const m17 = await page.evaluate(() => {
      const L = window.__lp, H = window.__shmH, U = () => L.vehicleModel.userData, A = TUNE.shuttle.mission.aim, M = TUNE.shuttle.mission;
      H.toOrbit({ chase: true });
      const out = { imported: !!U().imported, ikMax: 0, hits: [], stowSatClear: null };
      // the IK over the whole diamond
      for (let u = -1; u <= 1.001; u += 0.1) for (let v = -1; v <= 1.001; v += 0.1) {
        if (Math.abs(u) + Math.abs(v) > 1.0001 || v < A.vMin - 1e-6) continue;
        const p = shmCapPoint(A.center[0] + u * A.lat, A.center[1] + v * A.fore, new THREE.Vector3());
        out.ikMax = Math.max(out.ikMax, shmArmPose(p).err);
      }
      // the booms against the doors and the body: rays along each boom's edges (its four long edges), each frame
      // the doors and the hull of the model he is in NOW (every new flight builds a new model: a list kept from the last
      // one tests the arm against a stale ship left where that flight was -- this check's first version did)
      let doors = [], body = [], of = null;
      const meshes = () => {
        if (of === L.vehicleModel) return;
        of = L.vehicleModel; doors = []; body = [];
        for (const n of ["doorL", "doorR"]) { const d = of.getObjectByName(n); if (d) d.traverse(o => { if (o.isMesh) doors.push(o); }); }
        U().orb.traverse(o => { if (o.isMesh && !doors.includes(o)) body.push(o); });
      };
      meshes();
      // (a ray meets an undrawn mesh too: only what is drawn counts -- the belly's heat glow and the packed chute are not hull)
      const drawnM = (o) => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; };
      const rc = new THREE.Raycaster(), a = new THREE.Vector3(), b = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
      const probe = (label) => {
        meshes();
        L.vehicleModel.updateMatrixWorld(true);
        const arm = U().arm, P = arm.userData.parts, s = shScale();
        for (const [nm, len, th] of [["upper", M.arm.upper, M.arm.thick], ["lower", M.arm.lower, M.arm.thick * 0.9], ["hand", M.arm.hand, M.arm.joint * 1.05]]) {
          const o = P[nm]; o.updateMatrixWorld(true);
          for (const [ox, oy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
            a.set(ox * th / 2, oy * th / 2, 0).applyMatrix4(o.matrixWorld); b.set(ox * th / 2, oy * th / 2, len).applyMatrix4(o.matrixWorld);
            const dir = e1.subVectors(b, a), d = dir.length(); rc.set(a, dir.normalize()); rc.far = d;
            const hd = rc.intersectObjects(doors, false).filter(h => drawnM(h.object)), hb = nm === "hand" ? [] : rc.intersectObjects(body, false).filter(h => drawnM(h.object));
            if (hd.length || hb.length) out.hits.push({ label, part: nm, door: hd.length, body: hb.length, what: (hd[0] || hb[0]).object.name, t: +(sh.m ? sh.m.T : 0).toFixed(2) });
          }
        }
      };
      // the lift and the aim to each corner, the stow, and the worst-case skip stows against the closing doors
      H.until(() => sh.m && sh.m.step === "aim", 40, (i) => { if (i % 3 === 0) probe("lift"); });
      for (let k = 0; k < A.corners.length; k++) {
        const lf = shmSpotLF(k);
        for (let q = 0; q <= 1.0001; q += 0.1) { sh.m.lat = A.center[0] + (lf[0] - A.center[0]) * q; sh.m.fore = A.center[1] + (lf[1] - A.center[1]) * q; L.update(1 / 60); probe("aim" + k); }
      }
      H.until(() => sh.m && sh.m.step === "done" && sh.m.stowed, 60, (i) => { if (i % 3 === 0) probe("stow"); });
      for (let k = 0; k < A.corners.length; k++) {
        H.toOrbit({ chase: true }); H.until(() => sh.m && sh.m.step === "aim", 40);
        const lf = shmSpotLF(k); sh.m.lat = lf[0]; sh.m.fore = lf[1]; L.update(1 / 60);
        shHome();
        for (let i = 0; i < 60 * 1.5; i++) { L.update(1 / 60); probe("skip" + k); }
      }
      // (A-7) the house from the reach (the hand not yet closed), the lift and each aim corner: the satellite, panels and
      // all, never through the doors or the hull; a held one WHISKED clear -- several ship-heights off by the time the
      // doors are half shut, its panels unfolding; from the reach it stays in the bay, drawn no more once they are shut
      {
        meshes(); L.vehicleModel.updateMatrixWorld(true);
        const inv0 = new THREE.Matrix4().copy(L.vehicleModel.matrixWorld).invert(), ob = new THREE.Box3(), q0 = new THREE.Vector3();
        U().orb.traverse(o => { if (!o.isMesh || doors.includes(o) || !drawnM(o)) return; o.geometry.computeBoundingBox(); const gb = o.geometry.boundingBox, M4 = new THREE.Matrix4().multiplyMatrices(inv0, o.matrixWorld);
          for (let k = 0; k < 8; k++) ob.expandByPoint(q0.set(k & 1 ? gb.max.x : gb.min.x, k & 2 ? gb.max.y : gb.min.y, k & 4 ? gb.max.z : gb.min.z).applyMatrix4(M4)); });
        const shipH = ob.max.y - ob.min.y;
        out.shipH = +shipH.toFixed(2); out.skips = [];
        const satRays = () => {
          meshes(); L.vehicleModel.updateMatrixWorld(true);
          let n = 0; const B = shm.built.satellite; if (!B.sat.visible) return 0;
          B.sat.updateMatrixWorld(true);
          B.sat.traverse(o => { if (!o.isMesh || !drawnM(o)) return; o.geometry.computeBoundingBox(); const gb = o.geometry.boundingBox;
            const cs = []; for (let k = 0; k < 8; k++) cs.push(new THREE.Vector3(k & 1 ? gb.max.x : gb.min.x, k & 2 ? gb.max.y : gb.min.y, k & 4 ? gb.max.z : gb.min.z).applyMatrix4(o.matrixWorld));
            for (let i = 0; i < 8; i++) for (const bit of [1, 2, 4]) { if (i & bit) continue; const d = e2.subVectors(cs[i | bit], cs[i]), len = d.length(); if (len < 1e-4) continue; rc.set(cs[i], d.normalize()); rc.far = len;
              if (rc.intersectObjects(doors.concat(body), false).some(h => drawnM(h.object))) n++; } });
          return n;
        };
        for (const at of ["reach", "lift", 0, 1, 2]) {
          H.toOrbit({ chase: true });
          if (at === "reach") H.until(() => sh.m && sh.m.step === "lift" && sh.m.t > 0.1 && !sh.m.held, 30);
          else if (at === "lift") H.until(() => sh.m && sh.m.step === "lift" && sh.m.held && sh.m.t > M.sat.liftT * 0.6, 30);
          else { H.until(() => sh.m && sh.m.step === "aim", 40); const lf = shmSpotLF(at); sh.m.lat = lf[0]; sh.m.fore = lf[1]; L.update(1 / 60); }
          const held = !!sh.m.held, mm = sh.m;
          shHome();
          let hits = 0, half = null, shutDrawn = 0;
          for (let i = 0; i < 60 * 3; i++) {
            L.update(1 / 60); hits += satRays();
            if (half === null && sh.doors <= 0.5) {
              const B = shm.built.satellite, loc = B.sat.position.clone().applyMatrix4(new THREE.Matrix4().copy(L.vehicleModel.matrixWorld).invert());
              half = { off: +(ob.distanceToPoint(loc) / shipH).toFixed(2), free: !!mm.free, unfold: +mm.unfold.toFixed(2), drawn: B.sat.visible };
            }
            if (sh.doors <= TUNE.shuttle.mission.doorHide && !mm.free && shm.built.satellite.sat.visible) shutDrawn++;
          }
          out.skips.push({ at, held, hits, half, shutDrawn, free: !!mm.free });
        }
      }
      // the satellite left in the bay, under the shut doors: its box clear of the doors and the floor
      H.toOrbit({ chase: true }); H.until(() => sh.m && sh.m.step === "wait" && sh.doors >= 1, 20);
      shHome(); for (let i = 0; i < 60 * 2; i++) L.update(1 / 60);
      meshes(); L.vehicleModel.updateMatrixWorld(true);
      const sat = shm.built.satellite.sat; sat.visible = true; for (const pv of sat.userData.panels) pv.scale.x = 0.03; sat.scale.setScalar(TUNE.shuttle.mission.sat.scale * shScale()); sat.updateMatrixWorld(true);   // (as the bay draws it: folded)
      shmWorld(shmBay, sat.position); sat.quaternion.copy(sh.Q).multiply(shmQBay); sat.updateMatrixWorld(true);
      // its box in the SHIP's frame (a world box of a turned ship is inflated), and a ray from its middle along each of the
      // ship's axes: the first thing met no nearer than the box's own half-extent that way
      const inv = new THREE.Matrix4().copy(L.vehicleModel.matrixWorld).invert(), box = new THREE.Box3(), q = new THREE.Vector3();
      sat.traverse(o => { if (!o.isMesh) return; o.geometry.computeBoundingBox(); const gb = o.geometry.boundingBox, M4 = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
        for (let k = 0; k < 8; k++) box.expandByPoint(q.set(k & 1 ? gb.max.x : gb.min.x, k & 2 ? gb.max.y : gb.min.y, k & 4 ? gb.max.z : gb.min.z).applyMatrix4(M4)); });
      const cL = box.getCenter(new THREE.Vector3()), c = cL.clone().applyMatrix4(L.vehicleModel.matrixWorld);
      out.satBoxRaw = { min: box.min.toArray().map(v => +(v / shScale()).toFixed(2)), max: box.max.toArray().map(v => +(v / shScale()).toFixed(2)) };
      let hitsSat = 0;
      for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) {
        const dir = new THREE.Vector3(dx, dy, dz).applyQuaternion(sh.Q);
        rc.set(c, dir); rc.far = 1e3;
        const hit = rc.intersectObjects(doors.concat(body), false).filter(h => drawnM(h.object))[0];
        const half = Math.abs(dx * (box.max.x - cL.x) + dy * (box.max.y - cL.y) + dz * (box.max.z - cL.z));
        if (hit && hit.distance < half * 0.98) { hitsSat++; (out.satHits = out.satHits || []).push({ dir: [dx, dy, dz], d: +(hit.distance / shScale()).toFixed(2), half: +(half / shScale()).toFixed(2), door: doors.includes(hit.object) }); }
      }
      sat.visible = false;
      out.stowSatClear = { hitsSat, doors: +sh.doors.toFixed(2) };
      return out;
    });
    const byLabel = {}; for (const h of m17.hits) { const k = h.label + ":" + h.part + (h.door ? ":door" : ":body"); byLabel[k] = (byLabel[k] || 0) + 1; }
    console.log("MISSION ARM GEOMETRY\n  " + JSON.stringify(Object.assign({}, m17, { hits: m17.hits.slice(0, 10), nHits: m17.hits.length, byLabel })));
    const TA = await page.evaluate(() => TUNE.shuttle.mission.arm);
  check("shuttle mission M17: on the landed GLB -- the arm's reach solved within 0.05 m over the whole diamond; its booms never through the doors or the body along the lift, the aim to every corner, the stow and the quick stow on the house against the closing doors; the satellite left in the bay clear inside the shut doors and clear of the folded arm beside it",
      m17.imported && m17.ikMax < 0.05 && m17.hits.length === 0 && m17.stowSatClear.hitsSat === 0 && m17.skips.length === 5 && m17.stowSatClear.doors === 0 && m17.satBoxRaw.min[0] > TA.stowTip[0] + TA.thick / 2, JSON.stringify(Object.assign({}, m17, { hits: m17.hits.slice(0, 8), nHits: m17.hits.length })));
    const SKIP_OFF = 3;   // ship-heights off the hull by the time the doors are half shut
    check(`shuttle mission M17 (A-7): the house from the reach, the lift and each aim corner -- the satellite, panels and all, never through the doors or the hull; a held one whisked clear, at least ${SKIP_OFF} ship-heights off the hull (${m17.shipH} m) by the time the doors are half shut and unfolding; from the reach it stays in the bay (not let go), drawn no more once the doors are shut`,
      m17.skips.length === 5 && m17.skips.every(r => r.hits === 0 && r.shutDrawn === 0 && r.half && (r.held ? r.free && r.half.free && r.half.off >= SKIP_OFF && r.half.unfold > 0 && r.half.drawn : !r.free)) && m17.skips[0].held === false && m17.skips.slice(1).every(r => r.held),
      JSON.stringify({ shipH: m17.shipH, skips: m17.skips }));
    beat("M17");

  });
  // ---- A5 the satellite in the hand when the ship turns (the lift, his drag turning it): never a frame behind the hand
  await sec('A5 the satellite in the hand when the ship turns', async () => {
    const lag = await page.evaluate(() => {
      const L = window.__lp, H = window.__shmH;
      H.toOrbit({ chase: true }); H.until(() => sh.m && sh.m.step === "lift" && sh.m.held, 30);
      let worst = 0;
      for (let i = 0; i < 60; i++) {
        L.api.setStick(1, 0.5); L.update(1 / 60);
        const want = shmWorld(shmHeldAt(sh.m.tip, new THREE.Vector3()), new THREE.Vector3());
        worst = Math.max(worst, want.distanceTo(shm.built.satellite.sat.position));
      }
      L.api.clearStick();
      return { worst: +worst.toFixed(4), turned: Math.abs(sh.look.yaw) > 0.05 };
    });
    check("shuttle mission A5: in the lift his drag turns the ship, and the satellite in the hand is where the hand is on every frame (not a frame behind)",
      lag.turned && lag.worst < 1e-3, JSON.stringify(lag));

  });
  // ---- M20 (Q-41 m). air traffic and the shuttle: a plane on his final and one on the climb -- moved aside, never a bang
  await sec('M20', async () => {
    const m20 = await page.evaluate(() => {
      const L = window.__lp, S = L.state, out = {};
      // his line of travel, off two frames
      const travel = () => { const p0 = [S.x, S.y, S.z]; L.update(1 / 60); const d = [S.x - p0[0], S.y - p0[1], S.z - p0[2]], n = Math.hypot(...d) || 1; return d.map(v => v / n); };
      const run = (label, dist, speed) => {
        const t = L.traffic[0], m0 = L.flags.midairs || 0, b0 = L.flags.shuttleBangs || 0, a0 = (L.flags.shuttleTrafficAside || 0) + (L.flags.shuttleTrafficMoved || 0), x0 = S.exploding;
        const d = travel();
        // staged ON his line, `dist` m ahead, flying straight at him (or, point-blank, still and inside the 13 m test)
        t.alive = true; t.mesh.visible = true; t.x = S.x + d[0] * dist; t.y = S.y + d[1] * dist; t.z = S.z + d[2] * dist;
        t.heading = Math.atan2(d[0], d[2]); t.speed = speed != null ? speed : dist > 20 ? 40 : 0;
        const y0 = t.y; let minD = 1e9, boom = false, jump = 0, away = null, dodging = false, hMax = 0, hSum = 0, from0 = null;
        for (let i = 0; i < 60 * (dist > 20 ? 6 : 1.5); i++) {
          const pr = [t.x, t.y, t.z], h0 = t.heading;
          L.update(1 / 60); minD = Math.min(minD, Math.hypot(t.x - S.x, t.y - S.y, t.z - S.z)); if (S.exploding && !x0) boom = true;
          // (B-9) no frame jumps: what it moved beyond its own flying, per frame
          jump = Math.max(jump, Math.hypot(t.x - pr[0], t.y - pr[1], t.z - pr[2]) - t.speed / 60);
          // (B-9, round 3) its heading turned over the ease, never in one frame; at the ease's end, turned away from him
          if (t.dodge) { if (!dodging) { const ax = pr[0] - S.x, az = pr[2] - S.z, an = Math.hypot(ax, az) || 1; from0 = [ax / an, az / an]; } dodging = true; const dH = Math.abs(Math.atan2(Math.sin(t.heading - h0), Math.cos(t.heading - h0))); hMax = Math.max(hMax, dH); hSum += dH; }
          // (its nose against the way it lay from him when it was moved: where it was turned to point)
          else if (dodging && away === null) { const hx = -Math.sin(t.heading), hz = -Math.cos(t.heading); away = +(hx * from0[0] + hz * from0[1]).toFixed(2); }
        }
        const w = sh.w, ring = w && w.path ? w.path.rings[w.passed + 1] : null;
        const overRing = ring ? Math.round(Math.hypot(t.x - ring.p.x, t.y - ring.p.y, t.z - ring.p.z)) : null;
        return { label, phase: S.phase, midairs: (L.flags.midairs || 0) - m0, bangs: (L.flags.shuttleBangs || 0) - b0, aside: (L.flags.shuttleTrafficAside || 0) + (L.flags.shuttleTrafficMoved || 0) - a0,
          flying: t.alive && t.mesh.visible, minD: Math.round(minD), climbed: Math.round(t.y - y0), boom, overRing, jump: +jump.toFixed(2), away, turn: +hSum.toFixed(2), turnMaxFrame: +hMax.toFixed(3), endD: Math.round(Math.hypot(t.x - S.x, t.y - S.y, t.z - S.z)) };
      };
      // on the climb, over the tower
      const climb = () => { L.api.setVehicle("shuttle"); spawnAtAirport(shmPadAirport());   /* (v238 r2) as his mission card spawns him */ L.api.skipScreens(); L.api.setThrottle(true);
        for (let i = 0; i < 60 * 20 && !(sh.phase === "climb" && sh.t > 12); i++) { if (sh.phase === "climb") L.api.setThrottle(false); L.update(1 / 60); } };
      const final = () => { window.__shmH.toOrbit({ chase: true }); shHome(); for (let i = 0; i < 60 * 120 && !(sh.phase === "final"); i++) L.update(1 / 60); };
      climb(); out.climb = run("climb", 260);
      climb(); out.climbNear = run("climb, point-blank", 8);
      final(); out.final = run("final", 260);
      final(); out.finalNear = run("final, point-blank", 8);
      // (B-9) a plane closing at speed from 20 m: inside the 13 m test as it arrives -- eased clear, never a jump
      final(); out.finalFast = run("final, closing at 150 m/s from 20 m", 20, 150);
      // the same point-blank staging in the plane: still the plane's midair (unchanged)
      L.api.setVehicle("prop"); L.api.teleportAirborne(1500, 0, 300, 180);   // (inside the route: past its end the traffic is re-spawned)
      for (let i = 0; i < 10; i++) L.update(1 / 60);
      out.plane = run("plane, point-blank", 8);
      for (let i = 0; i < 60 * 6 && S.exploding; i++) L.update(1 / 60);
      return out;
    });
    console.log("MISSION AIR TRAFFIC (Q-41 m)\n" + Object.values(m20).map(r => "  " + JSON.stringify(r)).join("\n"));
    check("shuttle mission M20 (Q-41 m): a traffic plane staged on the shuttle's line of travel, 260 m ahead flying at him and point-blank inside the 13 m test, on its climb and on its final -- moved aside (side-slipping and climbing away, or moved clear), still flying, no midair, no bang, and never over his next ring; the same point-blank plane at the prop plane still meets it as before",
      ["climb", "climbNear", "final", "finalNear", "finalFast"].every(k => m20[k].midairs === 0 && m20[k].bangs === 0 && !m20[k].boom && m20[k].flying && m20[k].aside > 0 && (m20[k].overRing === null || m20[k].overRing > 60)) &&
      m20.climb.minD >= 13 && m20.final.minD >= 13 && m20.plane.midairs === 1 && m20.plane.boom, JSON.stringify(m20));
    const TT = await page.evaluate(() => TUNE.shuttle.traffic);
    check(`shuttle mission M20 (B-9): moved clear inside the 13 m test, the plane EASES aside and up over ${TT.aside} s (no frame moves it more than 4 m beyond its own flying: a jump clear would be ${TT.apart} m in one) with its heading turned away from him over the same ease (no frame turns it more than 15% of the turn), and ends at least ${TT.apart} m off -- point-blank on the climb and the final, and closing at 150 m/s`,
      ["climbNear", "finalNear", "finalFast"].every(k => { const r = m20[k]; return r.away !== null && r.away > 0.5 && (r.turn < 0.05 || r.turnMaxFrame <= r.turn * 0.15) && r.jump <= 4 && r.endD >= TT.apart && r.midairs === 0 && !r.boom; }),
      JSON.stringify(["climbNear", "finalNear", "finalFast"].map(k => m20[k])));

  });
  check("shuttle mission: no page errors (models " + landed + ")", errors.length === 0, JSON.stringify(errors.slice(0, 5)));
  await page.close();
};

// ---- one noisy run, pad to payoff: the hand drags about in the wait and the lift (turning the ship), then aims at the
// spot on its screen with slop -- overshooting, lifting now and then, wobbling -- and lets go when it sees it go green
// (after a reaction time; sometimes it just keeps pushing). Touches by makeFinger: real CDP ones for the witness.
async function shmNoisyRun(page, F) {
  const finger = makeFinger(page, { input: F.input });
  await finger.init();
  // (B-2, round 3) each seed is dealt its hoop off its OWN stream: the missions' stream and the last spot set from the
  // seed, so what ran before it on the page never changes which hoop it gets
  const geo = await page.evaluate(([chase, seed]) => { { let h = Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; shmSeed = h >>> 0; } shm.lastSpot = -1; window.__shmH.toOrbit({ chase }); return { W: innerWidth, H: innerHeight, span: Math.min(innerWidth, innerHeight), rx: TUNE.dragRangeX, ry: TUNE.dragRangeY }; }, [F.chase, F.seed]);
  const mul = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const rand = mul(F.seed * 104729);
  const Hd = { down: false, ox: 0, oy: 0, cur: [0, 0], nextLift: 2 + rand() * 4, liftUntil: -1, nextOver: 3 + rand() * 4, overUntil: -1, over: [0, 0], greenAt: -1,
               react: 0.25 + rand() * 0.6, letGoes: rand() < 0.8, ph: rand() * 6.3, wanderT: 0, wander: [0, 0] };
  let t = 0, view = await page.evaluate(() => window.__shmProbe ? window.__shmProbe() : null);
  await page.evaluate(() => {
    window.__shmProbe = () => {
      const m = sh.m; if (!m) return { step: null };
      const H = window.__shmH, out = { step: m.step, inside: m.inside, payoffs: window.__lp.flags.shmPayoffs || 0 };
      if (m.step === "aim") { const a = H.px(H.satW()), b = H.px(H.spotW()); out.d = [b.x - a.x, b.y - a.y]; }
      return out;
    };
  });
  view = await page.evaluate(() => window.__shmProbe());
  const p0 = view.payoffs; let lifts = 0, insideLifts = 0, relAt = -1, payAt = -1;
  const rel0 = await page.evaluate(() => window.__lp.flags.shmReleases || 0);
  const as0 = await page.evaluate(() => [window.__lp.flags.shmAssistFrames || 0, window.__lp.flags.shmAssistDeg || 0]);
  let aDeg = null;
  for (let f = 0; f < 60 * 60; f++) {
    t += 1 / 60;
    let mb = 0, mp = 0, want = true;
    if (view.step === "wait" || view.step === "lift") {
      if (t >= Hd.wanderT) { Hd.wander = [(rand() - 0.5) * 1.6, (rand() - 0.5) * 1.2]; Hd.wanderT = t + 0.8 + rand() * 1.5; want = rand() < 0.7; Hd.rest = !want; }
      if (Hd.rest) want = false;
      mb = Hd.wander[0]; mp = Hd.wander[1];
    } else if (view.step === "aim") {
      // toward the spot as he sees it, a little off; green: let go after his reaction (or keep pushing)
      const d = view.d || [0, 0], n = Math.hypot(d[0], d[1]) || 1;
      mb = d[0] / n * 1.1; mp = -d[1] / n * 1.1;
      if (view.inside) { if (Hd.greenAt < 0) Hd.greenAt = t; if (Hd.letGoes && t - Hd.greenAt >= Hd.react) { want = false; if (Hd.down) insideLifts++; } }
      else Hd.greenAt = -1;
    } else want = false;
    // the slop: overshoots, lifts, a wobble
    if (t >= Hd.nextOver && Hd.overUntil < 0) { Hd.overUntil = t + 0.6; Hd.over = [(rand() - 0.5) * 0.9, (rand() - 0.5) * 0.9]; Hd.nextOver = t + 3 + rand() * 4; }
    if (Hd.overUntil >= 0 && t >= Hd.overUntil) Hd.overUntil = -1;
    if (t >= Hd.nextLift && Hd.liftUntil < 0 && Hd.down) { Hd.liftUntil = t + 0.2 + rand() * 0.8; Hd.nextLift = t + 3 + rand() * 5; await finger.send("touchEnd"); Hd.down = false; lifts++; }
    if (Hd.liftUntil >= 0 && t >= Hd.liftUntil) Hd.liftUntil = -1;
    if (want && Hd.liftUntil < 0 && !Hd.down) { Hd.ox = geo.W * (0.42 + rand() * 0.16); Hd.oy = geo.H * (0.45 + rand() * 0.1); Hd.cur = [0, 0]; await finger.send("touchStart", Hd.ox, Hd.oy); Hd.down = true; }
    if (!want && Hd.down) { await finger.send("touchEnd"); Hd.down = false; }
    if (Hd.down) {
      const k = Math.min(1, (1 / 60) / 0.15), over = Hd.overUntil >= 0 ? Hd.over : [0, 0];
      Hd.cur[0] += (mb - Hd.cur[0]) * k; Hd.cur[1] += (mp - Hd.cur[1]) * k;
      const wob = 0.12 * Math.sin(t * 9 + Hd.ph), wobY = 0.1 * Math.sin(t * 13 + Hd.ph);
      await finger.send("touchMove", Hd.ox + (Hd.cur[0] + over[0] + wob) * geo.span * geo.rx, Hd.oy - (Hd.cur[1] + over[1] + wobY) * geo.span * geo.ry);
    }
    const r = await page.evaluate(async (a) => {
      await window.__ndArrive(...a);
      const L = window.__lp, S = L.state, was = S.exploding;
      L.update(1 / 60);
      const v = window.__shmProbe(); v.bang = S.exploding && !was; v.rel = L.flags.shmReleases || 0; v.ot = sh.ot; v.by = sh.m && sh.m.releaseBy; v.spot = sh.m && sh.m.spot;
      v.aDeg = sh.m ? sh.m.assistDeg : 0; v.aF = L.flags.shmAssistFrames || 0; v.aD = L.flags.shmAssistDeg || 0;
      return v;
    }, finger.args());
    view = r;
    if (r.bang) F.bangs = (F.bangs || 0) + 1;
    if (relAt < 0 && r.rel > rel0) { relAt = +r.ot.toFixed(1); F.by = r.by; F.spot = r.spot; aDeg = +r.aDeg.toFixed(2); F.aF = r.aF - as0[0]; F.aD = +(r.aD - as0[1]).toFixed(2); }
    if (r.payoffs > p0) { payAt = +r.ot.toFixed(1); break; }
  }
  if (Hd.down) { await finger.send("touchEnd"); await finger.flush(); }
  const st = await finger.stats();
  await page.evaluate(() => window.__lp.api.clearStick());
  return { seed: F.seed, input: F.input, chase: F.chase, spot: F.spot, by: F.by || null, relAt, payAt, bangs: F.bangs || 0, lifts, insideLifts, timeouts: st.inputTimeouts,
           assistDeg: aDeg, assistFrames: F.aF == null ? null : F.aF, assistFlagDeg: F.aD == null ? null : F.aD };
}
module.exports.shmInstall = shmInstall;
