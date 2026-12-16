"use strict";
// WORKING RULES -- THE DUSK'S SOLIDS (v263; LIVE since v266, with the look: `?look=old` / `?look=v265` turn it off.
// v266: the THIN kinds -- cables, hangers, masts, posts, arms, fire escapes -- are drawn and NOT solid, TUNE.dusk.solid.pass)
//
// The parent, 2026-12-15: "Everything he can see is solid or out of reach (bridge cables and piers, lamp posts,
// boats), registered the normal way." and "Nothing he can see and pass through."
//
// lookdusk.js draws New York at dusk; until this file every shape it added was air. Now each one is ONE OF THREE:
//   solid     registered in THE ONE REGISTRY (solids.js: addSolidBox, solidCapsule, solidBox3 -- nothing else), so every
//             vehicle that asks solids meets it under the one wall law (collision.js): over its crawl a bang and a free
//             reassembly where it happened, at or under it a shove;
//   removed   not drawn any more (the approach lights' piles, the fire escapes' drop ladders): the light stays;
//   out of reach / small: listed with its reason in scripts/dusk_checks.js (DK3's sweep), which walks every triangle
//             the dusk added and fails on one that is neither covered by a solid nor listed.
// WITHOUT THE PARAM NOTHING HERE RUNS and nothing is registered: every function below is called from lookdusk.js's
// builders or behind `LOOK.isNew`.
//
// - WHERE THEY GO. Each record is registered through solids.js's own calls into a REGION of its own tile
//   (TUNE.dusk.solid.tile m square, solidRegionOpen): a question asked at a point skips every tile it is not near, so
//   two thousand lamp posts cost a frame only the posts of the tile he is in. The two boats move, so they are in the
//   plain list (a region's box is measured once).
// - `b.dusk` says what it is (the check's index); `b.thin` marks a rod (a post, a mast, a cable, a hanger).
// - A THIN THING IS WARNED OF ITS OWN WAY (lookDuskThinAhead, asked by flight.js's crash alarm). The alarm samples his
//   path every 0.4 s -- 24 m at cruise -- against each solid's box grown by 3 m: a wall cannot slip between two
//   samples, a 24 cm post can. So his whole path for the alarm's time is swept against the rods near it (a grid of
//   TUNE.dusk.solid.cell m): never a bang with no warning.
// - No mesh on a record (a merged mesh is every post of the city: a bang beside one must not hide them all,
//   collision.js shatterAround). The roofs' furniture stands and falls with its building: its records carry a stand-in
//   that answers `visible` from city.js's `hidden`, as the building's own record does.
// - THE BOATS are oriented boxes posed from the water clock in the SIM (lookDuskSim, from flight.js's update), not at
//   draw time: a check that draws nothing meets them where they are. Precedent: harbor.js hbFerryPose.
// - The street lamp posts keep `pad` (TUNE.dusk.solid.postPad, as a parked car's record does): his car's body is 1.9 m
//   wide, not the 6 m ball the registry asks with; a post 1.4 m outside the kerb is met by a car that has left the
//   carriageway, never by one driving its lane (DK3 drives the loop with a held finger).

const lkSol = LOOK.isNew ? { tiles: new Map(), thin: new Map(), nThin: 0, n: {}, stamp: 0, boats: [], removed: {} } : null;

function lkSolTile(x, z) {
  const T = TUNE.dusk.solid.tile, k = Math.floor(x / T) + "," + Math.floor(z / T);
  let R = lkSol.tiles.get(k);
  if (!R) { const prev = solidInto; R = solidRegionOpen("dusk:" + k); solidInto = prev; lkSol.tiles.set(k, R); }
  return R;
}
// one record, registered by `fn` the normal way (solids.js), into the tile it stands in
// (v266, the parent, 2026-12-15: "thin decorations (bridge cables, lamp posts, flood masts) may stay pass-through for
// now. A bang on a lamp post is worse than none.") The kinds in TUNE.dusk.solid.pass are DRAWN AND NOT SOLID: their
// record is made the same way and kept in a list of its own that the registry never sees (lkSol.pass: what a check
// reads, and the way back -- take a kind out of `pass` and it is solid again, alarm and put-back and all).
function lkSolIn(x, z, what, fn, thin) {
  if (TUNE.dusk.solid.pass.indexOf(what) >= 0) {
    const P = lkSol.pass || (lkSol.pass = { name: "dusk:pass", list: [], n: {}, x0: Infinity, z0: Infinity, x1: -Infinity, z1: -Infinity }), prev = solidInto;
    let b;
    solidInto = P;
    try { b = fn(); } finally { solidInto = prev; }
    b.dusk = what; b.pass = true; P.n[what] = (P.n[what] || 0) + 1;
    return b;
  }
  const R = lkSolTile(x, z), prev = solidInto;
  let b;
  solidInto = R;
  try { b = fn(); } finally { solidInto = prev; }
  b.dusk = what;
  lkSol.n[what] = (lkSol.n[what] || 0) + 1;
  R.x0 = Math.min(R.x0, b.x - b.hw); R.x1 = Math.max(R.x1, b.x + b.hw);
  R.z0 = Math.min(R.z0, b.z - b.hd); R.z1 = Math.max(R.z1, b.z + b.hd);
  if (thin) {
    b.thin = true; lkSol.nThin++;
    const c = TUNE.dusk.solid.cell;
    for (let ix = Math.floor((b.x - b.hw) / c); ix <= Math.floor((b.x + b.hw) / c); ix++) for (let iz = Math.floor((b.z - b.hd) / c); iz <= Math.floor((b.z + b.hd) / c); iz++) {
      const k = ix * 65537 + iz; let L = lkSol.thin.get(k); if (!L) lkSol.thin.set(k, L = []); L.push(b);
    }
  }
  return b;
}
// a box standing square to the world: centre x z, from y0 to y1, half width (x) and half depth (z)
function lkSolBox(what, x, y0, z, hw, hd, y1, kind, blocks, mesh) {
  return lkSolIn(x, z, what, () => addSolidBox(x, y0, z, hw, hd, y1, mesh || null, kind, blocks));
}
// a rod: a capsule from a to b
function lkSolRod(what, ax, ay, az, bx, by, bz, r, kind, pad) {
  const b = lkSolIn((ax + bx) / 2, (az + bz) / 2, what, () => solidCapsule([ax, ay, az], [bx, by, bz], r, kind), true);
  if (pad) b.pad = pad;
  return b;
}
// a lamp post standing at (x, z) from y to y + h: the rod, and what it carries at its top if that is more than a knob
function lkSolPost(what, x, y, z, h, pad) {
  const K = TUNE.dusk.solid;
  return lkSolRod(what, x, y - 0.5, z, x, y + h, z, K.postR, "pillar", pad);
}

// (v266) WHERE HE DRIVES IS HIS. "A held finger never bangs on a road": v265 stood the lanes' lamps on a grid that
// asked the registry for solids and never asked for a ROAD (a carriageway is not a solid), and ten posts stood in the
// motorway. Everything the dusk stands on the ground asks lookDuskOnRoad first. The ways are the built world's own:
// streets.js's rxRoutes() (the motorway, every exit spur, every street, ramp and link: a new road claims itself there)
// and rxSurfaces() (each airfield's runway, taxiway and connectors; the apron is where the flood masts stand), and
// every race venue's lap and shortcuts with the kerb and the run-off. Indexed once, on the first question (after the
// streets and the venues are laid: lookDuskBuild waits for both), dropped when the builders are done (lkRoadsDone).
const lkRoads = LOOK.isNew ? { G: null, rects: null } : null;
function lkRoadsBuild() {
  const K = TUNE.dusk.clear, c = K.cell, G = lkRoads.G = new Map();
  const seg = (a, b, half, what) => {
    const e = [a.x, a.z, b.x, b.z, half, what];
    for (let i = Math.floor((Math.min(a.x, b.x) - half) / c); i <= Math.floor((Math.max(a.x, b.x) + half) / c); i++) for (let j = Math.floor((Math.min(a.z, b.z) - half) / c); j <= Math.floor((Math.max(a.z, b.z) + half) / c); j++) {
      const k = i * 65537 + j; let A = G.get(k); if (!A) G.set(k, A = []); A.push(e);
    }
  };
  if (typeof rxRoutes === "function") for (const rt of rxRoutes()) {
    const half = rt.halfW + (rt.kind === "grid" ? K.street : K.road);
    for (let i = 1; i < rt.pts.length; i++) seg(rt.pts[i - 1], rt.pts[i], half, rt.kind);
  }
  if (typeof race !== "undefined" && race.venues) for (const id in race.venues) {
    const T = race.venues[id].track, S = T.S, n = S.length, st = 8;
    for (let i = 0; i < n; i += st) { const a = S[i], b = S[(i + st) % n]; seg(a, b, Math.max(a.hw, b.hw) + RC.kerbW + K.track, "race"); }
    for (const sc of T.sc || []) if (sc.S) for (let i = st; i < sc.S.length; i += st) seg(sc.S[i - st], sc.S[i], sc.half + RC.kerbW + K.track, "race");
  }
  lkRoads.rects = typeof rxSurfaces === "function" ? rxSurfaces().filter(s => !/^apron/.test(s.name)) : [];
}
// is (x, z) on a way he drives, or within its margin (and `r` m more)? What it is on, or null.
function lookDuskOnRoad(x, z, r) {
  if (!lkRoads.G) lkRoadsBuild();
  const K = TUNE.dusk.clear, A = lkRoads.G.get(Math.floor(x / K.cell) * 65537 + Math.floor(z / K.cell)), R = r || 0;
  if (A) for (const e of A) {
    const dx = e[2] - e[0], dz = e[3] - e[1], t = clamp(((x - e[0]) * dx + (z - e[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1);
    if (Math.hypot(x - e[0] - dx * t, z - e[1] - dz * t) < e[4] + R) return e[5];
  }
  const f = K.field + R;
  for (const s of lkRoads.rects) if (x > s.x0 - f && x < s.x1 + f && z > s.z0 - f && z < s.z1 + f) return s.name;
  return null;
}
function lkRoadsDone() { lkRoads.G = null; lkRoads.rects = null; }

// the square of the least distance between segment p (p0 -> p1) and segment q (a -> b)
function lkSolSegDist2(p0x, p0y, p0z, p1x, p1y, p1z, a, b) {
  const d1x = p1x - p0x, d1y = p1y - p0y, d1z = p1z - p0z, d2x = b[0] - a[0], d2y = b[1] - a[1], d2z = b[2] - a[2];
  const rx = p0x - a[0], ry = p0y - a[1], rz = p0z - a[2];
  const A = d1x * d1x + d1y * d1y + d1z * d1z, E = d2x * d2x + d2y * d2y + d2z * d2z, F = d2x * rx + d2y * ry + d2z * rz;
  let s, t;
  if (A <= 1e-9 && E <= 1e-9) { s = 0; t = 0; }
  else if (A <= 1e-9) { s = 0; t = clamp(F / E, 0, 1); }
  else {
    const C = d1x * rx + d1y * ry + d1z * rz;
    if (E <= 1e-9) { t = 0; s = clamp(-C / A, 0, 1); }
    else {
      const B = d1x * d2x + d1y * d2y + d1z * d2z, den = A * E - B * B;
      s = den > 1e-9 ? clamp((B * F - C * E) / den, 0, 1) : 0;
      t = (B * s + F) / E;
      if (t < 0) { t = 0; s = clamp(-C / A, 0, 1); } else if (t > 1) { t = 1; s = clamp((B - C) / A, 0, 1); }
    }
  }
  const x = rx + d1x * s - d2x * t, y = ry + d1y * s - d2y * t, z = rz + d1z * s - d2z * t;
  return x * x + y * y + z * z;
}
// THE ALARM'S QUESTION OF THE RODS (flight.js updateCrashWarning, airborne only): will he, flying on as he is for the
// alarm's time, come within his own radius (and `warnPad`) of a post, a mast, a cable or a hanger?
function lookDuskThinAhead() {
  const G = lkSol;
  if (!G || !G.nThin) return false;
  const K = TUNE.dusk.solid;
  let vx, vy, vz;
  if (vehKind() === "heli" && typeof heli !== "undefined") { vx = heli.vx; vy = 0; vz = heli.vz; }
  else { vx = forward.x * state.speed; vy = forward.y * state.speed + (state.airVy || 0); vz = forward.z * state.speed; }
  const sp = Math.hypot(vx, vy, vz);
  if (sp <= Math.max(vehCrawl(), 0.5)) return false;
  const T = TUNE.crashWarnTime, r = vehSolidR(), cls = vehSolidClass(), c = K.cell, n = Math.max(1, Math.ceil(sp * T / (c * 0.5)));
  const x0 = state.x, y0 = state.y, z0 = state.z, x1 = x0 + vx * T, y1 = y0 + vy * T, z1 = z0 + vz * T, stamp = ++G.stamp;
  for (let i = 0; i <= n; i++) {
    const cx = Math.floor((x0 + (x1 - x0) * i / n) / c), cz = Math.floor((z0 + (z1 - z0) * i / n) / c);
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      const L = G.thin.get((cx + dx) * 65537 + cz + dz);
      if (!L) continue;
      for (const b of L) {
        if (b.lkStamp === stamp) continue;
        b.lkStamp = stamp;
        if (!solidBlocks(b, cls) || isSolidHidden(b)) continue;
        const rr = Math.max(0.3, r + (b.pad || 0)) + b.cap.r + K.warnPad;
        if (lkSolSegDist2(x0, y0, z0, x1, y1, z1, b.cap.a, b.cap.b) < rr * rr) return true;
      }
    }
  }
  return false;
}

// ---- the roofs' furniture: a building's own frame (its quarter turn), and a stand-in that falls with it ----
function lkSolRoofProxy(c, i) {
  return { isLookDuskProxy: true, userData: { noShatter: true }, parent: null, get visible() { return !c.hidden[i]; }, set visible(v) {} };
}
// a box given in building `b`'s own frame ([type, x, z, quarter turns]; y from the building's base y0)
function lkSolRoofBox(what, b, base, cx, y0, cz, hw, hd, y1, proxy, blocks) {
  const q = b[3] * Math.PI / 2, cs = Math.cos(q), sn = Math.sin(q), odd = Math.abs(Math.round(b[3])) % 2 === 1;
  return lkSolBox(what, b[1] + cx * cs + cz * sn, base + y0, b[2] - cx * sn + cz * cs, odd ? hd : hw, odd ? hw : hd, base + y1, "building", blocks, proxy);
}

// ---- the two boats ----
// where boat `d` (TUNE.dusk.boats.list) is at water-clock t: its place, its heading and the way it points
function lookDuskBoatAt(d, bi, t, out) {
  const a = d.phase + t * d.v / ((d.r[0] + d.r[1]) * 0.5);
  const x = d.c[0] + Math.cos(a) * d.r[0], z = d.c[1] + Math.sin(a) * d.r[1];
  let fx = -Math.sin(a) * d.r[0], fz = Math.cos(a) * d.r[1];
  const fl = Math.hypot(fx, fz) || 1; fx /= fl; fz /= fl;
  out.x = x; out.z = z; out.fx = fx; out.fz = fz; out.h = Math.atan2(-fx, -fz);
  out.y = seaLevelAt(x, z) + Math.sin(t * 0.9 + bi) * TUNE.dusk.boats.bob;
  return out;
}
// each boat's boxes (TUNE.dusk.solid.ferry / .tug: [from y, to y, half beam, from z, to z] in the boat's own metres)
function lkSolBoats(boats) {
  const K = TUNE.dusk.solid;
  for (const b of boats) {
    const sc = b.d.scale || 1, what = b.d.kind === 0 ? "ferry" : "tug";
    b.mesh.userData.noShatter = true;
    b.solids = (b.d.kind === 0 ? K.ferry : K.tug).map(([y0, y1, hw, z0, z1]) => {
      const s = solidBox3(0, -1e4, 0, [1, 0, 0], [0, 1, 0], [0, 0, 1], hw * sc, (y1 - y0) / 2 * sc, (z1 - z0) / 2 * sc, "ship");
      s.dusk = what; s.lk = [(y0 + y1) / 2 * sc, (z0 + z1) / 2 * sc];
      lkSol.n[what] = (lkSol.n[what] || 0) + 1;
      return s;
    });
    lkSol.boats.push(b);
  }
  lkSolBoatsPose();
}
const lkSolPose = LOOK.isNew ? { x: 0, y: 0, z: 0, h: 0, fx: 0, fz: 0 } : null;
function lkSolBoatsPose() {
  const t = typeof waterClock !== "undefined" ? waterClock : 0, P = lkSolPose;
  for (const b of lkSol.boats) {
    lookDuskBoatAt(b.d, b.bi, t, P);
    const ch = Math.cos(P.h), sh = Math.sin(P.h);
    for (const s of b.solids) {
      const o = s.o3;
      o.c[0] = P.x + s.lk[1] * sh; o.c[1] = P.y + s.lk[0]; o.c[2] = P.z + s.lk[1] * ch;
      o.u[0] = ch; o.u[2] = -sh; o.w[0] = sh; o.w[2] = ch;
      solidBound3(s);
    }
  }
}
// (from flight.js's update, every simulated frame under the param) the look is built in the sim, so its solids are
// there for a frame that is never drawn, and the boats' boxes are where the boats are
function lookDuskSim(dt) {
  if (!lkSol) return;
  lookDuskMoved(dt);   // (v266) where he is, followed every simulated frame: what a jump is (lookdusk.js lookDuskCut)
  lookDuskBuild();
  if (lkSol.boats.length) lkSolBoatsPose();
}
// (from collision.js, the plane's bang under the param) WHERE HE IS PUT BACK is clear of everything: the shared place
// (30 m out, 60 m up) can be among a bridge's cables now that they are solid, and a second bang there would be one
// with no warning. Up by `safeStep` until nothing that blocks aircraft is within `safeR`, at most `safeMax`.
// (v265) AND THE WAY ON IS CLEAR. Every put-back of an aircraft asks (flight.js, where he is made whole: the ground's
// bang, the water's, a wall's, a landmark's, the traffic's -- whoever wrote safePos), with the heading he will fly:
// level along it for `safeT` s at his cruise nothing that blocks aircraft comes within `safePathR` of his line (sampled
// every `safeGap` m: a 24 cm hanger cannot slip between two balls of that radius). Beside the bridge the shared place
// faced the hangers and the cable, a second bang inside a second. Still where it happened: only ever higher.
// (v266) ONLY THE DUSK'S OWN SOLIDS ARE ASKED. v265 asked every solid everywhere: a plane made whole beside any
// building of any city was lifted, up to 240 m above where today's game puts it. Now: out of reach of every dusk solid
// (none within `safeR`, none on the way on) the place is not touched -- exactly today's, to the metre. Beside one it
// goes up `safeStep` at a time and stops at the first height that is clear of them, where his own body (`safeBody`)
// and the way on are clear of everything: only as far as needed.
function lkSolDuskAt(x, y, z, r) {
  let hit = false;
  forEachSolid(b => { if (!hit && b.dusk && solidBlocks(b, SOLID.AIR) && !isSolidHidden(b) && solidTest(b, x, y, z, r)) hit = true; }, x, z, r + 2);
  return hit;
}
function lookDuskSafe(p, heading, rec) {
  if (!lkSol) return;
  // (v266) a bang AGAINST one of the dusk's own is the dusk's to make good: until he is put back, the way on is owed
  // clear of everything (a street lamp's post stands among towers: today's put-back there faces one of them)
  if (rec && rec.dusk) lkSol.owed = true;
  const owed = !!lkSol.owed; if (heading !== undefined) lkSol.owed = false;
  const K = TUNE.dusk.solid;
  const blocked = () => {
    if (lkSolDuskAt(p.x, p.y, p.z, K.safeR)) return true;
    if (heading === undefined) return false;
    const fx = -Math.sin(heading), fz = -Math.cos(heading), far = K.safeT * (state.vp.cruiseSpeed || TUNE.cruiseSpeed);
    for (let s = K.safeGap; s <= far; s += K.safeGap) if (lkSolDuskAt(p.x + fx * s, p.y, p.z + fz * s, K.safePathR)) return true;
    return false;
  };
  if (!blocked() && !owed) return;
  // beside the dusk's: the lifted place is clear of them, his body is clear of everything, and so is the way on (a
  // bridge's own tower stands beside its cables: lifted over the hangers he must not be faced at the portal)
  const wayOn = () => {
    if (solidQuery(p.x, p.y, p.z, K.safeBody, SOLID.AIR)) return true;
    if (heading === undefined) return false;
    const fx = -Math.sin(heading), fz = -Math.cos(heading), far = K.safeT * (state.vp.cruiseSpeed || TUNE.cruiseSpeed);
    for (let s = K.safeGap; s <= far; s += K.safeGap) if (solidQuery(p.x + fx * s, p.y, p.z + fz * s, K.safePathR, SOLID.AIR)) return true;
    return false;
  };
  for (let up = 0; up < K.safeMax && (blocked() || wayOn()); up += K.safeStep) p.y += K.safeStep;
}
