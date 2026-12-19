import { AFTERNOON_TITLE } from './afternoonEntry';
import { closeEcho, echoEnding, initialEchoes, type EchoState } from './afternoonEchoes';
import { initialCreek, type CreekState } from './afternoonCreek';
import { initialHands, type HandKind, type HandState } from './afternoonHands';
import { initialDeparture, type DepartureState } from './afternoonDeparture';
// Bounded rehearsal data. Promote to project schema after full-route acceptance.
export type StoryLocation = 'home' | 'stream' | 'kite' | 'ridge' | 'roof' | null;
export type StoryMusicId = 'M0' | 'M1' | 'M2' | 'M3' | 'M4' | 'M5';
export function afternoonStoryLocation(position: readonly [number, number, number]): StoryLocation {
  const anchors = [['home', 0], ['stream', 140], ['kite', 210], ['ridge', 285], ['roof', 330]] as const;
  for (const [id, degrees] of anchors) {
    const angle = degrees * Math.PI / 180;
    if (Math.hypot(position[0], position[1] - (60 * Math.cos(angle) - 60), position[2] + 60 * Math.sin(angle)) < 10) return id;
  }
  return null;
}
export interface AfternoonStoryFacts {
  calledAgain: boolean;
  mapOwner: 'luggage' | 'player' | 'clip' | 'xiaoman';
  chalkOwner: 'map' | 'player' | 'table' | 'xiaoman';
  boatRole: 'unset' | 'playerHelm' | 'xiaomanHelm';
  boatStep: number;
  boatShared: boolean;
  kiteUntangled: boolean;
  kiteSeen: boolean;
  kiteChoice: 'unset' | 'tethered' | 'packed';
  kiteFate: 'unset' | 'tethered' | 'packed';
  ribbonOwner: 'kite' | 'player' | 'bell';
  promise: 'unset' | 'cityMap' | 'newTrail';
  promiseChoice: 'unset' | 'cityMap' | 'newTrail';
  homeRecognized: boolean;
}
export type StoryNodeId = 'greeting' | 'departure' | 'boat' | 'role' | 'boat-first' | 'boat-second' | 'boat-done' | 'backside' | 'confession' | 'untangle' | 'ribbon' | 'kite-choice' | 'kite-ready' | 'kite-action' | 'kite-done' | 'ridge' | 'homeward' | 'return' | 'bell' | 'promise' | 'promise-action' | 'snack' | 'end';
export interface StoryOption {
  id: string;
  label: string;
  next: StoryNodeId;
  effects?: Partial<AfternoonStoryFacts>;
  music?: StoryMusicId;
}
export interface StoryCard {
  title: string;
  location: StoryLocation;
  lines: readonly { speaker: string; text: string; kind: 'speech' | 'narration' }[];
  options: readonly StoryOption[];
  staging?: string;
}
export interface AfternoonStoryState {
  echoes: EchoState;
  active: boolean;
  node: StoryNodeId;
  location: StoryLocation;
  facts: AfternoonStoryFacts;
  history: readonly string[];
  creek: CreekState;
  hands: HandState;
  departure: DepartureState;
  musicRequest: { id: StoryMusicId; revision: number } | null;
}
export function initialAfternoonStory(): AfternoonStoryState {
  return { echoes: initialEchoes(), active: false, node: 'greeting', location: null, history: [], musicRequest: null, creek: initialCreek(), hands: initialHands(), departure: initialDeparture(),
    facts: { calledAgain: false, mapOwner: 'luggage', chalkOwner: 'map', boatRole: 'unset', boatStep: 0, boatShared: false, kiteUntangled: false, kiteSeen: false, kiteChoice: 'unset', kiteFate: 'unset', ribbonOwner: 'kite', promise: 'unset', promiseChoice: 'unset', homeRecognized: false } };
}
const line = (speaker: string, text: string, kind: 'speech' | 'narration' = speaker === '今天' ? 'narration' : 'speech') => ({ speaker, text, kind });
export type StoryTarget = 'grandfather' | 'xiaoman' | 'boat' | 'line' | 'ribbon' | 'spool' | 'bell' | 'map' | 'snack';
export function afternoonStoryPresentation(s: AfternoonStoryState): { mode: 'talk' | 'action' | 'travel' | 'end'; target: StoryTarget; prompt: string } {
  if (s.node === 'departure' && s.facts.mapOwner === 'luggage') return { mode: 'action', target: 'map', prompt: '拿起箱边的地图' };
  const table: Record<StoryNodeId, { mode: 'talk' | 'action' | 'travel' | 'end'; target: StoryTarget; prompt: string }> = {
    greeting: { mode: 'talk', target: 'grandfather', prompt: '和外公交谈' },
    departure: { mode: 'travel', target: 'xiaoman', prompt: '和小满一起看看纸船' },
    boat: { mode: 'talk', target: 'xiaoman', prompt: '和小满交谈' },
    role: { mode: 'talk', target: 'xiaoman', prompt: '商量怎样分工' },
    'boat-first': { mode: 'action', target: 'boat', prompt: s.facts.boatRole === 'playerHelm' ? '放船，调桨过第一座桥' : '打开近侧水口' },
    'boat-second': { mode: 'action', target: 'boat', prompt: s.facts.boatRole === 'playerHelm' ? '回桨，让船尾通过' : '打开远侧水口' },
    'boat-done': { mode: 'talk', target: 'xiaoman', prompt: '回应小满' },
    backside: { mode: 'travel', target: 'line', prompt: '查看卡住的风筝' },
    confession: { mode: 'talk', target: 'xiaoman', prompt: '听小满说完' },
    untangle: { mode: 'action', target: 'line', prompt: s.facts.boatRole === 'playerHelm' ? '托起挂点上的线' : '退步收起余线' },
    ribbon: { mode: 'action', target: 'ribbon', prompt: '解下末端的红尾带' },
    'kite-choice': { mode: 'talk', target: 'xiaoman', prompt: '商量风筝的去向' },
    'kite-ready': { mode: 'action', target: 'spool', prompt: s.facts.kiteChoice === 'tethered' ? '拿住线轴，准备放飞' : '收线，让小满接住风筝' },
    'kite-action': { mode: 'action', target: 'spool', prompt: s.facts.kiteChoice === 'tethered' ? '将线轴固定到木桩' : '束好余线，交给小满' },
    'kite-done': { mode: 'talk', target: 'xiaoman', prompt: '和小满一起回家' },
    ridge: { mode: 'talk', target: 'xiaoman', prompt: '回应小满' },
    homeward: { mode: 'travel', target: 'grandfather', prompt: '和小满走进院子' },
    return: { mode: 'talk', target: 'grandfather', prompt: '和外公交谈' },
    bell: { mode: 'action', target: 'bell', prompt: '和小满一起穿带、打结' },
    promise: { mode: 'talk', target: 'xiaoman', prompt: '说说下一次的约定' },
    'promise-action': { mode: 'action', target: 'map', prompt: s.facts.promiseChoice === 'cityMap' ? '在地图上画一扇窗' : '把粉笔交给小满' },
    snack: { mode: 'action', target: 'snack', prompt: '在自己的点心前坐下' },
    end: { mode: 'end', target: 'snack', prompt: '在这里再待一会儿' },
  };
  return table[s.node];
}
export function afternoonStoryTarget(s: AfternoonStoryState): { angle: number; lateral: number } {
  if (s.node === 'departure' && s.facts.mapOwner === 'luggage') return { angle: 0, lateral: -3.4 };
  if (s.node === 'boat-done') return { angle: 138, lateral: 1 };
  const target = afternoonStoryPresentation(s).target;
  const location = afternoonStoryCard(s).location;
  const angles = { home: 0, stream: 140, kite: 210, ridge: 285, roof: 330 };
  return { angle: location ? angles[location] : 0, lateral: target === 'boat' ? 2.5 : target === 'snack' || target === 'map' ? -2.4 : -2.2 };
}
export function afternoonStoryCard(s: AfternoonStoryState): StoryCard {
  const f = s.facts;
  if (s.node === 'departure' && f.mapOwner === 'luggage') return {
    title: '出门 · 取地图', location: 'home', lines: [line('外公', f.calledAgain ? '小瞌睡虫。……都十一岁了，还爱听我这么叫。地图在箱边，拿上吧。' : '地图在箱边，别又落下了。小满来问了三趟，我说你还在睡。')],
    options: [{ id: 'take-map', label: s.echoes.found.includes('home')?'带上地图，回到今天找那条小溪。':'拿起地图，把蓝粉笔放进口袋。', next: 'departure', effects: { mapOwner: 'player', chalkOwner: 'player' } }],
  };
  const helm = f.boatRole === 'playerHelm';
  const tethered = f.kiteChoice === 'tethered';
  const cards: Record<StoryNodeId, StoryCard> = {
    greeting: { title: '家门 · 找到小满', location: 'home', lines: [line('今天', '推开门，书包又压在肩上。十一岁，搬家前一天。要是能重来一次，我得把那句话说完。'), line('外公', '怎么站在门口？进来呀。你那碗我没收，还搁在老地方。')], options: [
      { id: 'remember', label: '……外公。再叫我一声。', next: 'departure', effects:{calledAgain:true} }, { id: 'promised', label: '小满还在溪边吧？我去找她。', next: 'departure' }] },
    departure: { title: '出门 · 沿路找小满', location: 'stream', lines: [line('你', '纸上有两颗歪星星。小满画的。她说，哪天我找不着她，就顺着这条路走。')], staging: '路过长椅和花圃，绕到溪边。纸风车可以带去花圃看看风。', options: [{ id: 'meet', label: '蹲下来，看看她的纸船。', next: 'boat' }] },
    boat: { title: '溪边 · 第二号桥洞', location: 'stream', lines: [line('小满', '你说到了城里就给我写信。可你家在哪儿？我得知道往哪儿回呀。'), line('你', s.echoes.found.includes('stream')?'这道蓝线……我认得。你把我的信折成船了？':'我也还不知道。……这船怎么是用信纸折的？'), line('小满', '先试试能不能寄到桥那头。来，帮我开一下水口。')], options: [{ id: 'look', label: '把地图夹好，一起看两个水口。', next: 'role' }] },
    role: { title: '一起送船 · 谁掌舵？', location: 'stream', lines: [line('小满', '一个人掌舵，一个人开水口。你挑哪个？')], options: [
      { id: 'playerHelm', label: '我掌舵，你看桥洞。', next: 'boat-first', effects: { boatRole: 'playerHelm' } },
      { id: 'xiaomanHelm', label: '你掌舵，我来开水口。', next: 'boat-first', effects: { boatRole: 'xiaomanHelm' } }] },
    'boat-first': { title: '纸船 · 第一个桥洞', location: 'stream', lines: [line('小满', helm ? '你掌舵。船头往左一点，我来放水。' : '我来掌舵。先开左边，等船过去了再换。')], options: [{ id: 'first', label: helm ? '放下船，调桨对准第一个桥洞。' : '打开近侧水口，让小满掌舵。', next: 'boat-second', effects: { boatStep: 1 }, music: 'M1' }] },
    'boat-second': { title: '纸船 · 第二号桥洞', location: 'stream', lines: [line('小满', helm ? '慢一点。船尾还在外面——好了，往另一边！' : '我把船转过来了。现在开远一点的水口！')], options: [{ id: 'second', label: helm ? '回桨，让船尾顺着水流过去。' : '打开远侧水口，托住她转好的船。', next: 'boat-done', effects: { boatStep: 2, boatShared: true } }] },
    'boat-done': { title: '船过去了 · 桥也落下', location: 'stream', lines: [line('小满', helm ? '你看，信到了。桥也放下来了。' : '过了！……你看，桥也肯放我们过去了。'), line('小满', '先别回去。背坡那儿，还有件事想请你帮忙。')], options: [{ id: 'high-five', label: s.echoes.found.includes('stream')?'和她击掌。回到今天，去背坡找那棵树。':'和她击掌，一起过桥。', next: 'backside' }, { id: 'walk-on', label: '点点头，先走上桥。', next: 'backside' }] },
    backside: { title: '背坡 · 再留一天', location: 'kite', lines: [line('小满', '你别急着扯。树杈上打了个结。')], staging: '家沉到地平线后。沿路到背坡，看清树杈上的风筝与红尾带。', options: [{ id: 'see', label: '走近线轴，看看它卡在哪。', next: 'confession' }] },
    confession: { title: '小满 · 藏着的事', location: 'kite', lines: [line('小满', '风铃上的红带是我拿的。还有这根线……是我自己绕上去的。'), line('小满', '要是天黑还解不开，你能不能跟你妈说，再留一天？'), line('你',s.echoes.found.includes('kite')?'要是我明年回来，咱俩就在木桩上刻一道。年年都刻。':'明年暑假，我跟你一起放。')], options: [{ id: 'tease', label: '那我解慢一点。', next: 'untangle' }, { id: 'help', label: '车票买好了。……我陪你解。', next: 'untangle' }] },
    untangle: { title: '两人分站 · 把线松下来', location: 'kite', lines: [line('小满', helm ? '你托着线，我把线轴松一松。' : '你收线。轻一点，我来挑开这个结。')], options: [{ id: 'loosen', label: helm ? '托起低枝上的线，让她送出余线。' : '慢慢收线，等她挑开线圈。', next: 'ribbon', effects: { kiteUntangled: true } }] },
    ribbon: { title: '解下活扣 · 把尾带带回去', location: 'kite', lines: [line('小满', '红带得还给外公。风筝呢？还放吗？')], options: [{ id: 'take-ribbon', label: '解下末端的红带，收好带回家。', next: 'kite-choice', effects: { ribbonOwner: 'player' } }] },
    'kite-choice': { title: '风筝的去向 · 由你决定', location: 'kite', lines: [line('小满', '原来的尾长还够。我们可以再放一次，也可以收好。')], options: [
      { id: 'tethered', label: '留长线，让它再飞一会儿。', next: 'kite-ready', effects: { kiteChoice: 'tethered' } },
      { id: 'packed', label: '收好线，我们带它回家。', next: 'kite-ready', effects: { kiteChoice: 'packed' } }] },
    'kite-ready': { title: tethered ? '留在这里 · 下次来找它' : '收好它 · 一起带回家', location: 'kite', lines: tethered ? [line('小满', '你不带走吗？'), line('你', '留在这里。下次我们来找它。')] : [line('小满', '临走前，让我再拿一会儿。'), line('你', '好。我收线，你接住它。')], options: [
      { id: 'ready', label: tethered ? '拿住线轴，让小满把风筝举起来。' : '开始收线，让小满接住纸面。', next: 'kite-action', music: 'M3' },
      { id: 'reconsider', label: '再想想它的去向。', next: 'kite-choice' }] },
    'kite-action': { title: tethered ? '一起放长线' : '沿折痕收好纸面', location: 'kite', lines: [line('小满', tethered ? '布条动了。你慢慢放，我松手。' : '这个角以前折过。我们就顺着这里合起来。')], options: [{ id: 'finish-kite', label: tethered ? '把线轴固定在木桩上。' : '束好余线，把风筝交给小满。', next: 'kite-done', effects: { kiteFate: f.kiteChoice } }] },
    'kite-done': { title: '背坡 · 一起回去', location: 'kite', lines: [line('小满', tethered ? '别急着拴死。你拿线轴，我追影子，跑到山脊再停，好不好？' : '外公有胶。这个角，还能补。')], options: tethered ? [
      {id:'race',label:'好啊！看谁先到。',next:'ridge'},
      {id:'go-home',label:'让它留在这儿。我们慢慢走回去。',next:'ridge'},
    ] : [{ id: 'go-home', label: '和小满继续沿路走，回家。', next: 'ridge' }] },
    ridge: { title: '山脊 · 欠她的回信', location: 'ridge', lines: [line('小满', '到了城里，你还记得怎么走回来吗？')], options: [{ id: 'answer', label: s.echoes.found.includes('stream') ? '那半行信，我后来想了好多年。回到今天，听完这首曲子。' : '记得。从桥头数第三棵树，往左拐。', next: 'homeward' }] },
    homeward: { title: '继续向前 · 同一座家', location: 'home', lines: [line('你', '以前梦到这里就醒了。这回，想陪她把这段路走完。')], staging: '沿山脊继续走。房子还是出发时那一座，外公还在院里摆盘。', options: [{ id: 'return', label: '和小满一起走进院子。', next: 'return' }] },
    return: { title: '回家 · 把红带还给外公', location: 'home', lines: [line('小满', '外公，红带我带回来了。风筝也是我们一起解下来的。'), line('外公', '把手伸出来我瞧瞧。勒疼了没？'), line('小满', '没有。你看，连个印子都没留。'), line('外公', f.kiteFate === 'tethered' ? '线轴固定住了？' : '那个折角，等会儿拿胶补。'), line('小满', f.kiteFate === 'tethered' ? '在背面的桩上。我们一起固定的。' : '好。我先把它放在门边。')], options: [{ id: 'show-ribbon', label: '拿出红带，和他们一起走到铃架旁。', next: 'bell' }] },
    bell: { title: '院子 · 系好风铃', location: 'home', lines: [line('你', '外公伸手想代打结。小满扶住铃架，说：“我们来。”外公收回手，扶稳了架子。')], options: [{ id: 'tie', label: '穿过红带，让小满拉住另一头，打好结。', next: 'promise', effects: { ribbonOwner: 'bell' } }] },
    promise: { title: '地图背面 · 下次怎么继续', location: 'home', lines: [line('外公', '打个活结吧。哪天想带走，好解。'), line('小满', helm ? '这次是你掌舵的。下次，你也带我去看看你家那边的河吧。' : '我掌舵，你开水口。要是哪天我去城里，你还跟我一块儿开船吗？'), line('外公', '先画个认得出的地方。地址有了，往我这儿寄，我转给小满。'), line('你', '小满把地图翻过来，递给我半截粉笔。上一次，我没接。')], options: [
      { id: 'cityMap', label: '我把城里的地图画给你。', next: 'promise-action', effects: { promiseChoice: 'cityMap' } },
      { id: 'newTrail', label: '下次回来，你带我走新路。', next: 'promise-action', effects: { promiseChoice: 'newTrail' } }] },
    'promise-action': { title: '地图背面 · 留给小满', location: 'home', lines: [line('小满', f.promiseChoice === 'cityMap' ? '把你的窗户也画上。到时候我在楼下喊你。' : '这次不让你提前看。')], options: [{ id: 'keep-promise', label: f.promiseChoice === 'cityMap' ? '在地图空白角画一扇窗，把图还给她。' : '把蓝粉笔交给她，看她画出新分岔。', next: 'snack', effects: { promise: f.promiseChoice } }] },
    snack: { title: '点心桌 · 还有第三份', location: 'home', lines: [line('小满', s.echoes.found.includes('home') ? '明早我跟外公去送你。听见敲窗户，记得往外看。' : '我能在这儿多坐一会儿吗？碗我来洗。')], options: [{ id: 'sit', music: 'M5', label: '在自己的那份点心前坐下来。', next: 'end' }] },
    end: { title: AFTERNOON_TITLE, location: null, lines: [line('今天', echoEnding(s.echoes.found).text)], options: [] },
  };
  const card = cards[s.node];
  const descriptive = ['departure', 'homeward', 'bell', 'promise'].includes(s.node);
  return descriptive ? { ...card, lines: card.lines.map(item => item.speaker === '你' ? { ...item, kind: 'narration' } : item) } : card;
}
export function storyCanAct(s: AfternoonStoryState): boolean {
  const card = afternoonStoryCard(s);
  return s.active && (card.location === null || s.location === card.location);
}
export function advanceAfternoonStory(s: AfternoonStoryState, optionId: string): AfternoonStoryState {
  if (!storyCanAct(s)) return s;
  if (s.node === 'boat-second' && s.creek.mode !== 'complete') return s;
  if (afternoonHandKind(s) && s.hands.mode !== 'complete') return s;
  const card = afternoonStoryCard(s);
  const option = card.options.find(item => item.id === optionId);
  if (!option) return s;
  const facts = { ...s.facts, ...option.effects };
  if (s.node === 'boat-first') facts.mapOwner = 'clip';
  if (s.node === 'boat-second') facts.mapOwner = 'xiaoman';
  if (s.node === 'promise') facts.mapOwner = optionId === 'cityMap' ? 'player' : 'xiaoman';
  if (s.node === 'promise-action') { facts.mapOwner = 'xiaoman'; facts.chalkOwner = facts.promiseChoice === 'cityMap' ? 'table' : 'xiaoman'; }
  if (option.next === 'end' && (!facts.boatShared || !facts.kiteUntangled || facts.kiteFate === 'unset' || facts.ribbonOwner !== 'bell' || facts.promise === 'unset')) return s;
  const {echoes} = closeEcho(s);
  const follow = (optionId==='take-map' && echoes.found.includes('home')) ||
    (optionId==='high-five' && echoes.found.includes('stream')) ||
    (optionId==='answer' && echoes.found.includes('stream'));
  return { ...s, echoes: option.next==='end' ? {...echoes,revisit:true} :
    follow ? {...echoes,open:s.location==='home'||s.location==='stream'?s.location:'road'} : echoes, node: option.next, facts, hands: initialHands(), creek: s.node === 'boat-first' ? { ...initialCreek(), mode: 'playing' } : s.creek,
    history: [...s.history, ...card.lines.map(item => `${item.speaker}：${item.text}`), `你：${option.label}`],
    musicRequest: option.music ? { id: option.music, revision: (s.musicRequest?.revision ?? 0) + 1 } : s.musicRequest };
}
export function afternoonHandKind(s: AfternoonStoryState): HandKind | null {
  switch (s.node) {
    case 'untangle': return 'untangle';
    case 'ribbon': return 'ribbon';
    case 'kite-action': return s.facts.kiteChoice === 'tethered' ? 'fly' : 'pack';
    case 'bell': return 'bell';
    case 'promise-action': return 'map';
    default: return null;
  }
}
export function locateAfternoonStory(s: AfternoonStoryState, location: StoryLocation): AfternoonStoryState {
  if (s.location === location) return s;
  const recognize = s.active && s.node === 'homeward' && location === 'roof' && !s.facts.homeRecognized && s.facts.kiteFate !== 'unset';
  const seeKite = s.active && s.node === 'backside' && location === 'kite' && s.facts.boatShared && !s.facts.kiteSeen;
  const open = location==='home'||location==='stream'||location==='kite' ? location : 'road';
  return { ...s, echoes:s.echoes.open ? {...s.echoes,open,inspecting:s.echoes.inspecting && open===s.echoes.open} : s.echoes, location, facts: { ...s.facts, ...(recognize ? { homeRecognized: true } : {}), ...(seeKite ? { kiteSeen: true } : {}) },
    musicRequest: recognize || seeKite ? { id: recognize ? 'M4' : 'M2', revision: (s.musicRequest?.revision ?? 0) + 1 } : s.musicRequest };
}
