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
  - Nothing plays behind the picker.
  - It stops when he leaves; this is a row in the leaving matrix.
- **The lines:**
  - Short sentences, real words, for a four-year-old.
  - Each step's line plays as the step starts.
  - A varied cheer plays when he does a step, never the same one twice in a row.
  - If he stalls, a gentle spoken hint comes before the ghost hand.
- **One act first, the satellite.** Ship it, then stop until the parent has watched him play.
  - Done (v245). The parent watched him play it on 2026-12-12; the other four acts and the mission names
    followed in v247, the same way (`cockpit/js/voice.js`, its table `VO_ACTS`, by each act's row keys).
- **Memory** (v247, the iPad): only the chosen act's lines are decoded at a time, with the eight cheers and the
  five names; choosing another act or leaving the shuttle drops them.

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

**Cheers**, one per finished step, varied, never the same twice running:
- "Great job!"
- "You did it!"
- "Perfect!"
- "Well done, pilot!"
- "Wow, nice flying!"
- "That's it!"
- "Brilliant!"
- "Mission Control is so proud!"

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
rescue's 23 steps, the ride's 19) get one sentence a step, so the talking never runs on. The cheers are the satellite's
eight, shared. When he taps a mission's card, Mission Control says its name (`names`).

These lines are recorded straight from this file. `scripts/voice_record.py --acts` reads every `- id: "text"` line under
a `### act <key>` heading, so this list IS the script. Change a line here and record again.

### act names
- satellite: "Deliver the satellite!"
- dock: "Dock with the space station!"
- telescope: "Fix the space telescope!"
- rescue: "Rescue the spinning satellite!"
- jetride: "Jetpack ride!"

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
