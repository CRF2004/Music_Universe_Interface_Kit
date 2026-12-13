import { useEffect, useState } from 'react';
import { blocksWorldInteractionKey } from '../interaction/interactionInput';
import { nearbyEcho, presentDay, traces, type EchoSite } from '../project/afternoonEchoes';
import { useAfternoonStoryStore } from '../state/useAfternoonStoryStore';
import { useWorldStore } from '../state/useWorldStore';
import './afternoonEcho.css';

export default function AfternoonEchoPanel() {
  const {story,echo,dialogueOpen} = useAfternoonStoryStore();
  const blocked = useWorldStore(s=>s.helpOpen || s.isPaused);
  const site = nearbyEcho(story);
  const end = story.node==='end';
  const {open,found} = story.echoes;
  const [memory,setMemory] = useState<EchoSite|null>(null);
  const available = !blocked && !dialogueOpen && (end || !!site);
  useEffect(()=>{
    if (!memory) return;
    const timer=window.setTimeout(()=>setMemory(null),7500);
    return ()=>window.clearTimeout(timer);
  },[memory]);
  useEffect(()=>{
    if (!available || open || site!==memory) setMemory(null);
    if (!available) return;
    const key = (event:KeyboardEvent) => {
      if (event.defaultPrevented || event.repeat || event.ctrlKey || event.altKey || event.metaKey ||
        blocksWorldInteractionKey(event.target instanceof HTMLElement ? event.target : null)) return;
      if (event.code==='KeyF') {
        document.exitPointerLock?.();
        echo('listen');
      } else if (open && event.code==='Escape') echo('close');
      else if (open && event.code==='KeyE') { setMemory(open); echo('remember'); }
      else return;
      event.preventDefault();
    };
    window.addEventListener('keydown',key);
    return ()=>window.removeEventListener('keydown',key);
  },[available,open,site,memory,echo]);
  if (!available) return null;
  if (end) return <button className="time-tab time-end" onClick={()=>echo('listen')}>
    <kbd>F</kbd>{presentDay(story)?'再看一眼那年夏天':'回到今天'}</button>;
  if (!site) return null;
  const trace=traces[site];
  return <section className="time-paper" aria-label="两个下午">
    <button className="time-tab" aria-expanded={!!open} onClick={()=>echo('listen')}>
      <kbd>F</kbd>{open?'回到那年':'看看今天'} · {trace.title}{found.includes(site)?' ✓':''}
    </button>
    {open && <div className="time-page">
      <small>今天　／　交钥匙之前</small>
      <p>{trace.present}</p>
      <button onClick={()=>{setMemory(open);echo('remember');}}><kbd>E</kbd>{trace.action}，回到那年</button>
    </div>}
    {memory===site && !open && <div className="time-page" role="status">
      <small>那年夏天　／　{found.length} 件旧物</small>
      <p>{trace.memory}</p>
    </div>}
  </section>;
}
