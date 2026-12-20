"""blender -b -t 4 --factory-startup -P scripts/slice-bridge.py"""
from pathlib import Path
import random
from math import sin, cos, pi
import bpy

bpy.ops.wm.read_factory_settings(use_empty=True)
random.seed(152)
pick = random.choice
stone = ['76685a','948579','857769','ae9073','897868','685e58']
materials = {}
parts = []


def block(profile, depth, color, bevel=.022):
    mesh = bpy.data.meshes.new("Ashlar")
    verts = [(x, y, h) for y in (-depth, depth) for x, h in profile]
    mesh.from_pydata(verts, [], [(0,1,2,3), (7,6,5,4)] +
                     [(i,i+4,(i+1)%4+4,(i+1)%4) for i in range(4)])
    obj = bpy.data.objects.new("Stone", mesh)
    bpy.context.collection.objects.link(obj)
    if color not in materials:
        mat = bpy.data.materials.new(color)
        mat.diffuse_color = tuple((v/255)**2.2 for v in bytes.fromhex(color)) + (1,)
        materials[color] = mat
    mesh.materials.append(materials[color])
    mod = obj.modifiers.new('Worn edges', 'BEVEL')
    mod.width, mod.segments = bevel, 2
    parts.append(obj)


for cx in (-.8,):
    for i in range(21):
        a, b = i*pi/21, (i+1)*pi/21
        def point(angle, radius):
            return cx + radius*cos(angle)*2.6/1.48, .19 + radius*sin(angle)*1.61/1.48
        r = 1.88 if i == 10 else 1.84
        block([point(a,r), point(b,r), point(b,1.48), point(a,1.48)],
              random.uniform(.55,.61), pick(stone))
        x,h = point(a,r)
        u,k = point(b,r)
        block([(x,h),(x,2.3),(u,2.3),(u,k)], .51, pick(stone))
    for i in range(20):
        x = cx - 3.8 + .38*i
        block([(x,2.29),(x+.38,2.29),(x+.38,2.49),(x,2.49)],.62,pick(stone))
        if i % 4 == 0 or i == 19:
            block([(x,2.49),(x+.19,2.49),(x+.19,2.89),(x,2.89)],.6,pick(stone))
    for side in (-1,1):
        x = cx + side*2.6
        u = cx + side*3.8
        block([(x,-.6),(u,-.6),(u,.19),(x,.19)],.64,pick(stone))
        for i in range(7):
            x = cx + side*3.21
            h = .19+i*.30
            block([(x,h),(u,h),(u,h+.30),(x,h+.30)],.56,pick(stone))

bpy.context.view_layer.objects.active = parts[0]
for obj in parts:
    obj.select_set(True)
bpy.ops.object.convert(target='MESH')
bpy.ops.object.join()
parts[0].name = 'Bridge'
bpy.ops.export_scene.gltf(filepath=str(Path.cwd()/'assets/source/models/slice-bridge.glb'))
