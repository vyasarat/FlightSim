"use strict";
// EVERYTHING HE MUST TOUCH IS ON SCREEN AND CLEAR (v244; the parent, 2026-12-12, from his playtest on the iPad: "in some
// steps the thing to drag sits in the top right, off the edge or under the strip or the buttons; one was covered by the
// fly-home button"). ONE check that walks EVERY step of EVERY act in the mission registry (SHM_MISSIONS -- a new act, or
// the big flight's legs, are walked the moment they are registered: an act with no player here FAILS), by a competent
// child's real touches (each act's own player, the act modules' installers), on the iPad both ways (1024x768, 820x1180),
// from the seat and in chase, each ending where an act has more than one (the satellite's three, the rescue's two).
//   TR1  at every sampled frame of every step -- from its start once its camera has come (or his finger is down, if
//        that is first) and every third frame through the gesture, his finger down mid-drag too -- each point he needs:
//          a TARGET (each of the step's targets, with its own touch radius; a hold's ring; a drag-to's handle),
//          the PATH ahead (the cue's track, every 24 px of it, as wide as its chevrons),
//          the DESTINATION (a drag-to's socket, a bullseye, the sight he steers in),
//        lies inside the screen less `kit.reach.margin` px on every side, and touches no control: no button (the house,
//        the camera, the view, the speed pair, the menu ...), no picture of the strip or its band, not the dials (the
//        dash), not the cockpit's brow or pillars. The control rects are read from the DOM at the moment of sampling.
//        (v244 r2, the render review) and what is DRAWN, by its own box: every cue ring, handle, socket, bullseye and
//        chevron as the page draws it (its stroke too), and the act's own things he works with, projected whole (the
//        ring he slides the satellite into; the module he carries), from the first frame any of it is drawn.
//        (v244 r2, the law review) the EAGER plays (nightly): his finger down on each step's first target the frame it
//        is first drawn and held there -- the camera stays where it was, so a target drawn early is judged where it sits.
//        Every failure names the act, the step, the screen, the view, the sample time, the point and what it hit.
//   TR2  the plays complete (the check walked every step: none stuck, none left out)
//   TR3  PLANTED: a target moved under the house button IS found (and one put back is not)
// The FAST tier: each act on one landscape play (seat) and one portrait play (chase), the rescue's two endings one each;
// the nightly: every act, every ending, both screens, both views.
const { satSetup } = require("./shuttle_sat_checks.js");
const { fastSkip } = require("./harness_tiers.js");
const { shmInstall } = require("./shuttle_mission_checks.js");
const { daInstall } = require("./shuttle_dock_checks.js");
const { teInstall } = require("./shuttle_tele_checks.js");
const { rsInstall } = require("./shuttle_rescue_checks.js");
const { jrInstall } = require("./shuttle_ride_checks.js");

// ---- in the page, once ----------------------------------------------------------------------------------------------
function trInstall() {
  if (window.__trH) return;
  const L = window.__lp, H = window.__satH;
  // each registered act's player (the act modules' own) and its endings; an act not here has none -- TR2 fails for it
  const PLAYERS = {
    satellite: { h: () => H, start: (chase) => H.toOrbit({ chase, key: "satellite" }), ends: [{ sel: 0 }, { sel: 1 }, { sel: 2 }] },
    dock: { h: () => window.__daH, start: (chase) => window.__daH.toOrbit({ chase }), ends: [{}] },
    telescope: { h: () => window.__teH, start: (chase) => window.__teH.toOrbit({ chase }), ends: [{}] },
    rescue: { h: () => window.__rsH, start: (chase) => window.__rsH.toOrbit({ chase }), ends: [{ choice: "home" }, { choice: "boost" }] },
    jetride: { h: () => window.__jrH, start: (chase) => window.__jrH.toOrbit({ chase }), ends: [{}] },
  };
  const shown = (e) => {
    if (!e) return false;
    for (let p = e; p && p.nodeType === 1; p = p.parentElement) { if (p.classList.contains("hidden") || p.classList.contains("mkHidden")) return false; const cs = getComputedStyle(p); if (cs.display === "none" || cs.visibility === "hidden" || +cs.opacity === 0) return false; }
    const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1;
  };
  const T = window.__trH = {
    PLAYERS,
    margin() { const K = TUNE.shuttle.mission.kit; return (K.reach && K.reach.margin) || 24; },
    // every control on the glass now, from the DOM: the buttons, the strip's pictures and its band, the dials, the frame
    controls() {
      const out = [], add = (name, e) => { if (!shown(e)) return; const r = e.getBoundingClientRect(); out.push({ name, x0: r.left, y0: r.top, x1: r.right, y1: r.bottom }); };
      for (const id in BUTTONS) add(id, el[id]);
      const strip = document.getElementById("mkStrip");
      if (shown(strip)) { for (const e of strip.querySelectorAll(".mkIcon")) add("strip", e); add("strip", strip.querySelector(".mkBand")); }
      add("dials", document.getElementById("dash"));
      for (const id of ["brow", "pillarL", "pillarR"]) add(id, document.getElementById(id));
      return out;
    },
    // the points he needs this frame, each { what, x, y, r } (px)
    points(m) {
      const k = m && m.k; if (!k || k.fin || k.phase !== "do" || m.step === "home") return [];
      if (m.kitWait) return T.drawnNow();   // (the act's camera still coming: the kit draws nothing of the step -- what IS drawn, judged)
      const row = k.rows[k.i], out = [], R = mkHitR(), ok = (p) => p && isFinite(p.x) && isFinite(p.y);
      const ts = row.targets ? row.targets(m) : [];
      for (const t of ts) if (t && !t.off && ok(t)) out.push({ what: "target", x: t.x, y: t.y, r: mkTR(t) });
      const c = row.cue ? row.cue(m, ts) : null;
      if (c) {
        if (c.kind === "hold" && ok(c)) out.push({ what: "target", x: c.x, y: c.y, r: Math.max(R, c.r || 0) });
        if (ok(c.handle)) out.push({ what: "target", x: c.handle.x, y: c.handle.y, r: R });
        if (ok(c.socket)) out.push({ what: "dest", x: c.socket.x, y: c.socket.y, r: R });
        if (ok(c.dest)) out.push({ what: "dest", x: c.dest.x, y: c.dest.y, r: R });
        const tr = c.track;
        if (tr) {
          const P = tr.pts && tr.pts.length > 1 ? tr.pts : [{ x: tr.x0, y: tr.y0 }, { x: tr.x1, y: tr.y1 }], rr = MK.cue.chev / 2;
          if (P.every(ok)) {
            const len = mkPathLen(P), n = Math.max(1, Math.ceil(len / 24));
            for (let i = 0; i <= n; i++) { const p = mkPathAt(P, i / n); out.push({ what: i === n ? "dest" : "path", x: p.x, y: p.y, r: rr }); }
          }
        }
      }
      if (mk.sightOn && mk.sight) out.push({ what: "sight", x: mk.sight.cx, y: mk.sight.cy, r: mk.sight.R });
      out.push(...T.drawnNow());
      for (const [what, o] of T.things(m)) { const b = T.boxOf(o); if (b) out.push({ what, box: b, x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2, r: 0 }); }
      return out;
    },
    // (v244 r2, the render review) what is DRAWN, as drawn: each cue ring, handle, socket, bullseye and chevron by its own
    // box on the page (its stroke included); with points(), the act's own things he works with, projected whole
    drawnNow() {
      const out = [];
      for (const [id, sel] of [["mkCueHold", ".edge, .base, .fill"], ["mkCueTo", ".sedge, .socket, .shedge, .shape, .handle"], ["mkCueDest", ".bull"], ["mkCueTrack", ".chev"]]) {
        const g = document.getElementById(id); if (!shown(g)) continue;
        for (const e of g.querySelectorAll(sel)) {
          if (!shown(e)) continue;
          const r = e.getBoundingClientRect(), sw = (parseFloat(getComputedStyle(e).strokeWidth) || 0) / 2;
          out.push({ what: "drawn " + id.slice(5).toLowerCase(), box: { x0: r.left - sw, y0: r.top - sw, x1: r.right + sw, y1: r.bottom + sw }, x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2, r: 0 });
        }
      }
      return out;
    },
    // anything he needs drawn now: a target, or a cue on the page
    drawnAny(m) {
      const k = m.k, row = k.rows[k.i], ts = !m.kitWait && row.targets ? row.targets(m) : [];
      if (ts.some(t => t && !t.off)) return true;
      return ["mkCueHold", "mkCueTo", "mkCueDest", "mkCueTrack", "mkCueTap"].some(id => shown(document.getElementById(id)));
    },
    // the act's own things he works with at a step, drawn in the world (not cue rings): the ring he slides the satellite
    // into, the module he carries
    things(m) {
      const B = shm.built || {}, key = m.k.rows[m.k.i].key, out = [];
      if (m.key === "satellite" && key === "back" && B.satellite && B.satellite.ring && B.satellite.ring.visible) out.push(["ring", B.satellite.ring]);
      if (m.key === "dock" && key === "module" && B.dock && B.dock.module && B.dock.module.visible) {
        out.push(["module", B.dock.module]);
      }
      return out;
    },
    // an object's box on the screen: its meshes' points (every 3rd) projected; null when any is behind the camera
    boxOf(o) {
      const v = new THREE.Vector3(), b = { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 }; let n = 0, behind = false;
      camera.updateMatrixWorld(); camera.matrixWorldInverse.copy(camera.matrixWorld).invert(); o.updateMatrixWorld(true);
      o.traverse(x => {
        if (!x.isMesh || !x.geometry || !x.geometry.attributes.position) return;
        const pa = x.geometry.attributes.position;
        for (let i = 0; i < pa.count; i += 3) {
          v.fromBufferAttribute(pa, i).applyMatrix4(x.matrixWorld).project(camera);
          if (v.z > 1) { behind = true; continue; }
          const px = (v.x + 1) / 2 * innerWidth, py = (1 - v.y) / 2 * innerHeight; n++;
          b.x0 = Math.min(b.x0, px); b.x1 = Math.max(b.x1, px); b.y0 = Math.min(b.y0, py); b.y1 = Math.max(b.y1, py);
        }
      });
      return n && !behind ? b : null;
    },
    // what is wrong with each point now: [{ what, x, y, r, hit }]
    judge(pts, ctl) {
      const W = innerWidth, Hh = innerHeight, M = T.margin(), bad = [];
      for (const p of pts) {
        const hits = [], q = p.box;
        if (q) {
          // (a drawn thing, by its box: inside the screen less the margin, overlapping no control)
          if (q.x0 < M || q.y0 < M || q.x1 > W - M || q.y1 > Hh - M) hits.push("edge");
          for (const b of ctl) if (q.x0 < b.x1 && q.x1 > b.x0 && q.y0 < b.y1 && q.y1 > b.y0) hits.push(b.name);
        } else {
          if (p.x - p.r < M || p.y - p.r < M || p.x + p.r > W - M || p.y + p.r > Hh - M) hits.push("edge");
          for (const b of ctl) { const dx = Math.max(b.x0 - p.x, 0, p.x - b.x1), dy = Math.max(b.y0 - p.y, 0, p.y - b.y1); if (dx * dx + dy * dy < p.r * p.r) hits.push(b.name); }
        }
        for (const h of new Set(hits)) bad.push({ what: p.what, x: Math.round(p.x), y: Math.round(p.y), r: q ? Math.round(Math.max(q.x1 - q.x0, q.y1 - q.y0) / 2) : Math.round(p.r), hit: h });
      }
      return bad;
    },
    // settled: the step's camera has come (its own measure where the act keeps one)
    settled(m) {
      const S = TUNE.shuttle.mission, key = m.key, C = { satellite: S.sat && S.sat.cam, dock: S.dock && S.dock.cam, telescope: S.tele && S.tele.cam, rescue: S.rescue && S.rescue.cam, jetride: S.ride && S.ride.cam }[key];
      const lim = C && isFinite(C.settle) ? C.settle : 0.5;
      // (and within 2% of its own distance: a close framing's half metre is a touch radius on the screen)
      const D = m.tP && m.tL && typeof shScale === "function" ? m.tP.distanceTo(m.tL) / shScale() : Infinity;
      return !(m.camOff > lim) && !(m.camOff > 0.02 * D);
    },
    // one whole play, sampled: `act`, `chase`, `end` (the player's options for this ending); every third frame
    play(act, chase, end, every) { const e = T.begin(act, chase, end, every); if (e) return e; T.advance(null); return T.finish(); },
    // (the play in pieces, for the renders: begun, advanced until `pred`, finished)
    begin(act, chase, end, every) {
      every = every || 3;
      const P = PLAYERS[act]; if (!P) return { act, err: "no player" };
      P.start(!!chase);
      const m = sh.m; if (!m || m.key !== act) return { act, err: "not begun: " + (m && m.key) };
      const S = L.state, vp = innerWidth + "x" + innerHeight, view = chase ? "chase" : "seat";
      const fails = new Map(), seen = new Set(), R = T.run = { act, vp, view, end, m, fails, seen, samples: 0, out: { wandered: [] }, real: L.update };
      let f = 0, stepI = -1, began = false;
      L.update = function (dt) {
        R.real.call(this, dt); f++;
        if (sh.m !== m || !m.k || m.k.fin || m.k.phase !== "do" || m.step === "home") return;
        if (m.k.i !== stepI) { stepI = m.k.i; began = false; }
        // (from the first frame anything he needs is DRAWN -- a target, or any cue: a cue drawn while the camera is still
        // coming is on the screen for him too -- else once the camera has come, or his finger is down)
        if (!began && !(T.settled(m) || S.touching || T.drawnAny(m))) return;
        const first = !began; began = true;
        if (!first && f % every !== 0) return;
        const key = m.k.rows[m.k.i].key, pts = T.points(m); R.samples++;
        seen.add(key);
        if (!pts.length) return;
        const bad = T.judge(pts, T.controls());
        for (const b of bad) {
          const how = T.wandering ? "wander" : T.eagerOn ? "eager" : "play", id = key + "|" + how + "|" + b.what + "|" + b.hit;
          const e = fails.get(id);
          if (e) { e.n++; continue; }
          fails.set(id, { act, step: m.k.i + 1, key, vp, view, end: end.sel !== undefined ? "sat" + end.sel : end.choice || "", t: +m.k.stepT[m.k.i].toFixed(2), finger: !!S.touching, how, aim: T.wandering ? T.aimI : -1, what: b.what, at: [b.x, b.y], r: b.r, hit: b.hit, n: 1 });
        }
      };
      R.gen = T.playGen(P, Object.assign({ look: 1, speed: 8 }, end), R.out);
      return null;
    },
    advance(pred, maxF) {
      const R = T.run; let n = 0;
      for (;;) {
        if (pred && pred()) return true;
        if (maxF && n++ >= maxF) return false;
        const v = R.gen.next(); if (v.done) return false;
        H.apply(v.value); L.update(1 / 60);
      }
    },
    finish() {
      const R = T.run; L.update = R.real; H.up(); T.run = null; T.wandering = false;
      return { act: R.act, vp: R.vp, view: R.view, end: R.end, fin: !!R.out.fin, steps: R.m.k.rows.length, seen: R.seen.size, samples: R.samples, wandered: R.out.wandered, fails: [...R.fails.values()] };
    },
    // the play: each step as a competent child does it (the act's own player); first, at every step where he carries a
    // thing (its cue has a handle), the thing dragged on a wander -- to each corner of the screen, onto the house, onto
    // the strip -- held there and let go: wherever he drops it, it must still be on the screen and clear
    *playGen(P, o, out) {
      const A = P.h(), m = sh.m;
      for (let s = 0; s <= m.k.rows.length && sh.m === m && !m.k.fin; s++) {
        const i0 = m.k.i;
        if (o.eager) yield* T.eager(m, i0, out);
        yield* T.wander(m, i0, out);
        const rec = { key: m.k.rows[i0].key, touches: 0 };
        if (sh.m === m && !m.k.fin && m.k.i === i0 && m.k.phase === "do") yield* A.stepGen(o, rec);
        let w = 0; while (sh.m === m && !m.k.fin && m.k.i === i0 && w++ < 1800) yield null;
        if (sh.m === m && !m.k.fin && m.k.i === i0) break;
      }
      { let w = 0; while (sh.m === m && !m.k.fin && w++ < 1800) yield null; }
      out.fin = sh.m === m && m.k.fin;
    },
    // (v244 r2, the law review) EAGER: his finger down on the step's first target the very frame it is first drawn, held
    // there `eagerF` frames (the camera never moves under his finger: wherever it was is where it stays) -- so a target
    // drawn before its camera has come is judged where it then sits
    *eager(m, i0, out) {
      const k = m.k, here = () => sh.m === m && !k.fin && k.i === i0 && k.phase === "do" && m.step !== "home";
      const first = () => { if (m.kitWait) return null; const row = k.rows[k.i], ts = row.targets ? row.targets(m) : []; for (const t of ts) if (t && !t.off && isFinite(t.x) && isFinite(t.y)) return t; return null; };
      let w = 0; while (here() && !first() && w++ < 900) yield null;
      const t = here() && first(); if (!t) return;
      out.eager = (out.eager || 0) + 1; T.eagerOn = true;
      try {
        H._F = { x: t.x, y: t.y }; yield { a: "down", x: t.x, y: t.y };
        for (let f = 0; here() && f < 45; f++) yield null;
        yield { a: "up" };
      } finally { T.eagerOn = false; }
      for (let f = 0; f < 10; f++) yield null;
    },
    *wander(m, i0, out) {
      const k = m.k, here = () => sh.m === m && !k.fin && k.i === i0 && k.phase === "do" && m.step !== "home";
      const handle = () => { const row = k.rows[k.i], ts = row.targets ? row.targets(m) : null, c = row.cue ? row.cue(m, ts) : null; return c && c.handle && isFinite(c.handle.x) ? c.handle : null; };
      let w = 0; while (here() && !(T.settled(m) && handle()) && w++ < 240) yield null;
      if (!here() || !handle()) return;
      out.wandered.push(k.rows[i0].key);
      T.wandering = true;
      try { yield* T.wanderAims(m, here, handle); } finally { T.wandering = false; }
    },
    *wanderAims(m, here, handle) {
      const W = innerWidth, Hh = innerHeight, F = (x, y) => { H._F = { x, y }; };
      const aims = [[4, 4], [W - 4, 4], [4, Hh - 4], [W - 4, Hh - 4]];
      for (const id of ["skipBtn", "camBtn", "viewBtn"]) if (el[id] && !el[id].classList.contains("hidden")) { const b = el[id].getBoundingClientRect(); aims.push([b.left + b.width / 2, b.top + b.height / 2]); }
      if (mk.stripOn && mk.strip) aims.push([(mk.strip.x0 + mk.strip.x1) / 2, (mk.strip.y0 + mk.strip.y1) / 2]);
      for (let ai = 0; ai < aims.length; ai++) {
        const [ax, ay] = aims[ai]; T.aimI = ai; T.holdF = -1;
        let n = 0; while (here() && !(T.settled(m) && handle()) && n++ < 120) yield null;
        const h = here() && handle(); if (!h) return;
        let x = h.x, y = h.y; F(x, y); yield { a: "down", x, y };
        for (let f = 0; here() && f < 240; f++) { const dx = ax - x, dy = ay - y, d = Math.hypot(dx, dy); if (d < 2) break; const st = Math.min(14, d); x += dx / d * st; y += dy / d * st; F(x, y); yield { a: "move", x, y }; }
        for (let f = 0; here() && f < 20; f++) { T.holdF = f; yield null; }
        T.holdF = -1;
        yield { a: "up" };
        for (let f = 0; f < 10; f++) yield null;
      }
    },
    // TR3: a planted target -- the current step's targets replaced by one at the middle of control `id` -- judged now
    planted(id, put) {
      const m = sh.m, k = m && m.k; if (!k || k.fin) return null;
      const row = k.rows[k.i], t0 = row.targets, c0 = row.cue, b = el[id].getBoundingClientRect();
      row.targets = () => [put ? { x: b.left + b.width / 2, y: b.top + b.height / 2 } : { x: innerWidth / 2, y: innerHeight / 2 + 40 }];
      row.cue = null; const w0 = m.kitWait; m.kitWait = false;   // (judged as drawn, whatever its camera)
      try { return T.judge(T.points(m), T.controls()); } finally { row.targets = t0; row.cue = c0; m.kitWait = w0; }
    },
  };
}

async function trSetup(page) {
  await satSetup(page);
  for (const f of [shmInstall, daInstall, teInstall, rsInstall, jrInstall, trInstall]) await page.evaluate(f);
}

module.exports = async function touchReachChecks({ newPage, check, beat }) {
  beat = beat || (() => {});
  const resize = async (page, w, h) => { await page.setViewportSize({ width: w, height: h }); await page.evaluate(() => window.dispatchEvent(new Event("resize"))); };
  const { page, errors } = await newPage(1024, 768);
  await trSetup(page);
  await page.waitForFunction(() => { window.__lp.api.setVehicle("shuttle"); return modelState.shuttleOrbiter === "ready" && modelState.shuttleStack === "ready"; }, null, { timeout: 90000, polling: 250 }).catch(() => {});
  const reg = await page.evaluate(() => ({ acts: Object.keys(SHM_MISSIONS), players: Object.keys(window.__trH.PLAYERS), ends: Object.fromEntries(Object.entries(window.__trH.PLAYERS).map(([k, v]) => [k, v.ends])) }));
  const noPlayer = reg.acts.filter(a => !reg.players.includes(a));
  // the plays: every act x every ending x both screens x both views; the FAST tier one landscape (seat) and one portrait
  // (chase) play per act -- the second ending, where there is one, on the portrait play
  const SCREENS = process.env.TR_SCREENS ? process.env.TR_SCREENS.split(",").map(v => v.split("x").map(Number)) : [[1024, 768], [820, 1180]];   // (TR_SCREENS: iterating only)
  const all = [];
  for (const act of reg.acts) if (reg.ends[act]) for (const [w, h] of SCREENS) for (const chase of [false, true]) reg.ends[act].forEach((end, ei) => all.push({ act, w, h, chase, end, ei }));
  // (v244 r2) EAGER plays: each act, his finger down on each step's first target the frame it is drawn -- landscape in
  // chase, portrait from the seat (nightly)
  for (const act of reg.acts) if (reg.ends[act]) for (const [w, h] of SCREENS) all.push({ act, w, h, chase: w > h, end: Object.assign({}, reg.ends[act][0], { eager: true }), ei: -1 });
  const fast = fastSkip("touch_reach_checks", "TR1 the other screen-and-view plays and endings (each act's landscape seat and portrait chase plays run per change)", "the same law on the same steps from the other two views; nightly all of them");
  // (TR_ONLY=act,act: those acts only -- for iterating; never set by the harness)
  const only = process.env.TR_ONLY ? process.env.TR_ONLY.split(",") : null;
  if (only) all.splice(0, all.length, ...all.filter(p => only.includes(p.act)));
  if (process.env.TR_EAGER === "only") all.splice(0, all.length, ...all.filter(p => p.ei === -1));   // (iterating only)
  const PLAYS = fast ? all.filter(p => (p.w > p.h && !p.chase && p.ei === 0) || (p.w < p.h && p.chase && p.ei === Math.min(1, reg.ends[p.act].length - 1))) : all;   // (the eager plays, ei -1: nightly)
  const rows = [];
  for (const p of PLAYS) {
    await resize(page, p.w, p.h);
    const r = await page.evaluate(([a, c, e]) => window.__trH.play(a, c, e), [p.act, p.chase, Object.assign({}, p.end, process.env.TR_LOOK ? { look: +process.env.TR_LOOK, speed: 24 } : {})]);
    rows.push(r);
    console.log("TR1 PLAY " + JSON.stringify({ act: r.act, vp: r.vp, view: r.view, end: r.end, fin: r.fin, steps: r.steps, seen: r.seen, samples: r.samples, wandered: (r.wandered || []).join(","), fails: (r.fails || []).length }));
    beat(p.act + " " + p.w + "x" + p.h + (p.chase ? " chase" : " seat"));
  }
  const fails = rows.flatMap(r => r.fails || []);
  if (fails.length) console.log("TR1 JSON " + JSON.stringify(fails));
  if (fails.length) console.log("TR1 CAUGHT\n" + fails.map(f => `  ${f.act} step ${f.step} ${f.key}${f.end ? " (" + f.end + ")" : ""} ${f.vp} ${f.view} t=${f.t}s${f.finger ? " finger down" : ""}${f.how === "wander" ? " (dragged astray)" : f.how === "eager" ? " (finger down as it first showed)" : ""}: ${f.what} at ${f.at.join(",")} r ${f.r} -> ${f.hit} (${f.n} samples)`).join("\n"));
  check("touch reach TR1: every step of every act (the registry's " + reg.acts.join(", ") + "), the iPad both ways, seat and chase, every ending -- at the step's start and all through the gesture, each target with its touch radius, the path ahead and the destination are on the screen less the margin and clear of every button, the strip's pictures, the dials and the cockpit's frame (" + rows.length + " plays)",
    noPlayer.length === 0 && rows.length > 0 && fails.length === 0, JSON.stringify({ noPlayer, caught: fails.length, first: fails.slice(0, 12) }));
  check("touch reach TR2: every play walked its whole act -- complete, every step sampled (none stuck, none left out); every registered act has a player",
    noPlayer.length === 0 && rows.every(r => !r.err && r.fin && r.seen === r.steps),
    JSON.stringify({ noPlayer, bad: rows.filter(r => r.err || !r.fin || r.seen !== r.steps).map(r => ({ act: r.act, vp: r.vp, view: r.view, end: r.end, err: r.err, fin: r.fin, seen: r.seen, steps: r.steps })) }));
  // ---- TR3. planted ----------------------------------------------------------------------------------------------------
  await resize(page, 1024, 768);
  const pl = await page.evaluate(() => {
    const H = window.__satH; H.toOrbit({ chase: false, key: "satellite" }); shmSatStage(2, 0); H.tick(90);
    const under = window.__trH.planted("skipBtn", true), clear = window.__trH.planted("skipBtn", false);
    return { under, clear, house: !el.skipBtn.classList.contains("hidden") };
  });
  check("touch reach TR3: planted -- a target moved under the house button IS caught (named skipBtn), and the same target put in the open is not",
    pl.house && pl.under && pl.under.some(b => b.hit === "skipBtn") && pl.clear && pl.clear.length === 0, JSON.stringify(pl));
  check("touch reach: no page errors", errors.length === 0, JSON.stringify(errors.slice(0, 5)));
  await page.close();
};
module.exports.trInstall = trInstall;
