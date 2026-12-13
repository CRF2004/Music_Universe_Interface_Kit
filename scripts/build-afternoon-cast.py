"""Build the three MIT paper puppets with Blender 5.2 in background mode.

blender -b --factory-startup -P scripts/build-afternoon-cast.py
Geometry and pose angles below use the game's Y-up, +Z-forward local frame.
"""
import bpy
from contextlib import contextmanager
from math import sin, cos, tau, radians
from mathutils import Vector, Euler, Matrix
from pathlib import Path

root = Path(__file__).resolve().parents[1]
basis = Matrix(((1,0,0),(0,0,-1),(0,1,0)))
ivory, gold, vermilion, rose = 'fff2c6', 'ffbd38', 'db422b', 'ec876c'
ink, hair, shine, skin = '342634', '432c35', '694139', 'ffc096'
teal, dark, blue, sea = '247871', '203f51', '345776', '73bcab'
ochre, cedar, umber = 'e19339', '9c4c30', '69352c'
silver, white = 'b6b3a4', 'fff3da'
joints = {}


def material():
    paint = bpy.data.materials.new('Gouache')
    paint.use_nodes = True
    nodes = paint.node_tree.nodes
    shader = next(n for n in nodes if n.type == 'BSDF_PRINCIPLED')
    shader.inputs['Roughness'].default_value = .95
    vertex = nodes.new('ShaderNodeVertexColor')
    vertex.layer_name = 'Color'
    vertex.location = (-520, 380)
    paint.node_tree.links.new(vertex.outputs[0], shader.inputs['Base Color'])
    return paint


@contextmanager
def part(name, pos, parent=None):
    # Keep the pivot on an empty so Meshopt can quantize its child independently.
    pivot = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(pivot)
    joints[name] = pivot
    if parent:
        pivot.parent = joints[parent]
    pivot.location = basis @ Vector(pos)
    vertices.clear()
    faces.clear()
    colors.clear()
    yield
    mesh = bpy.data.meshes.new(name+'-paper')
    mesh.from_pydata(vertices, [], faces)
    attr = mesh.color_attributes.new(name='Color', type='BYTE_COLOR', domain='POINT')
    for value, color in zip(attr.data, colors):
        value.color_srgb = (*[v/255 for v in bytes.fromhex(color)], 1)
    mesh.materials.append(paint)
    mesh.update()
    obj = bpy.data.objects.new(name+'-paint', mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.parent = pivot


def solid(c, p, rings, rot=(0,0,0)):
    n, start = len(rings[0]), len(vertices)
    transform = Euler(rot).to_matrix() if isinstance(rot, tuple) else rot
    for ring in rings:
        for point in ring:
            vertices.append(basis @ (Vector(p) + transform @ Vector(point)))
            colors.append(c)
    faces.append(tuple(range(start, start+n)))
    for row in range(len(rings)-1):
        for i in range(n):
            a = start + row*n + i
            b = start + row*n + (i+1)%n
            faces.append((a,a+n,b+n,b))
    faces.append(tuple(reversed(range(len(vertices)-n, len(vertices)))))


def form(c, p, profile, n=12, rot=(0,0,0)):
    solid(c, p, [[(w*cos(tau*i/n), y, d*sin(tau*i/n)) for i in range(n)]
                 for y,w,d in profile], rot)


def oval(c, p, size, rot=(0,0,0), n=10):
    x,y,z = size
    form(c,p,[(y*h,x*r,z*r) for h,r in
              [(-.98,.17),(-.72,.71),(-.3,.96),(.3,.96),(.72,.71),(.98,.17)]],n,rot)


def panel(c,p,size,rot=(0,0,0)):
    w,h,d = size
    rim = [(-.8,-1),( .8,-1),(1,-.72),(1,.72),(.8,1),(-.8,1),(-1,.72),(-1,-.72)]
    solid(c,p,[[(x*w/2,y*h/2,z*d/2) for x,z in rim] for y in [-1,1]],rot)


def stroke(c,a,b,r):
    u,v = Vector(a),Vector(b)
    h = (v-u).length/2
    form(c,(u+v)/2,[(-h,r,r),(h,r,r)],7,Vector((0,1,0)).rotation_difference(v-u).to_matrix())


def flower(x,y,z,r):
    for i in range(5):
        a = tau*i/5
        oval(ivory,(x+r*cos(a),y+r*sin(a),z),(r*.82,r*.6,.012),(0,0,a),6)
    oval(gold,(x,y,z+.012),(r*.68,r*.68,.014),n=7)


def face():
    with part('head',(0,1.34,0)):
        form(skin,(0,0,0),[(-.235,.119,.13),(-.199,.222,.203),(-.12,.282,.254),
            (-.032,.306,.272),(.086,.301,.268),(.19,.259,.22),(.245,.166,.16)],20)
        for s in (-1,1):
            oval(skin,(s*.3,-.059,0),(.062,.078,.046))
            oval(rose,(s*.321,-.055,.033),(.026,.037,.015))
            oval(rose,(s*.186,-.09,.202),(.06,.032,.014),(0,s*.69,0))
            if not old:
                for i in range(3):
                    x=.163+i*.019
                    oval(cedar,(s*x,-.085+(i%2)*.012,.232-i*.015),(.006,.006,.006),n=6)
            oval(white if old else hair,(s*.116,.069,.254),
                 (.053,.021 if old else .012,.012),(0,s*.39,-s*.14))
        oval('e79a70' if old else 'f8a57a',(0,-.066,.27),
             (.05,.048,.048) if old else (.025,.018,.018))
        if old:
            # Narrow tortoiseshell frames and an arched bridge.
            for s in (-1,1):
                loop = [(s*.116+.096*cos(tau*i/20),-.02+.088*sin(tau*i/20),.289)
                        for i in range(20)]
                for i,a in enumerate(loop):
                    stroke(ink,a,loop[(i+1)%20],.009)
                stroke(umber,(s*.21,-.02,.288),(s*.307,.008,.01),.011)
                oval(white,(s*.056,-.123,.26),(.084,.035,.036),(0,0,-s*.21))
                oval(silver,(s*.252,.093,-.084),(.089,.15,.18))
                oval(white,(s*.252,.13,-.07),(.083,.119,.172))
            stroke(ink,(-.022,.002,.29),(.022,.002,.29),.009)
            oval(silver,(0,.069,-.135),(.301,.219,.171))
            for i in range(5):
                oval(white,(-.18+.09*i,.236+.025*sin(i),.001),(.113,.085,.18),(0,.13,-.3))
            oval(white,(.083,.303,.025),(.125,.051,.085),(0,0,.42))
            oval(white,(0,-.212,.139),(.093,.048,.044))
        else:
            oval(hair,(0,.082,-.074),(.333,.256,.255),n=16)
            if child:
                oval(hair,(0,.17,.049),(.289,.159,.22),n=16)
            for s in (-1,1):
                oval(hair,(s*.265,.052,.092),(.068,.143,.122),(0,0,s*.18))
            for i in range(5):
                x = (i-2)*.095
                oval(hair,(x,.163+.021*cos(i*2),.226-2*x*x),(.093,.086,.064),
                     (0,x*3,.39 if child else -.39))
            if child:
                for s in (-1,1):
                    oval(hair,(s*.297,.186,-.112),(.146,.149,.15))
                    oval(shine,(s*.305,.264,-.068),(.104,.06,.096))
                    for k in (-1,1):
                        oval(vermilion,(s*(.316+k*.045),.142,.042),(.045,.079,.031),
                             (0,0,-s*k*.68))
                    oval(gold,(s*.319,.135,.067),(.029,.029,.026))
                    oval(hair,(s*.237,-.089,-.151),(.097,.148,.105))
                flower(-.226,.187,.192,.036)
            elif adult:
                oval(hair,(0,.167,.031),(.301,.173,.232),n=18)
                for i in range(4):
                    oval(shine,(-.19+i*.087,.265,.135),(.076,.026,.055),(0,0,.39))
                for s in (-1,1):
                    stroke(ink,(s*.126,.046,.268),(s*.193,.062,.236),.009)
            else:
                # A shallow straw crown with turned brim, indigo ribbon and leaf.
                form('efb65c',(0,0,0),[(.157,.418,.376),(.181,.434,.387),
                     (.22,.308,.284),(.328,.263,.237),(.386,.198,.168)],24)
                form(ivory,(0,0,0),[(.159,.424,.381),(.177,.436,.391)],24)
                form(teal,(0,0,0),[(.218,.317,.288),(.275,.292,.268)],24)
                form(gold,(0,0,0),[(.282,.288,.262),(.291,.286,.26)],24)
                oval(sea,(.305,.337,.029),(.049,.107,.021),(0,0,-.56))
                oval(teal,(.347,.288,.037),(.038,.096,.026),(0,0,-1.14))
                flower(.292,.252,.082,.027)
    with part('eyes',(0,-.024,.254),'head'):
        for s in (-1,1):
            oval(ink,(s*.111,0,0),(.026,.04,.018))
            oval(white,(s*.111-.006,.015,.015),(.009,.012,.005),n=7)
    with part('smile',(0,-.157 if old else -.131,.229 if old else .248),'head'):
        for s in (-1,1):
            stroke(umber,(0,-.007,.005),(s*.045,.007,0),.007)
        oval('9d4236',(0,-.003,0),(.035,.009,.009))


def outfit():
    with part('torso',(0,.83,0)):
        oval(skin,(0,.265,0),(.128,.141,.127))
        form(shirt,(0,0,0),[(-.253,.275,.188),(-.18,.279,.19),(.064,.254,.184),
                            (.187,.269,.157),(.243,.149,.125)],16)
        oval(shirt,(0,.129,0),(.32,.098,.137))
        panel(pants,(0,-.288,0),(.394,.193,.275) if child else (.437,.193,.298))
        if not child:
            form(pants,(0,0,0),[(-.255,.28,.196),(-.215,.283,.199)],16)
        if adult:
            for s in (-1,1):
                stroke(blue,(s*.134,.222,.09),(s*.059,.096,.189),.045)
            for i in range(4):
                oval(ochre,(0,.08-i*.084,.19),(.013,.013,.009))
            # Canvas messenger bag and the old straw hat's green leaf pin.
            for z in [-1,1]:
                stroke(umber,(-.19,.214,z*.15),(.236,-.2,z*.209),.032)
            panel(cedar,(.127,-.123,-.234),(.394,.299,.125))
            panel(ochre,(.127,-.068,-.301),(.403,.153,.024))
            panel(umber,(.127,-.139,-.319),(.056,.109,.018))
            oval(gold,(.127,-.152,-.332),(.018,.018,.008))
            oval(sea,(.25,-.059,-.321),(.022,.049,.01),(0,0,-.65))
        elif old:
            panel(teal,(0,-.096,.18),(.41,.383,.036))
            for s in (-1,1):
                stroke(teal,(s*.157,.215,.103),(s*.148,.072,.198),.026)
                oval(gold,(s*.145,.056,.203),(.015,.015,.012))
            panel(dark,(0,-.168,.207),(.286,.129,.027))
            stroke(ochre,(.073,-.125,.215),(.097,.004,.207),.017)
            stroke(ivory,(-.133,-.114,.224),(.133,-.114,.224),.008)
            for s in (-1,1):
                stroke(teal,(s*.15,.212,-.138),(-s*.176,-.164,-.205),.026)
        elif child:
            form(vermilion,(0,0,0),[(-.313,.299,.211),(-.264,.292,.206),(.044,.238,.188)],16)
            panel(vermilion,(0,.066,.166),(.306,.165,.055))
            for s in (-1,1):
                stroke(vermilion,(s*.154,.2,.095),(s*.132,.071,.195),.026)
                oval(gold,(s*.124,.087,.196),(.019,.019,.013))
            flower(0,-.067,.202,.037)
            form(ivory,(0,0,0),[(-.283,.299,.214),(-.265,.296,.211)],16)
            panel('b1352c',(0,-.047,-.184),(.36,.29,.058))
            oval(gold,(0,.031,-.224),(.027,.028,.014))
        else:
            # Indigo satchel with a cream swallow picked out in folded strips.
            for s in (-1,1):
                stroke(umber,(s*.169,.21,.1),(s*.169,-.213,.154),.023)
            panel(dark,(0,-.055,-.222),(.423,.372,.169))
            panel(blue,(0,.044,-.293),(.438,.185,.065))
            panel(ochre,(0,-.052,-.318),(.064,.096,.023))
            oval(gold,(0,-.074,-.333),(.018,.018,.011))
            for s in (-1,1):
                stroke(ivory,(0,.006,-.333),(s*.066,.069,-.334),.014)
                stroke(ivory,(s*.065,.069,-.334),(s*.127,.077,-.33),.011)
                panel(cedar,(s*.134,-.155,-.312),(.063,.112,.027))
            panel(ivory,(.083,-.075,.181),(.115,.135,.018))
            stroke(teal,(.017,-.023,.201),(.147,-.023,.188),.009)
        accent = dark if old else teal if child else vermilion
        form(accent,(0,0,0),[(.195,.219,.178),(.253,.174,.153)],14)
        if not old:
            oval(accent,(.061,.18,.174),(.058,.052,.044))
            for s in (-1,1):
                oval(accent,(.061+s*.05,.119,.192),(.034,.087,.022),(0,0,s*.51))


def limbs():
    for s,name in [(-1,'left'),(1,'right')]:
        with part(name+'-arm',(s*.3,1.02,0)):
            form(shirt,(0,0,0),[(-.225,.085,.091),(-.115,.104,.109),
                 (-.006,.114,.108),(.066,.079,.078),(.084,.034,.039)])
            form(teal if old else ivory,(0,0,0),[(-.225,.096,.099),(-.17,.102,.107)])
            form(ochre,(0,0,0),[(-.198,.1,.105),(-.184,.102,.108)])
        with part(name+'-forearm',(0,-.23,0),name+'-arm'):
            form(skin,(0,0,0),[(-.21,.056,.057),(-.067,.071,.07),(.023,.07,.067)])
            oval(skin,(0,-.235,.01),(.068,.078,.064))
            oval(skin,(-s*.054,-.217,.043),(.029,.044,.028))
            if s==1 and not old:
                form(teal,(0,0,0),[(-.175,.066,.065),(-.149,.069,.069)])
        with part(name+'-leg',(s*.125,.48,0)):
            form(pants,(0,0,0),[(-.256,.098,.098),(-.162,.112,.116),(.075,.116,.128)])
            form(blue if not old else teal,(0,0,0),[(-.249,.107,.107),(-.2,.114,.117)])
        with part(name+'-shin',(0,-.26,0),name+'-leg'):
            oval(pants if old else skin,(0,0,0),(.082,.081,.087))
            form(pants if old or adult else skin,(0,0,0),[(-.142,.068,.067),(.026,.081,.08)])
            form(ivory,(0,0,0),[(-.151,.073,.078),(-.065,.079,.079)])
            form(vermilion if child else teal,(0,0,0),[(-.089,.08,.082),(-.076,.081,.081)])
            oval(umber if old else vermilion if child else teal,(0,-.15,.052),(.109,.067,.173))
            panel(ink if old else ivory,(0,-.197,.057),(.209,.045,.309))
            if not old:
                oval(ivory,(0,-.154,.163),(.092,.048,.069))
                for z in [.071,.105]:
                    stroke(ivory,(-.053,-.092,z),(.053,-.092,z),.008)


vertices, faces, colors = [], [], []


def clip(name, joint, angles, step=4):
    """Store one editable action per pivot. Same-name NLA tracks form a GLB clip."""
    obj = joints[joint]
    obj.rotation_mode = 'QUATERNION'
    obj.animation_data_create()
    for i, xyz in enumerate(angles):
        rotation = Euler(tuple(radians(a) for a in xyz)).to_matrix()
        obj.rotation_quaternion = (basis @ rotation @ basis.transposed()).to_quaternion()
        obj.keyframe_insert(data_path='rotation_quaternion', frame=1+step*i)
    data = obj.animation_data
    action = data.action
    action.name = name+' '+joint
    data.action = None
    track = data.nla_tracks.new()
    track.name = name
    strip = track.strips.new(name,1,action)
    strip.action_slot = action.slots[0]
    obj.rotation_quaternion.identity()


def animate():
    # First contact, weight transfer, passing and lift, repeated on the other foot.
    amplitude = .66 if old else 1.13 if child else 1
    for s,side in [(-1,'left'),(1,'right')]:
        offset = 4 if s == 1 else 0
        for joint, keys in [('leg',[-28,-19,-3,16,22,1,-25,-34]),
                            ('shin',[4,13,5,3,12,43,38,16]),
                            ('arm',[21,15,0,-17,-24,-18,0,16]),
                            ('forearm',[-8,-11,-17,-24,-26,-21,-14,-10])]:
            clip('Walk',side+'-'+joint,[(keys[(i+offset)%8]*amplitude,0,0) for i in range(9)],3)
    clip('Walk','torso',[(5,8*sin(tau*i/8),3*cos(tau*i/8)) for i in range(9)],3)
    clip('Walk','head',[(2+2*sin(tau*i/4),-4*sin(tau*i/8),-2*cos(tau*i/8)) for i in range(9)],3)
    if old:
        # A small, deliberate open-palmed invitation to the table.
        upper = [(0,0,0),(-18,0,10),(-39,0,26),(-34,0,22),(-23,0,18),(-7,0,5),(0,0,0)]
        lower = [-9,-42,-66,-59,-55,-25,-9]
        nod = [0,8,12,3,-3,1,0]
    elif child:
        upper = [(0,0,0),(-22,0,48),(-25,0,96),(-18,0,79),(-24,0,98),(-16,0,46),(0,0,0)]
        lower = [-9,-26,-22,-32,-26,-28,-9]
        nod = [0,-7,3,-5,7,1,0]
    else:
        upper = [(0,0,0),(-9,0,3),(-24,0,4),(-18,0,4),(-11,0,2),(-4,0,0),(0,0,0)]
        lower = [-9,-32,-57,-41,-28,-14,-9]
        nod = [0,6,16,3,9,3,0]
    clip('Greet','right-arm',upper,7)
    bends = [0,28,39,76,42,28,0] if child else [0]*7
    clip('Greet','right-forearm',[(x,0,z) for x,z in zip(lower,bends)],7)
    clip('Greet','head',[(x,0,(-.75 if child else .25)*x) for x in nod],7)
    clip('Greet','torso',[(x*.46,0,0) for x in nod],7)
    for side in ['left','right']:
        clip('Sit',side+'-leg',[(x,0,0) for x in (0,-12,-47,-79,-77)])
        clip('Sit',side+'-shin',[(x,0,0) for x in (0,21,64,89,83)])
        clip('Sit',side+'-arm',[(x,0,0) for x in (0,-15,-30,-22,-19)])
        clip('Sit',side+'-forearm',[(x,0,0) for x in (-9,-21,-19,-46,-58)])
    clip('Sit','head',[(x,0,0) for x in (0,13,16,7,4)])
    clip('Sit','torso',[(x,0,0) for x in (0,11,14,7,4)])


import sys
for kind in (['adult'] if '--adult' in sys.argv else ['player','xiaoman','grandfather']):
    adult = kind == 'adult'
    bpy.ops.wm.read_factory_settings(use_empty=True)
    joints.clear()
    old, child = kind=='grandfather', kind=='xiaoman'
    shirt = '376064' if adult else ivory if old else 'ffbd47' if child else 'f48443'
    pants = dark if old or adult else teal if child else blue
    paint = material()
    face()
    outfit()
    limbs()
    if adult:
        for name, obj in joints.items():
            if name=='head':
                obj.scale *= .83
                obj.location.z += .21
            elif name=='torso' or name.endswith('-arm'):
                obj.location.z += .185
                obj.scale.z *= 1.14
            elif name.endswith('-leg'):
                obj.location.z += .151
                obj.scale.z *= 1.31
    scene = bpy.context.scene
    scene.render.fps = 24
    bpy.context.preferences.filepaths.save_version = 0
    scene.frame_end = 43
    animate()
    scene.frame_set(1)
    path = root/'assets/source/models'/f'afternoon-{kind}.glb'
    bpy.ops.export_scene.gltf(filepath=str(path), export_animation_mode='NLA_TRACKS',
                              export_force_sampling=True, export_frame_range=False)
    for area in bpy.context.screen.areas:
        if area.type == 'VIEW_3D':
            space = area.spaces.active
            space.shading.color_type = 'VERTEX'
            space.overlay.show_overlays = False
            view = space.region_3d
            view.view_location = Vector((0,0,.88))
            view.view_rotation = Vector((-.32,1,-.14)).to_track_quat('-Z','Y')
            view.view_distance = 3.15
    folder = root/'output'/'afternoon-cast'
    folder.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(folder/f'{kind}.blend'))
