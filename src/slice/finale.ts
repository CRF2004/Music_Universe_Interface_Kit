import { ease } from './flow'

// Seconds in the production piano recording. Leave a little air for the hammer.
export const coda = 186.11
export const latch = .54
export const dissolve = 6.9
export const echo = 10.1

export function finalePose(elapsed: number, sinceLatch: number, music: number, reduced: boolean) {
  const t = reduced ? 0 : elapsed
  const pulse = (age: number, rate: number, damping: number) =>
    reduced || age < 0 ? 0 : Math.sin(rate*age)*Math.exp(-age*damping)
  const kick = (rate: number) => .4*pulse(sinceLatch, rate, 2.7)
    + pulse(music, rate, .94) + .55*pulse(music-echo, rate, 1.3)
  const wind = Math.sin(t*2) + .42*Math.sin(t*3.7)
  return {
    desk: music >= dissolve,
    veil: 1-ease(Math.abs(music-dissolve)/1.28),
    raise: ease(1+sinceLatch/latch),
    wave: ease((music-.12)/.46),
    close: ease((music+.03)/1.88),
    push: reduced ? 0 : ease((music-4.9)/2),
    shell: .026*wind + .14*kick(5.1),
    tongue: .035*wind - .19*kick(8.3),
    paper: .16 + .12*wind + .28*kick(6.3),
    boat: ease((music-7.7)/.84),
    chime: ease((music-echo+.08)/.94),
  }
}

function strike(ctx: AudioContext, at: number, gain: number, hook=false) {
  // Slightly split glass modes give a slow shimmer as the overtones die away.
  const modes = hook ? [[510,.07,.19],[1620,.036,.3]] :
    [[1318.5,.052,3.6],[1321,.027,2.8],[3088,.019,1.65],[5091,.01,.64]]
  for (const [hz, level, length] of modes) {
    const tone = ctx.createOscillator(), envelope = ctx.createGain()
    tone.frequency.value = hz
    envelope.gain.setValueAtTime(0,at)
    envelope.gain.linearRampToValueAtTime(gain*level,at+.004)
    envelope.gain.exponentialRampToValueAtTime(.00001,at+length)
    tone.connect(envelope).connect(ctx.destination)
    tone.start(at)
    tone.stop(at+length)
  }
}

export function finaleSound(ctx: AudioContext, buffer: AudioBuffer) {
  let seated = Infinity, rung = Infinity
  return {
    ctx,
    hang() {
      seated = ctx.currentTime + latch
      strike(ctx,seated,1,true)
    },
    ring() {
      rung = Math.max(seated+.23,ctx.currentTime+.022)
      const piano = ctx.createBufferSource(), volume = ctx.createGain()
      piano.buffer = buffer
      piano.connect(volume).connect(ctx.destination)
      volume.gain.setValueAtTime(0,rung)
      volume.gain.linearRampToValueAtTime(.55,rung+.014)
      piano.start(rung,coda)
      strike(ctx,rung,1)
      strike(ctx,rung+echo,.48)
    },
    sample() {
      const time = ctx.currentTime
      return { time, sinceLatch:time-seated, music:time-rung, ended:time-rung >= buffer.duration-coda }
    },
  }
}
