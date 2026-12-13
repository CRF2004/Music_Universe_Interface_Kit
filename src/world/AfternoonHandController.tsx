import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { blocksWorldInteractionKey } from '../interaction/interactionInput';
import { useAfternoonStoryStore } from '../state/useAfternoonStoryStore';
import { useWorldStore } from '../state/useWorldStore';
import { useAudioPlayerStore } from '../music/player/useAudioPlayerStore';
import { useProjectStore } from '../state/useProjectStore';
import { CHILDHOOD_ASSET_ID } from '../project/childhoodScore';

export default function AfternoonHandController() {
  const held = useRef(false);
  const mode = useAfternoonStoryStore(state => state.story.hands.mode);
  useEffect(() => { if (mode !== 'working') held.current = false; if (mode === 'working') document.exitPointerLock?.(); }, [mode]);
  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      const state = useAfternoonStoryStore.getState();
      if (!['working', 'confirm', 'paused'].includes(state.story.hands.mode) || blocksWorldInteractionKey(event.target instanceof HTMLElement ? event.target : null) || useWorldStore.getState().helpOpen) return;
      if (event.code === 'Space' && state.story.hands.mode === 'working') { event.preventDefault(); held.current = true; }
      if (event.code === 'Escape') { event.preventDefault(); held.current = false; state.pauseHands(); }
      if (event.code === 'KeyE' && !event.repeat) {
        event.preventDefault();
        if (state.story.hands.mode === 'confirm') state.handConfirm();
        else if (state.story.hands.mode === 'paused') state.resumeHands();
        else state.toggleHandLatch();
      }
    };
    const up = (event: KeyboardEvent) => { if (event.code === 'Space') held.current = false; };
    const pause = () => { held.current = false; useAfternoonStoryStore.getState().pauseHands(); };
    const visibility = () => { if (document.hidden) pause(); };
    window.addEventListener('keydown', down); window.addEventListener('keyup', up); window.addEventListener('blur', pause); document.addEventListener('visibilitychange', visibility);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', pause); document.removeEventListener('visibilitychange', visibility); };
  }, []);
  useFrame((_, delta) => {
    const state = useAfternoonStoryStore.getState(), world = useWorldStore.getState();
    if (world.helpOpen || world.isPaused || !state.inReach) { held.current = false; state.pauseHands(); return; }
    const audio = useAudioPlayerStore.getState();
    const track=useProjectStore.getState().project.track;
    // M2 may still be releasing when M3 is requested. Keep the wind's source
    // clock at its entry until the actual M3 audio begins, rather than count
    // wall time and then rewind the waiting pose when that entry arrives.
    state.handInput(held.current, delta, track.source==='asset'&&track.assetId===CHILDHOOD_ASSET_ID&&state.story.musicRequest?.id === 'M3' && audio.playing && audio.currentTime < 124.5 ? Math.max(88.2,audio.currentTime) : undefined);
  });
  return null;
}
