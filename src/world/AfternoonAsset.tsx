import { Suspense, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useGLTF } from '@react-three/drei';
import { Material, Mesh } from 'three';
import { useRuntimeAsset } from '../assets/runtimeAssetManifest';
import { InteractionAssetBoundary } from '../interaction/RuntimeInteractionVisual';
import { afternoonRelease } from '../project/afternoonEntry';
import { useAfternoonSceneLoading } from './afternoonSceneLoading';

function Model({ url, id, onReady }: { url: string; id: string; onReady?: (instance: import('three').Group) => void }) {
  const { scene, animations } = useGLTF(url);
  const instance = useMemo(() => {
    const clone = scene.clone(true);
    clone.animations = animations;
    clone.traverse(object => { if (object instanceof Mesh) {
      object.castShadow = id !== 'afternoon-meadow'; object.receiveShadow = true;
      if (id === 'afternoon-meadow') {
        const offset = (material: Material) => {
          const copy = material.clone(); copy.polygonOffset = true; copy.polygonOffsetFactor = -4; copy.polygonOffsetUnits = -4; return copy;
        };
        object.material = Array.isArray(object.material) ? object.material.map(offset) : offset(object.material);
      }
    } });
    return clone;
  }, [scene, animations, id]);
  useEffect(() => () => {
    if (id !== 'afternoon-meadow') return;
    instance.traverse(object => { if (object instanceof Mesh) for (const material of Array.isArray(object.material) ? object.material : [object.material]) material.dispose(); });
  }, [instance, id]);
  useEffect(() => { onReady?.(instance); }, [instance, onReady]);
  useEffect(() => {
    if (afternoonRelease) useAfternoonSceneLoading.getState().report(id, 'ready');
  }, [id]);
  return <primitive object={instance} name={`${id}-model`} dispose={null} userData={{ cameraOccluder: false }} />;
}
export default function AfternoonAsset({ id, fallback, fallbackFactory, onReady }: { id: string; fallback: ReactNode; fallbackFactory?: (retry:()=>void)=>ReactNode; onReady?: (instance: import('three').Group) => void }) {
  const [generation,setGeneration]=useState(0);
  const asset = useRuntimeAsset(id, 'model', generation);
  useEffect(() => {
    if (afternoonRelease && asset.status === 'error') {
      useAfternoonSceneLoading.getState().report(id, 'error');
    }
  }, [asset.status, id]);
  const retry=()=>{if(asset.status==='ready')useGLTF.clear(asset.asset.url);setGeneration(n=>n+1);};
  const content=fallbackFactory?fallbackFactory(retry):fallback;
  if (asset.status !== 'ready') return <>{content}</>;
  return <InteractionAssetBoundary
    key={`${id}:${generation}`}
    assetId={id}
    onError={afternoonRelease ? () => useAfternoonSceneLoading.getState().report(id, 'error') : undefined}
    fallback={<>{content}</>}
  >
    <Suspense fallback={content}><Model url={asset.asset.url} id={id} onReady={onReady} /></Suspense>
  </InteractionAssetBoundary>;
}
