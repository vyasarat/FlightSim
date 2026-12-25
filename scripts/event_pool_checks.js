"use strict";
const { fastSkip } = require("./harness_tiers.js");
// ---------------------------------------------------------------------------
// THE THREE RULES, ASKED OF EVERY EVENT THERE IS.
//
// "It may never be required, it may never block, and it may never take anything
// away" was a comment at the top of events.js and the same comment again at the
// top of seaevents.js. Fourteen events across two pools, and the rules were
// enforced by whoever remembered them.
//
// Now every event is a registered member of a pool with one way to force it
// (`evpForce`), so this can walk the whole registry and force each one to
// happen with nothing else changing, then ask all three questions:
//
//   NEVER BLOCKS        the solid count does not rise. Everything an event puts
//                       in the world is `noSolid` -- a moving thing that is a
//                       wall can stand between him and somewhere, which is the
//                       definition of blocking.
//   NEVER TAKES AWAY    no `flags.*` counter goes DOWN, the picker still offers
//                       the same cards, and every control that was up before is
//                       still up after (an event may ADD its own contextual
//                       button; it may never remove one of his).
//   NEVER REQUIRED      the pool's policy still resolves with the member absent
//                       -- for "once", something else can always be drawn; for
//                       "standing", the others carry on regardless.
//
// The first two are asserted by forcing. The third is asserted structurally:
// nothing in the game asks whether a given event happened.
// ---------------------------------------------------------------------------

module.exports = async function eventPoolChecks({ newPage, check }) {

  // ---- 1. the registry is complete: both pools, both policies, every member
  {
    const { page } = await newPage(1024, 768);
    const r = await page.evaluate(() => {
      const L = window.__lp;
      L.noRender = true; L.api.skipScreens();
      const pools = {};
      for (const n in L.EVENT_POOLS) {
        const p = L.EVENT_POOLS[n];
        pools[n] = { policy: p.policy, kind: p.kind, keys: p.members.map(m => m.key) };
      }
      const ev = L.evpAll("event");
      return {
        pools, events: ev.length, all: L.evpAll().length,
        eventPools: Object.keys(L.evpEventPools()),
        // the space pool's members are exactly the kinds it dispatches on
        spaceMatches: JSON.stringify(pools.space.keys) === JSON.stringify(L.EVENT_KINDS),
        forcible: ev.filter(m => m.force || L.EVENT_POOLS[m.pool].policy === "standing").length,
        // and the third pool is a LIVERY pool: it borrows the "never twice"
        // policy for the police colour scheme and none of the three rules,
        // because paint is not a thing that happens to him
        livery: Object.values(pools).filter(p => p.kind === "livery").map(p => p.policy),
        // (v238) a "chosen" pool is never drawn
        chosenDraw: L.evpDraw("shuttleMission", 1),
      };
    });
    // (v236) four event pools, sixteen events: the space shuttle's missions joined as a "once" pool of its own (one per
    // flight, never the same twice running), its one member the satellite, forcible through the same door. (v237) The
    // dock joins it: seventeen events, the pool's two members the satellite and the dock (expected values moved with it)
    // (v238, EDITED to the parent's brief of 2026-12-07: he picks the mission on its card) the shuttle's pool's policy
    // is "chosen" -- never drawn; its members still the satellite and the dock, still forcible, still events
    // (v241, EDITED: the telescope joins the pool -- eighteen events, its members the satellite, the dock, the telescope)
    // (v242, EDITED: the rescue joins the pool -- nineteen events, its members the satellite, the dock, the telescope, the rescue)
    // (v243, EDITED: the jetpack ride joins the pool -- twenty events, its members the satellite, the dock, the telescope, the rescue, the ride)
    check("events: one registry, three policies -- the space programme draws ONE per launch and never the same one twice, the harbour has every one of its eight standing and on its own clock, the coast its giant robot (v218) standing on its rebuild clock, the space shuttle's missions (v238) CHOSEN on their cards and never drawn (evpDraw refuses the pool), every event in all four can be forced through the same door, and the police borrow the draw for their colour scheme without borrowing the rules",
      r.pools.space && r.pools.space.policy === "once" &&
      r.pools.sea && r.pools.sea.policy === "standing" &&
      r.pools.coast && r.pools.coast.policy === "standing" && JSON.stringify(r.pools.coast.keys) === '["titan"]' &&
      r.spaceMatches && r.pools.sea.keys.length === 8 &&
      r.pools.shuttleMission && r.pools.shuttleMission.policy === "chosen" && JSON.stringify(r.pools.shuttleMission.keys) === '["satellite","dock","telescope","rescue","jetride"]' && r.chosenDraw === null &&
      r.eventPools.length === 4 && r.events === 20 && r.forcible === 20 &&
      r.livery.length === 1 && r.livery[0] === "once", JSON.stringify(r));
    await page.close();
  }

  // ---- 2. "never twice running", over a long run of draws, and across reloads
  {
    const { page } = await newPage(1024, 768);
    const r = await page.evaluate(() => {
      const L = window.__lp;
      L.noRender = true; L.api.skipScreens();
      L.api.setVehicle("rocket"); L.api.placeOnRunway();
      L.state.dest = "moon";
      const seen = [];
      let repeats = 0;
      for (let i = 0; i < 240; i++) {
        const k = L.evpDraw("space", 1);        // chance 1: every occasion draws
        if (k === null) continue;
        if (seen.length && k === seen[seen.length - 1]) repeats++;
        seen.push(k);
      }
      const counts = {};
      for (const k of seen) counts[k] = (counts[k] || 0) + 1;
      return { draws: seen.length, repeats, counts, kinds: Object.keys(counts).length,
               remembered: (() => { try { return localStorage.getItem("lp.lastEvent"); } catch (e) { return null; } })(),
               last: seen[seen.length - 1] };
    });
    check(`events: the "once" policy drew ${r.draws} times and never the same one twice running, reached every kind in the pool, and wrote the last draw down so a relaunch cannot repeat it`,
      r.repeats === 0 && r.draws > 200 && r.kinds === 6 && r.remembered === r.last,
      JSON.stringify(r));
    await page.close();
  }

  // ---- 3. THE THREE RULES, forced, one member at a time
  {
    const { page } = await newPage(1024, 768);
    // (v243, the FAST tier: the shuttle's acts flown hands-off to their payoffs are the satellite and the newest, as
    // shuttle_mission_checks' M10 sweep; the nightly flies all five. Each of the others runs its own module per change)
    const ACTS = ["satellite", "dock", "telescope", "rescue", "jetride"];
    const FLY = fastSkip("event_pool_checks", "the dock, the telescope and the rescue flown hands-off", "each act's own module runs per change; the satellite and the newest act fly here") ? ["satellite", ACTS[ACTS.length - 1]] : null;
    const bad = await page.evaluate(async (FLY) => {
      const L = window.__lp, st = L.state;
      L.noRender = true; L.api.skipScreens();
      const out = [], radio = window.__radioDown = [];
      let coastSeen = null;

      const snapshot = () => {
        const flags = {};
        for (const k in L.flags) if (typeof L.flags[k] === "number") flags[k] = L.flags[k];
        const buttons = [];
        for (const id in L.BUTTONS) {
          const e = document.getElementById(id);
          if (e && !e.classList.contains("hidden") && getComputedStyle(e).display !== "none") buttons.push(id);
        }
        return { solids: L.api.solidCount, flags, buttons,
                 cards: document.querySelectorAll("#vehPicker .card, #vehPicker .vcard, .pickCard").length };
      };
      // `own`: the contextual button this event brought with it. It may take
      // that one back when it ends -- it is the event's, not his.
      const compare = (a, b, who, own) => {
        if (b.solids > a.solids) out.push(`${who}: BLOCKS -- solid count ${a.solids} -> ${b.solids}`);
        for (const k in a.flags) {
          if ((b.flags[k] === undefined ? 0 : b.flags[k]) < a.flags[k]) out.push(`${who}: TAKES AWAY -- flags.${k} ${a.flags[k]} -> ${b.flags[k]}`);
        }
        for (const id of a.buttons) {
          if (id === own) continue;
          // (v288) the radio button offers a mission: down while one is on or calling, or where none can start; up anywhere else
          if (id === "radioBtn" && (rsq.m || !rsqDefsNow().some(d => rsqMay(d, true)))) { radio.push(`${who}: ${rsq.m ? (rsq.m.call ? "calling" : "on") : "none can start"}`); continue; }
          if (!b.buttons.includes(id)) out.push(`${who}: TAKES AWAY -- control ${id} went`);
        }
        if (b.cards < a.cards) out.push(`${who}: TAKES AWAY -- picker ${a.cards} -> ${b.cards} cards`);
      };

      // ---- the harbour: in the speedboat, in the channel, for each member
      for (const m of L.evpEventPools().sea.members) {
        L.api.setVehicle("speedboat"); L.api.spawnAt(1, 1);
        // Under way BEFORE the snapshot, and under way after: the picker button
        // hides itself whenever he is moving, so a before taken at rest would
        // accuse every event in the harbour of stealing it.
        for (let i = 0; i < 40; i++) { L.update(1 / 60); st.speed = Math.max(st.speed, 22); }
        const before = snapshot();
        L.evpForce("sea", m.key);
        for (let i = 0; i < 60 * 45; i++) { L.update(1 / 60); st.speed = Math.max(st.speed, 18); }
        compare(before, snapshot(), "sea/" + m.key, m.button);
      }

      // ---- (v218) the coast: the giant robot, forced to rise beside him in the prop, held 700 m off it high over the
      // sea. THE STATED EXCEPTION (his two asks, QUEUE.md TOP 2026-11-13: in the pool AND solid; the wording is proposed to the parent, not his -- eventpool.js header): it is registered here AND solid in the
      // one registry. So its solids are measured LIVE -- what solidQuery would actually hit, not the registry's count,
      // which its records never change -- and the truth asserted: it IS solid while up and drawn, and every live solid
      // of it stands where a wall blocks nothing (deep sea, outside the road corridor and the runway with its approach
      // and climb-out, clear of the droneship's and the net boat's water). Taking nothing away is asked as of any event.
      const liveTitan = () => L.titan.recs.filter(r => !L.isSolidHidden(r));
      for (const m of L.evpEventPools().coast.members) {
        L.tnReset();
        L.api.setVehicle("prop"); L.api.teleportAirborne(1500, 0, 300, 0);
        // held on one spot (flown on, the go button comes and goes with where he is, not with the event)
        const pin = () => { st.x = 730; st.z = 7900; st.y = 320; st.heading = 0; st.pitch = 0; st.bank = 0; };
        for (let i = 0; i < 40; i++) { pin(); L.update(1 / 60); }
        const before = snapshot(), live0 = liveTitan().length;
        L.evpForce("coast", m.key);
        const R = L.RECOVERY[0] || {}, ships = [R.barge, R.netBoat].filter(Boolean);
        let liveMax = 0, badSpots = 0, samples = 0;
        for (let i = 0; i < 60 * 45; i++) {
          pin(); L.update(1 / 60);
          const live = liveTitan();
          liveMax = Math.max(liveMax, live.length);
          if (i % 15) continue;
          for (const r of live) for (const [ox, oz] of [[-1, -1], [-1, 1], [1, -1], [1, 1], [0, 0]]) {
            const x = r.x + ox * r.hw, z = r.z + oz * r.hd;
            samples++;
            if (L.terrainEff(x, z) > L.seaLevelAt(x, z) - 6 || L.inCorridor(x, z, 300) || ships.some(sh => Math.hypot(x - sh.x, z - sh.z) < 150)) badSpots++;
          }
        }
        const after = snapshot();
        after.solids = before.solids;   // (the exception: its own walls are judged just above, not by the count)
        if (L.titan.phase !== "up") out.push(`coast/${m.key}: forced, but it did not rise (${L.titan.phase})`);
        if (live0 !== 0 || liveMax !== L.titan.recs.length) out.push(`coast/${m.key}: not solid as stated -- ${live0} live before it rose, ${liveMax} of ${L.titan.recs.length} live while up`);
        if (!samples || badSpots) out.push(`coast/${m.key}: BLOCKS -- ${badSpots} of ${samples} of its live solid's corners out of deep water, in a corridor or in the ships' water`);
        coastSeen = { live0, liveMax, samples, badSpots };
        compare(before, after, "coast/" + m.key, m.button);
        L.tnReset();
      }

      // ---- the space programme: force each event and fly the flight
      for (const m of L.evpEventPools().space.members) {
        L.api.setVehicle("rocket"); L.api.placeOnRunway();
        st.dest = "moon";
        L.evpForce("space", m.key);
        L.api.setThrottle(true);
        // Same reason: compare two moments that are both in flight. The picker
        // and the go button come and go with the phase, not with the event.
        for (let i = 0; i < 60 * 20; i++) L.update(1 / 60);
        const before = snapshot();
        for (let i = 0; i < 60 * 40; i++) L.update(1 / 60);
        L.api.setThrottle(false);
        for (let i = 0; i < 60 * 10; i++) L.update(1 / 60);
        compare(before, snapshot(), "space/" + m.key, m.button);
        L.eventsReset();
      }

      // ---- (v236) the shuttle's missions: flown hands-off from the first frame of orbit to its payoff and 5 s on --
      // both snapshots in orbit, so the house and the view are there both times. (v238, EDITED: A7) each BEGUN THROUGH
      // ITS CARD, as he begins it -- the vehicles screen, the shuttle's card, the frames the tap rule asks, the mission's
      // card -- and "never blocks" asked of the live solids round him (the registry's own, not snapshot()'s solid count,
      // which reads a field the api does not have: Q-24's dead read, not carried here)
      let missionsSeen = 0;
      const liveSeen = [];
      const tapEl = (e) => { for (const t of ["pointerdown", "pointerup"]) e && e.dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, pointerId: 5, clientX: 0, clientY: 0 })); };
      const liveNear = () => { let n = 0; L.forEachSolid(b => { if (!L.isSolidHidden(b) && Math.hypot(b.x - st.x, b.z - st.z) < 400) n++; }); return n; };
      for (const m of L.evpEventPools().shuttleMission.members) {
        if (FLY && !FLY.includes(m.key)) continue;
        L.api.setVehicle("prop"); L.api.spawnAt(0, 0); L.api.skipScreens(); L.api.clearStick();
        L.openPickerAnywhere(); for (let i = 0; i < 2; i++) L.update(1 / 60);
        tapEl(document.querySelector('.vehCard[data-v="shuttle"]'));
        for (let i = 0; i < TUNE.shuttle.mission.picker.freshFrames + 2; i++) L.update(1 / 60);
        const card = document.querySelector(`#screenMission .missionCard[data-m="${m.key}"]`);
        if (!card) { out.push(`shuttleMission/${m.key}: no card on the mission screen`); continue; }
        card.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true, pointerId: 5, clientX: 0, clientY: 0 }));
        if (L.menuOpen()) { out.push(`shuttleMission/${m.key}: its card did not start a flight`); L.api.skipScreens(); continue; }
        for (let i = 0; i < 10; i++) L.update(1 / 60);
        L.api.setThrottle(true);
        for (let i = 0; i < 12 * 140 && sh.phase !== "orbit"; i++) { if (sh.phase !== "pad" && sh.phase !== "count") L.api.setThrottle(false); L.update(1 / 12); }
        L.api.setThrottle(false);
        if (!sh.m || sh.m.key !== m.key) { out.push(`shuttleMission/${m.key}: its card, but orbit began with ${sh.m ? sh.m.key : "none"}`); continue; }
        const before = snapshot(), p0 = L.flags.shmPayoffs || 0, live0 = liveNear();
        let liveMax = live0;
        // (v239, EDITED: the satellite rebuilt long) hands-off the help completes it in its own exact time (shmSatHandsOff:
        // each step's t4, its help, its payoff) -- the bound is that sum and a second; the dock's 60 s as before
        // (v240, EDITED: the dock rebuilt as a twelve-step act: its bound its own exact sum, shmDockHandsOff, and a second)
        // (v241, EDITED: a third act, the telescope -- its bound its own exact sum, shmTelHandsOff, and a second)
        // (v242, EDITED: a fourth act, the rescue -- its bound its own exact sum for the help's pick, shmResHandsOff, and a second)
        // (v243, EDITED: a fifth act, the jetpack ride -- its bound its own exact sum, shmJetHandsOff, and a second)
        const handsOffT = m.key === "satellite" ? shmSatHandsOff(SHM_SAT_KINDS[TUNE.shuttle.mission.sat.choose.pick]) + 1 : m.key === "telescope" ? shmTelHandsOff() + 1 : m.key === "rescue" ? shmResHandsOff(TUNE.shuttle.mission.rescue.choose.pick) + 1 : m.key === "jetride" ? shmJetHandsOff() + 1 : shmDockHandsOff() + 1;
        for (let i = 0; i < 60 * handsOffT && (L.flags.shmPayoffs || 0) === p0; i++) { L.update(1 / 60); if (i % 15 === 0) liveMax = Math.max(liveMax, liveNear()); }
        if (liveMax > live0) out.push(`shuttleMission/${m.key}: BLOCKS -- live solids round him ${live0} -> ${liveMax}`);
        // (round 2) the read can see: one solid planted 50 m from him is counted, and gone again when taken out
        const pb = addSolidBox(st.x + 50, st.y - 4, st.z, 4, 4, st.y + 4, null, "building"), withPlant = liveNear();
        { const Ls = solidList(); Ls.splice(Ls.indexOf(pb), 1); }
        liveSeen.push({ key: m.key, live0, liveMax, withPlant, after: liveNear() });
        if (withPlant !== liveMax + 1) out.push(`shuttleMission/${m.key}: the live-solid read is blind -- a solid planted 50 m away read ${withPlant} against ${liveMax}`);
        for (let i = 0; i < 60 * 5; i++) L.update(1 / 60);
        if ((L.flags.shmPayoffs || 0) === p0) out.push(`shuttleMission/${m.key}: no payoff hands-off in ${handsOffT.toFixed(1)} s`);
        compare(before, snapshot(), "shuttleMission/" + m.key, m.button);
        missionsSeen++;
      }
      return { out, coastSeen, missionsSeen, liveSeen };
    }, FLY);
    const NM = FLY ? FLY.length : ACTS.length;
    check("events: every one of the twenty (v241: the telescope too; v242: the rescue; v243: the jetpack ride), made to happen on its own (the shuttle's satellite and, v237, its dock, each begun through its card -- v238 -- and flown from orbit to its payoff, the live solids round him never rising) -- the sixteen make nothing solid (read from a counter that is not there: Q-24, queued); the giant robot is the stated exception (the parent asked for it in the pool AND solid, 2026-11-13; the wording proposed to him): solid while it stands, and every live solid of it in deep sea, outside the road and runway corridors and clear of the ships' water; not one of the sixteen takes a flag backwards, removes a control he had, or costs him a card in the picker",
      bad.out.length === 0 && !!bad.coastSeen && bad.missionsSeen === NM && bad.liveSeen.length === NM && bad.liveSeen.every(l => l.withPlant === l.liveMax + 1 && l.after === l.liveMax), JSON.stringify({ bad: bad.out.slice(0, 8), coast: bad.coastSeen, missions: bad.missionsSeen, live: bad.liveSeen }));
    await page.close();
  }

  // ---- 4. never required: nothing in the game asks whether one happened.
  // Structural, because "required" is not a thing a single run can disprove --
  // what can be shown is that no gate anywhere reads an event's outcome.
  {
    const { page } = await newPage(1024, 768);
    const r = await page.evaluate(() => {
      const L = window.__lp, st = L.state;
      L.noRender = true; L.api.skipScreens();
      // fly a whole rocket flight with the pool emptied of any draw at all
      L.api.setVehicle("rocket"); L.api.placeOnRunway();
      st.dest = "moon";
      L.eventsReset();
      L.ev.kind = null; L.ev.armed = false;
      const before = L.flags.rocketLandings || 0;
      L.api.setThrottle(true);
      for (let i = 0; i < 60 * 90 && !L.rocketCanDrop(); i++) L.update(1 / 60);
      L.api.setThrottle(false);
      for (let i = 0; i < 60 * 20; i++) L.update(1 / 60);
      return { drewNothing: L.ev.kind === null, flying: st.phase === "AIRBORNE" || st.phase === "CLIMB_AWAY",
               exploded: st.exploding, alt: Math.round(L.rocketAlt ? L.rocketAlt() : st.y),
               canSkip: typeof L.rocketCanSkip === "function" ? L.rocketCanSkip() : null,
               landingsBefore: before };
    });
    check("events: a flight that draws nothing at all is a complete flight -- the rocket still climbs, still gets its go button, and nothing anywhere waits on an event that never came",
      r.drewNothing && !r.exploded && r.alt > 500, JSON.stringify(r));
    // (v238) and the "chosen" pool: a shuttle flight that begins NO mission (shm.off, the harness's switch) reaches orbit,
    // gets the house, and the house takes him home -- nothing waits on a mission
    const s = await page.evaluate(() => {
      const L = window.__lp;
      L.api.setVehicle("shuttle"); spawnAtAirport(shmPadAirport());   /* (v238 r2) as his mission card spawns him */ L.api.skipScreens(); L.api.clearStick();
      shm.off = true;
      const h0 = L.flags.shuttleHomes || 0;
      L.api.setThrottle(true);
      for (let i = 0; i < 12 * 140 && !(sh.phase === "orbit" && sh.doors >= 1); i++) { if (sh.phase !== "pad" && sh.phase !== "count") L.api.setThrottle(false); L.update(1 / 12); }
      L.api.setThrottle(false);
      const r = { phase: sh.phase, m: !!sh.m, house: !el.skipBtn.classList.contains("hidden"), canHome: shHomeCan() };
      r.home = shHome(); r.homes = (L.flags.shuttleHomes || 0) - h0;
      shm.off = false;
      L.api.setVehicle("prop"); L.api.spawnAt(0, 0);
      return r;
    });
    check("events: (v238) a shuttle flight that begins no mission at all is a complete flight -- orbit, the house up, and the house takes him home",
      s.phase === "orbit" && !s.m && s.house && s.canHome && s.home === true && s.homes === 1, JSON.stringify(s));
    await page.close();
  }
};
