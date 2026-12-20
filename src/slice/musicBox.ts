// The recorded attacks (C C G A E B D D) in equal temperament.
export const motif = [84,84,79,81,88,83,86,86]
export const pitch = (midi:number) => 440*2**((midi-69)/12)

export function pluck(ctx:AudioContext, at:number, hz:number, level:number, length:number,
  attack=.005, destination:AudioNode=ctx.destination) {
  const source=ctx.createOscillator(), envelope=ctx.createGain()
  source.frequency.setValueAtTime(hz,at)
  envelope.gain.setValueAtTime(0,at)
  envelope.gain.linearRampToValueAtTime(level,at+attack)
  envelope.gain.exponentialRampToValueAtTime(.00001,at+length)
  source.connect(envelope).connect(destination)
  source.onended=()=>{source.disconnect(); envelope.disconnect()}
  source.start(at)
  source.stop(at+length)
}

export function whisper(ctx:AudioContext) {
  let last=''
  return (line:string)=>{
    if(last===line)return
    last=line
    if(!line)return
    const length=line.replace(/[，。！、？… ·]/g,'').length
    const notes=length>13?[72,76,79,74,72]:length>7?[72,76,79,76]:[76,79,72]
    const start=ctx.currentTime
    notes.forEach((note,i)=>{
      const at=start+i*Math.min(.21,.082+length*.005)
      const level=.009+.003*Math.sin(Math.PI*i/(notes.length-1))
      pluck(ctx,at,pitch(note),level,.28,.018)
      pluck(ctx,at,pitch(note+12),level*.21,.17,.012)
    })
  }
}

// Look ahead a beat on the audio clock. Suspended contexts hold the next
// onset, long browser stalls skip expired notes without bursting on resume.
export function accompaniment(ctx:AudioContext, bus:AudioNode, slow:boolean) {
  const period=slow?1.94:1.38
  let next=ctx.currentTime,index=0
  return ()=>{
    const now=ctx.currentTime
    if(next<now-period)next=now
    while(next<=now+.5){
      const at=Math.max(next,now)
      const note=motif[index%motif.length]
      if(slow){
        pluck(ctx,at,pitch(note-12),.035,4.6,.013,bus)
        pluck(ctx,at,pitch(note),.008,2.75,.009,bus)
        pluck(ctx,at,pitch(note+12),.0022,.81,.007,bus)
      }
      const bass=[48,55,45,52][index%4]
      pluck(ctx,at,pitch(bass),.023,5.8,.068,bus)
      pluck(ctx,at+.08,pitch(bass+12),.009,4.3,.054,bus)
      next+=period
      index++
    }
  }
}
