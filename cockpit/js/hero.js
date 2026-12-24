"use strict";
// ---------------------------------------------------------------------------
// WORKING RULES -- CAPTAIN KITE, THE SWINGING HERO (v276; the parent, 2026-12-22: "He swings between the skyscrapers of
// New York by day on a line, high over the streets").
//
// HE IS OURS. An orange and teal suit, a teal mask over his whole head with round flyer's goggles on it, a big bright kite
// on his back and a long kite-tail scarf, and a yellow line with a round sucker pad that shoots from the palm of his
// glove. Nothing of him, his name, his suit or his moves is anybody else's: no webs, no big white eyes, no spider, no
// bat, no red and blue. Keep it so. HIS COLOURS are TUNE.hero.suit (names in TUNE.palette; the model, the line, the scarf
// and the card in index.html all read them); HIS NAME is one spoken line (VOICE.md `### act picker`, hero). He has a boy's
// voice of his own: a whoop now and then on a big swing (voice.js, "the hero's whoops").
//
// ONE FINGER, POINTING, NEVER TIMING. Finger down: a line catches a building by itself and he swings the way the finger
// points (where it is on the screen: across = which way he comes round, up = higher, never inverted). Held, he swings for
// ever: at the top of every arc he lets go, floats, and the next line catches. Finger up: he flies off the arc with a
// flourish. No finger: he glides down on his scarf, and near the street a line takes him up to a roof or a ledge -- or he
// lands on his feet on the pavement and hops back up -- and there he stands until the next finger.
//
// HE IS A LIVING THING: nothing hits him, he never bangs, never falls hurt. There is no way from this file to the bang
// (vehicles.js: solid() is false, so the shared wall law never runs for him; his phase is "TAXI", so nothing in the air
// meets him). A wall he does meet he runs up, and leaps off its top. The sky over New York is always open, so UP is the
// way out of everywhere: no corner can hold him.
//
// HOW HE MOVES. A swing is a true arc: his way through the air bends upward at speed/length, as on a line of that length
// (heStep). What the finger decides is only which way he comes round and how low the arc goes. THE WAY AHEAD IS TRIED
// FIRST (hePlan): a few times a second a fan of headings and heights round the finger's is flown ahead, a whole swing
// each, by the same heStep over a height map of the city (heGridBuild: every building asked of the ONE registry,
// solids.js), and the one nearest the finger's that meets nothing is his. So he goes round a tower or over a roof by
// himself, and is turned back at the city's edge. The wall rule is only the net under that.
//   THE LINE HE SEES is caught on a real building near that arc's middle (heAnchor), and stays there for the swing. The
// arc is the plan's, not the anchor's: the line shows it, and never has to be exact.
//
// THE CAMERA (heCamera) is built from his own smooth motion and never from the anchor, so a new line never jerks it. It
// goes higher, then nearer, rather than have a building between it and him.
//
// COST: nothing is built until he is picked (its own random stream, vkQuiet), a dozen draws while he is, and all of it
// goes when he is left (heLeave, state.js LEAVE `hero`). Every number is TUNE.hero. Game time only, never a clock.
// ---------------------------------------------------------------------------
const HE = TUNE.hero, TAU2 = Math.PI * 2;
const heHue = (part) => TUNE.palette[HE.suit[part]];
for (const part in HE.suit) document.documentElement.style.setProperty("--hero-" + part, "#" + heHue(part).toString(16).padStart(6, "0"));   // his card
const he = {
  mode: "stand",          // stand | fly | swing | leg | zip | wall
  x: 0, y: 0, z: 0, psi: 0, phi: 0, s: 0, turn: 0, L: 60, yb: 40, psiT: 0, out: 1, edgeSg: 0,   // the moving part (heStep's own names)
  held: false, nx: 0, ny: 0, want: 0, upK: 0, dnK: 0, planT: 0, wasHeld: false, modeT: 0, freeT: 0, offs: 0,
  perch: null, leg: null, wall: null, crouch: 0, street: false, zipTo: 0,
  line: { on: false, k: 0, back: 0, x: 0, y: 0, z: 0, nx: 0, ny: 0, nz: 1, taut: 0 },
  flip: 0, flipV: 0, vx: 0, vy: 0, vz: 0, low: false, swings: 0,
  grid: null, built: null, cam: null, windK: 0,
};
function heActive() { return !!(state.vp && state.vp.hero); }
function heParked() { return he.mode === "stand" && !he.held && he.crouch <= 0 && !he.street; }

// ---- the city, as he reads it ------------------------------------------------
function heGridBuild() {
  const G = HE.grid, B = CITY_DATA.ny.bounds, m = G.margin;
  const g = { x0: B[0] - m, z0: B[1] - m, x1: B[2] + m, z1: B[3] + m, c: G.cell, boxes: [], buckets: new Map(), perches: [], walks: [] };
  g.nx = Math.ceil((g.x1 - g.x0) / G.cell); g.nz = Math.ceil((g.z1 - g.z0) / G.cell);
  g.top = new Float32Array(g.nx * g.nz);
  g.ground = new Float32Array(g.nx * g.nz);
  for (let j = 0; j < g.nz; j++) for (let i = 0; i < g.nx; i++) {
    const x = g.x0 + (i + 0.5) * G.cell, z = g.z0 + (j + 0.5) * G.cell;
    g.ground[j * g.nx + i] = Math.max(terrainEff(x, z), TUNE.waterLevel);
    g.top[j * g.nx + i] = g.ground[j * g.nx + i] + 5;
  }
  forEachSolid(b => {   // every solid standing in it, but what is parked or passing at the kerb
    if (b.park || b.car !== undefined || b.y1 - b.y0 < 2) return;
    if (b.x + b.hw < g.x0 || b.x - b.hw > g.x1 || b.z + b.hd < g.z0 || b.z - b.hd > g.z1) return;
    g.boxes.push(b);
    const r = G.clear + G.cell / 2;
    const i0 = Math.max(0, Math.floor((b.x - b.hw - r - g.x0) / G.cell)), i1 = Math.min(g.nx - 1, Math.floor((b.x + b.hw + r - g.x0) / G.cell));
    const j0 = Math.max(0, Math.floor((b.z - b.hd - r - g.z0) / G.cell)), j1 = Math.min(g.nz - 1, Math.floor((b.z + b.hd + r - g.z0) / G.cell));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const cx = g.x0 + (i + 0.5) * G.cell, cz = g.z0 + (j + 0.5) * G.cell;
      if (Math.abs(cx - b.x) > b.hw + r || Math.abs(cz - b.z) > b.hd + r) continue;
      const k = j * g.nx + i;
      if (b.y1 + G.over > g.top[k]) g.top[k] = b.y1 + G.over;
    }
    const q = G.bucket, p = G.pad;
    for (let j = Math.floor((b.z - b.hd - p) / q); j <= Math.floor((b.z + b.hd + p) / q); j++)
      for (let i = Math.floor((b.x - b.hw - p) / q); i <= Math.floor((b.x + b.hw + p) / q); i++) {
        const key = i + "," + j;
        if (!g.buckets.has(key)) g.buckets.set(key, []);
        g.buckets.get(key).push(b);
      }
  }, (g.x0 + g.x1) / 2, (g.z0 + g.z1) / 2, 0);
  he.grid = g;
  hePerchBuild(g);
  return g;
}
function heCellAt(x, z) {
  const g = he.grid, i = Math.floor((x - g.x0) / g.c), j = Math.floor((z - g.z0) / g.c);
  return i < 0 || j < 0 || i >= g.nx || j >= g.nz ? -1 : j * g.nx + i;
}
function heTop(x, z) { const k = heCellAt(x, z); return k < 0 ? 5 : he.grid.top[k]; }
function heGround(x, z) { const k = heCellAt(x, z); return k < 0 ? Math.max(terrainEff(x, z), TUNE.waterLevel) : he.grid.ground[k]; }
const heNone = [];
function heBucket(x, z) { return he.grid.buckets.get(Math.floor(x / HE.grid.bucket) + "," + Math.floor(z / HE.grid.bucket)) || heNone; }
// is there anything within r of this point? (r under grid.pad: the bucket holds everything that near)
function heBlocked(x, y, z, r) {
  for (const b of heBucket(x, z)) if (solidTest(b, x, y, z, r)) return true;
  return false;
}
// what he is into, the deepest, by the registry's own test: { b, d, nx, ny, nz } or null
function heHit(x, y, z, r) {
  let best = null;
  for (const b of heBucket(x, z)) {
    const t = solidTest(b, x, y, z, r);
    if (t && (!best || t.d > best.d)) best = { b, d: t.d, nx: t.nx, ny: t.ny, nz: t.nz };
  }
  return best;
}
// how far along a -> b before a sphere of r meets a building, 0..1
function heClearTo(ax, ay, az, bx, by, bz, r) {
  const n = Math.max(2, Math.ceil(Math.hypot(bx - ax, by - ay, bz - az) / 1.2));
  for (let i = 1; i <= n; i++) {
    const u = i / n;
    if (heBlocked(ax + (bx - ax) * u, ay + (by - ay) * u, az + (bz - az) * u, r)) return (i - 1) / n;
  }
  return 1;
}
// nothing on this perch, nor behind him there where the camera looks from (asked once, when first wanted)
function heOpen(p) {
  const C = HE.cam;
  if (p.open !== undefined) return p.open;
  if (p.street) return (p.open = true);
  const ex = p.x - p.nx * C.back, ey = p.y + 0.6 + C.up, ez = p.z - p.nz * C.back;
  if (heClearTo(p.x, p.y + 0.6, p.z, ex, ey, ez, C.clear) < 1) return (p.open = false);
  const seen = heRoofClear(p, ex, ey, ez);
  if (seen === null) return true;                 // (the buildings are not drawn yet: asked again)
  return (p.open = seen);
}
// The roofs' own things -- boxes, pipes, tanks -- are in the drawn building and not in the registry (city.js): so the
// building's drawn shape is asked, triangle by triangle, for anything over the roof where he stands or on the way to the camera
function heRoofClear(p, ex, ey, ez) {
  const c = cities.ny;
  if (!c || !c.ready) return null;
  const D = c.data, roof = p.y - HE.height / 2, v = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  for (let i = 0; i < D.buildings.length; i++) {
    const b = D.buildings[i], t = D.types[b[0]].tiers[0], R = Math.max(t[2], t[3]) + 1;
    if (Math.abs(p.x - b[1]) > R || Math.abs(p.z - b[2]) > R) continue;
    const g = c.near[c.lookKind ? c.lookKind[i] : b[0]].geometry, P = g.attributes.position.array, I = g.index && g.index.array, n = I ? I.length : P.length / 3;
    const co = Math.cos(b[3] * Math.PI / 2), si = Math.sin(b[3] * Math.PI / 2), top = roof + 0.4 - c.base[i];
    for (let k = 0; k < n; k += 3) {
      let hi = -1e9;
      for (let q = 0; q < 3; q++) { const a = (I ? I[k + q] : k + q) * 3; v[q * 3] = P[a] * co + P[a + 2] * si + b[1]; v[q * 3 + 1] = P[a + 1]; v[q * 3 + 2] = -P[a] * si + P[a + 2] * co + b[2]; if (P[a + 1] > hi) hi = P[a + 1]; }
      if (hi < top) continue;
      const x0 = Math.min(v[0], v[3], v[6]), x1 = Math.max(v[0], v[3], v[6]), z0 = Math.min(v[2], v[5], v[8]), z1 = Math.max(v[2], v[5], v[8]), y1 = hi + c.base[i], y0 = Math.min(v[1], v[4], v[7]) + c.base[i];
      for (let u = 0; u <= 1; u += 0.1) {   // (his whole height at his end, a camera's width at the other)
        const x = p.x + (ex - p.x) * u, y = p.y + (ey - p.y) * u, z = p.z + (ez - p.z) * u, w = 0.8, h = u < 0.35 ? 1.1 : 0.7;
        if (x + w > x0 && x - w < x1 && z + w > z0 && z - w < z1 && y + h > y0 && y - h < y1) return false;
      }
    }
  }
  return true;
}
// where he can stand: the edges of every flat top with nothing standing on it there -- roofs, and the ledges of the
// stepped towers -- facing out over the street; and the corners of the pavements
function hePerchBuild(g) {
  const P = HE.perch, H = HE.height / 2, E = HE.edge.inset, B = CITY_DATA.ny.bounds;
  for (const b of g.boxes) {
    if (b.o3 || b.cap || b.ramp || b.hw < 3 || b.hd < 3) continue;
    for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = b.x + nx * (b.hw - P.inset), z = b.z + nz * (b.hd - P.inset), y = b.y1;
      if (y - heGround(x, z) < P.minH) continue;
      if (x < B[0] + E || x > B[2] - E || z < B[1] + E || z > B[3] - E) continue;
      if (heBlocked(x, y + P.room + 0.2, z, P.room)) continue;
      g.perches.push({ x, y: y + H, z, nx, nz });
    }
  }
  // (a block runs from street middle to street middle, streets.js: the kerb is half a street in, his feet a step past it)
  const kx = CITY_DATA.ny.avenueW / 2 + P.kerb, kz = CITY_DATA.ny.streetW / 2 + P.kerb;
  for (const r of CITY_DATA.ny.blocks) {
    const x0 = r[0] + kx, x1 = r[2] - kx, z0 = r[1] + kz, z1 = r[3] - kz, xm = (x0 + x1) / 2;
    for (const [x, z, nx, nz] of [[x0, z0, -1, 0], [x0, z1, -1, 0], [x1, z0, 1, 0], [x1, z1, 1, 0], [xm, z0, 0, -1], [xm, z1, 0, 1]]) {
      if (x < B[0] + E || x > B[2] - E || z < B[1] + E || z > B[3] - E) continue;
      const y = terrainMeshY(x, z) + CITY.sidewalkLift;
      if (terrainEff(x, z) < seaLevelAt(x, z) + 1 || heBlocked(x, y + H, z, 1)) continue;
      g.walks.push({ x, y: y + H, z, nx, nz, street: true });
    }
  }
}

// ---- one step of his way through the air. S: { x y z psi phi s turn L yb psiT mode held out }. Used for him, and for
// every way ahead that is tried: the same arc, so what is tried is what he flies.
function heStep(S, dt) {
  const W = HE.swing;
  const w = clamp(wrapPi(S.psiT - S.psi) * W.turnGain, -W.turnMaxDeg * DEG, W.turnMaxDeg * DEG);
  S.turn += (w - S.turn) * Math.min(1, W.turnLag * dt);
  S.psi += S.turn * dt;
  if (S.mode === "swing") {
    // on the line: the arc bends up at s / L; while he is still going down the line is taken in or let out so that its
    // bottom is where it is wanted
    if (S.phi < -0.05) {
      const want = clamp((S.y - S.yb) / (1 - Math.cos(S.phi)), W.Lmin, W.Lmax);
      S.L += (want - S.L) * Math.min(1, W.reel * dt);
    } else if (S.y < S.yb) S.L += (W.Lmin - S.L) * Math.min(1, W.reel * dt);
    const Sb = lerp(W.bottom, W.bottomUp, S.out);
    const e = 0.5 * Sb * Sb - (0.5 * S.s * S.s + W.g * (S.y - S.yb));
    S.s = Math.max(W.slow, S.s + (-W.g * Math.sin(S.phi) + clamp(e * W.pump / S.s, -W.drain, W.pumpMax)) * dt);
    S.phi += S.s / S.L * dt;
    if (S.phi > lerp(W.outDeg, W.outUpDeg, S.out) * DEG) S.mode = "fly";
  } else {
    let vh = S.s * Math.cos(S.phi), vy = S.s * Math.sin(S.phi);
    if (S.held || vy > 0) {
      const k = Math.abs(vy) < W.hangV ? lerp(W.hang, 1, Math.abs(vy) / W.hangV) : 1;
      vy = Math.max(-W.fallMax, vy - W.gFly * k * dt);
      vh += (W.fly - vh) * Math.min(1, W.flyRate * dt);
    } else {   // no finger: down on his scarf
      const D = HE.glide;
      vy += (-D.sink - vy) * Math.min(1, D.rate * dt);
      vh += (D.speed - vh) * Math.min(1, D.rate * dt);
    }
    S.phi = Math.atan2(vy, vh); S.s = Math.hypot(vy, vh);
    if (S.held && vy < 0) {
      const need = (S.y - S.yb) / Math.max(1e-3, 1 - Math.cos(S.phi));
      if ((S.phi < -W.inDeg * DEG && need <= W.L) || S.y < S.yb + 2) { S.mode = "swing"; S.L = clamp(need, W.Lmin, W.Lmax); }
    }
  }
  const c = S.s * Math.cos(S.phi);
  S.x -= Math.sin(S.psi) * c * dt; S.z -= Math.cos(S.psi) * c * dt; S.y += S.s * Math.sin(S.phi) * dt;
}

// ---- the plan ----------------------------------------------------------------
const heSim = {};
function heCopy(S) { for (const k of ["x", "y", "z", "psi", "phi", "s", "turn", "L", "yb", "psiT", "mode", "held", "out"]) heSim[k] = S[k]; return heSim; }
// how long this way ahead stays clear (s), up to plan.ahead; `heFar`: how far outside the city's inner edge it ends
let heFar = 0;
function heTry(S) {
  const P = HE.plan, E = HE.edge.inset, B = CITY_DATA.ny.bounds;
  let t = 0;
  heFar = 0;
  while (t < P.ahead) {
    heStep(S, P.dt); t += P.dt;
    if (S.y < heTop(S.x, S.z)) return t - P.dt;
    const f = Math.max(B[0] + E - S.x, S.x - B[2] + E, B[1] + E - S.z, S.z - B[3] + E, 0);
    if (f > heFar) heFar = f;
  }
  return t;
}
// the bottom of a swing already under way is only ever raised: let down under him, the arc would go flat and slow
function heLow(S, yb) { return S.mode === "swing" ? Math.max(yb, S.yb) : yb; }
// The heading and the height nearest the finger's that meet nothing. `from`: where he would start (a leap's own start);
// `free`: he may set off any way he likes (standing still). Returns the best: { psi, yb, clear }.
function hePlan(from, free) {
  const P = HE.plan, W = HE.swing, S0 = from || he;
  const g = heGround(S0.x, S0.z);
  const base = he.aimY != null ? Math.max(g + W.low, he.aimY) : g + (he.dnK > 0 ? lerp(W.mid, W.low, he.dnK) : lerp(W.mid, W.high, he.upK));
  let best = null, bc = Infinity;
  for (const lift of P.lifts) for (const a of P.turns) for (const sg of a === 0 || a === 180 ? [1] : [1, -1]) {
    const d = a * DEG * sg;
    let cost0 = Math.abs(d) * P.turnCost + lift * P.liftCost;
    if (he.side && !free && wrapPi(he.want + d - S0.psi) * he.side < -0.1) cost0 += P.wrong;   // round the other side of him from where he points: only if it must be
    if (cost0 >= bc) continue;
    const S = heCopy(S0);
    S.psiT = he.want + d; S.yb = heLow(S0, base + lift); S.out = he.upK; S.held = he.held;
    if (free) S.psi = S.psiT;
    const clear = heTry(S);
    let c = cost0 + heFar * HE.edge.far + Math.abs(wrapPi(he.want + d - he.psiT)) * P.keep;
    if (clear < P.ahead) c += clear < P.sure ? P.hit * (1.2 - clear / P.ahead) : P.late * (1 - clear / P.ahead);   // (a wall that far off: there is time yet)
    if (c < bc) { bc = c; best = { psi: he.want + d, yb: S.yb, clear: clear >= P.ahead ? P.ahead : clear }; }
  }
  return best;
}

// Near the city's edge a way that leads out of it goes on round, to the side he points (`sg`; 0: the side nearer the
// middle of the city), till it leads back in. So he is never carried off over the fields, finger or none
function heInward(sg) {
  const E = HE.edge, B = CITY_DATA.ny.bounds, m = E.inset + E.near;
  const ex = he.x < B[0] + m ? -1 : he.x > B[2] - m ? 1 : 0, ez = he.z < B[1] + m ? -1 : he.z > B[3] - m ? 1 : 0;
  if (!ex && !ez) { he.edgeSg = 0; return; }
  const was = he.want, d = E.inset, at = he.x < B[0] + d || he.x > B[2] - d || he.z < B[1] + d || he.z > B[3] - d;
  // (right at the edge one way round is kept till he is well inside again: a scribbling finger changes sides faster
  // than he can turn, and he would go straight on out)
  sg = he.edgeSg || sg;
  const side = sg;
  if (!sg) sg = wrapPi(Math.atan2(he.x - (B[0] + B[2]) / 2, he.z - (B[1] + B[3]) / 2) - he.want) > 0 ? 1 : -1;
  if (at) he.edgeSg = sg;
  for (let i = 0; i < 18 && (-Math.sin(he.want) * ex > 0.2 || -Math.cos(he.want) * ez > 0.2); i++) he.want += sg * 15 * DEG;
  // (never so far round that the short way there is the other side of him)
  if (side && he.want !== was) { const d = ((he.want - he.psi) * sg % TAU2 + TAU2) % TAU2; if (d > 115 * DEG) he.want = he.psi + sg * 115 * DEG; }
}

// ---- the finger ----------------------------------------------------------------
function heFinger(dt) {
  const F = HE.finger;
  he.held = !!state.touching && !menuOpen(); he.side = 0; he.aimY = null;
  if (krHold()) he.held = false; else if (krAuto()) he.held = true;   // (v283: on the police station's roof the finger is the step's; the help holds on for him)
  let nx = 0, ny = 0;
  if (he.held && state.touching) {
    if (state.touchIsPoint) { nx = state.touchNX; ny = state.touchNY; } else { nx = state.ctrlBank; ny = state.ctrlPitch; }
  }
  he.nx = nx; he.ny = ny;
  he.upK = clamp((ny - F.upFrom) / (F.upTo - F.upFrom), 0, 1);
  he.dnK = clamp((F.downFrom - ny) / (F.downFrom - F.downTo), 0, 1);
  if (!he.held) { he.want = he.psi; heInward(0); return; }
  const A = krAim();   // (v283: his finger is on a robber, or the station: straight there)
  if (A) { he.want = Math.atan2(he.x - A.x, he.z - A.z); he.aimY = A.y; he.upK = he.dnK = 0; heInward(0); return; }
  // where he points, as a heading: the way his finger is on the picture the camera draws. Straight on keeps the way he
  // was going -- and learns the way he had to turn, so the city's edge turns him once and not for ever
  const yaw = he.cam ? he.cam.yaw : he.psi;
  if (Math.abs(nx) < F.deadX) { if (!he.wasHeld) he.want = he.psi; he.want += wrapPi(he.psi - he.want) * Math.min(1, F.wantEase * dt); heInward(0); return; }
  const half = Math.atan(Math.tan(camera.fov * DEG / 2) * camera.aspect);
  he.want = yaw - Math.atan(nx * Math.tan(Math.max(half, 45 * DEG))) * F.gain;
  he.side = nx > 0 ? -1 : 1;
  heInward(he.side);
}

// ---- a leg: a smooth line through the air to a place (a perch, a pavement), tried before it is flown ---------------
function heLegAt(l, u, out) {
  const u2 = u * u, u3 = u2 * u, T = l.T, a = 2 * u3 - 3 * u2 + 1, b = (u3 - 2 * u2 + u) * T, c = -2 * u3 + 3 * u2, d = (u3 - u2) * T;
  const a1 = (6 * u2 - 6 * u) / T, b1 = 3 * u2 - 4 * u + 1, c1 = -a1, d1 = 3 * u2 - 2 * u;
  for (let i = 0; i < 3; i++) { out[i] = a * l.p0[i] + b * l.v0[i] + c * l.p1[i] + d * l.v1[i]; out[i + 3] = a1 * l.p0[i] + b1 * l.v0[i] + c1 * l.p1[i] + d1 * l.v1[i]; }
  return out;
}
const heLp = [0, 0, 0, 0, 0, 0];
function heLegClear(l) {
  const n = 30, r = HE.grid.body;
  for (let i = 1; i < n; i++) {
    const u = i / n; heLegAt(l, u, heLp);
    if (u > 0.12 && u < 0.8 ? heBlocked(heLp[0], heLp[1], heLp[2], r + 0.9) : heBlocked(heLp[0], heLp[1], heLp[2], r * 0.85)) return false;
    if (heLp[1] < heGround(heLp[0], heLp[2]) + 1.4 && u < 0.9) return false;
  }
  return true;
}
function heLegTo(list, R) {
  const P = HE.perch, hx = -Math.sin(he.psi), hz = -Math.cos(he.psi);
  const near = [];
  for (const p of list) {
    const dx = p.x - he.x, dz = p.z - he.z, d = Math.hypot(dx, dz), dy = p.y - he.y;
    if (d > R || d < 9 || dy > P.up || dy < -P.down) continue;
    if (p === he.perch) continue;
    const ahead = (dx * hx + dz * hz) / d;
    near.push({ p, d, c: Math.abs(d - 55) * 0.6 + (1 - ahead) * 45 + Math.max(0, dy - 25) * 0.8 });
  }
  near.sort((a, b) => a.c - b.c);
  // the nearest he can reach through clear air and be seen on; with none of those, one he can reach
  let second = null;
  for (let i = 0; i < Math.min(P.tries, near.length); i++) {
    const { p, d } = near[i];
    if (second && !heOpen(p)) continue;
    for (const k of [1, 1.45]) {
      const D = Math.hypot(d, p.y - he.y), T = clamp(D / P.speed, P.tMin, P.tMax) * k;
      const ux = (p.x - he.x) / d, uz = (p.z - he.z) / d;
      const l = { p0: [he.x, he.y, he.z], v0: [he.vx, he.vy, he.vz], p1: [p.x, p.y, p.z], v1: [ux * 6, p.street ? -5 : -8, uz * 6], T, t: 0, to: p };
      if (!heLegClear(l)) continue;
      if (heOpen(p)) return l;
      second = second || l;
      break;
    }
  }
  return second;
}
// near the street with no finger: the next place to stand. True if he is on his way
function heHome() {
  const P = HE.perch;
  let l = null;
  if (he.offs % P.streetEvery === P.streetEvery - 1 && he.y - heGround(he.x, he.z) < P.from + 12) l = heLegTo(he.grid.walks, P.streetReach);
  if (!l) l = heLegTo(he.grid.perches, P.reach);
  if (!l) return false;
  he.leg = l; heMode("leg");
  if (!l.to.street) heShoot(l);
  return true;
}

// ---- the line ----------------------------------------------------------------
// The spot on a building nearest (px, py, pz) -- the middle of his arc -- that is well over him and that the line can
// reach without going through another
function heAnchor(px, py, pz, up) {
  const N = HE.line, minY = he.y + up, c = [];
  for (const b of he.grid.boxes) {
    if (b.y1 < minY + 1 || b.o3 || b.cap || b.hw < 2 || b.noAnchor) continue;
    if (Math.abs(b.x - px) > N.reach || Math.abs(b.z - pz) > N.reach) continue;
    let x = clamp(px, b.x - b.hw, b.x + b.hw), z = clamp(pz, b.z - b.hd, b.z + b.hd), nx = 0, nz = 0;
    // on the face that looks at him
    const ex = he.x < b.x - b.hw ? -1 : he.x > b.x + b.hw ? 1 : 0, ez = he.z < b.z - b.hd ? -1 : he.z > b.z + b.hd ? 1 : 0;
    if (!ex && !ez) continue;
    const useX = ex && (!ez || Math.abs(he.x - b.x) - b.hw > Math.abs(he.z - b.z) - b.hd);
    if (useX) { x = b.x + ex * b.hw; nx = ex; } else { z = b.z + ez * b.hd; nz = ez; }
    // (well in from the wall's edges, so all of the splat is on it)
    if (useX) z = clamp(z, b.z - Math.max(0, b.hd - N.inset), b.z + Math.max(0, b.hd - N.inset)); else x = clamp(x, b.x - Math.max(0, b.hw - N.inset), b.x + Math.max(0, b.hw - N.inset));
    const top = Math.max(b.y1 - N.inset, (b.y0 + b.y1) / 2), y = clamp(py, Math.max(minY, b.y0 + 1), Math.max(minY, top)), D = Math.hypot(x - he.x, y - he.y, z - he.z);
    // (one behind him would lead the line back past the camera)
    const back = Math.max(0, (x - he.x) * Math.sin(he.psi) + (z - he.z) * Math.cos(he.psi));
    c.push({ x, y, z, nx, nz, d: Math.hypot(x - px, (y - py) * 0.8, z - pz) + back * 3 + Math.max(0, D - N.far) * N.farCost + ((useX ? b.hd : b.hw) < N.inset ? 25 : 0) });
  }
  c.sort((a, b) => a.d - b.d);
  for (let i = 0; i < Math.min(14, c.length); i++) {
    const a = c[i], D = Math.hypot(a.x - he.x, a.y - he.y, a.z - he.z), k = 1 - 2 / D;
    if (heClearTo(he.x, he.y, he.z, he.x + (a.x - he.x) * k, he.y + (a.y - he.y) * k, he.z + (a.z - he.z) * k, 0.2) >= 1) return a;
  }
  return c.length ? { ...c[0], poor: true } : null;
}
function heShoot(leg) {
  // the middle of the arc to come: straight up from its bottom
  let px, py, pz;
  if (leg) { px = (he.x + leg.p1[0]) / 2; pz = (he.z + leg.p1[2]) / 2; py = Math.max(he.y, leg.p1[1]) + 25; }
  else {
    const S = heCopy(he); let low = null;
    for (let t = 0; t < 4 && !low; t += 0.1) { heStep(S, 0.1); if (S.mode === "swing" && S.phi > -0.06) low = S; }
    // (a little further on, so where it sticks is ahead of him in the picture)
    px = S.x - Math.sin(S.psi) * HE.line.ahead; pz = S.z - Math.cos(S.psi) * HE.line.ahead; py = S.y + (low ? S.L : 45);
  }
  // (over every roof about: whatever stands highest, rather than swing on nothing)
  let a = null; const l = he.line;
  for (const up of HE.line.ups) { const b = heAnchor(px, py, pz, up); if (b && (!a || !b.poor)) a = b; if (a && !a.poor) break; }
  if (!a) return;
  l.on = true; l.k = 0; l.back = 0; l.taut = 0; l.x = a.x; l.y = a.y; l.z = a.z; l.nx = a.nx; l.nz = a.nz;
  flags.heroLines = (flags.heroLines || 0) + 1;
  noiseBurst(0.11, 2600, 0.12, 0); synthBlip("triangle", 900, 1500, 0.08, 0.05, 0);
}
function heLetGo() { const l = he.line; if (l.on) { l.on = false; l.back = 1; } }
function heTwang() { synthBlip("triangle", 330, 196, 0.32, 0.16, 0); synthBlip("sine", 662, 392, 0.2, 0.06, 0); cameraPunch(0.12); }

// ---- where he starts, and leaving --------------------------------------------------
function heSpawn() {
  if (!he.grid) heGridBuild();
  const P = HE.spawn;
  let best = null, bd = Infinity;
  for (const p of he.grid.perches) {
    if (p.y < P.yMin || p.y > P.yMax) continue;
    const d = Math.hypot(p.x - P.near[0], p.z - P.near[1]) + (p.nx * P.face[0] + p.nz * P.face[1] > 0.5 ? 0 : 1e4);
    if (d >= bd || !heOpen(p)) continue;
    // open air in front of him: he sees the city, and so does the camera behind him
    if (heClearTo(p.x + p.nx * 7, p.y, p.z + p.nz * 7, p.x + p.nx * 70, p.y, p.z + p.nz * 70, 3) < 1) continue;
    bd = d; best = p;
  }
  best = best || he.grid.perches[0];
  he.line.on = false; he.line.back = 0; he.leg = null; he.wall = null; he.flip = 0; he.flipV = 0; he.offs = 0; he.swings = 0;
  he.held = he.wasHeld = false; he.turn = 0; he.upK = he.dnK = 0;
  hePutOn(best, true);
  he.cam = null;
  document.body.classList.add("hero");   // no cockpit round him (index.html): the whole picture is the city
  heShow();
  heToState(0);
}
function hePutOn(p, quiet) {
  he.perch = p; he.x = p.x; he.y = p.y; he.z = p.z; he.street = !!p.street;
  he.landPsi = Math.atan2(-p.nx, -p.nz);
  if (quiet) he.psi = he.landPsi;
  he.want = he.psiT = he.psi; he.s = 0; he.phi = 0; he.turn = 0; he.vx = he.vy = he.vz = 0; he.crouch = 0;
  heMode("stand"); heLetGo();
  if (!quiet) { thunk(); noiseBurst(0.12, 420, 0.12, 0); flags.heroLandings = (flags.heroLandings || 0) + 1; if (p.street) flags.heroStreet = (flags.heroStreet || 0) + 1; }
}
function heMode(m) { he.mode = m; he.modeT = 0; if (m !== "leg") he.leg = null; if (m !== "wall") he.wall = null; }
function heLeave() {
  if (he.line.on || he.line.back) { he.line.on = false; he.line.back = 0; }
  setReentryRoar(0); he.windK = 0;
  document.body.classList.remove("hero");
  if (he.built) for (const o of [he.built.line, he.built.pad, he.built.streaks, he.built.scarf]) o.visible = false;
}

// into the air from standing: a leap the way he is pointed, if the whole of it is clear; else straight up a line
function heLeap() {
  const J = HE.leap, S = heCopy(he);
  S.s = J.speed; S.phi = J.deg * DEG; S.mode = "fly"; S.turn = 0; S.y += 0.5;
  const from = { ...S };
  he.want = he.held ? he.want : he.psi;
  const p = hePlan(from, true);
  if (p && p.clear >= HE.plan.sure) {
    he.psi = he.psiT = p.psi; he.yb = p.yb; he.s = J.speed; he.phi = J.deg * DEG; he.y += 0.5; he.turn = 0;
    heMode("fly"); whoosh();
  } else heZip(p);
}
function heZip(p) {
  let top = he.y;
  for (let dx = -20; dx <= 20; dx += 4) for (let dz = -20; dz <= 20; dz += 4) top = Math.max(top, heTop(he.x + dx, he.z + dz));
  he.zipTo = top + HE.zip.over;
  if (p) he.psiT = p.psi;
  heMode("zip"); heShoot({ p1: [he.x, he.y + 20, he.z] }); whoosh();
  flags.heroZips = (flags.heroZips || 0) + 1;
}

// ---- the frame --------------------------------------------------------------------
function updateHero(dt) {
  dt = krDt(dt);                       // (v283: he hangs in the air while his line winds a robber up)
  el.rotateArrow.classList.remove("on");
  state.phase = "TAXI";                // "not flying" -- so nothing in the air meets him (vehicles.js)
  setEngine(0);
  heFinger(dt);
  he.modeT += dt;
  const press = he.held && !he.wasHeld, lift = !he.held && he.wasHeld;
  he.wasHeld = he.held;
  he.freeT = he.held ? 0 : he.freeT + dt;
  const ox = he.x, oy = he.y, oz = he.z;
  if (he.mode === "stand") heStand(dt);
  else {
    if (press && he.mode === "leg") { heFree(); }
    if (press) { he.planT = 0; heLetGo(); }
    if (lift && (he.mode === "swing" || he.mode === "fly")) {   // off the arc, with a flourish
      if (he.mode === "swing") heMode("fly");
      heLetGo(); if (he.s * Math.sin(he.phi) > -6) { heFlip(); voHeroWhoop(); } whoosh(); he.offs++; he.planT = 0;
    }
    if (he.held && he.mode !== "leg") krDive();
    if (he.mode === "leg") heLegFly(dt);
    else if (he.mode === "zip") heZipFly(dt);
    else if (he.mode === "wall") heWallRun(dt);
    else heAir(dt, press);
  }
  if (dt > 0 && he.mode !== "stand") { he.vx = (he.x - ox) / dt; he.vy = (he.y - oy) / dt; he.vz = (he.z - oz) / dt; }
  heToState(dt);
  heWind(dt);
}
function heToState(dt) {
  state.x = he.x; state.y = he.y; state.z = he.z; state.heading = wrapPi(he.psi);
  state.speed = he.mode === "stand" ? 0 : Math.hypot(he.vx, he.vy, he.vz);
  state.pitch = he.mode === "stand" ? 0 : he.phi / DEG; state.bank = 0; state.airVy = he.vy;
  forward.set(-Math.sin(he.psi) * Math.cos(he.phi), Math.sin(he.phi), -Math.cos(he.psi) * Math.cos(he.phi));
}
function heFlip() { if (he.flip <= 0) { he.flip = 1; flags.heroFlips = (flags.heroFlips || 0) + 1; } }
// from a leg (or anything with a velocity) into free air, going the way he was going
function heFree() {
  const vh = Math.hypot(he.vx, he.vz);
  if (vh > 0.5) he.psi = Math.atan2(-he.vx, -he.vz);
  he.s = Math.max(10, Math.hypot(vh, he.vy)); he.phi = Math.atan2(he.vy, vh); he.turn = 0; he.psiT = he.psi;
  heMode("fly");
}

function heStand(dt) {
  he.psi += wrapPi((he.landPsi === undefined ? he.psi : he.landPsi) - he.psi) * Math.min(1, 3 * dt);
  if (he.held || he.crouch > 0) {
    he.crouch += dt;
    if (he.crouch >= HE.leap.crouch) { he.crouch = 0; heLeap(); }
    return;
  }
  // on the pavement he does not stay: a breath, and up again by himself
  if (he.street && he.modeT > HE.perch.streetStay) {
    he.vx = he.vz = 0; he.vy = 16; he.street = false;
    const l = heLegTo(he.grid.perches, HE.perch.reach);
    if (l) { he.leg = l; heMode("leg"); he.leg = l; heShoot(l); whoosh(); } else heZip(null);
  }
}

function heAir(dt, press) {
  he.planT -= 1;
  if (he.planT <= 0) {
    he.planT = HE.plan.every;
    const p = hePlan();
    if (p) { he.psiT = p.psi; he.yb = p.yb; he.out = he.upK; he.clear = p.clear; }
    // hands off and near the street: a line takes him home
    if (!he.held && he.freeT > HE.perch.wait && (he.y - heGround(he.x, he.z) < HE.perch.from || !p || p.clear < 1.2) && heHome()) return;
  }
  // a new finger catches at once, wherever he is on his flight
  if (press && he.mode === "fly" && he.phi < 0.2) heCatch();
  const was = he.mode, wasPhi = he.phi;
  heStep(he, dt);
  if (he.mode === "swing" && was === "fly") { he.modeT = 0; he.low = false; }
  if (he.held && !he.line.on && (he.mode === "swing" || press || he.s * Math.sin(he.phi) < 3)) heShoot();
  if (he.mode === "swing" && he.line.on && !he.line.taut && he.line.k >= 1) { he.line.taut = 1; heTwang(); }
  if (he.mode === "swing" && wasPhi < 0 && he.phi >= 0) {   // through the bottom
    he.swings++; flags.heroSwings = (flags.heroSwings || 0) + 1;
    noiseBurst(0.5, 620, 0.26, 0); synthBlip("sine", 90, 260, 0.4, 0.12, 0);
    if (he.s >= HE.voice.fast) voHeroWhoop();
  }
  if (he.mode === "fly" && was === "swing") { heLetGo(); if (he.swings % 3 === 0) heFlip(); }
  heMeet();
}
// the net under the plan: whatever he is against. A wall he runs up; a top he bounds off (or, no finger, stands on)
function heMeet() {
  const r = HE.grid.body, gy = heGround(he.x, he.z) + HE.height / 2 + 0.4;
  if (he.y < gy) {
    he.y = gy; he.vy = 0;
    flags.heroGround = (flags.heroGround || 0) + 1;
    heZip(hePlan()); return;
  }
  const h = heHit(he.x, he.y, he.z, r);
  if (!h) return;
  he.x += h.nx * (h.d + 0.02); he.y += Math.max(0, h.ny) * (h.d + 0.02); he.z += h.nz * (h.d + 0.02);
  if (h.ny > 0.7) {
    const p = !he.held && { x: he.x, y: h.b.y1 + HE.height / 2, z: he.z, nx: -Math.sin(he.psi), nz: -Math.cos(he.psi) };
    if (p && h.b.hw > 2.5 && h.b.hd > 2.5 && !heBlocked(p.x, h.b.y1 + 1.9, p.z, 1.6) && heOpen(p)) { hePutOn(p); return; }
    he.phi = HE.leap.deg * DEG; he.s = HE.leap.speed; heMode("fly"); heLetGo(); flags.heroHops = (flags.heroHops || 0) + 1; thunk();
    return;
  }
  he.wall = { b: h.b, nx: h.nx, nz: h.nz }; const w = he.wall;
  heMode("wall"); he.wall = w; heLetGo(); thunk();
  flags.heroWalls = (flags.heroWalls || 0) + 1;
}
// under something (a bridge's deck, a jetty): out from under it by its nearest side, never up through it
function heUnder(h, up, dt) {
  if (!h || h.ny > -0.5) return false;
  const b = h.b, dx = b.hw - Math.abs(he.x - b.x), dz = b.hd - Math.abs(he.z - b.z), v = up * dt;
  he.y -= v + h.d;
  if (dx < dz) he.x += (he.x < b.x ? -v : v); else he.z += (he.z < b.z ? -v : v);
  return true;
}
// against a wall: up it at a run, sliding along it the way he was going; over its top, a leap
// (or off it, as soon as his finger says so: to a side, along the wall and out from it; down, straight out)
function hePushOff() {
  const W = HE.wall, w = he.wall, sd = he.nx > W.off ? 1 : he.nx < -W.off ? -1 : 0;
  if (!he.held || (!sd && he.ny > W.down)) return false;
  const yaw = he.cam ? he.cam.yaw : he.psi, dx = Math.cos(yaw) * sd, dz = -Math.sin(yaw) * sd, into = dx * w.nx + dz * w.nz;
  if (into < -W.into) return false;                     // that side is the wall's: on up it
  let tx = dx - into * w.nx, tz = dz - into * w.nz; const n = Math.hypot(tx, tz) || 1; tx /= n; tz /= n;
  const o = sd ? W.out * DEG : Math.PI / 2, x = tx * Math.cos(o) + w.nx * Math.sin(o), z = tz * Math.cos(o) + w.nz * Math.sin(o);
  he.x += w.nx * 0.5; he.z += w.nz * 0.5;
  he.want = he.psi = he.psiT = Math.atan2(-x, -z); he.s = HE.leap.speed; he.phi = -0.1; he.turn = 0;
  heMode("fly"); he.planT = 0;
  const p = hePlan(null, true); if (p) { he.psi = he.psiT = p.psi; he.yb = p.yb; }
  heCatch(); heLetGo(); heShoot(); whoosh(); flags.heroPushes = (flags.heroPushes || 0) + 1;
  return true;
}
// onto a line from where he is
function heCatch() { const need = (he.y - he.yb) / Math.max(1e-3, 1 - Math.cos(he.phi)); heMode("swing"); he.L = clamp(need, HE.swing.Lmin * 1.4, HE.swing.Lmax); }
function heWallRun(dt) {
  const W = HE.wall, w = he.wall, vh = he.s * Math.cos(he.phi);
  if (he.modeT > W.after && hePushOff()) return;
  let tx = -Math.sin(he.psi), tz = -Math.cos(he.psi);
  const into = tx * w.nx + tz * w.nz; tx -= into * w.nx; tz -= into * w.nz;
  he.x += tx * vh * W.along * dt; he.z += tz * vh * W.along * dt; he.y += W.up * dt;
  const h = heHit(he.x, he.y, he.z, HE.grid.body);
  if (heUnder(h, W.up, dt)) return;
  if (h && Math.abs(h.ny) < 0.7) { he.x += h.nx * (h.d + 0.02); he.z += h.nz * (h.d + 0.02); w.nx = h.nx; w.nz = h.nz; w.b = h.b; }
  if (!heBlocked(he.x - w.nx * 1.2, he.y - 1, he.z - w.nz * 1.2, HE.grid.body)) {   // over the top, or past its corner
    he.s = HE.leap.speed; he.phi = W.leapDeg * DEG; he.turn = 0; heMode("fly"); he.planT = 0;
    const p = hePlan(null, true); if (p) { he.psi = he.psiT = p.psi; he.yb = p.yb; }
    whoosh();
  }
}
function heZipFly(dt) {
  he.vy = 0;
  he.phi = 89 * DEG; he.s += (HE.zip.up - he.s) * Math.min(1, 5 * dt);
  he.y += he.s * dt;
  he.psi += wrapPi(he.psiT - he.psi) * Math.min(1, 3 * dt);
  const h = heHit(he.x, he.y, he.z, HE.grid.body);
  if (heUnder(h, he.s, dt)) return;
  if (h) { he.x += h.nx * h.d; he.z += h.nz * h.d; if (h.ny > 0) he.y += h.ny * h.d; }
  // (as soon as a leap from here would be clear, whichever way it has to go: no higher than he needs)
  he.planT -= 1;
  let go = he.y >= he.zipTo;
  if (!go && he.modeT > 0.4 && he.planT <= 0) {
    he.planT = HE.plan.every;
    const S = { ...heCopy(he), phi: 60 * DEG, s: 22, turn: 0, mode: "fly" }, p = hePlan(S, true);
    go = !!p && p.clear >= HE.plan.ahead;
  }
  if (go) { heLetGo(); he.phi = 60 * DEG; he.s = 22; he.turn = 0; heMode("fly"); he.planT = 0; const p = hePlan(null, true); if (p) he.psi = he.psiT = p.psi; }
}
function heLegFly(dt) {
  const l = he.leg;
  l.t += dt;
  const u = Math.min(1, l.t / l.T);
  heLegAt(l, u, heLp);
  he.x = heLp[0]; he.y = heLp[1]; he.z = heLp[2];
  const vh = Math.hypot(heLp[3], heLp[5]);
  if (vh > 2) { const w = wrapPi(Math.atan2(-heLp[3], -heLp[5]) - he.psi); he.turn += (clamp(w * 5, -3, 3) - he.turn) * Math.min(1, 6 * dt); he.psi += he.turn * dt; }
  he.phi = Math.atan2(heLp[4], Math.max(vh, 0.5)); he.s = Math.hypot(vh, heLp[4]);
  if (he.line.on && he.line.k >= 1 && !he.line.taut) { he.line.taut = 1; heTwang(); }
  if (he.line.on && u > 0.72) heLetGo();
  if (u >= 1) { if (l.to) hePutOn(l.to); else heFree(); }   // (v283: a leg to a robber ends in the air)
}
function heWind(dt) {
  const W = HE.wind, want = he.mode === "stand" ? 0 : clamp((state.speed - W.from) / (W.full - W.from), 0, 1);
  he.windK += (want - he.windK) * Math.min(1, 4 * dt);
  if (he.windK < 0.01 && want === 0) he.windK = 0;
  setReentryRoar(he.windK * he.windK * W.gain);
}

// ---- VISUALS: him, his line, his scarf, the air -----------------------------------------
// (built when he is first picked, on the kit's own random stream; nothing of it exists before)
const heV = [0, 1, 2, 3, 4, 5, 6, 7].map(() => new THREE.Vector3()), heQ = new THREE.Quaternion(), heQ2 = new THREE.Quaternion(), heM4 = new THREE.Matrix4();
const heDown = new THREE.Vector3(0, -1, 0), heUpV = new THREE.Vector3(0, 1, 0), heFwdV = new THREE.Vector3(0, 0, 1);
let heSeed = 0x51c9b3d1;
function heRnd() { heSeed = (heSeed * 1664525 + 1013904223) >>> 0; return heSeed / 4294967296; }
// one mesh of many coloured shapes: [colour, geometry, x, y, z, rx, ry, rz, sx, sy, sz]
function hePart(list, mat) {
  const pos = [], nor = [], col = [], o = new THREE.Object3D(), c = new THREE.Color(), nm = new THREE.Matrix3(), v = new THREE.Vector3();
  for (const [color, geo, x, y, z, rx, ry, rz, sx, sy, sz] of list) {
    o.position.set(x || 0, y || 0, z || 0); o.rotation.set(rx || 0, ry || 0, rz || 0); o.scale.set(sx || 1, sy || 1, sz || 1); o.updateMatrix();
    nm.getNormalMatrix(o.matrix); c.setHex(color);
    const g = geo.index ? geo.toNonIndexed() : geo;
    for (let i = 0; i < g.attributes.position.count; i++) {
      v.fromBufferAttribute(g.attributes.position, i).applyMatrix4(o.matrix); pos.push(v.x, v.y, v.z);
      v.fromBufferAttribute(g.attributes.normal, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z);
      col.push(c.r, c.g, c.b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  return new THREE.Mesh(g, mat);
}
function buildHeroModel() { return vkQuiet(0, heBuildModel); }
function heBuildModel() {
  const P = TUNE.palette, O = heHue("body"), T = heHue("limbs"), Y = heHue("line"), G2 = heHue("glass"), K = P.ink;
  const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true, emissive: 0x20201e });
  const cyl = (a, b, h, n) => new THREE.CylinderGeometry(a, b, h, n || 12), ball = (q) => new THREE.SphereGeometry(q, 14, 10), box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
  const outer = new THREE.Group(), g = new THREE.Group();
  // his mark, a kite: two colours on a dark edge; big on his back, where the camera is, and small on his chest
  // (its two sticks crossed, and a tail with bows: plainly a kite)
  const kite = (z, k, turn) => {
    const s = Math.cos(turn), y = 0.47 - 0.25 * k;
    return [...kiteAt(z - s * 0.004, k * 1.22, turn, K, K), ...kiteAt(z, k, turn, Y, T),
      [K, box(0.022 * k, 0.42 * k, 0.008), 0, 0.47 - 0.04 * k, z + s * 0.002], [K, box(0.28 * k, 0.022 * k, 0.008), 0, 0.47, z + s * 0.002],
      ...[0, 1, 2].flatMap(i => [[K, box(0.02, 0.075, 0.01), (i % 2 ? 1 : -1) * 0.012 * k, y - 0.05 - i * 0.065, z, 0, 0, (i % 2 ? 1 : -1) * 0.5],
        [i % 2 ? T : Y, box(0.085 * k, 0.034, 0.014), (i % 2 ? -1 : 1) * 0.014 * k, y - 0.075 - i * 0.065, z + s * 0.004, 0, 0, (i % 2 ? 1 : -1) * 0.35]])];
  };
  const kiteAt = (z, k, turn, c1, c2) => {
    const G = new THREE.BufferGeometry(), a = 0.17 * k, b = 0.14 * k, c = 0.25 * k;
    G.setAttribute("position", new THREE.Float32BufferAttribute([0, a, 0, -b, 0, 0, 0, 0, 0, 0, 0, 0, b, 0, 0, 0, a, 0], 3)); G.computeVertexNormals();
    const H = new THREE.BufferGeometry();
    H.setAttribute("position", new THREE.Float32BufferAttribute([-b, 0, 0, 0, -c, 0, 0, 0, 0, 0, 0, 0, 0, -c, 0, b, 0, 0], 3)); H.computeVertexNormals();
    return [[c1, G, 0, 0.47, z, 0, turn, 0], [c2, H, 0, 0.47, z, 0, turn, 0]];
  };
  const body = hePart([
    [O, cyl(0.25, 0.17, 0.46, 14), 0, 0.36, 0, 0, 0, 0, 1, 1, 0.78], [O, ball(0.2), 0, 0.57, 0, 0, 0, 0, 1.28, 0.62, 0.95],
    [T, cyl(0.17, 0.19, 0.2, 14), 0, 0.04, 0, 0, 0, 0, 1, 1, 0.82], [Y, cyl(0.186, 0.186, 0.07, 14), 0, 0.14, 0, 0, 0, 0, 1, 1, 0.84],
    ...kite(0.235, 1.16, 0), ...kite(-0.215, 0.72, Math.PI),
    // the scarf's knot round his neck; the mask, over his whole head; the round goggles on their strap
    [Y, cyl(0.13, 0.17, 0.1, 12), 0, 0.68, 0], [T, ball(0.19), 0, 0.87, 0, 0, 0, 0, 0.96, 1.1, 1],
    [K, cyl(0.197, 0.197, 0.115, 18), 0, 0.89, 0], [Y, cyl(0.203, 0.203, 0.07, 18), 0, 0.89, 0], [K, box(0.07, 0.1, 0.03), 0, 0.89, 0.2],
    [Y, cyl(0.076, 0.076, 0.06, 16), -0.08, 0.89, -0.17, Math.PI / 2], [Y, cyl(0.076, 0.076, 0.06, 16), 0.08, 0.89, -0.17, Math.PI / 2],
    [G2, cyl(0.055, 0.055, 0.07, 14), -0.08, 0.89, -0.173, Math.PI / 2], [G2, cyl(0.055, 0.055, 0.07, 14), 0.08, 0.89, -0.173, Math.PI / 2],
  ], mat);
  g.add(body);
  const joint = (parent, x, y, z) => { const j = new THREE.Group(); j.position.set(x, y, z); parent.add(j); return j; };
  const J = {};
  for (const [n, sx] of [["L", -1], ["R", 1]]) {
    const sh = J["a" + n] = joint(g, sx * 0.29, 0.57, 0), el2 = J["e" + n] = joint(sh, 0, -0.3, 0);
    sh.add(hePart([[O, ball(0.095), 0, 0, 0], [O, cyl(0.082, 0.07, 0.3), 0, -0.15, 0]], mat));
    const fore = [[T, ball(0.075), 0, 0, 0], [T, cyl(0.07, 0.062, 0.26), 0, -0.13, 0], [Y, cyl(0.078, 0.078, 0.045), 0, -0.2, 0], [T, ball(0.082), 0, -0.3, 0]];
    fore.push([Y, cyl(0.05, 0.05, 0.05, 12), 0, -0.375, 0]);   // the round spot in his palm, where the line comes out
    el2.add(hePart(fore, mat));
    const hip = J["l" + n] = joint(g, sx * 0.105, 0, 0), kn = J["k" + n] = joint(hip, 0, -0.43, 0);
    hip.add(hePart([[T, ball(0.105), 0, 0, 0], [T, cyl(0.105, 0.085, 0.43), 0, -0.215, 0]], mat));
    kn.add(hePart([[O, ball(0.088), 0, 0, 0], [O, cyl(0.09, 0.078, 0.38), 0, -0.2, 0], [Y, cyl(0.1, 0.1, 0.06), 0, -0.06, 0], [K, box(0.15, 0.09, 0.28), 0, -0.42, -0.05]], mat));
  }
  g.scale.setScalar(HE.height / 1.92);
  outer.add(g);
  outer.rotation.order = "YXZ";
  outer.userData.J = J; outer.userData.g = g;
  outer.userData.noShatter = true;
  // --- the line: a dozen short rods, one draw; the pad on its end; the scarf; the air's streaks
  const B = he.built = {};
  const N = HE.line;
  const ym = new THREE.MeshBasicMaterial({ color: Y });
  B.line = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 6, 1, true), ym, N.segs);
  B.edge = new THREE.InstancedMesh(B.line.geometry, new THREE.MeshBasicMaterial({ color: K, side: THREE.BackSide }), N.segs);
  // the splat where it sticks: a bright star flat on the wall, pale on yellow on a dark edge
  const star = (r, y, c, n) => { const G = new THREE.CircleGeometry(r, n * 2), a = G.attributes.position; for (let i = 1; i < a.count; i++) if (i % 2 === 0) { a.setX(i, a.getX(i) * 0.55); a.setY(i, a.getY(i) * 0.55); } return [c, G, 0, y, 0, -Math.PI / 2]; };
  B.star = hePart([star(1.2, 0.02, K, 9), star(1.02, 0.05, Y, 9), star(0.62, 0.08, O, 9), star(0.4, 0.11, P.white, 9)], new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  B.pad = hePart([[O, cyl(0.5, 0.8, 0.35, 16), 0, 0.18, 0], [Y, cyl(0.28, 0.28, 0.5, 12), 0, 0.4, 0]], mat);
  B.pad.scale.setScalar(N.pad);
  const C = HE.scarf, ns = C.n - 1, sp = new Float32Array(ns * 6 * 3), sc = new Float32Array(ns * 6 * 3), c1 = new THREE.Color();
  for (let i = 0; i < ns; i++) { c1.setHex([Y, O, T][i % 3]); for (let v = 0; v < 6; v++) { sc[(i * 6 + v) * 3] = c1.r; sc[(i * 6 + v) * 3 + 1] = c1.g; sc[(i * 6 + v) * 3 + 2] = c1.b; } }
  const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.BufferAttribute(sp, 3)); sg.setAttribute("color", new THREE.BufferAttribute(sc, 3));
  B.scarf = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  B.pts = []; for (let i = 0; i < C.n; i++) B.pts.push(new THREE.Vector3(he.x, he.y, he.z));
  const A = HE.streaks, ag = new THREE.BufferGeometry(); ag.setAttribute("position", new THREE.BufferAttribute(new Float32Array(A.n * 6), 3));
  B.streaks = new THREE.LineSegments(ag, new THREE.LineBasicMaterial({ color: P.white, transparent: true, opacity: 0, depthWrite: false }));
  B.air = []; for (let i = 0; i < A.n; i++) B.air.push(new THREE.Vector3(0, -1e4, 0));
  for (const o of [B.line, B.edge, B.star, B.pad, B.scarf, B.streaks]) { o.frustumCulled = false; o.visible = false; o.userData.heroFx = true; outer.add(o); }
  return outer;
}
// (his line, his scarf and the streaks are children of the model, so they go when it goes; each is written in the
// world's own coordinates, and its matrix undoes the model's place)
function heShow() {
  const B = he.built; if (!B) return;
  B.scarf.visible = true;
  B.pts.forEach((p, i) => p.set(he.x + Math.sin(he.psi) * 0.4, he.y + 1.1 - i * 0.3, he.z + Math.cos(he.psi) * 0.4));
}

// The poses: shoulder forward/out, elbow, hip forward/out, knee (radians), left then right
const HE_POSE = {
  //        aL     aLz   eL    aR    aRz   eR    lL    lLz   kL    lR    lRz   kR
  stand:  [ 0.1,  0.85, 0.2,  0.1,  0.85, 0.2,  0.05, 0.2,  0,    -0.05, 0.2,  0 ],
  crouch: [-0.9,  0.3,  0.5, -0.9,  0.3,  0.5,  1.35, 0.15, -2.1, 1.25, 0.15, -2.0],
  down:   [-0.7,  0.6,  0.3,  2.9,  0.1,  0,   -0.75, 0.1, -0.6, -1.05, 0.08, -1.0],
  upward: [ 0.6,  1.0,  0.3,  2.9,  0.1,  0,    1.6,  0.14, -0.15, 1.3, 0.12, -0.4],
  rise:   [ 2.95, 0.12, 0,   -0.4,  0.35, 0.2, -0.15, 0.06, -0.1, 0.9,  0.08, -1.7],
  fall:   [ 0.5,  1.25, 0.2,  0.5,  1.25, 0.2,  0.35, 0.3,  -0.7, -0.35, 0.3, -0.5],
  glide:  [ 0.15, 1.5,  0,    0.15, 1.5,  0,   -0.1,  0.16, -0.1, -0.1, 0.16, -0.1],
  tuck:   [ 1.3,  0.2,  1.0,  1.3,  0.2,  1.0,  2.1,  0.1,  -2.3, 2.1,  0.1,  -2.3],
  reach:  [ 0.6,  0.7,  0.4,  2.8,  0.1,  0,    0.7,  0.1,  -1.2, -0.3, 0.1,  -0.6],
};
function hePoseModel(m, dt) {
  const u = m.userData, J = u.J, B = he.built;
  if (!J || !B) return;
  // --- how he holds himself
  let pose = HE_POSE.stand, bp = 0, aim = 0, br = 0;
  // along the line he hangs on: his whole body leans to it, forward coming down, back going up, and over to its side
  const ln = he.line, A = HE.lean, hung = ln.on && ln.k >= 1;
  const hang = () => {
    const dx = ln.x - he.x, dz = ln.z - he.z, up = Math.max(6, ln.y - he.y), f = -Math.sin(he.psi) * dx - Math.cos(he.psi) * dz, r = Math.cos(he.psi) * dx - Math.sin(he.psi) * dz;
    bp = clamp(-Math.atan2(f, up) * A.line + he.phi * A.arc, -A.max * DEG, A.max * DEG); br = clamp(-Math.atan2(r, up) * A.side, -A.sideMax * DEG, A.sideMax * DEG);
  };
  const lift = he.s * Math.sin(he.phi);
  if (he.mode === "stand") pose = he.crouch > 0 || he.modeT < 0.22 ? HE_POSE.crouch : HE_POSE.stand;
  else if (he.mode === "swing") {   // his legs back behind him on the way down, swept through the bottom, kicked out ahead at the top
    const u = clamp((he.phi + 0.45) / 0.95, 0, 1), w = u * u * (3 - 2 * u);
    pose = HE_POSE.down.map((v, i) => lerp(v, HE_POSE.upward[i], w)); aim = 1; bp = he.phi * 0.9; if (hung) hang();
  }
  else if (he.mode === "zip") { pose = HE_POSE.reach; aim = 1; bp = 0; }
  else if (he.mode === "wall") { pose = HE_POSE.reach; bp = 0.9; }
  else if (he.mode === "leg") {
    const k = he.leg ? he.leg.t / he.leg.T : 1;
    pose = k > 0.8 ? HE_POSE.crouch : he.line.on ? HE_POSE.reach : HE_POSE.fall; aim = he.line.on ? 1 : 0; bp = k > 0.8 ? 0 : -0.35;
  } else if (!he.held && lift < 0) { pose = HE_POSE.glide; bp = -1.25; }
  else if (lift > 3) { pose = HE_POSE.rise; bp = -0.45; }
  else { pose = he.line.on ? HE_POSE.reach : HE_POSE.fall; aim = he.line.on ? 1 : 0; bp = -0.7; if (hung) hang(); }
  if (he.flip > 0) { he.flip = Math.max(0, he.flip - dt / 0.85); if (he.flip > 0.2) { pose = HE_POSE.tuck; aim = 0; } }
  const k = Math.min(1, 9 * dt), c = he.pose || (he.pose = HE_POSE.stand.slice());
  for (let i = 0; i < 12; i++) c[i] += (pose[i] - c[i]) * k;
  he.bp = (he.bp || 0) + (bp - (he.bp || 0)) * Math.min(1, 6 * dt);
  he.aim = (he.aim || 0) + (aim - (he.aim || 0)) * Math.min(1, 12 * dt);
  const run = he.mode === "wall" ? Math.sin(he.modeT * 16) : 0, breath = he.mode === "stand" ? Math.sin(gameMs() * 0.0022) * 0.04 : 0;
  J.aL.rotation.set(c[0] - run, 0, -c[1] - breath); J.eL.rotation.set(c[2], 0, he.mode === "stand" ? 1.35 * (c[1] > 0.6 ? 1 : 0.4) : 0);
  J.aR.rotation.set(c[3] + run, 0, c[4] + breath); J.eR.rotation.set(c[5], 0, he.mode === "stand" ? -1.35 * (c[4] > 0.6 ? 1 : 0.4) : 0);
  J.lL.rotation.set(c[6] + run, 0, -c[7]); J.kL.rotation.set(c[8], 0, 0);
  J.lR.rotation.set(c[9] - run, 0, c[10]); J.kR.rotation.set(c[11], 0, 0);
  const e = 1 - he.flip, fl = he.flip > 0 ? -(e * e * (3 - 2 * e)) * Math.PI * 2 : 0;
  m.position.set(he.x, he.y - (he.mode === "stand" && c[6] > 0.4 ? (c[6] - 0.05) * 0.55 : 0), he.z);
  m.scale.setScalar(1);
  he.roll = (he.roll || 0) + (-he.turn * 0.25 - br - (he.roll || 0)) * Math.min(1, 5 * dt);
  m.rotation.set(he.bp + fl, he.psi, -he.roll);
  m.updateMatrixWorld(true);
  // the arm that holds the line points up it
  const l = he.line;
  if (he.aim > 0.02 && (l.on || l.back > 0)) {
    heV[0].setFromMatrixPosition(J.aR.matrixWorld); heV[1].set(l.x, l.y, l.z).sub(heV[0]).normalize();
    heV[1].applyQuaternion(m.getWorldQuaternion(heQ).invert());
    heQ2.setFromUnitVectors(heDown, heV[1]); J.aR.quaternion.slerp(heQ2, he.aim);
    J.aR.updateMatrixWorld(true);
  }
  heV[2].set(0, -0.39, 0).applyMatrix4(J.eR.matrixWorld);   // the palm of his hand
  heM4.copy(m.matrixWorld).invert();
  for (const o of [B.line, B.edge, B.star, B.pad, B.scarf, B.streaks]) { o.matrixAutoUpdate = false; o.matrix.copy(heM4); }
  heDrawLine(dt, B, heV[2]);
  heDrawScarf(dt, B, heV[3].set(0, 0.68, 0.17).applyMatrix4(u.g.matrixWorld));
  heDrawAir(dt, B);
  m.updateMatrixWorld(true);
}
function heDrawLine(dt, B, h) {
  const N = HE.line, l = he.line;
  if (l.on) l.k = Math.min(1, l.k + dt / N.shoot); else l.back = Math.max(0, l.back - dt / N.back);
  const show = l.on || l.back > 0;
  B.line.visible = B.edge.visible = B.pad.visible = show;
  l.pop = l.on && l.k >= 1 ? (l.pop || 0) + dt : 0;
  B.star.visible = l.pop > 0;
  if (!show) return;
  const f = l.on ? l.k : l.back;   // (always straight: a line he hangs on is taut, and it goes out and comes back as fast as a whip)
  const at = (u, o) => o.set(lerp(h.x, l.x, u * f), lerp(h.y, l.y, u * f), lerp(h.z, l.z, u * f));
  for (let i = 0; i < N.segs; i++) {
    const a = at(i / N.segs, heV[4]), b = at((i + 1) / N.segs, heV[5]), d = heV[6].subVectors(b, a), len = d.length() || 1e-3;
    heQ.setFromUnitVectors(heUpV, d.multiplyScalar(1 / len));
    // (a little thicker the further it is from the camera, so all of it reads)
    const q = clamp(heV[7].subVectors(camera.position, a).dot(d), 0, len), dc = heV[7].copy(a).addScaledVector(d, q).distanceTo(camera.position), w = N.r * Math.min(1, dc / 9) * (0.7 + Math.min(2.2, dc / 45));
    if (!B.m4) B.m4 = new THREE.Matrix4();
    a.add(b).multiplyScalar(0.5);
    B.line.setMatrixAt(i, B.m4.compose(a, heQ, heV[7].set(w, len, w)));
    B.edge.setMatrixAt(i, B.m4.compose(a, heQ, heV[7].set(w * N.edge, len, w * N.edge)));
  }
  B.line.instanceMatrix.needsUpdate = B.edge.instanceMatrix.needsUpdate = true;
  // the pad: flat on the wall it is on; on its way there or back, square to the line
  at(1, heV[4]);
  if (l.on && l.k >= 1) heV[5].set(l.nx, 0, l.nz); else heV[5].set(h.x - l.x, h.y - l.y, h.z - l.z).normalize();
  heQ.setFromUnitVectors(heUpV, heV[5]);
  if (B.star.visible) {   // it bursts out over its size and settles
    const u = Math.min(1, l.pop / N.pop), k = N.star * (u < 0.45 ? 0.3 + u / 0.45 * 1.25 : 1.55 - (u - 0.45) / 0.55 * 0.55);
    B.star.matrix.copy(heM4).multiply(B.m4.compose(heV[6].copy(heV[4]).addScaledVector(heV[5], 0.25), heQ, heV[7].set(k, 1, k)));
  }
  B.pad.matrix.copy(heM4).multiply(B.m4.compose(heV[4], heQ, heV[7].setScalar(N.pad * (l.on ? 1 : clamp(l.back * 1.4 - 0.5, 0.01, 1)) * (1 + 0.4 * Math.max(0, 1 - Math.abs(l.k - 1) * 8)))));
}
// the scarf follows his neck the way a kite's tail follows a kite: each piece no further than its length from the last,
// falling and fluttering a little
function heDrawScarf(dt, B, neck) {
  const C = HE.scarf, p = B.pts, t = gameMs() * 0.001;
  B.scarf.visible = true;
  if (p[0].distanceTo(neck) > 30) p.forEach((q, i) => q.copy(neck).setY(neck.y - i * 0.2));   // put somewhere new
  p[0].copy(neck);
  const to = he.line.on ? -Math.sign((he.line.x - he.x) * Math.cos(he.psi) - (he.line.z - he.z) * Math.sin(he.psi)) || 1 : B.sideTo || 1;
  B.sideTo = to; B.sideK = (B.sideK || 0) + clamp(to - (B.sideK || 0), -C.swap * 2 * dt, C.swap * 2 * dt);
  const sx = Math.cos(he.psi), sz = -Math.sin(he.psi), bx = Math.sin(he.psi), bz = Math.cos(he.psi), still = he.mode === "stand" ? 1 : 0;
  for (let i = 1; i < C.n; i++) {
    const q = p[i], w = Math.sin(t * C.drag * 1.5 - i * 0.8) * C.flutter * i / C.n;
    // in the air it goes with him, streaming out to the side away from his line: never up over his head, nor over his back
    if (!still) { const v = state.speed * dt * i / C.n, a = B.sideK * C.side * v, c = C.carry * dt; q.x += sx * a + he.vx * c; q.z += sz * a + he.vz * c; q.y += C.lift * v + he.vy * c; }
    q.y -= C.g * dt * 0.5; q.x += (sx * (w * 3 + still * 4) + bx * still * 0.8) * dt; q.z += (sz * (w * 3 + still * 4) + bz * still * 0.8) * dt; q.y += (still * 2.6 + w * 2.4) * dt;
    if (still) q.y = Math.max(q.y, he.y - HE.height / 2 + 0.15);
    const d = heV[4].subVectors(q, p[i - 1]), len = d.length() || 1e-4;
    if (len > C.seg) q.copy(p[i - 1]).addScaledVector(d, C.seg / len);
  }
  const a = B.scarf.geometry.attributes.position.array;
  const wide = i => C.w * (i % 3 === 0 && i > 0 ? 0.3 : 0.6) * (i === 0 ? 0.5 : 1);
  const side = (i, o) => {
    const q0 = p[Math.max(0, i - 1)], q1 = p[Math.min(C.n - 1, i + 1)];
    return o.subVectors(q1, q0).cross(heV[6].subVectors(camera.position, p[i])).normalize().multiplyScalar(wide(i));
  };
  let k = 0;
  const put = (q, s, g) => { a[k++] = q.x + s.x * g; a[k++] = q.y + s.y * g; a[k++] = q.z + s.z * g; };
  for (let i = 0; i < C.n - 1; i++) {
    const s0 = side(i, heV[4]), s1 = side(i + 1, heV[5]);
    put(p[i], s0, 1); put(p[i], s0, -1); put(p[i + 1], s1, 1); put(p[i + 1], s1, 1); put(p[i], s0, -1); put(p[i + 1], s1, -1);
  }
  B.scarf.geometry.attributes.position.needsUpdate = true;
}
// a few thin streaks of air, out at the sides of the picture and never over him
function heDrawAir(dt, B) {
  const A = HE.streaks, k = he.mode === "stand" ? 0 : clamp((state.speed - A.from) / (A.full - A.from), 0, 1), mt = B.streaks.material;
  mt.opacity += (k * A.op - mt.opacity) * Math.min(1, 5 * dt);
  B.streaks.visible = mt.opacity > 0.01;
  if (!B.streaks.visible) return;
  const v = heV[4].set(he.vx, he.vy, he.vz), sp = v.length() || 1; v.multiplyScalar(1 / sp);
  const r = heV[5].crossVectors(v, heUpV).normalize(), n = heV[6].crossVectors(r, v), a = B.streaks.geometry.attributes.position.array, L = A.len * sp;
  B.air.forEach((q, i) => {
    const along = (q.x - camera.position.x) * v.x + (q.y - camera.position.y) * v.y + (q.z - camera.position.z) * v.z;
    const off = heV[7].subVectors(q, camera.position).addScaledVector(v, -along).length();
    if (along < -2 || along > A.ahead * 1.6 || off > A.rOut * 2 || off < 2.5) {
      const th = heRnd() * Math.PI * 2, R = lerp(A.rIn, A.rOut, heRnd());
      q.set(he.x, he.y, he.z).addScaledVector(v, A.ahead * (0.35 + heRnd())).addScaledVector(r, Math.cos(th) * R).addScaledVector(n, Math.sin(th) * R);
    }
    a[i * 6] = q.x; a[i * 6 + 1] = q.y; a[i * 6 + 2] = q.z; a[i * 6 + 3] = q.x + v.x * L; a[i * 6 + 4] = q.y + v.y * L; a[i * 6 + 5] = q.z + v.z * L;
  });
  B.streaks.geometry.attributes.position.needsUpdate = true;
}

// ---- the camera -----------------------------------------------------------------------
// Behind him, a way back that grows with his speed, leaning into his turns. Everything it is made of is smooth (his
// heading and his velocity, eased), so it never jumps when a line is caught or let go. Where a building would come
// between, it goes up over him first (cam.elev, the lowest that is clear), and only then nearer.
function heCamera(dt) {
  const C = HE.cam;
  camera.up.set(0, 1, 0);
  const kb = krBack(), Cb = C.back + kb * KR.back, Cu = kb * KR.backUp;   // (v283: back from him with a parcel on his line; 0 with none)
  let c = he.cam;
  const fresh = !c;
  if (fresh) c = he.cam = { yaw: he.psi, elev: 0, k: 1, lx: 0, ly: 0, lz: 0, lean: 0, up: C.upStand, over: 0, gx: 0, gy: C.lookUp, gz: 0 };
  const e1 = (r) => fresh ? 1 : 1 - Math.exp(-r * dt);
  const look = krLook();   // (v283)
  c.yaw += wrapPi((look === null ? he.psi : look) - c.yaw) * e1(look !== null ? KR.wind.yaw / kr.slow : he.mode === "stand" ? 1.6 : C.yawRate);
  c.lx += (he.vx - c.lx) * e1(C.rate); c.ly += (he.vy - c.ly) * e1(C.yRate); c.lz += (he.vz - c.lz) * e1(C.rate);
  // how high it rides: down to his own height and under it through the bottom of a swing, so the walls stand over him
  const low = he.mode === "swing" ? clamp(1.25 - Math.abs(he.phi + 0.1) * 1.7, 0, 1) : 0;
  c.up += ((he.mode === "stand" ? C.upStand : lerp(C.up, C.upLow, low)) - c.up) * e1(C.upRate);
  const spot = (elev, k, o) => {
    const D = Math.hypot(Cb, c.up + Cu), a = Math.atan2(c.up + Cu, Cb) + elev, h = Math.cos(a) * D, tk = C.trail;
    return o.set(he.x + (Math.sin(c.yaw) * h - c.lx * tk) * k, he.y + 0.6 + (Math.sin(a) * D - c.ly * tk * 0.8) * k, he.z + (Math.cos(c.yaw) * h - c.lz * tk) * k);
  };
  const clearAt = (elev) => { const p = spot(elev, 1, heV[0]); return heClearTo(he.x, he.y + 0.6, he.z, p.x, p.y, p.z, C.clear); };
  // the lowest of the heights that is clear; with none, the clearest
  let want = 0, bestK = -1;
  for (const d of C.elev) { const k = clearAt(d * DEG); if (k > bestK + 0.02) { bestK = k; want = d * DEG; } if (k >= 1) break; }
  c.elev += (want - c.elev) * e1(want > c.elev ? C.elevRate * 2.4 : C.elevRate * 0.5);
  const k = clearAt(c.elev);
  c.k += (k - c.k) * e1(k < c.k ? C.in : C.out);
  const D = Math.hypot(Cb, c.up + Cu);
  const kk = Math.max(Math.min(c.k, k), Math.min(1, C.minBack / D));
  spot(c.elev, kk, camera.position);
  const gy = heGround(camera.position.x, camera.position.z) + 1.2;
  if (camera.position.y < gy) camera.position.y = gy;
  // pressed against a wall with nowhere behind him: over his head, gone to and come back from in `overT` s, never a cut
  const shut = heBlocked(camera.position.x, camera.position.y, camera.position.z, C.clear * 0.6);
  c.over = fresh ? (shut ? 1 : 0) : clamp(c.over + (shut ? dt : -dt) / C.overT, 0, 1);
  if (c.over > 0) {
    if (shut) { spot(c.elev, Math.max(k, 1.4 / D), camera.position); if (camera.position.y < gy) camera.position.y = gy; }   // (as near as is clear, on the way)
    const u = heClearTo(he.x, he.y + 0.6, he.z, he.x, he.y + D, he.z, C.clear);
    camera.position.lerp(heV[3].set(he.x + Math.sin(c.yaw) * 0.6, he.y + 0.6 + Math.max(2.6, D * u), he.z + Math.cos(c.yaw) * 0.6), c.over * c.over * (3 - 2 * c.over));
  }
  // it looks a little over him, the way he goes; coming down on a line, over towards where the line is stuck
  const l = he.line, on = l.on && he.phi < 0.1 && (he.mode === "swing" || he.mode === "fly"), dl = on ? Math.hypot(l.x - he.x, l.y - he.y, l.z - he.z) || 1 : 1;
  // (to the side only as far as the picture is wide: he stays well inside it, the iPad upright too)
  const rx = Math.cos(c.yaw), rz = -Math.sin(c.yaw), ax = on ? (l.x - he.x) / dl * C.catch : 0, az = on ? (l.z - he.z) / dl * C.catch : 0;
  const sd = ax * rx + az * rz, cut = clamp(sd, -C.catchSide * camera.aspect, C.catchSide * camera.aspect) - sd;
  c.gx += (ax + rx * cut - c.gx) * e1(C.catchRate); c.gz += (az + rz * cut - c.gz) * e1(C.catchRate);
  c.gy += ((on ? Math.max(C.lookUp, (l.y - he.y) / dl * C.catch) : C.lookUp) - c.gy) * e1(C.catchRate);
  lookV.set(he.x + c.lx * C.lead + c.gx, he.y + c.gy + c.ly * C.leadUp, he.z + c.lz * C.lead + c.gz);
  krLookAt(lookV, c, look !== null, dt);   // (v283: down a little to the robber while the line winds him up; nothing with no mission)
  // (looking ahead of him never takes him off the picture: no further than lookMax degrees off him, however near the camera is)
  const toHim = heV[1].set(he.x, he.y + 0.6, he.z).sub(camera.position).normalize(), ahead = heV[2].copy(lookV).sub(camera.position).normalize();
  const offHim = Math.acos(clamp(toHim.dot(ahead), -1, 1)), most = C.lookMax * DEG;
  if (offHim > most) {   // (turned back towards him, in the plane of the two)
    ahead.addScaledVector(toHim, -toHim.dot(ahead)).normalize();
    lookV.copy(camera.position).addScaledVector(toHim, Math.cos(most)).addScaledVector(ahead, Math.sin(most));
  }
  camera.lookAt(lookV);
  c.lean += (clamp(-he.turn / DEG * C.lean, -C.leanMax, C.leanMax) - c.lean) * e1(C.leanRate);
  camera.rotateZ(c.lean * DEG * -1);
}
