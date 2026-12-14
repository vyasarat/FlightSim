# The showpiece's Blender kit (scripts/look/): real geometry from code. Lofts, tubes, lathes, bevelled boxes,
# AO baked into vertex colours, GLB out. Run by the build_*.py scripts under Blender 4.2 headless:
#   /Applications/Blender-4.2.app/Contents/MacOS/Blender -b -P scripts/look/build_plane.py
import bpy, bmesh, math, os, sys
import numpy as np
from mathutils import Vector, Matrix

OUT = os.environ.get("LPB_OUT") or os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "cockpit", "look", "models"))


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    MATS.clear()


MATS = {}
VCOL_PREVIEW = False


def mat(name, color=(1, 1, 1), rough=0.5, metal=0.0, emit=None, emit_strength=1.0, alpha=1.0, coat=0.0, vcol=False):
    if name in MATS:
        return MATS[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if coat:
        b.inputs["Coat Weight"].default_value = coat
        b.inputs["Coat Roughness"].default_value = 0.06
    if emit:
        b.inputs["Emission Color"].default_value = (*emit, 1)
        b.inputs["Emission Strength"].default_value = emit_strength
    if alpha < 1:
        b.inputs["Alpha"].default_value = alpha
        m.blend_method = "BLEND"
    if vcol:   # (for the Blender preview: the page's own materials read the vertex colour)
        a = m.node_tree.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Col'
        m.node_tree.links.new(a.outputs['Color'], b.inputs['Base Color'])
    elif VCOL_PREVIEW:   # base colour x baked AO
        a = m.node_tree.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Col'
        mx = m.node_tree.nodes.new('ShaderNodeMixRGB'); mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1.0
        mx.inputs[1].default_value = (*color, 1)
        m.node_tree.links.new(a.outputs['Color'], mx.inputs[2]); m.node_tree.links.new(mx.outputs[0], b.inputs['Base Color'])
    MATS[name] = m
    return m


def pchip(xs, ys, x):
    """monotone cubic through (xs, ys) evaluated at x (arrays ok)"""
    xs = np.asarray(xs, float); ys = np.asarray(ys, float); x = np.asarray(x, float)
    h = np.diff(xs); d = np.diff(ys) / h
    m = np.zeros_like(ys)
    m[1:-1] = np.where(d[:-1] * d[1:] > 0, 2 * d[:-1] * d[1:] / (d[:-1] + d[1:] + 1e-12), 0)
    m[0] = d[0]; m[-1] = d[-1]
    i = np.clip(np.searchsorted(xs, x) - 1, 0, len(xs) - 2)
    t = (x - xs[i]) / h[i]
    h00 = 2 * t**3 - 3 * t**2 + 1; h10 = t**3 - 2 * t**2 + t; h01 = -2 * t**3 + 3 * t**2; h11 = t**3 - t**2
    return h00 * ys[i] + h10 * h[i] * m[i] + h01 * ys[i + 1] + h11 * h[i] * m[i + 1]


class MB:
    """a mesh being built: verts, faces, a material per face"""

    def __init__(self):
        self.v = []; self.f = []; self.m = []; self.mats = []
        self.uv = {}; self.info = {}; self.tint = {}   # by face index: 4 uvs, (u, v) for every corner, an rgb
        self.cur_tint = None

    def mi(self, material):
        if material not in self.mats:
            self.mats.append(material)
        return self.mats.index(material)

    def grid(self, P, material, closed_v=True, closed_u=False, cap0=False, cap1=False, matfn=None, skip=None):
        """P[nu][nv][3]: quads between rows; closed_v wraps around each row. matfn(i, j) -> material for that quad.
        skip(i, j) -> True leaves a hole."""
        P = np.asarray(P, float)
        nu, nv = P.shape[0], P.shape[1]
        base = len(self.v)
        self.v.extend(map(tuple, P.reshape(-1, 3)))
        ju = nv if closed_v else nv - 1
        iu = nu if closed_u else nu - 1
        for i in range(iu):
            for j in range(ju):
                if skip and skip(i, j):
                    continue
                a = base + i * nv + j; b = base + ((i + 1) % nu) * nv + j
                c = base + ((i + 1) % nu) * nv + (j + 1) % nv; d = base + i * nv + (j + 1) % nv
                self.f.append((a, b, c, d))
                self.m.append(self.mi(matfn(i, j) if matfn else material))
        if cap0:
            self.f.append(tuple(base + j for j in range(nv))[::-1]); self.m.append(self.mi(material))
        if cap1:
            self.f.append(tuple(base + (nu - 1) * nv + j for j in range(nv))); self.m.append(self.mi(material))
        return self

    def tube(self, pts, radius, material, n=10, cap=True, squash=1.0):
        """a round tube swept along a polyline (radius a number or one per point)"""
        pts = [Vector(p) for p in pts]
        rad = radius if hasattr(radius, "__len__") else [radius] * len(pts)
        rows = []
        up = None
        for i, p in enumerate(pts):
            t = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
            if up is None:
                a = Vector((0, 0, 1)) if abs(t.z) < 0.9 else Vector((1, 0, 0))
                up = (a - t * a.dot(t)).normalized()
            else:
                up = (up - t * up.dot(t)).normalized()
            side = t.cross(up)
            rows.append([tuple(p + (up * math.cos(k / n * 2 * math.pi) * squash + side * math.sin(k / n * 2 * math.pi)) * rad[i]) for k in range(n)])
        return self.grid(rows, material, cap0=cap, cap1=cap)

    def lathe(self, profile, material, n=24, axis="z", origin=(0, 0, 0), cap0=False, cap1=False, matfn=None):
        """profile: [(r, h)] revolved about an axis through origin"""
        rows = []
        o = Vector(origin)
        for r, h in profile:
            row = []
            for k in range(n):
                a = k / n * 2 * math.pi
                c, s = math.cos(a) * r, math.sin(a) * r
                p = {"z": (c, s, h), "y": (c, h, s), "x": (h, c, s)}[axis]
                row.append(tuple(o + Vector(p)))
            rows.append(row)
        return self.grid(rows, material, cap0=cap0, cap1=cap1, matfn=matfn)

    def box(self, size, material, loc=(0, 0, 0), rot=(0, 0, 0), bevel=0.03, seg=2):
        """a bevelled box, centred on loc"""
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1.0)
        for v in bm.verts:
            v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
        if bevel > 0:
            bmesh.ops.bevel(bm, geom=list(bm.edges), offset=min(bevel, min(size) * 0.45), segments=seg, profile=0.5, affect="EDGES")
        M = Matrix.Translation(loc) @ Matrix.Rotation(rot[2], 4, "Z") @ Matrix.Rotation(rot[1], 4, "Y") @ Matrix.Rotation(rot[0], 4, "X")
        self.bm(bm, material, M)
        bm.free()
        return self

    def bm(self, bm, material, M=None):
        base = len(self.v)
        bm.verts.index_update(); bm.verts.ensure_lookup_table()
        for v in bm.verts:
            self.v.append(tuple((M @ v.co) if M else v.co))
        k = self.mi(material)
        for f in bm.faces:
            self.f.append(tuple(base + v.index for v in f.verts)); self.m.append(k)
        return self

    def prism(self, outline, z0, z1, material, bevel=0.0, seg=2, M=None):
        """an (x, y) outline extruded from z0 to z1, optionally bevelled"""
        bm = bmesh.new()
        vs = [bm.verts.new((x, y, z0)) for x, y in outline]
        f = bm.faces.new(vs)
        r = bmesh.ops.extrude_face_region(bm, geom=[f])
        for v in [g for g in r["geom"] if isinstance(g, bmesh.types.BMVert)]:
            v.co.z = z1
        bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
        if bevel > 0:
            bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel, segments=seg, profile=0.5, affect="EDGES")
        self.bm(bm, material, M)
        bm.free()
        return self

    def ico(self, radius, material, loc=(0, 0, 0), sub=2, scale=(1, 1, 1), noise=0.0, seed=0):
        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=radius)
        rng = np.random.RandomState(seed)
        ph = rng.rand(6) * 6.28
        for v in bm.verts:
            n = v.co.normalized()
            k = 1 + noise * (math.sin(n.x * 3.1 + ph[0]) * math.sin(n.y * 2.7 + ph[1]) + 0.6 * math.sin(n.z * 4.3 + ph[2]) * math.sin(n.x * 5.1 + ph[3]))
            v.co = Vector((v.co.x * scale[0] * k, v.co.y * scale[1] * k, v.co.z * scale[2] * k))
        self.bm(bm, material, Matrix.Translation(loc))
        bm.free()
        return self

    def quad(self, pts, material, uvs=None, info=None, tint=None):
        """one face with its own verts: uvs per corner, info = a second uv for the whole face, tint = rgb"""
        base = len(self.v)
        self.v.extend(tuple(p) for p in pts)
        k = len(self.f)
        self.f.append(tuple(range(base, base + len(pts)))); self.m.append(self.mi(material))
        if uvs: self.uv[k] = uvs
        if info: self.info[k] = info
        if tint: self.tint[k] = tint
        return self

    def paint(self, f0, tint):
        """tint every face added since face index f0"""
        for k in range(f0, len(self.f)):
            self.tint.setdefault(k, tint)
        return self

    def obj(self, name, sharp=40.0, recalc=True, weighted=False, merge=True):
        me = bpy.data.meshes.new(name)
        me.from_pydata(self.v, [], self.f)
        for m in self.mats:
            me.materials.append(m)
        me.polygons.foreach_set("material_index", self.m)
        me.update()
        if self.uv or self.info:
            for nm, src in (("UVMap", self.uv), ("Info", self.info)):
                if not src: continue
                L = me.uv_layers.new(name=nm)
                for pi, poly in enumerate(me.polygons):
                    u = src.get(pi)
                    if u is None: continue
                    for q, li in enumerate(poly.loop_indices):
                        L.data[li].uv = u[q] if nm == "UVMap" else u
        if self.tint:
            ca = me.color_attributes.new("Tint", "FLOAT_COLOR", "CORNER")
            for pi, poly in enumerate(me.polygons):
                c = self.tint.get(pi, (1, 1, 1))
                for li in poly.loop_indices:
                    ca.data[li].color = (c[0], c[1], c[2], 1)
        bm = bmesh.new(); bm.from_mesh(me)
        if merge:
            bmesh.ops.remove_doubles(bm, verts=list(bm.verts), dist=1e-5)
        if recalc:
            bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
        lim = math.radians(sharp)
        for f in bm.faces:
            f.smooth = True
        for e in bm.edges:
            if len(e.link_faces) == 2:
                e.smooth = e.calc_face_angle(0) < lim
        bm.to_mesh(me); bm.free()
        o = bpy.data.objects.new(name, me)
        bpy.context.scene.collection.objects.link(o)
        if weighted:
            md = o.modifiers.new("wn", "WEIGHTED_NORMAL"); md.keep_sharp = True; md.weight = 100
        return o


def join(objs, name):
    objs = [o for o in objs if o]
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        # apply modifiers first (weighted normals), so the join keeps them
        bpy.context.view_layer.objects.active = o
        o.select_set(True)
        for md in list(o.modifiers):
            bpy.ops.object.modifier_apply(modifier=md.name)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1:
        bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    o.name = name; o.data.name = name
    bpy.ops.object.select_all(action="DESELECT")
    return o


def set_origin(o, p):
    p = Vector(p)
    o.data.transform(Matrix.Translation(-p))
    o.location = o.location + p


def fake_ao(o, fn):
    """vertex colour = tint x fn(world position): for meshes whose faces are too big for a vertex bake"""
    me = o.data
    ca = me.color_attributes.new("Col", "FLOAT_COLOR", "CORNER")
    tn = me.color_attributes.get("Tint")
    for poly in me.polygons:
        for li in poly.loop_indices:
            p = me.vertices[me.loops[li].vertex_index].co
            k = fn(p, poly.normal)
            t = tn.data[li].color if tn else (1, 1, 1, 1)
            ca.data[li].color = (t[0] * k, t[1] * k, t[2] * k, 1)
    if tn:
        me.color_attributes.remove(tn)
    ca = me.color_attributes["Col"]
    me.color_attributes.active_color = ca
    me.color_attributes.render_color_index = me.color_attributes.find("Col")


def bake_ao(objs, samples=48, distance=1.2, ground_z=None, floor_size=60, gamma=1.0, big_face=5.0, big_min=0.78, ao_floor=0.0):
    """AO into each object's vertex colours ("Col"), every object in the scene occluding. ground_z adds a floor
    for the bake only."""
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = samples
    sc.cycles.use_denoising = False
    if sc.world is None:
        sc.world = bpy.data.worlds.new("w")
    sc.world.light_settings.distance = distance
    floor = None
    if ground_z is not None:
        bpy.ops.mesh.primitive_plane_add(size=floor_size, location=(0, 0, ground_z))
        floor = bpy.context.active_object
    for o in objs:
        me = o.data
        if "Col" not in me.color_attributes:
            me.color_attributes.new("Col", "FLOAT_COLOR", "CORNER")
        me.color_attributes.active_color = me.color_attributes["Col"]
        me.color_attributes.render_color_index = me.color_attributes.find("Col")
        # the bake needs an active image-less target: vertex colours
        bpy.ops.object.select_all(action="DESELECT")
        o.select_set(True); bpy.context.view_layer.objects.active = o
        bpy.ops.object.bake(type="AO", target="VERTEX_COLORS")
        ca = me.color_attributes["Col"]
        n = len(ca.data)
        a = np.zeros(n * 4, np.float32); ca.data.foreach_get("color", a)
        a = a.reshape(-1, 4); a[:, :3] = np.power(np.clip(a[:, :3], 0, 1), gamma)
        # a corner buried inside another solid bakes black and would smear across its face: give it its face's light
        for poly in me.polygons:
            li = list(poly.loop_indices)
            v = a[li, 0]
            ok = v > 0.03
            if ok.any() and not ok.all():
                a[[l for l, k in zip(li, ok) if not k], :3] = max(0.3, float(v[ok].mean()) * 0.7)
            elif not ok.any():
                a[li, :3] = 0.3
            # a big flat face cannot carry a gradient between a few corners: keep it near open (the page's
            # screen-space pass shades its corners)
            if poly.area > big_face:
                a[li, :3] = np.maximum(a[li, :3], big_min)
        a[:, :3] = ao_floor + (1 - ao_floor) * a[:, :3]   # (under a wing is shade, not a hole: the ground throws light back up)
        if "Tint" in me.color_attributes:   # the vertex colour carries tint x AO
            tn = np.zeros(n * 4, np.float32); me.color_attributes["Tint"].data.foreach_get("color", tn)
            a[:, :3] *= tn.reshape(-1, 4)[:, :3]
        a[:, 3] = 1
        ca.data.foreach_set("color", a.reshape(-1))
    for o in objs:
        if "Tint" in o.data.color_attributes:
            o.data.color_attributes.remove(o.data.color_attributes["Tint"])
            o.data.color_attributes.active_color = o.data.color_attributes["Col"]
            o.data.color_attributes.render_color_index = o.data.color_attributes.find("Col")
    if floor:
        bpy.data.objects.remove(floor, do_unlink=True)


def export(path, objs=None):
    bpy.ops.object.select_all(action="DESELECT")
    for o in (objs or bpy.context.scene.objects):
        o.select_set(True)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", use_selection=True, export_apply=True,
                              export_vertex_color="ACTIVE", export_all_vertex_colors=False, export_yup=True,
                              export_normals=True, export_materials="EXPORT", export_cameras=False, export_lights=False,
                              export_draco_mesh_compression_enable=False)
    print("WROTE", path, os.path.getsize(path))


def preview(path, cam_loc, look_at, res=(1100, 800), sun=(0.9, -0.5, 0.7), lens=50, samples=24):
    """a quick Cycles still, to judge a model's form without the browser"""
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"; sc.cycles.samples = samples; sc.cycles.use_denoising = True
    cam = bpy.data.objects.new("pcam", bpy.data.cameras.new("pcam")); sc.collection.objects.link(cam)
    cam.data.lens = lens
    cam.location = cam_loc
    d = Vector(look_at) - Vector(cam_loc)
    cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    sc.camera = cam
    L = bpy.data.objects.new("psun", bpy.data.lights.new("psun", "SUN")); sc.collection.objects.link(L)
    L.data.energy = 4.0; L.data.angle = 0.05
    L.rotation_euler = Vector(sun).to_track_quat("Z", "Y").to_euler()
    if sc.world is None:
        sc.world = bpy.data.worlds.new("w")
    sc.world.use_nodes = True
    bg = sc.world.node_tree.nodes["Background"]; bg.inputs[0].default_value = (0.55, 0.7, 1.0, 1); bg.inputs[1].default_value = 0.9
    sc.render.resolution_x, sc.render.resolution_y = res
    sc.render.filepath = path
    sc.view_settings.view_transform = "AgX"
    bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(cam, do_unlink=True); bpy.data.objects.remove(L, do_unlink=True)


def wheel(mb, x, y, z, R, half_w, tyre, hub, axis="x", n=24):
    """a chunky tyre on a dished hub, its axle along an axis"""
    sp = lambda v, k: math.copysign(abs(v) ** (2.0 / k), v)
    a = R * 0.42
    prof = [((R - a) + a * sp(math.cos(f), 2.7), half_w * sp(math.sin(f), 2.7)) for f in np.linspace(0, 2 * math.pi, 21)]
    mb.lathe(prof, tyre, n=n, axis=axis, origin=(x, y, z))
    for sgn in (1, -1):
        h = [(0.0, 0.5 * half_w), (R * 0.14, 0.55 * half_w), (R * 0.2, 0.4 * half_w), (R * 0.4, 0.4 * half_w), (R * 0.5, 0.62 * half_w), (R * 0.6, 0.6 * half_w), (R * 0.62, 0.3 * half_w)]
        mb.lathe([(r, q * sgn) for r, q in h], hub, n=n, axis=axis, origin=(x, y, z))
