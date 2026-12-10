# Little Pilot — working rules

A no-reading, no-failing flying game for a 4-year-old. `README.md` says what it is;
`CHANGELOG.md` says what shipped. This is the rules, the map and the ship checklist.
Per-feature detail lives in a **WORKING RULES** comment atop the file it concerns.

## Design rules (never break these)

- **Zero text** in the UI — icons, silhouettes and numerals only, harness-audited; numerals
  are for the wind-up counter, not for state.
  One exception, the parent's call (v138): the altimeter's digits on the right dial (`#altDigits`) are allowed.
- **Nothing living gets shot, hit or destroyed.** Anything that explodes or shatters is a
  machine — that is why the target flocks are paper planes, and why the police officer never
  leaves his car. Living things are fine where nothing can happen to them (the astronaut;
  the birds, gulls and whale, which carry `noSolid`/`noShatter`).
- **Nothing is ever taken away**: no score, timers, unlocks or failure. A crash explodes
  and reassembles free, *where it happened*; every reward re-arms.
  One exception, the parent's call (v164): in a race (`race.js`) he can lose -- a real
  finishing order, and he can come last. Nothing else goes: no score kept, nothing saved, nothing locked.
  And the parent's call (v187): a race has power-ups -- he steers through a glowing box to
  grab one, and ONE big pulsing item button, showing the item's picture, uses it. That
  button is the approved exception to "at most one new button"; rivals' items may spin him
  out (about 1 s, never a bang, never stuck). All original: no names, characters, logos or
  item designs from any other game. And (v194) the parent's: a shortcut may stay shut until the last lap.
- **Pointing, not timing**: every control is "aim at it"; assists exist so *coasting in*
  works. **Drag up = nose up**, never inverted; on a surface vehicle it is that vehicle's
  burst, except the yacht, where it is the horn.
- **The picker always opens on the vehicles**, never the rocket's destination screen (the
  way back sits underneath it). A relaunch restores vehicle, direction and destination.
- **Flight feel is tuned with the kid**: don't retune it; assists may weaken slowly.
- **A turn is a deliberate act, never a drift — one rule, everywhere he drives** (`car.js`,
  `streets.js`). Hands-off or a light touch goes straight through every junction, always. A
  turn happens only on a FULL steer (`TUNE.car.fullSteer`, 70% of the drag range) HELD
  through the approach (`TUNE.city.approach`) while he is on the line of his street; anything
  less is lane-keep, straight on. Nothing latches and nothing is remembered between
  junctions: release is straight (a lift shorter than `TUNE.car.liftGrace` is not a
  release, and the finger that lands again has `relatchFor` to find its drag — it lands
  at the middle of a new one). The same rule takes a motorway exit and a city ramp — full right held on the
  painted approach until the ramp is his. A turn commits only once he is at the junction.
  **A turn done is spent** (`car.spent`): the full steer that took a corner, an exit or a
  ramp holds him on the new road while the finger stays put — it reads as hands-off and is
  nobody's choice of the next junction — until he lifts (longer than `liftGrace`) or the
  stick comes back under `TUNE.car.centreBelow`. The next turn is a fresh full steer.
- **The corner assist is a carve-out, stated here, not a bend.** At cruise the car turns on a
  77 m circle and a street is 14 m wide, so a block corner is only makeable slowly. The
  assist is SPEED-ONLY and NEVER decides the turn: once his held turn (or the road ending
  ahead of a hands-off finger) has chosen the street, it sheds speed to the corner and gives
  it back on exit, and lane-keep follows the corner's curve. On a city ramp a speed-only ramp
  assist holds him under what its bends allow (`TUNE.city.ramp.safe*`). Point at a building
  halfway along a block and nothing saves him. Every strength is `TUNE.city.*`, to be
  weakened as he improves. (v199) So is Tower Bridge's gate: shut, it holds him speed-only to a stop at it (`ldGateCap`) -- never a bang, never trapped. **Otherwise the city feels like the motorway, only slower**:
  same steer rate, deadzone, lookahead and lane-keep law on a straight street
  (`scripts/feel_compare.js` measures the same inputs on both).
- **Off every road, the road in front of him** (`carRejoinTarget`): the pull-back aims at the
  nearest road inside a cone off his nose — a city street ahead beats the motorway behind —
  and eases him there; with nothing ahead, the nearest road, as before. **A bang comes back on
  the road he was on, where it happened** (`carReassemble`, `stReassembleAt`): the street, the
  ramp, the boulevard, the carriageway — or, off every road, the spot itself, backed off the
  wall. Never some other road because it was the nearest.
- **Readability beats realism** — an effect that hides something he needs to see goes.
- **Dad mode is the parent's** (`dadmode.js`; its valley, `valley.js`, is his too): behind a code, exempt from
  every kid rule inside it by the parent's decision, and **nothing of it may appear outside it**.

## The vehicle contract

`vehicles.js` says, for whatever he is in: how it updates, where its cameras sit, whether it
is **parked** or **solid**, and where it comes back from a bang. `vehKind()` resolves the
MODE, not the picker card, in the one safe order — modes first, `bigBoat` before `boat`.
**Add a vehicle by adding a row.**

**Ask the vehicle, and ask the phase LAST.** Every surface vehicle writes
`phase = "TAXI"` each frame to mean "not flying"; reading that instead has cost three bugs.
`vehParked()` and `vehSolid()` are the honest forms. `state.js`'s header says what each
shared field means per vehicle; `state_semantics_checks.js` enforces what it can.

`scripts/vehicle_baseline.json` pins 176 numbers across 12 vehicles; regenerate **only** for a stated behaviour change.

## Architecture (these bite)

- Classic scripts in **one global scope**, `index.html` order (the gate keeps one owner per
  name). A top-level `const`/`let` used *at load time* must come from an earlier file.
- **Every button is declared once in `buttons.js`** — slot and `when()` — computed from
  scratch each frame; `btnSlotClashes()` and `btnObstructions()` say when two share a slot.
- Set-pieces run one loop: giant obvious thing → one aim or pulsing control → wind-up →
  payoff → free reset. **No unannounced bangs.** One hero effect and at most one new button
  each, machines only.
- **Events are pools with a policy** (`eventpool.js`), three rules machine-checked: never
  required, never blocking, never takes anything away. A pool says whether it holds events
  or paint — the police liveries borrow the draw only. One exception, the parent's
  (2026-11-13): the giant robot (`titan.js`) is a pool event AND solid in the one registry,
  a wall only while it stands and only where a wall blocks nothing (deep sea, outside every
  corridor, clear of the ships' water).
- **Signals** (`lights.js`): a crossroads per spur and every ~1.5 km of motorway, sited by
  measuring the ground, cross traffic queuing, amber blinking before red. **Lane-keep never
  brakes for one** — stopping is the one choice out there that is his. Traffic stops at a
  red *except* where it would become a wall in front of him: a held finger crosses the
  country without a bang, and that guarantee outranks the queue.
- **The motorway has ONE measure**: `s` is metres along it, what `hwyNearest` answers and
  what `hwySampleAt` takes — looked up by each sample's own `s`, never `i * HW.step` (the
  samples are only nearly `step` apart: dividing made a second measure 14 m out).
- **A held finger never bangs, at any speed step, either way** (`road_checks.js`). Traffic
  ahead in his lane YIELDS and always outruns him by `yieldMatch`: he is never slowed.
  Hands-off, lane-keep never takes an exit: a spur competes only once he has steered. At
  either END of the motorway it turns him round on to the other carriageway (`HW.endTurn`).
- **The assist is never BLENDED with his steering** — it yields on a timer and his command
  gets through whole. Blending let the road outvote him and, at a light steer, reverse him.
  Running a red starts the chase (`police.js`): rubber-banded, ducked under everything,
  ended by being caught, outrunning them, a long backstop or a fresh start (v214) — **never by crashing** — and
  taking nothing. The officer never leaves his seat; only the CARS ever crash.
- **Water is `terrainEff(x,z) < seaLevelAt(x,z)`, and nothing else** — one definition that
  takes a position; `lockLevelAt` is the only override. **Do not add a third answer.**
- The harbour is shaped in `terrain.js`, **in order**: dredge the basin, lay the spit, cut
  the mouth back through it. Then the lock: raise the rim, cut its two floors to *different*
  depths. Move a `TUNE.harbor`/`TUNE.lock` number and ground and structures move together.
- **ONE solids registry, and every vehicle asks it** (`solids.js`). Anything solid
  registers once (`solidAdd`/`addSolidBox`, or `solidBox3`, `solidCapsule`, `solidRamp`)
  with a `kind` from `SOLID_KINDS` and the classes it `blocks`; no vehicle keeps a list:
  they call `solidQuery` (or `solidCol`) with their radius from `TUNE.solid`. One law: over
  the vehicle's `crawl` a bang and a free reassembly where it happened, at or under it a
  shove, always sideways on the ground. `solidity_checks.js` drives every vehicle into every
  kind and prints the matrix. **A ramp is a surface driven up, never a trigger zone.**
  One exception, the parent's (2026-11-15): the robot's announced attacks (`titan.js`) bang
  him by their own distance test, never the registry, and its tail is off the registry for a swipe.
- **Roads cross only at a junction or on a bridge** (`roadCrossings`, streets.js): no
  route over a runway, taxiway, apron or another road at grade. A city's ramps clear EACH
  OTHER by `ramp.clear`, not only the motorway (`stRampConflict`). The cities' ramp specs
  are metres along the motorway, anchored to their junction (`anchorS`), so moving the
  road before them does not slide them.
- **The road owns a corridor, and in it everything is solid.** `TUNE.highway.clearHalf`
  keeps streamed scenery off the carriageway, spurs and ramps, and the railway too.
  `resolveSolidWalls` asks `vehSolid()`, **never a flight phase**. The bore's lining is
  solid on both sides and the roof.
- **A bore is a hole in the GROUND, not a pipe laid on it.** `hwyBoreCut` (from
  `terrainEff`) cuts the mountain to the road; `hwyBuildBore` lids the cut with what was
  removed, and stays silent until the surveyor has classified the route — cut first and
  nothing is ever low enough to be a tunnel. Twin bores: one tube wide enough for a divided
  road stands taller than the hill.
- **The cities are driven on a graph read off the layout** (`streets.js`): every block edge
  in `citydata.js` is a street centreline, avenues `avenueW` and streets `streetW` wide — both
  written by the generator. An edge is kept only if it is dry (the generator's 1.5 m margin)
  and clear of every solid; a stub left by a dropped edge is pruned, so the grid has no dead
  end (the turnarounds kept on purpose: New York's bridge deck, London's airport road). Hands-off goes straight on;
  where the road ends, `policy` is a value iteration toward the way out. City traffic keeps
  the motorway's promises three ways — behind him holds his speed, ahead of him in his lane
  outruns him, nothing enters a junction he will reach before it could clear — and under all
  three a net measured on the ground: nothing stays in front of him — and "ahead of him in
  his lane" means ahead on the ground too, or his tour hurries a car round the block into
  his back. A city signal's head stands on the FAR side, facing its traffic: from a city stop
  line the near side is behind the windscreen pillar.
- **The ways in and out** (`stBuildRamps`): per city a near way in (on the ground), a far way
  in that peels right and sweeps OVER the motorway, merging before the city on its street's
  own line, and one way out over the motorway into the carriageway for the other city. Laid
  in the motorway's (s, lat) frame, finished in the world where they meet a junction (the
  frame is metres off, 200 m out). Every ramp is one-way (`oneWay`), level at its ends, and
  stands `ramp.clear` over whatever it crosses. **A road he is not level with is not his
  road** (`ST.levelTol`/`levelCatch`): the planner, the spur pick, the traffic touch and the
  traffic that yields all ask his height first, or a flyover picks up the car beneath it.
- **Seeded traffic sees v125's random stream** (`vkQuiet`, `vehiclekit.js`): three.js draws
  `Math.random` for every object's id, so a builder that makes different meshes runs on its
  own stream (`VK_V125_DRAWS`, `ST_V125_LINK_DRAWS`). Change such a builder, keep the count.
- **The guardrail holds him at the road's edge, and only there** (`CAR.railReach`):
  unbounded, he was pushed 850 m from the square in New York on to the motorway.
- **A contextual button needs a RADIUS**, not just "parked and still". **A boat can never
  be stuck**: a beached hull widens its water search *and* times out — the search alone
  deadlocks against a quay. The harbour is the third place he can lose a session in, so its
  event pool grows as the space pool did.
- **The giant toy track is rail-locked** (`track.js`, `TUNE.track`): finger down is go,
  finger off coasts and rolls back, and nothing is ever stuck. Its forks are the city's turn
  rule (a full steer held through the approach, with the car's lift and relatch allowances).
  The way off is the exit lane off the start deck (a gantry with the motorway's icon), taken
  like every exit: a full steer held through the deck; hands-off stays on the track.
  He falls off in two ways only: short at a jump, or out of a loop he came into too slowly.
  Either way he comes back at the drop or booster that feeds it, so he has the speed to go
  again. The track is data: a graph of segments made of typed sections, each laid in the
  frame the last one ended in. Lengthen it by adding sections; a fork's branches (a held left
  is a third way) must end in the same place.
- **The speed steps are one control he learns once** (`speed.js`): same pair, same slot,
  every vehicle but the rocket and the shuttle (v235, the parent's) — the helicopter has three of its four slots spent, so it
  gets one cycling stepper. `TUNE.<vehicle>.speedSteps` scales what the model AIMS for and
  its cap, never the `speed / cruise` ratios behind sound and wake.
- **Wake stays out of the shot, and SIZE is what does it**: test whether its sphere
  crosses the sightline, not how high it climbs.
- The rocket's envelope (`landMax*`, `land*R`) says what counts as a landing; everything
  else crashes, free. Assists may stand him up, never rescue a dive. **Engines are two
  loops crossfaded** (`engines.js`) and sit UNDER the events — the rocket keeps its bass.
- **No post-processing stack, ever.** Glows are additive billboards on one shared texture;
  on an iPad a full-screen bloom costs more than all of them. No weather button either —
  the sky moods stay in code (`state.sky`). SSAO was priced and refused (`scripts/art_ssao.js`);
  ACES is a `TUNE.light.toneMap` switch, OFF: the palette is display-space.
- **Textures are detail, never colour** (`art.js`): a macro atlas and a detail atlas,
  each one texture array, box-mapped in the shader, each tile divided by its mean and
  multiplied onto the material's palette colour with the slot's contrast `gain`. **A tile
  repeats at a real-world size set once per slot** (`ART_LAYER_INFO`: asphalt 8 m, a facade
  four 3 m bays by four 3.5 m floors, grain at 1–2 m) — never a fraction of a mesh; the city
  generator bakes the same numbers. Paint is opt-in per material with `artPaint`/`artLam`, at
  the place that builds it — and **nothing he acts on is ever painted**: reticles, pad rings,
  catch lights, signal heads, fire, scoop water. Both atlases are `scripts/make_atlas.py`.
- **The cities are generated, not edited** (`city.js`): `scripts/city/site.js` surveys,
  Blender runs `scripts/city/build_city.py`, and out come both GLBs and `citydata.js`.
  The layout is JS so solids and spots register at load; a building is not solid until
  its mesh has arrived, so there is never an invisible wall.

## The map

| file | what it owns |
|---|---|
| `nozoom.js` | loads **first**; stops iOS Safari zooming |
| `art.js` | the texture atlas and `artPaint` (loads before `scene.js`; `artLoad()` runs at its end) |
| `citydata.js` `city.js` | the generated city layout / the two block cities, their LODs and draped streets |
| `tune.js` | every gameplay number |
| `solids.js` | the one solids registry: shapes, kinds, classes, `solidQuery`/`solidCol` (loads before `scenery.js`) |
| `terrain.js` `scene.js` `sky.js` `scenery.js` `landmarks.js` | world and sea, lighting and shadows, sun/haze/stars, `mergeBoxes`; streamed scenery; the airports and landmarks |
| `flight.js` `heli.js` | the plane model **and the frame loop** / the helicopter, ground *and* air |
| `vehicles.js` `buttons.js` `speed.js` `eventpool.js` `engines.js` | the vehicle contract / every button's slot and `when()` / speed steps / event pools and policies / the two-loop engine voice |
| `rocket.js` `recovery.js` `rover.js` `events.js` `heavy.js` `station.js` `shuttle.js` `shuttlemission.js` | rocket spine, droneship, buggy, per-launch event, the booster rocket he flies, inside the station, the space shuttle and its missions in orbit (the arm, the satellite) |
| `missionkit.js` | the shared mission kit: the step engine, the help ladder, the step strip, the rings, the sight, the ghost hand |
| `setpieces.js` `marsbase.js` `toyworld.js` `workshop.js` `toyfinish.js` `launchsite.js` `rocketsled.js` `sledride.js` `crane.js` `fireworksbarge.js` `monstertruck.js` `monster.js` | demolition, tower-catch, fire rig, carrier, Mars and its toys / the airport magnet yards, ramp and toy-fleet finish / the launch site, the rocket sled and riding it, the crane, the fireworks barge, the monster-truck arena and the truck he drives |
| `highway.js` `car.js` `corvette.js` `lights.js` `police.js` | the coast-to-coast road and its traffic / the SUV, Cybertruck and Corvette and lane-keep (the Corvette's booster and mirror apart) / the junctions / the chase |
| `streets.js` | the cities, driveable: the street graph, the corner assist, the links (the ways in and out with their gantries and painted lanes, New York's bridge, California's boulevard), city traffic, parking, the square (no people) |
| `vehiclekit.js` | the traffic's six low-poly shapes (and the police sedan): wheels spun in the shader, lamps lit per vertex, one instanced call per shape |
| `track.js` | the giant toy track: its typed sections, the rail, the forks, the net, the lift, its own exit |
| `london.js` | London across the sea (v197): its landmarks, Big Ben's clock and bong, the wheel, the crossing's ships, lighthouse and whale, its airport (`AIRPORTS[2]`: the per-airport builders stop at `AP_HOME`) and the globe; driven (v198): its grid on streets.js, every lane LEFT (`lo` < 0), the bridges and the airport road its links, the river's edge a rail; its river (v199): Tower Bridge opens for the tall ship and his boat, never under his car, and its gate holds him speed-only (`ldGateCap`); all on its own random stream, its solids a region. The ground is terrain.js's `ldShape`, the city the generator's `ldn` |
| `race.js` | the race: its tracks as typed sections (`TUNE.race.tracks`), the venue in the world, one speed model for every car, the podium |
| `raceitems.js` | the power-ups: rows of boxes, the one item button, the five items, spin-outs; every mesh pooled at load |
| `raceevents.js` | the track events (`TUNE.race.events`): announced, steered round, never a bang; built per track at load |
| `harbor.js` `lock.js` `boat.js` `yacht.js` `seaevents.js` | the Californian port and its lock / the speedboat and cannon, the yacht, eight things at sea |
| `eject.js` `ambient.js` `audio.js` `vehicle.js` `models.js` `main.js` | rescue / birds / the mix / models and camera feel / the GLB bodies / rAF loop and `window.__lp` |
| `input.js` `hud.js` `landing.js` `traffic.js` `explosion.js` `collision.js` | touch and the picker / the HUD's elements / landing rings / AIR traffic and missiles / debris / shattered pieces and their restore |
| `dadmode.js` `dadair.js` `valley.js` `dad_*.js` | dad mode, behind its code: the framework and Canyon Strike, its air model, its valley, five missions |

`TUNE.palette` is the canonical ~21 colours; everything snaps to one unless it is an
airliner livery or signal lamp. Flat shading is defaulted once atop `scene.js`, and
`mergeBoxes` merges static boxes per material. **Adding a file under `cockpit/js/`**: script
tag in `index.html` (right order), `ASSETS` in `sw.js`, bump `CACHE_NAME` (the gate checks).

## The loop

Every release passes five judges, cheapest first, none of them its author; `/cycle` runs
one turn, `/retro` closes it. At the start of every session, and after every release ships,
read QUEUE.md and start the top item.
The main session supervises: it plans each release, hands the building and the test runs
to subagents, reviews what comes back, and decides whether to ship. It writes game code
itself only when a subagent has failed twice.

**The stop rule** (the parent, 2026-11-13). You may merge and deploy unattended, any hour,
when the full loop passes; while QUEUE.md has items, go on to the next. Stop and report if:
the harness fails (unless it already fails on `main` and the next release fixes it); a
reviewer blocks three times; a change would alter how a vehicle feels; or a refactor step
cannot show the standing proof — same harness count and check names, stream SAME, vehicle
baseline and visual hashes unchanged. A refactor release changes no behaviour unless its
step says so.

1. **The gate** — `node scripts/gate.js` (a second, no browser). It is the Stop hook, so a
   turn cannot end on a failing one. **Fix the change, never the gate.** `--run` then runs
   the harness modules the changed files answer to.
2. **Fresh eyes** — `law-reviewer` on the diff, `render-critic` on the frames
   (`.claude/agents/`). Three rounds at most; a standing BLOCK is reported, not argued down.
3. **The full harness**, once, alone (below). 4. **The parent** looks at the renders when he
   can; under the stop rule a release does not wait for him.
5. **The boy.** `PLAYTEST.md` holds what he did; each release writes a prediction there and
   `/retro` scores it. The next thing to build is chosen from that file, not from ideas.

**A lesson becomes a check, not a sentence** (`/retro`): gate if a file can prove it, a
module if the running game can, the critic if a picture can, and a line here only if
nothing else can — paid for by cutting one.

## Testing habits

- **Before every city release, drive it with a noisy finger** (`scripts/noisy_drive.js`, by real touches; the harness dispatches the same touches in the page, shown frame-identical by `scripts/noisy_prove.js`): five minutes of driving at 60 Hz, every touch seen before its frame, portrait, driving seat, one finger wobbling, lifting and overshooting, through five held turns. Ship only on zero
  unintended or missed turns, zero bangs or touches, nothing off the road; run more seeds
  (`node scripts/noisy_drive.js 300 <seed>`) and **report the log, not the pass count**.
- **A check that passes alone and fails in the full run is a harness bug, not an
  intermittent**: something it depends on was carried in from what ran before it on the
  page (the random stream, an event's clock, a flag). Find it and reset it in the check. A module that THROWS is a bug, never load (v200).
- **Behaviour over existence, and deltas not totals** — a check reading
  `flags.boatCrashes` outright stayed green for two releases while the boat sailed through
  the container ship, on a 1 an earlier check left behind. And check the states he is
  really in: the slot check ran three viewports, all landscape.
- One page is reused and state carries: reset what you touch, or take a `newPage` — sparingly.
- It stubs rAF (only the *last* queued callback fires) and runs 12 sim-seconds in a sixth of
  a real one, so **game code must never time off `performance.now()`**.
- **Never A/B perf in blocks** — alternate samples, and report more than one run.
  `scripts/polish_check.js <tag>` times the heaviest scenes under **SwiftShader, not an
  iPad**: read `calls`/`tris` as the hardware proxy, `cpuMs` only as a bound.

## Ship checklist

1. Work on `cockpit-3d`, keep `main` deployable, **fetch first**.
2. Bump `CACHE_NAME` in `cockpit/sw.js` for any `cockpit/` change (root `sw.js` only when the
   root build changes) — the gate and `deploy.sh` refuse otherwise.
3. Harness green: `CHROME_HEADLESS_SHELL=… NODE_PATH=… node scripts/headless_test.js` (~50 min,
   prints the count): six shards on :8177-8182, then, ALONE, the checks that judge milliseconds
   (`SOLO`, `harness_shards.js`). Nothing else runs beside it; don't edit `cockpit/` while it
   runs. A race or track change also needs `scripts/race_sweep.js` (the gate demands it).
   **A background command, output to a file, its exit notifies you — never a waiter loop** (the
   gate and the `--bash` hook refuse one); keep a 30-minute fallback wake-up. `UPDATE_VISUAL` /
   `UPDATE_VEHICLE` regenerate the baselines; never hand-edit them.
4. **A check whose expected value you edited is re-run before ship** and passes: editing a number to match is not passing.
5. For anything visual, render it and **look at it** — the hashed scenes cover no boat, no HUD, no harbour.
6. Push `cockpit-3d`, merge `--no-ff` into `main`, push.
7. `ssh root@138.197.80.104 'cd /root/flightsim && bash deploy/deploy.sh'` (rollback:
   `deploy.sh --rollback`). Add a `CHANGELOG.md` paragraph. The iPad picks it up next launch.
