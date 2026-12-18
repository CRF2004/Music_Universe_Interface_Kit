"""Blender 5.2.5 -b --factory-startup -P scripts/slice-props.py"""
from pathlib import Path
from math import pi
import random
import bpy

rng = random.Random(23)
out = Path(__file__).resolve().parents[1] / 'assets/source/models'
materials = {}
bpy.ops.wm.read_factory_settings(use_empty=True)


def finish(obj, color, edge=.012):
    if color not in materials:
        mat = bpy.data.materials.new(color)
        mat.diffuse_color = tuple((v/255)**2.2 for v in bytes.fromhex(color)) + (1,)
        mat.roughness = .84
        if color in ('393639', 'cf974d'):
            mat.metallic, mat.roughness = .58, .43
        mat.use_nodes = True
        inputs = mat.node_tree.nodes.get('Principled BSDF').inputs
        inputs['Base Color'].default_value = mat.diffuse_color
        inputs['Roughness'].default_value = mat.roughness
        inputs['Metallic'].default_value = mat.metallic
        materials[color] = mat
    obj.data.materials.append(materials[color])
    if edge:
        mod = obj.modifiers.new('Edge', 'BEVEL')
        mod.width, mod.segments = edge, 3


def block(x, y, h, w, d, height, color, edge=.012):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, h))
    obj = bpy.context.object
    obj.dimensions = (w, d, height)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    finish(obj, color, edge)


def join(name):
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.convert(target='MESH')
    bpy.ops.object.join()
    bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
    bpy.context.object.name = name
    return bpy.context.object


def export(name):
    bpy.ops.export_scene.gltf(filepath=str(out / f'slice-{name}.glb'))


iron, brass = '393639', 'cf974d'
for side in (-1, 1):
    x = side*.53
    for row in range(3):
        for i in range(5):
            block(side*.64, -.39+i*.43+row*.055, -.2+row*.21,
                  .4, .427, .208, rng.choice(['806e62', 'ae977a', '958377']), .027)
    block(x, 0, .83, .19, .24, 1.36, '884423', .019)
    block(x, 0, 1.52, .23, .28, .08, iron)
    block(side*.423, 0, .72, .046, .17, 1.48, iron)
    for h in (.36, .72):
        block(x, -.128, h, .195, .02, .048, 'ff3216', .004)
    for h in (.88, 1.27):
        block(x, 0, h, .212, .26, .086, iron)
        bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=.031, depth=.027,
                                            location=(x, -.14, h), rotation=(pi/2, 0, 0))
        finish(bpy.context.object, brass, .004)
block(0, 0, 1.27, 1.43, .195, .166, 'a55c30')
block(0, 0, 1.27, .2, .224, .2, iron)
frame = join('Channel')
frame.hide_set(True)
for i, color in enumerate(['af6131', '8c4926', 'ba713b']):
    h = .082+i*.166
    block(0, 0, h, .84, .11, .159, color)
    for j in range(6):
        block(rng.uniform(-.17,.17), -.056, h-.06+j*.022,
              rng.uniform(.12,.45), .003, rng.uniform(.002,.007), '72381e', 0)
for x in (-.32,.32):
    block(x, -.067, .253, .046, .026, .455, iron)
    for h in (.08,.41):
        block(x, -.084, h, .024, .012, .024, brass, .005)
block(0, 0, .022, .85, .146, .044, 'ffd284')
block(0, 0, .98, .086, .085, 1.08, iron)
block(0, 0, 1.54, .47, .092, .097, brass, .022)
join('Lift')
frame.hide_set(False)
export('gate')

bpy.ops.wm.read_factory_settings(use_empty=True)
materials.clear()


def fold(points, color):
    mesh = bpy.data.meshes.new('Crease')
    mesh.from_pydata(points, [], [tuple(range(len(points)))])
    obj = bpy.data.objects.new('Paper', mesh)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj
    obj.modifiers.new('Stock', 'SOLIDIFY').thickness = .008
    finish(obj, color, .003)


for s in (-1, 1):
    tip = (s*.59, 0, .32)
    for t in (-1, 1):
        keel = (s*.28, t*.112, 0)
        lip = (0, t*.214, .194)
        fold([keel, tip, lip], 'fff2da' if s == 1 else 'ffebc6')
        fold([lip, (0, t*.182, .163), tip], 'e8be88')
        fold([keel, lip, (0, t*.112, 0)], 'f2d2a4')
        fold([keel, (s*.28, 0, 0), tip], 'dfaf79')
        fold([(s*.305, 0, .055), (0, t*.098, .021), (0, 0, .443)],
             'fff6de' if s == -1 else 'f3d4a3')
fold([(-.28,-.112,0),(.28,-.112,0),(.28,.112,0),(-.28,.112,0)], 'd8ab78')
join('Origami')
export('boat')
