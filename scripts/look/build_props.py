# The showpiece's airfield kit: hangar, control tower, fuel truck, lights, cones, fence, crates, trees and bushes.
# Original designs, bevelled, AO baked into vertex colours (tint x AO where a face is tinted). Each prop is one object
# at the origin, standing on z = 0, its front toward -Y (three's +Z). The page places and instances them.
#   /Applications/Blender-4.2.app/Contents/MacOS/Blender -b -P scripts/look/build_props.py [-- --preview DIR]
import bpy, math, os, sys
import numpy as np
from mathutils import Vector, Matrix
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lpb
from lpb import MB, mat

lpb.reset()
PREVIEW = sys.argv[sys.argv.index("--preview") + 1] if "--preview" in sys.argv else None
lpb.VCOL_PREVIEW = bool(PREVIEW)   # a preview shows the baked vertex colour too
R = math.radians

CREAM = mat("wall_cream", (0.86, 0.8, 0.68), 0.75)
CONC = mat("concrete", (0.62, 0.6, 0.56), 0.85)
STEEL = mat("roof_steel", (0.62, 0.68, 0.72), 0.42, 0.7)
TEAL = mat("paint_teal", (0.07, 0.38, 0.4), 0.5)
RED = mat("paint_red2", (0.66, 0.1, 0.06), 0.5)
WHITE = mat("paint_white2", (0.88, 0.87, 0.83), 0.5)
MUST = mat("paint_mustard", (0.85, 0.55, 0.08), 0.42, coat=0.6)
ORANGE = mat("paint_orange", (0.9, 0.3, 0.04), 0.55)
DARK = mat("dark", (0.05, 0.055, 0.06), 0.8)
GLASSD = mat("glass_dark", (0.05, 0.12, 0.16), 0.08, 0.0)
GLASST = mat("glass_tower", (0.1, 0.3, 0.34), 0.06, 0.0)
CHROME = mat("chrome", (0.85, 0.85, 0.87), 0.18, 1)
METAL = mat("metal_grey", (0.4, 0.42, 0.44), 0.45, 0.8)
RUBBER = mat("rubber", (0.025, 0.025, 0.028), 0.85)
WOOD = mat("wood", (0.5, 0.33, 0.17), 0.75)
BARK = mat("bark", (0.27, 0.17, 0.1), 0.9)
LEAF_A = mat("leaf_a", (0.16, 0.4, 0.09), 0.8)
LEAF_B = mat("leaf_b", (0.25, 0.47, 0.1), 0.8)
LEAF_P = mat("leaf_pine", (0.07, 0.27, 0.13), 0.8)
L_WARM = mat("lamp_warm", (1, 0.85, 0.6), 0.3, emit=(1, 0.75, 0.4), emit_strength=5)
L_RED = mat("lamp_red", (0.4, 0, 0), 0.3, emit=(1, 0.06, 0.03), emit_strength=6)
L_BLUE = mat("lamp_blue", (0, 0.1, 0.4), 0.3, emit=(0.1, 0.35, 1), emit_strength=6)
L_GREEN = mat("lamp_green", (0, 0.4, 0.1), 0.3, emit=(0.1, 1, 0.3), emit_strength=6)
L_AMBER = mat("lamp_amber", (0.5, 0.25, 0), 0.3, emit=(1, 0.5, 0.05), emit_strength=6)
L_WIN = mat("window_lit", (0.9, 0.8, 0.55), 0.3, emit=(1, 0.78, 0.45), emit_strength=2.5)

PROPS = []


def done(mb, name, sharp=42, weighted=True, extra=None, ao_dist=2.0):
    o = mb.obj(name, sharp=sharp, weighted=weighted)
    PROPS.append((o, ao_dist))
    return o


def window(mb, x, y, z, w, h, face="-y", glass=GLASSD, frame=WHITE, depth=0.12):
    """a framed window let into a wall: the wall's outside is at (x, y, z); face is the wall's outward normal"""
    ax = {"-y": (1, 0, 0, 0, -1, 0), "+y": (-1, 0, 0, 0, 1, 0), "+x": (0, 1, 0, 1, 0, 0), "-x": (0, -1, 0, -1, 0, 0)}[face]
    u = Vector(ax[:3]); n = Vector(ax[3:])
    c = Vector((x, y, z))
    rz = math.atan2(u.y, u.x)
    mb.box((w + 0.24, 0.16, h + 0.24), frame, loc=tuple(c + n * 0.02), rot=(0, 0, rz), bevel=0.04)
    mb.box((w, 0.2, h), glass, loc=tuple(c + n * 0.03), rot=(0, 0, rz), bevel=0.02)
    mb.box((w + 0.4, 0.26, 0.1), frame, loc=tuple(c + n * 0.05 - Vector((0, 0, h / 2 + 0.14))), rot=(0, 0, rz), bevel=0.03)


# ---------------- the hangar ----------------
def hangar():
    mb = MB()
    W, D, HW, HT = 26.0, 30.0, 4.6, 11.2
    arc = lambda f, k=1.0: (-(W / 2) * k * math.copysign(abs(math.cos(f)) ** 0.9, math.cos(f)), HW + (HT - HW) * k * abs(math.sin(f)) ** 0.9)
    fs = np.linspace(0, math.pi, 33)
    # the corrugated arch (ribs run over the roof), and a dark liner inside it
    ys = np.arange(-D / 2, D / 2 + 0.01, 0.5)
    rows = [[(arc(f, 1.0 + (0.007 if i % 2 else 0))[0], y, arc(f, 1.0 + (0.007 if i % 2 else 0))[1]) for f in fs] for i, y in enumerate(ys)]
    mb.grid(rows, STEEL, closed_v=False)
    mb.grid([[(arc(f, 0.97)[0], y, arc(f, 0.97)[1]) for f in fs] for y in (-D / 2 + 0.5, D / 2 - 0.2)], DARK, closed_v=False)
    # side walls, plinth
    for sx in (1, -1):
        mb.box((0.5, D, HW + 0.3), CREAM, loc=(sx * (W / 2 - 0.15), 0, HW / 2), bevel=0.08)
        mb.box((0.8, D + 0.4, 0.7), CONC, loc=(sx * (W / 2 - 0.1), 0, 0.35), bevel=0.1)
        mb.box((0.36, D + 0.3, 0.3), WHITE, loc=(sx * (W / 2 + 0.02), 0, HW + 0.1), bevel=0.08)       # the gutter
        for y in (-D / 2 + 1.2, D / 2 - 1.2):
            mb.tube([(sx * (W / 2 + 0.18), y, HW), (sx * (W / 2 + 0.18), y, 0.1)], 0.1, WHITE, n=8)   # downpipes
        for y in np.arange(-10.5, 10.6, 5.25):
            window(mb, sx * (W / 2 + 0.1), y, 2.9, 2.2, 1.3, face="+x" if sx > 0 else "-x")
    # the back wall and the front gable with its door opening
    gable = [arc(f, 1.0) for f in fs]
    mb.prism(gable, -0.2, 0.2, CREAM, bevel=0.0, M=Matrix.Translation((0, D / 2 - 0.25, 0)) @ Matrix.Rotation(R(90), 4, "X"))
    DW, DH = 17.0, 7.4
    front = [(-W / 2, 0)] + [(-W / 2 + 0.01, HW)] + [arc(f, 1.0) for f in fs[1:-1]] + [(W / 2 - 0.01, HW), (W / 2, 0), (DW / 2, 0), (DW / 2, DH), (-DW / 2, DH), (-DW / 2, 0)]
    mb.prism(front, -0.25, 0.25, CREAM, bevel=0.0, M=Matrix.Translation((0, -D / 2 + 0.3, 0)) @ Matrix.Rotation(R(90), 4, "X"))
    # the gable's trim: an arch band, a stripe, a round vent, a lamp
    mb.tube([(arc(f, 1.0)[0], -D / 2 - 0.02, arc(f, 1.0)[1]) for f in fs], 0.28, WHITE, n=8, squash=0.7)
    mb.box((DW + 1.2, 0.5, 0.5), TEAL, loc=(0, -D / 2 - 0.05, DH + 0.3), bevel=0.1)
    mb.box((DW + 1.6, 0.3, 0.16), METAL, loc=(0, -D / 2 - 0.3, DH + 0.02), bevel=0.04)                # the door rail
    mb.lathe([(1.25, 0.0), (1.25, 0.25), (1.05, 0.3), (1.0, 0.12), (0.0, 0.12)], WHITE, n=24, axis="y", origin=(0, -D / 2 - 0.32, 9.2))
    for k in range(-3, 4):
        mb.box((1.9, 0.08, 0.1), METAL, loc=(0, -D / 2 - 0.2, 9.2 + k * 0.26), bevel=0.02)
    for x in (-6, 0, 6):
        mb.tube([(x, -D / 2 - 0.1, DH + 0.9), (x, -D / 2 - 0.7, DH + 1.05), (x, -D / 2 - 0.9, DH + 0.85)], 0.05, METAL, n=6)
        mb.lathe([(0.0, 0.16), (0.2, 0.12), (0.3, -0.06), (0.26, -0.08), (0.0, -0.08)], L_WARM, n=12, axis="z", origin=(x, -D / 2 - 0.9, DH + 0.75),
                 matfn=lambda i, j: METAL if i < 2 else L_WARM)
    # the doors: two leaves slid apart, ribbed, each with a row of windows
    for sx, off in ((1, 5.9), (-1, 6.9)):
        cx = sx * off
        mb.box((5.6, 0.22, DH - 0.1), TEAL, loc=(cx, -D / 2 - 0.3, DH / 2), bevel=0.06)
        for k in range(-2, 3):
            mb.box((0.14, 0.3, DH - 0.5), TEAL, loc=(cx + k * 1.1, -D / 2 - 0.34, DH / 2), bevel=0.04)
        mb.box((5.6, 0.3, 0.5), METAL, loc=(cx, -D / 2 - 0.32, 0.3), bevel=0.06)
        for k in (-1.65, -0.55, 0.55, 1.65):
            mb.box((0.78, 0.34, 0.9), GLASSD, loc=(cx + k, -D / 2 - 0.3, 5.3), bevel=0.05)
    # inside: floor, a workbench, drums, a tool chest, crates (dim shapes in the door's gap)
    mb.box((W - 1, D - 1, 0.1), CONC, loc=(0, 0, 0.03), bevel=0.0)
    mb.box((4.0, 1.2, 1.0), WOOD, loc=(-3.5, 6, 0.55), bevel=0.06)
    mb.box((1.3, 0.8, 1.5), RED, loc=(2.5, 7, 0.8), bevel=0.08)
    for k, (x, y) in enumerate(((1.0, 4.0), (1.9, 4.3), (-0.5, 9.0))):
        mb.lathe([(0.0, 0), (0.42, 0), (0.44, 0.05), (0.42, 0.4), (0.45, 0.42), (0.42, 0.46), (0.42, 0.8), (0.45, 0.83), (0.42, 0.87), (0.42, 1.2), (0.38, 1.22), (0.0, 1.22)],
                 TEAL if k != 1 else MUST, n=16, axis="z", origin=(x, y, 0.08))
    # roof vents and a lean-to office on the left
    for y in (-8, 0, 8):
        mb.lathe([(0.5, 0), (0.5, 0.5), (0.8, 0.6), (0.75, 1.0), (0.3, 1.25), (0.0, 1.3)], METAL, n=14, axis="z", origin=(0, y, HT - 0.12))
    ox = -W / 2 - 3.2
    mb.box((6.4, 9.0, 3.4), CREAM, loc=(ox, -8, 1.7), bevel=0.12)
    mb.box((7.0, 9.6, 0.3), TEAL, loc=(ox, -8, 3.5), rot=(0, R(-4), 0), bevel=0.08)
    mb.box((1.2, 0.2, 2.3), TEAL, loc=(ox - 1.6, -12.55, 1.15), bevel=0.05)
    mb.ico(0.06, CHROME, loc=(ox - 1.2, -12.7, 1.15), sub=1)
    window(mb, ox + 1.2, -12.5, 2.0, 1.9, 1.2, face="-y", glass=L_WIN)
    window(mb, ox - 3.2, -8, 2.0, 2.4, 1.2, face="-x")
    mb.box((1.6, 0.9, 0.12), CONC, loc=(ox - 1.6, -13.0, 0.06), bevel=0.03)
    done(mb, "hangar", ao_dist=5.0)


# ---------------- the control tower ----------------
def tower():
    mb = MB()
    oct_ = lambda r, z, n=8, ph=R(22.5): [(r * math.cos(ph + k * 2 * math.pi / n), r * math.sin(ph + k * 2 * math.pi / n), z) for k in range(n)]
    # the base building
    mb.box((10, 9, 4.2), CREAM, loc=(0, 0, 2.1), bevel=0.2, seg=3)
    mb.box((10.5, 9.5, 0.45), WHITE, loc=(0, 0, 4.3), bevel=0.12)
    mb.box((10.3, 9.3, 0.6), CONC, loc=(0, 0, 0.3), bevel=0.1)
    mb.box((1.5, 0.3, 2.5), TEAL, loc=(-2.6, -4.55, 1.5), bevel=0.06)
    mb.box((2.2, 1.5, 0.14), TEAL, loc=(-2.6, -5.1, 2.95), rot=(R(8), 0, 0), bevel=0.04)
    mb.box((2.3, 1.2, 0.3), CONC, loc=(-2.6, -5.0, 0.15), bevel=0.05)
    for x in (0.4, 3.0):
        window(mb, x, -4.5, 2.3, 1.6, 1.3, face="-y", glass=L_WIN if x < 1 else GLASSD)
    for y in (-2, 2):
        window(mb, 5.0, y, 2.3, 1.6, 1.3, face="+x"); window(mb, -5.0, y, 2.3, 1.6, 1.3, face="-x")
    mb.box((1.4, 1.4, 1.0), METAL, loc=(3.2, 2.6, 5.0), bevel=0.1)       # roof plant
    mb.lathe([(0.45, 0), (0.45, 0.2), (0.3, 0.3), (0.0, 0.3)], METAL, n=12, axis="z", origin=(3.2, 2.6, 5.5))
    # the shaft: eight-sided, tapering, with slit windows
    zs = [4.4, 6, 9, 12, 14.6]
    rs = [2.9, 2.7, 2.45, 2.3, 2.25]
    mb.grid([oct_(r, z) for r, z in zip(rs, zs)], CREAM)
    for z in (6.5, 9.2, 11.9):
        for a in (R(-90), R(0), R(180)):
            r = np.interp(z, zs, rs) * math.cos(R(22.5))
            c = Vector((math.cos(a) * r, math.sin(a) * r, z))
            mb.box((0.2, 0.6, 1.5), GLASSD, loc=tuple(c), rot=(0, 0, a), bevel=0.05)
            mb.box((0.14, 0.9, 1.8), WHITE, loc=tuple(c * 0.985), rot=(0, 0, a), bevel=0.05)
    # the collar: red and white checks, flaring out to the deck
    zc = [14.6, 15.2, 16.2, 16.6]
    rc = [2.25, 2.4, 4.3, 4.6]
    n16 = lambda r, z: oct_(r, z, 16, R(11.25))
    mb.grid([n16(r, z) for r, z in zip(rc, zc)], WHITE, matfn=lambda i, j: (RED if (j + i) % 2 == 0 else WHITE) if i < 2 else WHITE)
    mb.lathe([(4.6, 16.6), (4.9, 16.65), (4.9, 16.95), (0.0, 16.95)], CONC, n=16, axis="z")
    # the railing
    for k in range(16):
        a = R(11.25) + k * math.pi / 8
        mb.tube([(4.7 * math.cos(a), 4.7 * math.sin(a), 16.9), (4.7 * math.cos(a), 4.7 * math.sin(a), 17.95)], 0.045, WHITE, n=6)
    for z in (17.45, 17.95):
        mb.tube([(4.7 * math.cos(a), 4.7 * math.sin(a), z) for a in np.linspace(0, 2 * math.pi, 49)[:-1]] + [(4.7, 0, z)], 0.04 if z < 17.9 else 0.06, WHITE, n=6, cap=False)
    # the cab: glass leaning out, posts on the corners, a sill and a header
    r0, r1, z0, z1 = 3.3, 3.95, 17.0, 19.7
    mb.grid([oct_(r0, z0), oct_(r1, z1)], GLASST)
    mb.grid([oct_(r0 + 0.12, 16.95), oct_(r0 + 0.2, 17.75)], WHITE)
    for k in range(8):
        a = R(22.5) + k * math.pi / 4
        mb.tube([((r0 + 0.04) * math.cos(a), (r0 + 0.04) * math.sin(a), z0), ((r1 + 0.04) * math.cos(a), (r1 + 0.04) * math.sin(a), z1)], 0.11, WHITE, n=6)
    mb.lathe([(2.6, 17.9), (2.6, 18.5), (0.0, 18.5)], DARK, n=8, axis="z")        # the consoles inside
    mb.lathe([(2.3, 18.5), (2.3, 18.56), (2.0, 18.56)], L_WIN, n=8, axis="z")     # their glow
    # the roof, the mast, the beacon
    mb.grid([oct_(r1 + 0.05, z1 - 0.05), oct_(r1 + 0.75, z1 + 0.05), oct_(r1 + 0.75, z1 + 0.5), oct_(r1 + 0.3, z1 + 0.75), oct_(1.2, z1 + 1.35)], TEAL, cap1=True)
    mb.tube([(0, 0, z1 + 1.3), (0, 0, z1 + 5.4)], [0.14, 0.06], WHITE, n=8)
    for z, w in ((z1 + 3.0, 1.2), (z1 + 3.9, 0.8)):
        mb.tube([(-w, 0, z), (w, 0, z)], 0.035, WHITE, n=6); mb.tube([(0, -w, z + 0.2), (0, w, z + 0.2)], 0.035, WHITE, n=6)
    mb.ico(0.2, L_RED, loc=(0, 0, z1 + 5.5), sub=2)
    mb.lathe([(0.3, 0), (0.3, 0.5), (0.2, 0.6), (0.0, 0.6)], METAL, n=12, axis="z", origin=(-2.4, 1.6, z1 + 0.9))
    mb.lathe([(0.0, 0), (0.28, 0.02), (0.3, 0.3), (0.0, 0.42)], L_GREEN, n=12, axis="z", origin=(-2.4, 1.6, z1 + 1.5))
    done(mb, "tower", ao_dist=4.0)
    # the radar: turns (its own object, origin on its axis)
    mb = MB()
    mb.tube([(0, 0, 0), (0, 0, 0.9)], 0.16, METAL, n=10)
    xs = np.linspace(-1.9, 1.9, 13)
    mb.grid([[(x, 0.28 * (x / 1.9) ** 2 - 0.2, z) for x in xs] for z in (0.9, 1.2, 1.5, 1.8)], WHITE, closed_v=False)
    mb.grid([[(x, 0.28 * (x / 1.9) ** 2 - 0.14, z) for x in xs] for z in (1.8, 1.5, 1.2, 0.9)], ORANGE, closed_v=False)
    mb.box((0.3, 0.5, 0.3), METAL, loc=(0, 0.1, 1.0), bevel=0.05)
    o = mb.obj("radar", sharp=40)
    PROPS.append((o, 1.0))


# ---------------- the fuel truck ----------------
def truck():
    mb = MB()
    # chassis and wheels (front toward -Y)
    mb.box((2.0, 7.4, 0.35), DARK, loc=(0, 0.2, 0.85), bevel=0.06)
    for y in (-2.5, 1.5, 2.75):
        for sx in (1, -1):
            lpb.wheel(mb, sx * 1.02, y, 0.52, 0.52, 0.2, RUBBER, CHROME, n=20)
            # mudguards
            g = [(sx * 1.05, y + 0.72 * math.cos(f), 0.5 + 0.72 * math.sin(f)) for f in np.linspace(R(20), R(160), 9)]
            mb.grid([[(p[0] - 0.24, p[1], p[2]), (p[0] + 0.24, p[1], p[2])] for p in g] + [[(p[0] - 0.24, p[1], p[2] + 0.05), (p[0] + 0.24, p[1], p[2] + 0.05)] for p in g[::-1]], DARK, closed_v=False, closed_u=True)
    # the cab: chunky, with a raked screen
    cab = [(-3.55, 1.05), (-3.6, 1.9), (-3.42, 2.2), (-3.0, 3.05), (-2.7, 3.2), (-1.5, 3.2), (-1.38, 3.05), (-1.38, 1.05)]
    mb.prism(cab, -1.2, 1.2, MUST, bevel=0.14, seg=3, M=Matrix(((0, 0, 1, 0), (1, 0, 0, 0), (0, 1, 0, 0), (0, 0, 0, 1))))
    scr = lambda x, y, z: (x, y, z)
    mb.box((2.02, 0.12, 0.82), GLASSD, loc=(0, -3.2, 2.62), rot=(R(-26), 0, 0), bevel=0.05)          # windscreen
    for sx in (1, -1):
        mb.box((0.1, 1.05, 0.72), GLASSD, loc=(sx * 1.19, -2.15, 2.6), bevel=0.04)                   # side glass
        mb.box((0.08, 0.5, 0.1), CHROME, loc=(sx * 1.22, -1.9, 2.05), bevel=0.02)                    # door handle
        mb.lathe([(0.0, 0), (0.17, 0.02), (0.19, 0.08), (0.15, 0.12), (0.0, 0.12)], L_WARM, n=14, axis="y", origin=(sx * 0.82, -3.72, 1.55),
                 matfn=lambda i, j: CHROME if i < 2 else L_WARM)
        mb.box((0.28, 0.08, 0.14), L_AMBER, loc=(sx * 0.84, -3.66, 1.25), bevel=0.02)
        mb.tube([(sx * 1.2, -3.1, 2.4), (sx * 1.5, -3.25, 2.5)], 0.03, DARK, n=6)
        mb.box((0.08, 0.26, 0.42), DARK, loc=(sx * 1.54, -3.27, 2.55), bevel=0.03)                   # mirrors
        mb.box((0.5, 0.9, 0.08), DARK, loc=(sx * 1.25, -2.3, 1.0), bevel=0.02)                       # steps
    mb.box((1.2, 0.1, 0.5), DARK, loc=(0, -3.62, 1.55), bevel=0.04)                                  # grille
    for k in range(4):
        mb.box((1.1, 0.14, 0.05), CHROME, loc=(0, -3.64, 1.38 + k * 0.11), bevel=0.015)
    mb.box((2.5, 0.3, 0.32), CHROME, loc=(0, -3.72, 0.95), bevel=0.08)                               # bumper
    mb.lathe([(0.0, 0), (0.13, 0), (0.13, 0.12), (0.09, 0.2), (0.0, 0.22)], L_AMBER, n=12, axis="z", origin=(0, -2.1, 3.2))
    # the tank: a round barrel with domed ends and bands, on cradles
    TR, T0, T1, TZ = 1.2, -1.05, 3.65, 2.3
    prof = [(0.0, T0 - 0.32), (0.5, T0 - 0.27), (0.95, T0 - 0.12), (TR, T0 + 0.12)]
    for k, y in enumerate(np.linspace(T0 + 0.6, T1 - 0.6, 4)):
        prof += [(TR, y - 0.09), (TR + 0.035, y - 0.07), (TR + 0.035, y + 0.07), (TR, y + 0.09)]
    prof += [(TR, T1 - 0.12), (0.95, T1 + 0.12), (0.5, T1 + 0.27), (0.0, T1 + 0.32)]
    f0 = len(mb.f)
    mb.lathe(prof, WHITE, n=28, axis="y", origin=(0, 0, TZ), matfn=lambda i, j: CHROME if (4 <= i < 20 and (i - 4) % 4 == 1) else WHITE)
    # a teal stripe along each side
    for sx in (1, -1):
        mb.box((0.06, T1 - T0 - 0.5, 0.34), TEAL, loc=(sx * (TR - 0.005), (T0 + T1) / 2, TZ), bevel=0.02)
    for y in (T0 + 0.5, (T0 + T1) / 2, T1 - 0.5):
        mb.box((1.9, 0.3, 0.6), DARK, loc=(0, y, 1.22), bevel=0.06)                                  # cradles
    mb.box((0.9, T1 - T0 - 0.6, 0.06), METAL, loc=(0, (T0 + T1) / 2, TZ + TR + 0.02), bevel=0.02)    # the walkway
    for y in (0.3, 2.3):
        mb.lathe([(0.34, 0), (0.34, 0.16), (0.28, 0.2), (0.0, 0.2)], CHROME, n=16, axis="z", origin=(0, y, TZ + TR - 0.02))
    for sx in (1, -1):                                                                               # the ladder at the back
        mb.tube([(sx * 0.3, T1 + 0.42, 0.9), (sx * 0.3, T1 + 0.42, TZ + 0.6), (sx * 0.3, T1 + 0.05, TZ + TR + 0.05)], 0.04, CHROME, n=6)
        mb.box((0.3, 0.1, 0.36), L_RED, loc=(sx * 0.85, 3.93, 1.05), bevel=0.03)
    for z in np.arange(1.2, TZ + 0.6, 0.4):
        mb.tube([(-0.3, T1 + 0.42, z), (0.3, T1 + 0.42, z)], 0.03, CHROME, n=6)
    # the hose reel and the pump box on the right side
    mb.box((0.5, 1.5, 0.75), MUST, loc=(1.0, 0.0, 1.05), bevel=0.06)
    mb.lathe([(0.0, -0.16), (0.36, -0.16), (0.36, -0.12), (0.24, -0.1), (0.24, 0.1), (0.36, 0.12), (0.36, 0.16), (0.0, 0.16)], DARK, n=16, axis="x", origin=(1.32, 0.0, 1.05),
             matfn=lambda i, j: RED if i in (1, 5) else DARK)
    mb.box((2.3, 0.2, 0.3), DARK, loc=(0, 3.9, 0.8), bevel=0.05)
    done(mb, "truck", ao_dist=1.5)


# ---------------- small things ----------------
def smalls():
    # runway edge light: a dome on a stake
    for name, lamp in (("light_edge", L_WARM), ("light_taxi", L_BLUE), ("light_end", L_RED), ("light_thr", L_GREEN)):
        mb = MB()
        mb.lathe([(0.0, 0), (0.22, 0), (0.2, 0.06), (0.07, 0.08), (0.06, 0.3), (0.12, 0.33), (0.13, 0.38), (0.0, 0.38)], MUST, n=12, axis="z")
        mb.lathe([(0.12, 0.38), (0.13, 0.46), (0.09, 0.56), (0.0, 0.6)], lamp, n=12, axis="z")
        done(mb, name, ao_dist=0.5)
    # cone
    mb = MB()
    mb.box((0.56, 0.56, 0.06), ORANGE, loc=(0, 0, 0.03), bevel=0.025)
    mb.lathe([(0.22, 0.05), (0.165, 0.3), (0.13, 0.46), (0.06, 0.78), (0.04, 0.82), (0.0, 0.83)], ORANGE, n=16, axis="z",
             matfn=lambda i, j: WHITE if i == 1 else ORANGE)
    done(mb, "cone", ao_dist=0.6)
    # fence post with rails (4 m bay; the page adds the mesh)
    mb = MB()
    mb.tube([(0, 0, 0), (0, 0, 2.25)], 0.055, METAL, n=8)
    mb.tube([(0, 0, 2.2), (0.0, -0.28, 2.5)], 0.04, METAL, n=6)
    mb.lathe([(0.0, 0), (0.16, 0), (0.14, 0.1), (0.0, 0.12)], CONC, n=8, axis="z")
    mb.tube([(0, 0, 2.15), (4, 0, 2.15)], 0.03, METAL, n=6)
    mb.tube([(0, 0, 0.12), (4, 0, 0.12)], 0.025, METAL, n=6)
    for k in range(3):
        mb.tube([(0, -0.09 - k * 0.09, 2.28 + k * 0.09), (4, -0.09 - k * 0.09, 2.28 + k * 0.09)], 0.008, METAL, n=4)
    done(mb, "fence", ao_dist=0.6)
    # windsock mast (the sock is the page's: it flies)
    mb = MB()
    mb.lathe([(0.0, 0), (0.4, 0), (0.36, 0.14), (0.12, 0.2), (0.0, 0.2)], CONC, n=12, axis="z")
    mb.tube([(0, 0, 0.15), (0, 0, 6.2)], [0.09, 0.06], WHITE, n=10)
    for z in (1.2, 2.4, 3.6, 4.8):
        mb.tube([(0, 0, z), (0, 0, z + 0.6)], 0.082 - z * 0.004, RED, n=10)
    mb.lathe([(0.0, 0.0), (0.1, 0.0), (0.1, 0.1), (0.0, 0.14)], METAL, n=10, axis="z", origin=(0, 0, 6.2))
    done(mb, "sockmast", ao_dist=0.8)
    # crate, barrel, pallet stack
    mb = MB()
    mb.box((1.0, 1.0, 0.9), WOOD, loc=(0, 0, 0.45), bevel=0.03)
    for sx in (1, -1):
        for sz in (0.1, 0.8):
            mb.box((1.06, 0.08, 0.14), WOOD, loc=(0, sx * 0.5, sz), bevel=0.02); mb.box((0.08, 1.06, 0.14), WOOD, loc=(sx * 0.5, 0, sz), bevel=0.02)
        mb.box((0.12, 0.08, 0.9), WOOD, loc=(sx * 0.44, -0.5, 0.45), bevel=0.02); mb.box((0.12, 0.08, 0.9), WOOD, loc=(sx * 0.44, 0.5, 0.45), bevel=0.02)
        mb.box((0.08, 0.12, 0.9), WOOD, loc=(0.5, sx * 0.44, 0.45), bevel=0.02); mb.box((0.08, 0.12, 0.9), WOOD, loc=(-0.5, sx * 0.44, 0.45), bevel=0.02)
    done(mb, "crate", ao_dist=0.6)
    for name, m in (("barrel_red", RED), ("barrel_teal", TEAL)):
        mb = MB()
        mb.lathe([(0.0, 0), (0.3, 0), (0.32, 0.04), (0.3, 0.3), (0.325, 0.32), (0.3, 0.35), (0.3, 0.6), (0.325, 0.62), (0.3, 0.65), (0.3, 0.9), (0.32, 0.92), (0.28, 0.93), (0.27, 0.9), (0.0, 0.9)], m, n=18, axis="z")
        mb.lathe([(0.0, 0.9), (0.04, 0.9), (0.04, 0.93), (0.0, 0.93)], CHROME, n=8, axis="z", origin=(0.16, 0, 0))
        done(mb, name, ao_dist=0.6)
    # a luggage cart: two bins of bags behind a tow bar
    mb = MB()
    mb.box((1.5, 2.6, 0.12), TEAL, loc=(0, 0, 0.55), bevel=0.04)
    for y in (-0.85, 0.85):
        for sx in (1, -1):
            lpb.wheel(mb, sx * 0.78, y, 0.24, 0.24, 0.09, RUBBER, CHROME, n=14)
    for sx in (1, -1):
        for y in (-1.25, 0, 1.25):
            mb.tube([(sx * 0.72, y, 0.6), (sx * 0.72, y, 1.5)], 0.03, TEAL, n=6)
        mb.tube([(sx * 0.72, -1.25, 1.5), (sx * 0.72, 1.25, 1.5)], 0.03, TEAL, n=6)
    mb.tube([(0, -1.3, 0.5), (0, -2.2, 0.4)], 0.035, DARK, n=6)
    bags = [((0.6, 0.9, 0.4), (-0.3, -0.6, 0.83), RED), ((0.55, 0.8, 0.5), (0.35, -0.55, 0.88), WOOD), ((0.7, 0.5, 0.35), (-0.2, 0.3, 0.8), MUST),
            ((0.6, 0.8, 0.45), (0.3, 0.7, 0.85), TEAL), ((0.5, 0.7, 0.3), (-0.25, 0.85, 0.78), DARK), ((0.5, 0.6, 0.3), (0.1, -0.3, 1.28), WHITE)]
    for sz, lc, m in bags:
        mb.box(sz, m, loc=lc, rot=(0, 0, R((lc[0] * 90) % 20 - 10)), bevel=0.07, seg=3)
    done(mb, "cart", ao_dist=0.8)
    # a floodlight pole for the apron
    mb = MB()
    mb.lathe([(0.0, 0), (0.35, 0), (0.3, 0.3), (0.0, 0.3)], CONC, n=10, axis="z")
    mb.tube([(0, 0, 0.2), (0, 0, 9.5)], [0.14, 0.08], METAL, n=10)
    mb.box((2.2, 0.16, 0.16), METAL, loc=(0, 0, 9.5), bevel=0.04)
    for x in (-0.8, 0, 0.8):
        mb.box((0.6, 0.3, 0.42), DARK, loc=(x, -0.18, 9.3), rot=(R(-35), 0, 0), bevel=0.05)
        mb.box((0.5, 0.06, 0.32), L_WARM, loc=(x, -0.3, 9.2), rot=(R(-35), 0, 0), bevel=0.02)
    done(mb, "floodlight", ao_dist=1.0)
    # a bench and a planter (the apron's edge)
    mb = MB()
    for k in range(4):
        mb.box((1.8, 0.12, 0.05), WOOD, loc=(0, -0.2 + k * 0.14, 0.46), bevel=0.015)
    for k in range(3):
        mb.box((1.8, 0.05, 0.11), WOOD, loc=(0, 0.3, 0.62 + k * 0.14), rot=(R(-10), 0, 0), bevel=0.015)
    for sx in (1, -1):
        mb.tube([(sx * 0.75, -0.25, 0), (sx * 0.75, -0.25, 0.44), (sx * 0.75, 0.28, 0.44), (sx * 0.75, 0.34, 0.95)], 0.03, DARK, n=6)
        mb.tube([(sx * 0.75, 0.25, 0), (sx * 0.75, 0.28, 0.44)], 0.03, DARK, n=6)
    done(mb, "bench", ao_dist=0.5)
    # the precision-approach lights: a low box of four lamps
    mb = MB()
    for k in range(4):
        x = (k - 1.5) * 0.9
        mb.tube([(x, 0, 0), (x, 0, 0.35)], 0.04, METAL, n=6)
        mb.box((0.6, 0.7, 0.3), MUST, loc=(x, 0, 0.5), bevel=0.05)
        mb.box((0.48, 0.06, 0.18), L_RED if k < 2 else L_WARM, loc=(x, -0.36, 0.5), bevel=0.02)
    done(mb, "papi", ao_dist=0.5)


# ---------------- trees and bushes ----------------
def trees():
    def blobtree(name, seed, h, spread, leaf, n=7, tall=1.0):
        rng = np.random.RandomState(seed)
        mb = MB()
        lean = rng.uniform(-0.25, 0.25, 2)
        pts = [(0, 0, 0), (lean[0] * 0.3, lean[1] * 0.3, h * 0.3), (lean[0], lean[1], h * 0.62)]
        mb.tube(pts, [0.26 * h / 6, 0.2 * h / 6, 0.14 * h / 6], BARK, n=8)
        mb.lathe([(0.42 * h / 6, 0), (0.3 * h / 6, 0.15), (0.26 * h / 6, 0.4)], BARK, n=8, axis="z")
        top = Vector((lean[0], lean[1], h * 0.74))
        mb.ico(spread * 0.62, leaf, loc=tuple(top), sub=3, scale=(1, 1, 0.85 * tall), noise=0.09, seed=seed)
        for k in range(n):
            a = k / n * 2 * math.pi + rng.uniform(0, 0.6)
            r = spread * rng.uniform(0.38, 0.62)
            c = top + Vector((math.cos(a) * r, math.sin(a) * r, rng.uniform(-0.28, 0.42) * spread * tall))
            mb.ico(spread * rng.uniform(0.32, 0.46), leaf, loc=tuple(c), sub=2, scale=(1, 1, 0.9 * tall), noise=0.1, seed=seed + k)
            if k % 3 == 0:
                mb.tube([pts[2], tuple(top + (c - top) * 0.5)], 0.07 * h / 6, BARK, n=6)
        done(mb, name, sharp=75, weighted=False, ao_dist=1.6)

    blobtree("tree_a", 3, 7.0, 3.3, LEAF_A, n=8)
    blobtree("tree_b", 11, 9.0, 3.0, LEAF_B, n=7, tall=1.35)
    blobtree("tree_c", 23, 5.5, 2.6, LEAF_B, n=6)
    # a pine: skirts of needles
    mb = MB()
    mb.tube([(0, 0, 0), (0, 0, 3.0)], [0.22, 0.14], BARK, n=8)
    for k in range(5):
        z0 = 1.3 + k * 1.45; r = 2.3 - k * 0.42
        prof = [(0.0, z0 - 0.1), (r * 0.6, z0 - 0.22), (r, z0 - 0.05), (r * 0.9, z0 + 0.2), (r * 0.42, z0 + 1.25), (0.12, z0 + 2.2), (0.0, z0 + 2.25)]
        rows = []
        for (pr, pz) in prof:
            rows.append([(pr * (1 + 0.14 * math.sin(j * 2.4 + k)) * math.cos(j / 11 * 2 * math.pi + k), pr * (1 + 0.14 * math.sin(j * 2.4 + k)) * math.sin(j / 11 * 2 * math.pi + k), pz + 0.12 * pr * math.sin(j * 1.7 + k)) for j in range(11)])
        mb.grid(rows, LEAF_P)
    done(mb, "tree_pine", sharp=75, weighted=False, ao_dist=1.6)
    for name, seed, leaf in (("bush_a", 5, LEAF_A), ("bush_b", 9, LEAF_B)):
        rng = np.random.RandomState(seed)
        mb = MB()
        for k in range(5):
            a = k / 5 * 2 * math.pi + rng.uniform(0, 1)
            r = rng.uniform(0.3, 0.75) if k else 0
            rad = rng.uniform(0.55, 0.85)
            mb.ico(rad, leaf, loc=(math.cos(a) * r, math.sin(a) * r, rad * 0.62), sub=3, scale=(1, 1, 0.8), noise=0.1, seed=seed + k)
        done(mb, name, sharp=75, weighted=False, ao_dist=0.9)


# ---------------- on the water: a sailing boat, a rowing boat, a buoy, a jetty ----------------
def hull(mb, L, B, D, material, inner=None, n=13, stripe=None, sheer=0.25):
    """a boat hull lofted bow (-Y) to stern: beam B, depth D below the gunwale at z = 0 amidships"""
    rows, rin = [], []
    for i in range(n):
        t = i / (n - 1)
        y = -L / 2 + L * t
        w = B / 2 * (math.sin(math.pi * min(1.0, t * 1.25 + 0.02) ** 0.75) ** 0.6 if t < 0.8 else 1.0 - (t - 0.8) * 0.9) * (1.0 if t > 0.02 else 0.15)
        w = max(w, 0.03)
        top = sheer * (2 * t - 0.9) ** 2            # the gunwale lifts toward the bow
        dep = D * (0.55 + 0.45 * math.sin(math.pi * min(1.0, t * 1.1)))
        ring = []
        for k in range(9):
            a = k / 8 * math.pi
            x = -math.cos(a) * w
            z = top - dep * math.sin(a) ** 0.7
            ring.append((x, y, z))
        rows.append(ring)
        rin.append([(p[0] * 0.9, p[1], top - (top - p[2]) * 0.6 if 0 < k < 8 else p[2] - 0.0) for k, p in enumerate(ring)])
    mb.grid(rows, material, closed_v=False, matfn=(lambda i, j: stripe if (stripe and j in (0, 7)) else material))
    mb.grid([rows[-1], [(p[0] * 0.0, p[1], p[2]) for p in rows[-1]]], material, closed_v=False)          # the transom
    if inner:
        mb.grid(rin[::-1], inner, closed_v=False)
    return rows


def boats():
    HULL = mat("boat_white", (0.85, 0.84, 0.8), 0.4, coat=0.5)
    SAIL = mat("sail", (0.9, 0.86, 0.74), 0.8)
    # ---- the sailing boat (its waterline at z = 0) ----
    mb = MB()
    rows = hull(mb, 8.4, 2.7, 1.25, HULL, stripe=TEAL)
    for r in rows:   # lift so the waterline sits a little under the gunwale
        pass
    deck = [(r[0][0] * 0.98, r[0][1], r[0][2] - 0.04) for r in rows] + [(r[8][0] * 0.98, r[8][1], r[8][2] - 0.04) for r in rows[::-1]]
    mb.quad(deck, WOOD)
    mb.box((1.5, 2.6, 0.6), HULL, loc=(0, -0.2, 0.36), bevel=0.14, seg=3)
    for sx in (1, -1):
        for y in (-0.9, 0.0, 0.7):
            mb.box((0.06, 0.5, 0.2), GLASSD, loc=(sx * 0.74, y - 0.2, 0.42), bevel=0.02)
    mb.box((1.2, 1.5, 0.08), WOOD, loc=(0, 2.6, 0.02), bevel=0.02)
    mb.tube([(0, -1.0, 0.1), (0, -1.0, 10.2)], [0.07, 0.04], CHROME, n=8)
    mb.tube([(0, -0.95, 1.25), (0, 3.2, 1.2)], 0.045, CHROME, n=8)
    mb.tube([(0, -4.15, 0.35), (0, -1.0, 9.9)], 0.012, DARK, n=4); mb.tube([(0, 4.1, 0.25), (0, -1.0, 10.1)], 0.012, DARK, n=4)
    # the mainsail and the jib: each a bellied triangle
    for (tack, clew, head, belly) in (((0, -0.92, 1.35), (0, 3.1, 1.32), (0, -0.98, 9.8), 0.38), ((0, -4.1, 0.45), (0, -1.25, 0.9), (0, -1.02, 8.6), -0.3)):
        N = 8
        rows2 = []
        for i in range(N + 1):
            u = i / N
            a_ = np.array(tack) * (1 - u) + np.array(head) * u
            b_ = np.array(clew) * (1 - u) + np.array(head) * u
            rows2.append([tuple(a_ * (1 - v) + b_ * v + np.array([belly * math.sin(math.pi * v) * (1 - u) ** 0.6, 0, 0])) for v in np.linspace(0, 1, 6)])
        mb.grid(rows2, SAIL, closed_v=False)
    mb.box((0.08, 0.5, 0.7), WOOD, loc=(0, 4.25, -0.25), bevel=0.02)      # the rudder
    mb.tube([(0, 4.2, 0.2), (0, 3.4, 0.55)], 0.03, WOOD, n=6)
    mb.ico(0.07, L_WARM, loc=(0, -1.0, 10.3), sub=1)
    o = mb.obj("sailboat", sharp=45, recalc=False)
    for v in o.data.vertices:
        v.co.z += 0.55
    PROPS.append((o, 1.2))
    # ---- the rowing boat ----
    mb = MB()
    hull(mb, 3.4, 1.4, 0.55, TEAL, inner=WOOD, n=11, sheer=0.18)
    for y in (-0.5, 0.55):
        mb.box((1.2, 0.26, 0.05), WOOD, loc=(0, y, -0.14), bevel=0.015)
    for sx in (1, -1):
        mb.tube([(sx * 0.2, 0.0, -0.1), (sx * 1.5, -0.6, 0.1)], 0.025, WOOD, n=6)
    o = mb.obj("rowboat", sharp=45, recalc=False)
    for v in o.data.vertices:
        v.co.z += 0.3
    PROPS.append((o, 0.6))
    # ---- buoys: a float, a cage, a lamp ----
    for name, m, lamp in (("buoy_red", RED, L_RED), ("buoy_green", TEAL, L_GREEN)):
        mb = MB()
        mb.lathe([(0.0, -0.5), (0.7, -0.45), (0.85, -0.1), (0.8, 0.25), (0.45, 0.4), (0.0, 0.4)], m, n=14, axis="z")
        for k in range(4):
            a = k * math.pi / 2 + 0.4
            mb.tube([(0.45 * math.cos(a), 0.45 * math.sin(a), 0.35), (0.16 * math.cos(a), 0.16 * math.sin(a), 2.1)], 0.035, m, n=5)
        mb.lathe([(0.2, 2.05), (0.22, 2.15), (0.0, 2.15)], m, n=8, axis="z")
        mb.lathe([(0.13, 2.15), (0.14, 2.3), (0.08, 2.42), (0.0, 2.45)], lamp, n=8, axis="z")
        PROPS.append((mb.obj(name, sharp=45), 0.8))
    # ---- the jetty: planks on piles, running out along +X from the bank, lamps and bollards ----
    mb = MB()
    L = 26.0
    for k in range(int(L / 0.52)):
        mb.box((0.46, 2.6, 0.09), WOOD, loc=(0.26 + k * 0.52, 0, 0.0), rot=(0, 0, R(((k * 37) % 7 - 3) * 0.4)), bevel=0.012, seg=1)
    for sy in (1, -1):
        mb.box((L, 0.16, 0.2), WOOD, loc=(L / 2, sy * 1.2, -0.14), bevel=0.02)
        for x in np.arange(1.5, L + 0.1, 3.5):
            mb.tube([(x, sy * 1.28, -3.6), (x, sy * 1.28, 0.55)], 0.15, BARK, n=8)
            mb.lathe([(0.17, 0.55), (0.17, 0.6), (0.0, 0.62)], BARK, n=8, axis="z", origin=(x, sy * 1.28, 0))
    for x in (8.5, 17.0, 25.3):
        mb.tube([(x, 1.28, 0.5), (x, 1.28, 3.0), (x, 0.9, 3.25)], 0.05, DARK, n=6)
        mb.lathe([(0.0, 0.1), (0.16, 0.06), (0.2, -0.1), (0.0, -0.12)], L_WARM, n=10, axis="z", origin=(x, 0.85, 3.2), matfn=lambda i, j: DARK if i < 1 else L_WARM)
    for x in (12.5, 21.5):
        mb.lathe([(0.12, 0.05), (0.1, 0.3), (0.17, 0.34), (0.15, 0.42), (0.0, 0.44)], DARK, n=8, axis="z", origin=(x, -1.05, 0))
    mb.box((1.6, 0.5, 0.5), WOOD, loc=(23.5, -0.9, 0.3), bevel=0.04)       # a crate left on the end
    PROPS.append((mb.obj("jetty", sharp=45, weighted=True), 0.8))


hangar(); tower(); truck(); smalls(); trees(); boats()

# bake each prop alone on a floor: park them far apart for the bake, then bring them home
for k, (o, d) in enumerate(PROPS):
    o.location.x = k * 120.0
bpy.context.view_layer.update()
groups = {}
for o, d in PROPS:
    groups.setdefault(d, []).append(o)
for d, objs in groups.items():
    lpb.bake_ao(objs, samples=48, distance=d, ground_z=0.0, floor_size=20000)

if PREVIEW:
    for name, cam, at in (("hangar", (22, -48, 12), (0, 0, 5)), ("tower", (20, -34, 14), (0, 0, 11)), ("truck", (7, -11, 4.5), (0, 0, 1.6)), ("tree_a", (9, -14, 5), (0, 0, 4)), ("cart", (3.5, -5, 2.4), (0, 0, 0.8)), ("sailboat", (9, -13, 5), (0, 0, 4.5)), ("jetty", (-6, -10, 5), (10, 0, 0))):
        o = bpy.data.objects[name]
        x = o.location.x
        bpy.ops.mesh.primitive_plane_add(size=400, location=(x, 0, 0))
        g = bpy.context.active_object; g.data.materials.append(mat("ground", (0.3, 0.3, 0.3), 0.7))
        lpb.preview(os.path.join(PREVIEW, "prop_%s.png" % name), (cam[0] + x, cam[1], cam[2]), (at[0] + x, at[1], at[2]), sun=(-0.5, -0.6, 0.55), res=(900, 700), samples=16)
        bpy.data.objects.remove(g, do_unlink=True)

for o, d in PROPS:
    o.location.x = 0
lpb.export(os.path.join(lpb.OUT, "props.glb"), [o for o, d in PROPS])
print("TRIS", {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o, d in PROPS})
