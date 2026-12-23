"use strict";
// The hand that plays the monster truck's bus rescue (v278): the helicopter's (heli_rescue_play.js, window.__HR), with
// the truck's own start and what the truck's leaves behind. fakeTouchInstall, heliRescueInstall, then truckRescueInstall.
function truckRescueInstall() {
  const lp = window.__lp, S = lp.state, H = window.__HR;
  // a fresh truck, `a` m along and `b` m to the right of place `i`'s mud, standing, nose to it (or to `h`), out of the arena
  H.start = (i, a, b, chase, h) => {
    if (S.vehicleKey !== "monster" || menuOpen()) { lp.api.setVehicle("monster"); lp.api.spawnAt(0, 0); lp.api.skipScreens(); } else rsqReset();
    lp.api.setView(chase !== false); H.step(5);
    const s = bzr.sites[i || 0], p = bzAt(s, a === undefined ? -80 : a, b === undefined ? 150 : b);
    S.x = p.x; S.z = p.z; S.y = monGround(S.x, S.z, lp.terrainEff(S.x, S.z)).y; S.heading = h === undefined ? Math.atan2(-(s.x - S.x), -(s.z - S.z)) : h; S.speed = 0; mon.air = false; mon.vy = 0; mon.groundPrev = S.y; mon.lastCrushT = 0; S.speedStep = 2;
    monSnapCamera(); updateScenery(S.x, S.z, true); rsq.off = true; H.step(30); rsq.off = false; rsq.wait = 5; H.bangs = 0; H.hold = 0;
  };
  const left0 = H.leaves;
  H.leaves = () => { const out = left0(), G = bzr.kit; if (!G) return out;
    for (const [n, q] of [["winch", G.winch], ["rope", G.rope], ["hook", G.hook], ["lock", G.lock], ["box", G.box], ["mat0", G.mats[0]], ["mat1", G.mats[1]], ...bzr.folk.map((g, i) => ["family" + i, g])]) if (q.visible) out.push(n);
    if (bzr.auto) out.push("driving itself"); if (bzr.rev) out.push("revving");
    if (S.vehicleKey !== "monster" || S.menu) for (const [n, q] of [["bus", bzr.bus.g], ["clods", bzr.puffMesh], ...bzr.sites.flatMap((s, i) => [["mud" + i, s.ground], ["shelter" + i, s.shelter]])]) if (q.visible) out.push(n);
    return out; };
}
module.exports = { truckRescueInstall };
