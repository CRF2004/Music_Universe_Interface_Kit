import {it} from 'node:test';
import assert from 'node:assert/strict';
import {Quaternion,Vector3} from 'three';
import {afternoonMapCarry,afternoonMapReturnPose,mapDrawingProgress} from './afternoonMapReturn';

it('drawing finishes before the map lifts and forward/backward progress reconstructs one continuous transform',()=>{
  const base=afternoonMapReturnPose(.7,.704);
  assert.equal(mapDrawingProgress(.7),1);assert.ok(base.position.equals(new Vector3(0,.78,1.4)));
  let previous=base;
  const forward=[base];
  for(let i=1;i<=300;i++){
    const next=afternoonMapReturnPose(.7+i*.001,.704);
    assert.ok(next.position.distanceTo(previous.position)<.01);
    assert.ok(next.rotation.angleTo(previous.rotation)<.03);
    previous=next;
    forward.push(next);
  }
  for(let i=300;i>=0;i--){
    const replay=afternoonMapReturnPose(.7+i*.001,.704);
    assert.ok(replay.position.distanceTo(forward[i].position)<1e-9);
    assert.ok(replay.rotation.angleTo(forward[i].rotation)<1e-7);
    assert.ok(replay.receive.distanceTo(forward[i].receive)<1e-9);
  }
});
it('paper at handoff exactly matches the same-sized map attached to the receiver forearm',()=>{
  const scale=.704,pose=afternoonMapReturnPose(1,scale),carry=afternoonMapCarry(scale),yaw=new Quaternion().setFromAxisAngle(new Vector3(0,1,0),Math.PI/2);
  const center=carry.offset.clone().applyMatrix4(carry.forearm).multiplyScalar(scale).applyQuaternion(yaw).add(pose.childPosition);
  assert.ok(center.distanceTo(pose.position)<1e-9);
  const palm=carry.palm.clone().multiplyScalar(scale).applyQuaternion(yaw).add(pose.childPosition);
  assert.ok(palm.distanceTo(pose.receive)<1e-9);
  assert.ok(Math.abs(carry.scale*scale-.7)<1e-9);
});
it('lifted paper clears the table top throughout the return arc',()=>{
  for(let i=0;i<=300;i++){
    const pose=afternoonMapReturnPose(.7+i*.001,.704);
    for(const x of [-.425,0,.425])for(const z of [-.3,0,.3]){
      const p=new Vector3(x,.012,z).multiplyScalar(.7).applyQuaternion(pose.rotation).add(pose.position);
      if(Math.abs(p.x)<.39&&Math.abs(p.z-1.4)<.275)assert.ok(p.y>=.772,`table intersection at ${i}`);
    }
  }
});
