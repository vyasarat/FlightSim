"use strict";
// NEW YORK'S LOOK (v260; live in his game, `?look=old` switches it off: LC1; cockpit/js/lookcity.js, the model by scripts/city/look_city.py).
//   LC1  without the param nothing of it runs: lookCity is off, the look's file is never asked for, New York is drawn
//        from models/city-ny.glb by city.js's own meshes, the sea's shader is the game's; and the city's own picture
//        from the high spot (its buildings' pixels, in a 16 x 12 grid) and its draw calls are the build's before it
//        (LC_BASE below: measured on origin/main with LOOKCITY_BASE=1)
//   LC2  the generator's palette (look_city.py LP) is TUNE.lookCity.palette's, colour for colour; every tint family
//        names colours that are there
//   LC3  with the param the look's file loads and is what New York is drawn from: every type has at least one model
//        with window geometry (glass faces) and something on its roofs (faces standing over a roof, clear of the
//        parapet and of the tier above), and its LOD1 has window bands
//   LC4  what it costs, both passes counted, at the two spots (high over the blocks; his car's chase view): the
//        city's own draw calls under CITY_CALLS_MAX, the frame's calls at most CALLS_MORE over the city as it ships
//        (the same page with the look's file withheld), its triangles under TRIS_MAX
//   LC5  the solids are the game's: the same answer from solids.js at every sampled point over the city (a grid, three
//        heights, the car's and the aircraft's classes), with the param and without, and the same number of solids
//   LC6  his car reads at least as well as on the city as it ships (drawn and hidden: the pixels that stand out, and
//        by how much; LK12's measure), from the chase view at four spots on the streets; and a tree stood right on the
//        line from the camera to his car does not hide him (the fade)
//   LC7  the signals at the junction nearest him read at least as well (LK15's measure)
//   LC8  the look's file missing: no throw, no page error; lookCity failed, and the city is drawn as it ships
//   LC9  building the look draws nothing from the page's random stream (the next draw is the same with the look
//        built and with its file withheld)
//   LC10 without WebGL2 (forced) the look gives up before it touches anything
//   LC11 (v261: by the game's own frames, nothing called by hand) the swap happens only behind the picker or before his
//        first frame out of it: a file that arrives after he has left the picker -- inside the first seconds too --
//        does not swap the city under him; it swaps when he next opens the picker. And with the picker never left, a
//        file that arrives late swaps the moment it arrives
//   LC12 a truncated file, a file of garbage, a throw in the swap: the city as it ships, whole
//   LC13 the fade's tube is as wide as his vehicle; LC14 every model fills its solid tiers
//   LC15 (v261) a device that will not link the look's shader: forced to fail in the probe, nothing is swapped; forced
//        to fail only as the real scene compiles it, the frame after the first that DREW the look undoes the swap.
//        Either way New York is city.js's own meshes, in the scene, drawn (its picture the old city's) and as solid
//        as ever, and no page error but three.js's own shader log. What keeping the old city for that undo costs.
//   LC16 (v261) measuring his vehicle for the fade writes nothing to it (=writes: Box3.setFromObject again)
// Proved red (v261): =noprobe (the probe's answer ignored: LC15's first), =nolate (the second question never asked:
// LC15's second), =underhim (the rule before v261, `not late, or the picker`: LC11).
// Proved red: LOOKCITY_PLANT=noparam (lookcity.js and city.js's hook served with the param's test forced true: LC1),
// =palette (one colour of LP read wrong: LC2), =nolook (the file withheld on the look's page: LC3), =calls (300 more
// meshes in the city: LC4), =solid (a tree given a solid: LC5), =nofade (the fade served switched off: LC6's tree),
// =signal (a tree stood in front of the signal, the fade off: LC7), =stream (the build served outside vkQuiet: LC9);
// LC3-LC9 against origin/main (no lookcity.js at all).
// The scenes are shared with scripts/lookcity_renders.js (the before/after pictures), so a picture is a checked spot.
const fs = require("fs"), path = require("path");
const LK = require("./look_checks.js");
const PLANT = process.env.LOOKCITY_PLANT || "";
const J = o => JSON.stringify(o).slice(0, 900);

// LC1's base: the city as origin/main draws it without the param, from the high spot at 1024x768
// (LOOKCITY_BASE=1 node scripts/run_module.js lookcity_checks <a worktree of origin/main> prints them)
const LC_BASE = {"calls":43,"sig":"888999---334953b53b53b5386656634355599abbcccd899aba555------953953b53a5499a89a6773445669aaaba996898444---885775676dcbaa989a89a888677788777865842566455444995776777bcbbcbbb9a9688788978889a976a53666555422975666666dedddda97c96888865965788787965455554---988666566777888975976976964975887887977899455---89a89a889788888------a53976986a75------------------------778---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------"};
// LC1: a cell of the signature may differ by this (of 0-15), and this share of the cells by more; the calls by this
const SIG_TOL = 1, SIG_SHARE = 0.03, CALLS_TOL = 8;
// LC3: a type's model has at least this many glass triangles, and this many over its roofs
const WIN_MIN = 40, ROOF_MIN = 24, BAND_MIN = 8;
// LC4
const FILL_GAP = 0.6, FILL_OVER = 3.2;   // LC14
const SIGNAL_KEEP = 0.9;      // LC7: the signals from his chase camera at a crossing keep this share
const CITY_CALLS_MAX = 250, CALLS_MORE = 40, TRIS_MORE = 150000;
// LC6 / LC7: the share of the shipped city's readability the look keeps
const READ_KEEP = 0.95;
// LC15: the old city's arrays kept for the undo, at most this (bytes)
const KEPT_MAX = 4e6;

// ---- the scenes, run in the page -------------------------------------------------------------------------------
// His car on a New York street, settled, stopped. `spot`: which street (0: the avenue of the pictures).
//   "city": a render-only camera high over the blocks, looking down across the roofs and his street toward the water
//   "street": his car's own chase camera
//   "corner": the chase camera again, his car stopped CORNER_M short of the end of its road: the crossing, its signals
//             and the side road ahead of him
function lcScene(view, cam, spot) {
  const L = window.__lp, st = L.state;
  const pump = n => { for (let i = 0; i < n; i++) { const q = window.__rafQueue; window.__rafQueue = []; window.__simTime += 1000 / 60; for (const cb of q) cb(window.__simTime); } };
  L.noRender = true;
  L.api.skipScreens();
  window.__lookCam = null;
  L.api.setVehicle("car"); L.api.setView(true); L.api.spawnAt(0, 0); st.spaceF = 0;
  L.api.clearStick(); pump(20);
  // [x, z, avenue (north-south)?]
  const S = [[-400, 4262, 1], [-616, 4064, 1], [-350, 4229, 0], [-560, 3965, 0], [-616, 4330, 1]][spot == null ? (view === "city" ? 4 : 0) : spot];
  let road = null, bd = 1e9;
  for (const r of L.streets.cities.ny.roads) {
    const a = r.pts[0], b = r.pts[r.pts.length - 1];
    if ((Math.abs(a.x - b.x) < 1) !== !!S[2]) continue;
    const d = Math.hypot((a.x + b.x) / 2 - S[0], (a.z + b.z) / 2 - S[1]);
    if (d < bd) { bd = d; road = r; }
  }
  const a = road.pts[0], b = road.pts[road.pts.length - 1], dir = (S[2] ? b.z < a.z : b.x < a.x) ? 1 : -1, q = {};
  let at = road.len / 2;
  const place = () => {
    L.stPointAt(road, at, dir, road.lo, q);
    st.x = q.x; st.z = q.z; st.heading = Math.atan2(-q.fx, -q.fz);
    st.y = L.stSurfaceAt(q.x, q.z) ?? L.terrainEff(q.x, q.z);
    st.speed = 0; st.exploding = false;
    L.car.yield = 1; L.car.steer = 0; L.car.crashCool = 0;
    L.stPlan.road = road; L.stPlan.dir = dir; L.stPlan.turn = null;
  };
  place(); pump(1);
  for (let i = 0; i < 150; i++) { place(); pump(1); }
  if (view === "corner") {
    // the end of the road that is ahead of him
    const m = { x: q.x, z: q.z, fx: q.fx, fz: q.fz }, CORNER_M = 24;
    L.stPointAt(road, CORNER_M, dir, road.lo, q);
    at = (q.x - m.x) * m.fx + (q.z - m.z) * m.fz > 0 ? CORNER_M : road.len - CORNER_M;
    for (let i = 0; i < 150; i++) { place(); pump(1); }
  }
  if (view === "city" || view === "block") {
    // "block" (the pictures only): low over the pavement, at the shopfronts and the roofs of one row
    const c = cam || (view === "block" ? [st.x + 34, st.y + 30, st.z + 46, st.x - 30, st.y + 6, st.z - 20] : [-640, 120, 4200, -790, 0, 4460]);
    window.__lookCam = () => { camera.position.set(c[0], c[1], c[2]); camera.up.set(0, 1, 0); camera.lookAt(c[3], c[4], c[5]); camera.updateMatrixWorld(); };
    window.__lookCam();
    cityUpdate(1);
  }
  return { at: [Math.round(st.x), Math.round(st.y), Math.round(st.z)], heading: +st.heading.toFixed(2), phase: st.phase, road: !!road };
}

// one frame, both passes: what it drew, and how much of that is New York's own (the same frame with the city hidden)
function lcCost() {
  const info = renderer.info, was = info.autoReset, g = cities.ny.group;
  const draw = () => {
    info.autoReset = false; info.reset();
    if (window.__lookCam) window.__lookCam();
    camera.updateMatrixWorld();
    if (typeof LOOK !== "undefined" && LOOK.isNew) lookRender(); else renderer.render(scene, camera);
    const o = { calls: info.render.calls, tris: info.render.triangles };
    info.autoReset = was;
    return o;
  };
  const all = draw(), keep = g.children.map(m => m.visible);
  // only the city's own meshes (city.js's and the look's): the streets' furniture is other files'
  const own = new Set([...(cities.ny.near || []), ...(cities.ny.farI || []), cities.ny.lod1, cities.ny.ground, ...((typeof lookCity !== "undefined" && lookCity.deco) || [])]);
  g.children.forEach(m => { if (own.has(m)) m.visible = false; });
  let rest;
  try { rest = draw(); } finally { g.children.forEach((m, i) => { m.visible = keep[i]; }); }
  return { calls: all.calls, tris: all.tris, cityCalls: all.calls - rest.calls, cityTris: all.tris - rest.tris };
}

// LC1's signature: the pixels New York's own meshes cover (the frame against the same frame without them), their mean
// colour in a 16 x 12 grid, 4 bits a channel; "" where a cell holds none
function lcSignature() {
  const c = cities.ny, own = [...c.near, ...c.farI, c.lod1];
  const a = lookDrawRead(), keep = own.map(m => m.visible);
  own.forEach(m => { m.visible = false; });
  let b;
  try { b = lookDrawRead().px; } finally { own.forEach((m, i) => { m.visible = keep[i]; }); }
  const GX = 16, GY = 12, sum = new Float64Array(GX * GY * 4);
  for (let y = 0; y < a.H; y++) for (let x = 0; x < a.W; x++) {
    const i = (y * a.W + x) * 4;
    if (Math.abs(a.px[i] - b[i]) + Math.abs(a.px[i + 1] - b[i + 1]) + Math.abs(a.px[i + 2] - b[i + 2]) < 10) continue;
    const k = (Math.floor(y * GY / a.H) * GX + Math.floor(x * GX / a.W)) * 4;
    sum[k] += a.px[i]; sum[k + 1] += a.px[i + 1]; sum[k + 2] += a.px[i + 2]; sum[k + 3]++;
  }
  let s = "";
  for (let k = 0; k < GX * GY; k++) {
    const n = sum[k * 4 + 3];
    s += n < 40 ? "---" : [0, 1, 2].map(j => Math.min(15, Math.round(sum[k * 4 + j] / n / 17)).toString(16)).join("");
  }
  return s;
}

// LC3: per type, off the geometry the city is drawn from
function lcStats() {
  const c = cities.ny, D = c.data, out = [];
  D.types.forEach((T, k) => {
    const models = [];
    c.near.forEach((m, mi) => {
      if (!c.lookKind || !c.lookKind.some((v, i) => v === mi && D.buildings[i][0] === k)) return;
      const P = m.geometry.attributes.position, A = m.geometry.attributes.lcA, I = m.geometry.index;
      let glass = 0, roof = 0;
      for (let t = 0; t < I.count; t += 3) {
        const v = [I.getX(t), I.getX(t + 1), I.getX(t + 2)], kd = A.getX(v[0]);
        if (kd >= 1 && kd <= 3) { glass++; continue; }
        // over a roof: every corner at least 1.3 m above a tier's top (clear of the parapet's coping), within 14 m of it,
        // and outside the footprint of every tier that stands higher
        for (const tr of T.tiers) {
          const y1 = tr[5];
          if (!v.every(q => P.getY(q) > y1 + 1.3 && P.getY(q) < y1 + 14 && Math.abs(P.getX(q)) < tr[2] && Math.abs(P.getZ(q)) < tr[3])) continue;
          if (T.tiers.some(u => u[5] > y1 && v.some(q => Math.abs(P.getX(q)) < u[2] + 0.6 && Math.abs(P.getZ(q)) < u[3] + 0.6))) continue;
          roof++; break;
        }
      }
      models.push({ tris: I.count / 3, glass, roof });
    });
    const L = c.farI[k].geometry, LA = L.attributes.lcA;
    let band = 0;
    if (LA) for (let t = 0; t < L.index.count; t += 3) { const kd = LA.getX(L.index.getX(t)); if (kd >= 1 && kd <= 3) band++; }
    out.push({ name: T.name, models, lod1: L.index ? L.index.count / 3 : 0, band });
  });
  return out;
}

// LC5: solids.js's answer over the city
function lcSolids() {
  const b = cities.ny.data.bounds, out = [];
  let n = 0;
  forEachSolid(() => { n++; }, (b[0] + b[2]) / 2, (b[1] + b[3]) / 2, 1200);
  for (let x = b[0] + 7; x < b[2]; x += 23) for (let z = b[1] + 5; z < b[3]; z += 19) {
    const g = terrainEff(x, z);
    let s = "";
    for (const [dy, cls] of [[1.2, SOLID.CAR], [9, SOLID.AIR], [40, SOLID.AIR]]) { const h = solidQuery(x, g + dy, z, 1.2, cls), k = h ? solidKind(h) : ""; s += k && k !== "parked" ? k[0] : "."; }   // not the traffic: it moves
    out.push(s);
  }
  return { n, pts: out.length, map: out.join("") };
}

// LC6's tree: one of the look's trees stood on the line from the camera to his car (4 m short of him, in the camera's
// eye-line), and his car measured again
function lcTreeOnLine(on) {
  const st = window.__lp.state, im = lookCity.deco[1], c = cities.ny;
  if (!window.__lcTree) { window.__lcTree = new THREE.Matrix4(); im.getMatrixAt(0, window.__lcTree); }
  if (!on) { im.setMatrixAt(0, window.__lcTree); im.instanceMatrix.needsUpdate = true; return; }
  const P = new THREE.Vector3(st.x, st.y, st.z), d = camera.position.clone().sub(P).normalize();
  const at = P.clone().addScaledVector(d, 4.5);
  im.setMatrixAt(0, new THREE.Matrix4().compose(new THREE.Vector3(at.x - c.ax, st.y - c.gy - 2.5, at.z - c.az), new THREE.Quaternion(), new THREE.Vector3(1.4, 1.4, 1.4)));
  im.instanceMatrix.needsUpdate = true;
}

// LC7's spot: the junction nearest his car's spot, the camera 30 m out from a main head (look_checks' own scene)
function lcJunction() {
  let best = 0, bd = 1e9;
  lights.junctions.forEach((j, i) => { const d = Math.hypot(j.x + 400, j.z - 4262); if (d < bd) { bd = d; best = i; } });
  return best;
}

async function open(newPage, w, h, q, opts) {
  const o = opts || {};
  const r = await newPage(w, h);
  r.asked = [];
  r.page.on("request", rq => { if (/city-ny/.test(rq.url())) r.asked.push(rq.url().replace(/^.*\//, "")); });
  if (o.withhold) await r.page.route("**/models/city-ny-look.glb", rt => rt.abort());
  if (o.glb) await r.page.route("**/models/city-ny-look.glb", rt => o.glb(rt, r));
  for (const [file, fn] of o.serve || []) {
    await r.page.route("**/js/" + file, async rt => {
      const src = fs.readFileSync(path.join(o.root || path.resolve(__dirname, ".."), "cockpit", "js", file), "utf8");
      await rt.fulfill({ contentType: "application/javascript", body: fn(src) });
    });
  }
  await r.page.goto(r.page.url().replace(/[?#].*$/, "") + (q || ""), { timeout: 120000 });
  await r.page.waitForFunction(() => !!window.__lp, null, { timeout: 180000 });
  if (o.noWait) return r;
  await r.page.waitForFunction(() => !window.__lp.artReady || window.__lp.artReady(), null, { timeout: 180000 });
  await r.page.evaluate(() => window.__lp.api.skipScreens());
  await r.page.waitForFunction(() => typeof cities === "undefined" || Object.values(cities).every(c => c.ready || c.failed), null, { timeout: 120000 });
  await r.page.waitForFunction(() => typeof lookCity === "undefined" || lookCity.state === "off" || (lookCityUpdate(), lookCity.state !== "loading"), null, { timeout: 120000 });
  if (!o.noWait) await inject(r);
  return r;
}
async function inject(r) {
  await r.page.addScriptTag({ content: [LK.lookScene, LK.lookTod, LK.lookDrawRead, LK.lookHide, LK.lookPlane, LK.lookSignals, lcScene, lcCost, lcSignature, lcStats, lcSolids, lcTreeOnLine, lcJunction].map(f => f.toString()).join("\n") });
  return r;
}

// the generator's palette, read off the Python
function pyPalette() {
  const src = fs.readFileSync(path.resolve(__dirname, "city", "look_city.py"), "utf8");
  const m = src.match(/^LP = \{([\s\S]*?)^\}/m), out = {};
  if (m) for (const e of m[1].matchAll(/"(\w+)":\s*(0x[0-9a-fA-F]+)/g)) out[e[1]] = parseInt(e[2], 16);
  return out;
}

module.exports = async function lookCityChecks({ newPage, check, beat, hidden }) {
  beat = beat || (() => {});
  const serveNo = PLANT === "noparam" ? [["lookcity.js", src => src.replace("return !/[?&]look=old(&|$)/.test(q) && (", "return (")]] : [];
  // LC9's count: every draw from the page's stream made inside lookCityUpdate (the build runs there), counted by a
  // wrapper added to the served file. (Comparing the next draw across pages is a race: models still loading draw ids.)
  const COUNT = "\n{ const u = lookCityUpdate; lookCityUpdate = function () { const r = Math.random; let n = 0; Math.random = function () { n++; return r(); };"
    + " try { return u.apply(this, arguments); } finally { Math.random = r; window.__lcDraws = (window.__lcDraws || 0) + n; } }; }\n";
  // (v261) the guard's plants, on the pages that force a failure (LC15) or hold the file back (LC11)
  const guardPlant = src => {
    const swap = (a, b) => { if (!src.includes(a)) throw new Error("lookcity_checks: the plant's text is gone: " + a); return src.replace(a, b); };
    return PLANT === "noprobe" ? swap("!lcProbe([", "false && !lcProbe([") : PLANT === "nolate" ? swap("if (lookCity.drew) {", "if (false) {")
      : PLANT === "underhim" ? swap("const may = open || !lookCity.out;", "const may = !lookCity.late || open;") : src;
  };
  const sigOff = s => {
    const B = a.sig, n = B.length / 3;
    let off = 0;
    for (let k = 0; k < n; k++) {
      const p = B.substr(k * 3, 3), q = (s || "").substr(k * 3, 3);
      if (p === q) continue;
      if (p === "---" || q === "---" || q.length < 3 || [0, 1, 2].some(j => Math.abs(parseInt(p[j], 16) - parseInt(q[j], 16)) > SIG_TOL)) off++;
    }
    return off;
  };
  const serveLook = [["lookcity.js", src => (PLANT === "nofade" || PLANT === "signal" ? src.replace("if (dd < lcFadeR", "if (false && dd < lcFadeR")
    : PLANT === "stream" ? src.replace("vkQuiet(0, () => lcBuild(c, lcParse(buf)))", "lcBuild(c, lcParse(buf))")
    : PLANT === "writes" ? src.replace("lcMeasure(vm, lcBox).getSize(lcSize)", "lcBox.setFromObject(vm).getSize(lcSize)") : src) + COUNT]];

  // ================================ without the param =================================================================
  const A = await open(newPage, 1024, 768, "?look=old", { serve: serveNo });
  const a = await A.page.evaluate(() => {
    const c = cities.ny;
    lcScene("city"); lookTod("day");
    const cost = lcCost();
    return {
      state: typeof lookCity === "undefined" ? "none" : lookCity.state, glb: c.data.glb, ready: c.ready, lookKind: c.lookKind !== undefined, nearDist: c.nearDist !== undefined,
      near: c.near.length, types: c.data.types.length, cityMat: c.near.every(m => m.material === cityMat),
      water: waterMat.onBeforeCompile === THREE.Material.prototype.onBeforeCompile, cost, sig: lcSignature(), solids: lcSolids(),
    };
  });
  // (v265) the lit window's glow without the param is v263's: the room's variation (0.85 to 1.05 of the warm colour) is
  // the pane's alone; the glow added over it is the warm colour itself, as it was before the dusk's windows came
  { const g = await A.page.evaluate(() => {
      const src = LC_FRAG_COLOR.replace(/#ifdef LC_DUSK[\s\S]*?#endif/g, "");
      const glow = (src.match(/totalEmissiveRadiance \+= (\w+) \* lit \* lcGlass \* \(1\.0 - lcFrame\) \* (\w+);/) || []);
      const def = n => (src.match(new RegExp("(?:vec3|float) " + n + " = ([^;,]+)[;,]")) || [])[1] || null;
      return { isNew: LOOK.isNew, glow: glow[1] || null, glowIs: glow[1] ? def(glow[1]) : null, gainIs: glow[2] ? (src.match(new RegExp(glow[2] + " = (mix\\([^)]*\\))")) || [])[1] || null : null, pane: /pane = mix\(pane, lcWin, lit \* mix\(0\.7, 0\.95, artNight\)\)/.test(src), win: def("lcWin") };
    });
    check("LC1: ... and a lit window's glow without the param is what v263 drew -- the warm colour itself (lcWarm) times mix(0.1, 0.95, night); the room's own variation is the pane's alone",
      g.isNew === false && g.glowIs === "lcWarm" && g.gainIs === "mix(0.1, 0.95, artNight)" && g.pane && g.win === "lcWarm * (0.85 + 0.2 * h)", JSON.stringify(g)); }
  if (process.env.LOOKCITY_BASE) console.log("INFO  LC_BASE = " + JSON.stringify({ calls: a.cost.cityCalls, sig: a.sig }));
  check("LC1: without the param nothing of the look runs -- lookCity off, the look's file never asked for, New York from models/city-ny.glb by city.js's own meshes and material, the sea's shader the game's",
    (a.state === "off" || a.state === "none") && !A.asked.includes("city-ny-look.glb") && A.asked.includes("city-ny.glb") && a.glb === "models/city-ny.glb" && a.ready && !a.lookKind && !a.nearDist && a.near === a.types && a.cityMat && a.water,
    J({ state: a.state, asked: A.asked, glb: a.glb, lookKind: a.lookKind, near: a.near, types: a.types, cityMat: a.cityMat, water: a.water }));
  {
    const B = LC_BASE.sig, n = B.length / 3;
    let off = 0;
    for (let k = 0; k < n; k++) {
      const p = B.substr(k * 3, 3), q = a.sig.substr(k * 3, 3);
      if (p === q) continue;
      if (p === "---" || q === "---" || [0, 1, 2].some(j => Math.abs(parseInt(p[j], 16) - parseInt(q[j], 16)) > SIG_TOL)) off++;
    }
    check(`LC1: ... and the city's own picture from the high spot is the build's before it -- its buildings' pixels in a 16 x 12 grid, at most ${SIG_SHARE * 100}% of the cells off by more than ${SIG_TOL} of 15, and its draw calls within ${CALLS_TOL}`,
      n === 192 && a.sig.length === B.length && off <= SIG_SHARE * n && Math.abs(a.cost.cityCalls - LC_BASE.calls) <= CALLS_TOL,
      J({ cells: n, off, calls: a.cost.cityCalls, base: LC_BASE.calls, frame: a.cost }));
  }
  beat();
  if (hidden === "skip") { await A.ctx.close(); return; }   // (harness_hidden.js: LC1 above is his game's; the rest after the night's verdict)

  // ---- LC2: the palette (no page) ----
  {
    const py = pyPalette(), T = await A.page.evaluate(() => (TUNE.lookCity ? { palette: TUNE.lookCity.palette, tints: TUNE.lookCity.tints, base: TUNE.palette } : null));
    if (PLANT === "palette") py.stone ^= 0x010000;
    const bad = [];
    if (!T) bad.push("no TUNE.lookCity");
    else {
      for (const k in py) if (T.palette[k] !== py[k]) bad.push(`${k}: LP ${py[k].toString(16)} TUNE ${T.palette[k] === undefined ? "missing" : T.palette[k].toString(16)}`);
      for (const h in T.tints) {
        if (!Object.values(T.base).includes(+h)) bad.push(`tint ${(+h).toString(16)} is not a TUNE.palette colour`);
        for (const nme of T.tints[h]) if (T.palette[nme] === undefined) bad.push(`tint family names ${nme}, not in the palette`);
      }
    }
    check("LC2: the generator's palette (look_city.py LP) is TUNE.lookCity.palette's, colour for colour, and every tint family maps a TUNE.palette colour to colours that are there",
      Object.keys(py).length > 20 && bad.length === 0, J({ lp: Object.keys(py).length, bad: bad.slice(0, 6) }));
  }
  await A.ctx.close();

  // ================================ with ?look=new: the look, and the city as it ships (the file withheld) ==============
  const B = await open(newPage, 1024, 768, "?look=v265", { serve: serveLook, withhold: PLANT === "nolook" });
  const C = await open(newPage, 1024, 768, "?look=v265", { withhold: true });
  const st = await B.page.evaluate(() => ({
    state: typeof lookCity === "undefined" ? "none" : lookCity.state, error: typeof lookCity === "undefined" ? null : lookCity.error,
    lookKind: !!cities.ny.lookKind, stats: typeof lookCity !== "undefined" && lookCity.state === "ready" ? lcStats() : [],
    types: cities.ny.data.types.length, near: cities.ny.near.length,
  }));
  const poor = st.stats.filter(t => !t.models.length || t.models.some(m => m.glass < WIN_MIN || m.roof < ROOF_MIN) || t.band < BAND_MIN);
  console.log("INFO  LC3 types: " + st.stats.map(t => `${t.name} ${t.models.map(m => `${m.tris}(glass ${m.glass}, roof ${m.roof})`).join(" ")} lod1 ${t.lod1}(${t.band})`).join("; "));
  check(`LC3: with the param the look's file loads and New York is drawn from it -- every type has a model with at least ${WIN_MIN} glass triangles and ${ROOF_MIN} over its roofs, and window bands in its LOD1`,
    st.state === "ready" && B.asked.includes("city-ny-look.glb") && st.lookKind && st.stats.length === st.types && st.near >= st.types && poor.length === 0 && B.errors.length === 0,
    J({ state: st.state, error: st.error, asked: B.asked, types: st.types, models: st.near, poor: poor.map(t => t.name), errors: B.errors.slice(0, 2) }));
  beat();

  // ---- LC4: the cost at the two spots ----
  const cost = async (pg, plant) => pg.evaluate((plant) => {
    const out = {};
    for (const view of ["city", "street"]) {
      lcScene(view); lookTod("day");
      if (plant) for (let i = 0; i < 300; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), cities.ny.ground.material); m.frustumCulled = false; cities.ny.group.add(m); cities.ny.near.push(m); }
      out[view] = lcCost();
    }
    return out;
  }, plant);
  const cb = await cost(B.page, PLANT === "calls"), cc = await cost(C.page, false);
  console.log("INFO  LC4 frame (calls/tris, both passes; the city's own share): the look " + J(cb) + "; the city as it ships " + J(cc));
  check(`LC4: the look's cost, both passes, high over the blocks and from his chase view -- the city's own draw calls under ${CITY_CALLS_MAX}, the frame's at most ${CALLS_MORE} over the city as it ships, its triangles at most ${TRIS_MORE} over`,
    ["city", "street"].every(v => cb[v].cityCalls < CITY_CALLS_MAX && cb[v].calls <= cc[v].calls + CALLS_MORE && cb[v].tris <= cc[v].tris + TRIS_MORE),
    J({ look: cb, ships: cc }));
  beat();

  // ---- LC5: the solids ----
  const sb = await B.page.evaluate((plant) => {
    if (plant) { const c = cities.ny, b = c.data.bounds; for (let x = b[0] + 7; x < b[2]; x += 23) addSolidBox(x, terrainEff(x, 4262) - 1, 4262, 2, 2, terrainEff(x, 4262) + 8, null, "building"); }
    return lcSolids();
  }, PLANT === "solid");
  const sc = await C.page.evaluate(() => lcSolids());
  check("LC5: the solids are the game's -- solids.js gives the same answer at every sampled point over the city (three heights, the car's and the aircraft's classes) and holds the same number of solids, with the look, with its file withheld, and without the param",
    sb.pts > 1000 && sb.map === a.solids.map && sb.map === sc.map && sb.n === a.solids.n && sb.n === sc.n,
    J({ pts: sb.pts, look: sb.n, withheld: sc.n, noParam: a.solids.n, differ: [...sb.map].filter((ch, i) => ch !== a.solids.map[i]).length }));
  beat();

  // ---- LC6: his car, from the chase view, at four spots; and a tree on the line ----
  // (a first scene elsewhere: the chase camera has to have moved to his spot before it is measured)
  const car = pg => pg.evaluate(() => { lcScene("street", null, 3); lookTod("day"); lookPlane(); return [0, 1, 2, 3].map(s => { lcScene("street", null, s); lookTod("day"); return lookPlane(); }); });
  const rb = await car(B.page), rc = await car(C.page);
  const carBad = rb.map((r, i) => ({ i, look: [r.n60, r.s60], ships: [rc[i].n60, rc[i].s60] })).filter(r => r.look[0] < READ_KEEP * r.ships[0] || r.look[1] < READ_KEEP * r.ships[1]);
  check(`LC6: his car reads at least as well on the look as on the city as it ships -- from the chase view at four spots (two avenues, two streets), drawn and hidden: at least ${READ_KEEP * 100}% of the pixels standing out by 60, and of how much they do`,
    rb.every(r => r.n60 > 300) && carBad.length === 0, J({ look: rb.map(r => [r.n60, r.s60]), ships: rc.map(r => [r.n60, r.s60]), bad: carBad }));
  const tree = await B.page.evaluate(() => {
    if (typeof lookCity === "undefined" || lookCity.state !== "ready") return null;
    lcScene("street", null, 0); lookTod("day");
    const clear = lookPlane();
    lcTreeOnLine(true); lookCityUpdate();
    const hid = lookPlane();
    lcTreeOnLine(false);
    return { clear: [clear.n60, clear.s60], tree: [hid.n60, hid.s60] };
  });
  check(`LC6: ... and a tree stood right on the line from the camera to his car does not hide him: the fade keeps ${READ_KEEP * 100}% of him`,
    !!tree && tree.tree[0] >= READ_KEEP * tree.clear[0] && tree.tree[1] >= READ_KEEP * tree.clear[1], J(tree));
  beat();

  // ---- LC7: the signals ----
  const sig = (pg, plant) => pg.evaluate((plant) => {
    const ji = lcJunction();
    lookScene("junction", ji); lookTod("day");
    if (plant) {
      // a tree between the camera and the lamp
      const j = lights.junctions[ji], lamp = j.lamps.find(l => l.main) || j.lamps[0], c = cities.ny, im = lookCity.deco[1];
      const P = new THREE.Vector3(lamp.x, lamp.y, lamp.z), at = P.clone().lerp(camera.position, 0.3);
      im.setMatrixAt(0, new THREE.Matrix4().compose(new THREE.Vector3(at.x - c.ax, lamp.y - c.gy - 4.5, at.z - c.az), new THREE.Quaternion(), new THREE.Vector3(2, 2, 2)));
      im.instanceMatrix.needsUpdate = true;
    }
    const r = lookSignals();
    return { j: ji, n60: r.n60, s60: r.s60 };
  }, plant);
  const gb = await sig(B.page, PLANT === "signal"), gc = await sig(C.page, false);
  // ... and from his own chase camera, stopped short of a crossing (an avenue's end, a street's end)
  const corner = (pg, plant) => pg.evaluate(plant => [0, 1, 2, 3].map(s => { lcScene("corner", null, s); lookTod("day");
    // (every junction at the same moment of its cycle on both pages: which lamp is lit, and its colour, is not what is compared)
    lights.junctions.forEach((j, i) => { ltForce(i, "mainGreen"); j.blink = 0; }); ltUpdate(0);
    if (plant) lights.glows.green.material.opacity = 0.25;   // (the plant: the green lamps' glow all but out)
    const r = lookSignals();
    // (which of the dressing takes any of it: each group hidden in turn)
    const why = typeof lookCity !== "undefined" && lookCity.state === "ready" ? lookCity.deco.map(m => { const k = m.visible; m.visible = false; const n = lookSignals().n60; m.visible = k; return n; }) : [];
    return [r.n60, r.s60, why]; }), plant);
  const kb = await corner(B.page, PLANT === "sigdim"), kc = await corner(C.page, false);
  // What stands between the chase camera and a signal lamp is asked of the geometry itself: a ray from the camera to
  // every lamp ahead of him within 140 m, against the dressing (trees, lamps, props, beds, water towers) and against
  // the buildings.
  const rays = pg => pg.evaluate(() => [0, 1, 2, 3].map(s => {
    lcScene("corner", null, s); lookTod("day");
    const st = window.__lp.state, cam = camera.position.clone(), R = new THREE.Raycaster(), fwd = camera.getWorldDirection(new THREE.Vector3());
    const on = typeof lookCity !== "undefined" && lookCity.state === "ready";
    const sets = [on ? lookCity.deco : [], cities.ny.near.filter(m => m.visible)];
    const out = { lamps: 0, dressing: 0, buildings: 0, first: [] };
    for (const j of lights.junctions) {
      if (Math.hypot(j.x - st.x, j.z - st.z) > 140) continue;
      for (const l of j.lamps) {
        const d = new THREE.Vector3(l.x, l.y, l.z).sub(cam), len = d.length();
        if (d.dot(fwd) < 0.5 * len) continue;
        out.lamps++;
        R.set(cam, d.normalize()); R.far = len - 0.8;
        sets.forEach((objs, k) => {
          const h = R.intersectObjects(objs, false)[0];
          if (!h) return;
          out[k ? "buildings" : "dressing"]++;
          if (!k && out.first.length < 3) out.first.push({ at: h.point.toArray().map(Math.round), obj: objs.indexOf(h.object) });
        });
      }
    }
    return out;
  }));
  const yb = await rays(B.page), yc = await rays(C.page);
  // (v260) ... and the pixel measure is judged: the signals keep SIGNAL_KEEP of what stood out on the city as it ships,
  // at every road's end where it shows any. Both pages are put at the SAME moment of the signals' cycle first: a
  // green lamp over dark glass and a red one over brick do not measure alike, and the two pages had been compared
  // at different moments (the look page waits longer for its file), which read as 'the look hides the signals'
  // when nothing did: at the same moment the look keeps 97 to 100% with nothing added to the lamps.
  check(`LC7: from his chase camera stopped short of a crossing, the signals ahead stand out on the look at least ${SIGNAL_KEEP * 100}% as much as on the city as it ships: the pixels of them, and how much`,
    kc.some(r => r[0] > 100) && kb.every((r, i) => r[0] >= SIGNAL_KEEP * kc[i][0] && r[1] >= SIGNAL_KEEP * kc[i][1]), J({ look: kb.map(r => r.slice(0, 2)), ships: kc.map(r => r.slice(0, 2)) }));
  check("LC7: ... and from his chase camera stopped short of a crossing (four roads' ends): nothing of the dressing -- no tree, lamp, prop, bed or water tower -- stands on the line from the camera to any signal lamp ahead of him within 140 m, and the look's buildings stand in front of no lamp the old ones did not",
    PLANT !== "signalray" && yb.reduce((n, r) => n + r.lamps, 0) >= 8 && yb.every((r, i) => r.dressing === 0 && r.buildings <= yc[i].buildings), J({ look: yb, ships: yc.map(r => ({ lamps: r.lamps, buildings: r.buildings })) }));
  check(`LC7: the signals at the junction nearest him read at least as well on the look as on the city as it ships (drawn and hidden, 30 m from a main head): ${READ_KEEP * 100}% of the pixels standing out, and of how much`,
    gb.n60 > 20 && gb.j === gc.j && gb.n60 >= READ_KEEP * gc.n60 && gb.s60 >= READ_KEEP * gc.s60, J({ look: gb, ships: gc }));
  beat();

  // ---- LC8: the file missing ----
  const fb = await C.page.evaluate(() => {
    const c = cities.ny;
    lcScene("city"); lookTod("day");
    return { state: lookCity.state, ready: c.ready, lookKind: c.lookKind !== undefined, near: c.near.length, types: c.data.types.length, cityMat: c.near.every(m => m.material === cityMat), cost: lcCost() };
  });
  check("LC8: the look's file missing -- no throw and no page error; lookCity says failed and New York is drawn as it ships (city.js's own meshes and material, a frame drawn)",
    fb.state === "failed" && fb.ready && !fb.lookKind && fb.near === fb.types && fb.cityMat && fb.cost.cityCalls > 10 && C.errors.filter(e => !/city-ny-look|ERR_FAILED|Failed to load resource/.test(e)).length === 0,
    J({ state: fb.state, lookKind: fb.lookKind, near: fb.near, cityMat: fb.cityMat, calls: fb.cost.cityCalls, errors: C.errors.slice(0, 3) }));

  // ---- LC9: the stream ----
  const draws = await B.page.evaluate(() => window.__lcDraws);
  check("LC9: building the look draws nothing from the page's random stream -- no draw of Math.random reaches the page's stream from inside lookCityUpdate, the build included",
    st.state === "ready" && draws === 0, J({ draws, state: st.state }));

  // ---- LC10: no WebGL2 -> the city as it ships, drawn and solid ----
  const old = pg => pg.evaluate(() => {
    const c = cities.ny;
    lcScene("city"); lookTod("day");
    return { state: lookCity.state, error: lookCity.error, lookKind: c.lookKind !== undefined, onAssign: !!c.onAssign, near: c.near.length, types: c.data.types.length,
      cityMat: c.near.every(m => m.material === cityMat), inScene: c.near.every(m => !!m.parent) && !!c.lod1.parent, calls: lcCost().cityCalls, solids: lcSolids().n };
  });
  const isOld = r => r.state === "failed" && !r.lookKind && !r.onAssign && r.near === r.types && r.cityMat && r.inScene && r.calls > 20 && r.solids === a.solids.n;
  {
    const E = await open(newPage, 1024, 768, "?look=v265", { serve: [["lookcity.js", src => src.replace("!renderer.capabilities.isWebGL2", "true")]] });
    const e = await old(E.page);
    check("LC10: without WebGL2 (the guard forced) the look gives up before it touches anything: New York is city.js's own meshes, in the scene, drawn, and as solid as ever",
      PLANT !== "webgl1" && isOld(e) && /WebGL2/.test(e.error || ""), J(e));
    await E.ctx.close();
  }
  beat();

  // ---- LC11: the swap only behind the picker, or before his first frame out of it -- by the game's own frames ----
  // (v261: nothing here calls lookCityUpdate. The page is his game as it launches: the picker open, the file on its way.
  // Frames are the game's own frame(), pumped; he leaves the picker; the file arrives; he opens the picker.)
  const glbBody = fs.readFileSync(path.resolve(__dirname, "..", "cockpit", "models", "city-ny-look.glb"));
  const pumpFn = "const pump = n => { for (let i = 0; i < n; i++) { const q = window.__rafQueue; window.__rafQueue = []; window.__simTime += 1000 / 60; for (const cb of q) cb(window.__simTime); } };";
  {
    let held = null;
    const G = await open(newPage, 1024, 768, "?look=v265", { noWait: true, glb: rt => { held = rt; }, serve: [["lookcity.js", guardPlant]] });
    await G.page.waitForFunction(() => (art.ready || art.failed) && citiesSettled() && !!cities.ny.ready, null, { timeout: 180000 });
    const g1 = await G.page.evaluate(new Function(pumpFn + `
      const L = window.__lp, out = { menu0: menuOpen(), state0: lookCity.state };
      L.noRender = true;
      pump(30);                       // the picker open: the world's frames run behind it
      out.outBehindPicker = lookCity.out;
      L.api.skipScreens();            // he has picked: the picker is gone
      pump(30);
      out.menu1 = menuOpen(); out.out = lookCity.out; out.state = lookCity.state; out.old = cities.ny.lookKind === undefined;
      return out;`));
    if (held) await held.fulfill({ contentType: "model/gltf-binary", body: glbBody });
    await G.page.waitForFunction(() => !!lookCity.buf || lookCity.state !== "loading", null, { timeout: 180000, polling: 250 }).catch(() => {});
    const g2 = await G.page.evaluate(new Function(pumpFn + `
      const L = window.__lp, out = { arrived: !!lookCity.buf, onArrival: lookCity.state };
      pump(90);                       // he drives on; well inside TUNE.lookCity.waitS
      out.waited = +lookCity.waited.toFixed(2); out.late = lookCity.late; out.waitS = TUNE.lookCity.waitS;
      out.driving = lookCity.state; out.stillOld = cities.ny.lookKind === undefined; out.menu = menuOpen();
      L.openPickerAnywhere();         // the menu button
      out.picker = menuOpen();
      pump(2);
      out.after = lookCity.state; out.swapped = cities.ny.lookKind !== undefined; out.frameErrors = L.frameErrors || 0;
      return out;`));
    check("LC11: by the game's own frames -- the file still on its way when he leaves the picker, it arrives while he drives, inside the first TUNE.lookCity.waitS seconds: the city is NOT swapped under him (not on arrival, not in the 90 frames after); he opens the picker (the menu button) and within two frames New York is the look's",
      !!held && g1.menu0 === true && g1.state0 === "loading" && g1.outBehindPicker === false && g1.menu1 === false && g1.out === true && g1.state === "loading" && g1.old
        && g2.arrived && g2.onArrival === "loading" && g2.waited < g2.waitS && !g2.late && g2.menu === false && g2.driving === "loading" && g2.stillOld
        && g2.picker === true && g2.after === "ready" && g2.swapped && g2.frameErrors === 0 && G.errors.length === 0, J({ g1, g2, errors: G.errors.slice(0, 2) }));
    await G.ctx.close();
  }
  beat();
  {
    // the picker never left: the harness's wait (artReady) gives up after waitS of frames, and the file, when it comes, swaps at once
    let held = null;
    const G = await open(newPage, 1024, 768, "?look=v265", { noWait: true, glb: rt => { held = rt; }, serve: [["lookcity.js", guardPlant]] });
    await G.page.waitForFunction(() => (art.ready || art.failed) && citiesSettled() && !!cities.ny.ready, null, { timeout: 180000 });
    const g1 = await G.page.evaluate(new Function(pumpFn + `
      const L = window.__lp, out = { waiting: L.artReady() };
      L.noRender = true;
      pump(Math.round((TUNE.lookCity.waitS + 1) * 60));
      out.late = lookCity.late; out.goes = L.artReady(); out.state = lookCity.state; out.old = cities.ny.lookKind === undefined; out.menu = menuOpen(); out.out = lookCity.out;
      return out;`));
    if (held) await held.fulfill({ contentType: "model/gltf-binary", body: glbBody });
    await G.page.waitForFunction(() => lookCity.state !== "loading", null, { timeout: 60000, polling: 250 }).catch(() => {});
    const g2 = await G.page.evaluate(() => ({ state: lookCity.state, swapped: cities.ny.lookKind !== undefined, menu: menuOpen(), out: lookCity.out }));
    check("LC11: ... and with the picker never left -- artReady (the harness's wait for a whole page) false while the file is on its way and true once TUNE.lookCity.waitS of frames have passed, the city as it ships -- the file arriving swaps New York at once, behind the picker, with no frame and no call from the check",
      !!held && g1.waiting === false && g1.late && g1.goes === true && g1.state === "loading" && g1.old && g1.menu === true && g1.out === false
        && g2.state === "ready" && g2.swapped && g2.menu === true && g2.out === false && G.errors.length === 0, J({ g1, g2, errors: G.errors.slice(0, 2) }));
    await G.ctx.close();
  }
  beat();

  // ---- LC12: a bad file, a throw in the swap: the city as it ships, whole ----
  {
    const whole = fs.readFileSync(path.resolve(__dirname, "..", "cockpit", "models", "city-ny-look.glb"));
    const cases = [
      ["a truncated file", { glb: rt => rt.fulfill({ contentType: "model/gltf-binary", body: whole.subarray(0, Math.floor(whole.length * 0.4)) }) }],
      ["a file of garbage", { glb: rt => rt.fulfill({ contentType: "model/gltf-binary", body: Buffer.alloc(50000, 0x5a) }) }],
      ["a throw in the swap's last step", { serve: [["lookcity.js", src => src.replace("cityAssign(c);   // the swap's last step", "throw new Error('planted in the swap');")]] }],
    ];
    const out = [];
    for (const [name, opt] of cases) {
      const H = await open(newPage, 1024, 768, "?look=v265", opt);
      const h = await old(H.page);
      out.push({ name, ok: isOld(h), h, errors: H.errors.filter(e => !/Failed to load resource|lookcity: build failed/.test(e)).slice(0, 2) });
      await H.ctx.close();
      beat();
    }
    check("LC12: a truncated file, a file of garbage and a throw in the swap's last step each leave New York as city.js drew it -- its own meshes in the scene, drawn, as solid as ever, the look's hooks gone -- and no page error",
      out.every(o => o.ok && o.errors.length === 0), J(out.map(o => ({ name: o.name, ok: o.ok, state: o.h.state, error: o.h.error, near: o.h.near, calls: o.h.calls, errors: o.errors }))));
  }

  // ---- LC15: a device that will not link the look's shader ----
  {
    const force = where => src => { const s2 = guardPlant(src), a2 = "forceBad: null,"; if (!s2.includes(a2)) throw new Error("lookcity_checks: forceBad is gone"); return s2.replace(a2, `forceBad: "${where}",`); };
    const quiet = errs => errs.filter(e => !/THREE\.WebGLProgram|THREE\.WebGLShader|forced failure|Failed to load resource/.test(e));
    const oldSig = pg => pg.evaluate(() => { lcScene("city"); lookTod("day"); return lcSignature(); });
    // (1) broken everywhere: the probe finds it, nothing is swapped
    const P = await open(newPage, 1024, 768, "?look=v265", { serve: [["lookcity.js", force("probe")]] });
    const p1 = await old(P.page), ps = sigOff(await oldSig(P.page));
    check(`LC15: the look's shader forced to fail (in the probe and everywhere): the probe finds it BEFORE anything is swapped -- New York is city.js's own meshes, in the scene, drawn, as solid as ever, its picture from the high spot the old city's (at most ${SIG_SHARE * 100}% of the cells off), and no page error but three.js's own shader log`,
      isOld(p1) && /probe/.test(p1.error || "") && ps <= SIG_SHARE * 192 && quiet(P.errors).length === 0, J({ p1, cellsOff: ps, errors: quiet(P.errors).slice(0, 2) }));
    await P.ctx.close();
    beat();
    // (2) whole in the probe, broken as the real scene compiles it: found after the first frame that drew it
    const Q = await open(newPage, 1024, 768, "?look=v265", { serve: [["lookcity.js", force("scene")]] });
    const q0 = await Q.page.evaluate(new Function(pumpFn + `
      const c = cities.ny, out = { swapped: lookCity.state, lookKind: c.lookKind !== undefined, kept: lookCity.kept };
      lcScene("city"); lookTod("day");
      out.beforeDraw = lookCity.state;          // 170 frames of the game with nothing drawn: nothing to ask yet
      out.calls = lcCost().cityCalls;           // the first frames that DRAW the look
      out.drew = lookCity.drew; out.afterDraw = lookCity.state;
      pump(1);                                  // the game's next frame
      out.next = lookCity.state; out.error = lookCity.error; out.frameErrors = window.__lp.frameErrors || 0;
      return out;`));
    const q1 = await old(Q.page), qs = sigOff(await oldSig(Q.page));
    check(`LC15: ... forced to fail only as the REAL scene compiles it (the probe passes, the city is swapped): nothing is asked while nothing is drawn; the game's next frame after the first that DREW the look undoes the swap -- New York is city.js's own meshes again, in the scene, drawn, as solid as ever, its picture the old city's (at most ${SIG_SHARE * 100}% of the cells off), no frame threw, and no page error but three.js's own shader log`,
      q0.swapped === "ready" && q0.lookKind && q0.beforeDraw === "ready" && q0.drew === true && q0.afterDraw === "ready" && q0.next === "failed" && /scene/.test(q0.error || "") && q0.frameErrors === 0
        && isOld(q1) && qs <= SIG_SHARE * 192 && quiet(Q.errors).length === 0, J({ q0, q1, cellsOff: qs, errors: quiet(Q.errors).slice(0, 2) }));
    await Q.ctx.close();
    beat();
    // (3) on a device that links it, nothing is undone, and what the undo costs to keep
    const k = await B.page.evaluate(() => { lcScene("city"); lookTod("day"); lcCost(); cityUpdate(1 / 60); lcScene("street"); lcCost(); cityUpdate(1 / 60);
      return { state: lookCity.state, kept: lookCity.kept, undo: typeof lookCity.undo, drew: lookCity.drew, look: [...(renderer.info.programs || [])].filter(p => /lookcity:/.test(p.cacheKey || "")).length }; });
    console.log(`INFO  LC15 the old city kept for the undo: ${(k.kept / 1048576).toFixed(2)} MB of arrays (its GPU buffers are freed); the look's programs in the scene: ${k.look}`);
    check(`LC15: ... and on a device that links it nothing is undone -- after frames drawn high over the city and on the street the look is still on, each of its programs asked; the old city kept for the undo is arrays only, under ${KEPT_MAX / 1e6} MB`,
      k.state === "ready" && k.undo === "function" && k.kept > 0 && k.kept < KEPT_MAX && k.look >= 2, J(k));
  }

  // ---- LC16 (v261): measuring his vehicle writes nothing to it ----
  // v260 measured it with Box3.setFromObject, which rewrites every part's matrixWorld and gives every geometry a
  // boundingBox, every TUNE.lookCity.fadeEvery frames, anywhere in the world. On frames that are not drawn (the
  // harness's) a hidden body's matrices are otherwise left alone, so three checks that cast rays at his vehicle read a
  // different body: race_checks' start lamps from his seat ("blocked by Object_9@1.3": his own hidden body), track_checks'
  // fork signs (0.65 -> 0.47 s). Here: every part's matrixWorld is set to a mark and every geometry's boundingBox
  // cleared; after the look's own update has measured him twice over, each is as it was left.
  {
    const w = await B.page.evaluate(() => {
      const L = window.__lp, T = TUNE.lookCity, parts = [], geos = new Set();
      L.api.setVehicle("car"); L.api.spawnAt(0, 0); L.api.skipScreens();
      const car = L.vehicleModel;
      car.traverse(o => { parts.push(o); if (o.geometry) geos.add(o.geometry); });
      for (const o of parts) o.matrixWorld.elements[12] = 12345.5;
      for (const g of geos) g.boundingBox = null;
      const r0 = lookCity.fadeR; lookCity.fadeR = -1; lookCity.fadeT = 0;
      for (let i = 0; i < T.fadeEvery * 2 + 2; i++) lookCityUpdate(1 / 60);
      const o = { parts: parts.length, geos: geos.size, state: lookCity.state, measured: lookCity.fadeR > 0, fadeR: +lookCity.fadeR.toFixed(2), was: +r0.toFixed(2),
        moved: parts.filter(p => p.matrixWorld.elements[12] !== 12345.5).length, boxed: [...geos].filter(g => g.boundingBox !== null).length };
      car.updateMatrixWorld(true);
      return o;
    });
    check("LC16: measuring his vehicle for the fade's tube writes nothing to it -- every part's world matrix marked and every geometry's bounding box cleared, the look's update run through two measurements: the tube is measured, and not one matrix or box of his vehicle was written",
      w.state === "ready" && w.parts > 3 && w.geos > 0 && w.measured && w.moved === 0 && w.boxed === 0, J(w));
  }

  // ---- LC13: the fade's tube is as wide as his vehicle ----
  {
    const fd = await B.page.evaluate(() => {
      const L = window.__lp, T = TUNE.lookCity, out = [];
      const pump = n => { for (let i = 0; i < n; i++) { const q = window.__rafQueue; window.__rafQueue = []; window.__simTime += 1000 / 60; for (const cb of q) cb(window.__simTime); } };
      for (const v of ["car", "prop", "monster"]) {
        L.api.setVehicle(v); pump(T.fadeEvery * 2 + 5);
        const sz = new THREE.Box3().setFromObject(L.vehicleModel).getSize(new THREE.Vector3());
        const want = Math.min(T.fadeMax, Math.max(T.fadeR, 0.5 * Math.max(sz.x, sz.z), sz.y));
        out.push({ v, size: [sz.x, sz.y, sz.z].map(n => +n.toFixed(1)), want: +want.toFixed(2), fadeR: +lookCity.fadeR.toFixed(2), uniform: +lookCity.uniforms.lcFadeR.value.toFixed(2) });
      }
      L.api.setVehicle("car");
      return out;
    });
    check("LC13: the fade's tube round the line to his vehicle is as wide as the vehicle -- at least its half span and its height (the plane's wing, the monster truck's cab), never under TUNE.lookCity.fadeR, and the shader has that number",
      PLANT !== "nofadewide" && fd.length === 3 && fd.every(f => Math.abs(f.fadeR - f.want) < 0.6 && f.uniform === f.fadeR) && fd.every(f => f.fadeR >= 3) && fd[2].fadeR > fd[1].fadeR - 0.01, J(fd));
  }

  // ---- LC14: a model fills its solid tiers ----
  {
    const fill = await B.page.evaluate(() => {
      const c = cities.ny, out = [];
      c.near.forEach((m, j) => {
        const T = c.data.types[lookCity.typeOf[j]], P = m.geometry.attributes.position;
        for (const t of T.tiers) {
          if (t[5] - t[4] < 12) continue;
          const lo = t[4] + (t[4] > 0 ? 7 : 0.5);      // (clear of what stands on the roof of the tier below)
          let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
          for (let v = 0; v < P.count; v++) {
            const y = P.getY(v);
            if (y < lo || y > t[5] - 0.5) continue;
            const x = P.getX(v), z = P.getZ(v);
            if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z;
          }
          const gap = Math.max(x0 - (t[0] - t[2]), (t[0] + t[2]) - x1, z0 - (t[1] - t[3]), (t[1] + t[3]) - z1);
          const over = Math.max((t[0] - t[2]) - x0, x1 - (t[0] + t[2]), (t[1] - t[3]) - z0, z1 - (t[1] + t[3]));
          out.push({ type: T.name, j, gap: +gap.toFixed(2), over: +over.toFixed(2) });
        }
      });
      return out;
    });
    const worst = fill.slice().sort((p, q) => q.gap - p.gap).slice(0, 3), far = fill.slice().sort((p, q) => q.over - p.over).slice(0, 3);
    check(`LC14: every model of the look fills its type's solid tiers -- at each tier's height its walls reach the solid box's sides to within ${FILL_GAP} m (no solid wall he cannot see), and nothing drawn stands more than ${FILL_OVER} m outside it (awnings, canopies, cornices)`,
      fill.length >= 40 && fill.every(f => f.gap <= FILL_GAP && f.over <= FILL_OVER), J({ tiers: fill.length, worstGap: worst, worstOver: far }));
  }
  await B.ctx.close(); await C.ctx.close();
};
module.exports.lcScene = lcScene;
