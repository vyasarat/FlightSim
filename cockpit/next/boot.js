// WORKING RULES -- THE BRIDGE (cockpit/next/, the engine spike)
//
// Boots HIS REAL GAME on three.js r187 without editing one of its files:
//   1. import r187 and its GLTFLoader as modules (the showpiece's vendored copy, cockpit/look/vendor/three/);
//   2. window.THREE = shim.js's writable copy with r128's behaviour put back;
//   3. fetch ../index.html (the game's own page, whatever it is today), drop its two engine script tags
//      (three.min.js, GLTFLoader.js), add <base href="../"> so every relative path still means cockpit/..., add
//      next/light.js after main.js, and write that document in place of this one. The parser then runs the game's
//      classic scripts in index.html's order, in one global scope, exactly as in his game.
// So this page can never drift from the game: it has no copy of its markup, its styles or its script list.
//
// Query (all optional; everything else in the query is the game's own, e.g. rig=1):
//   lt=a,b,c,d | all   the new light, a part at a time (light.js): a colour + tone, b environment + materials,
//                      c soft shadows that follow him, d the finishing passes. Any of them implies look=new.
//   q=high|med|low     the cost tier of the new light (light.js NEXT.tiers; default med)
//   fps=1              frame-time digits, bottom left (this page only)
//   shim=-geometry,... leave a part of the r128 shim out (to see what it is for)
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { SHIM, legacyThree, shimReport } from './shim.js';
import { NEXT } from './tune.js';
import { patchLight } from './chunks.js';
import { makePost } from './post.js';

const Q = new URLSearchParams(location.search);
const lt = (Q.get('lt') || '').split(',').filter(Boolean);
const parts = { a: false, b: false, c: false, d: false };
for (const k of lt) { if (k === 'all') for (const p in parts) parts[p] = true; else if (k in parts) parts[k] = true; }
const anyLight = Object.values(parts).some(Boolean);
// the new light stands on the game's own ?look=new path (no log depth, the sky in its own pass: look.js)
if (anyLight && !/[?&]look=new(&|$)/.test(location.search)) {
  history.replaceState(null, '', location.pathname + (location.search ? location.search + '&' : '?') + 'look=new' + location.hash);
}
const shim = Object.assign({}, SHIM);
for (const k of (Q.get('shim') || '').split(',')) if (k.startsWith('-') && k.slice(1) in shim) shim[k.slice(1)] = false;
if (parts.b) shim.envCut = false;                    // (b) the environment lights Lambert and Phong too, as r187 has it
if (parts.d) shim.rendererParams = { antialias: false };   // (d) the frame is multisampled in its own target; the canvas need not be

const chunks0 = Object.assign({}, T.ShaderChunk);   // r187's chunks as shipped (light.js puts one back)
window.THREE = legacyThree(T, GLTFLoader, shim);
window.__next = {
  T, GLTFLoader, NEXT, makePost, parts, anyLight, shim, chunks0, report: shimReport(), chunks: anyLight ? patchLight(T, parts, NEXT) : null,
  q: Q.get('q') || 'med', fps: Q.get('fps') === '1', ready: false, error: null,
};

try {
  const res = await fetch('../index.html', { cache: 'no-store' });
  if (!res.ok) throw new Error('the game page: ' + res.status);
  let html = await res.text();
  const cut = (tag) => { if (!html.includes(tag)) throw new Error('not found in the game page: ' + tag); html = html.replace(tag, ''); };
  cut('<script src="three.min.js"></script>');
  cut('<script src="GLTFLoader.js"></script>');
  const main = '<script src="js/main.js"></script>';
  if (!html.includes(main)) throw new Error('not found in the game page: ' + main);
  html = html.replace(main, main + '\n<script src="next/light.js"></script>');
  html = html.replace('<head>', '<head>\n<base href="../">\n<meta name="robots" content="noindex">').replace(/<link rel="manifest"[^>]*>/, '');
  document.open();
  document.write(html);
  document.close();
} catch (e) {
  console.error('next: ' + (e && e.stack || e));
  window.__next.error = String(e && e.message || e);
}
