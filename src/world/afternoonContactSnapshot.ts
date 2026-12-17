import { Object3D, Vector3 } from 'three';
import type { AfternoonStoryState } from '../project/afternoonStory';
import { afternoonCooperationStage, type AfternoonHand } from '../project/afternoonChoreography';
import { afternoonPalm } from '../project/afternoonArm';
import type { AfternoonPerson } from '../project/afternoonStaging';
import { afternoonCarriedKiteName, afternoonCharacterName, afternoonKiteModel } from './afternoonModelContract';

export interface AfternoonContactSnapshot { person: AfternoonPerson; hand: AfternoonHand; error: number; position: number[]; target: number[] }
export function afternoonContactSnapshot(scene:Object3D,story:AfternoonStoryState) {
  const stage=afternoonCooperationStage(story),contacts:AfternoonContactSnapshot[]=[];
  if(!stage){
    const child=scene.getObjectByName(afternoonCharacterName('xiaoman')),carried=child?.getObjectByName(afternoonCarriedKiteName);
    const paper=carried?.getObjectByName(afternoonKiteModel.left),forearm=child?.getObjectByName('left-forearm');
    if(!carried)return {expected:0,contacts};
    if(paper&&forearm){
      paper.updateWorldMatrix(true,false);forearm.updateWorldMatrix(true,false);
      const target=paper.localToWorld(new Vector3(-.1,-1.08,0));
      const position=afternoonPalm.clone().applyMatrix4(forearm.matrixWorld);
      contacts.push({person:'xiaoman',hand:'left',error:position.distanceTo(target),position:position.toArray(),target:target.toArray()});
    }
    return {expected:1,contacts};
  }
  let expected=0;
  for(const person of ['player','xiaoman','grandfather'] as const){
    const actor=stage.actors[person];if(!actor)continue;
    const root=scene.getObjectByName(afternoonCharacterName(person));
    for(const hand of ['left','right'] as const){
      const contact=actor.hands[hand];if(!contact)continue;expected++;
      const forearm=root?.getObjectByName(`${hand}-forearm`);if(!forearm)continue;
      forearm.updateWorldMatrix(true,false);
      const position=afternoonPalm.clone().applyMatrix4(forearm.matrixWorld);
      contacts.push({person,hand,error:position.distanceTo(contact.target),position:position.toArray(),target:contact.target.toArray()});
    }
  }
  return {expected,contacts};
}
