"use strict";
// THE SPACE SHUTTLE, the way home (v235 part B): Part A's fixes, the runway he gets, hands-off home at every airport, re-entry, the dives and held sticks, the buttons and cameras on the way home; and round 4's arrow to an off-screen ring and the speed brake's band.
// (SPEED) One of six modules cut from shuttle_checks.js along its own functions, so the harness can run them side by
// side; every function, helper and check is in shuttle_checks.js (nothing copied), and each module opens its own pages.
const K = require("./shuttle_checks.js");
module.exports = async function (ctx) {
  await K.shuttleHomeChecks(ctx);
  await K.shuttleArrowBrakeChecks(ctx);
};
