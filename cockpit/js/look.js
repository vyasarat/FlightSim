"use strict";
// WORKING RULES -- THE NEW LOOK'S SWITCH (v248; ART.md step 2, the art sprint's slice: the New York runway at take-off)
//
// The whole slice lives behind one hidden param, `?look=new`, read ONCE at load into LOOK.isNew. Every step of the
// slice hangs off that flag and nothing else. Without the param his game is the game as it shipped, byte for byte in
// behaviour: this file then builds nothing (no three.js object: three draws Math.random for every id, and the stream
// is shared), wraps nothing, and main.js draws with the plain `renderer.render(scene, camera)` it always did.
//
// Step 1 (v248): no logarithmic depth buffer. Log depth writes gl_FragDepth from every fragment, which turns off the
// GPU's early depth test -- the dearest thing on this iPad. Without it, depth precision is set by the NEAR plane
// (the error at distance d is about d^2 / (near x 2^24)), so:
// - near and far are set every frame, per phase (TUNE.look): `ground` (the camera low over the airfield, the city or
//   the sea), `flight` (higher up), `space` (orbit), `body` (at the Moon or Mars). Near is a share (`nearFrac`) of the
//   camera's distance to his vehicle, held inside the phase's [min, max]: pulled well back in a chase view it rises,
//   so the runway's paint, the roofs and the shore stay clean; in the seat (or a close camera) it falls back to the
//   phase's floor, so nothing he is near is ever cut. Far never needs to be huge: see the back layer.
// - The far sky is a LAYER of its own (TUNE.look.backLayer): the sky dome and its stars, the sun's glows, and the
//   Moon and Mars while he is far from them are drawn FIRST, in their own pass with their own wide near/far, and then
//   the world is drawn over them after a depth clear. So the world's far plane only has to reach the world. A body he
//   comes within `bodyNear` of goes back into the world (he lands and drives on it: it is the ground there).
// - Lights are made members of the back layer too (their constructors wrapped here, like scene.js's material
//   defaults), so both passes see the same lights: one light set, no shader churn, and the Moon lit as before.
// - The back pass does not redraw the shadow map (the world's pass does, as ever); renderer.info counts both passes.
// - Dad mode's own sky (dadEnv) keeps the near/far it asks for: it is the parent's, and exempt.
// - Polygon offset is off for every material (see below: under log depth it never worked, so this keeps his picture).
// What it costs later steps: the sky is now behind everything (a cloud in the world draws over the sun's glow, where
// the glow used to draw over a cloud), and anything with `fog: false` beyond the phase's far is cut (the old far was
// 6000 in flight and 18000 in space). Checks: scripts/look_checks.js.
//
// Step 2 (v249): the sky (TUNE.look.sky). The dome's own shader is swapped, in place, at the first frame (lookSkyInit:
// no new three.js object, so the stream is untouched): a gradient in three colours -- the horizon, a middle band and
// the top -- and the sun's glow worked into the dome itself, wide and soft plus a tight core, toward sunDir. So:
// - the GLOW IS THE SKY'S: it lives in the back layer, and a cloud (the world's) is always drawn over it. That settles
//   v248's question: clouds sit in front of the glow, as they do in a real sky; the sun's disc and halo sprites were
//   already in the back layer, so a cloud hides them too. The glow costs no draw call (it is the dome's own pixels).
// - the time of day is the game's own: the sky button's night mood, eased by state.nightF. nightF 0 is the day
//   palette, 0.5 dusk (a warm horizon, a pink middle band, an indigo top: what he sees on the way to night), 1 night.
//   Rain and snow still pull toward their own grey, as today; space pulls the horizon to a thin bright rim first
//   (`space.rimUntil`), the top to black, and the gradient's curve tighter (`space.exponent`), then to space's own.
// - the FOG is the horizon's colour, always: lookSky writes the horizon colour, and updateSky copies it to the fog as
//   it always has, after. The fog's distances are today's (TUNE.fogNear/fogFar and the moods'): nothing he must see
//   is fogged sooner than it was. Rings, gates and glows are `fog: false` anyway; the check holds their contrast.
// - `TUNE.look.sky.on` false gives today's sky under the param (the shader's uLook 0): look_checks' LK6 uses it.
// Without the param none of this runs: skyMat is today's shader, updateSky today's colours.
//
// (v254) The seam: pow(h, 0.55) leaves the flat horizon band with an infinite slope, a hard line in the climb and at
// the edge of space. The curve is eased in over its first `TUNE.look.sky.soft` (a smoothstep times the pow), and the
// stars (sky.js's twinkle shader, its vertex shader swapped in place) fade in over `starFade` instead of stopping dead
// at the bottom of their shell. soft 0 and starFade [0, 0] are v249/v250's (LOOK_PLANT=seam).
//
// Step 3 (v254): one lighting rig (TUNE.look.light, lookLight). The rig IS the game's two lights -- the sun and the
// hemisphere fill (scene.js) -- driven per time of day on Earth, after updateLightMood has set the game's mood: no light
// added, no draw call (LK13). Day is the game's own; dusk a warm orange key low in the sky with a mauve fill and a warm
// bounce (not the night mood's dimming: LK14); night a cool moonlight key and a blue fill bright enough that his plane
// and the runway read better than today's near-black (LK12). The key's bearing moves with it: day 133 (shadows across
// the runway, as ever), dusk and night round behind the take-off's view, so the low sun lights the face of his plane he
// sees and its glow sits off the runway's line (sunDir is also the dome's glow, the sea's glint and the shadows'). Rain
// and snow still dim it by their own moods; off Earth it eases back to the game's moods at TUNE.light.blend.
// The junctions' signal glows and the runways' edge-light glows grow by TUNE.look.light.signalGlow / runwayGlow from dusk on: unlit, they are the one thing a light
// cannot help, and against the warm dusk horizon they stood out less than by day. Dusk is the bar a held dusk (should
// the parent want one in his game) must meet: everything he must see at least as readable as by day (LK15).

const LOOK = (() => {
  // (v271, the parent, 2026-12-17: "Put his game back to the look it had before dusk (what ?look=old shows) as the
  // default, everywhere ... Keep the dusk work in the code behind ?look=new, untouched") THE LOOK IS BEHIND THE PARAM
  // AGAIN: on only with `?look=new` (and WebGL2: the look's shaders are WebGL2's). With no parameter -- the home-screen
  // app -- his game is `?look=old`'s, exactly: no object built, no chunk patched, the random stream untouched; New
  // York's look-buildings and the look's sea are off too (TUNE.lookCity.live, TUNE.lookMat.live.on: false).
  // `?look=old` still works (the same as no parameter). `?look=v265` is the game as v265 shipped it (the sea and New
  // York's buildings of the look, no dusk, the old renderer: lookcity.js / lookmat.js ask for it by name).
  // (v266 to v270 had it the other way: the dusk on with no parameter, `?look=old` the way back.)
  const gl2 = () => { try { const g = document.createElement("canvas").getContext("webgl2"); if (!g) return false; const e = g.getExtension("WEBGL_lose_context"); if (e) e.loseContext(); return true; } catch (e) { return false; } };
  const isNew = typeof location !== "undefined" && typeof document !== "undefined" && /[?&]look=new(&|$)/.test(location.search) && gl2();
  return Object.freeze({ isNew });
})();

// (look=new only) every light lights both layers: wrapped before scene.js builds the first one
if (LOOK.isNew) {
  for (const name of ["AmbientLight", "HemisphereLight", "DirectionalLight", "PointLight", "SpotLight", "RectAreaLight"]) {
    const Orig = THREE[name];
    if (!Orig) continue;
    const Wrapped = function (...a) { const l = new Orig(...a); l.layers.enable(TUNE.look.backLayer); return l; };
    Wrapped.prototype = Orig.prototype;   // three.js dispatches on .isXLight; instanceof still holds
    THREE[name] = Wrapped;
  }
}

// (look=new only) no polygon offset, anywhere. Under log depth every fragment writes its own depth (gl_FragDepth), and
// GL applies a polygon offset only to the depth it rasterises: so in his game the eight offsets the code asks for
// (the sea's, the city's ground, the streets' lanes and arrows ...) have never done anything. Without log depth they
// would start to: the sea's slope-scaled -2 swallowed the beaches at a distance (look-1's first climb picture). So the
// picture stays his game's: every material reads polygonOffset false (an accessor on the prototype, set before the
// first material is built; what the code asked for is kept in _lookPO). A later step may give them back one by one.
if (LOOK.isNew) {
  Object.defineProperty(THREE.Material.prototype, "polygonOffset", {
    configurable: true,
    get() { return false; },
    set(v) { this._lookPO = v; },
  });
}

const lookState = { inited: false, back: [], bodyNear: new Map(), phase: null, near: 0, far: 0, backDrawn: 0 };

function lookSetLayer(obj, back) {
  const L = TUNE.look.backLayer;
  obj.traverse(o => { if (back) o.layers.set(L); else o.layers.set(0); });
}

// the sky's own things, put on the back layer once (sky.js and rocket.js have built them by the first frame)
function lookInit() {
  lookState.inited = true;
  lookSkyInit();
  const fixed = [skyDome, sunDisc, sunHalo, sunLens];   // the dome carries the stars
  for (const o of fixed) { lookSetLayer(o, true); lookState.back.push(o); }
}

// which bodies are far (back layer) or near (the world): the camera's distance to the surface
function lookBodies() {
  const T = TUNE.look;
  let anyNear = false;
  if (typeof BODIES === "undefined") return false;
  for (const b of BODIES) {
    if (b.dock || !b.mesh) continue;
    const d = camera.position.distanceTo(b.mesh.position) - b.r;
    const near = d < T.bodyNear;
    if (lookState.bodyNear.get(b) !== near) { lookState.bodyNear.set(b, near); lookSetLayer(b.mesh, !near); }
    if (near && b.mesh.visible) anyNear = true;
  }
  return anyNear;
}

// the phase, and near/far for it
function lookDepth() {
  const T = TUNE.look;
  const anyBodyNear = lookBodies();
  const dEnv = typeof dadEnv === "function" ? dadEnv() : null;
  let phase;
  if (dEnv) phase = "dad";
  else if (anyBodyNear) phase = "body";
  else if (state.spaceF > T.spaceAt) phase = "space";
  else {
    const p = camera.position, agl = p.y - Math.max(terrainEff(p.x, p.z), TUNE.waterLevel);
    phase = agl < T.groundAgl ? "ground" : "flight";
  }
  lookState.phase = phase;
  if (phase === "dad") { lookState.near = camera.near; lookState.far = camera.far; return; }   // the parent's sky asks its own
  const P = T[phase];
  const dv = Math.hypot(camera.position.x - state.x, camera.position.y - state.y, camera.position.z - state.z);
  const near = clamp(dv * P.nearFrac, P.near[0], P.near[1]);
  if (camera.near !== near || camera.far !== P.far) { camera.near = near; camera.far = P.far; camera.updateProjectionMatrix(); }
  lookState.near = near; lookState.far = P.far;
}

// the frame's drawing under ?look=new: the back layer first, then the world over it
function lookRender() {
  if (!lookState.inited) lookInit();
  lookMatFrame();   // (v259) the look's materials, shadow and water (lookmat.js; TUNE.lookMat)
  lookDuskFrame();  // (v263) the dusk's lamps, his vehicle's lift (lookdusk.js; TUNE.dusk)
  lookDepth();
  const T = TUNE.look, R = renderer, info = R.info, autoReset = info.autoReset, autoClear = R.autoClear;
  const near = camera.near, far = camera.far, mask = camera.layers.mask, shadowAuto = R.shadowMap.autoUpdate;
  if (autoReset) info.reset();
  info.autoReset = false;
  const bloomRT = lookDuskBloomTarget();   // (v263) the dusk's bloom: the frame is drawn into its target first (lookdusk.js); null: straight to the screen
  try {
    lookDuskCullDraw(true);   // (v263) what the dusk's cull has found too small or out of the picture: hidden for these two draws alone
    if (bloomRT) R.setRenderTarget(bloomRT);
    // 1. the back layer, on its own wide range; the shadow map is the world's pass's to draw
    camera.near = T.back.near; camera.far = T.back.far; camera.updateProjectionMatrix();
    camera.layers.set(T.backLayer);
    R.shadowMap.autoUpdate = false;
    R.autoClear = true;
    R.render(scene, camera);
    lookState.backDrawn = info.render.calls;
    // 2. the world, over it, with its own near/far, after a depth clear
    camera.near = near; camera.far = far; camera.updateProjectionMatrix();
    camera.layers.mask = mask;
    R.shadowMap.autoUpdate = shadowAuto;
    R.autoClear = false;
    R.clearDepth();
    R.render(scene, camera);
    if (bloomRT) lookDuskBloomDraw(bloomRT);
  } finally {
    lookDuskCullDraw(false);
    if (bloomRT) R.setRenderTarget(null);
    camera.near = near; camera.far = far; camera.updateProjectionMatrix();
    camera.layers.mask = mask;
    R.shadowMap.autoUpdate = shadowAuto;
    R.autoClear = autoClear;
    info.autoReset = autoReset;
  }
}

// ---- step 2 (v249): the sky ----------------------------------------------------------------------------------------
// the dome's shader, swapped in place (the same ShaderMaterial, its uniforms added to: no new three.js object)
function lookSkyInit() {
  if (lookState.skyInited) return;
  lookState.skyInited = true;
  const U = skyMat.uniforms;
  U.uLook = { value: TUNE.look.sky.on ? 1 : 0 };
  U.midColor = { value: new THREE.Color(TUNE.look.sky.day.mid) };
  U.midAt = { value: TUNE.look.sky.midAt };
  U.band = { value: TUNE.look.sky.band };
  U.sunDirV = { value: new THREE.Vector3(0, 1, 0) };
  U.glowColor = { value: new THREE.Color(0) };
  U.glowTightColor = { value: new THREE.Color(0) };
  U.glowExp = { value: new THREE.Vector2(TUNE.look.sky.glowExp[0], TUNE.look.sky.glowExp[1]) };
  U.soft = { value: TUNE.look.sky.soft };
  U.lkAtmo = lookAtmo.u;   // (v263) the afterglow (lookdusk.js)
  skyMat.fragmentShader = LK_ATMO_GLSL + `
    uniform vec3 topColor;
    uniform vec3 horizonColor;
    uniform float exponent;
    uniform float uLook;
    uniform vec3 midColor;
    uniform float midAt;
    uniform float band;
    uniform vec3 sunDirV;
    uniform vec3 glowColor;
    uniform vec3 glowTightColor;
    uniform vec2 glowExp;
    uniform float soft;
    varying vec3 vWorldPosition;
    ` + lookDuskCloudGLSL().pars + `
    void main() {
      vec3 dir = normalize(vWorldPosition - cameraPosition);
      float h = max(dir.y, 0.0);
      float t = pow(h, exponent);
      vec3 col;
      if (uLook < 0.5) col = mix(horizonColor, topColor, t);   // today's sky
      else {
        // the look: horizon -> middle band -> top, the horizon's own colour (the fog's) held flat for the first band
        // above the line so the fogged distance meets a sky of its own colour; the sun's glow worked into the dome
        // (v254) the curve eased in over its first "soft" (sin): pow of an exponent under 1 leaves the line with an
        // infinite slope, and that was the hard seam over the flat band in the climb and at the edge of space
        float u = clamp((h - band) / (1.0 - band), 0.0, 1.0);
        t = pow(u, exponent);
        if (soft > 0.0) t *= smoothstep(0.0, soft, u);
        // (v254) each leg eased at both ends (smoothstep): the piecewise-linear legs met the middle band at a kink
        if (soft > 0.0) col = mix(mix(horizonColor, midColor, smoothstep(0.0, midAt, t)), topColor, smoothstep(midAt, 1.0, t));
        else col = t < midAt ? mix(horizonColor, midColor, t / midAt) : mix(midColor, topColor, (t - midAt) / (1.0 - midAt));
        float g = max(dot(dir, sunDirV), 0.0);
        col += glowColor * pow(g, glowExp.x) + glowTightColor * pow(g, glowExp.y);
        col = lkGlow( col, dir.xz, dir.y, 1.0 );
        ` + lookDuskCloudGLSL().main + `
      }
      gl_FragColor = vec4(col, 1.0);
    }
  `;
  skyMat.needsUpdate = true;
  // (v254) the stars fade in going up from the horizon, over starFade (sin of the height): they no longer stop dead
  // in a line at the bottom of their shell. The same ShaderMaterial, its vertex shader swapped in place (uStarFade
  // [0, 0] is the v250 stars: lookStarsOn)
  const SU = starTwinkleMat.uniforms;
  SU.uStarFade = { value: new THREE.Vector2(TUNE.look.sky.starFade[0], TUNE.look.sky.starFade[1]) };
  starTwinkleMat.vertexShader = starTwinkleMat.vertexShader
    .replace("uniform float uDepth;", "uniform float uDepth; uniform vec2 uStarFade;")
    .replace("gl_Position =", "if (uStarFade.y > 0.0) vA *= smoothstep(uStarFade.x, uStarFade.y, normalize(position).y);\n        gl_Position =");
  starTwinkleMat.needsUpdate = true;
}

const lookSkyC = LOOK.isNew ? { a: new THREE.Color(), b: new THREE.Color(), mid: new THREE.Color(), glow: new THREE.Color() } : null;
// a palette at a time of day: day (nightF 0) -> dusk (0.5) -> night (1), each colour key eased through the three
function lookTodColor(key, f, out) {
  const S = TUNE.look.sky;
  if (f <= 0.5) return out.setHex(S.day[key]).lerp(lookSkyC.b.setHex(S.dusk[key]), f * 2);
  return out.setHex(S.dusk[key]).lerp(lookSkyC.b.setHex(S.night[key]), (f - 0.5) * 2);
}
function lookTodNum(key, f) {
  const S = TUNE.look.sky;
  return f <= 0.5 ? lerp(S.day[key], S.dusk[key], f * 2) : lerp(S.dusk[key], S.night[key], (f - 0.5) * 2);
}

// (from updateSky, under the param, before the fog takes the horizon's colour) the dome's colours for the time of
// day, the weather and space; top and hor are the dome's own uniforms, written in place
function lookSky(top, hor, sf) {
  if (!lookState.skyInited) lookSkyInit();   // (updateSky runs before the first frame's draw)
  const S = TUNE.look.sky, U = skyMat.uniforms;
  U.uLook.value = S.on ? 1 : 0;
  if (!S.on) { U.exponent.value = TUNE.skyCurveExponent; return; }
  const f = clamp(state.nightF || 0, 0, 1), C = lookSkyC;
  lookTodColor("top", f, top); lookTodColor("hor", f, hor); lookTodColor("mid", f, C.mid);
  // the sun's glow: the day's, warmer and wider at dusk, none at night; thinner in space (no air to scatter it)
  const gAmt = lookTodNum("glowWide", f), gTight = lookTodNum("glowTight", f);
  lookTodColor("glow", f, C.glow);
  // rain and snow pull to their own grey, as today (each by its own ease, so a change of mood is never a cut)
  for (const [M, w] of [[SKY_MOODS[1], state.rainF || 0], [SKY_MOODS[2], state.snowF || 0]]) {
    if (w < 0.001) continue;
    top.lerp(M.top, w); hor.lerp(M.hor, w); C.mid.lerp(C.a.copy(M.top).lerp(M.hor, 0.5), w);
  }
  const wet = 1 - Math.max(state.rainF || 0, state.snowF || 0);
  // space: the horizon a thin bright rim first, then space's own; the top to black; the curve tighter
  let exp = S.exponent;
  if (sf > 0.001) {
    const P = S.space, s1 = clamp(sf / P.rimUntil, 0, 1), s2 = clamp((sf - P.rimUntil) / (1 - P.rimUntil), 0, 1);
    hor.lerp(C.a.setHex(P.rim), s1 * (1 - s2)).lerp(C.b.setHex(P.hor), s2);
    top.lerp(C.a.setHex(P.top), sf);
    C.mid.lerp(C.a.copy(top).lerp(hor, 0.35), sf);
    exp = lerp(S.exponent, P.exponent, sf);
  }
  const gs = wet * lerp(1, S.space.glow, sf);
  U.exponent.value = exp;
  U.midColor.value.copy(C.mid);
  U.midAt.value = S.midAt;
  U.band.value = S.band;
  U.soft.value = S.soft;
  starTwinkleMat.uniforms.uStarFade.value.set(S.starFade[0], S.starFade[1]);
  U.sunDirV.value.copy(sunDir);
  U.glowColor.value.copy(C.glow).multiplyScalar(gAmt * gs);
  U.glowTightColor.value.copy(C.glow).multiplyScalar(gTight * gs);
}

// ---- step 3 (v254): one lighting rig ---------------------------------------------------------------------------------
// The game's two lights (scene.js: the sun, a DirectionalLight, and the hemisphere fill) are the rig; nothing is added.
// Under the param, on Earth, they take TUNE.look.light's palette for the time of day instead of the night mood's
// dimming: day a warm sun at 44 deg over a sky fill cool above and warm below (shadows bluish, never black); dusk
// (nightF 0.5) a warm orange sun LOW in the sky (long shadows; the dome's glow follows it down, as sunDir is the
// sky's too); night a cool moonlight key and a blue fill bright enough that his plane, the runway and the rings read.
// Rain and snow still dim it by their own moods. Off Earth (space, the Moon, Mars) the rig eases back to the game's
// own moods at TUNE.light.blend. TUNE.look.light.on false: today's lights under the param.
const lookLightC = LOOK.isNew ? { sun: new THREE.Color(), sky: new THREE.Color(), ground: new THREE.Color(), b: new THREE.Color() } : null;
function lookLightTod(key, f, out) {
  const P = TUNE.look.light;
  if (f <= 0.5) return out.setHex(P.day[key]).lerp(lookLightC.b.setHex(P.dusk[key]), f * 2);
  return out.setHex(P.dusk[key]).lerp(lookLightC.b.setHex(P.night[key]), (f - 0.5) * 2);
}
function lookLightNum(key, f) {
  const P = TUNE.look.light;
  return f <= 0.5 ? lerp(P.day[key], P.dusk[key], f * 2) : lerp(P.dusk[key], P.night[key], (f - 0.5) * 2);
}
// (from updateLightMood, under the param, after the game's mood is applied) env: currentLightEnv()
function lookLight(dt, env) {
  lookDuskShadow(env);   // (v263, v265) the sun's shadows by the place's light: whole by day, gone at dusk (lookdusk.js)
  const P = TUNE.look.light, want = P.on && env === "earth" ? 1 : 0;
  if (lookState.lightW === undefined) lookState.lightW = want;
  lookState.lightW += (want - lookState.lightW) * Math.min(1, TUNE.light.blend * dt);
  if (!P.on) lookState.lightW = 0;
  const w = lookState.lightW;
  const f = clamp(state.nightF || 0, 0, 1), C = lookLightC;
  // the junctions' signal glows, bigger from dusk on (lights.js builds them at LT.glow)
  const dk = clamp(f * 2, 0, 1) * w;
  if (typeof lights !== "undefined" && lights.built && lights.glows) {
    const sz = TUNE.lights.glow * lerp(1, P.signalGlow, dk);
    for (const k of ["red", "amber", "green"]) lights.glows[k].material.size = sz;
  }
  // ... and the runways' edge-light glows (landmarks.js: a glow field over each airport's edge lamps, built at size 5)
  if (!lookState.rwGlows && typeof airports !== "undefined" && airports.length) {
    lookState.rwGlows = [];
    for (const a of airports) if (a.runwayLights && a.runwayLights[0] && a.runwayLights[0].parent)
      for (const o of a.runwayLights[0].parent.children) if (o.isPoints && o.material.map === glowTex) lookState.rwGlows.push([o.material, o.material.size]);
  }
  if (lookState.rwGlows) for (const [m, s0] of lookState.rwGlows) m.size = s0 * lerp(1, P.runwayGlow, dk);
  if (w < 0.001) return;
  lookLightTod("sun", f, C.sun); lookLightTod("sky", f, C.sky); lookLightTod("ground", f, C.ground);
  const rain = state.rainF || 0, snow = state.snowF || 0;
  const wetSun = lerp(1, SKY_MOODS[1].sun, rain) * lerp(1, SKY_MOODS[2].sun, snow);
  const wetHemi = lerp(1, SKY_MOODS[1].hemi, rain) * lerp(1, SKY_MOODS[2].hemi, snow);
  sunLight.color.lerp(C.sun, w);
  sunLight.intensity = lerp(sunLight.intensity, lookLightNum("sunI", f) * wetSun, w);
  hemiLight.color.lerp(C.sky, w);
  hemiLight.groundColor.lerp(C.ground, w);
  hemiLight.intensity = lerp(hemiLight.intensity, lookLightNum("hemiI", f) * wetHemi, w);
  if (env === "earth") {   // (sunDirection's own Earth formula, with the rig's bearing as well as its height)
    const el = lerp(lightMood.elev, lookLightNum("elev", f), w) * DEG, az = lerp(TUNE.light.sunAzimDeg, lookLightNum("az", f), w) * DEG;
    sunDir.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).normalize();
  }
}
