import {useEffect,useMemo} from 'react';
import {BoxGeometry,CylinderGeometry,Matrix4,Vector3} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import { useAfternoonStoryStore } from '../state/useAfternoonStoryStore';
import AfternoonAsset from './AfternoonAsset';
import AfternoonStrokeLines from './AfternoonStrokeLines';

export default function AfternoonBell(){
  const wood=useMemo(()=>{
    const parts=[-.32,.32].flatMap(x=>[new CylinderGeometry(.035,.045,1.16,9).applyMatrix4(new Matrix4().makeTranslation(x,.58,-.2)),new BoxGeometry(.25,.1,.5).applyMatrix4(new Matrix4().makeTranslation(x,.05,-.2))]);
    const merged=mergeGeometries(parts);parts.forEach(p=>p.dispose());if(!merged)throw new Error('Bell rack geometry is incompatible');return merged;
  },[]);
  useEffect(()=>()=>wood.dispose(),[wood]);
  const story=useAfternoonStoryStore(s=>s.story),working=story.hands.kind==='bell',t=working?story.hands.progress:0;
  const tied=story.facts.ribbonOwner==='bell';
  return <group name="afternoon-low-bell-rack">
    <mesh geometry={wood}><meshStandardMaterial color="#977254" /></mesh>
    <mesh position={[0,1.16,-.2]}><boxGeometry args={[.78,.08,.08]} /><meshStandardMaterial color="#ba946a" /></mesh>
    <mesh position={[0,1.07,-.2]}><cylinderGeometry args={[.055,.13,.15,12]} /><meshStandardMaterial color="#c7a568" /></mesh>
    <mesh position={[0,.96,-.2]}><sphereGeometry args={[.027,8,6]} /><meshStandardMaterial color="#655640" /></mesh>
    {working&&!tied&&<group name="afternoon-ribbon-threading">
      <AfternoonStrokeLines name="afternoon-bell-thread-strokes" strokes={[
        {start:new Vector3(0,1.02,-.23),end:new Vector3(0,1.04,-.18),visible:true},
        {start:new Vector3(0,1.04,-.18),end:new Vector3(.05,1.02,.23),visible:true},
        {start:new Vector3(-.04,.94,.19),end:new Vector3(0,1.04,-.18),visible:true},
        {start:new Vector3(0,1.04,-.18),end:new Vector3(.1*(1-t),1.02,-.14),visible:true},
      ]} color="#bf5d57" lineWidth={4} />
      {t>.5&&<group position={[0,1.04,-.15]} scale={(t-.5)*.7}><AfternoonAsset id="afternoon-ribbon" fallback={null} /></group>}
    </group>}
    {tied&&<group name="afternoon-bell-ribbon" position={[0,1.04,-.15]} scale={.35}><AfternoonAsset id="afternoon-ribbon" fallback={null} /></group>}
  </group>;
}
