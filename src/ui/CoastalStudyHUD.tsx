import { AFTERNOON_ID, afternoonStops } from '../project/afternoonWhitebox';
import { useEffect, useRef, useState } from 'react';
import { projectTrackKey, useProjectStore } from '../state/useProjectStore';
import { useAudioPlayerStore } from '../music/player/useAudioPlayerStore';
import { useInteractionStore } from '../state/useInteractionStore';
import { useWorldStore } from '../state/useWorldStore';
import { useRuntimeAsset } from '../assets/runtimeAssetManifest';
import { useExperienceSettingsStore } from '../state/useExperienceSettingsStore';
import ProjectEditorPanel from './ProjectEditorPanel';
import './coastalStudy.css';
import { CHILDHOOD_ASSET_ID, childhoodStoryMusicScenes, studyChapters } from '../project/childhoodScore';
import { windInstructions, windStage } from '../interaction/windGardenRuntime';
import { interactionEventBus } from '../interaction/interactionRuntime';
import AfternoonStoryHUD from './AfternoonStoryHUD';

const time = (value: number) => `${Math.floor(value / 60)}:${String(Math.floor(value % 60)).padStart(2, '0')}`;

function CoastalStudyHUD() {
  const project = useProjectStore(state => state.project);
  const wind = project.scene.windGarden;
  const afternoon = project.id === AFTERNOON_ID;
  const musicScoreReview = afternoon && project.track.source === 'asset' && project.track.assetId === CHILDHOOD_ASSET_ID && new URLSearchParams(window.location.search).get('music-score') === 'review';
  const chapters = studyChapters(project.timeline.cues);
  const musicCredit = <details className="coastal-rights"><summary>音乐署名</summary><p>{project.track.rights.attribution}</p></details>;
  const player = useAudioPlayerStore();
  const flags = useInteractionStore(state => state.interactionFlags);
  const panel = useInteractionStore(state => state.activePanelId);
  const muted = useExperienceSettingsStore(state => state.musicMuted);
  const toggleMute = useExperienceSettingsStore(state => state.toggleMusicMuted);
  const setHelp = useWorldStore(state => state.setHelpOpen);
  const reduced = useWorldStore(state => state.reducedEffects);
  const setReduced = useWorldStore(state => state.setReducedEffects);
  const demo = useRuntimeAsset(project.track.assetId ?? 'crywolf-athetosis-demo', 'audio');
  const [loading, setLoading] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [error, setError] = useState('');
  const [previewingScene, setPreviewingScene] = useState<string | null>(null);
  const request = useRef<AbortController | null>(null);
  const previewRequest = useRef<AbortController | null>(null);
  const previewSceneId = useRef<string | null>(null);
  useEffect(() => () => request.current?.abort(), []);
  useEffect(() => {
    const cancel = () => {
      previewRequest.current?.abort();
      previewRequest.current = null;
      previewSceneId.current = null;
      setPreviewingScene(null);
      setPreviewLoading(false);
    };
    const unsubscribeProject = useProjectStore.subscribe((state, previous) => {
      if (state.activeProjectId !== previous.activeProjectId || projectTrackKey(state.project.track) !== projectTrackKey(previous.project.track)) cancel();
    });
    const unsubscribeReset = interactionEventBus.subscribe(event => {
      if (event.type === 'interaction.runtime-reset' && event.reason !== 'track-loaded') cancel();
    });
    return () => {
      unsubscribeProject();
      unsubscribeReset();
      const ownsPlayback = previewSceneId.current !== null;
      previewRequest.current?.abort();
      previewRequest.current = null;
      previewSceneId.current = null;
      if (ownsPlayback) useAudioPlayerStore.getState().pause();
    };
  }, []);
  useEffect(() => {
    if (!musicScoreReview || !previewingScene || previewSceneId.current !== previewingScene || !player.playing) return;
    const scene = childhoodStoryMusicScenes.find(item => item.id === previewingScene);
    if (scene && player.currentTime >= scene.end) {
      player.pause();
      previewSceneId.current = null;
      setPreviewingScene(null);
    }
  }, [musicScoreReview, player.currentTime, player.playing, previewingScene]);
  const previewScene = async (sceneId: string) => {
    const scene = childhoodStoryMusicScenes.find(item => item.id === sceneId);
    if (!scene || !musicScoreReview || previewRequest.current || loading) return;
    const abort = new AbortController();
    previewRequest.current = abort;
    const trackKey = projectTrackKey(project.track);
    const isCurrent = () => !abort.signal.aborted && previewRequest.current === abort && useProjectStore.getState().activeProjectId === project.id && projectTrackKey(useProjectStore.getState().project.track) === trackKey;
    const timer = window.setTimeout(() => {
      if (previewRequest.current !== abort) return;
      abort.abort();
      previewSceneId.current = null;
      setPreviewingScene(null);
      setError('载入超时，请重试。');
    }, 15000);
    previewSceneId.current = scene.id;
    setPreviewingScene(scene.id);
    setPreviewLoading(true);
    setError('');
    try {
      if (!useAudioPlayerStore.getState().track) {
        if (project.track.source === 'local-file') throw new Error('请先在音乐设置中重新载入这首歌曲。');
        if (demo.status !== 'ready') throw new Error('演示曲暂不可用，请稍后重试。');
        const response = await fetch(demo.asset.url, { signal: abort.signal });
        if (!response.ok) throw new Error('演示曲载入失败，请重试。');
        const blob = await response.blob();
        if (!isCurrent()) return;
        await useAudioPlayerStore.getState().load(new File([blob], `${project.track.title}.ogg`, { type: blob.type || 'audio/ogg' }), { assetTrack: project.track, reattach: true, signal: abort.signal });
      }
      if (!isCurrent()) return;
      const store = useAudioPlayerStore.getState();
      if (!store.track || store.status !== 'ready') throw new Error(store.error ?? '音乐尚未载入，请重试。');
      store.pause();
      store.seek(scene.start + 0.15);
      await store.play();
      if (useAudioPlayerStore.getState().error) throw new Error(useAudioPlayerStore.getState().error ?? '播放失败。');
    } catch (reason) {
      if (previewRequest.current === abort) {
        previewSceneId.current = null;
        setPreviewingScene(null);
        setError(abort.signal.aborted ? '载入超时，请重试。' : reason instanceof Error ? reason.message : '播放失败，请重试。');
      }
    } finally {
      window.clearTimeout(timer);
      if (previewRequest.current === abort) {
        previewRequest.current = null;
        setPreviewLoading(false);
      }
    }
  };
  const play = async () => {
    if (player.playing) { player.pause(); return; }
    setError(''); setLoading(true);
    const abort = new AbortController(); request.current = abort;
    const timer = window.setTimeout(() => abort.abort(), 15000);
    try {
      if (!useAudioPlayerStore.getState().track) {
        if (project.track.source === 'local-file') throw new Error('请打开音乐设置，重新选择这首歌曲，再进入花园。');
        if (demo.status !== 'ready') throw new Error('演示曲暂不可用，请打开音乐设置，选择自己的歌曲。');
        const response = await fetch(demo.asset.url, { signal: abort.signal });
        if (!response.ok) throw new Error('演示曲载入失败，请重试或选择自己的歌曲。');
        const blob = await response.blob();
        if (abort.signal.aborted || useProjectStore.getState().activeProjectId !== project.id) return;
        await useAudioPlayerStore.getState().load(new File([blob], `${project.track.title}.ogg`, { type: blob.type || 'audio/ogg' }), { assetTrack: project.track });
      }
      if (abort.signal.aborted || useProjectStore.getState().activeProjectId !== project.id) return;
      setHelp(false); localStorage.setItem('music-universe.onboarding-seen', 'true');
      await useAudioPlayerStore.getState().play();
      const current = useAudioPlayerStore.getState();
      if (current.error) throw new Error(current.error);
    } catch (error) {
      if (!abort.signal.aborted) setError(error instanceof Error ? error.message : '播放失败，请重试。');
      else setError('载入已取消或超时，请重试。');
    } finally { window.clearTimeout(timer); setLoading(false); request.current = null; }
  };
  const routeNext = Number(flags['afternoon.route.next'] ?? 0);
  const objective = afternoon ? routeNext === 6 ? '整圈走通了。你从另一侧回到了同一个家。' : `路线排演 ${routeNext + 1}/6 · 沿浅色小路去${routeNext === 5 ? '家门' : afternoonStops[routeNext + 1].label}。机关会在下一轮接入。` : wind ? windStage(flags) === 'align' ? !wind.catchOnCue ? '再按 E 一次，让风车迎风。' : !player.playing && !player.ended ? '音乐暂停了。继续播放，风就会经过。' : windInstructions.align : windInstructions[windStage(flags)] : flags['journey.completed'] === true ? '记忆已送达。留一会儿，听完这首歌。' : flags['memory.received'] === true ? '03 / 沿着石径，走向离场门。' : flags['journey.started'] === true ? '02 / 去左侧的记忆工坊，取回那段回声。' : '01 / 向前走，与引导员交谈。';
  return <>
    <header className="coastal-brand"><span className="coastal-mark">✦</span><span>MUSIC UNIVERSE <small>ART DIRECTION STUDY / 01</small></span></header>
    <nav aria-label="Study controls" className="coastal-tools">
      {!wind && !afternoon && <ProjectEditorPanel />}
      {(wind || afternoon) && player.started && <button aria-label="Restart wind garden" onClick={() => void player.restartJourney()}>再玩一次</button>}
      <button aria-label="Open journey guide" onClick={() => setHelp(true)}>操作</button>
      <button aria-label="Study reduced effects" aria-pressed={reduced} onClick={() => { setReduced(!reduced); localStorage.setItem('music-universe.reduced-effects', String(!reduced)); }}>轻量模式</button>
    </nav>
    {!player.started && !panel && <div className="coastal-veil" aria-hidden="true" />}
    {!player.started && !panel && <section className="coastal-intro" aria-label="Echo Garden introduction">
      <p className="coastal-eyebrow">A PLACE TO KEEP A SONG</p>
      <h1>{afternoon ? 'Bring the' : wind ? 'Catch the' : 'Echo'}<br /><em>{afternoon ? 'Afternoon.' : wind ? 'Wind.' : 'Garden.'}</em></h1>
      <p className="coastal-chinese">{afternoon ? '把 下 午 带 回 家' : wind ? '把 风 带 回 来' : '回 声 花 园'}</p>
      <p className="coastal-copy">{afternoon ? <>沿着小路，绕过星球另一面。<br />溪边会遇见一个孩子，家里有人等你回来。</> : wind ? <>找到纸风车，唤醒一条花径。<br />一段可以亲手参与的童年。</> : <>走过晨光与树影，<br />把一段记忆带回家。</>}</p>
      <button aria-label="Enter Echo Garden" className="coastal-enter" disabled={loading || previewLoading} onClick={() => void play()}>{loading ? '正在载入音乐…' : '进入花园'} <span>↗</span></button>
      <p className="coastal-credit">MUSIC / {project.track.title}<br />{afternoon ? '整圈路线简模 · 走路 / 相遇 / 归家' : wind ? '风车玩法样片 · 寻找 / 转动 / 探索' : '原创场景试作 · 随音乐散步'}</p>
      {musicCredit}
    </section>}
    {player.started && !panel && <>
      <p className="coastal-objective" role="status" aria-label="Study journey objective">{objective}</p>
      <section className="coastal-player" aria-label="Study music player">
        <div><button aria-label="Study music play pause" onClick={() => void play()}>{player.playing ? 'Ⅱ' : '▶'}</button><span>{project.track.title} <small>{time(player.currentTime)} / {time(player.duration)}</small></span><button aria-label="Study music mute" aria-pressed={muted} onClick={toggleMute}>{muted ? '静音中' : '声音'}</button></div>
        <input aria-label="Study music progress" type="range" min={0} max={player.duration || 1} step=".1" value={player.currentTime} onChange={e => player.seek(Number(e.target.value))} />
        {!wind && !afternoon && <div className="coastal-chapters">{chapters.map(chapter => <button key={chapter.id} title={`${chapter.label} · ${time(chapter.position * player.duration)}`} onClick={() => player.seek(Math.min(player.duration, chapter.position * player.duration + .15))}>{chapter.label}</button>)}</div>}
        {musicCredit}
      </section>
    </>}
    {musicScoreReview && !panel && <section className="coastal-score-review" aria-label="Childhood music scene rehearsal">
      <h2>音乐排演 <small>候选切点 · 点击场景试听原曲</small></h2>
      <p>每段在候选出口自动暂停；音乐先后和情绪走向按剧情场次安排。切点仍待听感确认。</p>
      <div>{childhoodStoryMusicScenes.map(scene => <button key={scene.id} disabled={previewLoading || loading} aria-pressed={previewingScene === scene.id} onClick={() => void previewScene(scene.id)}>
        <strong>{scene.id} · {scene.label}</strong><small>{scene.trigger}</small><small>{time(scene.start)}–{time(scene.end)} · {scene.id === 'M4' ? '明显渐弱的尾声' : scene.id === 'M3' ? '前段准备，1:36 后较强' : '中等能量候选'}</small>
      </button>)}</div>
      {previewLoading && <p role="status">正在载入这段音乐…</p>}
      {previewingScene && <button className="coastal-score-stop" onClick={() => {
        previewRequest.current?.abort(); previewRequest.current = null;
        previewSceneId.current = null;
        useAudioPlayerStore.getState().pause(); setPreviewingScene(null); setPreviewLoading(false);
      }}>{previewLoading ? '取消载入' : '停止当前试听'}</button>}
    </section>}
    {!panel && <p className="coastal-hint">WASD 移动 <span>·</span> 点击世界后转动视角 <span>·</span> {afternoon ? '沿浅色小路绕行' : `E ${wind ? '操作' : '交谈'}`} <span>·</span> Esc 松开鼠标</p>}
    {(error || player.error) && <p role="alert" className="coastal-error">{error || player.error}</p>}
  </>;
}

export default function CoastalStudyEntry() {
  const projectId = useProjectStore(state => state.project.id);
  return projectId === AFTERNOON_ID && usesAfternoonStory(window.location.search)
    ? <AfternoonStoryHUD /> : <CoastalStudyHUD />;
}
import { usesAfternoonStory } from '../project/afternoonEntry';
