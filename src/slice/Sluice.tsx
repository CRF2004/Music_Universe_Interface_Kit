import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as T from 'three'
import { paint } from './Paint'
import { balancedGate, gateMax, gateMin, outlet, type Flow } from './flow'

type Uniform = {value:number}

export function Sluice({clock,gate,waterTime,travel,stone,reduced}:{
  clock:{current:Flow};gate:Uniform;waterTime:Uniform;travel:Uniform;stone:T.Texture;reduced:boolean
}){
  const masonry=useMemo(()=>paint('stone','#efdbc2',stone),[stone])
  const params=useMemo(()=>({uniforms:{gate,waterTime,travel}}),[gate,waterTime,travel])
  const pins=useRef<T.Group>(null!)
  useFrame(()=>{
    const f=clock.current
    pins.current.visible=f.latched
    pins.current.scale.y=reduced?1:1+.65*Math.exp(-5*(f.time-f.latchTime))
  })
  return <group position={[outlet.x,0,outlet.z]} rotation-y={outlet.yaw}>
    <group ref={pins} position-y={balancedGate}>
      {[-1,1].map(side=><mesh key={side} position={[side*.43,0,.16]}>
        <boxGeometry args={[.23,.072,.08]}/>
        <meshBasicMaterial color={[2.7,1.55,.32]}/>
      </mesh>)}
    </group>
    {[-1,1].map(side=><group key={side}>
      {[gateMin,gateMax].map(h=><group key={h} position={[side*.54,h,.17]}>
        <mesh><boxGeometry args={[.32,.108,.048]}/><meshBasicMaterial color="#391d19"/></mesh>
        <mesh position-z={.028}><boxGeometry args={[.30,.068,.024]}/><meshBasicMaterial color="#ff241c"/></mesh>
      </group>)}
      {[.81,1.2].map((z,i)=>
        <mesh material={masonry} key={z} position={[side*(.56+i*.08),-.05-i*.065,z]}>
          <boxGeometry args={[.26,.4,.39]}/>
        </mesh>)}
      {/* Keep the high reservoir walls behind the gauges on the posts. */}
      {Array.from({length:8},(_,i)=>
        <mesh material={masonry} key={i} position={[side*.59,-.32,-.20-i*.43]} receiveShadow>
          <boxGeometry args={[.31,1.68,.43]}/>
        </mesh>)}
    </group>)}
    <mesh position={[0,-.36,-3.2]}>
      <boxGeometry args={[1.48,1.8,.22]}/><meshStandardMaterial color="#746550"/>
    </mesh>
    <mesh material={masonry} position={[0,-.135,-1.35]}>
      <boxGeometry args={[1.12,.24,3.6]}/>
    </mesh>
    {/* The reservoir ends inside the gate's 0.146-deep sill. */}
    <mesh position={[0,.21,-1.58]}>
      <boxGeometry args={[.88,.48,3.04]}/>
      <shaderMaterial args={[params]}
        vertexShader={`varying vec2 v;
        void main(){
          v=vec2(uv.x,(1.52-position.z)/3.04);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`}
        fragmentShader={`uniform float waterTime,travel; varying vec2 v;
        void main(){
          float y=v.y+.063*waterTime+travel*.29+.016*sin(3.*waterTime+v.x*7.);
          float r=sin(53.*y+sin(v.x*8.+y*15.));
          vec3 c=mix(vec3(.028,.21,.23),vec3(.13,.56,.48),.5+.32*r);
          c+=vec3(.14,.17,.1)*smoothstep(.62,1.,r);
          gl_FragColor=vec4(c,1.);
        }`}/>
    </mesh>
    <mesh frustumCulled={false} renderOrder={2}>
      <planeGeometry args={[1,1,36,44]}/>
      <shaderMaterial side={T.DoubleSide} args={[params]} transparent depthWrite={false}
        vertexShader={`uniform float gate,waterTime,travel; varying vec2 v;
        void main(){
          float s=uv.y;
          v=uv;
          float h=min(.45,gate);
          float rz=sin(17.*uv.x-21.*travel+8.*s)+.44*sin(43.*uv.x-3.*waterTime+17.*s);
          float x=(uv.x-.5)*(.82+.14*s*s)+.018*rz*s;
          float y=h*(1.-s*s)+.012*rz*s-.008;
          float z=.02+(.4+.41*sqrt(h/.45))*s+.021*rz*s;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(x,y,z,1.);
        }`}
        fragmentShader={`uniform float gate,waterTime,travel; varying vec2 v;
        void main(){
          float s=v.y;
          float stream=s-1.58*travel;
          float x=v.x+.014*sin(15.*stream+11.*v.x)+.024*sin(s*5.+3.*waterTime);
          float fold=sin(47.*x+sin(32.*x+5.*stream))+.55*sin(98.*x-6.*stream);
          float spray=smoothstep(.54,1.,s+.07*fold);
          vec3 c=mix(vec3(.04,.28,.32),vec3(.35,.72,.66),.42+.24*fold+.14*sin(23.*stream+fold));
          c=mix(c,vec3(.72,.87,.75),.6*spray+.14*smoothstep(.52,1.4,fold));
          float a=.64+.14*fold+.15*spray;
          gl_FragColor=vec4(c,a*smoothstep(.0,.028,gate)*smoothstep(0.,.046,min(v.x,1.-v.x)));
        }`}/>
    </mesh>
    {!reduced && <points frustumCulled={false} renderOrder={3}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[new Float32Array(216*3),3]}/>
      </bufferGeometry>
      <shaderMaterial args={[params]} transparent depthWrite={false}
        vertexShader={`uniform float gate,waterTime; varying float alpha;
        void main(){
          float i=float(gl_VertexID), seed=fract(i*.618);
          float age=fract(i*.371+waterTime*(1.65+seed));
          float x=(seed-.5)*(.73+.34*age);
          float y=.024+gate*(.21+.32*fract(i*.439))*4.*age*(1.-age);
          float z=(.38+.41*sqrt(min(gate,.45)/.45))+.25*age+.13*fract(i*.233);
          alpha=smoothstep(.01,.26,gate)*(1.-age*age);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(x,y,z,1.);
          gl_PointSize=(8.+80.*age*fract(i*.71))/gl_Position.w;
        }`}
        fragmentShader={`varying float alpha;
        void main(){ gl_FragColor=vec4(.79,.9,.88,alpha*.38*(1.-smoothstep(.0,.5,length(gl_PointCoord-.5)))); }`}/>
    </points>}
  </group>
}
