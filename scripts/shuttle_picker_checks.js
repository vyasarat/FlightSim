"use strict";
// THE SHUTTLE'S MISSION PICKER (v238, the parent's brief, 2026-12-07: QUEUE.md "THE MISSION PICKER"). For the space
// shuttle the New York / California direction screen is replaced by a screen of picture cards, one per registered
// mission (shmRegister, shuttlemission.js); he taps one and flies that mission; a relaunch restores his choice. Checked
// the way he does it -- by REAL touches (CDP touch events, hit-tested by the browser) on the vehicles screen and the
// mission screen, portrait and landscape -- and on the plan's amendments (A1-A8, the law-reviewer's block):
//   SP1  the cards ARE the registry: one per mission, its own picture (drawn, distinct by pixels), no text; a mission
//        planted with no picture is FOUND (the builder is called again, A6)
//   SP2  the tap rule (A6, HUD-6): the tap that opened the screen cannot also pick -- a double tap picks nothing; a
//        fresh press after TUNE's frames does
//   SP3  each card starts its own mission: store, choose, spawn (A1) -- the origin COMPUTED from the pad (a pad planted
//        near New York moves it), lp.start cleared, a fresh stack, and in orbit sh.m.key is the card's
//   SP4  the relaunch (A2, A3): after a REAL page reload, the storage kept -- always on the vehicles with the mission
//        screen hidden; his shuttle and mission back; from an EMPTY store, a first-ever shuttle pick comes back; a reload
//        made on the mission screen; an unknown key and a missing one (no card lit, never a broken flight); a fresh
//        start after the way home flies his mission again; the menu then the shuttle card shows his card lit
//   SP5  the mission screen is a menu (A5): menuOpen(), a held throttle counts nothing, he is applyVehicle'd behind it
//        (not spawned); (round 2) it is LEFT AS THE DIRECTION SCREEN IS -- neither has any control but its cards, and
//        opened by mistake the answer is the plane's: a card, then the menu button; every screen-closing path closes it
//   SP6  the layout (A6): every card wholly on screen, no scroll, no overlap, as big as the direction cards, the rows
//        even and centred -- eight viewports, two, three and four cards; the slots clean
//   SP7  no text on the mission screen, both ways up (a planted word IS found)
//   SP8  the shuttle shows no direction screen; every other vehicle still does; the plane's direction screen and the
//        rocket's destination screen are byte-for-byte v237's, read AFTER a visit to the mission screen
//   SP9  (A8, a CHARACTERISATION, not a red) the home runway: from each mission begun by its card, at look yaw +70 and
//        -70, after a full lean each way in the climb, after the payoff -- the airport nearest the pad, computed; each
//        row's yaw REACHED as it claims
//   SP10 (round 2) the tap rule SHOWS: dimmed for the frames, full after, by frame count; a slow double tap; a double
//        tap on a mission card; a storage that refuses writes; the harness's shared shuttle helpers in his state

// v237's plane direction screen and rocket destination screen, outerHTML (shown), sha-256's first 16 hex
// (evidence/v238/dirdom-v237.txt, read on v237 = de8d53f)
const V237_DIR = "fb715a42d0fa4f73", V237_DEST = "56f06eecbe96fcdb";
// (v253) the direction screen became the place screen (New York, the Golden Gate, Big Ben: vehicles.js VEHICLE_PLACES), its
// outerHTML read the same way after the same taps
const V253_DIR = "758b42d2566c99d0";   // (v253 review: the New York card in colour)
const SHM_KEYS_OK = (k) => k === "satellite" || k === "dock" || k === "telescope" || k === "rescue" || k === "jetride" || k === "big";   // (v241: the telescope; v242: the rescue; v243: the jetpack ride; the big flight's card)

function spInstall() {
  const L = window.__lp;
  L.noRender = true;
  if (window.__spH) return;
  const H = window.__spH = {
    step(n) { for (let i = 0; i < n; i++) L.update(1 / 60); },
    up(id) { const e = document.getElementById(id); return !!e && !e.classList.contains("hiddenS"); },
    screens() { return ["screenVehicle", "screenDir", "screenDest", "screenMission", "screenRace", "screenGlobe"].filter(id => H.up(id)); },
    // the vehicles screen, the way the menu button brings it (openPickerAnywhere: the game's)
    toVehicles() { L.api.clearStick(); L.api.setThrottle(false); L.api.skipScreens(); for (const id of ["screenMission", "screenRace", "screenGlobe"]) { const e = document.getElementById(id); if (e) e.classList.add("hiddenS"); } L.openPickerAnywhere(); H.step(2); return H.up("screenVehicle"); },
    // the centre of an element on the screen, scrolled into view first (the vehicles screen scrolls on a phone)
    at(sel) { const e = typeof sel === "string" ? document.querySelector(sel) : sel; if (!e) return null; e.scrollIntoView({ block: "center", inline: "center" }); const r = e.getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2), w: r.width, h: r.height }; },
    cards() { return [...document.querySelectorAll("#screenMission .missionCard")]; },
    keys() { return H.cards().map(c => c.dataset.m); },
    lit() { return H.cards().filter(c => c.classList.contains("sel")).map(c => c.dataset.m); },
    reg() { return typeof SHM_MISSIONS === "undefined" ? [] : Object.keys(SHM_MISSIONS); },
    store() { const o = {}; for (const k of ["lp.vehicle", "lp.dir", "lp.mission", "lp.start", "lp.lastMission"]) o[k] = localStorage.getItem(k); return o; },
    // a stub mission (harness only), with or without its card's picture; removed by unplant
    plant(key, card) {
      const s = { start: (m) => { m.step = "stub"; }, frame() {}, skip() {}, reset() {}, pose() {}, cam: () => 0, aft: () => false, dragMine: () => false, ensure: () => ({}), chase() {}, seat() {} };
      if (card) s.card = card;
      shmRegister(key, s);
      shmCards();
    },
    unplant(keys) { for (const k of keys) delete SHM_MISSIONS[k]; if (typeof shmCards === "function") shmCards(); },
    // a picture's pixels: its svg drawn to a 64x48 canvas (no text, no font: a picture or nothing)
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
    // the picture facts: an svg with drawn shapes, no text/title/desc, no label attribute, pixels painted
    async pictures() {
      const out = [];
      for (const c of H.cards()) {
        const svg = c.querySelector("svg"), shapes = svg ? svg.querySelectorAll("path,rect,circle,ellipse,polygon,polyline,line").length : 0;
        const words = svg ? svg.querySelectorAll("text,title,desc,foreignObject").length : 0;
        const labels = [c, ...c.querySelectorAll("*")].filter(e => e.hasAttribute("aria-label") || e.hasAttribute("title") || e.hasAttribute("alt")).length;
        const px = await H.pixels(c);
        const painted = px ? px.filter((v, i) => i % 4 === 3 && v > 40).length : 0;
        out.push({ key: c.dataset.m, shapes, words, labels, painted, px });
      }
      const diff = (a, b) => { if (!a || !b) return 0; let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) + Math.abs(a[i + 3] - b[i + 3]) > 60) n++; return n / (a.length / 4); };
      let minDiff = 1;
      for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) minDiff = Math.min(minDiff, diff(out[i].px, out[j].px));
      for (const o of out) delete o.px;
      return { cards: out, minDiff: +minDiff.toFixed(3), ok: out.length > 0 && out.every(o => o.shapes >= 3 && o.words === 0 && o.labels === 0 && o.painted >= 200) && (out.length < 2 || minDiff >= 0.08) };
    },
    // a shuttle flight from where he is: the throttle held through the count, then hands-off to the first frame of orbit
    toOrbit() {
      L.api.setThrottle(true);
      for (let i = 0; i < 12 * 140 && sh.phase !== "orbit"; i++) { if (sh.phase !== "pad" && sh.phase !== "count") L.api.setThrottle(false); L.update(1 / 12); }
      L.api.setThrottle(false);
      return { phase: sh.phase, key: sh.m ? sh.m.key : null };
    },
    flags() { const f = L.flags; return { spawns: f.shuttleSpawns || 0, begins: f.shmBegins || 0, rep: f.repositioned || 0, counts: f.shuttleCounts || 0, homes: f.shuttleHomes || 0, back: f.shuttleBackToPad || 0, orbits: f.shuttleOrbits || 0 }; },
    padNear() { const p = heavyPad(); let near = -1, bd = Infinity; for (let i = 0; i < AIRPORTS.length; i++) { const d = Math.hypot(p.x, p.z - AIRPORTS[i].cz); if (d < bd) { bd = d; near = i; } } return near; },
    walk() {
      const bad = [], tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      while (tw.nextNode()) { const n = tw.currentNode, p = n.parentElement && n.parentElement.tagName; if (p === "SCRIPT" || p === "STYLE") continue; const t = n.nodeValue.trim(); if (t && !/^[0-9]+$/.test(t)) bad.push(t.slice(0, 40)); }
      return bad;
    },
  };
}

module.exports = async function shuttlePickerChecks({ newPage, check, beat }) {
  beat = beat || (() => {});
  const ONLY = process.env.SP_ONLY ? process.env.SP_ONLY.split(",") : null;
  const resize = async (page, w, h) => { await page.setViewportSize({ width: w, height: h }); await page.evaluate(() => window.dispatchEvent(new Event("resize"))); };
  const ready = async (page) => {
    await page.evaluate(spInstall);
    await page.waitForFunction(() => { window.__lp.api.setVehicle("shuttle"); return modelState.shuttleOrbiter === "ready" && modelState.shuttleStack === "ready"; }, null, { timeout: 90000, polling: 250 }).catch(() => {});
    await page.evaluate(() => { window.__lp.api.setVehicle("prop"); window.__lp.api.spawnAt(0, 0); window.__lp.api.skipScreens(); });
  };
  // a real touch: CDP's touchStart and touchEnd at (x, y), hit-tested by the browser as his finger is
  const touchOf = async (page) => {
    const cdp = await page.context().newCDPSession(page);
    return async (p) => {
      if (!p) return false;
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: p.x, y: p.y, id: 1 }] });
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      return true;
    };
  };
  const at = (page, sel) => page.evaluate((sel) => window.__spH.at(sel), sel);
  const step = (page, n) => page.evaluate((n) => window.__spH.step(n), n);
  const FRESH = async (page) => page.evaluate(() => (TUNE.shuttle.mission.picker || {}).freshFrames || 0);
  const sec = async (label, fn) => { if (ONLY && !ONLY.includes(label)) return; try { await fn(); } catch (e) { check(`shuttle picker ${label}: the section ran to its checks`, false, String(e && e.stack || e).slice(0, 400)); } };

  const { page, errors } = await newPage(1024, 768);
  await ready(page);
  const touch = await touchOf(page);
  // he opens the mission screen as he does: the vehicles screen, the shuttle's card, by touch; then the frames pass
  const openMission = async (pg, tch, wait) => {
    await pg.evaluate(() => window.__spH.toVehicles());
    await tch(await at(pg, '.vehCard[data-v="shuttle"]'));
    if (wait !== false) await step(pg, (await FRESH(pg)) + 2);
    return pg.evaluate(() => ({ screens: window.__spH.screens(), key: state.vehicleKey }));
  };
  const pickCard = async (pg, tch, key) => tch(await at(pg, `#screenMission .missionCard[data-m="${key}"]`));

  // ---- SP1. the cards are the registry; each its own picture; a mission planted with no picture is found
  await sec("SP1", async () => {
    const opened = await openMission(page, touch);
    const r = await page.evaluate(async () => {
      const H = window.__spH, reg = H.reg(), keys = H.keys(), pics = await H.pictures();
      // planted: a mission with no picture -- the builder called again shows a card without one, and the facts see it
      let planted;
      try { H.plant("spNoPic", null); planted = { keys: H.keys(), pics: await H.pictures() }; } finally { H.unplant(["spNoPic"]); }
      return { reg, keys, pics, planted, after: H.keys(), screens: H.screens() };
    });
    console.log("PICKER CARDS\n  " + JSON.stringify({ opened, r }));
    // (v244, EDITED: the big flight's card follows the acts' -- it strings acts together and is no mission of its own)
    check("shuttle picker SP1: the shuttle's card, touched, opens the MISSION screen (not the direction screen) -- one card per registered mission, in the registry's order (" + JSON.stringify(r.reg) + "), then the big flight's card, and nothing else up",
      opened.screens.join() === "screenMission" && opened.key === "shuttle" && r.reg.length >= 2 && JSON.stringify(r.keys) === JSON.stringify(r.reg.concat(["big"])), JSON.stringify({ opened, keys: r.keys, reg: r.reg }));
    check("shuttle picker SP1: every card is a PICTURE -- an inline svg of at least three drawn shapes, painted (at least 200 of 3072 pixels), no <text>/<title>/<desc>, no label attribute -- and the pictures differ from each other (at least 8% of their pixels)",
      r.pics.ok, JSON.stringify(r.pics));
    check("shuttle picker SP1: a mission registered with NO picture is found -- the builder called again gives it a card, and the picture facts fail on it; unplanted, the cards are the registry again",
      r.planted.keys.includes("spNoPic") && !r.planted.pics.ok && JSON.stringify(r.after) === JSON.stringify(r.reg.concat(["big"])), JSON.stringify({ planted: r.planted.keys, ok: r.planted.pics.ok, after: r.after }));
    beat("SP1");
  });

  // ---- SP2. the tap rule: a double tap on the shuttle's card picks nothing; a fresh press after the frames does
  await sec("SP2", async () => {
    const out = [];
    for (const [w, h] of [[1024, 768], [820, 1180]]) {   // (2026-12-12, the parent: the phones cut; he plays on the iPad) -- portrait moved off the 390x844 phone
      await resize(page, w, h);
      const fresh = await FRESH(page);
      // the same spot twice, and the first mission card's centre, both inside the frames
      for (const where of ["same spot", "a mission card"]) {
        await page.evaluate(() => { window.__spH.toVehicles(); localStorage.removeItem("lp.mission"); if (typeof shm !== "undefined") shm.chosen = null; });
        const vp = await at(page, '.vehCard[data-v="shuttle"]');
        const f0 = await page.evaluate(() => window.__spH.flags());
        await touch(vp);
        const under = await page.evaluate((p) => { const e = document.elementFromPoint(p.x, p.y); const c = e && e.closest(".card"); return c ? (c.dataset.m || c.dataset.v || c.className) : (e ? e.id || e.tagName : null); }, vp);
        await step(page, 2);
        const second = where === "same spot" ? vp : await page.evaluate(() => { const c = window.__spH.cards()[0]; if (!c) return null; const r = c.getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }; });
        await touch(second);
        await step(page, 2);
        const mid = await page.evaluate((f0) => { const H = window.__spH, f = H.flags(); return { screens: H.screens(), chosen: typeof shm !== "undefined" ? shm.chosen : undefined, mem: localStorage.getItem("lp.mission"), rep: f.rep - f0.rep, spawns: f.spawns - f0.spawns }; }, f0);
        // now a fresh press, after the frames: it picks
        await step(page, fresh + 2);
        const card = await page.evaluate(() => { const c = window.__spH.cards()[0]; if (!c) return null; const r = c.getBoundingClientRect(); return { key: c.dataset.m, x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }; });
        await touch(card);
        await step(page, 2);
        const end = await page.evaluate((f0) => { const H = window.__spH, f = H.flags(); return { screens: H.screens(), chosen: typeof shm !== "undefined" ? shm.chosen : undefined, mem: localStorage.getItem("lp.mission"), rep: f.rep - f0.rep, spawns: f.spawns - f0.spawns }; }, f0);
        out.push({ vp: w + "x" + h, where, fresh, under, second: !!second, mid, card: card && card.key, end });
      }
    }
    await resize(page, 1024, 768);
    console.log("PICKER TAP RULE\n" + out.map(r => "  " + JSON.stringify(r)).join("\n"));
    check("shuttle picker SP2 (A6, HUD-6): the tap rule -- a second tap inside TUNE's frames after the shuttle's card opened the screen (on the same spot, and on a mission card's centre; landscape and portrait) picks NOTHING: the mission screen still up, nothing stored or chosen, no spawn; and a fresh press after the frames picks that card (stored, chosen, the screen down, a fresh stack)",
      out.length === 4 && out.every(r => r.fresh >= 6 && r.second && r.mid.screens.join() === "screenMission" && !r.mid.chosen && r.mid.mem === null && r.mid.rep === 0 && r.mid.spawns === 0 &&
        r.card && r.end.screens.length === 0 && r.end.chosen === r.card && r.end.mem === r.card && r.end.rep === 1 && r.end.spawns === 1), JSON.stringify(out));
    beat("SP2");
  });

  // ---- SP3. each card starts its own mission: store, choose, spawn; the origin computed from the pad
  await sec("SP3", async () => {
    const out = [];
    for (const [w, h] of [[1024, 768], [820, 1180]]) {   // (2026-12-12, the parent: the phones cut; he plays on the iPad) -- portrait moved off the 390x844 phone
      await resize(page, w, h);
      const keys = await page.evaluate(() => window.__spH.reg());
      for (const key of keys) {
        await page.evaluate(() => { localStorage.setItem("lp.start", "ldn"); });
        // the order the card does it in: spawnForTakeoff wrapped to read what was stored and chosen when it runs
        await page.evaluate(() => { const S = window.spawnForTakeoff; window.__spSeen = []; window.spawnForTakeoff = function (o, d) { window.__spSeen.push({ o, d, mem: localStorage.getItem("lp.mission"), chosen: typeof shm !== "undefined" ? shm.chosen : undefined, start: localStorage.getItem("lp.start") }); return S.apply(this, arguments); }; window.__spRestore = () => { window.spawnForTakeoff = S; }; });
        const opened = await openMission(page, touch);
        const f0 = await page.evaluate(() => window.__spH.flags());
        await pickCard(page, touch, key);
        await step(page, 2);
        const picked = await page.evaluate(([f0, key]) => {
          const H = window.__spH, f = H.flags(), seen = window.__spSeen.slice(); window.__spRestore();
          return { screens: H.screens(), seen, origin: state.originIdx, dir: state.dirIdx, near: H.padNear(), mem: localStorage.getItem("lp.mission"), start: localStorage.getItem("lp.start"),
                   phase: sh.phase, spawns: f.spawns - f0.spawns, key: state.vehicleKey, lit: H.lit() };
        }, [f0, key]);
        const flown = await page.evaluate((f0) => { const H = window.__spH, r = H.toOrbit(), f = H.flags(); return Object.assign(r, { begins: f.begins - f0.begins }); }, f0);
        out.push({ vp: w + "x" + h, key, opened: opened.screens, picked, flown });
      }
    }
    await resize(page, 1024, 768);
    // the origin is COMPUTED: the pad planted near New York, the card takes him to New York's pair
    const planted = await (async () => {
      const keep = await page.evaluate(() => { const k = { z: LSITE.z }; LSITE.z = 5200; return k; });
      const opened = await openMission(page, touch);
      const key = await page.evaluate(() => window.__spH.reg()[0]);
      await pickCard(page, touch, key);
      await step(page, 1);
      const r = await page.evaluate((keep) => { const near = window.__spH.padNear(), o = state.originIdx, d = state.dirIdx; LSITE.z = keep.z; window.__lp.api.setVehicle("prop"); window.__lp.api.spawnAt(0, 0); window.__lp.api.skipScreens(); return { near, origin: o, dir: d, nearAfter: window.__spH.padNear() }; }, keep);
      return Object.assign(r, { opened: opened.screens });
    })();
    console.log("PICKER EACH CARD\n" + out.map(r => "  " + JSON.stringify(r)).join("\n") + "\n  planted pad: " + JSON.stringify(planted));
    check("shuttle picker SP3: each card, touched, starts ITS mission -- for every registered mission, landscape and portrait: the screen down, his choice stored (lp.mission) and chosen BEFORE the one spawn (A1: store, choose, spawn), lp.start cleared, a fresh stack on the pad; flown hands-off, orbit begins with that card's mission",
      out.length >= 4 && out.every(r => r.opened.join() === "screenMission" && r.picked.screens.length === 0 && r.picked.seen.length === 1 && r.picked.seen[0] && r.picked.seen[0].mem === r.key && r.picked.seen[0].chosen === r.key &&
        r.picked.mem === r.key && r.picked.start === null && r.picked.phase === "pad" && r.picked.spawns === 1 && r.picked.key === "shuttle" && r.flown.phase === "orbit" && r.flown.key === r.key && r.flown.begins === 1), JSON.stringify(out));
    check("shuttle picker SP3 (A1): the origin the card spawns from is COMPUTED -- the airport nearest the launch pad, paired as spawnAtAirport pairs it (California, flying north, for the pad as built) -- never a literal: the pad planted near New York, the same card spawns at New York's pair",
      out.every(r => r.picked.origin === r.picked.near && r.picked.dir === (r.picked.near === 1 ? 1 : 0) && !!r.picked.seen[0] && r.picked.seen[0].o === r.picked.near) && out[0].picked.near === 1 &&
        planted.near === 0 && planted.origin === 0 && planted.dir === 0 && planted.nearAfter === 1, JSON.stringify(planted));
    beat("SP3");
  });

  // ---- SP4. the relaunch, by REAL page reloads with the storage kept (the harness's page wipes it on every load: what
  // the game had written is put back by an init script that runs after the wipe, as the iPad would have kept it)
  await sec("SP4", async () => {
    const reloadKept = async (pg) => {
      const saved = await pg.evaluate(() => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k); } return o; });
      const tag = "sp" + Date.now() + Math.random().toString(36).slice(2, 6);
      await pg.addInitScript(([saved, tag]) => { if (sessionStorage.getItem(tag)) return; sessionStorage.setItem(tag, "1"); for (const k in saved) localStorage.setItem(k, saved[k]); }, [saved, tag]);
      await pg.reload({ timeout: 120000 });
      await pg.waitForFunction(() => !!window.__lp, null, { timeout: 60000 });
      await pg.waitForFunction(() => !window.__lp.artReady || window.__lp.artReady(), null, { timeout: 60000 });
      // what the page shows as it comes up -- BEFORE the harness touches anything
      const first = await pg.evaluate(() => {
        const up = (id) => { const e = document.getElementById(id); return !!e && !e.classList.contains("hiddenS"); };
        return { screens: ["screenVehicle", "screenDir", "screenDest", "screenMission", "screenRace", "screenGlobe"].filter(up), key: state.vehicleKey,
                 lit: [...document.querySelectorAll(".vehCard.sel")].map(c => c.dataset.v), chosen: typeof shm !== "undefined" ? shm.chosen : undefined,
                 phase: typeof sh !== "undefined" ? sh.phase : null, padD: (() => { const p = heavyPad(); return p ? +Math.hypot(state.x - p.x, state.z - p.z).toFixed(0) : null; })(),
                 store: { v: localStorage.getItem("lp.vehicle"), m: localStorage.getItem("lp.mission"), d: localStorage.getItem("lp.dir"), last: localStorage.getItem("lp.lastMission") } };
      });
      await pg.evaluate(spInstall);
      await pg.waitForFunction(() => modelState.shuttleOrbiter === "ready" && modelState.shuttleStack === "ready", null, { timeout: 90000, polling: 250 }).catch(() => {});
      return { saved, first };
    };
    // he carries on: the shuttle's card (lit), the mission screen -- which card is lit -- and, for a flight, orbit
    const carryOn = async (pg, tch, fly) => {
      await tch(await at(pg, '.vehCard[data-v="shuttle"]'));
      await step(pg, (await FRESH(pg)) + 2);
      const scr = await pg.evaluate(() => ({ screens: window.__spH.screens(), lit: window.__spH.lit() }));
      if (!fly) return { scr };
      // the harness flies from the screen as if a card were not touched: the screen put away, his stored choice flown
      await pg.evaluate(() => window.__lp.api.skipScreens());
      await pg.evaluate(() => { for (const id of ["screenMission"]) { const e = document.getElementById(id); if (e) e.classList.add("hiddenS"); } });
      const f = await pg.evaluate(() => { window.__lp.api.setVehicle("shuttle"); shSpawn(); return window.__spH.toOrbit(); });
      return { scr, f };
    };
    const rows = {};
    // (a) shuttle + the dock chosen by the cards; a reload
    {
      const p = await newPage(1024, 768); await ready(p.page); const t = await touchOf(p.page);
      await openMission(p.page, t); await pickCard(p.page, t, "dock"); await step(p.page, 2);
      const r = await reloadKept(p.page); const t2 = await touchOf(p.page);
      rows.known = Object.assign(r, { on: await carryOn(p.page, t2, false) });
      // and he flies it: the card lit, touched after the frames
      await pickCard(p.page, t2, "dock"); await step(p.page, 2);
      rows.known.flown = await p.page.evaluate(() => window.__spH.toOrbit());
      // (r3) the reload made in the middle of a mission: the same again -- the dock under way in orbit, then a reload
      rows.mid = { before: await p.page.evaluate(() => { for (let i = 0; i < 60 * 5; i++) window.__lp.update(1 / 60); return { phase: sh.phase, m: sh.m ? sh.m.key + ":" + sh.m.step : null }; }) };
      const r2 = await reloadKept(p.page); const t3 = await touchOf(p.page);
      // nothing of a mission drawn or sounding: no mission on, none of its pieces shown, no voice of the game's playing
      rows.mid.after = await p.page.evaluate(() => {
        const shown = (o) => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return !!o; };
        const B = shm.built || {}, pieces = [];
        for (const k of Object.keys(B)) for (const n of Object.keys(B[k] || {})) { const o = B[k][n]; if (o && o.isObject3D && shown(o)) pieces.push(k + "." + n); }
        return { m: sh.m, pieces, audio: typeof audioCtx === "undefined" || !audioCtx ? "none" : audioCtx.state };
      });
      rows.mid = Object.assign(rows.mid, r2, { on: await carryOn(p.page, t3, false) });
      await p.page.close();
    }
    // (b) A3: an EMPTY store; his first pick ever is the shuttle and a mission (the satellite's sibling: the last card)
    {
      const p = await newPage(820, 1180); await ready(p.page); const t = await touchOf(p.page);
      const empty = await p.page.evaluate(() => localStorage.length === 0 || ["lp.vehicle", "lp.dir", "lp.mission"].every(k => localStorage.getItem(k) === null));
      await openMission(p.page, t);
      const last = await p.page.evaluate(() => { const k = window.__spH.reg(); return k[k.length - 1]; });
      await pickCard(p.page, t, last); await step(p.page, 2);
      const r = await reloadKept(p.page); const t2 = await touchOf(p.page);
      const f = await p.page.evaluate(() => { window.__lp.api.skipScreens(); return window.__spH.toOrbit(); });
      rows.first = Object.assign(r, { empty, last, f });
      await p.page.close();
    }
    // (c) the reload made while the mission screen was up: lp.vehicle written, no mission yet
    {
      const p = await newPage(820, 1180); await ready(p.page); const t = await touchOf(p.page);
      await openMission(p.page, t);
      const r = await reloadKept(p.page); const t2 = await touchOf(p.page);
      rows.screenUp = Object.assign(r, { on: await carryOn(p.page, t2, true) });
      await p.page.close();
    }
    // (d) an unknown key (a mission renamed or removed later), and v237's lp.lastMission left lying in the store
    {
      const p = await newPage(1024, 768); await ready(p.page); const t = await touchOf(p.page);
      await p.page.evaluate(() => { localStorage.setItem("lp.vehicle", "shuttle"); localStorage.setItem("lp.mission", "spGoneMission"); localStorage.setItem("lp.lastMission", "dock"); localStorage.setItem("lp.dir", "0"); });
      const r = await reloadKept(p.page); const t2 = await touchOf(p.page);
      rows.unknown = Object.assign(r, { after: await p.page.evaluate(() => ({ last: localStorage.getItem("lp.lastMission") })), on: await carryOn(p.page, t2, true) });
      await p.page.close();
    }
    // (e) on the same page: the way home, then the fresh start it makes -- his mission again, with no picker; and the
    // menu, then the shuttle's card: his card lit
    {
      await page.evaluate(() => { localStorage.clear(); if (typeof shm !== "undefined") shm.chosen = null; });
      await openMission(page, touch); await pickCard(page, touch, "dock"); await step(page, 2);
      const r = await page.evaluate(() => {
        const L = window.__lp, H = window.__spH, f0 = H.flags();
        const a = H.toOrbit();
        shHome();
        for (let i = 0; i < 60 * 400 && (H.flags().back === f0.back); i++) L.update(1 / 60);
        const back = { back: H.flags().back - f0.back, phase: sh.phase, screens: H.screens() };
        const b = H.toOrbit();
        return { a, back, b };
      });
      const menu = await openMission(page, touch);
      const lit = await page.evaluate(() => window.__spH.lit());
      rows.home = Object.assign(r, { menu: menu.screens, lit });
      await page.evaluate(() => window.__lp.api.skipScreens());
      await page.evaluate(() => { const e = document.getElementById("screenMission"); if (e) e.classList.add("hiddenS"); });
    }
    console.log("PICKER RELAUNCH\n" + Object.entries(rows).map(([k, v]) => "  " + k + ": " + JSON.stringify(v)).join("\n"));
    const vehOnly = (f) => f.screens.join() === "screenVehicle";
    check("shuttle picker SP4 (A2): a REAL reload with his shuttle and the dock stored comes up on the VEHICLES screen, the mission screen hidden, the shuttle restored on its pad (a fresh stack) with its card lit and his mission chosen; he carries on -- the shuttle's card shows his mission's card lit, and touched it flies the dock",
      vehOnly(rows.known.first) && rows.known.first.key === "shuttle" && rows.known.first.lit.join() === "shuttle" && rows.known.first.chosen === "dock" && rows.known.first.phase === "pad" && rows.known.first.padD < 30 &&
        rows.known.on.scr.screens.join() === "screenMission" && rows.known.on.scr.lit.join() === "dock" && rows.known.flown.key === "dock", JSON.stringify(rows.known));
    check("shuttle picker SP4 (r3): a reload made IN THE MIDDLE OF A MISSION (the dock under way in orbit) opens on the vehicles, the mission screen hidden, the shuttle's card lit and the shuttle back on its pad with the dock chosen; nothing of a mission on, drawn or sounding; his mission's card lit when he reaches the screen",
      !!rows.mid && rows.mid.before.phase === "orbit" && /^dock:/.test(rows.mid.before.m || "") && vehOnly(rows.mid.first) && rows.mid.first.key === "shuttle" && rows.mid.first.lit.join() === "shuttle" &&
        rows.mid.first.chosen === "dock" && rows.mid.first.phase === "pad" && rows.mid.first.padD < 30 && rows.mid.after.m === null && rows.mid.after.pieces.length === 0 && rows.mid.after.audio !== "running" &&
        rows.mid.on.scr.screens.join() === "screenMission" && rows.mid.on.scr.lit.join() === "dock", JSON.stringify(rows.mid));
    check("shuttle picker SP4 (A3): from an EMPTY store, a first-ever pick of the shuttle and a mission (no direction ever stored), a reload brings back the SHUTTLE on its pad -- its vehicle card lit, the vehicles screen up -- and the mission flown in orbit is the one he picked",
      rows.first.empty && rows.first.first.store.d === null && vehOnly(rows.first.first) && rows.first.first.key === "shuttle" && rows.first.first.lit.join() === "shuttle" && rows.first.first.phase === "pad" && rows.first.first.padD < 30 &&
        rows.first.first.chosen === rows.first.last && rows.first.f.phase === "orbit" && rows.first.f.key === rows.first.last, JSON.stringify(rows.first));
    check("shuttle picker SP4 (A2): a reload made while the mission screen was up (his shuttle stored, no mission yet) comes up on the vehicles, the mission screen hidden; the shuttle's card then shows NO card lit; a flight with no choice flies the named default (the first registered mission), never a broken one",
      vehOnly(rows.screenUp.first) && rows.screenUp.first.store.m === null && rows.screenUp.first.chosen === null && rows.screenUp.on.scr.screens.join() === "screenMission" && rows.screenUp.on.scr.lit.length === 0 &&
        rows.screenUp.on.f.phase === "orbit" && rows.screenUp.on.f.key === "satellite", JSON.stringify(rows.screenUp));
    check("shuttle picker SP4 (A2, A4): an UNKNOWN stored mission (renamed or removed) comes up on the vehicles, the mission screen hidden, nothing chosen; the shuttle's card shows NO card lit; a flight flies the named default; and v237's lp.lastMission (its last DRAWN mission, not his choice) is removed, never read as a choice",
      vehOnly(rows.unknown.first) && rows.unknown.first.chosen === null && rows.unknown.first.store.last === null && rows.unknown.after.last === null && rows.unknown.on.scr.screens.join() === "screenMission" && rows.unknown.on.scr.lit.length === 0 &&
        rows.unknown.on.f.phase === "orbit" && rows.unknown.on.f.key === "satellite", JSON.stringify(rows.unknown));
    check("shuttle picker SP4: the way home and the fresh start it makes (the pad, no picker) fly his mission again; the menu, then the shuttle's card, shows his mission's card lit",
      rows.home.a.key === "dock" && rows.home.back.back === 1 && rows.home.back.phase === "pad" && rows.home.back.screens.length === 0 && rows.home.b.key === "dock" &&
        rows.home.menu.join() === "screenMission" && rows.home.lit.join() === "dock", JSON.stringify(rows.home));
    beat("SP4");
  });

  // ---- SP5. the mission screen is a menu; left as the direction screen is; every path that closes screens closes it
  await sec("SP5", async () => {
    const out = [];
    for (const [w, h] of [[1024, 768], [820, 1180]]) {   // (2026-12-12, the parent: the phones cut; he plays on the iPad) -- portrait moved off the 390x844 phone
      await resize(page, w, h);
      // from the plane on its runway: the shuttle's card -- behind the cards he is applyVehicle'd, not spawned
      await page.evaluate(() => { window.__lp.api.setVehicle("prop"); window.__lp.api.spawnAt(0, 0); window.__lp.api.skipScreens(); });
      const f0 = await page.evaluate(() => window.__spH.flags());
      const opened = await openMission(page, touch);
      const r = await page.evaluate((f0) => {
        const L = window.__lp, H = window.__spH;
        const menu = L.menuOpen();
        el.throttleBtn.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true, pointerId: 9 }));
        L.api.setThrottle(true); H.step(150); L.api.setThrottle(false);
        el.throttleBtn.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, cancelable: true, pointerId: 9 }));
        const f = H.flags();
        return { menu, counts: f.counts - f0.counts, rep: f.rep - f0.rep, spawns: f.spawns - f0.spawns, key: state.vehicleKey, phase: sh.phase };
      }, f0);
      // (round 2) LEFT AS THE DIRECTION SCREEN IS: for the mission screen and the plane's direction screen alike, what a
      // finger can touch on it -- every button inside it, and what is hit on a 12 x 12 grid over the whole screen (anything
      // that is not the screen itself or one of its cards is a way out the other has not)
      const touchable = async (which) => page.evaluate((which) => {
        const H = window.__spH, scr = document.getElementById(which);
        const inside = [...scr.querySelectorAll("button, [role=button], a")].map(b => b.className);
        const other = new Set();
        for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) {
          const e = document.elementFromPoint((i + 0.5) * innerWidth / 12, (j + 0.5) * innerHeight / 12);
          if (!e || e === scr) continue;
          const c = e.closest(".card"); if (c && scr.contains(c)) continue;
          other.add(e.id || e.className || e.tagName);
        }
        return { inside, other: [...other] };
      }, which);
      const mTouch = await touchable("screenMission");
      // opened by mistake: the only way out is a card, then the menu button -- to the vehicles
      const mistake = await (async () => {
        await pickCard(page, touch, (await page.evaluate(() => window.__spH.reg()))[0]); await step(page, 30);
        const after = await page.evaluate(() => ({ screens: window.__spH.screens(), key: state.vehicleKey, phase: sh.phase }));
        await touch(await at(page, "#menuBtn")); await step(page, 2);
        return Object.assign(after, { menu: await page.evaluate(() => window.__spH.screens()) });
      })();
      // the plane's direction screen, the same questions
      await page.evaluate(() => { window.__spH.toVehicles(); });
      await touch(await at(page, '.vehCard[data-v="prop"]')); await step(page, 2);
      const dTouch = await touchable("screenDir");
      const dMistake = await (async () => {
        await touch(await at(page, '.dirCard[data-d="0"]')); await step(page, 30);
        const after = await page.evaluate(() => ({ screens: window.__spH.screens(), key: state.vehicleKey }));
        await touch(await at(page, "#menuBtn")); await step(page, 2);
        return Object.assign(after, { menu: await page.evaluate(() => window.__spH.screens()) });
      })();
      const after = { mTouch, dTouch, mistake, dMistake };
      out.push({ vp: w + "x" + h, opened: opened.screens, r, after });
    }
    await resize(page, 1024, 768);
    // every path that puts screens away puts this one away too
    const paths = await page.evaluate(() => {
      const L = window.__lp, H = window.__spH, res = {};
      const openIt = () => { H.toVehicles(); const e = document.getElementById("screenMission"); el.screenVehicle.classList.add("hiddenS"); if (!e) return false; e.classList.remove("hiddenS"); return L.menuOpen(); };
      res.opened = [];
      res.skip = (res.opened.push(openIt()), L.api.skipScreens(), H.up("screenMission"));
      // openPicker (the old picker button): only when parked -- the prop on its runway is
      L.api.setVehicle("prop"); L.api.spawnAt(0, 0); res.opened.push(openIt()); L.openPicker(); res.openPicker = { mission: H.up("screenMission"), vehicles: H.up("screenVehicle") };
      // dad mode's way in and out (its own screens)
      res.opened.push(openIt()); if (typeof dadEnter === "function") { dadEnter("canyon"); res.dadIn = H.up("screenMission"); dadExit(); res.dadOut = { mission: H.up("screenMission"), vehicles: H.up("screenVehicle") }; }
      // the relaunch's own restore
      res.opened.push(openIt()); L.lpRestoreChoice(); res.restore = { mission: H.up("screenMission") };
      L.api.skipScreens(); { const e = document.getElementById("screenMission"); if (e) e.classList.add("hiddenS"); }
      L.api.setVehicle("prop"); L.api.spawnAt(0, 0);
      return res;
    });
    console.log("PICKER A MENU\n" + out.map(r => "  " + JSON.stringify(r)).join("\n") + "\n  paths: " + JSON.stringify(paths));
    check("shuttle picker SP5 (A5): with the mission screen up (landscape and portrait), menuOpen() is true and a held throttle -- the button pressed and held 2.5 s -- starts no count (flags.shuttleCounts delta 0); behind it he is the shuttle applyVehicle'd and NOT spawned (no fresh start, no stack)",
      out.length === 2 && out.every(r => r.opened.join() === "screenMission" && r.r.menu && r.r.counts === 0 && r.r.rep === 0 && r.r.spawns === 0 && r.r.key === "shuttle"), JSON.stringify(out.map(r => r.r)));
    check("shuttle picker SP5 (round 2: no way back -- the mission screen is left as the direction screen is): on both, landscape and portrait, the only controls inside are its cards, and what else a finger can reach over it (a 12 x 12 grid) is exactly what it reaches over the direction screen; opened by MISTAKE the answer is the plane's -- a card (he is on the pad, the screens down), then the menu button, and he is on the vehicles",
      out.length === 2 && out.every(r => { const a = r.after; return a.mTouch.inside.length >= 2 && a.mTouch.inside.every(c => /missionCard/.test(c)) && JSON.stringify(a.mTouch.other.slice().sort()) === JSON.stringify(a.dTouch.other.slice().sort()) &&
        a.dTouch.inside.length === 3 && a.dTouch.inside.every(c => /dirCard/.test(c)) &&   // (v253) the plane's place screen: New York, California, London
        a.mistake.screens.length === 0 && a.mistake.key === "shuttle" && a.mistake.phase === "pad" && a.mistake.menu.join() === "screenVehicle" &&
        a.dMistake.screens.length === 0 && a.dMistake.key === "prop" && a.dMistake.menu.join() === "screenVehicle"; }), JSON.stringify(out.map(r => ({ vp: r.vp, after: r.after }))));
    check("shuttle picker SP5 (A5): every path that puts the card screens away puts the mission screen away -- skipScreens, the picker button (openPicker), dad mode's way in and out, the relaunch's restore",
      paths.opened.length === 4 && paths.opened.every(o => o === true) && paths.skip === false && paths.openPicker.mission === false && paths.openPicker.vehicles && paths.dadIn === false && paths.dadOut.mission === false && paths.dadOut.vehicles && paths.restore.mission === false, JSON.stringify(paths));
    beat("SP5");
  });

  // ---- SP6. the layout: six iPad viewports (the phones cut 2026-12-12), the registered count and planted three and four; and the slots
  await sec("SP6", async () => {
    const VPS = [[820, 1180], [1180, 820], [1024, 768], [768, 1024], [1280, 800], [800, 1280]];   // (2026-12-12, the parent: the phones cut; he plays on the iPad)
    const PIC = '<svg viewBox="0 0 220 160"><circle cx="60" cy="60" r="40" fill="#ffd23e"/><rect x="120" y="70" width="70" height="50" fill="#2b4fb0"/><path d="M20 150 L200 140" stroke="#57a344" stroke-width="8"/></svg>';
    const out = [];
    // (v244, EDITED: the big flight's card makes six -- planted one more makes seven, the most the screen lays out
    // (index.html); the planted eight of the old [0, 1, 2] is gone with it)
    for (const n of [0, 1]) {
      await page.evaluate(([n, PIC]) => { const H = window.__spH; H.unplant(["spPlantA", "spPlantB"]); if (n >= 1) H.plant("spPlantA", PIC); if (n >= 2) H.plant("spPlantB", PIC.replace("#ffd23e", "#e0483e")); }, [n, PIC]);
      for (const [w, h] of VPS) {
        await resize(page, w, h);
        await openMission(page, touch);
        out.push(await page.evaluate(([w, h]) => {
          const L = window.__lp, H = window.__spH, scr = document.getElementById("screenMission");
          const R = (e) => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; };
          const cards = H.cards().map(R), all = cards;
          // the rows: cards grouped by their top; even (no two rows differing by more than one card) and centred
          const rows = {}; for (const r of cards) { const k = Math.round(r.t); (rows[k] = rows[k] || []).push(r); }
          const rowN = Object.values(rows).map(a => a.length), centred = Object.values(rows).every(a => { const l = Math.min(...a.map(r => r.l)), r2 = Math.max(...a.map(r => r.r)); return Math.abs(l - (innerWidth - r2)) <= 2; });
          const inside = all.every(r => r.l >= 0 && r.t >= 0 && r.r <= innerWidth + 0.5 && r.b <= innerHeight + 0.5);
          let overlap = 0; for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) { const a = all[i], b = all[j]; if (a.l < b.r - 0.5 && a.r > b.l + 0.5 && a.t < b.b - 0.5 && a.b > b.t + 0.5) overlap++; }
          // as big as the direction cards at this screen: the dir card's own size, measured on the same page
          const dc = document.querySelector(".dirCard"), ds = document.getElementById("screenDir"); ds.classList.remove("hiddenS"); scr.classList.add("hiddenS");
          const dr = R(dc); ds.classList.add("hiddenS"); scr.classList.remove("hiddenS");
          const minW = Math.min(...cards.map(r => r.w)), minH = Math.min(...cards.map(r => r.h));
          const clashes = L.btnSlotClashes ? L.btnSlotClashes() : null, obs = L.btnObstructions ? L.btnObstructions() : null;
          return { vp: w + "x" + h, n: cards.length, inside, overlap, scroll: scr.scrollHeight - scr.clientHeight, scrollW: scr.scrollWidth - scr.clientWidth, minW: Math.round(minW), minH: Math.round(minH),
                   dir: [Math.round(dr.w), Math.round(dr.h)], rowN, centred, clashes: clashes ? clashes.length : null, obs: obs ? obs.length : null };
        }, [w, h]));
      }
    }
    await page.evaluate(() => window.__spH.unplant(["spPlantA", "spPlantB"]));
    await resize(page, 1024, 768);
    await page.evaluate(() => { window.__lp.api.skipScreens(); const e = document.getElementById("screenMission"); if (e) e.classList.add("hiddenS"); });
    console.log("PICKER LAYOUT\n" + out.map(r => "  " + JSON.stringify(r)).join("\n"));
    check("shuttle picker SP6 (A6; round 2: no tile): every mission card WHOLLY on the screen, no scroll, no two overlapping, the rows even (no two differing by more than one card) and centred -- at 820x1180, 1024x768 and 1280x800, both ways up, with six and seven cards",
      out.length === 12 && out.every(r => r.inside && r.overlap === 0 && r.scroll <= 0 && r.scrollW <= 0 && Math.max(...r.rowN) - Math.min(...r.rowN) <= 1 && r.centred) && JSON.stringify([...new Set(out.map(r => r.n))].sort()) === "[6,7]", JSON.stringify(out));
    // (v241, EDITED: a third card, the telescope -- the registered count is three, planted four and five; the counts
    // above moved from [2,3,4]) and the three laid out evenly: one row of three on every iPad screen, both ways up
    // (v242, EDITED: a fourth card, the rescue -- the registered count is four, planted five and six, the counts above
    // moved from [3,4,5]; the four laid out as the four always were: two rows of two, centred)
    // (v243, EDITED: a fifth card, the jetpack ride -- the registered count is five, planted six and seven, the counts
    // above moved from [4,5,6]; the five laid out as five always were (index.html): three over two, centred)
    // (v244, EDITED: the big flight's card, a sixth -- the six laid out as six always were (index.html): three over three)
    check("shuttle picker SP6 (v244): the six mission cards (the five acts and the big flight) in TWO rows, three over three, centred, on every iPad viewport both ways up",
      out.filter(r => r.n === 6).length === 6 && out.filter(r => r.n === 6).every(r => r.rowN.length === 2 && r.rowN.join() === "3,3" && r.centred && r.inside), JSON.stringify(out.filter(r => r.n === 6).map(r => [r.vp, r.rowN, r.minW, r.centred])));
    // (2026-12-12, the parent's cuts) "the mission cards as big as the direction cards, to the pixel" is cut (cuts_done.md)
    check("shuttle picker SP6: with the mission screen up, btnSlotClashes() and btnObstructions() are empty on every viewport",
      out.every(r => r.clashes === 0 && r.obs === 0), JSON.stringify(out.map(r => [r.vp, r.n, r.clashes, r.obs])));
    beat("SP6");
  });

  // ---- SP7. no text on the mission screen, both ways up; a planted word is found
  await sec("SP7", async () => {
    const out = [];
    for (const [w, h] of [[1180, 820], [820, 1180]]) {   // (2026-12-12, the parent: the phones cut; he plays on the iPad)
      await resize(page, w, h);
      const o = await openMission(page, touch);
      out.push(await page.evaluate(([w, h, o]) => {
        const H = window.__spH, bad = H.walk();
        const c = H.cards()[0], t = document.createTextNode("Station");
        if (c) c.appendChild(t);
        const planted = H.walk(); if (c) c.removeChild(t);
        return { vp: w + "x" + h, screens: o.screens, bad, planted, after: H.walk() };
      }, [w, h, o]));
    }
    await resize(page, 1024, 768);
    await page.evaluate(() => { window.__lp.api.skipScreens(); const e = document.getElementById("screenMission"); if (e) e.classList.add("hiddenS"); });
    check("shuttle picker SP7: zero text with the mission screen up (landscape and portrait; the same walk as the harness's audit) -- and a word planted on a card IS found by it",
      out.every(r => r.screens.join() === "screenMission" && r.bad.length === 0 && r.planted.includes("Station") && r.after.length === 0), JSON.stringify(out));
    beat("SP7");
  });

  // ---- SP8. the shuttle shows no direction screen; every other vehicle still does, and the plane's direction screen and
  // the rocket's destination screen are v237's to the byte -- read AFTER a visit to the mission screen on this page
  await sec("SP8", async () => {
    await openMission(page, touch);
    await page.evaluate(() => window.__lp.api.skipScreens());
    const r = await page.evaluate(async () => {
      const L = window.__lp, H = window.__spH;
      const hash = async (s) => { const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)); return [...new Uint8Array(d)].map(x => x.toString(16).padStart(2, "0")).join("").slice(0, 16); };
      const tap = (e) => { for (const t of ["pointerdown", "pointerup"]) e.dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, pointerId: 3, clientX: 0, clientY: 0 })); };
      const per = [];
      for (const c of document.querySelectorAll(".vehCard")) {
        if (c.classList.contains("hiddenS")) continue;
        H.toVehicles(); localStorage.removeItem("lp.start");
        tap(c); H.step(1);
        per.push({ v: c.dataset.v, screens: H.screens(), places: typeof vehPlaces === "function" ? vehPlaces(c.dataset.v).length : 2, rocket: !!TUNE.vehicles[c.dataset.v].rocket });
      }
      H.toVehicles(); tap(document.querySelector('.vehCard[data-v="prop"]'));
      const dir = await hash(document.getElementById("screenDir").outerHTML);
      H.toVehicles(); tap(document.querySelector('.vehCard[data-v="rocket"]'));
      document.querySelector('.dirCard[data-d="0"]').dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true, pointerId: 3 }));
      const dest = await hash(document.getElementById("screenDest").outerHTML);
      L.api.skipScreens(); L.api.setVehicle("prop"); L.api.spawnAt(0, 0);
      return { per, dir, dest };
    });
    console.log("PICKER OTHER SCREENS\n  " + JSON.stringify(r));
    // (v253) the direction screen is the place screen: a vehicle with one place has none (a rocket goes on to its destinations)
    check("shuttle picker SP8: the shuttle's card opens the mission screen and never the place screen; every other vehicle's card opens the place screen (and nothing else) -- or, with one place (v253), no screen (a rocket: its destinations)",
      r.per.length > 10 && r.per.every(p => p.v === "shuttle" ? p.screens.join() === "screenMission" : p.places >= 2 ? p.screens.join() === "screenDir" : p.screens.join() === (p.rocket ? "screenDest" : "")), JSON.stringify(r.per));
    check("shuttle picker SP8: after a visit to the mission screen on the same page, the plane's place screen is v253's byte-for-byte (" + V253_DIR + ") and the rocket's destination screen v237's (" + V237_DEST + ")",
      r.dir === V253_DIR && r.dest === V237_DEST, JSON.stringify({ dir: r.dir, dest: r.dest }));
    beat("SP8");
  });

  // ---- SP9. (A8) THE HOME RUNWAY, a CHARACTERISATION: v237 already takes him to the airport nearest the pad from every
  // input he can give (evidence/v238/a8-measure-v237.txt), so shPickRunway is left alone and pinned here
  await sec("SP9", async () => {
    const out = [];
    const keys = await page.evaluate(() => window.__spH.reg());
    // (round 2) after the dock's payoff he is docked and the dock holds the ship's look (shmDragMine: v237's, untouched) -- a
    // yaw cannot be reached there, so its row is "after the payoff" with the look as it is held; the satellite's keeps +70
    // (v239, EDITED: the satellite rebuilt long) his drag never turns the ship during the satellite (the brief's default) and
    // the look is given back at its payoff, so its yaw rows are taken AFTER the payoff (reached by the harness's staging
    // door, shmSatStage, and the booster held to its go: the hands-off whole is ~10 min) and a sixth row is mid-mission,
    // the look held at 0 under a full drag
    // (v240, EDITED: the dock rebuilt as an act on the kit -- its drag never turns the ship either, the look given back at
    // its end: its rows are the satellite's, its payoff reached by its own staging door, shmDockStage, and the undock held)
    const ROWS = (key) => ["none", "after the payoff, yaw+70", "after the payoff, yaw-70", "lean-left", "lean-right", "mid-mission (the look held)"];
    for (const key of keys) for (const c of ROWS(key)) {
      await openMission(page, touch); await pickCard(page, touch, key); await step(page, 1);
      out.push(await page.evaluate(([key, c]) => {
        const L = window.__lp, H = window.__spH, S = L.state, f0 = H.flags();
        L.api.setThrottle(true);
        for (let i = 0; i < 60 * 140 && sh.phase !== "orbit"; i++) {
          if (sh.phase !== "pad" && sh.phase !== "count") L.api.setThrottle(false);
          if (c.startsWith("lean") && sh.phase === "climb") L.api.setStick(c === "lean-left" ? -1 : 1, 0);
          L.update(1 / 60);
        }
        L.api.clearStick();
        const orbit = sh.phase === "orbit", m = sh.m ? sh.m.key : null;
        if (c.startsWith("after") && key === "satellite" && sh.m && sh.m.key === "satellite") {
          shmSatStage(10, 0); for (let i = 0; i < 30; i++) L.update(1 / 60);
          const t = sh.m.k.rows[9].targets(sh.m)[0]; L.api.setTouch(t.x / innerWidth * 2 - 1, 1 - t.y / innerHeight * 2);
          for (let i = 0; i < 60 * 8 && !sh.m.given; i++) L.update(1 / 60); L.api.clearStick(); for (let i = 0; i < 60; i++) L.update(1 / 60);
        } else if (c.startsWith("after") && key === "dock" && sh.m && sh.m.key === "dock") {
          shmDockStage(12); for (let i = 0; i < 30; i++) L.update(1 / 60);
          L.api.setTouch(0, -0.2);
          for (let i = 0; i < 60 * 12 && !sh.m.given; i++) L.update(1 / 60); L.api.clearStick(); for (let i = 0; i < 60; i++) L.update(1 / 60);
        } else if (c.startsWith("after") && key === "telescope" && sh.m && sh.m.key === "telescope") {
          // (v241, EDITED: the telescope, a third act on the kit -- its rows the dock's, its payoff reached by its own
          // staging door, shmTelStage, and the release held)
          // (v242, EDITED: its payoff is now the gallery, step 11 -- four taps on the picture, each a touch put down on
          // the gallery's target and lifted)
          shmTelStage(11); for (let i = 0; i < 60; i++) L.update(1 / 60);
          for (let n = 0; n < 4 && !sh.m.given; n++) {
            const t = shmTelRows[10].targets(sh.m)[0]; L.state.startX = t.x; L.state.startY = t.y; L.api.setTouch(t.x / innerWidth * 2 - 1, 1 - t.y / innerHeight * 2);
            for (let i = 0; i < 3; i++) L.update(1 / 60); L.api.clearStick(); for (let i = 0; i < 20; i++) L.update(1 / 60);
          }
          for (let i = 0; i < 60 * 4 && !sh.m.given; i++) L.update(1 / 60); for (let i = 0; i < 60; i++) L.update(1 / 60);
        } else if (c.startsWith("after") && key === "rescue" && sh.m && sh.m.key === "rescue") {
          // (v242, EDITED: the rescue, a fourth act on the kit -- its rows the telescope's, its payoff reached by its own
          // staging door, shmResStage, at its last step on the boost ending: the flame held)
          shmResStage(SHR_STEPS.length, "boost"); for (let i = 0; i < 30; i++) L.update(1 / 60);
          L.api.setTouch(0, -0.2);
          for (let i = 0; i < 60 * 12 && !sh.m.given; i++) L.update(1 / 60); L.api.clearStick(); for (let i = 0; i < 60; i++) L.update(1 / 60);
        } else if (c.startsWith("after") && key === "jetride" && sh.m && sh.m.key === "jetride") {
          // (v243, EDITED: the jetpack ride, a fifth act on the kit -- its payoff reached by its own staging door,
          // shmJetStage, at its last step: one tap on the glint at the Earth's edge, put down on its target and lifted)
          shmJetStage(shmJetRows.length); for (let i = 0; i < 60; i++) L.update(1 / 60);
          // (v266) the tap is put down once the glint is IN THE PICTURE (the act's camera brings it there): put down on a
          // point three screens off the edge, as this row was, the tap only landed while that point held still to a pixel
          let onAt = -1; for (let i = 0; i < 60 * 20; i++) { const q = shmJetRows[shmJetRows.length - 1].targets(sh.m)[0]; if (q && !q.off && q.x > 20 && q.x < innerWidth - 20 && q.y > 20 && q.y < innerHeight - 20) { onAt = i; break; } L.update(1 / 60); }
          const t = shmJetRows[shmJetRows.length - 1].targets(sh.m)[0]; L.state.startX = t.x; L.state.startY = t.y; L.api.setTouch(t.x / innerWidth * 2 - 1, 1 - t.y / innerHeight * 2);
          window.__spDbg = { onAt, t: [Math.round(t.x), Math.round(t.y), !!t.off, +(t.r || 0).toFixed(1)], far: shmCamFar(sh.m, SHJ.cam.settle), doors: shmJetDoors(sh.m), step: sh.m.step, sunBase: !!sh.m.sunBase, cam: [camera.near, camera.far], w: shmJetSunW(sh.m, SHJ.sunrise.glintEl, SHJ.sunrise.dist, new THREE.Vector3()).toArray().map(Math.round), cp: camera.position.toArray().map(Math.round), cd: camera.getWorldDirection(new THREE.Vector3()).toArray().map(v => +v.toFixed(2)), shP: sh.P.toArray().map(Math.round), delta: +sh.m.sunBase.delta.toFixed(3), dir: sh.m.sunBase.dir.toArray().map(v => +v.toFixed(2)), bcam: sh.m.sunBase.cam.toArray().map(Math.round), earth: sh.built.earth.position.toArray().map(Math.round), es: sh.built.earth.scale.x, fov: camera.fov, asp: +camera.aspect.toFixed(2), isNew: LOOK.isNew, phase: typeof lookState !== "undefined" ? lookState.phase : null, fe: L.frameErrors || 0 };
          for (let i = 0; i < 3; i++) L.update(1 / 60); L.api.clearStick();
          let w8 = 0; for (; w8 < 60 * 20 && !sh.m.given; w8++) L.update(1 / 60); for (let i = 0; i < 60; i++) L.update(1 / 60);
          window.__spDbg.waited = w8; window.__spDbg.given = !!sh.m.given; window.__spDbg.step2 = sh.m.step; window.__spDbg.sun = !!sh.m.sun;
        } else if (c.startsWith("after")) { const p0 = L.flags.shmPayoffs || 0; for (let i = 0; i < 60 * 90 && (L.flags.shmPayoffs || 0) === p0; i++) L.update(1 / 60); for (let i = 0; i < 60; i++) L.update(1 / 60); }
        if (c.startsWith("mid-mission")) { for (let i = 0; i < 60 * 4; i++) { L.api.setStick(-1, 0); L.update(1 / 60); } L.api.clearStick(); }
        if (c.includes("yaw")) { const s = c.includes("+") ? -1 : 1; for (let i = 0; i < 60 * 4; i++) { L.api.setStick(s, 0); L.update(1 / 60); } L.api.clearStick(); }
        const yaw = +sh.look.yaw.toFixed(1), near = H.padNear();
        shHome();
        const idx = sh.w ? sh.w.idx : null, dz = sh.w ? sh.w.dz : null;
        return { key, c, m, orbit, yaw, near, idx, dz, homes: H.flags().homes - f0.homes, dbg: key === "jetride" && c.includes("+70") ? window.__spDbg : undefined };
      }, [key, c]));
    }
    await page.evaluate(() => { window.__lp.api.setVehicle("prop"); window.__lp.api.spawnAt(0, 0); window.__lp.api.skipScreens(); });
    console.log("PICKER HOME RUNWAY (a characterisation)\n" + out.map(r => "  " + JSON.stringify(r)).join("\n"));
    check("shuttle picker SP9 (A8, a CHARACTERISATION of v237's shPickRunway, left alone; v239, EDITED: the satellite's yaw rows after its payoff, its sixth row mid-mission with the look held): from each mission begun by its card -- hands-off, at look yaw +70 and -70 (each row's yaw REACHED, round 2), after a full lean each way in the climb, and after the payoff (the satellite's at +70; the dock's docked, its look held) -- orbit reached with that mission, the house pressed (flags.shuttleHomes +1), and the way home goes to the airport nearest the launch pad, computed from the pad's position (California), arriving from its north end",
      out.length === keys.length * 6 && out.every(r => r.orbit && r.m === r.key && r.homes === 1 && r.near === 1 && r.idx === r.near && r.dz === -1 &&
        (r.c.includes("yaw+70") ? r.yaw >= 69 : r.c.includes("yaw-70") ? r.yaw <= -69 : r.c.includes("held") ? Math.abs(r.yaw) < 1 : true)), JSON.stringify(out));
    beat("SP9");
  });

  // ---- SP10. (round 2) the tap rule SHOWS; a slow double tap; a double tap on a mission card; a storage that refuses
  // writes; the harness's shared shuttle helpers spawn him as the card does
  await sec("SP10", async () => {
    const look = () => page.evaluate(() => { const scr = document.getElementById("screenMission"), c = window.__spH.cards()[0]; const cs = c ? getComputedStyle(c) : null;
      return { ago: frameCount - missionScreenAt, dim: scr.classList.contains("notReady"), op: cs ? +(+cs.opacity).toFixed(2) : null, filter: cs ? cs.filter : null }; });
    // (a) dimmed for exactly the tap rule's frames, full from the frame a press acts -- both ways up
    const states = [];
    for (const [w, h] of [[1024, 768], [820, 1180]]) {   // (2026-12-12, the parent: the phones cut; he plays on the iPad) -- portrait moved off the 390x844 phone
      await resize(page, w, h);
      const fresh = await FRESH(page);
      await openMission(page, touch, false);
      const seq = [];
      for (let k = 0; k <= fresh + 3; k++) { seq.push(await look()); await step(page, 1); }
      states.push({ vp: w + "x" + h, fresh, seq });
    }
    // (b) a SLOW double tap on the shuttle's card ("tap ... tap", the second after the cards are full): whatever lies
    // under his finger then -- a mission card, full, picked as any fresh press picks it; or no card, nothing
    const slow = [];
    for (const [w, h] of [[1024, 768], [820, 1180]]) {   // (2026-12-12, the parent: the phones cut; he plays on the iPad) -- portrait moved off the 390x844 phone
      await resize(page, w, h);
      const fresh = await FRESH(page);
      await page.evaluate(() => { window.__spH.toVehicles(); localStorage.removeItem("lp.mission"); shm.chosen = null; });
      const vp = await at(page, '.vehCard[data-v="shuttle"]');
      const f0 = await page.evaluate(() => window.__spH.flags());
      await touch(vp); await step(page, fresh + 6);
      const before = await page.evaluate((p) => { const e = document.elementFromPoint(p.x, p.y), c = e && e.closest(".missionCard"); return { under: c ? c.dataset.m : (e ? e.id || e.tagName : null), dim: document.getElementById("screenMission").classList.contains("notReady") }; }, vp);
      await touch(vp); await step(page, 2);
      const r = await page.evaluate((f0) => { const H = window.__spH, f = H.flags(); return { screens: H.screens(), chosen: shm.chosen, spawns: f.spawns - f0.spawns }; }, f0);
      slow.push({ vp: w + "x" + h, before, r });
      await page.evaluate(() => window.__lp.api.skipScreens());
    }
    await resize(page, 1024, 768);
    // (c) a double tap on a mission card: the first press picks it; the second lands on the game behind, after the screen
    // went down -- one spawn, his card, no count started, nothing thrown
    const dbl = await (async () => {
      await openMission(page, touch);
      const f0 = await page.evaluate(() => window.__spH.flags());
      const p = await at(page, '#screenMission .missionCard[data-m="dock"]');
      await touch(p); await step(page, 3); await touch(p); await step(page, 30);
      return page.evaluate(([f0, p]) => { const H = window.__spH, f = H.flags(), e = document.elementFromPoint(p.x, p.y);
        return { screens: H.screens(), chosen: shm.chosen, spawns: f.spawns - f0.spawns, counts: f.counts - f0.counts, phase: sh.phase, under: e ? e.id || e.tagName : null }; }, [f0, p]);
    })();
    // (d) a storage that refuses every write (a private tab, a full disk): the card still chooses, the flight flies it
    const refused = await (async () => {
      await page.evaluate(() => { window.__spSet = Storage.prototype.setItem; Storage.prototype.setItem = function () { throw new Error("QuotaExceededError (planted)"); }; });
      let r;
      try {
        await openMission(page, touch);
        const f0 = await page.evaluate(() => window.__spH.flags());
        // (r3) (c) left "dock" chosen and stored: the OTHER card here, so a refused write cannot pass for a choice
        r = await page.evaluate(() => ({ mem0: localStorage.getItem("lp.mission"), chosen0: shm.chosen }));
        await pickCard(page, touch, "satellite"); await step(page, 2);
        r = Object.assign(r, await page.evaluate((f0) => { const H = window.__spH, f = H.flags(), o = { screens: H.screens(), chosen: shm.chosen, spawns: f.spawns - f0.spawns, mem: localStorage.getItem("lp.mission"), phase: sh.phase };
          o.flown = H.toOrbit().key; return o; }, f0));
      } finally { await page.evaluate(() => { Storage.prototype.setItem = window.__spSet; }); }
      return r;
    })();
    // (e) the harness's shared shuttle flights (shuttle_checks' __shb.toOrbit, shuttle_mission_checks' __shmH.toOrbit) start
    // him where the card does: origin, direction and destination as a card leaves them
    const helpers = await (async () => {
      await openMission(page, touch); await pickCard(page, touch, "satellite"); await step(page, 2);
      const card = await page.evaluate(() => ({ o: state.originIdx, d: state.dirIdx, dest: state.destIdx }));
      await page.evaluate(require("./shuttle_checks.js").shbInstall);
      await page.evaluate(require("./shuttle_mission_checks.js").shmInstall);
      await page.evaluate(() => { window.__lp.api.setVehicle("prop"); window.__lp.api.spawnAt(0, 0); window.__lp.api.skipScreens(); });
      const shb = await page.evaluate(() => { window.__shb.toOrbit({ chase: true }); return { o: state.originIdx, d: state.dirIdx, dest: state.destIdx, phase: sh.phase }; });
      await page.evaluate(() => { window.__lp.api.setVehicle("prop"); window.__lp.api.spawnAt(0, 0); window.__lp.api.skipScreens(); });
      const shmh = await page.evaluate(() => { window.__shmH.toOrbit({ chase: true }); return { o: state.originIdx, d: state.dirIdx, dest: state.destIdx, phase: sh.phase }; });
      await page.evaluate(() => { window.__lp.api.setVehicle("prop"); window.__lp.api.spawnAt(0, 0); window.__lp.api.skipScreens(); });
      return { card, shb, shmh };
    })();
    console.log("PICKER ROUND 2\n  states: " + JSON.stringify(states) + "\n  slow: " + JSON.stringify(slow) + "\n  double on a card: " + JSON.stringify(dbl) + "\n  storage refused: " + JSON.stringify(refused) + "\n  helpers: " + JSON.stringify(helpers));
    check("shuttle picker SP10 (round 2): the tap rule SHOWS -- for the tap rule's frames after the screen opens (counted in frames) the cards are dimmed (notReady, opacity under 0.5), and from the frame a press would act they are full (opacity 1, no notReady): never dim when a press acts, never full when it does not -- landscape and portrait",
      states.length === 2 && states.every(r => r.fresh >= 6 && r.seq.length === r.fresh + 4 && r.seq.every(x => x.ago < r.fresh ? (x.dim && x.op < 0.5) : (!x.dim && x.op === 1))), JSON.stringify(states));
    check("shuttle picker SP10 (round 2): a SLOW double tap on the shuttle's card (the second tap after the cards are full) picks only what is visibly under his finger -- a full mission card is picked as any fresh press is (stored, the screen down, one spawn); no card there, nothing happens",
      slow.length === 2 && slow.every(r => !r.before.dim && (SHM_KEYS_OK(r.before.under) ? (r.r.chosen === r.before.under && r.r.screens.length === 0 && r.r.spawns === 1) : (r.r.chosen === null && r.r.screens.join() === "screenMission" && r.r.spawns === 0))), JSON.stringify(slow));
    check("shuttle picker SP10 (round 2): a double tap on a mission card -- one spawn, his card chosen, the screens down, no count started, on the pad, nothing thrown",
      dbl.screens.length === 0 && dbl.chosen === "dock" && dbl.spawns === 1 && dbl.counts === 0 && dbl.phase === "pad", JSON.stringify(dbl));
    check("shuttle picker SP10 (round 2): with a storage that refuses every write (the dock stored before), the satellite's card still chooses the satellite (in memory) while lp.mission still reads the dock (the write really refused), the screen goes down, one spawn, and the flight flies the satellite -- nothing thrown",
      !!refused && refused.mem0 === "dock" && refused.chosen0 === "dock" && refused.chosen === "satellite" && refused.mem === "dock" && refused.screens.length === 0 && refused.spawns === 1 && refused.flown === "satellite", JSON.stringify(refused));
    check("shuttle picker SP10 (round 2): the harness's shared shuttle flights (shuttle_checks' toOrbit, shuttle_mission_checks' toOrbit) start him where a mission card does -- origin, direction and destination as the card leaves them (" + JSON.stringify(helpers.card) + ")",
      ["shb", "shmh"].every(k => helpers[k].o === helpers.card.o && helpers[k].d === helpers.card.d && helpers[k].dest === helpers.card.dest && helpers[k].phase === "orbit") && helpers.card.o === 1, JSON.stringify(helpers));
    beat("SP10");
  });

  check("shuttle picker: no page errors", errors.length === 0, JSON.stringify(errors.slice(0, 5)));
  await page.close();
};
module.exports.spInstall = spInstall;
