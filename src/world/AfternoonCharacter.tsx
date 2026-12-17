import { useCallback, useMemo, useRef, useState } from 'react';
import { createPortal, useFrame } from '@react-three/fiber';
import { Group, Object3D, Quaternion, Vector3 } from 'three';
import AfternoonAsset from './AfternoonAsset';
import { useAfternoonStoryStore } from '../state/useAfternoonStoryStore';
import { useWorldStore } from '../state/useWorldStore';
import { afternoonSeat } from '../project/afternoonStaging';
import { afternoonFrame } from '../project/afternoonWhitebox';
import { creekGrip } from '../project/afternoonChoreography';
import AfternoonHeldMap from './AfternoonHeldMap';
import { AfternoonChalk, AfternoonWindWheel } from './AfternoonDepartureWorld';
import { afternoonCooperationStage, afternoonPackedCarry, type AfternoonHand } from '../project/afternoonChoreography';
import { afternoonPalm, aimAfternoonArm } from '../project/afternoonArm';
import AfternoonFoldableKite from './AfternoonFoldableKite';
import AfternoonCharacterFallback from './AfternoonCharacterFallback';
import { afternoonMapCarry } from '../project/afternoonMapReturn';
import { bindCast } from './afternoonCast';
import { afternoonCarriedKiteName, afternoonCastModel, afternoonCastNodes, afternoonCharacterName, afternoonFlyingGripName } from './afternoonModelContract';

const carry=afternoonPackedCarry();
const pointRotation=new Quaternion(),palmAxis=afternoonPalm.clone().normalize();
const creekFrame=afternoonFrame(140,3);

export default function AfternoonCharacter({ kind, adult=false }: { adult?:boolean; kind: 'player' | 'xiaoman' | 'grandfather' }) {
  const flying=useAfternoonStoryStore(s=>s.flying);
  const perform = useRef<ReturnType<typeof bindCast>>(null);
  const parts = useRef<Record<string, Object3D>>({});
  const [hands, setHands] = useState<{left: Object3D; right: Object3D} | null>(null);
  const facts = useAfternoonStoryStore(s=>s.story.facts), wheel = useAfternoonStoryStore(s=>s.story.departure.wheel);
  const handKind = useAfternoonStoryStore(s=>s.story.hands.kind);
  const handMode = useAfternoonStoryStore(s=>s.story.hands.mode), node=useAfternoonStoryStore(s=>s.story.node);
  const drawingMap=node==='promise-action'&&facts.promiseChoice==='cityMap'&&handMode!=='idle';
  const drawingTrail=node==='promise-action'&&facts.promiseChoice==='newTrail'&&handMode!=='idle';
  const hasMap = facts.mapOwner === kind;
  const hasWheel = kind === 'player' && wheel === 'player';
  const holdsChalk = facts.chalkOwner === kind && (kind === 'xiaoman' || handKind === 'map');
  const carrying = kind==='xiaoman'&&facts.kiteFate==='packed'&&!['bell','promise','promise-action','snack','end'].includes(node);
  const contactScene=['untangle','ribbon','kite-choice','kite-ready','kite-action','bell','promise-action'].includes(node);
  const stowed=carrying||contactScene&&(kind==='xiaoman'||handMode!=='idle');
  const previous = useRef(new Vector3()), point = useRef(new Vector3()), root = useRef<Group>(null), phase = useRef(0);
  const mapCarry=useMemo(()=>afternoonMapCarry(kind==='xiaoman'?.704:1),[kind]);
  const ready = useCallback((instance: Group) => {
    const result: Record<string, Object3D> = {};
    for (const name of afternoonCastNodes) {
      const object = instance.getObjectByName(name);
      if (object) result[name] = object;
    }
    parts.current = result;
    perform.current = bindCast(kind, result, instance.animations);
    if (result['left-forearm'] && result['right-forearm']) setHands({left: result['left-forearm'], right: result['right-forearm']});
  }, [kind]);
  useFrame((_, dt) => {
    if (!root.current) return;
    const world = useWorldStore.getState();
    if (world.isPaused || world.helpOpen || document.hidden) return;
    root.current.getWorldPosition(point.current);
    const speed = previous.current.lengthSq() === 0 ? 0 : Math.min(7, point.current.distanceTo(previous.current) / Math.max(.005,dt));
    previous.current.copy(point.current); phase.current += Math.min(.05,dt) * Math.min(12, 4 + speed * 1.5);
    const { story: s, dialogueOpen, inReach } = useAfternoonStoryStore.getState();
    const reduced = world.reducedEffects;
    const actor=adult ? undefined : afternoonCooperationStage(s)?.actors[kind];
    const parentScale=root.current.parent?.getWorldScale(new Vector3()).y??1;
    const seat = s.active && s.node === 'end' ? afternoonSeat(kind) : null;
    const seated = !!seat && point.current.distanceTo(seat.position)<(kind==='player'?.55:.22);
    const height = seated && seat && kind==='player' && root.current.parent
      ? root.current.parent.worldToLocal(seat.position).y - (adult ? .205 : 0) : -(actor?.crouch??0)/parentScale;
    root.current.position.y += (height-root.current.position.y)*(1-Math.exp(-12*Math.min(.05,dt)));
    const stride = reduced ? 0 : Math.sin(phase.current) * Math.min(.5,speed*.15);
    const p = parts.current;
    const saved={leftUpper:p['left-arm']?.quaternion.clone(),rightUpper:p['right-arm']?.quaternion.clone(),leftLower:p['left-forearm']?.quaternion.clone(),rightLower:p['right-forearm']?.quaternion.clone()};
    const blend = 1-Math.exp(-8*Math.min(.05,dt));
    const crouch=actor?.crouch?Math.acos(Math.max(-1,Math.min(1,1-actor.crouch/(.46*root.current.getWorldScale(new Vector3()).y)))):0;
    const homeTask = s.node==='bell';
    const work = (kind !== 'grandfather' || homeTask) && (s.creek.mode === 'playing' || ['working','confirm'].includes(s.hands.mode));
    for (const side of ['left','right']) {
      p[`${side}-arm`]?.rotation.set(0,0,0);
      p[`${side}-forearm`]?.rotation.set(-.15,0,0);
      if (perform.current && !crouch) {
        p[`${side}-leg`].rotation.set(0,0,0);
        p[`${side}-shin`].rotation.set(0,0,0);
      }
    }
    perform.current?.(s, Math.min(.05, dt), speed, seated, dialogueOpen, inReach, reduced,
      Boolean(actor || work || carrying), Boolean(crouch));
    if (!perform.current || crouch) {
      if (p['left-leg']) p['left-leg'].rotation.x += ((seated?-1.25:crouch?-crouch:stride)-p['left-leg'].rotation.x)*blend;
      if (p['right-leg']) p['right-leg'].rotation.x += ((seated?-1.25:crouch?-crouch:-stride)-p['right-leg'].rotation.x)*blend;
      for(const name of ['left-shin','right-shin'])if(p[name])p[name].rotation.x += ((seated?1.25:crouch?crouch*2:0)-p[name].rotation.x)*blend;
    }
    if (work || carrying || (!perform.current && seated)) {
      const lift = seated ? -.45 : carrying ? -1.1 : -.6 - s.hands.progress*.6;
      for (const side of ['left','right']) {
        p[`${side}-arm`]?.rotation.set(lift,0,0);
        p[`${side}-forearm`]?.rotation.set(-.5,0,0);
      }
    }
    if(adult){
      if(p.head) p.head.rotation.x+=seated?.19:.065;
      if(p.torso) p.torso.rotation.x+=seated?.13:.04;
      if(!seated && speed<.3 && p['right-forearm']) p['right-forearm'].rotation.x=-.42;
      return;
    }
    if (hasMap&&!stowed) {
      if (p['left-arm']) p['left-arm'].quaternion.copy(mapCarry.upper);
      if (p['left-forearm']) p['left-forearm'].quaternion.copy(mapCarry.lower);
    }
    if (hasWheel&&!stowed || holdsChalk) {
      if (p['right-arm']) p['right-arm'].rotation.set(-.37,0,.16);
      if (p['right-forearm']) p['right-forearm'].rotation.set(-.97,0,0);
    }

    if(flying && kind!=='grandfather'){
      if(p.head)p.head.rotation.x=kind==='player'?-.33:-.22;
      if(kind==='player'){
        p['right-arm']?.rotation.set(-1.2,0,.38);
        p['right-forearm']?.rotation.set(-.7,0,0);
      }
    }
    const errors:Partial<Record<AfternoonHand,number>>={};
    for(const side of ['left','right'] as const){
      const upper=p[`${side}-arm`],lower=p[`${side}-forearm`];
      const steering=kind==='xiaoman'&&side==='right'&&s.creek.mode==='playing';
      const contact=actor?.hands[side]??(steering
        ? {target:creekGrip(s).applyQuaternion(creekFrame.quaternion).add(creekFrame.position)}
        : carrying&&side==='left'?{target:root.current.localToWorld(carry.palm.clone())}:undefined);
      if(!upper||!lower||!upper.parent)continue;
      if(!contact){
        const oldUpper=side==='left'?saved.leftUpper:saved.rightUpper,oldLower=side==='left'?saved.leftLower:saved.rightLower;
        const nextUpper=upper.quaternion.clone(),nextLower=lower.quaternion.clone();
        if(oldUpper)upper.quaternion.copy(oldUpper).slerp(nextUpper,blend);
        if(oldLower)lower.quaternion.copy(oldLower).slerp(nextLower,blend);
        continue;
      }
      upper.parent.updateWorldMatrix(true,false);
      const target=upper.parent.worldToLocal(contact.target.clone());
      const aim=aimAfternoonArm(upper.position,target),amount=1-Math.exp(-22*Math.min(.05,dt));
      if(s.hands.kind==='bell'&&kind!=='grandfather'){
        const twist=side==='left'?.6*Math.sin(Math.PI*2*Math.min(1,s.hands.progress/.68)):.28;
        aim.lower.multiply(pointRotation.setFromAxisAngle(palmAxis,twist));
      }
      const oldUpper=side==='left'?saved.leftUpper:saved.rightUpper,oldLower=side==='left'?saved.leftLower:saved.rightLower;
      if(oldUpper)upper.quaternion.copy(oldUpper).slerp(aim.upper,amount);
      if(oldLower)lower.quaternion.copy(oldLower).slerp(aim.lower,amount);
      lower.updateWorldMatrix(true,false);
      errors[side]=afternoonPalm.clone().applyMatrix4(lower.matrixWorld).distanceTo(contact.target);
    }
    root.current.userData.afternoonContactErrors=errors;
  });
  if (adult) return <group ref={root} name="adult-walker" scale={1.12}>
    <AfternoonAsset id={afternoonCastModel('adult')} onReady={ready} fallback={null} fallbackFactory={retry=><AfternoonCharacterFallback kind="player" onReady={ready} retry={retry} />} />
  </group>;
  return <group ref={root} name={afternoonCharacterName(kind)} scale={kind === 'xiaoman' ? .88 : kind === 'grandfather' ? 1.12 : 1}>
    <AfternoonAsset id={afternoonCastModel(kind)} onReady={ready} fallback={null} fallbackFactory={retry=><AfternoonCharacterFallback kind={kind} onReady={ready} retry={retry} />} />
    {hands && flying && kind==='player' && createPortal(<group name={afternoonFlyingGripName} position={[0,-.235,.01]}>
      <group scale={.5} position={[0,-.26,0]}><AfternoonAsset id="afternoon-spool" fallback={null}/></group>
    </group>,hands.right)}
    {hands && hasMap&&!stowed&&!drawingMap && createPortal(<group name={`afternoon-map-held-by-${kind}`} position={mapCarry.offset} scale={mapCarry.scale}><AfternoonHeldMap /></group>,hands.left)}
    {hasMap&&stowed&&!drawingMap&&<group name={`afternoon-map-stowed-by-${kind}`} position={[0,.9,-.32]} rotation={[Math.PI/2,0,0]} scale={.55}><AfternoonHeldMap /></group>}
    {hands && hasWheel&&!stowed && createPortal(<group name="afternoon-windwheel-held-by-player" position={[0,-.62,.03]} scale={.6}><AfternoonWindWheel /></group>,hands.right)}
    {hasWheel&&stowed&&<group name="afternoon-windwheel-stowed-by-player" position={[.22,.32,-.38]} scale={.55}><AfternoonWindWheel /></group>}
    {hands && holdsChalk&&!drawingMap&&!drawingTrail && createPortal(<group name={`afternoon-chalk-held-by-${kind}`} position={[0,-.235,.04]}><AfternoonChalk /></group>,hands.right)}
    {kind === 'player' && facts.chalkOwner === 'player' && !holdsChalk&&!drawingMap&&!drawingTrail && <group name="afternoon-chalk-in-pocket" position={[.18,.76,-.29]}><AfternoonChalk /></group>}
    {carrying&&<group name={afternoonCarriedKiteName} position={carry.position} scale={carry.scale}><AfternoonFoldableKite fold={1} tailAngle={carry.tailAngle} /></group>}
    {kind==='player'&&facts.ribbonOwner==='player'&&handKind!=='bell'&&<group name="afternoon-ribbon-in-pocket" position={[-.2,.78,-.29]} scale={.28}><AfternoonAsset id="afternoon-ribbon" fallback={null} /></group>}
  </group>;
}
