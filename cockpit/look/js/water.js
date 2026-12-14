// THE WATER (the showpiece): waves from three scrolling layers of noise normals, a fresnel mirror of the sky and of
// whatever stands across it (the page renders the far world upside-down into uReflect), the sun's glitter, foam where
// it meets the shore. Opaque, so it writes depth and the haze and AO passes treat it like any surface.
import * as THREE from 'three';
import { SKY_GLSL } from './sky.js';
import { WATER_Y, SHORE_Z } from './ground.js';

export function makeWater(U, timeU) {
  const mat = new THREE.ShaderMaterial({
    uniforms: Object.assign({
      uTime: timeU, uReflect: { value: null }, uReflectOn: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) },
      uDeep: { value: new THREE.Color() }, uShallow: { value: new THREE.Color() },
    }, U),
    vertexShader: /* glsl */`
      varying vec3 vW;
      void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */`
      ${SKY_GLSL}
      uniform float uTime; uniform sampler2D uReflect; uniform float uReflectOn; uniform vec2 uRes; uniform vec3 uDeep; uniform vec3 uShallow;
      varying vec3 vW;
      void main() {
        vec3 toCam = cameraPosition - vW;
        float dist = length(toCam);
        vec3 V = toCam / dist;
        vec2 p = vW.xz;
        float t = uTime;
        vec2 g = (texture2D(uNoise, p * 0.0105 + t * vec2(0.004, 0.0027)).ba - 0.5) * 1.1
               + (texture2D(uNoise, p * 0.043 + t * vec2(-0.009, 0.011)).ba - 0.5) * 0.8
               + (texture2D(uNoise, p * 0.17 + t * vec2(0.021, -0.016)).ba - 0.5) * 0.5;
        float calm = 1.0 / (1.0 + dist * 0.0009);
        vec3 N = normalize(vec3(-g.x * 1.5 * calm, 1.0, -g.y * 1.5 * calm));
        float ndv = max(dot(N, V), 0.0);
        float F = 0.025 + 0.975 * pow(1.0 - ndv, 5.0);
        vec3 R = reflect(-V, N); R.y = abs(R.y) + 0.002; R = normalize(R);
        vec3 refl = lpSky(R, 0.0, 0.0);
        if (uReflectOn > 0.5) {
          vec2 suv = gl_FragCoord.xy / uRes + vec2(g.x * 0.045, abs(g.y) * 0.11 + g.x * 0.02) * calm * (0.4 + 0.6 * smoothstep(0.0, 300.0, dist));
          refl = texture2D(uReflect, clamp(suv, 0.001, 0.999)).rgb;
        }
        // the sun's sparkle on the facets that happen to face it
        float sp = pow(max(dot(R, uSunDir), 0.0), 900.0) * 26.0 + pow(max(dot(R, uSunDir), 0.0), 60.0) * 0.5;
        // the water's own body colour, greener in the shallows
        float sz = ${SHORE_Z.toFixed(1)} - smoothstep(250.0, 520.0, abs(p.x)) * (40.0 + 70.0 * sin(p.x / 260.0 + 1.3));
        float sx = -30.0 - 4.0 * sin(p.y / 41.0 + 0.6) - 3.0 * sin(p.y / 13.7 + 1.1) - smoothstep(30.0, 300.0, p.y) * 700.0;
        float off = max(sz - p.y, sx - p.x);     // metres out from the bank (ground.js landDist, negated)
        vec3 body = mix(uShallow, uDeep, smoothstep(3.0, 45.0, off));
        body += uSunCol * 0.012 * max(uSunDir.y, 0.0);
        vec3 col = mix(body, refl, F) + uSunCol * sp * F;
        // foam: a broken line that breathes in and out at the bank
        float fn = texture2D(uNoise, p * 0.09 + vec2(t * 0.01, 0.0)).r;
        float foam = smoothstep(1.6, 0.0, abs(off - 4.2 - sin(t * 0.7 + p.x * 0.05) * 0.8 - fn * 2.0)) * smoothstep(0.35, 0.6, fn);
        col = mix(col, uCloudLit * 0.6 + 0.1, foam * 0.55);
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const g = new THREE.PlaneGeometry(9000, 7000, 1, 1); g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, mat);
  m.position.set(0, WATER_Y, -2600);
  m.frustumCulled = false;
  return m;
}
