"use strict";
// THE RESCUES IN PARTS AND THE RADIO BUTTON (v286; rescuekit.js, rescueparts.js, deck.js), on the iPad both ways.
//   RP1  every value of every part of the three rescues: at its step its own thing is drawn, in the picture, not under a button, big enough to know;
//        what the other values would show is not there; no bang; nothing of it is a solid
//   RP2  every value has its line (its file in the act's list), and only the chosen parts' lines are wanted by the voice
//   RP3  the calls that come by themselves: the parts never the same twice running, every one of a part before any comes back
//   RP4  the radio button: up in all four vehicles with a mission, in its own slot, clear of every other button; a tap starts one, joined, and the
//        button goes; it is back after; gone behind the cards
//   RP5  the bus he can see never changes: near it, its place and its look stay, and the call is about it
const { fakeTouchInstall } = require("./noisy_drive.js"), { heliRescueInstall } = require("./heli_rescue_play.js"), { boatRescueInstall } = require("./boat_rescue_play.js"), { truckRescueInstall } = require("./truck_rescue_play.js"), { kiteRobbersInstall } = require("./kite_robbers_play.js");
const fs = require("fs"), path = require("path");
const SETS = [["heli", "climber", 4, [heliRescueInstall]], ["boat", "ship", 3, [heliRescueInstall, boatRescueInstall]], ["truck", "bus", 3, [heliRescueInstall, truckRescueInstall]],
  ["kite", "robbers", 0, [heliRescueInstall, kiteRobbersInstall]]];   // (his parts are kite_robbers_checks' own: only the button here)
module.exports = async function rescuePartsChecks({ newPage, check, beat }) {
  for (const [W, HH] of [[1024, 768], [820, 1180]]) {
    const at = `${W}x${HH}`, land = W > HH;
    for (const [name, act, hands, inst] of SETS) {
      const { page, ctx, errors } = await newPage(W, HH); await page.evaluate(fakeTouchInstall); for (const f of inst) await page.evaluate(f); await page.evaluate(() => { __lp.noRender = true; });
      const all = [];
      for (let n = 0; n < hands; n++) {
        const r = await page.evaluate(([name, act, n]) => {
          const H = __HR, S = __lp.state, D = RSQ_DEFS.find(d => d.key === act), p = {}, o = { bad: [], seen: {} }; for (const k in D.parts) p[k] = D.parts[k][n % D.parts[k].length]; p.where = D.where[n % D.where.length];
          if (name === "heli") { rsqReset(); H.start(0); const s = hr.sites.find(q => q.where === p.where); S.x = s.x - s.f.x * 420; S.z = s.z - s.f.z * 420; S.y = s.top + 14; heliHover(); S.heading = Math.atan2(-(s.x - S.x), -(s.z - S.z)); H.step(5); H.bangs = 0; }
          if (name === "boat") { rsqReset(); H.start(); const q = bre.sites.find(q => q.where === p.where); S.x = q.x + q.a.x * 420; S.z = q.z + q.a.z * 420; S.heading = Math.atan2(q.a.x, q.a.z); S.speed = 0; H.step(5); H.bangs = 0; }
          if (name === "truck") { if (!bzr.sites.length) H.start(); H.start(bzr.sites.findIndex(s => s.where === p.where)); }
          if (!rsqForce(act, p)) return { p, bad: ["no call"] }; H.step(3); const m = rsq.m; for (const k in p) if (m.parts[k] !== p[k]) o.bad.push(["part", k, m.parts[k]]);
          // is `g` drawn, in the picture, `least` px high, and not wholly under a button?
          const look = (tag, g, least) => {
            if (!g || !g.visible) { o.bad.push([tag, "not drawn"]); return; }
            for (let q = g; q; q = q.parent) if (!q.visible) { o.bad.push([tag, "hidden"]); return; }
            camera.updateMatrixWorld(); g.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(g), v = new THREE.Vector3(); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, back = false;
            for (let i = 0; i < 8; i++) { v.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).project(camera); if (!(v.z < 1)) back = true; const x = (v.x + 1) / 2 * innerWidth, y = (1 - v.y) / 2 * innerHeight; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
            const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, h = Math.round(Math.max(x1 - x0, y1 - y0)); o.seen[tag] = [Math.round(cx), Math.round(cy), h];
            if (back || cx < 10 || cy < 10 || cx > innerWidth - 10 || cy > innerHeight - 10) o.bad.push([tag, "off the picture", Math.round(cx), Math.round(cy)]); else if (h < least) o.bad.push([tag, "small", h]);
            for (const q of H.boxes()) if (cx > q.x0 && cx < q.x1 && cy > q.y0 && cy < q.y1) o.bad.push([tag, "under " + q.id]);
            g.traverse(q => { if (q.isMesh && !(q.userData.noSolid && q.userData.noShatter) && q !== bzr.bus.g) o.bad.push([tag, "a solid"]); });
          };
          const only = (list, on) => { for (const q of list) if (q !== on && Object.keys(rpHeld).some(k => k.split(":")[0] === q && rpHeld[k].visible)) o.bad.push([q, "drawn with " + on]); };
          if (name === "heli") {
            H.to("door"); H.step(20); look("who " + p.who, hr.cl, 60); look("wrong " + p.wrong, rpHeld[p.wrong], 60); only(["balloon", "snowball", "ladder"], p.wrong); for (const w in hr.who) if (w !== p.who && hr.who[w].visible) o.bad.push([w, "drawn too"]);
            H.to("up"); H.step(110); m.s.lift = 0.4; H.step(20); const g = p.surprise === "gust" ? "umbrella" : p.surprise; look("surprise " + g, rpHeld[g], 26); only(["goat", "gull", "umbrella"], g);
            H.to("land"); H.play({ react: 0.2 }, q => q.k.phase === "pay" && q.k.payT > 3); if (p.end === "dogs") for (let j = 0; j < 3; j++) look("dog" + j, rpHeld["dog:" + j], 30); else hr.folk.forEach((g, j) => look("folk" + j, g, 30)); if (p.end === "party") look("balls", rpHeld["balls:1"], 20);
          }
          if (name === "boat") {
            H.to("throw"); H.step(20); const b = bre.bodies[BR_PARTS.who.indexOf(p.who)]; look("who " + p.who, b, 100); if (bre.bodies.filter(q => q.visible).length !== 1) o.bad.push("two cargoes"); if (p.wrong !== "smoke") look("wrong " + p.wrong, rpHeld[p.wrong], 40); else if (!wakePuffs.some(q => q.life > 0 && q.mesh.position.y > TUNE.waterLevel + 12)) o.bad.push("no smoke"); only(["octopus", "weed"], p.wrong);
            H.to("tow"); H.act({ react: 0.1 }); let up = 0; const kind = { dolphins: "dolphin", gull: "gull", seal: "seal" }[p.surprise]; for (let i = 0; i < 300 && H.row() === "tow"; i++) { H.step(1); camera.updateMatrixWorld(); if (Object.keys(rpHeld).some(k => { const g = rpHeld[k]; if (k.split(":")[0] !== kind || !g.visible) return false; const v = g.position.clone().project(camera), y = (1 - v.y) / 2 * innerHeight; return v.z < 1 && Math.abs(v.x) < 0.95 && y > 10 && y < innerHeight * 0.8; })) up++; } { const bx = (g) => { g.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(g), v = new THREE.Vector3(), r = [1e9, -1e9, 1e9, -1e9]; for (let i = 0; i < 8; i++) { v.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).project(camera); const x = (v.x + 1) / 2 * innerWidth, y = (1 - v.y) / 2 * innerHeight; r[0] = Math.min(r[0], x); r[1] = Math.max(r[1], x); r[2] = Math.min(r[2], y); r[3] = Math.max(r[3], y); } return r; };
              const A = bx(vehicleModel); for (const k in rpHeld) if (k.split(":")[0] === kind && rpHeld[k].visible) { const q = bx(rpHeld[k]), w = Math.min(A[1], q[1]) - Math.max(A[0], q[0]), h = Math.min(A[3], q[3]) - Math.max(A[2], q[2]), c = w > 0 && h > 0 ? w * h / ((A[1] - A[0]) * (A[3] - A[2])) : 0; o.over = Math.max(o.over || 0, +c.toFixed(2)); } if (o.over > 0.4) o.bad.push(["his boat hidden by " + kind, o.over]); }
            o.up = up; if (up < 60) o.bad.push(["surprise " + kind, "seldom in the picture", up]); only(["dolphin", "gull", "seal"], kind);
            H.to("loose"); H.step(30); if (p.end === "dogs") for (let j = 0; j < 3; j++) look("dog" + j, rpHeld["dog:" + j], 24); else (p.end === "band" ? bre.band : bre.folk).forEach((g, j) => look(p.end + j, g, 24));
          }
          if (name === "truck") {
            H.to("line"); H.step(20); const b = bzr.bus.bodies[BZ_PARTS.who.indexOf(p.who)]; look("who " + p.who, b, 100); if (bzr.bus.bodies.filter(q => q.visible).length !== 1) o.bad.push("two buses"); const w = p.wrong === "tree" ? "log" : p.wrong; look("wrong " + w, rpHeld[w], 40); only(["cow", "ducks", "log"], w);
            H.to("pull"); H.step(90); look("surprise " + p.surprise, rpHeld[p.surprise], 30); only(["pig", "frog", "goose"], p.surprise);
            H.to("honk"); H.play({ react: 0.2 }, q => q.k.i === q.k.rows.length - 1 && q.k.phase === "pay" && q.k.payT > 9); if (p.end === "sheep")   // (they come into the picture as the bus drives up)
              for (let j = 0; j < 3; j++) look("sheep" + j, rpHeld["sheep:" + j], 14); else bzr.folk.forEach((g, j) => look("folk" + j, g, 12)); if (p.end === "party") look("table", rpHeld.table, 30);
          }
          o.p = p; o.bangs = H.bangs; rsqReset(); const left = H.leaves(); if (left.length) o.bad.push(["left", left]); return o;
        }, [name, act, n]);
        if (beat) beat(); console.log(`RP1 ${at} ${name} ${n} ` + JSON.stringify(r)); all.push(r);
      }
      if (hands) check(`RP1 ${at} ${name}: every value of every part is drawn at its step, in the picture, big enough, under no button, no other value's thing with it, no solid, no bang, nothing left`, all.length === hands && all.every(r => !r.bad.length && !r.bangs), all.filter(r => r.bad.length || r.bangs));
      if (land && hands) {
        const r = await page.evaluate((act) => {
          const A = VO_ACTS[act], D = RSQ_DEFS.find(d => d.key === act), o = { no: [], extra: [], n: voActLines(act).length }, T = [A.open, A.celebrate, ...Object.values(A.rows)].filter(v => v && v.by), P = Object.assign({ where: D.where }, D.parts);
          for (const k in P) { const t = T.filter(v => v.by === k); if (!t.length) o.no.push(k); for (const q of P[k]) if (!t.every(v => v[q])) o.no.push([k, q]); for (const v of t) for (const q in v) if (q !== "by" && !P[k].includes(q)) o.extra.push([k, q]); }
          const h = rsqHand(D), one = voActLines(act, Object.assign({ where: D.where[0] }, h)); o.one = one.length; o.other = one.filter(f => { const m = f.match(/_(\w+)$/); return m && m[1] !== "all" && !Object.values(Object.assign({ where: D.where[0] }, h)).includes(m[1]); }); o.files = voActLines(act); return o; }, act);
        r.gone = r.files.filter(f => !fs.existsSync(path.join(__dirname, "..", "cockpit/audio/voice", f + ".mp3"))); delete r.files; console.log("RP2 " + act + " " + JSON.stringify(r));
        check(`RP2 ${act}: every value of every part has its spoken line, recorded; a mission wants only its own parts' lines`, !r.no.length && !r.extra.length && !r.gone.length && !r.other.length && r.one < r.n, r);
        const c = await page.evaluate(([name, act]) => {
          const H = __HR, D = RSQ_DEFS.find(d => d.key === act), o = { bad: [], seq: [] }; localStorage.removeItem("lp.decks"); deckS.d = null; const near = D.keep; if (near) D.keep = null;
          for (let i = 0; i < 12; i++) { const h = rsqHand(D, true); o.seq.push(h); } if (near) D.keep = near;
          for (const k in D.parts) { const L = D.parts[k], s = o.seq.map(h => h[k]); s.forEach((q, i) => { if (i && q === s[i - 1]) o.bad.push([k, "twice"]); }); for (let i = 0; i + L.length <= 12; i += L.length) if (new Set(s.slice(i, i + L.length)).size !== L.length) o.bad.push([k, "not all", i]); }
          delete o.seq; return o; }, [name, act]);
        check(`RP3 ${act}: a part is never the same twice running, and all of its values come before one comes back`, !c.bad.length, c);
      }
      const b = await page.evaluate(([name, act]) => {
        const H = __HR, S = __lp.state, o = {}, box = () => { const r = el.radioBtn.getBoundingClientRect(); return r.width ? [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)] : null; };
        rsqReset(); if (name === "truck") H.start(0, 95, 95); else H.start(name === "heli" ? 0 : undefined); if (name === "heli") heliHover(); H.step(60); rsq.wait = 60;
        o.up = !!box(); o.box = box(); { const L = rsqDefsNow(), t = Date.now(); for (let i = 0; i < 40; i++) L.some(d => rsqMay(d, true)); o.askMs = (Date.now() - t) / 40; } o.clash = btnSlotClashes(); if (o.box) { const [x0, y0, x1, y1] = o.box; o.hit = [[(x0 + x1) / 2, (y0 + y1) / 2], [x0 + 12, (y0 + y1) / 2], [x1 - 12, (y0 + y1) / 2]].every(([x, y]) => { const e = document.elementFromPoint(x, y); return !!e && (e === el.radioBtn || el.radioBtn.contains(e)); }); o.over = H.boxes().filter(q => q.id !== "radioBtn" && q.x1 > x0 && q.x0 < x1 && q.y1 > y0 && q.y0 < y1).map(q => q.id); o.in = x0 >= 0 && y0 >= 0 && x1 <= innerWidth && y1 <= innerHeight;
          H.tap((x0 + x1) / 2, (y0 + y1) / 2); H.step(2); }
        o.on = !!rsq.m && !rsq.m.call && rsq.m.def.kind === vehKind(); o.gone = !box(); o.first = rsq.m && rsq.m.parts; rsqEnd("left"); H.step(45); o.again = !!box(); if (o.again) { const [x0, y0, x1, y1] = box(); H.tap((x0 + x1) / 2, (y0 + y1) / 2); H.step(2); o.second = rsq.m && rsq.m.parts; }
        o.same = o.first && o.second ? Object.keys(o.first).filter(k => k !== "where" && o.first[k] === o.second[k]) : ["none"]; if (name === "truck") o.same = o.same.filter(k => k !== "who");
        rsqReset(); H.step(40); const q = (!el.menuBtn.classList.contains("hidden") ? el.menuBtn : el.vehBtn).getBoundingClientRect(); H.tap(q.left + q.width / 2, q.top + q.height / 2); H.step(5); o.menu = menuOpen(); o.behind = !!box() && document.elementFromPoint(o.box[0] + 30, o.box[1] + 30) === el.radioBtn; __lp.api.skipScreens(); return o; }, [name, act]);
      console.log(`RP4 ${at} ${name} ` + JSON.stringify(b));
      check(`RP4 ${at} ${name}: the radio button is up, on the glass, under nothing and over nothing; a tap starts a mission, joined, and the button goes; it is there again after, with other parts; not over the cards`, b.up && b.hit && b.in && !b.over.length && !b.clash.length && b.on && b.gone && b.again && !b.same.length && b.menu && !b.behind, b);
      if (land && name === "truck") {
        const r = await page.evaluate(() => { const H = __HR, S = __lp.state, o = { bad: [] }; for (let i = 0; i < 8; i++) { rsqReset(); H.start(i % bzr.sites.length, 90, 60); H.step(10); const B = bzr.bus, k = bzr.look, s = B.site; rsq.wait = 0.02; const near = Math.hypot(B.x - S.x, B.z - S.z); for (let j = 0; j < 900 && !rsq.m; j++) { H.step(1); if (near < BZ.stay && (bzr.look !== k || B.site !== s)) o.bad.push([i, "changed"]); } if (rsq.m && near < BZ.stay && (rsq.m.parts.who !== k || rsq.m.site !== s)) o.bad.push([i, "called another", rsq.m.parts, k]); o.n = (o.n || 0) + (rsq.m ? 1 : 0); } return o; });
        check("RP5 the bus he can see keeps its place and its look, and the call is about it", !r.bad.length && r.n >= 4, r);
      }
      check(`rescue parts ${at} ${name}: no page errors`, !errors.length, errors.slice(0, 3)); await ctx.close();
    }
  }
};
