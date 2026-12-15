import { useCallback, useEffect, useState } from 'react';
import { blocksWorldInteractionKey } from '../interaction/interactionInput';
import { useAudioPlayerStore } from '../music/player/useAudioPlayerStore';
import { nearbyEcho, postmarks, ridgeElapsed, resonance, presentDay, traces, type EchoSite } from '../project/afternoonEchoes';
import { useAfternoonStoryStore } from '../state/useAfternoonStoryStore';
import { useWorldStore } from '../state/useWorldStore';
import './afternoonEcho.css';

export default function AfternoonEchoPanel() {
  const {story,echo,dialogueOpen,flying} = useAfternoonStoryStore();
  const blocked = useWorldStore(s=>s.helpOpen || s.isPaused);
  const site = nearbyEcho(story);
  const end = story.node==='end';
  const {open,found,inspecting,dial,fold} = story.echoes;
  const signal=useAfternoonStoryStore(s=>s.signal);
  const [memory,setMemory] = useState<EchoSite|null>(null);
  const available = !blocked && !dialogueOpen && (end || (story.hands.mode==='idle' && story.creek.mode!=='playing' && story.creek.mode!=='paused'));
  const {letters,ridgeTime}=story.echoes;
  const onRidge=open && story.location==='ridge' && ridgeTime!==null;
  const time=useAudioPlayerStore(s=>onRidge?s.currentTime:0);
  const elapsed=ridgeElapsed(ridgeTime??0,time);
  const reading=site==='home' && story.node==='homeward';
  const route=story.node==='departure' && story.facts.mapOwner==='player'?'去小溪，沿着地上的浅色小路走。':
    story.node==='backside'?'去背坡，找当年拴风筝的木桩。':
    story.node==='homeward'?'回老屋，看看收音机下压着的信。':'沿小路寻找琴声。';
  const ready=resonance(story.echoes)===1;
  const near=!!site && (inspecting || signal>=14);
  const destination=story.node==='departure'&&site==='home'&&story.facts.mapOwner==='player'||
    story.node==='backside'&&site==='stream';
  const perform=useCallback(()=>{
    if(!open || !near) return;
    if(destination) return;
    if(reading) echo('read');
    else if(!inspecting) echo('inspect');
    else if(!ready) echo(site==='stream'?'right':'assist');
    else {setMemory(site);echo('remember');}
  },[echo,open,near,inspecting,ready,site,reading,destination]);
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
      else if (open && event.code==='KeyE') perform();
      else if(inspecting && !reading && event.code==='ArrowLeft') echo('left');
      else if(inspecting && !reading && event.code==='ArrowRight') echo('right');
      else return;
      event.preventDefault();
    };
    window.addEventListener('keydown',key);
    return ()=>window.removeEventListener('keydown',key);
  },[available,open,site,memory,echo,inspecting,perform,reading]);
  if (!available) return null;
  if(flying)return <button className="time-tab time-end" onClick={()=>echo('listen')}><kbd>F</kbd>{open?'再看风筝':'看看今天'}</button>;
  if (end) return <button className="time-tab time-end" onClick={()=>echo('listen')}>
    <kbd>F</kbd>{presentDay(story)?'再看一眼那年夏天':'回到今天'}</button>;
  const trace=site && traces[site];
  const strength=inspecting ? resonance(story.echoes) : signal/20;
  const label=site==='home'?'调到红星处':site==='kite'?'转到有刻痕的一面':'沿折痕折船';
  return <section className="time-paper" aria-label="两个下午">
    <button className="time-tab" aria-expanded={!!open} onClick={()=>echo('listen')}>
      <kbd>F</kbd>{open?'回到那年':'看看今天'}{trace && ' · '+trace.title}{site && found.includes(site)?' ✓':''}
    </button>
    {onRidge ? <div className="time-page" role="status">
      <small>山脊　／　今天</small>
      <p>{elapsed<3?'“你还记得怎么走回来吗？”':elapsed<7?'桥头第三棵树，往左拐。再走一段，就能看见外公家的屋顶。':
        '我一直记得。可每次写到“下个暑假”，我都怕她当真。后来连外公的电话也不敢接了。'}</p>
      <small>听完这一句，沿小路回老屋拆信。</small>
    </div> : open && <div className="time-page">
      <small>初秋　／　交钥匙之前　{found.length} / 3</small>
      <p>{reading && near ? letters ? postmarks[letters-1] : '收音机下面压着三封信，信封上写着同一个暑假。':
        destination && !inspecting ? route : near && trace ? trace.present : site?'靠近些。琴声越清楚，旧物就越近。':
        story.location==='ridge'?'山脚下的稻田，如今亮着一排排窗户。':route+' 琴声越清楚，旧物越近。'}</p>
      {reading && near ? <small>老屋来信　{letters} / 3</small> : <><div className="echo-signal"><span style={{width:100*strength+'%'}}/></div>
      <small>{strength===1?'琴声清晰':strength>.4?'琴声渐近':'琴声遥远'}</small></>}
      {inspecting && !reading && site==='home' && <small>拖动收音机右旋钮，或按左右键。</small>}
      {inspecting && !reading && <div className="echo-dial">
        <button aria-label="向左调整" onClick={()=>echo('left')}>←</button>
        <span aria-live="polite">{site==='home'?'FM '+(87+dial)+'　★ 94':site==='kite'?ready?'刻痕 · 05 06 09':'转动红带 '+dial+'/10':'折痕 '+fold+' / 2'}</span>
        <button aria-label="向右调整" onClick={()=>echo('right')}>→</button>
      </div>}
      {near && trace && (!destination || inspecting) && <button className="echo-action" onClick={perform}><kbd>E</kbd>{reading?['拆开第一封信','读下一封','翻到信封背面','把信放回去，回到那年'][letters]:!inspecting?trace.action:ready?'带回那年':site==='stream'?label:'帮我'+label}</button>}
    </div>}
    {memory===site && !open && trace && <div className="time-page" role="status">
      <small>那年夏天　／　{found.length} 件旧物</small>
      <p>{trace.memory}</p>
    </div>}
  </section>;
}
