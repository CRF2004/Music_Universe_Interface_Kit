import { it } from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { initialAfternoonStory } from './afternoonStory';
import { approachCompanionAngle, companionReady, creekCompanionExit,creekRouteLocal,creekRouteWorld,stepCompanionRoute } from './afternoonCompanionRoute';

it('both final cooperation stations walk around the end of the trough without crossing its rails',()=>{
  for(const start of [new Vector3(1.7,0,1),new Vector3(.9,0,4.15)]){
    // The helm child's close bank starts at .9 m; first move outward before rounding the end.
    let position=creekRouteWorld(start),targets:readonly Vector3[]=creekCompanionExit(position);
    let crossed=false;
    for(let i=0;i<2500&&targets.length;i++){
      const previous=position,result=stepCompanionRoute(position,targets,1/60);position=result.position;targets=result.targets;
      assert.ok(position.distanceTo(previous)<=2.8/60+.00001);
      const local=creekRouteLocal(position);
      if(local.x<0){crossed=true;assert.ok(local.z>5.5||local.x< -1.5,'crossing only beyond trough end');}
    }
    assert.equal(targets.length,0);assert.ok(crossed);
    assert.ok(position.distanceTo(creekRouteWorld(new Vector3(-2,0,2.1)))<.001);
  }
});
it('pause and invalid time keep the route, large frames cannot teleport, exhausted paths stay still',()=>{
  const p=creekRouteWorld(new Vector3(1.7,0,1)),route=creekCompanionExit(p);
  for(const dt of [0,-1,NaN])assert.ok(stepCompanionRoute(p,route,dt).position.equals(p));
  assert.ok(stepCompanionRoute(p,route,100).position.distanceTo(p)<=.14+.000001);
  assert.ok(stepCompanionRoute(p,[],1).position.equals(p));
});

it('catches a sprinting player without jumping when the road wraps home',()=>{
  for (const fps of [24,60,120]){
    let angle=140;
    for(let i=1;i<=fps*32;i++){
      const player=(140+i*7.5*3/Math.PI/fps)%360;
      const next=approachCompanionAngle(angle,player,1/fps);
      assert.ok(Math.abs((next-angle+540)%360-180)*Math.PI/3<=11/fps+1e-6);
      assert.ok(Math.abs((next-player+540)%360-180)<2.5);
      angle=next;
    }
  }
});
it('story markers cannot substitute for the companion or interrupt a creek exit',()=>{
  const s=initialAfternoonStory();s.active=true;
  for(const node of ['backside','confession','ridge','return','promise','boat-done'] as const){
    s.node=node;
    assert.equal(companionReady(s,13,false),false);
    assert.equal(companionReady(s,2,true),false);
    assert.equal(companionReady(s,2,false),true);
  }
  s.node='greeting';assert.equal(companionReady(s,114,false),true);
});
