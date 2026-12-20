import { findRuntimeAsset, loadRuntimeAssetManifest, resolveRuntimeAssetUrl } from '../assets/runtimeAssetManifest'
import { clamp, ease, type Flow } from './flow'
import { cue, scoreClock } from './score'
let phraseBuffer: Promise<AudioBuffer> | undefined
export function loadPhrase() {
  return phraseBuffer ??= decodePhrase().catch(error => {
    phraseBuffer = undefined
    throw error
  })
}

async function decodePhrase() {
  const entry = findRuntimeAsset(await loadRuntimeAssetManifest(), 'slice-one-summers-day', 'audio')
  const response = await fetch(resolveRuntimeAssetUrl(entry.url, import.meta.env.BASE_URL), { signal: AbortSignal.timeout(20000) })
  if (!response.ok) throw Error('Score unavailable')
  const buffer = await new OfflineAudioContext(2, 1, 48000).decodeAudioData(await response.arrayBuffer())
  if (Math.abs(buffer.duration - 203.802) > .1) throw Error('Unexpected score duration')
  return buffer
}
export function sluiceMix(f: Flow, previous: number, dt: number) {
  const speed = dt > 0 && !f.released ? (f.gate - previous) / dt : 0
  const duck = (1 - .82 * ease((f.scoreTime - cue.crossing + 7) / 7))
    * (1 - ease((f.scoreTime - cue.look + 3) / 3))
  return {
    friction: clamp(Math.abs(speed) / .24) * (speed > 0 ? 1 : .55),
    seated: previous > 0 && f.gate === 0 && !f.released,
    rush: Math.sqrt(f.gate) * duck,
    spray: f.gate * duck,
  }
}

// Two short, damped wood resonances share a soft attack at the sill.
function seatGate(ctx: AudioContext, now: number, latch = false) {
  const modes = latch ? [[920, .065, 0], [368, .095, .042], [184, .072, .042]] : [[138, .068, 0], [327, .032, 0]]
  for (const [hz, peak, delay] of modes) {
    const at = now + delay
    const tone = ctx.createOscillator(), envelope = ctx.createGain()
    tone.frequency.setValueAtTime(hz, at)
    tone.frequency.exponentialRampToValueAtTime(hz * .81, at + .09)
    envelope.gain.setValueAtTime(0, at)
    envelope.gain.linearRampToValueAtTime(peak, at + .003)
    envelope.gain.exponentialRampToValueAtTime(.00001, at + .28)
    tone.connect(envelope).connect(ctx.destination)
    tone.onended = () => { tone.disconnect(); envelope.disconnect() }
    tone.start(at)
    tone.stop(at + .29)
  }
}

export function sound(ctx: AudioContext, buffer: AudioBuffer, f: Flow, tail: GainNode) {
  const noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
  const data = noise.getChannelData(0)
  for (let i = 0; i < data.length; i++)data[i] = Math.random() * 2 - 1
  function band(hz: number, q: number) {
    const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain()
    src.buffer = noise; src.loop = true; filter.type = 'bandpass'; filter.frequency.value = hz; filter.Q.value = q
    gain.gain.value = 0
    src.connect(filter).connect(gain).connect(ctx.destination); src.start()
    return { gain: gain.gain, frequency: filter.frequency }
  }
  const creek = band(520, .85), spray = band(1700, 1.6), paper = band(3400, 1)
  const wood = band(205, 6), grain = band(610, 2.4)
  const advance = scoreClock(f)
  const start = ctx.currentTime
  const opening = ctx.createBufferSource(), level = ctx.createGain(), fade = ctx.createGain()
  opening.buffer = buffer
  opening.connect(level).connect(fade).connect(ctx.destination)
  level.gain.setValueAtTime(.72, start)
  level.gain.linearRampToValueAtTime(.48, start + cue.dream)
  level.gain.linearRampToValueAtTime(.35, start + 22)
  level.gain.linearRampToValueAtTime(.29, start + 34)
  level.gain.linearRampToValueAtTime(0, start + cue.creekOnly)
  opening.start(start, 0, cue.creekOnly)
  let launched = false, clicked = false
  return (held: boolean) => {
    const now = ctx.currentTime
    const previous = f.gate, lastTime = f.time
    advance(now - start, held)
    const t = f.scoreTime
    paper.gain.setTargetAtTime(.09 * Math.exp(-Math.abs(f.time - .6) * 5) + .05 * Math.exp(-Math.abs(f.time - 7) * 4), now, .03)
    // Skip duplicate display frames between the 60 Hz physics steps.
    if (f.time > lastTime) {
      const mix = sluiceMix(f, previous, f.time - lastTime)
      const ripple = Math.sin(f.travel * 17) * Math.sin(f.travel * 31)
      creek.gain.setTargetAtTime(.13 * mix.rush, now, .09)
      creek.frequency.setTargetAtTime(430 + 470 * f.gate + 65 * ripple, now, .09)
      spray.gain.setTargetAtTime((.062 + .035 * ripple) * mix.spray, now, .04)
      spray.frequency.setTargetAtTime(1520 + 600 * f.gate + 280 * ripple, now, .05)
      const rub = Math.sin(f.gate * 159 + 2 * Math.sin(f.gate * 33))
      wood.gain.setTargetAtTime((.23 + .045 * rub) * mix.friction, now, .035)
      wood.frequency.setTargetAtTime(165 + 72 * f.gate + 10 * rub, now, .025)
      grain.gain.setTargetAtTime((.054 + .019 * rub) * mix.friction, now, .03)
      if (mix.seated) seatGate(ctx, now)
    }
    if (f.latched && !clicked) {
      clicked = true
      seatGate(ctx, now, true)
    }
    if (f.released && !launched) {
      launched = true
      fade.gain.setValueAtTime(1, now)
      fade.gain.linearRampToValueAtTime(0, now + 1.35)
      const music = ctx.createBufferSource(), volume = ctx.createGain()
      music.buffer = buffer
      volume.gain.setValueAtTime(0, now)
      volume.gain.linearRampToValueAtTime(.31, now + 2.8)
      volume.gain.linearRampToValueAtTime(.68, now + cue.crossing - t)
      volume.gain.linearRampToValueAtTime(.78, now + cue.sunlight - t)
      volume.gain.linearRampToValueAtTime(.78, now + 179.37 - t)
      volume.gain.linearRampToValueAtTime(.61, now + cue.question - t)
      volume.gain.linearRampToValueAtTime(.54, now + cue.ink - t)
      music.connect(volume).connect(tail).connect(ctx.destination)
      music.start(now, t)
    }
  }
}
