import { useEffect } from 'react';
import { getPlayerElement, useAudioPlayerStore } from '../music/player/useAudioPlayerStore';
import { presentDay } from '../project/afternoonEchoes';
import { useAfternoonStoryStore } from '../state/useAfternoonStoryStore';
import { useWorldStore } from '../state/useWorldStore';

// One MediaElementSource per element, including across React remounts.
// The original player still owns level, mute, seeks and playback position.
const doors = new WeakMap<HTMLMediaElement,BiquadFilterNode>();
export function useAfternoonEchoAudio(context: AudioContext) {
  useEffect(()=>{
    let filter:BiquadFilterNode | undefined;
    const tune = (closed:boolean) => {
      if (!filter) return;
      const now = context.currentTime;
      filter.frequency.cancelScheduledValues(now);
      filter.frequency.setTargetAtTime(closed ? 760 : 19500,now,useWorldStore.getState().reducedEffects ? .04 : .24);
    };
    const sync = () => {
      const story = useAfternoonStoryStore.getState().story;
      if (!story.active) { tune(false); return; }
      const element = getPlayerElement();
      if (!element.src || context.state!=='running') return;
      filter = doors.get(element);
      if (!filter) {
        const lowpass = context.createBiquadFilter();
        lowpass.type='lowpass';
        lowpass.Q.value=-3;
        lowpass.frequency.value=760;
        context.createMediaElementSource(element).connect(lowpass).connect(context.destination);
        doors.set(element,lowpass);
        filter=lowpass;
      }
      tune(presentDay(story));
    };
    const story = useAfternoonStoryStore.subscribe((s,p)=>{
      if (s.story.active!==p.story.active || presentDay(s.story)!==presentDay(p.story)) sync();
    });
    const audio = useAudioPlayerStore.subscribe((s,p)=>{
      if (s.track?.url!==p.track?.url || s.playing!==p.playing) sync();
    });
    context.addEventListener('statechange',sync);
    sync();
    return ()=>{ story(); audio(); context.removeEventListener('statechange',sync); tune(false); };
  },[context]);
}
