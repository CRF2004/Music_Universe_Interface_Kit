import { useFrame } from '@react-three/fiber';
import { useAfternoonStoryStore } from '../state/useAfternoonStoryStore';
import { afternoonContactSnapshot } from './afternoonContactSnapshot';

export default function AfternoonCooperationController(){
  useFrame(({scene})=>{
    const store=useAfternoonStoryStore.getState();
    const result=afternoonContactSnapshot(scene,store.story);
    store.setCooperationReady(result.expected>0&&result.contacts.length===result.expected&&result.contacts.every(contact=>contact.error<.09));
  });
  return null;
}
