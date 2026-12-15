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

const lookAtmo = LOOK.isNew ? { u: { value: new Float32Array(4) }, w: 0, c: new THREE.Color() } : null;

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
