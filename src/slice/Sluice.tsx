import { useMemo } from 'react'
import * as T from 'three'
import { paint } from './Paint'
import { outlet } from './flow'

type Uniform = {value:number}

export function Sluice({gate,waterTime,stone}:{gate:Uniform;waterTime:Uniform;stone:T.Texture}){
  const masonry=useMemo(()=>paint('stone','#efdbc2',stone),[stone])
  return <group position={[outlet.x,0,outlet.z]} rotation-y={outlet.yaw}>
    {[-1,1].map(side=><group key={side}>
      {[.81,1.2].map((z,i)=>
        <mesh material={masonry} key={z} position={[side*(.56+i*.08),-.05-i*.065,z]}>
          <boxGeometry args={[.26,.4,.39]}/>
        </mesh>)}
      {Array.from({length:7},(_,i)=>
        <mesh material={masonry} key={i} position={[side*.59,-.32,-.36-i*.43]} receiveShadow>
          <boxGeometry args={[.31,1.68,.425]}/>
        </mesh>)}
    </group>)}
    <mesh position={[0,-.36,-3.2]}>
      <boxGeometry args={[1.48,1.8,.22]}/><meshStandardMaterial color="#746550"/>
    </mesh>
    <mesh position={[0,.45,-1.57]} rotation-x={-Math.PI/2}>
      <planeGeometry args={[.9,3.06]}/>
      <shaderMaterial uniforms={{gate,waterTime}}
        vertexShader={`varying vec2 v;
        void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
        fragmentShader={`uniform float waterTime; varying vec2 v;
        void main(){
          float y=v.y+waterTime*.21;
          float r=sin(53.*y+sin(v.x*8.+y*15.));
          vec3 c=mix(vec3(.028,.21,.23),vec3(.13,.56,.48),.5+.32*r);
          if(abs(v.x-.5)>.465+.015*r || r>.92 && sin(13.*v.x+25.*y)>.15)c=vec3(.8,.9,.64);
          gl_FragColor=vec4(c,1.);
        }`}/>
    </mesh>
    <mesh frustumCulled={false}>
      <planeGeometry args={[1,1,32,60]}/>
      <shaderMaterial side={T.DoubleSide} uniforms={{gate,waterTime}}
        vertexShader={`uniform float gate,waterTime; varying vec2 v;
        void main(){
          v=uv;
          float s=uv.y, slide=s*19.-waterTime*6.;
          float height=min(.45,gate*.88);
          float y=.014+height*(1.-smoothstep(.02,.53,s))+.013*sin(slide)*sin(3.14*s);
          float x=(uv.x-.5)*(.82+.28*s*s);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(x,y,s*(1.19+gate*.59)-.06,1.);
        }`}
        fragmentShader={`uniform float gate,waterTime; varying vec2 v;
        void main(){
          float x=v.x, s=v.y, phase=s*18.-waterTime*8.;
          float curl=sin(14.*x+sin(phase))+.42*sin(x*34.+phase);
          if(gate<.016 || s>.91+.042*curl)discard;
          float crest=sin(phase+curl*.77);
          vec3 c=mix(vec3(.04,.36,.42),vec3(.15,.59,.58),step(.05,crest));
          if(abs(x-.5)>.45+.021*curl || crest>.94 || abs(s-.5+.041*curl)<.047 || s>.84+.04*curl)
            c=vec3(.88,.96,.83);
          gl_FragColor=vec4(c,1.);
        }`}/>
    </mesh>
  </group>
}
