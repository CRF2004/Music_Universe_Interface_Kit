import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import { Group, Mesh, Vector3 } from 'three';
import { creekFlowing, creekMechanism } from '../project/afternoonCreek';
import { useAfternoonStoryStore } from '../state/useAfternoonStoryStore';
import { useWorldStore } from '../state/useWorldStore';

const up = new Vector3(0, 1, 0);
const hingeZ = -4.8, deckLength = 3.2;

// All moving parts reconstruct from the interaction state, including after reset.
export default function AfternoonCreekMechanism() {
  const wheel = useRef<Group>(null), bridge = useRef<Group>(null), weight = useRef<Mesh>(null), float = useRef<Mesh>(null);
  const rope = useRef<Mesh>(null), weightRope = useRef<Mesh>(null), ripples = useRef<Group>(null);
  const end = useRef(new Vector3()), start = useRef(new Vector3(-3.8, 2.65, hingeZ)), direction = useRef(new Vector3());
  const complete = useAfternoonStoryStore(s => s.story.creek.mode === 'complete');
  useFrame(() => {
    const s = useAfternoonStoryStore.getState().story, c = s.creek, m = creekMechanism(c);
    if (wheel.current) wheel.current.rotation.x = m.wheelAngle;
    if (bridge.current) bridge.current.rotation.x = m.bridgeAngle;
    if (weight.current) weight.current.position.y = m.counterweightY;
    if (float.current) float.current.position.y = .38 - m.opening * .17;
    if (rope.current) {
      end.current.set(-3.8, .28 + Math.sin(m.bridgeAngle) * deckLength, hingeZ - Math.cos(m.bridgeAngle) * deckLength);
      direction.current.copy(end.current).sub(start.current);
      rope.current.position.copy(start.current).add(end.current).multiplyScalar(.5);
      rope.current.scale.y = direction.current.length();
      rope.current.quaternion.setFromUnitVectors(up, direction.current.normalize());
    }
    if (weightRope.current) {
      weightRope.current.position.y = (2.65 + m.counterweightY) / 2;
      weightRope.current.scale.y = 2.65 - m.counterweightY;
    }
    if (ripples.current) {
      const flowing = s.facts.boatRole !== 'unset' && creekFlowing(c, s.facts.boatRole);
      ripples.current.visible = flowing;
      const travel = useWorldStore.getState().reducedEffects ? 0 : c.flowTravel * 1.7;
      ripples.current.children.forEach((ripple, i) => { ripple.position.z = -4.45 + ((travel + i * .9) % 8.8); });
    }
  });
  return <group name="afternoon-creek-mechanism">
    <group ref={ripples} name="afternoon-flow-ripples">
      {Array.from({ length: 10 }, (_, i) => <mesh key={i} position={[(i % 3 - 1) * .33, .3, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[.2, .055]} /><meshBasicMaterial color="#e4f0d6" transparent opacity={.75} /></mesh>)}
    </group>
    <mesh position={[1.4, .65, 3.7]}><boxGeometry args={[.17, 1.3, .19]} /><meshStandardMaterial color="#977254" /></mesh>
    <group position={[1.4, .85, 3.7]}>
      <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[.07, .07, 1.05, 8]} /><meshStandardMaterial color="#c7a568" /></mesh>
      <group ref={wheel} name="afternoon-waterwheel-rotor">
        {[-.24, .24].map(x => <mesh key={x} position={[x, 0, 0]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[.52, .045, 6, 16]} /><meshStandardMaterial color="#977254" /></mesh>)}
        {Array.from({ length: 8 }, (_, i) => <group key={i} rotation={[i * Math.PI / 4, 0, 0]}>
          <mesh position={[0, .27, 0]}><boxGeometry args={[.045, .54, .045]} /><meshStandardMaterial color="#ba946a" /></mesh>
          <mesh position={[0, .53, 0]}><boxGeometry args={[.62, .12, .19]} /><meshStandardMaterial color="#ba946a" /></mesh>
        </group>)}
      </group>
    </group>
    <mesh ref={float} name="afternoon-outlet-float" position={[0, .38, 3.65]}><boxGeometry args={[1.45, .12, .8]} /><meshStandardMaterial color="#cc7f68" /></mesh>
    <mesh position={[-.65, .4, 3.7]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[.025, .025, 1.3, 7]} /><meshStandardMaterial color="#c7a568" /></mesh>
    <mesh position={[-1.35, .4, -.55]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[.018, .018, 8.5, 6]} /><meshStandardMaterial color="#e5ce96" /></mesh>
    <mesh position={[-2.575, .4, hingeZ]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[.018, .018, 2.45, 6]} /><meshStandardMaterial color="#e5ce96" /></mesh>
    <mesh position={[-3.8, 1.525, hingeZ]}><cylinderGeometry args={[.018, .018, 2.25, 6]} /><meshStandardMaterial color="#e5ce96" /></mesh>
    <group position={[-3, .28, hingeZ]} ref={bridge} name="afternoon-return-bridge">
      {Array.from({ length: 11 }, (_, i) => <mesh key={i} position={[0, 0, -.15 - i * .29]} receiveShadow castShadow><boxGeometry args={[1.9, .13, .26]} /><meshStandardMaterial color={i % 2 ? '#ba946a' : '#a98761'} /></mesh>)}
      {[-.7, .7].map(x => <mesh key={x} position={[x, -.1, -1.6]}><boxGeometry args={[.11, .16, deckLength]} /><meshStandardMaterial color="#977254" /></mesh>)}
    </group>
    {[-3.8, -2.2].map(x => <mesh key={x} position={[x, 1.35, hingeZ]}><boxGeometry args={[.13, 2.7, .15]} /><meshStandardMaterial color="#977254" /></mesh>)}
    <mesh position={[-3, 2.65, hingeZ]}><boxGeometry args={[2, .15, .17]} /><meshStandardMaterial color="#977254" /></mesh>
    <mesh ref={rope} name="afternoon-bridge-rope"><cylinderGeometry args={[.018, .018, 1, 6]} /><meshStandardMaterial color="#e5ce96" /></mesh>
    <mesh ref={weightRope} position={[-4, 0, hingeZ]}><cylinderGeometry args={[.018, .018, 1, 6]} /><meshStandardMaterial color="#e5ce96" /></mesh>
    <mesh ref={weight} name="afternoon-bridge-counterweight" position={[-4, .55, hingeZ]}><boxGeometry args={[.3, .42, .3]} /><meshStandardMaterial color="#d0bea0" /></mesh>
    {complete && <RigidBody type="fixed" colliders={false}>
      <CuboidCollider args={[.95, .065, 1.6]} position={[-3, .28, hingeZ - 1.6]} />
      <group position={[-3, .12, -4.3]} rotation={[.35, 0, 0]}>
        <mesh receiveShadow><boxGeometry args={[1.9, .1, 1.1]} /><meshStandardMaterial color="#a98761" /></mesh><CuboidCollider args={[.95, .05, .55]} />
      </group>
      <group position={[-3, -.15, -8.8]} rotation={[-.5, 0, 0]}>
        <mesh receiveShadow><boxGeometry args={[1.9, .1, 1.8]} /><meshStandardMaterial color="#a98761" /></mesh><CuboidCollider args={[.95, .05, .9]} />
      </group>
    </RigidBody>}
  </group>;
}
