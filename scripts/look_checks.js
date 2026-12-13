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
// Each was proved red: LOOK_PLANT=zfight (the near plane 0.0001, no precision left at distance: LK4),
// =offsets (the code's polygon offsets back on: LK6, the beaches swallowed), =farold (far 18000 everywhere: LK2),
// =noback (the back pass drawn empty: LK3), =logdepth (log depth back on under the param: LK1); LK5 against a
// scene.js built with log depth off for everyone; LK1-LK4 against v247 (no look.js at all).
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
  updateSky(0); updateAtmosphere(0);
  return f;
}

// one frame drawn as the game draws it (the param's two passes, or the plain one), its pixels read straight after
function lookDrawRead() {
  const R = renderer, gl = R.getContext(), W = gl.drawingBufferWidth, H = gl.drawingBufferHeight;
  if (window.__lookCam) window.__lookCam();
  camera.updateMatrixWorld();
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
  return { yh, H, fog: "#" + fc.getHexString(), above: side([3, 4, 5, 6]), below: side([-1, -2, -3]) };
}

// (v249) LK8's measure: the dome's brightness by height -- the camera turned away from the sun (and the city), aimed at
// each elevation in turn, the median luminance of the frame's middle block (the back layer's dome as drawn)
function lookGradient(elevs) {
  const st = window.__lp.state, P = camera.position.clone(), az = Math.atan2(-sunDir.x, -sunDir.z);
  const keep = window.__lookCam, out = [];
  for (const e of elevs) {
    const d = new THREE.Vector3(Math.sin(az) * Math.cos(e * Math.PI / 180), Math.sin(e * Math.PI / 180), Math.cos(az) * Math.cos(e * Math.PI / 180));
    window.__lookCam = () => { camera.position.copy(P); camera.up.set(0, 1, 0); camera.lookAt(P.clone().add(d)); camera.updateMatrixWorld(); };
    const a = lookDrawRead(), W = a.W, H = a.H, L = [];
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
  await r.page.addScriptTag({ content: "const LOOK_HOR_TOL = " + LOOK_HOR_TOL + ";\n" + [lookScene, lookTod, lookDrawRead, lookFlicker, lookPaint, lookFrame64, lookHorizon, lookGradient, lookRing, lookPlant].map(f => f.toString()).join("\n") });
  return r;
}

const J = o => JSON.stringify(o).slice(0, 1400);
// (v249) LK7: the horizon matches the fog within this (sum of |dRGB|) in at least this share of the columns
const LOOK_HOR_TOL = 24, HOR_SHARE = 0.6;
// LK8: the top (70 deg) at least this much darker than the horizon's band (2 deg), luminance 0-255, per time of day;
// each step up never brighter by more than GRAD_SLACK; at the edge of space the top this much darker than the day's
const GRAD_MIN = { day: 40, dusk: 40, night: 12 }, GRAD_SLACK = 4, EDGE_DARKER = 40;
// LK9: a ring keeps at least this share of today's pixels and contrast, and this contrast at least (sum |dRGB|)
const RING_KEEP = 0.8, RING_MIN = 120;
const TODS = ["day", "dusk", "night"];
// LK4's limits: in the flat areas of a spot, at most this many pixels, and this share of them, may flip under a
// fraction-of-a-pixel turn (green: 0-9 pixels in every spot; the near plane at 0.0001: hundreds to thousands in each)
const FLICK_MAX_PX = 40, FLICK_MAX = 0.01;
// LK6's limit: the share of a frame that may differ from today's (edges re-rasterised, the far sky's thin seam)
const SAME_MAX = 0.01;

module.exports = async function lookChecks({ newPage, check, beat }) {
  beat = beat || (() => {});
  // ================================ with ?look=new ======================================================================
  const { page, errors } = await openAt(newPage, 1024, 768, "?look=new");
  if (PLANT === "logdepth") await page.evaluate(() => { renderer.capabilities.logarithmicDepthBuffer = true; });
  if (PLANT && PLANT !== "logdepth") await page.evaluate(p => lookPlant(p), PLANT);

  // the climb's frame and the paint, first things on a fresh page (the same history as the page without the param);
  // (v249) with the sky as today's (TUNE.look.sky.on false): LK6 is step 1's own statement
  const climbNew = await page.evaluate(() => { TUNE.look.sky.on = false; lookScene("climb", "chase"); return lookFrame64(); });
  const paintNew = await page.evaluate(() => { lookScene("takeoff", "chase"); return lookPaint(); });
  await page.evaluate(() => { TUNE.look.sky.on = true; });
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
    return o;
  });
  beat("sky");
  for (const tod of TODS) {
    const h = sky[tod].hor;
    check(`LK7: the distance fades into the sky at ${tod} -- at take-off (chase) the horizon just above the line and the fogged distance just below it both match the fog's colour (within ${LOOK_HOR_TOL} of 765) in at least ${HOR_SHARE * 100}% of the columns`,
      h.above.ok >= HOR_SHARE && h.below.ok >= HOR_SHARE, J(h));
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
  const errs = errors.filter(e => !/flatShading/.test(e));
  check("LK: no page error under ?look=new through every phase", !errs.length, J(errs.slice(0, 4)));
  await page.close();

  // ================================ without the param ===================================================================
  {
    const { page: p2, errors: e2 } = await openAt(newPage, 1024, 768, "");
    const climbOld = await p2.evaluate(() => { lookScene("climb", "chase"); return lookFrame64(); });
    {
      // LK6: step 1 changes nothing he sees -- the climb, chase, the same frame both ways
      const A = Buffer.from(climbNew.b64, "base64"), B = Buffer.from(climbOld.b64, "base64");
      let n = 0;
      for (let i = 0; i < A.length; i += 4) if (Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]) > 60) n++;
      const frac = n / (A.length / 4);
      check(`LK6: no log depth changes nothing he sees -- the climb (chase, the runway, the city, the sea and the shore) drawn with ?look=new and without: at most ${SAME_MAX * 100}% of the pixels differ`,
        A.length === B.length && frac <= SAME_MAX, J({ differ: n, frac: +frac.toFixed(4) }));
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
    for (const tod of TODS) {
      const rows = ["next", "far"].map(k => ({ k, look: sky[tod][k === "next" ? "ringNext" : "ringFar"], today: s5.ring[tod][k] }));
      const bad = rows.filter(x => x.look.n < RING_KEEP * x.today.n || x.look.contrast < RING_KEEP * x.today.contrast || x.look.contrast < RING_MIN);
      check(`LK9: the landing rings keep their contrast at ${tod} -- the next ring (100 m) and the first from 1200 m (inside the fog's reach): at least ${RING_KEEP * 100}% of today's pixels and contrast, and a contrast of ${RING_MIN} at least`,
        !bad.length, J(rows));
    }
    await p2.close();
  }
};
module.exports.lookScene = lookScene;
module.exports.lookDrawRead = lookDrawRead;
module.exports.lookTod = lookTod;
module.exports.lookFlicker = lookFlicker;
module.exports.lookPaint = lookPaint;
module.exports.openAt = openAt;
