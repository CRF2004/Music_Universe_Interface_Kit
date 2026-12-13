import {it} from 'node:test';
import assert from 'node:assert/strict';
import {Box3,BoxGeometry,Group,Mesh,MeshStandardMaterial,Vector3} from 'three';
import {batchAfternoonHomeKite} from './afternoonHomeKiteBatch';
import {kiteFoldAngles} from './afternoonStaging';

it('settled kite batches preserve transformed folded bounds, triangles, colors and source resources',()=>{
  const source=new Group(),geometry=new BoxGeometry(.4,.8,.03),red=new MeshStandardMaterial({color:'#c65a52'}),wood=new MeshStandardMaterial({color:'#977254'});
  for(const [i,name] of ['left-paper','right-paper','short-tail'].entries()){
    const pivot=new Group();pivot.name=name;pivot.position.set(.1*i,-.2*i,0);
    for(let j=0;j<2;j++){const mesh=new Mesh(geometry,j?red:wood);mesh.position.set(.2*j,.15*j,.04*j);pivot.add(mesh);}source.add(pivot);
  }
  source.position.set(3,4,-1);source.rotation.y=.4;source.scale.setScalar(.65);
  const baked=source.clone(true),expected=source.clone(true),angles=kiteFoldAngles(1);
  expected.getObjectByName('left-paper')!.rotation.y=angles[0];expected.getObjectByName('right-paper')!.rotation.y=angles[1];expected.getObjectByName('short-tail')!.rotation.x=-.7;
  const bounds=new Box3().setFromObject(expected,true),dispose=batchAfternoonHomeKite(baked,-.7),after=new Box3().setFromObject(baked,true);
  assert.ok(bounds.min.distanceTo(after.min)<1e-6&&bounds.max.distanceTo(after.max)<1e-6);
  assert.equal(baked.children.length,2);assert.equal(source.children.length,3);assert.equal(geometry.index?.count,36);
  let triangles=0;for(const object of baked.children){assert.ok(object instanceof Mesh);assert.ok(object.material===red||object.material===wood);assert.ok(object.castShadow&&object.receiveShadow);triangles+=object.geometry.getAttribute('position').count/3;}
  assert.equal(triangles,72);assert.ok(new Box3().setFromObject(baked).getSize(new Vector3()).length()>0);dispose();
  const repeated=batchAfternoonHomeKite(baked,-.7);assert.equal(baked.children.length,2);assert.ok(new Box3().setFromObject(baked,true).min.distanceTo(bounds.min)<1e-6);repeated();
  assert.equal(geometry.getAttribute('position').count,24);geometry.dispose();red.dispose();wood.dispose();
});
