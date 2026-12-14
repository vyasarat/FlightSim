# THE NEW LOOK'S NEW YORK (v258; ART.md step 2.5 and 2.8, behind `?look=new`):
#
#   /Applications/Blender-4.2.app/Contents/MacOS/Blender -b -P scripts/city/build_city.py -- --look
#
# writes cockpit/models/city-ny-look.glb and NOTHING else: the layout, the solids and city-ny.glb stay exactly as
# they are (build_city.py lays the city out again on its own seeded stream, checks every building against
# citydata.js, and hands the placements and each type's recipe -- its tiers, wall, crown -- to build() here).
#
# What a type is here: the same tiers as its solids, worked. Every wall is a grid of real windows set back between
# piers and spandrels (four styles: punched brick, stone piers, a glass curtain wall, ribbon windows), sills and
# sash frames on the street front, a shopfront with awnings or a lobby with a canopy at street level, a cornice at
# every setback, a parapet with a pale coping; every roof is a dark deck shaded toward its edge, with a stair hut,
# a water tower on legs, air handlers, vents, a skylight, planters or solar panels; soft contact shading (the foot
# of every wall and every roof's edge) is baked into the vertex colours. The row types come in variants.
#
# The file is a plain glTF 2.0 binary (KHR_mesh_quantization), written here, not by Blender's exporter, because it
# is 4x smaller that way: POSITION int16 (the node's scale: 1 cm for a type, 2 cm for the street dressing),
# COLOR_0 four bytes (rgb as drawn, alpha = how much of the building's own tint the vertex takes), _A four bytes
# (kind, detail slot, window seed, spare). No normals: lookcity.js makes them from the faces.
#   node "T<k>v<j>"   type k, variant j: the full model (LOD0). Several nodes share a name: one is the base, the
#                     others carry extras.rep = [n, dy] -- one floor of a tier, to be stacked n times dy apart.
#                     (A 38-floor tower is one floor in the file.) lookcity.js stacks and merges them: one
#                     geometry, one material, one draw call per type and variant, instanced as ever.
#   node "T<k>L"      its LOD1: the tiers, each wall cut into bands the shader draws a window grid on.
#   node "deco"       the street dressing, in world metres from extras.origin: the pavement trees, the lamps,
#                     and the planted beds behind the buildings. Draped on the ground by lookcity.js. No solid.
# Colours are LP below and nothing else; LP must match TUNE.lookCity.palette (lookcity_checks reads both).
import json
import math
import os
import random
import struct

FLOOR, BAY, PLINTH = 3.5, 3.0, -6.0

LP = {  # the look's palette (TUNE.lookCity.palette): calm walls, the saturated colours are left to him
    "stone": 0xe0d9cb, "stoneDark": 0x9d978f, "coping": 0xd8d1c4, "frame": 0xeee8da, "cream": 0xf0e6cf,
    "roofA": 0x6d7078, "roofB": 0x7a6c63, "roofC": 0x8b8d90, "roofD": 0xa8a297, "roofE": 0xbcab90,
    "roofF": 0x94705e, "roofG": 0xd3d0c8, "roofH": 0x86a37c, "iron": 0x3b4048, "door": 0x4a3b33,
    "wood": 0x9a6f52, "woodDark": 0x6e4d3a, "metal": 0xb8bec4, "metalDark": 0x868d95,
    "glass": 0x7ea3c4, "glassTower": 0x9ccbe8, "shop": 0xb9d6e2, "solar": 0x34507c, "copper": 0x74ad9f,
    "brass": 0xb99658, "leafA": 0x6fae5c, "leafB": 0x5a9c56, "leafC": 0x8fc163, "leafD": 0x4a8a58,
    "blossom": 0xe8b0bb, "trunk": 0x735240, "bed": 0xa89b88, "lawn": 0x7cb562, "lamp": 0x444a52,
    "awnRed": 0xe2574a, "awnGreen": 0x3fae7e, "awnBlue": 0x3f86d6, "awnGold": 0xf5b83a,
    "white": 0xffffff,
}
# kinds (_A.x): what lookcity.js's shader does with a face
WALL, GLASS, SHOP, BAND, LEAF = 0, 1, 2, 3, 4
# detail slots (_A.y): art.js's macro slot whose grain the face takes close up; 255 none
D_BRICK, D_STONE, D_CONC, D_ROOF, D_RIBS, D_NONE = 1, 2, 4, 14, 10, 255


def rgb(name, k=1.0):
    h = LP[name]
    return ((h >> 16 & 255) / 255 * k, (h >> 8 & 255) / 255 * k, (h & 255) / 255 * k)


def sh(c, k):
    return (c[0] * k, c[1] * k, c[2] * k)


def mixc(a, b, t):
    return tuple(a[i] + (b[i] - a[i]) * t for i in range(3))


WHITE = (1.0, 1.0, 1.0)


# ---------------------------------------------------------------------------
class Grp:
    def __init__(self):
        self.key, self.pos, self.col, self.att, self.idx = {}, [], [], [], []

    def vert(self, p, c, tint, kind, det, seed, ncode, q):
        P = (int(round(p[0] * q)), int(round(p[1] * q)), int(round(p[2] * q)))
        C = (min(255, max(0, int(round(c[0] * 255)))), min(255, max(0, int(round(c[1] * 255)))),
             min(255, max(0, int(round(c[2] * 255)))), min(255, max(0, int(round(tint * 255)))))
        A = (kind, det, seed, 0)
        k = (P, C, A, ncode)
        i = self.key.get(k)
        if i is None:
            i = self.key[k] = len(self.pos)
            self.pos.append(P); self.col.append(C); self.att.append(A)
        return i


class LG:
    """Flat faces with colour, tint share, kind, detail slot and seed; a base group and floors to stack."""

    def __init__(self, q=100):
        self.groups, self.rep, self.cur, self.q, self.seed = [Grp()], [None], 0, q, 0
        self.parts, self.base = {"": 0}, 0
        self.gpart, self.pname, self.tank = [""], "", None

    def part(self, name):
        """the faces that follow go in a group of their own: a part two models of a type can share (write_glb
        writes identical groups once), like a row house's side wall"""
        if name not in self.parts:
            self.groups.append(Grp()); self.rep.append(None); self.parts[name] = len(self.groups) - 1
            self.gpart.append(name)
        self.base = self.cur = self.parts[name]
        self.pname = name

    def begin(self, n, dy):
        self.groups.append(Grp()); self.rep.append((n, dy)); self.cur = len(self.groups) - 1
        self.gpart.append(self.pname)

    def end(self):
        self.cur = self.base

    def next_seed(self):
        self.seed = (self.seed + 37) % 239
        return self.seed

    def poly(self, pts, col, normal=None, tint=0.0, kind=WALL, det=D_NONE, seed=0, cols=None):
        a, b, c = pts[0], pts[1], pts[2]
        e1 = [b[i] - a[i] for i in range(3)]
        e2 = [c[i] - a[i] for i in range(3)]
        n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]
        ln = math.sqrt(sum(v * v for v in n)) or 1.0
        n = [v / ln for v in n]
        if normal is not None and sum(n[i] * normal[i] for i in range(3)) < 0:
            pts = pts[::-1]
            cols = cols[::-1] if cols else None
            n = [-v for v in n]
        nc = (int(round(n[0] * 6)), int(round(n[1] * 6)), int(round(n[2] * 6)))
        g = self.groups[self.cur]
        ids = [g.vert(p, cols[i] if cols else col, tint, kind, det, seed, nc, self.q) for i, p in enumerate(pts)]
        for i in range(1, len(ids) - 1):
            if ids[0] != ids[i] and ids[i] != ids[i + 1] and ids[0] != ids[i + 1]:
                g.idx.extend((ids[0], ids[i], ids[i + 1]))

    def tris(self):
        return sum(len(g.idx) // 3 * (self.rep[i][0] if self.rep[i] else 1) for i, g in enumerate(self.groups))

    def unique(self):
        return sum(len(g.idx) // 3 for g in self.groups)


class Fr:
    """A wall's own frame: u along it from its left corner (seen from outside), y up, o out of it."""

    def __init__(self, ax, az, tx, tz):
        self.a, self.t, self.n = (ax, az), (tx, tz), (-tz, tx)

    def p(self, u, y, o=0.0):
        return (self.a[0] + self.t[0] * u + self.n[0] * o, y, self.a[1] + self.t[1] * u + self.n[1] * o)

    def N(self):
        return (self.n[0], 0, self.n[1])

    def T(self, s=1):
        return (self.t[0] * s, 0, self.t[1] * s)


def fq(g, F, u0, u1, y0, y1, o, col, ao=None, **kw):
    """a quad facing out of the wall at offset o; ao(y) shades it up its height"""
    pts = [F.p(u0, y0, o), F.p(u1, y0, o), F.p(u1, y1, o), F.p(u0, y1, o)]
    if ao:
        k0, k1 = ao(y0), ao(y1)
        g.poly(pts, col, F.N(), cols=[sh(col, k0), sh(col, k0), sh(col, k1), sh(col, k1)], **kw)
    else:
        g.poly(pts, col, F.N(), **kw)


def fbox(g, F, u0, u1, y0, y1, o0, o1, col, faces="flrtb", ks=(1.0, 0.86, 1.07, 0.66), ao=None, **kw):
    """a box on the wall: f front, l / r its ends, t top, b underside, k back. ks: front, ends, top, underside"""
    for f in faces:
        if f == "f":
            fq(g, F, u0, u1, y0, y1, o1, sh(col, ks[0]), ao, **kw)
        elif f == "k":
            g.poly([F.p(u0, y0, o0), F.p(u1, y0, o0), F.p(u1, y1, o0), F.p(u0, y1, o0)], sh(col, ks[1]), (-F.n[0], 0, -F.n[1]), **kw)
        elif f in "lr":
            u = u0 if f == "l" else u1
            c = sh(col, ks[1])
            pts = [F.p(u, y0, o0), F.p(u, y0, o1), F.p(u, y1, o1), F.p(u, y1, o0)]
            if ao:
                k0, k1 = ao(y0), ao(y1)
                g.poly(pts, c, F.T(-1 if f == "l" else 1), cols=[sh(c, k0), sh(c, k0), sh(c, k1), sh(c, k1)], **kw)
            else:
                g.poly(pts, c, F.T(-1 if f == "l" else 1), **kw)
        elif f in "tb":
            y = y1 if f == "t" else y0
            g.poly([F.p(u0, y, o0), F.p(u1, y, o0), F.p(u1, y, o1), F.p(u0, y, o1)], sh(col, ks[2] if f == "t" else ks[3]),
                   (0, 1 if f == "t" else -1, 0), **kw)


def frames(w, d):
    """the four walls of a w x d box centred on the origin: (frame, length, role). +z is the street front."""
    x0, x1, z0, z1 = -w / 2, w / 2, -d / 2, d / 2
    return [(Fr(x0, z1, 1, 0), w, "front"), (Fr(x1, z0, -1, 0), w, "back"),
            (Fr(x1, z1, 0, -1), d, "sideR"), (Fr(x0, z0, 0, 1), d, "sideL")]


def box3(g, x0, x1, y0, y1, z0, z1, col, faces="xXzZt", ks=(1.0, 0.86, 1.07, 0.66), grad=None, **kw):
    """an axis box: x X z Z its walls, t top, b underside. grad (k at the foot): the walls shade down to it"""
    ao = (lambda y: grad + (1 - grad) * ((y - y0) / max(1e-6, y1 - y0))) if grad is not None else None
    for f, F, L in (("Z", Fr(x0, z1, 1, 0), x1 - x0), ("z", Fr(x1, z0, -1, 0), x1 - x0),
                    ("X", Fr(x1, z1, 0, -1), z1 - z0), ("x", Fr(x0, z0, 0, 1), z1 - z0)):
        if f in faces:
            fq(g, F, 0, L, y0, y1, 0, sh(col, ks[0] if f in "Zz" else ks[1]), ao, **kw)
    if "t" in faces:
        g.poly([(x0, y1, z0), (x1, y1, z0), (x1, y1, z1), (x0, y1, z1)], sh(col, ks[2]), (0, 1, 0), **kw)
    if "b" in faces:
        g.poly([(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)], sh(col, ks[3]), (0, -1, 0), **kw)


def cyl(g, cx, cz, r0, r1, y0, y1, seg, col, top=None, k=(0.8, 1.1), **kw):
    """a tapered drum, shaded round (darker away from +x+z: the sun's side) so its roundness reads"""
    for i in range(seg):
        a0, a1 = 2 * math.pi * i / seg, 2 * math.pi * (i + 1) / seg
        am = (a0 + a1) / 2
        lit = k[0] + (k[1] - k[0]) * (0.5 + 0.5 * math.cos(am - 0.9))
        p = [(cx + math.cos(a0) * r0, y0, cz + math.sin(a0) * r0), (cx + math.cos(a1) * r0, y0, cz + math.sin(a1) * r0),
             (cx + math.cos(a1) * r1, y1, cz + math.sin(a1) * r1), (cx + math.cos(a0) * r1, y1, cz + math.sin(a0) * r1)]
        if r1 < 0.01:
            p = p[:3]
        g.poly(p, sh(col, lit), (math.cos(am), 0.3, math.sin(am)), **kw)
    if top is not None and r1 > 0.01:
        kt = {k2: v for k2, v in kw.items() if k2 not in ("kind", "seed")}
        g.poly([(cx + math.cos(2 * math.pi * i / seg) * r1, y1, cz + math.sin(2 * math.pi * i / seg) * r1) for i in range(seg)],
               top, (0, 1, 0), **kt)


def blob(g, cx, cy, cz, rx, ry, col, seg=6, kind=LEAF, **kw):
    """a chunky leaf ball: three rings and two caps, lit from above, dark underneath"""
    rings = [(-0.9, 0.45), (-0.05, 1.0), (0.85, 0.5)]
    prev = None
    for j, (h, rr) in enumerate(rings):
        cur = [(cx + math.cos(2 * math.pi * (i + 0.5 * (j % 2)) / seg) * rx * rr, cy + h * ry,
                cz + math.sin(2 * math.pi * (i + 0.5 * (j % 2)) / seg) * rx * rr) for i in range(seg)]
        if prev:
            kq = 0.5 + 0.3 * j
            for i in range(seg):
                a, b = prev[i], prev[(i + 1) % seg]
                c, d = cur[i], cur[(i + 1) % seg]
                am = 2 * math.pi * (i + 0.5) / seg
                lit = kq * (0.9 + 0.14 * math.cos(am - 0.9))
                g.poly([a, b, d, c], sh(col, lit), (math.cos(am), 0.2, math.sin(am)), kind=kind, **kw)
        prev = cur
    g.poly(prev, sh(col, 1.2), (0, 1, 0), kind=kind, **kw)
    h, rr = rings[0]
    g.poly([(cx + math.cos(2 * math.pi * i / seg) * rx * rr, cy + h * ry, cz + math.sin(2 * math.pi * i / seg) * rx * rr) for i in range(seg)],
           sh(col, 0.5), (0, -1, 0), kind=kind, **kw)


# ---------------------------------------------------------------------------
# THE WALLS. Each style draws one face of one tier: floor 0 of the tier in the base group, shaded toward its foot
# (the ground, or the roof it stands on), and one more floor to be stacked for the rest.
def ao_foot(y0, depth=3.0, k=0.72):
    return lambda y: k + (1 - k) * min(1.0, max(0.0, (y - y0) / depth))


def style_punched(g, F, L, y, role, S, ao):
    """brick with punched windows: the wall is the piers and spandrels, the panes sit back in it"""
    tall = S.get("tall")
    if S.get("flat") or (role == "back" and not tall):
        return style_flat(g, F, L, y, role, S, ao)
    if role[:4] == "side" and not tall and role[4] not in S.get("open", "LR"):
        # a party wall: the next house in the row stands against it; where it shows over a lower one it is bare brick
        return fq(g, F, 0, L, y, y + FLOOR, 0, sh(WHITE, 0.93), ao, tint=1.0, det=S["det"])
    nb = max(1, int(round(L / BAY)))
    bw = L / nb
    WW, D = S.get("ww", 1.4), 0.3
    wall = dict(tint=1.0, det=S["det"])
    cols = [True] * nb
    fr = role == "front" or tall            # the framed window, its sill and lintel: every wall a street can see
    ys, yh = y + 0.95, y + 2.9
    u = 0.0
    for i in range(nb):
        if not cols[i]:
            continue
        w0 = i * bw + (bw - WW) / 2
        w1 = w0 + WW
        fq(g, F, u, w0, y, y + FLOOR, 0, WHITE, ao, **wall)               # the pier
        fq(g, F, w0, w1, y, ys, 0, WHITE, ao, **wall)                     # under the window
        if fr:
            fq(g, F, w0, w1, yh + 0.32, y + FLOOR, 0, WHITE, ao, **wall)
            fq(g, F, w0 - 0.1, w1 + 0.1, yh, yh + 0.32, 0.04, rgb("stone"), tint=0.25)     # the lintel
            fbox(g, F, w0 - 0.14, w1 + 0.14, ys - 0.16, ys, -D, 0.16, rgb("stone"), "ft", tint=0.25)  # the sill
        else:
            fq(g, F, w0, w1, yh, y + FLOOR, 0, WHITE, ao, **wall)
            g.poly([F.p(w0, ys, -D), F.p(w1, ys, -D), F.p(w1, ys, 0), F.p(w0, ys, 0)], sh(WHITE, 0.95), (0, 1, 0), **wall)
        jc = sh(WHITE, 0.74)
        g.poly([F.p(w0, ys, -D), F.p(w0, ys, 0), F.p(w0, yh, 0), F.p(w0, yh, -D)], jc, F.T(1), **wall)
        g.poly([F.p(w1, ys, -D), F.p(w1, ys, 0), F.p(w1, yh, 0), F.p(w1, yh, -D)], jc, F.T(-1), **wall)
        sd = g.next_seed()
        if fr:
            fq(g, F, w0, w1, ys, yh + 0.55, -D, rgb("frame", 0.92), tint=0.1)   # the sash frame, the glass in it
            ym = (ys + yh) / 2
            if S.get("sash", True):
                fq(g, F, w0 + 0.1, w1 - 0.1, ys + 0.1, ym - 0.04, -D + 0.04, rgb("glass"), kind=GLASS, seed=sd)
                fq(g, F, w0 + 0.1, w1 - 0.1, ym + 0.04, yh - 0.08, -D + 0.04, rgb("glass"), kind=GLASS, seed=sd)
            else:
                fq(g, F, w0 + 0.1, w1 - 0.1, ys + 0.1, yh - 0.08, -D + 0.04, rgb("glass"), kind=GLASS, seed=sd)
        else:
            fq(g, F, w0, w1, ys, yh + 0.55, -D, rgb("glass"), kind=GLASS, seed=sd)
        u = w1
    fq(g, F, u, L, y, y + FLOOR, 0, WHITE, ao, **wall)


def band(g, F, L, ya, yb, o, style, col=None, tint=0.0):
    """a strip of glazing the shader cuts into bays (lookcity.js): 2 triangles, a window in every bay"""
    nb = max(1, int(round(L / BAY)))
    fq(g, F, 0, L, ya, yb, o, col or rgb("glass"), tint=tint, kind=BAND, seed=BAND_CODE[style] + (nb % 2))


def style_piers(g, F, L, y, role, S, ao):
    """stone piers the height of the tier (drawn by the tier); between them a spandrel and a tall window a floor"""
    fbox(g, F, 0, L, y, y + 1.4, 0, 0.12, S["spandrel"], "ft", tint=S.get("span_tint", 0.5), det=S["det"])
    band(g, F, L, y + 1.4, y + FLOOR, 0, "open")


def piers_of(g, F, L, y0, y1, S, foot):
    nb = max(1, int(round(L / BAY)))
    bw = L / nb
    pw = S.get("pier", 1.05)
    ao = ao_foot(foot)
    for i in range(nb + 1):
        u0, u1 = max(0.0, i * bw - pw / 2), min(L, i * bw + pw / 2)
        faces = "f" + ("l" if i > 0 else "") + ("r" if i < nb else "")
        for (a, b) in ((y0, min(y1, foot + 3.0)), (min(y1, foot + 3.0), y1)):
            if b > a + 0.01:
                fbox(g, F, u0, u1, a, b, 0, 0.32, WHITE, faces, ao=ao, tint=1.0, det=S["det"])


def style_curtain(g, F, L, y, role, S, ao):
    """a glass curtain wall: glass from floor to floor, a fin at every floor (the mullions are the tier's)"""
    band(g, F, L, y + 0.3, y + FLOOR - 0.3, 0, "open", rgb("glassTower"), 0.55)
    fbox(g, F, 0, L, y - 0.3, y + 0.3, 0, 0.16, S["spandrel"], "ftb", tint=S.get("span_tint", 0.35))


def mullions_of(g, F, L, y0, y1, S):
    nb = max(1, int(round(L / BAY)))
    bw = L / nb
    for i in range(nb + 1):
        u0, u1 = max(0.0, i * bw - 0.12), min(L, i * bw + 0.12)
        fbox(g, F, u0, u1, y0, y1, 0, 0.3, S["spandrel"], "f" + ("l" if i > 0 else "") + ("r" if i < nb else ""),
             tint=S.get("span_tint", 0.35))


def style_ribbon(g, F, L, y, role, S, ao):
    """ribbon windows: a pale band proud of a strip of glass, floor after floor"""
    fbox(g, F, 0, L, y, y + 1.7, 0, 0.3, WHITE, "ftb", ao=ao, tint=1.0, det=S["det"])
    band(g, F, L, y + 1.7, y + FLOOR, 0, "ribbon")


def style_flat(g, F, L, y, role, S, ao):
    """a back wall, over the yards: the wall and a band of windows the shader cuts (no depth: nobody drives there)"""
    fq(g, F, 0, L, y, y + 0.95, 0, WHITE, ao, tint=1.0, det=S["det"])
    band(g, F, L, y + 0.95, y + 2.9, 0, "punched")
    fq(g, F, 0, L, y + 2.9, y + FLOOR, 0, WHITE, None, tint=1.0, det=S["det"])


STYLES = {"punched": style_punched, "piers": style_piers, "curtain": style_curtain, "ribbon": style_ribbon}
# the LOD1 band's code (the shader's window grid): style, then whether the bays' lines fall on the wall's middle
BAND_CODE = {"punched": 240, "piers": 242, "curtain": 244, "ribbon": 246, "open": 248}


def awning(g, F, u0, u1, y, col, rnd, stripes=True):
    """a sloped awning with a valance, striped; drawn on both sides (he drives under it)"""
    o0, o1, yd = 0.1, 1.35, 0.55
    n = max(2, int(round((u1 - u0) / 0.6)))
    for i in range(n):
        a, b = u0 + (u1 - u0) * i / n, u0 + (u1 - u0) * (i + 1) / n
        c = col if (i % 2 == 0 or not stripes) else rgb("cream")
        g.poly([F.p(a, y, o0), F.p(b, y, o0), F.p(b, y - yd, o1), F.p(a, y - yd, o1)], sh(c, 1.05), (F.n[0], 1, F.n[1]))
        fq(g, F, a, b, y - yd - 0.28, y - yd, o1, sh(c, 0.9))
    g.poly([F.p(u0, y, o0), F.p(u1, y, o0), F.p(u1, y - yd, o1), F.p(u0, y - yd, o1)], sh(col, 0.5), (-F.n[0], -1, -F.n[1]))
    for u, s in ((u0, -1), (u1, 1)):
        g.poly([F.p(u, y, o0), F.p(u, y - yd, o1), F.p(u, y - yd - 0.28, o1), F.p(u, y - 0.28, o0)], sh(col, 0.8), F.T(s))


AWN = ["awnRed", "awnGreen", "awnBlue", "awnGold"]


def shopfront(g, F, L, S, rnd):
    """street level on the street front: a stone base, shop windows between pilasters, a fascia, awnings, a door"""
    nb = max(1, int(round(L / BAY)))
    bw = L / nb
    ao = ao_foot(0.0, 2.2, 0.66)
    wall = dict(tint=1.0, det=S["det"])
    door = rnd.randrange(nb)
    acol = rgb(rnd.choice(AWN))
    fq(g, F, 0, L, 3.0, FLOOR, 0, WHITE, None, **wall)
    fbox(g, F, 0, L, 2.72, 3.0, 0, 0.1, S.get("fascia", rgb("stoneDark")), "ftb", tint=0.2)
    u = 0.0
    for i in range(nb):
        p0, p1 = i * bw + 0.3, (i + 1) * bw - 0.3
        fq(g, F, u, p0, 0, 2.72, 0, WHITE, ao, **wall)          # the pilaster
        u = p1
        jc = sh(WHITE, 0.7)
        g.poly([F.p(p0, 0, -0.3), F.p(p0, 0, 0), F.p(p0, 2.72, 0), F.p(p0, 2.72, -0.3)], jc, F.T(1), **wall)
        g.poly([F.p(p1, 0, -0.3), F.p(p1, 0, 0), F.p(p1, 2.72, 0), F.p(p1, 2.72, -0.3)], jc, F.T(-1), **wall)
        g.poly([F.p(p0, 2.72, -0.3), F.p(p1, 2.72, -0.3), F.p(p1, 2.72, 0), F.p(p0, 2.72, 0)], sh(WHITE, 0.6), (0, -1, 0), **wall)
        if i == door:
            fq(g, F, p0, p1, 0, 2.72, -0.3, rgb("frame", 0.8), ao, tint=0.2)
            fq(g, F, p0 + 0.45, p1 - 0.45, 0.05, 2.3, -0.27, rgb("door"), ao)
            fq(g, F, p0 + 0.45, p1 - 0.45, 2.36, 2.66, -0.27, rgb("glass"), kind=SHOP, seed=g.next_seed())
            fbox(g, F, p0 + 0.2, p1 - 0.2, 0, 0.18, -0.3, 0.5, rgb("stone", 0.9), "ftlr", ao=ao)   # the step
        else:
            fbox(g, F, p0, p1, 0, 0.55, -0.3, 0.06, rgb("stoneDark"), "ft", ao=ao, tint=0.15)
            fq(g, F, p0, p1, 0.55, 2.72, -0.3, rgb("frame", 0.75), tint=0.1)
            fq(g, F, p0 + 0.1, p1 - 0.1, 0.62, 2.62, -0.26, rgb("shop"), kind=SHOP, seed=g.next_seed())
            if rnd.random() < S.get("awn_p", 0.85):
                awning(g, F, p0 - 0.15, p1 + 0.15, 2.95, acol, rnd)
    fq(g, F, u, L, 0, 2.72, 0, WHITE, ao, **wall)


def lobby(g, F, L, S, rnd, h=FLOOR):
    """a tower's street level: tall glass between the piers and a canopy on two posts over the door"""
    nb = max(1, int(round(L / BAY)))
    bw = L / nb
    ao = ao_foot(0.0, 2.4, 0.6)
    fq(g, F, 0, L, 0, h, -0.02, WHITE, ao, tint=1.0, det=S["det"])
    for i in range(nb):
        fq(g, F, i * bw + 0.3, (i + 1) * bw - 0.3, 0.45, h, 0, rgb("shop"), ao, kind=SHOP, seed=g.next_seed())
        fbox(g, F, i * bw + 0.3, (i + 1) * bw - 0.3, 0, 0.45, 0, 0.1, rgb("stoneDark"), "ft", ao=ao, tint=0.2)
    c = L / 2
    fbox(g, F, c - 3.6, c + 3.6, 3.0, 3.3, 0.3, 2.6, S.get("canopy", rgb("iron")), "flrtb")
    fbox(g, F, c - 3.6, c + 3.6, 3.3, 3.42, 0.3, 2.6, rgb("brass"), "flr")
    for u in (c - 3.3, c + 3.3):
        fbox(g, F, u - 0.12, u + 0.12, 0, 3.0, 2.2, 2.44, rgb("brass", 0.9), "flrk", ao=ao)
    fq(g, F, c - 1.2, c + 1.2, 0.05, 2.6, 0.04, rgb("door"), ao)
    fq(g, F, c - 1.0, c - 0.08, 0.3, 2.4, 0.07, rgb("shop"), kind=SHOP, seed=g.next_seed())
    fq(g, F, c + 0.08, c + 1.0, 0.3, 2.4, 0.07, rgb("shop"), kind=SHOP, seed=g.next_seed())


def fire_escape(g, F, u0, u1, floors):
    """the iron stairs down a walk-up's front: a landing and a rail at every floor, a ladder between"""
    c, o1 = rgb("iron"), 1.05
    g.begin(floors - 1, FLOOR)
    y = FLOOR + 0.75
    fbox(g, F, u0, u1, y - 0.1, y, 0, o1, c, "flrtb")
    for yy in (y + 0.5, y + 0.95):
        fbox(g, F, u0, u1, yy, yy + 0.09, o1 - 0.08, o1, c, "ftbk")
        for u in (u0, u1 - 0.08):
            fbox(g, F, u, u + 0.08, yy, yy + 0.09, 0, o1, c, "lrtb")
    for u in (u0, (u0 + u1) / 2, u1 - 0.08):
        fbox(g, F, u, u + 0.08, y, y + 0.95, o1 - 0.08, o1, c, "flrk")
    g.end()
    if floors > 2:
        g.begin(floors - 2, FLOOR)
        ua, ub = u0 + 0.5, u1 - 0.5
        for o in (0.25, 0.75):                       # the stair, a slanted plank seen from both sides
            p = [F.p(ua, y, o), F.p(ub, y + FLOOR - 0.1, o), F.p(ub, y + FLOOR + 0.2, o), F.p(ua, y + 0.3, o)]
            g.poly(p, c, F.N())
            g.poly(p[::-1], sh(c, 0.8), (-F.n[0], 0, -F.n[1]))
        g.end()
    fbox(g, F, u0 + 0.3, u0 + 0.75, 2.6, FLOOR + 0.65, o1 - 0.5, o1 - 0.42, c, "fklr")    # the drop ladder


# ---------------------------------------------------------------------------
# THE ROOFS
def roof_deck(g, x0, z0, x1, z1, y, col, edge=1.6, k=0.7):
    """a dark deck, shaded toward the parapet all round"""
    e = min(edge, (x1 - x0) / 3, (z1 - z0) / 3)
    xi0, xi1, zi0, zi1 = x0 + e, x1 - e, z0 + e, z1 - e
    kw = dict(tint=0.12, det=D_ROOF)
    d = sh(col, k)
    g.poly([(xi0, y, zi0), (xi1, y, zi0), (xi1, y, zi1), (xi0, y, zi1)], col, (0, 1, 0), **kw)
    for a, b, c2, d2 in (((x0, z0), (x1, z0), (xi1, zi0), (xi0, zi0)), ((x1, z0), (x1, z1), (xi1, zi1), (xi1, zi0)),
                         ((x1, z1), (x0, z1), (xi0, zi1), (xi1, zi1)), ((x0, z1), (x0, z0), (xi0, zi0), (xi0, zi1))):
        g.poly([(a[0], y, a[1]), (b[0], y, b[1]), (c2[0], y, c2[1]), (d2[0], y, d2[1])], col, (0, 1, 0),
               cols=[d, d, col, col], **kw)


def parapet(g, w, d, y, det, h=1.0, t=0.45, cap="coping", wall_tint=1.0):
    """the wall carried up past the roof, a pale coping on it"""
    x0, x1, z0, z1 = -w / 2, w / 2, -d / 2, d / 2
    for F, L, _ in frames(w, d):
        fq(g, F, 0, L, y, y + h, 0, WHITE, tint=wall_tint, det=det)
        g.poly([F.p(t, y, -t), F.p(L - t, y, -t), F.p(L - t, y + h, -t), F.p(t, y + h, -t)], sh(WHITE, 0.72),
               (-F.n[0], 0, -F.n[1]), tint=wall_tint, det=det)
        fbox(g, F, -0.0, L, y + h, y + h + 0.2, -t - 0.06, 0.1, rgb(cap), "ftbk", tint=0.2)


def cornice(g, w, d, y, S, big=False):
    """a ledge round the top of a tier: it catches the light, and throws a dark line under itself"""
    col = S.get("cornice", rgb("stone"))
    ct = S.get("cornice_tint", 0.3)
    for F, L, role in frames(w, d):
        out = 0.75 if (big and role == "front") else 0.4
        fbox(g, F, -out, L + out, y - 0.55, y + 0.15, 0, out, col, "ftb", tint=ct)
        fbox(g, F, -0.2, L + 0.2, y - 1.0, y - 0.55, 0, 0.2, sh(col, 0.9), "fb", tint=ct)
        if big and role == "front":
            nb = max(1, int(round(L / BAY)))
            back = g.pname
            g.part("small" if back == "roof" else back)
            for i in range(nb + 1):                    # the brackets under a walk-up's cornice
                u = min(L - 0.18, max(0.18, i * L / nb))
                fbox(g, F, u - 0.18, u + 0.18, y - 1.25, y - 0.55, 0.2, 0.6, sh(col, 0.82), "flrb", tint=ct)
            g.part(back)


def water_tower(g, cx, cz, y, rnd):
    h, r = 2.6 + rnd.random() * 0.8, 1.9 + rnd.random() * 0.4
    for dx, dz in ((-1, -1), (1, -1), (-1, 1), (1, 1)):
        box3(g, cx + dx * r * 0.62 - 0.13, cx + dx * r * 0.62 + 0.13, y, y + h, cz + dz * r * 0.62 - 0.13, cz + dz * r * 0.62 + 0.13,
             rgb("iron"), "xXzZ", grad=0.6)
    box3(g, cx - r * 0.8, cx + r * 0.8, y + h - 0.15, y + h + 0.12, cz - r * 0.8, cz + r * 0.8, rgb("iron"), "xXzZtb")
    wood, y0 = rgb("wood"), y + h + 0.12
    bh = 3.3
    for a, b, c in ((0, 0.42, wood), (0.42, 0.5, rgb("iron")), (0.5, 0.9, sh(wood, 1.06)), (0.9, 1.0, rgb("iron"))):
        cyl(g, cx, cz, r, r, y0 + bh * a, y0 + bh * b, 10, c)
    cyl(g, cx, cz, r + 0.25, 0.0, y0 + bh, y0 + bh + 1.5, 10, rgb("roofB", 1.15), k=(0.75, 1.25))
    cyl(g, cx, cz, r + 0.25, r + 0.25, y0 + bh - 0.12, y0 + bh, 10, rgb("woodDark"))


def stair_hut(g, cx, cz, y, rnd, S):
    w, d, h = 3.2, 4.4, 2.9
    x0, x1, z0, z1 = cx - w / 2, cx + w / 2, cz - d / 2, cz + d / 2
    box3(g, x0, x1, y, y + h, z0, z1, WHITE, "xXzZ", grad=0.62, tint=0.85, det=S["det"])
    box3(g, x0 - 0.15, x1 + 0.15, y + h, y + h + 0.22, z0 - 0.15, z1 + 0.15, rgb("coping"), "xXzZtb", tint=0.2)
    F = Fr(x0, z1, 1, 0)
    fq(g, F, w / 2 - 0.5, w / 2 + 0.5, 0.0 + y, y + 2.1, 0.03, rgb("door"))
    fq(g, F, w / 2 - 0.62, w / 2 + 0.62, y + 2.1, y + 2.25, 0.04, rgb("frame", 0.9))


def ac_unit(g, cx, cz, y, rnd):
    w, d, h = rnd.choice([(2.2, 1.6, 1.3), (3.0, 2.0, 1.6), (4.2, 2.4, 1.9)])
    if rnd.random() < 0.5:
        w, d = d, w
    x0, x1, z0, z1 = cx - w / 2, cx + w / 2, cz - d / 2, cz + d / 2
    box3(g, x0, x1, y + 0.25, y + h, z0, z1, rgb("metal"), "xXzZt", grad=0.7)
    box3(g, x0 + 0.1, x1 - 0.1, y, y + 0.25, z0 + 0.1, z1 - 0.1, rgb("iron"), "xXzZ")
    m = min(w, d) * 0.36
    for k in range(2 if max(w, d) > 2.8 else 1):
        ox = (k - 0.5) * (max(w, d) * 0.46) if max(w, d) > 2.8 else 0
        fx, fz = (cx + ox, cz) if w >= d else (cx, cz + ox)
        cyl(g, fx, fz, m, m, y + h, y + h + 0.12, 8, rgb("metalDark"), top=rgb("iron", 1.1))
    return max(w, d)


def vent(g, cx, cz, y, rnd):
    r, h = 0.28 + rnd.random() * 0.15, 0.9 + rnd.random() * 0.9
    cyl(g, cx, cz, r, r, y, y + h, 6, rgb("metal"))
    cyl(g, cx, cz, r * 1.7, r * 1.7, y + h, y + h + 0.25, 6, rgb("metalDark"), top=rgb("metal"))


def skylight(g, cx, cz, y, rnd):
    w, d = 2.6, 4.0
    x0, x1, z0, z1 = cx - w / 2, cx + w / 2, cz - d / 2, cz + d / 2
    box3(g, x0, x1, y, y + 0.4, z0, z1, rgb("coping"), "xXzZ", grad=0.7)
    for (xa, xb, n) in ((x0, cx, (-0.6, 1, 0)), (cx, x1, (0.6, 1, 0))):
        ya, yb = (y + 0.4, y + 1.1) if xa == x0 else (y + 1.1, y + 0.4)
        g.poly([(xa, ya, z0), (xb, yb, z0), (xb, yb, z1), (xa, ya, z1)], rgb("glassTower"), n, kind=GLASS, seed=g.next_seed())
    for z, n in ((z0, (0, 0, -1)), (z1, (0, 0, 1))):
        g.poly([(x0, y + 0.4, z), (x1, y + 0.4, z), (cx, y + 1.1, z)], rgb("frame", 0.85), n)


def planter(g, cx, cz, y, rnd, w=3.4, d=1.5):
    if rnd.random() < 0.5:
        w, d = d, w
    x0, x1, z0, z1 = cx - w / 2, cx + w / 2, cz - d / 2, cz + d / 2
    box3(g, x0, x1, y, y + 0.6, z0, z1, rgb("wood"), "xXzZ", grad=0.7)
    g.poly([(x0, y + 0.55, z0), (x1, y + 0.55, z0), (x1, y + 0.55, z1), (x0, y + 0.55, z1)], rgb("leafD", 0.8), (0, 1, 0))
    n = 2 if max(w, d) > 2 else 1
    for k in range(n):
        t = (k + 0.5) / n - 0.5
        bx, bz = (cx + t * w * 0.9, cz) if w >= d else (cx, cz + t * d * 0.9)
        blob(g, bx, y + 1.05, bz, 0.8, 0.62, rgb(rnd.choice(["leafA", "leafB", "leafC"])), seg=5, kind=WALL)


def solar(g, cx, cz, y, rnd, rows=2, cols=3):
    for r in range(rows):
        for c in range(cols):
            x0 = cx + (c - cols / 2) * 1.9
            z0 = cz + (r - rows / 2) * 2.3
            g.poly([(x0, y + 0.35, z0 + 1.7), (x0 + 1.7, y + 0.35, z0 + 1.7), (x0 + 1.7, y + 1.15, z0), (x0, y + 1.15, z0)],
                   rgb("solar"), (0, 1, 0.5), kind=GLASS, seed=250)
            g.poly([(x0, y, z0), (x0 + 1.7, y, z0), (x0 + 1.7, y + 1.15, z0), (x0, y + 1.15, z0)], rgb("metalDark", 0.8), (0, 0, -1))


def mech_box(g, cx, cz, w, d, h, y, rnd):
    """a tower's plant room: a louvred box with a cap"""
    x0, x1, z0, z1 = cx - w / 2, cx + w / 2, cz - d / 2, cz + d / 2
    n = 4
    for k in range(n):
        ya, yb = y + h * k / n, y + h * (k + 1) / n
        box3(g, x0, x1, ya, yb, z0, z1, rgb("metal" if k % 2 else "metalDark"), "xXzZ", grad=0.8 if k == 0 else None)
    box3(g, x0 - 0.2, x1 + 0.2, y + h, y + h + 0.25, z0 - 0.2, z1 + 0.2, rgb("coping"), "xXzZtb")


def clutter(g, rnd, w, d, y, S, keep=None, tank=False, tower=False, reserve=None):
    """fill a w x d roof (less the `keep` rectangle in its middle: the tier or crown that stands on it)"""
    placed = [(reserve[0], reserve[1], 5.2, 5.2)] if reserve else []
    kx, kz = (keep[0] / 2 + 0.6, keep[1] / 2 + 0.6) if keep else (0, 0)

    def spot(fw, fd, tries=30):
        for _ in range(tries):
            x = (rnd.random() - 0.5) * (w - fw - 2.2)
            z = (rnd.random() - 0.5) * (d - fd - 2.2)
            if w - fw - 2.2 < 0 or d - fd - 2.2 < 0:
                return None
            if keep and abs(x) < kx + fw / 2 and abs(z) < kz + fd / 2:
                continue
            if any(abs(x - p[0]) < (fw + p[2]) / 2 + 0.5 and abs(z - p[1]) < (fd + p[3]) / 2 + 0.5 for p in placed):
                continue
            placed.append((x, z, fw, fd))
            return x, z
        return None

    area = w * d - (keep[0] * keep[1] if keep else 0)
    if tank:
        s = spot(5, 5)
        if s:
            water_tower(g, s[0], s[1], y, rnd)
    if not tower or not keep:
        s = spot(3.6, 4.8)
        if s:
            stair_hut(g, s[0], s[1], y, rnd, S)
    if tower and not keep:
        s = spot(9, 7)
        if s:
            mech_box(g, s[0], s[1], 8, 6, 3.2, y, rnd)
    todo = []
    todo += ["ac"] * (1 + int(area / 160))
    todo += ["vent"] * (2 + int(area / 220))
    if not tower:
        todo += rnd.choice([["sky"], ["plant", "plant"], ["solar"], ["plant", "sky"], ["plant", "plant", "plant"]])
    else:
        todo += rnd.choice([["solar", "solar"], ["ac", "ac"], ["plant", "plant"]])
    back = g.pname
    for t in todo:
        g.part("small" if (t == "vent" and back == "roof") else back)
        if t == "ac":
            s = spot(4.4, 4.4)
            if s:
                ac_unit(g, s[0], s[1], y, rnd)
        elif t == "vent":
            s = spot(1.2, 1.2)
            if s:
                vent(g, s[0], s[1], y, rnd)
        elif t == "sky":
            s = spot(3, 4.4)
            if s:
                skylight(g, s[0], s[1], y, rnd)
        elif t == "plant":
            s = spot(3.8, 3.8)
            if s:
                planter(g, s[0], s[1], y, rnd)
        elif t == "solar":
            s = spot(6.2, 5.2)
            if s:
                solar(g, s[0], s[1], y, rnd)
    g.part(back)


# ---------------------------------------------------------------------------
# THE CROWNS: inside the solids the layout already registers for them (build_city.py `crowns`)
def crown_spire(g, y, S):
    box3(g, -4.5, 4.5, y, y + 7, -4.5, 4.5, WHITE, "xXzZt", grad=0.7, tint=1.0, det=S["det"])
    for F, L, _ in frames(9, 9):
        for i in range(3):
            fq(g, F, 0.9 + i * 2.6, 2.9 + i * 2.6, y + 1.2, y + 6.0, 0.03, rgb("glass"), kind=GLASS, seed=g.next_seed())
    box3(g, -4.9, 4.9, y + 6.6, y + 7.2, -4.9, 4.9, rgb("stone"), "xXzZtb", tint=0.3)
    box3(g, -3, 3, y + 7.2, y + 12, -3, 3, WHITE, "xXzZt", grad=0.75, tint=1.0, det=S["det"])
    box3(g, -3.3, 3.3, y + 11.5, y + 12.1, -3.3, 3.3, rgb("stone"), "xXzZtb", tint=0.3)
    cyl(g, 0, 0, 2.4, 1.0, y + 12.1, y + 16, 8, rgb("copper"))
    cyl(g, 0, 0, 1.0, 0.12, y + 16, y + 30, 6, rgb("copper", 1.08))


def crown_mast(g, y, w, d, S):
    mech_box(g, 0, 0, w * 0.5, d * 0.5, 4.75, y, None)
    cyl(g, 0, 0, 0.42, 0.3, y + 5, y + 16, 5, rgb("metal"))
    cyl(g, 0, 0, 0.9, 0.9, y + 12, y + 12.4, 6, rgb("awnRed", 0.9), top=rgb("awnRed"))
    cyl(g, 0, 0, 0.22, 0.08, y + 16, y + 23, 4, rgb("metal", 1.05))


def crown_slope(g, y, w, d, S):
    """a glass cap: a stepped-back storey, then a slanted lantern"""
    a, b = 0.35, 0.2
    box3(g, -w * a, w * a, y, y + 4, -d * a, d * a, rgb("glassTower"), "xXzZ", grad=0.8, tint=0.55, kind=GLASS, seed=g.next_seed())
    box3(g, -w * a - 0.25, w * a + 0.25, y + 3.7, y + 4.1, -d * a - 0.25, d * a + 0.25, S["spandrel"], "xXzZtb", tint=0.35)
    x0, x1, z0, z1 = -w * b, w * b, -d * b, d * b
    box3(g, x0, x1, y + 4.1, y + 6, z0, z1, rgb("glassTower"), "xXzZ", tint=0.55, kind=GLASS, seed=g.next_seed())
    g.poly([(x0, y + 6, z1), (x1, y + 6, z1), (x1, y + 8, z0), (x0, y + 8, z0)], rgb("glassTower", 1.1), (0, 1, 0.3), tint=0.55, kind=GLASS, seed=g.next_seed())
    g.poly([(x0, y + 6, z0), (x1, y + 6, z0), (x1, y + 8, z0), (x0, y + 8, z0)], S["spandrel"], (0, 0, -1), tint=0.35)
    for x, n in ((x0, -1), (x1, 1)):
        g.poly([(x, y + 6, z0), (x, y + 6, z1), (x, y + 8, z0)], S["spandrel"], (n, 0, 0), tint=0.35)


# ---------------------------------------------------------------------------
# A TYPE
ROOFS = ["roofA", "roofB", "roofC", "roofD", "roofE", "roofF", "roofG", "roofH", "roofD", "roofC"]


def style_of(spec, rnd):
    wall, name = spec["wall"], spec["name"]
    if wall == "brick" and name.startswith("loft"):
        S = {"style": "piers", "det": D_BRICK, "spandrel": rgb(rnd.choice(["stoneDark", "stone", "copper", "brass"])), "span_tint": 0.3,
             "cornice": rgb(rnd.choice(["stone", "cream"])), "cornice_tint": 0.15, "roof": rgb(rnd.choice(ROOFS)), "pier": 1.1, "shop": True}
    elif wall == "brick":
        S = {"style": "punched", "sash": spec["tiers"][0][2] < 8, "det": D_BRICK,
             "cornice": rgb(rnd.choice(["stone", "cream", "copper", "stoneDark", "cream"])),
             "cornice_tint": 0.15, "roof": rgb(rnd.choice(ROOFS)), "ww": rnd.choice([1.3, 1.45, 1.6])}
    elif wall == "glass":
        S = {"style": "curtain", "det": D_NONE, "spandrel": rgb(rnd.choice(["frame", "stone", "metal"])), "span_tint": 0.6,
             "roof": rgb(rnd.choice(["roofC", "roofD", "roofG"])), "cornice": rgb("metal"), "cornice_tint": 0.3}
    else:
        ribbon = name.startswith("slab") or name.startswith("office")
        S = {"style": "ribbon" if ribbon else "piers", "det": D_STONE,
             "spandrel": rgb(rnd.choice(["stoneDark", "copper", "brass", "stone"]), 0.95), "span_tint": 0.4,
             "roof": rgb(rnd.choice(ROOFS)), "cornice": rgb("stone"), "cornice_tint": 0.45}
    return S


REAL = 5        # a tall brick building's floors worked as geometry on every wall; above them the shader's grid


def tiered_look(spec, vi, open_="LR"):
    """spec: build_city.py's recipe for a type (its tiers [(w, d, floors)], wall, crown, tank ...)"""
    rnd = random.Random(f"{spec['name']}/{vi}")
    g = LG()
    S = style_of(spec, rnd)
    S["open"] = open_
    S["tall"] = spec["tiers"][0][2] > 10
    S0 = style_of(spec, random.Random(f"{spec['name']}/0"))      # the type's own colours: its roof's, in every model
    rowh = is_row(spec)
    tiers = spec["tiers"]
    low = len(tiers) == 1 and tiers[0][2] <= 10 and spec["wall"] == "brick"      # a walk-up, a tenement
    y = 0.0
    for ti, (w, d, fl) in enumerate(tiers):
        St = dict(S)
        if ti == 0 and spec.get("base_wall") and spec["base_wall"] != spec["wall"] and len(tiers) > 1:
            St.update({"style": "piers", "det": D_STONE, "spandrel": rgb("stoneDark"), "span_tint": 0.5})
        fn = STYLES[St["style"]]
        y1 = y + fl * FLOOR
        shop_ok = St["style"] == "punched" or bool(St.get("shop"))
        for F, L, role in frames(w, d):
            # each wall its own part, its own run of window seeds and its own dice, so a wall is the same bytes in every model
            g.part(role if role[:4] == "side" else "")
            g.seed = {"front": 0, "back": 60, "sideR": 120, "sideL": 180}[role] + ti * 13
            wr = random.Random(f"{spec['name']}/{vi}/{ti}/{role}")
            if ti == 0:
                fq(g, F, 0, L, PLINTH, 0, 0, rgb("stoneDark", 0.6), tint=0.3)        # down into the ground
            first = y
            # street level: the front, and every other wall a street can see (a tall building's, a row's open end)
            street = ti == 0 and (role == "front" or (shop_ok and (S["tall"] or (role[:4] == "side" and (not rowh or role[4] in open_)))))
            high = St["style"] == "punched" and S["tall"]
            flat = lambda yy: dict(St, flat=True) if (high and yy >= REAL * FLOOR - 0.01) else St
            if street:
                if shop_ok:
                    shopfront(g, F, L, St, wr)
                else:
                    if St["style"] == "piers":
                        piers_of(g, F, L, 0, FLOOR, St, 0)
                    lobby(g, F, L, St, rnd)
                    if St["style"] == "curtain":
                        fbox(g, F, 0, L, FLOOR - 0.3, FLOOR + 0.3, 0, 0.3, St["spandrel"], "ftb", tint=St.get("span_tint", 0.35))
                first = y + FLOOR
            elif St["style"] != "curtain":
                fn(g, F, L, y, role, flat(y), ao_foot(y))                              # the tier's first floor, its foot shaded
                first = y + FLOOR
            if St["style"] == "piers":
                piers_of(g, F, L, FLOOR if street else y, y1, St, y)
            if St["style"] == "curtain":
                mullions_of(g, F, L, first, y1, St)
            n = int(round((y1 - first) / FLOOR))
            if n > 0:
                nr = max(0, min(n, int(round((REAL * FLOOR - first) / FLOOR)))) if high else n
                if nr > 0:
                    g.begin(nr, FLOOR)
                    fn(g, F, L, first, role, St, None)
                    g.end()
                if n - nr > 0:
                    g.begin(n - nr, FLOOR)
                    fn(g, F, L, first + nr * FLOOR, role, dict(St, flat=True), None)
                    g.end()
            if ti == 0 and not street and St["style"] in ("punched", "ribbon"):
                fbox(g, F, 0, L, 0, 0.6, 0, 0.08, rgb("stoneDark"), "ft", ao=ao_foot(0, 1.2, 0.6), tint=0.3)
            if low and role == "front" and fl >= 4 and vi % 2 == 0:
                nb = int(round(L / BAY))
                b0 = rnd.randrange(max(1, nb - 1))
                fire_escape(g, F, b0 * BAY + 0.35, (b0 + 2) * BAY - 0.35 if nb > 1 else BAY - 0.2, fl)
        # THE ROOF is a part of its own, the same in every model of the type (its dice and colours the type's): the
        # type's far model wears it too, so the roofs do not change as he comes near
        g.part("roof")
        g.seed = 200 + ti * 7
        rr = random.Random(f"{spec['name']}/roof/{ti}")
        Sr = dict(St)
        for key in ("cornice", "cornice_tint", "roof", "spandrel"):
            if key in S0:
                Sr[key] = S0[key]
        last = ti == len(tiers) - 1
        if St["style"] == "curtain":
            for F, L, role in frames(w, d):
                fbox(g, F, -0.1, L + 0.1, y1 - 0.5, y1 + 0.9, 0, 0.3, Sr["spandrel"], "ftb", tint=0.35)
            parapet_h = 0.9
        else:
            cornice(g, w, d, y1, Sr, big=low)
            parapet_h = 1.0
        parapet(g, w, d, y1, St["det"] if St["style"] != "curtain" else D_NONE, h=parapet_h,
                wall_tint=1.0 if St["style"] != "curtain" else 0.5)
        roof_deck(g, -w / 2 + 0.45, -d / 2 + 0.45, w / 2 - 0.45, d / 2 - 0.45, y1 + 0.02, Sr["roof"])
        keep = None
        if not last:
            keep = (tiers[ti + 1][0], tiers[ti + 1][1])
        elif spec.get("crown") == "spire":
            keep = (9.8, 9.8)
        elif spec.get("crown") == "mast":
            keep = (w * 0.5 + 0.4, d * 0.5 + 0.4)
        elif spec.get("crown") == "slope":
            keep = (w * 0.7 + 0.5, d * 0.7 + 0.5)
        pad = None
        if spec.get("tank") and last and not keep and w >= 9.5 and d >= 9.5:
            pad = ((w - 0.9) / 2 - 3.7, (d - 0.9) / 2 - 3.7)
            g.tank = (pad[0], y1 + 0.02, pad[1])
        if spec.get("rooftop", True) or not last:
            clutter(g, rr, w - 0.9, d - 0.9, y1 + 0.02, Sr, keep=keep, tank=False, tower=not low and fl * w * d > 9000, reserve=pad)
        g.part("")
        y = y1
    g.part("roof")
    S = dict(S)
    for key in ("cornice", "cornice_tint", "roof", "spandrel"):
        if key in S0:
            S[key] = S0[key]
    w, d, _ = tiers[-1]
    if spec.get("crown") == "spire":
        crown_spire(g, y, S)
    elif spec.get("crown") == "mast":
        crown_mast(g, y, w, d, S)
    elif spec.get("crown") == "slope":
        crown_slope(g, y, w, d, S)
    return g


D_ROWS = 200    # a band the shader cuts into floors as well as bays (lookcity.js): a far model's whole wall


def tiered_lod1(spec, mid=False):
    """the tiers, each wall cut into bands: the shader draws the window grid on a band"""
    rnd = random.Random(f"{spec['name']}/0")
    g = LG()
    S = style_of(spec, rnd)
    tiers = spec["tiers"]
    y = 0.0
    for ti, (w, d, fl) in enumerate(tiers):
        St = dict(S)
        if ti == 0 and spec.get("base_wall") and spec["base_wall"] != spec["wall"] and len(tiers) > 1:
            St.update({"style": "piers", "det": D_STONE})
        y1 = y + fl * FLOOR
        code = BAND_CODE[St["style"]]
        glass = rgb("glassTower") if St["style"] == "curtain" else rgb("glass")
        gt = 0.55 if St["style"] == "curtain" else 0.0
        for F, L, role in frames(w, d):
            nb = max(1, int(round(L / BAY)))
            fq(g, F, 0, L, PLINTH if ti == 0 else y, y + 1.0, 0, WHITE, ao_foot(y, 1.0, 0.7), tint=1.0)
            fq(g, F, 0, L, y + 1.0, y1 if mid else y1 + 1.0, 0, glass, tint=gt, kind=BAND, seed=code + (nb % 2), det=D_ROWS)
        if mid:
            y = y1
            continue
        c = S.get("cornice", rgb("stone"))
        box3(g, -w / 2 - 0.35, w / 2 + 0.35, y1 + 0.4, y1 + 1.2, -d / 2 - 0.35, d / 2 + 0.35, c, "xXzZb", tint=S.get("cornice_tint", 0.3))
        e = 0.5
        g.poly([(-w / 2 - 0.35, y1 + 1.2, -d / 2 - 0.35), (w / 2 + 0.35, y1 + 1.2, -d / 2 - 0.35),
                (w / 2 + 0.35, y1 + 1.2, d / 2 + 0.35), (-w / 2 - 0.35, y1 + 1.2, d / 2 + 0.35)], rgb("coping"), (0, 1, 0), tint=0.2)
        g.poly([(-w / 2 + e, y1 + 1.22, -d / 2 + e), (w / 2 - e, y1 + 1.22, -d / 2 + e),
                (w / 2 - e, y1 + 1.22, d / 2 - e), (-w / 2 + e, y1 + 1.22, d / 2 - e)], sh(St["roof"], 0.85), (0, 1, 0), tint=0.12)
        y = y1
    w, d, _ = tiers[-1]
    cr = spec.get("crown")
    if mid:
        return g
    if cr == "spire":
        box3(g, -4.5, 4.5, y, y + 7, -4.5, 4.5, WHITE, "xXzZt", tint=1.0)
        box3(g, -3, 3, y + 7, y + 12, -3, 3, WHITE, "xXzZt", tint=1.0)
        cyl(g, 0, 0, 2.0, 0.12, y + 12, y + 30, 4, rgb("copper"))
    elif cr == "mast":
        box3(g, -w * 0.25, w * 0.25, y, y + 5, -d * 0.25, d * 0.25, rgb("metal", 0.9), "xXzZt")
        cyl(g, 0, 0, 0.4, 0.1, y + 5, y + 23, 3, rgb("metal"))
    elif cr == "slope":
        box3(g, -w * 0.35, w * 0.35, y, y + 4, -d * 0.35, d * 0.35, rgb("glassTower"), "xXzZt", tint=0.55, kind=GLASS, seed=7)
        box3(g, -w * 0.2, w * 0.2, y + 4, y + 8, -d * 0.2, d * 0.2, rgb("glassTower"), "xXzZt", tint=0.55, kind=GLASS, seed=9)
    return g


def round_look(spec, vi):
    rnd = random.Random(f"{spec['name']}/{vi}")
    g = LG()
    r, fl = spec["r"], spec["floors"]
    h, seg = fl * FLOOR, 16
    span = rgb("metal")

    def ring(r0, ya, yb, col, **kw):
        cyl(g, 0, 0, r0, r0, ya, yb, seg, col, **kw)

    cyl(g, 0, 0, r, r, PLINTH, 0, seg, rgb("stoneDark", 0.6))
    cyl(g, 0, 0, r, r, 0, FLOOR - 0.3, seg, rgb("shop"), k=(0.7, 1.0), kind=SHOP, seed=11)
    g.begin(fl - 1, FLOOR)
    for i in range(seg):
        a0, a1 = 2 * math.pi * i / seg, 2 * math.pi * (i + 1) / seg
        p = [(math.cos(a0) * r, FLOOR + 0.3, math.sin(a0) * r), (math.cos(a1) * r, FLOOR + 0.3, math.sin(a1) * r),
             (math.cos(a1) * r, 2 * FLOOR - 0.3, math.sin(a1) * r), (math.cos(a0) * r, 2 * FLOOR - 0.3, math.sin(a0) * r)]
        am = (a0 + a1) / 2
        g.poly(p, rgb("glassTower"), (math.cos(am), 0, math.sin(am)), tint=0.55, kind=GLASS, seed=g.next_seed())
    g.end()
    g.begin(fl, FLOOR)
    ring(r + 0.18, FLOOR - 0.3, FLOOR + 0.3, span, tint=0.35)
    for (ra, rb, yy, n) in ((r, r + 0.18, FLOOR + 0.3, 1),):
        g.poly([(math.cos(2 * math.pi * i / seg) * rb, yy, math.sin(2 * math.pi * i / seg) * rb) for i in range(seg)], sh(span, 1.07), (0, 1, 0), tint=0.35)
    g.end()
    ring(r + 0.3, h - 0.3, h + 1.0, span, tint=0.35, top=sh(rgb("roofA"), 0.8))
    cyl(g, 0, 0, r * 0.55, r * 0.55, h + 1.0, h + 6, 12, rgb("glassTower"), tint=0.55, kind=GLASS, seed=3, top=rgb("roofC"))
    cyl(g, 0, 0, r * 0.55 + 0.25, r * 0.55 + 0.25, h + 5.6, h + 6.05, 12, span, tint=0.35)
    mech_box(g, 0, 0, 3, 3, 2.75, h + 6, None)
    for k in range(5):
        a = 0.6 + k * 1.25
        vent(g, math.cos(a) * r * 0.8, math.sin(a) * r * 0.8, h + 1.0, rnd)
    return g


def round_lod1(spec):
    g = LG()
    r, fl = spec["r"], spec["floors"]
    h = fl * FLOOR
    cyl(g, 0, 0, r, r, PLINTH, 1.0, 8, WHITE, tint=1.0)
    g.begin(fl, FLOOR)
    cyl(g, 0, 0, r, r, 1.0, 2.9, 8, rgb("glassTower"), tint=0.55, kind=GLASS, seed=5)
    cyl(g, 0, 0, r, r, 2.9, FLOOR + 1.0, 8, rgb("metal"), tint=0.35)
    g.end()
    cyl(g, 0, 0, r, r, h, h + 1.0, 8, rgb("metal"), tint=0.35, top=rgb("roofA", 0.8))
    cyl(g, 0, 0, r * 0.55, r * 0.55, h + 1.0, h + 6, 8, rgb("glassTower"), tint=0.55, kind=GLASS, seed=3, top=rgb("roofC"))
    return g


WALLS = {0: "glass", 1: "brick", 2: "office", 4: "office"}


def is_row(spec):
    """a house in a row (a walk-up, a tenement): its side walls are party walls unless it ends the row"""
    return spec["kind"] == "tiered" and len(spec["tiers"]) == 1 and spec["tiers"][0][2] <= 10 and spec["wall"] == "brick" \
        and not spec["name"].startswith("loft")


def type_look(spec, vi, open_="LR"):
    return round_look(spec, vi) if spec["kind"] == "round" else tiered_look(spec, vi, open_)


def type_lod1(spec, mid=False):
    return round_lod1(spec) if spec["kind"] == "round" else tiered_lod1(spec, mid)


# ---------------------------------------------------------------------------
# THE STREET DRESSING: pavement trees and lamps (instanced by lookcity.js from one model each and the list in the
# "deco" node's extras), and planted beds in the yards behind the buildings (one mesh, in world metres).
LEAVES = ["leafA", "leafB", "leafC", "leafD", "blossom"]


def tree_model(v):
    """three trees, a metre-scale model each: the leaves white (they take the instance's green), the trunk its own"""
    g = LG()
    th = (2.3, 2.6, 1.7)[v]
    cyl(g, 0, 0, 0.26, 0.17, 0, th + 0.3, 5, rgb("trunk"), kind=LEAF)
    if v == 0:
        blob(g, 0, th + 1.3, 0, 1.8, 1.45, WHITE, seg=5, tint=1.0)
        blob(g, 0.35, th + 2.55, -0.2, 1.15, 0.95, sh(WHITE, 1.06), seg=4, tint=1.0)
    elif v == 1:
        blob(g, 0, th + 2.0, 0, 1.4, 2.3, WHITE, seg=5, tint=1.0)
    else:
        blob(g, -0.5, th + 1.0, 0.2, 1.5, 1.15, WHITE, seg=5, tint=1.0)
        blob(g, 0.7, th + 1.25, -0.3, 1.35, 1.2, sh(WHITE, 1.05), seg=4, tint=1.0)
    return g


def lamp_model():
    g = LG()
    c = rgb("lamp")
    cyl(g, 0, 0, 0.12, 0.09, 0, 5.2, 4, c, kind=LEAF)
    box3(g, -0.07, 0.07, 5.1, 5.24, -1.3, 0.07, c, "xXzZtb", kind=LEAF)
    box3(g, -0.3, 0.3, 4.9, 5.1, -1.6, -1.0, rgb("cream"), "xXzZb", kind=LEAF)
    return g


PROPS = 5


def prop_model(v):
    """what stands on a pavement, a metre-scale model each, its front toward -z (the road): no words on any"""
    g = LG()
    kw = dict(kind=LEAF)
    if v == 0:      # a bench
        box3(g, -0.85, 0.85, 0.42, 0.5, -0.25, 0.22, rgb("wood"), "xXzZtb", **kw)
        box3(g, -0.85, 0.85, 0.5, 0.95, 0.16, 0.24, rgb("wood", 0.9), "xXzZt", **kw)
        for x in (-0.7, 0.7):
            box3(g, x - 0.05, x + 0.05, 0, 0.42, -0.2, 0.22, rgb("iron"), "xXzZ", **kw)
    elif v == 1:    # a hydrant
        cyl(g, 0, 0, 0.17, 0.15, 0, 0.6, 6, rgb("awnRed"), **kw)
        cyl(g, 0, 0, 0.2, 0.2, 0.6, 0.68, 6, rgb("awnRed", 0.85), **kw)
        cyl(g, 0, 0, 0.14, 0.0, 0.68, 0.86, 6, rgb("awnRed", 1.1), **kw)
        box3(g, -0.28, 0.28, 0.36, 0.5, -0.07, 0.07, rgb("awnRed", 0.9), "xXzZtb", **kw)
    elif v == 2:    # a litter bin
        cyl(g, 0, 0, 0.3, 0.34, 0, 0.9, 7, rgb("awnGreen", 0.8), top=rgb("iron"), **kw)
        cyl(g, 0, 0, 0.37, 0.37, 0.9, 0.98, 7, rgb("awnGreen", 0.6), **kw)
    elif v == 3:    # a bus shelter: a glass back, a roof, three posts, a bench
        box3(g, -1.7, 1.7, 2.3, 2.45, -0.9, 0.55, rgb("awnBlue"), "xXzZtb", **kw)
        box3(g, -1.6, 1.6, 0.25, 2.3, 0.42, 0.47, rgb("shop"), "zZ", **kw)
        for x in (-1.62, 0.0, 1.62):
            box3(g, x - 0.06, x + 0.06, 0, 2.3, 0.38, 0.5, rgb("metalDark"), "xXzZ", **kw)
        box3(g, -1.1, 1.1, 0.42, 0.5, 0.05, 0.38, rgb("wood"), "xXzZtb", **kw)
    else:           # a planter box
        box3(g, -0.8, 0.8, 0, 0.55, -0.4, 0.4, rgb("stone", 0.92), "xXzZt", grad=0.75, **kw)
        blob(g, -0.3, 0.85, 0, 0.5, 0.4, rgb("leafA"), seg=5)
        blob(g, 0.35, 0.9, 0.05, 0.45, 0.42, rgb("leafC"), seg=5)
    return g


def deco(site, rects, placed, types, cfg, plaza, origin):
    prnd = random.Random("props-ny")
    props = []
    rnd = random.Random("deco-ny")
    g = LG(q=50)
    ox, oz = origin
    aw, sw, inset = cfg["avenue_w"], cfg["street_w"], cfg["inset"]
    foot = []
    for (ti, x, z, rot, _tint) in placed:
        rec = types[ti]
        w, d = (rec["w"], rec["d"]) if rot % 2 == 0 else (rec["d"], rec["w"])
        foot.append((x - w / 2, z - d / 2, x + w / 2, z + d / 2))
    trees, lamps, n_bed = [], [], 0

    def add_tree(x, z, up, big, kerb=False):
        leaf = rnd.choice([0, 0, 1, 1, 2, 3] + ([2] if rnd.random() < 0.12 else []))     # (no blossom: pink is not the city's)
        sc = (1.3 if big else 1.0) * (0.85 + rnd.random() * 0.3)
        v = rnd.randrange(3)
        if kerb:
            # a pavement tree is slim: its crown stays over the pavement, out of the line down the road to the signals
            sc *= 0.6
            v = 1 if v == 2 else v
        trees.extend([int(round((x - ox) * 10)), int(round((z - oz) * 10)), int(up * 100), v, leaf,
                      int(sc * 100), rnd.randrange(4)])

    def P(pts, col, normal=None, **kw):
        g.poly([(p[0] - ox, p[1], p[2] - oz) for p in pts], col, normal, **kw)

    def bx(x0, x1, y0, y1, z0, z1, col, faces, **kw):
        box3(g, x0 - ox, x1 - ox, y0, y1, z0 - oz, z1 - oz, col, faces, **kw)

    for r in rects:
        bx0, bz0, bx1, bz1 = r[0] + aw / 2, r[1] + sw / 2, r[2] - aw / 2, r[3] - sw / 2
        is_plaza = plaza and abs(bx0 - plaza[0]) < 1 and abs(bz0 - plaza[1]) < 1
        # the pavement trees: just inside the kerb, clear of the corners (the signals stand there)
        CLEAR, STEP, PCLEAR = 22.0, 11.0, 15.0     # a tree keeps this far from a block's corner (the side road's mouth, the signals); a prop this far
        for (a0, a1, fixed, horiz, sgn) in ((bx0, bx1, bz0 + 1.15, True, 1), (bx0, bx1, bz1 - 1.15, True, -1),
                                            (bz0, bz1, bx0 + 1.15, False, 1), (bz0, bz1, bx1 - 1.15, False, -1)):
            L = a1 - a0 - 2 * CLEAR
            if L < 4:
                continue
            n = max(1, int(L // STEP))
            for k in range(n + 1):
                t = a0 + CLEAR + L * k / n + (rnd.random() - 0.5) * 1.5
                x, z = (t, fixed) if horiz else (fixed, t)
                if site.at(x, z) or site.at(x + 2, z) or site.at(x - 2, z) or site.at(x, z + 2) or site.at(x, z - 2):
                    continue
                if k % 4 == 2:
                    # quarter turns the arm takes to reach over the road: the model's arm points -z
                    q = (2 if sgn > 0 else 0) if horiz else (1 if sgn > 0 else 3)
                    lamps.extend([int(round((x - ox) * 10)), int(round((z - oz) * 10)), q])
                    continue
                if rnd.random() < 0.1:
                    continue
                add_tree(x, z, 0, False, True)
                bx(x - 0.75, x + 0.75, 0, 0.06, z - 0.75, z + 0.75, rgb("leafD", 0.55), "t")
            # between the trees, what a pavement has: benches, hydrants, bins, a shelter, planters (clear of the corners too)
            Lp = a1 - a0 - 2 * PCLEAR
            n = max(1, int(Lp // STEP))
            for k in range(n):
                t = a0 + PCLEAR + Lp * (k + 0.5) / n
                x, z = (t, fixed) if horiz else (fixed, t)
                v = prnd.choice([None, None, 0, 0, 1, 2, 2, 4, 4, 3 if L > 40 and k == n // 2 else 0])
                if v is None or site.at(x, z) or site.at(x + 2, z) or site.at(x - 2, z) or site.at(x, z + 2) or site.at(x, z - 2):
                    continue
                q = (2 if sgn > 0 else 0) if horiz else (1 if sgn > 0 else 3)
                props.extend([int(round((x - ox) * 10)), int(round((z - oz) * 10)), v, q])
        if is_plaza:
            continue
        # the yards: every 3 m cell of the block no building stands on, behind the pavement, becomes a planted bed
        C = 3.0
        nx, nz = int((bx1 - bx0) // C), int((bz1 - bz0) // C)
        free = [[False] * nx for _ in range(nz)]
        for j in range(nz):
            for i in range(nx):
                x0, z0 = bx0 + i * C, bz0 + j * C
                x1, z1 = x0 + C, z0 + C
                if x0 < bx0 + inset + 0.5 or x1 > bx1 - inset - 0.5 or z0 < bz0 + inset + 0.5 or z1 > bz1 - inset - 0.5:
                    continue
                if any(x0 < f[2] + 1.0 and x1 > f[0] - 1.0 and z0 < f[3] + 1.0 and z1 > f[1] - 1.0 for f in foot):
                    continue
                if site.at(x0, z0) or site.at(x1, z1) or site.at(x0, z1) or site.at(x1, z0):
                    continue
                free[j][i] = True
        used = [[False] * nx for _ in range(nz)]
        for j in range(nz):
            for i in range(nx):
                if not free[j][i] or used[j][i]:
                    continue
                i1 = i
                while i1 + 1 < nx and free[j][i1 + 1] and not used[j][i1 + 1] and i1 + 1 - i < 3:
                    i1 += 1
                j1 = j
                while j1 + 1 < nz and all(free[j1 + 1][k] and not used[j1 + 1][k] for k in range(i, i1 + 1)) and j1 + 1 - j < 3:
                    j1 += 1
                for jj in range(j, j1 + 1):
                    for k in range(i, i1 + 1):
                        used[jj][k] = True
                x0, z0, x1, z1 = bx0 + i * C + 0.25, bz0 + j * C + 0.25, bx0 + (i1 + 1) * C - 0.25, bz0 + (j1 + 1) * C - 0.25
                bx(x0, x1, 0, 0.4, z0, z1, rgb("bed"), "xXzZ", grad=0.7)
                lawn = rgb(rnd.choice(["lawn", "lawn", "leafC", "leafA"]), 0.95)
                e = 0.3
                P([(x0, 0.4, z0), (x1, 0.4, z0), (x1, 0.4, z1), (x0, 0.4, z1)], lawn, (0, 1, 0))
                n_bed += 1
                area = (x1 - x0) * (z1 - z0)
                corner = min(abs(x0 - bx0), abs(x1 - bx1)) < 16 and min(abs(z0 - bz0), abs(z1 - bz1)) < 16
                if area > 20 and rnd.random() < 0.8 and not corner:
                    add_tree(x0 + 1.2 + rnd.random() * max(0.1, x1 - x0 - 2.4), z0 + 1.2 + rnd.random() * max(0.1, z1 - z0 - 2.4), 0.4, area > 45)
    print(f"deco: {len(trees) // 7} trees, {len(lamps) // 3} lamps, {len(props) // 4} props, {n_bed} beds, {g.tris()} tris")
    return g, trees, lamps, props


# ---------------------------------------------------------------------------
# THE FILE: glTF 2.0 binary, quantized
def write_glb(path, nodes):
    """nodes: [(name, Grp, scale, extras)]"""
    bin_, views, accs, meshes, gnodes = bytearray(), [], [], [], []

    def view(data, stride=None, target=34962):
        while len(bin_) % 4:
            bin_.append(0)
        v = {"buffer": 0, "byteOffset": len(bin_), "byteLength": len(data), "target": target}
        if stride:
            v["byteStride"] = stride
        bin_.extend(data)
        views.append(v)
        return len(views) - 1

    seen = {}
    for name, grp, scale, extras in nodes:
        n = len(grp.pos)
        if not n or not grp.idx:
            continue
        key = hash((tuple(grp.pos), tuple(grp.col), tuple(grp.att), tuple(grp.idx)))
        if key in seen:                       # the same faces as a mesh already written: the node shares it
            nd = {"name": name, "mesh": seen[key], "scale": [scale, scale, scale]}
            if extras:
                nd["extras"] = extras
            gnodes.append(nd)
            continue
        seen[key] = len(meshes)
        pos = b"".join(struct.pack("<hhhh", p[0], p[1], p[2], 0) for p in grp.pos)
        col = b"".join(struct.pack("<BBBB", *c) for c in grp.col)
        att = b"".join(struct.pack("<BBBB", *a) for a in grp.att)
        big = n > 65535
        idx = struct.pack(f"<{len(grp.idx)}{'I' if big else 'H'}", *grp.idx)
        mn = [min(p[i] for p in grp.pos) for i in range(3)]
        mx = [max(p[i] for p in grp.pos) for i in range(3)]
        a0 = len(accs)
        accs.append({"bufferView": view(pos, 8), "componentType": 5122, "count": n, "type": "VEC3", "min": mn, "max": mx})
        accs.append({"bufferView": view(col, 4), "componentType": 5121, "normalized": True, "count": n, "type": "VEC4"})
        accs.append({"bufferView": view(att, 4), "componentType": 5121, "count": n, "type": "VEC4"})
        accs.append({"bufferView": view(idx, None, 34963), "componentType": 5125 if big else 5123, "count": len(grp.idx), "type": "SCALAR"})
        meshes.append({"primitives": [{"attributes": {"POSITION": a0, "COLOR_0": a0 + 1, "_A": a0 + 2}, "indices": a0 + 3}]})
        nd = {"name": name, "mesh": len(meshes) - 1, "scale": [scale, scale, scale]}
        if extras:
            nd["extras"] = extras
        gnodes.append(nd)
    while len(bin_) % 4:
        bin_.append(0)
    doc = {"asset": {"version": "2.0", "generator": "Little Pilot scripts/city/look_city.py"},
           "extensionsUsed": ["KHR_mesh_quantization"], "extensionsRequired": ["KHR_mesh_quantization"],
           "scene": 0, "scenes": [{"nodes": list(range(len(gnodes)))}], "nodes": gnodes, "meshes": meshes,
           "accessors": accs, "bufferViews": views, "buffers": [{"byteLength": len(bin_)}]}
    js = json.dumps(doc, separators=(",", ":")).encode()
    js += b" " * (-len(js) % 4)
    with open(path, "wb") as f:
        f.write(struct.pack("<III", 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(bin_)))
        f.write(struct.pack("<II", len(js), 0x4E4F534A)); f.write(js)
        f.write(struct.pack("<II", len(bin_), 0x004E4942)); f.write(bin_)
    return 12 + 16 + len(js) + len(bin_)


def build(out, site, types, placed, rects, cfg, plaza):
    """types: [{name, w, d, spec}] in citydata.js's order; placed: [type, x, z, rot, tint]"""
    for rec in types:
        if isinstance(rec["spec"].get("wall"), int):
            rec["spec"]["wall"] = WALLS[rec["spec"]["wall"]]
        if isinstance(rec["spec"].get("base_wall"), int):
            rec["spec"]["base_wall"] = WALLS[rec["spec"]["base_wall"]]
        rec["spec"]["name"] = rec["name"]
    count = {}
    for p in placed:
        count[p[0]] = count.get(p[0], 0) + 1
    # which houses end a row: a side wall no neighbour of about its height stands against
    foot = []
    for (ti, x, z, rot, _t) in placed:
        rec = types[ti]
        w, d = (rec["w"], rec["d"]) if rot % 2 == 0 else (rec["d"], rec["w"])
        foot.append((x - w / 2, z - d / 2, x + w / 2, z + d / 2, rec["tiers"][0][5]))
    def covered(i, x):
        a = foot[i]
        for j, b in enumerate(foot):
            if j == i or b[4] < a[4] * 0.45:
                continue
            if (abs(b[0] - x) < 1.5 or abs(b[2] - x) < 1.5) and min(a[3], b[3]) - max(a[1], b[1]) > 0.6 * (a[3] - a[1]):
                return True
        return False
    nodes, report, total0, total1, variant = [], [], 0, 0, [0] * len(placed)
    tanks, trnd, totalm = [], random.Random("tanks-ny"), 0
    for k, rec in enumerate(types):
        spec = rec["spec"]
        # what each building of the type needs: which of its side walls (its own L, R) no neighbour stands against.
        # A row house's covered side is a bare party wall; every other type has all its sides worked.
        need = {}
        for i, pl in enumerate(placed):
            if pl[0] != k:
                continue
            if is_row(spec):
                wl, wr = not covered(i, foot[i][0]), not covered(i, foot[i][2])     # the world's -x and +x sides
                if pl[3] == 2:
                    wl, wr = wr, wl
                need[i] = ("L" if wl else "") + ("R" if wr else "")
            else:
                need[i] = "LR"
        vs = []                                   # the type's models: (seed, open sides); two seeds where there are many
        seeds = 2 if len(need) >= 25 else 1
        for o in sorted(set(need.values())):
            n = sum(1 for v in need.values() if v == o)
            vs.extend([(q, o) for q in range(seeds if n >= 2 else 1)])
        used = [0] * len(vs)
        for i, o in need.items():
            pool = [v for v, (sd, oo) in enumerate(vs) if oo == o]
            variant[i] = pool[(i * 5 + (i >> 2)) % len(pool)]
            used[variant[i]] += 1
        tr = []
        for vi, (sd, o) in enumerate(vs):
            g = type_look(spec, sd, o)
            tr.append(f"{g.tris()}x{used[vi]}{o and '/' + o}")
            total0 += g.tris() * used[vi]
            for gi, grp in enumerate(g.groups):
                nodes.append((f"T{k}v{vi}", grp, 0.01, {"rep": list(g.rep[gi])} if g.rep[gi] else None))
        lo = type_lod1(spec)
        total1 += lo.tris() * count.get(k, 0)
        mt = lo.tris()
        if spec["kind"] == "round":
            for gi, grp in enumerate(lo.groups):
                nodes.append((f"T{k}L", grp, 0.01, {"rep": list(lo.rep[gi])} if lo.rep[gi] else None))
        else:
            # T<k>L: the type past nearDist, an instance each -- the walls as bands and the type's roof part.
            # T<k>F: the plain one the far city's single mesh is made of.
            for gi, grp in enumerate(lo.groups):
                nodes.append((f"T{k}F", grp, 0.01, {"rep": list(lo.rep[gi])} if lo.rep[gi] else None))
            mid, g0 = type_lod1(spec, True), type_look(spec, 0, "LR")
            mt = mid.tris()
            for gi, grp in enumerate(mid.groups):
                nodes.append((f"T{k}L", grp, 0.01, {"rep": list(mid.rep[gi])} if mid.rep[gi] else None))
            for gi, grp in enumerate(g0.groups):
                if g0.gpart[gi] == "roof":
                    mt += len(grp.idx) // 3 * (g0.rep[gi][0] if g0.rep[gi] else 1)
                    nodes.append((f"T{k}L", grp, 0.01, {"rep": list(g0.rep[gi])} if g0.rep[gi] else None))
            if g0.tank:
                for i, pl in enumerate(placed):
                    if pl[0] == k and trnd.random() < 0.27:
                        tanks.extend([i] + [int(round(v * 10)) for v in g0.tank] + [int(70 + trnd.random() * 50)])
        totalm += mt * count.get(k, 0)
        report.append(f"{rec['name']}: {' '.join(tr)} mid {mt} far {lo.tris()}")
    xs = [p[1] for p in placed]
    zs = [p[2] for p in placed]
    origin = (round((min(xs) + max(xs)) / 2), round((min(zs) + max(zs)) / 2))
    d, trees, lamps, props = deco(site, rects, placed, types, cfg, plaza, origin)
    nodes.append(("deco", d.groups[0], 0.02, {"origin": list(origin), "trees": trees, "lamps": lamps, "props": props, "tanks": tanks,
                                              "leaves": [LP[k] for k in LEAVES], "variant": variant}))
    for v in range(PROPS):
        nodes.append((f"prop{v}", prop_model(v).groups[0], 0.01, None))
    tk = LG()
    water_tower(tk, 0, 0, 0, random.Random("tank"))
    nodes.append(("tank", tk.groups[0], 0.01, None))
    tt = 0
    for v in range(3):
        tm = tree_model(v)
        tt += tm.tris()
        nodes.append((f"tree{v}", tm.groups[0], 0.01, None))
    nodes.append(("lamp", lamp_model().groups[0], 0.01, None))
    uniq = len({hash((tuple(n[1].pos), tuple(n[1].col), tuple(n[1].att), tuple(n[1].idx))): 0 for n in nodes})
    size = write_glb(out, nodes)
    print("\n".join(report))
    print(f"look: {len(placed)} buildings, lod0 {int(total0)} tris if all near, mid {totalm}, far {total1}, tanks {len(tanks) // 5}, deco {d.tris()} + trees {len(trees) // 7} x ~{tt // 3}; "
          f"{uniq} meshes in the file; {out} {size} bytes")
