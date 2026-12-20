import { advance, landing, phrase, type Crossing } from './crossing'

function splash(ctx: AudioContext, at: number, hzOnBeat: number, perfect: boolean) {
  const hit = hzOnBeat > 0
  // Filtered spray and short, pitched drops. The bright overtone only answers a step.
  const noise = ctx.createBuffer(1, ctx.sampleRate * .36, ctx.sampleRate)
  const data = noise.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 3
  const spray = ctx.createBufferSource()
  spray.buffer = noise
  const filter = ctx.createBiquadFilter(), level = ctx.createGain()
  filter.type = 'bandpass'
  filter.frequency.setValueAtTime(hit ? 2150 : 820, at)
  filter.frequency.exponentialRampToValueAtTime(480, at + .29)
  level.gain.value = hit ? .27 : .36
  spray.connect(filter).connect(level).connect(ctx.destination)
  spray.start(at)
  const tones = hit ? [[245, 0, .08], [hzOnBeat, 0, perfect ? .068 : .046], [2*hzOnBeat, .013, .014]]
    : [[350, 0, .09], [220, .08, .07]]
  for (const [hz, delay, volume] of tones) {
    const tone = ctx.createOscillator(), gain = ctx.createGain()
    const start = at + delay
    tone.frequency.setValueAtTime(hz, start)
    if (hz < 500) tone.frequency.exponentialRampToValueAtTime(hz * 1.6, start + .08)
    gain.gain.setValueAtTime(0, start)
    gain.gain.linearRampToValueAtTime(volume, start + .006)
    const end = start + (hz > 500 ? .75 : .27)
    gain.gain.exponentialRampToValueAtTime(.00001, end)
    tone.connect(gain).connect(ctx.destination)
    tone.start(start)
    tone.stop(end)
  }
}

export function crossingSound(ctx: AudioContext, score: AudioBuffer, c: Crossing) {
  const music = ctx.createBufferSource(), level = ctx.createGain()
  music.buffer = score
  music.loop = true
  music.loopStart = phrase.start
  music.loopEnd = phrase.end
  const seam = ctx.createGain()
  music.connect(level).connect(seam).connect(ctx.destination)
  const start = ctx.currentTime
  level.gain.setValueAtTime(0, start)
  level.gain.linearRampToValueAtTime(.55, start + .85)
  music.start(start, phrase.start)
  const duration = phrase.end - phrase.start
  let loop = -1
  return (tap = false) => {
    const now = ctx.currentTime
    const lap = Math.floor((now - start) / duration)
    if (lap > loop && !Number.isFinite(c.finish)) {
      loop = lap
      const end = start + (lap + 1) * duration
      seam.gain.setValueAtTime(1, end - .22)
      seam.gain.linearRampToValueAtTime(0, end)
      seam.gain.linearRampToValueAtTime(1, end + .32)
    }
    const result = advance(c, now - start, tap)
    if (!result) return
    const hit = result === 'hit'
    if (hit || c.consecutiveMisses < 3) splash(ctx, now, hit ? c.hz : 0, c.perfect)
    if (Number.isFinite(c.finish)) {
      level.gain.setValueAtTime(.55, now + landing - .18)
      level.gain.linearRampToValueAtTime(0, now + landing)
      music.stop(now + landing)
    }
  }
}
