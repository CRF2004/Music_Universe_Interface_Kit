import { clamp, ease } from './flow'

// Production Ogg seconds. The 20 ms lead includes the soft hammer onset.
const cuts = [40.836, 43.739, 45.805, 47.747, 50.232, 52.257, 54.835, 57.094, 59.729]
export const phrases = [1052, 1050, 788, 878, 1326, 988, 1180, 1180].map((hz, i) => ({
  hz, offset: cuts[i], duration: cuts[i + 1] - cuts[i],
}))
export const stones = [-.94, .22, -.68, -1.49, -.7, .28, -.42, .61].map((x, i) => ({
  x, y: .145 + .023 * Math.sin(i * 4), z: 5.2 - 1.35 * i,
}))
// Even the last accepted tap leaves 200 ms for a short hop.
export const landing = .64
export const preparation = .78
export const quietHint = '听水声 · 空格或点按'
export const pedal = .5
export const silence = phrases[phrases.length - 1].duration + pedal + .15
export const holdCaption = 3.5
const windowSize = .44
const help = ['慢一点也没关系。', '听水声，跟我一起跳。']
const countIn = 2.435

// Sink for half a second, hold through the window opening, then spring up.
function crouch(remaining: number) {
  return ease((.98 - remaining) / .5) * ease(remaining / .29)
}

export function newCrossing() {
  return {
    time: 0, step: 0, interval: countIn, target: countIn,
    hit: -Infinity, flight: landing, miss: -Infinity, finish: Infinity, perfect: false, hz: 0,
    hints: 0, hintAt: -Infinity, consecutiveMisses: 0, takeoff: 0,
  }
}
export type Crossing = ReturnType<typeof newCrossing>

export function advance(c: Crossing, time: number, tap = false) {
  c.time = time
  if (Number.isFinite(c.finish)) return
  const delta = time - c.target
  const success = Math.abs(delta) <= windowSize + 1e-9
  if ((delta < 0 || success) && (!tap || delta < -1.28 || time - c.miss < 1 || time - c.hit < .72)) return
  if (success) {
    // Every connected landing is anchored to the preceding phrase's end.
    // After a miss, restart the clock from the player's actual tap.
    const connected = c.step > 0 && !c.consecutiveMisses
    c.takeoff = crouch(-delta)
    c.flight = connected ? landing - delta : landing
    c.hit = time
    c.consecutiveMisses = 0
    c.perfect = Math.abs(delta) <= .115
    const phrase = phrases[c.step]
    c.hz = phrase.hz
    c.interval = phrase.duration
    c.target = time + c.flight + c.interval - landing
    c.step++
    if (c.step === stones.length) c.finish = time + c.flight
  } else {
    // Retry the same stone. A suspended frame must never consume a phrase.
    c.target = time + c.interval
    c.miss = time
    c.consecutiveMisses++
    if (c.hints < help.length && time-c.hintAt >= 1.8) {
      c.hints++
      c.hintAt = time
    }
  }
  return success ? 'hit' : 'miss'
}

export function beat(c: Crossing) {
  const since = c.time - c.hit
  const stumble = c.time - c.miss
  const pause = c.time - c.finish
  const remaining = c.target - c.time
  const catching = stumble < 1.04
  const ready = remaining <= windowSize && !catching && !Number.isFinite(c.finish)
  const prepare = catching ? 0 : since < .14 ? c.takeoff * (1 - ease(since / .14))
    : Number.isFinite(c.finish) ? 0 : crouch(remaining)
  const breath = c.interval * .56
  const ring = Number.isFinite(c.finish) ? 0 : ease((breath + .25 - remaining) / .3)
    * ease((stumble - 1.04) / .28) * ease((since - .56) / .32)
  return {
    since, landed: since - c.flight, stumble, pause, catching, ready, ring, prepare,
    pulse: .5 + .5 * Math.cos(remaining * Math.PI * 8 / c.interval),
    lead: Math.min(c.step + 1, stones.length - 1),
    radius: clamp(remaining / breath),
    // She starts on the player's first target, then always leads by one.
    leap: clamp(c.step === 0 ? (c.time - .28) / .57 : since / (c.interval * .22)),
    jump: clamp(since / c.flight),
    caption: pause >= silence ? '……到对岸，今天就要结束了呢。'
      : catching && c.hintAt === c.miss ? help[c.hints-1]
      : ready && remaining < .14 ? '跳！'
      : c.consecutiveMisses >= 2 ? quietHint
      : c.step === 0 && !c.hints ? '星光收拢时，按空格或点一下' : '',
  }
}
