"use strict";
// THE SPACE SHUTTLE, round 2 and 3: the alarm as the landing test, his drag in re-entry, home from a yawed orbit, the sky at California, the pictures, the files late or never; the touchdowns at the field's edges and walls on it.
// (SPEED) One of six modules cut from shuttle_checks.js along its own functions, so the harness can run them side by
// side; every function, helper and check is in shuttle_checks.js (nothing copied), and each module opens its own pages.
const K = require("./shuttle_checks.js");
module.exports = async function (ctx) {
  await K.shuttleRound2Checks(ctx);
  await K.shuttleRound2Pictures(ctx);
  await K.shuttleRound2Files(ctx);
  await K.shuttleRound3Checks(ctx);
};
