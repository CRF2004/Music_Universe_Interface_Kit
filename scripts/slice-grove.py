"""blender -b --factory-startup -P scripts/slice-grove.py (Blender 5.2.5)."""
from math import atan2, cos, hypot, sin, tau
from pathlib import Path
from random import Random

import bpy
import bmesh
import sys
from mathutils import Vector

out = Path(__file__).resolve().parents[1] / "assets/source/models"
rng = Random(224)
bpy.ops.wm.read_factory_settings(use_empty=True)
vertices, faces, paints = [], [], []


def add(points, polygons, paint):
    base = len(vertices)
    vertices.extend(points)
    for poly in polygons:
        faces.append(tuple(i + base for i in poly))
        paints.append(paint)


def box(p, size, paint, edge=.007, slope=0):
    # Work in Blender's frame. -Y faces the creek and +Z is up.
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        v.co = Vector([a * b for a, b in zip(v.co, size)])
    bmesh.ops.bevel(bm, geom=list(bm.edges), offset=min(edge, min(size)*.27),
                    segments=1, affect='EDGES')
    bm.verts.index_update()
    points = [(p[0]+x*cos(slope)-h*sin(slope), p[1]+y, p[2]+x*sin(slope)+h*cos(slope))
              for x, y, h in (v.co for v in bm.verts)]
    add(points, [[v.index for v in f.verts] for f in bm.faces], paint)
    bm.free()


def limb(path, paint, n=9):
    """Parallel-transport an uneven cross section along tapered limbs and ropes."""
    points, polygons = [], []
    axis = Vector((1, 0, 0))
    spine = [Vector(p[:3]) for p in path]
    for j, (_, _, _, radius) in enumerate(path):
        tangent = (spine[min(j+1, len(path)-1)] - spine[max(0, j-1)]).normalized()
        side = tangent.cross(axis)
        if side.length < .01:
            side = tangent.cross(Vector((0, 1, 0)))
        side.normalize()
        axis = side.cross(tangent)
        for k in range(n):
            a = k*tau/n
            points.append(spine[j] + radius*(1+.065*sin(3*a+j*.6))*(cos(a)*axis+sin(a)*side))
            if j:
                i = (j-1)*n+k
                q = (j-1)*n+(k+1)%n
                polygons.append((i, q, q+n, i+n))
    polygons.extend([list(reversed(range(n))), list(range(len(points)-n, len(points)))])
    add(points, polygons, paint)


def export(name):
    if "--metric" in sys.argv:
        if name != 'hearth':
            vertices.clear()
            faces.clear()
            paints.clear()
            return
        # Datum, threshold, lintel, drip edge, ridge. Keep the same dimensions at every distance.
        levels = [(-1, -3), (0, 0), (.119, .33), (.751, 2.33), (.825, 2.8), (1.481, 4.4), (2, 5.75)]
        def height(h):
            for (a, low), (b, high) in zip(levels, levels[1:]):
                if a <= h <= b:
                    return low + (high-low)*(h-a)/(b-a)
            raise ValueError(h)
        vertices[:] = [(3.3*x, 3.3*y, height(z)) for x, y, z in vertices]
        name = 'lodge'
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    slots = list(dict.fromkeys(paints))
    for key in slots:
        mat = bpy.data.materials.get(key)
        if not mat:
            mat = bpy.data.materials.new(key)
            mat.use_nodes = True
            shader = mat.node_tree.nodes.get("Principled BSDF")
            rgb = bytes.fromhex(key.split('-')[1])
            shader.inputs["Base Color"].default_value = [pow(c/255, 2.2) for c in rgb]+[1]
            shader.inputs["Roughness"].default_value = .91
        mesh.materials.append(mat)
    for f, paint in zip(mesh.polygons, paints):
        f.material_index = slots.index(paint)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    bpy.ops.export_scene.gltf(filepath=str(out / f"slice-{name}.glb"), export_format="GLB",
                              export_animations=False, export_yup=True)
    bpy.data.objects.remove(obj, do_unlink=True)
    vertices.clear()
    faces.clear()
    paints.clear()


oak, heart, rope = 'wood-b86f42', 'wood-784127', 'twine-e4b46a'
stone = 'stone-b69c82'
glass = 'glow-ffb747'

# Orchard tree. Flared buttresses continue into fingers disappearing into the slope.
limb([(0, 0, -.33, .26), (0, 0, .02, .194), (-.06, .03, .27, .144),
      (.074, .04, .78, .12), (.086, -.02, 1.04, .128), (-.07, -.06, 1.42, .093),
      (-.1, -.025, 1.73, .076), (.12, .06, 2.13, .044), (.02, 0, 2.62, .014)], oak, 13)
for i in range(7):
    a = i*tau/7
    limb([(-.032, .02, .31, .093), (.14*cos(a), .14*sin(a), .083, .082),
          (.29*cos(a+.2), .29*sin(a+.2), .017, .048),
          (.48*cos(a), .48*sin(a), -.13, .015)], oak)
for i, (x, y, z, h) in enumerate([(.08, 0, 1, 0), (-.05, 0, 1.36, 3.38),
                                   (-.09, 0, 1.6, 1.3), (.015, 0, 1.93, 4.28)]):
    def fork(d, height, r, turn=0):
        return x+d*cos(h+turn), y+d*sin(h+turn), z+height, r
    limb([fork(0, 0, .093), fork(.22, .27, .078), fork(.45, .36, .058, .14),
          fork(.65, .77, .04), fork(.85, 1.04, .014, -.2)], oak)
    limb([fork(.41, .36, .05, .14), fork(.63, .48, .033, .4), fork(.88, .73, .01, .62)], oak)
    limb([fork(.22, .25, .042), fork(.31, .64, .029, -.5), fork(.29, .92, .008, -.72)], oak)
export("orchard")

# A two-bay section runs along local +Z after export. Rails overlap at the knots.
for i, h in enumerate([.42, .48, .44]):
    y = -.48*i
    limb([(0, y, -.19, .044), (0, y, .19, .039), (.009, y, h-.015, .037),
          (.01, y, h, .031)], oak)
    for z in [.16, .34]:
        for dz in [-.009, .007]:
            limb([(.034+.078*cos(j*tau/14), y+.053*sin(j*tau/14),
                   z+dz+.037*sin(j*tau/14), .009) for j in range(16)], rope, 6)
for z in [.16, .34]:
    limb([(.065, .066, z, .024), (.065, -.48, z+.014, .032), (.065, -1.02, z-.01, .024)], oak)
export("split-rail")

# Cut stone footings, plaster gable and exposed truss.
box((0, 0, -.083), (1.46, 1.08, .46), stone)
for i in range(7):
    box((.21*(i-3), -.54, .074), (.208, .08, .16), stone, .017)
for i in range(11):
    w = 1.4 if i < 7 else 1.4 - (i-7)*.32
    box((0, 0, .197+.1*i), (w, 1.04, .103), 'plaster-ffe2a1', .003)
for side in [-1, 1]:
    for y in [-.53, .53]:
        box((side*.675, y, .52), (.079, .08, .86), heart)
    box((side*.706, 0, .83), (.064, 1.32, .071), heart)
    box((side*.49, -.546, .716), (.47, .048, .042), oak, slope=side*.69)
    box((side*.26, -.55, 1), (.33, .05, .038), heart, slope=-side*.74)
    # Layered clay shingles with an upturned drip edge and painted fascia.
    slope = -side*atan2(.59, .89)
    span = hypot(.59, .89)
    box((side*.445, 0, 1.055), (span, 1.39, .073), heart, slope=slope)
    box((side*.45, -.71, 1.05), (span+.042, .062, .108), oak, slope=slope)
    for row in range(8):
        u = (row+.5)/8
        for j in range(11):
            box((side*(u*.89+.026), (j-5)*.13, 1.415-u*.59+rng.uniform(-.005,.005)),
                (.165, .13, .037), rng.choice(['clay-9c3f29', 'clay-c05432', 'clay-b3482c']),
                .011, slope-side*.109)
for i in range(11):
    limb([(0, .13*i-.73, 1.41, .064), (0, .13*i-.59, 1.41, .071)], 'clay-9c3f29')
box((0, -.555, .857), (1.49, .079, .075), heart)
box((0, -.554, 1.115), (.061, .071, .465), heart)
for j in range(7):
    box((.45, .18, 1.072+j*.087), (.208, .231, .088), stone, .013, rng.uniform(-.037,.037))
box((.45, .18, 1.657), (.265, .276, .083), heart)
box((.45, .18, 1.711), (.24, .265, .04), stone)

# Recessed honey-coloured panes with protruding sills, shutters and mullions.
for x in [-.46, .46]:
    box((x, -.549, .497), (.316, .055, .394), heart)
    box((x, -.58, .497), (.262, .02, .333), glass)
    box((x, -.597, .497), (.022, .027, .35), heart)
    for z in [.439, .562]:
        box((x, -.597, z), (.27, .026, .02), heart)
    for z in [.294, .698]:
        box((x, -.588, z), (.377, .107, .038), oak)
for x in [-.7, .7]:
    box((x, 0, .5), (.05, .41, .41), heart)
    box((x*1.04, 0, .5), (.02, .34, .34), glass)
    box((x*1.068, 0, .5), (.02, .03, .35), heart)
    box((x*1.068, 0, .5), (.02, .35, .03), heart)
box((0, -.546, .435), (.368, .068, .632), heart)
for j in range(5):
    box(((j-2)*.06, -.589, .427), (.059, .033, .563), oak)
for z in [.195, .655]:
    box((0, -.614, z), (.314, .025, .036), heart)
box((.099, -.636, .391), (.03, .04, .038), rope)
for x in [-.225, .225]:
    box((x, -.82, .421), (.045, .05, .74), heart)
box((0, -.718, .779), (.586, .485, .057), 'clay-9c3f29')
box((0, -.85, .697), (.088, .097, .148), glass)
for z in [.62, .752]:
    box((0, -.85, z), (.118, .118, .028), heart)
for j in range(3):
    box((0, -.672-j*.163, .063-.046*j), (.59+j*.094, .192, .173), stone, .023)
export("hearth")
