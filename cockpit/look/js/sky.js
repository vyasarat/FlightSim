// THE SKY (the showpiece). One GLSL model of the atmosphere, shared by the dome, the water's mirror, the haze in
// the finishing pass and the environment map that lights every material: a gradient from a horizon colour (warm
// toward the sun, cool away from it) up to the zenith, a glow round the sun, a disc, and two cloud layers lit from
// the sun's side. Everything is a uniform, so a light preset is a list of numbers (presets.js).
import * as THREE from 'three';

// a tileable noise texture: R, G = two smooth fbm fields, B, A = the gradient of R (for bump and wave normals)
export function makeNoise(size = 256, seed = 7) {
  let s = seed >>> 0;
  const rnd = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const field = () => {
    const out = new Float32Array(size * size);
    let amp = 1, tot = 0;
    for (let cells = 4; cells <= 64; cells *= 2) {
      const g = new Float32Array(cells * cells); for (let i = 0; i < g.length; i++) g[i] = rnd();
      const k = size / cells;
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
        const fx = x / k, fy = y / k, x0 = Math.floor(fx), y0 = Math.floor(fy);
        let tx = fx - x0, ty = fy - y0; tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
        const a = g[(y0 % cells) * cells + (x0 % cells)], b = g[(y0 % cells) * cells + ((x0 + 1) % cells)];
        const c = g[((y0 + 1) % cells) * cells + (x0 % cells)], d = g[((y0 + 1) % cells) * cells + ((x0 + 1) % cells)];
        out[y * size + x] += amp * (a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty);
      }
      tot += amp; amp *= 0.5;
    }
    for (let i = 0; i < out.length; i++) out[i] /= tot;
    return out;
  };
  const A = field(), B = field();
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = y * size + x;
    const dx = A[y * size + ((x + 1) % size)] - A[y * size + ((x + size - 1) % size)];
    const dy = A[((y + 1) % size) * size + x] - A[((y + size - 1) % size) * size + x];
    data[i * 4] = Math.max(0, Math.min(255, A[i] * 255));
    data[i * 4 + 1] = Math.max(0, Math.min(255, B[i] * 255));
    data[i * 4 + 2] = Math.max(0, Math.min(255, 127.5 + dx * 1800));
    data[i * 4 + 3] = Math.max(0, Math.min(255, 127.5 + dy * 1800));
  }
  const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}

// the uniforms every user of the sky model shares (one object each, so a preset change reaches them all)
export function skyUniforms(noise) {
  return {
    uSunDir: { value: new THREE.Vector3(0, 1, 0) },
    uSunCol: { value: new THREE.Color(1, 1, 1) },        // the disc and the glow
    uZenith: { value: new THREE.Color() },
    uHorizonSun: { value: new THREE.Color() },           // the horizon under the sun
    uHorizonAnti: { value: new THREE.Color() },          // the horizon opposite
    uGround: { value: new THREE.Color() },               // below the horizon (what the land throws back up)
    uGlow: { value: new THREE.Vector4(0.5, 6, 2.5, 1) }, // strength, tightness, fall with height, disc strength
    uCloudLit: { value: new THREE.Color() },
    uCloudDark: { value: new THREE.Color() },
    uCloud: { value: new THREE.Vector4(0.5, 1, 0, 0) },  // cover, density, drift x, drift z
    uNoise: { value: noise },
  };
}

export const SKY_GLSL = /* glsl */`
uniform vec3 uSunDir; uniform vec3 uSunCol; uniform vec3 uZenith; uniform vec3 uHorizonSun; uniform vec3 uHorizonAnti;
uniform vec3 uGround; uniform vec4 uGlow; uniform vec3 uCloudLit; uniform vec3 uCloudDark; uniform vec4 uCloud;
uniform sampler2D uNoise;

// the clear air: gradient + the sun's glow. dir is a unit world direction.
vec3 lpAir(vec3 dir) {
  float h = dir.y;
  vec2 s2 = normalize(uSunDir.xz + 1e-5), d2 = normalize(dir.xz + 1e-5);
  float az = dot(s2, d2) * 0.5 + 0.5;
  vec3 hor = mix(uHorizonAnti, uHorizonSun, az * az * (3.0 - 2.0 * az));
  float t = 1.0 - exp(-max(h, 0.0) * 3.6);
  vec3 col = mix(hor, uZenith, pow(t, 0.8));
  float mu = max(dot(dir, uSunDir), 0.0);
  col += uSunCol * uGlow.x * (pow(mu, uGlow.y) * 0.22 + pow(mu, uGlow.y * 12.0) * 0.55) * exp(-max(h, 0.0) * uGlow.z * 0.4);
  // below the horizon: the land's colour, a soft join
  col = mix(col, uGround, smoothstep(0.0, -0.12, h));
  return col;
}
float lpCloudField(vec2 p) {
  float n = texture2D(uNoise, p).r * 0.56 + texture2D(uNoise, p * 2.7 + 0.31).g * 0.27 + texture2D(uNoise, p * 6.9 + 0.13).r * 0.17;
  return n;
}
// the whole sky: air, sun disc, clouds. disc = 0 leaves the disc out (the environment map: the sun is a light there)
vec3 lpSky(vec3 dir, float disc, float detail) {
  vec3 col = lpAir(dir);
  float mu = dot(dir, uSunDir);
  col += uSunCol * uGlow.w * disc * (smoothstep(0.99965, 0.99985, mu) * 60.0 + pow(max(mu, 0.0), 1800.0) * 4.0);
  if (dir.y > 0.004) {
    // a flat cloud deck seen in perspective: puffs, then a thin high streak layer
    vec2 p = dir.xz / (dir.y + 0.13);
    vec2 q = p * 0.11 + uCloud.zw;
    float n = lpCloudField(q);
    float cover = uCloud.x;
    float d = smoothstep(cover, cover + 0.2, n);
    float fade = smoothstep(0.004, 0.11, dir.y);
    if (d > 0.001) {
      // light from the sun's side: thinner toward the sun = brighter
      vec2 toSun = normalize(uSunDir.xz + 1e-5) * 0.022;
      float n2 = detail > 0.5 ? lpCloudField(q + toSun) : n;
      float lit = clamp(0.55 + (n - n2) * 9.0 + (1.0 - d) * 0.35, 0.0, 1.0);
      float core = smoothstep(cover + 0.05, cover + 0.34, n);            // thick middles go grey
      vec3 c = mix(uCloudDark, uCloudLit, lit * (1.0 - core * 0.55));
      c += uSunCol * pow(max(mu, 0.0), 10.0) * (1.0 - core) * 0.5 * uGlow.x;   // the silver lining toward the sun
      c = mix(c, lpAir(dir), 0.25 * (1.0 - fade));                       // far clouds sink into the air
      col = mix(col, c, d * uCloud.y * fade);
    }
    vec2 r = p * vec2(0.021, 0.07) + uCloud.zw * 0.4 + 0.5;
    float streak = smoothstep(0.52, 0.8, texture2D(uNoise, r).g * 0.7 + texture2D(uNoise, r * 3.1).r * 0.3);
    col = mix(col, mix(uCloudLit, uSunCol, 0.25), streak * 0.3 * fade * uCloud.y);
  }
  return col;
}
`;

export function makeSky(U) {
  const mat = new THREE.ShaderMaterial({
    uniforms: Object.assign({ uDisc: { value: 1 } }, U),
    vertexShader: /* glsl */`
      varying vec3 vDir;
      void main() {
        vDir = position;
        vec4 p = projectionMatrix * vec4(mat3(modelViewMatrix) * position, 1.0);   // (the water's mirror flips the dome)
        gl_Position = p.xyww;   // on the far plane
      }`,
    fragmentShader: /* glsl */`
      ${SKY_GLSL}
      uniform float uDisc;
      varying vec3 vDir;
      void main() { gl_FragColor = vec4(lpSky(normalize(vDir), uDisc, 1.0), 1.0); }`,
    side: THREE.BackSide, depthWrite: false, depthTest: true,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), mat);
  dome.frustumCulled = false; dome.renderOrder = -10;
  return dome;
}

// the environment map: the same sky without its disc, filtered for image-based light and reflections
export function makeEnv(renderer, dome) {
  const rt = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType, generateMipmaps: false });
  const cam = new THREE.CubeCamera(0.1, 10, rt);
  const sc = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  let last = null;
  return function update() {
    const parent = dome.parent;
    sc.add(dome);
    dome.material.uniforms.uDisc.value = 0;
    cam.update(renderer, sc);
    dome.material.uniforms.uDisc.value = 1;
    if (parent) parent.add(dome);
    const env = pm.fromCubemap(rt.texture).texture;
    if (last) last.dispose();
    last = env;
    return env;
  };
}
