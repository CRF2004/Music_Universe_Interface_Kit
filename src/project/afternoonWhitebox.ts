import { Quaternion, Vector3 } from 'three';
import { createCoastalStudy } from './coastalStudy';
import { applyChildhoodScore } from './childhoodScore';
import { assertMusicWorldProject } from './validateMusicWorldProject';
import { AFTERNOON_TITLE } from './afternoonEntry';

// P1 authoring experiment: global anchors are independent of the local X/Z editor.
// Promote this format into the project schema only after the route is validated.
export const AFTERNOON_ID = 'childhood-afternoon-route-whitebox-v1';
export const AFTERNOON_RADIUS = 60;
export const afternoonStops = [
  { id: 'home', angle: 0, label: '家门 · 出发与归来', color: '#d58d75' },
  { id: 'bench', angle: 30, label: '长椅 · 纸风车', color: '#e5c783' },
  { id: 'wind', angle: 75, label: '花圃 · 等风来', color: '#c5cf8d' },
  { id: 'stream', angle: 140, label: '溪边 · 一起送纸船', color: '#8bc4ce' },
  { id: 'kite', angle: 210, label: '背坡 · 风筝与缎带', color: '#d6a8b7' },
  { id: 'ridge', angle: 285, label: '山脊 · 继续向前回家', color: '#a9b8d5' },
] as const;

export function afternoonFrame(degrees: number, lateral = 0, height = 0) {
  const angle = degrees * Math.PI / 180;
  const latitude = lateral / AFTERNOON_RADIUS;
  const quaternion = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -angle)
    .multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), -latitude));
  const position = new Vector3(0, AFTERNOON_RADIUS + height, 0).applyQuaternion(quaternion);
  position.y -= AFTERNOON_RADIUS;
  return { position, quaternion };
}

export function advanceAfternoonRoute(next: number, position: [number, number, number]): number {
  if (next >= afternoonStops.length) return next;
  // The final target is the original home. Starting at home cannot finish the loop.
  const target = afternoonFrame(next === afternoonStops.length - 1 ? 360 : afternoonStops[next + 1].angle).position;
  return target.distanceTo(new Vector3(...position)) < 6 ? next + 1 : next;
}

export function createAfternoonWhitebox() {
  const project = applyChildhoodScore(createCoastalStudy());
  project.id = AFTERNOON_ID;
  project.metadata.title = `${AFTERNOON_TITLE} · 整圈简模`;
  project.metadata.description = 'P1 路线排演：完整绕行与两名人物相遇，机关尚未接入。';
  project.scene.id = AFTERNOON_ID;
  project.scene.name = project.metadata.title;
  project.scene.spawn = [0, 0, 3];
  project.scene.objects = [];
  for (const id of ['home','creek','kite','kite-foldable','player','xiaoman','grandfather','paper-boat','paddle','spool','ribbon','map','bench','luggage','kite-tree','flower-bed','wind-wheel','meadow'].map(name => `afternoon-${name}`)) {
    if (!project.assets.some(asset => asset.id === id)) project.assets.push({ id, type: 'model', licenseRef: 'MIT' });
  }
  project.scene.environment.terrain = { type: 'sphere', size: [120, 120], curvature: 0 };
  project.timeline.cues = project.timeline.cues.map(cue => ({ ...cue,
    actions: cue.actions.filter(action => action.type === 'set-environment'),
  }));
  project.worldBible.premise = '沿着玩具小路绕过星球背面，再从另一侧回到有人等你的家。';
  assertMusicWorldProject(project);
  return project;
}

export function createAfternoonReleaseProject() {
  const project = createAfternoonWhitebox();
  project.metadata.title = AFTERNOON_TITLE;
  project.metadata.description = '交钥匙之前，沿着小路找到小满，把这个下午带回家。';
  project.scene.name = AFTERNOON_TITLE;
  return project;
}
