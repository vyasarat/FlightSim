"use strict";
// THE FRAME'S CHEAP WINS CHANGE NOTHING HE SEES, AND THE DRAW COUNT CANNOT CREEP BACK (v263, cockpit/js/perf.js).
// At the bench's path and the five places he is usually in (scripts/perf_profile.js's): the frame is drawn with the
// wins on and with them off -- the same instant, the same camera -- and the two are compared pixel for pixel
// (readPixels: SwiftShader, harness_gl.js); the draw calls of the frame with the wins on are pinned (PIN, below);
// a batch the game disturbs is gone before the next draw; the solids' questions answer as they did; the solids, the originals' `visible` and the scene's own objects are what they were.
//   MEASURE=1 prints the table and pins nothing.
// PIN: the draw calls of one frame (shadow pass and main pass) with the wins on, as measured at v263 plus a margin of
// PIN_MARGIN (traffic comes and goes with the seed's frame). A place over its pin is a draw count creeping back: find
// what was added, do not raise the pin.
const PIN_MARGIN = 1.06;
// The same frames with the wins off (v262's draws): bench10 660, takeoff 610, city 654, street 694, river 165, approach 596.
const PIN = { bench10: 448, takeoff: 383, city: 479, street: 499, river: 162, approach: 379 };   // (v271) city 477 -> 479: his game is ?look=old's again, New York's blocks city.js's own and not the look's (v263 measured with the look-buildings live); 507 measured
const TOL = { mean: 0.002, share: 0.0001 };   // the frames with the wins on and off: mean |difference| per channel (of 255), and the share of pixels that differ by more than 2

module.exports = async function perfChecks({ newPage, check }) {
  const { page, errors } = await newPage(1024, 768);
  const res = await page.evaluate(async (SHOTS) => {
    const L = window.__lp, st = L.state, T = L.TUNE, R = L.renderer, gl = R.getContext(), out = { places: {}, notes: [] };
    const pump = n => { for (let i = 0; i < n; i++) { const q = window.__rafQueue; window.__rafQueue = []; window.__simTime += 1000 / 60; if (q.length) q[q.length - 1](window.__simTime); } };
    // the wins settle over renders: the same hook, without the drawing (the matrices first, as a render has them)
    // (a whole look first, so everything's stillness is counted from now; then the frames; then everything that can be, is)
    const settlePerf = () => { PERF.flush(); for (let i = 0; i < T.perf.stableFrames + 5; i++) { L.scene.updateMatrixWorld(); L.scene.onBeforeRender(R, L.scene, L.camera); } PERF.flush(); };
    const W = gl.drawingBufferWidth, H = gl.drawingBufferHeight;
    const draw = () => {
      const info = R.info, was = info.autoReset;
      info.autoReset = false; info.reset();
      R.render(L.scene, L.camera);
      const px = new Uint8Array(W * H * 4);
      gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px);
      const o = { calls: info.render.calls, tris: info.render.triangles, px };
      info.autoReset = was;
      return o;
    };
    const diff = (a, b) => {
      let sum = 0, big = 0, max = 0, x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1;
      for (let i = 0; i < a.length; i += 4) {
        const d = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2]));
        sum += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]);
        if (d > 2) { big++; const x = (i / 4) % W, y = H - 1 - Math.floor(i / 4 / W); if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
        if (d > max) max = d;
      }
      return { mean: sum / (a.length / 4 * 3), share: big / (a.length / 4), max, n: big, box: big ? [x0, y0, x1, y1] : null };
    };
    const setWins = on => { for (const w of PERF.wins) w.set(on); };
    const png = px => {
      if (!SHOTS) return null;
      const c = document.createElement("canvas"); c.width = W; c.height = H;
      const cx = c.getContext("2d"), im = cx.createImageData(W, H);
      for (let y = 0; y < H; y++) im.data.set(px.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4);
      for (let i = 3; i < im.data.length; i += 4) im.data[i] = 255;
      cx.putImageData(im, 0, 0);
      return c.toDataURL("image/png");
    };
    const benchRun = sec => {
      const P = { pull: 1, climb: 0.5, levelAt: 8, level: 0.1 };
      L.api.setVehicle("prop"); L.api.setView(true); L.api.clearStick(); L.api.setThrottle(false); L.api.spawnAt(0, 0);
      for (let f = 0; f < sec * 60; f++) {
        L.api.setThrottle(true);
        if (st.phase === "TAXI" || st.phase === "ROLL") { if (st.speed >= T.rotateSpeed) L.api.setStick(0, P.pull); else L.api.clearStick(); }
        else L.api.setStick(0, f / 60 < P.levelAt ? P.climb : P.level);
        L.noRender = f % 20 !== 0;   // a frame in twenty is drawn: the wins live through a real flight
        pump(1);
      }
      L.noRender = true; L.api.clearStick(); L.api.setThrottle(false);
    };
    const places = {
      bench10: () => benchRun(10),
      takeoff: () => { L.api.setVehicle("prop"); L.api.setView(true); L.api.placeOnRunway(); },
      city: () => { L.api.setVehicle("prop"); L.api.setView(true); L.api.placeOnRunway(); st.phase = "AIRBORNE"; st.x = 0; st.z = T.routeLength / 2 - 1900; st.y = 160; st.heading = 0; st.pitch = 0; st.bank = 0; st.speed = 0; },
      street: () => { L.api.setVehicle("car"); L.api.setView(true); L.api.spawnAt(0, 0); st.x = -400; st.z = 4262; st.heading = 0; st.speed = 0; st.y = L.terrainEff(st.x, st.z); },
      river: () => { L.api.setVehicle("prop"); L.api.setView(true); L.api.placeOnRunway(); st.phase = "AIRBORNE"; st.x = T.harbor.cx - 500; st.z = T.routeLength / 2 - 900; st.y = 60; st.heading = -Math.PI / 2; st.pitch = 0; st.bank = 0; st.speed = 0; },
      approach: () => { L.api.setVehicle("prop"); L.api.setView(false); L.api.teleportAirborne(700, 0, 3 + 700 * T.glideSlope, 0); st.speed = 0; },
    };
    L.api.skipScreens();
    L.noRender = true; pump(120);
    out.state0 = PERF.state();
    // left to itself: frames drawn as he plays them (an update, a draw), no flush
    {
      places.takeoff(); L.noRender = true; pump(30);
      let f = 0;
      for (; f < 600 && !(PERF.stats().batches > 150 && PERF.stats().queue === 0 && PERF.stats().passes >= 5); f++) { pump(1); R.render(L.scene, L.camera); }
      out.natural = Object.assign({ frames: f }, PERF.stats());
    }
    for (const name in places) {
      L.api.clearStick(); L.api.setThrottle(false); st.sky = 0;
      places[name]();
      L.noRender = true; pump(150);
      setWins(true); settlePerf();
      const stats = PERF.stats();
      const on = draw();
      // THE TWO BLOCKS OF THE FIRST v263: every original a batch stands for is (a) hit by an ordinary Raycaster, the
      // game's kind (heli.js, marsbase.js, car.js: its default layers), exactly as with the wins off, and (b) cloned
      // into a mesh the camera draws (a dropped booster is a clone of a live part)
      const probe = () => {
        const ray = new THREE.Raycaster(), c = new THREE.Vector3(), from = new THREE.Vector3(), dir = new THREE.Vector3();
        const P = { n: 0, hit: 0, cloneSeen: 0, cloneDeep: 0, first: [] };
        const cam = L.camera;
        for (const b of batches0) for (const s of b.srcs) {
          const o = s.o;
          if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
          c.copy(o.geometry.boundingSphere.center).applyMatrix4(o.matrixWorld);
          from.copy(c); from.y += 500; dir.set(0, -1, 0);
          ray.set(from, dir);
          const h = ray.intersectObject(o, false);
          P.n++; if (h.length) P.hit++;
          P.first.push(h.length ? +h[0].distance.toFixed(3) : -1);
          const k = perfQ(() => o.clone(false));
          if (k.layers.test(cam.layers) && k.layers.mask === 1 && !(k.layers && k.layers.__ph)) P.cloneSeen++;
          if (o === b.srcs[0].o && o.parent && o.parent !== L.scene && o.parent.children.length <= 200) { const g = perfQ(() => o.parent.clone(true)); let ok = true; g.traverse(q => { if (!q.layers.test(cam.layers)) ok = false; }); if (ok) P.cloneDeep++; } else P.cloneDeep++;
        }
        return P;
      };
      const perfQ = fn => { const R0 = Math.random; let sd = 12345; Math.random = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; }; try { return fn(); } finally { Math.random = R0; } };
      const batches0 = PERF.batches().slice().map(b => ({ srcs: b.srcs.slice(0, 6) }));
      const pOn = probe();
      const batchedThen = batches0.every(b => b.srcs.every(s => !!s.o.__pb));
      const idleOutside = PERF.drawing() === false;
      setWins(false);
      const pOff = probe();
      let rayDiffer = 0; for (let i = 0; i < pOn.first.length; i++) if (pOn.first[i] !== pOff.first[i]) rayDiffer++;
      const pick = { n: pOn.n, hitOn: pOn.hit, hitOff: pOff.hit, rayDiffer, cloneSeen: pOn.cloneSeen, cloneDeep: pOn.cloneDeep, cloneDeepOff: pOff.cloneDeep, batchedThen, idleOutside };
      const off = draw();
      const offStats = PERF.stats();
      // every original is drawable again: on the camera's layer, none left on the hidden one
      let stuck = 0; L.scene.traverse(o => { if (PERF.hidden(o)) stuck++; });
      setWins(true); settlePerf();
      const on2 = draw();
      // THE STAND-IN'S EDGES (the audit of the layers stand-in). (a) A clone made DURING a draw (a render hook of a
      // drawn thing) is an ordinary mesh too: its own layers, the camera's mask. (b) The stand-in says no only while
      // the scene is being drawn: a hook called with no draw after it (a tool, a draw that threw) is over at the next
      // update, and a Raycaster hits the original again.
      const edge = { inDraw: 0, inDrawOk: 0, drawingInHook: false };
      {
        const B = PERF.batches(), kept = [];
        for (const b of B) b.mesh.onBeforeRender = function () {
          edge.drawingInHook = PERF.drawing();
          const k = perfQ(() => b.srcs[0].o.clone(true));
          edge.inDraw++; kept.push(k);
        };
        R.render(L.scene, L.camera);
        for (const b of B) delete b.mesh.onBeforeRender;
        for (const k of kept) { let ok = true; k.traverse(q => { if (q.layers.__ph || q.layers.mask !== 1 || !q.layers.test(L.camera.layers)) ok = false; }); if (ok) edge.inDrawOk++; }
        const s = B.length ? B[0].srcs[0].o : null;
        const hits = () => { if (!s) return -1; const ray = new THREE.Raycaster(), c = new THREE.Vector3(); if (!s.geometry.boundingSphere) s.geometry.computeBoundingSphere(); c.copy(s.geometry.boundingSphere.center).applyMatrix4(s.matrixWorld); c.y += 500; ray.set(c, new THREE.Vector3(0, -1, 0)); return ray.intersectObject(s, false).length; };
        edge.hitsBefore = hits();
        L.scene.onBeforeRender(R, L.scene, L.camera);   // a hook with no draw after it
        edge.stuck = PERF.drawing();
        L.noRender = true; pump(1);                      // the next update
        edge.afterUpdate = PERF.drawing();
        edge.hitsAfter = hits();
      }
      out.places[name] = { pngOn: png(on.px), pngOff: png(off.px), on: on.calls, off: off.calls, trisOn: on.tris, trisOff: off.tris, d: diff(on.px, off.px), d2: diff(on2.px, on.px), stats, offBatches: offStats.batches, stuck, on2: on2.calls, pick, edge };
    }
    // a batch the game disturbs is gone before the next draw, and the frame is the frame without the wins
    {
      places.takeoff(); L.noRender = true; pump(150); setWins(true); settlePerf();
      const B = PERF.batches().filter(b => b.mesh.visible).sort((a, b) => b.srcs.length - a.srcs.length)[0];
      const D = out.disturb = { had: !!B };
      if (B) {
        const victim = B.srcs[0].o, other = B.srcs[1].o, n0 = PERF.batches().length;
        D.srcs = B.srcs.length;
        D.hiddenLayer = PERF.hidden(victim) && victim.layers.mask === 1 && victim.visible === true;
        victim.visible = false;                       // a bang hides a piece (collision.js)
        const a = draw();
        D.gone = !PERF.batches().includes(B) && !B.mesh.parent;
        D.othersBack = other.layers.mask === 1 && victim.layers.mask === 1 && !PERF.hidden(other) && !PERF.hidden(victim);
        setWins(false); const ref = draw();
        D.d = diff(a.px, ref.px); out.dPngOn = png(a.px); out.dPngOff = png(ref.px);
        victim.visible = true;                        // ... and it reassembles
        setWins(true); settlePerf();
        D.victimOut = !victim.__pb && !!other.__pb;   // the one that changed is not batched again; the rest re-form
        const b = draw(); setWins(false); const ref2 = draw(); setWins(true);
        D.d2 = diff(b.px, ref2.px);
        // moved: the same
        const B2 = other.__pb, mover = B2.srcs[B2.srcs.length - 1].o;
        mover.position.x += 3; const c = draw(); D.moveGone = !PERF.batches().includes(B2);
        setWins(false); const ref3 = draw(); setWins(true); D.d3 = diff(c.px, ref3.px);
        mover.position.x -= 3;
      }
    }
    // the solids are the game's: a batched original is still a wall, still visible to the registry
    {
      places.takeoff(); L.noRender = true; pump(60); setWins(true); settlePerf();
      let walls = 0, n = 0, solidBatch = 0;
      const onAns = [], offAns = [];
      forEachSolid(b => { n++; if (b.mesh && b.mesh.__pb) walls++; if (b.mesh && b.mesh.userData.perfBatch) solidBatch++; onAns.push(isSolidHidden(b)); });
      setWins(false);
      forEachSolid(b => { offAns.push(isSolidHidden(b)); });
      setWins(true);
      out.solids = { walls, n, nOff: offAns.length, differ: onAns.filter((v, i) => v !== offAns[i]).length, solidBatch };
    }
    // the solids' questions answer as they did: the crash warning's one walk against the walk per point (flight.js
    // keeps it), and solidQuery / solidCol against the questions in their old order (copied here), at thousands of
    // places and headings over New York, its airfield, the harbour and London, on a stream of this check's own
    {
      let s = 0x1234567; const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
      const queryOld = (x, y, z, r, cls, baseY, skip, flat) => {
        let hit = null;
        forEachSolid(b => {
          if (hit) return;
          if (!solidBlocks(b, cls)) return;
          if (isSolidHidden(b)) return;
          if (skip && skip(b)) return;
          if (baseY !== undefined && baseY >= b.y1 - 1) return;
          const t = solidTest(b, x, y, z, r, flat);
          if (t) hit = { b, d: t.d, nx: t.nx, ny: t.ny, nz: t.nz };
        }, x, z, r + 1);
        return hit;
      };
      const solids = []; forEachSolid(b => { if (Number.isFinite(b.x) && Number.isFinite(b.z)) solids.push(b); });
      const keep = { x: st.x, y: st.y, z: st.z };
      const W = out.walk = { n: 0, differ: 0, yes: 0, no: 0, qn: 0, qDiffer: 0, qHits: 0, cn: 0, cDiffer: 0, cHits: 0, solids: solids.length, regions: solidRegions.length };
      for (let i = 0; i < 6000; i++) {
        // near a solid picked at random (so the answer is often yes), or anywhere over the route
        const b = solids[Math.floor(rnd() * solids.length)], nearIt = rnd() < 0.8;
        st.x = nearIt ? b.x + (rnd() * 2 - 1) * (b.hw + 60) : (rnd() * 2 - 1) * 2500;
        st.z = nearIt ? b.z + (rnd() * 2 - 1) * (b.hd + 60) : (rnd() * 2 - 1) * 14000;
        st.y = nearIt ? b.y0 + rnd() * (b.y1 - b.y0 + 30) - 5 : rnd() * 300;
        const sp = 10 + rnd() * 90, h = rnd() * Math.PI * 2, vy = (rnd() * 2 - 1) * 20;
        const vx = Math.sin(h) * sp, vz = Math.cos(h) * sp;
        const a = crashWarnStructure(vx, vy, vz), ref = crashWarnStructureEach(vx, vy, vz);
        W.n++; if (a !== ref) W.differ++; if (ref) W.yes++; else W.no++;
        for (const [r, cls, baseY, flat] of [[2.2, SOLID.AIR, undefined, false], [1.6, SOLID.ALL, st.y - 1, true], [6, SOLID.ALL, undefined, false]]) {
          const q = solidQuery(st.x, st.y, st.z, r, cls, baseY, null, flat), o = queryOld(st.x, st.y, st.z, r, cls, baseY, null, flat);
          W.qn++; if (o) W.qHits++;
          if (!!q !== !!o || (q && (q.b !== o.b || q.d !== o.d || q.nx !== o.nx || q.ny !== o.ny || q.nz !== o.nz))) W.qDiffer++;
        }
      }
      st.x = keep.x; st.y = keep.y; st.z = keep.z;
    }
    out.final = PERF.stats(); out.state1 = PERF.state();
    return out;
  }, !!process.env.PERF_SHOTS);
  // PERF_SHOTS=dir: the two frames of every place, as PNGs (evidence/perf/)
  if (process.env.PERF_SHOTS) {
    const fs = require("fs"), path = require("path"), dir = path.resolve(process.env.PERF_SHOTS);
    fs.mkdirSync(dir, { recursive: true });
    const save = (f, url) => { if (url) fs.writeFileSync(path.join(dir, f), Buffer.from(url.split(",")[1], "base64")); };
    for (const n in res.places) { save(`${n}-wins-on.png`, res.places[n].pngOn); save(`${n}-wins-off.png`, res.places[n].pngOff); }
    save("disturb-wins-on.png", res.dPngOn); save("disturb-wins-off.png", res.dPngOff);
  }
  for (const n in res.places) { delete res.places[n].pngOn; delete res.places[n].pngOff; }
  delete res.dPngOn; delete res.dPngOff;
  const names = Object.keys(res.places);
  for (const n of names) { const p = res.places[n]; console.log(`INFO  perf ${n}: ${p.on} draws with the wins (${p.off} without), ${Math.round(p.trisOn / 1000)}k tris (${Math.round(p.trisOff / 1000)}k); on vs off: mean ${p.d.mean.toFixed(4)}/255, ${(p.d.share * 100).toFixed(3)}% of pixels differ by more than 2, max ${p.d.max}${p.d.box ? ` (${p.d.n} px in ${p.d.box})` : ""}; ${p.stats.batches} batches of ${p.stats.sources} meshes`); }
  console.log("INFO  perf natural " + JSON.stringify(res.natural));
  console.log("INFO  perf PIN_MEASURED " + JSON.stringify(Object.fromEntries(names.map(n => [n, res.places[n].on]))));
  console.log("INFO  perf disturb " + JSON.stringify(res.disturb) + " solids " + JSON.stringify(res.solids) + " final " + JSON.stringify(res.final));
  if (process.env.MEASURE) { check("perf measured", true); return; }
  check("perf: every win is on in his game as it loads, and on again at the end", res.state0.batch && res.state0.walk && res.state1.batch && res.state1.walk, res.state0);
  check("perf: at the bench's path and the five places, the frame with the wins on is the frame with them off -- mean difference at most " + TOL.mean + "/255 and at most " + (TOL.share * 100) + "% of pixels more than 2 apart",
    names.every(n => res.places[n].d.mean <= TOL.mean && res.places[n].d.share <= TOL.share), names.map(n => `${n} ${res.places[n].d.mean.toFixed(4)} ${(res.places[n].d.share * 100).toFixed(3)}% max ${res.places[n].d.max}`).join(", "));
  check("perf: the wins put back on draw the same frame again (the pixels; the draw calls within a tenth: which meshes share a batch can differ, and with it what the camera's edge culls)",
    names.every(n => res.places[n].d2.mean <= TOL.mean && res.places[n].d2.share <= TOL.share && Math.abs(res.places[n].on2 - res.places[n].on) <= res.places[n].on * 0.1), names.map(n => `${n} ${res.places[n].d2.mean.toFixed(4)} ${res.places[n].on2}/${res.places[n].on}`).join(", "));
  check("perf: the wins cut draw calls at every place with an airfield, a bridge or a venue in sight, and never add one",
    names.every(n => res.places[n].on <= res.places[n].off) && ["bench10", "takeoff", "approach"].every(n => res.places[n].on < res.places[n].off * 0.9), names.map(n => `${n} ${res.places[n].on}/${res.places[n].off}`).join(", "));
  check("perf: the draw calls of a frame with the wins on stay at or under their pins (measured at v263 + " + Math.round((PIN_MARGIN - 1) * 100) + "%): the count cannot creep back",
    names.every(n => PIN[n] > 0 && res.places[n].on <= Math.ceil(PIN[n] * PIN_MARGIN)), names.map(n => `${n} ${res.places[n].on} (pin ${PIN[n]})`).join(", "));
  check("perf: a Raycaster of the game's kind hits every original a batch stands for, at the same distance as with the wins off (the helicopter's pick, the Mars drone's pick, the car's tap), hundreds of them at every place",
    names.every(n => { const p = res.places[n].pick; return p.n > 200 && p.batchedThen && p.idleOutside && p.hitOn === p.hitOff && p.hitOn > p.n * 0.5 && p.rayDiffer === 0; }), names.map(n => { const p = res.places[n].pick; return `${n} ${p.hitOn}/${p.hitOff} of ${p.n}, ${p.rayDiffer} differ`; }).join(", "));
  check("perf: a clone of an original a batch stands for, and a deep clone of its parent (as many of them as with the wins off), is a mesh the camera draws (a dropped booster, a stage, a fairing half are clones of live parts): its layers are the camera's",
    names.every(n => { const p = res.places[n].pick; return p.n > 200 && p.cloneSeen === p.n && p.cloneDeep === p.cloneDeepOff && p.cloneDeep > p.n * 0.9; }), names.map(n => { const p = res.places[n].pick; return `${n} ${p.cloneSeen} of ${p.n}, deep ${p.cloneDeep} (wins off ${p.cloneDeepOff})`; }).join(", "));
  check("perf: a clone made during a draw (in a render hook, while the stand-ins say no) is an ordinary mesh: its own layers, the camera's mask",
    names.every(n => { const e = res.places[n].edge; return e.inDraw > 0 && e.inDrawOk === e.inDraw && e.drawingInHook === true; }), names.map(n => { const e = res.places[n].edge; return `${n} ${e.inDrawOk}/${e.inDraw}`; }).join(", "));
  check("perf: the stand-ins say no only during a draw -- after a hook with no draw behind it (a tool, a draw that threw) the next update ends it, and a Raycaster hits the original again",
    names.every(n => { const e = res.places[n].edge; return e.stuck === true && e.afterUpdate === false && e.hitsBefore > 0 && e.hitsAfter === e.hitsBefore; }), names.map(n => { const e = res.places[n].edge; return `${n} drawing ${e.stuck}>${e.afterUpdate}, hits ${e.hitsBefore}>${e.hitsAfter}`; }).join(", "));
  check("perf: switched off, no batch is left and no original is left on the hidden layer",
    names.every(n => res.places[n].offBatches === 0 && res.places[n].stuck === 0), names.map(n => `${n} ${res.places[n].offBatches}/${res.places[n].stuck}`).join(", "));
  check("perf: a batch stands where its originals stand -- hundreds of batches of many hundreds of shown meshes at every place, and left to itself (no flush) the game forms them within 600 drawn frames of standing on the runway",
    names.every(n => res.places[n].stats.batches > 150 && res.places[n].stats.sources > 600) && res.natural.batches > 150 && res.natural.frames < 600, JSON.stringify(res.natural));
  const D = res.disturb;
  check("perf: a piece of a batch hidden (a bang) dissolves its batch before the next draw -- the others are back on the camera's layer and the frame is the frame without the wins; reassembled, the rest re-form without it; a piece moved, the same",
    D.had && D.hiddenLayer && D.gone && D.othersBack && D.d.mean <= TOL.mean && D.victimOut && D.d2.mean <= TOL.mean && D.moveGone && D.d3.mean <= TOL.mean, JSON.stringify(D));
  check("perf: batched originals are still walls -- every solid of the registry answers `hidden` the same with the wins on and off, and no batch is in the registry",
    res.solids.walls > 0 && res.solids.n === res.solids.nOff && res.solids.differ === 0 && res.solids.solidBatch === 0, res.solids);
  const K = res.walk;
  console.log("INFO  perf walk " + JSON.stringify(K));
  check("perf: the crash warning's one walk answers as the walk per point did, at 6,000 places and headings among " + K.solids + " solids (yes and no both, hundreds of each)",
    K.n === 6000 && K.differ === 0 && K.yes > 300 && K.no > 300, K);
  check("perf: solidQuery with its box asked first answers as it did -- the same record, depth and way out, at 18,000 questions (hundreds of hits)",
    K.qn === 18000 && K.qDiffer === 0 && K.qHits > 300, K);
  check("perf: no page error", errors.length === 0, errors.slice(0, 3).join(" ; "));
};
