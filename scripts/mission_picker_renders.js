"use strict";
// THE SHUTTLE'S MISSION SCREEN (v238), rendered to LOOK at, each frame asserting its own fact (FACT lines; any FAIL exits 1).
// Every viewport, both ways up (390x844, 820x1180, 1024x768, 1280x800 and their turns):
//   <vp>-mission2/3/4   the screen with two cards (the registered missions), then three and four (planted harness stubs with
//                       their own pictures): every card whole, no scroll, the rows even, nothing on it but the cards
//   <vp>-notready       the frame after the shuttle's card opened it: the cards dimmed (the tap rule's frames)
//   <vp>-ready          the first frame a press acts: the cards full
//   <vp>-pressed-<key>  what pressing that card gives: the shuttle on its pad, the screens gone
//   <vp>-lit-<key>      the screen opened again over the pad in daylight, his card lit
//   <vp>-plane-dir      the plane's direction screen, for comparison (same scrim: a FACT)
//   <vp>-rocket-dest    the rocket's destination screen (moon, Mars, the station), beside the mission screen
//   cards-<key>         each mission card alone, close
//   node scripts/mission_picker_renders.js [root]   -> evidence/v238/r2/renders/  (OUT=... to move it)
const path = require("path"), fs = require("fs");
const { launch, openGame, serve } = require("./art_rig.js");

const VPS = [[390, 844], [844, 390], [820, 1180], [1180, 820], [1024, 768], [768, 1024], [1280, 800], [800, 1280]];
const STUB = '<svg viewBox="0 0 220 160"><circle cx="70" cy="70" r="46" fill="#COL"/><path d="M130 120 L200 40 L210 130 Z" fill="#2b4fb0"/></svg>';

(async () => {
  const root = path.resolve(process.argv[2] || path.join(__dirname, ".."));
  const out = path.resolve(process.env.OUT || path.join(__dirname, "..", "evidence", "v238", "r2", "renders"));
  fs.mkdirSync(out, { recursive: true });
  const port = 8233, srv = serve(root, port), browser = await launch("swiftshader");
  let fails = 0;
  const fact = (name, ok, d) => { if (!ok) fails++; console.log(`FACT ${ok ? "ok  " : "FAIL"} ${name}  ${JSON.stringify(d)}`); };
  for (const [w, h] of VPS) {
    const errors = [];
    const page = await openGame(browser, port, { width: w, height: h, errors });
    const vp = `${w}x${h}`;
    await page.waitForFunction(() => { window.__lp.api.setVehicle("shuttle"); return modelState.shuttleOrbiter === "ready" && modelState.shuttleStack === "ready"; }, null, { timeout: 90000, polling: 250 }).catch(() => {});
    const read = () => page.evaluate(() => {
      const up = (id) => !document.getElementById(id).classList.contains("hiddenS");
      const scr = document.getElementById("screenMission"), cards = [...scr.querySelectorAll(".missionCard")];
      const R = cards.map(c => c.getBoundingClientRect());
      const rows = {}; for (const r of R) { const k = Math.round(r.top); rows[k] = (rows[k] || 0) + 1; }
      const rowN = Object.values(rows);
      return { mission: up("screenMission"), vehicles: up("screenVehicle"), dir: up("screenDir"), dest: up("screenDest"), n: cards.length,
               lit: cards.filter(c => c.classList.contains("sel")).map(c => c.dataset.m), keys: cards.map(c => c.dataset.m),
               vehLit: [...document.querySelectorAll(".vehCard.sel")].map(c => c.dataset.v), phase: sh.phase, key: state.vehicleKey,
               dim: scr.classList.contains("notReady"), op: cards[0] ? +getComputedStyle(cards[0]).opacity : null,
               others: [...scr.children].filter(c => !c.classList.contains("missionCard")).length,
               rowN, even: rowN.length ? Math.max(...rowN) - Math.min(...rowN) <= 1 : true, scroll: scr.scrollHeight - scr.clientHeight,
               inside: !up("screenMission") || R.every(r => r.left >= 0 && r.top >= 0 && r.right <= innerWidth + 0.5 && r.bottom <= innerHeight + 0.5) };
    });
    // he opens it: the vehicles, the shuttle's card; `frames` frames then pass (the tap rule's, plus two, by default)
    const open = (frames) => page.evaluate((frames) => {
      const L = window.__lp, tap = (e, t) => e.dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, pointerId: 2, clientX: 0, clientY: 0 }));
      L.api.skipScreens(); L.openPickerAnywhere(); L.update(1 / 60);
      const v = document.querySelector('.vehCard[data-v="shuttle"]'); tap(v, "pointerdown"); tap(v, "pointerup");
      const n = frames === undefined ? TUNE.shuttle.mission.picker.freshFrames + 2 : frames;
      for (let i = 0; i < n; i++) L.update(1 / 60);
    }, frames);
    const shot = async (name) => { await page.evaluate(() => window.__paint()); await page.screenshot({ path: path.join(out, `${vp}-${name}.png`), timeout: 180000 }); };
    const fresh = await page.evaluate(() => TUNE.shuttle.mission.picker.freshFrames);
    await page.evaluate(() => { window.__lp.api.setVehicle("prop"); window.__lp.api.spawnAt(0, 0); window.__lp.api.skipScreens(); for (let i = 0; i < 30; i++) window.__lp.update(1 / 60); });
    // not ready, then ready
    await open(1); let r = await read();
    fact(`${vp}-notready`, r.mission && r.dim && r.op < 0.5, r); await shot("notready");
    await page.evaluate((k) => { for (let i = 0; i < k; i++) window.__lp.update(1 / 60); }, fresh - 1); r = await read();
    fact(`${vp}-ready`, r.mission && !r.dim && r.op === 1, r); await shot("ready");
    // two, three and four cards
    await open(); r = await read();
    fact(`${vp}-mission2`, r.mission && !r.dir && r.n === 2 && r.others === 0 && r.inside && r.even && r.scroll <= 0, r); await shot("mission2");
    for (const n of [3, 4]) {
      await page.evaluate(([n, stub]) => {
        const H = (k, c) => { shmRegister(k, { start: (m) => { m.step = "stub"; }, frame() {}, skip() {}, reset() {}, pose() {}, cam: () => 0, aft: () => false, dragMine: () => false, ensure: () => ({}), chase() {}, seat() {}, card: c }); };
        delete SHM_MISSIONS.rStubA; delete SHM_MISSIONS.rStubB; H("rStubA", stub.replace("COL", "ffd23e")); if (n === 4) H("rStubB", stub.replace("COL", "e0483e"));
      }, [n, STUB]);
      await open(); r = await read();
      fact(`${vp}-mission${n}`, r.mission && r.n === n && r.others === 0 && r.inside && r.even && r.scroll <= 0, r); await shot(`mission${n}`);
    }
    await page.evaluate(() => { delete SHM_MISSIONS.rStubA; delete SHM_MISSIONS.rStubB; shmCards(); window.__lp.api.skipScreens(); });
    // each card pressed; then the screen again over the pad in daylight, his card lit
    for (const key of ["satellite", "dock"]) {
      await open();
      await page.evaluate((key) => { document.querySelector(`#screenMission .missionCard[data-m="${key}"]`).dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true, pointerId: 2, clientX: 0, clientY: 0 })); for (let i = 0; i < 30; i++) window.__lp.update(1 / 60); }, key);
      r = await read(); fact(`${vp}-pressed-${key}`, !r.mission && !r.vehicles && r.phase === "pad" && r.key === "shuttle", r); await shot(`pressed-${key}`);
      await open(); r = await read(); fact(`${vp}-lit-${key}`, r.mission && r.lit.join() === key, r); await shot(`lit-${key}`);
    }
    // the plane's direction screen: the same scrim as the mission screen (its computed background, opacity and layer)
    await page.evaluate(() => { const L = window.__lp, tap = (e, t) => e.dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, pointerId: 2, clientX: 0, clientY: 0 })); L.api.skipScreens(); L.openPickerAnywhere(); L.update(1 / 60); const v = document.querySelector('.vehCard[data-v="prop"]'); tap(v, "pointerdown"); tap(v, "pointerup"); L.update(1 / 60); });
    r = await read();
    const scrim = await page.evaluate(() => { const g = (id) => { const c = getComputedStyle(document.getElementById(id)); return [c.backgroundImage, c.backgroundColor, c.opacity, c.zIndex].join("|"); }; return { mission: g("screenMission"), dir: g("screenDir") }; });
    fact(`${vp}-plane-dir`, r.dir && !r.mission && scrim.mission === scrim.dir, { r, scrim }); await shot("plane-dir");
    // the rocket's destination screen, to set beside the mission screen
    await page.evaluate(() => { const L = window.__lp, tap = (e, t) => e.dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, pointerId: 2, clientX: 0, clientY: 0 })); L.api.skipScreens(); L.openPickerAnywhere(); L.update(1 / 60); const v = document.querySelector('.vehCard[data-v="rocket"]'); tap(v, "pointerdown"); tap(v, "pointerup"); L.update(1 / 60); const d = document.querySelector('.dirCard[data-d="0"]'); if (d && !document.getElementById("screenDir").classList.contains("hiddenS")) tap(d, "pointerdown"); L.update(1 / 60); });
    r = await read(); fact(`${vp}-rocket-dest`, r.dest && !r.mission, r); await shot("rocket-dest");
    if (vp === "1024x768") {
      await open();
      for (const key of ["satellite", "dock"]) await page.locator(`#screenMission .missionCard[data-m="${key}"]`).screenshot({ path: path.join(out, `cards-${key}.png`) });
    }
    fact(`${vp} no page errors`, errors.length === 0, errors.slice(0, 3));
    await page.close();
  }
  await browser.close(); srv.close();
  console.log(fails ? `${fails} FACT(s) failed` : "all FACTs ok");
  process.exit(fails ? 1 : 0);
})();
