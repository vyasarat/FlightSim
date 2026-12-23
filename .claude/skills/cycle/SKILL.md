---
name: cycle
description: One release of Little Pilot under the parent's 2026-12-11 rules — pick the top of the queue, build it check-first with one subagent, gate it, one review round on the iPad, ship. Use when asked to "keep building", "run the loop", "do the next release", or /cycle.
---

# /cycle — one release, fast

The goal is his requests on the iPad quickly, deep and unbroken. Checking he would never
notice is not the job. One release = one thing.

## 0. First

Read `evidence/nightly/LATEST`. If last night's run failed, its release was rolled back:
fixing that is this cycle.

## 1. Pick

The top open item of `QUEUE.md` (his requests first). Write one prediction line in
`PLAYTEST.md`. Ask the parent only a real design question, batched; decide the rest.

## 2. Build — one subagent

Brief ONE general-purpose builder so the brief stands alone. It covers what he will see, the
kid rules that bite, and the files it may touch. The builder writes the check first and sees
it red. That check makes the thing happen in the iPad's two viewports (1024x768, 820x1180) and
measures it; no phone viewports.

- Every number goes in `TUNE`.
- Bump `CACHE_NAME`, write the `CHANGELOG.md` paragraph, work on `cockpit-3d`.
- No commit, no deploy.
- Between fixes it runs only the touched modules, and on the final tree `node scripts/gate.js`
  then `node scripts/gate.js --run`: the FAST tier (`scripts/harness_tiers.js`), parallel, under
  20 min for any change. Noisy runs, bang sweeps, slow groups and unplayed features' modules are
  the nightly's (the FULL tier).
- Renders: iPad only, both views, and it looks at them itself.

Its report: what he sees now, the red-then-green check, every existing check it edited, and
anything it was unsure of.

While it runs, keep a 30-minute fallback wake-up (a background `sleep 1800` that then prints
`node scripts/testlock.js status`; never search the process list).

## 3. Review — one round

Read the diff yourself. Then launch `law-reviewer` (on the diff) and `render-critic` (on the
iPad renders, one line per frame) **together**.

A finding blocks only if it is:
- a crash
- a way to get stuck
- visible text
- a bang with no warning
- his vehicle hidden
- a thing he must touch (or its destination) hidden or unreachable

or it breaks a kid rule. Fix a blocker and re-check only that. Every other finding goes into
`QUEUE.md` under Polish, in one line.

## 4. Ship

Gate green and `gate.js --run` (the fast tier) green, then:

- push `cockpit-3d`
- `git checkout main && git merge --no-ff cockpit-3d && git push`
- `ssh root@138.197.80.104 'cd /root/flightsim && bash deploy/deploy.sh'`

The full harness (FULL tier: every check) and the race sweep run nightly on `main`
(`scripts/nightly.sh`); that run is the full judge. Report to the
parent in five lines: what he will see, what was decided without him, what was queued, the
prediction, and what to watch him do.
