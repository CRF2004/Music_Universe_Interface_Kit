export type CreekRole = 'playerHelm' | 'xiaomanHelm';
export interface CreekState {
  mode: 'idle' | 'playing' | 'paused' | 'complete';
  distance: number;
  lateral: number;
  gate: -1 | 1;
  held: boolean;
  blocked: boolean;
  assisted: boolean;
  stalled: number;
  flowTravel: number;
}
export const creekBridges = [{ distance: 2.15, center: -.42 }, { distance: 6.15, center: .42 }] as const;
export const initialCreek = (): CreekState => ({ mode: 'idle', distance: 0, lateral: 0, gate: -1, held: false, blocked: false, assisted: false, stalled: 0, flowTravel: 0 });
export const creekStage = (s: CreekState) => s.distance <= creekBridges[0].distance ? 0 : 1;
export const creekFlowing = (s: CreekState, role: CreekRole) => s.mode === 'playing' && (role === 'playerHelm' || s.held && s.gate === (creekStage(s) === 0 ? -1 : 1));
export function creekMechanism(s: CreekState) {
  const travel = Math.max(0, Math.min(1, (s.distance - 7.45) / .85));
  const opening = travel * travel * (3 - 2 * travel);
  return { wheelAngle: -s.flowTravel * 1.8, opening, bridgeAngle: (1 - opening) * Math.PI * .42, counterweightY: .55 + opening * 1.5 };
}
export function stepCreek(s: CreekState, role: CreekRole, steer: number, held: boolean, seconds: number, wind=.5): CreekState {
  if (s.mode !== 'playing' || !Number.isFinite(seconds) || !Number.isFinite(steer) || seconds <= 0) return s;
  const dt = Math.min(.05, seconds), stage = creekStage(s), bridge = creekBridges[stage];
  const input = Math.max(-1, Math.min(1, steer));
  const gate = input < 0 ? -1 : input > 0 ? 1 : s.gate;
  const flowing = role === 'playerHelm' || held && gate === (stage === 0 ? -1 : 1);
  const lateral = role === 'playerHelm'
    ? Math.max(-.72, Math.min(.72, s.lateral + input * dt * .85))
    : s.lateral + (flowing ? Math.max(-dt * .65, Math.min(dt * .65, bridge.center - s.lateral)) : 0);
  const travel=flowing ? dt*(.42+.4*Math.max(0,Math.min(1,Number.isFinite(wind)?wind:.5))) : 0;
  let distance = s.distance + travel;
  const blocked = s.distance <= bridge.distance && distance >= bridge.distance && Math.abs(lateral - bridge.center) > (s.assisted ? .34 : .24);
  if (blocked) distance = bridge.distance;
  distance = Math.min(8.3, distance);
  return { ...s, lateral, distance, gate, held, blocked, flowTravel: s.flowTravel + travel, mode: distance >= 8.3 ? 'complete' : 'playing', stalled: distance > s.distance ? 0 : s.stalled + dt };
}
export function creekHint(s: CreekState, role: CreekRole): string {
  if (s.mode === 'complete') return '过去了！第二号也过去了！';
  if (s.mode === 'paused') return '船停在这里，准备好了再继续。';
  if (s.distance > 7.45) return '船压到浮板了！绳子在拉，小桥要放下来了。';
  const first = creekStage(s) === 0;
  if (role === 'xiaomanHelm') return first ? '先选左水口，按住空格。你开水，我来转船！' : '换右水口！按住空格，我把船尾带过去。';
  if (s.blocked) return first ? '碰到桥边啦，A 往左一点，我给你稳住水。' : '船尾卡在边上了，D 往右一点。';
  return first ? '第一个桥洞在左边。你调船，我开水！' : '第二号在右边。慢慢调，水口我看着。';
}
