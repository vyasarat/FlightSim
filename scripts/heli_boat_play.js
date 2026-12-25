"use strict";
// The hand that plays the two missions of v294, in the page: heli_rescue_play.js's (window.__HR), with what they leave behind and one
// whole play watched frame by frame (`whole`). fakeTouchInstall, heliRescueInstall, (the truck: truckRescueInstall, truckTrainInstall,) then this.
function heliBoatInstall() {
  const lp = window.__lp, S = lp.state, H = window.__HR, left0 = H.leaves;
  H.leaves = () => {
    const out = left0(), vis = (n, o) => { if (o && o.visible) out.push(n); };
    if (hsr.built) { vis("boat", hsr.boat); vis("sandbank", hsr.sand); vis("basket", hsr.basket); vis("boat pad", hsr.pad); hsr.folk.forEach((g, i) => vis("granny" + i, g)); for (const n in hsr.crews) hsr.crews[n].forEach((g, i) => vis(n + i, g)); }
    if (ttr.built) { vis("train wheels", ttr.wheels); vis("red ring", ttr.eye); for (const s of ttr.sites) if (s.track) { vis("track " + s.where, s.track); vis("things " + s.where, s.things); } for (const w in ttr.looks) { const L = ttr.looks[w];[L.eng, ...L.cars, ...L.in].forEach((g, i) => vis(w + i, g)); } ttr.sol.forEach((b, i) => { if (b.o3.c[1] > -5e3) out.push("solid" + i); }); }
    return out;
  };
  // what the rescue is about, in the picture: the boat's two ends, or the train's
  const subj = (m) => m.key === "littleboat" ? [-8, 8].map(a => new THREE.Vector3(m.site.x + m.site.sf.x * a, m.site.water + 1, m.site.z + m.site.sf.z * a)) : m.key === "train" ? [0, -28].map(a => { const q = bzAt(m.site, m.s.a + a, 0); return new THREE.Vector3(q.x, terrainEff(q.x, q.z) + 3, q.z); }) : [];
  // a whole play of rescue `key`, watched: the steps and their seconds, the longest wait and hold, what is off the screen or under a button, any text
  H.whole = (key, parts, o0) => {
    H.hold = 0; const o = { steps: [], secs: {}, wait: 0, waitAt: "", bad: [], text: [], hid: [], cut: [], t0: S.gameT }; if (!rsqForce(key, parts)) return Object.assign(o, { none: true });
    let idle = 0, n = 0, cur = null, t1 = S.gameT; const done0 = flags.rsqDone || 0, was = H.onFrame, end = rsq.m.k.rows[rsq.m.k.rows.length - 1].key, v = new THREE.Vector3(); o.parts = Object.values(rsq.m.parts).concat(rsq.m.site.where).join(" ");
    const on = (p, e) => { v.copy(p).project(camera); return v.z < 1 && Math.abs(v.x) < 1 + (e || 0) && Math.abs(v.y) < 1 + (e || 0); };
    H.onFrame = () => {
      if (was) was(); const m = rsq.m; if (!m) return; const k = m.k, row = k.rows[k.i].key, last = row === end && k.phase === "pay"; n++;
      if (row !== cur) { if (cur) o.secs[cur] = +(S.gameT - t1).toFixed(1); cur = row; t1 = S.gameT; o.steps.push(row); }
      const rd = H.ready(); idle = rd || S.touching || last || m.call ? 0 : idle + 1 / 60; if (idle > o.wait) { o.wait = idle; o.waitAt = row; }
      if (n % 6 === 0 && m.on && rsq.camU >= 1 && k.phase === "do") { camera.updateMatrixWorld(); if (!vehicleModel.visible || !on(v.set(S.x, S.y + (key === "train" ? 5 : 0), S.z).clone())) o.hid.push(row); if (subj(m).some(p => !on(p.clone()))) o.cut.push(row); }
      if (rd && n % 6 === 0) { const B = H.boxes().filter(b => BUTTONS[b.id] || b.id === "strip"); for (const t of rd) { const r = Math.min(48, mkTR(t)); if (t.x - r < 0 || t.y - r < 0 || t.x + r > innerWidth || t.y + r > innerHeight) o.bad.push([row, "off", Math.round(t.x), Math.round(t.y)]); for (const b of B) { const d = Math.hypot(Math.max(b.x0 - t.x, 0, t.x - b.x1), Math.max(b.y0 - t.y, 0, t.y - b.y1)); if (d < r) o.bad.push([row, b.id, Math.round(d)]); } } }
      if (rd && !S.touching && n % 3 === 0) o.bad.push(...H.clear());
      if (n % 30 === 0) { const s = [...document.querySelectorAll("#mkStrip, #mkLayer, #mkGhost")].map(e => e.textContent.trim()).join(""); if (s) o.text.push(s.slice(0, 40)); }
    };
    H.play(Object.assign({ react: 1.3 }, o0)); H.onFrame = was; o.secs[cur] = +(S.gameT - t1).toFixed(1);
    o.total = +(S.gameT - o.t0).toFixed(1); o.hold = +H.hold.toFixed(2); o.wait = +o.wait.toFixed(2); o.bangs = H.bangs; o.done = (flags.rsqDone || 0) - done0; o.end = rsq.log.slice(-1)[0].what; o.bad = [...new Set(o.bad.map(q => q.join(" ")))].slice(0, 12); o.hid = [...new Set(o.hid)]; o.cut = [...new Set(o.cut)]; return o;
  };
  // joined and left alone: the help alone; the longest it stays at one place of one step
  // hands off to the end. The kit lets him try for a minute at each step before it does it with him (MK.ladder; heli_ and truck_rescue_checks play
  // that minute out): here the clock is put a second short of it, once a step has been waiting two
  H.alone = (max) => { H.act({ react: 0.5 }); const t0 = S.gameT; let worst = 0, last = "", since = S.gameT; while (rsq.m && S.gameT - t0 < (max || 600)) { H.step(1); const m = rsq.m; if (m && m.k.phase === "do" && m.k.idle > 2 && m.k.idle < MK.ladder.t4 - 1) m.k.idle = MK.ladder.t4 - 1; const k = H.row() + (m ? m.k.phase + (m.way ? m.way.i : "") : ""); if (k !== last) { last = k; since = S.gameT; } worst = Math.max(worst, S.gameT - since); } return { t: Math.round(S.gameT - t0), worst: Math.round(worst), end: rsq.log.slice(-1)[0].what, bangs: H.bangs }; };
  // a bang forced, as the game makes it, put back `up` m over the place; `each(m)`: is everybody well in that frame?
  H.bang = (up, each) => { shatterAround(S.x, S.y, S.z); triggerExplosion(S.x, S.y, S.z, 0.5); S.exploding = true; S.explodeTimer = TUNE.reassembleDelay; safePos.x = S.x; safePos.z = S.z; safePos.y = S.y + up; let ok = true, n = 0, seen = false; while (S.exploding && n < 900) { H.step(1); n++; if (!rsq.m) { ok = false; break; } seen = seen || rsq.m.bang; if (each && !each(rsq.m)) ok = false; } return ok && seen && !S.exploding; };
  // a wild finger for `n` jabs, between the buttons (a button is another way out: the race's took him to its track)
  H.wild = (key, n) => { const steps = {}, W = H.whose(), R = rsqRect(), any = () => [R.x0 + H.rnd() * (R.x1 - R.x0), R.y0 + H.rnd() * (R.y1 - R.y0)]; let nan = 0; const b0 = H.bangs; for (let i = 0; i < n; i++) { if (!rsq.m) rsqForce(key); H.down(...any()); for (let k = 0; k < 14; k++) { if (k % 4 === 0) H.move(...any()); H.step(1); } H.up(); H.step(12); if (rsq.m) steps[H.row()] = 1; if (!isFinite(S.x + S.y + S.z + camera.position.x)) nan++; } const w = W.stop(); return { steps: Object.keys(steps), nan, bangs: H.bangs - b0, hits: w.hits, mute: w.mute }; };
  // the parts of mission `act`: every value has its spoken line (recorded or not yet), none is dealt twice running, all are dealt before one comes back
  H.parts = (act) => {
    const A = VO_ACTS[act], D = RSQ_DEFS.find(d => d.key === act), o = { bad: [], lines: voActLines(act).length, unrecorded: !!A.unrecorded }, T = [A.open, A.celebrate, ...Object.values(A.rows)].filter(v => v && v.by), P = Object.assign({ where: D.where }, D.parts), seq = [];
    if (JSON.stringify(Object.keys(A.rows)) !== JSON.stringify(D.rows.map(r => r.key))) o.bad.push(["rows", Object.keys(A.rows).join(" ")]);
    for (const k in P) { const t = T.filter(v => v.by === k); if (!t.length) o.bad.push([k, "no line"]); for (const q of P[k]) if (!t.every(v => v[q])) o.bad.push([k, q, "no line"]); for (const v of t) for (const q in v) if (q !== "by" && !P[k].includes(q)) o.bad.push([k, q, "no such part"]); }
    localStorage.removeItem("lp.decks"); deckS.d = null; for (let i = 0; i < 12; i++) seq.push(rsqHand(D, true));
    for (const k in D.parts) { const L = D.parts[k], s = seq.map(h => h[k]); s.forEach((q, i) => { if (i && q === s[i - 1]) o.bad.push([k, "twice"]); }); for (let i = 0; i + L.length <= 12; i += L.length) if (new Set(s.slice(i, i + L.length)).size !== L.length) o.bad.push([k, "not all", i]); }
    return o;
  };
  // what rescue `own` things cost to draw, in the picture as it stands
  H.draws = (own) => { const draw = () => { renderer.render(scene, camera); return renderer.info.render.calls; }, a = draw(), V = own().filter(q => q && q.visible); V.forEach(q => { q.visible = false; }); const b = draw(); V.forEach(q => { q.visible = true; }); return { all: a, ours: a - b }; };
}
module.exports = { heliBoatInstall };
