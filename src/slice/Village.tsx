import { useEffect, useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import * as T from 'three'
import { bendGrid, onPlanet } from './Planet'
import { paint } from './Paint'
import { arch, ease, groundY, launch, outlet, xiaoman } from './flow'

const shoreX = xiaoman.x
const trees = [
  [-4.58,-3.1,7.45], [-5.75,.8,6.6], [5.68,-.39,7.45], [7.6,1.1,7.27],
  [-5.7,-5.4,7.45], [7.4,-6.8,6.8], [3.8,-9.6,7.2], [-6.45,-9.51,7.4],
  [-4.26,-14.6,8.6], [6.7,-14,11.6], [-10.7,-14,10.4], [3.7,-23,8.4],
  [-7.9,-20.6,9.5], [11.8,-20,8.7], [-12.4,-24,11.2], [7.7,-25,10.8],
]
const houses = [[5.27,-5.73,-.42],[-7.78,-13.5,.33],[6.25,-17.6,-.44],[-5.54,-25,.33]]

export function ground(x:number,z:number) {
  const span = ease((-z-1.3)/5)
  const centre = -.68*Math.sin(Math.max(0,z-1)) -.5 - span*.3 + ease((-z-9)/9)*1.12 - ease((-z-17)/9)*2.11
  const bank = Math.abs(x-centre) - (1.63+.87*span+.23*Math.sin(1.42*z)*Math.cos(.26*z))
  const channel = Math.abs((x-outlet.x)*Math.cos(outlet.yaw)-(z-outlet.z)*Math.sin(outlet.yaw))
  const signed = x < outlet.x && z < outlet.z ? Math.min(bank,channel-.74) : bank
  const shoulder = ease((Math.abs(x-arch.x)-2.46)/1.39)*ease((3.45-Math.abs(z-arch.z))/2.8)
  const meadow = .35+.09*Math.sin(x*1.25+z*.75)+.04*Math.cos(x*3-z)
  const level = -.46*ease(-signed/1.6) + meadow*ease(signed/.96)
  return Math.max(-.49+.84*ease((z-5)/3),level,2.45*shoulder-.08*ease(-signed/.39)-.45*ease(-signed/1.55))
}

const crownVertex = `
  varying vec3 w, n;
  varying float hue;
  void main(){
    w=(modelMatrix*vec4(position,1.)).xyz;
    n=normalize(mat3(modelMatrix)*normal);
    hue=fract(sin(dot(modelMatrix[3].xz,vec2(3.7,1.41)))*17.);
    gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
  }`
const crownFragment = `
  uniform float twilight;
  varying vec3 w,n;
  varying float hue;
  float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.00584))));}
  float brush(vec2 p){
    vec2 i=floor(p),f=smoothstep(0.,1.,fract(p));
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
               mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);
  }
  void main(){
    vec3 N=normalize(n), sun=normalize(vec3(-.48,.74,-.48));
    vec2 q=vec2(w.x+.65*w.z,w.y*1.6-.29*w.x);
    float wash=brush(q*3.+brush(q*7.));
    float stroke=brush(q*13.+wash*3.)-.5;
    float a=dot(sun,N)+.51*(wash-.5)+.6*stroke;
    vec3 shade=mix(vec3(.027,.081,.075),vec3(.18,.047,.031),hue);
    vec3 mid=mix(vec3(.29,.37,.056),vec3(.91,.19,.027),hue);
    vec3 c=mix(shade,mid,.12+.41*smoothstep(-.41,-.28,a)+.45*smoothstep(-.08,.01,a));
    c=mix(c,vec3(1.,.72,.12),.37*smoothstep(.14,.27,a)+.52*smoothstep(.54,.64,a));
    float rim=pow(1.-abs(dot(normalize(cameraPosition-w),N)),2.);
    c+=vec3(1.,.56,.09)*rim*(.18+.56*smoothstep(.06,.6,a))*(.82+stroke);
    c=mix(c,vec3(.97,.51,.29),.41*smoothstep(6.,39.,length(cameraPosition-w)));
    gl_FragColor=vec4(mix(c,c*vec3(.043,.096,.24)+vec3(.003,.016,.038),twilight),1.);
  }`

export function Village({models,stone,wood,downstream=false,night=false}:{models:string[];stone:T.Texture;wood:T.Texture;downstream?:boolean;night?:boolean}) {
  const [house,tree] = useGLTF(models)
  const scene=useMemo(()=>{
    const placements=downstream ? trees.map(([x,z,h],i)=>[x*1.18,z+6,h*(.88+.16*Math.sin(i))]) : trees
    if(downstream){
      if(night){
        // The Act 3 porch reaches back to z = -4.84. Keep both wide crowns behind it.
        placements[6]=[-5.9,-11.7,placements[6][2]]
        placements[9]=[placements[9][0],-12.5,placements[9][2]]
      }
      for(let i=0;i<11;i++){
        const z=-21-1.6*Math.sin(i)
        const x=(i-5)*2.5
        if(riverBank(x,z)>.18)placements.push([x,z,6.1+1.5*Math.cos(i*17)])
      }
    }
    const homes=downstream ? (night?[]:[[4.98,-8.7,-.48],[-6.8,-13,.3]]) : houses
    const materials:T.Material[]=[]
    function shade(model:T.Group) {
      const root=model.clone()
      root.traverse(o=>{
        if(!(o instanceof T.Mesh && o.material instanceof T.MeshStandardMaterial))return
        const {name,color}=o.material
        const mat = name.startsWith('Crown') ? new T.ShaderMaterial({vertexShader:crownVertex,fragmentShader:crownFragment,uniforms:{twilight:{value:night?1:downstream?.36:0}}})
          : name.startsWith('Bole') ? paint('bark','#835139')
          : name.startsWith('glow') ? new T.MeshBasicMaterial({color:new T.Color(1.9,.84,.19),fog:false})
          : name.startsWith('wood') ? paint('wood',color.clone().multiplyScalar(1.75),wood)
          : name.startsWith('stone') ? paint('stone','#dfc5aa',stone)
          : paint('trim',color)
        materials.push(mat)
        o.material=mat
      })
      return root
    }
    const lodge=shade(house.scene), alder=shade(tree.scene)
    function plant(source:T.Group,x:number,y:number,z:number,yaw:number,scale:number){
      const result=source.clone()
      if(downstream) result.position.set(x,y,z)
      else {
        const {point,tilt}=onPlanet(x,y,z)
        result.position.copy(point)
        result.quaternion.copy(tilt)
      }
      result.rotateY(yaw)
      result.scale.setScalar(scale)
      return result
    }
    return {materials, objects:[
      ...homes.map(([x,z,yaw])=>plant(lodge,x,.29,z,yaw,1)),
      ...placements.map(([x,z,h],i)=>plant(alder,x,downstream?.16:ground(x,z)-.1,z,i*2.4,h/6.88933)),
    ]}
  },[house,tree,stone,wood,downstream,night])
  useEffect(()=>()=>scene.materials.forEach(m=>m.dispose()),[scene])
  return <>{scene.objects.map(object=><primitive key={object.uuid} object={object}/>)}</>
}

export function riverBank(x:number,z:number) {
  const bend=7*ease((-z-11)/10)
  const d=Math.abs(x-bend-.4*Math.sin(z*.45))-2.85-.21*Math.cos(z*1.4)
  return -.48*ease(-d/1.5)+(.32+.06*Math.sin(x*2+z))*ease(d/.82)
}

// Bake the same bed into the surface depth channel. Rock footprints feed
// foam falloff without extra decals or a second camera/depth pass.
export function landscape(downstream=false,night=false){
  const floor=downstream?((x:number,z:number)=>night && z> -5.4 && x>1?-.33:riverBank(x,z)):ground
  let seed=159
  const rand=()=> (seed=seed*16807%2147483647)/2147483647
  const bed=new T.PlaneGeometry(40,46,286,278).rotateX(-Math.PI/2).translate(0,0,-13)
  const points=bed.attributes.position
  const colors=[]
  for(let i=0;i<points.count;i++){
    const x=points.getX(i),z=points.getZ(i),y=floor(x,z)
    points.setY(i,y)
    const v=.84+.086*Math.cos(4*x+z*3)*Math.sin(z*3.61)+.16*rand()
    colors.push(...new T.Color(y<0?'#766453':'#888039').multiplyScalar(v).toArray())
  }
  bed.setAttribute('color', new T.Float32BufferAttribute(colors,3))
  bed.computeVertexNormals()
  const water=new T.PlaneGeometry(10,44,160,480).rotateX(-Math.PI/2).translate(0,0,-13)
  const p=water.attributes.position
  const depths=new Float32Array(p.count)
  for(let i=0;i<p.count;i++)depths[i]=-floor(p.getX(i),p.getZ(i))
  const stones:T.Matrix4[]=[],tints:T.Color[]=[],grass:number[]=[],pollen:number[]=[]
  const o=new T.Object3D()
  const palette=['#826753','#694e46','#a3896a','#a29d86','#625946','#586457']
  for(let i=0;i<4900;i++){
    const x=rand()*10-5,z=5-rand()*(i<2400?10:27),y=floor(x,z)
    if(!downstream && Math.hypot(x,z+5)>7)continue
    if(night && z> -5.8 && x>.7)continue
    if(downstream && Math.abs(x)<2.15)continue
    if(Math.abs(x-outlet.x)<.76 && Math.abs(z-outlet.z)<.64)continue
    if(Math.abs(x-.8)<.65 && Math.abs(z-launch.z)<.45)continue
    if(y>0){
      if(y>.05 && y<1.5)for(let j=0;j<16;j++){
        const u=x+rand()*.43,v=z+rand()*.4,h=.085+.24*rand(),l=.2*rand()-.1
        const b=floor(u,v)-.024
        grass.push(u-.02,b,v,u+.02,b,v,u+l,b+h,v+.052)
      }
      if(y>.21)continue
    }
    if(y<-.24 && rand()>.18)continue
    const r=.038+rand()**2*(y<-.18?.13:.26)
    o.position.set(x,y-.018,z)
    o.rotation.set(rand()*.32,rand()*6,.24*rand())
    o.scale.set(r,r*.58,r*.79)
    o.updateMatrix()
    stones.push(o.matrix.clone())
    tints.push(new T.Color(palette[Math.floor(rand()*palette.length)]))
    if(!downstream && y+r*.58>-.045){
      const col=Math.round((x+5)*16),row=Math.round((z+35)/(44/480))
      for(let j=Math.max(0,row-6);j<=Math.min(480,row+6);j++)
        for(let k=Math.max(0,col-7);k<=Math.min(160,col+7);k++){
          const idx=j*161+k
          const d=Math.hypot(x-p.getX(idx),z-p.getZ(idx))-r*.74
          depths[idx]=Math.min(depths[idx],.36*Math.max(0,d))
        }
    }
  }
  for(let i=0;i<420;i++)pollen.push(rand()*11-5.5,rand()*5,-rand()*16)
  if(!downstream){
    bendGrid(bed)
    bendGrid(water)
  }
  water.setAttribute('depth',new T.BufferAttribute(depths,1))
  return {bed,water,stones,tints,grass:new Float32Array(grass),pollen:new Float32Array(pollen)}
}

// The stone's flat top is the sole datum. Paint contact directly into its material.
export function Footing(){
  const slab=useMemo(()=>{
    const g=new T.CylinderGeometry(.39,.52,.35,13,4)
    const p=g.attributes.position
    for(let i=0;i<p.count;i++){
      const z=p.getZ(i), x=p.getX(i), y=p.getY(i)
      const bevel=1-.17*(Math.max(y,0)/.175)**5
      p.setX(i,x*1.31*bevel+.043*Math.sin(12*z))
      p.setZ(i,z*bevel+.022*Math.sin(19*x))
    }
    g.computeVertexNormals()
    return g
  },[])
  return <mesh position={[shoreX+.21,groundY-.175,launch.z]} geometry={slab}>
    <shaderMaterial vertexShader={`varying vec3 p,n;
      void main(){p=position; n=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`}
      fragmentShader={`uniform mat4 modelMatrix; varying vec3 p,n;
      void main(){
        vec2 q=p.xz+vec2(.21,0.);
        float grain=sin(30.*q.x+sin(q.y*27.))+sin(53.*q.y+q.x*15.);
        vec3 c=mix(vec3(.13,.103,.094),vec3(.52,.39,.24),.3+.53*n.y+.13*grain);
        float contact=exp(-340.*pow(max(abs(q.x-.006)-.046,0.),2.)-460.*q.y*q.y);
        // The rear toes are drawn 36 mm higher on the sprite. Intersect
        // their sightline with the slab for a grounded contact at either lens.
        vec3 toe=vec3(${shoreX-.115},${groundY+.036},${launch.z});
        vec3 rearPoint=toe+(.036/max(.01,cameraPosition.y-toe.y))*(toe-cameraPosition);
        vec2 delta=(modelMatrix*vec4(p,1.)).xz-rearPoint.xz;
        float rear=exp(-340.*pow(max(abs(delta.x)-.047,0.),2.)-430.*delta.y*delta.y);
        float occlusion=exp(-13.*dot(q,q)-14.*q.y*q.y);
        gl_FragColor=vec4(c*(1.-.64*max(contact,rear)-.28*occlusion),1.);
      }`}/>
  </mesh>
}
