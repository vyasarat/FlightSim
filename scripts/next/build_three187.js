"use strict";
// THE NEW ENGINE AS ONE CLASSIC FILE (v262). Builds cockpit/three187.js: three.js r187 (the vendored modules under
// cockpit/look/vendor/three/, unchanged on disk), its GLTFLoader, and the r128 shim (three187_shim.js), bundled and
// minified into one classic script that defines the global THREE the game's scripts expect -- what three.min.js and
// GLTFLoader.js define today. No module script, no import map: cockpit/index.html's engine switch loads it in the
// place of three.min.js (the WORKING RULES there).
//
//   node scripts/next/build_three187.js            build and write cockpit/three187.js
//   node scripts/next/build_three187.js --check    rebuild in memory and compare with the committed file, byte for byte
//
// THE BUNDLER is esbuild, at BUILD time only, pinned (ESBUILD below): the same inputs and the same esbuild give the
// same bytes. It is looked for in NODE_PATH, then in npm's npx cache (~/.npm/_npx), and fetched by `npx` if neither
// has that version (the one step that needs the network; nothing of the project goes out, it is a public package).
//
// PATCHES are made to the vendored source in memory, at build time, each an exact string that must be found exactly
// once (a new three release that moves it stops the build):
//   uuid   MathUtils.generateUUID drew four numbers from Math.random for every object, material, geometry and texture.
//          Math.random is the stream the GAME shares (traffic, spawns, events): on r128 one mesh more anywhere moved
//          every seeded check after it. Here the engine has a generator of its own (xorshift128, fixed seed: ids need to
//          differ from each other, not from run to run), so it draws NOTHING from Math.random. RANDOM_LEFT counts the
//          Math.random calls that stay, all in helpers a caller asks for (randFloat, Vector3.random...): the caller's
//          draws, as on r128. The build stops if a file's count is not the one written here.
//   onepass  r148+ draws a transparent, double-sided mesh TWICE (back faces, then front) unless its material says
//          forceSinglePass; r128 drew it once. Twice is more draw calls (frame_budget_checks' cap on the mission's own
//          things: 60 against 58) and a different blend where the two sides overlap. The default is r128's: once.
//
// THE GATE (scripts/gate.js, rule "engine") calls checkFast(): the header of the committed file names a hash of every
// input (the vendored files, the shim, the entry, this script, the esbuild version) and a hash of its own body; both
// must match what is on disk. That is milliseconds and needs no bundler; --check is the whole rebuild.
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const ROOT = path.resolve(__dirname, "..", "..");
const ESBUILD = "0.28.1";
const TARGET = ["safari15"];   // r187 needs WebGL2, which iPad Safari has from 15: syntax newer than that is lowered
const OUT = "cockpit/three187.js";
const VENDOR = "cockpit/look/vendor/three";
const INPUTS = [
  VENDOR + "/three.core.js", VENDOR + "/three.module.js", VENDOR + "/addons/loaders/GLTFLoader.js",
  VENDOR + "/addons/utils/BufferGeometryUtils.js", VENDOR + "/addons/utils/SkeletonUtils.js", VENDOR + "/LICENSE",
  "scripts/next/three187_shim.js", "scripts/next/three187_entry.js", "scripts/next/build_three187.js",
];
const PATCHES = [
  { file: VENDOR + "/three.core.js", why: "uuid",
    from: "\tconst d0 = Math.random() * 0xffffffff | 0;\n\tconst d1 = Math.random() * 0xffffffff | 0;\n\tconst d2 = Math.random() * 0xffffffff | 0;\n\tconst d3 = Math.random() * 0xffffffff | 0;\n",
    to: "\tconst d0 = _lpEngineRandom32();\n\tconst d1 = _lpEngineRandom32();\n\tconst d2 = _lpEngineRandom32();\n\tconst d3 = _lpEngineRandom32();\n",
    // the engine's own stream: xorshift128 (Marsaglia), period 2^128 - 1, so no two ids repeat
    append: "\nlet _lpX = 0x2F6E2B1 | 0, _lpY = 0x9E3779B9 | 0, _lpZ = 0x243F6A88 | 0, _lpW = 0xB7E15162 | 0;\nfunction _lpEngineRandom32() {\n\tconst t = _lpX ^ ( _lpX << 11 );\n\t_lpX = _lpY; _lpY = _lpZ; _lpZ = _lpW;\n\t_lpW = ( _lpW ^ ( _lpW >>> 19 ) ^ t ^ ( t >>> 8 ) ) | 0;\n\treturn _lpW;\n}\n" },
  { file: VENDOR + "/three.core.js", why: "onepass",
    from: "\t\tthis.forceSinglePass = false;\n", to: "\t\tthis.forceSinglePass = true;\n" },
];
// Math.random calls left in each file after the patches (the helpers a caller asks for)
const RANDOM_LEFT = { "three.core.js": 17, "three.module.js": 0, "GLTFLoader.js": 0, "BufferGeometryUtils.js": 0, "SkeletonUtils.js": 0 };

const sha = s => crypto.createHash("sha256").update(s).digest("hex");
const read = (f, root = ROOT) => fs.readFileSync(path.join(root, f), "utf8");
function inputsHash(root = ROOT) {
  const h = crypto.createHash("sha256");
  h.update("esbuild " + ESBUILD + "\0" + TARGET.join() + "\0");
  for (const f of INPUTS) h.update(f + "\0" + read(f, root) + "\0");
  return h.digest("hex");
}
const BODY_MARK = "/* three187: the body starts here */\n";
function header(root, body) {
  const lic = read(VENDOR + "/LICENSE", root).trim().split("\n").map(l => " * " + l).join("\n").replace(/[ \t]+$/gm, "");
  return `/**
 * cockpit/three187.js -- three.js r187 (three@0.187.0) and its GLTFLoader behind Little Pilot's r128 shim: one classic
 * script that defines the global THREE (with THREE.GLTFLoader), in the place of three.min.js and GLTFLoader.js.
 * A BUILT FILE, never edited by hand: node scripts/next/build_three187.js   (esbuild ${ESBUILD}; --check rebuilds and compares)
 * Its sources: cockpit/look/vendor/three/ (unchanged from npm), scripts/next/three187_shim.js, three187_entry.js.
 * inputs sha256 ${inputsHash(root)}
 * body sha256 ${sha(body)}
 *
 * @license
 * three.js: SPDX-License-Identifier: MIT
${lic}
 */
${BODY_MARK}`;
}

function findEsbuild() {
  const ok = dir => { try { return JSON.parse(fs.readFileSync(path.join(dir, "package.json"), "utf8")).version === ESBUILD ? dir : null; } catch (e) { return null; } };
  const cands = [];
  try { cands.push(path.dirname(require.resolve("esbuild/package.json"))); } catch (e) {}
  const npx = path.join(require("os").homedir(), ".npm", "_npx");
  const scan = () => { try { for (const d of fs.readdirSync(npx).sort()) cands.push(path.join(npx, d, "node_modules", "esbuild")); } catch (e) {} };
  scan();
  let dir = cands.map(ok).find(Boolean);
  if (!dir) {
    console.error(`esbuild ${ESBUILD} is not on this machine: fetching it with npx (the one step that needs the network)`);
    require("child_process").execFileSync("npx", ["--yes", "esbuild@" + ESBUILD, "--version"], { stdio: "inherit" });
    cands.length = 0; scan(); dir = cands.map(ok).find(Boolean);
  }
  if (!dir) throw new Error(`esbuild ${ESBUILD} not found (NODE_PATH, ~/.npm/_npx) and npx could not fetch it`);
  return require(dir);
}

function build(root = ROOT) {
  const esbuild = findEsbuild();
  const abs = f => path.join(root, f);
  const patched = new Map();
  for (const p of PATCHES) {
    let src = patched.get(p.file) || read(p.file, root);
    if (src.split(p.from).length !== 2) throw new Error(`patch "${p.why}": its text is in ${p.file} ${src.split(p.from).length - 1} times, not once`);
    src = src.replace(p.from, () => p.to) + (p.append || "");
    patched.set(p.file, src);
  }
  for (const f of INPUTS) {
    const base = path.basename(f);
    if (!(base in RANDOM_LEFT)) continue;
    const n = ((patched.get(f) || read(f, root)).match(/Math\s*\.\s*random/g) || []).length;
    if (n !== RANDOM_LEFT[base]) throw new Error(`${f} calls Math.random ${n} times after the patches, not ${RANDOM_LEFT[base]}: read each new one (is it the engine's own draw? then it wants a patch) and set RANDOM_LEFT`);
  }
  const plugin = { name: "lp-three187", setup(b) {
    b.onResolve({ filter: /^three$/ }, () => ({ path: abs(VENDOR + "/three.module.js") }));
    b.onResolve({ filter: /^three\/addons\// }, a => ({ path: abs(VENDOR + "/addons/" + a.path.slice("three/addons/".length)) }));
    b.onLoad({ filter: /\.js$/ }, a => { const rel = path.relative(root, a.path).split(path.sep).join("/"); return patched.has(rel) ? { contents: patched.get(rel), loader: "js" } : null; });
  } };
  return esbuild.build({
    entryPoints: [abs("scripts/next/three187_entry.js")], bundle: true, format: "iife", minify: true, target: TARGET,
    legalComments: "none", charset: "ascii", write: false, plugins: [plugin], logLevel: "warning", absWorkingDir: root,
  }).then(res => {
    const body = res.outputFiles[0].text;
    if (/\bimport\s*\(|\bimport\.meta\b/.test(body)) throw new Error("the bundle still holds a dynamic import or import.meta: it would not run as a classic script");
    return header(root, body) + body;
  });
}

// milliseconds, no bundler: the committed file's header against the inputs and against its own body
function checkFast(root = ROOT) {
  const out = [];
  let txt;
  try { txt = read(OUT, root); } catch (e) { return [`${OUT} is missing: node scripts/next/build_three187.js`]; }
  const at = txt.indexOf(BODY_MARK);
  if (at < 0) return [`${OUT} has no body mark: it was not written by scripts/next/build_three187.js`];
  const head = txt.slice(0, at), body = txt.slice(at + BODY_MARK.length);
  const inH = (head.match(/inputs sha256 ([0-9a-f]{64})/) || [])[1], bodyH = (head.match(/body sha256 ([0-9a-f]{64})/) || [])[1];
  if (inH !== inputsHash(root)) out.push(`${OUT} was built from other inputs than are on disk (the vendored three, three187_shim.js, three187_entry.js, build_three187.js or its esbuild version changed): node scripts/next/build_three187.js`);
  if (bodyH !== sha(body)) out.push(`${OUT} has been edited by hand (its body is not the one its header names): node scripts/next/build_three187.js`);
  return out;
}

if (require.main === module) {
  const check = process.argv.includes("--check");
  build().then(txt => {
    const file = path.join(ROOT, OUT);
    if (check) {
      const fast = checkFast();
      const same = fs.existsSync(file) && fs.readFileSync(file, "utf8") === txt;
      for (const p of fast) console.log("FAIL " + p);
      console.log(same ? `SAME: ${OUT} is what these inputs build (${txt.length} bytes)` : `DIFFERENT: ${OUT} is not what these inputs build -- run node scripts/next/build_three187.js`);
      process.exit(same && !fast.length ? 0 : 1);
    }
    fs.writeFileSync(file, txt);
    const gz = require("zlib").gzipSync(txt, { level: 9 }).length;
    console.log(`${OUT}: ${txt.length} bytes, ${gz} gzipped (esbuild ${ESBUILD})`);
  }).catch(e => { console.error(String(e && e.message || e)); process.exit(1); });
}
module.exports = { build, checkFast, inputsHash, OUT, INPUTS, ESBUILD };
