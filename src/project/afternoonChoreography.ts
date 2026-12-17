import { Euler, Quaternion, Vector3 } from 'three';
import type { AfternoonStoryState } from './afternoonStory';
import { afternoonFrame } from './afternoonWhitebox';
import { creekStage } from './afternoonCreek';
import { kiteFoldAngles, type AfternoonPerson } from './afternoonStaging';
import { afternoonWindowDrawing } from './afternoonDrawing';
import { afternoonTrailPose } from './afternoonTrail';
import { afternoonMapReturnPose,mapDrawingProgress } from './afternoonMapReturn';

export const AFTERNOON_CHILD_SCALE=.8*.88;
export function creekGrip(s:AfternoonStoryState) {
  const gate=s.facts.boatRole==='playerHelm';
  const z=gate?(creekStage(s.creek)===0?-3:1):-4.15+s.creek.distance;
  return new Vector3(gate?1.44:1.39+.07*s.creek.lateral,.72,z+.21);
}
export const AFTERNOON_KITE_SCALE=.65;
// Keep the low fork behind the cast. The taut line runs from the fork
// to the raised palm, then down to the other child's spool.
export const kiteTreeOrigin:[number,number,number]=[-3,0,-1.15];
export const kiteFork:[number,number,number]=[kiteTreeOrigin[0]+2.6,1.02,kiteTreeOrigin[2]+.2];
export const lineGrip:[number,number,number]=[-.4,1.02,-.07];
export type AfternoonHand = 'left'|'right';
export interface AfternoonContact { target: Vector3; prop?: 'spool' }
export interface AfternoonActorStage {
  position: Vector3; quaternion: Quaternion; yaw: number; crouch: number;
  hands: Partial<Record<AfternoonHand,AfternoonContact>>;
}
export interface AfternoonKiteStage {
  frame: ReturnType<typeof afternoonFrame>;
  actors: Partial<Record<AfternoonPerson,AfternoonActorStage>>;
}
const ease=(n:number)=>{const p=Math.max(0,Math.min(1,n));return p*p*(3-2*p);};
const grip=new Vector3(-.1,-1.08,0);
const carryPalm=new Vector3(-.3,(1.45-1.08*AFTERNOON_KITE_SCALE)/AFTERNOON_CHILD_SCALE,.28/AFTERNOON_CHILD_SCALE);
export function afternoonKiteTailAngle(centerY:number){
  const drop=(centerY-1.25*AFTERNOON_KITE_SCALE-.04)/(1.33*AFTERNOON_KITE_SCALE);
  return -Math.acos(Math.max(0,Math.min(1,drop)));
}
export function afternoonPackedCarry() {
  const scale=AFTERNOON_KITE_SCALE/AFTERNOON_CHILD_SCALE;
  const paperGrip=grip.clone().applyAxisAngle(new Vector3(0,1,0),kiteFoldAngles(1)[0]);
  return {scale,palm:carryPalm.clone(),position:carryPalm.clone().addScaledVector(paperGrip,-scale),tailAngle:afternoonKiteTailAngle(1.45)};
}
export function afternoonKitePose(s: AfternoonStoryState) {
  const h=s.hands,f=s.facts;
  const loosen=h.kind==='untangle'?h.progress:f.kiteUntangled?1:0;
  const flight=h.kind==='fly'?h.progress:f.kiteFate==='tethered'?1:0;
  const fold=h.kind==='pack'?h.progress:f.kiteFate==='packed'?1:0;
  const handoff=ease((fold-.55)/.45);
  const center=new Vector3(-.17*handoff+flight*.4,4.7-loosen*3.25+flight*5.2,.05*handoff);
  const rotation=new Quaternion().setFromEuler(new Euler(flight*.12,handoff*Math.PI/2,0));
  const foldedGrip=grip.clone().applyAxisAngle(new Vector3(0,1,0),kiteFoldAngles(fold)[0]);
  const paperGrip=foldedGrip.multiplyScalar(AFTERNOON_KITE_SCALE).applyQuaternion(rotation).add(center);
  const wind=h.kind==='fly'?Math.max(0,Math.min(1,h.windWait/3.2)):flight;
  const lift=wind*.35*(1-Math.min(1,flight*2));
  return {center,rotation,fold,paperGrip,tailAngle:afternoonKiteTailAngle(center.y)-lift};
}
export function afternoonKiteStage(s: AfternoonStoryState): AfternoonKiteStage | null {
  if(!s.active||!['untangle','ribbon','kite-choice','kite-ready','kite-action'].includes(s.node))return null;
  const frame=afternoonFrame(210,-2), pose=afternoonKitePose(s), actors:AfternoonKiteStage['actors']={};
  const world=(p:Vector3)=>p.clone().applyQuaternion(frame.quaternion).add(frame.position);
  const actor=(position:Vector3,yaw:number,hands:Partial<Record<AfternoonHand,{point:Vector3;prop?:'spool'}>>,crouch=0):AfternoonActorStage=>({
    position:world(position),quaternion:frame.quaternion,yaw,crouch,
    hands:Object.fromEntries(Object.entries(hands).map(([hand,contact])=>[hand,{target:world(contact.point),prop:contact.prop}])),
  });
  const controlled=s.hands.mode!=='idle';
  if(s.node==='untangle') {
    const playerBranch=s.facts.boatRole==='playerHelm';
    const branch=new Vector3(...lineGrip);
    if(playerBranch){
      actors.player=actor(new Vector3(-.75,0,.23),Math.PI/2,{right:{point:branch}});
      actors.xiaoman=actor(new Vector3(.35,0,-.05),-Math.PI/2,{right:{point:new Vector3(.06,.75,.15),prop:'spool'}});
    }else{
      actors.player=actor(new Vector3(.55,0,0),-Math.PI/2,{left:{point:new Vector3(.15,1.02,-.3),prop:'spool'}});
      actors.xiaoman=actor(new Vector3(-.49,0,.14),Math.PI/2,{right:{point:branch}});
    }
  }else{
    const released=s.hands.kind==='fly'&&s.hands.progress>.02;
    if(!released){
      const p=pose.paperGrip;
      actors.xiaoman=actor(new Vector3(p.x-.28,0,p.z-.3*AFTERNOON_CHILD_SCALE),Math.PI/2,{left:{point:p}});
    }else actors.xiaoman=actor(new Vector3(-.55,0,-.18),Math.PI/2,{});
    if(s.node==='ribbon'){
      const y=pose.center.y-1.25*AFTERNOON_KITE_SCALE+s.hands.progress*.14;
      actors.player=actor(new Vector3(.3,0,0),-Math.PI/2,{left:{point:new Vector3(0,y,-.12)},right:{point:new Vector3(0,y,.12)}},.1);
    }else actors.player=actor(new Vector3(.55,0,0),-Math.PI/2,{left:{point:new Vector3(.15,1.02,-.3),prop:'spool'}});
  }
  if(!controlled)delete actors.player;
  return {frame,actors};
}
export function bellThread(progress:number) {
  const wrap=ease(progress/.68)*Math.PI*2;
  const pull=ease((progress-.68)/.32);
  const loop=new Vector3(.06+.048*Math.cos(wrap),1.02+.062*Math.sin(wrap),-.10-.04*Math.sin(wrap));
  const feed=new Vector3(.07+.105*pull,1.01+.05*Math.sin(wrap)-.055*pull,.21);
  const receive=new Vector3(-.04-.08*pull,.94-.06*pull,.19);
  const knot=new Vector3(0,.97,-.14);
  const points=[feed,loop,new Vector3(.04,.96,-.22),new Vector3(-.04,.96,-.22),knot,receive];
  return {loop,feed,receive,strokes:points.slice(1).map((end,i)=>({start:points[i],end,visible:true}))};
}
export function afternoonBellStage(s:AfternoonStoryState):AfternoonKiteStage|null {
  if(!s.active||s.node!=='bell'||s.hands.mode==='idle')return null;
  const thread=bellThread(s.hands.progress);
  const frame=afternoonFrame(0,-2.4),world=(p:Vector3)=>p.clone().applyQuaternion(frame.quaternion).add(frame.position);
  const actor=(position:Vector3,yaw:number,hands:Partial<Record<AfternoonHand,Vector3>>):AfternoonActorStage=>({position:world(position),quaternion:frame.quaternion,yaw,crouch:0,hands:Object.fromEntries(Object.entries(hands).map(([side,p])=>[side,{target:world(p)}]))});
  return {frame,actors:{
    player:actor(new Vector3(.4,0,0),-Math.PI/2,{left:thread.loop,right:thread.feed}),
    xiaoman:actor(new Vector3(-.25,0,-.02),Math.PI/2,{left:thread.receive}),
    grandfather:actor(new Vector3(0,0,-.58),0,{right:new Vector3(.32,1.1,-.2)}),
  }};
}
export function afternoonMapPose(s:AfternoonStoryState){
  const frame=afternoonFrame(0,-2.4),pose=afternoonMapReturnPose(s.hands.progress,AFTERNOON_CHILD_SCALE);
  const tip=afternoonWindowDrawing(mapDrawingProgress(s.hands.progress)).tip.multiplyScalar(.7).add(new Vector3(0,.78,1.4));
  return {frame,tip,...pose};
}
export function afternoonMapStage(s:AfternoonStoryState):AfternoonKiteStage|null{
  const settled=s.node==='snack'&&s.facts.promise==='cityMap';
  if(!s.active||!settled&&(s.node!=='promise-action'||s.facts.promiseChoice!=='cityMap'||s.hands.mode==='idle'))return null;
  const pose=afternoonMapPose(settled?{...s,hands:{...s.hands,progress:1}}:s),{frame,tip}=pose,world=(p:Vector3)=>p.clone().applyQuaternion(frame.quaternion).add(frame.position);
  const actor=(p:Vector3,yaw:number,hands:Partial<Record<AfternoonHand,Vector3>>):AfternoonActorStage=>({position:world(p),quaternion:frame.quaternion,yaw,crouch:0,hands:Object.fromEntries(Object.entries(hands).map(([hand,p])=>[hand,{target:world(p)}]))});
  return {frame,actors:{
    ...(!settled?{player:actor(new Vector3(.35,0,1.4),-Math.PI/2,s.hands.progress<=.7?{left:new Vector3(.02,.8,1.18),right:tip.clone().add(new Vector3(0,.13,0))}:s.hands.progress<.73?{right:pose.offer}:{})}:{}),
    xiaoman:actor(!settled&&s.hands.progress<=.7?new Vector3(-.3,0,1.4):pose.childPosition,Math.PI/2,!settled&&s.hands.progress<=.7?{right:new Vector3(-.2,.8,1.2)}:{left:pose.receive}),
  }};
}
export function afternoonTrailStage(s:AfternoonStoryState):AfternoonKiteStage|null{
  if(!s.active||s.node!=='promise-action'||s.facts.promiseChoice!=='newTrail'||s.hands.mode==='idle')return null;
  const frame=afternoonFrame(0,-2.4),pose=afternoonTrailPose(s.hands.progress),world=(p:Vector3)=>p.clone().applyQuaternion(frame.quaternion).add(frame.position);
  const actor=(p:Vector3,yaw:number,crouch:number,hands:Partial<Record<AfternoonHand,Vector3>>):AfternoonActorStage=>({position:world(p),quaternion:frame.quaternion,yaw,crouch,hands:Object.fromEntries(Object.entries(hands).map(([side,p])=>[side,{target:world(p)}]))});
  return {frame,actors:{player:actor(new Vector3(.35,0,1.4),-Math.PI/2,0,pose.receiver?{}:{right:pose.grip}),xiaoman:actor(new Vector3(pose.grip.x-pose.offset,0,pose.grip.z+.3*AFTERNOON_CHILD_SCALE),Math.PI/2,pose.crouch,{right:pose.grip})}};
}
export const afternoonCooperationStage=(s:AfternoonStoryState)=>afternoonTrailStage(s)??afternoonMapStage(s)??afternoonBellStage(s)??afternoonKiteStage(s);
