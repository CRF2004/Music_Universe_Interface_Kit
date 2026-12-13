import { it } from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { creekCompanionExit,creekRouteLocal,creekRouteWorld,stepCompanionRoute } from './afternoonCompanionRoute';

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
