"use strict";
// ---------------------------------------------------------------------------
// WORKING RULES -- THE MISSION KIT (v239): what every long mission is made of (the parent's brief of 2026-12-07,
// "THE SHUTTLE MISSIONS, REBUILT LONG"). The satellite is its first user (shuttlemission.js); the dock does not use it
// yet. It owns no world things: the mission draws its own, and asks the kit for the parts every mission shares.
//
// THE STEP ENGINE. A mission is a list of step ROWS, each { key, icon (inline svg, no text), gesture: tap | drag | hold |
// steer, enter(m), frame(m, g, dt) -> true on a frame his touch made PROGRESS, assist(m, dt) (the help doing it with
// him), done(m), end(m) (the step's end state, written at once: the harness's staging door only), onDone(m), pay (s),
// targets(m) -> [{ x, y } px], ghost(m) -> { kind, x, y, tx, ty } }. One step is current; it is done when done(m) says
// so, its payoff plays for `pay`, and the next one is current. There is NO other transition: no step fails, no step
// expires, nothing goes back (mkTransitions lists them all, and a check reads that list).
//
// THE TOUCH LAW (A3), read once a frame by mkGesture, the same for every step: a TAP lands and lifts inside a target's
// radius (TUNE kit.hit.r px, never under kit.hit.floor), any duration, the nearest target winning; a HOLD is a finger
// down inside one (wobble inside it is still a hold); a DRAG is the stick (state.ctrlBank/ctrlPitch, its deadzone) and
// the finger's own motion on the glass (px this frame). A touch on a button never reaches here (each button stops its
// own pointerdown). A frame the game did not run (the picker holding the world) FORGETS the finger: it is ignored until
// it lifts.
//
// THE HELP LADDER, per step, from the last touch that made progress (TUNE kit.ladder): t1 the target pulses harder;
// t3 a ghost hand shows the move (a pull shown HELD, never a flick); t4 the game does it WITH him: slowly, its own fixed time per part, contributing
// NOTHING on a frame his finger is down, and what it did is kept. The clock stands still while the world is held (the
// picker: no frame runs) and in pieces. `mk.noLadder` is a HARNESS-ONLY switch (no code under cockpit/ sets it): the
// ladder off, to prove nothing expires. (v239 r5, the parent's "visibly moves or goes": the rung that closed the camera
// in, t2, is gone -- there is no `tight` state; the rungs keep their numbers, 1, 3 and 4)
//
// THE DISPLAYS (A5), none of them a button, none taking a touch (pointer-events none): the STRIP across the top (one
// picture per step, the current one big and glowing cyan -- not the house's gold ring, not a button's pulse -- each done
// one stamped with a gold star), between the top buttons where they leave room, else in the band over them; the target
// RINGS (one per target of the current step, its hit radius exactly); the GHOST HAND; the SIGHT (a round window with a
// big circle and a target mark, drawn in 2-D). The strip and the sight are BANDS the mission's cameras keep clear
// (mkBands, asked by shuttlemission.js shmRect): nothing he must touch is ever drawn under them.
// ---------------------------------------------------------------------------
const MK = TUNE.shuttle.mission.kit;
const mk = { noLadder: false, nodes: null, stripKey: "", strip: null, sight: null, sightOn: false, stripOn: false, layerOn: false, ghostOn: false, numPlaced: false, cue: null, numAvoid: null, numK: 1, numFont: 0 };
const MK_SVGNS = "http://www.w3.org/2000/svg";
// the only transitions the engine has (a check reads them): a step's frame, its payoff, the next step, the end
const mkTransitions = ["do->do", "do->pay", "pay->pay", "pay->do(next)", "pay->fin"];

function mkNodes() {
  if (mk.nodes) return mk.nodes;
  const N = mk.nodes = {
    strip: document.getElementById("mkStrip"), layer: document.getElementById("mkLayer"),
    rings: [], sight: document.getElementById("mkSight"), ghost: document.getElementById("mkGhost"),
  };
  if (N.layer) for (const g of N.layer.querySelectorAll(".mkRing")) N.rings.push({ g, e: g.querySelector(".e"), l: g.querySelector(".l") });
  if (N.sight) {
    N.sBg = N.sight.querySelector(".bg"); N.sBig = N.sight.querySelector(".big"); N.sBigE = N.sight.querySelector(".bigEdge"); N.sMark = N.sight.querySelector(".mark");
    N.sSnares = N.sight.querySelector(".snares"); N.sTicks = N.sight.querySelector(".ticks");
  }
  if (N.ghost) { N.gHand = N.ghost.querySelector(".hand"); N.gRip = N.ghost.querySelector(".rip"); N.gTrail = N.ghost.querySelector(".trail"); }
  return N;
}

// ---- a mission's run of steps -------------------------------------------------------------------------------
function mkNew(rows) {
  return {
    rows, i: 0, phase: "do", idle: 0, lvl: 0, payT: 0, done: rows.map(() => false), fin: false,
    lastF: -9, wasTouch: false, ignore: false, land: null, now: { x: 0, y: 0 }, prev: { x: 0, y: 0 }, tapIdx: -1, holdIdx: -1,
    assisted: rows.map(() => 0), progressed: rows.map(() => 0), stepT: rows.map(() => 0), log: [],
  };
}
function mkRow(k) { return k && !k.fin ? k.rows[k.i] : null; }
// his finger this frame, read once (A3)
function mkGesture(k) {
  const live = k.lastF === frameCount - 1;
  k.lastF = frameCount;
  let touch = !!state.touching && !state.exploding;
  if (!live && touch) k.ignore = true;            // (a frame skipped -- the picker held the world -- forgets the finger)
  if (k.ignore) { if (!state.touching) k.ignore = false; touch = false; }
  const down = touch && !k.wasTouch, up = !touch && k.wasTouch;
  const W = innerWidth, H = innerHeight;
  const nx = (state.touchNX + 1) / 2 * W, ny = (1 - state.touchNY) / 2 * H;
  if (down) { k.land = { x: isFinite(state.startX) ? state.startX : nx, y: isFinite(state.startY) ? state.startY : ny }; k.now.x = isFinite(nx) ? nx : k.land.x; k.now.y = isFinite(ny) ? ny : k.land.y; k.prev.x = k.now.x; k.prev.y = k.now.y; }
  let dx = 0, dy = 0;
  if (touch && !down) {
    if (isFinite(nx) && isFinite(ny)) { k.now.x = nx; k.now.y = ny; }
    dx = k.now.x - k.prev.x; dy = k.now.y - k.prev.y; k.prev.x = k.now.x; k.prev.y = k.now.y;
  }
  k.wasTouch = touch;
  const bank = touch ? clamp(state.ctrlBank || 0, -1, 1) : 0, pitch = touch ? clamp(state.ctrlPitch || 0, -1, 1) : 0, mag = Math.hypot(bank, pitch);
  return { touch, down, up, now: k.now, land: k.land, dx, dy, bank, pitch, mag, cmd: touch && mag >= MK.deadzone };
}
// the nearest target within its radius of (x, y), or -1
function mkHitR() { return Math.max(MK.hit.floor, MK.hit.r); }
function mkNearest(ts, x, y) {
  let best = -1, bd = Infinity;
  const r = mkHitR();
  for (let i = 0; i < ts.length; i++) { const t = ts[i]; if (!t || t.off) continue; const d = Math.hypot(t.x - x, t.y - y); if (d <= r && d < bd) { bd = d; best = i; } }
  return best;
}
// a TAP: landed on a target (the nearest), lifted inside the same one's radius; the index, on the lift's frame
function mkTap(k, g, ts) {
  if (g.down) k.tapIdx = k.land ? mkNearest(ts, k.land.x, k.land.y) : -1;
  if (!g.up) return -1;
  const i = k.tapIdx; k.tapIdx = -1;
  if (i < 0 || !ts[i]) return -1;
  return Math.hypot(ts[i].x - k.now.x, ts[i].y - k.now.y) <= mkHitR() ? i : -1;
}
// a HOLD: the finger down inside a target now -- or kept on the one it was inside, while it stays down and within
// `hit.keep` of its radius (the camera eases to each step's framing, and a ring can slide out from under a finger
// that has not moved; he is still holding the thing)
function mkHold(k, g, ts) {
  if (!g.touch) { k.holdIdx = -1; return -1; }
  const i = mkNearest(ts, k.now.x, k.now.y);
  if (i >= 0) { k.holdIdx = i; return i; }
  const j = k.holdIdx, t = j >= 0 ? ts[j] : null;
  if (t && !t.off && Math.hypot(t.x - k.now.x, t.y - k.now.y) <= mkHitR() * MK.hit.keep) return j;
  k.holdIdx = -1; return -1;
}

// one frame of the step engine (the mission calls it from its frame)
function mkFrame(m, k, dt) {
  if (!k || k.fin) return;
  const g = mkGesture(k);
  const row = k.rows[k.i];
  if (k.phase === "pay") {
    k.payT += dt;
    if (row.payFrame) row.payFrame(m, g, dt);
    if (k.payT >= row.pay) {
      if (k.i + 1 >= k.rows.length) { k.fin = true; k.log.push("pay->fin"); mkHide(); return; }
      k.i++; k.phase = "do"; k.idle = 0; k.lvl = 0; k.tapIdx = -1; k.holdIdx = -1;
      k.log.push("pay->do(next)");
      const nr = k.rows[k.i];
      if (nr.enter) nr.enter(m);
    } else k.log.push("pay->pay");
    return;
  }
  k.stepT[k.i] += dt;
  const progressed = !!row.frame(m, g, dt);
  if (progressed) { k.idle = 0; k.progressed[k.i]++; }
  else if (!mk.noLadder && !state.exploding) k.idle += dt;
  const L = MK.ladder;
  k.lvl = mk.noLadder ? 0 : k.idle >= L.t4 ? 4 : k.idle >= L.t3 ? 3 : k.idle >= L.t1 ? 1 : 0;
  // (t4: the help does it with him -- nothing on a frame his finger is down)
  if (k.lvl >= 4 && !g.touch && row.assist) { row.assist(m, dt); k.assisted[k.i] += dt; }
  if (row.done(m)) {
    k.done[k.i] = true; k.phase = "pay"; k.payT = 0; k.lvl = 0; k.idle = 0;
    k.log.push("do->pay");
    if (row.onDone) row.onDone(m);
    flags.mkSteps = (flags.mkSteps || 0) + 1;
  } else k.log.push("do->do");
  if (k.log.length > 64) k.log.splice(0, k.log.length - 64);
}
// the harness's staging door (A12 a): steps before `n` (1-based) written done at once, step n current. Unreachable from
// cockpit/ (nothing here calls it), as shm.off is.
function mkStageTo(m, k, n) {
  while (!k.fin && k.i < n - 1) {
    const row = k.rows[k.i];
    if (row.end) row.end(m);
    k.done[k.i] = true;
    if (row.onDone && row.stageDone) row.onDone(m);
    k.i++;
    if (k.rows[k.i] && k.rows[k.i].enter) k.rows[k.i].enter(m);
  }
  k.phase = "do"; k.idle = 0; k.lvl = 0; k.payT = 0;
}

// ---- the displays ---------------------------------------------------------------------------------------------
function mkShown(e) { if (!e || e.classList.contains("hidden")) return false; const cs = getComputedStyle(e); return cs.display !== "none" && cs.visibility !== "hidden" && e.offsetWidth > 0; }
// the strip's box (px) for n pictures on this screen: between the top buttons if they leave room, else over them
function mkStripBox(n) {
  const W = innerWidth, H = innerHeight, S = MK.strip;
  let lr = 0, rl = W, rowTop = Infinity, rowBot = 0;
  for (const id in BUTTONS) {
    const e = el[id];
    if (!mkShown(e)) continue;
    const r = e.getBoundingClientRect();
    if (r.top > H * S.topRow || r.width < 2) continue;                     // (the top corners' buttons only)
    if (r.left + r.width / 2 < W / 2) lr = Math.max(lr, r.right); else rl = Math.min(rl, r.left);
    rowTop = Math.min(rowTop, r.top); if (r.top < rowTop + 4) rowBot = Math.max(rowBot, r.bottom);
  }
  if (!isFinite(rowTop)) { rowTop = 12; rowBot = 12 + S.cur; }
  // the pictures' widths: (n - 1) at `icon` and one at `cur`, `gap` apart
  const need = (s, c, g) => (n - 1) * s + c + (n - 1) * g;
  const mid = rl - lr - 2 * S.pad;
  if (need(S.icon, S.cur, S.gap) <= mid) {
    const h = Math.min(S.cur, rowBot - rowTop), cy = (rowTop + rowBot) / 2;
    return { mode: "between", icon: S.icon, cur: Math.min(S.cur, h), gap: S.gap, x0: lr + S.pad, x1: rl - S.pad, y0: cy - h / 2, y1: cy + h / 2 };
  }
  // over the buttons: from the brow (in the seat) to the row
  const brow = document.getElementById("brow");
  let top = S.pad;
  if (mkShown(brow) && !state.viewChase) top = Math.max(top, brow.getBoundingClientRect().bottom + 2);
  const band = Math.max(0, rowTop - S.pad - top);
  const avail = W - 2 * S.pad;
  let s = S.icon, c, g;
  for (;;) { c = Math.min(S.cur, band, s * S.cur / S.icon); g = Math.max(3, Math.round(S.gap * s / S.icon)); if (need(s, c, g) <= avail || s <= S.min) break; s -= 1; }
  return { mode: "over", icon: s, cur: c, gap: g, x0: S.pad, x1: W - S.pad, y0: top, y1: top + Math.max(c, s) };
}
function mkStripShow(k) {
  const N = mkNodes();
  if (!N.strip) return;
  if (N.strip.dataset.n !== String(k.rows.length) || !N.strip.querySelector(".mkIcon") || N.strip.dataset.key !== k.rows.map(r => r.key).join(",")) {
    N.strip.innerHTML = "";
    const band = document.createElement("span"); band.className = "mkBand"; N.strip.appendChild(band);
    for (const r of k.rows) {
      const s = document.createElement("span");
      s.className = "mkIcon"; s.dataset.k = r.key;
      s.innerHTML = r.icon + '<svg class="mkStar" viewBox="0 0 40 40"><path d="M20 3 L25 14.5 L37.5 15.5 L28 24 L31 36.5 L20 30 L9 36.5 L12 24 L2.5 15.5 L15 14.5 Z" fill="#ffd23e" stroke="#7a5a08" stroke-width="2.5" stroke-linejoin="round"/></svg>';
      N.strip.appendChild(s);
    }
    N.strip.dataset.n = String(k.rows.length); N.strip.dataset.key = k.rows.map(r => r.key).join(",");
    mk.stripKey = "";
  }
  if (!mk.stripOn) { N.strip.classList.remove("mkHidden"); mk.stripOn = true; mk.stripKey = ""; }
  // laid out when the screen, the view or the buttons change; its state every frame it changes
  let btns = ""; for (const id in BUTTONS) if (el[id] && !el[id].classList.contains("hidden")) btns += id[0] + id.length;
  const lay = innerWidth + "x" + innerHeight + (state.viewChase ? "c" : "s") + btns + "/" + k.rows.length;
  const st = k.i + "/" + k.done.map(d => d ? 1 : 0).join("") + (k.fin ? "f" : "");
  if (mk.stripKey === lay + "|" + st) return;
  const relay = !mk.stripKey.startsWith(lay + "|");
  mk.stripKey = lay + "|" + st;
  if (relay) mk.strip = mkStripBox(k.rows.length);
  const B = mk.strip, kids = N.strip.querySelectorAll(".mkIcon"), n = kids.length;
  const total = (n - 1) * B.icon + B.cur + (n - 1) * B.gap;
  let x = (B.x0 + B.x1) / 2 - total / 2;
  const cy = (B.y0 + B.y1) / 2;
  const band = N.strip.querySelector(".mkBand");
  if (band) { const p = MK.strip.pad, hb = Math.max(B.icon, B.cur) / 2 + p; band.style.left = (x - p) + "px"; band.style.width = (total + 2 * p) + "px"; band.style.top = (cy - hb) + "px"; band.style.height = (2 * hb) + "px"; }
  for (let i = 0; i < n; i++) {
    const cur = i === k.i && !k.fin, s = cur ? B.cur : B.icon, e = kids[i];
    e.style.left = x + "px"; e.style.top = (cy - s / 2) + "px"; e.style.width = s + "px"; e.style.height = s + "px";
    e.classList.toggle("cur", cur); e.classList.toggle("done", !!k.done[i]);
    x += s + B.gap;
  }
}
// the bands the mission's cameras keep clear (px rects), each with which edge of the picture it bites
function mkBands() {
  const out = [];
  if (mk.stripOn && mk.strip) out.push({ name: "strip", x0: mk.strip.x0, x1: mk.strip.x1, y0: mk.strip.y0, y1: mk.strip.y1 + MK.strip.pad, edge: "top" });
  if (mk.sightOn && mk.sight) out.push({ name: "sight", x0: mk.sight.cx - mk.sight.R - MK.strip.pad, x1: mk.sight.cx + mk.sight.R + MK.strip.pad, y0: mk.sight.cy - mk.sight.R - MK.strip.pad, y1: mk.sight.cy + mk.sight.R + MK.strip.pad, edge: mk.sight.edge });
  return out;
}
function mkBandsKey() { return (mk.stripOn && mk.strip ? "S" + Math.round(mk.strip.y1) : "") + (mk.sightOn && mk.sight ? "I" + Math.round(mk.sight.cx) + "," + Math.round(mk.sight.cy) + "," + Math.round(mk.sight.R) : ""); }
// the sight's place in the picture he can see (`rect`, px): at the side on a wide screen, at the bottom on a tall one
function mkSightPlace(rect, size, sizePx) {
  const w = rect.x1 - rect.x0, h = rect.y1 - rect.y0, wide = w > h;
  const D = clamp(size * 2 * Math.min(w, h), sizePx[0], sizePx[1]), R = D / 2, p = MK.strip.pad;
  return wide ? { cx: rect.x1 - p - R, cy: (rect.y0 + rect.y1) / 2, R, edge: "right" } : { cx: (rect.x0 + rect.x1) / 2, cy: rect.y1 - p - R, R, edge: "bottom" };
}
function mkSightShow(on, place) {
  const N = mkNodes();
  if (!N.sight) return;
  if (on && place) mk.sight = place;
  if (on !== mk.sightOn) { mk.sightOn = on; N.sight.classList.toggle("mkHidden", !on); }
}
// the sight's picture: the mark (a knob of radius `markPx` px, step 3's handle) at (mx, my) (in radii, +y up), the
// socket of radius rIn (step 3's dashed socket), green once in, the snares' twist (0 open .. 1 shut)
function mkSightDraw(mx, my, rIn, green, twist, pulse, markPx) {
  const N = mkNodes(), S = mk.sight;
  if (!N.sight || !S) return;
  N.sight.setAttribute("transform", `translate(${S.cx.toFixed(1)} ${S.cy.toFixed(1)}) scale(${(S.R / 100).toFixed(4)})`);
  N.sBig.setAttribute("r", (rIn * 100).toFixed(1)); if (N.sBigE) N.sBigE.setAttribute("r", (rIn * 100).toFixed(1));
  N.sight.classList.toggle("green", !!green);
  // (the knob's own circle is r 20 in its units; the sight's units are R / 100 px)
  const ks = (markPx || 20 * S.R / 100) * 100 / S.R / 20;
  N.sMark.setAttribute("transform", `translate(${(mx * 100).toFixed(1)} ${(-my * 100).toFixed(1)}) scale(${(ks * (1 + (pulse || 0))).toFixed(3)})`);
  N.sSnares.setAttribute("transform", `rotate(${(twist * 60).toFixed(1)})`);
  N.sSnares.style.opacity = String(0.35 + 0.65 * twist);
}
// the target rings: one per target ({ x, y } px; `off` skipped), pulsing (harder from t1)
function mkRingsDraw(k, ts, t) {
  const N = mkNodes();
  if (!N.layer) return;
  const r = mkHitR(), P = MK.pulse, amp = k && k.lvl >= 1 ? P.strong : P.base, s = 1 + amp * Math.sin(t * P.rate);
  for (let i = 0; i < N.rings.length; i++) {
    const R = N.rings[i], tg = ts && ts[i];
    const on = !!tg && !tg.off && isFinite(tg.x) && isFinite(tg.y);
    R.g.style.display = on ? "" : "none";
    if (!on) continue;
    R.g.setAttribute("transform", `translate(${tg.x.toFixed(1)} ${tg.y.toFixed(1)})`);
    const rr = (r - MK.ring.width / 2) * s;
    R.e.setAttribute("r", rr.toFixed(1)); R.l.setAttribute("r", rr.toFixed(1));
    R.l.setAttribute("stroke", tg.green ? "#36c46a" : "#f2f4f7");
  }
}
// the ghost hand (t3): a tap pressed on the target, a hold pressed and kept, a drag carried from (x, y) to (tx, ty);
// (v239 r5) a PULL pressed on (x, y), carried steadily to (tx, ty) over `dur` s -- the time his own held pull takes --
// and kept down there a moment: the finger never leaves the glass on the way
function mkGhostDraw(gh, t) {
  const N = mkNodes();
  if (!N.ghost) return;
  const on = !!gh;
  if (on !== mk.ghostOn) { mk.ghostOn = on; N.ghost.classList.toggle("mkHidden", !on); }
  if (!on) return;
  const G = MK.ghost, P = G.period, u = (t % P) / P;
  let x = gh.x, y = gh.y, press = 0, rip = 0;
  if (gh.kind === "tap") { const B = G.tap; press = u < B[0] ? u / B[0] : u < B[1] ? 1 : 0; rip = u >= B[0] && u < B[2] ? (u - B[0]) / (B[2] - B[0]) : 0; }
  else if (gh.kind === "hold") { press = u < G.hold ? u / G.hold : 1; rip = u >= G.hold ? (u - G.hold) / (1 - G.hold) : 0; }
  else if (gh.kind === "pull") {
    const D = Math.max(1e-3, gh.dur || 0), T = G.pullIn + D + G.pullRest, s = t % T;
    const k = clamp((s - G.pullIn) / D, 0, 1); x = gh.x + (gh.tx - gh.x) * k; y = gh.y + (gh.ty - gh.y) * k;
    press = s < G.pullIn ? s / G.pullIn : 1;
  }
  else { const B = G.drag, k = smoothstep(B[0], B[1], u); x = gh.x + (gh.tx - gh.x) * k; y = gh.y + (gh.ty - gh.y) * k; press = u < B[2] ? 1 : 0; }
  const S = G.size / 100;
  N.ghost.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
  N.gHand.setAttribute("transform", `scale(${(S * (1 - G.press * press)).toFixed(3)})`);
  N.gRip.setAttribute("r", (G.rip[0] + G.rip[1] * rip).toFixed(1)); N.gRip.style.opacity = String(rip > 0 ? 1 - rip : 0);
  if (N.gTrail) {
    const dragging = gh.kind === "drag" || gh.kind === "pull";
    N.gTrail.style.display = dragging ? "" : "none";
    if (dragging) N.gTrail.setAttribute("d", `M ${(gh.x - x).toFixed(1)} ${(gh.y - y).toFixed(1)} L 0 0`);
  }
}
// every frame of a mission that uses the kit: the strip, and the overlay's rings and ghost for the current step
function mkDraw(m, k, t) {
  const N = mkNodes();
  if (!k || k.fin) { mkHide(); return; }
  mkStripShow(k);
  if (N.layer && !mk.layerOn) { N.layer.classList.remove("mkHidden"); mk.layerOn = true; }
  const row = k.rows[k.i];
  const ts = k.phase === "do" && row.targets ? row.targets(m) : null;
  // (v239 r2, C5) the step's own cue: the plain ring is a TAP's only
  const cue = k.phase === "do" && row.cue ? row.cue(m, ts) : null;
  mk.cue = cue;
  mkRingsDraw(k, cue && cue.kind === "tap" ? ts : null, t);
  mkCuesDraw(k, cue, ts, t);
  const gh = k.phase === "do" && k.lvl >= 3 && !state.touching && row.ghost ? row.ghost(m) : null;
  mkGhostDraw(gh, k.idle - MK.ladder.t3);
  mkNumPlace();
}
// the big numeral kept clear of the strip while the strip is up (placed every frame it is up, so a turn of the screen
// or the view moving the strip moves it too); given back to its own place when the kit is hidden
function mkNumPlace() {
  const e = el.bigNum; if (!e || !mk.stripOn || !mk.strip) return;
  const W = innerWidth, H = innerHeight, b = MK.num.beat, k0 = mk.numK || 1;
  // (its size as drawn at its own font: what it would be at each step of `shrink`)
  const w1 = e.offsetWidth / k0, h1 = e.offsetHeight / k0;
  // (v239 r2, C3) the first place that keeps it clear of what he holds (mk.numAvoid: a touch radius round his target,
  // and the thing's drawn box) -- its own places first, then a finer search under the strip; at its own size first,
  // smaller (`shrink`) only where nothing at that size is clear; with nothing to avoid, its own place and size
  // (v239 r6, the render-critic: it was drawn over the camera button on the iPad) and, where the mission gives them,
  // off every button shown this frame (`A.btns`, px boxes) -- measured each time it is placed, never a per-screen place
  const A = mk.numAvoid, Q = MK.place;
  let bx = W / 2, by = H * MK.num.top, bk = 1, best = -Infinity;
  const place = (k) => {
    const hw = w1 * k * b / 2, hh = h1 * k * b / 2, yMin = mk.strip.y1 + MK.num.gap + hh;
    let yMax = H - hh - 4;
    if (el.dash && el.dash.offsetHeight) { const d = el.dash.getBoundingClientRect(); if (d.height > 0 && d.top > yMin) yMax = Math.min(yMax, d.top - hh - 2); }
    if (!A) { bx = W / 2; by = Math.min(yMax, Math.max(H * MK.num.top, yMin)); bk = k; best = 0; return true; }
    const at = (x, y) => {
      x = clamp(x, hw + 4, W - hw - 4); y = Math.min(yMax, Math.max(yMin, y));
      const dt = Math.hypot(x - A.x, y - A.y) - A.r - Math.max(hw, hh), B = A.box;
      let clear = Math.min(dt, Math.max(B.x0 - (x + hw), (x - hw) - B.x1, B.y0 - (y + hh), (y - hh) - B.y1));
      if (A.btns) for (const b of A.btns) clear = Math.min(clear, Math.max(b.x0 - (x + hw), (x - hw) - b.x1, b.y0 - (y + hh), (y - hh) - b.y1));
      if (clear > best) { best = clear; bx = x; by = y; bk = k; }
      return clear >= 0;
    };
    for (const fy of Q.ys) for (const fx of Q.xs) if (at(W * fx, H * fy)) return true;
    for (let gy = 0; gy <= 8; gy++) for (let gx = 0; gx <= 8; gx++) if (at(W * gx / 8, yMin + (yMax - yMin) * gy / 8)) return true;
    return false;
  };
  for (const k of Q.shrink) if (place(k)) break;
  const sx = bx.toFixed(0) + "px", sy = by.toFixed(0) + "px";
  if (e.style.top !== sy) e.style.top = sy;
  if (e.style.left !== sx) e.style.left = sx;
  if (bk !== k0) {
    if (!mk.numFont) mk.numFont = parseFloat(getComputedStyle(e).fontSize) / k0;
    e.style.fontSize = bk === 1 ? "" : (mk.numFont * bk).toFixed(1) + "px";
    mk.numK = bk;
  }
  mk.numPlaced = true;
}
// nothing of the kit left drawn
function mkHide() {
  const N = mkNodes();
  if (N.strip && mk.stripOn) { N.strip.classList.add("mkHidden"); }
  if (N.layer && mk.layerOn) N.layer.classList.add("mkHidden");
  mk.stripOn = false; mk.layerOn = false; mk.stripKey = "";
  mkSightShow(false);
  if (N.ghost && mk.ghostOn) { N.ghost.classList.add("mkHidden"); }
  mk.ghostOn = false;
  for (const R of N.rings || []) R.g.style.display = "none";
  if (mk.numPlaced && el.bigNum) { el.bigNum.style.top = ""; el.bigNum.style.left = ""; el.bigNum.style.fontSize = ""; mk.numK = 1; mk.numFont = 0; mk.numPlaced = false; }
  mkCuesHide(); mk.numAvoid = null;
}
// the kit's DOM nodes, by id (the leave matrix names each)
// ---- (v239 r2, C5) one cue per gesture, pictures only (each step's row says which: `cue(m, ts)`) -------------------
//   hold  -- a ring on the target that FILLS round as he holds (the step's own progress)
//   tap   -- the target's ring, and a ripple that pops out of it again and again
//   along -- a track from the thing the way it goes, chevrons running along it the way to pull
//   to    -- a handle on what he moves and a socket where it goes
//   dest  -- where the ship goes (a bullseye on the place) and a track to it from where the ship is, chevrons along it
//   sight -- the sight is its own picture (step 4)
const MK_CUE_IDS = ["mkCueHold", "mkCueTap", "mkCueTrack", "mkCueTo", "mkCueDest"];
function mkCueNodes() {
  const N = mkNodes();
  if (N.cue) return N.cue;
  const q = (id) => document.getElementById(id);
  const C = N.cue = { on: {} };
  const h = q("mkCueHold"); if (h) C.hold = { g: h, base: h.querySelector(".base"), edge: h.querySelector(".edge"), fill: h.querySelector(".fill") };
  const t = q("mkCueTap"); if (t) C.tap = { g: t, pops: [...t.querySelectorAll(".pop")] };
  const k = q("mkCueTrack"); if (k) C.track = { g: k, edge: k.querySelector(".edge"), line: k.querySelector(".line"), chevs: [...k.querySelectorAll(".chev")] };
  const o = q("mkCueTo"); if (o) C.to = { g: o, socket: o.querySelector(".socket"), sEdge: o.querySelector(".sedge"), handle: o.querySelector(".handle") };
  const d = q("mkCueDest"); if (d) C.dest = { g: d, rings: [...d.querySelectorAll(".bull")] };
  return C;
}
function mkCueShow(C, id, part, on) {
  if (!part) return false;
  if (!!C.on[id] !== on) { C.on[id] = on; part.g.classList.toggle("mkHidden", !on); }
  return on;
}
function mkTrackDraw(T, tr, t) {
  const Q = MK.cue, dx = tr.x1 - tr.x0, dy = tr.y1 - tr.y0, len = Math.hypot(dx, dy);
  const d = `M ${tr.x0.toFixed(1)} ${tr.y0.toFixed(1)} L ${tr.x1.toFixed(1)} ${tr.y1.toFixed(1)}`;
  T.edge.setAttribute("d", d); T.line.setAttribute("d", d);
  const ang = Math.atan2(dy, dx) * 180 / Math.PI, n = T.chevs.length;
  // (the chevrons run from the thing toward where it goes, `rate` px a second, `gap` apart, fading at both ends)
  for (let i = 0; i < n; i++) {
    const c = T.chevs[i];
    if (len < Q.chev) { c.style.display = "none"; continue; }
    const s = ((t * Q.rate + i * Q.gap) % (n * Q.gap)), u = s / Math.max(len, 1);
    if (u > 1) { c.style.display = "none"; continue; }
    c.style.display = "";
    c.setAttribute("transform", `translate(${(tr.x0 + dx * u).toFixed(1)} ${(tr.y0 + dy * u).toFixed(1)}) rotate(${ang.toFixed(1)}) scale(${(Q.chev / 20).toFixed(3)})`);
    c.style.opacity = String(Math.min(1, u * 6, (1 - u) * 6).toFixed(2));
  }
}
// every frame: the current step's cue (none in its payoff); `ts` its targets this frame
function mkCuesDraw(k, c, ts, t) {
  const C = mkCueNodes(), Q = MK.cue, R = mkHitR() - MK.ring.width / 2, P = MK.pulse;
  const kind = c ? c.kind : null;
  const amp = k && k.lvl >= 1 ? P.strong : P.base, s = 1 + amp * Math.sin(t * P.rate);
  // hold: the ring fills as he holds
  if (mkCueShow(C, "mkCueHold", C.hold, kind === "hold" && isFinite(c.x) && isFinite(c.y))) {
    const H = C.hold, r = R * s, circ = 2 * Math.PI * r, f = clamp(c.fill || 0, 0, 1);
    H.g.setAttribute("transform", `translate(${c.x.toFixed(1)} ${c.y.toFixed(1)})`);
    for (const e of [H.base, H.edge, H.fill]) e.setAttribute("r", r.toFixed(1));
    H.fill.setAttribute("stroke-dasharray", `${(f * circ).toFixed(1)} ${circ.toFixed(1)}`);
  }
  // tap: a ripple popping out of each target's ring
  if (mkCueShow(C, "mkCueTap", C.tap, kind === "tap" && !!ts)) {
    const u = (t % Q.popT) / Q.popT;
    for (let i = 0; i < C.tap.pops.length; i++) {
      const e = C.tap.pops[i], tg = ts[i], on = !!tg && !tg.off;
      e.style.display = on ? "" : "none"; if (!on) continue;
      e.setAttribute("cx", tg.x.toFixed(1)); e.setAttribute("cy", tg.y.toFixed(1));
      e.setAttribute("r", (R * (1 + (Q.pop - 1) * u)).toFixed(1)); e.style.opacity = (1 - u).toFixed(2);
    }
  }
  // along, dest: the track with its chevrons
  const tr = (kind === "along" || kind === "dest") && c.track;
  if (mkCueShow(C, "mkCueTrack", C.track, !!tr)) mkTrackDraw(C.track, tr, t);
  // to: a handle on what he moves, a socket where it goes
  if (mkCueShow(C, "mkCueTo", C.to, kind === "to" && !!c.socket && !!c.handle)) {
    const O = C.to;
    for (const e of [O.socket, O.sEdge]) { e.setAttribute("cx", c.socket.x.toFixed(1)); e.setAttribute("cy", c.socket.y.toFixed(1)); e.setAttribute("r", (R * s).toFixed(1)); }
    O.handle.setAttribute("transform", `translate(${c.handle.x.toFixed(1)} ${c.handle.y.toFixed(1)}) scale(${(Q.handle / 20).toFixed(3)})`);
  }
  // dest: a bullseye on the place the ship goes
  if (mkCueShow(C, "mkCueDest", C.dest, kind === "dest" && !!c.dest)) {
    const rr = [R * Q.bull[0] * s, R * Q.bull[1]];
    C.dest.rings.forEach((e, i) => { e.setAttribute("cx", c.dest.x.toFixed(1)); e.setAttribute("cy", c.dest.y.toFixed(1)); e.setAttribute("r", rr[Math.min(i, 1)].toFixed(1)); });
  }
}
function mkCuesHide() {
  const C = mkCueNodes();
  for (const [id, part] of [["mkCueHold", C.hold], ["mkCueTap", C.tap], ["mkCueTrack", C.track], ["mkCueTo", C.to], ["mkCueDest", C.dest]]) mkCueShow(C, id, part, false);
  mk.cue = null;
}
const MK_NODE_IDS = ["mkStrip", "mkLayer", "mkSight", "mkGhost"].concat(MK_CUE_IDS);
