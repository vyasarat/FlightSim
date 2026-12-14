// WORKING RULES -- THE r128 SHIM (cockpit/next/, the engine spike; nothing in his game loads this)
//
// The game is classic scripts written against three.js r128: a global THREE it may write to (scene.js wraps the
// material classes, look.js the lights) and a global THREE.GLTFLoader. r187 is ES modules whose namespace is frozen.
// legacyThree() returns a plain, writable copy of the r187 namespace with every difference the game can see between
// r128 and r187 put back to r128's behaviour, so the game's files run UNEDITED. Each difference is one numbered
// block below, each behind its own switch in SHIM (all on = "his game on the new engine, looking as it does today");
// light.js turns some off again when it switches the new lighting on.
//
// What changed between r128 and r187 that this game touches (found by reading both engines and by running it):
//  1. COLOUR. r152+ converts every hex/CSS colour to linear and encodes the frame to sRGB. r128 did neither: the
//     palette is authored as display colours and lit as they are. -> ColorManagement off, output colour space linear.
//  2. LIGHT UNITS. r155+ removed the legacy light mode. In r128 (physicallyCorrectLights false) a light's colour was
//     multiplied by PI in the shader and a point light fell off as pow(1 - d/cutoff, decay). -> the four places in
//     the lights_pars_begin chunk, and PointLight's default decay (1, now 2).
//  3. LAMBERT. r128's Lambert lit per VERTEX and so ignored `flatShading` (scene.js asks for it on every Lambert
//     material; only split-normal geometry showed facets). r187's Lambert lights per fragment and honours it: every
//     sphere and cylinder would turn faceted. -> a Lambert material built through the game's THREE reads flatShading
//     false. r187's Lambert and Phong also take scene.environment as ambient light (r128: standard materials only):
//     -> that share is cut from them (the LAMBERT / PHONG branch of lights_fragment_maps).
//  4. GEOMETRY DEFAULTS. Cylinder, Cone, Sphere, Circle, Ring and Torus were 8 (6) segments by default and are now
//     32 (16, 48): rounder, and four times the triangles. -> r128's defaults when the argument is left out.
//  5. DataTexture no longer uploads itself (r136: needsUpdate is the caller's). -> set on construction.
//     DataTexture2DArray is DataArrayTexture; LuminanceFormat is gone (WebGL2: RedFormat, sampled .r -- lookmat.js's
//     shore texture reads .r only).
//  6. InstancedMesh: r128's constructor set frustumCulled FALSE (the trees, the towns, the traffic: one mesh at the
//     origin, its instances all over the world); r187 culls it, by a sphere round its instances computed ONCE (r153+)
//     while the game moves instances every frame. -> not culled unless the game asks; where it asks, r128's sphere
//     (the base geometry's, at the mesh's own place); raycasts unculled.
//  7. GLTFLoader is a module export. -> THREE.GLTFLoader. It now names a GLB's second uv set `uv1` (r152+; r128:
//     `uv2`): city.js reads the atlas slot of every city-ground vertex from uv2, and without it every road in New
//     York, California and London was drawn as pavement. -> uv1 renamed uv2 on everything a GLB brings.
// Not shimmed, on purpose (recorded in the handback): the shadow filter (r187's PCF is a 5-tap rotated disk on a
// hardware compare; softer edges than r128's), ConeGeometry no longer emits its degenerate tip triangles, Lathe and
// Extrude normals/uvs changed, a Texture now draws eight numbers from Math.random where it drew four (its Source has
// an id of its own), and the renderer's own start-up draws a different count: the shared random stream is NOT r128's.

export const SHIM = {
  colour: true,        // 1
  lightUnits: true,    // 2
  lambert: true,       // 3
  geometry: true,      // 4
  dataTexture: true,   // 5
  instanced: true,     // 6
  gltf: true,          // 7
  legacyGeo: { CylinderGeometry: [1, 1, 1, 8], ConeGeometry: [1, 1, 8], SphereGeometry: [1, 8, 6], CircleGeometry: [1, 8], RingGeometry: [0.5, 1, 8], TorusGeometry: [1, 0.4, 8, 6] },
  pointDecay: 1,
};

const report = { patched: [], missed: [], renderers: [], uv2: 0 };

function patchChunk(T, name, from, to) {
  const src = T.ShaderChunk[name];
  if (typeof src !== 'string' || !src.includes(from)) { report.missed.push(name + ': ' + from.slice(0, 60)); return; }
  T.ShaderChunk[name] = src.replace(from, to);
  report.patched.push(name);
}

// a constructor that fills in defaults / touches the new object, and still passes instanceof and .prototype
function wrap(Orig, make) {
  const W = function (...a) { return make(Orig, a); };
  W.prototype = Orig.prototype;
  return W;
}

export function legacyThree(T, GLTFLoader, on = SHIM) {
  const L = Object.assign({}, T);   // the game's THREE: writable
  // 7. the loader; a GLB's second uv set under r128's name
  L.GLTFLoader = !on.gltf ? GLTFLoader : class extends GLTFLoader {
    parse(data, path, onLoad, onError) {
      return super.parse(data, path, (gltf) => {
        for (const s of gltf.scenes || []) s.traverse(o => {
          const g = o.geometry;
          if (g && g.attributes.uv1 && !g.attributes.uv2) { g.setAttribute('uv2', g.attributes.uv1); g.deleteAttribute('uv1'); report.uv2++; }
        });
        onLoad(gltf);
      }, onError);
    }
  };

  // 1. colour
  if (on.colour) T.ColorManagement.enabled = false;
  L.WebGLRenderer = wrap(T.WebGLRenderer, (O, a) => {
    const r = new O(Object.assign({}, a[0], on.rendererParams || null));
    if (on.colour) r.outputColorSpace = T.LinearSRGBColorSpace;
    report.renderers.push(r);
    return r;
  });

  // 2. light units
  if (on.lightUnits) {
    patchChunk(T, 'lights_pars_begin', 'light.color = directionalLight.color;', 'light.color = directionalLight.color * PI;');
    patchChunk(T, 'lights_pars_begin', 'light.color = pointLight.color;', 'light.color = pointLight.color * PI;');
    patchChunk(T, 'lights_pars_begin', 'light.color = spotLight.color * spotAttenuation;', 'light.color = spotLight.color * spotAttenuation * PI;');
    patchChunk(T, 'lights_pars_begin', 'vec3 irradiance = ambientLightColor;', 'vec3 irradiance = ambientLightColor * PI;');
    patchChunk(T, 'lights_pars_begin', 'vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );', 'vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight ) * PI;');
    patchChunk(T, 'lights_pars_begin',
      'float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );\n\tif ( cutoffDistance > 0.0 ) {\n\t\tdistanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );\n\t}\n\treturn distanceFalloff;',
      'if ( cutoffDistance > 0.0 && decayExponent > 0.0 ) return pow( saturate( - lightDistance / cutoffDistance + 1.0 ), decayExponent );\n\treturn 1.0;');
    L.PointLight = wrap(T.PointLight, (O, a) => new O(a[0], a[1], a[2], a[3] === undefined ? on.pointDecay : a[3]));
  }

  // 3. Lambert
  if (on.lambert) {
    L.MeshLambertMaterial = wrap(T.MeshLambertMaterial, (O, a) => { const m = new O(...a); m.flatShading = false; return m; });
    if (on.envCut !== false) patchChunk(T, 'lights_fragment_maps', '#if defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG )', '#if defined( STANDARD ) || defined( NEXT_ENV_ALL )');
  }

  // 4. geometry defaults
  if (on.geometry) for (const k in on.legacyGeo) {
    const d = on.legacyGeo[k];
    L[k] = wrap(T[k], (O, a) => { const b = a.slice(); for (let i = 0; i < d.length; i++) if (b[i] === undefined) b[i] = d[i]; return new O(...b); });
  }

  // 5. data textures
  L.DataTexture2DArray = T.DataArrayTexture;
  L.LuminanceFormat = T.RedFormat;
  if (on.dataTexture) for (const k of ['DataTexture', 'DataTexture2DArray']) {
    L[k] = wrap(L[k], (O, a) => { const t = new O(...a); t.needsUpdate = true; return t; });
  }

  // 6. instanced meshes: r128's culling
  if (on.instanced) {
    const P = T.InstancedMesh.prototype, ray0 = P.raycast, far = new T.Sphere(new T.Vector3(), Infinity);
    P.computeBoundingSphere = function () {
      const g = this.geometry;
      if (g.boundingSphere === null) g.computeBoundingSphere();
      if (this.boundingSphere === null) this.boundingSphere = new T.Sphere();
      this.boundingSphere.copy(g.boundingSphere);
    };
    L.InstancedMesh = wrap(T.InstancedMesh, (O, a) => { const m = new O(...a); m.frustumCulled = false; return m; });
    P.raycast = function (rc, hits) { const s = this.boundingSphere; this.boundingSphere = far; try { ray0.call(this, rc, hits); } finally { this.boundingSphere = s; } };
  }

  return L;
}

export function shimReport() { return report; }
