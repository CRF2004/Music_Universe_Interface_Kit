import { callLine, echoEnding, presentDay } from '../project/afternoonEchoes';
import AfternoonEchoPanel from './AfternoonEchoPanel';
import { AfternoonPortrait } from './AfternoonPortrait';
import { useEffect, useRef, useState } from 'react';
import { useAfternoonStoryStore } from '../state/useAfternoonStoryStore';
import { useProjectStore } from '../state/useProjectStore';
import { afternoonStoryCard, afternoonStoryPresentation, storyCanAct } from '../project/afternoonStory';
import { blocksWorldInteractionKey } from '../interaction/interactionInput';
import { useWorldStore } from '../state/useWorldStore';
import { useExperienceSettingsStore } from '../state/useExperienceSettingsStore';
import './afternoonStory.css';
import { creekHint, creekStage } from '../project/afternoonCreek';
import { handInstructions } from '../project/afternoonHands';
import { afternoonRelease, AFTERNOON_TITLE } from '../project/afternoonEntry';
import { afternoonSceneStatus, useAfternoonSceneLoading } from '../world/afternoonSceneLoading';

const places = { home: '家门', stream: '溪边', kite: '背坡风筝旁', ridge: '山脊', roof: '屋顶重现的路口' };
import { useAfternoonPlaybackController } from '../music/runtime/useAfternoonPlaybackController';
export default function AfternoonStoryHUD() {
  const { flying, fly, story, inReach, waitingForCompanion, dialogueOpen, setDialogueOpen } = useAfternoonStoryStore();
  const project = useProjectStore(state => state.project);
  const { preparingMusic, music, musicError, playing, phoneTime, creekFlow, start, restart, choose, seek, retry, togglePlayback } = useAfternoonPlaybackController();
  const muted = useExperienceSettingsStore(state => state.musicMuted);
  const toggleMute = useExperienceSettingsStore(state => state.toggleMusicMuted);
  const effectsMuted=useExperienceSettingsStore(state=>state.effectsMuted);
  const effectsVolume=useExperienceSettingsStore(state=>state.effectsVolume);
  const toggleEffectsMuted=useExperienceSettingsStore(state=>state.toggleEffectsMuted);
  const setEffectsVolume=useExperienceSettingsStore(state=>state.setEffectsVolume);
  const reduced = useWorldStore(state => state.reducedEffects);
  const setReduced = useWorldStore(state => state.setReducedEffects);
  const worldReady = useWorldStore(state => state.activeWorld?.id === project.scene.id);
  const sceneModels = useAfternoonSceneLoading(state => state.models);
  const [sceneTimedOut, setSceneTimedOut] = useState(false);
  const sceneStatus = afternoonSceneStatus(worldReady, sceneModels, sceneTimedOut);
  const [lineIndex, setLineIndex] = useState(0);
  const [showEnding, setShowEnding] = useState(true);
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
  const today = presentDay(story);
  useEffect(() => {
    if (!afternoonRelease) return;
    const timer = window.setTimeout(() => setSceneTimedOut(true), 20000);
    return () => window.clearTimeout(timer);
  }, []);
  useEffect(()=>{
    document.body.classList.toggle('afternoon-today',today);
    return ()=>document.body.classList.remove('afternoon-today');
  },[today]);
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
          if (option) { event.preventDefault(); choose(option.id); }
          return;
        }
        if (['e', 'E', 'Enter', ' '].includes(event.key) && target?.tagName !== 'BUTTON') {
          event.preventDefault();
          if (!finalLine) setLineIndex(value => value + 1);
          else if (card.options.length === 1) choose(card.options[0].id);
        }
      } else if (event.code === 'KeyE' && inReach && canAct && presentation.mode !== 'end') {
        event.preventDefault();
        if (presentation.mode === 'talk') { document.exitPointerLock?.(); setDialogueOpen(true); }
        else if (card.options[0]) choose(card.options[0].id);
      }
    };
    window.addEventListener('keydown', keydown);
    return () => window.removeEventListener('keydown', keydown);
  }, [flying,fly,story.node,story.active, story.echoes.open, story.hands.mode, story.creek.mode, dialogueOpen, finalLine, card.options, inReach, canAct, presentation.mode, choose, setDialogueOpen]);
  const startStory = () => {
    document.exitPointerLock?.();
    useWorldStore.getState().setHelpOpen(false);
    start();
  };
  return <>
    <header className="coastal-brand"><span className="coastal-mark">✦</span><span>{AFTERNOON_TITLE}<small>{afternoonRelease ? 'BRING THE AFTERNOON HOME' : 'THE LAST SUMMER AFTERNOON'}</small></span></header>
    <nav className="coastal-tools" aria-label="Story controls">
      {story.active && <button onClick={restart}>重走这个下午</button>}
      <button aria-pressed={reduced} onClick={() => setReduced(!reduced)}>轻量模式</button>
      <button aria-label={afternoonRelease ? '打开试玩说明与署名' : undefined} onClick={() => useWorldStore.getState().setHelpOpen(true)}>{afternoonRelease ? '说明与署名' : '操作'}</button>
      {story.active && <details className="afternoon-journal"><summary>回看</summary><div>{story.history.length ? story.history.map((item, index) => <p key={index}>{item}</p>) : <p>这个下午才刚开始。</p>}</div></details>}
    </nav>
    {!story.active ? <section className={afternoonRelease ? 'afternoon-start afternoon-release-start' : 'afternoon-start'} aria-label={afternoonRelease ? AFTERNOON_TITLE : '故事排演入口'}>
      <p>交钥匙前一天 · 初秋</p><h1>把下午<br />带回家</h1>
      <p>清理外公的老屋时，我翻到小满的来信。信上只有一句，明年暑假，你还回来吗？<br />交钥匙之前，我想找到小满，亲口跟她说声对不起。</p>
      <button disabled={!worldReady || preparingMusic || afternoonRelease && sceneStatus === 'loading'} onClick={startStory}>{afternoonRelease && musicError ? '先进入故事' : '开始这个下午'}</button>
      {(afternoonRelease ? sceneStatus === 'loading' : !worldReady) && <p role="status">正在准备星球与小路…</p>}
      {afternoonRelease && (sceneStatus === 'degraded' || sceneStatus === 'blocked') && <div role="alert">
        <p>{sceneStatus === 'degraded' ? '部分场景暂未载入。你可以先用简化画面继续。' : '场景启动超时，请重新载入。'}</p>
        <button onClick={() => window.location.reload()}>重新载入场景</button>
      </div>}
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
        <small>一起送船 · {creekStage(story.creek) === 0 ? '第一座桥洞' : '第二号桥洞'}　·　{creekFlow>.64?'水流加快':'水流平缓'}</small>
        <p><strong>小满</strong> {creekHint(story.creek, story.facts.boatRole === 'playerHelm' ? 'playerHelm' : 'xiaomanHelm')}</p>
        {story.creek.mode === 'paused' ? <button onClick={() => useAfternoonStoryStore.getState().resumeCreek()} disabled={!inReach}>继续送纸船 · E</button> : <span>{story.facts.boatRole === 'playerHelm' ? 'A / D 调整船位' : 'A 左水口 / D 右水口 · 按住空格放水'} · Esc 暂时离开</span>}
        {(story.creek.stalled >= 8 || story.creek.assisted) && <button disabled={story.creek.assisted} onClick={() => useAfternoonStoryStore.getState().assistCreek()}>{story.creek.assisted ? '一起慢慢来 · 已放宽过桥位置' : '我们一起慢慢来'}</button>}
      </section>}
      {dialogueOpen && canAct && presentation.mode === 'talk' && <div className="afternoon-conversation" role="dialog" aria-label="人物对话" aria-modal="false" data-story-node={story.node}>
        {finalLine && card.options.length > 1 && <div className="afternoon-replies" role="group" aria-label="你的回应">{card.options.map((option, index) => <button key={option.id} onClick={() => choose(option.id)}><kbd>{index + 1}</kbd>{option.label}</button>)}</div>}
        <div className="afternoon-dialogue-shell">
          <AfternoonPortrait kind={speech?.speaker.includes('外公') ? 'grandfather' : speech?.speaker === '你' ? 'player' : 'xiaoman'} />
          <div key={story.node+lineIndex} ref={content} tabIndex={-1} className="afternoon-speech"><span className="afternoon-speaker">{speech?.speaker ?? '小满'}</span><p>{speech?.text}</p></div>
          <button aria-label="离开对话" className="afternoon-close-talk" onClick={() => setDialogueOpen(false)}>×</button>
          {!finalLine ? <button className="afternoon-next-line" onClick={() => setLineIndex(value => value + 1)}>继续 <span>↵</span></button> : card.options.length === 1 ? <button className="afternoon-next-line" onClick={() => choose(card.options[0].id)}>{card.options[0].label} <span>↵</span></button> : <small className="afternoon-dialogue-footnote">选择你的回应 · Esc 暂时离开</small>}
        </div>
      </div>}
      {story.node === 'end' && showEnding && (!story.echoes.revisit || story.echoes.manual) && <section className="afternoon-ending" aria-label="这个下午留下的事"><small>旧物　{story.echoes.found.length} / 3</small><h2>{ending.title}</h2><p aria-live="polite">{phoneTime && playing ? callLine(phoneTime) : ending.text}</p><ul>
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
      {music && <><div><button onClick={togglePlayback}>{playing ? '暂停配乐' : '继续配乐'}</button></div>
        <input aria-label="当前乐段进度" type="range" min={music.start} max={music.end} step=".1" value={music.position} onChange={event => seek(Number(event.target.value))} /></>}
      {musicError && <p>{musicError}<button onClick={retry}>重试当前配乐</button></p>}
      <details><summary>音乐署名</summary><p>{project.track.rights.attribution} · 原曲节选、循环与滤波，随时空切换</p></details>
    </details>
    {afternoonRelease && story.active && sceneStatus === 'degraded' && <details className="afternoon-sound-menu afternoon-scene-recovery" aria-label="场景载入提示">
      <summary>部分画面暂不可用</summary>
      <p>重新载入会从故事开头开始。</p>
      <button onClick={() => window.location.reload()}>重新载入场景</button>
    </details>}
    {musicError && <p role="alert" className="afternoon-audio-error">{musicError}<button onClick={retry}>重试配乐</button></p>}
    <p className="coastal-hint">{flying ? 'WASD 跑动 · X 放线 · Z 收线 · F 切换时空' : story.echoes.inspecting && story.node==='homeward' ? 'E 翻看信件 · F 回到那年' : story.echoes.inspecting ? '← → 调整 · E 操作 · F 回到那年' : story.echoes.open ? 'WASD 散步 · E 查看 · F 回到那年' : story.node==='end' ? 'F 切换两个下午' : dialogueOpen ? 'Enter 继续 · 1 / 2 回应 · Esc 离开对话' : 'WASD 散步 · E 互动 · Esc 松开鼠标'}</p>
  </>;
}
