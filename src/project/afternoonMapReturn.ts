import { Matrix4,Quaternion,Vector3 } from 'three';
import { afternoonPalm,aimAfternoonArm } from './afternoonArm';

export const mapDrawingProgress=(progress:number)=>Math.max(0,Math.min(1,progress/.7));
export function afternoonMapCarry(scale:number){
  const shoulder=new Vector3(-.3,1.02,0),upper=new Quaternion().setFromAxisAngle(new Vector3(1,0,0),-.5),lower=new Quaternion().setFromAxisAngle(new Vector3(1,0,0),-.9);
  const elbow=new Vector3(0,-.23,0).applyQuaternion(upper).add(shoulder);
  const palm=afternoonPalm.clone().applyQuaternion(lower).applyQuaternion(upper).add(elbow);
  const aim=aimAfternoonArm(shoulder,palm);
  const forearm=new Matrix4().compose(new Vector3(0,-.23,0).applyQuaternion(aim.upper).add(shoulder),aim.upper.clone().multiply(aim.lower),new Vector3(1,1,1));
  return {upper:aim.upper,lower:aim.lower,palm,forearm,scale:.7/scale,offset:new Vector3(.2,-.23,.15)};
}
export function afternoonMapReturnPose(progress:number,childScale:number){
  const carry=afternoonMapCarry(childScale),t=Math.max(0,Math.min(1,(progress-.7)/.3)),blend=t*t*(3-2*t);
  const yaw=new Quaternion().setFromAxisAngle(new Vector3(0,1,0),Math.PI/2);
  const finalChildPosition=new Vector3(-1.05,0,1.4);
  const forearmRotation=new Quaternion().setFromRotationMatrix(carry.forearm);
  const destination=carry.offset.clone().applyMatrix4(carry.forearm).multiplyScalar(childScale).applyQuaternion(yaw).add(finalChildPosition);
  const position=new Vector3(0,.78,1.4).lerp(destination,blend);
  position.y+=.3*Math.sin(Math.PI*blend);
  const rotation=new Quaternion().slerp(yaw.clone().multiply(forearmRotation),blend);
  const toStage=(p:Vector3)=>p.clone().multiplyScalar(.7).applyQuaternion(rotation).add(position);
  const receiveGrip=afternoonPalm.clone().sub(carry.offset).divideScalar(carry.scale);
  const palmOffset=carry.palm.clone().multiplyScalar(childScale).applyQuaternion(yaw);
  const receive=toStage(receiveGrip),childPosition=new Vector3(receive.x-(.04+(palmOffset.x-.04)*blend),0,receive.z-palmOffset.z);
  return {blend,position,rotation,childPosition,receive,offer:toStage(new Vector3(.2,-.005,.14)),carry};
}
