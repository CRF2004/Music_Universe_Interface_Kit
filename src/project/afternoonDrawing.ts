import { Vector3 } from 'three';

export const afternoonWindowStrokes=Array.from({length:6},(_,i)=>{
  const side=(i%3-1)*.06;
  return i<3?[new Vector3(.2+side,.035,.10),new Vector3(.2+side,.035,.22)] as const:[new Vector3(.14,.035,.16+side),new Vector3(.26,.035,.16+side)] as const;
});
export function afternoonWindowDrawing(progress:number){
  const p=Number.isFinite(progress)?Math.max(0,Math.min(1,progress)):0;
  const index=Math.min(5,Math.floor(p*6)),amount=p===1?1:p*6-index;
  const [start,end]=afternoonWindowStrokes[index];
  return {tip:start.clone().lerp(end,amount),strokes:afternoonWindowStrokes.map(([a,b],i)=>({start:a,end:a.clone().lerp(b,Math.max(0,Math.min(1,p*6-i))),visible:p*6>i}))};
}
