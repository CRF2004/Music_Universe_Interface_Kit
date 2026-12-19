import { clamp, ease } from './flow'

// Spectral attacks in the supplied Masson recording, in source seconds.
// The quiet ends of this phrase leave space to wrap after repeated misses.
export const phrase = { start: 39.45, end: 59.45 }
const notes = [41.86, 44.15, 46.67, 49.13, 51.57, 54.05, 56.33, 58.41]
export const stones = [-.94, .22, -.68, -1.49, -.7, .28, -.42, .61].map((x, i) => ({
  x, y: .145 + .023 * Math.sin(i * 4), z: 5.2 - 1.35 * i,
}))
export const landing = .52
export const silence = 1.75
const windowSize = .44
function note(index: number) {
  return notes[index % notes.length] - phrase.start
    + Math.floor(index / notes.length) * (phrase.end - phrase.start)
}

export function newCrossing() {
  return {
    time: 0, step: 0, index: 0, target: note(0),
    hit: -Infinity, miss: -Infinity, finish: Infinity,
  }
}
export type Crossing = ReturnType<typeof newCrossing>

export function advance(c: Crossing, time: number, tap = false) {
  c.time = time
  if (Number.isFinite(c.finish)) return
  const delta = time - c.target
  if (delta <= windowSize && (!tap || delta < -1.28 || time - c.miss < 1 || time - c.hit < .72)) return
  const success = Math.abs(delta) <= windowSize
  if (success) {
    c.hit = time
    c.step++
    if (c.step === stones.length - 1) c.finish = time + landing
  } else {
    c.miss = time
  }
  do { c.target = note(++c.index) } while (c.target < time + 1.48)
  return success ? 'hit' : 'miss'
}

export function beat(c: Crossing) {
  const since = c.time - c.hit
  const stumble = c.time - c.miss
  const pause = c.time - c.finish
  const remaining = c.target - c.time
  const catching = stumble < 1.04
  const ready = remaining <= windowSize && !catching && !Number.isFinite(c.finish)
  const ring = Number.isFinite(c.finish) ? 0 : ease((1.55 - remaining) / .35)
    * ease((stumble - 1.04) / .28) * ease((since - .56) / .32)
  return {
    since, stumble, pause, catching, ready, ring,
    lead: Math.min(c.step + 1, stones.length - 1),
    radius: clamp(remaining / 1.32),
    // She starts on the player's first target, then always leads by one.
    leap: clamp(c.step === 0 ? (c.time - .28) / .57 : since / landing),
    jump: clamp(since / landing),
    caption: pause >= silence ? '……其实我刚才故意走慢了一点。'
      : catching ? '笨死了，抓紧呀！'
      : ready ? '跳！' : c.step === 0 ? '星光收拢时，按空格或点一下' : '',
  }
}
