"use strict";
// The engine spike's pictures and costs (cockpit/next/): the same five views drawn by his game as it ships (r128),
// by the same game on r187 with nothing else changed, and by r187 with the new light; into evidence/next/ of the
// MAIN checkout (never committed).
//
//   node scripts/next/next_renders.js [--gl=metal|swiftshader] [--sides=old,eng,new] [--views=runway,street,...]
//        [--new=<query for the new side, default lt=all>] [--tag=name] [--bench] [--out=DIR] [--tod=day|dusk]
//
//   <view>-old.png  his game (cockpit/index.html)            <view>-eng.png  r187, the r128 shim, no new light
//   <view>-new.png  r187 with the new light (lt=all)         ...-hud.png     the same frame with the HUD on it
//   (--sides also takes `oldlook`: his game's hidden ?look=new on r128, and `look`: the same on r187)
// The views are the checked scenes of look_checks.js / lookcity_checks.js: `runway` the New York threshold behind his
// plane (the look-4 camera), `street` his car on a New York avenue, `boat` his boat at sea, `city` New York from
// above, `coast` the plane in the air 14 s after take-off; `chase` is the take-off again from his own chase camera. Each line printed carries the frame's draw calls and
// triangles, the median milliseconds of 24 draws (each ended by a one-pixel read-back, so the GPU has finished) and
// how well his vehicle stands out (look_checks' lookPlane: the pixels he changes and by how much).
// --bench: the new side again with each part of the light alone and added one at a time, at the `runway` and
// `street` views. The GPU is printed: SwiftShader's milliseconds are only relative.
const fs = require("fs"), path = require("path");
require("../testlock.js").acquire("next_renders");
const { launch, serve } = require("../art_rig.js");
const { rendererString } = require("../harness_gl.js");
const LK = require("../look_checks.js"), LC = require("../lookcity_checks.js");
const { openPage } = require("./next_probe.js");

const arg = (k, d) => { const a = process.argv.find(x => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const ROOT = path.resolve(__dirname, "..", "..");
let MAIN = ROOT;
try { MAIN = path.dirname(path.resolve(ROOT, require("child_process").execFileSync("git", ["rev-parse", "--git-common-dir"], { cwd: ROOT }).toString().trim())); } catch (e) {}
const OUT = arg("out") ? path.resolve(arg("out")) : path.join(MAIN, "evidence", "next");
const PORT = 8198, GL = arg("gl", "metal"), TAG = arg("tag", ""), TOD = arg("tod", "day");
const NEWQ = arg("new", "lt=all");
const VIEWS = arg("views", "runway,chase,street,boat,city,coast").split(",");
const SIDES = arg("sides", "old,eng,new").split(",");
const W = 1024, H = 768, DRAWS = 24;

// in the page: set a view up (the game's own scene setters), settle, and leave it ready to draw
function nextView(view, tod) {
  window.__lookCam = null;
  let s;
  if (view === "runway" || view === "chase") {
    s = lookScene("takeoff", "chase");
    if (view === "runway") {
      // the look-4 camera (the art sprint's picture A, by eye: that branch's script is not on this one): close behind
      // his left wing and above, looking across his nose and the runway at the field
      const st = window.__lp.state, C = [st.x - 6.5, st.y + 5.5, st.z + 8.5], A = [st.x + 5, st.y + 0.3, st.z - 9];
      window.__lookCam = () => { camera.position.set(C[0], C[1], C[2]); camera.up.set(0, 1, 0); camera.lookAt(A[0], A[1], A[2]); camera.updateMatrixWorld(); };
    }
  }
  else if (view === "coast") s = lookScene("climb", "chase");
  else if (view === "boat") s = lookScene("boat", "chase");
  else if (view === "street") s = lcScene("street");
  else if (view === "city") s = lcScene("city");
  if (view !== "city" && view !== "runway") window.__lookCam = null;
  lookTod(tod || "day");
  if (window.__next && window.__next.settle) window.__next.settle();
  return s;
}
function nextMeasure(draws) {
  const gl = renderer.getContext(), info = renderer.info, px = new Uint8Array(4), ts = [];
  const auto = info.autoReset;
  info.autoReset = true;
  for (let i = 0; i < 6; i++) lookDrawRead();
  let calls = 0, tris = 0;
  for (let i = 0; i < draws; i++) {
    info.autoReset = false; info.reset();
    const t0 = performance.now();
    if (window.__lookCam) window.__lookCam();
    if (typeof LOOK !== "undefined" && LOOK.isNew) lookRender(); else renderer.render(scene, camera);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    ts.push(performance.now() - t0);
    calls = info.render.calls; tris = info.render.triangles;
  }
  info.autoReset = auto;
  ts.sort((a, b) => a - b);
  let plane = null;
  try { plane = lookPlane(); } catch (e) { plane = { err: String(e.message) }; }
  lookDrawRead();
  return { calls, tris, ms: +ts[ts.length >> 1].toFixed(2), p90: +ts[Math.floor(ts.length * 0.9)].toFixed(2), programs: (info.programs || []).length, plane, frameErrors: window.__lp.frameErrors || 0, draws: window.__draws ? window.__draws() : null };
}

async function side(browser, name, q, views, rows) {
  const seen = new Map();
  const { pg } = await openPage(browser, PORT, { old: name.startsWith("old"), q: "rig=1" + (q ? "&" + q : ""), width: W, height: H, log: seen });
  if (!rows.gl) { rows.gl = await rendererString(pg); console.log("GL:", rows.gl); }
  await pg.addScriptTag({ content: [LK.lookScene, LK.lookDrawRead, LK.lookTod, LK.lookPlane, LC.lcScene, nextView, nextMeasure].map(f => f.toString()).join("\n") });
  for (const view of views) {
    let r;
    try {
      const s = await pg.evaluate(([v, tod]) => nextView(v, tod), [view, TOD]);
      r = await pg.evaluate(d => nextMeasure(d), DRAWS);
      r.scene = s && (s.phase || s.ok);
    } catch (e) { r = { err: String(e.message).slice(0, 300) }; }
    const base = path.join(OUT, `${TAG ? TAG + "-" : ""}${view}-${name}`);
    await pg.screenshot({ path: base + "-hud.png" });
    await pg.addStyleTag({ content: "body > *:not(#gl), body > *:not(#gl) * { visibility: hidden !important; opacity: 0 !important; transition: none !important; animation: none !important; }" }).then(async tag => { await pg.screenshot({ path: base + ".png" }); await tag.evaluate(n => n.remove()); });
    rows.push(Object.assign({ view, side: name, q }, r));
    console.log(`${view}-${name}${q ? " [" + q + "]" : ""}: ${JSON.stringify(r)}`);
  }
  for (const [k, n] of seen) console.log(`  (${name}) x${n}  ${k.slice(0, 400)}`);
  await pg.close();
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = serve(ROOT, PORT), browser = await launch(GL);
  const rows = [];
  let code = 0;
  try {
    if (process.argv.includes("--bench")) {
      const steps = [["eng", ""], ["look", "look=new"], ["a", "lt=a"], ["ab", "lt=a,b"], ["abc", "lt=a,b,c"], ["abcd-low", "lt=all&q=low"], ["abcd-med", "lt=all&q=med"], ["abcd-high", "lt=all&q=high"], ["d-only", "lt=d"], ["c-only", "lt=c"], ["b-only", "lt=b"]];
      await side(browser, "old", "", ["runway", "street"], rows);
      for (const [n, q] of steps) await side(browser, "bench-" + n, q, ["runway", "street"], rows);
    } else {
      for (const s of SIDES) await side(browser, s, s === "new" ? NEWQ : s === "look" || s === "oldlook" ? "look=new" : "", VIEWS, rows);
    }
    fs.writeFileSync(path.join(OUT, `${TAG ? TAG + "-" : ""}${process.argv.includes("--bench") ? "bench" : "renders"}.json`), JSON.stringify({ gl: rows.gl, rows }, null, 1));
  } catch (e) { console.error(e); code = 1; }
  await browser.close(); srv.close();
  process.exit(code);
})();
