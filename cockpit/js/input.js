"use strict";
// The stick belongs to exactly one pointer. A second finger or a resting palm
// is ignored entirely -- it must neither move the stick nor release it.
let stickPointerId = null;
const stickPointers = new Map();   // every finger on the canvas, oldest first: the next one takes over when the owner lifts
function setTouchPoint(x, y) {
  // where the finger actually is, in normalised device coords. The plane and the
  // rocket ignore this entirely; the helicopter flies to whatever it is over.
  state.touchNX = (x / window.innerWidth) * 2 - 1;
  state.touchNY = -((y / window.innerHeight) * 2 - 1);
  state.touchIsPoint = true;
  if (heliActive() && !menuOpen() && !rsqOwns()) {
    if (heliGesture.active) heliMoveGesture(state.touchNX, state.touchNY);
    else heliBeginGesture(state.touchNX, state.touchNY);
  }
}
function takeStick(id, x, y) {
  keyStickActive = false;
  state.touching = true;
  stickPointerId = id;
  state.startX = x;
  state.startY = y;
  state.ctrlBank = 0;
  state.ctrlPitch = 0;
  if (typeof rsqTouchBegin === "function") rsqTouchBegin(x, y);   // (v275) a rescue's ring under it? then it is the rescue's
  setTouchPoint(x, y);
  try { glEl.setPointerCapture(id); } catch (err) {}
}
glEl.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  unlockAudio();
  // A tap on the car's centre screen is a tap on the screen, not the stick. It
  // is raycast against that one plane and nothing else, so every other touch in
  // the cabin still drives -- this cannot quietly eat a finger anywhere else.
  if (typeof carScreenTap === "function" && carScreenTap(e.clientX, e.clientY)) return;
  stickPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  // A finger always wins: it takes the stick even if an arrow key is held.
  if (stickPointerId === null) takeStick(e.pointerId, e.clientX, e.clientY);
});
glEl.addEventListener("pointermove", (e) => {
  const p = stickPointers.get(e.pointerId);
  if (p) { p.x = e.clientX; p.y = e.clientY; }
  if (!state.touching || e.pointerId !== stickPointerId) return;
  const span = Math.min(window.innerWidth, window.innerHeight);
  state.ctrlBank = clamp((e.clientX - state.startX) / (span * TUNE.dragRangeX), -1, 1);
  state.ctrlPitch = clamp(-(e.clientY - state.startY) / (span * TUNE.dragRangeY), -1, 1);
  setTouchPoint(e.clientX, e.clientY);
});
const releaseDrag = (e) => {
  if (e && e.pointerId !== undefined) stickPointers.delete(e.pointerId);
  if (e && e.pointerId !== undefined && stickPointerId !== null && e.pointerId !== stickPointerId) return;
  if (heliActive()) heliEndGesture();
  state.touching = false;
  state.touchIsPoint = false;
  stickPointerId = null;
  // No finger on the glass means the stick is CENTRED, not merely "not touching".
  // Most vehicles ask `state.touching` before reading the stick, so a deflection
  // left behind here was invisible -- but the rover (rover.js) and the spacewalking
  // astronaut (station.js) read `ctrlBank` straight, with no guard. A `pointercancel`
  // mid-drag -- which is what iOS sends when a finger slides off the edge of the
  // screen, or a notification banner steals the touch -- left the stick pegged at
  // its last value and those two turned on the spot for ever, with nothing on the
  // screen to say why. The keyboard re-asserts itself the next frame (applyKeyboard),
  // and the hand-over below re-takes the stick from where the resting finger is.
  state.ctrlBank = 0;
  state.ctrlPitch = 0;
  if (e && e.pointerId !== undefined && stickPointers.size) {   // a resting second finger becomes the stick, from where it is
    const [id, p] = stickPointers.entries().next().value;
    takeStick(id, p.x, p.y);
  }
  if (!e || e.pointerId === undefined) stickPointers.clear();
};
glEl.addEventListener("pointerup", releaseDrag);
glEl.addEventListener("pointercancel", releaseDrag);
glEl.addEventListener("lostpointercapture", releaseDrag);
// Anything that can end a touch without telling us (Guided Access overlay,
// notification banner, app switch) releases every held control.
const releaseAllInputs = () => {
  releaseDrag();
  releaseThrottle();
  if (typeof boatCannonPress === "function") { boatCannonPress(false); el.cannonBtn.classList.remove("pressed"); }
  releaseHeliAltitude();
  if (heliActive()) heliHover();
  // A keyup can be lost to another window (Cmd-Tab, Guided Access overlay):
  // forget every held key so nothing stays "pressed" forever.
  keys.clear();
  keyStickActive = false;
  state.ctrlBank = 0;
  state.ctrlPitch = 0;
  if (heliActive()) heliEndGesture();
  state.touching = false;
  state.touchIsPoint = false;
  stickPointerId = null;
};
window.addEventListener("blur", releaseAllInputs);
window.addEventListener("pagehide", releaseAllInputs);

// The throttle belongs to one pointer too: a palm tapping the same button
// while the thumb holds it must not release it.
let throttlePointerId = null;
function menuOpen() {
  return !el.screenVehicle.classList.contains("hiddenS") || !el.screenDir.classList.contains("hiddenS") || !el.screenDest.classList.contains("hiddenS") ||
    !el.screenMission.classList.contains("hiddenS") ||                       // v238: the shuttle's missions
    !!(el.screenRace && !el.screenRace.classList.contains("hiddenS")) ||   // v164: the track picker
    !!(el.screenGlobe && !el.screenGlobe.classList.contains("hiddenS"));   // v197: where to start
}
el.throttleBtn.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  e.stopPropagation();
  unlockAudio();   // every tap on the throttle is a chance to (re)start the audio, menu or not
  if (menuOpen() || throttlePointerId !== null) return;
  throttlePointerId = e.pointerId;
  try { el.throttleBtn.setPointerCapture(e.pointerId); } catch (err) {}
  el.throttleBtn.classList.add("pressed");
  state.throttleHeld = true;
});
const releaseThrottle = (e) => {
  if (e && e.pointerId !== undefined && throttlePointerId !== null && e.pointerId !== throttlePointerId) return;
  throttlePointerId = null;
  el.throttleBtn.classList.remove("pressed");
  state.throttleHeld = false;
};
el.throttleBtn.addEventListener("pointerup", releaseThrottle);
el.throttleBtn.addEventListener("pointercancel", releaseThrottle);

// Sequential one-finger controls: the world destination stays latched while
// an altitude button owns the pointer. Palm releases cannot end the owner.
let heliAltitudePointer = null;
function releaseHeliAltitude(e) {
  if (e && heliAltitudePointer !== e.pointerId) return;
  heliAltitudePointer = null;
  if (heli.vertical) { heli.altitude = state.y; heli.vy = 0; }
  heli.vertical = 0;
  el.heliUpBtn.classList.remove("pressed"); el.heliDownBtn.classList.remove("pressed");
}
for (const [id, direction] of [["heliUpBtn", 1], ["heliDownBtn", -1]]) {
  const btn = el[id];
  btn.addEventListener("pointerdown", e => {
    e.preventDefault(); e.stopPropagation();
    if (!heliActive() || menuOpen() || state.exploding || heliAltitudePointer !== null) return;
    unlockAudio(); releaseDrag();
    heliAltitudePointer = e.pointerId; heli.vertical = direction;
    try { btn.setPointerCapture(e.pointerId); } catch (_) {}
    btn.classList.add("pressed");
  });
  for (const event of ["pointerup", "pointercancel", "lostpointercapture"]) btn.addEventListener(event, releaseHeliAltitude);
}


function skipToLanding() {
  const ap = AIRPORTS[state.destIdx];
  const sgn = state.dirIdx === 0 ? 1 : -1;
  const thOff = sgn * (TUNE.runwayLength / 2);
  state.heading = state.dirIdx === 0 ? 0 : Math.PI;
  state.x = 0;
  state.z = ap.cz + thOff + sgn * TUNE.skipOutDistance;
  state.y = ap.elev + 3 + TUNE.skipOutDistance * TUNE.glideSlope + TUNE.glideBand;
  state.pitch = -2.5;
  state.bank = 0;
  state.assistBias = 0;
  state.speed = TUNE.approachSpeed + 10;
  state.airVy = null;
  state.exploding = false;
  state.explodeTimer = 0;
  state.canRotate = false;
  state.climbAwayTimer = 0;
  state.celebrated = false;
  state.celebrateTimer = 0;
  state.approachLatch = false;
  state.throttleHeld = false;
  state.touching = false;
  stickPointerId = null;
  state.ctrlBank = 0;
  state.ctrlPitch = 0;
  state.liftoffTimer = 0;
  if (state.vp.hasGear && !state.gearDown) {
    state.gearDown = true;
    gearSound(true);
    flags.gear++;
  }
  // The one place a step is overridden. This is the approach setup -- it has
  // already put him on the glide slope at approachSpeed -- and arriving on the
  // top step made a landing a fast flat arrival instead of a coast-in. Every
  // other path leaves his step exactly where he left it (js/speed.js).
  spdSetApproach();
  state.phase = "AIRBORNE";
  state.maxAglSinceLiftoff = 1e9;
  placeRings();
  if (heliActive()) heliReset();
  LEAVE.rescue();   // (v275) the house is a way out of a rescue
  unlockAudio();
}

el.skipBtn.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  e.stopPropagation();
  unlockAudio();
  if (state.exploding) return;
  if (state.vp.rocket) { if (astroActive()) leaveStationAll(); else rocketSkipToLanding(); return; }
  if (state.vp.shuttle) { if (shHomeCan()) shHome(); return; }   // (v235) the house, in orbit
  restoreShattered();
  skipToLanding();
});

// Toggle buttons ignore a toddler double-tap (two taps within 300 ms would
// otherwise toggle twice and look like nothing happened).
let frameCount = 0;
function debounced(fn, frames) {
  let lastF = -Infinity;
  return () => {
    if (frameCount - lastF < frames) return;
    lastF = frameCount;
    fn();
  };
}

function toggleGear() {
  // Wheels stay down while they're carrying the plane: no retracting on the
  // ground (TAXI / ROLL / LANDED). Extending is always allowed.
  const onGround = state.phase === "TAXI" || state.phase === "ROLL" || state.phase === "LANDED";
  if (onGround && state.gearDown) return;
  state.gearDown = !state.gearDown;
  gearSound(state.gearDown);
  flags.gear++;
}
const toggleGearDebounced = debounced(toggleGear, 18);

const toggleView = debounced(() => {
  state.viewChase = !state.viewChase;
  el.hud.classList.toggle("chase", state.viewChase);
}, 18);

// iOS drops :active after preventDefault, so tap feedback is explicit.
function pressFlash(btn) {
  btn.classList.add("pressed");
  setTimeout(() => btn.classList.remove("pressed"), 140);
}

el.viewBtn.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  e.stopPropagation();
  unlockAudio();
  pressFlash(el.viewBtn);
  toggleView();
});

el.fastBtn.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  e.stopPropagation();
  unlockAudio();
  pressFlash(el.fastBtn);
  spdNudge(1);
});

// The helicopter's single stepper: one tap goes up a step and wraps at the top.
el.speedBtn.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  e.stopPropagation();
  unlockAudio();
  pressFlash(el.speedBtn);
  spdCycle();
});

el.slowBtn.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  e.stopPropagation();
  unlockAudio();
  pressFlash(el.slowBtn);
  spdNudge(-1);
});

// The horn: press and hold. Capture the pointer so a finger that slides off the
// icon still holds the note, and release on up / cancel / lost-capture so it can
// never stick on -- a horn that will not stop is the one way this could go wrong.
el.hornBtn.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  e.stopPropagation();
  try { el.hornBtn.setPointerCapture(e.pointerId); } catch (err) {}
  unlockAudio();
  carHornPress();
});
for (const ev of ["pointerup", "pointercancel", "pointerleave", "lostpointercapture"]) {
  el.hornBtn.addEventListener(ev, (e) => { e.preventDefault(); carHornRelease(); });
}

el.missileBtn.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  e.stopPropagation();
  try { el.missileBtn.setPointerCapture(e.pointerId); } catch (err) {}
  el.missileBtn.classList.add("pressed");
  unlockAudio();
  fireMissile();
  setTimeout(() => el.missileBtn.classList.remove("pressed"), 120);
});

el.gearBtn.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  e.stopPropagation();
  try { el.gearBtn.setPointerCapture(e.pointerId); } catch (err) {}
  unlockAudio();
  pressFlash(el.gearBtn);
  toggleGearDebounced();
});

document.querySelectorAll(".vehCard").forEach(card => {
  // Shelved vehicles are hidden from TUNE alone (`hidden: true`), not from markup.
  const def = TUNE.vehicles[card.dataset.v];
  card.classList.toggle("hiddenS", !!(def && def.hidden));
  let downAt = null;
  // The picker is the FIRST thing he touches in a session, so it is the first
  // chance to start the audio -- and on iOS the earliest gesture is the one most
  // likely to be honoured. Every other control in this file unlocks; this one did
  // not, and the sound waited for the direction screen one tap later.
  card.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); unlockAudio(); downAt = { x: e.clientX, y: e.clientY }; });
  card.addEventListener("pointercancel", () => { downAt = null; });
  card.addEventListener("pointerup", (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!downAt || Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > TUNE.pickerTap.slopPx) { downAt = null; return; }   // that was a scroll
    downAt = null;
    // (v270) before main.js has finished, the tap is the early-tap script's: his choice waits, spinning, and starts the
    // moment the game can take it (index.html THE EARLY TAP) -- never applied here half-built, to be undone by the restore
    if (window.__lpTap && !window.__lpTap.ready) return;
    pickerChoose(card.dataset.v);
  });
});
// (v270) what a vehicle card does -- the tap's whole effect, from the card's own pointerup or, for a tap made while the
// game was still loading, from main.js the moment it is ready (index.html THE EARLY TAP: __lpTap.flush)
function pickerChoose(key) {
  const card = document.querySelector('.vehCard[data-v="' + key + '"]');
  if (!card || card.classList.contains("hiddenS")) return;
  applyVehicle(card.dataset.v);
  try { localStorage.setItem("lp.vehicle", card.dataset.v); } catch (err) {}
  document.querySelectorAll(".vehCard").forEach(c2 => c2.classList.toggle("sel", c2 === card));
  el.screenVehicle.classList.add("hiddenS");
  // (v238) the space shuttle has no places: its missions instead -- behind them he is the shuttle applyVehicle'd,
  // not yet spawned, as behind the place screen
  if (state.vp.shuttle) missionScreenOpen();
  else {
    // (v253) the place screen shows exactly his vehicle's places (vehicles.js VEHICLE_PLACES); with one, there is no
    // screen: he starts there as if he had tapped its card. (v215's London branch -- a vehicle picked in London
    // started there with no screen, the screen's two cards being America's -- is gone: London is a card now.)
    const places = vehPlaces(card.dataset.v);
    // (a skip is no choice: it leaves the place memory as his last card left it -- vehicles.js placeStored)
    if (places.length <= 1) placeChoose(places[0] || "ny", true);
    else placeScreenOpen(places);
  }
  // (v255) the vehicle's name, said over whatever the tap did (voice.js voCard: never before it, never waited for); a
  // one-place vehicle has started already and says only its own name
  if (typeof voCard === "function") voCard("veh", card.dataset.v);
}
if (window.__lpTap) window.__lpTap.choose = pickerChoose;
// ---------------------------------------------------------------------------
// (v253) THE PLACE SCREEN -- the second screen, after his vehicle (it was the direction screen, New York or
// California, for every vehicle alike).
//
// WORKING RULES. One picture card per place his vehicle can really start, from vehicles.js VEHICLE_PLACES and nothing
// else: New York's skyline, the Golden Gate, Big Ben. The cards are index.html's #screenDir .dirCard, one per place
// (data-place); the ones not his are hidden, so the screen never shows a card that does nothing or leads where he
// cannot be (and a hidden card's tap is refused all the same). The card of his stored place is lit (placeStored; with
// none stored, the place he started at), so
// carrying on is a tap on the lit one. `data-n` is how many are up (index.html: three fit one row both ways up).
// A card does what the old direction card did: STORE (placeStore: lp.dir / lp.start), SPAWN, the screen down, and a
// rocket on to its destination screen. Like the direction screen, nothing on it but its cards.
function placeScreenOpen(places) {
  // (his stored place; with none stored, the place he started at, if it is one of this vehicle's)
  const here = placeOfAirport(state.originIdx), lit = placeStored(state.vehicleKey) || (places.includes(here) ? here : null);
  for (const c of el.screenDir.querySelectorAll(".dirCard")) {
    c.classList.toggle("hiddenS", !places.includes(c.dataset.place));
    c.classList.toggle("sel", c.dataset.place === lit);
  }
  el.screenDir.dataset.n = String(places.length);
  el.screenDir.classList.remove("hiddenS");
}
function placeChoose(p, skip) {
  if (skip) placeSpawn(p); else placeStart(p);
  el.screenDir.classList.add("hiddenS");
  if (state.vp.rocket) el.screenDest.classList.remove("hiddenS");   // the rocket picks where it is going
  unlockAudio();
}
document.querySelectorAll(".dirCard").forEach(card => {
  card.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (card.classList.contains("hiddenS") || !vehPlaces().includes(card.dataset.place)) return;   // never his: no start
    placeChoose(card.dataset.place);
    if (typeof voCard === "function") voCard("place", card.dataset.place);   // (v255) the place's name, over the start
  });
});
// ---------------------------------------------------------------------------
// (v238) THE SHUTTLE'S MISSION SCREEN -- the parent's brief, 2026-12-07 (QUEUE.md "THE MISSION PICKER").
//
// WORKING RULES. Where every other vehicle shows the direction screen, the shuttle shows one picture card per registered
// mission (shuttlemission.js shmCards: built from the registry, a new mission adds its card by adding its row) -- and,
// like the direction screen, nothing else: no way back (the parent's call, not this file's), so it is left the way the
// direction screen is, by a card; the menu button then brings the vehicles. A card does, in order: STORE and CHOOSE
// (shmChoose: lp.mission, then shm.chosen -- a storage that refuses the write still chooses), then SPAWN -- from the
// airport nearest the launch pad, paired as spawnAtAirport pairs it (computed, never a literal, never what is lying in
// state) -- clearing lp.start as the direction card does. The cards are bound once, on the screen (they are rebuilt
// each time it opens). THE TAP RULE: a card acts only on a press that comes `freshFrames` frames after the screen came
// up, counted in frames: the second tap of a double tap on the shuttle's card never picks the mission under his finger.
// And it SHOWS: for those frames the screen carries `notReady` (index.html: the cards dimmed, not pressing in), set and
// cleared by the frame count (missionScreenTick, from update()), so a tap that does nothing looks like it does nothing.
// Nothing is ever locked: every card is there every time.
// (v247) Its tap is also Mission Control's cue: the mission's name is said as the screen closes (voice.js voName), and the
// names are decoded as the screen opens (voLoadNames). (v255) The name cuts the shuttle card's own line ("Space
// shuttle!"), the newest tap winning, as every picker card's line does (voice.js voCard).
let missionScreenAt = -Infinity, missionReadyShown = true;
function missionScreenReady() { return frameCount - missionScreenAt >= TUNE.shuttle.mission.picker.freshFrames; }
function missionScreenOpen() {
  shmCards();   // (his choice lit)
  if (typeof voLoadNames === "function") voLoadNames();   // (v247) the names decoded now, so his tap never misses one
  missionScreenAt = frameCount;
  missionReadyShown = false;
  el.screenMission.classList.add("notReady");
  el.screenMission.classList.remove("hiddenS");
}
// every frame (flight.js update, after the frame count moves): the cards come up full the frame a press would act
function missionScreenTick() {
  if (missionReadyShown || !missionScreenReady()) return;
  missionReadyShown = true;
  el.screenMission.classList.remove("notReady");
}
el.screenMission.addEventListener("pointerdown", (e) => {
  const card = e.target && e.target.closest ? e.target.closest(".missionCard") : null;
  if (!card) return;
  e.preventDefault();
  e.stopPropagation();
  unlockAudio();
  if (!missionScreenReady()) return;   // the tap that opened it, again (the cards still dimmed)
  if (!shmChoose(card.dataset.m)) return;
  try { localStorage.removeItem("lp.start"); } catch (err) {}
  spawnAtAirport(shmPadAirport());
  el.screenMission.classList.add("hiddenS");
  // (v247) Mission Control says the mission's name at the tap that closed the screen (voice.js; the launch never waits)
  if (typeof voName === "function") voName(card.dataset.m);
});
document.querySelectorAll(".destCard").forEach(card => {
  card.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    e.stopPropagation();
    state.dest = card.dataset.dest;
    try { localStorage.setItem("lp.dest", state.dest); } catch (err) {}
    document.querySelectorAll(".destCard").forEach(c2 => c2.classList.toggle("sel", c2 === card));
    eventsOnDest();   // the draw was made before he chose: redraw against where he is going
    el.screenDest.classList.add("hiddenS");
    unlockAudio();
    if (typeof voCard === "function") voCard("dest", card.dataset.dest);   // (v255) where he is going, said over it
  });
});

// Stage button (rocket only): drops the next stage when high enough. The same
// slot holds the satellite button (capsule, in space) and the parachute button
// (capsule, low in the air) -- never two at once.
el.stageBtn.addEventListener("pointerdown", (e) => {
  e.preventDefault(); e.stopPropagation(); unlockAudio(); pressFlash(el.stageBtn);
  dropStage();
});
el.satBtn.addEventListener("pointerdown", (e) => {
  e.preventDefault(); e.stopPropagation(); unlockAudio(); pressFlash(el.satBtn);
  deploySatellite();
});
el.chuteBtn.addEventListener("pointerdown", (e) => {
  e.preventDefault(); e.stopPropagation(); unlockAudio(); pressFlash(el.chuteBtn);
  deployChute();
});
el.roverBtn.addEventListener("pointerdown", (e) => {
  e.preventDefault(); e.stopPropagation(); unlockAudio(); pressFlash(el.roverBtn);
  toggleRover();
});
el.catBtn.addEventListener("pointerdown", (e) => {
  e.preventDefault(); e.stopPropagation(); unlockAudio(); pressFlash(el.catBtn);
  carrierLaunchPress();
});
el.droneBtn.addEventListener("pointerdown", (e) => {
  e.preventDefault(); e.stopPropagation(); unlockAudio(); pressFlash(el.droneBtn);
  marsDronePress();
});
el.bucketBtn.addEventListener("pointerdown", (e) => {
  e.preventDefault(); e.stopPropagation(); unlockAudio(); pressFlash(el.bucketBtn);
  bucketPress();
});
// The water cannon is HELD, not tapped -- the only held button in the game
// besides the throttle, and for the same reason: the thing it does is
// continuous. Releasing anywhere stops it, including a pointer lost to a
// Guided Access overlay.
el.garageBtn.addEventListener("pointerdown", (e) => {
  e.preventDefault(); e.stopPropagation(); unlockAudio(); pressFlash(el.garageBtn);
  yachtGaragePress();
});
el.cannonBtn.addEventListener("pointerdown", (e) => {
  e.preventDefault(); e.stopPropagation(); unlockAudio();
  try { el.cannonBtn.setPointerCapture(e.pointerId); } catch (err) {}
  el.cannonBtn.classList.add("pressed");
  boatCannonPress(true);
});
const releaseCannon = (e) => {
  if (e) e.preventDefault();
  el.cannonBtn.classList.remove("pressed");
  if (typeof boatCannonPress === "function") boatCannonPress(false);
};
el.cannonBtn.addEventListener("pointerup", releaseCannon);
el.cannonBtn.addEventListener("pointercancel", releaseCannon);
el.cannonBtn.addEventListener("lostpointercapture", releaseCannon);
el.hatchBtn.addEventListener("pointerdown", (e) => {
  e.preventDefault(); e.stopPropagation(); unlockAudio(); pressFlash(el.hatchBtn);
  toggleHatch();
});

// Camera: the next rendered frame is grabbed (before the buffer clears), shown
// in a polaroid frame for a few seconds with a flash and a shutter click.
let photoTimer = null;
function takePhoto() {
  if (state.photoPending) return;
  state.photoPending = true;
  el.photo.classList.toggle("patch", !!state.vp.rocket);   // rocket shots get the mission-patch frame
  unlockAudio();
  shutter();
  el.flash.classList.add("on");
  setTimeout(() => el.flash.classList.remove("on"), 90);
  flags.photos = (flags.photos || 0) + 1;
}
function showPhoto(dataUrl) {
  el.photoImg.src = dataUrl;
  el.photo.classList.add("on");
  clearTimeout(photoTimer);
  photoTimer = setTimeout(() => { el.photo.classList.remove("on"); el.photoImg.removeAttribute("src"); }, 3200);
}
el.camBtn.addEventListener("pointerdown", (e) => {
  e.preventDefault(); e.stopPropagation(); unlockAudio(); pressFlash(el.camBtn);
  if (typeof roverHorn === "function") roverHorn();   // driving: the camera button honks too
  if (typeof twHorn === "function") twHorn();
  takePhoto();
});

// "Parked somewhere it is safe to leave" is now the VEHICLE's question, answered
// by its own entry in the contract, rather than this function guessing from a
// phase five vehicles only ever set as a way of saying "not flying". That guess
// is how the car wash came to offer itself to a boat sitting in the harbour
// lock: a stationary boat satisfies `phase === "TAXI" && speed === 0` exactly.
function pickerCanOpen() {
  return vehParked() && !state.exploding &&
    !(typeof twWashBusy === "function" && twWashBusy());
}
function openPicker() {
  if (!pickerCanOpen()) return;
  rsqReset();                      // (v278) a rescue his parked truck was in: over, as the grid's button ends it
  if (swReloadWanted) { location.reload(); return; }   // (v212) new code waiting: the page comes back on the vehicles
  releaseThrottle();
  keys.clear();
  el.screenDir.classList.add("hiddenS");
  el.screenDest.classList.add("hiddenS");
  el.screenMission.classList.add("hiddenS");
  el.screenVehicle.classList.remove("hiddenS");
}
el.vehBtn.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  e.stopPropagation();
  openPicker();
});

// ---------------------------------------------------------------------------
// THE MENU BUTTON -- the way back to the picker from ANYWHERE.
//
// WORKING RULES. `openPicker` above is the old, careful one: it refuses unless
// he is parked and still, because the picker button shares the top-left slot
// with the go button and would otherwise eat the tap that means "take me home".
// This one has its OWN slot -- a small icon in the dash corner, the mirror of
// eject -- so that reason does not apply to it, and it works everywhere:
// mid-flight, out at the station, on the Moon, halfway to Mars.
//
// It is allowed to be that blunt because NOTHING IS EVER TAKEN AWAY. Every
// route out of the picker ends in spawnForTakeoff, so whatever he was doing is
// replaced by a clean start rather than lost -- and a relaunch restores the
// vehicle, the direction and the destination he had. Being able to get out of
// somewhere is the one thing a four-year-old needs that no amount of flying
// teaches him.
//
// It unwinds the mode FIRST rather than trusting applyVehicle to do it: that
// function only resets the rover and the astronaut when the vehicle he picks
// next is NOT a rocket, so picking the rocket again while on a spacewalk would
// have carried the spacewalk into the launch.
// (v212) new code arrived while he was playing: picked up the next time the picker opens
let swReloadWanted = false;
function openPickerAnywhere() {
  if (eject.active) return;        // the rescue is already taking him somewhere safe
  if (menuOpen()) return;
  if (swReloadWanted) { location.reload(); return; }   // (v212) the page comes back on the vehicles
  // (v221) the LEAVE table (state.js): the finger and the keys let go, a bang's pieces put back, the rover,
  // the astronaut, the recovery, the helicopter, the cannon, the horn, a race, a police chase (v223)
  leaveRun("picker", "unwind");
  // ALWAYS on the vehicles -- never on the rocket's destination screen, which
  // has the way back to the vehicles underneath it.
  el.screenDir.classList.add("hiddenS");
  el.screenDest.classList.add("hiddenS");
  el.screenMission.classList.add("hiddenS");
  if (el.screenGlobe) el.screenGlobe.classList.add("hiddenS");
  el.screenVehicle.classList.remove("hiddenS");
  unlockAudio();
}
el.lockBtn.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  e.stopPropagation();
  unlockAudio();
  pressFlash(el.lockBtn);
  lockPress();
});

el.menuBtn.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  e.stopPropagation();
  openPickerAnywhere();
});

window.addEventListener("gesturestart", (e) => e.preventDefault());

// ---- keyboard (desktop): arrows = stick (up = nose up, same as drag-up),
// Space = throttle, G gear, V view, F/Enter missile, +/- speed step, L skip.
const keys = new Set();
const KEY_STICK = { ArrowLeft: 1, ArrowRight: 1, ArrowUp: 1, ArrowDown: 1, KeyA: 1, KeyD: 1, KeyW: 1, KeyS: 1 };
let keyStickActive = false;
window.addEventListener("keydown", (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const c = e.code;
  const handled = KEY_STICK[c] || c === "Space" || c === "ShiftLeft" || c === "ShiftRight" ||
    c === "KeyG" || c === "KeyV" || c === "KeyF" || c === "Enter" || c === "Equal" || c === "NumpadAdd" ||
    c === "Minus" || c === "NumpadSubtract" || c === "KeyL" || c === "BracketRight" || c === "BracketLeft" || c === "KeyP" || c === "KeyB" || c === "Escape";
  if (!handled) return;
  e.preventDefault();
  if (e.repeat || menuOpen()) return;
  keys.add(c);
  unlockAudio();
  if (c === "Space" || c === "ShiftLeft" || c === "ShiftRight") { el.throttleBtn.classList.add("pressed"); state.throttleHeld = true; }
  else if (c === "KeyG") { if (state.vp.hasGear) toggleGearDebounced(); }
  else if (c === "KeyV") toggleView();
  else if (c === "KeyB" || c === "Escape") openPicker();
  else if (c === "KeyF" || c === "Enter") {
    if (!el.magnetBtn.classList.contains("hidden")) twRelease();
    else if (!el.droneBtn.classList.contains("hidden")) marsDronePress();
    else if (state.vp.rocket) {
      // ... and during a meteor shower, with nothing else in the slot, F shoots
      if (!dropStage() && !deploySatellite() && !deployChute() && !toggleRover() && !toggleHatch() &&
          !el.missileBtn.classList.contains("hidden")) fireMissile();
    }
    else if (!el.catBtn.classList.contains("hidden")) carrierLaunchPress();   // parked on the deck: the catapult
    else if (!el.garageBtn.classList.contains("hidden")) yachtGaragePress();
    else if (!el.cannonBtn.classList.contains("hidden")) { boatCannonPress(true); setTimeout(() => boatCannonPress(false), 2200); }
    else if (!el.bucketBtn.classList.contains("hidden")) bucketPress();   // the helicopter's bucket comes first
    else if (!el.missileBtn.classList.contains("hidden")) fireMissile();
  }
  else if (c === "Equal" || c === "NumpadAdd" || c === "BracketRight") spdNudge(1);
  else if (c === "Minus" || c === "NumpadSubtract" || c === "BracketLeft") spdNudge(-1);
  else if (c === "KeyP") takePhoto();
  else if (c === "KeyL") { if (!el.skipBtn.classList.contains("hidden") && !state.exploding) { if (state.vp.rocket) { if (astroActive()) leaveStationAll(); else rocketSkipToLanding(); } else if (state.vp.shuttle) { if (shHomeCan()) shHome(); } else { restoreShattered(); skipToLanding(); } } }
});
window.addEventListener("keyup", (e) => {
  keys.delete(e.code);
  if (e.code === "Space" || e.code === "ShiftLeft" || e.code === "ShiftRight") {
    if (!keys.has("Space") && !keys.has("ShiftLeft") && !keys.has("ShiftRight")) { if (throttlePointerId === null) releaseThrottle(); }
  }
});
function applyKeyboard(dt) {
  if (stickPointerId !== null) { keyStickActive = false; return; } // a finger owns the stick
  const bank = (keys.has("ArrowRight") || keys.has("KeyD") ? 1 : 0) - (keys.has("ArrowLeft") || keys.has("KeyA") ? 1 : 0);
  const pitch = (keys.has("ArrowUp") || keys.has("KeyW") ? 1 : 0) - (keys.has("ArrowDown") || keys.has("KeyS") ? 1 : 0);
  if (bank || pitch) {
    keyStickActive = true;
    state.touching = true;
    const k = Math.min(1, TUNE.keyStickRamp * dt);
    state.ctrlBank += (bank - state.ctrlBank) * k;
    state.ctrlPitch += (pitch - state.ctrlPitch) * k;
  } else if (keyStickActive) {
    keyStickActive = false;
    state.touching = false;
    state.ctrlBank = 0;
    state.ctrlPitch = 0;
  }
}

function resize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, typeof LOOK !== "undefined" && LOOK.isNew ? TUNE.dusk.pixelRatio : TUNE.maxPixelRatio));
  resizeFx();
}

window.addEventListener("resize", resize);
resize();

let wakeLock = null;
async function grabWakeLock() {
  try { wakeLock = await navigator.wakeLock.request("screen"); } catch (err) {}
}
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") {
    grabWakeLock();
    if (audioCtx && audioCtx.state !== "running") audioCtx.resume().then(startEngine).catch(() => {});
  } else {
    releaseAllInputs();
  }
});

// iOS Safari drops WebGL contexts under memory pressure and rarely restores
// them. If no restore arrives, reload -- a blank frozen canvas is the one
// state a child under Guided Access cannot escape.
renderer.domElement.addEventListener("webglcontextlost", (e) => {
  e.preventDefault();
  const t = setTimeout(() => location.reload(), 3000);
  renderer.domElement.addEventListener("webglcontextrestored", () => clearTimeout(t), { once: true });
});

if ("serviceWorker" in navigator && location.protocol === "https:") {
  // (v280: `load` is held by boot.js until the game is whole, so the worker's own fetching never competes with the
  // build; were it already past, it is asked for now, never missed)
  const swRegister = () => { navigator.serviceWorker.register("sw.js").catch(() => {}); };
  if (document.readyState === "complete") swRegister(); else window.addEventListener("load", swRegister);
  // A freshly-activated worker means new code is cached; pick it up on this
  // launch instead of the next one -- but only ON THE PICKER, where there is nothing
  // of his to lose (a relaunch puts back his vehicle, direction and destination).
  // (v212) It used to reload whenever `phase === "TAXI"` and he was still -- which every
  // surface vehicle writes each frame: a car at a red, an idle boat, the race grid and
  // the podium all reloaded under him. Off the picker it waits for the next time it opens.
  let hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    // (v270) never reloaded at once, not even on the picker: the first launch after a release installs the new worker
    // while he is looking at the vehicles, and reloading then threw away the tap he had just made (the place screen is a
    // menu too) and put the picker back up to load again -- "he taps and nothing happens". The new code waits for the
    // next time the picker is opened by its button (the reload there is his own tap's answer) or the next launch.
    if (hadController) swReloadWanted = true;
    hadController = true;
  });
}
