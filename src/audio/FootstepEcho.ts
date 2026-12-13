/** A short filtered double reflection. No feedback loop or new audio asset. */
export class FootstepEcho {
  private sources: MediaElementAudioSourceNode[];
  private graph: { filter: BiquadFilterNode; delays: DelayNode[]; gains: GainNode[] } | null = null;
  constructor(private context: AudioContext, elements: HTMLAudioElement[]) {
    this.sources = elements.map(element => {
      const source = context.createMediaElementSource(element);
      source.connect(context.destination);
      return source;
    });
  }
  reflect(level: number) {
    if (level <= 0) { this.clear(); return; }
    if (!this.graph) {
      const filter = this.context.createBiquadFilter();
      filter.type = 'lowpass'; filter.frequency.value = 1400;
      const delays = [.19, .36].map(time => { const node = this.context.createDelay(.5); node.delayTime.value = time; return node; });
      const gains = delays.map((delay, i) => {
        const gain = this.context.createGain();
        filter.connect(delay); delay.connect(gain); gain.connect(this.context.destination);
        gain.gain.value = level * (i ? .09 : .24);
        return gain;
      });
      this.sources.forEach(source => source.connect(filter));
      this.graph = { filter, delays, gains };
    }
    this.graph.gains.forEach((gain, i) => { gain.gain.value = level * (i ? .09 : .24); });
  }
  clear() {
    const graph = this.graph;
    if (!graph) return;
    graph.gains.forEach(gain => { gain.gain.value = 0; gain.disconnect(); });
    graph.delays.forEach(delay => delay.disconnect());
    this.sources.forEach(source => source.disconnect(graph.filter));
    graph.filter.disconnect();
    this.graph = null;
  }
  dispose() { this.clear(); this.sources.forEach(source => source.disconnect()); }
}
