"use strict";
// WORKING RULES -- THE FRAME'S CHEAP WINS (v263; evidence/perf/profile.md says where the frame went)
//
// The parent's iPad bench (v262): his game runs at about 51 fps, pixels are nearly free, and the cost is the number of
// draws and the CPU work per frame. This file cuts draws WITHOUT CHANGING A PIXEL, and without touching a builder: it
// works on the scene as the game built it, and everything it does undoes itself the moment the game touches the thing.
// One win here and a second in flight.js (2, below), each with a bench-only switch (PERF.wins; the bench page's
// "... OFF" rows):
//
// 1. `batch` -- THE DRAW-COUNT CUT. The airfields, the bridges and the venues are hundreds of small plain boxes and
//    cylinders, one draw each. Meshes that (a) hang off the SAME parent, (b) wear the SAME plain material object,
//    (c) have stood still for `stableFrames`, are drawn as ONE merged mesh instead: their geometry baked into the
//    parent's space, the batch drawn with the parent's own world matrix and the same material object (so a colour the
//    game changes on that material still changes). The "parent" reaches up through groups that themselves stand still
//    and are shown, as far as the thing in the scene they belong to: a parked aeroplane's parts join the airfield's;
//    such a group is watched like an original, and one that moves or hides is never reached through again.
//    The originals stay exactly where they are in the scene graph, with their `visible`, their userData and their
//    place in solids.js, the explosions and every list that holds them. HOW AN ORIGINAL IS NOT DRAWN: its `layers`
//    object is swapped for one with the same mask (1) whose `test()` says no only WHILE THE SCENE IS BEING DRAWN
//    (between scene.onBeforeRender and scene.onAfterRender). So everything else that asks is answered as before:
//    a Raycaster (heli.js's pick, marsbase.js's drone pick, car.js's tap: they run in the update, never in a draw)
//    hits it, and a clone of it (a dropped booster, a stage, a fairing half: Object3D.copy copies the MASK, which is
//    1) is an ordinary drawn mesh. (The first v263 moved the original to another layer: clones were born invisible
//    and picks went through. The law-reviewer's two blocks; perf_checks holds both now.) A writer of layers
//    (race.js's cull, look.js's back layer) changes the mask: the batch dissolves that frame and the mask is kept.
//    (v264) THE OTHER HIDER: under ?look=new the dusk's cull (lookdusk.js lookDuskCullDraw) swaps a small far thing's
//    `layers` for the length of a draw and puts back what it found. It never swaps an original that wears a stand-in
//    of this file (PERF.hidden), and it hides a BATCH's mesh when every original of it is the cull's. Anybody else
//    who swaps an original's layers round a draw dissolves its batch in that draw, and the stand-in they then put
//    back is made an ordinary Layers (dissolve): it hides nothing. dusk_checks DK6 holds all of it.
//    - EVERY RENDER, before it draws (scene.onBeforeRender), each batch checks each of its originals: same parent,
//      visible, same material, same geometry (every attribute's version, the draw range), same shadow flags, no render
//      hook, same position / rotation / scale, its layers untouched. One difference -- a bang hid it, a door moved, a lamp blinked, a truck drove off --
//      and the batch is dissolved IN THAT FRAME, before the draw: the originals are drawn as they always were. The one
//      that changed is never batched again; the rest re-form after `cooldownFrames`.
//    - a batch is drawn exactly when its originals would be: its `visible` is its parent's chain to the scene, asked
//      every render (the landmark cull, a venue hidden, a thing taken out of the scene: after `awayFrames` out of the
//      scene the batch is dropped, so a vehicle he left holds nothing here).
//    - what is NEVER batched: anything transparent, anything with a patched shader (art.js's detail textures read the
//      mesh's own origin: `onBeforeCompile` as an own property) or a ShaderMaterial, instanced / skinned meshes, a mesh
//      with its own render hook, render order, material array, morphs, a mirrored scale, an odd attribute.
//    - a batch holds meshes within one `cell` (metres, in the parent's space) of its first, and its vertices are
//      measured from that one's place: small numbers, as the originals' were (baked from the world's origin, a
//      runway's edge line 6 km out moved by a fraction of a pixel sample -- seen in the pixel comparison, gone with this).
//    - opaque things only, so the order they are drawn in cannot matter (the depth test decides).
//    - the scene is looked over a little every render (`scanStep` objects), never all at once: no frame pays for it.
//      New batches are made at the end of a look, at most `maxBuild` a render, and only on the first render after an
//      update() (input.js frameCount), so two draws of the same instant (a check's "with it / without it", the bench's
//      2x) are the same draw.
// 2. `walk` -- THE CRASH WARNING'S WALK (flight.js crashWarnStructure, solids.js forEachSolidNear; solidQuery's and
//    solidCol's box asked first). The biggest thing in the frame besides drawing was the alarm's "structure ahead":
//    the registry's ten thousand records walked five times a frame while he flies, each asked whether it is hidden
//    before whether it is anywhere near. Now one walk, the box first. A yes-or-no with no side effect: the same
//    answer, always (perf_checks asks both ways at thousands of places).
//
// Tried and left out (profile.md): skipping the matrices of things that did not move. three.js recomposes all ~4,600
// objects every frame, but the arithmetic is the small part of that; the walk over the objects is the rest, and a
// per-object "did it move?" cost as much as it saved.
//
// - THE STREAM: every three.js object made here (a batch's mesh and geometry) is made on a private stream
//   (perfQuiet), so the game's Math.random is dealt exactly as before (stream_compare SAME).
// - Nothing here reads a clock: it counts renders.
// - The proof it changes nothing: scripts/perf_checks.js draws each place with the wins on and off and compares the
//   two frames pixel for pixel, asks the solids both ways, and pins the draw counts.
// - Every number is TUNE.perf.
const PERF = (() => {
  const T = TUNE.perf;
  // an original's stand-in layers (above): mask 1, and no to every test while the scene is being drawn
  let drawing = false;
  function hideTest(l) { return !drawing && (this.mask & l.mask) !== 0; }
  function hideLayers() { const l = new THREE.Layers(); l.test = hideTest; l.__ph = true; return l; }
  // a geometry as it stood: every attribute's version, the index's, the number of attributes, the draw range
  function geoVer(g) {
    let v = g.index ? g.index.version : 0, n = 0;
    for (const k in g.attributes) { v += g.attributes[k].version; n++; }
    return v + n * 1e9 + (g.drawRange.start !== 0 || g.drawRange.count !== Infinity ? 0.5 : 0);
  }
  const S = { frame: 0, batchOn: !!(T.on && T.batch), batches: [], cool: new Map(), tick: -1, fresh: false, built: 0, dissolved: 0, root: null,
    stack: [], groups: null, conts: null, queue: [], passes: 0 };
  let seed = T.seed;
  // three.js r128 draws Math.random for every object's and geometry's id: made here, they draw from a private stream
  function perfQuiet(fn) {
    const R = Math.random;
    Math.random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    try { return fn(); } finally { Math.random = R; }
  }

  const ATTRS = { position: 3, normal: 3, uv: 2, color: 3 };
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  function matOk(m) {
    return m && !Array.isArray(m) && !m.__pbNo && (m.isMeshLambertMaterial || m.isMeshBasicMaterial || m.isMeshPhongMaterial || m.isMeshStandardMaterial)
      && !m.transparent && m.opacity === 1 && m.depthWrite && m.depthTest && m.visible && !m.wireframe && !own(m, "onBeforeCompile")
      && !(m.userData && m.userData.art) && !m.displacementMap && !m.morphTargets && !m.skinning && !m.clippingPlanes && !m.alphaTest;
  }
  // "" (not a candidate) or the geometry's signature
  function geoSig(g) {
    if (!g || !g.isBufferGeometry || !g.attributes.position || !g.attributes.normal) return "";
    if (g.morphAttributes && Object.keys(g.morphAttributes).length) return "";
    if (g.drawRange.start !== 0 || g.drawRange.count !== Infinity) return "";
    let sig = "";
    for (const k in g.attributes) {
      const a = g.attributes[k];
      if (!ATTRS[k] || a.itemSize !== ATTRS[k] || a.isInterleavedBufferAttribute || a.isInstancedBufferAttribute || !(a.array instanceof Float32Array) || a.normalized) return "";
      sig += k[0];
    }
    return sig;
  }
  function meshOk(o) {
    return o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && !o.__pb && !o.__pbNo && o.visible && o.layers.mask === 1 && o.renderOrder === 0
      && o.matrixAutoUpdate && !own(o, "onBeforeRender") && !own(o, "onAfterRender") && !o.customDepthMaterial && !o.customDistanceMaterial
      && !(o.userData && o.userData.perfNoBatch) && matOk(o.material);
  }
  // a group a batch may reach up through: an ordinary object that stands still and is shown
  const nodeOk = o => o.visible && o.matrixAutoUpdate && !o.__pbNo && !o.isCamera && !o.isLight && !o.isBone && !o.isSkinnedMesh && !o.isInstancedMesh && !o.isLOD;
  const m4 = new THREE.Matrix4(), m5 = new THREE.Matrix4(), n3 = new THREE.Matrix3(), v3 = new THREE.Vector3();
  function snap(o, s) {
    const p = o.position, q = o.quaternion, c = o.scale;
    s[0] = p.x; s[1] = p.y; s[2] = p.z; s[3] = q._x; s[4] = q._y; s[5] = q._z; s[6] = q._w; s[7] = c.x; s[8] = c.y; s[9] = c.z;
  }
  function same(o, s) {
    const p = o.position, q = o.quaternion, c = o.scale;
    return s[0] === p.x && s[1] === p.y && s[2] === p.z && s[3] === q._x && s[4] === q._y && s[5] === q._z && s[6] === q._w && s[7] === c.x && s[8] === c.y && s[9] === c.z;
  }
  // a mesh's matrix in its container's space: its own, times every still group between them (into m4). False: the
  // way up no longer leads to the container through shown, still groups.
  function relTo(o, cont) {
    m4.compose(o.position, o.quaternion, o.scale);
    for (let p = o.parent; p !== cont; p = p.parent) {
      if (!p || !nodeOk(p)) return false;
      m4.premultiply(m5.compose(p.position, p.quaternion, p.scale));
    }
    return true;
  }
  // `list`: meshes gathered by a look (each with its place in the container, __px/__py/__pz). Each is asked again as
  // it stands now; fewer than `minBatch` left, and nothing is made.
  function build(key, list0, cont) {
    const list = [];
    for (const o of list0) if (meshOk(o) && relTo(o, cont) && m4.determinant() > 0 && same(o, o.__pc)) list.push(o);
    if (list.length < T.minBatch) return false;
    const first = list[0], mat = first.material;
    for (const o of list) if (o.material !== mat || o.castShadow !== first.castShadow || o.receiveShadow !== first.receiveShadow || o.frustumCulled !== first.frustumCulled || geoSig(o.geometry) !== geoSig(first.geometry)) return false;
    // the batch's own origin: its first mesh's place, so its vertices are small numbers (as the originals' were)
    relTo(first, cont);
    const ox = m4.elements[12], oy = m4.elements[13], oz = m4.elements[14];
    const nodes = [], seen = new Set();
    let n = 0;
    for (const o of list) n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count);
    const out = {};
    for (const k in first.geometry.attributes) out[k] = new Float32Array(n * ATTRS[k]);
    let at = 0;
    const srcs = [];
    for (const o of list) {
      const g = o.geometry, idx = g.index ? g.index.array : null, cnt = idx ? idx.length : g.attributes.position.count;
      relTo(o, cont);
      for (let p = o.parent; p !== cont; p = p.parent) if (!seen.has(p)) { seen.add(p); const s = new Float64Array(10); snap(p, s); nodes.push({ o: p, s, parent: p.parent }); }
      n3.getNormalMatrix(m4);
      m4.elements[12] -= ox; m4.elements[13] -= oy; m4.elements[14] -= oz;
      for (const k in out) {
        const src = g.attributes[k].array, dst = out[k], w = ATTRS[k];
        for (let i = 0; i < cnt; i++) {
          const v = idx ? idx[i] : i, d = (at + i) * w;
          if (k === "position") { v3.set(src[v * 3], src[v * 3 + 1], src[v * 3 + 2]).applyMatrix4(m4); dst[d] = v3.x; dst[d + 1] = v3.y; dst[d + 2] = v3.z; }
          else if (k === "normal") { v3.set(src[v * 3], src[v * 3 + 1], src[v * 3 + 2]).applyMatrix3(n3).normalize(); dst[d] = v3.x; dst[d + 1] = v3.y; dst[d + 2] = v3.z; }
          else for (let j = 0; j < w; j++) dst[d + j] = src[v * w + j];
        }
      }
      at += cnt;
      const s = new Float64Array(10); snap(o, s);
      srcs.push({ o, geo: g, ver: geoVer(g), s, parent: o.parent, real: o.layers, hide: null });
    }
    const b = perfQuiet(() => {
      const geo = new THREE.BufferGeometry();
      for (const k in out) geo.setAttribute(k, new THREE.BufferAttribute(out[k], ATTRS[k]));
      geo.computeBoundingSphere();
      const mesh = new THREE.Mesh(geo, mat);
      mesh.name = "perfBatch"; mesh.matrixAutoUpdate = false;
      mesh.castShadow = first.castShadow; mesh.receiveShadow = first.receiveShadow; mesh.frustumCulled = first.frustumCulled;
      mesh.userData.noSolid = true; mesh.userData.noShatter = true; mesh.userData.perfBatch = true;
      return { key, mesh, mat, away: 0, parent: cont, nodes, at: new THREE.Matrix4().makeTranslation(ox, oy, oz), srcs, cast: first.castShadow, recv: first.receiveShadow, cull: first.frustumCulled, obc: mat.onBeforeCompile };
    });
    for (const s of srcs) { s.hide = hideLayers(); s.o.layers = s.hide; s.o.__pb = b; }
    place(b);
    S.root.add(b.mesh);
    S.batches.push(b);
    S.built++;
    return true;
  }
  function dissolve(b) {
    // (its own layers back; a mask the game wrote meanwhile is kept)
    // (v264) and a stand-in somebody else is holding for the length of a draw (the dusk's cull swaps `layers` round its
    // draws and puts back what it found) is an ordinary Layers from here on: put back, it hides nothing
    for (const s of b.srcs) { const o = s.o; if (o.layers === s.hide) { s.real.mask = s.hide.mask; o.layers = s.real; } else { delete s.hide.test; s.hide.__ph = false; } o.__pb = null; }
    S.root.remove(b.mesh);
    b.mesh.geometry.dispose();
    S.cool.set(b.key, S.frame + T.cooldownFrames);
    S.dissolved++;
  }
  // drawn exactly when its originals would be, exactly where
  function place(b) {
    let vis = true, o = b.parent;
    for (; o.parent; o = o.parent) if (!o.visible) vis = false;
    if (o !== scene) { vis = false; b.away++; } else b.away = 0;   // (its parent is out of the scene: a vehicle he left, a thing torn down)
    b.mesh.visible = vis;
    if (vis) { b.mesh.matrixWorld.multiplyMatrices(b.parent.matrixWorld, b.at); b.mesh.matrix.copy(b.mesh.matrixWorld); }
  }
  function verify() {
    const B = S.batches;
    let gone = 0;
    for (let i = 0; i < B.length; i++) {
      const b = B[i], m = b.mat;
      let ok = !m.transparent && m.depthWrite && m.depthTest && m.opacity === 1 && m.visible && m.onBeforeCompile === b.obc && !(m.userData && m.userData.art);
      if (!ok) m.__pbNo = true;
      else for (let j = 0, L = b.nodes; j < L.length; j++) {
        const n = L[j], o = n.o;   // a still group between the batch's parent and a mesh of it: moved, hidden or re-hung, it is never reached through again
        if (o.parent !== n.parent || o.visible !== true || !o.matrixAutoUpdate || !same(o, n.s)) { o.__pbNo = true; ok = false; }
      }
      if (ok) for (let j = 0, L = b.srcs; j < L.length; j++) {
        const s = L[j], o = s.o, t = s.s, p = o.position, q = o.quaternion, c = o.scale;
        if (o.parent !== s.parent || o.visible !== true || o.material !== m || o.geometry !== s.geo || o.layers !== s.hide || s.hide.mask !== 1 || o.castShadow !== b.cast
          || o.receiveShadow !== b.recv || o.frustumCulled !== b.cull || o.renderOrder !== 0 || geoVer(s.geo) !== s.ver || own(o, "onBeforeRender") || own(o, "onAfterRender")
          || t[0] !== p.x || t[1] !== p.y || t[2] !== p.z || t[3] !== q._x || t[4] !== q._y || t[5] !== q._z || t[6] !== q._w || t[7] !== c.x || t[8] !== c.y || t[9] !== c.z) {
          o.__pbNo = true; ok = false;   // (every one that changed, not just the first: none of them is batched again)
        }
      }
      if (ok) { place(b); if (b.away > T.awayFrames) { dissolve(b); S.cool.delete(b.key); B[i] = null; gone++; } }
      else { dissolve(b); B[i] = null; gone++; }
    }
    if (gone) S.batches = B.filter(Boolean);
  }
  // THE LOOK: a walk of the scene, `budget` objects of it at a time (the stack waits between renders). Every object's
  // stillness is noted (__pc: its position / rotation / scale and the render it was last seen changed at); still, plain
  // meshes are gathered by container and material. At the walk's end the gathered groups become the queue to build.
  function look(budget) {
    const st = S.stack;
    if (!st.length) { st.push(scene, scene); S.groups = new Map(); S.conts = new Map(); }
    const groups = S.groups, conts = S.conts;
    while (st.length && budget-- > 0) {
      const cont = st.pop(), o = st.pop();
      if (o === S.root || !o.visible) continue;   // (a hidden thing and everything in it: nothing to gain, left alone)
      let still = false;
      if (o !== scene) {
        let c = o.__pc;
        if (!c) { c = o.__pc = new Float64Array(11); snap(o, c); c[10] = S.frame; }
        else if (!same(o, c)) { snap(o, c); c[10] = S.frame; }
        else still = S.frame - c[10] >= T.stableFrames;
        if (still && meshOk(o)) {
          const sig = geoSig(o.geometry);
          if (sig && relTo(o, cont) && m4.determinant() > 0) {
            const e = m4.elements;
            o.__px = e[12]; o.__py = e[13]; o.__pz = e[14];   // its place in the container's space
            const key = cont.id + "|" + o.material.id + "|" + sig + "|" + (o.castShadow ? 1 : 0) + (o.receiveShadow ? 1 : 0) + (o.frustumCulled ? 1 : 0);
            const g = groups.get(key);
            if (g) g.push(o); else { groups.set(key, [o]); conts.set(key, cont); }
          }
        }
      }
      // the container its children are baked into: a thing in the scene is its own subtree's; below it, a group that
      // stands still, shown, passes its own container down (its children are baked through it), any other is one itself
      const down = o === scene ? scene : o.parent === scene || !(still && nodeOk(o)) ? o : cont;
      const ch = o.children;
      for (let i = 0; i < ch.length; i++) st.push(ch[i], down);
    }
    if (st.length) return false;
    // the walk is done: what it gathered, cut into batches of one `cell` (the first mesh and every one within a cell
    // of it, then the same again with the rest)
    S.passes++;
    for (const [key, all0] of groups) {
      if (all0.length < T.minBatch) continue;
      let rest = all0;
      while (rest.length >= T.minBatch) {
        const p0 = rest[0], list = [], far = [];
        for (const o of rest) (Math.abs(o.__px - p0.__px) <= T.cell && Math.abs(o.__py - p0.__py) <= T.cell && Math.abs(o.__pz - p0.__pz) <= T.cell ? list : far).push(o);
        rest = far;
        if (list.length >= T.minBatch) S.queue.push({ key, list, cont: conts.get(key) });
      }
    }
    S.groups = S.conts = null;
    return true;
  }
  // the queue: at most `n` batches made now (a key the game disturbed waits out its cooldown, unless `all`)
  function make(n, all) {
    const Q = S.queue;
    while (Q.length && n > 0) {
      const q = Q.pop(), until = S.cool.get(q.key);
      if (until !== undefined) { if (S.frame < until && !all) continue; S.cool.delete(q.key); }
      if (build(q.key, q.list, q.cont)) n--;
    }
  }
  function sync() {
    drawing = false;
    S.frame++;
    S.fresh = frameCount !== S.tick; S.tick = frameCount;
    S.root.visible = true;   // (the dock's "hide the world below" walks the scene's children: the batches answer to their parents, never to it)
    if (S.batches.length) verify();
    if (!S.batchOn) return;
    if (S.queue.length) { if (S.fresh) make(T.maxBuild, false); }   // (new batches only on the first render after an update(): two draws of one instant are the same draw)
    else look(T.scanStep);
  }
  function batchSet(on) {
    S.batchOn = !!(on && T.on && T.batch);
    if (!S.batchOn) { for (const b of S.batches) dissolve(b); S.batches = []; S.cool.clear(); S.queue.length = 0; S.stack.length = 0; }
  }

  // the group the batches hang in, and the hook: race.js sets scene.onBeforeRender when its venues are built, so the
  // scene keeps whatever is set there and this runs after it
  perfQuiet(() => { S.root = new THREE.Group(); S.root.name = "perfBatches"; S.root.matrixAutoUpdate = false; S.root.userData.noSolid = true; scene.add(S.root); });
  let inner = own(scene, "onBeforeRender") ? scene.onBeforeRender : null;
  // (`drawing` is true from here to the scene's onAfterRender, and at no other time; a draw that threw, or a hook a
  // tool called with no draw behind it, leaves it true only until the next update: flight.js update() calls idle())
  const hook = function (r, sc, cam, rt) { if (inner) inner.call(this, r, sc, cam, rt); sync(); drawing = true; };
  Object.defineProperty(scene, "onBeforeRender", { configurable: true, enumerable: true, get() { return hook; }, set(f) { inner = f; } });
  let innerAfter = own(scene, "onAfterRender") ? scene.onAfterRender : null;
  const hookAfter = function (r, sc, cam) { drawing = false; if (innerAfter) innerAfter.call(this, r, sc, cam); };
  Object.defineProperty(scene, "onAfterRender", { configurable: true, enumerable: true, get() { return hookAfter; }, set(f) { innerAfter = f; } });

  return {
    hidden: o => !!(o.layers && o.layers.__ph),   // is this an original a batch stands for
    idle() { drawing = false; },
    drawing: () => drawing,
    wins: [
      { id: "batch", name: "draw-count cuts (still meshes merged)", info: "still meshes on one parent with one material: one draw", set(on) { batchSet(on); if (on) PERF.flush(); } },
      { id: "walk", name: "crash warning in one walk", info: "the solids asked once a frame for his path ahead, not five times", set(on) { crashWarnEach = !on; } },
    ],
    state() { return { batch: S.batchOn, walk: !crashWarnEach && !!(T.on && T.warnOneWalk) }; },
    // everything that can be batched now, is: a whole look and its whole queue at once (the bench after a switch; the checks)
    flush() {
      if (!S.batchOn) return;
      if (S.batches.length) verify();
      S.queue.length = 0; S.stack.length = 0;
      look(Infinity); make(Infinity, true);
    },
    stats() {
      let src = 0;
      for (const b of S.batches) src += b.srcs.length;
      return { frame: S.frame, batches: S.batches.length, sources: src, built: S.built, dissolved: S.dissolved, passes: S.passes, queue: S.queue.length };
    },
    batches() { return S.batches; },
  };
})();
