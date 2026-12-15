import { breeze } from '../project/afternoonBreeze';
import { FOOTSTEP_EVENT } from '../audio/audioEvents';
import { callLine, echoEnding, presentDay } from '../project/afternoonEchoes';
import AfternoonEchoPanel from './AfternoonEchoPanel';
import { AfternoonPortrait } from './AfternoonPortrait';
import { useEffect, useRef, useState } from 'react';
import { useAfternoonStoryStore } from '../state/useAfternoonStoryStore';
import { afternoonStoryCard, afternoonStoryPresentation, storyCanAct } from '../project/afternoonStory';
import { blocksWorldInteractionKey } from '../interaction/interactionInput';
import { useProjectStore, projectTrackKey } from '../state/useProjectStore';
import { getAuthoritativeAudioTime, getStoryMusicOutputGain, setStoryMusicOutputGain, useAudioPlayerStore } from '../music/player/useAudioPlayerStore';
import { useWorldStore } from '../state/useWorldStore';
import { useExperienceSettingsStore } from '../state/useExperienceSettingsStore';
import { useRuntimeAsset } from '../assets/runtimeAssetManifest';
import { CHILDHOOD_ASSET_ID, afternoonPlaybackScenes } from '../project/childhoodScore';
import { interactionEventBus } from '../interaction/interactionRuntime';
import { useInteractionStore } from '../state/useInteractionStore';
import './afternoonStory.css';
import { creekHint, creekStage } from '../project/afternoonCreek';
import { continuedMusicEnvelope, planStoryMusicTransition, recordStoryMusicTransition, releaseStorySource, storyMusicEnvelope, type ContinuedMusic } from '../music/runtime/afternoonMusicTransition';
import { handInstructions } from '../project/afternoonHands';

const places = { home: '家门', stream: '溪边', kite: '背坡风筝旁', ridge: '山脊', roof: '屋顶重现的路口' };
export default function AfternoonStoryHUD() {
  const { flying, fly, story, begin, choose, reset, inReach, waitingForCompanion, dialogueOpen, setDialogueOpen } = useAfternoonStoryStore();
  const project = useProjectStore(state => state.project);
  const audio = useAudioPlayerStore();
  const asset = useRuntimeAsset(CHILDHOOD_ASSET_ID, 'audio');
  const muted = useExperienceSettingsStore(state => state.musicMuted);
  const toggleMute = useExperienceSettingsStore(state => state.toggleMusicMuted);
  const effectsMuted=useExperienceSettingsStore(state=>state.effectsMuted);
  const effectsVolume=useExperienceSettingsStore(state=>state.effectsVolume);
  const toggleEffectsMuted=useExperienceSettingsStore(state=>state.toggleEffectsMuted);
  const setEffectsVolume=useExperienceSettingsStore(state=>state.setEffectsVolume);
  const reduced = useWorldStore(state => state.reducedEffects);
  const setReduced = useWorldStore(state => state.setReducedEffects);
  const worldReady = useWorldStore(state => state.activeWorld?.id === project.scene.id);
  const musicEnabled = true;
  const [preparingMusic, setPreparingMusic] = useState(false);
  const [lineIndex, setLineIndex] = useState(0);
  const [showEnding, setShowEnding] = useState(true);
  const [musicError, setMusicError] = useState('');
  const [retry, setRetry] = useState(0);
  const [activeMusic, setActiveMusic] = useState<string | null>(null);
  const activeMusicRef = useRef<string | null>(null);
  const handled = useRef(0);
  const transitioning = useRef<number | null>(null);
  const continuedMusic=useRef<ContinuedMusic|null>(null);
  const userMusicPaused=useRef(false);
  const card = afternoonStoryCard(story);
  const ending = echoEnding(story.echoes.found);
  const handFinish=story.hands.kind==='map'?story.facts.promiseChoice==='newTrail'?'E 让小满收好粉笔，一起吃点心':'E 松开手，让小满收好地图':story.hands.kind?handInstructions[story.hands.kind].finish:'';
  const cooperationReady=useAfternoonStoryStore(s=>s.cooperationReady);
  const presentation = afternoonStoryPresentation(story);
  const speeches = card.lines.filter(item => item.kind === 'speech');
  const speech = speeches[Math.min(lineIndex, Math.max(0, speeches.length - 1))];
  const finalLine = lineIndex >= speeches.length - 1;
  const narration = card.lines.filter(item => item.kind === 'narration').map(item => item.text).join(' ');
  const canAct = storyCanAct(story);
  const content = useRef<HTMLDivElement>(null);
  const sourceMatches = project.track.source === 'asset' && project.track.assetId === CHILDHOOD_ASSET_ID;
  const sourceKey = projectTrackKey(project.track);
  const today = presentDay(story);
  useEffect(()=>{
    document.body.classList.toggle('afternoon-today',today);
    return ()=>document.body.classList.remove('afternoon-today');
  },[today]);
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
  useEffect(() => { setLineIndex(0); setShowEnding(true); }, [story.node]);
  useEffect(() => { if (dialogueOpen) content.current?.focus({ preventScroll: true }); }, [story.node, dialogueOpen,lineIndex]);
  useEffect(() => {
    const keydown = (event: KeyboardEvent) => {
      const target = event.target instanceof HTMLElement ? event.target : null;
      if (event.repeat || event.defaultPrevented || blocksWorldInteractionKey(target) || !story.active || useWorldStore.getState().helpOpen || useWorldStore.getState().isPaused) return;
      if(flying){
        if(['KeyE','KeyQ'].includes(event.code)){
          event.preventDefault();
          if(story.echoes.open)useAfternoonStoryStore.getState().echo('close');
          fly(false);
        }
        return;
      }
      if (story.echoes.open) return;
      if(event.code==='KeyQ' && story.node==='kite-done'){fly(true);return;}
      if (story.hands.mode !== 'idle') return;
      if (story.creek.mode === 'playing') return;
      if (story.creek.mode === 'paused' && event.code === 'KeyE' && inReach) { event.preventDefault(); useAfternoonStoryStore.getState().resumeCreek(); return; }
      if (event.code === 'KeyE' && useAfternoonStoryStore.getState().discoveryNear && !dialogueOpen) {
        event.preventDefault(); useAfternoonStoryStore.getState().discover(); return;
      }
      if (dialogueOpen) {
        if (event.key === 'Escape') { event.preventDefault(); setDialogueOpen(false); return; }
        if (finalLine && /^[12]$/.test(event.key)) {
          const option = card.options[Number(event.key) - 1];
          if (option) { event.preventDefault(); choose(option.id,getAuthoritativeAudioTime()); }
          return;
        }
        if (['e', 'E', 'Enter', ' '].includes(event.key) && target?.tagName !== 'BUTTON') {
          event.preventDefault();
          if (!finalLine) setLineIndex(value => value + 1);
          else if (card.options.length === 1) choose(card.options[0].id,getAuthoritativeAudioTime());
        }
      } else if (event.code === 'KeyE' && inReach && canAct && presentation.mode !== 'end') {
        event.preventDefault();
        if (presentation.mode === 'talk') { document.exitPointerLock?.(); setDialogueOpen(true); }
        else if (card.options[0]) choose(card.options[0].id,getAuthoritativeAudioTime());
      }
    };
    window.addEventListener('keydown', keydown);
    return () => window.removeEventListener('keydown', keydown);
  }, [flying,fly,story.node,story.active, story.echoes.open, story.hands.mode, story.creek.mode, dialogueOpen, finalLine, card.options, inReach, canAct, presentation.mode, choose, setDialogueOpen]);
  // Prepare the same source before entry; the entry gesture unlocks playback once.
  useEffect(() => {
    if (story.active || !sourceMatches || asset.status !== 'ready' || useAudioPlayerStore.getState().track) return;
    const abort = new AbortController();
    const timer = window.setTimeout(() => abort.abort(), 15000);
    const unsubscribe = useProjectStore.subscribe((state, previous) => {
      if (state.activeProjectId !== previous.activeProjectId || projectTrackKey(state.project.track) !== projectTrackKey(previous.project.track)) abort.abort();
    });
    setPreparingMusic(true);
    void (async () => {
      try {
        const response = await fetch(asset.asset.url, { signal: abort.signal });
        if (!response.ok) throw new Error('音乐暂时载入失败，可以继续游玩，稍后重试。');
        const blob = await response.blob();
        if (abort.signal.aborted) return;
        await useAudioPlayerStore.getState().load(new File([blob], 'Childhood.ogg', { type: blob.type || 'audio/ogg' }), { assetTrack: project.track, reattach: true, signal: abort.signal });
      } catch (error) { if (!abort.signal.aborted) setMusicError(error instanceof Error ? error.message : '音乐暂不可用。'); }
      finally { window.clearTimeout(timer); setPreparingMusic(false); }
    })();
    return () => { abort.abort(); unsubscribe(); window.clearTimeout(timer); };
  }, [asset, sourceMatches, sourceKey, story.active, project.track, retry]);
  const start = async () => {
    document.exitPointerLock?.();
    useWorldStore.getState().setHelpOpen(false);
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
    if (!musicEnabled || !sourceMatches || !story.active || !story.musicRequest || handled.current === story.musicRequest.revision) return;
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
          const response = await fetch(asset.asset.url, { signal: abort.signal });
          if (!response.ok) throw new Error('配乐载入失败，可继续故事，稍后重试。');
          const blob = await response.blob();
          if (!isCurrent()) return;
          await useAudioPlayerStore.getState().load(new File([blob], 'Childhood.ogg', { type: blob.type || 'audio/ogg' }), { assetTrack: project.track, reattach: true, signal: abort.signal });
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
  }, [musicEnabled, sourceMatches, sourceKey, story.active, story.musicRequest, project.id, project.track, asset, retry]);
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
  return <>
    <header className="coastal-brand"><span className="coastal-mark">✦</span><span>把下午带回家<small>THE LAST SUMMER AFTERNOON</small></span></header>
    <nav className="coastal-tools" aria-label="Story controls">
      {story.active && <button onClick={restart}>重走这个下午</button>}
      <button aria-pressed={reduced} onClick={() => setReduced(!reduced)}>轻量模式</button>
      <button onClick={() => useWorldStore.getState().setHelpOpen(true)}>操作</button>
      {story.active && <details className="afternoon-journal"><summary>回看</summary><div>{story.history.length ? story.history.map((item, index) => <p key={index}>{item}</p>) : <p>这个下午才刚开始。</p>}</div></details>}
    </nav>
    {!story.active ? <section className="afternoon-start" aria-label="故事排演入口">
      <p>交钥匙前一天 · 初秋</p><h1>把下午<br />带回家</h1>
      <p>清理外公的老屋时，我翻到小满的来信。信上只有一句，明年暑假，你还回来吗？<br />交钥匙之前，我想找到小满，亲口跟她说声对不起。</p>
      <button disabled={!worldReady || preparingMusic} onClick={() => void start()}>开始这个下午</button>
      {!worldReady && <p role="status">正在准备星球与小路…</p>}
      {preparingMusic && <p role="status">正在准备这个下午的声音…</p>}
      <small>WASD 散步 · E 互动 · F 切换时空</small>
    </section> : <>
      <AfternoonEchoPanel />
      {flying && <section className="flight-note" aria-label="自由放风筝">
        <span>{today?'这么多年，我还是会抬头找它。':story.location==='ridge'?'小满　到山脊啦，收线吧！':'小满　快跑！我追着它的影子！'}</span>
        <button onClick={()=>{if(today)useAfternoonStoryStore.getState().echo('close');fly(false);}}>E　{story.location==='ridge'?'收线，等小满过来':'结束放飞，去山脊'}</button>
      </section>}
      {!flying && story.node==='kite-done' && story.facts.kiteFate==='tethered' && !today && !dialogueOpen && inReach &&
        <section className="flight-note"><button onClick={()=>fly(true)}>Q　拿上线轴，和小满跑到山脊</button></section>}
      {!flying && story.node!=='end' && !story.echoes.open && !dialogueOpen && <aside className="afternoon-objective"  aria-label="今天的约定"><small>今天的约定</small><p>{card.title}</p><span>{!canAct && card.location ? `沿路前往${places[card.location]}` : waitingForCompanion ? '和小满靠近些，再一起继续。' : inReach ? '走近的人和物，都可以回应。' : '走近一点，按 E 互动。'}</span></aside>}
      {!flying && !dialogueOpen && !story.echoes.open && narration && !(story.node === 'homeward' && !story.facts.homeRecognized) && story.node !== 'end' && <p className="afternoon-narrator" role="status" aria-label="旁白">{narration}</p>}
      {!story.echoes.open && !dialogueOpen && !waitingForCompanion && (story.node!=='backside' || inReach) && presentation.mode !== 'talk' && story.node !== 'boat-second' && story.hands.mode === 'idle' && speeches[0] && <p className="afternoon-banter"><strong>{speeches[0].speaker}</strong>{speeches[0].text}</p>}
      {story.hands.kind && story.hands.mode !== 'idle' && <section className={`afternoon-creek-controls${story.hands.kind==='map'&&story.facts.promiseChoice==='newTrail'?' afternoon-trail-controls':''}`} aria-label="共同动作">
        <small>{handInstructions[story.hands.kind].title}</small>
        <p>{story.hands.mode === 'paused' ? '动作停在这里，准备好了再继续。' : story.hands.mode === 'confirm' ? handFinish : ['untangle','ribbon','fly','pack','bell'].includes(story.hands.kind)&&!cooperationReady ? story.hands.kind==='bell' ? '等外公扶稳架子，我们站到红带两边。' : '先站好位置，手碰到挂线后就能继续。' : story.hands.kind === 'fly' && story.hands.windWait < 3.2 ? '先看尾带。风会先把它抬起来，再接住纸面。' : story.hands.kind==='untangle' && story.facts.boatRole==='xiaomanHelm' ? '按住空格慢慢收线，小满帮你把线从树杈上挑开。' : handInstructions[story.hands.kind].work}</p>
        <progress aria-label="共同动作进度" max={1} value={story.hands.progress} />
        {story.hands.mode === 'paused' ? <button disabled={!inReach} onClick={() => useAfternoonStoryStore.getState().resumeHands()}>继续动作 · E</button> : story.hands.mode === 'confirm' ? <button onClick={() => useAfternoonStoryStore.getState().handConfirm()}>{handFinish}</button> : <button aria-pressed={story.hands.latched} onClick={() => useAfternoonStoryStore.getState().toggleHandLatch()}>{story.hands.latched ? '停止持续操作 · E' : '切换持续操作 · E'}</button>}
        <span>按住空格操作 · E 切换持续操作 / 确认 · Esc 暂停</span>
      </section>}
      {story.node === 'boat-second' && <section className="afternoon-creek-controls" aria-label="纸船操控">
        <small>一起送船 · {creekStage(story.creek) === 0 ? '第一座桥洞' : '第二号桥洞'}　·　{breeze(audio.currentTime,audio.playing)>.64?'水流加快':'水流平缓'}</small>
        <p><strong>小满</strong> {creekHint(story.creek, story.facts.boatRole === 'playerHelm' ? 'playerHelm' : 'xiaomanHelm')}</p>
        {story.creek.mode === 'paused' ? <button onClick={() => useAfternoonStoryStore.getState().resumeCreek()} disabled={!inReach}>继续送纸船 · E</button> : <span>{story.facts.boatRole === 'playerHelm' ? 'A / D 调整船位' : 'A 左水口 / D 右水口 · 按住空格放水'} · Esc 暂时离开</span>}
        {(story.creek.stalled >= 8 || story.creek.assisted) && <button disabled={story.creek.assisted} onClick={() => useAfternoonStoryStore.getState().assistCreek()}>{story.creek.assisted ? '一起慢慢来 · 已放宽过桥位置' : '我们一起慢慢来'}</button>}
      </section>}
      {dialogueOpen && canAct && presentation.mode === 'talk' && <div className="afternoon-conversation" role="dialog" aria-label="人物对话" aria-modal="false" data-story-node={story.node}>
        {finalLine && card.options.length > 1 && <div className="afternoon-replies" role="group" aria-label="你的回应">{card.options.map((option, index) => <button key={option.id} onClick={() => choose(option.id,getAuthoritativeAudioTime())}><kbd>{index + 1}</kbd>{option.label}</button>)}</div>}
        <div className="afternoon-dialogue-shell">
          <AfternoonPortrait kind={speech?.speaker.includes('外公') ? 'grandfather' : speech?.speaker === '你' ? 'player' : 'xiaoman'} />
          <div key={story.node+lineIndex} ref={content} tabIndex={-1} className="afternoon-speech"><span className="afternoon-speaker">{speech?.speaker ?? '小满'}</span><p>{speech?.text}</p></div>
          <button aria-label="离开对话" className="afternoon-close-talk" onClick={() => setDialogueOpen(false)}>×</button>
          {!finalLine ? <button className="afternoon-next-line" onClick={() => setLineIndex(value => value + 1)}>继续 <span>↵</span></button> : card.options.length === 1 ? <button className="afternoon-next-line" onClick={() => choose(card.options[0].id,getAuthoritativeAudioTime())}>{card.options[0].label} <span>↵</span></button> : <small className="afternoon-dialogue-footnote">选择你的回应 · Esc 暂时离开</small>}
        </div>
      </div>}
      {story.node === 'end' && showEnding && (!story.echoes.revisit || story.echoes.manual) && <section className="afternoon-ending" aria-label="这个下午留下的事"><small>旧物　{story.echoes.found.length} / 3</small><h2>{ending.title}</h2><p aria-live="polite">{phoneTime && audio.playing ? callLine(phoneTime) : ending.text}</p><ul>
          <li>{story.facts.boatRole === 'playerHelm' ? '你掌舵，小满看桥洞。' : '小满掌舵，你打开水口。'}</li>
          <li>{story.facts.kiteFate === 'tethered' ? '风筝留在背坡的木桩上。' : '风筝收在家门边。'}</li>
          <li>{story.facts.promise === 'cityMap' ? '她的地图多了一扇城里的窗。' : '院门口多了一条新路线的开头。'}</li>
        </ul><button onClick={() => setShowEnding(false)}>在这里再待一会儿</button></section>}
    </>}
    <details onKeyDown={event=>{
      if(event.key!=='Escape')return;
      event.preventDefault();
      event.currentTarget.open=false;
      event.currentTarget.querySelector('summary')?.focus();
    }} className="afternoon-sound-menu" aria-label="故事配乐"><summary>{muted ? '声音已静音' : '声音'}</summary>
      <button aria-pressed={muted} onClick={toggleMute}>{muted ? '取消静音' : '静音'}</button>
      <button aria-pressed={effectsMuted} onClick={toggleEffectsMuted}>{effectsMuted?'开启效果音':'效果音静音'}</button>
      <label>动作与环境<input aria-label="动作与环境音量" type="range" min="0" max="1" step=".05" value={effectsVolume} onChange={event=>setEffectsVolume(Number(event.target.value))} /></label>
      <small>{today?'今天 · 隔门听琴':'那年 · 院子里的琴声'} {music?.label}</small>
      {music && <><div><button onClick={() => {userMusicPaused.current=audio.playing;if(audio.playing)audio.pause();else void audio.play();}}>{audio.playing ? '暂停配乐' : '继续配乐'}</button></div>
        <input aria-label="当前乐段进度" type="range" min={music.start} max={Math.min(music.end, audio.duration || music.end)} step=".1" value={Math.max(music.start, Math.min(music.end, audio.currentTime))} onChange={event => audio.seek(Number(event.target.value))} /></>}
      {musicError && <p>{musicError}<button onClick={() => setRetry(value => value + 1)}>重试当前配乐</button></p>}
      <details><summary>音乐署名</summary><p>{project.track.rights.attribution} · 原曲节选、循环与滤波，随时空切换</p></details>
    </details>
    {musicError && <p role="alert" className="afternoon-audio-error">{musicError}<button onClick={() => setRetry(value => value + 1)}>重试配乐</button></p>}
    <p className="coastal-hint">{flying ? 'WASD 跑动 · X 放线 · Z 收线 · F 切换时空' : story.echoes.inspecting && story.node==='homeward' ? 'E 翻看信件 · F 回到那年' : story.echoes.inspecting ? '← → 调整 · E 操作 · F 回到那年' : story.echoes.open ? 'WASD 散步 · E 查看 · F 回到那年' : story.node==='end' ? 'F 切换两个下午' : dialogueOpen ? 'Enter 继续 · 1 / 2 回应 · Esc 离开对话' : 'WASD 散步 · E 互动 · Esc 松开鼠标'}</p>
  </>;
}
