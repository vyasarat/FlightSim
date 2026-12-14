# The showpiece's hero: a chunky toy prop plane with real form (an original design; red body, white wings, blue
# canopy). Built in "station space": s runs nose -> tail along +Y, x is the span, z is up; the whole thing is moved so
# the wing's quarter chord sits at the origin and the tyres stand on z = 0.
#   /Applications/Blender-4.2.app/Contents/MacOS/Blender -b -P scripts/look/build_plane.py [-- --preview DIR]
import bpy, math, os, sys
import numpy as np
from mathutils import Vector, Matrix
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lpb
from lpb import MB, mat, pchip

lpb.reset()
PREVIEW = sys.argv[sys.argv.index("--preview") + 1] if "--preview" in sys.argv else None
lpb.VCOL_PREVIEW = bool(PREVIEW)   # a preview shows the baked vertex colour too

# ---- materials (the page re-makes them by name: clearcoat, glass, emissives; these are for the preview) ----
RED = mat("paint_red", (0.72, 0.035, 0.03), 0.32, 0, coat=1)
WHITE = mat("paint_white", (0.9, 0.9, 0.87), 0.35, 0, coat=1)
BLUE = mat("paint_blue", (0.03, 0.16, 0.55), 0.32, 0, coat=1)
NAVY = mat("paint_matte", (0.035, 0.045, 0.08), 0.8)
GLASS = mat("glass", (0.25, 0.55, 0.95), 0.05, 0, alpha=0.38)
ALU = mat("metal_alu", (0.82, 0.83, 0.85), 0.3, 1)
CHROME = mat("metal_chrome", (0.9, 0.9, 0.92), 0.12, 1)
DARKM = mat("metal_dark", (0.12, 0.11, 0.1), 0.45, 1)
RUBBER = mat("rubber", (0.025, 0.025, 0.028), 0.85)
INTERIOR = mat("interior", (0.07, 0.075, 0.085), 0.8)
LEATHER = mat("leather", (0.42, 0.22, 0.1), 0.6)
LINE = mat("panel_line", (0.02, 0.01, 0.01), 0.7)
WALK = mat("wing_walk", (0.06, 0.06, 0.065), 0.95)
PROP = mat("prop_blade", (0.05, 0.05, 0.055), 0.4)
YELLOW = mat("paint_yellow", (0.95, 0.62, 0.03), 0.4)
GAUGE = mat("gauge", (0.02, 0.02, 0.02), 0.3, emit=(0.6, 0.9, 1.0), emit_strength=1.5)
L_RED = mat("light_red", (0.3, 0, 0), 0.2, emit=(1, 0.05, 0.02), emit_strength=6)
L_GREEN = mat("light_green", (0, 0.3, 0.05), 0.2, emit=(0.05, 1, 0.2), emit_strength=6)
L_WHITE = mat("light_white", (0.9, 0.9, 0.8), 0.2, emit=(1, 0.92, 0.75), emit_strength=6)

sp = lambda v, n: np.sign(v) * np.abs(v) ** (2.0 / n)

# ---- the fuselage: superellipse sections through these stations ----
#        s      w     ht    hb    zc    n
FUS = [(0.20, 0.60, 0.30, 0.30, 0.00, 2.0),    # inside the intake
       (0.04, 0.72, 0.36, 0.36, 0.00, 2.0),    # the lip's inner edge
       (-0.03, 0.86, 0.43, 0.43, 0.00, 2.0),   # the lip
       (0.03, 1.00, 0.50, 0.50, 0.00, 2.0),
       (0.17, 1.10, 0.55, 0.555, 0.00, 2.05),
       (0.46, 1.20, 0.60, 0.62, 0.00, 2.15),
       (0.95, 1.29, 0.645, 0.67, 0.00, 2.3),
       (1.50, 1.34, 0.69, 0.70, 0.00, 2.45),
       (2.20, 1.32, 0.71, 0.68, 0.02, 2.45),
       (2.90, 1.19, 0.66, 0.60, 0.07, 2.35),
       (3.60, 0.95, 0.54, 0.46, 0.16, 2.25),
       (4.30, 0.66, 0.42, 0.32, 0.27, 2.15),
       (4.90, 0.40, 0.32, 0.20, 0.36, 2.05),
       (5.30, 0.22, 0.24, 0.12, 0.42, 2.0),
       (5.46, 0.07, 0.10, 0.05, 0.455, 2.0)]
FUS = np.array(FUS)
FT = np.arange(len(FUS), dtype=float)
NA = 96


def fus_params(t):
    return [pchip(FT, FUS[:, k], t) for k in range(6)]


def fus_pt(t, a):
    s, w, ht, hb, zc, n = fus_params(t)
    ca, sa = np.cos(a), np.sin(a)
    return np.array([w / 2 * sp(ca, n), s + 0 * ca, zc + np.where(sa >= 0, ht, hb) * sp(sa, n)])


_tt = np.linspace(3, len(FUS) - 1, 600)
_ss = fus_params(_tt)[0]
t_of_s = lambda s: np.interp(s, _ss, _tt)


def fus_top(s, x):
    """z of the fuselage's upper skin at station s, half-width x"""
    _, w, ht, hb, zc, n = fus_params(t_of_s(s))
    return zc + ht * max(0.0, 1 - min(1.0, abs(2 * x / w)) ** n) ** (1 / n)


def fus_surf(s, a):
    """a point on the skin and its outward normal"""
    t = t_of_s(s)
    p = fus_pt(t, a)
    d1 = fus_pt(t + 1e-3, a) - fus_pt(t - 1e-3, a)
    d2 = fus_pt(t, a + 1e-3) - fus_pt(t, a - 1e-3)
    n = np.cross(d2, d1); n /= np.linalg.norm(n) + 1e-12
    c = np.array([0, p[1], fus_params(t)[4]])
    if np.dot(n, p - c) < 0:
        n = -n
    return p, n


# ---- the canopy: a bubble on the fuselage's shoulders ----
C0, C1 = 1.36, 3.12
CT = [0, 0.07, 0.2, 0.36, 0.58, 0.8, 0.93, 1]
CH = [0.0, 0.2, 0.42, 0.53, 0.51, 0.36, 0.17, 0.0]
CW = [0.24, 0.56, 0.82, 0.92, 0.9, 0.74, 0.48, 0.22]
can_w = lambda t: float(pchip(CT, CW, t))
can_h = lambda t: float(pchip(CT, CH, t))
can_s = lambda t: C0 + (C1 - C0) * t
can_base = lambda t: fus_top(can_s(t), can_w(t) / 2) - 0.012


def can_pt(t, b):
    w, h, z0 = can_w(t), can_h(t), can_base(t)
    return (w / 2 * float(sp(math.cos(b), 2.5)), can_s(t), z0 + h * float(sp(math.sin(b), 2.3)))


def in_cockpit(s, x, margin=0.05):
    if s < 1.64 or s > 2.9:
        return False
    return abs(x) < can_w((s - C0) / (C1 - C0)) / 2 - margin


# ---- lifting surfaces ----
def airfoil(c, thick, camber=0.02, n=15):
    """a closed loop (chordwise from the leading edge, thickness offset): upper TE -> LE, lower LE -> TE"""
    out = []
    for k in range(2 * n):
        u = k / (2 * n)
        xc = 0.5 * (1 + math.cos(2 * math.pi * u))
        yt = 5 * thick * (0.2969 * math.sqrt(xc) - 0.1260 * xc - 0.3516 * xc**2 + 0.2843 * xc**3 - 0.1036 * xc**4)
        yc = camber * (2 * 0.4 * xc - xc * xc) / 0.16 if xc < 0.4 else camber * (1 - 2 * 0.4 + 2 * 0.4 * xc - xc * xc) / 0.36
        out.append((xc * c, (yc + (yt if u < 0.5 else -yt)) * c))
    return out


class Surf:
    """a wing/tail: chord tapering root -> tip, the tip rounded off in plan"""

    def __init__(self, b, r, c0, c1, s_qc, z0, dihedral, thick, camber=0.02, sweep=0.0, fin=False):
        self.__dict__.update(locals())

    def at(self, y):
        ay = abs(y)
        c = self.c0 + (self.c1 - self.c0) * ay / self.b
        le = self.s_qc - 0.25 * c + self.sweep * ay
        if ay > self.b - self.r:
            f = math.sqrt(max(0.0, 1 - ((ay - (self.b - self.r)) / self.r) ** 2))
            f = max(f, 0.03)
            mid = le + 0.55 * c
            c2 = c * f
            le = mid - 0.55 * c2; c = c2
        return c, le, self.z0 + ay * math.tan(math.radians(self.dihedral))

    def place(self, y, sc, t):
        c, le, z = self.at(y)
        return (t, le + sc, y) if self.fin else (y, le + sc, z + t)

    def ring(self, y):
        c, le, z = self.at(y)
        return [self.place(y, sc, t) for sc, t in airfoil(c, self.thick, self.camber)]

    def stations(self):
        b, r = self.b, self.r
        ys = list(np.linspace(0, b - r, 9)) + [b - r + r * math.sin(a) for a in np.linspace(0, math.pi / 2, 9)[1:]]
        return ys if self.fin else [-y for y in ys[:0:-1]] + ys

    def loft(self, mb, material, matfn=None):
        ys = self.stations()
        rows = [self.ring(y) for y in ys]
        mb.grid(rows, material, cap0=True, cap1=True, matfn=(lambda i, j: matfn((ys[i] + ys[i + 1]) / 2, j)) if matfn else None)

    def surf(self, y, xc, upper=True):
        """a point on the skin at span y, chord fraction xc, and its normal"""
        def P(y, xc):
            c, le, z = self.at(y)
            th = self.thick
            yt = 5 * th * (0.2969 * math.sqrt(xc) - 0.1260 * xc - 0.3516 * xc**2 + 0.2843 * xc**3 - 0.1036 * xc**4)
            yc = self.camber * (2 * 0.4 * xc - xc * xc) / 0.16 if xc < 0.4 else self.camber * (1 - 0.8 + 0.8 * xc - xc * xc) / 0.36
            return np.array(self.place(y, xc * c, (yc + (yt if upper else -yt)) * c))
        p = P(y, xc)
        d1 = P(y + 1e-3, xc) - P(y - 1e-3, xc); d2 = P(y, min(1, xc + 1e-3)) - P(y, max(0, xc - 1e-3))
        n = np.cross(d1, d2); n /= np.linalg.norm(n) + 1e-12
        want = np.array([1.0 if upper else -1.0, 0, 0]) if self.fin else np.array([0, 0, 1.0 if upper else -1.0])
        if np.dot(n, want) < 0:
            n = -n
        return p, n


WING = Surf(b=4.05, r=0.55, c0=1.78, c1=1.18, s_qc=2.0, z0=-0.36, dihedral=5.0, thick=0.15)
HTAIL = Surf(b=1.6, r=0.32, c0=0.95, c1=0.62, s_qc=4.9, z0=0.37, dihedral=0.0, thick=0.11, camber=0.0)
FIN = Surf(b=1.72, r=0.34, c0=1.25, c1=0.62, s_qc=4.42, z0=0.0, dihedral=0.0, thick=0.10, camber=0.0, sweep=0.42, fin=True)
# (the fin's "span" is z: its root is buried in the fuselage at z = 0.25)
FIN_Z0 = 0.25


def ribbon(mb, pn, width, material, lift=0.004):
    """a flat strip lying on a surface: pn = [(point, normal)]"""
    rows = []
    for i, (p, n) in enumerate(pn):
        p = np.array(p); n = np.array(n)
        a = np.array(pn[max(i - 1, 0)][0]); b = np.array(pn[min(i + 1, len(pn) - 1)][0])
        t = b - a; t /= np.linalg.norm(t) + 1e-12
        side = np.cross(n, t); side /= np.linalg.norm(side) + 1e-12
        rows.append([tuple(p + n * lift - side * width / 2), tuple(p + n * lift + side * width / 2)])
    # winding: the face's normal is the surface's
    mb.grid(rows, material, closed_v=False)


def rivet(mb, p, n, material, r=0.011, h=0.005):
    p = np.array(p); n = np.array(n)
    a = np.array([0, 0, 1.0]) if abs(n[2]) < 0.9 else np.array([1.0, 0, 0])
    u = np.cross(n, a); u /= np.linalg.norm(u); v = np.cross(n, u)
    ring = lambda rr, hh: [tuple(p + n * hh + (u * math.cos(k * math.pi / 3) + v * math.sin(k * math.pi / 3)) * rr) for k in range(6)]
    mb.grid([ring(r, -0.002), ring(r * 0.85, h * 0.7), ring(r * 0.45, h)], material, cap1=True)


def tyre(mb, x, s, z, R, half_w):
    a = R * 0.44
    prof = [((R - a) + a * float(sp(math.cos(f), 2.7)), half_w * float(sp(math.sin(f), 2.7))) for f in np.linspace(0, 2 * math.pi, 25)]
    mb.lathe(prof, RUBBER, n=32, axis="x", origin=(x, s, z))
    # tread grooves: two thin dark rings are not needed; the hub carries the detail
    for sgn in (1, -1):
        hub = [(0.0, 0.62 * half_w), (R * 0.12, 0.64 * half_w), (R * 0.16, 0.5 * half_w), (R * 0.34, 0.46 * half_w), (R * 0.42, 0.62 * half_w), (R * 0.57, 0.66 * half_w), (R * 0.6, 0.3 * half_w)]
        mb.lathe([(r, h * sgn) for r, h in hub], ALU, n=24, axis="x", origin=(x, s, z))
        for k in range(5):
            f = k / 5 * 2 * math.pi
            mb.lathe([(0.018, 0.4 * half_w * sgn), (0.018, 0.56 * half_w * sgn), (0.0, 0.6 * half_w * sgn)], DARKM, n=6, axis="x",
                     origin=(x, s + math.cos(f) * R * 0.25, z + math.sin(f) * R * 0.25))


parts = []     # the body's pieces
decals = MB()  # ribbons: their own winding

# ---------------- fuselage ----------------
ts = np.concatenate([np.linspace(0, 3, 16)[:-1], np.linspace(3, len(FUS) - 1, 78)])
ang = (np.arange(NA) + 0.5) / NA * 2 * math.pi   # no vertex on the side seam: the stripe's edges fall on a grid line
rows = [np.array([fus_pt(t, a) for a in ang]) for t in ts]
srow = [float(fus_params(t)[0]) for t in ts]


def fus_mat(i, j):
    s = (srow[i] + srow[i + 1]) / 2
    a = math.degrees((j + 1.0) / NA * 2 * math.pi)        # the face's middle angle
    side = min(abs(a - 0), abs(a - 360), abs(a - 180))    # degrees off the waterline
    up = a < 180
    if i < 15:
        return INTERIOR if i < 5 else (ALU if i < 11 else RED)   # the polished intake lip
    if s > 0.5 and s < 1.72 and abs(a - 90) < 27:
        return NAVY                                       # the anti-glare panel
    if s > 0.5:
        if up and side < 15 - 0.0:
            return WHITE
        if (not up) and side < 3.76:
            return WHITE
        if (not up) and side < 7.6:
            return BLUE
    return RED


def fus_skip(i, j):
    s = (srow[i] + srow[i + 1]) / 2
    p = (rows[i][j] + rows[i][(j + 1) % NA]) / 2
    return i >= 15 and p[2] > 0.3 and in_cockpit(s, p[0])


mb = MB()
mb.grid(rows, RED, cap0=True, cap1=True, matfn=fus_mat, skip=fus_skip)
parts.append(mb.obj("fuselage", sharp=50))

# panel lines round the fuselage, and along it
for s in (0.5, 1.28, 3.3, 4.25):
    ribbon(decals, [fus_surf(s, a) for a in np.linspace(0, 2 * math.pi, 73)], 0.014, LINE)
for a0 in (math.radians(-52), math.radians(232)):
    ribbon(decals, [fus_surf(s, a0) for s in np.linspace(0.5, 4.6, 40)], 0.012, LINE)
# a cowl hatch each side, with two latches
for sgn in (1, -1):
    A = lambda deg: math.radians(deg if sgn > 0 else 180 - deg)
    loop = [(0.62, 24), (1.14, 24), (1.14, 62), (0.62, 62), (0.62, 24)]
    pn = []
    for (s0, d0), (s1, d1) in zip(loop[:-1], loop[1:]):
        for k in range(8):
            pn.append(fus_surf(s0 + (s1 - s0) * k / 8, A(d0 + (d1 - d0) * k / 8)))
    pn.append(pn[0])
    ribbon(decals, pn, 0.012, LINE)
mb = MB()
for sgn in (1, -1):
    A = lambda deg: math.radians(deg if sgn > 0 else 180 - deg)
    for s in (0.75, 1.02):
        p, n = fus_surf(s, A(22))
        mb.box((0.035, 0.07, 0.02), CHROME, loc=tuple(p + n * 0.004), rot=(0, 0, 0), bevel=0.006)
# rivets: a ring behind the lip, a ring at the cowl's back edge, rows along the tail cone
for s, step, m in ((0.2, 10, RED), (0.44, 7.5, RED)):
    for d in np.arange(0, 360, step):
        p, n = fus_surf(s, math.radians(d + 2)); rivet(mb, p, n, m)
for s in np.arange(3.45, 4.2, 0.15):
    for d in (40, 140, -40, 220):
        p, n = fus_surf(s, math.radians(d)); rivet(mb, p, n, RED)
parts.append(mb.obj("fus_bits", sharp=60))

# ---------------- the engine in the intake, the spinner, the propeller ----------------
mb = MB()
mb.lathe([(0.0, 0.17), (0.34, 0.17), (0.34, 0.1)], INTERIOR, n=32, axis="y")
mb.lathe([(0.0, 0.02), (0.1, 0.03), (0.14, 0.08), (0.15, 0.17)], DARKM, n=20, axis="y")
for k in range(7):
    f = k / 7 * 2 * math.pi + 0.2
    d = Vector((math.cos(f), 0, math.sin(f)))
    base = Vector((0, 0.11, 0))
    mb.tube([base + d * 0.12, base + d * 0.3], 0.052, ALU, n=10)
    for q in range(4):   # cooling fins
        c = base + d * (0.16 + q * 0.04)
        mb.tube([c - d * 0.006, c + d * 0.006], 0.064, DARKM, n=10)
parts.append(mb.obj("engine", sharp=40))

HUB = -0.07
mb = MB()
mb.lathe([(0.0, HUB - 0.42), (0.05, HUB - 0.4), (0.105, HUB - 0.34), (0.155, HUB - 0.25), (0.195, HUB - 0.14), (0.215, HUB - 0.04), (0.215, HUB + 0.03), (0.0, HUB + 0.03)], CHROME, n=32, axis="y",
         matfn=lambda i, j: RED if i < 2 else CHROME)
BR = [0.12, 0.3, 0.52, 0.76, 0.9, 0.98, 1.0]
BC = [0.11, 0.17, 0.205, 0.18, 0.13, 0.07, 0.02]
BP = [62, 50, 38, 28, 24, 22, 22]
BT = [0.3, 0.16, 0.1, 0.07, 0.06, 0.06, 0.06]
for k in range(3):
    M = Matrix.Rotation(k * 2 * math.pi / 3, 4, "Y")
    rs = np.concatenate([np.linspace(0.12, 0.9, 12), [0.94, 0.97, 0.99, 1.0]])
    rowsb = []
    for r in rs:
        c, pitch, th = float(pchip(BR, BC, r)), math.radians(float(pchip(BR, BP, r))), float(pchip(BR, BT, r))
        ring = []
        for sc, t in airfoil(c, th, 0.03, n=8):
            u = sc - c * 0.45
            ring.append(tuple(M @ Vector((u * math.cos(pitch) - t * math.sin(pitch), HUB - 0.06 + u * math.sin(pitch) + t * math.cos(pitch), r * 0.98))))
        rowsb.append(ring)
    mb.grid(rowsb, PROP, cap0=True, cap1=True, matfn=lambda i, j: YELLOW if rs[i] >= 0.8 else PROP)
prop = mb.obj("prop", sharp=35)

# ---------------- wings and tail ----------------
mb = MB()
WING.loft(mb, WHITE, matfn=lambda y, j: RED if abs(y) > 3.42 else (BLUE if abs(y) > 3.28 else WHITE))
parts.append(mb.obj("wing", sharp=50))
mb = MB()
HTAIL.loft(mb, WHITE, matfn=lambda y, j: RED if abs(y) > 1.28 else WHITE)
parts.append(mb.obj("htail", sharp=50))
mb = MB()
fy = [FIN_Z0 + (FIN.b - FIN_Z0) * 0 + y for y in FIN.stations() if y >= FIN_Z0 - 1e-6]
fy = [FIN_Z0] + [y for y in FIN.stations() if y > FIN_Z0 + 0.02]
mb.grid([FIN.ring(y) for y in fy], RED, cap0=True, cap1=True,
        matfn=lambda i, j: WHITE if 1.08 < (fy[i] + fy[i + 1]) / 2 < 1.3 else (BLUE if 1.0 < (fy[i] + fy[i + 1]) / 2 < 1.08 else RED))
parts.append(mb.obj("fin", sharp=50))


def surf_lines(S, spans, hinge, y0, y1, both=True, width=0.012, fin=False):
    for upper in (True, False):
        for sgn in ((1, -1) if both else (1,)):
            for y in spans:
                ribbon(decals, [S.surf(sgn * y, xc, upper) for xc in np.linspace(hinge, 0.995, 10)], width, LINE)
            ribbon(decals, [S.surf(sgn * y, hinge, upper) for y in np.linspace(y0, y1, 14)], width * 1.3, LINE)


surf_lines(WING, (1.0, 2.25, 3.25), 0.72, 1.0, 3.25)        # flaps and ailerons
surf_lines(HTAIL, (0.3, 1.25), 0.66, 0.3, 1.25)             # elevators
surf_lines(FIN, (0.62, 1.5), 0.64, 0.62, 1.5, both=False)   # rudder
# the wing's root rib and a mid rib, with rivets; the wing-walk; fuel caps
mb = MB()
for sgn in (1, -1):
    for y in (0.78, 2.25):
        ribbon(decals, [WING.surf(sgn * y, xc, True) for xc in np.linspace(0.04, 0.72, 12)], 0.01, LINE)
        for xc in np.linspace(0.08, 0.68, 11):
            p, n = WING.surf(sgn * (y + 0.035), xc, True); rivet(mb, p, n, WHITE)
    for xc in np.linspace(0.3, 0.7, 2):
        pass
    ribbon(decals, [WING.surf(sgn * 0.98, xc, True) for xc in np.linspace(0.3, 0.9, 10)], 0.34, WALK, lift=0.003)
    p, n = WING.surf(sgn * 1.75, 0.3, True)
    mb.lathe([(0.062, 0.0), (0.062, 0.008), (0.045, 0.014), (0.0, 0.014)], CHROME, n=16, axis="z", origin=tuple(p))
    mb.lathe([(0.03, 0.014), (0.026, 0.024), (0.0, 0.024)], RED, n=12, axis="z", origin=tuple(p))
    # navigation lights in the tips
    c, le, z = WING.at(sgn * 3.96)
    mb.ico(0.05, L_GREEN if sgn < 0 else L_RED, loc=(sgn * 4.03, le + c * 0.45, z + 0.02), sub=2, scale=(0.8, 1.6, 0.8))
# the beacon, the tail light, the antenna, the pitot
c, le, z = FIN.at(1.66)
mb.lathe([(0.04, 0.0), (0.045, 0.02), (0.036, 0.06), (0.0, 0.075)], L_RED, n=14, axis="z", origin=(0, le + c * 0.5, 1.705))
mb.ico(0.035, L_WHITE, loc=(0, 5.5, 0.455), sub=2)
mb.prism([(0.0, 0.0), (0.16, 0.0), (0.2, 0.24), (0.13, 0.24)], -0.008, 0.008, WHITE, bevel=0.004, M=Matrix.Translation((0, 3.5, fus_top(3.5, 0) - 0.02)) @ Matrix(((0, 0, 1, 0), (1, 0, 0, 0), (0, 1, 0, 0), (0, 0, 0, 1))))
p, n = WING.surf(-2.9, 0.25, False)
mb.tube([tuple(p + np.array([0, 0, 0.01])), tuple(p + np.array([0, 0, -0.09])), tuple(p + np.array([0, -0.06, -0.11])), tuple(p + np.array([0, -0.5, -0.11]))], [0.016, 0.016, 0.014, 0.011], ALU, n=8)
parts.append(mb.obj("bits", sharp=45))

# ---------------- the canopy, its frame, the cockpit ----------------
mb = MB()
cts = np.concatenate([np.linspace(0, 0.2, 9), np.linspace(0.2, 0.8, 20)[1:], np.linspace(0.8, 1, 9)[1:]])
cbs = np.linspace(0, math.pi, 29)
mb.grid([[can_pt(t, b) for b in cbs] for t in cts], GLASS, closed_v=False)
glass = mb.obj("glass", sharp=180)

mb = MB()
for sgn in (0.0, math.pi):   # the sill rails
    mb.tube([can_pt(t, sgn) for t in np.linspace(0.015, 0.985, 44)], 0.03, ALU, n=10, squash=0.75)
for t, r in ((0.215, 0.03), (0.6, 0.026)):   # the windshield bow and the rear bow
    mb.tube([can_pt(t, b) for b in np.linspace(0, math.pi, 30)], r, ALU, n=10, squash=0.6)
mb.tube([can_pt(t, math.pi / 2) for t in np.linspace(0.6, 0.97, 14)], 0.022, ALU, n=8, squash=0.6)   # the spine behind
parts.append(mb.obj("frame", sharp=60))

mb = MB()
FL = -0.22   # the floor
# the tub: walls up to the sill (seen only through the glass)
tub = []
for s in np.linspace(1.5, 3.0, 26):
    t = (s - C0) / (C1 - C0)
    ho = can_w(t) / 2                    # the rail
    hi = max(0.1, ho - 0.1)              # the sill's inner edge: it lies just over the skin and hides the cut
    zo, zi = can_base(t) + 0.02, fus_top(s, hi) + 0.008
    tub.append([(-ho, s, zo), (-hi, s, zi), (-hi * 0.94, s, FL), (hi * 0.94, s, FL), (hi, s, zi), (ho, s, zo)])
mb.grid(tub, INTERIOR, closed_v=False)
for e in (tub[0], tub[-1]):
    mb.grid([[e[1], e[4]], [e[2], e[3]]], INTERIOR, closed_v=False)
tubo = mb.obj("tub", sharp=30, recalc=False)
mb = MB()
# the seat
mb.box((0.5, 0.5, 0.13), LEATHER, loc=(0, 2.42, FL + 0.2), bevel=0.05, seg=3)
mb.box((0.5, 0.13, 0.62), LEATHER, loc=(0, 2.72, FL + 0.52), rot=(math.radians(-14), 0, 0), bevel=0.05, seg=3)
mb.box((0.28, 0.1, 0.2), LEATHER, loc=(0, 2.83, FL + 0.93), rot=(math.radians(-14), 0, 0), bevel=0.04, seg=3)
mb.box((0.56, 0.56, 0.12), DARKM, loc=(0, 2.44, FL + 0.08), bevel=0.02)
# the instrument panel under its coaming, six gauges, the stick and the throttle
zp = fus_top(1.74, 0) - 0.17
mb.box((0.74, 0.05, 0.3), INTERIOR, loc=(0, 1.76, zp), bevel=0.02)
mb.box((0.6, 0.24, 0.04), NAVY, loc=(0, 1.72, zp + 0.16), bevel=0.015)
mb.box((0.5, 0.2, 0.03), INTERIOR, loc=(0, 2.97, fus_top(2.97, 0) - 0.0), bevel=0.012)   # the shelf behind the seat
for gx, gz, gr in ((-0.24, 0.05, 0.05), (-0.11, 0.05, 0.05), (0.02, 0.05, 0.05), (-0.24, -0.07, 0.04), (-0.11, -0.07, 0.04), (0.02, -0.07, 0.04), (0.2, 0.0, 0.07)):
    mb.lathe([(gr, 0.0), (gr, 0.012), (gr * 0.85, 0.016), (0.0, 0.016)], GAUGE, n=16, axis="y", origin=(gx, 1.786, zp + gz),
             matfn=lambda i, j: CHROME if i < 1 else GAUGE)
mb.tube([(0, 2.02, FL), (0, 2.06, FL + 0.3), (0, 2.1, FL + 0.42)], 0.016, ALU, n=8)
mb.ico(0.035, RUBBER, loc=(0, 2.1, FL + 0.44), sub=2, scale=(1, 1, 1.5))
mb.tube([(0.3, 1.8, zp - 0.12), (0.3, 1.9, zp - 0.1)], 0.01, ALU, n=6)
mb.ico(0.025, RED, loc=(0.3, 1.91, zp - 0.1), sub=1)
parts.append(mb.obj("cockpit", sharp=40, weighted=True))

# ---------------- the undercarriage ----------------
GZ = -1.28   # the ground
mb = MB()
# nose leg
NS, NR = 0.74, 0.2
mb.tube([(0, NS + 0.05, -0.55), (0, NS + 0.02, -0.8)], 0.042, WHITE, n=12)
mb.tube([(0, NS + 0.02, -0.78), (0, NS, -0.93)], 0.028, CHROME, n=12)
mb.box((0.26, 0.07, 0.06), ALU, loc=(0, NS, -0.91), bevel=0.015)
for sx in (1, -1):
    mb.tube([(sx * 0.105, NS, -0.91), (sx * 0.105, NS, GZ + NR)], 0.022, ALU, n=8)
mb.tube([(-0.125, NS, GZ + NR), (0.125, NS, GZ + NR)], 0.018, DARKM, n=8)
mb.tube([(0, NS + 0.02, -0.8), (0, NS + 0.11, -0.86), (0, NS + 0.02, -0.93)], 0.012, DARKM, n=6)   # the scissor link
mb.lathe([(0.0, -0.03), (0.05, -0.03), (0.055, 0.0), (0.05, 0.012), (0.0, 0.012)], L_WHITE, n=16, axis="y", origin=(0, NS - 0.03, -0.7),
         matfn=lambda i, j: CHROME if i < 2 else L_WHITE)
tyre(mb, 0, NS, GZ + NR, NR, 0.07)
# main legs
MS, MR, MX = 2.5, 0.27, 1.32
for sx in (1, -1):
    top = WING.surf(sx * 1.18, 0.42, False)[0]
    mb.tube([(sx * 1.18, MS, top[2] + 0.03), (sx * 1.21, MS, -0.78)], [0.06, 0.05], WHITE, n=12)
    mb.tube([(sx * 1.21, MS, -0.76), (sx * 1.225, MS, GZ + MR + 0.0)], 0.032, CHROME, n=12)
    mb.tube([(sx * 1.2, MS, GZ + MR), (sx * (MX + 0.02), MS, GZ + MR)], 0.03, DARKM, n=10)
    mb.tube([(sx * 1.21, MS + 0.02, -0.76), (sx * 1.21, MS + 0.13, -0.87), (sx * 1.223, MS + 0.03, -0.97)], 0.013, DARKM, n=6)
    mb.lathe([(0.0, 0.0), (0.16, 0.0), (0.16, 0.012), (0.0, 0.012)], DARKM, n=20, axis="x", origin=(sx * (MX - 0.12) - 0.006, MS, GZ + MR))   # brake disc
    mb.box((0.03, 0.1, 0.07), RED, loc=(sx * (MX - 0.12), MS - 0.11, GZ + MR + 0.06), bevel=0.01)                                          # caliper
    tyre(mb, sx * MX, MS, GZ + MR, MR, 0.1)
# exhausts
for sx in (1, -1):
    pts = [(sx * 0.3, 0.42, -0.4), (sx * 0.36, 0.52, -0.53), (sx * 0.39, 0.7, -0.62), (sx * 0.4, 1.02, -0.66)]
    mb.tube(pts, [0.05, 0.05, 0.048, 0.05], DARKM, n=12, cap=False)
    mb.tube([pts[-1], (sx * 0.4, 0.9, -0.655)], 0.04, INTERIOR, n=10)
    mb.tube([(sx * 0.4, 0.99, -0.66), (sx * 0.4, 1.03, -0.661)], 0.057, CHROME, n=12)
parts.append(mb.obj("gear", sharp=40, weighted=False))

# chocks at the main wheels (they stay on the ground)
mb = MB()
AX = Matrix(((0, 0, 1, 0), (1, 0, 0, 0), (0, 1, 0, 0), (0, 0, 0, 1)))   # prism (u, v, w) -> (x = w, s = u, z = v)
for sx in (1, -1):
    for sy in (1, -1):
        mb.prism([(sy * 0.44, 0.0), (sy * 0.215, 0.0), (sy * 0.215, 0.14), (sy * 0.44, 0.045)], -0.14, 0.14, YELLOW, bevel=0.014,
                 M=Matrix.Translation((sx * MX, MS, GZ)) @ AX)
    mb.tube([(sx * (MX + 0.16), MS - 0.33, GZ + 0.05), (sx * (MX + 0.2), MS - 0.1, GZ + 0.012), (sx * (MX + 0.2), MS + 0.1, GZ + 0.012), (sx * (MX + 0.16), MS + 0.33, GZ + 0.05)], 0.009, RUBBER, n=6)   # the rope between them
chocks = mb.obj("chocks", sharp=40)

# ---- the emblem: a yellow star on a blue disc, on each wing and each side of the fuselage ----
def emblem(at, r):
    """at(u, v) -> (point, normal) for offsets in metres from the emblem's middle"""
    ring = [at(r * math.cos(a), r * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 29)[:-1]]
    c = at(0, 0)
    for i in range(len(ring)):
        (p0, n0), (p1, n1) = ring[i], ring[(i + 1) % len(ring)]
        decals.quad([tuple(c[0] + c[1] * 0.004), tuple(p0 + n0 * 0.004), tuple(p1 + n1 * 0.004)], BLUE)
    star = [at(rr * math.sin(k * math.pi / 5), rr * math.cos(k * math.pi / 5)) for k, rr in ((k, r * (0.78 if k % 2 == 0 else 0.32)) for k in range(10))]
    for i in range(10):
        (p0, n0), (p1, n1) = star[i], star[(i + 1) % 10]
        decals.quad([tuple(c[0] + c[1] * 0.007), tuple(p0 + n0 * 0.007), tuple(p1 + n1 * 0.007)], YELLOW)


for sgn in (1, -1):
    c_w = WING.at(sgn * 2.72)[0]
    emblem(lambda u, v, sgn=sgn, c_w=c_w: WING.surf(sgn * 2.72 + u * sgn, min(0.98, max(0.02, 0.4 - v / c_w)), True), 0.44)
    A0 = math.radians(33 if sgn > 0 else 147)
    rad = fus_params(t_of_s(3.62))[1] / 2
    emblem(lambda u, v, sgn=sgn, A0=A0, rad=rad: fus_surf(3.62 - u * sgn, A0 + sgn * v / (rad * 1.25)), 0.27)

decalo = decals.obj("decals", sharp=180, recalc=False)
# (the fans above may be wound either way: the page draws the decals two-sided)

body = lpb.join(parts + [tubo], "body")
objs = [body, decalo, glass, prop, chocks]
# move: wing quarter chord over the origin, tyres on z = 0
T = Matrix.Translation((0, -2.0, -GZ))
for o in objs:
    o.data.transform(T)
lpb.set_origin(prop, (0, HUB - 2.0, -GZ))

# AO: the glass must not shadow the cockpit, the prop turns (its own AO only)
glass.hide_render = True
decalo.hide_render = True
lpb.bake_ao([body, chocks], samples=64, distance=1.4, ground_z=0.0, ao_floor=0.3)
body.hide_render = True
lpb.bake_ao([prop], samples=32, distance=0.5)
body.hide_render = False; glass.hide_render = False; decalo.hide_render = False

lpb.export(os.path.join(lpb.OUT, "plane.glb"), objs)
tris = sum(len(p.vertices) - 2 for o in objs for p in o.data.polygons)
print("TRIS", tris, {o.name: len(o.data.polygons) for o in objs})

if PREVIEW:
    bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, 0))
    g = bpy.context.active_object; g.data.materials.append(mat("ground", (0.25, 0.25, 0.26), 0.7))
    lpb.preview(os.path.join(PREVIEW, "plane_a.png"), (-3.2, 9.5, 1.9), (0.5, -2, 1.3), sun=(-0.5, -0.8, 0.25), lens=40)     # the chase view
    lpb.preview(os.path.join(PREVIEW, "plane_b.png"), (-4.2, -6.0, 1.7), (0, 0.2, 1.2), sun=(-0.6, -0.5, 0.5))
    lpb.preview(os.path.join(PREVIEW, "plane_c.png"), (2.2, 3.0, 0.5), (1.0, 0.2, 0.7), sun=(-0.6, -0.5, 0.5), lens=35)         # the undercarriage
