"use strict";
const forward = new THREE.Vector3();

function groundPhase(dt) {
  const grounded = state.phase === "TAXI" || state.phase === "ROLL";
  if (!grounded) return;
  const ap = AIRPORTS[state.originIdx];
  const sgn = state.dirIdx === 0 ? 1 : -1;
  state.x = 0;
  state.pitch += (0 - state.pitch) * Math.min(1, 8 * dt);
  state.bank += (0 - state.bank) * Math.min(1, 8 * dt);
  state.heading = state.dirIdx === 0 ? 0 : Math.PI;
  state.y = ap.elev + TUNE.gearHeight;
  state.airVy = null;

  if (state.phase === "TAXI") {
    state.speed = 0;
    rumble = 0;
    setRolling(0);
    if (state.throttleHeld && !menuOpen()) { state.phase = "ROLL"; apronVehiclesTo(state.originIdx, false); }
    return;
  }
  rumble = state.speed > 6 ? 0.035 * Math.min(1, state.speed / 40) : 0;
  setRolling(state.speed / Math.max(1, state.vp.cruiseSpeed));

  const pastEnd = sgn * (ap.cz - state.z) > TUNE.runwayLength / 2 + 40;
  if (state.throttleHeld && !pastEnd) {
    state.speed = Math.min(state.speed + state.vp.accel * dt, state.vp.cruiseSpeed * 1.15);
  } else {
    // Off the end of the runway the throttle does nothing: hard brake, respawn.
    state.speed = Math.max(state.speed - TUNE.brakeDecel * (pastEnd ? 2 : 1) * dt, 0);
  }

  state.z -= sgn * state.speed * dt;

  if (state.speed >= TUNE.rotateSpeed) {
    state.canRotate = true;
  }
  if (state.canRotate && state.ctrlPitch > TUNE.rotateStickThreshold) {
    state.rotatePullTime += dt;
    if (state.rotatePullTime >= TUNE.rotateStickTime) {
      state.phase = "AIRBORNE";
      state.liftoffTimer = TUNE.liftoffHoldTime;
      state.pitch = TUNE.liftoffPitchDeg * 0.5;
      state.maxAglSinceLiftoff = 0;
      flags.liftoff++;
      rumble = 0;
      setRolling(0);
      whoosh();
    }
  } else {
    state.rotatePullTime = 0;
  }

  if (pastEnd || (!state.throttleHeld && state.speed <= 0.01)) {
    if (pastEnd) {
      if (state.speed <= 0.01) spawnForTakeoff(state.originIdx, state.dirIdx);
    } else {
      state.phase = "TAXI";
      state.canRotate = false;
      state.rotatePullTime = 0;
    }
  }
}

// The runway he is actually near -- normally the destination, but turning back
// onto the runway he just left must land (or belly-explode) like any other.
function nearestAirportIdx() {
  let best = 0, bd = Infinity;
  for (let i = 0; i < AIRPORTS.length; i++) {
    const d = Math.abs(state.z - AIRPORTS[i].cz);
    if (d < bd) { bd = d; best = i; }
  }
  return best;
}

function updateAssists(dt) {
  const t = Math.abs(wrapPi(state.heading)) < Math.PI / 2 ? 0 : Math.PI;
  const thOff = Math.round(Math.cos(t)) * (TUNE.runwayLength / 2);
  state.approachIdx = nearestAirportIdx();
  const dxr = state.x - 0;
  const dzr = state.z - (AIRPORTS[state.approachIdx].cz + thOff);
  const distHoriz = Math.sqrt(dxr * dxr + dzr * dzr);

  const ft = { x: -Math.sin(t), z: -Math.cos(t) };
  const rt = { x: Math.cos(t), z: -Math.sin(t) };
  const along = dxr * ft.x + dzr * ft.z;
  const lat = dxr * rt.x + dzr * rt.z;
  state.approachData = { t, along, lat };

  const dot = (-Math.sin(state.heading) * -dxr + -Math.cos(state.heading) * -dzr) / (distHoriz || 1);
  // Once past the threshold `dot` points backwards; stay engaged while over the
  // runway and lined up so the flare, arrow and assists carry through to touchdown.
  // (Only once he has actually climbed away -- otherwise the runway he just
  // lifted off from would "engage" and flare him straight back down.)
  // ... and only for an ARRIVAL (approachLatch was set by the approach itself),
  // never for a climb-out over the runway he just left.
  const overRunway = climbedOut() && state.approachLatch && along > -50 && along < TUNE.runwayLength / 2 + 40 &&
    Math.abs(lat) <= (TUNE.runwayWidth / 2) * TUNE.touchdownLatTolMult;
  state.engaged = state.phase === "AIRBORNE"
    && state.liftoffTimer <= 0
    && ((distHoriz < TUNE.approachEngageDist && dot > 0.25 && climbedOut()) || overRunway);

  if (!state.engaged) {
    state.assistBias *= Math.max(0, 1 - 2.5 * dt);
    // Wandered away from the airport: forget the approach so a later low pass
    // beside the runway can't trigger a surprise go-around. Keep it while he is
    // over the runway or just past its far end -- that is the go-around's job
    // (it clears the latch itself), otherwise "flew past the end" could never fire.
    const farEnd = TUNE.runwayLength + 300;   // `along` is measured from the arrival threshold
    if (distHoriz > TUNE.alignStartDist && (along < -TUNE.alignStartDist || along > farEnd)) state.approachLatch = false;
    return;
  }

  state.approachLatch = true;

  const err = wrapPi(t - state.heading);
  const falloff = 1 - smoothstep(TUNE.alignStartDist * 0.5, TUNE.approachEngageDist, distHoriz);

  const dH = clamp(err * TUNE.alignHeadingGain, -TUNE.alignHeadingMaxRateDeg * DEG, TUNE.alignHeadingMaxRateDeg * DEG);
  state.heading += dH * falloff * dt;

  const biasTarget = -clamp(lat * TUNE.alignLateralGain, -TUNE.alignRollMaxBiasDeg, TUNE.alignRollMaxBiasDeg) * falloff;
  state.assistBias += (biasTarget - state.assistBias) * Math.min(1, 2 * dt);
}

// True while the plane is lined up with the runway, gear down, within the
// flattened pad in front of the threshold or over the runway itself. Used to
// exempt the last few metres of an approach from the terrain-clearance
// explosion (the glide slope dips under terrainClearance just short of the
// threshold) and to keep the crash alarm quiet during a landing.
// A landing (or a belly-landing explosion) needs a flight first: the plane
// must have been at least climbOutAgl above the ground since it lifted off.
function climbedOut() {
  return (state.maxAglSinceLiftoff === undefined ? 1e9 : state.maxAglSinceLiftoff) >= TUNE.climbOutAgl;
}

function inLandingZone() {
  const ad = state.approachData;
  if (!ad || state.vp.rocket) return false;   // the rocket has its own landing (and its own alarm rule)
  if (state.vp.hasGear && !state.gearDown) return false;
  const withinLat = Math.abs(ad.lat) <= (TUNE.runwayWidth / 2) * TUNE.touchdownLatTolMult;
  // The flattened pad reaches runwayLength/2 + 60 + flattenMargin beyond the
  // threshold, so 300 m short is still level ground.
  return withinLat && ad.along > -300 && ad.along < TUNE.runwayLength / 2 + 40;
}

// A go-around: climb away for climbAwayTime. Lift clear of the ground first so
// the terrain-clearance check can't explode a plane that is still nose-level.
function goAround(groundNow) {
  state.approachLatch = false;
  state.engaged = false;
  state.phase = "CLIMB_AWAY";
  state.climbAwayTimer = TUNE.climbAwayTime;
  state.y = Math.max(state.y, Math.max(groundNow, TUNE.waterLevel) + TUNE.terrainClearance + 1);
  resetRings();
}

function touchdownFx() {
  state.squashTimer = 0.35;
  tyrePuffAt(state.x, state.y - TUNE.gearHeight + 1.2, state.z);
  guideGroup.userData.pulse = 1.5;
  if (state.ringsEatenThisApproach >= 3) landingChord();
}

// Wingman: fly alongside a traffic plane for wingmanHold seconds -> sparkle.
function updateWingman(dt) {
  if (state.wingmanCooldown > 0) state.wingmanCooldown -= dt;
  let near = false;
  if (state.phase === "AIRBORNE" && !state.exploding) {
    const d2 = TUNE.wingmanDist * TUNE.wingmanDist;
    for (const t of traffic) {
      if (!t.alive) continue;
      const dx = t.x - state.x, dy = t.y - state.y, dz = t.z - state.z;
      if (dx * dx + dy * dy + dz * dz < d2) { near = true; break; }
    }
  }
  if (state.wingmanCooldown > 0) state.wingmanHold = 0;
  else state.wingmanHold = near ? Math.min(TUNE.wingmanHold, state.wingmanHold + dt) : Math.max(0, state.wingmanHold - dt * 2);
  const done = state.wingmanHold >= TUNE.wingmanHold && state.wingmanCooldown <= 0;
  if (done) {
    state.wingmanCooldown = TUNE.wingmanCooldown;
    state.wingmanHold = 0;
    flags.wingman++;
    fanfare();
    sparkleBurst();
    el.wingman.classList.remove("done");
    void el.wingman.offsetWidth; // restart the pulse animation
    el.wingman.classList.add("done");
    setTimeout(() => el.wingman.classList.remove("done"), 2000);
  }
  el.wingman.classList.toggle("near", near && !done);
}

let cloudWhooshT = 0;
function updateCloudWhoosh(dt) {
  if (cloudWhooshT > 0) { cloudWhooshT -= dt; return; }
  if (state.phase !== "AIRBORNE") return;
  for (const c of clouds) {
    const dx = c.position.x - state.x, dy = c.position.y - state.y, dz = c.position.z - state.z;
    if (dx * dx + dy * dy + dz * dz < 40 * 40) { whoosh(); cloudWhooshT = 2.5; flags.whooshes = (flags.whooshes || 0) + 1; return; }
  }
}

// Imminent-crash alarm: red strobes + warning triangle + beeps when the plane
// will hit terrain, water or a structure within crashWarnTime at its current
// velocity. Silent on a proper approach over the runway (that's a landing).
const warnP = { x: 0, y: 0, z: 0 };
// "Structure ahead": is any point of his path over the next crashWarnTime (one every 0.4 s) inside a solid that is
// there, its box and 3 m? As it was asked until v263, a walk of the whole registry for every point (kept: the
// reference perf_checks holds the fast one to, and the fallback past 30 points).
function crashWarnStructureEach(vx, vy, vz) {
  let warn = false;
  for (let t = 0.4; t <= TUNE.crashWarnTime && !warn; t += 0.4) {
    warnP.x = state.x + vx * t; warnP.y = state.y + vy * t; warnP.z = state.z + vz * t;
    forEachSolid(b => {
      if (warn || isSolidHidden(b)) return;
      if (warnP.x > b.x - b.hw - 3 && warnP.x < b.x + b.hw + 3 &&
          warnP.z > b.z - b.hd - 3 && warnP.z < b.z + b.hd + 3 &&
          warnP.y > b.y0 - 3 && warnP.y < b.y1 + 3) warn = true;
    }, warnP.x, warnP.z, 4);
  }
  return warn;
}
// (v263) The same question in ONE walk (solids.js forEachSolidNear): a record whose box (and 3 m) the points' own box
// does not touch is passed at once; else each point is asked exactly as above, where its own walk would have reached
// the record, and only a record a point is inside is asked whether it is hidden. The answer is the same one, always
// (it is a yes or a no, and no question in it changes anything): a fifth of the work in the frame's dearest loop.
const warnXs = new Float64Array(32), warnYs = new Float64Array(32), warnZs = new Float64Array(32);
let crashWarnEach = false;   // (the bench page's row: the walk as it was)
function crashWarnStructure(vx, vy, vz) {
  if (!TUNE.perf.on || !TUNE.perf.warnOneWalk || crashWarnEach) return crashWarnStructureEach(vx, vy, vz);
  let n = 0, x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (let t = 0.4; t <= TUNE.crashWarnTime; t += 0.4) {
    if (n >= 30) return crashWarnStructureEach(vx, vy, vz);
    const x = state.x + vx * t, y = state.y + vy * t, z = state.z + vz * t;
    warnXs[n] = x; warnYs[n] = y; warnZs[n] = z; n++;
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z;
  }
  let hit = false;
  forEachSolidNear(b => {
    if (hit) return;
    if (!(x1 > b.x - b.hw - 3 && x0 < b.x + b.hw + 3 && z1 > b.z - b.hd - 3 && z0 < b.z + b.hd + 3 && y1 > b.y0 - 3 && y0 < b.y1 + 3)) return;
    const mask = solidNearMask;
    for (let i = 0; i < n; i++) {
      if ((mask >> i & 1) && warnXs[i] > b.x - b.hw - 3 && warnXs[i] < b.x + b.hw + 3 &&
          warnZs[i] > b.z - b.hd - 3 && warnZs[i] < b.z + b.hd + 3 &&
          warnYs[i] > b.y0 - 3 && warnYs[i] < b.y1 + 3) { if (!isSolidHidden(b)) hit = true; return; }
    }
  }, warnXs, warnZs, n, 4);
  return hit;
}
function updateCrashWarning(dt) {
  let warn = false;
  // Over the demolition block the alarm stays quiet: flying straight at those towers
  // is the whole point of the place, and the wind-up numerals are its only lead-in.
  const muted = (typeof demoAlarmMuted === "function" && demoAlarmMuted()) ||
                (typeof carrierAlarmMuted === "function" && carrierAlarmMuted()) ||
                (typeof dadAlarmMuted === "function" && dadAlarmMuted()) ||   // v147: dad mode has its own warnings
                dcHolds() ||   // (v285) the double catch: nothing there can hit anything
                menuOpen();   // (v212) behind the picker nothing is about to happen: the world holds still there
  // The helicopter has no GROUND warning (v139): it lands anywhere solid and
  // hovers over water, so a descent is never a crash about to happen -- and the
  // sink-rate alarm on every one of them was the warning he heard each time he
  // tried to land. Its one bang, the side of something at speed, it still warns
  // of, measured the way it bangs (heliWarnAhead).
  const heliOwn = vehKind() === "heli";
  if (heliOwn) warn = !muted && !state.exploding && (state.phase === "AIRBORNE" || state.phase === "CLIMB_AWAY") && heliWarnAhead();
  // (v235) the space shuttle's alarm is its own, asked the way it bangs (shuttle.js shAlarm): a wall always, the
  // ground only where coming down would not be a landing (its one test, shWouldLand)
  const shOwn = !!state.vp.shuttle && typeof shAlarm === "function";
  if (shOwn) warn = !muted && !state.exploding && shAlarm();
  if (!muted && !heliOwn && !shOwn && (state.phase === "AIRBORNE" || state.phase === "CLIMB_AWAY") && !state.exploding && state.liftoffTimer <= 0) {
    const vx = forward.x * state.speed, vz = forward.z * state.speed, vy = forward.y * state.speed + (state.airVy || 0) - (state.flaring ? TUNE.flareSink : 0);
    // Gear up, lined up with the runway and low: that's a belly landing about
    // to happen -- alarm, no suppression. Touchdown itself explodes.
    const ad = state.approachData;
    const gearUp = state.vp.hasGear && !state.gearDown;
    const linedUp = !!ad && Math.abs(ad.lat) <= (TUNE.runwayWidth / 2) * TUNE.touchdownLatTolMult &&
      ad.along > -300 && ad.along < TUNE.runwayLength / 2 + 40;
    const aglHere = state.y - Math.max(terrainEff(state.x, state.z), TUNE.waterLevel);
    if (gearUp && climbedOut() && vy < 0 && (linedUp || onAnyRunwayRect(state.x, state.z)) && aglHere < TUNE.gearWarnAgl) warn = true;
    const rocketAssisted = state.vp.rocket && !state.throttleHeld && state.speed <= TUNE.rocketTune.landSpeed;
    const landing = (!gearUp && (inLandingZone() || onAnyRunwayRect(state.x, state.z))) || rocketAssisted;
    if (!warn && !landing) {
      const groundNow = Math.max(terrainEff(state.x, state.z), TUNE.waterLevel);
      const agl = state.y - groundNow;
      if (vy < -0.5 && agl / -vy < TUNE.crashWarnTime) warn = true;
      // terrain rising ahead
      if (!warn) {
        for (let t = 0.5; t <= TUNE.crashWarnTime; t += 0.5) {
          const px = state.x + vx * t, pz = state.z + vz * t, py = state.y + vy * t;
          if (py - Math.max(terrainEff(px, pz), TUNE.waterLevel) < TUNE.terrainClearance) { warn = true; break; }
        }
      }
      // structure ahead
      if (!warn) warn = crashWarnStructure(vx, vy, vz);
    }
  }
  // (v263) ?look=new: a post, a mast or a cable is thinner than the gap between two of the samples above -- his whole
  // path for the alarm's time is swept against the dusk's rods (lookdusksolids.js)
  if (LOOK.isNew && !warn && !muted && !state.exploding && (state.phase === "AIRBORNE" || state.phase === "CLIMB_AWAY") && lookDuskThinAhead()) warn = true;
  if (warn !== state.alarmOn) {
    state.alarmOn = warn;
    el.alarm.classList.toggle("on", warn);
    if (warn) { flags.alarms++; state.alarmBeepT = 0; }
  }
  if (warn) {
    state.alarmBeepT -= dt;
    if (state.alarmBeepT <= 0) { alarmBeep(); state.alarmBeepT = 0.36; }
  }
}

// ---- sky button: sun / rain / snow / night. Each mood blends in over ~3 s.
// Space (rocket only) still takes over the dome when it applies.
function updateSky(dt) {
  const mode = state.sky | 0;
  const k = Math.min(1, 0.6 * dt);
  state.rainF += ((mode === 1 ? 1 : 0) - state.rainF) * k;
  state.snowF += ((mode === 2 ? 1 : 0) - state.snowF) * k;
  state.nightF += ((mode === 3 ? 1 : LOOK.isNew ? lookDuskF() : 0) - state.nightF) * k;   // (v263) ?look=new: the place's light (lookdusk.js: dusk over New York)
  if (LOOK.isNew) lookDuskCut(mode, dt);   // (v265) put somewhere else, he finds that place's light there already
  const sf = state.spaceF;
  const mood = SKY_MOODS[mode] || SKY_MOODS[0];
  const w = Math.max(state.rainF, state.snowF, state.nightF);   // weight of the non-sun mood
  const top = skyUniforms.topColor.value.copy(SKY_TOP_BASE);
  const hor = skyUniforms.horizonColor.value.copy(SKY_HOR_BASE);
  if (mood.top && w > 0.001) { top.lerp(mood.top, w); hor.lerp(mood.hor, w); }
  let fogNear = mood.fogNear ? lerp(TUNE.fogNear, mood.fogNear, w) : TUNE.fogNear;
  let fogFar = mood.fogFar ? lerp(TUNE.fogFar, mood.fogFar, w) : TUNE.fogFar;
  if (sf > 0.001) { top.lerp(SPACE_TOP, sf); hor.lerp(SPACE_HOR, sf); fogNear = lerp(fogNear, 4000, sf); fogFar = lerp(fogFar, 16000, sf); }
  if (LOOK.isNew) lookSky(top, hor, sf);   // (v249) ?look=new: the sky's own palette (look.js); the fog takes its horizon below
  // (v235) the space shuttle's Earth is a sphere of its own that fades in over the ground: the ground fades into
  // the haze first, so nothing of it (its roads) shows through (shuttle.js shFogVeil; no other vehicle has one)
  if (state.vp.shuttle && typeof shFogVeil === "function") { const v = shFogVeil(sf); if (v > 0) { fogNear = lerp(fogNear, TUNE.shuttle.earthVeil[0], v); fogFar = lerp(fogFar, TUNE.shuttle.earthVeil[1], v); } }
  { const F = dcSky(top, hor); if (F) { fogNear = F[0]; fogFar = F[1]; } }   // (v289) the double catch in the fog
  const dEnv = typeof dadEnv === "function" ? dadEnv() : null;   // v158: a dad mission's own sky (null in his game)
  if (dEnv) { fogNear = dEnv.fogNear; fogFar = dEnv.fogFar; }
  scene.fog.color.copy(hor);
  scene.fog.near = fogNear;
  scene.fog.far = fogFar;
  if (LOOK.isNew) lookDuskFog(sf);   // (v263) ?look=new: the dusk's haze (lookdusk.js)
  // Standing on another world the space fog is wrong: Mars has air full of dust
  // and wants a pink haze at the horizon, the Moon has none and wants a knife
  // edge. Eased, so arriving and leaving is never a cut.
  applyBodyHaze(dt);
  // deep space needs a far plane that reaches the Moon and Mars
  const wantFar = dEnv ? dEnv.far : sf > 0.3 ? 18000 : 6000;
  if (camera.far !== wantFar) { camera.far = wantFar; camera.updateProjectionMatrix(); }
  updateLightMood(dt, w, mood);
  // snow: the ground and roofs whiten (emissive lift on the vertex-coloured terrain)
  terrainMat.emissive.setScalar(0.32 * state.snowF);
  // precipitation rides with the camera
  const pAmt = Math.max(state.rainF, state.snowF);
  precipMat.opacity = pAmt * (state.snowF > state.rainF ? 0.95 : 0.55);
  precipMat.size = state.snowF > state.rainF ? 1.3 : 0.55;
  precipMat.color.setHex(state.snowF > state.rainF ? 0xf2f4f7 : 0xcfe0ee);
  precip.visible = pAmt > 0.02 && state.spaceF < 0.5;   // no rain in orbit
  if (precip.visible) {
    precip.position.copy(camera.position);
    const fall = state.snowF > state.rainF ? 9 : 55;
    const sway = state.snowF > state.rainF ? 6 : 0;
    const arr = precipGeo.attributes.position.array;
    for (let i = 0; i < PRECIP_N; i++) {
      let y = arr[i * 3 + 1] - fall * dt;
      if (y < -30) { y += 120; arr[i * 3] = (Math.random() - 0.5) * 220; arr[i * 3 + 2] = (Math.random() - 0.5) * 220; }
      arr[i * 3 + 1] = y;
      if (sway) arr[i * 3] += Math.sin(frameCount * 0.05 + i) * sway * dt;
    }
    precipGeo.attributes.position.needsUpdate = true;
  }
  setRain(state.rainF);
  // night things: windows, headlight, lit blimps, beacons stay as they are (already lit)
  const nf = state.nightF;
  windowInst.visible = nf > 0.05;
  windowMat.opacity = nf;
  trainLamp.visible = nf > 0.05;
  trainLamp.material.opacity = nf;
  for (const t of targets) if (t.kind === "blimp" && t.mesh.userData.glow) t.mesh.userData.glow.material.emissive.setRGB(nf, nf * 0.25, nf * 0.2);
}

function updateRewards(dt) {
  if (state.squashTimer > 0) state.squashTimer -= dt;
  if (state.popTimer > 0) state.popTimer -= dt;
  if (guideGroup.userData.pulse > 0) {
    guideGroup.userData.pulse -= dt;
    const k = Math.max(0, guideGroup.userData.pulse / 1.5);
    for (const l of guideGroup.children) l.material.opacity = 0.55 + 0.45 * k;
  }
  // v154: nothing of his reacts to dad's aircraft (a ring eaten, a gate, an airport's
  // flyby, a target popped, a sparkle spot lit -- and spots are remembered)
  const his = !(typeof dadHere === "function" && dadHere());
  if (his) { updateRings(dt); updateGates(dt); updateAirports(dt); updateTargets(dt); updateWingman(dt); }
  updateCloudWhoosh(dt);
  updateSmoke(dt);
  updateCraters(dt);
  updateTyrePuffs(dt);
  updateWake(dt);
  updateFlightTones();
  if (his) updateSpots(dt);
  updateFallingStages(dt);
  updateSatellites(dt);   // satellites keep unfolding / drifting whatever he flies
}

// Stall wobble when slow and nose-high; a rising whistle in a fast dive.
function updateFlightTones() {
  if (state.vp.rocket || state.vp.shuttle) { setTone("stall", "triangle", 170, 0); setTone("dive", "sine", 500, 0); return; }   // (v235: nor the shuttle's climb)
  const flying = state.phase === "AIRBORNE" && !state.exploding;
  const slow = flying && state.speed < state.vp.cruiseSpeed * 0.55 && state.pitch > 10;
  const dive = flying && state.pitch < -15 && state.speed > state.vp.cruiseSpeed * 0.9;
  setTone("stall", "triangle", 170 + Math.sin(frameCount * 0.4) * 25, slow ? 0.11 : 0);
  setTone("dive", "sine", dive ? 500 + (-state.pitch - 15) * 28 : 500, dive ? 0.09 : 0);
}

// ---- the frame's three tails (v220, B3) --------------------------------------
// update() has one full path and two early returns that run part of the same tail: the bang (while he is in
// pieces) and the picker's hold (v212: menuOpen() && !vehParked()). Each tail is three steps, always in this
// order: the WORLD goes on around him (frameWorld), the PICTURE is posed (framePicture), and the CONTROLS are
// decided and drawn (frameControls). FRAME_TAILS names, per tail, which sub-steps it runs -- moved verbatim from
// update(), each tail in exactly its old order; a sub-step a tail skips is false, never quietly run.
//   frame  update()'s own tail: all of the world, the feel, the sun and the ambient life, the buttons, the speed
//          pair's dimming, the HUD. (lockUpdate and the audio sit between the picture and the controls, and the
//          fx and the explosion's free pieces after them, in update() where they always were.)
//   bang   in pieces (state.exploding): the ground, the shatter, the train (after the shatter -- the old order),
//          the traffic and the rewards, the junctions, the chase and the booster going out; the camera and his
//          model; the buttons and the HUD. Its sky, fx and shake follow in update(), after the HUD, as they
//          always did. The frame he bangs on in the fixed-wing flight model (resolveSolidWalls) runs these
//          controls too. (v220, Q-6) The buttons were not recomputed here: a plane that hit a wall kept its
//          faster and slower buttons up for the whole bang, and a tap on one still moved his step. Every
//          button is the table's now, in pieces as everywhere else (slot_checks, "buttons in pieces"). The
//          eject button is not the table's (eject.js owns it, at the top of update()): Q-19, not this.
//   hold   behind the picker: only what never touches him (the crash warning goes quiet, smoke drifts, a dropped
//          stage still flies home); the camera, his model, the sky and the fx; the buttons and the HUD.
const FRAME_TAILS = {
  frame: {
    world:    { space: true,  ground: true,  scenery: true,  train: "before", towns: true,  traffic: true,
                still: false, roads: false,  around: true },
    picture:  { feel: true,  sun: true,  skyFx: false },
    controls: { buttons: true,  speed: true },
  },
  bang: {
    world:    { space: false, ground: true,  scenery: false, train: "after",  towns: false, traffic: true,
                still: false, roads: true,   around: false },
    picture:  { feel: false, sun: false, skyFx: false },
    controls: { buttons: true,  speed: false },   // (v220, Q-6) the buttons too: see the header
  },
  hold: {
    world:    { space: false, ground: false, scenery: false, train: false,    towns: false, traffic: false,
                still: true,  roads: false,  around: false },
    picture:  { feel: false, sun: false, skyFx: true },
    controls: { buttons: true,  speed: false },
  },
};
// proportional, so a big bang lingers and a small one is gone
function frameShake(dt) {
  shakeAmp = Math.max(0, shakeAmp - dt * TUNE.camera.shakeDecay * Math.max(0.22, shakeAmp));
}
function frameWorld(dt, tail, dadOn) {
  const W = FRAME_TAILS[tail].world;
  if (W.space) {
    const aglSpace = state.y - Math.max(terrainEff(state.x, state.z), TUNE.waterLevel);
    let spaceTarget = 0;
    if (!state.vp.capped && state.phase === "AIRBORNE") {
      spaceTarget = clamp((aglSpace - TUNE.spaceAltitude) / TUNE.spaceBlendBand, 0, 1);
    } else if (state.vp.rocket && rk.onBody) {
      spaceTarget = 1;   // sitting on the Moon or Mars
    }
    const dEnvS = typeof dadEnv === "function" ? dadEnv() : null;   // v158: a dad mission may keep the day sky high up
    if (dEnvS && dEnvS.space !== undefined) spaceTarget = dEnvS.space;
    state.spaceF += (spaceTarget - state.spaceF) * Math.min(1, 1.4 * dt);
    if (state.vp.capped && (state.phase === "AIRBORNE" || state.phase === "CLIMB_AWAY")) {
      if (state.y > TUNE.otherVehicleCeiling) {
        state.y = TUNE.otherVehicleCeiling;
        if (state.pitch > -2) state.pitch -= 20 * dt;
      }
    }
    updateSky(dt);
    const sf = state.spaceF;
    stars.material.opacity = Math.max(sf, LOOK.isNew ? lookDuskStars(state.nightF) : state.nightF);
    earthMesh.material.opacity = sf * 0.96;
    // the Earth follows along below, but stops rising once you're in deep space so it
    // looks like a ball far beneath the Moon rather than a wall next to it
    // In deep space the Earth stays far below as a ball in a black sky -- from the
    // Moon it must never fill the view like a blue sky.
    earthMesh.position.set(state.x, Math.min(state.y - 3600, -1400), state.z);
    earthMesh.visible = sf > 0.02 && !state.vp.shuttle;   // (v235) the shuttle has its own Earth below it (shuttle.js shEarth)
    satellite.visible = station.visible = sf > 0.05;
    if (satellite.visible) {
      satellite.rotation.y += dt * 0.4;
      satellite.rotation.x += dt * 0.12;
      station.rotation.y += dt * 0.16;
    }
    waterMesh.visible = sf < 0.9;
    updateWater(dt);
    artUpdate();
  }

  if (W.ground) updateChunks(state.x, state.z);
  if (W.scenery) updateScenery(state.x, state.z, false);
  if (W.train === "before") updateTrain(dt, state.x, state.z);
  if (W.ground) updateShatter(dt);
  if (W.train === "after") updateTrain(dt, state.x, state.z);
  if (W.towns) {
    cullLandmarks(dt, state.x, state.z);
    cityUpdate(dt);
    if (typeof ldUpdate === "function") ldUpdate(dt);   // v197: London's clock, wheel, ships and whale
  }
  if (W.traffic) {
    updateTraffic(dt, state.x, state.y, state.z);
    updateMissiles(dt);
    updateRewards(dt);
  }
  if (LOOK.isNew) lookDuskSim(dt);   // (v263) ?look=new: the dusk's solids are built and its boats' boxes moved in the sim (lookdusksolids.js)
  updateCrashWarning(dt);   // (behind the picker it is muted: an alarm already sounding goes off)
  if (W.still) {
    // the world's own pieces go on: a dropped stage still flies home, a fairing still chutes into the
    // net boat, smoke drifts, satellites he let go keep unfolding -- none of it touches him (his rings,
    // targets and spots wait with him; no new spray is made off a vehicle that is not moving)
    updateSmoke(dt); updateCraters(dt);
    updateFallingStages(dt); updateSatellites(dt);
  }
  if (W.roads) {
    // The junctions keep cycling and the police keep coming while he is in
    // pieces. The bang returns before `updateHighway`, so without these two
    // the lights froze mid-bang and popped on reassembly, and a chase stopped
    // dead for the length of the explosion -- which made crashing a way of
    // shaking them off, and it is not one.
    if (typeof ltUpdate === "function" && lights.built) ltUpdate(dt);
    if (typeof updatePolice === "function") updatePolice(dt);
    // and the Corvette's booster goes out in the bang (v159): its roar and flames stop
    if (typeof cvUpdate === "function" && vehBooster()) cvUpdate(dt, false);
    rumble = 0;
  }
  skyDome.position.set(state.x, state.y, state.z);
  waterMesh.position.set(state.x, TUNE.waterLevel, state.z);

  if (W.around) {
    const hx = -Math.sin(state.heading), hz = -Math.cos(state.heading);
    for (const c of clouds) {
      const dx = c.position.x - state.x, dz = c.position.z - state.z;
      if (dx * dx + dz * dz > TUNE.fogFar * TUNE.fogFar * 1.44) {
        respawnCloud(c, state.x, state.z, hx, hz, true);
      }
    }

    const pulse = 1 + Math.sin(gameMs() * 0.001 * TUNE.ringPulseRate) * 0.07;
    for (const r of rings) r.scale.setScalar(pulse);
    const blinkOn = Math.sin(gameMs() * 0.004) > -0.3;
    for (const b of blinkers) if (!b.userData.override) b.visible = blinkOn;

    updateHighway(dt);
    if (typeof trackFrame === "function") trackFrame(dt);
    if (!dadOn) updateSetpiecesLate(dt);   // the carrier deck holds him only after the flight model has run
  }
}
function framePicture(dt, tail) {
  const P = FRAME_TAILS[tail].picture;
  if (P.feel) updateFeel(dt);   // field of view, bob, the nod and the hit-stop -- picture only
  applyCamera(dt);
  if (P.sun) {
    updateSunRig();            // the shadow box rides the camera, so it must follow it
    updateAtmosphere(dt);      // ... and the sun billboard is pinned off the camera too
    updateAmbient(dt, state.x, state.y, state.z);
    frameShake(dt);
  }
  updateVehicleModel(dt);
  if (P.skyFx) {
    updateSky(dt);
    updateFx(dt);
  }
  dcLate();   // (v285) the double catch's strip and rings
  if (typeof rsqLate === "function") rsqLate();   // (v275) a rescue's rings and hoops, on the camera this frame is drawn with
}
function frameControls(tail) {
  const C = FRAME_TAILS[tail].controls;
  // EVERY button, from js/buttons.js, computed from scratch. Last thing before
  // the HUD, so nothing any vehicle did to the DOM this frame can survive it --
  // which is what makes the sixteen `add("hidden")` suppressions unnecessary.
  if (C.buttons) btnUpdateAll();
  if (C.speed) spdUpdateButtons();       // ... then the speed pair's dimming, which is appearance
  updateHud();
}

// (v272) the frame, then the tower's same-frame cut: voFrame runs at the top of the frame, before the bang this frame
// can happen, so a tower line still speaking when he bangs is cut here, the same frame (voice.js voTowerAfter; the
// 2026-12-17 nightly's leave matrix: "voice:landing3" in pieces for one frame)
function update(dt) {
  updateFrame(dt);
  if (typeof voTowerAfter === "function") voTowerAfter();
}

function updateFrame(dt) {
  frameCount++;
  if (typeof PERF !== "undefined") PERF.idle();   // (v263) no draw is under way: a batch's originals answer every question again, whatever became of the last draw (perf.js)
  missionScreenTick();   // (v238) the shuttle's mission cards come up full once the tap rule's frames have passed (input.js)
  state.gameT += dt;   // (v203) the game's own clock: every bob and pulse times off it
  // (v245) Mission Control's voice (voice.js): first, on every frame of every path below -- the picker's hold, a bang,
  // the eject -- so a way out of the satellite act silences it that frame; it reads the act and writes none of it
  if (typeof voFrame === "function") voFrame(dt);
  // v147: dad mode's pad lockout and, inside dad mode, its sortie (dadmode.js)
  if (typeof dadTick === "function") dadTick(dt);
  updateEjectControl();
  // The horn is silenced here too: carHornCan() is false while he is under the
  // canopy, and without this call the tones would keep sounding for the whole
  // ejection -- update() returns before the frame's usual horn pass.
  // (v213) ... and the engine's voice: ejectStart set it to 0, but the voice is moved only by
  // engUpdate, below this return -- it droned at cruise for the whole rescue
  if (eject.active) { updateEjection(dt); audioFrame(dt, "eject"); return; }
  if (!Number.isFinite(state.x) || !Number.isFinite(state.y) || !Number.isFinite(state.z)) spawnAtAirport(state.originIdx);   // (v214) paired
  applyKeyboard(dt);
  // v154: inside dad mode his world is scenery. His events, set-pieces and rewards all
  // key off `state`, which is dad's aircraft there: on the Dambusters' lake the fireworks
  // barge armed and counted down. None of them runs while dad mode is on.
  const dadOn = typeof dadHere === "function" && dadHere();
  if (!dadOn) { updateEvents(dt); updateSetpieces(dt); }
  // The picker shares the top-left slot with the go button, and sits over it in the
  // DOM -- so it may only appear where the go button cannot: parked at home. Out at
  // the station, on a spacewalk or on the Moon it would eat the tap that means
  // "take me back", and drop him into the vehicle screen instead.
  updateHeliControls();
  el.gearBtn.classList.toggle("gear-up", !state.gearDown);
  const thOffVis = Math.round(Math.cos(state.dirIdx === 0 ? 0 : Math.PI)) * (TUNE.runwayLength / 2);
  const dzVis = state.z - (AIRPORTS[state.destIdx].cz + thOffVis);
  // the icon only: whether the go button EXISTS is btnSkipShows() in js/buttons.js
  if (!state.vp.rocket && !state.vp.shuttle && el.skipBtn.dataset.target !== "home") el.skipBtn.dataset.target = "home";   // (v235: the shuttle's is the house, shuttle.js)
  // Parked on the carrier deck he is stopped on a ship: no missiles -- the
  // catapult button owns that slot while he is up there. (The speed pair is
  // decided once a frame in spdUpdateButtons, which applies the same test.)
  const onDeck = typeof carrierOnDeck === "function" && carrierOnDeck();
  const inFlight = (state.phase === "AIRBORNE" || state.phase === "CLIMB_AWAY") && !onDeck;
  el.missileBtn.classList.toggle("cooldown", state.missileCooldown > 0);
  const gT = state.gearDown ? 1 : 0;
  if (state.gearAnim !== gT) {
    state.gearAnim = clamp(state.gearAnim + (gT > state.gearAnim ? 1 : -1) * 1.7 * dt, 0, 1);
  }
  if (state.exploding) {
    state.explodeTimer -= dt;
    const seeking = state.explodeTimer <= 0.5;
    updateExplosion(dt, safePos, seeking);
    setEngine(0.01);
    if (state.vp.rocket || state.vp.shuttle) setRocketEngine(0, state.spaceF);   // (v235: the shuttle's roar is the rocket's voice)
    state.engaged = false;
    frameWorld(dt, "bang", dadOn);   // the world, the junctions and the chase go on while he is in pieces
    framePicture(dt, "bang");
    frameControls("bang");
    updateSky(dt);   // rain, snow and the dome keep moving while it reassembles
    updateFx(dt);
    frameShake(dt);
    if (state.explodeTimer <= 0) {
      state.exploding = false;
      state.x = safePos.x;
      state.y = safePos.y;
      state.z = safePos.z;
      forEachSolid(b => {
        if (state.x > b.x - b.hw - 6 && state.x < b.x + b.hw + 6 &&
            state.z > b.z - b.hd - 6 && state.z < b.z + b.hd + 6) {
          state.y = Math.max(state.y, b.y1 + 40);
        }
      }, state.x, state.z, 7);
      if (LOOK.isNew && (vehKind() === "plane" || vehKind() === "heli")) lookDuskSafe(state, state.heading);   // (v265) ?look=new only: every put-back of an aircraft is clear of the dusk's rods, and so is the way on (lookdusksolids.js)
      state.speed = state.vp.cruiseSpeed * 0.6;
      state.pitch = 0;
      state.bank = 0;
      state.airVy = null;
      state.canRotate = false;
      state.approachLatch = false;
      vehReassemble();        // the contract's slot: back on the road, on the water, on the pad
      whoosh();
      boing();
      state.popTimer = 0.45;
    }
    return;
  }
  // (v212) Behind the picker nothing happens to him. Its cards cover the world and take his finger,
  // so a plane left flying on under them hands-off flew into the ground -- the alarm, then a bang,
  // while he was choosing a card -- and popped targets he never aimed at. Whatever he is in holds
  // where it was until he picks (which puts him somewhere new) or shuts the cards (and goes on from
  // there). Parked, nothing is moving: that frame runs as ever.
  if (menuOpen() && !vehParked()) {
    el.rotateArrow.classList.remove("on");
    frameWorld(dt, "hold", dadOn);   // only what never touches him (FRAME_TAILS.hold)
    framePicture(dt, "hold");
    audioFrame(dt, "hold");   // the bed and the engine, and (v217, Q-3) his vehicle's motion voices go quiet
    frameControls("hold");
    frameShake(dt);
    return;
  }
  if (state.phase !== "AIRBORNE") state.flaring = false;
  let targetBank = 0, targetPitch = 0;
  if (state.touching) {
    targetBank = state.ctrlBank * state.vp.bankLimitDeg;
    targetPitch = state.ctrlPitch * state.vp.pitchLimitDeg;
  }

  // Whatever he is in drives itself, out of the one table in js/vehicles.js.
  // This used to be a chain of `else if (state.vp.boat)` clauses whose ORDER was
  // load-bearing -- a yacht is a boat, so it had to be asked about first -- and
  // there were three more chains like it in two other files, in two other
  // orders. `vehUpdate` returns false only for the fixed-wing aircraft, whose
  // ground and air branches are the flight model itself and run below.
  if (toyWorld.wash) {
    twWashGuide(dt);
  } else if (vehUpdate(dt)) {
    // the vehicle owned the frame
  } else if (state.phase === "TAXI" || state.phase === "ROLL") {
    groundPhase(dt);
    // Solid on the ground too (solids.js): a hangar is a wall at taxi speed as
    // well as in the air. Anything under the wheels plus a kerb is ground.
    resolveSolidWalls(Math.max(terrainEff(state.x, state.z), TUNE.waterLevel) + 0.5);
    setEngine(state.speed / state.vp.cruiseSpeed);
    el.rotateArrow.classList.toggle("on",
      state.phase === "ROLL" && state.canRotate);
  } else {
    el.rotateArrow.classList.remove("on");

    let resp = state.touching ? TUNE.controlResponse : TUNE.autoLevelResponse;
    let turnCoupling = true;

    if (state.phase === "CLIMB_AWAY") {
      state.climbAwayTimer -= dt;
      targetPitch = TUNE.climbAwayPitchDeg;
      targetBank = 0;
      resp = TUNE.controlResponse;
      state.assistBias *= Math.max(0, 1 - 3 * dt);
      state.speed += (state.vp.cruiseSpeed - state.speed) * Math.min(1, 1.2 * dt);
      if (state.climbAwayTimer <= 0) {
        state.phase = "AIRBORNE";
        flags.missed++;
      }
    } else if (state.phase === "LANDED") {
      state.speed = Math.max(state.speed - TUNE.brakeDecel * 0.55 * dt, 0);
      rumble = state.speed > 6 ? 0.035 * Math.min(1, state.speed / 40) : 0;
      setRolling(state.speed / Math.max(1, state.vp.cruiseSpeed));
      targetPitch = 0;
      targetBank = 0;
      resp = 4;
      turnCoupling = false;
      state.assistBias = 0;
      const adR = state.approachData;
      if (adR && Math.abs(adR.along) < TUNE.runwayLength) {
        state.heading += wrapPi(adR.t - state.heading) * Math.min(1, 1.5 * dt);
      }
      if (state.speed <= 0.05 && !state.celebrated) {
        state.celebrated = true;
        confettiBurst();
        cheer();
        const at = state.landedIdx === undefined ? state.destIdx : state.landedIdx;
        arrivalShow(at);
        apronVehiclesTo(at, true);
        state.celebrateTimer = 6.0;   // long enough for the fireworks and the trucks to arrive
      }
      if (state.celebrated) {
        state.celebrateTimer -= dt;
        if (state.celebrateTimer <= 0) {
          const at = state.landedIdx === undefined ? state.destIdx : state.landedIdx;
          state.originIdx = at;
          state.destIdx = apDest(at);
          state.dirIdx = at === 1 ? 1 : 0;   // NY -> fly south, CA -> fly north, London -> south to NY
          spawnForTakeoff();
        }
      }
    } else {
      updateAssists(dt);
      if (state.liftoffTimer > 0) {
        state.liftoffTimer -= dt;
        targetPitch = TUNE.liftoffPitchDeg;
      }
      if (state.engaged) {
        targetBank += state.assistBias;
      }
      targetBank = clamp(targetBank, -state.vp.bankLimitDeg, state.vp.bankLimitDeg);
      targetPitch = clamp(targetPitch, -state.vp.pitchLimitDeg, state.vp.pitchLimitDeg);
      // Auto-flare: on an engaged approach, below flareAgl the nose levels off
      // regardless of the stick and the plane settles at a steady sink. He
      // can't arrive nose-first or tail-first -- he just arrives.
      state.flaring = false;
      if (state.engaged && state.approachData) {
        const aglNow = state.y - Math.max(terrainEff(state.x, state.z), TUNE.waterLevel);
        const latOk = Math.abs(state.approachData.lat) <= (TUNE.runwayWidth / 2) * TUNE.touchdownLatTolMult;
        const ad = state.approachData;
        const overRunway = ad.along > -50 && ad.along < TUNE.runwayLength / 2 + 40;
        if (latOk && ad.along > -300 && aglNow < TUNE.flareAgl && (!state.vp.hasGear || state.gearDown)) {
          const k = 1 - clamp(aglNow / TUNE.flareAgl, 0, 1);
          targetPitch = lerp(targetPitch, 1.5, k);
          state.flaring = true;
        } else if (latOk && overRunway && aglNow < TUNE.flareStartAgl && (!state.vp.hasGear || state.gearDown)) {
          // Crossed the threshold high with the stick released: ease the nose
          // down so the flare band is reached before the runway runs out.
          targetPitch = Math.min(targetPitch, -3);
          state.flaring = true;
        }
      }
      let targetSpeed = state.vp.cruiseSpeed * spdMul();
      if (state.engaged) targetSpeed = Math.max(targetSpeed, TUNE.minFlyingSpeed);
      state.speed += (targetSpeed - state.speed) * Math.min(1, TUNE.autoThrottleResponse * 1.6 * dt);
    }

    const k = Math.min(1, resp * dt);
    state.bank += (targetBank - state.bank) * k;
    state.pitch += (targetPitch - state.pitch) * k;

    const effBank = clamp(state.bank + state.assistBias, -state.vp.bankLimitDeg, state.vp.bankLimitDeg);
    if (turnCoupling) {
      state.heading -= state.vp.turnRateDeg * DEG * (effBank / state.vp.bankLimitDeg) * dt;
    }

    const pr = state.pitch * DEG;
    const hr = state.heading;
    const cp = Math.cos(pr);
    forward.set(-Math.sin(hr) * cp, Math.sin(pr), -Math.cos(hr) * cp);
    state.x += forward.x * state.speed * dt;
    state.z += forward.z * state.speed * dt;
    state.y += forward.y * state.speed * dt;
    if (state.flaring) state.y -= TUNE.flareSink * dt;

    setEngine(state.speed / state.vp.cruiseSpeed);

    resolveSolidWalls();
    if (state.exploding) {
      frameControls("bang");   // the frame he bangs on: the bang's controls (FRAME_TAILS.bang)
      updateFx(dt);
      return;
    }

    const groundNow = terrainEff(state.x, state.z);
    let contactGround = Math.max(groundNow, TUNE.waterLevel);
    if (groundNow > TUNE.waterLevel + 0.01) contactGround = groundNow;
    for (let i = 0; i < buildingBoxes.length; i++) {
      const bb = buildingBoxes[i];
      if (Math.abs(state.x - bb.x) < bb.hw + 2 && Math.abs(state.z - bb.z) < bb.hd + 2) {
        if (state.y < bb.top + 4) contactGround = Math.max(contactGround, bb.top);
      }
    }

    if (state.phase === "LANDED") {
      state.y = groundNow + TUNE.gearHeight;
    } else {
      const agl = state.y - Math.max(groundNow, TUNE.waterLevel);
      const halfW = TUNE.runwayWidth / 2;
      const halfL = TUNE.runwayLength / 2;
      const ad = state.approachData || { t: 0, along: 1e9, lat: 1e9 };
      const withinLat = Math.abs(ad.lat) <= halfW * TUNE.touchdownLatTolMult;
      // The flattened pad extends 300 m short of the threshold; touching down
      // anywhere on it is a landing (he rolls onto the runway), never a plane
      // pinned 0.6 m off the ground with its wheels underground.
      const overRect = ad.along > -300 && ad.along < halfL + 40 && withinLat;   // same band as the landing zone

      const gearOk = !state.vp.hasGear || state.gearDown;
      // state.y is the plane reference; the wheels hang gearHeight below it.
      if (state.maxAglSinceLiftoff !== undefined && agl > state.maxAglSinceLiftoff) state.maxAglSinceLiftoff = agl;
      if (state.phase === "AIRBORNE" && overRect && climbedOut() && agl <= TUNE.gearHeight + TUNE.touchdownClearance) {
        if (!gearOk) {
          state.exploding = true;
          state.explodeTimer = TUNE.reassembleDelay;
          safePos.x = state.x;
          safePos.z = state.z;
          safePos.y = Math.max(state.y, groundNow + 60);
          triggerExplosion(state.x, state.y, state.z, clamp(state.speed / 80, 0, 1));
        } else if (Math.abs(wrapPi(state.heading - ad.t)) <= TUNE.touchdownHeadingTolDeg * DEG) {
          state.phase = "LANDED";
          state.landedIdx = state.approachIdx;
          state.engaged = false;
          flags.touchdown++;
          chirp();
          touchdownFx();
          state.y = groundNow + TUNE.gearHeight;
        } else {
          goAround(groundNow);
        }
      } else if (
        state.phase === "AIRBORNE" && state.approachLatch && agl < 45 &&
        (ad.along > halfL + 40 || (ad.along > 60 && !withinLat))
      ) {
        goAround(groundNow);
      } else if (state.liftoffTimer <= 0 && agl <= TUNE.terrainClearance && !onAnyRunwayRect(state.x, state.z) && !inLandingZone()) {
        state.exploding = true;
        state.explodeTimer = TUNE.reassembleDelay;
        safePos.x = state.x;
        safePos.z = state.z;
        safePos.y = Math.max(groundNow, TUNE.waterLevel) + 60;
        triggerExplosion(state.x, Math.max(state.y - 2, contactGround + 1), state.z, clamp(state.speed / 80, 0, 1));
      }

      if (state.phase === "AIRBORNE" || state.phase === "CLIMB_AWAY") {
        const floorNow = Math.max(terrainEff(state.x, state.z), TUNE.waterLevel);
        // With the wheels down on the landing pad the floor is gear height, not
        // belly height -- the model must never sit below the ground.
        const minY = floorNow + (inLandingZone() || onAnyRunwayRect(state.x, state.z) ? TUNE.gearHeight : 0.6);
        if (state.y < minY) {
          state.y = minY;
        }
      }
    }
  }

  frameWorld(dt, "frame", dadOn);
  framePicture(dt, "frame");

  lockUpdate(dt);           // the gates, the water and the beacons
  // The frame's audio (audio.js, AUDIO_TAILS): the bed for wherever he is (wind, rotor wash, cabin hum,
  // dust, or almost nothing), the horn's tones, and the engine voice from whatever `setEngine` was last told.
  // (v217) The bed moved here from before updateVehicleModel, and lockUpdate up from after the horn: neither
  // updateVehicleModel nor lockUpdate writes a voice or reads anything the bed or the horn sets, and the
  // bed reads nothing they set (only the wind bed reads his height, and a boat in the lock hears the sea).
  audioFrame(dt, "frame");
  frameControls("frame");
  updateFx(dt);
  updateExplosion(dt, safePos, false);
}
