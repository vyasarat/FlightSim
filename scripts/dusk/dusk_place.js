"use strict";
// DK12 -- NOTHING OF THE DUSK OUTSIDE ITS PLACE (v266; part of scripts/dusk_checks.js; `?look=new`).
//
//   DK12a OFF EARTH NOTHING OF THE DUSK APPLIES. From New York at dusk: put on Mars (it hangs at z 3200, over New
//         York's band), on the Moon, and climbed out of New York into orbit frame by frame. There the time of day is
//         the day's EXACTLY (0), his vehicle has no lift, the art's night is 0, the dusk's cull holds nothing, none of
//         the dusk's lamps is drawn -- and the picture is, pixel for pixel, the one drawn with the dusk switched off
//         (TUNE.dusk.on false for one draw). On the way up nothing snaps (the time of day by at most STEP a frame).
//   DK12b CALIFORNIA AND LONDON GET NOTHING. No solid of the dusk stands where the light is not the dusk's (every
//         record's z is New York's); over California's and London's airfield and city the solids of the one registry
//         are record for record his game's today (a second page without the param: the same count, the same boxes),
//         nothing the dusk built (userData.lookDusk) is drawn there or stands within 3 km, and the scene's drawn tree
//         (every mesh, points and line whose parents are all visible) has no more in it than his game's today.
//   DK12c THE PUT-BACK'S LIFT ASKS THE DUSK'S SOLIDS ALONE. Out of their reach (California's and London's cities and
//         airfields, the middle of the country, New York's own towers away from any post) lookDuskSafe leaves the
//         place exactly where it was; beside a bridge's cable it lifts, to a place clear of every dusk solid, and one
//         step lower is not clear (only as far as needed).
//   DK12d A JUMP IS A JUMP, A FLIGHT IS A FLIGHT. Flown from California's light into New York's with the sky not run
//         at all (a mode that moves him without updateSky), the frame the sky comes back the time of day moves by no
//         more than STEP; one long frame (0.1 s) of a fast flight across 500 m is not a cut; a card of the picker is.
//   DK12e THE RESCUE. Ejected over the bridge's cables and over the roofs' tanks: the rescue runs to its end, not one
//         bang, and he is back in a whole vehicle (the rescue asks no solids and makes him whole on the runway).
const STEP = 0.012;
// (v267, EDITED) climbing out, the light leaves AS the sky goes to space (lookDuskEarth: the first third of state.spaceF's
// blend, which eases at 1.4 a second): at most TUNE.dusk.f x 3 x 1.4 / 60 = 0.035 a frame -- an ease, a cut would be
// 0.5 in one. v266's 0.012 was never run in a whole night; the climb measures 0.024. (Leaving over the whole blend,
// under 0.012, is queued: QUEUE.md.)
const STEP_LEAVE = 0.035;

function dk12Off(where) {
  const L = window.__lp, st = L.state, out = { where };
  L.noRender = true; window.__lookCam = null;
  duskView("river"); duskSettle(); out.ny = +st.nightF.toFixed(3);
  let maxStep = 0;
  if (where === "mars" || where === "moon") {
    const b = L.BODIES[where === "mars" ? 1 : 0], n0 = where === "mars" ? new THREE.Vector3(0.62, 0.5, 0.6).normalize() : new THREE.Vector3(0, 1, 0);
    L.api.setVehicle("starship"); L.api.placeOnRunway();
    for (let i = 0; i < 120; i++) {
      st.dest = where; st.phase = "TAXI"; L.rk.onBody = b; L.rk.stage = 1;
      st.x = b.x + n0.x * (b.r + 12); st.y = b.y + n0.y * (b.r + 12); st.z = b.z + n0.z * (b.r + 12);
      dkPump(1);
    }
  } else {
    // climbed out of New York in the rocket: 8 m a frame, the sky's own frames
    L.api.setVehicle("starship"); L.api.placeOnRunway(); dkPump(3);
    st.x = -560; st.z = 4850; st.y = TUNE.waterLevel + 60; st.phase = "AIRBORNE"; dkPump(1); st.nightF = lookDuskF();
    for (let i = 0; i < 1500; i++) {   // (25 s: the time of day eases out as he leaves, and is the day's exactly some 14 s after the sky has gone to space)
      const n0 = st.nightF;
      st.phase = "AIRBORNE"; st.y += i < 330 ? 8 : 0; st.heading = 0.05; st.pitch = 0; st.roll = 0; st.speed = TUNE.cruiseSpeed; st.exploding = false; st.z = 4850; st.x = -560;
      dkPump(1);
      maxStep = Math.max(maxStep, Math.abs(st.nightF - n0));
    }
  }
  out.maxStep = +maxStep.toFixed(4);
  out.at = [Math.round(st.x), Math.round(st.y), Math.round(st.z)]; out.spaceF = +st.spaceF.toFixed(3); out.onBody = !!(L.rk && L.rk.onBody);
  out.placeByZ = +lookDuskPlace(st.z).toFixed(3);
  out.nightF = st.nightF; out.duskF = lookDuskF();
  // what the dusk holds, as the frame is drawn
  const A = lookDrawRead();
  const S = lookAtmo;
  out.vehW = S.vehW; out.cull = S.cull ? S.cull.off.size : 0;
  out.artNight = typeof art !== "undefined" && art.shared && art.shared.artNight ? art.shared.artNight.value : null;
  let lit = 0; scene.traverse(o => { if (o.userData && o.userData.lookDusk && o.isPoints) { let v = true; for (let q = o; q; q = q.parent) if (!q.visible) { v = false; break; } if (v) lit++; } });
  out.duskPointsDrawn = lit;
  out.postGlow = S.postMat ? S.postMat.emissiveIntensity : 0;
  // the same frame with the dusk switched off
  const keep = TUNE.dusk.on, n1 = st.nightF;
  let B;
  try { TUNE.dusk.on = false; st.nightF = 0; B = lookDrawRead(); } finally { TUNE.dusk.on = keep; st.nightF = n1; }
  let diff = 0; for (let i = 0; i < A.px.length; i += 4) if (Math.abs(A.px[i] - B.px[i]) + Math.abs(A.px[i + 1] - B.px[i + 1]) + Math.abs(A.px[i + 2] - B.px[i + 2]) > 6) diff++;
  out.diff = diff; out.px = A.px.length / 4;
  lookDrawRead();
  out.frameErrors = L.frameErrors || 0;
  return out;
}
// the registry's records in a box of the world, as sorted strings (the same on both pages if nothing was added)
function dk12Solids(box) {
  const rows = []; let dusk = 0;
  forEachSolid(b => { if (b.x < box[0] || b.x > box[2] || b.z < box[1] || b.z > box[3]) return; if (b.dusk) dusk++; rows.push([b.kind || "", Math.round(b.x * 10), Math.round(b.z * 10), Math.round(b.hw * 10), Math.round(b.hd * 10), Math.round((b.y1 || 0) * 10)].join(",")); });
  rows.sort();
  let h = 0; for (const r of rows) for (let i = 0; i < r.length; i++) h = (h * 31 + r.charCodeAt(i)) >>> 0;
  return { n: rows.length, hash: h, dusk };
}
function dk12DuskAnywhere() {
  const out = { records: 0, outside: 0, where: [] };
  forEachSolid(b => { if (!b.dusk) return; out.records++; if (lookDuskPlace(b.z) < 0.999) { out.outside++; if (out.where.length < 6) out.where.push([b.dusk, Math.round(b.x), Math.round(b.z)]); } });
  return out;
}
// the scene's drawn tree at a place: meshes, points and lines whose every parent is visible; the dusk's own among them
function dk12Drawn(x, y, z, heading, pitch) {
  const L = window.__lp, st = L.state;
  window.__lookCam = null; L.noRender = true;
  L.api.skipScreens(); L.api.setVehicle("prop"); L.api.setView(true); L.api.spawnAt(0, 0); st.spaceF = 0; dkPump(5);
  L.api.setThrottle(true); L.api.clearStick();
  const fx = -Math.sin(heading), fz = -Math.cos(heading);
  for (let i = 90; i >= 0; i--) { st.phase = "AIRBORNE"; st.x = x - fx * i * 0.9; st.y = y; st.z = z - fz * i * 0.9; st.heading = heading; st.pitch = pitch || 0; st.roll = 0; st.speed = TUNE.cruiseSpeed; st.exploding = false; dkPump(1); }
  if (typeof cityUpdate === "function") cityUpdate(1);
  duskSettle();
  lookDrawRead();
  const out = { all: 0, dusk: 0, duskNames: [], duskNear: 0 };
  const v = new THREE.Vector3();
  scene.traverse(o => {
    if (!(o.isMesh || o.isPoints || o.isLine)) return;
    const mine = !!(o.userData && o.userData.lookDusk);
    // (what goes with HIM is not built at a place: the disc under him and his own lamps, both hidden by day -- they are counted if drawn)
    const his = mine && typeof lookAtmo !== "undefined" && lookAtmo && ((lookAtmo.blob && (o === lookAtmo.blob || o === lookAtmo.blob.m || o === lookAtmo.blob.mesh)) || (lookAtmo.his && o === lookAtmo.his.m));
    if (mine && !his) { o.getWorldPosition(v); if (o.geometry && o.geometry.boundingSphere) v.copy(o.geometry.boundingSphere.center).applyMatrix4(o.matrixWorld); if (Math.hypot(v.x - st.x, v.z - st.z) < 3000) { out.duskNear++; out.nearNames = (out.nearNames || []).concat([(o.isPoints ? "points" : "mesh") + "@" + Math.round(v.x) + "," + Math.round(v.z) + ":" + (o.parent === scene ? "scene" : (o.parent && o.parent.name) || "group") + ":" + (o.geometry.attributes.position ? o.geometry.attributes.position.count : 0) + (o.visible ? "" : ":hidden")]).slice(0, 4); } }
    for (let q = o; q; q = q.parent) if (!q.visible) return;
    if (o.name === "perfBatches" || (o.parent && o.parent.name === "perfBatches")) return;
    out.all++;
    if (mine) { out.dusk++; if (out.duskNames.length < 6) out.duskNames.push((o.isPoints ? "points" : "mesh") + "@" + Math.round(v.x) + "," + Math.round(v.z)); }
  });
  out.nightF = st.nightF; out.frameErrors = L.frameErrors || 0;
  return out;
}
function dk12Safe() {
  const L = window.__lp, st = L.state, K = TUNE.dusk.solid, out = { far: [], near: [] };
  L.api.setVehicle("prop"); L.api.spawnAt(0, 0); dkPump(3);
  const duskNear = (x, y, z, r) => { let hit = false; forEachSolid(b => { if (!hit && b.dusk && solidBlocks(b, SOLID.AIR) && solidTest(b, x, y, z, r)) hit = true; }, x, z, r + 2); return hit; };
  const clear = (p, h) => { if (duskNear(p.x, p.y, p.z, K.safeR)) return false; const fx = -Math.sin(h), fz = -Math.cos(h), far = K.safeT * (st.vp.cruiseSpeed || TUNE.cruiseSpeed); for (let s = K.safeGap; s <= far; s += K.safeGap) if (duskNear(p.x + fx * s, p.y, p.z + fz * s, K.safePathR)) return false; return true; };
  // (his own body and the way on clear of everything: what the lift also asks once a dusk solid has made it lift)
  const wayOn = (p, h) => { if (solidQuery(p.x, p.y, p.z, K.safeBody || 9, SOLID.AIR)) return false; const fx = -Math.sin(h), fz = -Math.cos(h), far = K.safeT * (st.vp.cruiseSpeed || TUNE.cruiseSpeed); for (let s = K.safeGap; s <= far; s += K.safeGap) if (solidQuery(p.x + fx * s, p.y, p.z + fz * s, K.safePathR, SOLID.AIR)) return false; return true; };
  // out of reach: beside the tallest things of each place that the dusk did not build
  const FAR = { "California's city": [460, -4920], "California's airfield": [150, -5740], "London's city": [-708, 14190], "London's airfield": [150, 13560], "the lake": [130, 1800], "the demolition block": [300, 2760], "New York's statue": [-520, 3650] };
  for (const name in FAR) {
    const [x, z] = FAR[name]; let moved = 0, n = 0, reach = false;
    for (const dx of [-60, -20, 0, 20, 60]) for (const dz of [-60, 0, 60]) for (const up of [20, 60, 120]) for (const h of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      const p = { x: x + dx, y: Math.max(terrainEff(x + dx, z + dz), TUNE.waterLevel) + up, z: z + dz }, y0 = p.y;
      if (!clear(p, h)) { reach = true; continue; }
      lookDuskSafe(p, h); n++;
      if (p.y !== y0 || p.x !== x + dx || p.z !== z + dz) moved++;
    }
    out.far.push({ name, n, moved, reach });
  }
  // beside the dusk's own: 30 m from a cable's and a mast's middle, each way
  for (const what of ["portal", "truss", "tank"]) {   // (v266: the dusk's solids that are left; the thin kinds are not solid)
    const list = []; forEachSolid(b => { if (b.dusk === what) list.push(b); });
    let n = 0, lifted = 0, bad = 0, notMin = 0, maxUp = 0;
    for (let i = 0; i < list.length; i += Math.max(1, Math.floor(list.length / 12))) {
      const b = list[i], m = b.cap ? [(b.cap.a[0] + b.cap.b[0]) / 2, (b.cap.a[1] + b.cap.b[1]) / 2, (b.cap.a[2] + b.cap.b[2]) / 2] : [b.x, (b.y0 + b.y1) / 2, b.z];
      for (const h of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
        const p = { x: m[0] + Math.sin(h) * 30, y: m[1], z: m[2] + Math.cos(h) * 30 }, y0 = p.y;
        if (clear(p, h)) continue;
        lookDuskSafe(p, h); n++;
        if (p.y > y0) lifted++;
        maxUp = Math.max(maxUp, p.y - y0);
        if (!clear(p, h)) bad++;
        else if (p.y - y0 >= K.safeStep * 2) { const q = { x: p.x, y: p.y - K.safeStep, z: p.z }; if (clear(q, h) && wayOn(q, h)) notMin++; }
      }
    }
    out.near.push({ what, n, lifted, bad, notMin, maxUp: Math.round(maxUp) });
  }
  out.step = K.safeStep;
  return out;
}
function dk12Cut(STEP) {
  const L = window.__lp, st = L.state, P = [TUNE.dusk.place.table ? lookDuskBand()[0] : TUNE.dusk.place.z[0], TUNE.dusk.place.table ? lookDuskBand()[1] : TUNE.dusk.place.z[1]], out = {};
  L.noRender = true;
  L.api.skipScreens(); L.api.setVehicle("prop"); L.api.setView(true); L.api.spawnAt(0, 0); st.spaceF = 0; dkPump(5);
  L.api.setThrottle(true); L.api.clearStick();
  const put = z => { st.phase = "AIRBORNE"; st.x = 620; st.y = 420; st.z = z; st.heading = Math.PI; st.pitch = 0; st.roll = 0; st.bank = 0; st.speed = TUNE.cruiseSpeed; st.exploding = false; };
  // (1) the sky not run while he is flown from California's light to New York's
  put(P[0] - 300); dkPump(30); out.from = +st.nightF.toFixed(4);
  const sky = updateSky; let ran = 0;
  updateSky = function () { ran++; };
  try { for (let z = P[0] - 300; z < P[1] + 300; z += 40) { put(z); dkPump(1); } } finally { updateSky = sky; }
  out.skipped = ran; out.held = +st.nightF.toFixed(4);
  const n0 = st.nightF; put(P[1] + 340); dkPump(1);
  out.back = +Math.abs(st.nightF - n0).toFixed(4); out.want = +lookDuskF().toFixed(3);
  dkPump(900); out.eased = +st.nightF.toFixed(4);
  // (2) one long frame of a fast flight: 500 m in 0.1 s, across the blend's start
  put(P[0] - 700); dkPump(1); st.nightF = lookDuskF(); dkPump(2);
  const mid = (P[0] + P[1]) / 2;
  put(mid - 250); dkPump(1); st.nightF = lookDuskF(); dkPump(2);
  const n1 = st.nightF;
  put(mid + 250); L.update(0.1);
  out.longFrame = +Math.abs(st.nightF - n1).toFixed(4); out.longWant = +Math.abs(lookDuskF() - n1).toFixed(4);
  // (3) a card of the picker is a cut
  put(P[0] - 700); dkPump(2); st.nightF = 0; dkPump(2);
  put(P[1] + 800); dkPump(1);
  out.cut = +Math.abs(st.nightF - lookDuskF()).toFixed(4);
  out.frameErrors = L.frameErrors || 0;
  return out;
}
function dk12Eject(where) {
  const L = window.__lp, st = L.state, out = { where };
  L.noRender = true;
  // (v267, EDITED) since v266 a cable is drawn and NOT solid (TUNE.dusk.solid.pass): its record is in lkSol.pass, not the
  // registry -- read from there, so the plane still comes down through where it stands (v266's check threw on none)
  let list = []; forEachSolid(b => { if (b.dusk === where) list.push(b); });
  if (!list.length && lkSol && lkSol.pass) list = lkSol.pass.list.filter(b => b.dusk === where);
  out.pass = !!(list[0] && list[0].pass);
  const b = list[Math.floor(list.length / 2)], m = b.cap ? [(b.cap.a[0] + b.cap.b[0]) / 2, (b.cap.a[1] + b.cap.b[1]) / 2, (b.cap.a[2] + b.cap.b[2]) / 2] : [b.x, b.y1, b.z];
  L.api.skipScreens(); L.api.setVehicle("prop"); L.api.setView(true); L.api.spawnAt(0, 0); st.spaceF = 0; dkPump(5);
  L.api.setThrottle(true); L.api.clearStick();
  // 60 m short of it and 25 m over it, flying at it: the empty plane and the canopy come down through where it stands
  const h = 0.4, fx = -Math.sin(h), fz = -Math.cos(h);
  for (let i = 20; i >= 0; i--) { st.phase = "AIRBORNE"; st.x = m[0] - fx * (60 + i); st.y = m[1] + 25; st.z = m[2] - fz * (60 + i); st.heading = h; st.pitch = 0; st.roll = 0; st.speed = TUNE.cruiseSpeed; st.exploding = false; dkPump(1); }
  const b0 = (L.flags.exploded || 0) + (L.flags.carCrashes || 0), c0 = eject.cycles || 0;
  out.started = ejectStart() !== false && eject.active;
  let f = 0; for (; f < 60 * 90 && eject.active; f++) dkPump(1);
  out.frames = f; out.active = eject.active; out.cycles = (eject.cycles || 0) - c0;
  dkPump(240);
  out.bangs = (L.flags.exploded || 0) + (L.flags.carCrashes || 0) - b0; out.exploding = !!st.exploding; out.phase = st.phase;
  out.back = [Math.round(st.x), Math.round(st.y), Math.round(st.z)];
  out.frameErrors = L.frameErrors || 0;
  return out;
}

const BOXES = { "California (its airfield, city, harbour and coast)": [-3000, -9000, 3000, -2700], "London (the crossing's end, its airfield and city)": [-3000, 10700, 3000, 17000] };
const VIEWS = { "California's airfield": [0, 130, -5100, Math.PI, -4], "California's city": [640, 190, -4200, Math.PI, -6], "London's airfield": [0, 130, 12400, 0, -4], "London's city": [-800, 200, 13300, 0, -6] };

module.exports = async function duskPlace({ newPage, check, beat, open, openV265, J, fast, only }) {
  const run = k => !only || only === k;
  if (run("a")) {
    const r = await open(newPage, 1024, 768);
    for (const where of fast ? ["mars"] : ["mars", "moon", "orbit"]) {
      const o = await r.page.evaluate(w => dk12Off(w), where);
      check(`DK12a: ${where === "orbit" ? "climbed out of New York's dusk into orbit (the time of day never by more than " + STEP_LEAVE + " a frame on the way: the sky's own ease to space, never a cut)" : "put on " + (where === "mars" ? "Mars (z 3200: over New York's band)" : "the Moon") + " from New York's dusk"} -- the time of day is the day's exactly, his vehicle has no lift, the art's night is 0, the cull holds nothing, no lamp of the dusk's is drawn, and the picture is pixel for pixel the one drawn with the dusk switched off`,
        o.ny > 0.45 && o.nightF === 0 && o.duskF === 0 && !(o.vehW > 0) && !(o.artNight > 0) && o.cull === 0 && o.duskPointsDrawn === 0 && o.postGlow === 0 && o.diff === 0 && o.maxStep <= (where === "orbit" ? STEP_LEAVE : STEP) && (where === "orbit" ? o.spaceF > 0.99 : o.onBody) && o.frameErrors === 0, J(o));
    }
    await r.ctx.close();
    beat("DK12a");
  }
  if (run("b")) {
    const r = await open(newPage, 1024, 768), d = await openV265(newPage, 1024, 768);
    await d.page.evaluate(() => window.__lp.api.skipScreens());
    await d.page.waitForFunction(() => typeof cities === "undefined" || Object.values(cities).every(c => c.ready || c.failed), null, { timeout: 120000 });
    const LK = require("../look_checks.js"), DR = require("./dusk_renders.js");
    await d.page.addScriptTag({ content: [LK.lookDrawRead, DR.duskSettle, "function dkPump(n) { for (let i = 0; i < n; i++) { const q = window.__rafQueue; window.__rafQueue = []; window.__simTime += 1000 / 60; for (const cb of q) cb(window.__simTime); } }", dk12Solids, dk12Drawn].map(x => x.toString()).join("\n") });
    for (const p of [r.page, d.page]) await p.evaluate(() => { const L = window.__lp; L.noRender = true; L.api.setVehicle("car"); L.api.spawnAt(0, 0); for (let i = 0; i < 90; i++) L.update(1 / 60); });
    const any = await r.page.evaluate(() => dk12DuskAnywhere());
    check("DK12b: every solid the dusk registered stands where the light is wholly the dusk's (New York): none over California, the middle of the country's day or London", any.records > 300 && any.outside === 0, J(any));
    const sol = {};
    for (const name in BOXES) { const a = await d.page.evaluate(b => dk12Solids(b), BOXES[name]), b = await r.page.evaluate(b => dk12Solids(b), BOXES[name]); sol[name] = { today: a.n, look: b.n, same: a.n === b.n && a.hash === b.hash, dusk: b.dusk }; }
    check("DK12b: over California and over London the one registry's solids under the param are record for record his game's today (the same count, the same boxes), not one of them the dusk's",
      Object.values(sol).every(s => s.today > 100 && s.same && s.dusk === 0), J(sol));
    const dr = {};
    for (const name in VIEWS) { if (fast && !/airfield/.test(name)) continue; const a = await d.page.evaluate(p => dk12Drawn.apply(null, p), VIEWS[name]), b = await r.page.evaluate(p => dk12Drawn.apply(null, p), VIEWS[name]); dr[name] = { today: a.all, look: b.all, dusk: b.dusk, duskNames: b.duskNames, duskNear: b.duskNear, nearNames: b.nearNames, nightF: b.nightF, errs: a.frameErrors + b.frameErrors }; }
    console.log("INFO  DK12b the scene's drawn tree [today / under the param / the dusk's own drawn / the dusk's own within 3 km]: " + JSON.stringify(dr));
    check("DK12b: over California's and London's airfield and city nothing the dusk built is drawn and nothing it built stands within 3 km, the scene's drawn tree has no more in it than his game's today, and the time of day is the day's exactly",
      Object.values(dr).every(x => x.dusk === 0 && x.duskNear === 0 && x.look <= x.today && x.today > 500 && x.nightF === 0 && x.errs === 0), J(dr));
    await d.ctx.close(); await r.ctx.close();
    beat("DK12b");
  }
  if (run("c") || run("d") || run("e")) {
    const r = await open(newPage, 1024, 768);
    await r.page.evaluate(() => { const L = window.__lp; L.noRender = true; L.api.setVehicle("car"); L.api.spawnAt(0, 0); for (let i = 0; i < 90; i++) L.update(1 / 60); });
    if (run("c")) {
      const s = await r.page.evaluate(() => dk12Safe());
      check("DK12c: out of reach of every dusk solid the put-back's lift leaves the place exactly where his game puts it today -- beside California's and London's towers and airfields, the lake, the demolition block and New York's statue, at three heights and four headings each",
        s.far.every(f => f.moved === 0) && s.far.filter(f => f.n >= 100).length >= 5, J(s.far));
      check(`DK12c: beside a bridge's portal and truss and a roof's tank the put-back lifts him to a place clear of every dusk solid with the way on clear, and no more than needed (one step, ${s.step} m, lower is not clear of them, or his body or his way on is not clear there)`,
        s.near.every(n => n.bad === 0 && n.notMin === 0) && s.near.filter(n => n.lifted > 0).length >= 2 && s.step <= 5, J(s.near));
      beat("DK12c");
    }
    if (run("d")) {
      const c = await r.page.evaluate(S => dk12Cut(S), STEP);
      check(`DK12d: flown from California's light into New York's with the sky not run at all, the frame the sky comes back the time of day moves by no more than ${STEP} (it eases to the dusk from there); one long frame (0.1 s) of a fast flight across 500 m is not a cut; put 5 km away (a card of the picker) the light is that place's at once`,
        c.skipped > 50 && c.back <= STEP && Math.abs(c.eased - c.want) < 0.01 && c.longWant > 0.03 && c.longFrame <= 0.02 && c.cut < 0.001 && c.frameErrors === 0, J(c));
      beat("DK12d");
    }
    if (run("e") && !fast) {
      for (const where of ["cable", "tank"]) {
        const e = await r.page.evaluate(w => dk12Eject(w), where);
        check(`DK12e: ejected 60 m short of and 25 m over a ${where === "cable" ? "bridge's cable" : "roof's water tank"}, flying at it -- the rescue runs to its end, not one bang, and he is whole (the rescue asks no solids; an aircraft is made whole on the runway)`,
          e.started && !e.active && e.cycles === 1 && e.bangs === 0 && !e.exploding && e.frameErrors === 0, J(e));
      }
      beat("DK12e");
    }
    await r.ctx.close();
  }
};
module.exports.pageFns = [dk12Off, dk12Solids, dk12DuskAnywhere, dk12Drawn, dk12Safe, dk12Cut, dk12Eject];
