export const act3Phases = ['porch-enter', 'hang-chime', 'ring-chime', 'return-desk', 'finale-card'] as const
export type Act3Phase = typeof act3Phases[number]

export type Act3State = { phase: Act3Phase; rung: boolean }
export type Act3Action =
  | { type: 'porch-arrived' }
  | { type: 'interact' }
  | { type: 'farewell-complete' }
  | { type: 'desk-returned' }
  | { type: 'replay-act' }
  | { type: 'replay-all' }

export function newAct3(): Act3State {
  return { phase: 'porch-enter', rung: false }
}

export function advanceAct3(state: Act3State, action: Act3Action): Act3State {
  if (action.type === 'replay-act' || action.type === 'replay-all') return newAct3()
  switch (state.phase) {
    case 'porch-enter':
      return action.type === 'porch-arrived' ? { ...state, phase: 'hang-chime' } : state
    case 'hang-chime':
      return action.type === 'interact' ? { ...state, phase: 'ring-chime' } : state
    case 'ring-chime':
      if (action.type === 'interact' && !state.rung) return { ...state, rung: true }
      return action.type === 'farewell-complete' && state.rung ? { ...state, phase: 'return-desk' } : state
    case 'return-desk':
      return action.type === 'desk-returned' ? { ...state, phase: 'finale-card' } : state
    case 'finale-card':
      return state
  }
}

export type Act3Input = { kind: 'key'; key: string; repeat: boolean } | { kind: 'pointer'; button: number }

export function act3InputAction(input: Act3Input): Act3Action | undefined {
  if (input.kind === 'pointer' ? input.button === 0 : !input.repeat && (input.key === ' ' || input.key === 'Enter')) {
    return { type: 'interact' }
  }
}

export function act3MapMarks(state: Act3State) {
  return state.phase === 'return-desk' || state.phase === 'finale-card'
    ? ['crooked-star', 'paper-boat', 'wind-chime'] as const
    : ['crooked-star', 'paper-boat'] as const
}
