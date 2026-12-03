import type { AfternoonStoryState } from './afternoonStory';

export interface DepartureState {
  wheel: 'home' | 'player' | 'garden';
  wind: 'idle' | 'waiting' | 'read';
  windSeconds: number;
}
export type DepartureAction = 'take-wheel' | 'plant-wheel' | 'turn-wheel' | 'read-wind';
export const initialDeparture = (): DepartureState => ({ wheel: 'home', wind: 'idle', windSeconds: 0 });
export const departureWindNote = '风车朝溪边转起来了。沿浅色小路往前，小满在两个桥洞旁等你。';
export function departureAction(s: DepartureState): DepartureAction | null {
  if (s.wheel === 'home') return 'take-wheel';
  if (s.wheel === 'player') return 'plant-wheel';
  if (s.wind === 'idle') return 'turn-wheel';
  if (s.wind === 'waiting') return 'read-wind';
  return null;
}
export const departureTargets: Record<DepartureAction, { angle: number; lateral: number; label: string }> = {
  'take-wheel': { angle: 2, lateral: -2.6, label: '带上纸风车（可选）' },
  'plant-wheel': { angle: 75, lateral: 2, label: '把纸风车插进花圃' },
  'turn-wheel': { angle: 75, lateral: 2, label: '转动底座，等一阵风' },
  'read-wind': { angle: 75, lateral: 2, label: '看布条读风（不用等）' },
};
export function actDeparture(s: DepartureState, action: DepartureAction): DepartureState {
  if (departureAction(s) !== action) return s;
  switch (action) {
    case 'take-wheel': return { ...s, wheel: 'player' };
    case 'plant-wheel': return { ...s, wheel: 'garden' };
    case 'turn-wheel': return { ...s, wind: 'waiting', windSeconds: 0 };
    case 'read-wind': return { ...s, wind: 'read', windSeconds: 2.4 };
  }
}
export function stepDeparture(s: DepartureState, seconds: number): DepartureState {
  if (s.wind !== 'waiting' || !Number.isFinite(seconds) || seconds <= 0) return s;
  const windSeconds = Math.min(2.4, s.windSeconds + Math.min(.05, seconds));
  return { ...s, windSeconds, wind: windSeconds >= 2.4 ? 'read' : 'waiting' };
}
export function departureWheelPose(s: DepartureState) {
  const amount = Math.min(1, s.windSeconds / 2.4);
  return { bearing: s.wheel === 'garden' ? (s.wind === 'idle' ? -Math.PI / 2 : -Math.PI) : 0, rotor: amount * amount * Math.PI * 5, streamer: -.15 - amount * .8 };
}
export function canDiscoverDeparture(s: AfternoonStoryState, dialogueOpen: boolean) {
  return s.active && s.node !== 'greeting' && s.node !== 'end' && s.facts.mapOwner !== 'luggage' && !dialogueOpen && s.hands.mode === 'idle' && !['playing','paused'].includes(s.creek.mode);
}
