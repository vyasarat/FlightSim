"use strict";
// v239: renders of the satellite rebuilt long -- every step, the seat's window and the chase view, portrait and
// landscape, each satellite (gold, dish, drum); the strip at 390x844; the sight; the house pressed at steps 4, 7, 10.
// (v239 r2) and: the doors at 0 and at 1; each rung of the help ladder on a hold, a tap and a drag step; the sight gone
// green with the snares closing; the lift half way; one antenna up and one folded; one wing out and one rolled (the
// drum's skirt half down); step 9 mid-slide and arrived; the count at 3 and at 1, the firing, the climb and the tenth
// star; just after the choice; the strip with 13 pictures at 390 wide; the house starting to pulse.
// (v239 r3) and: the iPad both ways (820x1180, 1024x768; the gold satellite); the lift and the wings by his pull held
// (hold-to-go); step 4 mid-drag, at capture (the knob in the socket) and its ghost; step 2's and step 9's ghosts; step 9
// with his finger held ON the bullseye; the drum's second skirt half mid-pull; the payoff's facts (the flame's size, the
// climb up the picture, the star that stays); the 13-picture strip counted from the DOM as drawn.
// (v239 r5) and: the iPad both ways for every satellite (steps 3-11); step 7's SECOND track, its end asserted inside
// the picture (each satellite, four screens, both views); the skirt's first and second half mid-pull; the ghost hand
// part way along its held pull at steps 5 and 7; the flame's opacity in the firing's facts; the frame after the
// payoff. The help's t2 rung ("the camera closes in") is gone, the parent's "moves or goes": its frames with it.
// (v239 r6) and: the count at 3, 2 and 1 for every satellite, the numeral's box asserted clear of every button, the strip
// and the satellite, its scale printed (the count-3/count-1 gold frames of r2 folded into these).
// Each frame's CLAIM is asserted as facts read off the page as it is drawn (renders-facts.txt); a frame whose claim
// fails is named FAIL there. Every frame is shot with the white flash overlay (#flash, the lift-off's) off and its
// opacity read: the harness reaches orbit inside the flash's own wall-clock 110 ms, which washed a round-1 frame white.
//   node scripts/shuttle_sat_renders.js [outDir] [--only=<substring>]
const path = require("path"), fs = require("fs");
const { launch, openGame, serve } = require("./art_rig.js");
const { satSetup } = require("./shuttle_sat_checks.js");

const OUT = path.resolve(process.argv.slice(2).find(a => !a.startsWith("--")) || path.join(__dirname, "..", "evidence", "v239", "r6", "renders"));
const ONLY = (process.argv.find(a => a.startsWith("--only=")) || "").slice(7);
const SCREENS = [["portrait", 390, 844], ["landscape", 844, 390], ["ipad-portrait", 820, 1180], ["ipad-landscape", 1024, 768]];
const KINDS = ["gold", "dish", "drum"];
const STEPS = ["doors", "choose", "reach", "capture", "lift", "antennas", "wings", "release", "back", "booster"];

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const port = 8199, srv = serve(path.join(__dirname, ".."), port), browser = await launch();
  const facts = [];
  let bad = 0;
  const fact = (name, claim, ok, detail) => { facts.push(`${ok ? "OK  " : "FAIL"} ${name}: ${claim}  ${detail ? JSON.stringify(detail) : ""}`); if (!ok) bad++; };
  for (const [orient, W, Hh] of SCREENS) for (const view of ["seat", "chase"]) {
    const errors = [];
    const page = await openGame(browser, port, { width: W, height: Hh, errors });
    await page.evaluate(() => window.__lp.api.skipScreens());
    await satSetup(page);
    await page.waitForTimeout(3000);   // (the picker's screens fade out on the page's own clock)
    const want = (name) => !ONLY || name.includes(ONLY);
    const shot = async (name) => {
      const fl = await page.evaluate(() => { const e = document.getElementById("flash"); e.style.transition = "none"; e.classList.remove("on"); return +getComputedStyle(e).opacity; });
      await page.evaluate(() => window.__paint());
      await page.screenshot({ path: path.join(OUT, name + ".png"), timeout: 180000 });
      await page.evaluate(() => { document.getElementById("flash").style.transition = ""; });
      fact(name, "shot with the lift-off's white flash off", fl < 0.02, { flash: fl });
    };
    const stage = (n, sel, extra) => page.evaluate(([view, n, sel, extra]) => {
      const H = window.__satH; H.toOrbit({ chase: view === "chase" });
      if (n > 1) shmSatStage(n, sel);
      H.tick(330);
      if (extra) (new Function("H", "m", "SB", extra))(H, sh.m, TUNE.shuttle.mission.sat);
    }, [view, n, sel, extra || ""]);
    // what each frame claims, read off the page as drawn
    const read = () => page.evaluate(() => {
      const H = window.__satH, m = sh.m, k = m && m.k, r = shmRectPx(false), ts = k && !k.fin ? H.targets() : [];
      const sb = mk.strip;
      const inside = (t) => t.x - mkHitR() >= r.x0 - 20 && t.x + mkHitR() <= r.x1 + 20 && t.y - mkHitR() >= r.y0 - 20 && t.y + mkHitR() <= r.y1 + 20;
      const B = shm.built.satellite, sel = m ? m.sel : -1;
      const satPx = sel >= 0 ? H.px(B.sats[sel].position) : null;
      H.pose(); B.screen.updateMatrixWorld(true);
      const S = TUNE.shuttle.mission.sat.screen, pc = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => B.pic.localToWorld(new THREE.Vector3(a * S.w / 2, b * S.h / 2, 0))), pb = H.boxPx(pc);
      const lum = sel >= 0 ? [0, 1, 2].map(i => +(H.lum(i) / H.lum0(i)).toFixed(2)) : null;
      return { step: m && m.step, i: k ? (k.fin ? 10 : k.i) : -1, phase: k && k.phase, strip: H.stripState(), stripBox: sb && { y0: Math.round(sb.y0), y1: Math.round(sb.y1), icon: sb.icon, cur: sb.cur, mode: sb.mode },
               rect: { x0: Math.round(r.x0), x1: Math.round(r.x1), y0: Math.round(r.y0), y1: Math.round(r.y1) }, targets: ts.filter(t => !t.off).map(t => ({ x: Math.round(t.x), y: Math.round(t.y), inside: inside(t) })),
               sight: mk.sightOn && mk.sight ? { cx: Math.round(mk.sight.cx), cy: Math.round(mk.sight.cy), R: Math.round(mk.sight.R) } : null, satPx: satPx && { x: Math.round(satPx.x), y: Math.round(satPx.y), off: satPx.off },
               doors: +sh.doors.toFixed(2), house: el.skipBtn.dataset.target, calm: el.skipBtn.hasAttribute("data-calm"), aft: shmAftView(), chase: !!state.viewChase, camW: +shm.camW.toFixed(2),
               bigNum: el.bigNum.classList.contains("on") ? el.bigNum.textContent : "", ring: B.ring.visible, pic: m ? +m.pic.toFixed(2) : 0, picPx: Math.min(pb.w, pb.h), minPx: TUNE.shuttle.mission.sat.screen.minPx, sats: B.sats.map(o => o.visible), lvl: k ? k.lvl : 0,
               ghost: mk.ghostOn, cue: mk.cue ? mk.cue.kind : null, fill: mk.cue && mk.cue.fill, hitR: Math.round(mkHitR()), lum,
               ant: m ? m.ant.slice() : null, wing: m ? m.wing.map(v => +v.toFixed(2)) : null, lift: m ? +m.lift.toFixed(2) : 0, cap: m ? +m.cap.toFixed(2) : 0, captured: m && m.captured, fore: m ? +m.fore.toFixed(2) : 0, inRing: m && m.inRing,
               fired: m && m.fired, climbT: m ? +m.climbT.toFixed(2) : 0, given: m && m.given, done: k ? k.done.filter(Boolean).length : 0, camEye: L_eye(),
               satSize: sel >= 0 ? (() => { const b = H.boxPx(H.outlineObb(B.sats[sel])); return Math.round(Math.max(b.w, b.h)); })() : 0, wingPx: TUNE.shuttle.mission.sat.view.wingPx,
               mark: m ? +Math.hypot(m.mark[0], m.mark[1]).toFixed(3) : 0, capIn: +shmCapIn().toFixed(3), green: document.getElementById("mkSight").classList.contains("green"), touching: !!state.touching };
      function L_eye() { const c = window.__lp.camera; return [c.position.x, c.position.y, c.position.z].map(v => +v.toFixed(1)); }
    });
    const WANTCUE = { 1: "hold", 2: "tap", 3: "to", 4: "sight", 5: "along", 6: "tap", 7: "along", 8: "hold", 9: "dest", 10: "hold" };
    const kinds = KINDS;   // (v239 r5: every screen each satellite -- r4's iPad had the gold only)
    // a pull held along the current part's line (the lift, or the wing he is on) until `goal`: his finger stays down
    const PULL = (val, goal) => `{ const m = sh.m, span = Math.min(innerWidth, innerHeight), RG = span * Math.min(TUNE.dragRangeX, TUNE.dragRangeY), cl = (v, a, b) => Math.max(a, Math.min(b, v));
      const ax = () => m.step === "lift" ? shmLiftAxis(m) : shmWingAxis(m, Math.max(0, shmWingCur(m)));
      const t = H.targets().find(q => !q.off) || H.centre(); H.down(t.x, t.y);
      for (let f = 0; f < 3600 && !(${val} >= ${goal}); f++) { const a = ax(); H.move(cl(t.x + a.ux * RG * 0.6, 2, innerWidth - 2), cl(t.y + a.uy * RG * 0.6, 2, innerHeight - 2)); H.tick(); } }`;
    for (const kind of kinds) {
      const sel = KINDS.indexOf(kind);
      for (let n = 1; n <= 10; n++) {
        const name = `${orient}-${view}-${kind}-${String(n).padStart(2, "0")}-${STEPS[n - 1]}`;
        if (!want(name)) continue;
        if (n === 1 && kind !== "gold") continue;   // (the doors and the choice look the same whichever he will pick)
        if (n === 2 && kind !== "gold") continue;
        await stage(n, sel, n === 1 ? "const c = H.centre(); H.down(c.x, c.y); H.tick(Math.round(60 * 0.5 / SB.doors.rate)); H.up(); H.tick(2);"
          : n === 10 ? "const t = H.targets()[0]; H.down(t.x, t.y); H.tick(30);" : "");
        const f = await read();
        await shot(name);
        if (n === 10) await page.evaluate(() => window.__satH.up());
        const allIn = f.targets.every(t => t.inside);
        let minSep = 1e9; for (let a = 0; a < f.targets.length; a++) for (let b = a + 1; b < f.targets.length; b++) minSep = Math.min(minSep, Math.hypot(f.targets[a].x - f.targets[b].x, f.targets[a].y - f.targets[b].y));
        if (f.targets.length > 1) fact(name, `its ${f.targets.length} targets at least two touch radii apart (${2 * f.hitR} px)`, minSep >= 2 * f.hitR, { minSep: Math.round(minSep) });
        fact(name, `step ${n} (${STEPS[n - 1]}) is current, its strip picture big and glowing (${n - 1} stars), every target ring inside the picture he can see, its cue "${WANTCUE[n]}" drawn, the house shown and steady, the mission's camera on`,
          f.i === n - 1 && f.strip.curAt === n - 1 && f.strip.done === n - 1 && allIn && f.cue === WANTCUE[n] && f.house === "house" && f.calm && (f.chase ? f.camW > 0 : f.aft), f);
        if (n >= 3) fact(name, "the chosen one lit, the others in the bay dimmed", f.lum[sel] >= 1.15 && f.lum.every((v, i) => i === sel || !f.sats[i] || v <= 0.6), { lum: f.lum, sats: f.sats });
        if (n === 4) fact(name, "the sight is open beside the picture, inside the screen", !!f.sight && f.sight.cx - f.sight.R >= 0 && f.sight.cx + f.sight.R <= W && f.sight.cy - f.sight.R >= 0 && f.sight.cy + f.sight.R <= Hh, f.sight);
        if (n === 9) fact(name, "the ring behind is drawn", f.ring, null);
        if (n === 7) fact(name, `the satellite framed close on its wings: drawn at least TUNE's step-7 floor (${f.wingPx} px) across`, f.satSize >= f.wingPx, { satSize: f.satSize });
        if (n === 10) fact(name, "the count is up while he holds the satellite (at 3), its ring filling", f.bigNum === "3" && f.fill > 0, { bigNum: f.bigNum, fill: f.fill });
      }
      // the payoff: the picture on the control screen
      const pn = `${orient}-${view}-${kind}-11-payoff`;
      if (want(pn)) {
        await stage(10, sel, "const t = H.targets()[0]; H.down(t.x, t.y); H.until(() => sh.m.fired, 12); H.up(); H.until(() => sh.m.pic >= 1, 20); H.until(() => sh.m.k.payT >= sh.m.k.rows[9].pay - 0.3 || sh.m.k.fin, 10);");
        const f = await read();
        await shot(pn);
        fact(pn, `the payoff: the picture has arrived on the control screen, drawn TUNE's floor (${f.minPx} px) or more across its short side, ten stars, the mission's camera still on it`, f.pic >= 1 && f.strip.done === 10 && f.picPx >= f.minPx && (f.chase ? f.camW > 0.99 : f.aft), f);
      }
    }
    // (r2) the doors shut, before his hold
    { const name = `${orient}-${view}-gold-01-doors-at-0`; if (want(name)) { await stage(1, 0); const f = await read(); await shot(name); fact(name, "the doors shut, the hold's ring empty on them", f.doors === 0 && f.cue === "hold" && f.fill === 0, f); } }
    // (r2) the doors fully open (the step's payoff: the sun's sweep)
    { const name = `${orient}-${view}-gold-01-doors-at-1`; if (want(name)) { await stage(1, 0, "const c = H.centre(); H.down(c.x, c.y); H.until(() => sh.m.doors >= 1, 20); H.up(); H.tick(20);"); const f = await read(); await shot(name); fact(name, "the doors open all the way, the step done", f.doors === 1 && f.done === 1, f); } }
    // (r2) just after his tap on the dish
    { const name = `${orient}-${view}-dish-02-just-tapped`; if (want(name)) { await stage(2, 0, "const t = H.targets()[1]; H.down(t.x, t.y); H.tick(2); H.up(); H.tick(4);"); const f = await read(); await shot(name); fact(name, "just after his tap: the dish chosen, lit, the other two dimmed", f.phase === "pay" && f.lum && f.lum[1] >= 1.15 && f.lum[0] <= 0.6 && f.lum[2] <= 0.6, f); } }
    // (r2) each rung of the help ladder on a drag step (5), a tap step (6) and a hold step (8)
    // (v239 r5: t2 removed from the mission -- its frames with it)
    for (const [n, kind] of [[5, "gold"], [6, "dish"], [8, "drum"]]) for (const [rung, at] of [["t1-pulse", "t1"], ["t3-ghost", "t3"]]) {
      const name = `${orient}-${view}-${kind}-${String(n).padStart(2, "0")}-ladder-${rung}`;
      if (!want(name)) continue;
      await stage(n, KINDS.indexOf(kind), `sh.m.k.idle = TUNE.shuttle.mission.kit.ladder.${at} + 0.2; H.tick(30);`);
      const f = await read(); await shot(name);
      const lv = { t1: 1, t3: 3 }[at];
      fact(name, `the help's rung ${lv}: ${at === "t1" ? "the target pulsing harder" : "the ghost hand showing the move"}`, f.lvl === lv && (at !== "t3" || f.ghost), f);
    }
    // (v239 r5, the law-reviewer) the ghost hand PART WAY along its held pull: the lift (5) and a wing (7)
    for (const n of [5, 7]) { const name = `${orient}-${view}-gold-${String(n).padStart(2, "0")}-ghost-part-way`; if (!want(name)) continue;
      await stage(n, 0, "const K = TUNE.shuttle.mission.kit, g = shmSatRows[" + (n - 1) + "].ghost(m); m.k.idle = K.ladder.t3 + K.ghost.pullIn + g.dur * 0.5 - 1 / 60; H.tick(1);");
      const g = await page.evaluate((n) => { const m = sh.m, gh = shmSatRows[n - 1].ghost(m), tr = (document.getElementById("mkGhost").getAttribute("transform") || "").match(/translate\(([-\d.]+) ([-\d.]+)\)/);
        if (!gh || !tr) return { gh: !!gh, tr: !!tr };
        const x = +tr[1], y = +tr[2], dx = gh.tx - gh.x, dy = gh.ty - gh.y, L2 = dx * dx + dy * dy || 1;
        return { kind: gh.kind, k: +(((x - gh.x) * dx + (y - gh.y) * dy) / L2).toFixed(2), len: Math.round(Math.sqrt(L2)), dur: +gh.dur.toFixed(2) }; }, n);
      const f = await read(); await shot(name);
      fact(name, "the help's ghost hand part way along the held pull (a third to two thirds of its track), pressed down", f.ghost && f.lvl === 3 && g.kind === "pull" && g.k >= 0.33 && g.k <= 0.67, Object.assign({ lvl: f.lvl, ghost: f.ghost }, g)); }
    // (r2) the sight gone green, the snares closing
    { const DRAG4 = (stop) => `{ const m = sh.m, c = H.centre(), span = Math.min(innerWidth, innerHeight); H.down(c.x, c.y);
      for (let f = 0; f < 3600 && !(${stop}); f++) { const dx = -m.mark[0], dy = m.mark[1], d = Math.hypot(dx, dy) || 1; H.move(c.x + dx / d * span * TUNE.dragRangeX * 0.8, c.y + dy / d * span * TUNE.dragRangeY * 0.8); H.tick(); } }`;
      { const name = `${orient}-${view}-gold-04-mid-drag`; if (want(name)) { await stage(4, 0, DRAG4("Math.hypot(m.mark[0], m.mark[1]) < 0.45")); const f = await read(); await shot(name); fact(name, "his finger down dragging the knob toward the socket, half way in, not yet caught", f.touching && !f.captured && f.mark < 0.5 && f.mark > f.capIn, f); await page.evaluate(() => window.__satH.up()); } }
      { const name = `${orient}-${view}-gold-04-captured`; if (want(name)) { await stage(4, 0, DRAG4("m.captured") + " H.up(); H.tick(Math.round(60 * SB.capture.closeT * 0.8));"); const f = await read(); await shot(name); fact(name, "the knob INSIDE the socket (its distance from the middle under the socket's inner radius), the sight gone green, the snares closing", f.captured && f.mark <= f.capIn && f.green && f.cap > 0.5 && f.cap < 0.95 && !!f.sight, f); } }
      { const name = `${orient}-${view}-gold-04-ghost`; if (want(name)) { await stage(4, 0, "sh.m.k.idle = TUNE.shuttle.mission.kit.ladder.t3 + 0.2; H.tick(30);"); const f = await read(); await shot(name); fact(name, "the help's ghost hand dragging the knob to the socket", f.ghost && f.lvl === 3 && !f.captured, f); } }
      { const name = `${orient}-${view}-gold-02-ghost`; if (want(name)) { await stage(2, 0, "sh.m.k.idle = TUNE.shuttle.mission.kit.ladder.t3 + 0.2; H.tick(30);"); const f = await read(); await shot(name); fact(name, "the help's ghost hand on a satellite", f.ghost && f.lvl === 3 && f.i === 1, f); } }
      { const name = `${orient}-${view}-gold-09-ghost`; if (want(name)) { await stage(9, 0, "sh.m.k.idle = TUNE.shuttle.mission.kit.ladder.t3 + 0.2; H.tick(30);"); const f = await read(); await shot(name); fact(name, "the help's ghost hand sliding toward the ring", f.ghost && f.lvl === 3 && f.i === 8, f); } }
      { const name = `${orient}-${view}-gold-09-finger-on-bullseye`; if (want(name)) {
        await stage(9, 0, `{ const m = sh.m, V = THREE.Vector3, ring = H.px(shmWorld(new V(0, SB.bay[0][1], SB.back.fore), new V())), ship = H.px(shmShipW(new V(0, SB.bay[0][1], 0), new V())), at = { x: mk.cue.dest.x, y: mk.cue.dest.y }, dx = ring.x - ship.x, dy = ring.y - ship.y, d = Math.hypot(dx, dy) || 1, span = Math.min(innerWidth, innerHeight);
          H.down(at.x, at.y); H.move(at.x + dx / d * span * 0.3, at.y + dy / d * span * 0.3); H.until(() => m.fore <= -SB.back.fore / 2 || m.inRing, 20); }`);
        const f = await read(); await shot(name); fact(name, "his finger put down ON the bullseye and dragged: the ship sliding to the ring all the same (half way)", f.touching && f.fore <= -1 && f.ring, f); await page.evaluate(() => window.__satH.up()); } }
    }
    // (r2) step 5 half lifted
    for (const kind of kinds) { const name = `${orient}-${view}-${kind}-05-half-lifted`; if (want(name)) { await stage(5, KINDS.indexOf(kind), PULL("m.lift", 0.5)); const f = await read(); await shot(name); fact(name, "his finger held pulling up the line: the satellite half way up out of the bay", f.touching && Math.abs(f.lift - 0.5) < 0.02, f); await page.evaluate(() => window.__satH.up()); } }
    // (r2) step 6 one antenna up, the next folded
    for (const kind of kinds) { const name = `${orient}-${view}-${kind}-06-one-up`; if (want(name)) { await stage(6, KINDS.indexOf(kind), "const t = H.targets().find(q => !q.off); H.down(t.x, t.y); H.tick(2); H.up(); H.tick(60);"); const f = await read(); await shot(name); fact(name, "one antenna sprung (green ball), the others folded (red)", f.ant.filter(Boolean).length === 1, f); } }
    // (r2) step 7 one wing out and one rolled; the drum's skirt half down
    for (const kind of kinds) { const name = `${orient}-${view}-${kind}-07-one-out`; if (want(name)) { await stage(7, KINDS.indexOf(kind), PULL("Math.max(m.wing[0], m.wing[1])", 1) + " H.up(); H.tick(30);"); const f = await read(); await shot(name); fact(name, kind === "drum" ? "the skirt's first half dropped by his pull, the second still up" : "one wing unrolled by his pull and lit, the other still rolled", Math.max(...f.wing) === 1 && Math.min(...f.wing) === 0, f); } }
    // (r3) the drum's second skirt half, mid-pull: its cue's track beside it, his finger held on it
    if (kinds.includes("drum")) { const name = `${orient}-${view}-drum-07-second-half-mid-pull`; if (want(name)) { await stage(7, 2, PULL("Math.max(m.wing[0], m.wing[1])", 1) + " H.up(); H.tick(30); " + PULL("Math.min(m.wing[0], m.wing[1])", 0.5)); const f = await read(); await shot(name); fact(name, "the skirt's first half down, the second half by his held pull half way down, its track drawn", f.touching && Math.max(...f.wing) === 1 && Math.abs(Math.min(...f.wing) - 0.5) < 0.03 && f.cue === "along", f); await page.evaluate(() => window.__satH.up()); } }
    // (v239 r5, the parent's item 2) step 7's SECOND track: the first part out by his held pull, the camera settled on the
    // second -- its track's both ends (a chevron's half round each) inside the picture he can see
    for (const kind of kinds) { const name = `${orient}-${view}-${kind}-07-second-track`; if (!want(name)) continue;
      await stage(7, KINDS.indexOf(kind), PULL("Math.max(m.wing[0], m.wing[1])", 1) + " H.up(); H.until(() => !!H.targets().find(q => !q.off), 5); H.tick(2);");
      const g = await page.evaluate(() => { const T = mk.cue && mk.cue.track, r = shmRectPx(false), R = MK.cue.chev / 2; if (!T) return { track: false };
        const mg = (x, y) => Math.round(Math.min(x - r.x0, r.x1 - x, y - r.y0, r.y1 - y) - R);
        return { track: true, start: [Math.round(T.x0), Math.round(T.y0)], end: [Math.round(T.x1), Math.round(T.y1)], mStart: mg(T.x0, T.y0), mEnd: mg(T.x1, T.y1), len: Math.round(Math.hypot(T.x1 - T.x0, T.y1 - T.y0)) }; });
      const f = await read(); await shot(name);
      fact(name, "the first part out; the second's track drawn, BOTH its ends inside the picture he can see (a chevron's half round each)", g.track && g.mStart >= 0 && g.mEnd >= 0 && Math.max(...f.wing) === 1 && Math.min(...f.wing) === 0, Object.assign({ wing: f.wing }, g)); }
    if (kinds.includes("drum")) { const name = `${orient}-${view}-drum-07-first-half-mid-pull`; if (want(name)) { await stage(7, 2, PULL("Math.max(m.wing[0], m.wing[1])", 0.5)); const f = await read();
      const d = await page.evaluate(() => { const m = sh.m, j = shmWingCur(m); return { own: Math.round(shmWingAxis(m, j).len), floor: TUNE.shuttle.mission.sat.wings.skirtFloorPx }; });
      await shot(name); fact(name, "the skirt's first half by his held pull half way down, its track drawn (its own drop on the screen printed)", f.touching && Math.abs(Math.max(...f.wing) - 0.5) < 0.03 && Math.min(...f.wing) === 0 && f.cue === "along", Object.assign({ wing: f.wing }, d)); await page.evaluate(() => window.__satH.up()); } }
    // (r2) step 9 mid-slide and arrived
    { const name = `${orient}-${view}-gold-09-mid-slide`; if (want(name)) { await stage(9, 0, "sh.m.fore = -SB.back.fore / 2; H.tick(2);"); const f = await read(); await shot(name); fact(name, "the ship half way to the ring behind", f.fore < -1 && !f.inRing && f.ring, f); } }
    { const name = `${orient}-${view}-gold-09-arrived`; if (want(name)) { await stage(9, 0, "sh.m.fore = -SB.back.fore; shmBackIn(sh.m); H.tick(20);"); const f = await read(); await shot(name); fact(name, "the ship in the ring (green)", f.inRing && f.phase === "pay", f); } }
    // (r2) step 10: the count at 3 and at 1, the firing, the climb, the tenth star
    for (const [tag, js, claim, ok] of [
      ["firing", "const t = H.targets()[0]; H.down(t.x, t.y); H.until(() => sh.m.fired, 12); H.up(); H.tick(8);", "the booster lit, the tenth star going on", f => f.fired && f.climbT >= 0 && f.climbT < 0.5],
      ["climb", "const t = H.targets()[0]; H.down(t.x, t.y); H.until(() => sh.m.fired, 12); H.up(); H.until(() => sh.m.climbT >= SB.booster.climbT * 0.75, 20);", "three quarters up its climb (SAT25's moment), the camera on the whole way", f => f.fired && f.climbT > 1],
      ["star", "const t = H.targets()[0]; H.down(t.x, t.y); H.until(() => sh.m.fired, 12); H.up(); H.until(() => sh.m.climbT >= SB.booster.climbT + 0.3, 20);", "at the top of the climb: a bright star that stays, inside the picture", f => f.fired],
      ["tenth-star", "const t = H.targets()[0]; H.down(t.x, t.y); H.until(() => sh.m.fired, 12); H.up(); H.tick(20);", "ten stars on the strip", f => f.done === 10 && f.strip.done === 10],
    ]) for (const kind of (tag === "firing" || tag === "climb" ? KINDS : ["gold"])) { const name = `${orient}-${view}-${kind}-10-${tag}`; if (!want(name)) continue; const k = KINDS.indexOf(kind); await stage(10, k, js); const f = await read(); await shot(name); fact(name, claim, ok(f), f);   // (v240 r3: the firing and the climb for every satellite, each read off its own satellite)
      // (r3, N1) the payoff in the picture, as numbers off the frame drawn
      if (tag === "firing" || tag === "climb" || tag === "star") {
        const g = await page.evaluate(([tag, k]) => { const H = window.__satH, L = window.__lp, C = L.camera, B = shm.built.satellite, BS = TUNE.shuttle.mission.sat.booster, r = shmRectPx(false); H.pose();
          const spx = (sp) => sp.scale.x / (2 * sp.position.distanceTo(C.position) * Math.tan(C.fov * Math.PI / 360)) * innerHeight, inR = (p) => !p.off && p.x >= r.x0 && p.x <= r.x1 && p.y >= r.y0 && p.y <= r.y1;
          if (tag === "firing") { const p = H.px(B.flame.position); return { px: Math.round(spx(B.flame)), floor: BS.flamePx, op: +B.flame.material.opacity.toFixed(2), inside: inR(p), on: H.drawn(B.flame) }; }
          if (tag === "star") { const p = H.px(B.star.position); return { px: Math.round(spx(B.star)), floor: BS.starPx, op: +B.star.material.opacity.toFixed(2), inside: inR(p), on: H.drawn(B.star) }; }
          return { y: Math.round(H.px(B.sats[k].position).y) }; }, [tag, k]);
        if (tag === "firing") fact(name, `the flame under it drawn at least ${g.floor} px across, at least 0.9 bright, inside the picture`, g.on && g.px >= g.floor && g.op >= 0.9 && g.inside, g);
        if (tag === "star") fact(name, `the star drawn at least ${g.floor} px across, fully bright, inside the picture`, g.on && g.px >= g.floor && g.op >= 0.99 && g.inside, g);
        if (tag === "climb") { const y0 = await page.evaluate((k) => { const H = window.__satH; H.toOrbit({ chase: state.viewChase }); shmSatStage(10, k); H.tick(330); const t = H.targets()[0]; H.down(t.x, t.y); H.until(() => sh.m.fired, 12); H.up(); H.until(() => sh.m.climbT >= 0.25, 5); H.pose(); return Math.round(H.px(shm.built.satellite.sats[k].position).y); }, k);
          const up = await page.evaluate(() => TUNE.shuttle.mission.sat.booster.upPx); fact(name, `the satellite gone UP the picture since the firing, at least ${up} px`, y0 - g.y >= up, { atFiring: y0, now: g.y }); }
      }
      await page.evaluate(() => window.__satH.up()); }
    // (v239 r6, the render-critic's block: the numeral was over the camera button) the count at 3, 2 AND 1, each
    // satellite: the numeral's box at its largest (its beat's start) clear of every button shown, the strip and the
    // satellite, on the screen; its scale (`MK.place.shrink`'s rung) printed
    for (const kind of kinds) for (const d of ["3", "2", "1"]) {
      const name = `${orient}-${view}-${kind}-10-count-${d}`; if (!want(name)) continue;
      await stage(10, KINDS.indexOf(kind), `const t = H.targets()[0]; H.down(t.x, t.y); H.until(() => el.bigNum.classList.contains("on") && el.bigNum.textContent === '${d}', 12); H.tick(10);`);
      const g = await page.evaluate(() => { const H = window.__satH, e = el.bigNum, beat = TUNE.shuttle.mission.kit.num.beat, B = shm.built.satellite; H.pose();
        const r = e.getBoundingClientRect(), cx = (r.left + r.right) / 2, cy = (r.top + r.bottom) / 2, hw = e.offsetWidth * beat / 2, hh = e.offsetHeight * beat / 2;
        const nb = { x0: cx - hw, x1: cx + hw, y0: cy - hh, y1: cy + hh }, hit = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
        const vis = (b) => { if (!b || b.classList.contains("hidden")) return false; const cs = getComputedStyle(b); return cs.display !== "none" && cs.visibility !== "hidden" && +cs.opacity > 0.01 && b.getBoundingClientRect().width > 0; };
        const btns = Object.keys(BUTTONS).map(id => el[id]).filter(vis).map(b => { const q = b.getBoundingClientRect(); return { id: b.id, x0: q.left, x1: q.right, y0: q.top, y1: q.bottom }; });
        let near = null; for (const b of btns) { const gp = Math.max(b.x0 - nb.x1, nb.x0 - b.x1, b.y0 - nb.y1, nb.y0 - b.y1); if (!near || gp < near.g) near = { id: b.id, g: Math.round(gp) }; }
        const sb = H.boxPx(H.outline(B.sats[sh.m.sel])), S = mk.stripOn && mk.strip;
        return { digit: e.classList.contains("on") ? e.textContent : "", at: [Math.round(cx), Math.round(cy)], box: [Math.round(hw * 2), Math.round(hh * 2)], font: Math.round(parseFloat(getComputedStyle(e).fontSize)), scale: mk.numK,
          over: btns.filter(b => hit(nb, b)).map(b => b.id), near, overSat: hit(nb, sb), overStrip: !!S && hit(nb, S), onScreen: nb.x0 >= 0 && nb.x1 <= innerWidth && nb.y0 >= 0 && nb.y1 <= innerHeight, buttons: btns.map(b => b.id) }; });
      await shot(name);
      fact(name, `the count at ${d}: the numeral's box at its largest (x1.5) clear of every button shown, the strip and the satellite, on the screen; drawn at scale ${g.scale}`, g.digit === d && g.over.length === 0 && g.buttons.length > 0 && !g.overSat && !g.overStrip && g.onScreen, g);
      await page.evaluate(() => window.__satH.up());
    }
    // (v239 r5) the frame after the payoff: the mission over, where the camera looks, and the star if the game shows one
    { const name = `${orient}-${view}-gold-12-after-payoff`; if (want(name)) {
      await stage(10, 0, "const t = H.targets()[0]; H.down(t.x, t.y); H.until(() => sh.m.fired, 12); H.up(); H.until(() => sh.m.k.fin, 30); H.tick(60);");
      const g = await page.evaluate(() => { const H = window.__satH, B = shm.built.satellite, r = shmRectPx(false); H.pose(); const p = H.px(B.star.position);
        return { fin: !!(sh.m && sh.m.k && sh.m.k.fin), step: sh.m && sh.m.step, star: H.drawn(B.star), op: +B.star.material.opacity.toFixed(2), inside: !p.off && p.x >= r.x0 && p.x <= r.x1 && p.y >= r.y0 && p.y <= r.y1, at: [Math.round(p.x), Math.round(p.y)] }; });
      await shot(name);
      fact(name, "after the payoff: the mission done (what the frame shows of the star is printed: drawn, bright, inside the picture)", g.fin, g); } }
    // (r2) the house starting to pulse: the tenth star given
    { const name = `${orient}-${view}-house-starts-pulsing`; if (want(name)) { await stage(10, 0, "const t = H.targets()[0]; H.down(t.x, t.y); H.until(() => sh.m.given, 12); H.up(); H.tick(30);"); const f = await read(); await shot(name); fact(name, "the tenth star given: the house no longer steady (it pulses now)", f.given && !f.calm, f); } }
    // (r2) the strip with 13 pictures at 390 wide (portrait only)
    if (W === 390) { const name = `${orient}-${view}-strip-13`; if (want(name)) {
      await stage(5, 0);
      // (r3) the frame that paints redraws the strip from the mission's own rows: they are lengthened to 13 for the shot
      // (three more pictures) and put back after it; the count is read off the page AFTER the painted frame
      await page.evaluate(() => { const k = sh.m.k; k.__rows = k.rows; k.__done = k.done; k.rows = k.rows.concat(k.rows.slice(0, 3)); k.done = k.done.concat([false, false, false]); mk.stripKey = ""; });
      await shot(name);
      const f = await page.evaluate(() => { const icons = [...document.querySelectorAll("#mkStrip .mkIcon")].filter(e => e.getBoundingClientRect().width > 0); return { n: icons.length, minW: Math.round(Math.min(...icons.map(e => e.getBoundingClientRect().width))), right: Math.round(Math.max(...icons.map(e => e.getBoundingClientRect().right))), left: Math.round(Math.min(...icons.map(e => e.getBoundingClientRect().left))), shown: !document.getElementById("mkStrip").classList.contains("mkHidden") }; });
      fact(name, "13 pictures drawn on the strip at 390 wide (counted from the page after the painted frame), each at least 24 px, all on the screen", f.shown && f.n === 13 && f.minW >= 24 && f.left >= 0 && f.right <= W, f);
      await page.evaluate(() => { const k = sh.m.k; k.rows = k.__rows; k.done = k.__done; delete k.__rows; delete k.__done; mk.stripKey = ""; window.__satH.tick(1); });
    } }
    // the house pressed at steps 4, 7 and 10: on the frame after the press
    for (const n of [4, 7, 10]) {
      const name = `${orient}-${view}-house-at-${String(n).padStart(2, "0")}`;
      if (!want(name)) continue;
      const before = await page.evaluate(([view, n]) => { const H = window.__satH; H.toOrbit({ chase: view === "chase" }); shmSatStage(n, 0); H.tick(330); if (n === 10) { const t = H.targets()[0]; H.down(t.x, t.y); H.tick(70); } return { bigNum: el.bigNum.classList.contains("on"), sight: mk.sightOn }; }, [view, n]);
      await page.evaluate(() => { el.skipBtn.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true, pointerType: "touch" })); el.skipBtn.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, cancelable: true, pointerType: "touch" })); window.__satH.up(); window.__satH.tick(1); });
      const f = await page.evaluate(() => ({ step: sh.m && sh.m.step, phase: sh.phase, bigNum: el.bigNum.classList.contains("on"), sight: mk.sightOn, strip: !document.getElementById("mkStrip").classList.contains("mkHidden"), layer: !document.getElementById("mkLayer").classList.contains("mkHidden"), cues: MK_CUE_IDS.filter(id => !document.getElementById(id).classList.contains("mkHidden")) }));
      await shot(name);
      fact(name, `the house pressed at step ${n}: on the frame after, home begun, the strip, the rings, the cues and the sight gone, the numeral down`, f.step === "home" && f.phase !== "orbit" && !f.bigNum && !f.sight && !f.strip && !f.layer && f.cues.length === 0, { before, after: f });
    }
    fact(`${orient}-${view} page`, "no page errors", errors.length === 0, errors.slice(0, 3));
    await page.close();
  }
  fs.writeFileSync(path.join(OUT, "renders-facts.txt"), facts.join("\n") + "\n");
  console.log(facts.join("\n"));
  console.log(`\n${facts.length - bad} facts held, ${bad} failed -- ${OUT}`);
  await browser.close(); srv.close();
  process.exit(bad ? 1 : 0);
})();
