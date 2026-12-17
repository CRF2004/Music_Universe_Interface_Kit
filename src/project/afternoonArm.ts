import { Quaternion, Vector3 } from 'three';

const down = new Vector3(0,-1,0);
export const afternoonPalm = new Vector3(0,-.235,.01);
/** Bounded original rig: shoulder -> 0.23 m elbow -> existing palm. */
export function aimAfternoonArm(shoulder: Vector3, target: Vector3) {
  const upperLength=.23, lowerLength=afternoonPalm.length();
  const delta=target.clone().sub(shoulder), distance=delta.length();
  const reach=Math.max(Math.abs(upperLength-lowerLength)+.0001,Math.min(upperLength+lowerLength-.0001,distance));
  const forward=distance>.00001?delta.multiplyScalar(1/distance):new Vector3(0,-1,0);
  // Keep elbows down and outside the torso even on a straight forward reach.
  const bend=new Vector3(shoulder.x<0?-.52:.52,-1,-.18);
  bend.addScaledVector(forward,-bend.dot(forward));
  if(bend.lengthSq()<.0001)bend.set(0,0,1).addScaledVector(forward,-forward.z);
  bend.normalize();
  const along=(upperLength*upperLength-lowerLength*lowerLength+reach*reach)/(2*reach);
  const elbow=forward.clone().multiplyScalar(along).addScaledVector(bend,Math.sqrt(Math.max(0,upperLength*upperLength-along*along)));
  const upper=new Quaternion().setFromUnitVectors(down,elbow.clone().normalize());
  const actual=forward.multiplyScalar(reach);
  const lower=new Quaternion().setFromUnitVectors(afternoonPalm.clone().normalize(),actual.clone().sub(elbow).applyQuaternion(upper.clone().invert()).normalize());
  return {upper,lower,hand:actual.add(shoulder),error:Math.abs(distance-reach)};
}
