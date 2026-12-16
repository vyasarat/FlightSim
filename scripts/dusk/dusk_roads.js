"use strict";
// DK11 -- NOTHING OF THE DUSK STANDS ON A ROAD (v266; part of scripts/dusk_checks.js; `?look=new`).
// "A held finger never bangs on a road." v265's review replayed the lanes' lamp grid and found solid posts in the
// motorway's carriageway (172.9, 3408.7), (266.7, 3733.7) and five more; the quay's and the shore's rows had the same gap.
//
//   DK11a THE SWEEP (geometry; both tiers). Every record of the one registry the dusk registered (`b.dusk`), sampled
//         over its whole shape, against EVERYWHERE HE DRIVES, from the built world and not from the dusk's own filter:
//         streets.js's rxRoutes() (the motorway, every exit spur, every street, ramp and link of every city) and
//         rxSurfaces() (each airfield's runway, taxiway and connectors), and every race venue's lap and shortcuts
//         (race.venues: the racing line, the kerb and the run-off). A sample counts when it is within the way's half
//         width and MARGIN of its middle line AND between 1 m under its surface and HEAD m over it (a bridge's cable
//         high over the motorway's deck is not on the motorway; a lamp's arm 7 m over the street is over every roof he
//         drives). None may. The aprons are reported (the flood masts stand along the apron's runway edge by design).
//   DK11b THE DRIVE. The car, a finger held and no steer: the motorway end to end both ways in each lane, every exit
//         spur both ways, and every ramp, exit and link road of the cities both ways. Not one touch (a bang OR a shove:
//         every hit the wall law hands his vehicle is read) against anything the dusk added, so no bang against it.
//         A bang that is not the dusk's is counted apart and printed (INFO): these drives put him down in the middle
//         of the motorway's traffic every 500 m and up an exit the wrong way, and the same drives in his game today
//         (DK11_BASE=1 runs them without the param) have the same handful -- measured 2026-12-15: 8 today, 7 under
//         the param, none of them twice in the same place.
//         (The fast tier: the sweep, and the motorway through New York in one lane each way; the nightly the rest.)
const MARGIN = { motorway: 4, spur: 3, exit: 2, link: 2, coast: 2, grid: 0.8, race: 10, field: 8 };   // m beyond the way's own half width
const HEAD = 6;   // m over the surface: his tallest vehicle on a road, and room

function dk11Install() {
  const L = window.__lp, st = L.state, K = window.dk11 = {};
  L.noRender = true;
  K.hits = [];
  { const orig = vehWallHit; vehWallHit = function (push, hit) { K.last = hit && hit.b ? (hit.b.dusk ? "dusk:" + hit.b.dusk : hit.b.kind || "solid") : null; if (hit && hit.b && hit.b.dusk && K.hits.length < 40) K.hits.push([hit.b.dusk, Math.round(st.x), Math.round(st.z)]); return orig.apply(this, arguments); }; }
  const bangs = () => (L.flags.carCrashes || 0) + (L.flags.exploded || 0);

  // ---- DK11a ----
  K.ways = M => {
    const W = [];
    for (const rt of rxRoutes()) W.push({ id: rt.id, kind: rt.kind === "grid" || M[rt.kind] === undefined ? (rt.kind === "motorway" ? "motorway" : rt.kind in M ? rt.kind : "grid") : rt.kind, half: rt.halfW, pts: rt.pts, drape: !!(rt.road && rt.road.drape) });
    if (typeof race !== "undefined" && race.venues) for (const id in race.venues) {
      const T = race.venues[id].track, pts = [];
      for (let i = 0; i < T.S.length; i += 8) { const s = T.S[i]; pts.push({ x: s.x, z: s.z, y: s.y !== undefined ? s.y : s.gy, half: s.hw }); }
      pts.push(pts[0]);
      W.push({ id: "race:" + id, kind: "race", half: 0, kerb: RC.kerbW, pts });
      (T.sc || []).forEach((sc, k) => { if (sc.S && sc.S.length) W.push({ id: "race:" + id + ":shortcut" + k, kind: "race", half: sc.half, kerb: RC.kerbW, pts: sc.S.filter((_, i) => i % 8 === 0).map(s => ({ x: s.x, z: s.z, y: s.y !== undefined ? s.y : (s.gy !== undefined ? s.gy : terrainEff(s.x, s.z)) })) }); });
    }
    return W;
  };
  K.sweep = (M, HEAD) => {
    const W = K.ways(M), cell = 80, G = new Map(), key = (i, j) => i * 65537 + j;
    let nseg = 0;
    for (const w of W) for (let i = 1; i < w.pts.length; i++) {
      const a = w.pts[i - 1], b = w.pts[i], half = (w.half || Math.max(a.half || 0, b.half || 0)) + (w.kerb || 0) + M[w.kind], e = { a, b, half, w };
      nseg++;
      for (let ci = Math.floor((Math.min(a.x, b.x) - half - 6) / cell); ci <= Math.floor((Math.max(a.x, b.x) + half + 6) / cell); ci++) for (let cj = Math.floor((Math.min(a.z, b.z) - half - 6) / cell); cj <= Math.floor((Math.max(a.z, b.z) + half + 6) / cell); cj++) {
        const k = key(ci, cj); let A = G.get(k); if (!A) G.set(k, A = []); A.push(e);
      }
    }
    const rects = rxSurfaces();
    const out = { ways: W.length, segs: nseg, records: 0, samples: 0, bad: {}, n: 0, apron: {}, where: [], kinds: {} };
    for (const w of W) out.kinds[w.kind] = (out.kinds[w.kind] || 0) + 1;
    const at = (x, y0, y1, z, r, b) => {
      out.samples++;
      const A = G.get(key(Math.floor(x / cell), Math.floor(z / cell)));
      if (A) for (const e of A) {
        const dx = e.b.x - e.a.x, dz = e.b.z - e.a.z, l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - e.a.x) * dx + (z - e.a.z) * dz) / l2));
        const d = Math.hypot(x - e.a.x - dx * t, z - e.a.z - dz * t), ry = e.w.drape ? terrainMeshY(e.a.x + dx * t, e.a.z + dz * t) : e.a.y + (e.b.y - e.a.y) * t;   // (a draped street lies on the ground between its ends)
        if (d < e.half + r && y1 > ry - 1 && y0 < ry + HEAD) return e.w.id;
      }
      for (const s of rects) if (x > s.x0 - M.field - r && x < s.x1 + M.field + r && z > s.z0 - M.field - r && z < s.z1 + M.field + r && y0 < s.y + HEAD) {
        if (/^apron/.test(s.name)) { if (!(x > s.x0 - r && x < s.x1 + r && z > s.z0 - r && z < s.z1 + r)) continue; if (b && !b.dk11Apron) { b.dk11Apron = true; out.apron[b.dusk] = (out.apron[b.dusk] || 0) + 1; } continue; }
        return s.name;
      }
      return null;
    };
    const each = b => {
      if (!b.dusk) return;
      out.records++;
      let on = null;
      if (b.cap) { const a = b.cap.a, c = b.cap.b, n = Math.max(2, Math.ceil(Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]) / 2));
        for (let i = 0; i <= n && !on; i++) { const t = i / n, y = a[1] + (c[1] - a[1]) * t; on = at(a[0] + (c[0] - a[0]) * t, y - b.cap.r, y + b.cap.r, a[2] + (c[2] - a[2]) * t, b.cap.r, b); } }
      else { const nx = Math.max(1, Math.ceil(b.hw / 1.5)), nz = Math.max(1, Math.ceil(b.hd / 1.5));
        for (let i = -nx; i <= nx && !on; i++) for (let j = -nz; j <= nz && !on; j++) on = at(b.x + b.hw * i / nx, b.y0, b.y1, b.z + b.hd * j / nz, 0, b); }
      if (on) { out.n++; const k = b.dusk + " on " + on.replace(/^st\d+:/, "").replace(/\d+$/, ""); out.bad[k] = (out.bad[k] || 0) + 1; if (out.where.length < 14) out.where.push([b.dusk, +b.x.toFixed(1), +b.z.toFixed(1), on]); }
    };
    forEachSolid(each);
    if (lkSol.pass) lkSol.pass.list.forEach(each);   // (v266) what is drawn and not solid stands off every road all the same: a post drawn in his lane is wrong, solid or not
    return out;
  };

  // ---- DK11b ----
  const fresh = () => { st.speed = 0; st.exploding = false; st.explodeTimer = 0; L.car.steer = 0; L.car.yield = 1; L.car.crashCool = 0; L.car.rejoin = null; L.car.assistOff = 0; L.stPlan.road = null; L.stPlan.turn = null; L.stTrail.pts.length = 0; L.stTrail.lastX = null; };
  const step = t => {
    const b0 = bangs(), tr0 = (L.flags.hwyTrafficHit || 0) + (L.flags.cityTrafficHit || 0);
    K.last = null;
    L.api.setStick(0, 0); L.update(1 / 60);
    if (bangs() > b0 || st.exploding) {
      // what it was against: the wall law's record this frame, the traffic, or the ground
      const what = K.last || ((L.flags.hwyTrafficHit || 0) + (L.flags.cityTrafficHit || 0) > tr0 ? "traffic" : "other");
      if (/^dusk:/.test(what)) { t.bangs++; if (t.where.length < 8) t.where.push([Math.round(st.x), Math.round(st.z), what]); } else { t.other = (t.other || 0) + 1; if (!t.otherAt) t.otherAt = [Math.round(st.x), Math.round(st.z), what]; }
      for (let i = 0; i < 900 && st.exploding; i++) { L.api.setStick(0, 0); L.update(1 / 60); }   // (whole again, the game's own way)
      return true;
    }
    return false;
  };
  K.start = () => { L.api.setVehicle("car"); L.api.spawnAt(0, 0); for (let i = 0; i < 20; i++) L.update(1 / 60); if (L.spdReset) L.spdReset(); if (L.policeStop) L.policeStop(false); K.hits.length = 0; return { len: highway.length, lanes: HW.lanes, spurs: highway.exits.map((e, i) => e.spur && !e.spur.street ? i : -1).filter(i => i >= 0), roads: streets.roads.map((r, i) => r.kind !== "grid" ? i : -1).filter(i => i >= 0) }; };
  // the motorway from arc length s0 to s1 (dir +1: s rising, on its own carriageway) in `lane` (0: by the median)
  K.motorway = (s0, s1, dir, lane) => {
    const t = { bangs: 0, where: [], m: 0, placed: 0, hits: 0 }, CH = 500, off = HW.medianW / 2 + HW.laneW * (lane + 0.5);
    const a = Math.min(s0, s1), b = Math.max(s0, s1), h0 = K.hits.length;
    for (let s = dir > 0 ? a : b; dir > 0 ? s < b : s > a; s += dir * CH) {
      const q = hwySampleAt(s);
      fresh();
      st.x = q.x - dir * q.fz * off; st.z = q.z + dir * q.fx * off; st.y = q.y; st.heading = Math.atan2(-dir * q.fx, -dir * q.fz); st.speed = L.CAR.cruise;
      L.updateScenery(st.x, st.z, true); t.placed++;
      let px = st.x, pz = st.z;
      for (let f = 0; f < 60 * 25; f++) {
        if (step(t)) { px = st.x; pz = st.z; }
        const d = Math.hypot(st.x - px, st.z - pz); if (d < 30) t.m += d; px = st.x; pz = st.z;
        const n = hwyNearest(st.x, st.z);
        if (Math.abs(n.s - s) >= CH || Math.abs(n.lateral) > highway.halfW + 30) break;
      }
    }
    t.m = Math.round(t.m); t.hits = K.hits.length - h0; t.frameErrors = L.frameErrors || 0;
    return t;
  };
  // a line of points (an exit spur), from its first to its last (dir +1) or back
  K.spur = (i, dir) => {
    const P = highway.exits[i].spur, t = { bangs: 0, where: [], m: 0, hits: 0, to: highway.exits[i].to }, h0 = K.hits.length;
    const a = dir > 0 ? P[1] : P[P.length - 2], a2 = dir > 0 ? P[2] : P[P.length - 3], e = dir > 0 ? P[P.length - 1] : P[0];
    const fx = a2.x - a.x, fz = a2.z - a.z;
    fresh();
    st.x = a.x; st.z = a.z; st.y = a.y !== undefined ? a.y : terrainEff(a.x, a.z); st.heading = Math.atan2(-fx, -fz); st.speed = 12;
    L.updateScenery(st.x, st.z, true);
    let px = st.x, pz = st.z;
    for (let f = 0; f < 60 * 45; f++) {
      if (step(t)) { px = st.x; pz = st.z; }
      const d = Math.hypot(st.x - px, st.z - pz); if (d < 30) t.m += d; px = st.x; pz = st.z;
      if (Math.hypot(st.x - e.x, st.z - e.z) < 25) { t.end = true; break; }
    }
    t.m = Math.round(t.m); t.hits = K.hits.length - h0; t.frameErrors = L.frameErrors || 0;
    return t;
  };
  // a street (a ramp, an exit, a link) from one end to the other, the planner's own way
  K.road = (id, dir) => {
    const road = streets.roads[id], t = { bangs: 0, where: [], m: 0, hits: 0, kind: road.kind, city: road.city, len: Math.round(road.len) }, h0 = K.hits.length;
    if (road.oneWay && road.oneWay !== dir) { t.skip = "one way"; return t; }
    const q = {};
    fresh();
    L.stPointAt(road, dir > 0 ? 8 : road.len - 8, dir, road.lo, q);
    st.x = q.x; st.z = q.z; st.heading = Math.atan2(-q.fx, -q.fz); st.y = L.stSurfaceAt(q.x, q.z) ?? L.terrainEff(q.x, q.z);
    L.stPlan.road = road; L.stPlan.dir = dir;
    L.updateScenery(st.x, st.z, true);
    let px = st.x, pz = st.z;
    for (let f = 0; f < 60 * 60; f++) {
      if (step(t)) { px = st.x; pz = st.z; }
      const d = Math.hypot(st.x - px, st.z - pz); if (d < 30) t.m += d; px = st.x; pz = st.z;
      if (t.m > road.len + 60) break;
    }
    t.m = Math.round(t.m); t.hits = K.hits.length - h0; t.frameErrors = L.frameErrors || 0;
    return t;
  };
  K.hitList = () => K.hits.slice(0, 12);
  return true;
}

module.exports = async function duskRoads({ newPage, check, beat, open, openV265, J, fast }) {
  if (process.env.DK11_BASE) {   // (a tool, not a check: the same drives in his game today, for the bangs that are not the dusk's)
    const b = await openV265(newPage, 1024, 768);
    await b.page.addScriptTag({ content: dk11Install.toString() });
    await b.page.evaluate(() => dk11Install());
    const S = await b.page.evaluate(() => dk11.start());
    for (const dir of [1, -1]) for (let lane = 0; lane < S.lanes; lane++) console.log("BASE motorway", dir, lane, JSON.stringify(await b.page.evaluate(([l, d, n]) => dk11.motorway(0, l, d, n), [S.len, dir, lane])));
    for (const i of S.spurs) for (const dir of [1, -1]) console.log("BASE spur", i, dir, JSON.stringify(await b.page.evaluate(([i, d]) => dk11.spur(i, d), [i, dir])));
    for (const id of S.roads) for (const dir of [1, -1]) console.log("BASE road", id, dir, JSON.stringify(await b.page.evaluate(([i, d]) => dk11.road(i, d), [id, dir])));
    await b.ctx.close();
    return;
  }
  const r = await open(newPage, 1024, 768), page = r.page;
  await page.evaluate(() => dk11Install());
  await page.evaluate(() => { const L = window.__lp; L.api.setVehicle("car"); L.api.spawnAt(0, 0); for (let i = 0; i < 90; i++) L.update(1 / 60); });
  // ---- DK11a ----
  const sw = await page.evaluate(([M, H]) => dk11.sweep(M, H), [MARGIN, HEAD]);
  console.log(`INFO  DK11a: ${sw.records} dusk records, ${sw.samples} samples, against ${sw.ways} ways (${JSON.stringify(sw.kinds)}; ${sw.segs} pieces) and the airfields' surfaces; standing on an apron: ${JSON.stringify(sw.apron)}`);
  check(`DK11a: no solid the dusk registered stands on or over anywhere he drives -- the motorway (and ${MARGIN.motorway} m beside it), its exit spurs, every street, ramp and link of every city, every race venue's lap, kerb and run-off (${MARGIN.race} m), each airfield's runway, taxiway and connectors (${MARGIN.field} m) -- up to ${HEAD} m over the surface`,
    sw.records > 1500 && sw.ways > 900 && sw.kinds.race >= 6 && sw.n === 0, J({ records: sw.records, on: sw.n, bad: sw.bad, where: sw.where }));
  beat("DK11a");
  // ---- DK11b ----
  const S = await page.evaluate(() => dk11.start());
  const tot = { runs: 0, m: 0, bangs: 0, hits: 0, other: 0, frameErrors: 0, where: [], others: [] };
  const add = (t, what) => { if (t.skip) return; tot.runs++; tot.m += t.m; tot.bangs += t.bangs; tot.hits += t.hits; tot.other += t.other || 0; if (t.otherAt) tot.others.push([what].concat(t.otherAt)); tot.frameErrors = Math.max(tot.frameErrors, t.frameErrors); if (t.bangs || t.hits) tot.where.push([what, t.where[0] || null]); };
  if (fast) {
    // the motorway through New York (its first 3.6 km from the airport's end: where the lanes' lamps, the quay's and the shore's stand), the outer lane one way and the inner the other
    add(await page.evaluate(() => dk11.motorway(0, 3600, 1, 1)), "motorway + lane 1");
    add(await page.evaluate(() => dk11.motorway(0, 3600, -1, 0)), "motorway - lane 0");
  } else {
    for (const dir of [1, -1]) for (let lane = 0; lane < S.lanes; lane++) { add(await page.evaluate(([l, d, n]) => dk11.motorway(0, l, d, n), [S.len, dir, lane]), `motorway ${dir > 0 ? "+" : "-"} lane ${lane}`); beat(`DK11b motorway ${dir} lane ${lane}`); }
    for (const i of S.spurs) for (const dir of [1, -1]) add(await page.evaluate(([i, d]) => dk11.spur(i, d), [i, dir]), `spur ${i} ${dir}`);
    beat("DK11b spurs");
    for (const id of S.roads) for (const dir of [1, -1]) add(await page.evaluate(([i, d]) => dk11.road(i, d), [id, dir]), `road ${id} ${dir}`);
    beat("DK11b ramps and links");
  }
  const hits = await page.evaluate(() => dk11.hitList());
  console.log(`INFO  DK11b: bangs that are not the dusk's on these drives (the road's own traffic and walls; his game today has them too): ${tot.other} ${JSON.stringify(tot.others.slice(0, 10))}`);
  check(`DK11b: the car, a finger held and no steer -- ${fast ? "the motorway through New York (3.6 km), one lane each way" : `the whole motorway both ways in each of its ${S.lanes} lanes, its ${S.spurs.length} exit spurs both ways, and the cities' ${S.roads.length} ramps, exits and links both ways`} (${tot.runs} drives, ${tot.m} m): not one touch (bang or shove) against anything the dusk added`,
    tot.runs >= 2 && tot.m > (fast ? 6000 : 40000) && tot.hits === 0 && tot.bangs === 0 && tot.frameErrors === 0, J({ tot, hits }));
  beat("DK11b");
  await r.ctx.close();
};
module.exports.pageFns = [dk11Install];
