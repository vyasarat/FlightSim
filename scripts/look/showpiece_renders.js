"use strict";
// The showpiece's pictures (cockpit/look/): stills at four points of the camera's loop, both light presets, at the
// iPad's two shapes, into evidence/showpiece/ of the MAIN checkout (never committed).
//
//   node scripts/look/showpiece_renders.js [--x=tm=agx,tm=aces] [--gl=metal|swiftshader] [--only=golden|midday] [--shape=land|port]
//                                          [--t=0,6.5,13,19.5] [--q=high|med|low] [--tag=name] [--bench]
//
// --bench prints the milliseconds a frame takes per quality tier (gl.finish after each), at 1x and 2x pixels.
// The browser is the harness's (art_rig.launch) under the test lock; the GPU (ANGLE on Metal) by default, because a
// post-processed frame on SwiftShader takes seconds. The renderer string is printed: it says which one drew.
const fs = require("fs"), path = require("path");
require("../testlock.js").acquire("showpiece_renders");
const { launch, serve } = require("../art_rig.js");
const { rendererString } = require("../harness_gl.js");

const arg = (k, d) => { const a = process.argv.find(x => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const ROOT = path.resolve(__dirname, "..", "..");
let MAIN = ROOT;
try { MAIN = path.dirname(path.resolve(ROOT, require("child_process").execFileSync("git", ["rev-parse", "--git-common-dir"], { cwd: ROOT }).toString().trim())); } catch (e) {}
const OUT = path.join(MAIN, "evidence", "showpiece");
const PORT = 8197, GL = arg("gl", "metal"), TAG = arg("tag", ""), QTIER = arg("q", "high"), EXTRAS = arg("x", "").split(",");   // --x=tm=agx,tm=aces: one set of pictures per extra query
const PRESETS = arg("only") ? [arg("only")] : ["golden", "midday"];
const SHAPES = [["land", 1024, 768], ["port", 820, 1180]].filter(s => !arg("shape") || s[0] === arg("shape"));
const TIMES = arg("t", "0,6.5,13,19.5").split(",").map(Number);

async function open(browser, w, h, q, dsf = 1, EXTRA = "") {
  const pg = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dsf });
  const errors = [];
  pg.on("pageerror", e => errors.push("pageerror: " + e.message));
  pg.on("console", m => { if (m.type() === "error" || /look:|WebGL|GLSL|shader/i.test(m.text())) errors.push(m.text().slice(0, 1500)); });
  await pg.goto(`http://127.0.0.1:${PORT}/cockpit/look/index.html?rig=1&q=${q}${EXTRA ? "&" + EXTRA : ""}`, { timeout: 120000 });
  await pg.waitForFunction(() => window.__look, null, { timeout: 180000 });
  const st = await pg.evaluate(() => ({ ready: window.__look.ready, error: window.__look.error }));
  if (!st.ready) errors.push("boot: " + st.error);
  return { pg, errors };
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = serve(ROOT, PORT), browser = await launch(GL);
  let bad = 0;
  try {
    if (process.argv.includes("--bench")) {
      for (const dsf of [1, 2]) for (const q of ["high", "med", "low"]) {
        const { pg, errors } = await open(browser, 1024, 768, q, dsf);
        if (dsf === 1 && q === "high") console.log("GL:", await rendererString(pg));
        const r = await pg.evaluate(async () => {
          const L = window.__look, gl = L.renderer.getContext();
          for (let i = 0; i < 12; i++) { L.frame(i / 60); gl.finish(); }
          const px = new Uint8Array(4), ts = [];
          for (let i = 0; i < 40; i++) { const t0 = performance.now(); L.frame(1 + i / 60); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); ts.push(performance.now() - t0); }
          ts.sort((a, b) => a - b);
          return Object.assign({ med: ts[20], p90: ts[36] }, L.info());
        });
        console.log(`BENCH ${q} x${dsf}: median ${r.med.toFixed(1)} ms, p90 ${r.p90.toFixed(1)} ms, ${r.size.join("x")}, ${r.calls} calls, ${r.tris} tris`, errors.length ? errors : "");
        await pg.close();
      }
      return;
    }
    for (const [shape, w, h] of SHAPES) for (const extra of EXTRAS) {
      const { pg, errors } = await open(browser, w, h, QTIER, 1, extra);
      const xt = extra ? "-" + extra.replace(/[^a-z0-9]+/gi, "_") : "";
      console.log("GL:", await rendererString(pg));
      for (const preset of PRESETS) {
        await pg.evaluate(p => window.__look.setPreset(p), preset);
        for (const t of TIMES) {
          await pg.evaluate(t => { window.__look.frame(t); window.__look.frame(t); }, t);
          const f = path.join(OUT, `${TAG ? TAG + "-" : ""}${preset}-${shape}-${String(t).replace(".", "_")}${xt}.png`);
          await pg.screenshot({ path: f });
          console.log("wrote", f);
        }
      }
      console.log("INFO", JSON.stringify(await pg.evaluate(() => window.__look.ready && window.__look.info())));
      if (errors.length) { bad++; console.log("ERRORS", shape, errors.slice(0, 12)); }
      await pg.close();
    }
  } finally { await browser.close().catch(() => {}); srv.close(); }
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
