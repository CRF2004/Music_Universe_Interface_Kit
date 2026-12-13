import { afternoonFrame } from '../project/afternoonWhitebox';
import type { EchoSite } from '../project/afternoonEchoes';

function Carton({x,z,size}:{x:number;z:number;size:number}) {
  return <group position={[x,0,z]} scale={size}>
    <mesh position={[0,.38,0]} castShadow receiveShadow><boxGeometry args={[1,.76,.8]}/><meshStandardMaterial color="#a98052"/></mesh>
    <mesh position={[0,.39,0]}><boxGeometry args={[.14,.76,.81]}/><meshStandardMaterial color="#efd297"/></mesh>
    <mesh position={[.23,.48,.407]}><boxGeometry args={[.26,.15,.01]}/><meshStandardMaterial color="#fff3d5"/></mesh>
    {[.5,.46].map(y=><mesh key={y} position={[.22,y,.416]}><boxGeometry args={[.17,.013,.005]}/><meshBasicMaterial color="#544839"/></mesh>)}
  </group>;
}

export default function PresentDayObjects({site}:{site:EchoSite}) {
  const frame = site==='home'?afternoonFrame(0,-4.8):site==='stream'?afternoonFrame(140,1.45):afternoonFrame(210,-2);
  return <group name={'today-'+site} position={frame.position} quaternion={frame.quaternion}>
    {site==='home' ? <>
      <Carton x={1.2} z={2.4} size={.95}/><Carton x={-.55} z={2.18} size={.86}/>
      <Carton x={-.72} z={-.87} size={.92}/>
      <group position={[-.2,.83,4.35]}>
        {[0,.075,.15].map(y=><mesh key={y} position={[0,y,0]} castShadow>
          <cylinderGeometry args={[.275,.135,.18,24,1,true]}/><meshStandardMaterial color="#fff8e3" side={2}/>
        </mesh>)}
        <mesh position={[0,.23,0]} rotation={[Math.PI/2,0,0]}><torusGeometry args={[.27,.017,6,32,5.96]}/><meshStandardMaterial color="#355487"/></mesh>
        <mesh><cylinderGeometry args={[.145,.14,.015,24]}/><meshStandardMaterial color="#e7dcc3"/></mesh>
      </group>
    </> : site==='stream' ? <group position={[0,.35,0]} rotation={[0,.3,0]}>
      {[-1,0,1].map(i=><mesh key={i} position={[.52*i,0,0]} scale={[.56,.42,.58]} castShadow>
        <dodecahedronGeometry/><meshStandardMaterial color={i?'#777766':'#918e78'}/></mesh>)}
      <group position={[0,.41,.04]} rotation={[.18,.3,0]}>
        <mesh><boxGeometry args={[.62,.02,.44]}/><meshStandardMaterial color="#ffe7b3"/></mesh>
        {[0,1,2,3].map(i=><mesh key={i} position={[-.06,.014,i*.067-.13]}><boxGeometry args={[i===3?.14:.36,.008,.009]}/><meshBasicMaterial color="#635040"/></mesh>)}
      </group>
    </group> : <group position={[0,1,0]}>
      <mesh castShadow><cylinderGeometry args={[.08,.12,2,8]}/><meshStandardMaterial color="#785d43"/></mesh>
      {[1,-1].map(i=><mesh key={i} position={[i*.145,.55,.06]} rotation={[0,.16,i*.29]} castShadow>
        <boxGeometry args={[.14,1.02,.035]}/><meshStandardMaterial color="#d74223"/></mesh>)}
      <mesh position={[0,.94,0]}><sphereGeometry args={[.155,10,6]}/><meshStandardMaterial color="#c64832"/></mesh>
    </group>}
  </group>;
}
