"use strict";
// WHAT IS BEHIND A HIDDEN SWITCH (the parent, 2026-12-22: "A check on anything behind a hidden switch must never roll
// back his game"). A hidden switch is one he cannot meet: ?look=new and ?look=v265 (the dusk and the new look), ?bench=1
// (the measuring page), ?engine=new (three.js r187), and dad mode once its code has been entered.
//
// DAD MODE'S LINE IS ITS EXIT (the parent, 2026-12-22): "Anything dad mode leaves behind in his game after I exit is a fault
// in his game ... Only what happens inside dad mode stays INFO." So what is read while still inside is hidden; what is
// read once it is left (a sound, an object, a button, his picker, his vehicle, his random stream, what is saved) is his
// game's and COUNTS. A check that reads both is two checks. scripts/dad_leave.js files a throw on the side it happened on.
//
// THIS FILE IS THE ONE PLACE THAT DECIDES. headless_test.js asks isHidden(module, check name) for every check it is
// handed. A hidden one prints `INFO  hidden PASS|FAIL  [module] name`: it is in the log, it is never a PASS or FAIL line,
// never in the count or the exit code, so scripts/nightly.sh has nothing to roll back on. (run_module.js still prints PASS
// and FAIL: whoever works on the dusk must see its reds.)
//
//   HIDDEN   modules about a hidden thing. EVERY check of theirs is hidden (one added tomorrow too, and a throw), but
//            the names in `game`: those judge his own game, the switch never turned on, and a red there counts.
//            `late: true`: the nightly runs the module after his game's verdict is written, with whatever time is left
//            (LATE_LIST: only what is long; the dad modules hold his-game checks and run with the rest); only its `game` part runs with the rest (HARNESS_HIDDEN=skip, handed over as hidden: "skip").
//   MIXED    game modules that turn a switch on in one place: which checks that makes hidden. A check that does both is
//            split in two, the hidden half named with PREFIX -- hidden in any module, no entry needed.
//
// A throw in a HIDDEN module that has a game part is INFO, but his checks after it never ran: the module counts as NOT RUN
// (throwUnjudged; the nightly runs it again alone, and says INCOMPLETE if it throws again).
//
// gate.js (rule 24) goes red when a module turns a switch on and is in neither table.
const PREFIX = "(hidden switch) ";
const HIDDEN = {
  dusk_checks: { sw: "?look=new", late: true, game: [] },
  look_checks: { sw: "?look=new", late: true, game: [/^LK0\b/] },
  lookcity_checks: { sw: "?look=new", late: true, game: [/^LC1:/] },
  lookmat_checks: { sw: "?look=new", late: true, game: [/^LM11:/, /^LM: no page error with \?look=old/] },
  bench_checks: { sw: "?bench=1", late: true, game: [/^BN4:/] },
  dadmissions_checks: { sw: "dad mode", late: false, game: [/^dad\/(dam|doolittle|apollo|hudson|x1): (EXIT takes|on EXIT)\b/, /^dad\/list: EXIT\b/, /^dad\/missions: no page error in his game/] },
  audit_dad_checks: { sw: "dad mode", late: false, game: [/^DAD-[12]\b/] },   // (DAD-3 is inside)
  // (his: the valley in his world, the dim key on his picker, the pad he can close, and everything after EXIT)
  dadmode_checks: { sw: "dad mode", late: false, game: [/^dad\/valley:/, /^dad\/key:/, /^dad\/out:/, /^dad\/in: (a tap off the pad|a wrong code|three wrong)/] },
};
const MIXED = {
  hardening_checks: { sw: "?engine=new", hidden: [/^ES[2-7]:/] },
  voice_checks: { sw: "dad mode", hidden: [/^voice VT5 /] },
  perf_game_checks: { sw: "?look=new", hidden: [/^\(\?look=new\)/] },
  titan_checks: { sw: "dad mode", hidden: [] },            // (split: PREFIX)
  engine_sound_checks: { sw: "dad mode", hidden: [] },     // (split: PREFIX)
  shuttle_picker_checks: { sw: "dad mode", hidden: [] },   // (split: PREFIX)
  leave_matrix_checks: { sw: "dad mode", hidden: [] },     // (split: PREFIX)
  heli_boat_checks: { sw: "dad mode", hidden: [] }, truck_train_checks: { sw: "dad mode", hidden: [] },   // (split: PREFIX)
  audit_hud_checks: { sw: "dad mode", hidden: [] },        // HUD-1: his own taps never open the pad -- his game, all of it
};
// a module that turns a switch on, read from its code with the comments out
const TURNS_ON = /[?&]look=(new|v265)\b|[?&]bench=1\b|[?&]engine=new\b|\bdadEnter\s*\(|\bdadPad/;

const bare = mod => String(mod || "").split(" ")[0];   // "x_checks (timing part)" and "(airport)" are x_checks
function isHidden(mod, name) {
  if (name.startsWith(PREFIX)) return true;
  const H = HIDDEN[bare(mod)];
  if (H) return !H.game.some(re => re.test(name));
  const M = MIXED[bare(mod)];
  return !!M && M.hidden.some(re => re.test(name));
}
// a hidden throw in a module that also judges his game, his part not run on its own: his checks may never have run
const throwUnjudged = (mod, env = process.env) => env.HARNESS_HIDDEN !== "only" && !!HIDDEN[bare(mod)] && !skipLate(mod, env) && hasGamePart(mod);
const LATE_LIST = Object.keys(HIDDEN).filter(m => HIDDEN[m].late);
// HARNESS_HIDDEN=skip (the nightly's first step): a late module runs only its game part, and not at all if it has none
const skipLate = (mod, env = process.env) => env.HARNESS_HIDDEN === "skip" && !!HIDDEN[bare(mod)] && HIDDEN[bare(mod)].late;
const hasGamePart = mod => HIDDEN[bare(mod)].game.length > 0;

module.exports = { PREFIX, HIDDEN, MIXED, TURNS_ON, isHidden, LATE_LIST, skipLate, hasGamePart, throwUnjudged };
if (require.main === module) console.log(LATE_LIST.join(","));   // (nightly.sh reads the list from here)
