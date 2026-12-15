"use strict";
// WHICH GL THE HARNESS'S CHROME RUNS ON (the parent's SPEED brief, item 2). One switch:
//
//   HARNESS_GL=swiftshader   (the default, unchanged) software GL for everything, as every run before
//   HARNESS_GL=metal         the Mac's GPU (ANGLE on Metal) for every module that neither reads pixels
//                            nor judges milliseconds; those keep SwiftShader automatically (KEEP_SWIFTSHADER)
//
// Proof that a page really got the GPU: the WebGL renderer string, `ANGLE (Apple, ANGLE Metal Renderer: Apple M1
// Max, ...)` under metal and `ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device ...` under swiftshader
// (`node scripts/harness_gl.js` prints both). The simulation reads nothing back from GL (grep cockpit/js: no
// readPixels, no getParameter; only getMaxAnisotropy and isWebGL2, the same on both), so the seeded stream and
// every sim number are the same either way; what differs is how long a drawn frame takes and the pixels in it.
const SWIFTSHADER_ARGS = ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--disable-dev-shm-usage", "--js-flags=--max-old-space-size=1024"];
const METAL_ARGS = ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist", "--disable-dev-shm-usage", "--js-flags=--max-old-space-size=1024"];

// Modules that stay on SwiftShader whatever HARNESS_GL says (a module, not a check: a page's GL is its browser's).
// The inline phase (headless_test.js's own checks, the visual hashes against visual_baseline.json among them) is
// always SwiftShader too. Two halves, and gate 21 holds every *_checks.js to them:
//   READS_PIXELS  typed here: modules that read pixels back (gl.readPixels) and judge them
//   the timing half, NOT typed here: harness_shards.js's SOLO (whole modules run alone at the end) and PERF_PARTS
//                 (modules whose timing part runs alone) -- one list, so a new timing module joins both at once
// A module that times something with performance.now() but only PRINTS it (an INFO line, never in a check's
// verdict) is in MS_INFO_ONLY, with why: gate 21 makes the choice a conscious one.
const READS_PIXELS = {
  corvette_checks: "readPixels: the mirror and the cabin judged by pixel",
  shuttle_dock_checks: "readPixels: the shapes on the rack judged by the frame drawn (DA30, v240 r3)",
  race_track_checks: "readPixels: the track's surfaces judged by pixel",
  toyworld_checks: "readPixels: the rainbow trail's visible pixels",
  lookcity_checks: "readPixels: his car and the signals judged by the frame drawn, with the look and without (v258)",
  lookmat_checks: "readPixels: his vehicle, the ring, the signals and the sea judged by the frame drawn, two frames compared pixel for pixel (v259)",
  visual_checks: "the eight scenes' pixels (the canvas drawn to a 96x54 hash) against visual_baseline.json, which is SwiftShader's (v261: lifted out of the inline phase, which was always SwiftShader)",
  dusk_checks: "readPixels: the signals' lenses and lit disc, a clone of a culled mesh, judged by the frame drawn (v263)",
  perf_checks: "readPixels: the frame with perf.js's wins on and off, compared pixel for pixel (v263)",
  look_checks: "readPixels: z-fighting counted in the frame drawn twice, the sky and planets judged drawn by pixel (v248)",
};
const MS_INFO_ONLY = {
  lights_police_checks: "the chase perf ms is an INFO line; the check judges draw calls",
  london_checks: "london perf ms is an INFO line (and a performance.now call count, not a duration); the checks judge calls/tris",
  london_drive_checks: "london drive perf ms is an INFO line; the check judges calls/tris",
  track_checks: "TRACK FRAME ms is printed; the check judges calls/tris",
};
const SH = require("./harness_shards.js");
const KEEP_SWIFTSHADER = Object.assign({}, READS_PIXELS,
  Object.fromEntries(SH.SOLO.map(m => [m, "harness_shards.js SOLO: run alone at the end (timing, or frames drawn one after another)"])),
  Object.fromEntries(SH.PERF_PARTS.map(m => [m, "harness_shards.js PERF_PARTS: its timing part judges milliseconds, alone"])));

function glMode() {
  const m = (process.env.HARNESS_GL || "swiftshader").toLowerCase();
  if (m !== "swiftshader" && m !== "metal") throw new Error(`HARNESS_GL=${m}: swiftshader or metal`);
  return m;
}
// a module's name from any key the harness or a tool uses: "./boat_checks", "boat_checks.js", "boat_checks (timing part)",
// "robot_play_checks (airport)", "/abs/path/scripts/sea_checks.js"
const glBase = mod => String(mod || "").trim().split(" ")[0].replace(/^.*\//, "").replace(/\.js$/, "");
// the GL a module runs on
function glFor(mod) {
  const base = glBase(mod);
  // (HARNESS_GL_FORCE=1 puts even these on HARNESS_GL: for MEASURING what would differ, never for a run that ships)
  if (KEEP_SWIFTSHADER[base] && !process.env.HARNESS_GL_FORCE) return "swiftshader";
  if (process.env.HARNESS_GL_KEEP && process.env.HARNESS_GL_KEEP.split(",").includes(base)) return "swiftshader";
  return glMode();
}
// HARNESS_CHROME_EXTRA="--a --b": flags added to either set (for measuring a flag; never set for a run that ships)
const glArgs = mode => (mode === "metal" ? METAL_ARGS : SWIFTSHADER_ARGS).concat(process.env.HARNESS_CHROME_EXTRA ? process.env.HARNESS_CHROME_EXTRA.split(/\s+/).filter(Boolean) : []);

// the renderer string a page's WebGL reports (WEBGL_debug_renderer_info)
async function rendererString(page) {
  return page.evaluate(() => {
    const c = document.createElement("canvas"), gl = c.getContext("webgl2") || c.getContext("webgl");
    if (!gl) return "no webgl";
    const e = gl.getExtension("WEBGL_debug_renderer_info");
    return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : "no WEBGL_debug_renderer_info";
  });
}

// (SPEED, N6) this playwright's Browser has no process(): `browser.process().kill()` threw, was swallowed, and the
// browser it meant to kill (with every frame its pages had queued) lived on beside what came next. So the harness
// launches through here: the Chrome this launch started is found as the new child of this node process, and
// killBrowser() kills it (SIGKILL: closing would first run its queued GL work).
function chromeKids() {
  try {
    return new Set(require("child_process").execFileSync("ps", ["-A", "-o", "pid=,ppid=,command="], { encoding: "utf8", maxBuffer: 64 << 20 })
      .split("\n").map(l => l.trim().match(/^(\d+)\s+(\d+)\s+(.*)$/)).filter(m => m && +m[2] === process.pid && /chrom|headless/i.test(m[3])).map(m => +m[1]));
  } catch (e) { return new Set(); }
}
let launching = Promise.resolve();
async function launchTracked(chromium, opts) {
  require("./testlock.js").acquire();   // (2026-12-13) one browser job at a time: the test lock (the entry point took it already)
  // one launch at a time, so "the new child" is this launch's
  const run = launching.then(async () => {
    const before = chromeKids(), b = await chromium.launch(opts), after = chromeKids();
    const mine = [...after].filter(p => !before.has(p));
    b.__pid = mine.length === 1 ? mine[0] : null;
    return b;
  });
  launching = run.catch(() => {});
  return run;
}
function killBrowser(b) {
  if (b && b.__pid) { try { process.kill(b.__pid, "SIGKILL"); return true; } catch (e) {} }
  return false;
}

// glFor's own cases (gate 21 runs them): every key shape maps to its module, kept or not
function selftest() {
  const was = { gl: process.env.HARNESS_GL, force: process.env.HARNESS_GL_FORCE, keep: process.env.HARNESS_GL_KEEP };
  const out = [];
  try {
    process.env.HARNESS_GL = "metal"; delete process.env.HARNESS_GL_FORCE; delete process.env.HARNESS_GL_KEEP;
    const cases = [["./boat_checks", "swiftshader"], ["boat_checks (timing part)", "swiftshader"], ["sea_checks.js", "swiftshader"],
      ["/r/scripts/corvette_checks.js", "swiftshader"], ["events_perf_checks", "swiftshader"], ["launchsite_checks", "swiftshader"],
      ["robot_play_checks (airport)", "metal"], ["./city_checks", "metal"], ["/r/scripts/noisy_drive.js", "metal"], ["track_checks", "metal"]];
    for (const [k, want] of cases) out.push({ label: `glFor(${JSON.stringify(k)}) under HARNESS_GL=metal is ${want}`, ok: glFor(k) === want });
    process.env.HARNESS_GL = "swiftshader";
    out.push({ label: "glFor of any module under the default is swiftshader", ok: ["./city_checks", "noisy_drive"].every(k => glFor(k) === "swiftshader") });
  } finally {
    for (const [k, v] of [["HARNESS_GL", was.gl], ["HARNESS_GL_FORCE", was.force], ["HARNESS_GL_KEEP", was.keep]]) if (v === undefined) delete process.env[k]; else process.env[k] = v;
  }
  return out;
}

module.exports = { SWIFTSHADER_ARGS, METAL_ARGS, READS_PIXELS, MS_INFO_ONLY, KEEP_SWIFTSHADER, glMode, glFor, glBase, glArgs, rendererString, selftest, launchTracked, killBrowser };

if (require.main === module && process.argv.includes("--selftest")) {
  const r = selftest(); for (const c of r) console.log(`${c.ok ? "ok  " : "BAD "} ${c.label}`); process.exit(r.every(c => c.ok) ? 0 : 1);
} else if (require.main === module) (async () => {
  const { chromium } = require("playwright-core");
  require("./testlock.js").acquire("harness_gl renderer probe");
  for (const mode of ["swiftshader", "metal"]) {
    const b = await chromium.launch({ executablePath: process.env.CHROME_HEADLESS_SHELL, args: glArgs(mode) });
    const p = await b.newPage();
    console.log(`${mode.padEnd(11)} ${await rendererString(p)}`);
    await b.close();
  }
})();
