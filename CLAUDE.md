# Little Pilot — working rules

## How we work (the parent, 2026-12-16; these override anything below)

1. **Results in his game are the measure.** Every report opens with what he can now do or see
   that he couldn't before. If the answer is nothing, say so in the first line.
2. **Spend on building, not watching.** No check-ins every 30 minutes on your own jobs, and no
   supervisor sitting idle while a builder waits on a test. Use subagents and parallel work where
   they genuinely make the build faster or better.
3. **Ship in days, not weeks.** A visible change goes into his game as soon as it works and breaks
   nothing. Polish happens afterwards, in the game, not behind a hidden switch.
4. **Testing guards against crashes, getting stuck, an unwarned bang and breaking the kid rules.**
   It does not hold up looks or polish. The nightly guards the rest and rolls back by itself.
5. **Anything that will take more than half a day:** tell the parent first, in two lines, what he
   gets and roughly how long.

A no-reading, no-failing flying game for a 4-year-old. The goal: his requests reach the iPad
fast, feel deep and real, and never break in front of him. `README.md` says what it is,
`CHANGELOG.md` what shipped, `QUEUE.md` what is next, `PLAYTEST.md` what he did. How a feature
works lives in the **WORKING RULES** comment atop its file: read it before changing the file.

## The kid rules (never break)

- **Zero text** in the UI: icons, silhouettes, numerals for counts only. The parent's exceptions:
  the altimeter's digits (v138); a spoken voice is allowed and wanted (2026-12-12, `VOICE.md`).
- **Nothing living is shot, hit or destroyed.** Whatever explodes is a machine. Living things
  appear only where nothing can happen to them (`noSolid`/`noShatter`). The parent's exception
  (2026-12-24): cartoon robbers can be caught and jailed, never hurt.
- **Nothing is taken away**: no score, timers, unlocks or failure. A crash bangs and reassembles
  free *where it happened*, and every reward re-arms. The parent's exceptions: a race has a real
  finishing order and he can come last (v164). A race has power-ups, one big item button, and
  spin-outs of about 1 s that are never a bang (v187). A shortcut may stay shut until the last lap
  (v194). All of it is original: nothing taken from another game.
- **Pointing, not timing.** Every control is "aim at it". Assists make coasting in work, and they
  may weaken slowly. **Drag up = nose up**, never inverted. On a surface vehicle the drag is its
  burst; on the yacht it is the horn.
- **Never stuck, never an unannounced bang.** Everything has a way out. A held finger never bangs
  on a road.
- **A turn is a deliberate act**: only a full steer held through the approach turns him. A light
  touch or no touch goes straight on (`car.js`, `streets.js`).
- **Flight feel is tuned with him**: don't retune it. **The picker always opens on the vehicles**;
  a relaunch restores vehicle, direction and destination.
- **Readability beats realism**: an effect that hides what he needs to see goes. No
  post-processing, no weather button; textures are detail, never colour (`art.js`).
- **Set-pieces**: a giant obvious thing → one aim or pulsing control → wind-up → payoff → free
  reset. One hero effect and at most one new button each.
- **Shuttle acts** (the parent, 2026-12-09): each act is brisk, about 2 minutes, with no held pull
  over about 5 s and no passive wait over 4 s. His drag never turns the ship, and the camera never
  moves under his finger.
- **Dad mode** (`dadmode.js`, `valley.js`) is the parent's: behind a code, exempt from these rules
  inside it, and nothing of it appears outside it.

## How to ship (the parent, 2026-12-11)

1. **Pick** the top of `QUEUE.md`; his requests come first. Write a one-line prediction in
   `PLAYTEST.md`.
2. **Build** with one subagent, check first. Every number goes in `TUNE`. Work on `cockpit-3d`.
   Bump `CACHE_NAME` in `cockpit/sw.js` and write the `CHANGELOG.md` paragraph.
3. **Gate**: `node scripts/gate.js` (one second; the Stop hook), then `node scripts/gate.js --run`: the
   mapped modules' FAST tier, parallel (`harness_tiers.js`; slow, noisy and unplayed: nightly). It guards
   crashes, stuck, unwarned bangs and the kid rules; a red on looks or polish does not hold a release.
4. **One review round**: `law-reviewer` on the diff and `render-critic` on renders, together, iPad
   only (1024x768 and 820x1180). A finding **blocks only** if it is a crash or throw, a way to get
   stuck, visible text, a bang with no warning, something that hides his vehicle, or a thing he
   must touch hidden or unreachable (2026-12-12). Everything else is `QUEUE.md` polish; it ships.
5. **Ship**: push `cockpit-3d`, merge `--no-ff` into `main`, push, then
   `ssh root@138.197.80.104 'cd /root/flightsim && bash deploy/deploy.sh'`
   (`--rollback` undoes it). The iPad picks it up next launch.
6. **Nightly** (`scripts/nightly.sh`, run by launchd at 02:00): the full harness and the race sweep
   on `main`; the verdict is in `evidence/nightly/LATEST`, read first every session. FAIL (a red in his game):
   that day's deploy is rolled back; fixing it is the first job. INCOMPLETE (modules never ran) and anything
   behind a hidden switch (`harness_hidden.js`: INFO; what dad mode leaves after exit counts): no rollback.

- **Phones**: no phone viewports in renders, reviews or new checks. He plays on the iPad. That
  changes only if the parent says he uses a phone.
- **Ask the parent only real design questions**, in one batch at a time. Decide everything else
  and say what you decided in the report.
- The main session builds or briefs builders, whichever is faster; it never sits idle waiting on a
  builder's test. Parallel subagents where they make the build faster or better.
- A refactor changes no behaviour: same check names pass, `scripts/stream_compare.js` SAME.

## Running things

- Harness: `CHROME_HEADLESS_SHELL=… NODE_PATH=… node scripts/headless_test.js > file 2>&1`
  (the FULL tier, nightly; paths in memory). One module: `node scripts/run_module.js <name>`.
- Long runs in the background, output to a file. One browser job at a time: `scripts/testlock.js`.
- Game code never times off `performance.now()` (the harness stubs rAF). A check that passes
  alone but fails in the full run is a harness bug: something carried over on the page.

## Architecture that bites everywhere

- Classic scripts share **one global scope**, loaded in `index.html` order. A new file under
  `cockpit/js/` needs its script tag in the right place, an entry in `ASSETS` in `sw.js`, and a
  `CACHE_NAME` bump.
- **One owner each**: every button in `buttons.js`; every solid in `solids.js`, which every
  vehicle asks; every vehicle a row in `vehicles.js` (ask `vehParked()`/`vehSolid()`, not phase).
- **Water is `terrainEff(x,z) < seaLevelAt(x,z)`** and nothing else. Colours snap to `TUNE.palette`.
- **The random stream is shared**: three.js draws `Math.random` for object ids. A builder that
  makes different meshes uses its own stream (`vkQuiet`), or traffic moves.

## Where things live

| file | what it owns |
|---|---|
| `tune.js` | every gameplay number |
| `flight.js` `main.js` | the plane and the frame loop / rAF and `window.__lp` |
| `vehicles.js` `buttons.js` `speed.js` `eventpool.js` `engines.js` | the vehicle contract / buttons / speed steps / event pools / engine sound |
| `solids.js` `terrain.js` `scene.js` `sky.js` `scenery.js` `landmarks.js` `art.js` | solids, ground and sea, lights, sky, scenery, airports, textures |
| `highway.js` `car.js` `corvette.js` `lights.js` `police.js` `streets.js` `vehiclekit.js` | the motorway, the cars, junctions, the chase, the cities' streets, traffic shapes |
| `citydata.js` `city.js` `london.js` | the generated cities (`scripts/city/`) and London |
| `rocket.js` `heavy.js` `station.js` `shuttle.js` `shuttlemission.js` `missionkit.js` | rockets, the station, the shuttle and its acts on the shared mission kit |
| `race.js` `raceitems.js` `raceevents.js` `track.js` | the races, power-ups, track events, the toy track |
| `harbor.js` `lock.js` `boat.js` `yacht.js` `seaevents.js` | the port, the boats, events at sea |
| `setpieces.js` and the set-piece files | demolition, crane, sled, fireworks, monster truck, Mars, toys; `hero.js`: Captain Kite; `doublecatch.js` `doublecatch2.js`: the Starship's catch |
| `input.js` `hud.js` `audio.js` `models.js` `explosion.js` `collision.js` | touch and the picker, HUD, sound, GLB bodies, bangs and restores |
| `dadmode.js` `dadair.js` `valley.js` `dad_*.js` | dad mode |
