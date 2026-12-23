"use strict";
// (v275) A rescue's recorded lines put in the game: node scripts/voice_install.js <act>
// Run after `ELEVENLABS_API_KEY=... python3 scripts/voice_record.py --acts <act>` (VOICE.md), which leaves them in
// reference/voice-<act>/. It copies each line of VOICE.md's `### act <act>` to cockpit/audio/voice/<act>/, lists them in
// sw.js ASSETS and takes `unrecorded` out of voice.js's table. Nothing is changed if any line's file is missing.
// Then bump CACHE_NAME and run scripts/voice_checks.js.
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "..");
const act = process.argv[2], die = (m) => { console.error("voice_install: " + m); process.exit(1); };
if (!/^\w+$/.test(act || "")) die("which act?");
const ids = []; let on = false;
for (const ln of fs.readFileSync(path.join(ROOT, "VOICE.md"), "utf8").split("\n")) { if (/^#/.test(ln)) on = ln === `### act ${act}`; const m = on && ln.match(/^- (\w+): "/); if (m) ids.push(m[1]); }
if (!ids.length) die(`no \`### act ${act}\` in VOICE.md`);
const from = path.join(ROOT, "reference", "voice-" + act), to = path.join(ROOT, "cockpit/audio/voice", act), missing = ids.filter(i => !fs.existsSync(path.join(from, i + ".mp3")));
if (missing.length) die(`not in ${from}: ${missing.join(", ")}`);
const vp = path.join(ROOT, "cockpit/js/voice.js"), sp = path.join(ROOT, "cockpit/sw.js"), v = fs.readFileSync(vp, "utf8"), s = fs.readFileSync(sp, "utf8");
const row = new RegExp(`(  ${act}: \\{[^\\n]*), unrecorded: true`), anchor = '  "./audio/voice/jetride/celebrate.mp3",\n';
if (!s.includes(anchor)) die("sw.js ASSETS has no jetride lines to go after");
fs.mkdirSync(to, { recursive: true });
for (const i of ids) fs.copyFileSync(path.join(from, i + ".mp3"), path.join(to, i + ".mp3"));
const add = ids.map(i => `  "./audio/voice/${act}/${i}.mp3",\n`).filter(l => !s.includes(l)).join("");
fs.writeFileSync(sp, s.replace(anchor, anchor + add)); fs.writeFileSync(vp, v.replace(row, "$1"));
console.log(`${ids.length} lines in cockpit/audio/voice/${act}/; bump CACHE_NAME, then node scripts/run_module.js voice_checks`);
