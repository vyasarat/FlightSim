"use strict";
// MISSION CONTROL'S VOICE (v245; VOICE.md): the satellite act told by a spoken Mission Control, and nothing else spoken.
// Judged by the voice owner's own state and log (voice.js: vo.log, vo.cur, vo.drops), never by listening: every line
// it starts is a log entry ({ n, id, kind, step, t0, t1, cut, why, at, stop } -- t on the GAME clock, at/stop on the
// audio clock), and this module snapshots the act's state on the frame each one starts.
//   VO1  the files: every one of the 31 recorded lines is in sw.js ASSETS and on disk; voice.js wired in index.html
//        and ASSETS; CACHE_NAME bumped; the voice's list is the 31
//   VO2  the order: the opening first, then step lines in step order with a cheer between; no step line started for a
//        step he has already done (stale lines are dropped) -- three whole competent plays, the iPad both ways
//   VO3  no overlap, ever: each line starts after the last ended or was cut, on the game clock AND the audio clock
//   VO4  the cheers: never the same one twice running (across the plays), and varied
//   VO5  the hint plays before the ghost hand: a slow player who waits for the ghost at steps 1-4
//   VO6  the 3-2-1 over the held count: "Three", "two", "one" each started under its own digit while counting; let go
//        and the count's voice is cut with the count
//   VO7  the celebration at the payoff: its first half as the booster fires, its second as the picture arrives
//   VO8  silent behind the picker: the line speaking is cut the next frame, and nothing starts while the cards are up
//   VO9  the engine ducked while it speaks and restored after (engines.js and the roar); engUpdate applies the duck
//   VO10 the other acts are silent: the dock, the telescope, the rescue and the ride flown hands-off, no line
//   VO11 it never makes him wait: voice.js writes nothing of the game (no assignment into the act, the kit, the
//        state or the flags), and draws nothing from the page's random stream
//   VO0  the judges themselves: a planted overlap, repeated cheer, late hint and out-of-order line each found
// The leaving rows (every way out of the act mid-line: the house, the menu, a bang, a vehicle switch, another mission's
// card) are leave_matrix_checks' (its section 0g), with the matrix's tone probe asking after the voice in every cell.
const fs = require("fs");
const path = require("path");
const { satSetup } = require("./shuttle_sat_checks.js");

const ROOT = path.resolve(__dirname, "..");
const IDS = ["open"].concat([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => "step" + i), [1, 2, 3, 4, 5, 6, 7, 8].map(i => "cheer" + i),
  [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => "hint" + i), ["count", "celebrate"]);

// ---- the judges (node-side, pure: also run on planted logs, VO0) -------------------------------------------------
const EPS = 1e-6;
const endOf = (e) => (e.cut !== null && e.cut !== undefined ? e.cut : e.t1);
// no line starts before the last one ended or was cut -- the game's clock and the audio clock
function judgeOverlap(log) {
  const bad = [];
  for (let i = 1; i < log.length; i++) {
    const a = log[i - 1], b = log[i];
    if (b.t0 < endOf(a) - EPS) bad.push(`${b.id}@${b.t0.toFixed(3)} over ${a.id} (to ${endOf(a).toFixed(3)})`);
    if (b.at < a.stop - EPS) bad.push(`${b.id} audio@${b.at.toFixed(3)} over ${a.id} (stops ${a.stop.toFixed(3)})`);
  }
  return bad;
}
// the opening first; step lines in step order, each for a step not yet done, each after the first preceded (since the
// last step line) by a cheer; each cheer for a step just done
function judgeOrder(log) {
  const bad = [];
  if (!log.length || log[0].kind !== "open") bad.push("first line " + (log[0] ? log[0].id : "none") + ", not the opening");
  let lastStep = -1, cheerSince = true, sawStep = false;
  for (const e of log) {
    if (e.kind === "step") {
      if (e.step <= lastStep) bad.push(`${e.id} after step${lastStep + 1}'s line`);
      if (e.ctx && e.ctx.done[e.step]) bad.push(`${e.id} started with its step already done (stale)`);
      if (sawStep && !cheerSince) bad.push(`${e.id} with no cheer since the last step line`);
      lastStep = e.step; cheerSince = false; sawStep = true;
    } else if (e.kind === "cheer") {
      cheerSince = true;
      if (e.ctx && !(e.ctx.done[e.step])) bad.push(`${e.id} for step ${e.step + 1}, not done`);
    } else if (e.kind === "open" && e !== log[0]) bad.push("the opening again mid-act");
  }
  return bad;
}
function judgeCheers(log) {
  const ch = log.filter(e => e.kind === "cheer"), bad = [];
  for (let i = 1; i < ch.length; i++) if (ch[i].id === ch[i - 1].id) bad.push(`${ch[i].id} twice running`);
  return bad;
}
// per step whose ghost hand showed: its hint started at hintAt or later of no progress, was not cut, and ended
// at least hintClear before the ghost
function judgeHints(log, ghosts, V) {
  const bad = [];
  for (const g of ghosts) {
    const h = log.find(e => e.kind === "hint" && e.step === g.step && e.t0 < g.t);
    if (!h) { bad.push(`step ${g.step + 1}: no hint before the ghost (at ${g.t.toFixed(2)})`); continue; }
    if (h.ctx && h.ctx.idle < V.hintAt - 0.05) bad.push(`step ${g.step + 1}: hint at idle ${h.ctx.idle}`);
    if (h.cut !== null && h.cut !== undefined) bad.push(`step ${g.step + 1}: hint cut (${h.why})`);
    if (endOf(h) > g.t - V.hintClear + 0.05) bad.push(`step ${g.step + 1}: hint ends ${endOf(h).toFixed(2)}, ghost ${g.t.toFixed(2)}`);
  }
  return bad;
}

// ---- in the page ---------------------------------------------------------------------------------------------
function voInstall() {
  const L = window.__lp, H = window.__satH;
  if (window.__voH) return;
  const has = () => typeof vo !== "undefined" && typeof voFrame === "function";
  const R = {
    has,
    // each frame watched: a line starting snapshots the act; the duck; the picker; the ghost hand's first frame per step
    watch() {
      const w = { seen: 0, ctx: {}, duckBad: [], speakFrames: 0, menuSpeak: 0, ghosts: [], ghostStep: -1, frames: 0 };
      const real = L.update;
      L.update = function (dt) {
        real.call(this, dt); w.frames++;
        if (!has()) return;
        const m = sh.m, k = m && m.k;
        for (const e of vo.log) {
          if (w.ctx[e.n]) continue;
          w.ctx[e.n] = k ? { i: k.i, phase: k.phase, done: k.done.slice(), idle: +k.idle.toFixed(3), lvl: k.lvl, counting: !!(m.counting || m.aCounting), digit: m.counting || m.aCounting ? Math.ceil(m.cnt.t) : 0, fired: !!m.fired, climbT: m.climbT, pic: m.pic, key: m.key } : { none: true };
        }
        const speaking = !!vo.cur, want = speaking ? TUNE.voice.duck : 1;
        if (speaking) w.speakFrames++;
        if (Math.abs(engBus.vduck - want) > 1e-9 || Math.abs(audioVoDuck - want) > 1e-9) { if (w.duckBad.length < 6) w.duckBad.push({ speaking, eng: engBus.vduck, roar: audioVoDuck }); }
        if (speaking && menuOpen()) w.menuSpeak++;
        if (k && !k.fin && k.phase === "do" && mk.ghostOn && w.ghostStep !== k.i) { w.ghostStep = k.i; w.ghosts.push({ step: k.i, t: vo.t, idle: +k.idle.toFixed(3) }); }
      };
      w.stop = () => { L.update = real; };
      return w;
    },
    // the log since `from`, each entry with its snapshot
    take(w, from) { return vo.log.filter(e => e.n >= from).map(e => Object.assign({}, e, { src: undefined, g: undefined, ctx: w.ctx[e.n] || null })); },
    n() { return has() ? vo.seq : 0; },
  };
  window.__voH = R;
}

module.exports = async function voiceChecks({ newPage, check, beat }) {
  beat = beat || (() => {});
  const V = (() => { try { const src = fs.readFileSync(path.join(ROOT, "cockpit/js/tune.js"), "utf8"); const m = src.match(/\n  voice: \{[\s\S]*?\n  \},/); return m ? m[0] : ""; } catch (e) { return ""; } })();
  // ---- VO1. the files --------------------------------------------------------------------------------------------
  {
    const sw = fs.readFileSync(path.join(ROOT, "cockpit/sw.js"), "utf8"), html = fs.readFileSync(path.join(ROOT, "cockpit/index.html"), "utf8");
    const missing = [], unlisted = [], small = [];
    for (const id of IDS) {
      const rel = `audio/voice/sat/${id}.mp3`, p = path.join(ROOT, "cockpit", rel);
      if (!sw.includes(`"./${rel}"`)) unlisted.push(id);
      if (!fs.existsSync(p)) missing.push(id); else if (fs.statSync(p).size < 4000) small.push(id);
    }
    const extra = (sw.match(/"\.\/audio\/voice\/[^"]+"/g) || []).filter(s => !IDS.some(id => s === `"./audio/voice/sat/${id}.mp3"`));
    const wired = /<script src="js\/voice\.js"><\/script>/.test(html) && sw.includes('"./js/voice.js"');
    const cache = (sw.match(/CACHE_NAME = "little-pilot-cockpit-(v\d+)"/) || [])[1];
    const src = fs.existsSync(path.join(ROOT, "cockpit/js/voice.js")) ? fs.readFileSync(path.join(ROOT, "cockpit/js/voice.js"), "utf8") : "";
    const listed = (src.match(/VO_FILES = \[[\s\S]*?\];/) || [""])[0];
    check("voice VO1: every one of the 31 recorded lines is in sw.js ASSETS (cached for offline) and on disk under cockpit/audio/voice/sat/, nothing else listed there; voice.js wired in index.html and ASSETS; CACHE_NAME v245",
      missing.length === 0 && unlisted.length === 0 && small.length === 0 && extra.length === 0 && wired && cache === "v245" && !!V && !!listed,
      { missing, unlisted, small, extra, wired, cache, tune: !!V, listed: !!listed });
  }

  const { page, errors } = await newPage(1024, 768);
  const resize = async (w, h) => { await page.setViewportSize({ width: w, height: h }); await page.evaluate(() => window.dispatchEvent(new Event("resize"))); };
  await satSetup(page);
  await page.evaluate(voInstall);
  await page.waitForFunction(() => { window.__lp.api.setVehicle("shuttle"); return modelState.shuttleOrbiter === "ready" && modelState.shuttleStack === "ready"; }, null, { timeout: 90000, polling: 250 }).catch(() => {});
  // the audio on (the first touch, as on the iPad), and the 31 lines fetched and decoded
  const audio = await page.evaluate(async () => { const L = window.__lp; try { await L.audio.unlock(); } catch (e) {} for (let i = 0; i < 40 && L.audio.ctxState() !== "running"; i++) await new Promise(r => setTimeout(r, 50)); if (typeof voLoad === "function") voLoad(); return L.audio.ctxState(); });
  await page.waitForFunction((n) => typeof vo !== "undefined" && Object.keys(vo.bufs).length >= n, IDS.length, { timeout: 30000, polling: 100 }).catch(() => {});
  const loaded = await page.evaluate(() => typeof vo !== "undefined" ? Object.keys(vo.bufs).length : 0);
  check("voice: the audio running and all 31 lines fetched and decoded through the game's own audio context", audio === "running" && loaded === IDS.length, { audio, loaded });
  beat("loaded");

  // ---- VO2-VO4, VO6, VO7, VO9: whole competent plays -------------------------------------------------------------
  const plays = [];
  for (const [w, h, chase, sel] of [[1024, 768, false, 0], [820, 1180, true, 1], [1024, 768, true, 2]]) {
    await resize(w, h);
    plays.push(await page.evaluate(([chase, sel]) => {
      const H = window.__satH, R = window.__voH;
      if (!R.has()) return { none: true };
      const from = R.n(), wt = R.watch();   // (from before the flight: the opening starts on orbit's first frames)
      H.toOrbit({ chase, key: "satellite" });
      const out = H.play({ look: 1.5, speed: 8, sel });
      for (let i = 0; i < 60 * 4; i++) window.__lp.update(1 / 60);   // the celebration's second half, after the payoff
      wt.stop();
      return { fin: out.fin, T: out.T, log: R.take(wt, from), drops: vo.drops.filter(d => d.n >= from), duckBad: wt.duckBad, speakFrames: wt.speakFrames, menuSpeak: wt.menuSpeak };
    }, [chase, sel]));
    beat("play " + plays.length);
  }
  const ok = plays.every(p => !p.none && p.fin);
  const all = plays.flatMap(p => p.none ? [] : p.log);
  {
    const bad = plays.map(p => p.none ? ["no voice"] : judgeOrder(p.log));
    const kinds = plays.map(p => p.none ? "" : p.log.map(e => e.id).join(" "));
    const steps = plays.map(p => p.none ? 0 : p.log.filter(e => e.kind === "step").length);
    check("voice VO2: the order -- the opening first, then each step's line in step order with a cheer between, never a line for a step he has already done (dropped, not queued); three whole competent plays (the iPad both ways, seat and chase)",
      ok && bad.every(b => !b.length) && steps.every(n => n >= 3), { bad, kinds, steps, drops: plays.map(p => (p.drops || []).map(d => d.id + ":" + d.why).join(" ")) });
  }
  {
    const bad = plays.map(p => p.none ? ["no voice"] : judgeOverlap(p.log));
    check("voice VO3: no overlap, ever -- each line starts after the last one ended or was cut, on the game's clock and on the audio clock",
      ok && all.length > 20 && bad.every(b => !b.length), { bad, lines: all.length });
  }
  {
    const cheers = all.filter(e => e.kind === "cheer").map(e => e.id), bad = plays.map(p => p.none ? ["no voice"] : judgeCheers(p.log));
    const across = judgeCheers(all), distinct = new Set(cheers).size;
    check("voice VO4: the cheers are varied and never the same one twice running (within a play and across them)",
      ok && cheers.length >= 12 && distinct >= 5 && bad.every(b => !b.length) && !across.length, { cheers, distinct, bad, across });
  }
  {
    const rows = plays.map(p => p.none ? null : p.log.filter(e => e.kind === "count").map(e => ({ id: e.id, digit: e.ctx && e.ctx.digit, counting: e.ctx && e.ctx.counting })));
    const good = rows.every(r => r && r.length >= 3 && r.slice(-3).map(x => x.id).join() === "count3,count2,count1" && r.every(x => x.counting && x.id === "count" + x.digit));
    check("voice VO6a: the 3-2-1 spoken over the held count -- \"Three\" under the 3, \"two\" under the 2, \"one\" under the 1, each started while his finger holds the count", ok && good, rows);
  }
  {
    const rows = plays.map(p => { if (p.none) return null; const a = p.log.find(e => e.id === "celebrate1"), b = p.log.find(e => e.id === "celebrate2"); return { a: a && a.ctx && { fired: a.ctx.fired, climbT: +(+a.ctx.climbT).toFixed(3), cut: a.cut }, b: b && b.ctx && { pic: +(+b.ctx.pic).toFixed(3), cut: b.cut } }; });
    const good = rows.every(r => r && r.a && r.a.fired && r.a.climbT >= 0 && r.a.climbT < 0.25 && r.a.cut === null && r.b && r.b.pic > 0 && r.b.pic < 0.2 && r.b.cut === null);
    check("voice VO7: the celebration at the payoff -- \"Lift off! ... in space.\" as the booster fires, \"And look, it just sent us its very first picture ... Mission complete!\" as the picture arrives, neither cut", ok && good, rows);
  }
  {
    const bad = plays.map(p => p.none ? ["no voice"] : p.duckBad), sp = plays.map(p => p.speakFrames);
    check("voice VO9a: the engine ducked while the voice speaks and restored when it stops -- engines.js's voice duck and the roar's, every frame of three whole plays",
      ok && bad.every(b => !b.length) && sp.every(n => n > 600), { bad, speakFrames: sp });
  }
  beat("plays judged");

  // ---- VO9b. engUpdate applies the duck (a plane at cruise: the engine's level with the voice's duck and without) ----
  {
    const r = await page.evaluate(() => {
      const L = window.__lp; if (typeof engVoiceDuck !== "function") return { none: true };
      L.api.setVehicle("prop"); L.api.spawnAt(0, 0); window.__satH.shut();
      for (let i = 0; i < 30; i++) L.update(1 / 60);
      const lvl = 0.8, read = () => { const e = engState(); return e.up ? e.idle + e.high : null; };
      engVoiceDuck(1); engUpdate(lvl, 1 / 60); const full = read();
      engVoiceDuck(TUNE.voice.duck); engUpdate(lvl, 1 / 60); const ducked = read();
      engVoiceDuck(1); engUpdate(lvl, 1 / 60); const back = read();
      return { full, ducked, back, k: full ? ducked / full : null };
    });
    check("voice VO9b: the engine's own frame applies the voice's duck -- its level times TUNE.voice.duck while ducked, and all of it back after",
      !r.none && r.full > 0 && Math.abs(r.k - (await page.evaluate(() => TUNE.voice.duck))) < 1e-3 && Math.abs(r.back - r.full) < 1e-3 * r.full, r);
  }

  // ---- VO5. the hint before the ghost hand: a player who waits for the ghost at steps 1-4 ----------------------------
  await resize(1024, 768);
  {
    const r = await page.evaluate(() => {
      const H = window.__satH, R = window.__voH; if (!R.has()) return { none: true };
      const from = R.n(), wt = R.watch();
      H.toOrbit({ chase: false, key: "satellite" });
      const out = H.play({ waitGhost: true, speed: 4, sel: 0, upTo: 5 });
      wt.stop();
      return { steps: out.steps.map(s => s.key + ":" + s.ok), log: R.take(wt, from), ghosts: wt.ghosts, t3: TUNE.shuttle.mission.kit.ladder.t3 };
    });
    const V = await page.evaluate(() => TUNE.voice || null);
    const bad = r.none ? ["no voice"] : judgeHints(r.log, r.ghosts, V);
    check("voice VO5: the spoken hint plays BEFORE the ghost hand -- at each of steps 1-4 he waits for the ghost: that step's hint started after hintAt of no progress, ran whole, and ended before the ghost showed",
      !r.none && r.ghosts.length >= 4 && !bad.length, { bad, ghosts: r.ghosts, hints: r.none ? null : r.log.filter(e => e.kind === "hint").map(e => ({ id: e.id, t0: +e.t0.toFixed(2), t1: +e.t1.toFixed(2), idle: e.ctx && e.ctx.idle, cut: e.cut })) });
  }
  beat("hints");

  // ---- VO6b. let go mid-count: the count's voice goes with the count --------------------------------------------------
  {
    const r = await page.evaluate(() => {
      const L = window.__lp, H = window.__satH, R = window.__voH; if (!R.has()) return { none: true };
      H.toOrbit({ chase: false, key: "satellite" }); shmSatStage(10, 0);
      for (let i = 0; i < 60 * 12 && !(vo.cur === null && sh.m.kitWait === false && H.targets()[0] && !H.targets()[0].off); i++) L.update(1 / 60);
      const from = R.n(), wt = R.watch();
      const t = H.targets()[0]; H.down(t.x, t.y);
      let n = 0; while (!(vo.cur && vo.cur.id === "count2") && n++ < 60 * 4) { const q = H.targets()[0]; if (q && !q.off) H.move(q.x, q.y); L.update(1 / 60); }
      const at = { counting: !!sh.m.counting, cur: vo.cur && vo.cur.id };
      H.up(); L.update(1 / 60); L.update(1 / 60);
      const after = { counting: !!sh.m.counting, cur: vo.cur && vo.cur.id };
      for (let i = 0; i < 60 * 3; i++) L.update(1 / 60);
      wt.stop();
      const log = R.take(wt, from);
      return { at, after, log: log.map(e => ({ id: e.id, cut: e.cut, why: e.why })), later: log.filter(e => e.kind === "count" && e.t0 > (log.find(x => x.id === "count2") || { t0: 1e9 }).t0).length };
    });
    const c2 = r.log && r.log.find(e => e.id === "count2");
    check("voice VO6b: he lets go mid-count -- the count stands down and its voice is cut with it (\"two\" cut, no \"one\"), nothing of the count spoken after",
      !r.none && r.at.counting && r.at.cur === "count2" && !r.after.counting && r.after.cur !== "count2" && c2 && (c2.cut !== null || false) && r.later === 0, r);
  }

  // ---- VO8. silent behind the picker -----------------------------------------------------------------------------
  {
    const r = await page.evaluate(() => {
      const L = window.__lp, H = window.__satH, R = window.__voH; if (!R.has()) return { none: true };
      H.toOrbit({ chase: false, key: "satellite" });
      for (let i = 0; i < 60 && !vo.cur; i++) L.update(1 / 60);
      const was = vo.cur && vo.cur.id, nWas = R.n();
      H.press(el.menuBtn); L.update(1 / 60);
      const open = L.menuOpen(), now = audioCtx.currentTime, e = vo.log.find(q => q.n === nWas - 1);
      // (the cut line stops within cutFade of now -- or, still waiting on the audio clock (the harness runs the game's
      // clock ahead of the real one), is stopped at its own start: never heard)
      const after1 = { cur: vo.cur && vo.cur.id, cut: e && e.cut !== null, why: e && e.why, stopIn: e ? +(e.stop - Math.max(now, e.at)).toFixed(4) : null, queued: e ? e.at > now : null };
      let speak = 0; for (let i = 0; i < 60 * 5; i++) { L.update(1 / 60); if (vo.cur) speak++; }
      const started = R.n() - nWas;
      H.shut(); for (let i = 0; i < 60 * 20; i++) L.update(1 / 60);
      return { was, open, after1, speak, started, resumed: R.n() - nWas, fade: TUNE.voice.cutFade };
    });
    check("voice VO8: nothing plays behind the picker -- the line speaking (the opening) is cut the frame the cards come up, faded within cutFade, and no line starts while they are up; put away, the act's voice goes on",
      !r.none && r.was === "open" && r.open && r.after1.cur === null && r.after1.cut && r.after1.why === "picker" && r.after1.stopIn <= r.fade + 1e-3 && r.speak === 0 && r.started === 0 && r.resumed > 0, r);
  }
  beat("picker");

  // ---- VO10. the other acts are silent -----------------------------------------------------------------------------
  {
    const r = await page.evaluate(() => {
      const L = window.__lp, H = window.__satH, R = window.__voH; if (!R.has()) return { none: true };
      const out = {};
      for (const key of ["dock", "telescope", "rescue", "jetride"]) {
        H.toOrbit({ chase: false, key });
        const from = R.n(); let speak = 0;
        for (let i = 0; i < 60 * 30; i++) { L.update(1 / 60); if (vo.cur) speak++; }
        out[key] = { flown: sh.m ? sh.m.key : null, lines: R.n() - from, speak };
      }
      return out;
    });
    check("voice VO10: the other acts are silent -- the dock, the telescope, the rescue and the ride each flown 30 s hands-off (past the hint's time): no line",
      !r.none && ["dock", "telescope", "rescue", "jetride"].every(k => r[k] && r[k].flown === k && r[k].lines === 0 && r[k].speak === 0), r);
  }

  // ---- VO11. it never makes him wait: it writes nothing of the game, draws nothing from the page's stream ---------------
  {
    const src = fs.existsSync(path.join(ROOT, "cockpit/js/voice.js")) ? fs.readFileSync(path.join(ROOT, "cockpit/js/voice.js"), "utf8") : "";
    const code = src.split("\n").map(l => l.replace(/\/\/.*$/, "")).join("\n");
    const writes = (code.match(/(?<![\w.\[$])(sh|state|m|k|mk|flags|el|shm|MK|TUNE|VO)\.[\w.\[\]]+\s*(=[^=>]|\+\+|--|\+=|-=)/g) || []);
    const rnd = /Math\.random|performance\.now|Date\.now/.test(code), dom = /document\.(createElement|getElementById|querySelector|body)|innerHTML|textContent/.test(code);
    check("voice VO11: the steps never wait for the voice -- voice.js writes nothing of the act, the kit, the state or the flags (it only reads them), never times off performance.now, never draws Math.random, and puts nothing on the screen",
      !!src && !writes.length && !rnd && !dom, { writes, rnd, dom });
  }

  // ---- VO0. the judges find what they are for ------------------------------------------------------------------------
  {
    const E = (n, id, kind, step, t0, t1, cut, at, stop, ctx) => ({ n, id, kind, step, t0, t1, cut: cut === undefined ? null : cut, at: at === undefined ? t0 : at, stop: stop === undefined ? t1 : stop, ctx: ctx || null });
    const D = (i) => { const d = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0].map(() => false); for (let j = 0; j < i; j++) d[j] = true; return d; };
    const goodLog = [E(0, "open", "open", -1, 0, 9.7), E(1, "step2", "step", 1, 10.2, 14.2, null, 10.2, 14.2, { done: D(1) }), E(2, "cheer3", "cheer", 1, 14.0, 15.0, null, 14.04, 15.0, { done: D(2) }), E(3, "step3", "step", 2, 15.5, 20, null, 15.5, 20, { done: D(2) })];
    goodLog[1].cut = 14.0; goodLog[1].stop = 14.04;
    const overlap = goodLog.map(e => Object.assign({}, e)); overlap[3].t0 = 14.9;
    const overlapAudio = goodLog.map(e => Object.assign({}, e)); overlapAudio[2].at = 14.01;
    const stale = goodLog.map(e => Object.assign({}, e)); stale[3].ctx = { done: D(3) };
    const noCheer = [goodLog[0], goodLog[1], Object.assign({}, goodLog[3], { t0: 14.5 })];
    const rep = [E(0, "cheer2", "cheer", 0, 0, 1), E(1, "cheer2", "cheer", 1, 5, 6)];
    const Vt = { hintAt: 12, hintClear: 1 };
    const lateHint = [E(0, "hint1", "hint", 0, 22, 24.4, null, 22, 24.4, { idle: 22 })], early = [E(0, "hint1", "hint", 0, 5, 7, null, 5, 7, { idle: 5 })];
    const r = {
      good: !judgeOverlap(goodLog).length && !judgeOrder(goodLog).length,
      overlap: judgeOverlap(overlap).length > 0, overlapAudio: judgeOverlap(overlapAudio).length > 0,
      stale: judgeOrder(stale).length > 0, noCheer: judgeOrder(noCheer).length > 0,
      rep: judgeCheers(rep).length > 0, lateHint: judgeHints(lateHint, [{ step: 0, t: 24 }], Vt).length > 0,
      earlyHint: judgeHints(early, [{ step: 0, t: 24 }], Vt).length > 0, noHint: judgeHints([], [{ step: 0, t: 24 }], Vt).length > 0,
      goodHint: !judgeHints([E(0, "hint1", "hint", 0, 18, 20.5, null, 18, 20.5, { idle: 18 })], [{ step: 0, t: 24 }], Vt).length,
    };
    check("voice VO0: the judges find a planted overlap (game clock and audio clock), a stale step line, a step line with no cheer before it, a cheer twice running, a hint late, early or missing -- and pass a good log",
      Object.values(r).every(Boolean), r);
  }
  check("voice: no page errors", errors.length === 0, errors.slice(0, 5));
  await page.close().catch(() => {});
};
module.exports.judgeOverlap = judgeOverlap;
module.exports.judgeOrder = judgeOrder;
module.exports.voInstall = voInstall;
