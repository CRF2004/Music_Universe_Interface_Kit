import { fadeTime, launchTime, touchTime } from './timeline'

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
  const bed = track(24), night = track(24), latch = track(6), hang = track(7), ring = track(8), ticks = track(.6), jump = track(7), scoop = track(9)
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
    night[i] = (fast - slow) * .185 + .006 * sin(t * tau * 3480 + sin(t * tau * 28)) *
      (.5 + .5 * sin(t * tau * 4)) * (.6 + .4 * sin(t * PI / 3))
    if (t < 4) latch[i] = (white - slow) * .043 * sin(PI * t / 4)
    if (t < 2) hang[i] = (white - fast) * .016 * sin(t * 13) ** 2 * sin(PI * t / 2)
    if (t < .6) {
      jump[i] = (white - slow) * .051 * exp(-8 * t)
      scoop[i + touchTime * sampleRate] = (fast - slow) * .13 * exp(-5 * t)
    }
  }
  for (let i = 0; i < 110; i++) {
    tone(bed, random() * 24, 350 + random() * 910, .009, .038, 1300)
  }
  const pattern = [50, 57, 66, 69, 47, 54, 62, 66, 43, 50, 59, 64, 45, 52, 62, 64]
  pattern.forEach((note, i) => key(bed, i * .75, note, i % 4 ? .042 : .045))
  const reply = [43, 50, 62, 69, 45, 52, 64, 73, 47, 54, 62, 71, 50, 57, 66, 69]
  reply.forEach((note, i) => key(bed, 12 + i * .75, note, .042))
  for (const [i, midi] of [74, 81, 78, 76, 71, 74, 69, 73, 74, 76].entries()) {
    const hz = 440 * 2 ** ((midi - 69) / 12)
    tone(night, 2.4 * i, hz, .043, 1.2)
    tone(night, 2.4 * i, hz * 2.01, .013, .55)
    tone(night, 2.4 * i, hz * 5.21, .006, .11)
    tone(night, 2.4 * i, hz / 4, .024, 1.6)
  }
  for (const [at, hz] of [[0, 410], [.08, 226]]) {
    tone(latch, at, hz, .075, .035, -480)
    tone(latch, at, hz * 2.7, .043, .018)
  }
  tone(latch, launchTime, 575, .048, .08, 900)
  for (const [i, note] of [64, 69, 73, 76, 81].entries()) key(hang, i * 1.38, note, .036)
  for (const [at, hz, volume] of [[0, 1318, 1], [.53, 1760, .55], [1.56, 1318, .31]]) {
    for (const [ratio, amplitude, decay] of [[1, .056, 1.13], [1.002, .024, .8], [2.69, .015, .41], [4.12, .01, .14]]) {
      tone(ring, at, hz * ratio, volume * amplitude, decay)
    }
  }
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
    for (let i = 0; i < accent.length; i++) accent[i] *= .54
  }
  return { bed, night, latch, hang, ring, ticks, jump, scoop }
}

export function openScore(pcm: ReturnType<typeof renderScore>, muted: boolean) {
  const ctx = new AudioContext({ latencyHint: 'interactive' })
  const output = ctx.createGain()
  output.gain.value = muted ? 0 : 1
  output.connect(ctx.destination)
  const scene = ctx.createGain()
  scene.connect(output)
  const active = new Set<AudioBufferSourceNode>()
  const buffers = new Map<Float32Array, AudioBuffer>()
  function play(data: Float32Array, at: number, bus: AudioNode = scene) {
    const node = ctx.createBufferSource()
    let buffer = buffers.get(data)
    if (!buffer) {
      buffer = ctx.createBuffer(1, data.length, sampleRate)
      buffer.getChannelData(0).set(data)
      buffers.set(data, buffer)
    }
    node.buffer = buffer
    node.loop = data === pcm.bed || data === pcm.night
    node.connect(bus)
    active.add(node)
    node.onended = () => { active.delete(node); node.disconnect() }
    node.start(at)
    return node
  }
  const piano = ctx.createGain()
  const celesta = ctx.createGain()
  piano.connect(scene)
  celesta.connect(scene)
  let day: AudioBufferSourceNode
  return {
    ctx,
    mute: (muted: boolean) => output.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, .012),
    start(at: number, replay = false) {
      const fade = replay ? fadeTime : .1
      scene.gain.setValueAtTime(replay ? 1 : 0, Math.max(0, at - fade))
      scene.gain.linearRampToValueAtTime(0, at)
      scene.gain.linearRampToValueAtTime(1, at + fade)
      for (const voice of active) voice.stop(at)
      piano.gain.setValueAtTime(1, at)
      day = play(pcm.bed, at, piano)
    },
    cue(name: Exclude<keyof typeof pcm, 'bed' | 'night'>, at: number) {
      play(pcm[name], at)
      if (name !== 'ring') return
      const length = 2
      piano.gain.setValueAtTime(1, at)
      celesta.gain.setValueAtTime(0, at)
      for (let i = 1; i <= 24; i++) {
        const end = at + length * i / 24
        piano.gain.linearRampToValueAtTime(Math.cos(PI * i / 48), end)
        celesta.gain.linearRampToValueAtTime(Math.sin(PI * i / 48), end)
      }
      day.stop(at + length)
      play(pcm.night, at, celesta)
    },
  }
}
