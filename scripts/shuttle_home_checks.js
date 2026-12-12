"use strict";
// THE SPACE SHUTTLE, the way home (v235 part B): Part A's fixes, the runway he gets, hands-off home at every airport, re-entry, the dives and held sticks, the buttons and cameras on the way home; and round 4's arrow to an off-screen ring and the speed brake's band.
// (SPEED) One of six modules cut from shuttle_checks.js along its own functions, so the harness can run them side by
// side; every function, helper and check is in shuttle_checks.js (nothing copied), and each module opens its own pages.
const K = require("./shuttle_checks.js");
const { fastSkip } = require("./harness_tiers.js");
module.exports = async function (ctx) {
  await K.shuttleHomeChecks(ctx);
  // (2026-12-12) the fast tier leaves F4 and S4 to the nightly run (the groups inside shuttleHomeChecks say their own)
  if (!fastSkip("shuttle_home_checks", "F4, S4: the arrow to an off-screen ring and the speed brake's band", "framing and the brake's tuning band -- the hands-off flights above land at every airport per change")) await K.shuttleArrowBrakeChecks(ctx);
};
