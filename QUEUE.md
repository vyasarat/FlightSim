# Queue — open items only, his requests first

Top to bottom is the order. When an item ships, delete it here; the CHANGELOG records it. Everything
before 2026-12-11 (done items, old notes Q-1 to Q-45) is archived at the end of `CHANGELOG.md`.

## His requests

1. **The shuttle's acts** (from "longer?", 2026-12-07; the parent's plan 2026-12-09). Each act is
   brisk: about 2 minutes, about ten steps, no held pull over about 5 s. One release each, in this
   order:
   - [ ] **Fix the telescope on a spacewalk.** Steer to the star; capture it; the astronaut onto
     the foot plate; bolts out; swap the camera; the old wing drifts away, the new one unrolls;
     gyros into sockets; release; its first picture sharpens.
   - [ ] **Rescue the tumbling satellite.** Fly the jetpack over; circle a finger to match its
     spin; push the probe in; capture it; plugs into sockets; take it home or boost it.
   - [ ] **Free jetpack ride** round the shuttle.
   - [ ] **The big flight.** 3 or 4 different acts chained with a short steering leg between
     them, plus a "big flight" card choosing acts he did not do last time.
   - [ ] **Patches**, one per act, and the wall. Then replays, surprises and the lamps, where the
     parent places them (ask then).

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
  - Show the sharp picture longer and bigger: it holds about 0.6 s at a fifth of the width.
  - Step 7's camera is a small black lump; the new camera's "in" is one green dot; no cue while
    the old one floats.
  - Step 8's telescope is cut off on the right.
  - The bay door draws as a black saw-tooth mass.
  - The arm's wrist overlaps the door at the gyros.
  - The gyro slots are grey wedges, not shaped holes.
  - The strip covers the telescope's top in steps 4-9.
  - Portrait 09-way-back has the astronaut half off the edge.
  - The star-to-telescope reveal is tiny.
  - A finger still down from step 7 starts the wing in step 7's framing.
  - TE checks: the solid-list test can't fail if `solidsAll` is missing, and the astronaut is
    checked against the telescope body only.
  - Never rendered: a wrong gyro drop, the end, coming back from the house mid-act, and the
    idle ghost at steps 2-5, 7 and 10.
- The heavy rocket's and the shuttle's picker cards look alike.
- Mission cards wrap 2+1 at 768x1024 once there are three.
- The dimmed HUD buttons ghost through the card scrim.
- Rivals drawn turned 35-50 degrees off the line for a third of a second at the green.
- The world below is drawn in orbit and never seen; the toy track alone is 191 draw calls.
