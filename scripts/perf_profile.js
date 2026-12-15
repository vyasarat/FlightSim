"use strict";
// WHERE THE FRAME GOES (v263). A measuring tool, never a check: it prints tables for evidence/perf/profile.md.
//
//   node scripts/perf_profile.js [root] [--out=file.json] [--shots=dir] [--cpu]
//
// For the bench's path (three moments of it) and the five places he is usually in, one frame each:
//   - draw calls by OWNER: every draw (renderer.renderBufferDirect, both the shadow pass and the main pass) is
//     charged to the game file that put its object in the scene. The owner is found without touching the game: the
//     page's three.min.js is served with a few lines appended that note, in Object3D.add, the first game file on the
//     stack. Nothing draws Math.random in that (the stream is the game's own).
//   - the scene's size: objects, visible meshes, how many still have matrixAutoUpdate on, how many are not culled.
//   - with --cpu (run it on the Mac's GPU: HARNESS_GL=metal), a CDP CPU profile of 300 frames at each place: self time
//     by file, the top functions, and update() against renderer.render() by the wall clock. Mac numbers: they say
//     where the time goes, not how long the iPad takes.
//   - with --wins=off, perf.js's wins (v263) switched off: the same build, before and after.
//   - with --shots=dir, a 1024x768 PNG of each place (for the before/after comparison: scripts/perf_diff.js).
const fs = require("fs"), path = require("path");
const { launch, serve } = require("./art_rig.js");

const args = process.argv.slice(2);
const root = path.resolve(args.find(a => !a.startsWith("--")) || path.join(__dirname, ".."));
const outFile = (args.find(a => a.startsWith("--out=")) || "").slice(6);
const shots = (args.find(a => a.startsWith("--shots=")) || "").slice(8);
const wantCpu = args.includes("--cpu");
const query = (args.find(a => a.startsWith("--query=")) || "").slice(8);
const detail = (args.find(a => a.startsWith("--detail=")) || "").slice(9);   // one owner's draws, listed by kind
const only = (args.find(a => a.startsWith("--only=")) || "").slice(7);       // places whose name holds this

// the places: each a function run in the page (L = window.__lp). Fixed, hands-off, the traffic as the seed deals it.
const PLACES = {
  "bench path, 3 s (the roll)": "bench:3",
  "bench path, 10 s (the climb)": "bench:10",
  "bench path, 18 s (level, at the city)": "bench:18",
  "NY airfield, take-off (chase)": () => { const L = window.__lp; L.api.setVehicle("prop"); L.api.setView(true); L.api.placeOnRunway(); },
  "over the city (chase, 160 m)": () => { const L = window.__lp, T = L.TUNE, st = L.state; L.api.setVehicle("prop"); L.api.setView(true); L.api.placeOnRunway(); st.phase = "AIRBORNE"; st.x = 0; st.z = T.routeLength / 2 - 1900; st.y = 160; st.heading = 0; st.pitch = 0; st.bank = 0; st.speed = 0; },
  "street level, the car in New York": () => { const L = window.__lp, st = L.state; L.api.setVehicle("car"); L.api.setView(true); L.api.spawnAt(0, 0); st.x = -400; st.z = 4262; st.heading = 0; st.speed = 0; st.y = L.terrainEff(st.x, st.z); },
  "the river and harbour (chase, 60 m)": () => { const L = window.__lp, T = L.TUNE, st = L.state; L.api.setVehicle("prop"); L.api.setView(true); L.api.placeOnRunway(); st.phase = "AIRBORNE"; st.x = T.harbor.cx - 500; st.z = T.routeLength / 2 - 900; st.y = 60; st.heading = -Math.PI / 2; st.pitch = 0; st.bank = 0; st.speed = 0; },
  "approach (his seat, the rings)": () => { const L = window.__lp, T = L.TUNE; L.api.setVehicle("prop"); L.api.setView(false); L.api.teleportAirborne(700, 0, 3 + 700 * T.glideSlope, 0); L.state.speed = 0; },
};

(async () => {
  const port = +(process.env.PORT || 8197), srv = serve(root, port), browser = await launch(process.env.HARNESS_GL || "swiftshader");
  const ctx = await browser.newContext({ viewport: { width: 1024, height: 768 }, deviceScaleFactor: 1 });
  await ctx.addInitScript(() => {
    try { localStorage.clear(); } catch (e) {}
    let seed = 0x2F6E2B1;
    Math.random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    window.__rafQueue = []; window.__simTime = 0;
    window.requestAnimationFrame = cb => { window.__rafQueue.push(cb); return window.__rafQueue.length; };
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", e => errors.push("pageerror: " + e.message));
  // the owner tag: appended to the engine file as it is served
  await page.route("**/three.min.js", async route => {
    const res = await route.fetch(), body = await res.text();
    const tag = `;(function(){var add=THREE.Object3D.prototype.add,NL=String.fromCharCode(10);
      THREE.Object3D.prototype.add=function(o){ if(o&&o.isObject3D&&!o.__own){ var s=new Error().stack.split(NL),f="?";
        for(var i=2;i<s.length;i++){ var m=/\\/js\\/([\\w.-]+?)\\.js/.exec(s[i]); if(m){ f=m[1]; break; } }
        o.__own=f; }
        return add.apply(this,arguments); };})();`;
    await route.fulfill({ response: res, body: body + tag });
  });
  await page.goto(`http://127.0.0.1:${port}/cockpit/index.html${query ? "?" + query : ""}`, { timeout: 120000 });
  await page.waitForFunction(() => !!window.__lp, null, { timeout: 60000 });
  await page.waitForFunction(() => !window.__lp.artReady || window.__lp.artReady(), null, { timeout: 60000 });
  await page.evaluate((OFF) => {
    const L = window.__lp;
    L.api.skipScreens();
    window.__pump = n => { for (let i = 0; i < n; i++) { const q = window.__rafQueue; window.__rafQueue = []; window.__simTime += 1000 / 60; if (q.length) q[q.length - 1](window.__simTime); } };
    L.noRender = true; window.__pump(120); L.noRender = false;   // the cities build in the game's frames
    window.__perfOff = OFF;
    // every draw, charged to its owner
    const R = L.renderer, rbd = R.renderBufferDirect;
    window.__own = null;
    R.renderBufferDirect = function (cam, sc, geo, mat, obj, grp) {
      if (window.__own) {
        let o = obj, f = null, top = obj;
        while (o && !f) { if (o.__own && o.__own !== "?") f = o.__own; top = o; o = o.parent; }
        while (top.parent && top.parent !== L.scene) top = top.parent;
        const shadow = cam !== L.camera, key = (f || "?") + (shadow ? " [shadow]" : "");
        const e = window.__own[key] || (window.__own[key] = { calls: 0, tris: 0 });
        e.calls++;
        if (window.__detail && (f || "?") === window.__detail) {
          const chain = []; for (let q = obj; q && q !== L.scene; q = q.parent) chain.push(q.name || q.type);
          const dk = (shadow ? "S " : "") + chain.slice(-3).reverse().join("/") + " | " + geo.type + " " + mat.type + " #" + (mat.color ? mat.color.getHexString() : "") + (mat.map ? " map" : "") + (mat.transparent ? " tr" : "") + (obj.isInstancedMesh ? " inst" + obj.count : "") + (obj.frustumCulled ? "" : " nocull") + (obj.castShadow ? " cast" : "") + (obj.matrixAutoUpdate ? "" : " frozen");
          const d = window.__detailOut || (window.__detailOut = {}); d[dk] = (d[dk] || 0) + 1;
        }
        const n = geo.index ? geo.index.count : geo.attributes.position ? geo.attributes.position.count : 0;
        e.tris += Math.round((obj.isInstancedMesh ? obj.count : 1) * n / 3);
      }
      return rbd.apply(this, arguments);
    };
    window.__benchRun = (sec) => {   // the bench's own path, to `sec` seconds (bench.js BENCH.path, benchInput)
      const st = L.state, T = L.TUNE, P = { pull: 1, climb: 0.5, levelAt: 8, level: 0.1 };
      L.api.setVehicle("prop"); L.api.clearStick(); L.api.setThrottle(false); L.api.spawnAt(0, 0);
      L.noRender = true;
      for (let f = 0; f < sec * 60; f++) {
        const t = f / 60;
        L.api.setThrottle(true);
        if (st.phase === "TAXI" || st.phase === "ROLL") { if (st.speed >= T.rotateSpeed) L.api.setStick(0, P.pull); else L.api.clearStick(); }
        else L.api.setStick(0, t < P.levelAt ? P.climb : P.level);
        window.__pump(1);
      }
      L.noRender = false;
    };
    window.__measure = () => {
      const info = R.info, was = info.autoReset;
      // (v263) perf.js's wins settle over renders: the same hook without the drawing, then everything that can be, is
      if (typeof PERF !== "undefined") {
        if (window.__perfOff) for (const w of PERF.wins) w.set(false);
        else { PERF.flush(); for (let i = 0; i < L.TUNE.perf.stableFrames + 5; i++) { L.scene.updateMatrixWorld(); L.scene.onBeforeRender(R, L.scene, L.camera); } PERF.flush(); }
      }
      window.__pump(2);
      info.autoReset = false; info.reset(); window.__own = {};
      window.__pump(1);
      const own = window.__own; window.__own = null;
      const out = { calls: info.render.calls, tris: info.render.triangles, own, scene: {} };
      info.autoReset = was;
      let objs = 0, meshes = 0, vis = 0, auto = 0, noCull = 0, cast = 0;
      const walk = (o, v) => {
        objs++; v = v && o.visible;
        if (o.matrixAutoUpdate) auto++;
        if (o.isMesh || o.isPoints || o.isLine || o.isSprite) { meshes++; if (v) { vis++; if (!o.frustumCulled) noCull++; if (o.castShadow) cast++; } }
        for (const c of o.children) walk(c, v);
      };
      walk(L.scene, true);
      out.perf = typeof PERF !== "undefined" ? PERF.stats() : null;
      out.scene = { objects: objs, drawables: meshes, visible: vis, matrixAutoUpdate: auto, visibleNotCulled: noCull, visibleCasters: cast,
        geometries: info.memory.geometries, textures: info.memory.textures, programs: info.programs ? info.programs.length : null };
      return out;
    };
  }, args.includes("--wins=off"));
  const cdp = wantCpu ? await ctx.newCDPSession(page) : null;
  if (cdp) { await cdp.send("Profiler.enable"); await cdp.send("Profiler.setSamplingInterval", { interval: 200 }); }
  const result = { root, gl: process.env.HARNESS_GL || "swiftshader", places: {} };
  if (shots) fs.mkdirSync(shots, { recursive: true });
  let n = 0;
  for (const [name, setup] of Object.entries(PLACES)) {
    n++;
    if (only && !name.includes(only)) continue;
    if (detail) await page.evaluate(d => { window.__detail = d; window.__detailOut = {}; }, detail);
    if (typeof setup === "string") await page.evaluate(s => window.__benchRun(s), +setup.split(":")[1]);
    else await page.evaluate(src => { const L = window.__lp; L.api.clearStick(); L.api.setThrottle(false); L.state.sky = 0; (new Function(src))(); L.noRender = true; window.__pump(150); L.noRender = false; }, "(" + setup.toString() + ")()");
    const m = await page.evaluate(() => window.__measure());
    if (shots) await page.screenshot({ path: path.join(shots, `place-${n}.png`) });
    if (cdp) {
      // hands-off frames at the place (he coasts on from it): the split by the wall clock, then the same frames profiled
      m.wall = await page.evaluate(() => {
        const L = window.__lp, N = 300;
        let u = 0, r = 0;
        for (let i = 0; i < N; i++) {
          const a = performance.now(); L.update(1 / 60); const b = performance.now(); L.renderer.render(L.scene, L.camera); const c = performance.now();
          u += b - a; r += c - b;
        }
        L.renderer.getContext().finish();
        return { updateMs: +(u / N).toFixed(3), renderMs: +(r / N).toFixed(3) };
      });
      // "frame done": update + render + the GPU finishing the frame (a 1-pixel readPixels after every draw, as the bench
      // page does), with the wins on and, where the build has them, off -- the same frames, the same place
      m.done = await page.evaluate(() => {
        const L = window.__lp, gl = L.renderer.getContext(), px = new Uint8Array(4), N = 200;
        const run = () => { const t0 = performance.now(); for (let i = 0; i < N; i++) { L.update(1 / 60); L.renderer.render(L.scene, L.camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } return +((performance.now() - t0) / N).toFixed(3); };
        const out = { on: run() };
        if (typeof PERF !== "undefined" && !window.__perfOff) {
          for (const w of PERF.wins) w.set(false);
          out.off = run();
          for (const w of PERF.wins) w.set(true);
          out.on2 = run();
        }
        return out;
      });
      await cdp.send("Profiler.start");
      await page.evaluate(() => { const L = window.__lp; for (let i = 0; i < 300; i++) { L.update(1 / 60); L.renderer.render(L.scene, L.camera); } });
      const { profile } = await cdp.send("Profiler.stop");
      const dt = profile.timeDeltas, self = new Map();
      profile.samples.forEach((id, i) => self.set(id, (self.get(id) || 0) + (dt[i] || 0)));
      const byFile = {}, byFn = {};
      for (const nd of profile.nodes) {
        const us = self.get(nd.id) || 0; if (!us) continue;
        const cf = nd.callFrame, file = cf.url ? cf.url.replace(/^.*\//, "").replace(/\?.*$/, "") : `(${cf.functionName || "native"})`;
        byFile[file] = (byFile[file] || 0) + us;
        const fn = `${file}:${cf.functionName || "(anon)"}:${cf.lineNumber + 1}${file === "three.min.js" ? ":" + cf.columnNumber : ""}`;
        byFn[fn] = (byFn[fn] || 0) + us;
      }
      const top = (o, k) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, k).map(([f, us]) => [f, +(us / 1000 / 300).toFixed(3)]);
      m.cpu = { perFrameMsByFile: top(byFile, 18), perFrameMsByFn: top(byFn, 30) };
    }
    if (detail) { const d = await page.evaluate(() => window.__detailOut); console.log(`\n-- ${name}: ${detail}'s draws by kind\n` + Object.entries(d).sort((a, b) => b[1] - a[1]).map(([k, v]) => `   ${v}  ${k}`).join("\n")); }
    result.places[name] = m;
    const own = Object.entries(m.own).sort((a, b) => b[1].calls - a[1].calls);
    console.log(`\n== ${name}: ${m.calls} draws, ${Math.round(m.tris / 1000)}k tris; scene ${m.scene.objects} objects, ${m.scene.visible} visible drawables, ${m.scene.matrixAutoUpdate} matrixAutoUpdate, ${m.scene.visibleNotCulled} visible not culled, ${m.scene.visibleCasters} visible casters${m.perf ? `; perf ${m.perf.batches} batches of ${m.perf.sources}` : ""}`);
    console.log("   " + own.map(([k, v]) => `${k} ${v.calls}`).join(" | "));
    if (m.done) console.log(`   frame done (update + render + GPU finish): ${m.done.on} ms${m.done.off !== undefined ? `; the wins off ${m.done.off} ms; on again ${m.done.on2} ms` : ""}`);
    if (m.wall) console.log(`   wall: update ${m.wall.updateMs} ms, render ${m.wall.renderMs} ms per frame (this Mac, ${result.gl})`);
    if (m.cpu) { console.log("   by file: " + m.cpu.perFrameMsByFile.slice(0, 10).map(([f, ms]) => `${f} ${ms}`).join(" | ")); console.log("   top fns: " + m.cpu.perFrameMsByFn.slice(0, 14).map(([f, ms]) => `${f} ${ms}`).join(" | ")); }
  }
  if (errors.length) console.log("ERRORS " + errors.slice(0, 5).join(" ; "));
  if (outFile) { fs.mkdirSync(path.dirname(path.resolve(outFile)), { recursive: true }); fs.writeFileSync(outFile, JSON.stringify(result, null, 1)); }
  await browser.close(); srv.close();
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
