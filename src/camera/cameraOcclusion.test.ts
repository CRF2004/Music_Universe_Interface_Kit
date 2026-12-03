import { it } from 'node:test';
import assert from 'node:assert/strict';
import { BoxGeometry, Group, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { collectCameraOccluders } from './cameraOcclusion';
it('excluded and hidden subtrees never perform triangle raycasts while walls still do', () => {
  const scene=new Group(),excluded=new Group(),hidden=new Group();excluded.userData.cameraOccluder=false;hidden.visible=false;
  let ignored=0,tested=0;
  const scenery=new Mesh(),invisible=new Mesh(),wall=new Mesh(new BoxGeometry(),new MeshBasicMaterial());
  scenery.raycast=()=>{ignored++;};invisible.raycast=()=>{ignored++;};wall.raycast=()=>{tested++;};
  excluded.add(scenery);hidden.add(invisible);scene.add(excluded,hidden,wall);
  const reusable: Mesh[]=[];assert.equal(collectCameraOccluders(scene,reusable),reusable);assert.deepEqual(reusable,[wall]);
  new Raycaster(new Vector3(0,0,3),new Vector3(0,0,-1)).intersectObjects(reusable,false);
  assert.equal(ignored,0);assert.equal(tested,1);
  scene.remove(wall);assert.equal(collectCameraOccluders(scene,reusable).length,0);
  wall.geometry.dispose();wall.material.dispose();
});
