import { useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { Group, Mesh, Vector3 } from 'three';
import AfternoonAsset from './AfternoonAsset';

// The cottage is baked into a single indexed mesh. Replace the complete
// tabletop, including the baked plates and runner (scripts/build-afternoon-home.py).
function emptyTable(home: Group | null) {
  const mesh=home?.getObjectByProperty('isMesh',true);
  if (!(mesh instanceof Mesh) || !mesh.geometry.index) return null;
  const summer=mesh.geometry;
  const position=summer.getAttribute('position');
  const index=summer.index;
  // Meshopt quantization stores positions in normalized mesh space.
  mesh.updateMatrix();
  const center = new Vector3();
  const keep:number[]=[];
  for(let i=0;i<index.count;i+=3) {
    const a=index.getX(i),b=index.getX(i+1),c=index.getX(i+2);
    const x=(position.getX(a)+position.getX(b)+position.getX(c))/3;
    const y=Math.max(position.getY(a),position.getY(b),position.getY(c));
    const z=(position.getZ(a)+position.getZ(b)+position.getZ(c))/3;
    center.set(x,y,z).applyMatrix4(mesh.matrix);
    if(center.x>3.54 && center.x<5.16 && center.y>.715 && center.y<1.21 && center.z>-1.92 && center.z<.03) continue;
    keep.push(a,b,c);
  }
  const today=summer.clone();
  today.setIndex(keep);
  return {mesh,summer,today};
}
export default function AfternoonHouse({today}:{today:boolean}) {
  const [home,setHome]=useState<Group|null>(null);
  const model=useMemo(()=>emptyTable(home),[home]);
  useLayoutEffect(()=>{
    if(!model)return;
    model.mesh.geometry=today?model.today:model.summer;
    return ()=>{model.mesh.geometry=model.summer;};
  },[model,today]);
  useEffect(()=>()=>model?.today.dispose(),[model]);
  return <>
    {today && model && <mesh position={[4.35,.675,-.9]} castShadow receiveShadow>
      <boxGeometry args={[1.51,.11,1.71]}/><meshStandardMaterial color="#a47d5b"/>
    </mesh>}
    <AfternoonAsset id="afternoon-home"  onReady={setHome} fallback={<mesh position={[0,2,0]}><boxGeometry args={[5,4,4]}/><meshStandardMaterial color="#f0dec0"/></mesh>}/>
  </>;
}
