"use strict";
// (SPEED, C2) Compares the per-frame traces two noisy-finger runs kept, frame for frame: the in-page touches against
// real CDP touches (both waiting, each frame, for the page to have seen them), or a path against itself.
//
//   node scripts/finger_prove.js titan <tagA> <tagB>         evidence/speed/titan-trace-<tag>.json (TN_TRACE=<tag>)
//   node scripts/finger_prove.js track <tagA> <tagB> <seeds>  evidence/speed/track-trace-<tag>-<seed>.txt (TRACK_TRACE=<tag>)
//
// The runs themselves: evidence/speed/finger_prove.sh (titan_checks' noisyFinger through run_module RUN_EXPORT, and
// track_checks' noisy CLI with --input=). Exit 0 only if every row/seed is the same on every frame.
const fs = require("fs"), path = require("path");
const DIR = path.resolve(__dirname, "..", "evidence", "speed");
function cmp(a, b) {
  const n = Math.max(a.length, b.length);
  for (let i = 0; i < n; i++) if (a[i] !== b[i]) return { same: false, frames: n, first: i, a: a[i], b: b[i] };
  return { same: true, frames: n };
}
const [kind, A, B, seedsArg] = process.argv.slice(2);
let bad = 0;
if (kind === "titan") {
  const read = t => JSON.parse(fs.readFileSync(path.join(DIR, `titan-trace-${t}.json`), "utf8"));
  const ra = read(A), rb = read(B), key = r => JSON.stringify(r.R);
  const mb = new Map(rb.map(r => [key(r), r]));
  for (const r of ra) {
    const o = mb.get(key(r));
    if (!o) { bad++; console.log(`MISSING in ${B}: ${key(r)}`); continue; }
    const c = cmp(r.trace, o.trace);
    if (!c.same) bad++;
    console.log(`${c.same ? "SAME" : "DIFF"} ${r.R.sc}/${r.R.kind}/${r.R.intent} seed ${r.R.seed} ${r.R.scr} ${r.R.view} (${r.input} vs ${o.input}): ${c.frames} frames` +
      (c.same ? "" : `, first at frame ${c.first}: ${c.a} | ${c.b}`));
  }
  if (ra.length !== rb.length) { bad++; console.log(`row counts differ: ${ra.length} vs ${rb.length}`); }
  console.log(`titan ${A} vs ${B}: ${ra.length - bad}/${ra.length} rows the same every frame`);
} else if (kind === "track") {
  for (const seed of (seedsArg || "1").split(",")) {
    const read = t => fs.readFileSync(path.join(DIR, `track-trace-${t}-${seed}.txt`), "utf8").split("\n");
    const c = cmp(read(A), read(B));
    if (!c.same) bad++;
    console.log(`${c.same ? "SAME" : "DIFF"} track seed ${seed} ${A} vs ${B}: ${c.frames - 1} frames` + (c.same ? "" : `, first at frame ${c.first}: ${c.a} | ${c.b}`));
  }
} else { console.log("usage: finger_prove.js titan|track <tagA> <tagB> [seeds]"); process.exit(2); }
process.exit(bad ? 1 : 0);
