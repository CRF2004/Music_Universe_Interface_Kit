import { useEffect, useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import * as T from 'three'
import { paint } from './Paint'

type Scenery = {
  ground:(x:number,z:number)=>number
  leaves:T.Texture[]
  time:{value:number}
  crossing:boolean
  stone:T.Texture
  wood:T.Texture
  models:string[]
}

function useScenery({models,stone,wood,crossing}:Scenery) {
  const [home,tree,rail] = useGLTF(models)
  const scene = useMemo(()=>{
    const materials:T.Material[] = []
    function shade(source:T.Group, outline = false) {
      const root = source.clone()
      const meshes:T.Mesh[] = []
      root.traverse(o=>{ if(o instanceof T.Mesh) meshes.push(o) })
      for (const o of meshes) {
        if (!(o.material instanceof T.MeshStandardMaterial)) throw Error('Unexpected grove material')
        const {name,color} = o.material
        const mat = name.startsWith('glow') ? new T.MeshBasicMaterial({color:new T.Color(2.6,.89,.16),fog:false})
          : name.startsWith('stone') ? paint('stone','#fde2be',stone)
          : name.startsWith('wood') ? paint('wood',color.clone().multiplyScalar(1.75),wood)
          : paint('trim',color)
        if (crossing && mat instanceof T.ShaderMaterial) {
          mat.uniforms.pigment.value.multiply(new T.Color(.7,.72,.94))
        }
        materials.push(mat)
        o.material = mat
        if (outline && !name.startsWith('glow') && !name.startsWith('clay')) {
          const ink = new T.ShaderMaterial({
            side:T.BackSide,
            vertexShader:`void main(){
              vec4 p=modelViewMatrix*vec4(position,1.);
              p.xyz+=normalize(normalMatrix*normal)*.006;
              gl_Position=projectionMatrix*p;
            }`,
            fragmentShader:'void main(){gl_FragColor=vec4(.083,.035,.022,1.);}',
          })
          materials.push(ink)
          o.add(new T.Mesh(o.geometry,ink))
        }
      }
      return root
    }
    const treeModel = shade(tree.scene), railModel = shade(rail.scene)
    return {
      home:shade(home.scene,true), materials,
      trees:Array.from({length:33},()=>treeModel.clone()),
      rails:Array.from({length:4},()=>railModel.clone()),
    }
  },[home,tree,rail,stone,wood,crossing])
  useEffect(()=>()=>scene.materials.forEach(m=>m.dispose()),[scene])
  return scene
}

function Smoke({time}:{time:{value:number}}) {
  return <points position={[.45,1.74,-.18]} frustumCulled={false}>
    <bufferGeometry>
      <bufferAttribute attach="attributes-position" args={[Float32Array.from({length:60},(_,i)=>i/60),3]}/>
    </bufferGeometry>
    <shaderMaterial transparent depthWrite={false} uniforms={{time}}
      vertexShader={`uniform float time; varying float life;
        void main(){
          life=fract(position.x+time*.24);
          vec3 p=vec3(life*(.4+.1*sin(time*2.+life*7.)),life*.96,0.);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
          gl_PointSize=(85.+195.*life)/gl_Position.w;
        }`}
      fragmentShader={`varying float life;
        void main(){
          float a=1.-smoothstep(.0,.5,length(gl_PointCoord-.5));
          gl_FragColor=vec4(.95,.75,.64,a*.093*(1.-life));
        }`}/>
  </points>
}

export function Grove(props:Scenery){
  const {ground,leaves,time,crossing}=props
  const scene=useScenery(props)
  const sx=crossing?1/2.6:1, sz=crossing?1/1.2:1
  const houseX=crossing?1.02:2.86, houseZ=crossing?-6.12:-1.45
  const porch=ground(houseX,houseZ+sz)+.034
  const trees=(crossing?[-4.5,-3.8,-2.8,-2.1,-.94,1.74,2.85,3.4,4.25]:[-5.3,-4.3,-3.25,-.14,.76,1.7,2.76,3.82,5]).map((x,i)=>({
    x,z:-5.3-.44*Math.cos(i),scale:1,
  }))
  for(const side of [-1,1]){
    for(let i=0;i<12;i++){
      trees.push({x:side*(4.2+i%2*1.36+.3*Math.sin(i*5)),z:-4.4+i*.69,scale:.53+.17*Math.sin(i*4)})
    }
  }
  const path=useMemo(()=>paint('rock','#a78c74'),[])
  useEffect(()=>()=>path.dispose(),[path])
  return <>
    <group position={[houseX,porch,houseZ]} scale={[sx,1,sz]}>
      <primitive object={scene.home}/>
      <Smoke time={time}/>
    </group>
    {Array.from({length:crossing?1:3},(_,i)=>{
      const x=houseX+(crossing?1.04:-.84)*sx, z=houseZ+(.62+i*1.04)*sz
      const y=ground(x,z), dy=ground(x,z+.96*sz)-y
      return <group key={i} position={[x,y,z]} scale={[sx,1,sz]}>
        <primitive object={scene.rails[i]} rotation-x={-Math.atan2(dy,.96)} scale-z={Math.hypot(1,dy/.96)}/>
      </group>
    })}
    {crossing && <primitive object={scene.rails[1]} position={[.62,ground(.62,-5.15),-5.15]} rotation-y={-Math.PI/2} scale={[sz,1,sx*1.38]}/>}
    {Array.from({length:crossing?2:8},(_,i)=>{
      const z=houseZ+(1.19+i*.29)*sz, x=houseX+.18*Math.sin(i*.8)*sx
      return <mesh key={i} position={[x,ground(x,z),z]} material={path} scale={[.34*sx,.065,.18*sz]}>
        <dodecahedronGeometry args={[1,1]}/>
      </mesh>
    })}
    {Array.from({length:18},(_,i)=>{
      const x=houseX+(i%2?1:-1)*(.61+.13*Math.cos(i))*sx, z=houseZ+(.68+i*.055)*sz
      const r=.17+.074*Math.cos(i*7)
      return <mesh key={i} position={[x,ground(x,z)+r*.33,z]} scale={[r*sx,r,r*sz]}>
        <icosahedronGeometry args={[1,3]}/><meshStandardMaterial roughness={1} fog={false} color={['#556626','#82822a','#415127'][i%3]}/>
      </mesh>
    })}
    {trees.map(({x,z,scale},i)=>{
      const height=2.7+.48*Math.sin(i*4)
      return <group key={i} position={[x,ground(x,z),z]} scale={scale}>
        <primitive object={scene.trees[i]} rotation-y={i*2.41} scale={[sx**.65,(height-.25)/2.62,sz]}/>
        {(i<9?[-.62,.6,0,-.29,.38]:[-.49,.49,0]).map((dx,j)=>{
          const tile=leaves[(i+(j===4?1:0))%3]
          if(!(tile.image instanceof HTMLImageElement))throw new Error('Missing foliage dimensions')
          const width=scale*((j<3?2.32:1.62)+.31*Math.cos(i*7+j))
          return <mesh key={j} position={[dx,height-.25+[0,.16,.85,.35,-.18][j],j*.21]}>
            <planeGeometry args={[width,width*tile.image.height/tile.image.width]}/>
            <shaderMaterial uniforms={{tile:{value:tile},t:time,phase:{value:i*2+j}}}
              vertexShader={`uniform float t,phase; varying vec2 v;
                void main(){
                  v=uv;
                  vec4 center=modelViewMatrix*vec4(0.,0.,0.,1.);
                  center.xy+=position.xy;
                  center.x+=.038*sin(t*1.1+phase)*uv.y;
                  gl_Position=projectionMatrix*center;
                }`}
              fragmentShader={`uniform sampler2D tile; varying vec2 v;
                void main(){
                  vec4 leaf=texture2D(tile,v);
                  if(leaf.a<.48)discard;
                  vec3 warm=mix(vec3(.53,.42,.4),vec3(1.26,1.,.71),smoothstep(.12,.86,v.y-.14*v.x));
                  float haze=.45*smoothstep(9.,19.,1./gl_FragCoord.w);
                  gl_FragColor=vec4(mix(leaf.rgb*warm+vec3(.084,.036,.012),vec3(1.,.58,.27),haze),1.);
                }`}/>
          </mesh>
        })}
      </group>
    })}
  </>
}
