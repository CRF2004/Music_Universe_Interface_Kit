import { findRuntimeAsset, loadRuntimeAssetManifest, resolveRuntimeAssetUrl } from '../assets/runtimeAssetManifest'
import { CHILDHOOD_ASSET_ID } from '../project/childhoodScore'
import { ease, phraseStart, type Flow } from './flow'
export async function loadPhrase(ctx: AudioContext) {
  const entry = findRuntimeAsset(await loadRuntimeAssetManifest(), CHILDHOOD_ASSET_ID, 'audio')
  const response = await fetch(resolveRuntimeAssetUrl(entry.url, import.meta.env.BASE_URL), { signal: AbortSignal.timeout(20000) })
  if (!response.ok) throw Error('Childhood')
  return ctx.decodeAudioData(await response.arrayBuffer())
}
export function sound(ctx: AudioContext, buffer: AudioBuffer) {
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
  let start: number | undefined
  return (f: Flow, held: boolean) => {
    const now = ctx.currentTime
    paper.gain.setTargetAtTime(.14 * Math.exp(-Math.abs(f.time - 1) * 5) + .06 * Math.exp(-Math.abs(f.time - 7) * 4), now, .03)
    creek.gain.setTargetAtTime(ease((f.time - 5) / 5) * (.06 + .08 * f.gate) * (1 - .9 * ease((f.after - 13) / 5)), now, .15)
    creek.frequency.setTargetAtTime(750 + 1300 * f.gate + 70 * Math.sin(now * 4), now, .1)
    wood.gain.setTargetAtTime(!f.passed && held && f.gate > 0 && f.gate < 1 ? .35 : 0, now, .04)
    wood.frequency.setTargetAtTime(170 + 95 * f.gate + 6 * Math.sin(now * 42), now, .02)
    if (!f.passed) return
    if (start === undefined) {
      start = now
      const music = ctx.createBufferSource(), volume = ctx.createGain()
      music.buffer = buffer; volume.gain.setValueAtTime(0, now); volume.gain.linearRampToValueAtTime(.8, now + .16)
      music.connect(volume).connect(ctx.destination)
      music.start(start, phraseStart)
    }
    f.after = now - start
  }
}
