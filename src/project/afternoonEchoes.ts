import type { AfternoonStoryState } from './afternoonStory';

export type EchoSite = 'home' | 'stream' | 'kite';
export const echoSites: readonly EchoSite[] = ['home','stream','kite'];

export const traces = {
  home: {
    title:'碗沿的缺口', action:'摸一摸缺口',
    present:'清屋的人把碗摞在桌上。最上面那只，沿口缺了一小块。',
    memory:'走的那天，外公拿指节敲了三下车窗。我闭着眼睛，假装还没醒。',
  },
  stream: {
    title:'信纸上的水印', action:'翻看背面',
    present:'桥边的石头还在。我把旧信纸放在上面，顺着折痕摊开。',
    memory:'信背面是我当年的草稿。“小满，等我知道新家的地址……” 过了这么多年，还是只有这半行。',
  },
  kite: {
    title:'褪色的红带', action:'翻到背面',
    present:'线轴不在了。木桩上还有一截布，背面透出几道蓝墨水。',
    memory:'一串电话号码。底下是外公的小字：“小满换号了。你要是回来，给她打一个。”',
  },
};

export interface EchoState {
  found: readonly EchoSite[];
  open: EchoSite | null;
  revisit: boolean;
  manual: boolean;
}
export const initialEchoes = (): EchoState => ({found:[],open:null,revisit:false,manual:false});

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
  return {...s,echoes:{...initialEchoes(),found:s.echoes.found}};
}

export type EchoInput = 'listen' | 'remember' | 'close';
export function answerEcho(s: AfternoonStoryState, input: EchoInput): AfternoonStoryState {
  const e = s.echoes;
  if (input==='close') return closeEcho(s);
  if (s.active && s.node==='end' && input==='listen')
    return {...s,echoes:{...e,revisit:!e.revisit,manual:true}};
  const site = nearbyEcho(s);
  if (!site) return s;
  if (input==='listen') return e.open ? closeEcho(s) : {...s,echoes:{...e,open:site}};
  if (e.open!==site) return s;
  if (e.found.includes(site)) return closeEcho(s);
  const trace = traces[site];
  return {...s,history:[...s.history,trace.title+' · '+trace.memory],
    echoes:{...initialEchoes(),found:[...e.found,site]}};
}

export function echoEnding(found: readonly EchoSite[]) {
  if (found.length===3) return {title:'好久不见',text:'“小满，那封信……对不起，让你等了这么久。”电话那头静了一会儿。“你还在老屋吗？我快到桥边了。”'};
  if (found.length) return {title:'带它回家',text:found.includes('kite')?'我给红带上的号码发了一条消息：“小满，对不起。我在老桥这头，等你。”':'我把信写完，托邻居带给小满。这次先写了自己的地址，又添了一句：“对不起。你愿意的话，换我去找你。”'};
  return {title:'留在下午',text:'我交了钥匙，却没上回城的车。信还在口袋里。先去桥边看看吧，以前都是小满在那里等我。'};
}
