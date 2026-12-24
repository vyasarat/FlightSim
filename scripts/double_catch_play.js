"use strict";
// The hand that plays the Starship's double catch (v284), in the page: real pointer events, one game frame at a time.
// Shared by double_catch_checks.js and double_catch_renders.js. page.evaluate(fakeTouchInstall) first, then this.
function doubleCatchInstall() {
  const lp = window.__lp, S = lp.state, DT = 1 / 60;
  const arms = () => airports.filter(a => a.catchArms).flatMap(a => a.catchArms), rest = arms().map(h => h.position.y);
  const D = window.__DC = {
    bangs: 0, onFrame: null, hold: 0,
    step(n) { for (let i = 0; i < (n || 1); i++) { const was = S.exploding; lp.update(DT); if (S.exploding && !was) D.bangs++; if (D.onFrame) D.onFrame(); } },
    down(x, y) { __fakeTouch([{ type: "touchStart", x, y }]); }, move(x, y) { __fakeTouch([{ type: "touchMove", x, y }]); }, up() { __fakeTouch([{ type: "touchEnd" }]); },
    tap(x, y) { D.down(x, y); D.step(4); D.up(); D.step(1); },
    // a fresh Starship on its pad, the radio calling
    start(ap, chase, call) { dc.off = false; lp.api.setVehicle("starship"); lp.api.spawnAt(ap || 0, 0); lp.api.placeOnRunway(); D.up(); S.throttleHeld = false; dcReset("start"); dc.skip = 0; lp.api.skipScreens(); lp.api.setView(chase !== false); D.bangs = 0; D.hold = 0; if (call !== false) for (let i = 0; i < 240 && !dc.m; i++) D.step(1); return !!dc.m; },
    launch() { const r = el.throttleBtn.getBoundingClientRect(); D.press(true, r); for (let i = 0; i < 200 && S.phase !== "AIRBORNE"; i++) D.step(1); D.press(false, r); D.step(1); },
    press(on, r) { el.throttleBtn.dispatchEvent(new PointerEvent(on ? "pointerdown" : "pointerup", { bubbles: true, cancelable: true, pointerId: 7, isPrimary: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 })); },
    row: () => dc.m && dc.m.k.rows[dc.m.k.i].key,
    ready() { const m = dc.m; if (!m || m.k.phase !== "do" || m.kitWait || (m.s.lock && !m.s.caught)) return null; const ts = m.k.rows[m.k.i].targets(m).filter(t => !t.off); return ts.length ? ts : null; },
    boxes() {
      const out = [], add = (id, e) => { if (!e || e.classList.contains("hidden") || !e.offsetWidth) return; const c = getComputedStyle(e); if (c.display === "none" || c.visibility === "hidden") return; const r = e.getBoundingClientRect(); out.push({ id, x0: r.left, y0: r.top, x1: r.right, y1: r.bottom }); };
      for (const id of Object.keys(BUTTONS)) add(id, el[id]); add("strip", document.querySelector("#mkStrip:not(.mkHidden) .mkBand")); add("dash", document.getElementById("dash")); return out;
    },
    // on the glass and under nothing: a round thing (x, y, r)
    clear(name, x, y, r) { const bad = []; if (x - r < 0 || y - r < 0 || x + r > innerWidth || y + r > innerHeight) bad.push([D.row(), name, "off", Math.round(x), Math.round(y)]); for (const b of D.boxes()) if (Math.hypot(Math.max(b.x0 - x, 0, x - b.x1), Math.max(b.y0 - y, 0, y - b.y1)) < r) bad.push([D.row(), name, b.id, Math.round(x), Math.round(y)]); return bad; },
    px(x, y, z) { const v = new THREE.Vector3(x, y, z).project(camera); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight }; },
    act(o) {
      const ts = D.ready(); if (!ts) { D.step(1); return; }
      const m = dc.m, i = m.k.i, r = m.k.rows[i]; D.step(Math.round((o.react === undefined ? 0.8 : o.react) * 60)); if (dc.m !== m || m.k.i !== i) return;
      if (r.key === "go") { D.launch(); return; }
      const t = (D.ready() || [])[0]; if (!t) return; if (r.gesture === "tap") { D.tap(t.x, t.y); return; }
      const t0 = m.t; let x = t.x, y = t.y; D.down(x, y); D.step(2);
      for (let n = 0; n < 480 && dc.m === m && m.k.i === i && m.k.phase === "do" && !m.s.lock; n++) {
        const c = r.cue(m, r.targets(m)); if (c && c.socket) { x += Math.max(-6, Math.min(6, c.socket.x - c.handle.x)); } else { const T = c.track, L = Math.hypot(T.x1 - T.x0, T.y1 - T.y0) || 1; x += (T.x1 - T.x0) / L * 6; y += (T.y1 - T.y0) / L * 6; }
        x = Math.max(4, Math.min(innerWidth - 4, x)); y = Math.max(4, Math.min(innerHeight - 4, y)); D.move(x, y); D.step(1);
      }
      D.hold = Math.max(D.hold, m.t - t0); D.up(); D.step(1);
    },
    play(o, until) { o = o || {}; const t0 = S.gameT; while (dc.m && S.gameT - t0 < (o.max || 400) && !(until && until(dc.m))) D.act(o); return S.gameT - t0; },
    to(key) { D.play({ react: 0.1 }, m => D.row() === key && m.k.phase === "do" && !!D.ready()); return D.row() === key; },
    leaves() {   // what it would leave behind
      const out = []; if (dc.m) out.push("m"); if (dc.shot) out.push("shot"); if (dc.armA) out.push("arms held");
      for (const [n, o] of dcThings()) if (o.visible) out.push(n);
      let b = 0; scene.children.forEach(o => { if (o.children && o.children.some(q => q.userData && q.userData.dcS)) b++; }); if (b) out.push("booster in the scene");
      if (arms().some((h, i) => Math.abs(h.position.y - rest[i]) > 0.01 || h.children.some(q => q.userData.dcM))) out.push("arms not put back");
      for (const id of MK_NODE_IDS) { const e = document.getElementById(id); if (e && getComputedStyle(e).display !== "none" && !e.classList.contains("mkHidden") && !/^mkCue/.test(id)) out.push(id); }
      if (el.hud.classList.contains("chase") !== !!S.viewChase) out.push("chase class"); return out;
    },
  };
}
module.exports = { doubleCatchInstall };
