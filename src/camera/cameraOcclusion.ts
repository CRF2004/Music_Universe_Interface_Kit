import { Mesh, Object3D } from 'three';

/** Prune excluded subtrees before expensive mesh/triangle intersection. */
export function collectCameraOccluders(root: Object3D, result: Mesh[] = []): Mesh[] {
  result.length = 0;
  const visit = (object: Object3D) => {
    if (!object.visible || object.userData.cameraOccluder === false || ['player','player-model','world-ground'].includes(object.name)) return;
    if (object instanceof Mesh) result.push(object);
    for (const child of object.children) visit(child);
  };
  visit(root);
  return result;
}
