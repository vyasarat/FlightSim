"use strict";
// WORKING RULES -- NEW YORK'S LOOK (v260; ART.md steps 2.5 and 2.8). LIVE in his game (TUNE.lookCity.live) and under
// `?look=new`; `?look=old` is the city as city.js alone draws it. (Where a line below says "behind the param": that.)
//
// The parent, 2026-12-13: the blank box buildings. Under the param New York's blocks are drawn from their own model,
// `models/city-ny-look.glb`, made by the city generator (scripts/city/look_city.py: read its header for what is in
// the file): every wall a grid of real windows between piers and spandrels, a shopfront or a lobby at street level,
// cornices, parapets, and a roof with something on it; pavement trees and lamps, and planted beds in the yards.
//
// UNDER `?look=old` NONE OF THIS RUNS: no fetch, no three.js object, no draw from the random stream. Otherwise (his game):
// - THE LOOK ONLY. The layout, every solid and every tier are citydata.js's, registered by city.js exactly as ever;
//   his crashes, the streets, the traffic and the signals do not know this file exists. Everything added here (roof
//   clutter, trees, lamps, beds) is drawn and is air: nothing is registered with solids.js.
// - city.js loads city-ny.glb and builds the city as it always does, on the stream as it always does. THEN this
//   file swaps New York's meshes for the look's, built on the quiet stream (vkQuiet: three.js draws Math.random for
//   every id). If the look's file is missing or will not parse, nothing is swapped: he has the city as it ships.
// - One geometry, one material, one draw call per building type and variant, instanced, as ever (the row types
//   come in up to three variants; a building takes one by its index). Past TUNE.lookCity.nearDist a building is
//   drawn from its LOD1 -- the tiers, the window grid drawn by the shader on flat bands -- and from afar the whole
//   city is the one merged LOD1 mesh, as in city.js.
// - The file holds one floor of each tier; lcMerge stacks it (`rep`), so a 38-floor tower is a few kilobytes.
// - A building's colour is its own tint from citydata.js, mapped to the look's calmer family
//   (TUNE.lookCity.tints) and varied by its index. A vertex takes `lcCol.a` of the tint: walls all of it, trim a
//   little, the roof clutter none. The brightest, most saturated colours stay his and the things he acts on.
// - Glass is the shader's: each pane its own shade from a hash of its bay, its floor and its building; a few drawn
//   blinds; a few lit warm by day, most by night (art.js's artNight), glowing then; the sky in it at a glancing angle.
// - READABILITY: the trees, lamps and beds fade out (a dither) round the line from the camera to his vehicle
//   (TUNE.lookCity.fadeR), so nothing added here ever stands between him and his car. Trees keep clear of the
//   corners, where the signals stand (look_city.py CLEAR).
// - WHEN (v261, one rule): the swap changes every building on his screen, so it happens only while the picker is open,
//   or before the game's first frame out of the picker -- never under him while he drives or flies. A file that
//   arrives after he has left the picker waits for the next time he opens it (lookCity.out).
// - DOES THE SHADER LINK HERE? (v261; the sea's guard, lookmat.js.) A device that will not link the look's shader would
//   draw no building and keep every solid: an invisible wall. So (1) before the swap each of the look's materials is
//   drawn once into a 4-pixel target, the way the city will wear it (instanced or not), and the programs three.js made
//   are asked whether they linked (lcProbe); (2) after every frame that DREW a mesh of the look, each of its programs
//   not yet asked -- the real scene's own, with its lights, fog and shadows -- is asked once (lcLinked). A failure at
//   either point gives him the city as city.js drew it, drawn and solid, for good (lookCity.undo: the swap undone).
//   A lost context links nothing and is not the shader's fault. To undo after the swap, the old city's meshes are
//   KEPT (their GPU buffers freed, their arrays held; lookCity.kept is the bytes, LC15 prints them).
// Checks: scripts/lookcity_checks.js. Pictures: scripts/lookcity_renders.js.
// ---------------------------------------------------------------------------
// ON in his game (TUNE.lookCity.live) and under ?look=new; ?look=old is the switch that turns it off (the checks'
// and the pictures' "before": the city as city.js alone draws it).
const LC_ON = (() => {
  const q = typeof location !== "undefined" ? location.search : "";
  return !/[?&]look=old(&|$)/.test(q) && (!!TUNE.lookCity.live || LOOK.isNew || /[?&]look=v265(&|$)/.test(q));   // (v271) ?look=v265: the game as v265 shipped it
})();
const lookCity = {
  on: LC_ON,
  state: LC_ON ? "loading" : "off",   // off | loading | ready | failed
  waited: 0, late: false,             // seconds waited for the file; late: he has started in the city as it ships
  fadeR: 0, fadeT: 0, typeOf: [],
  buf: null, sets: null, deco: [], shadow: [], error: null,
  out: false,                         // the game has run a frame out of the picker: from then on the swap waits for the picker
  undo: null, kept: 0, drew: false, seen: null,   // the swap's undo and the bytes kept for it; a mesh of the look was drawn last frame; the programs already asked
  forceBad: null, probing: false,     // lookcity_checks only: "probe" | "scene" breaks the shader there (LC15)
  uniforms: { lcCar: { value: new THREE.Vector3() }, lcFadeR: { value: 0 }, lcSkyGlow: { value: 0 }, lcLit: { value: new THREE.Vector3() },
              lcWarm: { value: new THREE.Color() }, lcBlind: { value: new THREE.Color() } },
};

const LC_VERT_PARS = `
attribute vec4 lcCol;
attribute vec4 lcA;
#ifdef LC_MERGED
attribute vec3 lcTint;
#endif
varying vec3 vLcCol;
varying vec3 vLcTint;
varying vec3 vLcW;
varying vec3 vLcP;
flat varying vec4 vLcA;
`;
const LC_VERT_MAIN = `
{
  vec3 lt = vec3(1.0);
  #ifdef USE_INSTANCING_COLOR
    lt = instanceColor;
  #endif
  #ifdef LC_MERGED
    lt = lcTint;
  #endif
  vLcTint = lt;
  vLcCol = lcCol.rgb * mix(vec3(1.0), lt, lcCol.a);
  vec4 aw = vec4(transformed, 1.0);
  mat3 ar = mat3(modelMatrix);
  float inst = 0.0;
  #ifdef USE_INSTANCING
    aw = instanceMatrix * aw;
    ar = ar * mat3(instanceMatrix);
    inst = fract(dot(instanceMatrix[3].xz, vec2(0.1731, 0.7193)));
  #endif
  vLcW = (modelMatrix * aw).xyz;
  vLcP = ar * transformed;
  vLcA = vec4(lcA.xyz, inst);
}
`;
const LC_FRAG_PARS = (LOOK.isNew ? "#define LC_DUSK\n" + LK_ATMO_GLSL : "") + `
uniform highp sampler2DArray artDetail;
uniform float artOn;
uniform vec4 artDetailInfo[16];
uniform vec2 artDetailFade;
uniform float artNight;
uniform vec3 artSkyTop;
uniform vec3 artSkyLow;
uniform vec3 lcCar;
uniform float lcFadeR;
uniform float lcSkyGlow;
uniform vec3 lcLit;
uniform vec3 lcWarm;
uniform vec3 lcBlind;
varying vec3 vLcCol;
varying vec3 vLcTint;
varying vec3 vLcW;
varying vec3 vLcP;
flat varying vec4 vLcA;
float lcHash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
`;
// in place of three's <color_fragment>: the vertex colour (the building's tint already in it), then the glass
const LC_FRAG_COLOR_SRC = `
float lcGlass = 0.0, lcFrame = 0.0, lcSt = 0.0, lcFar = 0.0;
{
  #ifdef LC_FADE
  {
    vec3 pa = vLcW - cameraPosition, ba = lcCar - cameraPosition;
    float hh = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-3), 0.0, 1.0);
    float dd = length(pa - ba * hh);
    float dz = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    if (dd < lcFadeR * (1.0 + 0.4 * dz)) discard;
  }
  #endif
  vec3 col = vLcCol;
  float kind = vLcA.x;
  vec3 an = normalize(cross(dFdx(vLcW), dFdy(vLcW)));
  vec2 at = normalize(vec2(-an.z, an.x) + 1e-5);
  float fl = floor(vLcP.y / 3.5 + 0.02);
  float h = 0.0;
  if (kind > 2.5 && kind < 3.5) {
    // a band of glazing: the bays are cut here. code: the style (how much of a bay is window), and whether the
    // bays' lines fall on the wall's middle (an even count) or half a bay off it
    float code = vLcA.z - 240.0;
    float odd = mod(code, 2.0), st = floor(code * 0.5);
    float c = dot(vLcP.xz, at) / 3.0 + odd * 0.5;
    float f = abs(fract(c) - 0.5) * 2.0;
    float frac = st < 0.5 ? 0.47 : st < 1.5 ? 0.76 : st < 2.5 ? 0.93 : st < 3.5 ? 0.965 : 2.0;
    float aa = fwidth(c) * 2.0 + 1e-4;
    lcGlass = 1.0 - smoothstep(frac - aa, frac + aa, f);
    h = lcHash(vec3(floor(c), fl, vLcA.w * 61.0 + 3.0));
    // a far model's wall is one strip: the floors are cut here too (the detail slot says so, look_city.py D_ROWS)
    float row = 1.0;
    if (vLcA.y > 150.0) { float fr = fract(vLcP.y / 3.5); row = step(st > 0.5 && st < 1.5 ? 0.4 : 0.2857, fr) * (st < 0.5 ? 1.0 - step(0.8286, fr) : 1.0); }
    vec3 wc = st < 1.5 ? vLcTint * 0.96 : mix(vec3(0.78), vLcTint, 0.35);
    if (row < 0.5 && st > 2.5) wc = vLcTint;
    // a tower's bands and piers are near its glass in tone: windows, not stripes or a checkerboard
    if (st > 0.5) wc = mix(wc, col, st < 1.5 ? 0.35 : 0.5);
    lcGlass *= row;
    // far off a bay is a pixel or less: the grid would shimmer, so it fades to the share of the wall that is glass
    float rows = vLcA.y > 150.0 ? 1.0 : 0.0;
    lcFar = smoothstep(0.2, 0.5, max(fwidth(c), fwidth(vLcP.y / 3.5) * rows));
    float cover = min(frac, 1.0) * mix(1.0, st < 0.5 ? 0.543 : st < 1.5 ? 0.6 : 0.714, rows);
    lcGlass = mix(lcGlass, cover, lcFar);
    h = mix(h, 0.5, lcFar);
    col = mix(wc, col, lcGlass);
    lcSt = st;
    if (st < 0.5) {
      float fv = fract(vLcP.y / 3.5);
      lcFrame = (1.0 - lcFar) * lcGlass * max(max(smoothstep(frac - 0.11, frac - 0.09, f), 1.0 - step(0.014, abs(fv - 0.55))), max(step(fv, 0.3), step(0.795, fv)));
    }
  } else if (kind > 0.5 && kind < 2.5) {
    lcGlass = 1.0;
    h = lcHash(vec3(vLcA.z, fl, vLcA.w * 61.0));
  }
  if (lcGlass > 0.0) {
    float h2 = fract(h * 7.31), h3 = fract(h * 23.7);
    float var = lcSt > 1.5 ? 0.12 : 0.26;
    vec3 pane = col * (1.0 - var * 0.5 + var * h);
    pane = mix(pane, lcBlind, step(lcSt > 1.5 ? 0.95 : 0.86, h2) * 0.45 * (1.0 - lcFar));
    float litP = kind > 1.5 && kind < 2.5 ? mix(lcLit.z, 0.9, artNight) : mix(lcLit.x, lcLit.y, artNight);
    float lit = mix(step(1.0 - litP, h3), litP, lcFar);
    vec3 lcWin = lcWarm * (0.85 + 0.2 * h);
    vec3 lcWinG = lcWarm;   // (v265) the glow's colour: without the param the warm colour itself, exactly as v263 drew it
    float lcWinE = mix(0.1, 0.95, artNight), lcSkyD = 1.0 - artNight * 0.85, lcSkyP = 0.45;
    #ifdef LC_DUSK
      LC_DUSK_WINDOWS
      lcWinG = lcWin;   // (the dusk's windows glow in their own colours)
    #endif
    pane = mix(pane, lcWin, lit * mix(0.7, 0.95, artNight));
    vec3 av = normalize(cameraPosition - vLcW);
    vec3 rr = reflect(-av, an);
    float fres = 0.22 + 0.78 * pow(1.0 - abs(dot(av, an)), 3.0);
    vec3 sky = rr.y > 0.0 ? mix(artSkyLow, artSkyTop, sqrt(rr.y)) : artSkyLow * 0.55;
    #ifdef LC_DUSK
      LC_DUSK_GLASS
    #endif
    float skyK = fres * (1.0 - lit) * lcSkyD;
    pane = mix(pane, sky, skyK * lcSkyP);
    totalEmissiveRadiance += sky * skyK * lcSkyGlow * lcGlass * (1.0 - lcFrame);
    totalEmissiveRadiance += lcWinG * lit * lcGlass * (1.0 - lcFrame) * lcWinE;
    col = mix(col, pane, lcGlass);
    col = mix(col, lcBlind * 0.97, lcFrame);
  }
  // the grain, close up (art.js's detail atlas): luminance only, never on glass
  if (artOn > 0.0 && vLcA.y < 20.0 && lcGlass < 0.5) {
    vec4 dinf = artDetailInfo[int(vLcA.y + 0.5)];
    vec2 mw = abs(an.y) > 0.7 ? vLcW.xz : vec2(dot(vLcP.xz, at), vLcP.y);
    float dl = dot(texture(artDetail, vec3(mw / dinf.y, dinf.x)).rgb, vec3(0.299, 0.587, 0.114)) / max(dinf.w, 0.05);
    float dk = artOn * dinf.z * (1.0 - smoothstep(artDetailFade.x, artDetailFade.y, distance(vLcW, cameraPosition)));
    col *= max(0.0, 1.0 + (dl - 1.0) * dk);
  }
  #ifdef LC_DUSK
    LC_DUSK_WALL
  #endif
  diffuseColor.rgb *= col;
}
`;
const LC_FRAG_COLOR = LOOK.isNew ? lookDuskSplice(LC_FRAG_COLOR_SRC) : LC_FRAG_COLOR_SRC;   // (v263) ?look=new: the dusk's windows (lookdusk.js); else the marked places are inside `#ifdef LC_DUSK`, never compiled

function lcOnBeforeCompile(shader) {
  Object.assign(shader.uniforms, lookCity.uniforms, {
    artDetail: art.shared.artDetail, artOn: art.shared.artOn, artDetailInfo: art.shared.artDetailInfo,
    artDetailFade: art.shared.artDetailFade, artNight: art.shared.artNight, artSkyTop: art.shared.artSkyTop, artSkyLow: art.shared.artSkyLow,
  });
  shader.vertexShader = shader.vertexShader
    .replace("#include <common>", "#include <common>\n" + LC_VERT_PARS)
    .replace("#include <project_vertex>", "#include <project_vertex>\n" + LC_VERT_MAIN);
  shader.fragmentShader = shader.fragmentShader
    .replace("#include <common>", "#include <common>\n" + LC_FRAG_PARS)
    .replace("#include <color_fragment>", LC_FRAG_COLOR)
    .replace("#include <specularmap_fragment>", "#include <specularmap_fragment>\nspecularStrength *= mix(0.1, 1.0, lcGlass);");
  if (lcForced()) shader.fragmentShader += "\n#error lookcity_checks: the forced failure\n";
}
// (lookcity_checks LC15) the shader broken on purpose: in the probe ("probe"), or only as the real scene compiles it ("scene")
function lcForced() { return lookCity.forceBad === "probe" || (lookCity.forceBad === "scene" && !lookCity.probing); }

// the look's material: flat walls that take the building's tint, glass the shader works. defs: LC_MERGED (the far
// mesh: the tint is a vertex attribute), LC_FADE (the street dressing: it fades round the line to his vehicle)
function lcMaterial(defs) {
  const m = new THREE.MeshPhongMaterial({ color: 0xffffff, shininess: 50, specular: 0x4a525c });
  m.defines = Object.assign({}, defs || {});
  m.onBeforeCompile = lcOnBeforeCompile;
  // (the forced failure has its own key, or three.js hands the material the good program it already has)
  m.customProgramCacheKey = () => "lookcity:" + Object.keys(m.defines).join(",") + (lookCity.forceBad ? ":forced-" + lookCity.forceBad + (lookCity.probing ? "-probe" : "") : "");
  return m;
}

// DOES IT LINK HERE, BEFORE THE CITY WEARS IT? Each [material, instanced?] drawn once into a 4-pixel target and the
// programs three.js made for it asked whether they linked (lookmat.js lookMatWaterProbe, the same way). Called inside
// vkQuiet (the scene, the meshes and the target each draw an id). The render target is put back whatever happens.
function lcProbe(list) {
  const gl = renderer.getContext(), had = new Set(renderer.info.programs || []);
  const sc = new THREE.Scene(), cam = new THREE.Camera(), rt = new THREE.WebGLRenderTarget(4, 4);
  const geo = lcGeometry({ pos: new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), nor: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]),
    col: new Uint8Array(12).fill(255), att: new Uint8Array(12), idx: new Uint32Array([0, 1, 2]) });
  geo.setAttribute("lcTint", new THREE.BufferAttribute(new Float32Array(9).fill(1), 3));
  const made = [];
  for (const [mat, inst] of list) {
    const m = inst ? new THREE.InstancedMesh(geo, mat, 1) : new THREE.Mesh(geo, mat);
    if (inst) { m.setMatrixAt(0, cityM.identity()); m.setColorAt(0, cityCol.setHex(0xffffff)); }
    m.frustumCulled = false; sc.add(m); made.push(m);
  }
  const prev = renderer.getRenderTarget(), err = console.error;
  let ok = true;
  lookCity.probing = true;
  try {
    console.error = () => {};   // (three.js prints the whole shader on a failure; the fallback is the answer)
    renderer.setRenderTarget(rt); renderer.render(sc, cam);
    for (const p of renderer.info.programs || []) if (!had.has(p) && p.program && !gl.getProgramParameter(p.program, gl.LINK_STATUS)) ok = false;
    if (gl.isContextLost && gl.isContextLost()) ok = true;   // (a lost context links nothing: not this shader's fault)
  } catch (e) { ok = false; } finally {
    lookCity.probing = false; console.error = err; renderer.setRenderTarget(prev);
    rt.dispose(); geo.dispose(); for (const m of made) if (m.dispose) m.dispose();
  }
  return ok;
}
// The look's programs as the REAL scene compiled them (its lights, fog and shadows): each asked once whether it
// linked. Called after a frame that drew a mesh of the look (lookCity.drew), so a program is there to ask.
function lcLinked() {
  const gl = renderer.getContext();
  if (gl.isContextLost && gl.isContextLost()) return true;   // (not the shader's fault; its programs are asked when they are made again)
  const seen = lookCity.seen || (lookCity.seen = new WeakSet());
  let ok = true;
  for (const p of renderer.info.programs || []) {
    if (seen.has(p)) continue;
    seen.add(p);
    if (p.program && /lookcity:/.test(p.cacheKey || "") && gl.isProgram(p.program) && !gl.getProgramParameter(p.program, gl.LINK_STATUS)) ok = false;
  }
  return ok;
}
function lcDrew() { lookCity.drew = true; }   // (every mesh of the look's onAfterRender: the main pass drew it)

// ---- the file: a glTF binary read by hand (no loader: it makes no three.js object, so it draws nothing) ---------
function lcParse(buf) {
  const dv = new DataView(buf);
  if (dv.getUint32(0, true) !== 0x46546C67) throw new Error("lookcity: not a GLB");
  const jl = dv.getUint32(12, true), bin0 = 20 + jl + 8;
  const doc = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jl)));
  const N = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
  const acc = i => {
    const a = doc.accessors[i], v = doc.bufferViews[a.bufferView], n = N[a.type], t = a.componentType;
    const size = t === 5126 || t === 5125 ? 4 : t === 5122 || t === 5123 ? 2 : 1;
    const stride = v.byteStride || n * size, off = bin0 + (v.byteOffset || 0) + (a.byteOffset || 0);
    const out = new (t === 5126 ? Float32Array : t === 5125 ? Uint32Array : t === 5123 ? Uint16Array : t === 5122 ? Int16Array : Uint8Array)(a.count * n);
    for (let j = 0; j < a.count; j++) for (let k = 0; k < n; k++) {
      const o = off + j * stride + k * size;
      out[j * n + k] = t === 5126 ? dv.getFloat32(o, true) : t === 5125 ? dv.getUint32(o, true) : t === 5123 ? dv.getUint16(o, true) : t === 5122 ? dv.getInt16(o, true) : dv.getUint8(o);
    }
    return out;
  };
  const sets = {};
  for (const nd of doc.nodes) {
    const p = doc.meshes[nd.mesh].primitives[0], A = p.attributes;
    (sets[nd.name] = sets[nd.name] || []).push({
      pos: acc(A.POSITION), col: acc(A.COLOR_0), att: acc(A._A), idx: acc(p.indices),
      scale: nd.scale ? nd.scale[0] : 1, rep: nd.extras && nd.extras.rep, extras: nd.extras || {},
    });
  }
  return sets;
}

// One set (a type's model: its base and its floors) as plain arrays: the floors stacked, normals from the faces.
function lcMerge(parts) {
  let nv = 0, ni = 0;
  for (const p of parts) { const n = p.rep ? p.rep[0] : 1; nv += p.pos.length / 3 * n; ni += p.idx.length * n; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Uint8Array(nv * 4), att = new Uint8Array(nv * 4), idx = new Uint32Array(ni);
  let v0 = 0, i0 = 0;
  for (const p of parts) {
    const n = p.rep ? p.rep[0] : 1, dy = p.rep ? p.rep[1] : 0, c = p.pos.length / 3;
    for (let r = 0; r < n; r++) {
      for (let j = 0; j < c; j++) {
        pos[(v0 + j) * 3] = p.pos[j * 3] * p.scale; pos[(v0 + j) * 3 + 1] = p.pos[j * 3 + 1] * p.scale + r * dy; pos[(v0 + j) * 3 + 2] = p.pos[j * 3 + 2] * p.scale;
      }
      col.set(p.col, v0 * 4); att.set(p.att, v0 * 4);
      for (let j = 0; j < p.idx.length; j++) idx[i0 + j] = p.idx[j] + v0;
      v0 += c; i0 += p.idx.length;
    }
  }
  for (let t = 0; t < ni; t += 3) {
    const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3;
    const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2];
    const wx = pos[c] - pos[a], wy = pos[c + 1] - pos[a + 1], wz = pos[c + 2] - pos[a + 2];
    let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    for (const k of [a, b, c]) { nor[k] = nx; nor[k + 1] = ny; nor[k + 2] = nz; }
  }
  return { pos, nor, col, att, idx, tris: ni / 3 };
}

function lcGeometry(m) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(m.pos, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(m.nor, 3));
  g.setAttribute("lcCol", new THREE.BufferAttribute(m.col, 4, true));
  g.setAttribute("lcA", new THREE.BufferAttribute(m.att, 4));
  g.setIndex(new THREE.BufferAttribute(m.idx, 1));
  return g;
}

// a building's own look tint: its citydata tint's calmer family, one of it by the building's index
function lcTintOf(hex, i) {
  const fam = TUNE.lookCity.tints[hex];
  if (!fam) return hex;
  return TUNE.lookCity.palette[fam[(i * 7 + (i >> 3)) % fam.length]];
}

// Swap New York's meshes for the look's. Called once, with the city built (c.ready) and the file parsed.
function lcBuild(c, sets) {
  const D = c.data, g = c.group, T = TUNE.lookCity;
  const sphere = c.near[0].geometry.boundingSphere.clone();
  const counts = D.types.map(() => 0);
  D.buildings.forEach(b => { counts[b[0]]++; });
  const mat = lcMaterial(), farMat = lcMaterial({ LC_MERGED: "" }), decoMat = lcMaterial({ LC_FADE: "" });
  if (LOOK.isNew) mat.defines.LK_FOG_CAP = farMat.defines.LK_FOG_CAP = "mix( 1.0, " + TUNE.dusk.fog.cityCap.toFixed(3) + ", lkAtmo.z )";   // (lookdusk.js) the far skyline stays a shape in the haze
  const near = [], farI = [], first = [], nvar = [], tris = [], lod = [];
  const SH_IN = 0.5, shLocal = [], old = c.near;
  const shadowMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthFunc: THREE.NeverDepth, side: THREE.DoubleSide });
  D.types.forEach((T0, k) => {
    first[k] = near.length; nvar[k] = 0; tris[k] = [];
    for (let v = 0; sets["T" + k + "v" + v]; v++) {
      const m = lcMerge(sets["T" + k + "v" + v]), geo = lcGeometry(m);
      geo.boundingSphere = sphere.clone();
      const im = new THREE.InstancedMesh(geo, mat, Math.max(1, counts[k]));
      im.castShadow = false; im.receiveShadow = true;
      im.setColorAt(0, cityCol.setHex(0xffffff)); im.count = 0;
      near.push(im); nvar[k]++; tris[k].push(m.tris);
    }
    if (!nvar[k] || !sets["T" + k + "L"]) throw new Error("lookcity: the file has no model of type " + k);
    const midM = lcMerge(sets["T" + k + "L"]);
    lod[k] = sets["T" + k + "F"] ? lcMerge(sets["T" + k + "F"]) : midM;
    const geo = lcGeometry(midM);
    geo.boundingSphere = sphere.clone();
    const im = new THREE.InstancedMesh(geo, mat, Math.max(1, counts[k]));
    im.castShadow = false; im.receiveShadow = false;
    im.setColorAt(0, cityCol.setHex(0xffffff)); im.count = 0;
    farI[k] = im;
    // THE SHADOW a building casts is its tiers' and its crown's, as boxes drawn a little inside its walls (so its
    // own set-back windows are not in it): twelve triangles a tier in the shadow pass, where the full model would
    // be drawn a second time -- and every standing building's in ONE mesh (c.onAssign), one draw. In the main pass
    // the boxes fail the depth test at once and write nothing.
    const sp = [];
    if (/^round/.test(T0.name)) {
      // a round tower is not its box: its shadow is the shipped model's, drawn a little in
      const og = old[k].geometry.index ? old[k].geometry.toNonIndexed() : old[k].geometry, P = og.attributes.position, f = 1 - SH_IN / T0.tiers[0][2];
      for (let v = 0; v < P.count; v++) sp.push(P.getX(v) * f, P.getY(v), P.getZ(v) * f);
    } else for (const t of T0.tiers.concat(cityCrown(T0))) {
      const x0 = t[0] - t[2] + SH_IN, x1 = t[0] + t[2] - SH_IN, z0 = t[1] - t[3] + SH_IN, z1 = t[1] + t[3] - SH_IN, y0 = t[4] <= 0 ? -6 : t[4], y1 = t[5] - 0.1;
      if (x1 <= x0 || z1 <= z0) continue;
      const P = [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]];
      for (const f of [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7], [4, 5, 6, 7], [3, 2, 1, 0]]) for (const i of [0, 1, 2, 0, 2, 3]) sp.push(...P[f[i]]);
    }
    shLocal[k] = new Float32Array(sp);
  });
  // which of its type's models a building is: the generator's choice (a house that ends a row has windows on its
  // sides, one inside a row has party walls), or by its index
  const dn = sets.deco && sets.deco[0], pick = dn && dn.extras.variant;
  const kind = D.buildings.map((b, i) => first[b[0]] + (pick && pick[i] < nvar[b[0]] ? pick[i] : (i * 5 + (i >> 2)) % nvar[b[0]]));
  const tint = D.buildings.map((b, i) => lcTintOf(b[4], i));

  // the far city: every building's LOD1 in one mesh, its tint a vertex attribute
  let nv = 0, ni = 0;
  D.buildings.forEach(b => { nv += lod[b[0]].pos.length / 3; ni += lod[b[0]].idx.length; });
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Uint8Array(nv * 4), att = new Uint8Array(nv * 4);
  const tin = new Float32Array(nv * 3), idx = new Uint32Array(ni), nm = new THREE.Matrix3(), p = new THREE.Vector3();
  let v0 = 0, i0 = 0;
  D.buildings.forEach((b, i) => {
    const L = lod[b[0]], n = L.pos.length / 3;
    cityMatrix(c, i, cityM); nm.getNormalMatrix(cityM); cityCol.setHex(tint[i]);
    for (let v = 0; v < n; v++) {
      p.fromArray(L.pos, v * 3).applyMatrix4(cityM).toArray(pos, (v0 + v) * 3);
      p.fromArray(L.nor, v * 3).applyMatrix3(nm).normalize().toArray(nor, (v0 + v) * 3);
      tin[(v0 + v) * 3] = cityCol.r; tin[(v0 + v) * 3 + 1] = cityCol.g; tin[(v0 + v) * 3 + 2] = cityCol.b;
    }
    col.set(L.col, v0 * 4); att.set(L.att, v0 * 4);
    for (let j = 0; j < L.idx.length; j++) idx[i0 + j] = L.idx[j] + v0;
    v0 += n; i0 += L.idx.length;
  });
  const fgeo = lcGeometry({ pos, nor, col, att, idx });
  fgeo.setAttribute("lcTint", new THREE.BufferAttribute(tin, 3));
  const far = new THREE.Mesh(fgeo, farMat);
  far.visible = false;

  // the street dressing, stood on the ground the chunks draw: the beds (one mesh), the trees and the lamps (instanced)
  const deco = [], groups = [];
  if (dn) {
    const [ox, oz] = dn.extras.origin, ground = (x, z) => terrainMeshY(x, z) + CITY.sidewalkLift - c.gy;
    const m = lcMerge(sets.deco);
    for (let v = 0; v < m.pos.length; v += 3) {
      const wx = m.pos[v] + ox, wz = m.pos[v + 2] + oz;
      m.pos[v] = wx - c.ax; m.pos[v + 1] += ground(wx, wz); m.pos[v + 2] = wz - c.az;
    }
    const beds = new THREE.Mesh(lcGeometry(m), decoMat);
    beds.geometry.computeBoundingSphere();
    beds.receiveShadow = true;
    deco.push(beds);
    const X = dn.extras, leaves = X.leaves, tr = X.trees || [], lm = X.lamps || [], pr = X.props || [], tk = X.tanks || [];
    const q = new THREE.Quaternion(), s = new THREE.Vector3(), mx = new THREE.Matrix4(), my = new THREE.Matrix4();
    // a group: one model, an instance at every place; the ones within `dist` of the camera are drawn (c.onAssign)
    const group = (name, items, dist) => {
      if (!sets[name] || !items.length) return;
      const geo = lcGeometry(lcMerge(sets[name])), n = items.length;
      geo.boundingSphere = sphere.clone();
      const im = new THREE.InstancedMesh(geo, decoMat, n);
      im.setColorAt(0, cityCol.setHex(0xffffff)); im.count = 0;
      const G = { im, n, mats: new Float32Array(n * 16), cols: new Float32Array(n * 3), bi: new Int32Array(n), d2: dist * dist };
      items.forEach((it, j) => { G.mats.set(it[0], j * 16); cityCol.setHex(it[1]); cityCol.toArray(G.cols, j * 3); G.bi[j] = it[2]; });
      groups.push(G); deco.push(im);
    };
    for (let v = 0; sets["tree" + v]; v++) {
      const items = [];
      for (let j = 0; j < tr.length; j += 7) {
        if (tr[j + 3] !== v) continue;
        const wx = tr[j] / 10 + ox, wz = tr[j + 1] / 10 + oz, sc = tr[j + 5] / 100;
        q.setFromAxisAngle(cityUp, tr[j + 6] * Math.PI / 2);
        items.push([mx.compose(p.set(wx - c.ax, ground(wx, wz) + tr[j + 2] / 100, wz - c.az), q, s.set(sc, sc, sc)).toArray(), leaves[tr[j + 4]], -1]);
      }
      group("tree" + v, items, T.decoDist);
    }
    const stood = (name, list, step, pick) => {
      const items = [];
      for (let j = 0; j < list.length; j += step) {
        if (pick !== undefined && list[j + 2] !== pick) continue;
        const wx = list[j] / 10 + ox, wz = list[j + 1] / 10 + oz;
        q.setFromAxisAngle(cityUp, list[j + step - 1] * Math.PI / 2);
        items.push([mx.compose(p.set(wx - c.ax, ground(wx, wz), wz - c.az), q, s.set(1, 1, 1)).toArray(), 0xffffff, -1]);
      }
      group(name, items, T.decoDist);
    };
    stood("lamp", lm, 3);
    for (let v = 0; sets["prop" + v]; v++) stood("prop" + v, pr, 4, v);
    {
      // the water towers: on the pad its type keeps for one, on about one roof in four; gone with its building
      const items = [];
      q.identity();
      for (let j = 0; j < tk.length; j += 5) {
        const sc = tk[j + 4] / 100;
        cityMatrix(c, tk[j], cityM);
        items.push([my.copy(cityM).multiply(mx.compose(p.set(tk[j + 1] / 10, tk[j + 2] / 10, tk[j + 3] / 10), q, s.set(sc, sc, sc))).toArray(), 0xffffff, tk[j]]);
      }
      group("tank", items, T.tankDist);
    }
  }

  const shadow = new THREE.Mesh(new THREE.BufferGeometry(), shadowMat);
  shadow.castShadow = true; shadow.frustumCulled = false;
  // city.js cityAssign calls onAssign (every CITY.reassign s while he is near): the shadow of every standing
  // building, rebuilt when one falls or stands again; and the dressing near the camera
  let shSig = null;
  const onAssign = () => {
    let sig = 7, n = 0;
    D.buildings.forEach((b, i) => { if (!c.hidden[i]) { sig = (sig * 31 + i + 1) | 0; n += shLocal[b[0]].length; } });
    if (sig !== shSig) {
      shSig = sig;
      const a = new Float32Array(n);
      let o = 0;
      D.buildings.forEach((b, i) => {
        if (c.hidden[i]) return;
        const L = shLocal[b[0]];
        cityMatrix(c, i, cityM);
        for (let v = 0; v < L.length; v += 3, o += 3) p.fromArray(L, v).applyMatrix4(cityM).toArray(a, o);
      });
      shadow.geometry.dispose();
      shadow.geometry.setAttribute("position", new THREE.BufferAttribute(a, 3));
    }
    shadow.visible = !c.far && n > 0;
    const cx = camera.position.x - c.ax, cz = camera.position.z - c.az;
    for (const G of groups) {
      const M = G.im.instanceMatrix.array, C = G.im.instanceColor.array;
      let k = 0;
      for (let j = 0; j < G.n; j++) {
        if (G.bi[j] >= 0 && c.hidden[G.bi[j]]) continue;
        const dx = G.mats[j * 16 + 12] - cx, dz = G.mats[j * 16 + 14] - cz;
        if (dx * dx + dz * dz > G.d2) continue;
        for (let e = 0; e < 16; e++) M[k * 16 + e] = G.mats[j * 16 + e];
        C[k * 3] = G.cols[j * 3]; C[k * 3 + 1] = G.cols[j * 3 + 1]; C[k * 3 + 2] = G.cols[j * 3 + 2];
        k++;
      }
      G.im.count = k; G.im.instanceMatrix.needsUpdate = true; G.im.instanceColor.needsUpdate = true;
    }
  };

  // THE SWAP, last and in one step: everything above only built things. If any of it throws, the city is put back
  // exactly as city.js drew it (meshes, pavement, hooks) and the error goes on to lookCityUpdate: never a city
  // that is solid and not drawn.
  const oldNear = c.near, oldFarI = c.farI, oldLod = c.lod1, olds = oldNear.concat(oldFarI, [oldLod]);
  const fresh = near.concat(farI, [shadow, far], deco);
  const GC = c.ground.geometry.attributes.color, GA = c.ground.geometry.attributes.artLayerA, oldCol = GC.array.slice();
  const typeOf = [];
  first.forEach((f, k) => { for (let v = 0; v < nvar[k]; v++) typeOf[f + v] = k; });
  // the swap undone: New York exactly as city.js drew it (meshes, pavement, hooks), and the look's meshes let go.
  // `late`: after frames have been drawn with the look (the far mesh shows by where he is now)
  const restore = (late) => {
    for (const m of fresh) g.remove(m);
    for (const m of olds) g.add(m);
    c.near = oldNear; c.farI = oldFarI; c.lod1 = oldLod;
    c.lookKind = c.lookTint = c.nearDist = c.onAssign = undefined;
    GC.array.set(oldCol); GC.needsUpdate = true;
    if (late) oldLod.visible = !!c.far;
    cityAssign(c);
    for (const m of fresh) { m.geometry.dispose(); if (m.dispose) m.dispose(); }
    for (const m of [mat, farMat, decoMat, shadowMat]) m.dispose();   // (and their programs: one that did not link is not kept)
    lookCity.deco = []; lookCity.shadow = []; lookCity.undo = null; lookCity.kept = 0;
  };
  // (v261) does the shader link on this device? Asked before anything is swapped: if not, nothing was touched
  if (typeof renderer !== "undefined" && !lcProbe([[mat, true], [farMat, false], [decoMat, false], [decoMat, true]])) {
    for (const m of fresh) { m.geometry.dispose(); if (m.dispose) m.dispose(); }
    for (const m of [mat, farMat, decoMat, shadowMat]) m.dispose();
    throw new Error("lookcity: the look's shader did not link on this device (the probe)");
  }
  for (const m of fresh) if (m !== shadow) m.onAfterRender = lcDrew;
  try {
    // the pavement: the ground stays city.js's own mesh (the streets are his road); its sidewalks take the look's stone
    cityCol.setHex(T.palette.pavement);
    for (let v = 0; v < GA.count; v++) if (GA.getX(v) === ART_LAYER.concrete) GC.setXYZ(v, cityCol.r, cityCol.g, cityCol.b);
    GC.needsUpdate = true;
    for (const m of olds) g.remove(m);
    for (const m of fresh) g.add(m);
    c.near = near; c.farI = farI; c.lod1 = far;
    c.lookKind = kind; c.lookTint = tint; c.nearDist = T.nearDist; c.onAssign = onAssign;
    far.visible = !!c.far;
    cityAssign(c);   // the swap's last step
  } catch (e) {
    restore(false);
    throw e;
  }
  // only now is the old city let go -- from the GPU: its geometry's and its instances' buffers. The meshes and their
  // arrays are KEPT (v261): if a program of the look turns out not to link in the real scene (lookCityUpdate), undo
  // puts them back, and three.js uploads them again. (lookCity.kept: the bytes held for that.)
  for (const m of olds) { m.geometry.dispose(); if (m.dispose) m.dispose(); }
  lookCity.undo = () => restore(true);
  lookCity.kept = olds.reduce((n, m) => n + Object.values(m.geometry.attributes).reduce((a, t) => a + t.array.byteLength, 0) + (m.geometry.index ? m.geometry.index.array.byteLength : 0)
    + (m.instanceMatrix ? m.instanceMatrix.array.byteLength : 0) + (m.instanceColor ? m.instanceColor.array.byteLength : 0), oldCol.byteLength);
  lookCity.shadow = [shadow];
  lookCity.deco = deco; lookCity.tris = tris; lookCity.sets = Object.keys(sets); lookCity.typeOf = typeOf;
  // the file's parsed arrays are in the meshes now: nothing the hooks keep alive holds them
  for (const k of Object.keys(sets)) delete sets[k];
  lod.length = 0;
}

// Every frame (city.js cityUpdate): build once both the city and the file are there; then the shader's few numbers.
function lookCityUpdate(dt) {
  if (!lookCity.on) return;
  const c = cities.ny, U = lookCity.uniforms, T = TUNE.lookCity;
  if (lookCity.state === "loading") {
    if (typeof renderer !== "undefined" && !renderer.capabilities.isWebGL2) {
      // the shader needs WebGL2 (art.js artLoad's own guard): nothing is touched, the city stays as it ships
      lookCity.state = "failed"; lookCity.error = "no WebGL2"; lookCity.buf = null;
    } else {
      // WHEN (the one rule): only while the picker is open, or before the game's first frame out of the picker --
      // never under him while he drives or flies. (`late`: main.js artReady -- the harness's and the bench's wait
      // for a page to be whole; nothing in his game calls it -- stops waiting for the file after waitS.)
      lookCity.waited += dt || 0;
      if (lookCity.waited > T.waitS) lookCity.late = true;
      const open = typeof menuOpen === "function" && menuOpen();
      if (!open && dt > 0) lookCity.out = true;
      const may = open || !lookCity.out;
      if (lookCity.buf && c && c.ready && typeof vkQuiet === "function" && may) {
        const buf = lookCity.buf;
        lookCity.buf = null;
        try {
          vkQuiet(0, () => lcBuild(c, lcParse(buf)));
          lookCity.state = "ready";
        } catch (e) {
          lookCity.state = "failed"; lookCity.error = String(e && e.message || e);
          console.warn("lookcity: build failed, the city stays as it ships", e);
        }
      }
    }
  }
  if (lookCity.state !== "ready") return;
  // (v261) the frame before this drew a mesh of the look: do its programs, as the real scene compiled them, link?
  if (lookCity.drew) {
    lookCity.drew = false;
    if (!lcLinked()) {
      lookCity.undo();
      lookCity.state = "failed"; lookCity.error = "the look's shader did not link on this device (the scene)";
      console.warn("lookcity: " + lookCity.error + ", the city is back as it ships");
      return;
    }
  }
  if (typeof state !== "undefined") U.lcCar.value.set(state.x, state.y, state.z);
  // the fade's tube is as wide as what he is in: a wing's half span, a monster truck's height (measured now and then)
  lookCity.fadeT -= 1;
  const vm = typeof window !== "undefined" && window.__lp && window.__lp.vehicleModel;
  if (lookCity.fadeT <= 0 && vm) {
    lookCity.fadeT = T.fadeEvery;
    const sz = lcMeasure(vm, lcBox).getSize(lcSize);
    const r = isFinite(sz.x) ? Math.max(T.fadeSpan * 0.5 * Math.max(sz.x, sz.z), sz.y) : 0;
    lookCity.fadeR = Math.min(T.fadeMax, Math.max(T.fadeR, r));
  }
  U.lcFadeR.value = lookCity.fadeR || T.fadeR; U.lcSkyGlow.value = T.skyGlow;
  U.lcLit.value.set(T.lit.day, T.lit.night, T.lit.shop);
  U.lcWarm.value.setHex(T.palette[T.lit.warm]); U.lcBlind.value.setHex(T.palette[T.lit.blind]);
  for (const m of lookCity.deco) m.visible = !c.far && (m.count === undefined || m.count > 0);
  for (const m of lookCity.shadow) m.visible = !c.far;
}
const lcBox = new THREE.Box3(), lcSize = new THREE.Vector3();
// (v261) his vehicle's world box, READ ONLY. v260 asked Box3.setFromObject, which WRITES: every part's matrixWorld
// (updateWorldMatrix) and every geometry's boundingBox -- on every thirtieth frame, everywhere in the world, to a
// vehicle this file does not own. A frame that is not drawn leaves a hidden body's matrices where they were, and
// three checks that cast rays at his vehicle (the start lamps from his seat, the toy track's fork signs) read a body
// that had been moved under them. So: the matrices are composed here, from the top of the scene down, into this
// file's own; a geometry's box is worked out once and kept here. Nothing of the vehicle is written.
const lcMats = [], lcLocal = new THREE.Matrix4(), lcGeoBox = new WeakMap(), lcPartBox = new THREE.Box3();
function lcLocalOf(o, m) { return o.matrixAutoUpdate ? m.compose(o.position, o.quaternion, o.scale) : m.copy(o.matrix); }
function lcMeasure(vm, box) {
  const root = lcMats[0] || (lcMats[0] = new THREE.Matrix4());
  root.identity();
  for (let q = vm.parent; q; q = q.parent) root.premultiply(lcLocalOf(q, lcLocal));
  box.makeEmpty();
  lcMeasureWalk(vm, root, 1, box);
  return box;
}
function lcMeasureWalk(o, pm, depth, box) {
  const m = lcLocalOf(o, lcMats[depth] || (lcMats[depth] = new THREE.Matrix4())).premultiply(pm);
  const g = o.geometry;
  if (g && g.attributes && g.attributes.position) {
    let b = lcGeoBox.get(g);
    if (!b) lcGeoBox.set(g, b = new THREE.Box3().setFromBufferAttribute(g.attributes.position));
    box.union(lcPartBox.copy(b).applyMatrix4(m));
  }
  for (const ch of o.children) lcMeasureWalk(ch, m, depth + 1, box);
}

// main.js artReady (the harness's and the bench's wait; nothing in his game calls it): a page is whole when New York's
// look is ready, failed, or late
function lookCitySettled() {
  if (!lookCity.on) return true;
  lookCityUpdate(0);
  return lookCity.state !== "loading" || lookCity.late;
}

if (lookCity.on && typeof fetch === "function") {
  fetch(TUNE.lookCity.glb).then(r => { if (!r.ok) throw new Error("HTTP " + r.status); return r.arrayBuffer(); })
    .then(buf => { lookCity.buf = buf; if (typeof cities !== "undefined" && cities.ny && cities.ny.ready) lookCityUpdate(); })
    .catch(e => { lookCity.state = "failed"; lookCity.error = String(e && e.message || e); });
}
