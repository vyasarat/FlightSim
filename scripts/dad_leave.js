"use strict";
// WHICH SIDE OF DAD MODE'S EXIT A CHECK IS ON (the parent, 2026-12-22: "Anything dad mode leaves behind in his game after
// I exit is a fault in his game ... Only what happens inside dad mode stays INFO"). For the modules that go in and out of
// dad mode. The page keeps `window.__dadLv.stage`: "before", "in" (entered), "out" (from the first line of dadExit on), so a
// throw or a page error is filed on the side it happened on.
//   install(page, errors)   once per page, before dad mode is entered (errors: newPage's list so far, the boot's)
//   run(page, fn, arg)      page.evaluate; a throw comes back as { ...what the page had put in __dadLv.part, err, dadStage }
//   left(check, name, r, was, ok, detail)   a COUNTED check of what is left after EXIT. `was`: there was an EXIT to judge.
//                           If there was none, dad mode itself failed first: nothing is counted, and the INFO check beside it
//                           (every `left` has one that asks for `was`) is the red that says so. A throw outside dad mode counts.
//   gameErrors(page)        the page errors and console errors that did not happen inside dad mode
const install = (page, errors) => page.evaluate((boot) => {
  if (window.__dadLv) return;
  const lv = window.__dadLv = { stage: "before", part: null, errs: boot.map(m => ({ stage: "before", m })) }, L = window.__lp;
  const wrap = (n, stage) => { const real = window[n]; if (typeof real !== "function") return; window[n] = L[n] = function () { lv.stage = stage; return real.apply(this, arguments); }; };
  wrap("dadEnter", "in"); wrap("dadExit", "out");
  const note = m => lv.errs.push({ stage: lv.stage, m: String(m).slice(0, 200) });
  window.addEventListener("error", e => note(e.message));
  window.addEventListener("unhandledrejection", e => note(e.reason && e.reason.message || e.reason));
  const ce = console.error; console.error = function () { note([...arguments].join(" ")); return ce.apply(console, arguments); };
}, (errors || []).slice(0, 20));
async function run(page, fn, arg) {
  try { await page.evaluate(() => { if (window.__dadLv) window.__dadLv.part = null; }); return await page.evaluate(fn, arg); }
  catch (e) {
    const at = await page.evaluate(() => window.__dadLv && { stage: window.__dadLv.stage, part: window.__dadLv.part }).catch(() => null) || {};
    return { ...(at.part || {}), err: String(e && e.message || e).slice(0, 300), dadStage: at.stage };
  }
}
const inside = r => !!r.err && r.dadStage === "in";
function left(check, name, r, was, ok, detail) {
  if (r.err && !inside(r)) return check(name, false, detail);
  if (was) check(name, !!ok, detail);
}
const gameErrors = page => page.evaluate(() => window.__dadLv.errs.filter(e => e.stage !== "in")).catch(e => [{ stage: "?", m: String(e.message).slice(0, 200) }]);
module.exports = { install, run, inside, left, gameErrors };
