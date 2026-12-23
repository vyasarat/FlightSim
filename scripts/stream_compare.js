"use strict";
// THE PAGE'S RANDOM STREAM, TWO BUILDS SIDE BY SIDE (v198). The harness seeds Math.random, and
// three.js draws four for every object it makes: build one object more anywhere -- or run a lazy
// builder (ltBuild, an index) over something added since load -- and every seeded check after it
// sees different traffic, spawns and events, a world away. v198 leaked twice that way (London's
// grid got lazily-built signals; a full corridor re-index moved New York's scenery), found only
// by chasing a baseline number. This counts the draws through load and through a few spawns:
//
//   node scripts/stream_compare.js <rootA> <rootB>     (a root holds cockpit/; e.g. a worktree of main)
//
// Identical counts: the change left the stream alone. Different: find the caller (PROFILE=1).
// The load itself is a little noisy (a callback's order on the clock: v197's own load read 38618 and
// 38620; a later spawn moves with it), so each build runs up to three times and any exact match is SAME.
//
// TWO ENGINES (v262): --engines=old,new (side A's, side B's; `old` is r128, `new` is r187 through the page's own
// switch, ?engine=) compares THE GAME'S OWN DRAWS. r128 draws four numbers for every object it makes (its uuids) from
// the same Math.random as the game; r187 as built here (cockpit/three187.js) has a generator of its own and draws
// none. So a raw count can never match across engines, and the numbers the game is dealt differ too. To make it
// fair, on BOTH sides a draw whose caller is the engine's file (three.min.js, GLTFLoader.js, three187.js) is served
// from a second seeded generator and not counted: each side's game then sees the same numbers in the same order as
// long as it asks the same questions, and the counts are the game's alone. SAME then means the game drew exactly as
// often, at load and through the spawns, on both engines. This mode writes NO receipt (the gate's receipt is the
// plain comparison: the default page, engine draws and all), and it leaves the default page's stream as it is.
const path = require("path");
const { launch, serve } = require("./art_rig.js");
// (2026-12-13) one browser job at a time: run as a script, it takes the test lock (gate.js only reads streamHash)
if (require.main === module) require("./testlock.js").acquire("stream_compare " + process.argv.slice(2).join(" "));

// (SPEED) STREAM_GL_A / STREAM_GL_B (swiftshader|metal, default swiftshader): the GL each side's Chrome runs on, so the
// same tree can be compared against itself across backends (the stream must not depend on the GL)
// (v280) STREAM_HOLD=1: on BOTH sides the bodies, the cities and the atlas (*.glb, *.webp) are handed over only once the
// game stands. Each of their objects draws from the page's stream when it lands, so in a build that lets them land between
// two of its files (every one before v280) the world's own numbers hang on how quick the network was; v280 takes them in
// after the world. Held, the two sides are compared draw for draw on what the GAME does. The receipt says it was held.
const HOLD = process.env.STREAM_HOLD === "1";
async function count(root, port, gl, engine, query) {
  const srv = serve(path.resolve(root), port), browser = await launch(gl || "swiftshader");
  const pg = await browser.newPage({ viewport: { width: 1024, height: 768 } });
  await pg.addInitScript((gameOnly) => {
    let seed = 0x2F6E2B1; window.__draws = 0; window.__engineDraws = 0;
    Math.random = () => { window.__draws++; seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    if (gameOnly) {
      let seedE = 0x51ED270B; window.__streamDepth = 2;
      const game = Math.random, NL = String.fromCharCode(10), ENGINE = /\/(three\.min|GLTFLoader|three187)\.js/;
      Math.random = function () {
        if (ENGINE.test(new Error().stack.split(NL)[window.__streamDepth] || "")) { window.__engineDraws++; seedE = (seedE * 1664525 + 1013904223) >>> 0; return seedE / 4294967296; }
        return game();
      };
    }
    window.__rafQueue = []; window.__simTime = 0;
    window.requestAnimationFrame = cb => { window.__rafQueue.push(cb); return window.__rafQueue.length; };
  }, !!engine);
  { const qs = [engine ? "engine=" + engine : "", query || ""].filter(Boolean).join("&");   // (v266) STREAM_Q_A / STREAM_Q_B: a query for that side (look=old: the game as it was before the dusk went live)
    const url = `http://127.0.0.1:${port}/cockpit/index.html${qs ? "?" + qs : ""}`;
    if (HOLD) {
      let go; const stands = new Promise(r => { go = r; });
      await pg.route(/\.(glb|webp)(\?|$)/, async rt => { await stands; await rt.continue(); });
      await pg.goto(url, { waitUntil: "commit" });
      await pg.waitForFunction(() => window.__lp && window.__lp.state, null, { timeout: 120000, polling: 100 });
      go();
      await pg.waitForFunction(() => window.__lp.artReady() && Object.values(modelState).every(s => s !== "loading"), null, { timeout: 120000, polling: 100 });
    } else await pg.goto(url); }
  await pg.waitForFunction(() => window.__lp && window.__lp.state && (!window.__lp.artReady || window.__lp.artReady()), null, { timeout: 120000 });
  await pg.waitForFunction(() => typeof cities === "undefined" || Object.values(cities).every(c => c.ready || c.failed), null, { timeout: 120000 });
  const out = await pg.evaluate((profile) => {
    const L = window.__lp, o = { load: window.__draws, after: [] }, by = {};
    if (window.__engineDraws) o.engine = window.__engineDraws;
    o.rev = THREE.REVISION;
    L.noRender = true; L.api.skipScreens();
    if (profile) { const R0 = Math.random; if (window.__streamDepth) window.__streamDepth++; Math.random = function () { const k = new Error().stack.split(String.fromCharCode(10)).slice(2, 5).map(l => (l.match(/at (\S+)/) || [])[1]).join("<"); by[k] = (by[k] || 0) + 1; return R0(); }; }
    for (const [v, at] of [["prop", 0], ["car", 0], ["corvette", 1], ["helicopter", 1]]) {
      L.api.setVehicle(v); L.api.spawnAt(at, 0);
      for (let i = 0; i < 120; i++) L.update(1 / 60);
      o.after.push(v + ":" + window.__draws);
    }
    if (profile) o.by = Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 12);
    return o;
  }, !!process.env.PROFILE);
  await browser.close(); srv.close();
  return out;
}

if (require.main === module) {
  (async () => {
    const [a, b] = process.argv.slice(2).filter(x => !x.startsWith("--"));
    const engArg = (process.argv.find(x => x.startsWith("--engines=")) || "").slice(10);
    const eng = engArg ? engArg.split(",") : null;
    if (eng && (eng.length !== 2 || eng.some(e => e !== "old" && e !== "new"))) { console.error("--engines=old,new (side A's, side B's; each old or new)"); process.exit(2); }
    const WANT = { old: "128", new: "187" };
    const As = [], Bs = [], key = o => o.load + "|" + o.after.join();
    let same = false;
    for (let i = 0; i < 3 && !same; i++) {
      const A = await count(a, 8211 + 2 * i, process.env.STREAM_GL_A, eng && eng[0], process.env.STREAM_Q_A), B = await count(b, 8212 + 2 * i, process.env.STREAM_GL_B, eng && eng[1], process.env.STREAM_Q_B);
      if (eng && (A.rev !== WANT[eng[0]] || B.rev !== WANT[eng[1]])) { console.error(`--engines=${engArg}: the pages run r${A.rev} and r${B.rev}`); process.exit(2); }
      As.push(A); Bs.push(B);
      console.log("A", JSON.stringify(A)); console.log("B", JSON.stringify(B));
      same = As.some(x => Bs.some(y => key(x) === key(y)));
    }
    if (eng) {
      console.log(same ? `SAME: the game draws the same on both engines (A ${eng[0]}, B ${eng[1]}; the engines' own draws apart)` : `DIFFERENT: the game's own draws differ between the engines (A ${eng[0]}, B ${eng[1]}; PROFILE=1 names the callers)`);
      process.exit(same ? 0 : 1);   // (no receipt: the gate's is the plain comparison)
    }
    console.log(same ? "SAME: the stream is untouched" : "DIFFERENT: something draws from the page's stream that did not before (PROFILE=1 names the callers)");
    // (v201 retro) the receipt the gate asks for: the B side's game files as they stand, and the verdict.
    // A change that MEANS to move the stream says why: DELIBERATE="<reason>" writes a receipt for it.
    const deliberate = process.env.DELIBERATE || "";
    if (same || deliberate) {
      const fs = require("fs"), root = path.resolve(b);
      fs.mkdirSync(path.join(root, "evidence"), { recursive: true });
      fs.writeFileSync(path.join(root, "evidence", "stream-compare.json"), JSON.stringify({ hash: streamHash(f => { try { return fs.readFileSync(path.join(root, f), "utf8"); } catch (e) { return null; } }, root), same, deliberate, held: HOLD, at: new Date().toISOString() }, null, 1));
    }
    process.exit(same ? 0 : 1);
  })();
}
// what the comparison is a receipt for: every game script and the page, as they are on disk
function streamHash(read, root) {
  const fs = require("fs"), crypto = require("crypto"), h = crypto.createHash("sha256");
  const files = fs.readdirSync(path.join(root || path.resolve(__dirname, ".."), "cockpit", "js")).filter(f => f.endsWith(".js")).sort().map(f => "cockpit/js/" + f).concat(["cockpit/index.html"]);
  for (const f of files) h.update(f + "\0" + (read(f) || "") + "\0");
  return h.digest("hex").slice(0, 16);
}
module.exports = { count, streamHash };
