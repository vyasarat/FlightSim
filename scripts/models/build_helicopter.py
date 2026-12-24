"""The rescue helicopter (v282): cockpit/models/helicopter.glb, made from nothing but this file.

    /Applications/Blender-4.2.app/Contents/MacOS/Blender -b -P scripts/models/build_helicopter.py
    ... -- --preview=<dir>      also writes stills of it from six sides (Workbench; the game's own pictures are
                                scripts/heli_model_renders.js)

Deterministic: no random numbers, no downloads, no hand edits. toyfinish.js (heliBody...) puts it in the game.

THE REAL THING: an AgustaWestland AW139 in search-and-rescue fit (twin engine, wheels, sliding cabin doors, a hoist over
the right-hand door). Its PROPORTIONS and parts only: the livery is our own and nothing is written on it.
Published sizes (EASA type certificate data sheet, UK CAA type sheet, the maker's SAR brochure), and what was measured
off the side photo (evidence/v282/ref/2-left-side.jpg, 79 px to the metre, z from the rotor mast, + is behind):

  part                     the real one                     here (model units; the game draws them x 1.05)
  overall, blades turning  16.66 m                          10.3 (today's was 10.4)
  main rotor               13.80 m, 5 blades, chord .39     9.5 (today's), 5 blades, chord .36
  tail rotor               2.70 m, 4 blades, right side     1.32, 4 blades, right side (smaller: it turns behind and under the main blades, at the fin's tip)
  fuselage                 13.53 m long, 2.26 m wide        8.6 long, 3.2 wide (*)
  nose / tail, from mast   4.95 m ahead / 8.6 m behind      3.45 ahead / 5.46 behind (*)
  cabin                    2.70 x 2.10 x 1.42 m inside      roof 1.0, floor -1.2 (2.2 tall)
  ground to rotor          3.75 m                           3.76
  ground to cabin roof     2.4 m                            2.7
  windscreen               z -3.7 to -2.6, two panes        z -2.45 to -1.5, two panes, a post between
  cockpit door + window    z -2.9 to -2.1                   z -2.1 to -1.4
  sliding door             z -.8 to 1.0, two windows        z -.55 to 1.15, two windows (**)
  engine cowls             z .9 to 3.4, exhausts turned out  one deck z -1.5 to 2.9, exhausts at 2.0, turned out
  hoist                    over the right door              over the right door, z -.75 to .3 (**)
  nose wheels, main wheels z -3.1 (pair) / 1.4              z -2.15 (pair) / 1.35, radius .22 / .30
  sponsons                 3.04 m across, behind the door   3.6 across, from the door's back edge
  fin                      swept back, 2.1 m over the boom  swept back, 0.9 over the boom, under the main blades
  tailplane                low on the boom end, tips up     the same, 2.6 across
  lights                   red beacon, nav lights, searchlight left, camera ball under the nose

  (*)  The game's helicopter keeps its size to the metre, and its rescue (helirescue.js) keeps its door, its winch and
       who looks out of it: a 1.7 x 1.85 doorway in a side that stands at x 1.5 to 1.7. So the cabin is as wide and
       tall as today's, and the length is shorter than an AW139 that wide: a chunky one, with everything in its place.
  (**) the rescue's own numbers: its door slides from z .3 to 2.05, its line hangs at x 2.35, z -.2.

The frame is the game's: x right, y up, z BEHIND (the nose is at -z), the origin the old toy's. Colours are
TUNE.palette's, as drawn (COLOR_0 is what the screen shows before the light). COLOR_0's alpha is how shiny it is.
Six nodes: body, rotor (about its hub), tail (about its hub), shadow, a plain outline that casts the body's shadow,
and for the eject the roof's hatch (about its hinge) and the hole under it.
"""
import math
import os
import re
import sys

import bmesh
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.interpolate import poly_3d_calc

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
OUT = os.path.join(ROOT, "cockpit", "models", "helicopter.glb")

# ---- colours: read from TUNE.palette, never typed here ---------------------------------------------------------------
_tune = open(os.path.join(ROOT, "cockpit", "js", "tune.js")).read()
_pal = _tune[_tune.index("\n  palette: {"):]
_pal = _pal[:_pal.index("}")]
PAL = {k: tuple(int(v[i:i + 2], 16) / 255 for i in (0, 2, 4)) for k, v in re.findall(r"(\w+):\s*0x([0-9a-f]{6})", _pal)}
SHINE = {"paint": 0.34, "metal": 0.5, "rubber": 0.04, "glass": 0.26, "matt": 0.10}
#        name        palette (or two of them and how much of the second)     surface
MATS = {
    "body": (("teal", "cyan", 0.06), "paint"), "belly": ("white", "paint"), "mark": ("white", "matt"), "tail": ("fire", "paint"),
    "door": ("warning", "paint"), "tip": ("warning", "matt"), "nose": (("teal", "night", 0.80), "matt"), "glass": ("sea", "glass"),
    "trim": ("ink", "matt"), "frame": ("slate", "matt"), "tyre": ("ink", "rubber"), "metal": ("steel", "metal"),
    "pipe": (("slate", "steel", 0.25), "metal"), "dark": ("ink", "rubber"), "blade": (("slate", "steel", 0.40), "matt"), "deck": (("teal", "cyan", 0.24), "paint"), "hub": ("grey", "metal"),
    "cap": ("steel", "paint"), "red": ("red", "glass"), "green": ("green", "glass"), "lamp": ("white", "glass"),
}


def colour(name):
    c = MATS[name][0]
    if isinstance(c, str):
        return PAL[c]
    return tuple(a + (b - a) * c[2] for a, b in zip(PAL[c[0]], PAL[c[1]]))


NAMES = list(MATS)
HUB = (0.0, 2.05, 0.0)          # the main rotor's hub: today's
TAIL = (0.27, 1.40, 4.98)       # the tail rotor's: at the tip of the fin, its back edge where today's is
R_MAIN, R_TAIL = 4.75, 0.66


class Part:
    """A mesh being built, in the game's frame; every face knows its material."""

    def __init__(self):
        self.bm = bmesh.new()
        self.mat = self.bm.faces.layers.int.new("mat")
        self.soft = self.bm.faces.layers.int.new("soft")          # a round thing: no edge of it is ever hard
        self.hull = self.ref = None

    def face(self, vs, mat):
        try:
            f = self.bm.faces.new(vs)
        except ValueError:
            return None
        f[self.mat] = NAMES.index(mat)
        f.smooth = True
        return f

    def skin(self, rings, mat, caps=(True, True), soft=False):
        """rings of points (all one length), skinned in order"""
        rs = [[self.bm.verts.new(p) for p in r] for r in rings]
        for a, b in zip(rs, rs[1:]):
            for i in range(len(a)):
                j = (i + 1) % len(a)
                self.face([a[i], a[j], b[j], b[i]], mat)
        ends = [self.face(rs[0][::-1], mat) if caps[0] else None, self.face(rs[-1], mat) if caps[1] else None]
        if soft:
            for v in (v for g in rs for v in g):
                for f in v.link_faces:
                    f[self.soft] = 1
        return ends

    def box(self, c, s, mat, rot=None):
        """a box: centre, size, and a turn (x, y, z radians)"""
        from mathutils import Euler
        m = Euler(rot or (0, 0, 0)).to_matrix()
        v = [self.bm.verts.new(Vector(c) + m @ Vector((sx * s[0] / 2, sy * s[1] / 2, sz * s[2] / 2)))
             for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)]
        for q in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)):
            self.face([v[i] for i in q], mat)

    def tube(self, pts, radii, mat, seg=8, caps=(True, True), soft=False):
        """a round thing along a line of points"""
        rings, last = [], None
        for i, p in enumerate(pts):
            a, b = Vector(pts[max(0, i - 1)]), Vector(pts[min(len(pts) - 1, i + 1)])
            d = (b - a).normalized()
            if last is not None and d.dot(last) < 0:            # a lip, turned back into its own mouth
                d = -d
            last = d
            u = d.cross(Vector((0, 1, 0)) if abs(d.y) < 0.9 else Vector((1, 0, 0))).normalized()
            w = d.cross(u)
            rings.append([Vector(p) + (u * math.cos(t) + w * math.sin(t)) * radii[i]
                          for t in (2 * math.pi * k / seg for k in range(seg))])
        return self.skin(rings, mat, caps, soft)

    def ball(self, c, r, mat, seg=10, rows=6):
        r = r if isinstance(r, tuple) else (r, r, r)
        rings = [[(c[0] + r[0] * math.sin(p) * math.cos(t), c[1] - r[1] * math.cos(p), c[2] + r[2] * math.sin(p) * math.sin(t))
                  for t in (2 * math.pi * k / seg for k in range(seg))] for p in (math.pi * (j + 0.35) / (rows - 0.3) for j in range(rows))]
        self.skin(rings, mat, soft=True)

    def remember(self, line):
        """the skin as it is now is the true curve: its shading is taken from here, whatever is cut into it later"""
        self.bm.normal_update()
        self.bm.faces.ensure_lookup_table()
        def corner(f, v):               # round everywhere but over the one crease along the nose: there, its own side only
            y = at(line, v.co.z)
            if v.co.z < -1.6 and abs(v.co.y - y) < 1e-3:
                up = f.calc_center_median().y > v.co.y
                return sum((g.normal * g.calc_area() for g in v.link_faces if (g.calc_center_median().y > v.co.y) == up), Vector((0, 0, 0))).normalized()
            return v.normal.copy()
        self.ref = (BVHTree.FromBMesh(self.bm), [[(v.co.copy(), corner(f, v)) for v in f.verts] for f in self.bm.faces])
        self.hull = self.bm.faces.layers.int.new("hull")
        for f in self.bm.faces:
            f[self.hull] = 1

    def curve(self, co):
        """the remembered skin's normal at a point of it"""
        at, _, i, _ = self.ref[0].find_nearest(co)
        vs = self.ref[1][i]
        w = poly_3d_calc([v[0] for v in vs], at)
        return sum((v[1] * k for v, k in zip(vs, w)), Vector((0, 0, 0))).normalized()

    # ---- painting: a shape laid on the skin as in a drawing from one side, its edges cut in ---------------------------
    def decal(self, poly, view, mat, keep=lambda c, n: True, spare=()):
        """poly: convex, in the view's two axes ('side': z, y; 'front': x, y; 'top': x, z). Cuts the skin along its edges
        and paints what lies inside. keep(centre, normal) says which faces it may touch; spare: colours it goes round."""
        A = {"side": (2, 1), "front": (0, 1), "top": (0, 2)}[view]
        area = sum(p[0] * q[1] - q[0] * p[1] for p, q in zip(poly, poly[1:] + poly[:1]))
        if area < 0:
            poly = poly[::-1]
        planes = []
        for p, q in zip(poly, poly[1:] + poly[:1]):
            co, no = Vector((0, 0, 0)), Vector((0, 0, 0))
            co[A[0]], co[A[1]] = p
            no[A[0]], no[A[1]] = q[1] - p[1], p[0] - q[0]           # outward
            planes.append((co, no.normalized()))
        bm = self.bm
        bm.normal_update()
        spare = {NAMES.index(m) for m in spare}
        cand = {f for f in bm.faces if f[self.mat] not in spare and keep(f.calc_center_median(), f.normal)
                and all(any((v.co - co).dot(no) < -1e-5 for v in f.verts) for co, no in planes)}
        for co, no in planes:
            split = [f for f in cand if any((v.co - co).dot(no) > 1e-4 for v in f.verts) and any((v.co - co).dot(no) < -1e-4 for v in f.verts)]
            if split:
                ed = {e for f in split for e in f.edges}
                vs = {v for f in split for v in f.verts}
                r = bmesh.ops.bisect_plane(bm, geom=split + list(ed) + list(vs), plane_co=co, plane_no=no, dist=1e-5)
                cand |= {g for g in r["geom"] if isinstance(g, bmesh.types.BMFace)}
            cand = {f for f in cand if f.is_valid and (f.calc_center_median() - co).dot(no) < 0}
        for f in cand:
            f[self.mat] = NAMES.index(mat)
        return cand

    def paint(self, test, mat):
        self.bm.normal_update()
        for f in self.bm.faces:
            if test(f.calc_center_median(), f.normal):
                f[self.mat] = NAMES.index(mat)


def rounded(poly, r, k=3):
    """a polygon with its corners rounded"""
    out, n = [], len(poly)
    for i in range(n):
        p, a, b = Vector(poly[i]), Vector(poly[i - 1]), Vector(poly[(i + 1) % n])
        ra = min(r, (a - p).length * 0.45, (b - p).length * 0.45)
        s, e = p + (a - p).normalized() * ra, p + (b - p).normalized() * ra
        for j in range(k):
            t = j / (k - 1)
            out.append(tuple((1 - t) ** 2 * s + 2 * t * (1 - t) * p + t * t * e))
    return out


def grown(poly, d):
    c = sum((Vector(p) for p in poly), Vector((0, 0))) / len(poly)
    return [tuple(Vector(p) + Vector((math.copysign(d, p[0] - c.x), math.copysign(d, p[1] - c.y)))) for p in poly]


def ring(z, w, b, t, n=4.0, tum=0.0, seg=20, cx=0.0, crease=None):
    """one cross-section: a squared-off ellipse; `tum` draws its top in; crease (y, how much) draws in what is under y,
    with a point of the section on the line itself"""
    out, my, h = [], (b + t) / 2, (t - b) / 2
    for i in range(seg):
        a = 2 * math.pi * (i + 0.5) / seg
        c, s = math.cos(a), math.sin(a)
        out.append([w * math.copysign(abs(c) ** (2 / n), c), my + h * math.copysign(abs(s) ** (2 / n), s)])
    if crease:
        yc, k = crease
        for i, sx in ((seg - 1, 1), (seg // 2, -1)):        # the first point under the middle, the same one in every section
            p = out[i]
            p[1] = yc
            p[0] = sx * w * max(0.0, 1 - abs((yc - my) / h) ** n) ** (1 / n)
        for p in out:
            if p[1] < yc - 1e-6:
                p[0] *= 1 - k * min(1.0, 0.35 + 0.65 * (yc - p[1]) / (yc - b))
    for p in out:
        p[0] *= 1 - tum * max(0.0, (p[1] - my) / h)
    return [(cx + x, y, z) for x, y in out]


def at(line, z):
    """the height of a line of (z, y) points at z"""
    for (z0, y0), (z1, y1) in zip(line, line[1:]):
        if z <= z1:
            return y0 + (y1 - y0) * (z - z0) / (z1 - z0)
    return line[-1][1]


def airfoil(pts):
    """fin, tailplane: sections (leading z, trailing z, thickness, fn(offset across, z) -> point)"""
    prof = [(0, 0), (0.12, 0.8), (0.4, 1), (1, 0.12), (1, -0.12), (0.4, -1), (0.12, -0.8)]
    return [[fn(q * th / 2, z0 + (z1 - z0) * u) for u, q in prof] for z0, z1, th, fn in pts]


# ---- the body --------------------------------------------------------------------------------------------------------
SWEEP = [(-3.5, -0.66), (-2.42, -0.60), (-0.55, -0.60), (1.15, -0.52), (1.50, -0.40), (1.90, -0.18), (2.30, 0.06), (2.62, 0.22)]     # the stripe's foot
STRIPE = 0.15


def deck_ring(z, w, base, hump, shoulder, seg=14):
    """the engine deck's section: one skin over the gearbox hump in the middle and an engine shoulder each side"""
    out = []
    for i in range(seg + 1):
        u = -1 + 2 * i / seg
        u = math.copysign(abs(u) ** 0.85, u)
        x = w * u
        mid = hump * math.exp(-abs(x / 0.60) ** 4)
        side = shoulder * math.exp(-abs((abs(x) - 0.70) / 0.42) ** 3)
        y = (mid ** 3 + side ** 3) ** (1 / 3) * max(0.0, 1 - abs(u) ** 5) ** 0.5
        out.append((x, base + y, z))
    return out


def build_body():
    P = Part()
    #        z      half w  bottom  top   square  tumblehome
    hull = [(-3.45, 0.13, -0.80, -0.55, 2.2, 0),
            (-3.34, 0.38, -0.94, -0.41, 2.3, 0),
            (-3.10, 0.70, -1.06, -0.27, 2.5, 0),
            (-2.78, 0.97, -1.14, -0.13, 2.8, 0),
            (-2.42, 1.20, -1.19, 0.04, 3.2, 0),
            (-2.10, 1.36, -1.20, 0.40, 3.5, 0.02),
            (-1.78, 1.48, -1.20, 0.74, 3.8, 0.04),
            (-1.45, 1.55, -1.20, 0.95, 4.2, 0.05),
            (-1.00, 1.58, -1.20, 1.02, 4.8, 0.05),
            (1.15, 1.58, -1.20, 1.03, 5.0, 0.05),
            (1.50, 1.42, -1.08, 1.01, 4.2, 0.05),
            (1.90, 1.08, -0.76, 0.98, 3.4, 0.05),
            (2.30, 0.76, -0.42, 0.94, 2.9, 0.04),
            (2.80, 0.49, -0.10, 0.88, 2.6, 0),
            (3.40, 0.34, 0.12, 0.82, 2.4, 0),
            (4.20, 0.25, 0.26, 0.75, 2.2, 0),
            (4.90, 0.17, 0.36, 0.67, 2.0, 0),
            (5.12, 0.05, 0.45, 0.57, 2.0, 0)]
    P.skin([ring(*h, crease=(at(SWEEP, h[0]), 0.13 * min(1, max(0, (-1.0 - h[0]) / 0.8))) if h[0] < -1.0 else None) for h in hull], "body")
    P.remember(SWEEP)
    skin = P.ref[0]
    side = lambda c, n: abs(n.x) > 0.25
    # the sliding doors first, so that the stripe runs on across them
    door = [(-0.55, -0.93), (1.15, -0.93), (1.15, 0.84), (-0.55, 0.84)]
    P.decal(rounded(grown(door, 0.035), 0.14), "side", "trim", side)
    P.decal(rounded(door, 0.12), "side", "door", side)
    # the livery: a white underside that sweeps up into the tail, an orange stripe over it, the whole tail orange
    for d, m in ((STRIPE, "tail"), (0.0, "belly")):
        for (z0, y0), (z1, y1) in zip(SWEEP, SWEEP[1:]):
            P.decal([(z0, -2), (z1, -2), (z1, y1 + d), (z0, y0 + d)], "side", m, spare=("trim",))
    P.decal([(2.62, -2), (6, -2), (6, 2), (2.62, 2)], "side", "tail")
    P.decal([(2.62, -2), (2.80, -2), (2.80, 2), (2.62, 2)], "side", "mark")
    # the windscreen: two panes and the post between them; two roof windows over it
    fwd = lambda c, n: -2.47 < c.z < -1.4 and (n.z < -0.12 or n.y > 0.3)
    for s in (-1, 1):
        pane = [(s * 0.09, 0.10), (s * 1.02, 0.02), (s * 1.12, 0.36), (s * 0.99, 0.86), (s * 0.09, 0.90)]
        P.decal(rounded(grown(pane, 0.045), 0.12), "front", "frame", fwd)
        P.decal(rounded(pane, 0.10), "front", "glass", fwd)
        eye = [(s * 0.58, -1.28), (s * 1.08, -1.28), (s * 1.08, -1.02), (s * 0.66, -1.02)]
        P.decal(rounded(grown(eye, 0.04), 0.08, 2), "top", "frame", lambda c, n: n.y > 0.5)
        P.decal(rounded(eye, 0.07, 2), "top", "glass", lambda c, n: n.y > 0.5)
    # the nose top: dark against the glare, running up to the windscreen's own foot
    arc = [(x, -2.36 - 0.42 * math.sqrt(max(0.0, 1 - (x / 0.98) ** 2))) for x in (0.98 * math.sin(math.radians(q)) for q in (-90, -66, -42, -20, 0, 20, 42, 66, 90))]
    for (x0, z0), (x1, z1) in zip(arc, arc[1:]):
        P.decal([(x0, -2.18), (x1, -2.18), (x1, z1), (x0, z0)], "top", "nose", lambda c, n: c.y > -0.3 and c.y < 0.16 and c.z < -2.0, ("frame", "glass"))
    # side windows: the pilots', the one behind them, two in each sliding door; chin windows
    pilot = [(-2.00, 0.02), (-1.42, 0.02), (-1.42, 0.74), (-1.62, 0.74)]
    second = [(-1.24, 0.02), (-0.72, 0.02), (-0.72, 0.74), (-1.24, 0.74)]
    dw = [[(-0.42, 0.04), (0.22, 0.04), (0.22, 0.70), (-0.42, 0.70)], [(0.38, 0.04), (1.02, 0.04), (1.02, 0.70), (0.38, 0.70)]]
    for w in (pilot, second, *dw):
        P.decal(rounded(grown(w, 0.05), 0.20), "side", "frame", side)
        P.decal(rounded(w, 0.17), "side", "glass", side)
    P.decal(rounded([(-2.98, -1.00), (-2.55, -1.04), (-2.42, -0.80), (-2.88, -0.78)], 0.10, 2), "side", "glass", side)
    # our mark, the rescue pad's own: a white heart, behind each door and (big) on the back of the engine deck
    def heart(cu, cv, k, view, keep, up=1, n=10, tall=1.0):       # tall: drawn long, for a slope he sees from low behind
        long = lambda pts: [(u, cv + (v - cv) * tall) for u, v in pts]
        P.decal(long([(cu - k, cv), (cu, cv - up * k), (cu + k, cv), (cu, cv + up * k)]), view, "mark", keep)
        for s in (-1, 1):
            a, b, r = cu + s * k / 2, cv + up * k / 2, k / math.sqrt(2)
            P.decal(long([(a + r * math.cos(t), b + r * math.sin(t)) for t in (2 * math.pi * (q + 0.5) / n for q in range(n))]), view, "mark", keep)
    heart(1.47, 0.40, 0.18, "side", side)

    # ---- the engine deck: one skin from the windscreen's top to the tail, up over the gearbox and out over the engines
    deck = [(-1.50, 0.30, 0.93, 0.03, 0.00), (-1.15, 0.72, 0.95, 0.17, 0.04), (-0.75, 0.98, 0.94, 0.40, 0.14), (-0.45, 1.08, 0.93, 0.56, 0.34),
            (-0.10, 1.12, 0.93, 0.66, 0.44), (0.40, 1.12, 0.93, 0.66, 0.46), (1.00, 1.08, 0.92, 0.58, 0.44), (1.50, 1.00, 0.90, 0.47, 0.41),
            (1.84, 0.86, 0.88, 0.36, 0.27), (2.25, 0.58, 0.86, 0.20, 0.04), (2.61, 0.36, 0.84, 0.07, 0.0)]
    rs = [[P.bm.verts.new(q) for q in deck_ring(*d)] for d in deck]
    for a, b in zip(rs, rs[1:]):
        for i in range(len(a) - 1):
            P.face([b[i], b[i + 1], a[i + 1], a[i]], "deck")[P.soft] = 1
    # the hatch in the cabin roof: its seam, and inside it the deck's colour from edge to edge
    hatch = [(-HATCH[0], HATCH[1]), (HATCH[0], HATCH[1]), (HATCH[0], HATCH[2]), (-HATCH[0], HATCH[2])]
    up = lambda c, n: n.y > 0.15 and c.y > 0.6
    P.decal(grown(hatch, 0.022), "top", "trim", up, ("frame", "glass"))
    P.decal(hatch, "top", "deck", up, ("frame", "glass"))
    on_deck = lambda c, n: c.y > 0.97 and n.y > 0.2 and abs(c.x) < 1.1
    heart(0.0, 1.42, 0.40, "top", on_deck, -1, 12, 1.45)
    for s in (-1, 1):
        P.decal(rounded([(s * 0.52, -0.62), (s * 0.90, -0.60), (s * 0.86, -0.40), (s * 0.56, -0.40)], 0.07), "top", "trim", lambda c, n: n.y > 0.1 and c.y > 0.97)
        a, b = Vector((s * 0.68, 1.08, 1.45)), Vector((s * 0.90, 1.19, 2.00))
        # a fairing in the deck's colour, and only the pipe's lip dark
        P.tube([a, a.lerp(b, 0.78), a.lerp(b, 0.80)], [0.27, 0.235, 0.19], "deck", 10, (False, False), True)
        P.tube([a.lerp(b, 0.72), b, b, a.lerp(b, 0.62)], [0.195, 0.19, 0.16, 0.09], "pipe", 10, (False, True), True)[1][P.mat] = NAMES.index("dark")
    P.tube([(0, 1.36, 0), (0, 1.66, 0), (0, 1.74, 0)], [0.52, 0.45, 0.40], "deck", 12, (False, True))
    P.tube([(0, 1.70, 0), (0, 2.0, 0)], [0.13, 0.12], "hub", 6, (False, False))

    # ---- the tail: a tall swept fin with the rotor's gearbox at its tip, a low tailplane with its tips turned up
    P.skin(airfoil([(3.30, 5.08, 0.20, lambda q, z: (q, 0.58, z)), (3.86, 5.16, 0.18, lambda q, z: (q, 0.88, z)),
                    (4.56, 5.36, 0.14, lambda q, z: (q, 1.40, z)), (4.86, 5.46, 0.09, lambda q, z: (q, 1.66, z))]), "tail")
    P.skin(airfoil([(4.40, 5.06, 0.14, lambda q, z: (q, 0.46, z)), (4.60, 5.04, 0.12, lambda q, z: (q, 0.24, z))]), "tail")
    fin = lambda c, n: c.y > 0.95 and abs(c.x) < 0.11 and c.z > 3.8 and abs(n.x) > 0.5
    P.decal([(3.0, 0.98), (6, 0.98), (6, 1.80), (3.0, 1.80)], "side", "mark", fin)
    P.ball((0.04, 1.40, 4.98), (0.16, 0.18, 0.36), "tail", 10, 7)
    P.tube([(0.05, 1.40, 4.98), (0.24, 1.40, 4.98)], [0.08, 0.055], "metal", 6)
    for s in (-1, 1):
        P.skin(airfoil([(4.02, 4.62, 0.09, lambda q, z, s=s: (s * 0.10, 0.44 + q, z)), (4.18, 4.62, 0.07, lambda q, z, s=s: (s * 1.16, 0.44 + q, z)),
                        (4.28, 4.66, 0.05, lambda q, z, s=s: (s * (1.30 - q), 0.51 + q * 0.4, z)), (4.44, 4.74, 0.035, lambda q, z, s=s: (s * (1.36 - q), 0.78, z))][::s]), "tail")
        P.paint(lambda c, n, s=s: c.x * s > 1.17 and c.z > 4, "mark")
        P.ball((s * 1.31, 0.52, 4.29), 0.05, "green" if s > 0 else "red", 6, 4)

    # ---- wheels: a nose pair, one under each sponson (their feet at today's skids' level), each on its trailing arm
    foot = -1.71
    for s in (-1, 1):
        # the sponson: a flat top with a crisp outer edge, its front growing out of the belly
        P.skin([[(s * x, y, z) for x, y in ((1.05, t), (o, t), (o - 0.01, t - 0.09), (o - 0.12, b + 0.04), (1.42, b), (1.05, b))][::s] for z, o, b, t in
                ((0.20, 1.46, -1.19, -1.06), (0.62, 1.68, -1.21, -0.93), (1.05, 1.78, -1.22, -0.86), (1.76, 1.75, -1.21, -0.84), (2.02, 1.66, -1.12, -0.85), (2.12, 1.54, -1.00, -0.88))], "belly")
        P.tube([(s * 1.69, -1.12, 0.84), (s * 1.70, foot + 0.30, 1.35)], [0.075, 0.055], "metal", 6)
        P.tube([(s * 1.71, foot + 0.30, 1.35), (s * 1.50, foot + 0.30, 1.35)], [0.06, 0.06], "metal", 6, (True, False))
        for x, z, r, w in ((s * 1.54, 1.35, 0.30, 0.20), (s * 0.14, -2.15, 0.22, 0.13)):
            c = foot + r
            P.tube([(x - w / 2, c, z), (x - w / 2 + 0.035, c, z), (x + w / 2 - 0.035, c, z), (x + w / 2, c, z)], [r * 0.8, r, r, r * 0.8], "tyre", 12)
            P.tube([(x + s * (w / 2 - 0.02), c, z), (x + s * (w / 2 + 0.015), c, z)], [r * 0.52, r * 0.42], "mark", 8, (s < 0, s > 0))
        # the step under the door; the door's rail and its handle
        P.box((s * 1.66, -1.24, 0.02), (0.10, 0.04, 1.10), "trim")
        for z in (-0.40, 0.40):
            P.box((s * 1.42, -1.20, z), (0.50, 0.05, 0.06), "metal")
        P.tube([(s * 1.33, 0.895, -0.52), (s * 1.33, 0.895, 1.15), (s * 1.14, 0.89, 1.50), (s * 0.80, 0.89, 1.88)], [0.03] * 4, "frame", 4, (True, True))
        P.box((s * 1.60, -0.16, -0.36), (0.05, 0.05, 0.20), "trim")
        P.box((s * 1.545, -0.12, -1.56), (0.05, 0.04, 0.16), "metal")
        # wipers: from the glass's foot up, mirrored, lying on it
        pts = []
        for x, y in ((0.62, 0.07), (0.26, 0.56)):
            h = skin.ray_cast(Vector((s * x, y, -6)), Vector((0, 0, 1)))
            pts.append(h[0] + h[1] * 0.02)
        P.tube(pts, [0.024, 0.014], "trim", 4)
    P.tube([(0, -1.10, -2.05), (0, foot + 0.22, -2.15)], [0.085, 0.07], "metal", 6, (False, False))
    P.tube([(-0.14, foot + 0.22, -2.15), (0.14, foot + 0.22, -2.15)], [0.045, 0.045], "metal", 5, (False, False))

    # ---- the rescue fit: the hoist on its arm over the right door, a searchlight, the camera ball, aerials, beacons
    hz = lambda *zs: [(1.86, 1.27, z) for z in zs]
    P.tube(hz(-0.76, -0.72, -0.60, -0.42, 0.02, 0.20, 0.32, 0.36), [0.05, 0.13, 0.195, 0.215, 0.215, 0.195, 0.13, 0.05], "belly", 10, soft=True)
    P.decal([(-0.26, 0.9), (-0.12, 0.9), (-0.12, 1.6), (-0.26, 1.6)], "side", "tail", lambda c, n: c.x > 1.6 and c.y > 1.0)
    P.tube([(1.18, 0.96, -0.40), (1.28, 1.22, -0.34), (1.70, 1.25, -0.30)], [0.11, 0.08, 0.07], "pipe", 6, (False, False))
    P.tube([(1.86, 1.08, -0.20), (1.86, 0.98, -0.20)], [0.07, 0.05], "trim", 6)
    P.tube([(-1.30, -1.00, -1.35), (-1.72, -1.12, -1.40)], [0.05, 0.05], "metal", 5, (False, False))
    P.tube([(-1.80, -1.14, -1.18), (-1.80, -1.14, -1.52), (-1.80, -1.14, -1.62)], [0.09, 0.17, 0.17], "trim", 10)
    P.tube([(-1.80, -1.14, -1.60), (-1.80, -1.14, -1.635)], [0.14, 0.14], "lamp", 8, (False, True))
    P.tube([(0, -0.90, -3.00), (0, -1.08, -3.00)], [0.16, 0.14], "belly", 8, (False, False))
    P.ball((0, -1.17, -3.00), 0.17, "hub", 8, 5)
    P.ball((0, -1.18, -3.13), 0.075, "trim", 6, 4)
    P.box((0, -1.30, 0.2), (0.03, 0.22, 0.20), "trim", (0.4, 0, 0))
    P.ball((0, 1.665, 5.20), (0.05, 0.07, 0.07), "red", 6, 4)
    P.ball((0, -1.20, 0.75), (0.08, 0.06, 0.08), "red", 6, 4)
    return P


HATCH = (1.20, -1.38, -0.72)      # the seat's way out: half its width, and its front and back edge, in the cabin roof
HINGE = (0.0, 0.93, -1.38)        # on the roof's front edge, over the windscreen, across


def build_hatch(B):
    """the hatch, cut from the finished roof itself (skin, colours, windows) and given a thickness; and the dark hole it
    leaves, lying on the roof under it. Both are drawn only while he ejects. The hatch is about its hinge."""
    w, z0, z1 = HATCH
    B.bm.normal_update()
    B.bm.faces.ensure_lookup_table()
    tree, H, O = BVHTree.FromBMesh(B.bm), Part(), Part()
    H.hull, H.ref = H.bm.faces.layers.int.new("hull"), B.ref
    O.hull, O.ref = O.bm.faces.layers.int.new("hull"), B.ref
    for f in B.bm.faces:
        c = f.calc_center_median()
        if abs(c.x) < w and z0 < c.z < z1 and c.y > 0.5 and f.normal.y > 0.15:
            for P, up, m in ((H, 0.05, None), (O, 0.035, "dark")):
                g = P.face([P.bm.verts.new(v.co + Vector((0, up, 0))) for v in f.verts], m or NAMES[f[B.mat]])
                g[P.soft], g[P.hull] = f[B.soft], f[B.hull]
    for P in (H, O):
        bmesh.ops.remove_doubles(P.bm, verts=P.bm.verts, dist=1e-4)
    top = lambda x, z: tree.ray_cast(Vector((x, 3, z)), Vector((0, -1, 0)))[0].y
    # its lining, and its edge all round
    nx, nz = 8, 2
    g = [[H.bm.verts.new((x, top(x, z) - 0.09, z)) for x in (-w + 2 * w * i / nx for i in range(nx + 1))] for z in (z0 + (z1 - z0) * k / nz for k in range(nz + 1))]
    for a, b in zip(g, g[1:]):
        for i in range(nx):
            H.face([a[i], a[i + 1], b[i + 1], b[i]], "mark")[H.soft] = 1
    rim = [(-w + 2 * w * i / 16, z0) for i in range(16)] + [(w, z0), (w, (z0 + z1) / 2)] + [(w - 2 * w * i / 16, z1) for i in range(16)] + [(-w, z1), (-w, (z0 + z1) / 2)]
    low, up = [[H.bm.verts.new((x, top(x, z) + d, z)) for x, z in rim] for d in (-0.09, 0.05)]
    for i in range(len(rim)):
        k = (i + 1) % len(rim)
        H.face([low[i], up[i], up[k], low[k]], "door")
    for v in H.bm.verts:
        v.co -= Vector(HINGE)
    H.hull = None                       # (moved: its normals are its own)
    return H, O


def build_shadow():
    """what casts the body's shadow: its outline, a few hundred corners fewer. The game never shows it."""
    P = Part()
    P.skin([ring(z, w, b, t, 3, 0, 8) for z, w, b, t in
            ((-3.40, 0.25, -0.88, -0.48), (-2.42, 1.20, -1.19, 0.04), (-1.45, 1.55, -1.20, 0.95), (1.15, 1.58, -1.20, 1.03), (2.30, 0.76, -0.42, 0.94), (5.1, 0.12, 0.40, 0.62))], "body")
    P.skin([ring(z, w, 0.7, t, 3, 0, 6) for z, w, t in ((-1.1, 0.6, 1.0), (0, 0.95, 1.52), (1.5, 0.85, 1.20), (2.6, 0.3, 0.88))], "body")
    P.skin([[(q, 0.6, 3.4), (q, 1.66, 4.86), (q, 1.66, 5.46), (q, 0.6, 5.08)] for q in (-0.08, 0.08)], "body")
    P.box((0, 0.45, 4.4), (2.7, 0.08, 0.5), "body")
    for s in (-1, 1):
        P.box((s * 1.42, -1.25, 1.35), (0.7, 0.9, 1.1), "body")
    P.box((1.86, 1.27, -0.2), (0.42, 0.42, 1.0), "body")
    return P


# ---- the rotors ------------------------------------------------------------------------------------------------------
def blade(P, turn, secs, mat, tip):
    """a blade along the turned x axis: sections (r, leading, trailing, thickness, lift); leading is ahead of the turn"""
    out = []
    for r, le, tr, th, y in secs:
        prof = [(le, 0), (le + (tr - le) * 0.3, th * 0.55), (tr, 0), (le + (tr - le) * 0.3, -th * 0.45)]
        out.append([turn(Vector((r, y + q, z))) for z, q in prof])
    n0 = len(P.bm.faces)
    P.skin(out, mat, (False, True))
    P.bm.faces.ensure_lookup_table()
    for f in (P.bm.faces[i] for i in range(n0, len(P.bm.faces))):
        r = f.calc_center_median().length
        for r0, m in tip:
            if r > r0:
                f[P.mat] = NAMES.index(m)


def build_rotor():
    P = Part()
    P.tube([(0, -0.30, 0), (0, -0.22, 0)], [0.27, 0.21], "hub", 8, (True, True))
    P.tube([(0, -0.15, 0), (0, -0.08, 0), (0, 0.12, 0), (0, 0.17, 0)], [0.22, 0.38, 0.38, 0.26], "trim", 10, (True, False))
    P.tube([(0, 0.13, 0), (0, 0.19, 0), (0, 0.25, 0)], [0.37, 0.33, 0.16], "cap", 10, (False, True), True)
    for i in range(5):
        a = 2 * math.pi * i / 5
        c, s = math.cos(a), math.sin(a)
        turn = lambda p, c=c, s=s: Vector((c * p.x + s * p.z, p.y, -s * p.x + c * p.z))     # about y, as the game turns it
        # the grip and its pitch link
        P.skin([[turn(Vector((r, y, z))) for y, z in ((-h, -w), (h, -w), (h, w), (-h, w))] for r, w, h in ((0.30, 0.12, 0.09), (0.86, 0.10, 0.06))], "hub", (False, True))
        P.tube([turn(Vector((0.24, -0.26, -0.15))), turn(Vector((0.44, -0.02, -0.15)))], [0.032, 0.032], "metal", 4, (False, False))
        blade(P, turn, [(0.80, -0.07, 0.08, 0.06, 0.0), (1.10, -0.13, 0.23, 0.075, 0.005), (4.25, -0.13, 0.23, 0.05, 0.045), (4.52, -0.10, 0.24, 0.045, 0.05), (R_MAIN, 0.07, 0.27, 0.03, 0.05)], "blade", [(4.26, "tip")])
    return P


def build_tail():
    P = Part()
    P.tube([(-0.05, 0, 0), (0.07, 0, 0), (0.12, 0, 0)], [0.09, 0.09, 0.04], "metal", 8, (False, True))
    for i in range(4):
        a = math.pi / 2 * i
        c, s = math.cos(a), math.sin(a)
        turn = lambda p, c=c, s=s: Vector((p.y, c * p.x - s * p.z, s * p.x + c * p.z))
        blade(P, turn, [(0.06, -0.04, 0.04, 0.05, 0.02), (0.20, -0.07, 0.08, 0.04, 0.02), (0.38, -0.07, 0.08, 0.03, 0.02), (0.52, -0.07, 0.08, 0.03, 0.02), (R_TAIL, -0.06, 0.07, 0.02, 0.02)],
              "blade", [(0.38, "mark"), (0.52, "tip")])
    return P


# ---- to the file -----------------------------------------------------------------------------------------------------
def shade(co, no, tree):
    """how much of the sky a point sees past the helicopter itself: 1 open, less in a corner or underneath"""
    if tree is None:
        occ = 0.0
    else:
        t = no.orthogonal().normalized()
        b = no.cross(t)
        hit, N = 0.0, 40
        for i in range(N):
            r, a = math.sqrt((i + 0.5) / N), i * 2.399963
            d = t * (r * math.cos(a)) + b * (r * math.sin(a)) + no * math.sqrt(max(0.0, 1 - r * r))
            h = tree.ray_cast(co + no * 0.02, d, 1.1)
            if h[0] is not None:
                hit += 1 - 0.5 * h[3] / 1.1
        occ = hit / N
    return (1 - 0.42 * occ) * (1 - 0.10 * max(0.0, -no.y))


def to_object(P, name, at, ao, closed=True):
    bm = P.bm
    bmesh.ops.dissolve_degenerate(bm, dist=1e-4, edges=bm.edges)
    # what the cuts left lying flat inside one colour is joined up again
    for f in bm.faces:
        f.material_index = f[P.mat]
    bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(1.6), use_dissolve_boundaries=False, verts=bm.verts, edges=bm.edges, delimit={"MATERIAL"})
    bmesh.ops.triangulate(bm, faces=bm.faces, quad_method="BEAUTY", ngon_method="BEAUTY")
    if closed:
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.normal_update()
    tree = BVHTree.FromBMesh(bm) if ao else None
    mats = [f[P.mat] for f in bm.faces]
    hull = [bool(P.hull) and f[P.hull] == 1 for f in bm.faces]
    soft = [f[P.soft] == 1 for f in bm.faces]
    for f in bm.faces:
        f.material_index = 0
    for v in bm.verts:                          # the game's frame to Blender's
        v.co = (v.co.x, -v.co.z, v.co.y)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    me.set_sharp_from_angle(angle=math.radians(38))
    faces_of = {}
    for poly in me.polygons:
        for k in poly.edge_keys:
            faces_of.setdefault(k, []).append(poly.index)
    for e in me.edges:
        if all(soft[i] for i in faces_of[e.key]):
            e.use_edge_sharp = False
    seen = {}
    norms = [n.vector.copy() for n in me.corner_normals]
    for poly in me.polygons:
        if hull[poly.index]:
            for li in poly.loop_indices:
                v = me.vertices[me.loops[li].vertex_index].co.lerp(poly.center, 0.03)      # (this side of the crease)
                n = P.curve(Vector((v.x, v.z, -v.y)))
                norms[li] = Vector((n.x, -n.z, n.y))
    me.normals_split_custom_set(norms)
    col = me.color_attributes.new("Col", "FLOAT_COLOR", "CORNER")      # (after the normals: they move the mesh's data)
    for poly in me.polygons:
        what = NAMES[mats[poly.index]]
        surf, c0 = MATS[what][1], colour(what)
        for li in poly.loop_indices:
            v = me.vertices[me.loops[li].vertex_index].co
            co, n = Vector((v.x, v.z, -v.y)), norms[li]
            no = Vector((n.x, n.z, -n.y))
            key = (me.loops[li].vertex_index, round(no.x, 2), round(no.y, 2), round(no.z, 2))
            if key not in seen:
                seen[key] = shade(co, no, tree)
            c = c0
            if what == "glass":      # dark inside, the sky coming up in the top of it
                u = min(1.0, max(0.0, (co.y + 0.15) / 0.95)) if co.y < 0.9 else 0.45
                c = tuple(a + (b - a) * (0.10 + 0.75 * u * u) for a, b in zip(PAL["ink"], PAL["sea"]))
                k = 1.0
            else:
                k = seen[key]
            col.data[li].color = (c[0] * k, c[1] * k, c[2] * k, SHINE[surf] if co.y < 0.9 or what != "glass" else 0.08)
    me.color_attributes.active_color = col
    ob = bpy.data.objects.new(name, me)
    ob.location = (at[0], -at[2], at[1])
    bpy.context.scene.collection.objects.link(ob)
    return ob


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    B = build_body()
    H, O = build_hatch(B)
    obs = [to_object(B, "body", (0, 0, 0), True), to_object(build_rotor(), "rotor", HUB, False), to_object(build_tail(), "tail", TAIL, False),
           to_object(build_shadow(), "shadow", (0, 0, 0), False),
           to_object(H, "hatch", HINGE, False, False), to_object(O, "hole", (0, 0, 0), False, False)]
    for ob in obs:
        ob.select_set(True)
    bpy.ops.export_scene.gltf(filepath=OUT, export_format="GLB", use_selection=True, export_yup=True, export_normals=True, export_texcoords=False,
                              export_materials="NONE", export_vertex_color="ACTIVE", export_all_vertex_colors=False, export_apply=False, export_animations=False)
    for ob in obs:
        c = [Vector((v.co.x, v.co.z, -v.co.y)) for v in ob.data.vertices]
        lo, hi = [min(v[i] for v in c) for i in range(3)], [max(v[i] for v in c) for i in range(3)]
        print(f"helicopter: {ob.name} {len(ob.data.polygons)} tris, x {lo[0]:.2f}..{hi[0]:.2f} y {lo[1]:.2f}..{hi[1]:.2f} z {lo[2]:.2f}..{hi[2]:.2f}")
    print("helicopter: total", sum(len(o.data.polygons) for o in obs), "tris,", os.path.getsize(OUT), "bytes", OUT)
    n = {o.name: len(o.data.polygons) for o in obs}
    print("helicopter: drawn, its shadow and the blur ring included:", n["body"] + 2 * n["rotor"] + n["tail"] + 2 * n["shadow"] + 80)
    pre = next((a[10:] for a in sys.argv if a.startswith("--preview=")), None)
    if pre:
        preview(pre)


def preview(out):
    for n in ("shadow", "hatch", "hole"):
        bpy.data.objects[n].hide_render = True
    os.makedirs(out, exist_ok=True)
    sc = bpy.context.scene
    sc.render.engine = "BLENDER_WORKBENCH"
    sh = sc.display.shading
    sh.light, sh.color_type, sh.show_shadows, sh.show_specular_highlight = "STUDIO", "VERTEX", False, True
    sh.show_backface_culling = True
    sc.view_settings.view_transform = "Raw"
    sc.view_settings.exposure = 1.1
    sc.world = bpy.data.worlds.new("w")
    sc.world.color = (0.55, 0.70, 0.85)
    sc.render.resolution_x, sc.render.resolution_y = 1100, 760
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    sc.collection.objects.link(cam)
    sc.camera = cam
    cam.data.lens = 50
    for name, p, l in (("front", (2.4, 0.9, -14), (0, 0.2, 0)), ("side", (16, 1, 0.8), (0, 0.2, 0.8)), ("rear", (6.5, 7, 13), (0, 0.2, 0.8)), ("top", (0.01, 18, 0.8), (0, 0, 0.8)), ("quarter", (8.5, 2.6, -10), (0, 0.1, 0.3)), ("door", (6.0, 1.5, -1.8), (0.8, 0.1, 0.3)), ("tail", (3.2, 1.9, 8.6), (0.0, 0.7, 4.3))):
        a, b = Vector((p[0], -p[2], p[1])), Vector((l[0], -l[2], l[1]))
        cam.location = a
        cam.rotation_euler = (b - a).to_track_quat("-Z", "Y").to_euler()
        sc.render.filepath = os.path.join(out, name + ".png")
        bpy.ops.render.render(write_still=True)


main()
