import { useAfternoonStoryStore } from '../state/useAfternoonStoryStore';
import { afternoonMapPose } from '../project/afternoonChoreography';
import AfternoonHeldMap from './AfternoonHeldMap';
import { AfternoonChalk } from './AfternoonDepartureWorld';

export default function AfternoonPromiseDrawing(){
  const story=useAfternoonStoryStore(s=>s.story);
  if(story.facts.promiseChoice!=='cityMap')return null;
  const working=story.node==='promise-action'&&story.hands.mode!=='idle';
  const {frame,position,rotation,tip}=afternoonMapPose(story);
  return <group position={frame.position} quaternion={frame.quaternion} name="afternoon-map-drawing-station">
    {working&&<group name={story.hands.progress>.7?'afternoon-map-in-handoff':'afternoon-map-on-drawing-table'} position={position} quaternion={rotation} scale={.7}><AfternoonHeldMap /></group>}
    <mesh position={[0,.745,1.4]}><boxGeometry args={[.78,.055,.55]} /><meshStandardMaterial color="#ba946a" /></mesh>
    {[-.27,.27].map(x=><mesh key={x} position={[x,.37,1.4]}><boxGeometry args={[.065,.74,.4]} /><meshStandardMaterial color="#977254" /></mesh>)}
    {working&&(story.hands.progress<=.7?<group name="afternoon-chalk-drawing-tip" position={tip}><group position={[0,.085,0]} rotation={[0,0,-Math.PI/2]}><AfternoonChalk /></group></group>:<group name="afternoon-chalk-set-down" position={[.28,.81,1.4]}><AfternoonChalk /></group>)}
  </group>;
}
