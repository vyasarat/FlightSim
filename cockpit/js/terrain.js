"use strict";
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;

function wrapPi(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function smoothstep(a, b, x) {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

function hash2(ix, iz) {
  let n = Math.imul(ix | 0, 374761393) + Math.imul(iz | 0, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  n = (n ^ (n >>> 16)) >>> 0;
  return n / 4294967295;
}

function hashSalt(ix, iz, salt) {
  return hash2(ix + salt * 7919, iz - salt * 104729);
}

let seed = 987654321;
function rnd() {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
}

function valueNoise(x, z) {
  const ix = Math.floor(x), iz = Math.floor(z);
  const fx = x - ix, fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz), b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1), d = hash2(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

function rawHeight(x, z) {
  return valueNoise(x / TUNE.hillWavelength, z / TUNE.hillWavelength) * TUNE.hillAmplitude
       + valueNoise(x / TUNE.midWavelength + 37.2, z / TUNE.midWavelength + 91.7) * TUNE.midAmplitude
       + valueNoise(x / TUNE.microWavelength + 512.1, z / TUNE.microWavelength + 77.3) * TUNE.microAmplitude
       - TUNE.hillAmplitude * 0.5;
}

const ROUTE_HALF = () => TUNE.routeLength / 2;
const ROUTE_SCALE = () => TUNE.routeLength / 12000;
const pFromNY = z => clamp((ROUTE_HALF() - z) / TUNE.routeLength, -0.3, 1.3);

function mountainGauss(z) {
  const zc = -1500 * ROUTE_SCALE();
  const w = 430 * ROUTE_SCALE();
  const d = (z - zc) / w;
  return Math.exp(-d * d);
}

function canyonT(z) {
  const zc = -3800 * ROUTE_SCALE();
  const half = 150 * ROUTE_SCALE();
  return clamp(1 - Math.abs(z - zc) / half, 0, 1);
}

function lakeShape(x, z) {
  const cx = -350 * ROUTE_SCALE(), cz = 1800 * ROUTE_SCALE();
  const rx = 640 * ROUTE_SCALE(), rz = 420 * ROUTE_SCALE();
  const nx = (x - cx) / rx, nz = (z - cz) / rz;
  return (nx * nx + nz * nz < 1) ? smoothstep(0.3, 1, nx * nx + nz * nz) : 0;
}

function coastDrop(z) {
  const edge = ROUTE_HALF() + 500 * ROUTE_SCALE();
  const over = Math.max(z - edge, -(z + edge));
  return over <= 0 ? 0 : smoothstep(0, 700 * ROUTE_SCALE(), over) * 16;
}

function desertMask(z) {
  const p = pFromNY(z);
  return smoothstep(0.70, 0.76, p) * (1 - smoothstep(0.84, 0.90, p));
}

function farmMask(z) {
  const p = pFromNY(z);
  return smoothstep(0.24, 0.30, p) * (1 - smoothstep(0.42, 0.48, p));
}

function plainsMask(z) {
  const p = pFromNY(z);
  return smoothstep(0.30, 0.38, p) * (1 - smoothstep(0.50, 0.56, p));
}

// ---------------------------------------------------------------------------
// The Californian harbour: a bay behind a barrier spit.
//
// One smooth mask per region, applied IN ORDER, because the order is the whole
// design: dredge the water, lay the spit across the coast on top of it, then cut
// the mouth back through the spit. Doing the mouth in the same pass as the basin
// (which is where this started) let the two feathers overlap along the whole
// length of the spit and washed it away -- the bay drained straight out to sea
// and the drawbridge stood over open water with nothing to hold back.
//
// `feather` is metres of beach outside the rectangle, so nothing here has an
// edge: the terrain mesh samples every 13 m and a hard step reads as a cliff.
function hbRect(x, z, r) {
  const f = r.feather;
  const dx = Math.max(r.x[0] - x, x - r.x[1]);
  const dz = Math.max(r.z[0] - z, z - r.z[1]);
  const d = Math.max(dx, dz);
  if (d <= 0) return 1;
  if (d >= f) return 0;
  return 1 - smoothstep(0, f, d);
}
function harborHeight(x, z, h) {
  const HB = TUNE.harbor;
  // cheap reject: everything below is inside this box
  if (x < 300 || x > 2400 || z < -7600 || z > -5400) return h;   // the rim reaches -5480
  const deep = TUNE.waterLevel - HB.depth;
  const wBasin = Math.max(hbRect(x, z, HB.basin), hbRect(x, z, HB.outer));
  if (wBasin > 0) h = lerp(h, deep, wBasin);
  const wSpit = hbRect(x, z, HB.spit);
  if (wSpit > 0) h = lerp(h, HB.spit.y, wSpit);
  const wMouth = Math.max(hbRect(x, z, HB.mouth), hbRect(x, z, HB.channel));
  if (wMouth > 0) h = lerp(h, deep, wMouth);

  // ---- and then the lock, in the same order and for the same reason: raise the
  // headland the dock is cut into, THEN cut the dock and the chamber back
  // through it. The dock's water stands six metres above the harbour's, so the
  // ground beside it has to stand higher than that or the dock reads as a puddle
  // sitting on top of a field.
  //
  // The two floors are cut to DIFFERENT depths, and that is the whole trick.
  // The dock's floor is left ABOVE the global sea, so the world's own water
  // plane never appears in it -- the only thing that fills the dock is the
  // dock's own raised surface, and if the lock never ran it would simply be a
  // dry basin. The chamber's floor goes BELOW the global sea, because the
  // chamber has to hold water at both heights. The south approach is ordinary
  // harbour water; the north approach belongs to the dock.
  const LK = TUNE.lock;
  const wRim = hbRect(x, z, LK.rim);
  if (wRim > 0) h = lerp(h, LK.rim.y, wRim);
  const dockFloor = TUNE.waterLevel + LK.lift - LK.dockDepth;
  const chamberFloor = TUNE.waterLevel - LK.chamberDepth;
  const wDock = Math.max(hbRect(x, z, LK.dock), hbRect(x, z, LK.approachN));
  if (wDock > 0) h = lerp(h, dockFloor, wDock);
  const wChamber = Math.max(hbRect(x, z, LK.chamber), hbRect(x, z, LK.approachS));
  if (wChamber > 0) h = lerp(h, chamberFloor, wChamber);
  return h;
}

// ---------------------------------------------------------------------------
// v147: THE VALLEY. A winding snow valley cut west through the mountain range,
// ending in a bowl between needles of rock (TUNE.valley; valley.js furnishes it,
// dadmode.js flies a mission down it). Part of the ground for everyone, so it is
// shaped HERE, inside shapedTerrain, and every reader of the ground agrees.
//
// Two passes, in order, for the same reason as the harbour's: RAISE the massif out
// of the range, THEN cut the valley and the bowl back down through it. The cut
// reaches a little further east than the massif so the mouth is a notch through
// the old spine rather than a wall across it. All of it lies west of x = -1650:
// the motorway crosses the range at x = 240 and the railway at 460.
function vlCenterZ(x) {
  const V = TUNE.valley;
  let z = V.zc;
  for (const w of V.wind) z += w[0] * Math.sin(2 * Math.PI * (V.x0 - x) / w[1] + w[2]);
  return z;
}
// dz/dx of the centreline: the valley's bearing at x
function vlCenterSlope(x) {
  const V = TUNE.valley;
  let s = 0;
  for (const w of V.wind) s -= w[0] * (2 * Math.PI / w[1]) * Math.cos(2 * Math.PI * (V.x0 - x) / w[1] + w[2]);
  return s;
}
function vlFloorY(x) {
  const V = TUNE.valley;
  return lerp(V.floorY[0], V.floorY[1], clamp((V.x0 - x) / (V.x0 - V.xb), 0, 1));
}
let vlBowlAt = null;   // the bowl never moves: worked out once
function vlBowlCentre() { if (!vlBowlAt) vlBowlAt = { x: TUNE.valley.xb, z: vlCenterZ(TUNE.valley.xb) }; return vlBowlAt; }
// The massif's own weight: up out of the range east of x0, down again past the bowl,
// and fading out north and south of the spine.
function vlMassifW(x, z) {
  const V = TUNE.valley;
  const wE = smoothstep(V.x0 + 200, V.x0 - V.rampX + 200, x);
  const xw = V.xb - V.westPad;
  const wW = 1 - smoothstep(xw, xw - V.rampX, x);
  const wZ = 1 - smoothstep(V.halfZ * 0.9, V.halfZ * 1.05, Math.abs(z - V.zc));
  return wE * wW * wZ;
}
// 0 on the valley's floor (and the bowl's), 1 past the top of its walls
function vlCutProfile(x, z) {
  const V = TUNE.valley;
  let c = 1;
  if (x > V.xb) {
    const d = (z - vlCenterZ(x)) / Math.sqrt(1 + Math.pow(vlCenterSlope(x), 2));
    const wob = V.wallWobble * (valueNoise(x / 230 + 5.3, z / 230 + 9.1) * 2 - 1);
    const half = V.floorHalf + V.floorVary * (valueNoise(x / 640 + 2.2, 17.5) * 2 - 1);
    c = smoothstep(half, half + V.wallRun, Math.abs(d) + wob);
  }
  const b = vlBowlCentre();
  const r = Math.hypot(x - b.x, z - b.z);
  return Math.min(c, smoothstep(V.bowlR, V.bowlRim, r));
}
// Ridged noise: sharp crests and peaks along the tops of the walls
function vlJag(x, z) {
  const n = valueNoise(x / 240 + 11.7, z / 240 + 3.3);
  const r = 1 - Math.abs(2 * n - 1);
  return r * r * 0.85 + valueNoise(x / 95 + 41.1, z / 95 + 7.7) * 0.15;
}
// The needles: rock spires standing round the bowl's rim, with a gap to the east
// where the valley comes in.
function vlNeedles(x, z) {
  const V = TUNE.valley, b = vlBowlCentre();
  let h = 0;
  if (Math.abs(x - b.x) > V.bowlRim + 400 || Math.abs(z - b.z) > V.bowlRim + 400) return 0;   // nowhere near the bowl
  for (let i = 0; i < V.needles; i++) {
    const a = Math.PI * 0.32 + (Math.PI * 2 - Math.PI * 0.64) * (i + 0.5) / V.needles + (hash2(i, 77) - 0.5) * 0.18;
    const rr = V.bowlRim + 30 + hash2(i, 78) * 120;
    const nx = b.x - Math.cos(a) * rr, nz = b.z + Math.sin(a) * rr;   // a = 0 is due east, the way in
    const d = Math.hypot(x - nx, z - nz) / (V.needleR * (0.7 + hash2(i, 79) * 0.6));
    if (d < 1) h = Math.max(h, V.needleH * (0.65 + hash2(i, 80) * 0.6) * Math.pow(1 - d, 1.25));
  }
  return h;
}
function vlInBox(x, z) {
  const V = TUNE.valley;
  return x < -1650 && x > V.xb - V.westPad - V.rampX - 50 && Math.abs(z - V.zc) < V.halfZ * 1.1;
}
function vlShape(x, z, h) {
  if (!vlInBox(x, z)) return h;
  const V = TUNE.valley;
  const F = vlFloorY(x);
  // 1. raise the massif: a crest `ridge` over the floor, jagged, falling away north and south
  const wM = vlMassifW(x, z);
  if (wM > 0) {
    const crestFall = 1 - smoothstep(V.halfZ * 0.45, V.halfZ * 0.95, Math.abs(z - V.zc));
    const top = F + (V.ridge + V.jag * vlJag(x, z)) * crestFall + vlNeedles(x, z) * wM;
    h = lerp(h, Math.max(h, top), wM);
  }
  // 2. cut the valley and the bowl back down to the floor
  const wC = smoothstep(V.x0 + 900, V.x0 + 300, x);
  if (wC > 0) {
    const c = vlCutProfile(x, z);
    const floor = F + valueNoise(x / 90 + 3.1, z / 90 + 8.4) * 4;
    if (h > floor) h = lerp(h, floor + (h - floor) * c, wC);
  }
  return h;
}
// How much of this point is the valley's: snow and rock, not grass (scene.js, art.js).
function vlWeight(x, z) {
  if (!vlInBox(x, z)) return 0;
  const V = TUNE.valley;
  const wC = smoothstep(V.x0 + 900, V.x0 + 300, x) * (1 - vlCutProfile(x, z));
  return Math.max(vlMassifW(x, z), wC);
}

function shapedTerrain(x, z) {
  let h = rawHeight(x, z);
  h *= 1 - desertMask(z) * 0.62;
  if (mountainGauss(z) > 0.01) {
    h += mountainGauss(z) * (48 + valueNoise(x / 460 + 91, z / 260) * 78) * TUNE.continentCompression;
  }
  const ct = canyonT(z);
  if (ct > 0) {
    h -= ct * ct * 72 * TUNE.continentCompression;
    h += valueNoise(x / 90 + 7, z / 55) * ct * 6;
  }
  const lk = lakeShape(x, z);
  if (lk > 0) h -= lk * 26;
  h -= coastDrop(z);
  h = vlShape(x, z, h);   // v147: the valley, far west of everything (see above)
  const harborZ = ROUTE_HALF() - 1420 * ROUTE_SCALE();  // under the NY bridges, clear of the airport
  if (Math.abs(x) < 2400 && Math.abs(z - harborZ) < 320) {
    const hd = Math.max(0, 1 - Math.abs(Math.abs(z - harborZ) - 60) / 130);
    h -= hd * 9;
  }
  h = rcLakeBed(x, z, h);  // v174: the snow race track's frozen lake (see below)
  h = rcRailBed(x, z, h);  // v189: the dunes' freight line
  h = ldShape(x, z, h);    // v197: the crossing, Britain and the Thames (see below)
  return harborHeight(x, z, h);
}

// ---------------------------------------------------------------------------
// v197: BRITAIN, ACROSS THE SEA (TUNE.london; london.js furnishes it).
//
// Part of the ground for everyone, so it is shaped HERE and every reader agrees -- water is
// still `terrainEff < seaLevelAt`, and the Thames is water only because the ground under it
// is cut below the sea. In order, like the harbour: deepen the crossing (past NY's own sea,
// so none of the world's hills stands out of it), stand the islands out of it, lay the land
// with its white cliff at the coast and the downs falling to London's level, then cut the
// river back down through all of it -- cliff and city alike. Everything here is +z of
// NY's coast: z < seaFrom returns at the first test, so New York and California never change.
function ldCoastZ(x) {
  const C = TUNE.london.coast;
  let z = C.z;
  for (const w of C.wobble) z += w[0] * Math.sin(2 * Math.PI * x / w[1] + w[2]);
  return z;
}
// The Thames: how far (x, z) is from its centreline, and its half-width there
const ldRiverOut = { d: 0, hw: 0 };
function ldRiverAt(x, z) {
  const P = TUNE.london.thames.pts;
  let best = Infinity, hw = 0;
  for (let i = 1; i < P.length; i++) {
    const a = P[i - 1], b = P[i], ex = b[0] - a[0], ez = b[1] - a[1];
    const t = clamp(((x - a[0]) * ex + (z - a[1]) * ez) / (ex * ex + ez * ez), 0, 1);
    const dx = x - a[0] - ex * t, dz = z - a[1] - ez * t, d = dx * dx + dz * dz;
    if (d < best) { best = d; hw = a[2] + (b[2] - a[2]) * t; }
  }
  ldRiverOut.d = Math.sqrt(best); ldRiverOut.hw = hw;
  return ldRiverOut;
}
// 1 inside London's flat ground, easing to 0 by its feather
function ldCityW(x, z) {
  const B = TUNE.london.cityBox;
  const d = Math.max(B.x0 - x, x - B.x1, B.z0 - z, z - B.z1);
  return d <= 0 ? 1 : 1 - smoothstep(0, B.feather, d);
}
// (v197) the ground's colour across the sea, for scene.js: the cliff's face is chalk (1), and
// Britain's land is green, not the tan the height ramp gives its downs (`green`, 0..1)
const ldTint = { chalk: 0, green: 0 };
function ldGroundTint(x, z, hy) {
  ldTint.chalk = 0; ldTint.green = 0;
  const C = TUNE.london.coast;
  if (z < C.z - C.reach) return ldTint;
  const d = z - ldCoastZ(x);
  ldTint.green = smoothstep(-10, 60, d);
  if (d > -C.foot && d < C.cliffRun + 14 && hy > TUNE.waterLevel + 1.8) {
    ldTint.chalk = 1 - smoothstep(C.cliffRun, C.cliffRun + 14, d);
  }
  return ldTint;
}
function ldShape(x, z, h) {
  const LD = TUNE.london;
  if (z < LD.seaFrom) return h;
  h -= LD.seaDeep * smoothstep(LD.seaFrom, LD.seaFull, z);
  for (const I of LD.islands) {
    const dx = x - I.x, dz = z - I.z;
    if (Math.abs(dx) > I.r || Math.abs(dz) > I.r) continue;
    const r = Math.hypot(dx, dz) / I.r;
    if (r >= 1) continue;
    const top = I.kind === "rock"
      ? TUNE.waterLevel + I.h * (1 - smoothstep(0.35, 1, r)) * (0.8 + 0.4 * valueNoise(x / 9 + 1.3, z / 9 + 4.1))
      : TUNE.waterLevel + I.h * (1 - smoothstep(0.25, 1, r)) + valueNoise(x / 60 + 8.8, z / 60 + 2.2) * 3 * (1 - r);
    h = Math.max(h, top);
  }
  const C = LD.coast;
  if (z < C.z - C.reach) return h;
  const d = z - ldCoastZ(x);
  if (d > -C.foot - 40) {
    const top = LD.plateau + (C.cliffH + C.cliffJag * (valueNoise(x / 60 + 3.1, 7.7) * 2 - 1)) *
      (1 - smoothstep(C.cliffRun, C.cliffRun + C.downsRun, d));
    const cw = ldCityW(x, z);
    const ground = top + rawHeight(x, z) * lerp(0.55, LD.noise, cw);
    const shore = TUNE.waterLevel + 0.6;
    const land = d < 0 ? lerp(C.bed, shore, smoothstep(-C.foot, 0, d)) : lerp(shore, ground, smoothstep(0, C.cliffRun, d));
    h = lerp(h, land, smoothstep(-C.foot - 40, -C.foot, d));
  }
  if (x > -1450 && x < 800) {
    const T = LD.thames, r = ldRiverAt(x, z);
    if (r.d < r.hw + T.bank) {
      const cut = lerp(h, TUNE.waterLevel - T.depth, 1 - smoothstep(r.hw, r.hw + T.bank, r.d));
      if (cut < h) h = cut;
    }
  }
  return h;
}

// v174: THE FROZEN LAKE's bed, for the snow race track (TUNE.race.tracks, `lakeBed`):
// level inside its ellipse and eased back to the mountain round it, so the ice lies
// flat IN the ground rather than on a bank over it. Shaped here so the track laid over
// it, the scenery and every reader of the ground agree. Dry: it is ice, not water.
// (v280: the beds listed once -- every question about the ground asks this)
const RC_LAKE_BEDS = TUNE.race.tracks.map(t => t.lakeBed).filter(Boolean).map(B => ({ B, R: Math.max(B.a, B.b) + B.blend * 3,
  fx: -Math.sin(B.heading * DEG), fz: -Math.cos(B.heading * DEG), E: 1 + B.blend / Math.min(B.a, B.b) }));
const RC_RAIL_BEDS = TUNE.race.tracks.map(t => t.rail).filter(Boolean);
function rcLakeBed(x, z, h) {
  for (let i = 0; i < RC_LAKE_BEDS.length; i++) {
    const L = RC_LAKE_BEDS[i], B = L.B, dx = x - B.x, dz = z - B.z;
    if (Math.abs(dx) > L.R || Math.abs(dz) > L.R) continue;
    const u = dx * L.fx + dz * L.fz, v = dx * -L.fz + dz * L.fx;
    const r = Math.hypot(u / B.a, v / B.b);
    if (r < L.E) h = lerp(h, B.y, 1 - smoothstep(1, L.E, r));
  }
  return h;
}

// v189: THE DUNES' FREIGHT LINE (TUNE.race.tracks, `rail`): a level bed along z from x0 to x1, cut into the
// ground where it is higher and laid up where it is lower, eased back over `blend` m -- so the train runs level
// and passes under the dune's crest. Kept above the sea (the gate of terrain is the one water definition).
function rcRailBed(x, z, h) {
  for (const B of RC_RAIL_BEDS) {
    const dz = Math.abs(z - B.z);
    if (dz > B.w / 2 + B.blend || x < B.x0 - B.blend - 20 || x > B.x1 + B.blend + 20) continue;
    const along = x < B.x0 ? B.x0 - x : x > B.x1 ? x - B.x1 : 0;   // (past either end, eased out too)
    const d = Math.max(dz - B.w / 2, along);
    if (d < B.blend) h = lerp(h, B.y, 1 - smoothstep(0, B.blend, d));
  }
  return h;
}

// `side`: which side of the runway its apron is on (+1: +x). v197: London's is the third, and
// NOTHING that was built per airport before it builds at it by itself -- london.js builds what
// London's has, on its own random stream (apHome says which are the two at the ends of the road).
const AIRPORTS = [
  { cz: ROUTE_HALF(), elev: Math.max(shapedTerrain(0, ROUTE_HALF()), TUNE.waterLevel + 2), side: 1 },
  { cz: -ROUTE_HALF(), elev: Math.max(shapedTerrain(0, -ROUTE_HALF()), TUNE.waterLevel + 2), side: -1 },
  { cz: TUNE.london.airport.cz, elev: Math.max(shapedTerrain(0, TUNE.london.airport.cz), TUNE.waterLevel + 2), side: 1, london: true }
];
const AP_HOME = 2;                          // AIRPORTS[0..1]: New York and California
// where a flight from this airport is going: NY <-> California, and London -> New York
function apDest(idx) { return idx === 0 ? 1 : 0; }

function flattenMask(x, z) {
  let m = 0;
  for (let i = 0; i < AIRPORTS.length; i++) {
    const nx = Math.max(Math.abs(x) - TUNE.runwayWidth * 0.5 - 40 - TUNE.apronWidth, 0) / TUNE.flattenMargin;
    const dzAbs = Math.abs(z - AIRPORTS[i].cz);
    const nz = Math.max(dzAbs - (TUNE.runwayLength * 0.5 + 60), 0) / TUNE.flattenMargin;
    m = Math.max(m, 1 - smoothstep(0, 1, Math.max(nx, nz)));
  }
  return m;
}

function onAnyRunwayRect(x, z) {
  for (let i = 0; i < AIRPORTS.length; i++) {
    if (Math.abs(x) <= TUNE.runwayWidth / 2 + 12 &&
        Math.abs(z - AIRPORTS[i].cz) <= TUNE.runwayLength / 2 + 12) return true;
  }
  return false;
}

// The ground, as everything that stands on it sees it: the shaped world, the two
// airports flattened into it, and the mountain taken out of the way of the road
// tunnel.
//
// THE BORE IS PART OF THE GROUND, not a structure laid on top of it. A
// heightfield cannot have a hole punched through it, so the mountain is cut down
// to the road along the bore and a lid is laid back over the cut (see
// `hwyBuildBore`) -- which is the same mountain from outside and a tunnel from
// in. Doing it here rather than in the terrain mesh means the road's own
// clearance test, the scenery placement and every spawn all agree about where
// the ground is, instead of only the triangles agreeing.
//
// `hwyBoreCut` lives in highway.js, which loads long after this file, and stays
// silent until the surveyor has classified the route -- so the grading pass that
// DECIDES where the tunnel goes still sees the uncut mountain, which is what
// makes a tunnel possible at all.
function terrainEff(x, z) {
  let h;
  const m = flattenMask(x, z);
  if (m <= 0.001) h = shapedTerrain(x, z);
  else {
    let best = AIRPORTS[0];
    let bd = Math.abs(z - AIRPORTS[0].cz);
    for (let i = 1; i < AIRPORTS.length; i++) {
      const d = Math.abs(z - AIRPORTS[i].cz);
      if (d < bd) { bd = d; best = AIRPORTS[i]; }
    }
    h = shapedTerrain(x, z) * (1 - m) + best.elev * m;
  }
  return typeof hwyBoreCut === "function" ? hwyBoreCut(x, z, h) : h;
}

// ---------------------------------------------------------------------------
// HOW HIGH IS THE WATER HERE.
//
// CLAUDE.md's rule is that water is `terrainEff < waterLevel` and nothing else,
// and the reason is that water defined in two places drifts apart from the
// ground under it. The lock needs a second height -- a lock with one water level
// is not a lock -- so rather than add a second definition this GENERALISES the
// one that exists: there is still exactly one answer to "how high is the water",
// it just takes a position now. Everything that floats, rests on, or splashes
// into water asks this; the open sea, the rockets and the ambient beds keep
// using the constant, because for them it is the same number everywhere.
//
// `lockLevelAt` lives in js/lock.js, which loads long after this file -- hence
// the guard. Before it exists (and everywhere it declines) the answer is the
// world's own sea, so the harbour behaves exactly as it always did.
function seaLevelAt(x, z) {
  if (typeof lockLevelAt === "function") {
    const y = lockLevelAt(x, z);
    if (y !== null) return y;
  }
  return TUNE.waterLevel;
}
