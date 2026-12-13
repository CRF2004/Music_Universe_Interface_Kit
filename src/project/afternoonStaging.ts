import { Quaternion, Vector3 } from 'three';
import { afternoonFrame } from './afternoonWhitebox';
export type AfternoonPerson = 'player' | 'xiaoman' | 'grandfather';
export function afternoonSeat(person: AfternoonPerson) {
  const table = { player: [5.35,0,-.9], xiaoman: [4.35,.11,.42], grandfather: [3.30,-.06,-.9] } as const;
  const home = afternoonFrame(0,-6);
  const rotation = home.quaternion.clone().multiply(new Quaternion().setFromAxisAngle(new Vector3(0,1,0),-Math.PI/2));
  return { position: new Vector3(...table[person]).applyQuaternion(rotation).add(home.position), quaternion: home.quaternion, yaw: person==='player'?Math.PI:person==='xiaoman'?Math.PI/2:0 };
}
export function kiteFoldAngles(progress: number): readonly [number, number] {
  const p = Number.isFinite(progress) ? Math.min(1, Math.max(0, (progress-.35)/.65)) : 0;
  const fold = p*p*(3-2*p)*1.42;
  return [fold,-fold];
}
