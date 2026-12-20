import { clamp, ease } from './flow'

// Spectral attacks in the supplied Masson recording, in source seconds.
// The quiet ends of this phrase leave space to wrap after repeated misses.
export const phrase = { start: 39.45, end: 59.45 }
export const notes = [41.885, 44.21, 46.685, 49.155, 51.59, 54.065, 56.35, 58.425]
// Octaves above the strongest new partials in the same attacks.
const chimes = [1052, 1180, 988, 1328, 1184, 788, 1178, 1050]
export const stones = [-.94, .22, -.68, -1.49, -.7, .28, -.42, .61].map((x, i) => ({
  x, y: .145 + .023 * Math.sin(i * 4), z: 5.2 - 1.35 * i,
}))
export const landing = .52
export const silence = 1.75
const windowSize = .44
const help = ['笨死了，抓紧呀！', '慢一点也没关系，看星光圈']
function note(index: number) {
  return notes[index % notes.length] - phrase.start
    + Math.floor(index / notes.length) * (phrase.end - phrase.start)
}

export function newCrossing() {
  return {
    time: 0, step: 0, index: 0, target: note(0),
    hit: -Infinity, miss: -Infinity, finish: Infinity, perfect: false, hz: 0,
    hints: 0, hintAt: -Infinity, consecutiveMisses: 0,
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
    c.consecutiveMisses = 0
    c.perfect = Math.abs(delta) <= .115
    c.hz = chimes[c.index % notes.length]
    c.step++
    if (c.step === stones.length) c.finish = time + landing
  } else {
    c.miss = time
    c.consecutiveMisses++
    if (c.hints < help.length && time-c.hintAt >= 1.8) {
      c.hints++
      c.hintAt = time
    }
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
    pulse: .5 + .5 * Math.cos(remaining * Math.PI * 2 / .62),
    lead: Math.min(c.step + 1, stones.length - 1),
    radius: clamp(remaining / 1.32),
    // She starts on the player's first target, then always leads by one.
    leap: clamp(c.step === 0 ? (c.time - .28) / .57 : since / landing),
    jump: clamp(since / landing),
    caption: pause >= silence ? '……到对岸，今天就要结束了呢。'
      : catching ? (c.hintAt === c.miss ? help[c.hints-1] : '')
      : c.consecutiveMisses >= 2 ? ''
      : ready && remaining < .14 ? '跳！' : c.step === 0 && !c.hints ? '星光收拢时，按空格或点一下' : '',
  }
}
