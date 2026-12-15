"use strict";
// WHAT HIS GAME LOOKS LIKE WITHOUT THE LOGARITHMIC DEPTH BUFFER (v263). A measuring tool, never a check:
//   node scripts/run_module.js perf_logdepth        (PERF_SHOTS=dir: the frames as PNGs)
// Each scene is drawn by the game's renderer (log depth, as he has it) and by a second renderer without it -- the same
// scene, the same camera, the same instant -- three ways: `naive` (the game's own near 0.6 and far), `look` (near as
// look.js sets it under ?look=new: TUNE.look's share of the camera's distance to his vehicle, inside the phase's
// [min, max]; the game's far), and `look, no offset` (the same, with every material's polygon offset off, as look.js
// has it: under log depth the offsets do nothing, without it they start to act). The numbers: the mean difference per
// channel and the share of pixels more than 8 apart. Z-fighting and far clipping show as whole patches.
module.exports = async function perfLogDepth({ newPage, check }) {
  const { page } = await newPage(1024, 768);
  const res = await page.evaluate(async (SHOTS) => {
    const L = window.__lp, st = L.state, T = L.TUNE, R = L.renderer, out = {};
    const pump = n => { for (let i = 0; i < n; i++) { const q = window.__rafQueue; window.__rafQueue = []; window.__simTime += 1000 / 60; if (q.length) q[q.length - 1](window.__simTime); } };
    const R2 = new THREE.WebGLRenderer({ antialias: true, logarithmicDepthBuffer: false });
    R2.setPixelRatio(R.getPixelRatio()); R2.setSize(window.innerWidth, window.innerHeight);
    R2.toneMapping = R.toneMapping; R2.toneMappingExposure = R.toneMappingExposure; R2.shadowMap.enabled = R.shadowMap.enabled; R2.shadowMap.type = R.shadowMap.type;
    R2.outputEncoding = R.outputEncoding;
    const mats = () => { const s = new Set(); L.scene.traverse(o => { for (const m of [].concat(o.material || [])) s.add(m); }); return s; };
    const grab = (r) => {
      for (const m of mats()) m.needsUpdate = true;
      if (sunLight.shadow.map) { sunLight.shadow.map.dispose(); sunLight.shadow.map = null; }
      r.render(L.scene, L.camera);
      const gl = r.getContext(), W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, px = new Uint8Array(W * H * 4);
      gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px);
      return { px, W, H };
    };
    const diff = (a, b) => { let sum = 0, big = 0; for (let i = 0; i < a.length; i += 4) { const d = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])); sum += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]); if (d > 8) big++; } return { mean: +(sum / (a.length / 4 * 3)).toFixed(3), share: +(100 * big / (a.length / 4)).toFixed(3) }; };
    const png = g => {
      if (!SHOTS) return null;
      const c = document.createElement("canvas"); c.width = g.W; c.height = g.H;
      const cx = c.getContext("2d"), im = cx.createImageData(g.W, g.H);
      for (let y = 0; y < g.H; y++) im.data.set(g.px.subarray((g.H - 1 - y) * g.W * 4, (g.H - y) * g.W * 4), y * g.W * 4);
      for (let i = 3; i < im.data.length; i += 4) im.data[i] = 255;
      cx.putImageData(im, 0, 0);
      return c.toDataURL("image/jpeg", 0.9);
    };
    const scenes = {
      takeoff: () => { L.api.setVehicle("prop"); L.api.setView(true); L.api.placeOnRunway(); },
      "takeoff-seat": () => { L.api.setVehicle("prop"); L.api.setView(false); L.api.placeOnRunway(); },
      city: () => { L.api.setVehicle("prop"); L.api.setView(true); L.api.placeOnRunway(); st.phase = "AIRBORNE"; st.x = 0; st.z = T.routeLength / 2 - 1900; st.y = 160; st.heading = 0; st.pitch = 0; st.bank = 0; st.speed = 0; },
      street: () => { L.api.setVehicle("car"); L.api.setView(true); L.api.spawnAt(0, 0); st.x = -400; st.z = 4262; st.heading = 0; st.speed = 0; st.y = L.terrainEff(st.x, st.z); },
      river: () => { L.api.setVehicle("prop"); L.api.setView(true); L.api.placeOnRunway(); st.phase = "AIRBORNE"; st.x = T.harbor.cx - 500; st.z = T.routeLength / 2 - 900; st.y = 60; st.heading = -Math.PI / 2; st.pitch = 0; st.bank = 0; st.speed = 0; },
      approach: () => { L.api.setVehicle("prop"); L.api.setView(false); L.api.teleportAirborne(700, 0, 3 + 700 * T.glideSlope, 0); st.speed = 0; },
      canyon: () => { L.api.setVehicle("prop"); L.api.setView(true); L.api.placeOnRunway(); st.phase = "AIRBORNE"; st.x = 0; st.z = -3800 * (T.routeLength / 12000) + 420; st.y = T.waterLevel + 140; st.heading = 0; st.pitch = 0; st.bank = 0; st.speed = 0; },
      "high-flight": () => { L.api.setVehicle("prop"); L.api.setView(true); L.api.placeOnRunway(); st.phase = "AIRBORNE"; st.x = 0; st.z = 2000; st.y = 900; st.heading = 0; st.pitch = -10; st.bank = 0; st.speed = 0; },
      "rocket-pad": () => { L.api.setVehicle("rocket"); L.api.placeOnRunway(); L.api.setView(true); },
      "space-moon": () => { const m = L.BODIES[0]; L.api.setVehicle("rocket"); L.api.placeOnRunway(); L.api.setView(true); st.phase = "AIRBORNE"; L.rk.stage = 3; L.rk.fuel = [0, 0, Infinity]; if (L.vehicleModel) rocketApplyStages(L.vehicleModel); st.x = m.x; st.y = m.y - m.r - 260; st.z = m.z + 120; st.pitch = 70; st.heading = 0; st.speed = 0; L.rk.vx = L.rk.vy = L.rk.vz = 0; },
    };
    L.api.skipScreens(); L.noRender = true; pump(120);
    out.shots = {};
    for (const name in scenes) {
      L.api.clearStick(); L.api.setThrottle(false); st.sky = 0;
      scenes[name](); L.noRender = true; pump(name === "space-moon" || name === "rocket-pad" ? 360 : 150);
      if (name === "space-moon") { L.rk.vx = L.rk.vy = L.rk.vz = 0; }
      const cam = L.camera, near0 = cam.near, far0 = cam.far;
      const ref = grab(R), ref2 = grab(R);
      const naive = grab(R2);
      // look.js's near (lookDepth): the phase by its own rule
      const P = st.spaceF > T.look.spaceAt ? T.look.space : (cam.position.y - Math.max(L.terrainEff(cam.position.x, cam.position.z), 0) < T.look.groundAgl ? T.look.ground : T.look.flight);
      const d = Math.hypot(cam.position.x - st.x, cam.position.y - st.y, cam.position.z - st.z);
      cam.near = Math.min(P.near[1], Math.max(P.near[0], d * P.nearFrac)); cam.updateProjectionMatrix();
      const look = grab(R2);
      const offs = []; for (const m of mats()) if (m.polygonOffset) { offs.push(m); m.polygonOffset = false; }
      const lookNo = grab(R2);
      for (const m of offs) m.polygonOffset = true;
      cam.near = near0; cam.far = far0; cam.updateProjectionMatrix();
      out[name] = { near: +cam.near.toFixed(2), far: far0, lookNear: +Math.min(P.near[1], Math.max(P.near[0], d * P.nearFrac)).toFixed(2), again: diff(ref.px, ref2.px), naive: diff(ref.px, naive.px), look: diff(ref.px, look.px), lookNoOffset: diff(ref.px, lookNo.px), offsetMats: offs.length };
      if (SHOTS) out.shots[name] = { log: png(ref), naive: png(naive), lookNoOffset: png(lookNo) };
      grab(R);   // the game's renderer has the materials back
    }
    R2.dispose(); try { R2.forceContextLoss(); } catch (e) {}
    return out;
  }, !!process.env.PERF_SHOTS);
  if (process.env.PERF_SHOTS) {
    const fs = require("fs"), path = require("path"), dir = path.resolve(process.env.PERF_SHOTS);
    fs.mkdirSync(dir, { recursive: true });
    for (const n in res.shots) for (const k in res.shots[n]) if (res.shots[n][k]) fs.writeFileSync(path.join(dir, `${n}-${k}.jpg`), Buffer.from(res.shots[n][k].split(",")[1], "base64"));
  }
  delete res.shots;
  for (const n in res) { const r = res[n]; console.log(`INFO  logdepth ${n}: near ${r.near} far ${r.far} (look's near ${r.lookNear}); the log frame twice ${r.again.mean}/${r.again.share}% | naive ${r.naive.mean}/255, ${r.naive.share}% of pixels >8 apart | look's near ${r.look.mean}, ${r.look.share}% | look's near, no polygon offset (${r.offsetMats} materials) ${r.lookNoOffset.mean}, ${r.lookNoOffset.share}%`); }
  check("logdepth measured", true);
};
