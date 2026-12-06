"use strict";
// The space shuttle (v235), rendered through the game's own loop to LOOK at -- one flight per camera,
// paused at each moment and painted, landscape and portrait, chase and seat:
//   steam      the count, the main engines lit: the steam billowing out sideways from the pad
//   liftoff    off the pad, beside the tower
//   onback     on its back, arcing over, the boosters' trails behind
//   canopies   both boosters under their canopies, in the ORDINARY chase view (the camera holds them in frame)
//   tanksep    the tank dropping away at the edge of space
//   orbit      the doors open over the Earth, the house pulsing
//   -- he presses the house --
//   turn       the doors shut, half way through the turn tail-first
//   burn       its engines firing, tail-first
//   reentry    at the belly's peak glow
//   handover   the glide begins: the first rings ahead
//   sturn      banked in an S-turn, rings ahead
//   shortfinal the wheels coming down, the runway ahead
//   touchdown  on the main wheels
//   chute      the drag chute streaming
//   stopped    stopped on the runway, the celebration
//   bang       a dive into the ground off the runway (its own flight), and
//   comeback   back at the last ring he flew through
//   ny / london  short final at New York and at London (their own flights)
//   card       the picker, and the shuttle's card
// (round 2) and: ignition (the go arrow), boostersep (the moment they peel off), tanksep 1-2 s after release,
//   predoors (orbit just before the doors open), orbit + orbit2 (the house, two frames of its pulse), wheels (a
//   RENDER-ONLY camera low at the side, the wheels on their way down), touchdown/chute/stopped at New York and London
//   too, and sign (a render-only close-up of the motorway's exit board nearest the pad)
// (round 3) and: lift (the engines lit at zero, before it rises), doors (the bay doors half open), orbit + orbit2 half a
//   second apart (the house's pulse), rings (the first ring as the rings appear), arrow (the home arrow pointing at a
//   ring off his screen), and render-only low side frames at the instant of touchdown at all three airports (td-side)
//   node scripts/shuttle_renders.js [root]   -> evidence/shuttle/b3/  (OUT=... to move it; ONLY=name,name to pick)
const path = require("path"), fs = require("fs");
const { launch, openGame, serve } = require("./art_rig.js");

// [name, until, then]: step at 1/60 until `until`; `then` runs once after the picture (the house, pressed)
const SCENES = [
  ["ignition", "sh.phase === 'count' && sh.mains && sh.c.t <= 2.2"],
  ["steam", "sh.phase === 'count' && sh.mains && sh.c.t <= 1.0"],
  ["lift", "sh.phase === 'climb' && sh.t >= 0.05"],
  ["liftoff", "sh.phase === 'climb' && sh.t >= 4.5"],
  ["onback", "sh.phase === 'climb' && sh.t >= 17"],
  ["boostersep", "sh.phase === 'climb' && sh.srbGone && window.__lp.state.gameT - sh.sepAt >= 0.6"],
  ["canopies", "typeof shCanopyHold === 'function' && shCanopyHold() > 0.99 && sh.boosters.length === 2 && sh.boosters.every(b => b.mode === 'open' && b.t > 1.4)"],
  ["tanksep", "sh.tankGone && window.__lp.state.gameT - sh.tankAt >= 1.6"],
  ["predoors", "sh.phase === 'orbit' && sh.ot >= TUNE.shuttle.doorsAfter * 0.7"],
  ["doors", "sh.phase === 'orbit' && sh.ot >= TUNE.shuttle.doorsAfter + TUNE.shuttle.doorsT * 0.5"],
  ["orbit", "sh.phase === 'orbit' && sh.ot >= TUNE.shuttle.doorsAfter + TUNE.shuttle.doorsT + 1.5"],
  ["orbit2", "sh.phase === 'orbit' && sh.ot >= TUNE.shuttle.doorsAfter + TUNE.shuttle.doorsT + 2.0", "home"],
  ["turn", "sh.phase === 'turn' && sh.t >= TUNE.shuttle.home.turnAfter + TUNE.shuttle.home.turnT * 0.5"],
  ["burn", "sh.phase === 'burn' && sh.t >= 1.5"],
  ["reentry", "sh.phase === 'reentry' && sh.heat >= TUNE.shuttle.home.glow.peak * 0.97"],
  ["rings", "sh.phase === 'reentry' && sh.w.re && sh.w.re.s > sh.w.re.len * 0.6"],
  ["handover", "sh.phase === 'glide' && sh.t >= 1.2"],
  ["sturn", "sh.phase === 'glide' && Math.abs(sh.w.bank) >= 14 && sh.w.eaten >= 3"],
  ["wheels", "sh.phase === 'final' && sh.gear >= 0.55", null, "wheels"],
  ["shortfinal", "sh.phase === 'final' && sh.gear >= 0.9"],
  ["td-side", "sh.phase === 'rollout'", null, "tdside"],
  ["touchdown", "sh.phase === 'rollout' && sh.w.rollT >= 0.1"],
  ["chute", "sh.phase === 'rollout' && sh.chuteT >= 1.6"],
  ["stopped", "sh.phase === 'stopped' && sh.w.stopT >= 1.2"],
];
const FLIGHTS2 = [
  // the bang and the come-back: dive after three rings
  { name: "bang", orbit: {}, hand: "dive3", scenes: [["bang", "window.__lp.state.exploding && window.__lp.state.explodeTimer <= 1.5"], ["comeback", "!window.__lp.state.exploding && sh.w && sh.w.bangs >= 1 && sh.t >= 0.8"]] },
  // (round 4) the arrow to the next ring, the ring WHOLLY off his screen: turned 100 deg off the path high in the glide
  // (pale sky behind it), and turned right round on New York's final (the ground and the city behind it)
  { name: "arrow", orbit: {}, hand: "turn,100,glide", scenes: [["arrow-sky", "el.homeArrow.classList.contains('on') && window.__held >= 90"]] },
  { name: "arrowny", orbit: { x: 0, z: -2000, h: Math.PI }, hand: "turn,180,final", scenes: [["arrow-ground", "el.homeArrow.classList.contains('on') && window.__held >= 90"]] },
  { name: "ny", orbit: { x: 0, z: -2000, h: Math.PI }, scenes: [["ny", "sh.phase === 'final' && sh.w.sNear <= 650"], ["ny-td-side", "sh.phase === 'rollout'", "tdside"], ["ny-touchdown", "sh.phase === 'rollout' && sh.w.rollT >= 0.1"],
    ["ny-chute", "sh.phase === 'rollout' && sh.chuteT >= 1.6"], ["ny-stopped", "sh.phase === 'stopped' && sh.w.stopT >= 1.2"]] },
  { name: "london", orbit: { x: 0, z: 5300, h: Math.PI }, scenes: [["london", "sh.phase === 'final' && sh.w.sNear <= 650"], ["london-td-side", "sh.phase === 'rollout'", "tdside"], ["london-touchdown", "sh.phase === 'rollout' && sh.w.rollT >= 0.1"],
    ["london-chute", "sh.phase === 'rollout' && sh.chuteT >= 1.6"], ["london-stopped", "sh.phase === 'stopped' && sh.w.stopT >= 1.2"]] },
];

async function render(root) {
  const out = process.env.OUT || path.resolve(__dirname, "..", "evidence", "shuttle", "b4");
  const only = process.env.ONLY ? process.env.ONLY.split(",") : null;
  fs.mkdirSync(out, { recursive: true });
  const port = +(process.env.PORT || 8197), srv = serve(root, port), browser = await launch();
  for (const [orient, size] of [["land", { width: 1280, height: 800 }], ["port", { width: 820, height: 1180 }]]) {
    const errors = [];
    const page = await openGame(browser, port, { ...size, errors });
    await page.evaluate(() => { window.__lp.api.skipScreens(); for (let i = 0; i < 3; i++) window.__paint(); });
    await page.screenshot({ timeout: 180000 });
    const shoot = async (name, view) => {
      // (the T-0 flash is a 110 ms real-time class: the sim runs faster than the clock, so it is taken off here)
      await page.evaluate(() => { for (let i = 0; i < 2; i++) window.__paint(); el.flash.style.transition = "none"; el.flash.classList.remove("on"); });
      await page.waitForTimeout(60);
      const f = path.join(out, `${orient}-${view}-${name}.png`);
      await page.screenshot({ path: f, timeout: 180000 });
      console.log("wrote", f);
    };
    // a RENDER-ONLY camera (never the game's): painted once, then the camera put where the picture wants it and drawn
    const shootCam = async (name, view, cam) => {
      await page.evaluate((cam) => {
        for (let i = 0; i < 2; i++) window.__paint();
        const L = window.__lp, C = L.camera, V = THREE.Vector3;
        if (cam === "tdside") {
          // the instant of touchdown: low at the side, level with the wheels, the runway under them
          const h = sh.w.heading, f = new V(-Math.sin(h), 0, -Math.cos(h)), r = new V(Math.cos(h), 0, -Math.sin(h));
          const g = Math.max(terrainEff(sh.P.x, sh.P.z), TUNE.waterLevel);
          C.position.copy(sh.P).addScaledVector(r, 46).addScaledVector(f, 6); C.position.y = g + 2.2;
          C.up.set(0, 1, 0); C.lookAt(sh.P.x - f.x * 4, g + 3, sh.P.z - f.z * 4);
        } else if (cam === "wheels") {
          // low at the side and a little ahead, looking up at the belly: the wheels on their way down
          const h = sh.w.heading, f = new V(-Math.sin(h), 0, -Math.cos(h)), r = new V(Math.cos(h), 0, -Math.sin(h));
          C.position.copy(sh.P).addScaledVector(r, 34).addScaledVector(f, 18).add(new V(0, -9, 0));
          C.up.set(0, 1, 0); C.lookAt(sh.P.x, sh.P.y - 3, sh.P.z);
        } else if (cam === "sign") {
          const LS = TUNE.launchSite;
          const ex = highway.exits.slice().sort((a, b) => Math.hypot(a.bx - LS.x, a.bz - LS.z) - Math.hypot(b.bx - LS.x, b.bz - LS.z))[0];
          const at = hwySampleAt(ex.s * highway.length), fx = -at.fx, fz = -at.fz;   // the board faces the traffic coming toward it
          const y = ex.y + HW.boardH;
          C.position.set(ex.bx - at.fx * 38, y + 2, ex.bz - at.fz * 38);
          C.up.set(0, 1, 0); C.lookAt(ex.bx, y, ex.bz);
          window.__signAt = { s: ex.s, icon: ex.icon, to: ex.to, bx: Math.round(ex.bx), bz: Math.round(ex.bz), fromPad: Math.round(Math.hypot(ex.bx - LS.x, ex.bz - LS.z)), face: [fx, fz] };
        }
        C.updateMatrixWorld();
        L.renderer.render(L.scene, C);
      }, cam);
      const f = path.join(out, `${orient}-${view}-${name}.png`);
      await page.screenshot({ path: f, timeout: 180000 });
      console.log("wrote", f, cam === "sign" ? JSON.stringify(await page.evaluate(() => window.__signAt)) : "");
    };
    const runTo = (until, hand) => page.evaluate(([until, hand]) => {
      const L = window.__lp, test = new Function("sh", "TUNE", "el", "return " + until);
      for (let i = 0; i < 60 * 240; i++) {
        if (test(sh, TUNE, el)) return true;
        if (sh.phase === "pad" || sh.phase === "count") L.state.throttleHeld = until.indexOf("'count'") >= 0 || until.indexOf("'pad'") < 0;
        else L.state.throttleHeld = false;
        if (hand === "dive3" && sh.w && (sh.phase === "glide" || sh.phase === "final") && sh.w.eaten >= 3 && !(sh.w.bangs >= 1) && !L.state.exploding) L.api.setStick(0, -1);
        else if (hand && hand.startsWith("turn,") && sh.w && !L.state.exploding) {
          // held turned `off` deg from where he was going once in `ph` (frame by frame), the camera following
          const [, off, ph] = hand.split(","), go = ph === "final" ? sh.phase === "final" && sh.w.sNear <= 1800 : sh.phase === "glide" && sh.t > 3;
          if (window.__h0 === undefined && go) { window.__h0 = sh.w.heading; window.__held = 0; }
          if (window.__h0 !== undefined) { sh.w.heading = window.__h0 + (+off) * Math.PI / 180; window.__held++; }
          L.api.clearStick();
        }
        else L.api.clearStick();
        L.update(1 / 60);
      }
      return false;
    }, [until, hand || null]);
    for (const view of ["chase", "seat"]) {
      await page.evaluate((view) => {
        const L = window.__lp;
        L.api.setVehicle("shuttle"); L.api.spawnAt(0, 0); L.api.skipScreens();
        L.api.setView(view === "chase");
        window.__n = 0;
        confetti.length = 0;   // (the last flight's celebration: the render run's leftover, never the game's -- confetti lives 3.4 s, the pad comes 6 s after the stop)
      }, view);
      // the GLBs: wait for both to land (they are fetched the first time he picks it)
      await page.waitForFunction(() => modelState.shuttleOrbiter === "ready" && modelState.shuttleStack === "ready", null, { timeout: 60000 }).catch(() => console.log("models not ready"));
      await page.evaluate(() => { for (let i = 0; i < 5; i++) window.__lp.update(1 / 60); });
      if (view === "chase" && (!only || only.includes("sign"))) await shootCam("sign", "close", "sign");
      for (const [name, until, then, cam] of SCENES) {
        const ok = await runTo(until);
        if (!ok) { console.log("never reached", name, view); break; }
        if (!only || only.includes(name)) { if (cam) { if (view === "chase") await shootCam(name, "render", cam); } else await shoot(name, view); }
        if (then === "home") await page.evaluate(() => shHome());
      }
      for (const F of FLIGHTS2) {
        if (only && !F.scenes.some(([n]) => only.includes(n))) continue;
        await page.evaluate(([o, chase]) => {
          const L = window.__lp, S = L.state;
          L.api.setVehicle("shuttle"); L.api.spawnAt(0, 0); L.api.skipScreens(); L.api.clearStick(); L.api.setView(chase);
          confetti.length = 0;
          for (let i = 0; i < 10; i++) L.update(1 / 60);
          L.api.setThrottle(true);
          for (let i = 0; i < 12 * 140 && !(sh.phase === "orbit" && sh.doors >= 1); i++) { if (sh.phase !== "pad" && sh.phase !== "count") L.api.setThrottle(false); L.update(1 / 12); }
          L.api.setThrottle(false);
          if (o.z !== undefined) {
            S.x = o.x; S.z = o.z; sh.az = o.h; sh.look.yaw = sh.look.pitch = 0;
            shBasisQ(new THREE.Vector3(-Math.sin(o.h), 0, -Math.cos(o.h)), new THREE.Vector3(0, 1, 0), sh.qOrb); sh.qSep.copy(sh.qOrb);
          }
          for (let i = 0; i < 40; i++) L.update(1 / 60);
          window.__h0 = undefined; window.__held = 0;
          shHome();
        }, [F.orbit, view === "chase"]);
        for (const [name, until, cam] of F.scenes) {
          const ok = await runTo(until, F.hand);
          if (!ok) { console.log("never reached", name, view); break; }
          if (!only || only.includes(name)) { if (cam) { if (view === "chase") await shootCam(name, "render", cam); } else await shoot(name, view); }
        }
        await page.evaluate(() => window.__lp.api.clearStick());
      }
    }
    // the picker, and the card
    if (!only || only.includes("card")) {
      await page.evaluate(() => {
        const L = window.__lp;
        L.api.setVehicle("shuttle"); L.api.spawnAt(0, 0); L.api.skipScreens();
        for (let i = 0; i < 10; i++) L.update(1 / 60);
        el.screenVehicle.classList.remove("hiddenS");
        document.querySelector('.vehCard[data-v="shuttle"]').scrollIntoView({ block: "center" });
        window.__paint();
      });
      await page.screenshot({ path: path.join(out, `${orient}-picker.png`), timeout: 180000 });
      await page.locator('.vehCard[data-v="shuttle"]').screenshot({ path: path.join(out, `${orient}-card.png`) });
    }
    console.log("errors:", JSON.stringify(errors.slice(0, 5)));
    await page.close();
  }
  await browser.close(); srv.close();
}
module.exports = render;
if (require.main === module) {
  const args = process.argv.slice(2), root = args[0] && fs.existsSync(path.join(args[0], "cockpit")) ? args[0] : path.join(__dirname, "..");
  render(path.resolve(root));
}
