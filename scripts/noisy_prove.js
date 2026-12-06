"use strict";
// THE NOISY DRIVE, PACED AGAINST UNPACED (the SPEED brief, item 3). One seed of noisy_drive.js's hand, driven by real
// CDP touch events on a fresh page per run, in each way asked for, with the per-frame trace on (NOISY_FRAMES: what the
// game READ of the finger each frame -- touching, ctrlBank, ctrlPitch, startX, startY -- and where he went: x, y, z,
// heading, speed, bangs). Prints, per run, the wall clock and a hash of the whole trace, and the first frame where a
// run differs from the first one. Not a harness module.
//
//   node scripts/noisy_prove.js <seeds=1,2,3> <seconds=300> [modes=paced-sync,unpaced-sync]
//     a mode is paced|unpaced, sync|nosync (nosync: the old send-and-step, no wait for the touch to arrive), and an
//     optional -page (the touches as DOM events in the page, noisy_drive's input "page"; else real CDP touches)
//   HARNESS_GL=metal runs it on the GPU (harness_gl.js). Traces go to evidence/noisy/prove-<seed>-<mode>-<k>.txt
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const { launch, openGame, serve } = require("./art_rig.js");
const { drive } = require("./noisy_drive.js");

(async () => {
  const [seedsArg, secsArg, modesArg] = process.argv.slice(2);
  const seeds = (seedsArg || "1,2,3").split(",").map(Number), secs = +(secsArg || 300);
  const modes = (modesArg || "paced-sync,unpaced-sync").split(",");
  const gl = require("./harness_gl.js").glFor("noisy_drive");
  const port = +(process.env.PORT || 8197), srv = serve(path.resolve(__dirname, ".."), port), browser = await launch(gl);
  const out = path.resolve(__dirname, "..", "evidence", "noisy");
  fs.mkdirSync(out, { recursive: true });
  const rows = [];
  for (const seed of seeds) {
    const runs = [];
    for (let k = 0; k < modes.length; k++) {
      const mode = modes[k], paced = mode.startsWith("paced"), sync = !mode.includes("nosync"), input = mode.endsWith("-page") ? "page" : "cdp";
      const errors = [];
      const page = await openGame(browser, port, { width: 820, height: 1180, errors });
      const t0 = Date.now();
      const r = await drive(page, { seconds: secs, seed, paced, sync, input, frames: true });
      const wall = (Date.now() - t0) / 1000;
      const file = path.join(out, `prove-${seed}-${mode}-${k}.txt`);
      fs.writeFileSync(file, r.trace.join("\n") + "\n");
      fs.writeFileSync(file.replace(/\.txt$/, ".log.json"), JSON.stringify(r.log.map(({ real, realSeconds, lateFrames, ...e }) => e), null, 0).replace(/\},\{/g, "},\n{"));
      const hash = crypto.createHash("sha1").update(r.trace.join("\n")).digest("hex").slice(0, 12);
      // the summary without its real-clock fields (realSeconds, lateFrames), which say how it was paced, not what he did
      const { realSeconds, lateFrames, ...what } = r.summary;
      const log = r.log.map(({ real, realSeconds, lateFrames, ...e }) => e);   // (the real clock: how, not what)
      runs.push({ mode, wall, hash, trace: r.trace, what: JSON.stringify(what), logHash: crypto.createHash("sha1").update(JSON.stringify(log)).digest("hex").slice(0, 12), pace: r.pace, errors: errors.length });
      console.log(`seed ${seed} ${mode.padEnd(13)} ${wall.toFixed(1).padStart(6)} s wall  frames ${r.trace.length}  trace ${hash}  log ${runs[runs.length - 1].logHash}  waits ${r.pace.inputWaits} timeouts ${r.pace.inputTimeouts}  errors ${errors.length}  ${JSON.stringify(what)}`);
      await page.context().close().catch(() => {});
      await page.close().catch(() => {});
    }
    for (let k = 1; k < runs.length; k++) {
      const a = runs[0].trace, b = runs[k].trace;
      let i = 0; while (i < Math.min(a.length, b.length) && a[i] === b[i]) i++;
      const same = i === a.length && i === b.length;
      console.log(`seed ${seed}: ${runs[k].mode} vs ${runs[0].mode}: ${same ? "SAME, every frame (" + a.length + ")" : `first differs at frame ${i}:\n    ${runs[0].mode}: ${a[i]}\n    ${runs[k].mode}: ${b[i]}`}; summary ${runs[k].what === runs[0].what ? "SAME" : "DIFFERS"}; log ${runs[k].logHash === runs[0].logHash ? "SAME" : "DIFFERS"}`);
      rows.push({ seed, a: runs[0].mode, b: runs[k].mode, same, firstDiff: same ? null : i, summarySame: runs[k].what === runs[0].what, logSame: runs[k].logHash === runs[0].logHash, wallA: runs[0].wall, wallB: runs[k].wall });
    }
  }
  fs.writeFileSync(path.join(out, "prove-summary.json"), JSON.stringify({ gl, secs, modes, rows }, null, 1));
  await browser.close(); srv.close();
})();
