// play.js <url> <starship|helicopter> <W> <H> <outdir> : the game as he plays it: its own clock, nothing stubbed, nothing set; Chrome's own touches (CDP). The page is only READ, to know where the finger goes.
const { chromium } = require("playwright-core"), fs = require("fs"), path = require("path");
const [URL, WHO, W, HH, OUT] = [process.argv[2], process.argv[3], +process.argv[4], +process.argv[5], process.argv[6]];
const G = "/Users/viraj/Code/FlightSim/scripts/"; require(G + "testlock.js").acquire("play v292 " + WHO);
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_HEADLESS_SHELL, args: require(G + "harness_gl.js").glArgs("metal") });
  const ctx = await b.newContext({ viewport: { width: W, height: HH }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }), p = await ctx.newPage(), errors = [];
  p.on("pageerror", e => errors.push(e.message)); p.on("console", m => { if (m.type() === "error") errors.push("console: " + m.text().slice(0, 200)); });
  const cdp = await ctx.newCDPSession(p), T0 = Date.now(), at = () => ((Date.now() - T0) / 1000).toFixed(1), log = (...a) => console.log(at(), ...a), sleep = ms => new Promise(r => setTimeout(r, ms));
  const T = (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y, id: 1, radiusX: 8, radiusY: 8 }] });
  let shots = 0; const shot = async n => { const f = path.join(OUT, String(++shots).padStart(2, "0") + "-" + WHO + "-" + n + ".jpg"); await p.screenshot({ path: f, type: "jpeg", quality: 80 }).catch(e => log("no shot", e.message.slice(0, 80))); };
  const ev = (f, a) => p.evaluate(f, a);
  const where = sel => ev(s => { const e = document.querySelector(s); if (!e || !e.offsetWidth || e.closest(".hidden,.hiddenS")) return null; e.scrollIntoView && e.classList.contains("vehCard") && e.scrollIntoView({ block: "center" }); const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, h = document.elementFromPoint(x, y); return h && (h === e || e.contains(h)) ? { x, y } : null; }, sel);
  const until = async (f, ms, what) => { const t = Date.now(); for (;;) { const v = await f(); if (v) return v; if (Date.now() - t > ms) { log("GAVE UP waiting for", what); return null; } await sleep(40); } };
  const tap = async q => { await T("touchStart", q.x, q.y); await sleep(70); await T("touchEnd"); };
  const tapEl = async (sel, ms, what) => { const q = await until(() => where(sel), ms, what || sel); if (!q) return false; await tap(q); return true; };
  const st = () => ev(() => ({ veh: state.vehicleKey, phase: state.phase, bang: !!state.exploding, y: Math.round(state.y), x: Math.round(state.x), z: Math.round(state.z), t: +state.gameT.toFixed(1), dc: dcHolds(), row: dc.m ? dc.m.k.rows[dc.m.k.i].key : null, rs: rsq.m && !rsq.m.call ? rsq.m.k.rows[rsq.m.k.i].key : null, menu: menuOpen(), alarm: !!state.alarmOn }));
  // what the ring asks for now, for either kit: null while it plays its payoff
  const ask = () => ev(() => { const m = dc.m && !dc.m.call ? dc.m : rsq.m && !rsq.m.call ? rsq.m : null; if (!m || m.k.phase !== "do" || m.kitWait || state.exploding) return null; if (m === dc.m && m.s.lock && !m.s.caught) return null;
    const r = m.k.rows[m.k.i], ts = r.targets(m).filter(t => !t.off); if (!ts.length) return null; if (m === rsq.m && (m.wantP || (m.way && m.way.key === r.key && m.way.go))) return null;
    const c = r.cue(m, r.targets(m)); return { key: r.key, i: m.k.i, g: r.gesture, on: m === dc.m || !!m.on, x: ts[0].x, y: ts[0].y, c: c && { kind: c.kind, s: c.socket && { x: c.socket.x, y: c.socket.y }, h: c.handle && { x: c.handle.x, y: c.handle.y }, t: c.track && { x0: c.track.x0, y0: c.track.y0, x1: c.track.x1, y1: c.track.y1 } } }; });
  let bangs = 0, wasBang = false, mem = 0; const watch = setInterval(async () => { try { const s = await ev(() => !!state.exploding); if (s && !wasBang) { bangs++; log("BANG", JSON.stringify(await st())); } wasBang = s; } catch (e) {} }, 250);
  const fireHeld = async (ms) => { const q = await until(() => where("#throttleBtn"), 12000, "the fire button"); if (!q) return false; await T("touchStart", q.x, q.y); await until(async () => (await st()).phase === "AIRBORNE", ms, "lift-off"); await T("touchEnd"); return true; };
  // plays the mission that is on, to its end; every step is one touch
  async function play(kind, max, tag) {
    const rows = []; let last = "", t0 = Date.now(), at0 = 0, n = 0;
    while (Date.now() - t0 < max) {
      const s = await st(); if (kind === "dc" ? !s.dc : !s.rs) break; const row = kind === "dc" ? s.row : s.rs;
      if (row !== last) { last = row; rows.push(row); at0 = Date.now(); n = 0; log(" step", row, "y", s.y); if (shots < 90) setTimeout(() => shot(tag + "-" + row), 700); }
      if (Date.now() - at0 > 60000) { log("STUCK on", row); return { rows, stuck: row }; }
      const a = await ask(); if (!a) { await sleep(40); continue; }
      await sleep(250); n++;
      if (a.key === "go") { await fireHeld(9000); continue; }
      if (a.g === "tap" || !a.on) { const q = await ask(); if (q) await tap(q); await sleep(120); continue; }
      let q = await ask(); if (!q || q.i !== a.i) continue; let x = q.x, y = q.y; await T("touchStart", x, y); const h0 = Date.now(); let k = 0;
      while (Date.now() - h0 < 8000) { await sleep(16); const c = await ask(); if (!c || c.i !== a.i) break; k++;
        if (c.c && c.c.s && c.c.h) { x += Math.max(-9, Math.min(9, c.c.s.x - c.c.h.x)); y += kind === "dc" ? 0 : Math.max(-9, Math.min(9, c.c.s.y - c.c.h.y)); } else if (c.c && c.c.s) { x += Math.max(-9, Math.min(9, c.c.s.x - x)); y += Math.max(-9, Math.min(9, c.c.s.y - y)); } else if (c.c && c.c.t) { const L = Math.hypot(c.c.t.x1 - c.c.t.x0, c.c.t.y1 - c.c.t.y0) || 1; if (Math.hypot(x - q.x, y - q.y) < 190 || kind === "dc") { x += (c.c.t.x1 - c.c.t.x0) / L * 9; y += (c.c.t.y1 - c.c.t.y0) / L * 9; } }
        x = Math.max(4, Math.min(W - 4, x)); y = Math.max(4, Math.min(HH - 4, y)); await T("touchMove", x, y); }
      await T("touchEnd"); await sleep(60);
    }
    return { rows, s: Math.round((Date.now() - t0) / 1000) };
  }
  const pick = async v => { log("tap the card:", v); if (!await tapEl(`.vehCard[data-v="${v}"]`, 90000, "the card")) return false; for (let i = 0; i < 25; i++) { await sleep(80); if (await where(".destCard")) { log(" a place card first"); await tapEl(".destCard", 1000); } if (await where(".dirCard")) { await tapEl(".dirCard", 1000); log(" its place card"); } if (!(await st()).menu && !(await where(".destCard"))) return true; } return !(await st()).menu; };
  const verdict = []; const say = (ok, what, x) => { verdict.push(ok); log((ok ? "OK   " : "FAIL ") + what, x === undefined ? "" : JSON.stringify(x)); };
  try {
    await p.goto(URL, { timeout: 120000 }); await p.waitForFunction(() => window.__lp && window.__lp.state, null, { timeout: 120000 }); await sleep(1500); await shot("cards");
    log("build", await ev(async () => (await (await fetch("sw.js")).text()).match(/CACHE_NAME = "([^"]+)"/)[1]), "gl", await ev(() => { const g = renderer.getContext(), e = g.getExtension("WEBGL_debug_renderer_info"); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL).slice(0, 60) : ""; }));
    const g0 = await ev(() => state.gameT), w0 = Date.now(); 
    // left half way: the way out touched, then the fire button held every time it is on the glass, as he would; the first launch FROM THE PAD must be the catch
    const leave = async (what, sel) => {
      const q = await until(() => where(sel), 6000, what); if (!q) { say(false, "the " + what + " button"); return; } await tap(q); await sleep(400); say(!(await st()).dc, "left by the " + what + " button"); const t = Date.now(); let prev = "", pad = 0, ok = false;
      while (Date.now() - t < 150000) { const s = await ev(() => ({ phase: state.phase, pad: dcOnPad(), y: Math.round(state.y), dc: dcHolds(), ej: eject.active })), k = [s.phase, s.pad, s.ej].join(); if (k !== prev) { prev = k; log("   ", JSON.stringify(s)); }
        if (s.dc) { ok = true; break; } const q = await where(".destCard"); if (q) { log("    the where-to cards: one tapped"); await tap(q); await sleep(300); continue; } const f = s.pad ? await where("#throttleBtn") : null; if (f) { const from = s.pad; await T("touchStart", f.x, f.y); await until(async () => (await st()).phase === "AIRBORNE", 12000, "lift-off"); await T("touchEnd"); log("    held till it lifted off"); if (from) { pad++; const c = await until(async () => (await st()).dc, 3500, "the catch from the pad"); ok = !!c; if (!c) { log("    a launch from the pad that is not the catch", JSON.stringify(await st())); if (pad > 3) break; } else break; } } await sleep(300); }
      say(ok, "back on the pad after " + ((Date.now() - t) / 1000).toFixed(0) + " s, and that launch is the catch again"); await shot("after-" + what);
    };
    if (WHO === "leave") { say(await pick("starship"), "the card opens the Starship"); await fireHeld(12000); say(!!await until(async () => (await st()).dc, 4000, "the catch"), "the catch"); await sleep(5000); await leave("home", "#skipBtn"); await sleep(3000); await leave("eject", "#ejectBtn"); }
    else if (WHO === "starship") {
      say(await pick("starship"), "the card opens the Starship");
      await fireHeld(12000); const on = await until(async () => (await st()).dc, 4000, "the catch"); say(!!on, "launched straight away: it is the catch mission"); await shot("lift");
      const r = await play("dc", 420000, "one"); const f = await ev(() => ({ done: flags.dcDone || 0 })); say(f.done === 1 && !r.stuck, "played to its end", r);
      say((await ev(() => flags.dcCatches || 0)) === 2 && r.rows.includes("arms") && r.rows.includes("arms2"), "both catches were in it: the booster, then the ship (the game counted 2)"); await sleep(800); await shot("end");
      await fireHeld(20000); say(!!await until(async () => (await st()).dc, 4000, "the catch again"), "launched again at once: the catch again"); await shot("again");
await leave("home", "#skipBtn"); await leave("eject", "#ejectBtn");
    } else {
      say(await pick("helicopter"), "the card opens the helicopter"); const parts = [];
      const radio = async (what, ms) => { const s0 = await st(); const t = Date.now(); const ok = await tapEl("#radioBtn", ms, "the radio button"); const w = ((Date.now() - t) / 1000).toFixed(1); const on = ok && await until(async () => (await st()).rs, 3000, "a mission"); say(!!on, what + ` (button there after ${w} s, he is ${s0.phase} at ${s0.y} m)`); if (on) parts.push(await ev(() => Object.assign({ key: rsq.m.key, at: [rsq.m.site.x, rsq.m.site.z], d: Math.round(Math.hypot(rsq.m.site.x - state.x, rsq.m.site.z - state.z)) }, rsq.m.parts))); await shot("radio" + parts.length); return !!on; };
      const one = async (n, tag) => { const d0 = await ev(() => flags.rsqDone || 0), r = await play("rs", 240000, tag); const s = await st(); say((await ev(() => flags.rsqDone || 0)) === d0 + 1 && !r.stuck, "mission " + n + " to its end, now " + s.phase, r); await shot("end" + n); };
      if (await radio("the radio, tapped on the ground at the start", 6000)) await one(1, "one");
      if (await radio("the radio again, landed after the first", 6000)) { await sleep(2500); say((await st()).phase === "AIRBORNE", "it took off by itself"); await one(2, "two"); }
      say(parts.length === 2 && ["who", "wrong", "surprise", "end"].every(k => parts[0][k] !== parts[1][k]), "the second is different in every part", parts);
      // well off by himself: up, then touch after touch in the sky ahead
      const up = await until(() => where("#heliUpBtn"), 4000, "the up button"); if (up) { await T("touchStart", up.x, up.y); await sleep(7000); await T("touchEnd"); }
      const far = () => ev(() => Math.round(Math.min(...hr.sites.map(s => Math.hypot(s.x - state.x, s.z - state.z))))); let d = 0; const t1 = Date.now(); while (Date.now() - t1 < 150000 && (d = await far()) < 2700) { await tap({ x: W * 0.5, y: HH * 0.36 }); await sleep(1500); } log("he has flown off by himself:", d, "m from the nearest mission", JSON.stringify(await st()));
      const b0 = bangs; if (await radio("the radio, from far away", 6000)) await one(3, "far"); say(parts.length === 3 && parts[2].d > 2000 && bangs === b0, "it got there from " + (parts[2] || {}).d + " m without hitting anything");
    }
    const g1 = await ev(() => state.gameT); log("game clock", (g1 - g0).toFixed(0), "s in", ((Date.now() - w0) / 1000).toFixed(0), "s of real time");
    say(!bangs, "no bang", bangs); say(!errors.length, "no error on the page", errors.slice(0, 4));
  } catch (e) { say(false, "the player stopped: " + e.message.slice(0, 300)); await shot("stopped"); }
  clearInterval(watch); console.log(verdict.every(Boolean) ? "ALL OK " + verdict.length : "NOT OK " + verdict.filter(v => !v).length + " of " + verdict.length); await b.close(); process.exit(verdict.every(Boolean) ? 0 : 1);
})();
