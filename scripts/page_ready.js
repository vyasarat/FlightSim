"use strict";
// THE HARNESS'S PAGES ARE WHOLE WHEN goto / reload RETURNS (v280). boot.js builds the game in small pieces after the
// parser is done, so the browser's `load` now comes with half a game; before v280 it came with all of it, and sixty
// scripts were written on that. This puts it back for all of them at once, whoever opened the page: after a goto or a
// reload that waits for `load`, wait until the game is built (boot.done), then up to SETTLE_MS more for what lands by
// itself (boot.whole). A check that holds a file back on purpose gets its page after SETTLE_MS, the file still out -- as
// ever. A page that is not the game, or an older game (no boot.js), returns at once. Nothing is thrown here: a game that never
// stands is for the caller's own wait on `window.__lp` to say.
// And waitForFunction looks every POLL_MS on a clock, unless told otherwise: its default is the page's own
// requestAnimationFrame, which the harness stubs, so a wait not true at its first look was never looked at again.
// Installed by testlock.js acquire(), which every browser job calls before it opens anything.
const BUILD_MS = 120000, SETTLE_MS = 3000, POLL_MS = 50;
let on = false;
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function whole(page) {
  const end = Date.now() + BUILD_MS;
  let done = 0;
  while (Date.now() < end) {
    let s;
    try { s = await page.evaluate(() => typeof boot === "undefined" || !boot.started ? "none" : boot.whole ? "whole" : boot.done ? "done" : "building"); } catch (e) { return; }
    if (s === "none" || s === "whole") return;
    if (s === "done") { done = done || Date.now(); if (Date.now() - done > SETTLE_MS) return; }
    await sleep(POLL_MS);
  }
}
function patchPage(P) {
  if (P.__lpReady) return;
  Object.defineProperty(P, "__lpReady", { value: true });
  const waits = o => !o || !o.waitUntil || o.waitUntil === "load" || o.waitUntil === "networkidle";
  const goto = P.goto, reload = P.reload, wait = P.waitForFunction;
  P.goto = async function (url, o) { const r = await goto.call(this, url, o); if (waits(o)) await whole(this); return r; };
  P.reload = async function (o) { const r = await reload.call(this, o); if (waits(o)) await whole(this); return r; };
  P.waitForFunction = function (fn, arg, o) { return wait.call(this, fn, arg, o && o.polling !== undefined ? o : Object.assign({}, o, { polling: POLL_MS })); };
}
function install() {
  if (on) return;
  on = true;
  let pw;
  try { pw = require("playwright-core"); } catch (e) { return; }      // (a job with no browser)
  const seen = new WeakSet();
  const viaPage = o => {            // o.newPage: the first page it hands out shows the class, patched before anyone can use it
    const C = Object.getPrototypeOf(o);
    if (seen.has(C)) return;
    seen.add(C);
    const np = C.newPage;
    C.newPage = async function (...a) { const p = await np.apply(this, a); patchPage(Object.getPrototypeOf(p)); return p; };
    if (C.newContext) { const nc = C.newContext; C.newContext = async function (...a) { const c = await nc.apply(this, a); viaPage(c); return c; }; }
  };
  const launch = pw.chromium.launch;
  pw.chromium.launch = async function (...a) { const b = await launch.apply(this, a); viaPage(b); return b; };
}
module.exports = { install };
