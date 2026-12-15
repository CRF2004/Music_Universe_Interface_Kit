import { RigidBody, CuboidCollider } from '@react-three/rapier';
import { useEffect, useLayoutEffect, useRef } from 'react';
import { Color, InstancedMesh, Object3D, DoubleSide } from 'three';
import { useAfternoonStoryStore } from '../state/useAfternoonStoryStore';
import { afternoonFrame } from '../project/afternoonWhitebox';
import type { EchoSite } from '../project/afternoonEchoes';

// Open folds seen from both sides in the close shot.
const paperFaces = new Float32Array([-1,1].flatMap(side=>{
  const a=[-.48,.14,side*.19], b=[.48,.14,side*.19];
  const c=[-.28,0,0], d=[.28,0,0], peak=[0,.41,0], mid=[0,.13,side*.19];
  return [...a,...c,...d,...d,...b,...a,...c,...peak,...mid,...mid,...peak,...d];
}));
function FoldedLetter(){
  return <group position={[0,.42,.04]} rotation={[0,1.12,0]}>
    <mesh castShadow>
      <bufferGeometry onUpdate={g=>g.computeVertexNormals()}>
        <bufferAttribute attach="attributes-position" args={[paperFaces,3]}/>
      </bufferGeometry>
      <meshStandardMaterial color="#fff0cd" side={DoubleSide} flatShading/>
    </mesh>
    {[-1,1].map(i=><mesh key={i} position={[0,.14,i*.192]}>
      <boxGeometry args={[.96,.023,.012]}/><meshStandardMaterial color="#396778"/>
    </mesh>)}
  </group>;
}

export function AutumnRoad() {
  const leaves=useRef<InstancedMesh>(null);
  const windows=useRef<InstancedMesh>(null);
  const towers=useRef<InstancedMesh>(null);
  useLayoutEffect(()=>{
    const temp=new Object3D();
    for(let i=0;i<720;i++){
      const frame=afternoonFrame(i*.5+Math.sin(i)*1.8,Math.sin(i*13.4)*5,.065);
      temp.position.copy(frame.position);
      temp.quaternion.copy(frame.quaternion);
      temp.rotateY(i*14.37);
      temp.scale.set(.063,.016,.14+.05*Math.cos(i));
      temp.updateMatrix();
      leaves.current?.setMatrixAt(i,temp.matrix);
      leaves.current?.setColorAt(i,new Color(['#b84527','#eb9a35','#ffcb52','#903f2e'][i%4]));
    }
    for(let i=0;i<32;i++){
      const height=4+6*Math.sin(i*4.3)**2;
      const frame=afternoonFrame(286+i*.87,19+Math.cos(i*12)*3,height/2-.4);
      temp.position.copy(frame.position);
      temp.quaternion.copy(frame.quaternion);
      temp.scale.set(1.3,height,1.4);
      temp.updateMatrix();
      towers.current?.setMatrixAt(i,temp.matrix);
      towers.current?.setColorAt(i,new Color(i%2?'#918394':'#b3a5a1'));
      for(let j=0;j<18;j++){
        temp.position.copy(frame.position);
        temp.translateY(height*(.39-.14*Math.floor(j/3)));
        temp.translateX(-.656);
        temp.translateZ(.37*(j%3-1));
        temp.scale.set(.02,.19,.21);
        temp.updateMatrix();
        windows.current?.setMatrixAt(i*18+j,temp.matrix);
        windows.current?.setColorAt(i*18+j,new Color(Math.sin(i*35+j*21)>.38?'#ffde94':'#766c78'));
      }
    }
  },[]);
  return <>
    <instancedMesh ref={leaves} args={[undefined,undefined,720]}><octahedronGeometry/><meshStandardMaterial/></instancedMesh>
    <instancedMesh ref={windows} args={[undefined,undefined,576]}><boxGeometry/><meshBasicMaterial/></instancedMesh>
    <instancedMesh ref={towers} args={[undefined,undefined,32]}><boxGeometry/><meshStandardMaterial/></instancedMesh>
  </>;
}

function Carton({x,z,size}:{x:number;z:number;size:number}) {
  return <group position={[x,0,z]} scale={size}>
    <mesh position={[0,.38,0]} castShadow receiveShadow><boxGeometry args={[1,.76,.8]}/><meshStandardMaterial color="#a98052"/></mesh>
    <mesh position={[0,.39,0]}><boxGeometry args={[.14,.76,.81]}/><meshStandardMaterial color="#efd297"/></mesh>
    <mesh position={[.23,.48,.407]}><boxGeometry args={[.26,.15,.01]}/><meshStandardMaterial color="#fff3d5"/></mesh>
    {[.5,.46].map(y=><mesh key={y} position={[.22,y,.416]}><boxGeometry args={[.17,.013,.005]}/><meshBasicMaterial color="#544839"/></mesh>)}
  </group>;
}

export default function PresentDayObjects({site}:{site:EchoSite}) {
  const {open,dial,fold,inspecting,letters}=useAfternoonStoryStore(s=>s.story.echoes);
  const drag=useRef<{x:number;y:number;start:number}|null>(null);
  useEffect(()=>{
    if(!inspecting||open!=='home'||site!=='home')return;
    const move=(event:PointerEvent)=>{
      const d=drag.current;
      if(!d||!event.buttons)return;
      const target=Math.max(0,Math.min(10,d.start+Math.round((event.clientX-d.x+d.y-event.clientY)/12)));
      const store=useAfternoonStoryStore.getState();
      const steps=target-store.story.echoes.dial;
      for(let i=0;i<Math.abs(steps);i++)store.echo(steps>0?'right':'left');
    };
    const stop=()=>{drag.current=null;};
    window.addEventListener('pointermove',move);
    window.addEventListener('pointerup',stop);
    window.addEventListener('blur',stop);
    return ()=>{stop();window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',stop);window.removeEventListener('blur',stop);};
  },[inspecting,open,site]);
  const angle=inspecting && open==='kite' ? dial*Math.PI/4 : 0;
  const frame = site==='home'?afternoonFrame(0,-4.8):site==='stream'?afternoonFrame(140,3.05):afternoonFrame(210,-2);
  return <group name={'today-'+site} position={frame.position} quaternion={frame.quaternion}>
    <RigidBody type="fixed" colliders={false}>
      {site==='home'?<>
        <CuboidCollider position={[0,.44,4.35]} args={[.82,.42,.75]}/>
        <CuboidCollider position={[1.2,.38,2.4]} args={[.47,.38,.37]}/>
      </>:site==='stream'?<CuboidCollider position={[0,.34,0]} args={[.73,.33,.36]}/>:
        <CuboidCollider position={[0,1,0]} args={[.11,1,.11]}/>}
    </RigidBody>
    {site==='home' ? <>
      <Carton x={1.2} z={2.4} size={.95}/><Carton x={-.55} z={2.18} size={.86}/>
      <Carton x={-.72} z={-.87} size={.92}/>
      {[0,1,2].map(i=><group key={i} position={[.13-i*.066,.747+i*.009,letters>i?4.89:4.57]} rotation={[0,(i-1)*.24,0]}>
        <mesh><boxGeometry args={[.55,.009,.32]}/><meshStandardMaterial color="#ffe6b5"/></mesh>
        <mesh position={[.19,.006,-.08]}><boxGeometry args={[.09,.003,.1]}/><meshStandardMaterial color="#bd5534"/></mesh>
        {[0,1,2].map(row=><mesh key={row} position={[-.05,.006,row*.054-.035]}>
          <boxGeometry args={[.26-row*.04,.003,.009]}/><meshStandardMaterial color="#574038"/>
        </mesh>)}
      </group>)}
      <group position={[.35,1.07,4.35]} rotation={[0,.32,0]}>
        <mesh castShadow><boxGeometry args={[.99,.61,.33]}/><meshStandardMaterial color="#744532"/></mesh>
        <mesh position={[0,0,.17]}><boxGeometry args={[.92,.53,.025]}/><meshStandardMaterial color="#dc9c55"/></mesh>
        <mesh position={[-.2,0,.19]} rotation={[Math.PI/2,0,0]}><cylinderGeometry args={[.21,.21,.02,24]}/><meshStandardMaterial color="#453c37"/></mesh>
        {[-3,-2,-1,0,1,2,3].map(i=><mesh key={i} position={[-.2,i*.05,.207]}><boxGeometry args={[.38-.026*Math.abs(i),.012,.01]}/><meshStandardMaterial color="#c38a50"/></mesh>)}
        <mesh position={[.23,.105,.2]}><boxGeometry args={[.35,.105,.012]}/><meshBasicMaterial color="#ffe1a0"/></mesh>
        <mesh position={[.08+.03*dial,.105,.21]}><boxGeometry args={[.014,.1,.016]}/><meshBasicMaterial color="#c63425"/></mesh>
        <mesh position={[.089,.191,.21]}><sphereGeometry args={[.026,10,8]}/><meshBasicMaterial color={dial===7?'#bdff81':'#9c5531'}/></mesh>
        <mesh position={[.29,.18,.21]}><octahedronGeometry args={[.029]}/><meshBasicMaterial color="#c63425"/></mesh>
        {[.14,.33].map(x=><group key={x} position={[x,-.11,.212]} rotation={[0,0,2-dial*.4]}
          onPointerDown={event=>{
            if(!inspecting||open!=='home')return;
            event.stopPropagation();
            drag.current={x:event.clientX,y:event.clientY,start:dial};
          }}>
          <mesh rotation={[Math.PI/2,0,0]}><cylinderGeometry args={[.074,.074,.06,20]}/><meshStandardMaterial color="#513b32"/></mesh>
          <mesh position={[0,.036,.032]}><boxGeometry args={[.012,.05,.005]}/><meshBasicMaterial color="#ffdc89"/></mesh>
        </group>)}
        <mesh position={[0,.32,0]}><boxGeometry args={[.48,.055,.09]}/><meshStandardMaterial color="#3b3731"/></mesh>
      </group>
      <group position={[-.48,.83,4.35]}>
        {[0,.075,.15].map(y=><mesh key={y} position={[0,y,0]} castShadow>
          <cylinderGeometry args={[.275,.135,.18,24,1,true]}/><meshStandardMaterial color="#fff8e3" side={2}/>
        </mesh>)}
        <mesh position={[0,.23,0]} rotation={[Math.PI/2,0,0]}><torusGeometry args={[.27,.017,6,32,5.96]}/><meshStandardMaterial color="#355487"/></mesh>
        <mesh><cylinderGeometry args={[.145,.14,.015,24]}/><meshStandardMaterial color="#e7dcc3"/></mesh>
      </group>
    </> : site==='stream' ? <group position={[0,.35,0]} rotation={[0,.3,0]}>
      <group position={[0,-.32,0]} rotation={[0,-.3,0]}>
        <mesh receiveShadow><boxGeometry args={[2,.12,10]}/><meshStandardMaterial color="#987451"/></mesh>
        {[-1,1].map(i=><mesh key={i} position={[i,.09,0]}><boxGeometry args={[.21,.29,10]}/><meshStandardMaterial color="#baa688"/></mesh>)}
        {Array.from({length:14},(_,i)=><mesh key={i} position={[.7*Math.sin(i*9),.1,(i-7)*.67]} scale={[.3,.15,.4]}>
          <dodecahedronGeometry/><meshStandardMaterial color={i%2?'#8e765f':'#bc9161'}/></mesh>)}
      </group>
      {[-1,0,1].map(i=><mesh key={i} position={[.52*i,0,0]} scale={[.56,.42,.58]} castShadow>
        <dodecahedronGeometry/><meshStandardMaterial color={i?'#777766':'#918e78'}/></mesh>)}
      {fold===2 ? <FoldedLetter/> :
      <group position={[0,.41,.04]} rotation={[.18,.3,0]} scale={[1,1,fold===1?.5:1]}>
        <mesh><boxGeometry args={[.62,.02,.44]}/><meshStandardMaterial color="#ffe7b3"/></mesh>
        {[0,1,2,3].map(i=><mesh key={i} position={[-.06,.014,i*.067-.13]}><boxGeometry args={[i===3?.14:.36,.008,.009]}/><meshBasicMaterial color="#635040"/></mesh>)}
      </group>}
    </group> : <group position={[0,1,0]} rotation={[0,angle,0]}>
      {[0,1,2].map(i=><mesh key={i} position={[0,.06+i*.09,-.098]} rotation={[0,0,.15]}><boxGeometry args={[.114,.024,.021]}/><meshBasicMaterial color="#ffe19a"/></mesh>)}
      <mesh castShadow><cylinderGeometry args={[.08,.12,2,8]}/><meshStandardMaterial color="#785d43"/></mesh>
      {[1,-1].map(i=><mesh key={i} position={[i*.145,.55,.06]} rotation={[0,.16,i*.29]} castShadow>
        <boxGeometry args={[.14,1.02,.035]}/><meshStandardMaterial color="#d74223"/></mesh>)}
      <mesh position={[0,.94,0]}><sphereGeometry args={[.155,10,6]}/><meshStandardMaterial color="#c64832"/></mesh>
    </group>}
  </group>;
}
