export type HandKind = 'untangle' | 'ribbon' | 'fly' | 'pack' | 'bell' | 'map';
export interface HandState {
  kind: HandKind | null;
  mode: 'idle' | 'working' | 'paused' | 'confirm' | 'complete';
  progress: number;
  windWait: number;
  latched: boolean;
}
export const initialHands = (): HandState => ({ kind: null, mode: 'idle', progress: 0, windWait: 0, latched: false });
export const startHands = (kind: HandKind): HandState => ({ ...initialHands(), kind, mode: 'working' });
export function stepHands(s: HandState, held: boolean, seconds: number, sourceTime?: number): HandState {
  if (s.mode !== 'working' || !s.kind || !Number.isFinite(seconds) || seconds <= 0) return s;
  const dt = Math.min(seconds, .05);
  if (s.kind === 'fly' && s.windWait < 3.2) return { ...s, windWait: sourceTime !== undefined && Number.isFinite(sourceTime) ? Math.max(0, Math.min(3.2, sourceTime - 88.2)) : Math.min(3.2, s.windWait + dt) };
  if (!held && !s.latched) return s;
  const duration: Record<HandKind, number> = { untangle: 3.2, ribbon: 1.2, fly: 4.2, pack: 4.2, bell: 3, map: 2.4 };
  const progress = Math.min(1, s.progress + dt / duration[s.kind]);
  return { ...s, progress, mode: progress >= 1 ? 'confirm' : 'working' };
}
export const handInstructions: Record<HandKind, { title: string; work: string; finish: string }> = {
  untangle: { title: '一起松开挂线', work: '按住空格托住线，小满会慢慢送出余线。', finish: 'E 接住落下的风筝' },
  ribbon: { title: '解开尾带活扣', work: '按住空格慢慢松扣，留住风筝原有的短尾。', finish: 'E 收好要带回家的红带' },
  fly: { title: '等风，再一起放线', work: '按住空格缓缓放线，小满会随风松开纸面。', finish: 'E 把线轴固定在木桩上' },
  pack: { title: '一起收好风筝', work: '按住空格收线，小满会接住纸面、沿折痕合拢。', finish: 'E 束好线，交给小满' },
  bell: { title: '一起把红带还给风铃', work: '按住空格穿带，小满拉住另一头，外公扶稳铃架。', finish: 'E 拉紧这个有点歪的结' },
  map: { title: '留下下一次的约定', work: '按住空格落下粉笔，让约定留在眼前。', finish: 'E 把地图和粉笔交回小满' },
};
