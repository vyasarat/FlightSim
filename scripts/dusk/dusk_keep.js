"use strict";
// DK13 -- THE CULL NEVER HIDES A THING OF THE GAME'S (v266; part of scripts/dusk_checks.js; `?look=new`).
// The cull hides what is too small to see at dusk (TUNE.dusk.cull). v265's never-list was the signals and the targets:
// over New York's band a race's rivals lost their wheels and mirrors under 6 px, and its item boxes could go.
//
//   DK13a THE RACES IN THE DUSK'S BAND. The beach race (New York's shore) and the sky race (0.9 of the dusk), started
//         and driven with a held finger; every half second the cull looks at EVERYTHING (as his game does over four
//         frames) and the list of what it holds hidden is read. Never on it: any racer's body or any part of one
//         (his and the rivals'), an item box, its ribbon, its glow, a ball, an oil patch, a bubble, anything of the
//         venue in use (the pads, the start lights, the gantry, the podium, the trophy, the flags), anything a track
//         event owns (raceevents.js rce.cur). And the cull is still at work (it holds hundreds of other things).
//   DK13b FLYING NEW YORK. Over the river and on the approach: no landing ring or guide line, no target within
//         `aimR`; and of what the cull holds within `aimR`, nothing that moves in the next second and a half is still
//         held after it (what moves is not scenery, whoever owns it).
function dk13Race(id, secs) {
  const L = window.__lp, st = L.state, out = { id, samples: 0, bad: 0, what: {}, offMin: 1e9, cw: 0, moved: 0 };
  L.noRender = true; window.__lookCam = null;
  L.api.setVehicle("car"); L.api.spawnAt(0, 0); dkPump(5);
  L.rcStartRace(id, 3);
  const C = () => lookAtmo.cull;
  const sub = (root, name, S) => { if (root && root.isObject3D) root.traverse(o => S.push([o, name])); };
  const deep = (v, name, S, d) => { if (!v || d < 0) return; if (v.isObject3D) return sub(v, name, S); if (Array.isArray(v)) { for (const e of v) deep(e, name, S, d - 1); return; } if (typeof v === "object" && !ArrayBuffer.isView(v) && !v.isVector3 && !v.isColor && !v.isMaterial && !v.isBufferGeometry) for (const k in v) deep(v[k], name, S, d - 1); };
  const things = () => {
    const S = [];
    for (const r of race.racers || []) sub(r.mesh, r.isHim ? "his racer" : "a rival", S);
    deep(race.it, "the items", S, 3);
    for (const k of ["pads", "padMesh", "lights", "lampSets", "gantry", "podiumG", "trophy", "trophyStand", "flagsG", "dayMark"]) deep(race[k], "the venue's " + k, S, 2);
    if (typeof rce !== "undefined") deep(rce.cur, "a track event", S, 3);
    return S;
  };
  let x0 = st.x, z0 = st.z;
  for (let f = 0; f < secs * 60; f++) {
    L.api.setStick(0, 0); L.update(1 / 60);
    if (f % 30 !== 29) continue;
    if (race.phase !== "race" && race.phase !== "grid" && race.phase !== "go") { out.endPhase = race.phase; }
    dkPump(1);   // (a frame of his game: the chase camera where the race has it)
    scene.updateMatrixWorld(true); lookDuskCull(true); lookDuskCull(true);
    const c = C(), S = things();
    out.samples++; out.offMin = Math.min(out.offMin, c.off.size); out.things = S.length;
    for (const [o, name] of S) if (c.off.has(o) || o.layers.mask !== 1) { out.bad++; out.what[name] = (out.what[name] || 0) + 1; }
  }
  out.cw = +lookDuskCullW().toFixed(2); out.nightF = +st.nightF.toFixed(2);
  out.moved = Math.round(Math.hypot(st.x - x0, st.z - z0)); out.raceOn = !!race.on; out.phase = race.phase; out.racers = (race.racers || []).length;
  if (typeof raceExit === "function" && race.on) raceExit();
  out.frameErrors = L.frameErrors || 0;
  return out;
}
function dk13Fly(view) {
  const L = window.__lp, st = L.state, out = { view, bad: 0, what: {} };
  duskView(view); duskSettle();
  const c = lookAtmo.cull, K = TUNE.dusk.cull, v = new THREE.Vector3();
  const chk = (root, name, near) => { if (!root || !root.isObject3D) return; root.traverse(o => { if (near) { o.getWorldPosition(v); if (v.distanceTo(camera.position) > K.aimR) return; } out.n = (out.n || 0) + 1; if (c.off.has(o) || o.layers.mask !== 1) { out.bad++; out.what[name] = (out.what[name] || 0) + 1; } }); };
  chk(ringsGroup, "a landing ring"); chk(guideGroup, "the guide line");
  for (const t of targets) chk(t.mesh, "a target", true);
  // what moves is not scenery: where every held thing is now, a second of his game, and again
  const held = [...c.off].filter(o => o.isMesh && !o.isInstancedMesh && v.setFromMatrixPosition(o.matrixWorld).distanceTo(camera.position) < K.aimR - 100), at = held.map(o => o.matrixWorld.elements.slice(12, 15));
  for (let i = 0; i < 90; i++) { st.phase = "AIRBORNE"; st.speed = TUNE.cruiseSpeed; st.exploding = false; dkPump(1); }
  scene.updateMatrixWorld(true);
  let movers = 0; held.forEach((o, i) => { const e = o.matrixWorld.elements; if (Math.hypot(e[12] - at[i][0], e[13] - at[i][1], e[14] - at[i][2]) > 0.25) movers++; });
  lookDuskCull(true); lookDuskCull(true);
  let still = 0; held.forEach((o, i) => { const e = o.matrixWorld.elements; if (Math.hypot(e[12] - at[i][0], e[13] - at[i][1], e[14] - at[i][2]) > 0.25 && lookAtmo.cull.off.has(o)) still++; });
  out.held = held.length; out.movers = movers; out.moversStillHeld = still; out.off = lookAtmo.cull.off.size;
  out.frameErrors = L.frameErrors || 0;
  return out;
}

module.exports = async function duskKeep({ newPage, check, beat, open, J, fast }) {
  const r = await open(newPage, 1024, 768);
  for (const id of fast ? ["beach"] : ["beach", "sky"]) {
    const o = await r.page.evaluate(([i, s]) => dk13Race(i, s), [id, fast ? 20 : 45]);
    check(`DK13a: the ${id} race under the param, a finger held for ${fast ? 20 : 45} s (the cull at ${id === "sky" ? "the sky race's share of the dusk" : "New York's whole dusk"}) -- every half second, everything looked at: no racer or part of one, no item box, ribbon, glow, ball, oil or bubble, nothing of the venue in use and nothing a track event owns is held hidden; the cull still holds hundreds of other things`,
      o.samples >= 30 && o.racers >= 4 && o.things > 100 && o.bad === 0 && o.offMin > 300 && o.cw > 0.5 && o.moved > 200 && o.frameErrors === 0, J(o));
  }
  beat("DK13a");
  for (const view of fast ? ["approach"] : ["river", "approach"]) {
    const o = await r.page.evaluate(v => dk13Fly(v), view);
    check(`DK13b: flying New York (${view}) -- no landing ring, no guide line and no target within the cull's aim reach is held hidden; of the things it held, none that moved in the next second and a half is still held`,
      o.n > 5 && o.bad === 0 && o.moversStillHeld === 0 && o.off > 300 && o.frameErrors === 0, J(o));
  }
  beat("DK13b");
  await r.ctx.close();
};
module.exports.pageFns = [dk13Race, dk13Fly];
