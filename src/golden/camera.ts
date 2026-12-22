import { beckonTime, driftTime, gateHeight, hangTime, launchTime, smooth, type Take } from './timeline'

// Scale about a point INSIDE the illustration. All four edges move outwards.
export function cameraAt(shot: Take | 'title' | 'end', now: number, reduced: boolean) {
  if (reduced) return { zoom: 1, x: 0, y: 0 }
  const elapsed = typeof shot === 'string' ? now : now - shot.start
  const since = (at: number | undefined) => at === undefined ? 0 : now - at
  if (shot === 'title' || shot === 'end') {
    const sky = shot === 'title'
    const breath = .5 - .5 * Math.cos(elapsed * (sky ? .38 : .19))
    return { zoom: 1 + (sky ? .036 : .026) * breath, x: 498 + 60 * breath, y: sky ? 239 : 96 }
  }
  if (shot.act === 1) {
    const age = since(shot.latch)
    const right = smooth(age / launchTime)
    const arch = smooth((age - launchTime) / (beckonTime - launchTime))
    const rise = smooth(gateHeight(shot, now))
    return {
      zoom: 1 + .026 * smooth(elapsed / 5) + .033 * rise + .021 * arch,
      x: 183 + 521 * right - 119 * arch,
      y: 330 + 87 * right - 110 * arch,
    }
  }
  if (shot.act === 2) {
    const drift = smooth(elapsed / driftTime)
    const jump = smooth(since(shot.jump) / 1.25)
    const lift = smooth(since(shot.scoop) / 1.5)
    return { zoom: 1 + .04 * drift + .022 * jump + .018 * lift,
      x: 320 + 211 * drift + 84 * jump - 40 * lift, y: 381 - 56 * jump + 69 * lift }
  }
  const hang = smooth(since(shot.hang) / (hangTime * 1.8))
  const ring = smooth(since(shot.ring) / 4.8)
  return { zoom: 1 + .015 * smooth(elapsed / 4) + .025 * hang + .04 * ring,
    x: 464 - 114 * hang + 81 * ring, y: 437 - 66 * hang - 52 * ring }
}
