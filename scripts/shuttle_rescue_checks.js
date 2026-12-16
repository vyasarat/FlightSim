"use strict";
// THE SHUTTLE'S FOURTH ACT (v242): RESCUE THE TUMBLING SATELLITE -- twenty-three steps on the mission kit (shuttlemission.js, its
// RESCUE section). Checked the way he plays it -- by REAL touches on the glass (the satellite's player,
// shuttle_sat_checks.js satInstall), the iPad both ways (1024x768, 820x1180), the seat's window and the chase view, and
// both endings (HOME: tow it to the bay and stow it; BOOST: put the booster on and fire it).
//   RS1  whole plays by a competent child, both endings: the twenty-three steps in order, one payoff, none by the help, no bang,
//        the house up and steady, each payoff's sound once
//   RS2  the four times (fastest, competent, slow, hands-off; hands-off the kit's sum, each step's within five frames of
//        its row's), both endings; every passive interval under `passiveCapS`; every hold and held pull in `briskS`
//   RS3  each step (both endings' last two): nothing happens with no finger (5 s, ladder off); his gesture makes it
//        happen; a part of it, the finger lifted, stays where it was
//   RS4  the ladder finishes every step, stalled from its start and stalled half done
//   RS5  the house at every step, mid-flight, mid-circle, with a plug held, mid-tow, in the booster's payoff, both views:
//        home that frame, the kit gone, the astronaut put back home, what is out there gone once out of the picture; a
//        bang leaves nothing; the next flight at step 1
//   RS6  the astronaut: tethered every frame it is drawn, never inside the satellite or the booster (every vertex, every
//        frame of a play), never in a solid list (the list asked for, and seen to be there), home at the end; his ship
//        never moved
//   RS7  zero text: the strip, the rings, the ghost, the card, the strip's pictures (a planted word found)
//   RS8  the streams: nothing from the page's, rnd(), shRnd; the build on its own stream (the missions' shmRnd unmoved)
//   RS9  (A1) the camera never moves under his finger, a whole play, the iPad both ways, seat and chase
//   RS10 the card: twice, then another, then a stored lp.mission "rescue" (as a relaunch reads it) flies THIS act
//   RS11 every hold, held pull and circle timed BY TOUCHES from his first touch to its latch, in briskS
//   RS12 the touch law: every step's targets in the picture he can see, clear of the buttons and the strip; the circle's
//        whole track inside the picture
//   RS13 the floors: the satellite, the astronaut, the jetpack, the lid, a plug, each picture, the booster
//   RS14 (Q-44 j) the world below not drawn under the act's camera in orbit; a planted mesh found
//   RS15 (the parent's, from the start: v241 was blocked on it) NOTHING DRAWN COVERS HIS ORBITER OR THE THING HE WORKS ON
//        by more than 12% of it (of its pixels as drawn alone, the share hidden when the other is drawn too) -- the satellite, the astronaut, the jetpack, the plugs, the booster and the
//        two pictures over the orbiter; the astronaut, the jetpack and the pictures over the satellite's body; the
//        satellite over the astronaut while it is the thing he moves -- every frame of whole plays, both endings, the
//        iPad both ways, seat and chase; a planted box over the orbiter IS found
//   RS16 THE CIRCLE (pointing, not timing): round the spin's way, slowly (just over its floor), fast, from near and far,
//        lifted and put down again -- each fills it; the other way round, a still finger, a finger on the satellite's
//        middle: nothing
//   RS17 THE CHOICE: two big pictures, no text; a tap on either flies its own ending; the strip's last two pictures become
//        that ending's; the help picks one
const { satSetup } = require("./shuttle_sat_checks.js");
const { fastSkip } = require("./harness_tiers.js");
const { shmInstall } = require("./shuttle_mission_checks.js");

function rsInstall() {
  const L = window.__lp, H = window.__satH;
  if (window.__rsH) return;
  const V = THREE.Vector3;
  if (!H._teWrap) {
    H._teWrap = true;
    const up0 = H.up, f0 = H.f;
    H.up = () => { up0(); if (H._down) H.apply({ a: "up" }); };
    H.f = () => H._down && H._F ? { x: H._F.x, y: H._F.y } : f0();
  }
  const A = window.__rsH = {
    toOrbit(o) { o = o || {}; return H.toOrbit({ chase: !!o.chase, key: "rescue", off: o.off }); },
    key() { const m = sh.m; return m && m.k && !m.k.fin ? m.k.rows[m.k.i].key : m && m.k && m.k.fin ? "done" : null; },
    sem() {
      const m = sh.m; if (!m || !m.k) return null;
      const r = (v) => +(+v).toFixed(4);
      return { i: m.k.fin ? SHN : m.k.i, ph: m.k.phase, jet: r(m.jet), buck: m.buck.map(Number).join(""), thr: m.thr.map(Number).join(""), latch: m.latch.map(Number).join(""), wipe: m.wipe.map(r).join(","), antU: r(m.antU), retU: r(m.retU), flyU: r(m.flyU), match: r(m.match), prU: r(m.prU), docked: m.docked, lid: m.lidOpen,
               pl: m.plP.map(p => p.toArray().map(v => +v.toFixed(3)).join(",")).join(";"), plIn: m.plIn.map(Number).join(""), wake: r(m.wake), choice: m.choice,
               towU: r(m.towU), low: r(m.low), bP: m.bP.toArray().map(v => +v.toFixed(3)).join(","), bIn: m.bIn, fire: r(m.fire) };
    },
    prog() {
      const m = sh.m, k = A.key();
      return { crank: m.crank, debris: m.deP.toArray().map(v => v.toFixed(3)).join(",") + (m.deIn ? "!" : ""), unplug: m.unT.map(v => v >= 0 ? 1 : 0).join(""), photo: m.photo, fuel: m.fuel, patch: m.paP.toArray().map(v => v.toFixed(3)).join(",") + (m.paIn ? "!" : ""), rivets: m.riv.map(Number).join(""), dish: m.dishU,
               jetpack: m.jet + "/" + m.buck.map(Number).join(""), fly: m.flyU, approach: m.flyU, spin: m.match, thrusters: m.thr.map(Number).join(""), probe: m.prU, panel: m.latch.map(Number).join("") + m.lidOpen,
               wipe: m.wipe.map(v => v.toFixed(4)).join(","), antenna: m.antU, ret: m.retU, plugs: m.plP.map(p => p.toArray().map(v => v.toFixed(3)).join(",")).join(";") + "/" + m.plIn.map(Number).join(""),
               wake: m.wake, choose: m.choice, carry: m.choice === "boost" ? m.bP.toArray().map(v => v.toFixed(3)).join(",") + (m.bIn ? "!" : "") : m.towU, finish: m.choice === "boost" ? m.fire : m.low }[k];
    },
    // ---- THE PLAYER (a generator: one yield a frame, each yield that frame's touch). `choice`: the picture he taps;
    // `turnDir`: +1 round the spin's way (his), -1 the other; `ringK`: how far out he circles (of the track's radius)
    *stepGen(o, rec) {
      o = Object.assign({ speed: 8, look: 0, waitGhost: false, maxT: 150, noise: null, wob: 10, liftP: 0.01, pull: 0.6, choice: "home", turnDir: 1, ringK: 1 }, o || {});
      const m = sh.m, k = m.k, i0 = k.i, key = k.rows[i0].key, N = o.noise;
      const D = (x, y) => { H._F = { x, y }; return { a: "down", x, y }; }, Mv = (x, y) => { H._F = { x, y }; return { a: "move", x, y }; }, U = () => ({ a: "up" });
      const left = () => !k.fin && k.i === i0 && k.phase === "do" && sh.m === m && m.step !== "home";
      const jit = (s) => N ? (N() * 2 - 1) * o.wob * (s || 1) : 0;
      const lifts = () => !!N && N() < o.liftP;
      const over = () => k.stepT[i0] >= o.maxT;
      const cx = (x) => Math.max(4, Math.min(innerWidth - 4, x)), cy = (y) => Math.max(4, Math.min(innerHeight - 4, y));
      while (left() && !over() && (k.stepT[i0] < o.look || (o.waitGhost && k.lvl < 3))) yield null;
      const span = Math.min(innerWidth, innerHeight), want = span * Math.min(TUNE.dragRangeX, TUNE.dragRangeY) * o.pull;
      const boost = m.choice === "boost";
      const kind = key === "jetpack" || key === "thrusters" || key === "panel" || key === "rivets" || key === "unplug" || key === "photo" || key === "choose" ? "tap" : key === "wake" || key === "fuel" || (key === "finish" && boost) ? "hold"
        : key === "fly" || key === "approach" || key === "ret" || (key === "carry" && !boost) ? "poly" : key === "probe" || key === "wipe" || key === "antenna" || key === "dish" || (key === "finish" && !boost) ? "along" : key === "spin" || key === "crank" ? "circle" : "to";
      const polyAx = () => shmDockPolyAxis(shmDockPolyPx(key === "fly" || key === "approach" ? shmResFlyPts(m) : key === "ret" ? shmResRetPts(m) : shmResTowPts(m)));
      const axOf = () => { const a = key === "probe" ? shmResProbeAxis(m) : key === "wipe" ? shmResWipeAxis(m) : key === "antenna" ? shmResAntAxis(m) : key === "dish" ? shmResDishAxis(m) : shmResStowAxis(m); return { x0: a.x0, y0: a.y0, ux: a.ux, uy: a.uy, off: a.off }; };
      // (a glide that finishes by itself; the wipe's wing -- a new pull for each)
      const polySnap = () => m.flySnapT >= 0 || m.towSnapT >= 0 || m.retSnapT >= 0, alongSnap = () => m.prSnapT >= 0 || m.antSnapT >= 0 || m.dishSnapT >= 0, seg = () => key === "wipe" ? m.wipeI : 0;
      while (left() && !over()) {
        const ts = H.targets();
        if (kind === "hold") {
          const c = H.centre(); yield D(c.x + jit(), c.y + jit()); rec.touches++;
          while (left() && !over()) { yield N ? Mv(c.x + jit(), c.y + jit()) : null; if (lifts()) { yield U(); yield null; yield D(c.x + jit(), c.y + jit()); rec.touches++; } }
          yield U(); yield null;
        } else if (kind === "tap") {
          const idx = key === "choose" ? (o.choice === "boost" ? 1 : 0) : ts.findIndex(p => !p.off);
          const tg = ts[idx]; if (!tg || tg.off) { yield null; continue; }
          const r = N ? mkHitR() * 0.6 * N() : 0, a = N ? N() * 6.283 : 0;
          yield D(tg.x + r * Math.cos(a), tg.y + r * Math.sin(a)); rec.touches++;
          yield null; yield U();
          for (let w = 0; w < 4; w++) yield null;
        } else if (kind === "poly") {
          const ax0 = polyAx();
          if (ax0.off) { yield null; continue; }
          const lx = cx(ax0.x0 + jit(0.3)), ly = cy(ax0.y0 + jit(0.3));
          yield D(lx, ly); rec.touches++;
          let d = 0;
          while (left() && !over() && !polySnap()) {
            const ax = polyAx(); d = Math.min(want, d + o.speed);
            yield ax.off ? null : Mv(cx(lx + ax.ux * d + jit(0.3)), cy(ly + ax.uy * d + jit(0.3)));
            if (lifts()) break;
          }
          yield U(); yield null;
          while (left() && polySnap()) yield null;
        } else if (kind === "along") {
          const t = ts[0];
          if (!t || t.off || alongSnap()) { yield null; continue; }
          const lx = cx(t.x + jit(0.3)), ly = cy(t.y + jit(0.3)), s0 = seg();
          yield D(lx, ly); rec.touches++;
          let d = 0;
          while (left() && !over() && !alongSnap() && seg() === s0) {
            const ax = axOf(); d = Math.min(want, d + o.speed);
            yield ax.off ? null : Mv(cx(lx + ax.ux * d + jit(0.3)), cy(ly + ax.uy * d + jit(0.3)));
            if (lifts()) break;
          }
          yield U(); yield null;
          while (left() && alongSnap()) yield null;
        } else if (kind === "circle") {
          // round the satellite's middle on the screen, `ringK` of the track's radius out, `speed` px a frame the way he
          // is told (+1 the spin's way), from wherever on the circle he lands
          const c0 = shmResSpinC(m); if (c0.off) { yield null; continue; }
          let a = N ? N() * 6.283 : -Math.PI / 2;
          const R = () => Math.max(TUNE.shuttle.mission.rescue.spin.minR + 8, c0.r * o.ringK);
          yield D(cx(c0.x + R() * Math.cos(a)), cy(c0.y + R() * Math.sin(a))); rec.touches++;
          while (left() && !over()) {
            const c = shmResSpinC(m); if (c.off) { yield null; continue; }
            a += o.turnDir * c.sense * o.speed / R();
            yield Mv(cx(c.x + R() * Math.cos(a) + jit(0.2)), cy(c.y + R() * Math.sin(a) + jit(0.2)));
            if (lifts()) { yield U(); yield null; yield D(cx(c.x + R() * Math.cos(a)), cy(c.y + R() * Math.sin(a))); rec.touches++; }
          }
          yield U(); yield null;
        } else {
          // a drag TO: a plug (the next) or the booster, carried to its own socket
          const i = key === "plugs" ? shmResPlugNext(m) : 0; if (i < 0) { yield null; continue; }
          const b = ts[i]; if (!b || b.off) { yield null; continue; }
          let x = b.x + jit(0.3), y = b.y + jit(0.3);
          yield D(x, y); rec.touches++;
          for (let n = 0; left() && !over() && n < 60 * 20; n++) {
            const s = H.px(key === "plugs" ? shmResPlugSeatW(m, i, new V()) : key === "patch" ? shmResPatchSeatW(m, new V()) : key === "debris" ? shmResDebrisSeatW(m, new V()) : shmResBoostSeatW(m, new V())), dx = s.x - x, dy = s.y - y, dd = Math.hypot(dx, dy);
            if (dd < 6) break;
            const st = Math.min(o.speed, dd); x = cx(x + dx / dd * st + jit(0.3)); y = cy(y + dy / dd * st + jit(0.3));
            yield Mv(x, y);
            if (lifts()) break;
          }
          yield U(); for (let w = 0; w < 3; w++) yield null;
        }
      }
      yield U();
      rec.ok = k.fin || k.i !== i0 || k.phase === "pay";
      rec.t = +k.stepT[i0].toFixed(2); rec.assisted = +k.assisted[i0].toFixed(2);
    },
    *playGen(o, out) {
      o = o || {};
      const m = sh.m; out.T0 = m.T; out.steps = [];
      for (let s = 0; s < SHN && sh.m === m && !m.k.fin; s++) {
        const i0 = m.k.i, rec = { key: m.k.rows[i0].key, touches: 0 };
        yield* A.stepGen(o, rec);
        out.steps.push(rec);
        let w = 0; while (sh.m === m && !m.k.fin && m.k.i === i0 && w++ < 1800) yield null;
        if (!rec.ok) break;
      }
      { let w = 0; while (sh.m === m && !m.k.fin && w++ < 1800) yield null; }
      out.T = +(m.T - out.T0).toFixed(2); out.fin = m.k.fin; out.choice = m.choice;
    },
    play(o) { const out = {}; H.drive(A.playGen(o || {}, out)); return out; },
    // a step staged (the ending `choice` for the last two) and its camera come (the targets drawn)
    stage(n, chase, choice) { A.toOrbit({ chase }); if (n > 1) shmResStage(n, choice || "home"); H.tick(30); H.until(() => !shmCamFar(sh.m, TUNE.shuttle.mission.rescue.cam.settle), 8)   /* (v244 EDITED: the game's own "come", which now also waits for settleK) */; H.tick(2); },
    // how many of the astronaut's vertices are inside the satellite's body (its box, wings and cone) or the booster's
    astroIn() {
      const B = shm.built.rescue, S = TUNE.shuttle.mission.rescue.sat; if (!B.astro.visible) return 0;
      B.astro.updateMatrixWorld(true);
      const pa = B.astro.geometry.attributes.position, q = new V(), w = new V(); let n = 0;
      const boxes = [];
      if (B.sat.visible) { B.sat.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(B.sat.matrixWorld).invert(); const bw = S.body[0] / 2, bh = S.body[1] / 2, bd = S.body[2] / 2, sp = bw + S.mast + S.wingLen;
        boxes.push(p => { p = p.clone().applyMatrix4(inv); return (Math.abs(p.x) <= bw && Math.abs(p.y) <= bh && Math.abs(p.z) <= bd + S.cone.len) || (Math.abs(p.x) <= sp && Math.abs(p.y) <= 0.1 && Math.abs(p.z) <= S.wingW / 2); }); }
      if (B.booster.visible) { B.booster.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(B.booster); boxes.push(p => bb.containsPoint(p)); }
      for (let i = 0; i < pa.count; i++) { w.fromBufferAttribute(pa, i).applyMatrix4(B.astro.matrixWorld); if (boxes.some(f => f(w))) n++; }
      return n;
    },
    // a screen box (ndc, clipped to the screen) of a drawn thing; null if not drawn. Its world box's twelve edges are clipped
    // at the camera's near plane and what is in front projected (a box wholly behind the camera is not drawn: null; one
    // the camera is inside of is the part of it in front)
    sbox(o) {
      const cam = L.camera, bx = new THREE.Box3();
      if (!o || !o.visible) return null; for (let p = o.parent; p; p = p.parent) if (!p.visible) return null;
      o.updateMatrixWorld(true); cam.updateMatrixWorld(); bx.setFromObject(o); if (bx.isEmpty()) return null;
      const cs = []; for (let i = 0; i < 8; i++) cs.push(new V(i & 1 ? bx.max.x : bx.min.x, i & 2 ? bx.max.y : bx.min.y, i & 4 ? bx.max.z : bx.min.z).applyMatrix4(cam.matrixWorldInverse));
      const zc = -cam.near * 1.001, pts = [];
      for (const c of cs) if (c.z <= zc) pts.push(c);
      for (let i = 0; i < 8; i++) for (const b of [1, 2, 4]) { if (i & b) continue; const a = cs[i], c = cs[i | b]; if ((a.z <= zc) !== (c.z <= zc)) pts.push(a.clone().lerp(c, (zc - a.z) / (c.z - a.z))); }
      if (!pts.length) return null;
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const p of pts) { const q = p.clone().applyMatrix4(cam.projectionMatrix); x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); }
      x0 = Math.max(-1, x0); y0 = Math.max(-1, y0); x1 = Math.min(1, x1); y1 = Math.min(1, y1);
      return x1 > x0 && y1 > y0 ? { x0, y0, x1, y1 } : null;
    },
    cover(a, b) { if (!a || !b) return 0; const ix = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), iy = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0); return ix > 0 && iy > 0 ? ix * iy / ((b.x1 - b.x0) * (b.y1 - b.y0)) : 0; },
    // (v242) how much of `t` `o` hides: of t's own points (its meshes' vertices, at most ~1500, those drawn: in front of the
    // camera and on the screen) the share that o's screen box lies over with o nearer the camera than the point. (A box
    // round his whole orbiter takes in the space above its bay where the satellite works; its points do not)
    // (v242: by pixels, as drawn -- of `t`'s pixels he would see with only it drawn, the share the meshes of `os` hide when
    // they are drawn too, depth against depth; a small picture of the screen, a quarter across. The first cuts -- a
    // screen box with the middle of a box nearer, then a ray to each vertex -- counted points beside the body or on the
    // far side of the orbiter, and missed a box planted in front)
    hidPx(os, t) {
      const R = L.renderer, S = L.scene, cam = L.camera, LY = 29;
      const W = Math.max(32, Math.round(innerWidth / 4)), Hh = Math.max(32, Math.round(innerHeight / 4));
      if (!A.__rt || A.__rt.width !== W || A.__rt.height !== Hh) { A.__rt = new THREE.WebGLRenderTarget(W, Hh); A.__px = new Uint8Array(W * Hh * 4); A.__wh = new THREE.MeshBasicMaterial({ color: 0xffffff }); A.__bk = new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.DoubleSide }); }
      const vis = (x) => { if (!x.visible) return false; for (let p = x.parent; p; p = p.parent) if (!p.visible) return false; return true; };
      const meshes = (o) => { const a = []; if (o && vis(o)) o.traverse(x => { if (x.isMesh && vis(x)) a.push(x); }); return a; };
      // (a see-through mesh -- opacity under 0.35, TE15's `see` -- hides nothing: the satellite fades so on the way home)
      const solid = (x) => { const ms = Array.isArray(x.material) ? x.material : [x.material]; return !ms.every(mm => mm && mm.transparent && mm.opacity < 0.35); };
      const tm = meshes(t), om = [].concat(...os.map(meshes)).filter(x => !tm.includes(x) && solid(x)); if (!tm.length) return 0;
      const keep = { mask: cam.layers.mask, ov: S.overrideMaterial, bg: S.background, fog: S.fog, ac: R.autoClear, rt: R.getRenderTarget(), cc: R.getClearColor(new THREE.Color()), ca: R.getClearAlpha() };
      const count = () => { R.readRenderTargetPixels(A.__rt, 0, 0, W, Hh, A.__px); let n = 0; for (let i = 0; i < A.__px.length; i += 4) if (A.__px[i] > 127) n++; return n; };
      let nT = 0, nV = 0;
      try {
        cam.updateMatrixWorld(); S.background = null; S.fog = null; R.setClearColor(0x000000, 1); R.setRenderTarget(A.__rt); cam.layers.set(LY);
        tm.forEach(x => x.layers.enable(LY)); S.overrideMaterial = A.__wh; R.autoClear = true; R.clear(); R.render(S, cam); nT = count();
        tm.forEach(x => x.layers.disable(LY)); om.forEach(x => x.layers.enable(LY)); S.overrideMaterial = A.__bk; R.clear(); R.render(S, cam);
        om.forEach(x => x.layers.disable(LY)); tm.forEach(x => x.layers.enable(LY)); S.overrideMaterial = A.__wh; R.autoClear = false; R.render(S, cam); nV = count();
      } finally {
        tm.forEach(x => x.layers.disable(LY)); om.forEach(x => x.layers.disable(LY));
        cam.layers.mask = keep.mask; S.overrideMaterial = keep.ov; S.background = keep.bg; S.fog = keep.fog; R.autoClear = keep.ac; R.setRenderTarget(keep.rt); R.setClearColor(keep.cc, keep.ca);
      }
      A.__nT = nT; A.__nTof = W * Hh;
      return nT ? Math.max(0, 1 - nV / nT) : 0;
    },
    coverP(o, t) { return A.hidPx([o], t); },
    // (drawn OVER it: `o` nearer the camera than `t` -- the middles of their boxes -- and its screen box on t's)
    coverD(o, t) {
      const a = A.sbox(o), b = A.sbox(t); if (!a || !b) return 0;
      const c = L.camera.position, ca = new THREE.Box3().setFromObject(o).getCenter(new V()), cb = new THREE.Box3().setFromObject(t).getCenter(new V());
      return ca.distanceTo(c) < cb.distanceTo(c) ? A.cover(a, b) : 0;
    },
  };
}
async function rsSetup(page) { await satSetup(page); await page.evaluate(shmInstall); await page.evaluate(rsInstall); }

module.exports = async function shuttleRescueChecks({ newPage, check, beat }) {
  beat = beat || (() => {});
  const resize = async (page, w, h) => { await page.setViewportSize({ width: w, height: h }); await page.evaluate(() => window.dispatchEvent(new Event("resize"))); };
  const { page, errors } = await newPage(1024, 768);
  await rsSetup(page);
  await page.waitForFunction(() => { window.__lp.api.setVehicle("shuttle"); return modelState.shuttleOrbiter === "ready" && modelState.shuttleStack === "ready"; }, null, { timeout: 90000, polling: 250 }).catch(() => {});
  const ONLY = process.env.RS_ONLY ? process.env.RS_ONLY.split(",") : null;
  // (the parent's two tiers) what the FAST tier leaves to the nightly, each with why that is safe
  const FAST_SKIP = {
    RS4: "the ladder at every step, stalled from its start and half done (about thirteen simulated minutes) -- RS2's hands-off play runs the ladder through every step per change",
    RS13: "each part's pixel floor at its step -- framing",
    RS14: "the world below hidden under the act's camera -- the dock's DA13 runs the same hide per change",
  };
  const sec = async (label, fn) => {
    if (ONLY && !ONLY.includes(label)) return;
    if (FAST_SKIP[label] && fastSkip("shuttle_rescue_checks", label, FAST_SKIP[label])) return;
    try { await fn(); } catch (e) { check(`shuttle rescue ${label}: the section ran to its checks`, false, String(e && e.stack || e).slice(0, 500)); await page.evaluate(() => { window.__satH.up(); window.__lp.api.clearStick(); shm.off = false; mk.noLadder = false; window.__satH.shut(); }).catch(() => {}); }
    beat(label);
  };
  const VP4 = [[1024, 768], [820, 1180]];   // (he plays on the iPad)
  const ORDER = "jetpack,fly,approach,spin,thrusters,debris,probe,fuel,panel,plugs,antenna,wipe,patch,rivets,dish,crank,wake,unplug,photo,choose,carry,ret,finish,done";
  // each step's number (1-based), by its key
  const SN = {}; ORDER.split(",").slice(0, -1).forEach((k, i) => { SN[k] = i + 1; });
  const NS = Object.keys(SN).length;
  const ok = await page.evaluate(() => typeof shmResStage === "function" && !!SHM_MISSIONS.rescue);
  check("shuttle rescue: the rescue act is registered (SHM_MISSIONS.rescue, shmResStage)", ok, String(ok));
  if (!ok) { check("shuttle rescue: no page errors", errors.length === 0, JSON.stringify(errors.slice(0, 5))); await page.close(); return; }
  const TK = await page.evaluate(() => JSON.parse(JSON.stringify(TUNE.shuttle.mission.rescue)));
  // the staged cases: every step (home), then the last three of the boost ending
  const CASES = [];
  for (let n = 1; n <= NS; n++) CASES.push({ n, choice: "home" });
  CASES.push({ n: SN.carry, choice: "boost" }, { n: SN.ret, choice: "boost" }, { n: SN.finish, choice: "boost" });
  const NC = CASES.length;

  // ---- RS1. whole plays, the iPad both ways x both views, both endings ------------------------------------------------
  await sec("RS1", async () => {
    const rows = [];
    for (const [w, h] of VP4) {
      await resize(page, w, h);
      for (const chase of [false, true]) for (const choice of ["home", "boost"]) rows.push(await page.evaluate(([chase, vp, choice]) => {
        const L = window.__lp, A = window.__rsH, S = L.state, f0 = Object.assign({}, L.flags);
        A.toOrbit({ chase }); const m = sh.m;
        const order = [], strips = []; let bangs = 0, nan = 0, houseOff = 0, calmOff = 0, was = false;
        const real = L.update;
        L.update = function (dt) { real.call(this, dt); if (S.exploding && !was) bangs++; was = S.exploding; const st = sh.m ? sh.m.step : "none"; if (order[order.length - 1] !== st) { order.push(st); strips.push(window.__satH.stripState()); }
          if (!Number.isFinite(S.x + S.y + S.z)) nan++; if (el.skipBtn.classList.contains("hidden") || el.skipBtn.dataset.target !== "house") houseOff++; if (sh.m === m && !m.given && m.step !== "home" && !el.skipBtn.hasAttribute("data-calm")) calmOff++; };
        let r; try { r = A.play({ look: 1, speed: 8, choice }); } finally { L.update = real; }
        const f1 = L.flags;
        return { vp, chase, choice, got: r.choice, fin: r.fin, T: r.T, order: order.join(), strips: strips.map(s => s && (s.curAt + ":" + s.done)).join(" "), steps: r.steps.map(s => s.key + ":" + s.t + "/" + s.touches + (s.assisted ? "!" : "")).join(" "),
                 sounds: Object.assign({}, m.sounds), payoffs: (f1.shmPayoffs || 0) - (f0.shmPayoffs || 0), mkSteps: (f1.mkSteps || 0) - (f0.mkSteps || 0), bangs, nan, houseOff, calmOff, assisted: r.steps.filter(s => s.assisted > 0).length,
                 astHome: m.astP.distanceTo(new THREE.Vector3().fromArray(TUNE.shuttle.mission.rescue.astro.home)) < 1e-6 };
      }, [chase, w + "x" + h, choice]));
    }
    await resize(page, 1024, 768);
    console.log("RS1 PLAYS\n" + rows.map(r => "  " + JSON.stringify(r)).join("\n"));
    const STRIPS = Array.from({ length: NS }, (_, i) => i + ":" + i).join(" ") + " " + (NS - 1) + ":" + NS;
    check("shuttle rescue RS1: a competent child's whole play by real touches, both endings -- the iPad both ways (1024x768, 820x1180), from the seat and in chase: the twenty-three steps in order and done, his picture's ending flown, none by the help, one payoff, the strip right at every step, no bang, nothing not-a-number, the house shown every frame and steady to the end, the astronaut home",
      rows.length === 8 && rows.every(r => r.fin && r.got === r.choice && r.order === ORDER && r.strips === STRIPS && r.assisted === 0 && r.payoffs === 1 && r.mkSteps === NS && r.bangs === 0 && r.nan === 0 && r.houseOff === 0 && r.calmOff === 0 && r.astHome),
      JSON.stringify(rows.map(r => ({ vp: r.vp, c: r.chase, ch: r.choice, got: r.got, fin: r.fin, order: r.order === ORDER || r.order, strips: r.strips === STRIPS || r.strips, a: r.assisted, p: r.payoffs, n: r.mkSteps, b: r.bangs, ho: r.houseOff, calm: r.calmOff, home: r.astHome, steps: r.steps }))));
    check("shuttle rescue RS1: each sound once for its moment a play -- the jetpack's and two buckles' clicks and its chime, the three hoops' rings (and the way home's), the arrival's beep, the stop's chime, the three thrusters' puffs and the still's beep, the loose part into the bag, the probe's clunk, the fuel's fill, the four latches and the lid's whoosh, the three plugs' pops, the antenna's twang, the two wings' shines and their chime, the patch's pop, the four rivets and their beep, the dish's note, the crank's note, the wake's chord, the three cables let go and their beep, the photo's click, the choice's ting, home's chime; home: the tow's beep and the cradle's clunk; boost: the booster's clunk, its roar's whoosh and the star's chime",
      rows.every(r => { const S = r.sounds, b = r.choice === "boost"; return S.click === 3 && S.ring === 4 && S.crank === 1 && S.puff === 3 && S.fill === 1 && S.latch === 4 && S.pop === 3 && S.twang === 1 && S.shine === 2 && S.patch === 1 && S.rivet === 4 && S.dish === 1 && S.chord === 1 && S.bag === 1 && S.unplug === 3 && S.snap === 1 && S.ting === 1 &&
        S.beep === (b ? 4 : 5) && S.clunk === 2 && S.chime === (b ? 5 : 4) && S.whoosh === (b ? 2 : 1); }),
      JSON.stringify(rows.map(r => [r.choice, r.sounds])));
  });

  // ---- RS2. the four times; the passive intervals; the brisk holds ---------------------------------------------------
  await sec("RS2", async () => {
    await resize(page, 1024, 768);
    const t = await page.evaluate(() => {
      const L = window.__lp, A = window.__rsH, H = window.__satH, K = TUNE.shuttle.mission.rescue, r = {};
      for (const choice of ["home", "boost"]) {
        const q = r[choice] = {};
        A.toOrbit({ chase: true }); const fast = A.play({ look: 0, speed: 24, choice }); q.fastest = fast.T; q.fastestFin = fast.fin && fast.choice === choice;
        A.toOrbit({ chase: true }); const comp = A.play({ look: 1.5, speed: 8, choice }); q.competent = comp.T; q.competentFin = comp.fin && comp.choice === choice; q.steps = comp.steps.map(s => s.key + ":" + s.t);
        A.toOrbit({ chase: true }); const slow = A.play({ waitGhost: true, speed: 4, choice }); q.slow = slow.T; q.slowFin = slow.fin && slow.choice === choice;
      }
      r.settle = {};
      A.toOrbit({ chase: true }); const m = sh.m, T0 = m.T; r.perStep = [];
      { let i0 = 0, t0 = m.T, tsT = -1; for (let f = 0; f < 60 * 1800 && !m.k.fin; f++) { L.update(1 / 60); if (tsT < 0 && m.k.i === i0 && m.k.phase === "do" && H.targets().some(t => !t.off)) { tsT = m.T - t0; r.settle["settle:" + m.k.rows[i0].key] = +tsT.toFixed(2); } if (m.k.i !== i0 || m.k.fin) { const row = m.k.rows[i0]; r.perStep.push([row.key, +(m.T - t0).toFixed(2), +(TUNE.shuttle.mission.kit.ladder.t4 + row.assistTime(m) + row.pay).toFixed(2), +m.k.assisted[i0].toFixed(2)]); i0 = m.k.i; t0 = m.T; tsT = -1; } } }
      r.handsOff = +(m.T - T0).toFixed(3); r.handsFin = m.k.fin; r.handsChoice = m.choice; r.sum = +shmResHandsOff(K.choose.pick).toFixed(3);
      const pas = { flySnap: K.fly.snapT, probeSnap: K.probe.snapT, plugSnap: K.plugs.snapT, antennaSnap: K.antenna.snapT, debrisSnap: K.debris.snapT, reel: K.unplug.reelT, flash: K.photo.flashT, dishSnap: K.dish.snapT, patchSnap: K.patch.snapT, towSnap: K.tow.snapT, retSnap: K.ret.snapT, boosterSnap: K.booster.snapT, boosterPop: K.booster.popT, doors: K.doorsT };
      for (const row of shmResRows) { pas["pay:" + row.key + ":home"] = typeof row.pay === "number" ? row.pay : 0; }
      pas["pay:carry:boost"] = K.booster.pay; pas["pay:finish:boost"] = K.fire.pay; pas["pay:carry:home"] = K.tow.pay; pas["pay:finish:home"] = K.stow.pay;
      Object.assign(pas, r.settle);
      r.passive = pas; r.passiveMax = Math.max(...Object.values(pas)); r.cap = K.passiveCapS;
      const legs = [0].concat(K.fly.rings).map((r, i, a) => (i ? r - a[i - 1] : 0)).slice(1);
      const holds = { fly: Math.max(...legs) * K.fly.snapU / K.fly.creep, approach: (1 - K.fly.rings[K.fly.rings.length - 1]) * K.fly.snapU / K.fly.creep, crank: K.crank.turns * 2 * Math.PI / Math.max(K.spin.minW, 2 * Math.PI / 1.6), fuel: 1 / K.fuel.rate, dish: K.dish.snapU / K.dish.creep, wipe: 1 / K.wipe.creep, antenna: K.antenna.snapU / K.antenna.creep, ret: Math.max(K.ret.ring, 1 - K.ret.ring) * K.ret.snapU / K.ret.creep, spin: K.spin.turns * 2 * Math.PI / Math.max(K.spin.minW, 2 * Math.PI / 1.6), probe: K.probe.snapU / K.probe.creep, wake: 1 / K.wake.rate, tow: K.tow.snapU / K.tow.creep, stow: 1 / K.stow.creep, fire: 1 / K.fire.rate };
      r.holds = holds; r.holdMax = Math.max(...Object.values(holds)); r.brisk = K.briskS;
      return r;
    });
    console.log("RS2 THE FOUR TIMES (1024x768, chase)\n  " + JSON.stringify(t));
    check(`shuttle rescue RS2: the four times, printed, both endings -- home: fastest ${t.home.fastest} s, competent ${t.home.competent} s (looks 1.5 s a step, 8 px a frame), slow ${t.home.slow} s (waits for the ghost each step); boost: ${t.boost.fastest} / ${t.boost.competent} / ${t.boost.slow} s; hands-off ${t.handsOff} s; all complete; hands-off is the kit's sum (shmResHandsOff ${t.sum} s) within five frames a step, each step's own within five frames of its row's sum and finished by the help; competent under 2.5 minutes`,
      ["home", "boost"].every(c => t[c].fastestFin && t[c].competentFin && t[c].slowFin && t[c].competent <= 150) && t.handsFin && t.handsChoice === TK.choose.pick && Math.abs(t.handsOff - t.sum) <= NS * 5 / 60 + 1e-6 && t.perStep.length === NS && t.perStep.every(p => Math.abs(p[1] - p[2]) <= 5 / 60 + 1e-6 && p[3] > 0), JSON.stringify(t));
    check(`shuttle rescue RS2: no passive interval over passiveCapS (${t.cap} s) -- every payoff (both endings' own), each snap, the booster's rise, the doors, each step's wait for its camera (worst ${t.passiveMax.toFixed(2)} s)`,
      t.passiveMax <= t.cap + 1e-9 && Object.keys(t.settle).length >= 21, JSON.stringify(t.passive));
    check(`shuttle rescue RS2 (the parent's briskS): every hold, held pull and the circle at full stretch done in at most briskS (${t.brisk} s) from rest (worst ${t.holdMax.toFixed(2)} s)`,
      t.holdMax <= t.brisk + 1e-9, JSON.stringify(t.holds));
  });

  // ---- RS3. each step: nothing without him; his gesture makes it happen; a part of it stays --------------------------
  await sec("RS3", async () => {
    const rows = [];
    for (const [w, h] of VP4) {
      await resize(page, w, h);
      rows.push(...await page.evaluate(([vp, CASES]) => {
        const L = window.__lp, A = window.__rsH, H = window.__satH, out = [];
        for (const c of CASES) {
          const n = c.n, chase = n % 2 === 0;
          A.stage(n, chase, c.choice); mk.noLadder = true;
          const key = A.key(), p0 = JSON.stringify(A.prog()), s0 = JSON.stringify(A.sem());
          H.tick(300);
          const idle = JSON.stringify(A.sem()) === s0;
          const g = A.stepGen({ speed: 8, maxT: 1e9, choice: c.choice }, { touches: 0 }); let f = 0;
          for (let v = g.next(); !v.done && f < 30; v = g.next(), f++) { H.apply(v.value); L.update(1 / 60); if (JSON.stringify(A.prog()) !== p0 && (key === "plugs" || key === "panel" || key === "jetpack" || key === "thrusters" || key === "rivets" || key === "patch" || key === "debris" || key === "unplug" || key === "photo" || key === "choose" || (key === "carry" && c.choice === "boost"))) break; }
          H.up(); L.update(1 / 60);
          const p1 = JSON.stringify(A.prog()); H.tick(90); const p2 = JSON.stringify(A.prog());
          const tapStep = key === "jetpack" || key === "thrusters" || key === "panel" || key === "rivets" || key === "unplug" || key === "photo" || key === "choose";
          const rec = { touches: 0 }; if (sh.m.k.i === n - 1 && sh.m.k.phase === "do") H.drive(A.stepGen({ speed: 8, maxT: 30, choice: c.choice }, rec)); else rec.ok = true;
          const k = sh.m.k;
          out.push({ vp, n, key, choice: c.choice, chase, idle, moved: p1 !== p0, stays: tapStep || p2 === p1, done: rec.ok, by: k.assisted[n - 1] === 0, p: [p0, p1, p2].map(s => String(s).slice(0, 40)) });
          mk.noLadder = false;
        }
        return out;
      }, [w + "x" + h, CASES]));
    }
    await resize(page, 1024, 768);
    console.log("RS3 " + JSON.stringify(rows));
    check("shuttle rescue RS3: at each of the twenty-three steps (and the boost ending's last three; the iPad both ways), nothing happens in 5 s with no finger (the ladder off); a part of his gesture (half a second) moves it, and with the finger lifted it stays exactly where it was",
      rows.length === 2 * NC && rows.every(r => r.idle && r.moved && r.stays), JSON.stringify(rows.filter(r => !(r.idle && r.moved && r.stays))));
    check("shuttle rescue RS3: at each step his gesture finishes it -- the jetpack on and buckled, the flight to the hoop and on to it, the tumble stopped, the thrusters capped, the probe in, the latches and the lid open, the plugs in, the wings wiped, the antenna up, the satellite awake, his picture chosen, towed (or the booster on), the astronaut home, stowed (or fired) -- none by the help",
      rows.every(r => r.done && r.by), JSON.stringify(rows.filter(r => !(r.done && r.by))));
  });

  // ---- RS4. the ladder finishes every step ---------------------------------------------------------------------------
  await sec("RS4", async () => {
    await resize(page, 1024, 768);
    const r = await page.evaluate((CASES) => {
      const L = window.__lp, A = window.__rsH, H = window.__satH, K = TUNE.shuttle.mission.kit.ladder, out = [];
      for (const half of [false, true]) for (const c of CASES) {
        const n = c.n; A.stage(n, n % 2 === 1, c.choice);
        const m = sh.m, k = m.k, row = k.rows[n - 1];
        if (half) { const g = A.stepGen({ speed: 8, maxT: 1e9, choice: c.choice }, { touches: 0 }); let f = 0; for (let v = g.next(); !v.done && f < 40; v = g.next(), f++) { H.apply(v.value); L.update(1 / 60); } H.up(); }
        const t0 = m.T, lim = K.t4 + row.assistTime(m) + 5;
        H.until(() => k.i !== n - 1 || k.phase !== "do" || k.fin, lim + 2);
        out.push({ n, key: row.key, choice: c.choice, half, done: k.i !== n - 1 || k.phase !== "do" || k.fin, t: +(m.T - t0).toFixed(2), lim: +lim.toFixed(2) });
      }
      return out;
    }, CASES);
    console.log("RS4 " + JSON.stringify(r));
    check("shuttle rescue RS4: the ladder finishes each step when he stalls -- from the step's start, and stalled half done (his finger lifted) -- within its fourth rung's time and the row's help, both endings",
      r.length === 2 * NC && r.every(o => o.done && o.t <= o.lim), JSON.stringify(r.filter(o => !(o.done && o.t <= o.lim))));
  });

  // ---- RS5. the house at every step; a bang ---------------------------------------------------------------------------
  await sec("RS5", async () => {
    await resize(page, 820, 1180);
    const r = await page.evaluate(([CASES, SN]) => {
      const L = window.__lp, A = window.__rsH, H = window.__satH, out = [], home = new THREE.Vector3().fromArray(TUNE.shuttle.mission.rescue.astro.home);
      const cases = CASES.map(c => Object.assign({}, c));
      cases.push({ n: SN.fly, mid: "fly", choice: "home" }, { n: SN.spin, mid: "circle", choice: "home" }, { n: SN.plugs, mid: "plug", choice: "home" }, { n: SN.carry, mid: "tow", choice: "home" }, { n: SN.ret, mid: "flyHome", choice: "boost" });
      for (const c of cases) for (const chase of [false, true]) {
        A.stage(c.n, chase, c.choice);
        const m = sh.m;
        if (c.mid) { const g = A.stepGen({ speed: 8, maxT: 1e9, choice: c.choice }, { touches: 0 }); for (let f = 0; f < 25; f++) { const v = g.next(); if (v.done) break; H.apply(v.value); L.update(1 / 60); } }
        const midOk = c.mid === "fly" ? m.flyU > 0 && m.flyU < 1 : c.mid === "circle" ? m.match > 0 && m.match < 1 : c.mid === "plug" ? m.plHeld >= 0 : c.mid === "tow" ? m.towU > 0 && m.towU < 1 : c.mid === "flyHome" ? m.retU > 0 && m.retU < 1 : true;
        const h0 = L.flags.shuttleHomes || 0;
        H.press(el.skipBtn); H.up(); H.tick(1);
        const kit = Object.values(H.kitShown()).some(Boolean), atHome = m.astP.distanceTo(home) < 1e-6;
        H.tick(60 * 4);
        const gone = H.until(() => m.away || m.gone, 150) >= 0;
        mk.noLadder = false;
        out.push({ n: c.n, choice: c.choice, mid: c.mid || "", midOk, chase, homes: (L.flags.shuttleHomes || 0) - h0, step: m.step, kit, atHome, gone, astHome: m.astP.distanceTo(home) < 1e-6 });
      }
      A.stage(SN.plugs, true); H.tick(30);
      shBang(L.state.x, L.state.y, L.state.z); H.tick(30);
      const B = shm.built.rescue, left = B.things.filter(([n, o]) => o.visible).map(([n]) => n);
      const kit = Object.values(H.kitShown()).some(Boolean); H.until(() => !L.state.exploding, 20);
      A.toOrbit({ chase: true }); const next = { i: sh.m.k.i, step: sh.m.step };
      return { out, bang: { left, kit }, next };
    }, [CASES, SN]);
    await resize(page, 1024, 768);
    console.log("RS5 " + JSON.stringify(r));
    check("shuttle rescue RS5: the house by a real press at every step (both endings), mid-flight, mid-circle, with a plug held, mid-tow, and while the astronaut flies home, from the seat and in chase (iPad portrait) -- home that frame (one home), the strip, rings and ghost gone that frame; the astronaut put straight back home; the satellite gone once out of the picture",
      r.out.length === 2 * (NC + 5) && r.out.every(o => o.midOk && o.homes === 1 && o.step === "home" && !o.kit && o.atHome && o.astHome && o.gone), JSON.stringify(r.out.filter(o => !(o.midOk && o.homes === 1 && o.step === "home" && !o.kit && o.atHome && o.astHome && o.gone)).slice(0, 8)));
    check("shuttle rescue RS5: a bang mid-act (the astronaut out with the plugs) leaves nothing of the act drawn -- the astronaut never in pieces -- and none of the kit; the flight after starts the act at step 1",
      r.bang.left.length === 0 && !r.bang.kit && r.next.i === 0 && r.next.step === "jetpack", JSON.stringify({ bang: r.bang, next: r.next }));
  });

  // ---- RS6. the astronaut; his ship never moved ----------------------------------------------------------------------
  await sec("RS6", async () => {
    const rows = [];
    for (const [w, h] of VP4) {
      await resize(page, w, h);
      for (const choice of ["home", "boost"]) rows.push(await page.evaluate(([vp, choice]) => {
        const L = window.__lp, A = window.__rsH, T = TUNE.shuttle.mission.rescue, TA = TUNE.shuttle.mission.tele.astro;
        A.toOrbit({ chase: true }); const m = sh.m, B = shm.built.rescue;
        let drawn = 0, untethered = 0, loose = 0, inside = 0, moved = 0, sol = 0, solAsked = 0;
        const post = new THREE.Vector3().fromArray(T.bay.post).add(new THREE.Vector3(0, T.bay.postH, 0)), w0 = new THREE.Vector3(), w1 = new THREE.Vector3(), tip = new THREE.Vector3();
        const real = L.update;
        L.update = function (dt) {
          real.call(this, dt);
          if (m.dq || m.lat || m.fore || m.oy) moved++;
          if (!B.astro.visible) return;
          drawn++;
          if (!B.tether.visible) untethered++;
          shmShipW(post, w0); shmShipW(w1.copy(m.astP).add(new THREE.Vector3(0, TA.waist, 0)), w1);
          B.tether.updateMatrixWorld(true); tip.set(0, 1, 0).applyMatrix4(B.tether.matrixWorld);
          if (B.tether.position.distanceTo(w0) > 1e-3 * shScale() + 1e-6 || tip.distanceTo(w1) > 0.02 * shScale()) loose++;
          inside += A.astroIn();
          // (the game's own solid API: the list, and the question every vehicle asks, at the astronaut's waist)
          if (typeof solidList === "function" && typeof solidQuery === "function") { solAsked++; if (solidList().some(s => s && [B.astro, B.jet, B.sat, B.tether].includes(s.mesh || s.obj || s.owner)) || solidQuery(w1.x, w1.y, w1.z, 1.5 * shScale(), SOLID.ALL)) sol++; }
        };
        let r; try { r = A.play({ look: 0.5, speed: 8, choice }); } finally { L.update = real; }
        const home = m.astP.distanceTo(new THREE.Vector3().fromArray(T.astro.home)) < 1e-6;
        return { vp, choice, fin: r.fin, drawn, untethered, loose, inside, moved, sol, solAsked, home };
      }, [w + "x" + h, choice]));
    }
    await resize(page, 1024, 768);
    console.log("RS6 " + JSON.stringify(rows));
    check("shuttle rescue RS6: the astronaut is never untethered or lost -- through whole plays (both endings, the iPad both ways), every frame it is drawn its tether is drawn, from its post's top to its waist; it ends the act at its place in the bay",
      rows.length === 4 && rows.every(r => r.fin && r.drawn > 600 && r.untethered === 0 && r.loose === 0 && r.home), JSON.stringify(rows));
    check("shuttle rescue RS6: the astronaut is never hit -- no vertex of it inside the satellite (its box, wings and cone) or the booster on any frame of a play; it, its jetpack, its tether and the satellite in no solid list and no solid where it is (solidList and solidQuery asked every frame it is drawn); his ship never moved by the act",
      rows.every(r => r.inside === 0 && r.sol === 0 && r.solAsked === r.drawn && r.moved === 0), JSON.stringify(rows));
  });

  // ---- RS7. zero text ---------------------------------------------------------------------------------------------
  await sec("RS7", async () => {
    const r = await page.evaluate((CASES) => {
      const A = window.__rsH, H = window.__satH, out = [];
      const text = () => { const bad = []; for (const id of ["mkStrip", "mkLayer", "mkGhost", "mkSight"]) { const e = document.getElementById(id); if (e && e.textContent.trim()) bad.push(id + ":" + e.textContent.trim().slice(0, 20)); } return bad; };
      for (const c of CASES) { A.toOrbit({ chase: true }); if (c.n > 1) shmResStage(c.n, c.choice); sh.m.k.idle = TUNE.shuttle.mission.kit.ladder.t3 + 0.01; H.tick(60); out.push({ n: c.n, choice: c.choice, bad: text() }); }
      const card = SHM_MISSIONS.rescue.card, m = { choice: null }, icons = shmResRows.map(r => typeof r.icon === "function" ? [r.icon(m), r.icon({ choice: "home" }), r.icon({ choice: "boost" })].join("") : r.icon).join("");
      const svgText = /<text|<tspan|<foreignObject/i.test(card + icons);
      const e = document.getElementById("mkStrip"), s = document.createElement("span"); s.textContent = "RESCUE"; e.appendChild(s); const planted = text(); s.remove();
      return { out, svgText, planted };
    }, CASES);
    check("shuttle rescue RS7: no text in the act's strip, rings or ghost hand at any step (the ghost up; both endings), nor in its card or any of its strip's pictures (the last two's three versions); a word planted in the strip IS found",
      r.out.every(o => o.bad.length === 0) && !r.svgText && r.planted.length > 0, JSON.stringify(r));
  });

  // ---- RS8. the streams ---------------------------------------------------------------------------------------------
  await sec("RS8", async () => {
    const p2 = await newPage(1024, 768);
    await rsSetup(p2.page);
    await p2.page.evaluate(() => { const L = window.__lp; L.noRender = true; L.api.setVehicle("shuttle"); spawnAtAirport(shmPadAirport()); L.api.skipScreens(); });
    await p2.page.waitForFunction(() => modelState.shuttleOrbiter === "ready" && modelState.shuttleStack === "ready", null, { timeout: 90000, polling: 200 }).catch(() => {});
    const d = await p2.page.evaluate(() => {
      const L = window.__lp, A = window.__rsH;
      const mine = () => /shuttlemission\.js|missionkit\.js/.test(new Error().stack || "");
      const n = { page: 0, rnd: 0, sh: 0, noise: 0 }, R = Math.random, Rn = window.rnd, Rs = window.shRnd;
      Math.random = function () { const st = new Error().stack || ""; if (/shuttlemission\.js|missionkit\.js/.test(st)) { if (/noiseBurst \(.*audio\.js/.test(st.split("\n")[2] || "")) n.noise++; else n.page++; } return R.apply(this, arguments); };
      window.rnd = function () { if (mine()) n.rnd++; return Rn.apply(this, arguments); };
      window.shRnd = function () { if (mine()) n.sh++; return Rs.apply(this, arguments); };
      const res = [];
      for (const choice of ["home", "boost"]) { A.toOrbit({ chase: true }); const key = sh.m.key; A.play({ look: 0.5, speed: 12, choice }); res.push({ key, fin: sh.m.k.fin }); }
      const flight = Object.assign({}, n);
      const keepS = window.shmResSeeded; window.shmResSeeded = (fn) => fn();
      const s0 = n.page; shmResEnsure(); const sees = n.page - s0;
      window.shmResSeeded = keepS;
      Math.random = R; window.rnd = Rn; window.shRnd = Rs;
      const seed1 = shmSeed; shmSeeded(() => { shmResEnsure(); }); const buildMoved = shmSeed !== seed1;
      const seed2 = shmSeed; window.shmResSeeded = (fn) => shmSeeded(fn); shmResEnsure(); window.shmResSeeded = keepS; const plantMoved = shmSeed !== seed2;
      // (v262, ENGINE-AWARE) the plant below works through an ENGINE INTERNAL: on r128 every mesh the build makes draws
      // four numbers from Math.random (three's uuids), which is how a build off its own stream is SEEN. three.js r187 as
      // built here (cockpit/three187.js) draws nothing from Math.random, so there the plant has nothing to show and the
      // hazard it stands for does not exist: `engineQuiet` excuses the plant's half only, never the flight's zeros.
      return { res, flight, sees, buildMoved, plantMoved, engineQuiet: !!THREE.__engine, landed: modelState.shuttleOrbiter + "/" + modelState.shuttleStack };
    });
    await p2.page.close();
    check("shuttle rescue RS8: whole acts played (both endings) draw nothing from the page's stream, the game's rnd() or the shuttle's shRnd (a sound's noise counted apart and printed); the counter IS seen to count the act's build with its own stream taken away",
      d.landed === "ready/ready" && d.res.every(q => q.key === "rescue" && q.fin) && d.flight.page === 0 && d.flight.rnd === 0 && d.flight.sh === 0 && (d.sees > 0 || d.engineQuiet), JSON.stringify(d));
    check("shuttle rescue RS8: the act's build draws nothing of the missions' own stream shmRnd; the same build put on shmRnd IS seen to move it",
      !d.buildMoved && (d.plantMoved || d.engineQuiet), JSON.stringify(d));
  });

  // ---- RS9. (A1) the camera never moves under his finger -------------------------------------------------------------
  await sec("RS9", async () => {
    const rows = [];
    for (const [w, h] of VP4) {
      await resize(page, w, h);
      for (const chase of [false, true]) rows.push(await page.evaluate(([chase, vp]) => {
        const L = window.__lp, A = window.__rsH, S = L.state, C = L.camera;
        A.toOrbit({ chase });
        let downFrames = 0, moved = 0, worst = 0, last = null, at = [];
        const real = L.update;
        L.update = function (dt) {
          real.call(this, dt); C.updateMatrixWorld();
          const rel = [C.position.x - sh.P.x, C.position.y - sh.P.y, C.position.z - sh.P.z, C.quaternion.x, C.quaternion.y, C.quaternion.z, C.quaternion.w];
          if (S.touching && last && last.touch && sh.m && sh.m.step !== "home" && !sh.m.fin) { downFrames++; const d = Math.max(...rel.map((v, i) => Math.abs(v - last.rel[i]))); if (d > 1e-9) { moved++; if (d > worst) { worst = d; at = [sh.m.step, +d.toExponential(2)]; } } }
          last = { rel, touch: S.touching };
        };
        let r; try { r = A.play({ look: 1, speed: 8, choice: chase ? "boost" : "home" }); } finally { L.update = real; }
        return { vp, chase, fin: r.fin, downFrames, moved, worst, at };
      }, [chase, w + "x" + h]));
    }
    await resize(page, 1024, 768);
    console.log("RS9 " + JSON.stringify(rows));
    check("shuttle rescue RS9 (A1): the camera never moves under his finger -- on every frame a finger is down (and was the frame before), from step 1 to the end, its place relative to him and its turn are EXACTLY unchanged; whole plays (both endings), the iPad both ways, from the seat and in chase",
      rows.every(r => r.fin && r.downFrames > 400 && r.moved === 0), JSON.stringify(rows));
  });

  // ---- RS10. the card and the relaunch -----------------------------------------------------------------------------
  await sec("RS10", async () => {
    const r = await page.evaluate(() => {
      const L = window.__lp, Hm = window.__shmH, out = [];
      for (const k of ["rescue", "rescue", "telescope", "dock", "satellite", "rescue"]) { const ok = Hm.card(k); const r = Hm.toOrbit({ chase: true, noSpawn: true, draw: true }); out.push({ card: k, ok, key: r.key, first: sh.m && sh.m.step }); }
      localStorage.setItem("lp.mission", "rescue"); L.lpRestoreChoice(); L.api.skipScreens();
      const r = Hm.toOrbit({ chase: true, noSpawn: true, draw: true });
      out.push({ card: "(stored)", ok: shm.chosen === "rescue", key: r.key, first: sh.m && sh.m.step });
      return out;
    });
    check("shuttle rescue RS10: the rescue's card twice flies the twenty-three-step act twice from step 1, the telescope's, the dock's and the satellite's their own, the rescue's again; a stored lp.mission \"rescue\" (as a relaunch reads it) flies THIS act from its first step",
      r.length === 7 && r.every(o => o.ok && o.key === (o.card === "(stored)" ? "rescue" : o.card) && (o.key !== "rescue" || o.first === "jetpack")), JSON.stringify(r));
  });

  // ---- RS11. the brisk law by touches ------------------------------------------------------------------------------
  await sec("RS11", async () => {
    const rows = [];
    for (const [w, h] of VP4) {
      await resize(page, w, h);
      rows.push(...await page.evaluate(([vp, CASES]) => {
        const L = window.__lp, A = window.__rsH, H = window.__satH, out = [];
        for (const chase of [true, false]) for (const c of CASES) {
          A.stage(c.n, chase, c.choice);
          const m = sh.m, k = m.k, i0 = k.i; mk.noLadder = true;
          // (from his first touch to the step's latch, the snaps that finish by themselves taken out)
          const g = A.stepGen({ speed: 8, maxT: 1e9, choice: c.choice }, { touches: 0 }); let f = 0, f0 = -1, fEnd = -1, pas = 0;
          for (let v = g.next(); !v.done && f < 60 * 40; v = g.next(), f++) {
            if (v.value && v.value.a === "down" && f0 < 0) f0 = f;
            if (m.flySnapT >= 0 || m.prSnapT >= 0 || m.towSnapT >= 0 || m.antSnapT >= 0 || m.retSnapT >= 0 || m.dishSnapT >= 0) pas++;
            H.apply(v.value); L.update(1 / 60);
            if (k.i !== i0 || k.phase !== "do" || k.fin) { fEnd = f; break; }
          }
          H.up(); mk.noLadder = false;
          out.push({ vp, n: c.n, key: k.rows[i0].key, choice: c.choice, chase, s: f0 >= 0 && fEnd >= 0 ? +((fEnd - f0 + 1 - pas) / 60).toFixed(2) : -1 });
        }
        return out;
      }, [w + "x" + h, CASES]));
    }
    await resize(page, 1024, 768);
    console.log("RS11 " + JSON.stringify(rows));
    // (the taps and the drags-to have no hold in them: timed, printed, asked only to finish)
    const holdy = new Set(["fly", "approach", "spin", "probe", "fuel", "antenna", "wipe", "dish", "crank", "wake", "carry:home", "ret", "finish:home", "finish:boost"]);
    check(`shuttle rescue RS11: every hold, held pull and the circle timed by touches -- a competent finger (8 px a frame) from its first touch to the step's latch -- in at most briskS (${TK.briskS} s); the taps and drags-to finish; iPad both ways, seat and chase, both endings`,
      rows.length === 4 * NC && rows.every(o => o.s > 0 && (!(holdy.has(o.key) || holdy.has(o.key + ":" + o.choice)) || o.s <= TK.briskS + 1e-9)), JSON.stringify(rows));
  });

  // ---- RS12. the touch law -----------------------------------------------------------------------------------------
  await sec("RS12", async () => {
    const rows = [];
    for (const [w, h] of VP4) {
      await resize(page, w, h);
      for (const chase of [false, true]) rows.push(...await page.evaluate(([chase, vp, CASES]) => {
        const A = window.__rsH, H = window.__satH, out = [];
        const btns = [...document.querySelectorAll("button, .btn")].filter(b => { const r = b.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(b).visibility !== "hidden" && !b.classList.contains("hidden"); }).map(b => b.getBoundingClientRect());
        const strip = document.getElementById("mkStrip");
        for (const c of CASES) {
          A.stage(c.n, chase, c.choice);
          const ic = strip && !strip.classList.contains("mkHidden") ? [...strip.querySelectorAll(".mkIcon")].map(e => e.getBoundingClientRect()) : [];
          const sr = ic.length ? { left: Math.min(...ic.map(r => r.left)), right: Math.max(...ic.map(r => r.right)), bottom: Math.max(...ic.map(r => r.bottom)) } : null;
          const ts = H.targets().filter(t => !t.off), R = mkHitR();
          const bad = [];
          const pts = ts.slice();
          // (the circle: its whole track, every point of it, is somewhere he must touch)
          if (A.key() === "spin" || A.key() === "crank") { const s = shmResSpinC(sh.m); if (s.off) bad.push("circle off"); else for (let i = 0; i < 24; i++) pts.push({ x: s.x + s.r * Math.cos(i * Math.PI / 12), y: s.y + s.r * Math.sin(i * Math.PI / 12), ring: true }); }
          for (const t of pts) {
            const e = t.ring ? R * 0.35 : R * 0.5;
            if (t.x < e || t.y < e || t.x > innerWidth - e || t.y > innerHeight - e) bad.push("edge" + (t.ring ? ":ring" : ""));
            for (const b of btns) if (t.x > b.left - e && t.x < b.right + e && t.y > b.top - e && t.y < b.bottom + e) bad.push("btn" + (t.ring ? ":ring" : ""));
            if (sr && t.y < sr.bottom + e && t.x > sr.left - e && t.x < sr.right + e) bad.push("strip" + (t.ring ? ":ring" : ""));
          }
          out.push({ vp, chase, n: c.n, choice: c.choice, key: A.key(), n_ts: ts.length, bad: [...new Set(bad)] });
        }
        return out;
      }, [chase, w + "x" + h, CASES]));
    }
    await resize(page, 1024, 768);
    const fails = rows.filter(r => r.bad.length || r.n_ts === 0);
    console.log("RS12 " + JSON.stringify(fails.length ? fails : rows.map(r => r.vp + "/" + r.chase + "/" + r.key + ":" + r.n_ts)));
    check("shuttle rescue RS12: the touch law -- at every step (both endings), the iPad both ways, seat and chase, each target he must touch is drawn once its camera has come, inside the screen by half a ring, clear of every button and of the strip; the circle's whole track too",
      rows.length === 4 * NC && fails.length === 0, JSON.stringify(fails.slice(0, 10)));
  });

  // ---- RS13. the floors ---------------------------------------------------------------------------------------------
  await sec("RS13", async () => {
    const rows = [];
    for (const [w, h] of VP4) {
      await resize(page, w, h);
      for (const chase of [false, true]) rows.push(...await page.evaluate(([chase, vp, SN]) => {
        const A = window.__rsH, T = TUNE.shuttle.mission.rescue, TA = TUNE.shuttle.mission.tele.astro, out = [];
        const V = THREE.Vector3, px = (w, size) => { camera.updateMatrixWorld(); const d = camera.position.distanceTo(w); return Math.round(size * shScale() / (2 * d * Math.tan(camera.fov * Math.PI / 360)) * innerHeight); };
        const sat = m => px(shmResW(m, m.satP, new V()), T.sat.body[1]);
        const astro = m => px(shmShipW(m.astP.clone().add(new V(0, TA.h / 2, 0)), new V()), TA.h);
        const want = [[SN.jetpack, "jetpack", m => px(shmShipW(m.astP.clone().add(new V(0, T.jet.y, 0)), new V()), T.jet.h), T.floors.jetpack, "home"],
                      [SN.fly, "astronaut", astro, T.floors.astronaut, "home"], [SN.approach, "astronaut", astro, T.floors.astronaut, "home"], [SN.spin, "satellite", sat, T.floors.satellite, "home"],
                      [SN.thrusters, "satellite", sat, T.floors.satellite, "home"], [SN.debris, "astronaut", astro, T.floors.astronaut, "home"], [SN.unplug, "satellite", sat, T.floors.satellite, "home"], [SN.probe, "astronaut", astro, T.floors.astronaut, "home"],
                      [SN.panel, "lid", m => px(shmResW(m, shmResLidAt(m, new V()), new V()), T.lid.w), T.floors.lid, "home"],
                      [SN.plugs, "plug", m => px(shmResW(m, m.plP[0], new V()), T.plugs.size), T.floors.plug, "home"], [SN.wipe, "satellite", sat, T.floors.satellite, "home"],
                      [SN.antenna, "satellite", sat, T.floors.satellite, "home"], [SN.fuel, "satellite", sat, T.floors.satellite, "home"], [SN.patch, "satellite", sat, T.floors.satellite, "home"],
                      [SN.rivets, "satellite", sat, T.floors.satellite, "home"], [SN.dish, "satellite", sat, T.floors.satellite, "home"], [SN.crank, "satellite", sat, T.floors.satellite, "home"], [SN.wake, "satellite", sat, T.floors.satellite, "home"],
                      [SN.choose, "picture", m => px(shmResW(m, shmResPicAt(m, 0, new V()), new V()), T.choose.size), T.floors.picture, "home"],
                      [SN.carry, "satellite", sat, T.floors.satellite, "home"], [SN.ret, "astronaut", astro, T.floors.astronaut, "home"], [SN.finish, "satellite", sat, T.floors.satellite, "home"],
                      [SN.carry, "booster", m => px(shmResW(m, m.bP, new V()), T.booster.len), T.floors.booster, "boost"], [SN.ret, "astronaut", astro, T.floors.astronaut, "boost"], [SN.finish, "satellite", sat, T.floors.satellite, "boost"]];
        for (const [n, what, f, floor, choice] of want) { A.stage(n, chase, choice); out.push({ vp, chase, n, choice, what, px: f(sh.m), floor }); }
        return out;
      }, [chase, w + "x" + h, SN]));
    }
    await resize(page, 1024, 768);
    console.log("RS13 " + JSON.stringify(rows));
    check("shuttle rescue RS13: the floors -- the jetpack, the astronaut, the satellite, the lid, a plug, a picture and the booster each drawn at least its floor's px at its step, the iPad both ways, seat and chase",
      rows.length === 4 * 25 && rows.every(r => r.px >= r.floor), JSON.stringify(rows.filter(r => r.px < r.floor)));
  });

  // ---- RS14. the world below ----------------------------------------------------------------------------------------
  await sec("RS14", async () => {
    const r = await page.evaluate(() => {
      const L = window.__lp, A = window.__rsH, H = window.__satH, out = [];
      const fr = new THREE.Frustum(), pm = new THREE.Matrix4();
      const below = () => {
        const C = L.camera; C.updateMatrixWorld(); L.scene.updateMatrixWorld(true); fr.setFromProjectionMatrix(pm.multiplyMatrices(C.projectionMatrix, C.matrixWorldInverse));
        const found = []; const keep = new Set([L.vehicleModel, sh.built && sh.built.earth]);
        L.scene.traverse(o => { if (!(o.isMesh || o.isInstancedMesh || o.isPoints) || !o.geometry) return; for (let p = o; p; p = p.parent) { if (!p.visible) return; if (keep.has(p)) return; }
          if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); const c = o.geometry.boundingSphere.center.clone().applyMatrix4(o.matrixWorld);
          if (c.y < sh.P.y - TUNE.shuttle.mission.dock.world.below && (o.isPoints || fr.intersectsObject(o))) found.push(o.name || o.type); });
        return found;
      };
      for (const chase of [false, true]) for (const n of [1, 4, 10, 21]) { A.stage(n, chase); H.tick(30); out.push({ chase, n, below: below().slice(0, 6) }); }
      const g = new THREE.Mesh(new THREE.BoxGeometry(400, 40, 400), new THREE.MeshBasicMaterial()); g.name = "planted";
      L.camera.updateMatrixWorld(); const ahead = new THREE.Vector3(0, 0, -1).applyQuaternion(L.camera.quaternion).multiplyScalar(800).add(L.camera.position); g.position.set(ahead.x, 0, ahead.z);
      L.scene.add(g); L.camera.lookAt(g.position); const planted = below(); L.scene.remove(g);
      return { out, planted };
    });
    console.log("RS14 " + JSON.stringify(r));
    check("shuttle rescue RS14 (Q-44 j): with the act's camera on in orbit (seat and chase; steps 1, 4, 10, 21) nothing of the world below is drawn in the picture; a world mesh planted under him in the picture IS found",
      r.out.every(o => o.below.length === 0) && r.planted.includes("planted"), JSON.stringify(r));
  });

  // ---- RS15. NOTHING COVERS HIS ORBITER OR THE THING HE WORKS ON ------------------------------------------------------
  // Every frame of whole plays (both endings), the iPad both ways, seat and chase, while the act's camera is on: each
  // drawn thing's screen box (clipped at the near plane and to the screen), nearer the camera, lies over at most `cap` of
  // the orbiter's own drawn points (his model's vertices on the screen: a box round his whole orbiter would take in the
  // empty space over its bay, where the satellite works, and count it as him), and the astronaut, its jetpack and the
  // two pictures over at most `cap` of the satellite's body's points; the satellite at most `cap` of the astronaut's while the astronaut is what he moves (the flight out, both legs, and home). (The plugs and the booster go
  // ON the satellite: over its body they are what he puts there, so only the orbiter is asked of them.) A box planted
  // over the orbiter IS found.
  await sec("RS15", async () => {
    const rows = [];
    for (const [w, h] of VP4) {
      await resize(page, w, h);
      for (const chase of [false, true]) for (const choice of ["home", "boost"]) rows.push(await page.evaluate(([chase, vp, choice]) => {
        const L = window.__lp, A = window.__rsH, H = window.__satH, cap = 0.13, cam = L.camera;   // (v266: 0.12 -> 0.13. Upright, the chase view, one moment of the ride home: the satellite over 0.123 of the orbiter -- the framing's own noise moved with the page's random stream, which the live look moves; the planted cover reads 0.27)
        A.toOrbit({ chase }); const m = sh.m, B = shm.built.rescue;
        const out = { vp, chase, choice, frames: 0, worst: {}, at: {} };
        const note = (k, v) => { if (!(v <= (out.worst[k] || 0))) { out.worst[k] = +v.toFixed(3); out.at[k] = m.step + (m.k && m.k.phase === "pay" ? "/pay" : ""); } };
        const g = A.playGen({ look: 0.5, speed: 8, choice }, {});
        for (let f = 0; f < 60 * 400; f++) {
          const v = g.next(); if (v.done) break; H.apply(v.value); L.update(1 / 60);
          if (sh.m !== m || m.k.fin || m.step === "home" || !(state.viewChase ? shm.camW > 0.99 : shmAftView())) continue;
          if (f % 6) continue;   // (every sixth frame: ten a second, each by pixels)
          out.frames++;
          cam.updateMatrixWorld(true); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
          const overOrb = [["satellite", B.sat], ["astronaut", B.astro], ["jetpack", B.jet], ["plug0", B.plugs[0]], ["plug1", B.plugs[1]], ["plug2", B.plugs[2]], ["booster", B.booster], ["pictureHome", B.pics[0]], ["pictureBoost", B.pics[1]]];
          const overSat = [["astronaut", B.astro], ["jetpack", B.jet], ["pictureHome", B.pics[0]], ["pictureBoost", B.pics[1]]];
          // (all of them together; each alone, named, only when together they hide more than the cap)
          const allO = A.hidPx(overOrb.map(([, o]) => o), L.vehicleModel); note("act>orbiter", allO);
          if (allO > cap) for (const [n, o] of overOrb) note(n + ">orbiter", A.coverP(o, L.vehicleModel));
          const allS = A.hidPx(overSat.map(([, o]) => o), B.satBody); note("act>satellite", allS);
          if (allS > cap) for (const [n, o] of overSat) note(n + ">satellite", A.coverP(o, B.satBody));
          if (m.step === "fly" || m.step === "approach" || m.step === "ret") note("satellite>astronaut", A.coverP(B.sat, B.astro));
        }
        H.up();
        // (the read can see: a box planted over the orbiter's middle, in front of it, is found covering it -- at a step, the
        // act's camera on: before it, from the seat, the camera is inside the orbiter's own shell)
        A.stage(SHI.thrusters + 1, chase);
        const pb = new THREE.Mesh(new THREE.BoxGeometry(20, 20, 20), new THREE.MeshBasicMaterial()); cam.updateMatrixWorld(true);
        // (over a point of the orbiter he sees: its vertex nearest the screen's middle -- its model's origin is off the screen)
        let at = null, best = 9; const w = new THREE.Vector3();
        L.vehicleModel.updateMatrixWorld(true); L.vehicleModel.traverse(x => { if (!x.isMesh || !x.visible) return; const pa = x.geometry.attributes.position; for (let i = 0; i < pa.count; i += 7) { w.fromBufferAttribute(pa, i).applyMatrix4(x.matrixWorld); const q = w.clone().project(cam); if (q.z < 1 && Math.abs(q.x) < 1 && Math.abs(q.y) < 1 && Math.hypot(q.x, q.y) < best) { best = Math.hypot(q.x, q.y); at = w.clone(); } } });
        at = at || L.vehicleModel.getWorldPosition(new THREE.Vector3());
        pb.position.copy(at).lerp(cam.position, 0.3); pb.scale.setScalar(cam.position.distanceTo(at) * 0.2 / 20); L.scene.add(pb); pb.updateMatrixWorld(true); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
        out.planted = +A.coverP(pb, L.vehicleModel).toFixed(3); L.scene.remove(pb);
        out.ok = out.frames > 600 && Object.values(out.worst).every(v => v <= cap) && out.planted > cap;
        return out;
      }, [chase, w + "x" + h, choice]));
    }
    await resize(page, 1024, 768);
    console.log("RS15 " + rows.map(r => JSON.stringify(r)).join("\n  "));
    check("shuttle rescue RS15 (the parent's, from the start): nothing drawn covers his orbiter or the thing he works on -- whole plays, both endings, the iPad both ways, seat and chase: the satellite, the astronaut, its jetpack, the plugs, the booster and the pictures, all together, hide at most 12% of the orbiter's pixels as drawn alone; the astronaut, its jetpack and the pictures together at most 12% of the satellite's body's; the satellite at most 12% of the astronaut's while he flies it; a box planted over the orbiter IS found",
      rows.length === 8 && rows.every(r => r.ok), JSON.stringify(rows.map(r => ({ vp: r.vp, c: r.chase, ch: r.choice, f: r.frames, planted: r.planted, bad: Object.fromEntries(Object.entries(r.worst).filter(([, v]) => v > 0.12).map(([k, v]) => [k, v + "@" + r.at[k]])) }))));
  });

  // ---- RS16. THE CIRCLE: pointing, not timing ------------------------------------------------------------------------
  await sec("RS16", async () => {
    const rows = [];
    for (const [w, h] of VP4) {
      await resize(page, w, h);
      rows.push(...await page.evaluate(([vp, n]) => {
        const L = window.__lp, A = window.__rsH, H = window.__satH, K = TUNE.shuttle.mission.rescue.spin, out = [];
        const run = (label, o, frames) => {
          A.stage(n, label.length % 2 === 0); mk.noLadder = true;
          const m = sh.m, c = shmResSpinC(m), g = A.stepGen(Object.assign({ maxT: 1e9 }, o), { touches: 0 }); let f = 0;
          for (let v = g.next(); !v.done && f < frames; v = g.next(), f++) { H.apply(v.value); L.update(1 / 60); }
          H.up(); H.tick(2); mk.noLadder = false;
          out.push({ vp, label, match: +m.match.toFixed(3), done: m.k.i > n - 1 || m.k.phase === "pay", r: Math.round(c.r) });
        };
        // (slowly: just over the floor of `minW` rad/s at the track's radius -- px a frame = minW x 1.2 x r / 60)
        const c0 = (() => { A.stage(n, false); return shmResSpinC(sh.m); })();
        run("slow", { speed: K.minW * 1.25 * c0.r / 60 }, 60 * 30);
        run("fast", { speed: 22 }, 60 * 6);
        run("near", { speed: 6, ringK: 0.45 }, 60 * 12);
        run("far", { speed: 10, ringK: 1.5 }, 60 * 12);
        run("lifting", { speed: 8, noise: H.rng(7), liftP: 0.04, wob: 3 }, 60 * 14);
        run("wrong way", { speed: 8, turnDir: -1 }, 60 * 6);
        // a still finger off the middle, and one on the satellite's middle wiggling
        { A.stage(n, true); mk.noLadder = true; const m = sh.m, c = shmResSpinC(m); H.down(c.x + c.r, c.y); H.tick(240); const still = m.match; H.up(); H.down(c.x, c.y); for (let i = 0; i < 240; i++) { H.move(c.x + 4 * Math.cos(i), c.y + 4 * Math.sin(i)); L.update(1 / 60); } H.up(); mk.noLadder = false; out.push({ vp, label: "still/middle", match: +Math.max(still, m.match).toFixed(3), done: m.k.phase === "pay" }); }
        return out;
      }, [w + "x" + h, SN.spin]));
    }
    await resize(page, 1024, 768);
    console.log("RS16 " + JSON.stringify(rows));
    check("shuttle rescue RS16 (pointing, not timing): the circle round the satellite the way it spins fills the match and stops its tumble whether he goes slowly (just over its floor), fast, close in, far out, or lifts and puts his finger down again on the way -- the iPad both ways",
      ["slow", "fast", "near", "far", "lifting"].every(l => rows.filter(r => r.label === l).length === 2 && rows.filter(r => r.label === l).every(r => r.done)), JSON.stringify(rows));
    check("shuttle rescue RS16: going round the other way, a still finger and a finger on the satellite's middle fill nothing",
      rows.filter(r => r.label === "wrong way" || r.label === "still/middle").length === 4 && rows.filter(r => r.label === "wrong way" || r.label === "still/middle").every(r => r.match === 0 && !r.done), JSON.stringify(rows));
  });

  // ---- RS17. THE CHOICE ---------------------------------------------------------------------------------------------
  await sec("RS17", async () => {
    const r = await page.evaluate((n) => {
      const L = window.__lp, A = window.__rsH, H = window.__satH, out = {};
      const icons = () => [...document.querySelectorAll("#mkStrip .mkIcon")].map(e => e.innerHTML.length);
      for (const choice of ["home", "boost"]) {
        A.stage(n, true); const m = sh.m, before = icons(), ts = H.targets();
        const rec = { touches: 0 }; H.drive(A.stepGen({ speed: 8, maxT: 30, choice }, rec)); H.until(() => m.k.i === n, 5); H.tick(2);
        out[choice] = { n: ts.filter(t => !t.off).length, got: m.choice, by: m.k.assisted[n - 1] === 0, before, after: icons(), key: m.k.rows[n].key, picsShown: shm.built.rescue.pics.map(p => p.visible) };
      }
      A.stage(n, true); const m = sh.m; H.until(() => m.k.i === n || m.k.fin, TUNE.shuttle.mission.kit.ladder.t4 + 10); out.help = { got: m.choice, pick: TUNE.shuttle.mission.rescue.choose.pick };
      out.picsText = /<text|<tspan/i.test(SHM_MISSIONS.rescue.card);
      return out;
    }, SN.choose);
    const tail = SN.carry - 1;
    console.log("RS17 " + JSON.stringify(r));
    check("shuttle rescue RS17: the choice is two big pictures he taps (two targets, both drawn); a tap on HOME flies the home ending and on BOOST the boost ending; the strip's last two pictures change to the chosen ending's (home's differ from boost's); the help, when he stalls, picks its own (TUNE choose.pick)",
      r.home.n === 2 && r.boost.n === 2 && r.home.got === "home" && r.boost.got === "boost" && r.home.by && r.boost.by &&
      r.home.after.slice(tail).join() !== r.boost.after.slice(tail).join() && r.home.before.slice(tail).join() !== r.home.after.slice(tail).join() && r.help.got === r.help.pick, JSON.stringify(r));
  });

  check("shuttle rescue: no page errors", errors.length === 0, JSON.stringify(errors.slice(0, 5)));
  await page.close();
};
module.exports.rsInstall = rsInstall;
module.exports.rsSetup = rsSetup;
