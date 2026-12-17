import {useCallback,useEffect,useRef} from 'react';
import type {Group} from 'three';
import AfternoonAsset from './AfternoonAsset';
import {batchAfternoonHomeKite} from '../project/afternoonHomeKiteBatch';
import {afternoonKiteTailAngle} from '../project/afternoonChoreography';
import {afternoonKiteModel} from './afternoonModelContract';

export default function AfternoonHomeKite(){
  const release=useRef<(()=>void)|null>(null);
  const ready=useCallback((root:Group)=>{release.current?.();release.current=batchAfternoonHomeKite(root,afternoonKiteTailAngle(1.2));},[]);
  useEffect(()=>()=>{release.current?.();release.current=null;},[]);
  return <AfternoonAsset id={afternoonKiteModel.id} onReady={ready} fallback={null} />;
}
