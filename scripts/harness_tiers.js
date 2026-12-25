"use strict";
// THE TWO TIERS (the parent, 2026-12-12: "Per-release testing is the fast subset only. Target: under 20 minutes for any
// change." and "the three shuttle bang sweeps, the noisy flights and noisy drives, any module over 5 minutes -> the
// NIGHTLY run"; "Unplayed features: delete nothing. Their tests run nightly only.")
//
//   FULL  = `node scripts/headless_test.js` with no HARNESS_TIER: every module, every check. scripts/nightly.sh runs it on
//           main every night and is the full judge (a failure rolls the day's deploy back).
//   FAST  = `node scripts/gate.js --run`: the modules the change maps to (gate.js MODULES / TUNE_MODULES / helper-follow),
//           minus NIGHTLY_ONLY below, each run by run_module.js with HARNESS_TIER=fast, in parallel workers. A module in
//           FAST_SPLIT (over 5 minutes alone, or holding a noisy flight or drive) reads the switch through fastSkip() and
//           leaves the groups it names to the nightly run; every other module runs whole.
//
// HARNESS_TIER=fast on the full harness is a WEAKENING switch (harness_shards.js SWITCHES): such a run exits 4, never a
// shipping or nightly verdict. gate.js (rule 22) holds this table to the harness's MODULES and to the fastSkip() calls.

// Modules the fast tier never runs (their whole module is the nightly's). Each: why that is safe.
const UNPLAYED = "an unplayed feature (evidence/process/unplayed.md: no playtest mention and no ask since it shipped) -- the parent, 2026-12-12: its tests run nightly only";
const NIGHTLY_ONLY = {
  // the three shuttle bang sweeps (the parent, 2026-12-12: moved, not deleted)
  shuttle_apron_checks: "a shuttle bang sweep (F2, the apron trucks out at every airport) -- shuttle_round2's B1 edge and B1a walls guard the field's bangs per change",
  shuttle_field_checks: "a shuttle bang sweep (B1b, every 1 m of every airfield) -- shuttle_round2's B1 edge and B1a walls guard the field's bangs per change",
  shuttle_noisy_checks: "the shuttle's noisy flights (check o) -- the parent: noisy flights run nightly; shuttle_home's hands-off flights land at every airport per change",
  noisy_drive: "the noisy drive (five real minutes of a noisy finger through New York) -- the parent: noisy drives run nightly",
  // the nine unplayed features' modules
  workshop_checks: UNPLAYED, workshop_play_checks: UNPLAYED, garden_play_checks: UNPLAYED, robot_checks: UNPLAYED,
  robot_play_checks: UNPLAYED, toyworld_checks: UNPLAYED, toyfinish_checks: UNPLAYED, workshop_offline_check: UNPLAYED,
  heli_play_checks: UNPLAYED, aircraft_orientation_checks: UNPLAYED,
  boat_checks: UNPLAYED, sea_checks: UNPLAYED, yacht_checks: UNPLAYED, lock_checks: UNPLAYED, speed_horn_checks: UNPLAYED,
  lights_police_checks: UNPLAYED, city_checks: UNPLAYED, corner_cam_checks: UNPLAYED,
  // (v261) crane_checks is NOT here, unplayed though the crane is: it is 40 s alone, and its two picker checks (the
  // menu, the crane's card, a place card; the relaunch) are the picker's -- gate.js maps input.js and vehicles.js to it,
  // after v253's place screen left them stale for a day with only the nightly to say so
  cybertruck_checks: UNPLAYED, corvette_checks: UNPLAYED, payoff_size_checks: UNPLAYED,
};

// Modules that run a FAST TIER: what that tier keeps (each skipped group is named, with why, at its fastSkip() call).
const FAST_SPLIT = {
  boat_rescue_checks: "the speedboat's ship rescue whole in landscape (BR1-BR11), and in portrait the whole play by real touches, its times, every ring on the screen and clear of the buttons, the drag his, the seat and the wild finger",
  truck_rescue_checks: "the monster truck's bus rescue whole in landscape (TR1-TR13), and in portrait the whole play by real touches, its times, every ring on the screen and clear of the buttons, the seat and the wild finger",
  heli_boat_checks: "the helicopter's boat mission in landscape (HB1-HB9; flown away from, and a bang, at five of its nine steps), and in portrait a whole play by real touches (HB2, HB3)",
  truck_train_checks: "the monster truck's stuck train in landscape (TT1-TT9; driven away from, and a bang, at four of its eight steps), and in portrait a whole play by real touches (TT2, TT3)",
  heli_rescue_checks: "the helicopter's rescue whole in landscape (HR1-HR10), and in portrait the whole play by real touches, its times, every ring on the screen and clear of the buttons, the seat and the wild finger",
  bench_checks: "the game with no param (nothing of the bench), the quick run of every setting to the result screen, each really applied, the bars and their words -- without the second whole quick run under ?look=new (BN7, twelve minutes: the hook it uses is dusk_checks DK4's per change)",
  perf_game_checks: "the Falcon Heavy's and the shuttle's drops with the wins on and off, the helicopter's pick grids, the Mars drone's touch -- the rocket's, the starship's and the rival's drops nightly",
  dusk_checks: "the signals' lenses and disc, the cull between frames and only where it was judged, the cull and perf.js's merged draws in one draw at the river landscape (DK6; the five views both ways nightly), the budget landscape, the shadow under him, the signals table landscape a quarter of the way to dusk and at dusk (every step, upright too, nightly), the posts, the flight from California's light into New York's dusk (its pictures against today's nightly), the sweep of every triangle the dusk added, every kind of dusk solid met by an aircraft, the car and the boat, the bench's hook, and the car's three-minute loop of New York with one street in 8 driven six ways (the nightly drives one in 4, a different quarter each night)",
  event_pool_checks: "every event made to happen on its own and the three rules asked of each; of the shuttle's acts flown hands-off, the satellite and the newest (the nightly all five)",
  shuttle_sat_checks: "the act end to end (SAT1: a competent whole play per satellite, the iPad both ways, seat and chase), each gesture's law, the house at every step, the picker and the view button mid-step, his drag never turning the ship, zero text, the 3-2-1 clear of every button, the reach's ring on the chosen one",
  shuttle_dock_checks: "the act end to end (DA1: a competent whole play, the iPad both ways, seat and chase), its times and passive cap, each gesture, the house at every step, the ship's path untouched, the camera never moving under his finger, the backflip, the cross, the bags, the streams, the view button, no text, the card, briskS by touches",
  shuttle_tele_checks: "the act end to end (TE1: a competent whole play, the iPad both ways, seat and chase), its times, passive cap and briskS, each step by his gesture and nothing without it, the house at every step, the astronaut tethered and never hit, no text, the streams, the camera never moving under his finger, the card and the relaunch, briskS by touches, the touch law",
  shuttle_rescue_checks: "the act end to end (RS1: whole plays, both endings, the iPad both ways, seat and chase), its times, passive cap and briskS, each step by his gesture and nothing without it, the house at every step, the astronaut tethered and never hit, no text, the streams, the camera never moving under his finger, the card and the relaunch, briskS by touches, the touch law, nothing covering his orbiter or the satellite, the circle, the choice",
  shuttle_ride_checks: "the act end to end (JR1: whole plays, the iPad both ways, seat and chase), its times, passive cap and briskS, each step by his gesture and nothing without it, the house at every step, the astronaut tethered and never hit, no text, the streams, the camera never moving under his finger, the card and the relaunch, briskS by touches, the touch law, the tap's area and its ring, every target's own cue, nothing covering the orbiter or the astronaut, the astronaut in the picture (JR6 and JR15/16: two of the four screen-and-view plays; the nightly all four), the loop, the sunrise",
  touch_reach_checks: "TR1 on each act's landscape play from the seat and portrait play in chase (the rescue's two endings one each), with the wander at every carry step; TR2 and the planted TR3 whole -- the other screen-and-view plays and endings nightly",
  shuttle_mission_checks: "every mission check; M10's never-blocks sweep flies the satellite (by real touches) and the newest act -- the other acts flown hands-off to their payoffs nightly (v243)",
  shuttle_home_checks: "the runway table and the ring paths, hands-off home to the pad at every airport both sides, a dive into the ground (one bang, the alarm first, back at the last ring), the buttons and zero text on the way home",
  shuttle_round2_checks: "the crash alarm as the landing test (L1), a bang forced in orbit and on the way home, the files late or never, the field's edge in a flare and a wall on it never unannounced",
  leave_matrix_checks: "every check but the switch matrix's 678-second sweep of every mode x every way out (its other rows: bodies, the menu, the house, sounds and numerals left behind)",
  solidity_checks: "the matrix of every vehicle into every kind of solid and the rest, without the space shuttle's 6-minute row",
  fireworksbarge_checks: "the barge, its count, the numeral source checks, without the slowest staged count sweeps",
  titan_checks: "every titan check but its noisy finger (DODGEABLE BY THE NOISY FINGER, 13 minutes)",
  race_track_checks: "each track's own features (its site, shortcut, tunnel, lake, snow, splash, sky road, the road never hidden by his car) on every track; the questions asked of every track alike (a lap, surfaces, jumps, the pitch, slip, the podium, a whole race, the barrier, the spray, the fireworks) on one or two that stand for the rest (v243) -- the sweep over every track, and the noisy-hand races, nightly",
  kite_robbers_checks: "Captain Kite's robbers whole in landscape (KR1-KR8), and in portrait the whole mission by a real finger, everything he must point at on the glass, the robber seen as he is wound",
  hero_checks: "every check of Captain Kite; the held finger 40 s each way and the scribbles a minute each (three and four minutes nightly)",
  race_checks: "every race check but the noisy finger in every car",
  race_event_checks: "every event's checks but the whole noisy-hand races",
  race_item_checks: "every power-up check but the noisy hand's whole races",
  track_checks: "every toy-track check but the noisy finger's five minutes and its exit",
};

// (v243) the fast tier's own minutes per module, measured under the six workers' load (gate.js --run's logs), so the dearest
// start first; a module not here is costed by harness_shards.js COST (its FULL-tier minutes), then its DEFAULT. (v242's
// run took 25.3 min because the rescue and the telescope, not in COST, were costed 1.0 and started last.)
const FAST_COST = {
  double_catch_checks: 5, mission_row_checks: 2.5, heli_rescue_checks: 5.5, heli_boat_checks: 2, truck_train_checks: 2, truck_rescue_checks: 6, boat_rescue_checks: 6,
  dusk_checks: 12.0, perf_game_checks: 6.0, bench_checks: 6.6, lookcity_checks: 4.9, look_checks: 4.3, lookmat_checks: 4.2, picker_checks: 4.0,   // (v265: dusk 11.9 and the three look modules measured alone; under the six workers each took 2.3 times that -- the tier was 41.7 min wall for 46 modules, see QUEUE.md)
  shuttle_rescue_checks: 9.4, shuttle_ride_checks: 8.0, shuttle_mission_checks: 7.0, titan_checks: 8.6, shuttle_home_checks: 6.3, event_pool_checks: 5.0,
  frame_budget_checks: 5.5, race_track_checks: 5.5, shuttle_dock_checks: 5.0, race_checks: 4.7, shuttle_tele_checks: 4.5, shuttle_round2_checks: 4.2,
  fireworksbarge_checks: 4.1, track_checks: 3.4, touch_reach_checks: 2.0, drag_shape_checks: 1.5, shuttle_sat_checks: 3.3, shuttle_picker_checks: 2.6, shuttle_checks: 2.5, cleanup_checks: 2.5,
};

const tier = (env = process.env) => (env.HARNESS_TIER === "fast" ? "fast" : "full");

// In the fast tier: print one SKIP line (not a check: the count reads PASS/FAIL lines only) and return true, so the caller
// leaves the group out; in the full tier, false -- the group runs. `why` says why the nightly is enough for it.
function fastSkip(mod, label, why) {
  if (tier() !== "fast") return false;
  console.log(`SKIP  ${mod}: ${label} -- fast tier; the nightly run judges it (${why})`);
  return true;
}

module.exports = { NIGHTLY_ONLY, FAST_SPLIT, FAST_COST, tier, fastSkip, UNPLAYED };
