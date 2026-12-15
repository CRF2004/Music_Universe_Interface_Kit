import { renderAfternoonSound } from './afternoonSoundDesign';
import type { AfternoonSound } from './afternoonSoundEvents';

interface Voice { source:AudioBufferSourceNode;gain:GainNode;stopping:boolean }
/** Uses the world's existing context. Never creates its own audio device. */
export class AfternoonSoundEngine {
  private master:GainNode;
  private buffers=new Map<AfternoonSound,AudioBuffer>();
  private voices=new Set<Voice>();
  private loops=new Map<'water'|'rope',{voice:Voice;level:number}>();
  constructor(private context:BaseAudioContext){this.master=context.createGain();this.master.gain.value=0;this.master.connect(context.destination);}
  setVolume(volume:number){this.master.gain.setTargetAtTime(Math.max(0,Math.min(1,volume)),this.context.currentTime,.012);}
  private dialNoise?:AudioBuffer;
  tuneRadio(error:number){
    if(!error || this.voices.size>=3)return;
    if(!this.dialNoise){
      const rate=this.context.sampleRate;
      this.dialNoise=this.context.createBuffer(1,Math.ceil(rate*.095),rate);
      const samples=this.dialNoise.getChannelData(0);
      let seed=734,low=0;
      for(let i=0;i<samples.length;i++){
        seed=seed*16807%2147483647;
        low=.84*low+.16*(seed/1073741824-1);
        samples[i]=low*Math.sin(Math.PI*i/samples.length)**2;
      }
    }
    const voice=this.attach(this.dialNoise,false);
    voice.gain.gain.value=.09*Math.min(1,error/4);
    voice.source.start();
  }
  private voice(kind:AfternoonSound,loop:boolean):Voice{
    let buffer=this.buffers.get(kind);
    if(!buffer){const samples=renderAfternoonSound(kind,this.context.sampleRate);buffer=this.context.createBuffer(1,samples.length,this.context.sampleRate);buffer.getChannelData(0).set(samples);this.buffers.set(kind,buffer);}
    return this.attach(buffer,loop);
  }
  private attach(buffer:AudioBuffer,loop:boolean):Voice{
    const source=this.context.createBufferSource(),gain=this.context.createGain();
    source.buffer=buffer;source.loop=loop;source.connect(gain);gain.connect(this.master);
    const voice={source,gain,stopping:false};this.voices.add(voice);
    source.onended=()=>{source.disconnect();gain.disconnect();this.voices.delete(voice);};
    return voice;
  }
  play(kind:'bell'|'paper'){
    if(this.voices.size>=6)return false;
    const v=this.voice(kind,false);v.source.start();return true;
  }
  continuous(kind:'water'|'rope',level:number){
    const old=this.loops.get(kind);
    if(level<=0){if(old){this.stop(old.voice);this.loops.delete(kind);}return;}
    if(old?.level===level)return;
    if(old){old.level=level;old.voice.gain.gain.setTargetAtTime(level,this.context.currentTime,.035);return;}
    if(this.voices.size>=6)return;
    const voice=this.voice(kind,true);voice.gain.gain.value=0;
    voice.gain.gain.setTargetAtTime(level,this.context.currentTime,.035);voice.source.start();
    this.loops.set(kind,{voice,level});
  }
  private stop(voice:Voice){
    if(voice.stopping)return;voice.stopping=true;
    const now=this.context.currentTime;voice.gain.gain.cancelScheduledValues(now);
    voice.gain.gain.setTargetAtTime(0,now,.008);voice.source.stop(now+.04);
  }
  silence(){for(const voice of this.voices)this.stop(voice);this.loops.clear();}
  get activeVoices(){return [...this.voices].filter(v=>!v.stopping).length;}
  dispose(){this.silence();this.master.disconnect();this.buffers.clear();}
}
