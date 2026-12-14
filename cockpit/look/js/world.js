// THE WORLD (the showpiece): loads the three GLBs built by scripts/look/, gives every material its finish (clearcoat
// paint, glass, the facade shader that draws window rows), and sets the airfield out. Nothing here is game code.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { paved, height, shoreZ, shoreX, landDist, SHORE_Z, WATER_Y } from './ground.js';

const load = url => new Promise((res, rej) => new GLTFLoader().load(url, res, undefined, rej));

// a seeded stream: the layout is the same on every load
export function stream(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// ---- what the finishes share: the clock, the list of emissives, and three shader patches ----
export function makeShared(timeU, noise) {
  const shared = { time: timeU, glows: [], facades: [], hasColor: false, uLit: { value: 0.3 } };
  // trees and bushes lean in the wind (more the higher the vertex)
  shared.sway = (m, amt) => {
    const uAmt = { value: amt };
    m.onBeforeCompile = sh => {
      sh.uniforms.uTime = timeU; sh.uniforms.uSway = uAmt;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime; uniform float uSway;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          {
          #ifdef USE_INSTANCING
            vec3 ip = instanceMatrix[3].xyz;
          #else
            vec3 ip = modelMatrix[3].xyz;
          #endif
            float ph = ip.x * 0.13 + ip.z * 0.17;
            float k = max(position.y - 1.2, 0.0) * 0.014 * uSway;
            transformed.x += (sin(uTime * 1.1 + ph) + 0.45 * sin(uTime * 2.7 + ph * 1.7 + position.y * 0.8)) * k;
            transformed.z += cos(uTime * 0.9 + ph) * k * 0.6; }`);
    };
  };
  // the city's walls: window rows from the facade UVs (u = bays, v = floors), a style and a random per building
  shared.facade = m => {
    m.onBeforeCompile = sh => {
      sh.uniforms.uLit = shared.uLit; sh.uniforms.uTime = timeU;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 lpInfoA; varying vec2 lpUv; varying vec2 lpInfo;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nlpUv = uv; lpInfo = lpInfoA;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        varying vec2 lpUv; varying vec2 lpInfo; uniform float uLit; uniform float uTime;
        float lpH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        vec3 lpEmit = vec3(0.0); float lpGlass = 0.0;`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        {
          vec2 cell = floor(lpUv), f = fract(lpUv);
          vec2 fw = fwidth(lpUv) * 0.75 + 1e-4;
          float style = floor(lpInfo.y * 4.0);
          vec4 rct = style < 0.5 ? vec4(0.24, 0.76, 0.2, 0.8) : (style < 1.5 ? vec4(0.06, 0.94, 0.22, 0.95) : vec4(0.0, 1.0, 0.36, 0.84));
          float wx = smoothstep(rct.x - fw.x, rct.x + fw.x, f.x) * (1.0 - smoothstep(rct.y - fw.x, rct.y + fw.x, f.x));
          if (style > 1.5) wx = 1.0 - (1.0 - smoothstep(0.03 - fw.x, 0.03 + fw.x, f.x)) - smoothstep(0.97 - fw.x, 0.97 + fw.x, f.x);
          float wy = smoothstep(rct.z - fw.y, rct.z + fw.y, f.y) * (1.0 - smoothstep(rct.w - fw.y, rct.w + fw.y, f.y));
          float win = clamp(wx * wy, 0.0, 1.0);
          // too far for single windows: melt toward the mean, never shimmer
          float cover = (rct.y - rct.x) * (rct.w - rct.z);
          float melt = smoothstep(0.3, 0.75, max(fw.x, fw.y) / 0.75);
          win = mix(win, cover, melt);
          float r1 = lpH(cell + lpInfo.x * 91.7), r2 = lpH(cell * 1.7 + lpInfo.x * 13.1);
          float lit = step(1.0 - uLit * (0.5 + lpH(cell.yy * 3.1 + lpInfo.x * 7.0)), r1);   // some floors are busier than others
          lit = mix(lit, uLit, melt);
          vec3 wall = diffuseColor.rgb;
          vec3 glassC = style > 0.5 && style < 1.5 ? wall * 0.55 : vec3(0.03, 0.045, 0.065) + wall * 0.05;
          vec3 wallC = style > 0.5 && style < 1.5 ? wall * 0.45 + 0.08 : wall * (0.9 + 0.2 * lpH(cell.yy + lpInfo.x));
          // blinds: some panes pale
          glassC = mix(glassC, wallC * 0.8 + 0.05, step(0.82, r2) * (1.0 - melt) * 0.7);
          diffuseColor.rgb = mix(wallC, glassC, win);
          lpGlass = win;
          vec3 warm = mix(vec3(1.0, 0.62, 0.26), vec3(1.0, 0.86, 0.6), r2);
          lpEmit = warm * win * lit * (0.5 + r2) * 2.2;
        }`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness, 0.1, lpGlass);')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += lpEmit;');
    };
    shared.facades.push(m);
  };
  // the fence's wire: a see-through panel per bay
  shared.fenceMesh = bays => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d'); x.clearRect(0, 0, 64, 64); x.strokeStyle = '#fff'; x.lineWidth = 5;
    x.beginPath(); x.moveTo(0, 32); x.lineTo(32, 0); x.lineTo(64, 32); x.lineTo(32, 64); x.closePath(); x.stroke();
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(26, 14); t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace;
    const g = new THREE.PlaneGeometry(4, 2.05); g.translate(2, 1.12, 0);
    const mat = new THREE.MeshStandardMaterial({ color: new THREE.Color(0.5, 0.52, 0.54), alphaMap: t, transparent: true, depthWrite: false, side: THREE.DoubleSide, metalness: 0.7, roughness: 0.45 });
    const im = new THREE.InstancedMesh(g, mat, bays.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    bays.forEach((b, i) => { v.set(b.x, 0, b.z); q.setFromAxisAngle(up, b.r || 0); m.compose(v, q, s); im.setMatrixAt(i, m); });
    im.frustumCulled = false; im.renderOrder = 3;
    return im;
  };
  return shared;
}

// ---- finishes, by the material names the Blender scripts gave ----
function finish(m, shared) {
  const n = m.name;
  let out = m;
  const phys = o => { const p = new THREE.MeshPhysicalMaterial({ name: n, color: m.color, roughness: m.roughness, metalness: m.metalness, vertexColors: true }); Object.assign(p, o); return p; };
  if (/^paint_(red|white|blue|yellow)$/.test(n)) {
    const c = { paint_red: [0.62, 0.016, 0.012], paint_white: [0.86, 0.85, 0.8], paint_blue: [0.02, 0.13, 0.5], paint_yellow: [0.9, 0.55, 0.02] }[n];
    out = phys({ color: new THREE.Color(...c), roughness: 0.5, clearcoat: 1, clearcoatRoughness: 0.035, envMapIntensity: 0.6 });
  } else if (n === 'paint_mustard') out = phys({ roughness: 0.42, clearcoat: 0.8, clearcoatRoughness: 0.08 });
  else if (n === 'glass') {
    out = new THREE.MeshPhysicalMaterial({ name: n, color: new THREE.Color(0.1, 0.42, 0.95), roughness: 0.04, metalness: 0, transparent: true, opacity: 0.46,
      clearcoat: 1, clearcoatRoughness: 0.02, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 1.5, specularIntensity: 1 });
  } else if (n === 'glass_dark' || n === 'glass_tower') {
    out = phys({ roughness: 0.05, metalness: 0.0, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.4, color: n === 'glass_tower' ? new THREE.Color(0.03, 0.14, 0.17) : new THREE.Color(0.02, 0.05, 0.075) });
  } else if (n === 'panel_line') {
    out = new THREE.MeshStandardMaterial({ name: n, color: 0x000000, roughness: 0.6, transparent: true, opacity: 0.62, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, depthWrite: false });
  } else if (n === 'wing_walk') {
    out = new THREE.MeshStandardMaterial({ name: n, color: new THREE.Color(0.035, 0.036, 0.04), roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  } else if (n === 'interior' || n === 'dark') { m.side = THREE.DoubleSide; }
  else if (n === 'metal_chrome' || n === 'chrome') { m.roughness = 0.14; m.metalness = 1; m.envMapIntensity = 1.3; }
  else if (n === 'metal_alu') { m.roughness = 0.28; m.metalness = 1; }
  else if (n === 'roof_steel') { m.roughness = 0.38; m.metalness = 0.75; }
  else if (/^leaf_|^sky_leaf$/.test(n)) { m.roughness = 0.75; shared.sway(m, n === 'sky_leaf' ? 0 : 1); }
  else if (n === 'bark') { shared.sway(m, 1); }
  else if (n === 'sky_facade') shared.facade(m);
  else if (/^lamp_|^light_|^window_lit$|^gauge$|^sky_beacon$|^sky_lamp$/.test(n)) {
    // emissives: bright enough to bloom; the preset scales them (lamps come up as the light goes down)
    m.userData.glow = (m.emissiveIntensity || 1) * (n === 'gauge' ? 0.1 : 1); shared.glows.push(m);
    m.toneMapped = false;
  }
  if (out !== m && m.map) out.map = m.map;
  out.vertexColors = !!shared.hasColor && n !== 'glass' && n !== 'panel_line' && n !== 'wing_walk';
  return out;
}

function prepare(root, shared, { cast = true } = {}) {
  const cache = new Map();
  root.traverse(o => {
    if (!o.isMesh) return;
    shared.hasColor = !!o.geometry.attributes.color;
    const one = m => { const k = m.uuid + (shared.hasColor ? 'c' : 'n'); if (!cache.has(k)) cache.set(k, finish(m, shared)); return cache.get(k); };
    o.material = Array.isArray(o.material) ? o.material.map(one) : one(o.material);
    const nm = o.material.name;
    o.castShadow = cast && nm !== 'glass' && nm !== 'panel_line' && nm !== 'wing_walk';
    o.receiveShadow = nm !== 'glass';
    if (nm === 'glass') o.renderOrder = 5;
    if (nm === 'panel_line') o.renderOrder = 2;
    // the plane's decals (lines, the wing-walk, the emblem) lie a few millimetres over the skin
    if (o.name === 'decals' || (o.parent && o.parent.name === 'decals')) { o.castShadow = false; for (const m of [].concat(o.material)) { m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2; m.side = THREE.DoubleSide; } }
  });
  return root;
}

// every mesh under a named prop node, as (geometry, material, matrix relative to the prop) -- for instancing
function partsOf(node) {
  const out = [];
  node.updateWorldMatrix(true, true);
  const inv = new THREE.Matrix4().copy(node.matrixWorld).invert();
  node.traverse(o => { if (o.isMesh) out.push({ geometry: o.geometry, material: o.material, matrix: new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld) }); });
  return out;
}
function instanced(node, places, { cast = true } = {}) {
  const g = new THREE.Group();
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), v = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  for (const part of partsOf(node)) {
    const im = new THREE.InstancedMesh(part.geometry, part.material, places.length);
    places.forEach((p, i) => {
      v.set(p.x, p.y || 0, p.z); q.setFromAxisAngle(up, p.r || 0); s.setScalar(p.s || 1); if (p.sy) s.y *= p.sy;
      m.compose(v, q, s).multiply(part.matrix); im.setMatrixAt(i, m);
    });
    im.castShadow = cast; im.receiveShadow = true; im.frustumCulled = false;
    g.add(im);
  }
  return g;
}

export async function buildWorld(scene, far, shared, tier) {
  const rnd = stream(20261214);
  const [planeG, propsG, skyG, lampsJ] = await Promise.all([
    load('models/plane.glb'), load('models/props.glb'), load('models/skyline.glb'), fetch('models/skyline_lamps.json').then(r => r.json()),
  ]);
  const out = { lamps: [], spin: [], sock: null };

  // ---- the hero ----
  const plane = prepare(planeG.scene, shared);
  plane.rotation.y = Math.PI;          // the nose down the runway (-Z)
  scene.add(plane);
  out.plane = plane;
  out.prop = plane.getObjectByName('prop');
  // the turning propeller reads as a faint disc as well as blades
  const disc = new THREE.Mesh(new THREE.CircleGeometry(0.97, 48), new THREE.MeshBasicMaterial({ color: 0x1a1a1c, transparent: true, opacity: 0.1, side: THREE.DoubleSide, depthWrite: false }));
  disc.position.copy(out.prop.position); disc.position.z += 0.02; disc.renderOrder = 6;
  out.prop.parent.add(disc);
  out.prop.traverse(o => { if (o.isMesh) o.castShadow = false; });
  disc.name = 'propdisc';
  out.lamps.push({ p: new THREE.Vector3(4.04, 1.29, 0.29), c: [0.1, 1, 0.25], s: 0.16 }, { p: new THREE.Vector3(-4.04, 1.29, 0.29), c: [1, 0.06, 0.03], s: 0.16 },
    { p: new THREE.Vector3(0, 3.04, 3.29), c: [1, 0.06, 0.03], s: 0.22, blink: 1 });

  // ---- the kit ----
  const props = prepare(propsG.scene, shared);
  const P = name => props.getObjectByName(name);
  const put = (name, x, z, r = 0, s = 1, y = 0) => { const o = P(name).clone(); o.position.set(x, y, z); o.rotation.set(0, r, 0); o.scale.setScalar(s); scene.add(o); return o; };

  put('hangar', 124, -56, -Math.PI / 2);
  put('hangar', 124, -110, -Math.PI / 2);
  const tower = put('tower', 97, -170, -Math.PI / 2);
  const radar = P('radar').clone(); radar.position.set(2.4, 20.6, 1.6); tower.add(radar); out.spin.push({ o: radar, w: 0.9 });
  out.lamps.push({ p: new THREE.Vector3(97, 25.2, -170), c: [1, 0.06, 0.03], s: 0.6, blink: 2 });
  put('truck', 21.0, -25.0, Math.PI - 0.5);
  put('cart', 33.5, -36.5, 0.9);
  put('crate', 28.5, -40.5, 0.2); put('crate', 29.8, -40.2, 0.5); put('crate', 29.1, -40.4, 0.1, 0.8, 0.9);
  put('barrel_red', 26.6, -39.6); put('barrel_teal', 25.8, -39.2); put('barrel_teal', 26.3, -38.6);
  put('bench', 73.5, -10, Math.PI / 2); put('bench', 88, -161, Math.PI / 2);
  put('floodlight', 72, -22, Math.PI / 2); put('floodlight', 72, -82, Math.PI / 2); put('floodlight', 72, -140, Math.PI / 2); put('floodlight', 43, -44, Math.PI * 0.75);
  put('papi', -21, -64, 0);
  put('sockmast', 21.5, -41);
  [[17.2, -18.5], [17.0, -22.5], [17.3, -26.5], [18.0, -30.5], [24.5, -19.0], [25.6, -31.5], [15.8, -14.2], [15.8, -44.5], [22.5, -44.8]].forEach(([x, z], i) => put('cone', x, z, i * 1.3));
  // a second aircraft resting on the apron: the same model in other colours, so the hero stays the only red thing
  const other = plane.clone(true);
  const swap = { paint_red: [0.02, 0.3, 0.33], paint_white: [0.85, 0.8, 0.66], paint_blue: [0.75, 0.42, 0.05] };
  const sw = new Map();
  other.traverse(o => { if (o.isMesh) { const one = m => { if (!swap[m.name]) return m; if (!sw.has(m.uuid)) { const c = m.clone(); c.color.setRGB(...swap[m.name]); sw.set(m.uuid, c); } return sw.get(m.uuid); }; o.material = Array.isArray(o.material) ? o.material.map(one) : one(o.material); } });
  other.remove(other.getObjectByName('propdisc'));
  other.position.set(92, 0, -30); other.rotation.y = Math.PI * 0.62; scene.add(other);
  out.prop2 = other.getObjectByName('prop');

  // ---- lights along the runway and the taxiways (instanced) and the glow each one carries ----
  const edge = [], taxi = [], endL = [], thr = [];
  for (let z = -6; z > -556; z -= 30) for (const x of [-16.4, 16.4]) { if (paved(x, z) > 0.5) edge.push({ x, z }); out.lamps.push({ p: new THREE.Vector3(x, 0.55, z), c: [1, 0.72, 0.36], s: 0.3 }); }
  for (let x = -13; x <= 13; x += 3.25) { endL.push({ x, z: -561.5 }); out.lamps.push({ p: new THREE.Vector3(x, 0.55, -561.5), c: [1, 0.06, 0.03], s: 0.3 }); }
  for (const sx of [-1, 1]) for (let k = 0; k < 4; k++) { const x = sx * (16.6 + k * 1.7); if (paved(x, 6) > 0.5) { thr.push({ x, z: 6 }); out.lamps.push({ p: new THREE.Vector3(x, 0.55, 6), c: [0.1, 1, 0.3], s: 0.3 }); } }
  for (let z = 26; z > -556; z -= 24) for (const x of [51.6, 72.4]) if (paved(x, z) > 0.6 && paved(x, z) < 3) { taxi.push({ x, z }); out.lamps.push({ p: new THREE.Vector3(x, 0.55, z), c: [0.12, 0.35, 1], s: 0.3 }); }
  for (const zc of [-70, -300, -545]) for (let x = 20; x < 50; x += 10) for (const dz of [-10.4, 10.4]) if (paved(x, zc + dz) > 0.5) { taxi.push({ x, z: zc + dz }); out.lamps.push({ p: new THREE.Vector3(x, 0.55, zc + dz), c: [0.12, 0.35, 1], s: 0.3 }); }
  scene.add(instanced(P('light_edge'), edge), instanced(P('light_end'), endL), instanced(P('light_thr'), thr), instanced(P('light_taxi'), taxi));
  for (const [x, z] of [[72, -22], [72, -82], [72, -140], [43, -44]]) out.lamps.push({ p: new THREE.Vector3(x + 0.3, 9.2, z), c: [1, 0.8, 0.5], s: 0.9 });

  // ---- the fence round the field: posts and rails from the kit, the mesh a see-through panel ----
  const bays = [];
  for (let x = -140; x < -64; x += 4) bays.push({ x, z: 96, r: 0 });
  for (let x = -64; x < 160; x += 4) bays.push({ x, z: 96, r: 0 });
  for (let z = 92; z > SHORE_Z + 6; z -= 4) bays.push({ x: 160, z: z - 4, r: -Math.PI / 2 });
  scene.add(instanced(P('fence'), bays, { cast: false }));
  scene.add(shared.fenceMesh(bays));

  // ---- trees: a belt outside the fence, clumps on the field's far corners, bushes along the wire ----
  const kinds = { tree_a: [], tree_b: [], tree_c: [], tree_pine: [], bush_a: [], bush_b: [] };
  const names = ['tree_a', 'tree_b', 'tree_c', 'tree_pine'];
  const tree = (x, z, s) => { if (landDist(x, z) < 9 || paved(x, z) < 8) return; kinds[names[Math.floor(rnd() * 4)]].push({ x, z, y: height(x, z) - 0.1, r: rnd() * 6.28, s: s * (0.8 + rnd() * 0.6), sy: 0.9 + rnd() * 0.3 }); };
  for (let z = 110; z > SHORE_Z; z -= 7.5) {
    tree(-74 - rnd() * 10, z + rnd() * 4, 1.1); if (rnd() < 0.8) tree(-92 - rnd() * 30, z + rnd() * 6, 1.3); if (rnd() < 0.6) tree(-130 - rnd() * 60, z + rnd() * 8, 1.5);
    tree(169 + rnd() * 10, z + rnd() * 4, 1.1); if (rnd() < 0.8) tree(186 + rnd() * 30, z + rnd() * 6, 1.3); if (rnd() < 0.6) tree(225 + rnd() * 60, z + rnd() * 8, 1.5);
  }
  for (let x = -70; x < 170; x += 7) { tree(x + rnd() * 4, 104 + rnd() * 10, 1.2); if (rnd() < 0.7) tree(x + rnd() * 6, 122 + rnd() * 30, 1.5); }
  for (let k = 0; k < 5; k++) tree(-40 - rnd() * 16, -520 - rnd() * 60, 1.0);
  for (let k = 0; k < 5; k++) tree(100 + rnd() * 50, -165 - rnd() * 40 - (k < 2 ? 0 : 30), 1.0);
  for (let k = 0; k < 130; k++) {
    const side = rnd() < 0.5 ? -1 : 1, z = 90 - rnd() * 680, x = side < 0 ? -61 + rnd() * 5 : 156 - rnd() * 5;
    if (paved(x, z) > 4 && landDist(x, z) > 5) kinds[rnd() < 0.5 ? 'bush_a' : 'bush_b'].push({ x, z, r: rnd() * 6.28, s: 0.7 + rnd() * 0.9 });
  }
  for (const [x, z] of [[-24, -22], [-27, -25], [-31, -84], [19, -122], [-22, -150], [-35, -210], [22, -95], [-36, -40], [-38, -44], [47, -50], [-36, 20], [-20, 30], [-33, -128], [-36, -131], [-30, -300], [-34, -420], [-28, -505]])
    kinds[rnd() < 0.5 ? 'bush_a' : 'bush_b'].push({ x, z, r: rnd() * 6.28, s: 0.8 + rnd() * 0.5 });
  // a few pines on the bay's bank
  for (const [x, z, s] of [[-33, 46, 1.1], [-38, 52, 0.9], [-44, 40, 1.0]]) kinds.tree_pine.push({ x, z, r: rnd() * 6.28, s });
  for (const k in kinds) if (kinds[k].length) scene.add(instanced(P(k), kinds[k]));

  // ---- the bay: a jetty off the bank, boats, buoys (they ride the swell: main.js) ----
  out.bob = [];
  const afloat = (name, x, z, r, s = 1) => { const o = put(name, x, z, r, s, WATER_Y); o.userData.bob = { ph: x * 0.13 + z * 0.07, y: WATER_Y }; out.bob.push(o); far.push(o); return o; };
  const jz = -96, jx = shoreX(jz) + 3;
  const jetty = put('jetty', jx, jz, Math.PI, 1, WATER_Y + 0.95); far.push(jetty);
  for (const dx of [8.5, 17.0, 25.3]) out.lamps.push({ p: new THREE.Vector3(jx - dx, WATER_Y + 4.1, jz + 0.85), c: [1, 0.75, 0.42], s: 0.5 });
  afloat('sailboat', jx - 20, jz - 5.5, 1.75);
  afloat('rowboat', jx - 9, jz + 3.2, 1.2);
  afloat('sailboat', -210, -330, 0.6, 1.15);
  afloat('sailboat', -330, -520, -0.9, 1.1);
  afloat('sailboat', 140, -700, 2.2, 1.2);
  afloat('rowboat', -78, -24, 2.4);
  for (const [x, z, k] of [[-110, -150, 0], [-150, -430, 1], [-92, -560, 0], [60, -690, 1]]) { afloat(k ? 'buoy_green' : 'buoy_red', x, z, 0, 1.3); out.lamps.push({ p: new THREE.Vector3(x, WATER_Y + 3.1, z), c: k ? [0.1, 1, 0.3] : [1, 0.07, 0.04], s: 0.7, blink: 2 + k }); }

  // ---- forest on the hills: one soft blob per tree, a thousand of them ----
  {
    const g = new THREE.IcosahedronGeometry(1, 1);
    const p = g.attributes.position; const col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { const k = 0.45 + 0.55 * (p.getY(i) * 0.5 + 0.5); col[i * 3] = k; col[i * 3 + 1] = k; col[i * 3 + 2] = k; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
    const N = tier.forest, im = new THREE.InstancedMesh(g, mat, N);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), v = new THREE.Vector3(), c = new THREE.Color();
    let n = 0, tries = 0;
    while (n < N && tries++ < N * 30) {
      const x = (rnd() - 0.5) * 2600, z = -700 + rnd() * 1500, h = height(x, z);
      if (h < 3.5 || landDist(x, z) < 14) continue;
      const r = 5 + rnd() * 5;
      v.set(x, h + r * 0.75, z); s.set(r, r * (0.9 + rnd() * 0.5), r); m.compose(v, q, s); im.setMatrixAt(n, m);
      const t = rnd(); c.setRGB(0.07 + t * 0.07, 0.2 + t * 0.12, 0.035 + t * 0.03); im.setColorAt(n, c); n++;
    }
    im.count = n; im.frustumCulled = false; im.receiveShadow = false;
    scene.add(im); far.push(im);
  }

  // ---- rocks along the sea wall ----
  {
    const g = new THREE.IcosahedronGeometry(1, 1);
    const p = g.attributes.position, r2 = stream(5);
    for (let i = 0; i < p.count; i++) { const k = 1 + (Math.sin(p.getX(i) * 7.1) * Math.sin(p.getY(i) * 5.3 + 1) * 0.18); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.7, p.getZ(i) * k); }
    g.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({ color: new THREE.Color(0.2, 0.19, 0.18), roughness: 0.9, flatShading: true });
    const N = 700, im = new THREE.InstancedMesh(g, mat, N);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), v = new THREE.Vector3(), e = new THREE.Euler(), c = new THREE.Color();
    for (let i = 0; i < N; i++) {
      // along the far end's bank, and along the bay's
      let x, z; const r = 0.6 + rnd() * 1.3;
      if (i % 2) { x = -40 + rnd() * 370; z = shoreZ(x) - 1 - rnd() * 7; } else { z = SHORE_Z + rnd() * 720; x = shoreX(z) - 1 - rnd() * 7; }
      v.set(x, height(x, z) + r * 0.2, z); e.set(rnd() * 3, rnd() * 3, rnd() * 3); q.setFromEuler(e); s.set(r, r, r); m.compose(v, q, s); im.setMatrixAt(i, m);
      const t = 0.7 + rnd() * 0.6; c.setRGB(t, t * 0.98, t * 0.95); im.setColorAt(i, c);
    }
    im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; scene.add(im);
  }

  // ---- the city across the water ----
  const city = prepare(skyG.scene, shared, { cast: false });
  city.traverse(o => { if (o.isMesh && o.geometry.attributes.uv1) o.geometry.setAttribute('lpInfoA', o.geometry.attributes.uv1); });
  const CITY_Z = -985, CITY_X = 230;
  city.position.set(CITY_X, WATER_Y - 2.0, CITY_Z);
  scene.add(city); far.push(city);
  for (const [x, y, z, kind] of lampsJ) out.lamps.push({ p: new THREE.Vector3(CITY_X + x, WATER_Y - 2.0 + z, CITY_Z - y), c: kind ? [1, 0.7, 0.36] : [1, 0.07, 0.04], s: kind ? 2.6 : 3.2, far: 1, blink: kind ? 0 : 3 });

  // ---- far shores: low hills round the horizon in three layers, each paler in the haze than the one in front ----
  {
    const hn = (a, f, o) => 0.5 + 0.3 * Math.sin(a * f + o) + 0.2 * Math.sin(a * f * 2.7 + o * 1.9) + 0.1 * Math.sin(a * f * 6.1 + o * 0.7);
    [[2300, 60, 9, 1.0], [3200, 125, 6, 2.3], [4500, 230, 4.2, 4.1]].forEach(([R, H, f, o], k) => {
      const N = 180, P3 = [], I3 = [];
      for (let i = 0; i <= N; i++) {
        const a = (-125 + 250 * i / N) * Math.PI / 180;
        const x = Math.sin(a) * R, z = -Math.cos(a) * R - 250;
        const h = H * Math.max(0.06, hn(a, f, o) * (0.35 + 0.65 * Math.min(1, Math.abs(a) * 1.3 + (k ? 0.5 : 0))));   // the nearest layer leaves the city's back open
        P3.push(x, -6, z, x, h, z);
        if (i < N) I3.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P3, 3)); g.setIndex(I3); g.computeVertexNormals();
      const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: new THREE.Color(0.07, 0.14, 0.09), roughness: 1, side: THREE.DoubleSide }));
      mesh.frustumCulled = false; scene.add(mesh); far.push(mesh);
    });
  }

  // ---- the windsock: built here because it flies ----
  {
    const L = 3.0, seg = 18, ring = 12, P3 = [], C3 = [], I3 = [];
    for (let i = 0; i <= seg; i++) for (let j = 0; j < ring; j++) {
      const t = i / seg, a = j / ring * Math.PI * 2, r = 0.46 - 0.24 * t;
      P3.push(t * L, Math.cos(a) * r, Math.sin(a) * r);
      const orange = Math.floor(t * 5) % 2 === 0;
      C3.push(...(orange ? [0.9, 0.22, 0.02] : [0.9, 0.88, 0.82]));
    }
    for (let i = 0; i < seg; i++) for (let j = 0; j < ring; j++) { const a = i * ring + j, b = i * ring + (j + 1) % ring, c = a + ring, d = b + ring; I3.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P3, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C3, 3)); g.setIndex(I3); g.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide });
    mat.onBeforeCompile = sh => {
      sh.uniforms.uTime = shared.time;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          { float t = position.x / 3.0;
            float wv = sin(uTime * 5.0 - position.x * 2.6) * 0.14 + sin(uTime * 2.3 - position.x * 1.4) * 0.12;
            transformed.y += wv * t - t * t * (0.75 + 0.2 * sin(uTime * 0.9));      // it droops, and lifts in the gusts
            transformed.z += sin(uTime * 3.7 - position.x * 2.0) * 0.1 * t; }`);
    };
    const sock = new THREE.Mesh(g, mat); sock.position.set(21.5, 6.25, -41); sock.rotation.y = -0.5; sock.castShadow = true; sock.frustumCulled = false;
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.03, 6, 20), new THREE.MeshStandardMaterial({ color: 0x777777, metalness: 0.8, roughness: 0.4 })); hoop.rotation.y = Math.PI / 2; sock.add(hoop);
    scene.add(sock); out.sock = sock;
  }
  return out;
}
