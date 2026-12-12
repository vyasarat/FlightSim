"use strict";
// WHAT A DRAWN FRAME COSTS, AND WHAT THE RACE VENUES ADD TO IT (v179).
// Draw calls and triangles per frame -- the main pass AND the shadow pass, counted
// together (renderer.info.autoReset off around one frame) -- in the scenes he is
// really in: the runway, both cities, beside each race venue in normal play, and in
// a race on each track. For every scene, the same frame again with the venues he is
// not at hidden: what the venues cost from there. Counts, not milliseconds, so it
// runs in a shard: calls and triangles are the hardware proxy (polish_check's
// header), the same on any machine.
//
// MEASURE=1 prints the table and checks nothing (any root, old ones too).
module.exports = async function frameBudgetChecks({ newPage, check }) {
  // the frame he sees in landscape from the chase view (the budgets), and in portrait from his seat
  const run = async (w, h, chase) => {
  const { page } = await newPage(w, h);
  // (v235) the shuttle's bodies are fetched the first time he picks it: fetched here, so its scenes cost the real models
  // (asked again on every poll: modelLoad does nothing until the page's loader is there, and nothing twice)
  const landed = await page.waitForFunction(() => {
    modelLoad("shuttleOrbiter"); modelLoad("shuttleStack");
    return ["shuttleOrbiter", "shuttleStack"].every(k => modelState[k] === "ready" || modelState[k] === "failed") && modelState.shuttleOrbiter + "/" + modelState.shuttleStack;
  }, null, { timeout: 120000, polling: 250 }).then(h => h.jsonValue()).catch(e => "timeout: " + JSON.stringify(e.message).slice(0, 80));
  console.log("INFO  the shuttle's bodies: " + landed);
  const res = await page.evaluate((chase) => {
    const L = window.__lp, S = L.state, R = L.race || (typeof race !== "undefined" ? race : null);
    const paint = () => {
      L.noRender = false;
      const q = window.__rafQueue; window.__rafQueue = [];
      window.__simTime += 1000 / 60;
      if (q.length) q[q.length - 1](window.__simTime);
      L.noRender = true;
    };
    // one frame, everything it drew: shadow pass + main pass
    const count = () => {
      const info = L.renderer.info, was = info.autoReset;
      paint();                                 // the frame before settles visibility
      info.autoReset = false; info.reset();
      paint();
      const out = { calls: info.render.calls, tris: info.render.triangles };
      info.autoReset = was;
      return out;
    };
    // the venue objects: every Object3D a venue keeps
    const ids = R && R.venues ? Object.keys(R.venues) : [];
    const objsOf = id => {
      const v = R.venues[id], out = [];
      for (const k in v) if (v[k] && v[k].isObject3D && !out.includes(v[k])) out.push(v[k]);
      return out;
    };
    // the venues' share: the same frame with them hidden (but the one he races on)
    // (and, with everything shown, whether the cull hid anything the fog leaves in sight)
    const inSight = () => {
      if (!R || !R.cull) return { bad: 0, culled: 0 };
      // as the fog counts it: every corner of the piece's box in the camera's own space, and
      // the fog factor at the one with the least depth (three.js: smoothstep near..far on -z)
      const far = L.scene.fog.far, cam = L.camera, V = new THREE.Vector3();
      cam.updateMatrixWorld(); const inv = cam.matrixWorldInverse;
      let bad = 0, culled = 0;
      for (const c of R.cull) {
        if (c.m.layers.mask !== 0) continue;
        culled++;
        const b = c.box; let dmin = Infinity;
        for (let k = 0; k < 8; k++) {
          V.set(k & 1 ? b.max.x : b.min.x, k & 2 ? b.max.y : b.min.y, k & 4 ? b.max.z : b.min.z).applyMatrix4(inv);
          dmin = Math.min(dmin, -V.z);
        }
        if (dmin < far) bad++;
      }
      return { bad, culled };
    };
    const share = (keep) => {
      const hid = [];
      for (const id of ids) if (id !== keep) for (const o of objsOf(id)) { hid.push([o, o.visible]); o.visible = false; }
      const off = count();
      for (const [o, v] of hid) o.visible = v;
      const on = count(), sight = inSight();
      return { calls: on.calls, tris: on.tris, venueCalls: on.calls - off.calls, venueTris: on.tris - off.tris, ...sight };
    };
    const settle = n => { for (let i = 0; i < n; i++) { S.touching = false; L.update(1 / 60); } };
    const reset = () => { if (L.raceReset) L.raceReset(); S.sky = 0; S.nightF = 0; };
    const out = {};
    // the runway, the plane on it, chase view
    reset(); L.api.setView(chase); L.api.setVehicle("prop"); L.api.placeOnRunway(); settle(120);
    out.runway = share(null);
    // each city: the car parked on the grid node nearest its middle
    for (const k of ["ny", "ca"]) {
      reset(); L.api.setView(chase); L.api.setVehicle("car"); L.api.spawnAt(0, 0); settle(10);
      const C = L.streets.cities[k], N = C.nodes;
      const cx = N.reduce((a, n) => a + n.x, 0) / N.length, cz = N.reduce((a, n) => a + n.z, 0) / N.length;
      const n = N.slice().sort((a, b) => Math.hypot(a.x - cx, a.z - cz) - Math.hypot(b.x - cx, b.z - cz))[0];
      const arm = n.arms[0], o = arm.road.a === n ? arm.road.b : arm.road.a;
      S.x = n.x; S.z = n.z; S.heading = Math.atan2(-(o.x - n.x), -(o.z - n.z));
      L.updateScenery(S.x, S.z, true);
      S.y = L.terrainEff(S.x, S.z); S.speed = 0; settle(90);
      out[k + "City"] = share(null);
    }
    // each venue: normal play beside it (race_renders' "world"), then in a race on it
    for (const id of ids) {
      reset(); L.api.setView(chase); L.api.setVehicle("car"); L.api.spawnAt(0, 0); settle(10);
      const T = R.venues[id].track, q = T.S[Math.floor(T.n * 0.55)];
      const cx = T.S.reduce((a, p) => a + p.x, 0) / T.n, cz = T.S.reduce((a, p) => a + p.z, 0) / T.n;
      const dx = q.x - cx, dz = q.z - cz, d = Math.hypot(dx, dz);
      S.x = q.x + dx / d * 45; S.z = q.z + dz / d * 45; S.heading = Math.atan2(dx, dz);
      L.updateScenery(S.x, S.z, true);
      S.y = L.terrainEff(S.x, S.z); S.speed = 0; settle(90);
      out["by:" + id] = share(id);
      reset(); L.api.setView(chase); L.api.setVehicle("car"); L.api.spawnAt(0, 0); settle(10);
      L.rcStartRace(id);
      for (let i = 0; i < 60 * 9; i++) { S.touching = R.phase !== "grid"; S.touchIsPoint = false; S.ctrlBank = 0; S.ctrlPitch = 0; L.update(1 / 60); }   // (v194: finger off through the lamps -- a rocket start would put him further along, a different frame from the one budgeted)
      out["race:" + id] = share(id);
      reset();
    }
    // (v235) the space shuttle: on its pad mid-count with the steam out, just after the boosters let go, in orbit over its Earth
    const shImported = [], orbitReached = []; let shOwn = null, shmOwn = null, shdOwn = null, shtOwn = null, shrOwn = null, shjOwn = null, shbOwn = null;
    // (v237, A7) pinned; (v238) chosen through the card's own step (shmChoose): the next orbit flies `key`
    const pinMission = (key) => { shmChoose(key); };
    {
      reset(); L.api.setView(chase); L.api.setVehicle("shuttle"); spawnAtAirport(shmPadAirport());   /* (v238 r2) as his mission card spawns him */ L.api.skipScreens(); settle(10);
      // (round 2, L6) the real bodies, or the shuttle's scenes measure a stand-in: asked of the model he is in, each scene
      shImported.push(!!(L.vehicleModel && L.vehicleModel.userData.imported));
      pinMission("satellite");
      L.api.setThrottle(true);
      for (let i = 0; i < 60 * 5 && !(sh.phase === "count" && sh.c.t <= 1.2); i++) L.update(1 / 60);
      out["shuttle:pad"] = share(null);
      for (let i = 0; i < 60 * 40 && !(sh.srbGone && sh.t >= L.TUNE.shuttle.sepT + 1); i++) L.update(1 / 60);
      L.api.setThrottle(false);
      out["shuttle:sep"] = share(null);
      // (v239, A1 restaged) the satellite's doors open under his held finger (the game's stick, held), then lifted
      for (let i = 0; i < 60 * 60 && !(sh.phase === "orbit" && sh.doors >= 1); i++) { if (sh.phase === "orbit" && sh.m && sh.m.key === "satellite") (sh.m.k && sh.m.k.ignore ? L.api.clearStick() : L.api.setStick(0, 0));   /* (a finger down as the mission begins is a stale one, ignored till it lifts: lifted once, then held) */ else S.touching = false; L.update(1 / 60); }
      L.api.clearStick(); orbitReached.push(sh.phase === "orbit" && sh.doors >= 1);
      out["shuttle:orbit"] = share(null);
      // the way home (v235): at the belly's peak glow, mid-glide among the rings, and on the runway with the chute
      // streaming -- at each kind of airport (California from orbit as it is; New York and London from an orbit moved)
      shHome();
      for (let i = 0; i < 60 * 40 && !(sh.phase === "reentry" && sh.heat >= L.TUNE.shuttle.home.glow.peak * 0.95); i++) { S.touching = false; L.update(1 / 60); }
      out["shuttle:reentry"] = share(null);
      for (let i = 0; i < 60 * 120 && !(sh.phase === "glide" && sh.w.eaten >= 5); i++) { S.touching = false; L.update(1 / 60); }
      out["shuttle:glide"] = share(null);
      // (round 2, L6) what of that frame is the shuttle's own: the same camera, the same world, his model and rings drawn or not
      {
        const info = L.renderer.info, was = info.autoReset, draw = () => { info.autoReset = false; info.reset(); L.renderer.render(L.scene, L.camera); const o = [info.render.calls, info.render.triangles]; info.autoReset = was; return o; };
        const withIt = draw(), m = L.vehicleModel, rg = sh.built.rings;
        m.visible = false; rg.visible = false; const bare = draw(); m.visible = true; rg.visible = true;
        shOwn = { calls: withIt[0] - bare[0], tris: withIt[1] - bare[1], of: withIt };
      }
      const chute = (key) => { for (let i = 0; i < 60 * 300 && !(sh.phase === "rollout" && sh.chuteT >= 1.5); i++) { S.touching = false; L.update(1 / 60); } out[key] = share(null); };
      chute("shuttle:chute:ca");
      for (const [key, z, h] of [["shuttle:chute:ny", -2000, Math.PI], ["shuttle:chute:ldn", 5300, Math.PI]]) {
        reset(); L.api.setView(chase); L.api.setVehicle("shuttle"); spawnAtAirport(shmPadAirport());   /* (v238 r2) as his mission card spawns him */ L.api.skipScreens(); settle(10);
        shImported.push(!!(L.vehicleModel && L.vehicleModel.userData.imported));
        pinMission("satellite");
        L.api.setThrottle(true);
        for (let i = 0; i < 12 * 140 && !(sh.phase === "orbit" && sh.doors >= 1); i++) { if (sh.phase !== "pad" && sh.phase !== "count") L.api.setThrottle(false); if (sh.phase === "orbit" && sh.m && sh.m.key === "satellite") (sh.m.k && sh.m.k.ignore ? L.api.clearStick() : L.api.setStick(0, 0));   /* (a finger down as the mission begins is a stale one, ignored till it lifts: lifted once, then held) */ L.update(1 / 12); }
        L.api.setThrottle(false); L.api.clearStick(); orbitReached.push(sh.phase === "orbit" && sh.doors >= 1);
        S.x = 0; S.z = z; sh.az = h; sh.look.yaw = sh.look.pitch = 0;
        shBasisQ(new THREE.Vector3(-Math.sin(h), 0, -Math.cos(h)), new THREE.Vector3(0, 1, 0), sh.qOrb); sh.qSep.copy(sh.qOrb);
        for (let i = 0; i < 40; i++) L.update(1 / 60);
        shHome();
        chute(key);
      }
      // (v236) the mission's payoff, hands-off from the pad: the flash and the sparks at their peak, the arm, the lit
      // satellite; and what of that frame is the mission's (the same camera, its things drawn or not)
      reset(); L.api.setView(chase); L.api.setVehicle("shuttle"); spawnAtAirport(shmPadAirport());   /* (v238 r2) as his mission card spawns him */ L.api.skipScreens(); settle(10);
      shImported.push(!!(L.vehicleModel && L.vehicleModel.userData.imported));
      pinMission("satellite");
      L.api.setThrottle(true);
      for (let i = 0; i < 12 * 140 && sh.phase !== "orbit"; i++) { if (sh.phase !== "pad" && sh.phase !== "count") L.api.setThrottle(false); L.update(1 / 12); }
      L.api.setThrottle(false);
      // (v239, EDITED: the satellite rebuilt long) its heaviest frames, each staged by the harness's door and asserted: the
      // three satellites in the bay to choose from (the doors open), a wing half unrolled on the arm, and the payoff --
      // the booster climbing away, the picture on the control screen; the mission's own share of each (its things drawn
      // or not), the worst kept
      const shmMeasure = (n) => {
        const info = L.renderer.info, was = info.autoReset, draw = () => { info.autoReset = false; info.reset(); L.renderer.render(L.scene, L.camera); const o = [info.render.calls, info.render.triangles]; info.autoReset = was; return o; };
        const B = shm.built.satellite, arm = L.vehicleModel.userData.arm;
        const things = [arm].concat(B.things.map(t => t[1])), vis = things.map(o => o.visible);
        const withIt = draw();
        things.forEach(o => { o.visible = false; }); const bare = draw(); things.forEach((o, i) => { o.visible = vis[i]; });
        return { n, calls: withIt[0] - bare[0], tris: withIt[1] - bare[1], of: withIt, step: sh.m && sh.m.step + "/" + sh.m.k.phase, drawn: B.things.filter(t => t[1].visible).map(t => t[0]) };
      };
      const shmFrames = [];
      const ndc = (p) => [p.x / innerWidth * 2 - 1, 1 - p.y / innerHeight * 2];
      shmSatStage(2, 0); for (let i = 0; i < 60 * 5; i++) L.update(1 / 60);
      shmFrames.push(shmMeasure(2));
      shmSatStage(7, 1); for (let i = 0; i < 60 * 4; i++) L.update(1 / 60); sh.m.wing[0] = 0.5; L.update(1 / 60);
      shmFrames.push(shmMeasure(7));
      shmSatStage(10, 2); for (let i = 0; i < 60 * 4; i++) L.update(1 / 60);
      { const t = sh.m.k.rows[9].targets(sh.m)[0], q = ndc(t); L.api.setTouch(q[0], q[1]); for (let i = 0; i < 60 * 6 && !sh.m.fired; i++) L.update(1 / 60); L.api.clearStick(); }
      for (let i = 0; i < 60 * 2; i++) L.update(1 / 60);
      out["shuttle:mission"] = share(null);
      shmFrames.push(shmMeasure(11));
      const worst = shmFrames.reduce((a, b) => b.calls > a.calls ? b : a);
      shmOwn = { calls: worst.calls, tris: Math.max(...shmFrames.map(f => f.tris)), frames: shmFrames,
                 ok: shmFrames[0].step === "choose/do" && shmFrames[0].drawn.filter(d => /^satellite/.test(d)).length === 3 && shmFrames[1].step === "wings/do" && shmFrames[2].step === "booster/pay" && shmFrames[2].drawn.includes("star") && shmFrames[2].drawn.includes("control screen") };
      // (v237) the dock, hands-off from the pad: in the aim (the station, the collar, the hoop) and at its payoff (docked,
      // the joint's sparks, the station lighting up); what of each frame is the dock's own (its things drawn or not)
      reset(); L.api.setView(chase); L.api.setVehicle("shuttle"); spawnAtAirport(shmPadAirport());   /* (v238 r2) as his mission card spawns him */ L.api.skipScreens(); settle(10);
      pinMission("dock");
      L.api.setThrottle(true);
      for (let i = 0; i < 12 * 140 && sh.phase !== "orbit"; i++) { if (sh.phase !== "pad" && sh.phase !== "count") L.api.setThrottle(false); L.update(1 / 12); }
      L.api.setThrottle(false);
      const dockOwn = () => {
        const info = L.renderer.info, was = info.autoReset, draw = () => { info.autoReset = false; info.reset(); L.renderer.render(L.scene, L.camera); const o = [info.render.calls, info.render.triangles]; info.autoReset = was; return o; };
        const D = shm.built.dock, col = L.vehicleModel.userData.collar;
        // (v240, EDITED: the act's things -- v237's hoop gone)
        const things = [col, D.station, D.lockRing, D.lockEdge, D.box, D.sweep, D.dish, D.module, D.sparks, D.flash, D.spill, ...D.bags].filter(Boolean), vis = things.map(o => o.visible);
        const withIt = draw();
        things.forEach(o => { o.visible = false; }); const bare = draw(); things.forEach((o, i) => { o.visible = vis[i]; });
        return { calls: withIt[0] - bare[0], tris: withIt[1] - bare[1], of: withIt, step: sh.m && sh.m.key === "dock" && sh.m.step, station: D.station.visible, module: D.module.visible, bags: D.bags.some(b => b.visible), sparks: D.sparks.visible, collar: !!col && col.visible };
      };
      // (v240, EDITED: the act staged by its door) at the contact's sparks (step 6's payoff), and with the module on the
      // arm and the bags out (step 11, the most of its things drawn at once)
      for (let i = 0; i < 60 * 20 && !(sh.doors >= 1); i++) { S.touching = false; L.update(1 / 60); }   // (the bay open: the collar up)
      shmDockStage(6); sh.m.k.rows[5].end(sh.m); for (let i = 0; i < 20; i++) { S.touching = false; L.update(1 / 60); }
      shdOwn = { aim: dockOwn() };
      shmDockStage(11); for (let i = 0; i < 30; i++) { S.touching = false; L.update(1 / 60); }
      out["shuttle:dock"] = share(null);
      shdOwn.lit = dockOwn();
      // (v241) the telescope, as the dock: with the gyros out (the telescope and all on it, the bay's things, the astronaut
      // and its tether, the old camera in the rack -- the most of its things drawn at once) and at its payoff (risen, the
      // picture sharpening); what of each frame is its own
      reset(); L.api.setView(chase); L.api.setVehicle("shuttle"); spawnAtAirport(shmPadAirport()); L.api.skipScreens(); settle(10);
      pinMission("telescope");
      L.api.setThrottle(true);
      for (let i = 0; i < 12 * 140 && sh.phase !== "orbit"; i++) { if (sh.phase !== "pad" && sh.phase !== "count") L.api.setThrottle(false); L.update(1 / 12); }
      L.api.setThrottle(false);
      const telOwn = () => {
        const info = L.renderer.info, was = info.autoReset, draw = () => { info.autoReset = false; info.reset(); L.renderer.render(L.scene, L.camera); const o = [info.render.calls, info.render.triangles]; info.autoReset = was; return o; };
        const T = shm.built.telescope, things = T.things.map(([, o]) => o), vis = things.map(o => o.visible);
        const withIt = draw();
        things.forEach(o => { o.visible = false; }); const bare = draw(); things.forEach((o, i) => { o.visible = vis[i]; });
        return { calls: withIt[0] - bare[0], tris: withIt[1] - bare[1], of: withIt, step: sh.m && sh.m.key === "telescope" && sh.m.step, drawn: T.things.filter(([, o]) => o.visible).map(([n]) => n) };
      };
      for (let i = 0; i < 60 * 20 && !(sh.doors >= 1); i++) { S.touching = false; L.update(1 / 60); }
      shmTelStage(9); for (let i = 0; i < 30; i++) { S.touching = false; L.update(1 / 60); }
      shtOwn = { gyros: telOwn() };
      shmTelStage(10); sh.m.k.rows[9].end(sh.m); sh.m.k.phase = "pay"; sh.m.k.payT = 0; sh.m.lidT = TUNE.shuttle.mission.tele.release.lidT; sh.m.picT = 1; for (let i = 0; i < 20; i++) { S.touching = false; L.update(1 / 60); }
      out["shuttle:telescope"] = share(null);
      shtOwn.pic = telOwn();
      // (v242) the rescue, as the telescope: with the plugs out (the satellite and all on it, the astronaut, its tether, the
      // jetpack and probe, the three plugs on their cables, the bay's things -- the most of its things drawn at once) and at
      // its boost payoff (the flame roaring as it climbs); what of each frame is its own
      reset(); L.api.setView(chase); L.api.setVehicle("shuttle"); spawnAtAirport(shmPadAirport()); L.api.skipScreens(); settle(10);
      pinMission("rescue");
      L.api.setThrottle(true);
      for (let i = 0; i < 12 * 140 && sh.phase !== "orbit"; i++) { if (sh.phase !== "pad" && sh.phase !== "count") L.api.setThrottle(false); L.update(1 / 12); }
      L.api.setThrottle(false);
      const resOwn = () => {
        const info = L.renderer.info, was = info.autoReset, draw = () => { info.autoReset = false; info.reset(); L.renderer.render(L.scene, L.camera); const o = [info.render.calls, info.render.triangles]; info.autoReset = was; return o; };
        const T = shm.built.rescue, things = T.things.map(([, o]) => o), vis = things.map(o => o.visible);
        const withIt = draw();
        things.forEach(o => { o.visible = false; }); const bare = draw(); things.forEach((o, i) => { o.visible = vis[i]; });
        return { calls: withIt[0] - bare[0], tris: withIt[1] - bare[1], of: withIt, step: sh.m && sh.m.key === "rescue" && sh.m.step, drawn: T.things.filter(([, o]) => o.visible).map(([n]) => n) };
      };
      for (let i = 0; i < 60 * 20 && !(sh.doors >= 1); i++) { S.touching = false; L.update(1 / 60); }
      shmResStage(SHI.plugs + 1); for (let i = 0; i < 30; i++) { S.touching = false; L.update(1 / 60); }
      shrOwn = { plugs: resOwn() };
      shmResStage(SHR_STEPS.length, "boost"); sh.m.k.rows[SHI.finish].end(sh.m); sh.m.k.phase = "pay"; sh.m.k.payT = 0; sh.m.climbT = 0.6; for (let i = 0; i < 20; i++) { S.touching = false; L.update(1 / 60); }
      out["shuttle:rescue"] = share(null);
      shrOwn.fire = resOwn();
      // (v243) the jetpack ride, as the rescue: at its stars (the astronaut out on its tether, the line drawn through the
      // stars, the cities lit below, the bay's things -- the most of its things drawn at once) and at its sunrise payoff
      reset(); L.api.setView(chase); L.api.setVehicle("shuttle"); spawnAtAirport(shmPadAirport()); L.api.skipScreens(); settle(10);
      pinMission("jetride");
      L.api.setThrottle(true);
      for (let i = 0; i < 12 * 140 && sh.phase !== "orbit"; i++) { if (sh.phase !== "pad" && sh.phase !== "count") L.api.setThrottle(false); L.update(1 / 12); }
      L.api.setThrottle(false);
      const jetOwn = () => {
        const info = L.renderer.info, was = info.autoReset, draw = () => { info.autoReset = false; info.reset(); L.renderer.render(L.scene, L.camera); const o = [info.render.calls, info.render.triangles]; info.autoReset = was; return o; };
        const T = shm.built.jetride, things = T.things.map(([, o]) => o), vis = things.map(o => o.visible);
        const withIt = draw();
        things.forEach(o => { o.visible = false; }); const bare = draw(); things.forEach((o, i) => { o.visible = vis[i]; });
        return { calls: withIt[0] - bare[0], tris: withIt[1] - bare[1], of: withIt, step: sh.m && sh.m.key === "jetride" && sh.m.step, drawn: T.things.filter(([, o]) => o.visible).map(([n]) => n) };
      };
      for (let i = 0; i < 60 * 20 && !(sh.doors >= 1); i++) { S.touching = false; L.update(1 / 60); }
      shmJetStage(SHJI.stars + 1); sh.m.P.stars.u = 0.6; for (let i = 0; i < 30; i++) { S.touching = false; L.update(1 / 60); }
      shjOwn = { stars: jetOwn() };
      shmJetStage(SHJ_STEPS.length); for (let i = 0; i < 30; i++) { S.touching = false; L.update(1 / 60); } sh.m.k.rows[SHJI.sunrise].end(sh.m); sh.m.k.rows[SHJI.sunrise].onDone(sh.m); sh.m.k.phase = "pay"; sh.m.k.payT = 0; for (let i = 0; i < 90; i++) { S.touching = false; L.update(1 / 60); }
      out["shuttle:jetride"] = share(null);
      shjOwn.sun = jetOwn();
      // (v244) the big flight's own things: on a leg (the hoop, the next act's picture, the dots) and at the final's
      // chord (the star, its halo, the pictures popped into lights, the lines) -- the flight's first act (the telescope)
      // on behind, its leg and final begun by the harness (its own checks fly them by touches)
      reset(); L.api.setView(chase); L.api.setVehicle("shuttle"); spawnAtAirport(shmPadAirport()); L.api.skipScreens(); settle(10);
      try { localStorage.setItem("lp.bigNext", "2"); } catch (e) {}
      pinMission("big");
      L.api.setThrottle(true);
      for (let i = 0; i < 12 * 140 && sh.phase !== "orbit"; i++) { if (sh.phase !== "pad" && sh.phase !== "count") L.api.setThrottle(false); L.update(1 / 12); }
      L.api.setThrottle(false);
      const bigOwn = () => {
        const info = L.renderer.info, was = info.autoReset, draw = () => { info.autoReset = false; info.reset(); L.renderer.render(L.scene, L.camera); const o = [info.render.calls, info.render.triangles]; info.autoReset = was; return o; };
        const T = shb.built, things = T.things.map(([, o]) => o), vis = things.map(o => o.visible);
        const withIt = draw();
        things.forEach(o => { o.visible = false; }); const bare = draw(); things.forEach((o, i) => { o.visible = vis[i]; });
        return { calls: withIt[0] - bare[0], tris: withIt[1] - bare[1], of: withIt, ph: shb.ph, drawn: T.things.filter(([, o]) => o.visible && (!o.isInstancedMesh || o.count > 0)).map(([n]) => n) };
      };
      if (shb.on) {
        for (let i = 0; i < 60 * 3; i++) { S.touching = false; L.update(1 / 60); }
        shb.k.done[0] = true; shb.k.i = 1; shmBigLegBegin(); mk.keep = true; for (let i = 0; i < 60 * 2; i++) { S.touching = false; L.update(1 / 60); }
        shbOwn = { leg: bigOwn() };
        shb.k.i = shb.acts.length; shmBigFinalBegin(); for (let i = 0; i < 30; i++) { S.touching = false; L.update(1 / 60); }
        shmBigTap(); const F = TUNE.shuttle.mission.big.final; for (let i = 0; i < 60 * (F.windT + 3 * F.popEvery + F.lineT + 0.2); i++) { S.touching = false; L.update(1 / 60); }
        shbOwn.chord = bigOwn();
      }
      try { localStorage.removeItem("lp.bigNext"); } catch (e) {}
      reset(); L.api.setVehicle("prop"); L.api.spawnAt(0, 0); settle(5);
    }
    // what the venues hold, whole
    const held = {};
    for (const id of ids) {
      let calls = 0, tris = 0;
      for (const o of objsOf(id)) o.traverse(m => {
        if (!m.isMesh) return;
        calls++;
        const g = m.geometry, c = g.index ? g.index.count : g.attributes.position.count;
        tris += Math.round(c / 3) * (m.isInstancedMesh ? m.count : 1);
      });
      held[id] = { meshes: calls, tris };
    }
    // a start gantry the cull took off the camera is still a wall: from the runway every
    // venue's gantry is far past the fog, and the solids registry still counts its legs
    // (the grandstands are route landmarks, streamed by the landmarks' own rule, as before)
    // (a camera on the runway looking at each gantry in turn, through the cull itself)
    reset(); L.api.setView(chase); L.api.setVehicle("prop"); L.api.placeOnRunway(); settle(30);
    const solid = { culled: 0, hidden: 0 };
    if (R && R.venues && typeof rcCull === "function") {
      const eye = new THREE.PerspectiveCamera(72, 1.33, 0.6, 6000);
      for (const id in R.venues) {
        const gn = R.venues[id].gantry;
        if (gn.userData.raceDay) continue;       // (v200: a street circuit's gantry stands on race day only -- london_race_checks)
        eye.position.set(L.state.x, L.state.y + 3, L.state.z); eye.lookAt(gn.position); eye.updateMatrixWorld();
        rcCull(L.renderer, L.scene, eye);
        L.forEachSolid(b => {
          if (!b.mesh || b.mesh.parent !== gn || b.mesh.layers.mask !== 0) return;
          solid.culled++; if (isSolidHidden(b)) solid.hidden++;
        });
      }
      count();                                   // (and the game's own camera puts its masks back)
    }
    return { out, held, solid, chunk: R && R.cullStats || null, shImported, shOwn, shmOwn, shdOwn, shtOwn, shrOwn, shjOwn, shbOwn, orbitReached };
  }, chase);
  await page.close();
  res.landed = landed;
  return res;
  };
  const res = await run(1024, 768, true), seat = await run(390, 844, false);
  console.log("INFO  frame budget (calls / tris per drawn frame, shadow pass included; venue share = the venues he is not at hidden):");
  for (const [k, r] of Object.entries(res.out))
    console.log(`INFO    ${k.padEnd(12)} calls ${String(r.calls).padStart(5)}  tris ${String(r.tris).padStart(8)}   venues +${r.venueCalls} calls +${r.venueTris} tris`);
  for (const [k, h] of Object.entries(res.held)) console.log(`INFO    held ${k.padEnd(6)} ${h.meshes} meshes, ${h.tris} tris`);
  console.log("INFO  ... and in portrait from his seat:");
  for (const [k, r] of Object.entries(seat.out))
    console.log(`INFO    ${k.padEnd(12)} calls ${String(r.calls).padStart(5)}  tris ${String(r.tris).padStart(8)}   venues +${r.venueCalls} calls +${r.venueTris} tris`);
  console.log(`INFO  the shuttle's bodies in its scenes: ${JSON.stringify([res.landed, res.shImported, seat.landed, seat.shImported])}`);
  // (round 2, L6) a stand-in must fail the shuttle's scenes: they are budgets for the real bodies
  check("frame budget: the shuttle's scenes are measured on its real bodies -- both files landed and the model he is in built from them, every scene, both screens",
    [res, seat].every(r => r.landed === "ready/ready" && r.shImported.length === 4 && r.shImported.every(Boolean)), JSON.stringify([res.landed, res.shImported, seat.landed, seat.shImported]));
  console.log(`INFO  the shuttle's own share of the glide's frame: ${JSON.stringify([res.shOwn, seat.shOwn])}`);
  check("frame budget: in the glide the shuttle itself (its model and its rings, the same camera) adds at most 40 draw calls and 40k triangles -- the rest of the frame is the place (the prop there, same camera, draws more)",
    [res, seat].every(r => r.shOwn && r.shOwn.calls <= 40 && r.shOwn.tris <= 40000), JSON.stringify([res.shOwn, seat.shOwn]));
  // (v236) the shuttle's mission, at its payoff: its own things (the arm, the satellite, the flash, the sparks, the glows)
  console.log(`INFO  the shuttle mission's own share of its payoff frame: ${JSON.stringify([res.shmOwn, seat.shmOwn])}`);
  check("frame budget (v239, EDITED: the satellite rebuilt long): at its heaviest frames -- the three satellites in the bay to choose from, a wing unrolling on the arm, the payoff (the booster climbing, the picture on the control screen) -- the mission's own things add at most 58 draw calls (EDITED: was 30 before v239; round 1 raised it to 64 in order to pass; v239 r2, N1: each satellite's still parts merged into one mesh per paint and each antenna one mesh, the three now measure 52-54 with three antennas each and the drum's skirt in halves -- the cap is that plus 4; v238's one satellite measured 22) and 8k triangles, both screens -- and they ARE drawn in those frames",
    [res, seat].every(r => r.shmOwn && r.shmOwn.ok && r.shmOwn.calls > 0 && r.shmOwn.calls <= 58 && r.shmOwn.tris <= 8000), JSON.stringify([res.shmOwn, seat.shmOwn]));
  check("frame budget (v239, A1 restaged): every shuttle flight measured in orbit reached it with the bay doors open (the satellite's by his held finger)",
    [res, seat].every(r => r.orbitReached.length >= 3 && r.orbitReached.every(Boolean)), JSON.stringify([res.orbitReached, seat.orbitReached]));
  // (v237) the dock: its own things (the station: two calls, its hull and its lights; the collar: two; the hoop: two;
  // the joint's sparks: one) -- at most 7 calls and 6k triangles, in the aim and at the payoff, both screens, and drawn
  console.log(`INFO  the dock's own share: ${JSON.stringify([res.shdOwn, seat.shdOwn])} (the satellite's at its payoff: ${JSON.stringify([res.shmOwn && res.shmOwn.calls, seat.shmOwn && seat.shmOwn.calls])} calls)`);
  check("frame budget: the shuttle's dock (v237; v240, EDITED: the act) -- at the contact's sparks (the station, the collar, the sparks) at most 12 draw calls, at the bags (the station, the module, the bags and their shapes) at most 19 and never more than the satellite's own at its payoff, and 6k triangles, both screens -- and they ARE drawn in those frames",
    // (v240, EDITED: the act staged at the contact's sparks (step 6's payoff) and at the bags (the module berthed, the bags
    // out), the bay open (the collar up). v237's 7 calls RAISED, measured: 12 at the sparks (the station's hull, lights,
    // door, wheel and bell; the collar's tube and ring; the module in the bay; the sparks...), 19 at the bags (and the
    // three shapes on the rack and the three bags -- each carried, lit and dimmed alone); never more than the satellite's
    // own at its payoff (54); 6k triangles both, unchanged)
    [res, seat].every(r => r.shdOwn && r.shdOwn.aim.step === "cross" && r.shdOwn.aim.station && r.shdOwn.aim.sparks && r.shdOwn.aim.collar && r.shdOwn.lit.step === "bags" && r.shdOwn.lit.station && r.shdOwn.lit.module && r.shdOwn.lit.bags &&
      r.shdOwn.aim.calls > 0 && r.shdOwn.aim.calls <= 12 && r.shdOwn.lit.calls > 0 && r.shdOwn.lit.calls <= 19 && (!r.shmOwn || r.shdOwn.lit.calls <= r.shmOwn.calls) && [r.shdOwn.aim, r.shdOwn.lit].every(q => q.tris <= 6000)), JSON.stringify([res.shdOwn, seat.shdOwn]));
  // (v241) the telescope: its own things held under the satellite's own cap (58 calls, 8k triangles) -- no new cap
  console.log(`INFO  the telescope's own share: ${JSON.stringify([res.shtOwn, seat.shtOwn])}`);
  check("frame budget (v241): the shuttle's telescope -- with the gyros out (the telescope and its parts, the bay's things, the astronaut and its tether, the old camera in the rack) and at its payoff (the picture sharpening) -- its own things add at most the satellite's own cap (58 draw calls, 8k triangles), both screens, and they are drawn",
    [res, seat].every(r => r.shtOwn && r.shtOwn.gyros.step === "gyros" && r.shtOwn.gyros.drawn.includes("telescope") && r.shtOwn.pic.drawn.includes("picture") && [r.shtOwn.gyros, r.shtOwn.pic].every(q => q.calls > 0 && q.calls <= 58 && q.tris <= 8000)), JSON.stringify([res.shtOwn, seat.shtOwn]));
  // (v242) the rescue: its own things held under the satellite's own cap (58 calls, 8k triangles) -- no new cap
  console.log(`INFO  the rescue's own share: ${JSON.stringify([res.shrOwn, seat.shrOwn])}`);
  check("frame budget (v242): the shuttle's rescue -- with the plugs out (the satellite and all on it, the astronaut, its tether, the jetpack and probe, the plugs on their cables, the bay's things) and at its boost payoff (the flame as it climbs) -- its own things add at most the satellite's own cap (58 draw calls, 8k triangles), both screens, and they are drawn",
    [res, seat].every(r => r.shrOwn && r.shrOwn.plugs.step === "plugs" && r.shrOwn.plugs.drawn.includes("satellite") && r.shrOwn.plugs.drawn.includes("astronaut") && r.shrOwn.plugs.drawn.includes("plug0") && r.shrOwn.fire.drawn.includes("flame") && [r.shrOwn.plugs, r.shrOwn.fire].every(q => q.calls > 0 && q.calls <= 58 && q.tris <= 8000)), JSON.stringify([res.shrOwn, seat.shrOwn]));
  // (v243) the jetpack ride: its own things held under the satellite's own cap (58 calls, 8k triangles) -- no new cap
  console.log(`INFO  the ride's own share: ${JSON.stringify([res.shjOwn, seat.shjOwn])}`);
  check("frame budget (v243): the shuttle's jetpack ride -- at its stars (the astronaut out on its tether, the line through the stars, the cities below, the bay's things) and at its sunrise payoff (the sun and its band) -- its own things add at most the satellite's own cap (58 draw calls, 8k triangles), both screens, and they are drawn",
    [res, seat].every(r => r.shjOwn && r.shjOwn.stars.step === "stars" && r.shjOwn.stars.drawn.includes("astronaut") && r.shjOwn.stars.drawn.includes("tether") && r.shjOwn.stars.drawn.includes("star0") && r.shjOwn.sun.drawn.includes("sun") && [r.shjOwn.stars, r.shjOwn.sun].every(q => q.calls > 0 && q.calls <= 58 && q.tris <= 8000)), JSON.stringify([res.shjOwn, seat.shjOwn]));
  // (v244) the big flight: its own things held under the satellite's own cap (58 calls, 8k triangles) -- no new cap
  console.log(`INFO  the big flight's own share: ${JSON.stringify([res.shbOwn, seat.shbOwn])}`);
  check("frame budget (v244): the shuttle's big flight -- on a leg (the hoop, the next act's picture, the glowing dots) and at the final's chord (the star, its halo, the lights, the lines) -- its own things add at most the satellite's own cap (58 draw calls, 8k triangles), both screens, and they are drawn",
    [res, seat].every(r => r.shbOwn && r.shbOwn.leg.ph === "leg" && r.shbOwn.leg.drawn.includes("hoop") && r.shbOwn.leg.drawn.includes("dots") && r.shbOwn.chord.ph === "hero" && r.shbOwn.chord.drawn.includes("star") && r.shbOwn.chord.drawn.includes("line0") && [r.shbOwn.leg, r.shbOwn.chord].every(q => q.calls > 0 && q.calls <= 58 && q.tris <= 8000)), JSON.stringify([res.shbOwn, seat.shbOwn]));
  if (process.env.MEASURE) { check("frame budget measured", true); return; }
  const O = res.out;
  // 1. from where he is not at a venue, the venues cost (next to) nothing: on v178 they added
  // 152k triangles to the runway's frame, from 1.5 to 6.6 km off, under a fog that hid them.
  // (The runway only: from California's middle a venue piece IS in sight -- at the edge of the
  // wide screen, inside the fog by view depth, about 26k triangles -- so the cities are held by
  // their budgets in 2. and by the depth rule in 3., not by a zero share.)
  const away = [["runway", O.runway.venueCalls, O.runway.venueTris], ["seat runway", seat.out.runway.venueCalls, seat.out.runway.venueTris]];
  check("frame budget: from the runway, in landscape from the chase view and in portrait from his seat, the race venues add at " +
    "most 10 draw calls and 2,000 triangles -- fogged out, they are not drawn (v178: 39 calls and 152k triangles)",
    away.every(([, c, t]) => c <= 10 && t <= 2000), JSON.stringify(away));
  // 2. every scene inside its budget, shadow pass counted: v179's measure plus 12% (calls 8%)
  const BUDGET = {
    runway: [615, 405000], nyCity: [275, 870000], caCity: [605, 980000],
    "by:oval": [885, 865000], "race:oval": [810, 940000], "by:dunes": [905, 800000], "race:dunes": [705, 840000],
    "by:snow": [630, 790000], "race:snow": [420, 935000], "by:beach": [585, 585000], "race:beach": [410, 645000],
    "by:sky": [470, 685000], "race:sky": [360, 690000],
    // (v235) the space shuttle, v235's measure plus the same margins: on its pad mid-count (the same frame costs the heavy
    // rocket on that pad as many calls), just after its boosters let go, in orbit over its own Earth
    "shuttle:pad": [855, 885000], "shuttle:sep": [870, 910000], "shuttle:orbit": [835, 655000],
    // (v235 part B) the way home, its own measure plus the same margins: at the belly's peak glow, mid-glide among the rings,
    // and rolling out with the chute streaming at California, New York and London
    // (v236) the mission's payoff in orbit: held to the orbit's own budget
    "shuttle:mission": [835, 655000],
    // (v237 r2) the dock's own: its measure (625 calls, 455k triangles, landscape chase, the lit) plus the same margins. The
    // portrait seat frame (510) costs more than the satellite's (411) for the toy track (track.js) far below: the dock's
    // seat camera looks across (20 deg down) where the satellite's looks down (50 deg), so the track enters the frustum
    // behind the Earth's sphere -- 191 calls against 11 (probe: evidence/v237/r2/probe_calls2.txt)
    "shuttle:dock": [675, 510000],
    // (v241) the telescope's payoff: held to the dock's budget (no new cap)
    "shuttle:telescope": [675, 510000],
    // (v242) the rescue's boost payoff: held to the dock's budget (no new cap)
    "shuttle:rescue": [675, 510000],
    // (v243) the ride's sunrise: held to the dock's budget (no new cap)
    "shuttle:jetride": [675, 510000],
    "shuttle:reentry": [880, 500000], "shuttle:glide": [950, 705000], "shuttle:chute:ca": [740, 460000], "shuttle:chute:ny": [495, 450000], "shuttle:chute:ldn": [335, 546000],
  };
  const over = Object.entries(BUDGET).filter(([k, [c, t]]) => !O[k] || O[k].calls > c || O[k].tris > t)
    .map(([k, b]) => [k, O[k] ? [O[k].calls, O[k].tris] : "missing", b]);
  check("frame budget: the runway, both cities, beside each of the five venues and racing on each, and the space shuttle on its pad, at booster separation, in orbit, re-entering, gliding and rolling out at each airport (v235) -- every frame inside " +
    "its calls and triangles (beside the oval v178 drew 1.09M triangles; the budget is 865k)", over.length === 0, JSON.stringify(over));
  // 3. the cull never takes what the fog leaves in sight
  const both = [...Object.entries(O), ...Object.entries(seat.out).map(([k, r]) => ["seat " + k, r])];
  const bad = both.filter(([, r]) => r.bad > 0).map(([k, r]) => [k, r.bad]);
  const culled = both.reduce((a, [, r]) => a + r.culled, 0);
  check("frame budget: nothing of a venue the fog leaves any of in sight is ever culled -- every culled piece's nearest corner " +
    `is past the fog's far edge in view depth, as the fog counts it -- in all ${both.length} frames, both screens (${culled} culls)`,
    bad.length === 0 && culled > 0, JSON.stringify(bad));
  // 4. the cut pieces are the same triangles, and a culled grandstand is still solid
  const ch = res.chunk;
  check("frame budget: the venues' long ribbons cut into squares keep every triangle (" +
    (ch ? `${ch.before} before, ${ch.after} after, ${ch.from} meshes into ${ch.into}` : "no stats") + ")",
    !!ch && ch.before === ch.after && ch.into > ch.from, JSON.stringify(ch));
  check("frame budget: a start gantry culled off the camera is still a wall -- the solids registry asks `visible`, never the layer",
    res.solid.culled > 0 && res.solid.hidden === 0, JSON.stringify(res.solid));

  // ---- (v204) each airport's apron trucks rest on ITS apron (New York's and California's rested at z 120/160 of
  // the world, mid-country by the race venues), and no culled instanced mesh is culled by a sphere that does not
  // hold its instances (the two runways' paint was bounded at the world's origin: drawn from everywhere)
  const { page: apPage } = await newPage(1180, 820);
  const ap = await apPage.evaluate(() => {
    const L = window.__lp, T3 = window.THREE, out = { trucks: [], badCull: [] };
    for (const a of L.airports) {
      const A = L.AIRPORTS[a.idx];
      for (const v of a.vehicles) { const mz = v.mesh.position.z; out.trucks.push({ idx: a.idx, dz: Math.round(mz - A.cz), ok: Math.abs(mz - A.cz) < L.TUNE.runwayLength / 2 && Math.abs(v.homeZ - A.cz) < L.TUNE.runwayLength / 2 }); }   // (where the mesh stands, and its home)
    }
    const m4 = new T3.Matrix4(), p = new T3.Vector3();
    out.unculled = 0;
    L.scene.traverse(o => {
      // (the runways' paint: culled like everything that stays put -- never drawn from every venue)
      if (o.isInstancedMesh && o.userData.runwayPaint) { out.paint = (out.paint || 0) + 1; if (o.frustumCulled === false) out.unculled++; }
      if (o.isInstancedMesh && o.userData.runwayLights) { out.lights = (out.lights || 0) + 1; if (o.frustumCulled === false) out.unculled++; }   // (v205: the edge lights and threshold bars too)
      if (!o.isInstancedMesh || o.frustumCulled === false || !o.count) return;
      const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere();
      const sp = g.boundingSphere.clone().applyMatrix4(o.matrixWorld);
      let worst = 0;
      for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m4); p.setFromMatrixPosition(m4).applyMatrix4(o.matrixWorld); worst = Math.max(worst, p.distanceTo(sp.center) - sp.radius); }
      if (worst > 1 && out.badCull.length < 10) out.badCull.push({ name: o.name || o.material.type, count: o.count, outBy: Math.round(worst) });
    });
    return out;
  });
  check(`frame budget: every airport's apron trucks rest on its own apron (${ap.trucks.map(t => t.idx + ":" + t.dz).join(", ")} m from its middle), and the runways' paint, edge lights and threshold bars are culled (${ap.unculled} not), every culled instanced mesh's sphere holding all its instances`,
    ap.trucks.length >= 6 && ap.trucks.every(t => t.ok) && ap.badCull.length === 0 && ap.paint === 6 && ap.lights === 15 && ap.unculled === 0, JSON.stringify(ap));
  await apPage.close();
};
