"use strict";
// DK3 -- EVERYTHING THE DUSK ADDED IS SOLID, OUT OF REACH, OR GONE (part of scripts/dusk_checks.js; `?look=new`).
// The parent, 2026-12-15: "Everything he can see is solid or out of reach (bridge cables and piers, lamp posts, boats),
// registered the normal way." and "Nothing he can see and pass through."
//
//   DK3a THE SWEEP. Every triangle of every mesh the dusk added (userData.lookDusk), put into the world: one with an
//        edge of SMALL m or more must lie within TOL m of a record of the one registry that blocks aircraft (its centre
//        and three points toward its corners), or its mesh must be on the listed exemptions (EXEMPT, each with its
//        reason). What was taken out of the picture instead (lkSol.removed) is reported.
//   DK3b EACH KIND IS MET. For every kind of dusk solid (lkSol.n) the plane is flown level into one at cruise through
//        its own update: the alarm sounds before the bang (for a rod: the rods' own sweep, lookDuskThinAhead, at least
//        half a second ahead), the bang is against that kind, he is whole again within the usual time near where it
//        happened, and flies on with no second bang. The car into a street lamp post and a lane's; the boat into a
//        pier, the ferry and the tug: a bang against it, back where it happened, and off again under a held finger.
//   DK3d (v265) THE GROUND AND THE WATER BANG TOO. The plane brought down 45 m and 110 m short of a hanger, a cable (five
//        places along the bridge), a mast and a post, heading at it: put back where it happened, clear, and on hands-off
//        for 5 s with no second bang (lookDuskSafe asks the way on). The helicopter lands. The boat at a second pier. (v266, the review: the piers are drawn and NOT solid now; the boat goes THROUGH every pier line, a finger held, with no bang -- dkRiverRun.)
//   DK3c THE CAR'S NEW YORK (v267: one street in 4 a night, a different quarter each night). Each street, both ways, a finger held: straight, and with a full steer held left and held
//        right. Straight: not one bang against anything the dusk added. A full steer held between junctions takes him
//        off the street into the wall today (a bang); with the posts it may be the post beside that wall instead, but
//        NEVER while his car's middle is on the carriageway (the record the wall law hit is read, and where he was).
//        And three minutes round the city from the first avenue, a full steer held (he turns at every junction): none.
const SMALL = 1.5, TOL = 0.75;
// meshes of the dusk that need no solid, and why (by what lookAtmo calls them)
const EXEMPT = { blob: "the shadow under him: a flat disc on the ground, no height" };

function dk3Install() {
  const L = window.__lp, st = L.state, K = window.dk3 = {};
  L.noRender = true;
  const RV = { plane: TUNE.solid.r.plane !== undefined ? TUNE.solid.r.plane : 3 };
  const upd = n => { for (let i = 0; i < n; i++) L.update(1 / 60); };
  const sea = (x, z) => seaLevelAt(x, z), gnd = (x, z) => Math.max(terrainEff(x, z), seaLevelAt(x, z));
  const bangs = () => { const f = L.flags; return (f.exploded || 0) + (f.carCrashes || 0) + (f.boatCrashes || 0) + (f.yachtCrashes || 0); };
  K.recs = what => { const out = []; forEachSolid(b => { if (b.dusk === what) out.push(b); }); if (lkSol.pass) for (const b of lkSol.pass.list) if (b.dusk === what) out.push(b); return out; };   // (v266: and the kinds that are drawn and not solid, from their own list)
  K.pass = () => { const P = TUNE.dusk.solid.pass, inReg = {}; forEachSolid(b => { if (b.dusk && P.indexOf(b.dusk) >= 0) inReg[b.dusk] = (inReg[b.dusk] || 0) + 1; }); return { list: P, n: lkSol.pass ? Object.assign({}, lkSol.pass.n) : {}, inReg, thin: lkSol.nThin, ahead: lookDuskThinAhead() }; };
  K.kinds = () => Object.assign({}, lkSol.n);
  const mid = b => b.cap ? [(b.cap.a[0] + b.cap.b[0]) / 2, (b.cap.a[1] + b.cap.b[1]) / 2, (b.cap.a[2] + b.cap.b[2]) / 2] : b.o3 ? b.o3.c.slice() : [b.x, (b.y0 + b.y1) / 2, b.z];
  const near = (what, x, y, z, r) => { let hit = false; forEachSolid(b => { if (!hit && b.dusk === what && solidTest(b, x, y, z, r)) hit = true; }, x, z, r + 2); return hit; };
  // the record his vehicle's wall hit is against, this frame (collision.js hands every hit to vehWallHit)
  K.lastHit = null;
  { const orig = vehWallHit; vehWallHit = function (push, hit) { K.lastHit = hit && hit.b ? hit.b : null; return orig.apply(this, arguments); }; }
  K.anyDuskNear = (x, y, z, r) => { let w = null; forEachSolid(b => { if (!w && b.dusk && solidTest(b, x, y, z, r)) w = b.dusk; }, x, z, r + 2); return w; };

  // ---- DK3a ----
  K.sweep = (SMALL, TOL, EXEMPT) => {
    if (typeof lookDrawRead === "function") lookDrawRead();   // (a frame drawn: the two boats' meshes are where the water clock has them, as their boxes are)
    const cell = 40, G = new Map(), key = (i, j) => i * 65537 + j;
    let nrec = 0;
    forEachSolid(b => {
      if (!solidBlocks(b, SOLID.AIR)) return;
      nrec++;
      for (let i = Math.floor((b.x - b.hw - TOL) / cell); i <= Math.floor((b.x + b.hw + TOL) / cell); i++) for (let j = Math.floor((b.z - b.hd - TOL) / cell); j <= Math.floor((b.z + b.hd + TOL) / cell); j++) {
        const k = key(i, j); let A = G.get(k); if (!A) G.set(k, A = []); A.push(b);
      }
    });
    // (v266) what is drawn and not solid by the parent's word is covered by its own record (lkSol.pass): still swept, so a thing that is neither solid nor listed is found
    if (lkSol.pass) for (const b of lkSol.pass.list) for (let i = Math.floor((b.x - b.hw - TOL) / cell); i <= Math.floor((b.x + b.hw + TOL) / cell); i++) for (let j = Math.floor((b.z - b.hd - TOL) / cell); j <= Math.floor((b.z + b.hd + TOL) / cell); j++) { const k = key(i, j); let A = G.get(k); if (!A) G.set(k, A = []); A.push(b); }
    const covered = (x, y, z) => { const A = G.get(key(Math.floor(x / cell), Math.floor(z / cell))); if (!A) return false; for (const b of A) if (solidTest(b, x, y, z, TOL)) return true; return false; };
    const S = lookAtmo, name = o => {
      if (S.blob && (o === S.blob || o === S.blob.m || o === S.blob.mesh)) return "blob";
      if (S.furn && o === S.furn.m) return "roofFurniture";
      for (const b of S.boats) if (b.mesh === o) return b.d.kind === 0 ? "ferry" : "tug";
      for (const C of S.bridgeCars) if (o.parent === C.g) return "bridge";
      for (const a of airports) if (a.runwayLights && a.runwayLights[0] && o.parent === a.runwayLights[0].parent) return "airfield" + a.idx;
      return o.parent === scene ? "posts" : "other";
    };
    const out = { records: nrec, meshes: [], instanced: 0, removed: Object.assign({}, lkSol.removed), counts: Object.assign({}, lkSol.n) };
    const va = new THREE.Vector3(), vb = new THREE.Vector3(), vc = new THREE.Vector3(), seen = {};
    scene.updateMatrixWorld(true);
    scene.traverse(o => {
      if (!o.userData || !o.userData.lookDusk) return;
      if (o.isInstancedMesh) { out.instanced++; return; }
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      let nm = name(o); seen[nm] = (seen[nm] || 0) + 1; if (nm === "posts" || nm === "other") nm += seen[nm];
      const row = { name: nm, tris: 0, small: 0, tested: 0, uncovered: 0, samples: [] };
      out.meshes.push(row);
      if (EXEMPT[nm.replace(/\d+$/, "")] || EXEMPT[nm]) { row.exempt = EXEMPT[nm.replace(/\d+$/, "")] || EXEMPT[nm]; return; }
      const P = o.geometry.attributes.position, I = o.geometry.index, n = I ? I.count : P.count, M = o.matrixWorld;
      for (let i = 0; i + 2 < n; i += 3) {
        va.fromBufferAttribute(P, I ? I.getX(i) : i).applyMatrix4(M); vb.fromBufferAttribute(P, I ? I.getX(i + 1) : i + 1).applyMatrix4(M); vc.fromBufferAttribute(P, I ? I.getX(i + 2) : i + 2).applyMatrix4(M);
        row.tris++;
        const e = Math.max(va.distanceTo(vb), vb.distanceTo(vc), vc.distanceTo(va));
        if (e < SMALL) { row.small++; continue; }
        row.tested++;
        const cx = (va.x + vb.x + vc.x) / 3, cy = (va.y + vb.y + vc.y) / 3, cz = (va.z + vb.z + vc.z) / 3;
        let ok = covered(cx, cy, cz);
        for (const v of [va, vb, vc]) if (ok) ok = covered(v.x * 0.8 + cx * 0.2, v.y * 0.8 + cy * 0.2, v.z * 0.8 + cz * 0.2);
        if (!ok) { row.uncovered++; if (row.samples.length < 4) row.samples.push([Math.round(cx), +cy.toFixed(1), Math.round(cz), +e.toFixed(1)]); }
      }
    });
    return out;
  };

  // ---- DK3b: an aircraft into one of a kind ----
  // a clear level run at record b for a body of radius R that the ground bangs below `agl` m: [heading, height, the point], or null
  const approach = (b, what, R, agl) => {
    const m = mid(b), g = gnd(m[0], m[2]), Re = Math.max(0.3, R + (b.pad || 0));
    const tall = b.y1 - b.y0 > 3 && b.hw < 3 && b.hd < 3;
    let ty = tall ? b.y1 - 1.5 : m[1];
    ty = Math.max(ty, g + agl);
    if (ty > b.y1 + Re - 0.5) return null;                           // only by touching the ground or the water first
    for (let k = 0; k < 16; k++) {
      const h = k * Math.PI / 8, fx = -Math.sin(h), fz = -Math.cos(h);
      let ok = true;
      for (let s = 210; s >= 0 && ok; s -= 2) {
        const x = m[0] - fx * s, z = m[2] - fz * s;
        if (gnd(x, z) > ty - agl + 0.2) ok = false;
        else if (s > R + 1.5) { const q = solidQuery(x, ty, z, s > 24 ? R + 3 : R + 0.5, SOLID.AIR); if (q && q.b !== b && !(q.b.dusk === what && s < 40)) ok = false; }
      }
      if (ok) return [h, ty, m];
    }
    return null;
  };
  K.fly = (what, moving) => {
    const list = K.recs(what), r = { what, n: list.length };
    if (L.restoreShattered) L.restoreShattered();
    let pick = null, veh = null;
    // the plane first (his game bangs it under TUNE.terrainClearance of the ground); what stands lower than it can
    // reach, the helicopter (it lands anywhere, so it flies at lamp-post height)
    for (const [card, agl] of [["prop", TUNE.terrainClearance + 0.6], ["helicopter", 3]]) {
      L.api.setVehicle(card); L.api.spawnAt(0, 0); upd(20);
      const R = vehSolidR();
      for (let i = 0; i < list.length && !pick; i += Math.max(1, Math.floor(list.length / 60))) { const a = approach(list[i], what, R, agl); if (a) pick = [list[i], a]; }
      if (pick) { veh = card; break; }
    }
    if (!pick) return Object.assign(r, { out: "unreachable" });
    const b = pick[0], D = 190, R = vehSolidR(), H = veh === "helicopter", v = H ? 40 : TUNE.cruiseSpeed;
    r.veh = veh; r.thin = !!b.thin;
    let [h, ty, m] = pick[1];
    r.agl = +(ty - gnd(m[0], m[2])).toFixed(1);
    L.api.clearStick(); L.api.setThrottle(true);
    const force = () => {
      if (moving) { m = mid(b); h = Math.atan2(-(m[0] - st.x), -(m[2] - st.z)); }
      st.phase = "AIRBORNE"; st.heading = h; st.pitch = 0; st.bank = 0; st.roll = 0; st.speed = v; st.y = ty;
      if (H) { heli.vx = -Math.sin(h) * v; heli.vz = -Math.cos(h) * v; heli.vy = 0; heli.altitude = ty; heli.target = null; heli.vertical = 0; }
      else { st.engaged = false; st.approachData = null; st.liftoffTimer = 0; st.gearDown = false; }
    };
    const put = () => { st.x = m[0] + Math.sin(h) * D; st.z = m[2] + Math.cos(h) * D; };
    st.exploding = false; put(); force();
    for (let i = 0; i < 30; i++) { put(); force(); if (H) { heli.vx = 0; heli.vz = 0; } L.update(1 / 60); st.exploding = false; }
    put();
    let warn = 0, thin = 0, bang = false, f = 0;
    for (; f < 480; f++) {
      force();
      if (typeof lookDuskThinAhead === "function" && lookDuskThinAhead()) thin++;
      L.update(1 / 60);
      if (st.exploding) { bang = true; break; }
      if (st.alarmOn) warn++;
    }
    r.bang = bang; r.warn = warn; r.thinWarn = thin; r.frames = f;
    if (!bang) { r.endDist = +Math.hypot(st.x - mid(b)[0], st.z - mid(b)[2]).toFixed(1); return r; }
    const bx = st.x, by = st.y, bz = st.z;
    r.against = near(what, bx, by, bz, R + 2.5) ? what : (K.anyDuskNear(bx, by, bz, R + 2.5) || "other");
    L.api.clearStick();
    let back = 0; for (; back < 900 && st.exploding; back++) L.update(1 / 60);
    r.backFrames = back; r.whole = !st.exploding;
    r.backDist = Math.round(Math.hypot(st.x - bx, st.z - bz)); r.backUp = Math.round(st.y - by);
    const b1 = bangs(), y1 = st.y; K.lastHit = null; let af = 0; for (; af < 150 && bangs() === b1; af++) upd(1);
    if (bangs() > b1) { r.againAt = af; r.againWhat = K.lastHit ? (K.lastHit.dusk || "other") : "ground"; r.againY = [Math.round(y1), Math.round(st.y), Math.round(gnd(st.x, st.z))]; r.againD = Math.round(Math.hypot(st.x - bx, st.z - bz)); }
    upd(150 - af);
    r.again = bangs() - b1; r.flying = !st.exploding;
    r.frameErrors = L.frameErrors || 0;
    return r;
  };

  // ---- DK3d: a GROUND or WATER bang beside one of a kind (v265) ----
  // He comes down `dist` m short of record number `idx` of the kind, heading at it: the ground's own bang (flight.js),
  // not a wall's. Whole again, and on hands-off for `after` frames: not one more bang.
  K.downAt = (card, what, idx, dist, after) => {
    const list = K.recs(what), r = { card, what, idx, dist, n: list.length };
    if (!list.length) return Object.assign(r, { out: "none" });
    if (L.restoreShattered) L.restoreShattered();
    L.api.setVehicle(card); L.api.spawnAt(0, 0); upd(20);
    const H = card === "helicopter", b = list[Math.min(list.length - 1, Math.floor(idx * list.length))], m = mid(b);
    let pick = null;
    for (let k = 0; k < 16 && !pick; k++) {
      const h = k * Math.PI / 8, x = m[0] + Math.sin(h) * dist, z = m[2] + Math.cos(h) * dist;
      if (onAnyRunwayRect(x, z) || (Math.abs(x) < 400 && AIRPORTS.some(a => Math.abs(z - a.cz) < TUNE.runwayLength / 2 + 700))) continue;
      if (solidQuery(x, gnd(x, z) + 4, z, 10, SOLID.AIR)) continue;
      pick = [h, x, z];
    }
    if (!pick) return Object.assign(r, { out: "unreachable" });
    const [h, x, z] = pick;
    r.water = terrainEff(x, z) < seaLevelAt(x, z);
    L.api.clearStick(); L.api.setThrottle(true);
    const force = y => {
      st.x = x; st.z = z; st.phase = "AIRBORNE"; st.heading = h; st.pitch = 0; st.bank = 0; st.roll = 0; st.speed = H ? 30 : TUNE.cruiseSpeed; st.y = y;
      if (H) { heli.vx = -Math.sin(h) * 30; heli.vz = -Math.cos(h) * 30; heli.vy = -20; heli.altitude = y; heli.target = null; heli.vertical = 0; }
      else { st.engaged = false; st.approachData = null; st.liftoffTimer = 0; st.gearDown = false; }
    };
    st.exploding = false; K.lastHit = null;
    let bang = false;
    for (let f = 0; f < 40 && !bang; f++) { force(gnd(x, z) + Math.max(0.3, 6 - f * 0.4)); L.update(1 / 60); if (st.exploding) bang = true; }
    r.bang = bang; if (!bang) return r;
    r.wall = K.lastHit ? (K.lastHit.dusk || "other") : null;
    const bx = st.x, by = st.y, bz = st.z;
    L.api.clearStick();
    let back = 0; for (; back < 900 && st.exploding; back++) L.update(1 / 60);
    r.whole = !st.exploding; r.backDist = Math.round(Math.hypot(st.x - bx, st.z - bz)); r.backUp = Math.round(st.y - by);
    r.near = K.anyDuskNear(st.x, st.y, st.z, vehSolidR() + 1);
    const b1 = bangs(); let alarm = 0; K.lastHit = null;
    for (let f = 0; f < after; f++) { L.update(1 / 60); if (st.alarmOn) alarm++; if (bangs() > b1 && r.againAt === undefined) { r.againAt = f; r.againWhat = K.lastHit ? (K.lastHit.dusk || "other") : "ground"; } }
    r.again = bangs() - b1; r.alarm = alarm; r.flying = !st.exploding; r.frameErrors = L.frameErrors || 0;
    return r;
  };

  // ---- the car into a post ----
  K.carInto = what => {
    const list = K.recs(what), r = { what, n: list.length };
    L.api.setVehicle("car"); L.api.spawnAt(0, 0); upd(20);
    let pick = null;
    for (let i = 0; i < list.length && !pick; i += Math.max(1, Math.floor(list.length / 60))) {
      const b = list[i], m = mid(b);
      for (let k = 0; k < 8 && !pick; k++) {
        const h = k * Math.PI / 4, fx = -Math.sin(h), fz = -Math.cos(h); let ok = true;
        for (let s = 26; s >= 5 && ok; s -= 2) { const x = m[0] - fx * s, z = m[2] - fz * s; if (terrainEff(x, z) < seaLevelAt(x, z) + 0.3 || solidQuery(x, gnd(x, z) + 1, z, 3.4, SOLID.CAR)) ok = false; }
        if (ok) pick = [b, h, m];
      }
    }
    if (!pick) return Object.assign(r, { out: "unreachable" });
    const [b, h, m] = pick, D = 24;
    const put = () => { st.x = m[0] + Math.sin(h) * D; st.z = m[2] + Math.cos(h) * D; st.y = (typeof stSurfaceAt === "function" ? stSurfaceAt(st.x, st.z) : null) ?? terrainEff(st.x, st.z); };
    const force = () => { st.heading = h; st.speed = 20; car.steer = 0; };
    st.exploding = false; car.crashCool = 0; car.boost = 0; put();
    for (let i = 0; i < 20; i++) { put(); st.speed = 0; st.heading = h; L.update(1 / 60); st.exploding = false; }
    put(); car.crashCool = 0;
    const b0 = bangs(); let bang = false;
    for (let f = 0; f < 150; f++) { force(); L.update(1 / 60); if (st.exploding || bangs() > b0) { bang = true; break; } }
    r.bang = bang; if (!bang) { r.endDist = +Math.hypot(st.x - m[0], st.z - m[2]).toFixed(1); return r; }
    const bx = st.x, bz = st.z;
    r.against = near(what, bx, st.y + 1, bz, 3 + 2.5) ? what : "other";
    L.api.clearStick();
    let back = 0; for (; back < 900 && st.exploding; back++) L.update(1 / 60);
    r.whole = !st.exploding; r.backFrames = back; r.backDist = Math.round(Math.hypot(st.x - bx, st.z - bz));
    const x1 = st.x, z1 = st.z, b1 = bangs();
    for (let f = 0; f < 240; f++) { L.api.setStick(0, 0); L.update(1 / 60); }
    L.api.clearStick();
    r.moved = Math.round(Math.hypot(st.x - x1, st.z - z1)); r.again = bangs() - b1; r.frameErrors = L.frameErrors || 0;
    return r;
  };

  // ---- the boat into a pier or one of the two boats ----
  K.boatInto = (what, moving, skip) => {
    let nth = skip || 0;
    const list = K.recs(what), r = { what, n: list.length };
    L.api.setVehicle("speedboat"); L.api.spawnAt(0, 0); upd(20);
    const water = (x, z) => terrainEff(x, z) < seaLevelAt(x, z) - 0.8;
    let pick = null;
    for (const b of list) {
      const m = mid(b);
      if (b.y0 > seaLevelAt(m[0], m[2]) + 2 || b.y1 < seaLevelAt(m[0], m[2])) continue;
      for (let k = 0; k < 16 && !pick; k++) {
        const h = k * Math.PI / 8, fx = -Math.sin(h), fz = -Math.cos(h); let ok = true;
        for (let s = 90; s >= 0 && ok; s -= 3) { const x = m[0] - fx * s, z = m[2] - fz * s; if (!water(x, z)) ok = false; else if (s > 22) { const q = solidCol(x, z, TUNE.waterLevel - 0.5, TUNE.waterLevel + 2.5, 6, SOLID.BOAT); if (q && q.b.dusk !== what) ok = false; } }
        if (ok) pick = [b, h, m];
      }
      if (pick && nth-- > 0) pick = null; if (pick) break;
    }
    if (!pick) return Object.assign(r, { out: "unreachable" });
    let [b, h, m] = pick; const D = 80, V = vehCrawl() + 8;   // (over the boat's crawl: at or under it a touch is a bump, the one wall law)
    const put = () => { st.x = m[0] + Math.sin(h) * D; st.z = m[2] + Math.cos(h) * D; };
    const force = () => { if (moving) { m = mid(b); h = Math.atan2(-(m[0] - st.x), -(m[2] - st.z)); } st.heading = h; st.speed = V; };
    st.exploding = false; put();
    if (typeof boat !== "undefined") { boat.air = 0; boat.crashCool = 0; boat.beach = 0; }
    for (let i = 0; i < 20; i++) { if (!moving) put(); st.speed = 0; st.heading = h; L.update(1 / 60); st.exploding = false; }
    if (typeof boat !== "undefined") boat.crashCool = 0;
    const b0 = bangs(); let bang = false;
    let qx = st.x, qz = st.z;   // (where he was the frame before the bang: the boat's own bang may move him at once)
    for (let f = 0; f < 600; f++) { force(); qx = st.x; qz = st.z; L.update(1 / 60); if (st.exploding || bangs() > b0) { bang = true; break; } }
    r.bang = bang; if (!bang) { r.endDist = +Math.hypot(st.x - mid(b)[0], st.z - mid(b)[2]).toFixed(1); r.at = [Math.round(st.x), Math.round(st.z)]; r.target = mid(b).map(Math.round); r.speed = +st.speed.toFixed(1); r.shoves = L.flags.solidHits; return r; }
    const bx = qx, bz = qz, mm = mid(b);
    r.against = Math.max(Math.abs(bx - b.x) - b.hw, Math.abs(bz - b.z) - b.hd) < 9 ? what : "other";
    if (r.against === "other") {
      // what he met instead: if it is an older solid of the same structure (its box overlaps this one's: a bridge's own
      // tower base round the dusk's pier), the pier is met as part of it
      const q = solidCol(bx, bz, TUNE.waterLevel - 0.5, TUNE.waterLevel + 2.5, vehSolidR() + 3, SOLID.BOAT);
      if (q) { const c = q.b; r.met = q.kind + (c.dusk ? ":" + c.dusk : ""); r.metBox = [c.x, c.z, c.hw, c.hd].map(Math.round);
        if (c.dusk === what) r.against = what;   // (another of the same kind stood nearer on his line: this bridge's other pier)
        else if (Math.abs(c.x - b.x) < c.hw + b.hw + 1 && Math.abs(c.z - b.z) < c.hd + b.hd + 1) { r.against = what; r.within = true; } }
      r.dist = Math.round(Math.hypot(bx - b.x, bz - b.z));
    }
    L.api.clearStick();
    let back = 0; for (; back < 900 && st.exploding; back++) L.update(1 / 60);
    r.whole = !st.exploding; r.backFrames = back; r.backDist = Math.round(Math.hypot(st.x - bx, st.z - bz)); r.afloat = water(st.x, st.z);
    const x1 = st.x, z1 = st.z, b1 = bangs();
    // off again, a finger held, steering away from it
    st.heading = skip ? h + Math.PI : Math.atan2(-(st.x - mm[0]), -(st.z - mm[2]));   // (a later pier: back the way he came, and for 1.5 s: the river is narrow there, and 3 s straight on is its bank, the bank's own bang)
    K.lastHit = null; r.start = [Math.round(st.x), Math.round(st.z), +st.heading.toFixed(2)]; r.target = mm.map(Math.round);
    for (let f = 0; f < (skip ? 90 : 200); f++) { const bb = bangs(); L.api.setStick(0, 0); L.update(1 / 60); if (bangs() > bb && !r.againAt) { r.againAt = [f, Math.round(st.x), Math.round(st.z)]; r.againWhat = K.lastHit ? (K.lastHit.dusk || K.lastHit.kind || "other") : "none"; r.againShore = +(terrainEff(st.x, st.z) - seaLevelAt(st.x, st.z)).toFixed(1); } }
    L.api.clearStick();
    r.moved = Math.round(Math.hypot(st.x - x1, st.z - z1)); r.again = bangs() - b1; r.frameErrors = L.frameErrors || 0;
    return r;
  };

  // ---- DK3c: the car's New York ----
  const placeOn = (road, dir, back) => {
    const s = dir > 0 ? road.len - back : back, q = {};
    L.stPointAt(road, s, dir, road.lo, q);
    st.x = q.x; st.z = q.z; st.heading = Math.atan2(-q.fx, -q.fz);
    st.y = L.stSurfaceAt(q.x, q.z) ?? L.terrainEff(q.x, q.z);
    st.speed = 0; st.exploding = false;
    L.car.yield = 1; L.car.steer = 0; L.car.crashCool = 0; L.car.assistOff = 0;
    L.stPlan.road = road; L.stPlan.dir = dir; L.stPlan.turn = null;
    L.stTrail.pts.length = 0; L.stTrail.lastX = null;
  };
  const stick = frac => frac * L.CAR.dragRangeX * innerWidth / (L.TUNE.dragRangeX * Math.min(innerWidth, innerHeight));
  // how far his car's middle is from the middle line of the street he is on, less that street's half width: under
  // zero he is on the carriageway
  const offRoad = () => {
    const r = L.stPlan.road; if (!r || !r.pts) return null;
    const a = r.pts[0], b = r.pts[r.pts.length - 1], len = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    return +(Math.abs((st.x - a.x) * (b.z - a.z) - (st.z - a.z) * (b.x - a.x)) / len - r.halfW).toFixed(2);
  };
  // frames with a finger held and a steer; every bang: against the dusk (the record the wall law hit) or not, and
  // if against the dusk, whether his car's middle was still on the carriageway
  const drive = (frames, steer, tally) => {
    let dist = 0, px = st.x, pz = st.z;
    for (let f = 0; f < frames; f++) {
      const c0 = L.flags.carCrashes || 0;
      K.lastHit = null;
      const off0 = offRoad();
      L.api.setStick(steer, 0);
      L.update(1 / 60);
      const d = Math.hypot(st.x - px, st.z - pz); if (d < 30) dist += d; px = st.x; pz = st.z;
      if ((L.flags.carCrashes || 0) > c0 || st.exploding) {
        tally.bangs++;
        const w = K.lastHit && K.lastHit.dusk;
        if (w) {
          tally.dusk++; if (!steer) tally.straight++;
          if (off0 === null || off0 < -0.3) { tally.onRoad++; if (tally.where.length < 6) tally.where.push([w, Math.round(st.x), Math.round(st.z), steer ? (steer > 0 ? "R" : "L") : "S", off0]); }
        }
        st.explodeTimer = 0; L.api.setStick(0, 0); for (let i = 0; i < 40; i++) L.update(1 / 60);
        px = st.x; pz = st.z;
      }
    }
    return dist;
  };
  K.carStart = () => { L.api.setVehicle("car"); L.api.spawnAt(0, 0); upd(20); if (L.spdReset) L.spdReset(); if (L.policeStop) L.policeStop(false); return L.streets.cities.ny.roads.length; };
  // roads [from, to): each both ways, straight and with a full steer held either way
  K.carRoads = (from, to, secs) => {
    const roads = L.streets.cities.ny.roads, tally = { bangs: 0, dusk: 0, straight: 0, onRoad: 0, where: [], runs: 0, m: 0 };
    for (let i = from; i < Math.min(to, roads.length); i++) {
      const road = roads[i];
      if (!road.pts || road.len < 40) continue;
      for (const dir of [1, -1]) for (const s of [0, -1, 1]) {
        placeOn(road, dir, dir > 0 ? road.len - 8 : 8);
        upd(1);
        tally.m += drive(Math.round(secs * 60), s ? stick(s) : 0, tally); tally.runs++;
      }
    }
    tally.m = Math.round(tally.m); tally.frameErrors = L.frameErrors || 0;
    return tally;
  };
  K.carLoop = secs => {
    const roads = L.streets.cities.ny.roads, tally = { bangs: 0, dusk: 0, straight: 0, onRoad: 0, where: [], m: 0 };
    const road = roads.find(r => r.pts && r.len > 150 && Math.abs(r.pts[0].x - r.pts[r.pts.length - 1].x) < 1) || roads[0];
    placeOn(road, 1, road.len - 8); upd(1);
    tally.m = Math.round(drive(Math.round(secs * 60), stick(1), tally));
    tally.frameErrors = L.frameErrors || 0;
    return tally;
  };
  return true;
}

// (v266, the review) THE RIVER THROUGH THE BRIDGES' PIER LINES. The speedboat, a finger held and nothing else, from
// 60 m off straight through where each pier stands and 25 m on, along up to four headings of open water through it
// (both ways wherever the river is wide enough). Stands on the game's own globals alone, so the same drive runs on `?look=old`.
function dkRiverRun(pts) {
  const L = window.__lp, st = L.state, runs = [];
  const bangs = () => { const f = L.flags; return (f.exploded || 0) + (f.carCrashes || 0) + (f.boatCrashes || 0) + (f.yachtCrashes || 0); };
  const water = (x, z) => terrainEff(x, z) < seaLevelAt(x, z) - 0.8;
  let D = 60, PAST = 25; const dry = [];
  L.api.setVehicle("speedboat"); L.api.spawnAt(0, 0); for (let i = 0; i < 20; i++) L.update(1 / 60);
  pts.forEach(([px, pz], pi) => {
    // every heading of sixteen with open water from the start to 20 m past the far mark (so both ways along a line
    // wherever the river is wide enough for it), four at most, spread round
    let open = [];
    for (const d of [60, 30]) { if (open.length) break; D = d; PAST = d === 60 ? 25 : 16;   // (a narrower water: a shorter run at it)
    for (let k = 0; k < 16; k++) {
      const h0 = k * Math.PI / 8; let ok = true;
      for (let s = -(D + 6); s <= PAST + 20 && ok; s += 3) if (Math.abs(s) > 14 && !water(px - Math.sin(h0) * s, pz - Math.cos(h0) * s)) ok = false;
      if (ok) open.push(h0);
    } }
    if (!open.length) { let wet = 0; for (let k = 0; k < 16; k++) for (const d of [20, 40, 60]) if (water(px + Math.sin(k * Math.PI / 8) * d, pz + Math.cos(k * Math.PI / 8) * d)) wet++; dry.push([pi, Math.round(px), Math.round(pz), wet]); }   // (no water he can come through it on; wet: how many of 48 points within 60 m are water at all)
    const pickH = open.length <= 4 ? open : [0, 1, 2, 3].map(i => open[Math.floor(i * open.length / 4)]);
    {
      for (const h of pickH) {
        const fx = -Math.sin(h), fz = -Math.cos(h), r = { pier: pi, at: [Math.round(px), Math.round(pz)], h: +h.toFixed(2), from: D, bang: false, past: false };
        L.api.clearStick(); st.exploding = false;
        if (typeof boat !== "undefined") { boat.air = 0; boat.crashCool = 0; boat.beach = 0; }
        for (let i = 0; i < 20; i++) { st.x = px - fx * D; st.z = pz - fz * D; st.speed = 0; st.heading = h; L.update(1 / 60); st.exploding = false; }
        if (typeof boat !== "undefined") boat.crashCool = 0;
        const b0 = bangs();
        for (let f = 0; f < 1200; f++) {
          L.api.setStick(0, 0); L.update(1 / 60);
          const s = (st.x - px) * fx + (st.z - pz) * fz;
          if (st.exploding || bangs() > b0) { r.bang = true; r.bangAt = [Math.round(st.x), Math.round(st.z), Math.round(s), f]; break; }
          if (Math.abs(s) < 3) r.speedThere = +st.speed.toFixed(1);
          if (s > PAST) { r.past = true; r.frames = f; break; }
        }
        if (!r.bang && !r.past) r.stopped = [Math.round(st.x), Math.round(st.z), +st.speed.toFixed(1)];
        L.api.clearStick();
        for (let i = 0; i < 900 && st.exploding; i++) L.update(1 / 60);
        runs.push(r);
      }
    }
  });
  return { piers: pts.length, dry, runs: runs.length, driven: new Set(runs.map(r => r.pier)).size, bangs: runs.filter(r => r.bang), short: runs.filter(r => !r.bang && !r.past), all: runs, frameErrors: L.frameErrors || 0 };
}

module.exports = async function duskSolids({ newPage, check, beat, open, J, streetsEvery, only }) {
  const r = await open(newPage, 1024, 768);
  const page = r.page;
  await page.evaluate(() => dk3Install());
  // the look builds once New York's streets are laid: a few frames of the sim
  await page.evaluate(() => { const L = window.__lp; L.api.setVehicle("car"); L.api.spawnAt(0, 0); for (let i = 0; i < 90; i++) L.update(1 / 60); });
  const kinds = await page.evaluate(() => dk3.kinds());
  const WANT = ["course", "cap", "pier", "pierFoot", "portal", "arch", "cable", "hanger", "truss", "mast", "mastArm", "streetPost", "streetArm", "landPost", "shorePost", "quayPost", "pergola", "planter", "tank", "escape", "ferry", "tug"];
  // ---- DK3d (v265): the ground's and the water's own bang beside the dusk's rods, and where he is put back ----
  const dk3d = async () => {
    const AFTER = 300, rows = [];
    for (const card of ["prop", "helicopter"]) for (const what of card === "prop" ? ["hanger", "cable", "mast", "shorePost", "quayPost", "landPost"] : ["hanger", "mast"]) {   // (the helicopter lands on the ground and the water: two kinds say so)
      if (!kinds[what]) continue;
      for (const idx of what === "hanger" || what === "cable" ? [0.08, 0.3, 0.5, 0.72, 0.93] : [0.2, 0.7]) for (const dist of [45, 110]) {
        rows.push(await page.evaluate(a => dk3.downAt.apply(null, a), [card, what, idx, dist, AFTER]));
      }
    }
    for (const card of ["prop", "helicopter"]) {
      const mine = rows.filter(r => r.card === card), banged = mine.filter(r => r.bang), bad = banged.filter(r => !(r.whole && r.again === 0 && r.flying && !r.near && r.frameErrors === 0));
      if (!banged.length) { console.log(`INFO  DK3d: the ${card} brought down beside the dusk's rods ${mine.length} times -- the ground never bangs it (it lands); nothing to put back`); continue; }
      check(`DK3d: the ${card === "prop" ? "plane" : card} brought down on the ground or the water beside the dusk's rods (the bridge's hangers and cables at five places along it, the airfields' masts, the shore's, the quay's and the lanes' posts; 45 m and 110 m short of each, heading at it: ${banged.length} bangs, ${banged.filter(r => r.water).length} on water) -- whole again where it happened, clear of every dusk solid, and on hands-off for ${AFTER / 60} s with no second bang`,
        banged.length >= (card === "prop" ? 20 : 1) && bad.length === 0, J({ runs: mine.length, banged: banged.length, bad: bad.slice(0, 6) }));
    }
    // (v266, the review: the piers were not solid before this release and are not now -- TUNE.dusk.solid.pass. In
    // place of the seven pier rows and DK3b's: the river through every pier line, a finger held, no bang of any kind)
    const rv = await page.evaluate(() => dkRiverRun(dk3.recs("pier").map(b => b.o3 ? [b.o3.c[0], b.o3.c[2]] : [b.x, b.z])));
    console.log("INFO  DK3d river: " + J(rv.all.map(q => [q.pier, q.h, q.bang ? "BANG" : q.past ? "past" : "short", q.speedThere])));
    check(`DK3d (v266): the speedboat with a finger held, from 60 m off straight through where each of the bridges' piers stands and 25 m on, along up to four headings of open water through it (${rv.runs} drives through ${rv.driven} of ${rv.piers} piers) -- NO bang of any kind, and he comes out the far side every time`,
      rv.runs >= 8 && rv.driven >= 2 && rv.driven + rv.dry.length === rv.piers && rv.bangs.length === 0 && rv.short.length === 0 && rv.frameErrors === 0, J({ piers: rv.piers, runs: rv.runs, driven: rv.driven, noWaterThrough: rv.dry, bangs: rv.bangs, short: rv.short }));
    beat("DK3d");
  };
  if (only === "d") { await dk3d(); await r.ctx.close(); return; }
  const PS = await page.evaluate(() => dk3.pass());
  const SOLIDS = WANT.filter(k => !PS.list.includes(k));
  check(`DK3: every kind of thing the dusk draws that is solid has records in the one registry (${SOLIDS.join(", ")})`, SOLIDS.every(k => kinds[k] > 0), J(kinds));
  check(`DK3 (v266, the parent: "thin decorations may stay pass-through for now; a bang on a lamp post is worse than none"): the thin kinds (${PS.list.join(", ")}) are drawn and not solid -- each has its shapes in the list of its own, not one of them is in the registry, and the crash alarm's thin-rod sweep has nothing to ask`,
    PS.list.every(k => PS.n[k] > 0) && Object.keys(PS.inReg).length === 0 && PS.thin === 0 && PS.ahead === false, J(PS));

  // ---- DK3a ----
  const sw = await page.evaluate(([s, t, e]) => dk3.sweep(s, t, e), [SMALL, TOL, EXEMPT]);
  const bad = sw.meshes.filter(m => !m.exempt && m.uncovered > 0), tested = sw.meshes.reduce((a, m) => a + m.tested, 0);
  for (const m of sw.meshes) console.log(`INFO  DK3a ${m.name}: ${m.tris} triangles, ${m.tested} tested, ${m.small} small, ${m.uncovered} uncovered${m.exempt ? " -- EXEMPT: " + m.exempt : ""}${m.samples.length ? " " + JSON.stringify(m.samples) : ""}`);
  console.log(`INFO  DK3a removed from the picture: ${JSON.stringify(sw.removed)}; records blocking aircraft: ${sw.records}`);
  check(`DK3a: every triangle the dusk added with an edge of ${SMALL} m or more lies within ${TOL} m of a solid that blocks aircraft, or its mesh is listed as needing none (${Object.keys(EXEMPT).join(", ")}); no instanced mesh of the dusk goes unswept`,
    sw.meshes.length >= 6 && tested > 5000 && bad.length === 0 && sw.instanced === 0, J({ meshes: sw.meshes.length, tested, instanced: sw.instanced, bad: bad.map(m => [m.name, m.uncovered, m.samples]) }));
  beat("DK3a");

  // ---- DK3b ----
  const BOATS = ["ferry", "tug"];   // (the two share one harbour: flown at one, he may meet the other first -- a dusk boat met either way)
  const TERR = await page.evaluate(() => TUNE.terrainClearance);
  for (const what of WANT) {
    if (!kinds[what]) continue;
    const f = await page.evaluate(([w, mv]) => dk3.fly(w, mv), [what, what === "ferry" || what === "tug"]);
    if (f.out === "unreachable") { console.log(`INFO  DK3b ${what}: no level run at it for the plane or the helicopter clear of the ground, the water and everything else (${f.n} records) -- not flown at`); continue; }
    check(`DK3b: ${f.veh === "helicopter" ? "the helicopter (the plane's own floor, " + TERR + " m over the ground, is above it)" : "the plane"} flown level into the dusk's ${what} -- the alarm first${f.thin ? " (the rods' sweep at least half a second ahead)" : ""}, a bang against it, whole again near where it happened, and on with no second bang`,
      f.bang && (f.against === what || (BOATS.includes(what) && BOATS.includes(f.against))) && f.warn >= 20 && (!f.thin || f.thinWarn >= 30) && f.whole && f.backDist <= 150 && f.again === 0 && f.flying && f.frameErrors === 0, J(f));
  }
  beat("DK3b plane");
  for (const what of ["streetPost", "landPost", "shorePost", "quayPost"]) {
    const c = await page.evaluate(w => dk3.carInto(w), what);
    if (c.out === "unreachable") { console.log(`INFO  DK3b ${what}: no straight run at one for the car (${c.n} of them)`); continue; }
    check(`DK3b (v266): the car driven at a ${what} at speed passes through it -- no bang, and he is past it`,
      c.n > 0 && c.bang === false && c.endDist > 20, J(c));
  }
  for (const what of ["cable", "hanger", "mast"]) {   // (a street lamp's arm and a fire escape stand against a wall: flown at, the wall is what he meets)
    const f = await page.evaluate(w => dk3.fly(w, false), what);
    if (f.out === "unreachable") { console.log(`INFO  DK3b ${what}: no level run at one for the plane or the helicopter clear of everything else (${f.n} of them) -- not flown at`); continue; }
    check(`DK3b (v266): the ${f.veh === "helicopter" ? "helicopter" : "plane"} flown level at a ${what} passes through it -- no alarm from the thin-rod sweep, and he flies on past it (no bang there: if he bangs later it is ${f.frames > 0 ? "at least two seconds on, " : ""}against what stands behind it -- the bridge's own truss or tower)`,
      f.thinWarn === 0 && (f.bang === false ? f.endDist > 60 : f.against !== what && f.frames >= 120), J(f));
  }
  for (const what of ["ferry", "tug"]) {
    const b = await page.evaluate(([w, mv]) => dk3.boatInto(w, mv), [what, what !== "pier"]);
    check(`DK3b: the speedboat driven at the dusk's ${what} -- a bang against it, whole again and afloat where it happened, and off under a held finger with no second bang`,
      b.bang && b.against === what && b.whole && b.afloat && b.backDist <= 80 && b.moved >= 8 && b.again === 0 && b.frameErrors === 0, J(b));
  }
  beat("DK3b car and boat");

  await dk3d();

  // ---- DK3c ----
  const n = await page.evaluate(() => dk3.carStart());
  // (the fast tier drives every EVERY-th street; v267: the nightly one in 4 -- see dusk_checks.js -- starting at a street
  // that moves on by one each night (the day's number mod 4; DK3C_OFFSET=k replays a night), so every street is driven
  // within four nights. v266's every-street drive was a quarter of an hour alone and far more under six workers, and since
  // v266 the posts and lamps it was written for are drawn and NOT solid: what is left to meet on a street is the
  // stonework, truss and planters, which DK11 already holds off every street and lane; this drive is the sample's proof.)
  const EVERY = streetsEvery || 1;
  const OFF = EVERY === 1 ? 0 : (process.env.DK3C_OFFSET !== undefined ? +process.env.DK3C_OFFSET : Math.floor(Date.now() / 864e5)) % EVERY;
  const tot = { bangs: 0, dusk: 0, straight: 0, onRoad: 0, where: [], runs: 0, m: 0, frameErrors: 0, every: EVERY, offset: OFF };
  for (let i = OFF; i < n; i += EVERY) {
    const t = await page.evaluate(([a, b]) => dk3.carRoads(a, b, 9), [i, i + 1]);
    tot.bangs += t.bangs; tot.dusk += t.dusk; tot.straight += t.straight; tot.onRoad += t.onRoad; tot.runs += t.runs; tot.m += t.m; tot.frameErrors = t.frameErrors; tot.where = tot.where.concat(t.where).slice(0, 8);
    if ((i - OFF) % (6 * EVERY) === 0) beat("DK3c streets " + i + "/" + n);
  }
  check(`DK3c: New York's streets (${EVERY === 1 ? "every one" : "one in " + EVERY + ", from street " + OFF}), both ways, a finger held -- straight, a full steer held left, a full steer held right (${tot.runs} drives of 9 s, ${tot.m} m): driving straight not one bang against anything the dusk added; with a full steer held (it takes him off the street between junctions, into the wall as today) never one while his car's middle is on the carriageway`,
    tot.runs >= 30 && tot.m > 3000 && tot.straight === 0 && tot.onRoad === 0 && tot.frameErrors === 0, J(tot));
  const lp = await page.evaluate(() => dk3.carLoop(180));
  check("DK3c: three minutes round New York from the first avenue, a finger and a full steer held (he turns at every junction): he keeps moving, and not one bang against anything the dusk added",
    lp.m > 600 && lp.dusk === 0 && lp.frameErrors === 0, J(lp));
  beat("DK3c");
  await r.ctx.close();
};
module.exports.pageFns = [dk3Install, dkRiverRun]; module.exports.dkRiverRun = dkRiverRun;
