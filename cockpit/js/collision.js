"use strict";
// Pieces hidden by a shatter (player crash or missile hit). They restore on
// their own timer so a missile-shattered building never lingers as an invisible
// wall waiting for the *player* to crash. A hidden piece is also skipped by
// collision so nothing solid is ever invisible.
const hiddenPieces = [];
const hiddenTownIdx = new Set();
let shatterTimer = 0;
const MAX_HIDDEN_PIECES = 24;

function isSolidHidden(b) {
  // a parked car knocked spinning, or one too far off to be drawn
  if (b.park) return b.park.gone > 0 || !b.park.drawn;
  // `noSolid`: standing there but not a wall -- a set-piece tower part-way through
  // its collapse, say. Nothing visible-and-solid is ever left inconsistent.
  if (b.mesh) return b.mesh.visible === false || !!b.mesh.userData.noSolid || (b.mesh.parent && b.mesh.parent.visible === false);
  if (b.idx !== undefined) return hiddenTownIdx.has(b.idx);
  return false;
}

function shatterAround(px, py, pz) {
  forEachSolid(b => {
    if (hiddenPieces.length >= MAX_HIDDEN_PIECES) return;
    if (isSolidHidden(b)) return;
    if (b.mesh && b.mesh.userData.noShatter) return;   // set-piece collapses are choreographed, not blast-deleted
    const dx = Math.max(b.x - b.hw - px, px - (b.x + b.hw), 0);
    const dz = Math.max(b.z - b.hd - pz, pz - (b.z + b.hd), 0);
    const dy = Math.max(b.y0 - py, py - b.y1, 0);
    if (dx * dx + dz * dz + dy * dy > 70 * 70) return;
    if (b.mesh) {
      b.mesh.visible = false;
      hiddenPieces.push({ kind: "mesh", mesh: b.mesh });
    } else if (b.idx !== undefined) {
      const m = new THREE.Matrix4();
      buildingInst.getMatrixAt(b.idx, m);
      hiddenPieces.push({ kind: "town", idx: b.idx, mat: m, gen: buildingGen });
      hiddenTownIdx.add(b.idx);
      dummyObj.position.set(0, -9999, 0);
      dummyObj.scale.setScalar(0.001);
      dummyObj.updateMatrix();
      buildingInst.setMatrixAt(b.idx, dummyObj.matrix);
      buildingInst.instanceMatrix.needsUpdate = true;
    }
  }, px, pz, 71);
  if (hiddenPieces.length) shatterTimer = TUNE.shatterRestoreDelay;
}

function restoreShattered() {
  for (const h of hiddenPieces) {
    if (h.kind === "mesh") h.mesh.visible = true;
    else {
      // Skip if the town instance pool was rebuilt underneath us (idx now belongs
      // to a different building); rebuildBuildings already wrote a fresh matrix.
      if (h.gen === buildingGen && hiddenTownIdx.has(h.idx)) {
        buildingInst.setMatrixAt(h.idx, h.mat);
        buildingInst.instanceMatrix.needsUpdate = true;
      }
    }
  }
  hiddenPieces.length = 0;
  hiddenTownIdx.clear();
  shatterTimer = 0;
}

function updateShatter(dt) {
  if (shatterTimer <= 0) return;
  shatterTimer -= dt;
  if (shatterTimer <= 0) restoreShattered();
}

// THE ONE WALL LAW, for every vehicle in the world frame (solids.js has the
// registry and the rule). Who he is decides only three numbers, all from the
// vehicle contract: his class (what may block him), his radius, and his crawl
// speed. Over the crawl a bang and a free reassembly -- his own (`vehWallHit`)
// if he knows how, the shared explode-to-safePos if not; at or under it a shove
// straight out of the thing, and his speed mostly gone.
//
// baseY (optional): the body's lowest point. A box whose top is under that is
// ground to stand on, not a wall -- the capsule's reference point sits below its
// base, so without this it "hit" the launch mount 3 m above it.
function resolveSolidWalls(baseY) {
  // Ask the VEHICLE, not the flight phase. This line used to read
  // `state.phase !== "AIRBORNE" && state.phase !== "CLIMB_AWAY"`, and the car
  // sets `phase = "TAXI"` at the top of every one of its frames as a way of
  // saying "not flying" -- so the car's call below returned here, every frame,
  // for the life of the coast road. Nothing it drove at was ever solid.
  if (!vehSolid()) return;
  flags.wallChecks = (flags.wallChecks || 0) + 1;
  // on the ground, the way out of anything is sideways (solids.js `flat`)
  const flat = state.phase !== "AIRBORNE" && state.phase !== "CLIMB_AWAY";
  const hit = solidQuery(state.x, state.y, state.z, vehSolidR(), vehSolidClass(), baseY, null, flat);
  if (!hit) return;
  flags.wallHits = (flags.wallHits || 0) + 1;
  const best = hit;
  const kind = vehKind(), crawl = Math.abs(state.speed) <= vehCrawl();
  solidCount(kind, hit.kind, crawl ? "shove" : "crash");
  // A vehicle that knows how it bangs handles its own: the shared path below
  // ends at `safePos`, which only the aeroplane ever reads back.
  if (vehWallHit(best, hit)) return;
  if (crawl) { solidShove(best); return; }
  shatterAround(state.x, state.y, state.z);
  triggerExplosion(state.x, state.y, state.z, clamp(state.speed / 80, 0, 1));
  state.exploding = true;
  state.explodeTimer = TUNE.reassembleDelay;
  safePos.x = state.x + (best.nx || 0) * 30;
  safePos.z = state.z + (best.nz || 0) * 30;
  safePos.y = Math.max(
    Math.max(terrainEff(safePos.x, safePos.z), TUNE.waterLevel) + 60,
    state.y + 40,
    best.ny ? hit.b.y1 + 40 : -Infinity
  );
  if (LOOK.isNew) lookDuskSafe(safePos, undefined, hit.b);   // (?look=new only: clear of the dusk's cables too, lookdusksolids.js)
}

// At a crawl: out of it by as far as he is in, plus a hand's width, and most of
// the speed gone. Horizontal only for anything on the ground -- a shove never
// lifts a wheel.
function solidShove(hit) {
  const k = hit.d + 0.3;
  const onGround = state.phase !== "AIRBORNE" && state.phase !== "CLIMB_AWAY";
  let nx = hit.nx || 0, nz = hit.nz || 0, ny = onGround ? 0 : (hit.ny || 0);
  if (onGround && !nx && !nz) return;
  state.x += nx * k; state.z += nz * k; state.y += ny * k;
  state.speed *= 0.35;
  noiseBurst(0.12, 220, 0.2, 0);
  flags.solidShoves = (flags.solidShoves || 0) + 1;
}
