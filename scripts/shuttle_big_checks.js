"use strict";
// THE SHUTTLE'S BIG FLIGHT (v244): three acts strung together, a short steering leg between them, one big final payoff
// (shuttlemission.js, its BIG FLIGHT section). Checked the way he plays it -- by REAL touches on the glass (each act's own
// player: shuttle_sat/dock/tele/rescue/ride_checks.js), the iPad both ways (1024x768, 820x1180), seat and chase.
//   BG1  the card: one more card on the mission screen, last, its picture three act pictures on one way and no text;
//        tapped (the card's own path) it is chosen and stored and the flight is a big flight; a relaunch (lp.mission
//        "big" read back) flies a FRESH big flight from its first act
//   BG2  a whole competent big flight by real touches: each act through its own entry to its own end (its own payoff
//        once), a leg to the next, the final star tapped, the hero, done; no bang, nothing not-a-number, the house shown
//        every frame; the strip the flight's own between acts (its acts and the star, the one he flies to lit); his ship
//        in the picture every frame of every leg; the camera still under his finger in the final
//   BG3  the times: a whole competent flight; each leg competent and hands-off (10 to 20 s); every passive wait the big
//        flight adds under passiveCapS (the arrival into the next act's first target, the act's end into the leg, the
//        last act's end into the star, the hero); no hold
//   BG4  the leg (pointing, never timing; nothing fails): hands-off he arrives (the ship turns itself and coasts); a
//        finger held still, a drag the wrong way, a nose pulled up -- each still arrives; his drag turns the ship and
//        drag up is nose up; in the arrival his drag turns nothing
//   BG5  the house at every phase (mid-act, a leg, the arrival, the final, the hero, done), both views: that frame the
//        kit and every thing of the flight gone, its hold on the kit let go; the next flight a fresh big flight
//   BG6  the rotation: every act comes round, two flights in a row share at most two acts (never the same first), the satellite first whenever
//        it flies, the pointer moved one on per act DONE (a full flight three, a flight left after one act one)
//   BG7  zero text: the card, the strip's pictures, the kit's layer in a leg and the final; no picture a bare outline
//        (each of them filled in two colours or more: nothing reads as a letter or a digit)
//   BG8  the streams: nothing drawn from the page's by the flight's own code; its build on its own stream
//   BG9  the cues: a leg's track drawn every frame (on the screen or to its edge) and the ghost at the help's rung; the
//        final's star: its tap area covers the whole star, its ring never on it (smallest pulse) nor on the pictures
//        (largest), inside the picture he can see
//   BG10 nothing of the flight covers his orbiter by more than 12% (both faces drawn; a planted box IS found): mid-leg,
//        the hoop near, the final, the hero's chord, done -- the iPad both ways in chase (from the seat his orbiter is the
//        window he looks out of). The read cannot draw an instanced mesh with its one material: the flight's dots are
//        stood in for one mesh each, the world's few (far below) left out
//   BG11 leaving: a reset (another vehicle), the house -- nothing of it drawn, the kit let go
//   BG12 (the v244 review) every leg of every rotation (0-3 per change; 4 and portrait nightly): his DRAWN model never
//        hidden by anything else by more than 12%; 1.2 s into each leg nothing the act before it built still drawn
//   BG13 (the v244 review) the house at every phase: nothing of ANY act drawn that frame, nor a second on
//   BG14 (the v244 review) two flights in a row never begin with the same act, however early he leaves; each act's own
//        strip at its start inside a flight: nothing stamped, its first lit
const { satSetup } = require("./shuttle_sat_checks.js");
const { fastSkip } = require("./harness_tiers.js");
const { shmInstall } = require("./shuttle_mission_checks.js");
const { daInstall } = require("./shuttle_dock_checks.js");
const { teInstall } = require("./shuttle_tele_checks.js");
const { rsInstall } = require("./shuttle_rescue_checks.js");
const { jrInstall } = require("./shuttle_ride_checks.js");

// ---- in the page, once --------------------------------------------------------------------------------------------
function bgInstall() {
  const L = window.__lp, H = window.__satH;
  if (window.__bgH) return;
  const players = () => ({ satellite: H, dock: window.__daH, telescope: window.__teH, rescue: window.__rsH, jetride: window.__jrH });
  const LAST = { satellite: "SHM_STEPS", telescope: "SHT_STEPS", rescue: "SHR_STEPS", jetride: "SHJ_STEPS", dock: "SHD_STEPS" };
  const A = window.__bgH = {
    // a fresh flight to orbit with the big card chosen, the rotation at `p`
    toOrbit(o) { o = o || {}; shmBigStore(o.p || 0); if (!o.keepFirst) { try { localStorage.removeItem("lp.bigFirst"); } catch (e) {} } return H.toOrbit({ chase: !!o.chase, key: "big" }); },
    // the things of the flight, drawn now
    drawn() { const B = shb.built; if (!B) return []; return B.things.filter(([, x]) => x.visible && (!x.isInstancedMesh || x.count > 0)).map(([n]) => n); },
    // his ship on the screen: its middle in the picture (`m` px in), not behind
    // (from the seat his ship is the window he looks out of: always his frame)
    shipIn(m) { if (!L.state.viewChase) return true; const p = H.px(sh.P); return !p.off && p.x >= m && p.x <= innerWidth - m && p.y >= m && p.y <= innerHeight - m; },
    // ---- THE PLAYERS (one yield a frame, its touch) -----------------------------------------------------------
    // the act on now, by its own player (o.act: the options its own checks play a competent child with)
    *actGen(o, out) {
      const m = sh.m, P = players()[m.key], r = {};
      yield* P.playGen(Object.assign({ look: 1, speed: 8 }, o.act || {}), r);
      out.push({ key: m.key, T: r.T, fin: r.fin });
    },
    // a leg: `mode` "competent" (his finger down, dragged toward the way, re-aimed each frame), "off" (no finger),
    // "still" (a finger down, never moved), "wrong" (dragged the other way), "up" (dragged up, nose up)
    *legGen(o, rec) {
      const g0 = shb.leg, span = Math.min(innerWidth, innerHeight), cx = innerWidth / 2, cy = innerHeight / 2, mode = o.mode || "competent";
      const t0 = g0.T; rec.yaws = []; rec.pitch = 0; rec.inFrame = 0; rec.frames = 0; rec.v = [];
      while (shb.leg === g0 && shb.ph === "leg" && g0.T - t0 < (o.look || 0)) { rec.frames++; if (A.shipIn(40)) rec.inFrame++; yield null; }
      if (mode === "off") { while (shb.leg === g0 && shb.ph === "leg") { rec.frames++; if (A.shipIn(40)) rec.inFrame++; rec.yaws.push(sh.look.yaw); rec.v.push(g0.v); yield null; } }
      else {
        yield { a: "down", x: cx, y: cy };
        while (shb.leg === g0 && shb.ph === "leg") {
          rec.frames++; if (A.shipIn(40)) rec.inFrame++;
          let dx = 0, dy = 0;
          if (mode === "competent" || mode === "wrong") {
            const way = shmBigWay(g0, new THREE.Vector3()), goal = THREE.MathUtils.radToDeg(wrapPi(Math.atan2(-way.x, -way.z) - g0.hb)), err = goal - sh.look.yaw;
            const sx = (mode === "wrong" ? 1 : -1) * Math.sign(err) * Math.min(1, Math.abs(err) / 6);
            dx = sx * span * TUNE.dragRangeX; dy = Math.sign(sh.look.pitch) * Math.min(1, Math.abs(sh.look.pitch) / 4) * span * TUNE.dragRangeY * 0.6;
          } else if (mode === "up") dy = -span * TUNE.dragRangeY;
          rec.yaws.push(sh.look.yaw); rec.pitch = Math.max(rec.pitch, sh.look.pitch); rec.v.push(g0.v);
          yield { a: "move", x: cx + dx, y: cy + dy };
        }
        yield { a: "up" };
      }
      rec.T = +(g0.T - t0 + (o.look || 0)).toFixed(2); rec.TT = +g0.T.toFixed(2);
    },
    // the final: looks `look` s, then taps the star
    *finalGen(o, rec) {
      const f = shb.fin; let t = 0;
      while (shb.ph === "final" && t < (o.look || 0)) { t += 1 / 60; yield null; }
      while (shb.ph === "final") {
        const ts = shmBigFinalTs(), s = ts && ts[0];
        if (!s || s.off) { yield null; continue; }
        yield { a: "down", x: s.x, y: s.y }; yield null; yield { a: "up" };
        for (let w = 0; w < 4; w++) yield null;
      }
      rec.tapped = shb.ph === "hero" || shb.ph === "done";
    },
    // a whole big flight (from orbit, as it began); `legMode` its legs; per part its time
    *flightGen(o, out) {
      o = o || {};
      out.acts = []; out.legs = []; out.fin = false; out.final = {};
      const T0 = shb.T; let guard = 0;
      while (shb.on && shb.ph !== "done" && guard++ < 60 * 1500) {
        if (shb.ph === "act" && sh.m && sh.m.key === shb.acts[shb.j] && sh.m.k && !sh.m.k.fin && !out.acts.some(a => a.j === shb.j)) {
          const j = shb.j, n0 = out.acts.length;
          if (o.stageLast && LAST[sh.m.key] && (o.stageBelow === undefined || j < o.stageBelow)) { A.stageLast(); }
          yield* A.actGen(o, out.acts); out.acts[n0].j = j;
        } else if (shb.ph === "leg") { const rec = {}; yield* A.legGen({ mode: o.legMode || "competent", look: o.legLook || 0 }, rec); out.legs.push(rec); }
        else if (shb.ph === "final") yield* A.finalGen({ look: o.look === undefined ? 1 : o.look }, out.final);
        else yield null;
      }
      out.T = +(shb.T - T0).toFixed(2); out.fin = shb.ph === "done";
    },
    // (a harness door, for the laws that need a flight's later parts quickly) the act on now put at its last step
    stageLast() {
      const m = sh.m;
      if (m.key === "satellite") { H.until(() => sh.m.T > 0.5, 2); shmSatStage(SHM_STEPS.length, 0); }
      else if (m.key === "telescope") shmTelStage(SHT_STEPS.length);
      else if (m.key === "rescue") shmResStage(SHR_STEPS.length, "home");
      else if (m.key === "jetride") shmJetStage(SHJ_STEPS.length);
      else if (m.key === "dock") shmDockStage(SHD_STEPS.length);
    },
    flight(o) { const out = {}; H.drive(A.flightGen(o || {}, out)); return out; },
    // ---- (the v244 review) what of the ACTS is drawn: every thing an act built (its world things, wherever they are
    // kept) that is drawn now, his own model's parts apart -- by act
    actsDrawn() {
      const out = [], vis = (x) => { for (let p = x; p; p = p.parent) if (!p.visible) return false; return true; };
      for (const key in (shm.built || {})) {
        const B = shm.built[key], seen = new Set();
        const take = (v, d, name) => { if (!v || d > 3) return; if (v.isObject3D) { if (!seen.has(v)) { seen.add(v); let mine = false; for (let q = v; q; q = q.parent) if (q === L.vehicleModel) mine = true; if (!mine && v.parent && vis(v) && (!v.isInstancedMesh || v.count > 0)) out.push(key + "." + name); } return; } if (Array.isArray(v)) { v.forEach((x, i) => take(x, d + 1, name + i)); return; } if (typeof v === "object" && v.constructor === Object) for (const k in v) take(v[k], d + 1, name + "." + k); };
        for (const k in B) take(B[k], 0, k);
      }
      return [...new Set(out)];
    },
    // the share of each point drawn by `objs` alone, over everything (no depth); sprites as their bright cores' discs
    overAt(objs, pts) {
      const J = window.__jrH;
      if (!objs.length) return pts.map(() => 0);
      const R = L.renderer, S = L.scene, cam = L.camera, LY = 29, Wd = innerWidth, Ht = innerHeight;
      if (!A.__ort || A.__ort.width !== Wd || A.__ort.height !== Ht) { A.__ort = new THREE.WebGLRenderTarget(Wd, Ht); A.__owh = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, depthTest: false }); }
      const ms = J.proxies(objs.filter(o => o.isSprite)).concat(objs.filter(o => !o.isSprite && o.isMesh));
      const keep = { mask: cam.layers.mask, ov: S.overrideMaterial, bg: S.background, fog: S.fog, ac: R.autoClear, rt: R.getRenderTarget(), cc: R.getClearColor(new THREE.Color()), ca: R.getClearAlpha() };
      const spr = objs.filter(o => o.isSprite); spr.forEach(o => { o.visible = false; });
      const px = new Uint8Array(5 * 5 * 4), out = [];
      try {
        cam.updateMatrixWorld(true); S.background = null; S.fog = null; R.setClearColor(0x000000, 1); R.setRenderTarget(A.__ort); cam.layers.set(LY);
        ms.forEach(x => x.layers.enable(LY)); S.overrideMaterial = A.__owh; R.autoClear = true; R.clear(); R.render(S, cam);
        for (const [x, y] of pts) { const X = Math.max(0, Math.min(Wd - 5, Math.round(x) - 2)), Y = Math.max(0, Math.min(Ht - 5, Ht - Math.round(y) - 3)); R.readRenderTargetPixels(A.__ort, X, Y, 5, 5, px); let n = 0; for (let i = 0; i < px.length; i += 4) if (px[i] > 127) n++; out.push(n / 25); }
      } finally {
        ms.forEach(x => x.layers.disable(LY)); spr.forEach(o => { o.visible = true; }); J.unproxy();
        cam.layers.mask = keep.mask; S.overrideMaterial = keep.ov; S.background = keep.bg; S.fog = keep.fog; R.autoClear = keep.ac; R.setRenderTarget(keep.rt); R.setClearColor(keep.cc, keep.ca);
      }
      return out;
    },
    // (the v244 review) the share of his DRAWN orbiter (his whole model as drawn) hidden by anything else drawn (both faces; the instanced meshes,
    // which the read cannot draw with its one material, left out and counted): its own pixels alone against them with
    // every other mesh in front of it
    orbHidden() {
      const J = window.__jrH, orb = L.vehicleModel.userData.orb;
      H.pose();
      const box = H.boxPx(H.outlineObb(orb));
      const x0 = Math.max(2, box.x0), x1 = Math.min(innerWidth - 2, box.x1), y0 = Math.max(2, box.y0), y1 = Math.min(innerHeight - 2, box.y1), pts = [];
      for (let i = 0; i < 15; i++) for (let j = 0; j < 11; j++) pts.push([x0 + (x1 - x0) * (i + 0.5) / 15, y0 + (y1 - y0) * (j + 0.5) / 11]);
      const vis = (x) => { for (let p = x; p; p = p.parent) if (!p.visible) return false; return true; };
      const inst = []; L.scene.traverse(x => { if (x.isInstancedMesh && vis(x)) inst.push(x); });
      // (all of his own model -- the orbiter, its doors, its arm -- is HIS: his own parts never count as hiding him)
      const om = []; L.vehicleModel.traverse(x => { if (x.isMesh && vis(x)) om.push(x); });
      inst.forEach(x => { x.visible = false; });
      let alone, withAll;
      try { alone = A.overAt(om, pts); withAll = J.pixAt([L.vehicleModel], pts); } finally { inst.forEach(x => { x.visible = true; }); }
      let a = 0, b = 0; for (let i = 0; i < pts.length; i++) { a += alone[i]; b += Math.min(alone[i], withAll[i]); }
      return { hid: a > 0 ? +(1 - b / a).toFixed(3) : 0, px: +a.toFixed(1), left: inst.length };
    },
    // to a phase of a quick flight (the rotation at 2: the telescope, the rescue, the jetpack ride -- each act staged to
    // its last step and played from there): "leg" (the first leg begun), "arrive", "act2", "final", "hero", "done"
    to(phase, o) {
      o = o || {};
      A.toOrbit({ chase: !!o.chase, p: o.p === undefined ? 2 : o.p });
      const actAt = (j) => (s) => s.ph === "act" && s.j === j && sh.m && sh.m.key === s.acts[j] && sh.m.k && !sh.m.k.fin && sh.m.T > (o.actT || 0.5);
      const want = { leg: (s) => s.ph === "leg", leg2: (s) => s.ph === "leg" && s.j === 1, arrive: (s) => s.ph === "arrive", act1: actAt(0), act2: actAt(1), act3: actAt(2),
                     final: (s) => s.ph === "final", hero: (s) => s.ph === "hero", done: (s) => s.ph === "done" }[phase];
      const g = A.flightGen({ stageLast: true, stageBelow: { act1: 0, act2: 1, act3: 2 }[phase], legMode: "competent", look: phase === "final" ? 1e9 : 0 }, {});
      let guard = 0;
      for (let r = g.next(); !r.done && !want(shb) && guard++ < 60 * 900; r = g.next()) { H.apply(r.value); L.update(1 / 60); }
      H.up();
      if (phase === "final") { H.until(() => shb.ph === "final" && !shb.fin.ts[0].off || false, 3); for (let i = 0; i < 30; i++) L.update(1 / 60); }
      if ((phase === "leg" || phase === "leg2") && !o.raw) for (let i = 0; i < 30 * 6 && shb.leg && shb.leg.s < shb.leg.S * 0.3; i++) L.update(1 / 60);
      return want(shb);
    },
  };
}
async function bgSetup(page) {
  await satSetup(page); await page.evaluate(shmInstall); await page.evaluate(daInstall); await page.evaluate(teInstall); await page.evaluate(rsInstall); await page.evaluate(jrInstall); await page.evaluate(bgInstall);
}

module.exports = async function shuttleBigChecks({ newPage, check, beat }) {
  beat = beat || (() => {});
  const resize = async (page, w, h) => { await page.setViewportSize({ width: w, height: h }); await page.evaluate(() => window.dispatchEvent(new Event("resize"))); };
  const { page, errors } = await newPage(1024, 768);
  await bgSetup(page);
  await page.waitForFunction(() => { window.__lp.api.setVehicle("shuttle"); return modelState.shuttleOrbiter === "ready" && modelState.shuttleStack === "ready"; }, null, { timeout: 90000, polling: 250 }).catch(() => {});
  const ONLY = process.env.BG_ONLY ? process.env.BG_ONLY.split(",") : null;
  // (the parent's two tiers) what the FAST tier leaves to the nightly, each with why that is safe
  const FAST_SKIP = {};
  const sec = async (label, fn) => {
    if (ONLY && !ONLY.includes(label)) return;
    if (FAST_SKIP[label] && fastSkip("shuttle_big_checks", label, FAST_SKIP[label])) return;
    try { await fn(); } catch (e) { check(`shuttle big ${label}: the section ran to its checks`, false, String(e && e.stack || e).slice(0, 500)); await page.evaluate(() => { window.__satH.up(); window.__lp.api.clearStick(); shm.off = false; mk.noLadder = false; window.__satH.shut(); }).catch(() => {}); }
    beat(label);
  };
  // (the FAST tier: one whole competent big flight on one iPad view; the nightly both screens, seat and chase, and the
  // rotation across three flights in a row)
  const PAIRS = [[1024, 768, true], [1024, 768, false], [820, 1180, false], [820, 1180, true]];
  const pairs = (label, why) => fastSkip("shuttle_big_checks", label + " (three of its four plays)", why) ? PAIRS.slice(0, 1) : PAIRS;
  const PAIRS2 = (label, why) => fastSkip("shuttle_big_checks", label + " (two of its four screen-and-view pairs)", why) ? [PAIRS[0], PAIRS[2]] : PAIRS;

  const ok = await page.evaluate(() => typeof shmBigBegin === "function" && typeof shb === "object" && !!TUNE.shuttle.mission.big);
  check("shuttle big: the big flight is there (shmBigBegin, shb, TUNE.shuttle.mission.big)", ok, String(ok));
  if (!ok) { check("shuttle big: no page errors", errors.length === 0, JSON.stringify(errors.slice(0, 5))); await page.close(); return; }
  const TB = await page.evaluate(() => JSON.parse(JSON.stringify(TUNE.shuttle.mission.big)));

  // ---- BG1. the card; the relaunch ----------------------------------------------------------------------------------
  await sec("BG1", async () => {
    await resize(page, 1024, 768);
    const r = await page.evaluate(() => {
      const L = window.__lp, S = window.__shmH, H = window.__satH, out = {};
      shmCards();
      const cards = [...document.querySelectorAll("#screenMission .missionCard")];
      const big = cards[cards.length - 1];
      out.n = cards.length; out.acts = Object.keys(SHM_MISSIONS).length; out.lastKey = big && big.dataset.m; out.dataN = document.getElementById("screenMission").dataset.n;
      out.text = big ? big.textContent.trim() : "?"; out.textEl = big ? big.querySelectorAll("text").length : -1;
      out.nested = big ? big.querySelectorAll("svg svg").length : 0;
      out.tapped = S.card("big"); out.chosen = shm.chosen; out.stored = localStorage.getItem("lp.mission");
      H.shut(); L.api.setThrottle(true);
      for (let i = 0; i < 12 * 140 && sh.phase !== "orbit"; i++) { if (sh.phase !== "pad" && sh.phase !== "count") L.api.setThrottle(false); L.update(1 / 12); }
      L.api.setThrottle(false); L.update(1 / 60);
      out.flies = shb.on && sh.m && sh.m.key === shb.acts[0] && shb.j === 0;
      // a relaunch: the stored card read back (main.js lpRestoreChoice reads it the same way), a fresh flight
      shm.chosen = null; out.reload = shmLoadChoice();
      H.toOrbit({ chase: true, key: shm.chosen });
      out.fresh = shb.on && shb.j === 0 && sh.m && sh.m.key === shb.acts[0] && sh.m.k.i === 0 && !shb.k.done.some(Boolean);
      shmCards(); out.sel = (document.querySelector('#screenMission .missionCard.sel') || {}).dataset;
      out.sel = out.sel ? out.sel.m : null;
      return out;
    });
    console.log("BG1 THE CARD\n  " + JSON.stringify(r));
    check("shuttle big BG1: the big flight's card is on the mission screen -- one more than the acts, last, its picture three act pictures (nested) on one way, no text in it",
      r.n === r.acts + 1 && r.dataN === String(r.n) && r.lastKey === "big" && r.text === "" && r.textEl === 0 && r.nested >= 3, JSON.stringify(r));
    check("shuttle big BG1: tapped through the card's own path it is chosen and stored (lp.mission \"big\") and his flight is a big flight from its first act",
      r.tapped && r.chosen === "big" && r.stored === "big" && r.flies, JSON.stringify(r));
    check("shuttle big BG1: a relaunch reads the stored card back (lit on the screen) and flies a FRESH big flight from its first act (no act restores mid-way)",
      r.reload === "big" && r.fresh && r.sel === "big", JSON.stringify(r));
  });

  // ---- BG2. whole competent flights ---------------------------------------------------------------------------------
  let FLIGHT = null;
  await sec("BG2", async () => {
    const rows = [];
    for (const [w, h, chase] of pairs("BG2", "one whole competent big flight per change (1024x768, chase); the nightly flies all four screen-and-view pairs")) {
      await resize(page, w, h);
      rows.push(await page.evaluate(([chase, vp]) => {
        const L = window.__lp, A = window.__bgH, H = window.__satH, S = L.state, f0 = Object.assign({}, L.flags);
        A.toOrbit({ chase, p: 0 }); const p0 = shmBigPtr();
        let bangs = 0, nan = 0, houseOff = 0, was = false, legFrames = 0, legOut = 0, camMoved = 0, strips = new Set(), finalTouch = 0, keepOff = 0;
        const real = L.update, cp = new THREE.Vector3(), cq = new THREE.Quaternion();
        L.update = function (dt) {
          const fin = shb.ph === "final" || shb.ph === "hero", held = fin && S.touching;
          if (held) { cp.copy(L.camera.position); cq.copy(L.camera.quaternion); }
          real.call(this, dt);
          if (held && S.touching && (L.camera.position.distanceTo(cp) > 1e-6 || L.camera.quaternion.angleTo(cq) > 1e-6)) camMoved++;
          if (held) finalTouch++;
          if (S.exploding && !was) bangs++; was = S.exploding;
          if (!Number.isFinite(S.x + S.y + S.z)) nan++;
          if (el.skipBtn.classList.contains("hidden") || el.skipBtn.dataset.target !== "house") houseOff++;
          if (shb.ph === "leg" || shb.ph === "arrive") { legFrames++; if (!A.shipIn(40)) legOut++; const s = H.stripState(); strips.add(shb.ph + ":" + (s && s.n + "/" + s.curAt + "/" + s.done + "/" + s.shown)); if (!mk.keep) keepOff++; }
        };
        let r; try { r = A.flight({ look: 1 }); } finally { L.update = real; }
        const f1 = L.flags;
        return { vp, chase, acts: shb.acts.join(), played: r.acts.map(a => a.key + ":" + a.T + (a.fin ? "" : "!")).join(" "), legs: r.legs.map(l => l.T), legIn: r.legs.map(l => l.inFrame + "/" + l.frames), fin: r.fin, T: r.T,
                 actT: r.acts.reduce((s, a) => s + a.T, 0), payoffs: (f1.shmPayoffs || 0) - (f0.shmPayoffs || 0), begins: (f1.shmBegins || 0) - (f0.shmBegins || 0), arrivals: (f1.shmBigArrivals || 0) - (f0.shmBigArrivals || 0),
                 taps: (f1.shmBigTaps || 0) - (f0.shmBigTaps || 0), fins: (f1.shmBigFins || 0) - (f0.shmBigFins || 0), chords: (f1.shmBigChords || 0) - (f0.shmBigChords || 0), sounds: Object.assign({}, shb.sounds),
                 bangs, nan, houseOff, legFrames, legOut, camMoved, finalTouch, keepOff, strips: [...strips], ptr: [p0, shmBigPtr()], assisted: shb.k.assisted.map(a => +a.toFixed(2)), kitAfter: H.kitShown(), keep: mk.keep, drawn: A.drawn() };
      }, [chase, w + "x" + h]));
    }
    await resize(page, 1024, 768);
    FLIGHT = rows[0];
    console.log("BG2 WHOLE FLIGHTS\n" + rows.map(r => "  " + JSON.stringify(r)).join("\n"));
    const NA = TB.acts;
    check(`shuttle big BG2: a competent child's whole big flight by real touches (${rows.map(r => r.vp + (r.chase ? " chase" : " seat")).join(", ")}): its ${NA} acts each through its own entry to its own end, each act's own payoff once, a leg between each two and an arrival each, the star tapped once, the hero's chord, the flight done; none of it by the help`,
      rows.every(r => r.fin && r.played.split(" ").length === NA && !r.played.includes("!") && r.begins === NA && r.payoffs === NA && r.legs.length === NA - 1 && r.arrivals === NA - 1 && r.taps === 1 && r.chords === 1 && r.fins === 1 && r.assisted.every(a => a === 0)),
      JSON.stringify(rows.map(r => ({ vp: r.vp, c: r.chase, fin: r.fin, played: r.played, legs: r.legs, b: r.begins, p: r.payoffs, a: r.arrivals, t: r.taps, ch: r.chords, f: r.fins, as: r.assisted }))));
    check("shuttle big BG2: no bang, nothing not-a-number, the house shown every frame; the sounds once each for their moment (a chime each arrival, a note at the tap, a pop each picture, one chord)",
      rows.every(r => r.bangs === 0 && r.nan === 0 && r.houseOff === 0 && r.sounds.chime === NA - 1 && r.sounds.tap === 1 && r.sounds.pop === NA && r.sounds.chord === 1), JSON.stringify(rows.map(r => [r.bangs, r.nan, r.houseOff, r.sounds])));
    check(`shuttle big BG2: between acts the strip is the flight's own -- its ${NA} acts and the star (${NA + 1} pictures), the act he flies to lit and those done stamped -- and held up (mk.keep) every frame of every leg`,
      rows.every(r => r.keepOff === 0 && r.strips.length >= 1 && r.strips.every(s => { const [ph, v] = s.split(":"); const [n, cur, done, shown] = v.split("/"); return n === String(NA + 1) && shown === "true" && +cur === +done && +cur >= 1 && +cur <= NA - 1; })),
      JSON.stringify(rows.map(r => r.strips)));
    check("shuttle big BG2: his ship in the picture (its middle 40 px in) every frame of every leg and arrival",
      rows.every(r => r.legFrames > 0 && r.legOut === 0), JSON.stringify(rows.map(r => [r.legFrames, r.legOut, r.legIn])));
    check("shuttle big BG2: the camera never moves under his finger in the final (his tap's frames)",
      rows.every(r => r.finalTouch > 0 && r.camMoved === 0), JSON.stringify(rows.map(r => [r.finalTouch, r.camMoved])));
    check("shuttle big BG2: done, the kit let go and nothing of it shown; the constellation (the star, its halo, the lights and the lines) stays in his sky, the hoop and the way gone",
      rows.every(r => !r.keep && !r.kitAfter.strip && !r.kitAfter.layer && r.drawn.includes("star") && r.drawn.includes("light0") && r.drawn.includes("line0") && !r.drawn.includes("hoop") && !r.drawn.includes("dots") && !r.drawn.includes("picture0")),
      JSON.stringify(rows.map(r => [r.keep, r.kitAfter, r.drawn])));
  });

  // ---- BG3. the times; the passive waits ----------------------------------------------------------------------------
  await sec("BG3", async () => {
    await resize(page, 1024, 768);
    const t = await page.evaluate(() => {
      const L = window.__lp, A = window.__bgH, H = window.__satH, r = {};
      // the legs: competent and hands-off, timed from a quick flight's first leg (and its second, from the other side)
      const leg = (mode) => { A.to("leg", { chase: true, raw: true }); const g0 = shb.leg, rec = {}; H.drive(A.legGen({ mode }, rec)); H.up(); return rec.TT; };
      r.legCompetent = leg("competent"); r.legOff = leg("off");
      // the passive waits the flight adds: the arrival to the next act's first target; the act's end into the leg; the
      // last act's end to the star's target; the hero
      A.to("arrive");
      const tA = shb.T; H.until(() => shb.ph === "act" && sh.m && sh.m.k && !sh.m.k.fin && H.targets().some(q => !q.off), 20);
      r.arriveToTarget = +(shb.T - tA).toFixed(2);
      A.to("final");
      r.finToLeg = 0;
      // (the act's end into the leg: the frame its kit finishes the leg begins -- measured on a played act)
      A.toOrbit({ chase: true, p: 2 }); A.stageLast(); { const o = {}; const g = window.__teH.playGen({ look: 0, speed: 8 }, o); let r2 = g.next(); let fT = -1; while (!r2.done || shb.ph !== "leg") { if (!r2.done) { H.apply(r2.value); r2 = g.next(); } L.update(1 / 60); if (fT < 0 && sh.m.k.fin) fT = shb.T; if (shb.ph === "leg") break; if (shb.T > 200) break; } H.up(); r.finToLeg = +(shb.T - fT).toFixed(2); }
      // (the last act's end to the star he can tap)
      A.toOrbit({ chase: true, p: 2 });
      { const g = A.flightGen({ stageLast: true, look: 1e9 }, {}); let fT = -1, sT = -1; for (let v = g.next(); !v.done; v = g.next()) { H.apply(v.value); L.update(1 / 60); if (fT < 0 && shb.j === shb.acts.length - 1 && sh.m.k && sh.m.k.fin) fT = shb.T; if (shb.ph === "final" && !shb.fin.ts[0].off) { sT = shb.T; break; } if (shb.T > 900) break; } H.up(); r.finToStar = +(sT - fT).toFixed(2); }
      const B = TUNE.shuttle.mission.big;
      r.hero = B.final.pay; r.arriveT = B.leg.arriveT;
      r.passive = { arriveToTarget: r.arriveToTarget, finToLeg: r.finToLeg, finToStar: r.finToStar, hero: r.hero };
      r.passiveMax = Math.max(...Object.values(r.passive)); r.cap = B.passiveCapS;
      return r;
    });
    const F = FLIGHT;
    console.log("BG3 THE TIMES\n  " + JSON.stringify(t) + (F ? "\n  whole competent flight " + F.T + " s (acts " + F.actT.toFixed(1) + " s, legs " + F.legs.join(", ") + " s)" : ""));
    check(`shuttle big BG3: a whole competent big flight about five minutes (${F ? F.T : "?"} s: 200 to 420 s), its legs each 8 to 20 s (${F ? F.legs.join(", ") : "?"} s)`,
      !!F && F.T >= 200 && F.T <= 420 && F.legs.every(x => x >= 8 && x <= 20), JSON.stringify(F && { T: F.T, legs: F.legs, played: F.played }));
    check(`shuttle big BG3: a leg is short -- competent ${t.legCompetent} s, hands-off (the ship turns itself and coasts in) ${t.legOff} s: both 8 to 20 s`,
      t.legCompetent >= 8 && t.legCompetent <= 20 && t.legOff >= 8 && t.legOff <= 20 && t.legOff >= t.legCompetent, JSON.stringify(t));
    check(`shuttle big BG3: no passive wait the big flight adds over passiveCapS (${t.cap} s) -- the arrival to the next act's first target (${t.arriveToTarget} s), the act's end into the leg (${t.finToLeg} s), the last act's end to the star (${t.finToStar} s), the hero (${t.hero} s); worst ${t.passiveMax} s`,
      t.passiveMax <= t.cap + 1e-9 && t.arriveToTarget >= 0 && t.finToLeg >= 0 && t.finToStar >= 0, JSON.stringify(t.passive));
  });

  // ---- BG4. the leg: pointing, never timing; nothing fails ----------------------------------------------------------
  await sec("BG4", async () => {
    await resize(page, 1024, 768);
    const r = await page.evaluate(() => {
      const L = window.__lp, A = window.__bgH, H = window.__satH, out = {};
      for (const mode of ["off", "still", "wrong", "up"]) {
        A.to("leg"); const g0 = shb.leg, y0 = sh.look.yaw; const rec = {}; H.drive(A.legGen({ mode }, rec)); H.up();
        out[mode] = { T: rec.T, arrived: shb.ph === "arrive" || (shb.ph === "act" && shb.j === 1), pitch: +rec.pitch.toFixed(2), yawSpan: rec.yaws.length ? +(Math.max(...rec.yaws) - Math.min(...rec.yaws)).toFixed(2) : 0, inFrame: rec.inFrame + "/" + rec.frames, vMin: rec.v.length ? +Math.min(...rec.v.slice(30)).toFixed(2) : null };
      }
      // his drag turns the ship in a leg (right: nose right, the look's yaw down)
      A.to("leg"); { const y0 = sh.look.yaw; H.down(innerWidth / 2, innerHeight / 2); for (let i = 0; i < 20; i++) { H.move(innerWidth / 2 + i * 8, innerHeight / 2); L.update(1 / 60); } out.dragRight = +(sh.look.yaw - y0).toFixed(2); H.up(); }
      // in the arrival his drag turns nothing (the look held: only its own easing home)
      A.to("arrive"); { const y0 = sh.look.yaw, p0 = sh.look.pitch; H.down(innerWidth / 2, innerHeight / 2); for (let i = 0; i < 20; i++) { H.move(innerWidth / 2 + i * 8, innerHeight / 2 - i * 8); L.update(1 / 60); } out.arriveDrag = { yaw: +(sh.look.yaw - y0).toFixed(2), toward0: Math.abs(sh.look.yaw) <= Math.abs(y0) + 1e-6 && Math.abs(sh.look.pitch) <= Math.abs(p0) + 1e-6 }; H.up(); }
      out.minV = TUNE.shuttle.mission.big.leg.vMax * TUNE.shuttle.mission.big.leg.min;
      return out;
    });
    console.log("BG4 THE LEG\n  " + JSON.stringify(r));
    check("shuttle big BG4: nothing he does on a leg fails or stops it -- hands-off, a finger held still, dragged the wrong way, the nose pulled up: each arrives (never slower than the leg's floor), his ship in the picture every frame",
      ["off", "still", "wrong", "up"].every(k => r[k].arrived && r[k].vMin >= r.minV * 0.9 && r[k].inFrame.split("/")[0] === r[k].inFrame.split("/")[1]), JSON.stringify(r));
    check("shuttle big BG4: hands-off the ship turns itself to the way and coasts in; his drag IS the flight control on a leg (right: nose right) and drag up is nose up",
      r.off.yawSpan > 1 && r.dragRight < -1 && r.up.pitch > 1, JSON.stringify(r));
    check("shuttle big BG4: in the arrival his drag turns nothing (the ship's look only eases home)", r.arriveDrag.toward0, JSON.stringify(r.arriveDrag));
  });

  // ---- BG5. the house at every phase ---------------------------------------------------------------------------------
  await sec("BG5", async () => {
    const rows = [];
    for (const [w, h] of [[1024, 768], [820, 1180]]) {
      await resize(page, w, h);
      rows.push(...await page.evaluate(([vp]) => {
        const L = window.__lp, A = window.__bgH, H = window.__satH, out = [];
        for (const phase of ["act2", "leg", "arrive", "final", "hero", "done"]) for (const chase of [false, true]) {
          const got = A.to(phase, { chase });
          if (phase === "hero") for (let i = 0; i < 40; i++) L.update(1 / 60);
          const shown = el.skipBtn && !el.skipBtn.classList.contains("hidden");
          H.press(el.skipBtn); L.update(1 / 60);
          const kit = H.kitShown(), drawn = A.drawn();
          const o = { vp, phase, chase, got, shown, on: shb.on, keep: mk.keep, strip: kit.strip, layer: kit.layer, drawn: drawn.join(","), home: sh.phase !== "orbit" || (sh.m && sh.m.skipped) };
          for (let i = 0; i < 60; i++) L.update(1 / 60);
          o.later = A.drawn().join(",");
          // the next flight: a fresh big flight
          A.toOrbit({ chase, p: shmBigPtr() }); o.fresh = shb.on && shb.j === 0 && sh.m && sh.m.k && sh.m.k.i === 0;
          out.push(o);
        }
        return out;
      }, [w + "x" + h]));
    }
    await resize(page, 1024, 768);
    console.log("BG5 THE HOUSE\n" + rows.map(r => "  " + JSON.stringify(r)).join("\n"));
    check("shuttle big BG5: the house at every phase of a big flight (in an act, a leg, the arrival, the final, the hero, done), the iPad both ways, seat and chase: shown; that frame the flight over, its hold on the kit let go, the kit and every thing of the flight gone (and still gone a second on); the next flight a fresh big flight",
      rows.length === 24 && rows.every(r => r.got && r.shown && !r.on && !r.keep && !r.strip && !r.layer && r.drawn === "" && r.later === "" && r.home && r.fresh), JSON.stringify(rows.filter(r => !(r.got && r.shown && !r.on && !r.keep && !r.strip && !r.layer && r.drawn === "" && r.later === "" && r.home && r.fresh))));
  });

  // ---- BG6. the rotation ----------------------------------------------------------------------------------------------
  await sec("BG6", async () => {
    const r = await page.evaluate(() => {
      const A = window.__bgH, H = window.__satH, L = window.__lp, B = TUNE.shuttle.mission.big, O = shmBigOrder(), n = O.length, out = {};
      // five flights in a row from the start, each full (the pointer moved on `acts` a flight)
      const fl = []; let p = 0, last = null; for (let i = 0; i < n; i++) { fl.push(shmBigPick(p, last)); last = fl[i][0]; p += B.acts; }
      out.flights = fl.map(f => f.join(","));
      const count = {}; for (const f of fl) for (const k of f) count[k] = (count[k] || 0) + 1;
      out.count = count; out.everyAct = O.every(k => count[k] >= 2); out.firstsDiffer = fl.every((f, i) => i === 0 || f[0] !== fl[i - 1][0]);
      out.share = fl.slice(1).map((f, i) => f.filter(k => fl[i].includes(k)).length);
      out.satFirst = fl.every(f => !f.includes(B.first) || f[0] === B.first);
      // a flight left by the house after its first act: the pointer one on
      A.toOrbit({ chase: true, p: 2 }); A.stageLast(); { const g = window.__teH.playGen({ look: 0, speed: 8 }, {}); for (let v = g.next(); !v.done; v = g.next()) { H.apply(v.value); L.update(1 / 60); } H.up(); }
      H.until(() => shb.ph === "leg", 10); H.press(el.skipBtn); L.update(1 / 60);
      out.afterOne = shmBigPtr();
      // and storage that refuses (a full or private store): it still flies
      const real = Storage.prototype.setItem; Storage.prototype.setItem = function () { throw new Error("full"); };
      try { A.toOrbit({ chase: true, p: 0 }); out.refused = shb.on; } finally { Storage.prototype.setItem = real; }
      localStorage.setItem("lp.bigNext", "banana"); out.bad = shmBigPtr();
      localStorage.setItem("lp.bigNext", "99"); out.big = shmBigPtr();
      return out;
    });
    console.log("BG6 THE ROTATION\n  " + JSON.stringify(r) + (FLIGHT ? "\n  the whole flight's pointer " + FLIGHT.ptr.join(" -> ") : ""));
    // (the v244 review, EDITED: two flights in a row never begin with the same act -- the act that would gives way to the
    // next of the cycle, so five full flights no longer fly each act exactly three times)
    check(`shuttle big BG6: the rotation -- five full flights in a row (${r.flights.join(" | ")}): every act comes round at least twice, two flights in a row share at most two acts and never begin with the same one, the satellite first whenever it flies`,
      r.everyAct && r.share.every(s => s <= 2) && r.firstsDiffer && r.satFirst, JSON.stringify(r));
    check("shuttle big BG6: the pointer moved one on for each act DONE -- a whole flight three (BG2's), a flight left after its first act one; a store that refuses still flies; a bad stored pointer reads as the start",
      (!FLIGHT || FLIGHT.ptr[1] === (FLIGHT.ptr[0] + TB.acts) % TB.order.length) && r.afterOne === 3 && r.refused && r.bad === 0 && r.big === 0, JSON.stringify({ r, ptr: FLIGHT && FLIGHT.ptr }));
    if (!fastSkip("shuttle_big_checks", "BG6 three whole flights in a row", "the rotation's picks are checked per change; flying three in a row (about fifteen simulated minutes) is the nightly's")) {
      const s = await page.evaluate(() => {
        const A = window.__bgH, out = []; shmBigStore(0);
        for (let i = 0; i < 3; i++) { A.toOrbit({ chase: true, p: shmBigPtr(), keepFirst: true }); const acts = shb.acts.join(); const f = A.flight({ look: 1 }); out.push({ acts, fin: f.fin, T: f.T, ptr: shmBigPtr() }); }
        return out;
      });
      console.log("BG6 THREE FLIGHTS IN A ROW\n  " + JSON.stringify(s));
      // (the v244 review, EDITED: sharing at most two -- the first act gives way when it would repeat -- and never the same first)
      check("shuttle big BG6 (nightly): three whole flights in a row, each flown to its end, the next picking from where the last stopped: all five acts flown, two in a row sharing at most two and never beginning with the same act",
        s.every(x => x.fin) && new Set(s.flatMap(x => x.acts.split(","))).size === TB.order.length && s.slice(1).every((x, i) => x.acts.split(",").filter(k => s[i].acts.split(",").includes(k)).length <= 2 && x.acts.split(",")[0] !== s[i].acts.split(",")[0]), JSON.stringify(s));
    }
  });

  // ---- BG7. zero text ------------------------------------------------------------------------------------------------
  await sec("BG7", async () => {
    await resize(page, 1024, 768);
    const r = await page.evaluate(() => {
      const A = window.__bgH, out = {};
      const fills = (svg) => new Set([...svg.matchAll(/fill="(#[0-9a-fA-F]{3,6})"/g)].map(m => m[1].toLowerCase())).size;
      out.icons = Object.keys(SHB_ICON).map(k => ({ k, text: /<text|<tspan|<foreignObject/i.test(SHB_ICON[k]), fills: fills(SHB_ICON[k]) }));
      out.card = { text: /<text|<tspan|<foreignObject/i.test(SHB_CARD), fills: fills(SHB_CARD) };
      const words = () => { const t = []; for (const id of ["mkStrip", "mkLayer", "mkGhost"]) { const e = document.getElementById(id); if (e && e.textContent.trim()) t.push(id + ":" + e.textContent.trim().slice(0, 20)); if (e && e.querySelector("text,tspan,foreignObject")) t.push(id + ":<text>"); } return t; };
      A.to("leg"); out.leg = words(); out.legIcons = document.querySelectorAll("#mkStrip .mkIcon").length;
      A.to("final"); out.final = words();
      // a planted word is found
      const e = document.getElementById("mkStrip"), sp = document.createElement("span"); sp.textContent = "GO"; e.appendChild(sp); out.planted = words().length > 0; sp.remove();
      return out;
    });
    console.log("BG7 ZERO TEXT\n  " + JSON.stringify(r));
    check("shuttle big BG7: zero text -- the card, every picture of the flight (the acts', the star's), the kit's strip, layer and ghost in a leg and in the final (a planted word IS found)",
      !r.card.text && r.icons.every(i => !i.text) && r.leg.length === 0 && r.final.length === 0 && r.planted && r.legIcons === TB.acts + 1, JSON.stringify(r));
    check("shuttle big BG7: no picture of the flight a bare outline (each filled in two colours or more, so none reads as a letter or a digit)",
      r.card.fills >= 3 && r.icons.every(i => i.fills >= 2), JSON.stringify(r.icons));
  });

  // ---- BG8. the streams -------------------------------------------------------------------------------------------------
  await sec("BG8", async () => {
    const r = await page.evaluate(() => {
      const A = window.__bgH, H = window.__satH, L = window.__lp, out = { draws: {} };
      const names = ["shmBigBegin", "shmBigFrame", "shmBigPose", "shmBigLegBegin", "shmBigFinalBegin", "shmBigNextAct", "shmBigOff", "shmBigDraw"];
      const orig = {}, R = Math.random; let inBig = 0, n = 0;
      Math.random = function () { if (inBig) { n++; if (!out.stack) out.stack = new Error().stack.split("\n").slice(1, 8).join(" | "); } return R.apply(this, arguments); };
      for (const k of names) { orig[k] = window[k]; window[k] = function () { inBig++; try { return orig[k].apply(this, arguments); } finally { inBig--; } }; }
      // (an act begun by the flight draws on its own account: its own checks judge its streams)
      orig.shmStartAct = window.shmStartAct; window.shmStartAct = function () { const was = inBig; inBig = 0; try { return orig.shmStartAct.apply(this, arguments); } finally { inBig = was; } };
      names.push("shmStartAct");
      try {
        // (the acts' own draws inside the next act's start are the act's own stream's business, checked by its checks;
        // shmBigNextAct begins it: counted apart)
        A.to("final"); const g = A.finalGen({ look: 0 }, {}); for (let v = g.next(); !v.done; v = g.next()) { H.apply(v.value); L.update(1 / 60); } H.up(); H.tick(300);
        out.nAll = n;
      } finally { for (const k of names) window[k] = orig[k]; Math.random = R; }
      // the build on its own stream: a fresh build draws nothing from the page's
      const old = shb.built; let m = 0; const R2 = Math.random; Math.random = function () { m++; return R2.apply(this, arguments); };
      let nb; try { shb.built = null; nb = shmBigEnsure(); } finally { Math.random = R2; }
      for (const [, o] of nb.things) { o.parent && o.parent.remove(o); } shb.built = old;
      out.build = m;
      return out;
    });
    console.log("BG8 THE STREAMS\n  " + JSON.stringify(r));
    check("shuttle big BG8: the streams -- the big flight's own code draws nothing from the page's Math.random through a quick flight's legs, arrivals and final; its build on its own stream (a fresh build: none)",
      r.nAll === 0 && r.build === 0, JSON.stringify(r));
  });

  // ---- BG9. the cues; the star's touch ---------------------------------------------------------------------------------
  await sec("BG9", async () => {
    const rows = [];
    for (const [w, h, chase] of PAIRS2("BG9", "the leg's cue and the star's touch law: landscape in chase and portrait from the seat per change")) {
      await resize(page, w, h);
      rows.push(await page.evaluate(([vp, chase]) => {
        const L = window.__lp, A = window.__bgH, H = window.__satH, K = TUNE.shuttle.mission.kit, F = TUNE.shuttle.mission.big.final, o = { vp, chase };
        A.to("leg", { chase }); let frames = 0, cue = 0, onScreen = 0;
        while (shb.ph === "leg" && frames < 60 * 30) { L.update(1 / 60); if (shb.ph !== "leg") break; frames++; const c = mk.cue; if (c && c.kind === "along" && c.track) { cue++; if (c.track.pts) onScreen++; } }
        o.leg = { frames, cue, onScreen };
        // the ghost at the help's third rung (a leg left alone with his finger off the way: the help's clock runs)
        A.to("leg", { chase }); shb.k.idle = K.ladder.t3 + 0.1; L.update(1 / 60); o.ghost = !!mk.ghostOn; o.hoopStrong = shb.k.lvl >= 1;
        // the star
        A.to("final", { chase });
        const f = shb.fin, t = shmBigFinalTs()[0], B = shb.built, r = shmRectPx(false);
        const starR = (0.45 + 9 / 256 / 2) * F.starPx * f.k * 1.06;   // (the star's drawn points and line, at its pulse's largest)
        const P = K.pulse, ringMin = (Math.max(mkHitR(), t.r) - K.ring.width / 2) * (1 - P.strong), ringMax = (Math.max(mkHitR(), t.r) + K.ring.width / 2) * (1 + P.strong);
        const picNear = f.ringPx - F.picPx / 2 * f.k;
        // a finger on each of the star's five points (and its middle) finds it
        const tips = [-1, 0, 1, 2, 3, 4].map(i => i < 0 ? [t.x, t.y] : [t.x + Math.cos(-Math.PI / 2 + i * 2 * Math.PI / 5) * 0.45 * F.starPx * f.k, t.y + 4 / 256 * F.starPx * f.k + Math.sin(-Math.PI / 2 + i * 2 * Math.PI / 5) * 0.45 * F.starPx * f.k]);
        o.star = { t: { x: Math.round(t.x), y: Math.round(t.y), r: +t.r.toFixed(1) }, k: +f.k.toFixed(3), starR: +starR.toFixed(1), ringMin: +ringMin.toFixed(1), ringMax: +ringMax.toFixed(1), picNear: +picNear.toFixed(1),
                   tipsHit: tips.every(([x, y]) => mkNearest([t], x, y) === 0), inRect: t.x - t.r >= r.x0 - 1 && t.x + t.r <= r.x1 + 1 && t.y - t.r >= r.y0 - 1 && t.y + t.r <= r.y1 + 1,
                   picsIn: B.pics.slice(0, shb.acts.length).every(p => { const q = H.px(p.position); const s = F.picPx * f.k / 2; return !q.off && q.x - s >= r.x0 - 2 && q.x + s <= r.x1 + 2 && q.y - s >= r.y0 - 2 && q.y + s <= r.y1 + 2; }),
                   cue: mk.cue && mk.cue.kind, ringShown: !!document.querySelector("#mkLayer") };
        // the help's last rung taps it with him
        mk.noLadder = false; shb.k.idle = K.ladder.t4; let n = 0; while (shb.ph === "final" && n++ < 60 * 4) L.update(1 / 60); o.assist = shb.ph === "hero" ? +(n / 60).toFixed(2) : -1;
        return o;
      }, [w + "x" + h, chase]));
    }
    await resize(page, 1024, 768);
    console.log("BG9 THE CUES\n" + rows.map(r => "  " + JSON.stringify(r)).join("\n"));
    check("shuttle big BG9: a leg's cue (the kit's track, with its chevrons, to the hoop -- or toward it from the middle when the hoop is off the picture) drawn every frame of the leg; the ghost at the help's third rung, the hoop pulsing harder from its first",
      rows.every(r => r.leg.frames > 0 && r.leg.cue === r.leg.frames && r.leg.onScreen > 0 && r.ghost && r.hoopStrong), JSON.stringify(rows.map(r => [r.leg, r.ghost, r.hoopStrong])));
    check("shuttle big BG9: the final's star -- its tap area covers the whole star (a finger on each point finds it), its ring never on it (smallest pulse) nor on the pictures round it (largest), all of it in the picture he can see; its cue the tap's; the help's last rung taps it with him",
      rows.every(r => r.star.tipsHit && r.star.ringMin > r.star.starR && r.star.ringMax < r.star.picNear && r.star.inRect && r.star.picsIn && r.star.cue === "tap" && r.assist > 0), JSON.stringify(rows.map(r => [r.vp, r.chase, r.star, r.assist])));
  });

  // ---- BG10. nothing of the flight covers his orbiter -------------------------------------------------------------------
  await sec("BG10", async () => {
    const rows = [];
    // (in chase, where his whole orbiter is drawn: from the seat it is the window he looks out of, and nothing covers it)
    for (const [w, h, chase] of [PAIRS[0], PAIRS[3]]) {
      await resize(page, w, h);
      rows.push(...await page.evaluate(([vp, chase]) => { try {
        const L = window.__lp, A = window.__bgH, H = window.__satH, J = window.__jrH, out = [];
        // (the read draws every mesh with one material, which r128 cannot do for an INSTANCED mesh: the world's few --
        // living things far below, never between the camera and his orbiter in orbit -- are left out, and said how many;
        // the flight's own dots are stood in for by one plain mesh each, where each is drawn)
        const read = (tag) => {
          H.pose();
          const B = shb.built, vis = (x) => { for (let p = x; p; p = p.parent) if (!p.visible) return false; return true; };
          const world = []; L.scene.traverse(x => { if (x.isInstancedMesh && x !== B.dots && vis(x)) world.push(x); });
          const made = [], dotsOn = B.dots.visible;
          if (dotsOn) { const m4 = new THREE.Matrix4(); for (let i = 0; i < B.dots.count; i++) { B.dots.getMatrixAt(i, m4); const d = new THREE.Mesh(B.dots.geometry, new THREE.MeshBasicMaterial()); m4.decompose(d.position, d.quaternion, d.scale); L.scene.add(d); d.updateMatrixWorld(true); made.push(d); } B.dots.visible = false; }
          world.forEach(x => { x.visible = false; });
          try { read0(tag, world.length, made); } catch (e) { throw new Error(tag + ": " + e.message); }
          finally { world.forEach(x => { x.visible = true; }); made.forEach(d => { L.scene.remove(d); d.material.dispose(); }); B.dots.visible = dotsOn; }
        };
        // the share of each point drawn by `objs` drawn over everything (no depth): sprites as their bright cores' discs
        const overAt = (objs, pts) => {
          if (!objs.length) return pts.map(() => 0);
          const R = L.renderer, S = L.scene, cam = L.camera, LY = 29, Wd = innerWidth, Ht = innerHeight;
          if (!A.__ort || A.__ort.width !== Wd || A.__ort.height !== Ht) { A.__ort = new THREE.WebGLRenderTarget(Wd, Ht); A.__owh = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, depthTest: false }); }
          const ms = J.proxies(objs.filter(o => o.isSprite)).concat(objs.filter(o => !o.isSprite && o.isMesh));
          const keep = { mask: cam.layers.mask, ov: S.overrideMaterial, bg: S.background, fog: S.fog, ac: R.autoClear, rt: R.getRenderTarget(), cc: R.getClearColor(new THREE.Color()), ca: R.getClearAlpha() };
          const spr = objs.filter(o => o.isSprite); spr.forEach(o => { o.visible = false; });
          const px = new Uint8Array(5 * 5 * 4), out = [];
          try {
            cam.updateMatrixWorld(true); S.background = null; S.fog = null; R.setClearColor(0x000000, 1); R.setRenderTarget(A.__ort); cam.layers.set(LY);
            ms.forEach(x => x.layers.enable(LY)); S.overrideMaterial = A.__owh; R.autoClear = true; R.clear(); R.render(S, cam);
            for (const [x, y] of pts) { const X = Math.max(0, Math.min(Wd - 5, Math.round(x) - 2)), Y = Math.max(0, Math.min(Ht - 5, Ht - Math.round(y) - 3)); R.readRenderTargetPixels(A.__ort, X, Y, 5, 5, px); let n = 0; for (let i = 0; i < px.length; i += 4) if (px[i] > 127) n++; out.push(n / 25); }
          } finally {
            ms.forEach(x => x.layers.disable(LY)); spr.forEach(o => { o.visible = true; }); J.unproxy();
            cam.layers.mask = keep.mask; S.overrideMaterial = keep.ov; S.background = keep.bg; S.fog = keep.fog; R.autoClear = keep.ac; R.setRenderTarget(keep.rt); R.setClearColor(keep.cc, keep.ca);
          }
          return out;
        };
        const read0 = (tag, nBad, extra) => {
          const orb = L.vehicleModel.userData.orb; const box = H.boxPx(H.outlineObb(orb));
          const x0 = Math.max(2, box.x0), x1 = Math.min(innerWidth - 2, box.x1), y0 = Math.max(2, box.y0), y1 = Math.min(innerHeight - 2, box.y1), pts = [];
          for (let i = 0; i < 15; i++) for (let j = 0; j < 11; j++) pts.push([x0 + (x1 - x0) * (i + 0.5) / 15, y0 + (y1 - y0) * (j + 0.5) / 11]);
          const B = shb.built, mine = B.things.map(([, o]) => o).filter(o => o.visible).concat(extra);
          const vis = mine.map(o => o.visible);
          mine.forEach(o => { o.visible = false; });
          const alone = J.pixAt([orb], pts);
          mine.forEach((o, i) => { o.visible = vis[i]; });
          // (what is drawn OVER all else -- the final's constellation, depthTest off -- is read as it is drawn: on top)
          const top = mine.filter(o => o.material && o.material.depthTest === false), under = mine.filter(o => !top.includes(o));
          top.forEach(o => { o.visible = false; });
          const prox = J.proxies(under.filter(o => o.isSprite)); const sprites = under.filter(o => o.isSprite); sprites.forEach(o => { o.visible = false; });
          let withAll; try { withAll = J.pixAt([orb], pts); } finally { sprites.forEach(o => { o.visible = true; }); J.unproxy(); top.forEach(o => { o.visible = true; }); }
          const over = overAt(top, pts);
          let a = 0, b = 0; for (let i = 0; i < pts.length; i++) { a += alone[i]; b += Math.min(alone[i], withAll[i], 1 - over[i]); }
          out.push({ vp, chase, tag, hid: a > 0 ? +(1 - b / a).toFixed(3) : 0, px: +a.toFixed(1), drawn: A.drawn().length, left: nBad });
        };
        A.to("leg", { chase }); read("mid-leg");
        for (let i = 0; i < 60 * 20 && shb.ph === "leg" && shb.leg.sHoop - shb.leg.s > 60; i++) { H.down(innerWidth / 2, innerHeight / 2); L.update(1 / 60); } H.up(); read("hoop near");
        A.to("final", { chase }); read("final");
        { const g = A.finalGen({ look: 0 }, {}); for (let v = g.next(); !v.done; v = g.next()) { H.apply(v.value); L.update(1 / 60); } H.up(); }
        const F = TUNE.shuttle.mission.big.final; H.until(() => shb.fin.heroT >= F.windT + shb.acts.length * F.popEvery + F.lineT + 0.1, 6); read("chord");
        H.until(() => shb.ph === "done", 6); L.update(1 / 60); read("done");
        // a planted box over the orbiter IS found
        { const orb = L.vehicleModel.userData.orb, bx = new THREE.Mesh(new THREE.BoxGeometry(400, 400, 1), new THREE.MeshBasicMaterial()); bx.position.copy(L.camera.position).add(new THREE.Vector3(0, 0, -1).applyQuaternion(L.camera.quaternion).multiplyScalar(5)); bx.quaternion.copy(L.camera.quaternion);
          const B = shb.built; B.things.push(["planted", bx]); L.scene.add(bx); bx.updateMatrixWorld(true); try { read("planted"); } finally { B.things.pop(); L.scene.remove(bx); }
          // and a sprite drawn over all else (as the constellation is) on his ship IS found
          const sp = new THREE.Sprite(new THREE.SpriteMaterial({ depthTest: false, transparent: true })); sp.position.copy(sh.P); sp.scale.setScalar(500);
          B.things.push(["plantedTop", sp]); L.scene.add(sp); sp.updateMatrixWorld(true); try { read("planted-top"); } finally { B.things.pop(); L.scene.remove(sp); } }
        return out;
      } catch (e) { throw new Error(String(e.stack).slice(0, 900)); } }, [w + "x" + h, chase]));
    }
    await resize(page, 1024, 768);
    console.log("BG10 THE COVER\n" + rows.map(r => "  " + JSON.stringify(r)).join("\n"));
    const real = rows.filter(r => !r.tag.startsWith("planted")), planted = rows.filter(r => r.tag.startsWith("planted"));
    check("shuttle big BG10: nothing of the big flight covers his orbiter by more than 12% (both faces drawn; glows as their bright cores; in chase, the iPad both ways) -- mid-leg, the hoop near, the final, the hero's chord, done -- and a box planted over it, and a sprite drawn over all else on it, ARE found",
      real.length > 0 && real.every(r => r.px > 0 && r.hid <= 0.12) && planted.length > 0 && planted.every(r => r.hid > 0.5), JSON.stringify(rows));
  });

  // ---- BG12 (the v244 review). every leg of every rotation: his DRAWN orbiter never hidden by anything (an act's
  // leftovers above all) by more than 12%; what an act left gone within about a second of the leg's start --------------
  await sec("BG12", async () => {
    const nightly = !fastSkip("shuttle_big_checks", "BG12 rotation 4 and the portrait screen", "rotations 0 to 3 in landscape chase per change: every act ends before a leg in them (rotation 4 adds no act-to-leg pair they lack but the jetride's into the dock's)");
    const runs = nightly ? [[1024, 768, [0, 1, 2, 3, 4]], [820, 1180, [0, 1, 2, 3, 4]]] : [[1024, 768, [0, 1, 2, 3]]];
    const rows = [];
    for (const [w, h, ps] of runs) {
      await resize(page, w, h);
      rows.push(...await page.evaluate(([vp, ps]) => {
        const L = window.__lp, A = window.__bgH, H = window.__satH, out = [];
        for (const p of ps) {
          shmBigStore(p); try { localStorage.removeItem("lp.bigFirst"); } catch (e) {}
          H.toOrbit({ chase: true, key: "big" });
          const acts = shb.acts.join(), legs = [];
          const g = A.flightGen({ stageLast: true, look: 0 }, {});
          let f = 0, leg = null, guard = 0;
          for (let v = g.next(); !v.done && guard++ < 60 * 900; v = g.next()) {
            H.apply(v.value); L.update(1 / 60);
            const onLeg = shb.ph === "leg" || shb.ph === "arrive";
            if (onLeg && !leg) { leg = { after: shb.acts[shb.j], max: 0, at: -1, n: 0, left1: null, T0: shb.T }; legs.push(leg); f = 0; }
            if (!onLeg && leg) { leg = null; }
            if (leg) {
              if (f++ % 6 === 0) { const r = A.orbHidden(); leg.n++; if (r.hid > leg.max) { leg.max = r.hid; leg.at = +(shb.T - leg.T0).toFixed(2); } }
              if (leg.left1 === null && shb.T - leg.T0 >= 1.2) leg.left1 = A.actsDrawn().filter(n => !n.startsWith("jetride.astronaut") || true);
            }
            if (shb.ph === "done") break;
          }
          H.up();
          out.push({ vp, p, acts, done: shb.ph === "done", legs: legs.map(l => ({ after: l.after, max: l.max, at: l.at, n: l.n, left: l.left1 })) });
        }
        return out;
      }, [w + "x" + h, ps]));
    }
    await resize(page, 1024, 768);
    console.log("BG12 THE LEGS' COVER\n" + rows.map(r => "  " + JSON.stringify(r)).join("\n"));
    check(`shuttle big BG12 (the v244 review): every leg of rotations ${[...new Set(rows.map(r => r.p))].join(", ")} (${[...new Set(rows.map(r => r.vp))].join(", ")}, chase): his DRAWN orbiter never hidden by anything else by more than 12% (sampled every tenth of a second, both faces)`,
      rows.length > 0 && rows.every(r => r.done && r.legs.length === 2 && r.legs.every(l => l.n > 0 && l.max <= 0.12)), JSON.stringify(rows.map(r => ({ vp: r.vp, p: r.p, acts: r.acts, done: r.done, legs: r.legs.map(l => [l.after, l.max, l.at]) }))));
    check("shuttle big BG12 (the v244 review): 1.2 s into every leg nothing the act before it built is still drawn in the world (the station and all on it, the telescope and its picture, the satellites, the astronaut and the rest)",
      rows.every(r => r.legs.every(l => Array.isArray(l.left) && l.left.length === 0)), JSON.stringify(rows.map(r => ({ p: r.p, legs: r.legs.map(l => [l.after, l.left]) }))));
  });

  // ---- BG13 (the v244 review). the house at every phase: nothing of ANY act drawn ---------------------------------------
  await sec("BG13", async () => {
    const r = await page.evaluate(() => {
      const L = window.__lp, A = window.__bgH, H = window.__satH, out = [];
      for (const [phase, p] of [["act2", 2], ["leg", 2], ["leg", 1], ["leg", 0], ["arrive", 2], ["final", 2], ["hero", 2], ["done", 2], ["act1", 2]]) {
        const got = A.to(phase, { chase: true, p, actT: 1.5 });
        H.press(el.skipBtn); L.update(1 / 60);
        const now = A.actsDrawn();
        for (let i = 0; i < 60; i++) L.update(1 / 60);
        out.push({ phase, p, got, now, later: A.actsDrawn() });
      }
      return out;
    });
    console.log("BG13 THE HOUSE: ANY ACT LEFT\n" + r.map(x => "  " + JSON.stringify(x)).join("\n"));
    check("shuttle big BG13 (the v244 review): the house pressed in a big flight -- in an act, on a leg after the telescope, the dock and the satellite, the arrival, the final, the hero, done -- and that frame nothing ANY act built is still drawn in the world, nor a second on",
      r.every(x => x.got && x.now.length === 0 && x.later.length === 0), JSON.stringify(r.filter(x => !(x.got && x.now.length === 0 && x.later.length === 0))));
  });

  // ---- BG14 (the v244 review). two flights in a row never begin with the same act; each act's strip its own -------------
  await sec("BG14", async () => {
    const r = await page.evaluate(() => {
      const A = window.__bgH, H = window.__satH, L = window.__lp, B = TUNE.shuttle.mission.big, out = { bad: [], runs: 0 };
      // every start of the cycle x every way of leaving (after 1, 2 or 3 acts done) for six flights in a row, as the game
      // keeps it (the pointer moved on by acts done; the first act remembered)
      const ways = []; for (let a = 1; a <= 3; a++) for (let b = 1; b <= 3; b++) for (let c = 1; c <= 3; c++) ways.push([a, b, c, a, b, c]);
      for (let p0 = 0; p0 < 5; p0++) for (const w of ways) {
        let p = p0, last = null; const firsts = [];
        for (const doneN of w) { const acts = shmBigPick(p, last); firsts.push(acts[0]); if (last !== null && acts[0] === last) out.bad.push({ p0, w: w.join(""), firsts: firsts.join(",") }); last = acts[0]; p += Math.min(doneN, acts.length); }
        out.runs++;
      }
      out.reviewCase = (() => { let p = 3, last = null; const f = []; for (let i = 0; i < 3; i++) { const a = shmBigPick(p, last); f.push(a[0]); last = a[0]; p += 1; } return f; })();
      // as the game does it: a flight begun, left after its first act, the next begun
      shmBigStore(3); try { localStorage.removeItem("lp.bigFirst"); } catch (e) {}
      const real = []; for (let i = 0; i < 3; i++) { A.toOrbit({ chase: true, p: shmBigPtr(), keepFirst: true }); real.push(shb.acts.join()); A.stageLast(); const g = A.actGen({ act: { look: 0 } }, []); for (let v = g.next(); !v.done; v = g.next()) { H.apply(v.value); L.update(1 / 60); } H.up(); H.until(() => shb.ph === "leg", 5); H.press(el.skipBtn); L.update(1 / 60); }
      out.real = real;
      // each act's strip at its start inside a flight: its own, nothing stamped, its first picture lit
      out.strips = [];
      for (const [ph, p] of [["act1", 2], ["act2", 2], ["act3", 2], ["act2", 0], ["act3", 0]]) { A.to(ph, { chase: true, p, actT: 0.6 }); const s = H.stripState(); out.strips.push({ ph, p, act: sh.m.key, i: sh.m.k.i, kdone: sh.m.k.done.filter(Boolean).length, s, rows: sh.m.k.rows.length }); }
      return out;
    });
    console.log("BG14 FIRSTS AND STRIPS\n  " + JSON.stringify(r));
    check(`shuttle big BG14 (the v244 review): two flights in a row never begin with the same act -- every start of the cycle and every way of leaving early or not, six flights in a row (${r.runs} runs; the review's case, rotation 3 left after one act three times: ${r.reviewCase.join(", ")}; as the game flies it: ${r.real.map(a => a.split(",")[0]).join(", ")})`,
      r.bad.length === 0 && r.real.every((a, i) => i === 0 || a.split(",")[0] !== r.real[i - 1].split(",")[0]), JSON.stringify({ bad: r.bad.slice(0, 5), real: r.real, review: r.reviewCase }));
    check("shuttle big BG14 (the v244 review): each act's strip at its start inside a big flight is its own -- all its pictures, nothing stamped done, its first lit (the flight's stamps never leak into it)",
      r.strips.every(x => x.i === 0 && x.kdone === 0 && x.s && x.s.n === x.rows && x.s.done === 0 && x.s.curAt === 0 && x.s.cur === 1), JSON.stringify(r.strips));
  });

  // ---- BG11. leaving ---------------------------------------------------------------------------------------------------
  await sec("BG11", async () => {
    const r = await page.evaluate(() => {
      const L = window.__lp, A = window.__bgH, H = window.__satH, out = {};
      const got = A.to("leg", { chase: true }); L.api.setVehicle("prop"); L.update(1 / 60); L.update(1 / 60);
      out.reset = { got, veh: L.state.vehicleKey, phase: sh.phase, on: shb.on, keep: mk.keep, drawn: A.drawn().join(","), kit: H.kitShown() };
      A.to("final", { chase: true }); L.api.setVehicle("car"); L.update(1 / 60);
      out.reset2 = { on: shb.on, keep: mk.keep, drawn: A.drawn().join(","), kit: H.kitShown() };
      L.api.setVehicle("shuttle");
      return out;
    });
    console.log("BG11 LEAVING\n  " + JSON.stringify(r));
    check("shuttle big BG11: leaving for another vehicle mid-leg and at the final: the flight over, the kit let go and hidden, nothing of it drawn",
      [r.reset, r.reset2].every(x => !x.on && !x.keep && x.drawn === "" && !x.kit.strip && !x.kit.layer), JSON.stringify(r));
  });

  check("shuttle big: no page errors", errors.length === 0, JSON.stringify(errors.slice(0, 5)));
  await page.close();
};
module.exports.bgInstall = bgInstall;
module.exports.bgSetup = bgSetup;
