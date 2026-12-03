import {it} from 'node:test';
import assert from 'node:assert/strict';
import {Quaternion,Vector3} from 'three';
import {afternoonTrailPose} from './afternoonTrail';
import {afternoonTrailStage,AFTERNOON_CHILD_SCALE} from './afternoonChoreography';
import {initialAfternoonStory} from './afternoonStory';
import {aimAfternoonArm} from './afternoonArm';

it('chalk is offered before crouching and only draws after reaching the ground',()=>{
  assert.equal(afternoonTrailPose(.29).receiver,false);
  assert.equal(afternoonTrailPose(.3).receiver,true);
  assert.equal(afternoonTrailPose(.49).strokes.some(s=>s.visible),false);
  assert.equal(afternoonTrailPose(1).strokes.filter(s=>s.visible).length,3);
  for(const p of [.51,.65,.8,.99,1]){
    const pose=afternoonTrailPose(p),i=Math.min(2,Math.floor(pose.drawing*3));
    assert.ok(pose.tip.distanceTo(pose.strokes[i].end)<1e-9);
    assert.ok(Math.abs(pose.tip.clone().add(new Vector3(0,60-.012,0)).length()-60)<.001,'short straight strokes stay within 1 mm of the intended ground offset');
  }
  assert.deepEqual(afternoonTrailPose(NaN),afternoonTrailPose(0));
});
it('offering, receiving and every crouched drawing pose keep actual arm lengths reachable',()=>{
  const s=initialAfternoonStory();s.active=true;s.node='promise-action';s.facts.promiseChoice='newTrail';
  for(let i=0;i<=100;i++){
    s.hands={kind:'map',mode:'working',progress:i/100,windWait:0,latched:false};
    const stage=afternoonTrailStage(s);assert.ok(stage);
    for(const [person,actor]of Object.entries(stage.actors)){
      const scale=person==='xiaoman'?AFTERNOON_CHILD_SCALE:1,q=actor.quaternion.clone().multiply(new Quaternion().setFromAxisAngle(new Vector3(0,1,0),actor.yaw));
      const root=actor.position.clone().add(new Vector3(0,-actor.crouch,0).applyQuaternion(actor.quaternion));
      for(const [side,contact]of Object.entries(actor.hands)){
        const local=contact.target.clone().sub(root).applyQuaternion(q.clone().invert()).divideScalar(scale);
        assert.ok(aimAfternoonArm(new Vector3(side==='left'?-.3:.3,1.02,0),local).error<.01,`${person}/${i}`);
      }
    }
  }
});
