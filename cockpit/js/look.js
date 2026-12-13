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

const LOOK = (() => {
  const isNew = typeof location !== "undefined" && /[?&]look=new(&|$)/.test(location.search);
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
  lookDepth();
  const T = TUNE.look, R = renderer, info = R.info, autoReset = info.autoReset, autoClear = R.autoClear;
  const near = camera.near, far = camera.far, mask = camera.layers.mask, shadowAuto = R.shadowMap.autoUpdate;
  if (autoReset) info.reset();
  info.autoReset = false;
  try {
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
  } finally {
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
  skyMat.fragmentShader = `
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
    varying vec3 vWorldPosition;
    void main() {
      vec3 dir = normalize(vWorldPosition - cameraPosition);
      float h = max(dir.y, 0.0);
      float t = pow(h, exponent);
      vec3 col;
      if (uLook < 0.5) col = mix(horizonColor, topColor, t);   // today's sky
      else {
        // the look: horizon -> middle band -> top, the horizon's own colour (the fog's) held flat for the first band
        // above the line so the fogged distance meets a sky of its own colour; the sun's glow worked into the dome
        t = pow(clamp((h - band) / (1.0 - band), 0.0, 1.0), exponent);
        col = t < midAt ? mix(horizonColor, midColor, t / midAt) : mix(midColor, topColor, (t - midAt) / (1.0 - midAt));
        float g = max(dot(dir, sunDirV), 0.0);
        col += glowColor * pow(g, glowExp.x) + glowTightColor * pow(g, glowExp.y);
      }
      gl_FragColor = vec4(col, 1.0);
    }
  `;
  skyMat.needsUpdate = true;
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
  U.sunDirV.value.copy(sunDir);
  U.glowColor.value.copy(C.glow).multiplyScalar(gAmt * gs);
  U.glowTightColor.value.copy(C.glow).multiplyScalar(gTight * gs);
}
