import { answerEcho, closeEcho, type EchoInput } from '../project/afternoonEchoes';
import { create } from 'zustand';
import { advanceAfternoonStory, afternoonHandKind, afternoonStoryCard, afternoonStoryPresentation, initialAfternoonStory, locateAfternoonStory, storyCanAct, type AfternoonStoryState, type StoryLocation } from '../project/afternoonStory';
import { startHands, stepHands } from '../project/afternoonHands';
import { stepCreek } from '../project/afternoonCreek';
import { actDeparture, canDiscoverDeparture, departureWindNote, initialDeparture, stepDeparture, type DepartureAction } from '../project/afternoonDeparture';

interface StoryStore {
  story: AfternoonStoryState;
  seatDuringPhrase: (seated:boolean) => void;
  flying:boolean;
  fly:(active:boolean)=>void;
  signal: number;
  setSignal: (signal:number)=>void;
  echo: (input: EchoInput) => void;
  dialogueOpen: boolean;
  inReach: boolean;
  waitingForCompanion: boolean;
  discoveryNear: DepartureAction | null;
  cooperationReady: boolean;
  setCooperationReady: (ready:boolean) => void;
  setDiscoveryNear: (action: DepartureAction | null) => void;
  discover: () => void;
  windInput: (seconds: number) => void;
  setDialogueOpen: (open: boolean) => void;
  setInReach: (near: boolean, waiting?:boolean) => void;
  begin: () => void;
  reset: () => void;
  choose: (id: string, sourceTime?:number) => void;
  locate: (location: StoryLocation) => void;
  creekInput: (steer: number, held: boolean, seconds: number, wind?:number) => void;
  pauseCreek: () => void;
  resumeCreek: () => void;
  assistCreek: () => void;
  handInput: (held: boolean, seconds: number, sourceTime?: number) => void;
  handConfirm: () => void;
  pauseHands: () => void;
  resumeHands: () => void;
  toggleHandLatch: () => void;
}
export const useAfternoonStoryStore = create<StoryStore>((set) => ({
  story: initialAfternoonStory(),
  seatDuringPhrase: seated=>set(({story})=>story.node!=='end'||story.echoes.manual ? {} :
    {story:{...story,echoes:{...story.echoes,revisit:seated}}}),
  flying:false,
  fly:active=>set(s=>{
    if(active && (s.story.node!=='kite-done'||s.story.facts.kiteFate!=='tethered'||
      !s.inReach || s.story.echoes.open || s.dialogueOpen))return s;
    if(!active)return {flying:false};
    const story=advanceAfternoonStory(s.story,'race');
    return story===s.story?s:{story,flying:true};
  }),
  signal:0,
  setSignal:signal=>set(s=>s.signal===signal?s:{signal}),
  echo: input => set(state => {
    if(state.flying && input!=='listen' && input!=='close')return state;
    if (state.dialogueOpen || ((input==='inspect'||input==='read') && state.signal<14)) return state;
    const story = answerEcho(state.story, input);
    return story === state.story ? state : { story };
  }),
  dialogueOpen: false,
  inReach: false,
  waitingForCompanion:false,
  discoveryNear: null,
  cooperationReady: false,
  setCooperationReady: cooperationReady=>set(state=>state.cooperationReady===cooperationReady?state:{cooperationReady}),
  setDiscoveryNear: discoveryNear => set(state => state.discoveryNear === discoveryNear ? state : { discoveryNear }),
  discover: () => set(state => {
    if (!state.discoveryNear || !canDiscoverDeparture(state.story, state.dialogueOpen) || state.inReach && storyCanAct(state.story)) return state;
    const departure = actDeparture(state.story.departure, state.discoveryNear);
    if (departure === state.story.departure) return state;
    const note = departure.wind === 'read' ? departureWindNote : departure.wheel === 'player' ? '你：带上了外公修好的纸风车，可以插到前面的花圃里。' : departure.wheel === 'garden' && departure.wind === 'idle' ? '你：把纸风车插进花圃，转动底座就能看看风往哪里走。' : '你：转好纸风车的底座，等一阵短风；也可以直接看布条读风。';
    return { story: { ...state.story, departure, history: [...state.story.history, note] }, discoveryNear: null };
  }),
  windInput: seconds => set(state => {
    if (state.discoveryNear !== 'read-wind' || !canDiscoverDeparture(state.story, state.dialogueOpen)) return state;
    const departure = stepDeparture(state.story.departure, seconds);
    if (departure === state.story.departure) return state;
    return { story: { ...state.story, departure, history: departure.wind === 'read' ? [...state.story.history, departureWindNote] : state.story.history } };
  }),
  setDialogueOpen: open => set(state => ({ dialogueOpen: open && !state.flying && !state.story.echoes.open && state.inReach })),
  setInReach: (near,waiting=false) => set(state => state.inReach === near && state.waitingForCompanion===waiting ? state : { inReach: near, waitingForCompanion:waiting, dialogueOpen: near ? state.dialogueOpen : false }),
  begin: () => set(state => ({ flying:false, signal:20, story: { ...initialAfternoonStory(), active: true,
    echoes:{...initialAfternoonStory().echoes,open:'home',inspecting:true}, musicRequest: {id:'M0',revision:1}, location: state.story.location, departure: initialDeparture() }, dialogueOpen: false, waitingForCompanion:false, discoveryNear: null, cooperationReady: false })),
  reset: () => set({ flying:false, story: initialAfternoonStory(), dialogueOpen: false, inReach: false, waitingForCompanion:false, discoveryNear: null, cooperationReady: false }),
  handInput: (held, seconds, sourceTime) => set(state => {
    if (!state.inReach || !storyCanAct(state.story)) return state;
    if((state.story.hands.kind&&['untangle','ribbon','fly','pack','bell'].includes(state.story.hands.kind)||state.story.hands.kind==='map')&&!state.cooperationReady)return state;
    const hands = stepHands(state.story.hands, held, seconds, sourceTime);
    return hands === state.story.hands ? state : { story: { ...state.story, hands } };
  }),
  handConfirm: () => set(state => {
    if (!state.inReach || !storyCanAct(state.story) || state.story.hands.mode !== 'confirm') return state;
    if((state.story.hands.kind&&['untangle','ribbon','fly','pack','bell'].includes(state.story.hands.kind)||state.story.hands.kind==='map')&&!state.cooperationReady)return state;
    const story = { ...state.story, hands: { ...state.story.hands, mode: 'complete' as const, latched: false } };
    return { story: advanceAfternoonStory(story, afternoonStoryCard(story).options[0].id) };
  }),
  toggleHandLatch: () => set(state => state.story.hands.mode !== 'working' ? state : { story: { ...state.story, hands: { ...state.story.hands, latched: !state.story.hands.latched } } }),
  pauseHands: () => set(state => !['working', 'confirm'].includes(state.story.hands.mode) ? state : { story: { ...state.story, hands: { ...state.story.hands, mode: 'paused', latched: false } } }),
  resumeHands: () => set(state => !state.inReach || !storyCanAct(state.story) || state.story.hands.mode !== 'paused' ? state : { story: { ...state.story, hands: { ...state.story.hands, mode: state.story.hands.progress >= 1 ? 'confirm' : 'working' } } }),
  pauseCreek: () => set(state => state.story.creek.mode !== 'playing' ? state : ({ story: { ...state.story, creek: { ...state.story.creek, mode: 'paused', held: false } } })),
  resumeCreek: () => set(state => !state.inReach || state.story.creek.mode !== 'paused' ? state : ({ story: { ...state.story, creek: { ...state.story.creek, mode: 'playing' } } })),
  assistCreek: () => set(state => state.story.creek.mode !== 'playing' ? state : ({ story: { ...state.story, creek: { ...state.story.creek, assisted: true } } })),
  creekInput: (steer, held, seconds,wind) => set(state => {
    const s = state.story;
    if (!s.active || s.node !== 'boat-second' || s.location !== 'stream' || s.facts.boatRole === 'unset') return state;
    const creek = stepCreek(s.creek, s.facts.boatRole, steer, held, seconds,wind);
    if (creek === s.creek) return state;
    const story = { ...s, creek };
    return { story: creek.mode === 'complete' ? advanceAfternoonStory(story, 'second') : story };
  }),
  choose: (id,sourceTime) => set(state => {
    if (state.flying || !state.inReach || state.story.echoes.open) return state;
    const kind = afternoonHandKind(state.story);
    if (kind && storyCanAct(state.story) && afternoonStoryCard(state.story).options[0]?.id === id) {
      return state.story.hands.mode !== 'idle' ? state : { story: { ...closeEcho(state.story), hands: startHands(kind) }, dialogueOpen: false, cooperationReady: false };
    }
    const story = advanceAfternoonStory(state.story, id);
    if(id==='race' && story!==state.story)return {story,flying:true,dialogueOpen:false};
    if(id==='answer' && story!==state.story && story.echoes.open){
      return {story:{...story,echoes:{...story.echoes,ridgeTime:sourceTime??null}},dialogueOpen:false};
    }
    return { story, dialogueOpen: !story.echoes.open && state.dialogueOpen && afternoonStoryPresentation(story).mode === 'talk' };
  }),
  locate: location => set(state => state.story.location === location ? state : { story: locateAfternoonStory(state.story, location) }),
}));
