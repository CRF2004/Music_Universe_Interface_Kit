import { useCallback, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Group, Object3D } from 'three';
import AfternoonAsset from './AfternoonAsset';
import { kiteFoldAngles } from '../project/afternoonStaging';

export default function AfternoonFoldableKite({ fold=0, tailAngle=0 }: { fold?: number; tailAngle?: number }) {
  const left=useRef<Object3D | undefined>(undefined),right=useRef<Object3D | undefined>(undefined);
  const tail=useRef<Object3D | undefined>(undefined);
  const ready=useCallback((instance:Group)=>{left.current=instance.getObjectByName('left-paper');right.current=instance.getObjectByName('right-paper');tail.current=instance.getObjectByName('short-tail');},[]);
  useFrame(()=>{const angles=kiteFoldAngles(fold);if(left.current)left.current.rotation.y=angles[0];if(right.current)right.current.rotation.y=angles[1];if(tail.current)tail.current.rotation.x=tailAngle;});
  return <AfternoonAsset id="afternoon-kite-foldable" onReady={ready} fallback={null} />;
}
