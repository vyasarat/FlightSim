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

## The parent's simplification (2026-12-11), part 2

2. [ ] **Checks that earned their keep.** Count the checks that ever caught a real bug (git
   history, CHANGELOG). Propose cutting the ones that only pin pixel positions or duplicate
   another, with the minutes saved. **Show the parent before deleting.**
3. [ ] **Unplayed features.** List features with no playtest mention and no ask since they
   shipped, and what each costs per release to keep testing. Delete nothing.
4. [ ] **REVIEW.md's structural fixes**, as pure refactors (same check names, stream SAME): one
   owner for leaving a mode, one frame loop, one turn rule.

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
  - The 3-2-1 keeps one place and size from the 3 to the 1, and needs a dark outline.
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
- The heavy rocket's and the shuttle's picker cards look alike.
- Mission cards wrap 2+1 at 768x1024 once there are three.
- The dimmed HUD buttons ghost through the card scrim.
- Rivals drawn turned 35-50 degrees off the line for a third of a second at the green.
- The world below is drawn in orbit and never seen; the toy track alone is 191 draw calls.
