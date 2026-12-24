"use strict";
// The hand that plays the speedboat's ship rescue (v279), in the page: heli_rescue_play.js's hand (its touches, `act`,
// `play`, `to`), with the boat's own start and its own list of what may be left behind. Shared by boat_rescue_checks.js and
// boat_rescue_renders.js: page.evaluate(fakeTouchInstall), then (heliRescueInstall), then (boatRescueInstall).
function boatRescueInstall() {
  const H = window.__HR, lp = window.__lp, S = lp.state;
  // a fresh speedboat at its berth in California's harbour, under way toward the mouth
  H.start = (chase) => {
    lp.api.setVehicle("speedboat"); lp.api.spawnAt(1, 1); lp.api.skipScreens(); lp.api.setView(chase !== false);
    H.step(20); H.bangs = 0; rsq.off = true; H.down(innerWidth / 2, innerHeight * 0.75); H.step(60); H.up(); H.step(5); rsq.off = false;
  };
  // out on the open sea, `d` m from the rocks on their open side
  H.near = (d, chase) => { H.start(chase); const q = bre.sites[0]; breSet(q);   // (v286: the first rocks, whichever the last mission was at)
    S.x = q.x + bre.a.x * d; S.z = q.z + bre.a.z * d; S.heading = Math.atan2(bre.a.x, bre.a.z); S.speed = 0; H.step(5); H.bangs = 0; };
  H.call = () => { const ok = rsqForce("ship"); H.step(2); return ok; };
  // called and played as far as step `key`: the way out from the marina (from close by, one tap is the whole of it), the rest from near
  H.reach = (key) => {
    if (key !== "out") { H.near(420); H.call(); return H.to(key); }
    H.start(); H.call(); H.act({ react: 0.1 }); return !!rsq.m && !rsq.m.call && H.row() === "out";
  };
  // (H.clear, heli_rescue_play.js) where the thing he is to touch really is, when it is not a hoop
  H.placeOf = (m) => H.row() === "bridge" ? { x: HB.cx, y: HB_DECK_Y, z: HB_ROAD_Z } : breStation(m);
  H.leaves = () => {
    const out = [], vis = (n, o) => { if (o && o.visible) out.push(n); };
    if (rsq.m) out.push("m"); if (rsq.after) out.push("after"); if (bre.auto) out.push("auto"); if (bre.bridge || harbor.bridge.want) out.push("bridge");
    vis("ship", bre.ship); vis("rope", bre.rope); vis("buoy", bre.buoy); [...bre.folk, ...bre.band].forEach((g, i) => vis("folk" + i, g)); for (const n in rpHeld) vis(n, rpHeld[n]);
    vis("arrow", rsqLd.arrow); if (document.querySelector(".rsqDim")) out.push("dimmed button");
    if (rsq.flare) vis("flare", rsq.flare.g); if (rsq.hoops) rsq.hoops.list.forEach((q, i) => vis("hoop" + i, q));
    for (const id of MK_NODE_IDS) { const e = document.getElementById(id); if (e && getComputedStyle(e).display !== "none" && !e.classList.contains("mkHidden") && !/^mkCue/.test(id)) out.push(id); }
    if (el.hud.classList.contains("chase") !== !!S.viewChase) out.push("chase class");
    return out;
  };
  // how far the ship's nearest side is from the nearest rock (m)
  H.shipGap = () => { const s = (rsq.m || rsq.after).s, l = (BRQ.ship.len - BRQ.ship.beam) / 2; let g = Infinity; for (let k = -1; k <= 1; k += 0.25) for (const [x, z, r] of BRQ.rocks.list) g = Math.min(g, Math.hypot(s.x + Math.sin(s.h) * l * k - bre.site.x - x, s.z + Math.cos(s.h) * l * k - bre.site.z - z) - r - BRQ.ship.beam / 2); return g; };
}
module.exports = { boatRescueInstall };
