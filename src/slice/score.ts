import { ease, step, type Flow } from './flow'

// Source seconds in Guillaume Masson's recording, including the opening hush.
export const cue = {
  dream: 11.15, creekOnly: 40.35,
  crossing: 169.13, sunlight: 172.49, look: 178.37,
  question: 180.6, silence: 184.65, home: 187.51, ink: 189.93, crest: 192.85,
}

const dt = 1 / 60

// After release the gate locks. Project a copy with exactly the same fixed
// steps as the live hull, so the pickup can begin before the crossing.
function crossingTime(f: Flow) {
  const copy = { ...f, boat: { ...f.boat } }
  for (let i = 0; i < 20 / dt; i++) {
    if (step(copy, false, dt)) return copy.time
  }
  throw Error('Released boat cannot clear the arch')
}

export function scoreClock(f: Flow) {
  let crossing: number | undefined
  return (elapsed: number, held: boolean) => {
    while (f.time + dt <= elapsed) {
      step(f, held, dt)
      if (f.released && crossing === undefined) crossing = crossingTime(f)
    }
    f.scoreTime = crossing === undefined ? Math.min(elapsed, cue.creekOnly) : cue.crossing + elapsed - crossing
  }
}

export function sunlight(time: number) {
  return ease((time - cue.crossing) / (cue.sunlight - cue.crossing)) * (1 - ease((time - 175.09) / 5))
}
