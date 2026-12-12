"use strict";
// v244: renders of the shuttle's BIG FLIGHT -- the card on the mission screen; each act's start inside a flight; each leg
// (mid-way, the hoop near, the arrival); the help's ghost on a leg; the final star, the hero (the pictures popping, the
// chord) and the constellation left in his sky; the house pressed on a leg. The iPad both ways (1024x768, 820x1180), from
// the seat and in chase. A quick flight (the rotation at 2: the telescope, the rescue, the jetpack ride -- each act staged
// to its last step, played from there) and, for the first act's start, a flight from the rotation's start (the satellite).
// Each frame's CLAIM is asserted as facts read off the page (renders-facts.txt); a failed claim is named FAIL and the run
// exits 1.
//   node scripts/shuttle_big_renders.js [outDir] [--only=<substring>]
const path = require("path"), fs = require("fs");
const { launch, openGame, serve } = require("./art_rig.js");
const { bgSetup } = require("./shuttle_big_checks.js");

const OUT = path.resolve(process.argv.slice(2).find(a => !a.startsWith("--")) || path.join(__dirname, "..", "evidence", "v244", "renders"));
const ONLY = (process.argv.find(a => a.startsWith("--only=")) || "").slice(7);
const SCREENS = [["ipad-landscape", 1024, 768], ["ipad-portrait", 820, 1180]];   // (he plays on the iPad)

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const port = 8198, srv = serve(path.join(__dirname, ".."), port), browser = await launch();
  const facts = [];
  let bad = 0;
  const fact = (name, claim, ok, detail) => { facts.push(`${ok ? "OK  " : "FAIL"} ${name}: ${claim}  ${detail ? JSON.stringify(detail) : ""}`); if (!ok) bad++; };
  const flush = () => fs.writeFileSync(path.join(OUT, "renders-facts.txt"), facts.join("\n") + `\n\n${bad} failed of ${facts.length}\n`);
  for (const [orient, W, Hh] of SCREENS) for (const view of ["seat", "chase"]) {
    const errors = [];
    const page = await openGame(browser, port, { width: W, height: Hh, errors });
    await page.evaluate(() => window.__lp.api.skipScreens());
    await bgSetup(page);
    await page.waitForFunction(() => { window.__lp.api.setVehicle("shuttle"); return modelState.shuttleOrbiter === "ready" && modelState.shuttleStack === "ready"; }, null, { timeout: 90000, polling: 250 }).catch(() => {});
    await page.waitForTimeout(2000);
    const want = (name) => !ONLY || name.includes(ONLY);
    const shot = async (name) => {
      await page.evaluate(() => { const e = document.getElementById("flash"); e.style.transition = "none"; e.classList.remove("on"); });
      await page.evaluate(() => window.__paint());
      await page.screenshot({ path: path.join(OUT, name + ".png"), timeout: 180000 });
      await page.evaluate(() => { document.getElementById("flash").style.transition = ""; });
    };
    const read = () => page.evaluate(() => {
      const H = window.__satH, A = window.__bgH, r = shmRectPx(false), k = shb.k;
      const p = H.px(sh.P);
      return { ph: shb.ph, j: shb.j, acts: shb.acts.join(), act: sh.m && sh.m.key, step: sh.m && sh.m.k && !sh.m.k.fin ? sh.m.k.i : -1, strip: H.stripState(), cue: mk.cue ? mk.cue.kind : null, ghost: mk.ghostOn, lvl: k ? k.lvl : 0,
               house: el.skipBtn.dataset.target, calm: el.skipBtn.hasAttribute("data-calm"), chase: !!state.viewChase, shipPx: { x: Math.round(p.x), y: Math.round(p.y), off: p.off }, shipIn: A.shipIn(40),
               drawn: A.drawn(), keep: mk.keep, kit: H.kitShown(), heroT: shb.fin ? +shb.fin.heroT.toFixed(2) : null, targets: sh.m && sh.m.k && !sh.m.k.fin ? H.targets().filter(t => !t.off).length : 0,
               star: shb.fin && shb.fin.ts[0] && !shb.fin.ts[0].off ? { x: Math.round(shb.fin.ts[0].x), y: Math.round(shb.fin.ts[0].y), inside: shb.fin.ts[0].y - shb.fin.ts[0].r >= r.y0 - 1 && shb.fin.ts[0].y + shb.fin.ts[0].r <= r.y1 + 1 } : null };
    });
    const go = (src) => page.evaluate(([view, src]) => { const H = window.__satH, A = window.__bgH, L = window.__lp; const chase = view === "chase"; (new Function("H", "A", "L", "chase", src))(H, A, L, chase); }, [view, src]);
    const SHOTS = [
      ["00-card", "H.up(); L.api.clearStick(); L.api.setThrottle(false); L.api.skipScreens(); shmChoose('big'); L.openPickerAnywhere(); L.update(1 / 60); const tap = (e, t) => e && e.dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, pointerId: 6, clientX: 0, clientY: 0 })); const v = document.querySelector('.vehCard[data-v=\"shuttle\"]'); tap(v, 'pointerdown'); tap(v, 'pointerup'); for (let i = 0; i < TUNE.shuttle.mission.picker.freshFrames + 2; i++) L.update(1 / 60);",
        "the mission screen: the five act cards and the big flight's card last, lit (chosen)", (f, x) => x.cards === 6 && x.sel === "big"],
      ["01-act1-satellite-start", "A.toOrbit({ chase, p: 0 }); H.tick(60);", "a flight from the rotation's start: the satellite act begun through its own entry, its own strip up", (f) => f.ph === "act" && f.j === 0 && f.act === "satellite" && f.step === 0 && f.strip && f.strip.shown],
      ["02-act1-telescope-start", "A.to('act1', { chase, actT: 1.0 });", "a quick flight's first act (the telescope) begun, its first target shown", (f) => f.ph === "act" && f.j === 0 && f.act === "telescope" && f.step === 0],
      ["03-leg1-mid", "A.to('leg', { chase });", "the first leg mid-way: the hoop with the next act's picture (the rescue) ahead, the glowing dots and the track, the flight's strip (the next act lit), his ship in the picture", (f) => f.ph === "leg" && f.drawn.includes("hoop") && f.drawn.includes("pic") && f.cue === "along" && f.strip.n === 4 && f.strip.curAt === 1 && f.shipIn],
      ["03b-leg-after-satellite", "A.to('leg', { chase, p: 0 });", "a leg straight after the satellite act (the rotation's start), what the act left behind not over his ship", (f) => f.ph === "leg" && f.act === "satellite" && f.drawn.includes("hoop") && f.shipIn],
      ["03c-leg-after-dock", "A.to('leg', { chase, p: 1 });", "a leg straight after the dock act, the station it left behind not over his ship", (f) => f.ph === "leg" && f.act === "dock" && f.drawn.includes("hoop") && f.shipIn],
      ["04-leg1-hoop-near", "A.to('leg', { chase }); for (let i = 0; i < 60 * 30 && shb.ph === 'leg' && shb.leg.sHoop - shb.leg.s > 90; i++) { H.down(innerWidth / 2, innerHeight / 2); L.update(1 / 60); } H.up();", "the hoop near: its picture gone see-through so it never covers him", (f) => f.ph === "leg" && f.drawn.includes("hoop") && f.shipIn],
      ["05-leg1-arrive", "A.to('arrive', { chase }); H.tick(12);", "through the hoop: it bursts outward, the ship coasting to rest", (f) => f.ph === "arrive" && f.shipIn],
      ["06-act2-rescue-start", "A.to('act2', { chase, actT: 1.2 });", "the second act (the rescue) begun through its own entry: its own strip, its first target", (f) => f.ph === "act" && f.j === 1 && f.act === "rescue" && f.step === 0 && f.strip && f.strip.shown],
      ["07-leg2-mid", "A.to('leg2', { chase });", "the second leg mid-way, the jetpack ride's picture in the hoop, two act pictures stamped done", (f) => f.ph === "leg" && f.j === 1 && f.strip.curAt === 2 && f.strip.done === 2 && f.shipIn],
      ["08-leg-ghost", "A.to('leg', { chase }); shb.k.idle = TUNE.shuttle.mission.kit.ladder.t3 + 0.2; H.tick(40);", "a leg left alone: the help's ghost hand dragging the way, the hoop pulsing harder", (f) => f.ph === "leg" && f.ghost && f.lvl >= 3],
      ["09-act3-jetride-start", "A.to('act3', { chase, actT: 1.6 });", "the third act (the jetpack ride) begun through its own entry", (f) => f.ph === "act" && f.j === 2 && f.act === "jetride" && f.step === 0],
      ["10-final-star", "A.to('final', { chase });", "THE FINAL: the gold star in the top of his picture with the flight's three act pictures round it, its ring and ripple, the flight's strip (the star lit)", (f) => f.ph === "final" && f.star && f.star.inside && f.cue === "tap" && f.drawn.includes("star") && f.drawn.includes("picture2") && f.strip.curAt === 3],
      ["11-hero-pops", "A.to('final', { chase }); { const g = A.finalGen({ look: 0 }, {}); for (let v = g.next(); !v.done; v = g.next()) { H.apply(v.value); L.update(1 / 60); } H.up(); } const F = TUNE.shuttle.mission.big.final; H.until(() => shb.fin.heroT >= F.windT + 1.5 * F.popEvery, 4);", "the hero: the pictures popping into stars one by one", (f) => f.ph === "hero" && f.drawn.includes("light0")],
      ["12-hero-chord", "A.to('final', { chase }); { const g = A.finalGen({ look: 0 }, {}); for (let v = g.next(); !v.done; v = g.next()) { H.apply(v.value); L.update(1 / 60); } H.up(); } const F = TUNE.shuttle.mission.big.final; H.until(() => shb.fin.heroT >= F.windT + 3 * F.popEvery + F.lineT + 0.15, 5);", "the chord: the lines joined, the star's flash", (f) => f.ph === "hero" && f.drawn.includes("line2")],
      ["13-done-constellation", "A.to('done', { chase }); H.tick(30);", "done: the constellation left in his sky, the kit gone, the house free", (f) => f.ph === "done" && !f.keep && !f.kit.strip && f.drawn.includes("star") && !f.drawn.includes("hoop")],
      ["14-house-on-leg", "A.to('leg', { chase }); H.press(el.skipBtn); H.tick(20);", "the house pressed on a leg: the flight over, nothing of it left, the kit gone", (f) => f.ph === "" && f.drawn.length === 0 && !f.kit.strip],
    ];
    for (const [suf, src, claim, test] of SHOTS) {
      const name = `${orient}-${view}-${suf}`;
      if (!want(name)) continue;
      let x = {};
      try { await go(src); } catch (e) { fact(name, claim, false, { error: String(e).slice(0, 300) }); continue; }
      if (suf === "00-card") x = await page.evaluate(() => { const c = [...document.querySelectorAll("#screenMission .missionCard")]; const s = document.querySelector("#screenMission .missionCard.sel"); return { cards: c.length, sel: s && s.dataset.m }; });
      const f = await read();
      await shot(name);
      await page.evaluate(() => { window.__satH.up(); window.__satH.shut(); });
      let ok = false; try { ok = !!test(f, x); } catch (e) { ok = false; }
      fact(name, claim, ok, Object.assign({}, f, x));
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
