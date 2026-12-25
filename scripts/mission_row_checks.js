"use strict";
// AS HE PLAYS (v292; the parent, 2026-12-24, after trying it on the iPad: "tap the card, launch straight away", "three missions in a row in each, all
// different, tapping only the radio button", "the way a four-year-old plays: no waiting, no reading, tapping straight away"). Everything here goes
// through the glass: the cards, the launch button and the radio button are touched where they are drawn, the moment they are there.
//   MR1  the Starship: the card, then the launch button at once (held; or tapped again and again, then held), and it IS the catch; three launches in a row are; he
//        can leave it (go home, eject, the cards) and the next launch is the catch again
//   MR2  helicopter, speedboat, monster truck, Captain Kite: the card, the place, the radio button at once, on the ground too; the mission to its end, the
//        radio again the moment it is there: three in a row, no bang, never more than `WAIT` s without the button. (v294) Every kind of mission his vehicle
//        has comes before one comes back, and none has a part, or a place, that it had the time before
const { fakeTouchInstall } = require("./noisy_drive.js"), { doubleCatchInstall } = require("./double_catch_play.js"), { heliRescueInstall } = require("./heli_rescue_play.js"), { boatRescueInstall } = require("./boat_rescue_play.js"), { truckRescueInstall } = require("./truck_rescue_play.js"), { kiteRobbersInstall } = require("./kite_robbers_play.js");
const VEH = [["helicopter", [heliRescueInstall]], ["speedboat", [heliRescueInstall, boatRescueInstall]], ["monster", [heliRescueInstall, truckRescueInstall]], ["hero", [heliRescueInstall, kiteRobbersInstall]]];
//   MR3  the helicopter as far from every rescue as the radio reaches (its way there is the longest there is), and on the ground at each city: the button, and
//        the mission to its end, every hoop of the way drawn. (v294) So for each kind of mission it has, and from far off over the land and over the sea
const WAIT = 1.2;   // s from a mission's end (or from his start) to the button
// the finger on the cards and the buttons, as they are drawn
function rowInstall() {
  const lp = window.__lp, S = lp.state, DT = 1 / 60, R = window.__ROW = { bangs: 0, onFrame: null,
    step(n) { for (let i = 0; i < (n || 1); i++) { const was = S.exploding; lp.update(DT); if (S.exploding && !was) R.bangs++; if (R.onFrame) R.onFrame(); } },
    at(e) { if (!e || e.classList.contains("hidden") || e.classList.contains("hiddenS")) return null; const r = e.getBoundingClientRect(); if (!r.width) return null; const x = r.left + r.width / 2, y = r.top + r.height / 2, h = document.elementFromPoint(x, y); return h && (h === e || e.contains(h)) ? { x, y } : null; },
    down(e) { const p = R.at(e); if (!p) return false; __fakeTouch([{ type: "touchStart", x: p.x, y: p.y }]); return true; }, up() { __fakeTouch([{ type: "touchEnd" }]); },
    tap(e, n) { if (!R.down(e)) return false; R.step(n || 5); R.up(); return true; },
    // (a rocket's "where to?" cards, whenever they are up)
    where() { if (el.screenDest.classList.contains("hiddenS")) return true; const q = document.querySelector(".destCard"); q.scrollIntoView({ block: "center" }); const ok = R.tap(q); R.step(1); return ok; },
    // the cards: his vehicle, and its place if it has a choice of them
    pick(v, place) {
      R.step(3); R.where(); if (!menuOpen()) { R.tap(R.at(el.vehBtn) ? el.vehBtn : el.menuBtn); R.step(3); }
      const c = document.querySelector('.vehCard[data-v="' + v + '"]'); c.scrollIntoView({ block: "center" }); if (!R.tap(c)) return "no card"; R.step(1);
      if (menuOpen()) { const q = document.querySelector('.dirCard[data-place="' + (place || (v === "speedboat" ? "ca" : "ny")) + '"]'); q.scrollIntoView({ block: "center" }); if (!R.tap(q)) return "no place"; R.step(1); }
      if (!R.where()) return "no planet";
      return menuOpen() ? "still the cards" : S.vehicleKey === v ? "" : S.vehicleKey;
    },
  };
}
module.exports = async function missionRowChecks({ newPage, check, beat }) {
  const only = (process.env.ROW_ONLY || "").split(",").filter(Boolean), want = (n) => !only.length || only.includes(n);
  for (const [W, HH] of [[1024, 768], [820, 1180]]) {
    const at = `${W}x${HH}`, land = W > HH;
    if (want("starship")) {
      const { page, ctx, errors } = await newPage(W, HH); await page.evaluate(fakeTouchInstall); await page.evaluate(doubleCatchInstall); await page.evaluate(rowInstall); await page.evaluate(() => { __lp.noRender = true; });
      const x = await page.evaluate(() => {
        const R = __ROW, D = __DC, S = __lp.state, out = []; dc.off = false;   // (the page the harness gives has it off)
        const go = (how) => {   // the launch button, touched the moment it is on the glass
          const o = { how, wait: 0 }; R.where(); for (; o.wait < 600 && !R.at(el.throttleBtn); o.wait++) R.step(1); const y0 = S.y;
          if (how === "hold") { R.down(el.throttleBtn); for (let i = 0; i < 600 && S.phase !== "AIRBORNE"; i++) R.step(1); R.up(); }
          else { for (let i = 0; i < 6; i++) { R.tap(el.throttleBtn, 4); R.step(8); } R.down(el.throttleBtn); for (let i = 0; i < 600 && S.phase !== "AIRBORNE"; i++) R.step(1); R.up(); }   // (six quick taps, then held)
          for (let i = 0; i < 240 && !dcHolds(); i++) R.step(1);
          o.phase = S.phase; o.on = dcHolds(); o.row = D.row() || null; return o;
        };
        for (const how of ["hold", "taps"]) { const bad = R.pick("starship"), o = go(how); o.bad = bad; if (o.on) { D.play({ react: 0.3 }); o.done = flags.dcDone || 0; R.step(1); o.pad = S.phase; const n = go("hold"); o.next = n.on; o.nextWait = n.wait; } out.push(o); }
        // left half way, each way out; the next launch is the catch again
        for (const [way, step] of [["home", "light"], ["eject", "light"], ["eject", "slow"], ["eject", "photo"], ["cards", "slow"]]) { const o = { how: "left: " + way + " at " + step, bad: R.pick("starship") }; go("hold"); if (!dcHolds()) { o.on = false; out.push(o); continue; } D.to(step); if (way === "home") o.got = R.tap(el.skipBtn); else if (way === "eject") o.got = R.tap(el.ejectBtn); else o.got = R.tap(el.menuBtn); R.step(3); o.left = !dcHolds();
          for (let i = 0; i < 60 * 90 && eject.active; i++) R.step(1); if (way === "cards") R.pick("starship"); for (let i = 0; i < 60 * 60 && !(S.phase === "TAXI" && dcOnPad()); i++) R.step(1); o.home = dcOnPad(); const n = go("hold"); o.on = n.on; out.push(o); }
        return { out, bangs: R.bangs };
      });
      console.log(`MR1 ${at} ` + JSON.stringify(x)); if (beat) beat();
      check(`MR1 ${at} the Starship: the card, the launch button at once, however he touches it, and it is the catch; to its end, and the next launch is again; left half way, and the next one is again`, x.out.length === 7 && x.out.every(o => !o.bad && o.on && o.home !== false && (o.done === undefined || o.next) && o.left !== false) && !x.bangs, x);
      check(`mission row ${at} starship: no page errors`, !errors.length, errors.slice(0, 3)); await ctx.close();
    }
    for (const [v, inst] of VEH) {
      if (!want(v)) continue;
      const { page, ctx, errors } = await newPage(W, HH); await page.evaluate(fakeTouchInstall); for (const f of inst) await page.evaluate(f); await page.evaluate(rowInstall); await page.evaluate(() => { __lp.noRender = true; });
      const x = await page.evaluate((v) => {
        const R = __ROW, H = __HR, S = __lp.state, o = { v, runs: [] }; localStorage.removeItem("lp.decks"); deckS.d = null; o.bad = R.pick(v); H.bangs = 0; R.bangs = 0;
        for (let n = 0; n < 4; n++) {   // (the fourth: only that it starts)
          const r = { n, wait: 0 }; for (; r.wait < 60 * 12 && !R.at(el.radioBtn); r.wait++) R.step(1); r.wait = +(r.wait / 60).toFixed(2); r.phase = S.phase; r.at = [S.x, S.y, S.z].map(Math.round);
          if (!R.at(el.radioBtn)) { r.why = { radio: rsq.radio, m: !!rsq.m, wash: !!(twWashCan() && twWashNear()), bucket: state.vp.heli && btnBucketShows(), toy: !!toyWorld.held, defs: rsqDefsNow().map(d => [d.key, !!d.free(true), !!(d.mine && d.mine()), !!d.site(true)]) }; o.runs.push(r); break; }
          r.tap = R.tap(el.radioBtn); R.step(2); const m = rsq.m; r.on = !!m && !m.call; if (!r.on) { o.runs.push(r); break; } r.key = m.key; r.parts = Object.assign({}, m.parts); r.site = [m.site.x, m.site.z].map(Math.round); if (n === 3) { o.runs.push(r); break; }
          if (v === "monster") { let out = !mtCovers(S.x, S.z, -10); r.arena = r.road = 0; R.onFrame = null; H.onFrame = () => { const a = mtCovers(S.x, S.z, -10); if (!a) out = true; else if (out) r.arena++; if (Math.abs(hwyNearest(S.x, S.z).lateral) < highway.halfW) r.road++; }; }
          const d0 = flags.rsqDone || 0; r.s = +(v === "hero" ? H.run(300) : H.play({ react: 0.3 })).toFixed(1); r.done = (flags.rsqDone || 0) - d0; r.end = rsq.log.slice(-1)[0].what; r.bangs = H.bangs + R.bangs; o.runs.push(r);
        }
        const P = o.runs.filter(r => r.parts), K = rsqDefsNow().length; o.same = []; o.kinds = [new Set(P.slice(0, K).map(r => r.key)).size, K];
        P.forEach((r, i) => { const was = P.slice(0, i).reverse().find(q => q.key === r.key); if (!was) return; for (const k in r.parts) if (r.parts[k] === was.parts[k]) o.same.push([i, k, r.parts[k]]); if (r.parts.where && String(r.site) === String(was.site)) o.same.push([i, "site", r.site]); });
        return o;
      }, v);
      console.log(`MR2 ${at} ${v} ` + JSON.stringify(x)); if (beat) beat();
      check(`MR2 ${at} ${v}: the card, then only the radio button: it is there within ${WAIT} s at the start and after every mission, on the ground too, and starts one, joined: three in a row to their end and a fourth begun, every kind of mission before one comes back, no part and no place as the time before, no bang${v === "monster" ? ", never back over the arena or on the motorway" : ""}`, !x.bad && x.runs.length === 4 && x.runs.every((r, i) => r.on && r.wait <= WAIT && (i === 3 || (r.done === 1 && !r.bangs && !r.arena && !r.road))) && x.kinds[0] === Math.min(x.kinds[1], 4) && !x.same.length, x);
      check(`mission row ${at} ${v}: no page errors`, !errors.length, errors.slice(0, 3)); await ctx.close();
    }
    if (want("helicopter") || want("far")) {
      const { page, ctx, errors } = await newPage(W, HH); await page.evaluate(fakeTouchInstall); await page.evaluate(heliRescueInstall); await page.evaluate(rowInstall); await page.evaluate(() => { __lp.noRender = true; });
      const x = await page.evaluate(() => {
        const R = __ROW, H = __HR, S = __lp.state, T = TUNE.rescue.heli, out = [], sites = { climber: () => hr.sites, littleboat: () => hsr.sites };
        H.start(0); const KINDS = rsqDefsNow().map(d => d.key), sees = {};
        // as far from every place of this kind as the radio reaches: the first over the land and the first over the sea
        const far = (key) => { const L = sites[key](), near = (x, z) => Math.min(...L.map(s => Math.hypot(s.x - x, s.z - z))), P = []; for (const s of L) for (let a = 0; a < 16; a++) { const q = { x: s.x + Math.cos(a * Math.PI / 8) * (T.callFar - 80), z: s.z + Math.sin(a * Math.PI / 8) * (T.callFar - 80) }; if (near(q.x, q.z) > T.callFar - 200) P.push(Object.assign(q, { wet: terrainEff(q.x, q.z) < seaLevelAt(q.x, q.z) })); } sees[key] = P.length; return [P.find(q => !q.wet), P.find(q => q.wet)]; };
        const turn = (key) => { for (const k of KINDS) if (k !== key) deckDealt("kind.heli", KINDS, k); };   // (the other one just dealt: it is this one's turn)
        const go = (o) => { for (o.wait = 0; o.wait < 72 && !R.at(el.radioBtn); o.wait++) R.step(1); turn(o.key); o.tap = R.tap(el.radioBtn); R.step(2); const m = rsq.m; o.on = !!m && !m.call && m.key === o.key; if (o.on) { let n = 0, bad = 0; H.onFrame = () => { const m = rsq.m; if (!m || !m.way || !rsq.hoops) return; n = Math.max(n, m.way.pts.length); if (m.way.pts.length > rsq.hoops.list.length) bad++; }; o.d = Math.round(Math.hypot(m.site.x - S.x, m.site.z - S.z)); o.s = +H.play({ react: 0.3 }).toFixed(1); H.onFrame = null; o.hoops = n; o.short = bad; o.end = rsq.log.slice(-1)[0].what; } o.bangs = H.bangs + R.bangs; out.push(o); };
        for (const key of KINDS) for (const q of far(key)) { if (!q) { out.push({ key, none: true }); continue; } H.start(0); R.bangs = 0; S.x = q.x; S.z = q.z; S.y = heli.altitude = Math.max(S.y, terrainEff(q.x, q.z) + 120); heli.target = null; H.step(5); go({ key, from: q.wet ? "far, sea" : "far, land", at: [q.x, q.z].map(Math.round) }); }
        for (const key of KINDS) for (const ap of [1, 2]) { __lp.api.setVehicle("helicopter"); __lp.api.spawnAt(ap, 0); __lp.api.skipScreens(); H.bangs = R.bangs = 0; H.step(20); go({ key, from: "ground " + ap }); }
        return { sees, out };
      });
      console.log(`MR3 ${at} ` + JSON.stringify(x)); if (beat) beat();
      check(`MR3 ${at} the helicopter, far from every rescue and on the ground at the other cities: the button, the whole way drawn, the mission to its end, each kind of it`, x.out.length === 4 * Object.keys(x.sees).length && x.out.every(o => o.on && o.wait < 72 && !o.short && o.end === "end:done" && !o.bangs) && Object.keys(x.sees).every(k => x.out.filter(o => o.key === k && o.d > 3000).length === 2), x);
      check(`mission row ${at} helicopter, far: no page errors`, !errors.length, errors.slice(0, 3)); await ctx.close();
    }
  }
};
