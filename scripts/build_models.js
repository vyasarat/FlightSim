// ---------------------------------------------------------------------------
// Turn the raw downloaded models into something a four-year-old's iPad can hold.
//
//   node scripts/build_models.js
//
// Reads models-src/*.src.glb (gitignored, 105 MB of them) and writes the small
// processed models the game actually loads, into cockpit/models/.
//
// The raw files are 346k triangles (car) and 1.24M (fighter). Neither is
// shippable: the fighter alone is 90 MB, and the service worker caches every
// asset for offline play. Everything below exists to get them under 25k
// triangles and a couple of megabytes while keeping the silhouette, which is
// the only thing he will recognise.
// ---------------------------------------------------------------------------
const fs = require("fs");
const path = require("path");
const { NodeIO, Document } = require("@gltf-transform/core");
const { ALL_EXTENSIONS } = require("@gltf-transform/extensions");
const { dedup, weld, simplify, prune, flatten, join, textureCompress, clearNodeTransform } = require("@gltf-transform/functions");
const sharp = require("sharp");
const { MeshoptSimplifier } = require("meshoptimizer");

const ROOT = path.resolve(__dirname, "..");
const SRC = path.join(ROOT, "models-src");
const OUT = path.join(ROOT, "cockpit", "models");

// Tesla Stealth Grey: a dark, near-neutral grey that reads almost gunmetal in
// shade and lifts to a mid grey in direct sun -- darker and flatter than the old
// Midnight Silver Metallic.
//
// TWO ADJUSTMENTS, both because of how this scene is lit rather than taste:
//   * metalness stays LOW. There is no environment map in this game, and a
//     metallic PBR material with nothing to reflect loses its diffuse term and
//     renders essentially black. At 0.55 the car was black; at 0.10 it is grey.
//   * the authored base is lifted a little above the paint's nominal value,
//     because one directional light and a hemisphere fill deliver far less
//     energy than the daylight the real colour is quoted under.
const PALETTE = {
  body:  { base: [0.400, 0.404, 0.416, 1], metallic: 0.10, roughness: 0.44 },
  glass: { base: [0.090, 0.105, 0.125, 0.62], metallic: 0.0, roughness: 0.10, alpha: "BLEND" },
  tyre:  { base: [0.075, 0.080, 0.090, 1], metallic: 0.0, roughness: 0.95 },
  trim:  { base: [0.150, 0.158, 0.170, 1], metallic: 0.15, roughness: 0.55 },
  lamp:  { base: [0.900, 0.930, 1.000, 1], metallic: 0.0, roughness: 0.30, emissive: [0.55, 0.58, 0.65] },
  tail:  { base: [0.850, 0.130, 0.100, 1], metallic: 0.0, roughness: 0.30, emissive: [0.45, 0.04, 0.03] },
};

// Classify an original material by name. Anything unrecognised becomes body,
// which is exactly what "bake to a single stealth-grey material" asks for.
function classify(name, mat) {
  const n = (name || "").toLowerCase();
  if (/rubber|tyre|tire|wheel_?black/.test(n)) return "tyre";
  if (/glass|window|windshield|windscreen|screen|transmission/.test(n)) return "glass";
  if (mat && mat.getExtension && mat.getExtension("KHR_materials_transmission")) return "glass";
  if (/tail|rear_?red|back_red|brake/.test(n)) return "tail";
  if (/light|lamp|headl|led/.test(n)) return "lamp";
  if (/chrome|iron|metal|steel|trim|grill|mirror/.test(n)) return "trim";
  return "body";
}

// The Cybertruck's own paint. Brushed stainless is LIGHT and nearly flat: the
// Model Y's metalness rule holds (no environment map), and the base sits well
// above the stealth grey so the two cars are told apart from the chase camera.
// Its glass is OPAQUE: the source has no cabin behind it, and a see-through pane
// over an empty shell reads as a hole. Its rims are aero covers, a mid grey.
const CYBER_PALETTE = {
  body: { base: [0.600, 0.615, 0.635, 1], metallic: 0.10, roughness: 0.50 },
  tint: { base: [0.070, 0.082, 0.100, 1], metallic: 0.0, roughness: 0.12 },
  rim:  { base: [0.300, 0.315, 0.335, 1], metallic: 0.10, roughness: 0.55 },
};

// v159: the Corvette's. Torch red, lifted the way the stealth grey was (one sun
// and a sky fill deliver less than the daylight the paint is quoted under), low
// metalness for the same reason. Its glass is opaque (no cabin behind it), its
// rims carbon-dark, its tail pipes bright steel so the flames have a mouth.
const CORVETTE_PALETTE = {
  body: { base: [0.780, 0.060, 0.045, 1], metallic: 0.10, roughness: 0.40 },
  tint: { base: [0.060, 0.070, 0.085, 1], metallic: 0.0, roughness: 0.12 },
  trim: { base: [0.055, 0.058, 0.064, 1], metallic: 0.10, roughness: 0.60 },
  rim:  { base: [0.300, 0.310, 0.330, 1], metallic: 0.10, roughness: 0.50 },
  pipe: { base: [0.700, 0.715, 0.735, 1], metallic: 0.10, roughness: 0.35 },
};

async function build(name, targetTris, opts = {}) {
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
  const inPath = path.join(SRC, opts.src || `${name}.src.glb`);
  const outPath = path.join(OUT, `${name}.glb`);
  const doc = await io.read(inPath);
  const root = doc.getRoot();

  const countTris = () => {
    let t = 0;
    for (const m of root.listMeshes()) for (const p of m.listPrimitives()) {
      const idx = p.getIndices();
      t += idx ? idx.getCount() / 3 : (p.getAttribute("POSITION")?.getCount() || 0) / 3;
    }
    return Math.round(t);
  };
  const before = { tris: countTris(), bytes: fs.statSync(inPath).size,
                   mats: root.listMaterials().length, tex: root.listTextures().length };

  // ---- 0. regions: triangles of one source material that belong in another
  // bucket, picked by where they sit (source world space, centroid). Split off
  // into a material of their own, which `opts.materials` then maps.
  for (const rule of opts.regions || []) {
    const moved = doc.createMaterial(rule.name);
    let n = 0;
    for (const node of root.listNodes()) {
      const mesh = node.getMesh(); if (!mesh) continue;
      const M = node.getWorldMatrix();
      for (const prim of mesh.listPrimitives()) {
        const mat = prim.getMaterial(); if (!mat || mat.getName() !== rule.from) continue;
        const pos = prim.getAttribute("POSITION"), idx = prim.getIndices(); if (!idx) continue;
        const keep = [], take = [], v = [0, 0, 0], c = [0, 0, 0];
        for (let t = 0; t < idx.getCount(); t += 3) {
          c[0] = c[1] = c[2] = 0;
          for (let j = 0; j < 3; j++) {
            pos.getElement(idx.getScalar(t + j), v);
            for (let r = 0; r < 3; r++) c[r] += (M[r] * v[0] + M[4 + r] * v[1] + M[8 + r] * v[2] + M[12 + r]) / 3;
          }
          (rule.test(c[0], c[1], c[2]) ? take : keep).push(idx.getScalar(t), idx.getScalar(t + 1), idx.getScalar(t + 2));
        }
        if (!take.length) continue;
        n += take.length / 3;
        const mk = (a) => doc.createAccessor().setType("SCALAR").setArray(new Uint32Array(a)).setBuffer(idx.getBuffer());
        prim.setIndices(mk(keep));
        const twin = prim.clone().setIndices(mk(take)).setMaterial(moved);
        mesh.addPrimitive(twin);
      }
    }
    console.log(`  region ${rule.name}: ${n} triangles out of ${rule.from}`);
    if (!n) throw new Error(`${name}: region ${rule.name} matched nothing`);
  }

  // ---- 0b. islands (v159): in the materials named, every connected piece
  // smaller than `below` (its box's diagonal, source units) goes. Raised
  // lettering is a scatter of small separate pieces, one per letter, and baking
  // to a flat colour keeps its SHAPE -- so a word moulded into the trim is still
  // a word. Connected by position, not by index: a seam split for normals or UVs
  // is still one piece.
  if (opts.islands) {
    const I = opts.islands, q = (x) => Math.round(x / I.weld);
    let dropped = 0, pieces = 0;
    for (const node of root.listNodes()) {
      const mesh = node.getMesh(); if (!mesh) continue;
      const M = node.getWorldMatrix();
      for (const prim of mesh.listPrimitives()) {
        const mat = prim.getMaterial(); if (!mat || !I.materials.some((s) => mat.getName().includes(s))) continue;
        const pos = prim.getAttribute("POSITION"), idx = prim.getIndices(); if (!idx) continue;
        const n = pos.getCount(), w = new Float64Array(n * 3), v = [0, 0, 0];
        const key = new Map(), root_ = new Int32Array(n);
        const find = (a) => { while (root_[a] !== a) { root_[a] = root_[root_[a]]; a = root_[a]; } return a; };
        for (let i = 0; i < n; i++) {
          pos.getElement(i, v);
          for (let r = 0; r < 3; r++) w[i * 3 + r] = M[r] * v[0] + M[4 + r] * v[1] + M[8 + r] * v[2] + M[12 + r];
          const k = q(w[i * 3]) + "," + q(w[i * 3 + 1]) + "," + q(w[i * 3 + 2]);
          root_[i] = i;
          if (key.has(k)) root_[i] = find(key.get(k)); else key.set(k, i);
        }
        for (let t = 0; t < idx.getCount(); t += 3) {
          const a = find(idx.getScalar(t)), b = find(idx.getScalar(t + 1)), c = find(idx.getScalar(t + 2));
          root_[b] = a; root_[find(c)] = a;
        }
        const lo = new Map(), hi = new Map();
        for (let i = 0; i < n; i++) {
          const r = find(i);
          if (!lo.has(r)) { lo.set(r, [1e9, 1e9, 1e9]); hi.set(r, [-1e9, -1e9, -1e9]); }
          const L = lo.get(r), H = hi.get(r);
          for (let a = 0; a < 3; a++) { L[a] = Math.min(L[a], w[i * 3 + a]); H[a] = Math.max(H[a], w[i * 3 + a]); }
        }
        const small = new Set();
        for (const [r, L] of lo) { const H = hi.get(r); pieces++; if (Math.hypot(H[0] - L[0], H[1] - L[1], H[2] - L[2]) < I.below) small.add(r); }
        const keep = [];
        for (let t = 0; t < idx.getCount(); t += 3) {
          if (small.has(find(idx.getScalar(t)))) { dropped++; continue; }
          keep.push(idx.getScalar(t), idx.getScalar(t + 1), idx.getScalar(t + 2));
        }
        prim.setIndices(doc.createAccessor().setType("SCALAR").setArray(new Uint32Array(keep)).setBuffer(idx.getBuffer()));
      }
    }
    console.log(`  islands: ${dropped} triangles in pieces under ${I.below} dropped (${pieces} pieces looked at)`);
  }

  // ---- 1. bake every material down to the small palette, BEFORE simplifying:
  // fewer materials means fewer primitives, which means `join` can merge them
  // and the simplifier gets whole surfaces instead of islands.
  //
  // `opts.materials` names the bucket for each source material outright, for a
  // model whose materials are called "Material.004" and so tell `classify`
  // nothing; one it does not name is an error, never quietly body.
  // `opts.materialsBy` does the same by PART of the name, first match wins, for a
  // model whose names are long and carry the part in the middle (v159); and a
  // part mapped to "drop" is taken out of the model altogether.
  const kindOf = (mat) => {
    if (opts.materialsBy) {
      const nm = (mat && mat.getName()) || "";
      const hit = opts.materialsBy.find(([part]) => nm.includes(part));
      if (!hit) throw new Error(`${name}: source material "${nm}" is not in its map`);
      return hit[1];
    }
    if (!opts.materials) return classify(mat && mat.getName(), mat);
    const k = mat && opts.materials[mat.getName()];
    if (!k) throw new Error(`${name}: source material "${mat && mat.getName()}" is not in its map`);
    return k;
  };
  const pal = { ...PALETTE, ...(opts.palette || {}) };
  const buckets = new Map();
  const report = {};
  for (const mat of root.listMaterials()) {
    const kind = kindOf(mat);
    report[kind] = (report[kind] || 0) + 1;
    if (kind !== "drop" && !buckets.has(kind)) {
      const spec = pal[kind];
      const nm = doc.createMaterial(kind)
        .setBaseColorFactor(spec.base)
        .setMetallicFactor(spec.metallic)
        .setRoughnessFactor(spec.roughness)
        .setDoubleSided(false);
      if (spec.alpha) { nm.setAlphaMode(spec.alpha); }
      if (spec.emissive) nm.setEmissiveFactor(spec.emissive);
      buckets.set(kind, nm);
    }
  }
  for (const m of root.listMeshes()) for (const p of m.listPrimitives()) {
    const old = p.getMaterial();
    if (old && kindOf(old) === "drop") { p.dispose(); continue; }
    p.setMaterial(buckets.get(kindOf(old)) || buckets.get("body"));
  }
  // every original material, and every texture with it, is now unreferenced
  for (const mat of root.listMaterials()) if (![...buckets.values()].includes(mat)) mat.dispose();
  for (const tex of root.listTextures()) tex.dispose();

  // ---- 2. simplify.
  //
  // `weld` compares every attribute, so a model with per-face normals has two
  // vertices per triangle and nothing to weld -- and meshopt then sees a
  // disconnected soup and collapses nothing at all, silently ignoring the ratio.
  // That is exactly what the fighter was: 1.24M triangles, 2.0 verts each, and a
  // simplify pass that did nothing. Dropping normals and UVs first lets it weld
  // on position, and we do not need either: the models are baked to flat colours
  // and the house style is flat shading anyway.
  if (opts.stripAttrs) {
    for (const m of root.listMeshes()) for (const pr of m.listPrimitives()) {
      pr.setAttribute("NORMAL", null);
      pr.setAttribute("TEXCOORD_0", null);
      pr.setAttribute("TEXCOORD_1", null);
      pr.setAttribute("TANGENT", null);
      pr.setAttribute("COLOR_0", null);
    }
  }
  // `bake` (v159): every node's transform goes INTO its vertices, so the model the
  // game loads is all identity nodes. The Corvette's wheels carry a 1.5-degree
  // camber on their nodes, and this three.js build boxes a rotated mesh by its own
  // box (Box3's precise flag is ignored): the body was stood 9 cm off the road on
  // its loose box. A mesh two nodes share is copied first, or baking one moves both.
  if (opts.bake) {
    await doc.transform(flatten());
    for (const n of root.listNodes()) {
      const mesh = n.getMesh(); if (!mesh) continue;
      if (mesh.listParents().filter((p) => p.propertyType === "Node").length > 1) {
        const m2 = mesh.clone();
        for (const p of m2.listPrimitives()) {
          for (const sem of p.listSemantics()) p.setAttribute(sem, p.getAttribute(sem).clone());
          if (p.getIndices()) p.setIndices(p.getIndices().clone());
        }
        n.setMesh(m2);
      }
    }
    for (const n of root.listNodes()) if (n.getMesh()) clearNodeTransform(n);
  }
  await doc.transform(
    dedup(),
    flatten(),
    join(),
    weld({ tolerance: opts.weld ?? 0.0001 }),
  );
  const welded = countTris();
  const ratio = Math.min(1, targetTris / Math.max(1, welded));
  await doc.transform(
    simplify({ simplifier: MeshoptSimplifier, ratio, error: opts.error ?? 0.008, lockBorder: false }),
    // Normals are NOT recomputed here. They must be rebuilt after simplifying --
    // the simplifier keeps the normal of every vertex it spares while moving the
    // surface between them, which showed as creases down the car's doors and a
    // body a shade darker than the source everywhere. But this library's
    // normals() writes FLAT ones and unwelds to do it, which tripled the file and
    // is the wrong answer for a car anyway. The game recomputes smooth normals
    // when it loads the model instead (TUNE.models.car.smooth) -- see models.js.
    prune(),
    dedup(),
  );

  await io.write(outPath, doc);
  const after = { tris: countTris(), bytes: fs.statSync(outPath).size,
                  mats: root.listMaterials().length, tex: root.listTextures().length };
  console.log(`\n${name}`);
  console.log(`  materials bucketed: ${JSON.stringify(report)}`);
  console.log(`  triangles ${before.tris.toLocaleString()} -> welded ${welded.toLocaleString()} -> ${after.tris.toLocaleString()}  (target ${targetTris.toLocaleString()}, ratio ${ratio.toFixed(4)})`);
  console.log(`  size ${(before.bytes/1048576).toFixed(1)} MB -> ${(after.bytes/1048576).toFixed(2)} MB`);
  console.log(`  materials ${before.mats} -> ${after.mats}   textures ${before.tex} -> ${after.tex}`);
  return after;
}

// ---------------------------------------------------------------------------
// THE AIRLINERS ARE A DIFFERENT JOB, AND THE LIVERY IS WHY.
//
// Everything above bakes materials down to a six-colour palette and throws every
// texture away, because a Model Y and an F-35 are shapes he recognises and the
// house style is flat. The airliners are the opposite: he recognises them by the
// TAIL. A grey A350 and a grey 777 are the same aeroplane to a four-year-old, so
// the livery is the whole point and nothing here may flatten it.
//
// So this path keeps materials and textures and pays for them instead:
//
//   * NO `flatten()` AND NO `join()`. Both collapse the node hierarchy, and the
//     hierarchy is load-bearing here -- the landing gear and the engines have to
//     stay their own nodes so the gear can retract and roll and the heat haze
//     can anchor to a nacelle. Merging them into one mesh would save a draw call
//     and cost the gear.
//   * NORMALS AND TANGENTS GO, UVs STAY. Dropping normals is what lets `weld`
//     join on position and gives the simplifier a connected surface (the lesson
//     the fighter taught); dropping TEXCOORD_0 would take the livery with it.
//     The game rebuilds smooth normals on load, as it does for the car.
//   * THE TEXTURES ARE THE FILE. The A350 is ten megabytes and twenty thousand
//     triangles -- practically all of it is one 4096x4096 PNG. Resized to 1024
//     and re-encoded as JPEG it is a fraction of that and still legibly Delta
//     from the cockpit, which is the only distance that matters.
// ---------------------------------------------------------------------------
async function buildLivery(srcFile, outName, targetTris, opts = {}) {
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
  const inPath = path.join(SRC, srcFile);
  const outPath = path.join(OUT, `${outName}.glb`);
  const doc = await io.read(inPath);
  const root = doc.getRoot();

  const countTris = () => {
    let t = 0;
    for (const m of root.listMeshes()) for (const p of m.listPrimitives()) {
      const idx = p.getIndices();
      t += idx ? idx.getCount() / 3 : (p.getAttribute("POSITION")?.getCount() || 0) / 3;
    }
    return Math.round(t);
  };
  const before = { tris: countTris(), bytes: fs.statSync(inPath).size,
                   mats: root.listMaterials().length, tex: root.listTextures().length,
                   nodes: root.listNodes().length };

  for (const m of root.listMeshes()) for (const pr of m.listPrimitives()) {
    pr.setAttribute("NORMAL", null);
    pr.setAttribute("TANGENT", null);
    pr.setAttribute("COLOR_0", null);
  }
  await doc.transform(dedup(), weld({ tolerance: opts.weld ?? 0.0001 }));
  const welded = countTris();
  const ratio = Math.min(1, targetTris / Math.max(1, welded));
  if (ratio < 1) {
    await doc.transform(simplify({ simplifier: MeshoptSimplifier, ratio, error: opts.error ?? 0.004, lockBorder: true }));
  }
  await doc.transform(
    textureCompress({ encoder: sharp, targetFormat: "jpeg", resize: [opts.tex ?? 1024, opts.tex ?? 1024], quality: opts.quality ?? 82 }),
    prune(), dedup(),
  );

  await io.write(outPath, doc);
  const after = { tris: countTris(), bytes: fs.statSync(outPath).size,
                  mats: root.listMaterials().length, tex: root.listTextures().length,
                  nodes: root.listNodes().length };
  console.log(`\n${outName}  (livery kept)`);
  console.log(`  triangles ${before.tris.toLocaleString()} -> welded ${welded.toLocaleString()} -> ${after.tris.toLocaleString()} (target ${targetTris.toLocaleString()})`);
  console.log(`  size ${(before.bytes/1048576).toFixed(1)} MB -> ${(after.bytes/1048576).toFixed(2)} MB`);
  console.log(`  materials ${before.mats} -> ${after.mats}   textures ${before.tex} -> ${after.tex}   nodes ${before.nodes} -> ${after.nodes}`);
  const named = root.listNodes().map(n => n.getName()).filter(n => /gear|wheel|engine|nacelle|fan|spoiler/i.test(n));
  console.log(`  nodes kept for the rig: ${named.length ? named.join(", ") : "(none matched)"}`);
  return after;
}

// ---------------------------------------------------------------------------
// THE SPACE SHUTTLE: two files, two sources, both CC-BY-4.0, both flattened to
// the palette. Neither path above fits, because both throw the node structure
// away (`flatten`, `join`) and the shuttle's whole point is its parts:
//
//   shuttle-stack.glb    (models-src/space_shuttle.glb, for LAUNCH)
//     three top-level nodes the game detaches: `tank`, `srbL`, `srbR` (the
//     source's orbiter is measured, not written: the Discovery one rides it).
//   shuttle-orbiter.glb  (models-src/discovery_space_shuttle.glb, SPACE and LANDING)
//     `body`, `doorL`, `doorR` (the payload bay doors), `bay` (a dark trough, so
//     an open door does not show a hole through the hull). No gear: the source
//     has no wheels.
//
// ONE FRAME FOR BOTH, the orbiter's own: +Y is the orbiter's top (on the stack the
// tank is below it, at -Y), the nose points -Z, the pilot's right is +X. Metres,
// at the stack source's scale; the Discovery orbiter is scaled to the stack
// orbiter's length, so swapping one for the other at separation is a translation.
//
// ZERO TEXT. Every texture goes. Colour comes from the source MATERIAL where one
// material is one colour, and where one material spans black and white (the
// orbiter's black belly and white top are what make it a shuttle) from the
// texture SAMPLED per triangle: nine points over the triangle, the median
// luminance, and a saturated sample (a flag's red or blue, the agency's
// roundel) counted as the white it is painted on. A triangle is far bigger than
// a letter's stroke, and a lone triangle whose neighbours all disagree takes
// theirs, so no word, flag or roundel survives as a patch of colour.
//
// Colours sit on TUNE.palette (white, ink, night, grey, slate) except the tank,
// whose orange is its own: palette `fire` is a flame and `rust` reads brown.
// ---------------------------------------------------------------------------
const shHex = (h) => [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255, 1];
const SHUTTLE_PALETTE = {
  white: { base: shHex(0xf2f4f7), metallic: 0.0, roughness: 0.70 },   // palette white: upper thermal blanket, the boosters
  door:  { base: shHex(0xf2f4f7), metallic: 0.0, roughness: 0.70, doubleSided: true },   // palette white, both faces: an open bay door shows its inside
  tile:  { base: shHex(0x1f2328), metallic: 0.0, roughness: 0.85 },   // palette ink: belly tiles, nose cap, leading edges
  glass: { base: shHex(0x2f3a48), metallic: 0.0, roughness: 0.15 },   // palette night: the cockpit windows
  bell:  { base: shHex(0x8a93a0), metallic: 0.10, roughness: 0.50 },  // palette grey: engine bells
  dark:  { base: shHex(0x3c4350), metallic: 0.0, roughness: 0.70 },   // palette slate: booster nozzles and nose tips
  tank:  { base: shHex(0xe07a2e), metallic: 0.0, roughness: 0.80 },   // its own: the external tank's foam orange
  bay:   { base: shHex(0x3c4350), metallic: 0.0, roughness: 0.90, doubleSided: true },   // palette slate: the payload bay's trough
};
// The stack orbiter's length (nose tip to the aft-most engine bell, metres),
// measured by the stack build, which asserts it. The Discovery orbiter is scaled
// to it.
const SH_ORBITER_LEN = 37.98;

const shDecoded = new Map();
async function shTexture(tex, size) {
  if (shDecoded.has(tex)) return shDecoded.get(tex);
  const data = await sharp(Buffer.from(tex.getImage())).resize(size, size, { fit: "fill" }).removeAlpha().raw().toBuffer();
  const img = { data, size };
  shDecoded.set(tex, img);
  return img;
}
// glTF puts UV (0,0) at the image's TOP-left: the row is v, not 1 - v (the bay
// doors' panel grid in the Discovery texture proves it: unflipped, its
// triangles are the top of the fuselage amidships; flipped, they are not).
function shSample(img, u, v) {
  const S = img.size, x = Math.min(S - 1, Math.floor((u - Math.floor(u)) * S)), y = Math.min(S - 1, Math.floor((v - Math.floor(v)) * S));
  const i = (y * S + x) * 3;
  return [img.data[i] / 255, img.data[i + 1] / 255, img.data[i + 2] / 255];
}
const SH_BARY = [[1 / 3, 1 / 3, 1 / 3], [0.6, 0.2, 0.2], [0.2, 0.6, 0.2], [0.2, 0.2, 0.6],
                 [0.45, 0.45, 0.1], [0.1, 0.45, 0.45], [0.45, 0.1, 0.45], [0.8, 0.1, 0.1], [0.1, 0.1, 0.8]];

// Read a source into triangle soup in the MODEL frame, each triangle handed to
// `classify` with what it needs to be judged -- its source material and node,
// its centroid and normal, the box of the connected piece it belongs to, and
// what its texture says -- which answers { part, bucket } or null (dropped).
async function shSoup(file, frame, classify, texSize) {
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
  const doc = await io.read(path.join(SRC, file));
  const root = doc.getRoot();
  const extras = { ...(root.getAsset().extras || {}) };
  const parts = new Map();
  let total = 0, dropped = 0;
  for (const node of root.listNodes()) {
    const mesh = node.getMesh(); if (!mesh) continue;
    const M = node.getWorldMatrix();
    const names = []; for (let p = node; p; p = p.getParentNode()) names.push(p.getName());
    for (const prim of mesh.listPrimitives()) {
      const mat = prim.getMaterial(), mname = mat ? mat.getName() : "";
      const tex = mat && mat.getBaseColorTexture();
      const uv = tex ? prim.getAttribute("TEXCOORD_" + mat.getBaseColorTextureInfo().getTexCoord()) : null;
      const img = tex && uv ? await shTexture(tex, texSize) : null;
      const pos = prim.getAttribute("POSITION"), idx = prim.getIndices();
      const n = pos.getCount(), w = new Float64Array(n * 3), v = [0, 0, 0];
      // model-frame positions, and the connected pieces (welded on position, 1 mm)
      const par = new Int32Array(n), key = new Map();
      const find = (a) => { while (par[a] !== a) { par[a] = par[par[a]]; a = par[a]; } return a; };
      for (let i = 0; i < n; i++) {
        pos.getElement(i, v);
        const f = frame(M[0] * v[0] + M[4] * v[1] + M[8] * v[2] + M[12], M[1] * v[0] + M[5] * v[1] + M[9] * v[2] + M[13], M[2] * v[0] + M[6] * v[1] + M[10] * v[2] + M[14]);
        w[i * 3] = f[0]; w[i * 3 + 1] = f[1]; w[i * 3 + 2] = f[2];
        const k = Math.round(f[0] * 1000) + "," + Math.round(f[1] * 1000) + "," + Math.round(f[2] * 1000);
        par[i] = i; if (key.has(k)) par[i] = find(key.get(k)); else key.set(k, i);
      }
      const tc = idx ? idx.getCount() : n;
      const at = (t) => (idx ? idx.getScalar(t) : t);
      for (let t = 0; t < tc; t += 3) { const a = find(at(t)); par[find(at(t + 1))] = a; par[find(at(t + 2))] = a; }
      const comps = new Map();
      for (let t = 0; t < tc; t += 3) {
        const r = find(at(t)); let c = comps.get(r);
        if (!c) comps.set(r, (c = { tris: 0, lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9] }));
        c.tris++;
        for (let j = 0; j < 3; j++) { const i = at(t + j); for (let a = 0; a < 3; a++) { c.lo[a] = Math.min(c.lo[a], w[i * 3 + a]); c.hi[a] = Math.max(c.hi[a], w[i * 3 + a]); } }
      }
      const uA = [0, 0], uB = [0, 0], uC = [0, 0];
      for (let t = 0; t < tc; t += 3) {
        total++;
        const ia = at(t), ib = at(t + 1), ic = at(t + 2);
        const P = [w[ia * 3], w[ia * 3 + 1], w[ia * 3 + 2], w[ib * 3], w[ib * 3 + 1], w[ib * 3 + 2], w[ic * 3], w[ic * 3 + 1], w[ic * 3 + 2]];
        const c = [(P[0] + P[3] + P[6]) / 3, (P[1] + P[4] + P[7]) / 3, (P[2] + P[5] + P[8]) / 3];
        const e1 = [P[3] - P[0], P[4] - P[1], P[5] - P[2]], e2 = [P[6] - P[0], P[7] - P[1], P[8] - P[2]];
        const nr = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
        const nl = Math.hypot(nr[0], nr[1], nr[2]) || 1;
        let uvc = null;
        if (uv) { uv.getElement(ia, uA); uv.getElement(ib, uB); uv.getElement(ic, uC); uvc = [(uA[0] + uB[0] + uC[0]) / 3, (uA[1] + uB[1] + uC[1]) / 3]; }
        const info = {
          mat: mname, nodes: names, c, n: [nr[0] / nl, nr[1] / nl, nr[2] / nl], uv: uvc,
          comp: comps.get(find(ia)),
          // median luminance of nine samples, and the share of them that are saturated
          look() {
            if (!img) return null;
            const L = []; let sat = 0;
            for (const [a, b, g] of SH_BARY) {
              const [r, gg, bb] = shSample(img, a * uA[0] + b * uB[0] + g * uC[0], a * uA[1] + b * uB[1] + g * uC[1]);
              const mx = Math.max(r, gg, bb), mn = Math.min(r, gg, bb);
              if (mx - mn > 0.22) { sat++; L.push(1); } else L.push(0.2126 * r + 0.7152 * gg + 0.0722 * bb);
            }
            L.sort((x, y) => x - y);
            return { lum: L[4], sat: sat / L.length };
          },
        };
        const r = classify(info);
        if (!r) { dropped++; continue; }
        if (!parts.has(r.part)) parts.set(r.part, new Map());
        const pm = parts.get(r.part);
        if (!pm.has(r.bucket)) pm.set(r.bucket, []);
        const arr = pm.get(r.bucket);
        for (let k = 0; k < 9; k++) arr.push(P[k]);
      }
    }
  }
  console.log(`  ${file}: ${total.toLocaleString()} triangles read, ${dropped.toLocaleString()} dropped`);
  return { parts, extras };
}

// A triangle whose colour none of its neighbours share takes the colour most of
// them have: a speck of texture is not a feature, and a letter is specks.
function shSmooth(pm, buckets, passes) {
  const tris = [];
  for (const [b, arr] of pm) for (let i = 0; i < arr.length; i += 9) tris.push({ b, p: arr.slice(i, i + 9) });
  const vk = (p, j) => Math.round(p[j * 3] * 1000) + "," + Math.round(p[j * 3 + 1] * 1000) + "," + Math.round(p[j * 3 + 2] * 1000);
  const edges = new Map();
  tris.forEach((t, ti) => {
    const ks = [vk(t.p, 0), vk(t.p, 1), vk(t.p, 2)];
    t.e = [0, 1, 2].map((j) => { const a = ks[j], b = ks[(j + 1) % 3]; return a < b ? a + "|" + b : b + "|" + a; });
    for (const e of t.e) { if (!edges.has(e)) edges.set(e, []); edges.get(e).push(ti); }
  });
  let changed = 0;
  for (let pass = 0; pass < passes; pass++) {
    const next = tris.map((t) => t.b);
    tris.forEach((t, ti) => {
      if (!buckets.includes(t.b)) return;
      const count = new Map(); let same = 0, nb = 0;
      for (const e of t.e) for (const o of edges.get(e)) {
        if (o === ti) continue; nb++;
        const ob = tris[o].b; if (ob === t.b) same++; else if (buckets.includes(ob)) count.set(ob, (count.get(ob) || 0) + 1);
      }
      if (same > 0 || nb < 2) return;
      let best = null, bc = 0; for (const [b, c] of count) if (c > bc) { best = b; bc = c; }
      if (best && bc >= 2) { next[ti] = best; changed++; }
    });
    tris.forEach((t, i) => (t.b = next[i]));
  }
  pm.clear();
  for (const t of tris) { if (!pm.has(t.b)) pm.set(t.b, []); const a = pm.get(t.b); for (const x of t.p) a.push(x); }
  return changed;
}

const shTriCount = (pm) => { let n = 0; for (const a of pm.values()) n += a.length / 9; return n; };
function shBox(pms) {
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const pm of pms) for (const a of pm.values()) for (let i = 0; i < a.length; i += 3) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], a[i + k]); hi[k] = Math.max(hi[k], a[i + k]); }
  return { lo, hi, c: [0, 1, 2].map((k) => (lo[k] + hi[k]) / 2) };
}

// Decimate one part. Vertices are welded WITHIN a colour, never across one, and
// the simplifier locks every border -- so a colour's edge stays exactly where
// it was and no crack opens between the white top and the black belly.
// `weld` (metres) also closes the hairline gaps between a source's separate
// panels, which otherwise are borders the simplifier must keep -- and cracks.
function shDecimate(pm, target, error, weld = 1e-4) {
  const verts = [], vb = [], idx = [], key = new Map(), q = (x) => Math.round(x / weld);
  for (const [b, arr] of pm) for (let i = 0; i < arr.length; i += 3) {
    const k = b + ":" + q(arr[i]) + "," + q(arr[i + 1]) + "," + q(arr[i + 2]);
    let vi = key.get(k);
    if (vi === undefined) { vi = verts.length / 3; key.set(k, vi); verts.push(arr[i], arr[i + 1], arr[i + 2]); vb.push(b); }
    idx.push(vi);
  }
  const tris = idx.length / 3;
  let out = Uint32Array.from(idx);
  if (target < tris) {
    [out] = MeshoptSimplifier.simplify(out, Float32Array.from(verts), 3, Math.round(target) * 3, error, ["LockBorder"]);
  }
  const res = new Map();
  for (let t = 0; t < out.length; t += 3) {
    const b = vb[out[t]];
    if (!res.has(b)) res.set(b, []);
    const a = res.get(b);
    for (let j = 0; j < 3; j++) { const i = out[t + j]; a.push(verts[i * 3], verts[i * 3 + 1], verts[i * 3 + 2]); }
  }
  return res;
}

// Decimate one part as ONE surface, colours ignored, then paint each surviving
// triangle the colour of the source triangle nearest it that faces the same
// way. A part whose colours are a fine mosaic (the orbiter's black and white
// tiles) has too many colour borders to simplify with them locked; done this way
// no crack can open between two colours, because there is no border between them.
function shDecimateRecolour(pm, target, error, weld = 1e-4) {
  const src = [];
  for (const [b, a] of pm) for (let i = 0; i < a.length; i += 9) {
    const c = [(a[i] + a[i + 3] + a[i + 6]) / 3, (a[i + 1] + a[i + 4] + a[i + 7]) / 3, (a[i + 2] + a[i + 5] + a[i + 8]) / 3];
    const e1 = [a[i + 3] - a[i], a[i + 4] - a[i + 1], a[i + 5] - a[i + 2]], e2 = [a[i + 6] - a[i], a[i + 7] - a[i + 1], a[i + 8] - a[i + 2]];
    const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], l = Math.hypot(...n) || 1;
    src.push({ b, c, n: n.map((x) => x / l) });
  }
  const cell = 0.4, grid = new Map(), gk = (x, y, z) => x + "," + y + "," + z;
  for (const s of src) { const k = gk(...s.c.map((x) => Math.floor(x / cell))); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(s); }
  const verts = [], idx = [], key = new Map();
  for (const a of pm.values()) for (let i = 0; i < a.length; i += 3) {
    const k = Math.round(a[i] / weld) + "," + Math.round(a[i + 1] / weld) + "," + Math.round(a[i + 2] / weld);
    let vi = key.get(k);
    if (vi === undefined) { vi = verts.length / 3; key.set(k, vi); verts.push(a[i], a[i + 1], a[i + 2]); }
    idx.push(vi);
  }
  const live = [];   // a triangle the weld collapsed is gone
  for (let t = 0; t < idx.length; t += 3) if (idx[t] !== idx[t + 1] && idx[t + 1] !== idx[t + 2] && idx[t] !== idx[t + 2]) live.push(idx[t], idx[t + 1], idx[t + 2]);
  let [out] = MeshoptSimplifier.simplify(Uint32Array.from(live), Float32Array.from(verts), 3, Math.round(target) * 3, error, []);
  const res = new Map();
  for (let t = 0; t < out.length; t += 3) {
    const P = [0, 1, 2].map((j) => [verts[out[t + j] * 3], verts[out[t + j] * 3 + 1], verts[out[t + j] * 3 + 2]]);
    const c = [0, 1, 2].map((k) => (P[0][k] + P[1][k] + P[2][k]) / 3);
    const e1 = [0, 1, 2].map((k) => P[1][k] - P[0][k]), e2 = [0, 1, 2].map((k) => P[2][k] - P[0][k]);
    const nn = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], nl = Math.hypot(...nn) || 1;
    const g = c.map((x) => Math.floor(x / cell));
    let best = null, bd = 1e9, bestAny = null, bdAny = 1e9;
    for (let r = 1; r <= 4 && !best; r++) {
      for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) for (let dz = -r; dz <= r; dz++) {
        const L = grid.get(gk(g[0] + dx, g[1] + dy, g[2] + dz)); if (!L) continue;
        for (const s of L) {
          const d = (s.c[0] - c[0]) ** 2 + (s.c[1] - c[1]) ** 2 + (s.c[2] - c[2]) ** 2;
          if (d < bdAny) { bdAny = d; bestAny = s; }
          if (d < bd && (s.n[0] * nn[0] + s.n[1] * nn[1] + s.n[2] * nn[2]) / nl > 0.5) { bd = d; best = s; }
        }
      }
    }
    const b = (best || bestAny).b;
    if (!res.has(b)) res.set(b, []);
    const a = res.get(b);
    for (const p of P) a.push(p[0], p[1], p[2]);
  }
  return res;
}

// Write the parts as top-level nodes: each node's translation is `origin`, its
// vertices relative to it; one primitive per colour; positions only (the game
// flat-shades, or rebuilds smooth normals on load), so nothing but shape and
// palette is in the file.
async function shWrite(outName, parts, extras) {
  const doc = new Document();
  const buf = doc.createBuffer();
  const scene = doc.createScene("shuttle");
  doc.getRoot().setDefaultScene(scene);
  doc.getRoot().getAsset().extras = extras;
  const mats = new Map();
  const matFor = (b) => {
    if (mats.has(b)) return mats.get(b);
    const s = SHUTTLE_PALETTE[b]; if (!s) throw new Error(`shuttle: no palette entry "${b}"`);
    const m = doc.createMaterial(b).setBaseColorFactor(s.base).setMetallicFactor(s.metallic).setRoughnessFactor(s.roughness).setDoubleSided(!!s.doubleSided);
    mats.set(b, m); return m;
  };
  let tris = 0;
  const report = [];
  for (const { name, origin, pm } of parts) {
    const mesh = doc.createMesh(name);
    for (const [b, arr] of pm) {
      const n = arr.length / 3, key = new Map(), P = [], I = [];
      for (let i = 0; i < n; i++) {
        const x = arr[i * 3] - origin[0], y = arr[i * 3 + 1] - origin[1], z = arr[i * 3 + 2] - origin[2];
        const k = Math.round(x * 1e4) + "," + Math.round(y * 1e4) + "," + Math.round(z * 1e4);
        let vi = key.get(k);
        if (vi === undefined) { vi = P.length / 3; key.set(k, vi); P.push(x, y, z); }
        I.push(vi);
      }
      const pa = doc.createAccessor().setType("VEC3").setArray(new Float32Array(P)).setBuffer(buf);
      const ia = doc.createAccessor().setType("SCALAR").setArray(P.length / 3 > 65535 ? new Uint32Array(I) : new Uint16Array(I)).setBuffer(buf);
      mesh.addPrimitive(doc.createPrimitive().setAttribute("POSITION", pa).setIndices(ia).setMaterial(matFor(b)));
      tris += I.length / 3;
    }
    const node = doc.createNode(name).setTranslation(origin.map((x) => +x.toFixed(4))).setMesh(mesh);
    scene.addChild(node);
    const bx = shBox([pm]);
    report.push(`    ${name.padEnd(9)} ${String(shTriCount(pm)).padStart(6)} tris  origin ${JSON.stringify(origin.map((x) => +x.toFixed(3)))}  box ${JSON.stringify(bx.lo.map((x) => +x.toFixed(2)))}..${JSON.stringify(bx.hi.map((x) => +x.toFixed(2)))}  colours ${[...pm.keys()].join(",")}`);
  }
  const outPath = path.join(OUT, `${outName}.glb`);
  await new NodeIO().write(outPath, doc);
  console.log(`\n${outName}`);
  for (const r of report) console.log(r);
  console.log(`  ${tris.toLocaleString()} triangles, ${(fs.statSync(outPath).size / 1048576).toFixed(2)} MB, licence ${extras.license || "?"} / ${extras.author || "?"}`);
}

// ---- shuttle-stack.glb, from models-src/space_shuttle.glb.
//
// The source stands the stack up: +Y up the stack, the orbiter on the tank's -Z
// side with its belly to the tank, the boosters at +-X. Into the orbiter's frame
// that is X = -x, Y = -z, Z = -y (a proper rotation: its determinant is +1).
// So the source's +x booster is on the pilot's LEFT.
//
// The tank and both boosters are ONE node of four primitives, split where
// 65,535 vertices ran out rather than by part -- so they are told apart by the
// connected piece each triangle belongs to: a piece centred more than 5 m off
// the stack's centre line is a booster (the tank is 10.8 m across), the rest is
// the tank. Its landing gear is down (a launch stack!) and is 180k of the 484k
// triangles: gear, tyres and the open gear doors all go.
async function buildShuttleStack() {
  const frame = (x, y, z) => [-x, -z, -y];
  const { parts, extras } = await shSoup("space_shuttle.glb", frame, (t) => {
    const inTank = t.nodes.includes("SM_Shuttle_Tank");
    if (inTank) {
      const cx = (t.comp.lo[0] + t.comp.hi[0]) / 2;
      const part = cx < -5 ? "srbL" : cx > 5 ? "srbR" : "tank";
      if (part === "tank") return { part, bucket: "tank" };
      // a booster is white, with a dark nozzle (its last 3.6 m) and a dark nose
      // tip (its first 1.5 m). By position, not by texture: the texture's dark
      // marks on the aft skirt and the nose cone baked into letter-like shapes.
      return { part, bucket: t.c[2] > -3.6 || t.c[2] < -40.4 ? "dark" : "white" };
    }
    // the orbiter. Model frame: belly at about Y = 5.6, nose at Z = -39.6.
    const m = t.mat, C = t.comp;
    if (/Gummi/.test(m)) return null;                                  // tyres
    // the gear and its open doors: narrow pieces hanging under the belly at
    // the nose leg (Z -40..-35) and the two main legs (Z -19.5..-13.5)
    const gear = C.lo[1] > 4.4 && C.hi[1] < 8.6 && C.hi[0] - C.lo[0] < 2.0 &&
      ((C.lo[2] > -40 && C.hi[2] < -35) || (C.lo[2] > -19.5 && C.hi[2] < -13.5));
    if (gear) return null;
    if (/Metall/.test(m)) return { part: "orbiter", bucket: "bell" };
    if (/Glas/.test(m)) return { part: "orbiter", bucket: "glass" };
    // the three main engine bells: separate pieces at the tail, below the fin
    if (C.tris < 3000 && C.lo[2] > -7.5 && C.lo[1] > 7.5 && C.hi[1] < 14.5) return { part: "orbiter", bucket: "bell" };
    // the fuselage's flank between the cockpit and the engine pods, above the
    // wing root: white (its dark marks are a row of small shapes, see below)
    if (Math.abs(t.c[0]) < 3.0 && t.c[2] > -31 && t.c[2] < 0 && t.c[1] > 8.0) return { part: "orbiter", bucket: "white" };
    // and the aft fuselage's sides below that, behind the wing root: the
    // texture's black triangles there baked into a zigzag
    if (Math.abs(t.c[0]) < 3.4 && Math.abs(t.n[0]) > 0.6 && t.c[2] > -9 && t.c[1] > 7.0) return { part: "orbiter", bucket: "white" };
    // its nose's first 3.1 m is the black cap: the texture's panels inside it
    // baked into a jagged crown
    if (t.c[2] < -36.3) return { part: "orbiter", bucket: "tile" };
    const l = t.look();
    return { part: "orbiter", bucket: l && l.lum > 0.45 ? "white" : "tile" };
  }, 2048);
  for (const [name, pm] of parts) console.log(`  ${name}: ${shTriCount(pm).toLocaleString()} triangles, smoothed ${shSmooth(pm, ["white", "tile", "dark"], 2)}`);

  const ob = shBox([parts.get("orbiter")]);
  const len = ob.hi[2] - ob.lo[2];
  console.log(`  orbiter length ${len.toFixed(3)} m (span ${(ob.hi[0] - ob.lo[0]).toFixed(2)}, height ${(ob.hi[1] - ob.lo[1]).toFixed(2)})`);
  if (Math.abs(len - SH_ORBITER_LEN) > 0.01) throw new Error(`shuttle: the stack orbiter is ${len.toFixed(3)} m long, SH_ORBITER_LEN says ${SH_ORBITER_LEN}`);

  // the model's origin: on the centre line, on the tank's axis, at the aft-most
  // point of the stack (the boosters' nozzle exits) -- stood up, its foot.
  const all = shBox([...parts.values()]);
  const tb = shBox([parts.get("tank")]);
  const O = [0, tb.c[1], all.hi[2]];
  // The stack's own orbiter is READ (its length is SH_ORBITER_LEN, asserted
  // above, and it is part of the box the origin is measured on) but NOT
  // WRITTEN: the game flies the Discovery orbiter for the whole flight, seated
  // on the stack (v235), so the two never pop at a swap.
  const targets = { tank: 4200, srbL: 3300, srbR: 3300 };
  const out = [];
  for (const name of ["tank", "srbL", "srbR"]) {
    const pm = shDecimateRecolour(parts.get(name), targets[name], 0.004, 1e-4);
    // re-express in the origin, then each node sits at its own box centre
    for (const a of pm.values()) for (let i = 0; i < a.length; i += 3) { a[i] -= O[0]; a[i + 1] -= O[1]; a[i + 2] -= O[2]; }
    out.push({ name, origin: shBox([pm]).c, pm });
  }
  await shWrite("shuttle-stack", out, extras);
}

// ---- shuttle-orbiter.glb, from models-src/discovery_space_shuttle.glb.
//
// Its frame is already the orbiter's (+Y top, nose at -Z, right at +X), at 0.81
// the stack's scale. The payload bay doors are the white material's panel grid
// in its texture -- the rectangle u 0.375..0.625, v 0.14..0.68 -- split down the
// middle by position: x < 0 is the LEFT door.
async function buildShuttleOrbiter() {
  const { parts, extras } = await shSoup("discovery_space_shuttle.glb", (x, y, z) => [x, y, z], (t) => {
    const m = t.mat;
    if (/Transbordador/.test(m)) return null;                         // a two-triangle stray plane
    if (m === "Cristal") return { part: "body", bucket: "glass" };
    const l = t.look();
    if (m === "Metal_Base" && t.uv && t.uv[0] > 0.375 && t.uv[0] < 0.625 && t.uv[1] > 0.14 && t.uv[1] < 0.68 && t.n[1] > 0)
      return { part: t.c[0] < 0 ? "doorL" : "doorR", bucket: "door" };
    // the fuselage's flank between the cockpit and the engine pods, above the
    // wing: white, whatever the texture says -- its dark marks are a row of
    // small hinge and vent shapes, and a row of small shapes is what lettering
    // looks like
    const flank = Math.abs(t.c[0]) < 3.0 && t.c[2] > -10.0 && t.c[2] < 8.0 && t.c[1] > -3.6;
    // ...and so are the small dark pieces along its sill: they are plugs in
    // holes through the hull, so they stay, painted the white around them
    if (m === "Metal_Detalle" && t.comp.tris < 300 && Math.abs(t.c[0]) < 3.0 && t.c[2] > -11.5 && t.c[2] < 8.0 && t.c[1] > -3.6)
      return { part: "body", bucket: "white" };
    // the nose's first 4.1 m (3.3 source units) is the black cap: the white panel inside
    // it baked into a capital H
    if (t.c[2] < -15.2) return { part: "body", bucket: "tile" };
    if (m === "Metal_Base") return { part: "body", bucket: flank || l.lum > 0.45 || l.sat > 0.3 ? "white" : "tile" };
    if (m === "Coraza") return { part: "body", bucket: l.lum > 0.55 ? "white" : "tile" };
    // the three main engines and the two pod nozzles, at the tail: grey bells
    if (m === "Metal_Detalle") return { part: "body", bucket: t.c[2] > 7.8 || l.lum > 0.3 ? "bell" : "tile" };
    throw new Error(`shuttle-orbiter: source material "${m}" is not in its map`);
  }, 2048);
  for (const [name, pm] of parts) console.log(`  ${name}: ${shTriCount(pm).toLocaleString()} triangles, smoothed ${shSmooth(pm, ["white", "tile"], 2)}`);

  // scale to the stack orbiter's length; origin on the centre line, at the
  // middle of its length, at the bottom of its belly
  const b0 = shBox([...parts.values()]);
  const s = SH_ORBITER_LEN / (b0.hi[2] - b0.lo[2]);
  const O = [0, b0.lo[1] * s, b0.c[2] * s];
  for (const pm of parts.values()) for (const a of pm.values()) for (let i = 0; i < a.length; i += 3) {
    a[i] = a[i] * s - O[0]; a[i + 1] = a[i + 1] * s - O[1]; a[i + 2] = a[i + 2] * s - O[2];
  }
  console.log(`  scaled x${s.toFixed(4)} to ${SH_ORBITER_LEN} m`);

  // each door's origin is its HINGE: the outboard edge, where it meets the
  // fuselage side, running along Z. Rotate doorL about +Z (positive angle) and
  // doorR about -Z to open them up and outboard.
  const hinge = (pm, side) => {
    const b = shBox([pm]);
    const xh = side < 0 ? b.lo[0] : b.hi[0];
    let yh = 1e9;
    for (const a of pm.values()) for (let i = 0; i < a.length; i += 3) if (Math.abs(a[i] - xh) < 0.05) yh = Math.min(yh, a[i + 1]);
    return { o: [xh, yh, b.c[2]], z0: b.lo[2], z1: b.hi[2] };
  };
  const hL = hinge(parts.get("doorL"), -1), hR = hinge(parts.get("doorR"), 1);

  // the bay: an open trough under the doors, from hinge to hinge, end to end
  const inset = 0.08, depth = 2.6;
  const xl = hL.o[0] + inset, xr = hR.o[0] - inset, yt = Math.min(hL.o[1], hR.o[1]), yb = yt - depth;
  const z0 = Math.max(hL.z0, hR.z0) + inset, z1 = Math.min(hL.z1, hR.z1) - inset;
  const quad = (a, b, c, d) => [...a, ...b, ...c, ...a, ...c, ...d];
  const bay = [].concat(
    quad([xl, yb, z0], [xr, yb, z0], [xr, yb, z1], [xl, yb, z1]),      // floor
    quad([xl, yt, z0], [xl, yb, z0], [xl, yb, z1], [xl, yt, z1]),      // left wall
    quad([xr, yt, z0], [xr, yt, z1], [xr, yb, z1], [xr, yb, z0]),      // right wall
    quad([xl, yt, z0], [xr, yt, z0], [xr, yb, z0], [xl, yb, z0]),      // forward bulkhead
    quad([xl, yt, z1], [xl, yb, z1], [xr, yb, z1], [xr, yt, z1]),      // aft bulkhead
  );
  parts.set("bay", new Map([["bay", bay]]));

  const out = [];
  for (const name of ["body", "doorL", "doorR", "bay"]) {
    const pm = parts.get(name);
    const origin = name === "doorL" ? hL.o : name === "doorR" ? hR.o : [0, 0, 0];
    out.push({ name, origin, pm: name === "body" ? shDecimate(pm, 11500, 0.002) : pm });
  }
  // (shWrite takes each node's origin off its vertices)
  await shWrite("shuttle-orbiter", out, extras);
  console.log(`  hinges: doorL ${JSON.stringify(hL.o.map((x) => +x.toFixed(3)))}  doorR ${JSON.stringify(hR.o.map((x) => +x.toFixed(3)))}  (axis: each door's local Z)`);
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  await MeshoptSimplifier.ready;
  const only = process.env.ONLY;
  // The car's numbers are NOT the fighter's, and the reason is the shape.
  //
  // At 24k triangles with the default 0.008 error bound the car came back
  // dented -- it looked like it had been in a crash. That bound is RELATIVE to
  // the model, so on a 9.2 m car it let the simplifier move a panel by seven
  // centimetres, while the surviving vertices kept the normals of a surface
  // that was no longer there. A car body is one big smooth reflection and shows
  // every millimetre of that; the fighter is faceted by design and hides it,
  // which is why the same settings flattered one and wrecked the other.
  //
  // Rendering the unsimplified 346k car proved the source was clean, so this is
  // decimation damage and nothing else. 60k with a 0.001 bound is smooth again
  // at 1.4 MB, and it is one draw call either way.
  const carTris  = +(process.env.CAR_TRIS  || 60000);
  const carError = +(process.env.CAR_ERROR || 0.001);
  if (!only || only === "car") await build("car", carTris, { error: carError });
  if (!only || only === "fighter") await build("fighter", 22000, { stripAttrs: true, weld: 0.001 });
  // v146: the Cybertruck. A 7.4k-triangle source, and 5.8k of that is tyre
  // tread; the body is 251 flat facets the simplifier must leave alone. So the
  // fighter's path -- normals stripped, faceted is the whole look -- with a tight
  // error bound that takes the tread down and cannot move a crease. Its eight
  // materials are named "Material".."Material.007", so they are mapped by hand
  // from a render with each one painted its own colour. NO LETTERING: the file
  // has no textures, and none of its pieces is a word -- the smallest are the
  // door handles, the charge-port door, rim spokes and lamps (rendered close).
  if (!only || only === "cybertruck") await build("cybertruck", 4500, {
    src: "tesla_cybertruck.glb", stripAttrs: true, weld: 0.0005, error: 0.002, palette: CYBER_PALETTE,
    // The bed's cover is in the same dark gloss as the glass, and from the chase
    // camera -- behind and above, where he sees it most -- that turned the whole
    // truck into a black box. Readability beats realism: the cover is steel, and
    // its dark rails (Material.003) still edge it. It is the one piece of
    // Material.002 behind the cabin (z < 0.2) and above the tail (y > 1.0).
    regions: [{ name: "cover", from: "Material.002", test: (x, y, z) => z < 0.2 && y > 1.0 }],
    materials: {
      "cover": "body", "Material": "body", "Material.001": "tint", "Material.002": "tint", "Material.003": "trim",
      "Material.004": "lamp", "Material.005": "tail", "Material.006": "tyre", "Material.007": "rim",
    },
  });
  // v159: the Corvette. A 400k-triangle source with a full cabin and engine bay,
  // 47 textures and the maker's names on it. What goes: the cabin, the engine
  // (all but its four tail pipes, which the rocket booster's flames come out of),
  // the badges, the plate, the calliper badges -- every texture with them, so no
  // painted word survives -- and, in the black trim, every piece under 16 cm,
  // which is the raised lettering across the tail and on the doors and the two emblems, nose and tail (a word
  // moulded into the trim is still a word once it is baked flat). The glass is
  // OPAQUE, as on the Cybertruck: with the cabin gone, see-through glass shows a
  // hole. Source units are 100 m (the car is 0.0465 long), nose at +Z.
  const CV = "cChevrolet_CorvetteC8ZR1_2024";
  if (!only || only === "corvette") await build("corvette", 22000, {
    src: "2025_chevrolet_corvette_zr1.glb", bake: true, stripAttrs: true, weld: 0.0002, error: 0.0015, palette: CORVETTE_PALETTE,
    islands: { materials: ["Coloured_Material", "Grille", "SpecularTint", "Textured"], below: 0.0016, weld: 0.000002 },
    regions: [
      // the four tail pipes: the Engine's triangles right at the tail and low
      { name: "pipes", from: CV + "EngineA_Material1", test: (x, y, z) => z < -0.0212 && y < 0.0055 },
      // the light material is both ends: the back half of it is the tail lamps
      { name: "taillamp", from: CV + "LightA_Material1", test: (x, y, z) => z < -0.012 },
    ],
    materialsBy: [
      ["pipes", "pipe"], ["taillamp", "tail"],
      ["Paint_Material", "body"], ["red_glass", "tail"], ["LightA_Material", "lamp"],
      ["Window_Material", "tint"],
      ["Wheel1A_3DCarbon2", "rim"], ["Wheel1A_3D_3DWheel1A", "tyre"],
      ["Carbon1_Material", "trim"], ["Base_Material", "trim"], ["Coloured_Material", "trim"], ["Grille", "trim"],
      ["SpecularTint", "trim"], ["TexturedA", "trim"], ["CalliperA_Zone", "trim"], ["cphong1", "trim"],
      ["EngineA_Material", "drop"], ["InteriorA_Material", "drop"], ["InteriorTilling", "drop"], ["emis", "drop"],
      ["BadgeA_Material", "drop"], ["ManufacturerPlate", "drop"], ["CalliperBadge", "drop"],
    ],
  });
  // The two airliners: livery kept, hierarchy kept, textures paid for.
  if (!only || only === "airlinerDelta")
    await buildLivery("delta_airlines_airbus_a350-900.glb", "airliner-delta", 20000, { tex: 1024 });
  if (!only || only === "airlinerEmirates")
    await buildLivery("emirates_boeing_777-200.glb", "airliner-emirates", 20000, { tex: 1024 });
  // The space shuttle: the launch stack and the orbiter (see buildShuttleStack).
  if (!only || only === "shuttleStack") await buildShuttleStack();
  if (!only || only === "shuttleOrbiter") await buildShuttleOrbiter();
})().catch(e => { console.error("FAILED:", e.message); process.exit(1); });
