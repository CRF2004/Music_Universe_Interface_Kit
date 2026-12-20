import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as T from 'three'
import { Boat } from './Props'
import { boatLength, ease } from './flow'

function stationery(){
  const paper=document.createElement('canvas')
  paper.width=192
  paper.height=640
  const c=paper.getContext('2d')!
  c.fillStyle='#fffbee'
  c.fillRect(0,0,192,640)
  for(const y of [160,320,480]){
    const crease=c.createLinearGradient(0,y-33,0,y+22)
    crease.addColorStop(0,'#ccb69900')
    crease.addColorStop(.59,'#a786644f')
    crease.addColorStop(.61,'#ffffff')
    crease.addColorStop(1,'#fffbed00')
    c.fillStyle=crease
    c.fillRect(0,y-33,192,55)
  }
  c.strokeStyle='#b09464'
  c.lineWidth=4
  c.setLineDash([10,9])
  c.stroke(new Path2D('M0 142 Q72 70 127 160 T38 352 Q36 393 81 421'))
  c.setLineDash([])
  c.strokeStyle='#9c5917'
  c.fillStyle='#ed9b23'
  c.lineWidth=6
  const star=new Path2D('M31 428 L80 434 L118 370 L126 437 L180 451 L127 480 L134 551 L84 501 L25 521 L56 468 Z')
  c.fill(star)
  c.stroke(star)
  const texture=new T.CanvasTexture(paper)
  texture.colorSpace=T.SRGBColorSpace
  return texture
}

// One travelling object. Unfold four scored panels, then keep the top
// eyelet coincident with the nested glass/clapper/streamer pivot.
export function FoldedNote({boat,pivot,progress}:{boat:T.Group;pivot:T.Object3D;progress:{current:number}}){
  const root=useRef<T.Group>(null!), hull=useRef<T.Group>(null!), note=useRef<T.Mesh>(null!)
  const texture=useMemo(stationery,[])
  useEffect(()=>()=>texture.dispose(),[texture])
  const geo=useMemo(()=>new T.PlaneGeometry(.1,.32,2,24),[])
  const source=useMemo(()=>new T.Vector3(-1.023,-.282,.26),[])
  const anchor=useMemo(()=>new T.Vector3(),[])
  useFrame(()=>{
    const p=progress.current
    pivot.getWorldPosition(anchor)
    root.current.position.lerpVectors(source,anchor,p)
    root.current.position.y+=.16*Math.sin(p*Math.PI)
    pivot.getWorldQuaternion(root.current.quaternion)
    const unfold=ease((p-.4)/.59)
    const fold=1-ease((p-.39)/.32)
    hull.current.visible=fold>0
    hull.current.scale.setScalar(boatLength/1.18*fold)
    hull.current.rotation.y=.74*(1-p)
    note.current.visible=unfold>0
    if(!note.current.visible)return
    note.current.rotation.z=(1-unfold)*1.43
    note.current.position.x=-.11*(1-unfold)
    const positions=geo.attributes.position
    for(let i=0;i<positions.count;i++){
      const v=1-geo.attributes.uv.getY(i)
      const panel=Math.abs((v*2)%1-.5)
      const z=(panel-.5)*(.12*(1-unfold)+.012)+.012*Math.sin(6*v)
      positions.setY(i,-.011-v*(.15+.17*unfold))
      positions.setZ(i,z)
    }
    positions.needsUpdate=true
  })
  return <group ref={root}>
    <group ref={hull}><Boat model={boat}/></group>
    <mesh ref={note} geometry={geo} frustumCulled={false}>
      <meshBasicMaterial map={texture} side={T.DoubleSide}/>
    </mesh>
  </group>
}
