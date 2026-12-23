"use strict";
// THE PICKER'S SECOND SCREEN IS HONEST (v253, the parent, 2026-12-13: "After he picks a vehicle it usually offers
// California and New York even when that vehicle only ever starts in one place, and London shows up for some and not
// others."). The truth is not read from the table the game draws its cards from (vehicles.js VEHICLE_PLACES): it is
// SURVEYED, by starting every vehicle the way each of the three starts does (New York's, California's, London's) and
// judging where it is and that it works there -- on its own surface (a runway, a road, the water, its pad), out of the
// sea unless it is a boat, moving when he holds the go (the crane: swinging), never a bang. Two starts that put it on
// the same spot are ONE place. Then the screen, by REAL touches (CDP, hit-tested), is held to that truth:
//   PK0  the survey itself: every vehicle on the picker, every start -- the truth table (printed, one INFO line each)
//   PK1  for every vehicle, the cards shown ARE its places: every working place has its card, every card a working
//        place, no two cards the same place; one place shows no screen; the shuttle shows its missions
//   PK2  each card, tapped for real, lands the vehicle where that card's start does, working, and the screen goes
//   PK3  a one-place vehicle skips the screen: one tap on its card and he is in it, working, at its place, with the
//        relaunch memory written as a card would (the rocket that goes on to space: on to its destination screen)
//   PK4  the relaunch restores (lpRestoreChoice, as the page load runs it): every vehicle at every one of its cards, on
//        the vehicles screen, the second screen hidden -- and three REAL page reloads (a one-place vehicle, a London
//        start, a car in California)
//   PK5  a stale stored choice (a card this release took away, or nonsense) falls back to one of the vehicle's own
//        places, working, never a blank or a dead start
//   PK6  a planted wrong card IS found: the speedboat given New York (the same marina as California), the monster truck
//        given London (the same arena)
//   PK7  the screen, the iPad both ways: every card wholly on the screen, none overlapping, no text, each picture its
//        own (pixels)
//   PK8  the globe (london.js, London's button) offers exactly the same places as the screen, and only to a vehicle that
//        can start in London
// Truth table: evidence/v253/places.md.

function pkInstall() {
  const L = window.__lp;
  L.noRender = true;
  if (window.__pkH) return;
  const CITY = { ny: 0, ca: 1, ldn: 2 };
  if (typeof VEHICLE_PLACES !== "undefined") window.__pkTable = JSON.parse(JSON.stringify(VEHICLE_PLACES));
  const H = window.__pkH = {
    CITY,
    step(n) { for (let i = 0; i < n; i++) L.update(1 / 60); },
    up(id) { const e = document.getElementById(id); return !!e && !e.classList.contains("hiddenS"); },
    screens() { return ["screenVehicle", "screenDir", "screenDest", "screenMission", "screenRace", "screenGlobe"].filter(id => H.up(id)); },
    toVehicles() {
      L.api.clearStick(); L.api.setThrottle(false);
      if (typeof heli !== "undefined") heli.vertical = 0;
      L.api.skipScreens();
      for (const id of ["screenMission", "screenRace", "screenGlobe"]) { const e = document.getElementById(id); if (e) e.classList.add("hiddenS"); }
      if (state.exploding) { L.restoreShattered(); state.exploding = false; }
      L.openPickerAnywhere(); H.step(2); return H.up("screenVehicle");
    },
    at(sel) { const e = typeof sel === "string" ? document.querySelector(sel) : sel; if (!e) return null; e.scrollIntoView({ block: "center", inline: "center" }); const r = e.getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2), w: r.width, h: r.height }; },
    // the picker's vehicles: every card shown on the vehicles screen
    vehicles() { return [...document.querySelectorAll(".vehCard")].filter(c => !c.classList.contains("hiddenS")).map(c => c.dataset.v); },
    // a place card's place: v253's data-place; v252's direction cards were New York (data-d 0) and California (1)
    placeOf(c) { return c.dataset.place || (c.dataset.d === "1" ? "ca" : "ny"); },
    shownCards() { return [...document.querySelectorAll("#screenDir .dirCard")].filter(c => !c.classList.contains("hiddenS") && getComputedStyle(c).display !== "none"); },
    shown() { return H.shownCards().map(H.placeOf); },
    globeShown() {
      if (!H.up("screenGlobe")) return null;
      return [...document.querySelectorAll("#screenGlobe .cityCard")].filter(c => c.dataset.city !== "back" && !c.classList.contains("hiddenS") && getComputedStyle(c).display !== "none").map(c => c.dataset.city);
    },
    // ONE START, as each card's start does it, bypassing the screen (the survey's)
    start(key, city) {
      H.toVehicles(); L.api.skipScreens();
      L.api.setVehicle(key);
      if (city === "ldn") ldStart(); else spawnForTakeoff(CITY[city], CITY[city]);
      H.step(2);
    },
    kind(key) {
      const vp = TUNE.vehicles[key];
      if (vp.heli) return "heli"; if (vp.rocket) return "rocket"; if (vp.shuttle) return "shuttle";
      if (vp.bigBoat) return "yacht"; if (vp.boat) return "boat"; if (vp.monster) return "monster";
      if (vp.sledRide) return "sled"; if (vp.crane) return "crane"; if (vp.hero) return "hero"; if (vp.car) return "car";
      return "plane";
    },
    nearAp(x, z) { let n = -1, bd = Infinity; for (let i = 0; i < AIRPORTS.length; i++) { const d = Math.hypot(x, z - AIRPORTS[i].cz); if (d < bd) { bd = d; n = i; } } return n; },
    dry(x, z) { return terrainEff(x, z) >= seaLevelAt(x, z); },
    // WHERE HE IS AND WHETHER IT WORKS THERE. Judged from where the start left him, then the go held (and, in the
    // helicopter, its up button) for `secs` of game time.
    judge(secs) {
      const key = state.vehicleKey, k = H.kind(key);
      const x0 = state.x, y0 = state.y, z0 = state.z, why = [];
      const spot = { x: Math.round(x0), z: Math.round(z0), ap: H.nearAp(x0, z0) };
      if (![x0, y0, z0].every(Number.isFinite)) return { spot, works: false, why: ["not a number"] };
      const ap = AIRPORTS[spot.ap];
      // its surface
      if (k === "plane") { if (!(Math.abs(x0) < TUNE.runwayWidth / 2 && Math.abs(z0 - ap.cz) < TUNE.runwayLength / 2 && H.dry(x0, z0))) why.push("not on a runway"); }
      else if (k === "boat" || k === "yacht") { if (!(terrainEff(x0, z0) < seaLevelAt(x0, z0) - 0.5)) why.push("not on the water"); }
      else if (k === "rocket") {
        // standing on a launch mount: a solid under it whose top is the ground it stands on
        let mount = false;
        forEachSolid(b => { if (!mount && Math.abs(b.x - x0) < b.hw + 1 && Math.abs(b.z - z0) < b.hd + 1 && Math.abs(b.y1 - rk.groundHere) < 0.6) mount = true; }, x0, z0, 4);
        if (!mount) why.push("no launch mount under it");
        if (!H.dry(x0, z0)) why.push("in the sea");
      }
      else if (!H.dry(x0, z0)) why.push("in the sea");
      const ex0 = flags.exploded || 0, crPh0 = typeof cr !== "undefined" ? cr.phase : null;
      let moved = 0, roadF = 0, frames = 0, wet = 0, bang = false, swung = false;
      // the go: the throttle; on a surface vehicle a finger held down (his drag is its burst, a held finger drives)
      L.api.setThrottle(true);
      if (k === "heli") heli.vertical = 1;
      else if (k !== "plane" && k !== "rocket") L.api.setStick(0, 0);
      const N = Math.round(secs * 30);
      for (let i = 0; i < N; i++) {
        L.update(1 / 30);
        if (state.exploding) bang = true;
        frames++;
        if (k === "car" && i > 15 && car.onRoad) roadF++;
        if (k !== "boat" && k !== "yacht" && k !== "heli" && k !== "rocket" && k !== "plane" && k !== "hero" && !H.dry(state.x, state.z)) wet++;
        if (k === "crane" && cr.phase !== crPh0) swung = true;
        moved = Math.max(moved, Math.hypot(state.x - x0, state.y - y0, state.z - z0));
      }
      L.api.setThrottle(false); L.api.clearStick();
      if (k === "heli") heli.vertical = 0;
      if (bang || (flags.exploded || 0) > ex0) why.push("a bang");
      if (k === "crane" ? !swung : moved < 8) why.push("did not move (" + moved.toFixed(1) + " m)");
      if (k === "car" && roadF < (frames - 16) * 0.9) why.push("off the road (" + roadF + "/" + (frames - 16) + ")");
      if (wet) why.push("into the sea");
      return { spot, works: !why.length, why, moved: +moved.toFixed(1) };
    },
    // the truth for one vehicle: every start judged; places are working starts grouped by spot
    survey(key, secs) {
      const starts = {};
      for (const c of ["ny", "ca", "ldn"]) { H.start(key, c); starts[c] = H.judge(secs); }
      return { key, starts, places: H.group(starts) };
    },
    same(a, b) { return Math.hypot(a.x - b.x, a.z - b.z) < 150; },
    group(starts) {
      const g = [];
      for (const c of ["ny", "ca", "ldn"]) {
        const s = starts[c];
        if (!s.works) continue;
        const hit = g.find(p => H.same(p.spot, s.spot));
        if (hit) hit.cities.push(c); else g.push({ spot: s.spot, cities: [c] });
      }
      return g;
    },
    // the honesty of a set of cards, against the surveyed truth
    honest(truth, cards) {
      const bad = [];
      for (const c of cards) if (!truth.starts[c] || !truth.starts[c].works) bad.push("card " + c + " does not work: " + (truth.starts[c] ? truth.starts[c].why.join(", ") : "unknown"));
      for (let i = 0; i < cards.length; i++) for (let j = i + 1; j < cards.length; j++) {
        const a = truth.starts[cards[i]], b = truth.starts[cards[j]];
        if (a && b && H.same(a.spot, b.spot)) bad.push("cards " + cards[i] + " and " + cards[j] + " are the same place");
      }
      for (const p of truth.places) if (!cards.some(c => p.cities.includes(c))) bad.push("no card for its place at " + p.cities.join("/"));
      return bad;
    },
    store() { const o = {}; for (const k of ["lp.vehicle", "lp.dir", "lp.start", "lp.dest"]) o[k] = localStorage.getItem(k); return o; },
    walk(root) {
      const bad = [], tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      while (tw.nextNode()) { const n = tw.currentNode, t = n.nodeValue.trim(); if (t) bad.push(t.slice(0, 40)); }
      for (const e of root.querySelectorAll("*")) if (e.hasAttribute("aria-label") || e.hasAttribute("title") || e.hasAttribute("alt") || /^(text|title|desc|foreignObject)$/i.test(e.tagName)) bad.push("<" + e.tagName + ">");
      return bad;
    },
    async pixels(card) {
      const svg = card.querySelector("svg");
      if (!svg) return null;
      let src = new XMLSerializer().serializeToString(svg);
      if (!/^<svg[^>]*xmlns=/.test(src)) src = src.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"');
      const img = new Image(); img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(src);
      try { await img.decode(); } catch (e) { return null; }
      const c = document.createElement("canvas"); c.width = 64; c.height = 48;
      const g = c.getContext("2d"); g.drawImage(img, 0, 0, 64, 48);
      return [...g.getImageData(0, 0, 64, 48).data];
    },
  };
}

module.exports = async function pickerChecks({ newPage, check, beat }) {
  beat = beat || (() => {});
  const ONLY = process.env.PK_ONLY ? process.env.PK_ONLY.split(",") : null;
  const SECS = 6;
  const sec = async (label, fn) => { if (ONLY && !ONLY.includes(label)) return; try { await fn(); } catch (e) { check(`picker ${label}: the section ran to its checks`, false, String(e && e.stack || e).slice(0, 500)); } };
  const resize = async (page, w, h) => { await page.setViewportSize({ width: w, height: h }); await page.evaluate(() => window.dispatchEvent(new Event("resize"))); };
  const touchOf = async (page) => {
    const cdp = await page.context().newCDPSession(page);
    return async (p) => {
      if (!p) return false;
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: p.x, y: p.y, id: 1 }] });
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      return true;
    };
  };
  const at = (page, sel) => page.evaluate((sel) => window.__pkH.at(sel), sel);
  const ev = (page, fn, arg) => page.evaluate(fn, arg);

  const { page, errors } = await newPage(1024, 768);
  await page.evaluate(pkInstall);
  const touch = await touchOf(page);
  const VEH = await ev(page, () => window.__pkH.vehicles());

  // ---- PK0. the survey: the truth
  const TRUTH = {};
  await sec("PK0", async () => {
    for (const v of VEH) {
      if (v === "shuttle") continue;
      TRUTH[v] = await ev(page, ([v, s]) => window.__pkH.survey(v, s), [v, SECS]);
      const t = TRUTH[v];
      console.log(`INFO  picker truth: ${v.padEnd(16)} ` + ["ny", "ca", "ldn"].map(c => `${c}:${t.starts[c].works ? "works@" + t.starts[c].spot.x + "," + t.starts[c].spot.z : "NO(" + t.starts[c].why.join("; ") + ")"}`).join("  ") + `  => ${t.places.length} place(s): ${t.places.map(p => p.cities.join("/")).join(" | ")}`);
    }
    beat("PK0 survey");
    const n = Object.keys(TRUTH).length;
    check("picker PK0: the survey -- every vehicle on the picker but the shuttle started by each of the three starts and judged (surface, the sea, moving, no bang); every vehicle has at least one working place",
      n >= 15 && Object.values(TRUTH).every(t => t.places.length >= 1), Object.fromEntries(Object.entries(TRUTH).map(([k, t]) => [k, t.places.map(p => p.cities.join("/"))])));
    if (process.env.PK_SURVEY_OUT) require("fs").writeFileSync(process.env.PK_SURVEY_OUT, JSON.stringify(TRUTH, null, 1));
  });
  if (!Object.keys(TRUTH).length) return;

  // the screen he gets after his vehicle's card, by real touch
  const pickVehicle = async (v) => {
    await ev(page, () => window.__pkH.toVehicles());
    await touch(await at(page, `.vehCard[data-v="${v}"]`));
    return ev(page, () => { const H = window.__pkH; H.step(1); return { screens: H.screens(), shown: H.up("screenDir") ? H.shown() : [], key: state.vehicleKey, store: H.store(), rep: flags.repositioned }; });
  };

  // ---- PK1 + PK3. the cards shown are its places; one place skips the screen
  const SHOWN = {};
  await sec("PK1", async () => {
    const out = {}, skips = {};
    for (const v of VEH) {
      const r0 = await ev(page, () => flags.repositioned), mem0 = await ev(page, () => window.__pkH.store());
      const r = await pickVehicle(v);
      if (v === "shuttle") { out[v] = { ok: r.screens.join() === "screenMission", screens: r.screens }; continue; }
      const t = TRUTH[v];
      if (t.places.length === 1) {
        // one place: no screen; he is in it now, at its place, working
        if (r.screens.includes("screenDest")) await touch(await at(page, '.destCard[data-dest="moon"]'));   // a rocket: where it goes, as he picks it
        const j = r.screens.includes("screenDir") ? null : await ev(page, (s) => window.__pkH.judge(s), SECS);
        const ok = !!j && !r.screens.includes("screenDir") && r.rep > r0 && j.works && t.places[0] && Math.hypot(j.spot.x - t.places[0].spot.x, j.spot.z - t.places[0].spot.z) < 150 &&
          (TUNE_ROCKET(v) ? r.screens.join() === "screenDest" : r.screens.length === 0) && r.store["lp.vehicle"] === v &&
          r.store["lp.dir"] === mem0["lp.dir"] && r.store["lp.start"] === mem0["lp.start"];   // (v253 review) a skip leaves the place memory alone
        skips[v] = { ok, screens: r.screens, judged: j, store: r.store };
        out[v] = { ok, one: true, screens: r.screens, shown: r.shown };
      } else {
        const bad = r.screens.join() === "screenDir" ? await ev(page, ([t, c]) => window.__pkH.honest(t, c), [t, r.shown]) : ["no place screen (" + r.screens.join() + ")"];
        SHOWN[v] = r.shown;
        out[v] = { ok: !bad.length, shown: r.shown, bad };
      }
    }
    beat("PK1");
    check("picker PK1: for every vehicle on the picker the cards shown ARE its places (surveyed): a card for every place it really starts, every card a working start, no two cards the same place; the shuttle its missions",
      Object.values(out).every(o => o.ok), Object.fromEntries(Object.entries(out).filter(([, o]) => !o.ok).concat(Object.entries(out).filter(([, o]) => o.ok).map(([k, o]) => [k, o.shown || o.screens]))));
    check("picker PK3: a vehicle with one place skips the screen -- one tap on its card and he is in it at its place, working, its vehicle stored and the place memory (his last card) left as it was (a rocket on to its destinations)",
      Object.keys(skips).length >= 1 && Object.values(skips).every(o => o.ok), skips);
    if (!Object.keys(skips).length) console.log("INFO  picker PK3: no vehicle skipped the screen");
  });
  // a rocket goes on to its destination screen after its place
  function TUNE_ROCKET(v) { return v === "rocket" || v === "starship" || v === "heavy"; }

  // ---- PK2. each card, tapped for real, lands where its start does, working
  await sec("PK2", async () => {
    const out = [];
    for (const v of Object.keys(SHOWN)) {
      for (const c of SHOWN[v]) {
        await pickVehicle(v);
        const sel = await ev(page, (c) => { const e = window.__pkH.shownCards().find(x => window.__pkH.placeOf(x) === c); if (!e) return null; e.setAttribute("data-pk", "1"); return true; }, c);
        if (!sel) { out.push({ v, c, ok: false, why: "card not found" }); continue; }
        await touch(await at(page, '#screenDir .dirCard[data-pk="1"]'));
        const screens = await ev(page, () => { const H = window.__pkH; document.querySelectorAll("[data-pk]").forEach(e => e.removeAttribute("data-pk")); H.step(1); return H.screens(); });
        if (screens.includes("screenDest")) await touch(await at(page, '.destCard[data-dest="moon"]'));   // a rocket: where it goes, as he picks it
        const r = await ev(page, ([s, screens]) => { const H = window.__pkH; return { screens, store: H.store(), j: H.judge(s), after: H.screens() }; }, [SECS, screens]);
        const want = TRUTH[v].starts[c];
        const ok = r.j.works && Math.hypot(r.j.spot.x - want.spot.x, r.j.spot.z - want.spot.z) < 150 && (TUNE_ROCKET(v) ? r.screens.join() === "screenDest" : r.screens.length === 0);
        out.push({ v, c, ok, spot: r.j.spot, want: want.spot, why: r.j.why, screens: r.screens });
      }
    }
    beat("PK2");
    check("picker PK2: each card, tapped for real, lands the vehicle where that card's start does, on its surface and working (moving, no bang, out of the sea), the screen gone (a rocket on to its destinations)",
      out.length >= 10 && out.every(o => o.ok), out.filter(o => !o.ok).concat([{ n: out.length }]));
  });

  // ---- PK4. the relaunch restores, every vehicle at every card (lpRestoreChoice, as the load runs it)
  await sec("PK4", async () => {
    const out = [];
    for (const v of Object.keys(TRUTH)) {
      const cards = SHOWN[v] || [null];
      for (const c of cards) {
        // the choice made as he makes it, by real touches; then somewhere else entirely; then the relaunch
        await ev(page, () => localStorage.clear());
        const r = await pickVehicle(v);
        if (c) {
          await ev(page, (c) => { const e = window.__pkH.shownCards().find(x => window.__pkH.placeOf(x) === c); if (e) e.setAttribute("data-pk", "1"); }, c);
          await touch(await at(page, '#screenDir .dirCard[data-pk="1"]'));
        }
        const want = await ev(page, () => { document.querySelectorAll("[data-pk]").forEach(e => e.removeAttribute("data-pk")); return { x: Math.round(state.x), z: Math.round(state.z) }; });
        const res = await ev(page, ([v, s]) => {
          const H = window.__pkH, L = window.__lp;
          L.api.skipScreens(); L.api.setVehicle(v === "prop" ? "fighter" : "prop"); spawnForTakeoff(v === "prop" ? 1 : 0, 0);
          L.lpRestoreChoice(); H.step(1);
          const screens = H.screens(), key = state.vehicleKey, at = { x: Math.round(state.x), z: Math.round(state.z) };
          L.api.skipScreens();
          return { screens, key, at, j: H.judge(s) };
        }, [v, SECS]);
        const ok = res.key === v && Math.hypot(res.at.x - want.x, res.at.z - want.z) < 150 && res.screens.join() === "screenVehicle" && res.j.works;
        out.push({ v, c: c || "(one)", ok, at: res.at, want, screens: res.screens, why: res.j.why, key: res.key, first: r.screens });
      }
    }
    beat("PK4 in-page");
    check("picker PK4: the relaunch restores -- every vehicle at every one of its cards (and a one-place vehicle at its place) comes back that vehicle at that place, working, on the vehicles screen, the second screen hidden",
      out.length >= 20 && out.every(o => o.ok), out.filter(o => !o.ok).concat([{ n: out.length }]));
    // (v253 review) a one-place skip keeps his last card: the plane in London, then the monster truck (no screen), then
    // the plane again -- Big Ben is the lit card; and a relaunch with the monster truck last is the monster truck
    {
      const seq = [];
      await ev(page, () => localStorage.clear());
      await pickVehicle("prop");
      await ev(page, () => { const e = window.__pkH.shownCards().find(x => window.__pkH.placeOf(x) === "ldn"); if (e) e.setAttribute("data-pk", "1"); });
      await touch(await at(page, '#screenDir .dirCard[data-pk="1"]'));
      await ev(page, () => document.querySelectorAll("[data-pk]").forEach(e => e.removeAttribute("data-pk")));
      seq.push({ after: "prop@ldn", store: await ev(page, () => window.__pkH.store()) });
      const m = await pickVehicle("monster");
      seq.push({ after: "monster", screens: m.screens, store: m.store });
      const rl = await ev(page, () => { const L = window.__lp; L.api.skipScreens(); L.api.setVehicle("prop"); spawnForTakeoff(1, 1); L.lpRestoreChoice(); window.__pkH.step(1); L.api.skipScreens(); return { key: state.vehicleKey, ap: window.__pkH.nearAp(state.x, state.z) }; });
      const p = await pickVehicle("prop");
      const lit = await ev(page, () => window.__pkH.shownCards().filter(c => c.classList.contains("sel")).map(c => window.__pkH.placeOf(c)));
      await ev(page, () => window.__lp.api.skipScreens());
      seq.push({ after: "prop again", shown: p.shown, lit, relaunch: rl });
      const ok = seq[0].store["lp.start"] === "ldn" && seq[1].store["lp.start"] === "ldn" && !m.screens.includes("screenDir") && rl.key === "monster" && lit.join() === "ldn";
      check("picker PK4m: a one-place skip keeps his last card -- the plane in London, the monster truck (no screen), a relaunch (the monster truck at its arena), the plane again: Big Ben is the lit card",
        ok, seq);
    }
    // three REAL reloads: a one-place vehicle, a London start, a car in California
    const real = [];
    let reloadHooked = false;
    for (const [v, c] of [["monster", null], ["helicopter", "ldn"], ["car", "ca"]]) {
      if (!TRUTH[v]) continue;
      await ev(page, () => localStorage.clear());
      await pickVehicle(v);
      if (c) {
        const ok = await ev(page, (c) => { const e = window.__pkH.shownCards().find(x => window.__pkH.placeOf(x) === c); if (e) e.setAttribute("data-pk", "1"); return !!e; }, c);
        if (!ok) { real.push({ v, c, ok: false, why: "no card " + c }); continue; }
        await touch(await at(page, '#screenDir .dirCard[data-pk="1"]'));
      }
      const want = await ev(page, () => ({ x: Math.round(state.x), z: Math.round(state.z), store: window.__pkH.store() }));
      // the harness's page clears localStorage on every load (a clean start per page): what he stored is carried over
      // the reload by hand, put back before the game's scripts run, as the iPad keeps it
      await ev(page, () => sessionStorage.setItem("__pkKeep", JSON.stringify(Object.fromEntries(Object.keys(localStorage).map(k => [k, localStorage.getItem(k)])))));
      if (!reloadHooked) { reloadHooked = true; await page.addInitScript(() => { const s = sessionStorage.getItem("__pkKeep"); if (s) { sessionStorage.removeItem("__pkKeep"); const o = JSON.parse(s); for (const k in o) localStorage.setItem(k, o[k]); } }); }
      await page.reload({ timeout: 120000 });
      await page.waitForFunction(() => !!window.__lp && (!window.__lp.artReady || window.__lp.artReady()), null, { timeout: 120000 });
      await page.evaluate(pkInstall);
      const got = await ev(page, () => ({ key: state.vehicleKey, x: Math.round(state.x), z: Math.round(state.z), screens: window.__pkH.screens() }));
      const ok = got.key === v && Math.hypot(got.x - want.x, got.z - want.z) < 150 && got.screens.join() === "screenVehicle";
      real.push({ v, c: c || "(one)", ok, got, want });
    }
    await ev(page, () => window.__lp.api.skipScreens());
    check("picker PK4r: three REAL reloads -- the monster truck (one place), the helicopter in London, the car in California -- come back that vehicle at that place, on the vehicles screen",
      real.length === 3 && real.every(o => o.ok), real);
  });

  // ---- PK5. a stale stored choice falls back to a valid place
  await sec("PK5", async () => {
    const PLANT = [
      { "lp.vehicle": "yacht", "lp.dir": "0" },                         // New York: no yacht card there now (one place)
      { "lp.vehicle": "speedboat", "lp.dir": "0" },                     // New York: the speedboat's card there is gone
      { "lp.vehicle": "rocket", "lp.dir": "0", "lp.start": "ldn" },     // London: never a rocket's
      { "lp.vehicle": "starship", "lp.start": "ldn" },                  // London and no direction at all
      { "lp.vehicle": "monster", "lp.dir": "1" },
      { "lp.vehicle": "sled", "lp.dir": "0", "lp.start": "ldn" },
      { "lp.vehicle": "heavy", "lp.dir": "0" },
      { "lp.vehicle": "crane", "lp.dir": "1" },
      { "lp.vehicle": "prop", "lp.dir": "7" },                          // nonsense
      { "lp.vehicle": "car", "lp.dir": "1", "lp.start": "mars" },       // nonsense
      { "lp.vehicle": "helicopter", "lp.start": "ldn" },                // London with no direction (the globe's own write)
    ];
    const out = [];
    for (const P of PLANT) {
      const v = P["lp.vehicle"];
      if (!TRUTH[v]) continue;
      const res = await ev(page, ([P, s]) => {
        const H = window.__pkH, L = window.__lp;
        L.api.skipScreens(); L.api.setVehicle("fighter"); spawnForTakeoff(1, 1);
        localStorage.clear(); for (const k in P) localStorage.setItem(k, P[k]);
        L.lpRestoreChoice(); H.step(1);
        const screens = H.screens(), key = state.vehicleKey, at = { x: Math.round(state.x), z: Math.round(state.z) };
        L.api.skipScreens();
        return { screens, key, at, j: H.judge(s) };
      }, [P, SECS]);
      const t = TRUTH[v];
      const valid = t.places.some(p => Math.hypot(p.spot.x - res.at.x, p.spot.z - res.at.z) < 150);
      const ok = res.key === v && valid && res.j.works && res.screens.join() === "screenVehicle";
      out.push({ P, ok, at: res.at, key: res.key, why: res.j.why, screens: res.screens, places: t.places.map(p => p.cities.join("/")) });
    }
    check("picker PK5: a stale stored choice (a card taken away, London for a vehicle that cannot be there, nonsense) comes back as that vehicle at one of ITS places, working, on the vehicles screen -- never a blank or dead start",
      out.length >= 8 && out.every(o => o.ok), out.filter(o => !o.ok).concat([{ n: out.length }]));
  });

  // ---- PK6. a planted wrong card is found
  await sec("PK6", async () => {
    const out = {};
    for (const [v, c] of [["speedboat", "ny"], ["monster", "ldn"]]) {
      if (!TRUTH[v]) continue;
      const planted = await ev(page, ([v, c]) => {
        if (typeof VEHICLE_PLACES === "undefined" || !VEHICLE_PLACES[v]) return false;
        if (!VEHICLE_PLACES[v].includes(c)) VEHICLE_PLACES[v].push(c);
        if (VEHICLE_PLACES[v].length < 2) VEHICLE_PLACES[v].push(c === "ny" ? "ca" : "ny");
        return true;
      }, [v, c]);
      const r = await pickVehicle(v);
      const bad = r.screens.includes("screenDir") ? await ev(page, ([t, cards]) => window.__pkH.honest(t, cards), [TRUTH[v], r.shown]) : ["no screen"];
      out[v] = { planted, shown: r.shown, found: bad.length > 0, bad };
    }
    // put the table back as it was on load
    await ev(page, () => { if (typeof VEHICLE_PLACES !== "undefined" && window.__pkTable) for (const k in window.__pkTable) VEHICLE_PLACES[k] = window.__pkTable[k].slice(); });
    check("picker PK6: a planted wrong card IS found -- the speedboat given New York (California's marina again) and the monster truck given London (its arena again) read as dishonest",
      Object.keys(out).length === 2 && Object.values(out).every(o => o.planted && o.found), out);
  });

  // ---- PK7. the screen on the iPad, both ways: on screen, apart, no text, pictures distinct
  await sec("PK7", async () => {
    const out = [];
    for (const [w, h] of [[1024, 768], [820, 1180]]) {
      await resize(page, w, h);
      for (const v of Object.keys(SHOWN)) {
        await pickVehicle(v);
        const r = await ev(page, async () => {
          const H = window.__pkH, cards = H.shownCards(), W = innerWidth, Hh = innerHeight;
          const rects = cards.map(c => c.getBoundingClientRect());
          const inside = rects.every(r => r.left >= 0 && r.top >= 0 && r.right <= W && r.bottom <= Hh && r.width > 100);
          let overlap = false;
          for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) { const a = rects[i], b = rects[j]; if (a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) overlap = true; }
          const hit = cards.every((c, i) => { const r = rects[i], e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return e && e.closest(".dirCard") === c; });
          const words = H.walk(document.getElementById("screenDir"));
          const px = []; for (const c of cards) px.push(await H.pixels(c));
          const diff = (a, b) => { if (!a || !b) return 0; let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 60) n++; return n / (a.length / 4); };
          let minDiff = 1; for (let i = 0; i < px.length; i++) for (let j = i + 1; j < px.length; j++) minDiff = Math.min(minDiff, diff(px[i], px[j]));
          return { n: cards.length, inside, overlap, hit, words, minDiff: +minDiff.toFixed(3), sel: cards.filter(c => c.classList.contains("sel")).map(H.placeOf) };
        });
        out.push(Object.assign({ vp: w + "x" + h, v, ok: r.inside && !r.overlap && r.hit && !r.words.length && r.minDiff >= 0.08 }, r));
      }
    }
    await resize(page, 1024, 768);
    check("picker PK7: the screen on the iPad both ways (1024x768, 820x1180) -- every card wholly on the screen, none overlapping, each one the thing under his finger, no text, each picture its own",
      out.length >= 4 && out.every(o => o.ok), out.filter(o => !o.ok).concat([{ n: out.length }]));
  });

  // ---- PK8. the globe offers the same places
  await sec("PK8", async () => {
    const out = {};
    for (const v of Object.keys(TRUTH)) {
      await ev(page, () => localStorage.clear());
      const r = await pickVehicle(v);
      if (r.screens.includes("screenDir")) {
        await ev(page, () => { const c = window.__pkH.shownCards()[0]; c.setAttribute("data-pk", "1"); });
        await touch(await at(page, '#screenDir .dirCard[data-pk="1"]'));
        await ev(page, () => document.querySelectorAll("[data-pk]").forEach(e => e.removeAttribute("data-pk")));
      }
      const g = await ev(page, () => { const H = window.__pkH; window.__lp.api.skipScreens(); H.step(2); const shows = window.__lp.ldGlobeShows(); if (shows) window.__lp.ldGlobeOpen(); const cards = H.globeShown(); document.getElementById("screenGlobe").classList.add("hiddenS"); return { shows, cards }; });
      const want = SHOWN[v] || [];
      // the globe is London's button (v197): up for a vehicle that can start there, its cards that vehicle's places
      const ok = want.includes("ldn") ? g.shows && g.cards && g.cards.slice().sort().join() === want.slice().sort().join() : !g.shows;
      out[v] = { ok, globe: g, want };
    }
    check("picker PK8: the globe (London's button) offers exactly the places the screen does, and only to a vehicle that can start in London",
      Object.values(out).every(o => o.ok), Object.fromEntries(Object.entries(out).filter(([, o]) => !o.ok)));
  });

  // ---- PK9. the lit card is his stored place (or, where his vehicle has not got it, the first of its own)
  await sec("PK9", async () => {
    const out = [];
    const STORED = { ny: { "lp.dir": "0" }, ca: { "lp.dir": "1" }, ldn: { "lp.start": "ldn" } };
    // what each should light: his place where the vehicle has it, else its first card
    const WANT = {
      prop:      { ny: "ny", ca: "ca", ldn: "ldn" },
      car:       { ny: "ny", ca: "ca", ldn: "ldn" },
      speedboat: { ny: "ca", ca: "ca", ldn: "ldn" },
      rocket:    { ny: "ny", ca: "ca", ldn: "ny" },
    };
    for (const v of Object.keys(WANT)) for (const s of Object.keys(STORED)) {
      await ev(page, (o) => { localStorage.clear(); for (const k in o) localStorage.setItem(k, o[k]); }, STORED[s]);
      const r = await pickVehicle(v);
      const lit = await ev(page, () => window.__pkH.shownCards().filter(c => c.classList.contains("sel")).map(c => window.__pkH.placeOf(c)));
      await ev(page, () => window.__lp.api.skipScreens());
      out.push({ v, stored: s, lit, want: WANT[v][s], ok: r.screens.join() === "screenDir" && lit.join() === WANT[v][s] });
    }
    check("picker PK9: the lit card is his stored place -- New York, California and London stored, for the plane, the car, the speedboat and the rocket: exactly one card lit, his place where the vehicle has it, else its first",
      out.length === 12 && out.every(o => o.ok), out.filter(o => !o.ok).concat([{ n: out.length }]));
  });

  // ---- PK10. after every start his vehicle is in the picture and the picture is daylight, not near-black
  // (v253 render-critic: the yacht picked after the crane opened on a dark frame, the yacht a speck 9 km off -- her
  // chase camera eased in from the crane's lot.) Every start he can make, walked as he walks it, one after the other
  // (each from the last; the crane then the yacht again at the end), the iPad both ways: on the start's first frame
  // and through its first second, in chase at least PK_FRAME.share of his vehicle's drawn box above the dials, and the
  // picture above the dials no darker than PK_FRAME.lum (mean luminance, 0..1, in daylight). The measure is seen to
  // work: a planted bad camera (left 3 km off, looking at him) IS found.
  // (v253 review 2) ... and none of him HIDDEN: the render-critic's California rocket rested with the strongback between
  // the camera and the rocket, in the box and in daylight, and passed. Now his vehicle is also drawn as one flat colour
  // twice -- in the scene as it stands, and alone -- and at least PK_FRAME_MIN.unhid of its pixels above the dials must
  // show in the scene (nothing solid in front of him). A planted wall between the camera and him IS found.
  await sec("PK10", async () => {
    const res = {};
    for (const [w, h] of [[1024, 768], [820, 1180]]) {
      await resize(page, w, h);
      await ev(page, PK_FRAME, PK_FRAME_MIN);
      const walk = [];
      for (const v of VEH) {
        if (v === "shuttle") continue;
        for (const c of (SHOWN[v] || [null])) walk.push([v, c]);
      }
      walk.push(["crane", null], ["yacht", null]);
      const bad = [], all = [];
      const one = async (v, c, plant) => {
        const r = await pickVehicle(v);
        if (c) {
          await ev(page, (c) => { const e = window.__pkH.shownCards().find(x => window.__pkH.placeOf(x) === c); if (e) e.setAttribute("data-pk", "1"); }, c);
          await touch(await at(page, '#screenDir .dirCard[data-pk="1"]'));
          await ev(page, () => document.querySelectorAll("[data-pk]").forEach(e => e.removeAttribute("data-pk")));
        }
        if (await ev(page, () => window.__pkH.up("screenDest"))) await touch(await at(page, '.destCard[data-dest="moon"]'));
        const f = await ev(page, (plant) => window.__pkFrameWalk(plant), plant || null);
        return { v, c: c || "(one)", first: r.screens.join(), ...f };
      };
      for (const [v, c] of walk) {
        const f = await one(v, c, null);
        all.push(f); if (!f.ok) bad.push(f);
      }
      // the planted bad camera, on three starts
      const planted = [];
      for (const [v, c, pl] of [["yacht", null, "far"], ["car", "ca", "far"], ["speedboat", "ldn", "far"], ["car", "ny", "wall"], ["prop", "ca", "wall"], ["rocket", "ny", "wall"]]) planted.push({ plant: pl, ...(await one(v, c, pl)) });
      await ev(page, () => window.__lp.api.skipScreens());
      res[`${w}x${h}`] = { n: all.length, bad, planted: planted.map(p => ({ plant: p.plant, v: p.v, c: p.c, ok: p.ok, min: p.min })), lows: all.map(f => `${f.v}/${f.c}:${f.min.share === null ? "seat" : f.min.share + "," + f.min.size + "," + f.min.unhid}/${f.min.lum}`).join(" ") };
      console.log(`INFO  picker PK10 ${w}x${h}: ` + res[`${w}x${h}`].lows);
    }
    await resize(page, 1024, 768);
    const vals = Object.values(res);
    check(`picker PK10: after every start (skips included, each from the last, the crane then the yacht), the iPad both ways, from its first frame through its first second his vehicle is in the picture (in chase at least ${PK_FRAME_MIN.share * 100}% of it above the dials, no speck: at least ${PK_FRAME_MIN.size * 100}% of the screen's height, and not hidden: at least ${PK_FRAME_MIN.unhid * 100}% of his drawn pixels above the dials showing, nothing solid in front of him) and the picture is daylight, not near-black (mean luminance above the dials at least ${PK_FRAME_MIN.lum})`,
      vals.length === 2 && vals.every(r => r.n >= 30 && !r.bad.length), Object.fromEntries(Object.entries(res).map(([k, r]) => [k, { n: r.n, bad: r.bad.slice(0, 6) }])));
    check("picker PK10: the measure works -- a planted bad camera (left 3 km off, looking at him) and a planted wall between the camera and him ARE found on every start they are planted on, both ways",
      vals.length === 2 && vals.every(r => r.planted.length === 6 && r.planted.every(p => !p.ok)), Object.fromEntries(Object.entries(res).map(([k, r]) => [k, r.planted])));
  });

  check("picker: no page errors", errors.length === 0, errors.slice(0, 5));
  await page.close();
};
// PK10's floors: of his vehicle's drawn box, the share on screen above the dials (in chase); the picture's mean
// luminance above the dials (0..1). A sunny frame is about 0.5 and more; the render-critic's dark yacht frame was well
// under 0.15.
const PK_FRAME_MIN = { share: 0.5, lum: 0.22, size: 0.04, unhid: 0.6 };   // size: his box's height, of the screen's; unhid: his pixels showing, of his pixels drawn alone
// In the page: window.__pkFrame(plant) draws the frame he sees and measures it; window.__pkFrameWalk(plant) measures
// the start's first frame and on through its first second, and keeps the worst
function PK_FRAME(MIN) {
  const L = window.__lp;
  const cv = document.createElement("canvas"); cv.width = 96; cv.height = 72;
  const g = cv.getContext("2d", { willReadFrequently: true });
  const cv2 = document.createElement("canvas");
  const g2 = cv2.getContext("2d", { willReadFrequently: true });
  const flat = new THREE.MeshBasicMaterial({ color: 0xff00ff, fog: false });
  // his vehicle as one flat magenta: its pixels above the dials (`top`, css px), drawn in the scene and drawn alone
  const magenta = (top, Hh) => {
    const src = renderer.domElement, sh = Math.max(1, Math.round(src.height * (top / Hh)));
    cv2.width = 320; cv2.height = Math.max(1, Math.round(320 * sh / src.width));
    g2.imageSmoothingEnabled = false;
    g2.drawImage(src, 0, 0, src.width, sh, 0, 0, cv2.width, cv2.height);
    const d = g2.getImageData(0, 0, cv2.width, cv2.height).data;
    let n = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i] > 200 && d[i + 1] < 70 && d[i + 2] > 200) n++;
    return n;
  };
  const draw = () => { if (LOOK.isNew) lookRender(); else renderer.render(scene, camera); };
  const unhidden = (m, top, Hh) => {
    if (!m || !m.visible) return null;
    const meshes = [];
    m.traverseVisible(o => { if (o.isMesh) meshes.push(o); });
    if (!meshes.length) return null;
    const mats = meshes.map(o => o.material), masks = meshes.map(o => o.layers.mask), camMask = camera.layers.mask;
    for (const o of meshes) o.material = flat;
    draw(); const seen = magenta(top, Hh);
    for (const o of meshes) o.layers.enable(30);
    camera.layers.set(30); draw(); const alone = magenta(top, Hh);
    camera.layers.mask = camMask;
    meshes.forEach((o, i) => { o.material = mats[i]; o.layers.mask = masks[i]; });
    return alone > 0 ? Math.min(1, seen / alone) : null;
  };
  let wall = null;
  window.__pkFrame = (plant) => {
    const m = L.vehicleModel;
    if (plant === "far") {   // the planted bad camera: 3 km off, looking at him
      camera.position.set(state.x + 2100, state.y + 90, state.z + 2100); camera.lookAt(state.x, state.y, state.z); camera.updateMatrixWorld();
    }
    if (plant === "wall") {  // a planted wall: a grey board halfway between the camera and him, facing the camera
      if (!wall) wall = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0x777777, side: THREE.DoubleSide }));
      const c = new THREE.Vector3(state.x, state.y, state.z), d = camera.position.distanceTo(c);
      wall.position.copy(camera.position).lerp(c, 0.5); wall.lookAt(camera.position); wall.scale.set(d, d, 1);
      scene.add(wall); wall.updateMatrixWorld();
    }
    const W = innerWidth, Hh = innerHeight, dash = document.getElementById("dash");
    const top = dash && getComputedStyle(dash).display !== "none" ? Math.min(Hh, dash.getBoundingClientRect().top) : Hh;
    let share = null, size = null;
    if (state.viewChase) {
      share = 0; size = 0;
      if (m && m.visible) {
        m.updateMatrixWorld(true); camera.updateMatrixWorld();
        const box = new THREE.Box3(), b = new THREE.Box3();
        m.traverseVisible(o => { if (o.isMesh && o.geometry) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); b.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld); box.union(b); } });
        if (!box.isEmpty()) {
          let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, behind = false;
          for (let i = 0; i < 8; i++) {
            const p = new THREE.Vector3(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).project(camera);
            if (p.z > 1) behind = true;
            const sx = (p.x + 1) / 2 * W, sy = (1 - p.y) / 2 * Hh;
            x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy);
          }
          // (a box under 2 px across is a speck, not his vehicle)
          const area = (x1 - x0) * (y1 - y0);
          if (!behind) size = (y1 - y0) / Hh;
          if (!behind && area > 4) share = Math.max(0, Math.min(x1, W) - Math.max(x0, 0)) * Math.max(0, Math.min(y1, top) - Math.max(y0, 0)) / area;
        }
      }
    }
    draw();
    const src = renderer.domElement, sh = src.height * (top / Hh);
    g.drawImage(src, 0, 0, src.width, Math.max(1, sh), 0, 0, cv.width, cv.height);
    const d = g.getImageData(0, 0, cv.width, cv.height).data;
    let s = 0;
    for (let i = 0; i < d.length; i += 4) s += (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255;
    const lum = s / (d.length / 4);
    const unhid = state.viewChase ? unhidden(m, top, Hh) : null;
    if (wall) scene.remove(wall);
    return { unhid: unhid === null ? null : +unhid.toFixed(2), share: share === null ? null : +share.toFixed(2), size: size === null ? null : +size.toFixed(3), lum: +lum.toFixed(3), night: +(state.nightF || 0).toFixed(2), nightWant: +(typeof LOOK !== "undefined" && LOOK.isNew && typeof lookDuskF === "function" ? lookDuskF() : 0).toFixed(2) };   // (v266) the time of day is the place's: New York's dusk, the day everywhere else
  };
  window.__pkFrameWalk = (plant) => {
    const H = window.__pkH, out = [];
    for (const n of [1, 1, 9, 20, 30]) { H.step(n); out.push(window.__pkFrame(plant)); }
    const seat = out.some(f => f.share === null);
    const min = { share: seat ? null : Math.min(...out.map(f => f.share)), size: seat ? null : Math.min(...out.map(f => f.size)), unhid: seat ? null : Math.min(...out.map(f => f.unhid === null ? 0 : f.unhid)), lum: Math.min(...out.map(f => f.lum)) };
    const ok = (seat || (min.share >= MIN.share && min.size >= MIN.size && min.unhid >= MIN.unhid)) && min.lum >= MIN.lum && out.every(f => Math.abs(f.night - f.nightWant) <= 0.02);
    return { ok, min, frames: out };
  };
}
module.exports.pkInstall = pkInstall;
module.exports.PK_FRAME = PK_FRAME;
