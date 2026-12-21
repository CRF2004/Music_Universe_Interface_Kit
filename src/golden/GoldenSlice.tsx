import { useEffect, useRef, useState } from 'react'
import { Volume2, VolumeX } from 'lucide-react'
import { loadArt, paint } from './paint'
import { openScore, renderScore } from './score'
import { driftTime, fadeTime, phaseAt, type Phase, type Take } from './timeline'
import './golden.css'

const prompts: Partial<Record<Phase, string>> = {
  title: '点击或按 Enter 进入',
  wait: '按空格或点击起跳',
  land: '按空格或点击，一起捞起纸船',
  end: '再陪她捞一次',
}

type View = Phase | 'loading' | 'retry' | 'call'

export default function GoldenSlice() {
  const [view, show] = useState<View>('loading')
  const [muted, mute] = useState(false)
  const canvas = useRef<HTMLCanvasElement>(null)
  const action = useRef<HTMLButtonElement>(null)
  const advance = useRef(() => {})
  const score = useRef<ReturnType<typeof openScore>>(undefined)
  const isMuted = useRef(false)

  useEffect(() => {
    document.title = '星落满溪 · 一起上岸'
    document.documentElement.lang = 'zh-CN'
    const icon = document.querySelector<HTMLLinkElement>('link[rel=icon]')
    if (icon) icon.href = 'data:image/svg+xml,' + encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path fill="#f5cb77" d="M1 13L11 17 16 7 21 17 31 13 25 25H7Z"/></svg>')
    const c = canvas.current?.getContext('2d', { alpha: false })
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    let cancelled = false, frame = 0
    let take: Take | undefined
    const fail = () => {
      if (cancelled) return
      cancelAnimationFrame(frame)
      void score.current?.ctx.close()
      score.current = undefined
      show('retry')
      action.current?.focus()
    }
    const visibility = () => {
      const ctx = score.current?.ctx
      if (ctx) void (document.hidden ? ctx.suspend() : ctx.resume()).catch(fail)
    }
    document.addEventListener('visibilitychange', visibility)
    loadArt().then(art => {
      if (cancelled) return
      if (!c) return fail()
      const pcm = renderScore()
      let previous: View = 'loading'
      const draw = () => {
        const now = score.current?.ctx.currentTime ?? performance.now() / 1000
        if (take?.replay !== undefined && now >= take.replay + fadeTime) {
          take = { start: take.replay + fadeTime }
        }
        const phase = phaseAt(take, now)
        const next = phase === 'drift' && take && now >= take.start + driftTime - .95 ? 'call' : phase
        if (previous !== next) show(next)
        previous = next
        paint(c, art, take, now, reduced.matches, take?.start === restartAt)
      }
      let restartAt = -1
      const tick = () => {
        draw()
        frame = requestAnimationFrame(tick)
      }
      advance.current = () => {
        try {
          const sound = score.current ??= openScore(pcm, isMuted.current)
          if (sound.ctx.state !== 'running') void sound.ctx.resume().catch(fail)
          const at = sound.ctx.currentTime
          const phase = phaseAt(take, at)
          if (take && phase === 'end') {
            take.replay = at
            restartAt = at + fadeTime
            sound.start(restartAt, true)
          } else if (phase === 'title') {
            take = { start: at }
            sound.start(at)
          } else if (take && phase === 'wait') {
            take.jump = at
            sound.jump(at)
          } else if (take && phase === 'land') {
            take.scoop = at
            sound.scoop(at)
          }
          draw()
        } catch { fail() }
      }
      tick()
      action.current?.focus()
    }).catch(fail)
    return () => {
      cancelled = true
      cancelAnimationFrame(frame)
      document.removeEventListener('visibilitychange', visibility)
      void score.current?.ctx.close()
    }
  }, [])

  const prompt = view === 'loading' ? '正在铺开画卷…' : view === 'retry' ? '加载失败，点击重试'
    : view === 'call' ? undefined : prompts[view]
  const line = view === 'wait' || view === 'call' ? '船到石阶边啦，抓紧我，一起跳上岸！'
    : view === 'scoop' ? '抓到啦……今晚把它挂在风铃下吧。' : ''
  const activate = () => view === 'retry' ? location.reload() : advance.current()
  return (
    <main className="golden">
      <div className="film" data-stage={view}>
        <canvas ref={canvas} width={1920} height={1080} aria-hidden />
        <button ref={action} className="shot" aria-live="polite"
          aria-label={prompt || line || (view === 'jump' ? '跳上石阶' : view === 'pickup' ? '正捞起纸船' : '纸船漂向石阶')}
          aria-disabled={!prompt || view === 'loading'}
          onPointerDown={e => {
            if (e.isPrimary && e.button === 0) activate()
          }}
          onClick={e => { if (!e.detail) activate() }}
          onKeyDown={e => {
            if (e.key !== ' ' && e.key !== 'Enter') return
            e.preventDefault()
            if (!e.repeat) activate()
          }}>
          {view === 'title' && <span className="name">星落满溪</span>}
          {line && <span className="line">{line}</span>}
          {prompt && <span className="hint">{prompt}</span>}
        </button>
        <button className="sound" aria-label={muted ? '开启声音' : '静音'}
          onClick={() => {
            isMuted.current = !muted
            mute(!muted)
            score.current?.mute(!muted)
            action.current?.focus()
          }}>
          {muted ? <VolumeX /> : <Volume2 />}
        </button>
      </div>
    </main>
  )
}
