"use strict";
// ---------------------------------------------------------------------------
// DAD MODE (v147) and THE VALLEY. Dad mode is the parent's, behind a code, and
// exempt from the kid rules INSIDE it by the parent's decision; what these checks
// hold it to is that it is shut when it should be, does what it says when it is
// open, and leaves HIS game exactly as it was. Every count is a DELTA.
//
//   a. getting in: a wrong code does not enter and closes the pad; three wrong lock
//      the pad for TUNE.dad.lockout seconds of GAME time (a tap does nothing); then
//      it opens again; the right code opens the menu, FLY enters (kind "dad");
//   b. nothing saved: no localStorage key is written by any of it, lp.vehicle is
//      what it was, and a reload opens his game;
//   c. inside: none of his flight buttons (speed, go, missile, menu, eject) exist,
//      dad's are up without a slot clash or overlap, his crash alarm stays off
//      flying at a wall, the jet's G is limited, its tuning is its own;
//   d. the radar: above 200 ft for more than a moment locks and launches; under it,
//      nothing; a flare decoys the missile and it never reaches him;
//   e. the bombs: through the vent's three metres they count (hatch, then plant),
//      four metres off they do not; damage ends it ("shot down"), the ground ends it
//      ("crashed"), the clock ends it; a whole sortie flown by the pilot succeeds;
//   f. out: exit removes every dad object, element and sound, the bunker stands
//      whole, the solids are as before, his fighter's row is byte-identical and
//      flies exactly as it did; the random stream did not move by a draw;
//   g. his game: zero text with dad mode never entered and after it, the valley is
//      there (floor under walls, snow), clear of the motorway, the railway, both
//      cities and both airports by kilometres; the bunker is solid, a bang and a
//      free reassembly for his plane, and nothing breaks it.
// On v146 there is no dad mode or valley: every check FAILs, none throws.
//
// Alone: node scripts/run_module.js dadmode_checks
// ---------------------------------------------------------------------------
const pilot = require("./dad_autopilot.js");

const { PREFIX: HIDDEN_SWITCH } = require("./harness_hidden.js"), LEFT = require("./dad_leave.js");   // inside dad mode: INFO; what it leaves after EXIT: counted
module.exports = async function dadChecks({ newPage, check, perf }) {
  const J = x => JSON.stringify(x);
  const run = LEFT.run, left = (...a) => LEFT.left(check, ...a), okR = r => !r.err || LEFT.inside(r);
  // (v177) the one check here that times something: the sharded harness runs it ALONE after the
  // shards (perf: "only", on a page of its own) and the rest of the module in a shard (perf: "skip")
  const valleyCost = async (page) => {
    // streaming the valley costs about what streaming anywhere else does: a ground chunk
    // there is built in under 3x the time of one on the plains (alternated, medians)
    const cost = await run(page, () => {
      const cs = window.__lp.TUNE.chunkSize, t = { valley: [], plains: [] };
      const at = { valley: [-6000, -1500], plains: [0, 1500] };
      for (let rep = 0; rep < 8; rep++) for (const k of ["valley", "plains"]) {
        const [x, z] = at[k];
        const t0 = performance.now(); const m = buildChunk(Math.round(x / cs) + rep, Math.round(z / cs)); t[k].push(performance.now() - t0); m.geometry.dispose();
      }
      const med = a => a.slice().sort((p, q) => p - q)[a.length >> 1];
      return { valley: +med(t.valley).toFixed(2), plains: +med(t.plains).toFixed(2) };
    });
    check("dad/valley: a ground chunk in the valley builds in under 3x the time of one on the plains -- flying it does not hitch while it streams",
      !cost.err && cost.valley < cost.plains * 3, J(cost));
  };
  if (perf === "only") { const p = await newPage(1180, 820); await valleyCost(p.page); await p.page.close(); return; }
  const { page, errors } = await newPage(1180, 820);
  await LEFT.install(page, errors);
  await page.evaluate(`(${pilot.toString()})()`);
  await page.evaluate(() => {
    const L = window.__lp;
    L.noRender = true;
    const H = window.__dadH = {};
    H.ls = () => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k); } return o; };
    H.vis = id => { const e = document.getElementById(id); return !!e && !e.classList.contains("hidden") && getComputedStyle(e).display !== "none"; };
    H.text = () => {
      const bad = [];
      const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      while (w.nextNode()) { const n = w.currentNode, p = n.parentElement && n.parentElement.tagName; if (p === "SCRIPT" || p === "STYLE") continue; const t = n.nodeValue.trim(); if (t && !/^[0-9]+$/.test(t)) bad.push(t.slice(0, 30)); }
      return bad;
    };
    // (v215) the star answers once the picker has been up a moment (TUNE.dad.keyCalm, HUD-1): every tap
    // on it here is the parent's, after he has looked -- audit_hud_checks.js times the wait itself
    H.tap = id => { if (id === "dadKey") L.dad.pad.calm = Math.max(L.dad.pad.calm, L.TUNE.dad.keyCalm); const e = document.getElementById(id); e.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true })); e.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, cancelable: true })); };
    H.padKey = k => { const b = document.querySelector('#dadPad .dadPadKey[data-k="' + k + '"]'); if (!b) return false;
      b.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true })); b.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, cancelable: true })); return true; };
    H.code = s => { for (const k of s) if (!H.padKey(k)) return false; return true; };
    H.dadDom = () => document.querySelectorAll("#dadHud,#dadGrey,#dadCanopy,#dadCard,#dadPad,#dadMenu").length;
    H.solids = () => { let n = 0; L.forEachSolid(() => n++); return n; };
    H.press = id => { const e = document.getElementById(id); e.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true })); };
  });

  // ---- g (before anything): his game, untouched by dad mode never entered
  const g0 = await run(page, () => {
    const L = window.__lp, H = window.__dadH, V = L.TUNE.valley;
    const out = { text: H.text(), key: !!document.getElementById("dadKey"), keyWords: [...document.querySelectorAll("#dadKey, #dadKey *")].filter(e => ["aria-label", "title", "alt"].some(a => e.hasAttribute(a))).length };
    out.dadButtonsUp = ["dadBombBtn", "dadFlareBtn", "dadMslBtn", "dadGunBtn", "dadExitBtn", "dadRodUpBtn", "dadRodDnBtn", "dadChamberBtn"].filter(H.vis);
    out.dadObjs = L.dad.objs.length; out.dadDom = H.dadDom();
    // the valley: floor well under its walls all the way, snow-white
    let worst = Infinity;
    for (let x = V.x0 - 300; x > V.xb + V.bowlRim; x -= 400) {
      const z = L.vlCenterZ(x), floor = L.terrainEff(x, z);
      const s = L.vlCenterSlope(x), n = Math.sqrt(1 + s * s);
      const off = V.floorHalf + V.wallRun + 60;
      const wall = Math.min(L.terrainEff(x - off * s / n, z + off / n), L.terrainEff(x + off * s / n, z - off / n));
      worst = Math.min(worst, wall - floor);
    }
    out.wallOverFloor = Math.round(worst);
    // clear of everything else in his world, by the valley's whole box
    const box = { x1: -1650, x0: V.xb - V.westPad - V.rampX - 50, z0: V.zc - V.halfZ * 1.1, z1: V.zc + V.halfZ * 1.1 };
    const d = (x, z) => Math.hypot(Math.max(box.x0 - x, 0, x - box.x1), Math.max(box.z0 - z, 0, z - box.z1));
    let road = Infinity; for (const p of L.highway.pts) road = Math.min(road, d(p.x, p.z));
    let rail = Infinity; for (let z = L.TRAIN_ZMIN; z <= L.TRAIN_ZMAX; z += 50) rail = Math.min(rail, d(L.TRAIN_X, z));
    let city = Infinity; for (const k in L.cities) { const b = L.cities[k].data.bounds; for (const [x, z] of [[b[0], b[1]], [b[2], b[1]], [b[0], b[3]], [b[2], b[3]]]) city = Math.min(city, d(x, z)); }
    let air = Infinity; for (const a of L.AIRPORTS) air = Math.min(air, d(0, a.cz));
    let streets = Infinity; if (L.streets && L.streets.nodes) for (const n of L.streets.nodes) streets = Math.min(streets, d(n.x, n.z));
    out.clear = { road: Math.round(road), rail: Math.round(rail), city: Math.round(city), air: Math.round(air), streets: streets === Infinity ? null : Math.round(streets) };
    out.bunker = !!L.vl.bunker && L.vl.bunker.visible && !!L.vl.solid;
    out.pines = L.vl.pineCount;
    return out;
  });
  check("dad/valley: his game with dad mode never entered -- zero text, the dim key there with no words on it, no dad button up, no dad object or element anywhere",
    !g0.err && g0.text.length === 0 && g0.key && g0.keyWords === 0 && g0.dadButtonsUp.length === 0 && g0.dadObjs === 0 && g0.dadDom === 0, J(g0));
  check("dad/valley: the valley is in his world -- along its whole length the floor lies under both walls (by > 150 m), the bunker stands, pines on its slopes",
    !g0.err && g0.wallOverFloor > 150 && g0.bunker && g0.pines > 400, J({ wall: g0.wallOverFloor, bunker: g0.bunker, pines: g0.pines }));
  check("dad/valley: clear of everything -- the valley's whole box is > 1.5 km from every motorway sample and > 1.5 km from the railway, both cities (and every city street) and both airports",
    !g0.err && g0.clear.road > 1500 && g0.clear.rail > 1500 && g0.clear.city > 1500 && g0.clear.air > 1500 && (g0.clear.streets === null || g0.clear.streets > 1500), J(g0.clear));

  // ---- a. getting in
  const a = await run(page, () => {
    const L = window.__lp, H = window.__dadH, D = L.TUNE.dad, out = window.__dadLv.part = {};
    out.ls0 = H.ls();
    document.getElementById("screenVehicle").classList.remove("hiddenS");
    out.vehicle0 = L.state.vehicleKey;
    const wrong = D.code === "0000" ? "1111" : "0000";
    // a boy who finds the star: digits mashed, then a tap off the pad -- it closes, nothing changes
    H.tap("dadKey"); H.padKey("3"); H.padKey("5");
    const ov = document.getElementById("dadPad");
    ov.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true })); ov.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, cancelable: true }));
    out.outside = { pad: !!document.getElementById("dadPad"), on: L.dadActive(), wrong: L.dad.pad.wrong, picker: !document.getElementById("screenVehicle").classList.contains("hiddenS"), key: L.state.vehicleKey };
    // one wrong: the pad closes, nothing entered
    H.tap("dadKey"); out.padOpened = !!document.getElementById("dadPad");
    out.typed = H.code(wrong);
    out.afterWrong = { pad: !!document.getElementById("dadPad"), menu: !!document.getElementById("dadMenu"), on: L.dadActive() };
    // two more: locked
    H.tap("dadKey"); H.code(wrong); H.tap("dadKey"); H.code(wrong);
    out.locked = L.dad.pad.lockT; out.keyLocked = document.getElementById("dadKey").classList.contains("locked");
    H.tap("dadKey"); out.padWhileLocked = !!document.getElementById("dadPad");
    // the lockout runs on the game's clock: half of it, still locked; all of it, open
    for (let i = 0; i < D.lockout * 60 / 2; i++) L.update(1 / 60);
    H.tap("dadKey"); out.padHalfway = !!document.getElementById("dadPad");
    for (let i = 0; i < D.lockout * 60 / 2 + 30; i++) L.update(1 / 60);
    out.lockAfter = L.dad.pad.lockT;
    H.tap("dadKey"); out.padAfterLock = !!document.getElementById("dadPad");
    // the back key, then the right code
    H.padKey("7"); H.padKey("<"); out.dotsAfterBack = document.querySelectorAll("#dadPad .dadDots span.on").length;
    H.code(D.code);
    out.menu = !!document.getElementById("dadMenu"); if (out.menu) window.__dadLv.stage = "in";   // (the code is in: his game again from the EXIT below)
    out.onAtMenu = L.dadActive();
    out.menuText = (document.getElementById("dadMenu") || {}).textContent || "";
    // EXIT on the menu: back to the picker, not in
    const ex = [...document.querySelectorAll("#dadMenu .dadBtn")].find(b => b.textContent === "EXIT");
    if (ex) window.__dadLv.stage = "out";
    ex.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true })); ex.dispatchEvent(new PointerEvent("pointerup", { bubbles: true }));
    out.afterMenuExit = { menu: !!document.getElementById("dadMenu"), on: L.dadActive(), picker: !document.getElementById("screenVehicle").classList.contains("hiddenS") };
    // in again, and FLY
    H.tap("dadKey"); H.code(D.code);
    const fly = [...document.querySelectorAll("#dadMenu .dadBtn")].find(b => b.textContent === "FLY");
    fly.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true })); fly.dispatchEvent(new PointerEvent("pointerup", { bubbles: true }));
    out.on = L.dadActive(); out.kind = L.vehKind(); out.pickerHidden = document.getElementById("screenVehicle").classList.contains("hiddenS");
    out.agl = +L.dadAgl().toFixed(1);
    return out;
  });
  check("dad/in: a tap off the pad closes it -- digits mashed, then a tap outside: the pad gone, nothing entered, no wrong try counted, his picker and vehicle as they were",
    okR(a) && a.outside && !a.outside.pad && !a.outside.on && a.outside.wrong === 0 && a.outside.picker && a.outside.key === a.vehicle0, J(a.outside || a));
  check("dad/in: a wrong code does not enter -- the pad closes, no menu, dad mode off",
    okR(a) && a.padOpened && a.typed && !a.afterWrong.pad && !a.afterWrong.menu && !a.afterWrong.on, J(a.afterWrong || a));
  check("dad/in: three wrong lock the pad for the lockout -- a tap opens nothing at once or halfway through (game time), and it opens again after",
    okR(a) && a.locked > 0 && a.keyLocked && !a.padWhileLocked && !a.padHalfway && a.lockAfter === 0 && a.padAfterLock, J({ locked: a.locked, keyLocked: a.keyLocked, now: a.padWhileLocked, half: a.padHalfway, after: a.padAfterLock }));
  check("dad/in: the right code opens the menu (its briefing, FLY and EXIT), FLY enters -- low in the valley's mouth, kind 'dad', the picker gone",
    !a.err && a.dotsAfterBack === 0 && a.menu && !a.onAtMenu && /Canyon Strike/.test(a.menuText) &&
    a.on && a.kind === "dad" && a.pickerHidden && a.agl > 5 && a.agl < 30, J({ back: a.dotsAfterBack, menu: a.menu, exit: a.afterMenuExit, on: a.on, kind: a.kind, agl: a.agl }));
  left("dad/out: EXIT on the menu goes back to his picker -- the menu gone, dad mode off", a, !!a.afterMenuExit,
    a.afterMenuExit && !a.afterMenuExit.menu && !a.afterMenuExit.on && a.afterMenuExit.picker, J({ err: a.err, exit: a.afterMenuExit }));

  // ---- c. inside
  const c = await run(page, () => {
    const L = window.__lp, H = window.__dadH, S = L.state, out = {};
    L.update(1 / 60);
    out.his = ["fastBtn", "slowBtn", "speedBtn", "skipBtn", "missileBtn", "menuBtn", "ejectBtn", "gearBtn", "throttleBtn", "vehBtn"].filter(H.vis);
    out.dads = ["dadFlareBtn", "dadMslBtn", "dadGunBtn", "dadExitBtn"].filter(H.vis);
    out.bomb = H.vis("dadBombBtn");   // far from the bunker: not yet
    out.clash = L.btnSlotClashes(); out.obstruct = L.btnObstructions();
    // overlap by elementFromPoint, as the slot check measures it
    const SEL = ".roundBtn, #ejectBtn, #hornBtn, #menuBtn, #throttleBtn, #dadExitBtn";
    const bad = [];
    for (const b of document.querySelectorAll(SEL)) {
      const cs = getComputedStyle(b); if (cs.display === "none" || cs.visibility === "hidden") continue;
      const r = b.getBoundingClientRect(); if (!r.width) continue;
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2), own = hit && hit.closest(SEL);
      if (own && own !== b) bad.push(b.id + " under " + own.id);
    }
    out.overlap = bad;
    out.vpOwn = S.vp !== L.TUNE.vehicles.fighter && S.vp.dadJet === true && S.vehicleKey === "fighter";
    // his alarm, flown at a wall hands-off: never on; dad's PULL UP is
    let alarm = 0, pull = 0;
    for (let i = 0; i < 60 * 5 && !L.dad.m.over; i++) { L.api.clearStick(); L.update(1 / 60); if (document.getElementById("alarm").classList.contains("on")) alarm++; if (L.dad.m.pullUp) pull++; }
    out.alarmFrames = alarm; out.pullFrames = pull; out.crashed = L.dad.m.why; out.over = L.dad.m.over;
    out.flagsAlarms = L.flags.alarms;
    // the control: the same flight with the mute taken off -- his alarm WOULD have come on
    const mute = window.dadAlarmMuted;
    window.dadAlarmMuted = () => false;
    L.dadStart(); let ctrl = 0;
    for (let i = 0; i < 60 * 5 && !L.dad.m.over; i++) { L.api.clearStick(); L.update(1 / 60); if (document.getElementById("alarm").classList.contains("on")) ctrl++; }
    window.dadAlarmMuted = mute;
    out.controlFrames = ctrl;
    return out;
  });
  check("dad/inside: none of his flight buttons exist (speed, go, missile, menu, eject, gear, throttle, picker); flare, missile, gun and exit do, the bomb not yet; no slot clash, overlap or obstruction",
    !c.err && c.his.length === 0 && c.dads.length === 4 && !c.bomb && c.clash.length === 0 && c.overlap.length === 0 && c.obstruct.length === 0, J(c));
  check("dad/inside: his crash alarm is muted -- flown hands-off into the first wall it never comes on (the same flight unmuted turns it on); dad's own PULL UP does; the wall ends the sortie, 'crashed'",
    !c.err && c.alarmFrames === 0 && c.controlFrames > 10 && c.pullFrames > 10 && c.over && c.crashed === "crashed", J({ alarm: c.alarmFrames, control: c.controlFrames, pull: c.pullFrames, why: c.crashed }));
  check("dad/inside: the jet flies its own profile -- state.vp is a dad profile, never his fighter's row",
    !c.err && c.vpOwn, J({ vpOwn: c.vpOwn }));

  // the G limit: a full pull at cruise never goes past gMax, and does reach it
  const gl = await run(page, () => {
    const L = window.__lp, S = L.state;
    L.dadStart();
    S.y = L.terrainEff(S.x, S.z) + 400;
    let gMax = 0;
    for (let i = 0; i < 60 * 3; i++) { L.api.setStick(0, 1); L.update(1 / 60); if (i > 5) gMax = Math.max(gMax, Math.abs(L.dad.m.g)); }
    L.api.clearStick();
    return { gMax: +gMax.toFixed(2), limit: L.TUNE.dad.jet.gMax, grey: +L.dad.m.grey.toFixed(2), greyEl: +getComputedStyle(document.getElementById("dadGrey")).opacity };
  });
  check("dad/inside: a full pull is G-limited -- it reaches the limit and never passes it, and the grey-out comes in while it is held",
    !gl.err && gl.gMax <= gl.limit + 0.15 && gl.gMax > gl.limit - 1 && gl.grey > 0.2 && gl.greyEl > 0.15, J(gl));

  // ---- d. the radar and the flares
  const d = await run(page, () => {
    const L = window.__lp, S = L.state, out = {};
    // low: no lock and no launch in 6 s (flown along the valley by the pilot)
    L.dadStart(); const P = window.__dadPilot; P.phase = "valley"; P.t = 0; P.dropped = 0; P.log = [];
    const s0 = L.dad.m.samsLaunched;
    let lowLock = 0, maxAgl = 0;
    for (let i = 0; i < 60 * 6; i++) { P.step(1 / 60); if (L.dad.m.locked) lowLock++; maxAgl = Math.max(maxAgl, L.dadAgl()); }
    out.low = { launched: L.dad.m.samsLaunched - s0, lockFrames: lowLock, maxFt: Math.round(maxAgl * 3.281), over: L.dad.m.over };
    // high: climb to ~91 m (300 ft) and hold it: a lock, then a launch
    L.dadStart();
    const s1 = L.dad.m.samsLaunched;
    let lockAt = -1, launchAt = -1;
    for (let i = 0; i < 60 * 8 && launchAt < 0; i++) {
      const ax = S.x - 360, az = L.vlCenterZ(ax), want = L.terrainEff(S.x, S.z) + 91.4;
      const dh = Math.atan2(-(ax - S.x), -(az - S.z)) - S.heading;
      const eh = Math.atan2(Math.sin(dh), Math.cos(dh));
      const q = Math.max(-1, Math.min(1, ((want - S.y) * 0.08 - S.pitch * 0.15)));
      L.api.setStick(Math.max(-1, Math.min(1, -eh * 4.5)), Math.sign(q) * Math.pow(Math.abs(q), 1 / 2.6));
      L.update(1 / 60);
      if (lockAt < 0 && L.dad.m.locked) lockAt = i;
      if (L.dad.m.samsLaunched > s1) launchAt = i;
    }
    out.high = { lockAt: +(lockAt / 60).toFixed(2), launchAt: +(launchAt / 60).toFixed(2), launched: L.dad.m.samsLaunched - s1, warn: document.querySelector("#dadHud .dadWarn").textContent };
    // the missile chases; wait until it is in reach, then a flare
    const sam = L.dad.world.sams.find(s => s.alive);
    out.chasing = !!sam && sam.target === "jet";
    const h0 = L.dad.m.health;
    let flared = false, distAtFlare = null;
    for (let i = 0; i < 60 * 12 && sam && sam.alive; i++) {
      const dist = Math.hypot(sam.x - S.x, sam.y - S.y, sam.z - S.z);
      if (!flared && dist < 900) { flared = L.dadFlare(); distAtFlare = Math.round(dist); }
      L.api.clearStick(); L.update(1 / 60);
      if (L.dad.m.over) break;
    }
    out.flare = { flared, distAtFlare, target: sam && sam.target, alive: sam && sam.alive, hitHim: L.dad.m.health < h0 - 40, decoys: L.dad.m.decoys, flaresLeft: L.dad.m.flares };
    return out;
  });
  check("dad/radar: under 200 ft along the valley there is no lock and no launch",
    !d.err && d.low.launched === 0 && d.low.lockFrames === 0 && d.low.maxFt < 200 && !d.low.over, J(d.low || d));
  check("dad/radar: above 200 ft (flown at 300) for more than a moment -- RADAR LOCK, then a missile launched, chasing him",
    !d.err && d.high.lockAt > 0.3 && d.high.launchAt > d.high.lockAt && d.high.launched === 1 && /RADAR LOCK|MISSILE/.test(d.high.warn) && d.chasing, J(d.high || d));
  check("dad/radar: a flare decoys it -- once it is in reach a flare takes it, and it never reaches him",
    !d.err && d.flare.flared && d.flare.target === "flare" && !d.flare.hitHim && d.flare.decoys >= 1, J(d.flare || d));

  // ---- e. the bombs, set up exactly: nose on the vent (or 4 m off it), steady, from 800 m
  // `who`: "alone" -- the AI jets out of it (his own laser); "partner" -- #4 with him, pair 1 out;
  // "lost" -- #4 shot down before the drop (his own laser takes over)
  const bombAt = (off, who) => page.evaluate(([off, who]) => {
    const L = window.__lp, S = L.state, v = L.vl.vent;
    L.dadStart();
    for (const j of L.dad.world.wing) if (j.pair === 1 || who === "alone") { j.alive = false; j.gone = true; j.g.visible = false; }
    if (who === "lost") L.dadWingDown(L.dadWingJet(4));
    const tx = v.x + off, ty = v.y, tz = v.z;
    // 40 degrees down, from the east, 800 m out along the line to the (offset) aim point
    const pitch = -40, h = Math.atan2(1, 0.15);
    const fx = -Math.sin(h) * Math.cos(pitch * Math.PI / 180), fy = Math.sin(pitch * Math.PI / 180), fz = -Math.cos(h) * Math.cos(pitch * Math.PI / 180);
    S.x = tx - fx * 800; S.y = ty - fy * 800; S.z = tz - fz * 800; S.heading = h; S.pitch = pitch; S.bank = 0; S.speed = 150;
    L.dad.m.lastFwd = L.dadFwd(new THREE.Vector3());
    L.api.clearStick();
    for (let i = 0; i < 20; i++) L.update(1 / 60);
    const err0 = L.dad.m.spotErr;
    const can = L.dadBombCan();
    const dropped = [L.dadDropBomb()];
    for (let i = 0; i < 25; i++) L.update(1 / 60);
    dropped.push(L.dadDropBomb());
    // hold the nose until 500 m off, then a hard pull: the spot holds while they fall
    for (let i = 0; i < 60 * 10 && L.dad.world.bombs.length; i++) {
      const pull = Math.hypot(S.x - v.x, S.y - v.y, S.z - v.z) < 500;
      if (pull) L.api.setStick(0, 1); else L.api.clearStick();
      L.update(1 / 60);
    }
    L.api.clearStick();
    const m = L.dad.m;
    return { err0: +err0.toFixed(2), can, dropped, hits: m.hits, hatch: m.hatch, plant: m.plant, used: m.bombsUsed, last: m.lastBomb, bunker: L.vl.bunker.visible, over: m.over, why: m.why,
             laserBy: m.laserBy, hatchBy: m.hatchBy, partner: !!L.dadPartner() };
  }, [off, who || "alone"]).catch(e => ({ err: String(e.message).slice(0, 300) }));
  const on = await bombAt(0);
  check("dad/bombs: through the vent's three metres they count -- nose on it, two dropped, the first blows the hatch and the second the plant (the bunker gone)",
    !on.err && on.can && on.dropped.every(Boolean) && on.err0 < 1 && on.hits === 2 && on.hatch && on.plant && !on.bunker, J(on));
  const off = await bombAt(4);
  check("dad/bombs: four metres off the vent they do not -- two dropped, no hit, the hatch shut and the plant standing",
    !off.err && off.dropped.every(Boolean) && off.err0 > 3 && off.hits === 0 && !off.hatch && !off.plant && off.bunker && off.last && !off.last.onVent, J(off));
  // v153: pair 2 -- #4 lases for him: his nose 40 m off the vent, and the bombs still go through it on #4's laser
  const buddy = await bombAt(40, "partner");
  check("dad/v153: my partner's laser guides my bomb -- nose 40 m off the vent, #4 lasing: LASER LOCK from #4, both bombs through the vent (hatch, then plant)",
    !buddy.err && buddy.partner && buddy.laserBy === "partner" && buddy.dropped.every(Boolean) && buddy.hits === 2 && buddy.hatch && buddy.plant && buddy.hatchBy === "you", J(buddy));
  const lostOff = await bombAt(40, "lost"), lostOn = await bombAt(0, "lost");
  check("dad/v153: with my partner lost, my own laser takes over -- #4 shot down: the laser is his own, 40 m off the vent misses, on the vent both go through",
    !lostOff.err && !lostOn.err && !lostOff.partner && lostOff.laserBy === "own" && lostOff.hits === 0 && !lostOff.hatch
      && lostOn.laserBy === "own" && lostOn.hits === 2 && lostOn.plant, J({ lostOff, lostOn }));

  // damage ends it: high over the valley with no flares, the guns and the missiles have him
  const dmg = await run(page, () => {
    const L = window.__lp, S = L.state;
    L.dadStart();
    let minH = 100;
    for (let i = 0; i < 60 * 90 && !L.dad.m.over; i++) {
      const ax = S.x - 400, az = L.vlCenterZ(ax), want = L.terrainEff(S.x, S.z) + 140;
      const dh = Math.atan2(-(ax - S.x), -(az - S.z)) - S.heading, eh = Math.atan2(Math.sin(dh), Math.cos(dh));
      const q = Math.max(-1, Math.min(1, ((want - S.y) * 0.06 - S.pitch * 0.15)));
      L.api.setStick(Math.max(-1, Math.min(1, -eh * 4.5)), Math.sign(q) * Math.pow(Math.abs(q), 1 / 2.6));
      L.update(1 / 60); minH = Math.min(minH, L.dad.m.health);
    }
    L.api.clearStick();
    const m = L.dad.m;
    for (let i = 0; i < 60 * 4; i++) L.update(1 / 60);
    return { over: m.over, result: m.result, why: m.why, health: m.health, sams: m.samsLaunched, gunHits: m.gunHits, exploding: S.exploding, card: !!document.getElementById("dadCard"),
             cardText: (document.getElementById("dadCard") || {}).textContent || "" };
  });
  check("dad/damage: flown exposed with no flares, the damage ends it -- 'shot down', the jet in pieces, the failure card with RETRY and EXIT",
    !dmg.err && dmg.over && dmg.result === "fail" && dmg.why === "shot down" && dmg.health === 0 && dmg.exploding && dmg.card && /Mission failed/.test(dmg.cardText) && /RETRY/.test(dmg.cardText) && /EXIT/.test(dmg.cardText), J(dmg));
  // v149: under the radar's ceiling (200 ft) he is HIDDEN -- the guns fire round him and never
  // hit; at 300 ft the same guns do. The HUD says which. And 40 ft over the floor is flyable:
  // dad's jet crashes only when it touches. The same valley, flown three ways by one hand.
  const hid = await run(page, () => {
    const L = window.__lp, S = L.state, W = L.dad.world, m = () => L.dad.m;
    const cue = () => { const e = document.querySelector("#dadHud .dadExpo"); return e ? (e.textContent + (e.classList.contains("exposed") ? "*" : "")) : null; };
    const ceilFt = L.TUNE.dad.radar.agl * 3.281;
    // hold `ft` over the ground along the valley's centreline for `secs`, flares kept up so no
    // SAM gets in (the guns alone); the higher of the ground under him and ahead, so he clears it
    const fly = (ft, secs) => {
      L.dadStart();
      const want = ft / 3.281;
      const out = { ft, frames: 0, sightedFrames: 0, overCeil: 0, maxFt: 0, minFt: 1e9, cues: {}, x0: Math.round(S.x), aiOverCeil: 0, aiMaxFt: 0 };
      for (let i = 0; i < 60 * secs && !m().over; i++) {
        const ax = S.x - 300, az = L.vlCenterZ(ax), wy = Math.max(L.terrainEff(ax, az), L.terrainEff(S.x, S.z)) + want;
        const dh = Math.atan2(-(ax - S.x), -(az - S.z)) - S.heading, eh = Math.atan2(Math.sin(dh), Math.cos(dh));
        const q = Math.max(-1, Math.min(1, ((wy - S.y) * 0.1 - S.pitch * 0.2)));
        L.api.setStick(Math.max(-1, Math.min(1, -eh * 4.5)), Math.sign(q) * Math.pow(Math.abs(q), 1 / 2.6));
        m().flares = 8;
        if (W.sams.some(s => s.alive && s.target === "jet")) L.dadFlare();
        L.update(1 / 60);
        out.frames++;
        const a = L.dadAgl() * 3.281;
        if (i > 120) { out.maxFt = Math.max(out.maxFt, a); out.minFt = Math.min(out.minFt, a); if (a > ceilFt) out.overCeil++; }
        if (W.guns.some(g => g.alive && g.fireT > 0 && g.blind === false)) out.sightedFrames++;
        const c = cue(); out.cues[c] = (out.cues[c] || 0) + 1;
        // in formation (pair 1's own attack at the bowl goes high on purpose)
        if (i > 120) for (const j of W.wing) if (j.alive && !(j.pair === 1 && /pop|dive|off/.test(m().p1.phase))) { const ja = (j.y - L.terrainEff(j.x, j.z)) * 3.281; out.aiMaxFt = Math.max(out.aiMaxFt, Math.round(ja)); if (ja > ceilFt) out.aiOverCeil++; }
      }
      L.api.clearStick();
      const M = m();
      return Object.assign(out, { secs: +(out.frames / 60).toFixed(1), x1: Math.round(S.x), health: M.health, damage: M.damageTaken, gunHits: M.gunHits, flakHits: M.flakHits,
        flak: M.flak, near: M.nearMisses, over: M.over, why: M.why, maxFt: Math.round(out.maxFt), minFt: Math.round(out.minFt),
        aiDamage: W.wing.reduce((a, j) => a + (100 - j.health), 0), aiAlive: W.wing.filter(j => j.alive).length });
    };
    const lo = fly(150, 48), hi = fly(300, 48), skim = fly(40, 48);
    // and the control: the same jet put on the snow does crash
    L.dadStart(); S.y = Math.max(L.terrainEff(S.x, S.z), L.TUNE.waterLevel) + L.TUNE.dad.jet.touchAgl * 0.5; L.update(1 / 60);
    const touch = { over: m().over, why: m().why };
    return { ceilFt: Math.round(ceilFt), lo, hi, skim, touch, touchAgl: L.TUNE.dad.jet.touchAgl, hisClearance: L.TUNE.terrainClearance };
  });
  check("dad/damage: hidden at 150 ft -- the valley flown under the 200 ft ceiling takes no damage at all (no gun or flak hit) while the guns have him in sight, fire and burst flak round him; the HUD reads HIDDEN",
    !hid.err && hid.ceilFt === 200 && hid.lo.secs > 40 && !hid.lo.over && hid.lo.maxFt < 200 && hid.lo.minFt > 100 && hid.lo.overCeil === 0 && hid.lo.damage === 0 && hid.lo.health === 100
      && hid.lo.gunHits === 0 && hid.lo.flakHits === 0 && hid.lo.sightedFrames > 120 && hid.lo.flak > 20 && hid.lo.near > 0
      && !hid.lo.cues["EXPOSED*"] && hid.lo.cues["HIDDEN"] > hid.lo.frames * 0.95, J(hid.err ? hid : { ceilFt: hid.ceilFt, lo: hid.lo }));
  check("dad/damage: exposed at 300 ft -- the same valley flown over the ceiling (SAMs decoyed, the guns alone) takes real damage from the guns; the HUD reads EXPOSED",
    !hid.err && hid.hi.secs > 15 && hid.hi.overCeil > (hid.hi.frames - 120) * 0.9 && hid.hi.gunHits + hid.hi.flakHits >= 3 && hid.hi.damage >= 15
      && hid.hi.cues["EXPOSED*"] > hid.hi.frames * 0.8, J(hid.hi || hid));
  check("dad/v153: the AI jets fly at my height and take no damage under the ceiling -- at 150 ft all three hold under 200 ft and come through untouched; at 300 ft they are over it with me and the guns hit them",
    !hid.err && hid.lo.aiDamage === 0 && hid.lo.aiAlive === 3 && hid.lo.aiOverCeil === 0 && hid.lo.aiMaxFt > 100 && hid.hi.aiOverCeil > 1000 && hid.hi.aiDamage > 0,
    J(hid.err ? hid : { lo: { aiDamage: hid.lo.aiDamage, aiAlive: hid.lo.aiAlive, aiOverCeil: hid.lo.aiOverCeil, aiMaxFt: hid.lo.aiMaxFt }, hi: { aiDamage: hid.hi.aiDamage, aiAlive: hid.hi.aiAlive, aiOverCeil: hid.hi.aiOverCeil } }));
  // one shot down: it trails smoke and fire, goes into the snow, and the sortie goes on
  const shot = await run(page, () => {
    const L = window.__lp, P = window.__dadPilot, W = L.dad.world;
    L.dadStart(); P.phase = "valley"; P.t = 0; P.dropped = 0; P.log = []; P.lastDropT = -9; P.highAt = 0;
    for (let i = 0; i < 60 * 3; i++) P.step(1 / 60);
    const j = L.dadWingJet(2), y0 = j.y;
    L.dadWingHit(j, 100);
    let smoke = 0, minY = y0;
    for (let i = 0; i < 60 * 16 && !j.gone; i++) { const live0 = W.smoke.live || 0; P.step(1 / 60); minY = Math.min(minY, j.y); if (j.down && !j.gone) smoke++; }
    for (let i = 0; i < 60 * 3; i++) P.step(1 / 60);
    const m = L.dad.m;
    return { down: j.down, gone: j.gone, alive: j.alive, fell: Math.round(y0 - minY), smokeFrames: smoke, over: m.over, home: L.dadJetsHome(), msg: m.msg, lost: m.wingLost };
  });
  check("dad/v153: an AI jet shot down trails smoke and goes into the snow, and the sortie goes on -- three of four left to come home",
    !shot.err && shot.down && shot.gone && !shot.alive && shot.smokeFrames > 30 && !shot.over && shot.home === 3 && shot.lost === 1, J(shot));
  check("dad/crash: 40 ft over the floor does not crash -- the valley flown at 40 ft stays whole the whole way; dad's jet crashes only when it touches (touchAgl, its own number; his game's terrainClearance untouched), and set on the snow it does",
    !hid.err && hid.skim.secs > 40 && !hid.skim.over && hid.skim.minFt > 20 && hid.skim.maxFt < 70 && hid.touchAgl <= 1.5 && hid.hisClearance === 8 && hid.touch.over && hid.touch.why === "crashed",
    J(hid.err ? hid : { skim: hid.skim, touch: hid.touch, touchAgl: hid.touchAgl, hisClearance: hid.hisClearance }));
  // v151: the cannon. Held from a fixed vantage (the jet put back each frame, nose on the
  // aim point), so what is measured is the cannon alone: seconds of fire to a kill.
  const can = await run(page, () => {
    const L = window.__lp, S = L.state, W = L.dad.world, m = () => L.dad.m, C = L.TUNE.dad.cannon;
    const hold = (P, aim, secs, until) => {
      const dx = aim.x - P.x, dy = aim.y - P.y, dz = aim.z - P.z, d = Math.hypot(dx, dy, dz);
      const h = Math.atan2(-dx, -dz), p = Math.asin(dy / d) * 180 / Math.PI;
      const out = { frames: 0, at: null, kinds: {} };
      m().gunHeld = true;
      for (let i = 0; i < 60 * secs; i++) {
        S.x = P.x; S.y = P.y; S.z = P.z; S.heading = h; S.pitch = p; S.bank = 0; S.speed = 150; m().lastFwd = null;
        m().flares = 8; if (W.sams.some(q => q.alive && q.target === "jet")) L.dadFlare();   // no SAM gets in: the cannon alone
        L.api.clearStick(); L.update(1 / 60); out.frames++;
        const k = m().cannonHit; out.kinds[k] = (out.kinds[k] || 0) + 1;
        if (out.at === null && until && until()) out.at = +((i + 1) / 60).toFixed(2);
      }
      m().gunHeld = false; L.update(1 / 60);
      return out;
    };
    // a vantage on a target: 600 m back along the valley toward the mouth, up a little, in sight of it
    const vantage = (o) => {
      for (const back of [600, 500, 700, 400]) for (const up of [80, 140, 40, 220]) for (const side of [0, -1, 1]) {
        const x = o.x + back, z = L.vlCenterZ(x) * (side === 0 ? 1 : 0) + (side === 0 ? 0 : o.z + side * 120);
        const P = { x, y: Math.max(o.y + up, L.terrainEff(x, z) + 40), z };
        if (Math.hypot(P.x - o.x, P.y - o.y, P.z - o.z) < C.range * 0.85 && window.dadLos(o.x, o.y, o.z, P.x, P.y, P.z)) return P;
      }
      return null;
    };
    const out = {};
    // 1. a held burst on a gun destroys it, in about a second
    L.dadStart();
    const gun = W.guns.map(g => ({ g, P: vantage(g) })).find(c => c.P);
    if (gun) {
      const h = hold(gun.P, gun.g, 3, () => !gun.g.alive);
      out.gun = { at: h.at, alive: gun.g.alive, kinds: h.kinds, killed: m().gunsKilled, rounds: m().cannonRounds, ruin: gun.g.ruin.visible, msg: m().msg };
    }
    // 2. a SAM site takes longer
    L.dadStart();
    const site = W.sites.map(s => ({ s, P: vantage(s) })).find(c => c.P);
    if (site) {
      const h = hold(site.P, site.s, 6, () => !site.s.alive);
      out.site = { at: h.at, alive: site.s.alive, kinds: h.kinds, ruin: site.s.ruin.visible };
    }
    // 3. at nothing: the open sky, then the snow of the valley floor far from every gun and site
    L.dadStart();
    const x0 = S.x - 300, P0 = { x: x0, y: L.terrainEff(x0, L.vlCenterZ(x0)) + 400, z: L.vlCenterZ(x0) };
    const sky = hold(P0, { x: P0.x - 1000, y: P0.y + 400, z: P0.z }, 4);
    const fx = P0.x - 500, floor = { x: fx, y: L.terrainEff(fx, L.vlCenterZ(fx)), z: L.vlCenterZ(fx) };
    const clearOfAll = W.guns.concat(W.sites).every(o => Math.hypot(o.x - floor.x, o.z - floor.z) > 60);
    const snow = hold({ x: P0.x, y: floor.y + 250, z: P0.z }, floor, 4);
    out.nothing = { sky: sky.kinds, snow: snow.kinds, clearOfAll, rounds: m().cannonRounds, onT: +m().cannonOnT.toFixed(2), killed: m().gunsKilled,
      allUp: W.guns.every(g => g.alive) && W.sites.every(s => s.alive) };
    // 4. the bunker: five seconds of fire on it, and nothing happens to it but sparks
    L.dadStart();
    const v = L.vl.vent;
    const bP = { x: v.x + 450, y: v.y + 260, z: v.z + 60 };
    const b = hold(bP, { x: v.x, y: v.y - 1, z: v.z }, 5);
    out.bunker = { kinds: b.kinds, hits: m().hits, hatch: m().hatch, plant: m().plant, visible: L.vl.bunker.visible, vent: L.vl.ventGroup.visible, over: m().over, why: m().why };
    out.hud = document.querySelector("#dadHud .dadWeap").textContent;
    out.missiles = m().missiles;
    return out;
  });
  check("dad/cannon: a held burst on a ridge gun destroys it in about a second (" + "rounds on it all the way)",
    !can.err && can.gun && !can.gun.alive && can.gun.ruin && can.gun.at >= 0.9 && can.gun.at <= 1.3 && can.gun.killed === 1 && can.gun.kinds.gun >= 50, J(can.gun || can));
  check("dad/cannon: a SAM site takes longer -- held on it, it goes, after more than twice a gun's time",
    !can.err && can.site && !can.site.alive && can.site.ruin && can.site.at > 2 * (can.gun ? can.gun.at : 1) && can.site.at <= 3.2, J(can.site || can));
  check("dad/cannon: firing at nothing destroys nothing -- four seconds at the open sky, four at bare snow far from every gun and site: every gun and site still up",
    !can.err && can.nothing.clearOfAll && can.nothing.rounds > 300 && can.nothing.onT === 0 && can.nothing.killed === 0 && can.nothing.allUp
      && !can.nothing.sky.gun && !can.nothing.sky.site && can.nothing.snow.ground > 200, J(can.nothing || can));
  check("dad/cannon: the cannon cannot hurt the bunker -- five seconds of fire on it spark off it; no hit counted, the hatch shut, the plant standing, the bunker whole",
    !can.err && can.bunker.kinds.bunker > 200 && can.bunker.hits === 0 && !can.bunker.hatch && !can.bunker.plant && can.bunker.visible && can.bunker.vent && !can.bunker.over, J(can.bunker || can));
  check("dad/cannon: the HUD reads GUN \u221e beside bombs, flares and missiles, and he has six missiles",
    !can.err && /^GUN \u221e\s+BOMB \d+\s+FLR \d+\s+MSL 6$/.test(can.hud) && can.missiles === 6, J({ hud: can.hud, missiles: can.missiles }));
  // the button itself: pressed it fires and shows it, lifted it stops; and the seeker keeps
  // the missiles for the SAM sites and the radar
  const btn = await run(page, () => {
    const L = window.__lp, S = L.state, W = L.dad.world, m = () => L.dad.m;
    L.dadStart(); S.y = L.terrainEff(S.x, S.z) + 300; L.update(1 / 60);
    const b = document.getElementById("dadGunBtn"), out = {};
    b.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true, pointerId: 7 }));
    const r0 = m().cannonRounds;
    for (let i = 0; i < 30; i++) L.update(1 / 60);
    out.down = { firing: m().cannonFiring, rounds: m().cannonRounds - r0, shown: b.classList.contains("firing") };
    window.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 7 }));
    const r1 = m().cannonRounds;
    for (let i = 0; i < 30; i++) L.update(1 / 60);
    out.up = { firing: m().cannonFiring, rounds: m().cannonRounds - r1, shown: b.classList.contains("firing") };
    // the seeker: a gun close on the nose and a SAM site farther on it -- the site; the radar
    // the same; a gun alone -- the gun
    const f = L.dadFwd(new THREE.Vector3()), at = d => ({ x: S.x + f.x * d, y: S.y + f.y * d, z: S.z + f.z * d });
    const g = W.guns[0], st = W.sites[0], R = W.radar, keep = [g, st, R].map(o => ({ o, x: o.x, y: o.y, z: o.z }));
    try {
      Object.assign(g, at(300)); Object.assign(st, at(900));
      R.alive = false;
      out.siteOverGun = window.dadAimTarget() === st;
      st.alive = false; R.alive = true; Object.assign(R, at(1200));
      out.radarOverGun = window.dadAimTarget() === R;
      R.alive = false;
      out.gunAlone = window.dadAimTarget() === g;
    } finally { for (const k of keep) Object.assign(k.o, { x: k.x, y: k.y, z: k.z }); L.dadStart(); }
    return out;
  });
  check("dad/cannon: the GUN button held fires (and glows while it does); lifted, it stops",
    !btn.err && btn.down.firing && btn.down.rounds > 15 && btn.down.shown && !btn.up.firing && btn.up.rounds === 0 && !btn.up.shown, J(btn));
  check("dad/missiles: kept for the SAM sites and the radar -- with a gun nearer on the nose the seeker takes the site, or the radar; a gun only when nothing else is in its cone",
    !btn.err && btn.siteOverGun && btn.radarOverGun && btn.gunAlone, J(btn));
  // v152: the attack's cues, read off the screen through a whole sortie flown by the pilot:
  // from the marker's range in, the target is always marked (its diamond, or the edge arrow);
  // ARMED with the bomb button pulsing, LASER LOCK on the box, RELEASE before the first bomb,
  // the seconds to impact while one falls (the box still on the vent), PULL UP after
  const cue = await run(page, () => {
    const L = window.__lp, P = window.__dadPilot, S = L.state, W = L.dad.world, A = L.TUNE.dad.attack, vt = L.vl.vent;
    L.dadStart(); P.phase = "valley"; P.t = 0; P.dropped = 0; P.log = []; P.lastDropT = -9; P.highAt = 0;
    // v153: the AI jets out of it (#4 lost, pair 1 lost), so the laser is his own and both hits his --
    // NO LOCK and LASER LOCK both his to make
    for (const n of [1, 2, 4]) L.dadWingDown(L.dadWingJet(n));
    const q = sel => document.querySelector("#dadHud " + sel), shown = e => !!e && getComputedStyle(e).display !== "none";
    const out = { inRange: 0, marked: 0, diamond: 0, arrow: 0, unmarked: [], armed: 0, armedPulse: 0, lock: 0, noLock: 0, release: 0, releaseBeforeDrop: false,
                  pull: 0, tti: 0, ttiFirst: null, falling: 0, ventOnScreen: 0, boxWhileFalling: 0, hints: {}, armedEarly: 0, armedLate: 0 };
    let dropped = 0;
    for (let i = 0; i < 60 * 80 && !L.dad.m.over; i++) {
      P.step(1 / 60);
      const m = L.dad.m;
      if (m.plant || m.over) break;
      const range = Math.hypot(S.x - vt.x, S.z - vt.z);
      if (range < A.markR - 40) {   // a frame's travel inside: the HUD drew it a step before this position
        out.inRange++;
        const d = shown(q(".dadTgt")), a = shown(q(".dadTgtArrow")), bx = shown(q(".dadBox")) && / km/.test(q(".dadBoxErr").textContent);
        if (d || a || bx) out.marked++; else if (out.unmarked.length < 5) out.unmarked.push(+P.t.toFixed(2));
        if (d) out.diamond++;
        if (a) {
          out.arrow++;
          // the arrow points at the bunker: its angle against the bunker's direction in the camera's own right/down
          const v = new THREE.Vector3(vt.x, vt.y + 3, vt.z).applyMatrix4(L.camera.matrixWorldInverse), want = Math.atan2(-v.y, v.x);
          const ang = L.dad.m.cues.mark.ang, err = Math.abs(Math.atan2(Math.sin(ang - want), Math.cos(ang - want)));
          out.arrowErrMax = Math.max(out.arrowErrMax || 0, +err.toFixed(3));
        }
      }
      const r3 = Math.hypot(S.x - vt.x, S.z - vt.z);
      if (r3 > 3060 && r3 < 3300 && shown(q(".dadArmed"))) out.armedEarly++;
      if (r3 < 2940 && r3 > 2700 && L.dadAgl() > 60 && !shown(q(".dadArmed"))) out.armedLate++;
      if (shown(q(".dadArmed")) && /ARMED/.test(q(".dadArmed").textContent)) { out.armed++; if (document.getElementById("dadBombBtn").classList.contains("armed")) out.armedPulse++; }
      const box = q(".dadBox"), lockTxt = shown(box) ? q(".dadBoxLock").textContent : "";
      if (/^LASER LOCK/.test(lockTxt)) out.lock++; if (lockTxt === "NO LOCK") out.noLock++;
      const c = q(".dadCue"), ct = shown(c) ? c.textContent : "";
      if (ct === "RELEASE") { out.release++; if (P.dropped === 0) out.releaseBeforeDrop = true; }
      else if (/PULL UP/.test(ct)) out.pull++;
      else if (ct) out.hints[ct.replace(/[\d.]+ km/, "N km")] = (out.hints[ct.replace(/[\d.]+ km/, "N km")] || 0) + 1;
      if (W.bombs.some(b => !b.by)) {
        out.falling++;
        // the box stays on the vent wherever the vent is on the screen (in the pull it goes under the nose)
        const v = new THREE.Vector3(vt.x, vt.y + 3, vt.z).project(L.camera);
        const px = (v.x + 1) / 2 * innerWidth, py = (1 - v.y) / 2 * innerHeight;   // the HUD's own field: clear of the edges and the bottom band
        if (v.z < 1 && px > 82 && px < innerWidth - 82 && py > 82 && py < innerHeight - 172) { out.ventOnScreen++; if (shown(box)) out.boxWhileFalling++; }
        const t = shown(q(".dadTti")) ? q(".dadTti").textContent : "";
        if (/^IMPACT [\d.]+ s$/.test(t)) { out.tti++; if (out.ttiFirst === null) out.ttiFirst = t; }
      }
    }
    out.hits = L.dad.m.hits; out.plant = L.dad.m.plant; out.drops = P.log;
    return out;
  });
  check("dad/v152: the target is marked all the way in -- from " + "4 km every frame shows its diamond (the designator box once it is up) or, off the screen, the edge arrow pointing at it (inside 9 degrees), each with its distance",
    !cue.err && cue.inRange > 300 && cue.marked === cue.inRange && cue.diamond > 60 && cue.arrow > 30 && cue.arrowErrMax < 0.15, J(cue));
  check("dad/v152: inside 3 km ARMED shows and the bomb button pulses (not at 3.1 km, always by 2.9); on the vent the box reads LASER LOCK (amber NO LOCK off it)",
    !cue.err && cue.armed > 60 && cue.armedPulse === cue.armed && cue.armedEarly === 0 && cue.armedLate === 0 && cue.lock > 20 && cue.noLock > 0, J(cue));
  check("dad/v152: RELEASE shows in the dive before the first bomb; once a bomb is away its seconds to impact count down with the box on the vent; PULL UP after",
    !cue.err && cue.releaseBeforeDrop && cue.release > 3 && cue.falling > 30 && cue.tti === cue.falling && cue.ventOnScreen > 20 && cue.boxWhileFalling === cue.ventOnScreen && cue.pull > 10 && cue.hits === 2, J(cue));
  const clk = await run(page, () => {
    const L = window.__lp; L.dadStart(); L.dad.m.clock = 1;
    const P = window.__dadPilot; P.phase = "valley";
    for (let i = 0; i < 90; i++) P.step(1 / 60);
    return { over: L.dad.m.over, why: L.dad.m.why, result: L.dad.m.result };
  });
  check("dad/clock: the clock running out ends it -- 'clock ran out', a failure",
    !clk.err && clk.over && clk.result === "fail" && clk.why === "clock ran out", J(clk));
  const retry = await run(page, () => {
    const L = window.__lp;
    for (let i = 0; i < 60 * 4; i++) L.update(1 / 60);
    const b = [...document.querySelectorAll("#dadCard .dadBtn")].find(x => x.textContent === "RETRY");
    if (!b) return { noCard: true };
    b.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true })); b.dispatchEvent(new PointerEvent("pointerup", { bubbles: true }));
    const m = L.dad.m;
    return { card: !!document.getElementById("dadCard"), over: m.over, clock: m.clock, health: m.health, bombs: m.bombs, flares: m.flares, guns: L.dad.world.guns.every(g => g.alive), bunker: L.vl.bunker.visible, agl: +L.dadAgl().toFixed(0), exploding: L.state.exploding };
  });
  check("dad/retry: RETRY starts the sortie over -- full clock, health, bombs and flares, every gun standing, the bunker whole, low at the mouth",
    !retry.err && !retry.noCard && !retry.card && !retry.over && retry.clock === 150 && retry.health === 100 && retry.bombs === 4 && retry.flares === 8 && retry.guns && retry.bunker && !retry.exploding && retry.agl < 30, J(retry));

  // ---- v148: being shot at, the big explosion, the trails, the canopy
  const guns = await run(page, () => {
    const L = window.__lp, P = window.__dadPilot, S = L.state, W = L.dad.world, G = L.TUNE.dad.guns;
    L.dadStart(); P.phase = "valley"; P.t = 0; P.dropped = 0; P.log = []; P.lastDropT = -9; P.highAt = 0;
    const f = new THREE.Vector3(), Fp = W.fire, Tp = W.tracer;
    let firingFrames = 0, bestAhead = 0, flashes = 0;
    const sightedSet = new Set();
    for (let i = 0; i < 60 * 45 && !L.dad.m.over; i++) {
      P.step(1 / 60);
      if (!L.dad.m.gunsFiring) continue;
      firingFrames++;
      for (const g of W.guns) if (g.fireT > 0 && g.blind === false) sightedSet.add(g.i);
      L.dadFwd(f);
      let ahead = 0;
      for (let k = 0; k < Tp.n; k++) {
        if (Tp.life[k] <= 0) continue;
        const rx = Tp.pos[k * 3] - S.x, ry = Tp.pos[k * 3 + 1] - S.y, rz = Tp.pos[k * 3 + 2] - S.z;
        const along = rx * f.x + ry * f.y + rz * f.z;
        if (along < 20 || along > 900) continue;
        const px = rx - f.x * along, py = ry - f.y * along, pz = rz - f.z * along;
        // a round in flight (one streak each), inside a 35 degree cone off the nose: three
        // at once is a stream across his view -- v147's guns never put one there
        if (Math.hypot(px, py, pz) < along * 0.7) ahead++;
      }
      bestAhead = Math.max(bestAhead, ahead);
      for (const g of W.guns) if (g.alive && g.fireT > 0) for (let k = 0; k < Fp.n; k++)
        if (Fp.life[k] > 0 && Fp.max[k] < 0.07 && Math.hypot(Fp.pos[k * 3] - g.x, Fp.pos[k * 3 + 1] - g.y, Fp.pos[k * 3 + 2] - g.z) < g.muzzle + 2) { flashes++; break; }
    }
    const mm = L.dad.m, flak = { bursts: mm.flak, near: mm.nearMisses, hits: mm.flakHits };
    W.guns[0].g.updateMatrixWorld(true); W.sites[0].g.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(W.guns[0].turret), site = new THREE.Box3().setFromObject(W.sites[0].frame);
    const v = new THREE.Vector3(), wide = b => { b.getSize(v); return +Math.max(v.x, v.z).toFixed(1); };
    L.dadStart();
    const m = L.dad.m; m.shake = 0;
    L.dadDamage(5, "flak");
    const sighted = sightedSet.size;
    return { firingFrames, bestAhead, flashes, sighted, flak, gunW: wide(box), siteW: wide(site), hitShake: +m.shake.toFixed(2), scale: G.scale };
  });
  check("dad/v148: being shot at is unmissable -- the guns stand > 8 m and the SAM frames > 14 m across; in the valley run at least three have him in sight, a firing gun flashes at its muzzle, its tracer streams cross the sky inside 35 degrees of his nose, and flak bursts close enough to shake him; a hit jolts the view",
    !guns.err && guns.gunW > 8 && guns.siteW > 14 && guns.firingFrames > 60 && guns.bestAhead >= 3 && guns.flashes > guns.firingFrames * 0.5 && guns.sighted >= 3 && guns.flak.bursts > 20 && guns.flak.near + guns.flak.hits > 0 && guns.hitShake >= 0.5, J(guns));
  const boom = await run(page, () => {
    const L = window.__lp, S = L.state, W = L.dad.world, V = L.TUNE.valley, vt = L.vl.vent, Sm = W.smoke;
    L.dadStart();
    L.dadPlantGoes();
    let top = 0, surge = 0;
    for (let i = 0; i < 60 * 14; i++) {
      L.api.clearStick(); L.update(1 / 60);
      for (let k = 0; k < Sm.n; k++) {
        if (Sm.life[k] <= 0) continue;
        const x = Sm.pos[k * 3], y = Sm.pos[k * 3 + 1], z = Sm.pos[k * 3 + 2], d = Math.hypot(x - vt.x, z - vt.z);
        if (d < 160 && Sm.col[k * 3] < 0.3) top = Math.max(top, y - vt.y);
        if (i === 60 * 6 && d > 250 && Sm.col[k * 3] > 0.85 && Sm.col[k * 3 + 2] > 0.88 && y - L.terrainEff(x, z) < 30) surge++;
      }
    }
    let peak = 0;
    for (let a = 0; a < 72; a++) for (let r = V.bowlR; r <= V.bowlRim + 200; r += 40)
      peak = Math.max(peak, L.terrainEff(vt.x + Math.cos(a / 72 * 6.283) * r, vt.z + Math.sin(a / 72 * 6.283) * r) - vt.y);
    const parts = W.debris.parts, far = parts.filter(p => p.on && p.vy === 0 && Math.hypot(p.x - vt.x, p.z - vt.z) > 60).length;
    const out = { bursts: L.dad.m.bursts.filter(b => b.done).length, top: Math.round(top), peak: Math.round(peak), surge, debris: parts.length, far, shown: W.debris.mesh.visible };
    L.dadStart();
    out.after = { debris: W.debris.mesh.visible, bunker: L.vl.bunker.visible };
    return out;
  });
  check("dad/v148: the target goes big -- four stacked bursts, a dark column climbing > 150 m over the bowl's highest peak, the wreckage thrown out (half of it lands > 60 m off), a snow cloud rolling > 250 m across the bowl floor; RETRY puts it all away",
    !boom.err && boom.bursts === 4 && boom.top > boom.peak + 150 && boom.far >= boom.debris / 2 && boom.shown && boom.surge >= 40 && !boom.after.debris && boom.after.bunker, J(boom));
  const trail = await run(page, () => {
    const L = window.__lp, S = L.state, W = L.dad.world, Sm = W.smoke, Fp = W.fire;
    L.dadStart();
    L.dadLaunchSam();
    const s = W.sams[W.sams.length - 1], path = [];
    for (let i = 0; i < 60 * 3; i++) { L.api.clearStick(); L.update(1 / 60); path.push([s.x, s.y, s.z]); }
    const last = path.slice(-60);
    let len = 0; for (let i = 1; i < last.length; i++) len += Math.hypot(last[i][0] - last[i - 1][0], last[i][1] - last[i - 1][1], last[i][2] - last[i - 1][2]);
    // each puff placed by its arc length along the path: the rope's widest gap, and how big it grows
    const arc = [0]; for (let i = 1; i < last.length; i++) arc.push(arc[i - 1] + Math.hypot(last[i][0] - last[i - 1][0], last[i][1] - last[i - 1][1], last[i][2] - last[i - 1][2]));
    let puffs = 0, s1 = 0; const at = [];
    for (let k = 0; k < Sm.n; k++) {
      if (Sm.life[k] <= 0) continue;
      const x = Sm.pos[k * 3], y = Sm.pos[k * 3 + 1], z = Sm.pos[k * 3 + 2];
      let bd = 25, bi = -1; last.forEach((p, i) => { const d = Math.hypot(p[0] - x, p[1] - y, p[2] - z); if (d < bd) { bd = d; bi = i; } });
      if (bi >= 0) { puffs++; s1 += Sm.s1[k]; at.push(arc[bi]); }
    }
    at.sort((a, b) => a - b);
    let gap = 0; for (let i = 1; i < at.length; i++) gap = Math.max(gap, at[i] - at[i - 1]);
    let motor = false;
    for (let k = 0; k < Fp.n; k++) if (Fp.life[k] > 0 && Fp.col[k * 3 + 2] > 0.99 && Math.hypot(Fp.pos[k * 3] - s.x, Fp.pos[k * 3 + 1] - s.y, Fp.pos[k * 3 + 2] - s.z) < 8) { motor = true; break; }
    return { alive: s.alive, len: Math.round(len), per100: +(puffs / len * 100).toFixed(1), gap: +gap.toFixed(1), grows: Math.round(s1 / Math.max(1, puffs)), motor };
  });
  check("dad/v148: a missile's trail is a rope -- over its last second of flight > 40 smoke puffs per 100 m along its path with no gap over 6 m, growing past 35 m across on average (v147 grew to about 31), and a white-hot motor at its tail",
    !trail.err && trail.alive && trail.len > 100 && trail.per100 > 40 && trail.gap < 6 && trail.grows > 35 && trail.motor, J(trail));
  const canopy = await run(page, () => {
    const L = window.__lp, el = document.getElementById("dadCanopy");
    L.dadStart();
    const shown = v => { L.api.setView(v); L.update(1 / 60); return !!el && getComputedStyle(el).display !== "none"; };
    const out = { exists: !!el, seat: shown(false), chase: shown(true), text: el ? el.textContent.trim() : null };
    L.dadStart();
    return out;
  });
  check("dad/v148: the canopy frame and HUD glass are drawn in the pilot's view and not in the chase view, with no words in them",
    !canopy.err && canopy.exists && canopy.seat && !canopy.chase && canopy.text === "", J(canopy));

  // a whole sortie, flown by the pilot through the stick and the buttons' own functions
  const full = await run(page, () => {
    const L = window.__lp, P = window.__dadPilot;
    L.dadStart(); P.phase = "valley"; P.t = 0; P.dropped = 0; P.log = []; P.lastDropT = -9; P.highAt = 0;
    const r = P.fly(200), m = L.dad.m;
    return Object.assign(r, { hatchBy: m.hatchBy, p1HitT: m.p1HitT === null ? null : +m.p1HitT.toFixed(2), aiHits: m.aiHits, jetsHome: L.dadJetsHome(), laserBy: m.laserBy });
  });
  check("dad/full: a whole sortie flown through the stick succeeds -- the valley under 200 ft, the pop-up, pair 1's bomb opens the hatch and his goes through the vent, the climb out with flares, 'success' inside the clock",
    !full.err && full.result === "success" && full.hits === 1 && full.plant && full.clock > 0 && full.sams > 0 && full.flaresUsed > 0, J(full));
  check("dad/v153: pair 1 opens the hatch when it reaches the bowl -- its bomb through the vent before his first is away; his is the kill shot; all four jets home",
    !full.err && full.hatchBy === "pair1" && full.aiHits === 1 && full.p1HitT !== null && full.log.length >= 1 && full.p1HitT < full.log[0].t && full.hits === 1 && full.jetsHome === 4, J(full));
  // pair 1 lost before the bowl: both hits are his
  const solo = await run(page, () => {
    const L = window.__lp, P = window.__dadPilot;
    L.dadStart(); P.phase = "valley"; P.t = 0; P.dropped = 0; P.log = []; P.lastDropT = -9; P.highAt = 0;
    L.dadWingDown(L.dadWingJet(1)); L.dadWingDown(L.dadWingJet(2));
    const r = P.fly(200), m = L.dad.m;
    return Object.assign(r, { hatchBy: m.hatchBy, aiHits: m.aiHits, lost: m.p1.lost, jetsHome: L.dadJetsHome() });
  });
  check("dad/v153: pair 1 lost before the bowl -- he makes both hits himself (the hatch, then the plant), on #4's laser",
    !solo.err && solo.result === "success" && solo.lost && solo.aiHits === 0 && solo.hatchBy === "you" && solo.hits === 2 && solo.jetsHome === 2, J(solo));
  // and the card, after the four-ship sortie: run it again so the card is the full one's
  await run(page, () => { const L = window.__lp, P = window.__dadPilot; L.dadStart(); P.phase = "valley"; P.t = 0; P.dropped = 0; P.log = []; P.lastDropT = -9; P.highAt = 0; return P.fly(200); });
  const card = await run(page, () => {
    const L = window.__lp;
    for (let i = 0; i < 60 * 4; i++) L.update(1 / 60);
    const c = document.getElementById("dadCard");
    return { card: !!c, text: c ? c.textContent : "" };
  });
  check("dad/full: the results card -- success, the time, the damage, the bombs and flares used, jets home 4 of 4, RETRY and EXIT",
    !card.err && card.card && /Mission success/.test(card.text) && /Time/.test(card.text) && /Damage/.test(card.text) && /Bombs used/.test(card.text) && /Flares used/.test(card.text) && /Hatch opened bypair 1/.test(card.text) && /Jets home4 of 4/.test(card.text) && /RETRY/.test(card.text) && /EXIT/.test(card.text), J(card));

  // ---- f. out
  const f = await run(page, () => {
    const L = window.__lp, H = window.__dadH, S = L.state;
    const objs = L.dad.objs.slice(), wasIn = L.dadActive();
    const b = [...document.querySelectorAll("#dadCard .dadBtn")].find(x => x.textContent === "EXIT");
    b.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true })); b.dispatchEvent(new PointerEvent("pointerup", { bubbles: true }));
    L.update(1 / 60);
    const out = { wasIn, on: L.dadActive(), objs: L.dad.objs.length, inScene: objs.filter(o => !!o.parent).length, had: objs.length, dom: H.dadDom(),
      picker: !document.getElementById("screenVehicle").classList.contains("hiddenS"), dirHidden: document.getElementById("screenDir").classList.contains("hiddenS"),
      kind: L.vehKind(), key: S.vehicleKey, vpRow: S.vp === L.TUNE.vehicles[S.vehicleKey], bunker: L.vl.bunker.visible && L.vl.ventGroup.visible,
      dadBtns: ["dadBombBtn", "dadFlareBtn", "dadMslBtn", "dadGunBtn", "dadExitBtn"].filter(H.vis), bodyDad: document.body.classList.contains("dad"),
      text: H.text(), ls: H.ls(), exploding: S.exploding, camOrder: L.camera.rotation.order };
    return out;
  });
  check(HIDDEN_SWITCH + "dad/inside: the results card had its EXIT, dad mode still on with its own objects", !f.err && f.wasIn && f.had > 20, J({ err: f.err, wasIn: f.wasIn, had: f.had }));
  left("dad/out: EXIT from the card removes every dad object (from the scene too), element and button, puts the bunker back whole, and opens HIS picker on the vehicles with the vehicle he had",
    f, f.wasIn, !f.on && f.objs === 0 && f.inScene === 0 && f.dom === 0 && f.picker && f.dirHidden && f.kind !== "dad" && f.key === a.vehicle0 && f.vpRow && f.bunker && f.dadBtns.length === 0 && !f.bodyDad && !f.exploding && f.camOrder === "YXZ",
    J({ ...f, text: undefined, ls: undefined }));
  left("dad/out: zero text in his game after dad mode, and nothing saved -- localStorage is exactly what it was before the pad was touched",
    f, f.wasIn, f.text && f.text.length === 0 && J(f.ls) === J(a.ls0), J({ text: f.text, before: a.ls0, after: f.ls }));

  // his fighter: its row byte-identical, and it flies exactly as on a page that never saw dad mode
  const flyFighter = (p, viaDad) => run(p, (viaDad) => {
    const L = window.__lp, S = L.state;
    const row = JSON.stringify(L.TUNE.vehicles.fighter);
    if (viaDad) { L.dadEnter(); for (let i = 0; i < 30; i++) L.update(1 / 60); L.dadExit(); }
    L.api.skipScreens(); L.api.setVehicle("fighter"); L.api.placeOnRunway();
    L.api.setThrottle(true);
    for (let i = 0; i < 60 * 12; i++) { if (i > 300) L.api.setStick(0.2, 0.6); L.update(1 / 60); }
    L.api.setThrottle(false); L.api.clearStick();
    return { row, rowAfter: JSON.stringify(L.TUNE.vehicles.fighter), x: +S.x.toFixed(3), y: +S.y.toFixed(3), z: +S.z.toFixed(3), h: +S.heading.toFixed(5), sp: +S.speed.toFixed(3), phase: S.phase, vp: S.vp === L.TUNE.vehicles.fighter };
  }, viaDad);
  const pA = await newPage(1180, 820); await LEFT.install(pA.page, pA.errors); const fA = await flyFighter(pA.page, true); await pA.ctx.close();
  const pB = await newPage(1180, 820); const fB = await flyFighter(pB.page, false); await pB.ctx.close();
  left("dad/out: his fighter is untouched -- its TUNE row byte-identical, and after dad mode it takes off and flies exactly the path it flies on a page that never saw dad mode",
    fA, !LEFT.inside(fA), !fB.err && fA.row === fA.rowAfter && fA.row === fB.row && fA.vp && fA.phase === "AIRBORNE" && fA.x === fB.x && fA.y === fB.y && fA.z === fB.z && fA.h === fB.h && fA.sp === fB.sp, J({ A: { ...fA, row: undefined, rowAfter: undefined }, B: { ...fB, row: undefined, rowAfter: undefined } }));

  // the seeded random stream: going in and out of dad mode draws on it exactly what
  // the same vehicle switch does without it -- counted inside ONE page, synchronously.
  // (Comparing two fresh pages' next draws is a race: GLBs and city meshes arrive while
  // a page boots and draw uuids as they land, so two pages start at different places.)
  const sA = await newPage(1024, 768);
  await LEFT.install(sA.page, sA.errors);
  const rS = await run(sA.page, () => {
    const L = window.__lp, S = L.state;
    let n = 0; const R = Math.random; Math.random = () => { n++; return R(); };
    const k = S.vehicleKey, o = S.originIdx, d = S.dirIdx;
    const plain = () => { L.api.setVehicle("fighter"); L.api.setVehicle(k); L.api.spawnAt(o, d); };
    const dadIO = () => { L.dadEnter(); L.dadExit(); L.api.skipScreens(); };
    const out = {};
    try {
      plain();                                // warm every cache the switch touches
      n = 0; plain(); out.plain = n;
      n = 0; dadIO(); out.dad = n;
      n = 0; plain(); out.plainAfter = n;
    } finally { Math.random = R; }
    return out;
  });
  await sA.ctx.close();
  check(HIDDEN_SWITCH + "dad/inside: in for half a second and out again, twice over, on fresh pages", !LEFT.inside(fA) && !LEFT.inside(rS), J({ fighter: fA.err, stream: rS.err }));
  left("dad/out: the seeded random stream does not move -- going in and out of dad mode draws exactly what the same vehicle switch draws without it, counted in one page",
    rS, !LEFT.inside(rS), rS.dad === rS.plain && rS.plainAfter === rS.plain, J(rS));
  // ... and mid-sortie: making one of everything dad mode makes in flight (a cruise
  // missile, a SAM, a flare, his missile, a bomb) draws his Math.random not once
  const sC = await newPage(1024, 768);
  const mid = await sC.page.evaluate(() => {
    const L = window.__lp, S = L.state, v = L.vl.vent;
    L.dadEnter();
    let n = 0; const R = Math.random; Math.random = () => { n++; return R(); };
    const made = {};
    try {
      const before = L.dad.objs.length;
      L.dadCruiseMissiles(L.TUNE.dad.cruiseMissiles.delay + 0.01); made.cm = L.dad.world.cms.length;
      made.sam = L.dadLaunchSam(); made.flare = L.dadFlare(); made.msl = L.dadFireMissile();
      // over the bunker in a dive, for the bomb
      S.x = v.x + 600; S.z = v.z; S.y = v.y + 500; S.pitch = -40;
      made.bomb = L.dadDropBomb();
      made.meshes = L.dad.objs.length - before;
    } finally { Math.random = R; }
    const uu = new Set(); let dup = 0; for (const o of L.dad.objs) { if (uu.has(o.uuid)) dup++; uu.add(o.uuid); }
    L.dadExit();
    return { draws: n, made, dupUuids: dup };
  }).catch(e => ({ err: String(e.message).slice(0, 300) }));
  await sC.ctx.close();
  check("dad/inside: mid-sortie too -- a cruise missile, a SAM, a flare, his missile and a bomb made in flight draw his Math.random not once, and no two dad objects share a uuid",
    !mid.err && mid.draws === 0 && mid.made.cm >= 1 && mid.made.sam && mid.made.flare && mid.made.msl && mid.made.bomb && mid.made.meshes >= 4 && mid.dupUuids === 0, J(mid));

  // ---- g. the bunker in his game: solid, a free bang for his plane, never broken
  const bk = await run(page, () => {
    const L = window.__lp, S = L.state, v = L.vl.vent, bunk = L.vlBunkerAt();
    if (L.dadActive()) L.dadExit();   // (only if the EXIT above could not be pressed: his game is judged out of dad mode)
    const before = { solids: L.staticSolids.length, vis: L.vl.bunker.visible };
    L.api.skipScreens(); L.api.setVehicle("prop"); L.api.placeOnRunway();
    const hit = L.solidQuery(bunk.x, L.vl.base + 2, bunk.z, 3, L.SOLID.AIR);
    // his prop flown straight at the bunker's side, at cruise, low
    const h = Math.atan2(1, 0);   // west
    // from inside the bowl's flat floor, as low as his plane flies (over TUNE.terrainClearance)
    // and still into the block's solid box (its top is the vent housing's)
    const yFly = L.vl.base + 10.5;
    S.x = bunk.x + 140; S.z = bunk.z; S.y = yFly; S.heading = h; S.pitch = 0; S.bank = 0; S.speed = S.vp.cruiseSpeed;
    const floorMax = Math.max(...[0, 20, 40, 60, 80, 100, 120, 140].map(dx => L.terrainEff(bunk.x + dx, bunk.z)));
    S.phase = "AIRBORNE"; S.liftoffTimer = 0; S.maxAglSinceLiftoff = 1e9;
    const e0 = L.flags.exploded;
    let bang = false, minDx = Infinity;
    for (let i = 0; i < 60 * 8; i++) { L.api.clearStick(); L.update(1 / 60); if (S.exploding) bang = true; if (!bang) minDx = Math.min(minDx, S.x - bunk.x); if (bang && !S.exploding) break; }
    // his missile, fired straight at it from his fighter: it strikes the block, and the
    // block stands (noShatter: nothing of it is hidden, the solid still there)
    L.api.setVehicle("fighter"); L.api.placeOnRunway();
    S.x = bunk.x + 260; S.z = bunk.z; S.y = L.vl.base + 40; S.heading = Math.atan2(1, 0);
    S.pitch = -Math.atan2(40 - 3, 260) / (Math.PI / 180); S.bank = 0; S.speed = S.vp.cruiseSpeed;
    S.phase = "AIRBORNE"; S.liftoffTimer = 0; S.maxAglSinceLiftoff = 1e9; S.missileCooldown = 0;
    const m0 = L.flags.missiles, hid0 = L.hiddenPieces.length;
    L.fireMissile();
    let struck = false, hidBunker = 0, endAt = null;
    const live = L.missilesList.find(m => m.alive);
    for (let i = 0; i < 60 * 3 && live; i++) {
      S.x = bunk.x + 260; S.y = L.vl.base + 40; S.speed = 0;   // he holds still; only the missile moves
      const last = { x: live.x, y: live.y, z: live.z };
      L.update(1 / 60);
      if (!live.alive) {
        // it ended AT the block, not timed out or in the snow somewhere else
        const b = L.vl.solid;
        endAt = Math.hypot(Math.max(b.x - b.hw - last.x, 0, last.x - b.x - b.hw), Math.max(b.y0 - last.y, 0, last.y - b.y1), Math.max(b.z - b.hd - last.z, 0, last.z - b.z - b.hd));
        struck = endAt < 8; break;
      }
    }
    for (const h of L.hiddenPieces) if (h.mesh) { let p = h.mesh; while (p) { if (p === L.vl.bunker) hidBunker++; p = p.parent; } }
    const shot = { fired: L.flags.missiles - m0, struck, endAt: endAt === null ? null : +endAt.toFixed(1), hidBunker, stillSolid: !L.__lpIsHidden(L.vl.solid) };
    return { kind: hit && hit.b && hit.b.kind, bang, back: bang && !S.exploding, minDx: Math.round(minDx), exploded: L.flags.exploded - e0, vis: L.vl.bunker.visible, ventVis: L.vl.ventGroup.visible,
             noShatter: (() => { let ok = true; L.vl.bunker.traverse(o => { if (o.isMesh && !o.userData.noShatter) ok = false; }); return ok; })(), solids: L.staticSolids.length - before.solids,
             clearOfFloor: +(yFly - floorMax).toFixed(1), clearance: L.TUNE.terrainClearance, boxTop: +(L.vl.solid.y1 - yFly).toFixed(1), shot };
  });
  check("dad/valley: the bunker is solid in his game -- the registry has it, his prop flown at its side at cruise bangs and comes back free, and his own missile fired into it breaks nothing (still drawn, still solid, solids unchanged)",
    !bk.err && bk.kind === "building" && bk.clearOfFloor > bk.clearance && bk.boxTop > -3 && bk.bang && bk.back && bk.minDx > 0 && bk.minDx < 15 && bk.vis && bk.ventVis && bk.noShatter && bk.solids === 0 &&
    bk.shot.fired === 1 && bk.shot.struck && bk.shot.hidBunker === 0 && bk.shot.stillSolid, J(bk));

  if (perf !== "skip") await valleyCost(page);

  // the key in HIS portrait picker covers no card, scrolled to the top or the bottom:
  // a tap on a card is always the card
  // (2026-12-12, the parent: he plays on the iPad) the phone screens of this four-screen loop cut; the iPad both ways stays
  for (const [w, h] of [[768, 1024], [1180, 820]]) {
    const portrait = h > w;
    const kp = await newPage(w, h);
    const cov = await kp.page.evaluate(() => {
      const sv = document.getElementById("screenVehicle"); sv.classList.remove("hiddenS");
      const out = [];
      for (const top of [0, 1e6]) {
        sv.scrollTop = top;
        const k = document.getElementById("dadKey").getBoundingClientRect();
        for (const c of sv.querySelectorAll(".card:not(.hiddenS)")) {
          const r = c.getBoundingClientRect();
          if (r.left < k.right && k.left < r.right && r.top < k.bottom && k.top < r.bottom) out.push(c.dataset.v + "@" + Math.round(sv.scrollTop));
          // and what a tap at the card's own centre lands on
          const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
          if (hit && hit.closest("#dadKey")) out.push("centre:" + c.dataset.v);
        }
      }
      return out;
    }).catch(e => [String(e.message).slice(0, 200)]);
    // v149: the altitude block in dad mode, on the same screen, clear of every button and readout
    // and on the glass, with the bomb button up (near the bunker)
    const alt = await kp.page.evaluate(() => {
      const L = window.__lp, S = L.state, v = L.vl.vent;
      L.dadEnter(); for (let i = 0; i < 10; i++) L.update(1 / 60);
      S.x = v.x + 1200; S.z = v.z; S.y = v.y + 450; S.heading = Math.PI / 2; S.pitch = -20; L.update(1 / 60);
      const box = e => e.getBoundingClientRect(), R = box(document.querySelector("#dadHud .dadR")), bad = [];
      for (const e of document.querySelectorAll("button, .roundBtn, #dadExitBtn, #dadHud .dadL, #dadHud .dadWarn, #dadHud .dadClock")) {
        const cs = getComputedStyle(e); if (cs.display === "none" || cs.visibility === "hidden") continue;
        const b = box(e); if (!b.width) continue;
        if (b.left < R.right && b.right > R.left && b.top < R.bottom && b.bottom > R.top) bad.push(e.id || e.className);
      }
      const out = { bomb: getComputedStyle(document.getElementById("dadBombBtn")).display !== "none", bad,
        onGlass: R.left >= 0 && R.right <= innerWidth && R.top >= 0 && R.bottom <= innerHeight, alt: document.querySelector("#dadHud .dadAltNum").textContent };
      L.dadExit();
      return out;
    }).catch(e => ({ err: String(e.message).slice(0, 200) }));
    await kp.ctx.close();
    check("dad/hud: in dad mode at " + w + "x" + h + " the altitude block (one big radar altitude, its tape and the HIDDEN/EXPOSED tag) is on the glass and covers no button or readout, the bomb button up",
      !alt.err && alt.bomb && alt.onGlass && alt.bad.length === 0 && /^\d+$/.test(alt.alt), J(alt));
    if (portrait) check("dad/key: in his portrait picker (" + w + "x" + h + ") the dim key covers no vehicle card, scrolled to the top or the bottom", cov.length === 0, J(cov));
  }

  { const ge = await LEFT.gameErrors(page); check("dad/out: no page error in his game, before dad mode or after it", ge.length === 0, J(ge.slice(0, 5))); }
  check("dad: no page errors through all of it", errors.length === 0, J(errors.slice(0, 5)));
  await page.context().close();
};
