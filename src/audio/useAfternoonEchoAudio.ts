import { useEffect } from 'react';
import { getAuthoritativeAudioTime, getStoryMusicOutputGain, useAudioPlayerStore } from '../music/player/useAudioPlayerStore';
import { crossedEchoes, echoPitches, phrases, type EchoNote, type EchoSite } from '../project/afternoonEchoes';
import { AFTERNOON_ID } from '../project/afternoonWhitebox';
import { CHILDHOOD_ASSET_ID } from '../project/childhoodScore';
import { useAfternoonStoryStore } from '../state/useAfternoonStoryStore';
import { useExperienceSettingsStore } from '../state/useExperienceSettingsStore';
import { useProjectStore } from '../state/useProjectStore';
import { useWorldStore } from '../state/useWorldStore';

type Layer = 'answer' | 'score' | 'ending';
const timbres = {
  home:   { partial:2.71, level:.26, attack:.004, decay:.85 },
  stream: { partial:2, level:.32, attack:.012, decay:.53 },
  kite:   { partial:3, level:.08, attack:.07, decay:1.1 },
};

export function useAfternoonEchoAudio(context: AudioContext) {
  useEffect(()=>{
    const voices = new Map<OscillatorNode,Layer>();
    let before = getAuthoritativeAudioTime();
    const stop = (layer?:Layer) => {
      for (const [osc,kind] of voices) {
        if (layer && kind!==layer) continue;
        osc.stop();
        voices.delete(osc);
      }
      before = getAuthoritativeAudioTime();
    };
    const enabled = () => {
      const world = useWorldStore.getState();
      return document.hasFocus() && !document.hidden && context.state==='running' &&
        useProjectStore.getState().project.id===AFTERNOON_ID && !world.helpOpen && !world.isPaused;
    };
    const strike = (site:EchoSite,note:EchoNote,layer:Layer,delay=0) => {
      const settings = useExperienceSettingsStore.getState();
      const volume = layer==='answer' ? (settings.effectsMuted ? 0 : settings.effectsVolume*.115)
        : settings.musicMuted ? 0 : settings.musicVolume*(layer==='score' ? .078*getStoryMusicOutputGain() : .085);
      if (!volume || voices.size>=24) return;
      const {partial,level,attack,decay} = timbres[site];
      const start = context.currentTime+delay;
      for (const upper of [false,true]) {
        const osc = context.createOscillator(), env = context.createGain();
        const duration = upper ? decay*.48 : decay;
        const pitch = echoPitches[note]*(upper ? partial : 1);
        osc.frequency.setValueAtTime(site==='stream' ? pitch*.86 : pitch,start);
        osc.frequency.linearRampToValueAtTime(pitch,start+.036);
        env.gain.setValueAtTime(0,start);
        env.gain.linearRampToValueAtTime(volume*(upper ? level : 1),start+attack);
        env.gain.exponentialRampToValueAtTime(.00001,start+duration);
        osc.connect(env).connect(context.destination);
        voices.set(osc,layer);
        osc.onended=()=>{ voices.delete(osc); osc.disconnect(); env.disconnect(); };
        osc.start(start);
        osc.stop(start+duration+.01);
      }
    };
    const playPhrase = (site:EchoSite,layer:Layer,delay=0) =>
      phrases[site].notes.forEach((note,i)=>strike(site,note,layer,delay+[0,.36,.9][i]));
    const unsubStory = useAfternoonStoryStore.subscribe(({story:s},{story:p})=>{
      if (s===p) return;
      if (!s.active || !p.active || !enabled()) { stop(); return; }
      if (s.node==='end' && p.node!=='end') {
        stop();
        s.echoes.found.forEach((site,i)=>playPhrase(site,'ending',.55+i*1.55));
      }
      if (p.echoes.sound===s.echoes.sound) return;
      stop('answer');
      const hit = s.echoes.sound;
      if (hit?.note==='phrase') playPhrase(hit.site,'answer');
      else if (hit) strike(hit.site,hit.note,'answer');
    });
    const timer = window.setInterval(()=>{
      const story = useAfternoonStoryStore.getState().story;
      if (!story.active || !story.echoes.found.length || story.node==='end' || !useAudioPlayerStore.getState().playing) return;
      const now = getAuthoritativeAudioTime(), track = useProjectStore.getState().project.track;
      if (!story.echoes.open && enabled() && track.source==='asset' && track.assetId===CHILDHOOD_ASSET_ID)
        for (const cue of crossedEchoes(story.echoes.found,before,now)) strike(cue.site,cue.note,'score');
      before = now;
    },25);
    const unsubPlayer = useAudioPlayerStore.subscribe((s,p)=>{
      if (s.seekRevision!==p.seekRevision || s.track?.id!==p.track?.id || s.track?.url!==p.track?.url) stop();
      else if (s.playing!==p.playing) stop('score');
    });
    const reset = ()=>stop();
    const unsubProject = useProjectStore.subscribe((s,p)=>{if (s.project.id!==p.project.id) reset();});
    const unsubWorld = useWorldStore.subscribe((s,p)=>{if (s.helpOpen!==p.helpOpen || s.isPaused!==p.isPaused) reset();});
    const unsubVolume = useExperienceSettingsStore.subscribe((s,p)=>{
      if (s.effectsVolume!==p.effectsVolume || s.effectsMuted!==p.effectsMuted) stop('answer');
      if (s.musicVolume!==p.musicVolume || s.musicMuted!==p.musicMuted) {stop('score');stop('ending');}
    });
    window.addEventListener('blur',reset);
    document.addEventListener('visibilitychange',reset);
    context.addEventListener('statechange',reset);
    return ()=>{
      reset(); window.clearInterval(timer);
      unsubStory(); unsubPlayer(); unsubProject(); unsubWorld(); unsubVolume();
      window.removeEventListener('blur',reset);
      document.removeEventListener('visibilitychange',reset);
      context.removeEventListener('statechange',reset);
    };
  },[context]);
}
