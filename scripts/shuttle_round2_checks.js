"use strict";
// THE SPACE SHUTTLE, round 2 and 3: the alarm as the landing test, his drag in re-entry, home from a yawed orbit, the sky at California, the pictures, the files late or never; the touchdowns at the field's edges and walls on it.
// (SPEED) One of six modules cut from shuttle_checks.js along its own functions, so the harness can run them side by
// side; every function, helper and check is in shuttle_checks.js (nothing copied), and each module opens its own pages.
const K = require("./shuttle_checks.js");
const { fastSkip } = require("./harness_tiers.js");
module.exports = async function (ctx) {
  await K.shuttleRound2Checks(ctx);
  // (2026-12-12) the fast tier leaves the pictures to the nightly run (the groups inside the others say their own)
  if (!fastSkip("shuttle_round2_checks", "R1-R5: the pictures (the seat's body, the launch seen up, the tank apart, the chute, the burn)", "four whole flights judged for their look -- pictures, no stuck, text or bang")) await K.shuttleRound2Pictures(ctx);
  await K.shuttleRound2Files(ctx);
  await K.shuttleRound3Checks(ctx);
};
