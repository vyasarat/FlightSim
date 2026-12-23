"use strict";
// ---------------------------------------------------------------------------
// WORKING RULES -- THE VEHICLE CONTRACT.
//
// One place that says, for whatever he is driving right now: how it updates,
// where its cameras sit, whether it is parked, and where it comes back from a
// bang. Before this, each of those lived in an `if (vp.boat) ... else if
// (vp.car) ...` chain, and there were four of them in three files, in three
// different orders. Adding a vehicle meant finding all of them; forgetting one
// is how the rover ended up with a throttle button it never asked for.
//
// A MODE IS A VEHICLE HERE. The rocket is also the rover, the astronaut and the
// Mars drone, and those are not cards in the picker -- they are states it gets
// into. `vehKind()` resolves the mode, not just the card, because every one of
// those questions has a different answer in each of them.
//
// THE ORDER IS LOAD-BEARING. A yacht is a boat -- `vp.bigBoat` implies
// `vp.boat` -- so it has to be asked about first. That was a comment in one
// chain and an accident in the other two; here it is one resolver and cannot
// disagree with itself.
//
// THIS FILE CHANGES NO BEHAVIOUR. Every entry calls exactly the function the
// old chain called, in the same order, under the same condition. The vehicle
// baseline in scripts/vehicle_baseline.json is the proof: sixty recorded
// numbers across ten vehicles, and not one of them may move.
//
// IT IS A LOOKUP, NOT A FRAMEWORK. No inheritance, no registration, no
// lifecycle. A table of small functions, resolved once a frame.
// ---------------------------------------------------------------------------

// Which kind is he in, counting modes. Resolved in the one order that is safe:
// the rocket's modes before the rocket, the yacht before the boat.
function vehKind() {
  const vp = state.vp;
  if (!vp) return "plane";
  if (vp.dadJet) return "dad";           // v147: the parent's jet in dad mode (dadmode.js), its own everything
  if (typeof raceOn === "function" && raceOn()) return "race";   // v164: a race (race.js) drives him, whatever car he is in
  if (vp.rocket) {
    if (typeof marsDroneActive === "function" && marsDroneActive()) return "drone";
    if (typeof roverActive === "function" && roverActive()) return "rover";
    if (typeof astroActive === "function" && astroActive()) return "astro";
    return "rocket";
  }
  if (vp.shuttle) return "shuttle";      // v235: the space shuttle (shuttle.js): not a rocket, its own everything
  if (vp.bigBoat) return "yacht";       // a yacht is a boat: ask first
  if (vp.boat) return "boat";
  if (vp.monster) return "monster";      // v141: its own rules, not the car's
  if (vp.sledRide) return "sled";        // v144: the set-piece's rail, ridden (sledride.js)
  if (vp.hero) return "hero";            // v276: Captain Kite, the swinging hero (hero.js)
  if (vp.crane) return "crane";          // v145: the wrecking-ball crane, parked for good (crane.js)
  if (vp.cybertruck) return "cybertruck";   // v146: a car (vp.car is true): ask first
  if (vp.corvette) return "corvette";       // v159: a car too, with the booster
  if (vp.car) return "car";
  if (vp.heli) return "heli";
  return "plane";                        // prop, fighter, the airliners
}

// ---------------------------------------------------------------------------
// The table. Every slot is optional; `vehSlot` falls back to the plane's, which
// is what the old chains did by reaching their final `else`.
//
//   update(dt)      drive it for a frame
//   camera(dt)      put the camera where this vehicle wants it, both views
//   parked()        is he stopped somewhere it is safe to leave? -- the honest
//                   question the picker and the car wash were asking by testing
//                   `phase === "TAXI"`, which five vehicles only ever set as a
//                   way of saying "not flying"
//   reassemble()    where it comes back after a bang, AFTER the shared respawn
//                   has moved him to safePos
//   crashedAt()     where the bang happened, for vehicles that remember -- the
//                   thing the car was missing when it came back at the far end
//                   of the last aeroplane's flight
//   solid()         is this vehicle solid against walls right now? The shared
//                   resolver used to answer this with `phase === "AIRBORNE"`,
//                   which is the phase lie again: the car sets TAXI every frame
//                   as a way of saying "not flying", so its call to
//                   resolveSolidWalls returned on the first line and had never
//                   once run. A building the car drove through was not a
//                   placement bug, it was that.
//   wallHit(push)   what this vehicle does when it does hit one. Return true to
//                   say it has been handled; the shared explode-and-respawn
//                   writes `safePos`, which only the AEROPLANE reads, so a car
//                   doing its own is the difference between coming back on the
//                   road and coming back wherever the last aeroplane crashed.
//
//   booster         (v159) his drag-up is the rocket booster (corvette.js): held,
//                   it burns, instead of the car's timed burst. Asked by vehBooster().
//
//   carLike         he is driving a car: car.js runs it, and every promise the
//                   road makes the car -- the police, the signals, a set-piece
//                   seen from the road -- it makes this one. Asked by vehIsCar(),
//                   never by comparing vehKind() with "car".
//
//   solidClass      which SOLID class he is (solids.js): what may block him. His
//                   radius and his crawl speed are TUNE.solid.r / .crawl, by kind.
//
// Every vehicle asks the ONE registry (solids.js) now. The boat and the yacht
// used to sweep `harbor.solids` on their own, and the lock walls, which were
// never on that list, were air to them; the rover and the drone had no list.
// ---------------------------------------------------------------------------
const VEHICLE_CONTRACT = {
  plane: {
    solidClass: SOLID.AIR,
    // Solid on the ground as well as in the air: a plane rolling into a hangar
    // is shoved at taxi speed and bangs at take-off speed, like anything else.
    // (flight.js asks on the ground with the kerb allowance.)
    solid: () => true,
    update: null,                      // the flight model runs inline; see vehUpdate
    camera: null,                      // ... and so does the shared camera
    parked: () => state.phase === "TAXI" && state.speed === 0,
    reassemble: null,
  },
  heli: {
    solidClass: SOLID.AIR,
    wallHit: (push, hit) => heliWallHit(push, hit),
    solid: () => state.phase === "AIRBORNE" || state.phase === "CLIMB_AWAY",   // parked, it does not move
    update: (dt) => updateHelicopter(dt),
    camera: null,                      // the shared camera has the heli branch inside it
    // The helicopter still answers this with the phase, because it is the one
    // vehicle that genuinely sets TAXI to mean "on the ground" rather than as a
    // synonym for "not flying". Changing it here would change behaviour, and
    // this commit changes none.
    parked: () => state.phase === "TAXI" && state.speed === 0,
    reassemble: null,
  },
  car: {
    carLike: true,
    solidClass: SOLID.CAR,
    solid: () => true,
    wallHit: (push) => carWallHit(push),
    update: (dt) => updateCar(dt),
    camera: (dt) => carCamera(dt),
    parked: () => state.speed === 0,
    reassemble: () => carReassemble(),
  },
  // v146: the Cybertruck. A second body on the car, not a second car: car.js
  // drives it -- lane-keep, the turn rule, speed steps, the roads and both
  // cities -- and every slot here is the car's own function. Only the model
  // (TUNE.models.cybertruck) and its eject seat are its own.
  cybertruck: {
    carLike: true,
    solidClass: SOLID.CAR,
    solid: () => true,
    wallHit: (push) => carWallHit(push),
    update: (dt) => updateCar(dt),
    camera: (dt) => carCamera(dt),
    parked: () => state.speed === 0,
    reassemble: () => carReassemble(),
  },
  // v159: the Corvette. A third body on the car, like the Cybertruck: car.js drives
  // it, every slot is the car's own. What is its own is the model
  // (TUNE.models.corvette), its eject seat, and `booster` -- its drag-up is the rocket
  // booster (corvette.js), held for as long as he likes, not the car's timed burst.
  corvette: {
    carLike: true,
    booster: true,
    solidClass: SOLID.CAR,
    solid: () => true,
    wallHit: (push) => carWallHit(push),
    update: (dt) => updateCar(dt),
    camera: (dt) => carCamera(dt),
    parked: () => state.speed === 0,
    reassemble: () => carReassemble(),
  },
  // v164: A RACE (race.js). A mode, not a car: whichever car he is in, the race
  // drives him on its track, places his camera and poses his model. Not carLike,
  // so nothing that asks for a car -- the police, the signals, the horn -- sees
  // him in it; not solid against the registry, because the track is the only
  // thing he meets and every meeting there is a shove (race.js). Never parked:
  // the way out is its own EXIT.
  race: {
    solidClass: SOLID.CAR,
    solid: () => false,
    update: (dt) => rcUpdate(dt),
    camera: (dt) => raceCamera(dt),
    parked: () => false,
    reassemble: null,
  },
  // v141: the monster truck he drives (monster.js). It meets the registry itself
  // (monMeet: a column, crushed or shoved), so the shared resolver never runs for
  // it -- and it never bangs, at any speed.
  monster: {
    solidClass: SOLID.CAR,
    solid: () => false,
    update: (dt) => updateMonster(dt),
    camera: (dt) => monCamera(dt),
    parked: () => state.speed === 0,
    reassemble: null,
  },
  // v144: the rocket sled he rides (sledride.js). He IS the set-piece's sled, on
  // its rail: rocketsled.js moves it and he is read off it every frame. Nothing
  // can stand on the rail in front of him -- the rail, the wall (smashed as the
  // nose reaches it), the tower and the sled's own capsule are the run's own
  // solids -- so he is not solid against the registry, and never bangs. Parked
  // only at home in the start tower, where the next go starts the next run.
  sled: {
    solidClass: SOLID.CAR,
    solid: () => false,
    update: (dt) => srUpdate(dt),
    camera: (dt) => srCamera(dt),
    parked: () => srParked(),
    reassemble: () => srPlace(),
  },
  // v145: the wrecking-ball crane (crane.js). Parked on its lot for good: its drag
  // turns it about its tracks and nothing ever moves it, so it can drive into
  // nothing and is not solid; what falls is its own show, not the registry's.
  // Parked only while it waits, where the next go starts the next swing.
  crane: {
    solidClass: SOLID.CAR,
    solid: () => false,
    update: (dt) => crUpdate(dt),
    camera: (dt) => crCamera(dt),
    parked: () => crParked(),
    reassemble: null,
  },
  // v276: CAPTAIN KITE, the swinging hero (hero.js). A living thing: he meets the registry himself (heMeet: a wall is run
  // up, a roof stood on), so the shared resolver never runs for him and there is no bang in him at all. Parked standing
  // on a roof with no finger down.
  hero: {
    solidClass: SOLID.AIR,
    solid: () => false,
    update: (dt) => updateHero(dt),
    camera: (dt) => heCamera(dt),
    parked: () => heParked(),
    reassemble: null,
  },
  // v147: DAD MODE's jet (dadmode.js) -- the parent's, behind a code, and exempt from
  // the kid rules by the parent's decision. It flies on its own profile and its own
  // flight model, never his fighter's. It meets the registry itself: anything solid,
  // at any speed, ENDS the sortie (no reassembly), so the shared resolver never runs
  // for it. Never parked: dad mode's way out is its own EXIT, not the picker.
  dad: {
    solidClass: SOLID.AIR,
    solid: () => false,
    update: (dt) => dadFly(dt),
    camera: (dt) => dadCamera(dt),
    parked: () => false,
    reassemble: null,
  },
  boat: {
    solidClass: SOLID.BOAT,
    solid: () => true,
    update: (dt) => updateBoat(dt),
    camera: (dt) => boatCamera(dt),
    parked: () => state.speed === 0,
    reassemble: () => boatReassemble(),
  },
  yacht: {
    solidClass: SOLID.BOAT,
    solid: () => true,
    update: (dt) => updateYacht(dt),
    camera: (dt) => yachtCamera(dt),
    parked: () => state.speed === 0,
    reassemble: () => yachtReassemble(),
  },
  rocket: {
    solidClass: SOLID.AIR,
    solid: () => state.phase === "AIRBORNE" || state.phase === "CLIMB_AWAY",   // parked, it does not move
    update: (dt) => updateRocket(dt),
    camera: (dt) => rocketCamera(dt),
    // A rocket sitting on a body is somewhere he has to fly home FROM, so the
    // picker stays shut there -- which is what the old `rk.onBody` clause in
    // pickerCanOpen was saying.
    parked: () => state.phase === "TAXI" && state.speed === 0 && !rk.onBody,
    reassemble: () => rocketAfterReassemble(),
  },
  // v235: THE SPACE SHUTTLE (shuttle.js). Its phases are one table there (SH_PHASE), and every slot here asks it:
  // parked on the pad (the picker's place; not through the count, which hides the picker), solid from lift-off on (its climb is a path that
  // meets nothing -- shuttle_checks drives it hands-off and with a noisy finger), and a bang comes back on the pad on
  // a fresh stack -- or, on the way home (part B), at the last landing ring he passed (the path's top, before the glide). Its camera keeps the
  // world's up, so the roll on to its back never turns his picture over.
  shuttle: {
    solidClass: SOLID.AIR,
    solid: () => shSolid(),
    update: (dt) => shUpdate(dt),
    camera: (dt) => shCamera(dt),
    parked: () => shParked(),
    reassemble: () => shAfterBang(),
    // (part B) a wall is the standard bang, his pieces gathering where he comes back: on the way home the last ring passed
    wallHit: () => shWallHit(),
  },
  // The rocket's three modes. They update through updateRocket, which dispatches
  // to them internally, and they reassemble as the rocket does -- the old code
  // asked `if (state.vp.rocket)`, which is true in all three, so they must too.
  // None of them is ever "parked" for the picker's purposes: out on a body, in
  // the rover or on a spacewalk, the way back is the go button, not the menu.
  rover:  { solidClass: SOLID.ROVER, solid: () => false, update: (dt) => updateRocket(dt), camera: (dt) => roverCamera(dt),     parked: () => false, reassemble: () => rocketAfterReassemble() },
  drone:  { solidClass: SOLID.ROVER, solid: () => false, update: (dt) => updateRocket(dt), camera: (dt) => marsDroneCamera(dt), parked: () => false, reassemble: () => rocketAfterReassemble() },
  astro:  { solidClass: SOLID.ROVER, solid: () => false, update: (dt) => updateRocket(dt), camera: (dt) => astroCamera(dt),     parked: () => false, reassemble: () => rocketAfterReassemble() },
};

function vehSlot(name) {
  const e = VEHICLE_CONTRACT[vehKind()];
  const v = e && e[name];
  return v === undefined ? VEHICLE_CONTRACT.plane[name] : v;
}

// ---- the four questions ----------------------------------------------------

// Drive it. Returns true if the vehicle owned the frame; false means the flight
// model should run its own ground/air branches inline, which is what the old
// chain's final `else` did for the fixed-wing aircraft.
function vehUpdate(dt) {
  const fn = vehSlot("update");
  if (!fn) return false;
  fn(dt);
  return true;
}

// Put the camera where this vehicle wants it. Same answer as before: false
// means the shared camera in vehicle.js handles it (the plane, and the
// helicopter, whose chase branch lives inside that shared function).
function vehCamera(dt) {
  const fn = vehSlot("camera");
  if (!fn) return false;
  fn(dt);
  return true;
}

// Is he stopped somewhere it is safe to leave? Asked by the picker and by the
// car wash, both of which used to ask `phase === "TAXI" && speed === 0` -- true
// of a boat sitting in a lock two kilometres from the wash, which is how the
// wash came to offer itself out there.
function vehParked() {
  const fn = vehSlot("parked");
  return fn ? !!fn() : false;
}

// Where it comes back. Called by the shared respawn once it has put him at
// safePos, exactly where the old inline calls were and in the same order.
function vehReassemble() {
  const fn = vehSlot("reassemble");
  if (fn) fn();
}

// Is he solid against walls right now? A surface vehicle always is -- it has no
// airborne phase to gate on, and gating on one is exactly how the car ended up
// with a solid test that never ran. Everything that flies is solid once it has
// left the ground, and not while it is taxiing through its own airport.
function vehSolid() {
  if (state.exploding) return false;
  const fn = vehSlot("solid");
  if (fn) return !!fn();
  return state.phase === "AIRBORNE" || state.phase === "CLIMB_AWAY";
}

// How this vehicle hits a wall. True means it handled it and the shared
// explode-to-safePos (or, at a crawl, the shared shove) must not run.
function vehWallHit(push, hit) {
  const fn = vehSlot("wallHit");
  return fn ? !!fn(push, hit) : false;
}

// Is he driving a car -- the SUV or the Cybertruck? The honest form of
// `vehKind() === "car"`, which a second car would silently fail.
function vehIsCar() { return !!vehSlot("carLike"); }
// Is his drag-up the rocket booster (v159: the Corvette)?
function vehBooster() { return !!vehSlot("booster"); }

// The three numbers the one wall law reads (solids.js, collision.js).
function vehSolidClass() { return vehSlot("solidClass") || SOLID.AIR; }
function vehSolidR() { const k = vehKind(); return TUNE.solid.r[k] !== undefined ? TUNE.solid.r[k] : 3; }
function vehCrawl() { const k = vehKind(); return TUNE.solid.crawl[k] !== undefined ? TUNE.solid.crawl[k] : -1; }

// ---------------------------------------------------------------------------
// WORKING RULES -- WHERE EACH VEHICLE STARTS (v253, the parent: "The picker's second screen is wrong for a lot of
// vehicles ... Clean it up as one release").
//
// The picker's second screen (input.js) shows one picture card per PLACE a vehicle can really start, and nothing
// else: New York (its skyline), California (the Golden Gate), London (Big Ben). VEHICLE_PLACES says which, per picker
// card -- the ONE table every place card asks: the second screen's cards, the globe's (london.js ldGlobeOpen; it and
// ldCanStart ask vehPlaces, never the vehicle's booleans), the relaunch (main.js lpRestoreChoice) and a stale stored
// choice's fallback (placeStored). A row is the truth as SURVEYED (scripts/picker_checks.js PK0: every vehicle started
// by each of the three starts and judged on its surface, moving, out of the sea, no bang; evidence/v253/places.md) --
// a start that puts it on the same spot as another is not a second place, and one that does not work is no place.
//
//   - ONE PLACE: no screen. The vehicle's card starts it there at once, with the same spawn as that card's tap
//     (placeChoose) but WRITING NO MEMORY: the place memory is his last real choice, so London plane -> monster truck
//     -> plane still lights Big Ben (v253 review). A one-place vehicle's relaunch needs none: it has one. A set-piece vehicle's one place is the city whose airport is nearest
//     its own start (its origin, as the shuttle's is the airport nearest its pad), and the order of a row is the order
//     of its cards.
//   - THE SHUTTLE HAS NO ROW: its second screen is its missions (input.js missionScreenOpen), unchanged.
//   - THE MEMORY IS THE OLD ONE: lp.dir ("0" New York, "1" California) and lp.start ("ldn"), written by placeStore
//     alone. A stored place this vehicle does not have (a card a release took away, London for a rocket, nonsense)
//     falls back to the first of its own: never a dead or blank start.
//   - LONDON (`ldn`) is offered only while London stands (ldn.built) and, for a car, has its airport road.
//   - Where a place puts him is the spawn's business (state.js spawnForTakeoff and each vehicle's own), never this
//     table's: New York and California are their airports paired as a landing pairs them, London is ldStart.
//
// Left out of London, for the parent (they would need building there, not wiring): the rocket and the starship (no
// launch mount, booster landing zone or recovery at London's airport), the heavy and the shuttle (one launch site, in
// America), the yacht (her berth, lock and garage are California's), the monster truck's arena, the rocket sled's rail
// and the crane's lot (one each, in America).
// ---------------------------------------------------------------------------
const PLACES = {
  ny:  { at: 0 },   // New York's airport, flying south (dir 0)
  ca:  { at: 1 },   // California's, flying north (dir 1)
  ldn: { at: 2 },   // London's (london.js ldStart)
};
const VEHICLE_PLACES = {
  prop:             ["ny", "ca", "ldn"],
  helicopter:       ["ny", "ca", "ldn"],
  airlinerDelta:    ["ny", "ca", "ldn"],
  airlinerEmirates: ["ny", "ca", "ldn"],
  fighter:          ["ny", "ca", "ldn"],
  car:              ["ny", "ca", "ldn"],   // the motorway's two ends; London's airport road (v198)
  cybertruck:       ["ny", "ca", "ldn"],
  corvette:         ["ny", "ca", "ldn"],
  speedboat:        ["ca", "ldn"],         // the marina (California's harbour, whichever card) and the Thames (v199)
  rocket:           ["ny", "ca"],          // the launch mount at each home airport
  starship:         ["ny", "ca"],
  heavy:            ["ca"],                // the launch site's pad (heavy.js), nearest California
  yacht:            ["ca"],                // her berth in California's harbour
  monster:          ["ny"],                // the arena, nearest New York
  sled:             ["ca"],                // the rail's start tower, nearest California
  hero:             ["ny"],                // (v276) New York's towers, by day
  crane:            ["ny"],                // its lot, nearest New York
};
function placeUp(p, vp) {
  if (!PLACES[p]) return false;
  if (p !== "ldn") return true;
  return typeof ldn !== "undefined" && ldn.built && (!vp || !vp.car || !!ldn.roads.airport);
}
// The places of a picker card (default: his vehicle), in card order. A key with no row starts in New York only, so a
// vehicle added without one is never a dead card.
function vehPlaces(key) {
  key = key || state.vehicleKey;
  const row = VEHICLE_PLACES[key];
  if (!row) return TUNE.vehicles[key] && !TUNE.vehicles[key].shuttle ? ["ny"] : [];
  return row.filter(p => placeUp(p, TUNE.vehicles[key]));
}
// The place a start at this airport is (London's airport is London)
function placeOfAirport(idx) { for (const p in PLACES) if (PLACES[p].at === idx) return p; return "ny"; }
// The relaunch memory, as every place card writes it (and the globe's): London is lp.start; New York and California
// are lp.dir, and clear lp.start
function placeStore(p) {
  try {
    if (p === "ldn") localStorage.setItem("lp.start", "ldn");
    else { localStorage.removeItem("lp.start"); localStorage.setItem("lp.dir", PLACES[p].at === 1 ? "1" : "0"); }
  } catch (err) {}
}
// The place stored for this vehicle, if it is one of its own; otherwise the first of its own. A one-place vehicle's is
// that place, stored or not. null: nothing stored at all (no lp.dir and no London), as v252's relaunch read it.
function placeStored(key) {
  let d = null, s = null;
  try { d = localStorage.getItem("lp.dir"); s = localStorage.getItem("lp.start"); } catch (err) {}
  const own = vehPlaces(key);
  if (own.length === 1) return own[0];
  if (d === null && s !== "ldn") return null;
  for (const p of [s === "ldn" ? "ldn" : null, d === "1" ? "ca" : d === "0" ? "ny" : null]) if (p && own.includes(p)) return p;
  return own[0] || null;
}
// Start there (no memory written: the relaunch's)
function placeSpawn(p) {
  if (p === "ldn" && typeof ldStart === "function") ldStart();
  else { const at = PLACES[p] ? PLACES[p].at : 0; spawnForTakeoff(at, at === 1 ? 1 : 0); }
}
// Start there, as his tap on its card: the memory, then the spawn
function placeStart(p) { placeStore(p); placeSpawn(p); }
