"""Blender 5.2.5 -b --factory-startup -P scripts/slice-finale.py
Authoring coordinates are in metres, Y up. The hook seat is (0, 2.16, .12).
"""
from pathlib import Path
from math import pi, sin, cos
import bpy

out = Path(__file__).resolve().parents[1] / 'assets/source/models'
bpy.ops.wm.read_factory_settings(use_empty=True)
palette = dict(Cedar='e3b588', Beam='b88359', Trim='743f2c', Paper='ffbb69',
               Wick='fff7c6', Brass='bf8348', Iron='532f26', Rice='fff8df',
               Crystal='b4eaff', Lip='d8ffff', Cord='a3482e', Clapper='ffcf72')
mats = {}
for name, color in palette.items():
    m = mats[name] = bpy.data.materials.new(name)
    m.use_nodes = True
    node = m.node_tree.nodes['Principled BSDF'].inputs
    node['Base Color'].default_value = tuple((c / 255)**2.2 for c in bytes.fromhex(color)) + (1,)
    node['Roughness'].default_value = .74
    if name in ('Paper', 'Wick'):
        node['Emission Color'].default_value = node['Base Color'].default_value
        node['Emission Strength'].default_value = .82
    if name == 'Crystal':
        node['Transmission Weight'].default_value = .94
        node['IOR'].default_value = 1.46
        node['Roughness'].default_value = .03


def finish(material, parent=None, bevel=0):
    obj = bpy.context.object
    obj.data.materials.append(mats[material])
    obj.parent = parent
    if bevel:
        mod = obj.modifiers.new('Edge', 'BEVEL')
        mod.width, mod.segments = bevel, 1
    return obj


def box(x, y, z, w, h, d, material='Beam'):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, -z, y))
    obj = bpy.context.object
    obj.dimensions = w, d, h
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return finish(material, bevel=min(.009, min(w, h, d)*.14))


def turned(x, y, z, profile, material, parent=None, sides=48):
    verts, faces = [], []
    for j, (height, radius) in enumerate(profile):
        for i in range(sides):
            a = i * 2 * pi / sides
            verts.append((x+radius*cos(a), -z+radius*sin(a), y+height))
            if j:
                k, l = j*sides+i, j*sides+(i+1) % sides
                faces.append((k-sides, l-sides, l, k))
    mesh = bpy.data.meshes.new(material)
    mesh.from_pydata(verts, [], faces)
    for poly in mesh.polygons:
        poly.use_smooth = True
    obj = bpy.data.objects.new(material, mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mats[material])
    obj.parent = parent


def ring(x, y, z, radius, width, material='Brass', vertical=False, parent=None):
    bpy.ops.mesh.primitive_torus_add(major_radius=radius, minor_radius=width,
                                    location=(x, -z, y), rotation=(pi/2 if vertical else 0, 0, 0))
    finish(material, parent)


def export(name):
    bpy.ops.export_scene.gltf(filepath=str(out / f'slice-{name}.glb'), export_apply=True)
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete()


# Engawa, fascia, deep joints and recessed sliding panels
for i in range(28):
    box(.67, -.049, 1.22-i*.22, 2.72, .098, .217, 'Cedar')
    box(.55, 2.59, 1.22-i*.22, 4.3, .09, .217, 'Beam')
    if i % 3 == 0:
        box(.51, 2.46, 1.22-i*.22, 4.26, .17, .115)
box(-.67, -.105, -1.74, .12, .21, 6.16, 'Trim')
for x in (-.59, 1.87):
    box(x, 2.36, -1.74, .18, .2, 6.16)
    for z in (-.59, -2.64, -4.64):
        box(x, 1.18, z, .16, 2.36, .16)
        box(x, .085, z, .19, .17, .19, 'Trim')
        box(x, 2.2, z, .22, .13, .26, 'Trim')
for y in (.1, .79):
    box(-.59, y, -2.6, .115, .092, 4.1, 'Cedar')
    box(.65, y, -4.64, 2.5, .092, .115, 'Cedar')
for i in range(20):
    box(-.59, .44, -.7-i*.2, .05, .68, .046)
for i in range(12):
    box(-.5+i*.2, .44, -4.64, .046, .68, .05)
box(1.88, 1.27, -1.74, .045, 2.23, 6.2, 'Paper')
box(1.82, .22, -1.74, .1, .44, 6.2)
for i in range(31):
    box(1.83, 1.32, 1.35-i*.2, .068, 1.92, .07 if i % 5 == 0 else .023, 'Trim')
for i in range(8):
    box(1.81, .44+i*.26, -1.74, .045, .031, 6.18, 'Trim')

# Low hook and suspended ribbed lantern
box(0, 2.31, .12, .054, .16, .052, 'Iron')
ring(0, 2.197, .12, .037, .007, 'Brass', True)
x = -1.06
box(x, 2.29, .12, .021, .24, .021, 'Iron')
ring(x, 2.15, .12, .041, .008, 'Brass', True)
turned(x, 2.1, .12, [(-.06,.19),(-.04,.17),(.008,.06),(.03,.024),(.035,.001)], 'Brass')
turned(x, 2.1, .12, [(-.34,.077),(-.28,.12),(-.21,.135),(-.13,.13),(-.05,.086)], 'Wick')
for i in range(11):
    ring(x, 2.035-i*.026, .12, .1+.036*sin(i*pi/10), .0027, 'Brass')
turned(x, 1.76, .12, [(-.035,.001),(-.035,.13),(-.01,.13),(.024,.096)], 'Iron')
export('porch')

# Bell is suspended from the origin. Two nested pendulums share attachment points.
ring(0, -.018, 0, .018, .004, vertical=True)
turned(0, 0, 0, [(-.194,.003),(-.035,.003)], 'Cord', sides=10)
turned(0, 0, 0, [(-.204,.017),(-.195,.021),(-.184,.013),(-.18,.003)], 'Brass')
turned(0, -.31, 0, [(.112*cos(a),.112*sin(a)) for a in
       [2.28-i*.08 for i in range(29)]], 'Crystal', sides=64)
ring(0, -.383, 0, .085, .0036, 'Lip')
ring(0, -.376, 0, .09, .0015, 'Brass')
bpy.ops.object.empty_add(location=(0, 0, -.20))
tongue = bpy.context.object
tongue.name = 'Tongue'
turned(0, 0, 0, [(-.265,.0023),(0,.0023)], 'Cord', tongue, 10)
turned(0, 0, 0, [(-.211,.002),(-.203,.012),(-.154,.013),(-.143,.004)], 'Clapper', tongue)
bpy.ops.object.empty_add(location=(0, 0, -.26))
strip = bpy.context.object
strip.name = 'Streamer'
strip.parent = tongue
ring(0, -.009, 0, .008, .003, 'Iron', True, strip)
verts, faces = [], []
for i in range(25):
    t = i/24
    for side in [-1, 1]:
        verts.append((side*.049+.04*t*t, .016*sin(7*t)+side*.014*sin(5*t), -.32*t-.014))
    if i:
        j = i*2
        faces.append((j-2, j, j+1, j-1))
mesh = bpy.data.meshes.new('Note')
mesh.from_pydata(verts, [], faces)
obj = bpy.data.objects.new('Note', mesh)
bpy.context.collection.objects.link(obj)
obj.data.materials.append(mats['Rice'])
obj.parent = strip
export('windchime')
