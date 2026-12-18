import { useMemo } from 'react'
import * as T from 'three'

export type XYZ = [number, number, number]
export function Timber({ at, size, color = '#77432a' }: { at: XYZ; size: XYZ; color?: string }) {
  return <mesh position={at} castShadow receiveShadow>
    <boxGeometry args={size} /><meshStandardMaterial color={color} />
  </mesh>
}

export function Gate() {
  return <>
    {[-.46, .46].map(x => <group key={x} position-x={x}>
      <Timber at={[0,.57,0]} size={[.15,1.52,.2]} />
      <Timber at={[0,1.16,0]} size={[.17,.09,.22]} color="#423433"/>
      {[.36,.72].map(y => <Timber key={y} at={[0,y,.105]} size={[.17,.044,.024]} color="#ff3612"/>)}
    </group>)}
    <Timber at={[0,1.05,0]} size={[1.22,.12,.21]} color="#99552e"/>
  </>
}

export function Boat({ ink=false }: {ink?: boolean}) {
  const geometry = useMemo(() => {
    const shape = new T.BufferGeometry()
    const triangles: number[] = []
    for (const s of [-1,1]) {
      const tip = [0,.39,0], l = [-.52,.25,0], r = [.52,.25,0]
      const a = [-.26,0,s*.12], b = [.26,0,s*.12], c = [0,.16,s*.18]
      triangles.push(...a,...b,...c,...a,...c,...l,...r,...c,...b,
        ...a,...tip,...b,...l,...tip,...a,...b,...tip,...r)
    }
    shape.setAttribute('position', new T.Float32BufferAttribute(triangles,3))
    shape.scale(1,1.38,1)
    shape.computeVertexNormals()
    return shape
  }, [])
  return <mesh geometry={geometry} castShadow receiveShadow>
    <meshStandardMaterial side={T.DoubleSide} color={ink?'#94512c':'#ffedce'} />
  </mesh>
}

export function Desk({ map }: { map: T.Texture }) {
  const paper = useMemo(() => {
    const g = new T.PlaneGeometry(4,2.25,80,32)
    g.rotateX(-Math.PI/2)
    const p = g.attributes.position
    for (let i=0;i<p.count;i++) {
      const x = p.getX(i), z = p.getZ(i)
      p.setY(i,.018 + .037*Math.abs(x-Math.round(x)) + .014*Math.abs(z)
        + .08*Math.pow(x/2,12)*(1+.42*Math.sin(z*4)))
    }
    g.computeVertexNormals()
    return g
  }, [])
  return <>
    {Array.from({length:10},(_,i)=><Timber key={i} at={[0,-.11,(i-4.5)*.51]}
      size={[9,.22,.505]} color={['#694d41','#705447','#745244'][i%3]}/>)}
    <Timber at={[0,.12,-1.94]} size={[9,.24,.34]} color="#273242"/>
    {[-2.3,-.86,.58,2.02].map(x=><Timber key={x} at={[x,1.7,-2]} size={[.08,3.4,.1]} color="#293446"/>)}
    <mesh position={[0,1.7,-2.12]}><planeGeometry args={[10,4]}/><meshBasicMaterial color="#ddecff" /></mesh>
    <mesh geometry={paper} castShadow receiveShadow><meshStandardMaterial map={map} side={T.DoubleSide}/></mesh>
    <group position={[2.25,.065,.38]} rotation-y={-.26}>
      <mesh rotation-x={Math.PI/2} castShadow><cylinderGeometry args={[.041,.041,1.66,6]}/><meshStandardMaterial color="#ce882b"/></mesh>
      <mesh position-z={-.93} rotation-x={-Math.PI/2}><coneGeometry args={[.041,.2,6]}/><meshStandardMaterial color="#e4b881"/></mesh>
    </group>
  </>
}
