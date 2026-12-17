import type { AfternoonPerson } from '../project/afternoonStaging';

export const afternoonCastNodes = [
  'head', 'eyes', 'smile', 'torso',
  'left-arm', 'right-arm', 'left-forearm', 'right-forearm',
  'left-leg', 'right-leg', 'left-shin', 'right-shin',
] as const;

export const afternoonKiteModel = {
  id: 'afternoon-kite-foldable',
  left: 'left-paper',
  right: 'right-paper',
  tail: 'short-tail',
} as const;

export const afternoonWindWheelModel = { id: 'afternoon-wind-wheel', rotor: 'wind-rotor' } as const;
export const afternoonCarriedKiteName = 'afternoon-carried-kite';
export const afternoonFlyingGripName = 'flying-grip';
export const afternoonCharacterName = (kind: AfternoonPerson) => `afternoon-${kind}-character` as const;
export const afternoonCastModel = (kind: AfternoonPerson | 'adult') => `afternoon-${kind}` as const;
