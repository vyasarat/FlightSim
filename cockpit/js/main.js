"use strict";
// The home arrow rides a ring around the middle of the screen. On a tall screen
// that ring passes straight through the top-left pair, so it is walked inwards
// along its own bearing until it is clear of every control -- the direction is
// the whole message, the distance from the middle carries nothing.
function homeArrowRadius(cx, cy, theta) {
  // Measured, not assumed: the svg is sized in CSS and the narrow-screen media
  // query changes it, so `TUNE.homeIndicatorSize` is the smaller of the two
  // numbers and clearing by it leaves the arrow a third of the way onto the
  // button. Take what it actually paints, plus a margin.
  // offsetWidth, not getBoundingClientRect: the arrow is rotated, and what is
  // wanted is the unrotated side so the diagonal can be allowed for once.
  const w = el.homeArrow.offsetWidth || TUNE.homeIndicatorSize;
  const half = w * 0.708 + 6;                  // half the rotated bounding box
  const r0 = Math.min(cx, cy) - TUNE.homeIndicatorSize * 0.75 - 10;
  return typeof btnRingRadius === "function" ? btnRingRadius(cx, cy, theta, r0, half) : r0;
}

function updateHomeArrow() {
  el.homeArrow.classList.toggle("sh", !!(state.vp && state.vp.shuttle));   // (v235 round 4) the shuttle's own look, below
  if (state.phase !== "AIRBORNE" && state.phase !== "CLIMB_AWAY") {
    el.homeArrow.classList.remove("on");
    return;
  }
  if (state.vp.rocket && state.spaceF > 0.5) { updateSpaceArrow(); return; }
  // (v235) the shuttle: in orbit its way home is the house on the go button; gliding home the arrow points at the next
  // ring (or, past the last, the runway) whenever that is off his screen (shuttle.js shArrowAt)
  if (state.vp.shuttle) {
    const t = typeof shArrowAt === "function" ? shArrowAt() : null;
    if (t) updateEdgeArrow(t, TUNE.shuttle.arrow); else el.homeArrow.classList.remove("on");
    return;
  }
  const thz = AIRPORTS[state.destIdx].cz;
  const rx = -state.x, rz = thz - state.z;
  const dist = Math.sqrt(rx * rx + rz * rz);
  if (dist <= TUNE.homeIndicatorDistance || state.engaged) {
    el.homeArrow.classList.remove("on");
    return;
  }
  el.homeArrow.classList.add("on");

  const fx = -Math.sin(state.heading), fz = -Math.cos(state.heading);
  const dot = fx * rx + fz * rz;
  const cross = fx * rz - fz * rx;
  const theta = Math.atan2(cross, dot);

  const cx = window.innerWidth / 2, cy = window.innerHeight / 2;
  const radius = homeArrowRadius(cx, cy, theta);
  el.homeArrow.style.left = (cx + Math.sin(theta) * radius) + "px";
  el.homeArrow.style.top = (cy - Math.cos(theta) * radius) + "px";
  el.homeArrow.style.transform = `translate(-50%,-50%) rotate(${theta * 180 / Math.PI}deg)`;
}

// In space the arrow points at where he is going: the chosen destination, or home
// once he is on the way back (after a planet, the station, or with the satellite out).
const spaceTarget = new THREE.Vector3();
function updateSpaceArrow() {
  let tx, ty, tz;
  const goingHome = rk.launchedFromBody;
  const body = goingHome ? null : BODIES.find(b => b.name === state.dest);
  if (body) { tx = body.x; ty = body.y; tz = body.z; }
  else { const pad = rocketPad(state.originIdx); tx = pad.x; ty = pad.ground; tz = pad.z; }
  updatePointArrow(tx, ty, tz);
}
// the arrow at the screen's edge toward a point in the world, when it is off the screen (v235: shared by the rocket's
// way in space and the shuttle's next ring)
function updatePointArrow(tx, ty, tz) {
  camera.updateMatrixWorld();
  spaceTarget.set(tx, ty, tz).project(camera);
  const behind = spaceTarget.z > 1;
  let sx = spaceTarget.x, sy = spaceTarget.y;
  if (behind) { sx = -sx; sy = -sy; }
  if (!behind && Math.abs(sx) < 0.85 && Math.abs(sy) < 0.8) { el.homeArrow.classList.remove("on"); return; }   // in view: no arrow needed
  el.homeArrow.classList.add("on");
  const theta = Math.atan2(sx, sy);
  const cx = window.innerWidth / 2, cy = window.innerHeight / 2;
  const radius = homeArrowRadius(cx, cy, theta);
  el.homeArrow.style.left = (cx + Math.sin(theta) * radius) + "px";
  el.homeArrow.style.top = (cy - Math.cos(theta) * radius) + "px";
  el.homeArrow.style.transform = `translate(-50%,-50%) rotate(${theta * 180 / Math.PI}deg)`;
}

// (v235 round 4) the shuttle's arrow to its next ring: up only while the ring is WHOLLY off the picture (every point of
// it, at the top of its pulse, outside the view above the dash), pinned to the picture's edge on the side the ring is
// -- slid along that edge only as far as it must to clear a button, its turned square's bounding box tested -- and
// turned to point at it. Its look (the
// rings' cyan, a dark outline, a pulse, its size) is index.html's `#homeArrow.sh`. The rocket's (updatePointArrow) is
// not this and does not change.
const edgeP = new THREE.Vector3(), edgeU = new THREE.Vector3(), edgeV = new THREE.Vector3(), edgeW = new THREE.Vector3(), edgeUp = new THREE.Vector3(0, 1, 0), edgeX = new THREE.Vector3(1, 0, 0);
function edgeArrowView() {
  const W = window.innerWidth, H = window.innerHeight;
  const d = el.dash && el.dash.getBoundingClientRect();
  const bottom = d && d.height > 0 && d.top > H * 0.3 ? d.top : H;
  return { W, H, bottom };
}
function edgeSeen(p, V) {
  edgeP.copy(p).project(camera);
  if (edgeP.z > 1 || edgeP.z < -1) return false;
  const px = (edgeP.x * 0.5 + 0.5) * V.W, py = (-edgeP.y * 0.5 + 0.5) * V.H;
  return px >= 0 && px <= V.W && py >= 0 && py <= V.bottom;
}
function updateEdgeArrow(t, o) {
  camera.updateMatrixWorld();
  const V = edgeArrowView();
  let seen = edgeSeen(edgeV.set(t.x, t.y, t.z), V);
  if (!seen && t.r > 0) {
    // the ring's rim, as many points round as `o.rim`
    const u = edgeU.copy(Math.abs(t.n.y) < 0.9 ? edgeUp : edgeX).cross(t.n).normalize(), v = edgeW.crossVectors(t.n, u).normalize();
    for (let k = 0; k < o.rim && !seen; k++) {
      const a = k / o.rim * Math.PI * 2;
      seen = edgeSeen(edgeV.set(t.x, t.y, t.z).addScaledVector(u, Math.cos(a) * t.r).addScaledVector(v, Math.sin(a) * t.r), V);
    }
  }
  if (seen) { el.homeArrow.classList.remove("on"); return; }
  edgeP.set(t.x, t.y, t.z).project(camera);
  const cx = V.W / 2, cy = V.bottom / 2;
  let px = (edgeP.x * 0.5 + 0.5) * V.W - cx, py = (-edgeP.y * 0.5 + 0.5) * V.H - cy;
  if (edgeP.z > 1) { px = -px; py = -py; }   // behind him: the way round is the mirror
  if (Math.abs(px) + Math.abs(py) < 1e-6) py = -1;
  const theta = Math.atan2(px, -py);   // 0 = up the screen, clockwise
  const size = Math.min(V.W, V.H) < o.phoneBelow ? o.sizePhone : o.size, half = size / 2, m = half * (1 + o.pulse) + o.pad;
  const sx = Math.abs(Math.sin(theta)), sy = Math.abs(Math.cos(theta));
  const Rx = sx > 1e-6 ? (cx - m) / sx : 1e9, Ry = sy > 1e-6 ? (cy - m) / sy : 1e9, R = Math.min(Rx, Ry);
  let ax = cx + Math.sin(theta) * R, ay = cy - Math.cos(theta) * R;
  // what it covers on the screen is the turned, pulsing square's bounding box, not the square
  const hb = half * (1 + o.pulse) * (sx + sy) + 2;
  if (typeof btnRectBlocked === "function" && btnRectBlocked(ax - hb, ay - hb, ax + hb, ay + hb)) {
    // a button on that edge: slide ALONG the edge (it stays at the edge, turned to the ring), the nearest clear place
    const alongY = Rx <= Ry, lo = m, hi = alongY ? V.bottom - m : V.W - m, at = alongY ? ay : ax;
    let found = false;
    for (let d = 8; d < hi - lo && !found; d += 8) {
      for (const s of [-1, 1]) {
        const c = at + s * d;
        if (c < lo || c > hi) continue;
        const bx = alongY ? ax : c, by = alongY ? c : ay;
        if (!btnRectBlocked(bx - hb, by - hb, bx + hb, by + hb)) { ax = bx; ay = by; found = true; break; }
      }
    }
    if (!found && typeof btnRingRadius === "function") {
      const r = btnRingRadius(cx, cy, theta, R, hb);
      ax = cx + Math.sin(theta) * r; ay = cy - Math.cos(theta) * r;
    }
  }
  el.homeArrow.style.setProperty("--sh-arrow", size + "px");
  el.homeArrow.style.left = ax + "px";
  el.homeArrow.style.top = ay + "px";
  el.homeArrow.style.transform = `translate(-50%,-50%) rotate(${theta * 180 / Math.PI}deg)`;
  el.homeArrow.dataset.theta = theta.toFixed(4);
  el.homeArrow.classList.add("on");
}

function updateAimMarker() {
  if ((state.phase !== "AIRBORNE" && state.phase !== "CLIMB_AWAY") || state.vp.shuttle) {   // (v235: the shuttle has nothing to aim)
    el.aimMarker.classList.remove("on");
    return;
  }
  const pr = state.pitch * DEG, hr = state.heading;
  const cp = Math.cos(pr);
  const fx = -Math.sin(hr) * cp, fy = Math.sin(pr), fz = -Math.cos(hr) * cp;

  camera.updateMatrixWorld();
  camera.getWorldDirection(camFwd);
  aimWorld.set(state.x + fx * TUNE.aimMarkerDistance, state.y + fy * TUNE.aimMarkerDistance, state.z + fz * TUNE.aimMarkerDistance);
  const toAim = aimTmp.copy(aimWorld).sub(camera.position);
  if (toAim.dot(camFwd) <= 0) {
    el.aimMarker.classList.remove("on");
    return;
  }
  aimWorld.project(camera);

  const px = (aimWorld.x * 0.5 + 0.5) * window.innerWidth;
  const py = (-aimWorld.y * 0.5 + 0.5) * window.innerHeight;
  const m = 30;
  const cx2 = clamp(px, m, window.innerWidth - m);
  const cy2 = clamp(py, m, window.innerHeight - m);
  // IT GETS OUT OF THE WAY OF A CONTROL. The marker is clamped to the screen, so
  // where he is aiming can land squarely on a button -- on the helicopter it sat
  // on the speed stepper, a reticle over a control, at every viewport. Nothing
  // becomes unpressable (it does not take pointer events) but he cannot read the
  // button underneath, and readability beats the effect: it simply goes while it
  // would overlap one, and comes back the moment it would not.
  // its own drawn size, not a guess: the svg is clamp(24px, 4.2vmin, 38px)
  const aimSvg = el.aimMarker.querySelector("svg");
  const half = (aimSvg ? aimSvg.getBoundingClientRect().width || 32 : 32) / 2;
  if (typeof btnRectBlocked === "function" &&
      btnRectBlocked(cx2 - half, cy2 - half, cx2 + half, cy2 + half)) {
    el.aimMarker.classList.remove("on");
    return;
  }
  el.aimMarker.classList.add("on");
  el.aimMarker.style.left = cx2 + "px";
  el.aimMarker.style.top = cy2 + "px";
}

const hudLast = {};   // last written HUD strings: write to the DOM only on change
function updateHud() {
  updateHeliControls();
  twControlsLate();
  const asiFrac = clamp(state.speed / TUNE.asiMaxSpeed, 0, 1);
  const asiT = `rotate(${(-120 + asiFrac * 240).toFixed(1)}deg)`;
  if (hudLast.asi !== asiT) { hudLast.asi = asiT; el.asiNeedle.style.transform = asiT; }
  const altM = Math.max(0, state.y - Math.max(terrainEff(state.x, state.z), TUNE.waterLevel));
  const altFrac = clamp(altM / (state.vp.rocket || state.vp.shuttle ? TUNE.rocketTune.altMax : TUNE.altMaxMeters), 0, 1);   // (v235: the shuttle climbs as high)
  el.altNeedle.style.transform = `rotate(${-120 + altFrac * 240}deg)`;
  const altStr = String(Math.round(altM));
  if (el.altDigits.textContent !== altStr) el.altDigits.textContent = altStr;
  const aiT = `rotate(${(-state.bank).toFixed(1)}deg) translateY(${(clamp(state.pitch, -40, 40) * TUNE.hudPitchPixelsPerDeg).toFixed(1)}px)`;
  if (hudLast.ai !== aiT) { hudLast.ai = aiT; el.aiBall.style.transform = aiT; }
  // (v235) in space the shuttle's ball is space over the Earth, never sky over brown ground
  const aiSpace = !!state.vp.shuttle && state.spaceF > 0.5;
  if (hudLast.aiSpace !== aiSpace) { hudLast.aiSpace = aiSpace; el.aiDial.classList.toggle("space", aiSpace); }
  if (hudLast.altLen !== altStr.length) { hudLast.altLen = altStr.length; el.altDigits.dataset.len = String(altStr.length); }

  if (state.engaged && state.approachData) {
    // `along` is negative while short of the threshold; distance-to-go is -along.
    const idealY = AIRPORTS[state.approachIdx === undefined ? state.destIdx : state.approachIdx].elev + 3 + Math.max(0, -state.approachData.along) * TUNE.glideSlope;
    const diff = state.y - idealY;
    el.glideGuide.classList.add("on");
    const gs = diff > TUNE.glideBand ? "down" : (diff < -TUNE.glideBand ? "up" : "ok");
    if (el.glideGuide.dataset.state !== gs) el.glideGuide.dataset.state = gs;
  } else {
    el.glideGuide.classList.remove("on");
  }

  updateHomeArrow();
  // (v235) the route strip is the plane's journey between two airports: nothing of the shuttle's -- hidden in it
  const stripOff = !!state.vp.shuttle;
  if (hudLast.stripOff !== stripOff) { hudLast.stripOff = stripOff; el.progressStrip.classList.toggle("hidden", stripOff); }
  if (!stripOff) updateStrip();
  updateAimMarker();
  if (typeof tnUpdateArrow === "function") tnUpdateArrow();   // (v218) where the giant robot is
}

// A relaunch (Guided Access, app switch) restores the last vehicle, direction
// and destination so the world behind the picker is already the one he left --
// but it ALWAYS opens on the vehicle screen.
//
// It used to skip the picker entirely, and with a rocket saved that meant the
// game opened on the DESTINATION screen: two planets and a space station, with
// no way back to the vehicles except a button hidden behind them. Whatever he
// had been flying, the first thing he saw was a question about space. The
// vehicles come first now and the destination screen is only ever reached by
// choosing a rocket, which is the only place it means anything. (v238) So is the
// shuttle's mission screen, by choosing the shuttle: a relaunch with a shuttle stored
// comes back as the shuttle on its pad, his mission chosen (or none, if that mission
// has gone: no card lit), and the vehicles up.
function lpRestoreChoice() {
  let v = null;
  try {
    v = localStorage.getItem("lp.vehicle");
    localStorage.removeItem("lp.sky");   // the sky button is gone; the sky is always the sunny one
  } catch (err) {}
  state.sky = 0;
  try {
    const de = localStorage.getItem("lp.dest");
    if (de === "moon" || de === "mars" || de === "station") state.dest = de;
  } catch (err) {}
  document.querySelectorAll(".destCard").forEach(c2 => c2.classList.toggle("sel", c2.dataset.dest === state.dest));
  if (typeof shmLoadChoice === "function") shmLoadChoice();   // (v238) the shuttle's mission he last picked (lp.mission), if it is still one
  el.screenMission.classList.add("hiddenS");                   // (v238, A2) and whatever is restored, never its screen
  restoreSpots();
  if (window.__lp && window.__lp.noRestore) return;
  // A vehicle that has since been removed falls back to an airliner rather than
  // dropping him on the picker: airlinerJetblue was retired and the boy who last
  // flew it should still get an aeroplane when he opens the game.
  if (v && (!TUNE.vehicles[v] || TUNE.vehicles[v].hidden)) v = "airlinerDelta";
  // (v238, A3) the space shuttle has no direction (it starts from the airport nearest its pad): a shuttle stored with no
  // lp.dir -- his first pick ever was the shuttle -- comes back as the shuttle, never the prop
  const noDir = !!(v && TUNE.vehicles[v] && TUNE.vehicles[v].shuttle && typeof shmPadAirport === "function");
  // (v253) his place, as the place cards stored it (lp.dir, or lp.start for London -- v252 needed lp.dir even then),
  // checked against the vehicle's own places (vehicles.js VEHICLE_PLACES): a stored place it does not have -- a card
  // a release took away, London for a rocket, nonsense -- comes back as the first of its own
  const place = v && TUNE.vehicles[v] && !noDir ? placeStored(v) : null;
  if (!v || (place === null && !noDir) || !TUNE.vehicles[v] || TUNE.vehicles[v].hidden) return;
  applyVehicle(v);
  document.querySelectorAll(".vehCard").forEach(c2 => c2.classList.toggle("sel", c2.dataset.v === v));
  if (noDir) spawnAtAirport(shmPadAirport());
  else placeSpawn(place);
  // the card he used last is already lit, so carrying on is a tap on the thing
  // that is already highlighted rather than a choice he has to make again
  el.screenVehicle.classList.remove("hiddenS");
  el.screenDir.classList.add("hiddenS");
  el.screenDest.classList.add("hiddenS");
  el.screenMission.classList.add("hiddenS");   // (v238, A2) never the mission screen on a relaunch, known key or not
}
// (v280) THE GAME'S LAST PIECES (boot.js): his last choice, the ground and the scenery round it, a few milliseconds at a
// time -- then `window.__lp`, the first frame and the tap that has been waiting. Nothing asks for the game before this
// is over: `window.__lp.state` is how everyone, the harness too, knows it stands.
// (v280) The graphics chip's programs for what stands in the world, made before the first frame, one a piece: the first
// frame made all of its own in one go, and a tap on it waited. Nothing is drawn and nothing is random here. The lights
// are the scene's, so each is the very program the frame will ask for (the engine keeps them by what is in them).
function* warmPieces() {
  if (LOOK.isNew || THREE.REVISION !== "128") return;      // (?look=new and the other engine have their own passes)
  const things = [], lit = [], seen = new Set();
  scene.traverseVisible(o => {
    if (o.isLight) { lit.push(o); return; }
    if (!o.material) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      const key = m.uuid + (o.isInstancedMesh ? (o.instanceColor ? "c" : "i") : "") + (o.receiveShadow ? "r" : "") + (o.isSkinnedMesh ? "s" : "");
      if (m.visible && !seen.has(key)) { seen.add(key); things.push(o); break; }
    }
  });
  let batch = [];
  const part = { isScene: true, fog: scene.fog, environment: scene.environment,
                 traverseVisible(f) { lit.forEach(f); }, traverse(f) { batch.forEach(f); } };
  let made = renderer.info.programs.length;
  for (let i = 0; i < things.length; i++) {
    batch = [things[i]];
    renderer.compile(part, camera);
    if (renderer.info.programs.length !== made || i % TUNE.pickerTap.warm === TUNE.pickerTap.warm - 1) { made = renderer.info.programs.length; yield; }
  }
}

bootBuild(function* () {
  // (each in bootTry: whatever goes wrong in one of them, the game starts -- never a card left spinning)
  yield* bootTry((function* () { lpRestoreChoice(); })());
  yield;
  yield* bootTry(chunksPieces(state.x, state.z));
  updateScenery(state.x, state.z, true);
  for (const c of clouds) respawnCloud(c, state.x, state.z, 0, -1, false);
  terLatticeMemo = null;       // (city.js: from here on the ground is asked, never remembered)
  yield;
  yield* bootTry(bootLandings());
  yield* bootTry(warmPieces());
  grabWakeLock();
  lpExpose();
  last = performance.now();
  requestAnimationFrame(frame);
  // (v270) the game can take a tap now: a vehicle he chose while it loaded (its card spinning) starts here, as if tapped
  // now; from here on the cards are input.js's (index.html THE EARLY TAP)
  if (window.__lpTap) { try { window.__lpTap.flush(); } catch (err) { console.error("early tap", err); } }
});

function lpExpose() {
window.__lp = {
  toyWorld, TW, twRelease, twWashStart, twWashCan, twWelcome, twHorn, updateToyWorld,
  TUNE, state, flags, update, terrainEff, shapedTerrain, apronVehiclesTo, ringsGroupVisible: () => ringsGroup.visible, flattenMask, AIRPORTS, ROUTE_LANDMARKS, wrapPi,
  get safePos(){return safePos;}, get blinkers(){return blinkers;}, get hiddenPieces(){return hiddenPieces;},
  get trainHead(){return trainHead;}, get trainSolids(){return trainSolids;}, resolveSolidWalls,
  TRAIN_X, TRAIN_ZMIN, TRAIN_ZMAX,
  get rings(){return rings;}, restoreShattered, get airports(){return airports;}, get windowInst(){return windowInst;}, get precip(){return precip;}, get gates(){return gates;}, get spots(){return spots;}, get clouds(){return clouds;}, rk, BODIES, RECOVERY, rover, roverDeploy, roverReturn, roverCan, roverActive, astro, eva, EVA, ASTRO, enterStation, leaveStation, leaveStationAll, toggleHatch, stationCanEnter, astroActive, dropStage, rocketCanDrop, rocketApplyStages, rocketPad, rocketLandingZone, rocketArrival, rocketTiltDeg, deploySatellite, rocketCanDeploySat, deployChute, rocketCanChute, get satellites(){return satellites;}, rocketSkipToLanding, rocketCanSkip, rocketSkipTarget, get fallingStages(){return fallingStages;}, wakePuffsAlive(){return wakePuffs.filter(p => p.life > 0).length;}, get wakePuffList(){return wakePuffs;}, get targets(){return targets;}, get smokeSources(){return smokeSources;}, get craters(){return craters;}, keys,
  get solidCount(){let n=0;forEachSolid(b=>{if(b.car===undefined)n++;});return n;},
  get cameraPos(){return camera.position;}, camera, scene, renderer, station, takePhoto,
  sunLight, hemiLight, sunDir, updateSunRig, shadowRadiusWanted, lightMood, currentLightEnv,
  sunDisc, sunHalo, sunLens, cirrus, glowSprite, glowField, updateAtmosphere,
  birdMesh, birds, flocks, highJets, ambFlags, updateAmbient, AMB,
  feel, cameraPunch, cameraHitStop, cameraNod, updateFeel, shakeNow, speedLines, triggerExplosion,
  nozoom, NOZOOM,
  art, ART_LAYER, cities, citiesSettled, terrainMeshY, cityCovers, CITY,
  artReady() { return (art.ready || art.failed) && citiesSettled() && (typeof lookCitySettled !== "function" || lookCitySettled()); },
  MODELS, modelStore, modelState, modelInstance, modelPrototype, modelsPreload,
  highway, HW, hwyNearest, hwySampleAt, hwyBuild, updateHighway, hwyTrafficNear, hwyKnockTraffic, hwyPlaceTraffic,
  hwyInCorridor, hwyCorridorDist, inCorridor, hwyBoreCut, hwyBoreCeiling, hwyBores,
  car, CAR, carActive, carLevelMotorway, updateCar, carCamera, carSpawn, carReassemble, carRoadTarget, buildCarModel,
  streets, ST, stPlan, stTraffic, stTrail, stProject, stPointAt, stRoadsNear, stCarNear, stCarTarget,
  stCityNear, stTouching, stSurfaceAt, stTrailPoint, stReassembleAt, stTintOf, stJunctionPath, stChoices, stArmDir, stDriveVehicle, ST_TYPES,
  stRoadY, stHwyAt, stArmAllowed, carRejoinTarget,
  stArrivalArm, stStraight, stHim, stSignalAspect, get trunkInst() { return trunkInst; }, updateScenery,
  ringsGroup, guideGroup,
  lights, LT, ltBuild, ltUpdate, ltAhead, ltNearest, ltJunctionCount, ltStateOf, ltForce, ltAspect, ltHighwayStop,
  police, PL, updatePolice, policeStart, policeStop, policeState, policeCan, policeHolds,
  carHornCan, carHornPress, carHornRelease, carUpdateHorn, carHornVoices, setCarHorn, carCrash,
  vehKind, vehIsCar, vehBooster, cv, CORVETTE, cvSpeed, cvUpdate, cvReset, cvCamK, cvFov, vehSlot, vehUpdate, vehCamera, vehParked, vehReassemble, vehSolid, vehWallHit, VEHICLE_CONTRACT,
  BUTTONS, btnUpdateAll, btnSlotClashes, btnObstructions, btnControlRects, btnControlRectsFresh,
  spdKey, spdStepsFor, spdIndex, spdMul, spdNudge, spdCycle, spdUsesCycle, spdReset, spdUpdateButtons,
  openPicker, openPickerAnywhere, pickerCanOpen, menuOpen,
  harbor, HB, hbBuild, updateHarbor, hbRoadY, hbHorn, hbBridgeHonked,
  lock, LK, lockBuild, lockUpdate, lockPress, lockCanCycle, lockInside, lockBoatInside,
  lockLevelAt, lockUpdateButton, seaLevelAt,
  boat, BT, boatActive, updateBoat, boatCamera, boatSpawn, boatReassemble, boatWaterAt, boatOnWater,
  boatCannonCan, boatCannonPress, buildBoatModel, boatPlume, yachtPlume,
  yacht, YT, yachtActive, updateYacht, yachtCamera, yachtSpawn, yachtBuild, yachtPlace,
  yachtPadWorld, yachtPadUnder, yachtHorn, yachtGarageCan, yachtGaragePress, yachtLate,
  buildYachtModel, yachtDropAnchor, yachtRaiseAnchor,
  sea, SE, seaBuild, updateSeaEvents, seaCraneHonked, seaChannelNear,
  seaPlane, seaSub, seaFireboat, seaHideAll,

  lsite, LSITE, lsReset, lsForce, lsPuffsLive, lsStackSolid, lsCovers, updateLaunchSite,
  sled, SLED, sledReset, sledForce, sledPuffsLive, sledBricksLive, sledWallWorld, sledSlotError, sledWallSolid, sledCovers, sledToWall, updateRocketSled, sledSetRidden,
  fbarge, FBARGE, fbReset, fbForce, fbSparksLive, fbToFirstBurst, updateFireworksBarge, spCountBusy,
  titan, TITAN, tnForce, tnReset, tnHide, tnStandDown, tnMissileHit, tnArrowPlace, tnGap, tnPlatesGone, tnLampsLit, tnPointsMax, tnOnScreen, tnInside, updateTitan,
  tnAtkShown, tnAtkPath, tnAtkLiveTo, tnAtkLead, tnTailRec, tnEyeMid, tnHisVel, tnLanding, tnAtkStop, tnAtkWhyNot, tnTailGap, tnGround, tnIsWater, RECOVERY, cityCovers,   // (v219) the second line: its attacks
  sr, SR, srActive, srSpawn, srFlameEnds, srGo, srCanGo, srParked, srPlace,
  CITY_DATA, he, HE, heActive, heParked, heSpawn, heHit, heGround, heGridBuild, heLeave,
  cr, CR, crActive, crSpawn, crCanGo, crParked, crAimed, crGroups, crTowers, crBall, crCrane, crHomeError, crLeave, crCovers,
  vl, vlCovers, vlBunkerAt, vlCenterZ, vlCenterSlope, vlFloorY, vlBowlCentre, vlWeight,
  dad, dadActive, dadEnter, dadExit, dadStart, dadTick, dadKeyTap, dadPadPress, dadFlare, dadDropBomb, dadFireMissile, dadBombCan,
  dadRestart, dadMis, DAD_MISSIONS, dadDamLineZ, dadDlStall, dadDlOnTarget, dadDlOutX, dadDlCoastZ, dadDlLandmarkNear, dadApRod, dadApAgl, dadApMoonH, dadAp, dadHuNose, dadHuAgl, dadX1Drop, dadX1Chamber, dadX1ChamberCan, dadX1Mach, dadEnv, dadAirLevel, dadWingDown, dadWingHit, dadWingJet, dadPartner, dadJetsHome, dadFlying, dadLaunchSam, dadCruiseMissiles, dadNosePoint, dadAgl, dadFwd, dadKill, dadAimTarget, dadPlantGoes, dadDamage, get dadSeedNow() { return dadSeedNow; },
  heavy, HV, heavySeparate, heavyWatching, heavyPad, heavyBoosterTilt, heavyReset, rocketRestock, rocketCanSkip,
  mon, MON, monGround, monCanCrush, monActive, monSpawn, monDebrisLive, monSnapCamera, monRestoreAll, solidCol, get buildingInst() { return buildingInst; },
  mtruck, MTRUCK, mtReset, mtForce, mtCarsState, mtPuffsLive, mtLanding, mtCovers, mtAt, mtSquash, updateMonsterTruck,
  demo, DEMO, demoTrigger, demoReset, setBigNum, updateSetpieces, __lpIsHidden: isSolidHidden,
  tcatch, towerCatchInbound, towerCatchReset, towerCatchClear, demoAlarmMuted,
  fire, bucket, FF, bucketPress, bucketCanScoop, bucketCanDrop, fireReset,
  heli, H, heliActive, heliReset, updateHelicopter,
  mars, MB, marsBuild, marsClear, marsIsHome,
  marsDroneActive, marsDroneCan, marsDronePress, marsDroneLand, marsDronePick, marsRocksReset, updateMarsToys, marsLate,
  carrier, CV, carrierLaunchPress, carrierReset, carrierCanLaunch, carrierOnDeck, carrierTryTrap, updateSetpiecesLate,
  ev, EVENT_KINDS, eventsDraw, eventsForce, eventsReset, eventsArm, eventsSpawn, eventsOnDest, eventsWantMissile,
  EVENT_POOLS, evpRegister, evpPool, evpMember, evpAll, evpEventPools, evpDraw, evpDue, evpRearm, evpForce, SPACE_POOL, SEA_POOL,
  get evGroup(){return evGroup;}, get evProps(){return ev.props;}, get evCraters(){return ev.craters;}, evSparksAlive,
  audio: { unlock(){unlockAudio(); return audioCtx ? audioCtx.state : null;}, now(){return audioCtx ? audioCtx.currentTime : 0;}, toneCount(){return Object.keys(tones).length;}, ctxState(){return audioCtx ? audioCtx.state : null;}, rocketNodes(){return !!rocketNodes;}, roarGain(){return rocketNodes ? +rocketNodes.roar.gain.value.toFixed(3) : null;}, engineGain(){const e=engState();return e.up ? +(e.idle+e.high).toFixed(4) : null;}, engine(){return engState();}, engLoaded, engSurge, engDuck, engVoiceKeys, engineLevelNow, bed(){return bedNodes ? {level:+bedNodes.level.toFixed(4), cut:Math.round(bedNodes.cut), thump:+bedNodes.thump.toFixed(2)} : null;}, bedName(){return currentBedName();}, place(x,y,z){return sfxPlace(x,y,z);} },
  bigBoom, catapultSound, fireHiss, updateAmbientAudio,
  get rcPuffs(){return typeof rcPuffs === "undefined" ? null : rcPuffs;}, get rcSparks(){return typeof rcSparks === "undefined" ? null : rcSparks;},
  race, RC, raceOn, rcStartRace, rce, rceDrag, rceWaveEdge, rceWind, rcGap, rcScOpen, raceItemUse, rcItGive, rcItUse, rcItDraw, rcItRows, raceExit, raceReset, raceAgain, raceOpenPicker, racePlaces, raceBtnShows, rcAt, rcAtQ, rcAI, rcPoint, rcLayTrack,
  ldn, LD, ldCovers, ldInCity, ldStreets, ldEmbank, ldNear, ldCarStartAt, ldDeckY, ldTbUpdate, ldTbAsks, ldTbShut, ldGateCap, ldTbCarClear, ldRiverMid, ldBoatStart, ldTallShipMove, boatHome, boatStranded, ldShape, ldRiverAt, ldCoastZ, ldGroundTint, ldStart, ldCanStart, ldUpdate, ldCityW, ldClockPhase, ldGlobeShows, ldGlobeOpen, ldGlobePick, lpRestoreChoice, solidRegions, apDest, AP_HOME,
  forEachSolid, isSolidHidden, roadCrossings, trk, TK, tkAt, tkStep, trackUpdate, trackBoard, trackCanBoard, trackReset, tkRetryFor, tkLiftPad, tkNetY, tkPose, SOLID, SOLID_KINDS, solidQuery, solidTest, solidKind, solidBlocks, get surfSolids(){return surfSolids;}, get staticSolids(){return staticSolids;}, get vehicleModel(){return vehicleModel;}, vehPlayerModels, vehTagPlayer, sh, SH, SH_PHASE, shm, shmChoose, shmCards, shmPadAirport, shmLoadChoice, shHome, shHomeCan, shReset, shSpawn, shActive,
  get traffic(){return traffic;},
  get missilesList(){return missiles;},
  fireMissile,
  get engineNorm() { return engineLevelNow(); },
  api: {
    setThrottle(v) { state.throttleHeld = !!v; },
    setStick(bank, pitch) {
      state.touching = true;
      state.ctrlBank = clamp(bank, -1, 1);
      state.ctrlPitch = clamp(pitch, -1, 1);
    },
    clearStick() { state.touching = false; state.touchIsPoint = false; state.ctrlBank = 0; state.ctrlPitch = 0; },
    // a finger at a point on the screen, in normalised device coords (the helicopter flies there)
    setTouch(nx, ny) { state.touching = true; state.touchIsPoint = true; state.touchNX = nx; state.touchNY = ny; },
    placeOnRunway() { spawnForTakeoff(0, 0); },
    setView(chase) {
      state.viewChase = !!chase;
      el.hud.classList.toggle("chase", state.viewChase);
    },
    spawnAt(originIdx, dirIdx) { spawnForTakeoff(originIdx, dirIdx); },
    setVehicle(key) { applyVehicle(key); },
    skipScreens() {
      el.screenVehicle.classList.add("hiddenS");
      el.screenDir.classList.add("hiddenS");
      el.screenDest.classList.add("hiddenS");
      el.screenMission.classList.add("hiddenS");
    },
    teleportAirborne(distBehind, lateral, alt, headingDeg) {
      state.x = lateral;
      state.z = AIRPORTS[0].cz + Math.round(Math.cos(headingDeg * DEG)) * (TUNE.runwayLength / 2 + distBehind);
      state.y = AIRPORTS[0].elev + alt;
      state.heading = headingDeg * DEG;
      let bd = Infinity;
      state.destIdx = 0;
      for (let i = 0; i < AIRPORTS.length; i++) {
        const d = Math.abs(state.z - AIRPORTS[i].cz);
        if (d < bd) { bd = d; state.destIdx = i; }
      }
      state.originIdx = apDest(state.destIdx);
      // Direction follows the heading: flying -z arrives at a runway's +z end (dirIdx 0).
      state.dirIdx = Math.abs(wrapPi(state.heading)) < Math.PI / 2 ? 0 : 1;
      state.maxAglSinceLiftoff = 1e9;
      placeRings();
      state.pitch = 0;
      state.bank = 0;
      state.speed = state.vp.cruiseSpeed;
      state.airVy = null;
      state.phase = "AIRBORNE";
      state.liftoffTimer = 0;
      state.climbAwayTimer = 0;
      state.celebrated = false;
      state.celebrateTimer = 0;
      state.approachLatch = false;
      state.canRotate = false;
    }
  }
};
}

let last = 0;
let frameFirst = true;      // (v280) the first frame is moved in one turn and drawn in the next: both are long, and a tap may land between
function frame(now) {
  let dt = (now - last) / 1000;
  last = now;
  if (dt > 1 / 30) dt = 1 / 30;
  if (dt <= 0) dt = 1 / 120;
  // Schedule the next frame first so a thrown exception can never end the loop
  // (the game runs under Guided Access -- there is no way to reload it).
  requestAnimationFrame(frame);
  // (v246) the parent's measuring page (`?bench=1`, bench.js) owns the frame while it runs; without the param nothing sets it
  if (window.__benchFrame) { window.__benchFrame(now); return; }
  try {
    update(dt);
    if (frameFirst) { frameFirst = false; return; }
    if (!(window.__lp && window.__lp.noRender)) { if (LOOK.isNew) lookRender(); else renderer.render(scene, camera); }   // (v248) ?look=new: look.js draws
    if (state.photoPending) {
      // grab the frame we just drew (still in the buffer until the next clear)
      state.photoPending = false;
      try { showPhoto(renderer.domElement.toDataURL("image/jpeg", 0.85)); } catch (err) {}
    }
  } catch (err) {
    console.error("frame error", err);
    window.__lp = window.__lp || {};
    window.__lp.frameErrors = (window.__lp.frameErrors || 0) + 1;
    if (!Number.isFinite(state.x) || !Number.isFinite(state.y) || !Number.isFinite(state.z)) spawnAtAirport(state.originIdx);   // (v214) paired
  }
}
// (v246) ART.md step 1: `?bench=1` alone loads the parent's measuring page (bench.js, which loads its own vendored
// post-processing when it needs it), so the game never parses either
if (/[?&]bench=1(&|$)/.test(location.search)) {
  const benchTag = document.createElement("script");
  benchTag.src = "js/bench.js";
  document.body.appendChild(benchTag);
}
