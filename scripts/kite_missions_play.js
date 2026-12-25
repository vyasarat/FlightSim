"use strict";
// The hand that plays Captain Kite's cat and his balloon (v293): the robbers' (kite_robbers_play.js: his start, a finger held on the ring) with
// their own call and what they may leave behind. Shared by kite_missions_checks.js, _renders.js and _survey.js:
// page.evaluate(fakeTouchInstall), (heliRescueInstall), (kiteRobbersInstall), then (kiteMissionsInstall).
function kiteMissionsInstall() {
  const H = window.__HR, leaves = H.leaves;
  H.mission = (key, parts) => rsqForce(key, parts || {});
  H.def = (key) => RSQ_DEFS.find(d => d.key === key);
  H.leaves = () => { const out = leaves(), name = (o) => { for (const [n, g] of [["km", km], ["cat", kc], ["balloon", kb], ["cats", kc.cats], ["cat card", kc.signs], ["props", kc.props], ["ends", kc.ends], ["balloons", kb.list], ["things", kb.props], ["duck", kb.duck || {}], ["folk", km.folk]]) for (const k in g) if (g[k] === o || (g[k] && g[k].g === o)) return n + "." + k; return "?"; };
    for (const o of km.all) if (o.visible) out.push(name(o)); if (km.hang) out.push("hanging"); return out; };
  // every one of the parts at least once, in as few missions as there are choices
  H.sets = (key) => { const P = H.def(key).parts, n = Math.max(...Object.values(P).map(l => l.length)); return Array.from({ length: n }, (q, i) => Object.fromEntries(Object.keys(P).map((k, j) => [k, P[k][(i + j) % P[k].length]]))); };
}
module.exports = { kiteMissionsInstall };
