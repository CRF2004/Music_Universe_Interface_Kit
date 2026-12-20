"""Blender 5.2.5 -b --factory-startup --python-exit-code 1 -P scripts/slice-alder.py"""
from math import cos, sin, tau
from pathlib import Path
from random import Random

import bmesh
import bpy
from mathutils import Vector

rng = Random(812)
bpy.ops.wm.read_factory_settings(use_empty=True)


def attach(name, data):
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    return obj


def finish(obj):
    mat = bpy.data.materials.new(obj.name)
    mat.use_nodes = True
    mat.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (
        (.23, .095, .036, 1) if obj.name == 'Bole' else (.82, .43, .07, 1))
    obj.data.materials.append(mat)
    for p in obj.data.polygons:
        p.use_smooth = True


curve = bpy.data.curves.new('Sapwood', 'CURVE')
curve.dimensions = '3D'
curve.bevel_depth = 1
curve.bevel_resolution = 2
curve.use_fill_caps = True


def branch(path):
    s = curve.splines.new('BEZIER')
    s.bezier_points.add(len(path)-1)
    for b, (co, r) in zip(s.bezier_points, path):
        b.co = co
        b.radius = r
        b.handle_left_type = b.handle_right_type = 'AUTO'


stem = [(0, 0, -.23), (0, 0, .21), (.13, .03, 1.4), (-.11, .1, 2.2),
        (.08, .13, 3), (.19, -.17, 3.8), (-.08, -.04, 4.5), (.15, 0, 5.4)]
branch(list(zip(stem, [.5, .34, .225, .19, .16, .11, .08, .035])))
centres = [Vector(stem[-1])]
for i in range(9):
    a = 2.4*i
    axis = Vector((cos(a), sin(a), 0))
    side = Vector((-sin(a), cos(a), 0))
    branch([(stem[1], .15), (axis*.45+Vector((0, 0, .07)), .11),
            (axis*rng.uniform(.65, 1.1)+side*.15-Vector((0, 0, .16)), .045)])
    root = Vector(stem[2+i//2])
    length = rng.uniform(1.37, 2.2) - .065*i
    elbow = root + axis*.63 + Vector((0, 0, rng.uniform(.52, .96)))
    tip = root + axis*length + Vector((0, 0, rng.uniform(1.4, 2.1)))
    centres.append(tip)
    branch([(root, .145-.006*i), (elbow, .105), (tip-axis*.31-Vector((0, 0, .62)), .075),
            (tip + side*.23, .029)])
    for d in [-1, 1]:
        branch([(elbow, .077), (elbow + side*d*.44+axis*.18+Vector((0, 0, .29)), .061),
                (tip + side*d*.73-axis*.25, .023)])

# Fuse fork crotches and exposed roots before smoothing the cambium.
bole = attach('Bole', curve)
bpy.ops.object.convert(target='MESH')
bole.data.remesh_voxel_size = .043
bpy.ops.object.voxel_remesh()
smooth = bole.modifiers.new('Sap flow', 'SMOOTH')
smooth.iterations = 5
smooth.factor = .78
bpy.ops.object.modifier_apply(modifier=smooth.name)
decimate = bole.modifiers.new('Silhouette', 'DECIMATE')
decimate.ratio = .119
bpy.ops.object.modifier_apply(modifier=decimate.name)
finish(bole)

# Each spray borrows its broad lighting direction from an ellipsoidal
# envelope. Retain some local normal to catch highlights at the lobes.
bm = bmesh.new()
normals = bm.verts.layers.float_vector.new("donor")
for c in centres:
    radius = rng.uniform(1.02, 1.44)
    for i in range(22):
        a = i*2.4
        size = radius if i == 0 else radius*rng.uniform(.27, .57)
        offset = Vector((cos(a), sin(a), rng.uniform(-.61, .66))) * (radius*.82 if i else 0)
        for v in bmesh.ops.create_icosphere(bm, subdivisions=2, radius=size)['verts']:
            local = v.co.copy()
            p = local * rng.uniform(.87, 1.14) + offset
            p.z *= .7
            v.co = c + p
            donor = Vector((p.x, p.y, p.z/.49)).normalized()
            v[normals] = donor.lerp(local.normalized(), .39).normalized()
bm.verts.index_update()
transfer = [v[normals].copy() for v in bm.verts]
mesh = bpy.data.meshes.new('Crown')
bm.to_mesh(mesh)
bm.free()
crown = attach('Crown', mesh)
finish(crown)
mesh.normals_split_custom_set_from_vertices(transfer)
print('Crown height', max(v.co.z for v in mesh.vertices))
bpy.ops.export_scene.gltf(filepath=str(Path.cwd()/'assets/source/models/slice-alder.glb'),
                          export_animations=False, export_yup=True, export_normals=True)
