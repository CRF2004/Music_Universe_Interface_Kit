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
    pins.current.visible=f.released
    pins.current.scale.y=reduced?1:1+.65*Math.exp(-5*(f.time-f.releaseTime))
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
          if(abs(v.x-.5)>.465+.015*r || r>.92 && sin(13.*v.x+25.*y)>.15)c=vec3(.8,.9,.64);
          gl_FragColor=vec4(c,1.);
        }`}/>
    </mesh>
    <mesh frustumCulled={false}>
      <boxGeometry args={[1,1,1,32,1,60]}/>
      <shaderMaterial side={T.DoubleSide} args={[params]}
        vertexShader={`uniform float gate,waterTime,travel; varying vec2 v;
        void main(){
          float s=position.z+.5, slide=s*19.-travel*26.-waterTime*3.;
          v=vec2(position.x+.5,s);
          float height=min(.45,gate);
          float surface=mix(height,.014,smoothstep(.09,.53,s))+.013*sin(slide)*smoothstep(.09,.3,s);
          float y=mix(-.03,surface,position.y+.5);
          float x=position.x*(.88+.22*s*s);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(x,y,s*(1.19+gate*.59)-.061,1.);
        }`}
        fragmentShader={`uniform float gate,waterTime,travel; varying vec2 v;
        void main(){
          float x=v.x, s=v.y;
          float flow=s-.74*travel-.23*waterTime+.028*sin(waterTime*3.+x*7.);
          float phase=flow*24.+.77*sin(s*9.+x*12.);
          float curl=sin(14.*x+sin(phase))+.42*sin(x*34.+phase);
          if(gate<=0. || s>.91+.042*curl)discard;
          float crest=sin(phase+curl*.77);
          float foam=sin(77.*flow+3.*curl)+sin(56.*x+phase);
          vec3 c=mix(vec3(.024,.26,.33),vec3(.16,.67,.64),.5+.47*crest);
          if(abs(x-.5)>.45+.021*curl || crest>.91 || (s>.44 && foam>.83) || s>.82+.04*curl)
            c=vec3(.88,.96,.83);
          gl_FragColor=vec4(c,1.);
        }`}/>
    </mesh>
    {!reduced && <points frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[new Float32Array(96*3),3]}/>
      </bufferGeometry>
      <shaderMaterial args={[params]} transparent depthWrite={false}
        vertexShader={`uniform float gate,waterTime; varying float alpha;
        void main(){
          float i=float(gl_VertexID), seed=fract(i*.618);
          float age=fract(i*.371+waterTime*(1.65+seed));
          float x=(seed-.5)*(.73+.34*age);
          float y=.024+gate*(.21+.32*fract(i*.439))*4.*age*(1.-age);
          float z=(.49+.26*age+.11*fract(i*.233))*(1.19+gate*.59);
          alpha=smoothstep(.01,.26,gate)*(1.-age*age);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(x,y,z,1.);
          gl_PointSize=1.+4.*alpha*fract(i*.71);
        }`}
        fragmentShader={`varying float alpha;
        void main(){ gl_FragColor=vec4(.93,1.,.97,alpha*(1.-smoothstep(.23,.5,length(gl_PointCoord-.5)))); }`}/>
    </points>}
  </group>
}
