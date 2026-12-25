"use strict";
// The hand for the monster truck's stuck train (v291), in the page: truck_rescue_play.js's, started by one of the train's places.
// fakeTouchInstall, heliRescueInstall, truckRescueInstall, then this, then heliBoatInstall (heli_boat_play.js: `whole`, `alone`, `bang`, `wild`).
function truckTrainInstall() {
  const lp = window.__lp, S = lp.state, H = window.__HR, start0 = H.start;
  // a fresh truck at place `i`, `a` m along its line and `b` to the right, standing, nose to it (or to `h`)
  H.startT = (i, a, b, chase, h) => {
    start0(0, -80, 200, chase); rsqReset(); H.step(2); const s = ttr.sites[i], p = bzAt(s, a === undefined ? 0 : a, b === undefined ? 190 : b);
    S.x = p.x; S.z = p.z; S.y = monGround(S.x, S.z, lp.terrainEff(S.x, S.z)).y; S.heading = h === undefined ? Math.atan2(-(s.x - S.x), -(s.z - S.z)) : h; S.speed = 0; mon.air = false; mon.vy = 0; mon.groundPrev = S.y; mon.lastCrushT = 0; S.speedStep = 2;
    monSnapCamera(); updateScenery(S.x, S.z, true); rsq.off = true; H.step(30); rsq.off = false; rsq.wait = 5; H.bangs = 0; H.hold = 0;
  };
}
module.exports = { truckTrainInstall };
