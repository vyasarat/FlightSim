"use strict";
// THE MERGED DRAWS (v263, cockpit/js/perf.js) IN THE GAME'S OWN HANDS: the two things the first v263 broke, driven the
// way he meets them, each run twice -- the wins on and the wins off, the state put back between -- and compared.
//   (i)   THE DROPS. A dropped booster, stage, fairing half, shuttle booster or tank is a CLONE of a live part of his
//         rocket, and by then that part is a batch's original (the rocket stood still on its pad). Every clone made of
//         a live scene object is noted (Object3D.copy), and at every drawn frame from the drop to the end of the watch
//         each of its meshes must be on the camera's layers, never a batch's stand-in, and as often in the real draw
//         (renderer.renderBufferDirect with his camera) as with the wins off.
//   (ii)  THE HELICOPTER'S PICK (heli.js heliPick): a grid of screen points over the carrier, the demolition tower and
//         the yacht answers the same point with the wins on and off, and some of the rays land on batched originals.
//   (iii) THE MARS DRONE'S PICK (marsbase.js marsDronePick): a touch on the rover's wheel and on its mast says "the
//         rover" with the wins on as with them off, and the touch itself turns the drone home.
// Batching is settled by the game's own hook (perf_checks' settle: a whole look, stableFrames hooks, a flush).
const RENDER_EVERY = 6;   // a real draw every so many updates of a drop's watch

module.exports = async function perfGameChecks({ newPage, check, beat }) {
  beat = beat || (() => {});
  const { page, errors } = await newPage(1024, 768);
  await page.evaluate((RENDER_EVERY) => {
    const L = window.__lp, S = L.state, R = L.renderer, T = L.TUNE;
    L.noRender = true; L.api.skipScreens();
    const G = window.__pg = { made: null, drawn: null };
    const standIn = o => !!(o.layers && (o.layers.__ph || o.layers.mask === (1 << 30)));   // (the second: the first v263's hidden layer)
    G.standIn = standIn;
    G.setWins = on => { for (const w of PERF.wins) w.set(on); };
    G.settle = () => { if (!PERF.state().batch) return; PERF.flush(); for (let i = 0; i < T.perf.stableFrames + 5; i++) { L.scene.updateMatrixWorld(); L.scene.onBeforeRender(R, L.scene, L.camera); } if (L.scene.onAfterRender) L.scene.onAfterRender(R, L.scene, L.camera); PERF.flush(); };
    // every clone of a live scene object, top level only (a deep clone copies its children inside the same call)
    const copy0 = THREE.Object3D.prototype.copy; let depth = 0;
    THREE.Object3D.prototype.copy = function (src, rec) {
      depth++;
      try { return copy0.call(this, src, rec); }
      finally {
        depth--;
        if (depth === 0 && G.made && src && src.isObject3D && src.parent && !this.isCamera) {
          let from = 0; src.traverse(q => { if (standIn(q)) from++; });
          G.made.push({ c: this, from });
        }
      }
    };
    const rbd = R.renderBufferDirect;
    R.renderBufferDirect = function (cam, sc, geo, mat, obj, grp) { if (G.drawn && cam === L.camera) G.drawn.add(obj); return rbd.apply(this, arguments); };
    const shown = o => { for (let p = o; p; p = p.parent) { if (!p.visible) return false; if (p === L.scene) return true; } return false; };
    // one drop scenario, one mode: `start()` puts him on the pad, `drive(tick)` flies it
    G.run = (on, start, drive) => {
      const out = { on, clones: 0, fromBatched: 0, renders: 0, meshes: 0, drawn: 0, inView: 0, missing: 0, firstMissing: null, bad: 0, firstBad: null, updates: 0, batchedOnPad: 0, names: "", notes: {} };
      const pv = new THREE.Vector3();
      G.setWins(true); G.setWins(on);
      L.api.clearStick(); L.api.setThrottle(false);
      start(out);
      for (let i = 0; i < 60; i++) L.update(1 / 60);
      G.settle();
      if (L.vehicleModel) L.vehicleModel.traverse(q => { if (standIn(q)) out.batchedOnPad++; });
      G.made = [];
      const look = () => {
        G.drawn = new Set();
        if (typeof LOOK !== "undefined" && LOOK.isNew) lookRender(); else R.render(L.scene, L.camera);   // (v264) under ?look=new the frame is the look's: two passes and the dusk's cull (module.exports.lookNew)
        out.renders++;
        for (const m of G.made) {
          if (!shown(m.c)) continue;
          m.c.traverse(q => {
            if (!q.isMesh || !shown(q)) return;
            out.meshes++;
            // in his picture: its middle inside the camera's box (such a mesh cannot be culled: it must be in the draw)
            if (!q.geometry.boundingSphere) q.geometry.computeBoundingSphere();
            pv.copy(q.geometry.boundingSphere.center).applyMatrix4(q.matrixWorld).project(L.camera);
            const inView = Math.abs(pv.x) < 0.98 && Math.abs(pv.y) < 0.98 && pv.z > -1 && pv.z < 1 && q.material && q.material.visible !== false;
            const isDrawn = q.__pb ? G.drawn.has(q.__pb.mesh) : G.drawn.has(q);   // (a landed booster that stood still: a batch of its own draws it)
            if (isDrawn) out.drawn++;
            if (inView) { out.inView++; if (!isDrawn) { out.missing++; if (!out.firstMissing) out.firstMissing = (q.name || q.type) + (q.__pb ? " (batched)" : "") + " at update " + out.updates; } }
            if (q.__pb) return;
            if (standIn(q) || !q.layers.test(L.camera.layers)) { out.bad++; if (!out.firstBad) out.firstBad = (q.name || q.type) + " mask " + q.layers.mask + " at update " + out.updates; }
          });
        }
        G.drawn = null;
      };
      const tick = n => { for (let i = 0; i < (n || 1); i++) { L.update(1 / 60); out.updates++; if (on && out.updates % 60 === 0 && G.made.length === 0) G.settle(); if (!G.made.length && out.updates % 2 === 0) L.scene.updateMatrixWorld();   /* (the world's matrices as a drawn frame leaves them, both ways) */ if (G.made.length && out.updates % RENDER_EVERY === 0) look(); } };
      drive(tick, out);
      out.clones = G.made.length; out.fromBatched = G.made.filter(m => m.from > 0).length;
      out.names = G.made.map(m => (m.c.name || m.c.type) + (m.c.parent ? "" : "(gone)")).join(",").slice(0, 200);
      G.made = null;
      L.api.setThrottle(false); L.api.clearStick();
      G.setWins(true);
      return out;
    };
    // a rocket of the rocket family: the throttle held, every stage dropped as soon as the game allows it
    G.rocket = veh => [
      () => { L.api.setVehicle(veh); L.api.spawnAt(0, 0); },
      (tick, out) => {
        L.api.setThrottle(true);
        const d0 = L.flags.stageDrops || 0, h0 = L.flags.heavySeparations || 0;
        let after = -1;
        for (let t = 0; t < 60 * 260; t++) {
          tick(1);
          if (L.rocketCanDrop() && !S.exploding) L.dropStage();
          if (after < 0 && ((L.flags.stageDrops || 0) - d0 >= 3 || L.rk.stage >= rocketFinalStage())) after = 0;
          if (after >= 0 && ++after > 60 * 15) break;
        }
        out.notes = { drops: (L.flags.stageDrops || 0) - d0, sideSeps: (L.flags.heavySeparations || 0) - h0, sideLandings: L.flags.heavyBoosterLandings || 0 };
      },
    ];
    G.rival = [
      () => { if (L.eventsReset) L.eventsReset(); L.api.setVehicle("rocket"); L.api.placeOnRunway(); },
      (tick, out) => {
        L.eventsForce("race");
        const s0 = L.flags.evRaceStages || 0;
        L.api.setThrottle(true);
        let after = -1;
        for (let t = 0; t < 60 * 90; t++) {
          tick(1);
          if (after < 0 && (L.flags.evRaceStages || 0) > s0) after = 0;
          if (after >= 0 && ++after > 60 * 12) break;
        }
        out.notes = { rivalStages: (L.flags.evRaceStages || 0) - s0 };
      },
    ];
    G.shuttle = [
      () => { L.api.setVehicle("shuttle"); spawnAtAirport(shmPadAirport()); L.api.skipScreens(); },
      (tick, out) => {
        const f0 = { seps: L.flags.shuttleBoosterSeps || 0, tanks: L.flags.shuttleTankSeps || 0, sp: L.flags.shuttleSplashes || 0 };
        L.api.setThrottle(true);
        let after = -1;
        for (let t = 0; t < 60 * 240; t++) {
          if (sh.phase !== "pad" && sh.phase !== "count") { L.api.setThrottle(false); L.api.clearStick(); }
          tick(1);
          if (after < 0 && (L.flags.shuttleTankSeps || 0) > f0.tanks) after = 0;
          if (after >= 0 && ++after > 60 * 15) break;
        }
        out.notes = { seps: (L.flags.shuttleBoosterSeps || 0) - f0.seps, tanks: (L.flags.shuttleTankSeps || 0) - f0.tanks, splashes: (L.flags.shuttleSplashes || 0) - f0.sp };
      },
    ];
  }, RENDER_EVERY);

  // ---- (i) the drops
  const drops = {};
  // (v265) the fast tier flies the Falcon Heavy and the shuttle (the two with the most dropped pieces, one from each
  // file); the rocket, the starship and the rival go the same way through the same clone and are the nightly's
  const fastDrops = require("./harness_tiers.js").fastSkip("perf_game_checks", "the drops of the rocket, the starship and the rival (the fast tier flies the Falcon Heavy and the shuttle)", "every drop is a clone made by the same call of a part a batch stood for; two rockets stand for the five per change");
  for (const [name, expr] of [["heavy", 'G.rocket("heavy")'], ["rocket", 'G.rocket("rocket")'], ["starship", 'G.rocket("starship")'], ["rival", "G.rival"], ["shuttle", "G.shuttle"]].filter(s => !fastDrops || s[0] === "heavy" || s[0] === "shuttle")) {
    drops[name] = {};
    for (const on of [true, false]) {
      beat();
      drops[name][on ? "on" : "off"] = await page.evaluate(([expr, on]) => {
        const G = window.__pg;
        try { const sc = eval(expr); return G.run(on, sc[0], sc[1]); } catch (e) { return { error: String(e && e.stack || e).slice(0, 300) }; }
      }, [expr, on]);
    }
  }

  // ---- (ii) the helicopter's pick
  beat();
  const heli = await page.evaluate(() => {
    const L = window.__lp, S = L.state, G = window.__pg, out = {};
    // (the yacht is built when he sails her: a minute aboard first, then the helicopter)
    try { L.api.setVehicle("yacht"); L.api.spawnAt(0, 0); for (let i = 0; i < 60; i++) L.update(1 / 60); } catch (e) { out.yachtError = String(e).slice(0, 120); }
    L.api.setVehicle("heli"); L.api.spawnAt(0, 0);
    for (let i = 0; i < 30; i++) L.update(1 / 60);
    const targets = { carrier: typeof carrier !== "undefined" ? carrier.g : null, tower: typeof demo !== "undefined" ? demo.g : null, yacht: typeof yacht !== "undefined" ? yacht.g : null };
    const box = new THREE.Box3(), c = new THREE.Vector3(), sz = new THREE.Vector3(), ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
    for (const name in targets) {
      const g = targets[name];
      if (!g) { out[name] = { absent: true }; continue; }
      g.updateWorldMatrix(true, true);
      box.setFromObject(g); box.getCenter(c); box.getSize(sz);
      const d = Math.max(30, sz.length() * 0.8);
      // the helicopter beside it, so the game shows it; then his eye where the whole of it is in the picture
      S.x = c.x + d; S.z = c.z + d; S.y = c.y + d * 0.6;
      for (let i = 0; i < 90; i++) L.update(1 / 60);
      g.updateWorldMatrix(true, true);
      box.setFromObject(g); box.getCenter(c);
      const aim = k => { L.camera.position.set(c.x + d * 0.7 * k, c.y + d * 0.55 * k, c.z + d * 0.7 * k); L.camera.lookAt(c); L.camera.updateMatrixWorld(true); };
      const grid = () => {
        const a = []; let hits = 0, onBatched = 0;
        for (const k of [1, 0.5, 0.25]) for (let iy = -6; iy <= 6; iy++) for (let ix = -6; ix <= 6; ix++) {
          if (ix === -6 && iy === -6) aim(k);
          const nx = ix / 6.5, ny = iy / 6.5;
          const p = heliPick(nx, ny);
          a.push(p ? [+p.point.x.toFixed(3), +p.point.y.toFixed(3), +p.point.z.toFixed(3), +p.dist.toFixed(3)].join(",") : "none");
          ndc.set(nx, ny); ray.setFromCamera(ndc, L.camera);
          const h = ray.intersectObject(g, true);
          if (h.length) { hits++; if (G.standIn(h[0].object)) onBatched++; }
        }
        return { a, hits, onBatched };
      };
      const visible = g.visible;
      // (the yacht is not shown while he flies the helicopter here, and a hidden thing is never batched: shown for the
      // grid, so the pick has her in its list and her parts are batched -- the case the grid is for)
      if (!visible) g.visible = true;
      G.setWins(true); G.settle();
      let batched = 0; g.traverse(q => { if (G.standIn(q)) batched++; });
      const on = grid();
      G.setWins(false);
      const off = grid();
      G.setWins(true);
      if (!visible) g.visible = false;
      let differ = 0; for (let i = 0; i < on.a.length; i++) if (on.a[i] !== off.a[i]) differ++;
      out[name] = { visible, batched, points: on.a.length, differ, hitsOn: on.hits, hitsOff: off.hits, onBatched: on.onBatched, firstDiffer: differ ? on.a.find((v, i) => v !== off.a[i]) + " / " + off.a.find((v, i) => v !== on.a[i]) : null };
    }
    return out;
  });

  // ---- (iii) the Mars drone's pick
  beat();
  const mars = await page.evaluate(() => {
    const L = window.__lp, st = L.state, G = window.__pg, out = { parts: {} };
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    L.api.setVehicle("rocket"); L.api.placeOnRunway();
    const mb = L.BODIES.find(x => x.name === "mars");
    st.dest = "mars"; st.phase = "TAXI"; L.rk.stage = 3; L.rk.onBody = mb;
    st.x = mb.x; st.y = mb.y + mb.r + 10; st.z = mb.z;
    L.marsBuild(); L.roverDeploy();
    for (let i = 0; i < 10; i++) L.update(1 / 60);
    const dr = L.mars.drone;
    const fly = () => {
      dr.x = L.rover.x; dr.y = L.rover.y; dr.z = L.rover.z;
      const ok = L.marsDronePress();
      st.viewChase = true;
      // out and up a little, as his finger would send it, then turned back so the rover is in the picture
      for (let i = 0; i < 60 * 6; i++) { L.api.setTouch(0.12, -0.25); L.update(1 / 60); }
      st.touching = false;
      const back = V(L.rover.x - dr.x, L.rover.y - dr.y, L.rover.z - dr.z);
      back.addScaledVector(dr.n, -back.dot(dr.n)).normalize();
      dr.f.copy(back);
      for (let i = 0; i < 90; i++) L.update(1 / 60);
      return ok && L.marsDroneActive();
    };
    const mesh = L.rover.mesh;
    const wheel = L.rover.wheels[0];
    // (the mast is not a mesh of its own any more: toyfinish.js merges the rover's dark parts. Its place on the rover
    // (rover.js: 0.6, 2.3, 1.2) is what he touches.)
    const parts = { wheel: [wheel, null], mast: [mesh, [0.6 * mesh.scale.x, 2.3 * mesh.scale.y, 1.2 * mesh.scale.z]] };
    const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
    // a touch on a part: its middle, or (a wheel's hub stands in front of its middle) a point `off` from it in the rover's own space
    const ask = (part, off) => {
      mesh.updateWorldMatrix(true, true); L.camera.updateMatrixWorld(true);
      const pv = part.getWorldPosition(V(0, 0, 0));
      if (off) pv.add(V(off[0], off[1], off[2]).applyQuaternion(mesh.getWorldQuaternion(new THREE.Quaternion())));
      pv.project(L.camera);
      const pick = marsDronePick(pv.x, pv.y);
      ndc.set(pv.x, pv.y); ray.setFromCamera(ndc, L.camera);
      const h = ray.intersectObject(mesh, true);
      return { nx: pv.x, ny: pv.y, onScreen: Math.abs(pv.x) < 1 && Math.abs(pv.y) < 1 && pv.z < 1, rover: !!pick && pick.rover === true, dist: pick ? +pick.dist.toFixed(3) : -1, hitBatched: !!(h.length && G.standIn(h[0].object)) };
    };
    for (const name in parts) {
      const o = out.parts[name] = { found: !!parts[name][0] };
      if (!parts[name][0]) continue;
      o.flying = fly();
      G.setWins(true); G.settle();
      o.batchedParts = 0; mesh.traverse(q => { if (G.standIn(q)) o.batchedParts++; });
      o.partBatched = G.standIn(parts[name][0]);
      o.on = ask(parts[name][0], parts[name][1]);
      // every batched part of the rover, touched at its middle: the rover, and how many of those rays meet a batched part first
      o.sweep = { n: 0, rover: 0, firstBatched: 0 };
      mesh.traverse(q => { if (q.isMesh && G.standIn(q)) for (const off of [null, [0, 0.42, 0], [0, 0, 0.42], [0, 0, -0.42]]) { const a = ask(q, off); if (!a.onScreen) continue; o.sweep.n++; if (a.rover) o.sweep.rover++; if (a.hitBatched) o.sweep.firstBatched++; } });
      G.setWins(false);
      o.off = ask(parts[name][0], parts[name][1]);
      G.setWins(true); G.settle();
      // the touch itself, the wins on: the drone turns home
      const land0 = L.flags.marsDroneLandings || 0;
      L.api.setTouch(o.on.nx, o.on.ny); L.update(1 / 60);
      st.touching = false;
      o.home = dr.home === true;
      for (let i = 0; i < 60 * 30 && L.marsDroneActive(); i++) L.update(1 / 60);
      o.landed = !L.marsDroneActive() && (L.flags.marsDroneLandings || 0) > land0;
      for (let i = 0; i < 30; i++) L.update(1 / 60);
    }
    return out;
  });
  beat();

  const J = o => JSON.stringify(o);
  for (const name in drops) console.log("INFO  perfgame drop " + name + " " + J(drops[name]).slice(0, 900));
  console.log("INFO  perfgame heli " + J(heli));
  console.log("INFO  perfgame mars " + J(mars));
  const ratio = d => d && d.meshes ? d.drawn / d.meshes : 0;
  const dropLine = n => { const d = drops[n]; return d.on.error || d.off.error ? `${n} ERROR ${d.on.error || d.off.error}` : `${n} ${d.on.clones}/${d.off.clones} clones (${d.on.fromBatched} of batched parts), drawn ${d.on.drawn}/${d.on.meshes} on, ${d.off.drawn}/${d.off.meshes} off, bad ${d.on.bad}${d.on.firstBad ? " (" + d.on.firstBad + ")" : ""}`; };
  const names = Object.keys(drops);
  check("perfgame: every scenario ran both ways and dropped something -- the Falcon Heavy's side boosters and stages, the rocket's and the starship's stages and fairing halves, the rival's stage, the shuttle's boosters and tank",
    names.every(n => !drops[n].on.error && !drops[n].off.error && drops[n].on.clones > 0 && drops[n].off.clones > 0), names.map(n => `${n} ${J(drops[n].on.notes)} on [${drops[n].on.names}] off [${drops[n].off.names}] ${drops[n].on.error || ""}`).join("; "));
  check("perfgame: the dropped pieces are clones of parts a batch stood for (the rocket stood still on its pad; otherwise this module checks nothing)",
    ["heavy", "rocket", "starship", "shuttle"].filter(n => drops[n]).every(n => drops[n].on.fromBatched > 0 && drops[n].on.batchedOnPad > 0), names.map(n => `${n} ${drops[n].on.fromBatched} of ${drops[n].on.clones}, ${drops[n].on.batchedOnPad} parts batched on the pad`).join("; "));
  check("perfgame: from the drop to the end of the watch no mesh of a dropped piece is off the camera's layers or a batch's stand-in, at any drawn frame",
    names.every(n => drops[n].on.bad === 0 && drops[n].on.renders > 20), names.map(dropLine).join("; "));
  check("perfgame: every mesh of a dropped piece that is in his picture is in the real draw (renderBufferDirect with his camera, every " + RENDER_EVERY + "th update of the watch), the wins on as off, and the pieces are in his picture as often",
    names.every(n => { const a = drops[n].on, b = drops[n].off; return a.drawn > 0 && a.missing <= b.missing && a.inView >= b.inView * 0.8 && ratio(a) >= ratio(b) - 0.1; }),
    names.map(n => { const a = drops[n].on, b = drops[n].off; return `${n} on: ${a.drawn} drawn, ${a.inView} in view, ${a.missing} missing${a.firstMissing ? " (" + a.firstMissing + ")" : ""}; off: ${b.drawn}, ${b.inView}, ${b.missing}`; }).join("; "));
  const hn = Object.keys(heli);
  check("perfgame: the helicopter's pick answers the same point with the wins on and off at every point of three 13x13 grids (far, nearer, close) over the carrier, the demolition tower and the yacht",
    hn.every(n => !heli[n].absent && heli[n].differ === 0 && heli[n].hitsOn === heli[n].hitsOff && heli[n].hitsOn > 0), hn.map(n => `${n} ${J(heli[n])}`).join("; "));
  check("perfgame: some of those rays land on originals a batch stands for (otherwise the grid checks nothing)",
    hn.some(n => heli[n].onBatched > 0), hn.map(n => `${n} ${heli[n].onBatched} of ${heli[n].hitsOn} hits, ${heli[n].batched} parts batched`).join("; "));
  const mp = Object.keys(mars.parts);
  check("perfgame: Mars -- a touch on the rover's wheel and on its mast says the rover with the wins on as with them off, and the touch turns the drone home and it lands",
    mp.every(n => { const p = mars.parts[n]; return p.found && p.flying && p.on.onScreen && p.on.rover && p.off.rover && p.on.dist === p.off.dist && p.sweep.rover === p.sweep.n && p.home && p.landed; }), J(mars));
  check("perfgame: Mars -- the parked rover's parts are batched while the drone flies (otherwise the touch checks nothing)",
    mp.every(n => mars.parts[n].batchedParts > 0 && mars.parts[n].sweep && mars.parts[n].sweep.firstBatched > 0), mp.map(n => `${n}: ${mars.parts[n].batchedParts} parts batched, the part itself ${mars.parts[n].partBatched}, ${mars.parts[n].sweep ? mars.parts[n].sweep.firstBatched + " of " + mars.parts[n].sweep.n : "?"} touches meet a batched part first`).join("; "));
  check("perfgame: no page error", errors.length === 0, errors.slice(0, 3).join(" | "));
};
// (v264) THE SAME, UNDER ?look=new: the drops, the picks and the touch with the dusk's cull hiding things in the same
// draw (lookRender: its two passes, lookdusk.js's cull). RUN_EXPORT=lookNew runs it alone; dusk_checks runs it in the
// full tier.
module.exports.lookNew = async function perfGameChecksLookNew({ newPage, check, beat }) {
  const newPageLook = async (w, h) => {
    const r = await newPage(w, h);
    await r.page.goto(r.page.url().replace(/[?#].*$/, "") + "?look=new", { timeout: 120000 });
    await r.page.waitForFunction(() => !!window.__lp, null, { timeout: 180000 });
    await r.page.waitForFunction(() => !window.__lp.artReady || window.__lp.artReady(), null, { timeout: 180000 });
    await r.page.evaluate(() => window.__lp.api.skipScreens());
    r.errors.length = 0;
    return r;
  };
  return module.exports({ newPage: newPageLook, check: (label, ok, detail) => check("(?look=new) " + label, ok, detail), beat });
};
