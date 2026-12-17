import { it } from 'node:test';
import assert from 'node:assert/strict';
import { Quaternion, Vector3 } from 'three';
import { afternoonPalm, aimAfternoonArm } from './afternoonArm';
import { kiteFork, AFTERNOON_CHILD_SCALE, afternoonBellStage, afternoonKiteStage, afternoonPackedCarry, afternoonKitePose, AFTERNOON_KITE_SCALE } from './afternoonChoreography';
import { initialAfternoonStory } from './afternoonStory';

it('two existing arm segments reach valid palms and clamp impossible or coincident targets without stretching',()=>{
  for(const t of [new Vector3(.25,.9,.12),new Vector3(-.3,.85,.1),new Vector3(0,1.3,.3),new Vector3(0,1.02,0),new Vector3(5,5,5)]){
    const shoulder=new Vector3(0,1.02,0),pose=aimAfternoonArm(shoulder,t);
    const elbow=new Vector3(0,-.23,0).applyQuaternion(pose.upper).add(shoulder);
    const palm=afternoonPalm.clone().applyQuaternion(pose.lower).applyQuaternion(pose.upper).add(elbow);
    assert.ok(palm.distanceTo(pose.hand)<1e-7);
    assert.ok(Math.abs(elbow.distanceTo(shoulder)-.23)<1e-7);
    assert.ok(Math.abs(palm.distanceTo(elbow)-afternoonPalm.length())<1e-7);
    assert.ok([...pose.upper.toArray(),...pose.lower.toArray()].every(Number.isFinite));
    if(pose.error<.00001)assert.ok(palm.distanceTo(t)<1e-7);
  }
});
it('all four palms in the three-person bell scene reach without arm stretching',()=>{
  const s=initialAfternoonStory();s.active=true;s.node='bell';s.hands={kind:'bell',mode:'working',progress:0,windWait:0,latched:false};
  for(let i=0;i<=40;i++){
  s.hands.progress=i/40;
  const stage=afternoonBellStage(s);assert.ok(stage);
  for(const [person,actor] of Object.entries(stage.actors)){
    const scale=person==='xiaoman'?AFTERNOON_CHILD_SCALE:person==='grandfather'?1.12:1;
    const q=actor.quaternion.clone().multiply(new Quaternion().setFromAxisAngle(new Vector3(0,1,0),actor.yaw));
    for(const [side,contact]of Object.entries(actor.hands)){
      const local=contact.target.clone().sub(actor.position).applyQuaternion(q.clone().invert()).divideScalar(scale);
      assert.ok(aimAfternoonArm(new Vector3(side==='left'?-.3:.3,1.02,0),local).error<.01,person+side);
    }
  }
  }
});
it('both cooperation roles and all kite phases have reachable authored hand contacts',()=>{
  for(const role of ['playerHelm','xiaomanHelm'] as const)for(const kind of ['untangle','ribbon','fly','pack'] as const)for(const progress of [0,.25,.6,1]){
    const s=initialAfternoonStory();s.active=true;s.node=kind==='untangle'?'untangle':kind==='ribbon'?'ribbon':'kite-action';
    s.facts.boatRole=role;s.facts.kiteUntangled=kind!=='untangle';s.facts.kiteChoice=kind==='pack'?'packed':'tethered';
    s.hands={kind,mode:'working',progress,windWait:3.2,latched:false};
    const stage=afternoonKiteStage(s);assert.ok(stage);
    for(const [person,actor]of Object.entries(stage.actors)){
      const scale=person==='xiaoman'?AFTERNOON_CHILD_SCALE:1;
      const localRoot=actor.position.clone().sub(stage.frame.position).applyQuaternion(stage.frame.quaternion.clone().invert());
      assert.ok(localRoot.z-kiteFork[2]>.54,person+' clears low branch, '+role+'/'+kind);
      const orientation=actor.quaternion.clone().multiply(new Quaternion().setFromAxisAngle(new Vector3(0,1,0),actor.yaw));
      const root=actor.position.clone().add(new Vector3(0,-actor.crouch,0).applyQuaternion(actor.quaternion));
      for(const [side,contact]of Object.entries(actor.hands)){
        const local=contact.target.clone().sub(root).applyQuaternion(orientation.clone().invert()).divideScalar(scale);
        const aim=aimAfternoonArm(new Vector3(side==='left'?-.3:.3,1.02,0),local);
        assert.ok(aim.error<.015,`${role}/${kind}/${progress}/${person}/${side}: ${aim.error}`);
      }
    }
  }
});
it('packed carry keeps the same paper scale and hand grip across the world-to-character handoff',()=>{
  const s=initialAfternoonStory();s.active=true;s.node='kite-action';s.facts.kiteUntangled=true;s.facts.kiteChoice='packed';s.hands={kind:'pack',mode:'confirm',progress:1,windWait:0,latched:false};
  const stage=afternoonKiteStage(s),pose=afternoonKitePose(s),carry=afternoonPackedCarry();assert.ok(stage?.actors.xiaoman);
  const actor=stage.actors.xiaoman,orientation=actor.quaternion.clone().multiply(new Quaternion().setFromAxisAngle(new Vector3(0,1,0),actor.yaw));
  const origin=carry.position.clone().multiplyScalar(AFTERNOON_CHILD_SCALE).applyQuaternion(orientation).add(actor.position);
  const expected=pose.center.clone().applyQuaternion(stage.frame.quaternion).add(stage.frame.position);
  assert.ok(origin.distanceTo(expected)<.001);
  assert.equal(carry.scale*AFTERNOON_CHILD_SCALE,AFTERNOON_KITE_SCALE);
});
it('pre-release wind visibly lifts the original short tail without moving paper or completing work',()=>{
  const s=initialAfternoonStory();s.active=true;s.node='kite-action';s.facts.kiteUntangled=true;s.facts.kiteChoice='tethered';s.hands={kind:'fly',mode:'working',progress:0,windWait:0,latched:false};
  const before=afternoonKitePose(s),after=afternoonKitePose({...s,hands:{...s.hands,windWait:3.2}});
  assert.ok(after.tailAngle<before.tailAngle);
  assert.deepEqual(after.center,before.center);
  assert.equal(s.hands.progress,0);
});
