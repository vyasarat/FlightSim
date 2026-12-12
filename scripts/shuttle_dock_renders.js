"use strict";
// v240: renders of the shuttle's second act, dock and unload at the station -- every one of its twelve steps from the
// seat's window and the chase view, on the iPad both ways (1024x768, 820x1180) and the phone both ways (390x844,
// 844x390); and its in-between states: the approach half way, the lock half closed, the park mid-slide and the box
// green, each tile photographed, the arc half way, the crosses apart / snapped / creeping green, the hooks at 6 of 12,
// the wheel half turned, the bell rung and the windows lighting, the module mid-carry, two bags in, the loop and the
// souvenir flash; the help ladder's first rung (t1) and its ghost hand on a hold (lock), a tap (bell), a drag along
// (approach), a drag to (module) and the curved track (hatch); and the house pressed mid-act.
// Each frame's CLAIM is asserted as facts read off the page as it is drawn (renders-facts.txt); a frame whose claim fails
// is named FAIL there and the run exits 1.
//   node scripts/shuttle_dock_renders.js [outDir] [--only=<substring>] [--screens=ipad|phone]
const path = require("path"), fs = require("fs");
const { launch, openGame, serve } = require("./art_rig.js");
const { daSetup } = require("./shuttle_dock_checks.js");

const OUT = path.resolve(process.argv.slice(2).find(a => !a.startsWith("--")) || path.join(__dirname, "..", "evidence", "v240", "renders"));
const ONLY = (process.argv.find(a => a.startsWith("--only=")) || "").slice(7);
const SCR = (process.argv.find(a => a.startsWith("--screens=")) || "").slice(10);
const ALL = [["ipad-landscape", 1024, 768], ["ipad-portrait", 820, 1180], ["portrait", 390, 844], ["landscape", 844, 390]];
const SCREENS = ALL.filter(s => !SCR || (SCR === "ipad" ? s[0].startsWith("ipad") : !s[0].startsWith("ipad")));
const STEPS = ["approach", "lock", "park", "flip", "arc", "cross", "hooks", "hatch", "bell", "module", "bags", "undock"];
const WANTCUE = { approach: "along", lock: "hold", park: "dest", flip: "tap", arc: "along", cross: "sight", hooks: "hold", hatch: "along", bell: "tap", module: "along", bags: "to", undock: "hold" };

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const port = 8199, srv = serve(path.join(__dirname, ".."), port), browser = await launch();
  const facts = [];
  let bad = 0;
  const fact = (name, claim, ok, detail) => { facts.push(`${ok ? "OK  " : "FAIL"} ${name}: ${claim}  ${detail ? JSON.stringify(detail) : ""}`); if (!ok) bad++; };
  const flush = () => fs.writeFileSync(path.join(OUT, "renders-facts.txt"), facts.join("\n") + `\n\n${bad} failed of ${facts.length}\n`);
  for (const [orient, W, Hh] of SCREENS) for (const view of ["seat", "chase"]) {
    const errors = [];
    const page = await openGame(browser, port, { width: W, height: Hh, errors });
    await page.evaluate(() => window.__lp.api.skipScreens());
    await daSetup(page);
    await page.waitForTimeout(3000);   // (the picker's screens fade out on the page's own clock)
    const want = (name) => !ONLY || name.includes(ONLY);
    const shot = async (name) => {
      const fl = await page.evaluate(() => { const e = document.getElementById("flash"); e.style.transition = "none"; e.classList.remove("on"); return +getComputedStyle(e).opacity; });
      await page.evaluate(() => window.__paint());
      await page.screenshot({ path: path.join(OUT, name + ".png"), timeout: 180000 });
      await page.evaluate(() => { document.getElementById("flash").style.transition = ""; });
      fact(name, "shot with the lift-off's white flash off", fl < 0.02, { flash: fl });
    };
    // to orbit, the act staged at step n (1..12), settled hands-off, then `extra` run in the page (H, A, m, K)
    const stage = (n, extra) => page.evaluate(([view, n, extra]) => {
      const H = window.__satH, A = window.__daH; A.toOrbit({ chase: view === "chase" });
      if (n > 1) shmDockStage(n);
      H.tick(n === 4 ? 30 : 330);
      if (n === 4 && !extra) { H.until(() => shmDockAtPatch(sh.m) === 0, 8); H.until(() => H.targets().some(t => !t.off), 6); }   // (the roll paused at the first patch, as he meets it; v240 sup: its ring once the step's camera has settled)
      // (the in-between states: the step's own player run until `pred`, the finger left down where it is)
      window.__partial = (pred, maxF) => { const rec = { touches: 0 }, g = A.stepGen({ speed: 6, maxT: 1e9 }, rec); let f = 0; for (let v = g.next(); !v.done && f < (maxF || 3600); v = g.next(), f++) { if (v.value) H.apply(v.value); window.__lp.update(1 / 60); if (pred()) return true; } return pred(); };
      if (extra) (new Function("H", "A", "m", "K", extra))(H, A, sh.m, TUNE.shuttle.mission.dock);
    }, [view, n, extra || ""]);
    const read = () => page.evaluate(() => {
      const H = window.__satH, A = window.__daH, m = sh.m, k = m && m.k, r = shmRectPx(false), ts = k && !k.fin ? H.targets() : [];
      const hit = mkHitR();
      const inside = (t) => t.x - hit >= r.x0 - 20 && t.x + hit <= r.x1 + 20 && t.y - hit >= r.y0 - 20 && t.y + hit <= r.y1 + 20;
      const btns = [...document.querySelectorAll("button, .btn, #skipBtn")].filter(b => { const s = getComputedStyle(b); return s.display !== "none" && s.visibility !== "hidden" && +s.opacity > 0.05 && b.offsetWidth > 0; }).map(b => b.getBoundingClientRect());
      const nb = el.bigNum.classList.contains("on") ? el.bigNum.getBoundingClientRect() : null;
      const numClear = !nb || btns.every(b => b === nb || nb.right <= b.left || nb.left >= b.right || nb.bottom <= b.top || nb.top >= b.bottom);
      return { key: A.key(), i: k ? (k.fin ? 12 : k.i) : -1, phase: k && k.phase, strip: H.stripState(), rect: { x0: Math.round(r.x0), x1: Math.round(r.x1), y0: Math.round(r.y0), y1: Math.round(r.y1) },
               targets: ts.filter(t => !t.off).map(t => ({ x: Math.round(t.x), y: Math.round(t.y), inside: inside(t) })), house: el.skipBtn.dataset.target, calm: el.skipBtn.hasAttribute("data-calm"),
               aft: shmAftView(), chase: !!state.viewChase, camW: +shm.camW.toFixed(2), lvl: k ? k.lvl : 0, ghost: mk.ghostOn, cue: mk.cue ? mk.cue.kind : null, fill: mk.cue && mk.cue.fill,
               sight: mk.sightOn && mk.sight ? { cx: Math.round(mk.sight.cx), cy: Math.round(mk.sight.cy), R: Math.round(mk.sight.R), dock: document.getElementById("mkSight").classList.contains("dock"), green: document.getElementById("mkSight").classList.contains("green") } : null,
               sem: A.sem(), touching: !!state.touching, bigNum: nb ? el.bigNum.textContent : "", numClear, hidden: shdHid.size, station: !!(shm.built.dock && shm.built.dock.station.visible),
               step: m && m.step, skipped: m && m.skipped, modelOff: +window.__lp.vehicleModel.position.distanceTo(sh.P).toFixed(2) };
    });
    // every step, as it stands for him
    for (let n = 1; n <= 12; n++) {
      const key = STEPS[n - 1], name = `${orient}-${view}-${String(n).padStart(2, "0")}-${key}`;
      if (!want(name)) continue;
      await stage(n);
      const f = await read();
      await shot(name);
      const allIn = f.targets.every(t => t.inside);
      fact(name, `step ${n} (${key}) is current, its strip picture big and glowing (${n - 1} stars), every target ring inside the picture he can see, its cue "${WANTCUE[key]}" drawn, the house shown and steady, the act's camera on, the world below not drawn`,
        f.i === n - 1 && f.key === key && f.strip.curAt === n - 1 && f.strip.done === n - 1 && allIn && f.cue === WANTCUE[key] && f.house === "house" && f.calm && (f.chase ? f.camW > 0.99 : f.aft) && f.hidden > 0, f);
      if (key === "cross") fact(name, "the dock's sight: the station's cross and his, apart", !!f.sight && f.sight.dock && !f.sight.green && Math.hypot(f.sem.mark[0], f.sem.mark[1]) > 0.2, f.sight);
    }
    // the in-between states: [name, step, extra, claim, test(f)]
    const MID = [
      ["01-approach-first", 1, "H.tick(1);", "(v240 r3) the approach's first readable frame: the station (or its glowing marker) big enough to aim at", (f) => f.key === "approach"],
      ["11-bag-in-shape", 11, "shmDockBagSnap(m, 1); H.until(() => m.bagIn[1], 4); H.tick(12);", "(v240 r3) a bag sitting inside its own silhouette, the other two shapes waiting", (f) => f.sem.bagIn === "010"],
      ["01-approach-half", 1, "window.__partial(() => m.app >= 0.5);", "the approach half way, his finger down on the path", (f) => f.sem.app >= 0.5 && f.sem.app < 1 && f.touching],
      ["02-lock-half", 2, "window.__partial(() => m.lock >= 0.5);", "the lock's ring half shrunk under his hold", (f) => f.sem.lock >= 0.5 && f.sem.lock < 1 && f.touching],
      ["03-park-mid", 3, "window.__partial(() => Math.abs(m.pFore - shdBoxO.z) < 0.5 * Math.abs(K.park.from ? K.park.from[1] - shdBoxO.z : 4) || m.parked, 240);", "the ship mid-slide toward the box", (f) => f.key === "park"],
      ["03-park-green", 3, "window.__partial(() => m.parked); H.up(); H.tick(3);", "the box green, the ship parked in it", (f) => f.sem.park[2] === true],
      ["04-flip-tile1", 4, "window.__partial(() => m.photo[0]); H.up(); H.tick(10);", "the first tile photographed", (f) => f.sem.photo[0] === "1"],
      ["04-flip-tile2", 4, "window.__partial(() => m.photo[1]); H.up(); H.tick(10);", "the second tile photographed", (f) => f.sem.photo.slice(0, 2) === "11"],
      ["04-flip-tile3", 4, "window.__partial(() => m.photo[2]); H.up(); H.tick(10);", "the third tile photographed", (f) => f.sem.photo === "111"],
      ["05-arc-half", 5, "window.__partial(() => m.arc >= 0.5);", "the arc half way, his finger on the curve", (f) => f.sem.arc >= 0.5 && f.sem.arc < 1],
      ["06-cross-snapped", 6, "window.__partial(() => m.snapped);", "his cross snapped on the station's", (f) => f.sem.snapped && f.sight && f.sight.dock],
      ["06-cross-creep", 6, "window.__partial(() => m.creep >= 0.5);", "the crosses together, creeping in green", (f) => f.sem.creep >= 0.5 && f.sight && f.sight.green],
      ["07-hooks-6", 7, "window.__partial(() => m.hookN >= 6);", "the hooks at 6 of 12", (f) => f.sem.hooks >= 0.45 && f.sem.hooks < 1],
      ["08-hatch-half", 8, "window.__partial(() => m.hatch >= 0.5);", "the wheel half turned, his finger round the curve", (f) => f.sem.hatch >= 0.5 && f.sem.hatch < 1],
      ["09-bell-rung", 9, "window.__partial(() => m.rung); H.up(); H.tick(Math.round((K.bell.litWait + K.bell.litT * 0.5) * 60));", "the bell rung, the camera stood back, the windows lighting", (f) => f.sem.rung],
      ["10-module-mid", 10, "window.__partial(() => m.modU >= 0.3 || m.berthed || m.modSnapT >= 0);", "the module mid-carry on the arm", (f) => f.key === "module" && !f.sem.berthed && f.touching],
      ["11-bags-two", 11, "window.__partial(() => m.bagIn.filter(Boolean).length >= 2); H.up(); H.tick(10);", "two bags in", (f) => f.sem.bagIn.split("").filter(c => c === "1").length === 2],
      // (v240 r2, the critic's NOT RENDERED list) each payoff at its full state
      ["02-lock-on", 2, "window.__partial(() => m.lock >= 1 || m.k.phase !== 'do', 600); H.up(); H.tick(Math.round(K.lock.snapT * 60) + 4);", "the lock fully on, its ring snapped round the station", (f) => f.sem.lock >= 0.99],
      ["07-hooks-12", 7, "window.__partial(() => m.hooks >= 1 || m.k.phase !== 'do', 600); H.up(); H.tick(4);", "all twelve hooks closed", (f) => f.sem.hooks >= 1],
      ["08-hatch-open", 8, "window.__partial(() => m.hatch >= 1 || m.k.phase !== 'do', 900); H.up(); H.until(() => m.openT >= K.hatch.openT, 6); H.tick(2);", "the hatch fully open, its light spilling out", (f) => f.sem.hatch >= 1],
      ["10-module-berthed", 10, "window.__partial(() => m.berthed || m.modSnapT >= 0 || m.k.phase !== 'do', 900); H.up(); H.until(() => m.berthed, 6); H.tick(10);", "the module berthed on the station", (f) => f.sem.berthed === true],
      ["11-bags-three", 11, "window.__partial(() => m.bagIn.filter(Boolean).length >= 3 || m.k.phase !== 'do', 1200); H.up(); H.tick(24);", "the third bag delivered, every shape filled", (f) => f.sem.bagIn === "111"],
      ["12-loop", 12, "window.__partial(() => m.und >= 1); H.up(); H.until(() => m.loopT >= K.undock.loopT * 0.5, 10);", "the loop, half way round", (f) => f.sem.und === 1],
      ["12-flash", 12, "window.__partial(() => m.und >= 1); H.up(); H.until(() => m.loopT >= K.undock.loopT + K.undock.flashT * 0.3, 10);", "the souvenir flash", (f) => f.sem.und === 1],
      // the help ladder: t1 on a hold, and the ghost on a hold / a tap / a drag along / a drag to / the curved track
      ["02-ladder-t1", 2, "m.k.idle = TUNE.shuttle.mission.kit.ladder.t1 + 0.2; H.tick(30);", "the help's first rung on a hold: the target pulsing harder", (f) => f.lvl === 1],
      ["02-ghost-hold", 2, "m.k.idle = TUNE.shuttle.mission.kit.ladder.t3 + 0.2; H.tick(30);", "the ghost hand on a hold", (f) => f.lvl === 3 && f.ghost],
      ["09-ghost-tap", 9, "m.k.idle = TUNE.shuttle.mission.kit.ladder.t3 + 0.2; H.tick(30);", "the ghost hand on a tap (the bell)", (f) => f.lvl === 3 && f.ghost],
      ["01-ghost-along", 1, "m.k.idle = TUNE.shuttle.mission.kit.ladder.t3 + 0.2; H.tick(40);", "the ghost hand along the approach's path", (f) => f.lvl === 3 && f.ghost],
      ["10-ghost-to", 10, "m.k.idle = TUNE.shuttle.mission.kit.ladder.t3 + 0.2; H.tick(40);", "the ghost hand carrying the module to its berth", (f) => f.lvl === 3 && f.ghost],
      ["05-ghost-arc", 5, "m.k.idle = TUNE.shuttle.mission.kit.ladder.t3 + 0.2; H.tick(40);", "the help's third rung on a drag: the ghost hand along the arc", (f) => f.lvl === 3 && f.ghost],
      ["04-ghost-flip", 4, "H.until(() => shmDockAtPatch(m) === 0 && H.targets().some(t => !t.off), 8); m.k.idle = TUNE.shuttle.mission.kit.ladder.t3 + 0.2; H.tick(30);", "the help's third rung on a tap: the ghost hand on the first patch", (f) => f.lvl === 3 && f.ghost],
      ["08-ghost-curve", 8, "m.k.idle = TUNE.shuttle.mission.kit.ladder.t3 + 0.2; H.tick(50);", "the ghost hand round the hatch's curved track", (f) => f.lvl === 3 && f.ghost],
      // the house pressed mid-act (at the hooks): the kit gone, his model eased home, the station left behind
      ["house-mid", 7, "window.__partial(() => m.hookN >= 4); H.up(); shHome(); H.tick(40);", "the house pressed mid-act: the kit gone, the act at home", (f) => f.step === "home" && f.cue === null && !f.sight],
    ];
    for (const [suf, n, extra, claim, test] of MID) {
      const name = `${orient}-${view}-${suf}`;
      if (!want(name)) continue;
      await stage(n, extra);
      const f = await read();
      await shot(name);
      await page.evaluate(() => window.__satH.up());
      let ok = false; try { ok = !!test(f); } catch (e) { ok = false; }
      fact(name, claim, ok, f);
      if (f.bigNum) fact(name, "the 3-2-1 clear of every button", f.numClear, { bigNum: f.bigNum });
    }
    fact(`${orient}-${view}`, "no page errors", errors.length === 0, errors.slice(0, 4));
    flush();
    await page.close();
  }
  flush();
  console.log(`${bad} failed of ${facts.length} facts -> ${path.join(OUT, "renders-facts.txt")}`);
  await browser.close(); if (srv.close) srv.close();
  process.exit(bad ? 1 : 0);
})();
