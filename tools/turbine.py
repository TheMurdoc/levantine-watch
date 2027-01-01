"""The wind turbine of the 3D map (3d/nature.js, task M9) as a small model, built by Blender:

    "$WORK/blender/bin/python" tools/turbine.py [--pictures folder]

It writes 3d/models/turbine.glb. The model is an example of its kind, not a certain type: three blades on a white tubular mast. Its size is the one that
OpenStreetMap gives for the 21 turbines of the island that have one: 85 m to the hub (`height:hub`), 82.3 m across the rotor (`rotor:diameter`). The width
of the mast, the shape of the head and of the blades are drawn by eye.

It looks north and stands on the ground at 0,0, and it has three parts that are nodes of their own, so that the page can turn one of them:
    mast    the tower, from 2 m under the ground (the ground of the map is not level)
    head    the housing on top of the mast
    rotor   the hub and the three blades, a child of `head`. Its own origin is the middle of the hub, and it turns round its own axis, which points north
            (in the file that is the z axis, because glTF has y up): the page sets `nodeOverrides: {rotor: {orientation: [0, 0, degrees]}}`.
"""
import math
import sys
from pathlib import Path

import bpy

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "3d/models/turbine.glb"
HUB, ROTOR = 85.0, 82.3                                 # metres: OpenStreetMap's values for the turbines that have any
FOOT = -2.0
NOSE = 4.6                                              # how far in front of the mast's axis the middle of the hub is
LOOKS = {"white": ("#eef0f0", .55, 0), "grey": ("#c9ced2", .5, .1)}


def rgb(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c] + [1]


def material(name):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    colour, rough, metal = LOOKS[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = rgb(colour)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    return m


class Part:
    """Points and faces of one node. Faces are (corners, material)."""

    def __init__(self):
        self.points, self.faces, self.looks = [], [], []

    def face(self, corners, look="white"):
        n = len(self.points)
        self.points += corners
        self.faces.append(tuple(range(n, n + len(corners))))
        self.looks.append(look)

    def tube(self, rings, look="white", caps=(False, True)):
        """Rings of the same number of points, joined; the first and the last may get a lid."""
        for a, b in zip(rings, rings[1:]):
            for i in range(len(a)):
                j = (i + 1) % len(a)
                self.face([a[i], a[j], b[j], b[i]], look)
        if caps[0]:
            self.face(rings[0][::-1], look)
        if caps[1]:
            self.face(rings[-1], look)

    def object(self, name, origin=(0, 0, 0), parent=None):
        me = bpy.data.meshes.new(name)
        me.from_pydata([(x - origin[0], y - origin[1], z - origin[2]) for x, y, z in self.points], [], self.faces)
        names = sorted(set(self.looks))
        for x in names:
            me.materials.append(material(x))
        for f, x in zip(me.polygons, self.looks):
            f.material_index = names.index(x)
        me.update()
        o = bpy.data.objects.new(name, me)
        bpy.context.scene.collection.objects.link(o)
        o.location = origin if parent is None else tuple(a - b for a, b in zip(origin, parent.location))
        if parent is not None:
            o.parent = parent
        return o


def circle(z, r, n=10, y=0.0, x=0.0):
    return [(x + r * math.cos(2 * math.pi * k / n), y + r * math.sin(2 * math.pi * k / n), z) for k in range(n)]


def mast():
    p = Part()
    p.tube([circle(FOOT, 2.15), circle(HUB * .5, 1.7), circle(HUB - 1.7, 1.25)], caps=(False, False))
    return p


def head():
    """A housing with a rounded back, 10.5 m long, on top of the mast. North (+y) is the front."""
    p = Part()

    def ring(y, w, lo, hi):                            # a cross-section seen from the front
        return [(-w, y, HUB + lo + .5), (-w * .7, y, HUB + lo), (w * .7, y, HUB + lo), (w, y, HUB + lo + .5), (w, y, HUB + hi - .5), (w * .7, y, HUB + hi), (-w * .7, y, HUB + hi), (-w, y, HUB + hi - .5)]
    p.tube([ring(-6.4, 1.2, -1.3, 1.5), ring(-5.6, 1.9, -1.8, 2.0), ring(2.2, 1.9, -1.8, 2.0), ring(3.0, 1.55, -1.5, 1.6)], caps=(True, True))
    return p


def rotor():
    """The hub with its nose and three blades. Built round the hub's middle at (0, NOSE, HUB); the blades lie in the plane across the axis."""
    p, n, R = Part(), 10, ROTOR / 2
    ring = lambda y, r: [(r * math.cos(2 * math.pi * k / n), NOSE + y, HUB + r * math.sin(2 * math.pi * k / n)) for k in range(n)]
    rings = [ring(-1.6, 1.5), ring(.2, 1.65), ring(1.3, 1.2), ring(2.1, .45)]
    for a, b in zip(rings, rings[1:]):
        for i in range(n):
            j = (i + 1) % n
            p.face([a[i], b[i], b[j], a[j]], "grey")
    p.face(rings[0], "grey")
    p.face(rings[-1][::-1], "grey")
    # one blade along +z: (distance from the axis, chord, how far its leading edge is turned out of the plane). Widest at a fifth of its length, a point at the tip
    stations = [(1.2, 1.5, .9), (4.0, 3.4, .55), (9.0, 3.6, .3), (20.0, 2.5, .14), (32.0, 1.5, .05), (R - .4, .7, 0.0), (R, .12, 0.0)]
    for blade in range(3):
        turn = 2 * math.pi * blade / 3
        c, s = math.cos(turn), math.sin(turn)

        def at(x, y, z):                                # turned round the axis, then moved to the hub
            return (x * c + z * s, NOSE + y, HUB - x * s + z * c)
        front, back = [], []
        for r, chord, twist in stations:
            lead, trail, thick = chord * .3, -chord * .7, max(.08, chord * .09)
            front.append((at(lead * math.cos(twist), .35 + lead * math.sin(twist) + thick, r), at(trail * math.cos(twist), .35 + trail * math.sin(twist) + thick * .3, r)))
            back.append((at(lead * math.cos(twist), .35 + lead * math.sin(twist) - thick, r), at(trail * math.cos(twist), .35 + trail * math.sin(twist) - thick * .3, r)))
        for (a, b), (d, e), (f, g), (h, i) in zip(front, front[1:], back, back[1:]):
            p.face([a, b, e, d])                       # the side that looks into the wind
            p.face([f, h, i, g])                       # the side behind
            p.face([a, d, h, f])                       # leading edge
            p.face([b, g, i, e])                       # trailing edge
    return p


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    m = mast().object("mast")
    h = head().object("head", (0, 0, HUB))
    r = rotor().object("rotor", (0, NOSE, HUB), parent=h)
    return m, h, r


def main():
    objects = build()
    OUT.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=str(OUT), export_format="GLB", export_yup=True, export_apply=False, export_normals=True, export_texcoords=False, export_materials="EXPORT",
                              export_animations=False, export_cameras=False, export_lights=False, export_extras=False)
    triangles = sum(len(f.vertices) - 2 for o in objects for f in o.data.polygons)
    print(f"turbine          {triangles:6,} triangles {OUT.stat().st_size / 1024:6.1f} KB, nodes: {', '.join(o.name for o in objects)}", flush=True)
    if "--pictures" in sys.argv:
        sys.path.insert(0, str(ROOT / "tools/landmarks"))
        from shapes import photograph
        folder = Path(sys.argv[sys.argv.index("--pictures") + 1])
        folder.mkdir(parents=True, exist_ok=True)
        ground = bpy.data.meshes.new("g")
        ground.from_pydata([(-900, -900, 0), (900, -900, 0), (900, 900, 0), (-900, 900, 0)], [], [(0, 1, 2, 3)])
        g = bpy.data.materials.new("g")
        g.use_nodes = True
        g.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = rgb("#8a9a6a")
        ground.materials.append(g)
        bpy.context.scene.collection.objects.link(bpy.data.objects.new("g", ground))
        photograph(list(objects), folder / "turbine-front.jpg", (60, 190, 70), (0, 0, 62), (640, 640), 10)
        photograph(list(objects), folder / "turbine-side.jpg", (210, 20, 50), (0, 0, 62), (640, 640), 10)


if __name__ == "__main__":
    main()
