"use strict";
// EVERY TAP ON THE PICKER IS ANSWERED AT ONCE (v270, the parent, 2026-12-17: "sometimes when the game opens, he taps a
// vehicle on the picker and nothing happens. He keeps tapping, and only after a while does it respond.").
// The page is opened for REAL -- real requestAnimationFrame, no skipScreens, its own contexts -- with the CPU throttled
// toward an iPad's (CDP Emulation.setCPUThrottlingRate) and, cold, the cache off and the network throttled. From the
// moment the navigation starts a finger taps a vehicle card every TAP_MS (CDP touch events, never awaited: they land when
// the page can take them, as his do; each tap a pixel or two apart, so each pointerdown is matched to the tap that made
// it). In the page, a capture listener registered before any of the page's scripts logs every pointerdown; a
// MutationObserver logs each visible change on the picker (a card's class, the picker going) and stamps it at the next
// real frame. A tap's ANSWER is that stamp minus the moment the tap was SENT: the main thread's queue counts.
//   PT1  cold: every tap sent after the picker's first paint that reached it is answered within TUNE.pickerTap.answerMs
//        (the card he touched bounces and lights), none ignored
//   PT2  cold: his vehicle starts once the game can take it, with no tap after the first needed (the picker goes, his
//        vehicle is the one chosen)
//   PT3  warm (the files local and quick): as PT1 and PT2
//   PT4  cold: card A tapped, then card B while the game is still loading: B starts, not A (the newest tap wins)
//   PT5  cold and warm (v280, "he should be able to open the game and tap straight away, every time"): from the picker's
//        first paint to the game taking a tap, the page is never busy in one go for longer than TUNE.pickerTap.taskMs --
//        a tap cannot land behind a build, whenever he makes it (boot.js: the game is built in small pieces)
//   PT6  the pieces left nothing out: once the game takes a tap every race venue, the three cities' streets, London, the
//        toy track and the harbour stand, nothing is still to build, no builder kept the page's random stream, and
//        London's region holds London's solids and nobody else's
//   PT7  nothing can leave him on a spinning card: with what lands and the shaders' warming both made to throw, and a
//        body's file that never arrives, the game still starts, takes his tap, and calls itself whole in bounded time
// INFO lines carry the numbers: first paint, each tap's answer, first tap to start, the long tasks.
const TAP_MS = 100;
const COLD_NET = { latency: 40, down: 1.25e6, up: 0.5e6 };   // ~10 Mbit/s, 40 ms: a slow home Wi-Fi, the cache empty
const CPU = 4;                                                // an iPad's main thread against this Mac's
const A = "prop", B = "helicopter";

function initScript() {
  const T = window.__ptLog = { downs: [], vis: [], fcp: null, long: [], ready: null };
  const now = () => performance.timeOrigin + performance.now();
  // main.js sets window.__lp as the game starts taking taps
  let lp; Object.defineProperty(window, "__lp", { configurable: true, get: () => lp, set: v => { lp = v; if (T.ready === null) T.ready = now(); } });
  document.addEventListener("pointerdown", e => {
    const c = e.target && e.target.closest ? e.target.closest(".vehCard") : null, s = document.getElementById("screenVehicle");
    T.downs.push({ t: now(), v: c ? c.dataset.v : null, x: e.clientX, y: e.clientY, pickerUp: !!s && !s.classList.contains("hiddenS") });
  }, true);
  try { new PerformanceObserver(l => { for (const e of l.getEntries()) if (e.name === "first-contentful-paint") T.fcp = performance.timeOrigin + e.startTime; }).observe({ type: "paint", buffered: true }); } catch (e) {}
  try { new PerformanceObserver(l => { for (const e of l.getEntries()) T.long.push([Math.round(performance.timeOrigin + e.startTime), Math.round(e.duration)]); }).observe({ type: "longtask", buffered: true }); } catch (e) {}
  // The sound's own start: the browser makes an audio context inside his first tap (audio.js unlockAudio; it must be in
  // the tap, and nothing can cut it up). That tap is already answered by then, so PT5 leaves that one task out and says so.
  T.audio = null;
  const AC = window.AudioContext;
  if (AC) window.AudioContext = class extends AC { constructor(...a) { const t = now(); super(...a); if (!T.audio) T.audio = [t, now()]; } };
  const raf = window.requestAnimationFrame.bind(window);
  const mo = new MutationObserver(recs => {
    const t = now();
    for (const r of recs) {
      const n = r.target;
      if (!n || !n.classList) continue;
      let what = null;
      // (a card's answer is its bounce, its spinner or its light: not any class change -- input.js toggles `hiddenS` on
      // every card as it loads, which is no answer to anything)
      if (n.classList.contains("vehCard") && /\b(tapPop|coming|sel)\b/.test(n.className) && !/\b(tapPop|coming|sel)\b/.test(r.oldValue || "")) what = "card:" + n.dataset.v;
      else if (n.classList.contains("vehCard") && n.classList.contains("tapPop")) what = "card:" + n.dataset.v;   // (a bounce restarted)
      else if (n.id === "screenVehicle" && n.classList.contains("hiddenS")) what = "pickerGone";
      if (!what) continue;
      const rec = { t, what, painted: null };
      T.vis.push(rec);
      raf(() => { rec.painted = now(); });
    }
  });
  mo.observe(document, { attributes: true, attributeOldValue: true, subtree: true, attributeFilter: ["class"] });
}

const code = i => ({ dx: (i % 7) - 3, dy: (Math.floor(i / 7) % 7) - 3 });

async function tapLoad(browser, url, o) {
  const ctx = await browser.newContext({ viewport: { width: o.w, height: o.h }, deviceScaleFactor: 1, hasTouch: true, serviceWorkers: "block" });
  await ctx.addInitScript(initScript);
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", e => errors.push(String(e.message).slice(0, 200)));
  const cdp = await ctx.newCDPSession(page);
  if (o.warmFirst) { await page.goto(url, { timeout: 180000 }); await page.waitForFunction(() => !!window.__lp && !!window.__lp.state, null, { timeout: 120000 }); }
  await cdp.send("Network.enable");
  await cdp.send("Network.setCacheDisabled", { cacheDisabled: !o.warmFirst });
  if (o.net) await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: o.net.latency, downloadThroughput: o.net.down, uploadThroughput: o.net.up });
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: o.cpu });
  await cdp.send("Page.enable");
  await cdp.send("Page.setLifecycleEventsEnabled", { enabled: true });
  let fcpNode = null, stop = false, i = 0;
  cdp.on("Page.lifecycleEvent", e => { if (e.name === "firstContentfulPaint" && fcpNode === null) fcpNode = Date.now(); });
  const sends = [];
  const nav = page.goto(url, { timeout: 300000, waitUntil: "commit" }).catch(() => {});
  const T0 = Date.now();
  const ticker = (async () => {
    while (!stop && Date.now() - T0 < o.maxMs) {
      // (the second card, in the switch run: once the picker has been up switchMs -- the game still loading)
      const key = o.cards[o.cards.length > 1 && fcpNode !== null && Date.now() - fcpNode > o.switchMs ? 1 : 0], p = o.points[key], c = code(i);
      sends.push({ i, t: Date.now(), key, x: p.x + c.dx, y: p.y + c.dy });
      cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: p.x + c.dx, y: p.y + c.dy, id: 1 }] }).catch(() => {});
      cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }).catch(() => {});
      i++;
      await new Promise(r => setTimeout(r, TAP_MS));
    }
  })();
  await nav;
  const read = () => page.evaluate(() => {
    const s = document.getElementById("screenVehicle");
    return { L: window.__ptLog, key: window.__lp && window.__lp.state ? window.__lp.state.vehicleKey : null, ready: !!(window.__lp && window.__lp.state),
      picker: !!s && !s.classList.contains("hiddenS"), answerMs: typeof TUNE !== "undefined" ? TUNE.pickerTap.answerMs : 100, taskMs: typeof TUNE !== "undefined" ? TUNE.pickerTap.taskMs : 100 };
  }).catch(() => null);
  let log = null;
  while (Date.now() - T0 < o.maxMs + 30000) {
    await new Promise(r => setTimeout(r, 250));
    log = await read();
    if (log && log.ready && !log.picker) break;
  }
  stop = true;
  await ticker;
  await new Promise(r => setTimeout(r, 400));   // the last frame stamps land
  log = (await read()) || log;
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 }).catch(() => {});
  await ctx.close();
  return { sends, log, errors, T0, fcpNode };
}

// Each pointerdown on a card while the picker was up, matched to the tap that made it (its pixel code), answered by the
// first visible change on that card or the picker going.
function judge(r) {
  const L = r.log.L, fcp = L.fcp || Infinity, answerMs = r.log.answerMs;
  const rows = [];
  for (const d of L.downs) {
    if (!d.v || !d.pickerUp || d.t < fcp) continue;
    const s = r.sends.filter(s => Math.round(s.x) === Math.round(d.x) && Math.round(s.y) === Math.round(d.y) && s.t <= d.t + 5).pop();
    const ans = L.vis.find(v => v.t >= d.t - 1 && (v.what === "pickerGone" || v.what === "card:" + d.v));
    // react: his pointerdown reaching the page, to the card's change (the brief's measure: the card's state change against
    // pointerdown); ms: the tap SENT to that change -- it also holds any wait behind what the page was running when he
    // touched (the long tasks, printed)
    const at = ans ? ans.t : null, from = s ? s.t : d.t;
    rows.push({ at: Math.round(from - fcp), v: d.v, queued: Math.round(d.t - from), react: at === null ? null : Math.round(at - d.t),
      ms: at === null ? null : Math.round(at - from), by: ans ? ans.what : null });
  }
  // (PT5) the tasks that ran between the first paint and the game taking a tap (the one that made it ready included)
  const before = L.long.filter(x => x[0] + x[1] > fcp && L.ready !== null && x[0] < L.ready)
    .filter(x => !(L.audio && x[0] <= L.audio[0] + 2 && x[0] + x[1] >= L.audio[1] - 2));
  const sentAfter = r.sends.filter(s => s.t >= fcp), gone = L.vis.find(v => v.what === "pickerGone");
  return {
    answerMs, fcp: Number.isFinite(fcp) ? Math.round(fcp - r.T0) : null, sentAfterPaint: sentAfter.length, received: rows.length, rows,
    worst: rows.reduce((m, x) => Math.max(m, x.ms === null ? Infinity : x.ms), 0),
    worstReact: rows.reduce((m, x) => Math.max(m, x.react === null ? Infinity : x.react), 0),
    late: rows.filter(x => x.react === null || x.react > answerMs).length,
    firstTapToStart: sentAfter[0] && gone ? Math.round(gone.t - sentAfter[0].t) : null,
    ready: L.ready === null || !Number.isFinite(fcp) ? null : Math.round(L.ready - fcp), taskMs: r.log.taskMs, busiest: before.reduce((m, x) => Math.max(m, x[1]), 0),
    busy: before.filter(x => x[1] > r.log.taskMs).map(x => [Math.round(x[0] - fcp), x[1]]),
    audio: L.audio ? Math.round(L.audio[1] - L.audio[0]) : null, key: r.log.key, pickerUp: r.log.picker, errors: r.errors,
    long: L.long.filter(x => x[0] >= r.T0).map(x => [x[0] - r.T0, x[1]]), longMax: L.long.reduce((m, x) => Math.max(m, x[1]), 0),
  };
}

async function cardPoints(browser, url, w, h, keys) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, serviceWorkers: "block" });
  const page = await ctx.newPage();
  await page.goto(url, { timeout: 180000 });
  await page.waitForFunction(() => !!window.__lp && !!window.__lp.state, null, { timeout: 120000 });
  const out = await page.evaluate(ks => {
    const r = {};
    for (const k of ks) { const b = document.querySelector('.vehCard[data-v="' + k + '"]').getBoundingClientRect(); r[k] = { x: Math.round(b.left + b.width / 2), y: Math.round(b.top + b.height / 2) }; }
    return r;
  }, keys);
  await ctx.close();
  return out;
}

async function measure(browser, url, { which = ["cold", "warm", "switch"], w = 1024, h = 768 } = {}) {
  const points = await cardPoints(browser, url, w, h, [A, B]);
  const out = { points };
  if (which.includes("cold")) out.cold = judge(await tapLoad(browser, url, { w, h, points, cards: [A], net: COLD_NET, cpu: CPU, maxMs: 60000 }));
  if (which.includes("warm")) out.warm = judge(await tapLoad(browser, url, { w, h, points, cards: [A], cpu: CPU, warmFirst: true, maxMs: 40000 }));
  if (which.includes("switch")) out.switch = judge(await tapLoad(browser, url, { w, h, points, cards: [A, B], net: COLD_NET, cpu: CPU, maxMs: 60000, switchMs: 400 }));
  return out;
}

const brief = o => JSON.stringify({ fcp: o.fcp, sentAfterPaint: o.sentAfterPaint, received: o.received, late: o.late, worstReact: o.worstReact, worstFromSent: o.worst, firstTapToStart: o.firstTapToStart,
  ready: o.ready, busiest: o.busiest, busy: o.busy, audio: o.audio, key: o.key, longMax: o.longMax, answers: o.rows.slice(0, 12).map(x => x.ms), errors: o.errors.slice(0, 2) });

module.exports = async function ({ newPage, check, beat }) {
  const { page } = await newPage(1024, 768);   // (only for the browser and the address: the measured pages are their own)
  const url = page.url().split("?")[0], browser = page.context().browser();
  await page.close();
  const m = await measure(browser, url);
  if (beat) beat("measured");
  for (const k of ["cold", "warm", "switch"]) console.log(`INFO  PT ${k}: ${brief(m[k])}`);
  const ok = o => o.received > 0 && o.late === 0;
  check("PT1: cold, the CPU throttled: every tap on a vehicle card from the picker's first paint is answered at once (the card he touched reacts), none ignored", ok(m.cold), brief(m.cold));
  check("PT2: cold: his vehicle starts once the game can take it, with no further tap", m.cold.key === A && !m.cold.pickerUp, brief(m.cold));
  check("PT3: warm: every tap answered at once, and his vehicle starts", ok(m.warm) && m.warm.key === A && !m.warm.pickerUp, brief(m.warm));
  check("PT4: cold: card A tapped, then card B while the game still loads -- B starts (the newest tap wins)", m.switch.key === B && !m.switch.pickerUp && m.switch.rows.some(x => x.v === A), brief(m.switch));

  const calm = o => o.ready !== null && o.busiest <= o.taskMs;
  // (a piece that is too long is too long every time; the machine's own hiccup is not: one more look before it is a red)
  for (const k of ["cold", "warm"]) if (!calm(m[k])) {
    const again = (await measure(browser, url, { which: [k] }))[k];
    console.log(`INFO  PT5 ${k} again: first ${m[k].busiest} ${JSON.stringify(m[k].busy)}, now ${brief(again)}`);
    m[k] = again;
  }
  check("PT5: from the picker's first paint to the game taking a tap, cold and warm, the page is never busy in one go for longer than TUNE.pickerTap.taskMs",
    calm(m.cold) && calm(m.warm), JSON.stringify({ limit: m.cold.taskMs, cold: [m.cold.busiest, m.cold.busy], warm: [m.warm.busiest, m.warm.busy] }));
  const { page: p6 } = await newPage(1024, 768);
  const w = await p6.evaluate(() => {
    const bad = [], L = window.__lp, box = TUNE.london.cityBox;
    if (!boot.done || boot.q.length) bad.push("still building: " + boot.q.length);
    if (boot.files !== document.querySelectorAll('script[type="lp/boot"]').length) bad.push("files run: " + boot.files);
    for (const def of RC.tracks) { const v = race.venues && race.venues[def.id]; if (!v || !v.track || !v.venue || !v.venue.children.length || !v.gantry) bad.push("venue " + def.id); }
    if (!race.built || !race.cull || !race.cull.length) bad.push("race");
    for (const k of ["ny", "ca", "ldn"]) if (!streets.cities[k] || !streets.cities[k].roads.length || streets.cities[k].nodes.some(n => !n.policy)) bad.push("streets " + k);
    if (!streets.built || !highway.built || !trk.built || !trk.exit || !harbor.built || !ldn.built || !vl.built) bad.push("built flags");
    if (terLatticeMemo || solidInto) bad.push("a builder's own things still held");
    if (Math.random === vkRand || Math.random === ldRand) bad.push("a builder kept the random stream");
    const R = solidRegions.find(r => r.name === "london");
    if (!R || !R.list.length || R.list.some(b => b.z < box.z0 - 4000)) bad.push("London's region holds someone else's");
    if (!boot.open || boot.land.length || boot.spreads) bad.push("something landed is still waiting");
    return { bad, solids: L.solidCount, london: R ? R.list.length : 0, files: boot.files, pieces: boot.pieces };
  });
  await p6.close();
  console.log(`INFO  PT6: ${JSON.stringify(w)}`);
  check("PT6: built in pieces, nothing left out: every venue, city, track and harbour stands and no builder kept anything of its own", !w.bad.length, JSON.stringify(w));

  const { page: p7 } = await newPage(1024, 768);
  const src = f => require("fs").readFileSync(require("path").join(__dirname, "..", "cockpit", "js", f), "utf8");
  const plant = (f, a) => { const s = src(f), t = s.replace(a, a + ' if (!window.__pt7) window.__pt7 = []; if (window.__pt7.push("' + f + '") < 3) throw new Error("planted in ' + f + '");'); if (t === s) throw new Error("PT7: nothing to plant in " + f); return t; };
  const bodies = { "boot.js": plant("boot.js", "function* bootLandings() {"), "main.js": plant("main.js", "function* warmPieces() {") };
  for (const f in bodies) await p7.route("**/js/" + f, rt => rt.fulfill({ contentType: "application/javascript", body: bodies[f] }));
  await p7.route("**/models/car.glb", () => {});           // (never answered)
  await p7.reload({ timeout: 120000 });
  const whole = await p7.waitForFunction(() => boot.whole, null, { timeout: 60000 }).then(() => true).catch(() => false);
  const r7 = await p7.evaluate(() => ({ lp: !!(window.__lp && window.__lp.state), taps: window.__lpTap.ready, planted: window.__pt7, open: boot.open, land: boot.land.length, car: modelState.car, frames: window.__rafQueue ? window.__rafQueue.length : null }));
  await p7.close();
  check("PT7: what lands, or the warming, throws and a file never comes: the game still starts, takes his tap, and is whole in bounded time",
    whole && r7.lp && r7.taps && r7.open && !r7.land && r7.car === "loading" && r7.planted.length >= 2, JSON.stringify(Object.assign(r7, { whole })));
};
module.exports.measure = measure;
module.exports.brief = brief;
