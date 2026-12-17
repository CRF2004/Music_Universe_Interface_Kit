import AfternoonFlight from './AfternoonFlight';
import { companionBeat } from '../project/afternoonBreeze';
import AfternoonHouse from './AfternoonHouse';
import PresentDayObjects, { AutumnRoad } from './PresentDayObjects';
import { presentDay } from '../project/afternoonEchoes';
import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useRef, useState, type ReactNode } from 'react';
import { Group, Vector3 } from 'three';
import { afternoonFrame, afternoonStops, advanceAfternoonRoute } from '../project/afternoonWhitebox';
import { useAudioPlayerStore } from '../music/player/useAudioPlayerStore';
import { useInteractionStore } from '../state/useInteractionStore';
import { useWorldStore } from '../state/useWorldStore';
import { useAfternoonStoryStore } from '../state/useAfternoonStoryStore';
import { afternoonStoryCard, afternoonStoryLocation, afternoonStoryPresentation, afternoonStoryTarget } from '../project/afternoonStory';
import AfternoonAsset from './AfternoonAsset';
import AfternoonCreek from './AfternoonCreek';
import AfternoonCharacter from './AfternoonCharacter';
import AfternoonHandController from './AfternoonHandController';
import AfternoonKite from './AfternoonKite';
import AfternoonHomeKite from './AfternoonHomeKite';
import AfternoonGarden from './AfternoonGarden';
import AfternoonDepartureWorld from './AfternoonDepartureWorld';
import AfternoonBell from './AfternoonBell';
import AfternoonPromiseDrawing from './AfternoonPromiseDrawing';
import AfternoonTrailDrawing from './AfternoonTrailDrawing';
import { approachCompanionAngle, companionReady, creekCompanionExit, stepCompanionRoute } from '../project/afternoonCompanionRoute';
import { afternoonSeat } from '../project/afternoonStaging';
import { afternoonCooperationStage, kiteTreeOrigin, AFTERNOON_KITE_SCALE } from '../project/afternoonChoreography';
import AfternoonCooperationController from './AfternoonCooperationController';
import { creekStage } from '../project/afternoonCreek';
import { CuboidCollider, RigidBody } from '@react-three/rapier';

function Anchor({ angle, lateral = 0, children }: { angle: number; lateral?: number; children: ReactNode }) {
  const frame = afternoonFrame(angle, lateral);
  return <group position={frame.position} quaternion={frame.quaternion}>{children}</group>;
}

function Companion({ child = false, storyMode = false }: { child?: boolean; storyMode?: boolean }) {
  const root = useRef<Group>(null), arm = useRef<Group>(null), otherArm = useRef<Group>(null);
  const [near, setNear] = useState(false);
  const reduced = useWorldStore(state => state.reducedEffects);
  const flags = useInteractionStore(state => state.interactionFlags);
  const facts = useAfternoonStoryStore(state => state.story.facts);
  const storyActive = useAfternoonStoryStore(state => state.story.active);
  const target = useRef(new Vector3());
  const previous = useRef(new Vector3());
  const direction = useRef(new Vector3());
  useFrame(({ scene }, delta) => {
    const player = scene.getObjectByName('player');
    if (!player || !root.current) return;
    player.getWorldPosition(target.current);
    root.current.parent?.worldToLocal(target.current);
    const distance = target.current.distanceTo(root.current.position);
    const close = distance < 8 && (storyMode ? storyActive : useAudioPlayerStore.getState().started);
    if (close !== near) setNear(close);
    const parent=root.current.parent;
    const facing=target.current;
    if (child && storyMode && parent) {
      // Face the direction of travel in the local tangent plane.
      const travel=direction.current.copy(previous.current);
      parent.worldToLocal(travel).negate();
      parent.getWorldPosition(previous.current);
      if (travel.length()>.7*delta && travel.length()<1.5) facing.copy(travel);
    }
    const ending=storyMode && useAfternoonStoryStore.getState().story.node==='end';
    if (!ending && (close || child && storyMode)) {
      const yaw=Math.atan2(facing.x,facing.z), turn=yaw-root.current.rotation.y;
      root.current.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-10*Math.min(delta,.05)));
    }
    const phase = useAudioPlayerStore.getState().currentTime;
    const s = useAfternoonStoryStore.getState().story, creek = s.creek;
    if (storyMode && s.active && s.node === 'end') {
      const seat=afternoonSeat(child?'xiaoman':'grandfather');
      if(!child){const local=seat.position.clone();root.current.parent?.worldToLocal(local);root.current.position.lerp(local,1-Math.exp(-4*Math.min(delta,.05)));}
      const turn=seat.yaw-root.current.rotation.y;
      root.current.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*(reduced?1:1-Math.exp(-6*Math.min(delta,.05)));
      return;
    }
    if(!child && !afternoonCooperationStage(s)?.actors.grandfather && root.current.position.lengthSq()>.0001)root.current.position.lerp(new Vector3(),1-Math.exp(-5*Math.min(delta,.05)));
    const cooperating = child && storyMode && s.node === 'boat-second';
    if (cooperating) root.current.rotation.y = -Math.PI / 2;
    if (child && s.hands.mode !== 'idle') root.current.rotation.y = Math.PI/2;
    const actor=afternoonCooperationStage(s)?.actors[child?'xiaoman':'grandfather'];
    if(actor){
      if(!child){const local=actor.position.clone();root.current.parent?.worldToLocal(local);root.current.position.lerp(local,1-Math.exp(-5*Math.min(delta,.05)));}
      root.current.rotation.y=actor.yaw;
    }
    const working = cooperating ? (creek.mode === 'playing' && !reduced ? -.9 - Math.sin(creek.distance * 5) * .3 : -.5) : close ? -.9 + (reduced ? 0 : Math.sin(phase * 3) * .18) : -.15;
    if (arm.current) arm.current.rotation.z = working;
    if (otherArm.current) otherArm.current.rotation.x = cooperating ? -.8 : ['untangle', 'kite-ready', 'kite-action', 'bell'].includes(s.node) && child ? -1.1 : -.1;
  });
  const returning = Number(flags['afternoon.route.next'] ?? 0) >= 5;
  const line = child ? '一起送它过去？' : returning ? '回来啦，点心还温着。' : '绕一圈，回来吃点心。';
  return <group ref={root} scale={child ? .8 : 1} name={child ? 'afternoon-child' : 'afternoon-keeper'}>
    {storyMode && <AfternoonCharacter kind={child ? 'xiaoman' : 'grandfather'} />}
    <group visible={!storyMode}>
    <mesh position={[0, .9, 0]}><cylinderGeometry args={[.32, .46, 1, 7]} /><meshStandardMaterial color={child ? '#d8ae78' : '#709c8a'} /></mesh>
    <mesh position={[0, 1.7, 0]}><sphereGeometry args={[.3, 12, 8]} /><meshStandardMaterial color="#edcfac" /></mesh>
    <mesh position={[0, 1.93, 0]}><cylinderGeometry args={[.3, .43, .16, 10]} /><meshStandardMaterial color={child ? '#b4755f' : '#dac59a'} /></mesh>
    {[-.12, .12].map(x => <mesh key={x} position={[x, 1.73, .273]}><sphereGeometry args={[.025, 6, 6]} /><meshBasicMaterial color="#443b35" /></mesh>)}
    <group ref={arm} position={[.35, 1.25, 0]}><mesh position={[0, -.25, 0]}><capsuleGeometry args={[.09, .35, 3, 6]} /><meshStandardMaterial color="#edcfac" /></mesh></group>
    <group ref={otherArm} position={[-.35, 1.25, 0]}><mesh position={[0, -.25, 0]}><capsuleGeometry args={[.09, .35, 3, 6]} /><meshStandardMaterial color="#edcfac" /></mesh></group>
    </group>
    {child && (!storyMode || facts.boatStep === 0) && <group position={[0, .9, .4]} scale={.65}><AfternoonAsset id="afternoon-paper-boat" fallback={null} /></group>}
    {near && !storyMode && <Html position={[0, 2.6, 0]} center style={{ pointerEvents: 'none', whiteSpace: 'nowrap' }}><span style={{ background: '#fff5e5', color: '#433e36', padding: '8px 12px', borderRadius: 12 }}>{line}</span></Html>}
  </group>;
}

function WalkingCompanion() {
  const group = useRef<Group>(null);
  const placed = useRef(false);
  const [call,setCall]=useState('');
  const quiet=useRef(0);
  const wait=useRef(0),lastPlayer=useRef(new Vector3());
  const angle = useRef(140);
  const point = useRef(new Vector3());
  const exitRoute=useRef<readonly Vector3[]>([]),wasShared=useRef(false),workedAtCreek=useRef(false);
  useFrame(({ scene }, delta) => {
    const story = useAfternoonStoryStore.getState().story;
    const player = scene.getObjectByName('player');
    if (!group.current || !player) return;
    const world=useWorldStore.getState();
    if (world.isPaused || world.helpOpen || document.hidden) return;
    if(!story.active||!story.facts.boatShared){if(call)setCall('');quiet.current=0;exitRoute.current=[];wasShared.current=false;if(story.node!=='boat-second')workedAtCreek.current=false;}
    if(story.node==='boat-second')workedAtCreek.current=true;
    if(story.active&&story.facts.boatShared&&!wasShared.current){if(workedAtCreek.current)exitRoute.current=creekCompanionExit(group.current.position);wasShared.current=true;}
    if(exitRoute.current.length){
      const next=stepCompanionRoute(group.current.position,exitRoute.current,delta,5.5);
      group.current.position.copy(next.position);exitRoute.current=next.targets;
      group.current.userData.creekExitRemaining=next.targets.length;
      return;
    }
    group.current.userData.creekExitRemaining=0;
    player.getWorldPosition(point.current);
    const degrees = (Math.atan2(-point.current.z, point.current.y + 60) * 180 / Math.PI + 360) % 360;
    const {flying,dialogueOpen}=useAfternoonStoryStore.getState();
    const roaming=story.active && story.facts.boatShared && !dialogueOpen && !story.echoes.open &&
      story.hands.mode==='idle' && ['backside','ridge','homeward'].includes(story.node) && !story.location;
    const direction=point.current.clone().sub(lastPlayer.current);
    wait.current=roaming && direction.length()<delta*.25?wait.current+Math.min(delta,.1):0;
    lastPlayer.current.copy(point.current);
    const back=direction.dot(new Vector3(0,0,1).applyQuaternion(group.current.quaternion))>delta;
    const beat=companionBeat(wait.current,point.current.distanceTo(group.current.position),back);
    quiet.current=Math.max(0,quiet.current-delta);
    if(!roaming||flying||quiet.current<6){
      if(call)setCall('');
    }
    if(roaming && !flying && quiet.current===0){
      const words=beat==='catch'?'等我一下！':back?'这边呀，沿着小路走！':
        wait.current>5.2 && wait.current<5.5 && story.facts.kiteFate!=='packed'?'你看，蚂蚁搬家呢。':'';
      if(words){setCall(words);quiet.current=9;}
    }
    const lead=roaming && beat!=='catch' && beat!=='follow'?2.3:0;
    if (!story.active || !story.facts.boatShared) angle.current = 140;
    else if (story.node!=='boat-done') angle.current = approachCompanionAngle(angle.current,degrees+(flying?4.3:lead),delta);
    const working = story.node === 'boat-second';
    const handWork = story.hands.mode !== 'idle';
    const actor=afternoonCooperationStage(story)?.actors.xiaoman;
    const lateral = flying ? point.current.x+2.2+Math.sin(useAudioPlayerStore.getState().currentTime*1.28) : story.facts.boatShared ? Math.max(-2.6,Math.min(1.8,point.current.x-1.75)) : -2.6;
    const frame = story.node==='end'?afternoonSeat('xiaoman'):actor??(working ? afternoonFrame(140, story.facts.boatRole === 'playerHelm' ? 4.7 : 4.65) : story.node === 'boat-done' ? afternoonFrame(138, 1) : handWork ? afternoonFrame(['bell','promise-action'].includes(story.node) ? 358.5 : 210, ['bell','promise-action'].includes(story.node) ? -2.8 : -3.2) : afternoonFrame(angle.current, lateral));
    if (working) frame.position.add(new Vector3(0, 0, story.facts.boatRole === 'playerHelm' ? (creekStage(story.creek) === 0 ? -3 : 1) : -4.15 + story.creek.distance).applyQuaternion(frame.quaternion));
    if (!placed.current || !story.active) { group.current.position.copy(frame.position); group.current.quaternion.copy(frame.quaternion); placed.current = true; }
    else {
      const following=story.facts.boatShared && !actor && !handWork && story.node!=='boat-done' && story.node!=='end';
      const weight=1-Math.exp(-(following?14:5)*Math.min(delta,.09));
      const distance=group.current.position.distanceTo(frame.position);
      const fraction=Math.min(weight,Math.min(delta,.09)*(following?11:5.5)/Math.max(.001,distance));
      group.current.position.lerp(frame.position,fraction);
      group.current.quaternion.slerp(frame.quaternion,fraction);
    }
  });
  return <group ref={group} name="afternoon-walking-companion"><Companion child storyMode />
    {call && <Html position={[0,1.65,0]} center style={{pointerEvents:'none'}}><span className="companion-call">{call}</span></Html>}
  </group>;
}

function StoryWorldPrompt() {
  const { story, inReach, dialogueOpen, setDialogueOpen, choose } = useAfternoonStoryStore();
  const presentation = afternoonStoryPresentation(story);
  const target = afternoonStoryTarget(story);
  const card = afternoonStoryCard(story);
  const flying=useAfternoonStoryStore(s=>s.flying);
  if (flying || !story.active || story.echoes.open || !inReach || dialogueOpen || presentation.mode === 'end' || story.creek.mode === 'playing' || story.hands.mode !== 'idle') return null;
  const interact = () => {
    if (story.creek.mode === 'paused') { useAfternoonStoryStore.getState().resumeCreek(); return; }
    if (presentation.mode === 'talk') { document.exitPointerLock?.(); setDialogueOpen(true); }
    else if (card.options[0]) choose(card.options[0].id);
  };
  return <Anchor angle={target.angle} lateral={target.lateral}><Html position={[0, presentation.mode === 'talk' ? 2.8 : 1.9, 0]} center style={{ pointerEvents: 'auto' }}><div className="afternoon-world-prompt" onPointerDown={event => event.stopPropagation()}>
    <button aria-label={story.creek.mode === 'paused' ? '继续送纸船' : presentation.prompt} onClick={interact}><kbd>E</kbd><span>{story.creek.mode === 'paused' ? '继续送纸船' : presentation.prompt}</span></button>
    {presentation.mode === 'action' && card.options.length > 1 && <button className="afternoon-reconsider" onClick={() => choose(card.options[1].id)}>重新考虑</button>}
  </div></Html></Anchor>;
}

const receptionPoints=[afternoonFrame(0,-2,1),afternoonFrame(140,3.05,1),afternoonFrame(210,-2,1)].map(p=>p.position);

export default function AfternoonWhitebox() {
  const storyMode = usesAfternoonStory(window.location.search);
  const now=useAfternoonStoryStore(s=>presentDay(s.story)) && storyMode;

  const node=useAfternoonStoryStore(state=>state.story.node);
  const flying=useAfternoonStoryStore(s=>s.flying);
  const kiteFate=useAfternoonStoryStore(state=>state.story.facts.kiteFate);
  const progress = useRef(0);
  const playerPosition = useRef(new Vector3());
  const companionPosition = useRef(new Vector3());
  const routeProgress = useInteractionStore(state => Number(state.interactionFlags['afternoon.route.next'] ?? 0));
  useFrame(({ scene }) => {
    const audio = useAudioPlayerStore.getState();
    // The existing runtime reset clears session flags on restart/world replacement.
    progress.current = Number(useInteractionStore.getState().interactionFlags['afternoon.route.next'] ?? 0);
    if (storyMode ? !useAfternoonStoryStore.getState().story.active : !audio.started) return;
    const player = scene.getObjectByName('player');
    if (!player) return;
    player.getWorldPosition(playerPosition.current);
    if (storyMode) {
      useAfternoonStoryStore.getState().locate(afternoonStoryLocation(playerPosition.current.toArray()));
      const store = useAfternoonStoryStore.getState();
      if(store.story.echoes.open && !store.story.echoes.inspecting){
        const distance=Math.min(...receptionPoints.map(p=>p.distanceTo(playerPosition.current)));
        store.setSignal(Math.round(20*Math.max(0,1-distance/19)));
      }
      const target = afternoonStoryTarget(store.story);
      const nearby = afternoonFrame(target.angle,target.lateral).position.distanceTo(playerPosition.current)<5.2;
      const child = scene.getObjectByName('afternoon-walking-companion');
      const distance = child ? child.getWorldPosition(companionPosition.current).distanceTo(playerPosition.current) : Infinity;
      const waiting = nearby && !companionReady(store.story,distance,!!child?.userData.creekExitRemaining);
      store.setInReach(nearby && !waiting,waiting);
    }
    const next = advanceAfternoonRoute(progress.current, playerPosition.current.toArray());
    if (next !== progress.current) useInteractionStore.getState().setFlag('afternoon.route.next', next);
  });
  return <group name="afternoon-route-whitebox" userData={{ cameraOccluder: false }}>
    {storyMode && <StoryWorldPrompt />}
    {storyMode && flying && <AfternoonFlight/>}
    {storyMode && <AfternoonHandController />}
    {storyMode && <AfternoonCooperationController />}
    {storyMode && <group visible={!now}><AfternoonDepartureWorld /></group>}
    {storyMode && <group visible={!now}><AfternoonPromiseDrawing /></group>}
    {storyMode && <group visible={!now}><AfternoonTrailDrawing /></group>}
    <AfternoonAsset id="afternoon-meadow" fallback={null} />
    {!now && <AfternoonGarden />}
    {!storyMode && afternoonStops.map((stop, i) => <Anchor key={stop.id} angle={stop.angle}>
      <mesh position={[3, .15, 0]}><cylinderGeometry args={[2.2, 2.2, .3, 12]} /><meshStandardMaterial color={stop.color} /></mesh>
      <mesh position={[3, 1.5, 0]}><boxGeometry args={[.12, 2.7, .12]} /><meshStandardMaterial color="#9c8267" /></mesh>
      <mesh position={[3, 2.7, 0]}><boxGeometry args={[2.6, .7, .15]} /><meshStandardMaterial color={stop.color} /></mesh>
      <Html position={[3, 3.6, 0]} center distanceFactor={16} occlude style={{ pointerEvents: 'none', whiteSpace: 'nowrap', color: '#433e36', background: '#fff1d9', padding: 5 }}>{i + 1} · {stop.label}</Html>
    </Anchor>)}
    {storyMode ? <Anchor angle={0} lateral={-6}><group rotation={[0, -Math.PI / 2, 0]}><AfternoonHouse today={now} /><RigidBody type="fixed" colliders={false}><CuboidCollider args={[2.4, 1.6, 2.1]} position={[0, 1.7, 0]} /></RigidBody></group></Anchor> : <Anchor angle={0} lateral={-5}>
      <mesh position={[0, 2, 0]}><boxGeometry args={[5, 4, 4]} /><meshStandardMaterial color="#f0dec0" /></mesh>
      <mesh position={[0, 4.6, 0]} rotation={[0, Math.PI / 4, 0]}><coneGeometry args={[4.3, 2, 4]} /><meshStandardMaterial color="#729f91" /></mesh>
      <mesh position={[2.51, 1.1, 0]}><boxGeometry args={[.04, 2.2, 1]} /><meshStandardMaterial color="#bb8769" /></mesh>
    </Anchor>}
    {storyMode && <>
      <Anchor angle={30} lateral={-3}><AfternoonAsset id="afternoon-bench" fallback={null} /></Anchor>
      <Anchor angle={75} lateral={3.5}><AfternoonAsset id="afternoon-flower-bed" fallback={null} /></Anchor>
      <Anchor angle={210} lateral={-2}><group position={kiteTreeOrigin}><AfternoonAsset id="afternoon-kite-tree" fallback={null} /></group></Anchor>
      <group visible={!now}><Anchor angle={0} lateral={-3.4}><AfternoonAsset id="afternoon-luggage" fallback={null} /></Anchor></group>
    </>}
    {now && <><AutumnRoad/><PresentDayObjects site="home"/><PresentDayObjects site="stream"/><PresentDayObjects site="kite"/></>}
    <group visible={!now} name="summer-figures">
    <Anchor angle={2} lateral={-2.5}><Companion storyMode={storyMode} /></Anchor>
    {storyMode ? <WalkingCompanion /> : <Anchor angle={140} lateral={-2.6}><Companion child /></Anchor>}
    </group>
    <group visible={!now}>
    <Anchor angle={140} lateral={3}>{storyMode ? <AfternoonAsset id="afternoon-creek" fallback={<mesh position={[0, .12, 0]}><boxGeometry args={[2, .24, 10]} /><meshStandardMaterial color="#8bc4ce" /></mesh>} /> : <mesh position={[0, .12, 0]}><boxGeometry args={[2, .24, 10]} /><meshStandardMaterial color="#8bc4ce" /></mesh>}</Anchor>
    <Anchor angle={140} lateral={3}>{storyMode ? <AfternoonCreek /> : <mesh name="afternoon-paper-boat" position={[0, .4, -3]} rotation={[0, 0, Math.PI / 2]}><coneGeometry args={[.22, .7, 3]} /><meshStandardMaterial color="#fff1d3" /></mesh>}</Anchor>
    <Anchor angle={210} lateral={-2}>{storyMode ? !flying && <AfternoonKite /> : <group name="afternoon-kite-sky" position={[0,5,0]}><AfternoonAsset id="afternoon-kite" fallback={null} /></group>}</Anchor>
    {storyMode && <Anchor angle={0} lateral={-2.4}><AfternoonBell /></Anchor>}
    {storyMode && kiteFate === 'packed' && ['bell', 'promise', 'promise-action', 'snack', 'end'].includes(node) && <Anchor angle={0} lateral={-2.8}><group name="afternoon-home-kite" position={[0, 1.2, -.5]} rotation={[0, .3, .3]} scale={AFTERNOON_KITE_SCALE}><AfternoonHomeKite /></group></Anchor>}
    </group>
    {!storyMode && routeProgress === 6 && <Anchor angle={0}><mesh position={[0, 3, 0]}><torusGeometry args={[1, .08, 5, 24]} /><meshStandardMaterial color="#efce7d" emissive="#8a6122" /></mesh></Anchor>}
  </group>;
}
import { usesAfternoonStory } from '../project/afternoonEntry';
