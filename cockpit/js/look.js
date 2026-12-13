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
