import { it } from 'node:test';
import assert from 'node:assert/strict';
import { Quaternion,Vector3 } from 'three';
import { afternoonWindowDrawing,afternoonWindowStrokes } from './afternoonDrawing';
import { afternoonMapStage,AFTERNOON_CHILD_SCALE } from './afternoonChoreography';
import { initialAfternoonStory } from './afternoonStory';
import { aimAfternoonArm } from './afternoonArm';

it('chalk tip and growing ink use the same six bounded strokes and reconstruct after seek-like progress changes',()=>{
  assert.equal(afternoonWindowDrawing(0).strokes.filter(s=>s.visible).length,0);
  assert.equal(afternoonWindowDrawing(1).strokes.filter(s=>s.visible).length,6);
  for(const p of [.01,.12,.3,.53,.79,.99,1]){
    const d=afternoonWindowDrawing(p),i=Math.min(5,Math.floor(p*6));
    assert.ok(d.tip.distanceTo(d.strokes[i].end)<1e-9);
  }
  assert.deepEqual(afternoonWindowDrawing(NaN),afternoonWindowDrawing(0));
  assert.deepEqual(afternoonWindowDrawing(-5),afternoonWindowDrawing(0));
  assert.ok(afternoonWindowDrawing(1).tip.equals(afternoonWindowStrokes[5][1]));
});
it('both paper supports and the drawing palm remain reachable across every stroke',()=>{
  const s=initialAfternoonStory();s.active=true;s.node='promise-action';s.facts.promiseChoice='cityMap';
  for(let i=0;i<=60;i++){
    s.hands={kind:'map',mode:'working',progress:i/60,windWait:0,latched:false};
    const stage=afternoonMapStage(s);assert.ok(stage);
    for(const [person,actor]of Object.entries(stage.actors)){
      const scale=person==='xiaoman'?AFTERNOON_CHILD_SCALE:1;
      const q=actor.quaternion.clone().multiply(new Quaternion().setFromAxisAngle(new Vector3(0,1,0),actor.yaw));
      for(const [side,contact]of Object.entries(actor.hands)){
        const local=contact.target.clone().sub(actor.position).applyQuaternion(q.clone().invert()).divideScalar(scale);
        assert.ok(aimAfternoonArm(new Vector3(side==='left'?-.3:.3,1.02,0),local).error<.01,`${person}/${side}/${i}`);
      }
    }
  }
});
