import { AnimationClip, MathUtils, Object3D, Quaternion, QuaternionLinearInterpolant } from 'three';
import { companionBeat } from '../project/afternoonBreeze';
import type { AfternoonPerson } from '../project/afternoonStaging';
import { afternoonStoryPresentation, type AfternoonStoryState } from '../project/afternoonStory';

type Parts = Record<string, Object3D>;

// Sample only rotation channels. Pose constraints and hand-held props are
// applied afterwards, so a clip can never move a contact or the physics root.
function bindPose(clip: AnimationClip, parts: Parts) {
  const channels = clip.tracks.flatMap(track => {
    const name = track.name.replace(/\.quaternion$/, '');
    const pivot = parts[name];
    if (!pivot || !track.name.endsWith('.quaternion') || track.getValueSize() !== 4) return [];
    const buffer = new Float32Array(4);
    const curve = new QuaternionLinearInterpolant(track.times, track.values, 4, buffer);
    return [{ pivot, buffer, curve }];
  });
  const rotation = new Quaternion();
  return (progress: number, weight: number) => {
    if (!weight) return;
    for (const { pivot, curve, buffer } of channels) {
      curve.evaluate(progress * clip.duration);
      pivot.quaternion.slerp(rotation.fromArray(buffer), weight);
    }
  };
}

export function bindCast(kind: AfternoonPerson, parts: Parts, clips: AnimationClip[]) {
  const poses = new Map(clips.map(clip => [clip.name, bindPose(clip, parts)]));
  const walk = poses.get('Walk'), greet = poses.get('Greet'), sit = poses.get('Sit');
  if (!walk || !greet || !sit) return null; // Code-built recovery rig.
  const phase = kind === 'xiaoman' ? 1.6 : kind === 'grandfather' ? 2.8 : 0;
  let age = 0, cycle = 0, movement = 0, seat = 0, greeting = 1, shy = 0;
  let waiting=0;
  let lastCue = '';
  return (story: AfternoonStoryState, dt: number, speed: number, seated: boolean,
    dialogue: boolean, near: boolean, reduced: boolean, busy: boolean, crouching: boolean) => {
    if (!story.active) {
      age = cycle = movement = seat = shy = 0;
      greeting = 1;
      lastCue = '';
    } else age += dt;
    const isChild = kind === 'xiaoman';
    const speaking = dialogue && kind !== 'player' && afternoonStoryPresentation(story).target === kind;
    const confession = isChild && story.node === 'confession';
    const welcome = near && (kind === 'grandfather' && ['greeting','return'].includes(story.node)
      || isChild && ['departure','boat'].includes(story.node) && story.facts.mapOwner === 'player');
    const cue = welcome ? 'welcome' : kind === 'player' && dialogue ? story.node : '';
    if (story.active && cue && cue !== lastCue && !busy) greeting = 0;
    lastCue = cue;
    if (busy || reduced || seated || confession) greeting = 1;
    greeting = Math.min(1, greeting + dt / (isChild ? 1.45 : 1.8));
    const damping = 1-Math.exp(-12*dt);
    movement += ((seated || reduced || !story.active ? 0 : Math.min(1,speed/1.5))-movement)*damping;
    cycle = (cycle + dt*Math.min(isChild ? 2.5 : 2, speed/(isChild ? .73 : .94)))%1;
    seat = seated ? reduced ? 1 : Math.min(1,seat+dt/.67) : 0;
    shy += ((confession ? 1 : 0)-shy)*damping;

    const time = age + phase;
    const breath = reduced ? 0 : Math.sin(time*2.4);
    parts.head.rotation.set(.026*breath+.27*shy+(busy ? .17 : 0), -.18*shy,
      (isChild ? -.065 : .018)*breath+.09*shy);
    parts.torso.rotation.set((kind === 'grandfather' ? .075 : 0)+.07*shy+.018*breath,0,0);
    if (!crouching && !reduced) walk(cycle, movement);
    if (greeting < 1) greet(greeting, MathUtils.smoothstep(1-greeting,0,.16));
    if (seat > 0) {
      sit(MathUtils.smoothstep(seat,0,1), 1);
      if(!reduced)parts.torso.rotation.x+=.14*Math.sin(Math.PI*seat);
    }

    const idle=isChild && story.active && story.facts.boatShared && !story.location &&
      !story.echoes.open && !busy && !seated && !reduced && !dialogue && speed<.28;
    waiting=idle?waiting+dt:0;
    const beat=companionBeat(waiting,0,false);
    if(beat==='stoop' && parts['right-arm']){
      const bend=Math.sin(Math.PI*((waiting-1.35)%12-2)/3);
      parts.head.rotation.x+=.44*bend;
      parts.torso.rotation.x+=.34*bend;
      parts['right-arm'].rotation.x-=.64*bend;
    }else if(beat==='point'){
      const reach=Math.sin(Math.PI*((waiting-1.35)%12-8)/4);
      parts.head.rotation.y-=.5*reach;
      parts['right-arm'].rotation.set(-1.7*reach,0,.56*reach);
    }else if(beat==='look')parts.head.rotation.y+=.4*Math.sin(waiting*2);
    if(isChild && movement>.2 && !busy && !reduced && !seated){
      parts.torso.rotation.x+=.1*movement;
      parts.head.rotation.z+=.055*Math.sin(cycle*2*Math.PI)*movement;
    }

    // Eyelids and mouth pivot around their own local centers.
    const blink = Math.abs(time % (isChild ? 3.3 : 4.1) - .13);
    if (parts.eyes) parts.eyes.scale.y = reduced ? 1 : .08+.92*MathUtils.smoothstep(blink,0,.095);
    if (parts.smile) parts.smile.scale.y = speaking && !reduced
      ? 1 + 1.65*Math.sin(age*10)**2 : 1-.55*shy;
  };
}
