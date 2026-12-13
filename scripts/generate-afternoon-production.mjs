// Original production art. No downloaded geometry, textures or generation services.
import { writeFile } from 'node:fs/promises';
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
class FileReaderShim {
  async readAsArrayBuffer(blob) { this.result = await blob.arrayBuffer(); this.onloadend?.({ target: this }); }
  async readAsDataURL(blob) { this.result = `data:${blob.type};base64,${Buffer.from(await blob.arrayBuffer()).toString('base64')}`; this.onloadend?.({ target: this }); }
}
globalThis.FileReader ??= FileReaderShim;
const colors = { skin: '#e6b991', blush: '#ce8f7c', ink: '#39443e', hair: '#60493b', silver: '#ddd6bf', ivory: '#fff0d4', sage: '#6a9278', deepSage: '#486c58', blue: '#667e8d', coral: '#be7c64', ochre: '#c9a56d', wood: '#9c7955', woodLight: '#c5a071', leaf: '#8aa477', leafLight: '#b2bd80', leafDark: '#6f9174', rose: '#cc9e9a', yellow: '#e0c282', lavender: '#aaa5b5', earth: '#cabb95', stone: '#b2afa0', chalk: '#eee6c3' };
const mats = Object.fromEntries(Object.entries(colors).map(([name,color]) => [name,new T.MeshStandardMaterial({name,color,roughness:.94,flatShading:true,side:T.DoubleSide})]));
class Model {
  root = new T.Group(); groups = new Map(); current; matrix = new T.Matrix4();
  constructor(id) { this.id=id;this.root.name=id;this.current=this.root; }
  part(name,position,fn) { const parent=this.current,g=new T.Group();g.name=name;g.position.set(...position);parent.add(g);this.current=g;fn();this.current=parent;return g; }
  frame(degrees,lateral,fn) {const previous=this.matrix;const q=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-degrees*Math.PI/180).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),-lateral/60));const p=new T.Vector3(0,60,0).applyQuaternion(q);p.y-=60;this.matrix=new T.Matrix4().compose(p,q,new T.Vector3(1,1,1));fn();this.matrix=previous;}
  mesh(geo,color,p=[0,0,0],s=[1,1,1],r=[0,0,0]) {const obj=new T.Object3D();obj.position.set(...p);obj.scale.set(...s);obj.rotation.set(...r);obj.updateMatrix();const g=geo.index?geo.toNonIndexed():geo.clone();g.applyMatrix4(obj.matrix).applyMatrix4(this.matrix);g.deleteAttribute('uv');g.deleteAttribute('normal');g.computeVertexNormals();let map=this.groups.get(this.current);if(!map){map=new Map();this.groups.set(this.current,map);}if(!map.has(color))map.set(color,[]);map.get(color).push(g);geo.dispose();}
  box(c,p,s,r) {this.mesh(new T.BoxGeometry(1,1,1),c,p,s,r);}
  ball(c,p,s) {this.mesh(new T.SphereGeometry(1,this.id==='afternoon-meadow'||this.id==='afternoon-flower-bed'?6:12,this.id==='afternoon-meadow'||this.id==='afternoon-flower-bed'?4:8),c,p,s);}
  cyl(c,p,top,bottom,height,n=10,r=[0,0,0]) {this.mesh(new T.CylinderGeometry(top,bottom,height,n),c,p,[1,1,1],r);}
  rod(c,a,b,r=.025) {const v=new T.Vector3(...b).sub(new T.Vector3(...a));const e=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.clone().normalize()));this.cyl(c,a.map((n,i)=>(n+b[i])/2),r,r,v.length(),7,[e.x,e.y,e.z]);}
  async save() {let triangles=0,draws=0;for(const [group,map]of this.groups)for(const [color,parts]of map){const geo=mergeGeometries(parts);triangles+=geo.getAttribute('position').count/3;const mesh=new T.Mesh(geo,mats[color]);mesh.name=`${group.name}-${color}`;group.add(mesh);draws++;}const binary=await new GLTFExporter().parseAsync(this.root,{binary:true,trs:true});await writeFile(new URL(`../assets/source/models/${this.id}.glb`,import.meta.url),Buffer.from(binary));console.log(`${this.id}: ${binary.byteLength} bytes / ${triangles} triangles / ${draws} batches`);}
}
function character(kind) {
  const m=new Model(`afternoon-${kind}`),old=kind==='grandfather',child=kind==='xiaoman';
  const shirt=old?'ivory':child?'ochre':'coral',pants=old?'deepSage':child?'sage':'blue';
  m.part('torso',[0,.83,0],()=>{
    m.ball(shirt,[0,0,0],[.27,.34,.18]);m.cyl(shirt,[0,-.1,0],.25,.28,.35,12);
    m.box(pants,[0,-.32,0],[.43,.23,.3]);
    if(old){m.box('sage',[0,-.1,.178],[.43,.55,.035]);m.box('deepSage',[.1,-.19,.204],[.14,.14,.025]);m.rod('ivory',[-.16,.22,.18],[.17,.22,.18],.02);m.rod('woodLight',[-.12,-.22,.23],[-.12,-.05,.23],.018);}
    else {m.box('ivory',[.09,-.08,.18],[.14,.15,.025],[0,0,.1]);m.rod('wood',[-.16,.23,-.12],[-.16,-.2,-.15],.025);m.rod('wood',[.16,.23,-.12],[.16,-.2,-.15],.025);m.box(child?'coral':'ochre',[0,-.02,-.21],[.34,.4,.14]);m.box('woodLight',[0,.17,-.28],[.37,.07,.035]);}
    for(const y of [.15,.035])m.ball('woodLight',[-.04,y,.18],[.018,.018,.012]);
  });
  m.part('head',[0,1.34,0],()=>{
    m.ball('skin',[0,0,0],[.265,.285,.24]);
    for(const side of [-1,1]){m.ball('skin',[side*.263,-.015,0],[.055,.085,.06]);m.ball('blush',[side*.15,-.08,.203],[.065,.026,.014]);m.ball('ink',[side*.09,.015,.229],[.019,.024,.014]);m.ball('ivory',[side*.086,.025,.241],[.006,.007,.004]);m.rod(old?'silver':'hair',[side*.06,.08,.222],[side*.125,.09,.214],.012);}
    m.ball('skin',[0,-.045,.24],[.035,.042,.035]);m.rod('blush',[-.044,-.123,.21],[0,-.135,.225],.009);m.rod('blush',[0,-.135,.225],[.044,-.123,.21],.009);
    m.mesh(new T.SphereGeometry(1,12,8,0,Math.PI*2,0,Math.PI*.52),old?'silver':'hair',[0,.02,-.014],[.278,.29,.25]);
    if(old){for(const side of [-1,1]){m.mesh(new T.TorusGeometry(.072,.008,5,16),'wood',[side*.09,.01,.25]);}m.rod('wood',[-.02,.01,.26],[.02,.01,.26],.008);m.ball('silver',[0,-.098,.241],[.09,.029,.022]);}
    else if(child){m.cyl('sage',[0,.22,-.025],.2,.285,.14,12);m.box('sage',[0,.19,.22],[.4,.055,.23],[.12,0,.035]);for(const x of [-.2,.2])m.ball('hair',[x,-.13,-.08],[.085,.12,.085]);m.ball('coral',[.21,-.18,-.08],[.028,.028,.03]);}
    else {m.cyl('ivory',[0,.23,0],.28,.34,.045,16);m.cyl('ivory',[0,.3,0],.2,.25,.14,12);m.cyl('sage',[0,.26,0],.25,.26,.035,14);}
  });
  for(const side of [-1,1]){
    const prefix=side<0?'left':'right';
    m.part(`${prefix}-arm`,[side*.3,1.02,0],()=>{
      m.cyl(shirt,[0,-.1,0],.085,.082,.22,10);m.ball(shirt,[0,-.01,0],[.09,.1,.09]);
      m.part(`${prefix}-forearm`,[0,-.23,0],()=>{m.cyl('skin',[0,-.105,0],.064,.055,.21);m.ball('skin',[0,-.235,.01],[.066,.078,.055]);m.ball('skin',[-side*.055,-.217,.035],[.025,.042,.025]);});
    });
    m.part(`${prefix}-leg`,[side*.125,.48,0],()=>{m.cyl(pants,[0,-.12,0],.09,.08,.26);m.part(`${prefix}-shin`,[0,-.26,0],()=>{m.cyl(old?'deepSage':'skin',[0,-.04,0],.065,.055,.15);m.box('ivory',[0,-.1,.007],[.12,.08,.12]);m.ball(old?'wood':'ivory',[0,-.165,.06],[.105,.065,.17]);m.box('wood',[0,-.204,.065],[.17,.025,.25]);});});
  }
  // Geometry is authored to the same ~1.65 m floor-root convention for all three.
  return m;
}
for(const kind of ['player','xiaoman','grandfather'])await character(kind).save();

{const m=new Model('afternoon-kite-foldable');
  for(const side of [-1,1])m.part(side<0?'left-paper':'right-paper',[0,0,0],()=>{
    const top=[0,1.05,0],tip=[side*.72,0,0],bottom=[0,-1.25,0],middle=[0,0,.035];
    for(const [index,points] of [[0,[middle,top,tip]],[1,[middle,tip,bottom]]]){const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));m.mesh(geo,index===(side<0?0:1)?'coral':'ivory');}
    m.rod('woodLight',[0,0,.045],tip.map((n,i)=>i===2?n+.045:n),.018);m.rod('wood',top,tip,.012);m.rod('wood',tip,bottom,.012);
    if(side>0)m.box('ivory',[.5,-.31,-.012],[.22,.28,.015],[0,0,-.5]);
  });
  m.rod('woodLight',[0,1.05,.045],[0,-1.25,.045],.018);
  m.part('short-tail',[0,-1.25,0],()=>{for(let i=0;i<7;i++){const x=Math.sin(i*.7)*.13,y=-i*.19;m.rod('coral',[x,y,0],[Math.sin((i+1)*.7)*.13,y-.19,0],.012);if(i%2===0)m.box('coral',[x,y-.05,0],[.28,.08,.02],[0,0,i*.5]);}});
  await m.save();
}

function boat(m,offset=[0,0,0],scale=1){
  const points=[[-.24,.04,-.42],[.24,.04,-.42],[-.24,.04,.42],[.24,.04,.42],[0,-.07,-.25],[0,-.07,.25],[0,.25,0]];
  const faces=[[0,1,4],[0,4,5],[0,5,2],[1,3,5],[1,5,4],[2,5,3],[0,6,2],[1,3,6],[0,1,6],[2,6,3]];
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(faces.flatMap(f=>f.flatMap(i=>points[i])),3));m.mesh(geo,'ivory',offset,[scale,scale,scale]);
  m.rod('blue',[-.06*scale+offset[0],.26*scale+offset[1],offset[2]],[.06*scale+offset[0],.26*scale+offset[1],offset[2]],.008);
}
{const m=new Model('afternoon-paper-boat');boat(m);await m.save();}
{const m=new Model('afternoon-paddle');m.cyl('woodLight',[0,.65,0],.025,.03,1.3);m.ball('wood',[0,.05,0],[.11,.23,.025]);m.ball('woodLight',[0,1.31,0],[.07,.025,.025]);await m.save();}
{const m=new Model('afternoon-spool');for(const y of [.12,.42])m.cyl('wood',[0,y,0],.19,.19,.055,16);m.cyl('ivory',[0,.27,0],.135,.135,.26,16);for(let y=.16;y<.4;y+=.028)m.mesh(new T.TorusGeometry(.136,.009,5,16),'earth',[0,y,0],[1,1,1],[Math.PI/2,0,0]);m.cyl('woodLight',[0,.27,0],.035,.035,.66);m.rod('wood',[.04,.47,0],[.16,.47,0],.024);await m.save();}
{const m=new Model('afternoon-ribbon');for(const side of [-1,1]){m.mesh(new T.TorusGeometry(.12,.035,6,14),'coral',[side*.12,.03,0],[1,.6,.24],[0,0,side*.4]);m.box('coral',[side*.09,-.24,0],[.11,.45,.025],[.08,0,side*.15]);}m.ball('rose',[0,0,.01],[.06,.06,.035]);await m.save();}
{const m=new Model('afternoon-map');m.box('ivory',[0,.012,0],[.85,.015,.6]);m.rod('earth',[0,.025,-.28],[0,.025,.28],.006);const road=[[-.3,-.17],[-.15,-.1],[-.18,.05],[0,.12],[.16,.05],[.3,.16]];for(let i=1;i<road.length;i++)m.rod('blue',[road[i-1][0],.027,road[i-1][1]],[road[i][0],.027,road[i][1]],.009);for(const x of [-.2,-.1])m.mesh(new T.TorusGeometry(.027,.006,4,10),'coral',[x,.029,-.08],[1,1,1],[Math.PI/2,0,0]);m.box('ochre',[-.28,.028,.16],[.1,.012,.08]);m.rod('coral',[-.34,.035,.12],[-.28,.035,.08],.007);m.rod('coral',[-.28,.035,.08],[-.22,.035,.12],.007);await m.save();}
{const m=new Model('afternoon-bench');for(const z of [-.23,0,.23])m.box('woodLight',[0,.57,z],[2.6,.12,.19]);for(const y of [.88,1.15])m.box('woodLight',[0,y,-.32],[2.6,.16,.08],[.08,0,0]);for(const x of [-1.02,1.02]){for(const z of [-.23,.23])m.box('deepSage',[x,.28,z],[.1,.55,.1]);m.box('deepSage',[x,.72,-.34],[.09,1,.09]);m.box('deepSage',[x,.83,.02],[.12,.08,.75]);}boat(m,[-.5,.65,0],.65);boat(m,[.45,.65,.04],.5);await m.save();}
{const m=new Model('afternoon-luggage');m.box('ochre',[0,.3,0],[.9,.58,.58]);m.box('wood',[0,.58,0],[.93,.07,.61]);for(const x of [-.28,.28]){m.box('wood',[x,.32,-.298],[.06,.58,.025]);m.box('wood',[x,.62,0],[.06,.02,.6]);m.box('ivory',[x,.36,-.32],[.09,.08,.02]);}m.mesh(new T.TorusGeometry(.1,.022,6,12,Math.PI),'wood',[0,.69,0],[1,.6,1]);m.box('ivory',[.16,.22,-.322],[.17,.11,.015],[0,0,.15]);await m.save();}
function tree(m,height,seed){const trunk=height*.55;m.rod('wood',[0,0,0],[.12,trunk,0],height*.055);for(let i=0;i<5;i++){const a=i*2.4+seed;const p=[Math.cos(a)*height*.27,height*(.52+(i%3)*.12),Math.sin(a)*height*.25];m.rod('wood',[.1,trunk*.7,0],p,height*.023);m.mesh(new T.IcosahedronGeometry(1,1),i%2?'leaf':'leafLight',p,[height*.27,height*.25,height*.25]);}m.mesh(new T.IcosahedronGeometry(1,1),'leafDark',[0,height*.9,0],[height*.28,height*.23,height*.27]);}
{const m=new Model('afternoon-kite-tree');tree(m,4.9,.2);m.rod('wood',[.1,.95,0],[2.6,1.02,.2],.1);m.rod('wood',[2.6,1.02,.2],[2.9,1.45,.2],.045);m.ball('rose',[-.2,.12,.7],[.4,.18,.3]);await m.save();}

function flower(m,x,z,c,h=.4){m.rod('sage',[x,0,z],[x,h,z],.012);m.ball('leaf',[x+.06,h*.4,z],[.1,.025,.04]);for(let i=0;i<5;i++){const a=i*Math.PI*2/5;m.ball(c,[x+Math.cos(a)*.085,h,z+Math.sin(a)*.085],[.07,.035,.07]);}m.ball('yellow',[x,h+.02,z],[.045,.025,.045]);}
{const m=new Model('afternoon-flower-bed');for(const x of [-1.4,1.4])m.box('wood',[x,.17,0],[.13,.34,2.3]);for(const z of [-1.1,1.1])m.box('wood',[0,.17,z],[2.9,.34,.13]);m.box('earth',[0,.06,0],[2.7,.12,2.1]);for(let i=0;i<18;i++)flower(m,-1.15+(i%6)*.45,-.8+Math.floor(i/6)*.7,['rose','ivory','yellow'][i%3],.35+(i%4)*.07);await m.save();}
{const m=new Model('afternoon-wind-wheel');m.cyl('wood',[0,.65,0],.03,.035,1.3);m.part('wind-rotor',[0,1.37,0],()=>{for(let i=0;i<4;i++){const a=i*Math.PI/2;const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([0,0,0,Math.cos(a)*.4,Math.sin(a)*.4,0,Math.cos(a+.8)*.28,Math.sin(a+.8)*.28,.09],3));m.mesh(g,i%2?'coral':'ivory');}m.ball('ochre',[0,0,.05],[.055,.055,.035]);});await m.save();}

// Small details follow the planet's curvature. Batch triangles by palette
// entry instead of exporting a node for every stone and blade of grass.
function paintVerge(m, hash) {
  const batches = new Map();
  function triangle(color, ...points) {
    if (!batches.has(color)) batches.set(color, []);
    const buffer = batches.get(color);
    for (const p of points) buffer.push(...new T.Vector3(...p).applyMatrix4(m.matrix).toArray());
  }
  function patch(color, x, y, z, w, d) {
    const rim = Array.from({ length: 7 }, (_, i) => {
      const a = i * Math.PI * 2 / 7;
      return [x + w * Math.cos(a), y, z + d * Math.sin(a)];
    });
    for (let i=1; i<6; i++) triangle(color, rim[0], rim[i+1], rim[i]);
  }
  for (let i=0; i<1080; i++) {
    const angle = (i + hash(i)) / 3;
    const side = i % 2 ? 1 : -1;
    const edge = 1.35 + .12 * Math.sin(angle * .17);
    m.frame(angle, side * edge, () => {
      patch(i%4 ? 'earth' : 'chalk', -side*hash(i+25)*.48, .047, 0, .035+hash(i)*.08, .046);
      if (hash(i+13) > .34) {
        patch('earth', -side*.065, .021, 0, .09+hash(i+5)*.22, .14+hash(i+7)*.43);
      }
    });
    const lateral = edge + .38 + 3.9 * hash(i+55)**2;
    m.frame(angle, side*lateral, () => {
      patch('leaf', 0, .018, 0, .14+hash(i)*.18, .14+hash(i+45)*.23);
      for (let j=0; j<8; j++) {
        const seed = 8*i+j;
        const x = hash(seed)*.48-.24, z = hash(seed+29)*.55-.275;
        const h = .08 + hash(seed+65)*.19;
        triangle(j%3 ? 'leaf' : 'sage', [x-.033,0,z], [x+.033,0,z+.02],
          [x+.16*hash(seed+22)-.035,h,z+.04]);
      }
      if (i%3 === 0) {
        for (let j=0; j<4; j++) {
          const x = .19*Math.cos(j*2.4), z = .23*Math.sin(j*2.4);
          const h = .15 + hash(i+j)*.16;
          triangle('sage',[x-.014,0,z],[x+.014,0,z],[x+.04,h,z]);
          patch(['ivory','yellow','rose'][Math.floor(angle/24)%3],x+.04,h,z,.064,.055);
        }
      }
    });
  }
  for (const [color, points] of batches) {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3));
    m.mesh(geometry, color);
  }
}

{const m=new Model('afternoon-meadow');
  // Continuous road is a curved ribbon on the sphere, not repeated flat disks.
  const vertices=[];const point=(d,l)=>{const a=d*Math.PI/180,b=l/60;return [60.025*Math.sin(b),60.025*Math.cos(b)*Math.cos(a)-60,-60.025*Math.cos(b)*Math.sin(a)];};
  for(let i=0;i<720;i++){const d=i*.5,w=1.35+.12*Math.sin(d*.17),w2=1.35+.12*Math.sin((d+.5)*.17);const pts=[point(d,-w),point(d,w),point(d+.5,-w2),point(d+.5,w2)];for(const j of [0,2,1,1,2,3])vertices.push(...pts[j]);}
  const road=new T.BufferGeometry();road.setAttribute('position',new T.Float32BufferAttribute(vertices,3));m.mesh(road,'earth');
  const hash=n=>{const x=Math.sin(n*127.13+17.3)*43758.5453;return x-Math.floor(x);};
  paintVerge(m, hash);
  // Low banks on the outside of the lane frame the view over the curve.
  // Leave the creek and garden sides clear for the cooperation stages.
  for (let i=0; i<60; i++) {
    const angle = i*6 + 3;
    if (Math.abs(angle-140)<11 || Math.abs(angle-75)<6) continue;
    m.frame(angle, 5.4+hash(i)*2.6, () => {
      for (let j=0; j<9; j++) {
        const h = .28+hash(9*i+j)*.72;
        m.mesh(new T.IcosahedronGeometry(1,0), ['leafDark','leaf','leafLight'][j%3],
          [hash(i+j)*1.45,h*.32,(j-4)*.46],[.88,h,.84]);
      }
    });
  }
  for(let i=0;i<108;i++){
    const d=hash(i+2)*360,l=(i%2?1:-1)*(5.5+hash(i+100)*13),h=2.4+hash(i+400)*2.6;
    // Keep authored landmark footprints and approaches open.
    const nearHome=d<14||d>344,nearCreek=Math.abs(d-140)<10,nearKite=Math.abs(d-210)<9;
    if((nearHome||nearCreek||nearKite)&&Math.abs(l)<11)continue;
    m.frame(d,l,()=>tree(m,h,i));
  }
  for(let i=0;i<140;i++){
    const d=hash(i+700)*360,l=(i%2?1:-1)*(2.5+hash(i+1000)*8.5);
    if((d<12||d>348)&&l<0||Math.abs(d-140)<7&&l>0||Math.abs(d-210)<7&&l<0)continue;
    m.frame(d,l,()=>{if(i%5===0)m.mesh(new T.IcosahedronGeometry(1,0),'stone',[0,.15,0],[.28,.22,.35]);else for(let j=0;j<3;j++)flower(m,j*.16-.16,(j%2)*.13,['rose','ivory','yellow','lavender'][i%4],.22+hash(i+300)*.24);});
  }
  // Repaired, uneven fence fragments define gardens without walling the road in.
  for(const d of [18,50,86,116,159,245,309,339])m.frame(d,4.2,()=>{for(const z of [-1.8,-.6,.6,1.8]){m.box('woodLight',[0,.55,z],[.11,1.1,.14],[.025,0,.03]);m.ball('wood',[0,1.1,z],[.075,.07,.09]);}for(const y of [.38,.79])m.box('wood',[0,y,0],[.07,.09,3.9]);});
  await m.save();
}
