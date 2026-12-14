"use strict";
// WORKING RULES -- THE NEW LIGHT IN THE REAL GAME (cockpit/next/, the engine spike; a classic script, loaded after
// main.js on the hidden page only, so it shares the game's one global scope and runs before the first frame)
//
// The showpiece's lighting (cockpit/look/) switched on in his game a part at a time (?lt=a,b,c,d | all), on top of the
// game's own hidden ?look=new path (look.js: no log depth, the far sky in its own pass; lookmat.js: the sky's
// environment map, his vehicle's standard materials, the tight shadow on him, the sea; lookcity.js: New York).
// Nothing in the game's files is edited: this file turns the game's own switches (TUNE.lookMat), wraps lookRender
// (a global function, so main.js's call finds the wrapper) and looks through the scene for materials.
//
//   a  COLOUR + TONE   linear light in the shader (chunks.js), the neutral curve, the two lights rebalanced
//   b  ENVIRONMENT + MATERIALS   the sky's map as everything's ambient light (r187 gives it to Lambert and Phong too);
//      Lambert / Phong turned standard IN PLACE (the same object: the game keeps mutating colours it holds), with
//      the game's shader patches kept working on them (see nextPatched)
//   c  SHADOWS   a second, wide map round the view for buildings, trees and traffic; the tight one stays on him
//   d  FINISHING PASSES   occlusion, bloom, grade, MSAA on a half-float frame (post.js)
// Every number: tune.js (NEXT). The kid rules decide conflicts: unlit things (rings, signals, lamps, paint) come out
// as authored; the game's fog is untouched; bloom is a few percent.
(function () {
  const N = window.__next, P = N.parts, X = N.NEXT, T = N.T;
  const st = N.state = { frames: 0, swept: 0, standard: 0, wrapped: 0, patched: 0, post: null, wide: null, errors: [] };
  const tier = X.tiers[N.q] || X.tiers.med;
  N.tier = tier;

  // ---- fps digits (this page only, ?fps=1): the mean frame time over half a second, in ms -----------------------
  if (N.fps) {
    const el = document.createElement("div");
    el.style.cssText = "position:fixed;left:10px;bottom:8px;z-index:99;font:600 12px/1 ui-monospace,Menlo,monospace;color:rgba(255,255,255,.7);pointer-events:none";
    document.body.appendChild(el);
    let n = 0, t0 = performance.now();
    const tick = () => { requestAnimationFrame(tick); n++; const t = performance.now(); if (t - t0 > 500) { el.textContent = (n * 1000 / (t - t0)).toFixed(0) + "  " + ((t - t0) / n).toFixed(1); n = 0; t0 = t; } };
    requestAnimationFrame(tick);
  }
  if (!N.anyLight) { N.ready = true; return; }
  if (!LOOK.isNew) { N.error = "the new light needs look=new"; return; }

  // ---- a. colour + tone --------------------------------------------------------------------------------------------
  if (P.a) {
    // lookmat.js's own display-space curve off; its per-frame upkeep then writes tone0 to the renderer
    TUNE.lookMat.tone.on = false;
    lookMat.tone = false;
    lookMat.tone0 = P.d ? [T.NoToneMapping, 1] : [T.NeutralToneMapping, X.tone.exposure];
    renderer.toneMapping = lookMat.tone0[0]; renderer.toneMappingExposure = lookMat.tone0[1];
    renderer.outputColorSpace = P.d ? T.LinearSRGBColorSpace : T.SRGBColorSpace;
  }

  // ---- b. the environment ------------------------------------------------------------------------------------------
  if (P.b) {
    if (P.a) {   // lookmat.js cut the environment's lighting share for the game's gamma-space light: here it IS the ambient
      T.ShaderChunk.envmap_physical_pars_fragment = N.chunks0.envmap_physical_pars_fragment.replace(
        "return PI * envMapColor.rgb * envMapIntensity;",
        // (the game's sky is a saturated display blue: as the only ambient it turned every shadow blue. Part of it is
        // taken toward its own grey, and warmed, before it lights)
        "vec3 ne = envMapColor.rgb; ne = mix( vec3( dot( ne, vec3( 0.2126, 0.7152, 0.0722 ) ) ), ne, " + (+X.light.envSat).toFixed(4) + " ) * vec3( " + X.light.envTint.map(v => (+v).toFixed(4)).join(", ") + " ); return PI * ne * envMapIntensity * " + (+X.light.envDiffuse).toFixed(4) + ";");
    }
    scene.environmentIntensity = P.a ? X.light.envIntensity : X.light.envIntensityLegacy;
    // lookmat.js's map carries a sun 36 times its glow, as a softbox for the paint's hot spot: as AMBIENT light that is
    // a second sun. Under the linear light the map's sun is a glint only.
    if (P.a) { TUNE.lookMat.env.sun = X.light.envSun; TUNE.lookMat.env.glow = X.light.envGlow; }
    // ... and his vehicle's paint mirrors a sky that is now light, not a display colour: the table's strengths eased
    if (P.a) for (const k of ["glass", "tyre", "metal", "paint"]) TUNE.lookMat.veh[k].env *= X.light.vehEnv;
    if (P.a) TUNE.lookMat.veh.glbEnv *= X.light.vehEnv;
  }

  // ---- materials: one look through the scene, repeated as the world builds ------------------------------------------
  const seen = new WeakSet(), G = (P.a && P.d ? 1 / X.tone.exposure : 1).toFixed(5), GAMMA = (+X.tone.gamma).toFixed(3);
  const own = (m, k) => Object.prototype.hasOwnProperty.call(m, k);

  // a game shader patch (art.js, lookcity.js, vehiclekit.js, lookmat.js's sea) on a material this file has changed
  function nextPatched(m) {
    const patch = m.onBeforeCompile, key0 = own(m, "customProgramCacheKey") ? m.customProgramCacheKey : null;
    m.onBeforeCompile = function (sh, r) {
      // the patches write after Lambert / Phong's <specularmap_fragment>; the standard shader has none: give it one
      if (this.isMeshStandardMaterial && !sh.fragmentShader.includes("#include <specularmap_fragment>"))
        sh.fragmentShader = sh.fragmentShader.replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n#include <specularmap_fragment>");
      patch.call(this, sh, r);
      // lookmat.js's sea writes its own finished colour (display) in place of Phong's: to linear, like an unlit thing
      if (P.a && sh.fragmentShader.includes("lmWPos"))
        sh.fragmentShader = sh.fragmentShader.replace("#include <opaque_fragment>", "outgoingLight = nextLin( outgoingLight ) * NEXT_G;\n#include <opaque_fragment>");
    };
    m.customProgramCacheKey = function () { return "next:" + (this.isMeshStandardMaterial ? "std:" : "") + (key0 ? key0.call(this) : patch.toString()); };
    st.patched++;
  }

  // Lambert / Phong -> standard, the same object (every reference the game holds stays good)
  function nextStandard(m) {
    const M = X.mat, phong = m.isMeshPhongMaterial;
    let rough = M.lambertRough, metal = 0;
    if (phong) {
      rough = Math.min(M.phongRough[1], Math.max(M.phongRough[0], 1 - (m.shininess || 0) / M.shinyOver));
      const s = m.specular; if (s && (s.r * 0.299 + s.g * 0.587 + s.b * 0.114) > M.metalSpecular) metal = M.metal;
    }
    m.userData.nextWas = m.type;
    m.isMeshLambertMaterial = false; m.isMeshPhongMaterial = false; m.isMeshStandardMaterial = true;
    m.type = "MeshStandardMaterial";
    m.defines = Object.assign({ STANDARD: "" }, m.defines || {});
    m.roughness = rough; m.metalness = metal; m.envMapIntensity = M.envMapIntensity;
    for (const k of ["roughnessMap", "metalnessMap", "normalMap", "bumpMap", "displacementMap", "aoMap", "lightMap", "alphaMap", "envMap"]) if (m[k] === undefined) m[k] = null;
    if (!m.normalScale) m.normalScale = new T.Vector2(1, 1);
    if (m.aoMapIntensity === undefined) m.aoMapIntensity = 1;
    if (m.lightMapIntensity === undefined) m.lightMapIntensity = 1;
    if (m.bumpScale === undefined) m.bumpScale = 1;
    if (m.displacementScale === undefined) { m.displacementScale = 1; m.displacementBias = 0; }
    if (!m.envMapRotation) m.envMapRotation = new T.Euler();
    if (m.normalMapType === undefined) m.normalMapType = T.TangentSpaceNormalMap;
    st.standard++;
  }

  // a custom ShaderMaterial writes display colours: under the finishing passes they go to linear, like an unlit thing
  function nextShader(m) {
    if (m.fragmentShader.includes("nextMain")) return false;
    if (!/void\s+main\s*\(\s*(void)?\s*\)/.test(m.fragmentShader)) return false;
    m.fragmentShader = m.fragmentShader.replace(/void\s+main\s*\(\s*(void)?\s*\)/, "void nextMain()") +
      `\nvoid main() { nextMain(); vec3 nc = max( gl_FragColor.rgb, vec3( 0.0 ) ); gl_FragColor.rgb = pow( min( nc, vec3( 1.0 ) ), vec3( ${GAMMA} ) ) * max( nc, vec3( 1.0 ) ) * ${G}; }\n`;
    m.defines = Object.assign({}, m.defines || {}, { NEXT_RAW: "" });
    m.needsUpdate = true;
    st.wrapped++;
    return true;
  }

  function sweep() {
    st.swept++;
    const ground = new Set();
    if (typeof chunks !== "undefined") for (const c of chunks.values()) ground.add(c);
    const sea = typeof waterMesh !== "undefined" ? waterMesh : null;
    const reach = tier.standard;
    scene.traverse(o => {
      const mm = o.material;
      if (!mm) return;
      for (const m of Array.isArray(mm) ? mm : [mm]) {
        if (!m) continue;
        if (m.isShaderMaterial) { if (P.a && P.d) nextShader(m); continue; }
        if (seen.has(m)) continue;
        seen.add(m);
        let touched = false;
        const lit = m.isMeshLambertMaterial || m.isMeshPhongMaterial;
        const isSea = o === sea || (own(m, "onBeforeCompile") && /lmWPos/.test(String(m.onBeforeCompile)));
        if (P.b && lit && !isSea && reach !== "vehicle" && (reach === "all" || !ground.has(o))) { nextStandard(m); touched = true; }
        if (own(m, "onBeforeCompile") && (touched || P.a)) { nextPatched(m); touched = true; }
        if (touched) m.needsUpdate = true;
      }
    });
  }

  // ---- c. shadows ---------------------------------------------------------------------------------------------------
  let wide = null;
  const wv = new T.Vector3();
  if (P.c) {
    const S = X.shadow;
    renderer.shadowMap.type = T.PCFShadowMap;
    TUNE.light.shadow.mapSize = tier.shadowHero;            // (lookmat.js sizes its texel snap and bias from this)
    sunLight.shadow.mapSize.set(tier.shadowHero, tier.shadowHero);
    TUNE.lookMat.shadow.soft = S.heroSoft;
    wide = st.wide = new THREE.DirectionalLight(0xffffff, S.intensity);   // (the game's THREE: look.js puts lights on both layers)
    wide.castShadow = true;
    wide.shadow.mapSize.set(tier.shadowWide, tier.shadowWide);
    const c = wide.shadow.camera; c.left = -S.wide; c.right = S.wide; c.top = S.wide; c.bottom = -S.wide; c.near = 1; c.far = S.wideDepth; c.updateProjectionMatrix();
    wide.shadow.bias = S.wideBias; wide.shadow.normalBias = S.wideNormalBias; wide.shadow.radius = S.wideSoft;
    scene.add(wide); scene.add(wide.target);
    // more things worth a shadow now that a map reaches them
    for (const o of [typeof trunkInst !== "undefined" && trunkInst, typeof canopyInst !== "undefined" && canopyInst, typeof buildingInst !== "undefined" && buildingInst]) if (o) o.castShadow = true;
  }
  function wideFollow() {
    const S = X.shadow, R = S.wide, texel = R * 2 / tier.shadowWide;
    wide.castShadow = sunLight.castShadow;
    camera.getWorldDirection(wv);
    wv.y = 0; if (wv.lengthSq() > 1e-6) wv.normalize();
    const fx = camera.position.x + wv.x * R * S.wideAhead, fz = camera.position.z + wv.z * R * S.wideAhead, fy = state.y;
    wide.target.position.set(Math.round(fx / texel) * texel, Math.round(fy / texel) * texel, Math.round(fz / texel) * texel);
    wide.position.copy(wide.target.position).addScaledVector(sunDir, S.wideDepth * 0.5);
    wide.target.updateMatrixWorld(); wide.updateMatrixWorld();
    // the ground under the wide box takes shadows (lookmat.js has just switched on only the chunks round him)
    const span = R + TUNE.chunkSize, tx = wide.target.position.x, tz = wide.target.position.z;
    for (const m of chunks.values()) if (!m.receiveShadow && Math.abs(m.position.x - tx) < span && Math.abs(m.position.z - tz) < span) m.receiveShadow = true;
  }

  // ---- the two lights, rebalanced (the game writes them every update; a draw with no update must not compound) -----
  function gain(light, g, key) {
    if (st[key] === light.intensity) return;
    light.intensity *= g; st[key] = light.intensity;
  }

  // ---- d. the finishing passes --------------------------------------------------------------------------------------
  let post = null;
  if (P.d) post = st.post = N.makePost(T, renderer, X, P.a);
  const size = new T.Vector2(), setRT = renderer.setRenderTarget;
  function postSize() {
    renderer.getDrawingBufferSize(size);
    const [w, h] = post.size;
    if (w !== size.x || h !== size.y) post.resize(size.x, size.y, { ao: tier.ao, aoScale: tier.aoScale, bloomScale: tier.bloomScale, samples: tier.samples });
  }

  // ---- the frame ----------------------------------------------------------------------------------------------------
  function before() {
    st.frames++;
    if (st.frames <= 3 || st.frames % X.mat.sweepEvery === 0) sweep();
    if (P.a) {
      const L = X.light, env = P.b && currentLightEnv() === "earth";
      gain(sunLight, env ? L.sunGainEnv : L.sunGain, "sunI");
      gain(hemiLight, env ? L.hemiGainEnv : L.hemiGain, "hemiI");
    }
    if (wide) wideFollow();
  }
  const lookRender0 = lookRender;
  window.lookRender = function () {
    try { before(); } catch (e) { if (st.errors.length < 5) { st.errors.push(String(e && e.stack || e)); console.error("next: " + e); } }
    if (!post) return lookRender0();
    postSize();
    // whatever the game's frame draws "to the screen" lands in the frame target (lookmat.js's small renders put the
    // target back to null when they finish)
    const frame = post.frame;
    renderer.setRenderTarget = (rt, a, b) => setRT(rt === null ? frame : rt, a, b);
    try { setRT(frame); lookRender0(); } finally { renderer.setRenderTarget = setRT; post.end(camera); }
  };
  N.settle = () => { sweep(); };
  N.sweep = sweep;
  N.ready = true;
})();
