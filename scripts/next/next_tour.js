"use strict";
// The engine spike's tour (cockpit/next/): what boots on r187 and what does not. Every vehicle of the picker spawned
// at New York (a few at California and London too), driven for a few seconds with frames DRAWN, then the checked
// scenes of look_checks.js (orbit, the edge of space, the Moon, an approach, a junction, the city) and dusk and night.
//
//   node scripts/next/next_tour.js [--gl=metal|swiftshader] [--q=<query for the next page>] [--old] [--secs=3]
//
// For each stop: frame errors (main.js counts a throw in the frame), console errors and warnings, programs that did
// not link, GL errors, and whether the frame drawn is a picture (not one flat colour). Exit 1 if any stop is bad.
const path = require("path");
require("../testlock.js").acquire("next_tour");
const { launch, serve } = require("../art_rig.js");
const { rendererString } = require("../harness_gl.js");
const LK = require("../look_checks.js"), LC = require("../lookcity_checks.js");
const { openPage } = require("./next_probe.js");
const arg = (k, d) => { const a = process.argv.find(x => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const ROOT = path.resolve(__dirname, "..", ".."), PORT = 8195, GL = arg("gl", "metal"), OLD = process.argv.includes("--old"), Q = arg("q", ""), SECS = +arg("secs", 3);

const VEHICLES = ["prop", "car", "cybertruck", "corvette", "monster", "sled", "crane", "speedboat", "yacht", "helicopter", "starship", "rocket", "heavy", "shuttle", "airlinerDelta", "airlinerEmirates", "fighter"];
const STOPS = [
  ...VEHICLES.map(v => ["veh", v, 0]), ["veh", "prop", 1], ["veh", "car", 1], ["veh", "prop", 2], ["veh", "car", 2], ["veh", "speedboat", 2],
  ["scene", "orbit", "moon"], ["scene", "orbit", "mars"], ["scene", "edge", "chase"], ["scene", "moon", null], ["scene", "approach", 1000], ["scene", "junction", 0], ["scene", "city", null],
  ["lc", "street", null], ["lc", "city", null], ["tod", "takeoff", "dusk"], ["tod", "takeoff", "night"], ["tod", "car", "night"],
];

// in the page: one stop
function nextStop(kind, a, b, secs) {
  const L = window.__lp, st = L.state, gl = renderer.getContext();
  const pump = (n, draw) => { for (let i = 0; i < n; i++) { L.noRender = !(draw && i % 4 === 3); const q = window.__rafQueue; window.__rafQueue = []; window.__simTime += 1000 / 60; for (const cb of q) cb(window.__simTime); } L.noRender = true; };
  const e0 = L.frameErrors || 0;
  window.__lookCam = null;
  let note = null;
  try {
    if (kind === "veh") {
      L.api.skipScreens(); L.api.setVehicle(a); L.api.setView(true); L.api.spawnAt(b, 0); st.spaceF = 0; L.api.clearStick();
      pump(30, true);
      L.api.setThrottle(true);
      const x0 = st.x, z0 = st.z, surface = typeof vehParked === "function" && ["car", "cybertruck", "corvette", "monster", "speedboat", "yacht"].includes(a);
      for (let i = 0; i < secs * 60 / 4; i++) {
        if (surface) L.api.setStick(0, 1);   // (a surface vehicle: the drag up is its burst)
        else if (st.phase !== "TAXI" && st.phase !== "ROLL") L.api.setStick(0, 0.4); else if (st.speed >= TUNE.rotateSpeed) L.api.setStick(0, 1);
        pump(4, true);
      }
      L.api.clearStick(); L.api.setThrottle(false);
      note = st.phase + " " + Math.round(st.speed) + " m/s, moved " + Math.round(Math.hypot(st.x - x0, st.z - z0)) + " m";
    } else if (kind === "scene") { note = JSON.stringify(lookScene(a, b)).slice(0, 80); lookTod("day"); }
    else if (kind === "lc") { lcScene(a); lookTod("day"); }
    else if (kind === "tod") { lookScene(a, "chase"); lookTod(b); }
    if (window.__next && window.__next.settle) window.__next.settle();
    lookDrawRead();
  } catch (e) { note = "THROW " + String(e && e.stack || e).slice(0, 300); }
  const r = lookDrawRead();
  // is it a picture? distinct colours on a coarse grid
  const seen = new Set();
  for (let y = 0; y < 24; y++) for (let x = 0; x < 32; x++) { const i = (Math.floor((y + 0.5) * r.H / 24) * r.W + Math.floor((x + 0.5) * r.W / 32)) * 4; seen.add((r.px[i] >> 3) + "," + (r.px[i + 1] >> 3) + "," + (r.px[i + 2] >> 3)); }
  let bad = 0;
  for (const p of renderer.info.programs || []) if (p.program && !gl.getProgramParameter(p.program, gl.LINK_STATUS)) bad++;
  return { note, frameErrors: (L.frameErrors || 0) - e0, colours: seen.size, badPrograms: bad, glError: gl.getError(), programs: (renderer.info.programs || []).length, nextErrors: window.__next && window.__next.state && window.__next.state.errors ? window.__next.state.errors.length : 0 };
}

(async () => {
  const srv = serve(ROOT, PORT), browser = await launch(GL);
  let badStops = 0;
  const seen = new Map();
  try {
    const { pg } = await openPage(browser, PORT, { old: OLD, q: "rig=1" + (Q ? "&" + Q : ""), log: seen });
    console.log("GL:", await rendererString(pg), OLD ? "(his game, r128)" : "(next, r187" + (Q ? ", " + Q : "") + ")");
    await pg.addScriptTag({ content: [LK.lookScene, LK.lookDrawRead, LK.lookTod, LC.lcScene, nextStop].map(f => f.toString()).join("\n") });
    for (const [kind, a, b] of STOPS) {
      const before = new Map(seen);
      let r;
      try { r = await pg.evaluate(([k, a, b, s]) => nextStop(k, a, b, s), [kind, a, b, SECS]); } catch (e) { r = { note: "EVALUATE " + String(e.message).slice(0, 200), frameErrors: 1 }; }
      const fresh = [...seen.keys()].filter(k => !before.has(k) && !/flatShading/.test(k));
      const bad = r.frameErrors || r.badPrograms || r.glError || r.nextErrors || r.colours < 6 || fresh.some(k => /^(PAGEERROR|ERROR)/.test(k)) || /^(THROW|EVALUATE)/.test(r.note || "");
      if (bad) badStops++;
      console.log(`${bad ? "BAD " : "ok  "} ${kind} ${a}${b == null ? "" : " " + b}: ${JSON.stringify(r)}`);
      for (const k of fresh) console.log("      " + k.slice(0, 700));
    }
  } catch (e) { console.error(String(e && e.message || e).slice(0, 500)); badStops++; }
  console.log(`${STOPS.length} stops, ${badStops} bad`);
  await browser.close(); srv.close();
  process.exit(badStops ? 1 : 0);
})();
