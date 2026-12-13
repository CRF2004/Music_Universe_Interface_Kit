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

// The house and tea table are built by build-afternoon-home.py.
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
