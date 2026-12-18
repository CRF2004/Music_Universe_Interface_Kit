export const clamp = (v: number) => Math.min(1, Math.max(0, v))
export function ease(v: number) {
  const t = clamp(v)
  return t * t * (3 - 2 * t)
}
export function newFlow() {
  return { time: 0, gate: 0, steady: 0, drift: 0, passed: false, after: 0, travel: 0 }
}
export type Flow = ReturnType<typeof newFlow>
export const creekAt = 12
export const releaseAt = 12
export const reverseAt = 16
export const crossing = 23
export const phraseStart = 124.5
// Once Xiaoman lets go, the current carries the boat through the second arch.
// Only the edge that crosses it should start the sound cue.
export function step(f: Flow, held: boolean, dt: number) {
  f.time += dt
  if (f.time < creekAt || f.passed) return false
  const released = f.steady >= releaseAt
  f.gate = released ? .54 : clamp(f.gate + dt * (held ? .24 : -.16))
  f.travel += dt * (.35 + f.gate * 2)
  const side = f.gate < .36 ? -1 : f.gate > .72 ? 1 : 0
  f.drift += (side - f.drift) * (1 - Math.exp(-dt * 3))
  f.steady = Math.max(0, f.steady + dt * (side ? -2 : 1))
  f.passed = f.steady >= crossing
  return f.passed
}
