import { useLayoutEffect, useRef } from 'react';
import { Color, InstancedMesh, Object3D } from 'three';
import { afternoonFrame } from '../project/afternoonWhitebox';

// Low folded leaves, with clusters of paper daisies framing the path.
// Leave the crossing, work stations and the tea deck clear.
const beds = [[353,-3.1],[354,-2.95],[4,-3.6],[5,-3.8],[27,-2.6],[33,-2.6],
  [72,3.3],[78,3.2],[102,-3],[132,3],[148,3],[179,-3],[204,-3.1],[217,-3],
  [250,3],[282,-3],[288,-3],[318,3],[342,-3]];

export default function AfternoonGarden() {
  const flowers=useRef<InstancedMesh>(null);
  useLayoutEffect(()=>{
    const mesh=flowers.current;
    if(!mesh)return;
    const part=new Object3D(),color=new Color();
    let count=0;
    for(const [angle,lateral] of beds)for(let i=0;i<9;i++){
      const seed=angle+i*2.4;
      const frame=afternoonFrame(angle+.12*(i-4),lateral+.26*Math.sin(seed));
      const height=.22+.08*Math.cos(seed);
      function piece(x:number,y:number,w:number,h:number,tilt:number,paint:string){
        part.position.set(x,y,0).applyQuaternion(frame.quaternion).add(frame.position);
        part.quaternion.copy(frame.quaternion);
        part.rotateZ(tilt);
        part.scale.set(w,h,w);
        part.updateMatrix();
        mesh!.setMatrixAt(count,part.matrix);
        mesh!.setColorAt(count++,color.set(paint));
      }
      piece(-.055,.07,.062,.15,.62,'#759962');
      piece(.055,.07,.06,.15,-.62,'#aec36b');
      piece(0,height/2,.018,height/2+.02,0,'#708853');
      for(let j=0;j<5;j++){
        const a=seed+j*Math.PI*.4;
        piece(.05*Math.sin(a),height+.05*Math.cos(a),.032,.052,-a,i%3?'#fff0ba':'#ed9775');
      }
      piece(0,height,.044,.044,0,'#f4bc50');
    }
    mesh.instanceMatrix.needsUpdate=true;
    if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
    mesh.computeBoundingSphere();
  },[]);
  return <instancedMesh ref={flowers} args={[undefined,undefined,beds.length*81]} name="afternoon-paper-garden" raycast={()=>undefined}>
    <octahedronGeometry/><meshStandardMaterial roughness={1}/>
  </instancedMesh>;
}
