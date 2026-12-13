import {BufferGeometry,Group,Matrix4,Mesh,MeshStandardMaterial} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {kiteFoldAngles} from './afternoonStaging';

/** Only the settled home copy is baked; animated source/carry pivots stay intact. */
export function batchAfternoonHomeKite(root:Group,tailAngle:number){
  // React StrictMode can repeat the asset-ready effect on the same clone.
  // Its baked CPU geometry is still reusable after a GPU dispose/re-upload.
  if(root.userData.afternoonSettledBatch===true){
    const meshes=root.children.filter((object):object is Mesh=>object instanceof Mesh);
    return ()=>meshes.forEach(mesh=>mesh.geometry.dispose());
  }
  const fold=kiteFoldAngles(1),left=root.getObjectByName('left-paper'),right=root.getObjectByName('right-paper'),tail=root.getObjectByName('short-tail');
  if(!left||!right||!tail)throw new Error('Settled kite is missing authored pivots');
  left.rotation.y=fold[0];right.rotation.y=fold[1];tail.rotation.x=tailAngle;root.updateWorldMatrix(true,true);
  const inverse=new Matrix4().copy(root.matrixWorld).invert(),parts=new Map<MeshStandardMaterial,BufferGeometry[]>();
  root.traverse(object=>{
    if(!(object instanceof Mesh))return;
    const material=object.material;
    if(!(material instanceof MeshStandardMaterial)||material.map||material.vertexColors)throw new Error('Settled kite batching requires original untextured solid materials');
    const copy=object.geometry.clone(),geometry=copy.index?copy.toNonIndexed():copy;if(geometry!==copy)copy.dispose();
    geometry.applyMatrix4(new Matrix4().multiplyMatrices(inverse,object.matrixWorld));
    for(const name of Object.keys(geometry.attributes))if(name!=='position'&&name!=='normal')geometry.deleteAttribute(name);
    const bucket=parts.get(material)??[];bucket.push(geometry);parts.set(material,bucket);
  });
  const batches:Mesh[]=[];
  for(const [material,geometries] of parts){const geometry=mergeGeometries(geometries);geometries.forEach(g=>g.dispose());if(!geometry)throw new Error('Settled kite geometry cannot be merged');const mesh=new Mesh(geometry,material);mesh.name=`afternoon-home-kite-batch-${batches.length}`;mesh.castShadow=true;mesh.receiveShadow=true;batches.push(mesh);}
  root.clear();root.add(...batches);
  root.userData.afternoonSettledBatch=true;
  return ()=>batches.forEach(mesh=>mesh.geometry.dispose());
}
