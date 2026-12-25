"use strict";
// THE STARSHIP'S DOUBLE CATCH (v285, doublecatch.js; the ship's half v289, doublecatch2.js), played by real touches on the iPad both ways.
//   DC1  on the pad the voice tells him, and it waits as long as he stands there; launched at once, or before it has spoken, it is the mission (v292)
//   DC2  the whole of it: the twenty-four steps in order, no bang, brisk, the voice's line at every step; then the whole rocket on its pad; no more draws than the first half's worst
//   DC3  everything he must touch on the screen and clear of every control; the tower, the arms and the booster in the picture at
//        the catch; the camera still under his finger; zero text
//   DC4  hands off after the launch: the help does every step with him
//   DC5  the arms held away from the light: the booster hovers, never comes down, never bangs; brought back, they catch it
//   DC6  every way out at five of the steps: over at once, nothing left, the arms back at their place
//   DC8  every launch from the pad is the mission (v292): after any ending, or left by any way out, his next launch is the mission again; a launch left
//        early still has its flight's event waiting; the bang exit (none is possible) puts him high up and flying
//   DC9  the ship's half: his drag moves the handle and the ship eases after it: the wrong way or let go undoes nothing, never a jump, never past the end; a drag at a tap's step turns nothing
//   DC10 the surprises: each dealt once before any comes back; night, fog and wind each played home, and the sky given back
//   DC7  the same wild finger for four minutes: no bang, never stuck
const { fakeTouchInstall } = require("./noisy_drive.js"), { doubleCatchInstall } = require("./double_catch_play.js");
const STEPS = ["go", "tip", "light", "split", "turn", "burn", "fins", "slow", "open", "arms", "horn", "crew", "off", "door", "sats", "photo", "earth", "brake", "belly", "glow", "point", "flip", "arms2", "stack"];
module.exports = async function doubleCatchChecks({ newPage, check, beat }) {
  for (const [W, HH] of [[1024, 768], [820, 1180]]) {
    const at = `${W}x${HH}`, land = W > HH, { page, ctx, errors } = await newPage(W, HH);
    await page.evaluate(fakeTouchInstall); await page.evaluate(doubleCatchInstall); await page.evaluate(() => { __lp.noRender = true; });
    const want = (n) => !process.env.DC_ONLY || process.env.DC_ONLY.split(",").includes(String(n));
    const ev = async (tag, f, a) => { const r = await page.evaluate(f, a); if (beat) beat(tag); console.log(`${tag} ${at} ` + JSON.stringify(r)); return r; };
    if (land && want(1)) {
      const r = await ev("DC1", () => {
        const D = __DC, S = __lp.state, o = {}; D.start(0, true, false); let t = 0; while (!dc.m && t < 10) { D.step(1); t += 1 / 60; } o.first = +t.toFixed(1); o.strip = mk.stripOn; o.ring = !!D.ready();
        const m0 = dc.m, up = flags.liftoff; for (let i = 0; i < 60 * 150; i++) D.step(1); o.waits = dc.m === m0 && m0.call && flags.liftoff === up && S.phase === "TAXI"; o.still = !!D.ready();
        // the fire button the moment he stands there, and a tap or two on it first
        o.early = [0, 6].map(n => { const j = flags.dcJoins || 0, u = flags.liftoff, B = () => el.throttleBtn.getBoundingClientRect(); D.start(0, true, false); D.step(n); for (let i = 0; i < n / 3; i++) { D.press(true, B()); D.step(3); D.press(false, B()); D.step(3); } D.press(true, B()); D.step(130); const r = { up: flags.liftoff === u + 1, m: dcHolds(), joined: (flags.dcJoins || 0) - j }; D.press(false, B()); D.step(5); dcReset("start"); return r; });
        // come down at home with his ship, the new rocket not out yet, the fire button held: it is out, and it is the mission
        D.start(0, true, false); D.step(10); dcReset("start"); rk.stage = 1; rk.refitT = 3; S.throttleHeld = false; D.press(true, el.throttleBtn.getBoundingClientRect()); D.step(130); o.fresh = { stage: rk.stage, m: dcHolds(), up: S.phase }; D.press(false, el.throttleBtn.getBoundingClientRect()); D.step(5); dcReset("start"); return o;
      });
      check("DC1 on the pad the voice tells him within two seconds (a ring on the fire button, no strip), and it waits for him as long as he stands there; launched the moment he is there, or after a tap or two, or before the new rocket is out: it is the mission", r.first < 2 && !r.strip && r.ring && r.waits && r.still && r.early.every(q => q.up && q.m && q.joined === 1) && r.fresh.stage === 0 && r.fresh.m && r.fresh.up === "AIRBORNE", r);
    }
    if (want(2)) {
      await page.evaluate(async () => { __DC.start(0, true, false); __lp.update(1 / 60); try { await __lp.audio.unlock(); } catch (e) {} for (let i = 0; i < 100 && !(vo.actKey === "catch" && voReady()); i++) { voLoadFrame(); await new Promise(r => setTimeout(r, 100)); } });
      const p = await ev("DC2", (ap) => {
        const D = __DC, S = __lp.state; D.start(ap); const o = { steps: [], at: {}, wait: 0, bad: [], text: [], cam: 0, pic: [], draws: {}, low: {}, t0: S.gameT }, n0 = vo.log ? vo.log.length : 0, d0 = flags.dcDone || 0; let idle = 0, n = 0, rel = null;
        const seen = (nm, x, y, z) => { const q = D.px(x, y, z); if (q.x < 0 || q.y < 0 || q.x > innerWidth) o.pic.push([nm, "off", Math.round(q.x), Math.round(q.y)]); for (const b of D.boxes()) if (q.x > b.x0 && q.x < b.x1 && q.y > b.y0 && q.y < b.y1) o.pic.push([nm, b.id, Math.round(q.x), Math.round(q.y)]); };
        D.onFrame = () => {
          const m = dc.m; if (!m) return; const k = m.k, key = D.row(); n++; if (o.at[key] === undefined) { o.at[key] = +(S.gameT - o.t0).toFixed(1); o.steps.push(key); }
          const rd = D.ready(), beat = (key === "crew" || key === "stack") && k.phase === "pay" && m.showN !== o.shown; o.shown = m.showN; if (dc.shot && dc.shot.u >= 1 && !m.kitWait) { const dk = key + "." + k.phase; if (k.phase === "do" ? !o.draws[dk] : k.payT > 0.6 && !o.draws[dk]) { renderer.render(scene, camera); o.draws[dk] = renderer.info.render.calls; } }
          if (dc.shot && dc.shot.u >= 1) { const up = camera.position.y - terrainEff(camera.position.x, camera.position.z); if (!(up >= (o.low[key] === undefined ? 1e9 : o.low[key]))) o.low[key] = +up.toFixed(1); }
          idle = rd || S.touching || S.throttleHeld || beat ? 0 : idle + 1 / 60; if (idle > o.wait) { o.wait = +idle.toFixed(2); o.waitAt = key; }
          if (rd && key !== "go" && n % 6 === 0) for (const t of rd) o.bad.push(...D.clear("ring", t.x, t.y, Math.min(48, t.r)));
          if (dc.shot && S.touching) { const a = dcAnchor(m, dc.shot.at, new THREE.Vector3()), v = camera.position.clone().sub(a); if (rel && rel.s === dc.shot) o.cam = Math.max(o.cam, v.distanceTo(rel.v), camera.quaternion.angleTo(rel.q)); rel = { s: dc.shot, v, q: camera.quaternion.clone() }; } else rel = null;
          if ((key === "arms" || key === "arms2") && !m.kitWait && k.phase === "do" && n % 10 === 0) {
            for (const h of m.tw.a.catchArms) { h.updateWorldMatrix(true, false); const e = new THREE.Vector3(0, 0, 20).applyMatrix4(h.matrixWorld); seen("arm", e.x, e.y, e.z); }
            const h = dcHB(m), f = dcHF(m); if (h.y - f < m.tw.arm + 6) { seen("its middle", h.x, h.y - f / 2, h.z); seen("its foot", h.x, h.y - f, h.z); }
          }
          if ((key === "arms" || key === "arms2") && m.s.caught && !o[key]) {   // how big it is as it is caught, and whether an arm or the tower is in front of it
            const h = dcHB(m), F = dcHF(m), up = m.two ? DCQ.two.hp * 0.8 * dcSize() * DCQ.big : 0, a = D.px(h.x, h.y + up, h.z), f = D.px(h.x, h.y - F, h.z), c = o[key] = { tall: +(Math.abs(f.y - a.y) / document.getElementById("dash").getBoundingClientRect().top).toFixed(2), top: Math.round(a.y), foot: Math.round(f.y), hid: [] };
            m.tw.a.catchArms.forEach(q => q.updateWorldMatrix(true, true)); const ray = new THREE.Raycaster(), all = m.tw.a.catchArms.flatMap(q => q.children);
            for (const d of [0.35, 0.5, 0.65, 0.8, 0.95]) { const q = new THREE.Vector3(h.x, h.y - F * d, h.z), v = q.clone().sub(camera.position), L = v.length(); ray.set(camera.position, v.normalize()); ray.far = L - 4; if (ray.intersectObjects(all).length) c.hid.push(d); }
          }
          if (n % 30 === 0) { const s = [...document.querySelectorAll("#mkStrip, #mkLayer, #mkGhost")].map(e => e.textContent.trim()).join(""); if (s) o.text.push(s); }
        };
        D.play({ react: 1.6 }); D.onFrame = null; o.total = +(S.gameT - o.t0).toFixed(1); o.hold = +D.hold.toFixed(1); o.cam = +o.cam.toFixed(4); o.bangs = D.bangs; o.done = (flags.dcDone || 0) - d0; o.left = D.leaves(); o.bad = o.bad.slice(0, 8); o.pic = o.pic.slice(0, 8);
        o.after = { phase: S.phase, stage: rk.stage, y: Math.round(S.y), vis: vehicleModel.visible }; D.step(240); o.after.y4 = Math.round(S.y); renderer.render(scene, camera); o.after.draws = renderer.info.render.calls; o.after.bangs = D.bangs;
        o.sky = S.sky | 0; o.voice = vo.log ? vo.log.slice(n0).filter(q => !q.why || q.why === "ended" || q.t1).map(q => q.id) : []; return o;
      }, land ? 0 : 1);
      check(`DC2 (${at}) the twenty-four steps in order, both caught, no bang, nothing left, and the whole rocket on its pad, ready to fly`, JSON.stringify(p.steps) === JSON.stringify(STEPS) && p.done === 1 && !p.bangs && !p.after.bangs && !p.left.length && p.after.phase === "TAXI" && p.after.stage === 0 && p.after.vis && Math.abs(p.after.y4 - p.after.y) < 3 && p.sky === 0, { steps: p.steps, left: p.left, after: p.after });
      check(`DC2 (${at}) brisk: ${p.total} s in all, no wait over 4 s (${p.wait} s, ${p.waitAt}), no drag over 5 s (${p.hold} s)`, p.total > 80 && p.total < 300 && p.wait <= 4 && p.hold <= 5, p.at);
      for (const [key, name, least] of [["arms", "booster", 0.5], ["arms2", "ship", land ? 0.4 : 0.35]]) { const c = p[key]; check(`DC3 (${at}) the ${name}'s catch is the picture: at least ${least} of its height (the glass above the dials) (${c && c.tall}), whole, no arm in front of it`, !!c && c.tall >= least && c.top > 0 && c.foot < HH && !c.hid.length, c); }
      check(`DC3 (${at}) the camera is over the ground at every step (a picture from under it hides everything)`, STEPS.every(q => p.low[q] > 1), p.low);
      const half = (two) => Math.max(...Object.entries(p.draws).filter(([q]) => (STEPS.indexOf(q.split(".")[0]) >= 12) === two).map(q => q[1])); p.worst = [half(false), half(true)];
      check(`DC2 (${at}) the ship's half draws no more than the first half's worst, give or take what drives by (${p.worst.join(" / ")})`, p.worst[1] <= p.worst[0] + 10, p.draws);
      check(`DC2 (${at}) the voice tells it: the opening, a line for nearly every step, why the ship is safe, each half its own ending`, p.voice.includes("open") && p.voice.filter(q => /^step/.test(q)).length >= 18 && p.voice.includes("boom") && p.voice.includes("safe") && p.voice.filter(q => /^half/.test(q)).length === 1 && p.voice.some(q => /^celebrate/.test(q)), p.voice);
      check(`DC3 (${at}) every ring on the screen and clear of every control; the arms and the booster in the clear at the catch; the camera still under his finger; zero text`, !p.bad.length && !p.pic.length && p.cam < 0.02 && !p.text.length, { bad: p.bad, pic: p.pic, cam: p.cam, text: p.text });
    }
    if (land && want(4)) {
      const h = await ev("DC4", () => { const D = __DC, S = __lp.state; D.start(0); D.launch(); const t0 = S.gameT; let last = "", since = t0, worst = 0; while (dc.m && S.gameT - t0 < 2400) { D.step(1); const k = D.row() + (dc.m ? dc.m.k.phase : ""); if (k !== last) { last = k; since = S.gameT; } worst = Math.max(worst, S.gameT - since); } return { on: !!dc.m, done: dc.log.slice(-1)[0].what, worst: Math.round(worst), t: Math.round(S.gameT - t0), bangs: D.bangs, left: D.leaves() }; });
      check("DC4 left alone after the launch, the help does every step with him: caught, home, no bang, no step stuck", !h.on && h.done === "end:done" && h.worst < 90 && !h.bangs && !h.left.length, h);
    }
    if (want(5)) {
      const w = await ev("DC5", () => {
        const D = __DC, S = __lp.state; D.start(0); D.to("arms"); const m = dc.m, t = D.ready()[0], dir = m.s.start > 0 ? -1 : 1; let x = t.x; D.down(x, t.y); for (let i = 0; i < 60; i++) { x += dir * 4; D.move(x, t.y); D.step(1); }
        let lo = 1e9, hi = 0; for (let i = 0; i < 60 * 90; i++) { D.step(1); if (i > 60 * 8) { lo = Math.min(lo, m.b.y - dcFootB(m) - m.tw.arm); hi = Math.max(hi, m.b.y - dcFootB(m) - m.tw.arm); } } const o = { lo: +lo.toFixed(1), hi: +hi.toFixed(1), lock: m.s.lock, said: !!m.s.said };
        D.up(); D.step(5); D.act({ react: 0.2 }); for (let i = 0; i < 400 && !m.s.caught; i++) D.step(1); o.caught = !!m.s.caught; o.bangs = D.bangs; dcReset("start"); o.left = D.leaves(); return o;
      });
      check(`DC5 (${at}) the arms held away from it for a minute and a half: it hovers over them and never comes down; then lined up, caught`, w.lo > 2.5 && w.hi < 9 && !w.lock && w.caught && !w.bangs && !w.left.length, w);
    }
    if (land && want(6)) {
      const x = await ev("DC6", () => ["menu", "home", "vehicle", "start", "eject"].flatMap(way => ["tip", "turn", "slow", "arms", ...DC_ROWS.map(q => q.key).slice(11)].map(key => {
        const D = __DC, S = __lp.state; D.start(0); const n = DC_ROWS.findIndex(q => q.key === key); if (n > 11) { D.launch(); dc.m.sup = DC_SURPRISES[n % 2 ? 2 : 3]; mkStageTo(dc.m, dc.m.k, n); }   // (the ship's half, each step reached through the one before it, at night or in the fog)
        const got = D.to(key), no = []; if (key === "arms" || key === "arms2") D.step(200); if (key === "sats") { const t = D.ready()[0]; D.tap(t.x, t.y); D.step(20); }
        const press = (b) => { const r = b.getBoundingClientRect(); if (r.width < 2 || b.classList.contains("hidden")) no.push("no button"); D.tap(r.left + r.width / 2, r.top + r.height / 2); };
        if (way === "menu") { press(el.menuBtn); if (!menuOpen()) no.push("no cards"); } else if (way === "home") press(el.skipBtn); else if (way === "vehicle") __lp.api.setVehicle("prop"); else if (way === "start") __lp.api.placeOnRunway(); else if (!ejectStart()) no.push("no eject"); else if (eject.body) no.push("rescued on " + eject.body.name);
        D.step(2); const left = way === "start" && dc.m ? ["called"] : D.leaves(); if (S.sky || dcSky(new THREE.Color(), new THREE.Color())) left.push("the sky"); D.step(30); const r = { way, key, got, no, left, bangs: D.bangs, bird: key !== "tip" }; if (menuOpen()) __lp.api.skipScreens(); for (let i = 0; i < 60 * 120 && eject.active; i++) D.step(1); if (S.sky) r.left.push("the sky, after it"); return r;
      })));
      const ok = q => q.got && !q.no.length && !q.left.length && !q.bangs;
      check("DC6 the cards, the go-home button, another vehicle, a fresh start and the ejector seat, at four steps and at every one from the crew's on: over at once, no booster in the air, no arms left down, nothing on the glass, no bang", x.every(ok), x.filter(q => !ok(q)));
    }
    if (land && want(8)) {
      const x = await ev("DC8", () => {
        const D = __DC, S = __lp.state;
        const pad = () => { __lp.api.placeOnRunway(); D.press(false, el.throttleBtn.getBoundingClientRect()); S.throttleHeld = false; };
        return ["done", "half", "go", "house", "eject", "bang"].map(way => {
          const r = { way }; D.start(0); D.to(way === "done" ? "crew" : way === "half" ? "off" : "slow"); const m = dc.m; ev.armed = false;
          if (way === "done") D.play({ react: 0.1 }); else if (way === "go" || way === "half") { const b = el.skipBtn.getBoundingClientRect(); D.tap(b.left + b.width / 2, b.top + b.height / 2); }
          else if (way === "house") { __lp.api.spawnAt(0, 0); } else if (way === "eject") ejectStart(); else { S.exploding = true; S.explodeTimer = 1; }
          D.step(1); r.over = !dc.m; r.armed = ev.armed; if (way === "half") { r.ship = { phase: S.phase, stage: rk.stage, vis: vehicleModel.visible }; }
          if (way === "bang") { for (let i = 0; i < 180 && S.exploding; i++) D.step(1); D.step(2); r.y = Math.round(S.y - m.tw.gy); r.v = Math.round(rk.vy); D.step(120); r.y2 = Math.round(S.y - m.tw.gy); }
          for (let i = 0; i < 60 * 120 && eject.active; i++) D.step(1);
          pad(); const j = flags.dcJoins || 0, up = flags.liftoff; D.step(1); D.launch(); r.up = flags.liftoff === up + 1; D.step(5); r.joined = (flags.dcJoins || 0) - j; r.on = dcHolds();   // his next launch, at once
          if (dc.m) dcReset("start"); return r;
        });
      });
      const ok = q => q.over && q.up && q.joined === 1 && q.on && (!["half", "go", "eject", "bang"].includes(q.way) || q.armed) && (q.way !== "bang" || (q.y > 1000 && q.v > 100 && q.y2 > q.y));
      check("DC8 every launch from the pad is the mission: caught to the end, or left after the first half, by the go button, a fresh start, the ejector seat or a bang (each over at once), the next launch is the mission again", x.every(ok), x);
    }
    if (want(9)) {
      const x = await ev("DC9", () => {
        const D = __DC, out = {}, v = new THREE.Vector3(); D.start(0); D.launch(); mkStageTo(dc.m, dc.m.k, 16);
        for (const [key, u] of [["earth", "round"], ["belly", "belly"], ["glow", "calm"], ["point", "point"]]) {
          const o = out[key] = { got: D.to(key), jump: 0 }, m = dc.m, row = m.k.rows[m.k.i], c = () => row.cue(m), t = c(), T = t.track, L = Math.hypot(T.x1 - T.x0, T.y1 - T.y0), wx = (T.x1 - T.x0) / L, wy = (T.y1 - T.y0) / L; o.track = Math.round(L);
          let q = m.v.q.clone(), p = v.set(m.v.c.x, m.v.c.y, m.v.c.z).clone(), was = 0; o.back = 0;
          D.onFrame = () => { if (dc.m !== m || D.row() !== key) return; if (key === "earth") { const g = dc.kit.two.globe.position, C = camera.position, s = new THREE.Vector3(m.v.c.x, m.v.c.y, m.v.c.z).sub(C), k = Math.max(0, Math.min(1, g.clone().sub(C).dot(s) / s.lengthSq())); if (C.clone().addScaledVector(s, k).distanceTo(g) < dc.kit.two.globe.scale.x + 1) o.behind = (o.behind || 0) + 1; }   // (his ship never goes behind the Earth)
            o.jump = Math.max(o.jump, m.v.q.angleTo(q)); o.move = Math.max(o.move || 0, Math.hypot(m.v.c.x - p.x, m.v.c.y - p.y, m.v.c.z - p.z)); q.copy(m.v.q); p.set(m.v.c.x, m.v.c.y, m.v.c.z); if (m.v.e < was - 1e-6) o.back++; was = m.v.e; o.most = Math.max(o.most || 0, m.v.e); };
          let hx = t.handle.x, hy = t.handle.y; D.down(hx, hy); D.step(2); for (let i = 1; i <= 8; i++) { D.move(hx + wx * i * 10, hy + wy * i * 10); D.step(1); } o.half = +m.s[u].toFixed(2); const h = c().handle; o.handle = Math.round(Math.hypot(h.x - hx, h.y - hy));
          for (let i = 8; i >= -8; i--) { D.move(Math.max(4, hx + wx * i * 10), hy + wy * i * 10); D.step(1); } o.wrong = +m.s[u].toFixed(2); D.up(); D.step(90); o.gone = +m.s[u].toFixed(2); o.follow = +m.v.e.toFixed(2);
          D.act({ react: 0.1 }); o.done = m.s[u]; D.step(60); D.onFrame = null; o.jump = +(o.jump / DEG).toFixed(1); o.move = +(o.move || 0).toFixed(1);
        }
        out.tap = { got: D.to("flip") }; { const m = dc.m, q = m.v.q.clone(), t = D.ready()[0]; D.down(t.x > 300 ? 200 : 500, 300); D.step(2); for (let i = 0; i < 20; i++) { D.move(260 + i * 10, 300 + i * 5); D.step(1); } out.tap.turned = +(m.v.q.angleTo(q) / DEG).toFixed(1); out.tap.still = D.row() === "flip" && m.k.phase === "do"; D.up(); }
        dcReset("start"); return out;
      });
      const ok = q => q.got && q.track > 100 && q.half > 0.2 && q.half < 0.8 && q.wrong >= q.half && q.gone >= q.half && q.handle > 40 && q.follow > 0.1 && q.done >= 1 && q.jump < 6 && !q.back && q.most <= 1;
      check(`DC9 (${at}) the ship's drags: the handle goes with his finger, the ship eases after it; the wrong way or let go undoes nothing; no jump; it never goes behind the Earth; a drag at a tap's step turns nothing`, ["earth", "belly", "glow", "point"].every(q => ok(x[q])) && !x.earth.behind && x.tap.got && x.tap.still && x.tap.turned < 8, x);
    }
    if (want(10)) {
      const x = await ev("DC10", () => {
        const D = __DC, S = __lp.state, o = { dealt: [], play: {} }; delete deckS.d["catch.surprise"]; delete deckS.n["catch.surprise"]; delete deckS.next["catch.surprise"]; for (let i = 0; i < 12; i++) o.dealt.push(dcSurprise().key);
        for (const key of ["night", "fog", "wind"]) {
          D.start(0); D.launch(); dc.m.sup = DC_SURPRISES.find(q => q.key === key); mkStageTo(dc.m, dc.m.k, 19); const r = o.play[key] = { bad: [] }, d0 = flags.dcDone || 0; let said = false; D.hold = 0;
          D.onFrame = () => { const m = dc.m; if (!m) return; if (D.row() === "arms2") { r.night = +S.nightF.toFixed(2); r.fog = Math.round(scene.fog.far); r.lit = m.lamps; } }; D.play({ react: 0.8 }); D.onFrame = null; r.done = (flags.dcDone || 0) - d0; r.hold = +D.hold.toFixed(1); r.sky = S.sky | 0; D.step(5); r.after = [+S.nightF.toFixed(2), Math.round(scene.fog.far)]; r.bangs = D.bangs; r.left = D.leaves();
        }
        return o;
      });
      const P = x.play, all = q => q.done === 1 && !q.bangs && !q.left.length && !q.sky && q.after[0] < 0.05 && q.after[1] > 1000 && q.hold <= 5;
      check(`DC10 (${at}) the surprises: the engine first, all four before any comes back, never the same twice running; night, fog and wind each played to the end, the tower lit, the sky given back`, x.dealt[0] === "engine" && new Set(x.dealt.slice(0, 4)).size === 4 && x.dealt.every((q, i) => q !== x.dealt[i - 1]) && all(P.night) && all(P.fog) && all(P.wind) && P.night.night > 0.8 && P.night.lit && P.fog.fog < 600 && P.fog.lit, x);
    }
    if (land && want(7)) {
      const f = await ev("DC7", () => { const D = __DC, S = __lp.state; D.start(0); D.launch(); let s = 77; const r = () => (s = (s * 1103515245 + 12345) >>> 0) / 4294967296, far0 = 0; let far = 0; for (let i = 0; i < 190 && dc.m; i++) { const R = Object.assign({}, rsqRect()); let x = R.x0 + 60 + r() * (R.x1 - R.x0 - 120), y = R.y0 + 60 + r() * (R.y1 - R.y0 - 120); D.down(x, y); for (let j = 0; j < 40; j++) { x = Math.max(R.x0, Math.min(R.x1, x + (r() - 0.45) * 30)); y = Math.max(R.y0 + 30, Math.min(R.y1, y + (r() - 0.5) * 30)); D.move(x, y); D.step(1); } D.up(); D.step(40); if (dc.m) far = dc.m.k.i; } const o = { far, on: !!dc.m, bangs: D.bangs }; if (dc.m) { D.play({ react: 0.1, max: 300 }); } o.end = dc.log.slice(-1)[0].what; return o; });
      check("DC7 a wild finger for four minutes: no bang, and it still goes to its end", !f.bangs && f.end === "end:done", f);
    }
    check(`(${at}) the double catch: no page errors`, errors.length === 0, errors.slice(0, 5)); await ctx.close();
  }
};
