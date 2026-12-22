export type Act = 1 | 2 | 3
export function initialAct(search: string): Act {
  const act = new URLSearchParams(search).get('act')
  return act === '2' ? 2 : act === '3' ? 3 : 1
}

export type Take = {
  act: Act
  start: number
  press?: number
  release?: { at: number; height: number }
  latch?: number
  jump?: number
  scoop?: number
  hang?: number
  ring?: number
}

export type Phase = 'title' | 'sluice' | 'stream' | 'chase' | 'drift' | 'wait' | 'jump' | 'land'
  | 'pickup' | 'scoop' | 'hook' | 'unfold' | 'chime' | 'listen' | 'wave' | 'end' | 'transition'
export const latchTime = 1.1
export const latchCueTime = 1.8
export const launchTime = 2.8
export const beckonTime = launchTime + 4.8
export const endCardDelay = 1.8
export const driftTime = 6.5
export const landingTime = .52
export const dropTime = .34
export const hangTime = 1.05
export const jumpTime = .85
export const touchTime = .14
export const liftTime = .26
export const holdTime = .54
export const fadeTime = .175
export const clamp = (t: number) => Math.max(0, Math.min(1, t))
export function smooth(t: number) {
  const x = clamp(t)
  return x * x * (3 - 2 * x)
}

export function phaseAt(take: Take | undefined, now: number): Phase {
  if (!take) return 'title'
  if (take.act === 1) {
    if (take.latch === undefined) return 'sluice'
    return now < take.latch + beckonTime ? 'stream' : 'chase'
  }
  if (take.act === 3) {
    if (take.hang === undefined) return 'hook'
    if (now < take.hang + hangTime) return 'unfold'
    if (take.ring === undefined) return 'chime'
    return now < take.ring + 2 ? 'listen' : 'wave'
  }
  if (take.scoop !== undefined) return now < take.scoop + holdTime ? 'pickup' : 'scoop'
  if (take.jump !== undefined) return now >= take.jump + jumpTime ? 'land' : 'jump'
  return now >= take.start + driftTime ? 'wait' : 'drift'
}

export type Cut = { to: Act | 'end'; at: number; duration: number; dark?: boolean }
export function nextCut(take: Take): Cut | undefined {
  if (take.latch !== undefined) return { to: 2, at: take.latch + beckonTime + 1.6, duration: .6 }
  if (take.scoop !== undefined) return { to: 3, at: take.scoop + holdTime + 2.4, duration: .6 }
  if (take.ring !== undefined) return { to: 'end', at: take.ring + 5.2, duration: .7 }
}

export function input(take: Take, now: number) {
  switch (phaseAt(take, now)) {
    case 'sluice': take.press ??= now; return
    case 'wait': take.jump = now; return 'jump'
    case 'land': take.scoop = now; return 'scoop'
    case 'hook': take.hang = now; return 'hang'
    case 'chime': take.ring = now; return 'ring'
  }
}

export function updateGate(take: Take, now: number, released = false) {
  if (take.press === undefined || take.latch !== undefined) return false
  if (now >= take.press + latchTime) {
    take.latch = take.press + latchTime
    return true
  }
  if (released) {
    take.release = { at: now, height: gateHeight(take, now) }
    take.press = undefined
  }
  return false
}

export function gateHeight(take: Take, now: number) {
  if (take.latch !== undefined) return 1
  const rest = take.release
  const remaining = rest ? rest.height * (1 - smooth(((take.press ?? now) - rest.at) / .5)) : 0
  return take.press === undefined ? remaining : remaining + (1 - remaining) * clamp((now - take.press) / latchTime)
}

export const stone = { x: 557, y: 419 }
export const step = { x: 599, y: 383 }

// Seconds from the input edge, in the 960 × 540 painting coordinate system.
export function jumpPose(t: number) {
  const u = clamp((t - .14) / .38)
  const lift = 4 * u * (1 - u)
  const x = stone.x + (step.x - stone.x) * u
  const ground = stone.y + (step.y - stone.y) * u
  const cel = t < 0 || t >= .68 ? 'reach' : t < .14 || t >= landingTime ? 'crouch' : 'leap'
  const load = t < 0 ? 0 : t < .14 ? Math.sin(Math.PI * t / .14)
    : t < landingTime ? 0 : t < .68 ? Math.sin(Math.PI * (t - landingTime) / .16)
    : -Math.sin(Math.PI * clamp((t - .68) / .17)) * .3
  return { cel, x, ground, y: ground - 53 * lift, lift, load, u }
}

export function boatAt(t: number) {
  const p = 1 - (1 - clamp(t / driftTime)) ** 1.45
  // Dock in the open water just left of the lowest riser.
  const x = 303 + 270 * p
  const y = 380 + 12 * smooth(p * 1.5)
  return { x: x + 1.7 * Math.sin(2 * t), y: y + .9 * Math.sin(4 * t) }
}
