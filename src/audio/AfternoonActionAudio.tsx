import { useAfternoonEchoAudio } from './useAfternoonEchoAudio';
import { useEffect } from 'react';
import { useAfternoonStoryStore } from '../state/useAfternoonStoryStore';
import { useExperienceSettingsStore } from '../state/useExperienceSettingsStore';
import { useWorldStore } from '../state/useWorldStore';
import { useProjectStore } from '../state/useProjectStore';
import { useAudioPlayerStore } from '../music/player/useAudioPlayerStore';
import { AFTERNOON_ID } from '../project/afternoonWhitebox';
import { interactionEventBus } from '../interaction/interactionRuntime';
import { afternoonSoundFrame, type AfternoonSound } from './afternoonSoundEvents';
import { AfternoonSoundEngine } from './AfternoonSoundEngine';

interface ActionAudioTelemetry {counts:Record<AfternoonSound,number>;water:number;rope:number;activeVoices:number;contextState:AudioContextState}
declare global { interface Window {__AFTERNOON_ACTION_AUDIO_E2E__?:ActionAudioTelemetry} }

export default function AfternoonActionAudio({context}:{context:AudioContext}){
  useAfternoonEchoAudio(context);
  useEffect(()=>{
    const engine=new AfternoonSoundEngine(context),inspect=new URLSearchParams(location.search).has('e2e');
    const stats:ActionAudioTelemetry={counts:{bell:0,paper:0,water:0,rope:0},water:0,rope:0,activeVoices:0,contextState:context.state};
    const lastProgress={water:0,rope:0};
    let focused=document.hasFocus(),previous=useAfternoonStoryStore.getState().story,seekRevision=useAudioPlayerStore.getState().seekRevision;
    const publish=()=>{stats.activeVoices=engine.activeVoices;stats.contextState=context.state;if(inspect)window.__AFTERNOON_ACTION_AUDIO_E2E__={...stats,counts:{...stats.counts}};};
    const stop=()=>{engine.silence();stats.water=0;stats.rope=0;previous=useAfternoonStoryStore.getState().story;publish();};
    const allowed=()=>{const settings=useExperienceSettingsStore.getState(),world=useWorldStore.getState();return focused&&!document.hidden&&context.state==='running'&&useProjectStore.getState().project.id===AFTERNOON_ID&&!settings.effectsMuted&&settings.effectsVolume>0&&!world.helpOpen&&!world.isPaused;};
    const settings=()=>{const state=useExperienceSettingsStore.getState();engine.setVolume(state.effectsMuted?0:state.effectsVolume);if(!allowed())stop();};
    settings();publish();
    const unsubStory=useAfternoonStoryStore.subscribe(state=>{
      if(state.story===previous)return;
      const before=previous;previous=state.story;
      if(state.story.hands.mode==='paused'||state.story.creek.mode==='paused'){stop();return;}
      if(!allowed()){stop();return;}
      const dial=state.story.echoes;
      if(dial.inspecting && dial.open==='home' && state.story.node!=='homeward' && before.echoes.dial!==dial.dial)
        engine.tuneRadio(Math.abs(dial.dial-7));
      const frame=afternoonSoundFrame(before,state.story);
      for(const sound of frame.shots)if(engine.play(sound))stats.counts[sound]++;
      for(const sound of ['water','rope'] as const){if(frame[sound]>0){lastProgress[sound]=performance.now();if(stats[sound]===0)stats.counts[sound]++;}engine.continuous(sound,frame[sound]);stats[sound]=frame[sound];}
      publish();
    });
    // Releasing held input may produce no store update at all. End continuous
    // feedback when progress stops; this clock never advances the world.
    const watchdog=window.setInterval(()=>{for(const sound of ['water','rope'] as const)if(stats[sound]>0&&performance.now()-lastProgress[sound]>90){engine.continuous(sound,0);stats[sound]=0;}publish();},30);
    const unsubSettings=useExperienceSettingsStore.subscribe(settings);
    const unsubWorld=useWorldStore.subscribe(()=>{if(!allowed())stop();});
    const unsubProject=useProjectStore.subscribe((s,p)=>{if(s.activeProjectId!==p.activeProjectId||s.project.id!==p.project.id)stop();});
    const unsubAudio=useAudioPlayerStore.subscribe(s=>{if(s.seekRevision!==seekRevision){seekRevision=s.seekRevision;stop();}});
    const unsubReset=interactionEventBus.subscribe(e=>{if(e.type==='interaction.runtime-reset')stop();});
    const blur=()=>{focused=false;stop();},focus=()=>{focused=true;},visibility=()=>{if(document.hidden)stop();};
    const unlock=()=>{if(useAfternoonStoryStore.getState().story.active&&context.state==='suspended')void context.resume().catch(()=>stop());};
    const contextChange=()=>{if(context.state!=='running')stop();else publish();};
    window.addEventListener('blur',blur);window.addEventListener('focus',focus);document.addEventListener('visibilitychange',visibility);context.addEventListener('statechange',contextChange);
    document.addEventListener('pointerdown',unlock);document.addEventListener('keydown',unlock);
    return ()=>{window.clearInterval(watchdog);unsubStory();unsubSettings();unsubWorld();unsubProject();unsubAudio();unsubReset();window.removeEventListener('blur',blur);window.removeEventListener('focus',focus);document.removeEventListener('visibilitychange',visibility);context.removeEventListener('statechange',contextChange);document.removeEventListener('pointerdown',unlock);document.removeEventListener('keydown',unlock);engine.dispose();if(inspect)delete window.__AFTERNOON_ACTION_AUDIO_E2E__;};
  },[context]);
  return null;
}
