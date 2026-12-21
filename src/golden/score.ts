import { driftTime, fadeTime, touchTime } from './timeline'

export const sampleRate = 24000
const { exp, sin, PI } = Math
const tau = PI * 2
const track = (seconds: number) => new Float32Array(Math.round(sampleRate * seconds))

// Render once during the picture load. Long tails wrap only on the looping bed.
function tone(out: Float32Array, at: number, hz: number, peak: number, decay: number, glide = 0) {
  const offset = Math.round(at * sampleRate)
  for (let i = 0; i < decay * 7 * sampleRate; i++) {
    const t = i / sampleRate
    const phase = tau * t * (hz + glide * t)
    out[(offset + i) % out.length] += peak * Math.min(1, 260 * t) * exp(-t / decay) * sin(phase)
  }
}

function key(out: Float32Array, at: number, midi: number, level: number) {
  const hz = 440 * 2 ** ((midi - 69) / 12)
  tone(out, at, hz, level * .74, .78)
  tone(out, at, hz * 1.0017, level * .26, .94)
  tone(out, at, hz * 2.002, level * .35, .42)
  tone(out, at, hz * 3.009, level * .19, .28)
  tone(out, at, hz * 4.018, level * .12, .08)
}

export function renderScore() {
  const bed = track(12), ticks = track(.6), jump = track(7), scoop = track(9)
  let seed = 53
  function random() {
    seed = Math.imul(seed, 16807) >>> 0
    return seed / 4294967296
  }
  // Two smoothing times leave a stream of mid-band noise under the pitched drops.
  let fast = 0, slow = 0
  for (let i = 0; i < bed.length; i++) {
    const white = random() * 2 - 1
    fast += .31 * (white - fast)
    slow += .062 * (white - slow)
    const t = i / sampleRate
    bed[i] = (fast - slow) * (.215 + .006 * sin(t * PI / 3))
    if (t < .6) {
      jump[i] = (white - slow) * .051 * exp(-8 * t)
      scoop[i + touchTime * sampleRate] = (fast - slow) * .13 * exp(-5 * t)
    }
  }
  for (let i = 0; i < 110; i++) {
    tone(bed, random() * 12, 350 + random() * 910, .009, .038, 1300)
  }
  const pattern = [50, 57, 66, 69, 47, 54, 62, 66, 43, 50, 59, 64, 45, 52, 62, 64]
  pattern.forEach((note, i) => key(bed, i * .75, note, i % 4 ? .042 : .045))
  tone(ticks, 0, 784, .024, .039)
  tone(ticks, .135, 988, .018, .053)
  for (let i = 0; i < 16; i++) {
    tone(jump, .012 * i, 690 + random() * 1400, .014, .025, 3100)
    tone(scoop, touchTime + .003 * i * i, 520 + random() * 780, .026, .042, 2300)
  }
  for (const note of [50, 57, 64, 66, 73]) key(jump, 0, note, .039)
  tone(jump, .52, 143, .056, .055, -135)
  for (const [at, note] of [[0, 59], [.03, 66], [.08, 74], [.87, 73], [1.55, 69], [2.24, 66], [3.72, 62], [3.76, 69]]) {
    key(scoop, at, note, .049)
  }
  for (const [ratio, level, decay] of [[1, .022, .53], [1.003, .014, .4], [2.68, .009, .24], [4.54, .006, .075]]) {
    tone(scoop, 2.58, 1318 * ratio, level, decay)
  }
  for (const accent of [jump, scoop]) {
    for (let i = 0; i < accent.length; i++) accent[i] *= .68
  }
  return { bed, ticks, jump, scoop }
}

export function openScore(pcm: ReturnType<typeof renderScore>, muted: boolean) {
  const ctx = new AudioContext({ latencyHint: 'interactive' })
  const output = ctx.createGain()
  output.gain.value = muted ? 0 : 1
  output.connect(ctx.destination)
  const scene = ctx.createGain()
  scene.connect(output)
  const active = new Set<AudioBufferSourceNode>()
  function play(data: Float32Array, at: number) {
    const node = ctx.createBufferSource()
    const buffer = ctx.createBuffer(1, data.length, sampleRate)
    buffer.getChannelData(0).set(data)
    node.buffer = buffer
    node.loop = data === pcm.bed
    node.connect(scene)
    active.add(node)
    node.onended = () => { active.delete(node); node.disconnect() }
    node.start(at)
  }
  return {
    ctx,
    mute: (muted: boolean) => output.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, .012),
    start(at: number, replay = false) {
      if (replay) {
        scene.gain.setValueAtTime(1, at - fadeTime)
        scene.gain.linearRampToValueAtTime(0, at)
        scene.gain.linearRampToValueAtTime(1, at + fadeTime)
      }
      for (const voice of active) voice.stop(at)
      play(pcm.bed, at)
      play(pcm.ticks, at + driftTime - .95)
    },
    jump: (at: number) => play(pcm.jump, at),
    scoop: (at: number) => play(pcm.scoop, at),
  }
}
