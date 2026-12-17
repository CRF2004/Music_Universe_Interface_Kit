interface WorldStartupFallbackProps {
  kind: 'touch-only' | 'webgl2-unavailable' | 'runtime-error' | 'context-lost';
  onRetry?: () => void;
}

const content = {
  'touch-only': {
    eyebrow: 'Desktop experience',
    title: 'Continue on a computer',
    body:
      'Music Universe currently requires a keyboard and pointer. Touch controls are planned after the desktop journey is reliable.',
  },
  'webgl2-unavailable': {
    eyebrow: 'Graphics unavailable',
    title: 'This world needs WebGL 2',
    body:
      'Enable hardware acceleration or try a current desktop browser, then reload the world.',
  },
  'runtime-error': {
    eyebrow: 'World interrupted',
    title: 'The world could not finish loading',
    body:
      'Your music file has not been uploaded to a server. Reload the experience and choose it again.',
  },
  'context-lost': {
    eyebrow: 'Graphics interrupted',
    title: 'The world lost its graphics connection',
    body:
      'Reload the experience to rebuild the world. You will need to choose your local music file again.',
  },
} as const;

const releaseContent = {
  'touch-only': {
    eyebrow: AFTERNOON_TITLE,
    title: '请换到电脑上继续',
    body: '请使用键盘和鼠标游玩。目前暂不支持触屏操作。',
  },
  'webgl2-unavailable': {
    eyebrow: AFTERNOON_TITLE,
    title: '需要开启 3D 图形支持',
    body: '请打开浏览器的硬件加速，或换用支持 WebGL 2 的桌面浏览器，然后重新载入。',
  },
  'runtime-error': {
    eyebrow: AFTERNOON_TITLE,
    title: '场景未能载入',
    body: '请检查网络连接，再重新载入这个下午。',
  },
  'context-lost': {
    eyebrow: AFTERNOON_TITLE,
    title: '3D 画面中断了',
    body: '重新载入会从故事开头开始。如果画面卡顿，可以打开轻量模式。',
  },
} satisfies Record<WorldStartupFallbackProps['kind'], { eyebrow: string; title: string; body: string }>;

export default function WorldStartupFallback({
  kind,
  onRetry,
}: WorldStartupFallbackProps) {
  const message = (afternoonRelease ? releaseContent : content)[kind];

  return (
    <main className="flex min-h-screen w-full items-center justify-center bg-[#26375d] p-6 text-ink">
      <section
        aria-labelledby="world-startup-title"
        className="comic-panel max-w-lg"
        role="alert"
      >
        <p className="font-display text-xs font-bold uppercase tracking-[0.18em] text-ink/55">
          {message.eyebrow}
        </p>
        <h1
          className="mt-2 font-display text-2xl font-bold"
          id="world-startup-title"
        >
          {message.title}
        </h1>
        <p className="mt-3 max-w-prose text-sm leading-6 text-ink/75">
          {message.body}
        </p>
        {onRetry && (
          <button
            className="comic-button mt-6 bg-comic-yellow"
            onClick={onRetry}
            type="button"
          >
            {afternoonRelease ? '重新载入场景' : 'Reload world'}
          </button>
        )}
      </section>
    </main>
  );
}
import { afternoonRelease, AFTERNOON_TITLE } from '../project/afternoonEntry';
