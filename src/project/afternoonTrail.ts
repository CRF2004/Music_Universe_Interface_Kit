import { Vector3 } from 'three';

const strokes=[[[0,1.5],[0,1.9]],[[0,1.9],[-.6,2.25]],[[0,1.9],[.6,2.25]]] as const;
export function afternoonTrailPose(progress:number){
  const p=Number.isFinite(progress)?Math.max(0,Math.min(1,progress)):0;
  const lowering=Math.max(0,Math.min(1,(p-.3)/.2));
  const drawing=Math.max(0,Math.min(1,(p-.5)/.5));
  const i=Math.min(2,Math.floor(drawing*3)),t=drawing===1?1:drawing*3-i;
  // Follow the spherical ground rather than drawing on the tangent plane above it.
  const point=(a:readonly[number,number])=>new Vector3(a[0],Math.sqrt(60*60-a[0]*a[0]-a[1]*a[1])-60+.012,a[1]);
  const tip=point(strokes[i][0]).lerp(point(strokes[i][1]),t);
  const grip=new Vector3(.06,.82,1.45).lerp(tip.clone().add(new Vector3(0,.13,0)),lowering);
  return {grip,tip:grip.clone().add(new Vector3(0,-.13,0)),crouch:lowering*(.28-tip.y),offset:.24-.2*lowering,receiver:p>=.3,drawing,
    strokes:strokes.map(([a,b],i)=>({start:point(a),end:point(a).lerp(point(b),Math.max(0,Math.min(1,drawing*3-i))),visible:drawing*3>i}))};
}
