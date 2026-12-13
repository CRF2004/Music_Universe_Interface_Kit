"""Blender 5.2: blender -b -t 4 -P scripts/build-afternoon-home.py"""
import bpy
from math import cos, sin, tau, atan2
from mathutils import Euler, Vector
from pathlib import Path
from random import Random

rng = Random(217)
verts, faces, colors = [], [], []
wood, honey, trim = '81503b', 'c58a55', '543f36'
jade, pine, cream = '498480', '275453', 'ffedc2'
clay, red, yellow = 'c46b4d', 'dd5441', 'ffbd48'


# Author in the same Y-up frame as the porch, seats and bell interaction.
def solid(color, pos, rings, rotation=(0, 0, 0)):
    start = len(verts)
    n = len(rings[0])
    transform = Euler(rotation).to_matrix()
    for ring in rings:
        for p in ring:
            x, y, z = transform @ Vector(p) + Vector(pos)
            verts.append((x, -z, y))
            colors.append(color)
    faces.append(tuple(range(start, start + n)))
    for row in range(len(rings) - 1):
        for i in range(n):
            a = start + row*n + i
            b = start + row*n + (i+1) % n
            faces.append((a, a+n, b+n, b))
    faces.append(tuple(reversed(range(len(verts)-n, len(verts)))))


def box(c, p, size, rotation=(0, 0, 0)):
    w, h, d = size
    solid(c, p, [[(x*w/2, y*h/2, z*d/2) for x, z in
                  [(-1,-1), (1,-1), (1,1), (-1,1)]] for y in [-1,1]], rotation)


def lathe(c, p, profile, n=10, rotation=(0, 0, 0)):
    solid(c, p, [[(r*cos(tau*i/n), y, r*sin(tau*i/n)) for i in range(n)]
                 for y, r in profile], rotation)


def bloom(x, y, z, c):
    for i in range(5):
        a = i*tau/5
        lathe(c, (x+.053*cos(a), y, z+.053*sin(a)), [(-.03,.02),(.01,.051),(.04,.023)], 5)
    lathe(yellow, (x,y,z), [(0,.045),(.055,.025)], 6)


def flowers(x, y, z, count, spread):
    for i in range(count):
        a = i*2.4
        u, v = x+spread*cos(a), z+spread*sin(a)
        h = rng.uniform(.15,.32)
        lathe(rng.choice(['47734a','74954a','92b955']), (u,y,v),
              [(-.05,.045),(h*.53,.115),(h,.012)], 5, (.34*sin(a),0,-.34*cos(a)))
        if i%3:
            bloom(u+.08*cos(a),y+h,v+.08*sin(a),rng.choice([red,cream,'ff9676']))


# Limewash, mixed masonry, timber corner posts.
box('b39a7f',(0,.08,0),(5.25,.24,4.68))
box('f7dcad',(0,1.72,0),(4.8,3.2,4.2))
for side in [-1,1]:
    for i in range(8):
        box(rng.choice(['ba9c80','d1b795','ac9380']), (side*2.41,.345,(i-3.5)*.53),(.12,.29,.51))
    for x in [-2.35,2.35]:
        box(wood,(x,1.85,side*2.06),(.18,2.95,.18))
    box(wood,(side*2.4,3.05,0),(.18,.21,4.65))
    box(honey,(0,3.17,side*2.14),(4.86,.16,.12))
    solid('efcc94', (0,3.21,side*2.05),
          [[(x*w,y,z*.05) for x,z in [(-1,-1),(1,-1),(1,1),(-1,1)]]
           for y,w in [(0,2.45),(1.52,.025)]])
    for i in range(5):
        box(jade,(0,3.51+i*.1,side*2.115),(.86-i*.09,.067,.06))

# Overlapping ceramic courses and rounded ridge caps.
pitch = atan2(1.6,2.8)
for side in [-1,1]:
    rot = (0,0,-side*pitch)
    box(trim,(side*1.4,4,0),(3.29,.19,5.12),rot)
    for row in range(7):
        x = (row+.5)*.4
        for j in range(16):
            z = (j-7.5)*.32
            c = rng.choice(['437e7a','518984','61978a','528c82','578e80'])
            box(c,(side*x,4.98-x*4/7,z),(.514,.104,.316),(0,0,-side*(pitch-.065)))
            box('76a392',(side*x,5.034-x*4/7,z-.14),(.51,.058,.055),rot)
    for z in [-2.56,2.56]:
        box(honey,(side*1.4,4.11,z),(3.34,.16,.105),rot)
    for i in range(13):
        box(wood,(side*2.56,3.24,(i-6)*.38),(.44,.135,.105),rot)
for i in range(17):
    lathe(pine,(0,5.01,(i-8)*.31),[(-.16,.14),(.16,.118)],10,(tau/4,0,0))
box(clay,(1.6,4.39,.8),(.54,1.26,.54))
for h in [4.68,4.97]:
    box('e69465',(1.6,h,.8),(.65,.115,.65))
box(trim,(1.6,5.034,.8),(.41,.02,.41))

# Local window coordinates: positive depth projects towards the garden.
def window(cx, cz, angle, width):
    def put(c, x, y, depth, w, h, d):
        box(c,(cx+x*cos(angle)+depth*sin(angle),y,cz-x*sin(angle)+depth*cos(angle)),
            (w,h,d),(0,angle,0))
    put(pine,0,1.91,.05,width+.18,1.45,.13)
    put('689697',0,1.92,.125,width,1.25,.04)
    put('ffd88c',0,1.69,.151,width,.77,.02)
    for i in [-1,0,1]:
        put(cream,i*width/4,1.92,.175,.044,1.26,.04)
    for y in [1.72,2.1]:
        put(cream,0,y,.18,width,.045,.04)
    for side in [-1,1]:
        x = side*(width/2+.28)
        put(pine,x,1.92,.08,.35,1.42,.105)
        for j in range(9):
            put(jade,x,1.35+j*.14,.15,.3,.1,.06)
    put(honey,0,1.19,.14,width+.43,.12,.37)
    put(wood,0,2.68,.12,width+.48,.12,.32)


for x in [-1.51,1.51]:
    window(x,-2.1,tau/2,.78)
for side in [-1,1]:
    window(side*2.4,0,side*tau/4,1.69)
    box(clay,(side*2.58,1.21,0),(.38,.29,1.99))
    box('e89567',(side*2.58,1.35,0),(.42,.077,2.08))
    for j in range(5):
        flowers(side*2.59,1.37,(j-2)*.38,7,.134)

box(trim,(0,1.44,-2.14),(1.18,2.46,.15))
for i in range(6):
    box(wood,((i-2.5)*.17,1.43,-2.23),(.16,2.32,.06))
box(yellow,(.37,1.24,-2.305),(.09,.095,.1))
for j in range(9):
    box(honey,(0,.2,-2.25-j*.153),(2.8,.18,.148))
for x in [-1.2,1.2]:
    box(wood,(x,1.52,-3.25),(.12,2.52,.12))
    box(honey,(x,.44,-3.25),(.19,.32,.19))
    x *= .77
    lathe(red,(x,2.19,-3.21),[(-.24,.1),(-.15,.17),(.1,.17),(.21,.1)],12)
    for y in [1.95,2.41]:
        lathe(yellow,(x,y,-3.21),[(-.03,.105),(.03,.105)])
    lathe(wood,(x,2.53,-3.21),[(-.12,.015),(.19,.015)])
    lathe(red,(x,1.83,-3.21),[(-.1,.035),(.1,.011)])
box(wood,(0,2.77,-2.85),(3.13,.16,1.51),(-.13,0,0))
for i in range(14):
    box(jade,((i-6.5)*.225,2.87,-2.85),(.217,.08,1.56),(-.13,0,0))
for x in [-2.15,2.2]:
    lathe(clay,(x,0,-2.73),[(0,.17),(.35,.245),(.39,.27),(.46,.27)])
    flowers(x,.46,-2.73,13,.19)

# Keep the rear seat beyond the flower box. Translate the table, seats and
# plinth together in the house frame used by afternoonStaging.ts.
table_start = len(verts)
box('b59573',(3.4,-.19,-.79),(3.07,.33,3.47))
for i in range(10):
    box('d1b08a' if i%2 else 'daba94',(3.4,-.025,-2.34+i*.345),(3.1,.05,.34))
for i in range(7):
    box(honey if i%2 else 'b47b50',(3.4,.77,-1.626+i*.242),(1.5,.1,.237))
for x in [2.9,3.9]:
    for z in [-1.5,-.3]:
        box(wood,(x,.38,z),(.1,.76,.1))
box('b85240',(3.4,.827,-.9),(.44,.012,1.71))
for x in [3.23,3.57]:
    box(cream,(x,.836,-.9),(.023,.006,1.71))
for x,z in [(3,-1.35),(3.85,-.9),(3,-.42)]:
    lathe(cream,(x,.82,z),[(0,.115),(.045,.184),(.06,.18)],16)
    lathe('e7a446',(x,.88,z),[(0,.108),(.066,.111),(.086,.079)],12)
    lathe(clay,(x,.967,z),[(0,.037),(.009,.035)],6)
for x,z in [(2.35,-.9),(4.4,-.9),(3.4,.42)]:
    lathe(honey,(x,.43,z),[(-.04,.25),(.023,.27),(.04,.24)],16)
    for i in range(3):
        a = i*tau/3
        box(wood,(x+.15*cos(a),.2,z+.15*sin(a)),(.075,.41,.075))
lathe(jade,(3.4,.84,-1.41),[(0,.09),(.08,.145),(.18,.113),(.21,.08)])
lathe(pine,(3.4,1.05,-1.41),[(0,.102),(.036,.05),(.065,.025)])
lathe(jade,(3.54,.984,-1.41),[(-.1,.06),(.1,.028)],8,(0,0,-.85))

for i in range(table_start,len(verts)):
    x,y,z = verts[i]
    verts[i] = (x+.95,y,z-.10)

mesh = bpy.data.meshes.new('Afternoon cottage')
mesh.from_pydata(verts, [], faces)
attr = mesh.color_attributes.new(name='Color', type='BYTE_COLOR', domain='POINT')
for value, color in zip(attr.data, colors):
    value.color_srgb = (*[v/255 for v in bytes.fromhex(color)], 1)
mesh.update()
paint = bpy.data.materials.new('Matte ceramic and timber')
paint.use_nodes = True
nodes = paint.node_tree.nodes
shader = next(n for n in nodes if n.type == 'BSDF_PRINCIPLED')
shader.inputs['Metallic'].default_value = 0
shader.inputs['Roughness'].default_value = .92
vertex = nodes.new('ShaderNodeVertexColor')
vertex.layer_name = attr.name
paint.node_tree.links.new(vertex.outputs[0], shader.inputs['Base Color'])
mesh.materials.append(paint)
obj = bpy.data.objects.new('afternoon-home', mesh)
scene = bpy.data.scenes.new('Afternoon cottage')
scene.collection.objects.link(obj)
path = Path(__file__).resolve().parents[1] / 'assets/source/models/afternoon-home.glb'
with bpy.context.temp_override(scene=scene, view_layer=scene.view_layers[0]):
    bpy.ops.export_scene.gltf(filepath=str(path), use_active_scene=True)
print(path, len(mesh.polygons))
