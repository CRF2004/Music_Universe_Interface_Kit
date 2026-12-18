import { useMemo } from 'react'
import * as T from 'three'
import { paint } from './Paint'

export function Grove({leaves,time,ground}:{ground:(x:number,z:number)=>number;leaves:T.Texture[];time:{value:number}}){
  const bark=useMemo(()=>paint('bark','#895136'),[])
  const trees=[-5.3,-4.3,-3.25,-.14,.76,1.7,2.76,3.82,5].map((x,i)=>({
    x,z:-5.3-.44*Math.cos(i),scale:1,
  }))
  for(const side of [-1,1]){
    for(let i=0;i<12;i++){
      trees.push({x:side*(4.2+i%2*1.36+.3*Math.sin(i*5)),z:-4.4+i*.69,scale:.53+.17*Math.sin(i*4)})
    }
  }
  return <>
    <group position={[3.18,ground(3.18,-3.6),-3.6]}>
      <mesh position-y={.38}><boxGeometry args={[1.08,.84,.87]}/><meshStandardMaterial color="#edbc80"/></mesh>
      <mesh position-y={.99} rotation-y={Math.PI/4}><coneGeometry args={[1,.72,4]}/><meshStandardMaterial color="#86412c"/></mesh>
      <mesh position={[0,.48,.44]}><planeGeometry args={[.29,.29]}/><meshBasicMaterial color="#ffdf7a"/></mesh>
    </group>
    {Array.from({length:10},(_,i)=>{
      const z=i*.49-3.2,x=2.92+.2*Math.sin(z)
      return <group key={i} position={[x,ground(x,z),z]}>
        <mesh material={bark} position-y={.18}><boxGeometry args={[.067,.48,.07]}/></mesh>
        <mesh material={bark} position-y={.27}><boxGeometry args={[.06,.057,.55]}/></mesh>
      </group>
    })}
    {trees.map(({x,z,scale},i)=>{
      const height=2.7+.48*Math.sin(i*4)
      return <group key={i} position={[x,ground(x,z)-.25,z]} scale={scale}>
        <mesh material={bark} position-y={height/2} rotation-z={.1*Math.sin(i)}>
          <cylinderGeometry args={[.047,.16,height,9]}/>
        </mesh>
        {[-1,1].map(side=><mesh key={side} material={bark} position={[side*.29,height-.54,.02]} rotation-z={-side*.73}>
          <cylinderGeometry args={[.028,.084,1.01,7]}/>
        </mesh>)}
        {(i<9?[-.62,.6,0,-.29,.38]:[-.49,.49,0]).map((dx,j)=>{
          const tile=leaves[(i+(j===4?1:0))%3]
          if(!(tile.image instanceof HTMLImageElement))throw new Error('Missing foliage dimensions')
          const width=scale*((j<3?2.32:1.62)+.31*Math.cos(i*7+j))
          return <mesh key={j} position={[dx,height+[0,.16,.85,.35,-.18][j],j*.21]}>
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
