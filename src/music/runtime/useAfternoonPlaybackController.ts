import { useCallback, useEffect, useRef, useState } from 'react';
import { FOOTSTEP_EVENT } from '../../audio/audioEvents';
import { useAfternoonStoryStore } from '../../state/useAfternoonStoryStore';
import { useProjectStore, projectTrackKey } from '../../state/useProjectStore';
import { getAuthoritativeAudioTime, getStoryMusicOutputGain, setStoryMusicOutputGain, useAudioPlayerStore } from '../player/useAudioPlayerStore';
import { useWorldStore } from '../../state/useWorldStore';
import { useRuntimeAsset } from '../../assets/runtimeAssetManifest';
import { CHILDHOOD_ASSET_ID, afternoonPlaybackScenes } from '../../project/childhoodScore';
import { interactionEventBus } from '../../interaction/interactionRuntime';
import { useInteractionStore } from '../../state/useInteractionStore';
import { continuedMusicEnvelope, planStoryMusicTransition, recordStoryMusicTransition, releaseStorySource, storyMusicEnvelope, type ContinuedMusic } from './afternoonMusicTransition';
import { breeze } from '../../project/afternoonBreeze';
import { fetchAfternoonMusic } from './afternoonMusicLoad';

export function useAfternoonPlaybackController() {
  const { story, reset, begin, choose } = useAfternoonStoryStore();
  const project = useProjectStore(state => state.project);
  const audio = useAudioPlayerStore();
  const [retry, setRetry] = useState(0);
  const asset = useRuntimeAsset(CHILDHOOD_ASSET_ID, 'audio', retry);
  const [loadError, setMusicError] = useState('');
  const [activeMusic, setActiveMusic] = useState<string | null>(null);
  const activeMusicRef = useRef<string | null>(null);
  const handled = useRef(0);
  const transitioning = useRef<number | null>(null);
  const continuedMusic=useRef<ContinuedMusic|null>(null);
  const userMusicPaused=useRef(false);
  const sourceMatches = project.track.source === 'asset' && project.track.assetId === CHILDHOOD_ASSET_ID;
  const sourceKey = projectTrackKey(project.track);
  const musicError = sourceMatches
    ? loadError || (asset.status === 'error' && !audio.track ? '配乐资源暂时无法读取。你可以先继续故事，稍后重试。' : '')
    : '';
  const preparingMusic = sourceMatches && !story.active && !audio.track && !musicError;
  const music = afternoonPlaybackScenes.find(item => item.id === activeMusic);
  useEffect(() => {
    if(new URLSearchParams(location.search).has('e2e'))window.__AFTERNOON_MUSIC_TRANSITIONS_E2E__=[];
    useAudioPlayerStore.getState().pause();
    const initialRevision = useProjectStore.getState().revision;
    const unsubscribe = interactionEventBus.subscribe(event => {
      if (event.type !== 'interaction.runtime-reset' || event.reason === 'track-loaded') return;
      if (event.reason === 'world-replaced' && useProjectStore.getState().revision === initialRevision) return;
      handled.current = 0;
      activeMusicRef.current = null;
      setActiveMusic(null);
      transitioning.current = null;
      continuedMusic.current=null;
      userMusicPaused.current=false;
      setStoryMusicOutputGain(1);
      reset();
    });
    return () => { unsubscribe(); reset(); useAudioPlayerStore.getState().pause(); setStoryMusicOutputGain(1);delete window.__AFTERNOON_MUSIC_TRANSITIONS_E2E__; };
  }, [reset]);
  // Prepare the same source before entry; the entry gesture unlocks playback once.
  useEffect(() => {
    if (story.active || !sourceMatches || asset.status !== 'ready' || useAudioPlayerStore.getState().track) return;
    const abort = new AbortController();
    const timer = window.setTimeout(() => {
      setMusicError('配乐载入超时。你可以先继续故事，稍后重试。');
      abort.abort();
    }, 15000);
    const unsubscribe = useProjectStore.subscribe((state, previous) => {
      if (state.activeProjectId !== previous.activeProjectId || projectTrackKey(state.project.track) !== projectTrackKey(previous.project.track)) abort.abort();
    });
    void (async () => {
      try {
        const file = await fetchAfternoonMusic(asset.asset.url, abort.signal);
        await useAudioPlayerStore.getState().load(file, { assetTrack: project.track, reattach: true, signal: abort.signal });
        if (abort.signal.aborted) return;
        const player = useAudioPlayerStore.getState();
        if (!player.track) throw new Error('浏览器无法读取配乐。你可以先继续故事，稍后重试。');
      } catch (error) {
        if (!abort.signal.aborted) setMusicError(error instanceof Error ? error.message : '配乐暂时无法播放。');
      } finally {
        window.clearTimeout(timer);
      }
    })();
    return () => { abort.abort(); unsubscribe(); window.clearTimeout(timer); };
  }, [asset, sourceMatches, sourceKey, story.active, project.track, retry]);
  const start = () => {
    const player = useAudioPlayerStore.getState();
    if (sourceMatches && player.track) {
      setStoryMusicOutputGain(0);
      player.seek(1);
      void player.play();
    }
    begin();
  };
  // Latest scene wins. A canceled request cannot rebind the project or start an old cue.
  useEffect(() => {
    if (!sourceMatches || !story.active || !story.musicRequest || handled.current === story.musicRequest.revision) return;
    if (!useAudioPlayerStore.getState().track && asset.status !== 'ready') return;
    const request = story.musicRequest;
    const segment = afternoonPlaybackScenes.find(item => item.id === request.id);
    if (!segment) return;
    const abort = new AbortController();
    let timedOut = false;
    const timer = window.setTimeout(() => { timedOut = true; abort.abort(); }, 15000);
    const isCurrent = () => !abort.signal.aborted && useProjectStore.getState().project.id === project.id && projectTrackKey(useProjectStore.getState().project.track) === sourceKey && useAfternoonStoryStore.getState().story.musicRequest?.revision === request.revision;
    const unsubscribe = useProjectStore.subscribe((state, previous) => {
      if (state.activeProjectId !== previous.activeProjectId || projectTrackKey(state.project.track) !== projectTrackKey(previous.project.track)) abort.abort();
    });
    setMusicError('');
    void (async () => {
      try {
        if (!useAudioPlayerStore.getState().track) {
          if (asset.status !== 'ready') throw new Error('配乐还未准备好，可继续故事，稍后重试。');
          const file = await fetchAfternoonMusic(asset.asset.url, abort.signal);
          if (!isCurrent()) return;
          await useAudioPlayerStore.getState().load(file, { assetTrack: project.track, reattach: true, signal: abort.signal });
        }
        if (!isCurrent()) return;
        const player = useAudioPlayerStore.getState();
        if (player.status !== 'ready' || !player.track) throw new Error(player.error ?? '配乐暂不可用。');
        // Loading has a deadline. An explicit playback pause during a release
        // may last indefinitely and must not be mistaken for loading failure.
        window.clearTimeout(timer);
        transitioning.current = request.revision;
        const outgoing=afternoonPlaybackScenes.find(s=>s.id===activeMusicRef.current);
        if(outgoing&&(player.playing||userMusicPaused.current)){
          const envelope=(time:number)=>continuedMusic.current?continuedMusicEnvelope(time,continuedMusic.current):storyMusicEnvelope(time,outgoing.start,outgoing.end);
          let gainScale=Math.min(1,getStoryMusicOutputGain()/Math.max(.0001,envelope(getAuthoritativeAudioTime())));
          while(isCurrent()){
            const time=getAuthoritativeAudioTime(),plan=planStoryMusicTransition(outgoing.id,segment.id,time);
            if(plan.mode==='continue'){
              continuedMusic.current={mode:'continue',requestedAt:time,initialGain:getStoryMusicOutputGain(),start:outgoing.start,end:segment.end};
              activeMusicRef.current=segment.id;setActiveMusic(segment.id);handled.current=request.revision;
              recordStoryMusicTransition({event:'continue',revision:request.revision,from:outgoing.id,to:segment.id,time});
              return;
            }
            recordStoryMusicTransition({event:'release',revision:request.revision,from:outgoing.id,to:segment.id,time,plan});
            const result=await releaseStorySource(abort.signal,plan,getStoryMusicOutputGain(),()=>{const state=useAudioPlayerStore.getState(),sourceTime=getAuthoritativeAudioTime();return {time:sourceTime,playing:state.playing,seekRevision:state.seekRevision,failed:state.status==='error',pausedByUser:userMusicPaused.current,baseGain:gainScale*envelope(sourceTime)};},setStoryMusicOutputGain);
            if(result==='aborted')return;
            if(result==='stalled')throw new Error('配乐播放停滞，可继续故事，稍后重试当前配乐。');
            if(result==='complete')break;
            gainScale=1;setStoryMusicOutputGain(envelope(getAuthoritativeAudioTime()));
          }
        }
        if (!isCurrent()) return;
        if (outgoing) player.pause();
        continuedMusic.current=null;
        activeMusicRef.current = segment.id;
        setActiveMusic(segment.id);
        if (outgoing || !player.playing || segment.id!=='M0') player.seek(segment.start);
        setStoryMusicOutputGain(0);
        await player.play();
        if(userMusicPaused.current)player.pause();
        if (!isCurrent()) return;
        if (useAudioPlayerStore.getState().error) throw new Error(useAudioPlayerStore.getState().error ?? '请手动重试播放。');
        handled.current = request.revision;
        recordStoryMusicTransition({event:'start',revision:request.revision,from:outgoing?.id??null,to:segment.id,time:getAuthoritativeAudioTime()});
      } catch (error) {
        if (isCurrent() || timedOut && useAfternoonStoryStore.getState().story.musicRequest?.revision === request.revision) {
          setMusicError(timedOut ? '配乐载入超时，可继续故事，稍后重试。' : error instanceof Error ? error.message : '配乐播放失败，可手动重试。');
        }
      } finally { window.clearTimeout(timer); if (transitioning.current === request.revision) transitioning.current = null; }
    })();
    return () => { abort.abort(); unsubscribe(); window.clearTimeout(timer); };
  }, [sourceMatches, sourceKey, story.active, story.musicRequest, project.id, project.track, asset, retry]);
  useEffect(() => {
    if (!music || activeMusicRef.current !== music.id) return;
    if (audio.currentTime >= music.end || audio.ended) {
      if (transitioning.current || userMusicPaused.current) return;
      setStoryMusicOutputGain(0);
      audio.seek(music.id==='M5' ? 6 : music.start);
      if (!audio.playing) void audio.play();
    }
  }, [music, audio.currentTime, audio.ended, audio.playing]);
  useEffect(() => {
    if (!music) return;
    const update = () => {
      if (transitioning.current) return;
      const time=getAuthoritativeAudioTime();
      // Subtitles have no voice track; preserve the authored music dynamics.
      setStoryMusicOutputGain(continuedMusic.current?continuedMusicEnvelope(time,continuedMusic.current):storyMusicEnvelope(time, music.start, music.end));
    };
    update(); const timer = window.setInterval(update, 30);
    return () => window.clearInterval(timer);
  }, [music]);
  // The last image of the three at the table lasts through the first
  // piano phrase. A seek reconstructs it until the player picks a time.
  useEffect(()=>{
    if (story.node!=='end' || story.echoes.manual) return;
    const seated = sourceMatches && !musicError && (audio.playing || !!transitioning.current) &&
      (activeMusic!=='M5' || audio.currentTime<4.6 || audio.currentTime>43);
    if (seated!==story.echoes.revisit) useAfternoonStoryStore.getState().seatDuringPhrase(seated);
  },[story.node,story.echoes,sourceMatches,musicError,audio.currentTime,audio.playing,activeMusic]);
  const fullCall=story.node==='end' && story.echoes.found.length===3 && !story.echoes.revisit;
  const phoneTime=fullCall && activeMusic==='M5' && !musicError ? audio.currentTime : 0;
  const stepIndex=phoneTime>=23.5 && phoneTime<27.5 ? Math.floor((phoneTime-23.5)/.58) : -1;
  useEffect(()=>{
    const world=useWorldStore.getState();
    if(stepIndex>=0 && audio.playing && !world.helpOpen && !world.isPaused && !document.hidden)
      window.dispatchEvent(new Event(FOOTSTEP_EVENT));
  },[stepIndex,audio.playing]);
  const restart = () => {
    audio.pause(); audio.seek(1);
    useInteractionStore.getState().resetInteractionRuntime('restart');
    setMusicError(''); handled.current = 0; begin();
  };
  const chooseAtSourceTime = useCallback((id: Parameters<typeof choose>[0]) => {
    choose(id, getAuthoritativeAudioTime());
  }, [choose]);
  return {
    preparingMusic,
    musicError,
    music: music && {
      label: music.label,
      start: music.start,
      end: Math.min(music.end, audio.duration || music.end),
      position: Math.max(music.start, Math.min(music.end, audio.currentTime)),
    },
    playing: audio.playing,
    phoneTime,
    creekFlow: breeze(audio.currentTime, audio.playing),
    start,
    restart,
    choose: chooseAtSourceTime,
    seek: audio.seek,
    retry: () => {
      setMusicError('');
      setRetry(value => value + 1);
    },
    togglePlayback: () => {
      userMusicPaused.current = audio.playing;
      if (audio.playing) audio.pause();
      else void audio.play();
    },
  };
}
