# The showpiece's skyline: about forty original towers and blocks across the water, generated from a seed. Facades
# carry window UVs (u = bays, v = floors) and a second UV (random, style) that the page's facade shader turns into
# window rows; ledges, crowns, spires and rooftop clutter are geometry. Vertex colour = tint x baked AO.
# City space: x along the shore, y = depth away from the viewer, z up; the page puts it across the water.
#   /Applications/Blender-4.2.app/Contents/MacOS/Blender -b -P scripts/look/build_skyline.py [-- --preview DIR]
import bpy, math, os, sys
import numpy as np
from mathutils import Vector, Matrix
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lpb
from lpb import MB, mat

lpb.reset()
PREVIEW = sys.argv[sys.argv.index("--preview") + 1] if "--preview" in sys.argv else None
rng = np.random.RandomState(20261214)

FACADE = mat("sky_facade", (1, 1, 1), 0.6, vcol=bool(PREVIEW))
TRIM = mat("sky_trim", (1, 1, 1), 0.7, vcol=bool(PREVIEW))
ROOF = mat("sky_roof", (1, 1, 1), 0.9, vcol=bool(PREVIEW))
GLOW_R = mat("sky_beacon", (0.4, 0, 0), 0.3, emit=(1, 0.08, 0.04), emit_strength=8)
GLOW_W = mat("sky_lamp", (1, 0.8, 0.5), 0.3, emit=(1, 0.72, 0.38), emit_strength=6)
LEAF = mat("sky_leaf", (1, 1, 1), 0.9, vcol=bool(PREVIEW))

FLOOR = 4.6   # toy storeys: tall enough that a window row still reads from across the water
STONE = [(0.78, 0.7, 0.58), (0.72, 0.62, 0.5), (0.66, 0.6, 0.54), (0.8, 0.74, 0.66), (0.6, 0.52, 0.45)]
BRICK = [(0.55, 0.27, 0.2), (0.48, 0.24, 0.19), (0.6, 0.36, 0.25), (0.42, 0.3, 0.27), (0.63, 0.45, 0.33)]
GLASS = [(0.22, 0.4, 0.52), (0.18, 0.33, 0.47), (0.3, 0.46, 0.5), (0.36, 0.38, 0.46), (0.42, 0.34, 0.3), (0.2, 0.42, 0.44)]
CONC = [(0.7, 0.68, 0.64), (0.62, 0.62, 0.62), (0.74, 0.7, 0.62)]
ROOFC = (0.16, 0.16, 0.17)
pick = lambda L: L[rng.randint(len(L))]
lite = lambda c, k: tuple(min(1.0, v * k) for v in c)

mb = MB()
LAMPS = []   # (x, y, z, kind): the page draws a glow on each (0 = red beacon, 1 = warm street lamp)


def tier(cx, cy, w, d, z0, z1, tint, style, rnd, bay=4.4, roof=True):
    """a box of facade: four walls with window UVs, a roof"""
    x0, x1, y0, y1 = cx - w / 2, cx + w / 2, cy - d / 2, cy + d / 2
    nf = max(1, round((z1 - z0) / FLOOR))
    info = (rnd, (style + 0.5) / 4)
    for (a, b, L) in (((x0, y0), (x1, y0), w), ((x1, y0), (x1, y1), d), ((x1, y1), (x0, y1), w), ((x0, y1), (x0, y0), d)):
        nb = max(1, round(L / bay))
        mb.quad([(a[0], a[1], z0), (b[0], b[1], z0), (b[0], b[1], z1), (a[0], a[1], z1)], FACADE, uvs=[(0, 0), (nb, 0), (nb, nf), (0, nf)], info=info, tint=tint)
    if roof:
        mb.quad([(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)], ROOF, tint=ROOFC)


def box(cx, cy, cz, w, d, h, tint, material=TRIM):
    f0 = len(mb.f)
    mb.box((w, d, h), material, loc=(cx, cy, cz), bevel=0)
    mb.paint(f0, tint)


def ledge(cx, cy, w, d, z, tint, out=0.7, h=1.1):
    box(cx, cy, z, w + 2 * out, d + 2 * out, h, lite(tint, 1.12))


def tank(cx, cy, z, s=1.0):
    f0 = len(mb.f)
    for dx in (-1, 1):
        for dy in (-1, 1):
            mb.box((0.3 * s, 0.3 * s, 2.6 * s), TRIM, loc=(cx + dx * 1.3 * s, cy + dy * 1.3 * s, z + 1.3 * s), bevel=0)
    mb.lathe([(0.0, 2.4 * s), (2.1 * s, 2.4 * s), (2.2 * s, 6.0 * s), (2.3 * s, 6.1 * s), (0.0, 7.6 * s)], TRIM, n=10, axis="z", origin=(cx, cy, z))
    mb.paint(f0, (0.42, 0.28, 0.18))


def clutter(cx, cy, w, d, z, tint, tall=False):
    """what lives on a roof: parapet, plant, a stair head, a tank, a mast with a beacon"""
    pt = lite(tint, 0.9)
    for (px, py, pw, pd) in ((cx, cy - d / 2 + 0.3, w, 0.6), (cx, cy + d / 2 - 0.3, w, 0.6), (cx - w / 2 + 0.3, cy, 0.6, d), (cx + w / 2 - 0.3, cy, 0.6, d)):
        box(px, py, z + 0.6, pw, pd, 1.2, pt)
    n = rng.randint(2, 5)
    for k in range(n):
        bw, bd, bh = rng.uniform(2.5, min(7, w * 0.4)), rng.uniform(2.5, min(7, d * 0.4)), rng.uniform(1.8, 4.5)
        box(cx + rng.uniform(-0.3, 0.3) * (w - bw), cy + rng.uniform(-0.3, 0.3) * (d - bd), z + bh / 2, bw, bd, bh, pick(CONC))
    if rng.rand() < 0.55 and w > 12:
        tank(cx + rng.uniform(-0.25, 0.25) * w, cy + rng.uniform(-0.25, 0.25) * d, z, s=rng.uniform(0.8, 1.2))
    if tall or rng.rand() < 0.3:
        h = rng.uniform(10, 26) if tall else rng.uniform(5, 10)
        mx, my = cx + rng.uniform(-0.2, 0.2) * w, cy + rng.uniform(-0.2, 0.2) * d
        f0 = len(mb.f)
        mb.tube([(mx, my, z), (mx, my, z + h)], [0.45, 0.14], TRIM, n=6)
        mb.paint(f0, (0.8, 0.8, 0.82))
        mb.ico(0.9, GLOW_R, loc=(mx, my, z + h + 0.5), sub=1); LAMPS.append((mx, my, z + h + 0.5, 0))


def deco(cx, cy, w, d, h, spire=True):
    """stepped limestone: setbacks with ledges, a crown, a spire"""
    tint = pick(STONE); rnd = rng.rand()
    z = 0.0
    n = rng.randint(3, 6)
    hs = np.array([rng.uniform(0.8, 1.6) * (1.9 if k == 0 else 1) for k in range(n)]); hs = hs / hs.sum() * h
    box(cx, cy, 3.0, w + 1.5, d + 1.5, 6.0, lite(tint, 0.8))
    for k in range(n):
        tier(cx, cy, w, d, z, z + hs[k], tint, 0, rnd)
        z += hs[k]
        ledge(cx, cy, w, d, z, tint)
        if k < n - 1:
            # corner piers standing on the setback
            sh = rng.uniform(0.72, 0.86)
            if rng.rand() < 0.6 and w > 14:
                for dx in (-1, 1):
                    for dy in (-1, 1):
                        box(cx + dx * (w / 2 - 1.5), cy + dy * (d / 2 - 1.5), z + 2.5, 2.4, 2.4, 5.0, lite(tint, 1.05))
            w *= sh; d *= sh
    if spire:
        zc = z
        for k in range(3):
            w *= 0.72; d *= 0.72
            hh = rng.uniform(4, 9)
            box(cx, cy, zc + hh / 2, w, d, hh, lite(tint, 1.08)); zc += hh
        f0 = len(mb.f)
        r = min(w, d) / 2
        mb.lathe([(r * 1.2, zc), (r * 0.5, zc + r * 3.0), (0.5, zc + r * 5.0), (0.2, zc + r * 5.0 + 14)], TRIM, n=4, axis="z", origin=(cx, cy, 0))
        mb.paint(f0, (0.5, 0.62, 0.6))     # weathered copper
        mb.ico(1.0, GLOW_R, loc=(cx, cy, zc + r * 5.0 + 14.8), sub=1); LAMPS.append((cx, cy, zc + r * 5.0 + 14.8, 0))
    else:
        clutter(cx, cy, w, d, z, tint, tall=h > 120)


def glass(cx, cy, w, d, h, style=1):
    """a curtain-wall slab: a stone base, a louvred crown, plant on the roof"""
    tint = pick(GLASS); rnd = rng.rand(); fr = pick(CONC)
    box(cx, cy, 4.0, w + 1.2, d + 1.2, 8.0, lite(fr, 0.75))
    cut = rng.rand() < 0.5 and h > 110
    h1 = h * rng.uniform(0.62, 0.8) if cut else h
    tier(cx, cy, w, d, 8.0, h1, tint, style, rnd, bay=3.4)
    if cut:
        side = rng.choice([-1, 1])
        ledge(cx, cy, w, d, h1, fr, out=0.3, h=0.8)
        w2 = w * rng.uniform(0.55, 0.7)
        cx2 = cx + side * (w - w2) / 2
        tier(cx2, cy, w2, d, h1, h, tint, style, rnd, bay=3.4)
        clutter(cx - side * w2 / 2, cy, w - w2, d, h1, fr)
        cx, w = cx2, w2
    box(cx, cy, h + 2.2, w + 0.5, d + 0.5, 4.4, lite(fr, 0.8))          # the crown's louvre band
    box(cx, cy, h + 4.6, w - 2, d - 2, 0.6, ROOFC)
    clutter(cx, cy, w - 3, d - 3, h + 4.6, fr, tall=h > 150)
    # corner fins
    if rng.rand() < 0.5:
        for dx in (-1, 1):
            box(cx + dx * (w / 2 + 0.3), cy - d / 2 - 0.3, h / 2 + 4, 1.0, 1.0, h, lite(fr, 1.05))


def round_tower(cx, cy, r, h):
    tint = pick(GLASS); rnd = rng.rand(); fr = pick(CONC)
    n = 20
    nb = round(2 * math.pi * r / 3.4); nf = round(h / FLOOR)
    box(cx, cy, 4.0, r * 2.3, r * 2.3, 8.0, lite(fr, 0.75))
    for k in range(n):
        a0, a1 = k / n * 2 * math.pi, (k + 1) / n * 2 * math.pi
        p = lambda a, z: (cx + r * math.cos(a), cy + r * math.sin(a), z)
        mb.quad([p(a0, 8), p(a1, 8), p(a1, h), p(a0, h)], FACADE, uvs=[(k * nb / n, 0), ((k + 1) * nb / n, 0), ((k + 1) * nb / n, nf), (k * nb / n, nf)], info=(rnd, 1.5 / 4), tint=tint)
    f0 = len(mb.f)
    mb.lathe([(r + 0.4, h), (r + 0.4, h + 3.5), (r - 1.5, h + 3.5), (r - 1.5, h + 0.5), (0, h + 0.5)], TRIM, n=n, axis="z", origin=(cx, cy, 0))
    mb.lathe([(r * 0.5, h + 0.5), (r * 0.5, h + 7), (r * 0.3, h + 9), (0, h + 9)], TRIM, n=10, axis="z", origin=(cx, cy, 0))
    mb.paint(f0, lite(fr, 0.85))
    f0 = len(mb.f)
    mb.tube([(cx, cy, h + 9), (cx, cy, h + 30)], [0.5, 0.15], TRIM, n=6); mb.paint(f0, (0.8, 0.8, 0.82))
    mb.ico(0.9, GLOW_R, loc=(cx, cy, h + 30.6), sub=1); LAMPS.append((cx, cy, h + 30.6, 0))


def block(cx, cy, w, d, h, brick=True):
    """a mid-rise: brick or ribbon-window concrete, a cornice, a busy roof"""
    tint = pick(BRICK) if brick else pick(CONC); rnd = rng.rand()
    box(cx, cy, 2.2, w + 0.8, d + 0.8, 4.4, lite(tint, 0.7))
    tier(cx, cy, w, d, 0, h, tint, 0 if brick else 2, rnd, bay=4.2 if brick else 5.0)
    ledge(cx, cy, w, d, h - 0.2, pick(STONE) if brick else tint, out=0.9, h=1.3)
    if brick and rng.rand() < 0.5:
        ledge(cx, cy, w, d, FLOOR * 2, pick(STONE), out=0.4, h=0.7)
    clutter(cx, cy, w - 1, d - 1, h + 0.4, tint)


def wedge(cx, cy, w, d, h):
    """a tapering glass tower under a slanted cap"""
    tint = pick(GLASS); rnd = rng.rand(); fr = pick(CONC)
    box(cx, cy, 4.0, w + 1.2, d + 1.2, 8.0, lite(fr, 0.75))
    z = 8.0
    n = 4
    for k in range(n):
        z1 = 8 + (h - 8) * (k + 1) / n
        tier(cx, cy, w, d, z, z1, tint, 1, rnd, bay=3.4)
        z = z1
        if k < n - 1:
            box(cx, cy, z, w + 0.5, d + 0.5, 0.7, lite(fr, 0.9))
            w *= 0.9; d *= 0.94
    # the slanted cap
    x0, x1, y0, y1 = cx - w / 2, cx + w / 2, cy - d / 2, cy + d / 2
    hi = h + w * 0.55
    info = (rnd, 1.5 / 4)
    mb.quad([(x0, y0, h), (x1, y0, h), (x1, y0, hi), (x0, y0, h + 0.5)], FACADE, uvs=[(0, 0), (6, 0), (6, 4), (0, 0.2)], info=info, tint=tint)
    mb.quad([(x1, y1, h), (x0, y1, h), (x0, y1, h + 0.5), (x1, y1, hi)], FACADE, uvs=[(0, 0), (6, 0), (6, 0.2), (0, 4)], info=info, tint=tint)
    mb.quad([(x1, y0, h), (x1, y1, h), (x1, y1, hi), (x1, y0, hi)], FACADE, uvs=[(0, 0), (6, 0), (6, 4), (0, 4)], info=info, tint=tint)
    mb.quad([(x0, y0, h + 0.5), (x1, y0, hi), (x1, y1, hi), (x0, y1, h + 0.5)], ROOF, tint=lite(fr, 0.8))
    f0 = len(mb.f)
    mb.tube([(x1 - 1, cy, hi), (x1 - 1, cy, hi + 22)], [0.45, 0.12], TRIM, n=6); mb.paint(f0, (0.8, 0.8, 0.82))
    mb.ico(0.9, GLOW_R, loc=(x1 - 1, cy, hi + 22.6), sub=1); LAMPS.append((x1 - 1, cy, hi + 22.6, 0))


# ---- the layout: three rows deep, tallest at the back and toward the middle ----
SPAN = 640.0
x = -SPAN
while x < SPAN:                                   # the back row: the heroes
    w = rng.uniform(34, 52); d = rng.uniform(30, 44)
    mid = 1 - abs(x + w / 2) / SPAN
    h = rng.uniform(150, 215) + 150 * mid ** 1.5 * rng.uniform(0.6, 1.0)
    k = rng.rand()
    cy = rng.uniform(205, 250)
    if k < 0.36:
        deco(x + w / 2, cy, w, d, h)
    elif k < 0.62:
        glass(x + w / 2, cy, w, d, h * 0.92)
    elif k < 0.8:
        wedge(x + w / 2, cy, w * 0.9, d, h * 0.9)
    else:
        round_tower(x + w / 2, cy, w * 0.42, h * 0.85)
    x += w + rng.uniform(24, 60)
x = -SPAN - 20
while x < SPAN + 20:                              # the middle row
    w = rng.uniform(30, 50); d = rng.uniform(28, 40)
    mid = 1 - abs(x + w / 2) / (SPAN + 20)
    h = rng.uniform(70, 120) + 70 * mid * rng.rand()
    k = rng.rand()
    cy = rng.uniform(120, 150)
    if k < 0.3:
        deco(x + w / 2, cy, w, d, h, spire=rng.rand() < 0.35)
    elif k < 0.6:
        glass(x + w / 2, cy, w, d, h, style=1 if rng.rand() < 0.7 else 2)
    elif k < 0.8:
        block(x + w / 2, cy, w, d, h * 0.8, brick=False)
    else:
        block(x + w / 2, cy, w, d, h * 0.7, brick=True)
    x += w + rng.uniform(8, 26)
x = -SPAN - 40
while x < SPAN + 40:                              # the waterfront row
    w = rng.uniform(26, 48); d = rng.uniform(24, 36)
    h = rng.uniform(22, 58)
    block(x + w / 2, rng.uniform(44, 60), w, d, h, brick=rng.rand() < 0.65)
    x += w + rng.uniform(5, 16)

# ---- the waterfront: a stone quay, a promenade with lamps and trees, piers ----
box(0, 30, -1.0, 2 * SPAN + 240, 60, 8.0, (0.5, 0.47, 0.42))
box(0, -0.5, 3.2, 2 * SPAN + 240, 1.2, 0.8, (0.62, 0.58, 0.52))
for x in np.arange(-SPAN - 100, SPAN + 101, 28.0):
    f0 = len(mb.f)
    mb.tube([(x, 4, 3), (x, 4, 10.5)], 0.22, TRIM, n=5); mb.paint(f0, (0.12, 0.13, 0.14))
    mb.ico(0.75, GLOW_W, loc=(x, 4, 11.0), sub=1); LAMPS.append((x, 4, 11.0, 1))
    if rng.rand() < 0.8:
        tx = x + 14 + rng.uniform(-3, 3)
        f0 = len(mb.f)
        mb.tube([(tx, 12, 3), (tx, 12, 8)], 0.4, TRIM, n=5); mb.paint(f0, (0.3, 0.2, 0.12))
        f0 = len(mb.f)
        mb.ico(rng.uniform(3.6, 5.2), LEAF, loc=(tx, 12, 10.5), sub=2, scale=(1, 1, 0.9), noise=0.1, seed=int(x) + 999)
        mb.paint(f0, (0.2, 0.42, 0.12) if rng.rand() < 0.6 else (0.3, 0.46, 0.1))
for x in (-420, -150, 210, 480):
    L = rng.uniform(40, 70)
    box(x, -L / 2, 1.6, 12, L, 1.2, (0.42, 0.3, 0.2))
    for y in np.arange(-L + 3, 0, 9.0):
        for dx in (-5, 5):
            box(x + dx, y, -1.0, 1.0, 1.0, 5.0, (0.3, 0.22, 0.16))
    box(x, -L + 8, 5.0, 9, 12, 5.6, pick(BRICK)); box(x, -L + 8, 8.2, 10.5, 13.5, 0.8, ROOFC)

# ---- a suspension bridge off the city's right-hand end (an original, generic one): two portal towers, a deck on a
# truss, main cables in a parabola, hangers, lamps along the deck ----
def bridge(x0, y, deck=46.0, top=168.0, span=520.0, side=210.0):
    steel = (0.3, 0.37, 0.42); stone = (0.5, 0.47, 0.43)
    xa, t1, t2, xb = x0, x0 + side, x0 + side + span, x0 + 2 * side + span
    box((xa + xb) / 2, y, deck, xb - xa, 16, 1.6, lite(steel, 0.8))                 # the roadway
    box((xa + xb) / 2, y, deck - 3.4, xb - xa, 12, 5.2, lite(steel, 0.6))           # the truss under it
    for tx in (t1, t2):
        box(tx, y, 4, 30, 34, 14, stone)                                             # the pier in the water
        for dy in (-9.5, 9.5):
            f0 = len(mb.f)
            mb.grid([[(tx + sx * hw, y + dy + sy * hd, z) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for z, hw, hd in ((8, 5.5, 4.2), (deck, 4.6, 3.6), (top, 3.4, 2.8), (top + 5, 3.9, 3.3), (top + 7, 2.6, 2.2))], TRIM, cap1=True)
            mb.paint(f0, steel)
        for z in (deck + 22, deck + 62, top - 14):
            box(tx, y, z, 5.6, 19, 7.5, lite(steel, 0.9))
        box(tx, y, top - 2, 6.6, 26, 4.0, lite(steel, 1.1))
        LAMPS.append((tx, y - 9.5, top + 8, 0)); LAMPS.append((tx, y + 9.5, top + 8, 0))
    for dy in (-9.5, 9.5):
        pts = []
        for x in np.arange(xa, xb + 0.1, 13.0):
            if x < t1:
                u = (x - xa) / side; z = deck + 2 + (top + 5 - deck - 2) * u ** 1.6
            elif x > t2:
                u = (xb - x) / side; z = deck + 2 + (top + 5 - deck - 2) * u ** 1.6
            else:
                u = (x - (t1 + t2) / 2) / (span / 2); z = deck + 7 + (top - 2 - deck) * u * u
            pts.append((x, y + dy, z))
            if 2 < z - deck:
                f0 = len(mb.f)
                mb.tube([(x, y + dy, deck), (x, y + dy, z)], 0.42, TRIM, n=4, cap=False); mb.paint(f0, lite(steel, 1.2))
        f0 = len(mb.f)
        mb.tube(pts, 1.05, TRIM, n=6); mb.paint(f0, lite(steel, 1.15))
    for x in np.arange(xa + 20, xb, 40.0):
        LAMPS.append((x, y - 8.5, deck + 5, 1))
    box(xa - 12, y, deck / 2, 40, 22, deck + 2, stone)                               # the anchorage on the city side
    box(xb + 12, y, deck / 2, 40, 22, deck + 2, stone)


bridge(SPAN - 10, 170)

o = mb.obj("skyline", sharp=30, recalc=False, merge=False)
# recalc would flip the open facades: the quads above are wound outward; the boxes and lathes need their own
bm = __import__("bmesh").new(); bm.from_mesh(o.data)
isl_faces = [f for f in bm.faces if o.data.materials[f.material_index].name != "sky_facade" and o.data.materials[f.material_index].name != "sky_roof"]
__import__("bmesh").ops.recalc_face_normals(bm, faces=isl_faces)
bm.to_mesh(o.data); bm.free()

# big flat walls: a vertex bake has nothing to sample, so the grounding is a gradient -- dark at street level,
# open to the sky higher up, and darker under anything that faces down
lpb.fake_ao(o, lambda p, n: (0.5 + 0.5 * min(1.0, max(0.0, p.z) / 60.0) ** 0.6) * (0.6 if n.z < -0.5 else 1.0))
lpb.export(os.path.join(lpb.OUT, "skyline.glb"), [o])
import json
json.dump([[round(float(v), 1) for v in l] for l in LAMPS], open(os.path.join(lpb.OUT, "skyline_lamps.json"), "w"))
print("TRIS", sum(len(p.vertices) - 2 for p in o.data.polygons))
if PREVIEW:
    bpy.ops.mesh.primitive_plane_add(size=4000, location=(0, 0, -1))
    lpb.preview(os.path.join(PREVIEW, "skyline.png"), (-150, -700, 60), (0, 100, 110), sun=(-0.7, -0.4, 0.35), res=(1400, 600), lens=40, samples=12)
