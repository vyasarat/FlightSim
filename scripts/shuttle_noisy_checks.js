"use strict";
// THE SPACE SHUTTLE, the noisy finger (check o): flights from orbit to the pad, one on real touch events (the witness), the rest on the same touches dispatched in the page; SHUTTLE_NOISY=full / SHUTTLE_NOISY_SEEDS as ever.
// (SPEED) One of six modules cut from shuttle_checks.js along its own functions, so the harness can run them side by
// side; every function, helper and check is in shuttle_checks.js (nothing copied), and each module opens its own pages.
const K = require("./shuttle_checks.js");
module.exports = async function (ctx) {
  await K.shuttleNoisyChecks(ctx);
};
