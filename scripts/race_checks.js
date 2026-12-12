"use strict";
// ---------------------------------------------------------------------------
// THE RACE (v164). Portrait, iPad and phone.
//
//   a. the track is data and it closes: track 1's sections end where they start,
//      facing the way they started, at the length its numbers say; it stands on
//      dry, open ground, clear of every road and both cities, and is in the world
//      from the start (grandstands solid as buildings are);
//   b. the way in: the chequered flag is up in every car he can drive and in
//      nothing else; tapped (a real touch, hit-tested), it opens the track picker
//      -- one big card and the way back, no text -- and the picker of vehicles is
//      untouched; the card puts him on the grid in the SAME car;
//   c. the field: five opponents, each a different car from the game and none of
//      them his, machines only; the start: three lamps come on red one a second
//      with the numerals 3-2-1, then green, and nobody moves before it;
//   d. a race, finger down and straight: three laps (the lights fill), a real
//      finishing order (every place 1..6 once, in the order they crossed), the
//      podium in that order, again and back up -- and no bang, no stuck;
//   e. FAIR FOR EVERY CAR: alone on the track, the same finger takes the SUV, the
//      Cybertruck, the Corvette (booster held) and the monster truck (burst held)
//      round in the same time -- the car is how it looks, not how fast it goes;
//  e2. THE SAME RULES WHATEVER HE DRIVES: a lifting finger, a light pull, the pad's
//      catch and the field (skill by grid slot) the same in all four (v164 review);
//   f. a shove, never a bang: driven into a car, and held hard into the barrier,
//      he is shoved, keeps going, never explodes, never stops;
//   g. a pad he aims at: hit, he is pushed past his speed;
//   h. the buttons: no two in a slot and nothing over them, at every phase;
//      zero text on the screen at the grid, mid-race and at the podium;
//   i. the ways out: EXIT puts him back where he was, in the same car, driving
//      the world (the flag back up); the menu from a race opens on the VEHICLES
//      and the race is gone; again is a fresh grid;
//   j. a noisy race per car (race_drive.js's hand): finished, no bang, no stuck;
//   k. (v188) a finger in a race is never eaten: anywhere on the picture, both seats, both ways up, it steers.
//
// Alone: node scripts/run_module.js race_checks
// ---------------------------------------------------------------------------
const { oneRace } = require("./race_drive");
const { fastSkip } = require("./harness_tiers.js");

module.exports = async function raceChecks({ newPage, check }) {
  const J = x => JSON.stringify(x);
  // a real tap, through the browser's touch input (hit-tested, as his finger is)
  const tapper = async (page) => {
    const cdp = await page.context().newCDPSession(page);
    return async (x, y) => {
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, id: 1 }] });
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    };
  };
  for (const [w, h] of [[820, 1180], [390, 844]]) {
    const tag = `${w}x${h}`;
    const { page } = await newPage(w, h);
    const tap = await tapper(page);
    await page.waitForFunction(() => window.__lp && window.__lp.race && window.__lp.race.built, null, { timeout: 60000 }).catch(() => {});

    // ---- (C2) rcAt ANSWERS INTO THE CALLER'S OWN SCRATCH: every call in the game's scripts (as served: a mutant copy's
    // own) passes its `out` -- before v231 it answered in one shared object, and a caller holding one answer while asking
    // for another read the second in both (Q-1: London's rivals' inside line; Q-2: the tunnel's skirt)
    if (w === 820) {
      const src = await page.evaluate(async () => {
        const html = await (await fetch("index.html")).text(), files = [...html.matchAll(/<script src="(js\/[^"]+\.js)"/g)].map(m => m[1]);
        // (Q-38 a) it reads the scratch's NAME, not a comma: every call's second argument must be a scratch made
        // by rcAtQ() at load -- a bare identifier declared `X = rcAtQ()`, or `Q.<key>` of rcTnQ -- and each scratch
        // is used at ONE call site; an object literal, an expression or a call spanning lines is not a scratch
        const calls = [], bad = [], made = new Set(), tnKeys = new Set(), loose = [], use = {};
        const ID = /^[A-Za-z_$][\w$]*$/;
        for (const f of files) {
          const lines = (await (await fetch(f)).text()).split("\n");
          lines.forEach((line, i) => {
            const code = line.replace(/\/\/.*$/, ""), at = `${f}:${i + 1}`;
            // where the scratches are made: only on a top-level `const` line, so once, at load
            if (/(?<![\w$.])rcAtQ\(\)/.test(code) && !/function\s+rcAtQ\(/.test(code)) {
              if (!/^const\s/.test(code)) loose.push(at);
              for (const m of code.matchAll(/([A-Za-z_$][\w$]*)\s*=\s*rcAtQ\(\)/g)) made.add(m[1]);
              if (/^const\s+rcTnQ\s*=/.test(code)) for (const m of code.matchAll(/([A-Za-z_$][\w$]*)\s*:\s*rcAtQ\(\)/g)) tnKeys.add(m[1]);
            }
            for (const m of code.matchAll(/(?<![\w$.])rcAt\(/g)) {
              if (/function\s+$/.test(code.slice(0, m.index))) continue;
              let depth = 1, j = m.index + m[0].length, comma = -1;
              for (; j < code.length && depth > 0; j++) { const c = code[j]; if ("([{".includes(c)) depth++; else if (")]}".includes(c)) depth--; else if (c === "," && depth === 1 && comma < 0) comma = j; }
              const arg = comma < 0 || depth > 0 ? null : code.slice(comma + 1, j - 1).trim();
              calls.push({ at, arg });
            }
          });
        }
        for (const c of calls) {
          const tn = c.arg && /^Q\.([A-Za-z_$][\w$]*)$/.exec(c.arg);
          const ok = !!c.arg && (tn ? tnKeys.has(tn[1]) : ID.test(c.arg) && made.has(c.arg));
          if (!ok) bad.push(`${c.at} (${c.arg === null ? "no scratch" : c.arg})`);
          if (c.arg) (use[c.arg] = use[c.arg] || []).push(c.at);
        }
        const shared = Object.entries(use).filter(([k, v]) => v.length > 1).map(([k, v]) => `${k} at ${v.join(" & ")}`);
        // (Q-38 d) the tunnel's held answer: rcBuildTunnel asks rcAt(sM, Q.mid) once and reads all it needs from it on
        // that same line -- Q.mid is at one site (above), so nothing can write it between the answer and the read
        const rs = (await (await fetch("js/race.js")).text()).split("\n"), t0 = rs.findIndex(l => /^function rcBuildTunnel\(/.test(l));
        let t1 = t0 + 1; while (t1 < rs.length && !/^}/.test(rs[t1])) t1++;
        const q0Lines = rs.slice(t0, t1).map((l, k) => [t0 + k + 1, l.replace(/\/\/.*$/, "")]).filter(([n, l]) => /(?<![\w$.])q0(?![\w$])/.test(l)).map(([n]) => n);
        return { calls: calls.length, scratches: made.size + tnKeys.size, bad, shared, loose, sharedOut: typeof rcAtOut !== "undefined", tunnelQ0: { found: t0 >= 0, lines: q0Lines } };
      });
      check(`race (C2, Q-38 d): the tunnel's held answer (rcBuildTunnel's q0 from Q.mid) is read only on the line that asks for it (${src.tunnelQ0.lines.length} line), so no other call can write it while it is held`,
        src.tunnelQ0.found && src.tunnelQ0.lines.length === 1, J(src.tunnelQ0));
      check(`race (C2, Q-38 a): every rcAt call in the game names its own scratch -- ${src.calls} calls, each's second argument a scratch made once at load by rcAtQ() (${src.scratches} made, all on top-level const lines${src.loose.length ? "; made elsewhere: " + src.loose.join(", ") : ""}); ${src.bad.length} not a made scratch${src.bad.length ? " (" + src.bad.join(", ") + ")" : ""}; ${src.shared.length} used at more than one call site${src.shared.length ? " (" + src.shared.join("; ") + ")" : ""}; and no shared answer object is left (rcAtOut)`,
        src.calls > 20 && src.bad.length === 0 && src.shared.length === 0 && src.loose.length === 0 && !src.sharedOut, J(src));
    }

    if (w === 820) {
    // ---- e4 (first, on a fresh page: what the earlier tests leave behind on the Corvette
    // hid the fault). his car on the deck: the lowest point of the body he can SEE, in every car
    // (a box of everything took in the Corvette's hidden SUV body and floated it)
    // (the bodies loaded first: the fallback has no hidden parts, so it never floated)
    await page.waitForFunction(() => { const s = window.__lp.modelState; return s && ["car", "cybertruck", "corvette"].every(k => s[k] && s[k] !== "loading"); }, null, { timeout: 120000 }).catch(() => {});
    const e4 = await page.evaluate(() => {
      const L = window.__lp, R = L.race, st = L.state, T = window.THREE, out = {};
      for (const v of ["car", "cybertruck", "corvette", "monster"]) {
        L.api.setVehicle(v); L.api.spawnAt(0, 0); L.api.skipScreens(); L.api.setView(true); for (let i = 0; i < 20; i++) L.update(1 / 60);
        L.rcStartRace("oval");
        for (let i = 0; i < 30; i++) { st.touching = true; st.ctrlBank = 0; st.ctrlPitch = 0; L.update(1 / 60); }
        const m = L.vehicleModel, b = new T.Box3(), g = new T.Box3(), q = {};
        m.updateMatrixWorld(true);
        m.traverse(o => {
          if (!o.isMesh || !o.geometry) return;
          for (let p = o; p && p !== m; p = p.parent) if (!p.visible) return;
          if (o.material && (o.material.visible === false || o.material.blending === T.AdditiveBlending)) return;
          o.geometry.boundingBox || o.geometry.computeBoundingBox();
          b.union(g.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld));
        });
        L.rcPoint(R.him.s, R.him.lat, q);
        out[v] = +(b.min.y - q.y).toFixed(2);
        // (the Corvette's tail pipes: dark, in a row they read as characters on a plate)
        if (v === "corvette") { out.pipes = []; m.traverse(o => { if (o.isMesh && o.material && o.material.name === "pipe") out.pipes.push(o.material.color.getHex()); }); }
        L.raceReset();
      }
      L.api.setVehicle("car"); L.api.spawnAt(0, 0); L.api.skipScreens();
      out.models = JSON.stringify(L.modelState && { car: L.modelState.car, corvette: L.modelState.corvette });
      return out;
    });
    check(`race ${tag}: his car stands on the deck in every car -- the lowest point of the body he sees, over the deck under it ${J(e4)} m`,
      [e4.car, e4.cybertruck, e4.corvette, e4.monster].every(d => Math.abs(d) < 0.25));
    check(`race ${tag}: the Corvette's tail pipes are the palette's slate, not bright steel in a row like characters on a plate ${J(e4.pipes)}`,
      e4.pipes && e4.pipes.length > 0 && e4.pipes.every(c => c === 0x3c4350));

    }
    // ---- a. the track
    if (w === 820) {
      const a = await page.evaluate(() => {
        const L = window.__lp, R = L.race, T = R.track;
        if (!T) return { none: true };
        let wet = 0, nearRoad = Infinity, inCity = 0;
        for (let i = 0; i < T.n; i += 5) {
          const q = T.S[i];
          for (const lat of [-L.RC.width / 2, 0, L.RC.width / 2]) {
            const x = q.x + q.lx * lat, z = q.z + q.lz * lat;
            if (L.terrainEff(x, z) < L.seaLevelAt(x, z)) wet++;
            const n = L.hwyNearest(x, z); nearRoad = Math.min(nearRoad, Math.abs(n.lateral));
            for (const k of Object.keys(L.streets.cities)) { const b = L.streets.cities[k].data.bounds; if (x > b[0] - 100 && x < b[2] + 100 && z > b[1] - 100 && z < b[3] + 100) inCity++; }
          }
        }
        let stands = 0;
        L.forEachSolid(b => { if (L.solidKind(b) === "building" && R.standsG && b.mesh && b.mesh.parent === R.standsG) stands++; });
        const def = L.RC.tracks[0];
        let want = 0; for (const sc of def.sections) want += sc.type === "turn" ? Math.abs(sc.angle) * Math.PI / 180 * sc.radius : sc.type === "loop" ? 2 * Math.PI * sc.radius : sc.type === "sbend" ? ((sc) => { let l = 0; for (let i = 0; i < 200; i++) { const t = (i + 0.5) / 200; l += Math.hypot(sc.len / 200, sc.shift * 6 * t * (1 - t) / 200); } return l; })(sc) : sc.len;   // (v193: a loop is its circle; an S its curve)   // (what its numbers say)
        return { len: +T.len.toFixed(1), want: +want.toFixed(1), gap: +T.gap.toFixed(3), turn: +T.turn.toFixed(4), sections: def.sections.map(s => s.type), wet, nearRoad: Math.round(nearRoad), inCity, stands,
                 venue: !!(R.venue && R.venue.parent), gantry: !!(R.gantry && R.gantry.parent), podium: !!(R.podiumG && R.podiumG.parent) };
      });
      check(`race ${tag}: track 1 is typed sections laid end to end, and it closes -- it ends ${a.gap} m from where it starts, turned ${a.turn} rad, ${a.len} m round (its numbers say ${a.want}; v173 made it longer) ${J(a)}`,
        !a.none && a.gap < 0.5 && a.turn < 0.01 && Math.abs(a.len - a.want) < 1 && a.len > 4000);
      check(`race ${tag}: it stands in the world from the start -- deck, gantry, podium and grandstands (${a.stands} solid as buildings), on dry ground, ${a.nearRoad} m from the motorway at its nearest, outside both cities ${J(a)}`,
        a.venue && a.gantry && a.podium && a.stands >= 4 && a.wet === 0 && a.nearRoad > 120 && a.inCity === 0);
    }

    // ---- b. the flag: up in every car he drives, and in nothing else
    const b = await page.evaluate(() => {
      const L = window.__lp, st = L.state, out = {};
      L.noRender = true; L.api.skipScreens();
      for (const v of ["car", "cybertruck", "corvette", "monster", "prop", "helicopter", "speedboat", "rocket", "sled", "crane", "fighter"]) {
        L.api.setVehicle(v); L.api.spawnAt(0, 0); L.api.skipScreens();
        for (let i = 0; i < 20; i++) L.update(1 / 60);
        out[v] = !document.getElementById("raceBtn").classList.contains("hidden");
      }
      L.api.setVehicle("car"); L.api.spawnAt(0, 0); L.api.skipScreens();
      for (let i = 0; i < 30; i++) L.update(1 / 60);
      return out;
    });
    // (2026-12-12, the parent: cut on the phone, the 820x1180 twin stays)
    if (w !== 390) check(`race ${tag}: the chequered flag is up in every car he can drive and in nothing else ${J(b)}`,
      b.car && b.cybertruck && b.corvette && b.monster && !b.prop && !b.helicopter && !b.speedboat && !b.rocket && !b.sled && !b.crane && !b.fighter);

    // a real touch on the flag: it opens the track picker
    const fr = await page.evaluate(() => { const r = document.getElementById("raceBtn").getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
    await tap(fr.x, fr.y);
    const L_tracks = await page.evaluate(() => window.__lp.RC.tracks.map(t => t.id));
    const pk = await page.evaluate(() => {
      const L = window.__lp, s = document.getElementById("screenRace");
      const cards = [...s.querySelectorAll(".card")].filter(c => getComputedStyle(c).display !== "none");
      const text = s.innerText.trim();
      const r = cards[0] && cards[0].getBoundingClientRect();
      return { open: !s.classList.contains("hiddenS"), menu: L.menuOpen ? L.menuOpen() : null, cards: cards.map(c => c.dataset.track), text,
               vehiclesHidden: document.getElementById("screenVehicle").classList.contains("hiddenS"), card: r && { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width } };
    });
    check(`race ${tag}: tapped, the flag opens the track picker -- a big card for every track and the way back, no text -- and the vehicles' picker stays shut ${J(pk)}`,
      pk.open && pk.cards.length === L_tracks.length + 1 && pk.cards.slice(0, -1).join() === L_tracks.join() && pk.cards[pk.cards.length - 1] === "back" && pk.text === "" && pk.vehiclesHidden && pk.card.w >= 200);
    await tap(pk.card.x, pk.card.y);

    // ---- c. the grid, the field, the lamps
    const c = await page.evaluate(() => {
      const L = window.__lp, R = L.race, st = L.state, out = { on: L.raceOn(), kind: L.vehKind(), key: st.vehicleKey, phase: R.phase, keys: R.racers.map(r => r.key) };
      const moved = () => R.racers.some(r => Math.abs(r.v) > 0.01);
      const reds = [], nums = new Set();
      let movedEarly = false;
      for (let i = 0; i < 60 * 6 && R.phase === "grid"; i++) {
        st.touching = true; st.ctrlBank = 0; st.ctrlPitch = 0.8;
        L.update(1 / 60);
        const lit = R.lights.filter(m => m.material.color.getHex() === L.TUNE.palette.red).length;
        if (reds[reds.length - 1] !== lit) reds.push(lit);
        const t = document.getElementById("bigNum").textContent; if (t) nums.add(t);
        if (R.phase === "grid" && moved()) movedEarly = true;
      }
      out.reds = reds; out.nums = [...nums]; out.movedEarly = movedEarly; out.go = R.phase;
      out.green = R.lights.every(m => m.material.color.getHex() === L.TUNE.palette.green);
      for (let i = 0; i < 60; i++) { st.touching = true; st.ctrlBank = 0; st.ctrlPitch = 0; L.update(1 / 60); }
      out.rolling = R.racers.filter(r => r.v > 3).length;
      return out;
    });
    const opp = c.keys.slice(1);
    // (2026-12-12, the parent: cut on the phone, the 820x1180 twin stays)
    if (w !== 390) check(`race ${tag}: the card puts him on the grid in the same car, with five to race him, each a different car from the game and none of them his ${J(c)}`,
      c.on && c.kind === "race" && c.key === "car" && c.keys[0] === "car" && opp.length === 5 && new Set(opp).size === 5 && !opp.includes("car"));
    // (2026-12-12, the parent: cut on the phone, the 820x1180 twin stays)
    if (w !== 390) check(`race ${tag}: the start -- the gantry's three lamps come on red one at a time with 3-2-1, then all green, and nobody moves before it ${J({ reds: c.reds, nums: c.nums, movedEarly: c.movedEarly, green: c.green, rolling: c.rolling })}`,
      J(c.reds) === J([0, 1, 2, 3, 0]) && J(c.nums.slice().sort()) === J(["1", "2", "3"]) && !c.movedEarly && c.go === "race" && c.green && c.rolling === 6);

    // ---- h. buttons and text, mid-race
    const mid = await page.evaluate(() => {
      const L = window.__lp, st = L.state;
      for (let i = 0; i < 60 * 8; i++) { st.touching = true; st.ctrlBank = 0; st.ctrlPitch = 0; L.update(1 / 60); }
      const bad = [];
      const walk = (n) => {
        if (n.nodeType === 3) { const t = n.textContent.trim(); if (t && !/^[0-9]+$/.test(t)) bad.push(t.slice(0, 24)); return; }
        if (n.nodeType !== 1 || n.tagName === "TITLE" || n.tagName === "SCRIPT" || n.tagName === "STYLE") return;
        if (getComputedStyle(n).display === "none") return;
        for (const c of n.childNodes) walk(c);
      };
      walk(document.body);
      const vis = id => !document.getElementById(id).classList.contains("hidden");
      return { text: bad, clashes: L.btnSlotClashes(), obstructed: L.btnObstructions(), exit: vis("raceExitBtn"), flag: vis("raceBtn"), horn: vis("hornBtn"),
               hud: !document.getElementById("raceHud").classList.contains("hidden"), lights: document.querySelectorAll("#raceHud .raceLaps i").length,
               strip: document.querySelectorAll("#raceHud .racePos b").length, himRinged: document.querySelectorAll("#raceHud .racePos b.him").length };
    });
    check(`race ${tag}: mid-race -- three lap lights and the six cars in order at the top (his ringed), EXIT up, no flag, no horn; no two buttons in a slot, nothing over one, no text ${J(mid)}`,
      mid.hud && mid.lights === 3 && mid.strip === 6 && mid.himRinged === 1 && mid.exit && !mid.flag && !mid.horn && mid.text.length === 0 && mid.clashes.length === 0 && mid.obstructed.length === 0);

    // ---- d. the rest of it, finger down and straight
    const d = await page.evaluate(() => {
      const L = window.__lp, R = L.race, st = L.state, bangs0 = L.flags.carCrashes || 0;
      let exploded = 0, laps = [], lastLaps = 0;
      for (let i = 0; i < 60 * 900 && R.phase !== "podium"; i++) {
        st.touching = true; st.ctrlBank = 0; st.ctrlPitch = 0; L.update(1 / 60);
        if (st.exploding) exploded++;
        const lit = document.querySelectorAll("#raceHud .raceLaps i.done").length;
        if (lit !== lastLaps) { laps.push(lit); lastLaps = lit; }
      }
      const order = R.order.map(r => r.key + ":" + r.place);
      const places = R.order.map(r => r.place);
      const times = R.order.map(r => r.finishT);
      const inOrder = times.every((t, i) => i === 0 || t >= times[i - 1] - 1e-6);
      for (let i = 0; i < 60 * 4; i++) { st.touching = false; L.update(1 / 60); }
      const P = R.podium;
      const vis = id => !document.getElementById(id).classList.contains("hidden");
      return { phase: R.phase, laps, order, places, inOrder, top: P && P.top.map(r => r.key), him: R.him.place, won: P && P.won,
               trophy: R.trophy.visible, again: vis("raceAgainBtn"), back: vis("raceBackBtn"), exit: vis("raceExitBtn"),
               clashes: L.btnSlotClashes(), obstructed: L.btnObstructions(), bangs: (L.flags.carCrashes || 0) - bangs0, exploded, stuck: R.stuck };
    });
    check(`race ${tag}: finger down and straight -- three laps (the lights fill ${J(d.laps)}), a real finishing order (${d.order.join(" ")}), and the podium in it: ${J(d.top)}; he came ${d.him}; again and back up, EXIT gone; no bang, never stuck ${J(d)}`,
      d.phase === "podium" && J(d.laps) === J([1, 2, 3]) && J(d.places) === J([1, 2, 3, 4, 5, 6]) && d.inOrder && d.top && d.top.length === 3 &&
      d.top.join() === d.order.slice(0, 3).map(s => s.split(":")[0]).join() && d.again && d.back && !d.exit && d.trophy === !!d.won &&
      d.clashes.length === 0 && d.obstructed.length === 0 && d.bangs === 0 && d.exploded === 0 && d.stuck === 0);

    // ---- i. again: a fresh grid; then EXIT: back where he was
    const i = await page.evaluate(() => {
      const L = window.__lp, R = L.race, st = L.state;
      L.raceAgain();
      const again = { phase: R.phase, racers: R.racers.length, laps: R.him.lapsDone, trophy: R.trophy.visible };
      const sv = Object.assign({}, R.saved);
      L.raceExit();
      for (let i = 0; i < 30; i++) { st.touching = false; L.update(1 / 60); }
      const out = { again, on: L.raceOn(), kind: L.vehKind(), key: st.vehicleKey, d: Math.round(Math.hypot(st.x - sv.x, st.z - sv.z)), flag: !document.getElementById("raceBtn").classList.contains("hidden"),
                    hud: document.getElementById("raceHud").classList.contains("hidden"), opponents: L.scene.children.filter(o => o.userData && o.userData.rcRacer).length };
      // and the car drives on, in the world
      for (let i = 0; i < 60 * 3; i++) { st.touching = true; st.ctrlBank = 0; st.ctrlPitch = 0; L.update(1 / 60); }
      out.drives = +st.speed.toFixed(1); out.bang = st.exploding;
      // the menu from inside a race opens on the vehicles, and the race is gone
      L.rcStartRace("oval");
      for (let i = 0; i < 10; i++) L.update(1 / 60);
      document.getElementById("menuBtn").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
      out.menu = { vehicles: !document.getElementById("screenVehicle").classList.contains("hiddenS"), race: L.raceOn(), raceScreen: !document.getElementById("screenRace").classList.contains("hiddenS") };
      L.api.skipScreens(); L.api.setVehicle("car"); L.api.spawnAt(0, 0); L.api.skipScreens();
      return out;
    });
    check(`race ${tag}: again is a fresh grid; EXIT puts him back where he was (${i.d} m off), in the same car, driving the world, the flag back up; the menu from a race opens on the vehicles and the race is gone ${J(i)}`,
      i.again.phase === "grid" && i.again.racers === 6 && i.again.laps === 0 && !i.again.trophy && !i.on && i.kind === "car" && i.key === "car" && i.d < 2 && i.flag && i.hud &&
      i.drives > 5 && !i.bang && i.menu.vehicles && !i.menu.race && !i.menu.raceScreen);

    if (w !== 820) continue;   // the rest is about the race, not the screen

    // ---- e. fair for every car: alone on the track, the same finger, the same time
    const e = await page.evaluate(() => {
      const L = window.__lp, R = L.race, st = L.state, out = {};
      for (const [v, pull] of [["car", 0], ["car", 0.8], ["cybertruck", 0.8], ["corvette", 0.8], ["monster", 0.8]]) {
        L.api.setVehicle(v); L.api.spawnAt(0, 0); L.api.skipScreens(); for (let i = 0; i < 10; i++) L.update(1 / 60);
        L.rcStartRace("oval");
        // alone: the others taken off the track before the lamps
        for (const r of R.racers) if (!r.isHim) L.scene.remove(r.mesh);
        R.racers = [R.him];
        let t = 0;
        for (let i = 0; i < 60 * 700 && !R.him.done; i++) { st.touching = true; st.ctrlBank = 0; st.ctrlPitch = R.phase === "race" ? pull : 0; L.update(1 / 60); }
        out[v + (pull ? "+up" : "")] = +R.him.finishT.toFixed(2);
        L.raceReset();
      }
      L.api.setVehicle("car"); L.api.spawnAt(0, 0); L.api.skipScreens();
      return out;
    });
    const up = [e["car+up"], e["cybertruck+up"], e["corvette+up"], e["monster+up"]];
    check(`race ${tag}: fair for every car -- alone on the track with the same finger, drag up held, the SUV, the Cybertruck, the Corvette (its booster) and the monster truck go round in the same time; drag up is worth the same to all of them ${J(e)}`,
      up.every(t => t > 60) && Math.max(...up) - Math.min(...up) < 0.6 && e.car > e["car+up"] + 2);

    // ---- e2. the same rules, whatever he drives: a lifting finger's bursts, a light pull,
    // the pad's catch, and the field (each opponent's skill goes with its grid slot)
    const e2 = await page.evaluate(() => {
      const L = window.__lp, R = L.race, st = L.state, out = { lift: {}, light: {}, pad: {}, field: {} };
      const alone = () => { for (const r of R.racers) if (!r.isHim) L.scene.remove(r.mesh); R.racers = [R.him]; };
      const lap = (v, pitchAt) => {
        L.api.setVehicle(v); L.api.spawnAt(0, 0); L.api.skipScreens(); for (let i = 0; i < 10; i++) L.update(1 / 60);
        L.rcStartRace("oval"); alone();
        let t = 0;
        for (let i = 0; i < 60 * 700 && !R.him.done; i++) { st.touching = true; st.ctrlBank = 0; st.ctrlPitch = R.phase === "race" ? pitchAt(t) : 0; if (R.phase === "race") t += 1 / 60; L.update(1 / 60); }
        const T = +R.him.finishT.toFixed(2); L.raceReset(); return T;
      };
      for (const v of ["car", "cybertruck", "corvette", "monster"]) {
        // a pull of a quarter second every three, the finger off between
        out.lift[v] = lap(v, t => (t % 3) < 0.25 ? 0.8 : 0);
        // a light pull, held: under the burst for every car
        out.light[v] = lap(v, () => 0.3);
        // the field: skill and line by grid slot, front to back
        L.api.setVehicle(v); L.api.spawnAt(0, 0); L.api.skipScreens(); for (let i = 0; i < 10; i++) L.update(1 / 60);
        L.rcStartRace("oval");
        out.field[v] = R.racers.filter(r => !r.isHim).sort((a, b) => b.s - a.s).map(r => +r.skill.toFixed(4) + "/" + r.line.toFixed(2)).join(" ");
        L.raceReset();
      }
      out.none = lap("car", () => 0);
      // the pad's catch: how far off its middle each car still takes it
      for (const v of ["car", "monster"]) {
        let far = 0;
        for (let d = 0; d <= 8; d += 0.25) {
          L.api.setVehicle(v); L.api.spawnAt(0, 0); L.api.skipScreens(); for (let i = 0; i < 5; i++) L.update(1 / 60);
          L.rcStartRace("oval"); alone();
          for (let i = 0; i < 60 * 6 && R.phase !== "race"; i++) { st.touching = true; st.ctrlBank = 0; st.ctrlPitch = 0; L.update(1 / 60); }
          const pd = R.pads[0], him = R.him, p0 = R.padHits;
          him.s = pd.s - 40; him.lat = pd.lat - Math.sign(pd.lat) * d; him.latV = 0; him.v = L.RC.v * L.spdMul();   // (off it toward the middle: toward the barrier the edge would clamp him back on)
          for (let i = 0; i < 60 * 2; i++) { st.touching = true; st.ctrlBank = 0; st.ctrlPitch = 0; L.update(1 / 60); }
          if (R.padHits > p0) far = d;
          L.raceReset();
        }
        out.pad[v] = far;
      }
      L.api.setVehicle("car"); L.api.spawnAt(0, 0); L.api.skipScreens();
      return out;
    });
    const lifts = Object.values(e2.lift), lights = Object.values(e2.light), fields = Object.entries(e2.field).filter(([v]) => v !== "monster").map(([, f]) => f);   // (v202, the parent's call: the monster truck meets its own pace -- check n)
    check(`race ${tag}: the same rules whatever he drives -- a lifting finger's bursts go round in the same time in all four (${J(e2.lift)}, under ${e2.none} with none), a light held pull bursts in none of them (${J(e2.light)}), the pad catches the SUV and the monster truck as far off its middle (${J(e2.pad)} m), and the field he meets has the same skill and line in each grid slot in the three cars (the monster truck's own pace: below) ${J(e2.field)}`,
      Math.max(...lifts) - Math.min(...lifts) < 0.6 && Math.min(...lifts) < e2.none - 1 && lights.every(t => Math.abs(t - e2.none) < 0.3) &&
      e2.pad.car > 0 && e2.pad.car === e2.pad.monster && fields.every(f => f === fields[0]));

    // ---- e3. the podium in the giant: it fits its step, its own size again for the
    // next race (and measured at it), and EXIT leaves no confetti behind
    const e3 = await page.evaluate(() => {
      const L = window.__lp, R = L.race, st = L.state, out = {};
      L.api.setVehicle("monster"); L.api.spawnAt(0, 0); L.api.skipScreens(); for (let i = 0; i < 10; i++) L.update(1 / 60);
      const m = () => L.vehicleModel || window.vehicleModel;
      out.s0 = +m().scale.x.toFixed(3);
      L.rcStartRace("oval"); out.lift0 = +R.himLift.toFixed(2);
      for (const r of R.racers) if (!r.isHim) r.skill = 0.5;
      for (let i = 0; i < 60 * 900 && R.phase !== "podium"; i++) { st.touching = true; st.ctrlBank = 0; st.ctrlPitch = 0; L.update(1 / 60); }
      // (and the winner's hop lands: on its step most frames, never far off it)
      let on = 0, n = 0, top = 0;
      for (let i = 0; i < 60 * 4; i++) { st.touching = false; L.update(1 / 60);
        const w = R.racers.find(r => r.onStep === 0); if (!w || !w.podPose) continue;
        const up = w.podPose.y - R.podiumSpots[0].y; n++; if (up < 0.01) on++; top = Math.max(top, up); }
      out.onFrac = n ? +(on / n).toFixed(2) : 0; out.hopTop = +top.toFixed(2);
      // (the trophy stands on its plinth -- its lowest point on the cap -- and over the giant, not in it)
      { const T = window.THREE, b = new T.Box3().setFromObject(R.trophy), sb = new T.Box3().setFromObject(R.trophyStand), mb = new T.Box3();
        m().traverse(o => { if (!o.isMesh) return; for (let p = o; p; p = p.parent) if (!p.visible) return; mb.union(new T.Box3().setFromObject(o)); });
        out.cupOnStand = +(b.min.y - sb.max.y).toFixed(2); out.cupOverCar = +(b.min.y - mb.max.y).toFixed(2); out.cupShown = R.trophy.visible && R.trophyStand.visible; }
      out.place = R.him.place; out.onStep = +m().scale.x.toFixed(3);
      L.raceAgain(); for (let i = 0; i < 5; i++) L.update(1 / 60);
      out.again = +m().scale.x.toFixed(3); out.lift1 = +R.himLift.toFixed(2);
      for (let i = 0; i < 60 * 900 && R.phase !== "podium"; i++) { st.touching = true; st.ctrlBank = 0; st.ctrlPitch = 0; L.update(1 / 60); }
      for (let i = 0; i < 60 * 1; i++) { st.touching = false; L.update(1 / 60); }
      L.raceExit(); for (let i = 0; i < 3; i++) L.update(1 / 60);
      out.exit = +m().scale.x.toFixed(3); out.confetti = typeof confetti !== "undefined" ? confetti.length : -1;
      L.api.setVehicle("car"); L.api.spawnAt(0, 0); L.api.skipScreens();
      return out;
    });
    check(`race ${tag}: the podium in the monster truck -- it fits its step (scale ${e3.onStep} of ${e3.s0}), is its own size again for the next race and measured at it (lift ${e3.lift1} against ${e3.lift0}) and after EXIT, which leaves no confetti behind ${J(e3)}`,
      e3.place === 1 && e3.onStep < e3.s0 * 0.9 && e3.again === e3.s0 && e3.exit === e3.s0 && e3.lift1 === e3.lift0 && e3.confetti === 0);
    check(`race ${tag}: the trophy stands on its plinth on the board (its foot ${e3.cupOnStand} m off the cap) and clear over the monster truck (${e3.cupOverCar} m)`, e3.cupShown && Math.abs(e3.cupOnStand) < 0.1 && e3.cupOverCar > 0.5);
    // ---- e5 (v167). the podium he did not make: the shot holds his own car whole -- in
    // every car, the monster truck most of all, portrait and landscape -- inside the
    // screen, under no button (the two at the end included) and off the steps
    const e5 = [];
    for (const [vw, vh] of [[820, 1180], [1180, 820]]) {
      await page.setViewportSize({ width: vw, height: vh });
      for (const veh of ["car", "cybertruck", "corvette", "monster"]) {
        e5.push(await page.evaluate(([veh, vw]) => {
          const L = window.__lp, R = L.race, st = L.state, T = window.THREE, cam = L.camera, out = { veh, vw };
          L.api.setVehicle(veh); L.api.spawnAt(0, 0); L.api.skipScreens(); for (let i = 0; i < 10; i++) L.update(1 / 60);
          L.rcStartRace("oval");
          for (let i = 0; i < 60 * 12; i++) { st.touching = true; st.ctrlBank = 0; st.ctrlPitch = 0; L.update(1 / 60); }
          // last: the rest ahead of him by a lap, and so to the podium
          R.racers.forEach((r, k) => { if (!r.isHim) r.s = R.him.s + 40 + k * 5; });
          window.rcToPodium();
          for (let i = 0; i < 60 * 12; i++) { st.touching = false; L.update(1 / 60); }
          cam.updateMatrixWorld(); cam.updateProjectionMatrix();
          const m = L.vehicleModel, b = new T.Box3();
          m.updateMatrixWorld(true);
          m.traverse(o => { if (!o.isMesh || !o.geometry) return; for (let p = o; p && p !== m; p = p.parent) if (!p.visible) return;
            if (o.userData.cvFx || o.material && (o.material.visible === false || o.material.blending === T.AdditiveBlending)) return;
            o.geometry.boundingBox || o.geometry.computeBoundingBox(); b.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)); });
          const rect = (pts) => { const r = [9, -9, 9, -9]; for (const p of pts) { const v = p.clone().project(cam); r[0] = Math.min(r[0], v.x); r[1] = Math.max(r[1], v.x); r[2] = Math.min(r[2], v.y); r[3] = Math.max(r[3], v.y); } return r; };
          const corners = (bx) => { const a = []; for (const x of [bx.min.x, bx.max.x]) for (const y of [bx.min.y, bx.max.y]) for (const z of [bx.min.z, bx.max.z]) a.push(new T.Vector3(x, y, z)); return a; };
          const car = rect(corners(b));
          // the steps and the cars standing on them (5 m), not the board behind
          const g = R.podiumG, PD = L.TUNE.race.podium, W = PD.w * 1.5, sp = [];
          for (const x of [-W, W]) for (const y of [0, 5]) for (const z of [-PD.d / 2, PD.d / 2]) sp.push(new T.Vector3(x, y, z).applyMatrix4(g.matrixWorld));
          const steps = rect(sp);
          const H = window.innerHeight, Wd = window.innerWidth, hits = [];
          for (const e of document.querySelectorAll("button")) {
            const q = e.getBoundingClientRect(); if (q.width < 1 || q.height < 1 || getComputedStyle(e).visibility === "hidden") continue;
            const k = [2 * q.left / Wd - 1, 2 * q.right / Wd - 1, 1 - 2 * q.bottom / H, 1 - 2 * q.top / H];
            if (car[1] > k[0] && car[0] < k[1] && car[3] > k[2] && car[2] < k[3]) hits.push(e.id);
          }
          out.place = R.him.place; out.onStep = !!R.podium.onStep; out.v = +R.him.v.toFixed(2); out.fitted = !!R.loseShot;
          if (R.loseShot) out.fit = { ok: R.loseShot.ok, up: R.loseShot.up, slide: R.loseShot.slide, car: R.loseShot.rects.car.map(n => +n.toFixed(2)), win: R.loseShot.rects.win.map(n => +n.toFixed(2)) };
          out.car = car.map(n => +n.toFixed(2)); out.steps = steps.map(n => +n.toFixed(2)); out.under = hits;
          out.inside = car[0] > -1 && car[1] < 1 && car[2] > -1 && car[3] < 1;
          out.offSteps = car[1] <= steps[0] || car[0] >= steps[1] || car[3] <= steps[2] || car[2] >= steps[3];
          out.ends = ["raceAgainBtn", "raceBackBtn"].every(id => { const e = document.getElementById(id); return e && !e.classList.contains("hidden"); });
          L.raceExit(); for (let i = 0; i < 3; i++) L.update(1 / 60);
          L.api.setVehicle("car"); L.api.spawnAt(0, 0); L.api.skipScreens();
          return out;
        }, [veh, vw]));
      }
    }
    await page.setViewportSize({ width: w, height: h });
    check(`race ${tag}: when he loses, the podium shot holds his own car whole -- every car, portrait and landscape, inside the screen, under no button (the two at the end showing) and clear of the steps ${J(e5.map(r => ({ veh: r.veh, vw: r.vw, place: r.place, car: r.car, under: r.under })))}`,
      e5.length === 8 && e5.every(r => !r.onStep && r.place > 3 && r.v < 0.5 && r.fitted && r.fit && r.fit.ok && r.inside && r.under.length === 0 && r.offSteps && r.ends), J(e5));
    check(`race ${tag}: the winner's hop lands on its step -- on it ${e3.onFrac} of the frames, never more than ${e3.hopTop} m up`, e3.onFrac >= 0.6 && e3.hopTop > 0 && e3.hopTop <= 0.6);

    // ---- f, g. a shove, the barrier, a pad
    const f = await page.evaluate(() => {
      const L = window.__lp, R = L.race, st = L.state, RC = L.RC, out = {};
      const go = (n, bank, pitch) => { for (let i = 0; i < n; i++) { st.touching = true; st.ctrlBank = bank; st.ctrlPitch = pitch || 0; L.update(1 / 60); if (st.exploding) out.exploded = (out.exploded || 0) + 1; } };
      L.rcStartRace("oval");
      go(60 * 5, 0);
      const him = R.him, o = R.racers[1];
      // a car straight in front of him, slower: he drives into it
      o.s = him.s + 9; o.lat = him.lat; o.v = 10; o.latV = 0; o.skill = 0.3; him.v = 36;
      const sh0 = R.shoves;
      go(60 * 2, 0);
      out.shoves = R.shoves - sh0; out.himV = +him.v.toFixed(1); out.oV = +o.v.toFixed(1);
      // hard right into the barrier for ten seconds
      const range = (L.TUNE.dragRangeX * Math.min(innerWidth, innerHeight)) / (L.CAR.dragRangeX * innerWidth);
      const w0 = R.wallShoves;
      let minV = 1e9;
      for (let i = 0; i < 60 * 10; i++) { go(1, 1 / range); minV = Math.min(minV, him.v); }
      out.walls = R.wallShoves - w0; out.lat = +him.lat.toFixed(2); out.edge = +(-(RC.width / 2 - him.wid / 2 - 0.2)).toFixed(2); out.minV = +minV.toFixed(1);
      // a pad he aims at
      const pd = R.pads[0], L0 = R.track.len;
      him.s = Math.floor(him.s / L0) * L0 + pd.s - 80 + (him.s % L0 > pd.s - 80 ? L0 : 0); him.lat = pd.lat; him.latV = 0;
      for (const r of R.racers) if (!r.isHim) r.s = him.s - 300;
      const p0 = R.padHits; let maxV = 0;
      for (let i = 0; i < 60 * 4; i++) { go(1, 0); maxV = Math.max(maxV, him.v); }
      out.pads = R.padHits - p0; out.maxV = +maxV.toFixed(1); out.base = RC.v * L.spdMul();
      out.stuck = R.stuck;
      L.raceReset();
      L.api.setVehicle("car"); L.api.spawnAt(0, 0); L.api.skipScreens();
      return out;
    });
    check(`race ${tag}: a shove, never a bang -- driven into a slower car he is shoved (${f.shoves}) and rolls on behind it; held hard into the barrier for ten seconds he glides along it (${f.walls} thump, on the first touch only -- v171, at ${f.lat} m, its edge ${f.edge}) and never stops; never an explosion ${J(f)}`,
      f.shoves > 0 && f.himV > 5 && f.walls === 1 && Math.abs(f.lat - f.edge) < 0.3 && f.minV > 15 && !f.exploded && f.stuck === 0);
    check(`race ${tag}: a pad he aims at pushes him past his speed (${f.maxV} m/s against ${f.base}) ${J(f)}`, f.pads === 1 && f.maxV > f.base * 1.15);

    // ---- j. a noisy race in every car
    if (!fastSkip("race_checks", `j. a noisy finger in every car (${tag})`, "a noisy drive: the parent's rule, nightly; the shove, barrier and pad checks above guard bang and stuck per change")) {
      const noisy = {};
      for (const v of ["car", "cybertruck", "corvette", "monster"]) noisy[v] = await oneRace(page, v, 77, {});
      const nz = Object.values(noisy);
      check(`race ${tag}: a noisy finger in every car finishes on the podium screen, no bang, never stuck ${J(Object.fromEntries(Object.entries(noisy).map(([k, r]) => [k, { place: r.place, gap: r.gap, bangs: r.bangs, stuck: r.stuck, shoves: r.shoves, pads: r.pads }])))}`,
        nz.every(r => r.podium && r.bangs === 0 && r.stuck === 0 && r.nan === 0));
    }
    await page.evaluate(() => { const L = window.__lp; L.raceReset(); L.api.setVehicle("car"); L.api.spawnAt(0, 0); L.api.skipScreens(); });

    // ---- k. (v188) A FINGER IN A RACE IS NEVER EATEN: in a race, from both seats, portrait and landscape, a
    // real finger put down anywhere on the picture (a 6 x 6 grid, wherever no button sits) and dragged takes
    // the stick and steers. The car's map screen is hidden in a race, and its tap still ate a finger where
    // the screen would have been -- the middle of a landscape iPad (since v164; found in v187)
    if (w === 820) {
      const cdp = await page.context().newCDPSession(page);
      const k = {};
      for (const [vw, vh] of [[820, 1180], [1180, 820]]) for (const chase of [false, true]) {
        await page.setViewportSize({ width: vw, height: vh });
        const at = await page.evaluate((chase) => {
          const L = window.__lp, R = L.race, st = L.state;
          L.raceReset(); L.api.setVehicle("car"); L.api.spawnAt(0, 0); L.api.skipScreens(); L.api.setView(chase);
          for (let i = 0; i < 10; i++) L.update(1 / 60);
          L.rcStartRace("oval", 5); R.phase = "race"; R.raceT0 = R.t;
          st.touching = false; for (let i = 0; i < 30; i++) L.update(1 / 60);
          window.__paint && window.__paint();
          // (the state it is about, reached: in the race, and from the seat the map screen hidden)
          return { race: L.raceOn() && R.phase === "race", screenHidden: typeof car !== "undefined" && car.screen ? !car.screen.visible : null };
        }, chase);
        const eaten = [], tried = [];
        for (let gx = 0; gx < 6; gx++) for (let gy = 0; gy < 6; gy++) {
          const x = Math.round(vw * (0.08 + 0.84 * gx / 5)), y = Math.round(vh * (0.08 + 0.84 * gy / 5));
          const on = await page.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return e && e.id === "gl"; }, [x, y]);
          if (!on) continue;
          tried.push([x, y]);
          await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, id: 1 }] });
          await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x + 60, y, id: 1 }] });
          const r = await page.evaluate(() => { const L = window.__lp; for (let i = 0; i < 2; i++) L.update(1 / 60); return { t: L.state.touching, b: L.state.ctrlBank }; });
          await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
          await page.evaluate(() => { const L = window.__lp; L.update(1 / 60); });
          if (!(r.t && r.b > 0.05)) eaten.push([x, y]);
        }
        k[`${vw}x${vh} ${chase ? "chase" : "seat"}`] = { tried: tried.length, eaten, race: at.race, screenHidden: at.screenHidden, chase };
      }
      await page.evaluate(() => { const L = window.__lp; L.state.touching = false; L.raceReset(); L.api.setVehicle("car"); L.api.spawnAt(0, 0); L.api.skipScreens(); });
      await page.setViewportSize({ width: w, height: h });
      check(`race: a finger in a race is never eaten -- put down anywhere on the picture and dragged, it steers: ${Object.entries(k).map(([v, r]) => `${v} ${r.tried - r.eaten.length}/${r.tried}${r.eaten.length ? " (eaten at " + r.eaten.map(p => p.join(",")).join(" ") + ")" : ""}`).join("; ")}`,
        Object.values(k).every(r => r.tried >= 15 && r.eaten.length === 0 && r.race && (r.chase || r.screenHidden === true)), J(k));
    }
    // ---- o. (v208) the flight rings are not in a race's sky (from a track the haze made them white glyphs),
    // and they are back after it
    if (w === 820) {
      const rg = await page.evaluate(() => {
        const L = window.__lp, st = L.state, out = {};
        L.api.setVehicle("car"); L.api.spawnAt(0, 0); L.api.skipScreens(); for (let i = 0; i < 5; i++) L.update(1 / 60);
        const sky = () => [L.ringsGroupVisible() ? 1 : 0].concat(L.toyWorld.clouds.map(c => c.g.visible ? 1 : 0)).join("");   // (each: 1 shown)
        out.clouds = L.toyWorld.clouds.length;
        out.before = sky();
        L.rcStartRace("beach", 3); for (let i = 0; i < 60; i++) L.update(1 / 60);
        out.during = sky();
        // (and some were in range of him, so the old distance rule alone would have shown them: the race hid them)
        out.inRange = L.toyWorld.clouds.filter(c => Math.hypot(st.x - c.x, st.z - c.z) < L.TW.visibleRange).length;
        L.raceReset(); for (let i = 0; i < 5; i++) L.update(1 / 60);
        out.after = sky();
        return out;
      });
      check(`race: the flier's targets -- the flight rings and the toy world's colour clouds and rainbow -- are not in a race's sky, and are back after it as they were (${J(rg)})`, rg.clouds > 0 && rg.inRange > 0 && rg.before.includes("1") && !rg.during.includes("1") && rg.after === rg.before, J(rg));
    }
    // ---- n. (v202) the field's pace per car he drives: on every track the monster truck's rivals are the SUV's
    // times that track's `aiCar.monster`, and the SUV, Cybertruck and Corvette meet exactly the same field
    if (w === 820) {
      const pc = await page.evaluate(() => {
        const L = window.__lp, R = L.race, out = [];
        for (const t of L.RC.tracks) {
          const sk = {};
          for (const veh of ["car", "cybertruck", "corvette", "monster"]) {
            L.api.setVehicle(veh); L.api.spawnAt(0, 0); L.api.skipScreens(); for (let i = 0; i < 5; i++) L.update(1 / 60);
            L.rcStartRace(t.id, 3);
            sk[veh] = R.racers.filter(r => !r.isHim).map(r => r.skill).sort((a, b) => a - b);
            L.raceReset();
          }
          const m = (t.aiCar && t.aiCar.monster) || 1, eq = (a, b, k) => a.length === b.length && a.every((v, i) => Math.abs(v - b[i] * k) < 1e-9);
          out.push({ id: t.id, m, others: eq(sk.cybertruck, sk.car, 1) && eq(sk.corvette, sk.car, 1), monster: eq(sk.monster, sk.car, m) });
        }
        return out;
      });
      check(`race: the field's pace for the car he drives -- on every track the monster truck meets the SUV's field times its own factor (${pc.map(r => r.id + " " + r.m).join(", ")}), and the SUV, Cybertruck and Corvette meet exactly the same field`,
        pc.length === 6 && pc.every(r => r.others && r.monster && r.m < 1), J(pc));
    }
    // ---- m. (v201) from his SEAT on the grid, on every track, in every car he drives, portrait and landscape:
    // the three start lamps over his column are inside the windscreen (on the beam they were over its top on all six) and nothing
    // stands between his eye and any of them -- the car ahead, a pillar, the gantry
    if (w === 820) {
      const lm = {};
      for (const [vw, vh] of [[820, 1180], [1180, 820]]) {
        await page.setViewportSize({ width: vw, height: vh });
        lm[`${vw}x${vh}`] = await page.evaluate(() => {
          const L = window.__lp, S = L.state, R = L.race, T3 = window.THREE, out = [];
          for (const id of L.RC.tracks.map(t => t.id)) for (const veh of ["car", "cybertruck", "corvette", "monster"]) {
            L.api.setVehicle(veh); L.api.spawnAt(0, 0); L.api.skipScreens(); for (let i = 0; i < 10; i++) L.update(1 / 60);
            L.api.setView(false); L.rcStartRace(id, 3);
            for (let i = 0; i < Math.round(60 * (L.RC.count.lead + L.RC.count.step * 1.6)); i++) { S.touching = false; L.update(1 / 60); }
            const cam = L.camera; cam.updateMatrixWorld();
            const rc = new T3.Raycaster(); rc.camera = cam;
            // (the board over his column: each column has its own, lit as one)
            const sets = (R.lampSets || [R.lights]).map(set => set.map(m => { const p = new T3.Vector3(); m.getWorldPosition(p); return Math.abs(p.clone().project(cam).x); }));
            const mine = (R.lampSets || [R.lights])[sets.map(a => Math.max(...a)).reduce((b, v, i, a) => v < a[b] ? i : b, 0)];
            const lamps = mine.map(m => {
              const p = new T3.Vector3(); m.getWorldPosition(p);
              const n = p.clone().project(cam), d = cam.position.distanceTo(p);
              rc.set(cam.position, p.clone().sub(cam.position).normalize()); rc.far = d + 2;
              const hit = rc.intersectObjects(L.scene.children, true).find(h => h.object.visible !== false && h.distance > 0.3);
              const clear = !hit || hit.object === m || hit.distance > d - 1.2;
              // (and the big 3-2-1 is not on top of it: its glyph's box, a fifth in from each side)
              const nb = document.getElementById("bigNum").getBoundingClientRect(), px = (n.x + 1) / 2 * innerWidth, py = (1 - n.y) / 2 * innerHeight;
              const underNum = nb.width > 0 && px > nb.left + nb.width * 0.2 && px < nb.right - nb.width * 0.2 && py > nb.top + nb.height * 0.2 && py < nb.bottom - nb.height * 0.2;
              return { y: +n.y.toFixed(2), x: +n.x.toFixed(2), clear: clear && !underNum, by: underNum ? "the numeral" : clear ? null : (hit.object.name || hit.object.type) + "@" + hit.distance.toFixed(1) };
            });
            // (the frame really is the countdown, and both boards show the same lamps)
            const col = set => set.map(m => m.material.color.getHex()).join();
            const all = R.lampSets || [R.lights], red = R.lights.filter(m => m.material.color.getHex() === L.TUNE.palette.red).length;
            out.push({ id, veh, lamps, phase: R.phase, red, same: all.every(st => col(st) === col(all[0])) });
            L.raceReset();
          }
          L.api.setView(true);
          return out;
        });
      }
      await page.setViewportSize({ width: w, height: h });
      const bad = [];
      for (const [vp, rows] of Object.entries(lm)) for (const r of rows) for (const l of r.lamps) if (!(l.y > -0.1 && l.y < 0.7 && Math.abs(l.x) < 0.8 && l.clear)) bad.push({ vp, id: r.id, veh: r.veh, ...l });
      for (const [vp, rows] of Object.entries(lm)) for (const r of rows) if (r.phase !== "grid" || r.red !== 2 || !r.same) bad.push({ vp, id: r.id, veh: r.veh, phase: r.phase, red: r.red, same: r.same });
      const ys = Object.values(lm).flat().flatMap(r => r.lamps.map(l => l.y));
      check(`race: from his seat on the grid, on every track (${lm["820x1180"].map(r => r.id).filter((v, i, a) => a.indexOf(v) === i).join(", ")}) in all four cars, portrait and landscape, the three start lamps are inside the windscreen (screen height ${Math.min(...ys)} to ${Math.max(...ys)}, -1..1) and nothing stands between his eye and any of them, the big 3-2-1 included`,
        bad.length === 0 && ys.length > 0, J(bad.slice(0, 12)));
    }
    // ---- l. (v195) from the driving seat, in landscape and portrait, the doors stand below the dash line as he
    // sees it: the front top corner of each door card lands on screen no higher than the dash shelf's far edge (at 2.2 m
    // a door top was level with his eye, and in landscape the door ahead of him stood up as a black slab)
    if (w === 820) {
      const dl = {};
      for (const [vw, vh] of [[1180, 820], [820, 1180]]) {
        await page.setViewportSize({ width: vw, height: vh });
        dl[`${vw}x${vh}`] = await page.evaluate(() => {
          const L = window.__lp, S = L.state, K = L.CAR.cabin, T3 = window.THREE;
          L.api.setVehicle("car"); L.api.spawnAt(0, 0); L.api.skipScreens(); for (let i = 0; i < 10; i++) L.update(1 / 60);
          L.api.setView(false); L.rcStartRace("oval", 3);
          for (let i = 0; i < 60 * 6; i++) { S.touching = true; L.update(1 / 60); }
          L.camera.updateMatrixWorld(); const cab = L.car.cabin; cab.updateMatrixWorld(true);
          const scr = (x, y, z) => { const v = new T3.Vector3(x, y, z).applyMatrix4(cab.matrixWorld).project(L.camera); return { x: +((v.x + 1) / 2 * innerWidth).toFixed(0), y: +((1 - v.y) / 2 * innerHeight).toFixed(0), z: v.z }; };
          // the door cards' top: read off the cabin itself (its highest vertex at either side, ahead of his eye)
          let doorTop = -1e9, front = 0;
          cab.traverse(o => { if (!o.isMesh || !o.geometry.attributes.position) return; const P = o.geometry.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); if (Math.abs(Math.abs(x) - K.halfWidth) < 0.1 && z < -1.0 && y < K.roof - 0.4) { if (y > doorTop) { doorTop = y; front = z; } } } });
          const out = { doorTop: +doorTop.toFixed(2), shelf: [], door: [] };
          for (const sd of [-1, 1]) { out.door.push(scr(sd * K.halfWidth, doorTop, front)); out.shelf.push(scr(sd * (K.halfWidth - 0.1), K.dashTop + 0.055, -3.2)); }
          S.touching = false; L.raceReset(); L.api.setView(true);
          return out;
        });
      }
      await page.setViewportSize({ width: w, height: h });
      const bad = Object.entries(dl).filter(([, r]) => r.door.some((d, i) => d.z < 1 && d.y >= 0 && d.y < r.shelf[i].y - 2));
      check(`race: from the driving seat the doors stand below the dash line as he sees it, landscape and portrait -- door top ${Object.values(dl)[0].doorTop} m; ${Object.entries(dl).map(([v, r]) => `${v}: doors at y ${r.door.map(d => d.y).join("/")}, the dash's far edge at ${r.shelf.map(d => d.y).join("/")}`).join("; ")}`,
        bad.length === 0, J(dl));
      // (v232) ... and asked of what is DRAWN, not of one corner: the corner above is the door's far end, which lands
      // under the shelf's far edge, while the stretch of door beside the dash stood 0.2 m over the shelf and filled the
      // bottom left of the landscape windscreen (the render-critic's block). Every 20 px of the seat view, in every car
      // with a cabin (the SUV, the Cybertruck, the Corvette), iPad and phone, landscape and portrait, in a race and
      // driving the world: no cabin surface but the wheel and the screen is seen standing over the dash line (its point
      // more than 6 cm over the shelf's top, and under the roof furniture -- the header, the mirrors)
      const sc = {};
      // (2026-12-12, the parent: he plays on the iPad) the phone screens of this four-screen scan cut; the iPad both ways stays
      for (const [vw, vh] of [[1180, 820], [820, 1180]]) {
        await page.setViewportSize({ width: vw, height: vh });
        sc[`${vw}x${vh}`] = await page.evaluate(() => {
          const L = window.__lp, S = L.state, K = L.CAR.cabin, T3 = window.THREE, out = [];
          // (the camera's aspect follows the window by its resize event, which may not have run yet: run it, and say what it was)
          const before = +L.camera.aspect.toFixed(2); window.dispatchEvent(new Event("resize"));
          for (const veh of ["car", "cybertruck", "corvette"]) for (const inRace of [true, false]) {
            L.api.setVehicle(veh); L.api.spawnAt(0, 0); L.api.skipScreens(); for (let i = 0; i < 10; i++) L.update(1 / 60);
            L.api.setView(false); if (inRace) L.rcStartRace("oval", 3);
            for (let i = 0; i < 60 * (inRace ? 6 : 2); i++) { S.touching = true; S.ctrlBank = 0; S.ctrlPitch = 0; L.update(1 / 60); }
            // (Q-39 b) an in-race row is judged only if the race really is on and under way (past its grid), and a world row only if no race is on
            const racing = L.raceOn(), phase = L.race.phase;
            L.scene.updateMatrixWorld(true); L.camera.updateMatrixWorld(true);
            const cab = L.car.cabin, skip = new Set();
            for (const o of [L.car.cabinWheel, L.car.screen]) if (o) o.traverse(q => skip.add(q));
            const rc = new T3.Raycaster(), inv = new T3.Matrix4().copy(cab.matrixWorld).invert(), standing = [];
            let rays = 0;
            if (cab.visible) for (let y = 10; y < innerHeight; y += 20) for (let x = 10; x < innerWidth; x += 20) {
              rc.setFromCamera(new T3.Vector2(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), L.camera);
              // (the cabin stands round his eye: nothing of the world is ever between them, so it is asked alone)
              const hit = rc.intersectObject(cab, true).find(hh => { for (let q = hh.object; q; q = q.parent) if (!q.visible) return false; const m = hh.object.material; return !(m && (m.visible === false || m.transparent || m.blending === T3.AdditiveBlending)); });
              if (!hit || skip.has(hit.object)) continue;
              rays++;
              const lp = hit.point.clone().applyMatrix4(inv);
              if (lp.y > K.dashTop + 0.06 && lp.y < K.dashTop + 0.6) standing.push([x, y, +lp.x.toFixed(2), +lp.y.toFixed(2), +lp.z.toFixed(2)]);
            }
            out.push({ veh, inRace, racing, phase, cabin: cab.visible, rays, standing: standing.length, at: standing.slice(0, 3), aspect: +L.camera.aspect.toFixed(2), win: +(innerWidth / innerHeight).toFixed(2), before });
            S.touching = false; L.raceReset(); L.api.setView(true); for (let i = 0; i < 3; i++) L.update(1 / 60);
          }
          return out;
        });
      }
      await page.setViewportSize({ width: w, height: h });
      // (Q-39 c) and the camera follows the restored window now, not on a resize event that may not yet have run:
      // the next measure on this page would read the scan's last viewport's aspect
      await page.evaluate(() => window.dispatchEvent(new Event("resize")));
      const rows = Object.entries(sc).flatMap(([v, rs]) => rs.map(r => ({ v, ...r })));
      check(`race (v232): from the driving seat nothing of the cabin is drawn standing over the dash line -- every 20 px, SUV, Cybertruck and Corvette, in a race and in the world, ${Object.keys(sc).join(", ")}: ${rows.filter(r => r.standing).map(r => `${r.v} ${r.veh}${r.inRace ? " race" : ""} ${r.standing}`).join(", ") || "none"} of ${rows.reduce((a, r) => a + r.rays, 0)} cabin points`,
        rows.length === 12 && rows.every(r => r.cabin && r.rays > 100 && r.standing === 0 && r.aspect === r.win && (r.inRace ? r.racing && r.phase === "race" : !r.racing)),
        J(rows.filter(r => r.standing || !r.cabin || r.rays <= 100 || r.aspect !== r.win || (r.inRace ? !r.racing || r.phase !== "race" : r.racing))));
    }
    // ---- (Q-38 d) RACING MAKES NO SCRATCH: over seconds of racing on two tracks (the snow's tunnel, London's bends),
    // as a delta from the moment the green goes, rcAtQ is never called and rcAt is handed only a few objects, the same
    // ones over and over -- a per-frame literal would hand it thousands. Last on its page (a race moves race.seedN).
    if (w === 820) {
      const za = await page.evaluate(() => {
        const L = window.__lp, S = L.state, R = L.race, out = {};
        const q0 = window.rcAtQ, a0 = window.rcAt;
        for (const id of ["snow", "london"]) {
          L.api.setVehicle("car"); L.api.spawnAt(0, 0); L.api.skipScreens(); for (let i = 0; i < 10; i++) L.update(1 / 60);
          L.rcStartRace(id, 11);
          while (R.phase !== "race" && R.t < 30) { S.touching = true; L.update(1 / 60); }
          let made = 0, calls = 0; const outs = new Set();
          window.rcAtQ = function () { made++; return q0.apply(this, arguments); };
          window.rcAt = function (s, o) { calls++; outs.add(o); return a0.call(this, s, o); };
          try { for (let i = 0; i < 60 * 12; i++) { S.touching = true; S.ctrlBank = Math.sin(i / 50) * 0.5; S.ctrlPitch = 0; L.update(1 / 60); } }
          finally { window.rcAtQ = q0; window.rcAt = a0; }
          out[id] = { phase: R.phase, made, calls, objects: outs.size, sawFresh: [...outs].some(o => !o || typeof o !== "object") };
          L.raceReset(); for (let i = 0; i < 5; i++) L.update(1 / 60);
        }
        return out;
      });
      const rows = Object.values(za);
      check(`race (Q-38 d): 12 s of racing makes no rcAt scratch -- ${Object.entries(za).map(([k, r]) => `${k}: rcAtQ called ${r.made}x, rcAt ${r.calls} calls into ${r.objects} objects`).join("; ")}`,
        rows.length === 2 && rows.every(r => r.phase === "race" && r.made === 0 && r.calls > 1000 && r.objects > 3 && r.objects <= 40 && !r.sawFresh), J(za));
    }
  }
};
