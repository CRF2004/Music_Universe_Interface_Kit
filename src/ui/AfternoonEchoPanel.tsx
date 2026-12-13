import { useEffect, useState } from 'react';
import { blocksWorldInteractionKey } from '../interaction/interactionInput';
import { echoKeys, nearbyEcho, phrases, type EchoInput } from '../project/afternoonEchoes';
import { useAfternoonStoryStore } from '../state/useAfternoonStoryStore';
import { useExperienceSettingsStore } from '../state/useExperienceSettingsStore';
import { useWorldStore } from '../state/useWorldStore';
import './afternoonEcho.css';

const inputs: Record<string, EchoInput> = { KeyF:'listen', KeyJ:0, KeyK:1, KeyL:2, Escape:'close' };
const heights = ['低','中','高'];
export default function AfternoonEchoPanel() {
  const { story, echo, dialogueOpen } = useAfternoonStoryStore();
  const blocked = useWorldStore(s => s.helpOpen || s.isPaused);
  const reduced = useWorldStore(s => s.reducedEffects);
  const silent = useExperienceSettingsStore(s => s.effectsMuted || !s.effectsVolume);
  const [hint,setHint] = useState(false);
  const site = nearbyEcho(story);
  const {open,step,missed,found} = story.echoes;
  useEffect(() => {
    if (!open) setHint(false);
    if (blocked) echo('close');
    if (!site || dialogueOpen || blocked) return;
    const close = () => echo('close');
    const key = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.repeat || event.ctrlKey || event.metaKey || event.altKey ||
          blocksWorldInteractionKey(event.target instanceof HTMLElement ? event.target : null)) return;
      const input = inputs[event.code];
      if (input === undefined || (!open && input !== 'listen')) return;
      if (input==='listen') document.exitPointerLock?.();
      event.preventDefault();
      echo(input);
    };
    window.addEventListener('keydown',key);
    window.addEventListener('blur',close);
    return () => {
      window.removeEventListener('keydown',key);
      window.removeEventListener('blur',close);
    };
  },[site,open,blocked,dialogueOpen,echo]);

  if (!site || blocked || dialogueOpen) return null;
  const phrase = phrases[site], solved = found.includes(site);
  const reveal = hint || silent || reduced || solved;
  return <section className="echo-paper" aria-label="聆听回声">
    <button className="echo-tab" aria-expanded={!!open} onClick={()=>echo('listen')}>
      <kbd>F</kbd>{open ? '收起' : solved ? '重听' : '聆听'} · {phrase.title}　{found.length}/3
    </button>
    {open && <div className="echo-sheet">
      <p aria-live="polite">{solved ? phrase.memory : phrase.source}</p>
      <div className="echo-score" aria-label="旋律">
        {phrase.notes.map((n,i) => <span key={i} data-done={solved || i<step}
          style={{top: reveal || i<step ? 11*(1-n) : 0}}>{reveal || i<step ? echoKeys[n] : '·'}</span>)}
      </div>
      {!solved && <>
        <p role="status">{missed ? '从第一声再试。可以重听，也可以看谱。' : '照着刚才的声音，回敲三下。'}</p>
        <div className="echo-keys">{([0,1,2] as const).map(n=>
          <button key={n} onClick={()=>echo(n)}>{echoKeys[n]}　{heights[n]}</button>)}</div>
      </>}
      <div className="echo-keys">
        <button onClick={()=>echo('repeat')}>再听一遍</button>
        {solved ? <button onClick={()=>echo('close')}>记进回看</button> :
          !silent && !reduced && <button aria-pressed={hint} onClick={()=>setHint(!hint)}>{hint?'收起音名':'看谱提示'}</button>}
      </div>
    </div>}
  </section>;
}
