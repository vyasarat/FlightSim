// The entry of cockpit/three187.js (scripts/next/build_three187.js): three.js r187 and its GLTFLoader behind the
// r128 shim, as the one global the game's classic scripts expect. `THREE.__engine` is for tools and checks only (the
// revision, the shim's report, r187's own untouched namespace); the game never reads it.
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { legacyThree, shimReport, SHIM } from './three187_shim.js';

const L = legacyThree(T, GLTFLoader);
Object.defineProperty(L, '__engine', { value: { revision: T.REVISION, report: shimReport(), shim: SHIM, raw: T }, enumerable: false });
globalThis.THREE = L;
