import { findRuntimeAsset, loadRuntimeAssetManifest, resolveRuntimeAssetUrl } from '../assets/runtimeAssetManifest'
import { ease, type Flow } from './flow'
import { cue, scoreClock } from './score'
export async function loadPhrase(ctx: AudioContext) {
  const entry = findRuntimeAsset(await loadRuntimeAssetManifest(), 'slice-one-summers-day', 'audio')
  const response = await fetch(resolveRuntimeAssetUrl(entry.url, import.meta.env.BASE_URL), { signal: AbortSignal.timeout(20000) })
  if (!response.ok) throw Error('Score unavailable')
  const buffer = await ctx.decodeAudioData(await response.arrayBuffer())
  if (Math.abs(buffer.duration - 203.802) > .1) throw Error('Unexpected score duration')
  return buffer
}
export function sound(ctx: AudioContext, buffer: AudioBuffer, f: Flow) {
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
  const creek = band(950, .7), paper = band(3400, 1), wood = band(205, 8)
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
  let launched = false
  return (held: boolean) => {
    const now = ctx.currentTime
    advance(now - start, held)
    const t = f.scoreTime
    paper.gain.setTargetAtTime(.09 * Math.exp(-Math.abs(f.time - .6) * 5) + .05 * Math.exp(-Math.abs(f.time - 7) * 4), now, .03)
    const water = (.048 + .055 * f.gate) * (1 - .55 * ease((t - 162) / 7))
    creek.gain.setTargetAtTime(ease((f.time - 7) / 5) * water * (1 - ease((t - cue.silence) / 5)), now, .15)
    creek.frequency.setTargetAtTime(750 + 1300 * f.gate + 70 * Math.sin(now * 4), now, .1)
    wood.gain.setTargetAtTime(!f.released && held && f.gate > 0 && f.gate < 1 ? .21 : 0, now, .04)
    wood.frequency.setTargetAtTime(170 + 95 * f.gate + 6 * Math.sin(now * 42), now, .02)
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
      music.connect(volume).connect(ctx.destination)
      music.start(now, t)
    }
  }
}
