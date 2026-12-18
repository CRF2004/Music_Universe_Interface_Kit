import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as T from 'three'
import type { Flow } from './flow'

function bank() {
  let seed = 235
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const stones: T.Matrix4[] = [], colors: T.Color[] = [], blades: number[] = [], dust: number[] = []
  const obj = new T.Object3D()
  function rock(x:number,y:number,z:number,size:number,palette:string[]) {
    obj.position.set(x,y,z)
    obj.rotation.set(random()*.25, random()*3, random()*.35)
    obj.scale.set(size, size*(.4+random()*.25),size*.84)
    obj.updateMatrix()
    stones.push(obj.matrix.clone())
    colors.push(new T.Color(palette[Math.floor(random()*palette.length)]))
  }
  for(let i=0;i<850;i++){
    const z = random()*7-4
    const x = i%3 ? .72+random()*2+.32*Math.sin(z*3) : -2.12-random()
    const y = -.06 + .2*Math.max(0,x-1)
    const size = .04+random()**3*.28
    rock(x,y,z,size,['#564847','#847364','#ab8c72','#5b6150','#b9af90'])
    if(x>1.57 || x< -2.17 || z<-.85) {
      for(let k=0;k<7;k++){
        const u=x+random()*.18
        blades.push(u,y,z,u+.03,y,z,u+random()*.28-.14,y+.1+random()*.47,z+.04)
      }
    }
    if(i<330) dust.push(random()*6-3,random()*3,random()*5-3)
  }
  for(let i=0;i<360;i++){
    const x=random()*18-9
    if(Math.abs(x+1.45)>1.25)rock(x,1.45+random()*4,-6-random()*5,.29+random()*.98,['#8b8135','#cf932e','#6c7734','#424b32','#dd6423'])
    if(i<85)rock(x,-.18,-7-random(),.28+random()*.69,['#a37a43','#8e6d48','#43492d'])
  }
  return {stones,colors,blades:new Float32Array(blades),dust:new Float32Array(dust)}
}

export function Creek({clock, reduced}:{ clock:{current:Flow}; reduced:boolean }) {
  const {stones,colors,blades,dust} = useMemo(bank,[])
  const rocks = useRef<T.InstancedMesh>(null!)
  const motes = useRef<T.Points>(null!)
  const uniforms = useMemo(()=>({t:{value:0},travel:{value:0}}),[])
  useLayoutEffect(()=>{
    stones.forEach((m,i)=>{
      rocks.current.setMatrixAt(i,m)
      rocks.current.setColorAt(i,colors[i])
    })
  },[stones,colors])
  useFrame(()=>{
    const f=clock.current
    uniforms.t.value=reduced?0:f.time
    uniforms.travel.value=(f.travel+f.after*1.4)*(reduced?.14:1)
    motes.current.position.set(.14*Math.sin(uniforms.t.value),.2*Math.sin(uniforms.t.value*.47),0)
  })
  return <>
    {[-5,-3.8,-3.1,-.37,.2,1.4,2.1,3.8,4.7].map(x=>
      <mesh key={x} position={[x,1.45,-7.4+Math.cos(x)]} rotation-z={.14*Math.sin(x*12)}>
        <cylinderGeometry args={[.052,.18,3,8]}/><meshStandardMaterial color="#53311d"/>
      </mesh>)}
    <mesh position={[-1.42,1.58,-8]}>
      <circleGeometry args={[.45,48]}/><meshBasicMaterial color={[6,3,1]}/>
    </mesh>
    <mesh position={[-.67,.85,-1.76]}>
      <planeGeometry args={[3,1.65]}/>
      <shaderMaterial transparent depthWrite={false} blending={T.AdditiveBlending}
        vertexShader={`varying vec2 v;
        void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
        fragmentShader={`varying vec2 v;
        void main(){
          float u=v.x+.31*v.y;
          float light=exp(-24.*pow(abs(u-.6),2.))*(.84+.14*sin(u*61.)+.07*sin(u*155.));
          float edge=1.-smoothstep(.35,.49,length(v-vec2(.5,.5)));
          gl_FragColor=vec4(1.,.52,.13,light*edge*.55);
        }`}/>
    </mesh>
    <instancedMesh args={[undefined,undefined,stones.length]} ref={rocks} castShadow receiveShadow>
      <icosahedronGeometry args={[1,1]}/><meshStandardMaterial vertexColors={false}/>
    </instancedMesh>
    <mesh>
      <bufferGeometry><bufferAttribute attach="attributes-position" args={[blades,3]}/></bufferGeometry>
      <shaderMaterial side={T.DoubleSide} uniforms={uniforms}
        vertexShader={`uniform float t; varying float v;
        void main(){
          vec3 p=position;
          v=mod(float(gl_VertexID),3.)==2.?1.:0.;
          p.x+=v*.065*sin(t*1.8+p.z*3.+p.x*2.);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        }`}
        fragmentShader={`varying float v;
        void main(){gl_FragColor=vec4(mix(vec3(.022,.037,.012),vec3(.61,.56,.085),v*v),1.);}`}/>
    </mesh>
    <points ref={motes}>
      <bufferGeometry><bufferAttribute attach="attributes-position" args={[dust,3]}/></bufferGeometry>
      <pointsMaterial color="#ffde94" size={.013} transparent opacity={.65} blending={T.AdditiveBlending} depthWrite={false}/>
    </points>
    <mesh rotation-x={-Math.PI/2} position-y={-.32}>
      <planeGeometry args={[22,22]}/><meshStandardMaterial color="#425c50"/>
    </mesh>
    <mesh rotation-x={-Math.PI/2} receiveShadow>
      <planeGeometry args={[22,22,160,160]}/>
      <shaderMaterial transparent uniforms={uniforms} depthWrite={false}
        vertexShader={`uniform float travel; varying vec2 p;
        void main(){
          p=position.xy;
          vec3 q=position;
          q.z+=.009*sin(p.y*12.-travel*3.+sin(p.x*7.));
          gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);
        }`}
        fragmentShader={`varying vec2 p; uniform float travel;
        void main(){
          vec2 q=p*vec2(6.,32.)-vec2(0.,travel*5.);
          float w=sin(q.y+2.*sin(q.x))+sin(q.x*2.7+q.y*.55)+.6*sin(q.y*2.6+q.x);
          float light=exp(-pow(abs(p.x+.77+.23*w),2.)*2.);
          vec3 c=mix(vec3(.035,.104,.115),vec3(.19,.38,.35),.46+.16*w);
          c+=vec3(1.,.53,.13)*light*(.5+.2*w+smoothstep(1.2,2.4,w)*3.);
          c+=smoothstep(2.04,2.6,w)*.55;
          gl_FragColor=vec4(c,.76);
        }`}/>
    </mesh>
  </>
}
