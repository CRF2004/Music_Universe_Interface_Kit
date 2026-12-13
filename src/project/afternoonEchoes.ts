import type { AfternoonStoryState } from './afternoonStory';

export type EchoSite = 'home' | 'stream' | 'kite';
export const echoSites: readonly EchoSite[] = ['home','stream','kite'];

export const traces = {
  home: {
    title:'外公的收音机', action:'拧开收音机',
    present:'外公的收音机还在桌上。刻度盘上，外公用红笔点了一颗小星星。',
    memory:'还是这首曲子。搬家那天，外公拿指节敲了三下车窗。我闭着眼睛，假装还没醒。',
  },
  stream: {
    title:'信纸上的水印', action:'摊开旧信',
    present:'水渠干了。我把口袋里的信摊在石头上，纸上有两条交叉的折痕。',
    memory:'信背面是我当年的草稿。“小满，等我知道新家的地址……” 写了半行。我把它折回了船。',
  },
  kite: {
    title:'褪色的红带', action:'蹲下看木桩',
    present:'树长高了。只有线轴底下的小木桩还在。红布下面，露出几道浅浅的刻痕。',
    memory:'每道刻痕旁都有一个年份。最后一行是外公的字：“小满又来过。新号码在收音机背面。”',
  },
};

export interface EchoState {
  found: readonly EchoSite[];
  open: EchoSite | 'road' | null;
  inspecting: boolean;
  dial: number;
  fold: number;
  revisit: boolean;
  manual: boolean;
  letters: 0|1|2|3;
  ridgeTime: number|null;
}
export const initialEchoes = (): EchoState => ({
  found:[],open:null,inspecting:false,dial:2,fold:0,letters:0,ridgeTime:null,revisit:false,manual:false,
});

export function resonance(e:EchoState) {
  if(e.open==='stream') return e.fold/2;
  const target=e.open==='kite'?4:7;
  return Math.max(0,1-Math.abs(e.dial-target)/6)**2;
}

export function echoCutoff(s:AfternoonStoryState, signal:number) {
  if(!s.active || !presentDay(s)) return 19500;
  if(s.node==='end') return s.echoes.found.length===3 ? 18000 : 4900;
  const e=s.echoes;
  if(s.location==='ridge' && e.ridgeTime!==null) return 13900;
  const clarity=e.inspecting ? resonance(e) : signal/20;
  return 830 + 420*e.found.length + (e.inspecting ? 15600 : 6400)*clarity;
}

export function presentDay(s: AfternoonStoryState) {
  return !s.active || !!s.echoes.open || (s.node==='end' && !s.echoes.revisit);
}

export function nearbyEcho(s: AfternoonStoryState): EchoSite | null {
  if (!s.active || s.node==='end' || s.hands.mode!=='idle' ||
      s.creek.mode==='playing' || s.creek.mode==='paused') return null;
  const here = s.location;
  return here==='home' || here==='stream' || here==='kite' ? here : null;
}

export function closeEcho(s: AfternoonStoryState): AfternoonStoryState {
  if (!s.echoes.open) return s;
  return {...s,echoes:{...initialEchoes(),found:s.echoes.found,letters:s.echoes.letters}};
}

export type EchoInput = 'listen' | 'remember' | 'close' | 'inspect' | 'left' | 'right' | 'assist' | 'read';
export function answerEcho(s: AfternoonStoryState, input: EchoInput): AfternoonStoryState {
  const e = s.echoes;
  if (input==='close') return closeEcho(s);
  if (s.active && s.node==='end' && input==='listen')
    return {...s,echoes:{...e,revisit:!e.revisit,manual:true}};
  const site = nearbyEcho(s);
  if (input==='listen' && s.active && s.node!=='end' && s.hands.mode==='idle' &&
      (s.creek.mode==='idle'||s.creek.mode==='complete'))
    return e.open ? closeEcho(s) : {...s,echoes:{...e,open:site ?? 'road'}};
  if (!site || e.open!==site) return s;
  if(input==='read' && site==='home' && s.node==='homeward'){
    if(e.letters===3) return closeEcho(s);
    const letters=e.letters===0?1:e.letters===1?2:3;
    return {...s,history:[...s.history,postmarks[e.letters]],echoes:{...e,letters,inspecting:true}};
  }
  if(input==='inspect') return {...s,echoes:{...e,inspecting:true,fold:0,dial:site==='kite'?0:2}};
  if(!e.inspecting) return s;
  if(input==='assist') return {...s,echoes:{...e,dial:site==='kite'?4:7,fold:2}};
  if(input==='left'||input==='right') {
    const step=input==='right'?1:-1;
    return {...s,echoes:site==='stream' ? {...e,fold:Math.max(0,Math.min(2,e.fold+step))} :
      {...e,dial:Math.max(0,Math.min(10,e.dial+step))}};
  }
  if(input!=='remember'||resonance(e)<1) return s;
  if (e.found.includes(site)) return closeEcho(s);
  const trace = traces[site];
  return {...s,history:[...s.history,trace.title+' · '+trace.memory],
    echoes:{...initialEchoes(),found:[...e.found,site],letters:e.letters}};
}

export const postmarks=[
  '七月十二日　“小溪修了水渠。你说船过不去，我今天试了，两边一起放水就行。”',
  '八月三十日　“暑假快完了。你要是来不了，告诉我一声。别让我天天去桥上看。”',
  '信封背面是外公的字。“又问了一次。他说下个暑假。” 下面还有两行，还是“下个暑假”。最后一次，电话响到自动挂断，我没接。'
] as const;

// The ridge is inside the looping M3 passage. Both shots follow the same
// media clock, including a wrap at the end of the passage.
export function ridgeElapsed(start:number,time:number){
  return (time-start+36.3)%36.3;
}
export function callLine(time:number){
  if(time<7.5) return '把收音机翻过来。我照着外公留下的号码，一个数字一个数字地拨。';
  if(time<10.5) return '“喂？”　“……小满？”';
  if(time<14) return '“我是……”　“我知道。”';
  if(time<17.5) return '“那封信，对不起。我一直没回。”';
  if(time<20.5) return '“你回来了？”　“嗯。”';
  if(time<23.5) return '“那你等我一下。”';
  return '电话挂断了。桥那头，脚步声越来越近。';
}

export function echoEnding(found: readonly EchoSite[]) {
  if (found.length===3) return {title:'好久不见',text:'“小满，那封信，对不起。”　“你回来了？”　“嗯。”　“那你等我一下。”'};
  if (found.length) return {title:'带它回家',text:found.includes('kite')?'我给收音机背面的号码发了一条消息：“小满，对不起。我在老桥这头，等你。”':'我把信写完，托邻居带给小满。这次先写了自己的地址，又添了一句：“对不起。你愿意的话，换我去找你。”'};
  return {title:'留在下午',text:'我交了钥匙，却没上回城的车。信还在口袋里。先去桥边看看吧，以前都是小满在那里等我。'};
}
