"use strict";
// T-V, THE PICTURE COMPARISON (perceptual hashes of eight fixed scenes against scripts/visual_baseline.json).
// (v261) Lifted out of headless_test.js, unchanged: the same page, the same scenes in the same order, the same hashes,
// the same check names -- the harness still runs it at the same place in its inline checks (runModule there). On its
// own it is a module like any other, so a change to a file that decides how his game LOOKS (gate.js MODULES: lookmat,
// lookcity, look, sky, scene, art, terrain) runs it in the fast tier (gate --run) instead of meeting a stale baseline
// in the nightly, a day after it shipped (v259 did).
//   node scripts/run_module.js visual_checks                  compare
//   UPDATE_VISUAL=1 node scripts/run_module.js visual_checks  write the baseline (no check is made: the run says so)
// SwiftShader always (harness_gl.js): the baseline is SwiftShader's pixels.
const fs = require("fs"), path = require("path");
const baselinePath = path.resolve(__dirname, "visual_baseline.json");

module.exports = async function visualChecks({ newPage, check, shots: SHOTS }) {
  const update = !!process.env.UPDATE_VISUAL;
  let baseline = {};
  try { const raw = JSON.parse(fs.readFileSync(baselinePath, "utf8")); baseline = raw.hashes || raw; } catch (e) {}
  const { page } = await newPage(1180, 820);
  await page.evaluate(() => {
    // Ring pulses and heat shimmer read this clock directly. Freeze them to
    // the simulated frame time so machine load cannot change visual hashes.
    performance.now = () => window.__simTime;
    window.__lp.api.skipScreens(); for (const t of window.__lp.traffic) t.mesh.visible = false;
  });
  const scenes = {
    "runway-ny-cockpit": () => { window.__lp.api.placeOnRunway(); window.__lp.api.setView(false); },
    "chase-canyon": () => { const T = window.__lp.TUNE; window.__lp.api.setView(true); const st = window.__lp.state; st.phase = "AIRBORNE"; st.x = 0; st.z = -3800 * (T.routeLength / 12000) + 420; st.y = T.waterLevel + 140; st.heading = 0; st.pitch = 0; st.bank = 0; st.speed = 0; },
    "approach-rings": () => { const T = window.__lp.TUNE; window.__lp.api.setView(false); window.__lp.api.teleportAirborne(700, 0, 3 + 700 * T.glideSlope, 0); window.__lp.state.speed = 0; },
    "ny-skyline-chase": () => { const T = window.__lp.TUNE; window.__lp.api.setView(true); const st = window.__lp.state; st.phase = "AIRBORNE"; st.x = 0; st.z = T.routeLength / 2 - 1900; st.y = 160; st.heading = 0; st.pitch = 0; st.bank = 0; st.speed = 0; },
    "night-skyline": () => { const L = window.__lp, T = L.TUNE, st = L.state; st.sky = 3; L.api.setView(true); st.phase = "AIRBORNE"; st.x = -60; st.z = T.routeLength / 2 - 1650; st.y = 90; st.heading = 0; st.pitch = -4; st.bank = 0; st.speed = 0; for (let i = 0; i < 60 * 8; i++) L.update(1 / 60); },
    "rocket-pad": () => { const L = window.__lp, st = L.state; st.sky = 0; L.api.setVehicle("rocket"); L.api.placeOnRunway(); L.api.setView(true); for (let i = 0; i < 60 * 8; i++) L.update(1 / 60); },
    "space-capsule": () => { const L = window.__lp, st = L.state, m = L.BODIES[0]; L.api.setView(true); st.phase = "AIRBORNE"; L.rk.stage = 3; L.rk.fuel = [0, 0, Infinity]; if (L.vehicleModel) rocketApplyStages(L.vehicleModel); st.x = m.x; st.y = m.y - m.r - 260; st.z = m.z + 120; st.pitch = 70; st.heading = 0; st.speed = 0; L.rk.vx = L.rk.vy = L.rk.vz = 0; for (let i = 0; i < 60 * 6; i++) L.update(1 / 60); L.rk.vx = L.rk.vy = L.rk.vz = 0; },
    "ca-airport-chase": () => { const L = window.__lp, T = L.TUNE, st = L.state; L.api.setVehicle("prop"); st.sky = 0; L.api.setView(true); st.phase = "AIRBORNE"; const ap = L.AIRPORTS[1]; st.x = -120; st.z = ap.cz + 620; st.y = ap.elev + 95; st.heading = 0; st.pitch = -22; st.bank = 0; st.speed = 0; for (let i = 0; i < 60 * 6; i++) L.update(1 / 60); },
  };
  const got = {};
  for (const [name, setup] of Object.entries(scenes)) {
    got[name] = await page.evaluate(async (src) => {
      const L = window.__lp;
      L.noRender = true;
      (new Function(src))();
      // let the chase camera finish its lerp and scenery stream in before hashing
      for (let i = 0; i < 150; i++) { const q = window.__rafQueue.splice(0); if (q.length) q[q.length - 1](window.__simTime += 1000 / 60); }
      L.noRender = false;
      const q = window.__rafQueue.splice(0); if (q.length) q[q.length - 1](window.__simTime += 1000 / 60);
      const gl = document.getElementById("gl");
      const c = document.createElement("canvas"); c.width = 96; c.height = 54;
      const cx = c.getContext("2d");
      cx.drawImage(gl, 0, 0, 96, 54);
      const d = cx.getImageData(0, 0, 96, 54).data;
      const out = [];
      for (let i = 0; i < d.length; i += 4) out.push(Math.round((d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11)));
      return out;
    }, "(" + setup.toString() + ")()");
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `visual-${name}.png`) });
  }
  if (update) {
    const meta = { rev: require("child_process").execSync("git rev-parse --short HEAD", { cwd: path.resolve(__dirname, "..") }).toString().trim(), date: new Date().toISOString().slice(0, 10), size: "96x54", scenes: Object.keys(got) };
    fs.writeFileSync(baselinePath, "{\n  \"meta\": " + JSON.stringify(meta) + ",\n  \"hashes\": {\n" + Object.entries(got).map(([k, v]) => "    " + JSON.stringify(k) + ": " + JSON.stringify(v)).join(",\n") + "\n  }\n}\n");
    console.log("INFO  visual: baseline written to scripts/visual_baseline.json");
  } else {
    for (const [name, hash] of Object.entries(got)) {
      const ref = baseline[name];
      if (!ref) { check(`visual: ${name} has a baseline`, false, "no baseline: run with UPDATE_VISUAL=1"); continue; }
      const mean0 = hash.reduce((a, b) => a + b, 0) / hash.length;
      const sd = Math.sqrt(hash.reduce((a, b) => a + (b - mean0) * (b - mean0), 0) / hash.length);
      let sum = 0, blank = sd < 8;   // a real scene has contrast; a lost context or bare sky does not
      for (let i = 0; i < hash.length; i++) sum += Math.abs(hash[i] - ref[i]);
      const mean = sum / hash.length;
      check(`visual: ${name} matches baseline`, mean < 6 && !blank, `mean |diff| ${mean.toFixed(1)}/255${blank ? " BLANK FRAME" : ""}`);
    }
  }
  await page.close();
};
