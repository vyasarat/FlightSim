"use strict";
// The hand that plays the helicopter's rescue (v275), in the page: real pointer events on what is under the finger
// (noisy_drive.js fakeTouchInstall), one game frame at a time. Shared by heli_rescue_checks.js and heli_rescue_renders.js.
// page.evaluate(fakeTouchInstall) first, then page.evaluate(heliRescueInstall).
function heliRescueInstall() {
  const lp = window.__lp, S = lp.state, DT = 1 / 60;
  let rs = 0x51ed; const rnd = () => (rs = (rs * 1103515245 + 12345) >>> 0) / 4294967296;
  const H = window.__HR = {
    DT, bangs: 0, onFrame: null, rnd,
    step(n) { for (let i = 0; i < (n || 1); i++) { const was = S.exploding; lp.update(DT); if (S.exploding && !was) H.bangs++; if (H.onFrame) H.onFrame(); } },
    down(x, y) { __fakeTouch([{ type: "touchStart", x, y }]); }, move(x, y) { __fakeTouch([{ type: "touchMove", x, y }]); }, up() { __fakeTouch([{ type: "touchEnd" }]); },
    tap(x, y) { H.down(x, y); H.step(4); H.up(); H.step(1); },
    // a fresh helicopter start (airport: 0 New York, 1 California, 2 London), up and flying ahead as he does
    start(ap, chase) {
      lp.api.setVehicle("helicopter"); lp.api.spawnAt(ap, 0); lp.api.skipScreens(); lp.api.setView(chase !== false);
      H.step(20); H.bangs = 0; rsq.off = true; H.tap(innerWidth / 2, innerHeight * 0.42); H.step(90); rsq.off = false;
    },
    m: () => rsq.m, row: () => rsq.m && rsq.m.k.rows[rsq.m.k.i].key,
    // something he can touch now (a ring on the glass, not one he has already sent himself to)
    ready() { const m = rsq.m; if (!m || m.k.phase !== "do" || m.kitWait || S.exploding) return null; const ts = m.k.rows[m.k.i].targets(m).filter(t => !t.off); return ts.length && !(m.way && m.way.key === H.row() && m.way.go) && !m.wantP ? ts : null; },
    leaves() {   // what a rescue would leave behind
      const out = [], vis = (n, o) => { if (o && o.visible) out.push(n); };
      if (rsq.m) out.push("m"); if (rsq.after) out.push("after");
      vis("climber", hr.cl); vis("tent", hr.tent); vis("rainbow", hr.bow); hr.folk.forEach((g, i) => vis("folk" + i, g)); if (hr.kit) { vis("winch", hr.kit.g); vis("rope", hr.kit.rope); vis("hook", hr.kit.hook); }
      if (rsq.flare) vis("flare", rsq.flare.g); if (rsq.hoops) rsq.hoops.list.forEach((q, i) => vis("hoop" + i, q));
      for (const id of MK_NODE_IDS) { const e = document.getElementById(id); if (e && getComputedStyle(e).display !== "none" && !e.classList.contains("mkHidden") && !/^mkCue/.test(id)) out.push(id); }
      if (el.hud.classList.contains("chase") !== !!S.viewChase) out.push("chase class");
      return out;
    },
    // one touch of the current step, the way a child who knows it does it; `react` s to find it first
    act(o) {
      const ts = H.ready(); if (!ts) { H.step(1); return; }
      H.step(Math.round((o.react || 0.8) * 60)); const t = (H.ready() || [])[0]; if (!t) return;
      const m = rsq.m, i = m.k.i, r = m.k.rows[i], j = () => (rnd() - 0.5) * (o.jitter === undefined ? 24 : o.jitter), x = t.x + j(), y = t.y + j();
      if (r.gesture === "tap" || !m.on) { H.tap(x, y); return; }
      const c = r.cue(m, r.targets(m)), h0 = m.t; H.down(x, y); H.step(2);
      if (c.kind === "to") { const tx = c.socket.x - t.x, ty = c.socket.y - t.y; for (let k = 1; k <= 50 && m.k.i === i && m.k.phase === "do"; k++) { H.move(x + tx * k / 48, y + ty * k / 48); H.step(1); } }
      else { const T = c.track, L = Math.hypot(T.x1 - T.x0, T.y1 - T.y0) || 1, ux = (T.x1 - T.x0) / L, uy = (T.y1 - T.y0) / L; for (let k = 1; k <= 480 && rsq.m === m && m.k.i === i && m.k.phase === "do" && m.on; k++) { const q = Math.min(1, k / 20) * 170; H.move(x + ux * q, y + uy * q); H.step(1); } }
      H.hold = Math.max(H.hold || 0, m.t - h0); H.up(); H.step(1);
    },
    // until `until(m)` (or the end), or `max` s
    play(o, until) { const t0 = S.gameT; o = o || {}; while (rsq.m && S.gameT - t0 < (o.max || 300) && !(until && until(rsq.m))) H.act(o); return S.gameT - t0; },
    to(key, o) { H.play(o || { react: 0.1 }, m => H.row() === key && m.k.phase === "do" && !!H.ready()); return H.row() === key; },
  };
}
module.exports = { heliRescueInstall };
