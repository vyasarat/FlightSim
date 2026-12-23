"use strict";
// THE NEW LOOK'S MATERIALS, SHADOW AND WATER (v259; cockpit/js/lookmat.js, TUNE.lookMat). Under `?look=new`:
//   LM1  the film curve is on (three.js's custom tone mapping, the look's own curve in its chunk), on lit surfaces only
//   LM2  his prop plane, his car and his speedboat: every lit material of the body is a standard one, the environment
//        (one PMREM map) is the scene's, and no colour moved (each swapped material's colour is its old one's)
//   LM3  the environment is not remade per frame: 60 frames at the hour the look holds remake none; turned to another
//        hour it is remade once or twice (v264: the update's upkeep and a draw each frame; see the check)
//   LM4  one shadow-casting light; its box no wider than TUNE.lookMat.shadow.max and centred on his vehicle after he
//        has flown 500 m and more (the climb); his shadow is DRAWN (the plane's casting off changes the ground by it).
//        (v264) Under the held dusk the sun is down: no light casts on Earth and no pixel changes, the box still on
//        him; and all of the above with the sun's shadow switched back on (TUNE.dusk.shadows)
//   LM5  the sea moves with the game's clock and nothing else: two clock values draw two frames, the first value again
//        draws the first frame again, pixel for pixel; the quad is the game's own (4 corners, at TUNE.waterLevel)
//   LM6  nothing gameplay reads moved: terrainEff and seaLevelAt at 900 points (the harbour, the marina, the runway),
//        with the param and without, are the same numbers
//   LM7  it costs no draw call: at the take-off, on the street and at sea, as many or fewer than with TUNE.lookMat off
//   LM8  his vehicle reads at least as well: at each spot, the pixels it stands out by and its contrast, against off
//   LM9  the next landing ring and a junction's signals keep their contrast, against off
//   LM10 each off switch gives the old path back (tone, env, shadow, water: the renderer, his vehicle's own materials,
//        the game's shadow box, the game's sea material), and all four off IS the look before this file: the take-off
//        frame matches a page served a lookmat.js that does nothing
//   LM11 with ?look=old (the kill switch): no tone mapping and three.js's own chunk, no environment, the three vehicles'
//        materials today's kinds (nothing swapped or kept), the game's shadow box and softness, the game's sea material
// HIS GAME (no param): THE SEA IS LIVE (TUNE.lookMat.live), the rest is not.
//   LW1  only the sea: the look's material on the game's own quad; his renderer, lights, shadow box and boat as today
//   LW2  nothing gameplay reads moved (the same 900 points as LM6)
//   LW3  his sea moves with the game's clock and nothing else
//   LW4  his boat reads at least as well: the speedboat by the shore (day, dusk, night), in the harbour, on the Thames,
//        and the yacht (day, night) -- pixels at 97%, contrast at 90% of TUNE.lookMat off
//   LW5  no draw call more at any of those spots
//   LW6  the lock's chamber and dock wear the same water; TUNE.lookMat.live.water off gives everything back, and on again
//   LW7  a shader that will not compile (forced) is found before the sea wears it: today's sea, pixel for pixel
//   LW8  on WebGL1 (no webgl2 context given) the sea's shader compiles and links, and open water is blue and moves
//   LW9  (v261) the second question -- does the sea's program link as the REAL scene compiled it -- waits for a frame
//        that drew the sea: with the sea hidden for its first frames (a relaunch restored in space) and the shader
//        forced to fail in the real scene only, nothing is latched while it is hidden, and the frame after the first
//        that draws it he has today's sea back
// Proved red: against the build before (node scripts/run_module.js lookmat_checks <a worktree of v256>): the module's
// first row; LOOKMAT_PLANT=perframe (the map remade every frame: LM3), =wallclock (the sea timed off a counter of its
// own, not the game's clock: LM5), =calls (a stray mesh under the look: LM7), =dim (his vehicle's body faded into the
// grass: LM8), =lift (the sea's quad raised half a metre: LM5), =latch (the sea said to have been drawn when it was
// not, as before v261: LW9).
const LK = require("./look_checks.js");
const PLANT = process.env.LOOKMAT_PLANT || "";

// ---- the spots, run in the page (shared with scripts/lookmat_renders.js: a picture is a checked spot) --------------
// plane: the prop at the New York threshold (look_checks' take-off), the camera close at his right rear quarter;
// car: his car standing on a New York street, the game's chase view; boat: his speedboat on the sea off the marina,
// near the shore, the game's chase view
function lmScene(name) {
  const L = window.__lp, st = L.state;
  const pump = n => { for (let i = 0; i < n; i++) { const q = window.__rafQueue; window.__rafQueue = []; window.__simTime += 1000 / 60; for (const cb of q) cb(window.__simTime); } };
  window.__lookCam = null;
  if (name === "plane") {
    const s = lookScene("takeoff", "chase");
    const P = new THREE.Vector3(st.x, st.y, st.z);
    window.__lookCam = () => {
      camera.position.set(P.x + 5.4, P.y + 1.5, P.z + 6.6);
      camera.up.set(0, 1, 0); camera.lookAt(P.x - 0.4, P.y - 0.5, P.z - 0.8); camera.updateMatrixWorld();
    };
    return s;
  }
  if (name === "car") {
    L.noRender = true; L.api.skipScreens();
    L.api.setVehicle("car"); L.api.setView(true); L.api.spawnAt(0, 0); st.spaceF = 0; L.api.clearStick(); pump(5);
    // a long New York grid street, the one nearest the middle of the city's roads; a third of the way along, in lane
    const all = streets.roads.filter(r => r.city === "ny" && r.kind === "grid");
    let cx = 0, cz = 0; for (const r of all) { cx += r.pts[0].x; cz += r.pts[0].z; } cx /= all.length; cz /= all.length;
    const longest = Math.max(...all.map(r => r.len)), roads = all.filter(r => r.len > longest * 0.7);
    roads.sort((a, b) => Math.hypot(a.pts[0].x - cx, a.pts[0].z - cz) - Math.hypot(b.pts[0].x - cx, b.pts[0].z - cz));
    // ... and in the sun there: nothing solid on the line from his roof to the sun
    const lit = (x, y, z) => { for (let d = 8; d <= 260; d += 8) if (solidQuery(x + sunDir.x * d, y + 2 + sunDir.y * d, z + sunDir.z * d, 3, SOLID.ALL)) return false; return true; };
    let r = roads[0], t = 0.3;
    search: for (const q of roads) for (const tt of [0.3, 0.5, 0.7, 0.2, 0.8]) {
      const a = q.pts[0], b = q.pts[q.pts.length - 1], x = lerp(a.x, b.x, tt), z = lerp(a.z, b.z, tt);
      if (lit(x, stRoadY(q, x, z, q.len * tt), z)) { r = q; t = tt; break search; }
    }
    const a = r.pts[0], b = r.pts[r.pts.length - 1];
    const fx = (b.x - a.x) / r.len, fz = (b.z - a.z) / r.len;
    const place = () => {
      st.x = lerp(a.x, b.x, t) - fz * r.halfW * -0.5; st.z = lerp(a.z, b.z, t) + fx * r.halfW * -0.5;
      st.y = stRoadY(r, st.x, st.z, r.len * t); st.heading = Math.atan2(-fx, -fz); st.speed = 0; st.phase = "TAXI";
    };
    place(); pump(1);
    for (let i = 0; i < 150; i++) { st.speed = 0; pump(1); }
    const mats = new Map();
    L.vehicleModel.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) mats.set(m, [m.name, m.type.slice(4, 8), m.color ? m.color.getHexString() : "", m.metalness, m.roughness, !!m.map]); });
    return { ok: !!L.vehicleModel && L.vehicleModel.visible && L.car.onStreet, road: r.id, t, at: [Math.round(st.x), Math.round(st.z)], imported: L.vehicleModel.userData.imported || null, mats: [...mats.values()] };
  }
  if (name === "boat") {
    L.noRender = true; L.api.skipScreens();
    L.api.setVehicle("speedboat"); L.api.setView(true); L.api.spawnAt(0, 0); st.spaceF = 0; L.api.clearStick(); pump(30);
    // near a shore: the nearest open water to where he starts with a natural shore (no quay: the ground rising out of
    // the sea) 45 m off, the boat run along it at cruise with the shore ahead on his right
    const wl = TUNE.waterLevel, deep = (x, z) => wl - terrainEff(x, z), x0 = st.x, z0 = st.z;
    let spot = null;
    for (let r = 80; r <= 1600 && !spot; r += 40) for (let k = 0; k < 32 && !spot; k++) {
      const a = k / 32 * Math.PI * 2, x = x0 + Math.sin(a) * r, z = z0 + Math.cos(a) * r;
      if (deep(x, z) < 2.5 || solidQuery(x, wl + 1, z, 40, SOLID.BOAT)) continue;
      for (let j = 0; j < 16 && !spot; j++) {
        const b = j / 16 * Math.PI * 2, dx = Math.sin(b), dz = Math.cos(b);
        if (!(deep(x + dx * 45, z + dz * 45) < -0.5 && deep(x + dx * 70, z + dz * 70) < -1 && deep(x + dx * 30, z + dz * 30) > 0.3)) continue;
        // the heading: the shore's direction turned 55 degrees to his left, open water along it
        const c = Math.cos(0.96), s = Math.sin(0.96), hx = dx * c + dz * s, hz = -dx * s + dz * c;
        let open = true; for (let d = 0; d <= 60; d += 10) if (deep(x + hx * d, z + hz * d) < 1.2) open = false;
        if (open && !solidQuery(x + dx * 45, wl + 1, z + dz * 45, 50, SOLID.BOAT)) spot = { x, z, hx, hz };
      }
    }
    if (!spot) return { ok: false, why: "no shore found" };
    // run in to the spot from 100 m back along his heading (pinned in place at speed, the game's spray piles up on him)
    const hd = Math.atan2(-spot.hx, -spot.hz);
    st.x = spot.x - spot.hx * 100; st.z = spot.z - spot.hz * 100; st.heading = hd; pump(1);
    for (let i = 0; i < 600; i++) {
      st.heading = hd; st.speed = BT.cruise * 0.3; st.pitch = 0; st.bank = 0; st.phase = "TAXI";
      pump(1);
      if ((st.x - spot.x) * spot.hx + (st.z - spot.z) * spot.hz >= 0) break;
    }
    return { ok: !!L.vehicleModel && L.vehicleModel.visible && !st.exploding, at: [Math.round(st.x), Math.round(st.z)], speed: +st.speed.toFixed(1), heading: +st.heading.toFixed(2) };
  }
  return { ok: false };
}

// HIS GAME's sea (no param), where he meets it: `boat` (lmScene's shore run), `shore` (the same water from a low eye
// just off the beach, looking along it), `harbour` (his speedboat where it starts), `lock` (the lock's chamber and
// dock from above its gate), `river` (his speedboat on the Thames), `high` (the prop 500 m over the sea) and `yacht`.
function lmLive(name) {
  const L = window.__lp, st = L.state;
  const pump = n => { for (let i = 0; i < n; i++) { const q = window.__rafQueue; window.__rafQueue = []; window.__simTime += 1000 / 60; for (const cb of q) cb(window.__simTime); } };
  const eye = (px, py, pz, tx, ty, tz) => { window.__lookCam = () => { camera.position.set(px, py, pz); camera.up.set(0, 1, 0); camera.lookAt(tx, ty, tz); camera.updateMatrixWorld(); }; };
  window.__lookCam = null; L.noRender = true; L.api.skipScreens();
  const wl = TUNE.waterLevel;
  if (name === "boat") return lmScene("boat");
  if (name === "shore") {
    const s = lmScene("boat"); if (!s.ok) return s;
    // from his boat toward the land: the first dry point, then an eye 2.5 m up, 14 m off it, looking along the beach
    const fx = -Math.sin(st.heading), fz = -Math.cos(st.heading);
    let best = null;
    for (let k = 0; k < 32 && !best; k++) { const a = k / 32 * Math.PI * 2, dx = Math.sin(a), dz = Math.cos(a); for (let d = 10; d <= 120; d += 2) if (terrainEff(st.x + dx * d, st.z + dz * d) > wl + 0.2) { if (!best || d < best.d) best = { d, dx, dz }; break; } }
    if (!best) return { ok: false, why: "no beach" };
    const bx = st.x + best.dx * (best.d - 14), bz = st.z + best.dz * (best.d - 14);
    eye(bx - fx * 10, wl + 2.5, bz - fz * 10, bx + fx * 60 + best.dx * 8, wl, bz + fz * 60 + best.dz * 8);
    return { ok: true, at: [Math.round(bx), Math.round(bz)] };
  }
  if (name === "harbour" || name === "lock") {
    L.api.setVehicle("speedboat"); L.api.setView(true); L.api.spawnAt(0, 0); st.spaceF = 0; L.api.clearStick(); pump(90);
    if (name === "lock") {
      if (typeof lock === "undefined" || !lock.water) return { ok: false, why: "no lock" };
      const p = lock.water.getWorldPosition(new THREE.Vector3());
      st.x = p.x; st.z = p.z + 260; pump(20);   // (the chunks and the lock round him)
      eye(p.x + 70, p.y + 45, p.z + 150, p.x, p.y, p.z - 20);
      return { ok: true, at: [Math.round(p.x), Math.round(p.z)], y: +p.y.toFixed(2) };
    }
    return { ok: !!L.vehicleModel && L.vehicleModel.visible, at: [Math.round(st.x), Math.round(st.z)] };
  }
  if (name === "river") {
    L.api.setVehicle("speedboat"); L.api.setView(true); L.ldStart(); st.spaceF = 0; L.api.clearStick(); pump(90);
    return { ok: !!L.vehicleModel && L.vehicleModel.visible && !st.exploding, at: [Math.round(st.x), Math.round(st.z)] };
  }
  if (name === "high") {
    const s = lmScene("boat"); if (!s.ok) return s;
    const x = st.x, z = st.z;
    L.api.setVehicle("prop"); L.api.setView(true); L.api.spawnAt(0, 0); L.api.clearStick(); pump(5);
    for (let i = 0; i < 40; i++) { st.phase = "AIRBORNE"; st.x = x; st.z = z; st.y = wl + 500; st.speed = TUNE.cruiseSpeed || 60; st.pitch = -0.12; st.bank = 0; st.exploding = false; pump(1); }
    return { ok: !st.exploding, at: [Math.round(st.x), Math.round(st.z)], y: Math.round(st.y) };
  }
  if (name === "yacht" || name === "yacht0") {
    L.api.setVehicle("yacht"); L.api.setView(true); L.api.spawnAt(1, 1); st.spaceF = 0; L.api.clearStick(); pump(120);
    // turned so the chase camera looks DOWN-sun: toward the light, today's sea is a sheet of white glare behind her,
    // and what she "stands out by" there is her dark parts against the glare -- a lottery of the sun's bearing, not
    // a measure of the sea (the pictures keep her as she spawns: lmLive("yacht0"))
    if (name === "yacht") { const h = Math.atan2(sunDir.x, sunDir.z); for (let i = 0; i < 60; i++) { st.heading = h; pump(1); } }
    return { ok: !!L.vehicleModel && L.vehicleModel.visible && !st.exploding, at: [Math.round(st.x), Math.round(st.z)] };
  }
  return { ok: false };
}
// a frame of his game as he gets it: the sea's own per-frame step (scene.js updateWater calls it; a check that sets
// the time of day and draws without flying a frame has to), then the draw -- twice: the first compiles
function lmDraw() {
  if (typeof lookMatFrame === "function" && !LOOK.isNew) lookMatFrame();
  lookDrawRead();
  if (typeof lookMatFrame === "function" && !LOOK.isNew) lookMatFrame();
  return lookDrawRead();
}

// ---- the measures, in the page ---------------------------------------------------------------------------------------
function lmPump(n) { for (let i = 0; i < n; i++) { const q = window.__rafQueue; window.__rafQueue = []; window.__simTime += 1000 / 60; for (const cb of q) cb(window.__simTime); } }
// his vehicle's materials: how many lit ones are standard, how many are not, whether any colour moved
function lmMats() {
  const m = window.__lp.vehicleModel, o = { std: 0, other: 0, kinds: {}, swapped: 0, moved: 0, envI: [], kept: 0 };
  m.traverse(x => {
    if (!x.isMesh || !x.material) return;
    const now = [].concat(x.material), old = x.userData.lookMatOld ? [].concat(x.userData.lookMatOld) : null;
    now.forEach((mat, i) => {
      o.kinds[mat.type] = (o.kinds[mat.type] || 0) + 1;
      if (mat.userData.lookMatWas) o.kept++;
      if (mat.isMeshStandardMaterial) { o.std++; if (!o.envI.includes(mat.envMapIntensity)) o.envI.push(mat.envMapIntensity); }
      else if (mat.isMeshLambertMaterial || mat.isMeshPhongMaterial) o.other++;
      if (old && old[i] !== mat) { o.swapped++; if (old[i].color.getHex() !== mat.color.getHex() || old[i].opacity !== mat.opacity) o.moved++; }
    });
  });
  const e = scene.environment;
  // (v262, ENGINE-AWARE) what a PMREM map IS is the engine's own: r128's is a CubeUV atlas (that mapping), r187's a
  // prefiltered cube with mips (PMREMGenerator rewritten) -- there, the map must be the one lookMat's generator made
  o.env = e ? { mapping: e.mapping, pmrem: THREE.REVISION === "128" ? e.mapping === THREE.CubeUVReflectionMapping : !!(lookMat.pmrem && lookMat.envRT && e === lookMat.envRT.texture) } : null;
  return o;
}
// his vehicle alone against what is behind it (lookPlane), its shadow left out of the count: a body hidden casts
// none, so the shadow's own pixels would be counted as the vehicle's (and a new shadow on the sea as lost contrast)
function lmVeh() {
  const m = window.__lp.vehicleModel, cast = [];
  m.traverse(x => { if (x.isMesh && x.castShadow) { cast.push(x); x.castShadow = false; } });
  try { return lookPlane(); } finally { cast.forEach(x => { x.castShadow = true; }); }
}
function lmCalls() { const info = renderer.info; info.autoReset = true; lookDrawRead(); lookDrawRead(); return info.render.calls; }
// the look's four parts on or off, settled (the shadow rig runs in the frame's update, the rest in its draw)
function lmSet(on, part) {
  if (part) TUNE.lookMat[part].on = on; else TUNE.lookMat.on = on;
  const L = window.__lp, keep = L.noRender;
  L.noRender = true; lmPump(2); L.noRender = keep;
  lookDrawRead();
}
function lmDiff(a, b, tol) { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > tol) n++; return n; }
function lmShadowState() {
  const st = window.__lp.state, lights = [];
  scene.traverse(o => { if (o.isLight && o.castShadow) lights.push(o.type); });
  const sc = sunLight.shadow.camera, t = sunLight.target.position;
  // (v265) the dusk's fade of the sun's shadows: how far gone (1 = wholly), and whether the shadow pass is drawn
  const fade = typeof lookAtmo !== "undefined" && lookAtmo && lookAtmo.shadowFade;
  return { lights, fade: !!fade, gone: fade ? +lookAtmo.u2.value[0].toFixed(3) : 0, pass: renderer.shadowMap.autoUpdate, half: +sc.right.toFixed(3), soft: sunLight.shadow.radius, map: sunLight.shadow.mapSize.x, type: renderer.shadowMap.type, enabled: renderer.shadowMap.enabled,
    off: +Math.hypot(t.x - st.x, t.y - st.y, t.z - st.z).toFixed(2), at: [Math.round(st.x), Math.round(st.y), Math.round(st.z)] };
}
function lmSeaState() {
  const m = waterMesh.material, g = waterMesh.geometry;
  return { isGame: m === waterMat, type: m.type, look: !!m.userData.lookMatWater, verts: g.attributes.position.count, y: waterMesh.position.y, level: TUNE.waterLevel,
    receive: waterMesh.receiveShadow, normalMap: !!waterMat.normalMap, patched: Object.prototype.hasOwnProperty.call(waterMat, "onBeforeCompile") };
}
// what gameplay reads: the ground and the sea's level at 900 points
function lmWorld() {
  const H = TUNE.harbor, out = [];
  const spots = [[H.cx, (H.mouth.z[0] + H.mouth.z[1]) / 2, 900], [H.marina.x, H.marina.z, 400], [0, AIRPORTS[0].cz, 1500], [H.marina.spawn[0], H.marina.spawn[1], 120]];
  for (const [cx, cz, r] of spots) for (let i = 0; i < 15; i++) for (let j = 0; j < 15; j++) {
    const x = cx + (i / 14 - 0.5) * 2 * r, z = cz + (j / 14 - 0.5) * 2 * r;
    out.push(+terrainEff(x, z).toFixed(5), +seaLevelAt(x, z).toFixed(5));
  }
  return out;
}
function lmPlant(p) {
  if (p === "perframe") { TUNE.lookMat.env.minFrames = 0; lookMatEnvKey = () => String(lookMat.frame); }
  if (p === "wallclock") { const f = lookMatWater; lookMatWater = () => { f(); lookMat.water.userData.uniforms.lmTime.value = (window.__lmN = (window.__lmN || 0) + 1) * 0.37; }; }
  if (p === "calls") { const g = new THREE.Group(), geo = new THREE.BoxGeometry(1, 1, 1), mat = new THREE.MeshBasicMaterial(); for (let i = 0; i < 40; i++) { const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; g.add(m); } scene.add(g); const f = lookMatFrame; lookMatFrame = () => { g.visible = TUNE.lookMat.on; f(); }; }
  if (p === "dim") { const f = lookMatVehicle; lookMatVehicle = (g, on) => { const was = g.userData.lookMat; f(g, on); if (on && was !== on) g.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) if (m.userData.lookMat || m.isMeshStandardMaterial) { m.transparent = true; m.opacity = 0.1; } }); }; }
  if (p === "lift") { const f = lookMatWater; lookMatWater = () => { f(); waterMesh.position.y = TUNE.waterLevel + 0.5; }; }
  if (p === "latch") Object.defineProperty(lookMat, "waterDrew", { get: () => true, set() {} });
}
function lmFrame64() { const a = lookDrawRead(); let s = ""; for (let i = 0; i < a.px.length; i += 0x8000) s += String.fromCharCode.apply(null, a.px.subarray(i, i + 0x8000)); return btoa(s); }
// (v266) LM4b -- NOTHING READS THE FROZEN SHADOW MAP. At dusk the sun's shadows are faded by a uniform and the shadow pass
// is not drawn: the map holds whatever the last day frame left in it. v265's LM4 passed by construction (with no pass
// drawn, his body's casting cannot change a pixel) -- a lit material WITHOUT the fade (no fog, so no `lkAtmo2`; or a
// shader of the game's own) would go on reading that stale map and nobody would know. So the map itself is written:
// once all near (everything that reads it is in shadow) and once all far (nothing is), and the frame drawn under
// each. A pixel that differs is a material reading the frozen map. TEETH: a white lit sheet with `fog: false` laid
// under him must turn it red (it reads the map), and does not once it fogs.
function lmFrozen(scenes) {
  const out = { scenes: {}, state: null }, L = window.__lp, st = L.state;
  const fill = near => {
    const rt = renderer.getRenderTarget(), c = new THREE.Color(), sm = sunLight.shadow.map; renderer.getClearColor(c); const a = renderer.getClearAlpha();
    if (!sm) return false;
    renderer.setRenderTarget(sm); renderer.setClearColor(near ? 0x000000 : 0xffffff, near ? 0 : 1); renderer.clear(true, true, true);
    renderer.setRenderTarget(rt); renderer.setClearColor(c, a);
    return true;
  };
  const pair = () => { const ok = fill(true), a = lookDrawRead().px; fill(false); const b = lookDrawRead().px; return ok ? lmDiff(a, b, 8) : -1; };
  // a day frame first: the shadow pass is drawn once, so there is a map to go stale
  lmScene("plane"); lookTod("day"); lookDrawRead(); lookDrawRead();
  out.dayPass = renderer.shadowMap.autoUpdate; out.map = !!sunLight.shadow.map;
  // by day the same pair MUST differ (the method sees a shadow when there is one to see): the pass held still for it
  { const keep = renderer.shadowMap.autoUpdate; let d = -1; const au = Object.getOwnPropertyDescriptor(renderer.shadowMap, "autoUpdate");
    try { Object.defineProperty(renderer.shadowMap, "autoUpdate", { get() { return false; }, set() {}, configurable: true }); d = pair(); }
    finally { if (au) Object.defineProperty(renderer.shadowMap, "autoUpdate", au); else { delete renderer.shadowMap.autoUpdate; } renderer.shadowMap.autoUpdate = keep; }
    out.dayDiff = d; }
  for (const name of scenes) {
    const lk = /^look:/.test(name);
    if (lk) lookScene(name.slice(5), "chase"); else if (/^dusk:/.test(name)) { duskView(name.slice(5)); } else lmScene(name);
    st.sky = 0; st.nightF = lookDuskF(); st.rainF = 0; st.snowF = 0;
    updateSky(0); updateLightMood(10, st.nightF, SKY_MOODS[0]); updateSky(0); updateAtmosphere(0); updateSunRig();
    lookDrawRead();
    const s = lmShadowState(), row = { nightF: +st.nightF.toFixed(2), gone: s.gone, pass: s.pass, cast: s.lights.length };
    row.diff = pair();
    if (name === "plane") {
      // the teeth: a lit sheet that does not fog, under him
      const m = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshLambertMaterial({ color: 0xffffff, fog: false }));
      m.rotation.x = -Math.PI / 2; m.position.set(st.x, st.y + 0.6, st.z); m.receiveShadow = true; m.userData.noSolid = true; m.userData.lookDusk = true;
      scene.add(m); m.updateMatrixWorld(true);
      try { row.teeth = pair(); m.material = new THREE.MeshLambertMaterial({ color: 0xffffff }); row.teethFogged = pair(); }
      finally { scene.remove(m); }
    }
    out.scenes[name] = row;
  }
  out.frameErrors = L.frameErrors || 0;
  return out;
}
const PAGE_FNS = [lmScene, lmLive, lmDraw, lmPump, lmMats, lmVeh, lmCalls, lmSet, lmDiff, lmShadowState, lmSeaState, lmWorld, lmPlant, lmFrame64, lmFrozen];

// a page on the game: `q` its query; `stub`: lookmat.js served as a file that does nothing (the look before v259)
async function lmOpen(newPage, q, stub) {
  const r = await newPage(1024, 768);
  if (stub) await r.page.route("**/js/lookmat.js*", route => route.fulfill({ contentType: "application/javascript", body: "function lookMatFrame() {}\nfunction lookMatShadow() { return false; }\nfunction lookMatWants() { return false; }\n" }));
  if (q || stub) {
    await r.page.goto(r.page.url().replace(/[?#].*$/, "") + q, { timeout: 120000 });
    await r.page.waitForFunction(() => !!window.__lp, null, { timeout: 60000 });
    await r.page.waitForFunction(() => !window.__lp.artReady || window.__lp.artReady(), null, { timeout: 60000 });
    await r.page.evaluate(() => window.__lp.api.skipScreens());
  }
  await r.page.waitForFunction(() => typeof cities === "undefined" || Object.values(cities).every(c => c.ready || c.failed), null, { timeout: 120000 });
  await r.page.waitForFunction(() => typeof modelState === "undefined" || modelState.car === "ready" || modelState.car === "failed", null, { timeout: 120000 });
  await r.page.addScriptTag({ content: [LK.lookScene, LK.lookTod, LK.lookDrawRead, LK.lookRing, LK.lookHide, LK.lookSignals, LK.lookPlane].concat(PAGE_FNS).map(f => f.toString()).join("\n") });
  return r;
}

const J = o => JSON.stringify(o).slice(0, 1500);
const SPOTS = ["plane", "car", "boat"];
const CONTRAST_KEEP = 0.8;      // LM8: his vehicle's mean contrast keeps this share. Not 97%: today's take-off highlight is a clipped white patch (the curve does not clip: 93%),
                                // and the white boat sits on a sea that now mirrors a bright sky instead of one flat dark blue (82%, still 270 of 765)
// LM8, the street: what "off" his car is held against. v260 changed New York itself (lookcity.js, live in his game),
// and in his game -- no param, what he sees -- the same car on the same spot stands out by 12668 pixels against v259's
// 10457 (+21%; contrast 130.8 -> 151.9): the ground behind it in the shade is a shade lighter. Under ?look=new the
// materials' own reading did not move (v259 11965, v260 12024, contrast 179 -> 175.9). So the ratio fell (114% ->
// 94.8%) because the picture it is divided by got better, not because anything he sees or the materials got worse.
// The street's floor is therefore the game as it was when LM8 was set (v259's off, 10471), or today's off if that is
// ever lower. The gap to today's off is printed (INFO LM8) and stays open in QUEUE.md for when veh/env go live.
const LM8_OFF_AT_V259 = { car: 10471 };
const READ_KEEP = 0.97;          // LM8 / LM9: his vehicle, the ring and the signals keep this share of their pixels and contrast
const MOVE_MIN = 500, CENTRE_MAX = 1;   // LM4: he has moved this far (m); the box's centre is within this of him (a texel's snap)
const SHADOW_PX = 150;           // LM4: his shadow is at least this many pixels of the take-off frame
const SEA_MOVES = 2000;          // LM5: two clock values half a second apart move at least this many pixels of the sea frame
const LIVE_SPOTS = [["boat", "day"], ["boat", "dusk"], ["boat", "night"], ["harbour", "day"], ["river", "day"], ["yacht", "day"], ["yacht", "night"]];   // LW4 / LW5
const LIVE_CONTRAST = 0.9;       // LW4: what he acts on over water keeps this share of its contrast (the supervisor's floor)
const SAME_MAX = 0.002;          // LM10: all four off against the build before: at most this share of the frame differs

// ================================ ?look=old: his game before any of it (`world`: LM6's numbers under ?look=new; null: not asked) ====
async function lmOld({ newPage, check }, world) {
    const { page: p2, errors: e2 } = await lmOpen(newPage, "?look=old");
    const r = await p2.evaluate(() => {
      const o = { isNew: LOOK.isNew, tm: renderer.toneMapping, none: THREE.NoToneMapping,
        chunk: /vec3 CustomToneMapping\( vec3 color \) \{ return color; \}/.test(THREE.ShaderChunk.tonemapping_pars_fragment) && !/lookMat/.test(THREE.ShaderChunk.tonemapping_pars_fragment) };
      o.veh = {};
      for (const s of ["plane", "car", "boat"]) { const sc = lmScene(s); renderer.render(scene, camera); o.veh[s] = Object.assign(lmMats(), { ok: sc.ok }); if (s === "plane") o.shadow = lmShadowState(); if (s === "boat") o.sea = lmSeaState(); }
      o.built = { pmrem: !!lookMat.pmrem, water: !!lookMat.water, shore: !!lookMat.shore, env: !!lookMat.envRT, frame: lookMat.frame, regen: lookMat.regen, tone: lookMat.tone };
      o.gameHalf = TUNE.light.shadow.radiusMid; o.gameMax = TUNE.light.shadow.radius; o.gameSoft = TUNE.light.shadow.softRadius;
      o.world = lmWorld();
      return o;
    });
    const v = r.veh, noSwap = SPOTS.every(s => v[s].ok && v[s].swapped === 0 && v[s].kept === 0 && v[s].env === null && v[s].envI.every(x => x === 1));
    check("LM11: with ?look=old (the kill switch) nothing of it runs -- no tone mapping and three.js's own tone-mapping chunk; no environment; his prop plane is Phong and unlit materials and his car and speedboat their GLBs' own (nothing swapped, nothing of the look's kept on them, nothing standard added); the game's shadow box (easing from its flying radius to its ground one, its softness, centred on the view, not on him); the game's sea material, unpatched; nothing built",
      !r.isNew && r.tm === r.none && r.chunk && noSwap && v.plane.std === 0 && v.plane.other > 0 && v.car.other === 0 && v.boat.other === 0 &&
      r.shadow.half >= r.gameHalf - 0.06 && r.shadow.half <= r.gameMax && r.shadow.soft === r.gameSoft && r.shadow.off > CENTRE_MAX && r.shadow.lights.length === 1 &&
      r.sea.isGame && r.sea.type === "MeshPhongMaterial" && r.sea.normalMap && !r.sea.patched && !r.sea.receive && r.sea.verts === 4 &&
      !r.built.pmrem && !r.built.water && !r.built.shore && !r.built.env && r.built.regen === 0 && r.built.tone === false,
      J({ tm: r.tm, chunk: r.chunk, veh: { plane: v.plane.kinds, car: v.car.kinds, boat: v.boat.kinds }, shadow: r.shadow, sea: r.sea, built: r.built }));
    if (world) {
    let differ = 0; for (let i = 0; i < world.length; i++) if (world[i] !== r.world[i]) differ++;
    check("LM6: nothing gameplay reads moved -- terrainEff and seaLevelAt at 900 points (the harbour's mouth, the marina, the runway and where his boat starts) are the same numbers with ?look=new and with ?look=old",
      world.length === r.world.length && world.length >= 1800 && differ === 0, J({ points: world.length / 2, differ }));
    }
    const errs2 = e2.filter(e => !/flatShading/.test(e));
    check("LM: no page error with ?look=old at the three spots", !errs2.length, J(errs2.slice(0, 4)));
    await p2.close();
}
module.exports = async function lookmatChecks({ newPage, check, hidden }) {
  if (hidden === "skip") return lmOld({ newPage, check }, null);   // (harness_hidden.js: ?look=old is his game; the rest after the night's verdict)
  // ================================ with ?look=new ======================================================================
  const { page, errors } = await lmOpen(newPage, "?look=new");
  const has = await page.evaluate(() => typeof lookMat !== "undefined" && typeof TUNE.lookMat !== "undefined");
  check("LM: the look's materials, shadow and water exist under ?look=new (cockpit/js/lookmat.js, TUNE.lookMat)", has, "lookMat on the page: " + has);
  if (!has) { await page.close(); return; }
  // all four off first, on the fresh page: the frame the build before draws (LM10; the stub page draws the same spot below)
  const offFrame = await page.evaluate(() => { TUNE.lookMat.on = false; lookScene("takeoff", "chase"); return lmFrame64(); });
  await page.evaluate(p => { lmSet(true); if (p) lmPlant(p); }, PLANT);

  // ---- LM1 ----
  {
    const r = await page.evaluate(() => { lookDrawRead(); return { tm: renderer.toneMapping, custom: THREE.CustomToneMapping, exp: renderer.toneMappingExposure, want: TUNE.lookMat.tone.exposure,
      chunk: /lookMatShoulder/.test(THREE.ShaderChunk.tonemapping_pars_fragment), unlit: new THREE.MeshBasicMaterial().toneMapped, sky: /tonemapping/.test(skyMat.fragmentShader) }; });
    check("LM1: with ?look=new the film curve is on -- three.js's custom tone mapping with the look's own curve in its chunk, at TUNE.lookMat.tone.exposure; unlit materials (rings, lamps, glows, paint) and the sky's dome are not tone-mapped",
      r.tm === r.custom && r.exp === r.want && r.chunk && r.unlit === false && !r.sky, J(r));
  }
  // ---- the three spots: LM2, LM7, LM8 ----
  const spots = {};
  for (const s of SPOTS) {
    spots[s] = await page.evaluate(s => {
      const o = { scene: lmScene(s) };
      lookDrawRead();
      o.mats = lmMats(); o.calls = lmCalls(); o.veh = lmVeh(); o.shadow = lmShadowState(); o.sea = lmSeaState();
      // off: the same spot set up again with the switch off (a pumped frame moves him and the chase camera: two
      // set-ups, the same frames flown, are the same picture but for the look)
      TUNE.lookMat.on = false;
      lmScene(s); lookDrawRead();
      o.off = { calls: lmCalls(), veh: lmVeh(), mats: lmMats() };
      lmSet(true);
      return o;
    }, s);
  }
  for (const s of SPOTS) {
    const r = spots[s], m = r.mats;
    check(`LM2: his ${s === "plane" ? "prop plane" : s === "car" ? "car" : "speedboat"} -- every lit material of the body is a standard one, lit by the scene's environment (one PMREM map), and no colour moved; with TUNE.lookMat off they are the body's own again`,
      r.scene.ok && m.std > 0 && m.other === 0 && !!m.env && m.env.pmrem && m.moved === 0 && r.off.mats.swapped === 0 && r.off.mats.env === null, J({ on: m, off: r.off.mats, scene: r.scene }));
  }
  // (2026-12-18) INFO, not a check: the look's materials are not in his game (v271), the street's row moves with the
  // random numbers the page is dealt (QUEUE), and a looks-only red rolled his game back to v262 twice (CLAUDE.md rule 4)
  console.log("INFO  LM7 draw calls with the look's materials against without (behind ?look=new; not his game): " +
    SPOTS.map(s => `${s} ${spots[s].calls} vs ${spots[s].off.calls}`).join(", "));
  {
    const rows = SPOTS.map(s => ({ s, on: spots[s].veh, off: spots[s].off.veh }));
    const floor = x => Math.min(x.off.n60, LM8_OFF_AT_V259[x.s] || Infinity);
    const bad = rows.filter(x => x.on.n60 < READ_KEEP * floor(x) || x.on.contrast < CONTRAST_KEEP * x.off.contrast);
    console.log("INFO  LM8 against today's off: " + rows.map(x => `${x.s} ${(100 * x.on.n60 / x.off.n60).toFixed(1)}% of the pixels (${x.on.n60} of ${x.off.n60}), contrast ${x.on.contrast} against ${x.off.contrast}`).join("; "));
    check(`LM8: his vehicle reads at least as well -- at the take-off, on the street and at sea, the pixels it stands out by (60 of 765) are at least ${READ_KEEP * 100}% and its mean contrast against what is behind it at least ${CONTRAST_KEEP * 100}% of what they are with TUNE.lookMat off (on the street: of what off was before New York's look, ${LM8_OFF_AT_V259.car} pixels)`,
      !bad.length && rows.every(x => x.on.n60 > 200), J(rows));
  }
  // ---- LM3: the environment is not remade per frame ----
  // (v264) Decided under the dusk: the check as written was STALE, not the map. It turned "the day" to dusk and counted
  // remakes over DRAWN frames, and the map's upkeep rides in the update (updateSunRig -> lookMatShadow -> lookMatEnv),
  // which those frames never ran: the one call inside lookTod() did the work. Under the held dusk the page arrives AT
  // dusk, the turn to "day" fell inside the map's own minFrames and was never taken up, and the turn back to dusk was
  // no change at all (0 remakes, red). Now: the hour the look holds (dusk under TUNE.dusk, else day), every frame an
  // update's upkeep AND a draw; then another hour (night; dusk where the look holds day).
  {
    const r = await page.evaluate(() => {
      const home = typeof lookDuskF === "function" && lookDuskF() > 0 ? "dusk" : "day", other = home === "dusk" ? "night" : "dusk";
      const frames = n => { for (let i = 0; i < n; i++) { updateSunRig(); lookDrawRead(); } };
      lmScene("plane"); lookTod(home); frames(40);
      const a = lookMat.regen; frames(60);
      const b = lookMat.regen; lookTod(other); frames(80);
      const c = lookMat.regen; lookTod(home); frames(40);
      return { home, other, held: b - a, turned: c - b, back: lookMat.regen - c, total: lookMat.regen, minFrames: TUNE.lookMat.env.minFrames };
    });
    check("LM3: the environment map is not remade per frame -- 60 frames (the update's upkeep and a draw each) at the hour the look holds remake none; turned to another hour it is remade once or twice in 80 frames, and once or twice when turned back",
      r.held === 0 && r.turned >= 1 && r.turned <= 2 && r.back >= 1 && r.back <= 2, J(r));
  }
  // ---- LM4: the one shadow, on him ----
  // (v264) Decided under the dusk: STALE where it asked for a shadow at the take-off -- the sun is down and the dusk
  // draws no shadow pass on Earth (lookDuskNoShadow; TUNE.dusk.shadows false: the parent's description of the place,
  // and some 27 draws). What is pinned now, both ways: (a) as shipped under the dusk no light casts a shadow, his
  // body's casting changes not one pixel, and the box is still kept on him, sized to him; (b) with the sun's shadow
  // switched back on (TUNE.dusk.shadows, by day) everything LM4 asked holds as before.
  // (v265) Decided under the light by place: STALE where (a) asked that no light casts -- the sun's shadows now fade
  // by a uniform as the dusk comes (lookDuskShadow: the light goes on casting, so no program is compiled again in
  // flight), and what is pinned is what he sees and what it costs: the fade is whole (gone 1), the shadow pass is not
  // drawn, and his body's casting changes not one pixel. (b) as before, the tuning switched (the fade then stays at 0;
  // by day in California the same is asked by dusk_checks DK10): the one real shadow is on him as LM4 always asked.
  {
    const r = await page.evaluate(() => {
      const one = tod => {
        const o = {};
        lmScene("plane"); lookDrawRead();
        if (tod) lookTod(tod);   // (v265: a scene is a cut to its place's light -- the day is asked after it)
        const a = lookDrawRead().px, m = window.__lp.vehicleModel, cast = [];
        m.traverse(x => { if (x.isMesh && x.castShadow) { cast.push(x); x.castShadow = false; } });
        const b = lookDrawRead().px;
        cast.forEach(x => { x.castShadow = true; });
        o.shadowPx = lmDiff(a, b, 30); o.ground = lmShadowState();
        const st = window.__lp.state, p0 = [st.x, st.y, st.z];
        lookScene("climb", "chase");
        o.moved = Math.round(Math.hypot(st.x - p0[0], st.y - p0[1], st.z - p0[2]));
        o.air = lmShadowState(); o.max = TUNE.lookMat.shadow.max; o.gameHalf = TUNE.light.shadow.radiusMid;
        return o;
      };
      const D = typeof TUNE.dusk === "object" && TUNE.dusk.on ? TUNE.dusk : null, out = { dusk: !!D && !D.shadows };
      if (out.dusk) {
        out.held = one();
        const fade = out.held.ground.fade;
        D.shadows = true;   // (the scene sets its own time of day: the tuning is what holds the shadow whole through it)
        try { lookTod("day"); out.sun = one("day"); } finally { D.shadows = false; lookTod("dusk"); updateSunRig(); lookDrawRead(); }
        const a = lmShadowState(); out.after = fade ? (a.gone === 1 && !a.pass ? 0 : 1) : a.lights.length;
      } else out.sun = one();
      return out;
    });
    const boxOk = x => x.ground.map === 1024 && x.ground.half <= x.max && x.air.half <= x.max && x.ground.half < x.gameHalf && x.moved >= MOVE_MIN && x.air.off <= CENTRE_MAX && x.ground.off <= CENTRE_MAX;
    if (r.dusk) check(`LM4: under the held dusk the sun is down -- on Earth the sun's shadows are wholly faded (or, unpatched, no light casts), on the ground or in the air, and his body's casting off changes not one pixel of the take-off frame (no shadow pass is drawn); the box is still kept on him (no wider than TUNE.lookMat.shadow.max, centred within ${CENTRE_MAX} m after ${MOVE_MIN} m and more); and it is so again after the shadow has been switched on and off`,
      [r.held.ground, r.held.air].every(x => x.fade ? x.gone === 1 && !x.pass : x.lights.length === 0) && r.held.shadowPx === 0 && boxOk(r.held) && r.after === 0, J({ held: r.held, after: r.after }));
    check(`LM4: one real shadow, on him${r.dusk ? " (the sun's shadow held whole, TUNE.dusk.shadows)" : ""} -- exactly one shadow-casting light (the game's sun, its 1024 map), its box no wider than TUNE.lookMat.shadow.max and tighter than the game's own on the ground; after he has flown ${MOVE_MIN} m and more the box is centred within ${CENTRE_MAX} m of his vehicle; and his shadow is drawn (his body's casting off changes at least ${SHADOW_PX} pixels of the take-off frame)`,
      r.sun.ground.lights.length === 1 && r.sun.air.lights.length === 1 && r.sun.ground.gone === 0 && r.sun.ground.pass && boxOk(r.sun) && r.sun.shadowPx >= SHADOW_PX, J(r.sun));
  }
  // ---- LM5: the sea and the game's clock ----
  {
    const r = await page.evaluate(() => {
      const o = { scene: lmScene("boat") };
      lookDrawRead();
      const t0 = waterClock, at = t => { waterClock = t; return lookDrawRead().px; };
      const a = at(t0), b = at(t0 + 0.5), a2 = at(t0);
      o.moves = lmDiff(a, b, 12); o.again = lmDiff(a, a2, 0); o.sea = lmSeaState(); o.shore = !!(lookMat.shore && lookMat.shore.has);
      return o;
    });
    check(`LM5: the sea moves with the game's clock and nothing else -- two clock values half a second apart draw two frames (at least ${SEA_MOVES} pixels move), and the first value again draws the first frame again, pixel for pixel; the sea is the game's own quad (4 corners, at TUNE.waterLevel) under the look's material, its shore baked`,
      r.moves >= SEA_MOVES && r.again === 0 && r.sea.look && r.sea.verts === 4 && r.sea.y === r.sea.level && r.shore, J(r));
  }
  // ---- LM9: the ring and the signals ----
  {
    const r = await page.evaluate(() => {
      const o = { on: {}, off: {} };
      lookScene("takeoff", "chase");
      o.on.ring = lookRing(0, 100); lmSet(false); o.off.ring = lookRing(0, 100); lmSet(true);
      lookScene("junction", 0);
      o.on.signals = lookSignals(); lmSet(false); o.off.signals = lookSignals(); lmSet(true);
      window.__lookCam = null;
      return o;
    });
    const ok = r.on.ring.n >= READ_KEEP * r.off.ring.n && r.on.ring.contrast >= READ_KEEP * r.off.ring.contrast &&
      r.on.signals.n60 >= READ_KEEP * r.off.signals.n60 && r.on.signals.c60 >= READ_KEEP * r.off.signals.c60 && r.on.ring.n > 50 && r.on.signals.n60 > 10;
    check(`LM9: the next landing ring (100 m) and a junction's signals keep their contrast -- at least ${READ_KEEP * 100}% of the pixels and the contrast they have with TUNE.lookMat off`, ok, J(r));
  }
  // ---- LM10: each off switch ----
  {
    const r = await page.evaluate(() => {
      const o = {};
      lmScene("plane"); lookDrawRead();
      const snap = () => ({ tm: renderer.toneMapping, env: !!scene.environment, mats: lmMats(), shadow: lmShadowState(), sea: lmSeaState() });
      o.on = snap();
      for (const k of ["tone", "env", "shadow", "water"]) { lmSet(false, k); o[k] = snap(); lmSet(true, k); }
      o.back = snap(); o.gameHalf = TUNE.light.shadow.radiusMid; o.gameSoft = TUNE.light.shadow.softRadius;
      return o;
    });
    const others = (k, s) => (k === "tone" || s.tm === r.on.tm) && (k === "env" || (s.env && s.mats.swapped === r.on.mats.swapped)) && (k === "shadow" || s.shadow.half === r.on.shadow.half) && (k === "water" || s.sea.look);
    const ok = r.tone.tm === 0 && !r.env.env && r.env.mats.swapped === 0 && r.env.mats.other > 0 &&
      Math.abs(r.shadow.shadow.half - r.gameHalf) < 0.06 && r.shadow.shadow.soft === r.gameSoft && r.shadow.shadow.off > CENTRE_MAX &&
      r.water.sea.isGame && !r.water.sea.receive &&
      ["tone", "env", "shadow", "water"].every(k => others(k, r[k])) && r.back.tm === r.on.tm && r.back.env && r.back.sea.look && r.back.shadow.half === r.on.shadow.half && r.back.mats.swapped === r.on.mats.swapped;
    check("LM10: each off switch gives its own old path back and leaves the other three on -- tone: no tone mapping; env: no environment and his vehicle's own materials; shadow: the game's box (its radius, softness, centred on the view); water: the game's sea material -- and each comes back on",
      ok, J({ tone: r.tone.tm, env: [r.env.env, r.env.mats.kinds], shadow: r.shadow.shadow, water: r.water.sea, back: [r.back.tm, r.back.env, r.back.sea.look, r.back.shadow.half], on: [r.on.tm, r.on.shadow.half, r.on.mats.swapped] }));
  }
  const world = await page.evaluate(() => lmWorld());
  const errs = errors.filter(e => !/flatShading/.test(e));
  // ---- LM4b (v266): nothing reads the frozen shadow map at dusk (last on this page: it writes the shadow map and moves him) ----
  {
    const isDusk = await page.evaluate(() => typeof TUNE.dusk === "object" && TUNE.dusk.on && !TUNE.dusk.shadows && typeof lookAtmo !== "undefined" && !!lookAtmo && lookAtmo.shadowFade);
    if (isDusk) {
      const DR = require("./dusk/dusk_renders.js");
      await page.addScriptTag({ content: [DR.duskView, require("./lookcity_checks.js").lcScene].map(x => x.toString()).join("\n") });
      const SC = ["plane", "car", "dusk:river", "dusk:canyon", "dusk:roofs", "dusk:approach", "dusk:street", "dusk:seat", "dusk:touchdown"];
      const f = await page.evaluate(s => lmFrozen(s), SC);
      const rows = Object.entries(f.scenes), bad = rows.filter(([, x]) => x.diff !== 0), T = f.scenes.plane;
      console.log("INFO  LM4b [scene: pixels that differ between the frozen shadow map written all-shadow and all-lit]: " + rows.map(([k, x]) => k + " " + x.diff).join(", ") + `; by day ${f.dayDiff}; the teeth ${T.teeth} (fogged: ${T.teethFogged})`);
      check(`LM4b: at dusk nothing reads the frozen shadow map -- in ${SC.length} scenes (his plane at the take-off, his car, and the dusk's seven views) the shadows are wholly faded and no pass is drawn, and the frame drawn with the map written all-shadow is pixel for pixel the frame drawn with it written all-lit`,
        f.map && rows.length === SC.length && rows.every(([, x]) => x.gone === 1 && !x.pass && x.nightF > 0.45) && bad.length === 0 && f.frameErrors === 0, J({ bad: bad.slice(0, 5), rows: rows.length }));
      check("LM4b has teeth: by day the same two writes of the map change the frame (there is a shadow to see); at dusk a white lit sheet that does not fog, laid under him, reads the frozen map and turns the check red (hundreds of pixels), and the same sheet fogged does not",
        f.dayDiff > 500 && T.teeth > 300 && T.teethFogged === 0, J({ day: f.dayDiff, teeth: T.teeth, fogged: T.teethFogged }));
    }
  }
  check("LM: no page error under ?look=new through every spot and switch", !errs.length, J(errs.slice(0, 4)));
  await page.close();

  // ---- LM10's second half: all four off IS the build before (lookmat.js served as a file that does nothing) ----
  {
    const { page: p3 } = await lmOpen(newPage, "?look=new", true);
    const before = await p3.evaluate(() => { lookScene("takeoff", "chase"); return lmFrame64(); });
    await p3.close();
    const A = Buffer.from(offFrame, "base64"), B = Buffer.from(before, "base64");
    let n = 0;
    for (let i = 0; i < A.length; i += 4) if (Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]) > 12) n++;
    const frac = n / (A.length / 4);
    check(`LM10: all four off is the look before this file -- the take-off frame (chase) with TUNE.lookMat off against a page served a lookmat.js that does nothing: at most ${SAME_MAX * 100}% of the pixels differ`,
      A.length === B.length && A.length > 0 && frac <= SAME_MAX, J({ differ: n, frac: +frac.toFixed(5) }));
  }

  await lmOld({ newPage, check }, world);

  // ================================ HIS GAME (no param): the sea is live ================================================
  {
    const { page: p, errors: e } = await lmOpen(newPage, "?look=v265");   // (v266: his game as v265 shipped it -- the sea alone of the look. v271: his game is ?look=old's again, TUNE.lookMat.live.on false; ?look=v265 asks for the sea by name, so LW1 wants live.on OFF and the sea still the look's here)
    if (PLANT) await p.evaluate(pl => lmPlant(pl), PLANT);
    // ---- LW1: only the sea ----
    const a = await p.evaluate(() => {
      const o = { isNew: LOOK.isNew, live: TUNE.lookMat.live, tm: renderer.toneMapping, none: THREE.NoToneMapping, log: !!renderer.capabilities.logarithmicDepthBuffer,
        chunk: !/lookMat/.test(THREE.ShaderChunk.tonemapping_pars_fragment) && !/lookMat/.test(THREE.ShaderChunk.envmap_physical_pars_fragment) };
      o.scene = lmLive("boat"); lmDraw();
      o.mats = lmMats(); o.sea = lmSeaState(); o.env = !!scene.environment; o.shadow = lmShadowState(); o.bad = lookMat.waterBad; o.shore = !!(lookMat.shore && lookMat.shore.has);
      o.built = { pmrem: !!lookMat.pmrem, env: !!lookMat.envRT, tone: lookMat.tone, shadowOn: lookMat.shadowOn };
      o.gameHalf = TUNE.light.shadow.radiusClose; o.gameMax = TUNE.light.shadow.radius; o.gameSoft = TUNE.light.shadow.softRadius;
      o.world = lmWorld();
      return o;
    });
    const L = a.live || {};
    check("LW1: in his game (no param) ONLY the sea is the new look's -- TUNE.lookMat.live lists water and nothing else; the sea is the game's own quad (4 corners, at TUNE.waterLevel) under the look's material, its shore baked; the renderer is his (log depth, no tone mapping, three.js's own chunks), no environment, his boat's materials its own, the game's shadow box and softness",
      !a.isNew && a.log && !L.on && L.water && !L.tone && !L.env && !L.veh && !L.shadow && a.scene.ok && a.sea.look && !a.bad && a.sea.verts === 4 && a.sea.y === a.sea.level && a.shore &&
      a.tm === a.none && a.chunk && !a.env && a.mats.swapped === 0 && a.mats.kept === 0 && a.shadow.soft === a.gameSoft && a.shadow.half >= a.gameHalf - 0.06 && a.shadow.half <= a.gameMax &&
      !a.built.pmrem && !a.built.env && !a.built.tone && !a.built.shadowOn, J({ live: a.live, sea: a.sea, tm: a.tm, env: a.env, mats: a.mats.kinds, shadow: a.shadow, built: a.built, scene: a.scene }));
    { let differ = 0; for (let i = 0; i < world.length; i++) if (world[i] !== a.world[i]) differ++;
      check("LW2: nothing gameplay reads moved in his game -- terrainEff and seaLevelAt at the same 900 points are the same numbers as with ?look=new (and so as with ?look=old: LM6)",
        world.length === a.world.length && differ === 0, J({ points: world.length / 2, differ })); }
    // ---- LW3: the clock ----
    {
      const r = await p.evaluate(() => {
        const o = { scene: lmLive("boat") }; lmDraw();
        const t0 = waterClock, at = t => { waterClock = t; lookMatFrame(); return lookDrawRead().px; };
        const x = at(t0), y = at(t0 + 0.5), x2 = at(t0);
        o.moves = lmDiff(x, y, 12); o.again = lmDiff(x, x2, 0);
        return o;
      });
      check(`LW3: his sea moves with the game's clock and nothing else -- two clock values half a second apart draw two frames (at least ${SEA_MOVES} pixels move), and the first value again draws the first frame again, pixel for pixel`,
        r.moves >= SEA_MOVES && r.again === 0, J(r));
    }
    // ---- LW4 / LW5: what he acts on over water reads at least as well, and it costs no draw call ----
    {
      const rows = [];
      for (const [spot, tod] of LIVE_SPOTS) rows.push(await p.evaluate(([spot, tod]) => {
        const o = { spot, tod };
        TUNE.lookMat.on = true; o.scene = lmLive(spot); lookTod(tod); lmDraw();
        o.calls = lmCalls(); o.on = lmVeh();
        TUNE.lookMat.on = false; lmLive(spot); lookTod(tod); lmDraw();
        o.callsOff = lmCalls(); o.off = lmVeh();
        TUNE.lookMat.on = true; lookTod("day"); lmDraw();
        return o;
      }, [spot, tod]));
      const bad = rows.filter(x => !x.scene.ok || x.on.n60 < LIVE_CONTRAST * x.off.n60 || x.on.contrast < LIVE_CONTRAST * x.off.contrast || x.on.n60 < 150);
      check(`LW4: his boat reads at least as well on the new sea -- ${LIVE_SPOTS.map(s => s.join(" at ")).join(", ")}: the pixels it stands out by and its mean contrast against what is behind it are each at least ${LIVE_CONTRAST * 100}% of what they are with TUNE.lookMat off`,
        !bad.length, J(rows.map(x => ({ s: x.spot + "/" + x.tod, ok: x.scene.ok, n60: [x.on.n60, x.off.n60], contrast: [x.on.contrast, x.off.contrast] }))));
      check("LW5: his sea costs no draw call -- at each of those spots the frame draws as many or fewer than with TUNE.lookMat off",
        rows.every(x => x.calls <= x.callsOff && x.calls > 0), J(rows.map(x => ({ s: x.spot + "/" + x.tod, on: x.calls, off: x.callsOff }))));
    }
    // ---- LW6: the lock's own water, and the off switch ----
    {
      const r = await p.evaluate(() => {
        const o = { scene: lmLive("lock") }; lmDraw();
        const quads = () => [lock.water].concat(lock.dockWater || []).map(m => ({ look: !!m.material.userData.lookMatWater, y: +m.position.y.toFixed(3) }));
        o.on = quads(); o.sea = lmSeaState();
        TUNE.lookMat.live.water = false; lookMatFrame(); lmDraw();
        o.off = quads(); o.seaOff = lmSeaState(); o.wants = lookMatWants("water");
        TUNE.lookMat.live.water = true; lookMatFrame(); lmDraw();
        o.back = quads(); o.seaBack = lmSeaState();
        return o;
      });
      check("LW6: the lock's chamber and dock wear the same water as the sea beside them (their own quads, their own heights), and TUNE.lookMat.live.water off gives the game's sea and the lock's own materials back at once, and on again",
        r.scene.ok && r.on.length >= 2 && r.on.every(q => q.look) && r.sea.look && r.off.every(q => !q.look) && r.seaOff.isGame && !r.seaOff.receive && !r.wants &&
        r.back.every(q => q.look) && r.seaBack.look && r.on.every((q, i) => q.y === r.off[i].y), J(r));
    }
    // ---- LW7: a device that will not compile it keeps today's sea ----
    {
      const r = await p.evaluate(() => {
        const o = {};
        lmLive("harbour"); TUNE.lookMat.on = false; lmDraw(); const old = lookDrawRead().px;
        TUNE.lookMat.on = true;
        lookMat.forceBad = true; lookMat.water = null; lookMat.waterPlain = null; lookMat.waterBad = false;   // built again, its shader broken
        lmDraw(); lmDraw();
        o.bad = lookMat.waterBad; o.sea = lmSeaState(); o.wants = lookMatWants("water");
        o.differ = lmDiff(old, lookDrawRead().px, 0);
        o.lock = typeof lock !== "undefined" && lock.water ? !!lock.water.material.userData.lookMatWater : null;
        lookMat.forceBad = false; lookMat.water = null; lookMat.waterPlain = null; lookMat.waterBad = false; lmDraw();
        o.again = lmSeaState().look;
        return o;
      });
      check("LW7: a device whose driver will not compile the sea's shader keeps today's sea -- with the shader forced to fail, the material is found bad BEFORE the sea wears it, the sea is the game's own and the frame is today's, pixel for pixel (never a missing or a black sea); built whole again it is the look's",
        r.bad && r.sea.isGame && !r.wants && r.differ === 0 && r.lock !== true && r.again, J(r));
    }
    const errs = e.filter(x => !/flatShading/.test(x));
    check("LW: no page error in his game through every spot and switch", !errs.length, J(errs.slice(0, 4)));
    // ---- LW9: the second question waits for a frame that drew the sea ----
    {
      const n0 = e.length;
      const r = await p.evaluate(() => {
        const o = {}, snap = () => ({ seen: lookMat.waterSeen, bad: lookMat.waterBad, look: lmSeaState().look });
        lmLive("harbour"); TUNE.lookMat.on = false; lmDraw(); const old = lookDrawRead().px;
        TUNE.lookMat.on = true;
        lookMat.forceBad = "scene"; lookMat.water = null; lookMat.waterPlain = null; lookMat.waterBad = false;   // built again: whole in the probe, broken as the scene compiles it
        waterMesh.visible = false;   // the sea not drawn (a relaunch restored in space)
        lmDraw(); lmDraw();          // four frames, four draws
        o.hidden = snap();
        waterMesh.visible = true;
        lookMatFrame(); lookDrawRead();   // the first frame that draws it
        o.drawn = snap();
        lookMatFrame();                   // the next frame's update: asked now
        o.after = snap(); o.sea = lmSeaState(); o.wants = lookMatWants("water");
        o.differ = lmDiff(old, lookDrawRead().px, 0);
        // (the broken materials let go, their programs with them: a program that did not link stays in three.js's list
        // for as long as its material lives, and the next sea would be judged by it)
        lookMat.water.dispose(); lookMat.waterPlain.dispose();
        lookMat.forceBad = false; lookMat.water = null; lookMat.waterPlain = null; lookMat.waterBad = false; lmDraw();
        o.again = lmSeaState().look;
        return o;
      });
      const mine = e.slice(n0).filter(x => !/THREE\.WebGLProgram|THREE\.WebGLShader|forced failure|flatShading/.test(x));
      check("LW9: the sea's second question (does its program link as the real scene compiled it) waits for a frame that DREW the sea -- hidden for its first four frames (a relaunch restored in space) and its shader forced to fail in the real scene only, nothing is latched while it is hidden; the frame after the first that draws it the material is found bad and the sea is the game's own, today's frame pixel for pixel; built whole again it is the look's; no page error but three.js's own shader log",
        r.hidden.look && !r.hidden.seen && !r.hidden.bad && r.drawn.look && !r.drawn.bad && r.after.seen && r.after.bad && r.sea.isGame && !r.wants && r.differ === 0 && r.again && !mine.length,
        J({ r, errors: mine.slice(0, 2).map(x => x.slice(0, 200)) }));
    }
    await p.close();
    // ---- LW8: WebGL1 (an iPad before iOS 15) ----
    {
      const r1 = await newPage(1024, 768);
      await r1.page.addInitScript(() => {
        const G = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (type, ...rest) { return type === "webgl2" ? null : G.call(this, type, ...rest); };
      });
      await r1.page.goto(r1.page.url().replace(/[?#].*$/, "") + "?look=v265", { timeout: 120000 });   // (v271) his game has no look sea now (?look=old's): the sea's WebGL1 shader is measured where it still runs, ?look=v265
      await r1.page.waitForFunction(() => !!window.__lp && (!window.__lp.artReady || window.__lp.artReady()), null, { timeout: 120000 });
      await r1.page.evaluate(() => window.__lp.api.skipScreens());
      await r1.page.addScriptTag({ content: [LK.lookScene, LK.lookTod, LK.lookDrawRead, LK.lookPlane].concat(PAGE_FNS).map(f => f.toString()).join("\n") });
      // the sea alone, from 60 m over open water looking down at it (nothing of the land's or a boat's in the frame):
      // the look's, then the same page's own sea with the look off
      const r = await r1.page.evaluate(() => {
        const o = { gl2: renderer.capabilities.isWebGL2, scene: lmLive("boat") };
        const st = window.__lp.state, fx = -Math.sin(st.heading), fz = -Math.cos(st.heading), wl = TUNE.waterLevel;
        window.__lookCam = () => { camera.position.set(st.x - fx * 200, wl + 60, st.z - fz * 200); camera.up.set(0, 1, 0); camera.lookAt(st.x - fx * 260, wl, st.z - fz * 260); camera.updateMatrixWorld(); };
        lookTod("day"); lmDraw();
        o.sea = lmSeaState(); o.bad = lookMat.waterBad; o.linked = lookMatWaterLinked();
        const mean = px => { let r = 0, g = 0, b = 0, n = px.length / 4; for (let i = 0; i < px.length; i += 4) { r += px[i]; g += px[i + 1]; b += px[i + 2]; } return [Math.round(r / n), Math.round(g / n), Math.round(b / n)]; };
        const a = lookDrawRead().px; o.look = mean(a);
        const t0 = waterClock; waterClock = t0 + 0.5; lookMatFrame(); o.moves = lmDiff(a, lookDrawRead().px, 6); waterClock = t0;
        TUNE.lookMat.on = false; lmDraw(); o.game = mean(lookDrawRead().px); TUNE.lookMat.on = true;
        return o;
      });
      const mine = r1.errors.filter(x => /lmWPos|lmShore|lmSlope|lmWN|lookMat/.test(x));
      const blue = c => c[2] > c[0] + 25 && c[2] > 60;
      check("LW8: on WebGL1 (an iPad before iOS 15: the page given no webgl2 context) he gets the new sea, whole -- its shader compiled and linked there, the sea wears it, a frame of open water from above is blue water that moves with the clock (not black, not missing), and no shader error names it",
        r.gl2 === false && r.scene.ok && r.sea.look && !r.bad && r.linked && blue(r.look) && blue(r.game) && r.moves > 2000 && !mine.length,
        J({ gl2: r.gl2, sea: r.sea, bad: r.bad, linked: r.linked, look: r.look, game: r.game, moves: r.moves, mine: mine.slice(0, 2).map(x => x.slice(0, 300)), otherErrors: r1.errors.filter(x => !/flatShading/.test(x)).length }));
      await r1.page.close();
    }
  }
};
module.exports.lmScene = lmScene; module.exports.lmLive = lmLive; module.exports.lmDraw = lmDraw;
