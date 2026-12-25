"use strict";
// CAPTAIN KITE'S CAT ON THE ROOF AND HIS RUNAWAY BALLOON (v293, kitemission.js + kitecat.js + kiteballoon.js), played by a real finger on the iPad both ways.
//   KM2  each mission whole with the finger just held on the ring, in sets that use every part once: its steps in order, brisk, no bang, nothing solid,
//        the ring never over Kite; the cat's face on its card at the ring all through her call;
//        nothing left; the ring always on the glass and clear of the buttons, the yellow arrow while he looks for something, and on the spot the thing
//        he must tap in the picture with no wall before it; Kite in it; no way to a place through a wall; zero text
//   KM3  no skill: a finger held to one side, or a scribble: the balloon tires and is caught; the cat is reached by the help between touches
//   KM4  hands off after joining: the help plays each to its end, and until it does no step is over by itself (the balloon is found by being seen: the one that is)
//   KM5  every way out at every step and in every payoff (the cards, another vehicle, himself again, dad mode, another mission): nothing left of it, and he is not left hanging
//   KM6  the parts: all come, never the same twice running, each with its spoken lines; all three missions come from his deck, each before any comes again;
//        so too from the deck v292 saved, when there were only the robbers
//   KM7  every roof and every home: clear of the roofs' own things and of every wall, both pictures clear, a way on to it; nothing in the solids registry
//   KM8  with no mission on nothing here touches his swinging
//   KM9  a finger all through the last scene: Kite stays in the picture; after that it is his again, and he is never left standing on air
//   KM10 the radio button in all three of his endings: not there before Kite is his again, there the next moment, on the glass; tapped at once, while the voice is still
//        telling the last one: that is said to its end, then the next one's opening, neither cut; nothing left of the last one; and so again; the police station's
//        light is lit in every robbers' mission, after a cat or a balloon too
const { fakeTouchInstall } = require("./noisy_drive.js"), { heliRescueInstall } = require("./heli_rescue_play.js"), { kiteRobbersInstall } = require("./kite_robbers_play.js"), { kiteMissionsInstall } = require("./kite_missions_play.js");
const { fastSkip } = require("./harness_tiers.js");
const SUR = { cat: { sleep: ["wake"], birds: ["birds"], hop: ["hello", "after"] }, balloon: { zoom: ["again"], duck: ["duck"], lift: ["lift"] } };
const STEPS = { cat: (s) => ["find", ...SUR.cat[s], "climb", "carry", "give", "party"], balloon: (s) => ["find", "catch", ...SUR.balloon[s], "tow", "tie", "pump", "party"] };
module.exports = async function kiteMissionsChecks({ newPage, check, beat }) {
  for (const [W, HH] of [[1024, 768], [820, 1180]]) {
    const at = `${W}x${HH}`, land = W > HH, { page, ctx, errors } = await newPage(W, HH);
    for (const f of [fakeTouchInstall, heliRescueInstall, kiteRobbersInstall, kiteMissionsInstall]) await page.evaluate(f); await page.evaluate(() => { __lp.noRender = true; });
    const lean = !land && fastSkip("kite_missions_checks", "KM3 to KM9 in portrait, and one set of parts for the balloon's KM2 there", "nothing in them depends on the screen's shape, and landscape asks them all");
    const want = (n) => !(lean && n >= 3) && (!process.env.KM_ONLY || process.env.KM_ONLY.split(",").includes(String(n)));
    const ev = async (tag, f, a) => { const r = await page.evaluate(f, a); if (beat) beat(); console.log(`${tag} ${at} ` + JSON.stringify(r)); return r; };
    if (want(2)) for (const key of ["cat", "balloon"]) {
      const sets = await page.evaluate((key) => __HR.sets(key), key);
      for (const parts of lean && key === "balloon" ? [sets[0]] : sets) {
        const p = await ev("KM2 " + key, ([key, parts]) => {
          const H = __HR, S = __lp.state; H.start(); const ok = H.mission(key, parts), m0 = rsq.m, o = { ok, parts, steps: [], at: {}, bad: [], text: [], arrow: 0, off: 0, cut: 0, hid: {}, solid: 0, rings: 0, onKite: 0, calls: 0, card: 0, tow: 0, towOff: 0 }, forced0 = kr.forced || 0, t0 = S.gameT; let n = 0, call = true, last = "", since = 0;
          const inB = (p) => { const v = new THREE.Vector3(p.x, p.y, p.z).project(camera); return v.z < 1 && Math.abs(v.x) < 0.98 && Math.abs(v.y) < 0.98; };
          H.onFrame = () => {
            const m = rsq.m; if (!m) return; n++; const k = m.k, key = H.row(), r = k.rows[k.i], c = camera.position; if (o.at[key] === undefined) { o.at[key] = +(S.gameT - t0).toFixed(1); o.steps.push(key); }
            if (call && !m.call) { call = false; o.joined = +(S.gameT - t0).toFixed(1); }
            camera.updateMatrixWorld(); const ph = key + k.phase; if (ph !== last) { last = ph; since = 0; } since++;
            if (r.go && k.phase === "do" && since > 2) { const A = kr.arrow, v = A.getWorldPosition(new THREE.Vector3()).project(camera); if (!(A.visible && Math.abs(v.x) < 0.97 && Math.abs(v.y) < 0.97)) o.arrow++; }
            if (r.go && k.phase === "do" && !m.gl && since > 2) { const t = krRing(m), B = t.body; o.rings++; if (!B || kmOffBar(B, t.x, t.y) < B.r + KR.touch - 3) o.onKite++; }
            if (m.key === "cat" && m.call && since > 2) { const g = kc.signs[parts.who], v = g.position.clone().project(camera), x = (v.x + 1) / 2 * innerWidth, y = (1 - v.y) / 2 * innerHeight, q = KC.sign.px * 0.9; o.calls++; if (!(g.visible && x > q && y > q && x < innerWidth - q && y < innerHeight - q && !H.boxes().some(b => Math.hypot(Math.max(b.x0 - x, 0, x - b.x1), Math.max(b.y0 - y, 0, y - b.y1)) < q))) o.card++; }
            if (key === "tow" && k.phase === "do" && kb.b.st0 > KB.tow.t) { const b = kb.b, v = new THREE.Vector3(b.x, b.y + KB_TOP[parts.which][1] * b.k, b.z).project(camera); o.tow++; if (!((1 - v.y) / 2 * innerHeight > rsqRect().y0 - RSQ.lead.pad)) o.towOff++; }
            if (k.phase === "do" && !m.kitWait && !m.gl && n % 5 === 0) {
              const R = r.targets(m)[0]; if (R) { const q = R.r * 0.9; if (R.x - q < 0 || R.y - q < 0 || R.x + q > innerWidth || R.y + q > innerHeight) o.bad.push([key, "off", R.x | 0, R.y | 0]); for (const b of H.boxes()) if (Math.hypot(Math.max(b.x0 - R.x, 0, R.x - b.x1), Math.max(b.y0 - R.y, 0, R.y - b.y1)) < q) o.bad.push([key, b.id, R.x | 0, R.y | 0]); }
              if (R && m.on && rsq.camU >= 1 && r.at) { const q = r.at(m); if (!inB(q) || heClearTo(c.x, c.y, c.z, q.x, q.y, q.z, 0.1) < 0.97 || !inB(he) || heClearTo(c.x, c.y, c.z, he.x, he.y + 0.5, he.z, 0.1) < 0.97) o.hid[key] = (o.hid[key] || 0) + 1; }
            }
            if (m.key === "cat" && !r.home && !r.go && k.phase === "do" && m.on && rsq.camU >= 1 && n % 5 === 0) { const c = kc.c, e = camera.matrixWorld.elements; for (const s of [-1, 1]) if (!inB({ x: c.x + e[0] * s * c.k, y: c.y + 1.5 * c.k, z: c.z + e[2] * s * c.k })) o.cut++; }
            if (n % 6 === 0 && !m.on && !m.payShot && rsq.camU <= 0 && !inB(he)) o.off++;
            if (n % 30 === 0) { const s = [...document.querySelectorAll("#mkStrip, #mkLayer, #mkGhost")].map(e => e.textContent.trim()).join(""); if (s) o.text.push(s.slice(0, 30)); }
          };
          o.T = H.run(240); H.onFrame = null; o.forced = (kr.forced || 0) - forced0; o.end = rsq.log.slice(-1)[0].what; o.bangs = H.bangs; o.bad = o.bad.slice(0, 8); o.y = +(he.y - heGround(he.x, he.z)).toFixed(1); o.home = m0 && m0.st.home.name; o.spot = m0 && m0.st.i;
          for (const g of km.all) g.traverse(q => { if (q.isMesh && !(q.userData.noSolid && q.userData.noShatter)) o.solid++; });
          let q = 0; H.down(innerWidth * 0.5, innerHeight * 0.3); while (rsq.after && q < 60) { H.step(1); q += 1 / 60; } H.up(); if (rsq.after) rsqAfterEnd(); H.step(2); o.left = H.leaves(); return o;
        }, [key, parts]);
        const tag = `(${at}, ${Object.values(parts).join("/")})`;
        check(`KM2 ${key} ${tag} the finger held on the ring: its steps in order, to the end, no bang, nothing solid, nothing left, no way through a wall (${p.T} s)`, p.ok && JSON.stringify(p.steps) === JSON.stringify(STEPS[key](parts.sur)) && p.end === "end:done" && !p.bangs && !p.solid && !p.left.length && !p.forced && p.T > 35 && p.T < 150, p);
        check(`KM2 ${key} ${tag} what he must point at always on the glass and clear of the buttons; the yellow arrow while he looks; what he must tap in the picture with nothing before it, all of the cat, and Kite too; the ring not over Kite; her face at the call; zero text`, !p.bad.length && !p.text.length && !p.arrow && !p.off && !p.cut && !Object.keys(p.hid).length && p.rings > 60 && p.onKite <= p.rings * 0.02 && (key !== "cat" || (p.calls > 10 && !p.card)), { rings: p.rings, onKite: p.onKite, calls: p.calls, card: p.card, tow: [p.towOff, p.tow], bad: p.bad, text: p.text, arrow: p.arrow, off: p.off, cut: p.cut, hid: p.hid });
      }
    }
    if (want(3)) {
      const r = await ev("KM3", () => ["side", "scribble"].flatMap((way, i) => ["zigzag", "bob", "round"].map(where => {
        const H = __HR; H.start(); H.mission("balloon", { where, sur: i ? "duck" : "zoom" }); H.toRow("catch"); H.lift(); let t = 0; H.down(innerWidth * (i ? 0.9 : 0.1), innerHeight * 0.4); while (rsq.m && H.row() === "catch" && rsq.m.k.phase === "do" && t < 150) { if (way === "scribble" && Math.round(t * 60) % 20 === 0) H.move(innerWidth * (0.15 + 0.7 * H.rnd()), innerHeight * (0.15 + 0.6 * H.rnd())); H.step(1); t += 1 / 60; } H.up();
        const o = { way, where, t: +t.toFixed(0), ok: !!rsq.m && (rsq.m.k.phase === "pay" || H.row() !== "catch"), end: rsq.m ? "" : rsq.log.slice(-1)[0].what }; rsqReset(); return o; })));
      check("KM3 no skill at all: a finger held to one side, or scribbling, and the balloon tires, comes low and is caught", r.every(q => q.ok && q.t < 110), r);
    }
    if (want(4)) for (const key of ["cat", "balloon"]) {
      const r = await ev("KM4 " + key, (key) => { const H = __HR, S = __lp.state; H.start(); H.mission(key, H.sets(key)[0]); rsqJoin(rsq.m); const M = rsq.m, t0 = S.gameT; let last = "", since = t0, worst = 0, where = ""; while (rsq.m && S.gameT - t0 < 900) { H.step(1); const k = rsq.m && H.row() + rsq.m.k.phase; if (k !== last) { last = k; since = S.gameT; } if (S.gameT - since > worst) { worst = S.gameT - since; where = k; } } return { T: +(S.gameT - t0).toFixed(0), worst: +worst.toFixed(0), where, end: rsq.log.slice(-1)[0].what, bangs: H.bangs, sur: M.parts.sur, self: M.k.rows.map((q, i) => [q.key, +(M.k.stepT[i] || 0).toFixed(1)]).filter(q => q[1] < MK.ladder.t4 * 0.9 && !(key === "balloon" && q[0] === "find")) }; }, key);
      check(`KM4 ${key}: joined and then left alone, no step is over by itself, and the help plays every one with him to its end`, r.end === "end:done" && !r.bangs && r.worst < 100 && !r.self.length, r);
    }
    if (want(5)) for (const key of ["cat", "balloon"]) for (const sur of Object.keys(SUR[key])) {
      const r = await ev(`KM5 ${key} ${sur}`, ([key, sur, STEPS]) => STEPS.flatMap((row, i) => ["cards", "vehicle", "pay", ["other", "dad", "again"][i % 3]].map(way => {
        const H = __HR; H.start(); H.mission(key, { sur }); const got = H.toRow(row); if (way === "pay") H.run(60, m => m.k.phase === "pay" && m.k.i >= i); H.step(way === "pay" ? 20 : 5); H.lift(); let open = true, inside = null;
        if (way === "vehicle") { __lp.api.setVehicle("prop"); __lp.api.spawnAt(0, 0); __lp.api.skipScreens(); } else if (way === "other") { rsqForce(key === "cat" ? "balloon" : "robbers"); rsqEnd("left"); H.step(60); } else if (way === "dad") { dadEnter(); H.step(3); inside = H.leaves(); dadExit(); H.step(1); } else if (way === "again") { __lp.api.setVehicle("hero"); __lp.api.spawnAt(0, 0); __lp.api.skipScreens(); } else { const b = !el.menuBtn.classList.contains("hidden") ? el.menuBtn : el.vehBtn, q = b.getBoundingClientRect(); H.tap(q.left + q.width / 2, q.top + q.height / 2); open = menuOpen(); }
        H.step(3); const left = H.leaves(); if (way === "other" && he.mode === "leg" && he.leg && he.leg.T > 1e6) left.push("hanging in the air"); __lp.api.skipScreens(); return { row, way, got, open, left, inside };
      })), [key, sur, STEPS[key](sur)]);
      if (sur === "sleep") { const n = await page.evaluate(() => { const H = __HR; H.start(); return H.leaves(); }); if (n.length) r.push({ row: "start", left: n }); } const bad = r.filter(q => !(q.got && q.open && !q.left.length)); check(`KM5 ${key} (${sur}) the cards, another vehicle, himself again, dad mode (once it is left) and another mission, at every step and in every payoff: over that frame, nothing of it left`, !bad.length, bad);
      check(`(hidden switch) KM5 ${key} (${sur}) inside dad mode, nothing of it drawn`, r.filter(q => q.inside).length > 0 && r.every(q => !q.inside || !q.inside.length), r.filter(q => q.inside && q.inside.length));
    }
    if (want(6)) {
      const r = await ev("KM6", () => { const o = { twice: 0, n: {}, lines: [], deck: [] }; for (const key of ["cat", "balloon"]) { const d = __HR.def(key), seen = {}; let was = {}; for (let i = 0; i < 40; i++) { const p = rsqHand(d, true); for (const k in p) { if (p[k] === was[k]) o.twice++; (seen[k] = seen[k] || {})[p[k]] = 1; } was = p; } for (const k in d.parts) o.n[key + "." + k] = [Object.keys(seen[k]).length, d.parts[k].length];
          const A = VO_ACTS[key], rows = d.rows.map(q => q.key); for (const k in d.parts) for (const q of d.parts[k]) { const T = [A.open, A.celebrate, ...Object.values(A.rows)].filter(v => v.by === k), own = d.rows.filter(w => w.only && w.only[0] === k && w.only[1] === q); if (!(T.length && T.every(v => v[q])) && !(own.length && own.every(w => A.rows[w.key]))) o.lines.push([key, k, q]); } o.rows = (o.rows || []).concat(rows.filter(q => !A.rows[q])); }
        // (a fresh deck, as on his first day: the checks before this one have dealt from it, and nine from the middle of a round are not three whole ones)
        const come = (n, L) => { for (let i = 0; i < n; i++) { rsq.wait = 0; let t = 0; while (!rsq.m && t < 1200) { __HR.step(1); t++; } L.push(rsq.m ? rsq.m.key : "none"); if (rsq.m) rsqEnd("left"); } };
        __HR.start(); localStorage.removeItem("lp.decks"); deckS.d = null; come(9, o.deck);
        // (his own iPad's: v292 knew one mission of Kite's, and saved it as dealt)
        o.old = []; localStorage.setItem("lp.decks", JSON.stringify({ seed: 292, d: { "kind.hero": ["robbers"] }, n: { "kind.hero": 0 } })); deckS.d = null; come(3, o.old); return o; });
      check("KM6 the parts: at least three of each, all come, never the same twice running, each with its spoken lines; the three missions come by themselves, each once before any comes again", !r.twice && Object.values(r.n).every(q => q[0] >= 3 && q[0] === q[1]) && !r.lines.length && !r.rows.length && [0, 3, 6].every(i => new Set(r.deck.slice(i, i + 3)).size === 3) && r.deck.every((q, i) => !i || q !== r.deck[i - 1]), r);
      check("KM6 with the deck v292 saved, which knew only the robbers: the cat and the balloon are both among the next three, and the robbers not first", r.old.length === 3 && r.old.includes("cat") && r.old.includes("balloon") && r.old[0] !== "robbers", r.old);
    }
    if (want(7)) {
      const r = await ev("KM7", () => {
        const H = __HR, o = { roof: [], home: [], reg: 0, n: 0 }; H.start(); H.step(120); const legs = (pp, rr, ups) => { let n = 0; const s = { x: he.x, y: he.y, z: he.z, vx: he.vx, vy: he.vy, vz: he.vz }; for (let i = 0; i < 12; i++) for (const up of ups) { const a = i / 12 * 6.283; he.x = pp.x + Math.cos(a) * rr; he.z = pp.z + Math.sin(a) * rr; he.y = pp.y + up; he.vx = -Math.cos(a) * 18; he.vz = -Math.sin(a) * 18; he.vy = 0; if (!heBlocked(he.x, he.y, he.z, 2) && krLeg(false, pp)) { n++; break; } } Object.assign(he, s); return n; };
        for (const w in KC.spots) KC.spots[w].forEach((q, i) => { o.n++; for (const [x, y, z, kx, kz, r] of [[q[0], q[1], q[2], q[3], q[4], KC.room[w]], [q[5], q[6], q[7], q[8], q[9], KC.room.box]]) { const pp = kmPerch(kx, y, kz, x, z), bad = []; if (heBlocked(x, y + r + 0.4, z, r * 0.8)) bad.push("wall"); if (heRoofClear({ x, y: y + HE.height / 2, z }, kx, y + 1, kz) !== true) bad.push("roof things"); if (!heGround(x, z) || Math.abs(heTop(x, z) - HE.grid.over - y) > 0.6) bad.push(["not the roof", +(heTop(x, z) - HE.grid.over - y).toFixed(1)]); const n = legs(pp, 55, [12, 2, 25]); if (n < 3) bad.push("ways " + n); if (bad.length) o.roof.push([w, i, x, ...bad]); } });
        for (const n in KM.homes) { o.n++; const h = kmHomeOf(n), bad = [], a = kmHomeShot(h, KM.near[0], KM.near[1], 5.6, KM.look.near), e = kmHomeShot(h, KM.wide[0], KM.wide[1], KB.top, KM.look.end); if (a.shut || e.shut) bad.push(["picture", a.shut, e.shut]); for (let s = -10; s <= 8; s += 2) for (let u = -7; u <= 3; u += 2) { const q = kmAt(h, s, u); if (heBlocked(q.x, q.y + 3, q.z, 1.4)) bad.push(["wall", s, u]); } const w = legs(kmHomePerch(h), 58, [30, 18, 45]); if (w < 2) bad.push("ways " + w); if (bad.length) o.home.push([n, ...bad.slice(0, 5)]); }
        H.mission("cat"); H.step(5); const s = kc.props[rsq.m.st.where].position; forEachSolid(b => { if (Math.abs(b.x - s.x) < 1 && Math.abs(b.z - s.z) < 1 && b.y0 > s.y - 1) o.reg++; }, s.x, s.z, 40); rsqReset(); return o; });
      check("KM7 every roof for her and every home: nothing of the roof's own there, no wall, both pictures clear, ways on to it; what stands there is a wall to nobody", !r.roof.length && !r.home.length && !r.reg, r);
    }
    if (want(8)) {
      const r = await ev("KM8", () => { const H = __HR; H.start(); rsq.off = true; const o = { n: 0, bad: 0 }; H.down(innerWidth * 0.7, innerHeight * 0.4); H.onFrame = () => { o.n++; if (krAim() || krAuto() || krHold() || krDt(0.5) !== 0.5 || krBack() || krChase() || krLook() !== null || km.hang || km.all.some(q => q.visible)) o.bad++; }; H.step(600); H.onFrame = null; H.up(); rsq.off = false; return o; });
      check("KM8 with no mission on, nothing here steers him, holds him, turns the camera or is drawn", r.n === 600 && !r.bad, r);
    }
    if (want(9)) for (const [key, end] of [["cat", "wool"], ["balloon", "bounce"], ["balloon", "hundred"]]) {
      const r = await ev(`KM9 ${key} ${end}`, ([key, end]) => ["taps", "held", "late", "none"].map(way => {
        const H = __HR, S = __lp.state; H.start(); H.mission(key, { end }); const got = H.toRow("party", 300); H.run(60, m => m.k.phase === "pay" && H.row() === "party"); H.lift(); const o = { way, got, n: 0, early: 0, worst: 0, lost: 0 }, m = rsq.m; let run = 0, down = false;
        while (rsq.m === m && m && !m.k.fin && o.n < 900) {
          const t = m.k.payT, on = way === "held" ? true : way === "taps" ? o.n % 18 < 6 : way === "late" ? t > 7 : false; if (on && !down) { H.down(innerWidth * (0.2 + 0.6 * H.rnd()), innerHeight * (0.25 + 0.4 * H.rnd())); down = true; } else if (!on && down) { H.up(); down = false; }
          H.step(1); o.n++; camera.updateMatrixWorld(); const v = new THREE.Vector3(he.x, he.y, he.z).project(camera), out = !(v.z < 1 && Math.abs(v.x) < 0.98 && Math.abs(v.y) < 0.98); if (out) { run++; if (t < RSQ.payHold) o.early++; if (he.mode !== "stand" && he.mode !== "leg") o.lost++; } else run = 0; o.worst = Math.max(o.worst, run); if (t > RSQ.payHold && he.mode !== "stand") o.free = true;
        }
        if (down) H.up(); const u0 = S.gameT; while (rsq.m && S.gameT - u0 < 20) H.step(1); H.step(240); o.end = rsq.log.slice(-1)[0].what; o.stands = he.mode === "stand"; o.air = he.mode === "stand" ? +Math.min(...he.grid.boxes.filter(b => Math.abs(b.x - he.x) < b.hw + 0.5 && Math.abs(b.z - he.z) < b.hd + 0.5).map(b => Math.abs(b.y1 + HE.height / 2 - he.y)).concat(Math.abs(krFeet(he.x, he.z) + HE.height / 2 - he.y))).toFixed(2) : 0; o.turn = Math.round(RSQ.cam.t * 60); rsqReset(); return o;
      }), [key, end]);
      check(`KM9 ${key} (${end}) a finger all through the last scene, tapping, held or none: Kite stays in the picture; after that it is his again; and he is never left standing on air`, r.every(q => q.got && q.n > 200 && q.end === "end:done" && !q.early && !q.lost && q.worst <= q.turn && q.air < 0.6) && r.filter(q => q.way !== "none").every(q => q.free), r);
    }
    if (want(10)) {
      const r = await ev("KM10", async () => {
        const H = __HR, S = __lp.state, out = [], last = (m) => m.k.i === m.k.rows.length - 1; try { await __lp.audio.unlock(); } catch (e) {}
        for (let i = 0; i < 60 && __lp.audio.ctxState() !== "running"; i++) await new Promise(r => setTimeout(r, 50));
        const load = async () => { voLoadFrame(); for (let i = 0; i < 300 && [...(vo.actWant || ["-"])].some(f => !vo.bufs[f]); i++) { voLoadFrame(); await new Promise(r => setTimeout(r, 50)); } };
        H.start();
        for (const [key, parts] of [["robbers", {}], ["cat", {}], ["balloon", { end: "bounce" }], ["balloon", { end: "hundred" }], ["robbers", {}]]) {
          rsqReset(); H.step(3); H.mission(key, parts); rsqJoin(rsq.m); H.step(2); const lit = () => !rsq.m || kr.st.beam.visible === (rsq.m.key === "robbers"); await load(); const m = rsq.m, o = { key, early: 0, lit: lit() }; H.run(300, last); await load(); const n0 = vo.seq; H.run(60, q => last(q) && q.k.phase === "pay"); H.lift();
          const b = el.radioBtn, there = () => !b.classList.contains("hidden") && rsqRadioShows(); H.down(innerWidth * 0.3, innerHeight * 0.55); for (let i = 0; i < 1200 && rsq.m === m && !rsqOver(m); i++) { if (there()) o.early++; H.step(1); } H.up(); o.free = +m.k.payT.toFixed(2);
          for (o.wait = 0; o.wait < 60 && !there(); o.wait++) H.step(1); const q = b.getBoundingClientRect(), x = q.left + q.width / 2, y = q.top + q.height / 2; o.top = q.width > 40 && b.contains(document.elementFromPoint(x, y)); o.live = rsq.m === m; o.says = vo.cur && vo.cur.kind; const d0 = flags.rsqDone || 0;
          H.tap(x, y); H.step(1); const n = rsq.m; o.next = !!n && n !== m && !n.call && n.key; H.step(1); o.lit = o.lit && lit(); o.done = (flags.rsqDone || 0) - d0; o.left = H.leaves().filter(l => ({ robbers: /^(nick|paul|loot|crowd|star)/, cat: /^cat/, balloon: /^balloon/ })[key].test(l));
          for (let i = 0; i < 60 * 24 && !(vo.log.some(e => e.n >= n0 && e.kind === "open" && e.t1 <= vo.t)); i++) H.step(1);
          const L = vo.log.filter(e => e.n >= n0 && /proud|celebrate|open/.test(e.kind)); o.said = L.map(e => [e.id, e.kind, +e.t0.toFixed(2), +e.t1.toFixed(2), e.why || ""]);
          o.order = L.map(e => e.kind).join(); o.cut = L.filter(e => e.cut !== null).length; o.gap = L.length === 3 ? +(L[2].t0 - L[1].t1).toFixed(2) : null; o.over = L.some((e, i) => i && (e.t0 < L[i - 1].t1 - 0.02 || e.at < L[i - 1].stop - 0.02)); o.whose = !!n && L.length === 3 && L[2].file.startsWith(VO_ACTS[n.key].dir + "/"); out.push(o);
        }
        rsqReset(); return out;
      });
      check("KM10 the radio button in his endings: there the moment Kite is his again, not before; tapped at once, what is being said of the last one is said to its end, then the next one's opening, neither cut; the last one put away; the police station's light lit with the robbers, and only then", r.every(o => o.lit && !o.early && o.live && o.wait <= 3 && o.top && o.next && o.done === 1 && !o.left.length && o.free < 8.5 && o.order === "proud,celebrate,open" && !o.cut && !o.over && o.gap >= 0 && o.gap < 2 && o.whose) && r.filter(o => o.says === "celebrate").length >= 3, r);
    }
    check(`KM0 (${at}) no error on the page`, !errors.length, errors.slice(0, 5));
    await ctx.close();
  }
};
