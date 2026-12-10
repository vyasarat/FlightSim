"use strict";
// THE SHUTTLE'S SECOND MISSION (v237): DOCK WITH THE STATION. A station hangs over the open bay; a collar stands up out
// of it; his drag SLIDES the ship under the station -- a drawn offset of the model only -- until the collar's ring is
// inside the hoop under the port; a lifted finger there (or held, or hands-off after the parent's 25 s) and the ship
// rises the last metres by itself, the collar meets the port, the station lights up end to end. Checked the way he plays
// it, against the plan's amendments (A1-A9) and the folded-in Q-43 items:
//   DK1  hands-off, both views, portrait and landscape: the steps in order, the payoff once, by the assist, inside the
//        TUNE bound, no touch; 30 s on the offset exactly zero; the passive time (A9)
//   DKT  zero text through every step
//   DK2  (A2) the slide is a drawn offset: his drag moves the collar the drag's way on the screen while the hoop and the
//        port hold still, four screens, both views, the ship's look turned first, across a view switch (Q-43 k); sh.P and
//        sh.V the same as a flight with no mission frame for frame
//   DK3  (A1) per start, both views: a full drag held 10 s toward the hoop comes to rest inside and docks by "hold"
//   DK4  (A3) green exactly when the ring is inside the hoop, on the screen, four screens, both views, three starts
//   DK5  (A4) the framing: the collar's ring, the hoop and the port in the clear rect, the ring unoccluded; at the
//        payoff the whole station and every lit window inside it
//   DK6  (A5) the station is the rocket's look: never two drawn, the real one put back; no button added or taken
//   DK7  (A6) the house at six steps: the offset eased out (never a jump), zero when the burn starts, the way home the
//        same as with no mission; a bang mid-dock leaves nothing
//   DK8  (A8) nothing of the ship ever inside the station -- every start, the clamps, the assist, the join, six skips;
//        a planted pose IS found -- and never a solid
//   DK9  (A9) a lift outside docks nothing until it docks by itself; a drag in the join changes nothing; a finger held
//        through the join is ignored until it lifts
//   DK10 (v238, EDITED: the card is the mission) the same card twice flies it twice, then the other, then a flight after a
//        landing with no picker, and across a reload; the starts never repeat
//   DK11 nothing accumulates (three docks, and the two missions alternating); DK12 the sounds once each, by origin
//   DK13 the streams: nothing drawn from the page's, rnd() or shRnd; the dock's build draws nothing of shmRnd (the
//        satellite's spots unmoved)
//   DK14 the seat's window: what he needs above the dash in every step it shows (R4), the house back after (R4b), the
//        next mission's window after a skipped dock (R4c), shut on a press (R4d)
//   DK15 (Q-43 b) Tower Bridge shutting is heard only near London
//   DK16 a noisy finger on six seeds: no bang, each docks
//   (r2, the reviewers' second round) DK3 also on the phone and the plain directions resting in their corners; DK5 the
//        ring seen whole and apart from the port over EVERY reachable slide position; DK8 the sweep's shapes read from TUNE
//        and proved to hold the built station; DK17 the way home whole (completed, skipped, the next flight); DK18 a drag
//        after the join changes nothing of the picture and sweeps nothing through the station
const { shmInstall } = require("./shuttle_mission_checks.js");
const { makeFinger } = require("./noisy_drive.js");

function dkInstall() {
  const L = window.__lp, H = window.__shmH;
  if (window.__dkH) return;
  const V = THREE.Vector3;
  const D = window.__dkH = {
    // a fresh dock flight to the first frame of orbit, its start `k` (staged as the mission begins: the station has only
    // just appeared) -- or as drawn when k is undefined
    toOrbit(o) {
      o = Object.assign({ chase: true }, o || {});
      const r = H.toOrbit({ chase: o.chase, key: "dock", noSpawn: o.noSpawn });
      if (o.k !== undefined && sh.m && sh.m.key === "dock") { sh.m.k = o.k; shm.lastStart = o.k; }
      return r;
    },
    toStep(step, maxT, each) { return H.until(() => sh.m && sh.m.step === step, maxT || 60, each); },
    B() { return shm.built.dock; },
    T() { return shmDockT(sh.m.k); },
    // world places: the collar ring's centre as drawn (offset in), the hoop's, the port's
    ringW(m) { m = m || sh.m; return shmWorld(shmDockRing(m.ext, new V()).add(new V(m.lat, m.oy, -m.fore)), new V()); },
    hoopW() { return shmWorld(shmDockHoop(sh.m.k, new V()), new V()); },
    portW() { return D.B().station.position.clone(); },
    // the ring's outline (n points, its outer edge) and the hoop's (its middle line, at radius rr), in the ship's plane
    circle(c, r, n) { const out = [], ax = new V(1, 0, 0).applyQuaternion(sh.Q), az = new V(0, 0, 1).applyQuaternion(sh.Q), s = shScale(); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; out.push(c.clone().addScaledVector(ax, Math.cos(a) * r * s).addScaledVector(az, Math.sin(a) * r * s)); } return out; },
    px(p) { L.camera.updateMatrixWorld(); const q = p.clone().project(L.camera); return { x: (q.x + 1) / 2 * innerWidth, y: (1 - q.y) / 2 * innerHeight, z: q.z, nx: q.x, ny: q.y }; },
    inPoly(p, poly) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a.y > p.y) !== (b.y > p.y) && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x) c = !c; } return c; },
    // the drawn hoop's radius (game m) this frame, as shmDockPose draws it
    hoopR() { const H2 = TUNE.shuttle.mission.dock.hoop, green = sh.m.inside || sh.m.step === "join"; return D.B().hoopRing.scale.x / shScale() * (green ? 1 : 1); },
    flags() { const f = L.flags; return { begins: f.shmBegins || 0, releases: f.shmReleases || 0, payoffs: f.shmPayoffs || 0, skips: f.shmSkips || 0, homes: f.shuttleHomes || 0, bangs: f.shuttleBangs || 0 }; },
    // the plain direction on the screen from the collar's ring toward the hoop, as a stick
    // his finger's way: straight at the hoop on his screen, a full drag (the stick's length 1)
    plain() { const a = D.px(D.ringW()), b = D.px(D.hoopW()), dx = b.x - a.x, dy = b.y - a.y, n = Math.hypot(dx, dy) || 1; return { stick: [+(dx / n).toFixed(4), +(-dy / n).toFixed(4)], ratio: +(Math.min(Math.abs(dx), Math.abs(dy)) / Math.max(1, Math.abs(dx), Math.abs(dy))).toFixed(2) }; },
    // the hands-off bound from TUNE: the doors, the wait, the close, the first wait, the longest coast in, the settle, the join
    bound() {
      const T = TUNE.shuttle, K = T.mission.dock, S = K.slide;
      return T.doorsAfter + T.doorsT + K.startAfter + K.closeT + S.firstWait + Math.max(S.lat, S.fore) / S.assistRate + S.settle + K.joinT + 1;
    },
    offW() { return L.vehicleModel.position.clone().sub(sh.P); },
    stepTo(n) { for (let i = 0; i < n; i++) L.update(1 / 60); },
    // (r2) the station's shapes for the sweeps, in its own frame (raw metres, the port's middle at 0) -- read from TUNE,
    // the numbers the builder reads (and `covers` proves every vertex of the built hull and port lies in them)
    prims() {
      const S = TUNE.shuttle.mission.dock.station, M = S.model, k = S.scale, coreY = S.tunnel + M.coreUp * k;
      const p = [{ n: "tunnel", cyl: [S.tunnelR, S.portTube, S.tunnel] }, { n: "core", cyl: [M.coreR * k, coreY - M.coreLen * k / 2, coreY + M.coreLen * k / 2] }, { n: "port", tor: [S.portR, S.portTube] }];
      for (const sy of [-M.armY, M.armY]) {
        p.push({ n: "arm", box: [0, coreY + sy * k, 0, M.armLen * k / 2, M.armH * k / 2, M.armD * k / 2] });
        for (const sx of [-M.panelX, M.panelX]) p.push({ n: "panel", box: [sx * k, coreY + sy * k, 0, M.panelW * k / 2, M.panelH * k / 2, M.panelD * k / 2] });
      }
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
    // every vertex of the built hull (and of the port's ring) inside the sweep's shapes: the sweep judges the shape drawn
    covers() {
      const B = D.B(), prims = D.prims(), v = new V();
      let n = 0, out = 0, first = null;
      const pa = B.hull.geometry.attributes.position;
      for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i); n++; if (!D.inPrims(v, prims, 1e-3)) { out++; first = first || v.toArray().map(x => +x.toFixed(2)); } }
      const lp = B.lights.geometry.attributes.position, rg = B.lightRange[B.nWin];
      for (let i = rg[0]; i < rg[0] + rg[1]; i++) { v.fromBufferAttribute(lp, i); n++; if (D.inPrims(v, [prims[2]], 1e-3) !== "port") { out++; first = first || v.toArray().map(x => +x.toFixed(2)); } }
      return { n, out, first };
    },
    // the ship as drawn (every vertex of every drawn mesh of his model: the orbiter, the fin, the doors, the collar)
    // against the station's shapes, and the station's vertices against the collar
    sweep(label) {
      const drawn = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
      const B = D.B(); if (!B.station.visible) return { label, hits: 0, n: 0 };
      const K = TUNE.shuttle.mission.dock, prims = D.prims(), s = shScale(), q = new V();
      L.vehicleModel.updateMatrixWorld(true); B.station.updateMatrixWorld(true);
      const inv = new THREE.Matrix4().copy(B.station.matrixWorld).invert();
      let hits = 0, what = null, n = 0;
      L.vehicleModel.traverse(o => {
        if (!o.isMesh || !drawn(o) || !o.geometry || o.material.blending === THREE.AdditiveBlending) return;
        const pa = o.geometry.attributes.position;
        for (let i = 0; i < pa.count; i++) { n++; q.fromBufferAttribute(pa, i).applyMatrix4(o.matrixWorld).applyMatrix4(inv); const w = D.inPrims(q, prims); if (w) { hits++; what = what || w; } }
      });
      const col = L.vehicleModel.userData.collar, C = K.collar;
      if (col && drawn(col)) {
        const ci = new THREE.Matrix4().copy(L.vehicleModel.matrixWorld).invert(), ringY = shmDockRing(sh.m.ext, new V()).y, foot = new V().fromArray(C.at);
        for (const mesh of [B.hull, B.lights]) { const pa = mesh.geometry.attributes.position; for (let i = 0; i < pa.count; i++) { q.fromBufferAttribute(pa, i).applyMatrix4(mesh.matrixWorld).applyMatrix4(ci).multiplyScalar(1 / s);
          const rr = Math.hypot(q.x - foot.x, q.z - foot.z);
          if ((q.y >= foot.y && q.y <= ringY && rr <= C.r * C.flare) || Math.hypot(rr - C.ringR, q.y - ringY) <= C.ringTube) { hits++; what = what || "collar"; } } }
      }
      return { label, hits, what, n };
    },
    // (r2) the collar ring as he sees it: its torus's outline (outer, inner, top and bottom circles), the port's the same
    torusPts(c, R, t, n) { const u = new V(0, 1, 0).applyQuaternion(sh.Q).multiplyScalar(shScale()); return [...D.circle(c, R + t, n), ...D.circle(c, R - t, n), ...D.circle(c.clone().addScaledVector(u, t), R, n), ...D.circle(c.clone().addScaledVector(u, -t), R, n)]; },
    hull(P) { P = P.slice().sort((a, b) => a.x - b.x || a.y - b.y); const cr = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x); const lo = [], up = []; for (const p of P) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); } for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); } up.pop(); lo.pop(); return lo.concat(up); },
    // the gap in CSS pixels between two convex outlines on the screen (-1: they overlap)
    polyGap(A, B) {
      const segD = (p, a, b) => { const dx = b.x - a.x, dy = b.y - a.y, l = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l)); return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy); };
      for (const p of A) if (D.inPoly(p, B)) return -1;
      for (const p of B) if (D.inPoly(p, A)) return -1;
      let m = 1e9; for (const p of A) for (let i = 0; i < B.length; i++) m = Math.min(m, segD(p, B[i], B[(i + 1) % B.length])); for (const p of B) for (let i = 0; i < A.length; i++) m = Math.min(m, segD(p, A[i], A[(i + 1) % A.length]));
      return m;
    },
    ringOutline() { const K = TUNE.shuttle.mission.dock; return D.torusPts(D.ringW(), K.collar.ringR, K.collar.ringTube, 12); },
    ringPortGap() { const K = TUNE.shuttle.mission.dock; return D.polyGap(D.hull(D.ringOutline().map(p => D.px(p))), D.hull(D.torusPts(D.portW(), K.station.portR, K.station.portTube, 12).map(p => D.px(p)))); },
    // rays from the camera to the ring's outline blocked by his ship (not the collar) or the station, and by what
    ringBlocked(extra) {
      const C = L.camera, rc = new THREE.Raycaster(), drawn = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
      C.updateMatrixWorld(); L.scene.updateMatrixWorld(true);
      const bl = []; L.vehicleModel.traverse(o => { if (o.isMesh && drawn(o) && !/^collar/.test(o.name) && o.material && !o.material.blending) bl.push(o); }); D.B().station.traverse(o => { if (o.isMesh && drawn(o)) bl.push(o); });
      if (extra) bl.push(extra);
      let n = 0; const by = {};
      for (const p of D.ringOutline()) { const dir = p.clone().sub(C.position), d = dir.length(); rc.set(C.position, dir.normalize()); rc.far = d * 0.995; const h = rc.intersectObjects(bl, false); if (h.length) { n++; const nm = h[0].object.name || "?"; by[nm] = (by[nm] || 0) + 1; } }
      return { n, of: 48, by };
    },
  };
}

module.exports = async function shuttleDockChecks({ newPage, check, beat }) {
  beat = beat || (() => {});
  const VPS = [[1024, 768], [390, 844]];
  const VP4 = [[1024, 768], [390, 844], [1280, 800], [820, 1180]];
  const resize = async (page, w, h) => { await page.setViewportSize({ width: w, height: h }); await page.evaluate(() => window.dispatchEvent(new Event("resize"))); };
  const { page, errors } = await newPage(1024, 768);
  await page.evaluate(shmInstall);
  await page.evaluate(dkInstall);
  await page.waitForFunction(() => { window.__lp.api.setVehicle("shuttle"); return modelState.shuttleOrbiter === "ready" && modelState.shuttleStack === "ready"; }, null, { timeout: 90000, polling: 250 }).catch(() => {});
  const landed = await page.evaluate(() => modelState.shuttleOrbiter + "/" + modelState.shuttleStack);
  const ONLY = process.env.DK_ONLY ? process.env.DK_ONLY.split(",") : null;
  if (process.env.DK_RED) await page.evaluate((red) => { for (const [k, v] of Object.entries(JSON.parse(red))) { const ks = k.split("."), last = ks.pop(); ks.reduce((o, x) => o[x], TUNE)[last] = v; } }, process.env.DK_RED);
  const sec = async (label, fn) => {
    if (ONLY && !ONLY.includes(label)) return;
    try { await fn(); } catch (e) { check(`shuttle dock ${label}: the section ran to its checks`, false, String(e && e.stack || e).slice(0, 400)); await page.evaluate(() => { window.__lp.api.clearStick(); shm.off = false; }).catch(() => {}); }
  };
  // the dock is registered at all (every section below asks of it)
  const reg = await page.evaluate(() => ({ missions: Object.keys(SHM_MISSIONS), pool: window.__lp.evpPool("shuttleMission").members.map(m => m.key), tune: !!(TUNE.shuttle.mission.dock) }));
  check("shuttle dock: the dock is a registered mission, a member of the missions' pool beside the satellite, its numbers in TUNE.shuttle.mission.dock",
    reg.missions.join() === "satellite,dock" && reg.pool.join() === "satellite,dock" && reg.tune, JSON.stringify(reg));

  // ---- DK1. hands-off: every view and screen; the steps, the payoff, the bound; 30 s on; the passive time (A9)
  await sec("DK1", async () => {
    const r1 = [];
    for (const [w, h] of VPS) for (const chase of [true, false]) {
      await resize(page, w, h);
      r1.push(await page.evaluate(([chase, w, h]) => {
        const L = window.__lp, D = window.__dkH, S = L.state, f0 = D.flags();
        D.toOrbit({ chase });
        const order = [], bound = D.bound();
        let payAt = -1, nan = 0, houseOff = 0, bangs = 0, touched = 0, doorsAt = -1, hoopAt = -1, both = 0, ours = 0;
        for (let i = 0; i < 60 * 80; i++) {
          const was = S.exploding;
          L.update(1 / 60);
          if (S.exploding && !was) bangs++;
          if (S.touching) touched++;
          const st = sh.m ? sh.m.step : "none";
          if (order[order.length - 1] !== st) order.push(st);
          if (doorsAt < 0 && sh.doors >= 1) doorsAt = sh.ot;
          if (hoopAt < 0 && D.B().hoopRing.visible) hoopAt = sh.ot;
          if (payAt < 0 && (L.flags.shmPayoffs || 0) > f0.payoffs) payAt = +sh.ot.toFixed(2);
          if (!Number.isFinite(S.x + S.y + S.z + sh.m.lat + sh.m.fore + sh.m.oy)) nan++;
          if (el.skipBtn.classList.contains("hidden") || el.skipBtn.dataset.target !== "house") houseOff++;
          if (D.B().station.visible) { ours++; if (station.visible) both++; }
          if (sh.m.step === "home" && sh.m.undocked) break;
        }
        const atEnd = { step: sh.m.step, by: sh.m.releaseBy, sounds: Object.assign({}, sh.m.sounds), lit: sh.m.lit };
        for (let i = 0; i < 60 * 30; i++) L.update(1 / 60);
        const after = { step: sh.m.step, off: [sh.m.lat, sh.m.fore, sh.m.oy], model: +D.offW().length().toFixed(6), undocked: sh.m.undocked, sounds: Object.assign({}, sh.m.sounds), station: D.B().station.visible, drifting: !!sh.m.sFree, ext: sh.m.ext };
        const f1 = D.flags();
        return { vp: w + "x" + h, chase, k: sh.m.k, order, payAt, bound: +bound.toFixed(1), atEnd, after, payoffs: f1.payoffs - f0.payoffs, begins: f1.begins - f0.begins, bangs, nan, houseOff, touched, passive: +(hoopAt - doorsAt).toFixed(3), both, ours };
      }, [chase, w, h]));
    }
    console.log("DOCK HANDS-OFF\n" + r1.map(r => "  " + JSON.stringify(r)).join("\n"));
    const ORDER = "wait,close,aim,join,lit,done,home";
    check("shuttle dock DK1: hands-off, chase and seat, portrait and landscape, no touch at all -- the steps in order (wait, close, aim, join, lit, done, home), the payoff once, by the assist (releaseBy \"assist\"), no bang, nothing not-a-number, the house up every frame, the contact inside the bound from TUNE (doors + wait + close + firstWait + the longest coast in + settle + join)",
      r1.length === 4 && r1.every(r => r.order.join() === ORDER && r.payoffs === 1 && r.begins === 1 && r.bangs === 0 && r.nan === 0 && r.houseOff === 0 && r.touched === 0 && r.atEnd.by === "assist" && r.payAt > 0 && r.payAt <= r.bound),
      JSON.stringify(r1.map(r => ({ vp: r.vp, chase: r.chase, order: r.order, payAt: r.payAt, bound: r.bound, by: r.atEnd.by, touched: r.touched }))));
    check("shuttle dock DK1: and 30 s on nothing changes and nothing is left on -- undocked, the drawn offset EXACTLY zero (the model at sh.P), the collar folded, the clunk and the chime once each, the station drifting off lit; never the rocket's station drawn beside it",
      r1.every(r => r.after.step === "home" && r.after.undocked && r.after.off.every(v => v === 0) && r.after.model === 0 && r.after.ext === 0 && r.after.sounds.clunk === 1 && r.after.sounds.chime === 1 && r.after.drifting && r.both === 0 && r.ours > 0),
      JSON.stringify(r1.map(r => ({ after: r.after, both: r.both, ours: r.ours }))));
    // (v239, EDITED: the satellite rebuilt long has no passive wait -- he acts from step 1 -- so its TUNE numbers are gone;
    // the bound is v236-v238's satellite wait + lift, read at 9eb9683: TUNE.shuttle.mission.startAfter 0.4 + sat.liftT 3.5)
    const V238_SAT_WAIT_LIFT = 0.4 + 3.5;
    const sat = await page.evaluate((bound) => { const K = TUNE.shuttle.mission.dock; return { dock: K.startAfter + K.closeT, sat: bound }; }, V238_SAT_WAIT_LIFT);
    check(`shuttle dock DK1 (A9): the passive time from the doors open to the hoop up -- wait + close, ${sat.dock} s in TUNE, no longer than the satellite's wait + lift (${sat.sat} s) -- and so measured in every flight (within the two frames between the doors' last step and the hoop's first drawing)`,
      sat.dock <= sat.sat && r1.every(r => r.passive > 0 && r.passive <= sat.dock + 2.5 / 60), JSON.stringify({ sat, measured: r1.map(r => r.passive) }));
    beat("DK1");
  });

  // ---- DKT. zero text through every step
  await sec("DKT", async () => {
    const mt = [];
    for (const [w, h] of VPS) {
      await resize(page, w, h);
      mt.push(await page.evaluate(([w, h]) => {
        const L = window.__lp, D = window.__dkH, bad = [], seen = [];
        const walk = (at) => { const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); while (tw.nextNode()) { const n = tw.currentNode, p = n.parentElement && n.parentElement.tagName; if (p === "SCRIPT" || p === "STYLE") continue; const t = n.nodeValue.trim(); if (t && !/^[0-9]+$/.test(t)) bad.push(at + ": " + t.slice(0, 40)); } seen.push(at); };
        D.toOrbit({ chase: true });
        const plant = document.createElement("div"); plant.textContent = "GO"; document.body.appendChild(plant); walk("planted"); plant.remove();
        const sees = bad.length === 1; bad.length = 0; seen.length = 0;
        for (let i = 0; i < 60 * 80 && !(sh.m.step === "home" && sh.m.undocked); i++) { L.update(1 / 60); const st = "dock:" + sh.m.step; if (seen[seen.length - 1] !== st) walk(st); }
        return { vp: w + "x" + h, sees, bad, seen };
      }, [w, h]));
    }
    check("shuttle dock DKT: zero text through every step of the dock -- the wait, the close, the aim, the join, the lit, the done, the undock -- portrait and landscape (a planted word IS read)",
      mt.every(r => r.sees && r.bad.length === 0 && r.seen.join() === "dock:wait,dock:close,dock:aim,dock:join,dock:lit,dock:done,dock:home"), JSON.stringify(mt));
  });

  // ---- DK2 (A2). the slide is a drawn offset: the collar moves, the hoop and the port hold; sh.P is a no-mission flight's
  await sec("DK2", async () => {
    const r2 = [];
    for (const [w, h] of VP4) for (const chase of [true, false]) {
      await resize(page, w, h);
      r2.push(await page.evaluate(([chase, w, h]) => {
        const L = window.__lp, D = window.__dkH, K = TUNE.shuttle.mission.dock, out = { vp: w + "x" + h, chase, plain: {}, turned: {} };
        const dirs = (into) => {
          for (const [name, b, p] of [["right", 1, 0], ["left", -1, 0], ["down", 0, -1], ["up", 0, 1]]) {
            sh.m.lat = 0; sh.m.fore = 0; sh.m.idleT = 0; sh.m.inside = false; L.api.clearStick(); L.update(1 / 60);
            let wrongRing = 0, hoopMove = 0, portMove = 0, camMove = 0, n = 0, foreMax = 0;
            const o0 = [sh.m.lat, sh.m.fore];
            for (let i = 0; i < 15; i++) {
              const r0 = D.px(D.ringW()), h0 = D.px(D.hoopW()), p0 = D.px(D.portW()), c0 = L.camera.position.clone().sub(sh.P);
              L.api.setStick(b, p); L.update(1 / 60);
              const r1 = D.px(D.ringW()), h1 = D.px(D.hoopW()), p1 = D.px(D.portW()), c1 = L.camera.position.clone().sub(sh.P);
              const dd = b ? (r1.x - r0.x) * b : -(r1.y - r0.y) * p;   // (his drag's way on the screen: right is +x, up is -y)
              if (sh.m.lat !== o0[0] || sh.m.fore !== o0[1]) { n++; if (dd <= 0) wrongRing++; }
              foreMax = Math.max(foreMax, sh.m.fore);
              hoopMove = Math.max(hoopMove, Math.hypot(h1.x - h0.x, h1.y - h0.y)); portMove = Math.max(portMove, Math.hypot(p1.x - p0.x, p1.y - p0.y)); camMove = Math.max(camMove, c1.distanceTo(c0));
            }
            into[name] = { moved: n, wrongRing, hoop: +hoopMove.toFixed(3), port: +portMove.toFixed(3), cam: +camMove.toFixed(4), rate: +(Math.hypot(sh.m.lat - o0[0], sh.m.fore - o0[1]) / (15 / 60)).toFixed(2), step: sh.m.step, foreMax };
            L.api.clearStick();
          }
        };
        D.toOrbit({ chase }); D.toStep("aim", 40); L.update(1 / 60);
        dirs(out.plain);
        // the ship's look turned hard before the aim (his drag in the wait and the close)
        D.toOrbit({ chase }); D.toStep("aim", 40, () => { if (sh.m && sh.m.step !== "aim") L.api.setStick(1, 1); }); L.api.clearStick(); L.update(1 / 60);
        out.turnedLook = [+sh.look.yaw.toFixed(1), +sh.look.pitch.toFixed(1)];
        dirs(out.turned);
        return out;
      }, [chase, w, h]));
    }
    console.log("DOCK SLIDE BY THE SCREEN (A2)\n" + r2.map(r => "  " + JSON.stringify(r)).join("\n"));
    const RATE = await page.evaluate(() => TUNE.shuttle.mission.dock.slide.rate);
    const ok = (d) => ["right", "left", "down"].every(k => d[k].moved >= 14 && d[k].wrongRing === 0 && d[k].hoop < 0.5 && d[k].port < 0.5 && d[k].cam < 1e-3 && d[k].rate >= RATE * 0.85 && d[k].rate <= RATE * 1.02 && d[k].step === "aim") && d.up.foreMax === 0 && d.up.step === "aim";
    check("shuttle dock DK2 (A2): his drag SLIDES the drawn ship by the screen -- right, left and down from the start move the collar's ring the drag's way on the screen every frame, at the slide's rate (within 2%, or down to 85% where the slide's top edge takes the forward part of a sideways drag), while the hoop and the station's port hold still on the screen (under half a pixel) and the camera stays where it is on sh.P; up from the start never takes it past the slide's top edge (the ship never slides forward of where it began: the diamond) -- four screens, chase and the seat's window, and again with the ship's look turned hard before the aim",
      r2.length === 8 && r2.every(r => ok(r.plain) && ok(r.turned) && Math.abs(r.turnedLook[0]) > 0.1), JSON.stringify(r2.map(r => ({ vp: r.vp, chase: r.chase, look: r.turnedLook, plain: r.plain, turned: r.turned }))));
    // across a view switch mid-aim (Q-43 k): every frame the collar moves the drag's way on the picture drawn that frame;
    // on the switch's frame it waits; the hoop holds; and the picture after the switch is the other view's framing
    await resize(page, 1024, 768);
    const sw = await page.evaluate(() => {
      const L = window.__lp, D = window.__dkH, out = [];
      for (const chase of [true, false]) {
        D.toOrbit({ chase }); D.toStep("aim", 40); L.update(1 / 60);
        sh.m.lat = -3; sh.m.fore = 0; L.update(1 / 60);
        let wrong = 0, moved = 0, waitedOnSwitch = null, hoopMax = 0, framedAfter = null;
        for (let i = 0; i < 30; i++) {
          if (i === 10) { el.viewBtn.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true, pointerType: "touch" })); el.viewBtn.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, cancelable: true, pointerType: "touch" })); }
          const l0 = sh.m.lat, r0 = D.px(D.ringW()), h0 = D.px(D.hoopW());
          L.api.setStick(0.3, 0); L.update(1 / 60);
          const r1 = D.px(D.ringW()), h1 = D.px(D.hoopW()), dl = sh.m.lat - l0;
          if (dl !== 0) { moved++; if (r1.x - r0.x <= 0) wrong++; }
          if (i === 10) waitedOnSwitch = dl === 0;
          else if (i > 12) hoopMax = Math.max(hoopMax, Math.hypot(h1.x - h0.x, h1.y - h0.y));
        }
        L.api.clearStick();
        const R = shmRect(), inR = (p) => p.z < 1 && p.nx >= R.x0 && p.nx <= R.x1 && p.ny >= R.y0 && p.ny <= R.y1;
        framedAfter = { ring: inR(D.px(D.ringW())), hoop: inR(D.px(D.hoopW())), view: L.state.viewChase, aft: shmAftView(), hidden: BODIES.filter(b => !b.dock && b.mesh && !b.mesh.visible).length };
        L.api.setView(true);
        out.push({ from: chase ? "chase" : "seat", wrong, moved, waitedOnSwitch, hoopMax: +hoopMax.toFixed(2), framedAfter, step: sh.m.step });
      }
      return out;
    });
    check("shuttle dock DK2 (A2, Q-43 k): a drag held right through a view-button press mid-aim, both ways -- every frame the collar moves right on the picture drawn that frame, on the switch's frame it waits, the hoop holds still after it, and the other view's picture frames the ring and the hoop with the Moon and Mars still hidden",
      sw.length === 2 && sw.every(r => r.wrong === 0 && r.moved >= 25 && r.waitedOnSwitch === true && r.hoopMax < 0.5 && r.framedAfter.ring && r.framedAfter.hoop && r.framedAfter.hidden >= 2 && r.step === "aim" && (r.from === "chase" ? r.framedAfter.aft : r.framedAfter.view)), JSON.stringify(sw));
    // sh.P and sh.V, frame for frame, against the same flight with no mission (hands-off: the coast in slides it, the join
    // lifts it -- the offset on for seconds), and the camera's position on sh.P plus the mission's offset only
    const pv = await page.evaluate(() => {
      const L = window.__lp, D = window.__dkH, H = window.__shmH;
      const run = (off) => {
        shm.off = off; if (off) H.toOrbit({ chase: true }); else D.toOrbit({ chase: true }); shm.off = false;
        const P = [], Vv = [];
        let offOn = 0;
        for (let i = 0; i < 60 * 45; i++) { L.update(1 / 60); P.push(sh.P.toArray()); Vv.push(sh.V ? sh.V.toArray() : [0, 0, 0]); if (!off && D.offW().length() > 0.1) offOn++; }
        return { P, V: Vv, offOn };
      };
      const a = run(false), b = run(true);
      let dP = 0, dV = 0;
      for (let i = 0; i < a.P.length; i++) { dP = Math.max(dP, Math.hypot(a.P[i][0] - b.P[i][0], a.P[i][1] - b.P[i][1], a.P[i][2] - b.P[i][2])); dV = Math.max(dV, Math.hypot(a.V[i][0] - b.V[i][0], a.V[i][1] - b.V[i][1], a.V[i][2] - b.V[i][2])); }
      return { frames: a.P.length, dP, dV, offOn: a.offOn };
    });
    check("shuttle dock DK2 (A2): sh.P and sh.V are a flight with no mission's, frame for frame, through 45 s of orbit in which the drawn offset is on for seconds (the coast in, the join, the lit) -- the slide never enters the ship's state",
      pv.frames === 2700 && pv.dP === 0 && pv.dV === 0 && pv.offOn > 300, JSON.stringify(pv));
    await resize(page, 1024, 768);
    beat("DK2");
  });

  // ---- DK3 (A1). per start, both views: a full drag held toward the hoop for 10 s rests inside and docks by "hold"
  await sec("DK3", async () => {
    const r3 = [];
    for (const [w, h] of [[1280, 800], [820, 1180], [390, 844]]) for (const chase of [true, false]) {
      await resize(page, w, h);
      r3.push(await page.evaluate(([chase, w, h]) => {
        const L = window.__lp, D = window.__dkH, out = { vp: w + "x" + h, chase, starts: [] };
        for (let k = 0; k < 3; k++) {
          D.toOrbit({ chase, k }); D.toStep("aim", 40); L.update(1 / 60);
          const pl = D.plain(), rel0 = L.flags.shmReleases || 0;
          let inAt = -1, out1 = 0, rel = -1, by = null;
          for (let i = 0; i < 60 * 10; i++) {
            L.api.setStick(pl.stick[0], pl.stick[1]); L.update(1 / 60);
            if (sh.m.step === "aim" && sh.m.inside && inAt < 0) inAt = +((i + 1) / 60).toFixed(2);
            if (inAt >= 0 && sh.m.step === "aim" && !sh.m.inside) out1++;
            if (rel < 0 && (L.flags.shmReleases || 0) > rel0) { rel = +((i + 1) / 60).toFixed(2); by = sh.m.releaseBy; }
          }
          L.api.clearStick();
          out.starts.push({ k, stick: pl.stick, ratio: +pl.ratio.toFixed(2), inAt, out: out1, rel, by, step: sh.m.step, oy: +sh.m.oy.toFixed(2) });
        }
        return out;
      }, [chase, w, h]));
    }
    console.log("DOCK FULL DRAG (A1)\n" + r3.map(r => "  " + JSON.stringify(r)).join("\n"));
    const HOLD = await page.evaluate(() => TUNE.shuttle.mission.dock.slide.holdMax);
    check(`shuttle dock DK3 (A1): no timing window -- for each start (left, right, ahead of the hoop), chase and seat, landscape, tablet portrait and phone portrait (390x844), a full drag held 10 s straight at the hoop on the screen comes to rest INSIDE it inside 2 s, never leaves, and lets go by "hold" (holdMax ${HOLD} s after it is in); the ship then rises and docks`,
      r3.length === 6 && r3.every(r => r.starts.length === 3 && r.starts.every(s => s.inAt > 0 && s.inAt < 2 && s.out === 0 && s.by === "hold" && Math.abs(s.rel - s.inAt - HOLD) < 0.05 && ["lit", "done", "home"].includes(s.step))),
      JSON.stringify(r3));
    // (r2) the plain directions, held 10 s from the start: right comes to rest in the corner furthest right on his screen,
    // left in the furthest left, down in the lowest; up (from the corner toward the tail) moves the ring UP on the screen
    // every frame it moves and rests on the slide's top edge -- the hoop's own hold staged off so nothing docks
    const r3b = [];
    for (const [w, h] of [[1280, 800], [820, 1180], [390, 844]]) for (const chase of [true, false]) {
      await resize(page, w, h);
      r3b.push(await page.evaluate(([chase, w, h]) => {
        const L = window.__lp, D = window.__dkH, K = TUNE.shuttle.mission.dock.slide, out = { vp: w + "x" + h, chase, dirs: {} };
        D.toOrbit({ chase, k: 0 }); D.toStep("aim", 40); D.stepTo(10);
        const cornerPx = () => { const keep = [sh.m.lat, sh.m.fore], c = {}; for (const [nm, la, fo] of [["right", K.lat, 0], ["left", -K.lat, 0], ["back", 0, -K.fore]]) { sh.m.lat = la; sh.m.fore = fo; c[nm] = D.px(D.ringW()); } sh.m.lat = keep[0]; sh.m.fore = keep[1]; return c; };
        const c = cornerPx(), most = { right: Object.keys(c).reduce((a, b) => c[a].x > c[b].x ? a : b), left: Object.keys(c).reduce((a, b) => c[a].x < c[b].x ? a : b), down: Object.keys(c).reduce((a, b) => c[a].y > c[b].y ? a : b) };
        const at = { right: [K.lat, 0], left: [-K.lat, 0], back: [0, -K.fore] };
        for (const [name, b, p, from] of [["right", 1, 0, [0, 0]], ["left", -1, 0, [0, 0]], ["down", 0, -1, [0, 0]], ["up", 0, 1, [0, -K.fore]]]) {
          sh.m.lat = from[0]; sh.m.fore = from[1]; sh.m.idleT = 0; sh.m.inside = false; L.api.clearStick(); L.update(1 / 60);
          let moved = 0, wrong = 0, last = D.px(D.ringW());
          for (let i = 0; i < 60 * 10 && sh.m.step === "aim"; i++) {
            sh.m.holdT = 0; L.api.setStick(b, p); L.update(1 / 60);
            const now = D.px(D.ringW()), d = b ? (now.x - last.x) * b : -(now.y - last.y) * p;
            if (Math.hypot(now.x - last.x, now.y - last.y) > 1e-3) { moved++; if (d <= 0) wrong++; }
            last = now;
          }
          L.api.clearStick();
          const want = name === "up" ? null : at[most[name]];
          out.dirs[name] = { rest: [+sh.m.lat.toFixed(3), +sh.m.fore.toFixed(3)], want, corner: name === "up" ? null : most[name], moved, wrong, step: sh.m.step };
        }
        return out;
      }, [chase, w, h]));
    }
    console.log("DOCK PLAIN DIRECTIONS (r2)\n" + r3b.map(r => "  " + JSON.stringify(r)).join("\n"));
    check("shuttle dock DK3 (A1, r2): the plain directions, a full drag held 10 s, chase and seat, three screens (phone portrait among them) -- right comes to rest in the slide's corner furthest right on his screen, left in the furthest left, down in the lowest (each its own corner: right, left and toward the tail), every frame it moves the ring moving the drag's way on the screen; and up, from the corner toward the tail, moves the ring UP on the screen every frame it moves and rests on the slide's top edge",
      r3b.length === 6 && r3b.every(r => ["right", "left", "down"].every(n => { const d = r.dirs[n]; return d.step === "aim" && d.moved > 20 && d.wrong === 0 && Math.hypot(d.rest[0] - d.want[0], d.rest[1] - d.want[1]) < 0.05; }) && r.dirs.right.corner === "right" && r.dirs.left.corner === "left" && r.dirs.down.corner === "back" && r.dirs.up.step === "aim" && r.dirs.up.moved > 20 && r.dirs.up.wrong === 0 && Math.abs(r.dirs.up.rest[1]) < 0.05),
      JSON.stringify(r3b));
    await resize(page, 1024, 768);
    beat("DK3");
  });

  // ---- DK4 (A3). green exactly when the ring is inside the hoop, as he sees it
  await sec("DK4", async () => {
    const r4 = [];
    for (const [w, h] of VP4) for (const chase of [true, false]) {
      await resize(page, w, h);
      r4.push(await page.evaluate(([chase, w, h]) => {
        const L = window.__lp, D = window.__dkH, K = TUNE.shuttle.mission.dock, C = K.collar, out = { vp: w + "x" + h, chase, starts: [] };
        // on the screen: is every point of the ring's outer edge inside the hoop's middle line as drawn this frame
        const ringInHoop = () => {
          const hr = D.B().hoopRing.scale.x / shScale(), poly = D.circle(D.hoopW(), hr, 64).map(p => D.px(p));
          const ring = D.circle(D.ringW(), C.ringR + C.ringTube, 24).map(p => D.px(p));
          const base = D.circle(D.hoopW(), K.hoop.r, 64).map(p => D.px(p));
          return { all: ring.every(p => D.inPoly(p, poly)), allBase: ring.every(p => D.inPoly(p, base)), centre: D.inPoly(D.px(D.ringW()), poly), behind: ring.some(p => p.z >= 1) };
        };
        for (let k = 0; k < 3; k++) {
          D.toOrbit({ chase, k }); D.toStep("aim", 40); L.update(1 / 60);
          // the probe can see: the ring staged outside the hoop, read outside
          const T = D.T(); sh.m.lat = T[0] * 0.3; sh.m.fore = T[1] * 0.3; sh.m.idleT = 0; L.update(1 / 60);
          const plantOut = ringInHoop();
          sh.m.lat = 0; sh.m.fore = 0; L.update(1 / 60);
          const pl = D.plain();
          let green = null, yellow = null;
          for (let i = 0; i < 60 * 3 && !green; i++) { const was = sh.m.inside; L.api.setStick(pl.stick[0], pl.stick[1]); L.update(1 / 60); if (sh.m.inside && !was) green = Object.assign({ d: +Math.hypot(sh.m.lat - T[0], sh.m.fore - T[1]).toFixed(3), col: D.B().hoopRing.material.color.getHex() === TUNE.palette.green }, ringInHoop()); }
          // and back out, the other way (still in the aim: held short of holdMax by staging the hold)
          for (let i = 0; i < 60 * 3 && !yellow; i++) { sh.m.holdT = 0; const was = sh.m.inside; L.api.setStick(-pl.stick[0], -pl.stick[1]); L.update(1 / 60); if (!sh.m.inside && was) yellow = Object.assign({ d: +Math.hypot(sh.m.lat - T[0], sh.m.fore - T[1]).toFixed(3), col: D.B().hoopRing.material.color.getHex() === TUNE.palette.warning }, ringInHoop()); }
          L.api.clearStick();
          out.starts.push({ k, plantOut, green, yellow, step: sh.m.step });
        }
        return out;
      }, [chase, w, h]));
    }
    console.log("DOCK INSIDE AS SEEN (A3)\n" + r4.map(r => "  " + JSON.stringify(r)).join("\n"));
    const K = await page.evaluate(() => TUNE.shuttle.mission.dock.slide);
    check("shuttle dock DK4 (A3): the hoop is drawn in the collar ring's plane, so green is what he sees -- on the frame it turns green the WHOLE ring (its outer edge) is inside the hoop on the screen; on the frame it turns back to yellow the ring's centre is rOut off and its edge crosses the hoop's own line (its radius, the pulse aside) -- three starts, four screens, chase and seat (the reader IS seen to read a ring staged outside as outside)",
      r4.length === 8 && r4.every(r => r.starts.length === 3 && r.starts.every(s => s.plantOut.all === false && s.green && s.green.col && s.green.all && !s.green.behind && s.green.d < K.rIn && s.yellow && s.yellow.col && !s.yellow.allBase && s.yellow.d >= K.rOut - 1e-6 && s.step === "aim")),
      JSON.stringify(r4.map(r => ({ vp: r.vp, chase: r.chase, s: r.starts.map(s => [s.k, s.green && [s.green.all, s.green.d], s.yellow && [s.yellow.allBase, s.yellow.d], s.plantOut.all]) }))));
    await resize(page, 1024, 768);
    beat("DK4");
  });

  // ---- DK5 (A4). the framing, both views, four screens
  await sec("DK5", async () => {
    const r5 = [];
    for (const [w, h] of VP4) for (const chase of [true, false]) {
      await resize(page, w, h);
      r5.push(await page.evaluate(([chase, w, h]) => {
        const L = window.__lp, D = window.__dkH, K = TUNE.shuttle.mission.dock, C = L.camera, out = { vp: w + "x" + h, chase, starts: [], lit: [] };
        const rc = new THREE.Raycaster();
        const drawn = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
        // what can stand between the camera and the ring: his ship (not the collar itself) and the station
        const blockers = () => { const a = []; L.vehicleModel.traverse(o => { if (o.isMesh && drawn(o) && !/^collar/.test(o.name) && o.material && !o.material.blending) a.push(o); }); D.B().station.traverse(o => { if (o.isMesh && drawn(o)) a.push(o); }); return a; };
        const blocked = (pts) => { C.updateMatrixWorld(); L.scene.updateMatrixWorld(true); const bl = blockers(); let n = 0; for (const p of pts) { const dir = p.clone().sub(C.position), d = dir.length(); rc.set(C.position, dir.normalize()); rc.far = d * 0.999; if (rc.intersectObjects(bl, false).length) n++; } return n; };
        const R = () => shmRect(), inR = (p) => { const r = R(); return p.z < 1 && p.nx >= r.x0 - 0.005 && p.nx <= r.x1 + 0.005 && p.ny >= r.y0 - 0.005 && p.ny <= r.y1 + 0.005; };
        const ringPts = () => D.circle(D.ringW(), K.collar.ringR, 8);
        for (let k = 0; k < 3; k++) {
          D.toOrbit({ chase, k }); D.toStep("aim", 40); D.stepTo(40);
          const T = D.T(), row = { k, poses: [] };
          for (const [nm, la, fo] of [["start", 0, 0], ["left", -K.slide.lat, 0], ["right", K.slide.lat, 0], ["back", 0, -K.slide.fore], ["hoop", T[0], T[1]]]) {
            sh.m.lat = la; sh.m.fore = fo; sh.m.idleT = 0; sh.m.settleT = 0; L.update(1 / 60);
            const ring = ringPts(), hoop = D.circle(D.hoopW(), K.hoop.r * (1 + K.hoop.pulse), 16), port = D.circle(D.portW(), K.station.portR + K.station.portTube, 12);
            row.poses.push({ nm, ring: ring.every(p => inR(D.px(p))), hoop: hoop.every(p => inR(D.px(p))), port: port.every(p => inR(D.px(p))), blocked: blocked(ring), must: nm === "start" || nm === "hoop" });
          }
          // the join, half way up
          sh.m.lat = T[0]; sh.m.fore = T[1]; sh.m.inside = false; sh.m.settleT = 0; sh.m.idleT = 0; L.update(1 / 60);
          shmDockRelease(sh.m, "settle");
          D.toStep("join"); for (let i = 0; i < 60 * K.joinT * 0.5; i++) L.update(1 / 60);
          row.join = { step: sh.m.step, ring: ringPts().every(p => inR(D.px(p))), blocked: blocked(ringPts()) };
          // the probe can see: the camera put above the station looking down at the ring, the station in the way
          const keep = C.position.clone(), kq = C.quaternion.clone();
          C.position.copy(D.portW()).add(new THREE.Vector3(0, 40 * shScale(), 0).applyQuaternion(sh.Q)); C.lookAt(D.ringW()); C.updateMatrixWorld();
          row.seeBlocked = blocked(ringPts());
          C.position.copy(keep); C.quaternion.copy(kq); C.updateMatrixWorld();
          // at the payoff: the whole station in the clear rect, and every lit window in it
          D.toStep("done", 20); D.stepTo(Math.round(60 * (TUNE.shuttle.mission.dock.payoff.hold - 0.1)));
          const B = D.B(), st = B.station; st.updateMatrixWorld(true);
          const bb = shmDockStationBox(), corners = [];
          for (let q = 0; q < 8; q++) corners.push(new THREE.Vector3(q & 1 ? bb.max.x : bb.min.x, q & 2 ? bb.max.y : bb.min.y, q & 4 ? bb.max.z : bb.min.z).applyMatrix4(st.matrixWorld));
          const wins = B.wins.map(p => p.clone().applyMatrix4(st.matrixWorld));
          row.lit = { step: sh.m.step, lit: sh.m.lit, whole: corners.filter(p => inR(D.px(p))).length, wins: wins.filter(p => inR(D.px(p))).length, nWin: B.nWin, cam: shm.camW, aft: shmAftView() };
          out.starts.push(row);
        }
        return out;
      }, [chase, w, h]));
    }
    console.log("DOCK FRAMING (A4)\n" + r5.map(r => "  " + JSON.stringify(r)).join("\n"));
    check("shuttle dock DK5 (A4): in the aim, both views, four screens, every start -- the collar's ring at the start and at every corner of the slide (and in the hoop), the hoop and the station's port all inside the picture's clear rect; no ray from the camera to the ring blocked by his ship or the station at the start, in the hoop, and half way up the join (the probe IS blocked from over the station)",
      r5.length === 8 && r5.every(r => r.starts.length === 3 && r.starts.every(s => s.poses.every(p => p.ring && p.hoop && p.port && (!p.must || p.blocked === 0)) && s.join.step === "join" && s.join.ring && s.join.blocked === 0 && s.seeBlocked >= 4)),
      JSON.stringify(r5.map(r => ({ vp: r.vp, chase: r.chase, s: r.starts.map(s => ({ k: s.k, poses: s.poses.filter(p => !(p.ring && p.hoop && p.port && (!p.must || p.blocked === 0))), join: s.join, see: s.seeBlocked })) }))));
    // (r2, the critic's class A) EVERY reachable slide position -- a grid of eighths over the whole diamond, its corners and
    // the hoop -- the ring's whole outline (its torus: 48 points) seen, nothing of the station, the port or his ship in
    // front of any of it; and a visible gap on the screen between the ring and the port (no "kiss" that reads as docked
    // while the hoop is yellow) -- every start, both views, four screens. The readers can see: a box planted between the
    // camera and the ring IS found, and the ring lifted to just under the port IS read as touching it
    const GAP_MIN = 16;
    const r5b = [];
    for (const [w, h] of VP4) for (const chase of [true, false]) {
      await resize(page, w, h);
      r5b.push(await page.evaluate(([chase, w, h]) => {
        const L = window.__lp, D = window.__dkH, K = TUNE.shuttle.mission.dock, S = K.slide, out = { vp: w + "x" + h, chase, starts: [] };
        for (let k = 0; k < 3; k++) {
          D.toOrbit({ chase, k }); D.toStep("aim", 40); D.stepTo(40);
          const T = D.T(), row = { k, n: 0, blocked: 0, worst: null, by: {}, minGap: 1e9, gapAt: null };
          const poses = [];
          for (let i = 0; i <= 16; i++) for (let j = 0; j <= 8; j++) { const u = -1 + i / 8, v = -j / 8; if (Math.abs(u) + Math.abs(v) <= 1 + 1e-9) poses.push([u * S.lat, v * S.fore]); }
          poses.push([T[0], T[1]]);
          for (const [la, fo] of poses) {
            sh.m.lat = la; sh.m.fore = fo; sh.m.idleT = 0; sh.m.settleT = 0; sh.m.holdT = 0; sh.m.inside = false; L.update(1 / 60);
            const b = D.ringBlocked(), g = D.ringPortGap();
            row.n++;
            if (b.n) { row.blocked++; if (!row.worst || b.n > row.worst[2]) row.worst = [la, fo, b.n]; for (const [nm, c] of Object.entries(b.by)) row.by[nm] = (row.by[nm] || 0) + c; }
            if (g < row.minGap) { row.minGap = +g.toFixed(1); row.gapAt = [+la.toFixed(2), +fo.toFixed(2)]; }
          }
          if (k === 2) {
            // the readers can see: a box between the camera and the ring; the ring lifted to just under the port
            sh.m.lat = 0; sh.m.fore = 0; L.update(1 / 60);
            const C = L.camera, mid = C.position.clone().lerp(D.ringW(), 0.5), box = new THREE.Mesh(new THREE.BoxGeometry(3, 3, 3).scale(shScale(), shScale(), shScale()), new THREE.MeshBasicMaterial());
            box.position.copy(mid); box.updateMatrixWorld(true);
            row.seeBox = D.ringBlocked(box).n; box.geometry.dispose();
            sh.m.lat = T[0]; sh.m.fore = T[1]; sh.m.oy = K.station.gap - 0.2; L.update(1 / 60);
            row.seeKiss = +D.ringPortGap().toFixed(1);
            sh.m.oy = 0; sh.m.lat = 0; sh.m.fore = 0; L.update(1 / 60);
          }
          out.starts.push(row);
        }
        return out;
      }, [chase, w, h]));
    }
    console.log("DOCK RING SEEN OVER THE WHOLE SLIDE (r2)\n" + r5b.map(r => "  " + JSON.stringify(r)).join("\n"));
    check(`shuttle dock DK5 (A4, r2): over EVERY reachable slide position (a grid of eighths over the whole diamond, ${r5b[0] && r5b[0].starts[0].n} poses a start, its corners and the hoop) the collar's ring is never hidden -- all 48 points of its outline seen past the station, the port and his ship -- and the ring and the port never touch on the screen (at least ${GAP_MIN} px apart) until the join; every start, both views, four screens (a box planted in front IS found; the ring lifted to just under the port IS read as touching)`,
      r5b.length === 8 && r5b.every(r => r.starts.length === 3 && r.starts.every(s => s.n >= 81 && s.blocked === 0 && s.minGap >= GAP_MIN)) && r5b.every(r => r.starts[2].seeBox > 0 && r.starts[2].seeKiss < GAP_MIN),
      JSON.stringify(r5b.map(r => ({ vp: r.vp, chase: r.chase, s: r.starts.map(s => [s.k, s.blocked, s.worst, s.by, s.minGap, s.gapAt, s.seeBox, s.seeKiss]) }))));
    check("shuttle dock DK5 (A4): at the payoff the picture widens to the WHOLE station -- all eight corners of its box inside the clear rect and every one of its windows, lit, inside it -- both views, four screens, every start",
      r5.every(r => r.starts.every(s => s.lit.step === "done" && s.lit.lit === 1 && s.lit.whole === 8 && s.lit.wins === s.lit.nWin && s.lit.nWin > 20 && (r.chase ? s.lit.cam === 1 : s.lit.aft))),
      JSON.stringify(r5.map(r => ({ vp: r.vp, chase: r.chase, lit: r.starts.map(s => s.lit) }))));
    await resize(page, 1024, 768);
    beat("DK5");
  });

  // ---- DK6 (A5). the rocket's station's look; never two drawn; the real one put back; the buttons
  await sec("DK6", async () => {
    const r6 = [];
    for (const [w, h] of VP4) {
      await resize(page, w, h);
      r6.push(await page.evaluate(([w, h]) => {
        const L = window.__lp, D = window.__dkH, H = window.__shmH;
        const shown = () => Object.keys(BUTTONS).filter(id => el[id] && !el[id].classList.contains("hidden") && getComputedStyle(el[id]).display !== "none").sort().join(",");
        shm.off = true; H.toOrbit({ chase: true }); H.until(() => sh.doors >= 1, 20); L.update(1 / 60);
        const ref = shown(); shm.off = false;
        const pos0 = station.position.toArray().join();
        D.toOrbit({ chase: true });
        const per = {}; let both = 0, ours = 0, clash = 0, blocked = 0;
        for (let i = 0; i < 60 * 80 && !(sh.m.step === "home" && sh.m.undocked); i++) {
          L.update(1 / 60);
          if (D.B().station.visible) { ours++; if (station.visible) both++; }
          if (sh.ot < TUNE.shuttle.doorsAfter + TUNE.shuttle.doorsT) continue;
          const st = sh.m.step; per[st] = per[st] || shown();
          if (btnSlotClashes().length) clash++;
          if (btnObstructions().length) blocked++;
        }
        // left for another card: the rocket's station as the game draws it, where it always was
        L.api.setVehicle("prop"); L.api.spawnAt(0, 0); L.api.skipScreens(); for (let i = 0; i < 10; i++) L.update(1 / 60);
        const after = { real: station.visible, rule: L.state.spaceF > 0.05, hid: shm.stationHid, pos: station.position.toArray().join() === pos0, ours: D.B().station.visible };
        // the rocket's station as the rocket finds it, in space: the rocket to the station
        return { vp: w + "x" + h, ref, per, both, ours, clash, blocked, keys: Object.keys(BUTTONS).length, after };
      }, [w, h]));
    }
    console.log("DOCK STATION AND BUTTONS (A5)\n" + r6.map(r => "  " + JSON.stringify(r)).join("\n"));
    const look = await page.evaluate(() => {
      // the look: the rocket's station's colours, every one of them, in the dock's hull and lights as he first sees it (in
      // the aim: before the payoff turns its windows and panels) (no letter, no flag: no texture, no new material kind)
      window.__dkH.toOrbit({ chase: true }); window.__dkH.toStep("aim", 40); window.__lp.update(1 / 60);
      const B = window.__dkH.B(), col = new Set(), K = TUNE.shuttle.mission.dock.station.colors;
      for (const g of [B.hull.geometry, B.lights.geometry]) { const c = g.attributes.color; for (let i = 0; i < c.count; i += 3) col.add(new THREE.Color(c.getX(i), c.getY(i), c.getZ(i)).getHex()); }
      const real = []; station.traverse(o => { if (o.isMesh) real.push(o.material.color.getHex()); });
      return { real: [...new Set(real)], dockHas: [...col], dimPort: new THREE.Color(K.port).multiplyScalar(TUNE.shuttle.mission.dock.station.portDim).getHex(), maps: [B.hull.material.map, B.lights.material.map].filter(Boolean).length, K };
    });
    check("shuttle dock DK6 (A5): the station is the rocket's station's look -- every colour of the rocket's station (its hull, arms, panels, port and dark windows) in the dock's (its port dimmed by portDim until docked: it brightens at the clunk), and no texture on it (no letter, no flag)",
      look.real.every(c => look.dockHas.includes(c) || (c === look.K.port && look.dockHas.includes(look.dimPort))) && look.maps === 0, JSON.stringify(look));
    check("shuttle dock DK6 (A5): never two stations drawn -- through a whole dock the rocket's own is not drawn on any frame the dock's is (and the dock's IS drawn); left for another card the rocket's station is as the game draws it (visible by its own rule) where it always was; the buttons at every step exactly an orbit's with no mission, four screens, no clash, nothing over a control, BUTTONS' keys unchanged (no hatch button at the payoff)",
      r6.every(r => r.both === 0 && r.ours > 600 && ["wait", "close", "aim", "join", "lit", "done", "home"].every(st => r.per[st] === r.ref) && r.clash === 0 && r.blocked === 0 && r.keys === 42 && r.after.real === r.after.rule && !r.after.hid && r.after.pos && !r.after.ours),
      JSON.stringify(r6.map(r => ({ vp: r.vp, both: r.both, ours: r.ours, per: r.per, ref: r.ref, after: r.after }))));
    await resize(page, 1024, 768);
    beat("DK6");
  });

  // ---- DK7 (A6). the house at six steps; the offset eased out; the way home the same; a bang mid-dock
  await sec("DK7", async () => {
    const MOMENTS = [["wait", "sh.m.step === 'wait' && sh.doors >= 0.7"], ["close", "sh.m.step === 'close' && sh.m.t > 1"],
      ["aim", "sh.m.step === 'aim' && sh.m.t > 0.4"], ["join", "sh.m.step === 'join' && sh.m.t >= TUNE.shuttle.mission.dock.joinT * 0.5"],
      ["lit", "sh.m.step === 'lit' && sh.m.t > 0.5"], ["home", "sh.m.step === 'home' && sh.m.t > 1"]];
    const r7 = await page.evaluate((MOMENTS) => {
      const L = window.__lp, D = window.__dkH, H = window.__shmH, K = TUNE.shuttle.mission.dock, out = [];
      const runHome = (o) => {
        const frames = {}, ends = {}; let prev = sh.phase, maxStep = 0, last = D.offW(), offAtBurn = null, offTurnEnd = null, stShown = [], camW0 = null, aftAfter = 0, drawnRe = 0;
        for (let i = 0; i < 60 * 30; i++) {
          L.update(1 / 60);
          if (!o.ref) {
            const now = D.offW(); maxStep = Math.max(maxStep, now.distanceTo(last)); last = now;
            if (offAtBurn === null && sh.phase === "burn") offAtBurn = now.length();
            if (sh.phase === "turn") stShown.push(D.B().station.visible ? 1 : 0);
            if (shmAftView()) aftAfter++;
            if ((sh.phase === "reentry" || sh.phase === "glide") && (D.B().station.visible || D.B().hoopRing.visible || D.B().sparks.visible)) drawnRe++;
          }
          frames[sh.phase] = (frames[sh.phase] || 0) + 1;
          if (sh.phase !== prev) { ends[prev] = { x: +L.state.x.toFixed(2), y: +L.state.y.toFixed(2), z: +L.state.z.toFixed(2) }; prev = sh.phase; }
          if (sh.phase === "glide") break;
        }
        return { frames, ends, maxStep, offAtBurn, idx: sh.w ? sh.w.idx : null, stShownEnd: stShown.length ? stShown[stShown.length - 1] : null, aftAfter, drawnRe };
      };
      for (const [name, until] of MOMENTS) {
        const test = new Function("return " + until);
        D.toOrbit({ chase: name !== "aim" });
        // (aim: slid by his drag first -- the offset on)
        H.until(() => sh.m && test(), 70, () => { if (name === "aim" && sh.m && sh.m.step === "aim") L.api.setStick(-1, 0); });
        L.api.clearStick();
        const off0 = D.offW().length(), ot = sh.ot, step = sh.m.step, view = L.state.viewChase;
        shHome();
        const run = runHome({});
        // the reference: no mission, pressed at the same orbit time
        shm.off = true; H.toOrbit({ chase: true }); H.until(() => sh.ot >= ot - 1e-9, 70); shm.off = false;
        shHome();
        const ref = runHome({ ref: true });
        const same = ["turn", "burn", "reentry"].every(p => run.frames[p] === ref.frames[p] && JSON.stringify(run.ends[p]) === JSON.stringify(ref.ends[p])) && run.idx === ref.idx;
        // the bound on a frame's step: the offset's own largest, eased out over offOut (smoothstep: 1.5x the mean slope)
        // (the bound is the check's own, not read from the number it judges: the offset eased out over no less than 0.4 s
        // on a smoothstep -- its steepest frame 1.5x the mean -- in the undock too, where the house eases what is left)
        const EASE_MIN = 0.4, bound = Math.max(off0, K.station.gap * shScale() + 1e-9) * 1.5 / EASE_MIN / 60 * 1.05 + 1e-6;
        out.push({ name, step, view, off0: +off0.toFixed(2), maxStep: +run.maxStep.toFixed(3), bound: +bound.toFixed(3), offAtBurn: run.offAtBurn, same, idx: [run.idx, ref.idx], stGoneInTurn: run.stShownEnd, aftAfter: run.aftAfter, drawnRe: run.drawnRe });
      }
      return out;
    }, MOMENTS);
    console.log("DOCK THE HOUSE (A6)\n" + r7.map(r => "  " + JSON.stringify(r)).join("\n"));
    check("shuttle dock DK7 (A6): the house in the wait, the close, the aim (slid: the offset on), the join (half way up), the lit (docked) and the undock -- the drawn offset eased out, never snapped (no frame steps it more than a smoothstep over 0.4 s would), EXACTLY zero by the first frame of the burn; the station gone from the picture before re-entry and nothing of the dock drawn there; the mission's window shut; the turn, the burn and re-entry frame for frame the same as a flight with no mission, and the same runway",
      r7.length === 6 && r7.every(r => r.maxStep <= r.bound && r.offAtBurn === 0 && r.same && r.drawnRe === 0 && r.aftAfter === 0) && r7.find(r => r.name === "aim").off0 > 1 && r7.find(r => r.name === "join").off0 > 1 && r7.find(r => r.name === "lit").off0 > 5,
      JSON.stringify(r7));
    // a bang mid-dock (staged: nothing is solid up there), slid: nothing of it drawn in pieces; back on the pad with none
    // on, the model at sh.P, the rocket's station back; the next flight docks again
    const bang = await page.evaluate(() => {
      const L = window.__lp, D = window.__dkH, S = L.state;
      D.toOrbit({ chase: true }); D.toStep("aim", 40); L.api.setStick(-1, 0); for (let i = 0; i < 20; i++) L.update(1 / 60); L.api.clearStick();
      const before = { off: +D.offW().length().toFixed(2), st: D.B().station.visible };
      shBang(S.x, S.y, S.z);
      let drawn = 0, frames = 0;
      for (let i = 0; i < 60 * 8 && (S.exploding || frames === 0); i++) { L.update(1 / 60); frames++; const B = D.B(); if (S.exploding && (B.station.visible || B.hoopRing.visible || B.sparks.visible || (L.vehicleModel.userData.collar && L.vehicleModel.userData.collar.visible && L.vehicleModel.visible))) drawn++; }
      for (let i = 0; i < 30; i++) L.update(1 / 60);
      const after = { phase: sh.phase, m: !!sh.m, drawn, model: +L.vehicleModel.position.distanceTo(sh.P).toFixed(6), hid: shm.stationHid, st: D.B().station.visible };
      const p0 = L.flags.shmPayoffs || 0;
      D.toOrbit({ chase: true, noSpawn: true }); window.__shmH.until(() => (L.flags.shmPayoffs || 0) > p0, 70);
      return { before, after, again: (L.flags.shmPayoffs || 0) - p0 };
    });
    check("shuttle dock DK7 (A6): a bang mid-dock with the ship slid -- nothing of the dock drawn in pieces, back on the pad with no mission, his model at sh.P, the rocket's station given back, and the next flight docks again",
      bang.before.off > 1 && bang.before.st && bang.after.drawn === 0 && bang.after.phase === "pad" && !bang.after.m && bang.after.model === 0 && !bang.after.hid && !bang.after.st && bang.again === 1, JSON.stringify(bang));
    beat("DK7");
  });

  // ---- DK8 (A8). nothing of the ship inside the station, ever; never a solid
  await sec("DK8", async () => {
    const r8 = await page.evaluate(() => {
      const L = window.__lp, D = window.__dkH, K = TUNE.shuttle.mission.dock, V = THREE.Vector3;
      // (r2) the station's shapes read from TUNE (D.prims), and proved to hold every vertex of the station as built
      const covers = D.covers();
      const test = (label) => D.sweep(label);
      let nVerts = 0;
      const res = [];
      const note = (r) => { if (r.hits) res.push(r); return r; };
      let poses = 0;
      for (let kk = 0; kk < 3; kk++) for (const chase of [true, false]) {
        const view = chase ? "chase" : "seat";
        D.toOrbit({ chase, k: kk });
        // the close (the station coming down)
        D.toStep("close", 40); while (sh.m.step === "close") { L.update(1 / 60); if (sh.m.t % 0.5 < 1 / 60) { note(test(`k${kk} ${view} close`)); poses++; } }
        // the whole slide: a grid over the diamond, every clamp (full drags to each corner), the start
        const K2 = K.slide;
        for (let u = -1; u <= 1.001; u += 0.25) for (let v = -1; v <= 0.001; v += 0.25) {
          if (Math.abs(u) + Math.abs(v) > 1.0001) continue;
          sh.m.lat = u * K2.lat; sh.m.fore = v * K2.fore; sh.m.idleT = 0; L.update(1 / 60); note(test(`k${kk} ${view} slide ${u.toFixed(2)},${v.toFixed(2)}`)); poses++;
        }
        for (const [b, p] of [[1, 0], [-1, 0], [0, -1], [0, 1], [1, -1], [-1, -1]]) {
          sh.m.lat = 0; sh.m.fore = 0; sh.m.inside = false;
          for (let i = 0; i < 90 && sh.m.step === "aim"; i++) { sh.m.holdT = 0; L.api.setStick(b, p); L.update(1 / 60); if (i % 10 === 9) { note(test(`k${kk} ${view} drag ${b},${p}`)); poses++; } }
          L.api.clearStick();
          if (sh.m.step !== "aim") break;
        }
        // the assist's path and the join, hands-off from the start
        D.toOrbit({ chase, k: kk }); D.toStep("aim", 40);
        sh.m.idleT = K2.firstWait;
        for (let i = 0; i < 60 * 12 && !(sh.m.step === "lit" && sh.m.t > 0.2); i++) { L.update(1 / 60); if (i % 6 === 0 && (sh.m.step === "aim" || sh.m.step === "join")) { note(test(`k${kk} ${view} ${sh.m.step}`)); poses++; } }
      }
      // the six skip paths: the house in each step, the ship easing back down and turning for home under the station
      for (const st of ["wait", "close", "aim", "join", "lit", "home"]) {
        D.toOrbit({ chase: true, k: st === "aim" ? 0 : 2 });
        window.__shmH.until(() => sh.m && sh.m.step === st && sh.m.t > (st === "join" ? K.joinT * 0.5 : 0.3), 70, () => { if (sh.m && sh.m.step === "aim") L.api.setStick(1, 0); });
        L.api.clearStick(); shHome();
        for (let i = 0; i < 60 * 3; i++) { L.update(1 / 60); if (i % 3 === 0) { note(test(`skip ${st}`)); poses++; } }
      }
      // the probe can see: the ship lifted past the port (the ring up into the tunnel) is found
      D.toOrbit({ chase: true, k: 0 }); D.toStep("aim", 40);
      const T = shmDockT(0); sh.m.lat = T[0]; sh.m.fore = T[1]; sh.m.oy = K.station.gap + 2.5; sh.m.idleT = 0;
      shPoseModel(L.vehicleModel, 0); L.scene.updateMatrixWorld(true);
      const planted = test("planted: lifted 2.5 m past the port");
      nVerts = test("count").n;
      sh.m.oy = 0; sh.m.lat = 0; sh.m.fore = 0; L.update(1 / 60);
      // never a solid: no solid registered from the mission's file through a whole dock from the pad (every door into the
      // registry watched, the caller read off the stack: the world's own count moves as the scenery streams, so a count
      // is no measure), nothing solid at the station, and a solid planted there IS found by the same question
      const doors = ["solidAdd", "addSolidBox", "solidBox3", "solidCapsule", "solidRamp"], keep = {}; let adds = 0;
      for (const n of doors) { keep[n] = window[n]; window[n] = function () { if (/shuttlemission\.js/.test(new Error().stack || "")) adds++; return keep[n].apply(this, arguments); }; }
      D.toOrbit({ chase: true }); D.toStep("done", 60);
      const flightAdds = adds, p = D.B().station.position.clone(), at = !!L.solidQuery(p.x, p.y, p.z, 12, L.SOLID.AIR);
      // (the counter can see: a box added with the mission's file on the stack)
      const b0 = shmSeeded(() => addSolidBox(p.x + 500, p.y - 4, p.z, 4, 4, p.y + 4, null, "building"));
      const sees = adds - flightAdds; { const Ls = solidList(); Ls.splice(Ls.indexOf(b0), 1); }
      for (const n of doors) window[n] = keep[n];
      const b = addSolidBox(p.x, p.y - 4, p.z, 4, 4, p.y + 4, null, "building");
      const plantedSolid = !!L.solidQuery(p.x, p.y, p.z, 12, L.SOLID.AIR);
      const Ls = solidList(); Ls.splice(Ls.indexOf(b), 1);
      const solids = { flightAdds, sees, at, plantedSolid, gone: !L.solidQuery(p.x, p.y, p.z, 12, L.SOLID.AIR) };
      return { hits: res.slice(0, 12), nHit: res.length, poses, nVerts, planted, solids, covers };
    });
    console.log("DOCK NO INTERSECTION (A8)\n  " + JSON.stringify(r8));
    check(`shuttle dock DK8 (A8): nothing of the ship as drawn (${r8.nVerts} vertices: the orbiter, its fin, both doors open, the collar) is ever inside the station, nor the station inside the collar -- every start, chase and seat: the close, a grid over the whole slide, full drags to every clamp, the assist's path and the join; and the six skip paths (${r8.poses} poses, each named by its step and view); a pose planted past the port IS found`,
      r8.nHit === 0 && r8.poses > 500 && r8.nVerts > 1000 && r8.planted.hits > 0, JSON.stringify({ hits: r8.hits, poses: r8.poses, planted: r8.planted }));
    check("shuttle dock DK8 (A8, r2): the sweep judges the station as built -- its shapes read from TUNE (the numbers the builder reads), and every vertex of the built hull and of the port's ring inside them (to a millimetre)",
      r8.covers.n > 500 && r8.covers.out === 0, JSON.stringify(r8.covers));
    check("shuttle dock DK8 (A8): never blocking -- no solid registered from the mission's file through a whole dock (every door into the registry watched; the watcher IS seen to see one), nothing solid at the station, and a solid planted there IS found by the same question",
      r8.solids.flightAdds === 0 && r8.solids.sees >= 1 && !r8.solids.at && r8.solids.plantedSolid && r8.solids.gone, JSON.stringify(r8.solids));
    beat("DK8");
  });

  // ---- DK9 (A9). lifted outside; a drag in the join; a finger held through it
  await sec("DK9", async () => {
    const r9 = await page.evaluate(() => {
      const L = window.__lp, D = window.__dkH, K = TUNE.shuttle.mission.dock, out = {};
      // a lift outside the hoop: nothing on that frame or until `back` has passed; then it docks by itself
      D.toOrbit({ chase: true, k: 0 }); D.toStep("aim", 40); L.update(1 / 60);
      L.api.setStick(-1, 0); for (let i = 0; i < 18; i++) L.update(1 / 60);
      const r0 = L.flags.shmReleases || 0, outside = !sh.m.inside;
      L.api.clearStick();
      let relBy = -1; const at = [sh.m.lat, sh.m.fore];
      let firstMove = -1;
      for (let i = 0; i < 60 * 15 && relBy < 0; i++) { L.update(1 / 60); if (firstMove < 0 && Math.hypot(sh.m.lat - at[0], sh.m.fore - at[1]) > 1e-6) firstMove = +((i + 1) / 60).toFixed(3); if ((L.flags.shmReleases || 0) > r0) relBy = +((i + 1) / 60).toFixed(2); }
      out.liftOut = { outside, firstMove, relBy, by: sh.m.releaseBy, step: sh.m.step };
      // the join, hands-off and with a finger dragging hard through it: the same path, frame for frame; the join joinT long
      const join = (drag) => {
        D.toOrbit({ chase: true, k: 1 }); D.toStep("aim", 40);
        const T = D.T(); sh.m.lat = T[0]; sh.m.fore = T[1]; sh.m.idleT = 0; L.update(1 / 60);
        shmDockRelease(sh.m, "settle");
        const path = [], look = [sh.look.yaw, sh.look.pitch]; let n = 0;
        while (sh.m.step === "join") { if (drag) L.api.setStick(1, 1); L.update(1 / 60); n++; path.push([sh.m.lat, sh.m.fore, sh.m.oy].map(v => +v.toFixed(6)).join()); }
        const turned = Math.hypot(sh.look.yaw - look[0], sh.look.pitch - look[1]);
        return { path, n, turned, held: sh.m.dragHeld, step: sh.m.step };
      };
      const a = join(false), b = join(true);
      // ... and that finger, still held into the lit, is ignored until it lifts or centres; then the drag turns the ship
      const y0 = sh.look.yaw; for (let i = 0; i < 30; i++) { L.api.setStick(1, 1); L.update(1 / 60); }
      const stillIgnored = Math.abs(sh.look.yaw - y0);
      L.api.clearStick(); L.update(1 / 60);
      const y1 = sh.look.yaw; for (let i = 0; i < 30; i++) { L.api.setStick(1, 0); L.update(1 / 60); }
      L.api.clearStick();
      out.join = { n: a.n, joinT: K.joinT, same: a.path.join("|") === b.path.join("|"), turnedInJoin: +b.turned.toFixed(5), heldAfter: b.held, step: b.step, stillIgnored: +stillIgnored.toFixed(5), turnsAfterLift: +Math.abs(sh.look.yaw - y1).toFixed(4) };
      return out;
    });
    console.log("DOCK LIFT, JOIN (A9)\n  " + JSON.stringify(r9));
    const back = await page.evaluate(() => TUNE.shuttle.mission.dock.slide.back);
    check("shuttle dock DK9 (A9): lifted outside the hoop nothing docks -- no let-go on the lift's frame nor before `back` (0.5 s) has passed (then the coast in starts) -- and then it docks by itself, by the assist",
      r9.liftOut.outside && r9.liftOut.firstMove >= back - 1e-6 && r9.liftOut.firstMove <= back + 2 / 60 && r9.liftOut.relBy > r9.liftOut.firstMove && r9.liftOut.by === "assist", JSON.stringify(r9.liftOut));
    check("shuttle dock DK9 (A9): the join is the mission's own -- joinT long (to the frame), the same path frame for frame with a finger dragging hard through it as without, the ship's look unmoved by that finger, and the finger still ignored into the payoff until it lifts; (r2) and docked, after it lifts, a fresh drag still does not turn the ship (the look holds until the undock: DK18 drives it to the end)",
      Math.abs(r9.join.n - Math.round(r9.join.joinT * 60)) <= 1 && r9.join.same && r9.join.turnedInJoin === 0 && r9.join.heldAfter === true && r9.join.stillIgnored === 0 && r9.join.turnsAfterLift === 0, JSON.stringify(r9.join));
    beat("DK9");
  });

  // ---- DK10 (v238, EDITED to the parent's brief of 2026-12-07; v237 asked the pool's own draw to alternate). THE CARD IS
  // THE MISSION: through the card's own path (the vehicles screen, the shuttle's card, the tap rule's frames, the mission's
  // card) the dock's card twice running flies the dock twice -- the red case on v237, where the draw alternated -- then the
  // satellite's; then the way home, and the next flight from the pad with no picker is his card's again; and after a
  // reload (the storage kept, as the iPad keeps it) a flight with no picker is still his card's
  await sec("DK10", async () => {
    const fly = (key) => page.evaluate((key) => {
      const L = window.__lp, H = window.__shmH, b0 = L.flags.shmBegins || 0;
      const ok = key ? H.card(key) : true;
      const r = H.toOrbit({ chase: true, noSpawn: !!key, draw: true });
      return { card: key, ok, key: r.key, m: !!sh.m, begins: (L.flags.shmBegins || 0) - b0, mem: localStorage.getItem("lp.mission") };
    }, key);
    const keys = [];
    for (const k of ["dock", "dock", "satellite"]) keys.push(await fly(k));
    // the way home after the satellite, to the pad: the next flight, no picker
    keys.push(await page.evaluate(() => {
      const L = window.__lp, H = window.__shmH, back0 = L.flags.shuttleBackToPad || 0;
      shHome(); for (let i = 0; i < 60 * 400 && (L.flags.shuttleBackToPad || 0) === back0; i++) L.update(1 / 60);
      const b0 = L.flags.shmBegins || 0, back = (L.flags.shuttleBackToPad || 0) - back0;
      const r = H.toOrbit({ chase: true, noSpawn: true, draw: true });
      return { card: "(after landing, no picker)", ok: back === 1, key: r.key, m: !!sh.m, begins: (L.flags.shmBegins || 0) - b0, mem: localStorage.getItem("lp.mission") };
    }));
    keys.push(await fly("dock"));
    const mem = await page.evaluate(() => localStorage.getItem("lp.mission"));
    await page.reload(); await page.waitForFunction(() => !!window.__lp, null, { timeout: 60000 });
    // the harness's page wipes its storage as it loads: what the game had written is written back and read as the file reads it on load
    const reread = await page.evaluate((mem) => { localStorage.setItem("lp.mission", mem); window.__lp.lpRestoreChoice(); window.__lp.api.skipScreens(); return shm.chosen; }, mem);
    await page.evaluate(shmInstall); await page.evaluate(dkInstall);
    await page.waitForFunction(() => { window.__lp.api.setVehicle("shuttle"); return modelState.shuttleOrbiter === "ready" && modelState.shuttleStack === "ready"; }, null, { timeout: 90000, polling: 250 }).catch(() => {});
    await page.evaluate(() => { window.__lp.noRender = true; });
    keys.push(Object.assign(await fly(null), { card: "(after a reload, no picker)" }));
    console.log("DOCK THE CARD IS THE MISSION (v238)\n  " + JSON.stringify({ keys, reread }));
    const want = ["dock", "dock", "satellite", "satellite", "dock", "dock"];
    check("shuttle dock DK10 (v238, EDITED: the card is the mission) -- through the card's own path the dock's card twice running flies the dock twice, then the satellite's the satellite; after the way home the next flight from the pad (no picker) is the satellite again; the dock's card, and after a reload (the storage kept) a flight with no picker flies the dock -- each a mission begun (flags.shmBegins +1, sh.m set)",
      keys.length === 6 && keys.every((r, i) => r.ok && r.key === want[i] && r.m && r.begins === 1) && reread === "dock", JSON.stringify({ keys, reread }));
    const starts = await page.evaluate(() => { const D = window.__dkH, out = []; for (let i = 0; i < 9; i++) { D.toOrbit({ chase: true }); out.push(sh.m.k); } return out; });
    console.log("DOCK STARTS\n  " + JSON.stringify(starts));
    check("shuttle dock DK10: over nine docks the start (left, right or ahead of the hoop) is never the same twice running, and every one comes up",
      starts.length === 9 && starts.every((k, i) => i === 0 || k !== starts[i - 1]) && new Set(starts).size === 3, JSON.stringify(starts));
    beat("DK10");
  });

  // ---- DK11, DK12. nothing accumulates; the sounds once each, by origin
  await sec("DK11", async () => {
    const r11 = await page.evaluate(() => {
      const L = window.__lp, D = window.__dkH, H = window.__shmH, out = { flights: [] };
      const ids = () => { const s = new Set(), B = D.B(), col = L.vehicleModel.userData.collar; for (const root of [B.station, B.hoopEdge, B.hoopRing, B.sparks, col]) root && root.traverse(o => { if (o.geometry) s.add(o.geometry.uuid); if (o.material) s.add(o.material.uuid); }); return [...s].sort().join(); };
      const calls = { clunk: 0, chime: 0, worldThunk: 0, worldChime: 0 };
      const wrap = (n, mine, world) => { const f = window[n]; window[n] = function () { if (/shuttlemission\.js/.test(new Error().stack || "")) calls[mine]++; else calls[world]++; return f.apply(this, arguments); }; return () => { window[n] = f; }; };
      const un = [wrap("thunk", "clunk", "worldThunk"), wrap("chime", "chime", "worldChime")];
      let mineAdds = 0, counting = false; const sAdd = L.scene.add, aiT0 = carrier.aiT;
      L.scene.add = function (...o) { if (counting && /shuttlemission\.js/.test(new Error().stack || "")) mineAdds++; return sAdd.apply(this, o); };
      const clearCarrier = () => { for (const a of carrier.ai) { L.scene.remove(a.g); a.g.traverse(o => { if (o.userData.ownGeo && o.geometry) o.geometry.dispose(); }); } carrier.ai.length = 0; carrier.aiT = TUNE.carrier.aiEvery; };
      for (let k = 0; k < 3; k++) {
        D.toOrbit({ chase: true }); D.toStep("aim", 40);
        L.api.spawnAt(0, 0); L.api.skipScreens(); for (let i = 0; i < 5; i++) L.update(1 / 60);
        const relaunch = { m: !!sh.m, st: D.B().station.visible, hoop: D.B().hoopRing.visible, model: +L.vehicleModel.position.distanceTo(sh.P).toFixed(6) };
        for (const q in calls) calls[q] = 0;
        D.toOrbit({ chase: true, noSpawn: true }); H.until(() => sh.m.step === "home" && sh.m.undocked, 80);
        const sounds = Object.assign({}, calls);
        L.api.setVehicle("shuttle"); spawnAtAirport(shmPadAirport());   /* (v238 r2) as his mission card spawns him */ L.api.skipScreens(); for (let i = 0; i < 5; i++) L.update(1 / 60);
        clearCarrier();
        out.flights.push({ relaunch, sounds, kids: L.scene.children.length, ids: ids() });
        counting = true;
      }
      // the two missions alternating: the scene's children the same after each pair
      const pairs = [];
      for (let p = 0; p < 2; p++) { for (const key of ["satellite", "dock"]) { H.toOrbit({ chase: true, key }); H.until(() => (L.flags.shmPayoffs || 0) > 0 && sh.m && (sh.m.step === "done" || sh.m.step === "home"), 80); } L.api.setVehicle("shuttle"); spawnAtAirport(shmPadAirport());   /* (v238 r2) as his mission card spawns him */ L.api.skipScreens(); for (let i = 0; i < 5; i++) L.update(1 / 60); clearCarrier(); pairs.push(L.scene.children.length); }
      // the counter can see: the dock's things built once more by its own file
      const built = shm.built, before = mineAdds, kids0 = L.scene.children.slice();
      shm.built = Object.assign({}, built, { dock: shmDockEnsure() });
      out.planted = mineAdds - before;
      for (const o of L.scene.children.slice()) if (!kids0.includes(o)) L.scene.remove(o);
      shm.built = built;
      out.mineAdds = before; out.pairs = pairs;
      L.scene.add = sAdd; un.forEach(f => f()); carrier.aiT = aiT0;
      return out;
    });
    console.log("DOCK ACCUMULATION, SOUNDS\n  " + JSON.stringify(r11));
    const [f1, f2, f3] = r11.flights;
    check("shuttle dock DK11: nothing of the dock accumulates -- a relaunch mid-aim leaves none of it drawn and his model at sh.P; over three docks with the card picked again between them no scene.add from shuttlemission.js after the first (the counter IS seen to see the dock built once more), the scene's children the same number each time (the carrier's jets, on the page's clock, cleared first) and every geometry and material of the dock the very same objects; the two missions alternating leave the scene the same after each pair",
      r11.flights.every(f => !f.relaunch.m && !f.relaunch.st && !f.relaunch.hoop && f.relaunch.model === 0) && r11.mineAdds === 0 && r11.planted > 0 && f2.kids === f1.kids && f3.kids === f1.kids && f2.ids === f1.ids && f3.ids === f1.ids && r11.pairs[0] === r11.pairs[1],
      JSON.stringify({ flights: r11.flights.map(f => ({ relaunch: f.relaunch, kids: f.kids })), mineAdds: r11.mineAdds, planted: r11.planted, pairs: r11.pairs }));
    check("shuttle dock DK12: the clunk as the collar meets the port and the chime as the last window lights each sound exactly once a dock, from the mission's own file (the world's thunks counted apart), and none after a relaunch until the next dock plays them",
      r11.flights.every(f => f.sounds.clunk === 1 && f.sounds.chime === 1), JSON.stringify(r11.flights.map(f => f.sounds)));
    beat("DK11");
  });

  // ---- DK13. the streams (a fresh page, both GLBs landed first)
  await sec("DK13", async () => {
    const p2 = await newPage(1024, 768);
    await p2.page.evaluate(shmInstall); await p2.page.evaluate(dkInstall);
    await p2.page.evaluate(() => { const L = window.__lp; L.noRender = true; L.api.setVehicle("shuttle"); spawnAtAirport(shmPadAirport());   /* (v238 r2) as his mission card spawns him */ L.api.skipScreens(); });
    await p2.page.waitForFunction(() => modelState.shuttleOrbiter === "ready" && modelState.shuttleStack === "ready", null, { timeout: 90000, polling: 200 }).catch(() => {});
    const d = await p2.page.evaluate(() => {
      const L = window.__lp, D = window.__dkH, H = window.__shmH;
      const mine = () => /shuttlemission\.js/.test(new Error().stack || "");
      const n = { page: 0, rnd: 0, sh: 0 }, R = Math.random, Rn = window.rnd, Rs = window.shRnd;
      Math.random = function () { if (mine()) n.page++; return R.apply(this, arguments); };
      window.rnd = function () { if (mine()) n.rnd++; return Rn.apply(this, arguments); };
      window.shRnd = function () { if (mine()) n.sh++; return Rs.apply(this, arguments); };
      shm.off = true; H.toOrbit({ chase: true }); shm.off = false;
      D.toOrbit({ chase: true });
      const key = sh.m && sh.m.key;
      H.until(() => sh.m.step === "home" && sh.m.undocked, 80);
      const flight = Object.assign({}, n);
      // the counters can see: the dock's builds with its own stream taken away draw on the page's
      const keepS = window.shmDockSeeded; window.shmDockSeeded = (fn) => fn();
      const s0 = n.page; shmDockEnsure(); const sees = n.page - s0;
      window.shmDockSeeded = keepS;
      Math.random = R; window.rnd = Rn; window.shRnd = Rs;
      // the dock's build draws nothing of the missions' stream (shmRnd): its ensure and a model of him built (the
      // satellite's spots and sparks unmoved); and the reader can see -- the same build on shmRnd moves it
      const g = new THREE.Group(), seed0 = shmSeed; shmSeeded(() => { const B = shmDockEnsure(); const keep = shm.built; shm.built = Object.assign({}, keep, { dock: B }); shmDockModel(g, 1); shm.built = keep; });
      const dockMoved = shmSeed !== seed0;
      const seed1 = shmSeed; window.shmDockSeeded = (fn) => shmSeeded(fn); shmDockEnsure(); window.shmDockSeeded = keepS;
      const plantMoved = shmSeed !== seed1;
      // the extra things those builds made, taken away again
      return { key, flight, sees, dockMoved, plantMoved, landed: modelState.shuttleOrbiter + "/" + modelState.shuttleStack };
    });
    await p2.page.close();
    check("shuttle dock DK13: the dock draws nothing from the page's stream, the game's rnd() or the shuttle's shRnd -- from the pad through its undock, no draw on any of the three with shuttlemission.js on the stack (both GLBs landed first: " + d.landed + "); the counter IS seen to count a dock build with its own stream taken away",
      d.landed === "ready/ready" && d.key === "dock" && d.flight.page === 0 && d.flight.rnd === 0 && d.flight.sh === 0 && d.sees > 0, JSON.stringify(d));
    check("shuttle dock DK13 (A7): the dock's build (its station, its hoop, a collar on a model of him) draws nothing of the missions' own stream shmRnd -- so no satellite flight's draws move (its spots, its sparks, the noisy seeds' hoops); the same build put on shmRnd IS seen to move it",
      !d.dockMoved && d.plantMoved, JSON.stringify(d));
    beat("DK13");
  });

  // ---- DK14. the seat's window (R4, R4b, R4c, R4d for the dock)
  await sec("DK14", async () => {
    const r14 = [];
    for (const [w, h] of VP4) {
      await resize(page, w, h);
      r14.push(await page.evaluate(([w, h]) => {
        const L = window.__lp, D = window.__dkH, C = L.camera, K = TUNE.shuttle.mission.dock, out = { vp: w + "x" + h, steps: {}, under: [], minClear: 1e9, planted: 0, corners: 0 };
        const lowest = (pts) => { C.updateMatrixWorld(); let y = -1e9; for (const p of pts) { const q = D.px(p); if (q.z < 1) y = Math.max(y, q.y); } return y; };
        const scan = (dashTop, planted) => {
          const parts = [["ring", D.circle(D.ringW(), K.collar.ringR + K.collar.ringTube, 16)], ["port", D.circle(D.portW(), K.station.portR + K.station.portTube, 12)]];
          if (D.B().hoopRing.visible) parts.push(["hoop", D.circle(D.hoopW(), D.B().hoopRing.scale.x / shScale(), 24)]);
          let bad = 0;
          for (const [n, pts] of parts) { const clear = dashTop - lowest(pts); if (!planted) out.minClear = Math.min(out.minClear, Math.round(clear)); if (clear < 0) { bad++; if (!planted && out.under.length < 6) out.under.push([sh.m.step, n, Math.round(clear)]); } }
          return bad;
        };
        D.toOrbit({ chase: false });
        let f = 0;
        for (; f < 60 * 80 && !(sh.m.step === "home" && sh.m.undocked && !shmAftView()); f++) {
          // in the aim, the ship staged at each corner in turn (0.5 s each), then hands-off
          if (sh.m.step === "aim" && sh.m.t < 2.0) { const c = [[-1, 0], [1, 0], [0, -1], [0, 0]][Math.floor(sh.m.t / 0.5)]; sh.m.lat = c[0] * K.slide.lat; sh.m.fore = c[1] * K.slide.fore; sh.m.inside = false; sh.m.idleT = 0; out.corners++; }
          L.update(1 / 60);
          if (!shmAftView() || f % 6) continue;
          out.steps[sh.m.step] = (out.steps[sh.m.step] || 0) + 1;
          const dashTop = el.dash.getBoundingClientRect().top;
          scan(dashTop, false);
          if (f % 60 === 0) out.planted += scan(0, true) > 0 ? 1 : 0;
        }
        for (let i = 0; i < 60 * 4 && (shm.camW > 0 || i < 30); i++) L.update(1 / 60);
        const hb = el.skipBtn, cs = getComputedStyle(hb);
        out.house = { shown: !hb.classList.contains("hidden") && cs.display !== "none" && +cs.opacity > 0.5, target: hb.dataset.target, calm: hb.hasAttribute("data-calm"), anim: cs.animationName, win: shmAftView(), camW: shm.camW };
        return out;
      }, [w, h]));
    }
    console.log("DOCK WINDOW ABOVE THE DASH (R4)\n" + r14.map(r => "  " + JSON.stringify(r)).join("\n"));
    check("shuttle dock DK14 (R4): through the seat's mission window, in every step it shows (the wait as the doors open, the close, the aim with the ship at each corner, the join, the lit, the done, the undock), the collar's ring, the hoop and the station's port are never under the dash line -- four screens; a dash line planted at the top of the screen IS seen to catch them",
      r14.length === 4 && r14.every(r => r.under.length === 0 && ["wait", "close", "aim", "join", "lit", "done", "home"].every(st => r.steps[st] > 0) && r.planted > 0 && r.corners > 60), JSON.stringify(r14.map(r => ({ vp: r.vp, under: r.under, minClear: r.minClear, steps: r.steps, planted: r.planted }))));
    check("shuttle dock DK14 (R4b): once the dock is over and its window has shut, the house is shown again and pulsing -- four screens",
      r14.every(r => r.house.shown && r.house.target === "house" && !r.house.calm && r.house.anim === "homePulse" && !r.house.win && r.house.camW === 0), JSON.stringify(r14.map(r => r.house)));
    await resize(page, 1280, 800);
    const r14cd = await page.evaluate(() => {
      const L = window.__lp, D = window.__dkH, H = window.__shmH, C = L.camera, out = { c: { worst: 0 }, d: [] };
      // R4c: a dock cut short by the house in the close; the NEXT mission's window (the satellite's) frames his own bay
      D.toOrbit({ chase: false }); D.toStep("close", 40); L.update(1 / 60); shHome();
      for (let i = 0; i < 60 * 30 && !(sh.phase === "turn" && sh.doors <= 0.5); i++) L.update(1 / 60);
      // (v239, EDITED: the satellite rebuilt long) its doors under his hold (lifted once if a finger was down as it
      // began, then held), on to the choice with the three in the bay, 2 s on; the middle one on the glass
      H.toOrbit({ chase: false, key: "satellite" });
      for (let i = 0; i < 60 * 40 && !(sh.m && sh.m.step === "choose" && sh.m.k.stepT[1] >= 2); i++) { if (sh.m && sh.m.step === "doors") { if (sh.m.k.ignore) L.api.clearStick(); else L.api.setStick(0, 0); } else L.api.clearStick(); L.update(1 / 60); if (shmAftView()) out.c.worst = Math.max(out.c.worst, Math.round(C.position.distanceTo(sh.P))); }
      L.api.clearStick(); out.c.step = sh.m && sh.m.step;
      const q = shm.built.satellite.sats[1].position.clone().project(C); out.c.onGlass = out.c.step === "choose" && shm.built.satellite.sats[1].visible && Math.abs(q.x) < 1 && Math.abs(q.y) < 1 && q.z < 1; out.c.dockDrawn = D.B().station.visible;
      // R4d: from the seat, the house in the close, the aim and the join: the window shut from the frame after, his body hidden
      for (const st of ["close", "aim", "join"]) {
        D.toOrbit({ chase: false }); H.until(() => sh.m && sh.m.step === st && sh.m.t >= 0.2, 70);
        const orb = () => { const U = L.vehicleModel && L.vehicleModel.userData; for (let o = U && U.orb; o; o = o.parent) if (!o.visible) return false; return !!(U && U.orb); };
        const before = { win: shmAftView(), orb: orb() };
        shHome();
        let open = 0, drawn = 0, n = 0;
        for (let i = 0; i < 180; i++) { L.update(1 / 60); if (shSeatOut()) continue; n++; if (shmAftView()) open++; if (orb()) drawn++; }
        out.d.push({ st, before, n, open, drawn, view: L.state.viewChase ? "chase" : "seat" });
      }
      return out;
    });
    check("shuttle dock DK14 (R4c; v239, EDITED: the satellite's window read at its choice, the three in the bay): after a dock the house cut short in the close, the next mission's seat window frames his own bay -- the camera never further than 150 m from him, the satellite on the glass, nothing of the dock drawn",
      r14cd.c.worst > 0 && r14cd.c.worst < 150 && r14cd.c.onGlass && !r14cd.c.dockDrawn, JSON.stringify(r14cd.c));
    check("shuttle dock DK14 (R4d): from the seat, the house pressed in the close, the aim and the join -- the dock's window open before (his ship drawn in it), shut from the frame after the press and his own body hidden again, for the 3 s after, still in the seat",
      r14cd.d.length === 3 && r14cd.d.every(r => r.before.win && r.before.orb && r.n > 60 && r.open === 0 && r.drawn === 0 && r.view === "seat"), JSON.stringify(r14cd.d));
    await resize(page, 1024, 768);
    beat("DK14");
  });

  // ---- DK15 (Q-43 b). Tower Bridge's leaves coming down shut: heard only near London
  await sec("DK15", async () => {
    const r15 = await page.evaluate(() => {
      const L = window.__lp, D = window.__dkH, out = {};
      const listen = () => { const n = { thunk: 0, noise: 0 }, t = window.thunk, b = window.noiseBurst;
        window.thunk = function () { if (/london\.js/.test(new Error().stack || "")) n.thunk++; return t.apply(this, arguments); };
        window.noiseBurst = function () { if (/london\.js/.test(new Error().stack || "")) n.noise++; return b.apply(this, arguments); };
        return () => { window.thunk = t; window.noiseBurst = b; return n; }; };
      const shut = () => { const T = ldn.tb, asks = window.ldTbAsks; window.ldTbAsks = () => false; T.state = "fall"; T.open = 1e-4; ldTbUpdate(1 / 60); window.ldTbAsks = asks; return T.state; };
      // in orbit, mid-aim
      D.toOrbit({ chase: true }); D.toStep("aim", 40);
      let stop = listen(); out.orbit = { state: shut(), far: Math.round(Math.hypot(L.state.x - ldn.tb.x, L.state.z - ldn.tb.z)) }; Object.assign(out.orbit, stop());
      // near London: a plane over the river by the bridge
      L.api.setVehicle("prop"); L.api.spawnAt(0, 0); L.api.skipScreens(); for (let i = 0; i < 3; i++) L.update(1 / 60);
      L.state.x = ldn.tb.x + 300; L.state.z = ldn.tb.z; L.state.y = 120;
      stop = listen(); out.near = { state: shut(), far: Math.round(Math.hypot(L.state.x - ldn.tb.x, L.state.z - ldn.tb.z)) }; Object.assign(out.near, stop());
      return out;
    });
    check("shuttle dock DK15 (Q-43 b): Tower Bridge's leaves coming down shut make their thunk and its rumble only near London -- none heard in orbit mid-dock (the shuttle's own clank is the dock's), and both heard over the river by the bridge",
      r15.orbit.state === "settle" && r15.orbit.thunk === 0 && r15.orbit.noise === 0 && r15.near.state === "settle" && r15.near.thunk === 1 && r15.near.noise >= 1 && r15.near.far < 3200, JSON.stringify(r15));
  });

  // ---- DK16. a noisy finger (in the page), six seeds, iPad portrait, both views: no bang, each docks
  await sec("DK16", async () => {
    await resize(page, 820, 1180);
    const res = [];
    for (let seed = 1; seed <= 6; seed++) res.push(await dkNoisyRun(page, { seed, chase: seed % 2 === 1 }));
    await resize(page, 1024, 768);
    console.log("DOCK NOISY FINGER (820x1180, in the page)\n" + res.map(r => "  " + JSON.stringify(r)).join("\n"));
    const own = res.filter(r => (r.by === "lift" || r.by === "hold") && r.assist === 0).length;
    check(`shuttle dock DK16: a noisy finger (wobbling, lifting, overshooting) on six seeds, iPad portrait, chase and seat -- no bang, every one docks inside 60 s of orbit; ${own} of 6 by his own act (a lift or a hold, the coast in having moved it not at all), printed`,
      res.length === 6 && res.every(r => r.bangs === 0 && r.payAt > 0 && r.payAt <= 60), JSON.stringify(res));
    beat("DK16");
  });

  // ---- DK17 (r2). the way home, whole: after a COMPLETED dock, after a SKIPPED dock, and on the next flight (the pool's own
  // draw, unpinned: the satellite) -- each flown hands-off from the house to the stop, against a flight with no mission
  // pressed at the same orbit time: no bang, wheels down at touchdown, the same runway and the same stop; nothing of the
  // dock drawn from the burn on (and on the next flight not on any frame from the pad)
  await sec("DK17", async () => {
    const r17 = await page.evaluate(() => {
      const L = window.__lp, D = window.__dkH, H = window.__shmH, S = L.state, out = [];
      // (drawn = in the picture: a mesh of it shown and inside the camera's frustum; which one, counted)
      const fr = new THREE.Frustum(), pm = new THREE.Matrix4(), what = {};
      const inPic = (root) => { let any = false; root.traverse(o => { if (any || !(o.isMesh || o.isPoints) || !o.geometry) return; for (let p = o; p; p = p.parent) if (!p.visible) return; if (o.isPoints || fr.intersectsObject(o)) any = true; }); return any; };
      const dockDrawn = () => {
        const B = D.B(), col = L.vehicleModel.userData.collar, C = L.camera; C.updateMatrixWorld(); L.scene.updateMatrixWorld(true);
        fr.setFromProjectionMatrix(pm.multiplyMatrices(C.projectionMatrix, C.matrixWorldInverse));
        let d = false;
        for (const [nm, o] of [["station", B.station], ["hoop", B.hoopRing], ["hoopEdge", B.hoopEdge], ["sparks", B.sparks], ["collar", col]]) if (o && inPic(o)) { d = true; what[sh.phase + ":" + nm] = (what[sh.phase + ":" + nm] || 0) + 1; }
        return d;
      };
      const fly = (watch) => {
        const R = { order: [], bangs: 0, gearTd: null, drawnFromBurn: 0, drawnAll: 0, idx: sh.w ? sh.w.idx : null, l0: L.flags.shuttleLandings || 0 };
        let burnSeen = false;
        for (let i = 0; i < 60 * 400; i++) {
          const was = S.exploding;
          L.update(1 / 60);
          if (S.exploding && !was) R.bangs++;
          const ph = sh.phase;
          if (R.order[R.order.length - 1] !== ph) { R.order.push(ph); if (ph === "rollout") R.gearTd = sh.gear; }
          if (ph === "burn") burnSeen = true;
          if (watch) { const d = dockDrawn(); if (d) { R.drawnAll++; if (burnSeen) R.drawnFromBurn++; if (ph !== "turn" && ph !== "burn") R.drawnFromRe = (R.drawnFromRe || 0) + 1; } }
          if (ph === "stopped" && sh.t > 0.5) break;
        }
        R.stop = [+S.x.toFixed(1), +S.z.toFixed(1)]; R.landings = (L.flags.shuttleLandings || 0) - R.l0; R.phase = sh.phase; R.what = Object.assign({}, what); for (const k in what) delete what[k];
        return R;
      };
      const ref = (ot) => { shm.off = true; H.toOrbit({ chase: true, draw: true });   // (draw: nothing chosen -- no mission flies anyway: shm.off)
        H.until(() => sh.ot >= ot - 1e-9, 90); shm.off = false; shHome(); return fly(false); };
      const one = (name, setup) => {
        let pre = 0;
        const key = setup((d) => { pre += d; });
        const ot = sh.ot;
        if (!shHome()) return { name, noHome: true, key };
        const run = fly(true);
        const r = ref(ot);
        return { name, key, pre, ot: +ot.toFixed(2), run, ref: { order: r.order, idx: r.idx, stop: r.stop, bangs: r.bangs, gearTd: r.gearTd } };
      };
      // a completed dock: hands-off to the undock
      out.push(one("completed", () => { D.toOrbit({ chase: true }); H.until(() => sh.m.step === "home" && sh.m.undocked, 90); return sh.m.key + ":" + sh.m.step + ":" + sh.m.undocked; }));
      // a skipped dock: the house in the aim, the ship slid
      out.push(one("skipped", () => { D.toOrbit({ chase: false }); D.toStep("aim", 40); L.api.setStick(1, 0); for (let i = 0; i < 20; i++) L.update(1 / 60); L.api.clearStick(); return sh.m.key + ":" + sh.m.step; }));
      // the next flight (v238, EDITED: his card -- the satellite's -- not the pool's draw), hands-off to its payoff -- watched from the pad
      out.push(one("next", (mark) => {
        H.toOrbit({ chase: true, key: "satellite" });
        const key = sh.m && sh.m.key, p0 = L.flags.shmPayoffs || 0;
        H.until(() => (L.flags.shmPayoffs || 0) > p0 && sh.m.step === "done", 60, () => { if (dockDrawn()) mark(1); });
        for (let i = 0; i < 60 * 3; i++) { L.update(1 / 60); if (dockDrawn()) mark(1); }
        return key + ":" + sh.m.step;
      }));
      return out;
    });
    console.log("DOCK THE WAY HOME (r2)\n" + r17.map(r => "  " + JSON.stringify(r)).join("\n"));
    const ORDER = "turn,burn,reentry,glide,final,rollout,stopped";
    check("shuttle dock DK17 (r2): the way home after a COMPLETED dock, after a SKIPPED one (the house in the aim, slid), and on the next flight (v238: the satellite's card) -- flown hands-off from the house to the stop: every phase in order, no bang, wheels down at touchdown, one landing, the same runway and the same stop (to the metre) as a flight with no mission pressed at the same orbit time; nothing of the dock in the picture from re-entry on (after a completed dock the station drifts off lit through the turn and the burn, as designed; after the house, nothing from the burn on), and on the next flight not on any frame from the pad",
      r17.length === 3 && r17.every(r => !r.noHome && r.run.order.join() === ORDER && r.run.bangs === 0 && r.run.gearTd >= 0.99 && r.run.landings === 1 && r.run.idx === r.ref.idx && r.ref.order.join() === ORDER && Math.hypot(r.run.stop[0] - r.ref.stop[0], r.run.stop[1] - r.ref.stop[1]) <= 1 && !r.run.drawnFromRe && (r.name === "completed" || r.run.drawnFromBurn === 0)) &&
      /^dock:home:true$/.test(r17[0].key) && /^dock:aim$/.test(r17[1].key) && /^satellite:/.test(r17[2].key) && r17[2].pre === 0 && r17[2].run.drawnAll === 0,
      JSON.stringify(r17));
    beat("DK17");
  });

  // ---- DK18 (r2). his drag after the join: docked, the ship's look HOLDS (the mission's, as in the aim and the join) through
  // the lit, the done and the undock until the ship is clear -- so the whole lit station stays in the clear rect and
  // nothing of the ship sweeps through the station drifting off; then the drag is his again
  await sec("DK18", async () => {
    const r18 = [];
    for (const [w, h] of VP4) for (const chase of [true, false]) {
      await resize(page, w, h);
      r18.push(await page.evaluate(([chase, w, h]) => {
        const L = window.__lp, D = window.__dkH, out = { vp: w + "x" + h, chase };
        // (the clear rect read as the frame is drawn: on the pad the buttons are others)
        const inR = (p) => { const R = shmRect(); return p.z < 1 && p.nx >= R.x0 - 0.005 && p.nx <= R.x1 + 0.005 && p.ny >= R.y0 - 0.005 && p.ny <= R.y1 + 0.005; };
        const kk = (w + (chase ? 1 : 0)) % 3;
        // hands-off first: the camera frame by frame from the lit to the end of the undock, the reference
        const camAt = () => L.camera.position.clone().sub(sh.P).toArray().concat(L.camera.quaternion.toArray());
        D.toOrbit({ chase, k: kk }); D.toStep("lit", 60);
        const refCam = []; let refEndWhole = null;
        for (let i = 0; i < 60 * 12 && !(sh.m.step === "home" && sh.m.undocked); i++) { L.update(1 / 60); refCam.push(camAt()); }
        D.toOrbit({ chase, k: kk }); D.toStep("lit", 60);
        const look0 = [sh.look.yaw, sh.look.pitch];
        let frames = 0, outFr = 0, hits = 0, sweeps = 0, firstHit = null, undockFrames = 0, camDiff = 0, endWhole = null;
        const dirs = [[1, 1], [-1, 0], [0, -1], [1, -1]];
        for (let i = 0; i < 60 * 12 && !(sh.m.step === "home" && sh.m.undocked); i++) {
          const dd = dirs[Math.floor(i / 45) % dirs.length]; L.api.setStick(dd[0], dd[1]); L.update(1 / 60); frames++;
          const c = camAt(), r = refCam[i]; if (r) camDiff = Math.max(camDiff, ...c.map((v, j) => Math.abs(v - r[j])));
          if (sh.m.step === "lit" || sh.m.step === "done") {
            const st = D.B().station, bb = shmDockStationBox(); st.updateMatrixWorld(true);
            let n = 0; for (let q = 0; q < 8; q++) if (inR(D.px(new THREE.Vector3(q & 1 ? bb.max.x : bb.min.x, q & 2 ? bb.max.y : bb.min.y, q & 4 ? bb.max.z : bb.min.z).applyMatrix4(st.matrixWorld)))) n++;
            if (n < 8) outFr++;
            if (sh.m.step === "done" && sh.m.t >= TUNE.shuttle.mission.dock.payoff.hold - 0.1 && endWhole === null) endWhole = n;
          }
          if (sh.m.step === "home" && !sh.m.undocked) { undockFrames++; if (i % 3 === 0) { const s = D.sweep("undock"); sweeps++; if (s.hits) { hits += s.hits; firstHit = firstHit || s; } } }
        }
        out.turned = +Math.hypot(sh.look.yaw - look0[0], sh.look.pitch - look0[1]).toFixed(6); out.camDiff = +camDiff.toExponential(2); out.endWhole = endWhole; out.refFrames = refCam.length;
        out.frames = frames; out.outFr = outFr; out.hits = hits; out.sweeps = sweeps; out.firstHit = firstHit; out.undockFrames = undockFrames; out.undocked = sh.m.undocked;
        // the drag his again once the ship is clear: a fresh drag turns the ship
        L.api.clearStick(); L.update(1 / 60);
        const y1 = sh.look.yaw; for (let i = 0; i < 30; i++) { L.api.setStick(1, 0); L.update(1 / 60); } L.api.clearStick();
        out.turnsAfter = +Math.abs(sh.look.yaw - y1).toFixed(4);
        return out;
      }, [chase, w, h]));
    }
    // the sweep can see: the ship lifted through the station as it drifts off IS found
    const plant = await page.evaluate(() => {
      const L = window.__lp, D = window.__dkH, K = TUNE.shuttle.mission.dock;
      D.toOrbit({ chase: true, k: 0 }); window.__shmH.until(() => sh.m.step === "home" && !sh.m.undocked && sh.m.t > 0.5, 90);
      const keep = sh.m.oy; sh.m.oy = K.station.gap + 4; shPoseModel(L.vehicleModel, 0); L.scene.updateMatrixWorld(true);
      const s = D.sweep("planted"); sh.m.oy = keep; L.update(1 / 60);
      return { hits: s.hits, what: s.what };
    });
    await resize(page, 1024, 768);
    console.log("DOCK DRAG AFTER THE JOIN (r2)\n" + r18.map(r => "  " + JSON.stringify(r)).join("\n") + "\n  planted " + JSON.stringify(plant));
    check("shuttle dock DK18 (r2): a drag held through the lit, the done and the undock (four directions in turn) -- the ship's look holds (the mission's, as in the aim and the join: the ship is docked) and the picture is the hands-off one frame for frame (the camera to a micrometre), the whole lit station inside the clear rect at the end of the done (as DK5) -- and nothing of the ship as drawn ever passes through the station drifting off (the sweep every third frame of the undock; a ship planted through it IS found); once clear, a fresh drag turns the ship -- four screens, chase and seat",
      r18.length === 8 && r18.every(r => r.turned === 0 && r.camDiff < 1e-6 && r.endWhole === 8 && r.frames === r.refFrames && r.hits === 0 && r.sweeps > 40 && r.undocked && r.turnsAfter > 0.01) && plant.hits > 0,
      JSON.stringify({ r18, plant }));
    beat("DK18");
  });

  check("shuttle dock: no page errors (models " + landed + ")", errors.length === 0, JSON.stringify(errors.slice(0, 5)));
  await page.close();
};

// one noisy dock, pad to contact: the hand drags about in the wait and the close, then aims at the hoop on its screen
// with slop and lets go when it sees it go green (after a reaction time; sometimes it just keeps pushing)
async function dkNoisyRun(page, F) {
  const finger = makeFinger(page, { input: "page" });
  await finger.init();
  const geo = await page.evaluate(([chase, seed]) => { { let h = Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b); h ^= h >>> 13; shmSeed = h >>> 0; } shm.lastStart = -1; window.__dkH.toOrbit({ chase }); return { W: innerWidth, H: innerHeight, span: Math.min(innerWidth, innerHeight), rx: TUNE.dragRangeX, ry: TUNE.dragRangeY }; }, [F.chase, F.seed]);
  const mul = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const rand = mul(F.seed * 7919);
  const Hd = { down: false, ox: 0, oy: 0, cur: [0, 0], nextLift: 2 + rand() * 4, liftUntil: -1, greenAt: -1, react: 0.25 + rand() * 0.6, letGoes: rand() < 0.8, ph: rand() * 6.3, wanderT: 0, wander: [0, 0] };
  await page.evaluate(() => { window.__dkProbe = () => { const m = sh.m, D = window.__dkH; if (!m) return { step: null }; const out = { step: m.step, inside: m.inside, payoffs: window.__lp.flags.shmPayoffs || 0 }; if (m.step === "aim") { const a = D.px(D.ringW()), b = D.px(D.hoopW()); out.d = [b.x - a.x, b.y - a.y]; } return out; }; });
  let view = await page.evaluate(() => window.__dkProbe()), t = 0, payAt = -1, bangs = 0, by = null, assist = null;
  const p0 = view.payoffs;
  for (let f = 0; f < 60 * 60; f++) {
    t += 1 / 60;
    let mb = 0, mp = 0, want = true;
    if (view.step === "wait" || view.step === "close") {
      if (t >= Hd.wanderT) { Hd.wander = [(rand() - 0.5) * 1.6, (rand() - 0.5) * 1.2]; Hd.wanderT = t + 0.8 + rand() * 1.5; Hd.rest = rand() < 0.3; }
      want = !Hd.rest; mb = Hd.wander[0]; mp = Hd.wander[1];
    } else if (view.step === "aim") {
      const d = view.d || [0, 0], n = Math.hypot(d[0], d[1]) || 1;
      mb = d[0] / n * 1.1; mp = -d[1] / n * 1.1;
      if (view.inside) { if (Hd.greenAt < 0) Hd.greenAt = t; if (Hd.letGoes && t - Hd.greenAt >= Hd.react) want = false; } else Hd.greenAt = -1;
    } else want = false;
    if (t >= Hd.nextLift && Hd.liftUntil < 0 && Hd.down) { Hd.liftUntil = t + 0.2 + rand() * 0.8; Hd.nextLift = t + 3 + rand() * 5; await finger.send("touchEnd"); Hd.down = false; }
    if (Hd.liftUntil >= 0 && t >= Hd.liftUntil) Hd.liftUntil = -1;
    if (want && Hd.liftUntil < 0 && !Hd.down) { Hd.ox = geo.W * (0.42 + rand() * 0.16); Hd.oy = geo.H * (0.45 + rand() * 0.1); Hd.cur = [0, 0]; await finger.send("touchStart", Hd.ox, Hd.oy); Hd.down = true; }
    if (!want && Hd.down) { await finger.send("touchEnd"); Hd.down = false; }
    if (Hd.down) {
      const k = Math.min(1, (1 / 60) / 0.15);
      Hd.cur[0] += (mb - Hd.cur[0]) * k; Hd.cur[1] += (mp - Hd.cur[1]) * k;
      const wob = 0.12 * Math.sin(t * 9 + Hd.ph), wobY = 0.1 * Math.sin(t * 13 + Hd.ph);
      await finger.send("touchMove", Hd.ox + (Hd.cur[0] + wob) * geo.span * geo.rx, Hd.oy - (Hd.cur[1] + wobY) * geo.span * geo.ry);
    }
    const r = await page.evaluate(async (a) => { await window.__ndArrive(...a); const L = window.__lp, S = L.state, was = S.exploding; L.update(1 / 60); const v = window.__dkProbe(); v.bang = S.exploding && !was; v.ot = sh.ot; v.by = sh.m && sh.m.releaseBy; v.assist = sh.m ? sh.m.assistM : 0; return v; }, finger.args());
    view = r;
    if (r.bang) bangs++;
    if (!by && r.by) { by = r.by; assist = +r.assist.toFixed(2); }
    if (r.payoffs > p0) { payAt = +r.ot.toFixed(1); break; }
  }
  if (Hd.down) { await finger.send("touchEnd"); await finger.flush(); }
  await page.evaluate(() => window.__lp.api.clearStick());
  return { seed: F.seed, chase: F.chase, by, assist, payAt, bangs };
}
module.exports.dkInstall = dkInstall;
