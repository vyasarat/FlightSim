// THE GROUND (the showpiece): one terrain mesh whose material paints everything from world position -- mown lawn,
// asphalt with rubber, tar seams and worn paint, taxiway lines that follow the fillets, concrete slabs on the apron,
// sand at the shore -- so no surface in frame is a flat colour and the markings are sharp at any distance.
// The layout lives here twice, in GLSL (the paint) and in JS (where grass and props may stand); keep them in step.
import * as THREE from 'three';

export const SHORE_Z = -600, WATER_Y = -0.6;

// ---- the layout, in JS (p = x, z) ----
const box = (x, z, cx, cz, hx, hz) => { const dx = Math.abs(x - cx) - hx, dz = Math.abs(z - cz) - hz; return Math.hypot(Math.max(dx, 0), Math.max(dz, 0)) + Math.min(Math.max(dx, dz), 0); };
const smin = (a, b, k) => { const h = Math.max(0, Math.min(1, 0.5 + 0.5 * (b - a) / k)); return b + (a - b) * h - k * h * (1 - h); };
export function paved(x, z) {
  const dRun = box(x, z, 0, -274, 15, 286), dPad = box(x, z, 0, 37, 15, 25), dBay = box(x, z, 29, -30, 16, 16);
  const dTaxi = box(x, z, 62, -265, 9, 295);
  const dC = Math.min(box(x, z, 34, -70, 24, 9), box(x, z, 34, -300, 24, 9), box(x, z, 34, -545, 24, 9));
  const dApr = box(x, z, 112, -80, 41, 62);
  return smin(smin(smin(Math.min(dRun, dPad), smin(dTaxi, dC, 12), 10), dApr, 6), dBay, 6);
}
const LAYOUT_GLSL = /* glsl */`
float lpBox(vec2 p, vec2 c, vec2 h) { vec2 d = abs(p - c) - h; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0); }
float lpSmin(float a, float b, float k) { float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0); return mix(b, a, h) - k * h * (1.0 - h); }
float lpAA(float d) { return clamp(0.5 - d / (fwidth(d) + 1e-5), 0.0, 1.0); }
float lpHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
`;

// ---- the land's height ----
function vnoise(x, z) {
  const h = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
  const x0 = Math.floor(x), z0 = Math.floor(z); let tx = x - x0, tz = z - z0; tx = tx * tx * (3 - 2 * tx); tz = tz * tz * (3 - 2 * tz);
  const a = h(x0, z0), b = h(x0 + 1, z0), c = h(x0, z0 + 1), d = h(x0 + 1, z0 + 1);
  return a + (b - a) * tx + (c - a) * tz + (a - b - c + d) * tx * tz;
}
const sstep = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export function shoreZ(x) { return SHORE_Z - sstep(250, 520, Math.abs(x)) * (40 + 70 * Math.sin(x / 260 + 1.3)); }
// the field is a point of land: the bay runs along the runway's left side and round the far end
export function shoreX(z) { return -30 - 4 * Math.sin(z / 41 + 0.6) - 3 * Math.sin(z / 13.7 + 1.1) - sstep(30, 300, z) * 700; }
export function landDist(x, z) { return Math.min(z - shoreZ(x), x - shoreX(z)); }   // metres inland of the bank (negative: out in the water)
export function height(x, z) {
  const dOut = Math.max(0, box(x, z, 0, -135, 265, 470));
  const hills = sstep(0, 420, dOut) * (14 + 58 * vnoise(x / 420 + 3.1, z / 420 + 1.7) + 16 * vnoise(x / 130, z / 130)) + sstep(0, 80, dOut) * 2.5 * vnoise(x / 45, z / 45);
  const t = sstep(0, 22, -landDist(x, z));
  return hills * (1 - t) + -9 * t;
}

export function makeGround(U, noise) {
  const NX = 220, NZ = 220, X0 = -1700, X1 = 1700, Z0 = -780, Z1 = 1100, ZC = -340;
  const g = new THREE.PlaneGeometry(1, 1, NX, NZ);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    // finer cells near the field: warp the grid toward the middle
    const u = pos.getX(i) + 0.5, v = pos.getY(i) + 0.5;
    const wu = u - 0.5, wv = v - 0.5;
    const x = (X0 + X1) / 2 + (X1 - X0) * (0.35 * wu + 0.65 * 4 * wu * wu * wu);
    const z = wv < 0 ? ZC + (ZC - Z0) * 2 * (0.5 * wv + 0.5 * 4 * wv * wv * wv) : ZC + (Z1 - ZC) * 2 * (0.3 * wv + 0.7 * 4 * wv * wv * wv);
    pos.setXYZ(i, x, height(x, z), z);
  }
  const idx = g.index.array;
  g.computeVertexNormals();
  if (g.attributes.normal.getY(Math.floor(pos.count / 2)) < 0) {   // the sheet must face up
    for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; }
    g.computeVertexNormals();
  }
  g.computeBoundingSphere(); g.computeBoundingBox();

  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 });
  mat.onBeforeCompile = sh => {
    sh.uniforms.uNoise = { value: noise };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 lpW;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nlpW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 lpW; uniform sampler2D uNoise;
      ${LAYOUT_GLSL}
      // the runway's threshold: a bar and the piano keys, z measured from the threshold toward the far end
      float lpThreshold(float ax, float zt) {
        float bar = max(ax - 13.6, abs(zt - 4.0) - 1.0);
        float keys = max(max(abs(mod(ax - 1.6, 1.9) - 0.625) - 0.625, max(1.6 - ax, ax - 12.9)), abs(zt - 20.0) - 12.0);
        return min(bar, keys);
      }
    `).replace('#include <map_fragment>', `
      vec2 p = lpW.xz;
      vec4 n1 = texture2D(uNoise, p * 0.0037);
      vec4 n2 = texture2D(uNoise, p * 0.029 + 0.37);
      vec4 n3 = texture2D(uNoise, p * 0.21 + 0.11);
      vec4 n4 = texture2D(uNoise, p * 1.63);
      float ax = abs(p.x);
      float dRun = lpBox(p, vec2(0.0, -274.0), vec2(15.0, 286.0));
      float dPad = lpBox(p, vec2(0.0, 37.0), vec2(15.0, 25.0));
      float dBay = lpBox(p, vec2(29.0, -30.0), vec2(16.0, 16.0));
      float dTaxi = lpBox(p, vec2(62.0, -265.0), vec2(9.0, 295.0));
      float dC = min(lpBox(p, vec2(34.0, -70.0), vec2(24.0, 9.0)), min(lpBox(p, vec2(34.0, -300.0), vec2(24.0, 9.0)), lpBox(p, vec2(34.0, -545.0), vec2(24.0, 9.0))));
      float dTx = lpSmin(dTaxi, dC, 12.0);
      float dApr = lpBox(p, vec2(112.0, -80.0), vec2(41.0, 62.0));
      float dPave = lpSmin(lpSmin(lpSmin(min(dRun, dPad), dTx, 10.0), dApr, 6.0), dBay, 6.0);

      // ---- grass: two greens, dry patches, mowing stripes, clover ----
      float mow = smoothstep(0.42, 0.58, abs(fract(p.x / 9.0 + (n3.r - 0.5) * 0.06) - 0.5) * 2.0);
      vec3 grass = mix(vec3(0.085, 0.22, 0.03), vec3(0.16, 0.33, 0.045), n2.r * 0.7 + n1.g * 0.5);
      grass = mix(grass, vec3(0.26, 0.3, 0.07), smoothstep(0.52, 0.75, n1.r) * 0.45);
      grass *= 0.86 + 0.2 * mow;
      grass *= 0.72 + 0.56 * n4.r;
      grass = mix(grass, vec3(0.2, 0.33, 0.1), smoothstep(0.66, 0.74, n3.g) * 0.5);
      // meadow and scrub up the hills, sand and wet sand at the shore
      float up = smoothstep(2.0, 30.0, lpW.y);
      grass = mix(grass, grass * vec3(0.8, 0.86, 0.7) + vec3(0.02, 0.012, 0.0), up);
      vec3 sand = vec3(0.46, 0.38, 0.25) * (0.8 + 0.4 * n3.r);
      float shore = smoothstep(0.0, -0.3, lpW.y + (n3.g - 0.5) * 0.25);
      vec3 col = mix(grass, mix(sand, sand * 0.45, smoothstep(-0.35, -0.6, lpW.y)), shore);
      float rough = mix(0.93, mix(0.9, 0.35, smoothstep(-0.35, -0.6, lpW.y)), shore);
      vec2 bump = (n3.ba - 0.5) * 0.9 + (n4.ba - 0.5) * 0.9;

      // ---- the verge: gravel between paving and lawn, its edge ragged ----
      float verge = lpAA(dPave - 1.3 - (n3.r - 0.5) * 1.5 - (n4.g - 0.5) * 0.5);
      vec3 gravel = vec3(0.3, 0.275, 0.235) * (0.7 + 0.6 * n4.r) * (0.85 + 0.3 * n2.g);
      col = mix(col, gravel, verge); rough = mix(rough, 0.95, verge);

      // ---- paving ----
      float pv = lpAA(dPave);
      if (pv > 0.0) {
        float onRun = lpAA(min(dRun, dPad));
        float onApr = lpAA(dApr) * (1.0 - lpAA(dTaxi - 0.0)) * (1.0 - onRun);
        // asphalt: blotches, grain, a paler crown, tar seams and sealed cracks
        vec3 asph = vec3(0.07, 0.071, 0.076) * (0.7 + 0.65 * n2.r) * (0.8 + 0.4 * n1.g);
        asph += (n4.r - 0.5) * 0.035 + (n4.g - 0.5) * 0.02;
        asph = mix(asph, asph * 1.5 + 0.012, (1.0 - onRun) * 0.5);                          // the taxiways are older and paler
        float pr = 0.78 - 0.16 * n2.r;   // worn smooth enough to carry a sheen toward a low sun
        float seam = lpAA(abs(mod(p.y + (n3.r - 0.5) * 0.5, 37.0) - 18.5) - 0.09) * onRun;
        seam = max(seam, lpAA(abs(ax - 7.5 + (n3.g - 0.5) * 0.3) - 0.07) * onRun);
        float crack = lpAA(abs(n2.g - 0.5 + (n3.r - 0.5) * 0.06) * 34.0 - 0.07) * smoothstep(0.45, 0.6, n1.r + n2.r * 0.3);
        // repairs: here and there a rectangle of newer, darker asphalt with a tar edge
        vec2 pc = p / vec2(19.0, 31.0), pid = floor(pc), pf = fract(pc);
        vec2 c0 = vec2(0.3 + 0.4 * lpHash(pid + 7.7), 0.3 + 0.4 * lpHash(pid + 1.3)), hs = vec2(0.1 + 0.16 * lpHash(pid + 5.5), 0.07 + 0.15 * lpHash(pid + 9.1));
        float dpatch = max((abs(pf.x - c0.x) - hs.x) * 19.0, (abs(pf.y - c0.y) - hs.y) * 31.0);
        float has = step(0.6, lpHash(pid + 3.1));
        asph = mix(asph, asph * 0.6 + 0.003, lpAA(dpatch) * has); pr += 0.12 * lpAA(dpatch) * has;
        float tar = max(max(seam, crack * 0.35), lpAA(abs(dpatch) - 0.07) * has);
        asph = mix(asph, vec3(0.018, 0.018, 0.02), tar); pr = mix(pr, 0.3, tar);
        // tyre rubber where wheels touch down, and a little on the taxi line
        float streak = texture2D(uNoise, vec2(p.x * 0.31, p.y * 0.009)).r;
        float rub = exp(-pow((ax - 4.3) / 2.6, 2.0)) * smoothstep(-420.0, -60.0, p.y) * smoothstep(20.0, -30.0, p.y) * smoothstep(0.3, 0.75, streak) * onRun;
        rub += exp(-pow(ax / 1.0, 2.0)) * 0.35 * smoothstep(0.35, 0.7, streak) * onRun;
        asph *= 1.0 - 0.6 * rub; pr -= 0.2 * rub;
        // concrete slabs on the apron: each its own tone, dark joints, oil
        vec2 sl = p / 7.5;
        vec2 sf = abs(fract(sl) - 0.5);
        float joint = lpAA((0.5 - max(sf.x, sf.y)) * 7.5 - 0.05);
        vec3 conc = vec3(0.36, 0.34, 0.3) * (0.8 + 0.3 * lpHash(floor(sl))) * (0.8 + 0.4 * n2.r) + (n4.r - 0.5) * 0.05;
        conc *= 1.0 - 0.45 * smoothstep(0.6, 0.72, n2.g) * n3.r;
        conc = mix(conc, vec3(0.05), joint);
        vec3 pave = mix(asph, conc, onApr);
        float prough = mix(pr, 0.86 - 0.3 * smoothstep(0.6, 0.72, n2.g), onApr);

        // ---- paint: worn where the noise says, rubbed out under the tyres ----
        vec2 pq = mat2(0.8, 0.6, -0.6, 0.8) * p;   // (turned, so the noise's lattice does not show as squares in the paint)
        float wn = texture2D(uNoise, pq * 0.117).g * 0.55 + texture2D(uNoise, pq.yx * 0.43 + 0.3).r * 0.3 + n4.r * 0.15;
        float wear = mix(0.62, 1.0, smoothstep(0.36, 0.6, wn)) * (1.0 - 0.7 * rub);
        float wAA = 0.0, yAA = 0.0;
        // white: edge lines, centre dashes, thresholds at both ends, touchdown bars, the aiming blocks
        float inLen = max(p.y - 8.0, -556.0 - p.y);
        float w = max(abs(ax - 13.75) - 0.3, inLen);
        float zc = mod(-p.y - 52.0, 50.0);
        w = min(w, max(max(ax - 0.4, abs(zc - 15.0) - 15.0), max(p.y + 52.0, -510.0 - p.y)));
        w = min(w, lpThreshold(ax, -p.y - 2.0));
        w = min(w, lpThreshold(ax, p.y + 558.0));
        float bars3 = max(abs(mod(ax - 4.4, 2.3) - 0.8) - 0.8, max(4.4 - ax, ax - 11.0));
        float bars2 = max(bars3, ax - 8.7), bars1 = max(bars3, ax - 6.4);
        w = min(w, max(bars3, abs(p.y + 105.0) - 11.0));
        w = min(w, max(bars2, abs(p.y + 155.0) - 11.0));
        w = min(w, max(max(abs(ax - 7.0) - 2.2, abs(p.y + 215.0) - 20.0), -1.0));
        w = min(w, max(bars1, abs(p.y + 280.0) - 11.0));
        wAA = lpAA(w) * onRun * step(p.y, 9.0);
        // yellow: chevrons on the blast pad, taxi centre lines and edges, a holding bar, the apron's lead-in and a ring
        float y = max(abs(mod(p.y - 12.0 + ax * 0.9, 13.0) - 6.5) - 0.55, max(12.5 - p.y, ax - 13.5));
        y = min(y, max(abs(p.x - 62.0) - 0.16, abs(p.y + 265.0) - 290.0));
        float cz = min(abs(p.y + 70.0), min(abs(p.y + 300.0), abs(p.y + 545.0)));
        y = min(y, max(cz - 0.16, max(15.5 - p.x, p.x - 62.0)));
        y = min(y, max(abs(dTx + 0.85) - 0.1, -dRun - 0.0));
        y = min(y, max(abs(dBay + 0.8) - 0.1, max(-dRun, p.x - 42.0)));
        float hold = min(abs(p.x - 24.0), abs(p.x - 24.7)) - 0.12;
        hold = min(hold, max(min(abs(p.x - 25.5), abs(p.x - 26.2)) - 0.12, abs(mod(p.y, 1.8) - 0.9) - 0.45));
        y = min(y, max(hold, cz - 8.0));
        y = min(y, max(abs(p.y + 80.0) - 0.16, max(62.0 - p.x, p.x - 98.0)));
        y = min(y, abs(length(p - vec2(131.0, -34.0)) - 9.0) - 0.3);
        y = min(y, max(min(abs(p.x - 131.0), abs(p.y + 34.0)) - 0.3, length(p - vec2(131.0, -34.0)) - 5.0));
        yAA = lpAA(y) * (1.0 - wAA);
        pave = mix(pave, vec3(0.66, 0.66, 0.63) * (0.85 + 0.2 * n4.r), wAA * wear);
        pave = mix(pave, vec3(0.72, 0.46, 0.03) * (0.85 + 0.2 * n4.r), yAA * wear);
        prough = mix(prough, 0.62, max(wAA, yAA) * wear);
        col = mix(col, pave, pv); rough = mix(rough, prough, pv);
        bump = mix(bump, (n4.ba - 0.5) * 0.12 + (texture2D(uNoise, pq * 2.9).ba - 0.5) * 0.12 + (n3.ba - 0.5) * 0.06, pv);
      }
      float lpRough = clamp(rough, 0.05, 1.0);
      diffuseColor.rgb = col;
    `).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = lpRough;')
      .replace('#include <normal_fragment_maps>', `
      { vec3 nw = inverseTransformDirection(normal, viewMatrix);
        float fade = 1.0 / (1.0 + 0.0004 * dot(vViewPosition, vViewPosition));
        nw = normalize(nw + vec3(bump.x, 0.0, bump.y) * (0.25 + 0.75 * fade));
        normal = normalize((viewMatrix * vec4(nw, 0.0)).xyz); }`);
  };
  const m = new THREE.Mesh(g, mat);
  m.receiveShadow = true;
  return m;
}

// ---- grass you can see: tufts of chunky blades near the camera, swaying, standing only where the lawn is ----
export function makeGrass(count, rnd, timeU) {
  const blades = 4, seg = 2;
  const P = [], N = [], C = [], I = [];
  for (let b = 0; b < blades; b++) {
    const a = b / blades * Math.PI * 2 + rnd() * 1.2, lean = 0.08 + rnd() * 0.16, h = 0.2 + rnd() * 0.2, w0 = 0.04 + rnd() * 0.02;
    const ox = Math.cos(a) * 0.07 * (b ? 1 : 0), oz = Math.sin(a) * 0.07 * (b ? 1 : 0);
    const sx = -Math.sin(a), sz = Math.cos(a);
    const base = P.length / 3;
    for (let s = 0; s <= seg; s++) {
      const t = s / seg, w = w0 * (1 - t * t * 0.85), y = h * t, out = lean * t * t;
      for (const side of [-1, 1]) {
        P.push(ox + Math.cos(a) * out + sx * w * side, y, oz + Math.sin(a) * out + sz * w * side);
        N.push(Math.cos(a) * 0.35 + sx * side * 0.3, 1, Math.sin(a) * 0.35 + sz * side * 0.3);
        const k = 0.28 + 0.72 * t;
        C.push(0.15 * k + 0.08 * t * t, 0.33 * k + 0.1 * t * t, 0.045 * k);
      }
      if (s < seg) I.push(base + s * 2, base + s * 2 + 1, base + s * 2 + 2, base + s * 2 + 1, base + s * 2 + 3, base + s * 2 + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(I);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0, side: THREE.DoubleSide });
  mat.onBeforeCompile = sh => {
    sh.uniforms.uTime = timeU;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        { vec4 ip = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
          float ph = ip.x * 0.35 + ip.z * 0.27;
          float gust = sin(uTime * 1.3 + ph) * 0.6 + sin(uTime * 2.9 + ph * 2.3) * 0.25 + sin(uTime * 0.5 + ip.x * 0.05) * 0.5;
          float k = position.y * position.y * 0.9;
          transformed.x += gust * k; transformed.z += gust * k * 0.4;
          // shrink into the lawn with distance, so there is no hard edge where the tufts stop
          float d = length((modelMatrix * ip).xyz - cameraPosition);
          transformed.y *= 1.0 - smoothstep(55.0, 95.0, d); }`);
  };
  const mesh = new THREE.InstancedMesh(g, mat, count);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), v = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const col = new THREE.Color();
  let n = 0, tries = 0;
  while (n < count && tries < count * 40) {
    tries++;
    // dense round the plane, thinning with distance
    const r = 6 + Math.pow(rnd(), 0.6) * 85, a = rnd() * Math.PI * 2;
    const x = Math.cos(a) * r, z = -8 + Math.sin(a) * r * 1.15;
    if (paved(x, z) < 1.9 || landDist(x, z) < 3 || height(x, z) > 0.2) continue;
    const mowed = Math.abs((x / 9 % 1 + 1) % 1 - 0.5) * 2 > 0.5 ? 1 : 0.8;
    const sc = (0.75 + rnd() * 0.7) * mowed;
    q.setFromAxisAngle(up, rnd() * Math.PI * 2); s.set(sc * 1.25, sc * (0.8 + rnd() * 0.5), sc * 1.25); v.set(x, -0.01, z);
    m.compose(v, q, s); mesh.setMatrixAt(n, m);
    const t = rnd();
    col.setRGB(0.75 + t * 0.45, 0.8 + t * 0.3, 0.6 + rnd() * 0.6); mesh.setColorAt(n, col);
    n++;
  }
  mesh.count = n;
  mesh.receiveShadow = true; mesh.castShadow = false; mesh.frustumCulled = false;
  return mesh;
}

// little flowers in the lawn: white and yellow heads, a few hundred
export function makeFlowers(count, rnd, timeU) {
  const g = new THREE.IcosahedronGeometry(0.075, 0); g.scale(1, 0.55, 1); g.translate(0, 0.42, 0);
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.6 });
  mat.onBeforeCompile = sh => {
    sh.uniforms.uTime = timeU;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        { vec4 ip = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0); float ph = ip.x * 0.35 + ip.z * 0.27;
          transformed.x += (sin(uTime * 1.3 + ph) * 0.6 + sin(uTime * 2.9 + ph * 2.3) * 0.25) * 0.12; }`);
  };
  const mesh = new THREE.InstancedMesh(g, mat, count);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), v = new THREE.Vector3();
  const col = new THREE.Color();
  let n = 0, tries = 0;
  while (n < count && tries < count * 60) {
    tries++;
    // in drifts: a cluster centre, then a scatter round it
    const r = 14 + rnd() * 70, a = rnd() * Math.PI * 2;
    const cx = Math.cos(a) * r, cz = -10 + Math.sin(a) * r;
    for (let k = 0; k < 9 && n < count; k++) {
      const x = cx + (rnd() - 0.5) * 7, z = cz + (rnd() - 0.5) * 7;
      if (paved(x, z) < 2.5 || landDist(x, z) < 4 || height(x, z) > 0.2) continue;
      const sc = 0.8 + rnd() * 0.7;
      s.set(sc, sc, sc); v.set(x, (rnd() - 0.5) * 0.12, z); m.compose(v, q, s); mesh.setMatrixAt(n, m);
      const kind = rnd();
      if (kind < 0.5) col.setRGB(0.95, 0.93, 0.85); else if (kind < 0.85) col.setRGB(0.95, 0.7, 0.08); else col.setRGB(0.7, 0.45, 0.85);
      mesh.setColorAt(n, col); n++;
    }
  }
  mesh.count = n; mesh.receiveShadow = true; mesh.frustumCulled = false;
  return mesh;
}
