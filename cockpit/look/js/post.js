// THE FINISHING PASS (the showpiece). The scene is drawn once into a multisampled half-float target with its depth
// kept; then:
//   1. ambient occlusion from that depth (half resolution, depth-aware blur) -- the dark in corners and under things
//   2. a composite: AO, and haze -- distance fades into the sky's own colour in that direction, thicker near the ground
//   3. bloom: a soft-kneed bright pass down a mip chain and back up
//   4. the grade: exposure, AgX tone mapping, warm highlights over cool shadows, saturation, vignette, dither
// Quality tiers switch AO off and shrink the buffers (main.js).
import * as THREE from 'three';
import { SKY_GLSL } from './sky.js';

const VS = /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const tri = new THREE.BufferGeometry();
tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
tri.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));

const DEPTH_GLSL = /* glsl */`
uniform sampler2D tDepth; uniform mat4 uInvProj;
vec3 viewPos(vec2 uv) { float d = texture2D(tDepth, uv).x; vec4 v = uInvProj * vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0); return v.xyz / v.w; }
`;

export function makePost(renderer, skyU) {
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.Mesh(tri, null); quad.frustumCulled = false;
  const qscene = new THREE.Scene(); qscene.add(quad);
  const pass = (mat, target) => { quad.material = mat; renderer.setRenderTarget(target); renderer.render(qscene, cam); };
  const mk = (fs, uniforms) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms, depthTest: false, depthWrite: false });
  const HF = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };

  let scene, ao0, ao1, comp, mips = [], W = 0, H = 0, opts = { ao: true, aoScale: 0.5, bloomScale: 0.5, samples: 4 };

  const aoMat = mk(/* glsl */`
    ${DEPTH_GLSL}
    uniform vec2 uPx; uniform float uProjScale; uniform float uRadius; uniform float uIntensity;
    varying vec2 vUv;
    float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
    void main() {
      float d = texture2D(tDepth, vUv).x;
      if (d >= 0.99999) { gl_FragColor = vec4(1.0); return; }
      vec3 P = viewPos(vUv);
      vec3 r = viewPos(vUv + vec2(uPx.x, 0.0)), l = viewPos(vUv - vec2(uPx.x, 0.0));
      vec3 u = viewPos(vUv + vec2(0.0, uPx.y)), b = viewPos(vUv - vec2(0.0, uPx.y));
      vec3 dx = abs(r.z - P.z) < abs(P.z - l.z) ? r - P : P - l;
      vec3 dy = abs(u.z - P.z) < abs(P.z - b.z) ? u - P : P - b;
      vec3 N = normalize(cross(dx, dy));
      float dist = -P.z;
      // a wider reach far away, so buildings and trees still sit in their own shade
      float R = uRadius * (1.0 + dist * 0.03);
      float rpx = clamp(R * uProjScale / dist, 3.0, 70.0);
      float n = ign(gl_FragCoord.xy);
      float sum = 0.0;
      const int NS = 11;
      for (int i = 0; i < NS; i++) {
        float a = (float(i) + n) / float(NS);
        float ang = a * 6.2831853 * 2.61 + n * 6.2831853;
        vec2 off = vec2(cos(ang), sin(ang)) * (0.08 + a) * rpx * uPx;
        vec3 v = viewPos(vUv + off) - P;
        float vv = dot(v, v), vn = dot(v, N);
        float f = max(1.0 - vv / (R * R), 0.0);
        sum += f * f * max(vn - 0.012 * dist - 0.01, 0.0) / (vv + 0.004 * R * R);
      }
      float ao = max(0.0, 1.0 - sum * uIntensity * R * 2.0 / float(NS));
      ao = mix(ao, 1.0, smoothstep(250.0, 700.0, dist));
      gl_FragColor = vec4(ao, dist, 0.0, 1.0);
    }`, { tDepth: { value: null }, uInvProj: { value: new THREE.Matrix4() }, uPx: { value: new THREE.Vector2() }, uProjScale: { value: 1 }, uRadius: { value: 0.75 }, uIntensity: { value: 1.25 } });

  const blurMat = mk(/* glsl */`
    uniform sampler2D tAO; uniform vec2 uDir; varying vec2 vUv;
    void main() {
      vec2 c = texture2D(tAO, vUv).xy;
      float sum = c.x * 0.2, wsum = 0.2;
      for (int i = -4; i <= 4; i++) {
        if (i == 0) continue;
        vec2 s = texture2D(tAO, vUv + uDir * float(i)).xy;
        float w = (0.18 - 0.03 * abs(float(i))) * max(0.0, 1.0 - abs(s.y - c.y) / (0.04 * c.y + 0.05));
        sum += s.x * w; wsum += w;
      }
      gl_FragColor = vec4(sum / wsum, c.y, 0.0, 1.0);
    }`, { tAO: { value: null }, uDir: { value: new THREE.Vector2() } });

  const compMat = mk(/* glsl */`
    ${DEPTH_GLSL}
    ${SKY_GLSL}
    uniform sampler2D tScene; uniform sampler2D tAO; uniform float uAO; uniform mat4 uCamWorld; uniform vec3 uCamPos;
    uniform vec3 uHaze; uniform vec3 uHazeTint; uniform float uTime; uniform float uShimmer;
    varying vec2 vUv;
    void main() {
      vec2 uv = vUv;
      float d0 = texture2D(tDepth, uv).x;
      vec3 P0 = viewPos(uv);
      // heat shimmer: the air just above far ground wobbles
      vec3 dir0 = normalize(mat3(uCamWorld) * P0);
      float sh = uShimmer * smoothstep(90.0, 420.0, -P0.z) * (1.0 - smoothstep(0.0, 0.035, abs(dir0.y + 0.004))) * step(d0, 0.99999);
      if (sh > 0.001) {
        float n = texture2D(uNoise, vec2(uv.x * 9.0, uv.y * 30.0 - uTime * 0.6)).r - 0.5;
        uv.y += n * 0.0035 * sh; uv.x += n * 0.0012 * sh;
      }
      vec3 col = texture2D(tScene, uv).rgb;
      float d = texture2D(tDepth, uv).x;
      if (d < 0.99999) {
        vec3 P = viewPos(uv);
        float ao = mix(1.0, texture2D(tAO, uv).x, uAO);
        // occlusion takes the sky's light first: shade goes cool, not grey
        col *= pow(vec3(ao), vec3(1.25, 1.1, 0.92));
        float dist = length(P);
        vec3 dir = mat3(uCamWorld) * (P / dist);
        // haze thins with height: integrate the density along the ray
        float b = uHaze.y, dy = dir.y * dist;
        float od = uHaze.x * dist * exp(-b * max(uCamPos.y, 0.0)) * (abs(b * dy) > 1e-3 ? (1.0 - exp(-b * dy)) / (b * dy) : 1.0);
        float fog = (1.0 - exp(-od)) * uHaze.z;
        vec3 hz = lpAir(normalize(vec3(dir.x, max(dir.y, 0.0) * 0.4 + 0.035, dir.z))) * uHazeTint;
        col = mix(col, hz, fog);
      }
      gl_FragColor = vec4(col, 1.0);
    }`, Object.assign({ tDepth: { value: null }, uInvProj: { value: new THREE.Matrix4() }, tScene: { value: null }, tAO: { value: null }, uAO: { value: 1 },
    uCamWorld: { value: new THREE.Matrix4() }, uCamPos: { value: new THREE.Vector3() }, uHaze: { value: new THREE.Vector3() }, uHazeTint: { value: new THREE.Color(1, 1, 1) },
    uTime: { value: 0 }, uShimmer: { value: 1 } }, skyU));

  // bloom: 13-tap downsample (with a soft knee on the first), 9-tap tent upsample
  const downMat = mk(/* glsl */`
    uniform sampler2D tSrc; uniform vec2 uPx; uniform float uKnee; varying vec2 vUv;
    vec3 pre(vec3 c) {
      if (uKnee <= 0.0) return c;
      c = min(c, vec3(40.0));
      float br = max(c.r, max(c.g, c.b));
      float soft = clamp(br - uKnee + 0.5, 0.0, 1.0); soft = soft * soft * 0.5;
      return c * max(soft, br - uKnee) / max(br, 1e-4);
    }
    void main() {
      vec3 a = pre(texture2D(tSrc, vUv + uPx * vec2(-2.0, 2.0)).rgb), b = pre(texture2D(tSrc, vUv + uPx * vec2(0.0, 2.0)).rgb), c = pre(texture2D(tSrc, vUv + uPx * vec2(2.0, 2.0)).rgb);
      vec3 d = pre(texture2D(tSrc, vUv + uPx * vec2(-2.0, 0.0)).rgb), e = pre(texture2D(tSrc, vUv).rgb), f = pre(texture2D(tSrc, vUv + uPx * vec2(2.0, 0.0)).rgb);
      vec3 g = pre(texture2D(tSrc, vUv + uPx * vec2(-2.0, -2.0)).rgb), h = pre(texture2D(tSrc, vUv + uPx * vec2(0.0, -2.0)).rgb), i = pre(texture2D(tSrc, vUv + uPx * vec2(2.0, -2.0)).rgb);
      vec3 j = pre(texture2D(tSrc, vUv + uPx * vec2(-1.0, 1.0)).rgb), k = pre(texture2D(tSrc, vUv + uPx * vec2(1.0, 1.0)).rgb);
      vec3 l = pre(texture2D(tSrc, vUv + uPx * vec2(-1.0, -1.0)).rgb), m = pre(texture2D(tSrc, vUv + uPx * vec2(1.0, -1.0)).rgb);
      gl_FragColor = vec4(e * 0.125 + (a + c + g + i) * 0.03125 + (b + d + f + h) * 0.0625 + (j + k + l + m) * 0.125, 1.0);
    }`, { tSrc: { value: null }, uPx: { value: new THREE.Vector2() }, uKnee: { value: 0 } });
  const upMat = mk(/* glsl */`
    uniform sampler2D tSrc; uniform vec2 uPx; varying vec2 vUv;
    void main() {
      vec3 s = texture2D(tSrc, vUv).rgb * 4.0;
      s += (texture2D(tSrc, vUv + uPx * vec2(1.0, 0.0)).rgb + texture2D(tSrc, vUv + uPx * vec2(-1.0, 0.0)).rgb + texture2D(tSrc, vUv + uPx * vec2(0.0, 1.0)).rgb + texture2D(tSrc, vUv + uPx * vec2(0.0, -1.0)).rgb) * 2.0;
      s += texture2D(tSrc, vUv + uPx).rgb + texture2D(tSrc, vUv - uPx).rgb + texture2D(tSrc, vUv + uPx * vec2(1.0, -1.0)).rgb + texture2D(tSrc, vUv + uPx * vec2(-1.0, 1.0)).rgb;
      gl_FragColor = vec4(s / 16.0, 1.0);
    }`, { tSrc: { value: null }, uPx: { value: new THREE.Vector2() } });
  upMat.blending = THREE.AdditiveBlending; upMat.transparent = true;

  const finalMat = mk(/* glsl */`
    uniform sampler2D tComp; uniform sampler2D tBloom; uniform float uBloom; uniform float uExposure; uniform vec3 uLift; uniform vec3 uGain;
    uniform float uSat; uniform float uContrast; uniform float uVignette; uniform float uAspect;
    varying vec2 vUv;
    // AgX (Troy Sobotka's; the minimal fit by Benjamin Wrensch, as three.js ships it), then our own grade
    vec3 agxContrast(vec3 x) {
      vec3 x2 = x * x, x4 = x2 * x2;
      return 15.5 * x4 * x2 - 40.14 * x4 * x + 31.96 * x4 - 6.868 * x2 * x + 0.4298 * x2 + 0.1191 * x - 0.00232;
    }
    vec3 agx(vec3 c) {
      const mat3 inM = mat3(0.842479062253094, 0.0423282422610123, 0.0423756549057051, 0.0784335999999992, 0.878468636469772, 0.0784336, 0.0792237451477643, 0.0791661274605434, 0.879142973793104);
      const mat3 outM = mat3(1.19687900512017, -0.0528968517574562, -0.0529716355144438, -0.0980208811401368, 1.15190312990417, -0.0980434501171241, -0.0990297440797205, -0.0989611768448433, 1.15107367264116);
      c = inM * c;
      c = clamp((log2(max(c, 1e-10)) + 12.47393) / 16.5, 0.0, 1.0);
      c = agxContrast(c);
      c = outM * c;
      return pow(max(c, 0.0), vec3(2.2));   // back to linear
    }
    // the Khronos PBR Neutral curve: keeps hue and saturation until the very top (the hero's red stays red)
    vec3 neutral(vec3 c) {
      float x = min(c.r, min(c.g, c.b));
      float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
      c -= offset;
      float peak = max(c.r, max(c.g, c.b));
      if (peak < 0.76) return c;
      float d = 1.0 - 0.76;
      float newPeak = 1.0 - d * d / (peak + d - 0.76);
      c *= newPeak / peak;
      float g = 1.0 - 1.0 / (0.15 * (peak - newPeak) + 1.0);
      return mix(c, vec3(newPeak), g);
    }
    // ACES (Stephen Hill's fit, as three.js ships it)
    vec3 aces(vec3 c) {
      const mat3 inM = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777);
      const mat3 outM = mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602);
      c = inM * (c / 0.6);
      vec3 a = c * (c + 0.0245786) - 0.000090537, b = c * (0.983729 * c + 0.4329510) + 0.238081;
      return clamp(outM * (a / b), 0.0, 1.0);
    }
    uniform int uTone;
    float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
    void main() {
      vec3 col = texture2D(tComp, vUv).rgb + texture2D(tBloom, vUv).rgb * uBloom;
      col *= uExposure;
      col = uTone == 0 ? agx(col) : (uTone == 1 ? neutral(col) : aces(col));
      // the grade: lift the shadows toward blue, pull the highlights warm, then contrast and saturation
      float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = col * mix(vec3(1.0), uGain, smoothstep(0.0, 0.7, l)) + uLift * (1.0 - smoothstep(0.0, 0.45, l));
      col = max(col, 0.0);
      vec3 g = pow(col, vec3(1.0 / 2.2));
      g = mix(vec3(0.5), g, uContrast);
      float lg = dot(g, vec3(0.2126, 0.7152, 0.0722));
      g = mix(vec3(lg), g, uSat);
      vec2 q = (vUv - 0.5) * vec2(uAspect > 1.0 ? 1.0 : uAspect, uAspect > 1.0 ? 1.0 / uAspect : 1.0);
      g *= 1.0 - uVignette * smoothstep(0.25, 0.85, length(q) * 1.25);
      g += (ign(gl_FragCoord.xy) - 0.5) / 255.0;
      gl_FragColor = vec4(clamp(g, 0.0, 1.0), 1.0);
    }`, { tComp: { value: null }, tBloom: { value: null }, uBloom: { value: 0.08 }, uExposure: { value: 1 }, uLift: { value: new THREE.Vector3() }, uGain: { value: new THREE.Vector3(1, 1, 1) },
    uSat: { value: 1 }, uContrast: { value: 1 }, uVignette: { value: 0.3 }, uAspect: { value: 1 }, uTone: { value: 1 } });

  function resize(w, h, o) {
    Object.assign(opts, o || {});
    W = w; H = h;
    for (const t of [scene, ao0, ao1, comp, ...mips]) if (t) { if (t.depthTexture) t.depthTexture.dispose(); t.dispose(); }
    const depth = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
    depth.minFilter = depth.magFilter = THREE.NearestFilter;
    scene = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: opts.samples, depthTexture: depth, depthBuffer: true, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    const aw = Math.max(2, Math.round(w * opts.aoScale)), ah = Math.max(2, Math.round(h * opts.aoScale));
    const AOF = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };
    ao0 = new THREE.WebGLRenderTarget(aw, ah, AOF); ao1 = new THREE.WebGLRenderTarget(aw, ah, AOF);
    comp = new THREE.WebGLRenderTarget(w, h, HF);
    mips = [];
    let mw = Math.round(w * opts.bloomScale), mh = Math.round(h * opts.bloomScale);
    for (let i = 0; i < 6 && mw > 8 && mh > 8; i++) { mips.push(new THREE.WebGLRenderTarget(mw, mh, HF)); mw = Math.round(mw / 2); mh = Math.round(mh / 2); }
    finalMat.uniforms.uAspect.value = w / h;
  }

  function render(sceneGraph, camera, time) {
    renderer.setRenderTarget(scene);
    renderer.clear();
    renderer.render(sceneGraph, camera);
    const inv = camera.projectionMatrixInverse;
    if (opts.ao) {
      const u = aoMat.uniforms;
      u.tDepth.value = scene.depthTexture; u.uInvProj.value.copy(inv); u.uPx.value.set(1 / ao0.width, 1 / ao0.height);
      u.uProjScale.value = 0.5 * ao0.height * camera.projectionMatrix.elements[5];
      pass(aoMat, ao0);
      blurMat.uniforms.tAO.value = ao0.texture; blurMat.uniforms.uDir.value.set(1 / ao0.width, 0); pass(blurMat, ao1);
      blurMat.uniforms.tAO.value = ao1.texture; blurMat.uniforms.uDir.value.set(0, 1 / ao0.height); pass(blurMat, ao0);
    }
    const c = compMat.uniforms;
    c.tDepth.value = scene.depthTexture; c.uInvProj.value.copy(inv); c.tScene.value = scene.texture; c.tAO.value = ao0.texture; c.uAO.value = opts.ao ? 1 : 0;
    c.uCamWorld.value.copy(camera.matrixWorld); c.uCamPos.value.setFromMatrixPosition(camera.matrixWorld); c.uTime.value = time;
    pass(compMat, comp);
    // bloom
    let src = comp;
    for (let i = 0; i < mips.length; i++) {
      downMat.uniforms.tSrc.value = src.texture; downMat.uniforms.uPx.value.set(1 / src.width, 1 / src.height); downMat.uniforms.uKnee.value = i === 0 ? 1.0 : 0.0;
      pass(downMat, mips[i]); src = mips[i];
    }
    const auto = renderer.autoClear; renderer.autoClear = false;
    for (let i = mips.length - 1; i > 0; i--) {
      upMat.uniforms.tSrc.value = mips[i].texture; upMat.uniforms.uPx.value.set(1 / mips[i].width, 1 / mips[i].height);
      pass(upMat, mips[i - 1]);
    }
    renderer.autoClear = auto;
    finalMat.uniforms.tComp.value = comp.texture; finalMat.uniforms.tBloom.value = mips[0].texture;
    pass(finalMat, null);
  }

  function preset(p) {
    compMat.uniforms.uHaze.value.set(...p.haze); compMat.uniforms.uHazeTint.value.setRGB(...p.hazeTint); compMat.uniforms.uShimmer.value = p.shimmer;
    const f = finalMat.uniforms;
    f.uBloom.value = p.bloom; f.uExposure.value = p.exposure; f.uLift.value.set(...p.grade.lift); f.uGain.value.set(...p.grade.gain);
    f.uSat.value = p.grade.sat; f.uContrast.value = p.grade.contrast; f.uVignette.value = p.vignette;
  }
  return { resize, render, preset, tone: k => { finalMat.uniforms.uTone.value = k; }, get opts() { return opts; } };
}
