import { Html } from '@react-three/drei';
import { useEffect, useRef } from 'react';
import { Group } from 'three';
import type { AfternoonPerson } from '../project/afternoonStaging';

// Failure/loading appearance retains the real joint lengths and contact palms.
export default function AfternoonCharacterFallback({kind,onReady,retry}:{kind:AfternoonPerson;onReady:(root:Group)=>void;retry:()=>void}){
  const root=useRef<Group>(null);
  useEffect(()=>{if(root.current)onReady(root.current);},[onReady]);
  const shirt=kind==='player'?'#cc7f68':kind==='xiaoman'?'#c7a568':'#709c8a';
  return <group ref={root} name={`afternoon-${kind}-fallback`}>
    <mesh name="torso" position={[0,.83,0]}><capsuleGeometry args={[.24,.35,4,8]} /><meshStandardMaterial color={shirt} /></mesh>
    <mesh name="head" position={[0,1.34,0]}><sphereGeometry args={[.26,10,7]} /><meshStandardMaterial color="#eac4a0" /></mesh>
    {[-1,1].map(side=><group key={side}>
      <group name={`${side<0?'left':'right'}-arm`} position={[side*.3,1.02,0]}>
        <mesh position={[0,-.1,0]}><capsuleGeometry args={[.075,.12,3,7]} /><meshStandardMaterial color={shirt} /></mesh>
        <group name={`${side<0?'left':'right'}-forearm`} position={[0,-.23,0]}>
          <mesh position={[0,-.105,0]}><capsuleGeometry args={[.055,.12,3,7]} /><meshStandardMaterial color="#eac4a0" /></mesh>
          <mesh position={[0,-.235,.01]}><sphereGeometry args={[.066,8,6]} /><meshStandardMaterial color="#eac4a0" /></mesh>
        </group>
      </group>
      <group name={`${side<0?'left':'right'}-leg`} position={[side*.125,.48,0]}>
        <mesh position={[0,-.12,0]}><capsuleGeometry args={[.08,.12,3,7]} /><meshStandardMaterial color="#668d7a" /></mesh>
        <group name={`${side<0?'left':'right'}-shin`} position={[0,-.26,0]}>
          <mesh position={[0,-.07,0]}><capsuleGeometry args={[.055,.1,3,7]} /><meshStandardMaterial color="#eac4a0" /></mesh>
          <mesh position={[0,-.17,.06]}><boxGeometry args={[.17,.08,.24]} /><meshStandardMaterial color="#fff0d0" /></mesh>
        </group>
      </group>
    </group>)}
    <Html position={[0,1.85,0]} center style={{pointerEvents:'auto'}}><div className="afternoon-asset-recovery" role="status"><span>简化形象 · 可以继续游玩</span><button aria-label={`重新载入${kind==='player'?'你的':kind==='xiaoman'?'小满的':'外公的'}形象`} onClick={retry}>重新载入人物</button></div></Html>
  </group>;
}
