---
name: retro
description: After a release, or when the parent pastes a playtest — log the sitting in one line, and turn only a miss he could have met (crash, stuck, text, unwarned bang, vehicle hidden) into a check. Use after a playtest arrives, when the nightly fails, or /retro.
---

# /retro — short

1. **The sitting.** When the parent pastes what his son did, add ONE line to `PLAYTEST.md`.
   The line is the date, the build, what he went to, what he said, and what broke or bored
   him. Mark any open prediction it answers: hit, miss or never found.
2. **Only real misses become checks.** A crash, stuck, visible text, an unwarned bang or his
   vehicle hidden becomes a behavioural check in the module that owns the file. It must fail
   on the bug and pass on the fix.
   - A nightly failure is a real miss too.
   - Anything else is not a lesson; write nothing.
3. **No new rules.** `CLAUDE.md` stays under 100 lines. A rule is added only by the parent,
   and adding one means cutting one.
4. **Patterns.** Three playtest lines that agree become one line under "What works" in
   `PLAYTEST.md`, in his terms.

Report in three lines: what was logged, what became a check, and any pattern.
