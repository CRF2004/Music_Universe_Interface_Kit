import { useMemo } from 'react'
import { paint, usePaintedModel } from './Paint'
import * as T from 'three'

export type XYZ = [number, number, number]
export function Timber({ at, size, color = '#77432a' }: { at: XYZ; size: XYZ; color?: string }) {
  return <mesh position={at} castShadow receiveShadow>
    <boxGeometry args={size} /><meshStandardMaterial color={color} />
  </mesh>
}

export function Contact({width=.49}:{width?:number}){
  return <mesh rotation-x={-Math.PI/2} position-y={.004} renderOrder={2}>
    <planeGeometry args={[width,.27]}/>
    <shaderMaterial transparent depthWrite={false}
      vertexShader={`varying vec2 q; void main(){
        q=2.*uv-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`}
      fragmentShader={`varying vec2 q; void main(){
        float d=dot(q,q);
        gl_FragColor=vec4(.031,.012,.019,.66*exp(-3.*d)+.22*exp(-14.*d));
      }`}/>
  </mesh>
}

export function Landing(){
  return <group>
    <mesh position={[.56,-.17,0]}><boxGeometry args={[1,.44,1.6]}/><meshStandardMaterial color="#9d8c79"/></mesh>
    <mesh position={[.81,-.08,0]}><boxGeometry args={[.78,.51,1.56]}/><meshStandardMaterial color="#b7a087"/></mesh>
    <Timber at={[1.96,.21,0]} size={[1.56,.1,1.65]}/>
  </group>
}

export function Boat({ model, ink=false }: {model:T.Group; ink?: boolean}) {
  const boat = usePaintedModel({model,ink})
  const star=useMemo(()=>{
    const shape=new T.Shape()
    for(let i=0;i<10;i++){
      const a=i*Math.PI/5+.98,r=i%2?.037:i===2?.093:.076
      const x=r*Math.cos(a),y=r*Math.sin(a)
      if(i===0)shape.moveTo(x,y)
      else shape.lineTo(x,y)
    }
    return shape
  },[])
  return <>
    <primitive object={boat}/>
    {!ink && [-1,1].map(side=><mesh key={side} position={[.045,.105,side*.19]} rotation-x={side*.48}>
      <shapeGeometry args={[star]}/><meshBasicMaterial color="#ea9422" side={T.DoubleSide}/>
    </mesh>)}
  </>
}

export function Desk({ map, wood, sunset }: { map: T.Texture; wood:T.Texture; sunset?: T.Texture }) {
  const surface=useMemo(()=>paint('wood','#d5ada0',wood),[wood])
  const paper = useMemo(() => {
    const g = new T.PlaneGeometry(4,2.25,160,90)
    g.rotateX(-Math.PI/2)
    const p = g.attributes.position
    for (let i=0;i<p.count;i++) {
      const x = p.getX(i), z = p.getZ(i)
      const crease=sunset?0:.012*Math.exp(-Math.abs(x+z-2.36)*29)
      p.setY(i,.018 + .037*Math.abs(x-Math.round(x)) + .014*Math.abs(z)
        + crease + .08*Math.pow(x/2,12)*(1+.42*Math.sin(z*4))*(sunset?1:1-T.MathUtils.smoothstep(z,.19,.53)))
    }
    // The grid diagonals run along x+z. Remove whole triangles so the
    // missing corner reveals the desktop and casts no folded-paper shadow.
    if(g.index){
      const kept:number[]=[]
      for(let i=0;i<g.index.count;i+=3){
        const a=g.index.getX(i), b=g.index.getX(i+1), c=g.index.getX(i+2)
        if([a,b,c].every(k=>p.getX(k)+p.getZ(k)<2.501))kept.push(a,b,c)
      }
      g.setIndex(kept)
    }
    g.computeVertexNormals()
    return g
  }, [sunset])
  return <>
    <mesh position-y={-.11} material={surface}><boxGeometry args={[9,.22,5.1]}/></mesh>
    <Timber at={[0,.12,-1.94]} size={[9,.24,.34]} color="#273242"/>
    {[-2.3,-.86,.58,2.02].map(x=><Timber key={x} at={[x,1.7,-2]} size={[.08,3.4,.1]} color="#293446"/>)}
    <mesh position={[0,1.7,-2.12]}>
      <planeGeometry args={[10,4]}/>
      {sunset ? <meshBasicMaterial map={sunset}/> : <meshBasicMaterial color="#ddecff"/>}
    </mesh>
    <mesh geometry={paper} castShadow receiveShadow><meshStandardMaterial map={map} side={T.DoubleSide}/></mesh>
    <group position={[2.25,.065,.38]} rotation-y={-.26}>
      <mesh rotation-x={Math.PI/2} castShadow><cylinderGeometry args={[.041,.041,1.66,6]}/><meshStandardMaterial color="#ce882b"/></mesh>
      <mesh position-z={-.93} rotation-x={-Math.PI/2}><coneGeometry args={[.041,.2,6]}/><meshStandardMaterial color="#e4b881"/></mesh>
    </group>
  </>
}
