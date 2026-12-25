"use strict";
// THE DECKS (v286, js/deck.js): what the missions and their parts are dealt from.
//   DE1  every card once before any comes back, never one twice running (over the reshuffle too), in more than one order
//   DE2  a peek marks nothing and keeps its word; a card that cannot come waits its turn and comes first when it can
//   DE3  remembered across a relaunch: the deck goes on where it was
//   DE4  a missing, broken or foreign save, or none allowed at all, starts fresh and never throws
//   DE5  not one draw from the shared Math.random
//   DE6  the robbers are dealt from it
module.exports = async function deckChecks({ newPage, check }) {
  const { page, ctx, errors } = await newPage(1024, 768), ev = (f, a) => page.evaluate(f, a);
  await ev(() => { window.__fresh = (s) => { if (s === undefined) localStorage.removeItem("lp.decks"); else localStorage.setItem("lp.decks", s); deckS.d = null; }; });
  let r = await ev(() => {
    const o = { bad: [], orders: {} }; __fresh();
    for (const n of [2, 3, 4, 7]) { const L = Array.from({ length: n }, (_, i) => "c" + i); let last = null;
      for (let round = 0; round < 40; round++) { const got = []; for (let i = 0; i < n; i++) { const c = deckTake("n" + n, L); if (c === last) o.bad.push(["twice", n, round]); last = c; got.push(c); } if (new Set(got).size !== n) o.bad.push(["not all", n, round, got.join()]); if (n === 3) o.orders[got.join()] = 1; } }
    o.one = [deckTake("one", ["a"]), deckTake("one", ["a"])].join(); o.none = deckTake("none", []); o.orders = Object.keys(o.orders).length; return o; });
  console.log("DE1 " + JSON.stringify(r));
  check("DE1 (v286) a deck deals every card once before any comes back, never one twice running over the reshuffle, in more than two orders", !r.bad.length && r.orders > 2 && r.one === "a,a" && r.none === null, r);
  r = await ev(() => {
    const L = ["a", "b", "c", "d"], o = { bad: 0, first: 0 }; __fresh();
    for (let i = 0; i < 30; i++) { const p = deckPeek("p", L); if (deckPeek("p", L) !== p || deckTake("p", L) !== p) o.bad++; }
    for (let i = 0; i < 20; i++) { __fresh(); const ok = q => q !== "d"; let last = null; for (let j = 0; j < 7; j++) { const c = deckTake("q", L, ok); if (c === "d" || c === last) o.bad++; last = c; } if (deckTake("q", L) === "d") o.first++; }
    const only = deckTake("q", L, q => q === "b"), w = deckPeek("q", L, q => q === "c"); o.only = only + w + deckPeek("q", L, q => q === "a"); return o; });
  console.log("DE2 " + JSON.stringify(r));
  check("DE2 (v286) a peek marks nothing and keeps its word; a card that could not come is the next one when it can", !r.bad && r.first === 20 && r.only === "bca", r);
  r = await ev(() => { const L = ["a", "b", "c", "d", "e"]; let bad = 0; __fresh(); for (let i = 0; i < 40; i++) { const got = []; for (let j = 0; j < 5; j++) { got.push(deckTake("r", L)); deckS.d = null; } if (new Set(got).size !== 5) bad++; } return { bad, save: localStorage.getItem("lp.decks").length }; });
  check("DE3 (v286) relaunched after every card, the deck goes on where it was", !r.bad && r.save < 4000, r);
  r = await ev(() => {
    const L = ["a", "b", "c"], o = { bad: [] }, S = ["", "{", "null", "7", "[]", '"x"', '{"d":7}', '{"seed":"x","d":{"s":"a"}}', '{"d":{"s":[1,null,{}, "gone","a","a"]}}', '{"seed":null,"d":{"__proto__":["a"],"s":["zz"]}}'];
    for (const s of S) try { __fresh(s); const got = [1, 2, 3, 4, 5, 6].map(() => deckTake("s", L)); if (new Set(got).size !== 3 || got.some((q, i) => q === got[i - 1] || !L.includes(q))) o.bad.push([s, got.join()]); } catch (e) { o.bad.push([s, String(e)]); }
    const g = Storage.prototype.getItem, t = Storage.prototype.setItem; Storage.prototype.getItem = Storage.prototype.setItem = () => { throw new Error("no storage"); };
    try { deckS.d = null; deckTake("s", L); } catch (e) { o.bad.push(["denied", String(e)]); } finally { Storage.prototype.getItem = g; Storage.prototype.setItem = t; } return o; });
  check("DE4 (v286) a missing, broken or foreign save, or no storage at all, starts fresh and never throws", !r.bad.length, r);
  r = await ev(() => { const was = Math.random; let n = 0; Math.random = () => { n++; return was(); }; try { __fresh(); for (let i = 0; i < 50; i++) deckTake("m", ["a", "b", "c"]); } finally { Math.random = was; } return n; });
  check("DE5 (v286) the decks draw nothing from the shared random stream", r === 0, r);
  r = await ev(() => { __fresh(); const o = { bad: 0 }, seen = {}; for (let i = 0; i < 9; i++) { const next = deckHand("robbers"), p = krPick(); for (const k in KR_PARTS) { if (p[k] !== next[k]) o.bad++; (seen[k] = seen[k] || []).push(p[k]); } } for (const k in seen) for (const j of [0, 3, 6]) if (new Set(seen[k].slice(j, j + 3)).size !== 3) o.bad++; __fresh(); return o; });
  check("DE6 (v286) the robbers' parts are dealt from the decks: each of a part once in every three missions, and the next hand known before the call", !r.bad, r);
  check("deck: no page errors", !errors.length, errors.slice(0, 3)); await ctx.close();
};
