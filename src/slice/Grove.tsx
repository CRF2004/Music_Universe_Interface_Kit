import { useMemo } from 'react'
import * as T from 'three'
import { paint } from './Paint'

export function Grove({leaves,time}:{leaves:T.Texture[];time:{value:number}}){
  const bark=useMemo(()=>paint('bark','#895136'),[])
  return <>
    {[-5.3,-4.3,-3.25,-.14,.76,1.7,2.76,3.82,5].map((x,i)=>{
      const height=2.7+.48*Math.sin(i*4)
      return <group key={x} position={[x,-.35-.115*Math.max(0,Math.abs(x)-.85)**2,-5.3-.44*Math.cos(i)]}>
        <mesh material={bark} position-y={height/2} rotation-z={.1*Math.sin(i)}>
          <cylinderGeometry args={[.047,.16,height,9]}/>
        </mesh>
        {[-1,1].map(side=><mesh key={side} material={bark} position={[side*.29,height-.54,.02]} rotation-z={-side*.73}>
          <cylinderGeometry args={[.028,.084,1.01,7]}/>
        </mesh>)}
        {[-.62,.6,0,-.29,.38].map((dx,j)=>{
          const tile=leaves[(i+(j===4?1:0))%3]
          if(!(tile.image instanceof HTMLImageElement))throw new Error('Missing foliage dimensions')
          const width=(j<3?2.32:1.62)+.31*Math.cos(i*7+j)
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
                  gl_FragColor=vec4(leaf.rgb*warm+vec3(.084,.036,.012),1.);
                }`}/>
          </mesh>
        })}
      </group>
    })}
  </>
}
