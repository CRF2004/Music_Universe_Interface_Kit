import type { AfternoonStoryState } from '../project/afternoonStory';

export type AfternoonSound = 'bell' | 'paper' | 'water' | 'rope';
export interface AfternoonSoundFrame {
  shots: Array<'bell' | 'paper'>;
  water: number;
  rope: number;
}
/** Only actual story edges make sounds. Source-time changes are not action events. */
export function afternoonSoundFrame(previous: AfternoonStoryState, next: AfternoonStoryState): AfternoonSoundFrame {
  const result: AfternoonSoundFrame = { shots: [], water: 0, rope: 0 };
  if (!previous.active || !next.active || next.history.length < previous.history.length) return result;
  const a=previous.hands,b=next.hands,advance=b.progress-a.progress;
  const progressing=a.mode==='working'&&(b.mode==='working'||b.mode==='confirm')&&a.kind===b.kind&&advance>0&&advance<.08;
  if (previous.node==='bell'&&a.mode==='confirm'&&next.node==='promise'&&previous.facts.ribbonOwner==='player'&&next.facts.ribbonOwner==='bell') result.shots.push('bell');
  if(previous.facts.mapOwner==='luggage'&&next.facts.mapOwner==='player'&&previous.node==='departure'&&next.node==='departure')result.shots.push('paper');
  if(progressing&&b.kind==='map'&&next.facts.promiseChoice==='cityMap'&&a.progress<=.7&&b.progress>.7)result.shots.push('paper');
  if(previous.node==='promise-action'&&a.mode==='confirm'&&next.node==='snack'&&next.facts.promise==='cityMap'&&previous.facts.promise==='unset')result.shots.push('paper');
  if(progressing&&b.kind==='pack'&&a.progress<.5&&b.progress>=.5)result.shots.push('paper');
  if(next.node==='boat-second'&&next.creek.mode==='playing'&&next.creek.flowTravel>previous.creek.flowTravel&&next.creek.flowTravel-previous.creek.flowTravel<.1)result.water=1;
  if(progressing&&b.kind&&['untangle','fly','pack'].includes(b.kind))result.rope=b.kind==='untangle'?.65:1;
  return result;
}
