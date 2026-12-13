import rawAnalysis from './childhoodAnalysis.json';
import type { MusicWorldProject } from './musicWorldProject';
import { assertMusicWorldProject } from './validateMusicWorldProject';
import type { NormalizedMusicTimelineCue } from '../music/musicTimeline';

export const CHILDHOOD_ASSET_ID = 'scott-buckley-childhood';
export const childhoodStoryMusicScenes = [
  { id: 'M1', label: '共同放船', trigger: '玩家实际放船或打开第一处水口', start: 0, end: 44 },
  { id: 'M2', label: '说出藏着的事', trigger: '背坡看清风筝与红尾带，小满准备坦白', start: 44, end: 88.2 },
  { id: 'M3', label: '一起处理风筝', trigger: 'D2 已确认，玩家开始和小满共同动作', start: 88.2, end: 124.5 },
  { id: 'M4', label: '认出家门', trigger: '归途中家屋再次进入视野，玩家继续朝家走', start: 124.5, end: 137.079 },
] as const;

// Playback can revisit an earlier phrase. Keep the linear analysis timeline
// independent so the sunset does not rewind with the reprise.
export const afternoonPlaybackScenes = [
  {id:'M0',label:'推开院门',start:1,end:22},
  {...childhoodStoryMusicScenes[0],start:22},
  childhoodStoryMusicScenes[1],childhoodStoryMusicScenes[2],
  {...childhoodStoryMusicScenes[3],start:108,end:127.5},
  {id:'M5',label:'交还钥匙',start:1,end:42},
] as const;

export const childhoodCueSeconds = {
  arrival: 0, constellations: 22, 'weather-front': 44, 'memory-tree': 64,
  'light-path': 88.2, 'departure-gate': 96, afterglow: 124.5,
} as const;

export function applyChildhoodScore(source: MusicWorldProject): MusicWorldProject {
  const project = structuredClone(source);
  project.track = {
    source: 'asset', assetId: CHILDHOOD_ASSET_ID, title: 'Childhood', artist: 'Scott Buckley',
    expectedDurationSeconds: rawAnalysis.durationSeconds,
    rights: {
      licenseRef: 'LicenseRef-Scott-Buckley-Library',
      attribution: "'Childhood' by Scott Buckley — CC BY 4.0. www.scottbuckley.com.au · https://creativecommons.org/licenses/by/4.0/ · https://www.scottbuckley.com.au/library/childhood/ · 已做音量归一化",
    },
    analysis: { version: 1, method: 'local-peak-rms-v1', durationSeconds: rawAnalysis.durationSeconds,
      peaks: [...rawAnalysis.peaks], rmsDb: [...rawAnalysis.rmsDb],
      sections: rawAnalysis.sections.map((section,i) => ({ ...section, label: ['开场','能量转折','衰减'][i] ?? section.label })),
    },
  };
  for (const [id, seconds] of Object.entries(childhoodCueSeconds)) {
    const cue = project.timeline.cues.find(cue => cue.id === id);
    if (!cue) throw new Error(`Childhood 编排缺少段落：${id}`);
    cue.position = seconds / rawAnalysis.durationSeconds;
  }
  project.timeline.cues.sort((a,b) => a.position - b.position);
  if (!project.assets.some(asset => asset.id === CHILDHOOD_ASSET_ID)) project.assets.push({ id: CHILDHOOD_ASSET_ID, type: 'audio', licenseRef: project.track.rights.licenseRef });
  assertMusicWorldProject(project);
  return project;
}

// Chapter buttons follow authored project cues, including later manual edits.
export function studyChapters(cues: NormalizedMusicTimelineCue[]) {
  return ([['arrival','晨光'],['memory-tree','回声'],['departure-gate','归途']] as const).flatMap(([id,label]) => {
    const cue = cues.find(cue => cue.id === id);
    return cue ? [{ id, label, position: cue.position }] : [];
  });
}
