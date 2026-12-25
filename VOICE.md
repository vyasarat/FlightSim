# Mission Control's voice (the parent, 2026-12-12)

From the 2026-12-12 playtest: he follows the shuttle acts' steps mechanically, without knowing what
he is doing or why. A spoken Mission Control tells each act as a little story.

## The rules

- Zero text stays. A spoken voice is the parent's exception (CLAUDE.md).
- One warm, clear, friendly voice, used everywhere.
- Generated ONCE on this Mac at build time, with ElevenLabs.
  - The key is read from the `ELEVENLABS_API_KEY` environment variable only
    (`scripts/voice_record.py`). It needs the text_to_speech and voices_read permissions. The parent
    added both to the DFS project's key on 2026-12-12, so a run sets the variable from that key
    file, for that one command only.
  - The key is never in the repo, in the game or on the server.
- Small audio files ship with the game, are listed in `sw.js` ASSETS, and are cached for offline.
- **Playback:**
  - It never talks over itself: a new line waits for the last one, or cuts it cleanly.
  - The voice ducks the engine.
  - Nothing plays behind the picker, but the picker's own lines (v255: a card's name, said at its tap).
  - It stops when he leaves; this is a row in the leaving matrix.
- **The lines:**
  - Short sentences, real words, for a four-year-old.
  - Each step's line plays as the step starts.
  - A varied cheer plays when he does a step, never the same one twice in a row.
    - (v252, the parent, after he played all five) the cheers are mostly SPECIFIC to what he just did ("Doors
      open!", "Perfect catch!"), with a few general ones mixed in; never the same cheer twice in one mission; and
      "Mission Control is so proud!" only once, at the very end, right before the celebration (see "The cheers" below).
  - If he stalls, a gentle spoken hint comes before the ghost hand.
- **One act first, the satellite.** Ship it, then stop until the parent has watched him play.
  - Done (v245). The parent watched him play it on 2026-12-12; the other four acts and the mission names
    followed in v247, the same way (`cockpit/js/voice.js`, its table `VO_ACTS`, by each act's row keys).
- **Memory** (v247, the iPad): only the chosen act's lines are decoded at a time, with the five names; choosing
  another act or leaving the shuttle drops them. (v252) The act's lines include its own cheers, the general ones and
  "so proud"; no other act's cheers are decoded.

## The satellite act's script (APPROVED by the parent, 2026-12-12, with their three changes)

Pacing (the parent): each cheer lasts one to two seconds, and a short breath comes before the next
step's line, so it never feels like non-stop talking.

Voice: **Brian** (ElevenLabs premade, the warm man), chosen by the parent on 2026-12-12 from three
recordings of the opening line. Every line of every act is recorded in it (`VOICE` in
`scripts/voice_record.py`). The satellite act's 31 lines were recorded on 2026-12-12 with
`voice_record.py --sat`: 794 KB in all, cheers 0.9-1.9 s, opening 9.7 s, celebration 9.2 s.

**Opening**, as the act starts:
- "Hello, pilot! This is Mission Control. Today we're taking a new satellite up to space. It will
  take pictures of the whole Earth, so people can see the clouds and the weather. Let's go!"

**One line per step**, as the step starts:
1. Doors: "First, open the big doors, so the satellite can get out. Hold your finger down, and
   keep holding."
2. Choose: "Look, three satellites! Which one shall we send? Tap the one you like."
3. Reach: "Now move the robot arm over to the satellite. Bring its hand right to the top."
4. Capture: "Look through the arm's camera. Put the mark in the circle, and the hand will grab
   on."
5. Lift: "Got it! Now lift it up, up, out of the shuttle. Gently!"
6. Antennas: "The satellite needs its antennas, so it can talk to us. Tap each one to pop it out."
7. Wings: "Now its solar wings. They catch the sunshine to make power. Slide along each wing to
   open it."
8. Release: "It's ready! Hold the hand to let go, and it floats free."
9. Back: "Its rocket is about to fire, so let's give it room. Move the shuttle back into the ring,
   nice and safe."
10. Booster: "Time to light its rocket and send it up high! Hold your finger on it, for three, two,
    one."

**Cheers**, one per finished step: v245-v250's eight shared cheers ("Great job!" ... "Mission Control is so proud!")
were replaced in v252 by the cheers below (`### act cheers`), most of them the step's own.

**Hints**, if he stalls, before the ghost hand:
1. Doors: "Put your finger down anywhere, and hold it there."
2. Choose: "Just tap a satellite. Any one you like."
3. Reach: "Drag the arm's hand to the satellite."
4. Capture: "Drag the mark into the big circle."
5. Lift: "Drag up to lift it out."
6. Antennas: "Tap the folded antennas."
7. Wings: "Slide your finger along the wing."
8. Release: "Hold your finger on the hand."
9. Back: "Drag the shuttle back into the ring."
10. Booster: "Hold your finger on the satellite, and don't let go."

**The 3-2-1**, spoken over the hold: "Three... two... one..."

**The celebration**, as it climbs away and the picture arrives:
- "Lift off! Look at it go! Our satellite is in space. And look, it just sent us its very first
  picture of the Earth. You did that, pilot. Mission complete!"

That is 31 lines in all, about 1,700 characters.

## The other four acts (the parent, 2026-12-12: "The voice works: he and his dad both like it.")

The parent's brief: the same voice (Brian), the same tone and amount of talking as the satellite act. Each step gets one
short line saying what is happening and WHY, with praise when he does it, and quiet while he works. The long acts (the
rescue's 23 steps, the ride's 19) get one sentence a step, so the talking never runs on. The cheers were the satellite's
eight, shared (v252: see "The cheers"). When he taps a mission's card, Mission Control says its name (`names`).

These lines are recorded straight from this file. `scripts/voice_record.py --acts` reads every `- id: "text"` line under
a `### act <key>` heading, so this list IS the script. Change a line here and record again.

### act names
- satellite: "Deliver the satellite!"
- dock: "Dock with the space station!"
- telescope: "Fix the space telescope!"
- rescue: "Rescue the spinning satellite!"
- jetride: "Jetpack ride!"

## The picker (v255; the parent, 2026-12-13: "Add voice to the picker")

The parent's brief: "When he taps a vehicle, a voice says its name ("Helicopter!", "Speedboat!", "Space shuttle!"). When
he taps a place, it says the place ("New York!", "London!", "California!"). One or two words each, bright and quick, and
it never delays the start: the game goes as fast as it does now and the voice plays over it. If he taps quickly through
several, the newest one cuts off the last so they never pile up. Use the same voice as the mission names."

- **Every card speaks.** Each vehicle card says its name; each place card says its place (the place screen's and the
  globe's: New York, California, London); the rocket's destination cards say where it is going; the shuttle's mission
  cards say the mission's name (`### act names`, as since v247). A vehicle with one place starts at once and says only
  its own name.
- **Real vehicles get their real names** (the parent, 2026-12-24: "real vehicles get their real names from now on"), here and
  in every mission; the rest are plain words a four-year-old says. Two cards that differ never say the same thing.
- **Never in the way.** The start happens at the tap, the same frame as with no voice; the line plays over it, and keeps
  playing behind the next screen and into the game.
- **Ready before his first touch** (v256; the parent, 2026-12-13: "Don't leave the silent-first-tap risk to chance.
  The picker names are tiny: download and decode all of them while the game is loading, before his first touch, so the
  only thing waiting on the touch is permission to play. Keep them in the service worker's cache so later launches have
  them instantly. If a name still isn't ready when he taps, play it as soon as it is, as long as he's still on the
  picker, instead of dropping it after a second."). All 23 are fetched and decoded while the page loads, with no
  touch, in a decoder of their own; the game's audio is still switched on by his first touch, as ever. They are in the
  service worker's cache (`sw.js` `ASSETS`), asked for at exactly that URL.
- **A name not ready at his tap** plays the frame it is, with no time limit, **while he is still on the picker** (any
  of its screens up). Once he has left the picker (the game started) it is dropped: a name never arrives late over the
  game. The one exception is his very first touch: a name already decoded, waiting only for the audio to be allowed to
  play, is said over the start if that comes within `TUNE.voice.pickUnlock`. The page hidden drops whatever waits. One
  waits at most: the newest. A decode that fails is tried once more, then left; nothing waits on it.
- **The newest tap wins.** A tap stops whatever picker line or mission name is speaking (faded over `cutFade`) and says
  its own. Nothing queues. A mission card's name cuts the shuttle card's line, and the act's opening still waits for
  the name (v247).
- The lines live in `cockpit/audio/voice/picker/` (`VO_PICK` in `cockpit/js/voice.js`), are decoded as the page
  loads (they are small) and are kept for the session.

### act picker
- car: "Tesla Model Y!"
- cybertruck: "Cybertruck!"
- corvette: "Corvette!"
- monster: "Monster truck!"
- sled: "Rocket sled!"
- crane: "Big crane!"
- hero: "Captain Kite!"
- speedboat: "Speedboat!"
- yacht: "Big boat!"
- prop: "Little plane!"
- helicopter: "Helicopter!"
- starship: "Starship!"
- rocket: "Rocket!"
- heavy: "Big rocket!"
- shuttle: "Space shuttle!"
- airlinerDelta: "Delta!"
- airlinerEmirates: "Emirates!"
- fighter: "Fighter jet!"
- ny: "New York!"
- ca: "California!"
- ldn: "London!"
- moon: "The Moon!"
- mars: "Mars!"
- station: "Space station!"

## Captain Kite's whoops (v276; the parent, 2026-12-22: "a younger boy's voice")

- **A boy's voice, his own, for these lines only.** The service's own voices have no boy, so they are the bright young
  voice of the samples (Jessica, `cgSgspJ2msm6clMCkdW9`) raised to a boy's pitch on this Mac (`voice_record.py --acts
  hero`, ffmpeg). His card's name stays Brian's.
- **When:** now and then, at the fast bottom of a swing or a big letting-go: at most one in `TUNE.hero.voice.gap` seconds,
  and not every time (`odds`). Never the same one twice running.
- **Never over anything:** a whoop never waits and never cuts; with any line speaking (his card's name), it is not said.
  It stops with him: the picker, another vehicle, the page hidden (`voHeroFrame`; the leaving matrix).
- In `cockpit/audio/voice/hero/` (`VO_HERO` in `voice.js`), fetched when he is first picked. Not there: silent.
- **His name and colours** are each in one place: the `hero` line of `### act picker`, and `TUNE.hero.suit`.

### act hero
- woohoo: "Woo-hoo!"
- whee: "Wheee!"
- herewego: "Here we go!"
- yippee: "Yippee!"

## The planes' tower (v269; the parent, 2026-12-13, QUEUE.md 1b)

The parent's brief: "the planes' tower voice (Matilda): cleared for take-off, lined up to land, a touchdown cheer, a
hello at a new city or airport, quiet while flying."

- **Voice: Matilda** (ElevenLabs premade, `XrExE9yKIg1WjnnlVkGX`), a warm woman, the airport's tower talking to a
  little pilot. Mission Control stays Brian. `scripts/voice_record.py --acts tower` records this section in her voice.
- **The planes only**: the little plane, both jets and the fighter (`vehKind() === "plane"`; not the helicopter, the
  rockets, the shuttle, dad's jet or a race).
- **When she speaks**, and nowhere else:
  - the take-off: as he starts the take-off roll (his finger down on the runway: TAXI to ROLL);
  - lined up: as an approach to a runway begins (flight.js's approach latch rising), once an approach;
  - the touchdown: the wheels on the runway (a landing, `flags.touchdown`);
  - the hello: the first time this session he flies into range of an airport's city he was not at (the one he starts
    from counts as been-to). Same frame as "lined up" (the skip button puts him on the approach): the hello wins.
- **Quiet while flying** otherwise. Never a word on a bang (a crash cuts her and says nothing), in dad mode, behind the
  picker, or with the page hidden. One line at a time: the newest of hers cuts the last (but "lined up" never cuts her hello: flying straight in,
  the approach latches a few seconds after it, so it waits for the hello, up to `TUNE.voice.tower.helloHold`); a newer
  card tap cuts hers.
  She never talks over Brian: if a picker line or a mission name is speaking, her line waits up to
  `TUNE.voice.tower.wait`, else is dropped. Nothing waits on her: the game never does.
- A few of each, so it does not repeat: never the same one twice in a row (the voice's own stream).
- The lines are decoded as the page loads, with the picker's (small), so the first take-off is never silent.

### act tower
- takeoff1: "Cleared for take-off!"
- takeoff2: "All clear, pilot. Up you go!"
- takeoff3: "Runway's clear. Off you go!"
- landing1: "Lined up. Nice and steady!"
- landing2: "There's the runway. Nice and gentle!"
- landing3: "Right on the line. Lovely!"
- touchdown1: "Lovely landing!"
- touchdown2: "Touchdown! Well done, pilot!"
- touchdown3: "What a smooth landing!"
- hello_ny1: "Hello, pilot! Welcome to New York!"
- hello_ny2: "Hello from New York!"
- hello_ca1: "Hello, pilot! Welcome to California!"
- hello_ca2: "Hello from California!"
- hello_ldn1: "Hello, pilot! Welcome to London!"
- hello_ldn2: "Hello from London!"

## The cheers (v252; the parent, 2026-12-13: "Mission Control is so proud" came up too often)

He played all five voiced missions and loved the voice; the one complaint was the same cheer again and again. So:

- **Specific first.** Each step has its own cheer (or two), saying what he just did: "Doors open!", "Perfect catch!",
  "In the bag!". About one cheer in four is a general one instead ("Great job!"), for variety.
- **Never twice in one mission**, and so never twice in a row. Within an act no two steps share a cheer, so every
  step always has one left to say.
- **"Mission Control is so proud!" once, at the very end:** it is no longer a step's cheer. It is said right before
  the celebration (the satellite: between the celebration's two halves, as the first picture arrives).
- Every step still gets a cheer (the act's last step gets the celebration instead, as before).
- Same voice (Brian), same tone, short: one to five words.

The map, by each act's row keys (`VO_ACTS[act].cheers` in `cockpit/js/voice.js`; `*` = the general pool):

| act | row: cheer(s) |
|---|---|
| satellite | doors: doors_open; choose: good_choice; reach: right_there; capture: perfect_catch; lift: up_it_goes; antennas: antennas_out; wings: wings_open; release: its_free; back: nice_and_safe |
| dock | approach: here_it_comes; lock: found_it; park: perfect_parking; flip: all_fixed; arc: round_we_go; cross: right_on_target; hooks: were_docked; hatch: door_open; bell: ding_dong; module: its_in; bags: all_packed |
| telescope | star: here_it_comes; capture: got_it; lower: nice_and_gentle; astronaut: all_aboard; carry: right_there; bolts: bolts_out; camera: new_camera; wing: new_wing; gyros: all_in; release: back_to_work |
| rescue | jetpack: strapped_in; fly: through_the_hoops; approach: nice_and_close; spin: no_more_spinning; thrusters: all_quiet; debris: in_the_bag; probe: got_it; fuel: full_tank; panel: lid_open; plugs: plugged_in; antenna: nice_and_straight; wipe: sparkly_clean; patch: hole_patched; rivets: nice_and_tight; dish: facing_home; crank: charged_up; wake: rise_and_shine; unplug: cables_free; photo: great_picture; choose: good_choice; carry: hooked_on (home) / rocket_on (boost); ret: welcome_back |
| jetride | clip: clipped_on; go: off_we_go; hoops: through_the_hoops; wave: hello_camera; window: squeaky_clean; pilot: pilot_waved; tools: tools_away; loop: what_a_loop; sparkles: pop_pop; lights: lights_on; tail: up_at_tail; bell: ding_ding; slalom: zig_zag; earth: look_glow; stars: twinkle; comet: whoosh; swoop: home_again; land: soft_landing |
| every act | `*`: great_job, you_did_it, perfect, well_done, brilliant, thats_it, nice_flying; at the end: so_proud |

### act cheers
- doors_open: "Doors open!"
- good_choice: "Good choice!"
- right_there: "Right there!"
- perfect_catch: "Perfect catch!"
- up_it_goes: "Up it goes!"
- antennas_out: "Antennas out!"
- wings_open: "Wings open!"
- its_free: "It's floating free!"
- nice_and_safe: "Nice and safe!"
- here_it_comes: "Here it comes!"
- found_it: "Found it!"
- perfect_parking: "Perfect parking!"
- all_fixed: "All fixed!"
- round_we_go: "Round we go!"
- right_on_target: "Right on target!"
- were_docked: "We're docked!"
- door_open: "The door is open!"
- ding_dong: "Ding dong! Hello!"
- its_in: "It's in!"
- all_packed: "All packed away!"
- got_it: "Got it!"
- nice_and_gentle: "Nice and gentle!"
- all_aboard: "All aboard!"
- bolts_out: "Bolts out!"
- new_camera: "New camera in!"
- new_wing: "A shiny new wing!"
- all_in: "All in!"
- back_to_work: "Back to work, telescope!"
- strapped_in: "Strapped in!"
- through_the_hoops: "Through the hoops!"
- nice_and_close: "Nice and close!"
- no_more_spinning: "No more spinning!"
- all_quiet: "All quiet!"
- in_the_bag: "In the bag!"
- full_tank: "Full tank!"
- lid_open: "Lid open!"
- plugged_in: "Plugged in!"
- nice_and_straight: "Nice and straight!"
- sparkly_clean: "Sparkly clean!"
- hole_patched: "Hole patched!"
- nice_and_tight: "Nice and tight!"
- facing_home: "Facing home!"
- charged_up: "All charged up!"
- rise_and_shine: "Rise and shine!"
- cables_free: "Cables free!"
- great_picture: "Great picture!"
- hooked_on: "Hooked on!"
- rocket_on: "Rocket on!"
- welcome_back: "Welcome back!"
- clipped_on: "Clipped on!"
- off_we_go: "Off we go!"
- hello_camera: "Hello, camera!"
- squeaky_clean: "Squeaky clean!"
- pilot_waved: "The pilot waved back!"
- tools_away: "Tools away!"
- what_a_loop: "What a loop!"
- pop_pop: "Pop, pop, pop!"
- lights_on: "Lights on!"
- up_at_tail: "Up at the tail!"
- ding_ding: "Ding, ding, ding!"
- zig_zag: "Zig, zag, zoom!"
- look_glow: "Look at them glow!"
- twinkle: "Twinkle, twinkle!"
- whoosh: "Whoosh!"
- home_again: "Home again!"
- soft_landing: "Soft landing!"
- great_job: "Great job!"
- you_did_it: "You did it!"
- perfect: "Perfect!"
- well_done: "Well done, pilot!"
- brilliant: "Brilliant!"
- thats_it: "That's it!"
- nice_flying: "Wow, nice flying!"
- so_proud: "Mission Control is so proud!"
- lift_off: "We have lift off!"
- over_we_go: "Over we go!"
- ship_is_lit: "The ship is lit!"
- bye_booster: "Bye bye, booster!"
- turned_round: "All turned round!"
- flying_home: "It's flying home!"
- steady_now: "Steady as can be!"
- slowing_down: "It's slowing down!"
- arms_wide: "Arms open wide!"
- caught_it: "Clang! You caught it!"
- honk_honk: "Honk, honk! Hooray!"
- off_you_pop: "Off to space they go!"
- round_the_world: "All the way round the world!"
- belly_first: "Belly first!"
- stacked_up: "All stacked up!"

### act dock
- open: "Hello again, pilot! This is Mission Control. Today we're flying to the space station, where astronauts live and work. They need new supplies, and we're bringing them. Let's go!"
- step1: "Follow the dotted path, and the space station will come to meet us."
- step2: "Hold your finger down, so our radar can find the station."
- step3: "Now park the shuttle in the glowing box, right under the station."
- step4: "Let's check our heat tiles. They keep us safe. Tap each patch to fix it."
- step5: "Fly round to the front of the station, where the door is. Pull along the track."
- step6: "Time to dock! Put our cross on the station's cross, and keep it there."
- step7: "We're touching! Hold your finger down, and the hooks will hold us tight."
- step8: "Turn the wheel, to open the door into the station."
- step9: "Ring the bell, to say hello to the astronauts!"
- step10: "Now the big cargo box. Move the arm to take it round to its spot."
- step11: "These bags are full of food and supplies. Put each one in its matching shape."
- step12: "All done! Hold your finger down to let go, and we'll fly round to wave goodbye."
- hint1: "Drag along the dotted path."
- hint2: "Hold your finger down, and keep holding."
- hint3: "Drag the shuttle into the glowing box."
- hint4: "Tap the patch on the shuttle."
- hint5: "Pull along the curved track."
- hint6: "Drag your cross onto the other cross."
- hint7: "Hold your finger down."
- hint8: "Slide your finger round the wheel."
- hint9: "Tap the shiny bell."
- hint10: "Drag the arm's hand along the path."
- hint11: "Drag a bag to its shape."
- hint12: "Hold your finger down to let go."
- celebrate: "Goodbye, space station! The astronauts have everything they need, thanks to you. Mission complete!"

### act telescope
- open: "Hello, pilot! This is Mission Control. A big space telescope needs fixing. It takes pictures of stars far, far away, but its pictures have gone blurry. Let's go and fix it!"
- step1: "See that bright star? That's the telescope! Pull it closer."
- step2: "Look through the arm's camera. Put the mark in the circle to grab the telescope."
- step3: "Bring it down gently onto the turntable, so it holds still while we work."
- step4: "Now our astronaut climbs onto the robot arm, ready to work."
- step5: "Move the arm, and carry the astronaut to the telescope's door."
- step6: "Tap the three bolts, to open the door."
- step7: "Here's the old camera. Pull it out, and push the new one in."
- step8: "This old wing is broken. Hold to let it go, then pull out the shiny new one."
- step9: "These help the telescope point the right way. Put each one in its matching shape."
- step10: "It's fixed! Hold your finger down to send the telescope back to work."
- step11: "Look, its very first pictures! Tap to see the next one."
- hint1: "Drag the star along the dotted path."
- hint2: "Drag the mark into the big circle."
- hint3: "Drag the telescope down."
- hint4: "Drag the astronaut onto the arm."
- hint5: "Drag the arm to the glowing door."
- hint6: "Tap a bolt."
- hint7: "Drag the camera."
- hint8: "Hold your finger down, then slide along the wing."
- hint9: "Drag a shape into its hole."
- hint10: "Hold your finger down."
- hint11: "Tap the picture."
- celebrate: "Wow, look how sharp they are! You fixed the telescope, pilot. Mission complete!"

### act rescue
- open: "Hello, pilot! This is Mission Control. Oh no, a satellite is broken, and it's spinning round and round. Let's fly out with a jetpack and save it!"
- step1: "First, the jetpack. Tap it, and tap the buckles to strap it on."
- step2: "Fly the astronaut through the hoops, out to the satellite."
- step3: "Get close to the satellite, nice and slow."
- step4: "It's spinning! Go round and round with it, the same way, to slow it down."
- step5: "Its little rockets are puffing. Tap each one to turn it off."
- step6: "A loose piece! Put it in the bag, so it can't float away."
- step7: "Push the probe into the cone, so we can hold on."
- step8: "It's out of fuel. Hold your finger down to fill it up."
- step9: "Tap the four latches, to open its lid."
- step10: "Plug in the cables. Each shape goes in its own hole."
- step11: "Its antenna is bent. Pull it straight, so it can talk to us."
- step12: "Its wings are dusty. Wipe them clean, so the sunshine can get in."
- step13: "There's a hole! Carry the patch over to cover it."
- step14: "Tap the rivets, to hold the patch on tight."
- step15: "Turn its dish to face home, toward the Earth."
- step16: "Wind the handle round and round, to charge it up."
- step17: "Now hold your finger down, and let's wake it up!"
- step18: "It's awake! Tap the cables to let them go."
- step19: "Tap the satellite to take its picture."
- step20: "Shall we take it home, or give it a rocket to fly away? Tap the one you like."
- step21home: "Tow it over to the shuttle."
- step21boost: "Bring the rocket to its cone."
- step22: "Time for our astronaut to fly home through the hoop."
- step23home: "Bring the satellite down into the shuttle, nice and gentle."
- step23boost: "Hold your finger down to light its rocket!"
- hint1: "Tap the jetpack."
- hint2: "Drag the astronaut along the path."
- hint3: "Drag the astronaut to the satellite."
- hint4: "Draw circles round the satellite."
- hint5: "Tap a puffing rocket."
- hint6: "Drag the piece into the bag."
- hint7: "Drag the probe into the cone."
- hint8: "Hold your finger down."
- hint9: "Tap a latch."
- hint10: "Drag a shape to its hole."
- hint11: "Drag the antenna straight."
- hint12: "Rub your finger along the wing."
- hint13: "Drag the patch onto the hole."
- hint14: "Tap a rivet."
- hint15: "Drag the dish round."
- hint16: "Draw circles round the handle."
- hint17: "Hold your finger down."
- hint18: "Tap a cable."
- hint19: "Tap the satellite."
- hint20: "Tap a picture."
- hint21home: "Drag it over to the shuttle."
- hint21boost: "Drag the rocket to the cone."
- hint22: "Drag the astronaut along the dotted path."
- hint23home: "Drag it down into the shuttle."
- hint23boost: "Hold your finger down, and don't let go."
- celebrate_home: "It's safe in our shuttle! We'll take it home and fix it all up. You saved it, pilot. Mission complete!"
- celebrate_boost: "Look at it go, all the way up to the stars! You saved it, pilot. Mission complete!"

### act jetride
- open: "Hello, pilot! This is Mission Control. Today is a fun day. Our astronaut gets to fly all around the shuttle with a jetpack! Let's go!"
- step1: "First, clip on the safety line, so our astronaut can't float away. Tap the hook."
- step2: "Now tap the astronaut to start the jetpack!"
- step3: "Fly through the glowing hoops!"
- step4: "There's a camera! Tap it, and wave hello."
- step5: "The window is dusty. Wipe it clean, so the pilot can see out."
- step6: "Tap the window, and say hi to the pilot!"
- step7: "Put the tools away in the toolbox, so they don't float off."
- step8: "Let's do a loop! Go round and round the astronaut."
- step9: "Fly out along the wing, and pop the sparkles!"
- step10: "Tap the wing lights, so other ships can see us."
- step11: "Now fly up to the tail."
- step12: "Ring the bell three times!"
- step13: "Zig and zag past the buoys, out to look at the Earth."
- step14: "Tap the cities, and watch them light up."
- step15: "Join the stars together. What picture do they make?"
- step16: "A comet! Tap it, and watch it zoom."
- step17: "Time to go home. Fly back through the last hoop."
- step18: "Hold your finger down to land, nice and soft."
- step19: "Tap the glow on the Earth's edge. Something is coming!"
- hint1: "Tap the yellow hook."
- hint2: "Tap the astronaut."
- hint3: "Drag along the dotted path."
- hint4: "Tap the camera."
- hint5: "Rub your finger on the window."
- hint6: "Tap the window."
- hint7: "Drag a tool to the toolbox."
- hint8: "Draw a circle round the astronaut."
- hint9: "Drag along the dotted path."
- hint10: "Tap a light."
- hint11: "Drag along the dotted path."
- hint12: "Tap the bell."
- hint13: "Drag along the dotted path."
- hint14: "Tap a city."
- hint15: "Drag from star to star."
- hint16: "Tap the comet."
- hint17: "Drag along the dotted path."
- hint18: "Hold your finger down."
- hint19: "Tap the glow."
- celebrate: "Good morning, sun! What a ride. You flew it all, pilot. Mission complete!"

## The rescues (v275; the parent, 2026-12-22: "a voice saying what is happening and why")

Mission Control's voice (Brian) tells the rescues of his other vehicles too (`js/rescuekit.js`). The opening is the radio
call, heard as the flare goes up. The cheers are the shuttle's own files; "so proud" is said once, before the celebration.

Recorded and installed on 2026-12-22 (`python3 scripts/voice_record.py --acts climber`, then
`node scripts/voice_install.js climber`); the monster truck's (act `bus`, v278) the same way, the same day. A rescue whose lines are not recorded yet plays with its cheers alone.

(v286) The rescues are built from parts, shuffled each time, as the robbers are: who needs help, where, what went wrong, a
surprise on the way, and who is waiting. A line with a second part to its name is said when that part is drawn; the lines
recorded before that still fit every mission, or one part (`open` is the climber's and the school bus's, `step1` the snowy
mountain's, the grey rocks' and the muddy field's), are kept as they are. `_all` is one line that took an older one's place.

### act climber
- open: "Calling the helicopter! A climber is stuck on top of the mountain, and can't get down. Can you help?"
- open_painter: "Calling the helicopter! A painter is stuck on top of the mountain, easel and all! Can you help?"
- open_baker: "Calling the helicopter! A baker is stuck on top of the mountain, with a great big wedding cake! Can you help?"
- open_tuba: "Calling the helicopter! A tuba player is stuck on top of the mountain. Oompah! Can you help?"
- step1: "Follow the glowing hoops, up to the mountain."
- step1_red: "Follow the glowing hoops, up to the tall red rock."
- step1_green: "Follow the glowing hoops, up to the green hill with the waterfall."
- step2_balloon: "Oh! The hot air balloon ran out of puff. Fly right over the top, so our rope can reach."
- step2_snowball: "Oh! A giant snowball rolled across the path. Fly right over the top, so our rope can reach."
- step2_ladder: "Oh! The long ladder broke in two. Fly right over the top, so our rope can reach."
- step3: "Tap the door to open it, and get the rope ready."
- step4_all: "Pull the hook down, nice and slow, all the way to the top of the mountain."
- step5_all: "The wind blew the hook away. Bring it back, over to those waving hands."
- step6_all: "Now tap, to clip on the safety belt, so nobody can fall."
- step7_goat: "Look! A little goat wants to come too! Pull them both up, up, up!"
- step7_gull: "A seagull is sitting on our rope! Never mind. Pull them up, up, up!"
- step7_gust: "Whee! A puff of wind, and up goes the umbrella! Pull them up, up, up!"
- step8_all: "Tap the door, and let everybody in where it's warm."
- step9_family: "The family is waiting. Follow the hoops home!"
- step9_dogs: "Three waggy dogs are waiting. Follow the hoops home!"
- step9_party: "Everybody is waiting with balloons. Follow the hoops home!"
- step10: "See the big green heart? Tap it to land."
- hint1: "Tap the glowing hoop."
- hint2: "Tap the ring over the mountain."
- hint3: "Tap the yellow door."
- hint4: "Drag your finger down."
- hint5_all: "Drag the hook to the waving hands."
- hint6_all: "Tap the ring, to clip on the belt."
- hint7: "Drag your finger up."
- hint8: "Tap the helicopter's door."
- hint9: "Tap the glowing hoop."
- hint10: "Tap the green heart."
- celebrate_family: "Home at last, with a rainbow and a great big hug! You flew up the mountain and saved the day."
- celebrate_dogs: "Home at last! Look at those dogs go, round and round and round! You saved the day."
- celebrate_party: "Home at last! Up, up and away go the balloons! You saved the day."

### act ship
- open_sailors: "Calling the speedboat! A ship full of sailors is drifting toward the rocks. Can you help?"
- open_cake: "Calling the speedboat! The baker's ship is drifting toward the rocks, with a giant wedding cake on board! Can you help?"
- open_duck: "Calling the speedboat! The toy ship is drifting toward the rocks, with the biggest rubber duck in the world! Can you help?"
- step1: "Follow the glowing hoops, out to the ship."
- step1_light: "Follow the glowing hoops, out to the little lighthouse."
- step1_palm: "Follow the glowing hoops, out to the island with the palm tree."
- step2_smoke: "Puff, puff, the engine is all smoky, and it stopped. Come in close to the front, so our rope can reach."
- step2_octopus: "A sleepy octopus is hugging the ship, and it can't go! Come in close to the front, so our rope can reach."
- step2_weed: "The ship is all tangled up in seaweed! Come in close to the front, so our rope can reach."
- step3: "Tap the sailor to throw the rope across."
- step4: "Good catch! Tap the yellow post, to tie the rope on tight."
- step5: "The rocks are behind the ship. Point your boat the other way, to the yellow float."
- step6: "Now pull! Pull the ship away from the rocks!"
- step7_dolphins: "It's off the rocks! And look, dolphins are jumping along with us! Tow the ship home, through the hoops."
- step7_gull: "It's off the rocks! And look, a seagull is riding on our rope! Tow the ship home, through the hoops."
- step7_seal: "It's off the rocks! And look, a seal climbed on board, clapping! Tow the ship home, through the hoops."
- step8: "This ship is too tall for the bridge. Tap the bridge to lift it up."
- step9_family: "The bridge is open, and the families are waiting! Tow the ship in, nice and easy."
- step9_band: "The bridge is open, and a band is playing for you! Tow the ship in, nice and easy."
- step9_dogs: "The bridge is open, and three waggy dogs are waiting! Tow the ship in, nice and easy."
- step10: "The ship is home. Tap the rope to let it go."
- hint1: "Tap the glowing hoop."
- hint2: "Tap the ring by the ship."
- hint3: "Tap the sailor."
- hint4: "Tap the yellow post."
- hint5: "Drag your boat to the yellow float."
- hint6: "Drag your finger away from the rocks."
- hint7: "Tap the glowing hoop."
- hint8: "Tap the bridge."
- hint9: "Tap the glowing hoop."
- hint10: "Tap the rope."
- celebrate: "Hooray! The ship is safe, and all the sailors are home. You pulled a great big ship with one little boat!"
- celebrate_band: "Hooray! The ship is safe. Boom, boom, toot! The band is playing just for you!"
- celebrate_dogs: "Hooray! The ship is safe, and those dogs are so happy they can't stop running round and round!"

### act bus
- open: "Calling the monster truck! A school bus slid off the road, and now it's stuck in the mud. Can you help?"
- open_band: "Calling the monster truck! The band's bus slid off the road, tuba and all, and now it's stuck in the mud. Can you help?"
- open_icecream: "Calling the monster truck! The ice cream bus slid off the road, and now it's stuck in the mud. Can you help?"
- step1: "Follow the glowing hoops, over to the muddy bus."
- step1_farm: "Follow the glowing hoops, over to the pumpkin field."
- step1_pond: "Follow the glowing hoops, over to the lily pond."
- step2_cow: "A cow stood in the road, and the bus slid right into the mud! Tap the yellow box, and back up close."
- step2_ducks: "The bus stopped for a family of ducks, and slid right into the mud! Tap the yellow box, and back up close."
- step2_tree: "A big tree fell across the road, and the bus slid into the mud! Tap the yellow box, and back up close."
- step3: "The bus can't get out by itself. Pull our strong hook out, nice and long."
- step4: "Now bring the hook over to the big red ring on the bus."
- step5: "Tap the hook to lock it, so it can't slip off."
- step6: "The wheels keep slipping in the mud. Slide the orange mats under them, so they can grip."
- step7_pig: "A muddy pig wants to help push! Ready? Pull! Pull the bus out of the mud!"
- step7_frog: "A great big frog jumped on the roof! Ready? Pull! Pull the bus out of the mud!"
- step7_goose: "A goose is sitting on the roof, honking! Ready? Pull! Pull the bus out of the mud!"
- step8: "The bus is free! Follow the hoops, and tow it back to the road."
- step9: "We're on the road again. Tap the hook to let the bus go."
- step10: "The families are waiting at the bus stop. Tap the bus, to wake it up!"
- step10_party: "A birthday party is waiting at the bus stop. Tap the bus, to wake it up!"
- step10_sheep: "Three woolly sheep are waiting at the bus stop. Tap the bus, to wake it up!"
- hint1: "Tap the glowing hoop."
- hint2: "Tap the ring to back up."
- hint3: "Drag the yellow hook to the bus."
- hint4: "Drag the hook to the red ring."
- hint5: "Tap the red ring."
- hint6: "Drag the orange mat to the wheel."
- hint7: "Hold the truck, and pull away from the bus."
- hint8: "Tap the glowing hoop."
- hint9: "Tap the hook."
- hint10_all: "Tap the bus."
- celebrate: "Hooray! Everybody is safe, and home in time for dinner. What a strong truck, and what a great driver!"
- celebrate_party: "Hooray! Just in time for the party, and there's cake for everybody! What a strong truck, and what a great driver!"
- celebrate_sheep: "Hooray! Baa, baa, baa! The sheep are jumping for joy! What a strong truck, and what a great driver!"

## The double catch (v285; the parent, 2026-12-24: "The voice tells it all")

Mission Control's voice (Brian) tells the Starship's long mission (`js/doublecatch.js`): the tower catches the booster, and
later the ship too. It is our own story, told after a real flight of 21 December 2026. The rocket has its real name, Starship
(the parent, 2026-12-24: real vehicles get their real names); no company or person is named, and there is no logo. Steps 1 to 12 are the first half (v285), with an ending of its own (`half`). Steps 13 to 24
are the second half (v289, `js/doublecatch2.js`), ending with `celebrate`. Record them all together:
`python3 scripts/voice_record.py --acts catch cheers` (separate words; it records every cheer again).
v289 plays all of them. `open` promises the ship's own catch (it took the place of the first half's own opening); `half` or `half2` is said as the truck
rolls the booster away, so a child who leaves there has had a whole ending.

- `safe` is said once, as the picture goes from the ship to the booster: why nobody is flying the ship.
- `hover` is said once if the arms are not lined up when the booster arrives. It is good news, never a mistake.
- `s_` lines are the surprises, shuffled in, one or two a flight: said as each one shows. `s_engine_ok` ends the engine's.
- `half` and `celebrate` each have a second one, so the ending is not the same twice running.
- The new cheers are the last fifteen of `### act cheers`, from `lift_off` to `stacked_up`.

### act catch
- open: "Calling Starship! Today we'll try something amazing. We'll fly to space, and the tower will catch you when you come home!"
- step1: "All the engines are ready. Hold the big fire button, and lift off!"
- step2: "Up, up, up! Now drag to tip the rocket over, toward space."
- step3: "The bottom part is called the booster. It's nearly out of fuel. Tap the ship's engines, to light them."
- step4: "The ship can fly by itself now. Tap the booster, to let it go."
- step5: "The booster wants to go home. Drag to turn it all the way round."
- step6: "Now tap its engines, to fly back to the tower."
- step7: "It's falling fast! Tap the little wings at the top, to help it steer."
- step8: "Here comes the ground. Tap the engines, to slow it down!"
- step9: "Look, there's our tower! It has two giant arms. Tap them, to open them wide."
- step10: "Here it comes! Drag the arms under the booster. When the light turns green, they'll catch it."
- step11: "The tower is holding it tight! Tap the tower, to tell everybody."
- step12: "The booster worked hard, and now it needs a rest. Tap the truck, to roll it away."
- step13: "Back to you, in the ship! You're in space now. Tap the engines, to switch them off."
- step14: "We brought some satellites with us. Tap the little door, to open it."
- step15: "Tap each satellite, to slide it out into space."
- step16: "One of them has a camera, and it's looking at you! Tap the picture, to see your ship."
- step17: "Let's go all the way round the Earth. Drag the world, to fly round it."
- step18: "Time to go home. Tap the engines, to slow the ship down."
- step19: "Now drag the ship flat, so its belly goes first. The belly keeps us safe from the heat."
- step20: "The air is glowing orange, all around us! Drag to keep the ship steady."
- step21: "There's the tower again! Drag the ship, to point it that way."
- step22: "We're falling on our tummy! Tap the three engines, to flip the ship up straight."
- step23: "The same tower, and the same big arms. Drag them under the ship!"
- step24: "One last job. Tap the ship, to put it back on top of its booster."
- hint1: "Put your finger on the fire button, and hold it."
- hint2: "Drag your finger, and the rocket tips over."
- hint3: "Tap the ship's engines."
- hint4: "Tap the booster."
- hint5: "Drag your finger, and the booster turns."
- hint6: "Tap the booster's engines."
- hint7: "Tap the little wings."
- hint8: "Tap the booster's engines."
- hint9: "Tap the tower's arms."
- hint10: "Drag your finger, and the arms move. Put them under the booster."
- hint11: "Tap the tower."
- hint12: "Tap the truck."
- hint13: "Tap the ship's engines."
- hint14: "Tap the little door."
- hint15: "Tap a satellite."
- hint16: "Tap the picture."
- hint17: "Drag your finger across the world."
- hint18: "Tap the engines."
- hint19: "Drag your finger, and the ship tips over."
- hint20: "Drag your finger, to hold the ship steady."
- hint21: "Drag the ship over to the tower."
- hint22: "Tap the engines."
- hint23: "Drag your finger, and the arms move. Put them under the ship."
- hint24: "Tap the ship."
- safe: "Your ship keeps flying up, all by itself. Let's look after the booster."
- hover: "It isn't over the arms yet, so it's waiting for you. Take your time."
- boom: "Boom, boom! That's the sound of coming home really, really fast."
- s_engine: "Uh oh, one engine won't light. That's okay! The other engines will help."
- s_engine_ok: "The other engines saved it. That's what friends are for!"
- s_wind: "It's a windy day! The wind is pushing, so keep the arms under it."
- s_night: "It's night time. Look at the tower, all lit up!"
- s_fog: "It's so foggy! Look for the bright lights on the tower."
- half: "You caught a rocket, right out of the sky! The booster is home, and your ship is on its way to space."
- half2: "What a catch! The horns are honking, the lights are flashing, and it's all because of you."
- celebrate: "The booster is home, and the ship is home. You caught the whole rocket! And now it's ready to fly again."
- celebrate2: "You flew to space, you went round the whole world, and the tower caught you. Welcome home, pilot!"

## Captain Kite's robbers (v283; the parent, 2026-12-24: "The voice says who they are and what they took")

Brian again, for a mission built out of parts: a line with a second part to its name is one of several, picked with the part
(what was taken, how that robber runs), so no two missions in a row sound the same. The robbers, NOODLE NICK (tall and thin,
on the roofs) and PUDDING PAUL (short and round, down on the street), never speak: they grumble, and that is made in the
game, not recorded. Kite's whoops are his own, as they were. The cheers here are the mission's own files (`cheerN`).
Record: `python3 scripts/voice_record.py --acts robbers`, then `node scripts/voice_install.js robbers`.

### act robbers
- open_cake: "Calling Captain Kite! Two silly robbers took the baker's giant cake! Can you catch them?"
- open_trumpet: "Calling Captain Kite! Two silly robbers took the golden trumpet from the music shop! Can you catch them?"
- open_teddy: "Calling Captain Kite! Two silly robbers took the biggest teddy bear in the toy shop! Can you catch them?"
- step1_tiptoe: "Swing to the yellow arrow. It's Noodle Nick, tiptoeing over the roofs!"
- step1_hop: "Swing to the yellow arrow. It's Noodle Nick, hopping over the roofs like a frog!"
- step1_twirl: "Swing to the yellow arrow. It's Noodle Nick, twirling over the roofs like a dancer!"
- step2: "There he goes! Point right at him, and your yellow line will wrap him up."
- step3: "He's wrapped up like a present! Now swing him to the big blue light."
- step4: "This is the police station. Tap the chute, and down he goes!"
- step5_roll: "Oh! Nick's sack was full of rubber ducks! Pudding Paul has the real one, and he's rolling down the street like a ball!"
- step5_march: "Oh! Nick's sack was full of rubber ducks! Pudding Paul has the real one, and he's marching down the street!"
- step5_skip: "Oh! Nick's sack was full of rubber ducks! Pudding Paul has the real one, and he's skipping down the street!"
- step5_tub: "Oh! Nick's sack was full of rubber ducks! Pudding Paul has the real one, and he's driving away in a bathtub on wheels!"
- step6: "He's puffing already! Point right at him, and wrap him up too."
- step7: "Look at his little legs wiggle! Swing him to the big blue light."
- step8: "One more for the police station. Tap the chute!"
- step9_cake: "Now let's take the cake home, so everybody can have some. Tap the cake!"
- step9_trumpet: "Now let's take the trumpet home, so we can hear it play. Tap the trumpet!"
- step9_teddy: "Now let's take the teddy bear home, for a great big hug. Tap the teddy!"
- hint1: "Hold your finger on the yellow arrow."
- hint2: "Hold your finger on the robber."
- hint3: "Hold your finger on the blue light."
- hint4: "Tap the big round chute."
- hint5: "Hold your finger on the yellow arrow."
- hint6: "Hold your finger on the robber."
- hint7: "Hold your finger on the blue light."
- hint8: "Tap the big round chute."
- hint9: "Tap the ring, to give it back."
- cheer1: "You found him!"
- cheer2: "All wrapped up!"
- cheer3: "Special delivery!"
- cheer4: "Down the chute! Clang!"
- cheer5: "There he is!"
- cheer6: "Round and round, and a bow on top!"
- cheer7: "Two silly robbers!"
- cheer8: "In he goes! Clang!"
- celebrate_cake: "Hooray for Captain Kite! The cake is home, and there's a slice for everybody. Well, not for those two!"
- celebrate_trumpet: "Hooray for Captain Kite! The golden trumpet is home, and the whole city wants to dance!"
- celebrate_teddy: "Hooray for Captain Kite! The teddy bear is home, and it's hugs for everybody!"

## Captain Kite's cat on the roof, and the runaway balloon (v293; the parent, 2026-12-24)

Brian again, two missions of parts like the robbers: a line with a second part to its name goes with that part, and each surprise has a step of
its own, so one mission says about eight of these. The cats are PUMPKIN (round and ginger, the baker's), SOCKS (a little black kitten with
white paws, Rosie's) and BUTTON (grey and very fluffy, Granny Pearl's). Animals never speak: their mews, purrs and quacks are made in the game.
Say the names softly; the cat is shy, never frightened. Record: `python3 scripts/voice_record.py --acts cat balloon`, then
`node scripts/voice_install.js cat` and `node scripts/voice_install.js balloon`.

### act cat
- open_pumpkin: "Calling Captain Kite! Pumpkin the cat climbed up on a roof to look at the view, and she can't find the way down. Can you help her?"
- open_socks: "Calling Captain Kite! Little Socks the kitten ran after a butterfly, all the way up on to a roof! Can you bring her home?"
- open_button: "Calling Captain Kite! Button is the fluffiest cat in New York, and she's up on a roof all by herself. Can you help her?"
- step1_tower: "Swing to the yellow arrow. She's sitting right on top of the water tower!"
- step1_garden: "Swing to the yellow arrow. She's in the garden on the roof, with all the flowers!"
- step1_washing: "Swing to the yellow arrow. She's sitting in the washing basket, next to somebody's spotty pants!"
- step2: "Shh! She's fast asleep. Tap her, to wake her up with a little tickle."
- step3: "The pigeons all want to be her friend! Tap them, so she has room to come to you."
- step4: "She's a bit shy. Tap her, to say hello."
- step5: "Oh! She hopped into a cardboard box, because cats love boxes. Swing after her!"
- step6: "She likes you! Tap her, and she'll climb up on to your head."
- step7_pumpkin: "Hold on tight, Pumpkin! The baker is waiting down on the street. Swing to the yellow light."
- step7_socks: "Hold on tight, Socks! Rosie is waiting down on the street. Swing to the yellow light."
- step7_button: "Hold on tight, Button! Granny Pearl is waiting down on the street. Swing to the yellow light."
- step8_pumpkin: "The baker missed her so much! Tap the baker, to give Pumpkin back."
- step8_socks: "Rosie missed her so much! Tap Rosie, to give Socks back."
- step8_button: "Granny Pearl missed her so much! Tap Granny Pearl, to give Button back."
- step9_milk: "All the cats in the street want to say thank you. Tap the giant bowl of milk!"
- step9_wool: "All the cats in the street want to play. Tap the giant ball of wool!"
- step9_nap: "What a big day for a cat! Tap the giant cushion, so everybody can have a rest."
- hint1: "Hold your finger on the yellow arrow."
- hint2: "Tap the sleepy cat."
- hint3: "Tap the pigeons."
- hint4: "Tap the cat."
- hint5: "Hold your finger on the cardboard box."
- hint6: "Tap the cat, and she'll come to you."
- hint7: "Hold your finger on the yellow light."
- hint8: "Tap the ring, to give her back."
- hint9_milk: "Tap the big bowl."
- hint9_wool: "Tap the big ball of wool."
- hint9_nap: "Tap the big cushion."
- cheer1: "There she is!"
- cheer2: "Good morning, sleepy cat!"
- cheer3: "Bye bye, pigeons!"
- cheer4: "She's waving her tail!"
- cheer5: "If she fits, she sits!"
- cheer6: "You're wearing a cat for a hat!"
- cheer7: "Down safe and sound!"
- cheer8: "What a big cuddle!"
- celebrate_milk: "Hooray for Captain Kite! She's home, and there's milk for everybody. Listen to all that slurping!"
- celebrate_wool: "Hooray for Captain Kite! She's home, and round and round they go. Silly cats!"
- celebrate_nap: "Hooray for Captain Kite! She's home, and warm, and purring. Sweet dreams, little cats."

### act balloon
- open_snail: "Calling Captain Kite! The giant snail balloon has come untied, and it's floating away over the city! Can you catch it?"
- open_octopus: "Calling Captain Kite! The giant octopus balloon has let go with all eight legs, and it's floating away! Can you catch it?"
- open_bunch: "Calling Captain Kite! A big bunch of balloons has blown away, and it's floating over the city! Can you catch it?"
- step1_zigzag: "Swing to the yellow arrow. It's wobbling from side to side, right between the towers!"
- step1_bob: "Swing to the yellow arrow. It's going up and down, up and down, like a yo-yo!"
- step1_round: "Swing to the yellow arrow. It's floating round and round, like a merry-go-round!"
- step2: "There it is! Point at the red bow, and your yellow line will catch the string."
- step3: "Pffft! The air came out, and it whizzed away! Point at the red bow, and catch it again."
- step4: "Look who's asleep on top! Tap the duck, to say good morning."
- step5: "It's so big that it wants to fly. Tap the red bow, and hold on tight!"
- step6_poppy: "Now let's take it home, because it's Poppy's birthday. Swing to the yellow light."
- step6_drum: "Now let's take it home, because the drummer is waiting for it. Swing to the yellow light."
- step6_seller: "Now let's take it home, because the balloon man is looking for it. Swing to the yellow light."
- step7: "Here we are! Tap the ring, to tie the balloon up tight."
- step8: "It's gone a bit floppy. Tap the red pump, to fill it up with air. Puff, puff, puff!"
- step9_hundred: "Something is wiggling in that basket! Tap it, to see what's inside."
- step9_parade: "It's time for the balloon parade! Tap the big drum, to start it."
- step9_bounce: "It's so big and so bouncy! Tap it, and everybody can bounce."
- hint1: "Hold your finger on the yellow arrow."
- hint2: "Hold your finger on the red bow."
- hint3: "Hold your finger on the red bow, and catch it again."
- hint4: "Tap the sleepy duck."
- hint5: "Tap the red bow."
- hint6: "Hold your finger on the yellow light."
- hint7: "Tap the ring."
- hint8: "Tap the red pump."
- hint9_hundred: "Tap the basket."
- hint9_parade: "Tap the big drum."
- hint9_bounce: "Tap the balloon."
- cheer1: "Wow, it's enormous!"
- cheer2: "You caught the string!"
- cheer3: "Got it! No more whizzing about!"
- cheer4: "Quack! The duck wants to come too!"
- cheer5: "Wheee! Up over all the roofs!"
- cheer6: "Special delivery!"
- cheer7: "Nice and tight!"
- cheer8: "As big as a bus!"
- celebrate_hundred: "Hooray for Captain Kite! A hundred little balloons, all the way up to the sky!"
- celebrate_parade: "Hooray for Captain Kite! Boom, boom, boom! That's the best parade in the whole city!"
- celebrate_bounce: "Hooray for Captain Kite! Boing, boing, boing! Everybody's bouncing, all because of you!"
