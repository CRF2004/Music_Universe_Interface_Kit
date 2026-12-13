import AfternoonAsset from './AfternoonAsset';
import { useAfternoonStoryStore } from '../state/useAfternoonStoryStore';
import AfternoonStrokeLines from './AfternoonStrokeLines';
import { afternoonWindowDrawing } from '../project/afternoonDrawing';
import { mapDrawingProgress } from '../project/afternoonMapReturn';

export default function AfternoonHeldMap() {
  const { facts, hands } = useAfternoonStoryStore(s=>s.story);
  const drawing = hands.kind === 'map' && facts.promiseChoice === 'cityMap';
  const window = facts.promise === 'cityMap' || drawing;
  return <group name="afternoon-owned-map">
    <AfternoonAsset id="afternoon-map" fallback={null} />
    {window && <group name="afternoon-map-window"><AfternoonStrokeLines name="afternoon-map-window-strokes" strokes={afternoonWindowDrawing(drawing?mapDrawingProgress(hands.progress):1).strokes} color="#7095a4" lineWidth={1.8} /></group>}
  </group>;
}
