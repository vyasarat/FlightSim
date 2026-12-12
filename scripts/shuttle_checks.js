"use strict";
const { fastSkip } = require("./harness_tiers.js");   // (2026-12-12) the fast tier: groups gate.js --run leaves to the nightly run
// THE SPACE SHUTTLE (v235, stage 1 part A), flown the way he flies it: a card, the
// throttle held through 3-2-1, then nothing -- or a noisy finger -- all the way to
// orbit. What it must do every time: count on the one numeral and stand down when he
// lets go; light the main engines before the boosters; clear the tower; roll on to its
// back without ever turning the picture over; drop both boosters on one frame, under
// canopies, into the SEA, and be rid of them; drop the tank at the edge of space; open
// the bay doors over an Earth that fills the lower frame; show the house, pulsing, in a
// slot nobody else holds; and the house brings him back to the pad on a fresh stack,
// for a second flight that does all of it again.
// (v235) `beat`: the harness's heartbeat (headless_test.js), said after each long unit of work -- a noisy flight, an
// airport's sweep, an airport of the apron trucks -- so no stretch between two things the stall watchdog hears runs
// near its 20 minutes (the noisy flights alone ran 22.4 min between two checks). Not a check: names and count unchanged.
// (v237, A7) every page here flies the SATELLITE's mission, as on v236 (the dock's flights are shuttle_dock_checks.js's).
// (v238) chosen through the card's own step (shmChoose), replacing v237's getter on the pool's memory: he picks it now
async function shPinSat(newPage, w, h) {
  const r = await newPage(w, h);
  await r.page.evaluate(() => { shmChoose("satellite"); });
  return r;
}
module.exports = async function shuttleChecks({ newPage, check, beat }) {
  beat = beat || (() => {});
  const FLY = async (page, o) => page.evaluate((o) => {
    const L = window.__lp, S = L.state, s = shScale();
    L.noRender = true;
    let seed = o.seed || 1;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    L.api.setView(o.chase !== false);
    L.api.clearStick();
    const out = { bangs: 0, towerHits: [], camUpMin: 1, frames: 0, t: 0, seen: [], sepBoosters: -1, chutes: 0, splashes: 0, wet: 0,
                  maxPieces: 0, orbitAt: -1, leanMax: 0, phases: {} };
    const f0 = { ch: L.flags.shuttleChutes || 0, sp: L.flags.shuttleSplashes || 0, wet: L.flags.shuttleSplashWet || 0, seps: L.flags.shuttleBoosterSeps || 0, tanks: L.flags.shuttleTankSeps || 0 };
    const pts = [[0, 0, 5.4], [-7.48, 0, 2.7], [7.54, 0, 2.7]];
    const V = new THREE.Vector3();
    let hand = { t: 0, bank: 0, pitch: 0, on: false };
    const dt = o.dt || 1 / 60, maxT = o.maxT || 150;
    // hold the throttle through the count (and on, for the noisy hand, which lifts it as it likes after)
    L.api.setThrottle(true);
    while (out.t < maxT) {
      if (sh.phase !== "pad" && sh.phase !== "count" && o.hand !== "noisy") { L.api.setThrottle(false); L.api.clearStick(); }
      if (o.hand === "noisy" && sh.phase !== "pad" && sh.phase !== "count") {
        hand.t -= dt;
        if (hand.t <= 0) {
          hand.t = 0.2 + rnd() * 0.8;
          hand.on = rnd() > 0.3;
          hand.bank = (rnd() * 2 - 1) * 1.3; hand.pitch = (rnd() * 2 - 1) * 1.3;   // overshooting
          L.api.setThrottle(rnd() > 0.5);
        }
        if (hand.on) L.api.setStick(hand.bank + (rnd() - 0.5) * 0.2, hand.pitch + (rnd() - 0.5) * 0.2); else L.api.clearStick();
      }
      const was = S.exploding, seps = L.flags.shuttleBoosterSeps || 0;
      L.update(dt);
      out.frames++; out.t += dt;
      out.phases[sh.phase] = (out.phases[sh.phase] || 0) + 1;
      if (S.exploding && !was) out.bangs++;
      if ((L.flags.shuttleBoosterSeps || 0) > seps) out.sepBoosters = sh.boosters.length;
      out.maxPieces = Math.max(out.maxPieces, sh.boosters.length + (sh.tank ? 1 : 0));
      out.leanMax = Math.max(out.leanMax, Math.abs(sh.lean.p), Math.abs(sh.lean.y));
      // the stack against everything solid: its tank, its boosters, the orbiter, while they are one
      if (sh.phase === "climb" && !sh.tankGone) {
        for (const [px, py, r] of pts) for (let z = -6; z >= -50; z -= 5) {
          if (px !== 0 && sh.srbGone) continue;
          V.set(px * s, py * s, z * s).applyQuaternion(sh.Q).add(sh.B);
          const h = L.solidQuery(V.x, V.y, V.z, r * s, L.SOLID.AIR, undefined, null, false);
          if (h) out.towerHits.push([h.kind, +out.t.toFixed(2)]);
        }
        const h = L.solidQuery(S.x, S.y + 3 * s, S.z, 7 * s, L.SOLID.AIR, undefined, null, false);
        if (h) out.towerHits.push(["orbiter " + h.kind, +out.t.toFixed(2)]);
      }
      // the camera's up never below the horizon
      L.camera.updateMatrixWorld();
      if (sh.phase !== "pad") out.camUpMin = Math.min(out.camUpMin, L.camera.matrixWorld.elements[5]);
      if (sh.phase === "orbit" && out.orbitAt < 0) out.orbitAt = +out.t.toFixed(1);
      const done = sh.phase === "orbit" && sh.doors >= 1 && (o.until !== "clear" || (sh.boosters.length === 0 && !sh.tank));
      if (done) break;
    }
    L.api.setThrottle(false); L.api.clearStick();
    Object.assign(out, {
      phase: sh.phase, doors: +sh.doors.toFixed(2), rollMax: +(sh.rollMax / Math.PI).toFixed(3), t: +out.t.toFixed(1),
      chutes: (L.flags.shuttleChutes || 0) - f0.ch, splashes: (L.flags.shuttleSplashes || 0) - f0.sp, wet: (L.flags.shuttleSplashWet || 0) - f0.wet,
      seps: (L.flags.shuttleBoosterSeps || 0) - f0.seps, tanks: (L.flags.shuttleTankSeps || 0) - f0.tanks,
      tankSpaceF: +(L.flags.shuttleTankSpaceF || 0).toFixed(2), tankAfterSep: sh.tankAt > sh.sepAt && sh.sepAt > 0,
      pieces: sh.boosters.length + (sh.tank ? 1 : 0), camUpMin: +out.camUpMin.toFixed(3), leanMax: +out.leanMax.toFixed(1),
      towerHits: out.towerHits.slice(0, 5), nHits: out.towerHits.length,
    });
    return out;
  }, o);
  const ok = (r, label) => r.phase === "orbit" && r.doors === 1 && r.bangs === 0 && r.nHits === 0 && r.seps === 1 && r.tanks === 1;

  const { page, errors } = await shPinSat(newPage, 1024, 768);
  // ---- a. the card, the kind, the pad, parked, the site's own stack stepped aside, and a relaunch
  const a = await page.evaluate(() => {
    const L = window.__lp, S = L.state, LS = L.TUNE.launchSite;
    L.noRender = true;
    const card = document.querySelector('.vehCard[data-v="shuttle"]');
    const out = { card: !!card && !card.classList.contains("hiddenS") && !!card.querySelector("svg[viewBox='0 0 200 120']") };
    L.api.setVehicle("shuttle"); spawnAtAirport(shmPadAirport());   /* (v238 r2) as his mission card spawns him */ L.api.skipScreens();
    for (let i = 0; i < 60; i++) L.update(1 / 60);
    out.pad = { kind: L.vehKind(), toPad: +Math.hypot(S.x - LS.x, S.z - LS.z).toFixed(1), parked: L.vehParked(), phase: S.phase,
                stackHidden: !L.lsite.stack.visible, shPhase: sh.phase, rocketish: !!S.vp.rocket, noSteps: L.spdStepsFor ? L.spdStepsFor("shuttle") === null : spdStepsFor("shuttle") === null,
                eject: !el.ejectBtn || el.ejectBtn.classList.contains("hidden") };
    // a relaunch: the picker opens on the vehicles, the shuttle back on its pad, no destination screen
    try { localStorage.setItem("lp.vehicle", "shuttle"); localStorage.setItem("lp.dir", "0"); localStorage.removeItem("lp.start"); } catch (e) {}
    L.api.setVehicle("prop"); L.api.spawnAt(0, 0);
    const nr = L.noRestore; L.noRestore = false;
    lpRestoreChoice();
    L.noRestore = nr;
    out.relaunch = { key: S.vehicleKey, kind: L.vehKind(), shPhase: sh.phase, vehicles: !el.screenVehicle.classList.contains("hiddenS"),
                     dest: !el.screenDest.classList.contains("hiddenS"), parked: L.vehParked(), toPad: +Math.hypot(S.x - LS.x, S.z - LS.z).toFixed(1) };
    L.api.skipScreens();
    return out;
  });
  check("shuttle a: a card in the picker (an inline 200x120 picture, no text); picked, it is its own kind, parked on the launch site's pad " +
    "with the site's own stack stepped aside -- not a rocket, no speed steps, no eject", a.card && a.pad.kind === "shuttle" && a.pad.toPad < 30 && a.pad.parked &&
    a.pad.phase === "TAXI" && a.pad.stackHidden && a.pad.shPhase === "pad" && !a.pad.rocketish && a.pad.noSteps && a.pad.eject, JSON.stringify(a));
  check("shuttle a: a relaunch brings the shuttle back on its pad, the picker open on the vehicles and never the rocket's destination screen",
    a.relaunch.key === "shuttle" && a.relaunch.kind === "shuttle" && a.relaunch.vehicles && !a.relaunch.dest && a.relaunch.parked && a.relaunch.toPad < 30, JSON.stringify(a.relaunch));

  // ---- b. the count: 3-2-1 on the one numeral, owner "shuttle"; let go at 2 and it stands down; the main engines before the boosters
  const b = await page.evaluate(() => {
    const L = window.__lp, S = L.state;
    L.noRender = true;
    L.api.setVehicle("shuttle"); spawnAtAirport(shmPadAirport());   /* (v238 r2) as his mission card spawns him */ L.api.skipScreens();
    for (let i = 0; i < 30; i++) L.update(1 / 60);
    const numeral = () => el.bigNum.classList.contains("on") ? el.bigNum.textContent.trim() : "";
    const out = { first: [], second: [] };
    L.api.setThrottle(true);
    for (let i = 0; i < 60 * 3 && numeral() !== "2"; i++) { L.update(1 / 60); const n = numeral(); if (n && out.first[out.first.length - 1] !== n) out.first.push(n); out.owner = bigNumOwner; }
    L.api.setThrottle(false);
    const sd0 = L.flags.shuttleStoodDown || 0;
    for (let i = 0; i < 30; i++) L.update(1 / 60);
    out.stood = { phase: sh.phase, numeral: numeral(), mains: sh.mains, stoodDown: (L.flags.shuttleStoodDown || 0) - sd0, y: S.phase, parked: L.vehParked() };
    // again, held through: 3-2-1, the mains, then the boosters and lift-off
    const m0 = L.flags.shuttleMainsAt, b0 = L.flags.shuttleBoostersAt;
    L.api.setThrottle(true);
    for (let i = 0; i < 60 * 5 && sh.phase !== "climb"; i++) { L.update(1 / 60); const n = numeral(); if (n && out.second[out.second.length - 1] !== n) out.second.push(n); }
    out.go = { phase: sh.phase, mainsAt: L.flags.shuttleMainsAt, boostersAt: L.flags.shuttleBoostersAt, fresh: L.flags.shuttleMainsAt !== m0 && L.flags.shuttleBoostersAt !== b0,
               numeral: numeral(), shock: L.flags.shockwaves || 0 };
    L.api.setThrottle(false);
    return out;
  });
  check("shuttle b: held, it counts 3-2 on the shared numeral, owner \"shuttle\"; let go at 2 it stands down -- numeral down, engines out, parked again",
    b.first.join("") === "32" && b.owner === "shuttle" && b.stood.phase === "pad" && b.stood.numeral === "" && !b.stood.mains && b.stood.stoodDown === 1 && b.stood.parked, JSON.stringify(b));
  check("shuttle b: held through, 3-2-1, the main engines light before the boosters, and at zero it lifts off",
    b.second.join("") === "321" && b.go.phase === "climb" && b.go.fresh && b.go.mainsAt < b.go.boostersAt && b.go.numeral === "", JSON.stringify(b.second) + " " + JSON.stringify(b.go));

  // ---- c, d, e, f. hands-off at 60 Hz (chase), then at a coarse step (the seat), then noisy fingers on three seeds
  const reset = () => page.evaluate(() => { const L = window.__lp; L.api.setVehicle("shuttle"); spawnAtAirport(shmPadAirport());   /* (v238 r2) as his mission card spawns him */ L.api.skipScreens(); for (let i = 0; i < 10; i++) L.update(1 / 60); });
  await reset();
  const h60 = await FLY(page, { dt: 1 / 60, until: "clear" });
  await reset();
  const hCoarse = await FLY(page, { dt: 1 / 12, chase: false, until: "clear" });
  const noisy = [];
  for (const seed of [11, 22, 33]) { await reset(); noisy.push(await FLY(page, { dt: 1 / 60, hand: "noisy", seed, chase: seed !== 22 })); }
  console.log("SHUTTLE FLIGHTS\n" + [["hands-off 60 Hz", h60], ["hands-off 1/12 s, seat", hCoarse], ...noisy.map((r, i) => ["noisy seed " + [11, 22, 33][i], r])]
    .map(([k, r]) => `  ${k.padEnd(24)} orbit ${r.orbitAt}s  end ${r.t}s  bangs ${r.bangs}  hits ${r.nHits}  roll ${r.rollMax}pi  camUp>=${r.camUpMin}  lean ${r.leanMax}  seps ${r.seps}/${r.tanks}  tankF ${r.tankSpaceF}  chutes ${r.chutes} splashes ${r.splashes} wet ${r.wet}  pieces ${r.pieces}`).join("\n"));
  check("shuttle c: hands-off it always reaches orbit, doors open -- at 60 Hz and at a twelfth of a second -- with no bang and nothing solid touched " +
    "by its tank, boosters or orbiter on the way (the tower among them), inside 60 s of lift-off",
    ok(h60) && ok(hCoarse) && h60.orbitAt < 60 && hCoarse.orbitAt < 60, JSON.stringify({ h60, hCoarse }));
  check("shuttle c: a noisy finger (lifting, overshooting, the throttle on and off) on three seeds: orbit every time, no bang, nothing touched, its lean bounded",
    noisy.every(r => ok(r) && r.leanMax <= 8.01), JSON.stringify(noisy.map(r => ({ orbit: r.orbitAt, bangs: r.bangs, hits: r.towerHits, lean: r.leanMax, phase: r.phase }))));
  check("shuttle d: the roll passes 180 degrees, and the camera's up never goes below the horizon, chase or seat, in any flight",
    [h60, hCoarse, ...noisy].every(r => r.rollMax >= 0.97 && r.camUpMin > 0.05), JSON.stringify([h60, hCoarse, ...noisy].map(r => [r.rollMax, r.camUpMin])));
  check("shuttle e: both boosters let go on the same frame, each under a canopy, both splash into the SEA (terrainEff < seaLevelAt) and are removed; " +
    "the tank goes later, at the edge of space (spaceF >= 0.45), and is removed -- nothing left falling",
    [h60, hCoarse].every(r => r.sepBoosters === 2 && r.chutes === 2 && r.splashes === 2 && r.wet === 2 && r.tankAfterSep && r.tankSpaceF >= 0.45 && r.pieces === 0),
    JSON.stringify([h60, hCoarse].map(r => ({ sep: r.sepBoosters, chutes: r.chutes, splashes: r.splashes, wet: r.wet, tankAfterSep: r.tankAfterSep, tankF: r.tankSpaceF, pieces: r.pieces }))));

  // ---- f. in orbit: the doors open, the Earth fills the lower frame, the orbiter clear of the buttons, the house pulsing, in both screens
  const PIN = {
    pad: ["camBtn", "menuBtn", "throttleBtn", "vehBtn", "viewBtn"],
    count: ["camBtn", "menuBtn", "throttleBtn", "viewBtn"],
    climb: ["camBtn", "menuBtn", "viewBtn"],
    orbit: ["camBtn", "menuBtn", "skipBtn", "viewBtn"],
  };
  const orbitLook = async (pg, w, h) => {
    await pg.setViewportSize({ width: w, height: h });
    await pg.evaluate(() => { window.dispatchEvent(new Event("resize")); });
    return pg.evaluate(() => {
      const L = window.__lp;
      L.noRender = true;
      for (let i = 0; i < 30; i++) L.update(1 / 60);
      L.camera.updateMatrixWorld(); L.scene.updateMatrixWorld(true);   // (no frame is drawn here: the world matrices as a drawn frame has them)
      // the Earth's share of the lower half of the frame, by rays
      const rc = new THREE.Raycaster(), ndc = new THREE.Vector2();
      let hit = 0, n = 0;
      for (let ix = 0; ix <= 10; ix++) for (let iy = 0; iy <= 5; iy++) {
        ndc.set(-1 + ix * 0.2, -1 + iy * 0.2); rc.setFromCamera(ndc, L.camera); n++;
        if (rc.intersectObject(sh.built.earthSphere, false).length) hit++;
      }
      // the orbiter's box on the screen against every control drawn
      const box = new THREE.Box3(), c = new THREE.Vector3();
      const drawn = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
      L.vehicleModel.traverse(o => { if (o.isMesh && drawn(o)) box.expandByObject(o); });
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      const W = innerWidth, H = innerHeight;
      for (let k = 0; k < 8; k++) {
        c.set(k & 1 ? box.max.x : box.min.x, k & 2 ? box.max.y : box.min.y, k & 4 ? box.max.z : box.min.z).project(L.camera);
        const sx = (c.x + 1) / 2 * W, sy = (1 - c.y) / 2 * H;
        x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy);
      }
      const under = [];
      for (const id in BUTTONS) {
        const e = el[id]; if (!e || e.classList.contains("hidden") || getComputedStyle(e).display === "none") continue;
        const r = e.getBoundingClientRect();
        if (r.width && r.left < x1 && r.right > x0 && r.top < y1 && r.bottom > y0) under.push(id);
      }
      const dl = L.vehicleModel.getObjectByName("doorL");
      return { earth: +(hit / n).toFixed(2), orbiter: [x0, y0, x1, y1].map(Math.round), under, W, H,
               doorsDeg: dl ? +((dl.rotation.z - (dl.userData.z0 || 0)) / DEG).toFixed(0) : null,
               house: el.skipBtn.dataset.target, shown: !el.skipBtn.classList.contains("hidden"),
               pulse: getComputedStyle(el.skipBtn).animationName, clashes: btnSlotClashes(), blocked: btnObstructions() };
    });
  };
  // (v239, EDITED: restaged) the orbit itself, with no mission (shm.off, the harness's switch): the satellite's mission
  // frames its bay from step 1 and keeps the house calm until its tenth star (A-11), so the orbit's own look -- the doors
  // by the clock, the Earth below, the orbiter clear of the buttons, the house pulsing -- is read on a flight with none,
  // reached and asserted (orbitReached)
  const orbitReached = await page.evaluate(() => {
    const L = window.__lp;
    L.api.setVehicle("shuttle"); spawnAtAirport(shmPadAirport()); L.api.skipScreens(); L.api.clearStick();
    shm.off = true; L.api.setThrottle(true);
    for (let i = 0; i < 12 * 140 && !(sh.phase === "orbit" && sh.doors >= 1); i++) { if (sh.phase !== "pad" && sh.phase !== "count") L.api.setThrottle(false); L.update(1 / 12); }
    L.api.setThrottle(false); shm.off = false;
    return { phase: sh.phase, doors: sh.doors, m: !!sh.m };
  });
  const fl = await orbitLook(page, 1024, 768), fp = await orbitLook(page, 390, 844);
  check("shuttle f (v239, restaged): the orbit read below was reached with no mission and the doors open", orbitReached.phase === "orbit" && orbitReached.doors >= 1 && !orbitReached.m, JSON.stringify(orbitReached));
  check("shuttle f: in orbit the bay doors are open (~100 deg) and the Earth fills the lower half of the frame -- landscape and portrait",
    [fl, fp].every(r => r.doorsDeg >= 95 && r.earth >= 0.7), JSON.stringify([fl, fp].map(r => ({ doors: r.doorsDeg, earth: r.earth }))));
  check("shuttle f: the orbiter is clear of every button, and the go button is the HOUSE, pulsing, with no slot clash and nothing drawn over a control",
    [fl, fp].every(r => r.under.length === 0 && r.house === "house" && r.shown && r.pulse === "homePulse" && !r.clashes.length && !r.blocked.length), JSON.stringify([fl, fp]));
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.evaluate(() => window.dispatchEvent(new Event("resize")));
  // the buttons, phase by phase
  const btns = await page.evaluate(() => {
    const L = window.__lp, out = {};
    const shown = () => Object.keys(BUTTONS).filter(id => el[id] && !el[id].classList.contains("hidden") && getComputedStyle(el[id]).display !== "none").sort();
    L.api.setVehicle("shuttle"); spawnAtAirport(shmPadAirport());   /* (v238 r2) as his mission card spawns him */ L.api.skipScreens();
    for (let i = 0; i < 20; i++) L.update(1 / 60);
    out.pad = shown();
    L.api.setThrottle(true);
    for (let i = 0; i < 40; i++) L.update(1 / 60);
    out.count = shown();
    for (let i = 0; i < 60 * 8 && sh.phase !== "climb"; i++) L.update(1 / 60);
    L.api.setThrottle(false);
    for (let i = 0; i < 60 * 5; i++) L.update(1 / 60);
    out.climb = shown();
    for (let i = 0; i < 60 * 90 && !(sh.phase === "orbit" && sh.doors >= 1); i++) L.update(1 / 60);
    out.orbit = shown();
    return out;
  });
  check("shuttle f: the buttons, phase by phase, are the pinned ones (pad: the picker and the throttle; the count: the throttle; the climb: none of its own; orbit: the house)",
    Object.keys(PIN).every(k => JSON.stringify(btns[k]) === JSON.stringify(PIN[k])), JSON.stringify(btns));

  // ---- g. the house: back on the pad, whole and parked; and a second flight does it all again
  const g = await page.evaluate(() => {
    const L = window.__lp, S = L.state, LS = L.TUNE.launchSite;
    L.noRender = true;
    const h0 = L.flags.shuttleHomes || 0, l0 = L.flags.shuttleLandings || 0;
    el.skipBtn.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true }));
    for (let i = 0; i < 30; i++) L.update(1 / 60);
    // (v235 part B) the house starts the way home; hands-off it lands, then a fresh stack on the pad
    const began = { phase: sh.phase, w: !!sh.w };
    for (let i = 0; i < 12 * 300 && sh.phase !== "pad"; i++) L.update(1 / 12);
    for (let i = 0; i < 30; i++) L.update(1 / 60);
    const m = L.vehicleModel;
    const vis = n => { const o = m.getObjectByName(n); let v = !!o; for (let p = o; p && v; p = p.parent) if (!p.visible) v = false; return v; };
    return { began, landed: (L.flags.shuttleLandings || 0) - l0 === 1, homes: (L.flags.shuttleHomes || 0) - h0, phase: sh.phase, parked: L.vehParked(), toPad: +Math.hypot(S.x - LS.x, S.z - LS.z).toFixed(1),
             whole: ["tank", "srbL", "srbR", "doorL", "doorR"].every(vis), doors: sh.doors, pieces: sh.boosters.length + (sh.tank ? 1 : 0),
             earth: sh.built.earth.visible, house: el.skipBtn.dataset.target, skipShown: !el.skipBtn.classList.contains("hidden"), spaceF: +S.spaceF.toFixed(2) };
  });
  check("shuttle g: the house (a real press) starts the way home; landed, he is back on the pad on a fresh stack -- whole, parked, doors shut, nothing falling, no Earth, no house",
    g.homes === 1 && g.began.phase === "turn" && g.began.w && g.landed && g.phase === "pad" && g.parked && g.toPad < 30 && g.whole && g.doors === 0 && g.pieces === 0 && !g.earth && g.house !== "house" && !g.skipShown, JSON.stringify(g));
  const again = await FLY(page, { dt: 1 / 60, until: "clear" });
  check("shuttle g: and a second flight does it all again: orbit, doors open, no bang, nothing touched, boosters and tank away and gone",
    ok(again) && again.sepBoosters === 2 && again.splashes === 2 && again.pieces === 0 && again.rollMax >= 0.97, JSON.stringify(again));

  // ---- the pieces: built once, on its own stream; no other vehicle sees any of it
  const k = await page.evaluate(() => {
    const L = window.__lp;
    L.noRender = true;
    L.api.setVehicle("prop"); L.api.spawnAt(0, 0); L.api.skipScreens();
    for (let i = 0; i < 30; i++) L.update(1 / 60);
    return { earth: sh.built.earth.visible, puffs: sh.built.puffMesh.count, chutes: sh.built.chutes.some(c => c.visible), house: el.skipBtn.dataset.target,
             stack: L.lsite.stack.visible, numeral: el.bigNum.classList.contains("on") };
  });
  check("shuttle k: out of it, nothing of the shuttle stays -- no Earth of its own, no smoke, no canopy, no house -- and the launch site's stack is back",
    !k.earth && k.puffs === 0 && !k.chutes && k.house !== "house" && k.stack && !k.numeral, JSON.stringify(k));
  check("shuttle: no page errors", errors.length === 0, JSON.stringify(errors.slice(0, 5)));
  await page.close();
  // (SPEED) the rest of the shuttle is its own modules now, each on its own page(s): shuttle_home_checks,
  // shuttle_noisy_checks, shuttle_round2_checks, shuttle_field_checks, shuttle_apron_checks -- all of them from
  // the functions in this file, so nothing is copied
};

// ===========================================================================================================
// PART B: THE WAY HOME (v235). He presses the house in orbit; it turns tail-first, fires, re-enters glowing,
// glides down a path of rings in wide S-turns, lands by itself on the runway of the airport nearest where he
// is headed, its chute out, and is back on the pad. Checked as he really flies it: hands-off at 60 Hz and at
// the harness's coarse step, at every airport from both sides; a noisy finger on real touch events; his
// stick against the assist; the bang and the free try at the last ring; nose-up and nose-down held.
// ===========================================================================================================
function shbInstall() {
  const L = window.__lp, S = L.state;
  L.noRender = true;
  // (round 4) what the page has really been handed of the noisy finger's touches. Chrome delivers a touch's pointer
  // events on ITS OWN frame clock (rAF-aligned, coalesced), not when the CDP call returns: a move could land before or
  // after the next stepped frame by real time, so the same seed flew a frame differently from run to run (seed 1
  // touched down at 700.2 m in one run and 700.4 m in another). The driver now waits, before each frame, until the page
  // has seen every touch sent for it (shbNoisyFlight), so a frame's input is the same whatever the machine's load.
  // (round 5) and every MOVE counted, not only where the last one landed. The wait used to ask "is the last move's
  // x,y where the page's finger is?" with x = -1 standing for "no move to wait for" -- but -1 is a real place: the
  // finger dragged past the left edge arrives at clientX -1 (seed 4 sent 55 such moves), and every one of those went
  // unwaited, so its pointermove landed a frame early or late by the machine's load (seed 4: 750.5 m or 751.4 m;
  // shuttle_trace.js found it). Chrome hands over every move that changes the position as exactly one pointermove (its
  // coalesced events counted, should two ever share one) and drops a move to the position it already has; the driver
  // counts the same, so the wait is exact for any position, on or off the screen.
  if (!window.__shbIn) {
    const IN = window.__shbIn = { down: 0, up: 0, moves: 0, x: NaN, y: NaN, waits: 0, timeouts: 0 };
    const at = (e) => { IN.x = Math.round(e.clientX); IN.y = Math.round(e.clientY); };
    window.addEventListener("pointerdown", (e) => { IN.down++; at(e); }, true);
    window.addEventListener("pointermove", (e) => { IN.moves += e.getCoalescedEvents ? Math.max(1, e.getCoalescedEvents().length) : 1; at(e); }, true);
    window.addEventListener("pointerup", () => { IN.up++; }, true);
    window.addEventListener("pointercancel", () => { IN.up++; }, true);
  }
  const V = new THREE.Vector3(), box = new THREE.Box3();
  const B = window.__shb = {
    // to orbit: a real flight (hands-off, at a twelfth of a second), then -- for the airport table -- put
    // somewhere else in orbit on a heading of the check's (the orbit's own frame moved, as a teleport moves it)
    toOrbit(o) {
      o = o || {};
      // (round 4: `noSpawn` -- the caller has already picked the shuttle and its start, as the picker does)
      if (!o.noSpawn) { L.api.setVehicle("shuttle"); spawnAtAirport(shmPadAirport());   /* (v238 r2) as his mission card spawns him */ }
      L.api.skipScreens(); L.api.clearStick();
      L.api.setView(o.chase !== false);
      for (let i = 0; i < 10; i++) L.update(1 / 60);
      L.api.setThrottle(true);
      for (let i = 0; i < 12 * 140 && !(sh.phase === "orbit" && sh.doors >= 1); i++) { if (sh.phase !== "pad" && sh.phase !== "count") L.api.setThrottle(false); L.update(1 / 12); }
      L.api.setThrottle(false);
      if (o.z !== undefined) {
        S.x = o.x || 0; S.z = o.z;
        sh.az = o.heading; sh.look.yaw = sh.look.pitch = 0;
        shBasisQ(V.set(-Math.sin(o.heading), 0, -Math.cos(o.heading)), new THREE.Vector3(0, 1, 0), sh.qOrb); sh.qSep.copy(sh.qOrb);
      }
      for (let i = 0; i < 40; i++) L.update(1 / 60);
      return { phase: sh.phase, doors: sh.doors, x: Math.round(S.x), z: Math.round(S.z), heading: +S.heading.toFixed(3), spaceF: +S.spaceF.toFixed(2) };
    },
    // the share of the orbiter's box on the screen that the glow's billboards cover (each a disc of 0.7 of its
    // half-size, where the glow is still bright)
    glowCover() {
      L.camera.updateMatrixWorld(); L.scene.updateMatrixWorld(true);
      const m = L.vehicleModel, U = m.userData;
      box.makeEmpty();
      U.orb.traverse(q => { if (q.isMesh) box.expandByObject(q); });
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      const W = innerWidth, H = innerHeight;
      for (let k = 0; k < 8; k++) {
        V.set(k & 1 ? box.max.x : box.min.x, k & 2 ? box.max.y : box.min.y, k & 4 ? box.max.z : box.min.z).project(L.camera);
        x0 = Math.min(x0, (V.x + 1) / 2 * W); x1 = Math.max(x1, (V.x + 1) / 2 * W); y0 = Math.min(y0, (1 - V.y) / 2 * H); y1 = Math.max(y1, (1 - V.y) / 2 * H);
      }
      x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(W, x1); y1 = Math.min(H, y1);
      const discs = [];
      for (const gl of U.heat || []) {
        if (!gl.visible || gl.material.opacity < 0.05) continue;
        gl.getWorldPosition(V);
        const d = V.distanceTo(L.camera.position);
        V.project(L.camera);
        const r = (gl.scale.x / 2 * 0.7) / (d * Math.tan(L.camera.fov * Math.PI / 360)) * H / 2;
        discs.push([(V.x + 1) / 2 * W, (1 - V.y) / 2 * H, r]);
      }
      if (x1 <= x0 || y1 <= y0) return { cover: 0, box: 0 };
      let n = 0, hit = 0;
      for (let i = 0; i < 24; i++) for (let j = 0; j < 24; j++) {
        const px = x0 + (i + 0.5) / 24 * (x1 - x0), py = y0 + (j + 0.5) / 24 * (y1 - y0);
        n++; if (discs.some(([cx, cy, r]) => (px - cx) ** 2 + (py - cy) ** 2 < r * r)) hit++;
      }
      return { cover: hit / n, box: Math.round((x1 - x0) * (y1 - y0)) };
    },
    // the frame-by-frame record of one way home, from the press to the pad (or maxT)
    begin(o) {
      o = o || {};
      const R = B.R = { o, t: 0, frames: 0, phases: {}, order: [], houseShownAfter: 0, flameWrong: 0, doorsAtTurnEnd: null, turnYaw: null,
        heatMax: 0, heatAtGlide: null, edgeMax: 0, edgeAtGlide: null, coverMax: 0, coverN: 0, jumpMax: 0, jumpAt: null, jumps: [], moved: null,
        bangs: [], retries: [], tdGear: null, gearBeforeTd: null, chuteFirstRoll: null, stop: null, pad: null, ringsAtTd: null, camUpMin: 1,
        prevCam: null, prevV: 0, prevP: null, wasExploding: false, reassembled: false, maxLat: 0, hit: 0, stuck: 0,
        alarmOn: false, alarmSince: -1, alarmFlying: 0, alarmLanding: null, alarmFlagsAtTd: null,
        tries: [], cur: null, letGo: null };
      R.f0 = { homes: L.flags.shuttleHomes || 0, td: L.flags.shuttleLandings || 0, alarms: L.flags.alarms || 0 };
      if (!shHome()) { R.noHome = true; return R; }
      R.idx = sh.w.idx; R.dz = sh.w.dz; R.nRings = sh.w.path.rings.length; R.fwd = sh.w.fwd;
      return R;
    },
    step(dt) {
      const R = B.R;
      const was = S.exploding;
      L.update(dt);
      R.t += dt; R.frames++;
      const ph = sh.phase;
      R.phases[ph] = (R.phases[ph] || 0) + dt;
      if (R.order[R.order.length - 1] !== ph) R.order.push(ph);
      // the house: gone from the press on
      if (!el.skipBtn.classList.contains("hidden") || el.skipBtn.dataset.target === "house") R.houseShownAfter++;
      // the engines: lit only in the burn
      const U = L.vehicleModel && L.vehicleModel.userData;
      if (U && U.mains && sh.w && U.mains[0].visible !== (ph === "burn")) R.flameWrong++;
      if (ph === "burn" && R.doorsAtTurnEnd === null) {
        R.doorsAtTurnEnd = +sh.doors.toFixed(3);
        const n = V.set(0, 0, -1).applyQuaternion(sh.Q);
        const yaw = Math.atan2(-n.x, -n.z);
        R.turnYaw = Math.round(Math.abs(L.wrapPi(yaw - R.fwd)) / Math.PI * 180);
      }
      R.heatMax = Math.max(R.heatMax, sh.heat || 0);
      const edge = +(el.reentryGlow.style.opacity || 0);
      R.edgeMax = Math.max(R.edgeMax, edge);
      if (sh.w && sh.w.moved && !R.moved) R.moved = { spaceF: +sh.w.moved.spaceF.toFixed(3), earthOpaque: sh.w.moved.earthOpaque, dist: Math.round(sh.w.moved.from.distanceTo(sh.w.moved.to)) };
      if ((ph === "glide" || ph === "final") && R.heatAtGlide === null) { R.heatAtGlide = sh.heat; R.edgeAtGlide = edge; R.spritesAtGlide = (U.heat || []).filter(g => g.visible).length; }
      if (ph === "reentry" && state.viewChase && sh.heat > 0.1 && R.frames % 6 === 0) { const c = B.glowCover(); R.coverMax = Math.max(R.coverMax, c.cover); R.coverN++; }
      // nothing jumps that he can see: the camera and his ship move no further in a frame than his speed takes them
      L.camera.updateMatrixWorld();
      R.camUpMin = Math.min(R.camUpMin, L.camera.matrixWorld.elements[5]);
      const cam = L.camera.position, v = Math.max(R.prevV, S.speed);
      const hidden = (sh.built.earth.visible && sh.built.earthSphere.material.opacity >= 0.999) || S.spaceF >= 0.55;
      const bang = S.exploding || was || R.wasExploding;
      const reset = ph === "pad" && R.order[R.order.length - 2] === "stopped" && R.order[R.order.length - 1] === "pad" && R.phases.pad <= dt + 1e-9;   // (the fresh stack on the pad: a free reset after the celebration, like any relaunch)
      if (R.prevCam && !bang && !reset) {
        const d = cam.distanceTo(R.prevCam), dp = R.prevP ? sh.P.distanceTo(R.prevP) : 0;
        const ex = Math.max(d, dp) - (v * dt * 1.6 + 4);
        if (!hidden && ex > R.jumpMax) { R.jumpMax = ex; R.jumpAt = { ph, t: +R.t.toFixed(2), d: +d.toFixed(1), dp: +dp.toFixed(1), v: +v.toFixed(1), spaceF: +S.spaceF.toFixed(2) }; }
        if (ex > 0) R.jumps.push({ ph, hidden, d: Math.round(Math.max(d, dp)), spaceF: +S.spaceF.toFixed(2) });
      }
      R.wasExploding = S.exploding || was;
      R.prevCam = (R.prevCam || new THREE.Vector3()).copy(cam); R.prevP = (R.prevP || new THREE.Vector3()).copy(sh.P); R.prevV = S.speed;
      // the alarm (flight.js, el.alarm): when it came on, and whether it sounded while he was flying a landing
      const al = !!(el.alarm && el.alarm.classList.contains("on"));
      if (al && !R.alarmOn) R.alarmSince = R.t;
      // a bang, and where he comes back (the last ring PASSED; the path's top from the turn, the burn, re-entry)
      if (S.exploding && !was) R.bangs.push({ ph: R.prevPh, t: +R.t.toFixed(1), s: sh.w ? Math.round(sh.w.sNear) : null, x: Math.round(S.x), y: Math.round(S.y), z: Math.round(S.z),
        last: sh.w ? sh.w.last : null, passed: sh.w ? sh.w.passed : null, by: sh.bangBy || null, agl: Math.round(S.y - Math.max(terrainEff(S.x, S.z), TUNE.waterLevel)), alarmLead: R.alarmOn ? +(R.t - R.alarmSince).toFixed(2) : -1 });
      R.alarmOn = al && !S.exploding;
      if (al && !S.exploding && (ph === "glide" || ph === "final")) R.alarmFlying++;
      // (round 3) the TRIES: each from the hand-over or a come-back to its end -- a landing or a bang -- how long it
      // took and how far from the path it went (the nearest path sample, so off either end counts too)
      if (S.exploding && !was && R.cur) { R.tries.push({ dur: +(R.t - R.cur.t0).toFixed(1), far: Math.round(R.cur.far), end: "bang", from: R.cur.from, afterLetGo: !!R.letGo }); R.cur = null; }
      if (sh.w && (ph === "glide" || ph === "final") && !S.exploding) {
        if (!R.cur) R.cur = { t0: R.t, far: 0, from: R.tries.length ? "comeback" : "handover" };
        const i = sh.w.iNear; R.cur.far = Math.max(R.cur.far, Math.hypot(sh.P.x - sh.w.path.X[i], sh.P.z - sh.w.path.Z[i]));
      }
      if (was && !S.exploding && sh.w) {
        const b = R.bangs[R.bangs.length - 1] || {}, path = sh.w.path;
        const top = b.ph === "turn" || b.ph === "burn" || b.ph === "reentry";
        const k = top ? -1 : Math.max(0, b.passed === null || b.passed === undefined ? 0 : b.passed), r = top ? null : path.rings[k];
        const p = top ? new THREE.Vector3(path.X[path.top], path.Y[path.top], path.Z[path.top]) : r.p, h = top ? path.H[path.top] : r.h, s0 = top ? path.S[path.top] : r.s;
        R.retries.push({ ring: top ? "top" : k, passedAtBang: b.passed, at: +sh.P.distanceTo(p).toFixed(2), dHead: +Math.abs(L.wrapPi(sh.w.heading - h) / Math.PI * 180).toFixed(2),
                         dV: +Math.abs(sh.w.V - shPathV(s0)).toFixed(2), ph: sh.phase });
      }
      R.prevPh = ph;
      if (sh.w && (ph === "glide" || ph === "final")) {
        const i = sh.w.iNear; R.maxLat = Math.max(R.maxLat, Math.hypot(sh.P.x - sh.w.path.X[i], sh.P.z - sh.w.path.Z[i]));
      }
      // touchdown, the chute, the stop
      if (sh.w && sh.w.touchdowns.length && R.tdGear === null) {
        R.alarmLanding = R.alarmFlying; R.alarmFlagsAtTd = (L.flags.alarms || 0) - R.f0.alarms;
        R.tdGear = sh.gear; R.ringsAtTd = sh.w.eaten; R.td = sh.w.touchdowns[sh.w.touchdowns.length - 1]; R.gearAt = sh.w.gearAt;
        if (R.cur) { R.tries.push({ dur: +(R.t - R.cur.t0).toFixed(1), far: Math.round(R.cur.far), end: "td", from: R.cur.from, afterLetGo: !!R.letGo }); R.cur = null; }
      }
      if (sh.w && sh.chuteT >= 0 && R.chuteFirstRoll === null) R.chuteFirstRoll = ph === "rollout" ? +sh.w.rollT.toFixed(2) : -1;
      if (sh.w && sh.w.stopAt && !R.stop) R.stop = Object.assign({ chuteDrawn: !!(U.dchute && U.dchute.visible) }, sh.w.stopAt);
      if (ph === "pad" && !R.pad) {
        const LS = L.TUNE.launchSite, m = L.vehicleModel;
        // (whole: every piece on the stack; from the seat his body is not drawn at all -- round 2 -- so the orbiter's and
        // the stack's own switches are not asked there)
        const seatOff = new Set(!S.viewChase ? [m.userData.orb, m.userData.stack] : []);
        const vis = n => { const q = m.getObjectByName(n); let ok = !!q; for (let p = q; p && ok; p = p.parent) if (!p.visible && !seatOff.has(p)) ok = false; return ok; };
        R.pad = { parked: L.vehParked(), toPad: Math.round(Math.hypot(S.x - LS.x, S.z - LS.z)), whole: ["tank", "srbL", "srbR"].every(vis),
                  rings: sh.built.rings.visible, gear: !!(U.gear && U.gear.visible), chute: !!(U.dchute && U.dchute.visible), heat: (m.userData.heat || []).some(g => g.visible),
                  edge: +(el.reentryGlow.style.opacity || 0), w: !!sh.w, planeRings: L.ringsGroupVisible() };
      }
      return R;
    },
    end() {
      const R = B.R;
      const out = Object.assign({}, R);
      delete out.prevCam; delete out.prevP; delete out.o; delete out.jumps; delete out.cur;
      // (round 3) a try still open at the end (cut off by the cap): kept, marked open -- never exempted
      if (R.cur) out.tries = R.tries.concat([{ dur: +(R.t - R.cur.t0).toFixed(1), far: Math.round(R.cur.far), end: "open", from: R.cur.from, afterLetGo: !!R.letGo }]);
      // and where he is at the end, whatever it is
      out.atEnd = { ph: sh.phase, exploding: !!S.exploding, far: sh.w ? Math.round(Math.hypot(sh.P.x - sh.w.path.X[sh.w.iNear], sh.P.z - sh.w.path.Z[sh.w.iNear])) : null,
                    agl: Math.round(S.y - Math.max(terrainEff(S.x, S.z), TUNE.waterLevel)), V: Math.round(S.speed), x: Math.round(S.x), z: Math.round(S.z) };
      out.jumpsHidden = R.jumps.filter(j => j.hidden).length; out.jumpsSeen = R.jumps.filter(j => !j.hidden).slice(0, 4);
      out.t = +R.t.toFixed(1); out.maxLat = Math.round(R.maxLat); out.coverMax = +R.coverMax.toFixed(3); out.heatMax = +R.heatMax.toFixed(2);
      out.jumpMax = +R.jumpMax.toFixed(1); out.camUpMin = +R.camUpMin.toFixed(3);
      for (const k in out.phases) out.phases[k] = +out.phases[k].toFixed(1);
      return out;
    },
    // a whole way home with an in-page hand: "off", or a hold of the check's
    run(o) {
      B.begin(o);
      const R = B.R, dt = o.dt || 1 / 60, maxT = o.maxT || 420;
      if (R.noHome) return B.end();
      L.api.clearStick();
      while (R.t < maxT && !(R.pad && sh.phase === "pad")) {
        const ph = sh.phase, w = sh.w;
        let stick = null;
        if (o.hand === "noseUp" && w && (ph === "glide" || ph === "final") && R.bangs.length < (o.release || 99)) stick = [0, 1];
        if (o.hand === "noseDown" && w && (ph === "glide" || ph === "final") && !R.bangs.length) stick = [0, -1];
        if (o.hand === "bankAway" && w && ph === "glide") {
          const T = R.awayT = (R.awayT || 0) + dt;
          if (T < o.holdT) stick = [o.side || 1, 0];
          if (T >= o.holdT && R.awayLat === undefined) { const i = sh.w.iNear; R.awayLat = Math.round(Math.hypot(sh.P.x - w.path.X[i], sh.P.z - w.path.Z[i])); R.awayEaten = w.eaten; }
          if (T >= o.holdT && R.backLat === undefined && T >= o.holdT + o.backT) { const i = sh.w.iNear; R.backLat = Math.round(Math.hypot(sh.P.x - w.path.X[i], sh.P.z - w.path.Z[i])); }
        }
        if (o.hand === "dive" && w && (ph === "glide" || ph === "final") && !R.bangs.length && w.eaten >= (o.after || 0)) stick = [0, -1];
        if (stick) L.api.setStick(stick[0], stick[1]); else L.api.clearStick();
        B.step(dt);
      }
      L.api.clearStick();
      return B.end();
    },
    // (round 3) THE AIRFIELD, swept: every cell of the landing field (SHL.field, fieldEnd) and of what a roll-out from
    // its edge can reach outside it (`latOut` beyond each side; from `nearOut` short of it to `stopBy` past the far end,
    // where every roll-out is stopped) -- 4 m across, 10 m along: dry, flat within `tol` of the airport's height, and
    // nothing of the solids registry within his radius plus the alarm's margin anywhere from the wheels to `gearAgl`
    // (round 4) the airfield, swept with the questions the shuttle itself asks there -- so the sweep and the bang can
    // never disagree. One slab of z at a time (the caller walks the slabs; streamed scenery is brought in as it goes).
    //   ground: every 1 m, dry (terrainEff >= seaLevelAt) and within `tol` of the airport's height;
    //   solids: every 2 m, three questions, each with his radius plus the alarm's margin plus the half-diagonal of a
    //   2 m cell (1.42 m), so nothing between two samples can slip through --
    //     touchdown: solidQuery at the wheels-on-the-ground height (g + wheel), airborne (no baseY: anything at all);
    //     roll-out:  solidQuery there with baseY = g + rollBase, on the ground (flat) -- resolveSolidWalls(shRollBase())'s
    //                own question, shuttle.js shFrame;
    //     approach:  solidCol from the wheels to gearAgl (what stands in the air over the field on the way down).
    fieldSweepSlab(idx, o, za, zb) {
      o = o || {};
      const SHL = TUNE.shuttle.land, ap = AIRPORTS[idx], F = (o.field || SHL.field[idx]).lat;
      const latOut = o.latOut === undefined ? 20 : o.latOut, tol = o.tol || 1.5, gs = o.gs || 1, ss = o.ss || 2;
      const R = TUNE.solid.r.shuttle + SHL.warnMargin + ss * Math.SQRT1_2, cls = vehSolidClass(), bad = [];
      let nG = 0, nS = 0;
      const zm = (za + zb) / 2;
      L.updateScenery(0, zm, true); if (typeof updateChunks === "function") updateChunks(0, zm, true);
      const x0 = F[0] - latOut, x1 = F[1] + latOut;
      for (let z = za; z < zb - 1e-6; z += gs) for (let x = x0; x <= x1 + 1e-6; x += gs) {
        nG++;
        const g = terrainEff(x, z);
        if (g < seaLevelAt(x, z)) bad.push({ x, z: Math.round(z - ap.cz), why: "wet" });
        else if (Math.abs(g - ap.elev) > tol) bad.push({ x, z: Math.round(z - ap.cz), why: "not flat " + (g - ap.elev).toFixed(1) });
      }
      for (let z = za; z < zb - 1e-6; z += ss) for (let x = x0; x <= x1 + 1e-6; x += ss) {
        nS++;
        const g = Math.max(terrainEff(x, z), TUNE.waterLevel);
        const td = solidQuery(x, g + SHL.wheel, z, R, cls, undefined, null, false);
        const ro = td ? null : solidQuery(x, g + SHL.wheel, z, R, cls, g + SHL.rollBase, null, true);
        const ap2 = td || ro ? null : solidCol(x, z, g + SHL.wheel, g + SHL.gearAgl, R, cls);
        const h = td || ro || ap2;
        if (h) bad.push({ x, z: Math.round(z - ap.cz), why: (td ? "touchdown " : ro ? "roll-out " : "approach ") + h.kind + "@" + Math.round(h.b.x) + "," + Math.round(h.b.z - ap.cz) + (h.b.moving ? " (moving)" : "") });
      }
      return { nG, nS, bad };
    },
    // the slabs of one airport's sweep: nearOut beyond the furthest of fieldEnd and stopBy past either end,
    // both directions of arrival in one (the field is laid about the runway's middle)
    fieldSlabs(idx, o) {
      o = o || {};
      const SHL = TUNE.shuttle.land, RL = TUNE.runwayLength, ap = AIRPORTS[idx], nearOut = o.nearOut === undefined ? 20 : o.nearOut;
      // (the roll-out is stopped by stopBy past the runway's end, shRollFrame's stop line; the field's own ends are fieldEnd)
      const ext = Math.max(SHL.fieldEnd[0], SHL.fieldEnd[1], SHL.stopBy) + nearOut, Z0 = ap.cz - RL / 2 - ext, Z1 = ap.cz + RL / 2 + ext, out = [];
      for (let z = Z0; z < Z1; z += 100) out.push([z, Math.min(Z1, z + 100)]);
      return out;
    },
    // (round 3) the hand lets go here: where it leaves him
    letGo() {
      const R = B.R, w = sh.w;
      R.letGo = { t: +R.t.toFixed(1), ph: sh.phase, exploding: !!S.exploding, tries: R.tries.length, far: w ? Math.round(Math.hypot(sh.P.x - w.path.X[w.iNear], sh.P.z - w.path.Z[w.iNear])) : null,
                  agl: Math.round(S.y - Math.max(terrainEff(S.x, S.z), TUNE.waterLevel)), V: Math.round(S.speed) };
      return R.letGo;
    },
    // the noisy hand's view: the next ring's bearing and height from him (what a boy aiming at it sees)
    aim() {
      const w = sh.w;
      if (!w || !(sh.phase === "glide" || sh.phase === "final")) return { flying: false, phase: sh.phase };
      let r = w.path.rings.find(q => !q.eaten && q.s < w.sNear + 5);
      const tx = r ? r.p.x : w.path.X[shPathIndexAt(w.path, w.sNear - 400)], tz = r ? r.p.z : w.path.Z[shPathIndexAt(w.path, w.sNear - 400)], ty = r ? r.p.y : w.path.Y[w.iNear];
      const want = Math.atan2(-(tx - sh.P.x), -(tz - sh.P.z));
      return { flying: true, phase: sh.phase, e: L.wrapPi(want - w.heading) / Math.PI * 180, dh: ty - sh.P.y, ring: r ? w.path.rings.indexOf(r) : -1 };
    },
  };
}

// the noisy flights (the module flies a spread of them; SHUTTLE_NOISY=full every one)
const SHB_NOISY_ALL = [
  ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(seed => ({ seed, to: "ca", vp: seed >= 5 && seed <= 7 || seed === 10 ? "land" : "port", chase: seed < 8 })),
  ...[11, 12, 13].map(seed => ({ seed, to: "ny", vp: seed === 12 ? "land" : "port", chase: seed !== 13 })),
  ...[14, 15, 16].map(seed => ({ seed, to: "ldn", vp: seed === 15 ? "land" : "port", chase: seed !== 16 })),
  // the hand that never aims, at all three airports: a random drag held 1-3 s at a time, then -- at `letGo` -- no finger
  ...[[17, "ca", "port", true, 200], [18, "ny", "port", true, 120], [19, "ldn", "port", true, 240],
      [20, "ca", "land", false, 90], [21, "ny", "land", false, 160], [22, "ldn", "land", true, 60]]
    .map(([seed, to, vp, chase, letGo]) => ({ seed, to, vp, chase, hand: "wander", letGo })),
];

// which of them a run flies: the module's spread; SHUTTLE_NOISY=full every one; SHUTTLE_NOISY_SEEDS=4,17 just those
// (a debugging filter -- never set for a run that ships: the check's own spread is the module's)
function shbNoisyList() {
  if (process.env.SHUTTLE_NOISY_SEEDS) { const want = process.env.SHUTTLE_NOISY_SEEDS.split(",").map(Number); return SHB_NOISY_ALL.filter(f => want.includes(f.seed)); }
  return process.env.SHUTTLE_NOISY === "full" ? SHB_NOISY_ALL : SHB_NOISY_ALL.filter(f => [1, 5, 8, 11, 15, 16, 17, 18, 19].includes(f.seed));
}

// the flights of a list, one after another on the one page, the heartbeat after each
async function shbNoisyFlights(page, list, beat) {
  const out = [];
  for (const F of list) {
    const r = await shbNoisyFlight(page, F);
    out.push(r);
    (beat || (() => {}))(`noisy flight ${out.length}/${list.length} (seed ${F.seed}): TD ${r.td ? r.td.along + " m" : "NONE"}, ${r.t} s`);
  }
  return out;
}

// (round 2) what counts as a landing: anywhere on the airfield's measured flat (TUNE.shuttle.land.field); T is
// { RL: TUNE.runwayLength, SH: TUNE.shuttle } read in the page (every shuttle module reads it so)
const shbOnFieldOf = (T) => (td) => td && td.lat >= T.SH.land.field[td.idx].lat[0] && td.lat <= T.SH.land.field[td.idx].lat[1] && td.along >= -T.SH.land.fieldEnd[0] && td.along <= T.RL + T.SH.land.fieldEnd[1];

// (round 3) what check o holds every noisy flight to, stated once (the release's report and the module ask the same)
// The bounds (round 4), from all 22 flights on the final tree, run three times (a fresh page, and the module twice --
// the same numbers each time): the longest try 108.0 s (seed 17, a wander hand from the hand-over to its bang), the
// farthest 3430 m from the path (seed 19, London). They sit with real headroom over that -- 150 s (+39%) and 5000 m (+46%)
// -- because one more hand of a different shape could go further, and well under what they exist to catch: before the
// speed brake's band, seed 19's one try floated 348.9 s and 7429 m. A hand let go lands in one or two tries.
const SHB_NOISY_BOUNDS = { tryT: 150, tryD: 5000, letGoN: 2, alarm: 0.5, gap: 5, maxT: 600 };
function shbNoisyOk(r, onField) {
  const NB = SHB_NOISY_BOUNDS, tries = r.tries || [];
  const triesOk = tries.length >= 1 && tries.every(q => q.end !== "open" && q.dur <= NB.tryT && q.far <= NB.tryD);
  const bangsOk = r.bangs.every(b => b.alarmLead >= NB.alarm) && r.bangs.every((b, i) => i === 0 || b.t - r.bangs[i - 1].t >= NB.gap) &&
    r.retries.length === r.bangs.length && r.retries.every(q => q.at < 1);
  const landed = !!(r.td && onField(r.td) && r.pad && r.pad.parked && r.t < NB.maxT);
  // (the try open when the hand lets go counts as the first after it; a hand that landed before its let-go time owes nothing more)
  const after = tries.filter(q => q.afterLetGo);
  const letGoOk = !r.letGo || (after.length >= 1 && after.length <= NB.letGoN && after[after.length - 1].end === "td");
  return triesOk && bangsOk && landed && letGoOk && !r.inputTimeouts;   // (round 4: and every touch was seen before its frame)
}
// (SPEED) how the flights' touches were delivered, said from what each flight really did (r.input)
function shbInputPhrase(noisy) {
  const c = noisy.filter(r => r.input === "cdp").length, p = noisy.filter(r => r.input === "page").length;
  return [c ? `${c} on real touch events` : "", p ? `${p} on the same touches dispatched in the page` : ""].filter(Boolean).join(", ") || "no flights";
}
// the real-input witness flew: on real touches, and it passed
const shbWitnessOk = (noisy, onField) => noisy.some(r => r.seed === SHB_WITNESS && r.input === "cdp" && shbNoisyOk(r, onField));
function shbNoisyReport(noisy) {
  const bangN = noisy.reduce((n, r) => n + r.bangs.length, 0), tries = noisy.flatMap(r => r.tries || []);
  return `SHUTTLE NOISY FINGER (${shbInputPhrase(noisy)}; ${noisy.length} flights, ${bangN} bangs in all; ${tries.length} tries, the longest ${Math.max(...tries.map(q => q.dur))} s, the farthest ${Math.max(...tries.map(q => q.far))} m from the path)\n` + noisy.map(r =>
    `  seed ${String(r.seed).padStart(2)} ${r.input === "cdp" ? "real touches" : "in the page "} ${r.to.padEnd(3)} ${r.vp} ${r.chase ? "chase" : "seat "} ${r.hand || "aim"}${r.letGoAt !== undefined ? " (lets go at " + r.letGoAt + " s)" : ""}: airport ${r.idx}${r.dz < 0 ? "-z" : "+z"}  rings at touchdown ${r.ringsAtTd}/${r.nRings}  bangs ${r.bangs.length}${r.bangs.length ? " " + JSON.stringify(r.bangs.map(b => ({ ph: b.ph, s: b.s, passed: b.passed, by: b.by, alarm: b.alarmLead }))) : ""}` +
    `  retries ${JSON.stringify(r.retries.map(q => [q.ring, q.at]))}  TD ${r.td ? `${r.td.v} m/s sink ${r.td.sink} at ${r.td.along} m, ${r.td.lat} m off` : "NONE"}  stop ${r.stop ? r.stop.along + "/" + r.stop.lat : "-"}  pad ${!!r.pad}  ${r.t}s` +
    `\n      tries ${JSON.stringify((r.tries || []).map(q => [q.end, q.dur, q.far].concat(q.afterLetGo ? ["after let-go"] : [])))}  longest ${Math.max(0, ...(r.tries || []).map(q => q.dur))} s, farthest ${Math.max(0, ...(r.tries || []).map(q => q.far))} m` +
    (r.letGo ? `\n      let go at ${r.letGo.t} s: ${JSON.stringify(r.letGo)}` : "") + `\n      at the end: ${JSON.stringify(r.atEnd)}` +
    `\n      hand: ${r.log.filter(e => e.what === "lift").length} lifts, ${r.log.filter(e => e.what === "overshoot").length} overshoots, ${r.log.filter(e => e.what === "wander").length} wanders; first: ${JSON.stringify(r.log.slice(0, 4))}`).join("\n");
}

// one noisy flight from orbit to the pad, on touch events (see `input` below), the hand seeded: "aim" toward the next ring
// with its slop, or "wander" -- not aiming at all, a random drag held a second or three at a time
// (SPEED) `input` (SHUTTLE_INPUT, else F.input, else "cdp" for SHB_WITNESS and "page" for the rest): "cdp" real touches through Chrome's input, each frame waiting
// for its touches to arrive (Chrome hands them over on its own 60 Hz frame clock, so a flight runs at about real time);
// "page" the same touches as DOM events dispatched in the frame's own step evaluate (noisy_drive.js fakeTouchInstall), as
// fast as the page steps -- shuttle_trace.js shows the two the same, frame for frame (seeds 4, 17, 19: the stick he
// is read and every position, heading and speed; 3.2x faster). SHB_WITNESS flies on real touches every run, the
// real-input witness: Chrome's own touch path (trusted events, rAF alignment, implicit capture) stays in the module.
const SHB_WITNESS = 1;
async function shbNoisyFlight(page, F) {
  const input = process.env.SHUTTLE_INPUT || F.input || (F.seed === SHB_WITNESS ? "cdp" : "page");
  if (input === "page") await page.evaluate(require("./noisy_drive.js").fakeTouchInstall);
  const VP = F.vp === "land" ? [1024, 768] : [390, 844];
  await page.setViewportSize({ width: VP[0], height: VP[1] });
  await page.evaluate(() => window.dispatchEvent(new Event("resize")));
  const TO = { ca: {}, ny: { x: 0, z: -2000, heading: Math.PI }, ldn: { x: 0, z: 5300, heading: Math.PI } }[F.to];
  await page.evaluate((o) => window.__shb.toOrbit(o), Object.assign({ chase: F.chase }, TO));
  const cdp = await page.context().newCDPSession(page);
  const geo = await page.evaluate(() => ({ W: innerWidth, H: innerHeight, span: Math.min(innerWidth, innerHeight), rx: TUNE.dragRangeX, ry: TUNE.dragRangeY }));
  const mul = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const pend = [];   // (input "page") this frame's touches, dispatched in its step's evaluate
  const send = (type, x, y) => input === "page" ? (pend.push(type === "touchEnd" ? { type } : { type, x: Math.round(x), y: Math.round(y) }), Promise.resolve())
    : type === "touchEnd" ? cdp.send("Input.dispatchTouchEvent", { type, touchPoints: [] })
    : cdp.send("Input.dispatchTouchEvent", { type, touchPoints: [{ x: Math.round(x), y: Math.round(y), id: 1, radiusX: 8, radiusY: 8, force: 1 }] });
  const rand = mul(F.seed * 7919), log = [];
  await page.evaluate(() => { window.__shb.begin({}); window.__lp.api.clearStick(); });
  // (round 4) what the page must have seen before each frame steps: every press and lift sent, and the last move
  const IN0 = await page.evaluate(() => ({ down: window.__shbIn.down, up: window.__shbIn.up, moves: window.__shbIn.moves, timeouts: window.__shbIn.timeouts }));
  // (round 5) `pos` says whether a position is owed (never a sentinel coordinate); `moves` counts the moves that change it
  const want = { down: IN0.down, up: IN0.up, moves: IN0.moves, pos: false, x: 0, y: 0 };
  const send0 = send;
  const sendSync = (type, x, y) => {
    if (type === "touchStart") { want.down++; want.pos = true; want.x = Math.round(x); want.y = Math.round(y); }
    else if (type === "touchEnd") { want.up++; want.pos = false; }
    else {
      const nx = Math.round(x), ny = Math.round(y);
      if (want.pos && nx === want.x && ny === want.y) return Promise.resolve();   // (where the finger already is: Chrome sends nothing for it, so neither do we)
      want.moves++; want.pos = true; want.x = nx; want.y = ny;
    }
    return send0(type, x, y);
  };
  const H = { down: false, ox: geo.W * 0.5, oy: geo.H * 0.55, nextLift: 3 + rand() * 6, liftUntil: -1, nextOver: 4 + rand() * 6, overUntil: -1, over: [0, 0],
              nextWander: 10 + rand() * 12, wanderUntil: -1, wander: [0, 0], ph: [rand() * 6.3, rand() * 6.3], f: [1.4 + rand(), 2.2 + rand()], cur: [0, 0], rnd: [0, 0], rndT: 0 };
  let t = 0, gone = false;
  const dt = 1 / 60;
  // (SPEED) the hand's view of the next frame comes back with this frame's step -- one round trip a frame, not two.
  // aim() only reads (where the next ring is from him), and nothing between a step and the next aim moves him, so
  // it is the same value the separate call read (shuttle_trace.js: every frame the same, seeds 4, 17, 19).
  let aNext = await page.evaluate(() => window.__shb.aim());
  for (let f = 0; f < 60 * 600; f++) {
    t += dt;
    const a = aNext;
    if (a.phase === "pad") break;
    // (round 3) the hand that lets go: from `letGo` s on, no finger at all
    if (F.letGo !== undefined && t >= F.letGo && !gone) {
      gone = true; if (H.down) { await sendSync("touchEnd"); H.down = false; }
      log.push(Object.assign({ what: "let go" }, await page.evaluate(() => window.__shb.letGo())));
    }
    // (re-entry too: his drag sways it)
    const flying = !gone && (a.flying || a.phase === "reentry");
    if (flying) {
      let mb = 0, mp = 0;
      if (F.hand === "wander") {
        // not aiming: a random drag, a new one every 1-3 s, anywhere in the range
        if (t >= H.rndT) { H.rnd = [(rand() - 0.5) * 2, (rand() - 0.5) * 1.8]; H.rndT = t + 1 + rand() * 2; }
        mb = H.rnd[0]; mp = H.rnd[1];
      } else if (a.flying) {
        // what the hand MEANS: toward the next ring (bank toward it, up or down toward its height)
        mb = Math.abs(a.e) > 6 ? Math.sign(a.e) * -1 : -a.e / 6; mp = Math.max(-0.7, Math.min(0.7, a.dh / 60));
        if (t >= H.nextWander && H.wanderUntil < 0) { H.wanderUntil = t + 2 + rand() * 3; H.wander = [(rand() - 0.5) * 2, (rand() - 0.5) * 1.6]; H.nextWander = t + 12 + rand() * 14; log.push({ t: +t.toFixed(1), what: "wander", to: H.wander.map(v => +v.toFixed(2)) }); }
        if (H.wanderUntil >= 0) { if (t < H.wanderUntil) { mb = H.wander[0]; mp = H.wander[1]; } else H.wanderUntil = -1; }
      } else { mb = Math.sin(t * 0.7) * 0.8; mp = 0; }
      if (t >= H.nextOver && H.overUntil < 0) { H.overUntil = t + 1; H.over = [(rand() < 0.5 ? -1 : 1) * (0.35 + rand() * 0.15), (rand() - 0.5) * 0.6]; H.nextOver = t + 5 + rand() * 7; log.push({ t: +t.toFixed(1), what: "overshoot", by: H.over.map(v => +v.toFixed(2)) }); }
      if (H.overUntil >= 0 && t >= H.overUntil) H.overUntil = -1;
      const over = H.overUntil >= 0 ? H.over : [0, 0];
      if (t >= H.nextLift && H.liftUntil < 0 && H.down) { H.liftUntil = t + 0.3 + rand() * 1.5; H.nextLift = t + 4 + rand() * 8; await sendSync("touchEnd"); H.down = false; log.push({ t: +t.toFixed(1), what: "lift", for: +(H.liftUntil - t).toFixed(1) }); }
      if (H.liftUntil >= 0 && t >= H.liftUntil) H.liftUntil = -1;
      if (!H.down && H.liftUntil < 0) { H.ox = geo.W * (0.45 + rand() * 0.1); H.oy = geo.H * (0.5 + rand() * 0.1); H.cur = [0, 0]; await sendSync("touchStart", H.ox, H.oy); H.down = true; }
      if (H.down) {
        const k = Math.min(1, dt / 0.15);
        H.cur[0] += (Math.max(-1, Math.min(1, mb)) - H.cur[0]) * k; H.cur[1] += (mp - H.cur[1]) * k;
        const wob = 0.15 * Math.sin(t * H.f[0] * 6.283 + H.ph[0]), wobY = 0.12 * Math.sin(t * H.f[1] * 6.283 + H.ph[1]);
        await sendSync("touchMove", H.ox + (H.cur[0] + over[0] + wob) * geo.span * geo.rx, H.oy - (H.cur[1] + over[1] + wobY) * geo.span * geo.ry);
      }
    } else if (H.down) { await sendSync("touchEnd"); H.down = false; }
    const last = await page.evaluate(async ([dt, want, evs]) => {
      if (evs) window.__fakeTouch(evs);
      const IN = window.__shbIn, ok = () => IN.down >= want.down && IN.up >= want.up && IN.moves >= want.moves && (!want.pos || (IN.x === want.x && IN.y === want.y));
      if (!ok()) { IN.waits++; const t0 = Date.now(); while (!ok() && Date.now() - t0 < 3000) await new Promise(r => setTimeout(r, 1)); if (!ok()) IN.timeouts++; }
      const R = window.__shb.step(dt); return { pad: !!R.pad, aim: R.pad ? null : window.__shb.aim() };
    }, [dt, want, input === "page" ? pend.splice(0) : null]);
    if (last.pad) break;
    aNext = last.aim;
  }
  if (H.down) await sendSync("touchEnd");
  if (pend.length) await page.evaluate((evs) => window.__fakeTouch(evs), pend.splice(0));
  await cdp.detach();
  const r = await page.evaluate(() => window.__shb.end());
  const IN1 = await page.evaluate(() => ({ waits: window.__shbIn.waits, timeouts: window.__shbIn.timeouts }));
  return Object.assign(r, { input, seed: F.seed, to: F.to, vp: F.vp, chase: F.chase, hand: F.hand, letGoAt: F.letGo, log, inputTimeouts: IN1.timeouts - IN0.timeouts });
}

async function shuttleHomeChecks({ newPage, check, beat }) {
  const RW = 1400;   // TUNE.runwayLength (read again in the page)
  const { page, errors } = await shPinSat(newPage, 390, 844);
  await page.evaluate(shbInstall);
  const T = await page.evaluate(() => ({ RL: TUNE.runwayLength, RWW: TUNE.runwayWidth, SH: TUNE.shuttle, ap: AIRPORTS.map(a => a.cz) }));

  if (!fastSkip("shuttle_home_checks", "Part A's fixes (steam, canopies, strip, streaks, veil, dial)", 'four whole launches judged for their look -- pictures, no stuck, text or bang')) {
  // ---- Part A's fixes (v235 part B): the steam out sideways, both canopies in the ordinary chase view, no progress strip,
  // no streaks in space, nothing of the ground through the fading Earth, an honest dial in space
  const fixRows = [];
  for (const [w, h] of [[390, 844], [1024, 768]]) {
    await page.setViewportSize({ width: w, height: h });
    await page.evaluate(() => window.dispatchEvent(new Event("resize")));
    for (const chase of [true, false]) fixRows.push(await page.evaluate(([w, h, chase]) => {
      const L = window.__lp, S = L.state, V = new THREE.Vector3(), out = { vp: w + "x" + h, chase, bothOpenSeen: 0, steamSide: 0, steamN: 0, steamFar: 0,
        strip: 0, streaks: 0, veilBad: 0, dialSpace: 0, dialSpaceWrong: 0, splashBursts: 0, splashes: 0, fogFarMin: 1e9, holdMax: 0 };
      const nb = window.noiseBurst; window.noiseBurst = function () { out.splashBursts++; return nb.apply(this, arguments); };
      L.api.setVehicle("shuttle"); spawnAtAirport(shmPadAirport());   /* (v238 r2) as his mission card spawns him */ L.api.skipScreens(); L.api.clearStick(); L.api.setView(chase);
      for (let i = 0; i < 10; i++) L.update(1 / 60);
      const s0 = L.flags.shuttleSplashes || 0, base = shPadBase(new THREE.Vector3()), az = TUNE.shuttle.az * Math.PI / 180;
      const dx = -Math.sin(az), dz = -Math.cos(az);
      L.api.setThrottle(true);
      for (let i = 0; i < 60 * 150 && !(sh.phase === "orbit" && sh.doors >= 1 && sh.ot > 4); i++) {
        if (sh.phase !== "pad" && sh.phase !== "count") L.api.setThrottle(false);
        L.update(1 / 60);
        if (!el.progressStrip.classList.contains("hidden") && getComputedStyle(el.progressStrip).display !== "none") out.strip++;
        if (S.spaceF > 0.2 && speedLines.visible) out.streaks++;
        if (S.spaceF > 0.5) { if (el.aiDial.classList.contains("space")) out.dialSpace++; else out.dialSpaceWrong++; }
        // the fading Earth: while it is not yet opaque and the ground is still drawn, the haze ends inside its veil
        if (sh.built && sh.built.earth.visible && sh.built.earthSphere.material.opacity < 0.999 && S.spaceF > 0.52) { out.fogFarMin = Math.min(out.fogFarMin, scene.fog.far); if (scene.fog.far > TUNE.shuttle.earthVeil[1] + 1) out.veilBad++; }
        // the steam: puffs alive from the pad, how far out sideways they go
        if (sh.phase === "count" && sh.mains) for (const q of sh.built.puffs) if (q.life > 0 && q.c === 0xf6f8fa) {
          const ax = q.x - base.x, az2 = q.z - base.z, across = Math.abs(-dz * ax + dx * az2), along = Math.abs(dx * ax + dz * az2);
          out.steamN++; if (across > along) out.steamSide++; out.steamFar = Math.max(out.steamFar, Math.round(across));
        }
        // the canopies: both open and on the screen
        out.holdMax = Math.max(out.holdMax, shCanopyHold());
        if (chase && sh.built && sh.built.chutes.length === 2) {
          L.camera.updateMatrixWorld();
          const on = sh.built.chutes.filter(c => { if (!c.visible) return false; c.getWorldPosition(V); V.y += TUNE.shuttle.chuteR * 1.6; V.project(L.camera); return V.z < 1 && Math.abs(V.x) < 0.95 && Math.abs(V.y) < 0.95; });
          if (on.length === 2 && sh.boosters.every(b => b.mode === "open" ? b.t > 0.7 : b.mode !== "free")) out.bothOpenSeen += 1 / 60;
        }
      }
      for (let i = 0; i < 60 * 40 && (L.flags.shuttleSplashes || 0) - s0 < 2; i++) L.update(1 / 60);
      out.splashes = (L.flags.shuttleSplashes || 0) - s0;
      window.noiseBurst = nb;
      out.bothOpenSeen = +out.bothOpenSeen.toFixed(2); out.holdMax = +out.holdMax.toFixed(2);
      out.steamSide = out.steamN ? +(out.steamSide / out.steamN).toFixed(2) : 0;
      return out;
    }, [w, h, chase]));
  }
  console.log("SHUTTLE PART A FIXES\n" + fixRows.map(r => "  " + JSON.stringify(r)).join("\n"));
  check("shuttle fix 1: at ignition a big white steam cloud billows out SIDEWAYS from the pad -- most of its puffs further across the launch line than along it, reaching over 100 m out",
    fixRows.every(r => r.steamN > 50 && r.steamSide >= 0.6 && r.steamFar > 100), JSON.stringify(fixRows.map(r => [r.steamN, r.steamSide, r.steamFar])));
  check("shuttle fix 2: in the ORDINARY chase view both booster canopies are on the screen and open together for at least 3 s, portrait and landscape; and both still splash, heard",
    fixRows.filter(r => r.chase).every(r => r.bothOpenSeen >= 3) && fixRows.every(r => r.splashes === 2 && r.splashBursts >= 2),
    JSON.stringify(fixRows.map(r => ({ vp: r.vp, chase: r.chase, seen: r.bothOpenSeen, hold: r.holdMax, splashes: r.splashes, heard: r.splashBursts }))));
  check("shuttle fix 3, 4, 6: no progress strip in the shuttle, ever; no speed streaks once in space (the seat too); the attitude dial in its space face (no ground, no sky) whenever in space",
    fixRows.every(r => r.strip === 0 && r.streaks === 0 && r.dialSpace > 60 && r.dialSpaceWrong === 0), JSON.stringify(fixRows.map(r => [r.strip, r.streaks, r.dialSpace, r.dialSpaceWrong])));
  check("shuttle fix 5: while its Earth fades in over the ground at the tank's separation, the haze ends inside the veil (" + T.SH.earthVeil[1] + " m) -- nothing of the ground shows through",
    fixRows.every(r => r.veilBad === 0 && r.fogFarMin <= T.SH.earthVeil[1] + 1), JSON.stringify(fixRows.map(r => [r.veilBad, r.fogFarMin])));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => window.dispatchEvent(new Event("resize")));

  }
  // ---- l. the runway he gets: the airport nearest a point `ahead` in front of him, the threshold his heading arrives at
  const table = await page.evaluate(() => {
    const H = Math.PI, cases = [
      { say: "south over the pad toward California", x: 393, z: -2500, h: 0, want: [1, -1] },
      { say: "north from beyond California", x: 0, z: -14000, h: H, want: [1, 1] },
      { say: "north toward New York", x: 0, z: -2000, h: H, want: [0, 1] },
      { say: "south from the sea beyond New York", x: 0, z: 14500, h: 0, want: [0, -1] },
      { say: "north past New York toward London", x: 0, z: 5300, h: H, want: [2, 1] },
      { say: "south from beyond London", x: 0, z: 21300, h: 0, want: [2, -1] },
      { say: "east, across, south of New York", x: -3000, z: 4000, h: -H / 2, want: [0, 1] },
      { say: "west, across, north of California", x: 3000, z: -5000, h: H / 2, want: [1, -1] },
    ];
    return cases.map(c => { const p = shPickRunway(c.x, c.z, c.h); return { say: c.say, got: [p.idx, p.dz], want: c.want, ok: p.idx === c.want[0] && p.dz === c.want[1] }; });
  });
  console.log("SHUTTLE RUNWAY TABLE\n" + table.map(r => `  ${r.ok ? "ok " : "BAD"} ${r.say.padEnd(40)} -> airport ${r.got[0]} arriving ${r.got[1] < 0 ? "-z" : "+z"} (want ${r.want[0]} ${r.want[1] < 0 ? "-z" : "+z"})`).join("\n"));
  check("shuttle l: the runway is the airport nearest the point " + T.SH.home.ahead + " m ahead of him in orbit, at the threshold his heading arrives at -- for headings toward each of the three airports, from both sides and across (8 cases)",
    table.every(r => r.ok), JSON.stringify(table));

  // ---- the path itself: clear of the ground and of everything solid, at every airport from both sides
  const paths = await page.evaluate(() => {
    const out = [];
    for (const [idx, dz] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]]) {
      const p = shLayPath(idx, dz);
      let minClr = 1e9, at = null, solid = 0;
      for (let i = 0; i < p.n; i++) {
        if (p.S[i] < 0) continue;
        const g = Math.max(terrainEff(p.X[i], p.Z[i]), seaLevelAt(p.X[i], p.Z[i]));
        const c = p.Y[i] - TUNE.shuttle.land.wheel - g;
        if (p.S[i] > 400 && c < minClr) { minClr = c; at = Math.round(p.S[i]); }
        if (p.S[i] > 200 && solidQuery(p.X[i], p.Y[i], p.Z[i], 20, SOLID.AIR, undefined, null, false)) solid++;
      }
      const ringLow = Math.min(...p.rings.map(r => r.p.y - TUNE.shuttle.path.ringR - Math.max(terrainEff(r.p.x, r.p.z), seaLevelAt(r.p.x, r.p.z))));
      out.push({ idx, dz, rings: p.rings.length, top: Math.round(p.Y[p.top] - p.elev), len: Math.round(p.S[p.top]), minClr: Math.round(minClr), at, solid, ringLow: Math.round(ringLow) });
    }
    return out;
  });
  console.log("SHUTTLE PATHS\n" + paths.map(p => `  airport ${p.idx} ${p.dz < 0 ? "-z" : "+z"}: ${p.rings} rings, top ${p.top} m over the threshold, ${p.len} m long, clear of the ground by >= ${p.minClr} m (s ${p.at}), rings' lowest edge ${p.ringLow} m up, solid samples ${p.solid}`).join("\n"));
  check("shuttle n: every ring path (3 airports x 2 sides) stays clear of the ground (>= 30 m beyond 400 m out) and of every solid, its rings' lowest edges above the ground",
    paths.every(p => p.minClr >= 30 && p.solid === 0 && p.ringLow > 0 && p.rings >= 8), JSON.stringify(paths));

  // ---- l, m, n. hands-off from HOME to the pad: every airport, both sides, at 60 Hz (chase) and the coarse step (the seat)
  const CASES = [
    { say: "California from the north", x: undefined, z: undefined, h: 0, idx: 1, dz: -1 },
    { say: "California from the south", x: 0, z: -14000, h: Math.PI, idx: 1, dz: 1 },
    { say: "New York from the south", x: 0, z: -2000, h: Math.PI, idx: 0, dz: 1 },
    { say: "New York from the north", x: 0, z: 14500, h: 0, idx: 0, dz: -1 },
    { say: "London from the south", x: 0, z: 5300, h: Math.PI, idx: 2, dz: 1 },
    { say: "London from the north", x: 0, z: 21300, h: 0, idx: 2, dz: -1 },
  ];
  const flights = [];
  for (const c of CASES) for (const [dt, chase] of [[1 / 60, true], [1 / 12, false]]) {
    await page.evaluate((c) => window.__shb.toOrbit({ x: c.x, z: c.z, heading: c.h, chase: c.chase }), { ...c, chase });
    const r = await page.evaluate((o) => window.__shb.run(o), { dt, hand: "off" });
    r.say = c.say + (dt < 0.05 ? " 60 Hz chase" : " 1/12 s seat"); r.want = [c.idx, c.dz];
    flights.push(r);
  }
  const onRwy = (td) => td && Math.abs(td.lat) <= T.RWW / 2 && td.along >= 0 && td.along <= T.RL;
  // (round 2) what counts as a landing: anywhere on the airfield's measured flat (TUNE.shuttle.land.field)
  const onField = shbOnFieldOf(T);
  const landedOk = (r) => !r.noHome && r.idx === r.want[0] && r.dz === r.want[1] && r.bangs.length === 0 && r.ringsAtTd === r.nRings && r.tdGear >= 0.99 &&
    onRwy(r.td) && r.chuteFirstRoll > 0 && r.stop && r.stop.chuteGone && !r.stop.chuteDrawn && Math.abs(r.stop.lat) <= T.RWW / 2 && r.stop.along >= 0 && r.stop.along <= T.RL &&
    r.pad && r.pad.parked && r.pad.toPad < 30 && r.pad.whole && !r.pad.rings && !r.pad.gear && !r.pad.chute && !r.pad.heat && r.pad.edge === 0 && !r.pad.w &&
    r.alarmLanding === 0 && r.alarmFlagsAtTd === 0;   // (round 2, L1) and the crash alarm never sounded on the way down to a good landing
  console.log("SHUTTLE HOME, HANDS-OFF\n" + flights.map(r => `  ${r.say.padEnd(36)} airport ${r.idx}${r.dz < 0 ? "-z" : "+z"} rings ${r.ringsAtTd}/${r.nRings}  TD ${r.td ? `${r.td.v} m/s sink ${r.td.sink} m/s at ${r.td.along} m past the threshold, ${r.td.lat} m off the line` : "NONE"}` +
    `  gear down at s ${r.gearAt ? r.gearAt.s : "-"} (${r.gearAt ? r.gearAt.agl : "-"} m)  chute at roll ${r.chuteFirstRoll}s  stop ${r.stop ? r.stop.along : "-"} m  bangs ${r.bangs.length}  off the path <= ${r.maxLat} m  home in ${r.t}s  ${JSON.stringify(r.phases)}`).join("\n"));
  check("shuttle n: HANDS-OFF from the house to the pad, every airport from both sides, at 60 Hz (chase) and at 1/12 s (seat): the runway wanted, every ring flown through, " +
    "the wheels down before touchdown, touchdown inside the runway, the chute out after the main wheels and gone by the stop, stopped on the runway, then back on the pad whole -- no bang, and the crash alarm silent the whole way down (el.alarm and flags.alarms, as deltas)",
    flights.every(landedOk), JSON.stringify(flights.filter(r => !landedOk(r)).map(r => ({ say: r.say, idx: r.idx, dz: r.dz, bangs: r.bangs, rings: [r.ringsAtTd, r.nRings], gear: r.tdGear, td: r.td, chute: r.chuteFirstRoll, stop: r.stop, pad: r.pad, order: r.order, alarm: [r.alarmLanding, r.alarmFlagsAtTd] }))));
  check("shuttle q: hands-off touchdown inside a band at every airport -- 55..75 m/s, sink under 3 m/s, 150..800 m past the threshold, within 10 m of the line",
    flights.every(r => r.td && r.td.v >= 55 && r.td.v <= 75 && r.td.sink < 3 && r.td.along >= 150 && r.td.along <= 800 && Math.abs(r.td.lat) <= 10),
    JSON.stringify(flights.map(r => r.td)));
  const f0 = flights[0];
  check("shuttle l: HOME -- the doors close, it turns tail-first (180 deg from his heading), its engines lit only in the burn, the house gone from the press on; " +
    "the phases in order turn, burn, re-entry, glide, final, roll-out, stopped, pad",
    flights.every(r => r.doorsAtTurnEnd === 0 && r.turnYaw >= 170 && r.flameWrong === 0 && r.houseShownAfter === 0 &&
      JSON.stringify(r.order) === JSON.stringify(["turn", "burn", "reentry", "glide", "final", "rollout", "stopped", "pad"])),
    JSON.stringify(flights.map(r => ({ say: r.say, doors: r.doorsAtTurnEnd, yaw: r.turnYaw, flames: r.flameWrong, house: r.houseShownAfter, order: r.order }))));
  check("shuttle m: re-entry -- the belly's glow rises past 0.6 and is out (0, no billboard drawn, the window's edge clear) before the glide; it never covers more than 40% of the orbiter's box on the screen",
    flights.every(r => r.heatMax >= 0.6 && r.heatAtGlide === 0 && r.spritesAtGlide === 0 && r.edgeAtGlide === 0) && flights.filter(r => r.coverN > 0).every(r => r.coverMax <= 0.4) && flights.some(r => r.coverN > 0),
    JSON.stringify(flights.map(r => ({ heat: r.heatMax, atGlide: r.heatAtGlide, sprites: r.spritesAtGlide, edge: [r.edgeMax, r.edgeAtGlide], cover: r.coverMax, n: r.coverN }))));
  check("shuttle m: nothing jumps that he can see, from the house to the pad -- no frame moves the camera or his ship further than his speed takes it (x1.6 + 4 m) " +
    "while the ground can be seen; the one move to the re-entry's start is made in space, his Earth opaque over the ground",
    flights.every(r => r.jumpMax <= 0 && r.moved && r.moved.spaceF >= 0.97 && r.moved.earthOpaque && r.camUpMin > 0.05),
    JSON.stringify(flights.map(r => ({ say: r.say, jump: r.jumpMax, at: r.jumpAt, seen: r.jumpsSeen, hidden: r.jumpsHidden, moved: r.moved, camUp: r.camUpMin }))));

  if (!fastSkip("shuttle_home_checks", 'n: a second full flight straight after', 'the first flights above land at every airport per change; a second in a row is a repeat')) {
  // ---- n. a SECOND full flight straight after: launch to landing
  const second = await page.evaluate(() => {
    const L = window.__lp;
    L.api.setThrottle(true);
    for (let i = 0; i < 60 * 140 && !(sh.phase === "orbit" && sh.doors >= 1); i++) { if (sh.phase !== "pad" && sh.phase !== "count") L.api.setThrottle(false); L.update(1 / 60); }
    L.api.setThrottle(false);
    const orbit = sh.phase;
    for (let i = 0; i < 30; i++) L.update(1 / 60);
    const r = window.__shb.run({ dt: 1 / 60, hand: "off" });
    r.orbit = orbit; r.want = [r.idx, r.dz];
    return r;
  });
  check("shuttle n: a second full flight straight after -- from the pad to orbit and home again -- lands the same way", second.orbit === "orbit" && landedOk(second),
    JSON.stringify({ orbit: second.orbit, td: second.td, rings: [second.ringsAtTd, second.nRings], bangs: second.bangs, pad: second.pad }));

  }
  if (!fastSkip("shuttle_home_checks", 'p: a full bank held away and the assist bringing it back', "the assist's reach, not a hard limit; the dives below keep the bang and the alarm per change")) {
  // ---- p. the stick is his: a full bank held away really leaves the path; let go, it comes back
  await page.evaluate(() => window.__shb.toOrbit({}));
  const away = await page.evaluate(() => window.__shb.run({ dt: 1 / 60, hand: "bankAway", holdT: 9, backT: 30, side: 1 }));
  check("shuttle p: his stick is his -- a full bank held 9 s takes it far off the path (> 300 m), and let go the assist brings it back (< 60 m inside 30 s, from the path's very top, the worst place) and it still lands",
    away.awayLat > 300 && away.backLat < 60 && away.td && onRwy(away.td), JSON.stringify({ awayLat: away.awayLat, backLat: away.backLat, td: away.td, bangs: away.bangs }));

  }
  // ---- p. a full nose-down held into the ground off the runway: a bang, then at the last ring, on the path's heading, speed and height; then hands-off lands
  const dives = [];
  for (const after of [0, 4]) {
    await page.evaluate(() => window.__shb.toOrbit({}));
    dives.push(await page.evaluate((after) => window.__shb.run({ dt: 1 / 60, hand: "dive", after }), after));
  }
  console.log("SHUTTLE DIVES\n" + dives.map((r, i) => `  dive after ${[0, 4][i]} rings: bangs ${JSON.stringify(r.bangs)} retries ${JSON.stringify(r.retries)} TD ${JSON.stringify(r.td)}`).join("\n"));
  check("shuttle p: a full nose-down held into the ground off the runway is a bang, the crash alarm sounding first; he comes back AT THE LAST RING he PASSED along the path (flown through or not; the first, with none) on the path's heading, speed and height, and from there hands-off lands",
    dives.every((r, i) => r.bangs.length === 1 && r.retries.length === 1 && r.retries[0].at < 1 && r.retries[0].dHead < 1 && r.retries[0].dV < 0.5 &&
      r.retries[0].ring === Math.max(0, r.bangs[0].passed) && (i === 0 ? r.bangs[0].last === -1 : r.bangs[0].last >= 3) && r.bangs[0].alarmLead >= 0.5 && r.td && onRwy(r.td) && r.pad && r.pad.parked),
    JSON.stringify(dives.map(r => ({ bangs: r.bangs, retries: r.retries, td: r.td }))));

  if (!fastSkip("shuttle_home_checks", 'q: a drag held at an extreme, bang after bang', 'the dives above keep one announced bang and the retry per change; the held extremes are nightly')) {
  // ---- q. held nose-up all the way, and nose-down (let go after the bang): it lands, or at worst one bang and a retry that lands
  await page.evaluate(() => window.__shb.toOrbit({}));
  const up = await page.evaluate(() => window.__shb.run({ dt: 1 / 60, hand: "noseUp", release: 2 }));
  await page.evaluate(() => window.__shb.toOrbit({}));
  const down = await page.evaluate(() => window.__shb.run({ dt: 1 / 60, hand: "noseDown" }));
  console.log("SHUTTLE HELD\n" + [["nose-up held, two bangs, then let go", up], ["nose-down until a bang", down]].map(([k, r]) => `  ${k.padEnd(24)} bangs ${r.bangs.length} ${JSON.stringify(r.bangs)} TD ${JSON.stringify(r.td)} home in ${r.t}s`).join("\n"));
  check("shuttle q: a drag held at an extreme is read whole, bang after bang (his finger is read at once after one, as the plane's is): held nose-up it floats over the runway and comes down past it, " +
    "held nose-down it dives in -- every bang with the alarm first and back at the last ring passed -- and the moment he lets go it lands, never stuck",
    [up, down].every(r => r.bangs.length >= 1 && r.bangs.every(b => b.alarmLead >= 0.5) && r.retries.length === r.bangs.length && r.retries.every(q => q.at < 1) && r.td && onField(r.td) && r.pad && r.pad.parked) && up.bangs.length === 2,
    JSON.stringify([up, down].map(r => ({ bangs: r.bangs, retries: r.retries, td: r.td, t: r.t }))));

  }
  // ---- s. the buttons, phase by phase, in portrait and landscape; no clash, nothing over a control; and the house is gone after the press
  const PIN = ["camBtn", "menuBtn", "viewBtn"];
  const btnRows = [];
  for (const [w, h] of [[390, 844], [1024, 768]]) {
    await page.setViewportSize({ width: w, height: h });
    await page.evaluate(() => window.dispatchEvent(new Event("resize")));
    await page.evaluate(() => window.__shb.toOrbit({}));
    btnRows.push(await page.evaluate(([w, h]) => {
      const L = window.__lp, out = { vp: w + "x" + h, by: {}, clash: [], blocked: [], skip: {} };
      const shown = () => Object.keys(BUTTONS).filter(id => el[id] && !el[id].classList.contains("hidden") && getComputedStyle(el[id]).display !== "none").sort();
      L.update(1 / 60);
      out.by.orbit = shown(); out.skip.orbit = el.skipBtn.dataset.target;
      shHome();
      for (let i = 0; i < 60 * 300 && sh.phase !== "pad"; i++) {
        L.update(1 / 60);
        const ph = sh.phase;
        if (!out.by[ph]) {
          out.by[ph] = shown(); out.skip[ph] = el.skipBtn.classList.contains("hidden") ? "hidden:" + el.skipBtn.dataset.target : el.skipBtn.dataset.target;
          // zero text: every text node on the page, as the audit reads it (numerals only)
          const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
          while (tw.nextNode()) { const n = tw.currentNode, p = n.parentElement && n.parentElement.tagName; if (p === "SCRIPT" || p === "STYLE") continue; const t = n.nodeValue.trim(); if (t && !/^[0-9]+$/.test(t)) (out.text = out.text || []).push(ph + ": " + t.slice(0, 40)); }
        }
        if (i % 30 === 0) { const c = btnSlotClashes(), b = btnObstructions(); if (c.length) out.clash.push([ph, c]); if (b.length) out.blocked.push([ph, b]); }
      }
      return out;
    }, [w, h]));
  }
  console.log("SHUTTLE BUTTONS ON THE WAY HOME\n" + btnRows.map(r => "  " + r.vp + " " + JSON.stringify(r.by) + " go button: " + JSON.stringify(r.skip)).join("\n"));
  check("shuttle s: the buttons on the way home are pinned -- orbit: the house (skipBtn, pulsing \"house\"); turn, burn, re-entry, glide, final, roll-out, stopped: none of his own (the go button hidden, its picture back to \"home\") -- " +
    "no slot clash and nothing drawn over a control, portrait and landscape",
    btnRows.every(r => JSON.stringify(r.by.orbit) === JSON.stringify(["camBtn", "menuBtn", "skipBtn", "viewBtn"]) && r.skip.orbit === "house" &&
      ["turn", "burn", "reentry", "glide", "final", "rollout", "stopped"].every(ph => JSON.stringify(r.by[ph]) === JSON.stringify(PIN) && r.skip[ph] === "hidden:home") &&
      !r.clash.length && !r.blocked.length), JSON.stringify(btnRows));
  check("shuttle s: zero text on the way home -- every text node in every phase from the house to the pad is a numeral, portrait and landscape",
    btnRows.every(r => !r.text && Object.keys(r.by).length >= 8), JSON.stringify(btnRows.map(r => ({ vp: r.vp, text: r.text, phases: Object.keys(r.by) }))));

  if (!fastSkip("shuttle_home_checks", 's: the cameras in the glide and on final', 'framing of the orbiter and the next ring -- pictures')) {
  // ---- the cameras: in the glide the chase shows the orbiter AND the next ring ahead, clear of every button; from the seat the next
  // ring, and on final the runway over the nose -- portrait and landscape
  const camRows = [];
  for (const [w, h] of [[390, 844], [1024, 768]]) {
    await page.setViewportSize({ width: w, height: h });
    await page.evaluate(() => window.dispatchEvent(new Event("resize")));
    await page.evaluate(() => window.__shb.toOrbit({}));
    camRows.push(await page.evaluate(([w, h]) => {
      const L = window.__lp, V = new THREE.Vector3(), out = { vp: w + "x" + h, chase: [], seat: [], runway: null };
      const onScreen = (p) => { V.copy(p).project(L.camera); return V.z < 1 && Math.abs(V.x) < 0.95 && Math.abs(V.y) < 0.95; };
      const rects = () => Object.keys(BUTTONS).filter(id => el[id] && !el[id].classList.contains("hidden") && getComputedStyle(el[id]).display !== "none").map(id => el[id].getBoundingClientRect());
      shHome();
      for (let i = 0; i < 60 * 300 && sh.phase !== "rollout"; i++) {
        const chase = Math.floor(i / 120) % 2 === 0;
        if (L.state.viewChase !== chase) { L.api.setView(chase); sh.camInit = false; sh.seatInit = false; }
        L.update(1 / 60);
        // (the next ring changes as he passes one: the eyes take a moment to swing to the new one -- a ring that
        // became the next under a second ago is not yet owed)
        const nx = sh.w && sh.w.path.rings.find(r => !r.eaten && r.s < sh.w.sNear - 60);
        if (nx !== out.lastNext) { out.lastNext = nx; out.nextAt = i; }
        if ((sh.phase !== "glide" && sh.phase !== "final") || i % 120 !== 90) continue;
        L.camera.updateMatrixWorld(); L.scene.updateMatrixWorld(true);
        const w0 = sh.w, next = nx;
        const ringSeen = next ? (i - out.nextAt < 60 ? "new" : onScreen(next.p)) : null;
        if (chase) {
          const box = new THREE.Box3(); L.vehicleModel.userData.orb.traverse(q => { if (q.isMesh) box.expandByObject(q); });
          let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
          for (let k = 0; k < 8; k++) { V.set(k & 1 ? box.max.x : box.min.x, k & 2 ? box.max.y : box.min.y, k & 4 ? box.max.z : box.min.z).project(L.camera); const sx = (V.x + 1) / 2 * innerWidth, sy = (1 - V.y) / 2 * innerHeight; x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy); }
          const under = rects().filter(r => r.left < x1 && r.right > x0 && r.top < y1 && r.bottom > y0).length;
          out.chase.push({ ph: sh.phase, s: Math.round(w0.sNear), ring: ringSeen, orbiter: x0 >= 0 && x1 <= innerWidth && y0 >= 0 && y1 <= innerHeight, under });
        } else {
          out.seat.push({ ph: sh.phase, s: Math.round(w0.sNear), ring: ringSeen });
          if (sh.phase === "final" && w0.sNear < 700 && !out.runway) {
            const ap = AIRPORTS[w0.idx];
            out.runway = { s: Math.round(w0.sNear), threshold: onScreen(V.set(0, ap.elev, w0.path.tz)), mid: onScreen(V.set(0, ap.elev, ap.cz)) };
          }
        }
      }
      delete out.lastNext;
      return out;
    }, [w, h]));
  }
  console.log("SHUTTLE CAMERAS IN THE GLIDE\n" + camRows.map(r => `  ${r.vp} chase ${JSON.stringify(r.chase)}\n         seat ${JSON.stringify(r.seat)} runway ${JSON.stringify(r.runway)}`).join("\n"));
  check("shuttle s: in the glide the chase camera shows the whole orbiter, clear of every button, and the next ring ahead; the seat shows the next ring, and on final the runway over the nose -- portrait and landscape",
    camRows.every(r => r.chase.length >= 3 && r.chase.every(c => c.orbiter && c.under === 0 && c.ring !== false) && r.seat.length >= 3 && r.seat.every(c => c.ring !== false) && r.runway && r.runway.threshold),
    JSON.stringify(camRows));
  }
  check("shuttle (way home): no page errors", errors.length === 0, JSON.stringify(errors.slice(0, 5)));
  await page.close();
}

// (SPEED) o. the noisy finger, its own module (shuttle_noisy_checks) on its own page: it carried nothing from the
// checks before it in shuttleHomeChecks (each flight sets its own viewport, view and orbit) and left nothing they read
async function shuttleNoisyChecks({ newPage, check, beat }) {
  const { page, errors } = await shPinSat(newPage, 390, 844);
  await page.evaluate(shbInstall);
  const T = await page.evaluate(() => ({ RL: TUNE.runwayLength, RWW: TUNE.runwayWidth, SH: TUNE.shuttle }));
  const onField = shbOnFieldOf(T);
  // ---- o. the NOISY FINGER: touch events (one flight real, see SHB_WITNESS) -- aiming at the rings (wobbling, lifting, overshooting, wandering off),
  // or (the "wander" hand) not aiming at all -- to California, New York and London, portrait and landscape, chase and
  // seat. The module flies a spread of them; SHUTTLE_NOISY=full flies every one (the release's report).
  const noisy = await shbNoisyFlights(page, shbNoisyList(), beat);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => window.dispatchEvent(new Event("resize")));
  console.log(shbNoisyReport(noisy));
  const NB = SHB_NOISY_BOUNDS;
  check(`shuttle o: a NOISY finger -- ${noisy.length} flights (${shbInputPhrase(noisy)}; the real-touch witness, seed ${SHB_WITNESS}, flown and passed) to ${[...new Set(noisy.map(r => r.to))].join("/")}, portrait and landscape, chase and seat, aiming at the rings or not aiming at all: ` +
    `every TRY (the hand-over or a come-back, to a landing or a bang) ends inside ${NB.tryT} s and never goes more than ${NB.tryD} m from the path; every bang is announced (the alarm on at least 0.5 s before it), ` +
    `comes back at the last ring passed on the path (or its top) and never inside 5 s of the last; every aiming hand lands on the airfield and is back on the pad inside 600 s; ` +
    `and the hand that never aims, let go wherever it has left him, lands within ${NB.letGoN} tries of letting go and is back on the pad inside 600 s`,
    noisy.every(r => shbNoisyOk(r, onField)) && shbWitnessOk(noisy, onField), JSON.stringify(noisy.filter(r => !shbNoisyOk(r, onField)).map(r => ({ seed: r.seed, bangs: r.bangs, retries: r.retries, tries: r.tries, td: r.td, pad: !!r.pad, t: r.t, letGo: r.letGo, atEnd: r.atEnd }))));
  // (round 4, S4) the speed brake's band is set from the aiming hands: none of them ever leaves it
  const aimers = noisy.filter(r => r.hand !== "wander");
  check(`shuttle o (band): no aiming hand ever goes further than glide.band (${T.SH.glide.band} m) from the path -- the speed brake's help is never taken from a boy aiming at the rings (the furthest: ${Math.max(...aimers.map(r => r.maxLat))} m)`,
    aimers.length >= 6 && aimers.every(r => r.maxLat < T.SH.glide.band), JSON.stringify(aimers.map(r => [r.seed, r.maxLat])));

  check("shuttle o (noisy): no page errors", errors.length === 0, JSON.stringify(errors.slice(0, 5)));
  await page.close();
}

// ===========================================================================================================
// v235 ROUND 2: what the fresh eyes found unchecked -- the alarm against the landing test, a rough landing on the
// grass, the bangs in every phase and where he comes back, HOME from a yawed orbit and off the runway's axis, his
// drag through re-entry and the hand-over, the files landing late or never, no rocket voice built for the car, and
// the pictures: his own body never over the dash from the seat, the seat stepping out for the boosters and the
// tank, the tank seen apart, the chute clear of the ship, the burn seen, the hoops and the smoke out of his sky.
// ===========================================================================================================
async function shuttleRound2Checks({ newPage, check, beat }) {
  const { page, errors } = await shPinSat(newPage, 390, 844);
  await page.evaluate(shbInstall);
  const T = await page.evaluate(() => ({ RL: TUNE.runwayLength, RWW: TUNE.runwayWidth, SH: TUNE.shuttle }));
  const onField = shbOnFieldOf(T);

  // ---- L1. the alarm IS the landing test: put on short final beside, short of and past the airfield and dived in, it
  // sounds before each bang; flown down hands-off (the module's hands-off flights) it never sounds; a rough touchdown on
  // the grass beside the runway counts, rolls out eased back to the centreline, and the alarm is silent through it
  const alarm = [];
  for (const sc of [{ say: "beside", x: 450, along: 300, agl: 70, dive: true }, { say: "short", x: 0, along: -500, agl: 60, dive: true },
                    { say: "past", x: 0, along: T.RL + 400, agl: 60, dive: true }, { say: "grass CA", x: 95, along: 150, agl: 18 },
                    { say: "grass NY", to: "ny", x: -95, along: 150, agl: 18 }, { say: "grass CA, rough (nose down held)", x: 95, along: 200, agl: 10, rough: true }]) {
    alarm.push(await page.evaluate((sc) => {
      const L = window.__lp, S = L.state, B = window.__shb;
      if (sc.to === "ny") B.toOrbit({ x: 0, z: -2000, heading: Math.PI }); else B.toOrbit({});
      B.begin({});
      while (B.R.t < 200 && !(sh.phase === "final" && sh.w.sNear < 1300)) B.step(1 / 60);
      const w = sh.w, path = w.path;
      const z = path.tz + sc.along * path.dz, g = Math.max(terrainEff(sc.x, z), seaLevelAt(sc.x, z));
      S.x = sc.x; S.z = z; S.y = g + sc.agl + TUNE.shuttle.land.wheel;
      w.heading = path.dz < 0 ? 0 : Math.PI;
      if (!sc.dive) { w.gearCalled = true; sh.gear = 1; }
      const t0 = B.R.t, al0 = L.flags.alarms || 0, f0 = B.R.alarmFlying;
      while (B.R.t - t0 < 60 && !B.R.bangs.length && sh.phase !== "stopped") {
        if (sc.dive || (sc.rough && sh.phase !== "rollout")) L.api.setStick(0, -1); else L.api.clearStick();
        B.step(1 / 60);
      }
      L.api.clearStick();
      const e = B.end();
      return { say: sc.say, bang: e.bangs[0] || null, td: e.td || null, stop: e.stop, alarms: (L.flags.alarms || 0) - al0, alarmFrames: e.alarmFlying - f0, phase: sh.phase };
    }, sc));
  }
  console.log("SHUTTLE ALARM AND LANDING\n" + alarm.map(r => `  ${r.say.padEnd(34)} ${r.bang ? `bang (alarm on ${r.bang.alarmLead} s before)` : r.td ? `TD ${r.td.lat} m off the line at ${r.td.along} m, sink ${r.td.sink}; stopped ${r.stop ? r.stop.lat : "-"} m off` : "-"}  alarms +${r.alarms}`).join("\n"));
  check("shuttle L1: the crash alarm is the landing test -- dived in beside, short of and past the airfield it sounds before each bang (>= 0.5 s); " +
    "a touchdown on the grass beside the runway (California, New York; and a rough one with the nose held down -- the flare is the plane's own, flight.js:723-726, easing the nose up low over a landing whatever his stick says, so held down it is a landing by shWouldLand, counted) counts: no bang, no alarm, rolled out and eased back on to the runway",
    alarm.filter(r => r.say.match(/^(beside|short|past)/)).every(r => r.bang && r.bang.alarmLead >= 0.5 && r.alarms >= 1) &&
    alarm.filter(r => r.say.startsWith("grass")).every(r => r.td && onField(r.td) && Math.abs(r.td.lat) > T.RWW / 2 && !r.bang && r.alarms === 0 && r.alarmFrames === 0 && r.stop && Math.abs(r.stop.lat) <= T.RWW / 2),
    JSON.stringify(alarm));

  // ---- L7. a bang forced in orbit, the turn, the burn and re-entry: from orbit he is back on the pad; from the way home at
  // the top of the ring path, on its heading, height and speed -- and from there, hands-off, he lands
  const forced = [];
  for (const ph of ["orbit", "turn", "burn", "reentry"]) {
    forced.push(await page.evaluate((ph) => {
      const L = window.__lp, S = L.state, B = window.__shb, LS = L.TUNE.launchSite;
      B.toOrbit({});
      if (ph !== "orbit") { shHome(); for (let i = 0; i < 60 * 40 && !(sh.phase === ph && sh.t > 0.8); i++) L.update(1 / 60); }
      const at = sh.phase;
      shWallHit();
      for (let i = 0; i < 60 * 8 && S.exploding; i++) L.update(1 / 60);
      for (let i = 0; i < 5; i++) L.update(1 / 60);
      const out = { ph, at, phase: sh.phase, exploding: S.exploding };
      if (ph === "orbit") { out.toPad = Math.round(Math.hypot(S.x - LS.x, S.z - LS.z)); out.parked = L.vehParked(); return out; }
      const p = sh.w.path, i = p.top;
      out.fromTop = +Math.hypot(sh.P.x - p.X[i], sh.P.y - p.Y[i], sh.P.z - p.Z[i]).toFixed(1);
      out.dHead = +Math.abs(L.wrapPi(sh.w.heading - p.H[i]) * 180 / Math.PI).toFixed(1);
      out.dV = +Math.abs(sh.w.V - shPathV(p.S[i])).toFixed(1);
      const l0 = L.flags.shuttleLandings || 0;
      for (let i = 0; i < 12 * 300 && sh.phase !== "pad"; i++) L.update(1 / 12);
      out.landed = (L.flags.shuttleLandings || 0) - l0;
      return out;
    }, ph));
  }
  console.log("SHUTTLE FORCED BANGS\n" + forced.map(r => "  " + JSON.stringify(r)).join("\n"));
  check("shuttle L7: a bang forced in orbit brings him back on the pad; in the turn, the burn and re-entry, at the top of the ring path on its heading, height and speed (the glide), and from there hands-off lands",
    forced[0].phase === "pad" && forced[0].toPad < 30 && forced[0].parked && forced.slice(1).every(r => r.at === r.ph && !r.exploding && r.phase === "glide" && r.fromTop < 15 && r.dHead < 1 && r.dV < 2 && r.landed === 1),
    JSON.stringify(forced));

  if (!fastSkip("shuttle_round2_checks", 'L7: his drag in re-entry, a noisy hand on three seeds', 'a noisy flight -- the parent: noisy runs are nightly')) {
  // ---- L7. his drag through re-entry (the sway) and the hand-over, a noisy in-page hand on three seeds: the sway stays
  // inside its bound and is gone by the hand-over, no bang, nothing he can see jumps; let go after, it lands
  const sway = [];
  for (const seed of [3, 7, 11]) sway.push(await page.evaluate((seed) => {
    const L = window.__lp, B = window.__shb, S = TUNE.shuttle.home.sway;
    let a = seed * 2654435761 >>> 0; const rnd = () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; };
    B.toOrbit({}); B.begin({});
    let hold = [0, 0], nextT = 0, liftUntil = -1, swMax = 0, atHand = null, t = 0;
    while (B.R.t < 420 && !(B.R.pad && sh.phase === "pad")) {
      t += 1 / 60;
      const ph = sh.phase, live = ph === "reentry" || ((ph === "glide" || ph === "final") && sh.t < 12 && B.R.order.indexOf("glide") === B.R.order.lastIndexOf("glide"));
      if (t >= nextT) { hold = [(rnd() - 0.5) * 2.4, (rnd() - 0.5) * 1.6]; nextT = t + 0.4 + rnd() * 1.6; if (rnd() < 0.25) liftUntil = t + 0.2 + rnd() * 0.8; }
      if (live && t >= liftUntil) L.api.setStick(Math.max(-1, Math.min(1, hold[0] + 0.15 * Math.sin(t * 9))), Math.max(-1, Math.min(1, hold[1]))); else L.api.clearStick();
      B.step(1 / 60);
      if (sh.phase === "reentry" && sh.w) swMax = Math.max(swMax, Math.abs(sh.w.sway.o));
      if (sh.phase === "glide" && atHand === null) { const p = sh.w.path, i = p.top; atHand = +Math.hypot(sh.P.x - p.X[i], sh.P.z - p.Z[i]).toFixed(1); }
    }
    L.api.clearStick();
    const e = B.end();
    return { seed, swMax: Math.round(swMax), atHand, bangs: e.bangs.length, jump: e.jumpMax, td: e.td, pad: !!e.pad, order: e.order };
  }, seed));
  console.log("SHUTTLE RE-ENTRY SWAY, A NOISY HAND\n" + sway.map(r => "  " + JSON.stringify(r)).join("\n"));
  check(`shuttle L7: his drag in re-entry and through the hand-over, a noisy hand (3 seeds): the sway stays within ${T.SH.home.sway.off} m and is gone by the hand-over (on the path's top), no bang, nothing seen jumps, and let go it lands`,
    sway.every(r => r.swMax > 20 && r.swMax <= T.SH.home.sway.off + 1 && r.atHand !== null && r.atHand < 5 && r.bangs === 0 && r.jump <= 0 && r.td && onField(r.td) && r.pad),
    JSON.stringify(sway));

  }
  if (!fastSkip("shuttle_round2_checks", 'L7: home from a yawed orbit and from off the axis', "shuttle_home's hands-off flights land at every airport from both sides per change")) {
  // ---- L7. HOME from an orbit he has yawed with his drag, and from off the runway's axis: the runway is the real
  // shPickRunway's for where he is and the way he faces at the press, and hands-off it lands, nothing seen jumping
  const homes = [];
  for (const c of [{ say: "yawed right 60 deg", yaw: 1 }, { say: "yawed left 60 deg", yaw: -1 }, { say: "3 km off the axis", x: 3000, z: -2500, h: 0 }, { say: "4 km off, yawed", x: -4000, z: 3000, h: Math.PI, yaw: 1 }]) {
    homes.push(await page.evaluate((c) => {
      const L = window.__lp, S = L.state, B = window.__shb;
      // (v239, EDITED: restaged with no mission -- the satellite rebuilt long keeps his drag for itself and never turns the
      // ship, so a yawed orbit is one flown with no mission; shm.off is the harness-only switch)
      shm.off = true;
      B.toOrbit(c.x !== undefined ? { x: c.x, z: c.z, heading: c.h } : {});
      const h0 = S.heading;
      if (c.yaw) { for (let i = 0; i < 60 * 3; i++) { L.api.setStick(c.yaw, 0); L.update(1 / 60); } L.api.clearStick(); L.update(1 / 60); }
      const pick = shPickRunway(S.x, S.z, S.heading), yawed = Math.round(Math.abs(L.wrapPi(S.heading - h0)) * 180 / Math.PI);
      const r = B.run({ dt: 1 / 60, hand: "off" }); shm.off = false;
      return { say: c.say, yawed, want: [pick.idx, pick.dz], got: [r.idx, r.dz], td: r.td, bangs: r.bangs.length, jump: r.jumpMax, pad: !!r.pad, fwd: +r.fwd.toFixed(3) };
    }, c));
  }
  console.log("SHUTTLE HOME FROM A YAWED ORBIT, OFF THE AXIS\n" + homes.map(r => "  " + JSON.stringify(r)).join("\n"));
  check("shuttle L7 (v239, EDITED: flown with no mission): HOME from an orbit he has yawed (left, right) and from 3-4 km off the runway's axis: the runway the real shPickRunway gives for where he is and faces at the press, landed hands-off, no bang, nothing seen jumping",
    homes.every(r => r.got[0] === r.want[0] && r.got[1] === r.want[1] && r.td && onField(r.td) && r.bangs === 0 && r.jump <= 0 && r.pad) && homes.filter(r => r.say.includes("yawed")).every(r => r.yawed >= 20),
    JSON.stringify(homes));

  }
  if (!fastSkip("shuttle_round2_checks", "R7, R8: the hoops and the fire rig's smoke out of the picture on the way home", 'pictures')) {
  // ---- R7, R8. the fire rig's smoke and the toy world's hoops are out of his picture on the way home at California, and
  // back the moment he is out of it (the plane at the same airport)
  const sky = await page.evaluate(() => {
    const L = window.__lp, B = window.__shb, ca = AIRPORTS[1];
    fireReset();   // (round 3) the rig LIT, so a column hidden is the shuttle's doing, not a fire put out
    B.toOrbit({}); shHome();
    for (let i = 0; i < 60 * 80 && !(sh.phase === "final"); i++) L.update(1 / 60);
    const near = toyWorld.clouds.filter(c => Math.hypot(c.x, c.z - ca.cz) < 3000);
    const out = { near: near.length, hoopsShown: near.filter(c => c.g.visible).length, smokeShown: fire.smoke.filter(p => p.mesh.visible).length, firelit: fire.level,
                  smokeWant: fire.smoke.filter(p => p.t < 0.02 + fire.level).length };
    L.api.setVehicle("prop"); L.api.spawnAt(1, 0); L.api.skipScreens();
    for (let i = 0; i < 60; i++) L.update(1 / 60);
    out.after = { hoopsShown: near.filter(c => c.g.visible).length, inRange: near.filter(c => Math.hypot(L.state.x - c.x, L.state.z - c.z) < TW.visibleRange).length, smokeShown: fire.smoke.filter(p => p.mesh.visible).length, firelit: fire.level };
    return out;
  });
  check("shuttle R7, R8: on the way home to California the toy world's hoops over its runway and the LIT fire rig's black smoke are out of the picture; out of the shuttle (the plane there), both are back, the rig still lit",
    sky.near >= 3 && sky.hoopsShown === 0 && sky.firelit > 0 && sky.smokeWant > 0 && sky.smokeShown === 0 &&
    sky.after.hoopsShown === sky.after.inRange && sky.after.inRange >= 3 && sky.after.firelit > 0 && sky.after.smokeShown > 0, JSON.stringify(sky));
  }
  check("shuttle (round 2): no page errors", errors.length === 0, JSON.stringify(errors.slice(0, 5)));
  await page.close();
}

// the pictures (round 2, render critic): one whole flight from the pad to the pad per view and orientation, measured by
// projection -- his body over the dash from the seat, the seat's two outside beats, the tank seen apart, the burn's
// flames beyond the ship, the drag chute clear of it on lines that draw

// ---- B1b / F1. the field, swept (__shb.fieldSweepSlab): the shuttle's own three questions over every cell of it and
// of 20 m round it, out past both ends to stopBy (a roll-out from its edge) -- at each airport of `idxs`, the heartbeat after each
async function shbSweepAirports(page, idxs, beat) {
  const TO = { 0: { x: 0, z: -2000, heading: Math.PI }, 1: {}, 2: { x: 0, z: 5300, heading: Math.PI } };
  const sweep = async (idx, label) => {
    const slabs = await page.evaluate((idx) => window.__shb.fieldSlabs(idx, { nearOut: 20 }), idx), r = { idx, label, nG: 0, nS: 0, bad: [] };
    for (const [za, zb] of slabs) {
      const q = await page.evaluate(([idx, za, zb]) => window.__shb.fieldSweepSlab(idx, { latOut: 20, tol: 1.5, gs: 1, ss: 2 }, za, zb), [idx, za, zb]);
      r.nG += q.nG; r.nS += q.nS; r.bad.push(...q.bad);
    }
    r.byWhy = r.bad.reduce((m, b) => { const k = b.why.split("@")[0].replace(/ -?[\d.]+$/, ""); m[k] = (m[k] || 0) + 1; return m; }, {});
    r.xs = r.bad.length ? [Math.min(...r.bad.map(b => b.x)), Math.max(...r.bad.map(b => b.x))] : null;
    r.zs = r.bad.length ? [Math.min(...r.bad.map(b => b.z)), Math.max(...r.bad.map(b => b.z))] : null;
    r.first = r.bad.slice(0, 8); r.nBad = r.bad.length; delete r.bad;
    return r;
  };
  // (round 4) swept with him THERE -- hands-off on short final to that airport: an airport's yards and furniture are
  // drawn, and so solid, only near him (collision.js isSolidHidden), so a sweep from the launch site saw none of them
  const sweeps = [];
  for (const idx of idxs) {
    await page.evaluate((o) => window.__shb.toOrbit(o), TO[idx]);
    const st = await page.evaluate(() => { shHome(); for (let i = 0; i < 60 * 240 && !(sh.phase === "final" && sh.gear >= 1); i++) window.__lp.update(1 / 60); return { idx: sh.w.idx, ph: sh.phase }; });
    const r = await sweep(idx, "on short final there");
    r.state = st; sweeps.push(r);
    (beat || (() => {}))(`B1b: airport ${idx} swept, ${r.nG} ground and ${r.nS} solid cells, ${r.nBad} bad`);
  }
  return sweeps;
}

// ===========================================================================================================
// v235 ROUND 3: the airfield measured and held (B1b), real touchdowns at its every edge rolling out to a stop (B1c),
// the alarm at the field's edge in a flare (B1), and a wall on the field announced in the flare and rolling out (B1a).
// ===========================================================================================================
async function shuttleFieldSweepChecks({ newPage, check, beat }) {
  const { page, errors } = await shPinSat(newPage, 390, 844);
  await page.evaluate(shbInstall);
  const T = await page.evaluate(() => ({ RL: TUNE.runwayLength, SH: TUNE.shuttle }));

  // ---- B1b / F1. the field, swept at every airport, him on short final there (shbSweepAirports)
  const sweeps = await shbSweepAirports(page, [0, 1, 2], beat);
  const SWEEP_NAME = "every 1 m of ground and every 2 m of solids (his radius + the alarm's margin + the 2 m cell's half-diagonal)";
  console.log("SHUTTLE AIRFIELDS SWEPT (" + SWEEP_NAME + ")\n" + sweeps.map(r => `  airport ${r.idx} ${r.label} field x ${T.SH.land.field[r.idx].lat.join("..")}: ${r.nG} ground cells, ${r.nS} solid cells, ${r.nBad} bad ${JSON.stringify(r.byWhy)} x ${JSON.stringify(r.xs)} z ${JSON.stringify(r.zs)} ${JSON.stringify(r.first)}`).join("\n"));
  check("shuttle B1b (F1): every airport's landing field (TUNE.shuttle.land.field / fieldEnd) and its roll-out (to stopBy past the runway's end), and 20 m round both, " + SWEEP_NAME + ", is dry, flat within 1.5 m of the airport's height, and answers no to the shuttle's own three questions -- touchdown (solidQuery, anything at all), roll-out (resolveSolidWalls(shRollBase())'s query) and approach (solidCol to gearAgl)",
    sweeps.length === 3 && sweeps.every((r, i) => r.state.idx === i && r.state.ph === "final" && r.nG > 50000 && r.nS > 12000 && r.nBad === 0), JSON.stringify(sweeps));

  check("shuttle B1b (round 3 sweep): no page errors", errors.length === 0, JSON.stringify(errors.slice(0, 5)));
  await page.close();
}

// (SPEED) round 3's touchdowns at the field's edges (B1c, B1 edge, B1a), apart from the sweep, on their own page
async function shuttleRound3Checks({ newPage, check, beat }) {
  const { page, errors } = await shPinSat(newPage, 390, 844);
  await page.evaluate(shbInstall);
  const T = await page.evaluate(() => ({ RL: TUNE.runwayLength, SH: TUNE.shuttle }));
  const onField = shbOnFieldOf(T);
  const SHL = T.SH.land, TO = { 0: { x: 0, z: -2000, heading: Math.PI }, 1: {}, 2: { x: 0, z: 5300, heading: Math.PI } };

  // put him low over a point of an airfield, wheels down, heading `out` of headTol off the runway's toward the side he
  // is on, and let him fly (or `hold` a bank away) until he stops, bangs or 60 s
  const at = (o) => page.evaluate((o) => {
    const L = window.__lp, S = L.state, B = window.__shb, SHL = TUNE.shuttle.land;
    B.toOrbit(o.orbit); shHome();
    for (let i = 0; i < 60 * 60 && sh.phase !== "glide"; i++) L.update(1 / 60);
    const path = shLayPath(o.idx, o.dz), w = sh.w;
    w.path = path; w.idx = o.idx; w.dz = o.dz;
    shGlideAt(shPathIndexAt(path, 300));
    w.gearCalled = true; sh.gear = 1;
    const z = path.tz + o.along * path.dz, g = Math.max(terrainEff(o.lat, z), TUNE.waterLevel), rwyH = path.dz < 0 ? 0 : Math.PI;
    const side = Math.sign(o.lat) || 1;
    w.heading = rwyH + (rwyH === 0 ? -1 : 1) * side * o.out * SHL.headTol * Math.PI / 180;
    w.V = o.V; w.pitch = SHL.flarePitch; w.gam = -1; w.vy = -SHL.flareSink;
    S.x = o.lat; S.z = z; S.y = g + SHL.wheel + o.agl;
    const out = { idx: o.idx, dz: o.dz, lat: o.lat, along: o.along, td: null, bang: null, stop: null, alarmFrames: 0, alarmSince: -1, lead: -1, maxOut: 0, maxAlong: -1e9 };
    const F = SHL.field[o.idx].lat, l0 = L.flags.shuttleLandings || 0;
    let t = 0;
    for (let i = 0; i < 60 * 60; i++) {
      if (o.hold && sh.phase !== "rollout" && sh.phase !== "stopped") L.api.setStick(side * o.hold, 0); else L.api.clearStick();
      L.update(1 / 60); t += 1 / 60;
      const al = el.alarm.classList.contains("on");
      if (al) { out.alarmFrames++; if (out.alarmSince < 0) out.alarmSince = t; } else if (!S.exploding) out.alarmSince = -1;
      if (S.exploding) { out.bang = { t: +t.toFixed(2), by: sh.bangBy, lead: out.alarmSince >= 0 ? +(t - out.alarmSince).toFixed(2) : -1, lat: Math.round(S.x) }; break; }
      if (!out.td && (L.flags.shuttleLandings || 0) > l0) out.td = sh.w.touchdowns[sh.w.touchdowns.length - 1];
      if (sh.phase === "rollout" || sh.phase === "stopped") {
        const a = (sh.P.z - path.tz) * path.dz;
        out.maxOut = Math.max(out.maxOut, F[0] - sh.P.x, sh.P.x - F[1]); out.maxAlong = Math.max(out.maxAlong, a - TUNE.runwayLength);
      }
      if (sh.phase === "stopped") { out.stop = sh.w.stopAt; break; }
    }
    L.api.clearStick();
    out.maxOut = Math.round(out.maxOut); out.maxAlong = Math.round(out.maxAlong);
    return out;
  }, o);

  if (!fastSkip("shuttle_round2_checks", 'B1c: a real touchdown at every edge of every field (24)', "a bang sweep like the field's and the apron's (nightly); B1 edge and B1a below keep the field's announced bangs per change")) {
  // ---- B1c. real touchdowns at every edge of every field: both sides, both ends, both directions, heading headTol outward
  const edges = [];
  for (const idx of [0, 1, 2]) for (const dz of [-1, 1]) for (const lat of SHL.field[idx].lat) for (const end of ["near", "far"])
    edges.push(await at({ orbit: TO[idx], idx, dz, lat: lat - Math.sign(lat) * 1, along: end === "near" ? -SHL.fieldEnd[0] + 5 : T.RL + SHL.fieldEnd[1] - 5, out: 0.95, agl: 0.15, V: 62 }));
  console.log("SHUTTLE TOUCHDOWNS AT THE FIELDS' EDGES\n" + edges.map(r => `  airport ${r.idx} ${r.dz < 0 ? "-z" : "+z"} x ${r.lat} along ${r.along}: ${r.bang ? "BANG " + JSON.stringify(r.bang) : r.td ? `TD ${r.td.lat}/${r.td.along}, stopped ${r.stop ? r.stop.lat + "/" + r.stop.along : "NO"}, out ${r.maxOut} m, past the end ${r.maxAlong} m` : "no touchdown"}  alarm frames ${r.alarmFrames}`).join("\n"));
  check(`shuttle B1c: a real touchdown at every edge of every airfield -- ${edges.length}: three airports, both sides (London's ${SHL.field[2].lat[0]} too), both ends, both directions, heading headTol outward -- counts, rolls out to a stop with no bang and no alarm, never more than 20 m outside the field nor past stopBy (${SHL.stopBy} m) beyond the far end`,
    edges.length === 24 && edges.every(r => r.td && onField(r.td) && !r.bang && r.stop && r.alarmFrames === 0 && r.maxOut <= 20 && r.maxAlong <= SHL.stopBy), JSON.stringify(edges));

  }
  // ---- B1. the field's edge in a flare: drifting out of it (a bank held away), the alarm sounds at least 0.5 s before
  // any bang -- it asks where he will come down, not where he is
  const drift = [];
  for (const idx of [0, 1, 2]) for (const s of [0, 1]) {
    const F = SHL.field[idx].lat, lat = F[s] - Math.sign(F[s]) * 25;
    drift.push(await at({ orbit: TO[idx], idx, dz: -1, lat, along: 500, out: 0.6, agl: 12, V: 64, hold: 1 }));
  }
  console.log("SHUTTLE DRIFTING OFF THE FIELD'S EDGE IN A FLARE\n" + drift.map(r => `  airport ${r.idx} x ${r.lat}: ${r.bang ? "bang, the alarm " + r.bang.lead + " s before" : r.td ? "landed " + r.td.lat + "/" + r.td.along : "-"}`).join("\n"));
  check("shuttle B1 (edge): drifting off the field's edge in a flare with a bank held away, at all three airports and both sides, every bang is announced at least 0.5 s before it (a landing inside, if it comes to that, counts)",
    drift.every(r => (r.bang && r.bang.lead >= 0.5) || (r.td && onField(r.td))) && drift.some(r => r.bang), JSON.stringify(drift));

  // ---- B1a. a wall on the field is announced: in the flare over the runway, and rolling out on it, a box laid in the
  // registry across his line sounds the alarm at least 0.5 s before he hits it (the ground's mute never silences a wall)
  const walls = [];
  for (const mode of ["flare", "rollout"]) walls.push(await page.evaluate((mode) => {
    const L = window.__lp, S = L.state, B = window.__shb, SHL = TUNE.shuttle.land;
    B.toOrbit({}); shHome();
    const want = mode === "flare" ? () => sh.phase === "final" && sh.w.flare : () => sh.phase === "rollout" && sh.w.rollT > 0.3;
    for (let i = 0; i < 60 * 240 && !want(); i++) L.update(1 / 60);
    if (!want()) return { mode, never: sh.phase };
    const h = sh.w.heading, fx = -Math.sin(h), fz = -Math.cos(h), ahead = mode === "flare" ? S.speed * 2.6 + 30 : S.speed * 1.5 + 40;
    const bx = S.x + fx * ahead, bz = S.z + fz * ahead, g = Math.max(terrainEff(bx, bz), TUNE.waterLevel);
    const box = addSolidBox(bx, g, bz, 30, 30, g + 40, null, "building");
    let t = 0, since = -1, bang = null;
    for (let i = 0; i < 60 * 8; i++) {
      L.update(1 / 60); t += 1 / 60;
      if (el.alarm.classList.contains("on")) { if (since < 0) since = t; } else if (!S.exploding) since = -1;
      if (S.exploding) { bang = { t: +t.toFixed(2), by: sh.bangBy, lead: since >= 0 ? +(t - since).toFixed(2) : -1 }; break; }
    }
    staticSolids.splice(staticSolids.indexOf(box), 1);
    for (let i = 0; i < 60 * 6 && S.exploding; i++) L.update(1 / 60);
    return { mode, bang, muted: mode === "flare" ? null : null };
  }, mode));
  console.log("SHUTTLE WALLS ON THE FIELD\n" + walls.map(r => "  " + JSON.stringify(r)).join("\n"));
  check("shuttle B1a: a wall on the field is never an unannounced bang -- in the flare (where coming down is a landing and the ground's alarm is silent) and rolling out, the alarm sounds at least 0.5 s before he hits it",
    walls.length === 2 && walls.every(r => r.bang && r.bang.by === "wall" && r.bang.lead >= 0.5), JSON.stringify(walls));
  check("shuttle (round 3): no page errors", errors.length === 0, JSON.stringify(errors.slice(0, 5)));
  await page.close();
}

// ===========================================================================================================
// v235 ROUND 4: the apron trucks in the state he really leaves them in (F2), the arrow to a ring wholly off his
// screen (F4), the speed brake's band read off w.k (S4), and the wheels coming down again after a come-back (S4).
// ===========================================================================================================
async function shuttleRound4Checks({ newPage, check, beat }) {
  const { page, errors } = await shPinSat(newPage, 390, 844);
  await page.evaluate(shbInstall);
  const T = await page.evaluate(() => ({ RL: TUNE.runwayLength, SH: TUNE.shuttle, hasTrucks: AIRPORTS.map((a, i) => !!airports.find(r => r.idx === i && r.vehicles.length)) }));
  const onField = shbOnFieldOf(T);
  const SHL = T.SH.land, TO = { 0: { x: 0, z: -2000, heading: Math.PI }, 1: {}, 2: { x: 0, z: 5300, heading: Math.PI } };

  // a plane landed at airport A -- the harness's own arrival (headless_test.js "arrival"), moved to A -- its celebration
  // sending the trucks out beside it; then the picker: the shuttle, and the direction screen's OTHER card (B), whose
  // start sends only B's trucks home. Where A's trucks stand then is the state he flies the shuttle home into.
  const landPlaneThenPick = (A, B) => page.evaluate(([A, B]) => {
    const L = window.__lp, S = L.state, T = TUNE, ap = L.airports.find(r => r.idx === A);
    L.api.setVehicle("prop"); L.api.spawnAt(A, 0); L.api.clearStick();
    L.api.teleportAirborne(400, 0, 3 + 400 * T.glideSlope, 0);
    S.z = AIRPORTS[A].cz + T.runwayLength / 2 + 400; S.y = AIRPORTS[A].elev + 3 + 400 * T.glideSlope;
    S.destIdx = A; S.originIdx = apDest(A); placeRings();
    S.gearDown = true; L.api.setStick(0, -0.18);
    for (let i = 0; i < 60 * 30 && S.phase !== "LANDED"; i++) L.update(1 / 60);
    L.api.clearStick();
    for (let i = 0; i < 60 * 25 && !S.celebrated; i++) L.update(1 / 60);
    for (let i = 0; i < 60 * 3.5; i++) L.update(1 / 60);
    const out = { landed: S.phase, landedIdx: S.landedIdx, celebrated: S.celebrated, plane: [Math.round(S.x), Math.round(S.z - AIRPORTS[A].cz)] };
    out.atLanding = ap.vehicles.map(v => [Math.round(v.x), Math.round(v.z - AIRPORTS[A].cz)]);
    L.api.setVehicle("shuttle"); L.api.spawnAt(B, 0);
    for (let i = 0; i < 10; i++) L.update(1 / 60);
    out.atPick = ap.vehicles.map(v => [Math.round(v.x), Math.round(v.z - AIRPORTS[A].cz)]);
    out.outAtPick = ap.vehicles.some(v => Math.hypot(v.x - v.homeX, v.z - v.homeZ) > 20);
    return out;
  }, [A, B]);
  const sweep = async (idx) => {
    const slabs = await page.evaluate((idx) => window.__shb.fieldSlabs(idx, { nearOut: 20 }), idx), r = { idx, nG: 0, nS: 0, bad: [] };
    for (const [za, zb] of slabs) {
      const q = await page.evaluate(([idx, za, zb]) => window.__shb.fieldSweepSlab(idx, { latOut: 20, tol: 1.5, gs: 1, ss: 2 }, za, zb), [idx, za, zb]);
      r.nG += q.nG; r.nS += q.nS; r.bad.push(...q.bad);
    }
    r.nBad = r.bad.length; r.first = r.bad.slice(0, 6); delete r.bad;
    return r;
  };

  // ---- F2 (a, b). per airport with trucks: the real state, a hands-off way home to it, the field swept on short final
  // with the trucks where they are then, the landing on the centreline rolled out to a stop
  const real = [];
  for (const A of [0, 1, 2]) {
    const B = A === 0 ? 1 : 0, r = { A, B };
    r.pick = await landPlaneThenPick(A, B);
    await page.evaluate((o) => window.__shb.toOrbit(o), Object.assign({ noSpawn: true, chase: true }, TO[A]));
    r.home = await page.evaluate((A) => {
      const L = window.__lp, S = L.state, ap = L.airports.find(q => q.idx === A);
      if (!shHome()) return { noHome: true };
      const out = { idx: sh.w.idx, trucksAtHandOver: null, finalAt: null };
      L.update(1 / 60);
      out.trucksAtHandOver = ap.vehicles.map(v => [Math.round(v.x), Math.round(v.z - AIRPORTS[A].cz)]);
      const fromHome = () => +Math.max(...ap.vehicles.map(v => Math.hypot(v.x - v.homeX, v.z - v.homeZ))).toFixed(2);   // (v236, Q-41 k)
      out.homeDAtHandOver = fromHome();
      for (let i = 0; i < 60 * 240 && !(sh.phase === "final" && sh.gear >= 1); i++) L.update(1 / 60);
      out.finalAt = sh.phase;
      out.trucksOnFinal = ap.vehicles.map(v => [Math.round(v.x), Math.round(v.z - AIRPORTS[A].cz)]);
      out.homeDOnFinal = fromHome();
      return out;
    }, A);
    r.sweep = await sweep(A);
    r.land = await page.evaluate((A) => {
      const L = window.__lp, S = L.state, ap = L.airports.find(q => q.idx === A), l0 = L.flags.shuttleLandings || 0;
      let bang = null, minD = 1e9;
      for (let i = 0; i < 60 * 120 && sh.phase !== "stopped" && sh.phase !== "pad"; i++) {
        L.update(1 / 60);
        if (S.exploding && !bang) bang = { ph: sh.phase, by: sh.bangBy };
        for (const v of ap.vehicles) minD = Math.min(minD, Math.hypot(S.x - v.x, S.z - v.z));
      }
      return { td: sh.w && sh.w.touchdowns[0], stopped: sh.phase === "stopped", bang, minTruckD: Math.round(minD), landings: (L.flags.shuttleLandings || 0) - l0 };
    }, A);
    real.push(r);
    beat(`F2: airport ${A} with its trucks out, home and swept (${r.sweep.nBad} bad)`);
  }
  console.log("SHUTTLE HOME AFTER A PLANE'S LANDING (the apron trucks out)\n" + real.map(r => "  " + JSON.stringify(r)).join("\n"));
  check("shuttle F2: a plane landed at New York, California and London sends their apron trucks out beside it (still out when he picks the shuttle with another airport's start: over 20 m from home); the shuttle coming home there finds them at home from the hand-over on (v236, Q-41 k: within 1 m of home at the hand-over's first frame and on short final, by the measure that saw them out), the field swept clean on short final (the shuttle's own three questions), and a hands-off landing on the centreline rolls out to a stop with no bang, never within 100 m of a truck",
    real.length === 3 && real.every(r => r.pick.landedIdx === r.A && r.pick.outAtPick && r.home.idx === r.A && r.home.finalAt === "final" && r.home.homeDAtHandOver < 1 && r.home.homeDOnFinal < 1 &&
      r.sweep.nBad === 0 && r.land.td && onField(r.land.td) && r.land.stopped && !r.land.bang && r.land.minTruckD > 100), JSON.stringify(real));
  check("shuttle F2: every airport he can come home to has its apron trucks (London's too: london.js builds its airport with landmarks.js buildAirport)", T.hasTrucks.every(Boolean), JSON.stringify(T.hasTrucks));

  // ---- F2 (b). in that same state, touchdowns at the field's edges, both sides, both ends, rolled out to a stop
  const edges = [];
  for (const A of [0, 1, 2]) for (const lat of SHL.field[A].lat) for (const end of ["near", "far"]) {
    const pick = await landPlaneThenPick(A, A === 0 ? 1 : 0);
    await page.evaluate((o) => window.__shb.toOrbit(o), Object.assign({ noSpawn: true, chase: true }, TO[A]));
    edges.push(await page.evaluate((o) => {
      const L = window.__lp, S = L.state, SHL = TUNE.shuttle.land, ap = L.airports.find(q => q.idx === o.A);
      shHome();
      const path = shLayPath(o.A, -1), w = sh.w;
      w.path = path; w.idx = o.A; w.dz = -1; shGlideAt(shPathIndexAt(path, 300));
      L.update(1 / 60);   // (the hold is asked by the trucks' own frame)
      w.gearCalled = true; sh.gear = 1;
      const z = path.tz + o.along * path.dz, g = Math.max(terrainEff(o.lat, z), TUNE.waterLevel), side = Math.sign(o.lat) || 1;
      w.heading = 0 - side * 0.95 * SHL.headTol * Math.PI / 180;
      w.V = 62; w.pitch = SHL.flarePitch; w.gam = -1; w.vy = -SHL.flareSink;
      S.x = o.lat; S.z = z; S.y = g + SHL.wheel + 0.15;
      const out = { A: o.A, lat: o.lat, along: o.along, trucksOut: o.pick.outAtPick, td: null, bang: null, stop: null, minTruckD: 1e9 }, l0 = L.flags.shuttleLandings || 0;
      for (let i = 0; i < 60 * 60; i++) {
        L.update(1 / 60);
        for (const v of ap.vehicles) out.minTruckD = Math.min(out.minTruckD, Math.round(Math.hypot(S.x - v.x, S.z - v.z)));
        if (S.exploding) { out.bang = { by: sh.bangBy, ph: sh.phase }; break; }
        if (!out.td && (L.flags.shuttleLandings || 0) > l0) out.td = sh.w.touchdowns[sh.w.touchdowns.length - 1];
        if (sh.phase === "stopped") { out.stop = sh.w.stopAt; break; }
      }
      return out;
    }, { A, lat: lat - Math.sign(lat), along: end === "near" ? -SHL.fieldEnd[0] + 5 : T.RL + SHL.fieldEnd[1] - 5, pick }));
    if (edges.length % 4 === 0) beat(`F2: airport ${A}'s four field edges touched down on`);
  }
  console.log("SHUTTLE EDGE TOUCHDOWNS AFTER A PLANE'S LANDING\n" + edges.map(r => "  " + JSON.stringify(r)).join("\n"));
  check("shuttle F2: in that state (the trucks out beside the landed plane when he picks the shuttle), a touchdown at every edge of the three airports' fields -- both sides, both ends -- counts and rolls out to a stop with no bang, his centre never within 22 m of a truck's (his radius 9 + the truck's half-diagonal 5 + the alarm's margin 8)",
    edges.length === 12 && edges.every(r => r.trucksOut && r.td && onField(r.td) && !r.bang && r.stop && r.minTruckD > 22), JSON.stringify(edges));

  // ---- F2. and out of the shuttle they are the plane's again: landed at New York, the trucks drive out to it
  const again = await page.evaluate(() => {
    const L = window.__lp, S = L.state, T = TUNE, ap = L.airports.find(q => q.idx === 0);
    L.api.setVehicle("prop"); L.api.spawnAt(0, 0); L.api.clearStick();
    L.api.teleportAirborne(400, 0, 3 + 400 * T.glideSlope, 0);
    S.gearDown = true; L.api.setStick(0, -0.18);
    for (let i = 0; i < 60 * 30 && S.phase !== "LANDED"; i++) L.update(1 / 60);
    L.api.clearStick();
    for (let i = 0; i < 60 * 25 && !S.celebrated; i++) L.update(1 / 60);
    for (let i = 0; i < 60 * 3.5; i++) L.update(1 / 60);
    return { landed: S.phase, planeD: ap.vehicles.map(v => Math.round(Math.hypot(v.x - S.x, v.z - S.z))) };
  });
  check("shuttle F2: out of the shuttle nothing holds the trucks -- the plane landed at New York after it, they drive out to it as ever (within 40 m, the arrival check's own bound)",
    again.planeD.every(d => d < 40), JSON.stringify(again));

  check("shuttle (round 4): no page errors", errors.length === 0, JSON.stringify(errors.slice(0, 5)));
  await page.close();
}

// (SPEED) round 4's arrow (F4) and speed brake (S4), apart from the apron trucks, on their own page
async function shuttleArrowBrakeChecks({ newPage, check, beat }) {
  const { page, errors } = await shPinSat(newPage, 390, 844);
  await page.evaluate(shbInstall);
  const T = await page.evaluate(() => ({ RL: TUNE.runwayLength, SH: TUNE.shuttle }));

  // ---- F4. the arrow to the next ring: up exactly while the ring is wholly off the picture (above the dash), pinned to
  // the picture's edge on the ring's side, pointing at it; gone when any of the ring is on screen
  const ARROW_DEG = 12;
  const arrows = [];
  for (const [w, h] of [[390, 844], [1024, 768]]) {
    await page.setViewportSize({ width: w, height: h });
    await page.evaluate(() => window.dispatchEvent(new Event("resize")));
    for (const chase of [true, false]) {
      await page.evaluate((chase) => window.__shb.toOrbit({ chase }), chase);
      arrows.push(await page.evaluate(([w, h, chase, DEG]) => {
        const L = window.__lp, S = L.state, cam = L.camera, V = new THREE.Vector3(), U = new THREE.Vector3(), W = new THREE.Vector3();
        const out = { vp: w + "x" + h, chase, rows: [], onWhenSeen: 0, offWhenGone: 0, frames: 0 };
        shHome();
        for (let i = 0; i < 60 * 120 && !(sh.phase === "glide" && sh.t > 3 && sh.w.next >= 0); i++) L.update(1 / 60);
        const view = () => { const d = el.dash.getBoundingClientRect(); return { W: innerWidth, H: innerHeight, bottom: d.height > 0 && d.top > innerHeight * 0.3 ? d.top : innerHeight }; };
        const inView = (p, vw) => { V.copy(p).project(cam); if (V.z > 1 || V.z < -1) return false; const px = (V.x + 1) / 2 * vw.W, py = (1 - V.y) / 2 * vw.H; return px >= 0 && px <= vw.W && py >= 0 && py <= vw.bottom; };
        // the ring's whole rim, independently: 32 points at the top of its pulse
        const ringSeen = (vw) => {
          const r = sh.w.path.rings[sh.w.next], R = TUNE.shuttle.path.ringR * (1 + TUNE.shuttle.path.ringPulse) + TUNE.shuttle.path.ringTube;
          if (inView(r.p, vw)) return true;
          U.copy(Math.abs(r.n.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0)).cross(r.n).normalize(); W.crossVectors(r.n, U).normalize();
          for (let k = 0; k < 32; k++) { const a = k / 32 * Math.PI * 2; if (inView(new THREE.Vector3().copy(r.p).addScaledVector(U, Math.cos(a) * R).addScaledVector(W, Math.sin(a) * R), vw)) return true; }
          return false;
        };
        const on = () => el.homeArrow.classList.contains("on");
        // the arrow's place and turn, against where the ring is
        const judge = (label) => {
          cam.updateMatrixWorld();
          const vw = view(), seen = ringSeen(vw), up = on();
          const row = { label, seen, up };
          if (up) {
            const svg = el.homeArrow.querySelector("svg").getBoundingClientRect();
            const ax = svg.left + svg.width / 2, ay = svg.top + svg.height / 2, cx = vw.W / 2, cy = vw.bottom / 2;
            V.copy(sh.w.path.rings[sh.w.next].p).project(cam);
            let px = (V.x + 1) / 2 * vw.W - cx, py = (1 - V.y) / 2 * vw.H - cy;
            if (V.z > 1) { px = -px; py = -py; }
            const want = Math.atan2(px, -py), theta = +el.homeArrow.dataset.theta;
            let dTheta = Math.abs(((theta - want) * 180 / Math.PI + 540) % 360 - 180);
            // how far out along the ray (reported; an along-edge slide lowers it, so the test is atEdge below)
            const sx = Math.abs(Math.sin(want)), sy = Math.abs(Math.cos(want)), toEdge = Math.min(sx > 1e-6 ? cx / sx : 1e9, sy > 1e-6 ? cy / sy : 1e9);
            const along = (ax - cx) * Math.sin(want) - (ay - cy) * Math.cos(want);
            // at the edge the ray to the ring leaves the picture by: its centre no further in from it than the arrow's own
            // inset (half its pulsing size and the pad), 4 px spare -- slid along that edge to clear a button is still at it
            const A = TUNE.shuttle.arrow, sz = Math.min(vw.W, vw.H) < A.phoneBelow ? A.sizePhone : A.size, m = sz / 2 * (1 + A.pulse) + A.pad;
            const side = (sx > 1e-6 ? cx / sx : 1e9) < (sy > 1e-6 ? cy / sy : 1e9) ? (Math.sin(want) > 0 ? "right" : "left") : (Math.cos(want) > 0 ? "top" : "bottom");
            const gap = side === "right" ? vw.W - ax : side === "left" ? ax : side === "top" ? ay : vw.bottom - ay;
            // (v236, Q-41 l) how far it slid along the edge off the ray (its own theta's), and whether a button stood on the ray's
            // place: none there, no slide; one there, the nearest clear place (8 px less would still be blocked)
            const th = theta, Rx = Math.abs(Math.sin(th)) > 1e-6 ? (cx - m) / Math.abs(Math.sin(th)) : 1e9, Ry = Math.abs(Math.cos(th)) > 1e-6 ? (cy - m) / Math.abs(Math.cos(th)) : 1e9;
            const R0 = Math.min(Rx, Ry), ux = cx + Math.sin(th) * R0, uy = cy - Math.cos(th) * R0, slide = Math.hypot(ax - ux, ay - uy);
            const hb = sz / 2 * (1 + A.pulse) * (Math.abs(Math.sin(th)) + Math.abs(Math.cos(th))) + 2;
            const blockedAt = (x, y) => typeof btnRectBlocked === "function" && btnRectBlocked(x - hb, y - hb, x + hb, y + hb);
            const onRayBlocked = blockedAt(ux, uy), kk = slide > 1e-6 ? Math.max(0, slide - 8) / slide : 0;
            const nearest = !onRayBlocked || slide < 8 || blockedAt(ux + (ax - ux) * kk, uy + (ay - uy) * kk);
            Object.assign(row, { slide: Math.round(slide), onRayBlocked, nearest });
            Object.assign(row, { size: Math.round(svg.width), at: [Math.round(ax), Math.round(ay)], dTheta: +dTheta.toFixed(1), out: +(along / toEdge).toFixed(2), side, gap: Math.round(gap), atEdge: gap <= m + 4 && along > 0,
              edge: Math.abs(px / cx) > Math.abs(py / cy) ? (px > 0 ? "right" : "left") : (py > 0 ? "bottom" : "top"),
              over: (typeof btnObstructions === "function" ? btnObstructions() : []).filter(b => b.startsWith("homeArrow")) });
          }
          return row;
        };
        // turned away from the path by `off` (held, frame by frame), until the camera has followed
        for (const off of [100, -100, 180, -140]) {
          const h0 = sh.w.heading;
          for (let i = 0; i < 90; i++) { sh.w.heading = h0 + off * Math.PI / 180; L.update(1 / 60); }
          out.rows.push(judge("turned " + off));
          for (let i = 0; i < 60 * 8 && !ringSeen(view()); i++) L.update(1 / 60);   // hands-off it turns back to the ring
          for (let i = 0; i < 30; i++) L.update(1 / 60);
          out.rows.push(judge("back on it"));
        }
        // and every frame of a stretch of the way home, turning away and back: up exactly when the ring is wholly gone
        // (the arrow is worked out inside the frame, before its last camera move: a frame on the very edge may read the
        // camera a frame old, so a frame counts against it only when it disagrees with this frame AND the one before)
        let prev = null;
        const h1 = sh.w.heading;
        for (let i = 0; i < 60 * 20 && (sh.phase === "glide" || sh.phase === "final") && sh.w.next >= 0; i++) {
          if (i < 60 * 6) sh.w.heading = h1 + Math.sin(i / 60 * 1.1) * 2.2;   // swung off it and back, twice
          L.update(1 / 60); cam.updateMatrixWorld(); out.frames++;
          const s = ringSeen(view());
          if (s && on() && prev !== false) out.onWhenSeen++;
          if (!s && !on() && prev !== true) out.offWhenGone++;
          if (!s) out.goneFrames = (out.goneFrames || 0) + 1;
          prev = s;
        }
        return out;
      }, [w, h, chase, ARROW_DEG]));
    }
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => window.dispatchEvent(new Event("resize")));
  console.log("SHUTTLE ARROW TO A RING OFF THE SCREEN\n" + arrows.map(a => `  ${a.vp} ${a.chase ? "chase" : "seat "} frames ${a.frames} on-when-seen ${a.onWhenSeen} off-when-gone ${a.offWhenGone}  ` + JSON.stringify(a.rows)).join("\n"));
  const gone = arrows.flatMap(a => a.rows.filter(r => !r.seen));
  check(`shuttle F4: the arrow to the next ring, portrait and landscape, chase and seat -- turned 100 deg either way, 140 deg and 180 deg from the path: wherever the ring is wholly off the picture the arrow is up, at least 60 px, at the picture's edge on the ring's side (no further in than its own inset; v236, Q-41 l: on the ray to the ring within 2 px when no button stands there, and slid along that edge only to the nearest clear place when one does), pointing within ${ARROW_DEG} deg of the ring, over no button, and wherever any of it is on the picture the arrow is gone; and frame by frame through 20 s of swinging off the ring and back, up exactly while the whole ring is off the picture`,
    arrows.length === 4 && arrows.every(a => a.rows.filter(r => !r.seen).length >= 2 && a.rows.every(r => r.seen === !r.up) && a.onWhenSeen === 0 && a.offWhenGone === 0 && a.frames > 300 && a.goneFrames > 30) &&
    gone.every(r => r.size >= 60 && r.atEdge && r.dTheta <= ARROW_DEG && r.over.length === 0 && (r.onRayBlocked ? r.nearest : r.slide <= 2)), JSON.stringify(arrows));

  // ---- S4. the speed brake's band, read off w.k: on the path it is the helper's (between its limits); out past
  // band + bandEase it is plain drag (kOff); half-way through the ease, between the two
  const band = await page.evaluate(() => {
    const L = window.__lp, S = L.state, G = TUNE.shuttle.glide;
    window.__shb.toOrbit({}); shHome();
    for (let i = 0; i < 60 * 120 && !(sh.phase === "glide" && sh.t > 5); i++) L.update(1 / 60);
    const w = sh.w, path = w.path, out = {};
    const at = (d) => {
      const i = w.iNear, ix = Math.min(path.X.length - 1, i + 1), tx = path.X[ix] - path.X[i], tz = path.Z[ix] - path.Z[i], n = Math.hypot(tx, tz) || 1;
      sh.P.x = path.X[i] + (-tz / n) * d; sh.P.z = path.Z[i] + (tx / n) * d; L.update(1 / 60);
      return { d, off: Math.round(Math.hypot(sh.P.x - path.X[w.iNear], sh.P.z - path.Z[w.iNear])), k: w.k };
    };
    out.on = at(0); out.mid = at(G.band + G.bandEase / 2); out.out = at(G.band + G.bandEase + 150);
    out.kMin = G.kMin; out.kMax = G.kMax; out.kOff = G.kOff; out.band = G.band; out.bandEase = G.bandEase;
    return out;
  });
  check("shuttle S4: the speed brake works only within glide.band of the path -- on it w.k is the helper's (within kMin..kMax), out past band + bandEase it is plain drag (kOff), half-way through the ease between the two",
    band.on.k >= band.kMin && band.on.k <= band.kMax && band.out.off > band.band + band.bandEase && Math.abs(band.out.k - band.kOff) < 1e-9 &&
    band.mid.k > Math.min(band.on.k, band.kOff) - 1e-12 && band.mid.k < Math.max(band.on.k, band.kOff) + 1e-12 && band.mid.k !== band.kOff, JSON.stringify(band));

  // ---- S4. after a come-back the wheels come down again WITH their sound, the gear-down count moving by one
  const gear = await page.evaluate(() => {
    const L = window.__lp, S = L.state;
    let sounds = 0; const gs = window.gearSound; window.gearSound = function (down) { if (down) sounds++; return gs.apply(this, arguments); };
    window.__shb.toOrbit({}); shHome();
    for (let i = 0; i < 60 * 240 && !(sh.w.gearCalled && sh.gear >= 1); i++) L.update(1 / 60);
    const first = { gear: sh.gear, downs: L.flags.shuttleGearDowns || 0, sounds };
    // a bang (a dive into the ground), and the come-back
    sh.bangBy = "ground"; shBang(S.x, S.y, S.z);
    for (let i = 0; i < 60 * 10 && (S.exploding || sh.gear > 0); i++) L.update(1 / 60);
    const back = { ph: sh.phase, gear: sh.gear, gearCalled: sh.w.gearCalled, downs: L.flags.shuttleGearDowns || 0, sounds };
    for (let i = 0; i < 60 * 240 && !(sh.w.gearCalled && sh.gear >= 1); i++) L.update(1 / 60);
    const again = { gear: sh.gear, downs: L.flags.shuttleGearDowns || 0, sounds };
    window.gearSound = gs;
    return { first, back, again };
  });
  check("shuttle S4: after a come-back the wheels are up and come down again by themselves WITH their sound -- the gear-down count and the gear sound each move by exactly one",
    gear.first.gear >= 1 && gear.back.gear === 0 && !gear.back.gearCalled && gear.again.gear >= 1 && gear.again.downs - gear.back.downs === 1 && gear.again.sounds - gear.back.sounds === 1, JSON.stringify(gear));
  check("shuttle F4, S4 (round 4): no page errors", errors.length === 0, JSON.stringify(errors.slice(0, 5)));
  await page.close();
}

async function shuttleRound2Pictures({ newPage, check }) {
  const { page, errors } = await shPinSat(newPage, 390, 844);
  await page.evaluate(shbInstall);
  const rows = [];
  for (const [w, h] of [[390, 844], [1024, 768]]) {
    await page.setViewportSize({ width: w, height: h });
    await page.evaluate(() => window.dispatchEvent(new Event("resize")));
    for (const chase of [false, true]) rows.push(await page.evaluate(([w, h, chase]) => {
      const L = window.__lp, S = L.state, V = new THREE.Vector3(), box = new THREE.Box3(), SH = TUNE.shuttle;
      L.noRender = true;
      const out = { vp: w + "x" + h, chase, standing: {}, scanned: {}, outBoost: 0, canopiesOut: 0, outTank: 0, backInSeat: null, lookUpMin: 90, tankApart: 0, tankWin: 0,
                    burnSeen: 0, burnN: 0, chuteCover: 0, chuteSeen: 0, chuteN: 0, rodPx: 99, touchEnds: null, phases: [] };
      const rect = (objs) => {
        let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, any = false;
        for (const o of objs) { box.setFromObject(o); if (box.isEmpty()) continue;
          for (let k = 0; k < 8; k++) { V.set(k & 1 ? box.max.x : box.min.x, k & 2 ? box.max.y : box.min.y, k & 4 ? box.max.z : box.min.z).project(L.camera);
            if (V.z > 1) continue; any = true; const sx = (V.x + 1) / 2 * innerWidth, sy = (1 - V.y) / 2 * innerHeight; x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy); } }
        return any ? { x0, y0, x1, y1 } : null;
      };
      const onScr = (r) => r && r.x1 > 0 && r.x0 < innerWidth && r.y1 > 0 && r.y0 < innerHeight;
      const area = (r) => r ? Math.max(0, r.x1 - r.x0) * Math.max(0, r.y1 - r.y0) : 0;
      const inter = (a, b) => a && b ? area({ x0: Math.max(a.x0, b.x0), y0: Math.max(a.y0, b.y0), x1: Math.min(a.x1, b.x1), y1: Math.min(a.y1, b.y1) }) : 0;
      const shown = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
      const dashEl = document.getElementById("dash");
      const dashTop = () => { const r = dashEl && getComputedStyle(dashEl).display !== "none" ? dashEl.getBoundingClientRect() : null; return r && r.height > 0 ? r.top : innerHeight; };
      L.api.setVehicle("shuttle"); spawnAtAirport(shmPadAirport());   /* (v238 r2) as his mission card spawns him */ L.api.skipScreens(); L.api.clearStick(); L.api.setView(chase);
      for (let i = 0; i < 10; i++) L.update(1 / 60);
      // (v239, EDITED: flown on the dock -- the satellite rebuilt long has its window open from the first frame of orbit,
      // so its orbit has no seat frame outside the window to scan; the dock's orbit before its doors does, as v238's did)
      const chosen0 = shm.chosen, stored0 = (() => { try { return localStorage.getItem("lp.mission"); } catch (e) { return null; } })();
      // (v240, EDITED: the dock rebuilt as an act has its window open from orbit's first frame too -- flown with no mission,
      // shm.off, the harness's switch, so its orbit has seat frames outside the window to scan; put back after)
      shmChoose("dock"); shm.off = true;
      let touchedOnce = false, f = 0;
      const dt = 1 / 60;
      for (f = 0; f < 60 * 400; f++) {
        if (f === 30) L.api.setThrottle(true);   // (a half second on the pad first: scanned too)
        if (sh.phase !== "pad" && sh.phase !== "count") L.api.setThrottle(false);
        if (sh.phase === "orbit" && sh.doors >= 1 && !sh.w && sh.ot > 3) shHome();
        // (one touch in the seat, a second into the tank's beat: it ends the beat at once)
        const tankT = sh.tankAt >= 0 ? S.gameT - sh.tankAt : -1;
        if (!chase && !touchedOnce && tankT > 2.6) { L.api.setStick(0, 0.05); touchedOnce = true; out.touchAt = +tankT.toFixed(2); }
        else if (touchedOnce && out.touchEnds === null) { L.update(dt); L.camera.updateMatrixWorld(); out.touchEnds = L.camera.position.distanceTo(sh.P) < 30; L.api.clearStick(); continue; }
        L.update(dt);
        const ph = sh.phase;
        if (out.phases[out.phases.length - 1] !== ph) out.phases.push(ph);
        if (ph === "pad" && out.phases.length > 3 && f > 60) break;
        L.camera.updateMatrixWorld(); L.scene.updateMatrixWorld(true);
        const m = L.vehicleModel, U = m && m.userData;
        if (!U || !U.shuttle) continue;
        const camToMe = L.camera.position.distanceTo(sh.P);
        // R1: from the seat (not stepped outside), nothing of his body drawn over the dash line -- except through the
        // mission's window (v236, the parent's): it looks at his own bay, his arm and the satellite in it on purpose
        // (shuttle_mission_checks R4 holds the satellite, the hoop and the hand above the dash line there instead)
        const missionWin = typeof shmAftView === "function" && shmAftView();
        if (!chase && missionWin && f % 15 === 0) out.missionWin = (out.missionWin || 0) + 1;
        if (!chase && !shSeatOut() && !missionWin && !S.exploding && f % 15 === 0) {
          const top = dashTop(), bad = [];
          m.traverse(o => { if (!o.isMesh || !shown(o)) return; const mt = o.material; if (mt && mt.blending === THREE.AdditiveBlending) return;
            const r = rect([o]); if (r && r.y0 < top && r.x1 > 0 && r.x0 < innerWidth && r.y1 > 0) bad.push(o.name || o.parent && o.parent.name || "mesh"); });
          out.scanned[ph] = (out.scanned[ph] || 0) + 1;
          if (bad.length) out.standing[ph] = [...new Set(bad)].slice(0, 4);
        }
        // R2: the seat looks UP the climb
        if (!chase && ph === "climb" && sh.t < 6 && !shSeatOut()) { const d = L.camera.getWorldDirection(V); out.lookUpMin = Math.min(out.lookUpMin, Math.round(Math.asin(d.y) * 180 / Math.PI)); }
        // R2: the boosters' beat: outside, both canopies in the picture
        if (ph === "climb" && sh.srbGone && S.gameT - sh.sepAt < SH.holdCam.to) {
          if (camToMe > 60) { out.outBoost += dt;
            const both = sh.built.chutes.filter(c => { if (!c.visible) return false; c.getWorldPosition(V); V.y += SH.chuteR * 1.6; V.project(L.camera); return V.z < 1 && Math.abs(V.x) < 0.95 && Math.abs(V.y) < 0.95; }).length === 2;
            if (both) out.canopiesOut += dt; }
        }
        if (!chase && ph === "climb" && sh.srbGone && out.backInSeat === null && S.gameT - sh.sepAt > SH.holdCam.to + 0.5) out.backInSeat = camToMe < 30;
        // R3: the tank apart -- its box and his clear of each other on the screen, both in it, 1 to 2.5 s after it let go
        if (sh.tank && sh.tank.pivot && tankT >= 1 && tankT <= 2.5 && f % 2 === 0) {
          if (camToMe > 60) out.outTank += 2 * dt;
          const a = rect([U.orb]), b = rect([sh.tank.pivot]);
          out.tankWin += 2 * dt;
          const gap = a && b ? Math.max(b.x0 - a.x1, a.x0 - b.x1, b.y0 - a.y1, a.y0 - b.y1) : -1;
          if (onScr(a) && onScr(b) && gap > 6) out.tankApart += 2 * dt;
        }
        // R5: the burn: its flames reach out beyond the ship's own box
        if (chase && ph === "burn" && sh.t > 0.3 && f % 3 === 0) {
          out.burnN++;
          const o = rect([U.orb]), fl = rect(U.mains);
          if (fl && area(fl) > 0 && (area(fl) - inter(fl, o)) / area(fl) >= 0.3 && onScr(fl)) out.burnSeen += 3 * dt;
        }
        // R4: the chute: on its lines, clear of most of the ship
        if (chase && ph === "rollout" && sh.chuteT > 0.8 && !sh.chuteGone && f % 3 === 0) {
          out.chuteN++;
          const o = rect([U.orb]), c = rect([U.dchute.userData.canopy]);
          if (o && c) { out.chuteCover = Math.max(out.chuteCover, +(inter(o, c) / Math.max(1, area(o))).toFixed(3)); if (onScr(c) && onScr(o)) out.chuteSeen += 3 * dt; }
          const rods = U.dchute.children.filter(q => q.isMesh && q.geometry.type === "BoxGeometry");
          if (rods.length) { box.setFromObject(rods[0]); const d = box.getCenter(V).distanceTo(L.camera.position); out.rodPx = Math.min(out.rodPx, +(TUNE.shuttle.land.chuteLineW / (2 * d * Math.tan(L.camera.fov * Math.PI / 360)) * innerHeight).toFixed(2)); }
        }
      }
      L.api.clearStick();
      shm.off = false; shm.chosen = chosen0; try { if (stored0 === null) localStorage.removeItem("lp.mission"); else localStorage.setItem("lp.mission", stored0); } catch (e) {}   // (the card as it was)
      for (const k of ["outBoost", "canopiesOut", "outTank", "tankApart", "tankWin", "burnSeen", "chuteSeen"]) out[k] = +out[k].toFixed(2);
      out.frames = f;
      return out;
    }, [w, h, chase]));
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => window.dispatchEvent(new Event("resize")));
  console.log("SHUTTLE PICTURES (round 2)\n" + rows.map(r => "  " + JSON.stringify(r)).join("\n"));
  const seat = rows.filter(r => !r.chase), chase = rows.filter(r => r.chase);
  check("shuttle R1 (v239, EDITED: flown on the dock; v240, EDITED: flown with no mission -- the dock's act opens its window from orbit's first frame too): from the seat none of his own body is drawn over the dash line in any phase, from the pad to the pad -- portrait and landscape (a cabin scan by projection, every quarter second; the mission's window, which looks at his bay on purpose, is left out and counted -- v240: none, flown with no mission)",
    // (v240, EDITED: flown with no mission there is no mission's window -- none left out, every orbit frame scanned)
    seat.every(r => Object.keys(r.standing).length === 0 && !(r.missionWin > 0) && ["pad", "count", "climb", "coast", "orbit", "turn", "burn", "reentry", "glide", "final", "rollout", "stopped"].every(ph => r.scanned[ph] > 0)),
    JSON.stringify(seat.map(r => ({ vp: r.vp, standing: r.standing, scanned: r.scanned, missionWin: r.missionWin }))));
  check("shuttle R2: from the seat he sees the launch go UP (the seat looks >= 45 deg up through the first 6 s of the climb); it steps outside for the boosters " +
    "(both canopies in the picture >= 2 s) and the tank, and is back in the seat after -- a new touch ends the tank's beat at once",
    seat.every(r => r.lookUpMin >= 45 && r.outBoost >= 4 && r.canopiesOut >= 2 && r.backInSeat === true && r.touchEnds === true && r.outTank >= 1.4),
    JSON.stringify(seat.map(r => ({ vp: r.vp, up: r.lookUpMin, outBoost: r.outBoost, canopies: r.canopiesOut, back: r.backInSeat, outTank: r.outTank, touchAt: r.touchAt, touchEnds: r.touchEnds }))));
  check("shuttle R3: the tank is seen apart -- its picture and the orbiter's clear of each other, both on the screen, for >= 1 s of the 1-2.5 s after it lets go (chase, and the seat stepped outside)",
    chase.every(r => r.tankApart >= 1) && seat.every(r => r.tankApart >= 1), JSON.stringify(rows.map(r => ({ vp: r.vp, chase: r.chase, apart: r.tankApart, win: r.tankWin }))));
  check("shuttle R5: the burn is seen from the chase -- its flames reach out past the ship's own picture (>= 30% of theirs outside it) for >= 1.5 s of the 3 s burn",
    chase.every(r => r.burnSeen >= 1.5), JSON.stringify(chase.map(r => ({ vp: r.vp, burn: r.burnSeen, n: r.burnN }))));
  check("shuttle R4: the drag chute reads as a parachute pulling the ship -- canopy and ship both on the screen >= 2 s, the canopy over at most 25% of the ship's picture, its lines >= 1 px thick -- portrait and landscape",
    chase.every(r => r.chuteSeen >= 2 && r.chuteCover <= 0.25 && r.rodPx >= 1), JSON.stringify(chase.map(r => ({ vp: r.vp, seen: r.chuteSeen, cover: r.chuteCover, rodPx: r.rodPx }))));
  check("shuttle (pictures): no page errors", errors.length === 0, JSON.stringify(errors.slice(0, 5)));
  await page.close();
}

// the files: the stand-in until the orbiter and the stack land (mid-count, mid-climb), swapped under him with nothing
// invisible; a fetch that fails leaves him the stand-in, flown to orbit; and the car on a fresh page builds no rocket voice
async function shuttleRound2Files({ newPage, check }) {
  const rows = [];
  for (const mode of ["late", "fail"]) {
    const { page, errors } = await shPinSat(newPage, 390, 844);
    const held = {};
    await page.route(/shuttle-(orbiter|stack)\.glb/, async (route) => {
      const k = route.request().url().includes("orbiter") ? "orb" : "stk";
      await new Promise(res => { held[k] = res; });
      if (mode === "fail") await route.abort(); else await route.continue();
    });
    const step = (o) => page.evaluate((o) => {
      const L = window.__lp, S = L.state;
      L.noRender = true;
      const r = o.r || { empty: 0, frames: 0, bangs: 0 };
      const meshes = () => { let n = 0; const m = L.vehicleModel; if (!m || !m.visible) return 0; m.traverse(q => { if (q.isMesh) { let v = true; for (let p = q; p; p = p.parent) if (!p.visible) v = false; if (v) n++; } }); return n; };
      if (o.start) { L.api.setVehicle("shuttle"); spawnAtAirport(shmPadAirport());   /* (v238 r2) as his mission card spawns him */ L.api.skipScreens(); L.api.clearStick(); L.api.setView(true); for (let i = 0; i < 10; i++) L.update(1 / 60); L.api.setThrottle(true); }
      for (let i = 0; i < 60 * 200; i++) {
        if (o.until === "count" && sh.phase === "count" && sh.c.t < 2) break;
        if (o.until === "climb" && sh.phase === "climb" && sh.t > 12) break;
        if (o.until === "orbit" && sh.phase === "orbit" && sh.doors >= 1) break;
        if (sh.phase !== "pad" && sh.phase !== "count") L.api.setThrottle(false);
        const was = S.exploding; L.update(1 / 60); r.frames++;
        if (S.exploding && !was) r.bangs++;
        if (!S.exploding && meshes() === 0) r.empty++;
      }
      r.phase = sh.phase; r.imported = !!(L.vehicleModel && L.vehicleModel.userData.imported);
      r.state = { orb: modelState.shuttleOrbiter, stk: modelState.shuttleStack };
      return r;
    }, o);
    let r = await step({ start: true, until: "count" });
    const atCount = { phase: r.phase, imported: r.imported, state: r.state };
    for (let i = 0; i < 300 && !held.orb; i++) await page.waitForTimeout(100);   // (the request is asked for between frames)
    held.orb && held.orb();
    await page.waitForFunction(() => modelState.shuttleOrbiter !== "loading", null, { timeout: 60000, polling: 200 });
    r = await step({ r, until: "climb" });
    const atClimb = { phase: r.phase, imported: r.imported, state: r.state };
    for (let i = 0; i < 300 && !held.stk; i++) await page.waitForTimeout(100);
    held.stk && held.stk();
    await page.waitForFunction(() => modelState.shuttleStack !== "loading", null, { timeout: 60000, polling: 200 });
    r = await step({ r, until: "orbit" });
    rows.push({ mode, atCount, atClimb, end: { phase: r.phase, imported: r.imported, state: r.state }, empty: r.empty, bangs: r.bangs, frames: r.frames, errors: errors.filter(e => !/Failed to load|net::ERR|shuttle-(orbiter|stack)/.test(e)).slice(0, 3) });
    await page.close();
  }
  console.log("SHUTTLE FILES LATE OR NEVER\n" + rows.map(r => "  " + JSON.stringify(r)).join("\n"));
  const [late, fail] = rows;
  check("shuttle L7: picked before its files land, he flies the stand-in -- the orbiter arriving mid-count and the stack mid-climb are swapped in under him, never a frame with nothing of him drawn, on to orbit with no bang",
    !late.atCount.imported && late.atCount.phase === "count" && late.atClimb.phase === "climb" && !late.atClimb.imported && late.end.imported && late.end.phase === "orbit" && late.empty === 0 && late.bangs === 0 && !late.errors.length,
    JSON.stringify(late));
  check("shuttle L7: a fetch that fails leaves him the stand-in, flown all the way to orbit -- nothing invisible, no bang",
    fail.end.state.orb === "failed" && fail.end.state.stk === "failed" && !fail.end.imported && fail.end.phase === "orbit" && fail.empty === 0 && fail.bangs === 0 && !fail.errors.length, JSON.stringify(fail));

  // L4: picking the car on a fresh page (its audio running) builds no rocket voice -- the shuttle's reset only silences one that exists
  const { page, errors } = await shPinSat(newPage, 390, 844);
  const l4 = await page.evaluate(async () => {
    const L = window.__lp;
    try { unlockAudio(); if (audioCtx && audioCtx.state !== "running") await audioCtx.resume(); } catch (e) {}
    // (the unlock gesture may build the rocket's graph by design -- audio.js startEngine, for iOS: so it is the CALLS
    // that are counted while the car is picked, and the graph's existence before and after)
    // (so the graph is put back to none first -- the state of every page whose first vehicle has no roar -- and must stay none)
    const before = !!rocketNodes; rocketNodes = null;
    const real = window.ensureRocketNodes; let calls = 0;
    window.ensureRocketNodes = function () { calls++; return real.apply(this, arguments); };
    L.api.setVehicle("car"); L.api.spawnAt(0, 0); L.api.skipScreens();
    for (let i = 0; i < 60; i++) L.update(1 / 60);
    window.ensureRocketNodes = real;
    return { audio: audioCtx ? audioCtx.state : null, before, rocketNodes: !!rocketNodes, calls };
  });
  check("shuttle L4: the car picked on a fresh page, its audio running, builds no rocket voice (the shuttle's reset silences only a voice that exists)",
    l4.audio === "running" && l4.calls === 0 && l4.rocketNodes === false, JSON.stringify(l4) + (errors.length ? " " + errors.slice(0, 2) : ""));
  await page.close();
}

// (for a release report: every noisy flight, outside the module -- scripts not run by the harness)
module.exports.shPinSat = shPinSat;
module.exports.shbNoisyFlight = shbNoisyFlight;
module.exports.shbNoisyFlights = shbNoisyFlights;
module.exports.shbNoisyList = shbNoisyList;
module.exports.shbSweepAirports = shbSweepAirports;
module.exports.shbNoisyOk = shbNoisyOk;
module.exports.shbNoisyReport = shbNoisyReport;
module.exports.SHB_NOISY_BOUNDS = SHB_NOISY_BOUNDS;
module.exports.SHB_NOISY_ALL = SHB_NOISY_ALL;
module.exports.shbInputPhrase = shbInputPhrase;
module.exports.shbWitnessOk = shbWitnessOk;
module.exports.shbInstall = shbInstall;
module.exports.shbOnFieldOf = shbOnFieldOf;
// (SPEED) the modules: shuttle_checks is this file's own export; the five others call these
module.exports.shuttleHomeChecks = shuttleHomeChecks;
module.exports.shuttleNoisyChecks = shuttleNoisyChecks;
module.exports.shuttleRound2Checks = shuttleRound2Checks;
module.exports.shuttleRound2Pictures = shuttleRound2Pictures;
module.exports.shuttleRound2Files = shuttleRound2Files;
module.exports.shuttleFieldSweepChecks = shuttleFieldSweepChecks;
module.exports.shuttleRound3Checks = shuttleRound3Checks;
module.exports.shuttleRound4Checks = shuttleRound4Checks;
module.exports.shuttleArrowBrakeChecks = shuttleArrowBrakeChecks;
