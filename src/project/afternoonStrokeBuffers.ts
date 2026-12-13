import { InstancedBufferGeometry,InterleavedBufferAttribute,Vector3 } from 'three';

export interface AfternoonStroke {start:Vector3;end:Vector3;visible:boolean}
/** Update allocated segment buffers; hidden strokes consume no instances. */
export function updateAfternoonStrokeBuffers(geometry:InstancedBufferGeometry,strokes:readonly AfternoonStroke[]){
  const start=geometry.getAttribute('instanceStart'),end=geometry.getAttribute('instanceEnd');
  if(!(start instanceof InterleavedBufferAttribute)||!(end instanceof InterleavedBufferAttribute)||strokes.length>start.count)throw new Error('Stroke segment buffer capacity does not match');
  let count=0;
  for(const stroke of strokes){
    if(!stroke.visible)continue;
    start.setXYZ(count,stroke.start.x,stroke.start.y,stroke.start.z);
    end.setXYZ(count,stroke.end.x,stroke.end.y,stroke.end.z);count++;
  }
  start.needsUpdate=true;end.needsUpdate=true;geometry.instanceCount=count;
  geometry.computeBoundingBox();geometry.computeBoundingSphere();
  return count;
}
