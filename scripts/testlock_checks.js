"use strict";
// THE TEST LOCK'S OWN CHECKS (plain node, no browser, a few seconds). gate.js runs them when the change touches
// scripts/testlock.js, this file or gate.js (gate 13b). Each runs on a temp lock file (LP_TESTLOCK_PATH) with short
// clocks (LP_TESTLOCK_WAIT_MS / _PRINT_MS / _POLL_MS), so the real lock is never touched.
//
//   node scripts/testlock_checks.js        prints PASS/FAIL lines; exit 1 on any FAIL
//
// Covers: acquire/release; a second acquirer waits and says so; it gives up with an error naming the holder; a stale
// lock (dead pid) is taken over; a child under its parent's lock (LP_TESTLOCK) proceeds; release on SIGTERM and on a
// throw; a waiter whose own command line names the harness still finishes (the 2026-12-13 self-match stall); and the
// gate refusing a process-list wait (file scan and the --bash hook) while passing normal commands. And the line
// (2026-12-13, first come first served): three waiters get the lock in the order they came, the last polling ten
// times faster (TL11); a dead waiter's ticket is skipped and removed (TL12); a waiter says its place, the limit
// counts from the front of the line, and no ticket is left behind (TL13).
const fs = require("fs"), os = require("os"), path = require("path");
const { spawn, spawnSync } = require("child_process");

const TL = path.join(__dirname, "testlock.js"), GATE = path.join(__dirname, "gate.js");
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "lp-testlock-"));
const NODE = process.execPath;
const results = [];
const check = (label, ok, detail) => { results.push({ label, ok: !!ok }); console.log(`${ok ? "PASS" : "FAIL"} ${label}${ok || !detail ? "" : "\n     " + String(detail).slice(0, 600)}`); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

// every case its own lock file; short clocks; never the caller's LP_TESTLOCK
let n = 0;
function env(extra) {
  const e = { ...process.env, LP_TESTLOCK_PATH: path.join(TMP, `lock${++n}.json`), LP_TESTLOCK_WAIT_MS: "4000", LP_TESTLOCK_PRINT_MS: "300", LP_TESTLOCK_POLL_MS: "50", ...extra };
  delete e.LP_TESTLOCK;
  return e;
}
function run(args, e, opts = {}) {
  return new Promise(resolve => {
    const t0 = Date.now(), kid = spawn(args[0], args.slice(1), { env: e, stdio: ["pipe", "pipe", "pipe"] });
    let out = "", err = "";
    kid.stdout.on("data", d => out += d); kid.stderr.on("data", d => err += d);
    if (opts.input !== undefined) kid.stdin.end(opts.input); else kid.stdin.end();
    kid.on("exit", (code, sig) => resolve({ code, sig, out, err, ms: Date.now() - t0, end: Date.now(), pid: kid.pid }));
    if (opts.onSpawn) opts.onSpawn(kid);
  });
}
const readLock = e => { try { return JSON.parse(fs.readFileSync(e.LP_TESTLOCK_PATH, "utf8")); } catch (x) { return null; } };
const exists = e => fs.existsSync(e.LP_TESTLOCK_PATH);
async function until(fn, ms = 3000) { const t = Date.now(); while (Date.now() - t < ms) { if (fn()) return true; await sleep(20); } return false; }
const hold = ms => [NODE, "-e", `setTimeout(() => {}, ${ms})`];

const cases = {
  async acquireRelease() {
    const e = env();
    const r = await run([NODE, "-e", `const t = require(${JSON.stringify(TL)}); t.acquire("t1"); console.log(require("fs").readFileSync(t.lockPath(), "utf8"))`], e);
    let j = null; try { j = JSON.parse(r.out); } catch (x) {}
    check("testlock TL1: acquire writes {pid, label, started, cwd} with the holder's own pid, and the lock is gone after it exits",
      r.code === 0 && j && j.pid === r.pid && j.label === "t1" && j.started && j.cwd && !exists(e), JSON.stringify({ code: r.code, out: r.out, err: r.err, left: exists(e) }));
  },
  async waitsAndSays() {
    const e = env();
    const holder = run([NODE, TL, "run", "--label", "holder one", "--", ...hold(1500)], e);
    await until(() => exists(e));
    const w = await run([NODE, TL, "wait"], e);
    const h = await holder;
    const lines = w.err.split("\n").filter(l => /^waiting for the test lock: pid \d+ \(holder one in .+\) since \d\d:\d\d, .* so far/.test(l));
    check(`testlock TL2: a second job waits while the lock is held, says so on stderr (${lines.length} waiting line(s): pid, label, since, so far), and goes on when it is freed`,
      w.code === 0 && h.code === 0 && lines.length >= 1 && w.ms >= 800, JSON.stringify({ w, h: h.code }));
  },
  async givesUp() {
    const e = env({ LP_TESTLOCK_WAIT_MS: "900" });
    let hk; const holder = run([NODE, TL, "run", "--label", "long holder", "--", ...hold(8000)], e, { onSpawn: k => hk = k });
    await until(() => exists(e));
    const w = await run([NODE, TL, "wait"], e);
    const hpid = (readLock(e) || {}).pid;
    hk.kill("SIGTERM"); await holder;
    check("testlock TL3: a waiter gives up after the limit with a clear error naming the holder (exit 75, not silent, not forever)",
      w.code === 75 && /gave up waiting for the test lock after/.test(w.err) && w.err.includes(`pid ${hpid}`) && /long holder/.test(w.err) && w.ms < 4000, JSON.stringify(w));
  },
  async stale() {
    const e = env();
    const dead = spawnSync(NODE, ["-e", "0"]).pid;   // a pid that has exited
    fs.writeFileSync(e.LP_TESTLOCK_PATH, JSON.stringify({ pid: dead, label: "dead run", started: new Date().toISOString(), cwd: "/x" }));
    const s = await run([NODE, TL, "status"], e);
    const r = await run([NODE, TL, "run", "--label", "taker", "--", NODE, "-e", `console.log(require("fs").readFileSync(${JSON.stringify(e.LP_TESTLOCK_PATH)}, "utf8"))`], e);
    let j = null; try { j = JSON.parse(r.out); } catch (x) {}
    check("testlock TL4: a lock left by a dead pid is reported stale by status and taken over at once by the next job",
      /stale/.test(s.out) && r.code === 0 && j && j.label === "taker" && j.pid !== dead && r.ms < 2500 && !exists(e), JSON.stringify({ s: s.out, r }));
  },
  async nested() {
    const e = env({ LP_TESTLOCK_WAIT_MS: "600" });
    // the outer run holds; inside it a second run (a child, with LP_TESTLOCK) must go straight on, and must not free the parent's lock
    const inner = `${JSON.stringify(NODE)} ${JSON.stringify(TL)} run --label inner -- ${JSON.stringify(NODE)} -e 0 && ${JSON.stringify(NODE)} ${JSON.stringify(TL)} status`;
    const r = await run([NODE, TL, "run", "--label", "outer", "--", "bash", "-c", inner], e);
    check("testlock TL5: a child under its parent's lock (LP_TESTLOCK) proceeds without waiting and leaves the parent's lock held",
      r.code === 0 && r.out.includes(`held by pid ${r.pid}`) && /outer/.test(r.out) && !/waiting for/.test(r.err) && !exists(e), JSON.stringify(r));
  },
  async sigterm() {
    const e = env();
    let k1; const a = run([NODE, "-e", `require(${JSON.stringify(TL)}).acquire("lib"); setInterval(() => {}, 1000)`], e, { onSpawn: k => k1 = k });
    const up1 = await until(() => exists(e)); k1.kill("SIGTERM"); const r1 = await a;
    const e2 = env();
    let k2; const b = run([NODE, TL, "run", "--", ...hold(20000)], e2, { onSpawn: k => k2 = k });
    const up2 = await until(() => exists(e2)); k2.kill("SIGTERM"); const r2 = await b;
    const e3 = env();
    const r3 = await run([NODE, "-e", `require(${JSON.stringify(TL)}).acquire("thrower"); throw new Error("boom")`], e3);
    check("testlock TL6: the lock is released on SIGTERM (a script that took it, and `run`) and on an uncaught throw",
      up1 && up2 && !exists(e) && !exists(e2) && r1.code !== 0 && r2.ms < 5000 && r3.code !== 0 && /boom/.test(r3.err) && !exists(e3),
      JSON.stringify({ up1, up2, r1: [r1.code, r1.sig], r2: [r2.code, r2.sig, r2.ms], r3: [r3.code, r3.err.slice(0, 200)], left: [exists(e), exists(e2), exists(e3)] }));
  },
  async selfMatch() {
    // the 2026-12-13 stall: a waiter whose OWN command line names the harness. With the lock it finishes, both when
    // the lock is free and when a run holds it and then ends.
    const words = "headless_test run_module stream_compare";
    const e = env();
    const free = await run(["bash", "-c", `${JSON.stringify(NODE)} ${JSON.stringify(TL)} wait # ${words}`], e);
    const holder = run([NODE, TL, "run", "--label", words, "--", ...hold(1000)], e);
    await until(() => exists(e));
    const held = await run(["bash", "-c", `${JSON.stringify(NODE)} ${JSON.stringify(TL)} wait && echo then node scripts/stream_compare.js # ${words}`], e);
    await holder;
    check("testlock TL7: a waiter whose own command line holds \"headless_test run_module stream_compare\" still finishes (free: at once; held: when the holder ends)",
      free.code === 0 && free.ms < 2000 && held.code === 0 && /then node/.test(held.out) && held.ms < 3500, JSON.stringify({ free, held }));
  },
  async nightly() {
    // nightly.sh's own lock block, run as it stands (from "if ! node" to its trap), with a stub after it
    const src = fs.readFileSync(path.join(__dirname, "nightly.sh"), "utf8");
    const a = src.indexOf('if ! node "$REPO/scripts/testlock.js" acquire'), b = src.indexOf("\n", src.indexOf("trap '", a));
    const block = a >= 0 && b > a ? src.slice(a, b) : "exit 9";
    const dir = fs.mkdtempSync(path.join(TMP, "nightly-"));
    const script = `set -uo pipefail\nREPO=${JSON.stringify(path.resolve(__dirname, ".."))}; OUT=${JSON.stringify(dir)}; LOG=$OUT; STAMP=2026-12-13\n${block}\n` +
      `node "$REPO/scripts/testlock.js" status; echo "RAN $LP_TESTLOCK $$"\n`;
    fs.writeFileSync(path.join(dir, "n.sh"), script);
    const e = env({ LP_TESTLOCK_WAIT_MS: "800" });
    let hk; const holder = run([NODE, TL, "run", "--label", "gate --run", "--", ...hold(8000)], e, { onSpawn: k => hk = k });
    await until(() => exists(e));
    const busy = await run(["bash", path.join(dir, "n.sh")], e);
    const latest = (() => { try { return fs.readFileSync(path.join(dir, "LATEST"), "utf8"); } catch (x) { return ""; } })();
    hk.kill("SIGTERM"); await holder;
    const free = await run(["bash", path.join(dir, "n.sh")], e);
    const m = free.out.match(/RAN (\d+) (\d+)/);
    check("testlock TL10: nightly.sh with the lock held past the limit writes LATEST \"SKIPPED <stamp>: test lock held by pid ... (gate --run ...)\" and exits 0 without running; free, it holds the lock as its own shell and releases it at exit",
      busy.code === 0 && /^SKIPPED 2026-12-13: test lock held by pid \d+ \(gate --run in /.test(latest) && /nothing rolled back/.test(latest) && !/RAN/.test(busy.out) &&
      free.code === 0 && m && m[1] === m[2] && free.out.includes(`held by pid ${m[2]}`) && !exists(e), JSON.stringify({ block: block.slice(0, 80), busy, latest, free }));
  },
  async inOrder() {
    // a holder, then A, B, C in that order, C looking ten times as often: each appends its name when it holds the lock
    // (the holder is ended only once all three are in the line: a loaded machine starts a process in a second or two)
    const e = env({ LP_TESTLOCK_WAIT_MS: "30000" }), log = e.LP_TESTLOCK_PATH + ".order", qd = e.LP_TESTLOCK_PATH + ".q";
    let hk; const holder = run([NODE, TL, "run", "--label", "holder", "--", ...hold(60000)], e, { onSpawn: k => hk = k });
    await until(() => exists(e), 15000);
    const waiter = (name, poll) => run([NODE, TL, "run", "--label", name, "--", NODE, "-e", `require("fs").appendFileSync(${JSON.stringify(log)}, ${JSON.stringify(name)}); setTimeout(() => {}, 150)`], { ...e, LP_TESTLOCK_POLL_MS: poll });
    const tickets = () => { try { return fs.readdirSync(qd).length; } catch (x) { return 0; } };
    const a = waiter("A", "50"); await until(() => tickets() >= 1, 6000);
    const b = waiter("B", "50"); await until(() => tickets() >= 2, 6000);
    const c = waiter("C", "5"); const queued = await until(() => tickets() >= 3, 6000);
    await sleep(300); hk.kill("SIGTERM");
    const rs = await Promise.all([a, b, c]); await holder;
    const order = (() => { try { return fs.readFileSync(log, "utf8"); } catch (x) { return ""; } })();
    check(`testlock TL11: first come, first served -- three waiters behind a holder, started A, B, C, get the lock in that order though C looks ten times as often (got "${order}"), and no ticket is left`,
      queued && order === "ABC" && rs.every(r => r.code === 0) && tickets() === 0 && !exists(e), JSON.stringify({ queued, order, codes: rs.map(r => r.code), tickets: tickets(), err: rs[2].err.slice(0, 300) }));
  },
  async deadTicket() {
    const e = env(), qd = e.LP_TESTLOCK_PATH + ".q";
    const dead = spawnSync(NODE, ["-e", "0"]).pid;
    fs.mkdirSync(qd, { recursive: true });
    const name = `${String(Date.now() - 60000).padStart(15, "0")}-${dead}`;   // older than anyone: it would be first in line
    fs.writeFileSync(path.join(qd, name), JSON.stringify({ pid: dead, label: "dead waiter" }));
    const r = await run([NODE, TL, "run", "--label", "live", "--", NODE, "-e", "0"], e);
    const left = fs.readdirSync(qd);
    check("testlock TL12: a ticket left by a dead waiter (older than everyone's) is skipped and removed by the next job, which takes the free lock at once",
      r.code === 0 && left.length === 0 && !/waiting for/.test(r.err), JSON.stringify({ r, left }));
  },
  async lineSaysAndGivesUp() {
    // a long holder; A then B behind it, the limit 5 s: A (at the front from the start) gives up 5 s in, B only
    // 5 s after it REACHED the front, which is when A left; B's waiting line says its place; neither leaves a ticket
    const e = env({ LP_TESTLOCK_WAIT_MS: "5000", LP_TESTLOCK_PRINT_MS: "200" }), qd = e.LP_TESTLOCK_PATH + ".q";
    const tickets = () => { try { return fs.readdirSync(qd).length; } catch (x) { return 0; } };
    let hk; const holder = run([NODE, TL, "run", "--label", "long holder", "--", ...hold(60000)], e, { onSpawn: k => hk = k });
    await until(() => exists(e), 15000);
    const a = run([NODE, TL, "wait", "--label", "first"], e); await until(() => tickets() >= 1, 4000);
    const b = run([NODE, TL, "wait", "--label", "second"], e);
    const [ra, rb] = await Promise.all([a, b]);
    const st = await run([NODE, TL, "status"], e);
    const left = tickets();
    hk.kill("SIGTERM"); await holder;
    const said = new RegExp(`2nd in line behind pid ${ra.pid} \\(first\\)`).test(rb.err);
    check(`testlock TL13: a waiter says its place ("2nd in line behind pid ... (first)"), the limit counts from reaching the FRONT (the second gives up ${rb.end - ra.end} ms after the first left: at least 4000), and neither leaves a ticket`,
      ra.code === 75 && rb.code === 75 && said && rb.end - ra.end >= 4000 && left === 0 && !/in line/.test(st.out), JSON.stringify({ ra, rb, left, st: st.out }));
  },
  async totalLimit() {
    // the ceiling: never at the front (a live ticket ahead that does not move), it still gives up at the total
    const e = env({ LP_TESTLOCK_WAIT_MS: "60000", LP_TESTLOCK_TOTAL_MS: "700" });
    let hk; const holder = run([NODE, TL, "run", "--label", "long holder", "--", ...hold(60000)], e, { onSpawn: k => hk = k });
    await until(() => exists(e), 15000);
    const w = await run([NODE, TL, "wait"], e);
    hk.kill("SIGTERM"); await holder;
    check("testlock TL14: nothing waits forever -- a waiter gives up at the total limit (exit 75) whatever its place",
      w.code === 75 && w.ms < 15000 && /gave up waiting/.test(w.err), JSON.stringify(w));
  },
  async gateRefuses() {
    // fixtures built in pieces, so this file does not match the gate's own scan
    const PG = "pg" + "rep", PS = "p" + "s";
    const bad = [`until ! ${PS} aux | grep -q run_module; do sleep 5; done`, `${PG} -f run_module`, `while ${PS} -ef|awk '/headless_test/' >/dev/null; do sleep 9; done`, `pid` + `of chrome-headless-shell && echo busy`];
    const good = ["node scripts/run_module.js voice_checks > evidence/v.txt 2>&1", "node scripts/testlock.js wait && node scripts/stream_compare.js . ../main",
      "git log --oneline | grep steps", "ls scripts | grep -c _checks", "node scripts/gate.js"];
    const hook = async cmd => (await run([NODE, GATE, "--bash"], env(), { input: JSON.stringify({ tool_input: { command: cmd } }) }));
    const hb = await Promise.all(bad.map(hook)), hg = await Promise.all(good.map(hook));
    const fixture = path.join(TMP, "fixture.sh"), clean = path.join(TMP, "clean.sh"), launcher = path.join(TMP, "launcher.js");
    fs.writeFileSync(fixture, ["#!/usr/bin/env bash", "echo start", ...bad].join("\n") + "\n");
    fs.writeFileSync(clean, ["#!/usr/bin/env bash", "node scripts/testlock.js run -- node scripts/headless_test.js", ...good].join("\n") + "\n");
    fs.writeFileSync(launcher, `const b = await require("playwright-core").chromium.` + `launch({});\n`);
    const fs1 = await run([NODE, GATE, "--scan-waits=" + fixture], env()), fs2 = await run([NODE, GATE, "--scan-waits=" + clean], env()), fs3 = await run([NODE, GATE, "--scan-waits=" + launcher], env());
    const flagged = (fs1.err.match(/fixture\.sh:\d+/g) || []).length;
    check(`testlock TL8: the gate's --bash hook refuses every process-list wait (${hb.filter(r => r.code === 2).length}/${bad.length}) naming testlock.js, and passes normal commands (${hg.filter(r => r.code === 0).length}/${good.length})`,
      hb.every(r => r.code === 2 && /node scripts\/testlock\.js wait\|run\|status/.test(r.err)) && hg.every(r => r.code === 0), JSON.stringify({ hb: hb.map(r => [r.code, r.err.slice(0, 120)]), hg: hg.map(r => [r.code, r.err.slice(0, 120)]) }));
    check(`testlock TL9: the gate's file scan (check 13) refuses each process-list wait line in a file (${flagged}/${bad.length} lines), passes a clean one, and refuses a browser launch that never takes the lock`,
      fs1.code === 2 && flagged === bad.length && /testlock\.js wait\|run\|status/.test(fs1.err) && fs2.code === 0 && fs3.code === 2 && /testlock/.test(fs3.err),
      JSON.stringify({ fs1: [fs1.code, fs1.err.slice(0, 400)], fs2: [fs2.code, fs2.err.slice(0, 200)], fs3: [fs3.code, fs3.err.slice(0, 200)] }));
  },
};

(async () => {
  const t0 = Date.now();
  await Promise.all(Object.values(cases).map(f => f().catch(e => check(`testlock: ${f.name} threw`, false, String(e ? e.stack : e)))));
  try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (e) {}
  const bad = results.filter(r => !r.ok).length;
  console.log(`${results.length - bad}/${results.length} testlock checks passed (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
  process.exit(bad ? 1 : 0);
})();
