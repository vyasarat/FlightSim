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
      for (const n in hr.who) vis(n, hr.who[n]); for (const n in rpHeld) vis(n, rpHeld[n]); vis("rainbow", hr.bow); hr.folk.forEach((g, i) => vis("folk" + i, g)); if (hr.kit) { vis("winch", hr.kit.g); vis("rope", hr.kit.rope); vis("hook", hr.kit.hook); }
      vis("arrow", rsqLd.arrow); if (document.querySelector(".rsqDim")) out.push("dimmed button"); if (rsq.flare) vis("flare", rsq.flare.g); if (rsq.hoops) rsq.hoops.list.forEach((q, i) => vis("hoop" + i, q));
      for (const id of MK_NODE_IDS) { const e = document.getElementById(id); if (e && getComputedStyle(e).display !== "none" && !e.classList.contains("mkHidden") && !/^mkCue/.test(id)) out.push(id); }
      if (el.hud.classList.contains("chase") !== !!S.viewChase) out.push("chase class");
      return out;
    },
    // what is wrong with what he must tap now, read off the page: the ring, and the hoop as it is DRAWN, whole on the
    // screen and clear of every control (the buttons, the strip, the dials, the seat's frame); a moved one says which way
    boxes() {
      const out = [], add = (id, e) => { if (!e || e.classList.contains("hidden") || !e.offsetWidth) return; const c = getComputedStyle(e); if (c.display === "none" || c.visibility === "hidden") return; const r = e.getBoundingClientRect(); out.push({ id, x0: r.left, y0: r.top, x1: r.right, y1: r.bottom }); };
      for (const id of Object.keys(BUTTONS)) add(id, el[id]); add("strip", document.querySelector("#mkStrip:not(.mkHidden) .mkBand")); for (const id of ["dash", "brow", "pillarL", "pillarR", "titanArrow"]) add(id, document.getElementById(id));
      return out;
    },
    clear() {
      const ts = H.ready(), m = rsq.m, bad = []; if (!ts || m.on) return bad; camera.updateMatrixWorld();
      const t = ts[0], B = H.boxes(), v = new THREE.Vector3(), judge = (n, x0, y0, x1, y1, x, y, r) => { if (x0 < 8 || y0 < 8 || x1 > innerWidth - 8 || y1 > innerHeight - 8) bad.push([H.row(), n, "off", Math.round(x), Math.round(y)]); for (const b of B) if (Math.hypot(Math.max(b.x0 - x, 0, x - b.x1), Math.max(b.y0 - y, 0, y - b.y1)) < r) bad.push([H.row(), n, b.id, Math.round(x), Math.round(y)]); };
      judge("ring", t.x - t.r, t.y - t.r, t.x + t.r, t.y + t.r, t.x, t.y, t.r);
      const w = m.way, h = w && w.key === H.row() ? rsq.hoops.list[w.i] : null;
      if (h) {
        if (!h.visible) bad.push([H.row(), "hoop hidden"]); h.updateMatrixWorld(); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, behind = false; const P = h.geometry.attributes.position;
        for (let i = 0; i < P.count; i += 3) { v.fromBufferAttribute(P, i).applyMatrix4(h.matrixWorld).project(camera); if (!(v.z < 1)) behind = true; const x = (v.x + 1) / 2 * innerWidth, y = (1 - v.y) / 2 * innerHeight; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
        if (behind) bad.push([H.row(), "hoop behind"]); else judge("hoop", x0, y0, x1, y1, (x0 + x1) / 2, (y0 + y1) / 2, Math.max(x1 - x0, y1 - y0) / 2);
        if (Math.hypot((x0 + x1) / 2 - t.x, (y0 + y1) / 2 - t.y) > 60) bad.push([H.row(), "hoop not in its ring", Math.round((x0 + x1) / 2 - t.x), Math.round((y0 + y1) / 2 - t.y)]);
      }
      // the real place, and the way the arrow points (its own tip, on the glass)
      const p = w && w.key === H.row() ? w.pts[w.i] : H.placeOf ? H.placeOf(m) : H.row() === "land" ? m.site.pad : m.def.station(m), e = new THREE.Vector3(p.x, p.y, p.z).applyMatrix4(camera.matrixWorldInverse), A = rsqLd.arrow, on = !!A && A.visible;
      const far = e.z > 0 || Math.abs(e.x / e.z) > Math.tan(camera.fov * DEG / 2) * camera.aspect; if (far && !on) bad.push([H.row(), "no arrow", Math.round(e.x), Math.round(e.z)]);
      if (far && on) { A.updateMatrixWorld(); const tip = v.set(1, 0, 0).applyMatrix4(A.matrixWorld).project(camera).x, c = new THREE.Vector3().setFromMatrixPosition(A.matrixWorld).project(camera).x; if (Math.abs(e.x) > 60 && Math.sign(tip - c) !== Math.sign(e.x)) bad.push([H.row(), "arrow the wrong way", Math.round(e.x), +(tip - c).toFixed(3)]); }
      return bad;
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
    // whose bang is it? Every bang from here to stop(): what he met, the alarm's unbroken seconds before it, `helped` (the
    // rescue was flying him), `since` (s since it last did) and `led` (it took him over with nothing ahead of him and gave
    // him back with something solid ahead). `mute`: frames something solid was ahead and the alarm stayed off.
    whose() {
      const o = { hits: [], mute: 0 }, oHit = vehWallHit, was0 = H.onFrame; let last = null, warn = 0, was = S.exploding, on = false, safe0 = true, led = false, since = Infinity, off = 0;
      const quiet = () => [typeof demoAlarmMuted === "function" && demoAlarmMuted, typeof carrierAlarmMuted === "function" && carrierAlarmMuted].some(f => f && f());
      window.vehWallHit = function (b, h) { last = h; return oHit(b, h); };
      H.onFrame = () => {
        if (was0) was0();
        if (S.exploding) { if (!was) o.hits.push({ kind: last ? last.kind : null, warn: +(warn / 60).toFixed(2), helped: on, since: isFinite(since) ? +(since / 60).toFixed(2) : null, led: led && since < TUNE.crashWarnTime * 60, at: [S.x, S.y, S.z].map(Math.round) }); was = true; on = led = false; since = Infinity; warn = off = 0; last = null; return; }
        was = false; last = null; warn = S.alarmOn ? warn + 1 : 0;
        const ahead = S.phase === "AIRBORNE" && heliWarnAhead(), h = !!(rsq.m && (rsq.m.gl || rsq.m.on)) || !!hr.climb || (!!heli.target && heli.target === hr.tgt);
        off = ahead && !S.alarmOn && !quiet() ? off + 1 : 0; if (off > 2) o.mute++;
        if (h) { if (!on) safe0 = !ahead; led = safe0 && ahead; since = 0; } else since++;
        on = h;
      };
      o.stop = () => { H.onFrame = was0; window.vehWallHit = oHit; return { hits: o.hits, mute: o.mute }; };
      return o;
    },
    // until `until(m)` (or the end), or `max` s
    play(o, until) { const t0 = S.gameT; o = o || {}; while (rsq.m && S.gameT - t0 < (o.max || 300) && !(until && until(rsq.m))) H.act(o); return S.gameT - t0; },
    to(key, o) { H.play(o || { react: 0.1 }, m => H.row() === key && m.k.phase === "do" && !!H.ready()); return H.row() === key; },
  };
}
module.exports = { heliRescueInstall };
