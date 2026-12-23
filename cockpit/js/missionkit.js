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
//
// WHERE A THING GOES (v252, the parent: "can't see where it goes, or the shape doesn't match"). A drag-to cue ({ kind:
// "to" }) whose row gives `shape` (mkSeatAt: the thing's own geometry at the pose it will sit in, projected and traced)
// is drawn as THAT outline -- the thing's own silhouette, its size and its turn -- not a round socket; the reach fit
// (mkReachPts) keeps every point of it in the safe rect. A shape built into the world for a thing to go in is made the
// same way (mkSeatFlat: the thing's outline seen along the face it goes into). drag_shape_checks holds both, every step.
// THE MARKED PLACE IS THE PLACE (v252 r2, the review): each drag-to step has ONE seat point (the act's `...SeatW`
// function) -- the outline is built there, the cue's socket and the ghost hand's end are it, the help carries the
// thing to it, and the let-go (mkSeatTake) takes the thing within snapK touch radii of it OR anywhere inside the
// outline drawn. The reach fit keeps that point (at its touch radius) as well as the outline. DS5 drops each thing on
// its outline's middle and edge by a real finger drag, every step, the iPad both ways, seat and chase.
// ---------------------------------------------------------------------------
const MK = TUNE.shuttle.mission.kit;
const mk = { noLadder: false, nodes: null, stripKey: "", strip: null, sight: null, sightOn: false, stripOn: false, layerOn: false, ghostOn: false, numPlaced: false, cue: null, numAvoid: null, numK: 1, numFont: 0, keep: false };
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
    N.sSnares = N.sight.querySelector(".snares"); N.sTicks = N.sight.querySelector(".ticks"); N.sHx = N.sight.querySelector(".hx");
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
// (v243, the v242 lesson "a tap's area is the whole picture, not a 48 px middle") a target's own radius: the kit's, or
// wider when the act says its thing is drawn wider (`t.r` px) -- its ring is drawn round it at that radius too
function mkTR(t) { return Math.max(mkHitR(), (t && t.r) || 0); }
function mkNearest(ts, x, y) {
  let best = -1, bd = Infinity;
  for (let i = 0; i < ts.length; i++) { const t = ts[i]; if (!t || t.off) continue; const d = Math.hypot(t.x - x, t.y - y); if (d <= mkTR(t) && d / mkTR(t) < bd) { bd = d / mkTR(t); best = i; } }
  return best;
}
// a TAP: landed on a target (the nearest), lifted inside the same one's radius; the index, on the lift's frame
function mkTap(k, g, ts) {
  if (g.down) k.tapIdx = k.land ? mkNearest(ts, k.land.x, k.land.y) : -1;
  if (!g.up) return -1;
  const i = k.tapIdx; k.tapIdx = -1;
  if (i < 0 || !ts[i]) return -1;
  return Math.hypot(ts[i].x - k.now.x, ts[i].y - k.now.y) <= mkTR(ts[i]) ? i : -1;
}
// a HOLD: the finger down inside a target now -- or kept on the one it was inside, while it stays down and within
// `hit.keep` of its radius (the camera eases to each step's framing, and a ring can slide out from under a finger
// that has not moved; he is still holding the thing)
function mkHold(k, g, ts) {
  if (!g.touch) { k.holdIdx = -1; return -1; }
  const i = mkNearest(ts, k.now.x, k.now.y);
  if (i >= 0) { k.holdIdx = i; return i; }
  const j = k.holdIdx, t = j >= 0 ? ts[j] : null;
  if (t && !t.off && Math.hypot(t.x - k.now.x, t.y - k.now.y) <= mkTR(t) * MK.hit.keep) return j;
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
// (v244: `Sx` the strip's sizes for a run that gives its own -- the big flight's bigger act pictures; else the kit's)
function mkStripBox(n, Sx) {
  const W = innerWidth, H = innerHeight, S = Sx || MK.strip;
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
function mkStripShow(k, m) {
  const N = mkNodes();
  if (!N.strip) return;
  // (v240, QUEUE note b) a row's picture may be the play's own (`icon` a function of the act): the drum's step 7 is its skirt
  const icon = (r) => typeof r.icon === "function" ? r.icon(m) : r.icon;
  const key = k.rows.map(r => r.key + (typeof r.icon === "function" ? ":" + icon(r).length : "")).join(",");
  if (N.strip.dataset.n !== String(k.rows.length) || !N.strip.querySelector(".mkIcon") || N.strip.dataset.key !== key) {
    N.strip.innerHTML = "";
    const band = document.createElement("span"); band.className = "mkBand"; N.strip.appendChild(band);
    for (const r of k.rows) {
      const s = document.createElement("span");
      s.className = "mkIcon"; s.dataset.k = r.key;
      s.innerHTML = icon(r) + '<svg class="mkStar" viewBox="0 0 40 40"><path d="M20 3 L25 14.5 L37.5 15.5 L28 24 L31 36.5 L20 30 L9 36.5 L12 24 L2.5 15.5 L15 14.5 Z" fill="#ffd23e" stroke="#7a5a08" stroke-width="2.5" stroke-linejoin="round"/></svg>';
      N.strip.appendChild(s);
    }
    N.strip.dataset.n = String(k.rows.length); N.strip.dataset.key = key;
    mk.stripKey = "";
  }
  if (!mk.stripOn) { N.strip.classList.remove("mkHidden"); mk.stripOn = true; mk.stripKey = ""; }
  // laid out when the screen, the view or the buttons change; its state every frame it changes
  let btns = ""; for (const id in BUTTONS) if (el[id] && !el[id].classList.contains("hidden")) btns += id[0] + id.length;
  const lay = innerWidth + "x" + innerHeight + (state.viewChase ? "c" : "s") + btns + "/" + k.rows.length + (k.strip ? "/B" : "");
  const st = k.i + "/" + k.done.map(d => d ? 1 : 0).join("") + (k.fin ? "f" : "");
  if (mk.stripKey === lay + "|" + st) return;
  const relay = !mk.stripKey.startsWith(lay + "|");
  mk.stripKey = lay + "|" + st;
  if (relay) mk.strip = mkStripBox(k.rows.length, k.strip);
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
  const o = wide ? { cx: rect.x1 - p - R, cy: (rect.y0 + rect.y1) / 2, R, edge: "right" } : { cx: (rect.x0 + rect.x1) / 2, cy: rect.y1 - p - R, R, edge: "bottom" };
  // (v244, the reach) never nearer the screen's edge than the reach's margin
  const M = MK.reach.margin + R;
  o.cx = Math.max(M, Math.min(innerWidth - M, o.cx)); o.cy = Math.max(M, Math.min(innerHeight - M, o.cy));
  return o;
}
function mkSightShow(on, place, mode) {
  const N = mkNodes();
  if (!N.sight) return;
  if (on && place) mk.sight = place;
  // (v240) the dock's sight: crosses (his and the station's), no knob, no snares
  if (on) { const d = mode === "dock"; if (d !== !!mk.sightDock) { mk.sightDock = d; N.sight.classList.toggle("dock", d); } }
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
    const rr = (Math.max(r, tg.r || 0) - MK.ring.width / 2) * s;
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
    const k = clamp((s - G.pullIn) / D, 0, 1); const p = mkGhostAt(gh, k); x = p.x; y = p.y;
    press = s < G.pullIn ? s / G.pullIn : 1;
    gh.k = k;
  }
  else { const B = G.drag, k = smoothstep(B[0], B[1], u); x = gh.x + (gh.tx - gh.x) * k; y = gh.y + (gh.ty - gh.y) * k; press = u < B[2] ? 1 : 0; }
  const S = G.size / 100;
  N.ghost.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
  N.gHand.setAttribute("transform", `scale(${(S * (1 - G.press * press)).toFixed(3)})`);
  N.gRip.setAttribute("r", (G.rip[0] + G.rip[1] * rip).toFixed(1)); N.gRip.style.opacity = String(rip > 0 ? 1 - rip : 0);
  if (N.gTrail) {
    const dragging = gh.kind === "drag" || gh.kind === "pull";
    N.gTrail.style.display = dragging ? "" : "none";
    // (v240, the smaller list) a held pull's trail is filled, solid behind the hand: how much of the part it has pulled
    N.gTrail.classList.toggle("fill", gh.kind === "pull");
    // (v240) along a path, the trail is the way the hand has come along it
    if (dragging && gh.path && gh.kind === "pull") { let d = "", acc = 0; const P = gh.path, want = (gh.k || 0) * mkPathLen(P); d = `M ${(P[0].x - x).toFixed(1)} ${(P[0].y - y).toFixed(1)}`; for (let i = 1; i < P.length; i++) { const l = Math.hypot(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y); if (acc + l >= want) break; acc += l; d += ` L ${(P[i].x - x).toFixed(1)} ${(P[i].y - y).toFixed(1)}`; } N.gTrail.setAttribute("d", d + " L 0 0"); }
    else if (dragging) N.gTrail.setAttribute("d", `M ${(gh.x - x).toFixed(1)} ${(gh.y - y).toFixed(1)} L 0 0`);
  }
}
// every frame of a mission that uses the kit: the strip, and the overlay's rings and ghost for the current step
function mkDraw(m, k, t) {
  const N = mkNodes();
  if (!k || k.fin) { mkHide(); return; }
  mkStripShow(k, m);
  if (N.layer && !mk.layerOn) { N.layer.classList.remove("mkHidden"); mk.layerOn = true; }
  const row = k.rows[k.i];
  // (v244 r2) `m.kitWait`: the act's camera is still coming -- nothing of the step drawn yet
  const ts = k.phase === "do" && !m.kitWait && row.targets ? row.targets(m) : null;
  // (v239 r2, C5) the step's own cue: the plain ring is a TAP's only
  const cue = k.phase === "do" && !m.kitWait && row.cue ? row.cue(m, ts) : null;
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
  // (v240, QUEUE note f) the place and size are CHOSEN ONCE, at the 3, and held for the 2 and the 1 (a fresh 3 chooses
  // again; a turn of the screen or the kit's bands moving too): a numeral that jumped about between beats was the bug
  const txt = e.textContent, hk = W + "x" + H + "/" + mkBandsKey(), H0 = mk.numHold;
  if (A && H0 && H0.key === hk && !(txt === "3" && mk.numTxt !== "3")) { bx = H0.x; by = H0.y; bk = H0.k; }
  else { for (const k of Q.shrink) if (place(k)) break; mk.numHold = A ? { x: bx, y: by, k: bk, key: hk } : null; }
  mk.numTxt = txt;
  if (!e.classList.contains("mkNum")) e.classList.add("mkNum");   // (note f: its dark outline, the kit's numeral only)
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
// nothing of the kit left drawn. (v244) While the big flight's own run holds the kit (`mk.keep`: its legs and its final,
// between acts), an act that is over -- whose frame hides the kit every frame -- leaves it up; the big flight's own hide
// (`force`) and every way out (the house, a reset, in pieces: shuttlemission.js shmBigOff) clear the hold first
function mkHide(force) {
  if (mk.keep && !force) return;
  mk.keep = false;
  const N = mkNodes();
  if (N.strip && mk.stripOn) { N.strip.classList.add("mkHidden"); }
  if (N.layer && mk.layerOn) N.layer.classList.add("mkHidden");
  mk.stripOn = false; mk.layerOn = false; mk.stripKey = "";
  mkSightShow(false);
  if (N.ghost && mk.ghostOn) { N.ghost.classList.add("mkHidden"); }
  mk.ghostOn = false;
  for (const R of N.rings || []) R.g.style.display = "none";
  if (mk.numPlaced && el.bigNum) { el.bigNum.style.top = ""; el.bigNum.style.left = ""; el.bigNum.style.fontSize = ""; el.bigNum.classList.remove("mkNum"); mk.numK = 1; mk.numFont = 0; mk.numPlaced = false; }
  mk.numHold = null; mk.numTxt = "";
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
  const o = q("mkCueTo"); if (o) C.to = { g: o, socket: o.querySelector(".socket"), sEdge: o.querySelector(".sedge"), handle: o.querySelector(".handle"), shape: o.querySelector(".shape"), shEdge: o.querySelector(".shedge") };
  const d = q("mkCueDest"); if (d) C.dest = { g: d, rings: [...d.querySelectorAll(".bull")] };
  return C;
}
function mkCueShow(C, id, part, on) {
  if (!part) return false;
  if (!!C.on[id] !== on) { C.on[id] = on; part.g.classList.toggle("mkHidden", !on); }
  return on;
}
function mkTrackDraw(T, tr, t) {
  if (tr.pts && tr.pts.length > 2) return mkTrackDrawPath(T, tr.pts, t);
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
    const H = C.hold, r = Math.max(R, (c.r || 0) - MK.ring.width / 2) * s, circ = 2 * Math.PI * r, f = clamp(c.fill || 0, 0, 1);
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
      e.setAttribute("r", (Math.max(R, (tg.r || 0) - MK.ring.width / 2) * (1 + (Q.pop - 1) * u)).toFixed(1)); e.style.opacity = (1 - u).toFixed(2);
    }
  }
  // along, dest: the track with its chevrons
  const tr = (kind === "along" || kind === "dest") && c.track;
  if (mkCueShow(C, "mkCueTrack", C.track, !!tr)) mkTrackDraw(C.track, tr, t);
  // to: a handle on what he moves, a socket where it goes -- (v252) drawn as the thing's own outline where the act gives
  // one (`shape`, mkSeatShape's px points: still, its dashes running), else the round socket
  if (mkCueShow(C, "mkCueTo", C.to, kind === "to" && !!c.socket && !!c.handle)) {
    const O = C.to, sp = c.shape && c.shape.length > 2 ? c.shape : null;
    for (const e of [O.socket, O.sEdge]) { e.style.display = sp ? "none" : ""; if (!sp) { e.setAttribute("cx", c.socket.x.toFixed(1)); e.setAttribute("cy", c.socket.y.toFixed(1)); e.setAttribute("r", (R * s).toFixed(1)); } }
    if (O.shape) {
      const d = sp ? mkPathD(sp) : "";
      for (const e of [O.shape, O.shEdge]) { e.style.display = sp ? "" : "none"; if (sp) e.setAttribute("d", d); }
      if (sp) O.shape.style.strokeDashoffset = (-(t * MK.shape.dashRate) % 1000).toFixed(1);
      O.shape.classList.toggle("bright", !!(sp && c.bright));   // (v252 r2) a dark seat (the telescope's door) gets the brighter fill
    }
    O.handle.setAttribute("transform", `translate(${c.handle.x.toFixed(1)} ${c.handle.y.toFixed(1)}) scale(${(Q.handle / 20).toFixed(3)})`);
    // (v240) `ring`: what he moves is the thing itself (a bag) -- the handle a hollow ring round it, never a disc over it
    O.handle.classList.toggle("ring", !!c.ring);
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

// ---- (v252) THE SHAPE (the parent, 2026-12-13: "sometimes the shape doesn't match the thing"). Where a thing goes is
// drawn as the thing's OWN outline, as it will sit there: mkSeatShape(geo, M) projects the thing's own geometry placed
// with M (its world matrix once dropped -- the act's seat, turned and sized as it is drawn there), fills it onto a small
// grid, and traces round it -- px points (one shared list, read at once), or null when any of it is behind the camera.
// A drag-to cue giving `shape` has its socket drawn as that outline (mkCuesDraw), and the reach fits it whole
// (mkReachPts). mkSeatFlat builds the act's own shape in the world the same way: the thing's outline seen along an axis.
// Checked by scripts/drag_shape_checks.js (DS2: the drawn outline against the thing rasterized at its seat).
const MKS = MK.shape;
const mkSS = { v: new THREE.Vector3(), xy: new Float32Array(0), mask: new Uint8Array(MKS.grid * MKS.grid), cells: new Int32Array(MKS.grid * MKS.grid * 4), out: [], M: new THREE.Matrix4(), S: new THREE.Vector3() };
for (let i = 0; i < MKS.pts + 2; i++) mkSS.out.push({ x: 0, y: 0 });
const MK_D8 = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
// the outer edge of a filled grid (w x h), traced clockwise from its first cell: cells (x, y) into `out`, their count
function mkTraceMask(m, w, h, out) {
  let s = -1;
  for (let i = 0; i < w * h; i++) if (m[i]) { s = i; break; }
  if (s < 0) return 0;
  const at = (x, y) => x >= 0 && y >= 0 && x < w && y < h && m[y * w + x] === 1;
  let x = s % w, y = (s / w) | 0, d = 0, n = 0;
  const sx = x, sy = y, cap = out.length / 2;
  while (n < cap) {
    out[2 * n] = x; out[2 * n + 1] = y; n++;
    let nd = -1;
    for (let k = 0; k < 8; k++) { const t = (d + 6 + k) % 8; if (at(x + MK_D8[t][0], y + MK_D8[t][1])) { nd = t; break; } }
    if (nd < 0) break;
    x += MK_D8[nd][0]; y += MK_D8[nd][1]; d = nd;
    if (x === sx && y === sy) break;
  }
  return n;
}
// the thing's outline on the screen (px), its geometry drawn with world matrix M
function mkSeatShape(geo, M) {
  const pa = geo && geo.attributes.position; if (!pa) return null;
  const idx = geo.index, nI = idx ? idx.count : pa.count, S = mkSS, G = MKS.grid, W = innerWidth, H = innerHeight;
  if (S.xy.length < pa.count * 2) S.xy = new Float32Array(pa.count * 2);
  camera.updateMatrixWorld();
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (let i = 0; i < pa.count; i++) {
    S.v.fromBufferAttribute(pa, i).applyMatrix4(M).project(camera);
    if (!(S.v.z < 1) || !isFinite(S.v.x) || !isFinite(S.v.y)) return null;
    const x = (S.v.x + 1) / 2 * W, y = (1 - S.v.y) / 2 * H; S.xy[2 * i] = x; S.xy[2 * i + 1] = y;
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  const c = Math.max(x1 - x0, y1 - y0, 1) / (G - 4), ox = x0 - 2 * c, oy = y0 - 2 * c, m = S.mask, P = S.xy;
  m.fill(0);
  for (let t = 0; t + 2 < nI; t += 3) {
    const a = idx ? idx.getX(t) : t, b = idx ? idx.getX(t + 1) : t + 1, e = idx ? idx.getX(t + 2) : t + 2;
    const ax = (P[2 * a] - ox) / c, ay = (P[2 * a + 1] - oy) / c, bx = (P[2 * b] - ox) / c, by = (P[2 * b + 1] - oy) / c, ex = (P[2 * e] - ox) / c, ey = (P[2 * e + 1] - oy) / c;
    const dd = (bx - ax) * (ey - ay) - (by - ay) * (ex - ax); if (Math.abs(dd) < 1e-9) continue;
    const gx0 = Math.max(0, Math.floor(Math.min(ax, bx, ex))), gx1 = Math.min(G - 1, Math.ceil(Math.max(ax, bx, ex))), gy0 = Math.max(0, Math.floor(Math.min(ay, by, ey))), gy1 = Math.min(G - 1, Math.ceil(Math.max(ay, by, ey)));
    for (let gy = gy0; gy <= gy1; gy++) for (let gx = gx0; gx <= gx1; gx++) {
      const X = gx + 0.5, Y = gy + 0.5, w0 = ((bx - X) * (ey - Y) - (by - Y) * (ex - X)) / dd, w1 = ((ex - X) * (ay - Y) - (ey - Y) * (ax - X)) / dd;
      if (w0 >= 0 && w1 >= 0 && w0 + w1 <= 1) m[gy * G + gx] = 1;
    }
  }
  const n = mkTraceMask(m, G, G, S.cells); if (n < 3) return null;
  // (each traced cell's middle, pushed half a cell out from the shape's own middle: the outline round the cells, not
  // through their middles), every `step`-th one
  let mx = 0, my = 0; for (let i = 0; i < n; i++) { mx += S.cells[2 * i]; my += S.cells[2 * i + 1]; } mx /= n; my /= n;
  const step = Math.max(1, Math.ceil(n / MKS.pts)), out = S.out; let k = 0;
  for (let i = 0; i < n && k < out.length; i += step) {
    const cx = S.cells[2 * i] + 0.5, cy = S.cells[2 * i + 1] + 0.5, dx = cx - mx - 0.5, dy = cy - my - 0.5, dl = Math.hypot(dx, dy) || 1;
    out[k].x = ox + (cx + 0.5 * dx / dl) * c; out[k].y = oy + (cy + 0.5 * dy / dl) * c; k++;
  }
  const r = out.slice(0, k);
  return r;
}
// ... with M composed of a place, a turn and a size
function mkSeatAt(geo, pos, quat, scale) { return mkSeatShape(geo, mkSS.M.compose(pos, quat, mkSS.S.setScalar(scale))); }
// (v252 r2, the review: "the marked place must be the place") THE LET-GO onto a seat: the thing (its world point) let
// go on the place drawn for it goes in -- within k touch radii of the seat's middle, or anywhere inside the outline
// drawn there (`shape`, px). The act's ONE seat point owns the outline (mkSeatAt), this, the cue's socket and the
// ghost hand's end.
const mkTkA = { x: 0, y: 0, off: false }, mkTkB = { x: 0, y: 0, off: false };
function mkInPoly(P, x, y) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i].y > y) !== (P[j].y > y) && x < (P[j].x - P[i].x) * (y - P[i].y) / (P[j].y - P[i].y) + P[i].x) c = !c; return c; }
function mkSeatTake(thingW, seatW, shape, k) {
  shmPx(thingW, mkTkA); shmPx(seatW, mkTkB);
  if (mkTkA.off || mkTkB.off) return false;
  if (Math.hypot(mkTkA.x - mkTkB.x, mkTkA.y - mkTkB.y) <= k * mkHitR()) return true;
  return !!shape && shape.length > 2 && mkInPoly(shape, mkTkA.x, mkTkA.y);
}
function mkPathD(P) { let d = "M " + P[0].x.toFixed(1) + " " + P[0].y.toFixed(1); for (let i = 1; i < P.length; i++) d += " L " + P[i].x.toFixed(1) + " " + P[i].y.toFixed(1); return d + " Z"; }
// THE SHAPE IN THE WORLD: a flat shape that is the thing's own outline seen along one of its axes (`ax` 0 x, 1 y, 2 z):
// the convex hull of its geometry's points (the things are convex), fanned, lying in the plane through `ax` = 0
function mkSeatFlat(geo, ax) {
  const pa = geo.attributes.position, u = ax === 0 ? 2 : 0, w = ax === 1 ? 2 : 1, pts = [];
  const gc = (i, k) => k === 0 ? pa.getX(i) : k === 1 ? pa.getY(i) : pa.getZ(i);
  for (let i = 0; i < pa.count; i++) pts.push([gc(i, u), gc(i, w)]);
  pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = [];
  for (const p of pts) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 1e-9) lo.pop(); lo.push(p); }
  for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 1e-9) up.pop(); up.push(p); }
  const h = lo.slice(0, -1).concat(up.slice(0, -1)), pos = [], v = (p) => { const q = [0, 0, 0]; q[u] = p[0]; q[w] = p[1]; return q; };
  let cu = 0, cw = 0; for (const p of h) { cu += p[0] / h.length; cw += p[1] / h.length; }
  for (let i = 0; i < h.length; i++) { const a = h[i], b = h[(i + 1) % h.length]; pos.push(...v([cu, cw]), ...v(a), ...v(b)); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  return g;
}

// ---- (v240, A13) THE SHARED HELPERS, lifted out of the satellite (shuttlemission.js) so every act has one owner of each:
// the help's own clock, the hands-off sum, the cues, the pull along a line, the slide by the screen and its mapping, the
// snap, the camera's fit. Each is the satellite's code as it was, moved (its checks unchanged: the refactor's proof).
// the help, doing a part with him: from where it is when it (re)starts, over its own fixed time
function mkAssistU(m, dur, dt) {
  // (a fresh help when the last frame was not one of its own: a step's help that keeps no start point -- the choice --
  // runs on as well as one that does; a step's start point is dropped with it)
  if (m.aLastF !== frameCount - 1) { m.aFrom = null; m.aT = 0; }
  m.aLastF = frameCount;
  m.aT += dt;
  return clamp(m.aT / dur, 0, 1);
}
// the exact hands-off time of a whole act (A4): each step's minute of nothing, its help's own time, its payoff
function mkHandsOff(rows, arg) {
  let T = 0;
  for (const r of rows) T += MK.ladder.t4 + r.assistTime(arg) + r.pay;
  return T;
}
// the cues (C5): a hold's ring filling on its target, a tap's rings popping, a track from the thing `len` px along its line
function mkCueHold(ts, fill) { const t = ts && ts[0]; return !t || t.off ? null : { kind: "hold", x: t.x, y: t.y, fill: clamp(fill, 0, 1) }; }
function mkCueTap(m, ts) { const t = ts && ts.find(q => !q.off); return t ? { kind: "tap", x: t.x, y: t.y } : null; }
// (`run`: its chevrons run only while the thing can still move)
// (v240, the smaller list: its old floor of two chevrons ran the track past the part's end -- it ends where the part does)
function mkCueAlong(t, ax, len, run) { const L = Math.max(0, len); return { kind: "along", run: run !== false, track: { x0: t.x, y0: t.y, x1: t.x + ax.ux * L, y1: t.y + ax.uy * L } }; }
// (v239 r3, hold-to-go) his pull along a line on the screen: the drag (the stick: his finger from where it landed, by
// the screen -- right is +bank, UP is +pitch) along the line's way, if his finger is down and that is past the deadzone;
// else 0. Re-read every frame against the line as the camera draws it this frame (A4: the mapping re-measured)
function mkAlongStick(g, ax) {
  if (!g.touch || ax.off || !(ax.len > 1e-6)) return 0;
  const a = g.bank * ax.ux - g.pitch * ax.uy;
  return a >= MK.deadzone ? a : 0;
}
// his drag (the stick, by the screen) to a move in a plane whose two axes the screen draws as J (the dock's law)
function mkSlideBy(J, bank, pitch, rate, dt, out) {
  const mag = Math.min(1, Math.hypot(bank, pitch)), det = J[0] * J[3] - J[1] * J[2];
  let wa = (J[3] * bank - J[1] * pitch) / det, wb = (-J[2] * bank + J[0] * pitch) / det;
  const wn = Math.hypot(wa, wb);
  if (!(wn > 1e-9)) { out[0] = out[1] = 0; return out; }
  const k = rate * mag * dt / wn; out[0] = wa * k; out[1] = wb * k;
  return out;
}
// the mapping for the slide: where the screen draws a world point `a` and a step of one metre along each of the plane's
// two axes (`bx`, `by`: world points, each its own vector; all three are projected in place) -- J, written only when all
// three are in front of the camera and the two steps are not parallel on the screen
function mkMapping(J, a, bx, by) {
  camera.updateMatrixWorld();
  const hw = innerWidth / 2, hh = innerHeight / 2;
  a.project(camera); const ax = a.x * hw, ay = a.y * hh, az = a.z;
  bx.project(camera); const j0 = bx.x * hw - ax, j2 = bx.y * hh - ay, bz = bx.z;
  by.project(camera); const j1 = by.x * hw - ax, j3 = by.y * hh - ay;
  if (az < 1 && bz < 1 && by.z < 1 && Math.abs(j0 * j3 - j1 * j2) > 1e-6) { J[0] = j0; J[1] = j1; J[2] = j2; J[3] = j3; }
  return J;
}
const mkMapA = new THREE.Vector3(), mkMapB = new THREE.Vector3(), mkMapC = new THREE.Vector3();
// a snap: a thing carried from `from` to `to` by itself over `T` s, eased; `t` s into it
function mkSnapAt(from, to, t, T, out) { return out.copy(from).lerp(to, smoothstep(0, 1, clamp(t / T, 0, 1))); }
// THE CAMERA'S FIT: a camera looking along `fwd` (its up as near `up0` as it can be) placed so every point lands inside
// `rect` (ndc)
const mkFR = new THREE.Vector3(), mkFU = new THREE.Vector3(), mkFD = new THREE.Vector3();
function mkFit(fwd, up0, pts, rect, pos, look) {
  const tv = Math.tan(camera.fov * DEG / 2), th = tv * camera.aspect, n = pts.length;
  mkFR.crossVectors(fwd, up0).normalize(); mkFU.crossVectors(mkFR, fwd).normalize();
  look.set(0, 0, 0); for (const p of pts) look.add(p); look.multiplyScalar(1 / n);
  let D = 1; for (const p of pts) D = Math.max(D, p.distanceTo(look));
  D = D / Math.min(tv, th) * 1.5;
  const cx = (rect.x0 + rect.x1) / 2, cy = (rect.y0 + rect.y1) / 2, hx = (rect.x1 - rect.x0) / 2, hy = (rect.y1 - rect.y0) / 2;
  for (let it = 0; it < 8; it++) {
    pos.copy(look).addScaledVector(fwd, -D);
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const p of pts) {
      mkFD.subVectors(p, pos);
      const z = Math.max(1e-3, mkFD.dot(fwd)), x = mkFD.dot(mkFR) / (z * th), y = mkFD.dot(mkFU) / (z * tv);
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
    look.addScaledVector(mkFR, ((x0 + x1) / 2 - cx) * D * th).addScaledVector(mkFU, ((y0 + y1) / 2 - cy) * D * tv);
    D *= Math.max((x1 - x0) / 2 / hx, (y1 - y0) / 2 / hy);
  }
  pos.copy(look).addScaledVector(fwd, -D);
}
// ... and on from there until the points' extremes sit on `fill` of the rect (the passes the caller gives)
// (v239 r3: `near`, if given, the least depth any point may have -- a fill never carries the camera past its nearest
// thing; points far apart in depth, the climb's, were filled through the near one). After mkFit (its axes).
function mkFitFill(fwd, pts, rect, pos, look, passes, fill, near) {
  const tv = Math.tan(camera.fov * DEG / 2), th = tv * camera.aspect;
  const cx = (rect.x0 + rect.x1) / 2, cy = (rect.y0 + rect.y1) / 2, hx = (rect.x1 - rect.x0) / 2, hy = (rect.y1 - rect.y0) / 2;
  let D = pos.distanceTo(look);
  for (let it = 0; it < passes; it++) {
    pos.copy(look).addScaledVector(fwd, -D);
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const p of pts) {
      mkFD.subVectors(p, pos);
      const z = Math.max(1e-3, mkFD.dot(fwd)), x = mkFD.dot(mkFR) / (z * th), y = mkFD.dot(mkFU) / (z * tv);
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
    const zc = mkFD.subVectors(look, pos).dot(fwd);
    look.addScaledVector(mkFR, ((x0 + x1) / 2 - cx) * zc * th).addScaledVector(mkFU, ((y0 + y1) / 2 - cy) * zc * tv);
    D *= Math.max((x1 - x0) / 2 / hx, (y1 - y0) / 2 / hy) / fill;
    if (near > 0) for (const p of pts) D = Math.max(D, near - mkFD.subVectors(p, look).dot(fwd));
  }
  pos.copy(look).addScaledVector(fwd, -D);
}

// ---- (v240) what the dock's act added to the kit (every act may use them) ------------------------------------------
// (QUEUE note d) a finger CARRIED into a step -- down as the step begins, from the step before -- is not the step's drag
// until it has moved past `carryPx` from where it was then (a jittering finger stays the old step's); lifted, the next
// landing is the step's. v239's capture reset on the first 1 px of jitter.
function mkCarryBegin(k) { k.carried = !!state.touching; k.carryAt = null; }
function mkCarried(k, g) {
  if (!k.carried) return false;
  if (!g.touch) { k.carried = false; return true; }
  if (!k.carryAt) { k.carryAt = { x: g.now.x, y: g.now.y }; return true; }
  if (Math.hypot(g.now.x - k.carryAt.x, g.now.y - k.carryAt.y) > MK.carryPx) { k.carried = false; return false; }
  return true;
}
// a pull ROUND a curve: his finger's MOVE this frame along the track's way where it is now, in px a second, if it is at
// least `minSpeed` (else 0) -- the stick, measured from where he landed, cannot follow a circle
function mkAlongMotion(g, ax, dt, minSpeed) {
  if (!g.touch || g.down || ax.off || !(dt > 0)) return 0;
  const v = (g.dx * ax.ux + g.dy * ax.uy) / dt;
  return v >= minSpeed ? v : 0;
}
// the dock's sight: his cross at (mx, my) (radii, +y up), the station's cross in the middle, the ring of radius `ring`
// (radii) round it, green while it creeps; his cross `crossK` of the radius across (never under `markPx` px)
function mkSightCross(mx, my, ring, green, pulse, markPx, crossK) {
  const N = mkNodes(), S = mk.sight;
  if (!N.sight || !S) return;
  N.sight.setAttribute("transform", `translate(${S.cx.toFixed(1)} ${S.cy.toFixed(1)}) scale(${(S.R / 100).toFixed(4)})`);
  N.sBig.setAttribute("r", (ring * 100).toFixed(1)); if (N.sBigE) N.sBigE.setAttribute("r", (ring * 100).toFixed(1));
  N.sight.classList.toggle("green", !!green);
  // (the cross path is 100 units across at scale 1: crossK of the radius, never under markPx px)
  const ks = Math.max(crossK, markPx / S.R) * (1 + (pulse || 0));
  if (N.sHx) N.sHx.setAttribute("transform", `translate(${(mx * 100).toFixed(1)} ${(-my * 100).toFixed(1)}) scale(${ks.toFixed(3)})`);
}
// a polyline's length (px), and the point a share `u` along it
function mkPathLen(P) { let L = 0; for (let i = 1; i < P.length; i++) L += Math.hypot(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y); return L; }
const mkPathP = { x: 0, y: 0, a: 0 };
function mkPathAt(P, u) {
  const want = clamp(u, 0, 1) * mkPathLen(P); let acc = 0;
  for (let i = 1; i < P.length; i++) {
    const dx = P[i].x - P[i - 1].x, dy = P[i].y - P[i - 1].y, l = Math.hypot(dx, dy);
    if (acc + l >= want || i === P.length - 1) { const k = l > 1e-9 ? clamp((want - acc) / l, 0, 1) : 0; mkPathP.x = P[i - 1].x + dx * k; mkPathP.y = P[i - 1].y + dy * k; mkPathP.a = Math.atan2(dy, dx); return mkPathP; }
    acc += l;
  }
  mkPathP.x = P[0].x; mkPathP.y = P[0].y; mkPathP.a = 0; return mkPathP;
}
// the ghost hand's place a share `u` through its move (a pull along a path follows the path; else the straight line)
function mkGhostAt(gh, u) { if (gh.path && gh.path.length > 1) { const p = mkPathAt(gh.path, u); return { x: p.x, y: p.y }; } return { x: gh.x + (gh.tx - gh.x) * u, y: gh.y + (gh.ty - gh.y) * u }; }
// a curved track: the polyline, its chevrons running along it the way to pull, each turned to the curve where it is
function mkTrackDrawPath(T, P, t) {
  const Q = MK.cue;
  let d = `M ${P[0].x.toFixed(1)} ${P[0].y.toFixed(1)}`; for (let i = 1; i < P.length; i++) d += ` L ${P[i].x.toFixed(1)} ${P[i].y.toFixed(1)}`;
  T.edge.setAttribute("d", d); T.line.setAttribute("d", d);
  const len = mkPathLen(P), n = T.chevs.length;
  for (let i = 0; i < n; i++) {
    const c = T.chevs[i];
    if (len < Q.chev) { c.style.display = "none"; continue; }
    const s = ((t * Q.rate + i * Q.gap) % (n * Q.gap)), u = s / Math.max(len, 1);
    if (u > 1) { c.style.display = "none"; continue; }
    const p = mkPathAt(P, u);
    c.style.display = "";
    c.setAttribute("transform", `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${(p.a * 180 / Math.PI).toFixed(1)}) scale(${(Q.chev / 20).toFixed(3)})`);
    c.style.opacity = String(Math.min(1, u * 6, (1 - u) * 6).toFixed(2));
  }
}

// ---- (v244) THE REACH: everything he must touch is on the screen and clear (the parent, 2026-12-12, from his playtest:
// "the thing to drag sat in the top right, off the edge or under the strip or the buttons; one was under the fly-home
// button"). One owner for every act: the SAFE RECT (the screen less `reach.margin`, less every control shown, read from
// the live page); THE FIT (a step's camera corrected -- turned where it stands and pulled back along its look --
// until each target with its touch radius, the cue's track and where it goes sit in it); THE KEEP (a thing he carries
// never leaves it). Checked by scripts/touch_reach_checks.js at every step of every act, through the whole gesture.
const MKR = MK.reach;
const mkRect = { f: -1, key: "", r: { x0: 0, y0: 0, x1: 0, y1: 0 } };
// every control on the glass now (px boxes): the buttons, the strip and its band, the dials, the cockpit's frame
function mkControls() {
  const out = [], add = (e) => { if (!mkShown(e)) return; const r = e.getBoundingClientRect(); if (r.width > 1 && r.height > 1) out.push({ x0: r.left, y0: r.top, x1: r.right, y1: r.bottom }); };
  for (const id in BUTTONS) add(el[id]);
  const N = mkNodes();
  if (N.strip && mk.stripOn && mk.strip) { const p = MK.strip.pad; out.push({ x0: mk.strip.x0 - p, y0: mk.strip.y0 - p, x1: mk.strip.x1 + p, y1: mk.strip.y1 + p }); const b = N.strip.querySelector(".mkBand"); if (b) add(b); }
  add(el.dash || document.getElementById("dash"));
  for (const id of ["brow", "pillarL", "pillarR"]) add(document.getElementById(id));
  return out;
}
// the safe rect (px): the screen less the margin, then each control (the biggest first) cut away by whichever of its
// four sides keeps the most of what is left -- a corner button takes a strip off one side, never a quarter of the screen
function mkSafeRect() {
  if (mkRect.f === frameCount && mkRect.key === innerWidth + "x" + innerHeight) return mkRect.r;
  const W = innerWidth, H = innerHeight, M = MKR.margin, R = mkRect.r;
  R.x0 = M; R.y0 = M; R.x1 = W - M; R.y1 = H - M;
  const C = mkControls().sort((a, b) => (b.x1 - b.x0) * (b.y1 - b.y0) - (a.x1 - a.x0) * (a.y1 - a.y0));
  for (const c of C) {
    if (c.x1 <= R.x0 || c.x0 >= R.x1 || c.y1 <= R.y0 || c.y0 >= R.y1) continue;
    const opts = [[c.x1, R.y0, R.x1, R.y1], [R.x0, R.y0, c.x0, R.y1], [R.x0, c.y1, R.x1, R.y1], [R.x0, R.y0, R.x1, c.y0]];
    let best = null, ba = -1;
    for (const o of opts) { const a = Math.max(0, o[2] - o[0]) * Math.max(0, o[3] - o[1]); if (a > ba) { ba = a; best = o; } }
    R.x0 = best[0]; R.y0 = best[1]; R.x1 = best[2]; R.y1 = best[3];
  }
  mkRect.f = frameCount; mkRect.key = W + "x" + H;
  return R;
}
// the points a step needs this frame ({ x, y, r } px; `off` behind the camera): its targets with their touch radius, a
// hold's ring, a drag-to's handle and socket, a bullseye, the cue's track every `step` px and its end
const mkRP = []; for (let i = 0; i < 192; i++) mkRP.push({ x: 0, y: 0, r: 0, off: false });   // (v252: room for a shape's outline)
let mkRN = 0;
function mkRPush(x, y, r, off) { if (mkRN >= mkRP.length || !isFinite(x) || !isFinite(y)) return; const p = mkRP[mkRN++]; p.x = x; p.y = y; p.r = r; p.off = !!off; }
function mkReachPts(m, k) {
  mkRN = 0;
  if (!k || k.fin || k.phase !== "do") return mkRN;
  const row = k.rows[k.i], R = mkHitR();
  const ts = row.targets ? row.targets(m) : null;
  if (ts) for (const t of ts) if (t && !t.off) mkRPush(t.x, t.y, mkTR(t));
  const c = row.cue ? row.cue(m, ts) : null;
  if (c) {
    // (each cue ring at its DRAWN size, at the top of its pulse and with its line and edges, where that is wider than
    // the touch radius -- mkCuesDraw's own sizes)
    const w = MK.ring.width / 2 + MK.ring.edge, k = 1 + MK.pulse.strong, drawn = (r) => Math.max(R, (r - MK.ring.width / 2) * k + w);
    if (c.kind === "hold") mkRPush(c.x, c.y, drawn(Math.max(R, c.r || 0)));
    if (c.handle) mkRPush(c.handle.x, c.handle.y, Math.max(R, MK.cue.handle / 2 + w));
    // (v252) a socket drawn as the thing's outline: every point of it, at its stroke's width; else the round socket
    // (v252 r2, the review: the camera keeps the real drop point too -- the seat's middle, at its touch radius)
    if (c.shape && c.shape.length > 2) { for (const p of c.shape) mkRPush(p.x, p.y, MK.shape.w); if (c.socket) mkRPush(c.socket.x, c.socket.y, R); }
    else if (c.socket) mkRPush(c.socket.x, c.socket.y, drawn(R));
    if (c.dest) mkRPush(c.dest.x, c.dest.y, Math.max(drawn(R * MK.cue.bull[0]), c.dest.r || 0));
    if (c.reach) for (const q of c.reach) mkRPush(q.x, q.y, q.r || R, q.off);   // (where a moving end will get to: framed now)
    const tr = c.track;
    if (tr) {
      const P = tr.pts && tr.pts.length > 1 ? tr.pts : [{ x: tr.x0, y: tr.y0 }, { x: tr.x1, y: tr.y1 }], len = mkPathLen(P);
      if (isFinite(len)) { const n = Math.min(40, Math.max(1, Math.ceil(len / 24))); for (let i = 0; i <= n; i++) { const p = mkPathAt(P, i / n); mkRPush(p.x, p.y, MK.cue.chev / 2); } }
    }
  }
  return mkRN;
}
// are the step's points (as the camera draws them now) all inside the safe rect?
function mkReachOk(m, k) {
  const n = mkReachPts(m, k), S = mkSafeRect();
  for (let i = 0; i < n; i++) { const p = mkRP[i]; if (p.x - p.r < S.x0 || p.x + p.r > S.x1 || p.y - p.r < S.y0 || p.y + p.r > S.y1) return false; }
  return true;
}
// THE FIT: the step's camera, at `o` + `tP` looking at `o` + `tL` (its up `up`), corrected in place until the step's
// points sit inside the safe rect -- each try measured as the camera would draw it (the step's own targets and cue, its
// camera taken as come), turned where it stands and pulled back along the look (never nearer); the camera itself put back after.
// The act calls it once as a step is framed (and again only with no finger down): the camera never moves under his
// finger. Returns false when no try fitted (too wide a spread: the act moves the thing instead), else true.
const mkRF = { pos: new THREE.Vector3(), q: new THREE.Quaternion(), up: new THREE.Vector3(), look: new THREE.Vector3(), f: new THREE.Vector3(), r: new THREE.Vector3(), u: new THREE.Vector3(), d: new THREE.Vector3(), p0: new THREE.Vector3() };
function mkReachFit(m, k, o, tP, tL, up) {
  if (!k || k.fin || k.phase !== "do") return true;
  m.reachFitI = k.i;   // (the step it measured: a framing made in the step before's payoff is made again once this one is on)
  const F = mkRF, W = innerWidth, H = innerHeight, tv = Math.tan(camera.fov * DEG / 2), th = tv * camera.aspect;
  F.pos.copy(camera.position); F.q.copy(camera.quaternion); F.up.copy(camera.up);
  const off0 = m.camOff, shown0 = m.tsShownI;   // (its measuring must not count as the step's targets first drawn)
  let ok = false;
  try {
    for (let it = 0; it < MKR.passes; it++) {
      camera.position.copy(o).add(tP); camera.up.copy(up); camera.lookAt(F.look.copy(o).add(tL)); camera.updateMatrixWorld();
      m.camOff = 0;
      const n = mkReachPts(m, k);
      if (!n) { ok = true; break; }
      const S = mkSafeRect();
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, cx0 = 1e9, cx1 = -1e9, cy0 = 1e9, cy1 = -1e9, rx = 0, behind = false;
      for (let i = 0; i < n; i++) {
        const p = mkRP[i]; if (p.off) { behind = true; continue; }
        x0 = Math.min(x0, p.x - p.r); x1 = Math.max(x1, p.x + p.r); y0 = Math.min(y0, p.y - p.r); y1 = Math.max(y1, p.y + p.r);
        cx0 = Math.min(cx0, p.x); cx1 = Math.max(cx1, p.x); cy0 = Math.min(cy0, p.y); cy1 = Math.max(cy1, p.y); rx = Math.max(rx, p.r);
      }
      const q = MKR.slack;   // (fitted a little further in than a refit asks: no refit on the next frame's px)
      if (!behind && x0 >= S.x0 + q && x1 <= S.x1 - q && y0 >= S.y0 + q && y1 <= S.y1 - q) { ok = true; break; }
      F.d.subVectors(tP, tL); const D = F.d.length(); if (!(D > 1e-6)) break;
      F.f.copy(F.d).multiplyScalar(-1 / D); F.r.setFromMatrixColumn(camera.matrixWorld, 0); F.u.setFromMatrixColumn(camera.matrixWorld, 1);
      // pulled back: the middles' spread into the rect less the widest radius (radii are px: they do not shrink)
      let k1 = behind ? 1.5 : 1;
      const sw = S.x1 - S.x0 - 2 * rx, sh_ = S.y1 - S.y0 - 2 * rx;
      if (sw <= 1 || sh_ <= 1) break;
      if (cx1 > cx0) k1 = Math.max(k1, (cx1 - cx0) / sw * MKR.grow);
      if (cy1 > cy0) k1 = Math.max(k1, (cy1 - cy0) / sh_ * MKR.grow);
      const D1 = D * Math.max(1, k1);
      // turned: the points' box (its middles scaled about the screen's middle as the pull-back will, radii kept) brought
      // just inside the rect -- by no more than it is out, so the act's framing is kept as near as it can be; a box wider
      // than the rect, to its middle
      const s = D / D1, bx0 = W / 2 + (cx0 - W / 2) * s - rx, bx1 = W / 2 + (cx1 - W / 2) * s + rx, by0 = H / 2 + (cy0 - H / 2) * s - rx, by1 = H / 2 + (cy1 - H / 2) * s + rx;
      const g = q + MKR.slack;
      const shift = (b0, b1, s0, s1) => b1 - b0 > s1 - s0 - 2 * g ? (s0 + s1) / 2 - (b0 + b1) / 2 : b0 < s0 + g ? s0 + g - b0 : b1 > s1 - g ? s1 - g - b1 : 0;
      const dx = shift(bx0, bx1, S.x0, S.x1) / (W / 2), dy = shift(by0, by1, S.y0, S.y1) / (H / 2);
      // (to move what is drawn right by dx, the camera turns left; down by dy (px down), it turns up -- turned where it
      // stands, so what stands in front of what is as the act framed it: a slide would look past the hull another way)
      F.d.copy(F.r).multiplyScalar(-dx * D * th).addScaledVector(F.u, dy * D * tv);
      F.p0.copy(tP); tL.add(F.d);
      F.f.subVectors(tL, F.p0).normalize();
      tP.copy(tL).addScaledVector(F.f, -D1);
    }
  } finally {
    m.camOff = off0; m.tsShownI = shown0;
    camera.position.copy(F.pos); camera.quaternion.copy(F.q); camera.up.copy(F.up); camera.updateMatrixWorld();
  }
  return ok;
}
// THE KEEP: a thing he carries, drawn at world `w`, moved by his finger's (dx, dy) px this frame -- the move kept so its
// middle stays a touch radius inside the safe rect (a thing already outside may come in, never go further out)
const mkCK = { dx: 0, dy: 0 }, mkCKv = new THREE.Vector3();
function mkCarryKeep(w, dx, dy) {
  mkCK.dx = dx; mkCK.dy = dy;
  mkCKv.copy(w).project(camera); if (!(mkCKv.z < 1)) return mkCK;
  const x = (mkCKv.x + 1) / 2 * innerWidth, y = (1 - mkCKv.y) / 2 * innerHeight, S = mkSafeRect(), r = mkHitR() + MKR.keepPad;
  const ax0 = S.x0 + r, ax1 = S.x1 - r, ay0 = S.y0 + r, ay1 = S.y1 - r;
  if (ax1 > ax0) mkCK.dx = clamp(x + dx, Math.min(ax0, x), Math.max(ax1, x)) - x;
  if (ay1 > ay0) mkCK.dy = clamp(y + dy, Math.min(ay0, y), Math.max(ay1, y)) - y;
  return mkCK;
}
