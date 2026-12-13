import type { AfternoonStoryState } from './afternoonStory';

export type EchoNote = 0 | 1 | 2;
export type EchoSite = 'home' | 'stream' | 'kite';
export const echoSites: readonly EchoSite[] = ['home','stream','kite'];
export const echoKeys = ['J','K','L'] as const;
export const echoPitches = [329.628,493.883,554.365] as const; // E4, B4, C#5
interface EchoPhrase {
  title: string;
  source: string;
  notes: readonly [EchoNote,EchoNote,EchoNote];
  memory: string;
  entries: readonly number[];
  color: string;
}

export const phrases: Record<EchoSite,EchoPhrase> = {
  home: {
    title:'碗沿的暗号', source:'外公总用筷子敲三下，叫我们吃饭。',
    notes:[0,1,0], color:'#ffcd74', entries:[2.4,10.4,26.4,54.2,62.2,90.3,118.1,125.2],
    memory:'第二天清早，他在车站敲了三下玻璃。我装睡。只要不睁眼，就不用说再见。',
  },
  stream: {
    title:'没寄出的信', source:'桥洞里传来三声水响。船底，还有一道折痕。',
    notes:[2,1,0], color:'#8ee7dc', entries:[6.1,14.1,22.1,58.4,68.4,96.1,104.1,127.7],
    memory:'纸船里竟是几年后我写给小满的回信。只写了开头：“等我知道新家的地址……”',
  },
  kite: {
    title:'红带上的号码', source:'尾带翻过来。褪色的数字间，藏着一段口哨。',
    notes:[1,0,2], color:'#ff9981', entries:[56.3,66.3,70.6,94.1,112.1,120.1,130.2],
    memory:'这是小满后来留给我的号码。外公把它抄在红带上，说这样风一吹，我就会想起来。',
  },
};

export interface EchoState {
  found: readonly EchoSite[];
  open: EchoSite | null;
  step: number;
  missed: boolean;
  // A new event plays once, even if the same pitch is struck twice.
  sound: { site: EchoSite; note: EchoNote | 'phrase' } | null;
}
export const initialEchoes = (): EchoState => ({found:[],open:null,step:0,missed:false,sound:null});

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

export type EchoInput = 'listen' | 'repeat' | 'close' | EchoNote;
export function answerEcho(s: AfternoonStoryState, input: EchoInput): AfternoonStoryState {
  const site = nearbyEcho(s), e = s.echoes;
  if (input==='close' || (input==='listen' && e.open)) return closeEcho(s);
  if (!site) return s;
  if (input==='listen' || (input==='repeat' && e.open===site)) {
    return {...s,echoes:{...e,open:site,step:0,missed:false,sound:{site,note:'phrase'}}};
  }
  if (typeof input!=='number' || e.open!==site || e.found.includes(site)) return s;
  const phrase = phrases[site];
  const matched = input===phrase.notes[e.step];
  const step = matched ? e.step+1 : 0;
  const solved = step===phrase.notes.length;
  return {...s,
    history:solved ? [...s.history, phrase.title+' · '+phrase.memory] : s.history,
    echoes:{...e,step,missed:!matched,sound:{site,note:input},found:solved ? [...e.found,site] : e.found},
  };
}

export function echoEnding(found: readonly EchoSite[]) {
  if (found.length===3) return {title:'好久不见',text:'屋里只剩我一个人。我照着红带拨号。电话那头静了一会儿，传来三声轻轻的敲击。“这回，别装睡了。”'};
  if (found.length) return {title:'带它回家',text:'拆迁前的最后一趟，我带走了外公的旧碗。回城那晚，我用筷子敲了敲碗沿。还记得。'};
  return {title:'留在下午',text:'闹钟响了。今天要去老屋交钥匙。我把它按掉，又听见外公问，点心怎么还不吃。'};
}

// Absolute score positions, never elapsed wall time. Discontinuities must
// not replay the intervening notes. A deliberate reprise can cross them again.
export const echoCues = echoSites.flatMap(site =>
  phrases[site].entries.flatMap(start => phrases[site].notes.map((note,i) =>
    ({site,note,time:start+[0,.36,.9][i]})))).sort((a,b)=>a.time-b.time);

export function crossedEchoes(found: readonly EchoSite[], before: number, time: number) {
  if (!found.length || time<=before || time-before>.25) return [];
  return echoCues.filter(c => c.time>before && c.time<=time && found.includes(c.site));
}
