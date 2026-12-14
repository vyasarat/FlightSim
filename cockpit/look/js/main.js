// THE SHOWPIECE (cockpit/look/): one small scene at the look the game could have -- his red plane at the start of the
// New York runway. No game code is loaded and nothing in the game links here. three.js r187 as ES modules from
// vendor/ (an import map in index.html, no build step). WebGL2.
//
//   ?t=golden|midday   the light (default golden)        ?q=high|med|low   the quality tier (default: probed)
//   ?fps=1             a small frame-rate number          ?rig=1            no loop: window.__look.frame(t) draws one
// Every look number lives in presets.js (light) and TIERS below (cost).
import * as THREE from 'three';
import { PRESETS } from './presets.js';
import { makeNoise, skyUniforms, makeSky, makeEnv } from './sky.js';
import { makeGround, makeGrass, makeFlowers, WATER_Y } from './ground.js';
import { makeWater } from './water.js';
import { makePost } from './post.js';
import { buildWorld, makeShared, stream } from './world.js';

const Q = new URLSearchParams(location.search);
const RIG = Q.get('rig') === '1';

const TIERS = {
  high: { dpr: 2.0, samples: 4, ao: true, aoScale: 0.5, bloomScale: 0.5, shadowFar: 4096, shadowHero: 4096, grass: 1.0, reflect: 0.5, forest: 1200 },
  med: { dpr: 1.5, samples: 4, ao: true, aoScale: 0.5, bloomScale: 0.25, shadowFar: 2048, shadowHero: 2048, grass: 0.55, reflect: 0.35, forest: 1200 },
  low: { dpr: 1.0, samples: 2, ao: false, aoScale: 0.5, bloomScale: 0.25, shadowFar: 2048, shadowHero: 1024, grass: 0.25, reflect: 0, forest: 1200 },
};
const GRASS_MAX = 38000, FLOWERS = 2600;
const CAM = { loop: 26, fovLand: 44, fovPort: 60, az0: -10, azSwing: 17, r0: 9.2, rSwing: 1.4, h0: 2.2, hSwing: 1.0, target: [1.0, 2.3, -10], targetPort: [0.5, 2.3, -4] };

// ---- two static shadow maps for one sun: a tight one round the hero, a wide one for the field. three gives every
// material the maps of both directional lights; this patch makes light 0 read the tight map where it reaches and the
// wide one elsewhere (light 1 only carries the tight map: its own light is nothing). ----
THREE.ShaderChunk.shadowmap_pars_fragment += /* glsl */`
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 1
float lpSunShadow() {
  DirectionalLightShadow s0 = directionalLightShadows[ 0 ];
  DirectionalLightShadow s1 = directionalLightShadows[ 1 ];
  float wide = getShadow( directionalShadowMap[ 0 ], s0.shadowMapSize, s0.shadowIntensity, s0.shadowBias, s0.shadowRadius, vDirectionalShadowCoord[ 0 ] );
  vec3 q = vDirectionalShadowCoord[ 1 ].xyz / vDirectionalShadowCoord[ 1 ].w;
  vec2 e = abs( q.xy - 0.5 ) * 2.0;
  float edge = max( e.x, e.y );
  if ( edge < 1.0 && q.z > 0.0 && q.z < 1.0 ) {
    float tight = getShadow( directionalShadowMap[ 1 ], s1.shadowMapSize, s1.shadowIntensity, s1.shadowBias, s1.shadowRadius, vDirectionalShadowCoord[ 1 ] );
    return mix( tight, wide, smoothstep( 0.82, 1.0, edge ) );
  }
  return wide;
}
#endif
`;
{
  const from = 'directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;';
  if (!THREE.ShaderChunk.lights_fragment_begin.includes(from)) console.error('look: the shadow patch did not find its line');
  THREE.ShaderChunk.lights_fragment_begin = THREE.ShaderChunk.lights_fragment_begin.replace(from, `
    #if NUM_DIR_LIGHT_SHADOWS > 1
      directLight.color *= ( directLight.visible && receiveShadow ) ? ( UNROLLED_LOOP_INDEX == 0 ? lpSunShadow() : 1.0 ) : 1.0;
    #else
      ${from}
    #endif`);
}

const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: RIG });
renderer.info.autoReset = false;   // one count per frame over every pass
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
renderer.toneMapping = THREE.NoToneMapping;
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;   // the finishing pass does the display transform itself

const scene = new THREE.Scene(), mirror = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(CAM.fovLand, 1, 0.35, 9000);
const timeU = { value: 0 };
const noise = makeNoise(256, 11);
const skyU = skyUniforms(noise);
const dome = makeSky(skyU); scene.add(dome);
const envOf = makeEnv(renderer, dome);
const post = makePost(renderer, skyU);
const shared = makeShared(timeU, noise);

const sun = new THREE.DirectionalLight(0xffffff, 1), sunHero = new THREE.DirectionalLight(0xffffff, 1e-5);
for (const [l, half, depth] of [[sun, 175, 900], [sunHero, 12, 700]]) {
  l.castShadow = true;
  const c = l.shadow.camera; c.left = -half; c.right = half; c.top = half; c.bottom = -half; c.near = 1; c.far = depth; c.updateProjectionMatrix();
  scene.add(l, l.target);
}
sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.12; sun.shadow.radius = 2.2;
sunHero.shadow.bias = -0.0004; sunHero.shadow.normalBias = 0.02; sunHero.shadow.radius = 3.6;
sun.target.position.set(40, 0, -70); sunHero.target.position.set(0, 0, 0);
const mirrorSun = new THREE.DirectionalLight(0xffffff, 1); mirror.add(mirrorSun, mirrorSun.target);

let tierName = 'high', tier = TIERS.high, world = null, grass = null, water = null, reflectRT = null, presetName = 'golden', lampPts = null, birds = [];
const stats = { calls: 0, tris: 0 };
const far = [], bobs = [];   // what the water mirrors; what rides the swell (with its mirror twin)
const mirrorGroup = new THREE.Group(); mirrorGroup.scale.y = -1; mirrorGroup.position.y = 2 * WATER_Y; mirror.add(mirrorGroup);
const mirrorDome = makeSky(skyU); mirrorDome.scale.y = -1; mirror.add(mirrorDome);

// ---- every lamp also carries a soft glow that never shrinks below a couple of pixels, so far lights do not flicker ----
function makeLamps(list) {
  const g = new THREE.BufferGeometry();
  const P = [], C = [], S = [];
  for (const l of list) { P.push(l.p.x, l.p.y, l.p.z); C.push(...l.c); S.push(l.s, l.blink || 0, l.far || 0); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('info', new THREE.Float32BufferAttribute(S, 3));
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: timeU, uScale: { value: 1 }, uGlow: { value: 1 } },
    vertexShader: /* glsl */`
      attribute vec3 info; uniform float uTime; uniform float uScale; uniform float uGlow; varying vec3 vC;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        float px = info.x * uScale / max(-mv.z, 0.1);
        float mn = uScale / 420.0 + 1.6;
        float k = min(1.0, px / mn); k = max(k * k, 0.07);
        gl_PointSize = max(px, mn);
        float blink = info.y < 0.5 ? 1.0 : pow(max(sin(uTime * (1.6 + info.y * 0.37) + info.y * 2.1 + position.x * 0.05), 0.0), 6.0) * 1.6 + 0.15;
        vC = color * k * blink * uGlow * 3.0;
      }`,
    fragmentShader: /* glsl */`
      varying vec3 vC;
      void main() { vec2 q = gl_PointCoord - 0.5; float r = dot(q, q) * 4.0; float a = exp(-r * 5.5) + 0.25 * exp(-r * 1.6) * (1.0 - r); gl_FragColor = vec4(vC * max(a, 0.0) * step(r, 1.0), 1.0); }`,
    blending: THREE.AdditiveBlending, depthWrite: false, depthTest: true, transparent: true, vertexColors: true,
  });
  const p = new THREE.Points(g, mat); p.frustumCulled = false; p.renderOrder = 8;
  return p;
}

// ---- a few birds, far off, circling ----
function makeBirds(n) {
  const rnd = stream(77);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.25, 0, 0, 0.3, -1, 0, 0.1, 0, 0, -0.25, 1, 0, 0.1, 0, 0, 0.3, -1, 0, 0.1, -1.9, 0, 0.35, -1, 0, -0.12, 1, 0, 0.1, 1, 0, -0.12, 1.9, 0, 0.35], 3));
  const mat = new THREE.MeshBasicMaterial({ color: 0x15171c, side: THREE.DoubleSide });
  mat.onBeforeCompile = sh => {
    sh.uniforms.uTime = timeU;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        { float ph = modelMatrix[3].x * 0.3; float f = sin(uTime * 7.0 + ph); float ax = abs(position.x);
          transformed.y += ax * f * 0.42 - max(ax - 1.0, 0.0) * f * 0.25 * sign(f); }`);
  };
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(g, mat); m.frustumCulled = false;
    const flock = i < n * 0.6 ? 0 : 1;
    m.userData = { cx: flock ? 160 : -60, cz: flock ? -330 : -260, r: (flock ? 70 : 95) + rnd() * 30, h: (flock ? 62 : 44) + rnd() * 14, w: (0.085 + rnd() * 0.02) * (flock ? -1 : 1), ph: rnd() * 1.2 + i * 0.22 };
    m.scale.setScalar(0.75 + rnd() * 0.3);
    scene.add(m); birds.push(m);
  }
}

function applyPreset(name) {
  const p = PRESETS[name]; presetName = name;
  const az = THREE.MathUtils.degToRad(p.sunAz), el = THREE.MathUtils.degToRad(p.sunEl);
  const dir = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
  skyU.uSunDir.value.copy(dir); skyU.uSunCol.value.setRGB(...p.sunCol);
  skyU.uZenith.value.setRGB(...p.zenith); skyU.uHorizonSun.value.setRGB(...p.horizonSun); skyU.uHorizonAnti.value.setRGB(...p.horizonAnti); skyU.uGround.value.setRGB(...p.ground);
  skyU.uGlow.value.set(...p.glow); skyU.uCloudLit.value.setRGB(...p.cloudLit); skyU.uCloudDark.value.setRGB(...p.cloudDark);
  skyU.uCloud.value.x = p.cloud[0]; skyU.uCloud.value.y = p.cloud[1];
  for (const l of [sun, sunHero]) l.position.copy(l.target.position).addScaledVector(dir, l === sun ? 450 : 350);
  sun.color.setRGB(...p.sunLight); sun.intensity = p.sunIntensity;
  mirrorSun.color.copy(sun.color); mirrorSun.intensity = sun.intensity; mirrorSun.position.set(dir.x, -dir.y, dir.z).multiplyScalar(100);   // (the mirrored world is lit from the mirrored sun)
  const env = envOf();
  scene.environment = env; mirror.environment = env; scene.environmentIntensity = p.envIntensity; mirror.environmentIntensity = p.envIntensity;
  post.preset(p);
  shared.uLit.value = p.windowsLit;
  for (const m of shared.glows) m.emissiveIntensity = m.userData.glow * (0.35 + 0.65 * p.lampGlow);
  if (lampPts) lampPts.material.uniforms.uGlow.value = p.lampGlow;
  if (water) { water.material.uniforms.uDeep.value.setRGB(...p.water.deep); water.material.uniforms.uShallow.value.setRGB(...p.water.shallow); }
  renderer.shadowMap.needsUpdate = true;
}

function applyTier(name) {
  tierName = name; tier = TIERS[name];
  sun.shadow.mapSize.set(tier.shadowFar, tier.shadowFar); sunHero.shadow.mapSize.set(tier.shadowHero, tier.shadowHero);
  for (const l of [sun, sunHero]) if (l.shadow.map) { l.shadow.map.dispose(); l.shadow.map = null; }
  renderer.shadowMap.needsUpdate = true;
  if (grass) grass.count = Math.floor(grass.userData.full * tier.grass);
  resize();
}

function resize() {
  const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, tier.dpr);
  renderer.setPixelRatio(1); renderer.setSize(Math.round(w * dpr), Math.round(h * dpr), false);
  const W = Math.round(w * dpr), H = Math.round(h * dpr);
  camera.aspect = W / H; camera.fov = W >= H ? CAM.fovLand : CAM.fovPort; camera.updateProjectionMatrix();
  post.resize(W, H, { ao: tier.ao, aoScale: tier.aoScale, bloomScale: tier.bloomScale, samples: tier.samples });
  if (reflectRT) { reflectRT.dispose(); reflectRT = null; }
  if (tier.reflect > 0) reflectRT = new THREE.WebGLRenderTarget(Math.round(W * tier.reflect), Math.round(H * tier.reflect), { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true });
  if (water) { water.material.uniforms.uRes.value.set(W, H); water.material.uniforms.uReflect.value = reflectRT ? reflectRT.texture : null; water.material.uniforms.uReflectOn.value = reflectRT ? 1 : 0; }
  if (lampPts) lampPts.material.uniforms.uScale.value = H * 0.5 / Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
}

// ---- the camera: a slow drift round the hero (one loop every CAM.loop seconds); a drag turns it further ----
const drag = { yaw: 0, pitch: 0, vyaw: 0, vpitch: 0, down: false, x: 0, y: 0 };
function placeCamera(t) {
  const u = (t / CAM.loop) * Math.PI * 2;
  const az = THREE.MathUtils.degToRad(CAM.az0 + CAM.azSwing * Math.sin(u)) + drag.yaw;
  const r = CAM.r0 + CAM.rSwing * Math.cos(u * 1.0 + 0.6);
  const h = Math.max(0.5, CAM.h0 + CAM.hSwing * Math.sin(u + 1.9) + drag.pitch * 6);
  const portrait = camera.aspect < 1;
  const rr = r * (portrait ? 1.12 : 1);
  camera.position.set(Math.sin(az) * rr, h, Math.cos(az) * rr);
  // look past the plane, down the runway; a drag swings the aim round with the camera so the plane stays in frame
  const T = portrait ? CAM.targetPort : CAM.target, tx = T[0], tz = T[2], c = Math.cos(drag.yaw), s = Math.sin(drag.yaw);
  camera.lookAt(tx * c + tz * s * 1.0, CAM.target[1] + (portrait ? 0.9 : 0), -tx * s + tz * c);
  camera.updateMatrixWorld();
}
canvas.addEventListener('pointerdown', e => { drag.down = true; drag.x = e.clientX; drag.y = e.clientY; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', e => {
  if (!drag.down) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
  drag.vyaw = -dx * 0.006; drag.vpitch = dy * 0.004; drag.yaw += drag.vyaw; drag.pitch = Math.max(-0.25, Math.min(1.6, drag.pitch + drag.vpitch));
});
const up = () => { drag.down = false; };
canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);

function frame(t) {
  timeU.value = t;
  skyU.uCloud.value.z = t * 0.0011; skyU.uCloud.value.w = t * 0.0004;
  if (world) {
    world.prop.rotation.z = t * 9.0;
    for (const s of world.spin) s.o.rotation.y = t * s.w;
    if (world.plane) { world.plane.position.y = Math.sin(t * 31) * 0.0012; world.plane.rotation.z = Math.sin(t * 2.1) * 0.0015; }   // the idling engine shivers the airframe
  }
  for (const b of birds) { const d = b.userData, a = t * d.w + d.ph; b.position.set(d.cx + Math.cos(a) * d.r, d.h + Math.sin(a * 2.3) * 3, d.cz + Math.sin(a) * d.r); b.rotation.set(0, -a + (d.w > 0 ? Math.PI : 0), Math.sin(a * 2.3) * 0.2); }
  for (const [o, c] of bobs) { const b = o.userData.bob; o.position.y = b.y + Math.sin(t * 0.9 + b.ph) * 0.07; o.rotation.z = Math.sin(t * 0.7 + b.ph * 1.3) * 0.035; o.rotation.x = Math.sin(t * 0.55 + b.ph) * 0.02; c.position.y = o.position.y; c.rotation.z = o.rotation.z; c.rotation.x = o.rotation.x; }
  if (!drag.down) { drag.yaw += drag.vyaw; drag.vyaw *= 0.92; }
  placeCamera(t);
  if (reflectRT && water) {
    renderer.setRenderTarget(reflectRT); renderer.clear(); renderer.render(mirror, camera);
  }
  post.render(scene, camera, t);
  stats.calls = renderer.info.render.calls; stats.tris = renderer.info.render.triangles; renderer.info.reset();
}

// ---- boot ----
async function boot() {
  const want = Q.get('q'); applyTierQuiet(TIERS[want] ? want : 'high');
  scene.add(makeGround(skyU, noise));
  water = makeWater(skyU, timeU); scene.add(water);
  world = await buildWorld(scene, far, shared, tier);
  const rnd = stream(4242);
  grass = makeGrass(GRASS_MAX, rnd, timeU); grass.userData.full = grass.count; scene.add(grass);
  scene.add(makeFlowers(FLOWERS, rnd, timeU));
  lampPts = makeLamps(world.lamps); scene.add(lampPts);
  makeBirds(7);
  for (const o of far) { const c = o.clone(); mirrorGroup.add(c); if (o.userData.bob) bobs.push([o, c]); }
  const farLamps = makeLamps(world.lamps.filter(l => l.far)); farLamps.material = lampPts.material; mirrorGroup.add(farLamps);
  applyTier(tierName);
  applyPreset(PRESETS[Q.get('t')] ? Q.get('t') : 'golden');
  if (Q.get('tm')) post.tone({ agx: 0, neutral: 1, aces: 2 }[Q.get('tm')] ?? 1);
  addEventListener('resize', resize);
  // compile everything before the first frame is shown
  placeCamera(0);
  frame(0);
  window.__look = { ready: true, frame, setPreset: applyPreset, setTier: applyTier, post, renderer, scene, camera, CAM, PRESETS, TIERS, drag, info: () => ({ tier: tierName, preset: presetName, calls: stats.calls, tris: stats.tris, size: [canvas.width, canvas.height] }) };
  if (RIG) return;
  loop(!TIERS[want]);
}
function applyTierQuiet(name) { tierName = name; tier = TIERS[name]; }

function loop(probe) {
  const fpsEl = Q.get('fps') === '1' ? document.getElementById('fps') : null;
  if (fpsEl) fpsEl.style.display = 'block';
  let t0 = null, last = 0, acc = [], settled = !probe, warm = 0, shown = 0, frames = 0;
  const tick = now => {
    requestAnimationFrame(tick);
    if (t0 === null) { t0 = now; last = now; }
    const dt = now - last; last = now;
    frame((now - t0) / 1000);
    frames++;
    if (fpsEl && now - shown > 500) { fpsEl.textContent = String(Math.round(frames * 1000 / (now - shown))); shown = now; frames = 0; }
    // the probe: after a warm-up, forty frames; if the median is slower than a 50 fps frame, step down a tier and try again
    if (!settled && ++warm > 30) {
      acc.push(dt);
      if (acc.length >= 40) {
        acc.sort((a, b) => a - b); const med = acc[20]; acc = []; warm = 0;
        if (med > 20 && tierName !== 'low') applyTier(tierName === 'high' ? 'med' : 'low'); else settled = true;
      }
    }
  };
  requestAnimationFrame(tick);
}

boot().catch(e => { console.error(e); window.__look = { ready: false, error: String(e && e.stack || e) }; });
