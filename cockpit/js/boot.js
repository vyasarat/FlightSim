"use strict";
// WORKING RULES -- THE GAME IS BUILT IN SMALL PIECES (v280, the parent, 2026-12-23: "the race tracks, London and the
// streets are all built in one go as the game opens, so an early tap waits ... He should be able to open the game and
// tap straight away, every time.").
//
// The picker is up from the first paint and index.html's early-tap script answers every tap on it -- but only when the
// page can hear it, and a tap that lands inside a second-long build is not heard until the build is over. So:
// - After the engine, the game's files are not run by the parser (their tags say type="lp/boot": the browser leaves
//   them alone). bootStart, at the end of the page, runs them itself, one at a time and IN THE TAGS' ORDER, each a
//   task of its own.
// - A file with something big to build hands it over: bootBuild(function* () { ... yield; ... }). It is run up to each
//   `yield`, one piece a task, with the page free to hear a tap between two pieces -- and the NEXT FILE WAITS until it
//   is done. So everything is still built in exactly the order it always was: what a file reads of an earlier one is
//   there and whole, and the page's random stream is the one it was (stream_compare SAME).
// - A PIECE IS SHORT: put the `yield` inside the loop that does the work, every few milliseconds of it.
//   scripts/picker_tap_checks.js PT5 fails any task longer than TUNE.pickerTap.taskMs before the game takes a tap.
// - What a builder holds while it runs -- its own random stream, the solids region it registers into -- is let go at
//   every `yield` and taken up again after it (bootQuiet, bootHold): a model or a city may land between two pieces,
//   and must never draw from, or register into, a builder's own.
// - What lands by itself (a city's file, a body's, the atlas) WAITS ITS TURN while the world is being built (bootLand,
//   bootGlb): main.js takes in all that has come once the world stands and before the first frame (bootLandings), so what
//   it draws from the page's random stream comes after the world's, however quick the network was. What comes later is
//   taken as it comes. Either way in pieces: bootSpread.
// - No clock: a piece is what is between two yields, however long the machine takes over it.
// - Anything asked for early (never by the game itself, which starts when all of it stands) can be finished at once:
//   bootNow(steps) runs a builder to its end.
const boot = { q: [], started: false, done: false, files: 0, pieces: 0, land: [], open: false, spreads: 0, whole: false };

function bootBuild(steps) { boot.q.push(steps()); }
function bootNow(it) { for (;;) { const r = it.next(); if (r.done) return r.value; } }

// `it`, with take() before every piece and letGo() after it, whatever happens
function* bootHold(take, letGo, it) {
  for (;;) {
    let r;
    take();
    try { r = it.next(); } finally { letGo(); }
    if (r.done) return r.value;
    yield r.value;
  }
}
// ... with `rand` standing in for the page's random stream in every piece of it
function bootQuiet(rand, it) {
  let R = null;
  return bootHold(() => { R = Math.random; Math.random = rand; }, () => { Math.random = R; }, it);
}

// Something that lands by itself -- a city's file, the atlas -- and is big: a piece a task, beside whatever else is being
// built, and after the game has started too. `failed`: what to do if it throws.
function bootSpread(it, failed) {
  boot.spreads++;
  const ch = new MessageChannel();
  ch.port1.onmessage = () => {
    let over = true;
    try { over = !!it.next().done; } catch (err) { failed(err); }
    if (over) { boot.spreads--; ch.port1.close(); } else ch.port2.postMessage(0);
  };
  ch.port2.postMessage(0);
}

function bootLand(take) { if (boot.open) take(); else boot.land.push(take); }
function* bootLandings() {
  while (boot.land.length) {
    boot.land.shift()();
    do yield; while (boot.spreads);          // (one at a time)
  }
  boot.open = true;
}
// a .glb: its bytes fetched at once, taken apart in its turn
function bootGlb(loader, file, done, failed) {
  const f = new THREE.FileLoader();
  f.setResponseType("arraybuffer");
  f.load(file, buf => bootLand(() => {
    try { loader.parse(buf, THREE.LoaderUtils.extractUrlBase(file), done, failed); } catch (e) { failed(e); }
  }), undefined, failed);
}

// WHOLE: built, and what lands by itself (the atlas, the cities, the bodies) in or given up on -- or TUNE.pickerTap.wholeTries
// looks later, whatever a slow network still owes: nothing may wait for a file that never comes. The page's own `load`
// comes earlier now, between two pieces, so what must not run beside the build waits for this instead: bootWhen (input.js:
// the service worker, which fetches every file of the game again). The harness waits for boot.done / boot.whole the same way
// (scripts/page_ready.js). NEVER hold `load` itself with an empty frame: the harness's start-up scripts run in every
// frame, and one of them empties localStorage -- his stored choice was gone before it was read.
const bootWaiting = [];
function bootWhen(f) { if (boot.whole) f(); else bootWaiting.push(f); }
function bootWhole(n) {
  const L = window.__lp;
  const whole = L && L.artReady && L.artReady() && Object.values(modelState).every(s => s !== "loading");
  if (!whole && n < TUNE.pickerTap.wholeTries) { setTimeout(bootWhole, 50, n + 1); return; }
  boot.whole = true;
  for (const f of bootWaiting.splice(0)) f();
}
// a step the game can start without: a throw in it is reported, and the next one goes on
function* bootTry(it) {
  try { yield* it; } catch (err) { console.error("boot", err); }
}

function bootStart() {
  if (boot.started) return;
  boot.started = true;
  const files = [...document.querySelectorAll('script[type="lp/boot"]')].map(t => t.getAttribute("src"));
  // all of them asked for at once, as the parser would have, whatever is being built meanwhile
  for (const f of files) {
    const l = document.createElement("link");
    l.rel = "preload"; l.as = "script"; l.href = f;
    document.head.appendChild(l);
  }
  const ch = new MessageChannel();                 // (a timer's turn costs 4 ms each once they are nested; this does not)
  const next = () => ch.port2.postMessage(0);
  let i = 0;
  ch.port1.onmessage = () => {
    if (boot.q.length) {
      // (a builder that throws is reported and left, as a file that throws is: the rest of the game still loads)
      let over = true;
      boot.pieces++;
      try { over = !!boot.q[0].next().done; } catch (err) { setTimeout(() => { throw err; }, 0); }
      if (over) boot.q.shift();
      next();
      return;
    }
    if (i >= files.length && !boot.open) { boot.q.push(bootLandings()); next(); return; }     // (main.js has; unless it threw)
    if (i >= files.length) { boot.done = true; ch.port1.close(); bootWhole(0); return; }
    const src = files[i++];
    const run = again => {
      const s = document.createElement("script");
      s.src = src;
      s.onload = () => { boot.files++; next(); };
      s.onerror = () => { if (again > 0) run(again - 1); else next(); };   // (asked for once more, then left, as the parser leaves it)
      document.body.appendChild(s);
    };
    run(1);
  };
  next();
}
