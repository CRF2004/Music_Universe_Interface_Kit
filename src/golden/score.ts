import { dropTime, fadeTime, landingTime, launchTime, touchTime } from './timeline'

const chimeHz = 440 * 2 ** ((88 - 69) / 12)
export const cutoff = (height: number) => 420 * (18000 / 420) ** height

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
  const stream = track(24), wind = track(6)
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
    stream[i] = (fast - slow) * (.215 + .006 * sin(t * PI / 3))
    if (i < wind.length) wind[i] = slow * (.027 + .009 * sin(t * PI / 3))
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
    tone(stream, random() * 24, 350 + random() * 910, .009, .038, 1300)
  }
  const pattern = [50, 57, 66, 69, 47, 54, 62, 66, 43, 50, 59, 64, 45, 52, 62, 64]
  pattern.forEach((note, i) => key(bed, i * .75, note, i % 4 ? .042 : .045))
  const reply = [43, 50, 62, 69, 45, 52, 64, 73, 47, 54, 62, 71, 50, 57, 66, 69]
  reply.forEach((note, i) => key(bed, 12 + i * .75, note, .042))
  // The first music-box note doubles the struck glass two octaves below.
  for (const [i, interval] of [0, 7, 12, 9, 2, 0, 5, 9, 7, 2].entries()) {
    const hz = chimeHz / 4 * 2 ** (interval / 12)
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
  for (const [at, hz, volume] of [[0, chimeHz, 1], [.53, 1760, .55], [1.56, chimeHz, .31]]) {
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
  tone(jump, landingTime, 143, .056, .055, -135)
  key(jump, landingTime, 81, .073)
  for (const [i, midi] of [86, 88, 93].entries()) {
    tone(scoop, dropTime + i * .063, 440 * 2 ** ((midi - 69) / 12), .054 / (1 + i), .17)
  }
  for (const [at, note] of [[0, 59], [.03, 66], [.08, 74], [.87, 73], [1.55, 69], [2.24, 66], [3.72, 62], [3.76, 69]]) {
    key(scoop, at, note, .049)
  }
  for (const [ratio, level, decay] of [[1, .022, .53], [1.003, .014, .4], [2.68, .009, .24], [4.54, .006, .075]]) {
    tone(scoop, 2.58, 1318 * ratio, level, decay)
  }
  for (const accent of [jump, scoop]) {
    for (let i = 0; i < accent.length; i++) accent[i] *= .54
  }
  return { bed, stream, wind, night, latch, hang, ring, ticks, jump, scoop }
}

export function openScore(pcm: ReturnType<typeof renderScore>, muted: boolean, recording?: AudioBuffer) {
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
    node.loop = data === pcm.bed || data === pcm.night || data === pcm.stream || data === pcm.wind
    node.connect(bus)
    active.add(node)
    node.onended = () => { active.delete(node); node.disconnect() }
    // The demo Ogg has ~900 ms of room tone before its first attack.
    node.start(at, data === pcm.bed && recording ? .9 : 0)
    return node
  }
  const piano = ctx.createGain()
  const celesta = ctx.createGain()
  const water = ctx.createGain()
  const filter = ctx.createBiquadFilter()
  filter.type = 'lowpass'
  filter.Q.value = -3
  const analyser = ctx.createAnalyser()
  analyser.fftSize = 2048
  const samples = new Float32Array(analyser.fftSize)
  const music = ctx.createGain()
  music.gain.value = recording ? .66 : 1
  if (recording) buffers.set(pcm.bed, recording)
  music.connect(filter).connect(piano)
  piano.connect(analyser)
  celesta.connect(analyser)
  analyser.connect(scene)
  water.connect(scene)
  let day: AudioBufferSourceNode, creek: AudioBufferSourceNode
  let height = -1, level = 0, last = 0
  const openWater = recording ? .78 : 1
  play(pcm.wind, ctx.currentTime, analyser)
  return {
    ctx,
    mute: (muted: boolean) => output.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, .012),
    energy() {
      const now = ctx.currentTime
      analyser.getFloatTimeDomainData(samples)
      let sum = 0
      for (const value of samples) sum += value * value
      const target = Math.min(1, Math.sqrt(sum / samples.length) * 12)
      level += (target - level) * (1 - exp(-(now - last) / (target > level ? .075 : .42)))
      last = now
      return level
    },
    gate(open: number) {
      if (height === open) return
      height = open
      const at = ctx.currentTime
      filter.frequency.setTargetAtTime(cutoff(open), at, open === 1 ? .008 : .035)
      water.gain.setTargetAtTime(.08 + (openWater - .08) * open, at, .055)
    },
    start(at: number, replay: boolean, closed: boolean) {
      const fade = replay ? fadeTime : .025
      scene.gain.setValueAtTime(replay ? 1 : 0, Math.max(0, at - fade))
      scene.gain.linearRampToValueAtTime(0, at)
      scene.gain.linearRampToValueAtTime(1, at + fade)
      for (const voice of active) voice.stop(at)
      height = closed ? 0 : 1
      filter.frequency.setValueAtTime(cutoff(1), at)
      if (closed) filter.frequency.exponentialRampToValueAtTime(cutoff(0), at + (replay ? fadeTime : .48))
      water.gain.setValueAtTime(closed ? .08 : openWater, at)
      piano.gain.setValueAtTime(1, at)
      day = play(pcm.bed, at, music)
      creek = play(pcm.stream, at, water)
    },
    cue(name: 'latch' | 'hang' | 'ring' | 'jump' | 'scoop' | 'ticks', at: number) {
      play(pcm[name], at, name === 'ticks' || name === 'latch' ? scene : analyser)
      if (name !== 'ring') return
      water.gain.setTargetAtTime(0, at, .35)
      const length = 2
      piano.gain.setValueAtTime(1, at)
      celesta.gain.setValueAtTime(0, at)
      for (let i = 1; i <= 24; i++) {
        const end = at + length * i / 24
        piano.gain.linearRampToValueAtTime(Math.cos(PI * i / 48), end)
        celesta.gain.linearRampToValueAtTime(Math.sin(PI * i / 48), end)
      }
      day.stop(at + length)
      creek.stop(at + length)
      play(pcm.night, at, celesta)
    },
  }
}
