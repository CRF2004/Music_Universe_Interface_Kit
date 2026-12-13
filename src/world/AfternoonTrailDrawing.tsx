import AfternoonStrokeLines from './AfternoonStrokeLines';
import { useAfternoonStoryStore } from '../state/useAfternoonStoryStore';
import { afternoonTrailPose } from '../project/afternoonTrail';
import { afternoonFrame } from '../project/afternoonWhitebox';
import { AfternoonChalk } from './AfternoonDepartureWorld';

export default function AfternoonTrailDrawing(){
  const story=useAfternoonStoryStore(s=>s.story),working=story.node==='promise-action'&&story.facts.promiseChoice==='newTrail'&&story.hands.mode!=='idle';
  if(!working&&story.facts.promise!=='newTrail')return null;
  const frame=afternoonFrame(0,-2.4),pose=afternoonTrailPose(working?story.hands.progress:1);
  return <group position={frame.position} quaternion={frame.quaternion} name="afternoon-new-trail">
    <AfternoonStrokeLines name="afternoon-new-trail-strokes" strokes={pose.strokes} color="#7095a4" lineWidth={4} />
    {working&&<group name={pose.receiver?'afternoon-chalk-received-by-xiaoman':'afternoon-chalk-offered-by-player'} position={pose.tip}><group position={[0,.085,0]} rotation={[0,0,-Math.PI/2]}><AfternoonChalk /></group></group>}
  </group>;
}
