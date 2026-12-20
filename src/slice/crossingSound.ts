import { accompaniment, pitch, pluck, whisper } from './musicBox'
import { advance, beat, pedal, phrases, preparation, silence, type Crossing } from './crossing'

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

export function evening(ctx: AudioContext) {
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
  return {bus:bed, bed: bed.gain, cue: cue.gain}
}

export function crossingSound(ctx: AudioContext, score: AudioBuffer, c: Crossing) {
  const room = resonance(ctx)
  const {bus, bed, cue} = evening(ctx)
  const sustain=accompaniment(ctx,bus,false)
  const speak=whisper(ctx)
  let count:GainNode | undefined
  const start = ctx.currentTime
  bed.setValueAtTime(0, start)
  bed.linearRampToValueAtTime(1, start + .68)
  function prepare(now: number) {
    cue.cancelAndHoldAtTime(now)
    cue.linearRampToValueAtTime(0, now + .06)
    if(count)count.gain.setTargetAtTime(0,now,.008)
    if (Number.isFinite(c.finish)) return
    const target = start + c.target
    count=ctx.createGain()
    count.connect(bus)
    for(const delay of [1,.5]){
      const time=target-delay
      pluck(ctx,time,pitch(67),.032,.2,.004,count)
      pluck(ctx,time,pitch(79),.014,.16,.004,count)
    }
    cue.setValueAtTime(0, target - preparation)
    cue.linearRampToValueAtTime(.17, target - .45)
    cue.linearRampToValueAtTime(0, target - .06)
  }
  prepare(start)
  const mix = (tap = false) => {
    const now = ctx.currentTime
    const result = advance(c, now - start, tap)
    if(result==='hit'){
      const hz=c.hz
      pluck(ctx,now,hz,c.perfect?.072:.059,.96)
      pluck(ctx,now,hz*2,.016,.39)
      pluck(ctx,now,hz/2,.03,1.19)
    }
    if (result) prepare(now)
    if(result==='miss'){
      for(const note of [48,55,64])pluck(ctx,now,pitch(note),.024,2.35,.09,bus)
    }
    sustain()
    speak(beat(c).caption)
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
    if (Number.isFinite(c.finish)) {
      bed.linearRampToValueAtTime(.77,at+silence)
    }
  }
  mix.fade=()=>bed.setTargetAtTime(0,ctx.currentTime,.086)
  return mix
}
