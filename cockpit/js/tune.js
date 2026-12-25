"use strict";
const TUNE = {
  fov: 72,
  maxPixelRatio: 1.5,
  cruiseSpeed: 60,

  pitchLimitDeg: 30,
  bankLimitDeg: 45,
  dragRangeX: 0.42,
  dragRangeY: 0.38,
  controlResponse: 4.0,
  autoLevelResponse: 1.6,


  terrainClearance: 8,

  hillAmplitude: 18,
  hillWavelength: 350,
  midAmplitude: 6,
  midWavelength: 120,
  microAmplitude: 1.5,
  microWavelength: 40,

  chunkSize: 320,
  chunkSegments: 24,
  chunkRadius: 5,

  fogNear: 950,                  // art sprint: the city 1.2 km off reads through it
  fogFar: 1560,                  // the terrain edge is >= 1600 m out (chunkRadius 5 x 320)
  skyTopColor: 0x4a90d9,
  skyHorizonColor: 0xcfe8f7,
  skyCurveExponent: 0.55,

  sunIntensity: 0.75,
  hemiIntensity: 0.85,
  hemiSkyColor: 0xbfd9ff,
  hemiGroundColor: 0x6f8f57,

  // ---- Lighting (js/scene.js). One directional sun at a real angle with a tight
  // shadow box that follows him, plus a hemisphere fill so shaded sides are never
  // black. Readability first: nothing here may make a thing he needs darker.
  light: {
    // ACES filmic on the LIT surfaces only (scene.js). Unlit things -- lamps,
    // reticles, pad rings, signal heads, fire, glows -- are never tone-mapped, and
    // neither is the sky, because three.js fogs AFTER the tone map and the fog
    // has to meet the sky it fades into.
    // OFF: this palette is authored in display space (no linear workflow), so the
    // film curve bleaches it -- the sea goes grey-teal, the red plane salmon
    // (evidence/art/exposure-sheet.jpg, art sprint). Doing it properly means
    // converting every colour to linear and relighting; that is not a switch.
    toneMap: { on: false, exposure: 1.0 },
    sunAzimDeg: 133,                   // a real angle: shadows fall across the runway, not down it
                                       // (the elevation is passed in to sunDirection, not read from here)
    shadow: {
      on: true,
      mapSize: 1024,                   // sized for an iPad, not a desktop
      // Half-width of the box that follows him. One size cannot do both jobs: at
      // 165 m a 3 m rover is eleven texels across and its shadow comes out as a
      // staircase, and at 25 m an airliner has no shadow at all. So the box
      // resizes to the scale of whatever he is actually in. Cheaper than cascades
      // and there is only ever one thing to look at.
      radius: 165,                     // flying
      radiusMid: 70,                   // on the ground at home, or in the helicopter
      radiusClose: 45,                 // out in the rover, the drone or the suit
      radiusRate: 2.5,                 // how fast it resizes (per second) so it never pops
      depth: 1200,                     // how far back the light stands
      bias: -0.0004, normalBiasTexels: 2.6,   // in texels, not metres: the box resizes, so a fixed bias
                                       // either stripes the ground or lifts the shadow clean off it
      softRadius: 2.0,                 // PCF blur width: soft edges without a blur pass
    },
    // Per-environment moods. `sunI` / `hemiI` are absolute; the weather moods in
    // SKY_MOODS still multiply on top of these.
    earth: { sun: 0xfff1d4, sunI: 1.02, sky: 0xbfd9ff, ground: 0x6f8f57, hemiI: 0.50, shadow: 1, elev: 44 },
    mars:  { sun: 0xffe9d8, sunI: 1.00, sky: 0xffeee2, ground: 0xd49a78, hemiI: 0.84, shadow: 1, elev: 38 },
    moon:  { sun: 0xf2f4f7, sunI: 1.30, sky: 0xa8b2c6, ground: 0x646b7d, hemiI: 0.22, shadow: 1, elev: 34 },
    space: { sun: 0xf2f4f7, sunI: 1.05, sky: 0x0b1024, ground: 0x04050d, hemiI: 0.12, shadow: 0, elev: 44 },
    blend: 2.2,                        // how fast a mood crossfades (per second)
  },

  // ---- Camera and feel (js/vehicle.js). None of this touches the flight model:
  // it is all how the picture moves, never where the aeroplane is.
  camera: {
    fovSpeed: 5.5,               // degrees added between a hover and cruise. Readability caps
                                 // this: every degree wider makes the thing he is aiming at smaller,
                                 // and the brief's own second law says he has to be able to see it.
    fovRate: 2.2,                // how fast the field of view eases
    fovPunchMax: 9,              // a catapult or a lift-off punch, on top
    punchDecay: 2.6,
    bobRate: 0.9, bobAmp: 0.45,  // a slow breath on the chase camera, faster when quick
    leanBank: 0.35,              // how much of his bank the camera leans (unchanged)
    // Shake: a curve, not a ramp, and capped so a bang can never hide the thing
    // he is aiming at. `gamma` above 1 makes it fall away fast and then linger.
    shakeDecay: 2.4, shakeGamma: 1.7, shakeCap: 0.62,
    shakeChase: [9, 7, 9], shakeCockpit: [11, 9, 11],
    hitStop: 0.05,               // seconds the MODEL freezes on a solid hit (the world does not)
    nod: 5.5, nodDecay: 4.0,     // the camera dips when he puts it down
    settle: 0.55, settleRate: 9, // ... and the aeroplane settles on its gear
    lines: { from: 0.55, gain: 0.5, alt: 0.35 },   // speed streaks: only fast, only in the cockpit
  },

  // ---- Sound (js/audio.js). One master and a gain per layer, so anything can be
  // pulled down without touching the mix around it. Nothing here is harsh: every
  // bed is filtered noise or a low tone, and the compressor still catches peaks.
  audio: {
    master: 0.6,
    rocket: 1.0, event: 1.0, bed: 1.0,
    // The ambient bed, one per place he can be. `cut` is the lowpass corner in
    // Hz -- low is a rumble, high is a hiss.
    beds: {
      ground:   { gain: 0.030, cut:  380, thumpRate: 0,   thump: 0 },
      car:      { gain: 0.055, cut:  900, thumpRate: 0,   thump: 0 },    // tyres and wind, not an engine
      sea:      { gain: 0.075, cut:  620, thumpRate: 0.34, thump: 0.45 }, // the harbour: a wash with a slow swell in it
      wind:     { gain: 0.085, cut: 1400, thumpRate: 0,   thump: 0 },   // aloft, and it grows with speed
      heli:     { gain: 0.115, cut:  520, thumpRate: 12,  thump: 0.55 }, // rotor wash: a beat, not a drone
      airliner: { gain: 0.070, cut:  240, thumpRate: 0,   thump: 0 },    // cabin hum
      space:    { gain: 0.016, cut:  120, thumpRate: 0.28, thump: 0.8 }, // near silence, breathing
      mars:     { gain: 0.055, cut:  700, thumpRate: 0.5, thump: 0.35 }, // thin dust wind
      moon:     { gain: 0.006, cut:  100, thumpRate: 0,   thump: 0 },    // no air: almost nothing
    },
    bedBlend: 1.4,               // how fast one bed crossfades into another
    bedInside: 1.45,             // the bed comes up in the cockpit, where the engine goes down
    windFromSpeed: 0.55,         // how much of the wind bed comes from airspeed
    windFromAlt: [60, 900],      // ... and how much from being high up
    // Positional sound: how far away before it is inaudible, and how wide the pan
    falloff: 900, panWidth: 260,

    // ---- THE ENGINE VOICE (js/engines.js). Two loops per vehicle -- idle and
    // high -- crossfaded by how hard he is working it. The loops are synthesised
    // placeholders today and CC0 recordings when they land; everything here
    // describes the graph around them and does not change when they do.
    //
    // `master` is deliberately well under what the old single oscillator ran at.
    // An engine is the floor the events happen over, not a thing competing with
    // them: the horn, the horns of ships, the fireworks and the bells all have to
    // come through it without being turned up to.
    engines: {
      master: 0.055,
      ext: "m4a",                  // what the recordings will be
      loopSeconds: 1.0,            // placeholder loop length; a real clip sets its own
      xfade: [0.18, 0.82],         // where idle hands over to high, equal-power between
      pitch: [0.88, 1.16],         // playbackRate travel -- modest, or it is a siren
      wobble: { rate: 0.8, depth: 0.07 },   // so a held idle is never a flat drone
      doppler: 0.05,               // the bend an afterburner or a boat surge puts in
      cockpit: { lp: 1100, gain: 0.62 },    // inside: muffled and quieter
      chase:   { lp: 5400, gain: 1.0 },     // outside: open
      // Per vehicle: the level of its recording, and the timbre the placeholder
      // is built from until that arrives. `hz` is the loop's fundamental, `harm`
      // its partials, `noise` its breath, `wander` its slow amplitude drift.
      voices: {
        prop:     { gain: 1.00, idle: { hz:  58, harm: [1, .55, .30, .14], noise: .05, wander: .10 },
                                high: { hz: 104, harm: [1, .62, .38, .22, .12], noise: .07, wander: .06 } },
        jet:      { gain: 0.90, idle: { hz:  72, harm: [1, .30, .50, .22], noise: .22, wander: .08 },
                                high: { hz: 138, harm: [1, .40, .60, .36, .20], noise: .34, wander: .05 } },
        airliner: { gain: 0.85, idle: { hz:  46, harm: [1, .42, .18, .09], noise: .18, wander: .09 },
                                high: { hz:  88, harm: [1, .50, .26, .14], noise: .28, wander: .05 } },
        heli:     { gain: 0.95, idle: { hz:  40, harm: [1, .70, .34, .16], noise: .10, wander: .14 },
                                high: { hz:  76, harm: [1, .78, .44, .26, .12], noise: .14, wander: .08 } },
        car:      { gain: 0.70, idle: { hz:  64, harm: [1, .22, .10], noise: .04, wander: .08 },
                                high: { hz: 150, harm: [1, .30, .16, .08], noise: .06, wander: .04 } },
        boat:     { gain: 0.90, idle: { hz:  52, harm: [1, .46, .24, .11], noise: .08, wander: .12 },
                                high: { hz: 118, harm: [1, .54, .30, .18], noise: .12, wander: .06 } },
        yacht:    { gain: 0.80, idle: { hz:  28, harm: [1, .60, .30, .15], noise: .06, wander: .16 },
                                high: { hz:  52, harm: [1, .66, .36, .20], noise: .09, wander: .09 } },
      },
    },
  },

  // ---- Mission Control's voice (js/voice.js, v245, every act v247; VOICE.md) --------------
  // The satellite act only. Every time is GAME time (the frame's dt), in s.
  voice: {
    dir: "audio/voice/",         // the recorded lines (Brian), one folder an act and the names', cached offline (sw.js ASSETS)
    gain: 1.0,                   // the voice's level into the master
    duck: 0.35,                  // the engine (engines.js) and the roar under the voice; back to 1 when it stops
    cutFade: 0.04,               // a line cut: faded out over this, then stopped (no click), before anything new starts
    breath: 0.5,                 // the short breath after a line, before the next step's line (the parent's pacing)
    breathOpen: 0.5,             // ... and after the opening, before step 1's line
    openLate: 4.0,               // the opening plays only within this of the act's start (the files still loading: skipped)
    cheerLate: 1.2,              // a cheer not started within this of his step (v252: of the opening's end, or of the cheer before) is dropped
    lineLate: 2.5,               // (v252 r2) a cheer never holds the step's line past this of when it could start (its step's start, the line before's breath)
    celebLate: 3.0,              // the celebration's two halves, the same (counted from the end of "so proud" before it)
    cheerAny: 0.25,              // (v252) the share of cheers drawn from the general pool; the rest are the step's own
    hintAt: 12,                  // s of no progress in a step before its spoken hint (the kit's ghost hand is at t3, 24)
    hintGap: 2.5,                // ... and at least this since the voice last spoke
    hintClear: 1.0,              // ... and the hint ends at least this before the ghost hand (else it is not said)
    // (v256) the picker card lines are decoded as the page loads, before any touch (voice.js voPickDecode), at
    // `pickRate` Hz (the iPad output rate; where the real audio context turns out to run at another, they are decoded
    // once more in it); a decode that fails is tried `pickRetry` more time(s), and a fetch the same
    pickRate: 48000, pickRetry: 1,
    // a name not ready at his tap is said the frame it is, with no time limit, while he is still on the picker. Off
    // the picker (the game started) a name not decoded is dropped; one decoded and waiting only for the audio to run
    // (his very first touch: the permission to play) is still said if the audio runs within this of the tap
    pickUnlock: 1.0,
    seed: 245245,                // the cheers' own stream (never the page's)
    // the 3-2-1 in count.mp3, as [offset, length] s: "Three..." at the 3, "two..." at the 2, "one..." at the 1
    count: [[0.0, 0.64], [0.70, 0.70], [1.45, 0.83]],
    // the celebration in celebrate.mp3: "Lift off! ... in space." as it fires, "And look, ... Mission complete!" as the
    // picture arrives (its silence at 3.29-3.74 s)
    celebrate: [[0.0, 3.5], [3.5, 5.7]],
    // (v269) the planes' tower (Matilda; VOICE.md "The planes' tower"): voice.js voTowerFrame
    tower: {
      helloDist: 2500,    // m from an airport's middle: inside it, the first time this session, its city says hello
      approachGap: 20,    // s: "lined up" never twice within this (a go-around straight into the next approach)
      wait: 1.5,          // s: a line waits at most this for Brian (a picker line, a mission name) to finish, else dropped
      helloHold: 3.0,     // s: "lined up" waits at most this for her hello to finish (never cuts it), else dropped
      seed: 269269,       // the tower's own stream for its variants (never the page's, never the cheers')
    },
  },

  // ---- Traffic signals (js/lights.js) -------------------------------------
  // Junctions on the SURFACE ROADS, never on the open motorway: the seven exit
  // spurs are the roads the car can actually leave the highway onto, and each
  // of them gets one crossroads with lights, a stop line and a cross street
  // with its own traffic queueing at its own red.
  lights: {
    scan: [0.20, 0.80], scanStep: 0.02,   // the stretch of spur searched for a site
    // ON THE MAIN LINE TOO, roughly this far apart, so a coast-to-coast crossing
    // meets several. Sited by the same measurement rule as the spurs, and never
    // inside an interchange, a bore or a bridge -- a signalled crossroads on a
    // viaduct is not a thing, and a crossroads in a tunnel is less of one.
    // The scan is wide because a third of the route is bridge or bore: a slot
    // that lands on a viaduct steps along until it finds ground.
    highwaySpacing: 1500, highwayScan: 560, highwayStep: 30,
    highwayKeepOut: 420,         // clear of an interchange centre
    boreKeepOut: 300,            // ... and of a tunnel mouth: a signalled crossroads
                                 // seventy metres before a portal puts a head at
                                 // windscreen height across the approach to it
    // The motorway keeps the long green: he should sail through most of them and
    // meet a red now and then, not stop at every one.
    highwayGreen: 23, highwayCross: 6,
    maxDrop: 12,                 // the most the cross street may fall over its length
    crossLen: 260, crossW: 13,   // the cross street, at full length
    crossScales: [1, 0.7, 0.5],  // ... and what it shrinks to rather than not fitting
    // How far before the middle each stop line is -- and it is NOT one number.
    // Each approach has to stop clear of the road it is crossing, so a cross
    // street waiting at a motorway stops `highway.halfW` back and the motorway
    // stops clear of the cross street. One shared 11 m put the cross street's
    // stop line, and the masts that go with it, inside the motorway's outer lane
    // with the heads at windscreen height.
    stopGap: 4.5,
    // The head hangs CLEAR of what drives under it. A 6 m head on an 8.2 m mast
    // put its underside 1.9 m above the road -- below the roof of a 2.6 m car and
    // well below a 4.4 m lorry. The halo is what makes a lamp read at distance,
    // not the size of the box around it, so the head shrinks and the mast grows.
    mastH: 9.8, mastR: 0.32, headW: 2.1, headH: 3.9, lampR: 0.6,
    armLen: 5.2,                 // the head hangs out over the carriageway
    // One cycle. Amber BLINKS before red -- the wind-up every set-piece has, at
    // the scale of a junction, so a red is never the first he knows of it.
    green: 9.5, amber: 3.0, allRed: 1.2, blinkHz: 3.2,
    cars: 10, carSpeed: [11, 16], carGap: 9, queueGap: 7.5,
    range: 900,                  // beyond this a junction sleeps
    glow: 13,                    // the lamp billboard: what makes a lit lamp read at range
    colors: { red: 0xff3b30, amber: 0xffb020, green: 0x36c46a, dark: 0x1a1d22 },
    runSpeed: 8,                 // below this, crossing a red is not running it
  },

  // ---- The police (js/police.js) ------------------------------------------
  // Two cars, and they are MACHINES: the officer never leaves his seat, nothing
  // is ever aimed at anybody, and being caught costs him nothing at all. The
  // whole of it is a chase that ends by itself.
  police: {
    trailAhead: 14, trailWeave: 2.2,   // in a city: how far along his trail they aim, and how wide they weave
    cars: 2,
    spawnBehind: 70, spawnSide: 26,
    speedOver: 1.18,             // how much faster than him they can manage when close
    // AND A CEILING, which is what makes "outrun them" a real thing he can do.
    // The car cruises at 46 and its speed steps scale that to 64 and 85, so at
    // the step he starts on they are always faster and always there, one step up
    // he pulls away, and two he is simply gone. Without a cap the rubber band is
    // unbeatable and the only way out is to wait, which is half a mechanic.
    topSpeed: 58,
    // Close enough to be BESIDE him rather than a pair of dots astern: the lead
    // car draws almost level and the second sits in his mirror.
    hold: [12, 28],
    weave: { amp: 2.6, rate: 0.9 },
    // Reachable, and that matters: at his top speed step he opens about thirty
    // metres a second on them, so this is a dozen seconds of going fast -- the
    // quick way out, against the slow one of simply waiting `maxChase` out.
    giveUpDist: 400,
    // A BACKSTOP, not a mechanic. Outrunning them is the win and being caught is
    // the scene; this only exists so there is no chase he can be stuck in, so it
    // is long enough that he will almost always have ended it himself first.
    maxChase: 180,
    caughtSpeed: 4.5, caughtTime: 1.6,   // stopped this long with them on him
    lightHz: 7.5, sirenHz: [520, 700], sirenRate: 1.35, sirenGain: 0.05,
    duck: 0.55,                  // how far the engine and bed duck under a siren
    crashChance: 0.5,            // per second, when one is near something solid
    resumeIn: 1.2,               // after HIS crash, how long before they are back on him
    pullOver: { angle: 38, gap: 9, count: 3, hold: 1.1, leave: 2.6 },
    // Never the same scheme twice running -- an event pool, policy "once",
    // exactly like the space programme's draw.
    schemes: {
      blackWhite: { body: 0x20242b, panel: 0xf2f4f7, bar: [0xff3b30, 0x3aa0ff] },
      blueWhite:  { body: 0x1c4f9c, panel: 0xf2f4f7, bar: [0xff3b30, 0xf2f4f7] },
      silverBlue: { body: 0xb9c0c9, panel: 0x1c4f9c, bar: [0x3aa0ff, 0xffd23e] },
      cream:      { body: 0xe8e0cc, panel: 0x2f7a3f, bar: [0x36c46a, 0xff3b30] },
    },
  },

  // ---- Ambient life (js/ambient.js). Nothing here is a target, solid, or
  // reachable. The birds live under the same rule as the astronaut: they are
  // fine because nothing can happen to them. Make them hittable and they have to
  // become paper planes, the way the old ones did.
  ambient: {
    birdCount: 42, birdsPerFlock: 7, birdSize: 2.2, birdColor: 0x2f3a48,
    spawn: [260, 700], despawn: 1500, alt: [40, 130], speed: [14, 22],
    spread: 5.5, scareRadius: 220,     // he gets nowhere near before they peel off
    spawnArc: 1.1,                     // radians either side of his nose: he has to be able to SEE them
    // Cruise altitude in this world, not in the real one: at 1600-2300 m they sat
    // 40 degrees above the horizon and were never once in frame. Just above the
    // horizon from his own cruise height is where an airliner actually reads.
    highJets: 3, highAlt: [620, 1000], highSpeed: 150,
    highSpawn: [1400, 3400], highDespawn: 5000,
    trailLength: 900, trailWidth: 7, trailOpacity: 0.30,
    flagRate: 4.2, flagWave: 0.55,
    radarRpm: 5.5,                     // the carrier's and the rig's dishes
    marsDustEvery: 2.4,                // a plume drifts past this often out there
  },

  // ---- Imported bodies (js/models.js). Built by scripts/build_models.js from
  // the raw downloads; `length` is the box the hand-built body occupied, so
  // swapping the model moves nothing else. `yaw` flips a model whose nose came
  // out pointing the wrong way.
  models: {
    car:     { file: "models/car.glb",     length: 9.2,  yaw: Math.PI, lift: 0, smooth: true },   // tail-first; `smooth`: rebuild normals after decimation
    // v146: the Cybertruck. At the Model Y's own scale (its 5.68 m against the Y's
    // 4.75 m), so it is the bigger of the two the way it is on a real road. Not
    // `smooth`: it is faceted by design, and rebuilt normals would round its creases.
    // `cabinLift`: the driving seat's cabin rises with the eye, which is eyeFrac of the
    // body's measured height -- 3.65 m against the Y's 3.18, so 0.72 * 0.47 = 0.34 m.
    cybertruck: { file: "models/cybertruck.glb", length: 11.0, yaw: Math.PI, lift: 0, cabinLift: 0.34 },   // nose-at-+Z in the source
    // v159: the Corvette, at the same scale as the other two (its 4.68 m against the
    // Y's 4.75 m), and LOW: its measured 2.40 m (the wing's tips are its top) against
    // the Y's 3.17, so the cabin comes DOWN with the eye, 0.72 * 0.77 = 0.56 m. `smooth`:
    // a curved body, like the Y's, not a faceted one.
    corvette: { file: "models/corvette.glb", length: 9.07, yaw: Math.PI, lift: 0, smooth: true, cabinLift: -0.56, tone: { pipe: "slate" } },   // nose-at-+Z in the source; tone: a material recoloured to a palette name
    fighter: { file: "models/fighter.glb", length: 16.0, yaw: Math.PI, lift: 0, burner: true },   // tail-first; `burner`: find the nozzle and light it
    // The two hulls (scripts/build_boats.js). `lift` sits the waterline where
    // the game's waterline is: an imported hull stands on its keel, and the game
    // places every body with its lowest point on the surface, so without a lift
    // the whole boat floats on top of the sea like a bath toy.
    // `yaw`: this hull arrives bow-at-+Z, and the rig's own taper test says so.
    // `lift`: measured, not guessed. A model's lowest point is its PROPELLERS,
    // more than a metre below the keel, so sitting "the bottom" on the waterline
    // left the whole boat standing clear of the sea on its drives.
    // The two airliners. DROP-IN BODIES: the collision box, the spawn origin,
    // gearHeight and the interior camera anchor all come from TUNE.vehicles and
    // are untouched -- only the body drawn in chase view changes. `length` is the
    // real aeroplane's, so the rig fits each into the box the built body had.
    // NO `yaw` ON THESE TWO: `autoOrient` measures it instead. An airliner's
    // bounding box is nearly square -- a 777 is 63.7 m long with a 60.9 m span --
    // so "the long axis is the fuselage" is decided by centimetres and put the
    // 777 sideways across the runway. modelAircraftAxis reads the fin, the wing
    // sweep and the engine pods, and only acts when all three agree.
    // `smooth`: normals are stripped in the build and rebuilt on load.
    // `length` IS THE BOX IT REPLACES, NOT THE REAL AEROPLANE. These are drop-in
    // bodies: the hand-built airliner is 31.5 m long in this world and everything
    // around it -- the chase camera distance, the collision box, the interior
    // anchor -- is tuned to that. Fitted to the real A350's 66.8 m the model was
    // more than twice the size of the body it replaced, and the chase camera,
    // which sits 30 x vp.size behind, ended up inside its own tail.
    airlinerDelta:    { file: "models/airliner-delta.glb",    length: 31.5, autoOrient: true, lift: 0, smooth: true, gearFromWheels: true },
    airlinerEmirates: { file: "models/airliner-emirates.glb", length: 31.5, autoOrient: true, lift: 0, smooth: true, gearFromWheels: true },
    speedboat: { file: "models/speedboat.glb", length: 9.6,  yaw: Math.PI, lift: -0.67, smooth: true },
    yacht:     { file: "models/yacht.glb",     length: 52.0, yaw: Math.PI, lift: -3.5, smooth: true },
    // v235: THE SPACE SHUTTLE's two files (scripts/build_models.js, shuttle.js). `raw`: the file is already in its own
    // metres and frame, built to be put together -- the orbiter seated on the stack at TUNE.shuttle.seat -- so it is
    // scaled WHOLE by length / raw (the source orbiter's 37.98 m) and nothing is moved, turned or recentred; its named
    // nodes (doorL, doorR, tank, srbL, srbR) are kept. `length` is the ORBITER's in both rows: one scale for the two
    // files, 1.6 x the real one -- the stack 88 m tall beside the launch site's 140 m tower. `lazy`: fetched the first
    // time he picks the shuttle, never at load (the game's random stream and the iPad's start do not pay for it);
    // `forVehicle`: the vehicle rebuilt when it lands.
    shuttleOrbiter: { file: "models/shuttle-orbiter.glb", length: 60.77, raw: 37.98, lazy: true, forVehicle: "shuttle" },
    shuttleStack:   { file: "models/shuttle-stack.glb",   length: 60.77, raw: 37.98, lazy: true, forVehicle: "shuttle" },
  },

  // ---- The afterburner (js/models.js). The fighter's nozzle is found by
  // geometry -- the rearmost point on the model's own centreline -- and this is
  // what gets built on it. Everything is additive and there is no bloom: the
  // brightness has to come from the layers themselves.
  //
  // `idle` is why it is never fully out. A jet sitting on the deck with a cold
  // black hole where its engine should be reads as broken rather than parked.
  burner: {
    // How close to the centreline a vertex must be to count as the engine. This
    // has to be TIGHT. At 0.22 it admitted the horizontal stabilators, which
    // reach 1.6 m further aft than the nozzle does, and the burner came out
    // glowing on the tailplane root instead of the exhaust. Nothing on this
    // model's true centreline goes past the nozzle, so the narrow window is
    // what makes the test mean anything.
    axisFrac: 0.075,
    // The mouth is measured from a THIN ring right at the back. Taking a deeper
    // slice measured the rear fuselage instead of the exhaust and came back with
    // a nozzle three times its real size.
    lipFrac: 0.008,             // how far ahead of the rearmost point the ring reaches
    mouthFrac: 0.06,            // and how far off-axis it may spread
    color: 0xffb43a, coreColor: 0xbfe8ff, diamondColor: 0xf2f4f7,
    // Nested cones, widest and faintest on the outside. Radii and lengths are
    // multiples of the measured nozzle, so this works on any nozzle it finds.
    layers: [
      { r: 1.25, len: 7.6, opacity: 0.20, color: 0xff7a1a },
      { r: 0.92, len: 5.2, opacity: 0.30, color: 0xffb43a },
      { r: 0.62, len: 3.2, opacity: 0.42, color: 0xffd23e },
    ],
    coreR: 0.44, coreLen: 1.9, coreOpacity: 0.85,
    diamonds: 3, diamondR: 0.26, diamondOpacity: 0.40,
    glow: 4.2, glowOpacity: 0.75,
    idle: 0.30,                 // the floor it never drops below in the air
    response: 4.5,              // how fast it spools up and down
    flicker: 0.16,
  },

  // ---- The highway (js/highway.js). One continuous divided road from the New
  // York airport to the California airport, built from a spline through control
  // points chosen so it passes the things he already knows: out over the harbour
  // on a bridge, past the mid-route city, along the lake shore, across the
  // plains beside the freight train, through the mountains in a tunnel, over the
  // canyon on a long bridge, down the desert and into the coast city.
  //
  // Bridges and tunnels are NOT authored. The height profile is smoothed the way
  // a real road is graded, and wherever the graded road ends up well above the
  // ground it becomes a bridge on piers, and wherever the ground ends up well
  // above the road it becomes a tunnel. Move a control point and the structures
  // follow.
  highway: {
    // [z, x], New York (+z) to California (-z)
    // Every one of these was checked against the solids already in the world:
    // the first draft ran straight through the farm silo, the plains silo and
    // the New York apron furniture. The harness now asserts the clearance.
    // v129: and both ENDS ran over an airport -- New York's first 500 m along
    // its taxiway and apron, California's along its apron's edge
    // (roadCrossings, streets.js). They now pass outside the terminal side.
    route: [
      [6200, 330], [5900, 328], [5500, 322], [5100, 285], [4200, 380], [3300, 150], [2400, 250],
      [1800, 330], [900, 360], [0, 300], [-1080, 250], [-1500, 240], [-2400, 200],
      [-3330, 120], [-3800, 60], [-4520, -170], [-4920, -250], [-5400, -330], [-6200, -330],
    ],
    step: 40,                    // metres between centreline samples
    laneW: 7.5, lanes: 2,        // two lanes each way
    medianW: 6, shoulder: 2.5,
    grade: 26,                   // samples in the height-smoothing window
    maxSlope: 0.045,             // 4.5%%: steep enough to feel like a road, shallow
                                 // enough to cut through the mountain instead of climbing it
    clearance: 2.5,              // road sits this far above the ground it follows
    deckMin: 11,                 // and this far above the water on a bridge
    bridgeAt: 6, tunnelAt: 9,    // height differences that make a bridge or a tunnel
    pierEvery: 3, pierW: 5,
    railH: 1.2, railT: 0.5,
    // TWIN BORES, one per carriageway. A single tube wide enough for a divided
    // highway is 52 m across and its crown stands 37 m over the road -- taller
    // than the mountain it is supposed to be inside, so it came out of the
    // hillside like a pipe. Two 12 m bores need 17 m of cover and fit under
    // nearly the whole run.
    // 10.5 clears a 17.5 m carriageway with the pair standing 1.25 m apart, so
    // the headwall has a real centre pier between the two arches.
    tunnelR: 10.5, tunnelSeg: 2,
    // The bore is cut out of the heightfield and a lid laid back over the cut.
    // `boreCut` clears the tube, `boreBlend` is how far the cut feathers back
    // into the hillside, and the lid overhangs the feather by `boreLidOver` so
    // there is no seam where its triangles meet the terrain chunk's.
    // The cut is FULL DEPTH to `boreCut` and only then feathers. The lining is
    // opaque, so anything outside it is invisible from in there -- but a terrain
    // triangle can only be outside it if BOTH its ends are, and the terrain mesh
    // has a 13 m vertex spacing. So the full-depth part has to reach a good cell
    // past the outside of the bores (23.75 m) or a single triangle spans the
    // lining and slices through it, which is what put wedges of hillside inside
    // the tunnel.
    boreCut: 38, boreBlend: 58, boreLidOver: 16, boreLidLift: 0.3, boreLidStep: 9,
    portalW: 9, portalT: 5, portalRise: 11, portalLamps: 4,
    boreLampEvery: 3,            // crown lamps, every N centreline samples
    // Exits: s is 0..1 along the road. `icon` picks the board silhouette.
    exits: [
      { s: 0.10, side: 1, icon: "plane", to: "nyAirport" },
      { s: 0.22, side: -1, icon: "tower", to: "demolition" },
      { s: 0.38, side: 1, icon: "wave", to: "lake" },
      { s: 0.55, side: -1, icon: "tower", to: "midPlains", charge: true },
      { s: 0.72, side: 1, icon: "wave", to: "desert", charge: true },
      { s: 0.90, side: -1, icon: "plane", to: "caAirport" },
    ],
    // Nothing streamed -- tree, town building or landmark -- stands within
    // `clearHalf` of any carriageway, spur or ramp. The road half-width is about
    // 24 m, so this leaves a verge you can see across rather than a hedge.
    clearHalf: 72,
    clearCell: 128,              // the corridor index's bucket size
    clearMaxExtra: 200,          // the widest extra clearance any caller may ask for
    // the motorway's two ends are turnarounds (car.js): the speed comes off over
    // `zone` metres, and `turnAt` from the end lane-keep takes him round on to
    // the other carriageway, aiming `back` metres behind him
    endTurn: { zone: 260, turnAt: 30, speed: 7, brake: 14, back: 40 },
    spurLen: 320, spurW: 16, spurCapture: 3.2,   // spur capture radius, in road widths
    spurDescend: 0.55,           // fraction of the spur spent coming down from the deck to
                                 // the ground. Without it the blend is smoothstep(0, undefined)
                                 // and every road vertex becomes NaN.
    boardH: 16, boardW: 22,
    charge: { stalls: 4, canopyW: 34, canopyD: 22, canopyH: 9, pulse: 2.2, seconds: 10 },
    interchange: { at: [0.16, 0.78], ramps: 4, r: 150, rise: 26, deckT: 2.2, pillarR: 3.4, clear: 9 },
                                 // `clear`: a ramp never comes down to road level.
                                 // Its loop is centred ON the carriageway, so ends
                                 // at deck height laid a 14 m concrete strip and a
                                 // 1.2 m guardrail straight across the lane.
                                 // NOT 0.045/0.955. The road starts beside the
                                 // runway, so four and a half percent along it is
                                 // still inside the runway's own length -- and a
                                 // 150 m ramp loop centred there put concrete
                                 // pillars up to fifteen metres tall on the
                                 // centreline, with a ramp deck two and a half
                                 // metres over it. These sites clear the runways
                                 // AND the ring corridor beyond each end -- a
                                 // 150 m ramp loop reaches the centreline from a
                                 // long way off, and the approach is as much his
                                 // road as the runway is.
    traffic: { count: 70, range: 1800, keepOut: 260, follow: 90, speed: [49, 64], truckEvery: 4, respawn: 2.5,
               // the car AHEAD of him in his lane yields: from yieldReach it moves
               // over if it can and speeds up, and by yieldMatch it runs faster than he does
               yieldReach: 160, yieldMatch: 45, laneChange: 1.4,
               leadT: 1.0,   // ... and "his lane" is where he is AND where he is going, this far on (v168)
               // a car closer than keepBack behind him drops back, dropBack m/s per metre short
               keepBack: 25, dropBack: 1.2 },
                                 // above TUNE.car.cruise on purpose: lane-keep with no
                                 // steering must never rear-end its own lane
  },

  // ---- The city streets (js/streets.js): both block cities, driveable.
  city: {
    hashCell: 64,                // the street lookup's bucket
    wideHalf: 10,                // a street this half-wide has two lanes and parking
    laneWide: 3.75, laneNarrow: 3.5,   // lane centres from the centreline: wide / narrow street
    capture: 8,                  // this far past a street's kerb he is still "on" it
    offStreetReach: 45,          // ... and from this far off one (the square) it is still the road that pulls him back
    endSlack: 14,                // ... and this far past its end, while he crosses the junction
    headPenalty: 18,             // metres a road loses for pointing across him
    straightDeg: 30,             // an arm within this of dead ahead is "straight on"
    edgePad: 3,                  // a street is dropped if a solid comes this close to its lanes
    // THE CORNER ASSIST, speed-only (see streets.js and CLAUDE.md). Weaken it as
    // he gets better at corners: a smaller dist, a lower brake, a higher speed.
    approach: 150,               // a full steer held this close to a junction (or anywhere in the block
                                 // leading to it) is the turn there; the assist brakes only as it needs to
    approachCos: 0.95,           // he is driving along the street (not pointing off it) inside this of its line (18 deg)
    commitIn: 4,                 // ... and it is committed this far into the junction; short of it, letting go is straight on
    cornerSpeed: 6.5,            // the speed it lets him take the corner at: the car turns on
                                 // an 8 m circle here, inside turnR with room for lag
    lateBrake: 140,              // a turn held too late for cornerBrake: as hard as the corner needs, up to this
    cornerBrake: 60,             // how hard it sheds speed on the approach (m/s^2): from the
                                 // window's edge it can take a corner from up to the 1.4 step
    uturnSpeed: 3.2,             // a turnaround at a dead end
    rejoinSpeed: 8, rejoinCos: 0.8,   // hands-off back on to a street from off it, across its line
    rejoinAlong: 13,             // ... and along it, over the parked cars: under TUNE.car.crashSpeed
    giveBackTime: 2.4, giveBackAccel: 16,   // and how fast it hands the speed back after
    turnR: 11,                   // the fillet a corner is driven on
    forcedMargin: 22,            // hands-off: brake this much earlier than the physics needs
    turnAhead: 6, turnLook: 0.8,   // lane-keep's aim round a corner (along a street it aims as on the motorway)
    pursuitGain: 1.15,           // on a street lane-keep is pure pursuit; a touch over 1 takes up the steer lag
    pathIn: 70, pathOut: 60, exitSlack: 3,
    handoff: 60,                 // within this of the grid a city spur is the planner's
    linkLift: 1.2,               // a link road rides this far above the ground it follows
    signalEvery: [3, 3],         // signals at every third avenue by every third street
    mastOut: 2.2,                // a signal mast stands this far onto the pavement
    zebraGap: 1.0, zebraLen: 3.2, zebraW: 0.6,
    kerbW: 0.45, kerbH: 0.12, kerbStep: 6,
    parkEvery: 9.5, parkedPct: 55, parkOut: 1.7, parkClear: 9, parkedDrawn: 220, parkedRange: 360,
    reassembleReach: 160,
    // A crash comes back on the road he was on, where it happened: only out of a
    // junction's box (the cross street's half-width and this), and never on the
    // motorway end of a city ramp (this far back from the carriageway's centre).
    reassembleClear: 3, reassembleRampEnd: 60,
    levelTol: 5,                 // a raised road more than this above or below him is not his road
    levelCatch: 2.5,             // ... and one he is not on already must be within this to pick him up
    // THE WAYS IN AND OUT (streets.js, stBuildRamps). A ramp is a one-lane road
    // `halfW` each side of its middle; it leaves the kerb over `taperLen`, and a
    // flyover sweeps over the motorway on `sweepR` -- a circle the car follows at
    // the top speed step -- climbing at no more than `grade` to stand `clear`
    // over whatever it crosses (a lorry is 4.5 m).
    ramp: {
      halfW: 10, step: 8, ease: 90, joinClear: 60, taperLen: 90, k: 110, sweepR: 150, sweepOut: 45, farTaper: 140, leaveStraight: 40, outLand: 36, outTaper: 120, runOut: 90, mergeDeg: 20,
      mergeZone: 150,
      spanMax: 260,            // two crossings closer than this are one deck: it does not dip between them
      gradeLimit: 0.09,        // no way in or out is steeper than this anywhere (city_checks.js)          // round a merge two ramps share they CONVERGE: there they meet level, not over each other
      leave: 120, flat: 25, flatJunction: 12, grade: 0.045, gradeMax: 0.065, clear: 7.6, sag: 1.5, deckT: 1.4, parapet: 1.1, pierEvery: 28,
      // the approach: the lane painted from the gantry to where the ramp leaves,
      // and the first stretch of the ramp with it
      laneColor: 0x2b4fb0, paintOn: 160, arrowEvery: 34, arrowLen: 9, arrowW: 3.4, arrowLean: 22,
      // the gantry: across the whole road, `gantryBack` before the ramp leaves
      // the ramp assist (speed-only): the car's own turn rate, a margin under it,
      // and how hard it may slow for a bend ahead
      safeMargin: 0.85, safeBrake: 22,
      holdReach: 30,             // a chosen ramp he is on holds him this far from its middle while he swings over
      chooseEarly: 420,          // a held right this far before the gantry already means that ramp: he sees it from 300 m+
      gantryBack: 170, gantryOut: 5, beamY: 9.5, panelW: 20, panelH: 13, iconScale: 1.7,
      panelColor: 0x1c4f9c, lampColor: 0xfff2c4,
    },
    trailStep: 4, trailMax: 220,
    wake: 700,                   // his distance from a city's edge at which it comes alive
    fountain: { r: 7, jetH: 8, splashCool: 1.6 },
    // New York's bridge: up from the north-east corner, along the deck, round
    // at the far end. California's boulevard: downtown to the coast road.
    bridge: { from: [-76, 4427], halfW: 9, endBack: 30 },
    boulevard: { from: [506, -5542], toZ: -6641, halfW: 10 },
    ny: { manholes: 9, steamEvery: 0.45, steamRange: 260 },
    traffic: {
      count: 64, range: 620, keepOut: 110, speed: [11, 17], accel: 5, brake: 11,
      turnSpeed: 6.5, decide: 45, straightP: 0.6, stopGap: 2.5, lineBack: 0.6, queueGap: 9, bumperStop: 1.4,
      boxBack: 0.5,              // over its line with no room past the box, it holds its nose this far short of it
      boxR: 12, yieldT: 3.2, resHold: 2.6, respawn: 2.5, parkedBack: 6,
      spawnClear: 26,            // a car is placed at least this far from either end of its street
      spawnBehind: 60,           // ...and never this close in front of a car coming along its lane or turning into it
      // the three promises (streets.js): ahead of him in his lane it outruns him
      // from yieldReach, faster than he is by yieldMatch; behind, it holds his speed
      yieldReach: 150, yieldMatch: 40, yieldAccel: 60, follow: 70,
      shed: 30,                  // how fast a car sheds the speed it only had to outrun him
      behindMargin: 15,          // a car more than this behind him on the ground is not 'ahead of him in his lane'
      chainT: 4.5,               // how many seconds of his road ahead the promises look along
      closeT: 1.6, closeGap: 18, // this close ahead of him it keeps ahead even when he is slow
      claimT: 11,                // how far ahead (in seconds of him) a junction is his to claim
      guardT: 1.2, guardGap: 14, guardLat: 4.5,   // the net: in front of him, this close, this wide
      turnClearT: 4,             // a turning car needs this much longer to clear a junction
    },
  },

  // ---- The car (js/car.js). A stealth-grey electric SUV: the silhouette, the
  // paint, the glass roof and the light bar, and nothing else -- no badge, no
  // wordmark, same rule as the airline liveries.
  car: {
    cruise: 46,                  // set from the road length for a ~4.5 minute crossing
    accel: 11, brake: 16, offRoadMax: 0.45,
    boost: 1.5, boostTime: 2.2,  // drag up: an EV's instant shove
    steerRate: 34,               // degrees per second at full lock, at cruise
    // 5, and not faster. A quicker actuator measured 17 ms to visible yaw instead
    // of 33, which is one frame against two and nothing he can feel -- and it
    // made the hands-off lane-keep overshoot enough to be captured by the lake
    // spur and driven into the lake. Both numbers beat the 100 ms the response
    // needs to hit; only one of them keeps a coast-to-coast crossing clean.
    steerAccel: 5,
    // Lane keep: the whole point. He holds a finger down and the car drives
    // itself coast to coast; steering overrides it, and letting go hands it back.
    // Pure pursuit, not closest-point. A proportional controller on the nearest
    // point lags on every curve, and on this road the lag grew past a lane width
    // and walked him across the median. Aiming at a point a second and a half
    // ahead, on the lane he is nearest, holds the line through anything.
    // THE ASSIST YIELDS ON A TIMER, NOT ON A THRESHOLD. `override: 0.75` meant a
    // light steer was outvoted by the road -- at 30% of stick he asked for 10
    // degrees a second and the car turned the OTHER WAY, and at 50% he lost
    // three quarters of it. That is the "unresponsive, fighting me" feel, and it
    // is not the steering: raw response was already 33 ms and a lane change in
    // under a second. So the moment he steers at all the assist fades out over
    // `yieldIn` and stays out; it only comes back `holdOff` after he lets go.
    laneKeep: { lookAhead: 1.5, minAhead: 30, gain: 3.4, offRoadGain: 1.4,
                yieldIn: 0.15, holdOff: 0.5, fadeBack: 0.45 },
                                 // out in 0.15 s, then held out for 0.5 s after
                                 // he lets go, then back over 0.45 s
    deadzone: 0.06,              // small: past this he has proportional authority at once
    // THE ONE STEERING RULE (car.js): below this fraction of the drag range the
    // stick is not steering at all -- lane-keep holds the lane, straight on --
    // and at or past it it is, and held on an approach it is the turn he takes.
    fullSteer: 0.7,
    liftGrace: 0.4,              // a finger off the glass this briefly has not let go of a turn
    centreBelow: 0.3,            // a turn done is spent until the stick is back under this (or lifted)
    relatchFor: 1.0,             // after a lift under liftGrace, this long to find the drag again: the hold stands
    // The car gets its own drag range, because the aeroplanes' is tuned with him
    // and is not to be touched. Measured against the WIDTH, which is the
    // dimension his thumb actually travels: the shared one is a fraction of
    // min(w,h), and in portrait that is the width, so full lock took 42% of the
    // screen. This is 26% of it, in both orientations.
    dragRangeX: 0.26,
    // A car turns TIGHTER slowly, not looser. The old grip curve halved the rate
    // below 16 m/s, which is backwards for the two places he needs it -- junctions
    // and exits. `rollAt` is the only thing left of it: a stopped car does not
    // steer, because it is not rolling.
    lowSpeedTurn: 1.45, rollAt: 2.5,
    onRoadHalf: 24,              // this far from the centreline still counts as on the road
    mergeLook: 260,              // the last this-many metres of a way on: traffic makes room for him
    laneClear: 16,               // taking a chosen exit, he moves over only with no car within this, alongside
    // Leaving the road must be a slope, not a cliff, and a step in the deck must
    // be taken at once. He drove underground without all three of these.
    shoulderBlend: 26,           // metres of ramp between the deck and the ground
    suspension: 7,               // how fast he settles when the ground falls away
    settleMax: 1.2,              // a drop bigger than this is a step, not a crest
    railAt: 4,                   // a deck this high above the ground has a rail that holds him
    crashSpeed: 18,              // below this a contact is a bump, not a bang
    railReach: 8,                // the guardrail holds him within this of a raised road's edge
    // OFF THE ROAD, the pull-back aims at the nearest road IN FRONT of him (car.js,
    // carRejoinTarget): a city street ahead beats the motorway behind. A road
    // counts as ahead inside `cone` (cosine) of his nose; a point off to the side
    // costs `turnCost` times its distance more; nothing past `reach` counts, and
    // with nothing ahead the nearest road is the answer, as it always was. Within
    // `near` of it the ordinary lane-keep has him. Re-picked every `every`
    // seconds, and a new pick must beat the old by `stick` to replace it.
    rejoin: { cone: 0.5, turnCost: 1.5, reach: 1500, near: 40, every: 0.25, stick: 1.25, sample: 15,
              far: 2500 },       // v198: nothing ahead and the motorway this far off (London): the nearest road there is
    // A bang off-road comes back where it happened, this far back from the wall,
    // bounced off it -- the same rule as everything else, not the motorway.
    reassembleBack: 7,
    crashDebounce: 0.9,          // seconds of GAME time between bangs, driven by the frame
    bodyL: 9.2, bodyW: 4.2, bodyH: 2.6,
    camChase: [17, 6.5], camLag: 5,
    // the chase camera comes in along its line to him (from this high on him) to stay
    // this far clear of these (v163: never inside a building on a corner)
    camClear: { eye: 1.6, r: 0.8, headNear: 2, kinds: ["building", "wall"] },
    // The cartoon on the centre screen: a paper plane flying a figure of eight.
    // A figure of eight closes on itself, so the loop has no seam to jump at.
    screenPlay: { loop: 5.5, trail: 14, trailStep: 0.010, every: 3 },
    // The driver's seat, as fractions of the body's OWN measured height -- the
    // imported body is 3.18 m tall where the built box was 2.6, so anchoring
    // these to a constant put his eye in the headlining and the screen level
    // with it. A real driver's eye is about 0.72 of the roof, the centre screen
    // a little below that.
    eyeFrac: 0.72,
    // The cabin the imported body does not have (js/car.js). Metres above the
    // road and forward of the car's origin, with -Z forward, measured against
    // the real body: it is 3.18 m tall here, so a driver's eye lands at 2.28
    // and the dash shelf just under two.
    cabin: {
      halfWidth: 1.92, dashTop: 1.72, roof: 3.00, floor: 1.02,
      seatX: -0.85,                // he sits this far off centre
      // centre screen, lying back on the dash with its top under the dash line from his eye (v198:
      // standing up it hid the right of the road -- the oncoming lane where traffic keeps left)
      screen: [-0.18, 1.88, -1.75], screenTilt: -1.15,
      wheelTurn: 2.4,              // the wheel turns further than the road wheels, as a real one does
    },
    wheelR: 0.95,             // fallback only: the imported body measures its own
    wheelLock: 26,            // degrees the front wheels visibly turn at full stick
    tyreGain: 0.05, windGain: 0.06,
    // Speed steps. The top one is a genuine 85 km/h-feeling run and the lane
    // keep still holds it: `laneKeep.lookAhead` is a TIME, so the aim point
    // slides further ahead as he speeds up and the pursuit stays stable. The
    // burst multiplies on top of whichever step he is on, so drag-up is still
    // a shove at every speed.
    speedSteps: [0.55, 0.78, 1.0, 1.4, 1.85],
    // ---- the horn (js/car.js).
    //
    // The car's drag-up is already the burst, so the horn takes the contextual
    // slot the car has never used. Two notes, because a two-tone is what a car
    // says and one note is what a lorry says. Tap plays the pair once; holding
    // sustains the second note for as long as he holds it, which is the whole
    // joy of a horn and the reason it is press-and-hold rather than a toggle.
    horn: {
      // A compact EV, not a bus: two clean tones a major third apart, high, with
      // nothing underneath them. The old pair were sawtooths at 370 and 294 --
      // every harmonic and a fat low fundamental -- on an 80 ms swell.
      hz: [400, 500], bite: 0.16, highpass: 330,
      tap: 0.4, attack: 0.008, release: 0.05,
      gain: 0.13, sustainMax: 4.0, // it cannot be held down forever
      // Who answers, and how far away they can hear it.
      trafficRange: 220, trafficChance: 0.45, trafficDelay: [0.35, 0.9],
      seaRange: 2600,             // the yacht and the cruise ship, from the harbour spur
      seaDelay: 1.1,
      replyCooldown: 2.4,         // one answer per honk, not a chorus
      // Honking on the approach starts the drawbridge's bells and beacons early.
      // It never opens the bridge by itself and never skips the wind-up: it only
      // brings the wind-up forward, so a honk is answered and nothing is skipped.
      bridgeRange: 620,
    },
  },

  // ---- v159: THE CORVETTE'S ROCKET BOOSTER (corvette.js). The Corvette drives AS the
  // car -- every number above is its own -- and its drag-up, the burst on every other
  // car, is the booster: held, it burns for as long as he holds it. Nothing runs out.
  corvette: {
    // Lit past `pitch` of drag up, out only under `release` (a wobbling finger is one
    // burn, one whoosh). While it burns, going straight along the motorway, he is
    // driven at `over` times the TOP speed step's speed whatever step he is on -- well
    // above the top step's -- at `accel` m/s^2; through a turn he holds, on a way on or
    // off and in the cities at the top step's own (corvette.js, cvStraight). Everything
    // that slows him still does: the corner assist's cap, the motorway's end-turn, off-road.
    // `aheadMax`: lane-keep's aim reaches no further than the top step's own (car.js,
    // carAimAhead) -- 1.5 s at 128 m/s cut the motorway's curves and crossed the median.
    // `shed`: while it burns, speed over what it drives him at comes off this hard -- a
    // turn he takes drops it to the top step's (corvette.js, cvStraight).
    // `alignTol`: its full speed only within this (radians) of lane-keep's aim -- lined up.
    booster: { pitch: 0.45, release: 0.2, over: 1.5, accel: 30, rate: 6, fade: 2.5, aheadMax: 128, shed: 40, alignTol: 0.12 },
    // IN A CITY (v160, corvette.js cvCitySpeed): `over` times his own step's speed along a
    // grid street, brought back down to that step's speed `margin` m short of every
    // junction braking at `shed` (m/s^2) -- so he meets each one as the car does -- and
    // given back past it at `accel`.
    city: { over: 1.6, shed: 35, margin: 30, accel: 22 },
    // The flames, out of the four tail pipes: a white-blue core, a yellow middle and a
    // long orange tail, each [radius, length at a standstill], every length growing by
    // `perV` of itself per m/s up to `grow`; a flicker of `flicker` of the length at
    // `hz`. A glow at the pipes, one over the plume and one lying on the road behind.
    flame: { core: [0.24, 1.5], mid: [0.4, 2.8], tail: [0.58, 4.2], perV: 0.012, grow: 2.6, flicker: 0.12, hz: 23,
             coreColor: 0xd8ecff, midColor: 0xffd23e, tailColor: 0xff7a1a,
             // (the glows are camera-facing squares at pipe height: any bigger than twice that
             // and the road cuts them off in a straight line across the tarmac)
             nozzle: 1.4, plume: 1.6, road: [7, 18], roadOpacity: 0.6 },
    // A few sparks off the tail: born at `rate` a second at full burn, thrown back at
    // `speed` m/s (his own speed carried by `carry`), spread `spread`, falling at `gravity`.
    sparks: { count: 36, rate: 45, life: [0.25, 0.5], speed: [8, 16], carry: 0.7, spread: 3.5, gravity: 14, size: 0.55 },
    // How fast it FEELS: the chase camera drops back by `back` and up by `up` (fractions
    // of where it sits), and the view widens by `fov` degrees, all eased at `rate`. And
    // it keeps up: the camera's lag is a time, so at 128 m/s it trailed 25 m further
    // and the car and its flames were a dot -- it follows `lag` times as tightly.
    cam: { back: 0.12, up: 0.1, fov: 10, rate: 3, lag: 2.3 },
    // Its voice, over the engine: a sawtooth roar at `hz`, rising by `rise` of itself
    // with the burn, and a whoosh as it lights.
    roar: { hz: 52, rise: 0.5, gain: 0.2, whoosh: { dur: 0.6, freq: 420, peak: 0.4 } },
    // The rear-view mirror that shows the flames from the seat (the cabin's own is on
    // the car's middle, off a portrait screen): `inboard` of his eye, `drop` under the
    // roof, at `z` (metres, -Z ahead), tipped down `tilt` toward him; the glass w x h.
    // (v178) It is a mirror, not a lamp: the glass gives back `glass` of what it shows,
    // and its flames are painted `fade` of the way to a deep `ember` red -- still fire
    // (toward the grey road they went olive), never the brightest or most vivid thing
    // in the seat (corvette_checks k).
    mirror: { w: 0.34, h: 0.09, inboard: 0.14, drop: -0.24, z: -1.0, tilt: -0.12, glass: 0.68, fade: 0.5, ember: [100, 45, 35], darkest: 0.25, dusk: 0.45, duskSky: 0.5, duskGlass: 0.62 },   // (v182 darkest: the ground in the glass at its dimmest, of its daytime shade; v267 dusk, duskSky: its ground and sky at the full dusk under the look, of their day shade; duskGlass: the whole glass, flames too -- corvette.js cvMirror, cvMirrorLit)
  },

  // ---- The palette. Every colour in the game snaps to one of these unless it
  // is a livery (airliners keep their own) or a signal lamp. This is not a new
  // scheme -- each one was already the dominant value for its role; the job was
  // pulling 238 near-duplicate literals down onto them, so a dome and the dune
  // behind it are no longer two different greys that were never meant to differ.
  palette: {
    white:    0xf2f4f7, steel:  0xc9ced6, grey:      0x8a93a0, slate: 0x3c4350,
    ink:      0x1f2328, night:  0x2f3a48, concrete:  0x9a9ea6,
    grassMid: 0x67a34e, grassHigh: 0xa8a06b, sand: 0xd9c27e,
    rust:     0xb5522e, warning: 0xffd23e, gold:     0xd4a72c,
    fire:     0xff7a1a, flame:  0xffb43a, red:       0xe0483e,
    green:    0x36c46a, teal: 0x20a39e, cyan:   0x5ff1ff, blue:      0x2b4fb0, sea: 0x2f74b8,
  },

  // ---- The sea (js/scene.js). One quad, and a scrolling normal map doing all
  // the work: real ripple geometry over 8000 units would cost more than the rest
  // of the polish put together.
  water: {
    color: 0x2f74b8, specular: 0x8fc4e8, shininess: 70,
    bump: 3.2,                  // how steep the generated wave normals are
    repeat: 60,                 // tiles across the 8000-unit quad
    tileWorld: 8000 / 60,       // world size of one tile: the anchor maths needs it
    // Ripple strength has to fall off with height or the sea turns into white
    // static from altitude: every micro-facet catches the sun and the whole lot
    // reads as noise. Near the deck it is water; from a mile up it is a smooth
    // sheet with one broad sun path on it, which is what it looks like.
    normalScale: 0.5, normalFade: [70, 700],
    anisotropy: 4,              // the horizon crawls with moire without it
    driftX: 0.010, driftY: 0.006,
    foamBand: 1.1,              // how far above the waterline the foam colour reaches
    foamColor: 0xf2f4f7,
  },

  // ---- (v259) The new look's materials, shadow and water (js/lookmat.js). THE SEA IS LIVE in his game (`live`
  // below); the rest is `?look=new` only. Four parts, each with its own off switch (`on: false` gives that part back as the look had it
  // before, at once, in the running game), should the iPad struggle; `on` is all four.
  lookMat: {
    on: true,
    // WHAT IS LIVE IN HIS GAME (no param). The parent: ship each piece when it passes. Only the sea so far; the
    // rest stays behind `?look=new` until it has passed too. `?look=old` in the address is his game with none of it.
    live: { on: false, water: true, tone: false, env: false, veh: false, shadow: false },   // (v271) on: false -- his game is ?look=old's again (the parent); ?look=v265 still has the sea
    // 1. the film curve, on LIT surfaces only (unlit things -- rings, lamps, glows, paint -- and the sky are never
    // tone-mapped: scene.js). The palette is authored in display space, so the curve works there too: below `knee`
    // a colour is left exactly as it is; above, it rolls off to 1 instead of clipping (a white wing in full sun keeps
    // its shading). `whiten`: how far a clipping colour goes to white (0 keeps its hue, 1 per channel, as film does).
    // `hot`: between these brightnesses (1 is white) it goes all the way: a glint of the sun on paint is white, not
    // a paler red. `contrast`: a gentle S; `sat`: saturation. exposure 1 / contrast 0 / sat 1: mid-tones are the palette's own.
    tone: { on: true, exposure: 1.0, knee: 0.85, whiten: 0.35, hot: [0.95, 1.8], contrast: 0.10, sat: 1.06 },
    // 2. the environment: one small map of the look sky's own colours (the dome's gradient, the sun's glow, the
    // ground's bounce below), remade only when the time of day, the weather or space moves by `step` (never more often
    // than every `minFrames` frames). It lights every standard material in the scene (the GLB bodies), and his
    // vehicle's built materials are moved to standard ones by `veh`.
    env: {
      on: true,
      step: 0.1, minFrames: 30,
      diffuse: 0.12,                         // the share of the map's own ambient light kept (the hemisphere fill is the game's ambient)
      ground: 0x8a93a0, groundAmt: 0.55,     // below the horizon: the palette's grey, dimmed (a runway's bounce)
      sun: 36, sunExp: 70,                   // the sun in the map: this many times its glow colour, this tight (HDR, wide as a softbox: the paint's hot spot)
      glow: 0.55, glowExp: 6,                // ... and its wide glow
      sigma: 0.03,                           // the map's own blur
    },
    // his vehicle's materials, by what the colour is (TUNE.palette names; the colour itself is never changed):
    // rough / metal / env are MeshStandardMaterial's roughness, metalness and envMapIntensity
    veh: {
      on: true,
      glass: { colors: [0xbfeaff, 0x1b2430, 0x2f74b8], rough: 0.12, metal: 0.55, env: 1.5 },   // (and anything transparent)
      tyre:  { below: 0.2, rough: 0.92, metal: 0.0, env: 0.35 },                              // darker than this luminance: rubber, struts
      metal: { colors: [0xc9ced6, 0x8a93a0, 0xb8bec9], rough: 0.32, metal: 0.8, env: 1.0 },   // steel, grey: trim
      paint: { rough: 0.14, metal: 0.06, env: 1.6 },                                          // everything else: glossy paint
      // the GLB bodies' own (already standard) materials: the environment's strength, and by the material's NAME in
      // the file a class above (the car's body was built matte, roughness 0.44: paint); the rest keep their own
      glbEnv: 1.0, glb: { body: "paint", paint: "paint", glass: "glass", window: "glass" },
    },
    // 3. the one real shadow, on HIM: the game's own shadow light and map (scene.js; TUNE.light.shadow's size and
    // bias), its box centred on his vehicle and sized to it -- `fit` times the body's radius, held in [min, max] m
    // (half-width) -- so the map's 1024 texels are spent on him and what stands next to him.
    shadow: { on: true, fit: 3.2, min: 30, max: 64, rate: 2.5, soft: 2.4, farPad: 60, maxAgl: 400 },
    // 4. the sea: the same one quad at the same height (nothing is displaced: the water is `terrainEff < seaLevelAt`,
    // as ever), its shading replaced. Three trains of ripple (the sea's own normal map at three sizes, each drifting
    // its own way with the game's clock), the look sky mirrored by the angle (fresnel), the sun's glitter, the bed
    // showing through in the shallows, foam where it meets the land, a wake behind his boat.
    water: {
      on: true,
      deep: 0x1f5a9e, shallow: 0x3fb6c8,           // the open sea (the palette's sea, a shade deeper) and the shallows
      waves: [[53, 0.9, 0.35, 1.0, 0], [19, -1.3, 0.8, 0.7, 37], [6.1, 0.6, -1.7, 0.45, 71]],   // [metres per tile, drift x, drift z (m/s), strength, its angle (deg): no two on one grid]
      // the ripple's tile: crossed swells [cycles across x, cycles across y, height, phase] (whole cycles: it wraps),
      // `swellRes` texels a side; `slope`: its steepest slope as the shader reads it
      swell: [[1, 2, 0.50, 0.3], [3, 1, 0.38, 2.1], [2, 3, 0.30, 4.0], [4, -1, 0.20, 1.1], [1, -5, 0.16, 5.0], [5, 3, 0.12, 2.9], [-3, 6, 0.08, 0.6]],
      swellRes: 256, slope: 0.8,
      trainFar: [9, 30],                           // the two smaller trains ease out between these many of their own tiles from the eye
      ripple: 0.55,                                // how steep the summed ripple is, near the surface
      rippleFar: [120, 1000],                      // ... easing to `rippleFarAmt` between these distances from the eye
      rippleFarAmt: 0.12,
      f0: 0.04, fresnelPow: 5, reflect: 0.9,       // the mirror: straight down, the curve, and its most
      glitter: 0.8, glitterExp: 70, sunPath: 0.35, sunPathExp: 24,   // the sun: its tight glitter and the broad path under it
      // the shore: how far out from the land a point of the sea is, baked from terrainEff into one small texture
      // round him (`size` m across, `res` texels, `rows` of it a frame; rebaked when he has moved `move` m). Each
      // texel is the bed's depth held to +-`range` m, then blurred over `blur` texels each way: so the field runs
      // from land to open water over about `reach` m whatever the bank's slope (a steep bank's own depth gave a foam
      // line too thin to see).
      shore: { size: 2048, res: 256, rows: 12, move: 320, jump: 0.4, range: 2.5, blur: 2, reach: 26 },   // `jump`: moved this share of `size` at once (a spawn): baked whole, that frame
      shallowWidth: 22,                            // the bed shows through this far out from the land (m)
      foamWidth: 6, foam: 0.92,                    // foam from the waterline this far out, at most this opaque
      lap: [5.5, 0.22, 0.5],                       // the lapping bands: metres between them, how fast they run in (bands per second), strength
      crest: 0.10,                                 // the open sea's own whitecaps (0 none)
      wake: { from: 6.5, len: 80, width: 1.6, spread: 0.2, amt: 0.9, full: 0.3 },   // `from`: it begins this far astern of his middle (never on the hull); `full`: all of it from this share of his cruise speed up   // behind his boat: metres, half-width at the stern, widening per metre
      nightFloor: 0.4,                             // the sea's own colour is never darker than this share of the day's: a dark hull at night still stands on it (as on today's sea)
      foamDark: 0.25,                              // foam's brightness in the dark, against the day's (it follows the light: a white line at night glowed)
      calm: { amt: 0.85, r: [25, 90], big: 2.2 },          // round his boat the mirror and glitter are down by `amt`, back to full between these distances (m): his hull against deep water (`big`: the distances times this for the yacht)
      shadow: 0.45,                                // how dark his shadow lies on the sea
      puff: 0,                                     // the boat's own spray puffs (boat.js) at this share of their size: the wake is on the surface now
    },
  },

  // ---- Atmosphere (js/sky.js). Billboards and fog only: a full-screen bloom
  // costs more on an iPad than every glow in the game put together.
  sky: {
    sunDistance: 2400,                 // where the sun billboard is pinned (it reads as infinity)
    sunSize: 0.030, sunColor: 0xfff6e0,
    haloSize: 0.15, haloColor: 0xffd9a0, haloOpacity: 0.46,
    lensSize: 0.34, lensColor: 0xffe6b8, lensOpacity: 0.26,   // cockpit only: from outside there is no lens
    cirrusAlt: 900, cirrusSpan: 9000, cirrusRepeat: 5,
    cirrusOpacity: 0.55, cirrusDrift: 0.004,
    starSize: 2.6, twinkleRate: [0.7, 2.6], twinkleDepth: 0.55,
    // Additive glows. Every one of these is a billboard on the same texture as
    // the sun, so the whole lot is one material family and one upload.
    engineGlowColor: 0xffb43a, engineGlowRocket: 13, engineGlowPlane: 3.2, engineGlowOpacity: 0.8,
    fireGlowColor: 0xff8a2a, fireGlowSize: 85, fireGlowOpacity: 0.62,
    blastGlowColor: 0xffd070, blastGlowScale: 5.5, blastGlowOpacity: 0.85,
    padLightColor: 0xffd23e, padLightSize: 9, padLightOpacity: 0.75,
    padLightRest: 0.15, padLightDull: 0x5a4a18,   // the Mars pad's slow pulse at its low: the glow at this share, the lamps this colour
    // Heat haze off the pad: no post-processing, so it is a wide soft billboard
    // that breathes rather than a real distortion. It reads as air, not as a bug.
    heatColor: 0xffd9a8, heatSize: 34, heatOpacity: 0.18, heatRate: 5.5,
    // Per-environment haze. The Moon has no air, so it gets none at all and its
    // horizon stays knife-sharp; Mars gets a dusty pink one that hides the
    // seam where the sphere falls away.
    fog: {
      mars: { color: 0xd98a5c, near: 260, far: 2100 },
      moon: { color: 0x0a0c14, near: 6000, far: 20000 },
    },
  },


  colorLow: 0x7cbf58,
  colorMid: 0x67a34e,
  colorHigh: 0xa8a06b,
  colorLowHeight: -4,
  colorHighHeight: 10,
  colorJitter: 0.085,   // a little more variation so big flat fields are not one solid colour
  // the mountains' snow: none below snowFrom m, all of it from snowFull m (scene.js), and from
  // half of it up the ground takes the soft grey snow tile, never the scrub's green (art.js, v180)
  snowFrom: 46, snowFull: 66,
  // (v185) round a snow venue (race.js snowGround) the snow's tile from this much of its snow up
  snowGroundTile: 0.1,

  cloudCount: 14,
  cloudAltitudeMin: 120,
  cloudAltitudeMax: 260,
  cloudRespawnAhead: [900, 1500],
  cloudLateralSpread: 800,

  boingVolume: 0.5,

  brakeDecel: 12,
  rotateSpeed: 44,
  rotateStickThreshold: 0.35,
  rotateStickTime: 0.12,
  liftoffPitchDeg: 11,
  liftoffHoldTime: 1.1,
  gearHeight: 3.2,

  runwayLength: 1400,
  runwayWidth: 60,
  flattenMargin: 260,
  apronWidth: 220,           // flat ground beside the runway for the terminal complex
  waterLevel: -3.5,

  approachEngageDist: 1500,
  alignStartDist: 500,
  alignHeadingGain: 1.6,
  alignHeadingMaxRateDeg: 10,
  alignLateralGain: 0.15,
  alignRollMaxBiasDeg: 14,
  approachSpeed: 34,
  autoThrottleResponse: 0.9,
  ringCount: 10,
  ringStartDistance: 1250,
  ringRadius: 26,
  ringPulseRate: 2.2,
  touchdownLatTolMult: 3.5,
  touchdownHeadingTolDeg: 30,
  touchdownClearance: 2.6,
  climbAwayPitchDeg: 14,
  climbAwayTime: 3.0,

  sceneryRebuildDist: 256,
  sceneryRadius: 1450,
  treeCell: 100,
  treeDensity: 0.55,
  treeMaxPerCell: 3,
  treeMaxInstances: 1100,
  townGrid: 700,
  townChance: 0.28,
  townBuildingsMin: 8,
  townBuildingsMax: 18,
  buildingMaxInstances: 160,
  landmarkGrid: 2600,
  landmarkChance: 0.4,

  sandColor: 0xd9c27e,
  treeTrunkColor: 0x7a5230,
  treeCanopyColor: 0x3e8f4a,
  runwaySurfaceColor: 0x565b63,
  runwayPaintColor: 0xf2f4f7,

  hudPitchPixelsPerDeg: 2.2,
  asiMaxSpeed: 80,
  altMaxMeters: 400,

  homeIndicatorDistance: 300,
  homeIndicatorSize: 40,

  // rocket (see js/rocket.js) -- loosely a Falcon 9: booster, fairing, second stage, capsule
  rocketTune: {
    thrust: [26, 18, 18, 12],       // per stage index: booster, stage 2 (fairing on), stage 2 (fairing off), capsule
    fuel: [70, 140],                // seconds of burn for booster and second stage (capsule is unlimited)
    stageAlt: [450, 1100, 2600],    // drop allowed above these altitudes: booster, fairing, second stage
    gravity: 7, gravityFade: 2400,  // Earth pull at the ground, gone above this height
    drag: 0.05, maxSpeed: 280,
    turnRateDeg: 38,
    igniteTime: 1.4,                // hold the throttle this long on the pad before liftoff
    landSpeed: 90,                  // the outer bound: faster than this on contact is always a crash
    // The landing envelope. A landing only counts if he arrives the way a rocket
    // should: nose near vertical (so the engines are down), coming down slowly, not
    // sliding sideways, and over somewhere a rocket lands. Anything else -- nose
    // first, on its side, too fast, or nowhere near a pad -- is a crash, and a crash
    // costs nothing. Widen these to make landing easier, narrow them as he improves.
    landMaxTiltDeg: 25,             // how far the nose may be off vertical
    landMaxVspeed: 22,              // how fast he may be coming down (the assist settles at assistDescent)
    landMaxHspeed: 16,              // ... and how much he may be sliding sideways
    landPadR: 95,                   // the pad counts out to here; likewise the deck and the tower
    landDeckR: 30, landCatchR: 45,
    assistRange: 2.2,               // landing assist engages within this many radii of a body
    assistEarthAgl: 220,            // ... and within this height of the ground at home
    assistDescent: 14,              // the assisted descent speed near the surface
    // The assist may stand him up, but only as fast as this and only if there is room
    // to finish before he arrives. Far out it will turn him the whole way round, so
    // coasting in still works; on short final it can tidy a lean and no more, so a
    // rocket diving at the ground stays diving at the ground -- and crashes.
    assistUprightRateDeg: 45,
    assistMaxTiltDeg: 180,          // it never begins a turn from beyond this (180 = from anywhere)
    skipOut: 220,                   // the go button drops him this far out from a body (or the top of the docking rings)
    altMax: 12000,
    // the capsule's way home (Dragon style): blunt-body drag in the air, plasma while
    // fast, a drogue then the mains (button below chuteAlt, pop by themselves below
    // chuteAutoAlt), a float down, and a refit on the pad a few seconds after touchdown
    capsuleDrag: 0.14,
    reentryAlt: 1900, reentrySpeed: 70,
    chuteAlt: [700, 350], chuteAutoAlt: [450, 170],
    chuteSink: [30, 9], chuteDrift: 9,
    refitDelay: 4,
    deorbitAlt: 2300,               // the deorbit starts here (plasma from reentryAlt down)
    satAlt: 1400,                   // satellite button above this height (as the capsule)
    pad: { dx: 200, dz: 0, mountH: 4 },   // launch complex on the far side of the runway; the rocket stands on the mount
    catch: { dz: -30, armY: 44 },         // the catch tower's arms: where a Super Heavy booster is caught (relative to the pad)
    // (v253 review) the chase camera on an airport's pad looks from the pad's open side (+z), not from behind the
    // strongback and the catch tower: within `near` m of the mount, held to holdH m above it, turned round to his
    // heading's back by clearH m (above the 62 m catch tower)
    padCam: { near: 60, holdH: 40, clearH: 160 },
    starship: { thrust: [32, 22], fuel: [70], stageAlt: [450], lit: { of: [0xc9ced6, 0x1f2328], air: [0x1f2328, 0x000000], space: [0x7c838d, 0x3a4350] } },   // Super Heavy + Ship: one drop (lit: v285, the steel's and the tiles' own light, in the air and in space)
    moon: { x: 1500, y: 7000, z: -2500, r: 520, g: 2.2 },
    mars: { x: -2600, y: 10800, z: 3200, r: 680, g: 3.0 },
  },

  // Space events (js/events.js). Every rocket launch draws ONE of six and stages it
  // in its phase of flight -- never the same one twice in a row. An event is never
  // required and never blocks: ignored, it just does not happen this flight.
  events: {
    eventChance: 1.0,               // how often a launch draws an event at all (1 = every launch)
    minStandoff: 45,                // events laid out around him assume at least this much
                                    // camera standoff, so the cockpit view frames them too
    race: {                         // ascent: a second rocket climbs alongside
      startAlt: 90,                 // it lights up once he is this high
      // Offsets in the chase camera's terms -- further down the view, off to one
      // side, and higher or lower than him. The height drifts up and down: a rubber
      // band, never a finish line. Keeps it framed however he is pointing.
      far: 55, side: 40, upBase: 10, upSwing: 40, bob: 0.32,
      plume: 2.4,                   // its plume is drawn long so it reads from over there
      stageAlt: 1500,               // its booster separates here (late: the big stack is the show)
      parkAlt: 3200,                // above this it stops burning and parks in orbit, glinting
      debrisLife: 9, debrisSpin: 1.4,
      rumbleFreq: 40, rumbleGain: 0.05, rumbleFar: 900,
    },
    meteors: {                      // orbit: glowing rocks to shoot
      count: 22, interval: 0.5,     // how many, and how often one arrives
      speed: 58, size: 3.2,         // slow enough to aim at, and well inside a missile's reach
      ahead: 190, pass: 80, range: 330,   // where they cross in front of him, and how far out they start
      hitR: 30,                     // generous: a dozen easy hits, not three hard ones
      // pointing, not timing: a missile fired at a rock bends onto it, so he never
      // has to lead a crossing target -- aiming the nose at it is enough
      lockR: 300, lockDot: 0.55, lockRate: 4.5,
      trail: 0.09, whooshDist: 190,
      chunks: 8, chunkSpeed: 24, chunkLife: 3.2, chunkSize: 0.55,
      volume: 0.22,
    },
    comet: {                        // orbit: one enormous comet, tail across the sky
      r: 34, tail: 1100, tailR: 95,
      speed: 62, dist: 820, life: 55,
      coat: 44, coatR: 13,          // the glitter it leaves on the rocket, until recovery
      freq: 52, gain: 0.05, hearDist: 1400,
    },
    impacts: {                      // Moon surface: meteors thump down around the rover
      count: 7, interval: 4.0,
      speed: 90, from: 320,         // they come in from this high above the surface
      near: [14, 42],               // ... and land this close (the Moon's horizon is ~50 m off)
      craterR: 6.5, dust: 14, shake: 0.5,
      popR: 7,                      // drive this close to a glowing crater and it bursts
    },
    escort: {                       // reentry: his fireball is one of many
      count: 16, interval: 0.18,
      spread: 70, ahead: 150, drift: 26, life: 4.0, size: 5.0,
    },
    fireworks: {                    // recovery: a barrage over the landing site
      // The whole barrage must fit inside the shortest wait there is -- an upright
      // landing at home refits after rocketTune.refitDelay -- or the show gets cut
      // off halfway by the fresh stack rolling out.
      count: 14, interval: 0.24, spread: 70, height: 42, puffs: 20, size: 7.0, burst: 22,
    },
  },

  // The helicopter's own model (js/heli.js).
  // Helicopter only: tap-to-travel plus sequential altitude adjustment.
  toyWorld: {
    finish: { rotorIdle: 12, rotorFlight: 34, rotorResponse: 3, rotorOpacity: .045,
      winchResponse: 6, dustHeight: 32, dustOpacity: .24, dustResponse: 4 },
    visibleRange: 2200,
    colors: [0xe0483e, 0xffd23e, 0x36c46a, 0x5ff1ff, 0x2b4fb0],
    playground: {
      x: 330, z: 520, radius: 110, floorRadius: 104, objects: 9,
      cable: 10, cableMax: 64, hookDepth: 3.5, winchSpeed: 36, attachFlash: 1.2, pickupR: 22, pickupHeight: 6, previewR: 55, pickupSpeed: 28,
      dwell: 0.25, releaseDelay: 2, leaveR: 28, recycleAfter: 45,
      gravity: 18, drag: 4, maxSpeed: 22, deliveryR: 23, deliveryTime: 5,
      craneH: 56, craneX: 114, craneZ: -48, craneArmLength: 100, craneArmX: -40, craneHookX: -66, buildPieces: 12, danceTime: 7, buildReveal: 0.7, danceHop: 3, danceSway: 0.12, displayX: 90, displayZ: -72, cranePark: -1.6,
    },
    slide: { x: -4, z: -37, exitX: 48, exitZ: -45, height: 12, radius: 22, width: 22, bend: 0, lip: .42,
      segments: 12, settle: .6, duration: 3.5, exitCooldown: 1.2, demoPeriod: 18, demoHop: 18 },
    greeting: { reach: 50, leave: 90, maxHeight: 115, duration: 4, turnRate: 2, faceDeadzone: 8, lift: 12, sway: 0.5 },
    garden: { count: 3, x: 60, z: 60, dx: 40, dz: -10, radius: 18, height: 20,
      reach: 24, leave: 35, maxHeight: 115, spin: 7, response: 3, glowTime: 3, notes: [440, 550, 660] },
    wash: { x: -135, z: 525, gateW: 48, gateH: 32, length: 56,
      entryR: 34, duration: 8, repeatDelay: 3, bubbles: 56, openOffset: 90,
      // HOW CLOSE HE HAS TO BE FOR THE BUTTON TO EXIST. It had no distance
      // gate at all: the only conditions were "parked and still", which a boat
      // sitting in the harbour lock two kilometres away satisfies exactly. So
      // the car wash offered itself in the middle of a lock, and pressing it
      // would have dragged the boat back to the airport. Every other contextual
      // button in the game is gated on a radius -- the cannon on cannonRadius,
      // the tender garage on its own, the Mars drone on callR -- and this is
      // that radius. Far enough to see the arch and drive to it, nowhere near
      // the coast.
      buttonR: 620 },
    welcome: { duration: 5, clearance: 58, hornRange: 240, replyDelay: 0.45, cooldown: 2.5 },
    trails: { capacity: 1200, life: 36, every: 0.055, size: 8,
      cloudR: 54, cloudY: 105, cloudZ: 380, cloudSide: 120, gap: 210, rainbowR: 76 },
  },

  heli: {
    cruise: 90, approach: 1.1,     // speed eases off with the distance left to run
    hoverAgl: 26,                   // initial takeoff height for a destination tap
    landingBrakeH: 24,              // slow horizontal travel on the last metres of a descent
    arriveDist: 4,                  // stop and clear the destination inside this radius
    // A HELICOPTER CAN NEVER BE STUCK, for the same reason a boat cannot: if it
    // has been going for `stallAfter` seconds and has not got `stallProgress`
    // metres closer, it lets the spot go and hovers where it is. Fifty runs from
    // random coastal and inland points all arrived, so nothing needs this today
    // -- which is exactly when to put it in, because the old report of one
    // hanging over land could never be reproduced and there was no floor under it.
    stallAfter: 14, stallProgress: 12,
    turnRate: 85, turnAccel: 4.0, yawGain: 2.8, bankDeg: 12,
    dragDeadzone: 8, horizontalAccel: 42, horizontalBrake: 64,
    terrainLookahead: 1.2, terrainClearance: 8, cameraBack: 52, cameraHeight: 34,
    cameraLookAhead: 20, cameraGroundLook: 55, cameraRopeLook: 0.4, cameraResponse: 4, cameraAimResponse: 3,
    headingRange: 1400, altitudeLead: 24, // sky touches set a horizontal bearing; altitude buttons lead the height hold
    climb: 16, maxSink: 6, vAccel: 4.0, vGain: 1.2,
    steepSpeed: 20,                 // (v275) up a mountain's face it slows to what it can climb
    liftKick: 2.0,                  // on the ground, any touch gets it off the deck
    accel: 2.8,                    // desired-velocity smoothing; acceleration/braking capped above
    levelRate: 2.5, noseDeg: 6,
    waterFloor: 5,                  // it hovers this far over the sea and never sets down on it
                                    // (sitting on the water would end the flight and hide the bucket)
    // v139: it lands on anything solid (heliFloorAt). A top up to floorTol over the
    // skids still counts as under them -- one frame's descent, a kerb. Coming down
    // while still faster than landCreep, it looks landLook seconds ahead and holds
    // landHold over whatever stands there, so a descent meets a roof, never a side.
    // Anything in the way it cannot come down on (a sphere landMargin wider than
    // the wall law's, at a look-ahead point) slows it to landCreep instead.
    // A top narrower than floorMinHalf each way (a mast, an antenna) is a wall, not a floor.
    floorMinHalf: 2.5, rotorClear: 6.5, floorTol: 1.0, landCreep: 6, landLook: [0.3, 0.7, 1.2, 1.8], landHold: 2, landMargin: 4,
    pickRange: 3000, pickStep: 30,  // how far it looks for what he touched, and how finely
    // A shallow ray grazes the crest in front of him and dips under the ground for
    // a moment before coming out the other side. Taken at face value that put the
    // target forty metres away when he was pointing at the sea a kilometre off --
    // so he stopped, or landed, on the field instead of setting out over the water.
    // A crossing only counts if the ray STAYS under for this many more steps.
    grazeSteps: 6, grazeMargin: 4,   // ... and only if it comes back out by a real margin:
                                    // meeting a flat sea almost edge-on re-emerges by centimetres,
                                    // and that is a genuine arrival, not a graze
    // Speed steps. It is a POINT-TO-GO vehicle, so the step scales only the
    // cruise cap in `Math.min(cruise, dist * approach)`. The arrival taper is
    // the other half of that expression and is untouched: he still eases into
    // the spot he touched, he simply crosses the map to it faster.
    speedSteps: [0.5, 0.75, 1.0, 1.4, 1.8],
  },
  // ---- The surface buggy (js/rover.js). Its drive numbers used to be two bare
  // literals in the middle of the model; they are here now because the speed
  // steps have to multiply them and a step list beside a number nobody can find
  // is worse than no step list at all.
  // ---- THE GIANT TOY TRACK (js/track.js). A spline of TYPED SECTIONS in a graph
  // of segments: lengthen it by adding sections, never by editing geometry. Each
  // section is laid in the frame the one before it ended in (forward +z, up +y,
  // +x LEFT), so a section's own numbers are all it knows. A fork's two branches
  // start where its stem ends and must END in the same place: the stunt is laid
  // to come back to the safe one's line (sbends that cancel, and the same length
  // along). `approach` is how far before a fork a FULL steer must be held (the
  // city's turn rule, car.js).
  track: {
    site: { x: -560, z: -4130, heading: 90 },   // the tower's foot; heading as the game's (forward = -sin, -cos)
    ds: 0.5,                     // metres between samples
    width: 6.4, wallH: 1.6, wallT: 0.5, deckT: 0.7,   // car-width, walled: the SUV is 4.2 wide
    towerH: 40,
    clipEvery: 14, legEvery: 12, // blue connector clips, blue legs
    ringR: 9,                    // the amber ring over the gap
    liftR: 24, liftTime: 3.5,    // the foot of the lift, and the ride up
    // the way off: an exit lane peeling right off the start deck under a gantry
    // (the motorway's icon), taken like every exit -- a full steer held through
    // the deck. Its road back merges into the carriageway that brought him,
    // `back.lead` metres before the track's own exit mouth, so the two never cross.
    leave: { gantryAt: 7, back: { lead: 210, out: 200, fwd: 150, taper: 0.4 } },
    reassemble: 1.6,             // seconds in pieces
    rattleEvery: 1.4,            // metres per plastic click (it clicks faster the faster he goes)
    physics: {
      g: 9.8,
      motorAccel: 6.5, motorSpeed: 30,   // his finger: the push, and the speed it pushes toward on the flat
      roll: 0.22, drag: 0.0011,          // rolling and air
      boostAccel: 26, boostMax: 46,      // the spinning rollers
      // v140: THE SPEED STEPS work here, the car's own pair (speed.js). A step
      // scales the speed his finger pushes toward; above the middle step it
      // also pushes harder and the rollers throw him faster, up to stepBoostMax
      // times. Below it the rollers ease off only to stepBoostMin: they are what
      // gets him round the loops, and a slow step is not a fall every lap.
      stepBoostMin: 0.85, stepBoostMax: 1.3,
      // Every kicker (and the ski-jump) CAPS his speed at its own `capV` as he climbs it -- a
      // brake in the rollers, speed only -- so the fastest step still lands on
      // the far side, and never flies past the whole landing.
      kickerBrake: 30,
      // A loop PUSHES him round and never pulls: he peels off once what it would
      // have to pull with passes `grip` g. It is an assist, and weakens as he learns.
      grip: 0.18,
    },
    cam: { back: 15, up: 5.5, lag: 5, upLag: 4.5,
           jump: { back: 10, side: 28, up: -1 } },        // off a jump: out to his RIGHT (+side), level with him: him against the sky, the gap under him
    // v140: the sign before every fork that has somewhere to go -- a blue gantry
    // over the stem `ahead` metres before the fork's approach, an arrow each way
    // and the ride that way drawn on it (a loop, a jump, a corkscrew). Big, so
    // he sees the choice coming from far off.
    sign: { ahead: 15, h: 9, panel: 9,
            coilAdvance: 0.34, coilLoop: 1.0, coilR: 1.5, coilLead: 0.8 },   // (v253) the corkscrew board's coil: metres per radian along, each loop's half-width, its half-height, the road in and out   // the chase rides the track behind him; the seat is the car's own
    net: { start: 5, len: 84, w: 48, drop: 7, farH: 17, flight: 3.6, arc: 48 },
    // v140: a toy car he is closing on, within `yieldR` ahead, OUTRUNS him by
    // `yieldMatch` -- the motorway's promise (fast is his; a held finger never
    // bangs). With the speed steps and a longer course he caught them every lap.
    cars: { count: 3, spacing: 150, speed: 27, hold: 32, touch: 7.5, back: 3, yieldR: 90, yieldMatch: 4 },
    exit: { lead: 130, out: 220, fwd: 90, boardBack: 110 },    // its road: the mouth, the sweep off, the board before it
    props: {
      sofa: { w: 58, d: 24, seat: 7, back: 11, arm: 9 },
      shelf: { w: 66, h: 38, d: 10, gap: 3, clear: 5 },
      lamp: { stemR: 2.2, footR: 10, shadeR: 17, shadeH: 13, over: 18 },
    },
    segments: [
      // the start deck: where the lift leaves him and the net throws him back,
      // and the fork for the way off (a full steer held right, through the deck)
      { id: "deck", from: "tower", fork: { safe: "main0", stunt: "exit", approach: 12 }, sections: [
        { type: "straight", len: 12 },
      ] },
      { id: "exit", from: "deck", leave: true, sections: [            // the exit lane, down beside the tower
        { type: "sbend", len: 24, shift: -10 },
        { type: "spiral", turns: 0.5, radius: 18, rise: -20, dir: -1, bank: 10 },
        { type: "straight", len: 110, climb: -17.5 },
        { type: "straight", len: 16 },
      ] },
      { id: "main0", from: "deck", fork: { safe: "A_safe", stunt: "A_stunt", approach: 42 }, sections: [
        { type: "drop", len: 60, height: 30 },                 // the launch: steep in the middle
        { type: "straight", len: 22 },
        { type: "turn", angle: -180, radius: 38, bank: 32 },   // banked round (- = right)
        { type: "straight", len: 4 },
        { type: "booster", len: 14 },                          // stopped before the loop, it still gets him round
        { type: "loop", radius: 15, offset: 9 },
        { type: "straight", len: 46 },
      ] },
      { id: "A_safe", from: "main0", merge: "main1", sections: [
        { type: "straight", len: 150 },
      ] },
      { id: "A_stunt", from: "main0", merge: "main1", sections: [   // the double corkscrew
        { type: "sbend", len: 35, shift: -14 },
        { type: "corkscrew", len: 80, turns: 2, radius: 6 },
        { type: "sbend", len: 35, shift: 14 },
      ] },
      { id: "main1", from: "A_safe", fork: { safe: "B_safe", stunt: "B_stunt", approach: 36 }, sections: [
        { type: "turn", angle: 180, radius: 36, bank: 30 },    // and round again, the other way: a snake
        { type: "straight", len: 12 },
        { type: "shelf", len: 28 },                            // through the bookshelf
        { type: "straight", len: 12 },
        { type: "booster", len: 28 },
        { type: "straight", len: 40 },
      ] },
      { id: "B_safe", from: "main1", merge: "main2", sections: [
        { type: "straight", len: 210 },
      ] },
      { id: "B_stunt", from: "main1", merge: "main2", sections: [   // the gap jump
        { type: "sbend", len: 35, shift: -14 },
        { type: "kicker", len: 14, rise: 3.2, lipSlope: 0.14, capV: 40 },
        { type: "gap", len: 26, dy: -0.8 },
        { type: "landing", len: 70, fall: 8 },
        { type: "straight", len: 30, climb: 5.6 },
        { type: "sbend", len: 35, shift: 14 },
      ] },
      { id: "main2", from: "B_safe", fork: { safe: "C_safe", stunt: "C_jump", left: "C_loop", approach: 50 }, sections: [
        { type: "straight", len: 12 },
        { type: "hump", len: 90, height: 16 },                 // over the sofa
        { type: "straight", len: 14 },
        { type: "spiral", turns: 1.25, radius: 26, rise: 24, dir: -1, bank: 16 },   // round the lamp
        { type: "straight", len: 10 },
        { type: "booster", len: 22 },
        { type: "straight", len: 130 },                        // a long straight: the sign, then fork C, three ways
      ] },
      // FORK C (v140). Hands-off: straight on. Held left: a loop. Held right: the
      // middle-sized jump. Every branch is 220 m along and comes back on the line.
      { id: "C_safe", from: "main2", merge: "main3", sections: [
        { type: "straight", len: 220 },
      ] },
      { id: "C_loop", from: "main2", merge: "main3", sections: [
        { type: "sbend", len: 40, shift: 16 },
        { type: "straight", len: 70 },
        { type: "booster", len: 16 },
        { type: "loop", radius: 14, offset: 8 },
        { type: "straight", len: 54 },
        { type: "sbend", len: 40, shift: -24 },              // back on the line only at the very end
      ] },
      { id: "C_jump", from: "main2", merge: "main3", sections: [
        { type: "sbend", len: 35, shift: -16 },
        { type: "booster", len: 16 },
        { type: "kicker", len: 16, rise: 4.5, lipSlope: 0.3, capV: 34 },
        { type: "gap", len: 36, dy: -1 },
        { type: "landing", len: 60, fall: 9.5 },
        { type: "straight", len: 22, climb: 6 },
        { type: "sbend", len: 35, shift: 16 },
      ] },
      { id: "main3", from: "C_safe", fork: { safe: "D_safe", stunt: "D_jump", left: "D_loop", approach: 50 }, sections: [
        { type: "drop", len: 46, height: 22 },
        { type: "straight", len: 14 },
        { type: "booster", len: 20 },
        { type: "straight", len: 120 },                        // the sign, then fork D
      ] },
      // FORK D: the big ones. Held left: a tall loop. Held right: the big jump.
      // Straight on (v233): the giant green loop.
      { id: "D_safe", from: "main3", merge: "main4", sections: [
        // v233: THE GIANT LOOP on the straight-on way, green and 48 m tall (taller than the
        // tower; the tall loop held left is 36). Fed by two runs of rollers end to end (one
        // run: he comes back at its start, on this branch, if he falls out), stepping
        // `offset` left -- away from the big jump's ring, 9 m short of the tall loop's lane --
        // then an S back on to the line. 300 m along like every fork D branch, so it ends
        // exactly where the straight did. After it there is no sign to read: the triple loop.
        { type: "straight", len: 64 },
        { type: "booster", len: 22 },
        { type: "booster", len: 14 },
        { type: "loop", radius: 24, offset: 9, color: "green" },
        { type: "straight", len: 6 },
        { type: "sbend", len: 36, shift: -9 },
        { type: "straight", len: 158 },
      ] },
      { id: "D_loop", from: "main3", merge: "main4", sections: [
        { type: "sbend", len: 45, shift: 18 },
        { type: "straight", len: 110 },
        { type: "booster", len: 20 },
        { type: "loop", radius: 18, offset: 9 },
        { type: "straight", len: 80 },
        { type: "sbend", len: 45, shift: -27 },
      ] },
      { id: "D_jump", from: "main3", merge: "main4", sections: [
        { type: "sbend", len: 40, shift: -18 },
        { type: "booster", len: 20 },
        { type: "kicker", len: 20, rise: 7, lipSlope: 0.45, capV: 36 },
        { type: "gap", len: 52, dy: -2 },
        { type: "landing", len: 80, fall: 14 },
        { type: "straight", len: 48, climb: 9 },
        { type: "sbend", len: 40, shift: 18 },
      ] },
      { id: "main4", from: "D_safe", sections: [
        { type: "straight", len: 10 },
        { type: "booster", len: 26 },
        { type: "straight", len: 14 },
        { type: "loop", radius: 14, offset: 9 },               // the triple loop
        { type: "straight", len: 6 },
        { type: "loop", radius: 13, offset: 9 },
        { type: "straight", len: 6 },
        { type: "loop", radius: 12, offset: 9 },
        { type: "straight", len: 26 },
        { type: "ski", len: 34, rise: 9, lipSlope: 0.75, capV: 31 },   // and into the net
      ] },
    ],
  },

  // ---- THE ONE WALL LAW (solids.js, collision.js). Every vehicle asks the one
  // registry; these are the only things that differ between them. `r` is the
  // body radius the registry inflates every solid by; `crawl` is the speed at
  // or under which a solid is a SHOVE and over which it is a bang and a free
  // reassembly. The rocket never crawls into anything: its landing envelope
  // (landMax*) says what counts as arriving and everything else is a crash.
  // The car's and the boat's crawls are their old crash speeds, unchanged.
  solid: {
    r:     { plane: 3, heli: 3, rocket: 3, car: 3, cybertruck: 3, corvette: 3, boat: 4.5, yacht: 17, rover: 2.2, drone: 1.6, astro: 1, hero: 1.5, monster: 5.5, sled: 5, crane: 12, dad: 4, race: 3, shuttle: 9 },
    crawl: { plane: 12, heli: 12, rocket: -1, car: 18, cybertruck: 18, corvette: 18, boat: 20, yacht: 6, rover: 6, drone: 7, astro: 99, hero: 99, monster: 99, sled: 99, crane: 99, dad: -1, race: 99, shuttle: -1 },   // the monster never bangs at any speed
    // v235: the space shuttle (shuttle.js): the orbiter's fuselage, and like the rocket it never crawls -- its
    // climb is a path that meets nothing, hands-off or not (shuttle_checks), and anything else is a bang and a
    // free fresh stack on the pad.
    // v147: the parent's jet in dad mode (dadmode.js). Its own rules: anything solid at
    // any speed is a crash that ENDS the mission (crawl -1) -- dad mode is exempt from
    // the free reassembly, and nothing of it exists outside dad mode.
    // v145: the wrecking-ball crane (crane.js) never moves: parked on its lot for good, it
    // is not solid (its contract's solid() is false) and nothing can drive into it. Its
    // radius is its tracks' half-length, and its crawl is "never a bang, at any speed".
    // v144: the rocket sled he rides (sledride.js) is rail-locked and not solid (its contract's solid() is
    // false): nothing can stand on the rail in front of him. Its radius is the sled's half-width, and its
    // crawl is the monster's "never a bang, at any speed". The set-piece's own sidestep (sledClearPath)
    // never reads it while he rides -- he IS that sled.
    reassemble: 1.6,             // seconds a rover or drone stays in pieces
    backOff: 7,                  // metres it comes back from the thing it hit
  },

  rover: {
    cruise: 14, reverse: 6,
    // the toy ramps are SURFACES (solids.js): he drives up them and the lip's
    // slope is the launch -- at cruise about the throw the old trigger gave
    ramp: { len: 7.6, rise: 2.2, w: 6, lipSlope: 0.72 },
    stepUp: 0.8,                 // a ledge higher than this is a wall, not a slope
    speedSteps: [0.6, 0.8, 1.0, 1.5, 2.1],   // it is a buggy on an empty world: let it go
  },

  // ---- set-pieces. Each one is the same loop: a giant obvious thing, one aim or
  // one pulsing button, a visible wind-up, a huge payoff, and a free reset that
  // comes round on its own. Only machines and structures are ever wrecked.
  demolition: {                     // a condemned block, mid-route, with a reticle on one tower
    x: 300, f: 0.46,                // where it stands (f = fraction of half the route, +ve = NY side)
    towers: 7, blockR: 96,
    towerW: 15, towerH: [44, 98],
    reticleR: 20, reticleRate: 2.4,
    beaconRate: 1.6, beaconFast: 8, // hazard beacons: the idle blink, and the wind-up blink
    hitR: 46,                       // a missile landing this near a tower sets it off (generous: he is four)
    charge: 3.0,                    // the wind-up: rumble, fast beacons, 3-2-1
    foldDelay: 0.5, foldTime: 1.6,  // the domino gap, and how long one tower takes to go down
    dust: 16, dustLife: 2.4, dustRise: 5,
    rumble: 0.4, rumbleFreq: 34,
    rebuild: 10, riseTime: 1.8,     // ... and then the whole block stands itself back up
    alarmMuteRadius: 240,           // no crash alarm inside the fence: the numerals are the
                                    // only lead-in there, and he is meant to fly straight at it
  },
  // ---- The launch site (js/launchsite.js): a giant rocket beside the motorway
  // that blasts off when he points at it, and whose two side boosters fly home
  // and land on their own pads. Nothing to press and nothing to miss.
  launchSite: {
    x: 398, z: -450,                // the pad: 125 m east of the motorway, between it and the
                                    // railway -- nearly dead ahead from the driving seat, and
                                    // clear of the spur junction's signal heads
    lz: [[565, -510], [575, -680]], // the boosters' landing pads, over the railway (+z booster -> the first)
    size: 1.3,                      // the rocket and its tower, over a 96 m stack: a skyscraper
    padHalf: 36, padRise: 2.5,      // the plinth, and how far its top stands over the highest ground under it
    lzR: 21,                        // a landing pad's radius
    clearR: 150,                    // no streamed tree or town inside this of the pad
    armR: 1400, coneDeg: 42,        // he is this close AND pointing within this of it: the countdown starts
    innerR: 150,                    // ... and no closer than this (on top of it, it would go off around him)
    count: 5,                       // 5-4-3-2-1
    holdDown: 1.4,                  // engines lit on the pad before it lets go
    accel: 3.4, accelGain: 0.22,    // m/s^2 off the pad, growing this much a second
    pitchStart: 9, pitchRate: 1.1, pitchMax: 32,   // the lean over, east, away from the road (deg, deg/s)
    sepT: 18,                       // the side boosters let go this long after liftoff
    sepPush: 22,                    // m/s, outward: wide enough to see them part from the road
    flipT: 3,                       // seconds for a booster to turn engines-first
    glideT: 13,                     // seconds from separation to the top of the landing burn
    burnH: 150, burnT: 7,           // the landing burn: from this high, this long
    legsT: 3,                       // the legs swing out over the last of it
    coreGone: 75,                   // the core is out of sight by then and stops being drawn
    rest: 7, restack: 4.5,          // landed, then a fresh stack rises out of the pad
    // the show
    roar: 0.28, roarHz: 36,         // the rumble tone at the pad, falling off with distance
    hearR: 3200,                    // beyond this the launch is silent
    shake: 0.42, shakeR: 2200,      // the ignition shake, falling to nothing at shakeR
    climbShake: 0.12, climbShakeT: 6, // a rumble through the first seconds of the climb
    puffs: 180,                     // one instanced pool of cloud for the whole show
    cloudOut: 30, cloudLife: 6,     // ignition cloud: m/s outward along the trench, seconds
    cloudDrift: 9,                  // ... and every puff of it drifts east, away from the road
    trailEvery: 0.12, trailLife: 9, // the smoke column behind the climb
    trailTop: 2600,                 // no trail above this (it is out of the fog by then)
    boomAt: 0.55, boomGap: 0.4,     // the double sonic boom: this far through the boosters' glide, this far apart
    selfLight: 0.35,                // the rocket's paint carries this share of its own colour as light
    glowSee: 900,                   // past this the engine glow grows with distance, so it never shrinks to nothing
    drawFog: 1.45,                  // drawn within this many fog-distances of the pad: and (v229) its count stands down beyond it
  },
  // ---- The rocket sled (js/rocketsled.js): a rocket on a rail in the desert,
  // west of the motorway. Point at it and it blasts off down the rail, smashes
  // through a giant wall of toy bricks, pops its parachutes, and the wall flies
  // back together while the sled rolls home.
  rocketSled: {
    n: [79, -2550], s: [28, -3150], // the rail, north end (the start) to south end: 110 m west of the
                                    // road's centre all the way, so it is in the windscreen
    railY: 10,                      // the rail's top: level, on an embankment over the ground
    bankW: 8,                       // the embankment's width
    wallAt: 400,                    // the wall stands this far down the rail from the start
    wallCols: 7, wallRows: 8,       // giant toy bricks, ...
    wallShift: 2.5,                 // ... the wall standing this many bricks WEST of the rail, away from the road
    brick: [10, 6, 5],              // ... each this big (w, h, d): a wall 75 m wide and 48 m tall
    clearR: 60,                     // no streamed tree or town within this of the rail, the wall or the bricks' field
    armR: 1100, innerR: 100, coneDeg: 42,   // he is this close to the WALL, not closer than innerR, and pointing at it
    carView: 480,                   // ... in the car: the sled outruns him, so it arms when its smash will land
                                    // this far ahead of him at the speed he is going -- inside the windscreen,
                                    // whichever way he is driving and at any speed step
    count: 3,                       // 3-2-1, with the start tower's lights going red-amber-green
    accel: 40, burn: 3,             // m/s^2 for this long: 0 to 120 m/s
    smashKeep: 0.75,                // the share of its speed it keeps through the wall
    chuteDecel: 30,                 // m/s^2 under the parachutes
    rest: 2,                        // stopped, then it rolls home
    homeSpeed: 40,                  // m/s, back up the rail
    rebuildT: 2.6, rebuildStagger: 0.9,   // the bricks fly back: each takes rebuildT, starting over rebuildStagger
    // the bricks in the air
    throwFwd: [26, 52], throwUp: [20, 36], throwSide: 20,  // m/s; sideways is biased WEST, away from the road
    westBias: 0.75,                 // ... this share of the sideways throw always goes west
    eastMax: 0,                     // ... and none of it goes east, towards the road
    brickBounce: 0.35, brickFriction: 3.5, gravity: 22,
    // the show
    roar: 0.26, roarHz: 44, hearR: 2600,
    shake: 0.35, shakeR: 1400,
    puffs: 120, trailEvery: 0.03, trailLife: 3.5,
    selfLight: 0.3,
    size: 2.6,                      // the sled, over a 12 m sled: 31 m of it
    reticleR: 13, reticleRate: 2.4, // the pulsing target on both faces of the wall, as the demolition's
    clearAhead: 80, clearSpeed: 40, // anything sitting still on the rail this far ahead is stepped aside, west, this fast
    drawFog: 1.45,                  // drawn within this many fog-distances of the sled: and (v228) its count stands down beyond it
  },
  // ---- The fireworks barge (js/fireworksbarge.js): a barge of mortar racks on
  // the great lake, just west of the motorway. Point at it and every rack goes.
  fireworksBarge: {
    x: 130, z: 1800,                // on the lake's east water, 7 m deep, inside the target boats' orbit and clear of it
    hullL: 46, hullW: 16, hullH: 3.2, deck: 1.6,   // the hull, and how far its deck stands over the water
    armR: 1300, innerR: 120, coneDeg: 42,   // he is this close, no closer than innerR, and pointing at it
    carView: 1150,                  // in the car it arms by his speed: the first shells burst this far ahead
    count: 3,
    // the show: [seconds after the first launch, shells] -- a build, then the finale
    volleys: [[0, 1], [0.5, 1], [1, 1], [1.8, 3], [2.8, 2], [3.6, 4], [4.8, 3], [5.8, 5], [7, 4], [8.2, 8], [8.8, 8], [9.4, 10]],
    shellSpeed: [62, 72], fuse: [1.9, 2.3],        // up, and how long until it bursts (~105-125 m: in the windscreen)
    drift: 3,                       // m/s every shell leans WEST, away from the road
    burstSpeed: [40, 58], willowSpeed: [24, 33],  // the stars' speed out of a burst
    stars: 110, starLife: [1.6, 2.4], willowLife: [2.8, 3.6],
    starDrag: 1.1, starGravity: 5,
    sparks: 4200,                   // one Points draw for every star and trail spark of the show
    starSize: 11, shellSize: 14,
    flashes: 10, flashSize: 70, flashLife: 0.35, flashOpacity: 0.7,
    shellGravity: 9.8, trailEvery: 0.03, shellsMax: 40,
    drawFog: 1.45,                  // drawn within this many fog-distances
    rest: 3,                        // after the last star, then armed again
    hearR: 3000, boomGain: 0.5, soundsPerSec: 14,  // the finale is many bangs: no more than this many a second
    reticleR: 14, reticleRate: 2.4, reticleY: 34,  // the target over the barge, turning to face him
  },
  // ---- v218: the giant robot (js/titan.js), stage 1 -- a toy metal dinosaur that rises out of the sea
  // off New York and wades the coast; missiles knock its plates off; it topples, and rebuilds.
  titan: {
    // where it wades: sea at every sample, outside inCorridor(.., 300) at every yaw (|x| > 365 + reach),
    // east of the droneship and the net boat, kilometres from the city (titan_checks samples it)
    path: [[500, 7170], [730, 7200], [980, 7180]], home: 1, homeYaw: 90,
    wade: 2.5, stepTime: 1.7, legSwing: 16, tailSwish: 9, keyRate: 0.8,
    turnRate: 12, headYaw: 60, headPitch: 25, jawDeg: 22,
    top: 128, reach: 110,           // its head's height over the sea; its furthest part from its middle
    wadeDepth: 12,                  // it stands in the sea to the middle of its shins
    wakeR: 2600,                    // it rises when he is this near its home (all of New York's runway) ...
    clearR: 380,                    // ... and never with him nearer than this
    watchR: 1800, faceR: 900,       // its eyes follow him; nearer, in something that shoots, it turns to face him
    drawR: 4200, meshR: 2100, hearR: 2600, gain: 1,   // its lights drawn within drawR; its body within meshR (past the fog's far edge, 1560 m, it is fog-coloured)
    riseTime: 11, eyesAt: 0.55, sink: 160, sinkRate: 14,
    announce: 3.2, roarAt: 0.4,     // the rise: this long of the sea boiling over it (its roar this far in) before it comes up
    boilRate: 8, boilPuffs: 9, boilR: 70,
    foamEvery: 0.3, foamPuffs: 3, foamR: 9,     // foam round each leg at the waterline
    leakEvery: 0.5,                 // a bare socket spits sparks or steam this often
    sweepR: 70,                     // he is this near a part of it: it holds every joint still (never swings a part into him)
    insidePad: 6,                   // solid switches on only with him at least this far outside it
    walkTurnDeg: 25, treadDeg: 2,   // it steps only while facing within this of its way; it treads while it turns more than this
    headYawRate: 2, headPitchRate: 1, eyeHeight: 118, hearY: 60,   // rad/s its head turns; its eyes over its base; its middle, heard
    steamEvery: 3.2, roarEvery: 22,
    // damage: one plate a hit, a weak spot three; the lamps go out with them; the last one fells it
    weakMul: 3, weakR: 16, weakLockHit: 2, hitPad: 3, hitSparks: 40, weakBurst: 160, weakRing: 48, weakRingSpeed: 34, weakPuffs: 24, weakFlash: 0.7, weakFlashTime: 1.2, shrugSparks: 24,   // weakLockHit: a missile locked on a weak spot counts it within weakR x this
    weak: [
      { name: "core", part: "body", region: "body", at: [0, 20, 36], color: 0x5ff1ff, size: 34 },
      { name: "key", part: "key", region: "body", at: [0, 4, 0], color: 0xffd23e, size: 30 },
      { name: "crest", part: "head", region: "head", at: [0, 46.5, 12], color: 0x36c46a, size: 28 },
    ],
    stagger: 1.2, staggerDeg: 9,
    lockR: 450, lockDot: 0.82, lockRate: 3.5, weakLock: 24,   // the bend: as the meteor shower's (TUNE.events.meteors); a weak spot within weakLock m of the line wins
    grace: 6, clearAbove: 60,       // after a bang near it: it keeps still this long, and he comes back this far over it
    // the fall, the splash, the fireworks, the horn -- and the rebuild, on the coast pool's clock
    fallTime: 3.6, fallDeg: 82, breakAt: 0.45, fallPow: 1.5, headRoll: 1.3, fallSideM: 30,   // he is this far to one side of it: it falls to the other
    columnH: 150, columnW: 60, columnGrav: 4,   // the splash's column: this tall and wide the moment it lands
    splashAt: 95, splashPuffs: 110, splashSpeed: 34, splashUp: 52, splashLife: 3.6, splashColumn: 150, puffGrav: 11, fallChunks: 18,
    shakeR: 700, shake: 0.6,
    fireBursts: 8, fireSpread: 70, fireEvery: 0.7, fireY: [150, 240], fireStars: 110, fireSpeed: [34, 52], hornAfter: 1.2,
    fireColors: ["red", "warning", "green", "cyan", "blue", "fire"],
    rebuild: 150,
    // its parts and the capsules that are its solids (in each part's own frame)
    tailPts: [[0, 0, 0], [0, -6, -24], [0, -14, -48], [0, -20, -70]], tailR: [10, 8, 6, 4],
    solids: [
      { part: "legL", region: "legs", a: [0, -2, 2], b: [0, -50, 0], r: 11 },
      { part: "legR", region: "legs", a: [0, -2, 2], b: [0, -50, 0], r: 11 },
      { part: "body", region: "body", a: [0, 14, -14], b: [0, 22, 16], r: 20 },
      { part: "head", region: "head", a: [0, -4, -2], b: [0, 34, 10], r: 12 },
      { part: "head", region: "head", a: [0, 34, 6], b: [0, 31, 30], r: 13 },
      { part: "tail", region: "tail", a: [0, 0, 0], b: [0, -20, -70], r: 8 },
      { part: "key", region: "body", a: [-5, 3, 0], b: [5, 3, 0], r: 6.5 },   // the wind-up key: solid, and a missile's mark
    ],
    lamps: 30, lampSize: 13, lampOff: 0x23282f, lensOff: 0x30343a, eyeColor: 0x5ff1ff, eyeSize: 22, eyeDim: 0.6,
    weakRate: 4, weakPulse: [0.75, 1.2], weakOpacity: 0.95,
    shadeDir: [0.45, 0.8, 0.4], shadeLo: 0.66, shadeUp: 0.06,   // the flat palette's one baked light (titan.js tnShade)
    plateColors: ["red", "warning", "blue", "green", "cyan", "fire"], sparkColors: ["warning", "flame", "white", "fire"],
    sparks: 1400, sparkSize: 9, puffs: 600, puffSize: 30, puffOpacity: 0.85, debris: 48, poolR: 380,
    debrisRest: 0.5,   // (v219) a piece that lands on LAND rests there, its slide and spin kept by this much (it fell through before)
    arrowR: 3200, arrowMargin: 12, arrowInView: 0.85, arrowStep: 8, arrowGrid: 16,   // the edge arrow: within this of it, this far in from the edge, unless it is this far in view
    arrowLandAgl: 150,              // (v219) on an engaged approach the arrow goes only this low (on the glide, committed); higher it still points
    arrowPlaneMinPx: 24,            // (v219) ... and never less than this many pixels round him
    arrowPlaneR: 6,                 // (v219) metres round his own aircraft the arrow keeps off (in the chase view it never sits on him)
    shrugBoom: 0.35, shrugSpread: 16,   // (v219, out of the code) a glance-off's blast size, and how wide its sparks fly (m/s)
    // ---- v219, stage 2: ITS THREE ATTACKS (titan.js "THE ATTACKS"). Each: the eyes flash and a wind-up roar,
    // a MARK fixed where his straight-line flight puts him at the strike, a dotted path to it, then the strike
    // there. Nothing of an attack can touch him sooner than minLead after its flash (the parent's 5.5 s).
    atk: {
      provokeR: 260,                // provoked: his first hit on it this life, or him this near its middle (level) -- coming in from outside it.
                                    // An attack that HITS him satisfies it: provoked again only by his next hit, or by him coming in from outside provokeR
      landLat: 200,                 // for its attacks, an engaged approach is landing only within this of the runway's line
      startR: 900, giveUpR: 1000,   // an attack starts only with him this near; flown out beyond giveUpR while it winds up, it is given up
      faceDeg: 25,                  // a boulder or a beam only once it faces him within this
      gap: 5,                       // seconds from one attack's end to the next one's flash
      calm: 15,                     // after ANY reassembly of his (or a stand-down), no flash for this long:
                                    // calm + minLead > 20, so a hit is never followed by another within 20 s hands-off
      minLead: 5.5,                 // flash to the first moment anything of it can bang him, never less (with these timings a steer begun
                                    // within 3 s of the flash escapes -- the parent's line, 2026-11-15, measured by titan_checks' pinned rows)
      markMin: 150, markMax: 950, markSea: 15, markTop: 480,   // a boulder's or beam's mark: this far from its middle, this high over the sea
      flashHz: 3, eyeFlash: 1.7,    // the eyes flash yellow and white this often, this much bigger
      ringSeg: 48, ringTube: 0.09, ringMinFrac: 0.08,   // the mark's striped ring: its radius is what bangs, never under ringMinFrac of its distance from his eye ...
      ringStart: 1.8, ringSpin: 1.2,                     // ... closing in from ringStart times that to it as the strike comes, its stripes turning (rad/s): "keep out", not a hoop
      ringPulse: 0.12, ringPulseHz: 1.5,                 // it breathes this much, this often
      ringNearHide: 2.5, ringNearFull: 6,                // his eye within ringNearHide of its radii: no ring at all (a hovering helicopter IS its mark); full by ringNearFull
      ringNearHideChase: 1.1, ringNearFullChase: 1.6,    // ... from the chase view (the ring round HIM is the picture): gone only with the camera inside it
      beads: 26, beadPx: 24, beadPxSeat: 36, beadPulse: 3, beadNear: 30, // the dotted path: dots this many PIXELS across at any range (bigger from his seat); none within beadNear m of his eye
      ringSlideMin: 60,             // from his SEAT with his eye too near the mark, the ring is drawn slid back along the line to its eyes to ringNearFull radii -- never nearer the robot than this
      ringBand: 0.06,               // (the checks: the ring's band never more than this share of his screen)
      pathClear: 3, pathSkip: 130, pathBox: 40, tipLift: 2, refuseFor: 0.5,   // (pathBox: a solid this far round the path's box is tested; tipLift: the beam's walk tested this over the ground; a refused kind is not asked again for refuseFor s)
      ringSeenFade: 0.5,            // the ring counts as shown at this much of its fade
      ringFadeFloor: 0.4,           // a fading ring shrinks to this of its size
      glowStart: [30, 0.95],        // the one glow, made at load: size, opacity
      boulderBob: [9, 0.6], boulderSpin: [1.7, 2.3],   // in its hands it bobs (rad/s, m); it tumbles (rad/s, two axes)
      steamLife: 1.4,               // the beam's steam puffs
      smokeClearR: 250,             // at a flash, the smoke of his own bangs this near him or its mark is cleared (readability beats realism)  // a mark is refused if its path passes under ground or through a solid (this much clearance), past pathSkip m from the robot's middle
      seenEdge: 0.9, seenDots: 3,                        // "on his screen": inside this much of it (NDC), and this many dots of its path
      abandon: 0.6,                 // given up or interrupted: its pieces gone in this long (the boulder crumbles)
      crumble: { bits: 7, sparks: 30, spread: 14 },   // the junk and sparks a crumbling boulder makes, and how fast its sparks fly (m/s)
      tailBoom: 0.8,                // a missile into the tail through a swipe: the missile's own blast (traffic.js's size)
      bang: 0.8, shake: 0.8, overGround: 60,          // a hit on him: the bang's size (the same for the plane and the helicopter), the shake; put back at least this over the ground (as the mid-air)
      afterCards: 2,                // the cards shut: no flash for this long (never on the frame they close)
      tailIn: 1.0,                  // the tail swipe's pose comes in over this long
      glow: { charge: [20, 30], tip: 26, tail: 24 },  // the one glow's sizes: the beam's charge at its eyes (from, + up to), the beam's tip, the tail's tip
      strikeOver: 0.3,              // the ring stays this long past the strike's moment
      boulder: { wind: 3.0, fly: 2.8, r: 9, pad: 3, liveTo: 6.4, arc: 0.28, hand: [0, 14, 49], grow: 1.4, sinkAfter: 4,
                 g: 9.8, splash: [16, 10, 14, 1.6], landJunk: 6 },   // past the mark it falls (g); into water a splash ring (puffs, speed, up, life), on land a thud and junk
      // the beam SWEEPS in the upright plane through its eyes and the mark: it comes on pointing at the sea in front of
      // it (startAt of the way out), walks out across the water (to seaUntil of its reach) and then up to the mark
      beam: { wind: 3.0, reach: 3.0, hold: 0.7, r: 2.4, pad: 4, startAt: 0.3, seaUntil: 0.55, steamEvery: 0.05, humEvery: 0.3, opacity: 0.92 },
      // the tail: only when his mark is low and close behind or beside it; it coils away, then sweeps through the mark
      tail: { wind: 4.0, hitAt: 5.9, end: 6.9, back: 1.8, reach: 84, inner: 18, sector: 120, swing: 48, lift: 0.25,
              minH: 4, maxH: 46, pitchMin: -45, pitchMax: 25, pad: 3 },
    },
  },
  // ---- The monster truck (js/monstertruck.js): a loop of dirt west of the
  // motorway on the plains. Point at it and the truck roars off, jumps a ramp,
  // lands on a row of six junk cars and squashes them flat, then drives round
  // the loop home -- and the cars pop back up.
  // v142: THE BOOSTER ROCKET HE FLIES (heavy.js): the launch site's rocket, its
  // two side boosters peeling off by themselves and flown home to the site's
  // pads while the camera watches them.
  heavy: {
    sepAlt: 380,                    // the side boosters let go here: under the core's own first drop (stageAlt[0])
    sepPush: 16,                    // m/s outward as they part
    flipT: 2.5, glideT: 10,         // seconds to turn engines-first, and from separation to the top of the landing burn
    burnH: 110, burnT: 6, legsT: 2.5,   // the landing burn: from this high over the pad, this long; the legs over its end
    boomAt: 0.55,                   // the sonic boom this far through the glide
    watchHold: 2.5,                 // the camera stays on the landed pair this long before it goes back to him
    // the watching camera: no nearer or further than this, this high for its distance, looking from this way
    // (along the line of the two pads, a little from the road's side), a narrow lens, and how fast it swings there
    camNear: 90, camFar: 800, camUp: 0.12, camFrom: [-0.3, 1], camFov: 34, camLag: 4.5, camMargin: 1.35, padsBelow: 260,
  },

  // v235: THE SPACE SHUTTLE (shuttle.js) -- stage 1, part A: the pad, the climb, the boosters and the tank away,
  // orbit with the bay doors open. Every length below is in GAME metres (the models' scale is already in them).
  // Times are seconds from lift-off unless named otherwise.
  shuttle: {
    // ---- the models' frame (the source orbiter's metres, scripts/build_models.js): the orbiter's origin on the
    // stack, its three main engines' exits, the boosters' nozzle exits, the cockpit eye, the stack's middle
    seat: [0, 6.575, -20.613],      // the orbiter's origin in the stack's frame
    ssme: [[0, 5.6, 18.8], [-1.5, 2.5, 18.8], [1.5, 2.5, 18.8]],   // in the orbiter's frame
    srb: [[-7.48, 0.4, 0], [7.54, 0.37, 0]],                        // in the stack's frame (srbL, srbR)
    eye: [0, 8.2, -12.0],           // the seat: over the cockpit roof, in the orbiter's frame (inside it is all walls)
    stackMid: -27.5, stackLen: 55,  // along the stack (its -Z), from the boosters' nozzle exits
    baseLift: 1.5,                  // the nozzle exits stand this far over the pad's top (the hold-down posts)
    padOff: [-5, 0],                // ... this far (x, z) off the pad's middle: its east booster 4.7 m clear of the tower
    // ---- the count: hold the throttle; let go and it stands down, free
    count: 3, mainsAt: 2.4,         // 3-2-1, and the main engines light with this much of it left
    // ---- the climb: a path, not a flight model. Hands-off it reaches orbit, every time.
    az: 0,                          // its heading: 0 is the game's -z, out to the sea off California (6.4 km)
    accel: 3.5, accelGain: 0.15,    // m/s^2 off the pad, growing this much a second
    vMax: 160,                      // ... to this
    pitchStart: 7, pitchEnd: 26,    // the arc over from straight up, between these times ...
    pitchMax: 80,                   // ... to this far from vertical (deg)
    rollStart: 8, rollT: 6,         // the roll on to its back, once clear of the tower: when, and how long for 180 deg
    rollUpAt: 22, rollUpT: 5,       // ... and back over, heads up, after the boosters and before the tank (it falls away below)
    leanFrom: 175,                  // his drag leans it only once it is this high over the pad (the tower is 140 m)
    leanPitch: 6, leanYaw: 8,       // the most his drag can lean it (deg): drag up = nose up; and how fast it follows
    leanRate: 1.2,
    climbFloor: 60,                 // the climb never comes nearer the hills it arcs out over than this (m), once this far over the pad
    // ---- the boosters: away together, tumbling out, a parachute each, into the sea
    sepT: 20,                       // they let go this long after lift-off (about 750 m up)
    sepPush: 14, sepKeep: 0.82,     // m/s straight out from the tank; the share of the stack's speed they keep
    sepSpin: 0.6,                   // rad/s they tumble outward
    fallT: 22,                      // after the canopies have hung beside him (chuteAt, chuteHold): carried out over the sea, to the top of their descent
    chuteH: 170, chuteV: 16,        // canopies open this high over the water and bring it down at this
    chuteR: 22,                     // a canopy's radius (part B fix: big enough to read from the chase camera)
    sinkT: 2.5, sinkV: 3,           // after the splash it sinks this long, this fast (m/s), then it is gone
    chuteBleed: 2.2,                // under its canopy a booster's speed bleeds to the canopy's sink with this time constant (s)
    seaAhead: 600,                  // the splash point: this far past where the sea begins along the climb's heading
    seaAt: [398, -8200],            // ... or here, if nothing along the heading is sea (it always is today)
    // ---- the tank: away at the edge of space
    tankF: 0.5,                     // when the sky is this far into space (state.spaceF) ...
    tankMaxT: 40,                   // ... or by this long after lift-off, whichever is first
    tankLife: 14, tankDrop: 28,     // it tumbles away below him for this long, falling this fast (m/s) and gathering
    tankSpin: 0.3, tankSide: 6,     // ... turning over (rad/s) and drifting out to the side (m/s): clear sky between them in a second
    tankHold: { to: 5, ease: 0.8, near: 120, up: 0.12 },   // the camera holds the two side by side this long (s), easing; at least this far off (m), a little above
    // ---- into orbit: the engines cut, it rolls back over, rises to orbit and slows to a coast
    coastT: 7,                      // seconds from the tank going to orbit
    rollBackT: 5,                   // ... and in them it levels its nose, bay up
    orbitAlt: 1500,                 // over the pad's top
    doorsAfter: 1.2, doorsT: 4.5, doorsOpen: 100,   // the bay doors: start this long into orbit, take this long, open this far (deg)
    look: { yaw: 70, pitch: 22, rate: 45, settle: 0.8 },   // his drag in orbit: at most this far (deg), this fast (deg/s), easing home
    // ---- the Earth below him (his own sphere; the rocket's is untouched)
    earth: { r: 6000, gap: 330, spin: 0.012, fadeFrom: 0.55, tex: [2048, 1024], lands: 34, clouds: 220 },
    // ---- the show
    puffs: 520,                     // one instanced pool for every puff of it: the steam, the boosters' trails, the splashes
    trailEvery: 0.07, trailLife: 7, // the boosters' smoke: a puff this often per booster, lasting this long
    trailTop: 1150,                 // no trail above this over the pad
    camClear: 30,                   // a puff nearer the camera than its own size and this is not drawn (it would fill the screen)
    // ---- the cameras: chase from behind and to the side (the tower stands on its other side), the seat at the window
    // (orbitFit: in orbit the chase backs off until this many metres either side of the middle fill half the screen's width)
    cam: { pad: [190, 34, 8], climb: [170, 32, 18], orbit: [70, 46], orbitLook: [30, 4], orbitFit: 50, seatUp: 6, seatDown: 12, blend: 2.5,
           seatUpClimb: 80 },        // (round 2) on the pad and in the climb the seat looks along the body, up to this high (deg): the launch goes UP
    roar: 1, mainsRoar: 0.5,        // the bass voice (setRocketEngine): with the boosters, and the main engines alone
    // (part B fixes) the steam: white clouds billowing out SIDEWAYS from both sides of the pad at ignition, from
    // this far out of the stack's middle (clear of its flames), this fast, this big, this many a side every `every` s
    steamSide: { from: 58, out: 34, up: 5, r0: 10, r1: 36, life: 6.5, every: 0.1, n: 2 },
    // (part B fixes) the boosters' canopies, where he can see them: open this long after they let go, a while
    // beside him (the chase camera widening to hold both in frame with him), then carried out to their splash
    chuteAt: 2.2, chuteHold: 6.5, holdCam: { from: 1.6, to: 8.5, back: 0.55, ease: 1.8 },
    earthVeil: [360, 820],          // (part B fixes) the haze the ground fades into before his Earth fades in: fog near/far

    // ---- PART B: THE WAY HOME (shuttle.js, v235). He presses the house in orbit; nothing else is ever needed.
    home: {
      ahead: 8000,                  // the runway: the airport nearest the point this far ahead of him along his heading
      pickAlong: 0.2,               // ... arriving along his heading when it is at least this much along the runway's line (|cos|), else from the side he is on
      ringsShowAt: 0.55,            // the rings come up this share of the way through re-entry
      doorsT: 1.2,                  // the bay doors close ...
      turnAfter: 0.7, turnT: 2.2,   // ... and it turns tail-first: starting this long after the press, taking this long
      burnT: 3, burnRoar: 1,        // its engines fire this long, this loud (the bass voice)
      burnFlame: [1.5, 1.9],        // ... their flames this much wider and longer than at the launch (seen from the chase)
      burnSwing: 80,                // the chase camera swings this far (deg) round to the side as it turns, to see them fire
      seatBurn: { shake: 0.35, dist: 20, at: [0.85, 0.75], size: 1.5, op: 0.9 },   // (round 3) from the seat: the cabin shakes this much (m), and the engines' light comes up at the window's lower corners (this far out, share of the half-screen; this big, share of the half-height; this bright)
      reT: 16,                      // re-entry: from the burn's end to the hand-over (the top of the ring path)
      reLen: 4500,                  // ... over this far, along a curve from his heading to the path's
      reChord: 0.92,                // ... its start this share of reLen back from the path's top along the chord of the two headings
      reTau: 4,                     // ... slowing from very fast to the glide's speed with this time constant (s)
      flipT: 3, reNose: 32,         // it turns nose-forward, nose high (deg), over this long at re-entry's start
      sway: { bank: 40, off: 420, rate: 70, ease: 1.6, home: 0.35, gone: [0.62, 0.95] },   // his drag in re-entry: banks (deg), sideways at most (m), at m/s, easing; let go, back to the curve at this rate (1/s); the room closes over these shares of it
      glow: { peak: 0.95, rise: [0.12, 0.35], fall: [0.62, 0.9], body: 0.55 },   // the belly glow's opacity: peak, rising and fading (share of re-entry); (round 3) the ship's own glow from within at the peak (share of orange)
      vignette: 0, roar: 0.8, rush: 0.12,   // the window's orange edge (round 2: none -- it lay over the dash and the buttons; the belly's glow says it), the re-entry roar, the glide's quiet air rush
    },
    // the glider: a small energy model -- along its flight path gravity less drag (k V^2); its speed comes from
    // the nose. His stick is the plane's: attitude targets eased by TUNE.controlResponse / autoLevelResponse.
    glide: {
      bankLimit: 45, pitchLimit: 14, diveLimit: 22,   // his full drag: bank, nose up, nose down (deg)
      turnRateDeg: 15,              // heading rate at full bank (deg/s)
      g: 9.8,                       // (and the falling boosters' and tank's)
      kMin: 1.0e-4, kMax: 9.0e-4,   // drag: clean, and with the speed brake all the way out (the helper's limits)
      kE: 0.35,                     // the speed-only helper: how fast it trims the energy error (1/s)
      vStall: 46, vFull: 66, capLow: -20,   // the nose can come up fully at vFull; at vStall it is held to capLow (deg): slow, the brick mushes down
                                    // -- so a drag up held when slow flies nose DOWN, down to capLow, while the speed comes back
      band: 1300, bandEase: 200,    // the speed-only helper works within this of the path (m: the 16 aiming hands' worst is 1102, seed 6), fading out over the next bandEase m; beyond, plain drag (kOff)
      kOff: 1.6e-3,                 // ... and beyond it the glider's plain drag: held nose-up it sinks ~15 m/s, so a try off the path ends in well under a minute
    },
    // the way down, drawn for him: a straight lead-in, wide S-turns about the runway's line, then a straight final
    path: {
      slope: 8,                     // glide angle (deg), the whole way
      past: 200,                    // the path runs on past the far end of the runway this far (the pursuit's look-ahead, the flare, the roll-out)
      nextWin: 5,                   // a ring is the next one until he is this far past it along the path (m)
      aim: 260,                     // ... aimed at this far past the threshold (the flare floats him down near it)
      final: 1400, sLen: 3000, amp: 210, swings: 3, lead: 300,   // the final straight, the S-turns' length and amplitude, the lead-in
      step: 10,                     // path samples (m)
      nearFar: 400,                 // the nearest sample is searched about the last one, or everywhere when he is further than this from it (m)
      ringEvery: 420, ringFirst: 220, ringLast: 260, ringR: 38, ringTube: 3.2, ringTol: 1.15,   // rings: spacing, from the top, last before the threshold, size
      ringPulse: 0.12, ringAhead: 0.8, ringAheadColor: 0x2b93b8, ringGone: 25,   // the next ring's pulse; the later ones' size and colour; gone this far behind him (m)
      passWin: 600,                 // a ring counts as passed (his come-back point) once behind him along the path while he is within this of it (m)
      vGlide: 86, vLand: 70, vFrom: 1500,   // the speed the path wants: in the glide, at the threshold, slowing from this far out
    },
    assist: {
      back: 1.0,                    // after he lets go the wings level this long, then the assist flies the path again
      distMin: 30,                  // pure pursuit: the turn is worked out to a point at least this far off (m)
      look: 3.0, lookMin: 260,      // pure pursuit: a point this many seconds (at least this many metres) down the path
      bankMax: 0.85,                // of the bank limit
      kH: 0.06, gMax: 9,            // height error to glide angle (deg per m), at most this much off the path's angle
    },
    land: {
      gearS: 900, gearAgl: 110, gearT: 2,   // wheels down by themselves: this far out on the final (or this low anywhere); they take this long
      chordRings: 3,                // a landing having flown at least this many rings plays the landing chord
      wheel: 4.4,                   // the main wheels' bottom under the orbiter's origin (its belly), gear down
      flareAgl: 22, flarePitch: 7, flareSink: 1.7, flareBrake: 0.5,   // the auto-flare: under this (wheels over ground), lined up; nose up, settling at this sink; the speed brake at least this share out
      headTol: 35, sinkMax: 6,      // a landing: within this heading of the runway's (deg), at no more than this sink (m/s; the flare leaves flareSink)
      // ... anywhere on the airfield's flat, solid-free ground, x from lat[0] to lat[1] (the runways lie on x = 0). (round 3)
      // Measured, and held by a standing check (shuttle_checks, __shb.fieldSweepSlab, round 4), swept with him ON SHORT
      // FINAL there -- an airport's yards and furniture are drawn, and so solid, only near him (collision.js
      // isSolidHidden): the field and its roll-out to `stopBy`, and 20 m round both, are dry and within 1.5 m of the
      // airport's height (every 1 m) and answer no to the shuttle's own three questions -- touchdown, roll-out, approach
      // -- with his radius plus warnMargin (every 2 m, the cell's half-diagonal added). What bounds each (round 4; round 3's
      // fields, swept from the launch site, saw none of it): New York -x, its magnet yard (pillars from x -158, z -42..42;
      // a 62 m crane, a pad, a raised building to -244) -- was -320; New York +x, its control tower (150, +260) -- was 40,
      // when its apron trucks could be left at x 85: they are held at home now (landmarks.js apronHeld). California -x,
      // its tower (-150, +260) and parked airliners (x -160, z -70/0/70) -- was -138; California +x, its magnet yard
      // (pillars from 158) -- was 330. London -x, the ground falls away past -380 -- -356 as before; London +x, its tower
      // and airliners as California's -- was 138. Off the paving it rolls out on the grass, eased back to the centreline.
      field: [{ lat: [-116, 104] }, { lat: [-104, 116] }, { lat: [-356, 104] }],
      fieldEnd: [60, 20],           // ... from this far short of the threshold to this far past the far end (m)
      stopBy: 90,                   // rolling out, it is always stopped by this far past the far end (round 4: was 110; the ground past both ends of New York's and California's runways falls more than 1.5 m below the airport from 114 m out (CA -z) -- 117 (NY -z), 120 (CA +z), 123 (NY +z) -- and the sweep holds 20 m round the roll-out)
      wheelZ: 6.4,                  // the main wheels this far behind the orbiter's origin (its frame's +z)
      warnMargin: 8, warnStep: 0.3, // the alarm warns of a wall within this of his line (m, beyond his own radius), looked for at this step (s)
      rollBase: 0.5,                // rolling out, the registry is asked from this far over the ground (the wheels up)
      gearLat: 260,                 // on the final, the wheels come down only within this of the centreline
      roll: { head: 1.2, bank: 4, brakeIn: 1.5, chuteIn: 0.8, centreLook: 3, centreMin: 80, centreMax: 14 },   // roll-out: heading and wings eased (1/s), the brakes and chute biting in (s); back to the centreline: aimed at a point on it this many seconds (at least this many m) ahead, at most this far off the runway's heading (deg)
      derotT: 2.2,                  // the nose comes down
      brake: 2.8, chuteK: 1.4e-3, chuteAfter: 0.6, chuteOff: 12, chuteR: 6.5, chuteLine: 48, chuteLineW: 0.6,   // roll-out: wheel brakes, the drag chute (round 2: smaller, further back, on lines he can see; round 3: thicker, for the three-quarter roll-out camera, farther off)
      chuteDropT: 1.0,              // the chute let go: it collapses and is gone in this long
      chuteShape: { vent: 0.3, cap: 1.15, depth: 0.7 },   // (round 3) the drag chute's canopy: its crown's vent and its rim (rad from the crown), its depth (share of a sphere's)
      offEnd: 9,                    // off the runway's end (or the field's side) he stops hard (m/s^2): never stuck, never trapped
      stopT: 6,                     // stopped: the celebration, then back on the pad
    },
    // the belly's glow: [x, y, z, size, share of the peak] in the orbiter's frame (game metres), and the drag chute's root
    heatAt: [[0, -1, -25, 24, 1], [0, -2, -6, 31, 1], [0, -2, 14, 27, 0.9], [-11, 0, 6, 19, 1], [11, 0, 6, 19, 1], [-17, 0, 18, 13, 1], [17, 0, 18, 13, 1], [0, -1, -36, 16, 1]],   // (round 3: brighter, and the nose's; sized under the 40% cover the checks hold)
    chuteFrom: [0, 7, 28],
    orbitHold: [0.45, 1.6],         // into orbit: height error to climb rate (1/s), and how fast the climb rate follows (1/s)
    boosterSettle: 1.6,             // a falling booster swings upright under its canopy over this long (s)
    boosterLit: 0.45,               // ... and is lit from within by this share of its own colour, so it stays white under its canopy (round 3)
    fogVeil: [0.22, 0.52],          // the ground's haze closes over these shares of the way into space (state.spaceF)
    arrow: { size: 88, sizePhone: 66, phoneBelow: 430, pad: 8, pulse: 0.12, rim: 32 },   // (round 4) the arrow to the next ring off his screen: its size (px; on a narrow phone), its gap from the picture's edge, its pulse's scale, the ring's rim tested at this many points (32: 16 missed a sliver of ring in a corner)
    homeCam: { re: [125, 8, 70, 4], glide: [105, 26, 90, -10], roll: [70, 26, -40, 6], rollSide: 85, rollIn: 1.5, span: 70, seatDown: 7 },   // chase: back, up, look ahead, look up (m); on the runway (round 3: a three-quarter view from behind and rollSide to his right, looking back between him and the chute, over rollIn s); fit; the seat's tilt
    gearLook: { tyre: 0.8, leg: 0.55, width: 0.5, door: [2.6, 1.5] },   // the wheels as drawn (the orbiter's metres): tyre radius, leg, tyre width, door
    hideNear: 3000,                 // the toy world's hoops within this of the airport he is coming home to step out of the picture
    // v236: THE MISSIONS (shuttlemission.js), one drawn per flight when orbit begins. Lengths in the ORBITER's own metres
    // (raw: game = raw x shScale(), its origin, nose -Z, top +Y, port -X) unless named game; times in seconds.
    mission: {
      // (v238) the mission screen (input.js): a card acts only on a press this many frames after the screen came up -- the
      // second tap of a double tap on the shuttle's card never picks the mission under his finger (HUD-6, the toggles' 18)
      picker: { freshFrames: 18 },
      doorHide: 0.05,               // a satellite left in the bay is drawn only while the doors are open more than this share
      // the robot arm: its shoulder on a post on the port side of the bay, forward; two booms, a wrist and a hand that
      // holds the satellite from above; elbow always up, in the plane of the reach and `pole` (up, leaning to starboard: over the bay, never over the port door). stowTip: the hand's end, folded along the port side of the bay
      // (near full stretch, and the shoulder low in the trough, so the folded arm's top stays under the doors' hinge line,
      // 4.31: the closing doors sweep only above it -- measured off the GLB). `thick` booms
      // that read as an ARM from the chase camera, each with a yellow `band` (its length, at this share along it)
      arm: { shoulder: [-2.4, 3.3, -8.4], post: 1.71, upper: 7.6, lower: 7.0, hand: 1.3, thick: 1.05, joint: 1.3, finger: 1.1, fingerOpen: 38,
             stowTip: [-2.4, 3.1, 7.45], stowT: 2.4, skipStowT: 0.3, band: 0.7, bandAt: [0.72, 0.62], pole: [0.8, 1, 0],   // (v239 r2: 0.6 grazed the cabin's crest with the upper boom a third of the way up the slower lift -- SAT16, sampled now it creeps)
             bez: { reach: [4, 3], lift: [5, -2], stow: [2, 4] } },   // the hand's paths: how far up (raw m) its two handles stand over each end (the reach in, the lift out, the stow)
      // THE CAMERAS: each FITS what he needs into the part of the screen he can see (the picture between the dash and the
      // brow, inside the pillars, beside or under the buttons, clear of the mission's strip, `pad` px in), its direction
      // fixed in the ship's frame as the mission began. Chase: from behind and `elev` deg above, `az` deg to starboard,
      // eased in over `blend`; each step's framing eased over `ease` s. (v239) `az` from a screen `aspect[0]` wide to tall
      // to one `aspect[1]` (the aft window's): straight from behind on a tall screen, where the bay's length runs up it;
      // turned that far to starboard on a wide one, so its length runs across too and the three satellites stand apart
      // (`steep`: the three satellites to choose from are seen from at least that high, so the far one is not squeezed)
      cam: { elev: 50, az: [0, 70], steep: 70, pad: 18, ease: 0.5, blend: 1.5 },
      // the seat: the mission's window -- high behind the tail looking down and forward into the bay (`look`, raw, the eye
      // `dist` m behind and above it, `elev` deg down -- the first on a screen `aspect[0]` wide to tall, the second at
      // `aspect[1]`, between them in step), fitting each step's things along that line as the chase camera does
      aft: { look: [0, 4, 3], dist: 25.6, elev: [30, 50], aspect: [0.46, 1.33], az: [0, 70] },
      // v239: THE MISSION KIT (missionkit.js), shared by every long mission: the ladder, the touch law, the strip across
      // the top, the ghost hand, the target rings, the sight. Times in seconds of his flight; px in CSS pixels.
      kit: {
        // the help ladder, per step, from the last touch that made PROGRESS on it (none while the picker holds the world,
        // nor in pieces): t1 its target pulses harder; t3 a ghost hand shows the move; t4 (the parent's minute) the game
        // does it WITH him -- slowly, any touch takes it back, and what it did is kept. t4 is per STEP: past it, the help
        // finishes every part of the step left, one after another, each in its own `assist` time
        // (TUNE.shuttle.mission.sat.<step>.assist). (v239 r5, the parent's "visibly moves or goes": the old rung t2, "the
        // camera closes in", is GONE -- the choice's three satellites and the lift's whole way already fill the picture,
        // so it could not close in on every step; the rungs keep their numbers, 1, 3 and 4, and their times)
        ladder: { t1: 6, t3: 24, t4: 60 },
        // the touch law (A3): a target's hit radius `r` px (never under `floor`, the size a four-year-old's fingertip
        // finds); a tap lands and lifts inside it, any duration; a hold is a finger down inside it (wobble inside is
        // still a hold); the nearest target wins; a drag under `deadzone` of the stick's range commands nothing
        hit: { r: 48, floor: 44, keep: 2.5 }, deadzone: 0.12,   // (keep: a hold begun on a target stays on it within keep x its radius)
        // (v240, QUEUE note d) a finger CARRIED into a drag step (down as it begins) is not the step's drag until it has moved
        // `carryPx` from where it was then: a jittering finger stays the last step's
        carryPx: 12,
        // the strip: one picture per step, `icon` px (the current one `cur` px, glowing `glow`; a done one stamped with a
        // star), `gap` apart. Between the top buttons where they leave room for it; else in the band over them (from the
        // brow to the buttons), shrunk to fit there but never under `min` px. `pad`: its box's margin
        // (`topRow`: a button whose top is in this share of the screen's height is one of the top corners' -- the strip's row)
        strip: { icon: 34, cur: 46, gap: 6, min: 24, pad: 4, glow: "#5ff1ff", topRow: 0.34 },
        // the ghost hand: its size (px), one showing of the move (s); the beats of each showing (shares of it): a TAP pressed
        // by `tap[0]`, held to `tap[1]`, its ripple out to `tap[2]`; a HOLD pressed by `hold`; a DRAG carried from `drag[0]`
        // to `drag[1]`, lifted at `drag[2]`; pressed it shrinks by `press`; its ripple from `rip[0]` px, out by `rip[1]`.
        // (v239 r5, the law-reviewer: "keep pulling") a PULL (the lift, a wing, a skirt half) is a HELD pull: pressed by
        // `pullIn` s, carried along the whole way in the time his own held pull takes, kept down there `pullRest` s, lifted
        ghost: { size: 76, period: 1.8, tap: [0.35, 0.55, 0.85], hold: 0.2, drag: [0.15, 0.85, 0.92], press: 0.12, rip: [10, 50], pullIn: 0.3, pullRest: 0.6 },
        // the big numeral while the strip is up: its middle at `top` of the screen (the sky class's own, #bigNum.sky), or
        // lower if that would put its box over the strip -- never over the strip (`gap` px under it), even at the start
        // of its beat (`beat`: the scale #bigNum's numBeat starts each digit at, index.html)
        num: { top: 0.22, gap: 8, beat: 1.5 },
        pulse: { rate: 5, base: 0.06, strong: 0.2 },   // the target rings: their pulse (rad/s), its size steady and from t1
        ring: { width: 6, edge: 3 },                   // the target rings (px): the bright line, the dark edge each side
        // (v239 r2, C5) one cue per gesture: a TAP's ring pops a ripple out to `pop` x its size every `popT` s; a DRAG
        // ALONG's track and step 9's carry chevrons `chev` px, `gap` px apart, running `rate` px a second the way to pull;
        // a DRAG TO's handle on what he moves is `handle` px across
        // (`bull`: step 9's bullseye, its two rings at these shares of a ring's size)
        cue: { pop: 1.6, popT: 1.1, chev: 22, gap: 46, rate: 70, handle: 30, bull: [0.62, 0.25] },
        // (v239 r2, C3) the count's digit: the first of these places (fractions of the screen, across x down) that keeps it
        // clear of his target and the thing he holds (and of the strip and the dash); else the clearest; smaller, by
        // `shrink`, only where nothing is clear at its own size
        place: { xs: [0.5, 0.25, 0.75, 0.12, 0.88], ys: [0.22, 0.36, 0.5, 0.64, 0.78, 0, 0.92], shrink: [1, 0.8, 0.65] },
        // (v244, the parent from his playtest: "everything he must touch is on screen and clear") THE REACH: the safe rect
        // is the screen less `margin` px on every side and less every control shown (the buttons, the strip, the dials,
        // the cockpit's frame), measured from the live page; each step's camera is corrected (turned where it stands, so
        // nothing passes in front of anything else, and pulled back along its look) until every target with its touch radius, its track and where it goes sit in
        // it, in at most `passes` measured tries; a step whose points move out of it is framed again only with no finger
        // down, at most `refits` times a step; a thing he carries is held inside it (its middle a touch radius and
        // `keepPad` px in: its carry is measured a frame ahead of where it is drawn, and the camera may still come a few px
        // after he lets go -- reframed at once where he left it, the camera easing between two framings that both hold
        // it, up to ~25 px on the iPad upright); a fit lands `slack` px inside the rect, so the camera's last 2% and the next frame's rounding never ask for a refit)
        // (`settleK`: a step's targets first wait until its camera is within this share of its own distance, as well as its act's
        // `cam.settle` metres; inside `cam.settle` the camera eases its last part in `tail` of its usual time, so the
        // wait is hardly longer; a step is framed again only once its camera is within `refitK` of its distance, all but
        // come: framed again sooner, the few px it still had to come were taken for a step out of the rect; a pull along a
        // path of several legs is framed for the whole way still to go, `pathN` points of it, his touch radius each)
        reach: { margin: 24, passes: 10, grow: 1.04, refits: 3, keepPad: 32, slack: 8, settleK: 0.02, refitK: 0.004, tail: 0.35, pathN: 24 },
        // (v252, the parent: "sometimes the shape doesn't match the thing") where a thing goes is drawn as its OWN outline
        // as it will sit there (missionkit.js mkSeatShape): `grid` cells across the thing's box it is traced on, at most
        // `pts` points; its dashes run `dashRate` px a second; `w` its drawn half-width (stroke and edge), for the reach
        shape: { grid: 56, pts: 72, dashRate: 24, w: 6 },
      },
      // v239: THE SATELLITE, REBUILT LONG (shuttlemission.js), ten steps. Raw metres (the orbiter's frame) unless named.
      sat: {
        // the three satellites, all there from the first play (the drum is a choice, never an unlock): standing in the bay,
        // their middles at `bay` -- the gold box (fore), the blue dish-topped one (middle), the silver drum (aft); the
        // grapple pin `grip` over the middle (the hand's end on it). (The fore one stands far enough aft of the shoulder that
        // the arm reaching it keeps its upper boom inside the bay's lining: 1.4 m nearer, the elbow-up pose leant the boom
        // through the forward wall under the rim -- no pole clears that; only distance does. Measured: SAT16, the boom's
        // four edges cast against the doors and the hull. And at 3.5 m up, every one's nozzle clears the bay's floor, 1.71:
        // at 3.3 the gold's and the drum's poked through it)
        bay: [[0.7, 3.5, -3.4], [0.7, 3.5, 1.0], [0.7, 3.5, 5.4]], grip: 1.75,
        // (v239 r5, the parent's: "keep every step brisk: no single held pull longer than about 5 seconds") every held
        // pull (the lift, each wing, each skirt half), every hold (the doors, the release, the booster's count) and every
        // rate-capped drag at full stretch (the reach, the sight, the slide back) is done in at most `briskS` s of holding
        briskS: 5,
        // 1 DOORS: a finger down anywhere off the buttons opens them `rate` a second while it stays down; let go, they stop
        // (v239 r2, the supervisor's pacing: a hold of 8 s, the doors visibly creeping; v239 r5, the parent's briskS: 4.3 s)
        // (v239 r3) `at`: where its ring is drawn (raw, over the bay's middle: it only says where the doors are); the sun's
        // sweep along the bay `sweepT` s, at `sweepY` up from `sweepZ[0]` to `sweepZ[1]` (raw), `sweepK` of `sweep` across, at
        // most `sweepOp` bright
        doors: { rate: 0.23, assist: 6, pay: 2.5, sweepT: 1.6, at: [0, 6.2, 0], sweepY: 5.2, sweepZ: [-9, 9], sweepK: 0.5, sweepOp: 0.7 },
        // 2 CHOOSE: a tap on one; from the tap to the end it is lit (its paint lifted by `glow`, `lit` of it; brighter still
        // in the choice's own moment) and the others dimmed to `dim` of theirs. The help picks `pick` (the gold one)
        // (v239 r3, the critic: a lit white or silver paint bloomed to a white ball) no paint's own glow lifted past `emMax`
        // of each channel, so the lit one keeps its detail; the choice's halo `halo` game m across x his scale, pulsing
        // `haloPulse` of itself at `haloRate` rad/s, `haloOp` bright
        choose: { assist: 1.2, pay: 2.0, pick: 0, lit: 1.0, dim: 0.32, glow: [0.34, 0.29, 0.13], emMax: 0.36, halo: 5.5, haloPulse: 0.08, haloRate: 6, haloOp: 0.55 },
        // 3 REACH: the hand rises to `ready` (over the bay's middle, `up` m over the grapple pins) in the choose's payoff,
        // then his drag moves it by the screen at `rate` m/s (full drag) in that plane, inside `pad` m round the hand's
        // start and the satellite; within `snapR` of the pin -- or with the hand drawn within `snapK` of a touch radius of
        // the socket on the pin (v239 r2: the socket is drawn ON the chosen one's pin) -- it snaps down on to it over `snapT`
        reach: { up: 2.4, ready: [-0.6, -1.0], rate: 0.8, snapR: 1.7, snapK: 0.6, snapT: 0.8, pad: 1.4, assist: 4, pay: 1.0 },
        // 4 CAPTURE: the sight (a circle `size` of the picture's short side, `sizePx` px at least and at most): the target
        // mark starts at `start` (of the sight's radius) and his drag moves it at `rate` radii a second the way he drags;
        // inside the big circle (`rIn`) it turns green and latches, and the snares twist shut over `closeT`
        // (`hover`: the open hand's height over the pin, m, until it closes)
        // (v239 r3, the critic: his eye went to the ring, not the dot he drags) the mark is step 3's handle -- a knob `markR`
        // of the sight's radius across its middle, never under `markPx` px, pulsing -- and the ring is step 3's dashed socket;
        // the knob latches once its middle is within `rIn` - `markR` / 2 of the socket's, and is drawn home to the middle as
        // the snares close. (v239 r3 again: the knob is step 3's handle -- `markPx` px, the kit's cue.handle -- and the
        // socket opens to the knob's size + `socketPad` px where the sight is small, so the knob can sit inside it; the
        // latch then counts in those sizes)
        capture: { start: [0.62, -0.42], rate: 0.12, rIn: 0.34, markR: 0.2, markPx: 30, socketPad: 8, closeT: 1.2, assist: 3, pay: 1.5, size: 0.42, sizePx: [150, 240], nudge: 0.9, hover: 0.35 },
        // 5 LIFT: his drag up raises it along its way out (the screen length of that way, never under `floorPx`, is a
        // whole lift) to the hand at `top`; it sways (`sway` deg per unit of lift a second, a spring `swayK`/`swayD`)
        // and settles. The drum, at the top, rolls out spinning: `spin` turns over `spinT` (the payoff as long).
        // (v239 r3, the parent's brief: "hold-to-go creeps, letting go stops") it rises `creep` of the whole lift a second
        // while his finger is down and pulled along its line past the drag's deadzone -- and only then: let go and it stops
        // where it is (never falls back); `floorPx` is also its cue's track at its shortest
        // (v239 r5, the parent's briskS: `creep` 0.23, a held lift of 4.3 s -- was 0.042, 24 s. `swayZ`: its fore-aft sway,
        // this share of its sideways one. The cue's track ends where the lift ends: the satellite's own way, no floor)
        // (v239 r5, the parent's, 2026-12-09: a named exception; the arithmetic: 205 px picture, the start ring 54, the
        // satellite's half box 26, hand and wrist above) on a picture (the clear rect) shorter than `shortPic` px -- of the
        // four screens only the 844x390 phone's, both views -- the lift's travel floor is `floorPxShort`, not `floorPx`
        lift: { top: [0.4, 12.5, -1.0], bez: [3.5, 1.0], floorPx: 120, shortPic: 260, floorPxShort: 95, creep: 0.23, assist: 5, pay: 2.6, sway: 9, swayZ: 0.6, swayK: 14, swayD: 4.5, spin: 2, spinT: 2.4 },
        // 6 ANTENNAS: a tap on each folded one springs it out over `springT` (overshoot `over`); the help springs one every `assist`
        // (v239 r2: three on every satellite; a folded one's ball `folded`, a sprung one's `sprung`)
        antennas: { len: 1.5, springT: 0.5, over: 0.3, assist: 1.2, pay: 2.5, folded: 0xe0483e, sprung: 0x36c46a },
        // 7 WINGS: his drag along each wing's line ON THE SCREEN unrolls it (the screen length of the whole wing, never
        // under `floorPx`, is a whole unroll), from wherever he lands; full, it locks and lights. The drum: its skirt
        // drops the same way, along the drum's line, in two halves. The help unrolls each in `assist`. (v239 r3, hold-to-go)
        // each unrolls `creep` of itself a second while his finger is down and pulled along its line past the deadzone, and
        // only then; full, it lights over `litT`. The skirt's cue: its track `skirtOut` of the drum's radius out beside the
        // half he pulls, as long as the half's own drop on the screen (v239 r5: it ends where the half ends -- no floor).
        // (v239 r5) `ringAt` 0.3 (was 0.4): a wing's ring nearer its root, so its track (from the ring to the tip) is drawn
        // at least `floorPx` long with no clamp. `creep` 0.23, the parent's briskS: a held wing (a skirt half) in 4.3 s -- was 0.068, 14.7 s. A wing's
        // own line on the screen at least `floorPx`; the skirt half's own DROP on the screen at least `skirtFloorPx` (the
        // parent's: "the skirt check must measure the skirt")
        // (v239 r6) `skirtFloorPxShort`: the parent's, 2026-12-10: a named exception, like the lift's; the arithmetic: a
        // ~206 px picture, drum + hand + dropped skirt ~5.7 m tall, the 1.5 m drop ~54 px. It applies ONLY where the
        // picture (the clear rect) is shorter than `lift.shortPic` -- the one definition of a short picture; of the four
        // screens only the 844x390 phone's. The wings keep `floorPx` there.
        wings: { len: 4.4, w: 1.3, skirt: 1.6, skirtX: 0.7, floorPx: 90, skirtFloorPx: 90, skirtFloorPxShort: 52, creep: 0.23, assist: 2.5, pay: 2.0, lit: 0.85, litT: 0.5, ringAt: 0.25, clearStep: 0.05, clearMax: 0.6, skirtOut: 0.1 },
        // 8 RELEASE: a finger held on the hand opens the snares `rate` a second; open, the satellite floats `rise` m up
        // over `riseT` and stays there (the drum spinning `spin` rad/s like a frisbee)
        // (`skipRise`: on the house, how far a held one is whisked up and away, m)
        // (v239 r5, the parent's briskS: `rate` 0.23, a hold of 4.3 s -- was 0.16, 6.25 s)
        release: { rate: 0.23, rise: 3.0, riseT: 2.2, assist: 2.5, pay: 2.5, spin: 0.8, skipRise: 36 },
        // 9 BACK AWAY: his drag slides the ship (a DRAWN offset of the model, never sh.P or sh.V) by the screen at `rate`
        // m/s over a diamond (`lat`, `fore` m: left, right, and toward the tail), into the ring at its tail corner (`ringR`
        // m); within `rIn` of its middle it turns green and latches. After the payoff the offset eases out over `undockT`
        // (on the house, `offOut`)
        // (`pulse`: the ring's breathing, a share of its size at `pulseRate` rad/s, until he is in)
        // (v239 r5, the parent's briskS: `rate` 1.7, a full drag in 4.3 s -- was 0.9, 8.0 s)
        back: { lat: 7, fore: 9, rate: 1.7, ringR: 4.2, rIn: 1.8, assist: 4, pay: 2.0, offOut: 0.6, undockT: 2.5, tube: 0.18, edge: 0.07, pulse: 0.06, pulseRate: 6, reachN: 16 },   // (v244 `reachN`: points round the ring the reach frames)
        // 10 BOOSTER: a finger held on the satellite counts 3-2-1 (the launch's law: let go and it stands down, the next
        // hold starts from 3) at one digit every `beat` s; at its end the booster lights and it climbs `climb` m over
        // `climbT` to a star, and the picture arrives on the bay's control screen. `pay`: the climb and the picture held
        // (v239 r3, the critic: the payoff was not in the picture) it climbs along `dir` (the ship's frame as it let go: up and
        // ahead, AWAY from the camera behind, so it goes up the picture and shrinks); its flame under it `flame` m (x his
        // scale) and never under `flamePx` px across; the star it becomes `star` m and never under `starPx` px, `starOp`
        // bright, and it STAYS (drawn while it is inside the picture he can see); from the firing to 3/4 of its climb, it
        // rises at least `upPx` px up the picture
        // (v240, QUEUE note a) the wings' view on a tall screen (`elev[0]`) 38 deg down (was 60): from 60 (and still from
        // 42) the dish's second wing lay wholly over the dimmed gold one in the bay below, from its root to near its tip;
        // `wings.ringAt` 0.25 (was 0.3) so the first wing's track stays over its floor seen lower
        // (v240, QUEUE note c: "a real flame shape, bigger") the glow `flamePx` 90 (was 60); under it a flame's shape, two
        // cones `flameLen` m long, never under `flameLenPx` px, `flameW` of their length across, tips back along its way
        // (v239 r5) the flame `flameOp` bright, flickering `flicker` of its size at `flickerRate` rad/s, `flameBack` m (raw)
        // behind the satellite's end; the star grows to `star` m over `starGrow` of the climb, to `starPx` and `starOp` over
        // `starIn` of it, twinkling `twinkle` of its size at `twinkleRate` rad/s
        booster: { count: 3, beat: 1.6, climb: 70, climbT: 7.0, pay: 14.0, assist: 0, star: 14, flame: 3.2, dir: [0, 0.4, -1], flamePx: 90, flameLen: 6, flameLenPx: 130, flameW: 0.32, starPx: 34, starOp: 1, upPx: 60,
                   flameOp: 0.95, flicker: 0.15, flickerRate: 40, flameBack: 0.6, starGrow: [0.4, 1], starIn: [0.2, 0.6], twinkle: 0.1, twinkleRate: 5 },
        // the bay's control screen (its middle, raw; `w` x `h` m; tilted back `tilt` deg toward the tail): dark until the
        // payoff, then the picture from the satellite fades in over `fadeT`
        // (v239 r2, C7) at the payoff the camera frames it at least `minPx` across its short side, once the star has
        // twinkled out over `hold` s at the top of its climb
        screen: { at: [1.0, 4.9, -8.5], w: 3.2, h: 2.1, tilt: 40, fadeT: 1.2, hold: 1.2, minPx: 80 },
        // (v239 r2, C2) what each step needs drawn at least `minPx` across (the hand that carries it `handPx`) and seen past his own ship (its middle, and
        // `seen` of its outline); the seat's window looks down into the bay `elev` deg (tall screen .. wide)
        // (v239 r3: step 7's satellite `wingPx` at least -- twice the ~51 px it was drawn in the portrait seat -- on every
        // screen, framed close on the wing he unrolls)
        view: { minPx: 50, handPx: 32, wingPx: 100, seen: 0.8 }, seat: { elev: [70, 60] },
        // (v239 r2, N3) the cameras' framing: each step's things as balls (raw m) -- a satellite folded `satR`, the pin
        // `pin`, the hand `hand` (over the drum at its skirt `skirtHand`), the hand's height `top`, a part
        // `part`, the satellite's own ball past its half `pad`, the skirt's `skirtR`, a wing's end `wingEnd`, the ship's
        // middle `ship`, its sides `side`, a free one `spanK` of its span, the climb's star `climb` (its glow's half), room
        // under the skirt `skirtRoom` x its drop, the screen `screenK`
        // of its size (`screenFar` before the picture); then fitted to `fill` of the picture over `passes`
        // (v239 r3) `doorsBox`: the bay's corners framed at the doors (raw). `views`: the steps whose things must run a
        // certain way on the picture, each seen from its own direction (both views; deg, a tall screen .. a wide one):
        // the lift UP the picture, a wing (gold, dish) unrolled across it close, the skirt dropped down it, the climb away.
        // (v239 r5, the parent's "frame the skirt closer": the skirt's view from a little BELOW the drum (elev -25), square
        // on (az 0), its tracks `skirtOut` 0.1 of the drum's radius out, the hand `skirtHand` 0.6 over it, and a view's own
        // `fill` -- the skirt's 0.98 -- so the drop is >= skirtFloorPx on the iPad both ways and the portrait phone)
        // up it (from behind, low). `climbEnd`: the star's ball at the top of the climb
        // (v239 r3 again) the lift's view is each satellite's own (gold, dish, drum: swung aside so its way up passes beside
        // the ones in front of it, never over them); `wrist`: the wrist's ball (raw, its drawn size); `near`: no fitted
        // point nearer the camera than this (raw), the climb's near end and far end fitted together; `ringPad`: px
        // round a target's ring when the camera keeps it whole (its sway and pulse)
        cam: { doorsBox: [[-5.4, 6.4, -9.6], [5.4, 6.4, -9.6], [-5.4, 6.4, 9.6], [5.4, 6.4, 9.6], [-3, 1.5, -9.6], [3, 1.5, 9.6]],
               views: { lift: [{ elev: [40, 25], az: [25, 60] }, { elev: [30, 30], az: [60, 60] }, { elev: [30, 30], az: [60, 60] }], wings: { elev: [38, 45], az: [60, 0] }, skirt: { elev: [-25, -25], az: [0, 0], fill: 0.98 }, climb: { elev: [10, 10], az: [0, 0] } },
               climbEnd: 3, wrist: 0.9, near: 4, ringPad: 6,
               // (v239 r5) `settle`: the camera within this (raw m) of its framing -- a wing's track is drawn only then;
               // `endPad`: px round a track's end chevron when the camera keeps the track whole
               settle: 0.2, endPad: 2,
               satR: 1.9, liftR: 1.5, pin: 1.8, hand: 1.4, skirtHand: 0.6, top: 1.0, part: 0.6, pad: 0.3, skirtR: 2.4, wingEnd: 0.6, ship: 3, side: 2.6, spanK: 0.8, climb: 7.5, skirtRoom: 2.5, screenK: 0.42, screenFar: 0.6, fill: 0.94, passes: 12 },
        // the satellites' sizes (raw m): the gold box, the blue box under its dish, the drum (radius, height)
        gold: { w: 2.0, h: 2.4 }, dish: { w: 1.8, h: 2.0, dishR: 1.05 }, drum: { r: 1.1, h: 2.3 },
        sweep: 26,                   // the sunlight's sweep across the bay (game m across)
      },
      // v240: THE DOCK, REBUILT (shuttlemission.js): the second ACT, "dock and unload at the station", twelve steps on the
      // mission kit, at v239's size (the parent's 2026-12-09: a brisk act of about 2 minutes, no held pull over about 5
      // s). It replaces v237's dock under the same key and card. Raw metres in the ACT's frame (the ship's frame as the
      // act began, its origin his ship's: x to starboard, y up, z toward the tail) unless named; his ship's drawn offset
      // is (lat, oy, fore): across, up, AHEAD (z = -fore). Times in seconds of his flight; px in CSS pixels.
      dock: {
        // (A8, the supervisor's cap) no single passive interval (a payoff, the roll between patches, the station's growth
        // after a snap, the module's carry, the loop) longer than `passiveCapS`; (the parent's) no hold or held pull longer
        // than `briskS` from rest
        passiveCapS: 4, briskS: 5,
        // WHERE THINGS ARE (offsets of his ship, (lat, oy, fore)): the box he parks in (`box`), the front of the port where
        // the cross-on-cross approach begins (`front`), and docked (`docked`: `creep` m over the front). The station's
        // port (its middle, facing down) is over the collar's ring when docked: the ring's top `ringTop` over his origin,
        // `ringZ` along him (raw), and the port `portUp` over the ring at contact.
        at: { box: [0, 0, 12], front: [0, 4, 36], creep: 5, ringTop: 9.1, ringZ: -5, portUp: 0.75 },
        // the station (built on its own stream; v237's model and colours kept, its port facing down, on a short tunnel
        // `tunnel` long to a NODE, a box `node` m a side, with the hatch on its starboard face and the berth for the module
        // on its port face; over the node the core with its windows, its two arms and four panels). `scale`: the core's
        // model numbers (scene.js's station) times this. `glow`: its emissive, so it reads on black space
        station: { scale: 0.85, tunnel: 2, tunnelR: 1.8, portR: 2.4, portTube: 0.45, node: 5.2, rings: 3, arm: 4, glow: 0x3e454e, blink: 1.2, tipBlink: 0.5,
                   model: { coreR: 4.5, coreLen: 20, armLen: 30, armH: 1.4, armD: 5, armY: 6.5, panelW: 13, panelH: 0.5, panelD: 7.5, panelX: 10.5,
                            winPer: 6, winUp: 2, winSpan: 14, winR: 4.6, win: [1.4, 2.6, 0.3], armWin0: 6, armWinStep: 2.2, armWinZ: 2.55, armWin: [1.2, 0.8, 0.15],
                            tipR: 0.6, order: 0.8, shine: 50, spec: 0x4a5058 },
                   colors: { hull: 0xc9ced6, node: 0xb4bcc6, arm: 0x9a9ea6, panel: 0x2b4fb0, gold: 0xd8b04a, dark: 0x2f3a48, lit: 0xfff2b0, port: 0x5ff1ff,
                             tipOff: 0x3a0c0a, tipOn: 0xff4a3a, tipLit: 0x7cff5a, collar: 0x8a929c, ring: 0xf2f4f7, hatch: 0xdfe4ea, wheel: 0xe0483e, inside: 0xfff6d8,
                             bell: 0xd8a62c, rack: 0x3a4250, berth: 0xffd23e, module: 0xf2f4f7, moduleBand: 0x2f6fd0, box: 0x5ff1ff, boxIn: 0x36c46a, sweep: 0x7cff5a, lock: 0x36c46a } },
        // the collar his ship docks by (v237's, kept): a tube from `at` up to its ring (`ringR`, tube `ringTube`), standing
        // `top` up when out and folded to `low`, rising with the doors from `riseFrom` open; folded on the house in `skipDownT`
        collar: { at: [0, 0.5, -5], r: 1.1, ringR: 2.0, ringTube: 0.3, top: 8.8, low: 1.6, riseFrom: 0.5, skipDownT: 0.45, downT: 2.4, flare: 1.15, tubeGlow: 0x23272c, ringGlow: 0x585c62 },
        // ---- THE TWELVE STEPS ----
        // 1 APPROACH (a drag ALONG the dotted path): the station far ahead, a dot (`far` past its place, along a curve
        // bowed by `bow`); while his finger pulls along the path it comes `creep` of the way a second, and only then; it
        // stops where it is when he lets go (the path never moves). Payoff: it fills out, the lamps on its tips blink on
        approach: { far: [140, 90, -620], bow: [80, 10, -250], creep: 0.23, assist: 5, pay: 2.4, samples: 24,
                    // (v240 r3, the critic: the station a speck at the start) something to aim at from the first frame: a
                    // glowing marker round the station, `aimMark` px across (pulsing `aimPulse` at `aimRate`), fading as the
                    // station itself grows past `aimPx` -- what he aims at is never under `aimPx`
                    aimPx: 60, aimMark: 84, aimPulse: 0.1, aimRate: 4, aimOp: 0.95 },
        // 2 RADAR LOCK (a hold anywhere off the buttons): a dish on his nose (`dish`, raw, `dishR` m), a sweep from it
        // narrowing on to the station from `sweep[0]` deg either side to `sweep[1]` as he holds, `rate` of the lock a
        // second, `swing` rad/s back and forth; let go and it stops. Payoff: a lock ring snaps round the station from
        // `snap` x its size over `snapT`, a chime
        lock: { dish: [0, 4.6, -12.5], dishR: 0.9, rate: 0.23, sweep: [34, 1.5], swing: 3.2, assist: 4, pay: 2.0, snap: 2.4, snapT: 0.35, ringPx: 1.25 },
        // 3 PARK (a drag TO the box): his drag slides the ship by the screen at `rate` m/s (full drag) in the plane of its
        // wings, within `pad` m of the line from where it is to the box; within `snapR` m of the box's middle (or drawn
        // within `snapK` of a touch radius of it) it snaps in over `snapT`. Payoff: the box green, a bob `bob` m, damped
        // (`bobK`, `bobD`). The box `boxSize` m (w, h, d)
        park: { rate: 3.2, pad: 6, snapR: 2.4, snapK: 0.6, snapT: 0.5, assist: 4, pay: 2.0, bob: 0.9, bobK: 26, bobD: 3.5, boxSize: [30, 12, 44],
                // (v240 r2) the bob's kick (x `bob`); the box's bars `barW` m, `barWIn` once he is in it, filled `fillOp` (the
                // critic: the green box thin against the green land)
                bobKick: 6, barW: 0.35, barWIn: 0.9, fillOp: 0.3 },
        // 4 THE BACKFLIP PHOTOS (three taps): his ship rolls belly-up by itself (about its own middle, `pivot`), `roll`
        // deg a second, ONLY while no finger is down (A3); it stops at each patch's angle (`stops`, deg) and stays there
        // until the patch is tapped; tapped, a flash on the patch and its tiles fill in white over `fillT`. After the third
        // it rolls on round to level. The patches: on the belly at `patches` (raw: x, y, z), `patchW` m across
        flip: { pivot: [0, 2.5, 0], roll: 60, stops: [125, 180, 235], patches: [[0, -0.6, -12], [0, -0.9, -1], [0, -0.7, 10]], patchW: [4.2, 3.2], fillT: 0.45, flashT: 0.5, assist: 1.5, pay: 1.2 },
        // 5 ROUND TO THE FRONT (a drag ALONG the arc): from the box round under the station to the front of its port (the
        // cross's start, step 6's), by a curve bowed `bow` m (raw, at each end); his pull moves him `creep` of it a second,
        // only while he pulls. Payoff: the port's cross lit
        arc: { bow: [[0, -9, 10], [0, -9, -9]], creep: 0.23, assist: 5, pay: 1.6, samples: 24 },
        // 6 CROSS-ON-CROSS (one finger: a drag that centres, the same finger held to creep): the sight (`size` of the
        // picture's short side, `sizePx` px) with the station's cross in its middle and his cross at a start (one of
        // `starts`, in radii, each flight the next: never the same twice running); his drag moves his cross `rate` radii a
        // second; within `snapIn` it snaps on over `snapT` and stays on while his finger moves less than `release` px from
        // where it snapped (a lift keeps it). Snapped and held, the ship creeps up `creep` of the way a second and the ring
        // shrinks from `ring[0]` to `ring[1]` radii; off the cross nothing creeps. His cross is `crossK` of the radius.
        // The ship is `slideK` m off for each radius his cross is off. Payoff: contact -- the latches catch (a clunk), the
        // ship and station bounce `bounce` m, damped (`bounceK`, `bounceD`)
        cross: { size: 0.42, sizePx: [150, 240], starts: [[0.62, 0.4], [-0.6, 0.42], [0.58, -0.44], [-0.55, -0.46]], rate: 0.5, snapIn: 0.16, snapT: 0.25, release: 70,
                 creep: 0.32, ring: [0.86, 0.26], crossK: 0.34, slideK: 6, assist: 5, pay: 2.0, bounce: 0.5, bounceK: 30, bounceD: 4, markPx: 34,
                 // (v240 r2) `creep` 0.32 (was 0.23): the whole gesture, the drag to the snap AND the creep, by touches in
                 // briskS (DA25); the contact's kick (x `bounce`) and the station's share of the bounce
                 bounceKick: 8, bounceSt: 0.4 },
        // 7 HARD DOCK (a hold anywhere off the buttons): the ring pulls in `pull` m and `hooks` hooks close round the
        // collar one by one, `rate` of them a second while he holds. Payoff: all lit, a clunk
        hooks: { n: 12, rate: 0.23, pull: 0.4, r: 2.75, size: [0.9, 0.6, 1.2], assist: 4, pay: 1.4 },
        // 8 THE HATCH (a drag ROUND a curved track): its wheel turns only while his finger moves along the track's way on
        // the screen at `minSpeed` px a second or more, `creep` of the turn a second; the track `trackK` of the wheel's
        // radius out from its middle, over `arc` deg; the wheel turns `turns` times in all. Payoff: the hatch swings open
        // over `openT` and the light spills out
        hatch: { r: 1.6, wheelR: 1.0, creep: 0.23, minSpeed: 40, arc: 270, from: 135, trackK: 1.9, turns: 1.25, samples: 28, assist: 5, pay: 2.4, openT: 1.0, spill: 9, spillOp: 0.7 },
        // 9 THE BELL (a tap): a brass bell beside the hatch (`at`, on the node's face); tapped, a DING and the station's
        // windows light one by one over `litT`, from `litWait` after it (the camera standing back to the whole station
        // meanwhile, every window in the picture as it lights). Payoff `pay` (the windows lit)
        bell: { at: [0, 1.6, -2.2], r: 0.55, swing: 0.5, swingK: 18, swingD: 2.5, assist: 1.5, pay: 3.4, litWait: 0.7, litT: 2.4 },
        // 10 THE CARGO MODULE (a drag TO the berth, with the arm): the module (`r`, `h` m) stands in the bay at `bay` (its
        // middle, raw in his ship), held by the arm's hand `grip` over it from the bell's payoff (the arm reaching it over
        // `grabT`); his drag moves the hand by the screen at `rate` m/s (full drag) in the plane from the bay to the berth,
        // within `pad` m of that line; within `snapR` m (or drawn within `snapK` of a touch radius) it snaps on to the
        // berth over `snapT`. Payoff: docked to the berth, a clunk, the arm stowed (`stowT`)
        // (`pole`: the side its elbow bends to while out of its stow -- blended in over `poleD` m of the hand from home)
        // (v244, the reach: the route framed at `reachN` points, the hand `handR` m and the module at their size)
        module: { reachN: 12, handR: 0.7, pole: [-1, 0.15, 0], poleD: 3, r: 1.25, h: 3.2, bay: [0.6, 3.9, 4.5], grip: 1.5, grabT: 2.2, rate: 4.0, pad: 1.5, snapR: 1.6, snapK: 0.6, snapT: 0.6, assist: 5, pay: 2.0, stowT: 2.0,
                  // (v240 r2, the critic: the berth lost against the docking ring) its ring `berthR` of the module's radius,
                  // `berthTube` m thick, warning yellow
                  berthR: 1.75, berthTube: 0.3 },
        // 11 THE BAGS (three drags TO their shapes): three bags float outside the open hatch (`bags`: offsets from the
        // hatch's middle, raw, on the node's face; `size` m), and their shapes on a rack inside (`slots`); a finger landed
        // on a bag carries it with the finger (in its plane facing him); let go anywhere it stays; let go within `snapK` of
        // a touch radius of ITS shape it snaps in over `snapT` (a pop). While one is carried only its shape is lit
        // (`dim`: the others' brightness). The help carries the next one in `assist`. `bags` lie in a row (a wide screen),
        // `tall` in a column (a tall one): along the long side, or on a phone they were too close to tell apart
        // (v240 r2, A5: the shapes on the rack over the bag's floor on every screen) the shapes `slotK` of `size` across, in a
        // triangle inside the doorway; the bags laid nearer them
        bags: { size: 0.78, bagK: 1.2, slotK: 1.2 /* (v252: the shapes ARE the bags' outlines, so the bags' size; was 1.6) */, bags: [[1.3, 0.5, -3.2], [1.3, 0.5, 3.2], [1.3, 0.5, 6.6]],   /* (v240 r3: one to the rack's left, two to its right, none in front of it -- at [1.6, -0.5, 0] the middle bag stood over the triangle's shape, DA30; stacked or closer, the landscape phone's rings overlapped, DA21) */ tall: [[1.3, 1.8, 1.3], [1.3, -0.2, -1.4], [1.3, -2.3, 1.3]], slots: [[0.16, 0.62, -0.68], [0.16, 0.62, 0.68], [0.16, -0.7, 0]],
                // (v240 r3) `slots` IN FRONT of the hatch's face (at -0.25 they stood inside the node's hull, never drawn); `dim`
                // 0.55 (was 0.35): the shapes not being carried clearly there, dimmed not gone
                snapK: 1.0, snapT: 0.35, dim: 0.55,
                rest: 0.05,   // (v240 r3) a delivered bag sits this far out from its shape's face, in front of it -- never into the hull
                assist: 1.6, pay: 2.0,
                colors: [0xff7a1a, 0x2f6fd0, 0xe0483e] },   // (v240 r2: the pyramid red, was green -- the docking ring's colour)
        // 12 UNDOCK AND THE LOOP (a hold anywhere off the buttons): the hooks open and the ship backs down `creep` m from the
        // port, `rate` of the way a second while he holds. Payoff: it flies one loop round the station by itself over
        // `loopT` (turned all the way round, its bay to the station), and a camera flash of the whole station lit `flashT`
        undock: { rate: 0.23, assist: 4, loopT: 3.2, flashT: 0.8, flash: 40, flashOp: 0.9 },
        // the help's own time for the module's carry and each bag (its assist), the house: the drawn offset eased out over
        // `offOut` (on completion, `undockT`); the rotation the same
        offOut: 0.6, offV: 50, undockT: 3.0,   // (v240: the ease out never faster than `offV` game m/s at its steepest: the act's pose is tens of metres, the loop's over a hundred)
        // (r2 of v237, kept) the house: the station left behind is taken away once out of his picture -- `after` s on, its
        // middle beyond `ndc` of the picture's half-size, or `far` (game m) off with the ship no longer in orbit
        vanish: { after: 0.1, ndc: 1.6, far: 60 },
        // THE CAMERAS (A1): each step framed ONCE as it begins, over everything the step will move, from its own
        // direction (deg: `elev` above, `az` to starboard; [chase, seat]); eased to that framing only while no finger is
        // down; the picture filled to `fill` over `passes`; `near` (raw) the least depth of any point
        // (v240 r3, the parent's "fade the panel", 2026-12-11) during step 10 the station's core, its arms and their panels,
        // and their windows and lamps -- straight above the berth, they hid it from every view that frames the module big
        // enough (the core's rim overhangs the berth's face) -- ease to `op` over `inT` s and
        // back over `outT` once it is over (at once on the house or a bang). `on` false: never faded (DA31's red run)
        wingFade: { on: true, op: 0.2, inT: 0.6, outT: 0.6 },
        cam: { views: { approach: [[14, 0], [24, 0]], lock: [[14, 0], [24, 0]], park: [[34, 30], [46, 18]], flip: [[30, 38], [42, 26]], arc: [[16, 78], [28, 66]],
                        cross: [[12, 70], [22, 58]], hooks: [[22, 62], [32, 50]], hatch: [[10, 84], [10, 76]], bell: [[10, 84], [10, 76]], module: [[70, -90], [65, -75]],   // (v240 r3, the critic: steep, the bay and the berth clear of the station's near panel
                       
                        bags: [[10, 84], [10, 76]], undock: [[8, 90], [18, 80]] },
               // (v240 round 2, the plan's floors on every screen) a picture he can see shorter than `shortPic` px (the landscape phone's
               // is 206; the portrait phone's 349)
               // frames these steps from `shortViews` instead, and the flip over its three patches only (not the whole
               // rolling ship): framed for the whole ship a patch came out 16 px there
               // (and a picture narrower than `narrowPic`, the portrait phone, from `narrowViews`; the module, the critic: end-on)
               cutIn: 0.5,   // (v240 r2) the act's camera cut to, and its first framings snapped, over its first `cutIn` s
               shortPic: 300, shortViews: { module: [[70, -90], [70, -90]] }, narrowPic: 500, narrowViews: { module: [[70, -90], [30, -40]] },   /* (v240 r3, the fade: from [36, -50] his bay's sill hid two of the module's nine points; at [30, -140] the carry drawn was under twice the ghost hand) */
               settle: 0.5,   // (v240) a step's targets drawn once its camera is within this (raw m) of its framing
               appFrom: 0,   // (the approach framed over the station's way in from this share of it on; v240 r2, the critic:
                             // from its very start -- at 0.6 the station began under the strip)
               fill: 0.9, passes: 12, near: 6, ball: 1.0, ship: 6, shipLen: 19, part: 0.8, ringPad: 6, endPad: 2 },
        // the contact's sparks (v237's): `n` additive points (size `size` m) out round the joint at `v` game m/s (each one's
        // angle jittered by up to `jitter` rad, its speed down to 1 - `slow` of v), for `life` s
        sparks: { n: 40, v: 9, life: 1.4, size: 6, color: 0xfff6c8, jitter: 0.2, slow: 0.3 },
        // (A10) the floors, px across as the camera draws each part on its own mesh: a tile patch, his cross, a hook, the
        // hatch's wheel, the module, a bag
        // (the plan's numbers: the iPad both ways and the portrait phone are held to them; a hook is not touched -- he holds
        // anywhere -- and is seen clicking in)
        floors: { patch: 24, cross: 34, hook: 6, wheel: 40, module: 44, bag: 28 },
        // (v240 r2: the plan's floors on every screen -- the landscape phone reframed to them (cam.shortViews), its
        // ungranted floors gone)
        // (Q-44 j) under the act's camera in orbit the world below is not drawn: every top-level thing more than `below` m
        // under him (the toy track, the cities, the ground's things) hidden while the camera is on, given back after
        world: { below: 600 },
      },
      // v241: THE TELESCOPE (shuttlemission.js), the third act -- fix the space telescope on a spacewalk, ten steps. Raw
      // metres (the orbiter's frame: x starboard, y up, z toward the tail) unless named; times in seconds.
      tele: {
        // (the parent's, as the dock's) no passive interval longer than `passiveCapS`; no hold or held pull over `briskS`
        passiveCapS: 4, briskS: 5,
        // THE TELESCOPE, standing up: its base on the turntable's top at `at` (seated), `hover` m over it while the arm
        // holds it, `rise` m over it once released. Its own frame (local): y up its axis, x and z the ship's. An equipment
        // section (an octagon, `eqR` to its corners, its faces flat -- the door's on the +x face, the grapple pin `pin` on
        // the -x face) from `eqY[0]` to `eqY[1]`; a gold band; the tube (`r`) to `len`; the lid (`lidR`) on top, hinged on
        // its -x edge, swung `lidOpen` deg open. The hand waits `pre` m off the pin (toward -x) for the capture
        // (v241 r: `yaw` deg about its axis: its local +x -- the door -- turned to face aft, up the open bay toward the
        // chase camera; the first cut faced it to starboard, where the open bay door hid the work and the astronaut)
        scope: { at: [0.3, 3.0, -2.5], yaw: -90, hover: 5.5, rise: 6.0, len: 7.0, r: 1.6, eqR: 2.0, eqY: [0.3, 4.6], band: 0.22, pin: [-2.1, 3.9, 0], pre: 1.1, lidR: 1.55, lidOpen: 115,
                 // the door: on the +x face, its middle `door.y` up, `w` x `h`, sliding up `h` + `gap` to open over `openT`
                 // (and down again over `shutT`); it glows cyan while it is where the arm is going (`glow`, its pulse `rate`)
                 door: { y: 2.5, w: 1.4, h: 2.2, gap: 0.1, openT: 1.0, shutT: 0.8, glow: 0.7, rate: 5 },
                 // the wings: on masts `mast` m out from the tube at `wingY`, `wingLen` long along +-z, `wingW` wide (up the
                 // axis); the +z one is the bent old one (its outer half drooped `bend` deg)
                 wingY: 5.4, wingLen: 4.4, wingW: 1.5, mast: 0.5, bend: 32,
                 colors: { tube: 0xdfe3e8, eq: 0xb9c0c9, band: 0xd4a72c, base: 0x3a4250, lid: 0xc9ced6, lidIn: 0x1b2a44, wing: 0x2b4fb0, wingOld: 0x5e6878, cell: 0x5ff1ff, mast: 0x9aa2ad,
                           door: 0xe8ecf0, doorGlow: 0x5ff1ff, panel: 0x23282f, bolt: 0xffd23e, pin: 0xffd23e, camOld: 0x7a828c, lens: 0x1b2a44, camNew: 0xf2f4f7, camBand: 0x2f6fd0, lampOff: 0x1d3a26, lampOn: 0x36ff6a },
                 glow: 0x3a3f46, shine: 60, spec: 0x4a5058 },
        // the bay's things (ride home with him): the turntable (a disc `r` on a pedestal up to the telescope's base, its rim
        // warning yellow, green once the clamps latch), the astronaut's post (where the tether is tied), the rack where the
        // old camera goes
        bay: { tableR: 2.1, tableH: 0.3, pedR: 1.0, floor: 1.71, post: [1.9, 2.0, 6.8], postH: 1.1, rack: [-1.3, 2.25, 6.2], rackSize: [1.3, 0.4, 1.3],
               colors: { table: 0x6a727d, rim: 0xffd23e, rimOn: 0x36c46a, post: 0xffd23e, rack: 0x3a4250 } },
        // THE ASTRONAUT (living: tethered always, never solid, never shattered, never left out): stands at `home` (feet)
        // in the bay, `h` tall; the tether a glowing line `tether` m thick from the waist (`waist` up) to the post's top
        astro: { home: [1.0, 1.8, 5.6], h: 1.85, waist: 1.0, chest: 1.25, tether: 0.07, glow: 0x8a9098,   // (`glow`: its suit lit from within, so it reads white in the bay's shadow -- the first cut drew it black there)
                 colors: { suit: 0xf2f4f7, visor: 0xd4a72c, pack: 0xcfd6df, stripe: 0xe0483e, boot: 0x9aa2ad, tether: 0x5ff1ff } },
        // the arm's foot plate: the hand's end at `plate` while the astronaut steps on (raw); the plate `plateR` m across;
        // its elbow bends to `pole` once out (blended in over `poleD` m of the hand from home)
        arm: { plate: [1.2, 3.3, 4.4], plateR: 0.6, plateUp: 0.12, pole: [-0.3, 1, 0.2], poleD: 3, plateCol: 0xffd23e },   // (`plateCol`: the plate drawn yellow, a toy step)
        // ---- THE TEN STEPS ----
        // 1 THE STAR (a drag ALONG the dotted path from his nose): the telescope far out (`far` past its hover place, along
        // a curve bowed by `bow`), a bright star there; while his finger pulls along the path it comes `creep` of the way a
        // second, and only then. A star sprite `aimMark` px across (pulsing `aimPulse` at `aimRate`) round it, fading as it
        // grows past `aimPx`. Payoff: a glint (`glint` s), and the arm reaches out to its pin by itself over the payoff
        star: { far: [40, 60, -460], bow: [10, 14, -180], creep: 0.25, assist: 5, pay: 2.4, samples: 24, aimPx: 60, aimMark: 84, aimPulse: 0.12, aimRate: 4, aimOp: 0.95, glint: 0.9, glintPx: 160 },
        // 2 CAPTURE (the satellite's sight, its size and knob): his drag carries the knob `rate` radii a second from
        // `start`; in the socket it latches and the snares close over `closeT`. The hand stands off the pin by the knob's
        // offset x `nudge` m until then
        capture: { start: [0.6, -0.42], rate: 0.5, assist: 3, closeT: 1.0, pay: 1.4, nudge: 0.9 },
        // 3 LOWER (a pull down its way on the screen): `creep` of the way a second while he pulls. Payoff: the clamps
        // latch (the rim green over `latchT`), the hand lets go and swings to the foot plate's place over the payoff
        lower: { creep: 0.3, assist: 4, pay: 2.0, latchT: 0.4 },
        // 4 THE ASTRONAUT ON TO THE PLATE (a pull along the short way from them to the plate): `creep` of it a second
        // while he pulls; past `snapU` they finish the step by themselves over `snapT`; a hop `hop` m high on the way.
        // Payoff: the boots click in
        walk: { creep: 0.45, snapU: 0.8, snapT: 0.35, hop: 0.45, assist: 4, pay: 1.0 },
        // 5 CARRY (a pull along the arm's route): the hand goes `rate` m/s along a curve from the plate's place to `at`
        // from the door's middle (bowed out `bow` m from the straight line's middle); within `snapR` m of the end (or drawn
        // within `snapK` of a touch radius) it snaps on over `snapT`
        carry: { at: [0.95, -1.2, -1.8], bow: [0.6, 1.2, 0.6], rate: 3.4, snapR: 1.0, snapK: 0.6, snapT: 0.5, assist: 5, pay: 1.2, dirPx: 8 },   // (`dirPx`: his drag's way read toward a point at least this many px ahead on the route)
        // 6 THE BOLTS (a tap on each of three): on the door (`at`: z, y from its middle); tapped, one spins out `out` m
        // over `spinT` and is gone. Payoff: the door slides open
        bolts: { at: [[0.42, 0.78], [-0.42, 0.78], [0, -0.82]], r: 0.2, len: 0.22, out: 0.6, spinT: 0.6, turns: 3, assist: 1.5, pay: 1.4 },
        // 7 THE CAMERA (two pulls along its track): the old one (`size` m, its front at `y` from the door's middle) pulled
        // out `track` m along +x, `creep` of it a second; then it floats to the rack by itself over `stowT`; the new one
        // pulled in the other way. Payoff: its lamp lights green over `lampT`
        camera: { size: 0.8, y: -0.5, track: 1.7, creep: 0.55, stowT: 0.8, assist: 3, pay: 1.2, lampT: 0.4 },
        // 8 THE WING (a hold anywhere, then a pull along the new wing): held, the old wing works loose at `hold` a second
        // (wobbling up to `wob` deg); loose, it drifts away at `drift` m/s (turning `spin` rad/s) and fades over the last
        // `fadeT` of `driftT`; the new one unrolls `creep` of its length a second while he pulls along it. Payoff: its
        // cells light over `litT`
        wing: { hold: 0.42, wob: 9, creep: 0.36, assist: 4, pay: 1.4, spin: 0.35, litT: 0.5,
                // (v241 review) the old wing, freed, drifts AWAY from the lens (`away` m/s along the step's camera) and up
                // the tube (`up` m/s), shrinking to `shrink` of its size, faded over the last `fadeT` of `driftT` s -- gone
                // before the new wing's pull (1/creep s) ends; lit `oldGlow` so it reads as a grey bent wing
                away: 2.2, up: 1.6, shrink: 0.45, driftT: 2.0, fadeT: 1.1, oldGlow: 0x3c424b },
        // 9 THE GYROS (three drags TO their shapes): a red ball, a blue cube, a yellow drum (`size` m), floating in a row
        // under the open door (`homes`, from the door's middle); their shapes on the panel inside it (`sockets`); a finger
        // on one carries it; let go within `snapK` of a touch radius of ITS shape it goes in over `snapT` (a pop); anywhere
        // else it stays. While one is carried the other shapes are `dim`. Payoff: the door shuts, the arm carries the
        // astronaut back (`backT`) and they step home (`homeT`)
        gyros: { size: 0.44 /* (v252: was 0.5; its sockets are now its own outline, and three of 0.5 overlapped on the 1.4 m door) */, homes: [[1.15, -1.75, -0.45], [1.15, -1.75, 0.35], [1.15, -1.75, 1.15]], sockets: [[0, 0.5, -0.47], [0, 0.5, 0], [0, 0.5, 0.47]], sockR: 0.17,
                 snapK: 1.0, snapT: 0.35, dim: 0.5, assist: 1.6, pay: 3.3, backT: 2.2, homeT: 0.9, popT: 0.3,
                 colors: [0xe0483e, 0x2f6fd0, 0xffd23e] },
        // 10 RELEASE (a hold anywhere): the clamps open and the telescope rises `scope.rise` m, `rate` of it a second while
        // he holds; the arm folds home meanwhile (`stowT`). Payoff: the lid swings open over `lidT`, then its first
        // picture comes up (`pic`: `w` x `h` m, `side` m beside the tube, `up` m over its middle) blurry and sharpens over
        // `sharpT`, a chime; then (v242, the parent's) it stays, growing to `grow` times over `growT`, for `hold` s -- the
        // parent's own hold, longer than the passive cap by his choice. `pay` is lidT + sharpT + hold
        release: { rate: 0.3, assist: 4, stowT: 2.4, lidT: 0.8, sharpT: 2.2, hold: 4.0, grow: 1.3, growT: 0.8, pay: 7.0, popT: 0.3, pic: { w: 6.6, h: 4.6, side: 2.2, up: 0.5, frame: 0.25 } },
        // 11 THE GALLERY (v242, the parent's: a tap on the picture, one big target): each tap shows the next of its pictures
        // -- pillars of gas, a deep field of galaxies, Jupiter, Saturn (drawn here, no text) -- popping `pop` bigger over
        // `popT`. No timing: nothing moves on until he taps; the help pulses the picture, and only at its top rung shows the
        // next one every `assist` s. Payoff: Saturn stays `pay` s, a chime; the act ends as before
        gallery: { assist: 4.5, pay: 2.5, popT: 0.3, pop: 0.08 },
        // the house: what was held floats up `skipRise` m out of the bay over `skipT` and is left in space; the astronaut is
        // put straight back at home; once out of his picture it is gone (`vanish`, as the dock's)
        skipRise: 4, skipT: 1.2, vanish: { after: 0.1, ndc: 1.6 },
        // THE CAMERAS (the dock's, A1): each step framed ONCE as it begins, from its own direction (deg: `elev` above, `az`
        // to starboard; [chase, seat]), eased only while no finger is down; `fill`, `passes`, `near` (raw) as the dock's;
        // a step's targets drawn once its camera is within `settle` (raw m) of its framing; cut to over the first `cutIn` s
        cam: { views: { star: [[14, 0], [24, 0]], capture: [[22, 36], [30, 30]], lower: [[16, -24], [22, -20]], astronaut: [[55, -30], [60, -26]], carry: [[46, -26], [52, -22]],
                        bolts: [[28, -14], [32, -12]], camera: [[28, -18], [32, -14]], wing: [[22, 24], [28, 20]], gyros: [[30, -14], [34, -12]], release: [[12, 40], [18, 34]], gallery: [[12, 40], [18, 34]] },
               cutIn: 0.5, settle: 0.5, fill: 0.9, passes: 12, near: 6, appFrom: 0 },
        // (the floors: px across as the camera draws each part where he acts on it)
        floors: { telescope: 44, astronaut: 40, bolt: 22, camera: 34, gyro: 28 },
      },
      // v242: THE RESCUE (shuttlemission.js), the fourth act -- rescue the tumbling satellite with the jetpack astronaut,
      // ten steps. Raw metres in the act's frame (the orbiter's as the act began: x starboard, y up, z toward the tail)
      // unless named; times in seconds.
      rescue: {
        // (the parent's, as the other acts') no passive interval longer than `passiveCapS`; no hold or held pull over `briskS`
        passiveCapS: 4, briskS: 5,
        // the bay doors: this act's own (a hook, as the satellite's): open over `doorsT` from the act's start (the clock's,
        // 5.7 s, would leave him waiting at step 1 for the jetpack in the bay)
        doorsT: 1.5,
        // THE SATELLITE (a box `body` [w, h, d] in gold foil, its capture cone on its +z face toward the astronaut, a
        // wing each side along x on a mast, a lid on its top over three shaped sockets, a ring of lamps and a beacon):
        // tumbling at `at`, `spin` rad/s about its axis (its +z), wobbling `wob` deg at `wobRate` rad/s; matched, it stops
        // turned `stop` deg about its axis (its lid and sockets toward -x: the steps after face them from over his orbiter,
        // looking level out past it -- his orbiter below their picture)
        sat: { at: [6.5, 10.0, -3.0], body: [2.0, 1.6, 2.0], wingLen: 2.6, wingW: 1.1, mast: 0.4, cone: { r: 0.55, len: 0.6, throat: 0.18 },
               spin: 1.6, wob: 14, wobRate: 2.3, lamps: 8, beaconRate: 7, stop: 90,
               colors: { body: 0xd4a72c, band: 0x23282f, cone: 0xcfd6df, coneIn: 0x1b2a44, wing: 0x2b4fb0, cell: 0x5ff1ff, mast: 0x9aa2ad, lid: 0xe8ecf0, plate: 0x23282f, dish: 0xf2f4f7, lampOff: 0x3a3020, lampOn: 0xffe27a, beacon: 0x36ff6a },
               glow: 0x3a3018, wake: 0x8a6a20 },
        // the bay's things (ride home with him): the astronaut's post (the tether's), the cradle (a pedestal and a rim,
        // warning yellow, green once the satellite latches in it -- the home ending's), the jetpack's stand
        bay: { post: [1.9, 2.0, 6.8], postH: 1.1, cradle: [0.3, 1.71, -3.0], cradleTop: 3.55, cradleR: 1.4,
               colors: { post: 0xffd23e, cradle: 0x6a727d, rim: 0xffd23e, rimOn: 0x36c46a } },
        // THE ASTRONAUT (living: tethered always, never solid, never shattered, never left out, never hit): the
        // telescope's own figure (tele.astro), at `home` (feet) in the bay; facing forward (-z) while it flies
        astro: { home: [1.0, 1.8, 5.6] },
        // the jetpack (a chair on its back: `w` x `h` x `d`, its arm rails, two lamps); the probe on its front at the
        // chest, `len` m out, its tip a little cross of jaws `jaw` m across
        jet: { w: 0.62, h: 0.85, d: 0.3, y: 0.85, probe: { len: 1.4, r: 0.06, jaw: 0.34 }, lampOff: 0x3a3f46, lampOn: 0x5ff1ff,
               colors: { pack: 0xe8ecf0, rail: 0x9aa2ad, probe: 0xffd23e } },
        // ---- THE TWENTY-THREE STEPS (v242, the parent: about two minutes competent, by more to do) ----
        // 1 THE JETPACK (three taps: the pack, then its two buckles at `buckles`, from the astronaut's feet, on the side
        // the step's camera sees, `buckle` m):
        // its arms fold down round the astronaut over `foldT`; each buckle clicks shut, yellow to green; its lamps light
        jetpack: { foldT: 0.6, assist: 1.5, pay: 1.2, buckles: [[-0.24, 1.42, -0.12], [-0.24, 0.98, -0.12]], buckle: 0.13, colors: { off: 0xffd23e, on: 0x36c46a } },
        // 2 FLY and 3 APPROACH (pulls along the dotted path from the astronaut to the satellite): the way is a curve
        // bowed by `bow` from the bay to `hold` m behind the satellite's cone on its axis (the chest on the axis), with
        // glowing hoops (`hoopR` m) at `rings` of the way: 2 flies them through them, hoop to hoop (a pull each), 3 on from
        // the last to the satellite. Each leg: `creep` of the WHOLE way a second while he pulls; past `snapU`
        // of the leg they glide on by themselves over `snapT`; a ring note at each hoop, a beep behind the cone
        fly: { creep: 0.26, snapU: 0.86, snapT: 0.4, bow: [-1.0, 7.0, 3.0], hold: 4.45, rings: [0.25, 0.5, 0.75], hoopR: 0.85, assist: 5, pay: 1.0, samples: 20, hoop: 0x5ff1ff },
        approach: { assist: 5, pay: 1.0 },
        // 4 THE SPIN (THE CIRCLE, his one new control): his finger going ROUND the satellite the way it spins, past `minR`
        // px from its middle and at least `minW` rad/s, fills the match -- `turns` turns fill it; the tumble slows with it.
        // The cue a track round it `ringR` m out (its arrows the spin's way). Payoff: it stops square (wings level, lid up)
        // and its wobble dies over `pay`
        spin: { turns: 1.25, minR: 30, minW: 0.6, ringR: 3.8, assist: 4, pay: 1.4, ghostW: 4.2, arc: 0.85, samples: 28 },
        // 5 THE THRUSTERS (three taps): stopped, it still wobbles -- three little thrusters at `at` (its own frame, round
        // its cone) puff (`puff` m, `rate` rad/s); a tap on each caps it (green) and the wobble eases a third (over `ease` s).
        // Payoff: still
        thrusters: { at: [[-0.75, 0.62, 1.0], [0.75, 0.62, 1.0], [0.75, -0.62, 1.0]], puff: 0.55, ease: 0.4, rate: 9, assist: 1.5, pay: 1.2, colors: { nozzle: 0x6a727d, cap: 0x36c46a, puff: 0xdfe8ff } },
        // 6 THE LOOSE PART (a drag TO): a bit knocked off it (`size` m, grey with a yellow stripe) floating at `home`
        // (from the satellite's middle); dragged to the jetpack's net bag (`bag`, from the astronaut's feet) and let go
        // within `snapK` of a touch radius it goes in over `snapT`, and rides home with them
        // (v252, the parent: "can't see where it goes": in its bag it was 14-23 px) 0.34 -> 0.56, the bag out beside him
        debris: { home: [-1.2, 0.9, -1.0], bag: [-0.5, 1.0, 0.1], size: 0.56, snapK: 1.1, snapT: 0.35, assist: 2.0, pay: 1.0, colors: { part: 0x9aa2ad, stripe: 0xffd23e, bag: 0x5ff1ff } },
        // 7 THE PROBE (a pull along the short way from the astronaut to the cone): they drift in `creep` of the way a
        // second; past `snapU` the probe slides home by itself over `snapT`; the jaws close. The astronaut stops `dock` m
        // behind the satellite's middle (the probe's tip in the cone's throat)
        probe: { creep: 0.42, snapU: 0.85, snapT: 0.35, dock: 2.75, assist: 4, pay: 1.2, jawT: 0.3 },
        // 8 THE FUEL (a hold): a hose from the jetpack to its tank (`at`, its own frame, along its x, `len` by `r` m); its
        // gauge fills `rate` of the way a second while he holds. Payoff: full, green
        fuel: { at: [0, 1.0, -0.66], len: 1.1, r: 0.2, rate: 0.4, assist: 4, pay: 1.2, hose: 0.04, colors: { tank: 0xf2f4f7, empty: 0x3a3f46, full: 0x36c46a, hose: 0x9aa2ad } },
        // 9 THE LID (four taps: its latches at `latches`, [x, z] on the lid, `latch` m): each pops up red to green; with
        // the fourth it swings open `open` deg over `openT`
        lid: { w: 1.5, d: 0.8, open: 110, openT: 0.6, assist: 1.0, pay: 1.0, latches: [[-0.6, -0.3], [0.6, -0.3], [0.6, 0.3], [-0.6, 0.3]], latch: 0.14, colors: { off: 0xe0483e, on: 0x36c46a } },
        // 10 THE PLUGS (three drags TO their shapes): a red ball, a blue cube, a yellow drum (`size` m) floating out from
        // the jetpack on cables to `homes` (from the satellite's middle); their sockets on its lid's face (`sockets`, its own frame); let go
        // within `snapK` of a touch radius of ITS shape it goes in over `snapT`; anywhere else it stays
        plugs: { size: 0.42, homes: [[-1.5, -0.5, 2.3], [-1.5, 0.25, 2.3], [-1.5, 1.0, 2.3]], sockets: [[-0.45, 0.82, 0.05], [0, 0.82, 0.05], [0.45, 0.82, 0.05]], sockR: 0.15,
                 snapK: 1.0, snapT: 0.35, dim: 0.5, assist: 1.6, pay: 1.2, popT: 0.3, cable: 0.035,
                 colors: [0xe0483e, 0x2f6fd0, 0xffd23e], glow: [0.25, 0.6, 0.25] },   // (v252 r2: the blue cube lit up, to show inside its outline)
        // 12 THE WINGS (two pulls along, root to tip, one wing then the other): space dust on each (`dust`, `dustOp`) wiped
        // `creep` of a wing a second as he pulls; each wiped wing's cells shine. Payoff: both shining
        wipe: { creep: 0.55, assist: 2.5, pay: 1.2, dust: 0x8a7a5a, dustOp: 0.9 },
        // 13 THE PATCH (a drag TO): a hole in its top (`hole`, [x, z]), a plate (`size` m) floating at `home` (from the
        // satellite's middle) by the jetpack; let go within `snapK` of a touch radius of the hole it goes on over `snapT`
        patch: { hole: [-0.5, 0.68], size: 0.5, home: [-1.6, 1.7, 1.6], snapK: 1.1, snapT: 0.35, assist: 2.0, pay: 1.0, colors: { plate: 0xcfd6df, hole: 0x14161a, rim: 0x6a727d }, glow: 0x6a7078 },   // (v252 r2: lit, to show inside its outline)
        // 14 THE RIVETS (four taps): yellow marks at the patch's corners (`k` of its half size); each tap a rivet in
        rivets: { k: 0.72, r: 0.075, assist: 1.0, pay: 1.0, colors: { mark: 0xffd23e, on: 0x9aa2ad } },
        // 15 THE DISH (a pull along its arc): knocked `bent` deg round about its foot (`at`, its own frame), it turns back
        // `creep` of the way a second; past `snapU` it settles over `snapT`. Payoff: its middle lights
        dish: { at: [0, -0.2, -1.12], bent: 75, rim: 0.5, creep: 0.5, snapU: 0.85, snapT: 0.35, assist: 3, pay: 1.2, colors: { dish: 0xf2f4f7, lamp: 0x3a3f46, lit: 0x36ff6a } },
        // 11 THE ANTENNA (a pull along its arc): bent `bent` deg over at its foot `base` (its own frame; `len` m, straight
        // along its +x), it comes up `creep` of the way a second; past `snapU` it springs straight over `snapT`. Payoff:
        // its tip lights
        antenna: { base: [1.0, 0.35, -0.5], len: 1.1, bent: 100, creep: 0.5, snapU: 0.85, snapT: 0.35, assist: 3, pay: 1.2, colors: { rod: 0xcfd6df, tip: 0xffd23e, lit: 0x36ff6a } },
        // 16 THE CRANK (THE CIRCLE again): his finger round the crank on its top (`at`, its own frame; its arm `arm` m)
        // the way the arrows go, `turns` turns, winds its battery (the arm turning with him). Payoff: its lamp lights
        crank: { at: [0.55, 0.8, 0.68], arm: 0.32, turns: 1.25, ringR: 1.2, assist: 4, pay: 1.2, colors: { base: 0x6a727d, arm: 0xffd23e, lamp: 0x3a3f46, lit: 0x36ff6a } },
        // 17 WAKE (a hold anywhere): its lamps light one by one round it `rate` of the way a second while he holds. Payoff
        // (THE HERO): its wings flare bright, its beacon flashes, a chord
        wake: { rate: 0.45, assist: 4, pay: 1.6, flareT: 0.8 },
        // 18 UNPLUG (three taps, one on each plug): its cable lets go and reels back into the jetpack over `reelT`
        unplug: { reelT: 0.4, assist: 1.0, pay: 1.0 },
        // 19 THE PHOTO (a tap on it): a picture of it mended for home -- its body flashes white over `flashT`, a click
        photo: { flashT: 0.35, assist: 1.5, pay: 1.2, flash: 0xffffff },
        // 20 THE CHOICE (a tap on one of two big pictures, no text): HOME (the orbiter, the satellite in its bay) or BOOST
        // (the satellite, a flame under it, climbing to a star), each `size` m across in a frame, `side` m either side of
        // the satellite and `up` m over it as the step's camera sees it; the help picks `pick`. Payoff: the chosen one pops
        // (`popK` bigger) and fades, the other fades; for the boost the probe comes out and the astronaut backs off to `aside`
        choose: { size: 3.4, side: 4.0, up: 2.8, frame: 0.18, popK: 0.1, pick: "home", assist: 1.5, pay: 1.3, popT: 0.5, aside: [2.6, 0.4, 4.2] },
        // 21a TOW (home: a pull along the dotted path): the astronaut pushes the satellite `creep` of the way a second to
        // `over` m over the cradle (bowed by `bow`); past `snapU` it glides there by itself over `snapT`. Payoff: a beep
        tow: { creep: 0.26, snapU: 0.88, snapT: 0.4, over: 3.6, bow: [0, 2.2, 0], assist: 5, pay: 0.8, samples: 16 },
        // 23a STOW (home: a pull DOWN its way on the screen): it sinks into the cradle `creep` of the way a second, its
        // wings drawing in to `fold` of their length. Payoff: the cradle latches green
        stow: { creep: 0.32, fold: 0.12, assist: 4, pay: 3.4, latchT: 0.4 },
        // 21b THE BOOSTER (boost: a drag TO the cone): it rises out of the bay to `home` (from the satellite's middle) over
        // `popT`; let go within `snapK` of a touch radius of the cone it slides in over `snapT`. Payoff: the satellite turns
        // its booster back along its way out (`pitchT`)
        booster: { home: [-2.6, -2.0, 3.2], len: 1.3, r: 0.42, snapK: 1.1, snapT: 0.4, popT: 0.5, assist: 2.0, pay: 3.4, pitchT: 2.4,
                   colors: { body: 0xf2f4f7, band: 0xe0483e, nozzle: 0x6a727d } },
        // 23b FIRE (boost: a hold anywhere): its flame grows `rate` of the way a second while he holds. Payoff: it climbs
        // away `climb` m along `dir` (out past his orbiter, away from the camera, a little up) over `pay` less `star` s; then a
        // star where it went for `star` s, a chime
        fire: { rate: 0.4, assist: 4, pay: 3.6, climb: 60, dir: [1, 0.45, -0.3], flame: [0.5, 3.2], star: 0.9 },
        // 22 HOME (either way: two pulls along the dotted path): the jaws let go and the astronaut flies home along a
        // curve bowed `bow` up from where they are, through a hoop at `ring` of the way, `creep` of the way a second; past
        // `snapU` of a leg they glide on over `snapT`. A ring at the hoop; payoff: a chime, back in the bay. HOME's end:
        // through the tow's payoff the astronaut steps out from behind the satellite to `aside` of it (its chest), and
        // the satellite fades to `see` opacity until `seeTill` of the first leg (RS15: it hid the astronaut)
        ret: { creep: 0.3, snapU: 0.88, snapT: 0.4, bow: [0, 3.0, 0], ring: 0.5, assist: 5, pay: 1.0, samples: 16, aside: [-1.8, 0.6, 3.0], see: 0.3, seeTill: 0.6 },
        // the house: the astronaut put straight back home; what is out there left in space and gone once out of his
        // picture (`vanish`, as the telescope's)
        vanish: { after: 0.1, ndc: 1.6 },
        // THE CAMERAS (the telescope's, A1): each step framed ONCE as it begins, from its own direction (deg: `elev` above,
        // `az` to starboard; [chase, seat]), eased only while no finger is down; a step's targets drawn once its camera is
        // within `settle` (raw m) of its framing; cut to over the first `cutIn` s
        cam: { views: { jetpack: [[34, -100], [38, -96]], fly: [[28, -100], [32, -96]], approach: [[24, -105], [24, -105]], spin: [[24, -105], [24, -105]], thrusters: [[24, -135], [24, -135]],
                        debris: [[24, -135], [24, -135]], crank: [[-6, -90], [0, -90]], unplug: [[-12, -75], [-12, -90]], photo: [[-12, -75], [-12, -90]],
                        probe: [[24, -135], [24, -135]], fuel: [[24, -135], [24, -135]], patch: [[-6, -90], [0, -90]], rivets: [[-6, -90], [0, -90]], dish: [[-6, -90], [0, -90]], panel: [[-6, -90], [0, -90]], plugs: [[-6, -75], [0, -75]], wipe: [[-6, -90], [0, -90]], antenna: [[-6, -90], [0, -90]],
                        wake: [[-12, -75], [-12, -90]], choose: [[-6, -105], [-12, -105]], tow: [[-12, -135], [-12, -135]], ret: [[28, -100], [32, -96]], retHome: [[28, -100], [32, -96]], stow: [[24, -105], [24, -105]],
                        booster: [[-6, -90], [-6, -105]], fire: [[-12, -75], [-12, -90]] },
               cutIn: 0.5, settle: 0.5, fill: 0.9, passes: 12, near: 6 },
        // (the floors: px across as the camera draws each part where he acts on it)
        floors: { satellite: 60, astronaut: 40, jetpack: 28, lid: 28, plug: 26, picture: 120, booster: 30 },
      },
      // v243: THE JETPACK RIDE (shuttlemission.js), the fifth act -- a free ride round the shuttle on the jetpack, a
      // playful tour of nineteen brisk steps. Raw metres in the orbiter's frame (x starboard, y up, z toward the tail),
      // the astronaut's FEET unless named; px in CSS pixels; times in seconds.
      ride: {
        // (the parent's, as the other acts') no passive interval longer than `passiveCapS`; no hold or held pull over `briskS`
        passiveCapS: 4, briskS: 5,
        // the bay doors: this act's own, open over `doorsT` from its start (as the rescue's;
        // nothing to touch until they are)
        doorsT: 1.0,
        // THE ASTRONAUT (living: tethered always, never solid, never in a solid list, never inside his orbiter, never left
        // outside): the telescope's own figure (tele.astro), at `home` in the bay, facing forward
        astro: { home: [1.0, 1.8, 5.6] },
        // the tether's post in the bay (its foot, `h` m tall; the hook on its top `hook` m across) and the tether: a slack
        // line of `segs` pieces from the hook to the astronaut's waist, its middle bowed up `sag` of its length
        post: { at: [1.9, 2.0, 6.8], h: 1.1, hook: 0.2, colors: { post: 0xffd23e, off: 0xffd23e, on: 0x36c46a } },
        tether: { segs: 10, sag: 0.12, r: 0.06, color: 0xf2f4f7 },
        // the jetpack (a chair on the astronaut's back, its two lamps, its little flame under it once lit)
        jet: { w: 0.62, h: 0.85, d: 0.3, y: 0.85, flame: [0.35, 0.6], flameRate: 23, lampOff: 0x3a3f46, lampOn: 0x5ff1ff,
               colors: { pack: 0xe8ecf0, rail: 0x9aa2ad, flame: 0xffa040 } },
        // the target rings never on the thing he taps: a tap's ring is drawn round its WHOLE picture -- at least the kit's
        // hit radius, and wide enough for the thing's own radius (`r`, raw m) as drawn, its line and the pulse's shrink
        // ---- THE NINETEEN STEPS ----
        // 1 THE CLIP (a tap on the tether's hook): it clicks shut, yellow to green
        clip: { r: 0.45, assist: 1.5, pay: 1.0 },
        // 2 GO (a tap on the astronaut): the jetpack's lamps light and they rise `rise` m out of the bay over the payoff
        go: { r: 1.75, rise: 2.8, assist: 1.5, pay: 1.2 },
        // 3 THE HOOPS (three pulls along the dotted path, hoop to glowing hoop, forward over the bay to the cabin): the
        // path through `pts` (a smooth curve; its first point the rise's top), a hoop (`hoopR` m) at each of `legs`. Each
        // leg: `creep` of the WHOLE way a second while he pulls; past `snapU` of the leg they glide on over `snapT`. A hoop
        // passed is collected: gone at once, with its ring
        hoops: { pts: [[1.0, 4.6, 5.6], [4.2, 7.6, 1.5], [3.6, 8.4, -4.5], [2.6, 7.6, -9.8]], legs: [0.34, 0.67, 1], hoopR: 0.95, creep: 0.26, snapU: 0.86, snapT: 0.4, assist: 5, pay: 1.0, samples: 20, color: 0x5ff1ff },
        // 4 WAVE (a tap on the camera pod floating by the cabin, `size` m): the astronaut waves (`waveT` s, `rate` rad/s), the
        // pod's lamp blinks green; then (the rest of the payoff) they glide to the window
        wave: { pod: [-2.4, 8.4, -11.0], size: 0.7, r: 1.5, bob: 0.12, assist: 1.5, pay: 1.8, waveT: 1.0, rate: 11, colors: { body: 0xf2f4f7, lens: 0x1b2a44, lamp: 0xe0483e, lampOn: 0x36ff6a, wing: 0x2b4fb0 } },
        // 5 THE WINDOW (a pull along it, `w` x `d` m, its middle `at`, tilted `tilt` deg back): its space dust wiped
        // `creep` of the way a second. Payoff: it shines (`shinePx` across); then they glide to the tools
        window: { at: [0, 5.35, -13.6], w: 2.6, d: 0.6, tilt: 38, creep: 0.5, assist: 3, pay: 1.2, astro: [0.4, 6.9, -11.8], dust: 0x8a7a5a, dustOp: 0.9, shine: 0x5ff1ff, shinePx: 160 },
        // 6 THE PILOT (a tap on the clean window, its tap area `r` m round its middle): the pilot pops up at the glass (a
        // helmet, its visor, a glove; `head` m) and waves back (`rate` rad/s); then (the rest of the payoff) the astronaut
        // glides to the tools. (Living: nothing can happen to the pilot -- in no solid list, never touched)
        pilot: { r: 1.4, head: 0.34, out: 0.18, rate: 9, popT: 0.35, assist: 1.5, pay: 1.8, colors: { helmet: 0xf2f4f7, visor: 0xd4a72c, glove: 0xf2f4f7 } },
        // 7 THE TOOLS (three drags TO, one tool at a time): a wrench, a hammer and a torch (`size` m) floating at `homes`,
        // bobbing `bob` m; each dragged to the open toolbox in the bay (`box`, its middle; `boxSize`) and let go within
        // `snapK` of a touch radius goes in over `snapT`, into its own slot (`slots`, from the box's middle). (2026-12-13, the
        // nightly's JR15: the torch at z -2.0 floated in front of the astronaut in the hoops, 13.2% of it hidden on the
        // landscape iPad in chase; 1.2 m toward the nose it clears the hoops' line of sight)
        // (v252, the parent: "can't see where it goes") the tools 0.6 -> 1.0 and the box up off the bay's floor (was at
        // [-1.0, 2.6, -3.0], [1.6, 0.8, 1.0]: each tool's place in it 11-16 px), floating just under them; they stand up in
        // it side by side, each in its own outline; and they float low beside it (were at y 8.4-10.4, x -2.4..3.0: grown,
        // they hid the astronaut flying the hoops, JR15), out of the line from the camera to his hoops
        tools: { astro: [0.4, 7.6, -6.5], homes: [[-1.8, 7.6, -3.0], [2.4, 7.4, -3.2], [0.4, 7.8, -1.6]], size: 1.0, bob: 0.1, box: [0.4, 6.4, -3.6], boxSize: [1.2, 0.8, 1.7],
                 slots: [[0, 0.35, -0.6], [0, 0.35, 0], [0, 0.35, 0.6]], snapK: 1.1, snapT: 0.35, assist: 1.8, pay: 1.2,
                 colors: { wrench: 0xffd23e, hammer: 0xe0483e, handle: 0x7a5a08, torch: 0x2f6fd0, lamp: 0xfff4d0, box: 0xe0483e, rim: 0x5ff1ff } },
        // 8 THE LOOP (THE CIRCLE, v242's control): his finger round the astronaut the way the arrows go -- past `minR` px
        // and at least `minW` rad/s -- `turns` turns loop them head over heels once round. The track `ringR` m out
        loop: { turns: 1.25, minR: 30, minW: 0.6, ringR: 2.4, assist: 4, pay: 1.2, ghostW: 4.2, arc: 0.85, samples: 28 },
        // 9 THE SPARKLES (a pull along the long path out over the starboard wing): five sparkles (`size` px) at `at` of
        // the way, `over` m over his path (never on him), each popping (`popGrow` bigger, fading) as they pass
        sparkles: { pts: [[0.4, 7.6, -6.5], [5.0, 7.2, -1.5], [8.4, 5.4, 3.5], [7.2, 5.6, 8.0], [9.6, 5.0, 11.0]], at: [0.18, 0.36, 0.56, 0.76, 0.94], legs: [1], size: 46, over: 3.0, popGrow: 0.5, creep: 0.27, snapU: 0.9, snapT: 0.4, assist: 5, pay: 1.0, samples: 24, color: 0xfff4d0 },
        // 10 THE WING LIGHTS (three taps on the three dim lights along the starboard wing, `at`, `size` m): each blinks
        // on green (its glow `glow` px). Each sits on the wing's top skin (measured 1.73, 1.55, 1.27 m there)
        lights: { at: [[5.6, 1.76, 3.4], [8.2, 1.58, 7.4], [10.8, 1.30, 11.0]], size: 0.3, glow: 44, assist: 1.2, pay: 1.2, colors: { off: 0x7a2a22, on: 0x36ff6a } },
        // 11 THE TAIL (a pull along the path up to the fin)
        tail: { pts: [[9.6, 5.0, 11.0], [7.6, 8.4, 13.4], [4.2, 10.6, 14.6], [2.2, 10.8, 14.8]], legs: [1], creep: 0.32, snapU: 0.88, snapT: 0.4, assist: 4, pay: 1.0, samples: 16 },
        // 12 THE BELL (three taps on the gold bell hung on the fin's side, `at`, `r` x `h` m): ding, ding, ding, it swings
        // `swing` deg back over `swingT`
        bell: { at: [0.55, 10.6, 15.0], r: 0.34, h: 0.5, hitR: 0.88, swing: 30, swingT: 0.7, assist: 1.2, pay: 1.0, colors: { bell: 0xffd23e, clapper: 0x7a5a08, bracket: 0x9aa2ad } },
        // 13 THE SLALOM (a pull along the zigzag down off the fin and out over the wing, past three glowing buoys at `at`
        // of the way, `size` px, each ringing as they pass) to the look-out over the Earth
        slalom: { pts: [[2.2, 10.8, 14.8], [5.4, 10.6, 12.2], [3.4, 9.8, 9.2], [6.6, 9.4, 6.4], [6.0, 9.0, 3.5]], at: [0.27, 0.52, 0.76], size: 40, legs: [1], creep: 0.29, snapU: 0.9, snapT: 0.4, assist: 5, pay: 1.0, samples: 24, color: 0x5ff1ff },
        // 14 THE EARTH (three taps on three dim cities down on it): each lights up gold (`size` px dim, `lit` px lit).
        // They lie where the step's camera sees the Earth, each as near `ndc` of its picture as a CLEAR sight allows: a
        // candidate every `step` (ndc) inside the picture whose ray reaches the Earth past none of `hull` (raw boxes,
        // generous: the fuselage, the wings, the fin, the open doors) nor the astronaut (`astroBox` round its feet), at
        // least `gap` px from the others; each box padded `pad` m (the targets show once the camera is within cam.settle of
        // its framing, so a sight must stay clear from a little off it too)
        earth: { astro: [6.0, 9.0, 3.5], ndc: [[-0.45, -0.25], [0.05, -0.36], [0.45, -0.2]], step: 0.06, gap: 150, pad: 0.8,
                 hull: [[[-2.8, -1.6, -19.5], [2.8, 5.0, 14.5]], [[-12.5, -0.8, 1.5], [12.5, 2.0, 14.5]], [[-0.7, 4.4, 12.0], [0.7, 12.0, 19.0]],
                        [[1.8, 3.0, -10.0], [6.4, 9.8, 9.5]], [[-6.4, 3.0, -10.0], [-1.8, 9.8, 9.5]], [[-3.0, -1.0, 14.0], [3.0, 5.0, 20.5]]],
                 astroBox: [[-1.0, -0.4, -1.0], [1.0, 2.4, 1.0]], size: 34, lit: 70, assist: 1.2, pay: 1.4, ahead: 14, colors: { dim: 0x8a5a20, lit: 0xffd23e } },
        // 15 THE STARS (a pull along the dotted line through five stars, `pts`, high over him): a little rocket drawn in
        // the stars, each lit as the line reaches it (`size` px, `lit` px), the line `line` m thick in `lines` pieces. Payoff: it glows
        stars: { pts: [[1.5, 16.95, -4.5], [4.5, 20.7, -3.0], [7.5, 16.95, -1.5], [6.3, 13.95, -1.95], [2.7, 13.95, -4.05]], legs: [1], size: 26, lit: 48, line: 0.22, lines: 12, creep: 0.3, snapU: 0.9, snapT: 0.4, assist: 4, pay: 1.6, samples: 30, color: 0xfff4d0, lineColor: 0x5ff1ff },
        // 16 THE COMET (a tap on the comet over him, `at`, its head `size` px, its tail `tail` px): it zooms away over the
        // payoff (`fly` raw m along `dir`), its tail stretching
        comet: { at: [10.5, 12.5, 1.5], dir: [1, 0.3, -0.6], fly: 40, size: 46, tail: [0.9, 3.2], assist: 1.5, pay: 1.6, colors: { head: 0xfff4d0, tail: 0x8fd8ff } },
        // 17 THE SWOOP (two pulls along the last swoop home, through a hoop at the first leg's end, to `lift` m over his spot)
        swoop: { pts: [[6.0, 9.0, 3.5], [4.8, 9.0, 8.5], [2.0, 5.6, 8.2], [1.0, 2.3, 5.6]], legs: [0.5, 1], creep: 0.3, snapU: 0.88, snapT: 0.4, assist: 5, pay: 1.0, samples: 16 },
        // 18 LAND (a hold on the astronaut): they settle the last `lift` m on to their spot (a ring on the bay floor,
        // green once down); the jetpack goes quiet
        land: { lift: 0.5, rate: 0.45, r: 1.75, assist: 4, pay: 1.2, ringR: 0.7, colors: { off: 0xffd23e, on: 0x36c46a } },
        // 19 SUNRISE (a tap on the glint at the Earth's edge, `glintEl` deg over it) -- THE HERO: the sun rises from `from` to `rise` deg over the edge over the
        // payoff (`pay`, under the passive cap), a gold band spreading along the edge. The step's camera frames his
        // bay (a ball `frameR` m round the astronaut's spot, so he is big) in the lower `fitTop` of the picture, looking `elev` deg down, so the Earth's edge runs across above it;
        // the sun `dist` game m off (beyond the edge: the Earth hides it until it rises), drawn `sun` px, the band
        // `band` [w, h] game m, the glint `glint` px
        sunrise: { assist: 1.5, pay: 3.8, from: -3.0, rise: 7, frameR: 4.5, glintEl: 0.6, dist: 4200, sun: 150, glint: 40, band: [5200, 700], fitTop: 0.5, az: 0, colors: { sun: 0xfff1c0, band: 0xffb24a, glint: 0xfff4d0 } },
        // a hoop or a buoy on his path goes see-through (`see` of its brightness) within `r0` m of the astronaut, back by `r1`
        near: { see: 0.3, r0: 1.6, r1: 3.0 },
        // the house: what is out there (the pod, the tools not yet in the box) taken away once out of his picture
        vanish: { after: 0.1, ndc: 1.6 },
        // THE CAMERAS (the rescue's): each step framed ONCE as it begins, from its own direction (deg: `elev` above, `az` to
        // starboard; [chase, seat]), eased only while no finger is down; a step's targets drawn once its camera is within
        // `settle` (raw m) of its framing; cut to over the first `cutIn` s
        cam: { views: { clip: [[34, -100], [38, -96]], go: [[30, -100], [34, -96]], hoops: [[30, -110], [34, -106]], wave: [[26, -120], [30, -116]], window: [[40, -150], [44, -150]], pilot: [[34, -150], [38, -150]], lights: [[48, 120], [52, 116]], slalom: [[30, -120], [34, -116]], comet: [[8, -120], [10, -116]],
                        tools: [[36, -120], [40, -116]], loop: [[20, -100], [24, -96]], sparkles: [[36, 120], [38, 120]], tail: [[22, -140], [26, -140]], bell: [[12, 100], [16, 96]],
                        earth: [[62, -120], [64, -116]], stars: [[8, -150], [10, -150]], swoop: [[30, -120], [34, -116]], land: [[34, -100], [38, -96]], sunrise: [[28, -100], [30, -96]] },
               cutIn: 0.5, settle: 0.5, fill: 0.9, passes: 12, near: 6 },
        // (the floors: px tall as the camera draws the astronaut at every step)
        floors: { astronaut: 36 },
      },
    },
    // (v236, Q-41 m) air traffic near the shuttle side-slips and climbs out of its way: within `clear` (game m) of him,
    // `slip` and `climb` m/s, the corridor's own move (traffic.js). A glider cannot go round.
    // And should one still come within a touch of him, it eases `apart` m off along the line from him (and `lift` m up)
    // over `aside` s, its heading turned away: no bang, and no jump.
    traffic: { clear: 320, slip: 25, climb: 30, apart: 40, lift: 6, aside: 0.4 },
  },

  // ---- (v276) CAPTAIN KITE, THE SWINGING HERO (js/hero.js). Metres, seconds, degrees where it says Deg. He swings
  // between New York's towers on a line; the whole of how it feels is `swing` and `cam`.
  hero: {
    height: 3.1,                 // how tall he is drawn (a shade over life: he must read from the chase camera)
    // his colours, by their names in TUNE.palette, in this one place (his card reads them too). His name: VOICE.md
    suit: { body: "fire", limbs: "teal", line: "warning", glass: "cyan" },
    // his whoops: at a bottom at least this fast or a big letting-go, one in `gap` seconds at most, `odds` of the time
    voice: { fast: 28, gap: 9, odds: 0.75, seed: 90417, late: 0.25 },
    spawn: { near: [-150, 4130], face: [-1, 0], yMin: 60, yMax: 125 },   // the first perch: a roof or ledge this high, the nearest to here that looks this way (over the city)
    // the city as he reads it: a height map built once from the solids registry (solids.js), so a whole swing can be
    // tried ahead of time. `clear`: how far off a wall every planned swing stays; `body`: his own size against a wall
    grid: { margin: 90, cell: 4, clear: 3.4, body: 1.5, over: 3.0, bucket: 24, pad: 8 },
    edge: { inset: 50, near: 60, far: 0.05 },   // he is turned back into the city this far inside its edge
    swing: {
      // (v286: slower and tighter; before: g 23, gFly 21, bottom 42/46, L 62/24/95, fly 23, turn 2.4/72/4, slow 16)
      g: 19, gFly: 18,           // the pull on the line, and off it
      hang: 0.55, hangV: 9,      // at the top of a flight the pull eases to this share, under this rise or fall (the float)
      bottom: 31, bottomUp: 34,  // the speed through the bottom of a swing (m/s), and with his finger high
      L: 40, Lmin: 16, Lmax: 62, reel: 6,   // the line's length: the swing starts as the fall fits this; how fast it is taken in
      inDeg: 16,                 // never before he is falling at least this steeply
      outDeg: 46, outUpDeg: 58,  // he lets go of the top this steep (finger high: steeper)
      pump: 1.8, pumpMax: 26, drain: 6, slow: 13,    // what keeps every swing as big as the last; never slower than this on the line
      fly: 18, flyRate: 1.2,     // the forward speed a flight settles to
      turnGain: 4.5, turnMaxDeg: 135, turnLag: 10,   // how he comes round to where the finger points
      low: 13, mid: 21,          // the bottom of the swing over the street: never lower, and with nowhere to go
      fallMax: 34,
    },
    // the finger: how far off he can touch (m); round a touched spot with no room to stand, looked for this far out; the sky: a roof this near
    // to this far, best at, and the next one at `skyNext` m; `wide`: how wide a finger is (px), and what a px beside it, the street, a wall, his own roof count against (px); a finger that has moved `drag` px off where it lately was (eased at `ease`) is
    // dragging, till `dragT` s after: asked again every `step` px, at most every `every` frames, but not while it goes after the ring, or is within `keep` px of it (or `keepM` metres where the ring is, `keepMax` px at most: near by, a roof is wide on the glass); `lag`: how late a finger stays with a turning picture (s), `swayMax` px of that at most; shorter than `tap` s: a tap, he goes all the way
    touch: { far: 1500, rings: [4, 8, 13, 20], wide: 20, aside: 1.2, street: 4, wall: 9, own: 60, miss: 110, skyMin: 55, skyMax: 420, skyBest: 170, skyNext: 60, drag: 32, keep: 70, keepM: 16, keepMax: 170, dragT: 0.15, lag: 0.4, swayMax: 420, step: 5, every: 3, ease: 1.8, tap: 0.5 },
    // the way round: what is higher than `over` m under the straight line there costs `wall`, and `climb` more a metre; looked `look` m along it; asked again
    // every `again` s; `above`: m over the place he makes for, climbing within `climbIn` m of it, sinking within `sinkIn`; swings dip `dip` under that; nearer than
    // `zipIn` and far under it: straight up a line; `late` s near it without coming in: up, and down on to it; more than `lates` times: the nearest place to it he can land on
    way: { over: -7, wall: 0.7, climb: 0.05, greed: 1.5, most: 60000, look: 130, again: 1.2, above: 5, climbIn: 170, sinkIn: 120, dip: 9, zipIn: 45, late: 5, lates: 2 },
    ring: { px: 34, in: 0.86, pop: 0.28, beat: 0.07, rate: 7 },   // how big on the glass (px), how far out on it, how it pops up and beats
    // the way ahead, tried `every` frames: headings off the finger's (Deg) and heights over the wanted one, each flown
    // `ahead` seconds in steps of `dt`; what a turn, a climb, a wall and the city's edge cost
    plan: { every: 5, ahead: 3.4, dt: 0.1, turns: [0, 8, 16, 26, 38, 52, 70, 95, 125, 180], lifts: [0, 16, 38, 70],
            turnCost: 3, liftCost: 0.03, hit: 60, keep: 0.12, sure: 1.8, late: 0.8 },
    // coming in on a place: from `in` m, this far up or down, at `speed`; `ways`: each tried in turn, slower by, m/s down on to it, m/s up at first (over an edge);
    // let go in the air: a roof `least` to `reach` m off, best at `best`, no more to the side than `ahead` (cos)
    perch: { in: 100, up: 55, down: 90, speed: 24, tMin: 0.9, tMax: 4.6, jump: 13, ways: [[1, 5], [1.25, 7], [1.6, 9], [1.2, 9, 13], [1.6, 10, 22], [2, 11, 32]],
             least: 16, reach: 130, best: 50, ahead: 0.35, tries: 40, inset: 1.6, room: 1.7, kerb: 1.5, minH: 12 },
    leap: { deg: 52, speed: 25, crouch: 0.16 },    // off a perch
    zip: { up: 30, over: 9 },                      // straight up a line, out of anywhere
    wall: { up: 19, along: 0.5, leapDeg: 48, out: 48, after: 0.12, into: 0.6 },   // against a wall: he runs up it, and leaps off its top; off it, if the way there is not through it
    line: { r: 0.17, shoot: 0.16, back: 0.22, segs: 18, reach: 270, pad: 0.75, ups: [9, 3, -15, -40, -120],   // (`ups`: the spot is this far over him; with nothing that high, less)
            edge: 1.7, far: 110, farCost: 1.5, ahead: 22, star: 4.2, inset: 4.5, pop: 0.28 },   // its dark edge; a building further off than `far` costs; the arc's middle this much further on; the splat where it sticks: how big, how far in from the wall's edges, how long it pops
    lean: { line: 0.7, arc: 0.5, max: 62, side: 0.6, sideMax: 34 },   // his body along the line, and with the arc (Deg),
    cam: { back: 6.6, up: 1.5, upLow: -0.5, upStand: 2.4, upRate: 2.2, minBack: 4.0, overT: 0.3, rate: 6.5, yRate: 5, yawRate: 2.6, yawMax: 100, yawLag: 9, aside: 60, near: 14, beside: 17, tilt: 0.6, tiltMax: 20, tiltRate: 2.4, lead: 0.12, leadUp: 0.03, lookUp: 1.7, lookMax: 24,
           catch: 2.2, catchSide: 0.5, catchRate: 2.6,   // while he comes down on a line the picture leans to where it is stuck
           lean: 0.06, leanMax: 5, leanRate: 3.2, elev: [0, 14, 28, 46, 68, 84], elevRate: 3.5, trail: 0.045, in: 14, out: 1.6, clear: 0.9 },
    wind: { from: 10, full: 36, gain: 0.55 },      // the rush of air, by his speed
    streaks: { n: 26, from: 24, full: 36, op: 0.3, len: 0.055, rIn: 5, rOut: 15, ahead: 46 },
    scarf: { n: 10, seg: 0.36, w: 0.3, drag: 7, g: 7, flutter: 0.35, side: 0.8, lift: 0.1, carry: 0.85, swap: 1.6 },
  },

  // v144: THE ROCKET SLED HE RIDES (sledride.js): the set-piece's own sled
  // (TUNE.rocketSled), run for him from the start tower by his go. Its rail, its
  // speed, its smash and its chutes are all the set-piece's numbers; these are
  // only his two cameras and the burst, which is a show and never changes the run.
  sledRide: {
    // the seat: on top of the nose, this far ahead of the sled's middle and this high
    // over its rail shoes, looking down the rail a little nose-down; one kick of the
    // field of view as the run starts, and one as the nose goes through the wall --
    // there the bricks fill the screen, and the wider view shows them as a burst
    // (cameraPunch, the catapult's own: once each, never a shake)
    seat: { fwd: 12, up: 10.5, pitch: 4, launchPunch: 1, smashPunch: 1 },
    // the chase: behind and HIGH (v144 render round 1: from 42 m up the middle chute --
    // a 10 m disc 26 m up, 57 m behind the sled -- hung between the camera and the
    // sled). From here the line to the sled's back clears that canopy's top by ~7 m
    // even trailing at speed (the lag is quick so it never trails far), and it looks
    // down over the chutes' fan and the smoke at the red sled, the wall in the picture
    // above it; it looks at a point this far down the rail and this low under it
    // (low enough that a burst's flame stays clear of the dashboard).
    // Once the chutes are out it eases out to the EAST side -- the road's side, away
    // from where the bricks fly -- `side` m across, `sideBack` m behind the sled and
    // `sideUp` m up, looking at a point `sideLookBack` m behind the sled and
    // `sideLookUp` m up: the sled in profile with its canopies streaming behind it,
    // nothing between him and it. It eases back behind as they pack, at `sideRate`.
    chase: { back: 120, up: 90, look: 150, lookUp: -30, lag: 8,
             side: 90, sideBack: 30, sideUp: 35, sideLookBack: 30, sideLookUp: 10, sideRate: 2 },
    // the burst: a drag up past `pitch` during the run -- the flame this much longer
    // and fatter, eased in at `rate`, and a roar of its own. It ends only when the drag
    // falls back under `release`, so a wobbling finger is one burst, one whoosh.
    // (From the seat the flame is behind him: there the burst is its sound.)
    // (its voice: a sawtooth at `hz`, rising by `hzRise` of itself as the flame grows, and a whoosh as it lights)
    burst: { pitch: 0.35, release: 0.2, flame: 1.8, wide: 1.3, rate: 8, roar: 0.22, hz: 66, hzRise: 0.3,
             whoosh: { dur: 0.5, freq: 380, peak: 0.35 } },
  },

  // v145: THE WRECKING-BALL CRANE (crane.js): a giant yellow crawler crane parked on its
  // own lot beside the demolition district, three blocks of empty towers in a fan in
  // front of it. A drag turns it (the crane's own control, approved 2026-10-08), go is
  // a 3-2-1, then the ball swings by itself and the aimed block folds like dominoes,
  // away from the crane, and stands back up. Nothing here is solid or counted.
  crane: {
    // THE LOT. Beside the demolition block (TUNE.demolition), not inside it: everything
    // -- the crane, every tower fallen flat, the ball's arc, every piece -- stays more
    // than blockR + hitR + 60 m from the block's middle, more than clearHalf + clearMaxExtra
    // from every carriageway, spur and ramp, and off every airport's pad, approach and
    // runway line (crane_checks samples all of it). `baseDeg` is the way the tracks face
    // and the middle block's bearing (a heading: forward is (-sin, -cos)).
    // West of the motorway, 470 m from the block's middle, facing west-north-west away
    // from the road: the probe that chose it found every point of the fan (the crane, the
    // rows out to 280 m, 15 m either side) 360+ m from the road's corridor, off the
    // airports, dry, and within 3.3 m of level.
    at: [-200, 2710], baseDeg: 112.5,
    groups: [-50, 0, 50],           // the three blocks' bearings off baseDeg, degrees (turning means something)
    perGroup: 5,                    // towers in each block's domino row
    spacing: 28,                    // middle to middle along the row
    towerW: 12, towerD: 22,         // a slab: this thick along the row, this wide across it
    towerH: [52, 66],               // heights, each its own
    sink: 1,                        // each stands this far into the ground
    restDeg: 62,                    // a fallen tower lies at this, on the next one (over 60 by the check): two
                                    // at the same lean touch at acos(towerW / spacing), 64.6 -- any further is through
                                    // it (62 keeps a metre clear as the last one swings past); crLeanCap holds
                                    // every frame of the fall and the rise to its top on the next one's face
    lastDeg: 86,                    // ... and the last one flat on the ground
    fallT: 2.4,                     // seconds for a tower to go from standing to its rest (accelerating)
    // THE CRANE (metres; its own frame, forward -z). The boom pivots on the upper works
    // at (0, pivotY, -pivotF) and stands at boomDeg; the ball hangs `cable` under its tip.
    pivotY: 7, pivotF: 4, boomLen: 80, boomDeg: 58, boomW: 2.8, cable: 50, ballR: 6,
    // THE SWING, by itself, after go: the 3-2-1 (count), the ball drawn back `backDeg`
    // slowly over `windT`, a held breath (`holdT`), then the swing forward over
    // `swingT`, faster and faster (`swingPow`), to `hitDeg` -- where its face meets the
    // aimed block's first tower (the first tower stands exactly there). After the hit it
    // swings back and settles (`settleT`, `settleHz`).
    // backDeg stays under the boom: the cable hangs 90 - boomDeg = 32 degrees off the boom's
    // line, so drawn back 40 the ball went through it (crane_checks measures the sphere clear).
    count: 3, backDeg: 22, windT: 3.0, holdT: 0.3, swingT: 1.6, swingPow: 1.8, hitDeg: 45,
    settleT: 0.9, settleHz: 0.35,
    riseSettle: 3,                  // ... and while they stand back up, what swing is left dies at this (per second)
    // THE HOIST: after the hit the cable reels in to `hoistCable` (from `hoistDelay` s, over
    // `hoistT`), so from the cab the ball rides up above the falling row instead of standing
    // in front of it; it pays back out over `payT` while they stand up. Never shorter than
    // keeps the ball `boomClear` m off the boom's lattice (crCableMin).
    hoistCable: 16, hoistDelay: 0.3, hoistT: 1.2, payT: 2.6, boomClear: 0.4,
    downT: 2.6,                     // all down: this long, dust settling, before they stand up
    riseT: 2.2, riseGap: 0.22,      // standing back up: each takes riseT, the last first, riseGap apart
    // THE AIM: a drag across `slewDeg` per second at a full drag, nothing under `slewDead`;
    // let go, the magnet eases it on to the nearest block at `magnet` (per second); it
    // turns no further than `slewMarginDeg` past the outer blocks; and once go is pressed
    // it settles on the aimed block at `lockRate` while it counts.
    slewDeg: 34, slewDead: 0.1, magnet: 3, slewMarginDeg: 25, lockRate: 6,
    reticleR: 8, reticleRate: 2.4,  // the pulsing ring on the aimed block, where the ball will hit
    reticlePulse: 0.14,             // ... swelling and shrinking by this much of its size
    // THE PIECES: from the monster truck's debris pool (TUNE.monster.debris, its cap).
    // hitPieces at the ball's hit, landPieces where each tower lands; speeds in m/s.
    hitPieces: 40, landPieces: 14, pieceSpeed: [5, 13], pieceUp: [3, 10], pieceSize: [1.4, 3.4],
    pieceSpread: 5,                 // m/s sideways, at most, for the pieces off the ball's hit
    // ... which are bigger than a landing's and bright, so they read against a grey tower
    // (TUNE.palette: warning, fire, white, sand), from across the ball's face out to hitRim x ballR
    hitPieceSize: [2.4, 4.8], hitColours: [0xffd23e, 0xff7a1a, 0xf2f4f7, 0xd9c27e], hitRim: 1.3,
    dust: 6, dustSize: 4.5, dustRise: 4, dustLife: 3,
    rumble: 0.2, rumbleHz: 46,      // the wind-up's growl (a tone), and the slew's hum
    hum: 0.06, humHz: 70,
    // THE CAMERAS. The seat: a toy's high cab, left of the boom and behind the slew ring,
    // ABOVE the line from the resting ball to the ring (from 10.5 m up the ball stood
    // in front of the ring: crane_checks measures the two discs apart, aiming and
    // counting), `pitch` degrees down and turned `yaw` degrees toward the boom, so the
    // ring sits mid-windscreen with the ball under it and the falling row clear of it.
    // The chase: behind, out to the right and above,
    // looking at a point down the aimed row (`look` m out, `lookUp` m up), easing at `lag`.
    seat: { side: -10, up: 42, fwd: -6, pitch: -4, yaw: -6 },
    chase: { back: 95, side: 70, up: 62, look: 140, lookUp: 26, lag: 3 },
    selfLight: 0.3,
  },

  // v141: THE MONSTER TRUCK HE DRIVES (monster.js) -- not the set-piece below,
  // which stays as it is. About three times the SUV. Anywhere, on or off road,
  // steering freely; it never bangs: what it meets is crushed or knocked flying
  // and pops back once he has gone, and what is too big to crush stops it.
  monster: {
    scale: 1.7,                     // over the 7 m set-piece model: 12 m long, ~9.5 m tall, 3 m wheels
    cruise: 24, burst: 34, reverse: 7, accel: 9, brake: 7, coast: 2.5,   // m/s and m/s^2
    turnRate: 70, turnInPlace: 40,  // degrees a second at full steer: rolling, and stopped
    steerDead: 0.08,                // a hand resting on the glass does not steer
    gravity: 12,                    // in the air: a cartoon's, a high arc
    step: 3.2,                      // it rolls up on to anything this much higher than its wheels
    hullR: 5.5, hullH: 9,           // its body against what it meets: a column this wide and tall
    crushH: 22,                     // anything up to this tall is crushed; taller stops it (a shove)
    crushMinV: 0,                   // ... at ANY speed (v143): instant on contact -- stopped against a house, the first push goes through it
    crushSlow: 0.85,                // its speed after each crush
    landCrush: 6,                   // landing from a jump at this sink rate crushes what it lands on
    popR: 140, popAfter: 5,         // what it crushed pops back once he is this far off, after this long
    debris: 140, debrisLife: 2.4,   // the pieces that fly off a crush (one instanced draw)
    burstMin: 24, burstMax: 70,     // ... this many from one thing crushed, scaled by its size (the smallest still a burst)
    debrisClear: 10,                // ... and none starts nearer his cab than this
    quietAfterCrush: 4,             // no set-piece countdown starts for this long after a crush (v143)
    // the chase; the seat (11.5 m up in the cab, 5 m back, 8 degrees down, a wide lens); and, pulled in by a building
    // behind it, the chase as near as it must come and up over the cab
    cam: { back: 30, up: 13, lag: 4.5, look: 22, eye: 11.5, seatBack: 5, seatPitch: 8, seatFov: 84, minPull: 0.12, pullRise: 16 },
    speedSteps: [0.6, 0.8, 1.0, 1.3, 1.6],
  },

  monsterTruck: {
    n: [258, 880], s: [230, 420],   // the jump leg, north (the start) to south, ~95 m west of the road; the return leg runs west of it
    loopR: 40,                      // the two U-turns' radius: the return leg is 2 x loopR west
    trackW: 32, dirtY: 0.25,        // the dirt track, and how far it stands over the ground
    runUp: 110,                     // metres of run-up before the ramp
    rampLen: 60, rampRise: 30,      // the ramp: a 27 degree lip, as tall as a ten-storey block
    cars: 5, carGap: 17, carsAt: 346,    // five junk cars, nose to tail, starting this far along
    carScale: 3.6,                  // the junk cars, over a 4 m car: 15 m buses' worth -- the truck still a fifth bigger than five of them
    squash: 0.32,                   // a squashed car is this tall
    truckScale: 9,                  // the truck, over its 7 m model: 63 m long and 55 m tall -- a tower block on wheels
    accel: 10, topSpeed: 52,        // m/s^2 and m/s up to the lip
    gravity: 15,                    // in the air (a cartoon's: a high arc that comes down soon)
    brake: 22, returnSpeed: 14,     // after the cars, and round the loop home
    rest: 1.5, popDelay: 0.5, popTime: 0.45,  // stopped at the far end; the cars pop up this far apart, each taking popTime
    airT: 4.0,                      // seconds in the air, for arming: from the lip to the cars
    crushReach: 2.2,                // a car under the truck within this x truckScale of its middle is squashed
    clearAhead: 40, clearSpeed: 30, // anything sitting still on the track this far ahead is stepped off it, this fast
    armR: 1100, innerR: 90, coneDeg: 42,
    carView: 310,                   // (unused by the car now: kept so a test holding it off still reads)
    carArmR: 2000,                  // the car arms only within this of the landing (at the top speed step he covers 1.2 km before it lands)
    monsterQuiet: 650,              // v141: in his own monster truck nearer the landing than this, it does not arm (he is in the arena himself)
    landBearing: 18, landBearingR: 12,   // ... on his RIGHT less: he sits on the left, and the buttons and the map screen are there                // in the car it arms so that, at the landing, the truck is this many
                                    // degrees off his nose -- in the open windscreen, whichever way he drives
    count: 3,
    reticleR: 14, reticleRate: 2.4, reticleY: 42,
    hearR: 2400, roar: 0.22, roarHz: 52,
    shake: 0.3, shakeR: 900,
    puffs: 90, selfLight: 0.3,
    drawFog: 1.45,
  },
  // ---- The lock, and the dock it leads to (js/lock.js).
  //
  // A lock only means anything if the two waters are at DIFFERENT HEIGHTS, and
  // this game has one sea plane at TUNE.waterLevel. So rather than assert a
  // difference that is not there, the far side is a new place: an impounded dock
  // cut into the headland north of the harbour, held six metres up, whose only
  // way in or out by water is the chamber. The lift is then honestly earned --
  // and being six metres up is the payoff, because from in there he can see over
  // the spit.
  //
  // HOW THE SECOND WATER LEVEL IS ALLOWED TO EXIST. CLAUDE.md says water is
  // `terrainEff < waterLevel` and nothing else, and the reason for that rule is
  // that water defined in two places drifts apart from the ground. So this does
  // not add a second definition -- it GENERALISES the one there is. `seaLevelAt`
  // in terrain.js is now the single answer to "how high is the water here", and
  // it returns TUNE.waterLevel everywhere except over this dock and this
  // chamber. Flotation, the hull's resting height and the wake all ask it. The
  // rule still holds; it just takes a position now.
  //
  // WHAT THAT MEANS FOR THE GROUND, and it is the whole trick:
  //   * the DOCK floor sits ABOVE the global sea (waterLevel + lift - dockDepth),
  //     so the world's own water plane does not appear there at all -- the only
  //     thing that fills it is the dock's own raised surface.
  //   * the CHAMBER floor sits BELOW the global sea, because it has to hold
  //     water at both heights.
  //   * the RIM has to stand clear above waterLevel + lift or the dock's water
  //     would read as a puddle sitting on top of a field.
  // Cut in that order, after the harbour, exactly as the harbour is cut.
  //
  // It is never the way anywhere. The harbour mouth under the drawbridge is
  // still wide open and still the way to sea; the lock leads only to the dock,
  // and the dock is somewhere to go rather than somewhere he has to pass.
  lock: {
    lift: 6,                          // how much higher the dock is than the harbour
    dockDepth: 4,                     // water in the dock, once it is full
    chamberDepth: 5,                  // ... and under the chamber at the LOW level
    // The chamber is FIFTY METRES WIDE and a hundred and forty long. That is
    // five beams and nearly three lengths of the yacht, which is absurd for a
    // real lock and exactly right for a four-year-old lining a ship up on a gap.
    chamber:   { x: [1425, 1475], z: [-6030, -5890], feather: 26 },
    approachS: { x: [1425, 1475], z: [-6110, -6030], feather: 26 },
    approachN: { x: [1425, 1475], z: [-5890, -5836], feather: 26 },
    dock:      { x: [1250, 1750], z: [-5820, -5600], feather: 60 },
    rim:       { x: [1170, 1830], z: [-6040, -5480], feather: 110, y: 9.0 },
    gateS: -6030, gateN: -5890,       // where the two gates stand
    wallY: 7.4, wallT: 9,             // the chamber's masonry: top height and thickness
    gateH: 15, gateT: 1.8,            // a gate leaf, and how thick it is
    gateOpenDeg: 82,                  // how far back the leaves swing against the walls
    gateTime: 3.4,                    // seconds for a gate to swing
    fillTime: 7.0,                    // ... and for the water to change level
    warn: 2.6,                        // bells and beacons before anything moves
    nearGate: 130,                    // this close and the gate on his side opens itself
    insideMargin: 16,                 // he must be this clear of both gate lines to be "in"
    idleReset: 26,                    // sitting in the chamber doing nothing: it lets him back out
    beacons: 4, sillLamps: 8,
    // the dock, once he is up there
    quayY: 5.6, boats: 4, sheds: 2,
    stacks: 4,                        // a few container stacks on the wharf
  },

  // ---- The speedboat (js/boat.js). The same one-finger stick as the car, and
  // one thing only a boat can do: the water cannon. Nothing here is a timing
  // window -- the cannon is gated on where the bow is POINTING, not on how long
  // a button was held at the right instant.
  boat: {
    cruise: 42,                  // fast enough for the harbour to go past
    accel: 16, drag: 13,         // it accelerates hard and coasts a long way
    burst: 1.45, burstTime: 1.8, // drag up: the bow lifts and it goes
    steerRate: 46, steerAccel: 4.5,
    bankDeg: 16,                 // it banks INTO the turn, the opposite of the car
    hullR: 4.5,                  // the hull's own radius, for bumps and bangs
    crashSpeed: 20,              // below this a contact is a bump, not a bang
    crashDebounce: 0.9,          // seconds of GAME time between bangs, driven by the frame
    draft: 0.6,                  // this much water under it counts as floating
    planeAt: 20,                 // it comes up on the plane above this
    planeRate: 2.2, bowRise: 7, trim: 1.5, planeLift: 0.55,
    bob: 0.12,                   // how much it heaves when he lets go. Small: a hull this
                                 // shallow visibly swamps itself at anything bigger, and the
                                 // rocking he actually reads is the roll, not the heave.
    // NEVER STUCK. A beached hull slides itself back to the water; the delay is
    // long enough to see what happened and short enough that it is never a wait.
    // The rings are searched in order until one finds water. One ring is not
    // enough: 115 m up a beach every sample was sand and the hull sat there.
    beachedMax: 0.25, beachProbe: 22, beachRings: [22, 55, 130, 300, 650],
    refloat: 24, refloatDelay: 1.0, strandedAfter: 5,
    gravity: 19,                 // ... while it is off the ramp
    slapGain: 0.05,
    // The water cannon. `cannonAim` is the dot product the bow has to reach for
    // the water to be going anywhere near the fire -- about 40 degrees of slop,
    // which is a lot, because he is four.
    // `cannonRadius` is where the BUTTON appears -- far enough out that he can
    // see it and drive in. `cannonReach` (+ slack) is how close the water
    // actually gets there, so the button is an invitation and the arc is honest.
    cannonRadius: 260, cannonReach: 90, cannonSlack: 25, cannonPuffs: 4,
    cannonAim: 0.76, cannonSheet: 1.6,
    camChase: [22, 8], camLag: 5,
    speedSteps: [0.55, 0.78, 1.0, 1.4, 1.85],   // top step ~78 m/s: the harbour really moves
    // ---- THE STERN PLUME, which used to look like smoke.
    //
    // There was a "rooster tail" here: one white sphere a few metres astern,
    // climbing nine metres a second and growing to a five-metre ball. The chase
    // camera sits twenty-two metres astern and eight up, looking forward -- so
    // that ball went up through the middle of the shot and sat there. It read as
    // an engine on fire rather than as water, and it hid the thing he was
    // steering. Readability beats realism, so it is gone.
    //
    // What replaces it is deliberately almost nothing, because it was carrying
    // no spectacle: the bow wave and the side wake already say "fast". A single
    // low, translucent puff at the transom, at idle only, below the chase
    // camera's sightline and behind the helm's -- and above `plumeMaxSpeed`
    // nothing at all, which is the speed at which he is actually looking where
    // he is going.
    plumeMaxSpeed: 12,          // above this: no plume, at all
    plumeEvery: 0.42,           // seconds between wisps -- sparse on purpose
    plumeSize: 0.55, plumeRise: 0.5, plumeLife: 0.7,
    plumeBack: 6.5, plumeY: 0.5,// astern of centre, and above the waterline
    // The side wake, which stays -- but it is no longer a wall.
    //
    // Three numbers were wrong together, and only the third one is obvious once
    // you look at a screenshot instead of a number. It CLIMBED (7.2 m/s for a
    // second and a half, straight up through the sightline). It was HUGE (a
    // puff grows to 2.2x its size, so 2.9 became a six-metre ball). And it was
    // emitted only ELEVEN METRES behind a boat the chase camera sits twenty-two
    // behind -- so a six-metre ball sat nine metres in front of the lens and
    // filled the bottom of the frame, with the boat somewhere behind it.
    //
    // `[base, plane]` pairs: the value at rest, and how much full plane adds.
    // Lower, smaller, and thrown wider, so the wake is plainly there, off both
    // quarters, and the middle of the shot is empty.
    wakeRise: [1.2, 1.6], wakeLife: [0.7, 0.3],
    wakeSize: [1.1, 0.7], wakeSpread: [3.2, 5.5],
    // The helm. Metres above the WATERLINE, with -Z forward, measured against the
    // real hull: it is a low offshore boat and its screen tops out barely a metre
    // above the sea, so an eye at car height floated above its own windscreen.
    helm: { width: 2.2, dashTop: 1.02, seatX: -0.40, eyeY: 1.42, eyeZ: 0.30, wheelTurn: 2.2 },
  },

  // ---- The yacht (js/yacht.js). Everything about it is weight: slow away, slow
  // to turn, a long time to stop, and a bow wave you can see from the shore.
  //
  // DRAG UP IS THE HORN, not a burst. Fifty metres of ship has no burst to give,
  // and the horn is the thing a four-year-old will press over and over -- the
  // whole harbour answers it.
  //
  // Its one boat-only thing is that IT IS A PLACE: a helipad on the stern the
  // helicopter can land on while she is under way, and a garage in the transom
  // that swallows the speedboat. Both are a vehicle inside a vehicle, and
  // neither is ever required.
  yacht: {
    len: 52, beam: 9.4, draft: 2.4,
    cruise: 17, accel: 2.0, drag: 1.4,
    steerRate: 9, steerAccel: 1.1, bankDeg: 4,
    hullR: 17,                        // she leans on a pier; she does not explode against it
    bob: 0.10,
    // Her berth is on the WEST wall, not among the small craft. Fifty-two metres
    // does not fit in a marina: laid alongside the big pier she overlapped both
    // it and the main walkway, the hull collision pushed her off both at once,
    // and she spent the whole of her first run being shoved gently back and
    // forth between them. Real ports put ships like her on their own wall for
    // exactly this reason. She points at the harbour mouth, worked out at spawn
    // rather than written down, so moving the mouth moves her with it.
    berth: [860, -6360],
    // She CANNOT BEACH. A probe ahead and off each bow finds the shoal and adds a
    // nudge toward the deeper side, so he feels a big ship not wanting to go
    // somewhere -- which is what a big ship is like -- and is never told off.
    shallow: 60, shallowTurn: 20,
    // ... and it stands down for the harbour mouth, which is shallow water on
    // both sides on purpose. `dot` is about 32 degrees of slop either way.
    gap: { range: 900, dot: 0.85, half: 230 },
    horn: { hz: 82, dur: 2.6, cooldown: 3.2, replyDelay: 0.9, range: 1100, echo: 0.55 },
    anchor: { idleTime: 3, dropTime: 1.6 },
    // Measured against the real hull: her main deck is 6.6 m above the waterline
    // and her transom 26 m aft of the middle.
    pad:    { x: 0, z: 16, y: 6.9, r: 7.4, lamps: 10 },
    // `y` is the HINGE, at the foot of the transom, and `openTilt` is how far
    // past horizontal the ramp dips so it actually reaches the water.
    garage: { z: 25.5, y: 1.6, w: 7, h: 4.6, openTilt: 0.22, doorTime: 2.4, radius: 90, reach: 12 },
    bridge: { trigger: 430, warn: 3.5 },
    bridgeView: { eyeY: 11.2, eyeZ: 6, seatX: 0, seatZ: -4, width: 7,
                  dashTop: 10.4, wheelTurn: 2.0, radarRpm: 14, radarRange: 900 },
    camChase: [95, 34], camLag: 3,
    hullGain: 0.045,
    speedSteps: [0.6, 0.8, 1.0, 1.45, 1.9],   // fifty-two metres at 32 m/s, which is a sight
    // Her stern plume, on the same terms as the speedboat's and for the same
    // reason. Her transom is 26 m aft and the chase camera 95 m aft and 34 up:
    // anything that climbs from back there crosses the shot. She gets one wisp
    // at a manoeuvring crawl and nothing once she is under way.
    plumeMaxSpeed: 5,
    plumeEvery: 0.55, plumeSize: 1.1, plumeRise: 0.4, plumeLife: 0.9,
    plumeBack: 26, plumeY: 1.2,
    // HER WAKE HAD TO COME DOWN TOO, and the bridge view is what proved it.
    // A puff grows to 2.2x its size, so a 4.6 became a TEN-METRE ball -- and the
    // bow wave is thrown from 26 m ahead of centre while the bridge camera sits
    // 6 m abaft it. Twenty of those, ten metres across, standing thirty metres
    // dead ahead, turned the whole wheelhouse view into white fog: the horizon
    // was a smudge and the harbour behind it was gone. Halved and thrown wider,
    // the bow wave still says "this is fifty metres of ship" and it does it off
    // her shoulders, where he can see past it.
    // `[base, k]` where k is her speed as a fraction of cruise.
    bowSize: [1.4, 0.9], bowSpread: [6, 0.9], bowLife: 1.1,
    sternSize: [1.6, 1.4], sternLife: 1.2,
  },

  // ---- Things to do at sea (js/seaevents.js). Five of them, and every one obeys
  // the rules the space events obey: never required, never blocking, and it
  // never takes anything away. The jet-ski is rubber-banded like the rival
  // rocket, so there is no winner and nothing to lose by being slow.
  // ---- (v275) RESCUES with his other vehicles (js/rescuekit.js), and the helicopter's (js/helirescue.js)
  // (v286) the decks the missions and their parts are dealt from (js/deck.js)
  deck: { seed: 0x51c3a7, save: "lp.decks" },

  rescue: {
    first: 5, again: 80, callT: 26,         // s of free flying before the first call; before the next one after any ending; a call nobody answers goes quiet
    radioT: 1,                             // (v286) s between askings whether the radio button has a mission to give
    other: 8, readyT: 2, tellT: 25,          // (v286) s the mission whose turn it is may find nowhere to start before another comes; s its voice has to get ready; s the last one's lines are kept
    joinD: 160, away: 420, quiet: 110,       // m nearer the place: he has joined; m farther off than he had come: he has left; s of nothing at all: over
    lift: 0x303030, person: 2.6,                             // how tall a person is drawn (m): a little big, to be seen
    rectEvery: 20,                           // frames between readings of the screen's clear part
    // hoops: `leg` m apart, got within `got` m, `touch` px to touch; `coast` m he drifts on toward the next; `agl` m over the ground and `clear` m off anything solid
    hoop: { leg: 235, got: 46, touch: 72, coast: 130, r: 12, tube: 1.5, max: 8, color: 0xffd23e, next: 0xf2f4f7, agl: 24, clear: 6, look: 15 },
    glide: { v: 44, t: [0.8, 2.6], far: 170 },   // the last bit on to a spot: m/s, s (least, most); farther than `far` m it is flown first
    floor: { sink: 3, lift: 14 },            // m under the hold the down button stops at; m/s he is lifted to it from lower
    hold: 2.5, offR: 14,                     // the hold on the spot: its pull (1/s); m off it and he has left
    // the lead: a hoop or a spot not in the clear (js/rescuekit.js rsqLead): px kept round the clear part; the hoop's radius inside the ring, px;
    // `toward`: moved off his own vehicle, how much the side nearest the way to go is preferred, and `graze`, what each px of it still over the vehicle costs where there is no room;
    // an arrow once the ring is moved over `off` px, its half length px, swaying `nudge` px; m out it is drawn; s to ease to its place
    lead: { toward: 0.6, graze: 2, pad: 10, hoop: 60, off: 45, arrow: 26, nudge: 5, rate: 5, at: 60, ease: 0.5, edge: 0xf2f4f7 },
    farK: 2.2, tapPx: 22, tapT: 0.6, farT: 3.5,   // two quick taps this far (ring radii) from the ring fly him off
    payHold: 6,                              // s of the last scene a stray touch does not fly him out of
    cam: { t: 0.7, swing: 1.1, pad: 30 },                // the shot eased in and out (s); px kept round it
    flare: { period: 5.5, rise: 1.3, height: 46, fall: 3, size: 0.24, ball: 0.055, min: 6, lookUp: 9, trail: 9, color: 0xe0483e, core: 0xe0483e, smoke: 0xff7a1a },
    pickT: 0.3,                              // s a still finger on a hoop counts as a tap, where the drag drives (rsqPick)
    // (v279) the speedboat's ship rescue (boatrescue.js), in California's harbour: surveyed clear of the channel, the cruise ship, the ramp and the ferry
    boat: {
      site: { x: 1830, z: -7560, away: [-1, 0.25], where: "rocks" },                 // the rocks' middle; the way out to open water
      sites: [{ x: 1080, z: -7640, away: [0.7, 0.7], where: "light" }, { x: 600, z: -7340, away: [1, 0], where: "palm" }],   // (v286) the lighthouse and the palm island, surveyed clear of the cruise ship's lane
      // (v286) the parts: the smoke [s between puffs, size, rise, life]; the octopus on the ship's side and the seal on its bow [x, y, z, size, turn]; the dolphins [turns a s, m ahead, m aside, m up, size]; while they tow it is on his own boat's bow [m ahead, m up, size, turn off facing him]; where they wait on the quay [m along it, m between them, size]; the gull on the line [how far along, m over it, size]
      parts: { smoke: [0.16, 3.2, 7, 1.9], octopus: [4.6, 3.2, -3, 1.25], seal: [0, 3.9, -8.6, 1.5, 0.6], sealOn: [2.8, 0.4, 0.95, 0.35], quay: [-30, 5, 1.8], dolphin: [0.55, 6, 7.5, 3.2, 1.5], gull: [0.35, 0.2, 1.2], dogs: [5, 1.9], comeT: 1.1 },
      rocks: { r: 27, list: [[0, 0, 13, 15], [14, 9, 9, 9], [-13, 8, 8, 8], [5, -15, 10, 11], [-11, -12, 7, 6], [19, -7, 6, 5]] },   // [x, z, r, h] m
      ship: { len: 34, beam: 9, turn: 55 },                          // m, and how far (deg) it lies off the way out
      drift: { m: 16, t: 22, gap: 11 },                              // it drifts `m` in, slower and slower (e-fold t s), and lies still `gap` m off the rocks
      body: [2.5, 4, 6],                                             // m, his boat's half width, height, half length: a ring moved from its thing stands off it
      lead: 17, side: -75, stern: 5.4, mark: 26, pullM: 26, rev: 0.95, stop: 60,   // m: his boat off its bow (turned `side` deg); his stern; the float he points at; the pull; the last hoop short of it
      rope: { len: 24, least: 17, r: 0.13, shot: 2, n: 12, arc: 7 }, throwT: 0.9, slide: 1.2, lost: 90,
      nodes: [[1300, -6540], [1300, -6960], [1300, -7190], [1540, -6560], [1440, -7400]],   // the ways round: the mouth, the bridge, the breakwater's gap
      way: { step: 12, y: [-0.5, 2.5] },                             // a way tried every `step` m, from under to over the water (m)
      warn: 3.0,                                                     // s of bells and lamps before the spans move
      foam: { every: 0.13, side: 2.6, size: 0.8, rise: 0.9, life: 0.55 },   // the pull's spray at his stern: low, small and to the sides
      wide: 11, leg: { out: 180, tow: 102 }, hoopY: 7, got: 20,
      speed: { out: 60, tow: 32, reel: 46, accel: 34 }, helm: 2.6, turnIn: 26, there: 9, stall: 3, look: [26, 52], coast: 90, leave: 60,
      lift: [1300, -6945], via: [1300, -7175], liftR: 165, berthIn: [1618, -6575], berth: [1580, -6612], moorT: 2.4,   // before the bridge; it opens by itself within `liftR` m; the quay
      quay: { x: 1585, z: -6640, len: 84, w: 36, y: 3.2 },
      draw: 2600, call: [240, 1900], ahead: 40, aheadT: 8, keep: { ramp: 190, lock: [1150, 1850, -6150] }, gone: 260,
      touch: 58, touchBig: 74, pull: 2.6, assist: 5, snap: 0.9,
      pay: { out: 0.2, along: 0.5, throw: 1.7, tie: 1.7, turn: 1.0, pull: 1.4, tow: 0.2, bridge: 2.6, in: 0.1, loose: 10 },
      crewTurn: [1.2, 1.7], horn: 92, arcs: 12,
      show: [[0.1, ["horn", "confetti"]], [1.6, ["fanfare", "arcs"]], [3.4, ["cheer"]], [5.6, ["confetti", "horn"]]],
      cam: { help: { back: 0.8, side: -0.6, down: 0.5, rocks: 12, end: 9 }, berth: { x: [-20, 46], y: [0, 15], fwd: [0.1, -0.36, -1] }, pay: { x: [-18, 84], y: [0, 22], fwd: [0.55, -0.26, -1] } },
    },
    heli: {
      // a mountain and a pad by each city, clear of everything solid (surveyed 2026-12-22)
      sites: [{ x: 880, z: 6290, pad: [560, 5730], flip: true, where: "snow" }, { x: -640, z: -6170, pad: [-320, -6810], where: "snow" }, { x: -280, z: 13070, pad: [440, 12950], where: "snow" },
        // (v286) a red rock and a green hill by each city too, surveyed the same way (2026-12-24)
        { x: -460, z: 6090, pad: [-155, 6216], where: "red" }, { x: -280, z: 5550, pad: [50, 5550], where: "green" }, { x: 480, z: -5890, pad: [810, -5890], where: "red" },
        { x: -840, z: -4990, pad: [-510, -4990], where: "green" }, { x: 600, z: 13530, pad: [930, 13530], where: "red" }, { x: 960, z: 14190, pad: [1290, 14190], where: "green" }],
      // (v286) the other mountains: over `peak`'s numbers. The red rock stands like a tower; the green hill has waterfalls at these bearings (rad), so wide and so far off it (m)
      peaks: { snow: {}, red: { r: 120, h: 104, pow: 0.62, ridge: 0.08 }, green: { r: 165, h: 92, pow: 1.05, ridge: 0.05, falls: [0.6, 2.7, 4.8], fallW: 3, fallUp: 0.9 } },
      // the parts on the top: what went wrong [m to the right of the hover, m ahead, its size, m up, its turn]; the surprise's sizes, s the gull takes to come, the goat's place [m ahead, m up on the line; at home m to the right of them, m nearer], the umbrella's, the gust's swing (m)
      wrong: { balloon: [-5.6, 1.5, 1.0, -0.4, 0.4], snowball: [-5.4, 2, 1.0, -0.4, 0], ladder: [-4.4, 1.5, 0.95, 0, 0] },
      mate: { k: { goat: 1.15, gull: 1.35, gust: 1.0 }, line: 1.45, inT: 1.4, goat: [1.9, -0.3, -2.5, 0.6], gust: [0.75, 1.5], sway: 0.7 },
      balls: { k: 1, up: 1.6, top: 70 }, dogs: [8.5, 3.2, 1.05],   // the balloons' rise; the dogs: m out from the pad's middle, their ring, their size
      peak: { r: 170, h: 112, flat: 9, pow: 1.3, ridge: 0.16, skirt: 16, rings: 11, seg: 40, snow: 0.55 },
      draw: 2300, toys: 380, call: [300, 1500], callFar: 4000, ahead: 28, aheadT: 10,   // m it is drawn from; m a call may come from; degrees off his nose, for so many s
      over: 12.5, stop: 95, winch: [2.35, 0.75, -0.2], stow: 1.0, grab: 3.1, off: -3.6, snap: 0.55,   // m: the hover over the ledge; the last hoop short of it; the winch's end on the body; the hook
      touch: 58, touchBig: 74, pull: 2.6, assist: 5, reel: 1.2, inT: 1.0, camDown: 0.16,
      pay: { fly: 0.3, hover: 0.9, door: 1.5, lower: 1.3, hook: 1.5, clip: 2.2, up: 1.3, aboard: 2.6, home: 0.3, land: 10 },
      pad: { r: 13, over: 30, stop: 62, v: 24, t: [1.2, 3.4] },
      folk: 9, out: [0.9, 2.2], gone: 230,   // m the family stands out; the climber hops out at, for (s); m off and the scene goes
      show: [[0.1, ["fanfare", "confetti"]], [2.6, ["cheer", "rainbow"]], [5.2, ["confetti"]]],
      bow: { r: 27, w: 1.35, seg: 40, back: 34, t: 1.6, o: 0.8 }, payCam: [0.5, 0.2],
    },
    // (v278) the monster truck's (js/truckrescue.js): a bus out of the mud. A place is laid out in `a` m along the pull, `b` m to its right
    truck: {
      sites: [{ x: 580, z: 580, h: 315, where: "field" }, { x: -180, z: 580, h: 60, where: "farm" }, { x: 0, z: 1000, h: 0, where: "pond" },
        { x: -450, z: 700, h: 240, where: "field" }, { x: 950, z: 600, h: 120, where: "farm" }],   // (v292) one more on each side of the motorway, surveyed the same way (2026-12-24): from the end of any of them there is another to go to
      stay: 330,                              // (v286) m within which the bus he can see stays the one it is
      // the parts, in a place's own (a, b): what went wrong [a, b, size, turn]; the pig [a, b, size], the guests on the roof [m up, m back, size]; s they take to come; the party's table [a from the stop, b, size]
      parts: { cow: [14, -10, 1.45, -2.2], ducks: [9, -9, 1.5, -1.4], tree: [12, -13, 1.25, 1.35], pig: [-13, 2.6, 1.6], frog: [6.2, 5.2, 1.35], goose: [6.2, 5.4, 1.35], comeT: 0.9, table: [33, 43.5, 1.25], sheepK: 1.5 },
      pond: [8, -26, 22, 11],
      kit: { hoop: { got: 15, touch: 72 }, glide: { far: 60 }, away: 300, joinD: 60, offR: 16, hold: 7 },   // the rescue kit's numbers, for a truck
      callFar: 1250, stayTap: 110,            // (v292) the radio button's: from how far off, and no nearer than this but for the bus before him
      call: 720, armR: 130, ahead: 40, aheadT: 8, tryT: 1.5, arena: 45, draw: 1500, gone: 230, look: 14,   // m a call may come from; near the bus it comes at once; degrees off his nose, for so many s; m round the arena no call comes
      bare: [-60, 400, -40, 75],              // the ground kept clear of trees and houses: a from, to, b from, to
      goV: 29, coastV: 17, coastT: 3.5, towV: 18, towCoast: 12, slowV: 9, steer: 2.4, near: 5, stall: 3,   // m/s sent to a hoop, drifting on to the next, towing; its steering; stuck this many s it stops trying
      pass: 2.5, body: [6, 9, 7],             // m kept off the bus going round it (over his truck's own); his truck's half width, height, half length: a ring stands off it
      leg: 72, hoopY: 9, from: [58, 0], round: 34,   // the hoops: m apart, up; the last one ahead of the bus; how far round its side
      back: { v: 16, t: [0.9, 2.3] }, box: [6, 9],  // backing up: m/s, s; the box's half sizes
      at: 28, hitch: [6, 4.4], out: [8, -0.5], rope: 10, reel: 4, reelT: 0.8,   // where he stands; where the line leaves the truck; the hook's end of step 3, from the eye; the tow line's length (m), its reeling
      touch: 58, touchBig: 74, touchBus: 96, snap: 30, drop: 62, dropHook: 42, lineT: 2.4, assist: 5, takeT: 1.1, takePx: 60, burst: 0.35, help: 0.5,
      heaves: 3, heaveT: 1.15, rest: 0.45, heaveA: [0.5, 1.4], pullA: 13, popT: 1.4, popA: 7,   // the pull: s a heave, the slump after; m it gives; the pop
      pay: { go: 0.3, back: 0.5, line: 1.1, hook: 1.2, lock: 1.6, mats: 1.4, pull: 2.8, tow: 0.3, free: 1.4, honk: 13 },
      mud: { a: 20, b: 13, up: 0.14, slow: 0.5, cols: [0x7a4e30, 0x6b4229, 0x94683f] },
      bus: { len: 17, w: 5, h: 6.3, win: 6, axle: 5.4, wheel: 1.15, eye: 1.7, at: -2, sunk: 0.95, nose: 3, roll: 6 },
      mat: { len: 5, w: 3.4, up: 0.35, v: 5, seat: [[7, 2.4], [-3.6, 2.4]], from: [[14, 15], [4, 17]] },
      towWay: [[88, 3], [134, 9], [180, 18], [226, 25], [268, 26], [306, 26]], end: [318, 26], lane: { a: [215, 395], b: 52, w: 13, up: 0.16 },
      stopA: 26, drive: 12, shelter: [47, 37], folk: [[41, 42.5], [45, 44], [49, 42.5]], keep: 13, person: 4.4,
      show: [[1.5, ["honk", "roll"]], [2.2, ["party", "fanfare"]], [7, ["cheer"]], [9.5, ["honk"]]], partyT: 7,
      cam: { down: 0.34, downEnd: 0.26, turn: 0.12 }, towCam: { back: 26, up: 15, t: 1.6 },
      puffs: 150, gravity: 17,
    },
    // (v283) Captain Kite's robbers (js/kiterobbers.js)
    kite: {
      kit: { away: 620, joinD: 90, offR: 9 },
      // the ways they run: [x, z, roof y] (no y: the pavement); `hops`: the legs that are jumped. Surveyed clear of the roofs' own boxes (2026-12-24)
      routes: {
        tiptoe: { pts: [[-539.4, 4189, 75.3], [-555.4, 4189, 75.3], [-569.4, 4201, 75.2], [-585.4, 4201, 75.2], [-600.4, 4176, 67.2], [-563.4, 4176, 67.2]], hops: [1, 3] },
        hop: { pts: [[-563.4, 4242, 68.1], [-600.4, 4242, 68.1], [-597.4, 4267, 75], [-581.4, 4267, 75], [-573.4, 4282, 66.8], [-536.4, 4282, 66.8]], hops: [1, 3] },
        twirl: { pts: [[-384.4, 4414, 69.3], [-347.4, 4414, 69.3], [-339.4, 4399, 75], [-323.4, 4399, 75], [-320.4, 4374, 69.8], [-357.4, 4374, 69.8]], hops: [1, 3] },
        roll: { pts: [[-281, 4240], [-281, 4284], [-281, 4306], [-281, 4350], [-281, 4372], [-281, 4412]], hops: [1, 3] },
        march: { pts: [[-280.6, 4044], [-280.6, 4086], [-280.6, 4108], [-280.6, 4152], [-280.6, 4174], [-280.6, 4218]], hops: [1, 3] },
        skip: { pts: [[-280.6, 4044], [-280.6, 4086], [-280.6, 4108], [-280.6, 4152], [-280.6, 4174], [-280.6, 4218]], hops: [1, 3] },   // (v286) where he marches: on an avenue further west he was out of the picture most of the way
        tub: { pts: [[-292, 4118], [-292, 4135], [-292, 4191], [-292, 4201], [-292, 4257], [-292, 4267], [-292, 4323], [-292, 4340]], hops: [1, 3, 5], tub: true },   // (v286) the middle of an avenue with no signals; over its crossings, up well before a car turning there and down well after
      },
      // `sneak` m/s till he is spotted, then `v` down to `puffed` over `tire` s, then he sits; a jump's height: m, and per m of it
      run: { sneak: 3.5, v: 13, puffed: 4, tire: 16, hopV: 13, hop: [3, 0.16] },
      start: 170, see: 95, seeMost: 4,                                          // m from Kite he sets out at, about; he is found nearer than this, with a clear line in to him; without one, once he has been in sight so long (s)
      reach: [20, 32, 14, 55], least: 5,                           // the line's reach (m): at first, once he has run this long (s), and sat down; never before he has run `least` s
      dive: { after: 0.15, aside: 0.25, from: 135, again: 1.2, off: 12, up: 6.5, v: 28, t: [1.2, 3.8], v1: 9, every: 5, round: [0, 0.5, -0.5, 1.1, -1.1, 1.8, -1.8, 2.6, -2.6] },   // a line in to him: from so far (m), to `off` m from him and `up` over his middle; another as soon as he is `again` times that away
      // (v286) his bathtub: its size (m; between the lanes there are 2.05 m either side of the middle, the traffic's boxes off it); his size in it and beside it; where he sits; the loot's size on it; s between honks, suds; m/s^2 it stops at
      // without him; how far out in front he hops, over s; how far the line lifts him out of it; its turn at each end, in the air: from so far, so high; put away further than `gone` m
      tub: { w: 3.4, l: 6.4, h: 1.9, k: 1.35, kOut: 1.55, seat: 0.55, loot: 0.52, honk: 2.6, bubble: 0.16, brake: 14, hopV: 17, hop: 10.5, out: 6.2, leap: 0.7, lift: 3.4, turn: [8, 5.2], gone: 110 },
      col: { pink: 0xe58ab0, bear: 0xb9793f, bearLight: 0xe6bd86, room: 0xf4d9a4, cream: 0xf0d8b0, skins: [0xe0a878, 0x8d5a3a, 0xe8b48c, 0xc98a5e, 0x6f4630, 0xf0c39a] },   // (the sweet things, the bear, people: not in the palette)
      coilTop: 0.42, chuteK: 1.45, chuteUp: 1.6, flareUp: 34,                      // the parcel stops so far (his own m) under his shoulders; his size in the chute, how far he sticks out of it (m); m over him the call's flare starts
      lift: { from: 75, px: 128, t: 0.45 },                          // (v286) a thing further than this (m), or behind a wall: its ring keeps so far (px) off Kite, eased over s
      chase: { near: 115, far: 180, look: 0.6, aside: 17, over: 10, steep: 62, min: 5, rate: 3, in: 0.8 },                      // (v286) the camera looks this much of the way down to him, all of it nearer than `near` m; (v286) and stands across Kite from him, so many degrees aside and over the line between them
      legs: [[1, 0], [1.4, 0], [1.8, 0], [1.5, 24], [1.9, 38]],      // the ways on to the roof, tried in turn: slower by, and up at first (m/s)
      over: 5, touch: 74, touchBig: 82, aimPx: 165, joinT: 0.35,     // m over his middle Kite makes for; the ring; a finger this near it (px) is on it; s on it joins
      anyT: 4, anyR: 260, restT: 3,                                  // sat this long (s) and Kite within so far (m), or at rest on a roof so long (s) with a finger left down: any finger goes to him
      land: 62, landT: 9, keepT: 1.1,                              // m from the station he goes on to its roof; s of a finger kept down that counts as a touch
      wind: { out: 0.22, t: 1.25, slow: 0.22, up: 0.75, arc: 5, aside: 0.5, yaw: 3, look: 0.4 },    // s: the line out, wound; how slow time goes for Kite meanwhile; the parcel up to him
      hang: { fwd: 1.6, side: 1.0, down: 1.1 }, back: 5.5, backUp: 1.6, backT: 0.9,   // the parcel under him; the camera further back and up for it (m), eased over s
      body: [1.2, 1.7, 1.2], gone: 330,
      pay: { find: 0.15, wrap: 2.3, drop: 6.2, home: 11 },
      down: [0.6, 1.95, 3.2, 2.4, 4.2],                             // s: over the chute, in it, the bars clang down, the ducks start, he sulks
      nick: { h: 0, w: 0.62, leg: 1.5, body: 1.9, neck: 0.75, arm: 1.7, hatH: 0.75, sack: 1.05, k: 1.65, hang: 0.55, jail: 1.05, voice: 165 },
      paul: { h: 0, w: 1.25, leg: 0.75, body: 1.75, neck: 0, arm: 1.05, hatH: 0.5, sack: 1.35, k: 1.7, hang: 0.66, jail: 1.5, voice: 92 },
      station: { x: -481, z: 4196, hw: 11, hd: 14, h: 22, win: { w: 17, y0: 7, y1: 15.5, deep: 6 }, chute: { x: 5, z: -5, r: 3.4, h: 4.2 }, perch: { x: 9, z: 5 },
        lamp: { x: -6, z: 0, r: 2.8, up: 240, wide: 2.6, color: 0x1f7bff, beam: 0.5 } },
      shop: { x: 41, z: 15, d: 9, w: 12, h: 8 }, crowd: { x: 41, z: 1, n: 8, gap: 1.7 }, loot: { x: 42, z: -11, k: 1.25, fly: 1.3, arc: 9 }, starUp: 9.6, starR: 2.3, bow: { x: 47.5, z: -3.5, t: 1.5 }, lootT: 0.8,
      ducks: { n: 16, every: 0.1, life: 7, g: 20, k: 0.9, end: { up: 8, x: [13, 12], z: 15 } }, confetti: 130, partyT: 6.5,
      arrow: { px: 44, bob: 7, edge: 30 },
      show: [[1.25, ["home", "party", "whoop"]], [1.5, ["cheer"]], [2.6, ["fanfare"]], [4.6, ["ducks"]], [6.4, ["sulk", "whoop"]], [7.4, ["cheer"]]],
      cam: { fwd: [-1, -0.17, 0.05], w: 10.5, y: [4, 6.5], fwdEnd: [-1, -0.2, 0.1], end: [[46, 0, -15], [44, 0, 21], [44, 22, 17], [48, 0, -8]] },   // the shots: his station, its half width and how far down and up; the square
    },
    // (v293) what his other two missions share (js/kitemission.js). At home, in m from its middle as the picture has it (to the right, nearer): whoever is waiting,
    // Kite, the big thing of the end, the crowd; the two pictures' half widths. homes: [x, z, its front's way], surveyed with room for all of it and for the camera (scripts/kite_missions_survey.js)
    kiteMore: {
      homes: { elm: [-272, 4052, 1, 0], lawn: [-384, 4052, 1, 0], corner: [-416, 4116, -1, 0], park: [-532, 4052, -1, 0], clock: [-384, 4116, 1, 0], maple: [-312, 4208, -1, 0], river: [-204, 3924, -1, 0], east: [-168, 4048, 1, 0], mill: [-384, 3984, 1, 0], south: [-312, 4248, -1, 0], lane: [-276, 3984, 1, 0], dock: [-384, 4312, 1, 0], top: [-524, 3816, -1, 0], west: [-528, 3944, 1, 0] },   // [x, z, and the way its front looks, across the island: up it, the whole city is drawn]: pavement all round, and before the picture (scripts/kite_missions_survey.js homes)
      homeD: 170, above: 4, endT: 10.5, partyT: 6, hearts: 26, heartT: 1.8, jump: 1.1, hop: [11, 10.5],   // m from the find to home, about; m over it he lands from; s of the end; a jump's height; a hop: m/s up, and how that makes its time
      ownerAt: 2.9, kiteAt: 6.6, bigAt: -5, bigOut: -0.5, crowd: [-1.5, -6.5], near: [0, 9.5], wide: [-11, 9],
      beam: { r: 2.2, up: 150, op: 0.35 },                                 // the light over whoever is waiting
      // the ring never over Kite: he is this thick (m; at most `most` px), from so far over his middle (`hat`: more, with the cat or the duck on his head) to so far under it; px between them; round him to where there is
      // room looked for every `step` rad, the side it is on already kept unless the other is `side` rad nearer; how fast it goes round (1/s)
      clear: { r: 0.6, most: 110, head: 1.2, hat: 1.2, feet: -0.9, pad: 10, step: 0.1, side: 0.5, rate: 8 },
      look: { turn: [0, 0.3, -0.3, 0.6, -0.6], near: [0.1, 0.22, 0.4], end: [0.16, 0.3, 0.45] },   // the ways a picture of a home is tried: turned (rad), and how steeply down
    },
    // (v293) the cat on the roof (js/kitecat.js)
    cat: {
      // [what she sits on: x, roof y, z; Kite beside it: x, z; the box on the next roof: x, y, z; Kite beside that: x, z], surveyed (scripts/kite_missions_survey.js)
      spots: {
        tower: [[-562.3,59.7,4120.7,-557.6,4125.4,-558.3,75.41,4074.7,-558.3,4079.5], [-256.3,51.88,4114.7,-251.6,4119.4,-267.3,59.34,4140.7,-267.3,4145.5], [-163.3,52.75,4343.7,-156.7,4343.7,-165.3,53.84,4376.7,-160.5,4376.7], [-676.3,84.44,4004.7,-669.7,4004.7,-705.3,85.3,3939.7,-700.5,3939.7], [-685.3,80.11,4183.7,-678.7,4183.7,-648.3,60.95,4203.7,-643.5,4203.7]],
        garden: [[-556.3,63.35,4007.7,-556.3,4014.3,-558.3,75.41,4071.7,-558.3,4076.5], [-430.3,61.25,4315.7,-425.6,4320.4,-444.3,53.69,4376.7,-439.5,4376.7], [-646.3,60.95,4205.7,-646.3,4212.3,-645.3,53.29,4244.7,-640.5,4244.7], [-379.3,76.72,3875.7,-372.7,3875.7,-432.3,70.92,3860.7,-427.5,3860.7], [-703.3,85.3,3941.7,-696.7,3941.7,-678.3,84.44,4002.7,-673.5,4002.7]],
        washing: [[-568.3,83.79,3941.7,-561.7,3941.7,-597.3,84.35,4002.7,-592.5,4002.7], [-214.3,53.9,4378.7,-209.6,4383.4,-165.3,53.84,4376.7,-160.5,4376.7], [-670.3,52.31,4114.7,-665.6,4119.4,-678.3,51.8,4146.7,-673.5,4146.7], [-376.3,57.55,3812.7,-371.6,3817.4,-378.3,48.88,3848.7,-373.5,3848.7], [-430.3,53.69,4378.7,-425.6,4383.4,-474.3,52.29,4376.7,-469.5,4376.7]],
      },
      seat: { tower: [0, 6.1, 0], garden: [0, 1.06, 0], washing: [0, 1.3, -0.9], box: [0, 0.3, 0] }, room: { tower: 3, garden: 4, washing: 4.2, box: 2.2 }, wide: { tower: 2.9, garden: 2.4, washing: 2.2, box: 2.4 },   // where she sits on it; how wide it is (m)
      start: 170, hopT: 1.5, hopUp: 9, climbT: 0.9, arms: 2.0, armK: 0.62,        // m off it is, about; her leaps; how high she is held, and how big then
      birds: { n: 10, t: 3, k: 1.15, r: { tower: 2.3, garden: 2.7, washing: 3 }, low: { garden: 1.0, washing: 1.3 } },
      // the card with her face on it at the call's ring: px (its edge), over the ring's edge by so much; tried in turn: over it, right, left, under it, and what counts against a place (px:
      // each one further on; each px off the glass or over Kite; the arrow there; the one it has already, for it); how fast it goes to another (1/s), m from the eye, how it sways; the card and its edge (her head's m), her head's middle, and how flat it all is (a picture: seen from the side it would be a nose beside a face)
      sign: { px: 54, lap: 8, at: [[0, -1], [1, 0], [-1, 0], [0, 1]], next: 12, bad: 3, arrow: 1000, keep: 20, rate: 9, deep: 3, sway: 0.09, swayV: 2.6, face: { edge: 1.16, card: 1.05, mid: 0.5, flat: 0.12 } },
      big: { milk: 4.4, wool: 2.7, nap: 4.3 }, bigRing: { milk: 1.6, wool: 2.7, nap: 1.6 }, roll: 1.1, rollR: 3.6,   // the end's big things (radius, m); the ring's height on them; the wool's way round
      mob: 8, mobK: 0.95, mobCol: [0xe8893a, 0x4a505c, 0xf2f4f7, 0xaab3c2, 0xc98a5e, 0xf6d9a8, 0x8a5a38, 0xffffff],
      ways: [1.35, -1.35, 1.75, -1.75, 0.9, -0.9, 2.2, -2.2], down: [0.16, 0.34, 0.6],          // the picture on the roof: from the side (rad off the way from Kite to her), and how steeply down
      pay: { wake: 2.0, birds: 2.6, hello: 2.3, climb: 1.9, give: 2.4 },
      show: [[0.2, ["big", "whoop"]], [1.0, ["party", "cheer"]], [2.2, ["mew", "flip"]], [3.6, ["purr", "fanfare"]], [5.6, ["cheer", "mew"]], [7.4, ["purr"]], [8.8, ["purr"]]],
    },
    // (v293) the runaway balloon (js/kiteballoon.js)
    balloon: {
      // the middles of the avenues it drifts along: [x, z, x, z]; the crossings it goes round: [x, z]
      ways: { zigzag: [[-292, 4060, -292, 4330], [-508, 4060, -508, 4330]], bob: [[-400, 4060, -400, 4330], [-616, 4060, -616, 4330]], round: [[-292, 4163], [-400, 4163], [-508, 4295]] },
      start: 180, high: 50, low: 30, tire: 24, v: [7, 1.8], zig: [3.5, 0.09], bob: [6, 0.12], round: [3.2, 12, 9],   // m off it starts, about; m over the street at first and at last, over s; m/s then; its wobble: m, and per m of way; the crossing's: across, along, slower by
      rope: 5, k: 1.3, see: 100, seeT: 0.5, least: 1.2, reach: [24, 55], haul: 1.1,              // its string (m); found nearer than this, in sight so long (s); his line's reach (m) at first and once it is tired; s up to it
      duckK: 1.9, duckRide: 0.72, zoom: { at: 0.75, t: 2.6, far: 34, turns: 2.5, r: [4, 14, 5] }, lift: { h: 46, t: [2.6, 3.3], end: 0.35 },
      tow: { at: [1.8, 1.4, 2.4], lag: 0.07, k: 0.36, t: 0.9 },                      // towed: m to his right, up, ahead; how it hangs back with his speed; its size (low and small enough to stay under the strip: at 4.3 up its top was off the glass)
      tiedK: 0.42, bigK: 0.8, ropeHome: 0.5, puff: 0.75, pumpAt: [-0.6, 1.6], top: 11.5, wide: [-10, 8.8],
      many: 90, manyEvery: 0.07, manyUp: 45, bounceT: 8, bounceUp: 12, on: 0.93, pals: [[-10.5, -4.5, 2.2, 0.5], [0.8, -5.5, 3, 0.5]],
      look: [[0, -0.05, 1], [0, -0.05, -1], [0.35, -0.05, 1], [0.35, -0.05, -1], [0, -0.3, 1], [0, -0.3, -1]],
      pay: { catch: 1.7, slip: 3.5, again: 1, duck: 3.2, lift: 5, tie: 1.7, pump: 3.1 },
      show: [[0.2, ["whoop"]], [1.0, ["party", "cheer"]], [2.4, ["fanfare", "duck"]], [5.2, ["cheer", "whoop"]], [7.4, ["duck"]], [8.6, ["cheer"]], [9.6, ["home"]]],
    },
  },

  seaEvents: {
    range: 4200,                     // the lot switches off beyond this
    ski: {
      minSpeed: 18, channelR: 320,   // he has to be moving, and in the channel
      startBehind: 90, side: 26,     // it comes past him from astern, off his beam
      leadSwing: 22, weave: 0.55,    // ... and then noses ahead and drops back
      band: 0.9, accel: 26, turn: 3.2,
      maxTime: 75, cooldown: 25,
    },
    whale: {
      len: 9, beam: 3.2, height: 16, riseTime: 2.6, roll: 1.1,
      dist: [220, 420], minDepth: 8, every: [22, 48],
      retry: 1.5,                    // a spot in the shallows costs a moment, not a whole turn
    },
    cruise: {
      len: 240, beam: 34, decks: 4, lightSize: 9, hornHz: 58, speed: 12,
      callTime: 7,                   // the wind-up: two horns before anything appears
      stayTime: 70, gap: [110, 190], first: 45,
      // In from the open sea, through the breakwater gap, and alongside in the
      // inner harbour west of the container ship -- which is where 240 m of ship
      // actually fits. Berthing her ON the container quay put her bow through
      // the ship already tied up there.
      path: [[1300, -8300], [1300, -7300], [1300, -6900], [1180, -6560], [940, -6470]],
    },
    carrierWake: { radius: 900, every: 16, width: 240, stand: 70, puffs: 22, roll: 9 },
    crane: { radius: 130, time: 3.6, deckZ: -14, deckY: 7.2 },

    // ---- three more, because the harbour is the third place he can lose a
    // whole session in and five things to find is not enough. All three are
    // MACHINES, all three are scenery that moves -- `noSolid`, like the ferry
    // and the road traffic, so none of them can ever become a wall in front of
    // him -- and all three obey the same rules the first five do: never
    // required, never blocking, never takes anything away.

    // THE SEAPLANE. It comes in over the breakwater, puts down on the water in
    // a sheet of spray, taxis, turns, and takes off again. The spray on
    // touchdown is its one hero effect. Announced by its own engine a long way
    // out, so it is never a thing that simply appears.
    plane: {
      first: 30, gap: [70, 130],
      // Big enough to READ. At fourteen metres it was a speck against the
      // breakwater; everything else out here is a set-piece you can see from
      // the far side of the harbour, and it has to be one too.
      len: 20, span: 26, floatDrop: 2.8,
      cruiseY: 120, approachY: 34,    // where it circles, and where the descent starts
      speed: 62, taxiSpeed: 9, climb: 16,
      runIn: 1400, runOut: 1600,      // how far out it starts and how far it goes before vanishing
      x: 1300,                        // it uses the buoyed channel, like everything else here
      touchZ: -7200, taxiTime: 7, turnTime: 4,
      sprayEvery: 0.05, sprayPuffs: 5,
      engineHz: [90, 210],
    },

    // THE SUBMARINE. A boil of water, then the hull comes up out of it with the
    // sea sheeting off, a klaxon, a run on the surface, and it goes down again.
    // The rise is the hero effect and the boil is the wind-up: nothing this big
    // arrives in this game without announcing itself first.
    sub: {
      first: 95, gap: [120, 210],
      len: 78, beam: 11, sailH: 9, sailL: 16,
      x: 900, z: [-8100, -7500],      // out past the breakwater, in deep water
      boilTime: 3.2, riseTime: 4.5, runTime: 26, diveTime: 4.0,
      deep: 26,                       // how far under it sits when it is down
      speed: 9, boilPuffs: 5, sheetPuffs: 7,
      klaxonHz: 300, klaxonDur: 0.9,
    },

    // THE FIREBOAT. Moored off the terminal, and every so often it puts on a
    // display: three monitors that elevate and throw tall arcs of water. It is
    // the water cannon's language, which he already knows from the speedboat,
    // done by something else and much bigger.
    fire: {
      first: 55, gap: [80, 150],
      x: 1690, z: -6640,              // clear of the marina fingers and the fairway
      len: 22, beam: 7,
      monitors: 3, reach: 90, arcH: 40,
      // The jets are the fireboat's OWN instanced droplets, not the shared
      // wakePuff pool. Three arcs at nine puffs every 0.07 s is three hundred
      // and eighty a second into a pool of sixty-four -- it would have starved
      // every splash in the harbour and strobed its own arcs. One instanced
      // mesh is one draw call and owes nothing to anybody.
      drops: 26, dropSize: 1.7, scroll: 0.55,
      windUp: 2.4, showTime: 16,      // the horn and the monitors coming up, then the display
      hornHz: 150, hornDur: 1.2,
    },
  },

  // ---- The harbour (js/harbor.js, and the ground it stands on in js/terrain.js).
  //
  // WHERE IT IS. The brief said "California, at the existing harbour
  // depression", and those are two different places: the depression that was
  // already in the terrain is at the NEW YORK end, under the suspension
  // bridges. Everything the harbour is supposed to connect to is Californian --
  // the burning rig at (-550, -6900), the carrier at (-900, -8100), the buoy
  // channel that runs past both -- so it is built at the California end and the
  // New York depression is left exactly as it was.
  //
  // It sits EAST of the airport because the airport's flatten mask reaches
  // x = +-550 and would quietly pull any dredging back up to runway height.
  //
  // The shape is a real one: a bay behind a barrier spit, with the coast road
  // running along the spit and lifting on a drawbridge over the entrance. The
  // terrain does four things in order -- dredge the basin and the outer
  // harbour, raise the spit across the whole coast, then cut the mouth back
  // through the spit -- so the mouth is the only way in and out by water, and
  // the road is the only way across by land.
  harbor: {
    // the coast road's way round the runway (harbor.js hbBuildRoad): it crosses
    // the runway's line `pastEnd` beyond the north threshold, and runs down the
    // strip at `stripX` between the runway (x 30) and the city (x 180)
    road: { pastEnd: 200, out: 420, fwd: 80, lead: 80, stripX: 120 },
    cx: 1300,                        // the mouth's centreline: channel, drawbridge and buoys all share it
    depth: 15,                       // dredged this far below the waterline
    basin:   { x: [700, 1900], z: [-6660, -6070], feather: 70 },
    outer:   { x: [760, 1840], z: [-7120, -6830], feather: 70 },
    spit:    { x: [420, 2260], z: [-6820, -6670], feather: 46, y: 5.5 },
    mouth:   { x: [1180, 1420], z: [-6880, -6600], feather: 26 },
    channel: { x: [1110, 1490], z: [-7460, -6840], feather: 80 },

    // ---- the built harbour
    quayY: 4.2,                      // deck height of every quay, dock and mole
    breakwater: {
      z: -7120, armY: 6.5, armH: 13, armW: 46,
      gap: [1130, 1470],             // the way through, wider than the mouth so the run in is forgiving
      x: [700, 1900],
      blocks: 9,                     // armour blocks along the seaward face, per arm
    },
    // The beam is NORMALLY blended, not additive, and that is the whole reason it
    // reads at noon. Additive can only add light, and against this game's bright
    // sky there is nowhere left to go -- the same lesson the jet's afterburner
    // taught. The lamp itself stays additive, because a lamp really is light.
    lighthouse: { x: 1090, z: -7120, h: 44, r: 6.0, beamLen: 340, beamW: 30, rpm: 4.5, lampR: 3.6,
                  beamColor: 0xfff0b0, beamOpacity: 0.20 },
    marina: {
      x: 1560, z: -6300,             // the east side of the basin
      fingers: 4, fingerLen: 92, fingerW: 6, spacing: 44,
      // Bigger and coloured than the first pass, because from the air the white
      // ones were invisible against a white pier. Machines, generic, no names.
      boats: 12, boatLen: [11, 17], boatBeam: 4.4,
      bigBerth: [1720, -6520],       // where the yacht lies (stage 2)
      spawn: [1500, -6200],          // the speedboat, nose out
    },
    terminal: {
      // The quay has to REACH THE SHORE. At 130 m deep it stopped 70 m short of
      // the beach and read from the air as a grey raft moored in the middle of
      // the harbour with cranes on it, which is the sort of thing that makes a
      // world look unfinished rather than stylised.
      x: 980, z: -6120,              // the head of the basin
      quayW: 460, quayD: 210,
      cranes: 2, craneSpan: 150, craneH: 62, craneLegW: 4, craneRail: 190,
      stacks: 7, containerL: 12, containerW: 5, containerH: 5,
      ship: { x: 980, z: -6262, len: 260, beam: 38, y: 15 },
      craneCycle: 11,                // seconds for one container up-across-down-back
    },
    fuel: { x: 800, z: -6560, w: 34, d: 14 },
    ferry: {
      // a loop between the terminal side and the marina side, for ever
      route: [[860, -6480], [1660, -6420], [1660, -6180], [860, -6220]],
      len: 42, beam: 13, speed: 9, deckY: 5.5, hornEvery: 46,
    },
    tug: { x: 760, z: -6200, len: 26, beam: 10, bob: 0.5 },   // tucked out of the fairway the yacht uses
    ramp: {                          // the floating ski jump, out in the outer harbour
      x: 1620, z: -6960, w: 26, len: 46, rise: 9, deg: 22,
      ringR: 11,                     // the amber ring, in the language every other jump uses
      hitR: 20, minSpeed: 16,
      kick: 9.5, kickPerSpeed: 0.30, spin: 1.9,
      airborneAt: 0.9, maxAir: 6,
      flipAt: 0.9, flipTime: 1.0,
    },
    // The buoy channel: out through the mouth, past the rig, on toward the
    // carrier. Every leg is a pair of buoys, one each side.
    buoys: {
      path: [[1300, -7060], [1300, -7420], [900, -7700], [200, -7800], [-500, -7960], [-880, -8080]],
      spacing: 200, half: 90, r: 2.2, h: 6.5,
    },
    gulls: { count: 14, r: 260, y: [16, 54], speed: [7, 13] },   // scenery: not solid, not shatterable, never a target
    // Cars on the coast road, so the drawbridge has something to keep waiting.
    // They QUEUE rather than vanish: the queue is half of what makes the lift
    // worth watching.
    roadTraffic: { count: 8, x: [300, 2200], speed: [16, 24], queue: 12, hurry: 110 },   // queue: m from one car to the next at the bridge's line; hurry: m/s at most, off the spans before they move
    visibleRange: 3400,              // the whole thing hides beyond this
    audio: { slapGain: 0.05, craneGain: 0.035, gullEvery: [7, 15] },
  },

  firefight: {                      // the burning rig off the coast, and the water bucket
    rig: { x: -550, z: -6900 },     // just off the coast: about 35 s in the helicopter, on open
                                    // water clear of the approach corridor, the pad, the recovery
                                    // fleet and the carrier
    deckY: 26, legH: 30,            // the platform stands this high on its legs
    flames: 9, flameH: 22, flicker: 7,
    smokePuffs: 26, smokeH: 300, smokeRise: 26, smokeSize: 20,   // the column, seen from a long way off
    scoopAlt: 40,                   // this low over open water and the bucket can go down
    scoopTime: 1.4,
    dropR: 150,                     // this near the rig and the same button becomes DROP
    drops: 3,                       // three of them put it out
    sheet: 24, sheetLife: 1.5, sheetFall: 26,
    steam: 20, steamLife: 2.2, steamRise: 14,
    relight: 22, relightGlow: 3.5,  // it comes back on its own, announced by a glow
    bucketDrop: 14,                 // how far the bucket hangs below him
  },

  carrier: {                        // the carrier off the California coast
    at: { x: -900, z: -8100 },      // open sea, clear of the approach, the pad and the fleet
    deckY: 20, deckL: 300, deckW: 78, hullW: 62,
    angleDeg: 9,                    // the landing strip runs a little off the ship's axis
    // The trap is generous on purpose: he is four, and a miss is only a loop-around.
    trapAlt: 30, trapHeadingDeg: 45, arrestTime: 1.1,
    catX: -19, cat2X: 15, catZ: 60, // the two catapults, forward on the deck
    countFrom: 3,                   // the wind-up before the shove
    shoveSpeed: 100, shoveTime: 1.6,
    steam: 26, steamLife: 1.6,
    crew: 12, crewWave: 3.2,
    jets: 4,                        // parked on the deck, plus a helicopter aft
    aiEvery: 16, aiCount: 3, aiSpeed: 95,   // the other jets go off cat 2 on their own
    alarmMuteRadius: 320,
  },

  marsBase: {                       // Mars is a place, not a patch of red ground
    domes: 3, domeR: 15,
    masts: 3, mastH: 26,
    parked: 3,                      // a row of Starships already standing there
    astros: 5,                      // tiny, and nothing can ever happen to them
    dunes: 10, duneR: [22, 46],
    spread: 130,                    // how far the base sprawls from the pad
    padR: 26, padLights: 14,        // the lit pad: it is drawn around wherever he came down
    armDist: 70, triggerR: 22,      // drive out this far, then back inside this, and it takes him home
    padCount: 3,                    // the countdown on the pad before he goes
    // things to DO out there, all of them Mars-only
    jumps: {
      count: 4, dist: [175, 260],     // sculpted ramps out on the dunes, well clear of `spread`
      w: 13, len: 20, rise: 5,
      ringR: 7.5,                     // marked in the pad's own language, angled up
      minSpeed: 5, hitR: 6, groundish: 2.5,   // rolling fast on Mars it is half-airborne on its own bumps
      lipSlope: 0.62,                 // the lip's slope IS the throw now: he drives up it (~4 s of Mars air)
      spin: 2.2,                      // how fast it tumbles in the air
      airborneAt: 1.2, maxAir: 14,    // properly off the ground / a hard stop, so it can never spin for ever
      dust: 16, dustLife: 2.0,
      flipTime: 1.1,                  // a bad landing rolls it, and it rights itself
      flipAt: 1.1,                    // ... if it came down more than this far off level
    },
    boulders: {
      count: 12, cairns: 3, cairnRocks: 3,
      dist: [55, 120], r: [1.6, 3.2],   // in among the domes, but clear of the lit pad
      shoveR: 3.4, shove: 7, shovePerSpeed: 1.0,
      drag: 0.5, bounce: 0.75,        // Hot Wheels, not physics: cheap and satisfying
      resetDist: 260,                 // drive away and come back and it is all set up again
    },
    drone: {
      parkAngle: 3.28, parkDist: 80,  // it sits beside the garage (which is at spread*0.5, 3.4)
      callR: 22,                      // drive this close and the button comes up
      cruise: 22, approach: 0.6, accel: 2.0, hoverDamp: 3.0,
      turnRate: 70, turnAccel: 4.0,
      hoverH: 14, minH: 2.2, maxH: 220,
      vGain: 0.7, vRate: 9, vAccel: 2.5,
      landR: 9,                       // this near the rover and it settles beside it
      graceTime: 1.6,                 // ... but not in the first moments, with the rover still underneath
      rotor: 26,                      // how fast the blades spin
      modelScale: 0.55,               // scale audit: it read bigger than the rover it scouts for
      stallTime: 2.0, stallSpeed: 2,  // never stuck, same guarantee as the helicopter
      // Point-to-go, exactly like the big helicopter: the step scales the cruise
      // cap and leaves the approach taper alone.
      speedSteps: [0.6, 0.8, 1.0, 1.5, 2.0],
    },
    // v209: an old little rover, asleep out past the dunes -- found, never shown. Only a
    // slow amber blink on its antenna gives it away over the horizon (Mars's radius is only
    // 680 m: from the pad it is under the curve). Drive or fly the drone up and it wakes.
    pal: {
      homeDist: 220, homeAngle: 1.385,  // between the first two jumps, 150 m clear of both
      wakeR: 30,                      // the rover, or the drone low enough, this close wakes it
      droneWakeH: 60,
      leash: 80,                      // it follows him, but never further than this from its spot
      leaveR: 160,                    // he is this far from its spot (rover and drone both): it goes home
      gapAhead: 13, gapSide: 3,       // where it likes to trundle: ahead of him and a little to one side,
                                      // where every view can see it -- inside 22 degrees of his nose, and
                                      // the portrait seat sees 27 (beside-and-behind, no view did: the
                                      // chase camera sits 15 m back, the seat looks forward)
      closeEnough: 6,                 // this near him and it waits rather than chasing (inside its spot beside him)
      arriveR: 1.5, settled: 0.3,     // ... this near a goal it has got there, and this slow it has stopped
      taper: 0.8,                     // it slows by this per metre still to go, so it never overshoots
      cruise: 11, accel: 2.4, turnRate: 140,   // a little slower than his rover's 14
      r: 1.5, ballLift: 1.1,          // its ball in the one registry (a toy: the rover shoves it), this far up
      leaveAfter: 1,                  // he has been gone this long before it heads home
      stallTime: 4,                   // no nearer home for this long (wedged on a dome's face): it naps where it is
      wakeTime: 1.8, napTime: 1.6,    // waking up, and nodding off again
      danceAfter: 1.2, danceTime: 1.8, danceRest: 5,   // stop beside it and it does a happy spin
      danceR: 18, stillRover: 0.5, stillDrone: 1,   // how still "stopped beside it" is
      blinkEvery: 2.2,                // the asleep blink: slow, so it reads as sleeping
      glowSize: 9,                    // the blink's glow, metres across, up close ...
      glowPerM: 0.16,                 // ... and per metre from the camera beyond that: the same size on
                                      // screen from 56 m out, or at 140 m it was a 5-pixel speck
      dust: 6, dustLife: 0.8,         // the dust it shakes off: a little, and gone before the panels open
    },
    // v210: a star shower. A while after the cargo ship is down, seven golden stars drift down out of
    // Mars's sky round wherever he is -- the first right in front of him, each next one further out and
    // all the way round, the last few under the curve where only their beams of light show. He catches
    // one by driving into it (or flying the drone over it): it plays the next note up and joins a ring
    // of stars over him. The seventh starts the show: up they go, seven fireworks, and a big star stays
    // in the sky. Then, a while later, another shower. No button, nothing to lose, nothing missed.
    stars: {
      count: 7,
      first: 34,                      // seconds out driving before the first shower (the cargo ship is down by ~26)
      again: 30,                      // ... and after a show, the next one
      firstDist: 38, stepDist: 24, jitter: 10,   // the first this far in front of him, each next one further out
      turn: 2.4,                      // radians round from the one before: all the way round him
      padClear: 50,                   // never on or near the lit pad (driving onto it takes him home)
      padDim: 0.1,                    // while a shower is on, the pad's glow at this share: every star outshines the pad
      padDimFor: 20,                  // ... but only this long after the shower or his last catch: a hunt he has left gets its pad back
      clearR: 4,                      // and off anything solid
      fallH: 320, fallSlant: 150, fallTime: 4.5, stagger: 0.45,   // where they come from, and how gently
      hover: 2.6, bob: 0.3, spin: 1.6,
      size: 1.6,                      // a star's radius: 3.2 m across, against his 4.9 m rover
      pillarH: 70, pillarR: 1.6, pillarOpacity: 0.5, pillarGrow: 0.6,   // its beam: over the horizon from 300 m
      pillarFoot: 7,                  // ... faint at its foot, so the star there stands out of it, not lost in it
      glowSize: 9,
      catchR: 6, roverCatchH: 8,      // aim at it: within this, along the ground (a jump over it is not a catch)
      droneCatchR: 8, droneCatchH: 24,   // the drone flying over it counts (it hovers at 14)
      flyTime: 0.6,                   // caught, it flies to the ring over him
      crownR: 2.6, crownH: 5.4, crownSpin: 1.8, crownScale: 0.5,
      crownTilt: 0.75,                // radians up off flat, facing back at the chase camera: flat, it read as a row on the skyline
      seatAhead: 16, seatUp: 7.2, seatRise: 0,   // from the seat the ring over him is out of sight: there it stands up in the windscreen,
                                      // its lowest star still over his eye line, never across the star he is steering at
      windup: 1.6, windupRise: 5,     // the seventh: the ring spins up and lifts ...
      launchTime: 1.2, launchStagger: 0.14,   // ... and they go up, one after another
      burstAhead: 110, burstUp: 24, fan: 9,   // where the show opens: in front of him and up, inside both views and both ways up
      burst: 17, burstSparks: 30, sparkG: 4, drag: 0.9,
      sparks: 280, sparkSize: 2.6, sparkLife: 1.4, trailEvery: 0.05,
      bigSize: 9, bigPop: 0.8, rain: 3,       // the big star that stays, and the gold that falls from it
    },
    boost: 6,                      // ... and it keeps his throttle in this long after lift-off,
                                    // or Mars simply pulls him straight back down onto the pad
    cargoDelay: 12,                 // once he is out driving, the cargo ship is announced
    cargoCount: 5,
    cargoFrom: 700, cargoSpeed: 80, cargoOffset: 130,
    cargoLegs: 1.2, dust: 28, dustLife: 2.8, dustRise: 7,
  },

  // (v285) THE DOUBLE CATCH (js/doublecatch.js): the Starship's long mission
  doubleCatch: {
    first: 0.8, lights: 40,                   // s on the pad before the voice tells him (at once if he is already launching: v292); how long the tower's lights run
    starts: [5.6, -6, 4.8, -5.2],              // m to the side the booster comes down, one after another
    drift: { amp: 0.9, rate: 0.9 }, tol: 2.2, hold: 0.45, hoverSay: 7,   // its drifting (m, rad/s); lined up within m, for s; s off the arms before the voice says it waits
    big: 2, foot: 9.9, nose: 8,                      // how much bigger the booster is drawn from its fall on (beside the tower a real one is nearly half its height); m (before its size) from its top to its engines; to the ship's nose
    touch: 62, touchBig: 84, btnRing: 12, track: 170, assist: 5,   // px; s the help takes over a drag
    pay: { go: 2.2, tip: 1, light: 1.7, split: 2.6, turn: 1, burn: 2.6, fins: 1.9, slow: 2.7, open: 1.3, arms: 2.6, horn: 2.7, crew: 7 },
    climb: { a: 16, v: 62, top: 1000, k: 0.22, least: 3, tip: 34 },   // m/s2, m/s; it slows toward `top` m; degrees tipped over
    turnBy: 0.9, after: { y: 1700, v: 165 },  // how much of a half turn; where he flies on from (m up, m/s: an ordinary climb's there -- slower, the camera sits level and draws the whole city)
    fall: { y0: 640, y1: 430, v: 58, slow: 20 },   // m up: where it is seen falling from, where it waits for his tap; m/s falling, slowed
    arm: { reach: 14.5, idle: -0.08, open: 0.27, shut: -0.01, rate: 0.9, max: 0.62, help: 0.16, rest: 3.5, dip: 1.5, dipFade: 2.6, dipRate: 11, shudder: 0.012 },   // m from the hinge to the booster; rad each way (under 0: closed in on it); the booster's top over them when it hangs
    come: { from: 62, hover: 4, k: 0.9, down: 2.7, shutAt: 0.7 },   // m over the arms it comes into the picture, and hovers; s down through them; when they close
    lit: 0x5c636b, litDark: 0x30343a, beam: 4.4, fire: { w: 1.9, len: 24, halo: 3.4, glow: 0xffb43a, lift: 0.12 }, puff: { n: 20, life: 1.2, dust: 19 }, shake: { amp: 0.7, fade: 1.3 },
    lamp: { power: 1.7, range: 170, off: [7, -10, 14] },   // the flame's light on the tower, the pad and the booster's near side: strength, m, where from its engines
    beacon: { n: 6, size: 9, lamp: 2.4, rate: 26, from: 6, span: 58, side: 5, front: 5 },   // the lights that run up the tower as the horns sound
    truck: { len: 13, from: 62, come: 2.4, letDown: 2.6, a: 2.2, v: 13, deck: 3, size: 1.35, person: 2.4, folk: [[-15, 8, -1.9], [-20, 4, -1.6]] },   // the crew's carrier: m, s, m/s2, m/s; its bed's height; the crew [x, z, facing]
    two: {   // the ship's half (doublecatch2.js)
      hang: 5.15, hp: 4.4, mid: 3.6, rest: 2,   // of its model, m: from where the arms take it to its engines; that place, and its middle, from its origin; how far over the arms it rests
      high: 14000, edge: [1130, 860], assist: 3,   // m up: in space; from the black into the blue as the glow ends; s the help takes over a drag
      lit: 0x5a626c, flame: 5.5, satR: 50, satS: 1.25, sats: [[-11, 6, 1], [-1, 8.5, 2], [11, 3.5, 0]], board: [8.5, 9.5, 0],   // [along, up, across] m
      globe: { r: 900, gap: 62, spin: 0.02, small: 14, way: 20, ship: 0.42, lean: 1.02, rate: 0.42 },   // the Earth under him, and whole; the ship's way round it (m, rad, share of the way a second): leaning so far that he goes over the top of it, never behind it
      dive: -58, flat: 6, rock: 13,             // degrees: nose down as it comes, flat on its belly, how much it rocks
      point: { from: [30, 70], to: [21, 66], over: [9, 70], t: 1.5 }, flip: { y0: 380, y1: 230, v: 30, slow: 10, t: 1.7, over: 9 }, down: 1.8,
      mist: { color: 0xc6ced8, fog: [40, 460] },
      pay: { off: 1.6, door: 1.5, sats: 1.9, photo: 2.6, earth: 2.4, brake: 2.4, belly: 1.4, glow: 2.8, point: 1.7, flip: 2.4, stack: 9 },
    },
    cam: { t: 1.1, pad: 14 },                // s easing to a shot; px kept round what it holds
    shots: {
      orbit: { at: "v", fwd: [0.12, -0.16, 1], box: [-15, 14, -7, 13, -3, 3] }, bay: { at: "v", fwd: [0.08, -0.3, 1], box: [-9, 9, -4, 9, -3, 3] }, selfie: { at: "v", fwd: [-1, -0.42, 0.55], box: [-12, 12, -6, 7, -6, 6] },
      globe: { at: "globe", fwd: [0, -0.12, 1], box: [-23, 23, -21, 20, -6, 6] }, dive: { at: "v", fwd: [0.1, 0.12, 1], box: [-13, 13, -11, 9, -4, 4] }, entry: { at: "v", fwd: [0.1, 0.36, 1], box: [-13, 13, -10, 9, -4, 4] },
      home: { at: "tower", fwd: [-0.3, 0.46, -1], box: [-9, 41, 26, 82, -3, 3], tall: [-9, 38, 32, 82, -3, 3], tallFwd: [-0.36, 0.6, -1] }, tummy: { at: "v", fwd: [0.2, -0.5, 1], box: [-13, 13, -14, 13, -3, 3] },
      tower2: { at: "tower", fwd: [-0.36, 0.62, -1], box: [-8, 8, 28, 58, -3, 3], tall: [-7.6, 7.6, 28, 58, -3, 3] }, stack: { at: "tower", fwd: [1, -0.1, -0.42], box: [-20, 14, 0, 57, -5, 8] },
      ship: { at: "ship", fwd: [0.12, -0.1, 1], box: [-12, 12, -18, 13, -3, 3] }, joint: { at: "ship", fwd: [0.1, -0.06, 1], box: [-9, 9, -13, 10, -2, 2] },
      part: { at: "ship", fwd: [0.12, -0.1, 1], box: [-22, 10, -32, 10, -3, 3] }, boost: { at: "boost", fwd: [0.1, -0.18, 1], box: [-10, 10, -10, 10, -2, 2] },
      fall: { at: "boost", fwd: [0.2, -0.5, 1], box: [-13, 13, -27, 15, -3, 3] },
      // (the low camera of the catch: near the pad, looking up between the arms; the ship's own catch uses it too)
      tower: { at: "tower", fwd: [-0.36, 0.62, -1], box: [-8, 8, 23.5, 54, -3, 3], tall: [-7.6, 7.6, 23.5, 54, -3, 3] }, crew: { at: "tower", fwd: [1, -0.16, -0.42], box: [-20, 14, 0, 44, -5, 8] },
    },
  },
  towerCatch: {                     // the Starship booster, caught by the tower arms
    catchR: 14,                     // how far off centre the arms will still take it
    armIdle: 0.55, armWide: 0.98, armClosed: 0.08, armRate: 1.8,
    inboundAlt: 300,                // the show starts when the booster is this far above the arms
    countFrom: 5,                   // big numerals from here down to 1
    glowR: 15, glowH: 26,           // the catch-zone glow the booster drops into
    swayAmp: 0.055, swayRate: 2.2, swayDamp: 0.5,
    sweepRate: 2.6, sweepTime: 6,   // the tower lights sweep after a catch
    hornDelay: 0.9,
  },

  glideSlope: 0.085,
  glideBand: 9,
  minFlyingSpeed: 18,
  skipOutDistance: 1450,
  aimMarkerDistance: 320,

  routeLength: 12000,
  continentCompression: 1.0,

  spaceAltitude: 900,
  spaceBlendBand: 260,
  otherVehicleCeiling: 520,

  // The fixed-wing steps. Tuned with him, so they stay as they are; every other
  // vehicle now has a list of its own beside its own numbers (js/speed.js says
  // why, and what the multipliers are multiplying).
  speedSteps: [0.45, 0.7, 1.0, 1.3],
  missileCount: 4,
  missileCooldown: 0.45,
  missileSpeed: 95,
  missileLife: 4.0,
  trafficCount: 6,
  trafficRespawnDelay: 4.0,
  trainSpeed: 22,

  // rewards & feel (see README "Rewards")
  ringNotes: [392, 440, 494, 523, 587, 659, 698, 784, 880, 988, 1047, 1175],
  flareAgl: 10,
  flareSink: 3.0,
  shatterRestoreDelay: 6.0,
  craterFade: 20,
  gateRearm: 30,
  gateGreenTime: 5,
  wingmanDist: 70,
  wingmanHold: 3.0,
  wingmanCooldown: 20,
  crashWarnTime: 2.2,
  gearWarnAgl: 25,
  climbOutAgl: 15,
  flareStartAgl: 30,         // over the runway, descend from here into the flare band           // must reach this AGL after liftoff before a landing can count
  keyStickRamp: 4.0,

  debrisCount: 26,
  reassembleDelay: 2.0,

  eject: {
    frameTime: 0.4, open: 0.9, launch: 1.1, unfold: 0.6, descent: 7, celebrate: 1, returnTime: 1.2,
    lift: 18, clearanceMargin: 10, seatScale: 2, transitHeight: 60, fallTime: 3.8, fallGravity: 15, emptySpeed: 32, emptyLift: 12,
    hatchAngle: 1.8, canopyPop: 5, rotorSlide: 6, rotorLift: 1.5, rotorFold: 0.92,
    emptyRoll: 0.16, emptyPitch: 0.7, emptyPitchRate: 0.1, clearFraction: 0.45,
    seatSide: 4, landingDrift: 10, celebrationHop: 0.35, sway: 0.045,
    cameraRate: 3, cameraMin: 32, cameraMax: 95, cameraEmptyWeight: 0.4, cameraFrameMargin: 0.82, cameraImpactHold: 1.3, fastRate: 3.5,
    families: {
      prop: { opening: 1, hatch: 'canopy', seat: 'spring', front: 0.6, roof: 1.2, color: 0xffd23e },
      fighter: { opening: 0.7, hatch: 'pop', seat: 'rocket', front: 4, roof: 0.9, color: 0xe0483e },
      airliner: { opening: 1.2, hatch: 'door', seat: 'rescue', front: 4, roof: 1.05, color: 0xffd23e },
      helicopter: { opening: 1.4, hatch: 'door', seat: 'spring', front: 0.4, roof: 1.7, color: 0x20a39e },
      rocket: { opening: 1.1, hatch: 'capsule', seat: 'capsule', front: 0, roof: 0, color: 0xf2f4f7 },
      starship: { opening: 1.3, hatch: 'capsule', seat: 'capsule', front: 0, roof: 0, color: 0xb8bec8 },
      rover: { opening: 1, hatch: 'panel', seat: 'spring', front: 0, roof: 1.6, color: 0xffd23e },
      drone: { opening: 1.4, hatch: 'panel', seat: 'capsule', front: 0, roof: 1.6, color: 0xd4a72c },
      // The car ejects like a fighter, which is the whole joke. `roof` is big
      // because it is measured from the MODEL's origin and the car's model sits
      // a whole gearHeight below its reference point: the roof is 3.18 m above
      // the road and the model origin is 2.6 m below it, so the seat clears the
      // glass at 5.9. Without an entry here ejectStart simply returned false and
      // the button did nothing at all.
      car: { opening: 1, hatch: 'panel', seat: 'rocket', front: 0.4, roof: 5.9, color: 0xe0483e },
      // v146: the Cybertruck ejects as the car does, through its own taller roof:
      // 2.6 m of origin under the road, the body's measured 3.66 m, and the same clearance.
      cybertruck: { opening: 1, hatch: 'panel', seat: 'rocket', front: 0.4, roof: 6.4, color: 0xe0483e },
      // v159: the Corvette, the same way out of its own low roof (2.6 m + its measured 2.40 + clearance)
      corvette: { opening: 1, hatch: 'panel', seat: 'rocket', front: 0.4, roof: 5.2, color: 0xffd23e },
      // And the boat, for the same reason the car needed an entry: without one
      // `ejectStart` returns false and the button sits there doing nothing.
      // `roof` is measured from the MODEL's origin, which for a boat sits a
      // gearHeight below the waterline, so the open cockpit at 1.0 m above the
      // sea is 3.6 m above the origin. It comes down under a canopy on its own
      // life raft, which the seat has always carried.
      speedboat: { opening: 1, hatch: 'panel', seat: 'spring', front: 0.5, roof: 3.6, color: 0xe0483e }
    }
  },

  // ---- v147: THE VALLEY (terrain.js shapes it, valley.js furnishes it). A winding
  // snow valley cut west through the mountain range, ending in a snow bowl between
  // jagged peaks with a concrete bunker in it. It is part of HIS world: he can fly
  // it, and the bunker is solid and never breaks. Everything here sits west of
  // x = -1650, kilometres clear of the motorway, its tunnel, the railway and both
  // cities (valley.js's vlClearOfEverything says how far, and the harness asserts it).
  // Sized off the film's stills: a floor ten-odd wingspans wide, walls twenty-plus
  // high, and the jets a wingspan or two off the snow.
  valley: {
    x0: -2600,                   // the mouth: the valley opens to the east here
    xb: -10900,                  // the bowl's centre (west end)
    zc: -1500,                   // the range's spine (terrain.js mountainGauss)
    // the centreline winds: z = zc + sum of a * sin(2 pi (x0 - x) / L + p)
    wind: [[300, 3300, 0.0], [110, 1300, 1.9]],
    floorHalf: 85,               // half-width of the snow floor, metres
    floorVary: 30,               // ... give or take, along the valley
    wallRun: 210,                // horizontal run of a wall, floor to crest (~55 degrees at its steepest)
    wallWobble: 45,              // the walls snake a little either side of the floor
    floorY: [26, 70],            // floor height at the mouth and at the bowl
    ridge: 290,                  // crest height over the floor
    jag: 120,                    // and jagged peaks on top of that
    halfZ: 1150,                 // how far north and south of the spine the massif reaches
    rampX: 900,                  // metres over which it rises out of the range, at both ends
    westPad: 1400,               // how far the massif runs on past the bowl before it ramps down
    bowlR: 230,                  // the bowl's flat snow floor
    bowlRim: 470,                // ... rising to the needles at this radius
    needles: 11, needleH: 170, needleR: 70,   // the rock spires around the rim
    // colours, all from the palette: snow, rock, the pines (grassMid, darkened)
    rockSlope: 1.9,              // rise over run past which the snow cannot hold: rock
    pineBelow: 190,              // pines only this far above the floor
    pineCell: 26, pineChance: 0.55, pineMax: 6000, pineSegs: 10,
    pineShade: 0.42,             // grassMid times this: the film's dark blue-green
    // the bunker: a squat concrete block in the bowl, its vent hatch tilted up on top.
    // `vent` is the hatch's centre over the block, in the block's own frame.
    bunker: { w: 16, d: 12, h: 4.2, ventW: 3.2, ventL: 5.0, ventH: 2.2, ventTilt: 0.42 },
  },

  // ---- v147: DAD MODE (dadmode.js). The parent's, behind a code; the kid rules do
  // not apply inside it and nothing of it may appear outside it. One mission, "Canyon
  // Strike". None of these numbers is read anywhere else, and the kid's fighter row
  // below is never touched: the dad jet flies on its own profile, built from `jet`.
  dad: {
    code: "1986",
    wrongMax: 3, lockout: 60,    // three wrong tries lock the pad for this many seconds
    keyCalm: 1.5,                // (v215) the star answers only after the picker has been up, untouched there, this long: a double tap or a mash on the menu button never opens the pad
    jet: {
      cruise: 150, min: 95, max: 235, accel: 0.55, gravity: 0.75,   // m/s; how hard it drives to cruise, how much a climb or dive trades
      bankLimitDeg: 82, rollRate: 5.5,                               // attitude in roll: release levels the wings
      pitchRateDeg: 38, pitchExpo: 2.6,                              // rate in pitch: release HOLDS the nose (fine aim near the middle)
      turnMul: 2.1,                                                  // turn rate = turnMul * g tan(bank) / v
      gMax: 9.5, gGrey: 6.5, gBlack: 10.5,                           // the pull is limited to gMax; grey-out from gGrey
      ceiling: 820, size: 1.25,
      touchAgl: 1.2,               // dad's crash height: the jet's belly ON the ground (his game's is terrainClearance, 8 m, never used here)
    },
    clock: 150,                  // seconds to the target
    health: 100,
    // the hidden ceiling (v149: 200 ft, was 100): under it the radar never locks and the guns never hit
    radar: { agl: 60.96, arm: 0.7, lock: 2.2, cool: 3.5, alertMul: 0.5 },   // 200 ft; seconds above it to a lock, then to a launch
    sam: { speed: 290, turnDeg: 34, life: 11, fuse: 14, damage: 55, launchGap: 0.6 },
    flares: { count: 8, decoyRange: 1400, life: 3.2, cooldown: 0.5 },
    // v148: being shot at is unmissable. `scale` sizes the mounts so they read on a ridge;
    // a gun opens up inside `fireRange` (it can only hit inside `range`), and with no line
    // of sight it fires blind, its stream into the sky across his nose (`ahead`: the share
    // of a sighted stream led across the nose, not at him). Flak within `nearMiss` shakes;
    // a blind gun bursts its flak over him. Under the radar's ceiling, 200 ft (`radar.agl`), he is
    // HIDDEN: tracers and flak still fly round and above him, and nothing hits.
    guns: { count: 9, range: 950, fireRange: 1500, burst: 1.6, gap: 2.2, rof: 14, tracer: 620, spread: 0.035, hitChance: 0.035, damage: 6,
            flakEvery: 0.45, flakSpread: 26, flakHit: 10, nearMiss: 45, exposedAgl: 70, scale: 3.2, ahead: 0.7,
            wallAt: 0.55 },   // dug into the wall face this far up its run, in sight of the floor
    siteScale: 2.2,
    // his missiles: six, kept for the SAM sites and the radar (a gun only when nothing else is in the cone)
    missiles: { count: 6, speed: 260, turnDeg: 60, life: 6, lockCone: 0.42, range: 2200, cooldown: 0.8 },
    // v151: the F-35's cannon. Held, unlimited, short range. Rounds on a target add up: a gun
    // goes after `kill.gun` seconds of fire on it, a SAM site after `kill.site`. It hurts
    // nothing else -- the bunker only sparks (the bombs are the only way in).
    cannon: { range: 1000, rof: 45, speed: 1100, spread: 0.005, muzzle: [2.4, 1.4],   // muzzle: metres left of and under the nose line
               hitR: { gun: 9, site: 12 }, kill: { gun: 1.0, site: 2.5 } },
    bombs: { count: 4, range: 3000, armAgl: 60, steer: 34, life: 20, holdRateDeg: 7 },   // v152: armed inside 3 km (was 2.6)
    // v152: the attack's cues. The target marker from `markR` out (the whole pop-up, the valley's
    // exit and the bowl); RELEASE while the laser is locked, the slant range inside [slantMin,
    // slantMax] and the dive between diveMin and diveMax degrees; the pull-up cue under `pullSlant`
    // in the dive, or once the last bomb he means to drop is away
    attack: { markR: 4000, slantMin: 450, slantMax: 1000, diveMin: 20, diveMax: 60, pullSlant: 430 },
    // v153: the four-ship. Pair 1 (#1 drops, #2 lases) pushes ahead inside `pushR` of the vent at
    // `pushRate` m/s over his speed until it is `lead` metres further on, pops up at `popAt` (and once he is inside
    // `popYou`, so its bomb lands as he rolls in and the bowl comes into his view) to
    // `popH` over the vent, rolls in at `rollIn` degrees, drops at `dropAt` slant and goes `hold` s later
    pair1: { pushR: 7300, pushRate: 150, lead: 600, popYou: 2800, popAt: 1900, popH: 380, rollIn: 28, dropAt: 1100, hold: 1.0, speed: 165 },
    hatchColumn: 5,              // v153: seconds the open hatch stands a column of smoke over the rim (seen from the valley)
    ventR: 1.5,                  // the vent's hit radius: "a target three metres wide"
    cruiseMissiles: { count: 5, speed: 280, alt: 420, delay: 1.2, gap: 0.5, at: 0.4 },   // `at`: their target, this fraction of the way up the valley
    start: { back: 160, agl: 22 },
    // v148: the plant goes in stacked bursts (seconds after the hit, height over the vent,
    // size), a column that climbs `columnFor` seconds, `debris` thrown out, and a snow
    // cloud rolling out across the bowl floor at `surge` m/s for `surgeFor` seconds.
    plant: { bursts: [[0.35, 18, 4], [0.8, 40, 4.5], [1.3, 70, 5], [1.9, 105, 4]], columnFor: 30, debris: 28, surge: 55, surgeFor: 9 },
    // v154: the historical missions' aircraft (dadair.js): best-glide speed and ratio (drag),
    // full-power thrust (m/s^2), the stall, and the stick -- the bomber is heavy in pitch and roll
    air: {
      lancaster: { vbg: 75, ld: 12, thrust: 1.57, vStall: 48, vMax: 135, pitchRateDeg: 7, pitchExpo: 2.2, bankLimitDeg: 45, rollRate: 1.6, turnMul: 1, gMax: 2.5, touchAgl: 1.5 },
      // v155: the twin-engine medium bomber: full power holds about 236 mph level, the clean stall about 94 mph
      // v157: the airliner: best glide about 204 kt at 17 to 1, the clean stall about 120 kt; its nose
      // rides `aoa0` above its path at best glide, more as it slows (dad_hudson.js)
      a320: { vbg: 105, ld: 17, thrust: 1.75, vStall: 62, vMax: 180, pitchRateDeg: 6, pitchExpo: 2, bankLimitDeg: 35, rollRate: 1.4, turnMul: 1, gMax: 2.5, touchAgl: 2, aoa0: 3.5, aoaMax: 16 },
      // v158: the rocket plane at sea-level density (dad_x1.js scales its speeds with the air)
      x1: { vbg: 95, ld: 9, thrust: 0, vStall: 52, vMax: 420, pitchRateDeg: 9, pitchExpo: 2, bankLimitDeg: 55, rollRate: 2.2, turnMul: 1, gMax: 4, touchAgl: 1.3 },
      b25: { vbg: 72, ld: 13, thrust: 1.62, vStall: 42, vMax: 128, pitchRateDeg: 10, pitchExpo: 2, bankLimitDeg: 50, rollRate: 2, turnMul: 1, gMax: 3, touchAgl: 1.5 },
    },
    // v155: THE DOOLITTLE RAID (dad_doolittle.js). The carrier `farOut` north of his coast
    // (deck `deckY` over the water, steaming south at `speed` m/s into `wind`), his bomber
    // `run` (467 ft) from the bow on the port take-off line; full flaps (`flapK` of the stall)
    // until `flapsUp` m and `flapsUpV` x her clean stall; off the bow she settles at up to `sink` m/s under 1.3x her stall.
    // The targets along his coast (`inland` of where its land starts, half-sizes hx/hz);
    // `need` of them hit and `outWest` on west of the westmost is a success.
    doolittle: {
      carrier: { x: -3000, len: 250, beam: 26, deckY: 17, speed: 12, line: -2.5, startBack: 108, run: 142, parked: 15 },
      wind: 4, flagCount: 4, deckBoost: 1.15, gearH: 2.0, flapK: 0.82, flapsUp: 46, flapsUpV: 1.3, sink: 7, stallDrop: 1.5, farOut: 3800, clearR: 1200,   // (farOut: was 7000 -- since v197 Britain stands there; 3.8 km keeps her on the open sea, 0.8 km short of its cliffs)
      coastScan: [8400, 5600],
      // where his north coast is clean and the land runs 900 m inland unbroken (surveyed)
      targets: [
        { kind: "docks", x: -3500, inland: 30, hx: 70, hz: 34 }, { kind: "factory", x: -3200, inland: 330, hx: 64, hz: 40 },
        { kind: "docks", x: -2900, inland: 30, hx: 70, hz: 34 }, { kind: "factory", x: -2450, inland: 330, hx: 64, hz: 40 },
      ],
      need: 2, bombs: 4, sightR: 1700, outWest: 3000,
      flak: { range: 1500, every: 0.45, spread: 70, hit: 14, near: 40, damage: 12 },
      ownBlast: { r: 200, damage: 40 },
    },
    // v154: DAMBUSTERS (dad_dam.js). The dam across the lake's south arm at x, the wall `crest`
    // over the water and `thick`, running `wingWall` on into each bank; two towers `towerOff`
    // either side of its middle; the release window (the 617 Squadron numbers: 60 ft, 232 mph,
    // 425-475 yd, given a little either side); the bomb's skips and sink; the defences.
    dam: {
      x: -600, zScan: [1330, 1640], crest: 12, thick: 9, wingWall: 70, segs: 14, towerOff: 75, towerH: 14, breachHalf: 24,
      start: { x: 700, agl: 46, speed: 232 },
      height: 18.29,               // 60 ft: where the two lamps' spots meet
      lampFore: [0, -0.9, -7], lampAft: [0, -0.9, 6], meetX: 6, meetZ: -0.5, spotR: 1.2, together: 1.1,   // the fore lamp aims aft, the aft one forward, both to starboard
      window: { ftMin: 55, ftMax: 65, mphMin: 220, mphMax: 245, ydMin: 400, ydMax: 480 },
      hops: 5, ratio: 0.62, hopH: 0.09, sink: 2.2, sinkFor: 3.5, breachAfter: 1.6, torrentFor: 40, winAfter: 7,
      bombs: 3,
      flak: { range: 1000, rof: 9, speed: 600, spread: 14, burst: 1.6, gap: 1.1, hit: 0.035, damage: 6 },
      lightR: 22, lightLen: 900, moonR: 120, moonLight: 0.45,
    },
    // v156: APOLLO 11 (dad_apollo.js). Dad mode's own Moon, a cratered plain `y` metres up (so far
    // over his world that all of it is past the far plane, and the height turns the sky black).
    // The planned spot `site` is in a boulder `field` beside West crater (about 300 ft across);
    // the `clear` ground lies on west past it. High gate is `start`; the computer (P64) flies
    // toward the site, and under `takeoverFt` -- or at his touch -- it is his (P66): the drag
    // tilts the lander up to `tiltMax` at `tiltRate`, UP/DOWN set the rate of descent a foot a
    // second a press. The engine holds that rate within `accMin`..`accMax` (m/s^2); `fuel` is
    // seconds of hover. `land` is what a landing is; `probe` the probes' reach under the pads.
    apollo: {
      y: 30000, g: 1.62,
      site: { x: 0, z: 0 }, west: { dx: 40, dz: -95, r: 46, depth: 11, rim: 3 },
      field: { dx: 0, dz: 0, r: 150 }, clear: { x: -330, z: 10, r: 60 }, rocks: 900, craters: 260,
      start: { dx: 7000, dz: 0, agl: 2286, vx: -80, vy: -25, vz: 0 },
      p64: { vMax: 80, brake: 0.75, gain: 0.4, tiltMax: 45, tiltRate: 10, descentK: 0.02, vyMin: 1.2, vyMax: 30 },
      takeoverFt: 500, tiltMax: 20, tiltRate: 14, rodMax: 30, vGain: 1.2, accMin: 0.5, accMax: 4.9,
      fuel: 280, probe: 1.7, legR: 4.2, dustAgl: 35, dust: { n: 14, v: [40, 80] }, slopeSpan: 2.5, belowR: 25,
      alarms: [{ ft: 6000, code: 1202 }, { ft: 3000, code: 1201 }, { ft: 2000, code: 1202 }], alarmFor: 6, goAfter: 2.5,
      land: { crashFps: 10, vDownFps: 3, vSideFps: 4, tiltMax: 12, slopeMax: 12 },
    },
    // v157: MIRACLE ON THE HUDSON (dad_hudson.js). Climbing out north off his New York airport
    // (`start` from its centre); the birds at `strikeFt`; flaps out under `flapsAtFt`; the river is
    // the channel south of the airport (its clear stretch at `river`). `ditch` is what floats.
    hudson: {
      airport: 0, start: { dx: 0, dz: 1600, agl: 457, heading: Math.PI, pitch: 10, kt: 160 },
      strikeFt: 2818, climbPower: 1, flapsAtFt: 600, flapK: 0.85, flapLd: 0.8, smokeFor: 12,
      river: { x: -1100, z: 4590 },
      ditch: { bankMax: 8, pitchMin: 4, pitchMax: 13, ktMax: 150, sinkMax: 1000 },
    },
    // v158: BREAKING THE SOUND BARRIER (dad_x1.js). The mothership `start.west` of the dry lake
    // (dad mode's own bed on his desert, `rx` x `rz`) at 20,000 ft and 250 mph, heading east; each
    // chamber pushes `chamber` m/s^2 (more as the fuel burns: `lighter`); `fuel` is chamber-seconds
    // (four for about 150 s). The air's scale height `scaleH`; the barrier's wave drag `waveDrag`.
    x1: {
      lake: { x: -1500, z: -3100, rx: 700, rz: 450 }, start: { west: 9000, ft: 20000, mph: 250 }, hangBelow: 4,
      fuel: 600, chamber: 1.12, lighter: 0.7, scaleH: 8500, waveDrag: 1.6, gearAgl: 120, floorAbove: 300, floorSwitch: 2000, floorHiY: 130, coneOpacity: 0.12, coneWindow: 0.06, waveWidth: 0.09, motherTurn: 0.05,
      landing: { vsFps: 10, crashFps: 25, bankMax: 10, mphMax: 260 },
    },
    escape: 12,                  // seconds he must live after the plant goes, with nothing close behind, to be out
    results: { hold: 2.5 },      // seconds of the aftermath before the card
  },

  // (v270) the picker answers every tap (index.html's early-tap script, input.js pickerChoose): a finger that moves
  // further than slopPx between down and up was a scroll, not a choice (the early script, which runs before this file
  // has loaded, carries the same number until it has); answerMs is the most a tap may wait for the card to react
  // (picker_tap_checks: pointerdown to the card's change on the screen)
  pickerTap: { slopPx: 12, answerMs: 100 },

  vehicles: {
    prop:             { cruiseSpeed: 60, turnRateDeg: 18, pitchLimitDeg: 30, bankLimitDeg: 45, accel: 16, capped: true, size: 1.0, hasGear: true },
    helicopter:       { cruiseSpeed: 90, turnRateDeg: 55, pitchLimitDeg: 22, bankLimitDeg: 26, accel: 10, capped: true, size: 1.05, hasGear: false, heli: true },   // its own model: TUNE.heli
    rocket:           { cruiseSpeed: 112, turnRateDeg: 8, pitchLimitDeg: 90, bankLimitDeg: 40, accel: 26, capped: false, size: 1.1, hasGear: false, hidden: false, rocket: true },
    starship:         { cruiseSpeed: 112, turnRateDeg: 7, pitchLimitDeg: 90, bankLimitDeg: 40, accel: 26, capped: false, size: 1.25, hasGear: false, hidden: false, rocket: true, starship: true },
    heavy:            { cruiseSpeed: 112, turnRateDeg: 8, pitchLimitDeg: 90, bankLimitDeg: 40, accel: 26, capped: false, size: 1.5, hasGear: false, hidden: false, rocket: true, heavy: true },   // v142: the launch site's rocket (heavy.js)
    // v235: the space shuttle (shuttle.js, TUNE.shuttle). NOT `rocket`: the rocket's destinations, rover, satellite,
    // stages and space events are not its. cruiseSpeed is nominal (the climb is its own path); size is its scale.
    shuttle:          { cruiseSpeed: 112, turnRateDeg: 8, pitchLimitDeg: 90, bankLimitDeg: 40, accel: 26, capped: false, size: 1.6, hasGear: false, hidden: false, shuttle: true },
    airlinerDelta:    { cruiseSpeed: 54, turnRateDeg: 9, pitchLimitDeg: 25, bankLimitDeg: 38, accel: 12, capped: true, size: 1.85, hasGear: true },
    airlinerEmirates: { cruiseSpeed: 54, turnRateDeg: 9, pitchLimitDeg: 25, bankLimitDeg: 38, accel: 12, capped: true, size: 1.85, hasGear: true },
    fighter:          { cruiseSpeed: 95, turnRateDeg: 22, pitchLimitDeg: 38, bankLimitDeg: 50, accel: 22, capped: true, size: 1.25, hasGear: true },
    car:              { cruiseSpeed: 46, turnRateDeg: 34, pitchLimitDeg: 10, bankLimitDeg: 8, accel: 11, capped: true, size: 1.0, hasGear: false, car: true },  // its own model: TUNE.car
    cybertruck:       { cruiseSpeed: 46, turnRateDeg: 34, pitchLimitDeg: 10, bankLimitDeg: 8, accel: 11, capped: true, size: 1.0, hasGear: false, car: true, cybertruck: true },  // v146: drives AS the car (car.js, TUNE.car); only its body is its own
    corvette:         { cruiseSpeed: 46, turnRateDeg: 34, pitchLimitDeg: 10, bankLimitDeg: 8, accel: 11, capped: true, size: 1.0, hasGear: false, car: true, corvette: true },  // v159: drives AS the car; its body and its booster (corvette.js, TUNE.corvette) are its own
    monster:          { cruiseSpeed: 24, turnRateDeg: 70, pitchLimitDeg: 40, bankLimitDeg: 8, accel: 9, capped: true, size: 1.0, hasGear: false, monster: true },  // its own model and rules: TUNE.monster
    sled:             { cruiseSpeed: 120, turnRateDeg: 0, pitchLimitDeg: 0, bankLimitDeg: 0, accel: 40, capped: true, size: 1.0, hasGear: false, sledRide: true },  // v144: the set-piece's rail and run (sledride.js, TUNE.sledRide)
    // (v276) Captain Kite, the swinging hero (hero.js, TUNE.hero): its own rules; cruiseSpeed is what the camera's width reads
    hero:             { cruiseSpeed: 42, turnRateDeg: 72, pitchLimitDeg: 60, bankLimitDeg: 0, accel: 20, capped: true, size: 1.0, hasGear: false, hero: true },
    crane:            { cruiseSpeed: 1, turnRateDeg: 34, pitchLimitDeg: 0, bankLimitDeg: 0, accel: 0, capped: true, size: 1.0, hasGear: false, crane: true },  // v145: parked for good; its own rules (crane.js, TUNE.crane); cruiseSpeed is nominal, it never moves
    speedboat:        { cruiseSpeed: 42, turnRateDeg: 46, pitchLimitDeg: 12, bankLimitDeg: 18, accel: 16, capped: true, size: 1.0, hasGear: false, boat: true },  // its own model: TUNE.boat
    // Stage 2. Shelved from TUNE alone, so the card exists and does not render,
    // and the model rig can still inspect the hull before it ships.
    yacht:            { cruiseSpeed: 17, turnRateDeg: 9,  pitchLimitDeg: 6,  bankLimitDeg: 6,  accel: 3,  capped: true, size: 1.0, hasGear: false, boat: true, bigBoat: true }
  },

  // ---- v164: THE RACE (race.js) -- his idea. The one place he can lose (CLAUDE.md,
  // the parent's exception): a real finishing order. Nothing else is taken away.
  // (v206) the airport's apron fuel truck and baggage cart, as solids: half-sizes in metres, and how far along
  // its length (+z, the truck's cab) the box's middle sits from the mesh's origin
  airport: {
    truck: { halfW: 1.7, halfH: 2.4, halfL: 4.5, zOff: 0.95 },
    cart: { halfW: 1.15, halfH: 1.1, halfL: 4.9, zOff: -3.4 },
  },
  race: {
    site: { x: 1050, z: -3150, heading: 180 },   // (surveyed: flat to 4 m, 500 m off the motorway, nothing near) the start line's middle; heading as the game's (forward = -sin, -cos): the main straight (v173: raced south, along +z; it ran north)
    width: 26, kerbW: 1.8, kerbStep: 4, wallH: 1.1,
    lift: 0.25, smooth: 40,            // the deck this far over the ground under it, its height smoothed over this many metres
    gantryH: 15, flagStep: 45, wallPiece: 12,
    lampH: 7.5,                        // (v201) the start lamps' height, on a board hung from the beam: about 14 deg up (under the race's position strip in landscape too) from his grid slot, inside every car's windscreen (the beam's 15 m was 31 deg, over its top)
    // (v179) a venue is drawn only where it can be seen: its long ribbons cut into `cell` m squares
    // (any over `chunkMin` triangles), and a piece whose nearest corner is deeper than the fog's
    // far edge plus `margin` (view depth, as the fog counts) is off the camera's layer -- the fog
    // has hidden it whole by then. Still solid; still there.
    cull: { cell: 600, chunkMin: 5000, margin: 150 },
    laps: 3, field: 5,                 // five to race him, each a different car from the game
    roster: ["car", "cybertruck", "corvette", "monster", "taxi", "hatch"],
    hatchColour: 0x36c46a,
    // TRACK 1 (v173: longer -- he asked, 2026-10-19 -- a lap about two minutes): the
    // oval's start line where it was, now raced SOUTH, so its left-hand turns take it
    // east on to the open ground (the motorway is to the west). A rectangle with things in
    // it: the banked turn, a long second straight with pads, an S, the big sweeper, a
    // chicane, a hairpin that dips into the infield, home. Closed by two straights
    // solved for it (the south straight's last run and the run home); the harness checks
    // it closes. (Surveyed: dry by 2.1 m 15 m past the barriers, 886 m off the motorway.)
    // A later track is another entry here, never an edit to race.js.
    tracks: [
      // (v193) the back straight's LOOP: the road funnels in, goes right round over itself one lane to the left, and an
      // S takes it back to its line; the STUNT RAMP on the far straight (a kicker, dressed). The loop adds its own length
      // to the lap's metres, so every pad past it is moved on by it (113 m) and stands where it stood.
      { id: "oval", pads: [{ m: 150, lat: 5 }, { m: 440, lat: -5 }, { m: 993, lat: 5 }, { m: 2163, lat: -5 }, { m: 2613, lat: 5 }, { m: 4013, lat: -5 }],
        aiMul: 0.995,                     // (v193: with the loop and the ramp, the noisy hand won 39% at 1.0)
        aiCar: { monster: 0.99 },       // (v202) the field when HE drives the monster truck (it won 15-30% at 1)
        // (v194) the LAST-LAP SHORTCUT: straight across the chicane's bulge on the dust, shut by a boom until the last lap
        shortcuts: [{ from: 7, to: 9, side: -1, half: 6, mouth: 5, gore: 15, hold: 40, surface: "dust", final: true }],
        sections: [
        { type: "straight", len: 250 },
        { type: "turn", angle: 90, radius: 110, bank: 9 },
        { type: "straight", len: 150 },
        { type: "loop", radius: 18, offset: 12 },                    // THE LOOP (one lane over: it never meets itself)
        { type: "straight", len: 60 },
        { type: "sbend", len: 200, shift: -12 },                     // ... and back to the line
        { type: "straight", len: 190 },
        { type: "turn", angle: 45, radius: 90 },
        { type: "turn", angle: -90, radius: 90 },
        { type: "turn", angle: 45, radius: 90 },
        { type: "straight", len: 115.442 },
        { type: "turn", angle: 90, radius: 170 },
        { type: "straight", len: 150 },
        { type: "turn", angle: -30, radius: 60 },
        { type: "turn", angle: 60, radius: 60 },
        { type: "turn", angle: -30, radius: 60 },
        { type: "straight", len: 250 },
        { type: "turn", angle: 90, radius: 100 },
        { type: "straight", len: 360, jump: { at: 0.45, up: 38, down: 54, h: 7, vy: 10, ski: true, stunt: true } },   // THE STUNT RAMP
        { type: "turn", angle: 90, radius: 80 },
        { type: "straight", len: 260 },
        { type: "turn", angle: -180, radius: 80 },
        { type: "straight", len: 260 },
        { type: "turn", angle: 90, radius: 80 },
        { type: "straight", len: 360 },
        { type: "turn", angle: 90, radius: 110 },
        { type: "straight", len: 320 },
      ] },
      // TRACK 2 (v170): DESERT DUNES, on the canyon's north rim -- the floor is the
      // river, so the run along the rim is the canyon's. (v173: longer.) Out from the line
      // east, up a dirt hairpin over a dune to the rim, west along it on sand -- past the
      // paved bulge into the infield, whose chord is the dusty shortcut -- and on west
      // for half a kilometre more, then down a long dirt run over two more dunes, back
      // east along the new asphalt straight with its pads and a sandy S, and up a dirt
      // run to the line. Closed by two straights solved for it (the descent's middle and
      // the south straight). (Surveyed: dry by 2.3 m 15 m past the barriers, 511 m off
      // the motorway.)
      { id: "dunes", site: { x: -725, z: -3420, heading: 270 },
        pads: [{ m: 150, lat: 5 }, { m: 800, lat: -5 }, { m: 1850, lat: 5 }, { m: 2960, lat: -5 }, { m: 3180, lat: 5 }, { m: 4380, lat: 5 }],
        aiMul: 1.003,                      // (v173: 0.98 at a 45 s lap; over a two-minute lap his hand gained more -- 85% wins -- so even)
        aiCar: { monster: 0.988 },       // (v202) the field when HE drives the monster truck (it won 15-30% at 1)
        // (v189) THE DUNES' EVENTS (raceevents.js). The freight line: a level railway bed `y` m high, `w` m wide,
        // eased into the ground over `blend` m (terrain.js rcRailBed), from x0 to x1 along z -- under the third
        // dune's crest (section `sec`), where the road stands on a short bridge `gap` m either side of the rail.
        // A shed at each end. Boulders roll across the sand straight along the rim (from the inland side).
        rail: { sec: 14, x0: -2400, x1: -1640, z: -3099, y: -0.8, w: 12, blend: 10, gap: 7 },
        events: [{ kind: "boulders", m: 760, side: -1 }, { kind: "train" }],
        // the dusty shortcut: the chord across the bulge (sections 5-9), along the canyon's edge
        shortcuts: [{ from: 5, to: 9, side: -1, half: 6, mouth: 5, gore: 15, hold: 40, surface: "dust" }],   // (taken by a full steer held its last `hold` m to the gore)
        sections: [
        { type: "straight", len: 240 },
        { type: "turn", angle: 90, radius: 70, surface: "dirt" },
        { type: "straight", len: 80, surface: "dirt", jump: { at: 0.5, up: 28, down: 22, h: 4 } },
        { type: "turn", angle: 90, radius: 70, surface: "dirt" },
        { type: "straight", len: 520, surface: "sand" },
        { type: "turn", angle: 35, radius: 90 },
        { type: "straight", len: 120 },
        { type: "turn", angle: -70, radius: 90 },
        { type: "straight", len: 120 },
        { type: "turn", angle: 35, radius: 90 },
        { type: "straight", len: 480, surface: "sand" },
        { type: "turn", angle: 90, radius: 70, surface: "dirt" },
        { type: "straight", len: 80, surface: "dirt", jump: { at: 0.5, up: 28, down: 22, h: 4 } },
        { type: "straight", len: 350, surface: "dirt" },
        { type: "straight", len: 80, surface: "dirt", jump: { at: 0.5, up: 28, down: 22, h: 6 } },   // (v189: the train jump -- 6 m, the freight line under its crest)
        { type: "straight", len: 100, surface: "dirt" },
        { type: "turn", angle: 90, radius: 90, surface: "dirt" },
        { type: "straight", len: 398.526 },
        { type: "turn", angle: -45, radius: 90, surface: "sand" },
        { type: "turn", angle: 90, radius: 90, surface: "sand" },
        { type: "turn", angle: -45, radius: 90, surface: "sand" },
        { type: "straight", len: 120 },
        { type: "turn", angle: 90, radius: 90 },
        { type: "straight", len: 390, surface: "dirt" },
        { type: "turn", angle: -90, radius: 70 },
        { type: "straight", len: 210 },
      ] },
      // TRACK 3 (v174): SNOWY PEAKS, up on the mountain range's spine east of the
      // motorway (it crosses the range 650 m to the west; the stands face it). Raced EAST
      // from the line on a cleared asphalt straight, then packed snow: an S, a snow jump,
      // the frozen lake (ice, dead level), a long run to the east end, back west through
      // the tunnel in the mountain, the icy hairpin down into the infield and out, the
      // long north straight, an S, home. Snowbanks for walls, with marker poles. Closed by
      // two straights solved for it (the long north straight and the west end's link).
      // (Surveyed: the ground under it 60-100 m, all above the snow line; 1090 m from the
      // oval, 369 m off the motorway.)
      { id: "snow", site: { x: 900, z: -1380, heading: 270 },
        pads: [{ m: 150, lat: 5 }, { m: 1150, lat: 5 }, { m: 1300, lat: -5 }, { m: 1830, lat: -5 }, { m: 2950, lat: 5 }, { m: 3300, lat: -5 }],   // (none aimed at under the tunnel's lowered camera: race_track_checks o)
        aiMul: 0.986,                     // (at 1.0 the noisy hand won 25%: the slippery bends cost his wobbling line more than theirs; v187, with the power-ups and random taps, 0.988 won 39%, 0.984 58% (two seeds), 0.98 63%)
        aiCar: { monster: 0.985 },       // (v202) the field when HE drives the monster truck (it won 15-30% at 1)
        banks: true,                      // snowbanks for barriers (the same solids), red-and-white poles on them
        snowGround: { near: 150, fade: 150, cell: 15 },   // (v183) the ground snow within `near` m of the line, none past near + fade (scene.js terSnowAt)
        // the frozen lake's bed, shaped into the ground (terrain.js rcLakeBed): level at `y`
        // inside the ellipse -- `a` m along the track's heading either side of its middle,
        // `b` m across -- and back to the mountain over `blend` m. Its middle is the lake
        // section's, by the planar layout (race_track_checks p says it is, to a metre).
        lakeBed: { x: 2203, z: -1420.19, heading: 270, a: 130, b: 55, y: 97, blend: 50 },
        // (v190) giant snowballs off the mountain on the long climb, and the avalanche on the last lap down the long
        // straight home (raceevents.js); `side` is the uphill side, measured
        events: [{ kind: "snowballs", m: 750, side: 1 }, { kind: "avalanche", m: 2880, side: 1 }],
        sections: [
        { type: "straight", len: 300 },
        { type: "turn", angle: 30, radius: 150, surface: "snow" },
        { type: "turn", angle: -30, radius: 150, surface: "snow" },
        // (v190) the SKI JUMP: longer and higher than a dune, its own launch `vy` (a dune's is jump.vyMax) and dressed as
        // one (raceevents.js rceBuildSki); its length taken from the straight after, so nothing past it moves
        { type: "straight", len: 130, surface: "snow", jump: { at: 0.45, up: 40, down: 56, h: 8, vy: 11, ski: true } },
        { type: "straight", len: 70, surface: "snow" },
        { type: "straight", len: 340, surface: "snow" },
        { type: "straight", len: 243, surface: "snow" },
        { type: "straight", len: 140, surface: "ice", lake: true },                         // across the frozen lake (lakeBed)
        { type: "straight", len: 17, surface: "snow" },
        { type: "turn", angle: 90, radius: 90, surface: "snow" },
        { type: "straight", len: 100, surface: "snow" },
        { type: "turn", angle: 90, radius: 90, surface: "snow" },
        { type: "straight", len: 460, surface: "snow", tunnel: { from: 140, len: 200 } },   // through the mountain: `len` m of it under rock, from `from` m along
        { type: "turn", angle: 90, radius: 60, surface: "snow" },
        { type: "straight", len: 60, surface: "snow" },
        { type: "turn", angle: -180, radius: 50, surface: "ice" },                          // the icy hairpin
        { type: "straight", len: 60, surface: "snow" },
        { type: "turn", angle: 90, radius: 60, surface: "snow" },
        { type: "straight", len: 790, surface: "snow" },
        { type: "turn", angle: -30, radius: 120, surface: "snow" },
        { type: "turn", angle: 30, radius: 120, surface: "snow" },
        { type: "turn", angle: 90, radius: 90, surface: "snow" },
        { type: "straight", len: 172.3463, surface: "snow" },
        { type: "turn", angle: 90, radius: 90, surface: "snow" },
        { type: "straight", len: 200 },
      ] },
      // TRACK 4 (v175): BEACH SPLASH, on the New York coast west of its airport (the
      // runway is 800 m east; the stands are seen flying out of New York). Raced WEST from
      // the line along the beach, the sea on his left: an asphalt start, the sand beach
      // with a dune jump and an S inland, round the west end, then back EAST across the
      // lagoon behind the beach -- splash, a sandbar with a jump, splash -- up over the
      // hill on asphalt, a dip into the infield, round the east end, home. The lagoon is
      // the coast's own (terrainEff under seaLevelAt, 0-2.4 m deep): nothing is reshaped.
      // Closed by the beach's long straight (the west end at x -2410) and the return.
      // (Surveyed: dry by 1.3 m 15 m past the barriers away from the lagoon, 1.09 km off the
      // motorway, 7.8 km from the oval.)
      { id: "beach", site: { x: -900, z: 6585, heading: 90 },
        pads: [{ m: 150, lat: 5 }, { m: 560, lat: -5 }, { m: 1200, lat: 5 }, { m: 1400, lat: -5 }, { m: 2990, lat: 5 }, { m: 3110, lat: -5 }],   // (none on a splash: cyan on water does not read)
        aiMul: 1.011,                     // (at 1.0 the noisy hand won 88%: a lap that is mostly long straights gives his hand nothing to lose; 1.02 won 45%; v191, with the waves and the ship, 1.018 won 46%)
        aiCar: { monster: 0.988 },       // (v202) the field when HE drives the monster truck (it won 15-30% at 1)
        // (v191) waves up the beach and the water-cannon ship in the lagoon (raceevents.js); `side` is the sea's
        events: [{ kind: "waves", m: 1090, side: 1 }, { kind: "ship", m: 2420, side: 1, from: 2190, to: 2660 }],
        sections: [
        { type: "straight", len: 250 },
        { type: "straight", len: 150, surface: "sand" },
        { type: "straight", len: 80, surface: "sand", jump: { at: 0.5, up: 28, down: 22, h: 4 } },   // a dune on the beach
        { type: "straight", len: 120, surface: "sand" },
        { type: "turn", angle: -15, radius: 200, surface: "sand" },
        { type: "straight", len: 100, surface: "sand" },
        { type: "turn", angle: 30, radius: 200, surface: "sand" },
        { type: "straight", len: 100, surface: "sand" },
        { type: "turn", angle: -15, radius: 200, surface: "sand" },
        { type: "straight", len: 509.76, surface: "sand" },
        { type: "turn", angle: -180, radius: 140, surface: "sand" },
        { type: "straight", len: 220, surface: "sand" },
        { type: "straight", len: 190, surface: "splash" },                                          // into the lagoon
        { type: "straight", len: 110, surface: "sand", jump: { at: 0.5, up: 28, down: 22, h: 4 } },  // the sandbar, and off it
        { type: "straight", len: 190, surface: "splash" },                                          // ... back into the water
        { type: "straight", len: 150, surface: "sand" },
        { type: "straight", len: 350 },
        { type: "turn", angle: -90, radius: 50 },
        { type: "straight", len: 60 },
        { type: "turn", angle: 180, radius: 50 },
        { type: "straight", len: 60 },
        { type: "turn", angle: -90, radius: 50 },
        { type: "straight", len: 100 },
        { type: "turn", angle: -180, radius: 140 },
      ] },
      // TRACK 5 (v176): SKY GLOW ROAD, on open ground east of the motorway between the two
      // cities (759 m off it: seen from the road). Raced EAST from the line on the ground --
      // the grid, the gantry, the stands and the podium all stand on the ground -- then up a
      // long glowing ramp and round to the left into the sky, 55 m over the line: an S in the
      // air, the north straight, the SKY JUMP, a chicane, round to the south and down the long
      // run to the ground, round and home. `sky` is the deck's height (m over the line's) at
      // a section's end; the ribbon stands on pylons and glows (RC.sky, rcBuildSky). Closed by
      // two straights solved for it (the north straight and the run home). (Surveyed: the
      // ground under the line, the stands and the podium dry by more than a metre; under the
      // ribbon, pylons stand in two ponds -- the ground it flies over is not its to keep dry.)
      { id: "sky", site: { x: 1850, z: 1300, heading: 270 },
        pads: [{ m: 150, lat: 5 }, { m: 640, lat: -5 }, { m: 1500, lat: 5 }, { m: 1950, lat: -5 }, { m: 2950, lat: 5 }, { m: 3450, lat: -5 }],
        aiMul: 0.9995,                    // (at 1.0 the noisy hand won 45%, the Cybertruck 35%; at 0.992, 54%; v187, with the power-ups and random taps, 0.992 won 66%, 0.998 66% (one seed), 1.001 41% (two), 1.004 35%: a hair's change flips close finishes)
        aiCar: { monster: 0.985 },       // (v202) the field when HE drives the monster truck (it won 15-30% at 1)
        // (v192) boost rings swaying over the road, and gusts across it (raceevents.js): `at` is [metres, lane] each,
        // `zones` [from, to, which way it blows (+ to his left)]; the rings clear of the pads (a gust may blow over one)
        events: [{ kind: "rings", at: [[1420, -5], [1590, 4], [2300, 5], [2440, -5], [2820, 0], [3020, -5]] },
                 { kind: "wind", zones: [[1880, 2100, 1], [3300, 3700, -1]] }],
        sections: [
        { type: "straight", len: 300 },
        { type: "straight", len: 500, surface: "glow", sky: 30 },   // up off the ground: the long climb
        { type: "turn", angle: 90, radius: 150, surface: "glow", sky: 55 },   // ... climbing round to the left, into the sky
        { type: "turn", angle: -40, radius: 120, surface: "glow", sky: 55 },   // an S in the air
        { type: "turn", angle: 80, radius: 120, surface: "glow", sky: 55 },
        { type: "turn", angle: -40, radius: 120, surface: "glow", sky: 55 },
        { type: "straight", len: 271.462, surface: "glow", sky: 55 },
        { type: "turn", angle: 90, radius: 140, surface: "glow", sky: 55 },
        { type: "straight", len: 250, surface: "glow", sky: 55 },
        { type: "straight", len: 120, surface: "glow", sky: 55, jump: { at: 0.5, up: 28, down: 22, h: 4 } },   // THE SKY JUMP
        { type: "straight", len: 300, surface: "glow", sky: 55 },
        { type: "turn", angle: 30, radius: 100, surface: "glow", sky: 55 },   // a chicane
        { type: "turn", angle: -60, radius: 100, surface: "glow", sky: 55 },
        { type: "turn", angle: 30, radius: 100, surface: "glow", sky: 55 },
        { type: "straight", len: 300, surface: "glow", sky: 55 },
        { type: "turn", angle: 90, radius: 120, surface: "glow", sky: 50 },
        { type: "straight", len: 600, surface: "glow", sky: 15 },   // the long run down
        { type: "turn", angle: 90, radius: 150, surface: "glow", sky: 0 },   // ... and round on to the ground
        { type: "straight", len: 330 },
      ] },
      // TRACK 6 (v200): LONDON, a STREET CIRCUIT on London's own streets (london.js's grid), a street wide
      // (`width`), two laps (`laps`: 6.3 km), its deck a hand over the street and pavement (`lift`). Counter-
      // clockwise from the line on the Mall: up to the Palace and round its front and east side, east behind
      // it, SOUTH past Big Ben (x -594, 90 m west of the tower), over Westminster Bridge (`deck`: on the
      // bridge's carriageway, over the water), down the south bank to Tower Bridge, WEST over it (through
      // its arches, on its leaves), along past the Tower of London, NORTH up the City past the Gherkin and
      // St Paul's, east by Trafalgar Square and up on to the Mall. Every corner is a junction's, so the lap
      // closes on the grid: 36 m arcs where the corner is open (the Palace, the parks, the river's edge), 12 m
      // where a city block stands in it (a wider arc's middle is in the block), 24 m at Tower Bridge's west
      // end. A street circuit's corners are slow ones: `bendA` (m/s^2 across) holds every racer, his car
      // the same as theirs, to the speed each bend allows, braking for it at `bendBrake` (well under RC.brake, so the brake keeps up with the plan).
      // `street`: RACE DAY -- its deck, kerbs, barriers, flags, gantry and stands stand only while a London
      // race is on, and only then are they solid; a street's graph is read without them. Nothing new across
      // a street he drives in normal play. `padW` and `itemRows`: a 13 m street's own pads and box rows.
      { id: "london", site: { x: -834, z: 15900, heading: 180 }, width: 13, laps: 2, lift: 0.55, street: true, bendA: 10, bendBrake: 6, padW: 3.5, itemRows: 10,
        pads: [{ m: 60, lat: 0 }, { m: 900, lat: 0 }, { m: 2200, lat: 0 }, { m: 2700, lat: 0 }, { m: 4300, lat: 0 }, { m: 5200, lat: 0 }, { m: 6050, lat: 0 }],   // (down the middle, and `padW` narrow: on a street 13 m wide a wider pad, or one off the middle, is under a car riding a barrier)
        aiMul: 0.978,
        aiCar: { monster: 0.975 },       // (v202) the field when HE drives the monster truck (it won 15-30% at 1)
        stands: { count: 3, from: -40, step: 60, back: 4 },
        podiumM: 900,                     // (on the open south bank: on the Mall its lamps and plane trees stood between the camera and the steps)
        sections: [
        { type: "straight", len: 104 },                          // the Mall, up to the Palace
        { type: "turn", angle: 90, radius: 36 },
        { type: "straight", len: 48 },
        { type: "turn", angle: -90, radius: 36 },
        { type: "straight", len: 188 },                          // its east side
        { type: "turn", angle: 90, radius: 12 },
        { type: "straight", len: 72 },
        { type: "turn", angle: 90, radius: 36 },
        { type: "straight", len: 700 },                          // south, Big Ben on the left
        { type: "straight", len: 352, deck: 9.3 },               // Westminster Bridge
        { type: "straight", len: 1384 },                         // the south bank
        { type: "turn", angle: 90, radius: 24 },
        { type: "straight", len: 4 },
        { type: "straight", len: 290, deck: 9.3 },               // Tower Bridge
        { type: "straight", len: 390 },                          // past the Tower
        { type: "turn", angle: 90, radius: 12 },
        { type: "straight", len: 1992 },                         // north up the City
        { type: "turn", angle: 90, radius: 12 },
        { type: "straight", len: 432 },                          // by Trafalgar Square
        { type: "turn", angle: -90, radius: 36 },
        { type: "straight", len: 68 },                           // on to the Mall, home
      ] },
    ],
    // (v170) WHAT THE TRACK IS MADE OF, per section (asphalt where it says nothing).
    // Each changes speed and grip a little -- the same for every car, his and theirs
    // -- and has its own look, spray and sound (small, short puffs: never a cloud over
    // his own car). `speed` scales what every racer aims
    // for on it, `grip` how quickly it answers a steer.
    // (v181) a surface's `spray` is a palette colour that reads ON it (`sprayA` its strength): sand throws a pale
    // haze, dirt throws sand, snow throws steel at 0.45, a pale blue-white over it (full steel read as dirt, white vanished) -- the race's puffs are unlit, so the ground's own colour vanished into it
    surfaces: {
      asphalt: { speed: 1, grip: 1, kerbs: true },
      dirt: { speed: 0.9, grip: 0.9, col: 0xb5522e, art: "scrub", spray: 0xd9c27e, every: 0.07, size: 0.35, rise: 1.0, life: 0.4, ruts: true, tone: ["raceDirt", "sawtooth", 55, 0.010] },
      sand: { speed: 0.86, grip: 0.85, col: 0xd9c27e, art: "sand", spray: 0xf2f4f7, sprayA: 0.6, every: 0.06, size: 0.4, rise: 1.4, life: 0.5, tone: ["raceSand", "triangle", 38, 0.014] },
      // deep dust, the shortcut's: shorter than the road round, and slower over it
      dust: { speed: 0.94, grip: 0.85, col: 0xa8a06b, art: "sand", spray: 0xa8a06b, every: 0.05, size: 0.42, rise: 1.6, life: 0.55, tone: ["raceDust", "triangle", 32, 0.016] },
      // (v174) packed snow and ice: a bit slippery -- on a bend every car swings wide by up
      // to `slideMax` m (`slide` s^2 times how hard the bend pulls, v^2 times its curvature),
      // eased in and back out at `slideRate`, so hands-off he comes back to his line after
      // it: lane-keep holds. The same for every racer.
      snow: { speed: 0.9, grip: 0.8, slide: 0.16, slideMax: 2.5, slideRate: 1.2, col: 0xf2f4f7, art: "asphalt", spray: 0xc9ced6, sprayA: 0.45, every: 0.08, size: 0.28, rise: 0.9, life: 0.4, ruts: true, rutCol: 0x8a93a0, edgeLine: 0x2b4fb0, tone: ["raceSnow", "square", 46, 0.008] },
      // (ice grey, a shade darker than the snow round it, and both with a blue edge line: the hairpin reads from his seat)
      ice: { speed: 0.86, grip: 0.7, slide: 0.24, slideMax: 3.5, slideRate: 1.0, col: 0x8a93a0, shine: 30, edgeLine: 0x2b4fb0, spray: 0xf2f4f7, every: 0.12, size: 0.22, rise: 0.6, life: 0.3, tone: ["raceIce", "triangle", 620, 0.004] },
      // (v175) the lagoon's shallows: the deck at the water's surface (RC.splash), sand under
      // a film of sea with white foam down each edge, and white water off the wheels -- small
      // and low enough never to stand between the camera and his car (race_track_checks q)
      splash: { speed: 0.82, grip: 0.85, col: 0x5ff1ff, art: "sand", film: 0x2f74b8, edgeLine: 0xf2f4f7, spray: 0xf2f4f7, sprayA: 0.95, every: 0.045, size: 0.45, rise: 1.6, life: 0.45, tone: ["raceSplash", "sawtooth", 95, 0.006] },
      // (v176) the sky road's ribbon: a deep blue deck with a white line down each edge and red
      // and white kerbs on its bends, as quick as the asphalt; a soft hum over the wind
      glow: { speed: 1, grip: 1, col: 0x2b4fb0, art: "asphalt", kerbs: true, edgeLine: 0xf2f4f7, tone: ["raceGlow", "sine", 220, 0.004] },
    },
    // (v174) a track's snowbanks (def.banks): a heap of snow outside each edge where the
    // barrier would be (the barrier's own solids), `h` m high, `w` m across its foot, with
    // a red-and-white marker pole every `poleStep` m; under a raised deck, snow down to
    // the ground for `skirt` m (a road on a snow embankment, not on stilts)
    banks: { h: 1.6, lakeH: 0.5, lakeRamp: 12, w: 4.5, poleStep: 24, poleH: 2.6, skirt: 14 },   // (lakeH: over the frozen lake, low enough to see the ice past from the seat; lakeRamp: the slope down to it, v180)
    // (v174) the tunnel: a lining `half` m from the line each side and `h` m high inside,
    // lamps every `lampStep` m, the mountain heaped `over` m above the roof at its middle,
    // falling to the ground `foot` m beyond the lining and `apron` m beyond each portal
    // (solidGap: how far the mountain as drawn may stand over its solid -- 8 m at its worst, on its steepest
    // slope; `under`: its solids beside the lining stand this far under what is drawn, never over it)
    tunnel: { half: 18.5, h: 16, lampStep: 16, over: 36, crag: 0.15, snowUp: 1.2, foot: 55, apron: 45, piece: 10, cell: 14, strip: 5, under: 0.5, solidGap: 9, rockBelow: 0.3,
              camFrom: 60, camUnder: 3.5 },   // (the chase camera at most h - camUnder up from camFrom m before the portal until it is out)   // (rockBelow: a face whose normal is this far from up, or more, is rock; the rest snow)
    // (v174) a frozen lake: the ice sheet `over` m above its bed (the deck stands RC.lift over it,
    // so the road reads on it), and the deck eased on to its level over `along` m either side
    deckEase: 30,                      // (v200) a section's `deck` (a bridge's carriageway) is eased into over this many metres either side
    lake: { over: 0.03, segs: 48, along: 50,
            drifts: [[-0.8, -0.6, 0.5, 0.05], [-0.3, 0.45, 0.6, 0.04], [0.2, -0.75, 0.45, 0.05], [0.45, 0.6, 0.35, 0.06], [-0.6, 0.15, 0.25, 0.03], [0.05, -0.3, 0.3, 0.03]] },   // (snow blown across the ice: along, across, length -- fractions of the lake -- and width)
    // (v175) a splash section's deck: `over` m above the water where the ground under it is
    // lower (never under the ground: where that is higher the deck stands on it), eased to the
    // road on either side over `along` m; the sea's film over it `film` opaque
    splash: { over: 0.12, along: 40, film: 0.55, filmUp: 0.03 },
    // (v176) a sky road (a section's `sky`): its height eased over `ease` m, and off the ground
    // over its first `blend` m (from the ground's height to the line's); `minUp` m over the
    // ground under it, it is up in the air -- on a pylon every `pylonStep` m (`pylonW` square),
    // a girder `girder` m deep under the deck, both solid; a glow on each barrier's top every
    // `glowStep` m (the shared texture, additive: never post-processing, never on a pad)
    sky: { ease: 60, blend: 10, minUp: 3, pylonStep: 40, pylonW: 2.6, girder: 1.6, glowStep: 8, glowSize: 3.2, glowCol: 0xffd23e, glowOpacity: 0.95,
           girderCol: 0xc9ced6, pylonCol: 0xf2f4f7 },
    // (v181) the race's own puffs (race.js rcPuff): `pool` of them, drawn `sizeK` x their radius across (2: the
    // old sphere's own footprint, which the splash check's sightline holds them to),
    // at `alpha` (a surface's `sprayA` over it), faded out between fadeNear[0] and [1] m from the camera,
    // never wider than `maxPx` of the screen's height, and dimmed by `nightDim` at night
    spray: { near: 70, others: 2, otherEvery: 0.15, minV: 8, pool: 128, sizeK: 2, alpha: 0.9, fadeNear: [2, 7], maxPx: 0.07, nightDim: 0.65 },
    // (v170) dune jumps: a section's `jump` heaps a dune `h` m high on it, its crest
    // `at` of the way along, its face `up` m long and its back `down`. A car leaves
    // the deck where it falls away faster than `g` lets it fall, at no more than
    // `vyMax` m/s upward, and carries its speed through the air.
    // (v194) THE BIG MOMENTS. `rocket`: his finger down from the first red lamp to green is a burst of `k` pads' time off
    // the line, leaving it at `launch` of race speed; `flip`: a flight of `minAir` s or more turns one somersault in the first `of` of it, and lands with `k`
    // pads' time; `music`: a note a beat (`bpm`, `finalK` quicker on the last lap) at `vol`; `crowd`: the last lap's roar;
    // `photo`: him within `near` m of the line on the last lap and a rival within `close` m of him -- the race at
    // `scale` speed for `dur` s, a camera `camSide` m beside the line, a white flash `flash` strong; `gate`: a closed
    // shortcut's boom, `at` m into it
    big: { rocket: { k: 1.6, launch: 0.55, aiEvery: 2, flameFor: 1.2, size: 1.6, along: 5, flash: 0.9, fade: 0.9 }, flip: { minAir: 0.85, of: 0.85, k: 0.6, finish: 18 },
           music: { bpm: 132, finalK: 1.3, vol: 0.035, notes: [523, 659, 784, 659, 587, 698, 880, 698], bass: [131, 175, 147, 196] },
           crowd: { chord: [392, 494, 587, 784], dur: 1.6, vol: 0.06 },
           photo: { near: 12, close: 7, scale: 0.3, dur: 1.6, camSide: 11, camAhead: 14, camUp: 1.6, flash: 0.85, fade: 0.6 },   // (on the kerb on his side, ahead of the line, inside the gantry's legs: they stood in the shot)
           gate: { at: 6, bars: 6, boomH: 1.1, postH: 2.4, y: 1.4, sign: 1.6, rate: 1.5, swing: 1.5708 } },
    // (v193) a loop: the road `w` m wide in it, funnelling over `funnel` m either side; its underside `deckT` deep; the
    // chase camera rides its deck `camBack` m behind him, `camUp` up, looking `look` m ahead (from `camBack` before it to
    // `camAfter` past it); from the seat, `seatEye` up
    loop: { w: 10, funnel: 90, deckT: 0.7, camBack: 11, camUp: 3.2, look: 14, lookUp: 1.2, camAfter: 6, seatEye: 1.25, seatFwd: 0.4, seatLook: 16, camEase: 12, solidPiece: 3, oneWid: 3.4,
            glow: { deck: 0x2a3038, red: 0x5a1a16, white: 0x6a7280 } },   // (a loop's deck and kerbs, lit a little from themselves)   // (oneWid: the width every car is held to in a loop and its funnel)   // (solidPiece: m of loop deck per solid slab)
    jump: { g: 14, vyMax: 4.5, minV: 6, ease: 20, pitchMax: 0.35, passOver: 1.5, skirt: 10, skiFar: 130,   // (skiFar, v190: how far a SKI jump may throw a car at the top step -- a dune's is 80 m; race_track_checks d)
           
            seatGain: 2.5, seatMax: 0.4, seatEase: 18, seatSettle: 7 },   // (seatSettle: back to level once he lands, a settle not a cut. What the seat and the centre gauge SHOW of his pitch: 6 degrees was too little for him to see; the flight itself is unchanged)   // (`skirt`: how far out its sand sides reach the ground)
    rutLat: [-4.3, -2.5, 2.5, 4.3], rutW: 0.3,   // dirt's ruts, metres across: two cars' wheel tracks, where the lines run   // who throws it: him, and the two nearest the camera within `near` m
    // ONE speed model for every car, his and theirs: base speed times HIS speed
    // step, the same burst, the same pads. The car he picked is how it looks and
    // sounds, never how fast it goes.
    v: 38, accel: 9, brake: 9, coast: 6,
    burst: 1.18, burstTime: 2.2,       // drag up: the burst (the Corvette's booster: the same gain while it burns)
    pad: 1.3, padTime: 1.6, padW: 6, footW: 3.4, burstPull: 0.45, padLen: 12,
    pads: [{ m: 150, lat: 5 }],   // (a track's own list, if it has none) metres along the lap, metres across (+ left) -- (v171) never under any car riding a barrier: a pad is aimed at, not collected by the wall; (v173) metres, not a fraction of the lap: a longer lap kept them where they were
    coolDown: 0.55,                    // over the line he rolls on, slower
    latRate: 9, latFull: 20, latResp: 6,   // across the track: m/s at full drag (from latFull m/s up), how fast it follows the drag
    wallKeep: 0.97, shoveKeep: 0.97,   // a barrier or a car: a shove, and this much of his speed kept
    wall: { fresh: 0.5, glideSpeed: 0.96, hold: 0.1 },   // (v171) off a barrier this long and the next touch is a fresh hit (a thump); pressed along it, a glide aiming at this much of the speed (until `hold` s off it): never quicker than the racing line
    grid: { first: 10, row: 11, lat: 5, him: 2, lastBack: 16 },   // behind the line in twos; he starts third
    count: { lead: 1.0, step: 1.0 },   // the gantry's lamps: the first after this long, one a second, then green
    stuckV: 4, stuckFor: 2.5,          // the harness's "stuck": finger down, racing, under this for this long
    finishWait: 25,                    // after him, at most this long for the rest to come home
    // THE OPPONENTS. `strength` is the parent's dial: 1 is the tuning below; up is
    // harder, down is easier. They race at his speed step, each a skill across
    // `skill`; the rubber band eases them off when they are more than `bandFrom` m
    // ahead of him and pushes them when they are as far behind, up to `ease` /
    // `push` of their speed over another `bandSpan` m.
    ai: { strength: 1.04, skill: [0.95, 1.02], bandFrom: 25, bandSpan: 140, ease: 0.10, push: 0.10,
          burstEvery: [3, 7], burstP: 0.35, wander: [0.25, 3], inside: 0.35, padSee: 70, padP: 0.45, passSee: 22, steerK: 1.2,
          shortcutP: 0.3 },   // (v170) how often one takes a shortcut it comes to
    stands: { count: 4, from: -104, step: 64, back: 6, depth: 16, len: 60, rise: 10 },   // (v173) metres along the lap from the line (were fractions of it)
    podium: { m: 43, back: 18, w: 9, d: 12, h: [3.2, 2.2, 1.4], camBack: 48, camUp: 10, buttonsAfter: 3,
              parade: 60, paradeV: 10, stopPast: 14, giantPast: 4, fit: 0.9, fwBack: 120, trophy: 1.8,
              // (v184) the fireworks: the race's own soft points (rcSparks), not the world's lit spheres -- each
              // burst `n` sparks flung out at `speed` m/s (+/- `speedRnd` of it), slowed by `drag` a second and
              // falling at `grav`, alive `life` s (+ up to `lifeRnd`), `size` m across, never drawn over `maxPx` of the
              // screen's height; `pool` sparks in all. Where each bursts is chosen as it goes off, in the shot on the
              // shot it settles to: at a screen point (x, y: -1..1, x either side of the middle) `back` m behind the podium, its
              // whole ball (and its `droop` m fall) `pad` px clear of every button, the race's HUD, the trophy, the
              // podium and his car, wholly above the podium's top (the buttons that come up later are all under it), and
              // `minUp` m up -- `tries` places, and none clear is no burst and no sound. The first is chosen `first` s in,
              // once the camera has swung round on to the podium; its whistle goes up then and it opens `pop` s later,
              // with the bang (audio.js fireworkSound is handed this number: v186). A spark: the glow texture's alpha times `gain`, white at its
              // core (the texture over `coreFrom`) by up to `core`
              fw: { n: 60, speed: 11, speedRnd: 0.3, drag: 1.3, grav: 4, life: 1.5, lifeRnd: 0.5, size: 3.6, maxPx: 0.035, pool: 640,
                    x: [0.12, 0.62], y: [0.3, 0.85], droop: 8, pad: 10, minUp: 25, tries: 40, first: 1.2, pop: 0.95,
                    gain: 1.8, coreFrom: 0.75, core: 0.5 },
              hop: { h: 0.5, air: 0.3, every: 1.1 }, stand: { w: 3.2, h: 1.4, d: 1.2, over: 1 },
              // (v167) the shot when he lost: the podium and his car inside these screen edges (-1..1), above the buttons by `gap`, his car `clear` of the steps, the camera up to `maxUp` m and slid along the track up to `slide` m
              loseFit: { side: 0.88, top: 0.62, bottom: -0.5, gap: 0.05, clear: 0.08, maxUp: 50, slide: 36, slideStep: 3 } },
    // (v189) TRACK EVENTS (raceevents.js): things that happen on a track, seen coming, steered round, never a bang.
    // BOULDERS: `n` of them `spread` m apart along the road, released as he comes within `lead` s of the first, each
    // timed to be in its own lane (`lanes`, m across, + toward where they come from) as he gets there -- the gaps
    // between are his; rolling `v` m/s down the dune and `vRoad` across the road (slow, so a gap stays one), `r` m round. A sign `sign` m before (`signK` times life size). A boulder's spin-out is an item's; the rivals do not
    // steer round them (he can: it is his edge).
    // THE TRAIN: `cars` wagons behind the engine, each `carLen` m; it leaves its shed as soon as getting to the crest with him
    // would need more than `leave` of its top speed, and is timed (between vMin and vMax m/s) to pass under him as he flies -- slow, about a third of his speed, so it stays
    // in front of him, a little to the side, all the way in (a fast one comes from outside the picture); the booms drop and the lamps flash
    // while it is within `warn` m of the road; the bell within `bellNear` m of him. It changes speed at `acc` m/s/s at most.
    events: {
      boulders: { n: 3, spread: 28, lead: 5, lanes: [9, 0, -9], v: 10, vRoad: 4, r: 1.7, from: 22, sign: 140, signK: 2.4, sinkAfter: 4, colour: 0xb5522e, dust: 0xd9c27e },
      // (v190) giant snowballs: the boulders' machine, growing from `r0` to `r` (`grow` m of radius a metre rolled),
      // bursting in `burst` puffs over the far edge. (Lanes 10 apart and r 2.1 keep the boulders' margin in a gap:
      // at 2.4 and 9 the gap between two spun him)
      snowballs: { n: 3, spread: 30, lead: 5, lanes: [10, 0, -10], v: 11, vRoad: 4, r: 2.1, r0: 1.0, grow: 0.05, from: 26, sign: 110, signK: 2.4, sinkAfter: 0.8,
                   burst: 6, colour: 0xf2f4f7, dust: 0xf2f4f7, glow: 0x6a7280, detail: 2 },
      // (v190) the avalanche, on his last lap: `lumps` of snow `lumpR` big slide `from` m down to the road and heap a
      // drift `len` m along and `h` high, whole `before` s before he gets there; a car in it keeps `drag` of its speed
      avalanche: { lead: 6, before: 1.2, from: 60, slideK: 0.6, len: 40, h: 1.5, drag: 0.72, lumps: 11, lumpR: 8, sign: 110, colour: 0xf2f4f7, cloud: 0x8a93a0,   // (palette white and grey)
                   puffEvery: 0.12, puffSize: 14, plough: 4 },   // (about 25 a second, for the slide only: a fifth of the shared pool)
      // (v190) the ski jump's dressing: `board` m boards `boardH` high up its face, flags `flag` m on `pole` m poles at its lip
      ski: { board: 6, boardH: 2.6, pole: 8, flag: 4 },
      // (v191) the waves: `n` of them `spacing` m apart, `len` m along, each up the sand `out` m past the road's edge to
      // its `reach` of the road's width (never all of it), over `rise` s as he comes within `lead` s, held `stay`, back
      // over `fall`; `bow` m further up in its middle; a car in one keeps `drag` of its speed (a splash keeps 0.82)
      waves: { n: 4, spacing: 120, len: 34, out: 14, reach: [0.5, 0.6, 0.4, 0.55],   // (the most, bowed, 5.6 m past the middle: the inland lane at 9 stays dry)
               lead: 3, rise: 1.4, stay: 3, fall: 1.6, bow: 3,
               drag: 0.82, up: 0.1, foam: 1.4, opacity: 0.8, spray: 2.4, tell: 60 },
      // (v191) the water-cannon ship: `len` x `beam`, anchored `lat` m off the line; a shot every `every` s while he is in
      // its stretch (and `early` s before), landing `flight` s ahead of him -- every `aimEvery`th in his lane (held within
      // `laneMax`), the rest at the rival nearest ahead within `rivalNear` m (else `lanes` by turns); a car within `r` of it
      // when it lands spins out
      ship: { len: 40, beam: 10, lat: 50, masts: [0.18, -0.2], mastH: 20, sailW: 12, flag: 4.5, bob: 0.25,
              every: 3.2, flight: 1.9, early: 2, aimEvery: 4, rivalNear: [8, 140], laneMax: 8, lanes: [7, -7, 0], r: 2.6, ringR: 3.8, ringW: 1.2, discA: 0.35,
              beamR: 0.5, beamH: 9, beamA: 0.55, beamClear: 12,   // (its mark: a red rim and disc, and a glowing beam `beamH` m up out of it)
              ballR: 1.6, trail: 1.6, trailLife: 0.35, muzzle: 5, arc: 14, burst: 9, pool: 4, tell: 80 },
      // (v192) the boost rings: hoops `r` m round (`tube` thick) standing `up` m over the deck, spinning at `spin`, swaying
      // `swayA` m either side of their lane at `sway` rad/s (held within `latMax`); through one, `boost` times a pad's time
      rings: { r: 3.6, tube: 0.38, up: 4.1, spin: 1.2, sway: 0.5, swayA: 3, latMax: 9, boost: 1.4, burst: 10, cols: [0x5ff1ff, 0xffd23e] },
      // (v192) the gusts: once a lap a stretch, `lead` s before he gets there the streaks start; `warn` s after, a push of `push`
      // m/s across for `dur` s, eased in and out over `ease`; `streaks` white streaks `streakL` long, one every `every` s,
      // across the road at `streakV`, born within `spread` m of him
      wind: { lead: 2.6, warn: 1.4, dur: 3.2, ease: 0.6, push: 3.2, streaks: 64, streakL: 14, streakT: 0.12, streakY: [1.6, 7], streakA: 0.7, every: 0.025, streakV: 40, ahead: 14, spread: 90,
              poleH: 7, sockL: 5, sockR: 0.9 },   // (low thick slabs read as planks or lane paint: thin, long and up in the air; the windsock says which way)
      train: { cars: 3, carLen: 16, engLen: 18, h: 4.2, wid: 3.4, leave: 0.75, vMin: 5, vMax: 14, warn: 70, under: 0.3, colours: [0xe0483e, 0x2b6fd1, 0x36c46a, 0xffd23e],
               shed: { len: 80, w: 14, h: 9 }, boom: { len: 9, h: 1.1, at: 30 }, lampR: 0.7, bellEvery: 0.55, bellNear: 300, acc: 30,
               // his chase camera over it: within `camSpan` m of the crossing with the train there, `camLift` m up, `camIn`
               // of the way in and aimed `lookDown` m lower -- so the train is SEEN going under him (from the seat the bonnet hides under him: he sees it come)
               camSpan: 40, camLift: 9, camIn: 0.35, lookDown: 9,
               deck: { beams: 5, w: 0.9, h: 1.3, drop: 0.12 },   // the open bridge: `beams` along the road, `drop` under its line
               // its chimney: a puff every `every` s, so he sees it coming over the dunes and over the ramp
               smoke: { every: 0.12, size: 6, rise: 6, life: 4, colour: 0x8f8a86, back: 4, up: 1.2 } },
    },
    // (v187) THE POWER-UPS (raceitems.js). `rows` rows of glowing boxes a lap, spread evenly and each
    // moved to the nearest place clear of a jump, the grid (`clearGrid` m of the line), a pad (`clearPad`)
    // and a shortcut (`clearSc` beyond its approach and its length); `lats` across the road, `box` m cubes
    // `boxUp` m over the deck. A box is caught by a car whose body crosses it -- aimed at, never timed --
    // and is back `rearm` s later. One item a racer; his shuffles its pictures `shuffle` s first.
    // `odds` by place (first, middle, last; a place between is the nearer two blended): further back,
    // better items, so it stays close. A SPIN-OUT is `spin.time` s, a whole turn of the body, his speed
    // cut to `spin.keep` of it and given back as it always comes back (RC.accel): never a bang, never stuck.
    items: { rows: 6, lats: [-6.5, 0, 6.5], box: 2.4, boxUp: 1.7, camClear: 3,   // (camClear: a box this near the camera is not drawn)
             rearm: 4, shuffle: 0.7, spinRate: 1.6, bob: 0.25, colStep: 2,
             clearGrid: 120, clearPad: 30, clearSc: 30, footL: 7.6,   // (footL: the one length a ball or a slick catches, with RC.footW across: the same for every car)
             kinds: ["boost", "shield", "ball", "oil", "giant"],
             odds: { first: { boost: 0.1, shield: 0.4, ball: 0.1, oil: 0.4, giant: 0 },
                     middle: { boost: 0.3, shield: 0.15, ball: 0.35, oil: 0.15, giant: 0.05 },
                     last: { boost: 0.35, shield: 0.05, ball: 0.3, oil: 0, giant: 0.3 } },
             boost: { gain: 1.4, time: 2.2, flameUp: 0.4 },   // (flameUp: the flames' height, of the drawn body's)
             shield: { time: 15, k: 1.25 },                      // (lasts until it takes a hit, or this long; drawn k x the car's length across)
             ball: { v: 66, r: 1.3, latRate: 14, life: 7, hop: 1.2, hopF: 7, grace: 0.4, overThrower: 1.4, overAir: 1.5 },   // (overThrower: at least this x the thrower's speed; overAir: a car this far up off a dune it misses)
             oil: { r: 2.8, behind: 4, life: 30, grace: 1.5, catchK: 0.6 },   // (catchK: of its radius, what a car must cross to slide)
             giant: { time: 6, scale: 2.4, maxWid: 11, grow: 0.5, gain: 1.05, knock: 0.85, bounceV: 8, camBack: 0.5, camUp: 0.6, monCam: 1, seatPitch: 0.15, seatUp: 2.5, knockAt: 1.3, knockEvery: 0.5 },   // (monCam: the monster truck's chase camera follows all of its growth -- its own view is tuned to see the road 60 m ahead over its cab (v172), and a part of it hid the whole road; seatPitch: rad a growth, from his seat, looking down; seatUp: his seat raised this many times his growth -- as tall as he really is read as nothing from the seat; knockAt: the size from which it knocks cars away, once every knockEvery s each)   // (camBack/camUp: how much of his growth the chase camera stands back and up for -- all of it and he never looked bigger)
             spin: { time: 1.0, keep: 0.5, seatYaw: 0.35, seatRoll: 0.12, latDamp: 8, burst: 14 },   // (latDamp: how fast its sideways drift dies; burst: puffs round a car that spins)
             ai: { wait: [1.5, 5], holdMax: 12, ballSee: 150, oilSee: 60, boxP: 0.7 },
             near: 60, thingGap: 1.5 },                          // (a rival's item this close to him is something that happened to him; two within thingGap s, one)
    cam: { back: 15, up: 6, lag: 5, look: 18, lookUp: 1.6,
           monster: { back: 26, up: 19, look: 24, lookUp: 4 } },   // (v172) the monster truck's: high enough that its own cab hides no pad 60 m ahead
  },

  // ---- v197: LONDON, across the sea (terrain.js ldShape, london.js). East of New York is +z:
  // open sea from NY's coast, Britain's white cliffs, then London on the Thames. The distances
  // are compressed (the parent's brief: 2-3 minutes from New York at a plane's 60 m/s -- the
  // runways are 7.3 km apart, NY's spire to Big Ben 11.4 km); the landmarks keep their real
  // bank of the river and their real order along it, at about half their real spacing:
  // a real (east, north) offset from Big Ben lands at x = bigBen.x - north/2, z = bigBen.z - east/2,
  // so real north is -x and downstream (the sea) is -z. Their own sizes are near real.
  london: {
    seaFrom: 8200, seaFull: 8700, seaDeep: 9,        // the crossing deepened past NY's own sea, so it is clean water
    coast: { z: 11400, reach: 900, wobble: [[70, 1900, 0.4], [28, 700, 1.7], [9, 190, 0.2]],
             cliffH: 34, cliffJag: 6, cliffRun: 26, foot: 14, downsRun: 800, bed: -9 },   // (downsRun: down to London's level well before the runway's approach)
    plateau: 4,                                       // London's ground, metres: the embankment stands 7.5 m over the water
    noise: 0.18,                                      // how much of the world's hills it keeps (the city wants it nearly flat)
    cityBox: { x0: -1560, x1: -150, z0: 13450, z1: 16450, feather: 260 },   // the flat ground, eased out by feather
    // the Thames, upstream to the sea; its own half-width at each point (an estuary at the mouth)
    thames: { depth: 9, bank: 10, pts: [
      [400, 24000, 70], [330, 18400, 70], [300, 17300, 70], [250, 16300, 72], [234, 15583, 75], [-160, 15441, 75], [-505, 15403, 75],
      [-811, 15340, 75], [-945, 15226, 75], [-1006, 14796, 78], [-928, 14446, 80], [-901, 14221, 82],
      [-767, 13795, 100], [-740, 13434, 95], [-878, 13018, 100], [-1000, 12600, 110], [-960, 12150, 125],
      [-880, 11750, 150], [-860, 11300, 190], [-860, 10800, 260]] },
    islands: [ { x: -1800, z: 8650, r: 230, h: 13, kind: "island" }, { x: 1500, z: 9500, r: 160, h: 9, kind: "island" },
               { x: 600, z: 10450, r: 30, h: 10, kind: "rock" } ],   // the rock carries the lighthouse
    airport: { cz: 13300 },                           // AIRPORTS[2]; its apron on +x, the city on -x
    parks: [[-822, 15722, -560, 16075], [-1130, 15930, -846, 16300]],   // St James's and Green Park: the generator builds nothing there
    // where each landmark stands (x, z) and which way it faces (deg: 0 faces -z, 90 faces -x)
    at: {
      bigBen: [-500, 15505], parliament: [-430, 15497], victoriaTower: [-352, 15520],
      eye: [-690, 15290], nelson: [-905, 15622], arch: [-834, 15700], mall: [-834, 15712, 16070],
      memorial: [-834, 16092], palace: [-834, 16175], westminsterBridge: [-594, 15384], stPauls: [-1235, 14590], londonBridge: [-901, 14260],
      shard: [-708, 14190], towerBridge: [-767, 13780], tower: [-1012, 13905], gherkin: [-1250, 14060],
    },
    bigBen: { every: 180, first: 25, hear: 3200, strikes: 3, gap: 2.6 },   // game seconds; a bong is heard within `hear` m
    eye: { r: 58, capsules: 32, turn: 0.026 },        // rad/s: once round in four minutes
    ships: { n: 3, speed: 7, lanes: [8000, 9250, 10150], span: 2600 },   // across the crossing, along x
    lighthouse: { h: 30, beam: 0.9 },                  // rad/s
    whale: { first: 12, every: [20, 40], dist: [260, 480] },   // a breach off his beam while he crosses
    toward: 0.3,                                      // over the sea, |cos(heading)| past this says which way he is bound
    cullEvery: 0.35,                                  // s between London's past-the-fog culls
    // v199: THE THAMES (london.js, the river section). Tower Bridge OPENS -- for the tall ship going
    // up to her berth above it and back down, and for him sailing up to it in the speedboat:
    // bells and flashing lamps, the gates come down, the leaves rise, she passes with her horn, they
    // come down behind her. It never begins with his car between the gates or too close to stop,
    // and a gate holds him (speed-only) while it is not down. Seconds and metres.
    river: {
      open: { warn: 3, rise: 7, fall: 7, angle: 1.35, settle: 1.5, wallAt: 0.3 },   // the leaves stand at 77 degrees; past wallAt the upright wall is the solid one
      gateOut: 18,                                    // each gate this far out past its shore tower, on the approach
      stopShort: 4, carBrake: 18,                     // he stops this short of a gate; the brake its sum assumes
      clearMargin: 25,                                // ... and it opens only with him further than his stop from it, plus this
      betweenMargin: 12,                              // "between the gates": within this of the road's edge and of either gate
      boatTrigger: 300, boatClear: 120,               // his boat this close (on the river, coming) asks; this far past, it is done
      boatLead: 4,                                    // ... or further, at his speed: up this many seconds before he gets there
      boatLinger: 20,                                 // his boat still beside it this long: it stops asking (a car may be waiting)
      deckOver: { above: 15, below: 2, margin: 6, passing: 15, rewarn: 5 },   // (v215) him on the leaves (within margin of them, from `below` under the deck to `above` over it, at no more than `passing` m/s): it does not begin, nor go on rising; after he was on them it warns again only once he has been off them `rewarn` s
      ship: { speed: 12, from: 12000, berth: 14010, moor: 55, away: 35, slowAt: 160, holdAt: 70, ask: 180, clearPast: 60,
              horn: 120, len: 82, beam: 14,
              mastMax: 40,                            // her tallest mast's top over the water: the walkways are 43 up
              solids: [[-3, 6, 7, 41], [9, 26, 12, 29], [26, 39, 7, 25]],   // her hull, lower and upper rigging: metres over the water, half-width, half-length
              giveWay: 15, giveLane: 6,               // his boat in her path (within giveLane of her side): she stops this short of him
              raceClear: 20,                          // (v200) a London race starting with her between the towers: she is put this far past them, on her way
              accel: 1, decel: 2, arrive: 0.2, creep: 0.6 },   // m/s^2; into her berth and out to sea she slows as (metres left) x arrive, to creep                   // the tall ship: z where she comes from and moors; when she asks
      boats: [ [12500, 16, 6, "tour"], [13300, -16, 5, "tug"], [14600, 16, 4.5, "barge"], [15000, -16, 6.5, "tour"] ],   // z, metres off the middle (through both bridges' middle spans), m/s, kind
      boatSpan: [12300, 15250], boatYield: 45,        // where the river boats ply; they ease off when his boat is this close ahead
      boatLane: 20, boatAccel: 1.5, boatDecel: 3,     // ... and within this of their line; how fast they slow and go again
      boatStart: [-875, 12950],                       // his speedboat, started in London: below Tower Bridge, bound up the river
    },
    // v198: DRIVING LONDON (london.js, ldStreets). Traffic keeps LEFT here -- the parent, 2026-10-26 --
    // and so does he: every London road's lane is left of its middle. The turn rule and the assists are
    // New York's, unchanged. The two bridges stand on a street's own line (v198 moved them 15 m and
    // 39 m along the river to meet one), so each is that street carried over the water.
    drive: {
      bridges: { towerBridge: [-954, -594, 13780], londonBridge: [-1074, -714, 14260], westminsterBridge: [15220, 15508, -594, "z"] },   // [from, to] the junctions each end lands at, on the line (along x, or "z")
      bridgeHalfW: 7,                                 // a street's own two lanes
      kerbFrom: 10, rise: 12,                         // ... rising off the junction to the deck's height over `rise`, centred this far out
      kerbStep: 18,                                   // London's kerbstones in runs this long (TUNE.city.kerbStep is New York's 6): its plateau is flat
      step: 8,                                        // metres between a link road's points
      // the way in from the airport: north from the apron's end, round the runway's far end on a
      // curve of r, and west into the grid at its corner (no road crosses a runway: roadCrossings)
      airport: { x: 170, z0: 13700, r: 150, to: [-114, 14356], halfW: 7, ease: 40 },
      startS: 40,                                     // a car started in London stands this far along it, bound for the city
      embank: 0.6,                                    // the river's edge holds him this far above the water line, as a rail would
      pave: { step: 8, cols: 2, over: 0.5, under: 0.05 },   // the tarmac under every street: m along, columns across, past the kerb, under the city's
    },
  },

  // (v258) ?look=new: New York's blocks from their own model (lookcity.js; made by scripts/city/look_city.py).
  lookCity: {
    live: false,                          // (v271) off in his game again, with the dusk (the parent: his game is ?look=old's); ?look=new and ?look=v265 have it
    glb: "models/city-ny-look.glb",
    waitS: 8,                             // main.js artReady (the harness's and the bench's wait) gives the look's file this long; in his game the swap is only ever behind the picker, or before his first frame out of it
    nearDist: 120,                        // a building nearer than this is its full model; past it, its LOD1 (CITY.nearDist is 650)
    decoDist: 160, tankDist: 900,         // trees, lamps and props are drawn within this of the camera; the water towers within this
    skyGlow: 0.9,                         // glass gives back this much of the sky whether or not the sun is on its wall
    fadeSpan: 1.0, fadeMax: 9, fadeEvery: 30,   // the fade's tube is at least this share of his vehicle's half width (and its height), at most this; measured every so many frames
    fadeR: 3.0,                           // trees, lamps and beds fade within this of the line from the camera to his vehicle
    lit: { day: 0.02, night: 0.55, shop: 0.35, warm: "lit", blind: "cream" },   // the share of windows lit by day, by night; of shop windows by day
    // The look's own palette: calm walls and soft greens. The brightest, most saturated colours stay TUNE.palette's --
    // his vehicle's and the things he acts on. The generator's LP table (look_city.py) must match (lookcity_checks LC2).
    palette: {
      stone: 0xe0d9cb, stoneDark: 0x9d978f, coping: 0xd8d1c4, frame: 0xeee8da, cream: 0xf0e6cf,
      roofA: 0x6d7078, roofB: 0x7a6c63, roofC: 0x8b8d90, roofD: 0xa8a297, roofE: 0xbcab90,
      roofF: 0x94705e, roofG: 0xd3d0c8, roofH: 0x86a37c, iron: 0x3b4048, door: 0x4a3b33,
      wood: 0x9a6f52, woodDark: 0x6e4d3a, metal: 0xb8bec4, metalDark: 0x868d95,
      glass: 0x7ea3c4, glassTower: 0x9ccbe8, shop: 0xb9d6e2, solar: 0x34507c, copper: 0x74ad9f,
      brass: 0xb99658, leafA: 0x6fae5c, leafB: 0x5a9c56, leafC: 0x8fc163, leafD: 0x4a8a58,
      blossom: 0xe8b0bb, trunk: 0x735240, bed: 0xa89b88, lawn: 0x7cb562, lamp: 0x444a52,
      awnRed: 0xe2574a, awnGreen: 0x3fae7e, awnBlue: 0x3f86d6, awnGold: 0xf5b83a, white: 0xffffff,
      lit: 0xf6d58e, pavement: 0xc4bcad,
      // the walls: what each of citydata.js's tints becomes (tints, below)
      brick: 0xc9654a, terracotta: 0xdd8c5e, oxblood: 0xb25a48, brownstone: 0xbb8862,
      warmGrey: 0xd6cdbb, taupe: 0xcbb99e, slateBlue: 0xa9b9cb, ash: 0xc4c2ba,
      ochre: 0xe5c97c, sage: 0xc0ca9b, creamWall: 0xf1e0b5, buff: 0xe8d1a0,
      ivory: 0xf1ece0, pale: 0xe4e8ea, mist: 0xcfdbe5, glassBlue: 0xb7cee2,
      teal: 0x7dbad4, azure: 0x8fc1e8, duskBlue: 0x8497b3, navy: 0x7f97c4, clay: 0xe28163,
      sun: 0xf0c75c, apricot: 0xeca562, rose: 0xdf9c8e,
    },
    tints: {                              // citydata's tint (a TUNE.palette colour) -> the look's family; a building takes one by its index
      0xb5522e: ["brick", "terracotta", "oxblood", "brownstone", "clay", "rose"],    // rust
      0x9a9ea6: ["warmGrey", "taupe", "creamWall", "ash"],                           // concrete
      0x8a93a0: ["slateBlue", "buff", "ash", "sage"],                                // grey
      0xa8a06b: ["ochre", "sage", "buff", "apricot"],                                // grassHigh
      0xd9c27e: ["creamWall", "sun", "buff", "apricot"],                             // sand
      0xf2f4f7: ["ivory", "pale", "creamWall"],                                      // white
      0xc9ced6: ["mist", "glassBlue", "pale", "ivory", "creamWall"],                 // steel
      0x2f74b8: ["teal", "azure", "glassBlue", "apricot"],                           // sea
      0x2f3a48: ["duskBlue", "slateBlue", "azure", "buff", "rose"],                  // night
      0x2b4fb0: ["navy"], 0xe0483e: ["clay"], 0xd4a72c: ["sun"], 0x3c4350: ["duskBlue"],   // blue, red, gold, slate
    },
  },

  // (v263) ?look=new: NEW YORK AT DUSK (js/lookdusk.js). Under the param the time of day is held at dusk (`f`: the
  // look's nightF; the sky button's night still goes on to night). Everything here is the param's alone.
  dusk: {
    on: true, f: 0.5,
    // (v265, v266) WHERE THE DUSK IS: PLACE -> LIGHT (lookDuskPlaceAt). The world is one line along z. Each row of
    // `table` is a place: the stretch of z it holds (`from`..`to`, m) and its LIGHT there (the dusk's share: 0 the
    // day as today, 1 the dusk). BETWEEN two rows the light eases from the one's to the other's across the gap (a
    // smoothstep: the blend band is the gap). Rows in order of z, never overlapping. To make a place the day's or
    // the dusk's, change its `light`; to move where a blend starts or ends, move a `from` or a `to`; to give the
    // middle of the country a light of its own, add a row for it (e.g. { place: "the middle", from: -2000, to:
    // 1900, light: 0 }) -- nothing else reads where the dusk is.
    //   today: California's day holds to z -2600; the blend is the whole middle of the country (-2600 .. 2400: the
    //   desert, the mountains, the plains, the lake and the farm are part-dusk); New York 2400 .. 7400; the
    //   crossing's blend 7400 .. 10600; London's day from 10600.
    // `build`: the dusk's own things (lamps, masts, posts) are built only where the light is at least this.
    // `cut`: moved more than this many m in one frame (and faster than `cutV` m/s: a long frame of a fast flight
    // is not a jump) he was PUT there: the light is that place's at once. Off Earth the light is 0 (lookDuskEarth).
    place: {
      table: [
        { place: "California", from: -1e9,  to: -2600, light: 0 },
        { place: "New York",   from: 2400,  to: 7400,  light: 1 },
        { place: "London",     from: 10600, to: 1e9,   light: 0 },
      ],
      build: 0.5, cut: 400, cutV: 12000, rest: 5e-5,   // rest: this near its place's light the time of day IS it (the ease's tail ends; with the frame's own ease the step stays under 0.0001)
         
    },
    shadow: { gone: 0.6 },                // (v265) the sun's shadows are gone by this share of the way from day to dusk (lookDuskShadow)
    sunFade: [0.25, 0.6],                 // (v265) the sun's disc and halo fade out between these shares of the dusk (lookDuskSunK)
    stars: 0,                             // the stars' share at dusk (ten minutes after sunset there are none yet)
    shadows: false,                       // the sun is down: no hard shadows (the shadow pass is not drawn at all under the param)
    // the afterglow: toward the sun's bearing the horizon is a hot band -- `hot` at the line, `orange` over it, `pink`
    // higher and wider -- each [share, how tight round the bearing (pow of the half-cosine), how fast it dies with height (per sin)]
    band: { hot: 0xffc266, hotP: [0.85, 9, 26], orange: 0xff7e28, orangeP: [0.95, 2.6, 11], pink: 0xd85a8c, pinkP: [0.8, 1.2, 4.2],
            guard: [0.4, 0.56, 0.62] },   // the signal wins: the band's red (between its orange and its pink) is paled to salmon (lkGlow)
    // the haze: the fog begins and ends here at dusk (the day's are TUNE.fogNear/fogFar), and takes `warm` of the
    // afterglow toward it: far buildings go violet, and toward the west orange-pink
    fog: { near: 220, far: 2300, warm: 0.75, h: 0.10, cityCap: 0.7, skylineFar: 3700, landmarkFar: 2000 },   // cityCap: the most haze a building of the city ever takes (the far skyline is a shape in the haze)
    // the cloud banks in the dome (lookDuskCloudGLSL): a flat ceiling (`curve`: how fast it runs to the horizon), noise
    // stretched [across, along] the sun's bearing; cloud where the noise passes cover[0] (all of it by cover[1]);
    // between `low` and `top` (sin of the height, each a fade); `body` its dark colour (`sky` of the sky behind kept),
    // `lit` its underside toward the afterglow (litP how tight round the bearing, litH how fast it dies with height,
    // `thick`: how much less of it a thick part shows); `amount` its opacity
    clouds: { on: true, curve: 0.1, scale: [0.42, 2.6], seed: 11.3, cover: [0.5, 0.66], low: [0.02, 0.08], top: [0.28, 0.55],
              body: 0x3a2850, sky: 0.35, lit: 0xee6a90, litP: 1.6, litH: 4.5, thick: 0.7, amount: 0.9 },
    cirrus: 0xf58aa0, cirrusOpacity: 0.9,   // the high cloud, lit from under by the afterglow
    // the sea: its own colour at dusk (deep, shallows), how steep the ripple (a sheet), the sun path's strength
    // (`mirror`: at dusk the sea mirrors at least this much of the sky whatever the angle: a sheet of the sky's own colour)
    // (`squeeze`: the mirrored height pulled toward the horizon: the ripple's tilt still finds the band)
    water: { deep: 0x2a2050, shallow: 0x3a4a78, ripple: 0.3, mirror: 0.7, squeeze: 0.25 },
    // the lamps (lookDuskGlows): no smaller on the screen than minPx, no bigger than maxPx
    glow: { minPx: 4, maxPx: 90, streetFar: [70, 240, 0.8, 14] },   // streetFar: a street-level lamp seen from within [3] m above it (none of this from 3x that) gives up [2] of its light between [0] and [1] m away
    // the city's street lamps: the glow at the lamp's head (colour, size in m, height) and the pool at its foot
    // (lookDuskStreetLamps) one every `every` m, `inset` m outside the carriageway, `clear` m short of a road's ends; the post
    // (`h` tall, `post` thick, an `arm` over the road); the glow at its head and the pool of light at its foot
    // (`far`, `postFar`: the lamps and the posts are drawn from within this of the city)
    street: { every: 22, inset: 1.4, clear: 30, h: 7.2, post: 0.24, arm: 2.4, lift: 0.1, iron: 0x2e3038, head: 0xffe2b0,
              lamp: 0xffe9c4, lampSize: 6.0, pool: 0x8a7458, poolSize: 26, poolY: 1.0, far: 1800, postFar: 500, postTop: 130 },
    // the runways: the edge lamps' glow, the centreline's, the thresholds' green and the approach lights' (colour,
    // size in m); a centreline lamp every `centreEvery` m; `approachN` approach lamps `approachEvery` m apart with a
    // crossbar at the `approachBar`th; `lift`: the asphalt's own glow under them
    runway: { edge: 0xffe2a8, edgeSize: 11, centre: 0xfff4dc, centreSize: 5, centreEvery: 25, threshold: 0x58ff9a, thresholdSize: 8,
              approach: 0xfff0d0, approachSize: 8, approachN: 10, approachEvery: 30, approachBar: 5, lift: 0x30343f,
              pierN: 24, pierBar: 4, pierH: 3.2, pierRed: 0xff4a3a, pierSize: 4.6,   // over water the approach lights go on, on piles: to the `pierN`th, a wide bar every `pierBar`th, `pierH` m over the sea
              // the apron: flood masts at `mastX` m to the airport's side, at these z; lamp, pool; the terminal's lit hall; the tower's cab
              apron: { mastX: 122, mastH: 22, masts: [-330, -165, 0, 165, 330], iron: 0x3a3d46, flood: 0xfff2d8, floodSize: 15, pool: 0x5a5444, poolSize: 70,
                       hall: 0xffd9a0, hallSize: 7, hallEvery: 7, cab: 0xc8ffe0, cabSize: 9 },
              taxi: 0x3f78ff, taxiSize: 5.5, taxiEvery: 30 },   // the taxiway's blue edge lamps
    // the bridges (lookDuskBridges): stone and its lighter courses; the cables' colour and thickness (m), the main
    // span's lowest point over the deck (`sag`), `segs` straight pieces a cable, a suspender every `hangEvery` m; the
    // string courses' heights up a leg; the arch under the portal [depth at its point, at the legs, the curve] in
    // `archSteps` slabs; the piers go `pierDown` m below the group's foot, with a footing at `pierFoot`; the lamps
    // (colour, size in m, spacing) along the cables and the deck; the beacon on each leg
    bridge: { stone: 0x5a4e52, stoneLight: 0xa08c90, cableCol: 0x2c2a34, cable: 1.1, sag: 5, segs: 62, hanger: 0.35, hangEvery: 12,
              courses: [0.22, 0.48, 0.74], course: [16.4, 2.2, 14.4], arch: [2.5, 20, 1.7], archSteps: 12, pierDown: 12, pierFoot: 1.0, girder: 2.6,
              lamp: 0xffe6b0, lampSize: 5.5, lampEvery: 11, deckLamp: 0xffb060, deckLampSize: 8, deckLampEvery: 36,
              beacon: 0xff4030, beaconSize: 10,
              truss: [14, 5.5],   // under the deck: a panel every [m], this deep
              // the bridge's traffic from afar: `n` cars' head and tail lamps at about `v` m/s; faded out between hide[1] and hide[0] m of the deck
              cars: { n: 22, v: 15, head: 0xfff0d0, headSize: 6, tail: 0xff2418, tailSize: 4.6, hide: [60, 130] } },
    // two boats on New York's harbour (lookDuskBoats): kind 0 the ferry, 1 the tug; each on an ellipse (centre x z,
    // radii x z) at `v` m/s from `phase`; `draft`: the water under the whole loop is at least this deep; `far`: drawn
    // from within this. Their wakes in the sea's shader: from `from` m astern over `len` m, `width` at the stern
    // widening by `spread` a metre; `dark` of the way to `zenith` times the sky's top colour; `core`: the churned middle.
    boats: { draft: 0.4, bob: 0.1, far: 1700,
             // (v266) A WAKE, NOT A DARK SNAKE: short (`len`), a V of two thin arms opening at `spread` from `width` at the stern with little between them (`core`), and LIGHTER than the water (`col`, `light`: broken water catches what light is left)
             wake: { from: 7, len: 120, width: 3.2, spread: 0.34, col: 0xaab4cf, light: 0.62, core: 0.22, wob: [0.11, 0.08] },   // wob: the edge wanders [per m astern, share of its width] (v265: smooth)
             paint: { hull: 0x1e2233, trim: 0x8a8480, house: 0xcfc8ba, funnel: 0xc4552c, tug: 0x4a2a2c,
                      window: 0xffd590, mast: 0xfff4e0, port: 0xff3a30, starboard: 0x40ff80, work: 0xffc070 },
             list: [{ kind: 0, c: [-650, 4665], r: [112, 34], v: 5, phase: 1.97, scale: 2.0 },
                    { kind: 1, c: [-582, 4700], r: [85, 30], v: 7.5, phase: 4.3, scale: 2.0 }] },
    // the bloom (lookDuskBloomTarget): what is brighter than threshold[0] (all of it from threshold[1]) glows; taken at
    // 1/`down` of the size, blurred at these radii (texels of the small target), added back at `strength`; `samples`: the
    // target's multisampling (the screen's own antialiasing is lost to a target otherwise). on false: no bloom, no target.
    bloom: { on: false, down: 4, threshold: [0.5, 0.9], radius: [1.3, 3.6], strength: 1.15, samples: 4 },   // (two blurs each way, not three: two draws saved)
    // New York's roofs (lookDuskRoofs)
    roofs: { beaconFrom: 70, beacon: 0xff3a2a, beaconSize: 7, lampShare: 0.55, lamp: 0xffc98a, lampSize: 4.5,
             gardenShare: 0.15, garden: 0xffdc9a, gardenSize: 2.4, gardenEvery: 3.2, far: 2400, every: 30,
             // the street front: a pool of shop light on the pavement every `shopEvery` m of frontage, `shopOut` m out
             // (`shopCool` of them a cooler white); a lamp over a door
             shopEvery: 9, shopOut: 2.4, shopY: 0.9, shop: 0x8c7658, shopCoolCol: 0x6a7890, shopCool: 0.18, shopSize: 13, door: 0xffe2c0, doorY: 3.1, doorSize: 2.2,
             // the roof's own surface (lookcity.js's shader at dusk): patches `cell` m across, each tone[0] + tone[1] x its hash;
             // this share of patches a lit skylight; on this share of buildings, beds of planting
             cell: 4.5, tone: [0.5, 0.95], skylightShare: 0.2, skylight: 0xffc47a, skylightGlow: 1.7, bedShare: 0.3, bed: 0x2c4a30,
             // what faces up on a roof is lit by the zenith (`sky` x skyK) and, at a glancing angle toward the afterglow, shines with it
             sky: 0x8a78c8, skyK: 0.55, glance: 0xff9a60, glanceK: 1.1, glanceP: 3 },
    // the land round New York (lookDuskLandLamps): over `box` (x0 z0 x1 z1) a grid of `cell` m; a hamlet is a `hamlet` m
    // square, `hamletShare` of them; the share of cells with a lamp [open land, in a hamlet, on a hamlet's lane (every
    // `lane`th row)]; clear of the airfield (half-width, half-length round the runway), the city by `clear`, a
    // landmark by `landmark`, anything solid by `solid`
    land: { box: [-1700, 2900, 1500, 7000], cell: 46, hamlet: 380, hamletShare: 0.5, lane: 3, share: [0.02, 0.06, 0.6],
            airfield: [330, 1150], clear: 90, landmark: 170, solid: 16, h: 5.5, post: 0.22, iron: 0x2e3038,
            lamp: 0xffb868, white: 0xfff0dc, whiteShare: 0.2, lampSize: 5.0, pool: 0x6a4a30, poolSize: 22,
            // the airfield's sea wall: a lamp every `every` m for `half` m either side of the runway's line (not within `clear` of it), `inland` m back from the water
            shore: { half: 900, every: 36, clear: 50, inland: 7, lamp: 0xffd9a0, lampSize: 5.5 },
            // the embankments: inside `box`, on a grid of `cell` m, a lamp on one land cell in `every` that has water within `reach` m and stands no more than `maxUp` m over it
            quay: { box: [-1500, 4380, 500, 5150], cell: 12, every: 3, reach: 14, maxUp: 5, lamp: 0xffe2b4, lampSize: 4.6 } },
    // New York's furniture seen from afar (lookDuskFurniture): roofs up to `tankMax` m get a cornice [how far out, how
    // deep] and `tankShare` of them a water tower (`tank`: its size, 1 is 2.1 m across); `escapeShare` of the walk-ups
    // and tenements a fire escape standing `escapeOut` m off the front. Painted once with the dusk's light: `amb` on
    // every face, `warm` toward the afterglow, `cool` away from it, `up` toward the sky. `night`: its share at night.
    furn: { tankMax: 75, tankShare: 0.62, tank: 1.25, escapeShare: 0.6, escapeOut: 1.1, cornice: [0.5, 0.7], far: 1500, night: 0.4,
            wood: 0xb07a52, woodLight: 0xc48e60, cap: 0x6a5450, iron: 0x4a4c5a, escape: 0x6c6e84, stone: 0xb8a8a8, planter: 0x8a7868, leafA: 0x4f8a50, leafB: 0x6a9a4a,
            amb: 0.36, warm: 0xff9a58, cool: 0x30407a, up: 0x3a3264 },
    // brick close up (the city's shader): a brick [long, high] m, the joint's share [across, up], each brick's tone
    // [floor, span], the mortar's tone
    brick: { size: [0.46, 0.17], joint: [0.05, 0.14], tone: [0.78, 0.44], mortar: 1.3 },
    crown: { from: 100, over: 70, col: 0xffa860, k: 0.7 },   // a tall tower's stone above `from` m is floodlit, fully `over` m higher
    signalHead: 0x1d2030,                 // a signal head's own slate at dusk (emissive): seen from behind it is a box, not a hole
    signalBack: { on: true, col: 0x04050a, size: 1.0, op: 0.95, above: 60 },   // behind each lit signal lamp a soft dark disc: this share of the glow's size, this opaque; not drawn from `above` m up
    // the lit lamp at dusk (lookDuskSignalDisc; the parent: a crisp saturated disc, a small glow): the three pure colours;
    // `disc`: the disc's radius in lens radii; `edge`: the disc's share of the sprite (the rest is the rim, `halo` strong
    // at the disc's edge); `minPx`: the disc's radius is never under this share of the picture's height, out to `far` m
    // (fading: [from, gone]); `push`: m toward the camera, clear of the lens; `back`: the dark backing's size in m
    // (v265) minPx 0.017 (was 0.011: 8 px one block back, out-shone by the street's lamps); `lens` 0: every lens is
    // neutral dark glass, no tint of its own colour; `cone`: the disc is whole from within acos(cone[1]) of its head's
    // axis (52 degrees: a kerb lane at the stop line) and gone by acos(cone[0]) (63, as it was: nothing edge-on, and a cross street's red is never a red ball beside his green); `order`: drawn
    // after the dusk's lamp glows; `seatWhite`: the street's own lamps give up this much from the driving seat
    // (v266, the parent: "green and amber must be the same size and brightness as red ... every head that faces him shows its lit lamp") signal.colors: amber and green as bright and as saturated as red (red is v265's, kept); cone: a lamp is gone only edge-on [cosines] -- every head whose lens face he can see shows it whole; oblique / obliqueBy: seen from the side the disc narrows as the lens does, never under `oblique` of its width, whole from obliqueBy[1] (so the head he faces is v265's disc, pixel for pixel)
    // (v266) signal.airMin: the share of minPx kept when he is NOT in the driving seat -- from the air a disc held bigger than its head is a ball floating over the street; there it is its own size, on its head
    marker: { lift: 0.8 },                // (v266) the game's own markers (the toy yard's rings, rainbow and paint clouds) keep their colour at dusk: lit by this share of it, never fallen
    signal: { on: true, colors: { red: 0xff2218, amber: 0xffb018, green: 0x18ff60 }, disc: 1.04, edge: 0.66, halo: 0.3, minPx: 0.017, airMin: 1, far: [240, 420], push: 0.75, back: 6, lens: 0, cone: [0.02, 0.10], oblique: 0.5, obliqueBy: [0.1, 0.9], order: 4, seatWhite: 0.45, fade: [0.05, 0.3], haloFade: [0.25, 0.5], haloGain: 0.4, seatEase: 0.04, seatLamps: 0.9, seatGlass: 0.9, seatWin: 1 },   // seatEase: the driving seat's share, a frame; seatLamps: a red or green lamp that is no signal gives up this much from the seat;   // lens: the lens sphere's own colour times this (dark glass)
    signalAmber: 1.12,                    // the amber glow's own gain at dusk (its mean stood a hair under the day's, upright)
    signalGlow: 2.1,                      // a lit signal lamp's glow, this many times the day's size at dusk
    // the land falls into dusk (lookDuskFall): each kind's colour goes this share of the way to `col` at its own
    // lightness times `gain` (the runway's paint and every lamp are unlit materials: they never ask)
    // (v266) `late`: the land falls by the dusk's share to this power -- half-way between California's light and New
    // York's the sky is still mostly blue, and the land must still be mostly green (it had lost all of it there: 1 is
    // v265's straight line; at the dusk itself nothing changes)
    fall: { col: 0x4c5290, gain: 3.0, ground: 0.75, trees: 0.8, houses: 0.6, airfield: 0.75, late: 2.2,
            // whatever else stands on an airfield (set-pieces' sheds and toys) falls `clutter` of the way: inside clutterBox [x half-width, z half-length] of a runway, asked every clutterEvery frames
            clutter: 0.6, clutterBox: [700, 1000], clutterEvery: 240,
            // the airfield's lamps on the ground: beside the runway's edge (edgeOut m outside it, edgeR wide, edgeK strong), under the apron masts (apronIn m toward the terminal,
            // apronR wide, apronK strong, `ripple`: how much darker between two masts); the lit ground is its own colour (+ floor) times col x gain
            pools: { edgeOut: 4, edgeR: 18, edgeK: 0, apronIn: 30, apronR: 62, apronK: 1.0, ripple: 0.3, col: 0xffd8a2, gain: 3.2, floor: 0.05 },   // (edgeK 0: a lit strip beside the runway took 19 off the runway-against-grass contrast, and the runway wins)
            // the terminal's lit windows: one every `every` m for `half` m either way along its glass (x from the runway's line, y), `dark` of them unlit, a share cool; the tower's cab
            windows: { x: 210, y: 8, half: 105, every: 9, dark: 0.3, coolShare: 0.12, warm: 0xffcf8a, cool: 0xa8c8ff, size: 5.0, cab: 0xd8ffe8, cabSize: 6 } },
    ground: 0xd486b4,                     // the terrain's own colours times this at dusk: grass goes to a dull olive-violet, sand to rose
    oldWindows: 0.95,                     // the landmarks' own window quads (landmarks.js), this opaque at dusk
    // the draw count is the budget on his iPad (the parent, 2026-12-14): a lit mesh under `px` pixels across (of a
    // 768-high picture) is not drawn (lookDuskCull): back at px*back; never a material glowing over `glow`; a share
    // `per` of the list a frame, the list rebuilt every `rescan` frames; `layer`: the layer no camera looks at
    // the bench's row (lookDuskBench, for `?bench=1&look=new`): the pixel ratio his iPad draws at; `evening` s into the
    // evening (the windows on); the path: x, `from` m short of the first bridge (z if the bridge is not found), `up` m
    // over the water, heading, m/s
    bench: { pixelRatio: 2, evening: 120, path: { x: -560, z: 4850, from: 700, up: 27, heading: 0.05, speed: 28 } },
    // THE DUSK'S SOLIDS (lookdusksolids.js): `tile` m: each tile of the world's dusk solids is a region of the registry;
    // `cell` m: the grid the alarm sweeps for rods; `warnPad` m past his own radius; a post's, a mast's and a hanger's
    // radius; `postPad`: a street post trims the ball the registry asks with (his car is 1.9 m wide, as for a parked
    // car's flank); each boat's boxes in her own metres: [from y, to y, half beam, from z, to z]
    solid: { tile: 600, cell: 48, warnPad: 1.5, postR: 0.2, postPad: -1.8, mastR: 0.4, hangerR: 0.25,
             ferry: [[-0.8, 5.0, 4.7, -21, 15.2], [5.0, 12.8, 3.3, -7.2, 6.2]], tug: [[-0.6, 2.4, 2.7, -9.8, 7.2], [1.95, 9.1, 1.85, -4.2, 2.1]],
             // (v266) pass: the kinds that are drawn and NOT solid (the parent: thin decorations pass through for now -- a bang on a lamp post is worse than none). Piers, stonework, truss, roof tanks, pergolas, planters and the two boats stay solid.
             // (the review, 2026-12-15: the bridges' piers and their feet too -- they were not solid before v266, and a speedboat put back after the first one banged again 2.6 s on in open water, not understood: QUEUE "piers solid again")
             pass: ["cable", "hanger", "mast", "mastArm", "streetPost", "streetArm", "landPost", "shorePost", "quayPost", "escape", "pier", "pierFoot"],
             safeR: 45, safeStep: 5, safeMax: 240, safeBody: 9,   // (v266) up by safeStep (only as far as needed) while a DUSK solid is within safeR or on the way on; safeBody: the lifted place itself is this clear of everything
             safeT: 6, safeGap: 10, safePathR: 14 },   // (v265) the way on from a put-back: clear for safeT s at cruise, a ball of safePathR every safeGap m
    // (v266) WHERE HE DRIVES IS HIS (lookDuskOnRoad, lookdusksolids.js): nothing the dusk stands on the ground may be
    // within a way's half width and this many m -- `road` the motorway, its spurs and the cities' ramps and links;
    // `street` a city street (its own lamps stand `street.inset` outside the kerb); `track` beyond a race's kerb (the
    // run-off); `field` round a runway, a taxiway and its connectors. `cell` m: the index's grid.
    clear: { road: 8, street: 1, track: 16, field: 12, cell: 80 },
    cull: { on: true, px: 6, far: [250, 1100, 2.2], pxUnlit: 2.5, back: 1.3, glow: 0.3, per: 0.25, rescan: 240, instMoves: 6, instPad: 1.05, aimR: 1800, moved: 0.25 },   // (v266) moved: a thing that has moved this many m since the cull first saw it is not scenery (never held within aimR)   // pxUnlit: an unlit mesh (a lamp's bulb) under this; an instanced field outside the picture is not drawn (instPad: its sphere, padded), one that has moved more than instMoves times is left alone
    pixelRatio: 2,                        // sharper for free (the parent: pixels are nearly free on his iPad): the cap under the param (TUNE.maxPixelRatio by day)
    veh: { lift: 0.84 },
    post: { shaft: 0x596078 },            // (v265) every post's and mast's own light at dusk (lookDuskPostMat): a pale shaft, never an invisible wall
    cabin: { lift: 0.3, floor: 0x1c1e30 }, // (v265) the car's cabin from the seat (lookDuskCabin): lit by this share of its own colours, over a floor nothing in it is darker than
    // the shadow under him (lookDuskBlob): a dark disc `lift` m over the ground or sea beneath him; its radius his
    // vehicle's own (at least rMin) times `scale`, growing by `grow` a metre of height up to `fade` m; its darkness
    // `op` up to `strong` m over the ground, then dying by e every `len` m, not drawn under `gone` (v265)
    blob: { on: true, solids: true, under: 0.6, runway: 0.3, span: 0.8, lift: 0.3, wheels: 0.8, rMin: 3, scale: 1.25, grow: 0.012, fade: 160, op: 0.96, strong: 6, len: 18, gone: 0.02, offset: [-2, -6] },   // offset: its polygon offset [factor, units], really applied (v265)
    // his own lamps (lookDuskHisLamps): a plane's navigation lights (red left, green right, white tail; `wingY`: how far
    // up its box the wingtips are); a car's headlamps, their pool `throw` m ahead, its tail lamps (colour, size in m)
    his: { nav: { port: 0xff3028, star: 0x30ff70, tail: 0xffffff, tailSize: 0, size: 1.0, wingY: 0.5 },
           car: { head: 0xfff2d0, headSize: 1.5, pool: 0x7a6a48, poolSize: 15, throw: 8, tail: 0xff2010, tailSize: 1.2 } },
    // (lookDuskTrafficStep: each driving car's headlamp glow `y` m up at its nose, the pool `throw` m ahead, the tail's red)
    traffic: { lamps: 2.4, head: 0xfff0d0, headSize: 5.6, half: 0.68, pool: 0x8a7858, poolSize: 24, tail: 0xa81c14, tailSize: 2.6, y: 0.75, throw: 7 },              // the traffic's own head and tail lamps, this much brighter at dusk (vehiclekit.js's glow)                  // his vehicle's own colours, glowing by this share at dusk (lookDuskVehicle)
    // the city's windows (lookdusk.js lookDuskCityGLSL): `home` the share of a house's windows lit; an office tower
    // lights by the floor -- `floors` of them on, a lit floor `floorOn` of its bays, a dark one `floorOff`; `shop` the
    // shopfronts; `coolFloors` of the lit office floors are a cool white; `tv_share` of the homes' lit windows are a
    // television's blue; `vary`: each pane's own brightness [floor, span]; `glow`: how bright a lit pane is.
    // Unlit glass mirrors the sky at its bearing: `mirror` its share, towers `towerMirror` times that, `mirrorPaint`
    // how much of it is painted into the pane; `mirrorH`: the mirrored height squeezed toward the horizon (the band is
    // low: a pane looking level at it shows it); `faceBias`: how much the wall's own facing counts over the eye's angle.
    // `canyon`: a wall's light at the pavement, and the height (m) over which it comes back to full.
    win: { home: 0.38, floors: 0.5, floorOn: 0.64, floorOff: 0.17, shop: 0.92, coolFloors: 0.3, tv_share: 0.1,
           warm: 0xffd58a, amber: 0xffc47c, coolWhite: 0xdfeaff, tv: 0x6aa8ff, vary: [0.38, 0.8], busy: [0.35, 1.5], floorDim: [0.55, 0.6], glow: 1.0,   // busy: a building's lit share times this, by its hash; floorDim: a lit office floor's own brightness
          
           mirror: 0.95, towerMirror: 1.5, mirrorPaint: 0.7, mirrorH: 0.5, faceBias: 1.5, canyon: [0.38, 30],
           // close up: a tower bay's mullion (half-width, in bays of 1.5 m) and transom [height up the floor, half-thickness], how dark;
           // a lit room's brightness from sill to head; a house's blind [share of windows, how far down at most, how much it dims]
           spill: 0x5a3c22, spillH: 6,   // the street lamps' light on the foot of a wall: its colour (times the wall's own) and the height it dies over (m)
           mullion: 0.035, transom: [0.66, 0.02], mullionDark: 0.4, spandrel: [0.2, 0.5], lobby: [0.7, 1.15],   // spandrel: [the share of a floor under its glass, how dark]; lobby: [the share of towers with a lit ground floor, how bright]
           room: [0.6, 1.12], blind: [0.45, 0.6, 0.5],
           // the room behind a lit pane, close up: a home's and an office floor's [width, depth] m; how bright the back
           // wall, the dark thing against it, a side wall, the floor, the ceiling [base, its lamp]; `deep`: at the back
           // wall; `curtains` of homes are drawn: [base, fold] brightness, a fold every `fold` m
           inside: { home: [3.4, 4.2], office: [24, 12], back: 0.95, thing: 0.5, side: 0.85, floor: 0.58, ceiling: [0.85, 0.7], deep: 0.78,
                     curtains: 0.3, curtain: [0.72, 0.13], fold: 0.3, glowNear: 1.0, officeFloor: [1.15, -0.3] },
           eve: [0.62, 150],          // the windows come on: this share of them lit when the game opens, all of them this many seconds later
           dark: [0.62, 0.7, 0.55],
           glassCanyon: [0.45, 55, 0.5] },   // dark glass low in a street: the sky in it down to this share at the pavement, back to all of it this many m up; how bright a window opposite shows in it // a dark pane close up: the sky in it [at the sill, more at the head], how dark the sash's meeting rail   // glowNear: a near pane glows this share (it is a room now, not a lamp)
  },
  // (v263) the frame's cheap wins (perf.js): nothing he sees changes. `batch`: still meshes on one parent with one plain
  // material are drawn as one (after `stableFrames` renders without moving; at least `minBatch` of them; the meshes
  // within `cell` metres of the first; at most `maxBuild` batches made per render; a batch the game disturbed re-forms
  // after `cooldownFrames`; one whose parent has been out of the scene `awayFrames` renders is dropped); the originals
  // stay where they are and say no to the draw alone. The scene is looked over `scanStep` objects a render. `seed`: the private
  // stream its three.js objects draw. `warnOneWalk`: the crash warning's "structure ahead" asks the registry once for
  // its five points, not five times (flight.js).
  perf: { on: true, batch: true, warnOneWalk: true, cell: 1024, stableFrames: 90, minBatch: 2, maxBuild: 8, cooldownFrames: 600, awayFrames: 120, scanStep: 120, seed: 0x9E3779B1 },

  // (v248) ?look=new, the art sprint's slice (look.js): step 1, no log depth. Near/far per phase -- near is nearFrac of
  // the camera's distance to his vehicle, held in [min, max] -- and the far sky's own pass (backLayer, back.near/far).
  look: {
    backLayer: 5,
    back: { near: 10, far: 40000 },       // the sky dome (3000), the sun (2400), the Moon and Mars (to ~13 km)
    spaceAt: 0.3,                         // state.spaceF above this: space (the old far plane's own switch)
    groundAgl: 120,                       // the camera below this over the ground or sea: ground, else flight
    bodyNear: 2000,                       // within this of a body's surface, the body is the world's (he lands on it)
    ground: { near: [0.6, 2.5], nearFrac: 0.25, far: 4000 },
    flight: { near: [0.6, 6], nearFrac: 0.25, far: 6000 },
    space:  { near: [0.6, 0.6], nearFrac: 0, far: 6000 },
    body:   { near: [0.6, 0.6], nearFrac: 0, far: 6000 },
    // (v249) step 2, the sky (look.js lookSky): a three-colour dome and the sun's glow in it, per time of day (the
    // sky button's night mood: nightF 0 day, 0.5 dusk, 1 night). The fog always takes `hor`; its distances are today's.
    sky: {
      on: true,                               // false: today's sky under the param (look_checks LK6)
      day:   { top: 0x2c7bd4, mid: 0x74b3ec, hor: 0xd6ecf8, glow: 0xfff0d2, glowWide: 0.30, glowTight: 0.55 },
      dusk:  { top: 0x1d1a52, mid: 0x4d3a8a, hor: 0x7e68a8, glow: 0xff9a5c, glowWide: 0.0, glowTight: 0.0 },   // (v263, lookdusk.js) ten minutes after sunset: deep violet overhead, a violet haze at the horizon (the fog's colour); the hot band is TUNE.dusk.band's
      night: { top: 0x05080f, mid: 0x0f1733, hor: 0x1f2a4f, glow: 0x000000, glowWide: 0, glowTight: 0 },
      exponent: 0.55,                         // the gradient's curve: pow of the height above the horizon (sin)
      midAt: 0.30,                            // ... where the middle band sits along it (0 the horizon, 1 the top)
      band: 0.02,                             // the horizon's colour held flat this far above the line (sin; ~1.1 deg)
      glowExp: [7, 90],                       // the glow's spread: wide and tight (pow of the cosine to the sun)
      // space: the horizon to a thin bright rim until spaceF `rimUntil`, then to space's own; the curve tighter; the
      // glow this share of the day's
      space: { rim: 0x6aa6e8, hor: 0x0b1024, top: 0x04050d, rimUntil: 0.6, exponent: 0.38, glow: 0.45 },
      // (v254) the seam: the curve eased in over its first `soft` above the band (sin; 0 is v249's hard edge), and
      // the stars faded in between these heights (sin; [0, 0] is v250's stars, cut at the bottom of their shell)
      soft: 0.12,
      starFade: [0.02, 0.22],
    },
    // (v254) step 3, one lighting rig (look.js lookLight): the game's sun and hemisphere fill, per time of day, on
    // Earth. sun/sunI/elev/az the key (colour, intensity, height and bearing in deg: day's is the game's own 133, so its
    // shadows still fall across the runway; dusk and night swing it round to his right at the take-off, so the low
    // sun lights the faces of his plane he sees and its glow sits off the runway's line); sky/ground/hemiI the fill (above,
    // below, intensity). Rain and snow still dim it by their own SKY_MOODS. on false: today's lights under the param.
    light: {
      on: true,
      day:   { sun: 0xfff1d4, sunI: 1.02, elev: 44, az: 133, sky: 0xbfd9ff, ground: 0x6f8f57, hemiI: 0.50 },   // the game's own day (a warmer ground cost the runway some contrast on the approach)
      // dusk: a golden key, low (20 deg) and strong: a flat face takes sin 20 deg of it, so the ground stays near the
      // day's light, while the faces of his plane, car and boat turned to it read at least as well as by day (LK15).
      // Its bearing (80) puts it at his right, off the take-off's line, behind and beside the chase camera's view
      dusk:  { sun: 0xff8a4a, sunI: 0.6, elev: 8, az: 200, sky: 0x7458c0, ground: 0x4a3050, hemiI: 0.62 },   // (v263) the sun is down: the key is the afterglow itself, low and orange from the west; the fill the violet sky
      night: { sun: 0x9db4ec, sunI: 0.45, elev: 50, az: 80, sky: 0x5468a8, ground: 0x2c3244, hemiI: 0.50 },
      // the junctions' signal glows this much bigger from dusk on (nightF 0.5 and up; eased in from day): against the
      // warm dusk horizon the day's size stood out less than by day (LK15)
      signalGlow: 1.3,
      runwayGlow: 1.4,                        // ... and the runways' edge-light glows (landmarks.js)
    },
  },
  vehicleColors: {
    prop:             ["#e0483e", "#f2f4f7"],
    helicopter:       ["#20a39e", "#f2f4f7"],
    car:              ["#4a4f55", "#c9ced6"],   // stealth grey; no badge, no wordmark
    cybertruck:       ["#8a93a0", "#c9ced6"],   // v146: brushed steel; no badge, no wordmark
    corvette:         ["#e0483e", "#1f2328"],   // v159: torch red and black trim; no badge, no wordmark
    monster:          ["#2b6fd1", "#ffd23e"],   // the set-piece truck's blue and yellow
    sled:             ["#e0483e", "#ffd23e"],   // the set-piece sled's red and yellow
    hero:             ["#ff7a1a", "#20a39e"],   // (v276) Captain Kite's orange and teal
    crane:            ["#ffd23e", "#1f2328"],   // the crane's yellow and its ball's black
    rocket:           ["#b8bec9", "#d71920"],
    starship:         ["#c9ced6", "#1f2328"],
    heavy:            ["#f2f4f7", "#e0483e"],
    shuttle:          ["#f2f4f7", "#e07a2e"],   // v235: the orbiter's white and the tank's orange
    airlinerDelta:    ["#0b4ea2", "#d0342c"],
    airlinerEmirates: ["#c9a227", "#d71920"],
    fighter:          ["#6b7280", "#e0483e"],
    speedboat:        ["#f2f4f7", "#e0483e"],
    yacht:            ["#f2f4f7", "#d9c27e"]
  }
};

const DEG = Math.PI / 180;
