"use strict";
// The hand that plays Captain Kite's robbers (v283): the helicopter's (heli_rescue_play.js, window.__HR), with the hero's own
// start, a finger held on the ring as he plays, and what a mission may leave behind. Shared by kite_robbers_checks.js and
// kite_robbers_renders.js: page.evaluate(fakeTouchInstall), then (heliRescueInstall), then (kiteRobbersInstall).
function kiteRobbersInstall() {
  const lp = window.__lp, S = lp.state, H = window.__HR;
  H.start = () => {
    if (S.vehicleKey !== "hero" || menuOpen()) { H.up(); lp.api.setVehicle("hero"); lp.api.spawnAt(0, 0); lp.api.skipScreens(); } else { H.up(); rsqReset(); heSpawn(); }
    rsq.off = true; H.step(20); rsq.off = false; rsq.wait = 5; H.bangs = 0; H.held = false;
  };
  // a mission of chosen parts (any left out: drawn as in the game)
  H.call = (parts) => { const ok = rsqForce("robbers"), m = rsq.m; if (ok && parts) { Object.assign(m.parts, parts); m.def.begin(m); m.k.rows[0].enter(m); } return ok; };
  // one frame of a finger held on the ring (down once, then only moved); on the roof, a tap
  H.held = false;
  H.point = () => {
    const m = rsq.m, ts = m && m.k.phase === "do" ? m.k.rows[m.k.i].targets(m).filter(t => !t.off) : [];
    if (m && (m.on || m.gl)) { if (H.held) { H.up(); H.held = false; } const r = H.ready(); if (r && m.on && rsq.camU >= 1) { H.step(40); const q = (H.ready() || [])[0]; if (q) H.tap(q.x, q.y); } H.step(1); return; }
    if (ts.length) { if (!H.held) { H.down(ts[0].x, ts[0].y); H.held = true; } else H.move(ts[0].x, ts[0].y); }
    H.step(1);
  };
  // (v286) all of him in the picture -- head, feet, both sides -- and no building in front of him (four of the five places in sight)
  H.whole = (r) => {
    camera.updateMatrixWorld(true); const h = 2 * r.mid * r.o.k * (r.st === "sit" ? 0.8 : 1), w = 0.28 * h, c = camera.position, e = camera.matrixWorld.elements, v = new THREE.Vector3(), y0 = r.st === "sit" ? r.y - r.o.leg * r.o.k * 0.4 : r.in ? kr.tub.g.position.y : r.y; let on = true, free = 0;
    for (const [a, b] of [[0, 0.06], [0, 0.5], [0, 0.97], [-1, 0.45], [1, 0.45]]) { const x = r.x + e[0] * a * w, y = Math.max(r.y + 0.1, y0) + h * b, z = r.z + e[2] * a * w; v.set(x, y, z).project(camera); if (!(v.z < 1 && Math.abs(v.x) < 0.98 && Math.abs(v.y) < 0.98)) on = false; if (heClearTo(c.x, c.y, c.z, x, y, z, 0.05) > 0.985) free++; }
    H.why = !on ? "off" : free < 4 ? "hidden" : ""; return !H.why;
  };
  H.lift = () => { if (H.held) H.up(); H.held = false; };
  H.run = (max, until) => { const t0 = S.gameT; while (rsq.m && S.gameT - t0 < (max || 240) && !(until && until(rsq.m))) H.point(); if (!rsq.m) H.lift(); return +(S.gameT - t0).toFixed(1); };
  H.toRow = (key, max) => { H.run(max || 200, m => H.row() === key && m.k.phase === "do"); return H.row() === key; };
  H.leaves = () => {
    const out = [], vis = (n, o) => { if (o && o.visible) out.push(n); };
    if (rsq.m) out.push("m"); if (rsq.after) out.push("after");
    if (rsq.flare) vis("flare", rsq.flare.g); vis("arrow", rsqLd.arrow);
    if (kr.built) { vis("nick", kr.rob.nick.g); vis("paul", kr.rob.paul.g); vis("line", kr.line); vis("star", kr.st.star); vis("yellow arrow", kr.arrow); vis("ducks", kr.ducks); if (kr.tub) { vis("tub", kr.tub.g); vis("tub wheel", kr.tub.wheel); } vis("confetti", kr.conf); kr.st.loot.forEach((q, i) => vis("loot" + i, q)); kr.st.crowd.forEach(q => vis("crowd", q));
      if (kr.auto || kr.aimed) out.push("steering him"); if (kr.slow !== 1) out.push("slow"); if (kr.back) out.push("camera");
      if (S.vehicleKey !== "hero" || menuOpen()) { vis("station", kr.st.body); vis("beam", kr.st.beam); vis("lamp", kr.st.lamp); vis("bars", kr.st.bars); kr.st.shops.forEach(q => vis("shop", q)); } }
    for (const id of MK_NODE_IDS) { const e = document.getElementById(id); if (e && getComputedStyle(e).display !== "none" && !e.classList.contains("mkHidden") && !/^mkCue/.test(id)) out.push(id); }
    return out;
  };
}
module.exports = { kiteRobbersInstall };
