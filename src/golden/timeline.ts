export type Take = { start: number; jump?: number; scoop?: number }
export type Phase = 'title' | 'drift' | 'wait' | 'jump' | 'land' | 'scoop' | 'end'
export const driftTime = 5.25
export const jumpTime = .85
export const endingTime = 8.9
export const clamp = (t: number) => Math.max(0, Math.min(1, t))
export function smooth(t: number) {
  const x = clamp(t)
  return x * x * (3 - 2 * x)
}

export function phaseAt(take: Take | undefined, now: number): Phase {
  if (!take) return 'title'
  if (take.scoop !== undefined) return now >= take.scoop + endingTime ? 'end' : 'scoop'
  if (take.jump !== undefined) return now >= take.jump + jumpTime ? 'land' : 'jump'
  return now >= take.start + driftTime ? 'wait' : 'drift'
}

export const stone = { x: 557, y: 419 }
export const step = { x: 665, y: 384 }

// Seconds from the input edge, in the 960 × 540 painting coordinate system.
export function jumpPose(t: number) {
  const u = clamp((t - .14) / .38)
  const lift = 4 * u * (1 - u)
  const x = stone.x + (step.x - stone.x) * u
  const ground = stone.y + (step.y - stone.y) * u
  const cel = t < 0 || t >= .68 ? 'reach' : t < .14 || t >= .52 ? 'crouch' : 'leap'
  const load = t < 0 ? 0 : t < .14 ? Math.sin(Math.PI * t / .14)
    : t < .52 ? 0 : t < .68 ? Math.sin(Math.PI * (t - .52) / .16)
    : -Math.sin(Math.PI * clamp((t - .68) / .17)) * .3
  return { cel, x, ground, y: ground - 53 * lift, lift, load, u }
}

export function boatAt(t: number) {
  const p = 1 - (1 - clamp(t / driftTime)) ** 1.45
  // Follow the open channel behind both rocks, then turn along the lowest riser.
  const x = 303 + 350 * p
  const y = 380 + 13 * smooth(p * 1.5) + 31 * smooth((p - .694) / .306)
  return { x: x + 1.2 * Math.sin(2 * t), y: y + .6 * Math.sin(4 * t) }
}
