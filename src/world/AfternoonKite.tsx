import { Line } from '@react-three/drei';
import { useAfternoonStoryStore } from '../state/useAfternoonStoryStore';
import AfternoonAsset from './AfternoonAsset';
import AfternoonFoldableKite from './AfternoonFoldableKite';
import { AFTERNOON_KITE_SCALE, afternoonKitePose, afternoonKiteStage, kiteFork, lineGrip } from '../project/afternoonChoreography';
import { Vector3 } from 'three';
import { useMemo } from 'react';

export default function AfternoonKite() {
  const story = useAfternoonStoryStore(state => state.story), h = story.hands, f = story.facts;
  const loosen = h.kind === 'untangle' ? h.progress : f.kiteUntangled ? 1 : 0;
  const flight = h.kind === 'fly' ? h.progress : f.kiteFate === 'tethered' ? 1 : 0;
  const packing = h.kind === 'pack' ? h.progress : f.kiteFate === 'packed' ? 1 : 0;
  const pose=afternoonKitePose(story),stage=afternoonKiteStage(story);
  const contacts=Object.values(stage?.actors??{}).flatMap(actor=>Object.values(actor.hands));
  const spool=contacts.find(contact=>contact.prop==='spool');
  const spoolPosition=spool&&stage?spool.target.clone().sub(stage.frame.position).applyQuaternion(stage.frame.quaternion.clone().invert()):new Vector3(0,.52,0);
  const wind = h.kind === 'fly' ? Math.min(1, h.windWait / 3.2) : flight;
  const visible = f.kiteFate !== 'packed';
  // Drei rebuilds geometry (and disposes its material) when points identity
  // changes. Creek frames must not invalidate the distant, stationary string.
  const stringPoints=useMemo<[number,number,number][]>(()=>[
    [pose.center.x,pose.center.y,pose.center.z],
    ...(loosen<1 ? [kiteFork,lineGrip] : [[flight*.12,pose.center.y*.65,.15] satisfies [number,number,number]]),
    [spoolPosition.x,spoolPosition.y,spoolPosition.z],
  ],[pose.center.x,pose.center.y,pose.center.z,loosen,flight,spoolPosition.x,spoolPosition.y,spoolPosition.z]);
  return <group name="afternoon-kite-rig">
    <group name="afternoon-kite-sky" visible={visible} position={pose.center} quaternion={pose.rotation} scale={AFTERNOON_KITE_SCALE}>
      <AfternoonFoldableKite fold={packing} tailAngle={pose.tailAngle} />
    </group>
    {f.ribbonOwner==='kite'&&visible&&<group name="afternoon-borrowed-ribbon" position={[pose.center.x,pose.center.y-1.25*AFTERNOON_KITE_SCALE+(h.kind==='ribbon'?h.progress*.14:0),pose.center.z]} rotation={[0,Math.PI/2,wind*.3]} scale={.7}><AfternoonAsset id="afternoon-ribbon" fallback={null} /></group>}
    {visible && <Line name="afternoon-kite-string" raycast={() => undefined} points={stringPoints} color="#c9b88f" lineWidth={1.2} />}
    <group name={spool?'afternoon-spool-in-hand':'afternoon-spool-at-post'} position={spool?spoolPosition:new Vector3()}><group position={[0,spool?-.52*.65:0,0]} scale={spool ? .65 : 1}><AfternoonAsset id="afternoon-spool" fallback={null} /></group></group>
    <group name="afternoon-kite-post"><mesh position={[0,.25,.3]}><cylinderGeometry args={[.085,.11,.5,9]} /><meshStandardMaterial color="#a3835b" /></mesh></group>
  </group>;
}
