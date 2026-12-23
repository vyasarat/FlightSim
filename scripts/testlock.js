"use strict";
// THE TEST LOCK (2026-12-13, the parent): one browser job at a time, decided by ONE lock file -- never by searching
// the process list. A waiter that searched the process list matched its own command line (it holds the same words)
// and waited on itself for hours, more than once; gate 13 now refuses any such wait.
//
// The lock is evidence/test.lock in the MAIN checkout (every worktree and the nightly's share it: the path comes from
// `git rev-parse --git-common-dir`). It holds {pid, label, started, cwd}. A lock whose pid is no longer alive is
// stale and the next job takes it over. A job that waits says so on stderr once a minute (who holds it, since when,
// and its place in the line) and gives up with an error naming the holder (exit 75). Nothing waits silently, nothing
// forever.
//
// FIRST COME, FIRST SERVED (2026-12-13): a free lock used to go to whichever waiter looked first, so a job could be
// starved for half an hour by two others taking turns (and a waiter that polled faster always won). Now every job
// that wants the lock drops a TICKET in evidence/test.lock.q/, a file named <start-ms>-<pid> holding its label, and
// a free lock may be taken only by the OLDEST LIVE ticket. A ticket whose pid is dead is removed by whoever sees it;
// a job removes its own on taking the lock, on giving up and on exit. How often a waiter looks decides nothing.
// The 20-minute limit counts from when a waiter reaches the FRONT of the line (a long line is not a failure), with
// 60 minutes in all as the ceiling.
//
//   node scripts/testlock.js status                     who holds it (or free; a dead holder is reported stale)
//   node scripts/testlock.js wait                       wait until it is free, then exit 0 WITHOUT holding it (shell use)
//   node scripts/testlock.js run [--label x] -- cmd...  hold it around a command (exit: the command's)
//   node scripts/testlock.js acquire --for <pid> [--label x]   take it for another process (a shell script's $$:
//   node scripts/testlock.js release --for <pid>                  nightly.sh) and release it again
//
//   require("./testlock.js").acquire(label)   in a script: take it (or wait); released when the process ends --
//                                             normally, on SIGINT/SIGTERM/SIGHUP or on a throw (SIGKILL: stale)
//
// Re-entrant: the holder exports LP_TESTLOCK=<its pid>, so a child (gate --run's run_module workers, race_sweep's
// run_module, a nested `run`) finds the lock held by the pid in its env and goes straight on without taking it.
// The same process asking twice (art_rig.launch after the entry point took it) also goes straight on.
const fs = require("fs"), path = require("path");

// Every number in one place (the env overrides exist for testlock_checks.js's short clocks)
const CONFIG = {
  WAIT_MS: +(process.env.LP_TESTLOCK_WAIT_MS || 20 * 60 * 1000),   // give up after 20 minutes at the FRONT of the line
  TOTAL_MS: +(process.env.LP_TESTLOCK_TOTAL_MS || 60 * 60 * 1000), // or after 60 minutes in all, whichever is first
  PRINT_MS: +(process.env.LP_TESTLOCK_PRINT_MS || 60 * 1000),      // say what it waits for once a minute
  POLL_MS: +(process.env.LP_TESTLOCK_POLL_MS || 2000),             // look at the lock every 2 s (looking faster gains nothing: the line decides)
  EMPTY_GRACE_MS: 5000,                                            // an unreadable lock younger than this is being written
  EXIT_TIMEOUT: 75,                                                // the exit code of a job that gave up waiting
};
const ENV = "LP_TESTLOCK";

let cachedPath = null;
function lockPath() {
  if (process.env.LP_TESTLOCK_PATH) return process.env.LP_TESTLOCK_PATH;
  if (cachedPath) return cachedPath;
  let main = path.resolve(__dirname, "..");
  try {
    const common = require("child_process").execFileSync("git", ["rev-parse", "--git-common-dir"], { cwd: __dirname, stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
    main = path.dirname(path.resolve(__dirname, common));
  } catch (e) {}
  return (cachedPath = path.join(main, "evidence", "test.lock"));
}

const sleepSync = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, Math.max(1, ms));
function alive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try { process.kill(pid, 0); return true; } catch (e) { return e.code === "EPERM"; }
}
// the lock as it stands: null (free), or {pid, label, started, cwd, stale}
function read() {
  const p = lockPath();
  let txt, st;
  try { txt = fs.readFileSync(p, "utf8"); st = fs.statSync(p); } catch (e) { return null; }
  let j = null; try { j = JSON.parse(txt); } catch (e) {}
  if (!j || !Number.isInteger(j.pid)) return { pid: null, label: "(being written)", started: st.mtime.toISOString(), cwd: "?", stale: Date.now() - st.mtimeMs > CONFIG.EMPTY_GRACE_MS };
  return { ...j, stale: !alive(j.pid) };
}
const hhmm = iso => { const d = new Date(iso); return isNaN(d) ? "?" : `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`; };
const ago = ms => ms < 120000 ? `${Math.round(ms / 1000)} s` : `${Math.floor(ms / 60000)} min`;
const describe = h => `pid ${h.pid} (${h.label} in ${h.cwd}) since ${hhmm(h.started)}`;
const envPid = () => +(process.env[ENV] || 0);

// ---- the line: one ticket file per job that wants the lock, oldest first ----
const queueDir = () => lockPath() + ".q";
let ticket = null, ticketHooked = false;   // this process's own ticket (its file name), while it has one
function dropTicket() {
  if (!ticket) return;
  try { fs.unlinkSync(path.join(queueDir(), ticket)); } catch (e) {}
  ticket = null;
}
function takeTicket(label, t0) {
  fs.mkdirSync(queueDir(), { recursive: true });
  ticket = `${String(t0).padStart(15, "0")}-${process.pid}`;
  // only an exit hook: the wait is a synchronous loop, in which a signal handler would never run -- a waiter that
  // is killed leaves a ticket with a dead pid, and the next job to look removes it
  if (!ticketHooked) { ticketHooked = true; process.on("exit", dropTicket); }
  fs.writeFileSync(path.join(queueDir(), ticket), JSON.stringify({ pid: process.pid, label, started: new Date(t0).toISOString(), cwd: process.cwd() }));
}
// the live tickets, oldest first: [{name, pid, label}]; a dead job's ticket is removed here, by whoever sees it
function queue() {
  let names = [];
  try { names = fs.readdirSync(queueDir()); } catch (e) { return []; }
  const out = [];
  for (const name of names.sort()) {
    const m = /^(\d+)-(\d+)$/.exec(name);
    if (!m) continue;
    const pid = +m[2];
    if (!alive(pid)) { try { fs.unlinkSync(path.join(queueDir(), name)); } catch (e) {} continue; }
    let label = "?"; try { label = JSON.parse(fs.readFileSync(path.join(queueDir(), name), "utf8")).label; } catch (e) {}
    out.push({ name, pid, label });
  }
  return out;
}
const nth = n => n + (n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th");

let mine = null;   // the pid this process wrote into the lock (its own), once it holds it
function release(pid) {
  const want = pid || mine;
  if (!want) return false;
  const h = read();
  if (h && h.pid === want) { try { fs.unlinkSync(lockPath()); } catch (e) {} }
  if (!pid) mine = null;
  return true;
}
let hooked = false;
function hookRelease() {
  if (hooked) return; hooked = true;
  process.on("exit", () => release());
  for (const [sig, n] of [["SIGINT", 2], ["SIGTERM", 15], ["SIGHUP", 1]]) {
    const h = () => { release(); if (process.listenerCount(sig) === 1) process.exit(128 + n); };   // another handler of the script's own decides the rest
    process.on(sig, h);
  }
}

// Take the lock (or wait for it in the line, saying so; exit 75 after CONFIG.WAIT_MS at the front, or
// CONFIG.TOTAL_MS in all). opts.pid: take it for another process
// (no release hooks then: that process releases it). Returns {took} (false: nested under a holder, nothing to release).
function acquire(label, opts = {}) {
  require("./page_ready.js").install();     // (v280) goto and reload hand back a built game (its header)
  const pid = opts.pid || process.pid;
  label = String(label || [path.basename(process.argv[1] || "node"), ...process.argv.slice(2)].join(" ")).replace(/\s+/g, " ").slice(0, 200);
  const t0 = Date.now();
  let lastPrint = -Infinity, frontSince = null;
  for (;;) {
    const h = read();
    if (h && !h.stale && h.pid && (h.pid === pid || h.pid === envPid())) { dropTicket(); return { took: false }; }   // ours already, or our parent's
    if (h && h.stale) { try { fs.unlinkSync(lockPath()); } catch (e) {} }
    // its place in the line (the ticket is written before the lock is ever tried, and again should it go missing)
    if (!ticket) takeTicket(label, t0);
    let q = queue(), at = q.findIndex(x => x.name === ticket);
    if (at < 0) { const name = ticket; ticket = null; takeTicket(label, +name.split("-")[0]); q = queue(); at = Math.max(0, q.findIndex(x => x.name === ticket)); }
    if (at === 0 && frontSince === null) frontSince = Date.now();
    if ((!h || h.stale) && at === 0) {
      // the release hooks go on BEFORE the file exists (a signal between the two would leave it behind; release
      // only ever removes a lock whose pid is ours, so hooking early is safe)
      if (!opts.pid) { mine = pid; hookRelease(); }
      try {
        fs.mkdirSync(path.dirname(lockPath()), { recursive: true });
        const fd = fs.openSync(lockPath(), "wx");
        fs.writeSync(fd, JSON.stringify({ pid, label, started: new Date().toISOString(), cwd: process.cwd() }));
        fs.closeSync(fd);
        if (!opts.pid) process.env[ENV] = String(pid);
        dropTicket();
        if (Date.now() - t0 > CONFIG.POLL_MS) process.stderr.write(`testlock: got the test lock after ${ago(Date.now() - t0)} (${label})\n`);
        return { took: true };
      } catch (e) { if (e.code !== "EEXIST") throw e; continue; }   // someone took it first: look again
    }
    const waited = Date.now() - t0, front = frontSince === null ? 0 : Date.now() - frontSince;
    const who = h && !h.stale ? describe(h) : `free, and pid ${q[0].pid} (${q[0].label}) is next`;
    const line = at > 0 ? `, ${nth(at + 1)} in line behind pid ${q[at - 1].pid} (${q[at - 1].label})` : "";
    if (front >= CONFIG.WAIT_MS || waited >= CONFIG.TOTAL_MS) {
      dropTicket();
      process.stderr.write(`testlock: gave up waiting for the test lock after ${ago(waited)}${at > 0 ? "" : ` (${ago(front)} at the front of the line)`}: ${h && !h.stale ? "held by " : ""}${who}${line} (${lockPath()}). ` +
        `If that job is stuck, stop it; \`node scripts/testlock.js status\` shows the holder and the line.\n`);
      process.exit(CONFIG.EXIT_TIMEOUT);
    }
    if (Date.now() - lastPrint >= CONFIG.PRINT_MS) {
      process.stderr.write(`waiting for the test lock: ${who}, ${ago(waited)} so far${line} (${label}; gives up ${ago(CONFIG.WAIT_MS)} after reaching the front, or at ${ago(CONFIG.TOTAL_MS)})\n`);
      lastPrint = Date.now();
    }
    sleepSync(Math.max(1, Math.min(CONFIG.POLL_MS, CONFIG.WAIT_MS - front, CONFIG.TOTAL_MS - waited)));
  }
}

module.exports = { CONFIG, lockPath, read, acquire, release, queue };

if (require.main === module) {
  const argv = process.argv.slice(2), cmd = argv[0];
  const dash = argv.indexOf("--"), head = dash >= 0 ? argv.slice(0, dash) : argv, tail = dash >= 0 ? argv.slice(dash + 1) : [];
  const opt = n => { const i = head.indexOf("--" + n); return i >= 0 ? head[i + 1] : undefined; };
  if (cmd === "status") {
    const h = read();
    console.log(!h ? `free (${lockPath()})` : h.stale ? `stale: ${describe(h)} is not alive -- the next job takes it over (${lockPath()})` : `held by ${describe(h)} (${lockPath()})`);
    queue().forEach((x, i) => console.log(`  ${nth(i + 1)} in line: pid ${x.pid} (${x.label})`));
  } else if (cmd === "wait") {
    const r = acquire(opt("label") || "wait");
    if (r.took) release();   // waited for it to be free; holds nothing
  } else if (cmd === "run") {
    if (!tail.length) { console.error("usage: node scripts/testlock.js run [--label x] -- <command...>"); process.exit(2); }
    acquire(opt("label") || tail.join(" "));
    const kid = require("child_process").spawn(tail[0], tail.slice(1), { stdio: "inherit" });
    for (const [sig, n] of [["SIGINT", 2], ["SIGTERM", 15], ["SIGHUP", 1]]) process.on(sig, () => { try { kid.kill(sig); } catch (e) {} release(); process.exit(128 + n); });
    kid.on("error", e => { console.error(`testlock run: ${e.message}`); release(); process.exit(127); });
    kid.on("exit", (code, sig) => { release(); process.exit(code === null ? 128 + (require("os").constants.signals[sig] || 1) : code); });
  } else if (cmd === "acquire" || cmd === "release") {
    const pid = +opt("for");
    if (!Number.isInteger(pid) || pid <= 0) { console.error(`usage: node scripts/testlock.js ${cmd} --for <pid>${cmd === "acquire" ? " [--label x]" : ""}`); process.exit(2); }
    if (cmd === "acquire") acquire(opt("label") || `pid ${pid}`, { pid }); else release(pid);
  } else {
    console.error("usage: node scripts/testlock.js status | wait | run [--label x] -- <cmd...> | acquire --for <pid> [--label x] | release --for <pid>");
    process.exit(2);
  }
}
