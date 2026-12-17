import { useEffect, useRef, useState } from 'react';
import { interactionEventBus } from '../interaction/interactionRuntime';
import { useInteractionStore } from '../state/useInteractionStore';
import { useWorldStore } from '../state/useWorldStore';
import { useExplorationMode } from './useExplorationMode';
import { useProjectStore } from '../state/useProjectStore';
import { afternoonRelease, AFTERNOON_TITLE } from '../project/afternoonEntry';

function blockedMessage(interactionId: string, flags: Readonly<Record<string, unknown>>) {
  if (interactionId === 'memory-archive' && flags['journey.started'] !== true) {
    return 'The Archive is sealed. Speak with the Listener Guide first.';
  }
  if (interactionId === 'departure-gate') {
    if (flags['memory.received'] !== true) {
      return 'The gate hears no memory. Follow the Light Path back to the Memory Archive.';
    }
    return 'The gate is still listening. Stay with the music until it opens.';
  }
  return 'That response is not available yet. Try the current objective first.';
}

export default function JourneyRuntimeHUD() {
  const coastal = useProjectStore(state => state.project.scene.environment.look === 'coastal-garden-v1');
  const wind = useProjectStore(state => state.project.scene.windGarden);
  const exploring = useExplorationMode();
  const [feedback, setFeedback] = useState<{ message: string; success: boolean } | null>(null);
  const flags = useInteractionStore((state) => state.interactionFlags);
  const activePanelId = useInteractionStore((state) => state.activePanelId);
  const helpOpen = useWorldStore((state) => state.helpOpen);
  const setHelpOpen = useWorldStore((state) => state.setHelpOpen);
  const helpDialogRef = useRef<HTMLElement>(null);

  useEffect(
    () =>
      interactionEventBus.subscribe((event) => {
        if (event.type === 'interaction.blocked') {
          if (wind) return; // The persistent wind objective explains the required next action.
          setFeedback({
            message: coastal
              ? event.interactionId === 'memory-archive' ? '先与守园人交谈，再去工坊取回记忆。'
                : useInteractionStore.getState().interactionFlags['memory.received'] !== true ? '请先去记忆工坊，带上那段回声。' : '门还在听。等音乐走到归途，它就会打开。'
              : blockedMessage(event.interactionId, useInteractionStore.getState().interactionFlags),
            success: false,
          });
          return;
        }
        if (event.type === 'interaction.runtime-reset') {
          setFeedback(null);
          return;
        }
        if (event.type !== 'interaction.flag-changed' || event.value !== true) return;
        if (coastal) return; // The study's persistent objective already reflects these flags.
        const messages: Record<string, string> = {
          'journey.started': 'Journey accepted — follow the violet trail to the Memory Archive.',
          'memory.received': 'Memory recovered — the green signal marks the Departure Gate.',
          'journey.completed': 'Memory carried home — your journey is complete.',
        };
        const message = messages[event.key];
        if (message) setFeedback({ message, success: true });
      }),
    [coastal, wind],
  );

  useEffect(() => {
    if (!feedback) return;
    const timeout = window.setTimeout(() => setFeedback(null), 6500);
    return () => window.clearTimeout(timeout);
  }, [feedback]);

  useEffect(() => {
    if (!helpOpen) return;
    const helpTrigger = document.querySelector<HTMLElement>(
      afternoonRelease ? '[aria-label="打开试玩说明与署名"]' : '[aria-label="Open journey guide"]',
    );
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setHelpOpen(false);
        return;
      }
      if (event.key !== 'Tab' || !helpDialogRef.current) return;
      const focusable = Array.from(
        helpDialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      );
      const first = focusable[0];
      const last = focusable.at(-1);
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      helpTrigger?.focus();
    };
  }, [helpOpen, setHelpOpen]);

  const objective =
    flags['journey.started'] !== true
      ? 'Meet the Listener Guide'
      : flags['memory.received'] !== true
        ? 'Recover the Archive’s memory'
        : flags['journey.completed'] !== true
          ? 'Reach the Departure Gate'
          : 'Journey complete';
  const step =
    flags['journey.started'] !== true
      ? 1
      : flags['memory.received'] !== true
        ? 2
        : 3;

  return (
    <>
      <aside
        aria-label="Current journey objective"
        hidden={exploring}
        className="pointer-events-none fixed right-5 top-5 z-[55] max-w-[min(20rem,calc(100vw-2.5rem))] rounded-xl border-2 border-white/70 bg-ink/80 px-4 py-3 text-white shadow-lg backdrop-blur"
      >
        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/60">
          Journey step {step} / 3
        </p>
        <p className="mt-1 font-display font-bold">{objective}</p>
        {flags['journey.completed'] !== true && (
          <p className="mt-1 text-xs text-white/70">Follow the pulsing trail and world marker.</p>
        )}
      </aside>
      {exploring && <p className="pointer-events-none fixed bottom-4 right-5 text-xs text-white/70">Esc · controls</p>}

      <div
        data-journey-feedback
        aria-atomic="true"
        aria-live="polite"
        className="pointer-events-none fixed left-1/2 top-24 z-[80] w-[min(34rem,calc(100vw-2rem))] -translate-x-1/2"
      >
        {feedback && !activePanelId && (
          <div
            className={`rounded-xl border-4 border-ink p-4 text-center font-display font-bold shadow-[6px_6px_0_0_#111] ${
              feedback.success ? 'bg-emerald-300' : 'bg-comic-yellow'
            }`}
          >
            <p className="text-[10px] uppercase tracking-[0.16em] opacity-60">
              {feedback.success ? 'Objective updated' : 'Not yet'}
            </p>
            {feedback.message}
          </div>
        )}
      </div>

      {helpOpen && (
        <div className="pointer-events-auto fixed inset-0 z-[90] flex items-center justify-center bg-ink/70 p-4">
          <section
            ref={helpDialogRef}
            aria-labelledby="journey-welcome-title"
            aria-modal="true"
            className="comic-panel max-h-[90dvh] w-full max-w-xl overflow-y-auto"
            role="dialog"
          >
            {!afternoonRelease && <p className="text-xs font-bold uppercase tracking-[0.2em] text-comic-blue">Memory Journey</p>}
            <h1 id="journey-welcome-title" className="mt-2 font-display text-4xl font-black">
              {afternoonRelease ? AFTERNOON_TITLE : wind ? '把风带回来。' : coastal ? '带一段回声回家。' : 'Carry one memory home.'}
            </h1>
            {afternoonRelease ? <>
              <ul className="mt-5 grid gap-2 sm:grid-cols-2">
                <li><strong>WASD / 方向键</strong> 散步</li>
                <li><strong>点击画面后移动鼠标</strong> 转动视角</li>
                <li><strong>E</strong> 走近后互动</li>
                <li><strong>Enter / 1 / 2</strong> 继续对话或回应</li>
                <li><strong>F</strong> 按提示切换两个下午</li>
                <li><strong>Esc</strong> 松开鼠标或退出当前操作</li>
              </ul>
              <h2 className="mt-5 font-bold">游玩建议</h2>
              <p className="text-sm leading-6">使用带键盘和鼠标的电脑，开启浏览器硬件加速。画面卡顿时可打开「轻量模式」。触屏操作尚未支持。若在其他入口选用本地音频，刷新后需要重新选择文件。</p>
              <h2 className="mt-5 font-bold">署名与使用许可</h2>
              <p className="text-sm leading-6"><a className="underline" href="https://www.scottbuckley.com.au/library/childhood/" target="_blank" rel="noreferrer">《Childhood》— Scott Buckley</a>，以 <a className="underline" href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a> 授权。本作调整了音量，并按故事使用节选、循环与滤波。</p>
              <p className="text-sm leading-6">故事、原创场景与角色 © 2026 Music Universe contributors（MIT）。部分音效来自 Kenney（CC0）。</p>
            </> : <>
            <p className="mt-4 text-lg leading-relaxed">
              {wind ? '找到长椅旁的纸风车，带到圆形花圃。按 E 插上、转好方向，听一阵风来，再沿花瓣走进花亭。音乐结束后仍可继续。' : coastal ? '先与守园人交谈，再去左侧的记忆工坊。带上记忆，等音乐为归途开门。' : 'Meet the Guide, recover the Archive’s memory, and follow the music to the Departure Gate.'}
            </p>
            <ul className="mt-5 grid gap-2 sm:grid-cols-2">
              <li><strong>Move:</strong> WASD / arrows</li>
              <li><strong>Look:</strong> Click the world, then move the mouse</li>
              <li><strong>Interact:</strong> E or click</li>
              <li><strong>Jump:</strong> Space</li>
              <li><strong>Run:</strong> Shift</li>
              <li><strong>Release mouse:</strong> Esc</li>
            </ul>
            </>}
            <button
              autoFocus
              className="comic-button mt-6 w-full bg-comic-blue py-3 text-lg text-white"
              onClick={() => {
                if (!afternoonRelease) window.localStorage.setItem('music-universe.onboarding-seen', 'true');
                setHelpOpen(false);
              }}
            >
              {afternoonRelease ? '关闭说明' : coastal ? '回到花园' : 'Enter the world'}
            </button>
          </section>
        </div>
      )}
    </>
  );
}
