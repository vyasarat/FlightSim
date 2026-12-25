"use strict";
// ---------------------------------------------------------------------------
// CAPTAIN KITE, THE SWINGING HERO (v276, hero.js), played with a finger and nothing else, on the iPad both ways.
//   K1  the card: on the picker, seen, a picture only; tapped, he is Captain Kite in New York at once (no second screen)
//   K2  a finger held, ten ways, 40 s each (the full tier: 3 minutes each): he goes there and stays, or on and on where there is
//       only sky; never slow in the air for half a second, never idle with somewhere to go, over the street, never inside a
//       building, in the city, and no bang
//   K3  touch a place and he goes there: the ring on the place touched, all the time a finger is down and he is on his way;
//       to the right he comes round to the right, left to the left; dragged to another place he changes course at once
//   K4  finger up in the air: he lands on the roof the ring marks, ahead of him, and stays (14 moments)
//   K5  no finger: parked on a roof or a ledge, in plain sight, the way to the picker up
//   K6  a scribbling finger (four scribbles, a minute each; full: four minutes): as K2
//   K7  wherever he is put down (every perch of a spread, the pavement, against walls, over the water), a finger gets him
//       where he is going or on his way there within seconds, and nothing bangs
//   K15 out over the river going away from the city, with no finger or one that points out there for 6 s: he comes back and lands
//   K13 running up a wall, a finger to a side or down has him off it at once (and on every swing frame of every
//       run above, a line is drawn to something solid)
//   K14 THE TEN ROOFS (hero_roofs.js; the parent, 2026-12-24): a four-year-old's wobbling finger, ten roofs from 48 to 571 m off,
//       both ways up: he reaches and lands on each, straight there, and stays on it. And a quick tap is enough; and the street, and walls
//   K8  he is on the screen and no building is between him and the camera, in every sampled frame, both ways up; and the
//       camera never jumps (no frame turns it more than 12 degrees)
//   K9  no words anywhere; the buttons up are his way to the picker, the photo and the menu, never a pair in one slot
//   K10 leaving him (the menu, another vehicle, a relaunch) leaves nothing: no line, no scarf, no streaks, no rush of
//       air, the cockpit back; and the relaunch brings him back to New York with the picker on the vehicles
//   K11 the world is not touched by him: the solids registry and the traffic's cars are as they were; the plane flies as
//       before him
//   K12 his whoops: now and then on a long swing, no nearer than the gap, never the same twice running, never two
//       voices at once; the menu cuts one the next frame, and another vehicle hears none
// Alone: node scripts/run_module.js hero_checks
// ---------------------------------------------------------------------------
const { fastSkip } = require("./harness_tiers.js"), { ROOFS, heroRoofsInstall } = require("./hero_roofs.js");
module.exports = async function heroChecks({ newPage, check, beat }) {
  const J = x => JSON.stringify(x), fast = fastSkip("hero_checks", "the held finger's three minutes each way and the four-minute scribbles (40 s and a minute here)", "long flights: nightly; every way is still flown and scribbled per change");
  const HELD = fast ? 40 : 180, SCRIB = fast ? 60 : 240;
  const helpers = () => {
    const L = window.__lp, he = L.he, state = L.state, H = window.__heH = {};
    const V = () => new THREE.Vector3();
    // (his robbers are kept away: their scenes have cameras of their own, judged in kite_robbers_checks.js; K10 and the leaving matrix leave him with them on)
    H.start = (perch) => {
      rsq.off = true; rsqReset(); L.api.clearStick(); L.api.setVehicle("hero"); L.api.spawnAt(0, 0); L.api.skipScreens(); L.update(1 / 60);
    };
    H.bangs = () => (L.flags.exploded || 0);
    const v = V(), q0 = new THREE.Quaternion(); let haveQ = false;
    H.fresh = () => { haveQ = false; };
    // one run: `touch(t)` -> [nx, ny] or null
    H.run = (secs, touch, o = {}) => {
      const B = L.CITY_DATA.ny.bounds, r = { slow: 0, worstSlow: 0, minUp: 1e9, inside: 0, out: 0, bang: 0, top: 0, off: 0, hid: 0, n: 0, jump: 0, stood: 0, idle: 0, worstIdle: 0, ring: 0, noRing: 0, swing: 0, noLine: 0, modes: {}, bad: [] };
      const b0 = H.bangs();
      for (let i = 0; i < secs * 60; i++) {
        const t = touch(i / 60, i);
        if (t) L.api.setTouch(t[0], t[1]); else L.api.clearStick();
        L.update(1 / 60);
        r.modes[he.mode] = (r.modes[he.mode] || 0) + 1;
        const sp = state.speed;
        if (he.mode !== "stand" && sp < 5) r.slow++; else r.slow = 0;
        // standing with a place to go to: only to turn round and go
        if (t && he.mode === "stand" && he.goal && !he.goal.done) r.idle++; else r.idle = 0;
        r.worstIdle = Math.max(r.worstIdle, r.idle / 60);
        // the ring: there whenever a finger is down and he is on his way (its place: K3)
        if (t && i > 1 && he.goal && !he.goal.done && !(typeof krAim === "function" && krAim())) { r.ring++; if (!he.built.ring.visible) r.noRing++; }
        r.worstSlow = Math.max(r.worstSlow, r.slow / 60); r.top = Math.max(r.top, sp);
        const up = he.y - L.heGround(he.x, he.z);
        if (he.mode !== "stand" && he.mode !== "leg") r.minUp = Math.min(r.minUp, up);
        if (up < 1) r.bad.push(["under the street", +(i / 60).toFixed(1)]);
        if (L.heHit(he.x, he.y, he.z, he.mode === "stand" || he.mode === "leg" ? 0.5 : 0.9)) { r.inside++; if (r.bad.length < 6) r.bad.push(["inside", he.mode, +(i / 60).toFixed(1), he.x | 0, he.y | 0, he.z | 0]); }
        r.out = Math.max(r.out, B[0] - he.x, he.x - B[2], B[1] - he.z, he.z - B[3]);
        if (state.exploding) r.bang++;
        // on a line, always: drawn, and stuck to something solid
        if (he.mode === "swing") { r.swing++; const l = he.line; if (!(l.on && he.built.line.visible && L.heHit(l.x, l.y, l.z, 0.6))) { r.noLine++; if (r.bad.length < 6) r.bad.push(["no line", +(i / 60).toFixed(1), l.on, he.x | 0, he.y | 0, he.z | 0]); } }
        const c = L.camera; c.updateMatrixWorld(true);
        if (haveQ) { const a = 2 * Math.acos(Math.min(1, Math.abs(q0.dot(c.quaternion)))) * 57.3; if (a > r.jump) { r.jump = a; r.jumpAt = [he.mode, +(i / 60).toFixed(1)]; } }
        q0.copy(c.quaternion); haveQ = true;
        if (i % 6 === 0) {
          r.n++;
          v.set(he.x, he.y, he.z).project(c);
          if (!(Math.abs(v.x) < 0.8 && Math.abs(v.y) < 0.8 && v.z < 1)) { r.off++; if (r.bad.length < 6) r.bad.push(["off screen", he.mode, +(i / 60).toFixed(1), +v.x.toFixed(2), +v.y.toFixed(2)]); }
          const d = V().set(he.x, he.y + 0.6, he.z).sub(c.position), n = Math.ceil(d.length() / 0.5);
          for (let k = 0; k < n; k++) if (L.heHit(c.position.x + d.x * k / n, c.position.y + d.y * k / n, c.position.z + d.z * k / n, 0.05)) { r.hid++; if (r.bad.length < 6) r.bad.push(["hidden", he.mode, +(i / 60).toFixed(1), he.x | 0, he.y | 0, he.z | 0]); break; }
        }
        if (he.mode === "stand" && !t) { r.stood++; if (o.stopStood && r.stood > o.stopStood * 60) break; }
        else r.stood = 0;
        if (o.each) o.each(i, r);
      }
      r.bang += H.bangs() - b0; r.mode = he.mode; r.street = he.street; r.parked = L.heParked();
      return r;
    };
    H.scribble = (seed, gap) => { let s = seed, next = 0, cur = null; const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
      return t => { if (t >= next) { next = t + 0.05 + rnd() * gap; cur = rnd() < 0.3 ? null : [rnd() * 1.9 - 0.95, rnd() * 1.9 - 0.95]; } return cur; }; };
    H.seen = (e) => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 0 && r.height > 0 && c.visibility !== "hidden" && c.display !== "none"; };
    H.words = () => { const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), out = []; let n;
      while ((n = w.nextNode())) { const p = n.parentElement; if (!p || p.closest("script,style")) continue; if (n.textContent.trim() && H.seen(p)) out.push(n.textContent.trim().slice(0, 30)); } return out; };
    H.menu = () => document.getElementById("menuBtn").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true, pointerId: 6, isPrimary: true }));
    H.buttons = () => [...document.querySelectorAll("button.roundBtn, #menuBtn")].filter(H.seen).map(b => b.id);
  };
  const ok = r => !r.noLine && !r.noRing && r.worstIdle < 1.5 && r.worstSlow < 0.5 && r.minUp > 3 && !r.inside && r.out < 25 && !r.bang && !r.bad.some(b => b[0] === "under the street");
  const seen = r => r.off === 0 && r.hid === 0 && r.jump < 12;
  const say = r => ({ slow: +r.worstSlow.toFixed(2), idle: +r.worstIdle.toFixed(2), noRing: r.noRing, low: +r.minUp.toFixed(1), top: +r.top.toFixed(0), in: r.inside, out: +r.out.toFixed(0), bang: r.bang, off: r.off, hid: r.hid, noLine: r.noLine, jump: +r.jump.toFixed(1), at: r.jumpAt, bad: r.bad.slice(0, 4) });

  const { page, errors, ctx } = await newPage(1024, 768);
  await page.evaluate(helpers);
  {
    const r = await page.evaluate(() => {
      const L = window.__lp, H = window.__heH, out = {};
      const sv = document.getElementById("screenVehicle"); sv.classList.remove("hiddenS");
      const c = sv.querySelector('.vehCard[data-v="hero"]');
      if (!c) return { none: true };
      c.scrollIntoView({ block: "center" });
      const b = c.getBoundingClientRect(); out.size = [Math.round(b.width), Math.round(b.height)]; out.text = c.textContent.trim();
      out.on = b.left >= 0 && b.right <= innerWidth && b.top >= 0 && b.bottom <= innerHeight;
      const tap = (t) => c.dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, pointerId: 5, clientX: b.left + b.width / 2, clientY: b.top + b.height / 2, isPrimary: true }));
      tap("pointerdown"); tap("pointerup"); c.click();
      for (let i = 0; i < 30; i++) L.update(1 / 60);
      out.key = L.state.vehicleKey; out.menu = L.menuOpen(); out.kind = L.vehKind(); out.at = [Math.round(L.he.x), Math.round(L.he.y), Math.round(L.he.z)];
      out.model = !!L.vehicleModel && L.vehicleModel.visible;
      return out;
    });
    check("hero K1: his card is on the picker, a picture and no words, and tapped he is Captain Kite, standing over New York at once (no second screen)",
      !r.none && r.size[0] >= 100 && r.size[1] >= 100 && !r.text && r.on && r.key === "hero" && r.kind === "hero" && !r.menu && r.model && r.at[1] > 50, J(r));
    if (r.none) { await ctx.close(); return; }
  }
  const WAYS = [[0, 0], [0.35, 0], [-0.35, 0], [0.85, 0], [-0.85, 0], [0, 0.85], [0, -0.85], [0.8, 0.8], [-0.8, -0.8], [0.5, -0.5]];
  const lands = [];
  for (const w of WAYS) {
    const r = await page.evaluate(([w, s]) => { const H = window.__heH; H.start(); H.fresh(); return H.run(s, () => w); }, [w, HELD]);
    lands.push(r); if (beat) beat("hero_checks");
    check(`hero K2: a finger held at ${w.join(", ")} for ${HELD} s -- he goes there and stays, or on and on where there is only sky: over the street, in no building, in the city, the ring on the glass, and never a bang`, ok(r), J(say(r)));
  }
  {
    const r = await page.evaluate(() => {
      const L = window.__lp, H = window.__heH, he = L.he, out = { rings: [], drags: [] }, v = new THREE.Vector3();
      const px = (p) => { v.set(p.x, p.y, p.z).project(L.camera); return v.z < 1 ? [v.x * innerWidth / 2, v.y * innerHeight / 2] : [1e4, 1e4]; }, off = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
      // touched on a wall, a roof or a street in his sight: he makes for THAT building or the pavement beside that street, and the ring is by the finger
      let s = 5; const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
      const P = he.grid.perches.filter(p => p.y > 40 && p.y < 90);
      for (let k = 0; k < P.length && out.rings.length < 24; k += 17) {
        if (!heOpen(P[k])) continue; H.start(); hePutOn(P[k], true); he.goal = null; H.run(0.7, () => null); let w = null, R = null;
        for (let i = 0; i < 30 && !w; i++) { const q = [rnd() * 1.4 - 0.7, rnd() * 1.1 - 0.75]; R = heRayAt(q[0], q[1]); if ((R.b || R.ground) && R.t > 45 && R.t < 400) w = q; }
        if (!w) continue;
        const at = [R.x, R.z], b = R.b, up = R.up, y1 = b ? b.y1 : 0; H.run(0.05, () => w); const g = he.goal; if (!g) { out.rings.push({ none: true }); continue; }
        H.run(0.4, () => w); const ring = L.he.built.ring;
        // where it is DRAWN, on the glass: at the place he makes for (or up the wall touched, under it), or the picture's edge if that is off it; and as big as it should be
        L.camera.updateMatrixWorld(true); const G = he.goal && !he.goal.done ? he.goal : null; let drawn = 0, big = 0; if (G) { const see = heRingAt(G), a = px(heRg), e = new THREE.Vector3().setFromMatrixPosition(ring.matrixWorld), b = px(e), k = ring.matrixWorld.getMaxScaleOnAxis(); drawn = see ? Math.round(off(a, b)) : Math.max(Math.abs(b[0]) - innerWidth / 2, Math.abs(b[1]) - innerHeight / 2) < 0 ? 0 : 999; big = Math.round(k / e.distanceTo(L.camera.position) * innerHeight / 2 / Math.tan(L.camera.fov * Math.PI / 360)); }
        out.rings.push({ what: b ? up ? "roof" : "wall" : "street", m: Math.round(Math.hypot(g.x - at[0], g.z - at[1])), y: b ? Math.round(g.y - y1) : 0, ring: ring.visible || !G, drawn, big, on: !!G });
      }
      // to the right he comes round to the right, to the left the left
      for (const [k, w] of [["right", [0.7, 0]], ["left", [-0.7, 0]]]) {
        const t = []; for (const lead of [2, 3, 4]) { H.start(); H.run(lead, () => [0, 0.5]); let turned = 0, p = he.psi; H.run(2.5, () => w, { each: () => { let d = he.psi - p; d = Math.atan2(Math.sin(d), Math.cos(d)); turned += d; p = he.psi; } }); t.push(Math.round(turned * 57.3)); }
        out[k] = t;
      }
      // dragged from one side to the other in the air, over 0.3 s: another place at once, and his course comes round
      for (const [lead, a, b] of [[2, 0.5, -0.5], [3, -0.5, 0.5], [2.5, 0, 0.7], [3.5, 0, -0.7]]) {
        H.start(); H.run(lead, () => [a, 0.35]); const g = he.goal; let at = -1; H.run(1.2, t => [a + (b - a) * Math.min(1, t / 0.3), 0.35], { each: i => { if (at < 0 && he.goal !== g && Math.sign(wrapPi(Math.atan2(he.x - he.goal.x, he.z - he.goal.z) - he.psi)) === -Math.sign(b - a)) at = i; } });
        out.drags.push(+(at / 60).toFixed(2));
      }
      return out;
    });
    check("hero K3: touch a place and he goes there -- the ring on that building's roof or the pavement by that street (24 places); to the right he comes round to the right, to the left the left; dragged across, he has the new place before the finger is a second older",
      r.rings.length >= 18 && r.rings.filter(q => !q.none && q.ring && q.drawn < 12 && (!q.on || q.big >= 14 && q.big < 60) && q.m < (q.what === "street" ? 20 : 24)).length >= r.rings.length * 0.9 && r.right.every(a => a < -12) && r.left.every(a => a > 12) && r.drags.every(d => d >= 0 && d < 1), J(r));
  }
  {
    const r = await page.evaluate(() => {
      const L = window.__lp, H = window.__heH, he = L.he, out = [];
      for (let k = 0; k < 14; k++) {
        H.start(); let n = 0; do { H.run(k ? 1.2 + k * 0.4 : 1.2, () => [0.12 * (k % 5) - 0.24, 0.45]); } while (he.mode === "stand" && ++n < 4);
        const m = he.mode, x = he.x, z = he.z, psi = he.psi; let g = null, ring = 0, frames = 0;
        const u = H.run(12, () => null, { stopStood: 1.5, each: i => { if (i === 1) g = he.goal && [he.goal.x, he.goal.y, he.goal.z]; if (he.mode !== "stand" && he.goal && !he.goal.done) { frames++; if (he.built.ring.visible) ring++; } } });
        const d = Math.hypot(he.x - x, he.z - z);
        out.push({ m, d: Math.round(d), ahead: +((-Math.sin(psi) * (he.x - x) - Math.cos(psi) * (he.z - z)) / Math.max(d, 1)).toFixed(2), mode: u.mode, street: u.street, marked: g ? +Math.hypot(g[0] - he.x, g[2] - he.z).toFixed(1) : null, ring: ring + "/" + frames, ok: u.mode === "stand" && !u.street && !!g && Math.hypot(g[0] - he.x, g[2] - he.z) < 2 && ring >= frames - 2 && !u.bang && !u.inside });
      }
      return out;
    });
    check("hero K4: a finger lifted anywhere in the air, he lands on the roof the ring marks, and stays there; mostly ahead of him (14 moments)", r.every(x => x.ok) && r.filter(x => x.ahead > 0.4).length >= 11, J(r.filter(x => !x.ok).concat(r.slice(0, 4))));
  }
  {
    const r = await page.evaluate(() => {
      const L = window.__lp, H = window.__heH, he = L.he, out = [];
      H.start();
      for (let k = 0; k < 14; k++) {
        H.run(2 + (k * 1.7) % 5, () => [((k * 0.37) % 1.6) - 0.8, 0.2]);
        const u = H.run(30, () => null, { stopStood: 3 });
        // what is DRAWN between him and the camera (the roofs' boxes and tanks are in no registry): a ray at his head, his chest, his legs
        const ny = Object.values(cities).find(c => c.data === CITY_DATA.ny), ray = new THREE.Raycaster(), c0 = L.camera.position; let hid = 0;
        for (const dy of [1.2, 0.3, -0.7]) { const v = new THREE.Vector3(he.x, he.y + dy, he.z).sub(c0), d = v.length(); ray.set(c0, v.normalize()); ray.far = d - 0.5; if (ray.intersectObjects(ny.near).length) hid++; }
        out.push({ mode: u.mode, street: u.street, parked: u.parked, bang: u.bang, in: u.inside, slow: +u.worstSlow.toFixed(1), y: Math.round(he.y), hid, ready: ny.ready, btn: H.buttons().includes("vehBtn"), out: Math.round(u.out), bad: u.bad.slice(0, 3) });
      }
      return out;
    });
    const bad = r.filter(x => !(x.mode === "stand" && x.parked && x.btn && x.ready && x.hid < 2 && !x.bang && !x.in && x.out < 25));
    check("hero K5: no finger -- he stands where he was going or on the roof ahead, unhurt, in plain sight (nothing drawn before him), the way to the picker up (14 times from different swings)", !bad.length, J({ bad }));
  }
  for (const [seed, gap] of [[11, 0.5], [23, 1.5], [37, 4], [51, 9]]) {
    const r = await page.evaluate(([s, g, n]) => { const H = window.__heH; H.start(); H.fresh(); return H.run(n, H.scribble(s, g)); }, [seed, gap, SCRIB]);
    lands.push(r); if (beat) beat("hero_checks");
    check(`hero K6: a scribbling finger (a new place or none every ${gap} s) for ${SCRIB} s -- never slow for half a second in the air, never in a building, never a bang`, !r.noLine && r.inside === 0 && !r.bang && r.out < 60 && r.worstSlow < 0.6 && !r.bad.some(b => b[0] === "under the street"), J(say(r)));
  }
  {
    const r = await page.evaluate(() => {
      const L = window.__lp, H = window.__heH, he = L.he, g = he.grid, spots = [], bad = [];
      const put = (x, y, z, m, psi) => { H.start(); he.x = x; he.y = y; he.z = z; he.psi = he.want = he.psiT = psi || 0; he.s = 15; he.phi = -0.3; he.vx = he.vy = he.vz = 0; he.mode = m; if (m === "stand") { he.s = 0; he.landPsi = he.psi; he.perch = null; } };
      for (let i = 0; i < g.perches.length; i += Math.ceil(g.perches.length / 60)) { const p = g.perches[i]; spots.push([p.x, p.y, p.z, "stand", Math.atan2(-p.nx, -p.nz), "a perch"]); spots.push([p.x + p.nx * 3.4, Math.max(p.y - 9, 10), p.z + p.nz * 3.4, "fly", Math.atan2(p.nx, p.nz), "facing its wall"]); }
      for (let i = 0; i < g.walks.length; i += 14) { const p = g.walks[i]; spots.push([p.x, p.y, p.z, "stand", Math.atan2(-p.nx, -p.nz), "the pavement"]); }
      const B = L.CITY_DATA.ny.bounds; for (let i = 0; i < 6; i++) spots.push([B[0] + (B[2] - B[0]) * (i + 0.5) / 6, 14, B[3] + 25, "fly", Math.PI, "the water's edge"]);
      for (const [x, y, z, m, psi, what] of spots) for (const w of [[0, 0], [-0.8, -0.8]]) {
        if (L.heHit(x, y, z, 0.8)) continue;
        put(x, y, z, m, psi);
        const a = H.run(3, () => w), b = H.run(4, () => w);
        if (a.bang || b.bang || a.inside > 3 || b.inside || b.worstSlow > 0.5 || b.worstIdle > 1.5) bad.push([what, x | 0, y | 0, z | 0, w.join(), { aBad: a.bad.slice(0, 2), ia: a.inside, ib: b.inside, slow: b.worstSlow, idle: b.worstIdle, bad: b.bad.slice(0, 2) }]);
      }
      return { n: spots.length, bad: bad.slice(0, 8), nb: bad.length };
    });
    check("hero K7: wherever he is -- on roofs, ledges and pavements all over the city, against walls facing them, out over the water -- a finger has him where he is going, or well on his way, within seconds, and never a bang", r.n > 100 && r.nb === 0, J(r));
  }
  const roofs = async (pg, at, way) => {
    await pg.evaluate(heroRoofsInstall); const out = [];
    for (let i = 0; i < ROOFS.length; i += 2) { out.push(...await pg.evaluate(([qs, way]) => qs.map(q => { rsq.off = true; const r = __TR.fly(q, way, 45, 7); for (let i = 0; i < 90; i++) __TR.frame(1 / 60); r.stays = __TR.on(__lp.he.x, __lp.he.y, __lp.he.z, { x: q[5], y: q[6], z: q[7] }) && __lp.he.mode === "stand"; rsq.off = false; return r; }), [ROOFS.slice(i, i + 2), way])); if (beat) beat("hero_checks"); }
    console.log(`K14 ${at} ${way}: ` + out.map(r => `${r.d} m ${r.t} s x${r.ratio}`).join(", "));
    const bad = out.filter(r => !(r.t > 0 && r.stays && !r.bang && !r.in && r.ratio < 1.35 && r.over < 30 && r.t < 6 + r.d / 14));
    check(`hero K14 (${at}): ten roofs from 48 to 571 m off, a four-year-old's wobbling finger ("${way}"): he reaches and lands on every one, straight there, no circling, no overshooting, and stays on it`, !bad.length && out.length === 10, J({ times: out.map(r => [r.d, r.t]), bad: bad.slice(0, 4) }));
  };
  await roofs(page, "1024x768", "hold"); await roofs(page, "1024x768", "tap");
  {   // K15: put in the air outside each side of the city, facing out: nothing ahead of him, and still he comes home and lands
    const r = await page.evaluate(() => {
      const L = window.__lp, H = window.__heH, he = L.he, B = CITY_DATA.ny.bounds, bad = []; let n = 0, worst = 0;
      for (const [x, z, p] of [[-600, B[3] + 40, Math.PI], [-200, B[1] - 40, 0], [B[0] - 40, 4024, Math.PI / 2], [B[2] + 40, 4024, -Math.PI / 2]]) for (const out of [0, 6]) {
        H.start(); he.x = x; he.y = 60; he.z = z; he.psi = he.want = he.psiT = p; he.s = 18; he.phi = 0; he.mode = "fly"; he.wall = null; he.goal = null; he.leg = null; he.line.on = false; he.cam = null;
        let i = 0; for (; i < 1800 && !(i > 60 && he.mode === "stand" && he.modeT > 0.5); i++) { if (i < out * 60) L.api.setTouch(0, 0.1); else L.api.clearStick(); L.update(1 / 60); }
        n++; worst = Math.max(worst, i / 60); if (he.mode !== "stand") bad.push([out, x | 0, z | 0, he.mode, he.x | 0, he.y | 0, he.z | 0].join());
      }
      L.api.clearStick(); return { n, worst: +worst.toFixed(1), bad };
    });
    check("hero K15: out over the river, going away from the city, no finger or one pointing out there: he turns round by himself and lands on a roof within half a minute", r.n === 8 && !r.bad.length, J(r));
  }
  {   // K13: up a wall, a finger to a side or down takes him off it at once, onto a line, away from it; straight ahead he runs on up
    const r = await page.evaluate(() => {
      const L = window.__lp, H = window.__heH, he = L.he, g = he.grid, rows = [];
      for (let i = 0; i < g.perches.length && rows.length < 36; i += 23) {
        const p = g.perches[i], y = Math.max(p.y - 14, 14), x = p.x + p.nx * 4, z = p.z + p.nz * 4;
        if (p.y < 34 || L.heHit(x, y, z, 1.6)) continue;
        for (const w of [[0.7, 0], [-0.7, 0], [0, -0.8], [0, 0]]) {
          H.start(); he.x = x; he.y = y; he.z = z; he.psi = he.want = he.psiT = Math.atan2(p.nx, p.nz); he.s = 20; he.phi = 0; he.vx = he.vy = he.vz = 0; he.mode = "fly"; he.wall = null; he.goal = null; he.planT = 99;
          let n = 0; for (; n < 90 && he.mode !== "wall"; n++) { he.planT = 99; L.api.setTouch(0, 0); L.update(1 / 60); }
          if (he.mode !== "wall") continue;
          for (let k = 0; k < 12; k++) L.update(1 / 60);
          if (he.mode !== "wall") continue;
          const W = he.wall, nx = W.nx, nz = W.nz, d0 = he.x * nx + he.z * nz; let off = -1, bang = 0;
          for (let k = 0; k < 45; k++) { L.api.setTouch(w[0], w[1]); L.update(1 / 60); if (off < 0 && he.mode !== "wall") off = k; }
          rows.push({ w: w.join(), off, away: +(he.x * nx + he.z * nz - d0).toFixed(1), line: he.mode === "swing" ? he.line.on : true });
        }
      }
      L.api.clearStick(); return rows;
    });
    const side = r.filter(q => q.w !== "0,0"), on = r.filter(q => q.w === "0,0");
    check("hero K13: running up a wall, a finger to a side or down has him off it within a third of a second and on his way", side.length >= 12 && side.filter(q => q.off >= 0 && q.off <= 20 && q.line).length >= side.length * 0.9, J({ n: side.length, bad: side.filter(q => !(q.off >= 0 && q.off <= 20 && q.line)).slice(0, 6), on: on.slice(0, 5) }));
  }
  {
    const r = await page.evaluate(() => {
      const L = window.__lp, H = window.__heH, out = { words: [], btn: [], slots: [] };
      H.start(); const read = () => { out.words.push(...H.words()); out.btn.push(H.buttons().sort().join(" ")); if (L.btnSlotClashes) out.slots.push(...L.btnSlotClashes()); };
      read(); H.run(4, () => [0, 0]); read(); H.run(2, () => [0.6, 0.3]); read(); H.run(20, () => null); read(); return out;
    });
    const allow = new Set(["menuBtn", "vehBtn", "radioBtn", ""]);
    check("hero K9: no words on the screen, and the only buttons are the picker's, the menu's and (v288) the radio at the left edge: nothing in the middle of the picture for a pointing finger to press -- standing, swinging and landed", !r.words.length && !r.slots.length && r.btn.every(b => b.split(" ").every(x => allow.has(x))), J(r));
  }
  {
    const r = await page.evaluate(() => {
      const L = window.__lp, H = window.__heH, he = L.he, out = {};
      const left = () => { const l = []; if (he.line.on || he.line.back) l.push("the line"); if (document.body.classList.contains("hero")) l.push("no cockpit"); let n = 0; L.scene.traverse(o => { if (o.userData.heroFx) n++; }); if (n) l.push("his things in the world: " + n); if (!H.seen(document.getElementById("dash"))) l.push("the dials gone"); return l; };
      H.start(); H.run(5, () => [0, 0]); out.swinging = !!he.line.on || he.mode === "fly"; L.api.clearStick();
      L.api.setVehicle("prop"); L.api.spawnAt(0, 0); L.api.skipScreens(); for (let i = 0; i < 30; i++) L.update(1 / 60); out.plane = left();
      H.start(); H.run(5, () => [0, 0]); H.menu();
      L.api.clearStick(); for (let i = 0; i < 30; i++) L.update(1 / 60); out.menu = L.menuOpen(); const y = he.y, m = he.mode;
      for (let i = 0; i < 60; i++) L.update(1 / 60); out.still = he.y === y && he.mode === m;
      L.api.setVehicle("car"); L.api.spawnAt(0, 0); L.api.skipScreens(); for (let i = 0; i < 30; i++) L.update(1 / 60); out.car = left();
      return out;
    });
    check("hero K10: leaving him mid-swing for the plane, or through the menu for the car, leaves nothing behind -- no line, scarf or streaks in the world, the dials back; behind the picker he waits where he was", r.plane.length === 0 && r.car.length === 0 && r.menu && r.still, J(r));
  }
  {
    const r = await page.evaluate(() => {
      const L = window.__lp, H = window.__heH; const S = () => { let n = 0, s = 0; L.forEachSolid(b => { if (b.park || b.car !== undefined || !L.he.grid.boxes.includes(b)) return; n++; s += b.x * 0.37 + b.z * 0.11 + b.y1; }, 0, 0, 0); return [n, +s.toFixed(1)]; };
      H.start(); const a = S(); const u = H.run(30, H.scribble(5, 1)); L.api.clearStick(); const b = S(); return { a, b, titan: u.bang };
    });
    check("hero K11: the city is as it was after him -- every fixed solid where it stood", J(r.a) === J(r.b) && r.a[0] > 400, J(r));
  }
  {
    const r = await page.evaluate(async () => {
      const L = window.__lp, H = window.__heH, out = {};
      try { await L.audio.unlock(); } catch (e) {}
      for (let i = 0; i < 60 && L.audio.ctxState() !== "running"; i++) await new Promise(r => setTimeout(r, 50));
      H.start(); for (let i = 0; i < 100 && VO_HERO_FILES.some(f => !vo.bufs[f]); i++) { L.update(1 / 60); await new Promise(r => setTimeout(r, 50)); }
      out.ready = VO_HERO_FILES.filter(f => vo.bufs[f]).length; out.ctx = L.audio.ctxState();
      rsq.off = true;   // (v283: no call from his robbers meanwhile: his whoops give way to the radio, and this counts the whoops)
      const n0 = vo.seq; const far = H.scribble(91, 5); H.run(150, far);   // (from one place to the next, all over the city)
      const said = vo.log.filter(e => e.n >= n0), w = said.filter(e => e.kind === "hero");
      out.n = w.length; out.ids = w.map(e => e.id); out.gaps = w.slice(1).map((e, i) => +(e.t0 - w[i].t0).toFixed(1));
      out.over = said.slice(1).some((e, i) => e.t0 < (said[i].cut === null ? said[i].t1 : said[i].cut) - 1e-6);
      for (let i = 0; i < 60 * 120 && !(vo.cur && vo.cur.kind === "hero"); i++) { const w = far(150 + i / 60); if (w) L.api.setTouch(w[0], w[1]); else L.api.clearStick(); L.update(1 / 60); }
      out.speaking = !!vo.cur; const e = vo.cur && vo.cur.e; H.menu(); L.update(1 / 60); out.cut = e && e.why;
      L.api.clearStick(); L.api.setVehicle("prop"); L.api.spawnAt(0, 0); L.api.skipScreens(); const n1 = vo.seq; for (let i = 0; i < 600; i++) L.update(1 / 60); out.after = vo.log.filter(x => x.n >= n1 && x.kind === "hero").length; rsq.off = false;
      return out;
    });
    check("hero K12: his own boy's whoops -- now and then over two and a half minutes' swinging, never the same twice running, never two voices at once; the menu cuts one at once, and the plane hears none",
      r.ready === 4 && r.n >= 3 && r.n <= 17 && r.gaps.every(g => g >= 9) && r.ids.every((x, i) => i === 0 || x !== r.ids[i - 1]) && !r.over && r.speaking && r.cut === "picker" && r.after === 0, J(r));
  }
  check("hero: no errors on the page, landscape", errors.length === 0, J(errors.slice(0, 4)));
  // the relaunch, for real
  {
    // (the harness clears the store as a page loads: put back before the game reads it, as the iPad keeps it)
    await page.addInitScript(() => { localStorage.setItem("lp.vehicle", "hero"); });
    await page.reload(); await page.waitForFunction(() => window.__lp && window.__lp.state && window.__lp.state.vehicleKey);
    const r = await page.evaluate(() => ({ key: window.__lp.state.vehicleKey, screen: !document.getElementById("screenVehicle").classList.contains("hiddenS"), lit: [...document.querySelectorAll(".vehCard.sel, .vehCard.lit, .vehCard.on, .vehCard.current")].map(c => c.dataset.v), y: Math.round(window.__lp.he.y) }));
    check("hero K10r: a relaunch comes back to him, over New York, with the picker on the vehicles", r.key === "hero" && r.screen && r.y > 50, J(r));
  }
  await ctx.close();
  {
    const p = await newPage(820, 1180);
    await p.page.evaluate(helpers);
    for (const w of [[0, 0], [0.6, 0], [-0.6, 0.5], [0, -0.8]]) lands.push(await p.page.evaluate(([w, s]) => { const H = window.__heH; H.start(); H.fresh(); const r = H.run(s, () => w); return r; }, [w, HELD]));
    lands.push(await p.page.evaluate(() => { const H = window.__heH; H.start(); H.fresh(); const s = H.scribble(77, 2); return H.run(60, t => (t % 20 < 8 ? null : s(t))); }));
    await roofs(p.page, "820x1180", "follow");
    const words = await p.page.evaluate(() => window.__heH.words());
    const bad = lands.map((r, i) => [i, r]).filter(([, r]) => !seen(r));
    check(`hero K8: he is on the screen with no building between him and the camera in every sampled frame, and the camera never jumps (${lands.length} runs, both ways up)`, !bad.length, J({ n: lands.reduce((a, r) => a + r.n, 0), jump: +Math.max(...lands.map(r => r.jump)).toFixed(1), bad: bad.slice(0, 5).map(([i, r]) => [i, say(r)]) }));
    check("hero: portrait, the same -- no words, no bang, no errors", !words.length && lands.slice(-5).every(r => !r.bang && !r.inside) && p.errors.length === 0, J({ words, errors: p.errors.slice(0, 3), runs: lands.slice(-5).map(say) }));
    await p.ctx.close();
  }
};
