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
