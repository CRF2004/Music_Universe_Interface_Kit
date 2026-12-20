import { ease } from './flow'

import { evening } from './crossingSound'
import { accompaniment, pitch, pluck, whisper } from './musicBox'

export const latch=1.72
export const goodbye=3.8
export const dissolve=10.8
export const echo=14.1
export const codaLength=19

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
    wave: ease((music-2.41)/.58),
    close: ease((music+.03)/2.29),
    push: reduced ? 0 : ease((music-8.9)/1.9),
    shell: .026*wind + .14*kick(5.1),
    tongue: .035*wind - .19*kick(8.3),
    paper: .16 + .12*wind + .28*kick(6.3),
    boat: ease((music-dissolve-.8)/.84),
    chime: ease((music-echo+.08)/.94),
  }
}

function strike(ctx:AudioContext,at:number,level:number) {
  for(const [note,volume,length] of [[88,.06,3.6],[95,.023,2.8],[100,.013,1.6],[107,.004,.74]]){
    pluck(ctx,at,pitch(note),volume*level,length,.004)
  }
}

export function finaleSound(ctx:AudioContext) {
  let seated=Infinity,rung=Infinity
  const {bus,bed}=evening(ctx)
  const score=accompaniment(ctx,bus,true)
  const speak=whisper(ctx)
  const now=ctx.currentTime
  bed.setValueAtTime(0,now)
  bed.linearRampToValueAtTime(.84,now+1.45)
  // A narrow cricket trill breathes in and out of the stream.
  const trill=ctx.createOscillator(), breath=ctx.createOscillator(), carrier=ctx.createOscillator()
  const pulse=ctx.createGain(), swell=ctx.createGain(), level=ctx.createGain()
  trill.frequency.value=23
  breath.frequency.value=.37
  carrier.frequency.value=pitch(110)
  pulse.gain.value=swell.gain.value=0
  level.gain.value=.0023
  trill.connect(pulse.gain)
  breath.connect(swell.gain)
  carrier.connect(pulse).connect(swell).connect(level).connect(bus)
  for(const source of [trill,breath,carrier])source.start()
  return {
    ctx,speak,
    hang() {
      seated=ctx.currentTime+latch
      pluck(ctx,seated,pitch(76),.038,.46)
    },
    ring() {
      rung=Math.max(seated+.35,ctx.currentTime)
      strike(ctx,rung,1)
      strike(ctx,rung+echo,.52)
      bed.setValueAtTime(.84,rung+codaLength-3)
      bed.linearRampToValueAtTime(0,rung+codaLength)
    },
    sample() {
      const time=ctx.currentTime
      if(ctx.state==='running')score()
      return {time,sinceLatch:time-seated,music:time-rung,ended:time-rung>=codaLength}
    },
  }
}
