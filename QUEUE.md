# Queue — open items only, his requests first

Top to bottom is the order. When an item ships, delete it here; the CHANGELOG records it. Everything
before 2026-12-11 (done items, old notes Q-1 to Q-45) is archived at the end of `CHANGELOG.md`.

## Paused 2026-12-25 09:35 (the parent: nothing new until "pick it back up")

v292 is live and stays; "go back" means v286 (`deploy.sh --rollback`, tag `v286-live`). Nothing below is live.
- **v293, Kite's cat and balloon** (`missions-kite`, v292 merged in): built, reviewed (no blockers), voice recorded. On its last code
  kite_missions 72, kite_robbers 33, mission_row 24, hero 32, deck 7 all pass. Not run on it: rescue_parts, voice, leave_matrix, slot,
  frame_budget, heli/boat/truck_rescue, double_catch, the stream compare, the retaken pictures.
- **v294, people off a boat and the stuck train** (`missions-rescue`): built, not finished. The rule that the giant robot never attacks in a
  mission has not run in a browser; its stand-down is a draft (`scripts/titan_later.patch`); the 69 spoken lines (37 boat, 32 train) are not
  recorded; full tests, pictures and review still to do.
- **First, next time**: read `evidence/nightly/LATEST`; run v293's missing tests, then the fast tier; play its cat, its balloon and the radio
  button once in real time as he would (`scripts/play_real_time.js` on `missions-kite`, no Kite part in it yet); ship it, check the server,
  tell the parent. Then merge it into v294 and finish that.

## His requests

1. **The art sprint** (the whole brief is in `ART.md`).
   - The `?bench=1` measuring page shipped in v246; waiting on the parent's photo from the iPad.
     The base view already makes about 550 draw calls (ART.md's target: under 250).
   - Then the New York runway slice, in ART.md's ten steps, one commit each, with before and
     after pictures. It sits behind a hidden switch (`?look=new`), so his game is unchanged until the
     parent has seen it at day, dusk and night and said it is clearly better. Bloom (step 10)
     waits for the bench photo.
   - Step 1 (depth) shipped in v248. Notes for the later steps, all under `?look=new`:
     - the near plane in chase (up to 2.5 m on the ground, 6 m in flight) can cut open things
       close to the camera;
     - far is 6000 in space against the game's 18000: fog-free things between (the Earth's ball
       from high orbit, a far station) vanish;
     - the game's own far switch still runs, so there are two owners of far;
     - the back layer is set once, and a body's children are reset to layer 0;
     - render motion frames for flicker, the city's roofs close up, the sun behind a cloud, the
       climb into space, the orbit seat, and the other phases' near/far (a car, a boat, the
       station, landing on the Moon);
     - faint ground marks still show through the Earth from orbit.
   - **The engine** (v262: three.js r187 sits beside the game, off; `?engine=new` / `?engine=old`). Open, before it can be
     the default anywhere:
     - the iPad's home-screen app keeps its own storage and takes no query, so today only Safari can be switched: a
       switch the parent can reach in the app (dad mode's page is the natural place) is the next step;
     - the parent's bench on the real iPad on both engines (`?bench=1&engine=new` against `?bench=1&engine=old`): r187
       lights Lambert surfaces per pixel where r128 lit per corner, which may cost on a retina screen;
     - on r187 the whole fast tier is 1300/1302 (`HARNESS_ENGINE=187 node scripts/gate.js --run --all`). The two:
       `lookmat_checks` LM7 on the street (263 draw calls with the look against 260 without) is the random numbers
       the game is dealt, not the engine -- r128 fails it the same way under `HARNESS_STREAM=game`; and
       `shuttle_home_checks` "shuttle m" flies its first flight before the orbiter's GLB has landed on r187 (the
       stand-in orbiter is smaller, so the glow covers 53% of its box against a cap of 40%): the check should wait for
       both GLBs as M9 (d) does -- and the stand-in under the glow is worth a look on either engine;
     - not shimmed, so slightly different on r187: softer shadow edges, cone tips, Lathe/Extrude normals;
     - the nightly and the full tier have not been run on r187.
   - Before the look's vehicle materials or environment go live (`TUNE.lookMat.live.veh` / `.env`): in a
     building's shade on a New York street the grey SUV's body, lit by the sky's map, is the colour of the
     shaded road ([63,77,90] on [73,79,89]); 2872 of its pixels stop standing out, and against today's game
     it keeps 94.8% of them (12024 of 12685; `lookmat_checks` prints it, INFO LM8). LM8's street floor is
     v259's game until this is decided: a darker body in shade, or less of the map on paint.
   - Step 2 (the sky) shipped in v249. Notes:
     - the game has no dusk of its own: "dusk" is the night mood halfway in (nightF 0.5), seen only for the few
       seconds the sky button's night eases in. 2026-12-13, the parent: no sky button; how dusk reaches his game is
       decided after they see step 3's pictures; build no way in until then.
     - the Earth ball at the edge of space still meets the rim with a hard edge (shuttle and rocket);
     - the sun's glow is in the dome, behind clouds; a cloud's own sunlit rim would be step 3's.
     - v249 render-critic: dusk weakens the green and yellow ring rims on pink. Night (before too): his plane is a dark blob on a dark runway, and the ring rims are
       lost. Never rendered: a landing approach under the new fog (day, dusk, night), and the seat view.
   - Step 3 (the lighting rig, and step 2's seam) shipped in v254. Notes:
     - the parent sees step 3's day, dusk and night pictures next (evidence/look-3/) and decides then how dusk reaches
       his game; LK15 is the bar any held dusk must meet (everything he must see at least as readable as by day);
     - the dusk key is strong (2.8 at 20 deg) so the faces of his vehicles read; white faces turned to it can clip;
       the boat's margin is thin (0.97 of the day's at 820x1180);
     - dusk and night swing the sun's bearing from 133 to 80: during the sky's ease the sun slides round;
     - the night rig brightens the ground, so the next ring's mean contrast at night drops (365 -> 317) while more of
       its pixels stand out (19k -> 25k): LK9 holds it at 80% of today's;
     - a race at dusk (the start lights) was not measured: races are outside the slice;
     - clouds have no sunlit rim yet (left for a later step);
     - the paint's readability is measured as a luminance ratio: a gold light tints the white, which a colour
       difference counts against it.
   - The 2026-12-13 nightly's fixes went into v249. Left over: JR15's tether over the astronaut runs 0.10-0.11 at the
     tail and the swoop (the cap 0.12), close enough that a small change to those steps could trip it; the nightly's
     rollback record (`evidence/nightly/deployed-at-last-run`) is written only by judged runs, so a run that dies at the
     fetch leaves the previous one's in place (it then bounds two days of deploys). The moved torch still crosses
     the astronaut's legs as he rides past it to the ring (render-critic, v249); its steps as a target, the
     portrait and seat views at the hoops were not rendered.
1b. **Voice, after the cheers/drag release and the picker release are live** (the parent, 2026-12-13):
   - The picker's voice: Brian (as the mission names) says each vehicle card's name ("Helicopter!", "Space
     shuttle!") and each place card ("New York!", "London!", "California!"). One or two words, never delays the
     start, the newest tap cuts the last. Every vehicle card and every place card, the mission cards as now. Lines
     in VOICE.md, recorded once on this Mac, shipped as files.
   - Then the planes' tower voice (Matilda): cleared for take-off, lined up to land, a touchdown cheer, a hello at
     a new city or airport, quiet while flying. **Built in v269** (the four planes; VOICE.md "The planes' tower").
     Still to do: three lines to the parent on which vehicles to voice next.
2. **Mission Control's voice on his other vehicles, planes first** (the parent, 2026-12-13 sitting: "wants voice on
   other vehicles, planes first"). What it says on a free flight (no steps to cheer) is a design question: ask the
   parent in the next batch (take-off, landing, a ring, a bang's restore?). Brian, the same tone, short; recorded
   offline like the acts' (`scripts/voice_record.py`), nothing calls the service at play time.
3. **Back to the missions**.
   - **The big flight** (after the art sprint): it stays parked on branch `big-flight` until then. Its fix round
     is 3/4 done: BG12 still sees 0.28 of the orbiter hidden at the start of the leg after the
     satellite, a carried-over state still to find. It must pass `touch_reach_checks`.
   - **The voice on the big flight**, once it ships (the acts' lines are reused).
   - **Patches**, one per act, and the wall. Then replays, surprises and the lamps, where the
     parent places them (ask then).
3a. **MISSIONS** (the parent, 2026-12-24: "From my son, who loves the missions. This goes ahead of the Blender helicopter").
   Each ships as it works, in this order. One touch per step, a voice saying what and why, never forced, never stuck, about
   two minutes with a big ending (the double catch up to five).
   1. **Captain Kite catches bad guys**: cartoon robbers with sacks of loot over New York's roofs and streets, or in a silly
      car. He points, the yellow line wraps one up like a parcel; they tire, so he always catches them. To the police
      station: down the chute, clang, the robber sulks, the loot goes home. (Runners: v283. The
      bathtub on wheels: built, v286.)
   2. **The double catch**, on the Starship, after the real Flight 16 (2026-12-21/22): he drags the tower's arms under the
      booster; satellites; round the Earth; belly-first, a double boom, the flip, the same arms; the whole rocket home and
      stacked again. A miss hovers. Surprises: an engine that won't light, wind, night, fog. No real logos or names.
      **Built: the first half v287, the ship's half v289** (doublecatch.js, doublecatch2.js; the surprises are `DC_SURPRISES`, the endings `DC_ENDINGS`).
   3. **Missions that don't repeat** (built, v288: the robbers and the three rescues; a new mission is a new DEF, rescuekit.js): built from parts shuffled each time (who, where, what went wrong, a surprise, the
      ending), a voice line a part, never the same twice running, everything seen once before anything comes back. On the
      bad guys and the three rescues, then more: a cat on a roof, a runaway balloon, a robber gang (Kite); people off a
      boat, a lost hiker, a big fire (helicopter); a sailor on a raft, a getaway boat (speedboat); a car in a ditch, a
      blocked road, a stuck train (truck); deliveries and chases (cars and planes).
   4. **One mission button** (built, v288; always there after a mission, on the ground too, v292): a glowing radio button in every vehicle that has missions; a tap starts a random one near him.
      Still without one: the speedboat in London (its ships are all in California's sea); the truck in the strip between its arena and the motorway.
      The flares still come by themselves.
   Then the Blender helicopter (branch `heli-model`, 70118f4, parked: a third pair of fresh judges, the tier, one review),
   and the rescue's door, doorway and winch in its style if the parent says yes.
3a. **Kite's steering, polish** (v286's reviews, 2026-12-24; none of it blocks): the twirling Nick is behind a building for the first second
   and a half of his chase (KR10 red on it: 209 of 301 frames, 211 asked; Paul 301 of 301); upright, a grey post stands before Kite when he lands on
   the pavement; the ring is half behind Kite when the place is right behind him, and close to the bottom edge when he lets go; a touched
   roof may be a box that stands crooked or a deck with cars on it (`heRoofSpot`); the starburst outshouts the ring on a wall.
3a. **The missions and the radio button, polish** (v288's reviews, 2026-12-24; none of it blocks): upright, the truck's start cuts off the stuck
   bus; the helicopter's landing pad is under the dials at 1024 wide; two of its three sets of people look alike; the speedboat is small
   alongside and in the pull; a person can stand behind the cake or the tuba; the race's flag is yellow like the radio; the palm island's sand and
   fallen tree can overlap the boat; the radio's glow runs over the missile button's edge.
   From v292's (2026-12-25): the truck's own start from the seat is a flat blue slab, the radio on it upright; its first hoop is over the ramp dead ahead and
   out-pulls the arrow to the right, and is drawn through the strip; for a second after a mission the helicopter is under the dials and the truck off to the
   side (the view swinging back); the Starship is dark against its dark tower; a tree between camera and truck at the new farm; from far off (4 km) the
   helicopter's mission is about a minute and a half, half of it the way there.
3a. **The double catch, polish** (v289's reviews, 2026-12-24; none of it blocks): step 21, the ship is small and dull beside the tower and the
   rainbow, worst in fog; step 23, two rings, and the white one is his handle; step 16, no click or flash as the picture is taken, and the game's camera
   button looks like the same idea; step 24, the ship turns dark grey; step 19's track is thin and dim on black; step 20 shows no boom, and its line does not
   say one is coming; the Moon button glows brighter than the rings in 13 to 19; the arrow of the HUD on the ship's nose (portrait 24); a satellite cut by the
   edge (portrait 15); the flame lights the tower, not the ship, at 13 and 18; some lengths and times in doublecatch2.js belong in `TUNE`.
3b. **Things for the hero to do** (Captain Kite, v276; the parent, 2026-12-22): after the parent has watched him swing. Not
   before: v276 is only the swinging. (A new name or colours for him: VOICE.md's `### act picker` `hero` line, `TUNE.hero.suit`.)
   - From the law review of v276, for later: his map of the city is built once a page and never again (a box that has gone is an
     unseen wall to him, one that comes later he swings through), and it does not ask `isSolidHidden`; before New York's model
     has loaded he would stand on buildings not drawn yet; a few numbers left in `hero.js` (heLegTo, heHome, heShoot, heLegFly,
     heZipFly) belong in `TUNE.hero`; dad mode in and out from him is not in `hero_checks`.
4. **Rescues with his other vehicles** (the parent, 2026-12-22, unparked; in this order). About 2 minutes, ten brisk
   steps, a big payoff, a voice saying what and why, nobody ever hurt. Found by playing: a flare and a radio call.
   - ~~The helicopter winches a climber off a peak~~: v275 (`helirescue.js` on `rescuekit.js`).
     - **Its spoken lines are not recorded** (the key was not set where it was built): VOICE.md "The rescues" has the
       script and the two commands. Until then it plays with its cheers and no story.
     - Looks, left for later: in portrait in California the flare can start half behind the left-hand buttons (its ring
       is always clear of them); over New York's mountain the helicopter's near side is in shade.
     - From its review: a hoop tapped after drifting flies him straight there and can head into a tower's side (warned);
       the missile button goes at the call, not at the join; skin tones and positions in `helirescue.js` are literals;
       the hook's own ring is small beside the climber's (`MK.cue.handle`, shared with the acts). Not checked: joining
       with a toy on the magnet; turning the iPad round at the station. (An eject mid-rescue is: the leaving matrix.)
     - **The helicopter's alarm comes late under a scribbling finger** (found 2026-12-23, in v274 too, no rescue needed): re-aimed several times a second close to a wall, he can meet its side with under 0.5 s of alarm, or none (v274: 4 of 9 bangs in 18 two-minute wild runs). An idea: slow it near a wall when the aim has just changed. Flight feel is tuned with him: ask first.
     - A competent hand does it in just over a minute; if he wants it "longer!", add steps, not longer pulls.
   - ~~The speedboat tows a drifting ship off the rocks~~: v279 (`boatrescue.js`), in California's harbour only: there is
     no call on the Thames.
   - ~~The monster truck pulls a stuck bus out of the mud~~: v278 (`truckrescue.js`). Looks, left for later:
     - In portrait the payoff is small in the frame: the bus, his truck and the families are wide apart, so the shot stands far back.
     - A competent hand does it in about 82 s (the aim was 100 to 120); if he wants it "longer!", add a step, not longer pulls.
     - From the review (2026-12-23), none of it holding: numbers still literal in `truckrescue.js` (`bzGlide`'s curve, `bzShot`'s
       framing points, `fly`'s 45 m and 2.4 s, the pull's 0.12 s, the shelter's box) and in `rescuekit.js` (`rsqFloor` and the way
       back's ring read `RSQ` directly, not through `rsqT`); TR3 asks where a ring lands on the glass, not whether something in the
       world covers it; switching seat and chase while on the spot is not checked; a landmark already standing at a place when he
       gets into the truck is not checked.
     - The parked-vehicle button (`openPicker`, input.js) ends any rescue now, a landed helicopter's too: meant, the same as the grid button.
   - Later: the rocket fetches a stranded astronaut from the Moon.

4b. **Open and tap straight away** (the parent, 2026-12-23; nightly PT1 on v274: a first tap waited 12 s): the race
   tracks, London and the streets are built in one go as the game opens. Build each when first needed, or in small
   pieces. Ships straight after v276, before the truck and boat rescues.

4c. **Dad mode leaks graphics memory on every visit** (DAD-2; the parent, 2026-12-23: behind the rescues). All six
   missions (Canyon Strike 258, Doolittle 125, Dambusters 98, X-1 41.5, Apollo 18, Hudson 15; limit 8). Fix the leak in
   `dadmode.js`, then add `"DAD-2"` to `FIXED` in `scripts/audit_dad_checks.js` so the check counts.

## Process (small; next to whatever is in flight)

- The rescue's fast tier is 15.2 min, the long pole of `gate --run`: v244 ran 20.6 min, over the
  20-min target. Trim it. (race_track's was trimmed in v243: 10.6 → 5.0 min.)

- Three reviews in a row had to warn that a new file left out of the commit would 404 in ASSETS
  (a black screen, or the install failing). Add a gate rule for commit time: every ASSETS path
  and every script tag must be tracked or staged.

- v252's gate --run took 28.9 min (rescue 18.0, ride 12.0, frame_budget timed out under load and passed alone).
  Bring it back under 20.

## After his requests (only when nothing from him is waiting; the parent, 2026-12-12)

- **REVIEW.md's structural fixes**, as pure refactors (the same check names pass, the stream is
  SAME): one owner for leaving a mode, then one frame loop, then one turn rule.

## Waiting on the parent

- Race balance: the monster truck wins 78% of noisy-hand races against about 50% for the others,
  and the noisy hand never comes last (0 of 144). Retune or leave?
- Cloud runners for the nightly: is Linux an equal judge apart from the pixel and timing checks?
  It also needs `gh auth login` on the Mac.
- London for more vehicles (v253 left these out: each needs building there, not wiring). The rocket and the
  Starship need a launch mount, a booster landing zone and a recovery at London's airport. The heavy and the
  shuttle have one launch site, in America. The yacht needs a berth, a lock and a garage on the Thames. The
  monster truck's arena, the rocket sled's rail and the crane's lot are one each, in America. Build any of them?

## Bugs he could meet (any crash, stuck, text or unwarned bang goes to the top)

- (v270 leftover) The picker now answers every tap the moment the page can run it, but a tap that lands while one big
  file runs its load-time build still waits for it: race.js (4.2 s with the CPU slowed 4x; rcBuild, every venue),
  london.js (2.3 s, ldBuild), streets.js (1.2 s, stBuild), highway.js (0.6 s), and main.js's first frame (update 2.2 s,
  render 1.1 s, SwiftShader). Breaking those builds into pieces the browser can answer between (or building a venue
  when it is first used) gets every tap under 100 ms; they are stream- and order-sensitive (vkQuiet, the snow ground
  before the first chunk), so stream_compare SAME is the receipt. picker_tap_checks prints each tap's wait (ms).

- After a bang in chase, at the frame he is whole again a big shard of his own bang covers most of the plane, with
  the camera low and in front; behind-view only by 0.75 s (v250 render-critic, evidence/v250/bang b2-b3). Clear the
  shards from around him at the restore, or ease the camera behind sooner.
- A yellow tanker drives onto the runway beside the parked plane and, in portrait, parks behind the up-arrow button
  (the button is drawn on top). The top progress strip runs through the hoops and birds in most runway frames.
- Air traffic within 13 m of the shuttle on final bangs it with no alarm, inherited from the plane
  (traffic.js:98-111). Announce it, or keep traffic off his path.
- A held finger on a toy-track loop's lower climb at the slowest step can hang there for good.
  Riding in never reaches it.
- A short lift on the climb into the giant green loop may peel him off from up to 40 m.

## Polish (from reviews; small; take one when passing that file)

- (v281) The ship rescue, held upright (820x1180): his boat is small in the payoff at the quay, and the first call from the
  marina can come up with the flare out of the picture (the arrow at the edge points to it).
- (v281, the review) The ship rescue and the bridge:
  - The cars leave the spans at up to 110 m/s, as if fired off; slower, with longer bells or fewer cars let on.
  - No bell or lamp to see at the bridge while it warns (08b); the pale shape in the sky there (08a) is the
    lighthouse's beam.
  - The road's tarmac (`hbBuildRoad`) is one strip and stays across the gap when the spans lift, for the yacht too: seen only
    from above, as from a plane.
  - The rope is a hairline in the throw and the tie (03b, 04); his white boat lies on the sun's glare at the quay.
  - Upright, his boat is about 43 px long at the ship, and the bridge's white ring is faint on the pale sky.
  - Numbers outside TUNE in `harbor.js` (hbUpdateRoadTraffic) and `boatrescue.js`.
  - No check: a touch in tow is a bump and never a bang (the leaving matrix used to), and the yacht's lift with the new queue.
- **v267 leftovers** (2026-12-16):
  - The dusk leaves on a climb to space in the first third of the sky's blend (`lookDuskEarth`: `spaceF * 3`): up to
    0.024 of the time of day a frame on a fast climb. Over the whole blend (`TUNE.dusk.place.leave: 1`, a patch is in
    the v267 builder's notes) it stays under 0.012; DK12a would go back to 0.012. Look only.
  - corvette_checks k/l measure the glass with a bare render (no sky pass): lookRender's cull and glows are judged
    across frames, so two grabs of one frame differ (3093 px). A check that draws as the game does needs the cull
    held still for the grab.
  - The car's centre screen is a lit display and is not dimmed at the dusk (the Corvette's mirror is, v267). Fine as
    a control he taps; worth a look in the seat at New York's dusk.
  - bench_checks' quick run took 30 min in the full run with the dusk on (21 min a night before): the next COST.

- **Dusk look, two small real losses the checks now pin at their size** (2026-12-15, `look_checks`): at NIGHT under
  `?look=new` his plane at take-off stands out 9% less in total than today (the look's lit runway behind it; LK12
  holds night at 90%, day and dusk at 97%); his boat with the iPad upright has 9% fewer pixels standing out by 60 at
  dusk than by day, with the total at 98.8% and each pixel stronger (LK15 holds a vehicle's pixels at 90%). Lift the
  plane's and the boat's own colours a little further at night and dusk, then put both back to 97%.
- **Dusk solids, what is not as tidy as it could be** (2026-12-15): a flood mast on the apron bangs a taxiing plane
  with no alarm (the alarm is an airborne thing; the hangars are the same today); the car has no warning before a post
  (as before any wall); a full steer held between junctions takes the car off the street into a wall as today, and
  with the dusk it may be the lamp post beside that wall (never while his car's middle is on the carriageway: DK3c).
- **v264, the dusk with the merged draws: what is left** (2026-12-15). (a) Under `?look=new` the frame is two
  renders, so `perf.js` looks over and checks its batches twice a frame and counts `stableFrames` and `cooldownFrames`
  in renders (half the time they mean without the switch): a cost and a timing to look at before the look is the
  default. (b) A thing the cull holds too small is never gathered into a batch in his game (it is on no layer while
  the scene is looked over), and a batch made while near is drawn whole until every original is small: the specks in
  it are drawn again (at most 431 pixels differ by more than 40 at the approach, merged against unmerged). (c) On
  `?bench=1&look=new` only the dusk row is drawn the look's way (two passes); BASE and the other rows there are one
  plain render of the new look's page, and the page says so. If those rows should be the look's too, the rebuilt
  renderer (log depth OFF) and the bloom pass need the look's draw first. (d) `perf_game_checks` under `?look=new`
  (`RUN_EXPORT=lookNew`) is run by hand, not by the harness. (e) `gate.js --run` on the whole v264 change took 52
  minutes on 6 workers, not 20: `dusk_checks` 25.7 (DK6 is new), `bench_checks` 25.5 (a second quick run, on
  `look=new`), `perf_game_checks` 20.3, `shuttle_rescue_checks` 15.2, `picker_checks` 13.0. Split the first two for
  the fast tier (`fastSkip`: DK6 upright, the bench's second run) or give them fewer neighbours. (f) DK6, the canyon
  with the iPad upright and the cull off: one 6x8 pixel patch (447..452, 722..729) differs between the merged and the
  unmerged frame (30 pixels by more than 40; 0 or 1 in the other nine). Find the mesh.
- v263 (perf.js; `evidence/perf/profile.md` has the numbers). Open: (a) the merged draws are untested on the r187
  engine (the switch is off; PERF is on); under `?look=new` they are held by `dusk_checks` DK6 since v264. (b) (done,
  v264: a bench run stopped inside the dusk row puts the vehicle back.) (c) Tried and left out: skipping the
  matrices of things that did not move (the walk over 4,600 objects is the cost, not the arithmetic; a per-object
  question cost what it saved). (d) Would save more, but each needs its own proof or changes a pixel: the art-painted
  pieces (about 110 draws at an airfield; their shader reads the mesh's own origin, so merging needs the origin per
  vertex), the race venues' pieces (race.js writes their layers every frame, so they never merge), a place index for
  the solids registry, `homeArrowRadius` reading `offsetWidth` every frame, shadow casters, and log depth off (it is
  NOT invisible on today's look: the sea's foam band, the runway dashes under the seat; needs look.js's two passes).

- v261 review notes (law). The late shader question is asked only from cityUpdate (the full frame tail): during a
  bang, an ejection or the picker's hold a failed variant stays undrawn and solid until the frame resumes (he is in
  pieces or held, so nothing hits him). A file that lands after his first frame out needs the picker open AND the
  vehicle parked to swap; otherwise he keeps the old city. nightly_rollback.sh: a session cut mid-walk can leave the
  record naming a rev the walk then drops (one night without a rollback); the dry run has no cut-mid-walk case.
  No check asserts render target/viewport/shadow state after lcProbe; none runs the late undo after a demolition or
  mid set-piece; none covers a context lost and restored after the swap. race_checks filters a ray hit on the
  object's own `visible`, not its ancestors', and it and track_checks lean on stale matrices under noRender: fix
  the checks so a hidden body is never a hit. INLINE_CEILING_MIN 120 is a guess: measure the inline phase.
  Lesson (2026-12-14): v260 passed its mapped modules and broke race/track through a per-frame hook that runs
  everywhere; a file with a hook called from the frame loop outside its own place maps to race_checks and
  track_checks too.

- v260 (the New York look, live) review notes. FIRST: the look's building shader is never asked whether it linked on
  the device -- if it failed the buildings would be undrawn and still solid. Give it the sea's guard (lookmat.js: a
  test render before the swap, a check after the first real frame, the old city back on failure). Then, law: in his
  game nothing calls artReady(), so inside the first 8 s the swap can land after he has left the picker (once);
  the whole build and swap is one synchronous frame, untimed; a building falling rebuilds the shadow mesh for all of
  New York in the bang's frame; the fade tube runs to state.x/y/z, so in a set-piece where he is elsewhere a tree
  would not fade; lookcity.js:10 and city.js:181 still say "without the param none of this runs". Critic: the brick
  tower's windows above the fifth floor have speckled, static-like edges and fine streaks close up (looks broken:
  fix first of the picture notes); the city lost its bright red and orange roofs; striped awnings read a little like
  kerbs; a kerb tree near the right turn in the corner frame; the bridge is still a blank brown box. Not rendered:
  ANY traffic signal (before/after with a tree near it), the driving seat on a tree-lined street, the real HUD in
  the city, portrait, the bridge close up, the brick tower in motion, night, a chase or race on these streets.
- The v259 sea moved the nightly's pictures chase-canyon and approach-rings (baseline regenerated 2026-12-14, 958a8de);
  ny-skyline-chase and ca-airport-chase moved 5.1, under the floor.

- From the 2026-12-14 nightly (FAIL; server rolled back six releases to v252, then redeployed). (1) A look change that
  reaches his game must run the picture comparison (headless_test.js T-V, `HARNESS_ONLY=inline`) BEFORE it ships: map
  lookmat.js/lookcity.js/look.js/scene.js water and sky to it in `gate --run`, or make T-V its own FAST module.
  (2) The stall watchdog (headless_test.js:144) counts finished checks only: a slow sweep that is still printing BEAT
  lines is killed at 20 min (shuttle_apron, shuttle_field, titan, leave_matrix never ran). Count BEATs. (3) No builder
  runs across 02:00: the run took 193 min against 110. (4) nightly_rollback.sh steps back one release per ssh call
  with no pause; the server refused the seventh connection and the rollback stopped short of its target. One ssh
  call for the whole rollback, and decide whether "back to the last green nightly" is really wanted when that is
  several days old. (5) A check that only runs at night and taps the picker goes stale silently (crane, sled after
  v253): input.js -> crane_checks/sledride_checks picker parts in the FAST tier.

- v259 (the new sea, live) review notes. Law: `waterSeen` latches on the second frame even if the sea was not drawn on
  the first (relaunch in space), so the lit program's link is never checked -- latch only after a frame that drew it;
  the whole shore bake plus two shader compiles land in one frame at first launch and after a far picker spawn
  (measure on the iPad; spread the bake); the yacht gets the speedboat-sized shader wake under her hull AND keeps her
  puffs (size it or drop one); `waterMesh.receiveShadow` is new (confirm wanted, costs a lookup per sea pixel); an
  array allocated per frame for the lock's quads, and the lock water is now opaque; the shore texture stays stale
  after a terrain change until he moves 320 m; no check renders the sea far from the origin or at a long clock.
  Critic: a pale streak up mid-water in the shore frames could read as a sandbar; no wake visible in the harbour,
  river and yacht frames (confirm he was moving); a white sliver under the right lock wall, dark dashes in the lock
  basin at night; the night wake is grey-tan; from high the sea no longer sparkles; not rendered: portrait, with the
  HUD, a buoy/ring close up, the seat view, the boat by the shore foam and in the lock, sea events, motion.

- v256 (picker names decoded at load) law-review notes: a load-time decode that never calls back leaves pickBusy set, so
  that name is silent for the session (v255 decoded live at first touch) -- give the load decode a time-out that hands
  the file to the live context, and a check; a failed re-decode at the game's rate also counts in pickFails/vo.failed;
  no check runs without OfflineAudioContext, or with a decodeAudioData that throws at once; a name waiting long on the
  picker for the audio (not its decode) is said whenever the audio returns.

- v255 (the picker's voice) law-review notes: leave_matrix's voiceMine accepts any pick line, not the card's own;
  voCard's voStop also clears a pending cheer (unreachable today); race-track cards are unvoiced. (Done in v256: the
  names decoded at load, a late name said when ready while still on the picker, the wait no longer on a clock that
  stops while hidden, a failed decode tried once more.)
- v256: decoding the picker's names with no touch is proven in headless Chrome only. On the iPad, check once that the
  first card tapped after a cold launch speaks (if it ever does not, WebKit refused the load-time decoder and the
  names fell back to decoding at the first touch, as v255).

- v254 (art step 3, behind ?look=new) review notes, for step 4 or before dusk reaches him. Render-critic: at dusk the
  whites clip to flat white (terminal, hangars, signal poles, barriers, trucks); the dusk horizon's orange band has a
  visible upper edge against the pink; into-the-sun pairs are unusable (plane not in frame; dusk before/after from
  different vantages) -- re-render plane and ring in line with the sun; night rings still dark outlines, day rings dark
  maroon/olive; night car is the dimmest thing on screen (no tail lights); thin diagonal seam lines on the dusk water;
  long dark plane shadow at dusk; a tiny far car-road sign glyph (1024x768 ~515,307) to close up. Not rendered: short
  final at dusk/night, seat views, junction with his car, a bang under the rig, a mid-blend frame, shuttle/yacht/race/
  London/streets. Law-reviewer: the runway glow list is built once (a later airport gets no dusk glow); the rig sets
  sunDir after sunDirection() ran, so shadows may trail the sky glow; the rig overrides dad mode's night under the
  param; the boat at 820x1180 dusk is 0.971 on LK15's 0.97 floor; the star shader's string replace fails silently if
  sky.js changes; scene.js:261's comment says v251.

- The place screen (v253): the globe button is still London's only (a vehicle that can start in London). A rocket
  switches between New York and California only through the menu. The helicopter started in London has no toy
  yard to face, so it faces down the runway.
- The vehicles' chase cameras (v253 review): every spawn is now a cut for the vehicles on the picker. The race's, the toy
  track's, the rover's and the station's own cameras (race.js, track.js, rover.js, station.js) were not looked at:
  check whether any of them eases in from far off after a teleport. PK10 walks only the picker's starts.
- Start frames (v253 render-critic, round 2):
  - Big olive and orange shapes stand at the top right of the yacht's start.
  - Scenery pops in during the first second of a start.
  - The speedboat's two-card place screen has no ringed card when nothing is stored.
  - The default car, the truck and New York's rocket read grey on grey.
  - The helicopter started in London is small in landscape.
  - The London cars start on a lone strip of road.
- The rocket's pad camera (v253 law-reviewer, round 2):
  - Its side flips when the heading crosses pi inside the 40-160 m band; latch the side.
  - The 60 m edge is a hard switch; blend it.
  - New York's camera no longer follows yaw low over the pad.
  - A California rocket drifting north of the catch tower below 40 m is seen through the tower.
  - Nothing flies the turn in chase.
- Start frames (v253 render-critic, round 3):
  - The Starship's first frame is on bare grass, with the pad popping in.
  - The Starship's black upper half is lost against the tower.
  - The helicopter is small.
  - The toy track's road board has thin lines.
  - The ring-on-bar board is close to an omega.
  - The city exit gantry's two down arrows (streets.js `stBuildGantry`, older than v253): seen close, their heads
    splay out like an upside-down "Y" under the skyline. Make them read as arrow points.
  - The robot button floats in the New York starts only.
- v252 review notes (render-critic): the telescope's seated gyros vanish into the dark wall after the drop (show them in
  colour); the rescue patch and the navy plug still read dark on space (the glow is not visible); the ride's hammer is
  dim red behind the tether; the debris drop's payoff is tiny; the hammer outline can read as "7" (820x1180 chase);
  the debris target overlaps the astronaut's wire box; the booster outline crosses the astronaut (1024x768 seat); the
  strip icons read as "0"; in 820x1180 chase after the tools the next ring is cut by the right edge (render the next
  step). Not rendered: drops in 1024x768 chase / 820x1180 seat, mid-drag with the finger on.
- v252 review notes (law-reviewer): the debris is carried in the act frame but its seat is in the ship frame (it may
  glide beside the outline and jump in); voice.js:362 drops a cheer as stale unless its step is the highest done;
  VO4b excuses "newer"/"line" drops with no cap; a cheer over 2.0 s is always dropped on a step with no pay phase;
  mkSeatTake rebuilds the outline at let-go; nothing checks the three tool outlines never touch; RS15 at 0.107 of 0.12.

- The drag-into-its-shape steps (v252): the outline on the screen is now each thing's own silhouette, but the dock's
  shapes on the rack sit on the hatch's face while the bag stops in front of it, so from the seat the drawn outline and
  the rack's shape are a little apart (the outline is where the bag will be). The tools in the toolbox (now standing,
  1.0 m, floating low beside the box) and the debris (0.56 m) were grown to be seen: render-check their homes and
  carries against the astronaut. The debris's bag (1.5x the debris) now reaches into the astronaut's side: moving it out
  (bag x -0.8) shifted the rescue's timing so RS15 read 0.123 at the return, portrait chase (the cap 0.12, v250 0.107),
  so it stayed at -0.5 -- RS15 there is a hair from its cap whatever moves the satellite's stopped angle.
  The dock's and telescope's carries were not re-rendered mid-drag (drag_shape_checks looks at each step's start).

- The spawn cut (v250 review): the new framing check flies the four planes only. The helicopter's cut, the eject's
  return, the after-landing and runway's-end respawns, London's spawns and leaving dad mode are cuts now but unchecked
  for framing; the check's restore-jump limit (8 m) is looser than the CHANGELOG's 3.5 m.
- Satellite act:
  - The flame should be bigger.
  - The capture knob's guard against a carried-in finger needs a deadzone.
  - The drum's strip picture at step 7.
  - A wing's second track starts on the dimmed neighbour.
  - The lift track sits partly behind the hand pads.
- Dock act:
  - The park step can finish before its camera arrives.
  - The approach marker's bright core.
  - In step 4, after the first tile, the next patch has no clear ring until the help shows it.
  - A bag dragged off the edge waits for the help (up to a minute).
  - The station sits behind the strip in steps 3-7, and behind the restart button in portrait
    step 4.
  - The radar cone tints the shuttle green.
  - The faded panel in step 10 is a big ghostly slab.
  - Step 12's pair is small in frame.
  - Never rendered: drifting away in steps 1 and 3, a bag in the wrong slot, what follows the
    flash.
  - The dock checks and renders still run the phone viewports: drop them on the next touch.
  - DA34's "later" bang read is on the same frame.
  - The satellite's held 3-2-1 (`mk.numHold`, the outline) is unchecked.
- Telescope act (v241 review):
  - Step 7's camera is a small black lump; the new camera's "in" is one green dot; no cue while
    the old one floats.
  - Step 8's telescope is cut off on the right.
  - The bay door draws as a black saw-tooth mass.
  - The arm's wrist overlaps the door at the gyros.
  - The gyro slots are grey wedges, not shaped holes.
  - The strip covers the telescope's top in steps 4-9.
  - Portrait 09-way-back has the astronaut half off the edge.
- Rescue act (v242 build):
  - Step 1's ring pulses over the bay doors for their first 1.5 s while they open, the astronaut
    behind them.
  - A finger put down while the act's camera still swings freezes it part way (the kit's rule).
    v242 kept the swings short on the home ending. A general fix would ease the next view during
    the payoff.
  - The star-to-telescope reveal is tiny.
  - A finger still down from step 7 starts the wing in step 7's framing.
  - TE checks: the solid-list test can't fail if `solidsAll` is missing, and the astronaut is
    checked against the telescope body only.
  - Never rendered: a wrong gyro drop, the end, coming back from the house mid-act, and the
    idle ghost at steps 2-5, 7 and 10.
- Rescue act and telescope gallery (v242 review):
  - The kit draws only three rings and ripples, so the fourth latch and fourth rivet have no cue
    (missionkit.js:273, :455).
  - The choice pictures take a tap only within 48 px of their middle.
  - Tap rings cover the subject of the choice cards and the gallery pictures, and overlap at
    steps 5, 9, 14 and 18.
  - The gallery picture is small in landscape (about 240x170).
  - Step 15's dish cue is tiny.
  - The satellite's shadow side is black on black in steps 9-12.
  - His orbiter is out of frame in steps 9-20.
  - The boost's final star is faint.
  - The house during the boost's climb leaves the satellite hanging with its flame lit.
  - The first picture is left in space after the act.
  - The 23-icon strip touches the edge in portrait; the hoop icon could read as "0".
  - SHT_GAL and size*1.6 belong in TUNE.
- Jetpack ride (v243 review):
  - Variety: sparkles (9) and slalom (13) look alike, and so do hoops (3) and swoop (17), lights
    (10) and cities (14), wave (4) and pilot (6). The tail (11) is a bare path.
  - Competent play is 98 s against the parent's ~2 min.
  - The sunrise band has hard rectangle ends.
  - The tools are about 15 px.
  - The buoys read as faint glows.
  - The bell is small, with the astronaut on it.
  - A finger down while the camera eases flies him out of frame until he lifts (as in the rescue's
    tow).
  - A held finger carried into a tap or hold step gets no cue until it lifts.
  - A tool dropped under a top button can't be picked up again.
  - ride.cam.cutIn is dead (it reads the telescope's), and there are bare numbers in the pose.
- Big flight (v244 review):
  - A still finger on a leg turns off the self-steer, so the ship crawls at the 22% floor.
  - From the seat, the hoop's burst on arrival is out of view.
  - The hoop runs into the strip in landscape chase.
  - The strip's telescope picture reads as another satellite.
  - The green ring left under the astronaut competes with the final star.
  - The final star is drawn over the last act's easing camera, and is checked only after the
    jetride.
  - The ghost hand's trail is level while the rail climbs.
  - The way home from where a flight ends is unchecked.
  - The rescue's acts strip is clipped at the right in portrait.
- Mission Control on all acts and the cards (v247 review):
  - The openings run 8-11 s, so a quick player's step 1 line (and step 2 in the rescue and ride)
    is dropped as stale. Watch at a sitting; a shorter opening, or saying step 1 anyway, is the
    parent's call.
  - A cheer, name or act line whose fetch or decode fails stays silent until a reload.
  - If the act's opening isn't decoded when the act starts, it is lost for that flight.
  - Up to 53 decodes start the frame after a card tap: time it on the iPad.
  - sw.js installs 179 voice files all-or-nothing; a dropped request delays the release a launch.
  - No check holds ASSETS to the files on disk (hand-matched in review); voLoadNames is
    unguarded before the mission screen shows; gate.js doesn't map shuttlemission.js to
    voice_checks.
  - tune.js:164's comment still says "the satellite act only".
  - The jetride card's hoops are tall cyan ovals (a "0" alone); the rescue and jetride cards are
    the closest pair; the telescope reads as a can; the rescue's spin arrows look like the reload
    button.
- Mission Control's voice (v245 review):
  - A quick player misses the step 1-2 lines and the doors' cheer while the 9.7 s opening plays
    (dropped as stale). Watch it at the sitting.
  - Safari interrupting audio mid-line (Siri, a call) lets the rest play unducked and uncuttable.
  - Back from the lock screen, the current step's line is dropped until his next touch.
  - A failed fetch or decode leaves that line silent until relaunch (loaded once a session).
  - The booster's roar is ducked to 0.35 under "Lift off!": the payoff's bang is quietest as it
    fires.
  - The count and celebration cut points are offsets into these recordings; a re-record must
    re-measure them (ffmpeg silencedetect agreed on 2026-12-12).
  - In the satellite act nothing audible is ducked (no engine in orbit).
- The reach (v244 review):
  - No act acts on a failed `mkReachFit` (it returns false; "the act moves the thing instead" is
    not done). The ladder's assist still finishes the step.
  - The keep holds a carried thing 48+32 px inside the safe rect, while a socket may sit 48+8 px
    in; the drop relies on each act's snap radius.
  - The ride's cities are placed again on each refit: check that a lit one never moves.
  - The tap ripple's pop (up to 1.6x the ring) is not measured.
  - The dock's module framing is noticeably wider; the satellite's cues now wait for its camera.
- Every act: the open payload door renders pure black over large areas.
- The rescue's cover check `hidPx` (RS15, JR15) draws front faces only, so a thin door seen from
  behind hides nothing to it. JR20 draws both faces; bring RS15 in line.
- A lit city on step 14 glows white, not gold.
- The heavy rocket's and the shuttle's picker cards look alike.
- Mission cards wrap 2+1 at 768x1024 once there are three.
- The dimmed HUD buttons ghost through the card scrim.
- Rivals drawn turned 35-50 degrees off the line for a third of a second at the green.
- The world below is drawn in orbit and never seen; the toy track alone is 191 draw calls.

- **v265 notes (the dusk by place, behind `?look=new`; v264's review notes 1-9 are done).** LEFT FOR LIVE: (1) the look's
  own day is not yet his game's day: California under the switch is within 12 of 255 a cell on average of his game
  (0.1-0.5% of cells off by more than 40) and 5 to 33 draws over it; what differs is look.js's sky palette and light
  rig, lookmat.js's sea and environment, the pixel ratio 2, and the dusk's own posts and lamps standing unlit by day
  (DK10 prints the table). (2) the shadow fade keeps the sun's shadow code in every lit program at dusk (the pass is
  not drawn; the lookup is still run): the iPad's dusk row must be measured again. (3) lookmat's environment map is
  made again as the light changes (its own steps): not a compile, but to be timed on the iPad during a flight between
  places. (4) under `?engine=new` (r187) the shadow lines are not patched: v264's rule (no shadows on Earth) holds
  there. (5) a set-piece's own aim marks are kept from the cull by their kind (unlit or glowing, never culled over 2.5
  px) and by place, not by a list. (6) on the test slope the shadow disc's polygon offset makes no measurable
  difference and a quarter of the disc is covered by something that is not the ground: not found. (7) the corvette's
  and the cybertruck's cabins are not lifted (the car's is). (8) the helicopter is never banged by the ground (it
  lands), so its put-back is asked by wall bangs only (DK3b).
- **The fast tier is NOT under twenty minutes for a change that touches flight.js, sky.js and tune.js (v265, measured).**
  `gate --run` on v265: 46 modules, 1059/1059 passed, 41.7 min wall. The modules' own minutes under the six workers
  sum to 228 (38 min at best over six); each ran about 2.3 times its time alone (dusk_checks 11.9 min alone, 27.4 in
  the tier; look_checks 4.3 and 9.8), so the tier is held by the machine's one GPU, not by three modules: dusk, bench
  and perf_game together are 59 of the 228. v265 cut dusk_checks' fast slice twice (25 min -> 11.9 alone), bench_checks
  (BN7 nightly) and perf_game_checks (two flights). What is left to try: fewer workers with lighter pages; one page
  shared by dusk_checks' parts (a page of New York is half a minute to open, fourteen times); a fast slice for
  look_checks, lookcity_checks and lookmat_checks (none has one: 10 min each in the tier); the shuttle's six modules
  (40 of the 228).
- **v266 notes (New York at dusk is LIVE; `?look=old` the game as it was, `?look=v265` the game as v265 shipped it).**
  NOT DONE TONIGHT, in the parent's order: (1) the late-afternoon gold light in between the day and the dusk. (2) the
  grey cubes south of the city in the strip's last frame (most likely the demolition block at (300, 2760) and the crane
  lot at (-200, 2710) fallen to dusk grey: not picked to be sure). (3) the 300-draw target outside New York (California's
  airfield draws over 700 by day, as it did). (4) the bench: its page and words still speak of `?look=new` and a "dusk
  row"; BASE is now the live game; no "old look" row. (5) the thin things solid again (`TUNE.dusk.solid.pass`: take a
  kind out and it is solid, alarm and put-back and all). (6) picture polish: the far skyline pale against the dark near
  city from the south (`fog.cityCap` is not it). ALSO OPEN: (7) perf.js does its work once per render and the look
  renders twice a frame: its counters count renders. (8) dad mode keeps the day's LIGHT, no cull and no blob, but what
  the dusk BUILT at New York is still there inside it (lamps, the bridges' dressing, two boats, roof tanks; piers, tanks
  and boats solid), and the look's renderer, sky and materials are the look's: not the unswitched picture. (9) California
  by day is the look's day, not v265's pixels: the picture baselines moved by a mean of 7 to 8 of 255 there (the film
  curve, the sky's palette, the light rig). (10) a device whose driver fails the city's or the sea's shader WITH the dusk
  on is unproven: lookcity LC5/10/12/15 and lookmat LW1-9 run on `?look=v265`; a device without WebGL2 gets v265's game
  (look.js asks once at load). (11) with the look on, New York's street traffic is placed differently from v265's
  (stream_compare: deliberate); why the look moves `stPlaceVehicle`'s draws is not found. (12) DK11's held-finger drives
  bang now and then in the unswitched game too (traffic; lane 0 near z -1167..-1812; (367, 4328)). (13) DK13b's "what
  moves is never held" found no mover to test. (14) five flood masts stand on New York's apron (drawn, not solid now).
  (15) the fast tier is 28 min wall (the gate's target is 20); the whole fast tier (`--run --all`) 57 min.
  (16) PIERS SOLID AGAIN, WITH THE BOAT'S SECOND BANG UNDERSTOOD: the bridges' piers and their feet are drawn and not
  solid (`TUNE.dusk.solid.pass`). Solid, a speedboat put back after the first pier and driven on with a held finger
  banged again 2.6 s later in open water against no solid of the registry, at (-775, 4631), not through vehWallHit.
  (18) from the review: dad mode is still drawn through the look's light rig, film curve and two passes, with New
  York's dusk things standing in it; the sky button's night turns California's and London's signals into discs; a
  cross street's disc shows from about 6 degrees off edge-on (`signal.cone`); the look's failure-path checks run on
  `?look=v265` only; no check for a device without WebGL2 (look.js's test).
  (17) shuttle rescue RS15's cap went 0.12 -> 0.13 (the satellite over 0.123 of the orbiter for a moment, upright).
- **v265 review notes (the dusk's light by place, behind `?look=new`).** BLOCKS GOING LIVE: (1) the land lamps
  (`lookDuskLandLamps`, lookdusk.js ~1005) are solid posts with no `hwyInCorridor` filter: grid points fall in the
  motorway's carriageway near (172.9, 3408.7), (266.7, 3733.7), (266.6, 3776.9), (311.4, 3869.9), (333.3, 4007.4);
  same gap for the city link ramps and the quay posts. Keep every post off every road he can drive, and add a
  check that drives the motorway and the ramps with a held finger under the switch. (2) the light is z alone
  (`TUNE.dusk.place.z`): the sky race (z 1300) is at 0.90 of dusk, the lake (z 1800) 0.95, the snow race 0.15,
  and Mars (z 3200) gets New York's light while the Moon gets day: off Earth nothing of the dusk applies; the
  mid-country is the parent's call. (3) under `?engine=new` by day there is neither sun shadow nor blob (the
  shadow patch is r128's): matters only if live moves to r187. Before live too: (4) five solid flood masts on
  every airfield's apron, California's and London's included, dark by day. (5) the put-back's lift asks every
  solid everywhere under the switch: a plane made whole in any city can be lifted up to 240 m above today's
  place; limit it to dusk solids / New York. Eject landings ask no solids. (6) the cull's never list is
  `targets` only: race rivals and item boxes over New York (beach race, sky race) lose child meshes under 6 px.
  (7) LM4 passes by construction now; a material without `lkAtmo2` would read the frozen shadow map at dusk.
  (8) `lookDuskCut` compares z with the last frame updateSky ran: a mode that moves him over 400 m without it
  cuts. Pictures: (9) the strip's middle frame loses all green under a blue sky; the last frame's far skyline
  is pale; the river streaks read as dark snakes; a signal disc from the air floats with no head; the
  airport's gold ring and rainbow go near black; the peach kerb glow. (10) the fast tier is 41.7 min.
- **v264 review notes (the dusk, behind `?look=new`).** (v265: 1-9 done, see above; 10 open.) BLOCKS GOING LIVE: (1) a ground or water bang
  (`flight.js` ~841 and ~864) puts him back 60 m up without `lookDuskSafe`; beside bridgeNY1 that faces the dusk's
  hanger rods and cable and bangs again inside a second (only the wall bang calls it, `collision.js:112`); DK3b's
  "no second bang" covers wall bangs only. Before live too: (2) the cull runs everywhere under the switch (space,
  Moon, Mars, London, set-pieces): a far lit target under 6 px pops in late; guard by place. (3) his vehicle is
  kept out of the cull by `o === vehicleModel` read at the 240-frame rescan. (4) the shadow blob reads as a black
  hole from height over river and canyon: fade with height, strong near the ground; `runwayLow` was not rendered
  for v264; its polygonOffset is forced off by look.js. (5) the river's dark streaks are stair-stepped. (6) the
  signal one block back is about 8 px and out-shone by white street lamps: larger far disc; a white lamp glow
  touches the green lens at the stop line; unlit lenses carry a red-brown tint; a head side-on from a kerb lane
  shows no lit lamp. (7) lamp-post and mast shafts are dark on dark now they are solid. (8) the cabin and wheel
  are near black. In his game today: (9) `lookcity.js:196` a lit window's glow is now 0.85-1.05 of what it was
  (about 1% by day); no check sees it. (10) no check sees a coloured lens drawn by day (part 8 reads the buffer).
- **v263 review notes (perf.js; none blocks, none seen in play).** (1) `flight.js` `update()` asks
  `typeof PERF`: on a top-level `const` that throws for ever if perf.js's own start-up ever threw; make the ask
  safe (a `window.PERF` set last, or a try). (2) `build()` in perf.js accepts two queued meshes whose geometries
  were both swapped for a non-candidate before the build (signature ""), then throws once inside the scene hook:
  reject an empty signature. (3) `geoVer` sums attribute versions, so a fresh attribute object at version 0 is
  not seen; `verify()` does not recheck `matrixAutoUpdate` on originals. (4) The `drawing` flag is not
  nest-safe: a render of the main scene from inside its own before-hook would draw originals twice; none exists,
  no check would notice one being added. (5) Not exercised: the yacht pick with her parts batched, drops followed
  to splashdown, the shuttle dock's "hide the world below" with the batch root, perf_game_checks on r187 and with
  `?look=new`. (6) `evidence/perf/profile.md` is from f532478.
- **v262 review notes (the engine switch; switched devices only, none blocks).** (1) `back()` in
  `cockpit/index.html` reloads the same address when the engine came from the key: with a `#fragment` that is no
  reload (one blank launch), and it leans on `removeItem` working. Make it always navigate to an address with
  `engine=old` in the query; add the case to ES5/ES6. (2) The way back covers only "the file did not load" and "no
  THREE": if r187 comes up and the game then throws or draws wrongly the device stays switched until `?engine=old`.
  A first-frame watchdog that calls `back()`, before any switch that the home-screen app can reach. (3) The switch
  is proven on Chromium only (ES1-ES7); one look in Safari on the iPad is owed. (4) An online visit to
  `?engine=new|old` stores a second copy of index.html in the cache until the next bump; harmless. (5) No check
  plays a switched device offline.
