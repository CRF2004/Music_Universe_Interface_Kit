// Original procedural models for the Childhood story. Metres, Y up, front -Z.
// No external geometry, textures, generation services or paid calls.
import { writeFile } from 'node:fs/promises';
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
class NodeFileReader {
  async readAsArrayBuffer(blob) { this.result = await blob.arrayBuffer(); this.onloadend?.({ target: this }); }
  async readAsDataURL(blob) { this.result = `data:${blob.type};base64,${Buffer.from(await blob.arrayBuffer()).toString('base64')}`; this.onloadend?.({ target: this }); }
}
globalThis.FileReader ??= NodeFileReader;
const palette = { plaster: '#f1dfbd', stone: '#d0bea0', roof: '#6d9984', roofDark: '#557766', timber: '#977254', grain: '#ba946a', teal: '#507b75', window: '#abc4b0', dark: '#4c5241', paper: '#fff0d0', coral: '#cc7f68', ribbon: '#bf5d57', leaf: '#8eaa73', flower: '#e1b3a1', water: '#8ebfbc', gold: '#c7a568' };
const materials = Object.fromEntries(Object.entries(palette).map(([name, color]) => [name, new T.MeshStandardMaterial({ name, color, roughness: .9, flatShading: true, side: T.DoubleSide })]));
const batches = new Map();
function mesh(geometry, material, position = [0,0,0], scale = [1,1,1], rotation = [0,0,0]) {
  const object = new T.Mesh(geometry); object.position.set(...position); object.scale.set(...scale); object.rotation.set(...rotation); object.updateMatrix();
  const g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
  g.applyMatrix4(object.matrix); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g.computeVertexNormals();
  if (!batches.has(material)) batches.set(material, []);
  batches.get(material).push(g); geometry.dispose();
}
const box = (c,p,s,r) => mesh(new T.BoxGeometry(1,1,1),c,p,s,r);
const cylinder = (c,p,rt,rb,h,n=12,r=[0,0,0]) => mesh(new T.CylinderGeometry(rt,rb,h,n),c,p,[1,1,1],r);
const round = (c,p,s) => mesh(new T.SphereGeometry(1,10,7),c,p,s);
function rod(c,a,b,r=.025) {
  const direction = new T.Vector3(...b).sub(new T.Vector3(...a));
  const rotation = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),direction.clone().normalize()));
  cylinder(c,a.map((v,i)=>(v+b[i])/2),r,r,direction.length(),7,[rotation.x,rotation.y,rotation.z]);
}
function roof(p,w,d,h) {
  const shape = new T.Shape(); shape.moveTo(-w/2,0); shape.lineTo(0,h); shape.lineTo(w/2,0); shape.closePath();
  mesh(new T.ExtrudeGeometry(shape,{depth:d,bevelEnabled:false}), 'roof', [p[0],p[1],p[2]-d/2]);
}
function pot(x,z) {
  cylinder('coral',[x,.18,z],.22,.16,.35);
  for (let i=0;i<5;i++) {const a=i*Math.PI*2/5;round('leaf',[x+Math.cos(a)*.15,.48,z+Math.sin(a)*.15],[.17,.25,.14]);round('flower',[x+Math.cos(a)*.2,.69,z+Math.sin(a)*.2],[.07,.07,.07]);}
}
async function save(id) {
  const root = new T.Group(); root.name = id;
  let triangles = 0;
  for (const [material,parts] of batches) {
    const geometry = mergeGeometries(parts); triangles += geometry.getAttribute('position').count / 3;
    const object = new T.Mesh(geometry,materials[material]); object.name = `${id}-${material}`; root.add(object);
  }
  const result = await new GLTFExporter().parseAsync(root,{binary:true});
  await writeFile(new URL(`../assets/source/models/${id}.glb`,import.meta.url),Buffer.from(result));
  console.log(`${id}: ${result.byteLength} bytes, ${triangles} triangles, ${batches.size} material batches`);
  batches.clear();
}

// A recognizable home with a tiled roof, porch, shutters and a three-person tea table.
box('stone',[0,.1,0],[5.4,.2,4.9]);
box('plaster',[0,1.7,0],[4.8,3.2,4.2]);
box('stone',[0,.33,0],[4.92,.42,4.3]);
roof([0,3.27,0],5.5,4.9,1.6);
for(let z=-2.35;z<=2.35;z+=.33) for(const side of [-1,1]) rod('roofDark',[0,4.87,z],[side*2.75,3.27,z],.023);
for (const side of [-1,1]) for(let row=0;row<4;row++) rod('roofDark',[side*(.3+row*.55),4.68-row*.32,-2.44],[side*(.3+row*.55),4.68-row*.32,2.44],.018);
box('timber',[.05,1.2,-2.15],[1.05,2.2,.14]);
for(let i=0;i<5;i++) box('grain',[-.35+i*.2,1.2,-2.24],[.025,2.05,.025]);
round('gold',[.39,1.2,-2.28],[.05,.05,.05]);
for(const x of [-1.5,1.5]) {
  box('teal',[x,1.95,-2.14],[1.0,1.23,.12]);box('window',[x,1.95,-2.23],[.78,1.04,.04]);
  box('paper',[x,1.95,-2.27],[.04,1.05,.025]);box('paper',[x,1.95,-2.27],[.78,.04,.025]);
  for(const side of [-1,1]) {box('roofDark',[x+side*.63,1.95,-2.2],[.23,1.26,.09]);for(let y=1.48;y<2.5;y+=.18)box('roof',[x+side*.63,y,-2.26],[.23,.055,.03]);}
  box('grain',[x,1.25,-2.26],[1.35,.13,.34]);
}
box('timber',[0,.2,-2.85],[2.8,.18,1.3]);
for(const x of [-1.2,1.2]) {rod('timber',[x,.27,-3.25],[x,2.75,-3.25],.06);}
box('grain',[0,2.72,-2.85],[2.9,.14,1.45],[.1,0,0]);
box('coral',[1.6,3.9,.8],[.55,1.4,.55]);box('stone',[1.6,4.64,.8],[.74,.12,.74]);
pot(-2.15,-2.8);pot(2.2,-2.7);
// Bell without the borrowed ribbon. Returned ribbon is a separate runtime state.
// Reachable free-standing bell rack is authored by AfternoonBell at runtime.
// Table is to the side, leaving the approach clear.
box('timber',[3.4,.77,-.9],[1.5,.1,1.7]);
for(const x of [2.9,3.9])for(const z of [-1.5,-.3])box('grain',[x,.38,z],[.1,.76,.1]);
for(const [x,z] of [[3,-1.35],[3.85,-.9],[3,-.42]]) {cylinder('paper',[x,.85,z],.17,.17,.035,18);round('gold',[x,.9,z],[.1,.055,.08]);}
for(const [x,z] of [[2.35,-.9],[4.4,-.9],[3.4,.42]]) {cylinder('grain',[x,.43,z],.25,.27,.08);for(const side of [-1,1])box('timber',[x+side*.15,.22,z],[.06,.4,.07]);}
await save('afternoon-home');

// Two visibly distinct bridge openings and a trough with gated side channels.
box('stone',[0,.1,0],[2.35,.2,10]);box('water',[0,.26,0],[1.6,.05,9.55]);
for(const side of [-1,1]) {box('timber',[side*.95,.42,0],[.2,.7,10]);for(let z=-4.6;z<4.7;z+=.75)box('grain',[side*1.06,.43,z],[.035,.6,.045]);}
for(const z of [-2.0,2.0]) {
  for(const side of [-1,1])box('grain',[side*.86,.68,z],[.24,1.05,.3]);
  mesh(new T.TorusGeometry(.86,.14,7,18,Math.PI),'timber',[0,1.2,z]);
  for(let x=-.95;x<=.95;x+=.23)box('grain',[x,2.15,z],[.18,.08,.7]);
}
for(const [side,z] of [[-1,-3],[1,1]]) {
  box('water',[side*1.5,.28,z],[1.1,.04,.55]);
  box('stone',[side*1.5,.14,z],[1.25,.25,.7]);box('water',[side*1.5,.29,z],[1.05,.04,.42]);
  rod('gold',[side*1.5,.3,z],[side*1.5,1.05,z],.035);box('coral',[side*1.5,1.08,z],[.5,.08,.12]);
}
// Waterwheel and return footbridge are articulated runtime geometry driven by CreekState.
for(const z of [-4.7,4.7]) {cylinder('stone',[-1.5,.25,z],.35,.4,.5,7);round('leaf',[-1.5,.7,z],[.4,.35,.4]);}
await save('afternoon-creek');

// Paper panels, bamboo ribs, visible mended corner and a short original tail.
const tips = [[0,1.05,0],[-.72,0,0],[0,-1.25,0],[.72,0,0]];
for(let i=0;i<4;i++) {
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute([0,0,.035,...tips[i],...tips[(i+1)%4]],3));
  mesh(geometry,i%2?'paper':'coral');rod('grain',[0,0,.045],tips[i].map((v,index)=>index===2?v+.045:v),.018);
}
for(let i=0;i<4;i++)rod('timber',tips[i],tips[(i+1)%4],.012);
box('paper',[.5,-.31,-.012],[.22,.28,.015],[0,0,-.5]);
for(let i=0;i<7;i++) {const x=Math.sin(i*.7)*.13,y=-1.25-i*.19;rod('ribbon',[x,y,0],[Math.sin((i+1)*.7)*.13,y-.19,0],.012);if(i%2===0){box('ribbon',[x,y-.05,0],[.28,.08,.02],[0,0,i*.5]);}}
await save('afternoon-kite');
