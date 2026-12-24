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
  tail rotor               2.70 m, 4 blades, right side     1.76, 4 blades, right side   (.19 of the main rotor, as real)
  fuselage                 13.53 m long, 2.26 m wide        8.6 long, 3.2 wide (*)
  nose / tail, from mast   4.95 m ahead / 8.6 m behind      3.45 ahead / 5.1 behind (*)
  cabin                    2.70 x 2.10 x 1.42 m inside      roof 1.0, floor -1.2 (2.2 tall)
  ground to rotor          3.75 m                           3.76
  ground to cabin roof     2.4 m                            2.7
  windscreen               z -3.7 to -2.6, two panes        z -2.45 to -1.5, two panes, a post between
  cockpit door + window    z -2.9 to -2.1                   z -2.1 to -1.4
  sliding door             z -.8 to 1.0, two windows        z -.55 to 1.15, two windows (**)
  engine cowls             z .9 to 3.4, exhausts turned out  z .35 to 1.85, exhausts turned out
  hoist                    over the right door              over the right door, z -.75 to .3 (**)
  nose wheels, main wheels z -3.1 (pair) / 1.4              z -2.15 (pair) / 1.35, radius .22 / .30
  sponsons                 3.04 m across, behind the door   3.5 across, behind the door
  fin                      swept back, 2.1 m over the boom  swept back, 1.0 over the boom, under the main blades
  tailplane                low on the boom end, tips up     the same, 2.6 across
  lights                   red beacon, nav lights, searchlight left, camera ball under the nose

  (*)  The game's helicopter keeps its size to the metre, and its rescue (helirescue.js) keeps its door, its winch and
       who looks out of it: a 1.7 x 1.85 doorway in a side that stands at x 1.5 to 1.7. So the cabin is as wide and
       tall as today's, and the length is shorter than an AW139 that wide: a chunky one, with everything in its place.
  (**) the rescue's own numbers: its door slides from z .3 to 2.05, its line hangs at x 2.35, z -.2.

The frame is the game's: x right, y up, z BEHIND (the nose is at -z), the origin the old toy's. Colours are
TUNE.palette's, as drawn (COLOR_0 is what the screen shows before the light). COLOR_0's alpha is how shiny it is.
Three nodes: body, rotor (about its hub), tail (about its hub). One draw each.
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
SHINE = {"paint": 0.42, "metal": 0.6, "rubber": 0.04, "glass": 1.0, "matt": 0.12}
#        name        palette     surface
MATS = {
    "body": ("teal", "paint"), "belly": ("white", "paint"), "mark": ("white", "paint"), "accent": ("warning", "paint"),
    "cowl": ("white", "paint"), "glass": ("sea", "glass"), "trim": ("ink", "matt"), "frame": ("slate", "matt"),
    "tyre": ("ink", "rubber"), "metal": ("steel", "metal"), "dark": ("ink", "rubber"), "blade": ("slate", "matt"),
    "hub": ("grey", "metal"), "red": ("red", "glass"), "green": ("green", "glass"), "lamp": ("white", "glass"),
}
NAMES = list(MATS)
HUB = (0.0, 2.05, 0.0)          # the main rotor's hub: today's
TAIL = (0.30, 1.15, 4.75)       # the tail rotor's: today's x, z and reach; at the top of the fin
R_MAIN, R_TAIL = 4.75, 0.88


class Part:
    """A mesh being built, in the game's frame; every face knows its material."""

    def __init__(self):
        self.bm = bmesh.new()
        self.mat = self.bm.faces.layers.int.new("mat")
        self.hull = self.ref = None

    def face(self, vs, mat):
        try:
            f = self.bm.faces.new(vs)
        except ValueError:
            return None
        f[self.mat] = NAMES.index(mat)
        f.smooth = True
        return f

    def skin(self, rings, mat, caps=(True, True)):
        """rings of points (all one length), skinned in order"""
        rs = [[self.bm.verts.new(p) for p in r] for r in rings]
        for a, b in zip(rs, rs[1:]):
            for i in range(len(a)):
                j = (i + 1) % len(a)
                self.face([a[i], a[j], b[j], b[i]], mat)
        if caps[0]:
            self.face(rs[0][::-1], mat)
        if caps[1]:
            self.face(rs[-1], mat)

    def box(self, c, s, mat, rot=None):
        """a box: centre, size, and a turn (x, y, z radians)"""
        from mathutils import Euler
        m = Euler(rot or (0, 0, 0)).to_matrix()
        v = [self.bm.verts.new(Vector(c) + m @ Vector((sx * s[0] / 2, sy * s[1] / 2, sz * s[2] / 2)))
             for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)]
        for q in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)):
            self.face([v[i] for i in q], mat)

    def tube(self, pts, radii, mat, seg=8, caps=(True, True)):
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
        self.skin(rings, mat, caps)

    def ball(self, c, r, mat, seg=10, rows=6):
        r = r if isinstance(r, tuple) else (r, r, r)
        rings = [[(c[0] + r[0] * math.sin(p) * math.cos(t), c[1] - r[1] * math.cos(p), c[2] + r[2] * math.sin(p) * math.sin(t))
                  for t in (2 * math.pi * k / seg for k in range(seg))] for p in (math.pi * (j + 0.35) / (rows - 0.3) for j in range(rows))]
        self.skin(rings, mat)

    def remember(self):
        """the skin as it is now is the true curve: its shading is taken from here, whatever is cut into it later"""
        self.bm.normal_update()
        self.bm.faces.ensure_lookup_table()
        self.ref = (BVHTree.FromBMesh(self.bm), [[(v.co.copy(), v.normal.copy()) for v in f.verts] for f in self.bm.faces])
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
    def decal(self, poly, view, mat, keep=lambda c, n: True):
        """poly: convex, in the view's two axes ('side': z, y; 'front': x, y; 'top': x, z). Cuts the skin along its edges
        and paints what lies inside. keep(centre, normal) says which faces it may touch."""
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
        cand = {f for f in bm.faces if keep(f.calc_center_median(), f.normal)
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


def ring(z, w, b, t, n=4.0, tum=0.0, seg=24, cx=0.0):
    """one cross-section: a squared-off ellipse; `tum` draws its top in"""
    out, my, h = [], (b + t) / 2, (t - b) / 2
    for i in range(seg):
        a = 2 * math.pi * (i + 0.5) / seg
        c, s = math.cos(a), math.sin(a)
        x = w * math.copysign(abs(c) ** (2 / n), c)
        y = my + h * math.copysign(abs(s) ** (2 / n), s)
        x *= 1 - tum * max(0.0, (y - my) / h)
        out.append((cx + x, y, z))
    return out


def airfoil(pts):
    """fin, tailplane: sections (leading z, trailing z, thickness, fn(offset across, z) -> point)"""
    prof = [(0, 0), (0.12, 0.8), (0.4, 1), (1, 0.12), (1, -0.12), (0.4, -1), (0.12, -0.8)]
    return [[fn(q * th / 2, z0 + (z1 - z0) * u) for u, q in prof] for z0, z1, th, fn in pts]


# ---- the body --------------------------------------------------------------------------------------------------------
def build_body():
    P = Part()
    #        z      half w  bottom  top   square  tumblehome
    hull = [(-3.45, 0.16, -0.80, -0.56, 2.2, 0),
            (-3.36, 0.50, -0.93, -0.42, 2.3, 0),
            (-3.12, 0.88, -1.05, -0.28, 2.5, 0),
            (-2.78, 1.16, -1.14, -0.13, 2.8, 0),
            (-2.42, 1.34, -1.19, 0.04, 3.2, 0),
            (-2.10, 1.44, -1.20, 0.40, 3.5, 0.02),
            (-1.78, 1.51, -1.20, 0.74, 3.8, 0.04),
            (-1.45, 1.55, -1.20, 0.95, 4.2, 0.05),
            (-1.00, 1.57, -1.20, 1.02, 4.8, 0.05),
            (-0.55, 1.58, -1.20, 1.03, 5.0, 0.05),
            (1.15, 1.58, -1.20, 1.03, 5.0, 0.05),
            (1.65, 1.50, -1.15, 1.02, 4.4, 0.05),
            (2.10, 1.24, -0.96, 1.00, 3.6, 0.05),
            (2.55, 0.90, -0.68, 0.96, 3.0, 0.04),
            (3.05, 0.56, -0.32, 0.90, 2.7, 0),
            (3.55, 0.38, -0.08, 0.82, 2.5, 0),
            (4.10, 0.28, 0.08, 0.74, 2.3, 0),
            (4.60, 0.21, 0.17, 0.66, 2.2, 0),
            (5.02, 0.10, 0.26, 0.54, 2.0, 0),
            (5.13, 0.03, 0.36, 0.45, 2.0, 0)]
    P.skin([ring(*h) for h in hull], "body")
    P.remember()
    side = lambda c, n: abs(n.x) > 0.25
    # the livery: a white underside that sweeps up into the tail, a yellow line over it, a yellow tail with a white ring
    sweep = [(-3.5, -0.60), (-2.42, -0.62), (-0.55, -0.66), (1.15, -0.62), (2.10, -0.34), (3.05, 0.10)]
    for d, m in ((0.13, "accent"), (0.0, "belly")):
        for (z0, y0), (z1, y1) in zip(sweep, sweep[1:]):
            P.decal([(z0, -2), (z1, -2), (z1, y1 + d), (z0, y0 + d)], "side", m)
    P.decal([(3.05, -2), (6, -2), (6, 2), (3.05, 2)], "side", "accent")
    P.decal([(3.05, -2), (3.27, -2), (3.27, 2), (3.05, 2)], "side", "mark")
    # an anti-glare nose top
    P.decal(rounded([(-1.0, -2.47), (1.0, -2.47), (0.34, -3.30), (-0.34, -3.30)], 0.22, 4), "top", "trim", lambda c, n: n.y > 0.05 and c.z < -2.3)
    # the windscreen: two panes and the post between them; eyebrow windows over it
    fwd = lambda c, n: -2.46 < c.z < -1.4 and (n.z < -0.12 or n.y > 0.3)
    for s in (-1, 1):
        pane = [(s * 0.09, 0.10), (s * 1.14, 0.00), (s * 1.21, 0.36), (s * 1.02, 0.86), (s * 0.09, 0.90)]
        P.decal(rounded(grown(pane, 0.045), 0.12), "front", "frame", fwd)
        P.decal(rounded(pane, 0.10), "front", "glass", fwd)
        eye = [(s * 0.35, -1.36), (s * 1.12, -1.36), (s * 1.12, -1.10), (s * 0.45, -1.10)]
        P.decal(rounded(eye, 0.06), "top", "glass", lambda c, n: n.y > 0.5)
    # side windows: the pilots', the one behind them, two in each sliding door; chin windows
    pilot = [(-2.02, 0.02), (-1.42, 0.02), (-1.42, 0.74), (-1.62, 0.74)]
    second = [(-1.24, 0.02), (-0.72, 0.02), (-0.72, 0.74), (-1.24, 0.74)]
    door = [(-0.55, -0.93), (1.15, -0.93), (1.15, 0.84), (-0.55, 0.84)]
    P.decal(rounded(grown(door, 0.035), 0.14), "side", "trim", side)
    P.decal(rounded(door, 0.12), "side", "accent", side)
    dw = [[(-0.42, 0.04), (0.22, 0.04), (0.22, 0.70), (-0.42, 0.70)], [(0.38, 0.04), (1.02, 0.04), (1.02, 0.70), (0.38, 0.70)]]
    for w in (pilot, second, *dw):
        P.decal(rounded(grown(w, 0.05), 0.20), "side", "frame", side)
        P.decal(rounded(w, 0.17), "side", "glass", side)
    chin = [(-3.05, -0.98), (-2.55, -1.04), (-2.42, -0.78), (-2.95, -0.70)]
    P.decal(rounded(chin, 0.10), "side", "glass", side)
    # our mark: a white heart behind the door (the rescue pad's own mark)
    hz, hy, k = 1.62, 0.30, 0.235
    P.decal([(hz - k, hy), (hz, hy - k), (hz + k, hy), (hz, hy + k)], "side", "mark", side)
    for s in (-1, 1):
        cz, cy, r = hz + s * k / 2, hy + k / 2, k / math.sqrt(2)
        P.decal([(cz + r * math.cos(a), cy + r * math.sin(a)) for a in (math.radians(30 * q) for q in range(12))], "side", "mark", side)

    # ---- the engine deck: the gearbox fairing, the collar round the mast, two engines with their exhausts
    P.skin([ring(z, w, 0.80, t, 2.8, 0.25, 16) for z, w, t in
            ((-1.38, 0.30, 0.99), (-1.05, 0.66, 1.16), (-0.62, 0.86, 1.38), (-0.20, 0.92, 1.54), (0.35, 0.92, 1.56), (0.95, 0.86, 1.50), (1.6, 0.74, 1.40), (2.2, 0.52, 1.22), (2.9, 0.26, 1.02))], "cowl")
    P.tube([(0, 1.40, 0), (0, 1.58, 0), (0, 1.70, 0), (0, 1.74, 0)], [0.60, 0.43, 0.46, 0.46], "cowl", 14)
    P.tube([(0, 1.70, 0), (0, 2.0, 0)], [0.13, 0.11], "metal", 8)
    for s in (-1, 1):
        P.skin([ring(z, w, 1.20 - h, 1.20 + h, 2.6, 0, 12, s * x) for z, x, w, h in
                ((0.22, 0.80, 0.18, 0.20), (0.40, 0.84, 0.31, 0.33), (0.80, 0.86, 0.36, 0.37), (1.45, 0.84, 0.35, 0.35), (1.85, 0.80, 0.26, 0.27))], "cowl")
        P.decal(rounded([(0.52, 1.02), (0.90, 1.02), (0.90, 1.42), (0.52, 1.42)], 0.05), "side", "trim", lambda c, n, s=s: n.x * s > 0.3 and c.x * s > 0.9)
        a, b = Vector((s * 0.84, 1.24, 1.68)), Vector((s * 1.06, 1.33, 2.12))
        P.tube([a, b, b, a.lerp(b, 0.45)], [0.23, 0.225, 0.185, 0.17], "metal", 10, (False, True))
        P.bm.faces.ensure_lookup_table()
        P.bm.faces[-1][P.mat] = NAMES.index("dark")

    # ---- the tail: a swept fin with the tail gearbox at its top, a low tailplane with its tips turned up
    P.skin(airfoil([(3.62, 4.95, 0.20, lambda q, z: (q, 0.55, z)), (3.98, 5.02, 0.19, lambda q, z: (q, 0.80, z)),
                    (4.36, 5.14, 0.16, lambda q, z: (q, 1.20, z)), (4.62, 5.20, 0.13, lambda q, z: (q, 1.54, z)), (4.78, 5.18, 0.05, lambda q, z: (q, 1.63, z))]), "accent")
    P.skin(airfoil([(4.45, 4.98, 0.12, lambda q, z: (q, 0.30, z)), (4.70, 5.02, 0.07, lambda q, z: (q, -0.06, z))]), "accent")
    P.ball((0.03, 1.15, 4.80), (0.15, 0.15, 0.34), "mark", 8, 5)
    P.tube([(0.05, 1.15, 4.75), (0.26, 1.15, 4.75)], [0.09, 0.06], "metal", 8)
    P.decal([(3.0, 1.36), (6, 1.36), (6, 1.47), (3.0, 1.47)], "side", "mark", lambda c, n: c.y > 1.3 and abs(c.x) < 0.11 and c.z > 3.9)
    for s in (-1, 1):
        P.skin(airfoil([(4.02, 4.58, 0.09, lambda q, z, s=s: (s * 0.12, 0.30 + q, z)), (4.16, 4.58, 0.07, lambda q, z, s=s: (s * 1.16, 0.30 + q, z)),
                        (4.26, 4.62, 0.05, lambda q, z, s=s: (s * (1.30 - q), 0.38 + q * 0.4, z)), (4.42, 4.70, 0.035, lambda q, z, s=s: (s * (1.36 - q), 0.66, z))][::s]), "accent")
        P.paint(lambda c, n, s=s: c.x * s > 1.17 and c.z > 4, "mark")
        P.ball((s * 1.34, 0.36, 4.27), 0.05, "green" if s > 0 else "red", 6, 4)

    # ---- wheels: a nose pair, one under each sponson (their feet at today's skids' level)
    foot = -1.71
    for s in (-1, 1):
        P.skin([ring(z, w, b, t, 2.6, 0, 10, s * 1.50) for z, w, b, t in
                ((0.72, 0.08, -1.14, -1.00), (0.92, 0.22, -1.27, -0.95), (1.75, 0.27, -1.28, -0.93), (2.25, 0.18, -1.08, -0.88), (2.55, 0.05, -0.92, -0.82))], "belly")
        P.paint(lambda c, n, s=s: 0.92 < c.z < 1.75 and c.x * s > 1.35 and n.y > 0.8 and c.y < -0.9 and c.y > -1.0, "trim")
        P.tube([(s * 1.30, -1.15, 1.75), (s * 1.38, foot + 0.30, 1.35)], [0.07, 0.06], "metal", 6)
        for x, z, r, w in ((s * 1.53, 1.35, 0.30, 0.20), (s * 0.13, -2.15, 0.22, 0.13)):
            c = foot + r
            P.tube([(x - w / 2, c, z), (x - w / 2 + 0.03, c, z), (x + w / 2 - 0.03, c, z), (x + w / 2, c, z)], [r * 0.8, r, r, r * 0.8], "tyre", 16 if r > 0.25 else 12)
            P.tube([(x + s * (w / 2 - 0.02), c, z), (x + s * (w / 2 + 0.015), c, z)], [r * 0.52, r * 0.42], "mark", 8)
        # the step under the door
        P.box((s * 1.66, -1.24, 0.15), (0.10, 0.04, 1.15), "trim")
        for z in (-0.30, 0.60):
            P.box((s * 1.42, -1.20, z), (0.50, 0.05, 0.06), "metal")
        # the door's rail, its handle
        P.tube([(s * 1.32, 0.895, -0.52), (s * 1.32, 0.895, 1.15), (s * 1.20, 0.89, 1.65), (s * 0.92, 0.88, 2.05)], [0.035] * 4, "frame", 4)
        P.box((s * 1.60, -0.16, -0.36), (0.05, 0.05, 0.20), "trim")
        P.box((s * 1.545, -0.12, -1.56), (0.05, 0.04, 0.16), "metal")
        # wipers
        P.box((s * 0.42, 0.33, -2.23), (0.03, 0.03, 0.62), "trim", (-0.82, s * 0.30, 0))
    P.tube([(0, -1.10, -2.05), (0, foot + 0.22, -2.15)], [0.08, 0.06], "metal", 6)

    # ---- the rescue fit: the hoist on its arm over the right door, a searchlight, the camera ball, aerials, beacon
    P.tube([(1.86, 1.27, -0.78), (1.86, 1.27, -0.70), (1.86, 1.27, -0.52), (1.86, 1.27, 0.10), (1.86, 1.27, 0.28), (1.86, 1.27, 0.35)], [0.08, 0.17, 0.215, 0.215, 0.17, 0.08], "mark", 10)
    P.tube([(1.86, 1.27, -0.14), (1.86, 1.27, 0.0)], [0.222, 0.222], "accent", 10)
    P.tube([(1.25, 0.95, -0.55), (1.30, 1.24, -0.45), (1.80, 1.24, -0.38)], [0.10, 0.08, 0.07], "metal", 6)
    P.tube([(1.86, 1.08, -0.20), (1.86, 0.98, -0.20)], [0.07, 0.05], "trim", 6)
    P.tube([(-1.35, -1.02, -1.35), (-1.72, -1.12, -1.40)], [0.05, 0.05], "metal", 6)
    P.tube([(-1.80, -1.14, -1.18), (-1.80, -1.14, -1.55), (-1.80, -1.14, -1.62)], [0.10, 0.17, 0.17], "trim", 10)
    P.tube([(-1.80, -1.14, -1.60), (-1.80, -1.14, -1.635)], [0.14, 0.14], "lamp", 10)
    P.tube([(0, -0.92, -2.92), (0, -1.14, -2.92)], [0.17, 0.15], "frame", 8)
    P.ball((0, -1.24, -2.92), 0.19, "trim", 10, 6)
    P.ball((0, -1.25, -3.07), 0.075, "glass", 6, 4)
    P.box((0, 1.02, 2.95), (0.03, 0.26, 0.14), "mark", (-0.4, 0, 0))
    P.box((0, -1.30, 0.2), (0.03, 0.22, 0.20), "trim", (0.4, 0, 0))
    P.tube([(0, 1.60, 5.02), (0, 1.70, 5.02)], [0.06, 0.045], "red", 8)
    P.ball((0, -1.21, 0.75), (0.08, 0.06, 0.08), "red", 8, 4)
    return P


# ---- the rotors ------------------------------------------------------------------------------------------------------
def blade(P, turn, secs, mat, tip, band):
    """a blade along the turned x axis: sections (r, leading, trailing, thickness, lift); leading is ahead of the turn"""
    out = []
    for r, le, tr, th, y in secs:
        prof = [(le, 0), (le + (tr - le) * 0.3, th * 0.55), (tr, th * 0.1), (tr, -th * 0.1), (le + (tr - le) * 0.3, -th * 0.45)]
        out.append([turn(Vector((r, y + q, z))) for z, q in prof])
    n0 = len(P.bm.faces)
    P.skin(out, mat)
    P.bm.faces.ensure_lookup_table()
    for i in range(n0, len(P.bm.faces)):
        f = P.bm.faces[i]
        r = f.calc_center_median().length
        if r > tip:
            f[P.mat] = NAMES.index("accent")
        elif band[0] < r < band[1]:
            f[P.mat] = NAMES.index("mark")


def build_rotor():
    P = Part()
    P.tube([(0, -0.36, 0), (0, -0.30, 0), (0, -0.24, 0)], [0.18, 0.27, 0.20], "hub", 10)
    P.tube([(0, -0.12, 0), (0, -0.06, 0), (0, 0.10, 0), (0, 0.14, 0)], [0.20, 0.33, 0.33, 0.22], "trim", 10)
    P.tube([(0, 0.13, 0), (0, 0.18, 0), (0, 0.27, 0), (0, 0.34, 0), (0, 0.36, 0)], [0.20, 0.36, 0.33, 0.20, 0.07], "cowl", 12)
    for i in range(5):
        a = 2 * math.pi * i / 5
        c, s = math.cos(a), math.sin(a)
        turn = lambda p, c=c, s=s: Vector((c * p.x + s * p.z, p.y, -s * p.x + c * p.z))     # about y, as the game turns it
        # the grip, its damper and its pitch link
        P.skin([[turn(Vector((r, y, z))) for y, z in ((-h, -w), (h, -w), (h, w), (-h, w))] for r, w, h in ((0.24, 0.10, 0.07), (0.50, 0.12, 0.075), (0.80, 0.10, 0.05))], "metal")
        P.tube([turn(Vector((0.28, 0.02, 0.18))), turn(Vector((0.62, 0.03, 0.17)))], [0.05, 0.04], "hub", 6)
        P.tube([turn(Vector((0.24, -0.28, -0.14))), turn(Vector((0.40, -0.02, -0.14)))], [0.028, 0.028], "metal", 5)
        blade(P, turn, [(0.70, -0.09, 0.10, 0.07, 0.0), (1.05, -0.13, 0.23, 0.075, 0.005), (4.00, -0.13, 0.23, 0.055, 0.04), (4.18, -0.13, 0.23, 0.05, 0.043),
                        (4.32, -0.13, 0.23, 0.05, 0.046), (4.55, -0.09, 0.24, 0.045, 0.05), (R_MAIN, 0.08, 0.27, 0.03, 0.05)], "blade", 4.33, (4.0, 4.19))
    return P


def build_tail():
    P = Part()
    P.tube([(-0.06, 0, 0), (0.06, 0, 0), (0.12, 0, 0)], [0.11, 0.11, 0.05], "metal", 8)
    for i in range(4):
        a = math.pi / 2 * i
        c, s = math.cos(a), math.sin(a)
        turn = lambda p, c=c, s=s: Vector((p.y, c * p.x - s * p.z, s * p.x + c * p.z))
        blade(P, turn, [(0.08, -0.05, 0.05, 0.05, 0.02), (0.22, -0.08, 0.09, 0.04, 0.02), (0.50, -0.08, 0.09, 0.035, 0.02), (0.62, -0.08, 0.09, 0.03, 0.02), (0.74, -0.08, 0.09, 0.03, 0.02), (R_TAIL, -0.07, 0.08, 0.02, 0.02)],
              "blade", 0.75, (0.5, 0.63))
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
    return (1 - 0.55 * occ) * (1 - 0.16 * max(0.0, -no.y))


def to_object(P, name, at, ao):
    bm = P.bm
    bmesh.ops.dissolve_degenerate(bm, dist=1e-4, edges=bm.edges)
    # what the cuts left lying flat inside one colour is joined up again
    for f in bm.faces:
        f.material_index = f[P.mat]
    bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(1.6), use_dissolve_boundaries=False, verts=bm.verts, edges=bm.edges, delimit={"MATERIAL"})
    bmesh.ops.triangulate(bm, faces=bm.faces, quad_method="BEAUTY", ngon_method="BEAUTY")
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.normal_update()
    tree = BVHTree.FromBMesh(bm) if ao else None
    mats = [f[P.mat] for f in bm.faces]
    hull = [bool(P.hull) and f[P.hull] == 1 for f in bm.faces]
    for f in bm.faces:
        f.material_index = 0
    for v in bm.verts:                          # the game's frame to Blender's
        v.co = (v.co.x, -v.co.z, v.co.y)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    me.set_sharp_from_angle(angle=math.radians(38))
    seen = {}
    norms = [n.vector.copy() for n in me.corner_normals]
    for poly in me.polygons:
        if hull[poly.index]:
            for li in poly.loop_indices:
                v = me.vertices[me.loops[li].vertex_index].co
                n = P.curve(Vector((v.x, v.z, -v.y)))
                norms[li] = Vector((n.x, -n.z, n.y))
    me.normals_split_custom_set(norms)
    col = me.color_attributes.new("Col", "FLOAT_COLOR", "CORNER")      # (after the normals: they move the mesh's data)
    for poly in me.polygons:
        pal, surf = MATS[NAMES[mats[poly.index]]]
        for li in poly.loop_indices:
            v = me.vertices[me.loops[li].vertex_index].co
            co, n = Vector((v.x, v.z, -v.y)), norms[li]
            no = Vector((n.x, n.z, -n.y))
            key = (me.loops[li].vertex_index, round(no.x, 2), round(no.y, 2), round(no.z, 2))
            if key not in seen:
                seen[key] = shade(co, no, tree)
            c = PAL[pal]
            if surf == "glass" and pal == "sea":      # dark inside, the sky coming up in the top of it
                u = min(1.0, max(0.0, (co.y + 0.15) / 0.95))
                c = tuple(a + (b - a) * (0.10 + 0.75 * u * u) for a, b in zip(PAL["ink"], PAL["sea"]))
                k = 1.0
            else:
                k = seen[key]
            col.data[li].color = (c[0] * k, c[1] * k, c[2] * k, SHINE[surf])
    me.color_attributes.active_color = col
    ob = bpy.data.objects.new(name, me)
    ob.location = (at[0], -at[2], at[1])
    bpy.context.scene.collection.objects.link(ob)
    return ob


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    obs = [to_object(build_body(), "body", (0, 0, 0), True), to_object(build_rotor(), "rotor", HUB, False), to_object(build_tail(), "tail", TAIL, False)]
    for ob in obs:
        ob.select_set(True)
    bpy.ops.export_scene.gltf(filepath=OUT, export_format="GLB", use_selection=True, export_yup=True, export_normals=True, export_texcoords=False,
                              export_materials="NONE", export_vertex_color="ACTIVE", export_all_vertex_colors=False, export_apply=False, export_animations=False)
    for ob in obs:
        c = [Vector((v.co.x, v.co.z, -v.co.y)) for v in ob.data.vertices]
        lo, hi = [min(v[i] for v in c) for i in range(3)], [max(v[i] for v in c) for i in range(3)]
        print(f"helicopter: {ob.name} {len(ob.data.polygons)} tris, x {lo[0]:.2f}..{hi[0]:.2f} y {lo[1]:.2f}..{hi[1]:.2f} z {lo[2]:.2f}..{hi[2]:.2f}")
    print("helicopter: total", sum(len(o.data.polygons) for o in obs), "tris,", os.path.getsize(OUT), "bytes", OUT)
    pre = next((a[10:] for a in sys.argv if a.startswith("--preview=")), None)
    if pre:
        preview(pre)


def preview(out):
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
