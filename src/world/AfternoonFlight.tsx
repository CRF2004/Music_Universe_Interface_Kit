import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Group, Mesh, Vector3 } from 'three';
import { breeze, kiteDraft } from '../project/afternoonBreeze';
import { afternoonFrame } from '../project/afternoonWhitebox';
import { useAfternoonStoryStore } from '../state/useAfternoonStoryStore';
import { useWorldStore } from '../state/useWorldStore';
import { useAudioPlayerStore } from '../music/player/useAudioPlayerStore';
import { blocksWorldInteractionKey } from '../interaction/interactionInput';
import AfternoonFoldableKite from './AfternoonFoldableKite';
import { afternoonFlyingGripName } from './afternoonModelContract';

const up=new Vector3(0,1,0);
export default function AfternoonFlight(){
  const root=useRef<Group>(null),kite=useRef<Group>(null),shadow=useRef<Mesh>(null);
  const cords=useRef<(Mesh|null)[]>([]);
  const keys=useRef(new Set<string>()),line=useRef(.36),last=useRef(new Vector3());
  const speed=useRef(0);
  useEffect(()=>{
    const clear=()=>keys.current.clear();
    const press=(e:KeyboardEvent)=>{
      if(!['KeyZ','KeyX'].includes(e.code)||blocksWorldInteractionKey(e.target instanceof HTMLElement?e.target:null))return;
      keys.current.add(e.code);
    };
    const release=(e:KeyboardEvent)=>keys.current.delete(e.code);
    window.addEventListener('keydown',press);
    window.addEventListener('keyup',release);
    window.addEventListener('blur',clear);
    return ()=>{window.removeEventListener('keydown',press);window.removeEventListener('keyup',release);window.removeEventListener('blur',clear);};
  },[]);
  useFrame(({scene},dt)=>{
    const group=root.current,wing=kite.current;
    const world=useWorldStore.getState(),audio=useAudioPlayerStore.getState();
    const player=scene.getObjectByName('player');
    if(!group||!wing||!player||!shadow.current)return;
    if(world.isPaused||world.helpOpen||document.hidden){keys.current.clear();return;}
    const point=player.getWorldPosition(new Vector3());
    const degrees=Math.atan2(-point.z,point.y+60)*180/Math.PI;
    const frame=afternoonFrame(degrees,60*Math.asin(Math.max(-1,Math.min(1,point.x/61))));
    group.position.copy(frame.position);
    group.quaternion.copy(frame.quaternion);
    const step=Math.min(.05,dt);
    speed.current+=(Math.min(1,last.current.distanceTo(point)/Math.max(.01,dt*6))-speed.current)*(1-Math.exp(-4*step));
    last.current.copy(point);
    const today=!!useAfternoonStoryStore.getState().story.echoes.open;
    group.visible=!today;
    if(today){keys.current.clear();return;}
    const input=Number(keys.current.has('KeyX'))-Number(keys.current.has('KeyZ'));
    line.current=Math.max(0,Math.min(1,line.current+input*step*.35));
    const calm=world.reducedEffects;
    const wind=calm?.5:breeze(audio.currentTime,audio.playing);
    const draft=kiteDraft(calm?0:audio.currentTime,wind,line.current,calm?0:speed.current);
    wing.position.lerp(new Vector3(draft.x,draft.y,draft.z),1-Math.exp(-4*step));
    wing.rotation.x+=(draft.pitch-wing.rotation.x)*(1-Math.exp(-6*step));
    wing.rotation.z+=(draft.roll-wing.rotation.z)*(1-Math.exp(-6*step));
    shadow.current.position.set(wing.position.x,.065-(wing.position.x**2+wing.position.z**2)/120,wing.position.z);
    const grip=scene.getObjectByName(afternoonFlyingGripName);
    const start=grip?group.worldToLocal(grip.getWorldPosition(new Vector3())):new Vector3(0,1,0);
    const end=wing.position;
    cords.current.forEach((cord,i)=>{
      if(!cord)return;
      const at=(t:number)=>start.clone().lerp(end,t).addScaledVector(up,-t*(1-t)*(1.5-wind));
      const a=at(i/8),b=at((i+1)/8);
      cord.position.copy(a).lerp(b,.5);
      cord.scale.y=a.distanceTo(b);
      cord.quaternion.setFromUnitVectors(up,b.sub(a).normalize());
    });
  });
  return <group ref={root} name="kite-run">
    <group ref={kite} position={[0,6.65,0]} scale={.92}><AfternoonFoldableKite/></group>
    <mesh ref={shadow} rotation={[-Math.PI/2,0,.72]} scale={[1,.7,1]}>
      <circleGeometry args={[.88,4]}/><meshBasicMaterial color="#473629" transparent opacity={.23} depthWrite={false}/>
    </mesh>
    {Array.from({length:8},(_,i)=><mesh key={i} ref={el=>{cords.current[i]=el;}}>
      <cylinderGeometry args={[.011,.011,1,5]}/><meshBasicMaterial color="#ffedbe"/>
    </mesh>)}
  </group>;
}
