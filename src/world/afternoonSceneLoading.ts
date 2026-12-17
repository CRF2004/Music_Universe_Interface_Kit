import { create } from 'zustand';

type ModelStatus = 'ready' | 'error';

const arrivalModels = [
  'afternoon-home', 'afternoon-meadow', 'afternoon-player',
  'afternoon-grandfather', 'afternoon-xiaoman',
];

export function afternoonSceneStatus(
  worldReady: boolean,
  models: Readonly<Record<string, ModelStatus>>,
  timedOut: boolean,
) {
  if (!worldReady) return timedOut ? 'blocked' : 'loading';
  if (Object.values(models).includes('error')) return 'degraded';
  if (arrivalModels.every(id => models[id] === 'ready')) return 'ready';
  return timedOut ? 'degraded' : 'loading';
}

export const useAfternoonSceneLoading = create<{
  models: Record<string, ModelStatus>;
  report: (id: string, status: ModelStatus) => void;
}>(set => ({
  models: {},
  report: (id, status) => set(state => state.models[id] === status
    ? state
    : { models: { ...state.models, [id]: status } }),
}));
