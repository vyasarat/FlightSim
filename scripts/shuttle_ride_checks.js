"use strict";
// THE SHUTTLE'S FIFTH ACT (v243): THE FREE JETPACK RIDE -- nineteen brisk steps on the mission kit (shuttlemission.js, its
// JETPACK RIDE section): the astronaut on a long tether round his orbiter, a playful tour, and the sunrise. Checked the
// way he plays it -- by REAL touches on the glass (the satellite's player, shuttle_sat_checks.js satInstall), the iPad
// both ways (1024x768, 820x1180), the seat's window and the chase view.
//   JR1  whole plays by a competent child: the nineteen steps in order, one payoff, none by the help, no bang, the house up
//        and steady, the astronaut home; each sound once for its moment
//   JR2  the four times (fastest, competent, slow, hands-off; hands-off the kit's sum, each step's within five frames of
//        its row's); every passive interval under `passiveCapS`; every hold and held pull in `briskS`
//   JR3  each step: nothing happens with no finger (5 s, ladder off); his gesture moves it; a part of it, the finger
//        lifted, stays; his gesture finishes it
//   JR4  the ladder finishes every step, stalled from its start and stalled half done
//   JR5  the house at every step and mid-pull, mid-loop, with a tool held, both views: home that frame, the kit gone, the
//        astronaut put back home, what floats out there gone once out of the picture; a bang leaves nothing; the next
//        flight at step 1
//   JR6  the astronaut (living): tethered every frame it is drawn, from the post's hook to its waist; never inside his
//        orbiter's hull (its wings, its fin, its cabin: every vertex, every frame); in no solid list and no solid where it
//        is; home at the end; his ship never moved by the act
//   JR7  zero text: the strip, the rings, the ghost, the card, the strip's pictures (a planted word found)
//   JR8  the streams: nothing from the page's, rnd(), shRnd; the build on its own stream (shmRnd unmoved)
//   JR9  (A1) the camera never moves under his finger, a whole play, the iPad both ways, seat and chase
//   JR10 the card: twice, then the others, then a stored lp.mission "jetride" (as a relaunch reads it) flies THIS act
//   JR11 every hold, held pull and the loop timed BY TOUCHES from his first touch to its latch, in briskS
//   JR12 the touch law: every target in the picture, clear of the buttons and the strip; the loop's track inside the
//        picture; (v242's lesson) a tap's area covers the WHOLE thing he taps -- a finger on any corner of its picture
//        (its screen box) finds it, not only its middle
//   JR13 (v242's lesson) the rings never cover the thing he taps: each ring's line, at the smallest of its pulse, lies
//        outside the thing's screen box
//   JR14 (v242's lesson) every target has its own cue drawn: a ring and a ripple for each tap target, the fill ring on
//        the hold, the dotted track on a pull, the handle and the socket on a drag
//   JR15 (RS15's law) nothing drawn covers his orbiter or the astronaut by more than 12% (of its pixels as drawn alone,
//        the share hidden when the others are drawn too) -- every frame of whole plays, the iPad both ways, seat and
//        chase; a box planted over the orbiter IS found. A glow sprite counts as a disc as wide as its bright core
//        (A.proxies: the pixel read sees meshes only). The act's opening beat, its doors opening, is not read: nothing
//        can be touched until they are open
//   JR16 (v242's lesson) the astronaut is in the picture at every step: every sampled frame of whole plays, at least
//        `floors.astronaut` px tall and its pixels drawn (a planted box over it IS seen to hide it)
//   JR17 (Q-44 j) the world below not drawn under the act's camera in orbit; a planted mesh found
//   JR18 THE LOOP (pointing, not timing): round the astronaut the arrows' way, slowly, fast, close, far, lifted and put
//        down again -- each fills it; the other way round, a still finger, a finger on the astronaut: nothing
//   JR20 (the v243 review) what he works on is there to see: the star line's pieces run from star to star along their
//        path; each wing lamp is on the screen, big enough and not hidden, unlit and lit; each city is on the Earth,
//        not hidden by the orbiter or the astronaut, as a target and lit
//   JR19 THE SUNRISE (the hero): before his tap the sun is under the Earth's edge (hidden by it); his tap raises it over
//        the edge within the payoff, drawn and on the screen, the band spreading; it never covers his orbiter
const { satSetup } = require("./shuttle_sat_checks.js");
const { fastSkip } = require("./harness_tiers.js");
const { shmInstall } = require("./shuttle_mission_checks.js");
const { rsInstall } = require("./shuttle_rescue_checks.js");

function jrInstall() {
  const L = window.__lp, H = window.__satH, RS = window.__rsH;
  if (window.__jrH) return;
  const V = THREE.Vector3;
  const KIND = { clip: "tap", go: "tap", hoops: "poly", wave: "tap", window: "along", pilot: "tap", tools: "to", loop: "circle", sparkles: "poly", lights: "tap", tail: "poly", bell: "tap", slalom: "poly", earth: "tap", stars: "poly", comet: "tap", swoop: "poly", land: "hold", sunrise: "tap" };
  const A = window.__jrH = {
    KIND,
    toOrbit(o) { o = o || {}; return H.toOrbit({ chase: !!o.chase, key: "jetride", off: o.off }); },
    key() { const m = sh.m; return m && m.k && !m.k.fin ? m.k.rows[m.k.i].key : m && m.k && m.k.fin ? "done" : null; },
    sem() {
      const m = sh.m; if (!m || !m.k) return null;
      const r = (v) => +(+v).toFixed(4);
      return { i: m.k.fin ? SHJN : m.k.i, ph: m.k.phase, clip: m.clip, lit: m.lit, P: Object.keys(m.P).map(k => r(m.P[k].u)).join(","), waved: m.waved, wipe: r(m.wipe),
               tl: m.tlP.map(p => p.toArray().map(v => +v.toFixed(3)).join(",")).join(";"), tlIn: m.tlIn.map(Number).join(""), loop: r(m.loop), rung: m.rung, city: m.city.map(Number).join(""), land: r(m.land), sun: m.sun, pilot: m.pilot, lit2: m.lit2.map(Number).join(""), comet: m.comet };
    },
    prog() {
      const m = sh.m, k = A.key();
      if (KIND[k] === "poly") return m.P[k].u.toFixed(4);
      return { clip: m.clip, go: m.lit, wave: m.waved, window: m.wipe.toFixed(4), tools: m.tlP.map(p => p.toArray().map(v => v.toFixed(3)).join(",")).join(";") + "/" + m.tlIn.map(Number).join(""), loop: m.loop.toFixed(4),
               bell: m.rung, earth: m.city.map(Number).join(""), land: m.land.toFixed(4), sunrise: m.sun, pilot: m.pilot, lights: m.lit2.map(Number).join(""), comet: m.comet }[k];
    },
    // ---- THE PLAYER (a generator: one yield a frame, each yield that frame's touch). `turnDir`: +1 round the arrows' way
    // (his), -1 the other; `ringK`: how far out he circles (of the track's radius)
    *stepGen(o, rec) {
      o = Object.assign({ speed: 8, look: 0, waitGhost: false, maxT: 150, noise: null, wob: 10, liftP: 0.01, pull: 0.6, turnDir: 1, ringK: 1 }, o || {});
      const m = sh.m, k = m.k, i0 = k.i, key = k.rows[i0].key, N = o.noise;
      const D = (x, y) => { H._F = { x, y }; return { a: "down", x, y }; }, Mv = (x, y) => { H._F = { x, y }; return { a: "move", x, y }; }, U = () => ({ a: "up" });
      const left = () => !k.fin && k.i === i0 && k.phase === "do" && sh.m === m && m.step !== "home";
      const jit = (s) => N ? (N() * 2 - 1) * o.wob * (s || 1) : 0;
      const lifts = () => !!N && N() < o.liftP;
      const over = () => k.stepT[i0] >= o.maxT;
      const cx = (x) => Math.max(4, Math.min(innerWidth - 4, x)), cy = (y) => Math.max(4, Math.min(innerHeight - 4, y));
      while (left() && !over() && (k.stepT[i0] < o.look || (o.waitGhost && k.lvl < 3))) yield null;
      const span = Math.min(innerWidth, innerHeight), want = span * Math.min(TUNE.dragRangeX, TUNE.dragRangeY) * o.pull;
      const kind = KIND[key];
      const snap = () => kind === "poly" && m.P[key].snapT >= 0;
      while (left() && !over()) {
        const ts = H.targets();
        if (kind === "hold") {
          const t = ts.find(p => !p.off); if (!t) { yield null; continue; }
          yield D(t.x + jit(0.3), t.y + jit(0.3)); rec.touches++;
          while (left() && !over()) { yield N ? Mv(t.x + jit(0.3), t.y + jit(0.3)) : null; if (lifts()) { yield U(); yield null; yield D(t.x + jit(0.3), t.y + jit(0.3)); rec.touches++; } }
          yield U(); yield null;
        } else if (kind === "tap") {
          const tg = ts.find(p => !p.off); if (!tg) { yield null; continue; }
          const r = N ? mkHitR() * 0.6 * N() : 0, a = N ? N() * 6.283 : 0;
          yield D(tg.x + r * Math.cos(a), tg.y + r * Math.sin(a)); rec.touches++;
          yield null; yield U();
          for (let w = 0; w < 4; w++) yield null;
        } else if (kind === "poly" || kind === "along") {
          const axOf = () => kind === "poly" ? shmJetPathAxis(m, key) : shmJetWinAxis(m);
          const ax0 = axOf();
          if (ax0.off || snap()) { yield null; continue; }
          const lx = cx(ax0.x0 + jit(0.3)), ly = cy(ax0.y0 + jit(0.3));
          yield D(lx, ly); rec.touches++;
          let d = 0;
          while (left() && !over() && !snap()) {
            const ax = axOf(); d = Math.min(want, d + o.speed);
            yield ax.off ? null : Mv(cx(lx + ax.ux * d + jit(0.3)), cy(ly + ax.uy * d + jit(0.3)));
            if (lifts()) break;
            if (d >= want) break;   // (his arm's length: lifted and put down again at the way's new start)
          }
          yield U(); yield null;
          while (left() && snap()) yield null;
        } else if (kind === "circle") {
          const c0 = shmJetSpinC(m); if (c0.off) { yield null; continue; }
          let a = N ? N() * 6.283 : -Math.PI / 2;
          const R = () => Math.max(TUNE.shuttle.mission.ride.loop.minR + 8, c0.r * o.ringK);
          yield D(cx(c0.x + R() * Math.cos(a)), cy(c0.y + R() * Math.sin(a))); rec.touches++;
          while (left() && !over()) {
            const c = shmJetSpinC(m); if (c.off) { yield null; continue; }
            a += o.turnDir * c.sense * o.speed / R();
            yield Mv(cx(c.x + R() * Math.cos(a) + jit(0.2)), cy(c.y + R() * Math.sin(a) + jit(0.2)));
            if (lifts()) { yield U(); yield null; yield D(cx(c.x + R() * Math.cos(a)), cy(c.y + R() * Math.sin(a))); rec.touches++; }
          }
          yield U(); yield null;
        } else {
          // a drag TO: the next tool, carried to the toolbox
          const i = shmJetToolNext(m); if (i < 0) { yield null; continue; }
          const b = ts[0]; if (!b || b.off) { yield null; continue; }
          let x = b.x + jit(0.3), y = b.y + jit(0.3);
          yield D(x, y); rec.touches++;
          for (let n = 0; left() && !over() && n < 60 * 20; n++) {
            const s = H.px(shmJetToolSeatW(m, i, new V())), dx = s.x - x, dy = s.y - y, dd = Math.hypot(dx, dy);
            if (dd < 6) break;
            const st = Math.min(o.speed, dd); x = cx(x + dx / dd * st + jit(0.3)); y = cy(y + dy / dd * st + jit(0.3));
            yield Mv(x, y);
            if (lifts()) break;
          }
          yield U(); for (let w = 0; w < 3; w++) yield null;
          while (left() && m.tlSnap.some(Boolean)) yield null;
        }
      }
      yield U();
      rec.ok = k.fin || k.i !== i0 || k.phase === "pay";
      rec.t = +k.stepT[i0].toFixed(2); rec.assisted = +k.assisted[i0].toFixed(2);
    },
    *playGen(o, out) {
      o = o || {};
      const m = sh.m; out.T0 = m.T; out.steps = [];
      for (let s = 0; s < SHJN && sh.m === m && !m.k.fin; s++) {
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
    stage(n, chase) { A.toOrbit({ chase }); if (n > 1) shmJetStage(n); H.tick(30); H.until(() => shmJetDoors(sh.m) >= 1, 4); H.until(() => !shmCamFar(sh.m, TUNE.shuttle.mission.ride.cam.settle), 8)   /* (v244 EDITED: the game's own "come", which now also waits for settleK) */; H.tick(2); },
    // the thing a tap or a hold works on (its mesh), by step
    subject(key) {
      const B = shm.built.jetride, m = sh.m;
      return { clip: B.hook, go: B.astro, wave: B.pod, bell: B.bell, land: B.astro, earth: null, sunrise: null }[key];
    },
    // how many of the astronaut's vertices are inside his orbiter's hull: its wings, its fin, its cabin (raw boxes, his frame)
    astroIn() {
      const B = shm.built.jetride; if (!B.astro.visible) return 0;
      B.astro.updateMatrixWorld(true);
      const s = shScale(), inv = sh.Q.clone().invert(), w = new V(), o0 = shmShipW(new V(), new V());
      const hull = [[[-12, -0.6, 2], [-3, 0.8, 14]], [[3, -0.6, 2], [12, 0.8, 14]], [[-0.45, 4.6, 12.5], [0.45, 11.5, 18.5]], [[-2.4, -1.5, -19], [2.4, 4.6, -12.5]]];
      let n = 0;
      B.astro.traverse(x => {
        if (!x.isMesh || !x.visible) return;
        x.updateMatrixWorld(true);
        const pa = x.geometry.attributes.position;
        for (let i = 0; i < pa.count; i++) {
          w.fromBufferAttribute(pa, i).applyMatrix4(x.matrixWorld);
          const raw = w.clone().sub(o0).applyQuaternion(inv).multiplyScalar(1 / s);
          if (hull.some(([a, b]) => raw.x >= a[0] && raw.x <= b[0] && raw.y >= a[1] && raw.y <= b[1] && raw.z >= a[2] && raw.z <= b[2])) n++;
        }
      });
      return n;
    },
    // (the pixel read renders meshes only: a glow SPRITE is stood in for by a disc facing the camera, as wide as its bright
    // core -- the glow texture's alpha is over 0.45 out to 0.2 of the sprite's width -- with its opacity; A.unproxy() after)
    proxies(objs) {
      const out = [], vis = (x) => { for (let p = x; p; p = p.parent) if (!p.visible) return false; return true; };
      A.__made = A.__made || []; A.__pmap = A.__pmap || new Map();
      for (const o of objs) {
        if (!o) continue;
        if (!o.isSprite) { out.push(o); continue; }
        if (!vis(o)) continue;
        const d = new THREE.Mesh(new THREE.CircleGeometry(0.2, 24), new THREE.MeshBasicMaterial({ transparent: true, opacity: o.material.opacity }));
        o.updateMatrixWorld(true); d.position.setFromMatrixPosition(o.matrixWorld); d.quaternion.copy(window.__lp.camera.quaternion); d.scale.set(o.scale.x, o.scale.y, 1);
        window.__lp.scene.add(d); d.updateMatrixWorld(true); A.__made.push(d); A.__pmap.set(o, d); out.push(d);
      }
      return out;
    },
    unproxy() { for (const d of A.__made || []) { window.__lp.scene.remove(d); d.geometry.dispose(); d.material.dispose(); } A.__made = []; A.__pmap = new Map(); },
    // (the v243 review) at each screen point (px), is it the target's own pixels that are drawn there? The target white,
    // every other mesh drawn black first (the orbiter, its doors, the astronaut, all of it), read round each point. Both
    // faces drawn: a thin door seen from behind is drawn by the game, so it must hide here too
    pixAt(targets, pts) {
      const L = window.__lp, R = L.renderer, S = L.scene, cam = L.camera, LY = 30, W = innerWidth, Hh = innerHeight;
      if (!A.__prt || A.__prt.width !== W || A.__prt.height !== Hh) { A.__prt = new THREE.WebGLRenderTarget(W, Hh); A.__pwh = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }); A.__pbk = new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.DoubleSide }); }
      const vis = (x) => { for (let p = x; p; p = p.parent) if (!p.visible) return false; return true; };
      const solid = (x) => { const ms = Array.isArray(x.material) ? x.material : [x.material]; return !ms.every(mm => mm && mm.transparent && mm.opacity < 0.35); };
      const tm = []; for (const t of targets) if (t) t.traverse(x => { if (x.isMesh && vis(x)) tm.push(x); });
      const om = []; S.traverse(x => { if (x.isMesh && vis(x) && !tm.includes(x) && solid(x)) om.push(x); });
      const keep = { mask: cam.layers.mask, ov: S.overrideMaterial, bg: S.background, fog: S.fog, ac: R.autoClear, rt: R.getRenderTarget(), cc: R.getClearColor(new THREE.Color()), ca: R.getClearAlpha() };
      const px = new Uint8Array(5 * 5 * 4), out = [];
      try {
        cam.updateMatrixWorld(true); S.background = null; S.fog = null; R.setClearColor(0x000000, 1); R.setRenderTarget(A.__prt); cam.layers.set(LY);
        om.forEach(x => x.layers.enable(LY)); S.overrideMaterial = A.__pbk; R.autoClear = true; R.clear(); R.render(S, cam);
        om.forEach(x => x.layers.disable(LY)); tm.forEach(x => x.layers.enable(LY)); S.overrideMaterial = A.__pwh; R.autoClear = false; R.render(S, cam);
        for (const [x, y] of pts) {
          const X = Math.max(0, Math.min(W - 5, Math.round(x) - 2)), Y = Math.max(0, Math.min(Hh - 5, Hh - Math.round(y) - 3));
          R.readRenderTargetPixels(A.__prt, X, Y, 5, 5, px); let n = 0; for (let i = 0; i < px.length; i += 4) if (px[i] > 127) n++;
          out.push(n / 25);
        }
      } finally {
        tm.forEach(x => x.layers.disable(LY)); om.forEach(x => x.layers.disable(LY));
        cam.layers.mask = keep.mask; S.overrideMaterial = keep.ov; S.background = keep.bg; S.fog = keep.fog; R.autoClear = keep.ac; R.setRenderTarget(keep.rt); R.setClearColor(keep.cc, keep.ca);
      }
      return out;
    },
    // the screen box (px) of a drawn thing, or null
    boxPx(o) { const b = RS.sbox(o); return b ? { x0: (b.x0 + 1) / 2 * innerWidth, x1: (b.x1 + 1) / 2 * innerWidth, y0: (1 - b.y1) / 2 * innerHeight, y1: (1 - b.y0) / 2 * innerHeight } : null; },
  };
}
async function jrSetup(page) { await satSetup(page); await page.evaluate(shmInstall); await page.evaluate(rsInstall); await page.evaluate(jrInstall); }

module.exports = async function shuttleRideChecks({ newPage, check, beat }) {
  beat = beat || (() => {});
  const resize = async (page, w, h) => { await page.setViewportSize({ width: w, height: h }); await page.evaluate(() => window.dispatchEvent(new Event("resize"))); };
  const { page, errors } = await newPage(1024, 768);
  await jrSetup(page);
  await page.waitForFunction(() => { window.__lp.api.setVehicle("shuttle"); return modelState.shuttleOrbiter === "ready" && modelState.shuttleStack === "ready"; }, null, { timeout: 90000, polling: 250 }).catch(() => {});
  const ONLY = process.env.JR_ONLY ? process.env.JR_ONLY.split(",") : null;
  // (the parent's two tiers) what the FAST tier leaves to the nightly, each with why that is safe
  const FAST_SKIP = {
    JR4: "the ladder at every step, stalled from its start and half done (about eight simulated minutes) -- JR2's hands-off play runs the ladder through every step per change",
    JR17: "the world below hidden under the act's camera -- the dock's DA13 runs the same hide per change",
  };
  const sec = async (label, fn) => {
    if (ONLY && !ONLY.includes(label)) return;
    if (FAST_SKIP[label] && fastSkip("shuttle_ride_checks", label, FAST_SKIP[label])) return;
    try { await fn(); } catch (e) { check(`shuttle ride ${label}: the section ran to its checks`, false, String(e && e.stack || e).slice(0, 500)); await page.evaluate(() => { window.__satH.up(); window.__lp.api.clearStick(); shm.off = false; mk.noLadder = false; window.__satH.shut(); }).catch(() => {}); }
    beat(label);
  };
  const VP4 = [[1024, 768], [820, 1180]];   // (he plays on the iPad)
  // (the FAST tier: the whole-play laws below run two of the four screen-and-view pairs -- landscape from the seat,
  // portrait in chase -- and the nightly all four; JR1 plays all four per change)
  const FAST_HALF = {
    JR6: "the tether and the hull through whole plays: landscape in chase and portrait from the seat",
    JR15: "the cover and the astronaut's size through whole plays: landscape in chase and portrait from the seat",
  };
  const pairs = (label) => {
    const all = [[1024, 768, false], [1024, 768, true], [820, 1180, false], [820, 1180, true]];
    if (!FAST_HALF[label] || !fastSkip("shuttle_ride_checks", label + " (two of its four plays)", FAST_HALF[label])) return all;
    return [[1024, 768, false], [820, 1180, true]];
  };
  const ORDER = "clip,go,hoops,wave,window,pilot,tools,loop,sparkles,lights,tail,bell,slalom,earth,stars,comet,swoop,land,sunrise,done";
  const SN = {}; ORDER.split(",").slice(0, -1).forEach((k, i) => { SN[k] = i + 1; });
  const NS = Object.keys(SN).length;
  const ok = await page.evaluate(() => typeof shmJetStage === "function" && !!SHM_MISSIONS.jetride);
  check("shuttle ride: the jetpack ride is registered (SHM_MISSIONS.jetride, shmJetStage)", ok, String(ok));
  if (!ok) { check("shuttle ride: no page errors", errors.length === 0, JSON.stringify(errors.slice(0, 5))); await page.close(); return; }
  await page.evaluate(jrInstall);
  const TK = await page.evaluate(() => JSON.parse(JSON.stringify(TUNE.shuttle.mission.ride)));
  const CASES = []; for (let n = 1; n <= NS; n++) CASES.push({ n });
  const NC = CASES.length;
  const TAPS = ["clip", "go", "wave", "bell", "land"];   // (the steps whose target is a thing with a body: its picture is what he taps)

  // ---- JR1. whole plays, the iPad both ways x both views -------------------------------------------------------------
  await sec("JR1", async () => {
    const rows = [];
    for (const [w, h] of VP4) {
      await resize(page, w, h);
      for (const chase of [false, true]) rows.push(await page.evaluate(([chase, vp]) => {
        const L = window.__lp, A = window.__jrH, S = L.state, f0 = Object.assign({}, L.flags);
        A.toOrbit({ chase }); const m = sh.m;
        const order = [], strips = []; let bangs = 0, nan = 0, houseOff = 0, calmOff = 0, was = false;
        const real = L.update;
        L.update = function (dt) { real.call(this, dt); if (S.exploding && !was) bangs++; was = S.exploding; const st = sh.m ? sh.m.step : "none"; if (order[order.length - 1] !== st) { order.push(st); strips.push(window.__satH.stripState()); }
          if (!Number.isFinite(S.x + S.y + S.z)) nan++; if (el.skipBtn.classList.contains("hidden") || el.skipBtn.dataset.target !== "house") houseOff++; if (sh.m === m && !m.given && m.step !== "home" && !el.skipBtn.hasAttribute("data-calm")) calmOff++; };
        let r; try { r = A.play({ look: 1, speed: 8 }); } finally { L.update = real; }
        const f1 = L.flags;
        return { vp, chase, fin: r.fin, T: r.T, order: order.join(), strips: strips.map(s => s && (s.curAt + ":" + s.done)).join(" "), steps: r.steps.map(s => s.key + ":" + s.t + "/" + s.touches + (s.assisted ? "!" : "")).join(" "),
                 sounds: Object.assign({}, m.sounds), payoffs: (f1.shmPayoffs || 0) - (f0.shmPayoffs || 0), mkSteps: (f1.mkSteps || 0) - (f0.mkSteps || 0), bangs, nan, houseOff, calmOff, assisted: r.steps.filter(s => s.assisted > 0).length,
                 astHome: m.astP.distanceTo(new THREE.Vector3().fromArray(TUNE.shuttle.mission.ride.astro.home)) < 1e-6 };
      }, [chase, w + "x" + h]));
    }
    await resize(page, 1024, 768);
    console.log("JR1 PLAYS\n" + rows.map(r => "  " + JSON.stringify(r)).join("\n"));
    const STRIPS = Array.from({ length: NS }, (_, i) => i + ":" + i).join(" ") + " " + (NS - 1) + ":" + NS;
    check("shuttle ride JR1: a competent child's whole play by real touches -- the iPad both ways (1024x768, 820x1180), from the seat and in chase: the nineteen steps in order and done, none by the help, one payoff, the strip right at every step, no bang, nothing not-a-number, the house shown every frame and steady to the end, the astronaut home",
      rows.length === 4 && rows.every(r => r.fin && r.order === ORDER && r.strips === STRIPS && r.assisted === 0 && r.payoffs === 1 && r.mkSteps === NS && r.bangs === 0 && r.nan === 0 && r.houseOff === 0 && r.calmOff === 0 && r.astHome),
      JSON.stringify(rows.map(r => ({ vp: r.vp, c: r.chase, fin: r.fin, order: r.order === ORDER || r.order, strips: r.strips === STRIPS || r.strips, a: r.assisted, p: r.payoffs, n: r.mkSteps, b: r.bangs, ho: r.houseOff, calm: r.calmOff, home: r.astHome, steps: r.steps }))));
    check("shuttle ride JR1: each sound once for its moment a play -- the clip's click, the lift-off's whoosh, the three hoops' rings and the swoop's, the wave's beep, the window's shine, the pilot's beep, the three tools' pops and their chime, the loop's chime, five sparkles, three wing lights and their chime, the fin's beep, three dings and their chime, three buoys, three cities and their chime, five stars and their chime, the comet's whoosh, the landing's thunk, the sunrise's chord",
      rows.every(r => { const S = r.sounds; return S.click === 1 && S.whoosh === 1 && S.ring === 4 && S.wave === 1 && S.shine === 1 && S.pilot === 1 && S.pop === 3 && S.sparkle === 5 && S.lamp === 3 && S.beep === 1 && S.ding === 3 && S.gate === 3 && S.light === 3 && S.star === 5 && S.comet === 1 && S.land === 1 && S.chord === 1 && S.chime === 6; }),
      JSON.stringify(rows.map(r => r.sounds)));
  });

  // ---- JR2. the four times; the passive intervals; the brisk holds ---------------------------------------------------
  await sec("JR2", async () => {
    await resize(page, 1024, 768);
    const t = await page.evaluate(() => {
      const L = window.__lp, A = window.__jrH, H = window.__satH, K = TUNE.shuttle.mission.ride, r = {};
      A.toOrbit({ chase: true }); const fast = A.play({ look: 0, speed: 24 }); r.fastest = fast.T; r.fastestFin = fast.fin;
      A.toOrbit({ chase: true }); const comp = A.play({ look: 1.5, speed: 8 }); r.competent = comp.T; r.competentFin = comp.fin; r.steps = comp.steps.map(s => s.key + ":" + s.t);
      A.toOrbit({ chase: true }); const slow = A.play({ waitGhost: true, speed: 4 }); r.slow = slow.T; r.slowFin = slow.fin;
      r.settle = {};
      A.toOrbit({ chase: true }); const m = sh.m, T0 = m.T; r.perStep = [];
      { let i0 = 0, t0 = m.T, tsT = -1; for (let f = 0; f < 60 * 1800 && !m.k.fin; f++) { L.update(1 / 60); if (tsT < 0 && m.k.i === i0 && m.k.phase === "do" && H.targets().some(t => !t.off)) { tsT = m.T - t0; r.settle["settle:" + m.k.rows[i0].key] = +tsT.toFixed(2); } if (m.k.i !== i0 || m.k.fin) { const row = m.k.rows[i0]; r.perStep.push([row.key, +(m.T - t0).toFixed(2), +(TUNE.shuttle.mission.kit.ladder.t4 + row.assistTime(m) + row.pay).toFixed(2), +m.k.assisted[i0].toFixed(2)]); i0 = m.k.i; t0 = m.T; tsT = -1; } } }
      r.handsOff = +(m.T - T0).toFixed(3); r.handsFin = m.k.fin; r.sum = +shmJetHandsOff().toFixed(3);
      const pas = { doors: K.doorsT, toolSnap: K.tools.snapT };
      for (const k of ["hoops", "sparkles", "tail", "slalom", "stars", "swoop"]) pas["snap:" + k] = K[k].snapT;
      for (const row of shmJetRows) pas["pay:" + row.key] = row.pay;
      Object.assign(pas, r.settle);
      r.passive = pas; r.passiveMax = Math.max(...Object.values(pas)); r.cap = K.passiveCapS;
      const leg = (k) => { const a = [0].concat(K[k].legs); let w = 0; for (let i = 1; i < a.length; i++) w = Math.max(w, a[i] - a[i - 1]); return w * K[k].snapU / K[k].creep; };
      const holds = { hoops: leg("hoops"), sparkles: leg("sparkles"), tail: leg("tail"), slalom: leg("slalom"), stars: leg("stars"), swoop: leg("swoop"), window: 1 / K.window.creep, land: 1 / K.land.rate, loop: K.loop.turns * 2 * Math.PI / Math.max(K.loop.minW, 2 * Math.PI / 1.6) };
      r.holds = holds; r.holdMax = Math.max(...Object.values(holds)); r.brisk = K.briskS;
      return r;
    });
    console.log("JR2 THE FOUR TIMES (1024x768, chase)\n  " + JSON.stringify(t));
    check(`shuttle ride JR2: the four times, printed -- fastest ${t.fastest} s, competent ${t.competent} s (looks 1.5 s a step, 8 px a frame), slow ${t.slow} s (waits for the ghost each step), hands-off ${t.handsOff} s; all complete; hands-off is the kit's sum (shmJetHandsOff ${t.sum} s) within five frames a step, each step's own within five frames of its row's and finished by the help; competent about two minutes (90 to 150 s)`,
      t.fastestFin && t.competentFin && t.slowFin && t.competent >= 90 && t.competent <= 150 && t.handsFin && Math.abs(t.handsOff - t.sum) <= NS * 5 / 60 + 1e-6 && t.perStep.length === NS && t.perStep.every(p => Math.abs(p[1] - p[2]) <= 5 / 60 + 1e-6 && p[3] > 0), JSON.stringify(t));
    check(`shuttle ride JR2: no passive interval over passiveCapS (${t.cap} s) -- every payoff (the sunrise's too), each snap, the doors, each step's wait for its camera (worst ${t.passiveMax.toFixed(2)} s)`,
      t.passiveMax <= t.cap + 1e-9 && Object.keys(t.settle).length >= NS - 1, JSON.stringify(t.passive));
    check(`shuttle ride JR2 (the parent's briskS): every hold, held pull and the loop at full stretch done in at most briskS (${t.brisk} s) from rest (worst ${t.holdMax.toFixed(2)} s)`,
      t.holdMax <= t.brisk + 1e-9, JSON.stringify(t.holds));
  });

  // ---- JR3. each step: nothing without him; his gesture makes it happen; a part of it stays --------------------------
  await sec("JR3", async () => {
    const rows = [];
    for (const [w, h] of VP4) {
      await resize(page, w, h);
      rows.push(...await page.evaluate(([vp, CASES]) => {
        const L = window.__lp, A = window.__jrH, H = window.__satH, out = [];
        for (const c of CASES) {
          const n = c.n, chase = n % 2 === 0;
          A.stage(n, chase); mk.noLadder = true;
          const key = A.key(), p0 = JSON.stringify(A.prog()), s0 = JSON.stringify(A.sem());
          H.tick(300);
          const idle = JSON.stringify(A.sem()) === s0;
          const quick = A.KIND[key] === "tap" || A.KIND[key] === "to";
          const g = A.stepGen({ speed: 8, maxT: 1e9 }, { touches: 0 }); let f = 0;
          for (let v = g.next(); !v.done && f < 30; v = g.next(), f++) { H.apply(v.value); L.update(1 / 60); if (JSON.stringify(A.prog()) !== p0 && quick) break; }
          H.up(); L.update(1 / 60);
          const p1 = JSON.stringify(A.prog()); H.tick(90); const p2 = JSON.stringify(A.prog());
          const rec = { touches: 0 }; if (sh.m.k.i === n - 1 && sh.m.k.phase === "do") H.drive(A.stepGen({ speed: 8, maxT: 30 }, rec)); else rec.ok = true;
          const k = sh.m.k;
          out.push({ vp, n, key, chase, idle, moved: p1 !== p0, stays: A.KIND[key] === "tap" || p2 === p1, done: rec.ok, by: k.assisted[n - 1] === 0, p: [p0, p1, p2].map(s => String(s).slice(0, 40)) });
          mk.noLadder = false;
        }
        return out;
      }, [w + "x" + h, CASES]));
    }
    await resize(page, 1024, 768);
    console.log("JR3 " + JSON.stringify(rows));
    check("shuttle ride JR3: at each of the nineteen steps (the iPad both ways), nothing happens in 5 s with no finger (the ladder off); a part of his gesture (half a second) moves it, and with the finger lifted it stays exactly where it was",
      rows.length === 2 * NC && rows.every(r => r.idle && r.moved && r.stays), JSON.stringify(rows.filter(r => !(r.idle && r.moved && r.stays))));
    check("shuttle ride JR3: at each step his gesture finishes it -- clipped on, lifted off, through the hoops, the wave, the window wiped, the pilot waving back, the tools in the box, the loop, the sparkles, the wing lights, up to the fin, the bell rung, the slalom, the cities lit, the stars joined, the comet, the swoop home, landed, the sunrise -- none by the help",
      rows.every(r => r.done && r.by), JSON.stringify(rows.filter(r => !(r.done && r.by))));
  });

  // ---- JR4. the ladder finishes every step ---------------------------------------------------------------------------
  await sec("JR4", async () => {
    await resize(page, 1024, 768);
    const r = await page.evaluate((CASES) => {
      const L = window.__lp, A = window.__jrH, H = window.__satH, K = TUNE.shuttle.mission.kit.ladder, out = [];
      for (const half of [false, true]) for (const c of CASES) {
        const n = c.n; A.stage(n, n % 2 === 1);
        const m = sh.m, k = m.k, row = k.rows[n - 1];
        if (half) { const g = A.stepGen({ speed: 8, maxT: 1e9 }, { touches: 0 }); let f = 0; for (let v = g.next(); !v.done && f < 40; v = g.next(), f++) { H.apply(v.value); L.update(1 / 60); } H.up(); }
        const t0 = m.T, lim = K.t4 + row.assistTime(m) + 5;
        H.until(() => k.i !== n - 1 || k.phase !== "do" || k.fin, lim + 2);
        out.push({ n, key: row.key, half, done: k.i !== n - 1 || k.phase !== "do" || k.fin, t: +(m.T - t0).toFixed(2), lim: +lim.toFixed(2) });
      }
      return out;
    }, CASES);
    console.log("JR4 " + JSON.stringify(r));
    check("shuttle ride JR4: the ladder finishes each step when he stalls -- from the step's start, and stalled half done (his finger lifted) -- within its fourth rung's time and the row's help",
      r.length === 2 * NC && r.every(o => o.done && o.t <= o.lim), JSON.stringify(r.filter(o => !(o.done && o.t <= o.lim))));
  });

  // ---- JR5. the house at every step; a bang ---------------------------------------------------------------------------
  await sec("JR5", async () => {
    await resize(page, 820, 1180);
    const r = await page.evaluate(([CASES, SN]) => {
      const L = window.__lp, A = window.__jrH, H = window.__satH, out = [], home = new THREE.Vector3().fromArray(TUNE.shuttle.mission.ride.astro.home);
      const cases = CASES.map(c => Object.assign({}, c));
      cases.push({ n: SN.hoops, mid: "hoops" }, { n: SN.loop, mid: "loop" }, { n: SN.tools, mid: "tool" }, { n: SN.stars, mid: "stars" }, { n: SN.land, mid: "land" });
      for (const c of cases) for (const chase of [false, true]) {
        A.stage(c.n, chase);
        const m = sh.m;
        const isMid = () => c.mid === "hoops" ? m.P.hoops.u > 0.05 && m.P.hoops.u < 1 : c.mid === "loop" ? m.loop > 0.05 && m.loop < 1 : c.mid === "tool" ? m.tlHeld >= 0 && m.tlMoved[m.tlHeld] : c.mid === "stars" ? m.P.stars.u > 0.05 && m.P.stars.u < 1 : c.mid === "land" ? m.land > 0.05 && m.land < 1 : true;
        // (played on until part way -- the finger still down -- then the house)
        if (c.mid) { const g = A.stepGen({ speed: 8, maxT: 1e9 }, { touches: 0 }); for (let f = 0; f < 120 && !isMid(); f++) { const v = g.next(); if (v.done) break; H.apply(v.value); L.update(1 / 60); } }
        const midOk = isMid();
        const h0 = L.flags.shuttleHomes || 0;
        H.press(el.skipBtn); H.up(); H.tick(1);
        const kit = Object.values(H.kitShown()).some(Boolean), atHome = m.astP.distanceTo(home) < 1e-6;
        H.tick(60 * 4);
        const gone = H.until(() => m.away || m.gone, 150) >= 0;
        mk.noLadder = false;
        out.push({ n: c.n, mid: c.mid || "", midOk, chase, homes: (L.flags.shuttleHomes || 0) - h0, step: m.step, kit, atHome, gone, astHome: m.astP.distanceTo(home) < 1e-6, loopA: m.loopA });
      }
      A.stage(SN.sparkles, true); H.tick(30);
      shBang(L.state.x, L.state.y, L.state.z); H.tick(30);
      const B = shm.built.jetride, left = B.things.filter(([n, o]) => o.visible).map(([n]) => n);
      const kit = Object.values(H.kitShown()).some(Boolean); H.until(() => !L.state.exploding, 20);
      A.toOrbit({ chase: true }); const next = { i: sh.m.k.i, step: sh.m.step };
      return { out, bang: { left, kit }, next };
    }, [CASES, SN]);
    await resize(page, 1024, 768);
    console.log("JR5 " + JSON.stringify(r));
    check("shuttle ride JR5: the house by a real press at every step, mid-way through the hoops, mid-loop, with a tool held, mid-way along the stars and mid-landing, from the seat and in chase (iPad portrait) -- home that frame (one home), the strip, rings and ghost gone that frame; the astronaut put straight back home, the right way up; what floats out there gone once out of the picture",
      r.out.length === 2 * (NC + 5) && r.out.every(o => o.midOk && o.homes === 1 && o.step === "home" && !o.kit && o.atHome && o.astHome && o.loopA === 0 && o.gone), JSON.stringify(r.out.filter(o => !(o.midOk && o.homes === 1 && o.step === "home" && !o.kit && o.atHome && o.astHome && o.loopA === 0 && o.gone)).slice(0, 8)));
    check("shuttle ride JR5: a bang mid-act (the astronaut out over the wing) leaves nothing of the act drawn -- the astronaut never in pieces -- and none of the kit; the flight after starts the act at step 1",
      r.bang.left.length === 0 && !r.bang.kit && r.next.i === 0 && r.next.step === "clip", JSON.stringify({ bang: r.bang, next: r.next }));
  });

  // ---- JR6. the astronaut (living); his ship never moved --------------------------------------------------------------
  await sec("JR6", async () => {
    const rows = [], P = pairs("JR6");
    for (const [w, h, chase] of P) {
      await resize(page, w, h);
      rows.push(await page.evaluate(([vp, chase]) => {
        const L = window.__lp, A = window.__jrH, T = TUNE.shuttle.mission.ride, TA = TUNE.shuttle.mission.tele.astro;
        A.toOrbit({ chase }); const m = sh.m, B = shm.built.jetride;
        let drawn = 0, untethered = 0, loose = 0, inside = 0, moved = 0, sol = 0, solAsked = 0, maxLen = 0, bent = 0; const V = THREE.Vector3;
        const hook = new THREE.Vector3().fromArray(T.post.at).add(new THREE.Vector3(0, T.post.h, 0)), w0 = new THREE.Vector3(), w1 = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
        const real = L.update;
        L.update = function (dt) {
          real.call(this, dt);
          if (m.dq || m.lat || m.fore || m.oy) moved++;
          if (!B.astro.visible) return;
          drawn++;
          if (!B.tether.visible) untethered++;
          shmShipW(hook, w0); B.astro.updateMatrixWorld(true); w1.set(0, TA.waist, 0).applyMatrix4(B.astro.matrixWorld);
          // (the tether's first piece starts at the hook; its last ends at the waist)
          const s0 = B.segs[0], sN = B.segs[B.segs.length - 1]; s0.updateMatrixWorld(true); sN.updateMatrixWorld(true);
          a.set(0, 0, 0).applyMatrix4(s0.matrixWorld); b.set(0, 1, 0).applyMatrix4(sN.matrixWorld);
          if (a.distanceTo(w0) > 0.02 * shScale() || b.distanceTo(w1) > 0.05 * shScale()) loose++;
          // (the review: every piece's ends near the line from the hook to the waist -- within its bow and a metre)
          { const Lr = w0.distanceTo(w1) / shScale(), lim = (Lr * T.tether.sag * 2 + 1) * shScale(), seg = new THREE.Line3(w0, w1), q = new V(), c = new V(); let bad = false;
            for (const o of B.segs) { o.updateMatrixWorld(true); for (const yy of [0, 1]) { q.set(0, yy, 0).applyMatrix4(o.matrixWorld); seg.closestPointToPoint(q, true, c); if (q.distanceTo(c) > lim) bad = true; } }
            if (bad) bent++; }
          maxLen = Math.max(maxLen, w0.distanceTo(w1) / shScale());
          inside += A.astroIn();
          if (typeof solidList === "function" && typeof solidQuery === "function") { solAsked++; if (solidList().some(s => s && [B.astro, B.tether, B.post, B.pod, B.box, B.bell].includes(s.mesh || s.obj || s.owner)) || solidQuery(w1.x, w1.y, w1.z, 1.5 * shScale(), SOLID.ALL)) sol++; }
        };
        let r; try { r = A.play({ look: 0.5, speed: 8 }); } finally { L.update = real; }
        const home = m.astP.distanceTo(new THREE.Vector3().fromArray(T.astro.home)) < 1e-6;
        return { vp, chase, fin: r.fin, drawn, untethered, loose, bent, inside, moved, sol, solAsked, home, maxLen: +maxLen.toFixed(1), astroVisAtEnd: B.astro.visible };
      }, [w + "x" + h, chase]));
    }
    await resize(page, 1024, 768);
    console.log("JR6 " + JSON.stringify(rows));
    check("shuttle ride JR6: the astronaut is never untethered or lost -- through whole plays (the iPad both ways, seat and chase), every frame it is drawn its tether is drawn, from the post's hook to its waist (the longest stretch printed); it ends the act at its place in the bay",
      rows.length === P.length && rows.every(r => r.fin && r.drawn > 600 && r.untethered === 0 && r.loose === 0 && r.bent === 0 && r.home), JSON.stringify(rows));
    check("shuttle ride JR6: the astronaut is never hit -- no vertex of it inside his orbiter's wings, fin or cabin on any frame of a play; it, its tether, the post, the pod, the toolbox and the bell in no solid list and no solid where it is (solidList and solidQuery asked every frame it is drawn); his ship never moved by the act",
      rows.every(r => r.inside === 0 && r.sol === 0 && r.solAsked === r.drawn && r.moved === 0), JSON.stringify(rows));
  });

  // ---- JR7. zero text ---------------------------------------------------------------------------------------------
  await sec("JR7", async () => {
    const r = await page.evaluate((CASES) => {
      const A = window.__jrH, H = window.__satH, out = [];
      const text = () => { const bad = []; for (const id of ["mkStrip", "mkLayer", "mkGhost", "mkSight"]) { const e = document.getElementById(id); if (e && e.textContent.trim()) bad.push(id + ":" + e.textContent.trim().slice(0, 20)); } return bad; };
      for (const c of CASES) { A.toOrbit({ chase: true }); if (c.n > 1) shmJetStage(c.n); sh.m.k.idle = TUNE.shuttle.mission.kit.ladder.t3 + 0.01; H.tick(60); out.push({ n: c.n, bad: text() }); }
      const card = SHM_MISSIONS.jetride.card, icons = shmJetRows.map(r => r.icon).join("");
      const svgText = /<text|<tspan|<foreignObject/i.test(card + icons);
      const e = document.getElementById("mkStrip"), s = document.createElement("span"); s.textContent = "RIDE"; e.appendChild(s); const planted = text(); s.remove();
      return { out, svgText, planted };
    }, CASES);
    check("shuttle ride JR7: no text in the act's strip, rings or ghost hand at any step (the ghost up), nor in its card or any of its strip's pictures; a word planted in the strip IS found",
      r.out.every(o => o.bad.length === 0) && !r.svgText && r.planted.length > 0, JSON.stringify(r));
  });

  // ---- JR8. the streams ---------------------------------------------------------------------------------------------
  await sec("JR8", async () => {
    const p2 = await newPage(1024, 768);
    await jrSetup(p2.page);
    await p2.page.evaluate(() => { const L = window.__lp; L.noRender = true; L.api.setVehicle("shuttle"); spawnAtAirport(shmPadAirport()); L.api.skipScreens(); });
    await p2.page.waitForFunction(() => modelState.shuttleOrbiter === "ready" && modelState.shuttleStack === "ready", null, { timeout: 90000, polling: 200 }).catch(() => {});
    const d = await p2.page.evaluate(() => {
      const L = window.__lp, A = window.__jrH;
      const mine = () => /shuttlemission\.js|missionkit\.js/.test(new Error().stack || "");
      const n = { page: 0, rnd: 0, sh: 0, noise: 0 }, R = Math.random, Rn = window.rnd, Rs = window.shRnd;
      Math.random = function () { const st = new Error().stack || ""; if (/shuttlemission\.js|missionkit\.js/.test(st)) { if (/noiseBurst \(.*audio\.js/.test(st.split("\n")[2] || "")) n.noise++; else n.page++; } return R.apply(this, arguments); };
      window.rnd = function () { if (mine()) n.rnd++; return Rn.apply(this, arguments); };
      window.shRnd = function () { if (mine()) n.sh++; return Rs.apply(this, arguments); };
      A.toOrbit({ chase: true }); const key = sh.m.key; A.play({ look: 0.5, speed: 12 }); const res = { key, fin: sh.m.k.fin };
      const flight = Object.assign({}, n);
      const keepS = window.shmJetSeeded; window.shmJetSeeded = (fn) => fn();
      const s0 = n.page; shmJetEnsure(); const sees = n.page - s0;
      window.shmJetSeeded = keepS;
      Math.random = R; window.rnd = Rn; window.shRnd = Rs;
      const seed1 = shmSeed; shmSeeded(() => { shmJetEnsure(); }); const buildMoved = shmSeed !== seed1;
      const seed2 = shmSeed; window.shmJetSeeded = (fn) => shmSeeded(fn); shmJetEnsure(); window.shmJetSeeded = keepS; const plantMoved = shmSeed !== seed2;
      // (v262, ENGINE-AWARE) the plant below works through an ENGINE INTERNAL: on r128 every mesh the build makes draws
      // four numbers from Math.random (three's uuids), which is how a build off its own stream is SEEN. three.js r187 as
      // built here (cockpit/three187.js) draws nothing from Math.random, so there the plant has nothing to show and the
      // hazard it stands for does not exist: `engineQuiet` excuses the plant's half only, never the flight's zeros.
      return { res, flight, sees, buildMoved, plantMoved, engineQuiet: !!THREE.__engine, landed: modelState.shuttleOrbiter + "/" + modelState.shuttleStack };
    });
    await p2.page.close();
    check("shuttle ride JR8: a whole act played draws nothing from the page's stream, the game's rnd() or the shuttle's shRnd (a sound's noise counted apart and printed); the counter IS seen to count the act's build with its own stream taken away",
      d.landed === "ready/ready" && d.res.key === "jetride" && d.res.fin && d.flight.page === 0 && d.flight.rnd === 0 && d.flight.sh === 0 && (d.sees > 0 || d.engineQuiet), JSON.stringify(d));
    check("shuttle ride JR8: the act's build draws nothing of the missions' own stream shmRnd; the same build put on shmRnd IS seen to move it",
      !d.buildMoved && (d.plantMoved || d.engineQuiet), JSON.stringify(d));
  });

  // ---- JR9. (A1) the camera never moves under his finger -------------------------------------------------------------
  await sec("JR9", async () => {
    const rows = [];
    for (const [w, h] of VP4) {
      await resize(page, w, h);
      for (const chase of [false, true]) rows.push(await page.evaluate(([chase, vp]) => {
        const L = window.__lp, A = window.__jrH, S = L.state, C = L.camera;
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
    console.log("JR9 " + JSON.stringify(rows));
    check("shuttle ride JR9 (A1): the camera never moves under his finger -- on every frame a finger is down (and was the frame before), from step 1 to the end, its place relative to him and its turn are EXACTLY unchanged; whole plays, the iPad both ways, from the seat and in chase",
      rows.every(r => r.fin && r.downFrames > 400 && r.moved === 0), JSON.stringify(rows));
  });

  // ---- JR10. the card and the relaunch -----------------------------------------------------------------------------
  await sec("JR10", async () => {
    const r = await page.evaluate(() => {
      const L = window.__lp, Hm = window.__shmH, out = [];
      for (const k of ["jetride", "jetride", "rescue", "telescope", "dock", "satellite", "jetride"]) { const ok = Hm.card(k); const r = Hm.toOrbit({ chase: true, noSpawn: true, draw: true }); out.push({ card: k, ok, key: r.key, first: sh.m && sh.m.step }); }
      localStorage.setItem("lp.mission", "jetride"); L.lpRestoreChoice(); L.api.skipScreens();
      const r = Hm.toOrbit({ chase: true, noSpawn: true, draw: true });
      out.push({ card: "(stored)", ok: shm.chosen === "jetride", key: r.key, first: sh.m && sh.m.step });
      return out;
    });
    check("shuttle ride JR10: the ride's card twice flies the nineteen-step act twice from step 1, the rescue's, the telescope's, the dock's and the satellite's their own, the ride's again; a stored lp.mission \"jetride\" (as a relaunch reads it) flies THIS act from its first step",
      r.length === 8 && r.every(o => o.ok && o.key === (o.card === "(stored)" ? "jetride" : o.card) && (o.key !== "jetride" || o.first === "clip")), JSON.stringify(r));
  });

  // ---- JR11. the brisk law by touches ------------------------------------------------------------------------------
  await sec("JR11", async () => {
    const rows = [];
    for (const [w, h] of VP4) {
      await resize(page, w, h);
      rows.push(...await page.evaluate(([vp, CASES]) => {
        const L = window.__lp, A = window.__jrH, H = window.__satH, out = [];
        for (const chase of [true, false]) for (const c of CASES) {
          A.stage(c.n, chase);
          const m = sh.m, k = m.k, i0 = k.i; mk.noLadder = true;
          const g = A.stepGen({ speed: 8, maxT: 1e9 }, { touches: 0 }); let f = 0, f0 = -1, fEnd = -1, pas = 0;
          for (let v = g.next(); !v.done && f < 60 * 40; v = g.next(), f++) {
            if (v.value && v.value.a === "down" && f0 < 0) f0 = f;
            if (Object.values(m.P).some(p => p.snapT >= 0) || m.tlSnap.some(Boolean)) pas++;
            H.apply(v.value); L.update(1 / 60);
            if (k.i !== i0 || k.phase !== "do" || k.fin) { fEnd = f; break; }
          }
          H.up(); mk.noLadder = false;
          out.push({ vp, n: c.n, key: k.rows[i0].key, chase, s: f0 >= 0 && fEnd >= 0 ? +((fEnd - f0 + 1 - pas) / 60).toFixed(2) : -1 });
        }
        return out;
      }, [w + "x" + h, CASES]));
    }
    await resize(page, 1024, 768);
    console.log("JR11 " + JSON.stringify(rows));
    const holdy = new Set(["hoops", "window", "loop", "sparkles", "tail", "slalom", "stars", "swoop", "land"]);
    check(`shuttle ride JR11: every hold, held pull and the loop timed by touches -- a competent finger (8 px a frame) from its first touch to the step's latch -- in at most briskS (${TK.briskS} s); the taps and drags-to finish; iPad both ways, seat and chase`,
      rows.length === 4 * NC && rows.every(o => o.s > 0 && (!holdy.has(o.key) || o.s <= TK.briskS + 1e-9)), JSON.stringify(rows));
  });

  // ---- JR12-14. the touch law; the tap's area is the whole thing; the rings off it; every target its own cue -----------
  await sec("JR12", async () => {
    const rows = [];
    for (const [w, h] of VP4) {
      await resize(page, w, h);
      for (const chase of [false, true]) rows.push(...await page.evaluate(([chase, vp, CASES, TAPS]) => {
        const A = window.__jrH, H = window.__satH, out = [], K = TUNE.shuttle.mission.kit;
        const btns = [...document.querySelectorAll("button, .btn")].filter(b => { const r = b.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(b).visibility !== "hidden" && !b.classList.contains("hidden"); }).map(b => b.getBoundingClientRect());
        const strip = document.getElementById("mkStrip");
        const shown = (e) => { if (!e) return false; for (let p = e; p && p.nodeType === 1; p = p.parentElement) { const cs = getComputedStyle(p); if (cs.display === "none" || p.classList.contains("mkHidden")) return false; } return true; };
        for (const c of CASES) {
          A.stage(c.n, chase);
          const key = A.key(), kind = A.KIND[key], m = sh.m;
          const ic = strip && !strip.classList.contains("mkHidden") ? [...strip.querySelectorAll(".mkIcon")].map(e => e.getBoundingClientRect()) : [];
          const sr = ic.length ? { left: Math.min(...ic.map(r => r.left)), right: Math.max(...ic.map(r => r.right)), bottom: Math.max(...ic.map(r => r.bottom)) } : null;
          const full = m.k.rows[m.k.i].targets(m).map(t => ({ x: t.x, y: t.y, off: !!t.off, r: t.r || 0 }));
          const ts = full.filter(t => !t.off), R = mkHitR();
          const bad = [], pts = ts.slice();
          if (key === "loop") { const s = shmJetSpinC(m); if (s.off) bad.push("circle off"); else for (let i = 0; i < 24; i++) pts.push({ x: s.x + s.r * Math.cos(i * Math.PI / 12), y: s.y + s.r * Math.sin(i * Math.PI / 12), ring: true }); }
          for (const t of pts) {
            const e = t.ring ? R * 0.35 : R * 0.5;
            if (t.x < e || t.y < e || t.x > innerWidth - e || t.y > innerHeight - e) bad.push("edge" + (t.ring ? ":ring" : ""));
            for (const b of btns) if (t.x > b.left - e && t.x < b.right + e && t.y > b.top - e && t.y < b.bottom + e) bad.push("btn" + (t.ring ? ":ring" : ""));
            if (sr && t.y < sr.bottom + e && t.x > sr.left - e && t.x < sr.right + e) bad.push("strip" + (t.ring ? ":ring" : ""));
          }
          // (JR12b, JR13) the thing he taps: a finger on each corner of its picture finds it; the ring at its smallest lies
          // outside that picture
          let area = null, ring = null;
          const subj = TAPS.includes(key) ? A.subject(key) : null;
          if (subj && ts.length) {
            const b = A.boxPx(subj), t = ts[0];
            if (!b) area = "no box";
            else {
              const ix = (b.x1 - b.x0) * 0.05, iy = (b.y1 - b.y0) * 0.05;
              const corners = [[b.x0 + ix, b.y0 + iy], [b.x1 - ix, b.y0 + iy], [b.x0 + ix, b.y1 - iy], [b.x1 - ix, b.y1 - iy]];
              const miss = corners.filter(([x, y]) => mkNearest(full, x, y) !== full.indexOf(full.find(q => !q.off)));
              area = { box: [b.x0, b.y0, b.x1, b.y1].map(Math.round), r: Math.round(Math.max(R, t.r)), miss: miss.length };
              const rIn = (Math.max(R, t.r) - K.ring.width / 2) * (1 - K.pulse.strong) - K.ring.width / 2 - K.ring.edge;
              const far = Math.max(...corners.map(([x, y]) => Math.hypot(x - t.x, y - t.y)));
              ring = { rIn: +rIn.toFixed(1), far: +far.toFixed(1), clear: rIn >= far * 0.9 };
            }
          }
          // (JR14) every target its own cue, drawn
          const L = window.__lp; L.update(1 / 60);
          const rings = [...document.querySelectorAll("#mkLayer .mkRing")].filter(g => shown(g)).length;
          const pops = [...document.querySelectorAll("#mkCueTap .pop")].filter(e => shown(e)).length;
          const cueOn = { hold: shown(document.getElementById("mkCueHold")), track: shown(document.getElementById("mkCueTrack")), to: shown(document.getElementById("mkCueTo")) };
          const nT = m.k.rows[m.k.i].targets(m).filter(t => !t.off).length;
          const cue = kind === "tap" ? rings >= nT && pops >= nT : kind === "hold" ? cueOn.hold : kind === "to" ? cueOn.to : cueOn.track;
          out.push({ vp, chase, n: c.n, key, n_ts: ts.length, bad: [...new Set(bad)], area, ring, cue, cueSeen: { rings, pops, ...cueOn, nT } });
        }
        return out;
      }, [chase, w + "x" + h, CASES, TAPS]));
    }
    await resize(page, 1024, 768);
    const fails = rows.filter(r => r.bad.length || r.n_ts === 0);
    console.log("JR12 " + JSON.stringify(rows));
    check("shuttle ride JR12: the touch law -- at every step, the iPad both ways, seat and chase, each target he must touch is drawn once its camera has come, inside the screen by half a ring, clear of every button and of the strip; the loop's whole track too",
      rows.length === 4 * NC && fails.length === 0, JSON.stringify(fails.slice(0, 10)));
    const areaBad = rows.filter(r => r.area && (typeof r.area === "string" || r.area.miss > 0)), areaN = rows.filter(r => r.area).length;
    check("shuttle ride JR12 (v242's lesson): a tap's area is the WHOLE thing he taps -- the hook, the astronaut, the camera pod, the bell: a finger on each corner of its picture (its screen box, 5% in) finds it, at every such step, the iPad both ways, seat and chase",
      areaN === 4 * TAPS.length && areaBad.length === 0, JSON.stringify(areaBad.slice(0, 8)));
    const ringBad = rows.filter(r => r.ring && !r.ring.clear);
    check("shuttle ride JR13 (v242's lesson): the rings never lie over the thing he taps -- each tap ring's line, at the smallest of its pulse, is outside its thing's picture (its corners, 5% in; 10% grace)",
      areaN === 4 * TAPS.length && ringBad.length === 0, JSON.stringify(ringBad.slice(0, 8).map(r => [r.vp, r.chase, r.key, r.ring, r.area])));
    const cueBad = rows.filter(r => !r.cue);
    check("shuttle ride JR14 (v242's lesson): every target has its own cue drawn -- a ring and a ripple for each tap target (the three cities each), the fill ring on the landing, the dotted track on every pull and the loop, the handle and the socket on each tool",
      cueBad.length === 0 && rows.length === 4 * NC, JSON.stringify(cueBad.slice(0, 8).map(r => [r.vp, r.chase, r.key, r.cueSeen])));
  });

  // ---- JR15 + JR16. nothing covers his orbiter or the astronaut; the astronaut in the picture at every step -----------
  await sec("JR15", async () => {
    const rows = [], P = pairs("JR15");
    for (const [w, h, chase] of P) {
      await resize(page, w, h);
      rows.push(await page.evaluate(([chase, vp]) => {
        const L = window.__lp, A = window.__jrH, RS = window.__rsH, H = window.__satH, cap = 0.12, cam = L.camera, TA = TUNE.shuttle.mission.tele.astro, floor = TUNE.shuttle.mission.ride.floors.astronaut;
        A.toOrbit({ chase }); const m = sh.m, B = shm.built.jetride;
        const out = { vp, chase, frames: 0, worst: {}, at: {}, astroMinPx: 1e9, astroMinAt: "", astroGone: 0, orbGone: 0, steps: {} };
        const note = (k, v) => { if (!(v <= (out.worst[k] || 0))) { out.worst[k] = +v.toFixed(3); out.at[k] = m.step + (m.k && m.k.phase === "pay" ? "/pay" : ""); } };
        const g = A.playGen({ look: 0.5, speed: 8 }, {});
        const px = (wp, size) => { cam.updateMatrixWorld(); const d = cam.position.distanceTo(wp); return size * shScale() / (2 * d * Math.tan(cam.fov * Math.PI / 360)) * innerHeight; };
        for (let f = 0; f < 60 * 400; f++) {
          const v = g.next(); if (v.done) break; H.apply(v.value); L.update(1 / 60);
          if (sh.m !== m || m.k.fin || m.step === "home" || !(state.viewChase ? shm.camW > 0.99 : shmAftView())) continue;
          if (shmCamFar(m, TUNE.shuttle.mission.ride.cam.settle)) continue;   // (the camera on its way to the step's framing)
          if (shmJetDoors(m) < 1) continue;   // (the act's opening beat: the bay doors opening over the astronaut, nothing to touch)
          if (f % 5) continue;
          out.frames++;
          cam.updateMatrixWorld(true); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
          const things = A.proxies(B.things.filter(([n]) => n !== "astronaut" && n !== "tether").map(([, o]) => o));
          const overOrb = things.concat([B.astro, B.tether]);
          note("act>orbiter", RS.hidPx(overOrb, L.vehicleModel));
          const overAst = things.concat([L.vehicleModel]);
          const hidA = RS.hidPx(overAst, B.astro); note("act>astronaut", hidA);
          if (hidA > cap) { for (const [n, o] of B.things) if (n !== "astronaut") note(n + ">astronaut", RS.coverP(A.__pmap.get(o) || o, B.astro)); note("orbiter>astronaut", RS.coverP(L.vehicleModel, B.astro)); }
          A.unproxy();
          // (JR16) the astronaut drawn, and tall enough; the orbiter's pixels
          const aPx = RS.__nT || 0; if (!B.astro.visible || aPx === 0) out.astroGone++;
          const tall = px(shmShipW(m.astP.clone().add(new THREE.Vector3(0, TA.h / 2, 0)), new THREE.Vector3()), TA.h);
          if (tall < out.astroMinPx) { out.astroMinPx = Math.round(tall); out.astroMinAt = m.step; }
          out.steps[m.step] = Math.min(out.steps[m.step] || 1e9, Math.round(tall));
          RS.hidPx([], L.vehicleModel); if (!(RS.__nT > 0)) out.orbGone++;
        }
        H.up();
        // (the read can see: a box planted over the orbiter, and over the astronaut, IS found covering it)
        A.stage(7, chase);
        cam.updateMatrixWorld(true);
        // (the box: `k` of its distance across -- the orbiter fills the picture, so its box is the bigger)
        const plant = (target, k) => {
          let at = null, best = 9; const w = new THREE.Vector3();
          target.updateMatrixWorld(true); target.traverse(x => { if (!x.isMesh || !x.visible) return; const pa = x.geometry.attributes.position; for (let i = 0; i < pa.count; i += 7) { w.fromBufferAttribute(pa, i).applyMatrix4(x.matrixWorld); const q = w.clone().project(cam); if (q.z < 1 && Math.abs(q.x) < 1 && Math.abs(q.y) < 1 && Math.hypot(q.x, q.y) < best) { best = Math.hypot(q.x, q.y); at = w.clone(); } } });
          at = at || target.getWorldPosition(new THREE.Vector3());
          const pb = new THREE.Mesh(new THREE.BoxGeometry(20, 20, 20), new THREE.MeshBasicMaterial()); pb.position.copy(at).lerp(cam.position, 0.3); pb.scale.setScalar(cam.position.distanceTo(at) * k / 20); L.scene.add(pb); pb.updateMatrixWorld(true); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
          const v = +RS.coverP(pb, target).toFixed(3); L.scene.remove(pb); return v;
        };
        out.planted = plant(L.vehicleModel, 0.6); out.plantedA = plant(B.astro, 0.2);
        out.ok = out.frames > 300 && Object.values(out.worst).every(v => v <= cap) && out.planted > cap && out.plantedA > cap;
        out.inFrame = out.astroGone === 0 && out.astroMinPx >= floor;
        return out;
      }, [chase, w + "x" + h]));
    }
    await resize(page, 1024, 768);
    console.log("JR15 " + rows.map(r => JSON.stringify(r)).join("\n  "));
    check("shuttle ride JR15 (RS15's law): nothing drawn covers his orbiter or the astronaut -- whole plays, the iPad both ways, seat and chase: everything of the act together hides at most 12% of the orbiter's pixels as drawn alone, and everything of the act with the orbiter at most 12% of the astronaut's; a box planted over each IS found",
      rows.length === P.length && rows.every(r => r.ok), JSON.stringify(rows.map(r => ({ vp: r.vp, c: r.chase, f: r.frames, planted: r.planted, plantedA: r.plantedA, bad: Object.fromEntries(Object.entries(r.worst).filter(([, v]) => v > 0.12).map(([k, v]) => [k, v + "@" + r.at[k]])) }))));
    check(`shuttle ride JR16 (v242's lesson): the astronaut is in the picture at every step -- every sampled frame of whole plays (its camera come), the iPad both ways, seat and chase, its pixels drawn and it at least floors.astronaut (${TK.floors.astronaut} px) tall; frames with none of the orbiter drawn printed`,
      rows.length === P.length && rows.every(r => r.inFrame && r.frames > 300), JSON.stringify(rows.map(r => ({ vp: r.vp, c: r.chase, f: r.frames, gone: r.astroGone, min: r.astroMinPx + "@" + r.astroMinAt, orbGone: r.orbGone, steps: r.steps }))));
  });

  // ---- JR17. the world below ----------------------------------------------------------------------------------------
  await sec("JR17", async () => {
    const r = await page.evaluate(() => {
      const L = window.__lp, A = window.__jrH, H = window.__satH, out = [];
      const fr = new THREE.Frustum(), pm = new THREE.Matrix4();
      const below = () => {
        const C = L.camera; C.updateMatrixWorld(); L.scene.updateMatrixWorld(true); fr.setFromProjectionMatrix(pm.multiplyMatrices(C.projectionMatrix, C.matrixWorldInverse));
        const found = []; const keep = new Set([L.vehicleModel, sh.built && sh.built.earth]);
        // (the act's own Earth things -- the cities on it, the sun and its band beyond its edge -- are the act's)
        const own = new Set(shm.built.jetride.things.map(([, o]) => o));
        L.scene.traverse(o => { if (!(o.isMesh || o.isInstancedMesh || o.isPoints || o.isSprite) || !o.geometry) return; for (let p = o; p; p = p.parent) { if (!p.visible) return; if (keep.has(p) || own.has(p)) return; }
          if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); const c = o.geometry.boundingSphere.center.clone().applyMatrix4(o.matrixWorld);
          if (c.y < sh.P.y - TUNE.shuttle.mission.dock.world.below && (o.isPoints || fr.intersectsObject(o))) found.push(o.name || o.type); });
        return found;
      };
      for (const chase of [false, true]) for (const n of [1, 7, 14, 19]) { A.stage(n, chase); H.tick(30); out.push({ chase, n, below: below().slice(0, 6) }); }
      const g = new THREE.Mesh(new THREE.BoxGeometry(400, 40, 400), new THREE.MeshBasicMaterial()); g.name = "planted";
      L.camera.updateMatrixWorld(); const ahead = new THREE.Vector3(0, 0, -1).applyQuaternion(L.camera.quaternion).multiplyScalar(800).add(L.camera.position); g.position.set(ahead.x, 0, ahead.z);
      L.scene.add(g); L.camera.lookAt(g.position); const planted = below(); L.scene.remove(g);
      return { out, planted };
    });
    console.log("JR17 " + JSON.stringify(r));
    check("shuttle ride JR17 (Q-44 j): with the act's camera on in orbit (seat and chase; steps 1, 7, 14, 19) nothing of the world below is drawn in the picture; a world mesh planted under him in the picture IS found",
      r.out.every(o => o.below.length === 0) && r.planted.includes("planted"), JSON.stringify(r));
  });

  // ---- JR18. THE LOOP: pointing, not timing ------------------------------------------------------------------------
  await sec("JR18", async () => {
    const rows = [];
    for (const [w, h] of VP4) {
      await resize(page, w, h);
      rows.push(...await page.evaluate(([vp, n]) => {
        const L = window.__lp, A = window.__jrH, H = window.__satH, K = TUNE.shuttle.mission.ride.loop, out = [];
        const run = (label, o, frames) => {
          A.stage(n, label.length % 2 === 0); mk.noLadder = true;
          const m = sh.m, c = shmJetSpinC(m), g = A.stepGen(Object.assign({ maxT: 1e9 }, o), { touches: 0 }); let f = 0;
          for (let v = g.next(); !v.done && f < frames; v = g.next(), f++) { H.apply(v.value); L.update(1 / 60); }
          H.up(); H.tick(2); mk.noLadder = false;
          out.push({ vp, label, loop: +m.loop.toFixed(3), done: m.k.i > n - 1 || m.k.phase === "pay", r: Math.round(c.r) });
        };
        const c0 = (() => { A.stage(n, false); return shmJetSpinC(sh.m); })();
        run("slow", { speed: K.minW * 1.25 * c0.r / 60 }, 60 * 30);
        run("fast", { speed: 22 }, 60 * 6);
        run("near", { speed: 6, ringK: 0.45 }, 60 * 12);
        run("far", { speed: 10, ringK: 1.5 }, 60 * 12);
        run("lifting", { speed: 8, noise: H.rng(7), liftP: 0.04, wob: 3 }, 60 * 14);
        run("wrong way", { speed: 8, turnDir: -1 }, 60 * 6);
        { A.stage(n, true); mk.noLadder = true; const m = sh.m, c = shmJetSpinC(m); H.down(c.x + c.r, c.y); H.tick(240); const still = m.loop; H.up(); H.down(c.x, c.y); for (let i = 0; i < 240; i++) { H.move(c.x + 4 * Math.cos(i), c.y + 4 * Math.sin(i)); L.update(1 / 60); } H.up(); mk.noLadder = false; out.push({ vp, label: "still/middle", loop: +Math.max(still, m.loop).toFixed(3), done: m.k.phase === "pay" }); }
        return out;
      }, [w + "x" + h, SN.loop]));
    }
    await resize(page, 1024, 768);
    console.log("JR18 " + JSON.stringify(rows));
    check("shuttle ride JR18 (pointing, not timing): the circle round the astronaut the arrows' way loops them whether he goes slowly (just over its floor), fast, close in, far out, or lifts and puts his finger down again on the way -- the iPad both ways",
      ["slow", "fast", "near", "far", "lifting"].every(l => rows.filter(r => r.label === l).length === 2 && rows.filter(r => r.label === l).every(r => r.done)), JSON.stringify(rows));
    check("shuttle ride JR18: going round the other way, a still finger and a finger on the astronaut's middle fill nothing",
      rows.filter(r => r.label === "wrong way" || r.label === "still/middle").length === 4 && rows.filter(r => r.label === "wrong way" || r.label === "still/middle").every(r => r.loop === 0 && !r.done), JSON.stringify(rows));
  });

  // ---- JR20. what he works on is there to see (the v243 review) ------------------------------------------------------
  await sec("JR20", async () => {
    const rows = [];
    for (const [w, h] of VP4) {
      await resize(page, w, h);
      for (const chase of [false, true]) rows.push(await page.evaluate(([chase, vp, SN]) => {
        const L = window.__lp, A = window.__jrH, H = window.__satH, R = TUNE.shuttle.mission.ride, cam = L.camera, V = THREE.Vector3;
        const B = shm.built.jetride, out = { vp, chase };
        // (a point seen: on the screen inside the act's picture, and nothing of the orbiter, the astronaut or its tether
        // between it and the camera)
        const vis = (x) => { for (let p = x; p; p = p.parent) if (!p.visible) return false; return true; };
        // (a point seen: on the screen inside the act's picture, and `owner`'s own pixels drawn round it -- at least half
        // of the 5x5 round it -- with everything else drawn in front)
        const seen = (wp, owner) => {
          cam.updateMatrixWorld(true); const q = wp.clone().project(cam), r = shmRectPx(false);
          const x = (q.x + 1) / 2 * innerWidth, y = (1 - q.y) / 2 * innerHeight, on = q.z < 1 && x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1;
          const share = A.pixAt([owner], [[x, y]])[0];
          return { on, hidden: share < 0.5, share, x: Math.round(x), y: Math.round(y) };
        };
        // (1) the star line, drawn all the way: each piece from its point on the path to the next
        A.stage(SN.stars, chase); sh.m.P.stars.u = 1; L.update(1 / 60);
        const n = B.lines.length; let off = 0; const s = shScale();
        for (let j = 0; j < n; j++) { const o = B.lines[j]; if (!o.visible) { off += 99; continue; } o.updateMatrixWorld(true);
          const a = new V(0, 0, 0).applyMatrix4(o.matrixWorld), b = new V(0, 1, 0).applyMatrix4(o.matrixWorld);
          off = Math.max(off, a.distanceTo(shmJetPathW("stars", j / n, new V())) / s, b.distanceTo(shmJetPathW("stars", (j + 1) / n, new V())) / s); }
        out.lineOff = +off.toFixed(3);
        // (2) the wing lamps: unlit at their step, then lit
        A.stage(SN.lights, chase);
        const lampPt = (j) => B.lamps[j].position.clone().add(new V(0, R.lights.size * 0.6 * s, 0).applyQuaternion(sh.Q));
        const lampPx = (j) => { const d = cam.position.distanceTo(B.lamps[j].position); return 2 * R.lights.size * s / (2 * d * Math.tan(cam.fov * Math.PI / 360)) * innerHeight; };
        out.unlit = [0, 1, 2].map(j => Object.assign(seen(lampPt(j), B.lamps[j]), { drawn: vis(B.lamps[j]), px: Math.round(lampPx(j)) }));
        const rec = { touches: 0 }; H.drive(A.stepGen({ speed: 8, maxT: 30 }, rec)); H.up(); L.update(1 / 60);
        out.lit = [0, 1, 2].map(j => Object.assign(seen(lampPt(j), B.lamps[j]), { drawn: vis(B.lamps[j]), glow: vis(B.lampGlow[j]), lit: sh.m.lit2[j] }));
        // (3) the cities: as targets, then lit
        A.stage(SN.earth, chase); const m = sh.m;
        const onEarth = (wp) => { const E = SH.earth, C = sh.built.earth.position, p0 = cam.position, dir = wp.clone().sub(p0).normalize(), oc = p0.clone().sub(C), bb = oc.dot(dir), cc = oc.lengthSq() - E.r * E.r, disc = bb * bb - cc; if (disc < 0) return false; const t = -bb - Math.sqrt(disc); return Math.abs(t - p0.distanceTo(wp)) < 0.02 * p0.distanceTo(wp); };
        out.cityT = (m.cityW || []).map(c => { const wp = c.clone().add(sh.P); return Object.assign(seen(wp, sh.built.earth), { earth: onEarth(wp) }); });
        const nT = H.targets().filter(t => !t.off).length;
        H.drive(A.stepGen({ speed: 8, maxT: 30 }, { touches: 0 })); H.up(); L.update(1 / 60);
        out.cityLit = [0, 1, 2].map(j => Object.assign(seen(B.cities[j].position.clone(), sh.built.earth), { drawn: vis(B.cities[j]), lit: m.city[j] }));
        out.nT = nT;
        return out;
      }, [chase, w + "x" + h, SN]));
    }
    await resize(page, 1024, 768);
    console.log("JR20 " + JSON.stringify(rows));
    check("shuttle ride JR20 (the review): the star line's pieces each run from their point on the path to the next (within 5 cm) -- never upright sticks; the iPad both ways, seat and chase",
      rows.length === 4 && rows.every(r => r.lineOff <= 0.05), JSON.stringify(rows.map(r => [r.vp, r.chase, r.lineOff])));
    check("shuttle ride JR20 (the review): each of the three wing lamps is in the picture, at least 8 px across, and hidden by nothing of the orbiter or the astronaut -- unlit at its step, and lit green with its glow after his taps; the iPad both ways, seat and chase",
      rows.length === 4 && rows.every(r => r.unlit.every(l => l.on && !l.hidden && l.drawn && l.px >= 8) && r.lit.every(l => l.on && l.lit && !l.hidden && l.drawn && l.glow)), JSON.stringify(rows.map(r => [r.vp, r.chase, r.unlit, r.lit])));
    check("shuttle ride JR20 (the review): each of the three cities lies on the Earth and is hidden by nothing of the orbiter or the astronaut -- as his three targets, and lit gold after his taps; the iPad both ways, seat and chase",
      rows.length === 4 && rows.every(r => r.nT === 3 && r.cityT.length === 3 && r.cityT.every(c => c.on && !c.hidden && c.earth) && r.cityLit.every(c => c.on && !c.hidden && c.drawn && c.lit)), JSON.stringify(rows.map(r => [r.vp, r.chase, r.nT, r.cityT, r.cityLit])));
  });

  // ---- JR19. THE SUNRISE --------------------------------------------------------------------------------------------
  await sec("JR19", async () => {
    const rows = [];
    for (const [w, h] of VP4) {
      await resize(page, w, h);
      for (const chase of [false, true]) rows.push(await page.evaluate(([chase, vp, n]) => {
        const L = window.__lp, A = window.__jrH, RS = window.__rsH, H = window.__satH, K = TUNE.shuttle.mission.ride.sunrise, cam = L.camera;
        A.stage(n, chase); const m = sh.m, B = shm.built.jetride, E = sh.built.earth;
        const before = { sun: B.sun.visible, glint: B.glint.visible };
        const ts = H.targets().filter(t => !t.off);
        const rec = { touches: 0 }; const g = A.stepGen({ speed: 8, maxT: 30 }, rec);
        let f = 0; for (let v = g.next(); !v.done && f < 600 && !m.sun; v = g.next(), f++) { H.apply(v.value); L.update(1 / 60); }
        H.up(); L.update(1 / 60);
        // the sun at its tap: under the Earth's edge (its pixels hidden by the Earth); at the payoff's end: over it, drawn, on the screen
        cam.updateMatrixWorld(true); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
        // (the sun is a glow sprite: its bright core stood in for by a disc -- A.proxies)
        const sunHid = () => { if (!B.sun.visible) return [-1, 0]; const [d] = A.proxies([B.sun]); const h = RS.hidPx([E], d), n = RS.__nT; A.unproxy(); return [+h.toFixed(3), n]; };
        const [hid0] = sunHid();
        const T = K.pay; let peakOrb = 0; for (let i = 0; i < Math.round(T * 60) - 4; i++) { L.update(1 / 60); if (i % 10 === 0) { cam.updateMatrixWorld(true); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); peakOrb = Math.max(peakOrb, RS.hidPx(A.proxies([B.sun, B.band, B.glint]), L.vehicleModel)); A.unproxy(); } }
        cam.updateMatrixWorld(true); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
        const [hid1, sunPx] = sunHid(), q = B.sun.position.clone().project(cam);
        H.until(() => m.k.fin, 3);
        return { vp, chase, before, nT: ts.length, sun: m.sun, by: m.k.assisted[n - 1] === 0, hid0, hid1, sunPx, onScreen: q.z < 1 && Math.abs(q.x) < 1 && Math.abs(q.y) < 1, band: B.band.visible || m.k.fin, peakOrb: +peakOrb.toFixed(3), fin: m.k.fin };
      }, [chase, w + "x" + h, SN.sunrise]));
    }
    await resize(page, 1024, 768);
    console.log("JR19 " + JSON.stringify(rows));
    check("shuttle ride JR19 (the hero): at the last step a glint waits at the Earth's edge (one target, the sun not yet drawn); his tap raises the sun -- at once it is behind the Earth (most of it hidden by it), and by the payoff's end over the edge (little of it hidden), drawn and on the screen; the act finished, none by the help; the iPad both ways, seat and chase",
      rows.length === 4 && rows.every(r => r.before.glint && !r.before.sun && r.nT === 1 && r.sun && r.by && r.hid0 >= 0.6 && r.hid1 >= 0 && r.hid1 <= 0.35 && r.sunPx > 0 && r.onScreen && r.fin), JSON.stringify(rows));
    check("shuttle ride JR19: the sun, its band and the glint never cover his orbiter (at most 12% of it, every sixth of a second of the payoff)",
      rows.every(r => r.peakOrb <= 0.12), JSON.stringify(rows.map(r => [r.vp, r.chase, r.peakOrb])));
  });

  check("shuttle ride: no page errors", errors.length === 0, JSON.stringify(errors.slice(0, 5)));
  await page.close();
};
module.exports.jrInstall = jrInstall;
module.exports.jrSetup = jrSetup;
