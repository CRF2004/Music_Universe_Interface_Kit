import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { InteractionDispatcher } from '../interaction/InteractionDispatcher';
import { getInteractionVisualProfile } from '../interaction/visualProfiles';
import { useMusicRuntimeStore } from '../music/runtime/useMusicRuntimeStore';
import { useInteractionStore } from '../state/useInteractionStore';
import { useWorldStore } from '../state/useWorldStore';
import { useProjectStore } from '../state/useProjectStore';
import { planetRadius } from '../world/planetSurface';
import { afternoonContactSnapshot } from '../world/afternoonContactSnapshot';
import { useAfternoonStoryStore } from '../state/useAfternoonStoryStore';
import { afternoonStoryCard,afternoonStoryPresentation } from '../project/afternoonStory';
import { useAudioPlayerStore,getStoryMusicOutputGain } from '../music/player/useAudioPlayerStore';

function afternoonNarrativeSnapshot(){
  const state=useAfternoonStoryStore.getState(),audio=useAudioPlayerStore.getState();
  return {...state.story,dialogueOpen:state.dialogueOpen,inReach:state.inReach,card:afternoonStoryCard(state.story),presentation:afternoonStoryPresentation(state.story),audio:{time:audio.currentTime,playing:audio.playing,gain:getStoryMusicOutputGain()}};
}

interface WorldInspectionSnapshot {
  afternoonNarrative:ReturnType<typeof afternoonNarrativeSnapshot>;
  planetRadius: number | null;
  editor: {
    mode: 'panel' | 'drag' | null;
    undoCount: number;
    redoCount: number;
    dragging: boolean;
    preview: [number, number] | null;
    handles: Array<{ x: number; y: number }>;
    archiveVisualPosition: number[] | null;
    archiveColliderPosition: number[] | null;
  };
  worldId: string | null;
  playerPosition: [number, number, number] | null;
  currentObjectiveId: string | null;
  nearestInteractionId: string | null;
  flags: Readonly<Record<string, unknown>>;
  environment: {
    skyColor: string | null;
    fogDensity: number;
    bloomIntensity: number;
    rainIntensity: number;
    stars: number;
    rendered: {
      skyColor: string | null;
      fogDensity: number;
      bloomIntensity: number;
      rainIntensity: number;
      stars: number;
    };
  };
  visuals: {
    afternoonCompanion: { position: number[]; creekExitRemaining: number } | null;
    afternoonContacts: ReturnType<typeof afternoonContactSnapshot>;
    afternoonDeparture: { mapHolders: string[]; wheelHolders: string[]; wheelBearing: number | null; wheelRotor: number | null; chalkCount:number; mapPosition:number[]|null;mapScale:number[]|null };
    afternoonCreek: { wheelAngle: number; bridgeAngle: number; weightY: number; floatY: number; flowing: boolean; firstRippleZ: number | null } | null;
    listenerGuide: {
      mounted: boolean;
      facingYaw: number;
      responseIntensity: number;
    } | null;
    memoryRecovery: { visible: boolean; fragmentCount: number; firstMatrix: number[] } | null;
    archiveAwakening: number;
    archiveFacadeAwakening: number;
    memoryTree: RevealVisualSnapshot | null;
    departureGateCharge: RevealVisualSnapshot | null;
    departureGate: RevealVisualSnapshot | null;
    departureGateAfterglow: RevealVisualSnapshot | null;
  };
  interactions: Array<{
    id: string;
    label: string;
    position: [number, number, number];
    radius: number;
    assetId: string | null;
    loadedAssetUrl: string | null;
    collider: ReturnType<typeof getInteractionVisualProfile>['collider'];
  }>;
}

interface RevealVisualSnapshot {
  mounted: boolean;
  scale: number;
  position: [number, number, number];
}

function loadedAssetUrl(scene: THREE.Scene, id: string): string | null {
  const url: unknown = scene.getObjectByName(`${id}-visual`)?.getObjectByName('loaded-interaction-model')?.userData.assetUrl;
  return typeof url === 'string' ? url : null;
}

function revealSnapshot(
  scene: THREE.Scene,
  revealName: string,
  landmarkName: string,
): RevealVisualSnapshot | null {
  const reveal = scene.getObjectByName(revealName);
  const landmark = scene.getObjectByName(landmarkName);
  if (!reveal || !landmark) return null;
  const worldPosition = landmark.getWorldPosition(new THREE.Vector3());
  return reveal
    ? {
        mounted: true,
        scale: reveal.scale.x,
        position: [worldPosition.x, worldPosition.y, worldPosition.z],
      }
    : null;
}

interface WorldInspectionApi {
  snapshot: WorldInspectionSnapshot;
  getSnapshot: () => WorldInspectionSnapshot;
  triggerInteraction: (id: string) => boolean;
}

type InspectionWindow = Window & {
  __MUSIC_UNIVERSE_WORLD_E2E__?: WorldInspectionApi;
};

function currentObjectiveId(flags: Readonly<Record<string, unknown>>) {
  if (flags['journey.completed'] === true) return null;
  if (flags['journey.started'] !== true) return 'npc-guide';
  if (flags['memory.received'] !== true) return 'memory-archive';
  return 'departure-gate';
}

/**
 * Machine-readable world semantics for browser regression checks. This stays
 * inert unless `?e2e=1` is present and gives agents/tests a stable view of the
 * authored world without scraping pixels or traversing private Three objects.
 */
export default function WorldInspectionProbe() {
  const scene = useThree((state) => state.scene);
  const camera = useThree((state) => state.camera);
  const gl = useThree((state) => state.gl);
  const activeWorld = useWorldStore((state) => state.activeWorld);
  const flags = useInteractionStore((state) => state.interactionFlags);
  const nearestInteractionId = useInteractionStore(
    (state) => state.nearestInteractionId,
  );
  const environment = useMusicRuntimeStore((state) => state.environment);
  const enabled = useRef(
    typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).has('e2e'),
  );
  const lastUpdateAt = useRef(0);

  const createSnapshot = (): WorldInspectionSnapshot => {
    const worldState = useWorldStore.getState();
    const interactionState = useInteractionStore.getState();
    const runtimeEnvironment = useMusicRuntimeStore.getState().environment;
    const player = scene.getObjectByName('player');
    const currentFlags = interactionState.interactionFlags;
    return {
      afternoonNarrative:afternoonNarrativeSnapshot(),
      planetRadius: planetRadius(useProjectStore.getState().project.scene.environment.terrain),
      editor: (() => {
        const state = useProjectStore.getState();
        const handles: Array<{ x: number; y: number }> = [];
        const bounds = gl.domElement.getBoundingClientRect();
        scene.getObjectByName('archive-edit-handle')?.traverse((object) => {
          if (!(object instanceof THREE.Mesh) || object.visible || object.geometry.type !== 'CylinderGeometry') return;
          const point = object.getWorldPosition(new THREE.Vector3()).project(camera);
          handles.push({ x: bounds.left + (point.x + 1) * bounds.width / 2, y: bounds.top + (1 - point.y) * bounds.height / 2 });
        });
        return {
          mode: state.editorMode, undoCount: state.undoStack.length, redoCount: state.redoStack.length,
          dragging: state.draggingArchive, preview: state.archivePreview, handles,
          archiveVisualPosition: scene.getObjectByName('memory-archive-visual')?.getWorldPosition(new THREE.Vector3()).toArray() ?? null,
          archiveColliderPosition: scene.getObjectByName('memory-archive-collider')?.getWorldPosition(new THREE.Vector3()).toArray() ?? null,
        };
      })(),
      worldId: worldState.activeWorld?.id ?? null,
      playerPosition: player
        ? [player.position.x, player.position.y, player.position.z]
        : null,
      currentObjectiveId: currentObjectiveId(currentFlags),
      nearestInteractionId: interactionState.nearestInteractionId,
      flags: currentFlags,
      environment: {
        skyColor: runtimeEnvironment.skyColor ?? null,
        fogDensity: runtimeEnvironment.fogDensity ?? 0,
        bloomIntensity: runtimeEnvironment.bloomIntensity ?? 0,
        rainIntensity: runtimeEnvironment.rainIntensity ?? 0,
        stars: runtimeEnvironment.stars ?? 0,
        rendered: scene.userData.renderedEnvironment ?? {
          skyColor: null,
          fogDensity: 0,
          bloomIntensity: 0,
          rainIntensity: 0,
          stars: 0,
        },
      },
      visuals: {
        afternoonCompanion: (()=>{const child=scene.getObjectByName('afternoon-walking-companion');return child?{position:child.getWorldPosition(new THREE.Vector3()).toArray(),creekExitRemaining:Number(child.userData.creekExitRemaining??0)}:null;})(),
        afternoonContacts: afternoonContactSnapshot(scene,useAfternoonStoryStore.getState().story),
        afternoonDeparture: (() => {
          const names = ['afternoon-map-at-luggage','afternoon-map-on-clip','afternoon-map-held-by-player','afternoon-map-held-by-xiaoman','afternoon-map-stowed-by-player','afternoon-map-stowed-by-xiaoman','afternoon-map-on-drawing-table','afternoon-map-in-handoff'];
          const wheelNames = ['afternoon-windwheel-at-home','afternoon-windwheel-held-by-player','afternoon-windwheel-in-garden','afternoon-windwheel-stowed-by-player'];
          const wheel = scene.getObjectByName('afternoon-paper-windwheel');
          let chalkCount=0;scene.traverse(object=>{if(object.name==='afternoon-blue-chalk')chalkCount++;});
          const map=names.map(name=>scene.getObjectByName(name)).find(Boolean);
          return { mapHolders: names.filter(name=>scene.getObjectByName(name)), wheelHolders: wheelNames.filter(name=>scene.getObjectByName(name)), wheelBearing: wheel?.rotation.y ?? null, wheelRotor: wheel?.getObjectByName('wind-rotor')?.rotation.z ?? null,chalkCount,mapPosition:map?.getWorldPosition(new THREE.Vector3()).toArray()??null,mapScale:map?.getWorldScale(new THREE.Vector3()).toArray()??null };
        })(),
        afternoonCreek: (() => {
          const wheel = scene.getObjectByName('afternoon-waterwheel-rotor');
          const bridge = scene.getObjectByName('afternoon-return-bridge');
          const weight = scene.getObjectByName('afternoon-bridge-counterweight');
          const float = scene.getObjectByName('afternoon-outlet-float');
          const ripples = scene.getObjectByName('afternoon-flow-ripples');
          return wheel && bridge && weight && float && ripples ? {
            wheelAngle: wheel.rotation.x, bridgeAngle: bridge.rotation.x,
            weightY: weight.position.y, floatY: float.position.y, flowing: ripples.visible, firstRippleZ: ripples.children[0]?.position.z ?? null,
          } : null;
        })(),
        listenerGuide: (() => {
          const character = scene.getObjectByName('listener-guide-character');
          const identity = scene.getObjectByName('listener-guide-identity');
          return character && identity
            ? {
                mounted: true,
                facingYaw: character.rotation.y,
                responseIntensity: Number(identity.userData.responseIntensity ?? 0),
              }
            : null;
        })(),
        memoryRecovery: (() => {
          const feedback = scene.getObjectByName('memory-recovery-feedback');
          const fragments = scene.getObjectByName('memory-recovery-fragments');
          return feedback && fragments instanceof THREE.InstancedMesh ? {
            visible: feedback.visible,
            fragmentCount: fragments.count,
            firstMatrix: Array.from(fragments.instanceMatrix.array.slice(0, 16)),
          } : null;
        })(),
        archiveAwakening:
          scene.getObjectByName('archive-building-body')?.userData.awakeningProgress ?? 0,
        archiveFacadeAwakening:
          scene.getObjectByName('archive-facade-detail')?.userData.awakeningProgress ?? 0,
        memoryTree: revealSnapshot(scene, 'memory-tree-reveal', 'memory-tree-landmark'),
        departureGateCharge: revealSnapshot(
          scene,
          'departure-gate-charge-reveal',
          'departure-gate-landmark',
        ),
        departureGate: revealSnapshot(scene, 'departure-gate-reveal', 'departure-gate-landmark'),
        departureGateAfterglow: revealSnapshot(
          scene,
          'departure-gate-afterglow-reveal',
          'departure-gate-landmark',
        ),
      },
      interactions:
        worldState.activeWorld?.interactions.map((interaction) => ({
          id: interaction.id,
          label: interaction.label,
          position: interaction.position,
          radius: interaction.radius ?? 3,
          assetId: getInteractionVisualProfile(interaction.visual.type, interaction.visual.assetId).assetId ?? null,
          loadedAssetUrl: loadedAssetUrl(scene, interaction.id),
          collider: getInteractionVisualProfile(interaction.visual.type, interaction.visual.assetId).collider,
        })) ?? [],
    };
  };

  useFrame(() => {
    if (!enabled.current || performance.now() - lastUpdateAt.current < 100) return;
    lastUpdateAt.current = performance.now();
    const snapshot = createSnapshot();
    (window as InspectionWindow).__MUSIC_UNIVERSE_WORLD_E2E__ = {
      snapshot,
      getSnapshot: createSnapshot,
      triggerInteraction: (id) =>
        InteractionDispatcher.executeInteraction(id, 'proximity'),
    };
  });

  useEffect(
    () => () => {
      if (enabled.current) {
        delete (window as InspectionWindow).__MUSIC_UNIVERSE_WORLD_E2E__;
      }
    },
    [],
  );

  return null;
}
