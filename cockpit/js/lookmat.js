"use strict";
// WORKING RULES -- THE NEW LOOK'S MATERIALS, SHADOW AND WATER (v259; behind `?look=new`, like all of look.js)
//
// Four things a good browser game has and this one did not, none of them a post-processing pass (CLAUDE.md): a film
// curve, an environment the paint and glass can mirror, one sharp shadow on HIM, and a sea that looks like water.
// Every number is TUNE.lookMat, and each part has its own off switch there (`tone`, `env`, `shadow`, `water`; `on` is
// all four): turned off -- in the file, or in the running game -- that part is the look as it was before this file.
//
// WITHOUT THE PARAM NOTHING HERE RUNS: no three.js object is built (the random stream is shared), no shader chunk is
// touched, no program compiled. Everything is reached from three hooks, each behind LOOK.isNew: lookRender (look.js)
// calls lookMatFrame once per drawn frame; updateSunRig (scene.js) asks lookMatShadow; and this file's own first lines
// set the film curve before the first program is compiled. Whatever is built is built on the quiet stream (vkQuiet).
//
// NOTHING GAMEPLAY READS CHANGES. The sea is the same one quad at TUNE.waterLevel -- no vertex moves; water is still
// `terrainEff < seaLevelAt` and nothing else. No solid, height or collision is asked anything new.
//
// 1. THE FILM CURVE (tone). The palette is authored in display space (TUNE.light.toneMap's note: ACES bleached it),
//    so the curve works in display space too: a colour under the knee is left as it is (but for the gentle
//    contrast and saturation), and above it rolls off to 1 instead of clipping; a glint far over white goes white. So a white wing in full sun keeps its shading, and the environment's hot spots have
//    somewhere to go. Lit surfaces only: rings, lamps, signal heads, glows, runway paint and the sky are unlit and
//    `toneMapped: false` (scene.js), so they stay the brightest, most saturated things he sees. three.js fogs after the
//    curve, so the fog still meets the sky.
// 2. THE ENVIRONMENT (env). One small PMREM map, drawn from the look sky's own colours as they stand (the dome's three
//    colours, the sun's glow toward sunDir, a grey bounce below), set as scene.environment: every standard material
//    takes it (the GLB bodies always were standard, and were lit as if under a black sky). It is remade only when the
//    time of day, the weather or space has moved by `step` -- a handful of times in a sitting, never per frame.
//    HIS VEHICLE's built materials (Lambert and Phong) are swapped for standard ones by a table (TUNE.lookMat.veh):
//    glass, rubber, metal trim, paint -- by what the colour is; the colour itself is never changed. The old materials
//    are kept on the mesh, and put back when the switch goes off. Only his vehicle: standard materials on the big
//    merged scenery would cost every pixel of the ground.
// 3. THE SHADOW (shadow). The game already has one shadow light and one 1024 map (scene.js). Under the look its box
//    is centred on HIS VEHICLE (not the camera's view) and sized to it, so the texels are spent on him: a crisp shadow
//    of the plane on the runway instead of a soft blob in a 140 m box. A shadow falls along the sun's line, so a box
//    round him in the light's own frame holds his shadow whatever his height; the far plane reaches the ground. Fewer
//    casters fall in the smaller box, so the shadow pass draws less than it did.
// 4. THE SEA (water). The quad's material is one Phong material whose shading is replaced (onBeforeCompile): it keeps
//    three.js's fog, tone curve, depth and the shadow lookup, and writes its own colour. Ripple is the sea's own
//    generated normal map (scene.js's crossed swells: smooth, tileable) sampled three times in WORLD space (so nothing slides with him), each train drifting by the game's
//    water clock (waterClock, scene.js: advanced by the frame's dt -- never the wall clock). The shore comes from a
//    small texture baked round him (how far out from the land each point of the sea is: the depth of the ground AS
//    THE CHUNKS DRAW IT, clamped and blurred), a few rows a frame, rebaked as he moves.
//    Readability: foam and glitter are on the SURFACE only; a boat, a buoy and the shore are solid things drawn over
//    it. The ripple and glitter ease off with distance and height (the sea must not turn to static from the air).

const lookMat = {
  tone: false, tone0: null, env: false, envKey: null, envFrame: -1e9, envRT: null, pmrem: null, envScene: null, envMesh: null,
  veh: new WeakMap(), frame: 0, water: null, waterOn: false, shore: null, shadowOn: false, shadowR: 0, regen: 0,
};

function lookMatWants(k) { const T = TUNE.lookMat; return !!(LOOK.isNew && T.on && T[k].on); }

// ---- 1. the film curve --------------------------------------------------------------------------------------------
// three.js's own hook for a custom curve: CustomToneMapping in its tone-mapping chunk. The chunk is only compiled into
// a program when renderer.toneMapping is CustomToneMapping.
function lookMatToneChunk() {
  const P = TUNE.lookMat.tone, f = v => (+v).toFixed(4);
  THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace(
    /vec3 CustomToneMapping\( vec3 color \) \{[^}]*\}/,
    `vec3 lookMatShoulder( vec3 c ) { return mix( c, ${f(P.knee)} + ${f(1 - P.knee)} * ( 1.0 - exp( -( c - ${f(P.knee)} ) / ${f(1 - P.knee)} ) ), step( ${f(P.knee)}, c ) ); }
    vec3 CustomToneMapping( vec3 color ) {
      color *= toneMappingExposure;
      float m = max( color.r, max( color.g, color.b ) );
      vec3 hue = color * ( lookMatShoulder( vec3( m ) ).r / max( m, 1e-4 ) );
      vec3 c = mix( hue, lookMatShoulder( color ), clamp( ${f(P.whiten)} + smoothstep( ${f(P.hot[0])}, ${f(P.hot[1])}, m ), 0.0, 1.0 ) );
      c = mix( vec3( dot( c, vec3( 0.299, 0.587, 0.114 ) ) ), c, ${f(P.sat)} );
      c = clamp( c, 0.0, 1.0 );
      return mix( c, c * c * ( 3.0 - 2.0 * c ), ${f(P.contrast)} );
    }`);
}
// The environment LIGHTS as well as mirrors: three.js adds the map's blurred colour to a standard material's ambient
// light (times PI in its legacy light units). The game already has its ambient -- the hemisphere fill -- so the full
// share lit everything twice and bleached it (the red plane salmon, the grey car white). TUNE.lookMat.env.diffuse is
// the share kept. The chunk is only compiled into a standard material that has an environment.
function lookMatEnvChunk() {
  THREE.ShaderChunk.envmap_physical_pars_fragment = THREE.ShaderChunk.envmap_physical_pars_fragment.replace(
    "return PI * envMapColor.rgb * envMapIntensity;", "return PI * envMapColor.rgb * envMapIntensity * " + (+TUNE.lookMat.env.diffuse).toFixed(4) + ";");
}
if (LOOK.isNew) {
  lookMatToneChunk();
  lookMatEnvChunk();
  lookMat.tone0 = [renderer.toneMapping, renderer.toneMappingExposure];
  if (lookMatWants("tone")) { lookMat.tone = true; renderer.toneMapping = THREE.CustomToneMapping; renderer.toneMappingExposure = TUNE.lookMat.tone.exposure; }
}
// (a switch thrown in the running game) every program is keyed on the tone mapping it was compiled with
function lookMatRecompile() {
  scene.traverse(o => { if (o.material) for (const m of [].concat(o.material)) m.needsUpdate = true; });
}

// ---- 2. the environment -------------------------------------------------------------------------------------------
const lookMatC = LOOK.isNew ? { a: new THREE.Color(), b: new THREE.Color(), c: new THREE.Color(), v: new THREE.Vector3() } : null;
// the look sky's colour in a direction, as the dome's shader draws it (look.js lookSkyInit), plus the map's own sun
function lookMatSkyAt(dir, out) {
  const U = skyMat.uniforms, E = TUNE.lookMat.env, C = lookMatC;
  const hor = U.horizonColor.value, top = U.topColor.value, mid = U.midColor ? U.midColor.value : C.a.copy(hor).lerp(top, 0.5);
  const h = dir.y;
  if (h >= 0) {
    const band = U.band ? U.band.value : 0, soft = U.soft ? U.soft.value : 0, midAt = U.midAt ? U.midAt.value : 0.3;
    const u = clamp((h - band) / (1 - band), 0, 1);
    let t = Math.pow(u, U.exponent.value);
    if (soft > 0) t *= smoothstep(0, soft, u);
    out.copy(hor).lerp(mid, smoothstep(0, midAt, t)).lerp(top, smoothstep(midAt, 1, t));
  } else {
    out.copy(hor).lerp(C.b.setHex(E.ground).multiplyScalar(E.groundAmt * lookMatLight()), smoothstep(0, 0.22, -h));
  }
  if (U.glowColor) {
    const g = Math.max(dir.dot(sunDir), 0), gc = U.glowTightColor.value;
    out.r += gc.r * (E.sun * Math.pow(g, E.sunExp) + E.glow * Math.pow(g, E.glowExp));
    out.g += gc.g * (E.sun * Math.pow(g, E.sunExp) + E.glow * Math.pow(g, E.glowExp));
    out.b += gc.b * (E.sun * Math.pow(g, E.sunExp) + E.glow * Math.pow(g, E.glowExp));
  }
  return out;
}
// how bright the world's light is against the day's (1 by day): the sea's body and the map's ground dim with it
function lookMatLight() {
  const lum = c => c.r * 0.299 + c.g * 0.587 + c.b * 0.114, D = TUNE.look.light.day;
  const now = sunLight.intensity * Math.max(sunDir.y, 0) * lum(sunLight.color) + hemiLight.intensity * lum(hemiLight.color);
  const day = D.sunI * Math.sin(D.elev * DEG) * lum(lookMatC.c.setHex(D.sun)) + D.hemiI * lum(lookMatC.c.setHex(D.sky));
  return clamp(now / day, 0, 1.6);
}
function lookMatEnvKey() {
  const E = TUNE.lookMat.env, q = v => Math.round((v || 0) / E.step);
  return [q(state.nightF), q(state.rainF), q(state.snowF), q(state.spaceF), q(sunDir.x * 0.5), q(sunDir.y * 0.5), q(sunDir.z * 0.5)].join(",");
}
function lookMatEnv() {
  const S = lookMat, E = TUNE.lookMat.env;
  const key = lookMatEnvKey();
  if (S.envRT && (key === S.envKey || S.frame - S.envFrame < E.minFrames)) { if (scene.environment !== S.envRT.texture) scene.environment = S.envRT.texture; return; }
  S.envKey = key; S.envFrame = S.frame; S.regen++;
  vkQuiet(0, () => {
    if (!S.pmrem) {
      S.pmrem = new THREE.PMREMGenerator(renderer);
      S.envScene = new THREE.Scene();
      const geo = new THREE.SphereGeometry(10, 32, 16);
      geo.setAttribute("color", new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 3), 3));
      S.envMesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthTest: false, depthWrite: false }));
      S.envScene.add(S.envMesh);
    }
    const pos = S.envMesh.geometry.attributes.position, col = S.envMesh.geometry.attributes.color, C = lookMatC;
    for (let i = 0; i < pos.count; i++) {
      C.v.fromBufferAttribute(pos, i).normalize();
      lookMatSkyAt(C.v, C.a);
      col.setXYZ(i, C.a.r, C.a.g, C.a.b);
    }
    col.needsUpdate = true;
    const old = S.envRT;
    S.envRT = S.pmrem.fromScene(S.envScene, E.sigma, 0.1, 100);
    scene.environment = S.envRT.texture;
    if (old) old.dispose();
  });
}
function lookMatEnvOff() {
  const S = lookMat;
  if (S.envRT && scene.environment === S.envRT.texture) scene.environment = null;
}

// his vehicle's built materials -> standard ones, by the table; the old kept on the mesh
function lookMatClass(m) {
  const V = TUNE.lookMat.veh, hex = m.color.getHex();
  if (m.transparent || V.glass.colors.includes(hex)) return V.glass;
  if (m.color.r * 0.299 + m.color.g * 0.587 + m.color.b * 0.114 < V.tyre.below) return V.tyre;
  if (V.metal.colors.includes(hex)) return V.metal;
  return V.paint;
}
function lookMatVehicle(g, on) {
  if (!g || g.userData.lookMat === on) return;
  g.userData.lookMat = on;
  const V = TUNE.lookMat.veh;
  const made = new Map();
  vkQuiet(0, () => g.traverse(o => {
    if (!o.isMesh || !o.material) return;
    if (!on) { if (o.userData.lookMatOld) { o.material = o.userData.lookMatOld; o.userData.lookMatOld = null; } return; }
    const swap = m => {
      if (!(m.isMeshLambertMaterial || m.isMeshPhongMaterial) || !m.color) return m;
      if (Object.prototype.hasOwnProperty.call(m, "onBeforeCompile")) return m;   // a patched shader is its owner's
      let s = made.get(m);
      if (!s) {
        const K = lookMatClass(m);
        s = new THREE.MeshStandardMaterial({
          color: m.color, emissive: m.emissive, emissiveIntensity: m.emissiveIntensity, map: m.map,
          side: m.side, transparent: m.transparent, opacity: m.opacity, depthWrite: m.depthWrite, depthTest: m.depthTest,
          vertexColors: m.vertexColors, flatShading: m.flatShading, fog: m.fog, alphaTest: m.alphaTest, visible: m.visible,
          roughness: K.rough, metalness: K.metal, envMapIntensity: K.env,
        });
        s.name = m.name; s.userData.lookMat = true;
        made.set(m, s);
      }
      return s;
    };
    const old = o.material, nu = Array.isArray(old) ? old.map(swap) : swap(old);
    if (Array.isArray(old) ? nu.some((m, i) => m !== old[i]) : nu !== old) { o.userData.lookMatOld = old; o.material = nu; }
  }));
  // the GLB bodies' own standard materials: the environment's strength, and a class by name (TUNE.lookMat.veh.glb);
  // what they were is kept on the material and put back (they are shared with the other cars of that body)
  g.traverse(o => {
    if (!o.isMesh || !o.material) return;
    for (const m of [].concat(o.material)) {
      if (!m.isMeshStandardMaterial || m.userData.lookMat) continue;
      const was = m.userData.lookMatWas || (m.userData.lookMatWas = [m.roughness, m.metalness, m.envMapIntensity]);
      const K = on && V.glb[m.name] ? V[V.glb[m.name]] : null;
      m.roughness = K ? K.rough : was[0]; m.metalness = K ? K.metal : was[1]; m.envMapIntensity = on ? (K ? K.env : V.glbEnv) : was[2];
    }
  });
}

// ---- 3. the shadow --------------------------------------------------------------------------------------------------
// (from scene.js updateSunRig, under the param) true: the box is set here, on him. false: the game's own rig runs.
const lookMatBox = LOOK.isNew ? new THREE.Box3() : null;
function lookMatShadow() {
  const on = lookMatWants("shadow"), S = lookMat, T = TUNE.lookMat.shadow, G = TUNE.light.shadow;
  if (!on) {
    if (S.shadowOn) {   // (switched off in the running game: the game's own box, at once, as updateSunRig sizes it)
      S.shadowOn = false; S.shadowR = 0;
      sunLight.shadow.radius = G.softRadius;
      const sc = sunLight.shadow.camera;
      shadowR = shadowRadiusWanted();
      sc.left = -shadowR; sc.right = shadowR; sc.top = shadowR; sc.bottom = -shadowR;
      sc.near = Math.max(1, G.depth * 0.5 - shadowR * 2.2 - 40); sc.far = G.depth * 0.5 + shadowR * 2.2 + 40;
      sc.updateProjectionMatrix();
    }
    return false;
  }
  S.shadowOn = true;
  // the box: his body's radius, measured once per model
  let r = T.min;
  if (vehicleModel) {
    if (vehicleModel.userData.lookMatR === undefined) {
      vehicleModel.updateMatrixWorld(true);
      lookMatBox.setFromObject(vehicleModel);
      vehicleModel.userData.lookMatR = lookMatBox.isEmpty() ? 0 : lookMatBox.min.distanceTo(lookMatBox.max) * 0.5;
    }
    r = clamp(vehicleModel.userData.lookMatR * T.fit, T.min, T.max);
  }
  if (!S.shadowR) S.shadowR = r;
  S.shadowR += (r - S.shadowR) * Math.min(1, T.rate * (1 / 60));
  if (Math.abs(r - S.shadowR) < 0.05) S.shadowR = r;
  const R = S.shadowR, sc = sunLight.shadow.camera;
  // the far plane reaches the ground under him along the sun's line (his shadow lands there), up to maxAgl
  const agl = clamp(state.y - Math.max(terrainEff(state.x, state.z), TUNE.waterLevel), 0, T.maxAgl);
  const reach = agl / Math.max(0.2, sunDir.y);
  const near = Math.max(1, G.depth * 0.5 - R * 2.2 - 40), far = G.depth * 0.5 + R * 2.2 + T.farPad + reach;
  if (sc.right !== R || sc.near !== near || sc.far !== far) {
    sc.left = -R; sc.right = R; sc.top = R; sc.bottom = -R; sc.near = near; sc.far = far;
    sc.updateProjectionMatrix();
  }
  shadowR = R;   // (scene.js's own, for whoever reads it)
  sunLight.shadow.radius = T.soft;
  const texel = (R * 2) / G.mapSize;
  sunLight.shadow.normalBias = texel * G.normalBiasTexels;
  sunFocus.set(Math.round(state.x / texel) * texel, Math.round(state.y / texel) * texel, Math.round(state.z / texel) * texel);
  sunLight.target.position.copy(sunFocus);
  sunLight.position.copy(sunFocus).addScaledVector(sunDir, G.depth * 0.5);
  // only the ground the box (and his shadow's landing place) covers pays for the lookup, as in the game's own rig
  const lx = state.x - sunDir.x * reach, lz = state.z - sunDir.z * reach, span = R + TUNE.chunkSize;
  for (const m of chunks.values()) {
    const nearIt = (Math.abs(m.position.x - state.x) < span && Math.abs(m.position.z - state.z) < span) ||
                   (Math.abs(m.position.x - lx) < span && Math.abs(m.position.z - lz) < span);
    if (m.receiveShadow !== nearIt) m.receiveShadow = nearIt;
  }
  return true;
}

// ---- 4. the sea -----------------------------------------------------------------------------------------------------
function lookMatWaterBuild() {
  const W = TUNE.lookMat.water, H = W.shore, f = v => (+v).toFixed(4);
  const U = {
    lmTime: { value: 0 }, lmWN: { value: waterNormalTex },
    lmHor: { value: new THREE.Color() }, lmMid: { value: new THREE.Color() }, lmTop: { value: new THREE.Color() },
    lmSkyP: { value: new THREE.Vector4(0.55, 0.3, 0, 0) },            // the dome's exponent and middle
    lmSunDir: { value: new THREE.Vector3(0, 1, 0) }, lmSunCol: { value: new THREE.Color() },
    lmDeep: { value: new THREE.Color() }, lmShallow: { value: new THREE.Color() }, lmFoam: { value: new THREE.Color() },
    lmRipple: { value: W.ripple }, lmLight: { value: 1 },
    lmShore: { value: null }, lmShoreRect: { value: new THREE.Vector4(0, 0, 1, 0) },   // centre x, z, 1/size, on
    lmBoat: { value: new THREE.Vector4() }, lmWake: { value: 0 },
  };
  const mat = new THREE.MeshPhongMaterial({ color: TUNE.water.color, flatShading: false, shininess: 0, specular: 0x000000,
    polygonOffset: waterMat.polygonOffset, polygonOffsetFactor: waterMat.polygonOffsetFactor, polygonOffsetUnits: waterMat.polygonOffsetUnits });   // the game's sea, to the depth buffer
  mat.polygonOffset = true; mat.polygonOffsetFactor = -2; mat.polygonOffsetUnits = -2;   // (the sea's own; look.js keeps them off)
  mat.userData.lookMatWater = true;
  mat.userData.uniforms = U;
  const wave = (i) => `texture2D( lmWN, p * ${f(1 / W.waves[i][0])} + lmTime * vec2( ${f(W.waves[i][1] / W.waves[i][0])}, ${f(W.waves[i][2] / W.waves[i][0])} ) ).xyz * 2.0 - 1.0`;
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 lmWPos;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nlmWPos = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", `#include <common>
        varying vec3 lmWPos;
        uniform float lmTime; uniform sampler2D lmWN; uniform sampler2D lmShore; uniform vec4 lmShoreRect;
        uniform vec3 lmHor; uniform vec3 lmMid; uniform vec3 lmTop; uniform vec4 lmSkyP;
        uniform vec3 lmSunDir; uniform vec3 lmSunCol; uniform vec3 lmDeep; uniform vec3 lmShallow; uniform vec3 lmFoam;
        uniform float lmRipple; uniform float lmLight; uniform vec4 lmBoat; uniform float lmWake;`)
      .replace("#include <shadowmap_pars_fragment>", "#include <shadowmap_pars_fragment>\n#include <shadowmask_pars_fragment>")
      .replace("#include <envmap_fragment>", `
        {
          vec2 p = lmWPos.xz;
          vec3 toEye = cameraPosition - lmWPos;
          float dist = length( toEye );
          vec3 V = toEye / dist;
          // three trains of ripple, in world space, each drifting its own way
          vec3 n1 = ${wave(0)};
          vec3 n2 = ${wave(1)};
          vec3 n3 = ${wave(2)};
          float farF = mix( 1.0, ${f(W.rippleFarAmt)}, smoothstep( ${f(W.rippleFar[0])}, ${f(W.rippleFar[1])}, dist ) );
          vec2 slope = ( n1.xy * ${f(W.waves[0][3])} + n2.xy * ${f(W.waves[1][3])} + n3.xy * ${f(W.waves[2][3])} * farF ) * lmRipple * farF;
          vec3 N = normalize( vec3( slope.x, 1.0, slope.y ) );
          float ndv = max( dot( N, V ), 0.0 );
          float fres = ${f(W.f0)} + ${f(1 - W.f0)} * pow( 1.0 - ndv, ${f(W.fresnelPow)} );
          vec3 R = reflect( -V, N ); R.y = abs( R.y );
          // the look sky, mirrored: the dome's own three colours
          float st = pow( R.y, lmSkyP.x );
          vec3 sky = mix( mix( lmHor, lmMid, smoothstep( 0.0, lmSkyP.y, st ) ), lmTop, smoothstep( lmSkyP.y, 1.0, st ) );
          // the bed: metres of water over it, from the baked texture round him (deep where it does not reach)
          vec2 suv = ( p - lmShoreRect.xy ) * lmShoreRect.z + 0.5;
          vec2 edge = min( suv, 1.0 - suv );
          float inS = lmShoreRect.w * smoothstep( 0.0, 0.08, min( edge.x, edge.y ) );
          float depth = mix( ${f(H.reach)}, ( texture2D( lmShore, suv ).r - 0.5 ) * ${f(2 * H.reach)}, inS );   // metres out from the land
          float shallow = 1.0 - smoothstep( 0.0, ${f(W.shallowWidth)}, depth );
          vec3 body = mix( lmDeep, lmShallow, shallow * shallow ) * lmLight;
          vec3 col = mix( body, sky, fres * ${f(W.reflect)} );
          // his shadow on the sea
          float shade = mix( 1.0, getShadowMask(), ${f(W.shadow)} );
          // the sun: a tight glitter off the ripple, and the broad path under it
          float sd = max( dot( R, lmSunDir ), 0.0 );
          col += lmSunCol * ( ${f(W.glitter)} * pow( sd, ${f(W.glitterExp)} ) + ${f(W.sunPath)} * pow( sd, ${f(W.sunPathExp)} ) ) * shade;
          // foam: at the shore (a soft edge and a lapping band running in), the open sea's whitecaps, his wake
          float grain = n3.x * 0.5 + 0.5, lump = n2.y * 0.5 + 0.5;
          float shoreF = ( 1.0 - smoothstep( ${f(W.foamWidth * 0.35)}, ${f(W.foamWidth)}, depth + ( lump - 0.5 ) * ${f(W.foamWidth * 0.8)} ) ) * inS;
          float lap = smoothstep( 0.62, 0.97, sin( depth * ${f(6.2832 / W.lap[0])} + lmTime * ${f(6.2832 * W.lap[1])} + lump * 5.0 ) * 0.5 + 0.5 ) * ${f(W.lap[2])}
                    * ( 1.0 - smoothstep( ${f(W.foamWidth)}, ${f(W.foamWidth + W.lap[0] * 2.2)}, depth ) ) * inS;
          float foam = clamp( shoreF * ( 0.7 + 0.6 * grain ) + lap * ( 0.35 + 0.65 * grain ), 0.0, 1.0 );
          float crest = smoothstep( 0.62, 0.9, n1.x * 0.5 + 0.5 + ( n2.y * 0.5 ) * 0.6 ) * smoothstep( 0.5, 0.8, grain ) * ${f(W.crest)} * farF;
          vec2 rel = p - lmBoat.xy;
          float along = -dot( rel, lmBoat.zw ), lat = abs( dot( rel, vec2( -lmBoat.w, lmBoat.z ) ) );
          float ww = ${f(W.wake.width)} + max( along, 0.0 ) * ${f(W.wake.spread)};
          float wfade = smoothstep( ${f(W.wake.from)}, ${f(W.wake.from + 4)}, along ) * ( 1.0 - smoothstep( ${f(W.wake.len * 0.35)}, ${f(W.wake.len)}, along ) );
          float arms = smoothstep( ww * 0.45, ww * 0.8, lat + ( lump - 0.5 ) * ww * 0.35 ) * ( 1.0 - smoothstep( ww * 0.84, ww * 1.08, lat + ( lump - 0.5 ) * ww * 0.35 ) );
          float churn = ( 1.0 - smoothstep( 0.0, ww * 0.6, lat ) ) * ( 1.0 - smoothstep( ${f(W.wake.from + 4)}, ${f(W.wake.len * 0.45)}, along ) );
          float wake = wfade * clamp( arms * ( 0.25 + 1.2 * grain ) + churn * smoothstep( 0.35, 0.75, grain * 0.6 + lump * 0.5 ), 0.0, 1.0 ) * lmWake;
          foam = clamp( max( foam, max( crest, wake ) ), 0.0, 1.0 ) * ${f(W.foam)};
          col = mix( col, lmFoam * ( 0.55 + 0.45 * lmLight ), foam );
          outgoingLight = col * shade;
        }`);
  };
  return mat;
}
function lookMatShoreBuild() {
  const H = TUNE.lookMat.water.shore, n = H.res;
  const mk = () => new Uint8Array(n * n);
  const tex = new THREE.DataTexture(mk(), n, n, THREE.LuminanceFormat);
  tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.generateMipmaps = false;
  return { tex, back: mk(), cx: 0, cz: 0, has: false, row: -1, bx: 0, bz: 0, lat: null, lx: 0, lz: 0, ln: 0 };
}
// the bed's depth round him, a few rows a frame into the back buffer, then swapped in whole (never a half-baked map)
function lookMatShoreStep(all) {
  const S = lookMat.shore, H = TUNE.lookMat.water.shore, n = H.res, cell = H.size / n;
  // the ground AS THE CHUNKS DRAW IT (the same lattice and diagonal as buildChunk and city.js's terrainMeshY): the
  // shore he sees is where that mesh meets the sea, up to a lattice step from where terrainEff itself crosses it.
  // So the lattice's heights over the window first (terrainEff once per lattice point), then each texel off them.
  const cs = TUNE.chunkSize, step = cs / TUNE.chunkSegments;
  // a jump (a spawn, another vehicle, a reset): he is outside what the map covers, so the whole of it at once --
  // a few rows a frame would leave him without a shore for a second -- and a bake begun for where he was is dropped
  const dC = Math.hypot(state.x - S.cx, state.z - S.cz), jumped = !S.has || dC > H.size * H.jump;
  if (S.row >= 0 && Math.hypot(state.x - S.bx, state.z - S.bz) > H.size * H.jump) S.row = -1;
  if (S.row < 0) {
    if (S.has && dC <= H.move) return;
    S.row = 0; S.bx = Math.round(state.x / cell) * cell; S.bz = Math.round(state.z / cell) * cell;
    S.lx = Math.floor((S.bx - H.size / 2 + cs / 2) / step); S.lz = Math.floor((S.bz - H.size / 2 + cs / 2) / step);
    S.ln = Math.ceil(H.size / step) + 2;
    if (!S.lat || S.lat.length !== S.ln * S.ln) S.lat = new Float32Array(S.ln * S.ln);
  }
  const ln = S.ln, whole = all || jumped, wl = TUNE.waterLevel;
  let budget = whole ? 1e9 : H.rows;
  for (; budget > 0 && S.row < ln; budget--, S.row++) {
    const z = (S.lz + S.row) * step - cs / 2, o = S.row * ln;
    for (let i = 0; i < ln; i++) S.lat[o + i] = terrainEff((S.lx + i) * step - cs / 2, z);
  }
  const x0 = S.bx - H.size / 2 + cell / 2, z0 = S.bz - H.size / 2 + cell / 2, lat = S.lat;
  for (budget *= 4; budget > 0 && S.row >= ln && S.row < ln + n; budget--, S.row++) {
    const r = S.row - ln, o = r * n;
    const gz = (z0 + r * cell + cs / 2) / step - S.lz, iz = Math.floor(gz), fz = gz - iz;
    for (let i = 0; i < n; i++) {
      const gx = (x0 + i * cell + cs / 2) / step - S.lx, ix = Math.floor(gx), fx = gx - ix, k = iz * ln + ix;
      const hb = lat[k + ln], hd = lat[k + 1];
      const h = fx + fz <= 1 ? lat[k] + (hd - lat[k]) * fx + (hb - lat[k]) * fz : lat[k + ln + 1] + (hb - lat[k + ln + 1]) * (1 - fx) + (hd - lat[k + ln + 1]) * (1 - fz);
      S.back[o + i] = clamp(Math.round((0.5 + (wl - h) / (2 * H.range)) * 255), 0, 255);
    }
  }
  if (S.row >= ln + n) {
    // blurred each way (a box of `blur` texels, twice: near enough a gaussian), then swapped in whole
    const B = H.blur, tmp = S.tmp || (S.tmp = new Float32Array(n * n)), src = S.back;
    for (let pass = 0; pass < 2 && B > 0; pass++) {
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let a = 0; for (let k = -B; k <= B; k++) a += src[y * n + Math.min(n - 1, Math.max(0, x + k))]; tmp[y * n + x] = a / (2 * B + 1); }
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let a = 0; for (let k = -B; k <= B; k++) a += tmp[Math.min(n - 1, Math.max(0, y + k)) * n + x]; src[y * n + x] = a / (2 * B + 1); }
    }
    const img = S.tex.image.data; S.tex.image.data = S.back; S.back = img;
    S.tex.needsUpdate = true; S.cx = S.bx; S.cz = S.bz; S.has = true; S.row = -1;
  }
}
function lookMatWater() {
  const S = lookMat, W = TUNE.lookMat.water;
  if (!S.water) vkQuiet(0, () => { S.water = lookMatWaterBuild(); S.shore = lookMatShoreBuild(); });
  if (waterMesh.material !== S.water) { waterMesh.material = S.water; S.waterOn = true; }
  waterMesh.receiveShadow = true;
  if (!waterMesh.visible) return;
  lookMatShoreStep(false);
  const U = S.water.userData.uniforms, K = skyMat.uniforms, H = W.shore;
  U.lmTime.value = waterClock;
  U.lmHor.value.copy(K.horizonColor.value); U.lmTop.value.copy(K.topColor.value);
  U.lmMid.value.copy(K.midColor ? K.midColor.value : lookMatC.a.copy(K.horizonColor.value).lerp(K.topColor.value, 0.5));
  U.lmSkyP.value.set(K.exponent.value, K.midAt ? K.midAt.value : 0.3, 0, 0);
  const L = lookMatLight();
  U.lmLight.value = Math.min(L, 1.15);
  U.lmSunDir.value.copy(sunDir);
  U.lmSunCol.value.copy(sunLight.color).multiplyScalar(Math.min(1.2, sunLight.intensity) * (1 - clamp(Math.max(state.rainF || 0, state.snowF || 0), 0, 1) * 0.8));
  U.lmDeep.value.setHex(W.deep); U.lmShallow.value.setHex(W.shallow); U.lmFoam.value.setHex(TUNE.water.foamColor);
  // ripple eases off with the eye's height, as the game's own does (TUNE.water.normalFade): no static from the air
  const agl = Math.abs(camera.position.y - TUNE.waterLevel);
  U.lmRipple.value = W.ripple * (1 - 0.8 * smoothstep(TUNE.water.normalFade[0], TUNE.water.normalFade[1], agl));
  U.lmShore.value = S.shore.tex;
  U.lmShoreRect.value.set(S.shore.cx, S.shore.cz, 1 / H.size, S.shore.has ? 1 : 0);
  const boatOn = state.vp && state.vp.boat && !state.exploding;
  U.lmBoat.value.set(state.x, state.z, -Math.sin(state.heading), -Math.cos(state.heading));
  U.lmWake.value = boatOn ? W.wake.amt * clamp(state.speed / ((TUNE.boat.cruise || 30) * W.wake.full), 0, 1) : 0;
}
function lookMatWaterOff() {
  const S = lookMat;
  if (!S.waterOn) return;
  S.waterOn = false;
  if (waterMesh.material === S.water) waterMesh.material = waterMat;
  waterMesh.receiveShadow = false;
}

// ---- the frame (from look.js lookRender, before anything is drawn) ---------------------------------------------------
function lookMatFrame() {
  const S = lookMat;
  S.frame++;
  const tone = lookMatWants("tone");
  if (tone !== S.tone) {
    S.tone = tone;
    renderer.toneMapping = tone ? THREE.CustomToneMapping : S.tone0[0];
    lookMatRecompile();
  }
  renderer.toneMappingExposure = tone ? TUNE.lookMat.tone.exposure : S.tone0[1];
  const env = lookMatWants("env");
  if (env) lookMatEnv(); else lookMatEnvOff();
  if (typeof vehicleModel !== "undefined" && vehicleModel) lookMatVehicle(vehicleModel, env && !!TUNE.lookMat.veh.on);
  if (lookMatWants("water")) lookMatWater(); else lookMatWaterOff();
}
