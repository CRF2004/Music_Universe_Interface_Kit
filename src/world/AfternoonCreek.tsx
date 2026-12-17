import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { breeze } from '../project/afternoonBreeze';
import { useAudioPlayerStore } from '../music/player/useAudioPlayerStore';
import { Group } from 'three';
import { useAfternoonStoryStore } from '../state/useAfternoonStoryStore';
import { useWorldStore } from '../state/useWorldStore';
import { creekBridges, creekFlowing, creekStage } from '../project/afternoonCreek';
import { blocksWorldInteractionKey } from '../interaction/interactionInput';
import AfternoonAsset from './AfternoonAsset';
import AfternoonCreekMechanism from './AfternoonCreekMechanism';
import { creekGrip } from '../project/afternoonChoreography';

export default function AfternoonCreek() {
  const keys = useRef(new Set<string>()), boat = useRef<Group>(null), left = useRef<Group>(null), right = useRef<Group>(null);
  const wake=useRef<Group>(null);
  const mode=useAfternoonStoryStore(state=>state.story.creek.mode);
  const playerHelm=useAfternoonStoryStore(state=>state.story.facts.boatRole==='playerHelm');
  const paddle=useRef<Group>(null);
  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      if (useAfternoonStoryStore.getState().story.creek.mode !== 'playing' || blocksWorldInteractionKey(event.target instanceof HTMLElement ? event.target : null)) return;
      if (['KeyA', 'KeyD', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) { event.preventDefault(); keys.current.add(event.code); }
      if (event.code === 'Escape') { event.preventDefault(); useAfternoonStoryStore.getState().pauseCreek(); }
    };
    const up = (event: KeyboardEvent) => keys.current.delete(event.code);
    const pause = () => { keys.current.clear(); useAfternoonStoryStore.getState().pauseCreek(); };
    const visibility = () => { if (document.hidden) pause(); };
    window.addEventListener('keydown', down); window.addEventListener('keyup', up);
    window.addEventListener('blur', pause); document.addEventListener('visibilitychange', visibility);
    return () => { keys.current.clear(); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', pause); document.removeEventListener('visibilitychange', visibility); };
  }, []);
  useEffect(() => { keys.current.clear(); if (mode === 'playing') document.exitPointerLock?.(); }, [mode]);
  useFrame((_, delta) => {
    const state = useAfternoonStoryStore.getState(), world = useWorldStore.getState();
    const audio=useAudioPlayerStore.getState();
    const strength=breeze(audio.currentTime,audio.playing);
    if (world.helpOpen || world.isPaused) { keys.current.clear(); state.pauseCreek(); }
    else {
      const k = keys.current;
      state.creekInput(Number(k.has('KeyD') || k.has('ArrowRight')) - Number(k.has('KeyA') || k.has('ArrowLeft')), k.has('Space'), delta,strength);
    }
    const s = useAfternoonStoryStore.getState().story, c = s.creek;
    if(paddle.current)paddle.current.position.copy(creekGrip(s));
    if (boat.current) {
      boat.current.rotation.z=0;
      boat.current.visible = c.mode !== 'idle';
      boat.current.position.set(c.lateral, .42, -4.15 + c.distance);
      boat.current.rotation.y = c.lateral * -.22;
    }
    const flowing = s.facts.boatRole !== 'unset' && creekFlowing(c, s.facts.boatRole);
    if(wake.current){
      wake.current.visible=flowing && !world.reducedEffects;
      wake.current.position.set(c.lateral,.375,-4.15+c.distance);
      wake.current.children.forEach((ring,i)=>{
        const phase=(c.flowTravel*1.6+i/3)%1;
        ring.scale.setScalar(.1+phase*(.4+strength*.22));
        ring.position.z=-phase*.48;
      });
      if(boat.current && wake.current.visible)boat.current.rotation.z=(strength-.5)*.16;
    }
    for (const [group, stage] of [[left.current, 0], [right.current, 1]] as const) {
      if (group) group.position.y = flowing && creekStage(c) === stage && (s.facts.boatRole === 'playerHelm' || c.gate === (stage === 0 ? -1 : 1)) ? .45 : 0;
    }
  });
  return <group name="afternoon-creek-play">
    <AfternoonCreekMechanism />
    {mode==='playing' && (playerHelm ? [-3,1].map(z=>
      <group key={z} position={[1.44,0,z+.21]}>
        <mesh position={[0,.34,0]}><cylinderGeometry args={[.035,.055,.68,8]}/><meshStandardMaterial color="#966442"/></mesh>
        <mesh position={[0,.72,0]}><boxGeometry args={[.09,.08,.29]}/><meshStandardMaterial color="#cc8456"/></mesh>
      </group>) :
      <group ref={paddle} rotation={[0,0,-1.16]}>
        <group position={[0,-1.08,0]}><AfternoonAsset id="afternoon-paddle" fallback={null}/></group>
      </group>)}
    <group ref={wake}>{[0,1,2].map(i=><mesh key={i} rotation={[-Math.PI/2,0,0]}>
      <ringGeometry args={[.95,1,28]}/><meshBasicMaterial transparent opacity={.56} color="#fffce2" depthWrite={false}/>
    </mesh>)}</group>
    <group ref={boat} name="afternoon-paper-boat">
      <AfternoonAsset id="afternoon-paper-boat" fallback={null} />
    </group>
    {creekBridges.map((bridge, i) => <group key={i} position={[bridge.center, .32, bridge.distance - 4.15]}>
      {[-.4, .4].map(x => <mesh key={x} position={[x, .15, 0]}><cylinderGeometry args={[.065, .07, .45, 8]} /><meshStandardMaterial color={i ? '#b97960' : '#668d7a'} /></mesh>)}
      <mesh rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[.55, .55]} /><meshBasicMaterial color="#fff3ca" transparent opacity={.38} /></mesh>
    </group>)}
    {[{ x: -1.5, z: -3, ref: left }, { x: 1.5, z: 1, ref: right }].map(({ x, z, ref }, i) => <group key={i} position={[x, 0, z]}><group ref={ref} name={`afternoon-water-gate-${i}`}><mesh position={[0, .55, 0]}><boxGeometry args={[.75, .5, .12]} /><meshStandardMaterial color="#b98e60" /></mesh></group></group>)}
    <group position={[-1.7, 0, 1]}><mesh position={[0, .65, 0]}><cylinderGeometry args={[.045, .045, 1.3, 8]} /><meshStandardMaterial color="#c7a568" /></mesh><mesh position={[0, 1.3, 0]}><boxGeometry args={[.45, .08, .12]} /><meshStandardMaterial color="#b97960" /></mesh><mesh position={[1.7, .12, 0]}><boxGeometry args={[3.4, .025, .025]} /><meshStandardMaterial color="#977254" /></mesh></group>
  </group>;
}
