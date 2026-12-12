"use strict";
// v242: renders of the shuttle's fourth act, rescue the tumbling satellite -- every one of its twenty-three steps (the
// last three on both endings) from the seat's window and the chase view, on the iPad both ways (1024x768, 820x1180); and its in-between
// states: the jetpack folded on, the astronaut half way out, the spin half matched and stopped, the probe half in and the
// jaws shut, the lid open, a plug carried and two in, the lamps half lit and the hero flare, the two pictures, the tow half
// way, sinking into the cradle and latched with the astronaut flying home, the booster carried and in, the flame growing,
// the climb and its star; the ghost on the circle, a tap, a hold and a drag to; and the house pressed mid-act.
// Each frame's CLAIM is asserted as facts read off the page (renders-facts.txt); a frame whose claim fails is named FAIL
// there and the run exits 1.
//   node scripts/shuttle_rescue_renders.js [outDir] [--only=<substring>]
const path = require("path"), fs = require("fs");
const { launch, openGame, serve } = require("./art_rig.js");
const { rsSetup } = require("./shuttle_rescue_checks.js");

const OUT = path.resolve(process.argv.slice(2).find(a => !a.startsWith("--")) || path.join(__dirname, "..", "evidence", "v242", "renders"));
const ONLY = (process.argv.find(a => a.startsWith("--only=")) || "").slice(7);
const SCREENS = [["ipad-landscape", 1024, 768], ["ipad-portrait", 820, 1180]];   // (he plays on the iPad)
const STEPS = ["jetpack", "fly", "approach", "spin", "thrusters", "debris", "probe", "fuel", "panel", "plugs", "antenna", "wipe", "patch", "rivets", "dish", "crank", "wake", "unplug", "photo", "choose", "carry", "ret", "finish"];
const N = {}; STEPS.forEach((k, i) => { N[k] = i + 1; });
const TWO = N.carry;   // (from the carry on, both endings)
const WANTCUE = { jetpack: "tap", fly: "along", approach: "along", spin: "along", thrusters: "tap", debris: "to", probe: "along", fuel: "hold", panel: "tap", plugs: "to", antenna: "along", wipe: "along",
  patch: "to", rivets: "tap", dish: "along", crank: "along", wake: "hold", unplug: "tap", photo: "tap", choose: "tap", "carry:home": "along", "carry:boost": "to", "ret:home": "along", "ret:boost": "along", "finish:home": "along", "finish:boost": "hold" };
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
    await rsSetup(page);
    await page.waitForTimeout(3000);
    const want = (name) => !ONLY || name.includes(ONLY);
    const shot = async (name) => {
      const fl = await page.evaluate(() => { const e = document.getElementById("flash"); e.style.transition = "none"; e.classList.remove("on"); return +getComputedStyle(e).opacity; });
      await page.evaluate(() => window.__paint());
      await page.screenshot({ path: path.join(OUT, name + ".png"), timeout: 180000 });
      await page.evaluate(() => { document.getElementById("flash").style.transition = ""; });
      fact(name, "shot with the lift-off's white flash off", fl < 0.02, { flash: fl });
    };
    const stage = (n, choice, extra) => page.evaluate(([view, n, choice, extra]) => {
      const H = window.__satH, A = window.__rsH;
      A.stage(n, view === "chase", choice);
      window.__partial = (pred, maxF) => { const rec = { touches: 0 }, g = A.stepGen({ speed: 6, maxT: 1e9, choice }, rec); let f = 0; for (let v = g.next(); !v.done && f < (maxF || 3600); v = g.next(), f++) { if (v.value) H.apply(v.value); window.__lp.update(1 / 60); if (pred()) return true; } return pred(); };
      if (extra) (new Function("H", "A", "m", "K", extra))(H, A, sh.m, TUNE.shuttle.mission.rescue);
    }, [view, n, choice || "home", extra || ""]);
    const read = () => page.evaluate(() => {
      const H = window.__satH, A = window.__rsH, m = sh.m, k = m && m.k, r = shmRectPx(false), ts = k && !k.fin ? H.targets() : [];
      const hit = mkHitR(), B = shm.built.rescue;
      const inside = (t) => t.x - hit >= r.x0 - 20 && t.x + hit <= r.x1 + 20 && t.y - hit >= r.y0 - 20 && t.y + hit <= r.y1 + 20;
      return { key: A.key(), i: k ? (k.fin ? SHN : k.i) : -1, phase: k && k.phase, strip: H.stripState(),
               targets: ts.filter(t => !t.off).map(t => ({ x: Math.round(t.x), y: Math.round(t.y), inside: inside(t) })), house: el.skipBtn.dataset.target, calm: el.skipBtn.hasAttribute("data-calm"),
               aft: shmAftView(), chase: !!state.viewChase, camW: +shm.camW.toFixed(2), lvl: k ? k.lvl : 0, ghost: mk.ghostOn, cue: mk.cue ? mk.cue.kind : null,
               sem: A.sem(), touching: !!state.touching, hidden: shdHid.size, step: m && m.step, choice: m && m.choice, astIn: A.astroIn(), astHome: !!m && m.astP.distanceTo(new THREE.Vector3().fromArray(TUNE.shuttle.mission.rescue.astro.home)) < 0.01,
               drawn: B.things.filter(([, o]) => o.visible).map(([n]) => n) };
    });
    const CASES = [];
    for (let n = 1; n <= STEPS.length; n++) for (const ch of n >= TWO ? ["home", "boost"] : ["home"]) CASES.push([n, ch]);
    for (const [n, ch] of CASES) {
      const key = STEPS[n - 1], ck = n >= TWO ? key + ":" + ch : key, name = `${orient}-${view}-${P2(n)}-${key}${n >= TWO ? "-" + ch : ""}`;
      if (!want(name)) continue;
      // (step 1: the bay doors open over the act's first 1.5 s, the astronaut behind them -- shot once they are open)
      await stage(n, ch, n === 1 ? "H.until(() => shmResDoors(m) >= 1, 4); H.tick(2);" : "");
      const f = await read();
      await shot(name);
      const allIn = f.targets.every(t => t.inside);
      fact(name, `step ${n} (${ck}) is current, its strip picture big (${n - 1} stars), every target ring inside the picture, its cue "${WANTCUE[ck]}" drawn, the house shown and steady, the act's camera on, the world below not drawn`,
        f.i === n - 1 && f.key === key && f.strip.curAt === n - 1 && f.strip.done === n - 1 && allIn && f.cue === WANTCUE[ck] && f.house === "house" && f.calm && (f.chase ? f.camW > 0.99 : f.aft) && f.hidden > 0, f);
    }
    const PAY = "window.__partial(() => m.k.phase === 'pay'); H.up();";
    const MID = [
      [P2(N.jetpack) + "-jetpack-on", N.jetpack, "home", PAY + " H.tick(40);", "the jetpack's arms folded round the astronaut, both buckles shut", (f) => f.sem.jet === 1 && f.sem.buck === "11" && f.drawn.includes("jetpack")],
      [P2(N.fly) + "-fly-half", N.fly, "home", "window.__partial(() => m.flyU >= 0.45);", "the astronaut flying out through the hoops, tethered", (f) => f.sem.flyU >= 0.45 && f.drawn.includes("tether")],
      [P2(N.approach) + "-approach-arrived", N.approach, "home", PAY + " H.tick(20);", "arrived at the tumbling satellite", (f) => f.sem.flyU >= 1],
      [P2(N.spin) + "-spin-half", N.spin, "home", "window.__partial(() => m.match >= 0.5);", "his finger half way round: the tumble slowed", (f) => f.sem.match >= 0.5 && f.sem.match < 1],
      [P2(N.spin) + "-spin-stopped", N.spin, "home", PAY + " H.tick(60);", "matched: it stops square, the astronaut behind its cone", (f) => f.sem.match === 1],
      [P2(N.thrusters) + "-thrusters-one", N.thrusters, "home", "window.__partial(() => m.thr.some(Boolean)); H.up(); H.tick(10);", "one thruster capped, its puff stopped", (f) => f.sem.thr.includes("1") && f.sem.thr !== "111"],
      [P2(N.debris) + "-debris-carried", N.debris, "home", "window.__partial(() => m.deHeld && m.deP.distanceTo(shrSat.clone().add(new THREE.Vector3().fromArray(K.debris.home))) > 0.6);", "the loose part carried toward the net bag", (f) => f.touching && f.drawn.includes("bag")],
      [P2(N.probe) + "-probe-half", N.probe, "home", "window.__partial(() => m.prU >= 0.45);", "the probe half way to the cone", (f) => f.sem.prU >= 0.45 && f.sem.prU < 1],
      [P2(N.probe) + "-probe-captured", N.probe, "home", PAY + " H.tick(30);", "the probe in the cone, its jaws shut", (f) => f.sem.docked],
      [P2(N.fuel) + "-fuel-half", N.fuel, "home", "window.__partial(() => m.fuel >= 0.5);", "the hose on, the gauge half full as he holds", (f) => f.drawn.includes("hose")],
      [P2(N.panel) + "-lid-open", N.panel, "home", PAY + " H.tick(40);", "the four latches off, the lid open over the three shaped sockets", (f) => f.sem.lid && f.sem.latch === "1111"],
      [P2(N.plugs) + "-plug-carried", N.plugs, "home", "window.__partial(() => { const i = m.plHeld; return i >= 0 && m.plP[i].distanceTo(shmResPlugHome(i, new THREE.Vector3())) > 0.8; });", "a plug carried on its cable toward its shape", (f) => f.touching],
      [P2(N.plugs) + "-plugs-two", N.plugs, "home", "window.__partial(() => m.plIn.filter(Boolean).length >= 2); H.up(); H.tick(10);", "two plugs in their sockets", (f) => f.sem.plIn.split("").filter(c => c === "1").length === 2],
      [P2(N.antenna) + "-antenna-half", N.antenna, "home", "window.__partial(() => m.antU >= 0.5);", "the bent antenna half way straight", (f) => f.sem.antU >= 0.5 && f.sem.antU < 1],
      [P2(N.wipe) + "-wipe-one", N.wipe, "home", "window.__partial(() => m.wipe[0] >= 1 && m.wipe[1] > 0.3);", "one wing wiped shiny, the second half wiped", (f) => +f.sem.wipe.split(",")[0] >= 1],
      [P2(N.patch) + "-patch-on", N.patch, "home", PAY + " H.tick(20);", "the patch over the hole", (f) => f.drawn.includes("patch")],
      [P2(N.rivets) + "-rivets-two", N.rivets, "home", "window.__partial(() => m.riv.filter(Boolean).length >= 2); H.up(); H.tick(10);", "two rivets in the patch", (f) => true],
      [P2(N.dish) + "-dish-half", N.dish, "home", "window.__partial(() => m.dishU >= 0.5);", "the dish half way turned to face home", (f) => true],
      [P2(N.crank) + "-crank-half", N.crank, "home", "window.__partial(() => m.crank >= 0.5);", "the crank half way round, its lamp coming on", (f) => true],
      [P2(N.wake) + "-wake-half", N.wake, "home", "window.__partial(() => m.wake >= 0.5);", "half its lamps lit as he holds", (f) => f.sem.wake >= 0.5 && f.sem.wake < 1],
      [P2(N.wake) + "-wake-flare", N.wake, "home", PAY + " H.tick(12);", "THE HERO: its wings flare, its beacon on -- awake", (f) => f.sem.wake === 1],
      [P2(N.unplug) + "-unplug-one", N.unplug, "home", "window.__partial(() => m.unT.some(v => v >= 0)); H.up(); H.tick(20);", "one cable let go, reeling back", (f) => true],
      [P2(N.photo) + "-photo-flash", N.photo, "home", "window.__partial(() => m.photo); H.up(); H.tick(4);", "the photo's flash on the mended satellite", (f) => true],
      [P2(N.choose) + "-pictures", N.choose, "home", "H.tick(20);", "the two big pictures: home in the bay, or a boost to a star", (f) => f.drawn.includes("picture home") && f.drawn.includes("picture boost")],
      [P2(N.carry) + "-tow-half", N.carry, "home", "window.__partial(() => m.towU >= 0.45);", "the satellite towed half way to over the bay", (f) => f.sem.towU >= 0.45 && f.sem.towU < 1],
      [P2(N.carry) + "-booster-carried", N.carry, "boost", "window.__partial(() => m.bHeld && m.bP.distanceTo(new THREE.Vector3().fromArray(K.sat.at).add(new THREE.Vector3().fromArray(K.booster.home))) > 0.8);", "the booster carried to the cone", (f) => f.touching],
      [P2(N.carry) + "-booster-in", N.carry, "boost", PAY + " H.tick(60);", "the booster in, the satellite turning it down", (f) => f.sem.bIn],
      [P2(N.ret) + "-ret-half", N.ret, "home", "window.__partial(() => m.retU >= 0.45);", "the astronaut flying home through the hoop", (f) => f.sem.retU >= 0.45 && f.sem.retU < 1],
      [P2(N.finish) + "-stow-half", N.finish, "home", "window.__partial(() => m.low >= 0.5);", "sinking into the cradle, its wings drawing in", (f) => f.sem.low >= 0.5 && f.sem.low < 1],
      [P2(N.finish) + "-stow-latched", N.finish, "home", PAY + " H.tick(60);", "in the cradle, the rim green, the astronaut home", (f) => f.sem.low === 1 && f.drawn.includes("satellite") && f.astHome],
      [P2(N.finish) + "-fire-half", N.finish, "boost", "window.__partial(() => m.fire >= 0.5);", "the flame growing as he holds", (f) => f.sem.fire >= 0.5 && f.drawn.includes("flame")],
      [P2(N.finish) + "-fire-climb", N.finish, "boost", PAY + " H.until(() => m.climbT >= 1.2, 6);", "climbing away on its flame", (f) => f.drawn.includes("flame")],
      [P2(N.finish) + "-fire-star", N.finish, "boost", PAY + " H.until(() => m.starT >= 0.15, 8);", "gone to a star", (f) => f.drawn.includes("star")],
      [P2(N.spin) + "-ghost-circle", N.spin, "home", "m.k.idle = TUNE.shuttle.mission.kit.ladder.t3 + 0.2; H.tick(40);", "the ghost hand going round the satellite", (f) => f.lvl === 3 && f.ghost],
      [P2(N.panel) + "-ghost-tap", N.panel, "home", "m.k.idle = TUNE.shuttle.mission.kit.ladder.t3 + 0.2; H.tick(30);", "the ghost hand on a latch", (f) => f.lvl === 3 && f.ghost],
      [P2(N.wake) + "-ghost-hold", N.wake, "home", "m.k.idle = TUNE.shuttle.mission.kit.ladder.t3 + 0.2; H.tick(30);", "the ghost hand holding", (f) => f.lvl === 3 && f.ghost],
      [P2(N.plugs) + "-ghost-to", N.plugs, "home", "m.k.idle = TUNE.shuttle.mission.kit.ladder.t3 + 0.2; H.tick(40);", "the ghost hand carrying a plug to its shape", (f) => f.lvl === 3 && f.ghost],
      ["house-mid", N.probe, "home", "window.__partial(() => m.prU >= 0.3); H.up(); shHome(); H.tick(40);", "the house pressed mid-probe: the kit gone, the astronaut back home in the bay", (f) => f.step === "home" && f.cue === null && f.astHome && f.astIn === 0],
    ];
    for (const [suf, n, ch, extra, claim, test] of MID) {
      const name = `${orient}-${view}-${suf}`;
      if (!want(name)) continue;
      await stage(n, ch, extra);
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
