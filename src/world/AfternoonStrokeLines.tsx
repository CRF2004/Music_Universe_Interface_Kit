import {Line} from '@react-three/drei';
import {useLayoutEffect,useRef,type ComponentRef} from 'react';
import {updateAfternoonStrokeBuffers,type AfternoonStroke} from '../project/afternoonStrokeBuffers';

/** One persistent material/geometry for a fixed-size set of solid strokes. */
export default function AfternoonStrokeLines({strokes,color,lineWidth,name}:{strokes:readonly AfternoonStroke[];color:string;lineWidth:number;name:string}){
  const line=useRef<ComponentRef<typeof Line>>(null);
  const initial=useRef(strokes.flatMap(s=>[s.start,s.end]));
  useLayoutEffect(()=>{if(line.current)line.current.visible=updateAfternoonStrokeBuffers(line.current.geometry,strokes)>0;},[strokes]);
  return <Line ref={line} name={name} segments points={initial.current} color={color} lineWidth={lineWidth} raycast={()=>undefined} />;
}
