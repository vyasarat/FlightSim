"use strict";
// ---------------------------------------------------------------------------
// WORKING RULES -- THE DECKS (v286; the parent, 2026-12-24: "Never the same one twice in a row, and he sees everything
// once before anything comes back"). One deck per list, by name: the missions of a vehicle, and every part of a mission.
//
// THE RULE: a card not dealt since the last reshuffle comes before any that was; the last one dealt never comes next, over
// the reshuffle too. `ok(card)` says which can come now (a place too far away cannot): if every one of those was dealt
// already, the one dealt longest ago comes, and the rest keep their turn. Only a list with one card that can come repeats.
// PEEK AND TAKE: deckPeek says which comes next and marks nothing (the voice gets its lines ready); it says the same until
// that card is taken or cannot come. deckTake deals it.
// REMEMBERED across a relaunch in localStorage "lp.decks", beside lp.vehicle: { seed, d: { name: [cards, oldest first] }, n: { name: how many
// of them, from the end, are of this round } }. A
// missing or broken save starts fresh, a card no longer in the list is dropped, and nothing here ever throws.
// ITS OWN STREAM (deckS.seed, saved too): never Math.random, which the traffic shares.
// ---------------------------------------------------------------------------
const deckS = { d: null, n: {}, seed: 0, next: {}, hands: {} };
function deckLoad() {
  if (deckS.d) return;
  deckS.d = {}; deckS.n = {}; deckS.next = {}; deckS.seed = TUNE.deck.seed >>> 0;
  try {
    const s = JSON.parse(localStorage.getItem(TUNE.deck.save) || "null");
    if (!s || typeof s !== "object") return;
    if (Number.isFinite(s.seed)) deckS.seed = s.seed >>> 0;
    if (s.d && typeof s.d === "object") for (const k of Object.keys(s.d)) if (Array.isArray(s.d[k])) deckS.d[k] = s.d[k].filter((q, i, a) => typeof q === "string" && a.indexOf(q) === i);
    if (s.n && typeof s.n === "object") for (const k of Object.keys(deckS.d)) if (Number.isInteger(s.n[k]) && s.n[k] > 0 && s.n[k] <= deckS.d[k].length) deckS.n[k] = s.n[k];
  } catch (err) {}
}
function deckSave() { try { localStorage.setItem(TUNE.deck.save, JSON.stringify({ seed: deckS.seed, d: deckS.d, n: deckS.n })); } catch (err) {} }
function deckRnd() { deckS.seed = (Math.imul(deckS.seed, 1664525) + 1013904223) >>> 0; return deckS.seed / 4294967296; }
// what has been dealt of this list: `out`, oldest first (its last one is the last dealt), and `now`, those of this round
function deckWas(name, list) {
  const d = Object.prototype.hasOwnProperty.call(deckS.d, name) ? deckS.d[name] : [], n = deckS.n[name] || 0, now = d.slice(d.length - n).filter(q => list.includes(q));
  return { out: d.filter(q => list.includes(q)), now: now.length < list.length ? now : [] };   // (all of them seen: reshuffled, the last one still remembered)
}
function deckPeek(name, list, ok) {
  deckLoad();
  const can = ok ? list.filter(ok) : list; if (!can.length) return null;
  const was = deckS.next[name]; if (was !== undefined && can.includes(was)) return was;
  const { out, now } = deckWas(name, list), last = out[out.length - 1];
  let from = can.filter(q => q !== last && !now.includes(q));
  if (!from.length) from = [out.find(q => q !== last && can.includes(q)) || can[0]];
  return deckS.next[name] = from[Math.min(from.length - 1, Math.floor(deckRnd() * from.length))];
}
function deckTake(name, list, ok) { const c = deckPeek(name, list, ok); if (c !== null) deckDealt(name, list, c); return c; }
// this card has been dealt (whoever chose it)
function deckDealt(name, list, card) {
  deckLoad();
  const { out, now } = deckWas(name, list), n = now.includes(card) ? now.length : now.length + 1;
  deckS.d[name] = out.filter(q => q !== card).concat(card); deckS.n[name] = n < list.length ? n : 0; delete deckS.next[name]; deckSave();
}
// A HAND: one card of each part of a mission. deckParts(key, { part: [cards] }) once; then the next hand, seen or dealt
function deckParts(key, parts) { deckS.hands[key] = parts; return parts; }
function deckHand(key, take) { const P = deckS.hands[key], h = {}; for (const k in P) h[k] = (take ? deckTake : deckPeek)(key + "." + k, P[k]); return h; }
