import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Group, Object3D, Vector3 } from 'three';
import { canDiscoverDeparture, departureAction, departureTargets, departureWheelPose, departureWindNote } from '../project/afternoonDeparture';
import { afternoonFrame } from '../project/afternoonWhitebox';
import { storyCanAct } from '../project/afternoonStory';
import { useAfternoonStoryStore } from '../state/useAfternoonStoryStore';
import { useWorldStore } from '../state/useWorldStore';
import AfternoonAsset from './AfternoonAsset';
import { afternoonWindWheelModel } from './afternoonModelContract';

export function AfternoonWindWheel() {
  const rotor = useRef<Object3D | null>(null), base = useRef<Group>(null), streamer = useRef<Group>(null);
  const ready = useCallback((instance: Group) => { rotor.current = instance.getObjectByName(afternoonWindWheelModel.rotor) ?? null; }, []);
  useFrame(() => {
    const pose = departureWheelPose(useAfternoonStoryStore.getState().story.departure);
    if (base.current) base.current.rotation.y = pose.bearing;
    if (rotor.current) rotor.current.rotation.z = pose.rotor * (useWorldStore.getState().reducedEffects ? .2 : 1);
    if (streamer.current) streamer.current.rotation.z = pose.streamer;
  });
  return <group ref={base} name="afternoon-paper-windwheel">
    <AfternoonAsset id={afternoonWindWheelModel.id} fallback={null} onReady={ready} />
    <group ref={streamer} position={[0, 1.18, -.03]}><mesh position={[0, -.17, 0]}><planeGeometry args={[.055, .35]} /><meshStandardMaterial color="#d8b972" side={2} /></mesh></group>
  </group>;
}

export function AfternoonChalk() {
  return <mesh name="afternoon-blue-chalk" rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[.018, .018, .17, 7]} /><meshStandardMaterial color="#7095a4" /></mesh>;
}

const wheelHome = afternoonFrame(departureTargets['take-wheel'].angle, departureTargets['take-wheel'].lateral), wheelGarden = afternoonFrame(departureTargets['plant-wheel'].angle, departureTargets['plant-wheel'].lateral), luggage = afternoonFrame(0, -3.4), creek = afternoonFrame(140, 1.5), drawingTable = afternoonFrame(0, -2.4);
export default function AfternoonDepartureWorld() {
  const { story, discoveryNear } = useAfternoonStoryStore();
  const [nearGarden, setNearGarden] = useState(false);
  const point = useRef(new Vector3()), focused = useRef(true);
  useEffect(() => {
    const blur = () => { focused.current = false; useAfternoonStoryStore.getState().setDiscoveryNear(null); };
    const focus = () => { focused.current = true; };
    window.addEventListener('blur', blur); window.addEventListener('focus', focus);
    return () => { window.removeEventListener('blur', blur); window.removeEventListener('focus', focus); };
  }, []);
  useFrame(({ scene }, dt) => {
    const state = useAfternoonStoryStore.getState(), world = useWorldStore.getState(), player = scene.getObjectByName('player');
    const action = departureAction(state.story.departure);
    if (player) {
      player.getWorldPosition(point.current);
      const near = point.current.distanceTo(wheelGarden.position) < 7;
      if (near !== nearGarden) setNearGarden(near);
    }
    if (!player || !action || !focused.current || document.hidden || world.helpOpen || world.isPaused || !canDiscoverDeparture(state.story, state.dialogueOpen) || state.inReach && storyCanAct(state.story)) { state.setDiscoveryNear(null); return; }
    player.getWorldPosition(point.current);
    const anchor = action === 'take-wheel' ? wheelHome : wheelGarden;
    const nearby = point.current.distanceTo(anchor.position) < 2.7;
    state.setDiscoveryNear(nearby ? action : null);
    if (nearby) state.windInput(dt);
  });
  const wheel = story.departure.wheel;
  const target = discoveryNear ? departureTargets[discoveryNear] : null;
  return <group name="afternoon-departure-props">
    {story.facts.mapOwner === 'luggage' && <group position={luggage.position} quaternion={luggage.quaternion}><group name="afternoon-map-at-luggage" position={[0,.65,0]}>
      <AfternoonAsset id="afternoon-map" fallback={null} /><group position={[.29,.045,-.15]}><AfternoonChalk /></group>
    </group></group>}
    {story.facts.mapOwner === 'clip' && <group position={creek.position} quaternion={creek.quaternion}><group name="afternoon-map-on-clip" position={[0,.8,-3]} rotation={[.4,0,0]} scale={.8}>
      <mesh position={[0,-.025,0]}><boxGeometry args={[.92,.035,.66]} /><meshStandardMaterial color="#977254" /></mesh>
      <AfternoonAsset id="afternoon-map" fallback={null} />
      <mesh position={[0,.04,-.29]}><boxGeometry args={[.2,.035,.05]} /><meshStandardMaterial color="#c7a568" /></mesh>
    </group></group>}
    {story.facts.chalkOwner === 'table' && <group position={drawingTable.position} quaternion={drawingTable.quaternion}><group position={[.28,.81,1.4]}><AfternoonChalk /></group></group>}
    {wheel === 'home' && <group position={wheelHome.position} quaternion={wheelHome.quaternion} name="afternoon-windwheel-at-home">
      <mesh position={[0,.16,0]}><cylinderGeometry args={[.22,.16,.32,10]} /><meshStandardMaterial color="#cc7f68" /></mesh>
      <AfternoonWindWheel />
    </group>}
    <group position={wheelGarden.position} quaternion={wheelGarden.quaternion}>
      <mesh position={[.7,.24,-.5]}><cylinderGeometry args={[.16,.22,.12,10]} /><meshStandardMaterial color="#977254" /></mesh>
      {wheel === 'garden' && <group name="afternoon-windwheel-in-garden" position={[.7,.18,-.5]}><AfternoonWindWheel /></group>}
      {story.departure.wind === 'read' && <group name="afternoon-wind-route-arrow" position={[0,.035,-1.1]}>
        <mesh rotation={[-Math.PI/2,0,0]}><planeGeometry args={[.045,1.2]} /><meshStandardMaterial color="#f3dfb1" /></mesh>
        {[-1,1].map(side=><mesh key={side} position={[side*.14,0,-.48]} rotation={[-Math.PI/2,0,side*.65]}><planeGeometry args={[.04,.4]} /><meshStandardMaterial color="#f3dfb1" /></mesh>)}
      </group>}
      {story.active && nearGarden && story.departure.wind === 'read' && <Html position={[.7,2.25,-.5]} center style={{pointerEvents:'none'}}><p className="afternoon-wind-note" role="status">{departureWindNote}</p></Html>}
    </group>
    {target && <group position={(discoveryNear === 'take-wheel' ? wheelHome : wheelGarden).position} quaternion={(discoveryNear === 'take-wheel' ? wheelHome : wheelGarden).quaternion}>
      <Html position={[0,1.85,0]} center><div className="afternoon-world-prompt" onPointerDown={e=>e.stopPropagation()}>
        <button onClick={()=>useAfternoonStoryStore.getState().discover()}><kbd>E</kbd><span>{target.label}</span></button>
        {story.departure.wind === 'waiting' && <span className="afternoon-wind-wait" role="status">叶片慢慢抬起来了……<progress aria-label="等一阵风" value={story.departure.windSeconds} max={2.4} /></span>}
      </div></Html>
    </group>}
  </group>;
}
