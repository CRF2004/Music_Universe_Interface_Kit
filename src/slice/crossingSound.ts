import { advance, holdCaption, pedal, phrases, preparation, silence, type Crossing } from './crossing'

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
  level.gain.setValueAtTime(0, at)
  level.gain.linearRampToValueAtTime(hit ? .18 : .26, at + .005)
  spray.connect(filter).connect(level).connect(ctx.destination)
  spray.start(at)
  const tones = hit ? [[245, 0, .08], [hzOnBeat, 0, perfect ? .034 : .024], [2*hzOnBeat, .013, .014]]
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

// A short diffuse stereo response keeps only the sound already played ringing.
// Reading another half second from the recording would leak the next attack.
function resonance(ctx: AudioContext) {
  const ir = ctx.createBuffer(2, ctx.sampleRate * pedal, ctx.sampleRate)
  for (let ch = 0; ch < 2; ch++) {
    const data = ir.getChannelData(ch)
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i/data.length) ** 2 * Math.min(1, i/600)
    }
  }
  const room = ctx.createConvolver()
  room.normalize = false
  room.buffer = ir
  const wet = ctx.createGain()
  wet.gain.value = .82 / Math.sqrt(ir.length)
  room.connect(wet).connect(ctx.destination)
  return room
}

function evening(ctx: AudioContext) {
  const bed = ctx.createGain()
  bed.gain.value = 0
  bed.connect(ctx.destination)
  const noise = ctx.createBuffer(2, ctx.sampleRate * 4, ctx.sampleRate)
  for (let ch = 0; ch < 2; ch++) {
    const samples = noise.getChannelData(ch)
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random()*2 - 1
  }
  // Slow wind, moving current and a brighter, quicker surface ripple.
  for (const [hz, level, rate] of [[240,.1,.13],[840,.074,.29],[2060,.028,.73]]) {
    const src = ctx.createBufferSource(), band = ctx.createBiquadFilter(), gain = ctx.createGain()
    src.buffer = noise
    src.loop = true
    band.type = 'bandpass'
    band.frequency.value = hz
    gain.gain.value = level
    const breeze = ctx.createOscillator(), depth = ctx.createGain()
    breeze.frequency.value = rate
    depth.gain.value = hz * .29
    breeze.connect(depth).connect(band.frequency)
    src.connect(band).connect(gain).connect(bed)
    breeze.start()
    src.start(0, rate)
  }
  // A soft swell from the stream, peaking as the jump window opens.
  const water = ctx.createBufferSource(), ripple = ctx.createBiquadFilter(), cue = ctx.createGain()
  water.buffer = noise
  water.loop = true
  ripple.type = 'bandpass'
  ripple.frequency.value = 1480
  ripple.Q.value = 2.4
  cue.gain.value = 0
  water.connect(ripple).connect(cue).connect(bed)
  water.start(0, 1.53)
  return {bed: bed.gain, cue: cue.gain}
}

export function crossingSound(ctx: AudioContext, score: AudioBuffer, c: Crossing) {
  const room = resonance(ctx)
  const {bed, cue} = evening(ctx)
  const start = ctx.currentTime
  bed.setValueAtTime(0, start)
  bed.linearRampToValueAtTime(1, start + .68)
  function prepare(now: number) {
    cue.cancelAndHoldAtTime(now)
    cue.linearRampToValueAtTime(0, now + .06)
    if (Number.isFinite(c.finish)) return
    const target = start + c.target
    cue.setValueAtTime(0, target - preparation)
    cue.linearRampToValueAtTime(.17, target - .45)
    cue.linearRampToValueAtTime(0, target - .06)
  }
  prepare(start)
  return (tap = false) => {
    const now = ctx.currentTime
    const result = advance(c, now - start, tap)
    if (result) prepare(now)
    if (result === 'miss' && c.consecutiveMisses < 3) splash(ctx, now, 0, false)
    if (result !== 'hit') return

    const at = now + c.flight
    const {offset, duration} = phrases[c.step - 1]
    const music = ctx.createBufferSource(), level = ctx.createGain()
    music.buffer = score
    music.connect(level).connect(ctx.destination)
    level.connect(room)
    level.gain.setValueAtTime(0, at)
    level.gain.linearRampToValueAtTime(.55, at + .012)
    level.gain.setValueAtTime(.55, at + duration - .02)
    level.gain.linearRampToValueAtTime(0, at + duration)
    music.start(at, offset, duration)
    splash(ctx, at, c.hz, c.perfect)
    if (Number.isFinite(c.finish)) {
      const end = at + silence + holdCaption
      bed.setValueAtTime(1, end - 1.25)
      bed.linearRampToValueAtTime(0, end)
    }
  }
}
