import { childhoodStoryMusicScenes } from '../project/childhoodScore';
import analysis from '../project/childhoodAnalysis.json';

// The story can request the next chapter before the outgoing phrase ends.
// Follow the media clock through that release, including pauses and seeks.
export function afternoonLightCue(seconds: number) {
  const index = childhoodStoryMusicScenes.findIndex(scene => seconds < scene.end);
  if (index < 0) return childhoodStoryMusicScenes.length;
  const { start, end } = childhoodStoryMusicScenes[index];
  const t = Math.max(0, (seconds - start) / (end - start));
  return index + t * t * (3 - 2 * t);
}

// Average neighbouring half-second RMS windows, then interpolate for
// frame-rate-independent motion. Only the size of the paper halo responds.
const envelope = analysis.rmsDb.map((_, i, values) => {
  const samples = values.slice(Math.max(0, i-2), i+3);
  const db = samples.reduce((a,b) => a+b, 0) / samples.length;
  return Math.min(1, Math.max(0, (db+36)/22));
});

export function afternoonHalo(seconds: number) {
  const position = Math.min(envelope.length-1, Math.max(0, seconds*2));
  const i = Math.floor(position);
  return envelope[i] + (envelope[Math.ceil(position)]-envelope[i])*(position-i);
}
