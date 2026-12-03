import type { AfternoonSound } from './afternoonSoundEvents';

export const afternoonSoundDurations:Record<AfternoonSound,number>={bell:1.8,paper:.36,water:2,rope:1.4};
/** Original MIT procedural foley. Shared by live Web Audio and local auditions. */
export function renderAfternoonSound(kind:AfternoonSound,sampleRate:number):Float32Array {
  if(!Number.isFinite(sampleRate)||sampleRate<8000||sampleRate>192000)throw new Error('Unsupported sound sample rate');
  const duration=afternoonSoundDurations[kind],data=new Float32Array(Math.round(sampleRate*duration));
  let seed=kind==='paper'?103:kind==='water'?271:389,low=0;
  for(let i=0;i<data.length;i++){
    const t=i/sampleRate;
    seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;
    const noise=(seed>>>0)/2147483648-1;
    low+= (noise-low)*(kind==='water'?.07:.22);
    if(kind==='bell'){
      const attack=Math.min(1,t/.006),release=Math.min(1,(duration-t)/.12);
      data[i]=attack*release*(.095*Math.sin(t*Math.PI*2*920)*Math.exp(-t*3.6)+.029*Math.sin(t*Math.PI*2*2530)*Math.exp(-t*7)+.012*Math.sin(t*Math.PI*2*4930)*Math.exp(-t*13));
    }else if(kind==='paper'){
      const pulse=Math.exp(-(((t-.075)/.035)**2))+.7*Math.exp(-(((t-.21)/.06)**2));
      data[i]=.12*(noise-low)*pulse*Math.min(1,t/.01)*Math.min(1,(duration-t)/.025);
    }else if(kind==='water'){
      const bubble=.006*Math.sin(2*Math.PI*(230*t+8*Math.sin(2*Math.PI*t/duration)))*(1+Math.sin(2*Math.PI*t*4/duration))*.5;
      data[i]=.065*low+bubble;
    }else{
      const rub=.35+.65*Math.sin(Math.PI*t*7/duration)**8;
      data[i]=.04*(noise-low)*rub+.008*Math.sin(2*Math.PI*170*t)*Math.exp(-((t%.2)/.025));
    }
  }
  if(kind==='water'||kind==='rope'){
    // Blend the end into the beginning for a repeatable short, seamless loop.
    const overlap=Math.round(sampleRate*.04);
    for(let i=0;i<overlap;i++){
      const blend=i/(overlap-1);
      data[data.length-overlap+i]=data[data.length-overlap+i]*(1-blend)+data[0]*blend;
    }
    // Owner listening feedback: make water/spool feedback clearer (+5.1 dB)
    // while retaining the original light paper and single bell levels.
    for(let i=0;i<data.length;i++)data[i]*=1.8;
  }
  return data;
}
