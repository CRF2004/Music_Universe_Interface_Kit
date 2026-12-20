import type { ComponentType } from 'react'
import type { Act3Action, Act3State } from './act3State'

export type Act3SceneProps = {
  state: Act3State
  active: boolean
  dispatch: (action: Act3Action) => void
  ready: (start: () => void) => void
  failed: () => void
}

export type Act3Registration = {
  Scene: ComponentType<Act3SceneProps>
  // Optional audio/other assets. Resolve only after the runtime cache is ready.
  preload?: () => Promise<unknown>
}

// The scene lane adds this module with a default Act3Registration export.
const modules = import.meta.glob<{ default: Act3Registration }>('./act3SceneRegistration.ts', { eager: true })
export const act3Registration = modules['./act3SceneRegistration.ts']?.default
