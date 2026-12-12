"use strict";
// v241: renders of the shuttle's third act, fix the space telescope on a spacewalk -- every one of its ten steps from the
// seat's window and the chase view, on the iPad both ways (1024x768, 820x1180); and its in-between states: the star half
// way, the capture latched, the telescope half lowered and seated, the astronaut half way and on the plate, mid-carry and
// at the door, a bolt out and the door open, the old camera out and floating to the rack, the new one in, the old wing
// drifting, the new one half unrolled and lit, a gyro carried and two in, the way back, the telescope rising, the lid open
// with the picture blurry and sharp; the ghost on a drag along, a tap, a hold and a drag to; and the house pressed mid-act.
// Each frame's CLAIM is asserted as facts read off the page (renders-facts.txt); a frame whose claim fails is named FAIL
// there and the run exits 1.
// v242: the eleventh step, the gallery -- the sharp galaxy held and grown, then each of the four pictures he taps to
// (pillars of gas, a deep field, Jupiter, Saturn) and the ghost on the picture.
//   node scripts/shuttle_tele_renders.js [outDir] [--only=<substring>]
const path = require("path"), fs = require("fs");
const { launch, openGame, serve } = require("./art_rig.js");
const { teSetup } = require("./shuttle_tele_checks.js");

const OUT = path.resolve(process.argv.slice(2).find(a => !a.startsWith("--")) || path.join(__dirname, "..", "evidence", "v241", "renders"));
const ONLY = (process.argv.find(a => a.startsWith("--only=")) || "").slice(7);
const SCREENS = [["ipad-landscape", 1024, 768], ["ipad-portrait", 820, 1180]];   // (he plays on the iPad)
const STEPS = ["star", "capture", "lower", "astronaut", "carry", "bolts", "camera", "wing", "gyros", "release", "gallery"];
const WANTCUE = { star: "along", capture: "sight", lower: "along", astronaut: "along", carry: "along", bolts: "tap", camera: "along", wing: "hold", gyros: "to", release: "hold", gallery: "tap" };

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
    await teSetup(page);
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
      const H = window.__satH, A = window.__teH; A.toOrbit({ chase: view === "chase" });
      if (n > 1) shmTelStage(n);
      H.tick(30); H.until(() => sh.m.camOff <= TUNE.shuttle.mission.tele.cam.settle, 8); H.tick(2);
      window.__partial = (pred, maxF) => { const rec = { touches: 0 }, g = A.stepGen({ speed: 6, maxT: 1e9 }, rec); let f = 0; for (let v = g.next(); !v.done && f < (maxF || 3600); v = g.next(), f++) { if (v.value) H.apply(v.value); window.__lp.update(1 / 60); if (pred()) return true; } return pred(); };
      if (extra) (new Function("H", "A", "m", "K", extra))(H, A, sh.m, TUNE.shuttle.mission.tele);
    }, [view, n, extra || ""]);
    const read = () => page.evaluate(() => {
      const H = window.__satH, A = window.__teH, m = sh.m, k = m && m.k, r = shmRectPx(false), ts = k && !k.fin ? H.targets() : [];
      const hit = mkHitR(), B = shm.built.telescope;
      const inside = (t) => t.x - hit >= r.x0 - 20 && t.x + hit <= r.x1 + 20 && t.y - hit >= r.y0 - 20 && t.y + hit <= r.y1 + 20;
      return { key: A.key(), i: k ? (k.fin ? SHT_STEPS.length : k.i) : -1, phase: k && k.phase, strip: H.stripState(),
               targets: ts.filter(t => !t.off).map(t => ({ x: Math.round(t.x), y: Math.round(t.y), inside: inside(t) })), house: el.skipBtn.dataset.target, calm: el.skipBtn.hasAttribute("data-calm"),
               aft: shmAftView(), chase: !!state.viewChase, camW: +shm.camW.toFixed(2), lvl: k ? k.lvl : 0, ghost: mk.ghostOn, cue: mk.cue ? mk.cue.kind : null,
               sight: mk.sightOn && mk.sight ? { green: document.getElementById("mkSight").classList.contains("green") } : null,
               sem: A.sem(), touching: !!state.touching, hidden: shdHid.size, step: m && m.step,
               drawn: B.things.filter(([, o]) => o.visible).map(([n]) => n), picSharp: +B.picSharpMat.opacity.toFixed(2), lid: m.lidT, gal: m.gal, picScale: +B.pic.scale.x.toFixed(3), picMap: B.gallery ? B.gallery.indexOf(B.picSharpMat.map) : -2 };
    });
    for (let n = 1; n <= STEPS.length; n++) {
      const key = STEPS[n - 1], name = `${orient}-${view}-${String(n).padStart(2, "0")}-${key}`;
      if (!want(name)) continue;
      await stage(n);
      const f = await read();
      await shot(name);
      const allIn = f.targets.every(t => t.inside);
      fact(name, `step ${n} (${key}) is current, its strip picture big (${n - 1} stars), every target ring inside the picture, its cue "${WANTCUE[key]}" drawn, the house shown and steady, the act's camera on, the world below not drawn`,
        f.i === n - 1 && f.key === key && f.strip.curAt === n - 1 && f.strip.done === n - 1 && allIn && f.cue === WANTCUE[key] && f.house === "house" && f.calm && (f.chase ? f.camW > 0.99 : f.aft) && f.hidden > 0, f);
    }
    const MID = [
      ["01-star-half", 1, "window.__partial(() => m.app >= 0.5);", "the star half way in, grown into the telescope's shape", (f) => f.sem.app >= 0.5 && f.sem.app < 1],
      ["01-star-glint", 1, "window.__partial(() => m.k.phase === 'pay'); H.up(); H.tick(20);", "the telescope stopped over the bay, its glint, the arm reaching", (f) => f.phase === "pay"],
      ["02-capture-latched", 2, "window.__partial(() => m.captured); H.up(); H.tick(30);", "the knob in the socket, green, the snares on the pin", (f) => f.sem.captured],
      ["03-lower-half", 3, "window.__partial(() => m.low >= 0.5);", "the telescope half way down to the turntable", (f) => f.sem.low >= 0.5 && f.sem.low < 1],
      ["03-lower-seated", 3, "window.__partial(() => m.k.phase === 'pay'); H.up(); H.tick(30);", "seated, the clamps green", (f) => f.sem.low === 1],
      ["04-astronaut-half", 4, "window.__partial(() => m.astU >= 0.4);", "the astronaut stepping toward the foot plate, tethered", (f) => f.sem.astU >= 0.4 && f.drawn.includes("tether")],
      ["04-astronaut-on", 4, "window.__partial(() => m.onPlate); H.up(); H.tick(20);", "the astronaut on the plate", (f) => f.sem.onPlate],
      ["05-carry-mid", 5, "window.__partial(() => m.carU >= 0.45);", "the arm carrying the astronaut toward the glowing door", (f) => f.sem.carU >= 0.45 && f.drawn.includes("astronaut")],
      ["05-carry-door", 5, "window.__partial(() => m.atDoor); H.up(); H.tick(20);", "the astronaut at the door", (f) => f.sem.atDoor],
      ["06-bolt-one", 6, "window.__partial(() => m.bolt[0] || m.bolt[1] || m.bolt[2]); H.up(); H.tick(20);", "one bolt spun out", (f) => f.sem.bolt.split("").filter(c => c === "1").length === 1],
      ["06-door-open", 6, "window.__partial(() => m.k.phase === 'pay'); H.up(); H.tick(50);", "the door slid open, the panel and its shapes behind it", (f) => f.sem.bolt === "111"],
      ["07-camera-out", 7, "window.__partial(() => m.camPh === 1); H.up(); H.tick(20);", "the old camera out, floating to the rack", (f) => f.sem.camPh >= 1],
      ["07-camera-in", 7, "window.__partial(() => m.k.phase === 'pay'); H.up(); H.tick(20);", "the new camera in, its lamp green", (f) => f.sem.camIn === 1],
      ["08-wing-drift", 8, "window.__partial(() => m.wOld >= 1); H.up(); H.tick(60);", "the bent old wing drifting away, the new one's roll at the mast", (f) => f.sem.wOld === 1],
      ["08-wing-half", 8, "window.__partial(() => m.wNew >= 0.5);", "the new wing half unrolled", (f) => f.sem.wNew >= 0.5 && f.sem.wNew < 1],
      ["08-wing-lit", 8, "window.__partial(() => m.k.phase === 'pay'); H.up(); H.tick(30);", "the new wing out, its cells lit", (f) => f.sem.wNew === 1],
      ["09-gyro-carried", 9, "window.__partial(() => { const i = m.gyHeld; return i >= 0 && m.gyP[i].distanceTo(shmTelGyHome(i, new THREE.Vector3())) > 0.6; });", "a gyro carried toward its shape, the others dimmed", (f) => f.touching],
      ["09-gyros-two", 9, "window.__partial(() => m.gyIn.filter(Boolean).length >= 2); H.up(); H.tick(10);", "two gyros in their shapes", (f) => f.sem.gyIn.split("").filter(c => c === "1").length === 2],
      ["09-way-back", 9, "window.__partial(() => m.k.phase === 'pay'); H.up(); H.tick(60);", "the door shut, the arm carrying the astronaut home", (f) => f.sem.gyIn === "111"],
      ["10-rising", 10, "window.__partial(() => m.rel >= 0.5);", "the telescope rising out of the bay under his hold", (f) => f.sem.rel >= 0.5 && f.sem.rel < 1],
      ["10-picture-blurry", 10, "window.__partial(() => m.k.phase === 'pay'); H.up(); H.until(() => m.picT >= 0.15, 6);", "the lid open, the first picture up, still blurry", (f) => f.drawn.includes("picture") && f.picSharp < 0.3],
      ["10-picture-sharp", 10, "window.__partial(() => m.k.phase === 'pay'); H.up(); H.until(() => m.picT >= K.release.sharpT, 8); H.tick(5);", "the picture sharp: a nebula and a galaxy", (f) => f.drawn.includes("picture") && f.picSharp >= 0.99],
      ["10-picture-held", 10, "window.__partial(() => m.k.phase === 'pay'); H.up(); H.until(() => m.holdT >= K.release.hold - 0.05, 12);", "the picture sharp, grown and held (the parent's 4 s)", (f) => f.drawn.includes("picture") && f.picSharp >= 0.99 && f.picMap === -1],
      ["11-gallery-1-pillars", 11, "H.tap1 = () => { const t = H.targets()[0]; H.down(t.x, t.y); H.tick(2); H.up(); H.tick(30); }; H.tap1();", "one tap on the picture: pillars of gas", (f) => f.gal === 1 && f.picMap === 0],
      ["11-gallery-2-deepfield", 11, "H.tap1 = () => { const t = H.targets()[0]; H.down(t.x, t.y); H.tick(2); H.up(); H.tick(30); }; H.tap1(); H.tap1();", "two taps: a deep field of galaxies", (f) => f.gal === 2 && f.picMap === 1],
      ["11-gallery-3-jupiter", 11, "H.tap1 = () => { const t = H.targets()[0]; H.down(t.x, t.y); H.tick(2); H.up(); H.tick(30); }; H.tap1(); H.tap1(); H.tap1();", "three taps: Jupiter and its red spot", (f) => f.gal === 3 && f.picMap === 2],
      ["11-gallery-4-saturn", 11, "H.tap1 = () => { const t = H.targets()[0]; H.down(t.x, t.y); H.tick(2); H.up(); H.tick(20); }; H.tap1(); H.tap1(); H.tap1(); H.tap1();", "four taps: Saturn in its rings, the act's chime", (f) => f.gal === 4 && f.picMap === 3],
      ["11-ghost-tap", 11, "m.k.idle = TUNE.shuttle.mission.kit.ladder.t3 + 0.2; H.tick(30);", "the ghost hand on the picture", (f) => f.lvl === 3 && f.ghost],
      ["01-ghost-along", 1, "m.k.idle = TUNE.shuttle.mission.kit.ladder.t3 + 0.2; H.tick(40);", "the ghost hand along the star's path", (f) => f.lvl === 3 && f.ghost],
      ["06-ghost-tap", 6, "m.k.idle = TUNE.shuttle.mission.kit.ladder.t3 + 0.2; H.tick(30);", "the ghost hand on a bolt", (f) => f.lvl === 3 && f.ghost],
      ["08-ghost-hold", 8, "m.k.idle = TUNE.shuttle.mission.kit.ladder.t3 + 0.2; H.tick(30);", "the ghost hand holding on the old wing", (f) => f.lvl === 3 && f.ghost],
      ["09-ghost-to", 9, "m.k.idle = TUNE.shuttle.mission.kit.ladder.t3 + 0.2; H.tick(40);", "the ghost hand carrying a gyro to its shape", (f) => f.lvl === 3 && f.ghost],
      ["house-mid", 5, "window.__partial(() => m.carU >= 0.3); H.up(); shHome(); H.tick(40);", "the house pressed mid-carry: the kit gone, the astronaut back home in the bay", (f) => f.step === "home" && f.cue === null && !f.sight],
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
