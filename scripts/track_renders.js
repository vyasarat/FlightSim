"use strict";
// The giant toy track, rendered through the game's own loop (the art rig's
// method: a vehicle is posed and held, and the frame is painted), to LOOK at:
//   drop-seat   from the driving seat, going over the lip of the launch drop
//   loop-chase  upside down at the top of the first loop, from behind
//   loop-seat   ... and from the seat
//   triple      into the triple loop
//   cork        in the double corkscrew
//   net         off the ski-jump, into the net
//   air         the whole tangle from a helicopter
//   hwy         from the motorway, as he drives past
//   deck-seat   on the start deck: the exit lane's gantry ahead, to the right
//   lane        on the exit lane, going down beside the tower
//   v140 (render with PORTRAIT=1 for the iPad as he holds it):
//   signC-seat / signC-chase / signD-chase   coming up to the three-way forks: the sign
//   jumpB / jumpC / jumpD   in the air over the small, middle and big jumps
//   loopC / loopD           upside down in the two new loops
//   air2                    the new forks from a helicopter
//   v233, the giant green loop on fork D's straight-on way (PORTRAIT=1 as he holds it; the seat at the top in landscape too):
//   giant-in        on its rollers, the loop ahead (chase)
//   giant-top-chase / giant-top-seat   upside down at its top
//   giant-out       out of it and into its S, back on to the line for the triple loop
//   air3            the whole track from the north-east, the giant loop in front (render on v232 too, to compare)
//   v234, the huge jump, fork B held LEFT (PORTRAIT=1 as he holds it; huge-top-seat in landscape too):
//   forkB-ways / forkB-air     the three ways from the fork, from behind him and from the air
//   forkB-straight / forkB-right   one frame past the fork, hands-off and held right (compare v233)
//   huge-branch / huge-branch-seat   on the left way's rollers, the launcher and the ring ahead
//   huge-lip-seat / huge-land-seat / huge-gap / huge-bang   the lip and touchdown from the seat; a close free look at
//                              the gap and its landing; the bang on falling short
//   huge-far / huge-far-seat   75 m before fork B, out of the bookshelf: the kicker and the ring ahead
//   huge-lip                   at the lip of its kicker
//   huge-top-chase / huge-top-seat   at the top of the flight
//   huge-land                  just before he comes down
//   huge-short / huge-back     falling short (staged: on the kicker far too slowly), and back at its rollers
//   huge-side                  low, side-on from the open side: the whole flight drawn as a line (the top step's), the plain way
//                              and main0 beyond it
//   air4                       the jump from the air, high on its open side and ahead of it (render on v233 too, to compare;
//                              after huge-side on the same page, its flight line is still drawn)
//   signB-chase@N / signB-seat@N   N m before fork B's sign (before and after: its new left panel)
//   node scripts/track_renders.js [root] [views...]    -> evidence/track/
const path = require("path"), fs = require("fs");
const { launch, openGame, serve } = require("./art_rig.js");

async function render(root, views) {
  const out = process.env.OUT || path.resolve(__dirname, "..", "evidence", "track");
  fs.mkdirSync(out, { recursive: true });
  const port = +(process.env.PORT || 8196), srv = serve(root, port), browser = await launch();
  const page = await openGame(browser, port, process.env.PORTRAIT ? { width: 820, height: 1180 } : { width: 1280, height: 800 });
  // the first frame painted after load comes out white (the art is still being
  // uploaded): warm up with a throwaway paint and screenshot
  await page.evaluate(() => { window.__lp.api.skipScreens(); window.__hold = () => {}; for (let i = 0; i < 3; i++) window.__paint(); });
  await page.screenshot({ timeout: 180000 });
  for (const v of views) {
    await page.evaluate((v) => {
      const L = window.__lp, st = L.state, T = L.trk;
      L.api.skipScreens();
      const S = T.order.flatMap(p => p.S);
      let cx = 0, cz = 0; for (const q of S) { cx += q.x; cz += q.z; } cx /= S.length; cz /= S.length;
      let hold = () => {};
      // v234: THE HUGE JUMP, fork B held left (B_huge, 24 m left of the plain way). Every vantage is taken off the
      // plain way's (B_safe's) two ends and fork B's stem, so a build without the jump (v233) frames the same place
      if (v.startsWith("huge") || v === "air4" || v.startsWith("signB") || v.startsWith("forkB")) {
        const hdef = L.TK.segments.find(d => d.sections.some(x => x.type === "gap" && x.ring));
        const plain = T.order.filter(p => p.def.id === "B_safe"), a = plain[0].S[0], b = plain[plain.length - 1].S[plain[plain.length - 1].S.length - 1];
        const own = hdef ? T.order.filter(p => p.def.id === hdef.id) : plain;
        const fl = Math.hypot(b.x - a.x, b.z - a.z), fx = (b.x - a.x) / fl, fz = (b.z - a.z) / fl, lx = fz, lz = -fx;   // along B, and his left
        const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2, base = a.y, off = 24;     // the huge jump's way, 24 m to the left
        const feed = L.tkRetryFor(own[0].id, own[0].len), lip = own.length > 1 ? own[0] : null;
        const finger = (d) => { st.touching = d; st.touchIsPoint = false; st.ctrlBank = 0; st.ctrlPitch = 0; };
        const heli = (P, tx, ty, tz) => {
          L.api.setVehicle("helicopter"); L.api.spawnAt(0, 0); for (let i = 0; i < 10; i++) L.update(1 / 60);
          window.__hold = () => { st.phase = "AIRBORNE"; st.x = P[0]; st.y = P[1]; st.z = P[2]; heli.vx = heli.vz = heli.vy = 0; heli.altitude = P[1]; heli.target = null;
                                  st.heading = Math.atan2(-(tx - P[0]), -(tz - P[2])); };
          L.api.setView(true);
          for (let i = 0; i < 90; i++) { window.__hold(); L.update(1 / 60); }
        };
        L.api.setVehicle("car"); L.api.spawnAt(0, 0); for (let i = 0; i < 10; i++) L.update(1 / 60);
        L.api.setView(!(v.split("@")[0].endsWith("seat")));
        T.on = true; T.lift = null; T.air = null; T.bang = null; T.bounce = null;
        const run = (stop, from) => { T.seg = from ? from.seg : feed.seg; T.s = from ? from.s : feed.s; T.v = from ? from.v : 0; let airT = 0;
          for (let i = 0; i < 60 * 40; i++) { finger(!from || from.held); L.update(1 / 60); if (T.air) airT = T.air.t; if (stop()) return airT; } return airT; };
        if (v === "air4") { heli([mx + lx * (off + 110) - fx * 120, base + 75, mz + lz * (off + 110) - fz * 120], mx + lx * off / 2, base + 12, mz + lz * off / 2); return; }
        if (v === "forkB-air") { heli([a.x - fx * 70 + lx * 12, base + 45, a.z - fz * 70 + lz * 12], a.x + fx * 60 + lx * 12, base, a.z + fz * 60 + lz * 12); return; }
        if (v === "huge-side") {
          // low and side-on, from his LEFT (the open side): the whole flight, drawn as a line (the farthest, top step), with what is round it
          const pts = []; st.speedStep = L.spdStepsFor("car").length - 1;
          T.seg = feed.seg; T.s = feed.s; T.v = 0;
          for (let i = 0; i < 60 * 120 && hdef; i++) { finger(true); L.update(1 / 60); if (T.air && T.air.kind === "gap") pts.push(new THREE.Vector3(T.air.x, T.air.y + 1, T.air.z)); else if (pts.length) break; }
          st.speedStep = L.spdStepsFor("car").indexOf(1); finger(false);
          if (pts.length > 1) { const ln = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xffffff })); ln.name = "v234flight"; scene.add(ln); }
          heli([mx + lx * (off + 150), base + 24, mz + lz * (off + 150)], mx + lx * off / 2 - fx * 15, base + 20, mz + lz * off / 2 - fz * 15); return;
        }
        let hs = null;
        const stem = plain[0].def.from;                                 // fork B's stem, main1
        if (v === "huge-far" || v === "huge-far-seat") hs = { seg: stem, s: T.segs[stem].len - 75, v: 0 };
        if (v.startsWith("signB")) { const sign = T.signs.find(k => k.seg === stem); hs = { seg: stem, s: sign.s - (v.includes("@") ? +v.split("@")[1] : 25), v: 0 }; }
        if (v === "forkB-ways") hs = { seg: stem, s: T.segs[stem].len - 6, v: 0 };
        if ((v === "huge-lip" || v === "huge-lip-seat") && lip) hs = { seg: lip.id, s: lip.len - 4, v: 28 };
        if ((v === "huge-branch" || v === "huge-branch-seat") && lip) hs = { seg: lip.id, s: feed.s + 8, v: 0 };   // on the left way, on its rollers
        if (v === "forkB-straight") hs = { seg: plain[0].id, s: 2, v: 30 };                                     // one frame past the fork, hands-off
        if (v === "forkB-right") hs = { seg: "B_stunt:0", s: 2, v: 30 };                                           // ... and held right
        if (hs) { window.__hold = () => { T.seg = hs.seg; T.s = hs.s; T.v = hs.v; T.air = null; }; for (let i = 0; i < 90; i++) { window.__hold(); L.update(1 / 60); } window.__hold(); return; }
        if (v.startsWith("huge-top")) { run(() => T.air && T.air.kind === "gap" && T.air.vy <= 0); finger(false); window.__hold = () => {}; return; }
        if (v === "huge-land" || v === "huge-land-seat") { let flew = false; const t = run(() => { if (T.air) flew = true; return flew && !T.air; });
          run(() => T.air && T.air.t > t - 0.12); finger(false); window.__hold = () => {}; return; }      // the last frames before he touches down
        if (v === "huge-gap") {
          // a close free look at the gap and the landing ramp, from the open side, low
          const q = T.segs[own[1] ? own[1].id : own[0].id].S[0], g0 = own[0].S[own[0].S.length - 1];
          const cxp = (q.x + g0.x) / 2, czp = (q.z + g0.z) / 2;
          heli([q.x - lx * 16 - fx * 30, base + 12, q.z - lz * 16 - fz * 30], q.x + fx * 10, q.y - 4, q.z + fz * 10); return;
        }
        if (v === "huge-short" || v === "huge-back" || v === "huge-bang") {
          window.__r0 = L.flags.trackReassembles || 0;
          run(() => v === "huge-short" ? (T.air && T.air.t > 1.1) : v === "huge-bang" ? !!T.bang : (!T.bang && !T.air && L.flags.trackReassembles > (window.__r0 || 0)), { seg: lip.id, s: lip.len - 6, v: 14, held: false });
          if (v === "huge-back") for (let i = 0; i < 90; i++) { finger(false); L.update(1 / 60); }       // the camera settled
          window.__hold = () => {}; return;
        }
      }
      if (v === "air3") {
        // the whole run from the north-east, high over the tower: the giant loop (v233) after the lamp in the
        // foreground left, the forks and the triple loop going away -- anchored on the lamp's rollers, so v232 frames the same
        L.api.setVehicle("helicopter"); L.api.spawnAt(0, 0); for (let i = 0; i < 10; i++) L.update(1 / 60);
        const a = T.segs.main2.S.find(q => q.type === "booster");
        const P = [a.x + 420, T.g0 + 240, a.z + 360], tx = (a.x + cx) / 2, tz = (a.z + cz) / 2;
        hold = () => { st.phase = "AIRBORNE"; st.x = P[0]; st.y = P[1]; st.z = P[2]; heli.vx = heli.vz = heli.vy = 0; heli.altitude = P[1]; heli.target = null;
                       st.heading = Math.atan2(-(tx - P[0]), -(tz - P[2])); };
        L.api.setView(true);
      } else if (v === "air2") {
        L.api.setVehicle("helicopter"); L.api.spawnAt(0, 0); for (let i = 0; i < 10; i++) L.update(1 / 60);
        const a = T.segs.main3.S[0], b = T.segs.main4.S[0], mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2;
        const P = [mx + 260, Math.max(a.y, b.y) + 170, mz + 200];
        hold = () => { st.phase = "AIRBORNE"; st.x = P[0]; st.y = P[1]; st.z = P[2]; heli.vx = heli.vz = heli.vy = 0; heli.altitude = P[1]; heli.target = null;
                       st.heading = Math.atan2(-(mx - P[0]), -(mz - P[2])); };
        L.api.setView(true);
      } else if (v === "air") {
        L.api.setVehicle("helicopter"); L.api.spawnAt(0, 0); for (let i = 0; i < 10; i++) L.update(1 / 60);
        const P = [cx + 300, T.g0 + 220, cz + 260];
        hold = () => { st.phase = "AIRBORNE"; st.x = P[0]; st.y = P[1]; st.z = P[2]; heli.vx = heli.vz = heli.vy = 0; heli.altitude = P[1]; heli.target = null;
                       st.heading = Math.atan2(-(cx - P[0]), -(cz - P[2])); };
        L.api.setView(true);
      } else if (v === "hwy") {
        L.api.setVehicle("car"); L.api.spawnAt(0, 0); for (let i = 0; i < 10; i++) L.update(1 / 60);
        const n = L.hwyNearest(cx, cz), q = L.hwySampleAt(n.s - 350), lat = -(L.HW.medianW / 2 + L.HW.laneW * 0.5);
        const x = q.x - q.fz * lat, z = q.z + q.fx * lat;
        hold = () => { st.x = x; st.z = z; st.y = q.y; st.speed = 0; st.heading = Math.atan2(-(cx - x), -(cz - z)); };
        L.api.setView(true);
      } else {
        L.api.setVehicle("car"); L.api.spawnAt(0, 0); for (let i = 0; i < 10; i++) L.update(1 / 60);
        L.api.setView(!v.split("@")[0].endsWith("seat"));
        T.on = true; T.lift = null; T.air = null; T.bang = null; T.bounce = null;
        let seg = "main0", s = 24, vel = 12;
        const topOf = (id, n) => { const sg = T.segs[id]; let best = 0, by = -1e9, k = 0, inLoop = false;
          for (const q of sg.S) { if (q.type === "loop" && !inLoop) { inLoop = true; k++; } if (q.type !== "loop") inLoop = false; if (inLoop && k === n && q.y > by) { by = q.y; best = q.s; } } return best; };
        if (v.startsWith("loop")) { s = topOf("main0", 1) - 2; vel = 17; }
        if (v === "triple") { seg = "main4"; s = topOf("main4", 2) - 18; vel = 26; }
        if (v === "cork") { seg = "A_stunt"; s = 70; vel = 24; }
        if (v.startsWith("deck")) { seg = "deck"; s = +(v.split("@")[1] || 0); vel = 0; }
        if (v === "lane") { seg = "exit"; s = 70; vel = 12; }
        if (v.startsWith("signC") || v.startsWith("signD")) { seg = v.startsWith("signC") ? "main2" : "main3"; const sg = T.segs[seg], sign = T.signs.find(k => k.seg === seg); s = sign.s - 70; vel = 0; }
        if (v === "loopC") { seg = "C_loop"; s = topOf("C_loop", 1) - 2; vel = 17; }
        if (v === "loopD") { seg = "D_loop"; s = topOf("D_loop", 1) - 2; vel = 19; }
        if (v.startsWith("giant")) {
          seg = T.order.find(p => p.S.some(q => q.col)).id; const ks = T.segs[seg].S.filter(q => q.type === "loop" && q.col), s0 = ks[0].s, s1 = ks[ks.length - 1].s;
          if (v === "giant-in") { s = s0 - 24; vel = 30; }
          else if (v.startsWith("giant-top")) { s = ks.reduce((m, q) => q.y > m.y ? q : m).s - 2; vel = 22; }
          else if (v === "giant-out") { s = s1 + 12; vel = 30; }
        }
        if (v.startsWith("jump")) {
          // run it for real off the kicker, and hold the frame high over the gap
          const id = v === "jumpB" ? "B_stunt:0" : v === "jumpC" ? "C_jump:0" : "D_jump:0";
          T.seg = id; T.s = Math.max(0, T.segs[id].len - 40); T.v = 40;
          for (let i = 0; i < 60 * 6; i++) { st.touching = true; st.touchIsPoint = false; st.ctrlBank = 0; L.update(1 / 60); if (T.air && T.air.t > 0.4 && T.air.vy < 0.5) break; }
          st.touching = false;
          window.__hold = () => {};
          return;
        }
        if (v === "net") { seg = T.order[T.order.length - 1].id; s = T.order[T.order.length - 1].len - 1; vel = 40; }
        T.seg = seg; T.s = s; T.v = vel;
        hold = v === "net" ? () => {} : () => { T.seg = seg; T.s = s; T.v = vel; };
        if (v === "net") { for (let i = 0; i < 120; i++) { st.touching = true; L.update(1 / 60); if (T.air && T.air.t > 0.8) break; } }
      }
      window.__hold = hold;
      for (let i = 0; i < 90; i++) { hold(); L.update(1 / 60); }
      hold();
    }, v);
    await page.evaluate(() => { for (let i = 0; i < 3; i++) { window.__hold(); window.__paint(); } });
    await page.screenshot({ path: path.join(out, v + ".png"), timeout: 180000 });
    console.log("wrote", path.join(out, v + ".png"));
  }
  await browser.close(); srv.close();
}
module.exports = render;
if (require.main === module) {
  const args = process.argv.slice(2), root = args[0] && fs.existsSync(path.join(args[0], "cockpit")) ? args.shift() : path.join(__dirname, "..");
  render(path.resolve(root), args.length ? args : ["drop-seat", "loop-chase", "loop-seat", "triple", "cork", "net", "air", "hwy", "deck-seat", "deck", "lane"]);
}
