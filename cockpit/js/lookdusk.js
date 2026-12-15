"use strict";
// WORKING RULES -- NEW YORK AT DUSK (v263; `?look=new` only)
//
// The parent, 2026-12-14: "New York from a small plane at dusk, about ten minutes after sunset, flying low down the
// river toward the bridge." Under `?look=new` the time of day is HELD at dusk (TUNE.dusk.f, the look's nightF 0.5;
// the sky button's night still goes on to night), and this file is what makes that dusk one place and not a daytime
// scene with a pink sky. WITHOUT THE PARAM NOTHING HERE RUNS: no three.js object is built (three draws Math.random
// for every id, and the stream is shared), no shader chunk is touched, and every function below is only ever called
// behind `LOOK.isNew`. Whatever is built is built on the quiet stream (vkQuiet).
//
// What dusk does to a city (the research this follows):
// - The sun is down, so there is no hard key and no hard shadow: the light is the SKY. The western horizon is a hot
//   band, the zenith deep violet; a wall facing west is warm, a wall facing east cool. The key light here is that
//   afterglow (TUNE.look.light.dusk: low, orange, weak), the fill the violet sky (the game's two lights, no more).
// - Windows and the sky are about equally bright ("the balance point" a photographer waits for): windows are lit
//   but do not blow out, and the sky still has colour. Offices light by the floor, homes by the room.
// - Glass mirrors the sky at its own bearing: orange on the west faces, slate blue on the east.
// - Haze takes the colour of the sky behind it: violet, and orange-pink toward the afterglow -- never grey.
// - Still water mirrors the horizon it is seen against; where a wake breaks it up it mirrors the dark zenith.
// - Streets get the least sky, so they are the darkest thing: lit by lamps, headlights, tail-lights and signals.
//
// 1. THE AFTERGLOW AND THE HAZE (lookAtmo). One shared GLSL function, lkGlow, turns a colour toward the hot band by
//    its bearing from the sun's and its height: the sky dome (look.js), the sea's mirror (lookmat.js), the glass of
//    the buildings (lookcity.js) and THE FOG all ask it, so they agree. The fog asks it through three.js's own fog
//    chunks, patched here before any program is compiled: every fogged material takes the haze's colour by the
//    bearing it is seen at. Its one uniform, `lkAtmo` (the bearing, the strength, the fog's share), is a Float32Array
//    put into every ShaderLib entry that has fog: three.js clones a material's uniforms by value except a typed
//    array, which it passes by reference -- so one write a frame reaches every program. A ShaderMaterial of the game's
//    own that fogs without it reads zero, and is fogged as it always was.
// 2. The stars are down to the first few, the sun's disc, halo and lens are not drawn (it has set), and the high
//    cloud is lit from under.
//
// READABILITY (the kid rules): rings, lamps, signal heads, glows and runway paint are unlit and untouched by any of
// this (the fog aside, and rings and glows are `fog: false`); his vehicle is measured against what is behind it in
// each of the five views (scripts/dusk/dusk_renders.js), day against dusk.

const lookAtmo = LOOK.isNew ? { u: { value: new Float32Array(4) }, w: 0, c: new THREE.Color(), built: false, glows: [], glowMat: null,
                                  vehMats: [], vehModel: null, vehKey: null, vehW: -1 } : null;

function lookDuskF() { return TUNE.dusk.on ? TUNE.dusk.f : 0; }
// how much of the dusk this time of day is: 0 by day and at night, 1 at nightF 0.5
function lookDuskW() { return TUNE.dusk.on ? clamp(1 - Math.abs((state.nightF || 0) * 2 - 1), 0, 1) : 0; }
function lookDuskStars(f) { const s = TUNE.dusk.on ? TUNE.dusk.stars : 0.5; return f <= 0.5 ? f * 2 * s : lerp(s, 1, (f - 0.5) * 2); }
function lookDuskSunDown(sf) { return lookDuskW() > 0.5 && sf < 0.3; }

const LK_ATMO_GLSL = LOOK.isNew ? (() => {
  const B = TUNE.dusk.band, f = v => (+v).toFixed(4);
  const c = h => { const k = new THREE.Color(h); return `vec3( ${f(k.r)}, ${f(k.g)}, ${f(k.b)} )`; };
  return `
#ifndef LK_ATMO
#define LK_ATMO
uniform vec4 lkAtmo;
vec3 lkGlow( vec3 col, vec2 dxz, float h, float k ) {
  float a = 0.5 + 0.5 * dot( normalize( dxz + vec2( 1e-5 ) ), lkAtmo.xy );
  float e = lkAtmo.z * k;
  h = max( h, 0.0 );
  col = mix( col, ${c(B.pink)}, e * ${f(B.pinkP[0])} * pow( a, ${f(B.pinkP[1])} ) * exp( -h * ${f(B.pinkP[2])} ) );
  col = mix( col, ${c(B.orange)}, e * ${f(B.orangeP[0])} * pow( a, ${f(B.orangeP[1])} ) * exp( -h * ${f(B.orangeP[2])} ) );
  col = mix( col, ${c(B.hot)}, e * ${f(B.hotP[0])} * pow( a, ${f(B.hotP[1])} ) * exp( -h * ${f(B.hotP[2])} ) );
  return col;
}
#endif
`;
})() : "";

if (LOOK.isNew) {
  const C = THREE.ShaderChunk, f = v => (+v).toFixed(4);
  C.fog_pars_vertex += "\n#ifdef USE_FOG\n  varying vec2 lkFogDir;\n#endif\n";
  C.fog_vertex += "\n#ifdef USE_FOG\n  lkFogDir = ( vec4( mvPosition.xyz, 0.0 ) * viewMatrix ).xz;\n#endif\n";
  C.fog_pars_fragment += "\n#ifdef USE_FOG\n  varying vec2 lkFogDir;\n" + LK_ATMO_GLSL + "\n#endif\n";
  C.fog_fragment = C.fog_fragment.replace("fogColor, fogFactor", `lkGlow( fogColor, lkFogDir, ${f(TUNE.dusk.fog.h)}, lkAtmo.w ), fogFactor`);
  for (const k of Object.keys(THREE.ShaderLib)) { const U = THREE.ShaderLib[k].uniforms; if (U && U.fogColor) U.lkAtmo = lookAtmo.u; }
  THREE.UniformsLib.fog.lkAtmo = lookAtmo.u;
}

// (from updateSky, under the param, after the fog's distances are set) the dusk's haze, and the afterglow's uniform
function lookDuskFog(sf) {
  const D = TUNE.dusk, w = lookDuskW() * (1 - clamp(sf * 3, 0, 1)) * (1 - Math.max(state.rainF || 0, state.snowF || 0));
  lookAtmo.w = w;
  const dEnv = typeof dadEnv === "function" ? dadEnv() : null;
  if (!dEnv && w > 0) { scene.fog.near = lerp(scene.fog.near, D.fog.near, w); scene.fog.far = lerp(scene.fog.far, D.fog.far, w); }
  const A = lookAtmo.u.value, hx = sunDir.x, hz = sunDir.z, hl = Math.hypot(hx, hz) || 1;
  A[0] = hx / hl; A[1] = hz / hl; A[2] = dEnv ? 0 : w; A[3] = D.fog.warm;
  if (typeof cirrus !== "undefined") cirrus.material.color.setHex(0xffffff).lerp(lookAtmo.c.setHex(D.cirrus), w);
}

// 3. THE CITY'S WINDOWS AND GLASS AT DUSK (lookcity.js's shader, `#define LC_DUSK`: under the param only). The macros
//    the building shader's three marked places (spliced in by lookDuskSplice): LC_DUSK_WINDOWS (which panes are lit, and their colour),
//    LC_DUSK_GLASS (what an unlit pane mirrors), LC_DUSK_WALL (the street's own shade). TUNE.dusk.win:
//    - an office tower lights BY THE FLOOR (a floor is on or off; on a lit floor most bays are lit, on a dark one a
//      few), and a lit floor is warm or a cool white, the whole floor one lamp colour;
//    - a house lights by the room: `home` of its windows, each its own amber, and `tv` of those a cool blue;
//    - unlit glass mirrors the sky at its own bearing (lkGlow): orange on the west faces, slate on the east;
//    - a wall's lowest storeys are in the street's shade (`canyon`: the share of light at the pavement, the height
//      over which it comes back): the streets are canyons already in shadow.
function lookDuskCityGLSL() {
  const W = TUNE.dusk.win, f = v => (+v).toFixed(4);
  const c = h => { const k = new THREE.Color(h); return `vec3( ${f(k.r)}, ${f(k.g)}, ${f(k.b)} )`; };
  return { LC_DUSK_WINDOWS: `{
  float dW = smoothstep( 0.1, 0.4, artNight ) * ( 1.0 - smoothstep( 0.6, 0.9, artNight ) );
  float office = step( 1.5, lcSt ) * step( 2.5, kind );
  float fh = lcHash( vec3( fl, vLcA.w * 17.0, 5.0 ) ), fh2 = fract( fh * 13.7 );
  float fOn = step( ${f(1 - W.floors)}, fh );
  float shop = step( 1.5, kind ) * step( kind, 2.5 );
  float pWin = mix( mix( ${f(W.home)}, mix( ${f(W.floorOff)}, ${f(W.floorOn)}, fOn ), office ), ${f(W.shop)}, shop );
  float litN = mix( step( 1.0 - pWin, h3 ), pWin, lcFar );
  vec3 wOff = mix( ${c(W.warm)}, ${c(W.coolWhite)}, step( ${f(1 - W.coolFloors)}, fh2 ) );
  vec3 wHome = mix( mix( ${c(W.amber)}, ${c(W.warm)}, h ), ${c(W.tv)}, step( ${f(1 - W.tv_share)}, h2 ) * ( 1.0 - lcFar ) );
  vec3 wN = mix( wHome, wOff, office ) * ( ${f(W.vary[0])} + ${f(W.vary[1])} * fract( h * 3.7 ) );
  lit = mix( lit, litN, dW ); lcWin = mix( lcWin, wN, dW ); lcWinE = mix( lcWinE, ${f(W.glow)}, dW );
  lcSkyD = mix( lcSkyD, ${f(W.mirror)} * mix( 1.0, ${f(W.towerMirror)}, office ), dW ); lcSkyP = mix( lcSkyP, ${f(W.mirrorPaint)}, dW );
}`, LC_DUSK_GLASS: `{ sky = lkGlow( sky, rr.xz + an.xz * ${f(W.faceBias)}, max( rr.y, 0.0 ) * ${f(W.mirrorH)}, 1.0 ); }`, LC_DUSK_WALL: `{
  float dW2 = smoothstep( 0.1, 0.4, artNight );
  col *= mix( 1.0, mix( ${f(W.canyon[0])}, 1.0, smoothstep( 0.0, ${f(W.canyon[1])}, vLcP.y ) ), dW2 * ( 1.0 - lcGlass ) );
}
` };
}
function lookDuskSplice(src) {
  const G = lookDuskCityGLSL();
  for (const k of Object.keys(G)) src = src.replace(k, G[k]);
  return src;
}

// 4. THE LAMPS (lookDuskGlows). Every lamp the dusk adds is a soft additive point: one THREE.Points per place (one
//    draw call, culled with its place), each point its own colour and size (m), never smaller on the screen than
//    `minPx` (a string of lamps a kilometre off is still a string of lamps) nor bigger than `maxPx`. They are light,
//    not things: nothing is registered with solids.js, they write no depth, and they fade in with the dusk.
function lookDuskGlowMat() {
  if (lookAtmo.glowMat) return lookAtmo.glowMat;
  const G = TUNE.dusk.glow;
  lookAtmo.glowMat = new THREE.ShaderMaterial({
    uniforms: { map: { value: glowTex }, uScale: { value: 400 }, uAmt: { value: 0 }, uPx: { value: new THREE.Vector2(G.minPx, G.maxPx) } },
    vertexShader: `
      attribute vec3 gCol; attribute float gSize;
      uniform float uScale; uniform float uAmt; uniform vec2 uPx;
      varying vec3 vCol;
      void main() {
        vec4 mv = modelViewMatrix * vec4( position, 1.0 );
        float px = gSize * uScale / max( -mv.z, 0.1 );
        // a lamp too far to fill its smallest size keeps the size and gives up brightness instead
        vCol = gCol * uAmt * clamp( px / uPx.x, 0.25, 1.0 );
        gl_PointSize = clamp( px, uPx.x, uPx.y );
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform sampler2D map; varying vec3 vCol;
      void main() { gl_FragColor = vec4( vCol * texture2D( map, gl_PointCoord ).rgb, 1.0 ); }`,
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false,
  });
  return lookAtmo.glowMat;
}
// pts: [x, y, z, colour (hex), size (m)] in the parent's own frame
function lookDuskGlows(parent, pts) {
  const n = pts.length, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), size = new Float32Array(n), c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const p = pts[i];
    pos[i * 3] = p[0]; pos[i * 3 + 1] = p[1]; pos[i * 3 + 2] = p[2];
    c.setHex(p[3]); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; size[i] = p[4];
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("gCol", new THREE.BufferAttribute(col, 3));
  geo.setAttribute("gSize", new THREE.BufferAttribute(size, 1));
  geo.computeBoundingSphere(); geo.boundingSphere.radius += 12;
  const m = new THREE.Points(geo, lookDuskGlowMat());
  m.renderOrder = 3; m.userData.lookDusk = true;
  parent.add(m); lookAtmo.glows.push(m);
  return m;
}

// 5. THE RUNWAYS AT DUSK. A runway at dusk reads by its lights: over each home airport's own edge lamps a brighter
//    glow, a line of centreline lights, green at each threshold, and a row of approach lights leading in over the
//    land (none over water). The asphalt takes a little of their light (an emissive lift, TUNE.dusk.runway.lift).
function lookDuskRunways() {
  const R = TUNE.dusk.runway, halfW = TUNE.runwayWidth / 2, halfL = TUNE.runwayLength / 2;
  for (const a of airports) {
    if (!a.runwayLights || !a.runwayLights[0] || !a.runwayLights[0].parent) continue;
    const g = a.runwayLights[0].parent, pts = [];
    const n = Math.floor(TUNE.runwayLength / 50);
    for (let i = 0; i < n; i++) for (const sx of [-1, 1]) pts.push([sx * (halfW + 2.5), 0.9, -halfL + 25 + i * 50, R.edge, R.edgeSize]);
    for (let z = -halfL + 30; z <= halfL - 30; z += R.centreEvery) pts.push([0, 0.5, z, R.centre, R.centreSize]);
    for (const end of [-1, 1]) {
      for (let k = 0; k < 12; k++) pts.push([-halfW + 2.5 + k * (TUNE.runwayWidth - 5) / 11, 0.9, end * (halfL + 3), R.threshold, R.thresholdSize]);
      for (let k = 1; k <= R.approachN; k++) {
        const lz = end * (halfL + k * R.approachEvery), wx = g.position.x, wz = g.position.z + lz;
        const h = terrainEff(wx, wz);
        if (h < seaLevelAt(wx, wz) + 0.3 || Math.abs(h - g.position.y) > 6) continue;
        const bar = k === R.approachBar ? [-12, -6, 0, 6, 12] : [0];
        for (const bx of bar) pts.push([bx, h - g.position.y + 1.2, lz, R.approach, R.approachSize]);
      }
    }
    lookDuskGlows(g, pts);
  }
}

// 6. HIS VEHICLE AT DUSK. The light is low and behind what he looks at, so his vehicle is lifted by its own colours
//    (an emissive of `lift` times each material's colour, through its own texture): as readable against the dusk as
//    it is by day (measured: dusk_renders.js `veh`). The materials are put back when he changes vehicle.
function lookDuskVehicle(w) {
  const S = lookAtmo, m = typeof vehicleModel !== "undefined" ? vehicleModel : null, key = state.vehicle;
  if (S.vehModel === m && S.vehKey === key && Math.abs(S.vehW - w) < 0.02 && (!m || m.userData.lookDuskMat === m.userData.lookMat)) return;
  for (const [mat, em, ei, emap] of S.vehMats) { mat.emissive.copy(em); mat.emissiveIntensity = ei; if (mat.emissiveMap !== emap) { mat.emissiveMap = emap; mat.needsUpdate = true; } }
  S.vehMats.length = 0; S.vehModel = m; S.vehKey = key; S.vehW = w;
  if (!m) return;
  m.userData.lookDuskMat = m.userData.lookMat;
  if (w < 0.02) return;
  const seen = new Set(), lift = TUNE.dusk.veh.lift * w;
  m.traverse(o => {
    if (!o.isMesh || !o.material) return;
    for (const mat of [].concat(o.material)) {
      if (!mat || !mat.emissive || !mat.color || seen.has(mat) || mat.transparent) continue;
      seen.add(mat);
      if (mat.emissive.r + mat.emissive.g + mat.emissive.b > 0.05) continue;   // a lamp already
      S.vehMats.push([mat, mat.emissive.clone(), mat.emissiveIntensity, mat.emissiveMap]);
      mat.emissive.copy(mat.color).multiplyScalar(lift); mat.emissiveIntensity = 1;
      if (mat.map && !mat.emissiveMap) { mat.emissiveMap = mat.map; mat.needsUpdate = true; }
    }
  });
}

// (from lookRender, once per drawn frame, before anything is drawn)
function lookDuskFrame() {
  const S = lookAtmo, w = S.w;
  if (!S.built && TUNE.dusk.on && typeof airports !== "undefined" && airports.length && typeof glowTex !== "undefined") {
    S.built = true;
    vkQuiet(0, () => { lookDuskRunways(); });
  }
  if (S.glowMat) {
    S.glowMat.uniforms.uAmt.value = w;
    S.glowMat.uniforms.uScale.value = renderer.domElement.height * 0.5 / Math.tan(camera.fov * 0.5 * DEG);
    for (const g of S.glows) g.visible = w > 0.02;
  }
  lookDuskVehicle(w);
  if (typeof scRunwayAsphalt !== "undefined") scRunwayAsphalt.emissive.setHex(TUNE.dusk.runway.lift).multiplyScalar(w);
}
