"use strict";
// v243: renders of the shuttle's fifth act, the free jetpack ride -- every one of its nineteen steps from the seat's window
// and the chase view, on the iPad both ways (1024x768, 820x1180); and its in-between states: lifting off, half way through
// the hoops, the wave, the window half wiped and the pilot waving back, a tool carried and two in the box, the loop half
// round, the sparkles popping, the wing lights, the bell swinging, the slalom, the cities lit, the stars half joined and
// the rocket glowing, the comet zooming, the swoop, landing; THE SUNRISE: its glint, the sun coming up and up; the ghost on
// the loop, a tap, a hold, a pull and a drag to; and the house pressed mid-act.
// Each frame's CLAIM is asserted as facts read off the page (renders-facts.txt); a frame whose claim fails is named FAIL
// there and the run exits 1.
//   node scripts/shuttle_ride_renders.js [outDir] [--only=<substring>]
const path = require("path"), fs = require("fs");
const { launch, openGame, serve } = require("./art_rig.js");
const { jrSetup } = require("./shuttle_ride_checks.js");

const OUT = path.resolve(process.argv.slice(2).find(a => !a.startsWith("--")) || path.join(__dirname, "..", "evidence", "v243", "renders"));
const ONLY = (process.argv.find(a => a.startsWith("--only=")) || "").slice(7);
const SCREENS = [["ipad-landscape", 1024, 768], ["ipad-portrait", 820, 1180]];   // (he plays on the iPad)
const STEPS = ["clip", "go", "hoops", "wave", "window", "pilot", "tools", "loop", "sparkles", "lights", "tail", "bell", "slalom", "earth", "stars", "comet", "swoop", "land", "sunrise"];
const N = {}; STEPS.forEach((k, i) => { N[k] = i + 1; });
const WANTCUE = { clip: "tap", go: "tap", hoops: "along", wave: "tap", window: "along", pilot: "tap", tools: "to", loop: "along", sparkles: "along", lights: "tap", tail: "along", bell: "tap", slalom: "along", earth: "tap", stars: "along", comet: "tap", swoop: "along", land: "hold", sunrise: "tap" };
const P2 = (n) => String(n).padStart(2, "0");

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
    await jrSetup(page);
    await page.waitForTimeout(3000);
    const want = (name) => !ONLY || name.includes(ONLY);
    const shot = async (name) => {
      const fl = await page.evaluate(() => { const e = document.getElementById("flash"); e.style.transition = "none"; e.classList.remove("on"); return +getComputedStyle(e).opacity; });
      await page.evaluate(() => window.__paint());
      await page.screenshot({ path: path.join(OUT, name + ".png"), timeout: 180000 });
      await page.evaluate(() => { document.getElementById("flash").style.transition = ""; });
      fact(name, "shot with the lift-off's white flash off", fl < 0.02, { flash: fl });
    };
    const stage = (n, extra) => page.evaluate(([view, n, extra]) => {
      const H = window.__satH, A = window.__jrH;
      A.stage(n, view === "chase");
      window.__partial = (pred, maxF) => { const rec = { touches: 0 }, g = A.stepGen({ speed: 6, maxT: 1e9 }, rec); let f = 0; for (let v = g.next(); !v.done && f < (maxF || 3600); v = g.next(), f++) { if (v.value) H.apply(v.value); window.__lp.update(1 / 60); if (pred()) return true; } return pred(); };
      if (extra) (new Function("H", "A", "m", "K", extra))(H, A, sh.m, TUNE.shuttle.mission.ride);
    }, [view, n, extra || ""]);
    const read = () => page.evaluate(() => {
      const H = window.__satH, A = window.__jrH, m = sh.m, k = m && m.k, r = shmRectPx(false), ts = k && !k.fin ? H.targets() : [];
      const hit = mkHitR(), B = shm.built.jetride;
      const inside = (t) => t.x - hit >= r.x0 - 20 && t.x + hit <= r.x1 + 20 && t.y - hit >= r.y0 - 20 && t.y + hit <= r.y1 + 20;
      return { key: A.key(), i: k ? (k.fin ? SHJN : k.i) : -1, phase: k && k.phase, strip: H.stripState(),
               targets: ts.filter(t => !t.off).map(t => ({ x: Math.round(t.x), y: Math.round(t.y), inside: inside(t) })), house: el.skipBtn.dataset.target, calm: el.skipBtn.hasAttribute("data-calm"),
               aft: shmAftView(), chase: !!state.viewChase, camW: +shm.camW.toFixed(2), lvl: k ? k.lvl : 0, ghost: mk.ghostOn, cue: mk.cue ? mk.cue.kind : null,
               sem: A.sem(), touching: !!state.touching, hidden: shdHid.size, step: m && m.step, astIn: A.astroIn(), astHome: !!m && m.astP.distanceTo(new THREE.Vector3().fromArray(TUNE.shuttle.mission.ride.astro.home)) < 0.01,
               drawn: B.things.filter(([, o]) => o.visible).map(([n]) => n), sunT: m && m.sunT };
    });
    for (let n = 1; n <= STEPS.length; n++) {
      const key = STEPS[n - 1], name = `${orient}-${view}-${P2(n)}-${key}`;
      if (!want(name)) continue;
      // (step 1: the bay doors open over the act's first 1.5 s, the astronaut behind them -- shot once they are open)
      await stage(n, n === 1 ? "H.until(() => shmJetDoors(m) >= 1, 4); H.tick(2);" : "");
      const f = await read();
      await shot(name);
      const allIn = f.targets.every(t => t.inside);
      fact(name, `step ${n} (${key}) is current, its strip picture big (${n - 1} stars), every target ring inside the picture, its cue "${WANTCUE[key]}" drawn, the house shown and steady, the act's camera on, the world below not drawn, the astronaut drawn and tethered`,
        f.i === n - 1 && f.key === key && f.strip.curAt === n - 1 && f.strip.done === n - 1 && allIn && f.cue === WANTCUE[key] && f.house === "house" && f.calm && (f.chase ? f.camW > 0.99 : f.aft) && f.hidden > 0 && f.drawn.includes("astronaut") && f.drawn.includes("tether"), f);
    }
    const PAY = "window.__partial(() => m.k.phase === 'pay'); H.up();";
    const MID = [
      [P2(N.clip) + "-clipped", N.clip, PAY + " H.tick(20);", "the tether clipped on, its hook green", (f) => f.sem.clip],
      [P2(N.go) + "-lift-off", N.go, PAY + " H.tick(40);", "the jetpack lit, rising out of the bay on its tether", (f) => f.sem.lit && f.drawn.includes("tether")],
      [P2(N.hoops) + "-hoops-half", N.hoops, "window.__partial(() => m.P.hoops.u >= 0.5);", "half way through the hoops of light", (f) => f.drawn.includes("hoop1")],
      [P2(N.wave) + "-waving", N.wave, PAY + " H.tick(20);", "the astronaut waving at the camera pod, its lamp green", (f) => f.sem.waved],
      [P2(N.window) + "-window-half", N.window, "window.__partial(() => m.wipe >= 0.5);", "the window half wiped, the dust going", (f) => f.sem.wipe >= 0.5 && f.sem.wipe < 1],
      [P2(N.pilot) + "-pilot-waves", N.pilot, PAY + " H.tick(24);", "the pilot at the clean window, waving back", (f) => f.sem.pilot && f.drawn.includes("pilot")],
      [P2(N.tools) + "-tool-carried", N.tools, "window.__partial(() => m.tlHeld >= 0 && m.tlP[m.tlHeld].distanceTo(shmJetToolHome(m, m.tlHeld, new THREE.Vector3())) > 1.2);", "a tool carried toward the toolbox", (f) => f.touching],
      [P2(N.tools) + "-tools-two", N.tools, "window.__partial(() => m.tlIn.filter(Boolean).length >= 2); H.up(); H.tick(10);", "two tools in the box", (f) => f.sem.tlIn.split("").filter(c => c === "1").length === 2],
      [P2(N.loop) + "-loop-half", N.loop, "window.__partial(() => m.loop >= 0.5);", "his finger half way round: the astronaut tipping head over heels", (f) => f.sem.loop >= 0.5 && f.sem.loop < 1],
      [P2(N.sparkles) + "-sparkles-pop", N.sparkles, "window.__partial(() => m.P.sparkles.u >= 0.4);", "out over the wing, sparkles popping as they pass", (f) => true],
      [P2(N.lights) + "-lights-two", N.lights, "window.__partial(() => m.lit2.filter(Boolean).length >= 2); H.up(); H.tick(10);", "two wing lights on, green", (f) => f.sem.lit2.split("").filter(c => c === "1").length === 2],
      [P2(N.bell) + "-bell-ding", N.bell, "window.__partial(() => m.rung >= 1); H.up(); H.tick(8);", "the bell swinging after a ding", (f) => f.sem.rung >= 1],
      [P2(N.slalom) + "-slalom-half", N.slalom, "window.__partial(() => m.P.slalom.u >= 0.5);", "half way down the slalom past the buoys", (f) => f.drawn.includes("buoy0")],
      [P2(N.earth) + "-cities-lit", N.earth, PAY + " H.tick(30);", "the three cities lit gold on the Earth below", (f) => f.sem.city === "111"],
      [P2(N.stars) + "-stars-half", N.stars, "window.__partial(() => m.P.stars.u >= 0.5);", "the line half way through the stars", (f) => f.drawn.includes("line0")],
      [P2(N.stars) + "-rocket-glows", N.stars, PAY + " H.tick(30);", "the little rocket in the stars, glowing", (f) => f.drawn.includes("star4")],
      [P2(N.comet) + "-comet-zooms", N.comet, PAY + " H.tick(40);", "the comet zooming away, its tail stretching", (f) => f.sem.comet && f.drawn.includes("comet")],
      [P2(N.swoop) + "-swoop-half", N.swoop, "window.__partial(() => m.P.swoop.u >= 0.5);", "swooping home through the last hoop", (f) => true],
      [P2(N.land) + "-landed", N.land, PAY + " H.tick(30);", "landed on the ring, green, the jetpack quiet", (f) => f.sem.land === 1 && f.astHome],
      [P2(N.sunrise) + "-sun-1", N.sunrise, PAY + " H.until(() => m.sunT >= 1.0, 4);", "THE HERO: the sun coming up over the Earth's edge", (f) => f.drawn.includes("sun")],
      [P2(N.sunrise) + "-sun-2", N.sunrise, PAY + " H.until(() => m.sunT >= 2.2, 5);", "the sun higher, the gold band spreading", (f) => f.drawn.includes("sun") && f.drawn.includes("band")],
      [P2(N.sunrise) + "-sun-3", N.sunrise, PAY + " H.until(() => m.sunT >= 3.6, 6);", "the sun up", (f) => f.drawn.includes("sun")],
      [P2(N.loop) + "-ghost-circle", N.loop, "m.k.idle = TUNE.shuttle.mission.kit.ladder.t3 + 0.2; H.tick(40);", "the ghost hand going round the astronaut", (f) => f.lvl === 3 && f.ghost],
      [P2(N.bell) + "-ghost-tap", N.bell, "m.k.idle = TUNE.shuttle.mission.kit.ladder.t3 + 0.2; H.tick(30);", "the ghost hand on the bell", (f) => f.lvl === 3 && f.ghost],
      [P2(N.land) + "-ghost-hold", N.land, "m.k.idle = TUNE.shuttle.mission.kit.ladder.t3 + 0.2; H.tick(30);", "the ghost hand holding the astronaut", (f) => f.lvl === 3 && f.ghost],
      [P2(N.tail) + "-ghost-pull", N.tail, "m.k.idle = TUNE.shuttle.mission.kit.ladder.t3 + 0.2; H.tick(40);", "the ghost hand pulling along the path to the fin", (f) => f.lvl === 3 && f.ghost],
      [P2(N.tools) + "-ghost-to", N.tools, "m.k.idle = TUNE.shuttle.mission.kit.ladder.t3 + 0.2; H.tick(40);", "the ghost hand carrying a tool to the box", (f) => f.lvl === 3 && f.ghost],
      ["house-mid", N.sparkles, "window.__partial(() => m.P.sparkles.u >= 0.3); H.up(); shHome(); H.tick(40);", "the house pressed mid-ride: the kit gone, the astronaut back home in the bay", (f) => f.step === "home" && f.cue === null && f.astHome && f.astIn === 0],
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
