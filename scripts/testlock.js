"use strict";
// THE TEST LOCK (2026-12-13, the parent): one browser job at a time, decided by ONE lock file -- never by searching
// the process list. A waiter that searched the process list matched its own command line (it holds the same words)
// and waited on itself for hours, more than once; gate 13 now refuses any such wait.
//
// The lock is evidence/test.lock in the MAIN checkout (every worktree and the nightly's share it: the path comes from
// `git rev-parse --git-common-dir`). It holds {pid, label, started, cwd}. A lock whose pid is no longer alive is
// stale and the next job takes it over. A job that waits says so on stderr once a minute (who holds it, since when)
// and gives up after 20 minutes with an error naming the holder (exit 75). Nothing waits silently, nothing forever.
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
  WAIT_MS: +(process.env.LP_TESTLOCK_WAIT_MS || 20 * 60 * 1000),   // give up after 20 minutes
  PRINT_MS: +(process.env.LP_TESTLOCK_PRINT_MS || 60 * 1000),      // say what it waits for once a minute
  POLL_MS: +(process.env.LP_TESTLOCK_POLL_MS || 2000),             // look at the lock every 2 s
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

// Take the lock (or wait for it, saying so; exit 75 after CONFIG.WAIT_MS). opts.pid: take it for another process
// (no release hooks then: that process releases it). Returns {took} (false: nested under a holder, nothing to release).
function acquire(label, opts = {}) {
  const pid = opts.pid || process.pid;
  label = String(label || [path.basename(process.argv[1] || "node"), ...process.argv.slice(2)].join(" ")).replace(/\s+/g, " ").slice(0, 200);
  const t0 = Date.now();
  let lastPrint = -Infinity;
  for (;;) {
    const h = read();
    if (h && !h.stale && h.pid && (h.pid === pid || h.pid === envPid())) return { took: false };   // ours already, or our parent's
    if (h && h.stale) { try { fs.unlinkSync(lockPath()); } catch (e) {} }
    if (!h || h.stale) {
      // the release hooks go on BEFORE the file exists (a signal between the two would leave it behind; release
      // only ever removes a lock whose pid is ours, so hooking early is safe)
      if (!opts.pid) { mine = pid; hookRelease(); }
      try {
        fs.mkdirSync(path.dirname(lockPath()), { recursive: true });
        const fd = fs.openSync(lockPath(), "wx");
        fs.writeSync(fd, JSON.stringify({ pid, label, started: new Date().toISOString(), cwd: process.cwd() }));
        fs.closeSync(fd);
        if (!opts.pid) process.env[ENV] = String(pid);
        if (Date.now() - t0 > CONFIG.POLL_MS) process.stderr.write(`testlock: got the test lock after ${ago(Date.now() - t0)} (${label})\n`);
        return { took: true };
      } catch (e) { if (e.code !== "EEXIST") throw e; continue; }   // someone took it first: look again
    }
    const waited = Date.now() - t0;
    if (waited >= CONFIG.WAIT_MS) {
      process.stderr.write(`testlock: gave up waiting for the test lock after ${ago(waited)}: held by ${describe(h)} (${lockPath()}). ` +
        `If that job is stuck, stop it; \`node scripts/testlock.js status\` shows the holder.\n`);
      process.exit(CONFIG.EXIT_TIMEOUT);
    }
    if (Date.now() - lastPrint >= CONFIG.PRINT_MS) {
      process.stderr.write(`waiting for the test lock: ${describe(h)}, ${ago(waited)} so far (${label}; gives up at ${ago(CONFIG.WAIT_MS)})\n`);
      lastPrint = Date.now();
    }
    sleepSync(Math.min(CONFIG.POLL_MS, CONFIG.WAIT_MS - waited));
  }
}

module.exports = { CONFIG, lockPath, read, acquire, release };

if (require.main === module) {
  const argv = process.argv.slice(2), cmd = argv[0];
  const dash = argv.indexOf("--"), head = dash >= 0 ? argv.slice(0, dash) : argv, tail = dash >= 0 ? argv.slice(dash + 1) : [];
  const opt = n => { const i = head.indexOf("--" + n); return i >= 0 ? head[i + 1] : undefined; };
  if (cmd === "status") {
    const h = read();
    console.log(!h ? `free (${lockPath()})` : h.stale ? `stale: ${describe(h)} is not alive -- the next job takes it over (${lockPath()})` : `held by ${describe(h)} (${lockPath()})`);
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
