"use strict";
// WORKING RULES -- NEW YORK AT DUSK (v263; LIVE since v266: the look is on with no parameter -- wherever a line below
// says "under `?look=new`" or "the param", read "in his game"; `?look=old` and `?look=v265` turn it off, look.js)
//
// The parent, 2026-12-14: "New York from a small plane at dusk, about ten minutes after sunset, flying low down the
// river toward the bridge." Under `?look=new` the time of day is HELD at dusk (TUNE.dusk.f, the look's nightF 0.5;
// the sky button's night still goes on to night), and this file is what makes that dusk one place and not a daytime
// scene with a pink sky. WITHOUT THE PARAM NOTHING HERE RUNS: no three.js object is built (three draws Math.random
// for every id, and the stream is shared), no shader chunk is touched, and every function below is only ever called
// behind `LOOK.isNew`. Whatever is built is built on the quiet stream (vkQuiet).
//
// THE RULES OF v266 (what the dusk must never do; scripts/dusk/dusk_roads.js, dusk_place.js, dusk_keep.js):
// - WHERE the dusk is is ONE TABLE, TUNE.dusk.place.table (place, from, to, light; the gaps are the blends). Nothing
//   else says where: ask lookDuskPlace() (his share now), lookDuskPlaceAt(z), lookDuskBuiltAt(z), lookDuskBand().
// - OFF EARTH there is no dusk (lookDuskEarth: a body, space, a dad mission's own sky): the day's picture exactly.
// - Whatever the dusk BUILDS it builds where the table says dusk (lookDuskBuiltAt), and never on a way he drives,
//   lands or races on: ask lookDuskOnRoad (lookdusksolids.js) before standing anything anywhere.
// - THE CULL hides scenery only: never a thing an owner in LK_CULL_OWNERS holds within reach, the race in progress,
//   the rings, or anything that moves. A new set-piece or event adds its owner to that list.
// - A lit material must fog (the shadow fade rides the fog's chunk): one that does not reads a stale shadow map at
//   dusk (lookmat_checks LM4b).
// - The game's own markers (toyWorld's rings, rainbow, clouds) keep their colour (lookDuskMarkers).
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

const lookAtmo = LOOK.isNew ? { u: { value: new Float32Array(4) }, u2: { value: new Float32Array(4) }, shadowFade: false, w: 0, c: new THREE.Color(), built: false, cityLamps: false, near: [], boats: [], boatGlow: null, bloom: null, bloomBad: false, bloomSize: null, roofs: null, frame: 0, traffic: null, furn: null, blob: null, his: null, bridgeCars: [], bridgeCarsM: null, starsHid: false,
                                  boatU: { value: [new THREE.Vector4(1e6, 1e6, 0, 1), new THREE.Vector4(1e6, 1e6, 0, 1)] }, glows: [], glowMat: null,
                                  vehMats: [], vehModel: null, vehKey: null, vehW: -1 } : null;

// (v265) THE LIGHT IS A FUNCTION OF WHERE HE IS (the parent, 2026-12-15: "no button. New York is always at dusk;
// California stays as sunny as it is today; London keeps its current light for now. He reaches dusk by going to New
// York. The change of light between places must be gradual as he travels, never a snap."). The world is one line
// along z: California's airfield and city at -z, New York's city, harbour and airfield, then the sea and London at
// +z. lookDuskPlace is New York's share of where he is, by z alone: 0 over California, eased up to 1 well short of New
// York, 1 over all of it, eased down to 0 over the crossing, 0 over London (TUNE.dusk.place.z, two smoothsteps: one
// value for a place, monotonic along a straight flight, no clock in it). EVERYTHING the dusk changes reads the time
// of day (state.nightF: the sky, the fog, the light, the sea, the windows, the lamps, the signals, his vehicle's lift,
// the land's fall) and the time of day's target is `f` times this -- so nothing has a switch of its own to snap.
// The sky button's night goes on to night from whatever the place's light is, as it always has, and back to it.
// (v266) THE TABLE (TUNE.dusk.place.table: place -> light, the blends the gaps between rows) is the one thing that
// says where the dusk is; lookDuskPlaceAt reads it for a z of the world. lookDuskPlace() -- where HE is -- is that
// times lookDuskEarth: OFF EARTH NOTHING OF THE DUSK APPLIES (space, the station, the Moon, Mars -- Mars hangs at z
// 3200, over New York's band, and had New York's light; a dad mission's own sky likewise). Leaving, the light goes as
// the sky goes to space (the same band of state.spaceF the lamps always went by), so there is no snap on the way up.
function lookDuskPlaceAt(z) {
  const T = TUNE.dusk.place.table;
  if (z <= T[0].to) return T[0].light;
  for (let i = 1; i < T.length; i++) {
    const a = T[i - 1], b = T[i];
    if (z < b.from) { const t = clamp((z - a.to) / (b.from - a.to), 0, 1); return a.light + (b.light - a.light) * t * t * (3 - 2 * t); }
    if (z <= b.to) return b.light;
  }
  return T[T.length - 1].light;
}
// the first place that is wholly the dusk's, as [where the blend into it starts, its from, its to, where the blend out ends] (the checks and the pictures fly it)
function lookDuskBand() {
  const T = TUNE.dusk.place.table, i = T.findIndex(r => r.light >= 1);
  return i < 0 ? null : [i > 0 ? T[i - 1].to : T[i].from, T[i].from, T[i].to, i < T.length - 1 ? T[i + 1].from : T[i].to];
}
// (v266) DAD MODE IS THE PARENT'S AND KEEPS THE DAY: anywhere inside it (dad.on -- a mission's own sky or not) there is
// no dusk, no cull, no blob: the light and the draw list are the unswitched game's
function lookDuskDad() { return typeof dad !== "undefined" && !!dad.on; }
function lookDuskEarth() {
  if (lookDuskDad()) return 0;
  if (typeof rk !== "undefined" && rk && rk.onBody) return 0;
  return 1 - clamp((state.spaceF || 0) * 3, 0, 1);
}
function lookDuskPlace(z) { return z === undefined ? lookDuskPlaceAt(state.z) * lookDuskEarth() : lookDuskPlaceAt(z); }
// is the dusk BUILT at this z (its lamps, masts and posts stand only where the light is the dusk's: New York)
function lookDuskBuiltAt(z) { return lookDuskPlaceAt(z) >= TUNE.dusk.place.build; }
function lookDuskF() { return TUNE.dusk.on ? TUNE.dusk.f * lookDuskPlace() : 0; }
// (from updateSky, after the time of day has eased) A JUMP IS A CUT: put somewhere else (a card of the picker, a
// relaunch, the first frame) he finds that place's light there already, not a sunset played in five seconds.
// (v266) WHAT A JUMP IS. v265 compared z with the last frame updateSky ran: a mode that moved him without it (a
// rescue, a reassembly) cut when it came back, a snap in the middle of a flight. Now where he is is followed EVERY
// SIMULATED FRAME (lookDuskMoved, from the sim -- lookDuskSim -- and from here): a jump is one frame that moved him
// more than `cut` m AND faster than `cutV` m/s (a long frame of a fast flight -- the shuttle coming home -- is not one).
// A jump is remembered until the sky next runs; flown there, however fast and whoever moved him, the light eases.
function lookDuskMoved(dt) {
  const S = lookAtmo, P = TUNE.dusk.place, a = S.at;
  if (!a) { S.at = [state.x, state.y, state.z]; S.jump = true; return; }
  { const dm = lookDuskDad(); if (S.dadWas !== dm) { S.dadWas = dm; S.jump = true; } }   // (v266) into dad mode or out of it is a cut: its day at once, and New York's dusk at once on the way out
  const d = Math.hypot(state.x - a[0], state.y - a[1], state.z - a[2]);
  a[0] = state.x; a[1] = state.y; a[2] = state.z;
  if (d > Math.max(P.cut, P.cutV * (dt > 0 ? dt : 1 / 60))) S.jump = true;
}
function lookDuskCut(mode, dt) {
  const S = lookAtmo;
  lookDuskMoved(dt);
  if (!(dt > 0) || mode === 3 || !TUNE.dusk.on) return;
  const f = lookDuskF();
  // (v266) coming home from space the Earth's share is itself an ease (the space blend's): the time of day follows it
  // exactly, not a second ease behind it (leave_matrix Q-26: the picture home is the same from the Moon as from the pad)
  const e = lookDuskEarth(), eMoves = S.earthWas !== undefined && Math.abs(e - S.earthWas) > 1e-6; S.earthWas = e;
  if (S.jump || eMoves || Math.abs(state.nightF - f) < TUNE.dusk.place.rest) state.nightF = f;   // (and at rest it IS the place's light, exactly: off Earth and over California a 0, not a millionth)
  S.jump = false;
}
// where the cull was judged: New York's share of where he is, on Earth, outside dad mode's own worlds
function lookDuskCullW() {
  if (currentLightEnv() !== "earth" || (lookDuskDad())) return 0;
  return lookDuskPlace() * (1 - clamp((state.spaceF || 0) * 3, 0, 1));
}
// how much of the dusk this time of day is: 0 by day and at night, 1 at nightF 0.5
function lookDuskW() { return TUNE.dusk.on ? clamp(1 - Math.abs((state.nightF || 0) * 2 - 1), 0, 1) : 0; }
function lookDuskStars(f) { const s = TUNE.dusk.on ? TUNE.dusk.stars : 0.5; return f <= 0.5 ? f * 2 * s : lerp(s, 1, (f - 0.5) * 2); }
function lookDuskSunDown(sf) { return lookDuskSunK(sf) < 0.01; }
// the sun is down: nothing throws a hard shadow, and the shadow pass (some 27 draws over the city) is not drawn.
// Held for the whole of the param's Earth (dusk and its night), so the light's programs are compiled once.
function lookDuskNoShadow(env) { return TUNE.dusk.on && !TUNE.dusk.shadows && env === "earth"; }
// (v265, from lookLight every frame) the sun's shadows by the place's light: whole by day, fading as the sun goes down,
// gone from `shadow.gone` of the way to dusk on (and through the night) -- the disc under him comes in as they go
// (lookDuskBlob). Off Earth they are whole. Not patched (see the chunks below): v264's rule.
function lookDuskShadow(env) {
  const S = lookAtmo;
  if (!S.shadowFade) { if (lookDuskNoShadow(env)) sunLight.castShadow = false; return; }
  const g = lookDuskNoShadow(env) ? smoothstep(0, TUNE.dusk.shadow.gone, clamp((state.nightF || 0) * 2, 0, 1)) : 0;
  S.u2.value[0] = g;
  S.shadowGone = g > 0.996;
  renderer.shadowMap.autoUpdate = !S.shadowGone;   // wholly gone: the shadow pass is not drawn (here as well as in the frame: a light set outside a frame draws rightly too)
}
// the sun's disc, halo and lens: there by day, set by `sunFade[1]` of the way to dusk (no pop as he flies east)
function lookDuskSunK(sf) { return sf < 0.3 ? 1 - smoothstep(TUNE.dusk.sunFade[0], TUNE.dusk.sunFade[1], lookDuskW()) : 1; }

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
  // THE SIGNAL WINS (the parent): where the band passes from orange to pink it passes through a signal's red. FROM THE
  // DRIVING SEAT ONLY (lkAtmo.w carries the seat's share over the evening's: w = evening + 2 * fiftieths) it is paled
  // to salmon there (guard: [hue share below which it is red, where the paling ends, the floor of g and b in r]).
  // From a plane the band is untouched.
  { float lkMn = min( col.g, col.b ); float lkHue = abs( col.g - col.b ) / max( col.r - lkMn, 1e-4 );
    float lkRed = ( 1.0 - smoothstep( ${f(B.guard[0])}, ${f(B.guard[1])}, lkHue ) ) * step( lkMn, col.r ) * min( e, 1.0 ) * ( floor( lkAtmo.w * 0.5 ) / 50.0 );
    col.gb = max( col.gb, vec2( col.r * ${f(B.guard[2])} * lkRed ) ); }
  return col;
}
#endif
`;
})() : "";

if (LOOK.isNew) {
  const C = THREE.ShaderChunk, f = v => (+v).toFixed(4);
  C.fog_pars_vertex += "\n#ifdef USE_FOG\n  varying vec2 lkFogDir;\n#endif\n";
  C.fog_vertex += "\n#ifdef USE_FOG\n  lkFogDir = ( vec4( mvPosition.xyz, 0.0 ) * viewMatrix ).xz;\n#endif\n";
  C.fog_pars_fragment += "\n#ifdef USE_FOG\n  varying vec2 lkFogDir;\n" + LK_ATMO_GLSL + "\n#endif\n#ifndef LK_FOG_CAP\n#define LK_FOG_CAP 1.0\n#endif\n";   // LK_FOG_CAP: a material's own most haze (the city's buildings: a far skyline is a shape in the haze, never gone)
  // THE LAND FALLS INTO DUSK (TUNE.dusk.fall; the parent, 2026-12-14: "fields, trees and the airfield should fall into
  // dusk with everything else: dark, cool"). A material that asks (LK_DUSK_FALL: the ground, the trees, the towns'
  // houses, the airfields' buildings -- lookDuskFall) loses its day colour to a dark cool one of the same lightness,
  // before the haze. Never his vehicle, a road, a runway, a lamp or a signal: none of them asks.
  { const K = TUNE.dusk.fall, k = new THREE.Color(K.col);
    // THE AIRFIELD'S LAMPS ON THE GROUND (K.pools; round 52): whatever falls into dusk keeps its own colour, warm, where
    // a lamp stands over it -- a strip beside the runway's edge lamps, a pool under each apron mast. No light, no mesh:
    // the ground asks where it is (the camera's place and the fog's own direction to the fragment).
    const P = K.pools, R = TUNE.dusk.runway.apron, pc = new THREE.Color(P.col), hw = TUNE.runwayWidth / 2, hl = TUNE.runwayLength / 2;
    const span = Math.max.apply(null, R.masts.map(Math.abs)), gap = R.masts.length > 1 ? R.masts[1] - R.masts[0] : 1e4;
    C.fog_pars_fragment += `
#ifdef LK_DUSK_FALL
float lkPool1( vec2 w, float cz, float sx ) {
  float dz = w.y - cz;
  if ( abs( dz ) > ${f(hl + 200)} || abs( w.x ) > ${f(R.mastX + P.apronR * 3)} ) return 0.0;
  float e = ( abs( w.x ) - ${f(hw + P.edgeOut)} ) / ${f(P.edgeR)};
  float edge = exp( - e * e ) * ( 1.0 - smoothstep( ${f(hl - 30)}, ${f(hl + 30)}, abs( dz ) ) ) * ${f(P.edgeK)};
  float ax = ( w.x - sx * ${f(R.mastX + P.apronIn)} ) / ${f(P.apronR)};
  float apron = exp( - ax * ax ) * ( 1.0 - smoothstep( ${f(span)}, ${f(span + 70)}, abs( dz ) ) ) * ( ${f(1 - P.ripple)} + ${f(P.ripple)} * cos( dz * ${f(2 * Math.PI / gap)} ) ) * ${f(P.apronK)};
  return edge + apron;
}
#endif
`;
    // (the three airfields, as terrain.js's AIRPORTS places them: that file is loaded after this one)
    const calls = [[TUNE.routeLength / 2, 1], [-TUNE.routeLength / 2, -1], [TUNE.london.airport.cz, 1]].map(a => `lkPool1( lkW, ${f(a[0])}, ${f(a[1])} )`).join(" + ");
    C.fog_fragment = `#ifdef LK_DUSK_FALL\n  vec3 lkDay = gl_FragColor.rgb;\n  gl_FragColor.rgb = mix( gl_FragColor.rgb, dot( gl_FragColor.rgb, vec3( 0.3, 0.5, 0.2 ) ) * vec3( ${f(k.r)}, ${f(k.g)}, ${f(k.b)} ) * ${f(K.gain)}, pow( lkAtmo.z, ${f(K.late)} ) * LK_DUSK_FALL );
  { vec2 lkW = cameraPosition.xz + lkFogDir; float lkP = clamp( ${calls}, 0.0, 1.0 ) * lkAtmo.z;
    gl_FragColor.rgb = mix( gl_FragColor.rgb, ( lkDay + vec3( ${f(P.floor)} ) ) * vec3( ${f(pc.r * P.gain)}, ${f(pc.g * P.gain)}, ${f(pc.b * P.gain)} ), lkP ); }\n#endif\n` + C.fog_fragment; }
  C.fog_fragment = C.fog_fragment.replace("fogColor, fogFactor", `lkGlow( fogColor, lkFogDir, ${f(TUNE.dusk.fog.h)}, ${f(TUNE.dusk.fog.warm)} ), fogFactor * LK_FOG_CAP`);
  // (v265) THE SUN'S SHADOWS FADE BY A UNIFORM (lkAtmo2.x: how far they are GONE, 0 by day, 1 at dusk). By day the look
  // has the sun's real shadows, at dusk none (the disc under him instead), and between places one must become the
  // other with no program compiled again: `castShadow` stays as the game sets it (switching it compiles every lit
  // material again, a hitch on his iPad), every lit program reads its shadow through this mix, and when the shadows are
  // wholly gone the shadow pass is simply not drawn (lookDuskShadow). A material of the game's own that fogs without
  // the uniform reads 0: its shadows as they always were. If this three.js has not these two lines (the r187 spike),
  // nothing is patched and the look keeps v264's rule (no shadow pass on Earth at all).
  { const a = "directLight.color *= all( bvec2( directLight.visible, receiveShadow ) ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;", b = "return shadow;";
    if (C.lights_fragment_begin.includes(a) && C.shadowmask_pars_fragment.split(b).length === 2) {
      C.fog_pars_fragment += "\n#ifdef USE_FOG\n  uniform vec4 lkAtmo2;\n#endif\n";
      C.lights_fragment_begin = C.lights_fragment_begin.replace(a, "{ float lkSh = all( bvec2( directLight.visible, receiveShadow ) ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;\n#ifdef USE_FOG\n\t\tlkSh = mix( lkSh, 1.0, lkAtmo2.x );\n#endif\n\t\tdirectLight.color *= lkSh; }");
      C.shadowmask_pars_fragment = C.shadowmask_pars_fragment.replace(b, "\n#ifdef USE_FOG\n\tshadow = mix( shadow, 1.0, lkAtmo2.x );\n#endif\n\treturn shadow;");
      lookAtmo.shadowFade = true;
    } }
  for (const k of Object.keys(THREE.ShaderLib)) { const U = THREE.ShaderLib[k].uniforms; if (U && U.fogColor) { U.lkAtmo = lookAtmo.u; U.lkAtmo2 = lookAtmo.u2; } }
  THREE.UniformsLib.fog.lkAtmo = lookAtmo.u; THREE.UniformsLib.fog.lkAtmo2 = lookAtmo.u2;
}

// (from updateSky, under the param, after the fog's distances are set) the dusk's haze, and the afterglow's uniform
function lookDuskFog(sf) {
  const D = TUNE.dusk, w = lookDuskW() * (1 - Math.max(state.rainF || 0, state.snowF || 0));   // (v266: the time of day already carries the Earth's share, lookDuskEarth -- asked twice the haze came home from space late, leave_matrix Q-26)
  lookAtmo.w = w;
  const dEnv = typeof dadEnv === "function" ? dadEnv() : null;
  if (!dEnv && w > 0) { scene.fog.near = lerp(scene.fog.near, D.fog.near, w); scene.fog.far = lerp(scene.fog.far, D.fog.far, w); }
  const A = lookAtmo.u.value, hx = sunDir.x, hz = sunDir.z, hl = Math.hypot(hx, hz) || 1;
  A[0] = hx / hl; A[1] = hz / hl; A[2] = dEnv ? 0 : w;
  // .w: THE EVENING GOING ON (TUNE.dusk.win.eve): the windows come on floor by floor -- from `eve[0]` of them when the
  // game is opened to all of them `eve[1]` s of drawn frames later (counted in frames: never the wall clock)
  // THE DRIVING SEAT (S.seat, 0 to 1, eased by the frame): in a car the signals are what he reads, and whatever could
  // be taken for one gives way (the band's red, lkGlow; a red or green lamp that is not a signal, lookDuskGlowMat)
  lookAtmo.seat = clamp((lookAtmo.seat || 0) + (typeof vehIsCar === "function" && vehIsCar() ? 1 : -1) * D.signal.seatEase, 0, 1);
  A[3] = Math.min(0.999, clamp(D.win.eve[0] + (1 - D.win.eve[0]) * lookAtmo.frame / (60 * D.win.eve[1]), 0, 1)) + 2 * Math.round(lookAtmo.seat * 50);
  if (typeof cirrus !== "undefined") cirrus.material.color.setHex(0xffffff).lerp(lookAtmo.c.setHex(D.cirrus), w);
}

// 2b. THE CLOUD BANKS (the dome's own shader, look.js; TUNE.dusk.clouds). Ten minutes after sunset the low cloud is
//     long dark bars lying across the afterglow, lit hot from underneath where it is thin: drawn in the dome (no mesh,
//     no texture: three octaves of value noise on a flat ceiling, stretched across the sun's bearing), only at dusk.
function lookDuskCloudGLSL() {
  const C = TUNE.dusk.clouds, f = v => (+v).toFixed(4);
  const c = h => { const k = new THREE.Color(h); return `vec3( ${f(k.r)}, ${f(k.g)}, ${f(k.b)} )`; };
  if (!C.on) return { pars: "", main: "" };
  return { pars: `
    float lkN( vec2 p ) {
      vec2 i = floor( p ), q = fract( p ); q = q * q * ( 3.0 - 2.0 * q );
      float a = fract( sin( dot( i, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ), b = fract( sin( dot( i + vec2( 1.0, 0.0 ), vec2( 127.1, 311.7 ) ) ) * 43758.5453 );
      float c = fract( sin( dot( i + vec2( 0.0, 1.0 ), vec2( 127.1, 311.7 ) ) ) * 43758.5453 ), d = fract( sin( dot( i + vec2( 1.0, 1.0 ), vec2( 127.1, 311.7 ) ) ) * 43758.5453 );
      return mix( mix( a, b, q.x ), mix( c, d, q.x ), q.y );
    }`, main: `
        if ( lkAtmo.z > 0.01 && dir.y > 0.0 ) {
          vec2 cp = dir.xz / ( dir.y + ${f(C.curve)} );
          vec2 cq = vec2( dot( cp, vec2( -lkAtmo.y, lkAtmo.x ) ) * ${f(C.scale[0])}, dot( cp, lkAtmo.xy ) * ${f(C.scale[1])} ) + ${f(C.seed)};
          float cn = 0.5 * lkN( cq ) + 0.3 * lkN( cq * 2.13 + 7.1 ) + 0.2 * lkN( cq * 4.7 + 3.3 );
          float cover = smoothstep( ${f(C.cover[0])}, ${f(C.cover[1])}, cn ) * smoothstep( ${f(C.low[0])}, ${f(C.low[1])}, dir.y ) * ( 1.0 - smoothstep( ${f(C.top[0])}, ${f(C.top[1])}, dir.y ) );
          float ca = 0.5 + 0.5 * dot( normalize( dir.xz + vec2( 1e-5 ) ), lkAtmo.xy );
          float clit = pow( ca, ${f(C.litP)} ) * exp( -dir.y * ${f(C.litH)} ) * ( 1.0 - ${f(C.thick)} * smoothstep( ${f(C.cover[1])}, ${f(C.cover[1] + 0.18)}, cn ) );
          vec3 cc = mix( mix( ${c(C.body)}, col, ${f(C.sky)} ), ${c(C.lit)}, clit );
          col = mix( col, cc, cover * ${f(C.amount)} * lkAtmo.z );
        }` };
}

// (landmarks.js cullLandmarks, under the param) THE FAR SKYLINE: New York itself (its one merged far mesh: one draw) is
// drawn from `skylineFar`, well past the haze's end, and its buildings never take more than `cityCap` of the haze
// (LK_FOG_CAP): from the runway's approach the city is a violet shape on the afterglow with its windows lit.
function lookDuskCullR2(L, maxD2) {
  if (!TUNE.dusk.on || lookAtmo.w < 0.5) return maxD2;   // at dusk only: by day and at night the day's own radius
  const F = TUNE.dusk.fog;
  if (typeof cities !== "undefined" && cities.ny && L.g === cities.ny.group) return Math.max(maxD2, F.skylineFar * F.skylineFar);
  // every other landmark: not drawn once the haze has all but taken it (`landmarkFar`: about 95% hazed) -- the day's
  // radius is 1.45 of the day's fog, and at dusk it drew a demolition site's 78 calls for a shape nobody could see
  return Math.min(maxD2, F.landmarkFar * F.landmarkFar);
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
  const W = TUNE.dusk.win, RF = TUNE.dusk.roofs, BR = TUNE.dusk.brick, CR = TUNE.dusk.crown, f = v => (+v).toFixed(4);
  const c = h => { const k = new THREE.Color(h); return `vec3( ${f(k.r)}, ${f(k.g)}, ${f(k.b)} )`; };
  return { LC_DUSK_WINDOWS: `{
  float dW = smoothstep( 0.1, 0.4, artNight ) * ( 1.0 - smoothstep( 0.6, 0.9, artNight ) );
  float office = step( 1.5, lcSt ) * step( 2.5, kind );
  float fh = lcHash( vec3( fl, vLcA.w * 17.0, 5.0 ) ), fh2 = fract( fh * 13.7 );
  // a building is busy or nearly empty tonight (its own hash): the share of its floors and rooms that are lit, and how bright
  float bK = fract( vLcA.w * 5.77 + 0.31 ), busy = mix( ${f(W.busy[0])}, ${f(W.busy[1])}, bK );
  float fOn = step( 1.0 - ${f(W.floors)} * busy, fh );
  float shop = step( 1.5, kind ) * step( kind, 2.5 );
  float pWin = mix( mix( ${f(W.home)} * busy, mix( ${f(W.floorOff)}, ${f(W.floorOn)}, fOn ), office ), ${f(W.shop)}, shop );
  // the windows come on as the evening goes on (lkAtmo.w): an office by the floor, a home by the room, each at its own moment
  float eOrd = mix( fract( h * 5.7 ), fract( fh * 3.1 ), office ) * ( 1.0 - shop );
  float lkEve = mod( lkAtmo.w, 2.0 );
  pWin *= mix( smoothstep( eOrd - 0.03, eOrd + 0.03, lkEve * 1.06 ), lkEve, lcFar );
  float litN = mix( step( 1.0 - pWin, h3 ), pWin, lcFar );
  vec3 wOff = mix( ${c(W.warm)}, ${c(W.coolWhite)}, step( ${f(1 - W.coolFloors)}, fh2 ) );
  vec3 wHome = mix( mix( ${c(W.amber)}, ${c(W.warm)}, h ), ${c(W.tv)}, step( ${f(1 - W.tv_share)}, h2 ) * ( 1.0 - lcFar ) );
  // (the signal wins: from the driving seat the lit windows are paler, so none is a lamp of amber)
  { float lkSeatW = ${f(TUNE.dusk.signal.seatWin)} * floor( lkAtmo.w * 0.5 ) / 50.0; wOff = mix( wOff, mix( vec3( max( wOff.r, max( wOff.g, wOff.b ) ) ), wOff, 0.5 ), lkSeatW ); wHome = mix( wHome, mix( vec3( max( wHome.r, max( wHome.g, wHome.b ) ) ), wHome, 0.5 ), lkSeatW ); }
  vec3 wN = mix( wHome, wOff, office ) * ( ${f(W.vary[0])} + ${f(W.vary[1])} * fract( h * 3.7 ) ) * mix( 1.0, ${f(W.floorDim[0])} + ${f(W.floorDim[1])} * fract( fh * 7.9 ), office );
  // close up a pane is not a flat card: a tower's bay is two lights with a mullion and a transom; a lit room is
  // brighter toward its ceiling; a house's blind is drawn part way down. All of it gone where a bay is a pixel.
  float nearK = 1.0 - lcFar, fv2 = fract( vLcP.y / 3.5 );
  float mull = office * nearK * max( step( ${f(0.5 - W.mullion)}, abs( fract( dot( vLcP.xz, at ) / 1.5 ) - 0.5 ) ), step( abs( fv2 - ${f(W.transom[0])} ), ${f(W.transom[1])} ) );
  float blind = ( 1.0 - office ) * ( 1.0 - shop ) * nearK * step( 1.0 - ${f(W.blind[1])} * fract( h * 5.3 ), fv2 ) * step( ${f(1 - W.blind[0])}, fract( h * 9.1 ) );
  // THE ROOM BEHIND A LIT PANE (close up; TUNE.dusk.win.inside): the eye's ray is carried on through the glass into a
  // box -- a room [width, depth] m, a floor high; an office floor the second pair -- and the pane shows what it hits:
  // the ceiling with its lamp (seen from the street), the floor (seen from the air), a side wall, or the back wall
  // with something dark standing against it; dimmer the deeper. A share of homes have their curtains drawn instead:
  // soft folds, no room. So a lit window is a room and moves as one when he passes, not a flat card.
  if ( nearK > 0.01 ) {
    vec3 iV = normalize( vLcW - cameraPosition );
    float iDu = dot( iV.xz, at ), iDv = iV.y, iDn = max( -dot( iV, an ), 0.03 );
    float iW = mix( ${f(W.inside.home[0])}, ${f(W.inside.office[0])}, office ), iD = mix( ${f(W.inside.home[1])}, ${f(W.inside.office[1])}, office );
    float iU = dot( vLcP.xz, at ) / iW + fract( fl * 0.37 + vLcA.w * 3.1 ), iPu = fract( iU ), iCell = floor( iU );
    float iTu = ( iDu > 0.0 ? 1.0 - iPu : iPu ) * iW / max( abs( iDu ), 1e-3 );
    float iTv = ( iDv > 0.0 ? 1.0 - fv2 : fv2 ) * 3.5 / max( abs( iDv ), 1e-3 );
    float iTn = iD / iDn, iT = min( iTn, min( iTu, iTv ) );
    float iHu = iPu + iDu * iT / iW, iHv = fv2 + iDv * iT / 3.5, iHn = iT * iDn / iD;
    float iR = lcHash( vec3( iCell, fl, vLcA.w * 29.0 + 1.0 ) );
    float room;
    if ( iTn <= min( iTu, iTv ) ) {
      // the back wall: a dark piece of furniture or a doorway against it, a picture higher up
      float fx = abs( iHu - ( 0.25 + 0.5 * iR ) );
      room = ${f(W.inside.back)} * ( 1.0 - ${f(W.inside.thing)} * step( fx, 0.12 + 0.1 * fract( iR * 7.7 ) ) * step( iHv, 0.35 + 0.35 * fract( iR * 3.3 ) ) );
    } else if ( iTv < iTu ) {
      // the ceiling, brightest round its lamp (an office's: rows of panels); or the floor
      float lampD = length( vec2( ( iHu - 0.5 ) * iW, ( iHn - 0.5 ) * iD ) );
      float ceil = mix( ${f(W.inside.ceiling[0])} + ${f(W.inside.ceiling[1])} * exp( -lampD * 0.9 ), ${f(W.inside.ceiling[0])} + ${f(W.inside.ceiling[1])} * step( 0.5, fract( iHn * iD / 2.4 ) ), office );
      room = iDv > 0.0 ? ceil : mix( ${f(W.inside.floor)}, ${f(W.inside.officeFloor[0])} + ${f(W.inside.officeFloor[1])} * step( 0.45, fract( iHn * iD / 3.0 ) ) * step( 0.3, fract( iHu * 3.0 ) ), office );   // an office floor from above: lit carpet and rows of desks
    } else room = ${f(W.inside.side)} * ( 0.8 + 0.4 * iR );
    room *= mix( 1.0, ${f(W.inside.deep)}, iHn );
    float drawn = ( 1.0 - office ) * ( 1.0 - shop ) * step( ${f(1 - W.inside.curtains)}, fract( h * 3.3 ) );
    room = mix( room, ${f(W.inside.curtain[0])} + ${f(W.inside.curtain[1])} * sin( dot( vLcP.xz, at ) * ${f(6.2832 / W.inside.fold)} ), drawn );
    wN *= mix( 1.0, room, nearK );
  }
  wN *= 1.0 - ${f(W.blind[2])} * blind;
  litN *= 1.0 - mull; pane = mix( pane, pane * ${f(W.mullionDark)}, mull * dW );
  // (round 53) a tower is not one grid of glass from the pavement to the roof: under each floor's glass a dark
  // spandrel (no light through it, near or far), and most towers' ground floor is a lit lobby, warm and whole
  float spand = office * step( fv2, ${f(W.spandrel[0])} );
  litN *= 1.0 - spand * mix( 1.0, ${f(W.spandrel[0])}, lcFar ); pane = mix( pane, pane * ${f(W.spandrel[1])}, spand * nearK * dW );
  float lobby = office * step( fl, 0.5 ) * step( ${f(1 - W.lobby[0])}, bK );
  litN = mix( litN, ( 1.0 - mull ) * ( 1.0 - spand * 0.5 ), lobby ); wN = mix( wN, ${c(W.warm)} * ${f(W.lobby[1])}, lobby );
  lit = mix( lit, litN, dW ); lcWin = mix( lcWin, wN, dW ); lcWinE = mix( lcWinE, ${f(W.glow)} * mix( 1.0, ${f(W.inside.glowNear)}, nearK ), dW );
  lcSkyD = mix( lcSkyD, ${f(W.mirror)} * mix( 1.0, ${f(W.towerMirror)}, office ), dW ); lcSkyP = mix( lcSkyP, ${f(W.mirrorPaint)}, dW );
}`, LC_DUSK_GLASS: `{ sky = lkGlow( sky, rr.xz + an.xz * ${f(W.faceBias)}, max( rr.y, 0.0 ) * ${f(W.mirrorH)}, 1.0 );
  // (the signal wins: from the driving seat a pane mirrors the afterglow paler and cooler, never a signal's red)
  sky = mix( sky, dot( sky, vec3( 0.3, 0.5, 0.2 ) ) * vec3( 0.92, 0.86, 1.12 ), ${f(TUNE.dusk.signal.seatGlass)} * floor( lkAtmo.w * 0.5 ) / 50.0 );
  // close up a dark pane is not a flat card either: the sky in it is lighter toward its head, and a home's sash has a meeting rail
  float gv = fract( vLcP.y / 3.5 ), gNear = 1.0 - lcFar;
  sky *= mix( 1.0, ${f(W.dark[0])} + ${f(W.dark[1])} * smoothstep( 0.2, 0.9, gv ), gNear );
  sky *= 1.0 - ${f(W.dark[2])} * gNear * step( lcSt, 1.5 ) * step( abs( gv - 0.56 ), 0.014 );
  // glass down in the canyon mirrors the dark blocks across the street, not the sky: darker toward the pavement, and
  // here and there the warm light of a window opposite
  float gLow = 1.0 - smoothstep( 0.0, ${f(W.glassCanyon[1])}, vLcP.y );
  sky *= mix( 1.0, ${f(W.glassCanyon[0])}, gLow );
  sky += ${c(W.warm)} * ${f(W.glassCanyon[2])} * gLow * step( 0.86, fract( h * 41.3 ) ) * ( 1.0 - lcFar ); }`, LC_DUSK_WALL: `{
  float dW2 = smoothstep( 0.1, 0.4, artNight );
  col *= mix( 1.0, mix( ${f(W.canyon[0])}, 1.0, smoothstep( 0.0, ${f(W.canyon[1])}, vLcP.y ) ), dW2 * ( 1.0 - lcGlass ) );
  totalEmissiveRadiance += ${c(W.spill)} * col * exp( -max( vLcP.y, 0.0 ) / ${f(W.spillH)} ) * dW2 * ( 1.0 - lcGlass );
  // a roof is not a lid (TUNE.dusk.roofs): the felt in patches of its own tone, a lit skylight here and there, and on
  // some buildings beds of planting: by the world's own grid, gone where a patch is a pixel
  if ( an.y > 0.7 && vLcP.y > 8.0 ) {
    vec2 rc = vLcW.xz / ${f(RF.cell)}, ri = floor( rc ), rf = abs( fract( rc ) - 0.5 );
    float rh = lcHash( vec3( ri, 3.0 ) ), rb = fract( vLcA.w * 7.31 + 0.13 );
    float rn = dW2 * ( 1.0 - smoothstep( 0.6, 1.6, max( fwidth( rc.x ), fwidth( rc.y ) ) ) );
    col *= mix( 1.0, ${f(RF.tone[0])} + ${f(RF.tone[1])} * rh, rn );
    float bed = step( ${f(1 - RF.bedShare)}, rb ) * step( 0.45, fract( rh * 5.1 ) ) * step( rf.x, 0.4 ) * step( rf.y, 0.4 );
    col = mix( col, ${c(RF.bed)} * ( 0.7 + 0.6 * fract( rh * 11.3 ) ), bed * rn );
    float skyl = step( ${f(1 - RF.skylightShare)}, rh ) * ( 1.0 - bed ) * step( rf.x, 0.3 ) * step( rf.y, 0.17 );
    totalEmissiveRadiance += ${c(RF.skylight)} * skyl * rn * ${f(RF.skylightGlow)} * ( 0.5 + 0.5 * fract( rh * 9.7 ) );
  }
  // THE CROWNS ARE FLOODLIT (TUNE.dusk.crown): the stone and metal of a tall tower above its from height is washed with
  // warm light from below, stronger toward its top -- the lit crowns a skyline has at dusk. Never the glass, never a roof.
  {
    float crown = smoothstep( ${f(CR.from)}, ${f(CR.from + CR.over)}, vLcP.y ) * ( 1.0 - lcGlass ) * step( an.y, 0.5 ) * dW2;
    totalEmissiveRadiance += col * ${c(CR.col)} * crown * ${f(CR.k)};
  }
  // BRICK IS BRICKS, close up (TUNE.dusk.brick; the faces the model marks as brick): courses in running bond, each
  // brick its own tone, the mortar paler; gone where a course is under a pixel or two
  if ( abs( vLcA.y - 1.0 ) < 0.5 && lcGlass < 0.5 && abs( an.y ) < 0.5 ) {
    vec2 bq = vec2( dot( vLcP.xz, at ) / ${f(BR.size[0])}, vLcP.y / ${f(BR.size[1])} );
    float bfade = 1.0 - smoothstep( 0.25, 0.6, max( fwidth( bq.x ), fwidth( bq.y ) ) );
    if ( bfade > 0.0 ) {
      bq.x += 0.5 * mod( floor( bq.y ), 2.0 );
      vec2 bf = fract( bq );
      float mortar = max( 1.0 - smoothstep( 0.0, ${f(BR.joint[0])}, min( bf.x, 1.0 - bf.x ) ), 1.0 - smoothstep( 0.0, ${f(BR.joint[1])}, min( bf.y, 1.0 - bf.y ) ) );
      float bt = ${f(BR.tone[0])} + ${f(BR.tone[1])} * lcHash( vec3( floor( bq ), 9.0 ) );
      col *= mix( 1.0, mix( bt, ${f(BR.mortar)}, mortar ), bfade );
    }
  }
  // a roof sees the whole sky, a wall half of it and the street none: whatever faces up, up on the roofs, is lit by
  // the zenith (sky), and seen at a glancing angle toward the afterglow it shines with it (glance): the decks are
  // the light thing from above, and the tanks, huts and parapets on them stand dark against them
  if ( an.y > 0.7 && vLcP.y > 8.0 ) {
    vec3 vv = normalize( vLcW - cameraPosition );
    float gl = pow( 1.0 - abs( vv.y ), ${f(RF.glanceP)} ) * pow( 0.5 + 0.5 * dot( normalize( vv.xz + vec2( 1e-5 ) ), lkAtmo.xy ), 2.0 );
    totalEmissiveRadiance += col * dW2 * ( ${c(RF.sky)} * ${f(RF.skyK)} + ${c(RF.glance)} * gl * ${f(RF.glanceK)} );
  }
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
function lookDuskGlowMat(street) {
  const key = street ? "glowMatStreet" : "glowMat";
  if (lookAtmo[key]) return lookAtmo[key];
  const G = TUNE.dusk.glow, base = street ? lookDuskGlowMat(false) : null;
  // (the street's own lamps, `street`: seen from down in the street they stack up along it into one blaze at its far end
  // and bury the far signals, so from low down a far one gives up most of its light; from above nothing changes)
  lookAtmo[key] = new THREE.ShaderMaterial({
    uniforms: { map: { value: glowTex }, uScale: base ? base.uniforms.uScale : { value: 400 }, uAmt: base ? base.uniforms.uAmt : { value: 0 }, uSeat: base ? base.uniforms.uSeat : { value: 0 }, uSeatW: { value: 0 }, uPx: { value: new THREE.Vector2(G.minPx, G.maxPx) },
                uFar: { value: new THREE.Vector4(G.streetFar[0], G.streetFar[1], street ? G.streetFar[2] : 0, G.streetFar[3]) } },
    vertexShader: `
      attribute vec3 gCol; attribute float gSize;
      uniform float uScale; uniform float uAmt; uniform float uSeat; uniform float uSeatW; uniform vec2 uPx; uniform vec4 uFar;
      varying vec3 vCol;
      void main() {
        vec4 wp = modelMatrix * vec4( position, 1.0 );
        vec4 mv = viewMatrix * wp;
        float px = gSize * uScale / max( -mv.z, 0.1 );
        // a lamp too far to fill its smallest size keeps the size and gives up brightness instead
        vCol = gCol * uAmt * clamp( px / uPx.x, 0.25, 1.0 );
        float low = 1.0 - smoothstep( uFar.w, uFar.w * 3.0, cameraPosition.y - wp.y );
        float farK = 1.0 - uFar.z * low * smoothstep( uFar.x, uFar.y, -mv.z );
        vCol *= farK;
        vCol *= 1.0 - uSeat * max( step( max( gCol.g, gCol.b ) * 2.0, gCol.r ), step( max( gCol.r, gCol.b ) * 1.8, gCol.g ) );   // (the signal wins: a red or green lamp that is no signal, from the driving seat)
        vCol *= 1.0 - uSeatW;   // (v265) the street's own lamps from the driving seat: tamed, the signal is the brightest thing at the crossing
        gl_PointSize = gSize > 0.0 ? clamp( px * mix( 1.0, farK, 0.5 ) * ( 1.0 - 0.5 * uSeatW ), uPx.x, uPx.y ) : 0.0;
        if ( gSize <= 0.0 ) vCol = vec3( 0.0 );
        gl_Position = projectionMatrix * mv;
        // its depth is taken half its size nearer the eye: the ground or the deck it stands on never cuts it in half
        vec4 nr = projectionMatrix * ( mv + vec4( 0.0, 0.0, gSize * 0.6, 0.0 ) );
        gl_Position.z = nr.z / nr.w * gl_Position.w;
      }`,
    fragmentShader: `
      uniform sampler2D map; varying vec3 vCol;
      void main() { float t = texture2D( map, gl_PointCoord ).a; gl_FragColor = vec4( vCol * t * ( 0.6 + t ), 1.0 ); }`,
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false,
  });
  return lookAtmo[key];
}
// pts: [x, y, z, colour (hex), size (m)] in the parent's own frame
function lookDuskGlows(parent, pts, street) {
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
  const m = new THREE.Points(geo, lookDuskGlowMat(!!street));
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
    if (!lookDuskBuiltAt(a.runwayLights[0].parent.position.z)) continue;   // (v266) NEW YORK'S AIRFIELD ONLY: California's and London's get no mast, no solid and no lamp of the dusk's
    const g = a.runwayLights[0].parent, pts = [], pierAcc = [];
    const n = Math.floor(TUNE.runwayLength / 50);
    for (let i = 0; i < n; i++) for (const sx of [-1, 1]) pts.push([sx * (halfW + 2.5), 0.9, -halfL + 25 + i * 50, R.edge, R.edgeSize]);
    for (let z = -halfL + 30; z <= halfL - 30; z += R.centreEvery) pts.push([0, 0.5, z, R.centre, R.centreSize]);
    for (const end of [-1, 1]) {
      for (let k = 0; k < 12; k++) pts.push([-halfW + 2.5 + k * (TUNE.runwayWidth - 5) / 11, 0.9, end * (halfL + 3), R.threshold, R.thresholdSize]);
      for (let k = 1; k <= Math.max(R.approachN, R.pierN); k++) {
        if (k > R.approachN && !(terrainEff(g.position.x, g.position.z + end * (halfL + k * R.approachEvery)) < seaLevelAt(g.position.x, g.position.z + end * (halfL + k * R.approachEvery)) + 0.3)) continue;
        const lz = end * (halfL + k * R.approachEvery), wx = g.position.x, wz = g.position.z + lz;
        const h = terrainEff(wx, wz);
        const sea = seaLevelAt(wx, wz);
        if (h < sea + 0.3) {
          // over the water the approach lights stand on piles (drawn, air): two short bars either side of his line every one (never on it: nothing bright sits behind his plane), wider at
          // every `pierBar`th, out to `pierN` -- the lit pier a runway by the sea leads in with
          if (k > R.pierN) continue;
          const wide = k % R.pierBar === 0, xs = wide ? [-23, -20, -17, -14, 14, 17, 20, 23] : [-17, -15, 15, 17], ly = sea - g.position.y + R.pierH;
          for (const bx of xs) pts.push([bx, ly + 0.5, lz, k <= 3 ? R.pierRed : R.approach, R.pierSize * (wide ? 1.15 : 1)]);
          pierAcc.push([xs[0], xs[xs.length - 1], ly, lz]);
          continue;
        }
        if (Math.abs(h - g.position.y) > 6) continue;
        const bar = k === R.approachBar ? [-12, -6, 0, 6, 12] : [0];
        for (const bx of bar) pts.push([bx, h - g.position.y + 1.2, lz, R.approach, R.approachSize]);
      }
    }
    // the taxiway's edges, blue (landmarks.js: 18 m wide, 900 long, 88 m to the airport's side of the centreline)
    const side = AIRPORTS[a.idx] ? AIRPORTS[a.idx].side : 1;
    for (let z = -450; z <= 450; z += R.taxiEvery) for (const e of [-1, 1]) pts.push([side * 88 + e * 9.8, 0.9, z, R.taxi, R.taxiSize]);
    // the apron (landmarks.js buildAirport: the slab 70..270 m to the airport's side, the terminal's glass band facing
    // it at 211 m, the tower's cab at 150 m, 260 m up the field): flood masts along the apron's runway edge (drawn,
    // air: one merged mesh), each with its lamp and the pool it throws; the terminal's glass lit along its length;
    // the tower's cab lit all round
    const A = R.apron, acc = { pos: [], nor: [], col: [] };
    // (the approach lights' piles are NOT DRAWN any more -- the parent, 2026-12-15: nothing he can see and pass through,
    // and a pile on his own glide path, where the alarm is quiet for a landing, could only be an unwarned bang. The
    // lights stay, over the water.)
    lkSol.removed.piles = (lkSol.removed.piles || 0) + pierAcc.length;
    for (const z of A.masts) {
      lookDuskBox(acc, 0.5, A.mastH, 0.5, side * A.mastX, A.mastH / 2, z, A.iron);
      lookDuskBox(acc, 3.2, 0.6, 1.2, side * (A.mastX + 1.2), A.mastH, z, A.iron);
      { const P = g.position;   // SOLID: the mast a rod, its lamp arm a box
        lkSolRod("mast", P.x + side * A.mastX, P.y - 0.5, P.z + z, P.x + side * A.mastX, P.y + A.mastH, P.z + z, TUNE.dusk.solid.mastR, "pillar");
        lkSolBox("mastArm", P.x + side * (A.mastX + 1.2), P.y + A.mastH - 0.3, P.z + z, 1.6, 0.6, P.y + A.mastH + 0.3, "pillar"); }
      pts.push([side * (A.mastX + 1.4), A.mastH - 0.8, z, A.flood, A.floodSize], [side * (A.mastX + 26), 2.0, z, A.pool, A.poolSize]);
    }
    for (let z = -105; z <= 105; z += A.hallEvery) pts.push([side * 210.6, 8, z, A.hall, A.hallSize]);
    for (const [dx, dz] of [[-8, 0], [8, 0], [0, -8], [0, 8]]) pts.push([side * 150 + dx, 45, 260 + dz, A.cab, A.cabSize]);
    g.add(lookDuskMesh(acc, lookDuskPostMat()));
    lookDuskGlows(g, pts);
  }
}

// 6. HIS VEHICLE AT DUSK. The light is low and behind what he looks at, so his vehicle is lifted by its own colours
//    (an emissive of `lift` times each material's colour, through its own texture): as readable against the dusk as
//    it is by day (measured: dusk_renders.js `veh`). The materials are put back when he changes vehicle.
function lookDuskVehicle(w) {
  const S = lookAtmo, m = typeof vehicleModel !== "undefined" ? vehicleModel : null, key = state.vehicle;
  if (S.vehModel === m && S.vehKey === key && Math.abs(S.vehW - w) < 0.004 && (!m || m.userData.lookDuskMat === m.userData.lookMat)) return;
  for (const [mat, em, ei, emap] of S.vehMats) { mat.emissive.copy(em); mat.emissiveIntensity = ei; if (mat.emissiveMap !== emap) { mat.emissiveMap = emap; mat.needsUpdate = true; } }
  S.vehMats.length = 0; S.vehModel = m; S.vehKey = key; S.vehW = w;
  if (!m) return;
  m.userData.lookDuskMat = m.userData.lookMat;
  // (v265: by day too, with a lift of nothing -- the texture is on the emissive from the start, so the dusk coming on
  // as he flies changes a number and compiles no program)
  const seen = new Set(), lift = TUNE.dusk.veh.lift * w;
  m.traverse(o => {
    if (!o.isMesh || !o.material) return;
    for (const mat of [].concat(o.material)) {
      if (mat && mat.defines && mat.defines.LK_DUSK_FALL) { delete mat.defines.LK_DUSK_FALL; mat.needsUpdate = true; }   // (his own never falls into dusk)
      if (!mat || !mat.emissive || !mat.color || seen.has(mat) || mat.transparent) continue;
      seen.add(mat);
      if (mat.emissive.r + mat.emissive.g + mat.emissive.b > 0.05) continue;   // a lamp already
      S.vehMats.push([mat, mat.emissive.clone(), mat.emissiveIntensity, mat.emissiveMap]);
      mat.emissive.copy(mat.color).multiplyScalar(lift); mat.emissiveIntensity = 1;
      if (mat.map && !mat.emissiveMap) { mat.emissiveMap = mat.map; mat.needsUpdate = true; }
    }
  });
}

// 6b. HIS OWN LAMPS (TUNE.dusk.his). At dusk his plane carries its navigation lights -- red on the left wingtip, green
//     on the right, white at the tail -- and his car its headlamps, the pool they throw on the road ahead, and two red
//     tail lamps: one Points of five, placed every frame from his model's own box (measured once per vehicle, in its
//     own frame: forward is -z, vehicle.js). Light only; nothing of his vehicle is touched. Any other vehicle: none.
function lookDuskHisLamps(lw) {
  const S = lookAtmo, K = TUNE.dusk.his, m = typeof vehicleModel !== "undefined" ? vehicleModel : null;
  if (!S.his) {
    const pts = []; for (let i = 0; i < 5; i++) pts.push([0, 0, 0, 0xffffff, 0]);
    vkQuiet(0, () => { S.his = { m: lookDuskGlows(scene, pts), model: null, key: null, box: new THREE.Box3(), kind: "", v: new THREE.Vector3(), inv: new THREE.Matrix4(), mm: new THREE.Matrix4() }; });
    S.his.m.frustumCulled = false;
  }
  const H = S.his, Z = H.m.geometry.attributes.gSize, P = H.m.geometry.attributes.position, C = H.m.geometry.attributes.gCol, c = S.c;
  Z.array.fill(0); Z.needsUpdate = true;
  const kind = !m || !m.visible || state.exploding || lw < 0.02 ? "" : vehIsCar() ? "car" : vehKind() === "plane" ? "plane" : "";
  H.m.visible = !!kind;
  if (!kind) return;
  m.updateMatrixWorld(true);
  if (H.model !== m || H.key !== state.vehicle) {
    H.model = m; H.key = state.vehicle; H.box.makeEmpty(); H.inv.copy(m.matrixWorld).invert();
    m.traverse(o => {
      if (!o.isMesh || !o.geometry || !o.visible) return;
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      H.mm.multiplyMatrices(H.inv, o.matrixWorld);
      const b = o.geometry.boundingBox;
      for (let k = 0; k < 8; k++) H.box.expandByPoint(H.v.set(k & 1 ? b.max.x : b.min.x, k & 2 ? b.max.y : b.min.y, k & 4 ? b.max.z : b.min.z).applyMatrix4(H.mm));
    });
  }
  const B = H.box;
  if (B.isEmpty()) { H.m.visible = false; return; }
  const cx = (B.min.x + B.max.x) / 2, hy = B.max.y - B.min.y;
  const put = (i, x, y, z, hex, size) => { H.v.set(x, y, z).applyMatrix4(m.matrixWorld); P.setXYZ(i, H.v.x, H.v.y, H.v.z); c.setHex(hex); C.setXYZ(i, c.r, c.g, c.b); Z.array[i] = size; };
  if (kind === "plane") {
    const N = K.nav, wy = B.min.y + hy * N.wingY, wz = (B.min.z + B.max.z) / 2;
    put(0, B.min.x, wy, wz, N.port, N.size); put(1, B.max.x, wy, wz, N.star, N.size); put(2, cx, B.min.y + hy * 0.6, B.max.z, N.tail, N.tailSize);
  } else {
    const A = K.car, hw = (B.max.x - B.min.x) / 2 * 0.62, ly = B.min.y + hy * 0.42;
    put(0, cx - hw, ly, B.min.z, A.head, A.headSize); put(1, cx + hw, ly, B.min.z, A.head, A.headSize);
    put(2, cx, B.min.y + 0.4, B.min.z - A.throw, A.pool, A.poolSize);
    put(3, cx - hw, ly, B.max.z, A.tail, A.tailSize); put(4, cx + hw, ly, B.max.z, A.tail, A.tailSize);
  }
  P.needsUpdate = true; C.needsUpdate = true;
}

// 6c. THE SHADOW UNDER HIM (TUNE.dusk.blob; the parent, 2026-12-14: "a soft dark blob on the ground is enough. He uses
//     it to judge how high he is when he lands, so it matters more than the look"). The sun is down and the shadow pass
//     is not drawn, so under the param his vehicle -- any vehicle -- throws a soft dark disc straight down onto the
//     ground or the sea beneath it, laid along the slope: one mesh, one draw. It is small and dark when he is low and
//     wider and fainter as he climbs, and it meets him when he touches down. Not in space, not in dad mode's sky.
// THE SIGNALS' BACKING (round 56; the parent: "if the look and the signal ever conflict, the signal wins"). At dusk a
// lit window or the afterglow stands right behind a signal lamp and the lamp's glow is added to it: less of a
// difference than against a day wall. So behind every LIT lamp a soft dark disc is drawn first (a real head's back
// plate, in light: one Points for all three colours, no mesh, nothing to run into), and the glow goes on top of it.
// Not drawn from high up (K.above m over the junctions: nobody reads a signal from there, and the roofs' view has no
// draw call to spare).
function lookDuskSignalBack(lw) {
  const S = lookAtmo, K = TUNE.dusk.signalBack;
  if (typeof lights === "undefined" || !lights.glows || !lights.glows.red) return;
  const F = [lights.glows.red, lights.glows.amber, lights.glows.green], n = F[0].geometry.attributes.position.count;
  if (!S.sigBack || S.sigBack.n !== n || S.sigBack.m.parent !== F[0].parent) {
    if (S.sigBack && S.sigBack.m.parent) S.sigBack.m.parent.remove(S.sigBack.m);
    vkQuiet(0, () => {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 9), 3));
      const m = new THREE.Points(geo, new THREE.PointsMaterial({ map: glowTex, color: K.col, size: 1, transparent: true, opacity: 0, depthWrite: false, sizeAttenuation: true, fog: false }));
      m.frustumCulled = false; m.renderOrder = TUNE.dusk.signal.order; m.userData.lookDusk = true;   // (v265) after every lamp's glow the dusk adds (theirs is 3): a white street lamp behind a signal is under its backing, never on its lens
      F[0].parent.add(m);
      S.sigBack = { m, n };
    });
  }
  const B = S.sigBack.m, on = K.on && lw > 0.02 && camera.position.y < F[0].parent.position.y + K.above;
  B.visible = on;
  if (!on) return;
  const P = B.geometry.attributes.position.array;
  for (let k = 0; k < 3; k++) P.set(F[k].geometry.attributes.position.array, k * n * 3);
  B.geometry.attributes.position.needsUpdate = true;
  B.material.size = lerp(F[0].material.size * K.size, TUNE.dusk.signal.back, lookDuskSignalH(lw)); B.material.opacity = K.op * lw;
}
// THE LIT LAMP IS A DISC OF ITS OWN COLOUR (TUNE.dusk.signal; the parent, 2026-12-14: "each lamp a crisp, saturated disc
// of its own colour, readable from the driving seat at the stop line and from a block away, with the glow kept small
// enough that it never smears one colour into another"). By day a lit lamp reads at range by a 13 m additive halo
// (lights.js); at dusk that halo is a haze that eats the head and the lamp beside it. From dusk on the three halo fields
// are not drawn (hidden for the draw alone, lookDuskCullDraw; `visible` stays their owner's) and ONE Points draws every lit
// lamp instead: a hard-edged disc the size of the lens in the signal's pure colour, a faint rim that ends short of the
// next lens, never smaller than `minPx` of the picture's height out to `far` (so a block away it is still a disc).
// Light only: nothing to run into. A field somebody has hidden (a check) gives no discs.
// (v265) how far the day's halo has become the dusk's disc: 0 by day, 1 at dusk and on through the night, eased
// between `fade`'s two shares of the lamps' light -- between places the halo thins as the disc comes in (no swap)
// THE DISC COMES FIRST AND THE HALO GOES AFTER (measured, DK8: a thinning halo with a faint disc stood out less than by
// day half-way): the disc is whole by `fade[1]`, and only then does the halo thin (`haloFade`).
function lookDuskSignalT(lw) { const K = TUNE.dusk.signal; return K.on ? smoothstep(K.fade[0], K.fade[1], lw) : 0; }
function lookDuskSignalH(lw) { const K = TUNE.dusk.signal; return K.on ? smoothstep(K.haloFade[0], K.haloFade[1], lw) : 0; }
function lookDuskSignalDisc(lw) {
  const S = lookAtmo, K = TUNE.dusk.signal;
  if (typeof lights === "undefined" || !lights.glows || !lights.glows.red) return;
  const F = [lights.glows.red, lights.glows.amber, lights.glows.green], n = F[0].geometry.attributes.position.count;
  const t = lookDuskSignalT(lw), th = lookDuskSignalH(lw), on = t > 0.01, more = lookDuskCullState().more;
  if (S.sigOp === undefined) S.sigOp = F[0].material.opacity;
  for (const f of F) { f.material.opacity = S.sigOp * (1 - th); if (th > 0.99) more.add(f); else more.delete(f); }   // (not drawn at dusk: hidden for the draw alone, lookDuskCullDraw)
  // the lens itself goes dark glass (lit or not): the disc is the light, and a disc is seen from the front only, so a
  // cross street's red is not a red ball on the side of its head
  if (lights.lampMesh) lights.lampMesh.material.color.setScalar(lerp(1, K.lens, t));
  if (!on) { if (S.sigDisc) S.sigDisc.m.visible = false; return; }
  if (!S.sigDisc || S.sigDisc.n !== n || S.sigDisc.m.parent !== F[0].parent) {
    if (S.sigDisc && S.sigDisc.m.parent) S.sigDisc.m.parent.remove(S.sigDisc.m);
    vkQuiet(0, () => {
      const geo = new THREE.BufferGeometry(), col = new Float32Array(n * 9), c = new THREE.Color();
      [K.colors.red, K.colors.amber, K.colors.green].forEach((hex, k) => { c.setHex(hex); for (let i = 0; i < n; i++) { const o = (k * n + i) * 3; col[o] = c.r; col[o + 1] = c.g; col[o + 2] = c.b; } });
      geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 9), 3));
      geo.setAttribute("aCol", new THREE.BufferAttribute(col, 3));
      geo.setAttribute("aN", new THREE.BufferAttribute(new Float32Array(n * 6), 2));
      const mat = new THREE.ShaderMaterial({
        uniforms: { uSize: { value: 1 }, uH: { value: 768 }, uMin: { value: 0 }, uPush: { value: 0 }, uFar: { value: new THREE.Vector2(1, 2) }, uK: { value: new THREE.Vector2(0.6, 0.3) }, uCone: { value: new THREE.Vector2(0.45, 0.7) }, uObl: { value: new THREE.Vector3(0.5, 0.1, 0.9) }, uA: { value: 1 } },
        vertexShader: `attribute vec3 aCol; attribute vec2 aN; uniform float uSize, uH, uMin, uPush; uniform vec2 uFar, uCone; uniform vec3 uObl; varying vec3 vC; varying float vF;
          void main() { vC = aCol; vec4 mv = modelViewMatrix * vec4( position, 1.0 ); float d = length( mv.xyz );
            mv.xyz -= normalize( mv.xyz ) * min( uPush, d * 0.5 );
            gl_Position = projectionMatrix * mv;
            vec3 wp = ( modelMatrix * vec4( position, 1.0 ) ).xyz;
            float lkD = dot( aN, aN ) < 0.5 ? 1.0 : dot( normalize( cameraPosition.xz - wp.xz ), aN );
            float face = smoothstep( uCone.x, uCone.y, lkD );   // (v266) EVERY head whose lens face he can see shows its lamp, whole: gone only edge-on (K.cone) and from behind
            vF = max( uObl.x, smoothstep( uObl.y, uObl.z, lkD ) );   // seen from the side the disc is narrowed as the lens is (K.oblique: never under this share of its width), never shrunk or dimmed   // a lamp is seen from its front only: whole within its cone (K.cone, cosines: a kerb lane at the stop line is inside it), nothing edge-on
            gl_PointSize = face * max( uSize * projectionMatrix[1][1] * uH * 0.5 / max( -mv.z, 0.01 ), uH * uMin * ( 1.0 - smoothstep( uFar.x, uFar.y, d ) ) ); }`,
        fragmentShader: `uniform vec2 uK; uniform float uA; varying vec3 vC; varying float vF;
          void main() { vec2 lkQ = gl_PointCoord * 2.0 - 1.0; lkQ.x /= vF; float r = length( lkQ );
            float disc = 1.0 - smoothstep( uK.x - 0.06, uK.x, r ), halo = 1.0 - smoothstep( uK.x, 1.0, r );
            float a = max( disc, uK.y * halo * halo ); if ( a < 0.01 ) discard;
            gl_FragColor = vec4( vC, a * uA ); }`,
        transparent: true, depthWrite: false, fog: false, toneMapped: false });
      const m = new THREE.Points(geo, mat);
      m.frustumCulled = false; m.renderOrder = TUNE.dusk.signal.order + 1; m.userData.lookDusk = true;
      F[0].parent.add(m);
      // which way each lamp faces: out of its head (the nearest head box), by where it stands
      const face = new Map(), key = (x, z) => Math.round(x * 4) * 200003 + Math.round(z * 4);
      for (const j of lights.junctions) for (const l of j.lamps) {
        let b = null, bd = 9;
        for (const h of lights.heads || []) { const d = (h.x - l.x) * (h.x - l.x) + (h.z - l.z) * (h.z - l.z) + (Math.abs(h.y - l.y) > h.h ? 99 : 0); if (d < bd) { bd = d; b = h; } }
        if (b && bd > 1e-4) { const d = Math.sqrt((l.x - b.x) * (l.x - b.x) + (l.z - b.z) * (l.z - b.z)); face.set(key(l.x, l.z), [(l.x - b.x) / d, (l.z - b.z) / d]); }
      }
      S.sigDisc = { m, n, v: new THREE.Vector2(), face, key };
    });
  }
  const D = S.sigDisc, P = D.m.geometry.attributes.position.array, U = D.m.material.uniforms;
  const N = D.m.geometry.attributes.aN.array, g = F[0].parent.position;   // (the fields' positions are in their group's frame)
  for (let k = 0; k < 3; k++) {
    if (F[k].visible) {
      const A = F[k].geometry.attributes.position.array;
      P.set(A, k * n * 3);
      for (let i = 0; i < n; i++) { if (A[i * 3 + 1] < -9000) continue; const f = D.face.get(D.key(A[i * 3] + g.x, A[i * 3 + 2] + g.z)), o = (k * n + i) * 2; N[o] = f ? f[0] : 0; N[o + 1] = f ? f[1] : 0; }
    } else for (let i = 0; i < n; i++) P[(k * n + i) * 3 + 1] = -9999;
  }
  D.m.geometry.attributes.position.needsUpdate = true; D.m.geometry.attributes.aN.needsUpdate = true; D.m.visible = true;
  U.uSize.value = 2 * TUNE.lights.lampR * K.disc / K.edge; U.uH.value = renderer.getDrawingBufferSize(D.v).y; U.uMin.value = K.minPx / K.edge * lerp(K.airMin, 1, S.seat || 0);   // (v266) from the air the disc is its own size, on its head
  U.uPush.value = K.push; U.uFar.value.set(K.far[0], K.far[1]); U.uK.value.set(K.edge, K.halo); U.uCone.value.set(K.cone[0], K.cone[1]); U.uObl.value.set(K.oblique, K.obliqueBy[0], K.obliqueBy[1]); U.uA.value = t;
}
// what is straight under a point, below `yMax`: the top of the highest solid there (solids.js: a roof, a bridge's deck,
// a parked car), or `g` (the ground, street or sea) if there is none. Plain and turned boxes; a ramp or a capsule is not asked.
function lookDuskTop(x, z, g, yMax) {
  let top = g;
  forEachSolid(b => {
    if (b.cap || b.ramp || b.y1 <= top || b.y1 >= yMax || isSolidHidden(b)) return;
    if (b.o3) { if (!solidTestBox3(b.o3, x, b.y1 - 0.25, z, 0.3)) return; }
    else if (x < b.x - b.hw || x > b.x + b.hw || z < b.z - b.hd || z > b.z + b.hd) return;
    top = b.y1;
  }, x, z, 1);
  return top;
}
function lookDuskBlob() {
  const S = lookAtmo, K = TUNE.dusk.blob, m = typeof vehicleModel !== "undefined" ? vehicleModel : null;
  if (!S.blob) {
    vkQuiet(0, () => {
      const mat = new THREE.ShaderMaterial({
        uniforms: { uOp: { value: 0 } },
        vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }",
        fragmentShader: "uniform float uOp; varying vec2 vUv; void main() { float d = length( vUv - 0.5 ) * 2.0; gl_FragColor = vec4( 0.015, 0.01, 0.04, ( 1.0 - smoothstep( 0.5, 1.0, d ) ) * uOp ); }",
        transparent: true, depthWrite: false, fog: false, toneMapped: false, polygonOffsetFactor: K.offset[0], polygonOffsetUnits: K.offset[1] });
      // (v265) the offset, so a slope's own curve never cuts the disc -- and REALLY on: look.js answers false for every
      // material's polygonOffset (an accessor on the prototype); this one material has the property for itself
      Object.defineProperty(mat, "polygonOffset", { value: true, writable: true, enumerable: true, configurable: true });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
      mesh.renderOrder = 50; mesh.frustumCulled = false; mesh.userData.lookDusk = true;   // (after the sea and the streets, which are drawn late and would paint over it)
      scene.add(mesh);
      S.blob = { m: mesh, n: new THREE.Vector3(), z: new THREE.Vector3(0, 0, 1), box: new THREE.Box3(), model: null, key: null, half: 3 };
    });
  }
  const B = S.blob;
  const on = K.on && !S.blobOff && TUNE.dusk.on && !TUNE.dusk.shadows && m && !state.exploding && (state.spaceF || 0) < 0.3 && !(lookDuskDad());
  B.m.visible = !!on;
  if (!on) return;
  const x = m.position.x, z = m.position.z, land = terrainEff(x, z), sea = seaLevelAt(x, z), wet = land < sea;
  let g = wet ? sea : land;
  const road = !wet && typeof stSurfaceAt === "function" ? stSurfaceAt(x, z) : null;   // a city street lies a little over the ground
  if (road !== null && road !== undefined && road > g && road < state.y + 1) g = road;
  // a runway: its asphalt's own top (scene.js: a slab 0.3 m over the airfield's level), or the disc lies IN that face and is cut by it
  if (!wet) for (const a of AIRPORTS) if (Math.abs(x) < TUNE.runwayWidth / 2 && Math.abs(z - a.cz) < TUNE.runwayLength / 2) g = Math.max(g, a.elev + K.runway);
  // a roof, a deck: the shadow lies on the solid straight under him, where the game's own solids know one
  const top = K.solids ? lookDuskTop(x, z, g, state.y + K.under) : g, flat = top > g;
  g = top;
  const h = Math.max(0, state.y - g - K.wheels), e = 3;
  if (wet || flat) B.n.set(0, 1, 0);
  else {
    // the ground's tilt, taken across the disc's own width (a bank bends inside 3 m: a disc laid by its middle alone stood 3.8 m clear of it on one side)
    const q = Math.max(e, B.half * K.span), hW = terrainEff(x - q, z), hE = terrainEff(x + q, z), hN = terrainEff(x, z - q), hS = terrainEff(x, z + q);
    B.n.set(hW - hE, 2 * q, hN - hS).normalize();
    if (g === land) g = Math.max(g, Math.min(state.y, (hW + hE + hN + hS) / 4));
  }
  B.m.position.set(x, g + K.lift, z);
  B.m.quaternion.setFromUnitVectors(B.z, B.n);
  if (B.model !== m || B.key !== state.vehicle) {   // his model's own footprint, measured once per vehicle
    B.model = m; B.key = state.vehicle;
    m.updateMatrixWorld(true);
    const bx = B.box.setFromObject(m);
    B.half = bx.isEmpty() ? K.rMin : Math.max(bx.max.x - bx.min.x, bx.max.z - bx.min.z) / 2;
  }
  const r = Math.max(K.rMin, B.half) * K.scale * (1 + Math.min(h, K.fade) * K.grow);
  B.m.scale.set(r * 2, r * 2, 1);
  // (v265) HIS HEIGHT CUE, NOT A HOLE IN THE RIVER: as dark as it gets to `strong` m over what is under him (the
  // landing's last seconds), then dying away by `len` m a time (e) -- a third at 27 m, a tenth at 46 m, not drawn
  // under `gone`. And it follows the dusk's share of the light (by day the sun's own shadow is his cue).
  const op = K.op * Math.exp(-Math.max(0, h - K.strong) / K.len) * clamp((state.nightF || 0) * 2, 0, 1);
  B.m.material.uniforms.uOp.value = op;
  if (op < K.gone) B.m.visible = false;
}

// 6d. WHAT FALLS INTO DUSK (see the fog chunk above): tagged once, when the world is built.
// (round 52) what else stands on an airfield (the set-pieces' own sheds, toys and parked things: whatever top-level
// thing of the scene has a mesh inside an airfield's box) falls a part of the way too. Never his own vehicle (its
// materials glow at dusk, and a glowing material never asks; lookDuskVehicle takes the fall off whatever he gets into),
// never a lamp, a road or anything unlit. Asked again now and then: a set-piece may be built late.
function lookDuskClutter() {
  const K = TUNE.dusk.fall, S = lookAtmo, v = S.clutterV || (S.clutterV = new THREE.Vector3()), kk = (+K.clutter).toFixed(3);
  const mine = typeof vehicleModel !== "undefined" ? vehicleModel : null;
  const his = new Set();   // his own model's materials: a parked twin may share them
  if (mine) mine.traverse(o => { if (o.material) for (const m of [].concat(o.material)) his.add(m); });
  for (const t of scene.children) {
    if (!t.visible || t === mine || t.userData.lookDusk || t.isLight || t.isPoints) continue;
    t.traverse(o => {
      if (!o.isMesh || o.isInstancedMesh || !o.geometry || o === mine) return;
      let own = false; for (let q = o; q; q = q.parent) if (q === mine) { own = true; break; }
      if (own) return;
      if (o.geometry.boundingSphere) v.copy(o.geometry.boundingSphere.center).applyMatrix4(o.matrixWorld); else o.getWorldPosition(v);
      let inBox = false; for (const a of AIRPORTS) if (lookDuskBuiltAt(a.cz) && Math.abs(v.x) < K.clutterBox[0] && Math.abs(v.z - a.cz) < K.clutterBox[1]) inBox = true;   // (v266: New York's airfield only)
      if (!inBox) return;
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
        if (!m || m.isMeshBasicMaterial || m.isShaderMaterial || !m.fog || !m.color || (m.defines && m.defines.LK_DUSK_FALL)) continue;
        if (his.has(m) || (m.emissive && m.emissive.getHex() !== 0) || m.userData.lookDuskMark) continue;   // (v266: a marker never falls)
        if (typeof scRunwayAsphalt !== "undefined" && m === scRunwayAsphalt) continue;
        m.defines = m.defines || {}; m.defines.LK_DUSK_FALL = kk; m.needsUpdate = true;
      }
    });
  }
}
// 6c. THE GAME'S MARKERS KEEP THEIR COLOUR (v266; the review: "the airport's gold ring and rainbow go near black").
//     The toy yard beside New York's runway is his to fly at: its rings, its rainbow and its paint clouds are lit by the
//     day and the dusk had taken them with the airfield's sheds. Whatever toyWorld holds is a marker: never tagged to
//     fall, and lit by `marker.lift` of its own colour as the dusk comes (a number: no program is compiled for it).
function lookDuskMarkers(lw) {
  const S = lookAtmo;
  if (!S.marks) { S.marks = new Set(); S.markW = -1; S.markAge = 1e9; }
  if (++S.markAge > TUNE.dusk.fall.clutterEvery) {
    S.markAge = 0;
    const held = new Set(); lookDuskCullHeld(typeof toyWorld !== "undefined" ? toyWorld : null, held, 3);
    for (const o of held) if (o.isMesh && o.material) for (const mat of [].concat(o.material)) {
      if (!mat || !mat.emissive || !mat.color || mat.transparent || S.marks.has(mat) || mat.emissive.r + mat.emissive.g + mat.emissive.b > 0.05) continue;
      if (mat.defines && mat.defines.LK_DUSK_FALL) { delete mat.defines.LK_DUSK_FALL; mat.needsUpdate = true; }
      mat.userData.lookDuskMark = true; S.marks.add(mat); S.markW = -1;
    }
  }
  const lift = TUNE.dusk.marker.lift * lw;
  if (Math.abs(lift - S.markW) < 0.004) return;
  S.markW = lift;
  for (const mat of S.marks) mat.emissive.copy(mat.color).multiplyScalar(lift);
}
function lookDuskFall() {
  const K = TUNE.dusk.fall, f = v => (+v).toFixed(3);
  const tag = (m, k) => { if (!m || m.isMeshBasicMaterial || m.isShaderMaterial || !m.fog || (m.defines && m.defines.LK_DUSK_FALL)) return; m.defines = m.defines || {}; m.defines.LK_DUSK_FALL = f(k); m.needsUpdate = true; };
  if (typeof terrainMat !== "undefined") tag(terrainMat, K.ground);
  if (typeof trunkInst !== "undefined") tag(trunkInst.material, K.trees);
  if (typeof canopyInst !== "undefined") tag(canopyInst.material, K.trees);
  if (typeof buildingInst !== "undefined") tag(buildingInst.material, K.houses);
  if (typeof airports !== "undefined") for (const a of airports) {
    const g = a.beacon && a.beacon.parent;
    if (!g || !lookDuskBuiltAt(g.position.z)) continue;   // (v266) New York's airfield only: nothing of the dusk's is drawn or tagged over California's or London's
    // a few lit windows: along the terminal's glass on the runway's side, and the tower's cab (lights only, one Points)
    const W = K.windows, pts = [], sgn = a.m;
    for (let z = -W.half, i = 0; z <= W.half; z += W.every, i++) {
      const h = Math.sin(i * 12.9898 + a.idx * 7.1) * 43758.5453, r = h - Math.floor(h);
      if (r < W.dark) continue;
      pts.push([sgn * W.x, W.y, z, r > 1 - W.coolShare ? W.cool : W.warm, W.size]);
    }
    pts.push([sgn * 150, 45, 260, W.cab, W.cabSize]);
    lookDuskGlows(g, pts);
    g.traverse(o => {
      if (!o.isMesh || a.runwayLights.indexOf(o) >= 0) return;
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
        if (!m || m === (typeof scRunwayAsphalt !== "undefined" ? scRunwayAsphalt : null)) continue;
        if (m.emissive && m.emissive.getHex() !== 0) continue;                      // a lit thing stays lit
        tag(m, K.airfield);
      }
    });
  }
}

// 7. THE BRIDGES. New York's two suspension bridges keep every solid they have (the towers' legs, the portal beam, the
//    deck: landmarks.js suspensionBridge; nothing is registered or moved), and are dressed: the straight red cable
//    beams (never solid) are hidden, and one merged mesh is added to each -- main cables hung in a curve from anchor
//    to tower top to mid-span, suspenders down to the deck, string courses and a stepped cap on each stone leg, a
//    pointed arch under the portal beam, girders under the deck's edges, and the legs carried down to the water as
//    piers. The legs themselves are re-painted stone. EVERY SHAPE ADDED IS SOLID (the parent, 2026-12-15; lookdusksolids.js:
//    the cables and hangers rods, the rest boxes, kind "bridge"). Along each cable a string of lamps, lamps along the
//    deck, and a red beacon on each leg (lookDuskGlows: one Points). Net cost per bridge: two draws added, four removed.
function lookDuskBox(acc, w, h, d, x, y, z, hex, rz) {
  const geo = new THREE.BoxGeometry(w, h, d).toNonIndexed(), m = new THREE.Matrix4(), c = new THREE.Color(hex);
  if (rz) m.makeRotationZ(rz);
  m.setPosition(x, y, z);
  geo.applyMatrix4(m);
  const p = geo.attributes.position.array, n = geo.attributes.normal.array;
  for (let i = 0; i < p.length; i++) { acc.pos.push(p[i]); acc.nor.push(n[i]); }
  for (let i = 0; i < p.length; i += 3) acc.col.push(c.r, c.g, c.b);
  geo.dispose();
}
// (v265) A POST IS NEVER AN INVISIBLE WALL. Every post and mast the dusk stands up is solid (lookdusksolids.js), and its
// iron was dark on dark: one material for all of them, lit a little from itself at dusk and on through the night
// (TUNE.dusk.post: `shaft`, by the lamps' own share of the light -- a uniform, by day nothing), so the shaft is a
// pale line against the street, the field and the water behind it.
function lookDuskPostMat() {
  const S = lookAtmo;
  if (!S.postMat) { S.postMat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: TUNE.dusk.post.shaft }); S.postMat.emissiveIntensity = 0; }
  return S.postMat;
}
// (v265) THE CAR'S CABIN FROM THE SEAT (car.js carBuildCabin: matt, lit by the scene -- at dusk its shell, its wheel and
// its floor were near black round the windscreen). Its materials are the game's shared matt ones, so the cabin gets
// copies of its own (made once, on the quiet stream) and they are lit from themselves: `lift` of their own colour over a
// `floor` no part of it is darker than.
function lookDuskCabin(lw) {
  const S = lookAtmo, K = TUNE.dusk.cabin;
  if (typeof car === "undefined" || !car.cabin) return;
  if (S.cabin !== car.cabin) {
    S.cabin = car.cabin; S.cabinMats = []; S.cabinW = -1;
    vkQuiet(0, () => {
      const made = new Map();
      car.cabin.traverse(o => {
        if (!o.isMesh || !o.material || Array.isArray(o.material) || !o.material.emissive || !o.material.color) return;
        if (o.material.emissive.r + o.material.emissive.g + o.material.emissive.b > 0.05) return;   // lit already (the screen)
        let m = made.get(o.material); if (!m) { m = o.material.clone(); made.set(o.material, m); S.cabinMats.push(m); }
        o.material = m;
      });
    });
  }
  if (Math.abs(S.cabinW - lw) < 0.01) return;
  S.cabinW = lw;
  for (const m of S.cabinMats) { m.emissive.setHex(K.floor); m.emissive.r += m.color.r * K.lift; m.emissive.g += m.color.g * K.lift; m.emissive.b += m.color.b * K.lift; m.emissive.multiplyScalar(lw); m.emissiveIntensity = 1; }
}
function lookDuskMesh(acc, mat) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(acc.pos), 3));
  geo.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(acc.nor), 3));
  geo.setAttribute("color", new THREE.BufferAttribute(new Float32Array(acc.col), 3));
  geo.computeBoundingSphere();
  const m = new THREE.Mesh(geo, mat);
  m.userData.lookDusk = true;
  return m;
}
function lookDuskBridges() {
  const B = TUNE.dusk.bridge;
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true }), stone = new THREE.MeshLambertMaterial({ color: B.stone });
  for (const L of ROUTE_LANDMARKS) {
    const g = L.g, U = g.userData;
    if (!U.bridgeDeckY || !/^bridgeNY/.test(L.name || "")) continue;
    const len = U.bridgeLen, deckY = U.bridgeDeckY, deckW = U.bridgeDeckW;
    const gx = g.position.x, gy = g.position.y, gz = g.position.z;   // (the bridge stands square to the world: its solids are its own shapes, moved)
    let towerH = 0, tz0 = 0, tz1 = deckW;
    for (const o of g.children) {
      const P = o.isMesh && o.geometry && o.geometry.parameters;
      if (!P || P.width === undefined) continue;
      if (P.height === 1.6 && P.depth === 1.6) { o.visible = false; continue; }          // the straight cable beams
      if (P.width === 13 && P.depth === 11) { towerH = Math.max(towerH, P.height); tz0 = Math.min(tz0, o.position.z); tz1 = Math.max(tz1, o.position.z); o.material = stone; }
      else if (P.width === 13) o.material = stone;                                       // the portal beam
    }
    if (!towerH) continue;
    const acc = { pos: [], nor: [], col: [] }, pts = [];
    const top = deckY + towerH, tx = len / 2 - 55, zc = (tz0 + tz1) / 2, gap = tz1 - tz0 - 11;
    for (const sx of [-tx, tx]) {
      for (const sz of [tz0, tz1]) {
        for (const f of B.courses) lookDuskBox(acc, B.course[0], B.course[1], B.course[2], sx, deckY + towerH * f, sz, B.stoneLight);
        lookDuskBox(acc, 15.4, 2.2, 13.4, sx, top + 1.1, sz, B.stoneLight);
        lookDuskBox(acc, 12.0, 2.4, 10.0, sx, top + 3.4, sz, B.stone);
        lookDuskBox(acc, 14.5, deckY + B.pierDown, 12.5, sx, (deckY - B.pierDown) / 2 - 1, sz, B.stone);   // the pier, down into the water
        lookDuskBox(acc, 17.5, 4, 15.5, sx, B.pierFoot, sz, B.stoneLight);
        pts.push([sx, top + 6, sz, B.beacon, B.beaconSize]);
        // SOLID (lookdusksolids.js): the string courses, the stepped cap, the pier down into the water, its footing
        for (const f of B.courses) lkSolBox("course", gx + sx, gy + deckY + towerH * f - B.course[1] / 2, gz + sz, B.course[0] / 2, B.course[2] / 2, gy + deckY + towerH * f + B.course[1] / 2, "bridge");
        lkSolBox("cap", gx + sx, gy + top, gz + sz, 7.7, 6.7, gy + top + 4.6, "bridge");
        lkSolBox("pier", gx + sx, gy - B.pierDown - 1, gz + sz, 7.25, 6.25, gy + deckY, "bridge");
        lkSolBox("pierFoot", gx + sx, gy + B.pierFoot - 2, gz + sz, 8.75, 7.75, gy + B.pierFoot + 2, "bridge");
      }
      // the portal: a beam where the bridge has none, and a pointed arch under it
      if (gap > 3) {
        lookDuskBox(acc, 12.6, 5.6, gap + 2, sx, top - 2.5, zc, B.stone);
        lkSolBox("portal", gx + sx, gy + top - 5.3, gz + zc, 6.3, gap / 2 + 1, gy + top + 0.3, "bridge");
        const n = B.archSteps;
        for (let i = 0; i < n; i++) {
          const u = (i + 0.5) / n * 2 - 1, dep = B.arch[0] + (B.arch[1] - B.arch[0]) * Math.pow(Math.abs(u), B.arch[2]);
          lookDuskBox(acc, 11.6, dep, gap / n + 0.05, sx, top - 5 - dep / 2, zc + u * gap / 2, B.stone);
          lkSolBox("arch", gx + sx, gy + top - 5 - dep, gz + zc + u * gap / 2, 5.8, gap / n / 2 + 0.03, gy + top - 5, "bridge");
        }
      }
    }
    // the cables: anchor -> tower top -> mid-span (a parabola) -> tower top -> anchor, in both cable planes
    const yAt = x => {
      const ax = Math.abs(x);
      if (ax <= tx) return deckY + B.sag + (top - deckY - B.sag) * (ax / tx) * (ax / tx);
      const u = (ax - tx) / (len / 2 - tx); return top + (deckY + 1.5 - top) * (u * (2 - u) * 0.85 + u * 0.15);
    };
    const step = len / B.segs;
    for (const sz of [tz0, tz1]) {
      for (let i = 0; i < B.segs; i++) {
        const x0 = -len / 2 + i * step, x1 = x0 + step, y0 = yAt(x0), y1 = yAt(x1);
        lookDuskBox(acc, Math.hypot(x1 - x0, y1 - y0) + 0.3, B.cable, B.cable, (x0 + x1) / 2, (y0 + y1) / 2, sz, B.cableCol, Math.atan2(y1 - y0, x1 - x0));
        lkSolRod("cable", gx + x0, gy + y0, gz + sz, gx + x1, gy + y1, gz + sz, B.cable / 2 + 0.1, "bridge");
      }
      for (let x = -len / 2 + B.hangEvery; x < len / 2; x += B.hangEvery) {
        if (Math.abs(Math.abs(x) - tx) < 8) continue;
        const y = yAt(x);
        if (y - deckY > 2.5) { lookDuskBox(acc, B.hanger, y - deckY - 1, B.hanger, x, (y + deckY + 1) / 2, sz, B.cableCol); lkSolRod("hanger", gx + x, gy + deckY + 1, gz + sz, gx + x, gy + y, gz + sz, TUNE.dusk.solid.hangerR, "bridge"); }
      }
      for (let x = -len / 2 + B.lampEvery / 2; x < len / 2; x += B.lampEvery) pts.push([x, yAt(x) + 0.9, sz, B.lamp, B.lampSize]);
      // the deck's edge: a girder under it and a rail over it
      lookDuskBox(acc, len, B.girder, 0.8, 0, deckY - 2.25 - B.girder / 2, sz < zc ? -1 : deckW + 1, B.cableCol);
    }
    for (let x = -len / 2 + B.deckLampEvery / 2; x < len / 2; x += B.deckLampEvery) for (const sz of [-0.5, deckW + 0.5]) pts.push([x, deckY + 7, sz, B.deckLamp, B.deckLampSize]);
    // under the deck, between the girders: a truss of crossed braces, a post at every panel
    for (const sz of [-1, deckW + 1]) for (let x = -len / 2; x < len / 2 - 1; x += B.truss[0]) {
      const w = Math.min(B.truss[0], len / 2 - x), d = B.truss[1], ang = Math.atan2(d, w), L2 = Math.hypot(w, d);
      lookDuskBox(acc, 0.4, d, 0.5, x, deckY - 2.25 - d / 2, sz, B.cableCol);
      lookDuskBox(acc, L2, 0.35, 0.4, x + w / 2, deckY - 2.25 - d / 2, sz, B.cableCol, ang);
      lookDuskBox(acc, L2, 0.35, 0.4, x + w / 2, deckY - 2.25 - d / 2, sz, B.cableCol, -ang);
    }
    lookDuskBox(acc, len, 0.5, 0.6, 0, deckY - 2.25 - B.truss[1], -1, B.cableCol); lookDuskBox(acc, len, 0.5, 0.6, 0, deckY - 2.25 - B.truss[1], deckW + 1, B.cableCol);
    for (const sz of [-1, deckW + 1]) lkSolBox("truss", gx, gy + deckY - 2.25 - Math.max(B.girder, B.truss[1]) - 0.3, gz + sz, len / 2, 0.5, gy + deckY - 2.25, "bridge");   // the girder and the truss under each edge of the deck
    g.add(lookDuskMesh(acc, mat));
    lookDuskGlows(g, pts);
    // THE BRIDGE'S TRAFFIC, FROM AFAR (B.cars): head and tail lamps crossing the deck both ways, lights only (one Points,
    // moved by the water clock). They are the far look of a busy bridge and nothing else: they fade out as the camera
    // comes within `hide` m of the deck, so he never drives or flies among lamps with no car under them.
    lookAtmo.bridgeCars.push({ g, len, deckY, deckW, p: new THREE.Vector3() });
  }
  // (one Points for every bridge's cars, in the world's frame: one draw)
  const cp = [];
  for (let i = 0; i < B.cars.n * lookAtmo.bridgeCars.length; i++) cp.push([0, 0, 0, B.cars.head, 0], [0, 0, 0, B.cars.tail, 0]);
  if (cp.length) { lookAtmo.bridgeCarsM = lookDuskGlows(scene, cp); lookAtmo.bridgeCarsM.frustumCulled = false; }
}
function lookDuskBridgeCarsStep(w) {
  const K = TUNE.dusk.bridge.cars, t = typeof waterClock !== "undefined" ? waterClock : 0;
  const M = lookAtmo.bridgeCarsM;
  if (!M) return;
  const P = M.geometry.attributes.position, Z = M.geometry.attributes.gSize;
  let any = false, at = 0;
  for (const C of lookAtmo.bridgeCars) {
    const o = at; at += K.n * 2;
    if (!C.g.visible || w < 0.02) { Z.array.fill(0, o, o + K.n * 2); continue; }
    any = true;
    C.g.updateMatrixWorld();
    const p = C.g.worldToLocal(C.p.copy(camera.position));
    const d = Math.hypot(Math.max(Math.abs(p.x) - C.len / 2, 0), p.y - C.deckY, Math.max(-p.z, 0, p.z - C.deckW));
    const k = clamp((d - K.hide[0]) / (K.hide[1] - K.hide[0]), 0, 1);
    for (let i = 0; i < K.n; i++) {
      const dir = i % 2 ? 1 : -1, h = Math.sin(i * 12.9898) * 43758.5453, u = (h - Math.floor(h)) + dir * t * K.v * (0.85 + 0.3 * ((i * 7) % 5) / 5) / C.len;
      const x = (u - Math.floor(u) - 0.5) * (C.len - 30), z = C.deckW * (dir > 0 ? 0.3 : 0.7);
      C.p.set(x + dir * 2.2, C.deckY + 1.0, z).applyMatrix4(C.g.matrixWorld); P.setXYZ(o + i * 2, C.p.x, C.p.y, C.p.z);
      C.p.set(x - dir * 2.2, C.deckY + 1.0, z).applyMatrix4(C.g.matrixWorld); P.setXYZ(o + i * 2 + 1, C.p.x, C.p.y, C.p.z);
      Z.array[o + i * 2] = K.headSize * k; Z.array[o + i * 2 + 1] = K.tailSize * k;
    }
  }
  M.visible = any;
  P.needsUpdate = true; Z.needsUpdate = true;
}

// 8. NEW YORK'S STREET LAMPS. Along every street of the city (streets.js's own roads; not the bridge's deck, which
//    has its own), a lamp every `every` m on alternate sides, `inset` m outside the carriageway and clear of the
//    crossings by `clear` m (where the signals stand): a thin post and arm (one merged mesh for the city; SOLID,
//    lookdusksolids.js), the lamp's glow at the arm's end and a wide dim pool of its light at its
//    foot (one Points). The streets are the darkest thing at dusk; this is what lights them.
function lookDuskStreetLamps(roads) {
  const K = TUNE.dusk.street, acc = { pos: [], nor: [], col: [] }, pts = [];
  let k = 0;
  for (const r of roads) {
    if (r.railed || r.drape === false || !r.pts || r.pts.length < 2) continue;
    const a = r.pts[0], b = r.pts[r.pts.length - 1], len = Math.hypot(b.x - a.x, b.z - a.z);
    if (len < K.clear * 2 + 4) continue;
    const fx = (b.x - a.x) / len, fz = (b.z - a.z) / len;
    const n = Math.max(1, Math.round((len - K.clear * 2) / K.every));
    for (let i = 0; i < n; i++, k++) {
      const s = K.clear + (len - K.clear * 2) * (n === 1 ? 0.5 : i / (n - 1)), side = k % 2 ? 1 : -1, off = r.halfW + K.inset;
      const x = a.x + fx * s - fz * side * off, z = a.z + fz * s + fx * side * off;
      if (terrainEff(x, z) < seaLevelAt(x, z)) continue;
      const ax = fz * side, az = -fx * side;   // toward the road
      // (v266) never on another street, a ramp or a link (lookDuskOnRoad: its own street's kerb is `inset` behind it),
      // and its arm `h` over the street's own surface where the street stands higher than the post's foot
      if (lookDuskOnRoad(x, z)) { lkSol.removed.streetPostOnRoad = (lkSol.removed.streetPostOnRoad || 0) + 1; continue; }
      const y = Math.max(terrainEff(x, z), terrainMeshY(x + ax * K.arm, z + az * K.arm), terrainMeshY(x + ax * off, z + az * off)) + K.lift;
      lookDuskBox(acc, K.post, K.h, K.post, x, y + K.h / 2, z, K.iron);
      const armX = Math.abs(ax) > 0.5;
      lookDuskBox(acc, armX ? K.arm : K.post, K.post, armX ? K.post : K.arm, x + ax * K.arm / 2, y + K.h, z + az * K.arm / 2, K.iron);
      lookDuskBox(acc, armX ? 0.9 : 0.4, 0.22, armX ? 0.4 : 0.9, x + ax * K.arm, y + K.h - 0.2, z + az * K.arm, K.head);
      lkSolPost("streetPost", x, y, z, K.h, TUNE.dusk.solid.postPad);   // SOLID: the post, and the arm over the road (7 m up: over every roof he drives)
      lkSolRod("streetArm", x, y + K.h, z, x + ax * K.arm, y + K.h, z + az * K.arm, TUNE.dusk.solid.postR, "pillar", TUNE.dusk.solid.postPad);
      pts.push([x + ax * K.arm, y + K.h - 0.45, z + az * K.arm, K.lamp, K.lampSize]);
      pts.push([x + ax * K.arm, y + K.poolY, z + az * K.arm, K.pool, K.poolSize]);
    }
  }
  if (!pts.length) return;
  const posts = lookDuskMesh(acc, lookDuskPostMat()), glow = lookDuskGlows(scene, pts, true);
  scene.add(posts);
  lookAtmo.near.push([posts, posts.geometry.boundingSphere, K.postFar, posts.geometry.boundingSphere.center.y + K.postTop], [glow, glow.geometry.boundingSphere, K.far]);   // (the posts: not from `postTop` m above them either -- a post is under a pixel from there)
}

// 8a. THE LAND ROUND NEW YORK. From the air at dusk open land is not an empty dark field: it is sprinkled with the
//     lamps of lanes and yards. Over the land within `box` (never the airfield, the city, the water, a steep slope, a
//     landmark's ground or anything solid), a grid of `cell` m: hamlets by a slow hash, and inside one the lamps stand
//     in rows (every `lane`th row or column: a lane), each a thin post (one merged mesh; SOLID, like the street
//     lamps) with its glow and the pool at its foot (one Points). No draw from the random stream: a hash of the cell.
function lookDuskLandLamps() {
  const K = TUNE.dusk.land, acc = { pos: [], nor: [], col: [] }, pts = [];
  const hash = (i, j, k) => { const v = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return v - Math.floor(v); };
  const cb = typeof cities !== "undefined" && cities.ny && cities.ny.data ? cities.ny.data.bounds : null;
  for (let i = Math.ceil(K.box[0] / K.cell); i * K.cell <= K.box[2]; i++) for (let j = Math.ceil(K.box[1] / K.cell); j * K.cell <= K.box[3]; j++) {
    const ham = hash(Math.floor(i * K.cell / K.hamlet), Math.floor(j * K.cell / K.hamlet), 1) < K.hamletShare;
    const lane = i % K.lane === 0 || j % K.lane === 0;
    if (hash(i, j, 2) > (ham ? (lane ? K.share[2] : K.share[1]) : K.share[0])) continue;
    const x = (i + (hash(i, j, 3) - 0.5) * 0.5) * K.cell, z = (j + (hash(i, j, 4) - 0.5) * 0.5) * K.cell;
    if (Math.abs(x) < K.airfield[0] && Math.abs(z - AIRPORTS[0].cz) < K.airfield[1]) continue;
    if (cb && x > cb[0] - K.clear && x < cb[2] + K.clear && z > cb[1] - K.clear && z < cb[3] + K.clear) continue;
    const h = terrainEff(x, z);
    if (h < seaLevelAt(x, z) + 0.6 || Math.abs(terrainEff(x + 8, z) - h) > 2.2 || Math.abs(terrainEff(x, z + 8) - h) > 2.2) continue;
    let bad = false;
    for (const L of ROUTE_LANDMARKS) if (L.name !== "skyline" && Math.hypot(L.x - x, L.z - z) < K.landmark) { bad = true; break; }
    if (bad || solidCol(x, z, h - 1, h + 14, K.solid, SOLID.ALL) || lookDuskOnRoad(x, z)) continue;   // (v266) never on a road, a runway or a race's ground
    const c = hash(i, j, 5) < K.whiteShare ? K.white : K.lamp, sz = K.lampSize * (0.75 + 0.5 * hash(i, j, 6));
    lookDuskBox(acc, K.post, K.h, K.post, x, h + K.h / 2, z, K.iron);
    lookDuskBox(acc, 0.7, 0.25, 0.7, x, h + K.h, z, K.iron);
    lkSolPost("landPost", x, h, z, K.h + 0.15);
    pts.push([x, h + K.h - 0.3, z, c, sz], [x, h + 0.9, z, K.pool, K.poolSize]);
  }
  // the airfield's sea wall: a row of lamps along the shore he crosses on the approach (never on his own line)
  const S = K.shore, z0 = AIRPORTS[0].cz + TUNE.runwayLength / 2 + 40;
  for (let x = -S.half; x <= S.half; x += S.every) {
    if (Math.abs(x) < S.clear) continue;
    let z = z0;
    while (z < z0 + 600 && terrainEff(x, z) > seaLevelAt(x, z) + 0.5) z += 4;
    if (z <= z0 + 8 || z >= z0 + 600) continue;
    const lz = z - S.inland, h = terrainEff(x, lz);
    if (solidCol(x, lz, h - 1, h + 14, K.solid, SOLID.ALL) || lookDuskOnRoad(x, lz)) continue;
    lookDuskBox(acc, K.post, K.h, K.post, x, h + K.h / 2, lz, K.iron);
    lookDuskBox(acc, 0.7, 0.25, 0.7, x, h + K.h, lz, K.iron);
    lkSolPost("shorePost", x, h, lz, K.h + 0.15);
    pts.push([x, h + K.h - 0.3, lz, S.lamp, S.lampSize], [x, h + 0.9, lz, K.pool, K.poolSize]);
  }
  // the river's embankments: a lamp along the water's edge wherever land meets the harbour inside `quay.box` -- both
  // banks under the bridge are drawn in light
  const Q = K.quay, land = (x, z) => terrainEff(x, z) > seaLevelAt(x, z) + 0.4;
  for (let i = Math.ceil(Q.box[0] / Q.cell); i * Q.cell <= Q.box[2]; i++) for (let j = Math.ceil(Q.box[1] / Q.cell); j * Q.cell <= Q.box[3]; j++) {
    if ((i * 7 + j * 3) % Q.every) continue;
    const x = i * Q.cell, z = j * Q.cell;
    if (!land(x, z) || (land(x + Q.reach, z) && land(x - Q.reach, z) && land(x, z + Q.reach) && land(x, z - Q.reach))) continue;
    if (cb && x > cb[0] - 20 && x < cb[2] + 20 && z > cb[1] - 20 && z < cb[3] + 20) continue;
    const h = terrainEff(x, z);
    if (h > seaLevelAt(x, z) + Q.maxUp || solidCol(x, z, h - 1, h + 14, 6, SOLID.ALL) || lookDuskOnRoad(x, z)) continue;
    lookDuskBox(acc, K.post, K.h, K.post, x, h + K.h / 2, z, K.iron);
    lookDuskBox(acc, 0.7, 0.25, 0.7, x, h + K.h, z, K.iron);
    lkSolPost("quayPost", x, h, z, K.h + 0.15);
    pts.push([x, h + K.h - 0.3, z, Q.lamp, Q.lampSize], [x, h + 0.9, z, K.pool, K.poolSize * 0.7]);
  }
  if (!pts.length) return;
  const posts = lookDuskMesh(acc, lookDuskPostMat());
  scene.add(posts);
  lookDuskGlows(scene, pts);
  lookAtmo.near.push([posts, posts.geometry.boundingSphere, 1e6, posts.geometry.boundingSphere.center.y + TUNE.dusk.street.postTop]);
}

// 8b. NEW YORK'S ROOFS. One Points for the city (drawn from within `far` of it), from citydata.js's own buildings:
//     a red beacon on every building of `beaconFrom` m or more (and on each setback of the tallest); on the lower
//     roofs a bulkhead lamp by the roof door (`lampShare` of them: it is what shows the water tower and the vents
//     beside it), and on a few (`gardenShare`) a string of small lamps round the parapet: a roof garden at dusk.
//     Which roof gets what is a hash of its index (no draw from the random stream). A building that is knocked down
//     (city.js `hidden`) takes its lamps with it: asked every `every` frames.
function lookDuskRoofs(c) {
  const K = TUNE.dusk.roofs, D = c.data, pts = [], own = [];
  const hash = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
  D.buildings.forEach((b, i) => {
    const T = D.types[b[0]], tiers = T.tiers, top = tiers[tiers.length - 1], y0 = c.base[i], from = pts.length;
    const cs = Math.cos(b[3] * Math.PI / 2), sn = Math.sin(b[3] * Math.PI / 2);
    const put = (lx, ly, lz, col, size) => pts.push([b[1] + lx * cs + lz * sn, y0 + ly, b[2] - lx * sn + lz * cs, col, size]);
    if (T.height >= K.beaconFrom) {
      put(top[0], T.height + 1.5, top[1], K.beacon, K.beaconSize);
      if (T.height >= K.beaconFrom * 1.6) for (let t = 0; t < tiers.length - 1; t++) for (const sx of [-1, 1]) put(tiers[t][0] + sx * (tiers[t][2] - 1), tiers[t][5] + 1, tiers[t][1] + sx * (tiers[t][3] - 1), K.beacon, K.beaconSize * 0.6);
    } else {
      const hw = top[2], hd = top[3], y = top[5];
      if (hash(i, 1) < K.gardenShare) {
        const n = Math.max(6, Math.round((hw + hd) * 4 / K.gardenEvery));
        for (let k = 0; k < n; k++) {
          const u = k / n * 4, e = Math.floor(u), f = u - e, ix = hw - 1.2, iz = hd - 1.2;
          const lx = e === 0 ? -ix + f * 2 * ix : e === 1 ? ix : e === 2 ? ix - f * 2 * ix : -ix;
          const lz = e === 0 ? -iz : e === 1 ? -iz + f * 2 * iz : e === 2 ? iz : iz - f * 2 * iz;
          put(top[0] + lx, y + 2.4, top[1] + lz, K.garden, K.gardenSize);
        }
      } else if (hash(i, 2) < K.lampShare) put(top[0] + (hash(i, 3) - 0.5) * hw, y + 2.6, top[1] + (hash(i, 4) - 0.5) * hd, K.lamp, K.lampSize);
    }
    // the street front (+z of the building's own frame, look_city.py): the light of its shop windows or lobby lies on
    // the pavement in pools, and a lamp burns over a door
    const t0 = tiers[0], nShop = Math.max(1, Math.round(t0[2] * 2 / K.shopEvery));
    for (let k = 0; k < nShop; k++) put(t0[0] + ((k + 0.5) / nShop * 2 - 1) * t0[2], K.shopY, t0[1] + t0[3] + K.shopOut, hash(i, 7 + k) < K.shopCool ? K.shopCoolCol : K.shop, K.shopSize * (0.7 + 0.6 * hash(i, 5 + k)));
    put(t0[0] + (hash(i, 6) - 0.5) * t0[2] * 1.2, K.doorY, t0[1] + t0[3] + 0.35, K.door, K.doorSize);
    for (let k = from; k < pts.length; k++) if (pts[k][3] === K.shop || pts[k][3] === K.shopCoolCol || pts[k][3] === K.door) pts[k][1] = terrainEff(pts[k][0], pts[k][2]) + (pts[k][3] === K.door ? K.doorY : K.shopY);   // on the pavement as it lies, not the building's sunk foot
    own.push(from, pts.length);
  });
  if (!pts.length) return;
  const m = lookDuskGlows(scene, pts);
  lookAtmo.near.push([m, m.geometry.boundingSphere, K.far]);
  lookAtmo.roofs = { c, m, own, size0: m.geometry.attributes.gSize.array.slice(), sig: "" };
}
// 8d. NEW YORK'S ROOF AND WALL FURNITURE, SEEN FROM AFAR (TUNE.dusk.furn). The city's own model has a water tower, a
//     fire escape, a garden only on some types and (the walls' share) only within 120 m: from the plane the blocks were
//     plain boxes. So, for the whole city, ONE merged mesh (one draw; drawn, air, like the model's own roof clutter):
//     - a wooden water tower on iron legs on `tankShare` of the roofs up to `tankMax` m (beside the roof's lamp);
//     - a roof garden on the roofs that have the lamp strings: a pergola, planters, shrubs;
//     - an iron fire escape down the street front of `escapeShare` of the walk-ups and tenements: a landing and a rail
//       at every floor, a stair between;
//     - a cornice: a pale ledge round the top of every roof up to `tankMax`.
//     It is not lit by the scene (a basic material): each face is painted once with the dusk's own light -- warm toward
//     the afterglow, slate away from it, lighter where it faces the sky -- so it reads against a wall in shade.
//     Which roof gets what is a hash of its index. A building knocked down takes its furniture with it (lookDuskRoofsStep).
function lookDuskCyl(acc, r0, r1, h, seg, x, y, z, hex) {
  const geo = new THREE.CylinderGeometry(r1, r0, h, seg, 1, false).toNonIndexed(), c = new THREE.Color(hex);
  geo.translate(x, y + h / 2, z);
  const p = geo.attributes.position.array, n = geo.attributes.normal.array;
  for (let i = 0; i < p.length; i++) { acc.pos.push(p[i]); acc.nor.push(n[i]); }
  for (let i = 0; i < p.length; i += 3) acc.col.push(c.r, c.g, c.b);
  geo.dispose();
}
function lookDuskFurniture(c) {
  const K = TUNE.dusk.furn, R = TUNE.dusk.roofs, D = c.data, all = { pos: [], nor: [], col: [] }, own = [];
  const hash = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
  const sl = Math.hypot(sunDir.x, sunDir.z) || 1, sx = sunDir.x / sl, sz = sunDir.z / sl;
  const warm = new THREE.Color(K.warm), cool = new THREE.Color(K.cool), up = new THREE.Color(K.up);
  D.buildings.forEach((b, i) => {
    const T = D.types[b[0]], tiers = T.tiers, top = tiers[tiers.length - 1], t0 = tiers[0], y0 = c.base[i], from = all.pos.length / 3;
    const acc = { pos: [], nor: [], col: [] };
    const hw = top[2], hd = top[3], ry = top[5];
    let prox = null; const proxy = () => prox || (prox = lkSolRoofProxy(c, i));   // SOLID: what stands on this roof falls with its building
    if (T.height <= K.tankMax) {
      // the cornice: a pale ledge standing out round the roof's edge
      lookDuskBox(acc, hw * 2 + K.cornice[0] * 2, K.cornice[1], hd * 2 + K.cornice[0] * 2, top[0], ry - K.cornice[1] / 2 - 0.2, top[1], K.stone);
      if (hash(i, 1) < R.gardenShare) {
        // a roof garden: a pergola, planters along the parapet, shrubs in them
        const px = top[0] + (hash(i, 21) - 0.5) * Math.max(0, hw - 3.5), pz = top[1] + (hash(i, 22) - 0.5) * Math.max(0, hd - 3.5);
        for (const [dx, dz] of [[-2, -1.5], [2, -1.5], [-2, 1.5], [2, 1.5]]) lookDuskBox(acc, 0.2, 2.6, 0.2, px + dx, ry + 1.3, pz + dz, K.wood);
        for (let k = -2; k <= 2; k++) lookDuskBox(acc, 0.14, 0.14, 3.8, px + k, ry + 2.7, pz, K.wood);
        for (const dz of [-1.5, 1.5]) lookDuskBox(acc, 4.6, 0.18, 0.18, px, ry + 2.6, pz + dz, K.wood);
        lkSolRoofBox("pergola", b, y0, px, ry, pz, 2.4, 2.0, ry + 2.85, proxy());
        const row = { "-1": [1e9, -1e9, 0], "1": [1e9, -1e9, 0] };   // the planters along each parapet: one box a side
        const n = Math.max(2, Math.floor(hw * 2 / 3.2));
        for (let k = 0; k < n; k++) for (const e of [-1, 1]) {
          if (hash(i, 30 + k * 2 + e) < 0.3) continue;
          const gx = top[0] - hw + 1.6 + k * (hw * 2 - 3.2) / Math.max(1, n - 1), gz = top[1] + e * (hd - 1.1);
          lookDuskBox(acc, 2.2, 0.7, 0.9, gx, ry + 0.35, gz, K.planter);
          lookDuskBox(acc, 1.8, 1.1 + hash(i, 50 + k) * 0.9, 0.8, gx, ry + 1.2, gz, hash(i, 60 + k) < 0.5 ? K.leafA : K.leafB);
          const rw = row[e]; rw[0] = Math.min(rw[0], gx - 1.1); rw[1] = Math.max(rw[1], gx + 1.1); rw[2] = Math.max(rw[2], 1.2 + (1.1 + hash(i, 50 + k) * 0.9) / 2);
        }
        for (const e of [-1, 1]) { const rw = row[e]; if (rw[1] > rw[0]) lkSolRoofBox("planter", b, y0, (rw[0] + rw[1]) / 2, ry, top[1] + e * (hd - 1.1), (rw[1] - rw[0]) / 2, 0.5, ry + rw[2], proxy()); }
      } else if (hash(i, 11) < K.tankShare) {
        // the water tower: four iron legs and a deck, a wooden tank with two iron hoops, a pointed cap
        const s = K.tank * (0.85 + 0.35 * hash(i, 12)), r = 2.1 * s, lh = 3.2 * s, th = 3.6 * s;
        const tx = clamp(top[0] + (hash(i, 3) - 0.5) * hw + 3.2, top[0] - hw + r + 0.8, top[0] + hw - r - 0.8), tz = clamp(top[1] + (hash(i, 4) - 0.5) * hd, top[1] - hd + r + 0.8, top[1] + hd - r - 0.8);
        if (hw > r + 1 && hd > r + 1) {
          for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) lookDuskBox(acc, 0.26, lh, 0.26, tx + dx * r * 0.62, ry + lh / 2, tz + dz * r * 0.62, K.iron);
          lookDuskBox(acc, r * 1.7, 0.26, r * 1.7, tx, ry + lh, tz, K.iron);
          lookDuskCyl(acc, r, r, th * 0.44, 8, tx, ry + lh + 0.13, tz, K.wood);
          lookDuskCyl(acc, r * 1.03, r * 1.03, th * 0.07, 8, tx, ry + lh + 0.13 + th * 0.44, tz, K.iron);
          lookDuskCyl(acc, r, r, th * 0.42, 8, tx, ry + lh + 0.13 + th * 0.51, tz, K.woodLight);
          lookDuskCyl(acc, r * 1.03, r * 1.03, th * 0.07, 8, tx, ry + lh + 0.13 + th * 0.93, tz, K.iron);
          lookDuskCyl(acc, r * 1.14, 0.02, 1.5 * s, 8, tx, ry + lh + 0.13 + th, tz, K.cap);
          lkSolRoofBox("tank", b, y0, tx, ry, tz, r * 1.14, r * 1.14, ry + lh + 0.13 + th + 1.5 * s, proxy());
        }
      }
    }
    if (/^(walkup|tenement)/.test(T.name) && hash(i, 13) < K.escapeShare && t0[2] > 2.4) {
      const floors = Math.round(T.height / 3.5), w = 2.7, x0 = t0[0] - t0[2] + 0.5 + hash(i, 14) * Math.max(0, t0[2] * 2 - w - 1), zf = t0[1] + t0[3], o = K.escapeOut;
      for (let k = 1; k < floors; k++) {
        const y = 3.5 * k + 0.75;
        lookDuskBox(acc, w, 0.12, o, x0 + w / 2, y, zf + o / 2, K.escape);
        lookDuskBox(acc, w, 0.09, 0.07, x0 + w / 2, y + 0.95, zf + o, K.escape);
        if (k < floors - 1) lookDuskBox(acc, Math.hypot(w - 0.8, 3.5), 0.13, o * 0.45, x0 + w / 2, y + 1.75, zf + o * 0.5, K.escape, (k % 2 ? 1 : -1) * Math.atan2(3.5, w - 0.8));
      }
      // (the drop ladder is NOT DRAWN any more: a 9 cm rail down to head height on a pavement could not be made solid
      // without a bang beside a kerb.) SOLID to aircraft: the lowest landing is 4.2 m up, over anything on wheels.
      if (floors > 1) lkSolRoofBox("escape", b, y0, x0 + w / 2, 3.5 + 0.75 - 0.1, zf + o / 2, w / 2, o / 2, 3.5 * (floors - 1) + 0.75 + 1.0, proxy(), SOLID.AIR);
      lkSol.removed.ladders = (lkSol.removed.ladders || 0) + 1;
    }
    // into the world: the building's quarter turn, its place, the dusk's light painted on each face
    const cs = Math.cos(b[3] * Math.PI / 2), sn = Math.sin(b[3] * Math.PI / 2);
    for (let v = 0; v < acc.pos.length; v += 3) {
      const lx = acc.pos[v], lz = acc.pos[v + 2], nx = acc.nor[v], ny = acc.nor[v + 1], nz = acc.nor[v + 2];
      const wnx = nx * cs + nz * sn, wnz = -nx * sn + nz * cs;
      all.pos.push(b[1] + lx * cs + lz * sn, y0 + acc.pos[v + 1], b[2] - lx * sn + lz * cs);
      all.nor.push(wnx, ny, wnz);
      const toSun = wnx * sx + wnz * sz, kw = Math.max(0, toSun), kc = Math.max(0, -toSun), ku = Math.max(0, ny);
      const lr = K.amb + warm.r * kw + cool.r * kc + up.r * ku, lg = K.amb + warm.g * kw + cool.g * kc + up.g * ku, lb = K.amb + warm.b * kw + cool.b * kc + up.b * ku;
      all.col.push(acc.col[v] * lr, acc.col[v + 1] * lg, acc.col[v + 2] * lb);
    }
    own.push(from, all.pos.length / 3);
  });
  if (!all.pos.length) return;
  const m = lookDuskMesh(all, new THREE.MeshBasicMaterial({ vertexColors: true }));
  scene.add(m);
  lookAtmo.near.push([m, m.geometry.boundingSphere, K.far]);
  lookAtmo.furn = { m, own, pos0: m.geometry.attributes.position.array.slice() };
}

function lookDuskRoofsStep() {
  const R = lookAtmo.roofs;
  if (!R || lookAtmo.frame % TUNE.dusk.roofs.every) return;
  let sig = "";
  for (let i = 0; i < R.c.hidden.length; i++) if (R.c.hidden[i]) sig += i + ",";
  if (sig === R.sig) return;
  R.sig = sig;
  const A = R.m.geometry.attributes.gSize;
  A.array.set(R.size0);
  for (let i = 0; i < R.c.hidden.length; i++) if (R.c.hidden[i]) for (let k = R.own[i * 2]; k < R.own[i * 2 + 1]; k++) A.array[k] = 0;
  A.needsUpdate = true;
  const F = lookAtmo.furn;
  if (F) {
    const P = F.m.geometry.attributes.position;
    P.array.set(F.pos0);
    for (let i = 0; i < R.c.hidden.length; i++) if (R.c.hidden[i]) P.array.fill(0, F.own[i * 2] * 3, F.own[i * 2 + 1] * 3);
    P.needsUpdate = true;
  }
}

// 8c. THE STREETS' TRAFFIC (streets.js stTraffic.list: the cars, taxis, buses and vans that drive the city he is in).
//     One Points, moved every frame: for each one alive its headlamps' glow at the nose, the pool they throw on the
//     road ahead, and a red glow at the tail. Nothing of the traffic itself is touched: where each is, is only read.
function lookDuskTrafficStep(w) {
  if (typeof stTraffic === "undefined" || !stTraffic.list.length) return;
  const K = TUNE.dusk.traffic, S = lookAtmo, L = stTraffic.list;
  if (!S.traffic) {
    const pts = [];
    // (round 57) a car's lamps come in pairs: two headlamps, two tail lamps `half` m either side of its middle -- a pair
    // low on the road is a car and nothing else (a signal is one lamp, high up)
    for (let i = 0; i < L.length; i++) pts.push([0, 0, 0, K.head, 0], [0, 0, 0, K.head, 0], [0, 0, 0, K.pool, 0], [0, 0, 0, K.tail, 0], [0, 0, 0, K.tail, 0]);
    vkQuiet(0, () => { S.traffic = lookDuskGlows(scene, pts, true); });
    S.traffic.frustumCulled = false;
  }
  const m = S.traffic, P = m.geometry.attributes.position, Z = m.geometry.attributes.gSize;
  let any = false;
  for (let i = 0; i < L.length; i++) {
    const v = L[i], on = v.alive && w > 0.02, k = i * 5;
    Z.array[k] = Z.array[k + 1] = on ? K.headSize : 0; Z.array[k + 2] = on ? K.poolSize : 0; Z.array[k + 3] = Z.array[k + 4] = on ? K.tailSize : 0;
    if (!on) continue;
    any = true;
    const hl = ST_TYPES[v.type].hl, y = v.wy + K.y;
    const sx = v.hz * K.half, sz = -v.hx * K.half;
    P.setXYZ(k, v.wx + v.hx * hl + sx, y, v.wz + v.hz * hl + sz);
    P.setXYZ(k + 1, v.wx + v.hx * hl - sx, y, v.wz + v.hz * hl - sz);
    P.setXYZ(k + 2, v.wx + v.hx * (hl + K.throw), v.wy + 0.5, v.wz + v.hz * (hl + K.throw));
    P.setXYZ(k + 3, v.wx - v.hx * hl + sx, y, v.wz - v.hz * hl + sz);
    P.setXYZ(k + 4, v.wx - v.hx * hl - sx, y, v.wz - v.hz * hl - sz);
  }
  m.visible = any;
  P.needsUpdate = true; Z.needsUpdate = true;
}

// 9. TWO BOATS ON NEW YORK'S HARBOUR, AND THEIR WAKES. A small ferry and a tug (original, built of boxes: one merged
//    mesh each), each on its own slow loop over water (every point of the loop is asked `terrainEff < seaLevelAt`
//    when it is built; a boat whose loop touches land is not built), moved by the game's water clock (waterClock:
//    the frame's dt, never the wall clock). Cabin windows, a masthead lamp, red and green side lamps: one Points for
//    both. THEY ARE DRAWN, NOT SOLID (nothing registered with solids.js): the parent's to decide.
//    The wake is the sea's own (lookmat.js's shader, under the param): behind each boat a widening V where the
//    surface is broken and mirrors the dark zenith instead of the afterglow -- dark wakes on a bright river.
function lookDuskWakeGLSL() {
  const K = TUNE.dusk.boats.wake, f = v => (+v).toFixed(4);
  return {
    pars: `uniform vec4 lkBoat[2];
      float lkWakeAt( vec4 b, vec2 p ) {
        vec2 rel = p - b.xy;
        float along = -dot( rel, b.zw ), lat = abs( dot( rel, vec2( -b.w, b.z ) ) );
        float w = ${f(K.width)} + max( along, 0.0 ) * ${f(K.spread)};
        float fade = smoothstep( ${f(K.from)}, ${f(K.from + 8)}, along ) * ( 1.0 - smoothstep( ${f(K.len * 0.3)}, ${f(K.len)}, along ) );
        float wob = sin( along * ${f(K.wob[0])} + b.x * 0.37 ) * w * ${f(K.wob[1])};   // (v265) a smooth wander of its own: the sea's noise is blocky at this size, and the wake's edge was stairs
        float arms = smoothstep( w * 0.55, w * 0.78, lat + wob ) * ( 1.0 - smoothstep( w * 0.86, w * 1.08, lat + wob ) );
        float core = 1.0 - smoothstep( 0.0, w * 0.42, lat + wob );
        return fade * clamp( arms + core * ${f(K.core)}, 0.0, 1.0 );
      }`,
    main: `{
        float lkW = max( lkWakeAt( lkBoat[0], p ), lkWakeAt( lkBoat[1], p ) ) * lkAtmo.z;
        col = mix( col, ${(() => { const c = new THREE.Color(K.col); return `vec3( ${f(c.r)}, ${f(c.g)}, ${f(c.b)} )`; })()}, lkW * ${f(K.light)} );   // (v266) lighter than the water: broken water, not a dark snake
      }`,
  };
}
function lookDuskBoats() {
  const B = TUNE.dusk.boats, S = lookAtmo, mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  let nl = 0;
  B.list.forEach((d, bi) => {
    for (let i = 0; i < 24; i++) {
      const a = i / 24 * Math.PI * 2, x = d.c[0] + Math.cos(a) * (d.r[0] + 8), z = d.c[1] + Math.sin(a) * (d.r[1] + 8);
      if (!(terrainEff(x, z) < seaLevelAt(x, z) - B.draft)) return;
    }
    const acc = { pos: [], nor: [], col: [] }, lamps = [], P = B.paint;
    const box = (w, h, dd, x, y, z, c) => lookDuskBox(acc, w, h, dd, x, y, z, c);
    if (d.kind === 0) {   // the ferry: 30 m, two decks of lit windows
      box(9, 2.6, 30, 0, 0.6, 0, P.hull); box(6, 2.6, 5, 0, 0.6, -16.5, P.hull); box(3.2, 2.6, 3, 0, 0.6, -19.5, P.hull);
      box(9.3, 0.35, 30.3, 0, 1.95, 0, P.trim);
      box(7.6, 2.8, 22, 0, 3.3, 0.5, P.house); box(8.2, 0.3, 23, 0, 4.85, 0.5, P.trim);
      box(6, 2.4, 13, 0, 6.1, -0.5, P.house); box(6.6, 0.25, 14, 0, 7.4, -0.5, P.trim);
      box(3.6, 2.2, 3.2, 0, 8.5, -5, P.house); box(1.8, 3.6, 2.2, 0, 9.0, 3.5, P.funnel); box(1.9, 0.7, 2.3, 0, 10.6, 3.5, P.hull);
      box(0.18, 3.2, 0.18, 0, 11.0, -5, P.hull);
      for (const sx of [-1, 1]) {
        for (let z = -9; z <= 10; z += 2.7) lamps.push([sx * 3.9, 3.5, z, P.window, 1.7]);
        for (let z = -5.5; z <= 4.5; z += 2.5) lamps.push([sx * 3.1, 6.2, z, P.window, 1.5]);
      }
      lamps.push([0, 12.8, -5, P.mast, 2.6], [-4.6, 4.9, -10, P.port, 2.2], [4.6, 4.9, -10, P.starboard, 2.2], [0, 3.2, 15.4, P.mast, 1.8], [0, 8.6, -6.8, P.window, 1.6]);
    } else {              // the tug: 14 m, a wheelhouse, a funnel, a work lamp over the after deck
      box(5, 2.2, 14, 0, 0.5, 0, P.tug); box(3.2, 2.2, 3, 0, 0.5, -8.2, P.tug); box(5.3, 0.35, 14.3, 0, 1.7, 0, P.trim);
      box(3.2, 2.8, 4, 0, 3.1, -2, P.house); box(3.6, 0.25, 4.4, 0, 4.6, -2, P.trim);
      box(1.1, 2.8, 1.1, 0, 5.6, 1.4, P.hull); box(0.2, 4.2, 0.2, 0, 6.8, -2, P.hull); box(1.6, 0.9, 1.2, 0, 1.9, 5.2, P.hull);
      for (const sx of [-1, 1]) lamps.push([sx * 1.7, 3.5, -2.8, P.window, 1.5], [sx * 1.7, 3.5, -1.0, P.window, 1.5]);
      lamps.push([0, 3.5, -4.1, P.window, 1.5], [0, 9.1, -2, P.mast, 2.4], [-2.7, 2.6, -5, P.port, 2.0], [2.7, 2.6, -5, P.starboard, 2.0], [0, 4.2, 3.6, P.work, 3.4]);
    }
    const mesh = lookDuskMesh(acc, mat);
    mesh.scale.setScalar(d.scale || 1);
    scene.add(mesh);
    S.boats.push({ mesh, d, lamps, at: nl, bi });
    nl += lamps.length;
  });
  if (!S.boats.length) return;
  lkSolBoats(S.boats);   // SOLID (lookdusksolids.js): each boat's boxes, moved with her in the sim
  const pts = [];
  for (const b of S.boats) for (const l of b.lamps) pts.push([0, 0, 0, l[3], l[4] * (b.d.scale || 1)]);
  S.boatGlow = lookDuskGlows(scene, pts);
  S.boatGlow.frustumCulled = false;
}
function lookDuskBoatsStep(w) {
  const S = lookAtmo, B = TUNE.dusk.boats;
  if (!S.boats.length) return;
  const t = typeof waterClock !== "undefined" ? waterClock : 0, P = S.boatGlow.geometry.attributes.position;
  let near = false;
  for (const b of S.boats) {
    const d = b.d, Q = lookDuskBoatAt(d, b.bi, t, S.boatAt || (S.boatAt = {})), x = Q.x, z = Q.z, fx = Q.fx, fz = Q.fz, h = Q.h, y = Q.y, sc = d.scale || 1;   // (one place for where she is: her solids ask it too)
    const on = Math.hypot(camera.position.x - x, camera.position.z - z) < B.far;
    b.mesh.visible = on; near = near || on;
    b.mesh.position.set(x, y, z); b.mesh.rotation.y = h;
    lookAtmo.boatU.value[b.bi].set(x, z, fx, fz);
    const ch = Math.cos(h), sh = Math.sin(h);
    b.lamps.forEach((l, i) => P.setXYZ(b.at + i, x + (l[0] * ch + l[2] * sh) * sc, y + l[1] * sc, z + (-l[0] * sh + l[2] * ch) * sc));
  }
  P.needsUpdate = true;
  S.boatGlow.visible = near && w > 0.02;
}

// 10. THE BLOOM (TUNE.dusk.bloom; the parent, 2026-12-14: post-processing is allowed for the look). At dusk the frame
//     is drawn into a multisampled target instead of the screen; what is brighter than `threshold` (lit windows,
//     lamps, the hot band, the rings) is taken at a quarter of the size, blurred twice each way, and added back as
//     the frame is copied to the screen: five small draws. WebGL2 only (the multisampled target); on anything else,
//     with the switch off, or away from the dusk, the frame goes straight to the screen as before.
//     NOBODY HAS RUN THIS ON THE IPAD: `on: false` is the look without it.
function lookDuskBloomTarget() {
  const K = TUNE.dusk.bloom, S = lookAtmo;
  if (!K.on || S.w < 0.05 || !renderer.capabilities.isWebGL2 || S.bloomBad) return null;
  const sz = renderer.getDrawingBufferSize(S.bloomSize || (S.bloomSize = new THREE.Vector2()));
  const w = Math.max(4, sz.x | 0), h = Math.max(4, sz.y | 0), q = K.down;
  if (!S.bloom) {
    try {
      vkQuiet(0, () => {
        const rt = new THREE.WebGLMultisampleRenderTarget(w, h, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat });
        rt.samples = K.samples; rt.texture.encoding = renderer.outputEncoding; rt.texture.generateMipmaps = false;
        const small = () => { const t = new THREE.WebGLRenderTarget(Math.max(2, (w / q) | 0), Math.max(2, (h / q) | 0), { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, depthBuffer: false }); t.texture.generateMipmaps = false; return t; };
        const vs = "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }";
        const mk = (uniforms, fs) => new THREE.ShaderMaterial({ uniforms, vertexShader: vs, fragmentShader: fs, depthTest: false, depthWrite: false, fog: false, toneMapped: false });
        const bright = mk({ t: { value: null }, px: { value: new THREE.Vector2() }, thr: { value: new THREE.Vector2() } }, `
          uniform sampler2D t; uniform vec2 px; uniform vec2 thr; varying vec2 vUv;
          void main() {
            vec3 c = ( texture2D( t, vUv + px * vec2( -1.0, -1.0 ) ).rgb + texture2D( t, vUv + px * vec2( 1.0, -1.0 ) ).rgb
                     + texture2D( t, vUv + px * vec2( -1.0, 1.0 ) ).rgb + texture2D( t, vUv + px * vec2( 1.0, 1.0 ) ).rgb ) * 0.25;
            float l = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) );
            gl_FragColor = vec4( c * smoothstep( thr.x, thr.y, l ), 1.0 );
          }`);
        const blur = mk({ t: { value: null }, dir: { value: new THREE.Vector2() } }, `
          uniform sampler2D t; uniform vec2 dir; varying vec2 vUv;
          void main() {
            vec3 c = texture2D( t, vUv ).rgb * 0.227;
            c += ( texture2D( t, vUv + dir * 1.385 ).rgb + texture2D( t, vUv - dir * 1.385 ).rgb ) * 0.316;
            c += ( texture2D( t, vUv + dir * 3.231 ).rgb + texture2D( t, vUv - dir * 3.231 ).rgb ) * 0.0703;
            gl_FragColor = vec4( c, 1.0 );
          }`);
        const mix = mk({ t: { value: null }, b: { value: null }, k: { value: 1 } }, `
          uniform sampler2D t; uniform sampler2D b; uniform float k; varying vec2 vUv;
          void main() { gl_FragColor = vec4( texture2D( t, vUv ).rgb + texture2D( b, vUv ).rgb * k, 1.0 ); }`);
        const sc = new THREE.Scene(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bright);
        quad.frustumCulled = false; sc.add(quad);
        S.bloom = { rt, a: small(), b: small(), bright, blur, mix, sc, quad, cam: new THREE.Camera(), w, h };
      });
    } catch (e) { S.bloomBad = true; return null; }
  }
  const B = S.bloom;
  if (B.w !== w || B.h !== h) { B.w = w; B.h = h; B.rt.setSize(w, h); B.a.setSize(Math.max(2, (w / q) | 0), Math.max(2, (h / q) | 0)); B.b.setSize(Math.max(2, (w / q) | 0), Math.max(2, (h / q) | 0)); }
  return B.rt;
}
function lookDuskBloomDraw(rt) {
  const K = TUNE.dusk.bloom, B = lookAtmo.bloom, R = renderer, sw = B.a.width, sh = B.a.height;
  const pass = (mat, target) => { B.quad.material = mat; R.setRenderTarget(target); R.render(B.sc, B.cam); };
  B.bright.uniforms.t.value = rt.texture; B.bright.uniforms.px.value.set(1 / B.w, 1 / B.h); B.bright.uniforms.thr.value.set(K.threshold[0], K.threshold[1]);
  pass(B.bright, B.a);
  for (const r of K.radius) {
    B.blur.uniforms.t.value = B.a.texture; B.blur.uniforms.dir.value.set(r / sw, 0); pass(B.blur, B.b);
    B.blur.uniforms.t.value = B.b.texture; B.blur.uniforms.dir.value.set(0, r / sh); pass(B.blur, B.a);
  }
  B.mix.uniforms.t.value = rt.texture; B.mix.uniforms.b.value = B.a.texture; B.mix.uniforms.k.value = K.strength * lookAtmo.w;
  pass(B.mix, null);
}

// (from lookRender, once per drawn frame, before anything is drawn)
// 9. WHAT IS TOO SMALL TO SEE IS NOT DRAWN (TUNE.dusk.cull; the parent, 2026-12-14: the draw count is the budget on his
//    iPad). A lit mesh whose whole bounding sphere is under `px` pixels across (on a 768-high picture) is a speck in the
//    haze at dusk and costs a draw call like any other: it is put on the cull's own list (`off`), and taken off it when
//    it grows (`back`: hysteresis). NEVER: anything unlit or glowing (lamps, rings, signals, paint), points, lines,
//    anything not frustum-culled, the look's back layer, his own vehicle, THE SIGNALS' HEADS, LENSES AND DISCS. The
//    list is rebuilt every `rescan` frames and a share of it (`per`) looked at each frame; lookDuskCull(true) looks at
//    all of it (the render tool).
// An instanced field (three.js never culls one rightly: it knows the one shape's sphere, not where its copies stand):
// the sphere round all its copies is measured once (again when its matrices change; a field that keeps changing --
// the traffic -- is left alone for good), and a field wholly outside the picture's four sides, or with nothing in
// it, is not drawn. Looked at every frame: the test is exact, so nothing pops in.
//
// HIDDEN ONLY WHILE THE PICTURE IS DRAWN (round 64). What is on the list is hidden by lookRender for the length of its
// two draws and put back straight after (lookDuskCullDraw): for those draws its `layers` is one shared stand-in that
// no camera sees (LK_CULL_OFF), and afterwards its own again. Between frames NOTHING about the object is changed --
// not `visible` (its owner's), not `layers`, not `userData` -- so a `.clone()` of it is drawn (heavy.js's dropped
// boosters, rocket.js's stage, shuttle.js, events.js), a THREE.Raycaster finds it (heli.js heliPick, marsbase.js
// marsDronePick), and a solid is a solid (solids.js is asked by position). What the cull knows about an object is in
// its own WeakMaps, never on the object. `o.layers` is read at the moment it is needed and never kept across frames:
// somebody else (a batching pass) may hand an object a stand-in of its own for its draw; the swaps nest, each
// putting back what it found. (v264) perf.js is that somebody, and its stand-in lives ACROSS frames: the cull never
// swaps a mesh that wears one, and hides the batch itself when all its originals are the cull's (lookDuskCullDraw).
// (v264) The stand-in is SHARED, and a draw runs other people's code (scene.onBeforeRender: race.js writes
// `layers.mask` on its venue pieces every frame, perf.js gathers meshes whose mask is 1). A mask written to it would be
// every hidden thing's at once: perf.js then took the hidden for ordinary meshes, kept the stand-in as their "own"
// layers and handed it back for good (dusk_checks DK6). So nothing written to it lands: its mask reads 0 always, and
// every writer's method is there and does nothing (a write to a hidden thing is lost for that draw; race.js writes
// again next frame).
const LK_CULL_OFF = LOOK.isNew ? { get mask() { return 0; }, set mask(v) {}, test() { return false; }, isLookDuskOff: true,
                                   set() {}, enable() {}, enableAll() {}, toggle() {}, disable() {}, disableAll() {} } : null;
function lookDuskCullState() {
  const S = lookAtmo;
  return S.cull || (S.cull = { list: [], inst: [], i: 0, age: 1e9, v: new THREE.Vector3(), fr: new THREE.Frustum(), m: new THREE.Matrix4(),
                               off: new Set(), more: new Set(), B: new WeakMap(), drawn: [], kept: [], never: new Set(), aim: new Set(), at: new WeakMap(), dyn: new WeakSet(), raceOn: false });
}
// what the cull never touches, whatever its size or place: the signals (the parent: "signal heads, lenses and lit
// discs are never culled")
// (v266) BY OWNER, NOT BY SIZE. The cull is for standing scenery too small to see. A thing of the GAME'S is never its
// to hide, however small: v265's list was the signals and the targets, and over New York's band a race's rivals lost
// their wheels under 6 px. Three rules, each by what a thing IS:
//   never, anywhere   the signals; his own vehicle (the walk below); the landing rings and the guide line; and WHILE A
//                     RACE IS ON everything the race holds -- every racer's body and parts, the item boxes, ribbons,
//                     balls, oil and bubbles, the venue in use (pads, start lights, gantry, podium, trophy, flags),
//                     whatever a track event owns (raceevents.js rce.cur);
//   never within `aimR`  the targets he aims at, and every Object3D a game owner's state holds (LK_CULL_OWNERS: the
//                     set-pieces, the events, the air traffic, the vehicles' own companions) -- beyond that it is a
//                     speck in the haze whoever owns it;
//   never within `aimR`  ANYTHING THAT MOVES: a mesh that has moved `moved` m since the cull first saw it is not
//                     scenery, whoever owns it (lookDuskCull) -- a new thing of the game's is covered before it is listed.
// A new owner adds its state object to LK_CULL_OWNERS (one thunk); DK13 drives the races and asks the list.
const LK_CULL_OWNERS = LOOK.isNew ? [
  () => typeof ev !== "undefined" ? ev : null, () => typeof demo !== "undefined" ? demo : null, () => typeof tcatch !== "undefined" ? tcatch : null,
  () => typeof fire !== "undefined" ? fire : null, () => typeof bucket !== "undefined" ? bucket : null, () => typeof carrier !== "undefined" ? carrier : null,
  () => typeof fbarge !== "undefined" ? fbarge : null, () => typeof cr !== "undefined" ? cr : null, () => typeof sled !== "undefined" ? sled : null,
  () => typeof mon !== "undefined" ? mon : null, () => typeof mtruck !== "undefined" ? mtruck : null, () => typeof titan !== "undefined" ? titan : null,
  () => typeof toyWorld !== "undefined" ? toyWorld : null, () => typeof trk !== "undefined" ? trk : null, () => typeof heli !== "undefined" ? heli : null,
  () => typeof heavy !== "undefined" ? heavy : null, () => typeof sh !== "undefined" ? sh : null, () => typeof shm !== "undefined" ? shm : null,
  () => typeof rk !== "undefined" ? rk : null, () => typeof rover !== "undefined" ? rover : null, () => typeof police !== "undefined" ? police : null,
  () => typeof boat !== "undefined" ? boat : null, () => typeof yacht !== "undefined" ? yacht : null, () => typeof astro !== "undefined" ? astro : null,
  () => typeof eva !== "undefined" ? eva : null, () => typeof lock !== "undefined" ? lock : null, () => typeof sea !== "undefined" ? sea : null,
  () => typeof traffic !== "undefined" ? traffic : null, () => typeof missiles !== "undefined" ? missiles : null, () => typeof rings !== "undefined" ? rings : null,
] : null;
// every Object3D a state object holds (itself, in its arrays and its plain objects, `d` levels down), with all under it
function lookDuskCullHeld(v, into, d, skip) {
  if (!v || typeof v !== "object") return;
  if (v.isObject3D) { v.traverse(o => into.add(o)); return; }
  if (d <= 0) return;
  if (Array.isArray(v)) { if (v.length <= 512) for (let i = 0; i < v.length; i++) lookDuskCullHeld(v[i], into, d - 1, skip); return; }
  if (Object.getPrototypeOf(v) !== Object.prototype) return;   // (a plain object only: not a DOM node, a typed array, a vector or a material)
  for (const k in v) if (!skip || !skip[k]) lookDuskCullHeld(v[k], into, d - 1, skip);
}
const LK_CULL_RACE_SKIP = { venues: 1, track: 1, cullStats: 1 };   // (the other venues are scenery while this one is raced; a lap's samples hold no mesh)
function lookDuskCullNever(C) {
  C.never.clear();
  // (v265) WHAT HE AIMS AT (the balloons, the blimp, the saucer, the boats: landmarks.js targets) is never hidden
  // within `aimR` m of him, whatever its size: no part of a target he could be flying at pops in late
  C.aim.clear();
  if (typeof targets !== "undefined") for (const t of targets) if (t.mesh) t.mesh.traverse(o => C.aim.add(o));
  for (const f of LK_CULL_OWNERS) lookDuskCullHeld(f(), C.aim, 3);
  if (typeof ringsGroup !== "undefined") ringsGroup.traverse(o => C.never.add(o));
  if (typeof guideGroup !== "undefined") guideGroup.traverse(o => C.never.add(o));
  if (typeof race !== "undefined" && race.on) { lookDuskCullHeld(race, C.never, 4, LK_CULL_RACE_SKIP); if (typeof rce !== "undefined") lookDuskCullHeld(rce.cur, C.never, 4); }
  C.raceOn = typeof race !== "undefined" && !!race.on;
  if (typeof lights === "undefined" || !lights.g) return;
  lights.g.traverse(o => C.never.add(o));
}
function lookDuskCullInst(C, K) {
  if (!C.inst.length) return;
  camera.updateMatrixWorld();
  C.m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);   // (a camera's updateMatrixWorld keeps its inverse)
  if (C.fr.setFromProjectionMatrix) C.fr.setFromProjectionMatrix(C.m); else C.fr.setFromMatrix(C.m);
  const P = C.fr.planes;
  for (const o of C.inst) {
    let B = C.B.get(o);
    const ver = o.instanceMatrix.version;
    if (!B) C.B.set(o, B = { ver: -1, n: -1, moves: 0, c: new THREE.Vector3(), r: 0 });
    let show = true;
    if (o.count === 0) show = false;
    else if (B.moves <= K.instMoves) {
      if (B.ver !== ver || B.n !== o.count) {
        if (B.ver !== -1 && B.ver !== ver) B.moves++;
        B.ver = ver; B.n = o.count;
        const a = o.instanceMatrix.array; let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9, sc = 0;
        for (let i = 0, e = o.count * 16; i < e; i += 16) {
          const x = a[i + 12], y = a[i + 13], z = a[i + 14];
          if (y < -9000) continue;   // (parked)
          if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z;
          const q = Math.max(a[i] * a[i] + a[i + 1] * a[i + 1] + a[i + 2] * a[i + 2], a[i + 4] * a[i + 4] + a[i + 5] * a[i + 5] + a[i + 6] * a[i + 6], a[i + 8] * a[i + 8] + a[i + 9] * a[i + 9] + a[i + 10] * a[i + 10]); if (q > sc) sc = q;
        }
        if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
        const g = o.geometry.boundingSphere;
        if (x1 < x0) { B.r = -1; } else { B.c.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); B.r = Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2 + (g.radius + g.center.length()) * Math.sqrt(sc); }
      }
      if (B.moves <= K.instMoves) {
        if (B.r < 0) show = false;
        else {
          const e = o.matrixWorld.elements, ws = Math.sqrt(Math.max(e[0] * e[0] + e[1] * e[1] + e[2] * e[2], e[4] * e[4] + e[5] * e[5] + e[6] * e[6], e[8] * e[8] + e[9] * e[9] + e[10] * e[10]));
          const c = C.v.copy(B.c).applyMatrix4(o.matrixWorld), r = B.r * ws * K.instPad + 2;
          for (let i = 0; i < 4; i++) if (P[i].distanceToPoint(c) < -r) { show = false; break; }
        }
      }
    }
    if (show) C.off.delete(o); else C.off.add(o);
  }
}
function lookDuskCull(all) {
  const K = TUNE.dusk.cull, C = lookDuskCullState();
  // (v265) ONLY WHERE IT WAS JUDGED (lookDuskCullW): New York. Not over California or London, not in space, on the
  // Moon or Mars, not in dad mode: there nothing is held hidden. Between places its sizes follow New York's share.
  const cw = lookDuskCullW();
  if (!K.on || cw < 0.02) { C.off.clear(); C.age = 1e9; return; }
  // (v265) HIS VEHICLE IS NEVER THE CULL'S, FROM THE FRAME IT BECOMES HIS: a change of vehicle (the model, or its
  // name) rescans now and looks at everything now -- not at the next rescan, 240 frames on
  { const hm = typeof vehicleModel !== "undefined" ? vehicleModel : null; if (C.his !== hm || C.hisKey !== state.vehicle) { C.his = hm; C.hisKey = state.vehicle; C.age = 1e9; all = true; } }
  // (v266) and a race's own from the frame it starts (its racers are made then), and gives them back the frame it ends
  if ((typeof race !== "undefined" && !!race.on) !== C.raceOn) { C.age = 1e9; all = true; }
  if (++C.age > K.rescan || (all && C.age > 1)) {
    C.age = 0; C.list.length = 0; C.inst.length = 0; C.i = 0;
    lookDuskCullNever(C);
    const his = typeof vehicleModel !== "undefined" ? vehicleModel : null, was = C.off, now = new Set();
    const walk = o => {
      if (o === his || (o.userData && o.userData.lookDusk) || o.name === "perfBatches") return;   // (v264: perf.js's merged meshes are hidden by their originals, lookDuskCullDraw)
      if (C.never.has(o)) return;   // (v265: with everything under it)
      if (o.layers.mask === 1) {
        if (o.isInstancedMesh && C.aim.has(o)) { /* (v266) an owner's instanced field (a race's item boxes are the race's: never; these within reach) is left to three.js */ }
        else if (o.isMesh && !o.isInstancedMesh && o.frustumCulled && o.geometry) {
          let ok = true;
          for (const m of [].concat(o.material)) if (!m || !m.isMeshBasicMaterial && (!m.isMeshStandardMaterial && !m.isMeshLambertMaterial && !m.isMeshPhongMaterial || !m.emissive || (m.emissive.r + m.emissive.g + m.emissive.b) * (m.emissiveIntensity === undefined ? 1 : m.emissiveIntensity) > K.glow)) { ok = false; break; }
          if (ok) { C.list.push(o); if (was.has(o)) now.add(o); }
        } else if (o.isInstancedMesh && o.geometry && o.instanceMatrix) { C.inst.push(o); if (was.has(o)) now.add(o); }
      }
      for (let i = 0; i < o.children.length; i++) walk(o.children[i]);
    };
    walk(scene);
    C.off = now;   // (what has left the scene, or is no longer the cull's to hide, is off the list)
    all = all || K.per >= 1;
  }
  lookDuskCullInst(C, K);
  const n = C.list.length; if (!n) return;
  const k = 384 / Math.tan(camera.fov * Math.PI / 360), cp = camera.position;
  for (let j = all ? n : Math.ceil(n * K.per); j > 0; j--) {
    const o = C.list[C.i = (C.i + 1) % n], g = o.geometry;
    if (!g.boundingSphere) g.computeBoundingSphere();
    const e = o.matrixWorld.elements, bs = g.boundingSphere, sc = Math.sqrt(Math.max(e[0] * e[0] + e[1] * e[1] + e[2] * e[2], e[4] * e[4] + e[5] * e[5] + e[6] * e[6], e[8] * e[8] + e[9] * e[9] + e[10] * e[10]));
    const d = C.v.copy(bs.center).applyMatrix4(o.matrixWorld).distanceTo(cp), px = 2 * bs.radius * sc / Math.max(d, 1e-3) * k;
    const off = C.off.has(o);
    // (an unlit speck is a lamp: it stays longer; a lit one deep in the haze goes sooner: `far` [from m, to m, times])
    const lim = cw * ((Array.isArray(o.material) ? o.material[0] : o.material).isMeshBasicMaterial ? K.pxUnlit : K.px * (1 + (K.far[2] - 1) * clamp((d - K.far[0]) / (K.far[1] - K.far[0]), 0, 1)));
    // (v266) what moves is not scenery: where it was when the cull first saw it, and whether it has left there
    if (!C.dyn.has(o)) { const a = C.at.get(o); if (!a) C.at.set(o, [e[12], e[13], e[14]]); else if (Math.abs(e[12] - a[0]) + Math.abs(e[13] - a[1]) + Math.abs(e[14] - a[2]) > K.moved) C.dyn.add(o); }
    if (d < K.aimR && (C.aim.has(o) || C.dyn.has(o))) { if (off) C.off.delete(o); continue; }
    if (!off && px < lim) C.off.add(o);
    else if (off && px > lim * K.back) C.off.delete(o);
  }
}
// lookRender, round its two draws: lookDuskCullDraw(true) just before, lookDuskCullDraw(false) straight after (in its
// `finally`). `more`: what else is not drawn at dusk (the signals' three halo fields, lookDuskSignalDisc).
function lookDuskCullDraw(hide) {
  const S = lookAtmo, C = S && S.cull;
  if (!C) return;
  const D = C.drawn, Kp = C.kept;
  if (hide) {
    if (D.length) lookDuskCullDraw(false);   // (never twice over: a draw that threw before its `finally`)
    // (v264) THE OTHER HIDER, perf.js: a mesh a batch stands for wears perf's own stand-in across frames and is not drawn
    // anyway -- it is left exactly as it is (taking its stand-in away, even for one draw, dissolved its batch and left
    // the stand-in on a mesh no batch held: never drawn again; dusk_checks DK6). The BATCH is what costs the draw: it
    // is hidden for these draws when every one of its originals is on the cull's list, and drawn whole otherwise.
    const P = typeof PERF !== "undefined" ? PERF : null;
    for (const set of [C.off, C.more]) for (const o of set) { if (C.never.has(o) && set === C.off) continue; if (P && P.hidden(o)) continue; D.push(o); Kp.push(o.layers); o.layers = LK_CULL_OFF; }
    if (P) for (const b of P.batches()) {
      const s = b.srcs; let all = b.mesh.visible;
      for (let i = 0; all && i < s.length; i++) if (!C.off.has(s[i].o)) all = false;
      if (all) { D.push(b.mesh); Kp.push(b.mesh.layers); b.mesh.layers = LK_CULL_OFF; }
    }
  } else {
    for (let i = D.length - 1; i >= 0; i--) if (D[i].layers === LK_CULL_OFF) D[i].layers = Kp[i];   // (somebody's own stand-in put there since: theirs to put back)
    D.length = 0; Kp.length = 0;
  }
}

// what the dusk builds, once the world it stands on is there. Asked by every drawn frame (lookDuskFrame) and by every
// simulated one (lookDuskSim, lookdusksolids.js): its solids are there whether or not a frame is ever drawn.
function lookDuskBuild() {
  const S = lookAtmo;
  if (!S.built && TUNE.dusk.on && typeof airports !== "undefined" && airports.length && typeof glowTex !== "undefined") {
    S.built = true;
    vkQuiet(0, () => { lookDuskRunways(); lookDuskBridges(); lookDuskBoats(); });
  }
  // New York's street lamps, once its streets are laid (streets.js)
  if (S.built && !S.cityLamps && typeof streets !== "undefined" && streets.cities && streets.cities.ny && streets.cities.ny.roads && streets.cities.ny.roads.length
      && (typeof lookCity === "undefined" || lookCity.state !== "loading")
      && streets.built && (typeof race === "undefined" || race.venues)) {   // (v266) every road and every race's ground laid: the lamps ask them (lookDuskOnRoad)
    S.cityLamps = true;
    vkQuiet(0, () => { lookDuskStreetLamps(streets.cities.ny.roads); lookDuskLandLamps(); if (typeof cities !== "undefined" && cities.ny && cities.ny.ready && cities.ny.base) { lookDuskRoofs(cities.ny); lookDuskFurniture(cities.ny); }
    lookDuskFall(); });
    lkRoadsDone();
  }
}
function lookDuskFrame() {
  const S = lookAtmo, w = S.w;
  // THE LAMPS STAY ON THROUGH THE NIGHT (lw): `w` is the dusk alone (the haze, the afterglow: gone by night); a lamp
  // lit at dusk is lit until morning. Not in space, not in dad mode's own sky.
  const lw = TUNE.dusk.on && !(lookDuskDad()) ? clamp((state.nightF || 0) * 2, 0, 1) * (1 - clamp((state.spaceF || 0) * 3, 0, 1)) : 0;
  lookDuskBuild();
  if (S.glowMat) {
    S.glowMat.uniforms.uAmt.value = lw; S.glowMat.uniforms.uSeat.value = (S.seat || 0) * TUNE.dusk.signal.seatLamps;
    if (S.glowMatStreet) S.glowMatStreet.uniforms.uSeatW.value = (S.seat || 0) * TUNE.dusk.signal.seatWhite;
    S.glowMat.uniforms.uScale.value = renderer.domElement.height * 0.5 / Math.tan(camera.fov * 0.5 * DEG);
    for (const g of S.glows) if (g !== S.boatGlow) g.visible = lw > 0.02;
  }
  // the city's own (its posts and lamps) are drawn only from within their distance of it: the runway's views do not pay for them
  for (const [o, sph, far, top] of S.near) o.visible = (o.isPoints ? lw > 0.02 : true) && camera.position.distanceTo(sph.center) < sph.radius + far && (top === undefined || camera.position.y < top);
  if (S.furn) S.furn.m.material.color.setScalar(lerp(TUNE.dusk.furn.night, 1, w));
  S.frame++;
  lookDuskRoofsStep();
  lookDuskBoatsStep(lw);
  lookDuskTrafficStep(lw);
  lookDuskBridgeCarsStep(lw);
  lookDuskHisLamps(lw);
  if (S.postMat) S.postMat.emissiveIntensity = lw;
  lookDuskCabin(lw);
  lookDuskCull(false);
  if (S.frame % TUNE.dusk.fall.clutterEvery === 30) lookDuskClutter();   // (v265: by day too -- the tag is a define, and a define put on as the dusk comes would compile in flight)
  if (S.shadowFade) renderer.shadowMap.autoUpdate = !S.shadowGone;   // (v265) the sun's shadows wholly gone: the shadow pass is not drawn
  lookDuskBlob();
  lookDuskVehicle(TUNE.dusk.on ? clamp((state.nightF || 0) * 2, 0, 1) : 0);   // his vehicle's lift holds from the dusk on through the night
  if (typeof windowMat !== "undefined" && lw > 0.02) windowMat.opacity = Math.max(windowMat.opacity, lw * TUNE.dusk.oldWindows);   // the landmarks' own lit windows (landmarks.js windowInst), fully on at dusk
  // no stars ten minutes after sunset: not drawn. Only this hides them and only this shows them again: anyone else's
  // `visible` (a check's, space's) is left alone
  if (typeof stars !== "undefined") {
    const none = stars.material.opacity <= 0.01;
    if (none && !S.starsHid && stars.visible) { stars.visible = false; S.starsHid = true; }
    else if (!none && S.starsHid) { stars.visible = true; S.starsHid = false; }
  }
  if (typeof scRunwayAsphalt !== "undefined") scRunwayAsphalt.emissive.setHex(TUNE.dusk.runway.lift).multiplyScalar(lw);
  // the signals' own glows (lights.js): bigger at dusk, so the lit lamp is the brightest saturated thing at a crossing
  if (typeof lights !== "undefined" && lights.glows) for (const k in lights.glows) lights.glows[k].material.size = TUNE.lights.glow;   // (v265: the day's own size -- the halo thins away as the disc comes, lookDuskSignalDisc; grown as it went it stood out less than by day a quarter of the way, DK8)
  // (v265) each halo in its own colour, a little stronger while the light is between the day's and the dusk's (`haloGain` at its most a quarter of the way: there the lens has gone dark and the disc is not yet all there -- DK8)
  if (typeof lights !== "undefined" && lights.glows && lights.glows.amber) { const hg = 1 + TUNE.dusk.signal.haloGain * Math.sin(Math.PI * clamp(lw * 2, 0, 1)); for (const k of ["red", "amber", "green"]) lights.glows[k].material.color.setHex(TUNE.lights.colors[k]).multiplyScalar(hg * (k === "amber" ? lerp(1, TUNE.dusk.signalAmber, lw) : 1)); }
  lookDuskSignalBack(lw);
  lookDuskSignalDisc(lw);
  // a signal head from behind: by day a dark box in daylight, at dusk a black hole in the picture; a little slate of its own
  if (typeof lights !== "undefined" && lights.headMesh) lights.headMesh.material.emissive.setHex(TUNE.dusk.signalHead).multiplyScalar(lw);
  if (typeof terrainMat !== "undefined") terrainMat.color.setHex(0xffffff).lerp(S.c.setHex(TUNE.dusk.ground), Math.pow(lw, TUNE.dusk.fall.late));   // the land at dusk loses its green (v266: late, with the sky -- TUNE.dusk.fall.late)
  lookDuskMarkers(lw);
}

// 12. THE BENCH'S ROW (the parent's measuring page, `?bench=1`, bench.js: "the new look at dusk over the river"). The
//     look cannot be turned on at run time on a page loaded without `?look=new` -- its shader chunks are patched and its
//     renderer made (no logarithmic depth) before the first program is compiled -- so `available()` is true ONLY UNDER
//     THE PARAM: the row appears on `?bench=1&look=new`, and on that page every row is drawn with the new look. What the
//     row adds: the dusk held and settled at once, the pixel ratio his iPad draws at (TUNE.dusk.bench.pixelRatio), the
//     frame drawn the look's way (two passes and the cull), and a path of its own -- the river view of the pictures,
//     level and low over the harbour with the bridge ahead (`path`). undo() puts back exactly what apply() found.
//     The global exists without the param too (available() false there): nothing else of this file does.
window.lookDuskBench = (() => {
  let keep = null;
  const B = () => TUNE.dusk.bench;
  return {
    pixelRatio: TUNE.dusk.bench.pixelRatio,
    available() { return !!(LOOK.isNew && TUNE.dusk.on && typeof lookAtmo !== "undefined" && lookAtmo); },
    apply() {
      if (keep || !this.available()) return;
      keep = { pr: renderer.getPixelRatio(), nightF: state.nightF, sky: state.sky, rainF: state.rainF, snowF: state.snowF, frame: lookAtmo.frame };
      renderer.setPixelRatio(B().pixelRatio);
      state.nightF = lookDuskF(); state.rainF = 0; state.snowF = 0;
      lookAtmo.frame = Math.max(lookAtmo.frame, B().evening * 60);   // (most of the windows are on)
    },
    undo() {
      if (!keep) return;
      renderer.setPixelRatio(keep.pr);
      state.nightF = keep.nightF; state.sky = keep.sky; state.rainF = keep.rainF; state.snowF = keep.snowF; lookAtmo.frame = keep.frame;
      keep = null;
    },
    applied() { return !!keep; },
    draw() { lookRender(); },
    path: {
      // his plane low over the harbour water, the bridge ahead (dusk_renders.js's `river`), far enough back that the
      // whole path is flown level short of the bridge
      // (where: `from` m short of New York's first bridge on the river view's own line, `up` m over the water; flown
      // level at `speed` m/s, slow enough that twenty seconds of it end short of the bridge)
      at() { const P = B().path, lm = ROUTE_LANDMARKS.find(l => l.name === "bridgeNY1"), bz = lm ? lm.z : P.z; return { x: P.x, z: bz + P.from, y: TUNE.waterLevel + P.up }; },
      spawn(L) {
        const P = B().path, st = L.state, A = this.at();
        L.api.setVehicle("prop"); L.api.setView(true); L.api.spawnAt(0, 0);
        st.spaceF = 0; st.phase = "AIRBORNE"; st.exploding = false;
        st.x = A.x; st.z = A.z; st.y = A.y; st.heading = P.heading; st.pitch = 0; st.roll = 0; st.speed = P.speed;
        st.gearDown = false; st.liftoffTimer = 0; st.approachData = null;
        L.api.setThrottle(true); L.api.clearStick();
      },
      input(L, t) {
        const P = B().path, st = L.state;
        L.api.setThrottle(true); L.api.clearStick();
        if (st.phase !== "AIRBORNE" && !st.exploding) st.phase = "AIRBORNE";
        st.y = TUNE.waterLevel + P.up; st.pitch = 0; st.heading = P.heading; st.speed = P.speed;   // level and straight: the same frames every run
      },
    },
  };
})();
