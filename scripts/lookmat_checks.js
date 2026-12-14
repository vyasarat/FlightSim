"use strict";
// THE NEW LOOK'S MATERIALS, SHADOW AND WATER (v259; behind `?look=new`, cockpit/js/lookmat.js, TUNE.lookMat).
//   LM1  the film curve is on (three.js's custom tone mapping, the look's own curve in its chunk), on lit surfaces only
//   LM2  his prop plane, his car and his speedboat: every lit material of the body is a standard one, the environment
//        (one PMREM map) is the scene's, and no colour moved (each swapped material's colour is its old one's)
//   LM3  the environment is not remade per frame: 60 frames at day draw none; the day turned to dusk draws one or two
//   LM4  one shadow-casting light; its box no wider than TUNE.lookMat.shadow.max and centred on his vehicle after he
//        has flown 500 m and more (the climb); his shadow is DRAWN (the plane's casting off changes the ground by it)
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
//   LM11 without the param: no tone mapping and three.js's own chunk, no environment, the three vehicles' materials
//        today's kinds (nothing swapped or kept), the game's shadow box and softness, the game's sea material; nothing built
// Proved red: against the build before (node scripts/run_module.js lookmat_checks <a worktree of v256>): the module's
// first row; LOOKMAT_PLANT=perframe (the map remade every frame: LM3), =wallclock (the sea timed off a counter of its
// own, not the game's clock: LM5), =calls (a stray mesh under the look: LM7), =dim (his vehicle's body faded into the
// grass: LM8), =lift (the sea's quad raised half a metre: LM5).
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
  o.env = e ? { mapping: e.mapping, pmrem: e.mapping === THREE.CubeUVReflectionMapping } : null;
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
  return { lights, half: +sc.right.toFixed(3), soft: sunLight.shadow.radius, map: sunLight.shadow.mapSize.x, type: renderer.shadowMap.type, enabled: renderer.shadowMap.enabled,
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
}
function lmFrame64() { const a = lookDrawRead(); let s = ""; for (let i = 0; i < a.px.length; i += 0x8000) s += String.fromCharCode.apply(null, a.px.subarray(i, i + 0x8000)); return btoa(s); }
const PAGE_FNS = [lmScene, lmPump, lmMats, lmVeh, lmCalls, lmSet, lmDiff, lmShadowState, lmSeaState, lmWorld, lmPlant, lmFrame64];

// a page on the game: `q` its query; `stub`: lookmat.js served as a file that does nothing (the look before v259)
async function lmOpen(newPage, q, stub) {
  const r = await newPage(1024, 768);
  if (stub) await r.page.route("**/js/lookmat.js*", route => route.fulfill({ contentType: "application/javascript", body: "function lookMatFrame() {}\nfunction lookMatShadow() { return false; }\n" }));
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
const READ_KEEP = 0.97;          // LM8 / LM9: his vehicle, the ring and the signals keep this share of their pixels and contrast
const MOVE_MIN = 500, CENTRE_MAX = 1;   // LM4: he has moved this far (m); the box's centre is within this of him (a texel's snap)
const SHADOW_PX = 150;           // LM4: his shadow is at least this many pixels of the take-off frame
const SEA_MOVES = 2000;          // LM5: two clock values half a second apart move at least this many pixels of the sea frame
const SAME_MAX = 0.002;          // LM10: all four off against the build before: at most this share of the frame differs

module.exports = async function lookmatChecks({ newPage, check }) {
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
  check("LM7: it costs no draw call -- at the take-off, on the street and at sea the frame draws as many or fewer with the look's materials, shadow and water as with TUNE.lookMat off",
    SPOTS.every(s => spots[s].calls <= spots[s].off.calls), J(SPOTS.map(s => ({ s, on: spots[s].calls, off: spots[s].off.calls }))));
  {
    const rows = SPOTS.map(s => ({ s, on: spots[s].veh, off: spots[s].off.veh }));
    const bad = rows.filter(x => x.on.n60 < READ_KEEP * x.off.n60 || x.on.contrast < CONTRAST_KEEP * x.off.contrast);
    check(`LM8: his vehicle reads at least as well -- at the take-off, on the street and at sea, the pixels it stands out by (60 of 765) are at least ${READ_KEEP * 100}% and its mean contrast against what is behind it at least ${CONTRAST_KEEP * 100}% of what they are with TUNE.lookMat off`,
      !bad.length && rows.every(x => x.on.n60 > 200), J(rows));
  }
  // ---- LM3: the environment is not remade per frame ----
  {
    const r = await page.evaluate(() => {
      lmScene("plane"); lookTod("day"); for (let i = 0; i < 40; i++) lookDrawRead();
      const a = lookMat.regen; for (let i = 0; i < 60; i++) lookDrawRead();
      const b = lookMat.regen; lookTod("dusk"); for (let i = 0; i < 80; i++) lookDrawRead();
      const c = lookMat.regen; lookTod("day"); for (let i = 0; i < 40; i++) lookDrawRead();
      return { day: b - a, dusk: c - b, total: lookMat.regen };
    });
    check("LM3: the environment map is not remade per frame -- 60 frames at day remake none; the day turned to dusk remakes it once or twice",
      r.day === 0 && r.dusk >= 1 && r.dusk <= 2, J(r));
  }
  // ---- LM4: the one shadow, on him ----
  {
    const r = await page.evaluate(() => {
      const o = {};
      lmScene("plane"); lookDrawRead();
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
    });
    check(`LM4: one real shadow, on him -- exactly one shadow-casting light (the game's sun, its 1024 map), its box no wider than TUNE.lookMat.shadow.max and tighter than the game's own on the ground; after he has flown ${MOVE_MIN} m and more the box is centred within ${CENTRE_MAX} m of his vehicle; and his shadow is drawn (his body's casting off changes at least ${SHADOW_PX} pixels of the take-off frame)`,
      r.ground.lights.length === 1 && r.air.lights.length === 1 && r.ground.map === 1024 && r.ground.half <= r.max && r.air.half <= r.max && r.ground.half < r.gameHalf &&
      r.moved >= MOVE_MIN && r.air.off <= CENTRE_MAX && r.ground.off <= CENTRE_MAX && r.shadowPx >= SHADOW_PX, J(r));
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

  // ================================ without the param ===================================================================
  {
    const { page: p2, errors: e2 } = await lmOpen(newPage, "");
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
    check("LM11: without the param nothing of it runs -- no tone mapping and three.js's own tone-mapping chunk; no environment; his prop plane is Phong and unlit materials and his car and speedboat their GLBs' own (nothing swapped, nothing of the look's kept on them, nothing standard added); the game's shadow box (easing from its flying radius to its ground one, its softness, centred on the view, not on him); the game's sea material, unpatched; nothing built",
      !r.isNew && r.tm === r.none && r.chunk && noSwap && v.plane.std === 0 && v.plane.other > 0 && v.car.other === 0 && v.boat.other === 0 &&
      r.shadow.half >= r.gameHalf - 0.06 && r.shadow.half <= r.gameMax && r.shadow.soft === r.gameSoft && r.shadow.off > CENTRE_MAX && r.shadow.lights.length === 1 &&
      r.sea.isGame && r.sea.type === "MeshPhongMaterial" && r.sea.normalMap && !r.sea.patched && !r.sea.receive && r.sea.verts === 4 &&
      !r.built.pmrem && !r.built.water && !r.built.shore && !r.built.env && r.built.frame === 0 && r.built.regen === 0 && r.built.tone === false,
      J({ tm: r.tm, chunk: r.chunk, veh: { plane: v.plane.kinds, car: v.car.kinds, boat: v.boat.kinds }, shadow: r.shadow, sea: r.sea, built: r.built }));
    let differ = 0; for (let i = 0; i < world.length; i++) if (world[i] !== r.world[i]) differ++;
    check("LM6: nothing gameplay reads moved -- terrainEff and seaLevelAt at 900 points (the harbour's mouth, the marina, the runway and where his boat starts) are the same numbers with ?look=new and without",
      world.length === r.world.length && world.length >= 1800 && differ === 0, J({ points: world.length / 2, differ }));
    const errs2 = e2.filter(e => !/flatShading/.test(e));
    check("LM: no page error without the param at the three spots", !errs2.length, J(errs2.slice(0, 4)));
    await p2.close();
  }
};
module.exports.lmScene = lmScene;
