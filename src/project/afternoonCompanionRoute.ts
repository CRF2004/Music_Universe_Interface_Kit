import type { AfternoonStoryState } from './afternoonStory';
import { Vector3 } from 'three';
import { afternoonFrame } from './afternoonWhitebox';

const frame=afternoonFrame(140,3),center=new Vector3(0,-60,0);
export function creekRouteLocal(world:Vector3){return world.clone().sub(frame.position).applyQuaternion(frame.quaternion.clone().invert());}
export function creekRouteWorld(local:Vector3){return local.clone().applyQuaternion(frame.quaternion).add(frame.position).sub(center).normalize().multiplyScalar(60).add(center);}
export function creekCompanionExit(start:Vector3):Vector3[]{
  const p=creekRouteLocal(start);
  // Trough including rails spans x ±1.175 and z ±5. Keep feet outside it.
  return [new Vector3(Math.max(1.65,p.x),0,p.z),new Vector3(1.8,0,5.9),new Vector3(-1.8,0,5.9),new Vector3(-2,0,2.1)].map(creekRouteWorld);
}
export function stepCompanionRoute(position:Vector3,targets:readonly Vector3[],seconds:number,speed=2.8){
  if(!Number.isFinite(seconds)||seconds<=0||targets.length===0)return {position:position.clone(),targets};
  const target=targets[0],delta=target.clone().sub(position),distance=delta.length();
  const travel=Math.min(distance,Math.min(.05,seconds)*speed);
  const next=distance>.00001?position.clone().addScaledVector(delta,travel/distance):target.clone();
  return {position:next,targets:distance<=travel+.00001?targets.slice(1):targets};
}

// Follow the shortest arc across the home seam. Speeds are metres per
// second on the same radius as the player, not degrees per second.
export function approachCompanionAngle(current:number, player:number, seconds:number) {
  if (!(seconds>0) || !Number.isFinite(seconds)) return current;
  const error=((player-1.25-current+540)%360)-180;
  const gap=Math.abs(error)*Math.PI/3;
  const speed=Math.min(11,5+gap*2.8);
  const step=speed*Math.min(seconds,.09)*3/Math.PI;
  return (current+Math.sign(error)*Math.min(Math.abs(error),step)+360)%360;
}

export function needsCompanion(s:AfternoonStoryState) {
  if (!s.active || s.node==='end' || s.node==='greeting' || s.node==='boat-second' ||
      s.hands.mode!=='idle') return false;
  return s.node!=='departure' || s.facts.mapOwner!=='luggage';
}

export function companionReady(s:AfternoonStoryState, distance:number, exiting:boolean) {
  return !needsCompanion(s) || (!exiting && distance<=4.2);
}
