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
    title:'信纸上的水印', action:'展开纸船',
    present:'桥洞堵住了。石缝里卡着一张发硬的纸，露出半个“满”字。',
    memory:'是我的笔迹。“小满，等我知道新家的地址……” 过了这么多年，还是只有这半行。',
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
  if (found.length===3) return {title:'好久不见',text:'我拨了红带上的号码。电话那头静了一会儿，响起三下轻轻的敲击。“这回，别装睡了。”'};
  if (found.length) return {title:'带它回家',text:found.includes('kite')?'我把号码存进手机。名字那栏，想了很久，最后还是写了“船长”。':'交完钥匙，我去了趟邮局。柜台上有明信片。这回，我先写下了自己的地址。'};
  return {title:'留在下午',text:'收房的人在门外等。我把钥匙从圈上褪下来。指腹上那道浅浅的印子，到车站才慢慢消下去。'};
}
