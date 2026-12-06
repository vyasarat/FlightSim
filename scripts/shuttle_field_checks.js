"use strict";
// THE SPACE SHUTTLE, B1b (F1): every airport's landing field and roll-out swept, cell by cell.
// (SPEED) One of six modules cut from shuttle_checks.js along its own functions, so the harness can run them side by
// side; every function, helper and check is in shuttle_checks.js (nothing copied), and each module opens its own pages.
const K = require("./shuttle_checks.js");
module.exports = async function (ctx) {
  await K.shuttleFieldSweepChecks(ctx);
};
