import {it} from 'node:test';
import assert from 'node:assert/strict';
import {InstancedBufferGeometry,InstancedInterleavedBuffer,InterleavedBufferAttribute,Vector3} from 'three';
import {updateAfternoonStrokeBuffers} from './afternoonStrokeBuffers';
import {afternoonTrailPose} from './afternoonTrail';
import {afternoonWindowDrawing} from './afternoonDrawing';

it('dynamic trail/window strokes retain the same GPU buffers through progress, pause, rewind and replay',()=>{
  for(const drawing of [afternoonTrailPose,afternoonWindowDrawing]){
    const size=drawing(1).strokes.length,geometry=new InstancedBufferGeometry(),buffer=new InstancedInterleavedBuffer(new Float32Array(size*6),6);
    const start=new InterleavedBufferAttribute(buffer,3,0),end=new InterleavedBufferAttribute(buffer,3,3);geometry.setAttribute('instanceStart',start);geometry.setAttribute('instanceEnd',end);
    for(const progress of [0,.2,.55,.9,.9,.4,0,1]){
      const strokes=drawing(progress).strokes,visible=strokes.filter(s=>s.visible);
      assert.equal(updateAfternoonStrokeBuffers(geometry,strokes),visible.length);
      assert.equal(geometry.instanceCount,visible.length);
      assert.equal(geometry.getAttribute('instanceStart'),start);assert.equal(start.data,buffer);
      visible.forEach((s,i)=>{assert.ok(new Vector3().fromBufferAttribute(start,i).distanceTo(s.start)<1e-6);assert.ok(new Vector3().fromBufferAttribute(end,i).distanceTo(s.end)<1e-6);});
    }
    geometry.dispose();
  }
});
it('stroke updates reject incompatible geometry rather than allocating replacement resources',()=>{
  assert.throws(()=>updateAfternoonStrokeBuffers(new InstancedBufferGeometry(),afternoonTrailPose(1).strokes));
});
