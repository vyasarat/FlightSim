"use strict";
// THE SHUTTLE'S MISSIONS' FRAMEWORK (v236; v239: the satellite rebuilt long). What every mission shares, asked of the
// satellite and the dock: the house at any moment and the way home the same with or without a mission; nothing added or
// taken (buttons, solids, streams, tones); the card is the mission; the picker, a bang and a relaunch leave nothing of
// it; nothing accumulates; and (Q-41 m) air traffic never bangs the shuttle.
// (v239) The satellite's own play -- its ten steps by real touches, the four times, the touch law, the ladder, the
// strip, the sight, the count, the arm against the hull -- is shuttle_sat_checks.js. v236's sections on the short
// satellite (M1, MT, M2/A3/M21/M22, M3/M4/A5, R2, R4, M5, M6, M12/M13, M17, the hand when the ship turns) went with it;
// each one's replacement is named in shuttle_sat_checks.js's header and the v239 report's inventory.
const { satSetup } = require("./shuttle_sat_checks.js");
const { fastSkip } = require("./harness_tiers.js");   // (v243) the fast tier leaves M10's hands-off sweep of every act to the nightly

// ---- in the page, once --------------------------------------------------------------------------------------------
function shmInstall() {
  const L = window.__lp;
  L.noRender = true;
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
    // (v239) the mission played to its payoff: the satellite by real touches (shuttle_sat_checks.js's player, a
    // competent child), any other hands-off; the payoffs it made
    complete(maxT) {
      const p0 = L.flags.shmPayoffs || 0;
      if (sh.m && sh.m.key === "satellite") window.__satH.play({ look: 0.5, speed: 10, sel: 0 });
      // (v240, EDITED: the dock rebuilt as an act -- hands-off it runs to its end on the help, its exact sum shmDockHandsOff)
      // (v241, EDITED: and the telescope, its own exact sum shmTelHandsOff; v242, EDITED: and the rescue, shmResHandsOff;
      // v243, EDITED: and the jetpack ride, shmJetHandsOff)
      else H.until(() => (L.flags.shmPayoffs || 0) > p0, maxT || (sh.m && sh.m.key === "dock" ? shmDockHandsOff() + 5 : sh.m && sh.m.key === "telescope" ? shmTelHandsOff() + 5 : sh.m && sh.m.key === "rescue" ? shmResHandsOff(TUNE.shuttle.mission.rescue.choose.pick) + 5 : sh.m && sh.m.key === "jetride" ? shmJetHandsOff() + 5 : 70));
      return (L.flags.shmPayoffs || 0) - p0;
    },
    // what of the mission is drawn: any of its world things, the arm
    drawn() {
      const m = sh.m, U = L.vehicleModel && L.vehicleModel.userData, B = shm.built && shm.built.satellite;
      const vis = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return !!o; };
      return { step: m ? m.step : null, things: B ? B.things.filter(([, o]) => vis(o)).map(([n]) => n) : [], arm: !!(U && U.arm && vis(U.arm)),
               kit: ["mkStrip", "mkLayer"].filter(id => { const e = document.getElementById(id); return e && !e.classList.contains("mkHidden"); }).concat(mk.sightOn ? ["sight"] : []) };
    },
    flags() { const f = L.flags; return { begins: f.shmBegins || 0, grips: f.shmGrips || 0, releases: f.shmReleases || 0, payoffs: f.shmPayoffs || 0, skips: f.shmSkips || 0, homes: f.shuttleHomes || 0, bangs: f.shuttleBangs || 0 }; },
  };
}

module.exports = async function shuttleMissionChecks({ newPage, check, beat }) {
  beat = beat || (() => {});
  const VP4 = [[1024, 768], [1280, 800], [820, 1180]];   // (2026-12-12, the parent: the 390x844 phone cut; he plays on the iPad)
  const resize = async (page, w, h) => { await page.setViewportSize({ width: w, height: h }); await page.evaluate(() => window.dispatchEvent(new Event("resize"))); };
  const { page, errors } = await newPage(1024, 768);
  await page.evaluate(shmInstall); await satSetup(page);
  await page.waitForFunction(() => { window.__lp.api.setVehicle("shuttle"); return modelState.shuttleOrbiter === "ready" && modelState.shuttleStack === "ready"; }, null, { timeout: 90000, polling: 250 }).catch(() => {});
  const landed = await page.evaluate(() => modelState.shuttleOrbiter + "/" + modelState.shuttleStack);

  // each section on its own: one that throws (a mission missing, say) fails by name and the next still runs
  // (for iterating and for red runs, never the harness: SHM_ONLY=M20,R2 runs those sections; SHM_RED='{"shuttle.traffic.aside":0.0167}'
  // sets those TUNE numbers first)
  const ONLY = process.env.SHM_ONLY ? process.env.SHM_ONLY.split(",") : null;
  if (process.env.SHM_RED) await page.evaluate((red) => { for (const [k, v] of Object.entries(JSON.parse(red))) { const ks = k.split("."), last = ks.pop(); ks.reduce((o, x) => o[x], TUNE)[last] = v; } }, process.env.SHM_RED);
  const sec = async (label, fn) => { if (ONLY && !ONLY.some(o => label.split(/[ ,/]+/).includes(o))) return; try { await fn(); } catch (e) { check(`shuttle mission ${label}: the section ran to its checks`, false, String(e && e.stack || e).slice(0, 400)); await page.evaluate(() => { window.__lp.api.clearStick(); shm.off = false; }).catch(() => {}); } };
  // ---- M7, M19. the house at seven moments of the satellite (v239: staged by the harness's door, shmSatStage, each
  // asserted reached) -- home on that frame and the way home frame for frame a flight with no mission's; M8 the buttons
  await sec('M7, M8, M19', async () => {
    await resize(page, 1024, 768);
    // (v239, EDITED: the moments are the long mission's -- the doors half open under his hold, the hand reaching, the
    // satellite held in the lift, the snares opening, the slide back (the model's drawn offset on), the count, the
    // payoff -- each staged and then asserted reached before the press)
    const MOMENTS = [["doors", 1], ["reach", 3], ["lift", 5], ["release", 8], ["back", 9], ["booster", 10], ["payoff", 11]];
    const homeRun = (o) => page.evaluate(async (o) => {
      const L = window.__lp, H = window.__shmH, S = L.state, SH = window.__satH;
      shm.off = !!o.off;
      H.toOrbit({ chase: true });
      if (o.off) H.until(() => sh.ot >= o.ot - 1e-9, 60);
      else {
        const m = sh.m, n = o.n;
        if (n === 1) { SH.tick(3); SH.down(innerWidth / 2, innerHeight / 2); SH.tick(Math.round(60 * 0.5 / TUNE.shuttle.mission.sat.doors.rate)); SH.up(); }   /* (v239 r2: half open at the doors' own rate) */   /* (a few frames into orbit first: a finger already down as the mission begins is ignored till it lifts) */
        else if (n <= 10) { shmSatStage(n, n % 3); SH.tick(30); }
        else { shmSatStage(10, 0); SH.tick(30); }
        if (n === 3) { SH.down(innerWidth / 2, innerHeight / 2); SH.move(innerWidth / 2 + 60, innerHeight / 2 - 60); SH.tick(30); SH.up(); }
        if (n === 5) { const t = SH.targets()[0], a = shmLiftAxis(m); SH.down(t.x, t.y); for (let i = 0; i < 12; i++) { SH.move(t.x + a.ux * 6 * i, t.y + a.uy * 6 * i); SH.tick(); } SH.tick(180); SH.up(); SH.tick(2); }   /* (v239 r3, hold-to-go: it moves only while his finger is down and pulled -- held there 3 s, then let go: it stays part-way) */
        if (n === 8) { const t = SH.targets()[0]; SH.down(t.x, t.y); SH.tick(40); SH.up(); }
        if (n === 9) { SH.down(innerWidth / 2, innerHeight / 2); SH.move(innerWidth / 2 + 80, innerHeight / 2); SH.tick(40); SH.up(); }
        if (n === 10) { const t = SH.targets()[0]; SH.down(t.x, t.y); SH.tick(40); }
        if (n === 11) { const t = SH.targets()[0]; SH.down(t.x, t.y); SH.until(() => m.fired, 12); SH.up(); SH.tick(60); }
      }
      const m = sh.m;
      const reached = o.off ? true : o.n === 1 ? m.step === "doors" && m.doors > 0.2 && m.doors < 1 : o.n === 3 ? m.step === "reach" && !m.snapped : o.n === 5 ? m.step === "lift" && m.held && m.lift > 0.1 && m.lift < 1 :
        o.n === 8 ? m.step === "release" && m.open > 0.05 && m.held : o.n === 9 ? m.step === "back" && (m.lat !== 0 || m.fore !== 0) : o.n === 10 ? m.step === "booster" && m.counting : m.given && m.climbT > 0;
      const ot = sh.ot, h0 = L.flags.shuttleHomes || 0;
      const r = el.skipBtn.getBoundingClientRect();
      shm.off = false;
      return { ot, cx: r.left + r.width / 2, cy: r.top + r.height / 2, h0, step: m ? m.step : null, reached };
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
      window.__satH.up(); L.api.clearStick();   // (his finger off once the house is pressed: the way home hands-off)
      const out = { homes: (L.flags.shuttleHomes || 0) - o.h0, phase0: sh.phase, frames: {}, ends: {}, tones: {}, stepHome: sh.m ? sh.m.step : null, kit0: window.__shmH.drawn().kit };
      const real = window.setTone, seen = {};
      out.mine = [];
      window.setTone = function (name, type, f, g) { if (g > 1e-4) seen[name] = 1; if (/shuttlemission\.js|missionkit\.js/.test(new Error().stack || "")) out.mine.push(name); return real.apply(this, arguments); };
      let prev = sh.phase;
      for (let i = 0; i < 60 * (o.land ? 420 : 30); i++) {
        if (o.plant && i < 2) window.setTone("shmPlanted", "sine", 440, i === 0 ? 0.02 : 0);
        L.update(1 / 60);
        if (out.bodies0 === undefined && shm.camW === 0 && !shmAftView()) out.bodies0 = BODIES.filter(b => !b.dock && b.mesh && !b.mesh.visible).length + (el.skipBtn.hasAttribute("data-calm") ? 10 : 0);
        out.frames[sh.phase] = (out.frames[sh.phase] || 0) + 1;
        if (sh.phase !== prev) { out.ends[prev] = { x: +S.x.toFixed(2), y: +S.y.toFixed(2), z: +S.z.toFixed(2), q: sh.Q.toArray().map(v => +v.toFixed(4)) }; prev = sh.phase; }
        if (!o.land && sh.phase === "glide") break;
        if (o.land && sh.phase === "pad") break;
      }
      window.setTone = real;
      out.tones = Object.keys(seen).sort();
      out.endPhase = sh.phase;
      out.satAtReentry = shm.built.satellite.sats.some(s => s.visible);
      out.bodiesEnd = BODIES.filter(b => !b.dock && b.mesh && !b.mesh.visible).length + (el.skipBtn.hasAttribute("data-calm") ? 10 : 0);
      return out;
    }, o);
    const m7 = [];
    for (const [name, n] of MOMENTS) {
      const at = await homeRun({ name, n });
      await tapHouse(at);
      const tl = await timeline({ h0: at.h0, land: name === "lift" || name === "back", plant: name === "doors" });
      const ref0 = await homeRun({ off: true, ot: at.ot });
      await page.evaluate(() => shHome());
      const ref = await timeline({ h0: ref0.h0, land: name === "lift" || name === "back" });
      const same = ["turn", "burn", "reentry"].every(p => tl.frames[p] === ref.frames[p] && JSON.stringify(tl.ends[p]) === JSON.stringify(ref.ends[p]));
      m7.push({ name, step: at.step, reached: at.reached, homes: tl.homes, phase0: tl.phase0, stepHome: tl.stepHome, kit0: tl.kit0, same, frames: [tl.frames.turn, tl.frames.burn, tl.frames.reentry], refFrames: [ref.frames.turn, ref.frames.burn, ref.frames.reentry],
        landedPad: tl.endPhase, bodies: [tl.bodies0, tl.bodiesEnd], mine: tl.mine, tones: tl.tones, refTones: ref.tones, satAtReentry: tl.satAtReentry });
      beat("M7 " + name);
    }
    console.log("MISSION THE HOUSE AT SEVEN MOMENTS\n" + m7.map(r => "  " + JSON.stringify(r)).join("\n"));
    check("shuttle mission M7 (v239, EDITED to the long satellite's moments): the house by a real tap at seven moments, each asserted reached first (the doors half open, the hand reaching, the satellite half lifted, the snares opening, the ship slid back, the count up, the booster climbing) -- home on that frame (turn), the kit gone that frame, the mission handed back (the Moon and Mars drawn and the house no longer calm from the first frame the mission's camera has let go, and still at the end), and the turn, the burn and re-entry frame for frame the same as a flight with no mission; the two flown on land hands-off on the pad",
      m7.length === 7 && m7.every(r => r.reached && r.homes === 1 && r.phase0 === "turn" && r.kit0.length === 0 && r.same && r.bodies[0] === 0 && r.bodies[1] === 0 && (r.name === "payoff" || r.stepHome === "home")) && m7.filter(r => r.name === "lift" || r.name === "back").every(r => r.landedPad === "pad"),
      JSON.stringify(m7.map(r => ({ n: r.name, reached: r.reached, step: r.step, homes: r.homes, ph: r.phase0, kit: r.kit0, same: r.same, f: r.frames, ref: r.refFrames, pad: r.landedPad, bodies: r.bodies }))));
    check("shuttle mission M19: the mission writes no tone on the way home -- no setTone with shuttlemission.js or missionkit.js on the stack, at any of the seven moments (its sounds are one-shots; the wrapper that listens IS heard to hear one planted tone), and no satellite drawn at the end of the way home",
      m7.every(r => r.mine.length === 0 && !r.satAtReentry) && m7.find(r => r.name === "doors").tones.includes("shmPlanted") && !m7.some(r => r.refTones.includes("shmPlanted")), JSON.stringify(m7.map(r => ({ n: r.name, mine: r.mine, tones: r.tones, ref: r.refTones }))));

    // M8: the buttons at every step, against the orbit with no mission, on four screens; the registry's keys as v235's
    const m8 = [];
    for (const [w, h] of VP4) {
      await resize(page, w, h);
      m8.push(await page.evaluate(([w, h]) => {
        const L = window.__lp, H = window.__shmH, SH = window.__satH;
        const shown = () => Object.keys(BUTTONS).filter(id => el[id] && !el[id].classList.contains("hidden") && getComputedStyle(el[id]).display !== "none").sort().join(",");
        shm.off = true; H.toOrbit({ chase: true }); H.until(() => sh.doors >= 1, 20); L.update(1 / 60);
        const ref = shown(), refDoors = sh.doors; shm.off = false;
        H.toOrbit({ chase: true });
        // (v239, EDITED: the steps are the long mission's, played by real touches; every frame of the play watched)
        const per = {}; let clash = 0, blocked = 0;
        const realUpdate = L.update;
        L.update = function (dt) { realUpdate.call(this, dt); const st = sh.m ? sh.m.step : "none"; per[st] = per[st] || shown(); if (btnSlotClashes().length) clash++; if (btnObstructions().length) blocked++; };
        let r; try { r = SH.play({ look: 0.3, speed: 10, sel: 1 }); } finally { L.update = realUpdate; }
        return { vp: w + "x" + h, ref, refDoors, per, clash, blocked, keys: Object.keys(BUTTONS).length, done: r.fin };
      }, [w, h]));
    }
    const V235_BUTTONS = 42;   // (BUTTONS' keys on HEAD 688e8e7, counted from git show before the first edit)
    check("shuttle mission M8: nothing added, nothing taken -- the buttons drawn at every step of the mission (v239: the long satellite's ten, by real touches) are exactly an orbit's with no mission (the house, the view, the camera, the picker's menu), on four screens, no slot clash, nothing drawn over a control; BUTTONS has v235's keys",
      m8.every(r => r.done && r.refDoors >= 1 && ["doors", "choose", "reach", "capture", "lift", "antennas", "wings", "release", "back", "booster"].every(st => r.per[st]) && Object.values(r.per).every(v => v === r.ref) && r.clash === 0 && r.blocked === 0 && r.keys === V235_BUTTONS), JSON.stringify(m8));
    beat("M7 M8 M19");
  });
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
      H.card("dock"); H.toOrbit({ chase: true, noSpawn: true, draw: true }); H.until(() => sh.m && sh.m.key === "dock" && sh.m.t > 1, 30);   /* (v240, EDITED: v237's "aim" step is gone; the house a second into the new act) */
      shHome();
      H.toOrbit({ chase: true, draw: true });
      out.skipThenNext = { key: sh.m && sh.m.key };
      return out;
    });
    check("shuttle mission M9 (a) (v238, EDITED: the card is the mission): through the card's own path, the satellite's card twice running flies the satellite twice, then the dock's card twice the dock twice, then the satellite -- each card's choice stored (lp.mission), never drawn",
      m9.one.length === 5 && m9.one.every(r => r.ok && r.got === r.key) && m9.remembered === "satellite", JSON.stringify(m9.one));
    check("shuttle mission M9 (b): a mission registered (a harness stub with its picture) gets its own card and its card flies it; removed, the registry, the cards and the pool are as before",
      m9.stubOk && m9.stubCards.join() === "satellite,dock,telescope,rescue,jetride,stub,big" && m9.stub === "stub" && m9.restored.missions.join() === "satellite,dock,telescope,rescue,jetride" && m9.restored.cards.join() === "satellite,dock,telescope,rescue,jetride,big" && m9.restored.pool.join() === "satellite,dock,telescope,rescue,jetride", JSON.stringify(m9))   // (v241, EDITED: the telescope registered -- the expected lists gain it; v242, EDITED: and the rescue; v243, EDITED: and the jetpack ride; v244, EDITED: the cards end with the big flight's, which is no mission and no pool member);
    check("shuttle mission M9 (c): a bang on the climb begins nothing (no mission begun, its stream unmoved); after a mission skipped by the house, the next flight from the pad -- spawned as his card spawns him (round 2), no picker shown -- is his last card's again",
      m9.climbBang.begins === 0 && !m9.climbBang.seedMoved && m9.skipThenNext.key === "dock", JSON.stringify({ climb: m9.climbBang, skip: m9.skipThenNext }));
    beat("M9");

    // (d) the streams, on a fresh page, both GLBs landed first: Math.random (the page's), rnd() and shRnd -- delta 0 across
    // the build and the draw; each counter shown to see one planted draw
    {
      const p2 = await newPage(1024, 768);
      await p2.page.evaluate(shmInstall); await satSetup(p2.page);
      // (the card picked ONCE, then waited for: a poll that picked it again would draw shRnd once per poll)
      await p2.page.evaluate(() => { const L = window.__lp; L.noRender = true; L.api.setVehicle("shuttle"); spawnAtAirport(shmPadAirport());   /* (v238 r2) as his mission card spawns him */ L.api.skipScreens(); });
      await p2.page.waitForFunction(() => modelState.shuttleOrbiter === "ready" && modelState.shuttleStack === "ready", null, { timeout: 90000, polling: 200 }).catch(() => {});
      const d = await p2.page.evaluate(() => {
        const L = window.__lp, H = window.__shmH;
        // every draw on the three streams, counted when the mission's own file is on the stack (wrapped by name: the game
        // calls them by name, and shSeeded hands three.js shRnd by name)
        // (v239, EDITED: the kit's file counted too; and the page played by real touches has its audio running, so a
        // sound's noise -- audio.js's noiseBurst, drawn for every sound in the game -- is counted apart, `noise`, and printed)
        const mine = () => /shuttlemission\.js|missionkit\.js/.test(new Error().stack || "");
        const n = { page: 0, rnd: 0, sh: 0, noise: 0 }, R = Math.random, Rn = window.rnd, Rs = window.shRnd;
        Math.random = function () { const st = new Error().stack || ""; if (/shuttlemission\.js|missionkit\.js/.test(st)) { if (/noiseBurst \(.*audio\.js/.test(st.split("\n")[2] || "")) n.noise++; else n.page++; } return R.apply(this, arguments); };
        window.rnd = function () { if (mine()) n.rnd++; return Rn.apply(this, arguments); };
        window.shRnd = function () { if (mine()) n.sh++; return Rs.apply(this, arguments); };
        // (M9 d, v238 r3) the flight IN HIS STATE -- spawned as his mission card spawns him (origin 1), the satellite chosen
        // -- from the pad through its payoff: the draws counted over this flight alone
        const c0 = Object.assign({}, n);
        H.toOrbit({ chase: true });
        const cardFlight = { key: sh.m && sh.m.key, origin: state.originIdx, dir: state.dirIdx, dest: state.destIdx };
        cardFlight.payoff = H.complete();   // (v239, EDITED: the long satellite played to its payoff by real touches)
        const flight = Object.assign(cardFlight, { page: n.page - c0.page, rnd: n.rnd - c0.rnd, sh: n.sh - c0.sh, soundNoise: n.noise - c0.noise });
        // (M11) the same flight from the same seeds with no mission first (shm.off): where it leaves shSeed and rnd's seed
        // (a page's first flight draws for the world's first-time builds, so a warm-up flight with no mission comes first)
        // (v238 r2) these three flights keep v237's spawn (origin 0, `oldSpawn`): from the card's (origin 1) two flights with
        // NO mission from the same seeds already disagree -- scenery.js streams in near California's airport on the climb
        // and draws rnd (120 draws against 42), so the pair's premise fails without any mission (evidence/v238/r2/diag-m11.txt)
        shm.off = true; H.toOrbit({ chase: true, oldSpawn: true }); shm.off = false;
        const sh0 = shSeed, r0 = seed;
        H.toOrbit({ chase: true, oldSpawn: true });
        const atOrbit = { sh: shSeed, rnd: seed, key: sh.m && sh.m.key, off: null };
        atOrbit.payoff = H.complete();   // (v239, EDITED: played, as above)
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
        // sparks: rnd's counter must see those draws. (v239, EDITED: the long satellite draws nothing as it plays; the
        // dock's sparks, in the same file, are the burst)
        { const keepS = window.shmRnd, sd = shmSeed; window.shmRnd = () => window.rnd(); H.toOrbit({ chase: true, key: "dock" }); shmDockSparks(sh.m); window.shmRnd = keepS; shmSeed = sd; }
        const sees = { page: n.page - s0.page, rnd: n.rnd - s0.rnd, sh: n.sh - s0.sh };
        Math.random = R; window.rnd = Rn; window.shRnd = Rs;
        // (v262, ENGINE-AWARE) the plant below works through an ENGINE INTERNAL: on r128 every mesh the build makes draws
        // four numbers from Math.random (three's uuids), which is how a build off its own stream is SEEN. three.js r187 as
        // built here (cockpit/three187.js) draws nothing from Math.random, so there the plant has nothing to show and the
        // hazard it stands for does not exist: `engineQuiet` excuses the plant's half only, never the flight's zeros.
        return { flight, sees, atOrbit, engineQuiet: !!THREE.__engine, landed: modelState.shuttleOrbiter + "/" + modelState.shuttleStack };
      });
      check("shuttle mission M9 (d): the mission draws nothing from the page's stream, the game's rnd() or the shuttle's shRnd -- over a flight in HIS state (spawned as his card spawns him: origin 1, dir 1, dest 0; v238 r3), from the pad through its payoff, no draw on any of the three with shuttlemission.js on the stack (both GLBs landed first: " + d.landed + "); each counter seen to count the mission's draws when its own stream is taken away",
        d.landed === "ready/ready" && d.flight.key === "satellite" && d.flight.origin === 1 && d.flight.dir === 1 && d.flight.dest === 0 && d.flight.payoff === 1 && d.flight.page === 0 && d.flight.rnd === 0 && d.flight.sh === 0 && (d.sees.page > 0 || d.engineQuiet) && d.sees.rnd > 0 && (d.sees.sh > 0 || d.engineQuiet), JSON.stringify(d));
      // M11: shSeed and rnd's seed at orbit entry where a flight with no mission leaves them, from the same seeds. (Pinned
      // to HEAD's absolute value it passed twice and moved once: what the first pick of the card draws depends on whether
      // the GLBs had landed yet -- HEAD's own value, evidence/v236/m11-v235-seed.txt, is a race; the pair is not.)
      check("shuttle mission M11 (the draw at orbit entry): what the mission draws as orbit begins (v238: no longer which mission -- his card says that) and the build of its arm and satellite leave shSeed and rnd's seed exactly where the same flight with no mission leaves them, from the same seeds (" + JSON.stringify(d.atOrbit) + ") -- the climb before it is the same flight either way",
        d.atOrbit.key === "satellite" && d.atOrbit.sh === d.atOrbit.off.sh && d.atOrbit.rnd === d.atOrbit.off.rnd, JSON.stringify(d.atOrbit));
      await p2.page.close();
    }

  });
  // ---- M10. the three rules: never blocks (no live solid near him, nothing at the tip -- one planted there IS found)
  // ---- M10. the three rules: never blocks (no live solid near him, nothing at the satellite -- one planted there IS found)
  await sec('M10', async () => {
    // (v238, EDITED: A7) the three rules asked of EVERY registered mission, each begun through its card: never blocks
    // (the live solids round him never rise), never takes away (no flag goes backwards, no control he had goes).
    // (v239, EDITED: the satellite played to its payoff by real touches, H.complete)
    // (v243, the fast tier) each act flown hands-off to its payoff is minutes of simulated help per act (four acts of
    // fifteen to twenty-three steps): the fast tier flies the satellite (by real touches) and the newest act, and leaves the
    // others' to the nightly -- each act's own module asks its things never solid and the house at every step per change
    const sweepAll = !fastSkip("shuttle_mission_checks", "M10 every act but the satellite and the newest flown hands-off to its payoff", "each act's own module (DA, TE, RS, JR) checks its things in no solid list, no flag backwards and the house per change");
    const m10all = await page.evaluate((sweepAll) => {
      const L = window.__lp, H = window.__shmH, S = L.state, out = [];
      const live = () => { let n = 0; L.forEachSolid(b => { if (!L.isSolidHidden(b) && Math.hypot(b.x - S.x, b.z - S.z) < 400) n++; }); return n; };
      // the COUNTS only: a flag that reads a state (which hoop, which start, which runway, a time, which step) is not a tally
      const NOT_COUNTS = new Set(["shmSpot", "shmDockStart", "shuttleRunway", "shuttleArriveDz", "shuttleRetryAt", "shuttleMainsAt", "shmStep", "shmChosen"]);
      const flagsNow = () => { const f = {}; for (const k in L.flags) if (typeof L.flags[k] === "number" && !NOT_COUNTS.has(k)) f[k] = L.flags[k]; return f; };
      const btns = () => Object.keys(BUTTONS).filter(id => el[id] && !el[id].classList.contains("hidden") && getComputedStyle(el[id]).display !== "none");
      const keys = Object.keys(SHM_MISSIONS);
      for (const key of keys) {
        if (!sweepAll && key !== "satellite" && key !== keys[keys.length - 1]) continue;
        const ok = H.card(key); const r = H.toOrbit({ chase: true, noSpawn: true, draw: true });
        const n0 = live(), f0 = flagsNow(), b0 = btns(); let nMax = n0, back = new Set(), f = 0;
        const realUpdate = L.update;
        L.update = function (dt) { realUpdate.call(this, dt); if (++f % 15 === 0) { nMax = Math.max(nMax, live()); const fn = flagsNow(); for (const k in f0) if ((fn[k] || 0) < f0[k]) back.add(k); } };
        let payoff; try { payoff = H.complete(); } finally { L.update = realUpdate; }
        const f1 = flagsNow(), b1 = btns();
        for (const k in f0) if ((f1[k] || 0) < f0[k]) back.add(k);
        out.push({ key, ok, got: r.key, n0, nMax, payoff, back: [...back], gone: b0.filter(id => !b1.includes(id)) });
      }
      return out;
    }, sweepAll);
    check("shuttle mission M10 (v238: every registered mission, each begun through its card): never blocks -- no live solid round him rises from orbit to the payoff; never takes away -- no flag goes backwards and no control he had goes",
      m10all.length >= 2 && m10all.every(r => r.ok && r.got === r.key && r.payoff === 1 && r.nMax === r.n0 && r.back.length === 0 && r.gone.length === 0), JSON.stringify(m10all));
    const m10 = await page.evaluate(() => {
      const L = window.__lp, H = window.__shmH, S = L.state, SH = window.__satH;
      H.toOrbit({ chase: true });
      const live = () => { let n = 0; L.forEachSolid(b => { if (!L.isSolidHidden(b) && Math.hypot(b.x - S.x, b.z - S.z) < 400) n++; }); return n; };
      const n0 = live(); let hits = 0, nMax = 0;
      // (v239, EDITED: through a whole play by real touches; the chosen satellite, wherever it is drawn)
      const realUpdate = L.update;
      L.update = function (dt) { realUpdate.call(this, dt); nMax = Math.max(nMax, live()); const o = shm.built.satellite.sats[Math.max(0, sh.m ? sh.m.sel : 0)]; if (o.visible && L.solidQuery(o.position.x, o.position.y, o.position.z, 6, L.SOLID.AIR)) hits++; };
      try { SH.play({ look: 0.3, speed: 10, sel: 2 }); } finally { L.update = realUpdate; }
      // the probe can see: a solid planted where the satellite is, found
      const p = shm.built.satellite.sats[2].position;
      const b = addSolidBox(p.x, p.y - 4, p.z, 4, 4, p.y + 4, null, "building");
      const planted = !!L.solidQuery(p.x, p.y, p.z, 6, L.SOLID.AIR);
      const Ls = solidList(); Ls.splice(Ls.indexOf(b), 1);
      return { n0, nMax, hits, planted, gone: !L.solidQuery(p.x, p.y, p.z, 6, L.SOLID.AIR) };
    });
    check("shuttle mission M10: never blocks -- through the whole mission no live solid near him rises and nothing solid is ever at the satellite (a solid planted at it IS found by the same question)",
      m10.nMax === m10.n0 && m10.hits === 0 && m10.planted && m10.gone, JSON.stringify(m10));
  });
  // ---- M14, M15, M16. (v239, EDITED to the long satellite) another card mid-mission; the payoff's hold; a bang; a
  // relaunch and nothing accumulating; the sounds once a mission. (The picker opened mid-step: shuttle_sat_checks SAT9,
  // SAT12.)
  await sec('M14, M15, M16, A5 sounds', async () => {
    const m14 = await page.evaluate(() => {
      const L = window.__lp, H = window.__shmH, SH = window.__satH, out = {};
      // another card from the lift, the satellite held: nothing of it drawn
      H.toOrbit({ chase: true }); shmSatStage(5, 0); SH.tick(60);
      const before = Object.assign(H.drawn(), { bodiesHidden: BODIES.some(b => !b.dock && !b.mesh.visible) });
      L.api.setVehicle("prop"); L.api.spawnAt(0, 0); L.api.skipScreens();
      for (let i = 0; i < 20; i++) L.update(1 / 60);
      out.bodiesBack = BODIES.every(b => b.dock || b.mesh.visible);
      out.card = { before, after: Object.assign(H.drawn(), { m: !!sh.m, camW: shm.camW, num: el.bigNum.classList.contains("on") }) };
      return out;
    });
    check("shuttle mission M14: another card picked mid-mission (the satellite held in the lift) leaves nothing of the mission drawn -- no satellite, ring, flame or star, no strip, rings or sight (they WERE drawn before), and the Moon and Mars the mission's camera hid are drawn again",
      m14.card.before.bodiesHidden && m14.bodiesBack && m14.card.before.things.length > 0 && m14.card.before.kit.length > 0 && !m14.card.after.m && m14.card.after.things.length === 0 && m14.card.after.kit.length === 0 && m14.card.after.camW === 0 && !m14.card.after.num, JSON.stringify(m14.card));

    // (B-6) the payoff's hold ending: the Moon and Mars back the frame the mission camera has let go; in the seat the
    // mission window holds through the payoff (the picture arriving on the screen), then the cut
    const hold = await page.evaluate(() => {
      const L = window.__lp, H = window.__shmH, SH = window.__satH, out = {};
      const hid = () => BODIES.filter(b => !b.dock && b.mesh && !b.mesh.visible).length;
      for (const chase of [true, false]) {
        H.toOrbit({ chase }); SH.play({ look: 0.3, speed: 10, sel: 0, upTo: 10 }); SH.tick(120);   // (v239 r2: the camera settled on step 10 before his finger goes down -- on the iPad's seat it was still easing and slid the satellite from under it)
        const m = sh.m, t = SH.targets()[0]; SH.down(t.x, t.y); const tF = SH.until(() => m.fired, 12); SH.up();
        const tP = SH.until(() => m.pic > 0.5, 10);
        const r = { during: hid(), picSeen: false, aftDuring: shmAftView(), tF: +tF.toFixed(2), tP: +tP.toFixed(2), vp: innerWidth + "x" + innerHeight, step0: m.step, t };
        // (the picture on the control screen, on the glass, while the mission's view holds)
        const scr = shm.built.satellite.screen; if (scr && scr.visible) { const q = SH.px(scr.getWorldPosition(new THREE.Vector3())); r.picSeen = !q.off && q.x > 0 && q.x < innerWidth && q.y > 0 && q.y < innerHeight; }
        SH.until(() => shm.camW === 0 && !shmAftView(), 20); L.update(1 / 60);
        r.after = hid(); r.fin = m.k.fin;
        out[chase ? "chase" : "seat"] = r;
      }
      return out;
    });
    check("shuttle mission B-6/A-4 (v239, EDITED): the payoff's hold -- the Moon and Mars hidden while it holds and the picture seen arriving on the control screen (in chase and from the seat's mission window), drawn again the frame it lets go at the mission's end",
      ["chase", "seat"].every(k => hold[k].during >= 2 && hold[k].picSeen && hold[k].after === 0 && hold[k].fin) && hold.seat.aftDuring, JSON.stringify(hold));

    const m15 = await page.evaluate(() => {
      const L = window.__lp, H = window.__shmH, SH = window.__satH, S = L.state, out = {};
      H.toOrbit({ chase: true }); shmSatStage(7, 1); SH.tick(60);
      out.before = Object.assign(H.drawn(), { hidden: BODIES.filter(b => !b.dock && b.mesh && !b.mesh.visible).length + (el.skipBtn.hasAttribute("data-calm") ? 10 : 0) });
      shBang(S.x, S.y, S.z);
      let drawn = 0, frames = 0;
      for (let i = 0; i < 60 * 8 && (S.exploding || frames === 0); i++) {
        L.update(1 / 60); frames++;
        if (S.exploding) { const d = H.drawn(); if (d.things.length || d.arm || d.kit.length) { drawn++; if (!out.what) out.what = d; } }
      }
      for (let i = 0; i < 30; i++) L.update(1 / 60);
      out.after = { phase: sh.phase, m: !!sh.m, drawn, frames, hidden: BODIES.filter(b => !b.dock && b.mesh && !b.mesh.visible).length + (el.skipBtn.hasAttribute("data-calm") ? 10 : 0) };
      H.toOrbit({ chase: true, noSpawn: true });
      out.again = { step: sh.m && sh.m.step, payoff: H.complete() };
      return out;
    });
    check("shuttle mission M15 (v239, EDITED: a bang in the wings step, staged: nothing is solid up there): the satellite, the arm and the kit drawn before; nothing of the mission drawn while he is in pieces; back on the pad with none on (B-6: the Moon and Mars, hidden before, drawn again and the house not calm); the next flight starts at step 1 and pays off again",
      m15.before.things.length > 0 && m15.before.arm && m15.before.kit.length > 0 && m15.before.hidden >= 2 && m15.after.hidden === 0 && m15.after.drawn === 0 && m15.after.phase === "pad" && !m15.after.m && m15.again.step === "doors" && m15.again.payoff === 1, JSON.stringify(m15));

    const m16 = await page.evaluate(() => {
      const L = window.__lp, H = window.__shmH, SH = window.__satH, out = { flights: [] };
      const mem = () => {
        L.renderer.render(L.scene, L.camera); const i = L.renderer.info.memory, ids = new Set(), B = shm.built.satellite, arm = L.vehicleModel.userData.arm;
        for (const root of B.things.map(t => t[1]).concat([arm])) root && root.traverse(o => { if (o.geometry) ids.add(o.geometry.uuid); if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(mt => ids.add(mt.uuid)); });
        return { geo: i.geometries, tex: i.textures, kids: L.scene.children.length, mine: [...ids].sort().join(), nMine: ids.size };
      };
      // the mission's sounds, counted with its own file on the stack (the world's apart)
      const calls = { thunk: 0, boing: 0, satBeep: 0, chime: 0, whoosh: 0, ringNote: 0 };
      const wrap = (n) => { const f = window[n]; window[n] = function () { if (/shuttlemission\.js|missionkit\.js/.test(new Error().stack || "")) calls[n]++; return f.apply(this, arguments); }; return () => { window[n] = f; }; };
      const un = Object.keys(calls).map(wrap);
      const sAdd = L.scene.add, aiT0 = carrier.aiT; let mineAdds = 0, counting = false;
      L.scene.add = function (...objs) { if (counting && /shuttlemission\.js|missionkit\.js/.test(new Error().stack || "")) mineAdds++; return sAdd.apply(this, objs); };
      for (let k = 0; k < 3; k++) {
        // a relaunch mid-mission (the satellite held), then a whole one
        H.toOrbit({ chase: true }); shmSatStage(6, 0); SH.tick(30);
        for (const key in calls) calls[key] = 0;
        L.api.spawnAt(0, 0); L.api.skipScreens(); for (let i = 0; i < 5; i++) L.update(1 / 60);
        const relaunch = Object.assign(H.drawn(), { m: !!sh.m, phase: sh.phase, sounds: Object.values(calls).reduce((a, b) => a + b, 0), hidden: BODIES.filter(b => !b.dock && b.mesh && !b.mesh.visible).length + (el.skipBtn.hasAttribute("data-calm") ? 10 : 0) });
        H.toOrbit({ chase: true, noSpawn: true });
        for (const key in calls) calls[key] = 0;
        SH.play({ look: 0.3, speed: 10, sel: 0 });
        const sounds = Object.assign({}, calls);
        L.api.setVehicle("shuttle"); spawnAtAirport(shmPadAirport()); L.api.skipScreens(); for (let i = 0; i < 5; i++) L.update(1 / 60);
        for (const a of carrier.ai) { L.scene.remove(a.g); a.g.traverse(o => { if (o.userData.ownGeo && o.geometry) o.geometry.dispose(); }); }
        carrier.ai.length = 0; carrier.aiT = TUNE.carrier.aiEvery;
        out.flights.push({ relaunch, sounds, mem: mem() });
        counting = true;
      }
      const built = shm.built, before = mineAdds, kids0 = L.scene.children.slice();
      shm.built = null; shmEnsure();
      out.planted = mineAdds - before;
      for (const o of L.scene.children.slice()) if (!kids0.includes(o)) L.scene.remove(o);
      shm.built = built;
      out.mineAdds = before;
      L.scene.add = sAdd; carrier.aiT = aiT0;
      un.forEach(f => f());
      return out;
    });
    const [f1, f2, f3] = m16.flights;
    check("shuttle mission M16 (v239, EDITED: the long satellite): a relaunch mid-mission (the satellite held) leaves no mission on (back on the pad, nothing of it drawn, no sound; B-6: the Moon and Mars drawn, the house not calm); three flights with the card picked again between them -- nothing of the mission accumulates: no scene.add with its files on the stack from the second flight on (the counter IS seen to see the mission's things built once more), the scene's children the same number after each, and every geometry and material of the mission the very same objects each time",
      m16.flights.every(f => !f.relaunch.m && f.relaunch.phase === "pad" && f.relaunch.things.length === 0 && f.relaunch.kit.length === 0 && f.relaunch.sounds === 0 && f.relaunch.hidden === 0) && m16.mineAdds === 0 && m16.planted > 0 && f2.mem.kids === f1.mem.kids && f3.mem.kids === f1.mem.kids && f2.mem.nMine > 10 && m16.flights.every(f => f.mem.mine === f1.mem.mine),
      JSON.stringify(m16.flights.map(f => ({ relaunch: f.relaunch, geo: f.mem.geo, tex: f.mem.tex, kids: f.mem.kids, nMine: f.mem.nMine })).concat([{ mineAdds: m16.mineAdds, planted: m16.planted }])));
    check("shuttle mission A5 (v239, EDITED): the mission's sounds the same in each of three whole plays of the same satellite -- the clank and the clunk (thunk), the boings, the beeps, the chimes, the wings' notes, the whoosh -- each heard, and none carried over a relaunch",
      m16.flights.every(f => JSON.stringify(f.sounds) === JSON.stringify(f1.sounds)) && Object.values(f1.sounds).every(n => n >= 1), JSON.stringify(m16.flights.map(f => f.sounds)));
    beat("M14 M15 M16");
  });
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
module.exports.shmInstall = shmInstall;
