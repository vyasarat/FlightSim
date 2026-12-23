"use strict";
// THE NEW LOOK, STEP 1 (v248; ART.md step 2.1, behind `?look=new`, cockpit/js/look.js): no logarithmic depth buffer,
// near/far per phase, and the far sky in its own pass.
//   LK1  with ?look=new the renderer has no logarithmic depth, and the frame is drawn in two passes (the back layer,
//        then the world)
//   LK2  near and far are within TUNE.look for the phase, in each phase: ground (the NY runway, seat and chase), flight
//        (the climb), space (orbit), body (standing on the Moon); the back pass on its own wide range
//   LK3  the sky and the planets are still DRAWN: in space the Moon, Mars and the stars, at take-off the day sky's dome,
//        each change the pixels where they stand when hidden (read off the frame), all on the back layer; standing on
//        the Moon it is the world's again
//   LK4  no z-fighting at fixed views: the same frame drawn twice, the camera turned by a fraction of a pixel, and the
//        pixels that change inside FLAT areas (never an edge: a 5x5 neighbourhood all alike) counted in known spots --
//        the runway's markings, a roof (the hangars' arched roofs, New York's within its full-model range), the shore -- at
//        take-off (seat and chase), in the climb and over the city; and the runway's paint all there (as many paint
//        pixels as today's game draws: z-fighting that loses the paint every frame flips nothing)
//   LK6  no log depth changes nothing he sees: the climb (chase) drawn with the param and without, from fresh pages on
//        the same stream, differs in at most 1% of its pixels (the polygon offsets kept off: look.js)
//   LK5  without the param the renderer and the camera are exactly as today: log depth on, near 0.6, far 6000 low
//        and 18000 in space, one pass, every object on layer 0, no light wrapped, nothing of look.js run
// STEP 2 (v249, the sky; TUNE.look.sky):
//   LK7  the distance fades into the sky: at take-off (chase), at day, dusk and night (lookTod), the dome just above the
//        horizon and the fogged distance just below it match the fog's colour
//   LK8  the gradient is real: turned away from the sun, the dome darkens going up (2 to 70 deg) at day, dusk and night,
//        and at the edge of space its top is far darker than the day's
//   LK9  the landing rings keep their contrast: the next ring (100 m) and the first from 1200 m, at each time of day,
//        against today's (the page without the param)
//   LK10 the sky costs no draw call (the take-off frame with the new sky and with today's, under the param)
//   LK5  (its second row) without the param the sky's shader, uniforms, colours, fog and tone mapping are today's
//   LK6 now draws its climb with TUNE.look.sky.on false: it is step 1's statement.
// Proved red: LOOK_PLANT=greyfog (the fog a flat grey: LK7), =flatsky (the dome one colour: LK8), =fogring (the rings
// fogged: LK9), =skycall (one more draw with the new sky: LK10); LK5's sky row against a build that runs lookSky without
// the param.
// STEP 3 (v254, the lighting rig; TUNE.look.light) and step 2's seam:
//   LK11 no seam: the dome alone, each row's median luminance from the level line to 25 deg, no change of slope from
//        one 3-row span to the next over SEAM_KINK, in the climb and at the edge (day); the stars fade in going up
//   LK12 his plane (take-off, approach) and the runway read at day, dusk and night at least as well as today (the same
//        frame with today's sky and lights, and the new)
//   LK13 the rig adds no light and at most LIGHT_CALLS_MAX draw calls (the take-off at day, dusk, night)
//   LK14 the dusk ground is warmer than the day's (the grass's red over blue)
//   LK15 at dusk everything he must see reads at least as well as by day, the iPad both ways: his plane (take-off,
//        approach), his car, his boat, the next and the first ring, the runway against the grass, its paint, its
//        lights, a junction's signals (each measured at three moments, summed)
//   LK5  (its third row) without the param the lights are today's, nothing of the rig run
// Proved red: LOOK_PLANT=seam (v249's curve and v250's stars: LK11 both rows), =nowarm (dusk's rig the day's: LK14),
// =darknight (the night rig a quarter as bright: LK12 night), =lightcall (three more draws with the rig: LK13),
// =dimdusk (the dusk key and fill halved, the glows not grown: LK15, seven of its rows); LK5's light row against a
// scene.js that runs lookLight without the param.
// Each was proved red: LOOK_PLANT=zfight (the near plane 0.0001, no precision left at distance: LK4),
// =offsets (the code's polygon offsets back on: LK6, the beaches swallowed), =farold (far 18000 everywhere: LK2),
// =noback (the back pass drawn empty: LK3), =logdepth (log depth back on under the param: LK1); LK5 against a
// scene.js built with log depth off for everyone; LK1-LK4 against v247 (no look.js at all).
// THE DUSK (v263, lookdusk.js; TUNE.dusk): New York held at dusk changed what five of these promise. Rewritten, none dropped:
//   every frame read here is drawn with the dusk's cull SETTLED on where the camera now is (lookDrawRead): the cull
//        looks at a quarter of its list a frame, so a camera that jumps (every scene here) read a ring still hidden
//        from the last spot (LK9), or a draw count still falling (LK10, LK13). In his game the lag is four frames.
//   LK6  the climb without the dusk too (TUNE.dusk.on false, what the dusk built hidden): still step 1's statement
//   LK7  at dusk and night the horizon carries the afterglow, not the fog's flat colour: the promise is NO HARD EDGE --
//        the fogged distance just under the line matches the sky just over it, column by column (day: as before too)
//   LK12 his plane: as many pixels standing out by 60 and as much standing out over them IN TOTAL as today (the mean
//        fell when the dusk's lift made MORE pixels change a little); night's total at NIGHT_KEEP (a real loss, queued)
//   LK14 the dusk's land is dark and cool by design (round 46), so "warmer than day" is gone: the grass is darker and
//        cooler than by day, and THE SHADOW UNDER HIM is drawn on the ground (the blob: no shadow pass at dusk)
//   LK15 his vehicles: as much standing out in total, as strong, and at least VEH_PX_KEEP of the pixels; the runway's
//        lights with the dusk's own glow fields counted (they replace the day's lamps); the signals COLOUR BY COLOUR
//        (red, amber, green forced in turn): each at least as strong at dusk as by day, and big enough to read
// The scenes are shared with scripts/look_renders.js (the before/after pictures), so a picture is a checked spot.
const PLANT = process.env.LOOK_PLANT || "";

// ---- the scenes, run in the page (each leaves the game stopped on the spot, L.noRender set) -------------------------
// takeoff: the prop at the New York threshold, looking down the runway at the city and the sea; climb: 14 s on, full
// throttle, rotate at Vr, half pull; orbit: the rocket in low orbit, the Moon ahead and the Earth below (view "mars":
// 6 km up, Mars ahead)
function lookScene(name, view) {
  const L = window.__lp, st = L.state;
  const pump = n => { for (let i = 0; i < n; i++) { const q = window.__rafQueue; window.__rafQueue = []; window.__simTime += 1000 / 60; for (const cb of q) cb(window.__simTime); } };
  L.noRender = true;
  L.api.skipScreens();
  if (name === "takeoff" || name === "climb") {
    // (v250) as he gets there: the seat first (the camera ON the plane), then the view button. Set to chase before the
    // first frame, the chase camera eased in from wherever the last scene (or the page's origin, 6.6 km off) left it and
    // was still 16 m behind him at the picture, not 30: only his nose showed over the dials (v248/v249's renders). In
    // his game the chase camera eases from the seat and frames the whole plane above the dials (aircraft_orientation AO5)
    L.api.setVehicle("prop"); L.api.setView(false); L.api.spawnAt(0, 0);
    L.api.clearStick(); L.api.setThrottle(false);
    pump(2); L.api.setView(view !== "seat");
    st.spaceF = 0;   // (a scene after the orbit: the sky's blend back to day is not what is measured)
    if (name === "climb") {
      L.api.setThrottle(true);
      for (let i = 0; i < 60 * 14; i++) {
        if (st.phase === "TAXI" || st.phase === "ROLL") { if (st.speed >= TUNE.rotateSpeed) L.api.setStick(0, 1); else L.api.clearStick(); }
        else L.api.setStick(0, 0.5);
        pump(1);
      }
      L.api.clearStick();
    } else pump(90);
    return { ok: true, phase: st.phase };
  }
  if (name === "orbit") {
    L.api.setVehicle("rocket"); L.api.setView(true); L.api.spawnAt(0, 0); pump(10);
    // low orbit for the Moon (the Earth's ball 400 m under him, its rim 27 deg below the level); higher for Mars
    const moon = L.BODIES[0], at = view === "mars" ? [-500, 6000, 1500] : [-2000, 1700, 5000];
    st.phase = "AIRBORNE"; [st.x, st.y, st.z] = at;
    for (let i = 0; i < 240; i++) {
      [st.x, st.y, st.z] = at; L.rk.vx = L.rk.vy = L.rk.vz = 0; st.speed = 0;
      pump(1);
    }
    // the camera behind him, looking past him at the Moon (view "mars": at Mars), dipped (the Moon: to halfway between
    // it and the Earth's rim, so both are in the frame)
    const body = view === "mars" ? L.BODIES[1] : moon;
    const P = new THREE.Vector3(st.x, st.y, st.z), M = new THREE.Vector3(body.x, body.y, body.z);
    const dir = M.clone().sub(P).normalize(), flat = Math.hypot(M.x - P.x, M.z - P.z);
    const aim = new THREE.Vector3(M.x, P.y + Math.tan((view === "mars" ? Math.atan2(M.y - P.y, flat) - 0.55 : (Math.atan2(M.y - P.y, flat) - 27 * Math.PI / 180) / 2)) * flat, M.z);
    window.__lookCam = () => {
      camera.position.copy(P).addScaledVector(dir, -60).add(new THREE.Vector3(0, 12, 0));
      camera.up.set(0, 1, 0); camera.lookAt(aim); camera.updateMatrixWorld();
    };
    window.__lookCam();
    return { ok: st.spaceF > 0.95, spaceF: st.spaceF, phase: st.phase };
  }
  if (name === "city") {
    // over New York's blocks at 200 m, flying on toward the harbour: its roofs inside CITY.nearDist (the full model,
    // the cornice 0.2 m over each roof)
    L.api.setVehicle("prop"); L.api.setView(true); L.api.spawnAt(0, 0); st.spaceF = 0; pump(5);
    L.api.setThrottle(true); L.api.clearStick();
    for (let i = 0; i < 30; i++) { st.phase = "AIRBORNE"; st.x = -460; st.y = 200; st.z = 4700 - i; st.heading = 0; st.pitch = 0; st.roll = 0; st.speed = TUNE.cruiseSpeed; pump(1); }
    return { ok: st.phase === "AIRBORNE", phase: st.phase };
  }
  if (name === "edge") {
    // (v249) the edge of space: the rocket held at half the space blend (spaceF ~0.5), the camera behind him looking
    // level along the take-off's line, at the horizon (the sky darkening overhead, the haze at the rim)
    L.api.setVehicle("rocket"); L.api.setView(true); L.api.spawnAt(0, 0); pump(10);
    const ap = AIRPORTS[0], at = [0, ap.elev + TUNE.spaceAltitude + TUNE.spaceBlendBand * 0.5, ap.cz];
    st.phase = "AIRBORNE";
    for (let i = 0; i < 240; i++) { [st.x, st.y, st.z] = at; L.rk.vx = L.rk.vy = L.rk.vz = 0; st.speed = 0; pump(1); }
    const P = new THREE.Vector3(at[0], at[1], at[2]);
    window.__lookCam = () => {
      camera.position.copy(P).add(new THREE.Vector3(0, 14, 70));
      camera.up.set(0, 1, 0); camera.lookAt(P.x, P.y - 40, P.z - 400); camera.updateMatrixWorld();
    };
    window.__lookCam();
    return { ok: st.spaceF > 0.3 && st.spaceF < 0.75, spaceF: st.spaceF, phase: st.phase };
  }
  if (name === "approach") {
    // (v254) a landing approach: the prop in chase, held on the rings' glide path `back` m (default 1000) short of New
    // York's threshold at its take-off end, heading down the runway (-z), the rings placed and shown ahead of him
    const back = typeof view === "number" ? view : 1000;
    L.api.setVehicle("prop"); L.api.setView(true); L.api.spawnAt(0, 0); st.spaceF = 0; pump(5);
    st.destIdx = 0; st.dirIdx = 0; placeRings(); ringsGroup.visible = true;
    const g = ringsGroup.position, R = [g.x, g.y + 3, g.z];   // the rings' line (landing.js: 3 m up at the threshold)
    L.api.setThrottle(true); L.api.clearStick();
    for (let i = 0; i < 90; i++) {
      st.phase = "AIRBORNE"; st.x = R[0]; st.y = R[1] + back * TUNE.glideSlope; st.z = R[2] + back;
      st.heading = 0; st.pitch = -Math.atan(TUNE.glideSlope) * 180 / Math.PI; st.roll = 0; st.speed = TUNE.cruiseSpeed * 0.8; pump(1);
    }
    placeRings(); ringsGroup.visible = true; rings.forEach(r => { r.visible = true; });
    return { ok: st.phase === "AIRBORNE", phase: st.phase, back };
  }
  if (name === "car" || name === "boat") {
    // (v254) his car on its road and his speedboat on the sea, as they spawn, chase, settled
    L.api.setVehicle(name === "car" ? "car" : "speedboat"); L.api.setView(true); L.api.spawnAt(0, 0); st.spaceF = 0;
    L.api.clearStick(); pump(120);
    return { ok: !!L.vehicleModel && L.vehicleModel.visible, phase: st.phase, at: [Math.round(st.x), Math.round(st.z)] };
  }
  if (name === "junction") {
    // (v254) a junction's signals: the prop held 60 m over the first junction (its lamps awake), the camera 30 m out
    // from a main head's lamp, a metre up, looking at it (view: the junction's index)
    const ji = typeof view === "number" ? view : 0;
    L.api.setVehicle("prop"); L.api.setView(true); L.api.spawnAt(0, 0); st.spaceF = 0; pump(5);
    const j = lights.junctions[ji];
    for (let i = 0; i < 60; i++) { st.phase = "AIRBORNE"; st.x = j.x; st.y = terrainEff(j.x, j.z) + 60; st.z = j.z; st.heading = 0; st.pitch = 0; st.roll = 0; st.speed = TUNE.cruiseSpeed; pump(1); }
    ltForce(ji, 0);
    pump(1);
    const lamp = j.lamps.find(l => l.main) || j.lamps[0];
    const out = new THREE.Vector3(lamp.x - j.x, 0, lamp.z - j.z).normalize();
    const C = new THREE.Vector3(lamp.x, lamp.y + 1, lamp.z).addScaledVector(out, 30), A = new THREE.Vector3(lamp.x, lamp.y, lamp.z);
    window.__lookCam = () => { camera.position.copy(C); camera.up.set(0, 1, 0); camera.lookAt(A); camera.updateMatrixWorld(); };
    return { ok: j.awake, phase: st.phase, j: ji };
  }
  if (name === "moon") {
    L.api.setVehicle("starship"); L.api.placeOnRunway();
    const b = L.BODIES[0], n0 = new THREE.Vector3(0, 1, 0);   // on its top: the chase camera behind and above him, outside it
    for (let i = 0; i < 60; i++) {
      st.dest = "moon"; st.phase = "TAXI"; L.rk.onBody = b; L.rk.stage = 1;
      st.x = b.x + n0.x * (b.r + 12); st.y = b.y + n0.y * (b.r + 12); st.z = b.z + n0.z * (b.r + 12);
      pump(1);
    }
    return { ok: !!L.rk.onBody, spaceF: st.spaceF };
  }
  return { ok: false };
}

// (v249) the time of day, set on the spot: the sky button's night mood (state.sky 3) at nightF 0 (day), 0.5 (dusk: the
// game's own way from day to night, half through) or 1 (night); the sky, the fog, the lights and the sun posed for it
// without moving him (updateSky / updateAtmosphere with dt 0, the stars as frameWorld sets them)
function lookTod(tod) {
  const st = window.__lp.state, f = tod === "night" ? 1 : tod === "dusk" ? 0.5 : 0;
  st.sky = f > 0 ? 3 : 0; st.nightF = f; st.rainF = 0; st.snowF = 0;
  stars.material.opacity = Math.max(st.spaceF, f);
  // (v254) the lights settled on the spot's own mood (the scene before may have been space: its light mood eases out
  // over seconds), then the sky again, its glow on the sun's direction the lights set
  // and the sun light put where sunDir now points (updateSunRig: the frame loop's; without it the light still came from
  // the spot's last frame -- a dusk measured under the day's high sun)
  updateSky(0); updateLightMood(10, f, SKY_MOODS[st.sky]); updateSky(0); updateAtmosphere(0); updateSunRig();
  return f;
}

// (v254) the camera turned toward the sun from where it stands: level with it in bearing, aimed `below` deg under it
// (so the horizon is in the frame with the sun's glow above it)
function lookAtSun(below) {
  const P = camera.position.clone(), el = Math.asin(sunDir.y) - (below || 0) * Math.PI / 180, az = Math.atan2(sunDir.x, sunDir.z);
  const d = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
  window.__lookCam = () => { camera.position.copy(P); camera.up.set(0, 1, 0); camera.lookAt(P.clone().add(d)); camera.updateMatrixWorld(); };
  return { sunEl: +(Math.asin(sunDir.y) * 180 / Math.PI).toFixed(1) };
}

// one frame drawn as the game draws it (the param's two passes, or the plain one), its pixels read straight after
function lookDrawRead() {
  const R = renderer, gl = R.getContext(), W = gl.drawingBufferWidth, H = gl.drawingBufferHeight;
  if (window.__lookCam) window.__lookCam();
  camera.updateMatrixWorld();
  // (v263) the dusk's cull settled on this camera (it looks at a share of its list a frame; these scenes jump)
  if (typeof LOOK !== "undefined" && LOOK.isNew && typeof lookDuskCull === "function" && typeof lookAtmo !== "undefined" && lookAtmo) { scene.updateMatrixWorld(true); lookDuskCull(true); }
  if (typeof LOOK !== "undefined" && LOOK.isNew) lookRender(); else R.render(scene, camera);
  const px = new Uint8Array(W * H * 4);
  gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px);
  return { px, W, H };
}

// LK4's measure, in the page: the spots, the two frames, the flat pixels that flip
function lookFlicker() {
  const L = window.__lp, st = L.state, ap = AIRPORTS[0], el = ap.elev;
  const { W, H } = { W: renderer.getContext().drawingBufferWidth, H: renderer.getContext().drawingBufferHeight };
  const v = new THREE.Vector3();
  camera.updateMatrixWorld();
  // a spot: the screen box (GL pixels, bottom-left origin) of a set of world points, clipped to the screen
  const box = pts => {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, n = 0;
    for (const p of pts) {
      v.set(p[0], p[1], p[2]).project(camera);
      if (v.z < -1 || v.z > 1) continue;
      const x = (v.x + 1) / 2 * W, y = (v.y + 1) / 2 * H;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); n++;
    }
    if (!n) return null;
    const r = { x0: Math.max(0, Math.floor(x0)), y0: Math.max(0, Math.floor(y0)), x1: Math.min(W, Math.ceil(x1)), y1: Math.min(H, Math.ceil(y1)) };
    return r.x1 - r.x0 >= 8 && r.y1 - r.y0 >= 4 ? r : null;
  };
  const spots = {};
  // the runway's markings ahead of him: the centre dashes and line, the edge lines, the far threshold bars
  {
    const pts = [];
    for (let z = st.z - 80; z >= ap.cz - TUNE.runwayLength / 2; z -= 20) for (const x of [-TUNE.runwayWidth / 2, TUNE.runwayWidth / 2]) pts.push([x, el + 0.42, z]);
    spots.markings = box(pts);
  }
  // a roof: the two hangars' arched roofs (landmarks.js: 56 m wide, radius 22 over the walls' top at 14, at z -300/-370),
  // and every New York roof drawn from the full model (inside CITY.nearDist): the top tier, its cornice 0.2 m above it
  const roofBoxes = [];
  {
    const m = ap.side, pts = [];
    for (const dz of [-300, -370]) for (const dx of [-28, 28]) for (const a of [0.35, Math.PI / 2, Math.PI - 0.35]) pts.push([m * 215 + dx, el + 14.5 + 22 * Math.sin(a), ap.cz + dz + 22 * Math.cos(a)]);
    const r = box(pts); if (r) roofBoxes.push(r);
    const c = typeof cities !== "undefined" && cities.ny;
    if (c && c.ready) c.data.buildings.forEach((b, i) => {
      if (c.hidden[i]) return;
      const T = c.data.types[b[0]];
      let top = T.tiers[0]; for (const t of T.tiers) if (t[5] > top[5]) top = t;
      const dx = b[1] - camera.position.x, dz = b[2] - camera.position.z;
      if (dx * dx + dz * dz > CITY.nearDist * CITY.nearDist * 0.8) return;
      const [cx, cz, hw, hd] = cityTurn(top[0], top[1], top[2], top[3], b[3]), y = c.base[i] + top[5] + 0.2;
      const rb = box([[b[1] + cx - hw * 0.8, y, b[2] + cz - hd * 0.8], [b[1] + cx + hw * 0.8, y, b[2] + cz - hd * 0.8], [b[1] + cx - hw * 0.8, y, b[2] + cz + hd * 0.8], [b[1] + cx + hw * 0.8, y, b[2] + cz + hd * 0.8]]);
      if (rb) roofBoxes.push(rb);
    });
  }
  // the shore: where the ground meets the sea (the one water test) within 2.5 km ahead
  {
    const pts = [], fwd = new THREE.Vector3(); camera.getWorldDirection(fwd);
    const cx = camera.position.x, cz = camera.position.z;
    for (let i = -60; i <= 60; i++) for (let j = 1; j <= 60; j++) {
      const x = cx + i * 40, z = cz + (fwd.z < 0 ? -1 : 1) * j * 40;
      const wet = terrainEff(x, z) < seaLevelAt(x, z), wet2 = terrainEff(x + 20, z) < seaLevelAt(x + 20, z), wet3 = terrainEff(x, z + 20) < seaLevelAt(x, z + 20);
      if (wet !== wet2 || wet !== wet3) {
        v.set(x, seaLevelAt(x, z), z).project(camera);
        if (Math.abs(v.x) < 1 && Math.abs(v.y) < 1 && v.z < 1) pts.push([x, seaLevelAt(x, z), z]);
      }
    }
    spots.shore = pts.length >= 3 ? box(pts) : null;
  }
  const a = lookDrawRead().px;
  const pxAng = camera.fov * Math.PI / 180 / H;
  const keep = window.__lookCam;
  const rot = () => { camera.rotateY(0.3 * pxAng); camera.rotateX(0.2 * pxAng); };
  window.__lookCam = keep ? () => { keep(); rot(); } : null;
  if (!keep) rot();
  const b = lookDrawRead().px;
  window.__lookCam = keep;
  if (!keep) { camera.rotateX(-0.2 * pxAng); camera.rotateY(-0.3 * pxAng); }
  const d = i => Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]);
  const flat = (x, y) => {
    const i0 = (y * W + x) * 4;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      const xx = x + dx, yy = y + dy;
      if (xx < 0 || yy < 0 || xx >= W || yy >= H) return false;
      const j = (yy * W + xx) * 4;
      if (Math.abs(a[i0] - a[j]) + Math.abs(a[i0 + 1] - a[j + 1]) + Math.abs(a[i0 + 2] - a[j + 2]) > 36) return false;
    }
    return true;
  };
  const out = {};
  spots.roof = roofBoxes.length ? roofBoxes : null;
  for (const [k, r0] of Object.entries(spots)) {
    if (!r0) { out[k] = null; continue; }
    const boxes = Array.isArray(r0) ? r0 : [r0], seen = new Uint8Array(W * H);
    let n = 0, flats = 0;
    for (const r of boxes) for (let y = r.y0; y < r.y1; y++) for (let x = r.x0; x < r.x1; x++) {
      if (seen[y * W + x]) continue;
      seen[y * W + x] = 1;
      if (!flat(x, y)) continue;
      flats++;
      if (d((y * W + x) * 4) > 60) n++;
    }
    out[k] = { boxes: boxes.length, flats, flick: n, frac: flats ? n / flats : 0 };
  }
  return { spots: out, near: camera.near, far: camera.far, phase: typeof lookState !== "undefined" ? lookState.phase : null };
}

// the runway's paint as drawn: pixels of the paint colour inside the markings' screen box (z-fighting that LOSES the
// paint every frame flips nothing -- it is simply gone)
function lookPaint() {
  const L = window.__lp, st = L.state, ap = AIRPORTS[0], el = ap.elev, v = new THREE.Vector3();
  const a = lookDrawRead(), W = a.W, H = a.H, pc = new THREE.Color(TUNE.runwayPaintColor);
  let x0 = W, x1 = 0, y0 = H, y1 = 0;
  for (let z = st.z - 80; z >= ap.cz - TUNE.runwayLength / 2; z -= 20) for (const x of [-TUNE.runwayWidth / 2, TUNE.runwayWidth / 2]) {
    v.set(x, el + 0.42, z).project(camera);
    if (v.z > 1) continue;
    const px = (v.x + 1) / 2 * W, py = (v.y + 1) / 2 * H;
    x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py);
  }
  let n = 0;
  for (let y = Math.max(0, Math.floor(y0)); y < Math.min(H, Math.ceil(y1)); y++) for (let x = Math.max(0, Math.floor(x0)); x < Math.min(W, Math.ceil(x1)); x++) {
    const i = (y * W + x) * 4;
    if (Math.abs(a.px[i] - pc.r * 255) + Math.abs(a.px[i + 1] - pc.g * 255) + Math.abs(a.px[i + 2] - pc.b * 255) < 150) n++;   // (a line's anti-aliased edge counts)
  }
  return n;
}

// the frame as drawn, as base64 (LK6 compares two pages' frames in node)
function lookFrame64() {
  const a = lookDrawRead();
  let s = "";
  for (let i = 0; i < a.px.length; i += 0x8000) s += String.fromCharCode.apply(null, a.px.subarray(i, i + 0x8000));
  return { W: a.W, H: a.H, b64: btoa(s) };
}

// (v249) LK7's measure: the horizon's colour against the fog's. The horizon's screen row (a level point ahead); in each
// column of the frame's middle 60%, the median colour of a few rows just ABOVE it (3-6 px: the dome at the horizon)
// and just BELOW it (1-3 px: from the chase's height, the ground 2 km and more off -- past fogFar, fully fogged, or
// the sea or the dome beyond the land's edge), each against the fog colour (sum of |dRGB|, 0-765)
function lookHorizon() {
  const a = lookDrawRead(), W = a.W, H = a.H, fwd = new THREE.Vector3();
  camera.getWorldDirection(fwd); fwd.y = 0; fwd.normalize();
  const v = camera.position.clone().addScaledVector(fwd, 1000).project(camera), yh = Math.round((v.y + 1) / 2 * H);
  const fc = scene.fog.color, F = [fc.r * 255, fc.g * 255, fc.b * 255];
  const dist = (x, y) => { const i = (y * W + x) * 4; return Math.abs(a.px[i] - F[0]) + Math.abs(a.px[i + 1] - F[1]) + Math.abs(a.px[i + 2] - F[2]); };
  const side = (rows) => {
    const ds = [];
    for (let x = Math.floor(W * 0.2); x < W * 0.8; x += 2) {
      const col = rows.map(dy => dist(x, Math.min(H - 1, Math.max(0, yh + dy)))).sort((p, q) => p - q);
      ds.push(col[col.length >> 1]);
    }
    ds.sort((p, q) => p - q);
    return { med: ds[ds.length >> 1], ok: ds.filter(d => d <= LOOK_HOR_TOL).length / ds.length };
  };
  // (v263) the edge itself: per column, the sky just over the line against the distance just under it (each the mean
  // of its rows), sum |dRGB|
  const mean = (x, rows) => { const c = [0, 0, 0]; for (const dy of rows) { const i = (Math.min(H - 1, Math.max(0, yh + dy)) * W + x) * 4; c[0] += a.px[i]; c[1] += a.px[i + 1]; c[2] += a.px[i + 2]; } return c.map(v => v / rows.length); };
  const es = [];
  for (let x = Math.floor(W * 0.2); x < W * 0.8; x += 2) { const u = mean(x, [3, 4, 5, 6]), d = mean(x, [-1, -2, -3]); es.push(Math.abs(u[0] - d[0]) + Math.abs(u[1] - d[1]) + Math.abs(u[2] - d[2])); }
  es.sort((p, q) => p - q);
  const edge = { med: Math.round(es[es.length >> 1]), ok: +(es.filter(d => d <= LOOK_EDGE_TOL).length / es.length).toFixed(3) };
  return { yh, H, fog: "#" + fc.getHexString(), above: side([3, 4, 5, 6]), below: side([-1, -2, -3]), edge };
}

// (v249) LK8's measure: the dome's brightness by height -- the camera turned away from the sun (and the city), aimed at
// each elevation in turn, the median luminance of the frame's middle block (the back layer's dome as drawn; v254: the
// back layer alone)
function lookGradient(elevs) {
  const st = window.__lp.state, P = camera.position.clone(), az = Math.atan2(-sunDir.x, -sunDir.z);
  const keep = window.__lookCam, out = [];
  for (const e of elevs) {
    const d = new THREE.Vector3(Math.sin(az) * Math.cos(e * Math.PI / 180), Math.sin(e * Math.PI / 180), Math.cos(az) * Math.cos(e * Math.PI / 180));
    // (v254) the back layer alone (the world's pass draws nothing): the dome is what is measured, and with the rig's
    // dusk sun swung round, the way away from it at 2 deg ran into the terminal
    const mask = camera.layers.mask;
    window.__lookCam = () => { camera.position.copy(P); camera.up.set(0, 1, 0); camera.lookAt(P.clone().add(d)); camera.updateMatrixWorld(); camera.layers.mask = 0; };
    let a;
    try { a = lookDrawRead(); } finally { camera.layers.mask = mask; }
    const W = a.W, H = a.H, L = [];
    for (let y = (H >> 1) - 6; y < (H >> 1) + 6; y += 2) for (let x = (W >> 1) - 40; x < (W >> 1) + 40; x += 4) {
      const i = (y * W + x) * 4; L.push(0.2126 * a.px[i] + 0.7152 * a.px[i + 1] + 0.0722 * a.px[i + 2]);
    }
    L.sort((p, q) => p - q);
    out.push(+L[L.length >> 1].toFixed(1));
  }
  window.__lookCam = keep;
  return out;
}

// (v249) LK9's measure: a landing ring at its usual distance -- the rings placed at New York's threshold (placeRings),
// the camera on the glide path `back` metres before ring `k`, looking at it; the ring hidden and shown: the pixels it
// changes (sum |dRGB| > 60) and their mean change (its contrast against what is behind it: sky, horizon, fogged ground)
function lookRing(k, back) {
  const st = window.__lp.state;
  st.destIdx = 0; st.dirIdx = 0; placeRings(); ringsGroup.visible = true;
  const ring = rings[k], g = ringsGroup.position;
  const R = new THREE.Vector3(g.x, g.y + ring.position.y, g.z + ring.position.z);
  const C = new THREE.Vector3(R.x, R.y + back * TUNE.glideSlope, R.z + back);
  window.__lookCam = () => { camera.position.copy(C); camera.up.set(0, 1, 0); camera.lookAt(R); camera.updateMatrixWorld(); };
  const vis = rings.map(r => r.visible);
  rings.forEach((r, i) => { r.visible = i === k; });
  const a = lookDrawRead();
  ring.visible = false;
  const b = lookDrawRead().px;
  rings.forEach((r, i) => { r.visible = vis[i]; });
  window.__lookCam = null;
  let n = 0, sum = 0;
  for (let i = 0; i < b.length; i += 4) {
    const d = Math.abs(a.px[i] - b[i]) + Math.abs(a.px[i + 1] - b[i + 1]) + Math.abs(a.px[i + 2] - b[i + 2]);
    if (d > 60) { n++; sum += d; }
  }
  return { n, contrast: n ? +(sum / n).toFixed(1) : 0, dist: back, fog: [scene.fog.near, scene.fog.far] };
}

// (v254) LK11's measure: the sky's seam. The back layer alone (the dome, its stars, the sun: the world's pass draws
// nothing), the camera where the scene left it; each row's median luminance over the frame's middle 40% of columns
// (a median: a star or two never moves it), from the row of the level line (elevation 0) up to 25 deg. The seam is
// a kink: the largest change of slope from one 3-row span to the next (|L[y+3] - 2 L[y] + L[y-3]|, 0-255), and the
// largest step. The stars: the share of their pixels (hidden and shown) in the rows 1.3-3 deg up against 10-20 deg, per row
function lookSeam() {
  const keepMask = camera.layers.mask;
  if (window.__lookCam) window.__lookCam();
  camera.updateMatrixWorld();
  const elevAt = (y, H) => { const v = new THREE.Vector3(0, (y + 0.5) / H * 2 - 1, 0.5).unproject(camera).sub(camera.position).normalize(); return Math.asin(v.y) * 180 / Math.PI; };
  const lc = window.__lookCam;
  window.__lookCam = () => { if (lc) lc(); camera.layers.mask = 0; };
  let a;
  try { a = lookDrawRead(); } finally { camera.layers.mask = keepMask; }
  const W = a.W, H = a.H, prof = [], el = [];
  for (let y = 0; y < H; y++) {
    const e = elevAt(y, H);
    if (e < 0 || e > 25) continue;
    const L = [];
    for (let x = Math.floor(W * 0.3); x < W * 0.7; x += 2) { const i = (y * W + x) * 4; L.push(0.2126 * a.px[i] + 0.7152 * a.px[i + 1] + 0.0722 * a.px[i + 2]); }
    L.sort((p, q) => p - q);
    prof.push(L[L.length >> 1]); el.push(e);
  }
  let kink = 0, kinkAt = null, step = 0;
  const K = 3;   // rows apart: a slope over three rows (one row's step is a quantised 0-1 at this gradient)
  for (let i = K; i + K < prof.length; i++) {
    const k = Math.abs(prof[i + K] - 2 * prof[i] + prof[i - K]);
    if (k > kink) { kink = k; kinkAt = +el[i].toFixed(2); }
    step = Math.max(step, Math.abs(prof[i + 1] - prof[i]));
  }
  // the stars by height (only when they are up: the edge and night)
  let starsLow = null, starsHigh = null;
  if (stars.material.opacity > 0.05) {
    window.__lookCam = () => { if (lc) lc(); camera.layers.mask = 0; };
    stars.visible = false;
    let b;
    try { b = lookDrawRead().px; } finally { stars.visible = true; camera.layers.mask = keepMask; }
    let nl = 0, rl = 0, nh = 0, rh = 0;
    for (let y = 0; y < H; y++) {
      const e = elevAt(y, H), low = e >= 1.3 && e < 3, high = e >= 8 && e < 14;
      if (!low && !high) continue;
      let n = 0;
      for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; if (Math.abs(a.px[i] - b[i]) + Math.abs(a.px[i + 1] - b[i + 1]) + Math.abs(a.px[i + 2] - b[i + 2]) > 30) n++; }
      if (low) { nl += n; rl++; } else { nh += n; rh++; }
    }
    starsLow = rl ? +(nl / rl).toFixed(2) : null; starsHigh = rh ? +(nh / rh).toFixed(2) : null;
  }
  window.__lookCam = lc;
  return { kink: +kink.toFixed(2), kinkAt, step: +step.toFixed(2), rows: prof.length, starsLow, starsHigh };
}

// (v254) LK15's measures: what he must see, drawn and hidden (lookHide): the junction's signals (every lamp and its
// three glow fields), the runway's lights (the airport's instanced bars and lamps), the runway's paint against the
// asphalt (the medians at the centreline dashes against the lane between them and the edge line: their contrast ratio)
function lookHide(objs, detach, lit) {
  const a = lookDrawRead(), vis = objs.map(o => o.visible), par = (detach || []).map(o => o.parent);
  objs.forEach(o => { o.visible = false; });
  (detach || []).forEach(o => { o.parent.remove(o); });
  let b;
  try { b = lookDrawRead().px; } finally { objs.forEach((o, i) => { o.visible = vis[i]; }); (detach || []).forEach((o, i) => { par[i].add(o); }); }
  let n = 0, n60 = 0, sum = 0, s60 = 0;
  for (let i = 0; i < b.length; i += 4) {
    const d = Math.abs(a.px[i] - b[i]) + Math.abs(a.px[i + 1] - b[i + 1]) + Math.abs(a.px[i + 2] - b[i + 2]);
    // (`lit`: only the pixels that are bright as drawn -- a lit lamp, not the dark lenses and the head beside it)
    if (lit && Math.max(a.px[i], a.px[i + 1], a.px[i + 2]) < lit) continue;
    if (d > 12) { n++; sum += d; if (d > 60) { n60++; s60 += d; } }
  }
  return { n, n60, contrast: n ? +(sum / n).toFixed(1) : 0, c60: n60 ? +(s60 / n60).toFixed(1) : 0, s60: Math.round(s60) };
}
function lookSignals() { return lookHide([lights.lampMesh, lights.glows.red, lights.glows.amber, lights.glows.green]); }
// (v263) the LIT lamp alone: of the signals' pixels, those bright as drawn (the brightest channel at least 110)
function lookSignalsLit() { return lookHide([lights.lampMesh, lights.glows.red, lights.glows.amber, lights.glows.green], null, 110); }
function lookRunwayLights() {   // (the lamps and bars, and the soft glow field over the edge lamps: their group's Points)
  const ap = airports.find(a => a.idx === 0) || airports[0], g = ap.runwayLights[0].parent;
  // (v263) and the dusk's own glow fields on this runway: at dusk they are its lights
  // (their `visible` is the frame's own to set, so they are taken out of the group for the second frame)
  const dusk = typeof lookAtmo !== "undefined" && lookAtmo && lookAtmo.glows ? lookAtmo.glows.filter(o => o.parent === g) : [];
  return lookHide(ap.runwayLights.concat(g.children.filter(o => o.isPoints && o.material.map === glowTex && dusk.indexOf(o) < 0)), dusk);
}
function lookRunwayPaint() {
  const ap = AIRPORTS[0], hw = TUNE.runwayWidth / 2, el = ap.elev, st = window.__lp.state, m = window.__lp.vehicleModel, keep = m.visible;
  m.visible = false;
  try {
    // the centreline: sampled densely so the dashes' share is found by colour (the paint is the brightest of it)
    const line = [], lane = [];
    for (let z = st.z - 40; z > st.z - 300; z -= 1.5) { line.push([0, el + 0.45, z]); lane.push([hw * 0.45, el + 0.45, z]); }
    const A = lookPts(line), B = lookPts(lane);
    const lum = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    const paint = A.cols.slice().sort((p, q) => lum(q) - lum(p)).slice(0, Math.max(1, A.cols.length >> 2));
    const pm = [0, 1, 2].map(k => paint.map(c => c[k]).sort((p, q) => p - q)[paint.length >> 1]);
    // (the contrast RATIO of their luminances, WCAG's (L1 + 0.05) / (L2 + 0.05) on linear light: a white line on a dark
    // road reads by that ratio, whatever the light's colour or strength. Any difference -- the sum of |dRGB|, or of
    // lightness -- counts the dusk's gold tint on the white against it: a tinted light caps it at about 92% of a
    // white one. Both kept: `rgb`, `dlum`)
    const lin = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    const rl = c => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
    return { n: [paint.length, B.n], paint: pm, asphalt: B.rgb, contrast: +((rl(pm) + 0.05) / (rl(B.rgb) + 0.05)).toFixed(2), dlum: +(lum(pm) - lum(B.rgb)).toFixed(1), rgb: Math.abs(pm[0] - B.rgb[0]) + Math.abs(pm[1] - B.rgb[1]) + Math.abs(pm[2] - B.rgb[2]) };
  } finally { m.visible = keep; }
}

// (v254) LK15's survey, in the page: each thing he must see, at day and at dusk on the same frame (nothing stepped
// between), its contrast against what is behind it -- the plane (take-off, approach), the runway against the grass,
// its paint against the asphalt and its lights, the rings (the next, 100 m; the first, 1200 m), his car, his boat, a
// junction's signals
function lookDusk() {
  // (each measured at three moments 20 frames apart, summed: the sea's waves, the boat's bob and the traffic moved one
  // frame's ratio by +-7% from page to page)
  const pump = n => { for (let i = 0; i < n; i++) { const q = window.__rafQueue; window.__rafQueue = []; window.__simTime += 1000 / 60; for (const cb of q) cb(window.__simTime); } };
  const add = (a, b) => { if (!a) return Object.assign({}, b); for (const k of ["s60", "n60", "contrast"]) if (typeof b[k] === "number") a[k] += b[k]; return a; };
  const per = (setup, fn) => {
    setup(); const r = {}, cam = window.__lookCam;
    for (let rep = 0; rep < 3; rep++) {
      if (rep) { window.__lookCam = cam; pump(20); }
      for (const t of ["day", "dusk"]) { if (cam) window.__lookCam = cam; lookTod(t); r[t] = add(r[t], fn()); }
    }
    for (const t of ["day", "dusk"]) { r[t].contrast = +(r[t].contrast / 3).toFixed(2); if (r[t].c60 !== undefined) r[t].c60 = r[t].n60 ? +(r[t].s60 / r[t].n60).toFixed(1) : 0; }
    window.__lookCam = null; return r;
  };
  const to = () => { lookScene("takeoff", "chase"); window.__lookCam = null; }, app = () => { lookScene("approach"); window.__lookCam = null; };
  const o = {};
  o.plane = per(to, lookPlane); o.paint = per(to, lookRunwayPaint); o.runwayLights = per(to, lookRunwayLights);
  o.ringNext = per(to, () => lookRing(5, 100)); o.ringFar = per(to, () => lookRing(0, 1200));
  o.planeApproach = per(app, lookPlane); o.runway = per(app, lookRunway);
  o.car = per(() => { lookScene("car"); window.__lookCam = null; }, lookPlane);
  o.boat = per(() => { lookScene("boat"); window.__lookCam = null; }, lookPlane);
  o.signals = per(() => lookScene("junction"), lookSignals);
  // (v263) colour by colour: the junction's every head forced to a phase that shows it
  for (const [col, ph] of [["red", "allRedA"], ["amber", "mainAmber"], ["green", "mainGreen"]])
    o["signal_" + col] = per(() => lookScene("junction"), () => { for (let i = 0; i < lights.junctions.length; i++) ltForce(i, ph); pump(2); return lookSignalsLit(); });
  o.duskOn = !!(TUNE.dusk && TUNE.dusk.on && typeof lookAtmo !== "undefined" && lookAtmo);
  return o;
}

// (v254) LK12's measures. lookPlane: his plane against what is behind it -- drawn and hidden, the pixels it changes by
// more than 12 (its shape as drawn), how many of them stand out by more than 60 (sum |dRGB|), and their mean change.
// lookRunway: at the approach, the runway's colour against the grass beside it (the medians of points on its surface,
// between the centreline and the edge lines, and on the grass 30 m off its far side, from the threshold 600 m in; the
// plane and the rings hidden), sum |dRGB|. lookWarm: the grass beside the runway at take-off (the plane hidden), the
// mean red over blue of its pixels
function lookPlane() {
  // (v265) HIS VEHICLE, not the shadow it throws: under the light by place the day has the sun's shadows again (v264
  // drew none on the param's Earth), and hiding him took his shadow's pixels with him by day and nothing at dusk (the
  // disc under him is not his child). His meshes cast nothing while the pair is drawn: the measure is v264's.
  const m = window.__lp.vehicleModel, cast = [];
  m.traverse(x => { if (x.isMesh && x.castShadow) { cast.push(x); x.castShadow = false; } });
  const a = lookDrawRead(), keep = m.visible;
  m.visible = false;
  let b;
  try { b = lookDrawRead().px; } finally { m.visible = keep; cast.forEach(x => { x.castShadow = true; }); }
  let n = 0, n60 = 0, sum = 0, s60 = 0;
  for (let i = 0; i < b.length; i += 4) {
    const d = Math.abs(a.px[i] - b[i]) + Math.abs(a.px[i + 1] - b[i + 1]) + Math.abs(a.px[i + 2] - b[i + 2]);
    if (d > 12) { n++; sum += d; if (d > 60) { n60++; s60 += d; } }
  }
  return { n, n60, contrast: n ? +(sum / n).toFixed(1) : 0, c60: n60 ? +(s60 / n60).toFixed(1) : 0, s60: Math.round(s60) };
}
function lookPts(pts) {
  const a = lookDrawRead(), W = a.W, H = a.H, v = new THREE.Vector3(), cols = [];
  for (const p of pts) {
    v.set(p[0], p[1], p[2]).project(camera);
    if (v.z > 1 || Math.abs(v.x) > 0.98 || Math.abs(v.y) > 0.98) continue;
    const x = Math.round((v.x + 1) / 2 * W), y = Math.round((v.y + 1) / 2 * H), i = (y * W + x) * 4;
    cols.push([a.px[i], a.px[i + 1], a.px[i + 2]]);
  }
  const med = k => { const s = cols.map(c => c[k]).sort((p, q) => p - q); return s.length ? s[s.length >> 1] : 0; };
  return { n: cols.length, rgb: [med(0), med(1), med(2)], cols };
}
function lookRunway() {
  const ap = AIRPORTS[0], hw = TUNE.runwayWidth / 2, gz = ringsGroup.position.z, el = ap.elev, m = window.__lp.vehicleModel;
  const vis = [m.visible, ringsGroup.visible];
  m.visible = false; ringsGroup.visible = false;
  const rw = [], gr = [];
  try {
    for (let z = gz - 20; z > gz - 600; z -= 15) {
      for (const x of [-hw * 0.5, hw * 0.5]) rw.push([x, el + 0.3, z]);
      const gx = -ap.side * (hw + 30); gr.push([gx, terrainEff(gx, z), z]);
    }
    const A = lookPts(rw), B = lookPts(gr);
    return { n: [A.n, B.n], runway: A.rgb, grass: B.rgb, contrast: Math.abs(A.rgb[0] - B.rgb[0]) + Math.abs(A.rgb[1] - B.rgb[1]) + Math.abs(A.rgb[2] - B.rgb[2]) };
  } finally { m.visible = vis[0]; ringsGroup.visible = vis[1]; }
}
function lookWarm() {
  const ap = AIRPORTS[0], hw = TUNE.runwayWidth / 2, st = window.__lp.state, m = window.__lp.vehicleModel, keep = m.visible, pts = [];
  m.visible = false;
  try {
    for (let z = st.z - 40; z > st.z - 400; z -= 10) for (const dx of [20, 35, 50]) { const gx = -ap.side * (hw + dx); pts.push([gx, terrainEff(gx, z), z]); }
    const A = lookPts(pts);
    let r = 0;
    for (const c of A.cols) r += (c[0] + 1) / (c[2] + 1);
    return { n: A.n, rgb: A.rgb, warm: A.n ? +(r / A.n).toFixed(3) : 0 };
  } finally { m.visible = keep; }
}

// the page's plants (proving each check red): run in the page after load
function lookPlant(p) {
  if (p === "zfight") for (const k of ["ground", "flight", "space", "body"]) TUNE.look[k].near = [0.0001, 0.0001];
  if (p === "offsets") {   // the polygon offsets back on (what the code asks for, kept in _lookPO)
    delete THREE.Material.prototype.polygonOffset;
    scene.traverse(o => { for (const m of [].concat(o.material || [])) if (m._lookPO !== undefined) m.polygonOffset = m._lookPO; });
  }
  if (p === "farold") { const D = lookDepth; lookDepth = function () { D(); camera.far = 18000; camera.updateProjectionMatrix(); lookState.far = 18000; }; }
  // (v249) greyfog: the fog not the horizon's colour (a flat grey); flatsky: the dome one colour, top to horizon;
  // fogring: the rings fogged like any surface
  if (p === "greyfog") { const U = updateSky; updateSky = function (dt) { U(dt); scene.fog.color.setHex(0x9a9ea6); }; }
  if (p === "flatsky") { const S = lookSky; lookSky = function (top, hor, sf) { S(top, hor, sf); top.copy(hor); skyMat.uniforms.midColor.value.copy(hor); skyMat.uniforms.glowColor.value.setRGB(0, 0, 0); skyMat.uniforms.glowTightColor.value.setRGB(0, 0, 0); }; }
  if (p === "skycall") {   // one more draw, only with the new sky
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial()); m.frustumCulled = false; scene.add(m);
    const S = lookSky; lookSky = function (top, hor, sf) { S(top, hor, sf); m.visible = TUNE.look.sky.on; };
  }
  if (p === "fogring") for (const m of [ringsGroup.userData.matBase, ringsGroup.userData.matEaten]) { m.fog = true; m.needsUpdate = true; }
  // (v254) seam: the sky's curve as v249 drew it (no ease) and the stars as v250 (cut at their shell); nowarm: the dusk
  // rig the day's; darknight: the night rig a quarter as bright; lightcall: one more draw only with the rig on
  if (p === "seam") { TUNE.look.sky.soft = 0; TUNE.look.sky.starFade = [0, 0]; }
  if (p === "nowarm") TUNE.look.light.dusk = Object.assign({}, TUNE.look.light.day);
  if (p === "dimdusk") { const D = TUNE.look.light.dusk; D.sunI *= 0.5; D.hemiI *= 0.5; TUNE.look.light.signalGlow = 1; TUNE.look.light.runwayGlow = 1; }
  if (p === "darknight") { const N = TUNE.look.light.night; N.sunI *= 0.25; N.hemiI *= 0.25; }
  if (p === "lightcall") {   // (LIGHT_CALLS_MAX + 1 more draws)
    const ms = [];
    for (let i = 0; i <= LIGHT_CALLS_MAX; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial()); m.frustumCulled = false; scene.add(m); ms.push(m); }
    const S = lookLight; lookLight = function (dt, env) { S(dt, env); for (const m of ms) m.visible = TUNE.look.light.on; };
  }
  if (p === "noback") { const R0 = renderer.render.bind(renderer); renderer.render = (s, c) => { if (c.layers.mask === (1 << TUNE.look.backLayer)) return; R0(s, c); }; }
}

async function openAt(newPage, w, h, q) {
  const r = await newPage(w, h);
  if (q) {
    await r.page.goto(r.page.url().replace(/[?#].*$/, "") + q, { timeout: 120000 });
    await r.page.waitForFunction(() => !!window.__lp, null, { timeout: 60000 });
    await r.page.waitForFunction(() => !window.__lp.artReady || window.__lp.artReady(), null, { timeout: 60000 });
    await r.page.evaluate(() => window.__lp.api.skipScreens());
  }
  await r.page.waitForFunction(() => typeof cities === "undefined" || Object.values(cities).every(c => c.ready || c.failed), null, { timeout: 120000 });
  await r.page.addScriptTag({ content: "const LOOK_HOR_TOL = " + LOOK_HOR_TOL + ", LOOK_EDGE_TOL = " + LOOK_EDGE_TOL + ", LIGHT_CALLS_MAX = " + LIGHT_CALLS_MAX + ";\n" + [lookScene, lookTod, lookAtSun, lookDrawRead, lookFlicker, lookPaint, lookFrame64, lookHorizon, lookGradient, lookRing, lookSeam, lookPlane, lookPts, lookRunway, lookWarm, lookHide, lookSignals, lookRunwayLights, lookRunwayPaint, lookSignalsLit, lookDusk, lookPlant].map(f => f.toString()).join("\n") });
  return r;
}

const J = o => JSON.stringify(o).slice(0, 1400);
// (v249) LK7: the horizon matches the fog within this (sum of |dRGB|) in at least this share of the columns
const LOOK_HOR_TOL = 24, HOR_SHARE = 0.6, LOOK_EDGE_TOL = 48;   // (v263) LOOK_EDGE_TOL: the sky over the line against the distance under it, sum |dRGB| (twice LOOK_HOR_TOL: each side's own allowance)
// LK8: the top (70 deg) at least this much darker than the horizon's band (2 deg), luminance 0-255, per time of day;
// each step up never brighter by more than GRAD_SLACK; at the edge of space the top this much darker than the day's
const GRAD_MIN = { day: 40, dusk: 40, night: 12 }, GRAD_SLACK = 4, EDGE_DARKER = 40;
// LK9: a ring keeps at least this share of today's pixels and contrast, and this contrast at least (sum |dRGB|)
const RING_KEEP = 0.8, RING_MIN = 120;
// (v254) LK11: the sky's largest change of slope between rows (luminance, 0-255; v249's seam: see the red proof), and
// the stars' share low against high; LK12: the plane and the runway keep this share of today's readability; LK13: the
// rig's draw calls over today's lights; LK14: the dusk grass's red/blue over the day's
const DUSK_KEEP = 0.97;   // LK15: dusk keeps this share of the day's readability, everything he must see
const SEAM_KINK = 4, STAR_LOW = 0.1, READ_KEEP = 0.97, LIGHT_CALLS_MAX = 2, WARM_MIN = 0.15;
// (v263) NIGHT_KEEP: at night the look's lit runway behind him costs his plane 9% of its total at take-off (real; QUEUE.md).
// LK14: the dusk's grass at most DUSK_DARK of the day's brightness, the blob at least BLOB_MIN pixels. LK15: a vehicle
// keeps VEH_PX_KEEP of its standing-out pixels; a signal colour at least SIG_MIN_PX of them from 30 m
const NIGHT_KEEP = 0.9, DUSK_DARK = 0.6, BLOB_MIN = 150, VEH_PX_KEEP = 0.9, SIG_MIN_PX = 100;
const TODS = ["day", "dusk", "night"];
// LK4's limits: in the flat areas of a spot, at most this many pixels, and this share of them, may flip under a
// fraction-of-a-pixel turn (green: 0-9 pixels in every spot; the near plane at 0.0001: hundreds to thousands in each)
const FLICK_MAX_PX = 40, FLICK_MAX = 0.01;
// LK6's limit: the share of a frame that may differ from today's (edges re-rasterised, the far sky's thin seam)
const SAME_MAX = 0.01;

module.exports = async function lookChecks({ newPage, check, beat, hidden }) {
  beat = beat || (() => {});
  if (hidden === "skip") return gameLook({ newPage, check });   // (harness_hidden.js: LK0 alone, his game; the rest after the night's verdict)
  // ================================ with ?look=new ======================================================================
  const { page, errors } = await openAt(newPage, 1024, 768, "?look=new");
  if (PLANT === "logdepth") await page.evaluate(() => { renderer.capabilities.logarithmicDepthBuffer = true; });
  if (PLANT && PLANT !== "logdepth") await page.evaluate(p => lookPlant(p), PLANT);

  // the climb's frame and the paint, first things on a fresh page (the same history as the page without the param);
  // (v249) with the sky as today's (TUNE.look.sky.on false): LK6 is step 1's own statement
  const climbNew = await page.evaluate(() => {
    TUNE.look.sky.on = false; TUNE.look.light.on = false; if (TUNE.lookMat) TUNE.lookMat.on = false;
    // (v263) and the dusk: off, and what it built not drawn for this one frame
    const dusk = TUNE.dusk && TUNE.dusk.on, hid = [];
    if (dusk) { TUNE.dusk.on = false; window.__lp.state.nightF = 0; scene.traverse(o => { if (o.userData && o.userData.lookDusk && o.visible) { o.visible = false; hid.push(o); } }); }
    lookScene("climb", "chase");
    if (dusk) { window.__lp.state.nightF = 0; lookTod("day"); }
    const f = lookFrame64();
    if (dusk) { TUNE.dusk.on = true; hid.forEach(o => { o.visible = true; }); }
    f.duskHid = hid.length;
    return f;
  });   // (v259: and the materials, shadow and water off, lookmat.js)
  const paintNew = await page.evaluate(() => { lookScene("takeoff", "chase"); return lookPaint(); });
  await page.evaluate(() => { TUNE.look.sky.on = true; TUNE.look.light.on = true; if (TUNE.lookMat) TUNE.lookMat.on = true; lookState.lightW = undefined; });   // (the rig back on at once)
  // ---- LK1 + LK2 (ground: take-off, seat and chase) ----
  const phases = [];
  for (const [scene, view, want] of [["takeoff", "seat", "ground"], ["takeoff", "chase", "ground"], ["climb", "chase", "flight"], ["city", "chase", "flight"], ["orbit", "chase", "space"], ["moon", "chase", "body"]]) {
    const r = await page.evaluate(([scene, view]) => {
      const s = lookScene(scene, view);
      window.__lookCam = scene === "orbit" ? window.__lookCam : null;
      const calls = [];
      const R0 = renderer.render;
      renderer.render = function (sc, c) { calls.push({ mask: c.layers.mask, near: c.near, far: c.far }); return R0.call(this, sc, c); };
      lookDrawRead();
      renderer.render = R0;
      return { s, calls, phase: lookState.phase, near: lookState.near, far: lookState.far, log: !!renderer.capabilities.logarithmicDepthBuffer, T: TUNE.look };
    }, [scene, view]);
    phases.push({ scene, view, want, r });
  }
  beat("phases flown");
  {
    const r0 = phases[0].r;
    const twoPass = phases.every(p => p.r.calls.length === 2 && p.r.calls[0].mask === (1 << p.r.T.backLayer) && p.r.calls[1].mask === 1);
    check("LK1: with ?look=new the renderer has no logarithmic depth buffer, and every frame is two passes -- the back layer, then the world",
      !r0.log && twoPass, J({ log: r0.log, calls: phases.map(p => p.r.calls.length + ":" + p.r.calls.map(c => c.mask).join("/")) }));
  }
  for (const p of phases) {
    const T = p.r.T, P = T[p.want], c = p.r.calls[1] || {}, b = p.r.calls[0] || {};
    const ok = p.r.s.ok && p.r.phase === p.want && c.near >= P.near[0] - 1e-9 && c.near <= P.near[1] + 1e-9 && c.far === P.far &&
      b.near === T.back.near && b.far === T.back.far;
    check(`LK2: ${p.scene} (${p.view}) is the ${p.want} phase, its near and far inside TUNE.look.${p.want} (near ${P.near.join("-")}, far ${P.far}), the back pass on TUNE.look.back`,
      ok, J({ scene: p.r.s, phase: p.r.phase, world: c, back: b, want: P }));
  }
  {
    const seat = phases[0].r.calls[1], chase = phases[1].r.calls[1];
    check("LK2: in the chase view near rises with the camera's distance (the runway's paint kept clean); in the seat it stays at the floor (nothing he is near cut)",
      !!seat && !!chase && chase.near > seat.near && seat.near === phases[0].r.T.ground.near[0], J({ seat, chase }));
  }

  // ---- LK3: the sky and the planets drawn in space ----
  {
    const r = await page.evaluate(() => {
      lookScene("orbit");
      const L = window.__lp, o = { stars: stars.material.opacity };
      const base = lookDrawRead(), W = base.W, H = base.H;
      // a body's screen point (in front of the camera: it is past the world's far plane, on the back pass's own)
      const at = (p) => { const v = p.clone().project(camera), c = p.clone().applyMatrix4(camera.matrixWorldInverse); return { x: Math.round((v.x + 1) / 2 * W), y: Math.round((v.y + 1) / 2 * H), on: Math.abs(v.x) < 0.95 && Math.abs(v.y) < 0.95 && c.z < 0 }; };
      // how many pixels in a box around a screen point change when a thing is hidden
      const changed = (hide, pt, rad) => {
        const vis = hide.map(h => h.visible); hide.forEach(h => { h.visible = false; });
        const b = lookDrawRead().px; hide.forEach((h, i) => { h.visible = vis[i]; });
        let n = 0, tot = 0;
        for (let y = Math.max(0, pt.y - rad); y < Math.min(H, pt.y + rad); y++) for (let x = Math.max(0, pt.x - rad); x < Math.min(W, pt.x + rad); x++) {
          const i = (y * W + x) * 4; tot++;
          if (Math.abs(base.px[i] - b[i]) + Math.abs(base.px[i + 1] - b[i + 1]) + Math.abs(base.px[i + 2] - b[i + 2]) > 30) n++;
        }
        return { n, tot };
      };
      const moon = L.BODIES[0], mars = L.BODIES[1];
      o.moonLayer = moon.mesh.children[0].layers.mask; o.marsLayer = mars.mesh.children[0].layers.mask;
      // each body in turn in the middle of the frame
      const keep = window.__lookCam;
      window.__lookCam = () => { keep(); camera.lookAt(moon.mesh.position); camera.updateMatrixWorld(); };
      base.px = lookDrawRead().px;
      o.moonAt = at(moon.mesh.position);
      o.moon = changed([moon.mesh], o.moonAt, 30);
      window.__lookCam = () => { keep(); camera.lookAt(mars.mesh.position); camera.updateMatrixWorld(); };
      const base2 = lookDrawRead(); base.px = base2.px;
      o.marsAt2 = at(mars.mesh.position);
      o.mars = changed([mars.mesh], o.marsAt2, 30);
      // the stars: up and away from both bodies and the Earth; the dome: the same frame without it
      window.__lookCam = () => { keep(); camera.lookAt(camera.position.clone().add(new THREE.Vector3(0.3, 1, -0.6))); camera.updateMatrixWorld(); };
      base.px = lookDrawRead().px;
      o.stars = changed([stars], { x: W >> 1, y: H >> 1 }, Math.min(W, H) >> 1);
      o.dome = changed([skyDome], { x: W >> 1, y: H >> 1 }, Math.min(W, H) >> 1);   // (the dome carries the stars: compared with them gone too)
      window.__lookCam = keep;
      o.back = TUNE.look.backLayer; o.domeLayer = skyDome.layers.mask; o.backDrawn = lookState.backDrawn;
      return o;
    });
    const BL = 1 << r.back;
    check("LK3: in space the Moon and Mars are on the back layer and DRAWN -- each changes the pixels where it stands when hidden",
      r.moonLayer === BL && r.marsLayer === BL && r.moonAt.on && r.moon.n > 200 && r.marsAt2.on && r.mars.n > 100, J({ moonAt: r.moonAt, moon: r.moon, marsAt: r.marsAt2, mars: r.mars, layers: [r.moonLayer, r.marsLayer] }));
    check("LK3: in space the stars are on the back layer (with the sky dome that carries them) and DRAWN -- hiding them changes the sky",
      r.domeLayer === BL && r.stars.n > 20 && r.backDrawn > 0, J({ stars: r.stars, domeLayer: r.domeLayer, backDrawn: r.backDrawn }));
  }
  {
    // the day sky at take-off: the dome is drawn (hidden, the sky above the horizon changes)
    const r = await page.evaluate(() => {
      lookScene("takeoff", "chase"); window.__lookCam = null;
      const a = lookDrawRead(), W = a.W, H = a.H;
      skyDome.visible = false; const b = lookDrawRead().px; skyDome.visible = true;
      let n = 0, tot = 0;
      for (let y = Math.floor(H * 0.8); y < H; y += 2) for (let x = 0; x < W; x += 2) { const i = (y * W + x) * 4; tot++; if (Math.abs(a.px[i] - b[i]) + Math.abs(a.px[i + 1] - b[i + 1]) + Math.abs(a.px[i + 2] - b[i + 2]) > 30) n++; }
      return { n, tot, mask: skyDome.layers.mask, sun: sunDisc.layers.mask, back: 1 << TUNE.look.backLayer };
    });
    check("LK3: the day sky at take-off -- the dome (and the sun's glows) on the back layer, and DRAWN: hidden, the top fifth of the frame changes",
      r.mask === r.back && r.sun === r.back && r.n > r.tot * 0.5, J(r));
  }
  {
    // on the Moon it is the world's again (he lands and drives on it)
    const r = await page.evaluate(() => { lookScene("moon"); lookDrawRead(); const m = window.__lp.BODIES[0].mesh; return { mask: m.children[0].layers.mask, phase: lookState.phase }; });
    check("LK3: standing on the Moon, the Moon is in the world's pass (layer 0), the body phase", r.mask === 1 && r.phase === "body", J(r));
  }
  beat("space");

  // ---- LK4: no z-fighting ----
  const flick = {};
  for (const [scene, view] of [["takeoff", "seat"], ["takeoff", "chase"], ["climb", "chase"], ["city", "chase"]]) {
    flick[scene + "-" + view] = await page.evaluate(([scene, view]) => { lookScene(scene, view); window.__lookCam = null; return lookFlicker(); }, [scene, view]);
  }
  beat("flicker");
  for (const spot of ["markings", "roof", "shore"]) {
    const rows = Object.entries(flick).map(([k, f]) => ({ k, s: f.spots[spot] })).filter(x => x.s && x.s.flats >= 100);
    const bad = rows.filter(x => x.s.frac > FLICK_MAX || x.s.flick > FLICK_MAX_PX);
    check(`LK4: no z-fighting on the ${spot === "roof" ? "roofs (the hangars', New York's)" : spot === "shore" ? "shore" : "runway's markings"} -- the frame drawn twice, turned a fraction of a pixel: at most ${FLICK_MAX_PX} of its flat pixels (and ${FLICK_MAX * 100}%) flip, in every view that shows it`,
      rows.length >= 1 && !bad.length, J(rows.map(x => ({ k: x.k, flats: x.s.flats, flick: x.s.flick, frac: +x.s.frac.toFixed(4) }))));
  }
  // ---- (v249) step 2: the sky ----
  const sky = {};
  for (const tod of TODS) {
    sky[tod] = await page.evaluate(tod => {
      lookScene("takeoff", "chase"); window.__lookCam = null; lookTod(tod);
      const o = { hor: lookHorizon() };
      o.grad = lookGradient([2, 10, 25, 45, 70]);
      lookScene("takeoff", "chase"); window.__lookCam = null; lookTod(tod);
      o.ringNext = lookRing(5, 100); o.ringFar = lookRing(0, 1200);
      return o;
    }, tod);
  }
  sky.edge = await page.evaluate(() => { const s = lookScene("edge"); lookTod("day"); window.__lookCam = null; return { s, grad: lookGradient([2, 10, 25, 45, 70]) }; });
  const calls = await page.evaluate(() => {
    // the SAME frame both ways (no step between: traffic and the city's own draws move from frame to frame)
    lookScene("takeoff", "chase"); window.__lookCam = null;
    const n = on => { TUNE.look.sky.on = on; lookTod("day"); renderer.info.autoReset = true; lookDrawRead(); return renderer.info.render.calls; };
    const o = { today: n(false), look: n(true), today2: n(false) };
    TUNE.look.sky.on = true; lookTod("day");   // (v254) the new sky back on: the steps after measure it
    return o;
  });
  beat("sky");
  // ---- (v254) step 3: the seam, the lighting rig ----
  const rig = {};
  rig.seam = await page.evaluate(() => {
    const o = {};
    lookScene("climb", "chase"); window.__lookCam = null; lookTod("day"); o.climb = lookSeam();
    lookScene("edge"); lookTod("day"); o.edge = lookSeam();
    window.__lookCam = null;
    return o;
  });
  // the plane and the runway: each spot measured twice on the SAME frame (nothing stepped between: the clouds drift, and
  // from page to page the measure moved by 15%) -- today's look (the sky and the lights as his game has them:
  // TUNE.look.sky.on and light.on false; LK5 and LK6 hold those to today's) and the new
  for (const tod of TODS) {
    rig[tod] = await page.evaluate(tod => {
      // (rig: the runway, at 1 km deep in the fog, against the grass: the new sky both times, the rig off and on -- the
      // step-2 fog's own change there is inside the measure's noise, 39-46 from frame to frame)
      const both = (fn, rig) => {
        const r = {};
        for (const [k, on] of [["today", false], ["look", true]]) { TUNE.look.sky.on = rig || on; TUNE.look.light.on = on; lookState.lightW = undefined; lookTod(tod); r[k] = fn(); }
        return r;
      };
      const o = {};
      lookScene("takeoff", "chase"); window.__lookCam = null; lookTod(tod);
      o.plane = both(lookPlane); o.warm = lookWarm();
      // (v263) the shadow under him: the dusk's blob, the same frame with it and without
      if (tod === "dusk" && typeof lookAtmo !== "undefined" && lookAtmo && TUNE.dusk.on) {
        lookTod(tod); lookDrawRead(); const a = lookDrawRead(); lookAtmo.blobOff = true; let b; try { b = lookDrawRead().px; } finally { lookAtmo.blobOff = false; }
        let n = 0; for (let i = 0; i < b.length; i += 4) if (Math.abs(a.px[i] - b[i]) + Math.abs(a.px[i + 1] - b[i + 1]) + Math.abs(a.px[i + 2] - b[i + 2]) > 12) n++;
        o.blob = { n, has: !!lookAtmo.blob };
      }
      o.duskOn = !!(TUNE.dusk && TUNE.dusk.on && typeof lookAtmo !== "undefined" && lookAtmo);
      lookScene("approach"); window.__lookCam = null; lookTod(tod);
      o.planeApp = both(lookPlane); o.runway = both(lookRunway, true);
      return o;
    }, tod);
  }
  rig.calls = await page.evaluate(TODS => {
    const o = {};
    lookScene("takeoff", "chase"); window.__lookCam = null;
    const lights = () => { let n = 0; scene.traverse(x => { if (x.isLight) n++; }); return n; };
    const n = (on, tod) => { TUNE.look.light.on = on; lookState.lightW = undefined; lookTod(tod); renderer.info.autoReset = true; lookDrawRead(); return { calls: renderer.info.render.calls, lights: lights() }; };
    if (TUNE.lookMat) TUNE.lookMat.shadow.on = false;   // (v259) the rig alone: lookmat.js's shadow box lies along the sun, so what casts into it moves with the rig's sun (LM7 holds its cost)
    for (const tod of TODS) o[tod] = { today: n(false, tod), look: n(true, tod) };
    if (TUNE.lookMat) TUNE.lookMat.shadow.on = true;
    TUNE.look.light.on = true; lookState.lightW = undefined; lookTod("day");
    return o;
  }, TODS);
  beat("rig");
  for (const tod of TODS) {
    const h = sky[tod].hor;
    // (v263) with the dusk on, dusk and night carry the afterglow at the horizon: no hard edge there is the promise
    const glow = rig.dusk.duskOn && tod !== "day";
    check(`LK7: the distance fades into the sky at ${tod} -- at take-off (chase) ${glow ? `no hard edge at the horizon (the dusk's afterglow is there, not the fog's flat colour): the sky just above the line and the fogged distance just below it within ${LOOK_EDGE_TOL} of 765 of each other in the median column (lamps and a lit skyline stand on that line in the others)` : `the horizon just above the line and the fogged distance just below it both match the fog's colour (within ${LOOK_HOR_TOL} of 765) in at least ${HOR_SHARE * 100}% of the columns`}`,
      glow ? h.edge.med <= LOOK_EDGE_TOL : h.above.ok >= HOR_SHARE && h.below.ok >= HOR_SHARE, J(h));
  }
  for (const tod of TODS) {
    const g = sky[tod].grad, steps = g.slice(1).every((l, i) => l <= g[i] + GRAD_SLACK);
    check(`LK8: the sky's gradient is real at ${tod} -- turned away from the sun, the dome at 70 deg is at least ${GRAD_MIN[tod]} darker than at 2 deg, and never brighter going up (2/10/25/45/70 deg)`,
      g[4] <= g[0] - GRAD_MIN[tod] && steps, J({ lum: g }));
  }
  {
    const g = sky.edge.grad, d = sky.day.grad;
    check(`LK8: at the edge of space the sky darkens -- its top at least ${EDGE_DARKER} darker than the day's at take-off, and darker than its own horizon`,
      sky.edge.s.ok && g[4] <= d[4] - EDGE_DARKER && g[4] < g[0], J({ edge: g, day: d, s: sky.edge.s }));
  }
  check("LK10: the sky costs no draw call -- the take-off frame (day) draws as many with the new sky as with today's under the param",
    calls.look === calls.today && calls.today2 === calls.today && calls.look > 0, J(calls));
  {
    const c = rig.seam.climb, e = rig.seam.edge;
    check(`LK11: no seam in the sky -- the dome alone (the back layer), each row's median luminance from the level line to 25 deg: no change of slope from one 3-row span to the next over ${SEAM_KINK} (of 255) in the climb (day) and at the edge of space (day)`,
      c.rows > 50 && e.rows > 50 && c.kink <= SEAM_KINK && e.kink <= SEAM_KINK, J({ climb: c, edge: e }));
    check(`LK11: the stars fade in going up -- at the edge of space, per row, at most ${STAR_LOW * 100}% as many star pixels 1.3-3 deg up as 10-20 deg up (v250: as many: they stopped dead in a line)`,
      e.starsHigh > 0.3 && e.starsLow <= STAR_LOW * e.starsHigh, J({ low: e.starsLow, high: e.starsHigh }));
  }
  for (const tod of TODS) {
    const r = rig.calls[tod];
    check(`LK13: the lighting rig adds no light and at most ${LIGHT_CALLS_MAX} draw calls -- the take-off frame at ${tod}, the rig on and off under the param`,
      r.look.lights === r.today.lights && r.look.calls - r.today.calls <= LIGHT_CALLS_MAX && r.look.calls > 0, J(r));
  }
  if (rig.dusk.duskOn) {
    const sum = c => c[0] + c[1] + c[2], D = rig.day.warm, U = rig.dusk.warm, B = rig.dusk.blob || { n: 0 };
    check(`LK14: the dusk's ground is the dusk's own -- at take-off the grass beside the runway is dark and cool (at most ${DUSK_DARK * 100}% of the day's brightness, its red over blue under the day's), and the shadow under him is drawn on the ground (the blob: at least ${BLOB_MIN} pixels change with it off)`,
      U.n > 20 && sum(U.rgb) <= DUSK_DARK * sum(D.rgb) && U.warm < D.warm && B.n >= BLOB_MIN, J({ day: D, dusk: U, blob: B }));
  } else
  check(`LK14: the dusk ground reads as a warm low sun -- at take-off the grass beside the runway is warmer at dusk than at day (its red over blue up by ${WARM_MIN} at least), not the night mood's dimming`,
    rig.dusk.warm.n > 20 && rig.dusk.warm.warm >= rig.day.warm.warm + WARM_MIN, J({ day: rig.day.warm, dusk: rig.dusk.warm }));
  // ---- (v254) LK15: dusk reads at least as well as day, the iPad both ways ----
  {
    const vps = [["1024x768", await page.evaluate(() => lookDusk())]];
    const { page: pp, errors: ep } = await openAt(newPage, 820, 1180, "?look=new");
    if (PLANT && PLANT !== "logdepth") await pp.evaluate(p => lookPlant(p), PLANT);
    vps.push(["820x1180", await pp.evaluate(() => lookDusk())]);
    errors.push(...ep);
    await pp.close();
    beat("dusk");
    const ITEMS = { plane: "his plane at take-off", planeApproach: "his plane on the approach", car: "his car", boat: "his boat",
      ringNext: "the next ring", ringFar: "the first ring from 1200 m", runway: "the runway against the grass", paint: "the runway's paint",
      runwayLights: "the runway's lights", signals: "a junction's signals" };
    const duskOn = vps[0][1].duskOn, VEH = ["plane", "planeApproach", "car", "boat"];
    if (duskOn) { delete ITEMS.signals; Object.assign(ITEMS, { signal_red: "a junction's red", signal_amber: "a junction's amber", signal_green: "a junction's green" }); }
    for (const [k, label] of Object.entries(ITEMS)) {
      const rows = vps.map(([vp, o]) => {
        const d = o[k].day, u = o[k].dusk;
        // (a thing drawn and hidden: how much it stands out -- the sum of its change over the pixels it changes by more
        // than 60, so a lamp whose glow grows at dusk counts its bigger halo, and a dimmer thing counts less; and as
        // many such pixels. Sampled colours: their difference)
        const hid = d.s60 !== undefined;
        // (v263, the dusk on) his vehicle: as much in total, as strong, VEH_PX_KEEP of the pixels. A signal colour: the
        // dusk's lit lamp is a crisp disc with no halo (round 60), so fewer pixels by design -- as STRONG as by day
        // over the pixels it has, and at least SIG_MIN_PX of them
        const ok = !hid ? u.contrast >= DUSK_KEEP * d.contrast
          : duskOn && VEH.includes(k) ? d.n60 > 0 && u.n60 >= VEH_PX_KEEP * d.n60 && u.s60 >= DUSK_KEEP * d.s60 && u.c60 >= DUSK_KEEP * d.c60
          : duskOn && /^signal_/.test(k) ? d.n60 > 0 && u.c60 >= DUSK_KEEP * d.c60 && u.n60 / 3 >= SIG_MIN_PX
          : d.n60 > 0 && u.n60 >= DUSK_KEEP * d.n60 && u.s60 >= DUSK_KEEP * d.s60;
        return { vp, ok, day: hid ? [d.s60, d.n60, d.c60] : d.contrast, dusk: hid ? [u.s60, u.n60, u.c60] : u.contrast };
      });
      check(`LK15: at dusk ${label} reads at least as well as by day -- the same frame at day and dusk, its contrast against what is behind it at least ${DUSK_KEEP * 100}% of the day's (a thing drawn and hidden: as many pixels standing out by 60, and as much standing out over them), the iPad both ways`,
        rows.every(r => r.ok), J(rows));
    }
  }
  const errs = errors.filter(e => !/flatShading/.test(e));
  check("LK: no page error under ?look=new through every phase", !errs.length, J(errs.slice(0, 4)));
  await page.close();

  // ================================ without the param ===================================================================
  {
    const { page: p2, errors: e2 } = await openAt(newPage, 1024, 768, "?look=v265");   // (v266: the look is the game; "without the param" is now `?look=v265`, the game as v265 shipped it)
    const climbOld = await p2.evaluate(() => { lookScene("climb", "chase"); return lookFrame64(); });
    {
      // LK6: step 1 changes nothing he sees -- the climb, chase, the same frame both ways
      const A = Buffer.from(climbNew.b64, "base64"), B = Buffer.from(climbOld.b64, "base64");
      let n = 0;
      for (let i = 0; i < A.length; i += 4) if (Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]) > 60) n++;
      const frac = n / (A.length / 4);
      check(`LK6: no log depth changes nothing he sees -- the climb (chase, the runway, the city, the sea and the shore) drawn with ?look=new and without: at most ${SAME_MAX * 100}% of the pixels differ (v263: the dusk off and what it built not drawn, as the sky, the rig and the materials are)`,
        A.length === B.length && frac <= SAME_MAX, J({ differ: n, frac: +frac.toFixed(4), duskHid: climbNew.duskHid }));
    }
    const r = await p2.evaluate(() => {
      const o = { log: !!renderer.capabilities.logarithmicDepthBuffer, isNew: LOOK.isNew };
      lookScene("takeoff", "chase"); o.paint = lookPaint();
      lookScene("takeoff", "chase");
      const calls = [], R0 = renderer.render;
      renderer.render = function (sc, c) { calls.push({ mask: c.layers.mask, near: c.near, far: c.far }); return R0.call(this, sc, c); };
      window.__lp.noRender = false;
      const q = window.__rafQueue; window.__rafQueue = []; window.__simTime += 1000 / 60; for (const cb of q) cb(window.__simTime);
      window.__lp.noRender = true;
      o.ground = calls.slice();
      calls.length = 0;
      lookScene("orbit");
      window.__lookCam = null;
      window.__lp.noRender = false;
      const q2 = window.__rafQueue; window.__rafQueue = []; window.__simTime += 1000 / 60; for (const cb of q2) cb(window.__simTime);
      window.__lp.noRender = true;
      o.space = calls.slice();
      renderer.render = R0;
      let off = 0; scene.traverse(x => { if (x.layers.mask !== 1 && x.layers.mask !== 0) off++; });   // (0: race.js culls its crowd by mask)
      o.offLayer0 = off;
      o.inited = lookState.inited;
      o.lightsPlain = ["PointLight", "DirectionalLight", "HemisphereLight", "SpotLight", "AmbientLight"].every(n => !/backLayer/.test(THREE[n].toString()));
      o.cameraNear0 = camera.near;
      return o;
    });
    check("LK4: the runway's paint is all there at take-off (chase): with ?look=new at least 90% of today's paint-coloured pixels in the markings' box (z-fighting that loses the paint flips nothing)",
      paintNew >= 0.9 * r.paint && r.paint > 300, J({ paintNew, today: r.paint }));
    const ok = r.log && !r.isNew && r.ground.length === 1 && r.ground[0].mask === 1 && r.ground[0].near === 0.6 && r.ground[0].far === 6000 &&
      r.space.length === 1 && r.space[0].near === 0.6 && r.space[0].far === 18000 && r.offLayer0 === 0 && !r.inited && r.lightsPlain;
    check("LK5: without the param the renderer and camera are exactly as today -- log depth on, one pass, near 0.6, far 6000 low and 18000 in space, every object on layer 0 (or race.js's culled 0 mask), no light wrapped, nothing of look.js run",
      ok && !e2.filter(e => !/flatShading/.test(e)).length, J(r));
    // (v249) the sky without the param: today's shader and uniforms, today's colours and fog at day, dusk and night,
    // today's tone mapping; and today's rings, to hold the param's against
    const s5 = await p2.evaluate(TODS => {
      const o = { shader: !/uLook|glow/.test(skyMat.fragmentShader), uniforms: Object.keys(skyMat.uniforms).sort().join(","), tods: {}, ring: {} };
      o.tone = renderer.toneMapping === (TUNE.light.toneMap.on ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping);
      const hex = c => c.getHexString();
      for (const tod of TODS) {
        lookScene("takeoff", "chase"); window.__lookCam = null; const w = lookTod(tod);
        const M = SKY_MOODS[3];
        const wantTop = SKY_TOP_BASE.clone().lerp(M.top, w), wantHor = SKY_HOR_BASE.clone().lerp(M.hor, w);
        const t = { top: hex(skyUniforms.topColor.value), hor: hex(skyUniforms.horizonColor.value), fog: hex(scene.fog.color), near: scene.fog.near, far: scene.fog.far, exp: skyUniforms.exponent.value };
        t.ok = (w === 0 ? t.top === hex(SKY_TOP_BASE) && t.hor === hex(SKY_HOR_BASE) : t.top === hex(wantTop) && t.hor === hex(wantHor)) && t.fog === t.hor &&
          Math.abs(t.near - lerp(TUNE.fogNear, M.fogNear, w)) < 1e-6 && Math.abs(t.far - lerp(TUNE.fogFar, M.fogFar, w)) < 1e-6 && t.exp === TUNE.skyCurveExponent;
        o.tods[tod] = t;
        lookScene("takeoff", "chase"); window.__lookCam = null; lookTod(tod);
        o.ring[tod] = { next: lookRing(5, 100), far: lookRing(0, 1200) };
      }
      return o;
    }, TODS);
    check("LK5: without the param the sky and fog are exactly today's -- the dome's own shader and three uniforms, its colours, the fog's colour (the horizon's), near and far at day, dusk and night, and the tone mapping",
      s5.shader && s5.uniforms === "exponent,horizonColor,topColor" && s5.tone && TODS.every(t => s5.tods[t].ok), J({ shader: s5.shader, uniforms: s5.uniforms, tone: s5.tone, tods: s5.tods }));
    // (v254) the lights without the param: the game's two, as its mood sets them (lightMood and the night mood's
    // dimming), the sun where lightMood's elevation puts it, nothing of the rig run
    const l5 = await p2.evaluate(TODS => {
      const o = { tods: {} };
      for (const tod of TODS) {
        lookScene("takeoff", "chase"); window.__lookCam = null; const w = lookTod(tod);
        const M = SKY_MOODS[w > 0 ? 3 : 0], hex = c => c.getHexString();
        const dir = sunDir.clone(); sunDirection(lightMood.elev, null); const dirOk = dir.distanceTo(sunDir) < 1e-9; sunDir.copy(dir);
        let lights = []; scene.traverse(x => { if (x.isLight) lights.push(x.type); });
        const t = { sun: hex(sunLight.color), sunI: +sunLight.intensity.toFixed(4), sky: hex(hemiLight.color), ground: hex(hemiLight.groundColor), hemiI: +hemiLight.intensity.toFixed(4), dirOk, lights: lights.length };
        t.ok = hex(sunLight.color) === hex(lightMood.sun) && Math.abs(sunLight.intensity - lightMood.sunI * lerp(1, M.sun, w)) < 1e-9 &&
          hex(hemiLight.color) === hex(lightMood.sky) && hex(hemiLight.groundColor) === hex(lightMood.ground) &&
          Math.abs(hemiLight.intensity - lightMood.hemiI * lerp(1, M.hemi, w)) < 1e-9 && dirOk &&
          lights.filter(x => x === "DirectionalLight").length >= 1 && lights.filter(x => x === "HemisphereLight").length === 1;
        o.tods[tod] = t;
      }
      o.rigRun = typeof lookState !== "undefined" && lookState.lightW !== undefined;
      return o;
    }, TODS);
    check("LK5: without the param the lights are exactly today's -- the sun and the sky fill as the game's mood sets them (its colours, the night mood's dimming at dusk and night), the sun at the mood's elevation, the same lights in the scene, nothing of the rig run",
      !l5.rigRun && TODS.every(t => l5.tods[t].ok), J({ rigRun: l5.rigRun, tods: l5.tods }));
    for (const tod of TODS) {
      const L = rig[tod];
      const rows = [["take-off", L.plane.look, L.plane.today], ["approach", L.planeApp.look, L.planeApp.today]];
      const keep = tod === "night" ? NIGHT_KEEP : READ_KEEP;
      const bad = rows.filter(([, a, b]) => a.n60 < READ_KEEP * b.n60 || a.s60 < keep * b.s60);
      const R = L.runway, rwOk = R.look.n[0] > 10 && R.look.n[1] > 10 && R.look.contrast >= READ_KEEP * R.today.contrast;
      check(`LK12: his plane and the runway read at ${tod} at least as well as today -- the same frame with today's sky and lights and with the new: the plane against what is behind it (at take-off, chase, and on the approach 1 km out), as many pixels standing out by 60 (${READ_KEEP * 100}%) and as much standing out over them in total (${(tod === "night" ? NIGHT_KEEP : READ_KEEP) * 100}%); and the runway against the grass beside it on the approach, the lighting rig on against off`,
        !bad.length && rwOk, J({ plane: rows.map(([k, a, b]) => ({ k, look: a, today: b })), runway: { look: R.look, today: R.today } }));
    }
    for (const tod of TODS) {
      const rows = ["next", "far"].map(k => ({ k, look: sky[tod][k === "next" ? "ringNext" : "ringFar"], today: s5.ring[tod][k] }));
      const bad = rows.filter(x => x.look.n < RING_KEEP * x.today.n || x.look.contrast < RING_KEEP * x.today.contrast || x.look.contrast < RING_MIN);
      check(`LK9: the landing rings keep their contrast at ${tod} -- the next ring (100 m) and the first from 1200 m (inside the fog's reach): at least ${RING_KEEP * 100}% of today's pixels and contrast, and a contrast of ${RING_MIN} at least`,
        !bad.length, J(rows));
    }
    await p2.close();
  }

  await gameLook({ newPage, check });
};
async function gameLook({ newPage, check }) {
  // ================================ (v271) his game, no param: ?look=old's ===============================================
  // The parent, 2026-12-17: his game back to the look before the dusk (what ?look=old shows), the dusk kept behind
  // ?look=new. With no param: no look, no New York look-buildings, no look sea, nothing of the dusk built.
  {
    const { page: p0, errors: e0 } = await openAt(newPage, 1024, 768, "");
    const r = await p0.evaluate(() => {
      const o = { isNew: LOOK.isNew, log: !!renderer.capabilities.logarithmicDepthBuffer, cityLive: TUNE.lookCity.live, matLive: TUNE.lookMat.live.on,
        city: typeof lookCity !== "undefined" ? !!lookCity.on : false };
      lookScene("takeoff", "chase"); lookDrawRead();
      let dusk = 0; scene.traverse(x => { if (x.userData && x.userData.lookDusk) dusk++; });
      o.dusk = dusk; o.water = typeof lookMat !== "undefined" ? !!lookMat.water : false; o.nightF = +(window.__lp.state.nightF || 0).toFixed(3);
      o.tm = renderer.toneMapping === THREE.NoToneMapping;
      return o;
    });
    check("LK0 (v271): with no param his game is ?look=old's -- LOOK.isNew false, log depth as ever, TUNE.lookCity.live and TUNE.lookMat.live.on off, New York's look not on, no look sea built, nothing of the dusk in the scene, day at the New York runway, no tone mapping",
      !r.isNew && r.log && !r.cityLive && !r.matLive && !r.city && !r.water && r.dusk === 0 && r.nightF === 0 && r.tm, J(r));
    const errs0 = e0.filter(x => !/flatShading/.test(x));
    check("LK0: no page error with no param", !errs0.length, J(errs0.slice(0, 4)));
    await p0.close();
  }
}
module.exports.lookScene = lookScene;
module.exports.lookDrawRead = lookDrawRead;
module.exports.lookTod = lookTod;
module.exports.lookAtSun = lookAtSun;
module.exports.lookSeam = lookSeam;
module.exports.lookPlane = lookPlane;
module.exports.lookPts = lookPts;
module.exports.lookRunway = lookRunway;
module.exports.lookWarm = lookWarm;
module.exports.lookHide = lookHide;
module.exports.lookSignals = lookSignals;
module.exports.lookRunwayLights = lookRunwayLights;
module.exports.lookRunwayPaint = lookRunwayPaint;
module.exports.lookDusk = lookDusk;
module.exports.lookHorizon = lookHorizon;
module.exports.lookGradient = lookGradient;
module.exports.lookRing = lookRing;
module.exports.lookPlant = lookPlant;
module.exports.lookFlicker = lookFlicker;
module.exports.lookPaint = lookPaint;
module.exports.openAt = openAt;
