# Queue — open items only, his requests first

Top to bottom is the order. When an item ships, delete it here; the CHANGELOG records it. Everything
before 2026-12-11 (done items, old notes Q-1 to Q-45) is archived at the end of `CHANGELOG.md`.

## His requests

00. **FIRST, before anything else ships: everything he must touch is on screen and clear**
    (playtest 2026-12-12, on the iPad).
    - The bugs:
      - In some steps the thing to drag sits in the top right, off the edge or under the strip
        or the buttons.
      - One was covered by the fly-home button.
    - Fix the cause, in the kit: each step's camera frames every target and its destination fully
      on screen, with a margin, clear of every button, the picture strip and the dials. Where it
      can't, move the object or the button.
    - One check walks every step of every act and the big flight:
      - on iPad portrait and landscape, chase and seat;
      - at each step's start and all through the drag.
    - Run the check on the live acts, list what it catches, fix it all, and ship it as its own
      release today. v244 waits behind it.
0. **Mission Control's voice: the satellite act first** (playtest 2026-12-12; starts after v244
   ships). He follows the steps without knowing what or why. Full brief and script in `VOICE.md`.
   - Record only the script the parent approved, with one voice.
   - Ship it, then STOP. The parent watches him play before the other acts and the big flight.

1. **The shuttle's acts** (from "longer?", 2026-12-07; the parent's plan 2026-12-09). Each act is
   brisk: about 2 minutes, about ten steps, no held pull over about 5 s. One release each, in this
   order:
   - [ ] **The big flight.** 3 or 4 different acts chained with a short steering leg between
     them, plus a "big flight" card choosing acts he did not do last time.
   - [ ] **Patches**, one per act, and the wall. Then replays, surprises and the lamps, where the
     parent places them (ask then).
2. **Art sprint** (the parent, 2026-12-12; the whole brief is in `ART.md`). Right after the
   jetpack ride and the big flight, ahead of the patches. Make it look toy-like, warm and rich
   without losing readability, on r128 with no build step.
   - Step 1: a `?bench=1` page measured on the real iPad, which the parent photographs. It sets
     every rendering rule.
   - Step 2: the New York runway slice, in ten one-commit steps with before and after pictures.
   - Then day / dusk / night next to `reference/look-target.png`. Roll it across the world one
     place per release, only if the parent says it is clearly better.
3. **PARKED: rescues with his other vehicles** (the parent, 2026-12-12). Don't start until the
   parent says how the shuttle's satellite rescue (v242) went with him. Same act format: about
   2 minutes, about ten brisk steps, a big payoff, nobody ever hurt.
   - The helicopter winches a climber off a peak, or lifts a broken-down car.
   - The speedboat tows a drifting ship off the rocks.
   - The monster truck pulls a stuck bus out of the mud.
   - The rocket fetches a stranded astronaut from the Moon.

## Process (small; next to whatever is in flight)

- A TUNE change's `gate --run` took 25.3 min in v242, over the 20 min target, because
  race_track_checks' fast tier alone is 17.4 min. Move more of it to the nightly or split it.

## After his requests (only when nothing from him is waiting; the parent, 2026-12-12)

- **REVIEW.md's structural fixes**, as pure refactors (the same check names pass, the stream is
  SAME): one owner for leaving a mode, then one frame loop, then one turn rule.

## Waiting on the parent

- Race balance: the monster truck wins 78% of noisy-hand races against about 50% for the others,
  and the noisy hand never comes last (0 of 144). Retune or leave?
- Cloud runners for the nightly: is Linux an equal judge apart from the pixel and timing checks?
  It also needs `gh auth login` on the Mac.

## Bugs he could meet (any crash, stuck, text or unwarned bang goes to the top)

- Air traffic within 13 m of the shuttle on final bangs it with no alarm, inherited from the plane
  (traffic.js:98-111). Announce it, or keep traffic off his path.
- A held finger on a toy-track loop's lower climb at the slowest step can hang there for good.
  Riding in never reaches it.
- A short lift on the climb into the giant green loop may peel him off from up to 40 m.

## Polish (from reviews; small; take one when passing that file)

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
- Process: v244's `gate --run` took 20.5 min. Trim the rescue's fast tier (13.8 min).
- Every act: the open payload door renders pure black over large areas.
- The rescue's cover check `hidPx` (RS15, JR15) draws front faces only, so a thin door seen from
  behind hides nothing to it. JR20 draws both faces; bring RS15 in line.
- A lit city on step 14 glows white, not gold.
- The heavy rocket's and the shuttle's picker cards look alike.
- Mission cards wrap 2+1 at 768x1024 once there are three.
- The dimmed HUD buttons ghost through the card scrim.
- Rivals drawn turned 35-50 degrees off the line for a third of a second at the green.
- The world below is drawn in orbit and never seen; the toy track alone is 191 draw calls.
