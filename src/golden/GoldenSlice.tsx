import { useEffect, useRef, useState } from 'react'
import { Volume2, VolumeX } from 'lucide-react'
import { loadArt, paint } from './paint'
import { openScore, renderScore } from './score'
import { fadeTime, initialAct, input, nextCut, phaseAt, smooth, updateGate, type Act, type Cut, type Phase, type Take } from './timeline'
import './golden.css'

type View = Phase | 'loading' | 'retry'
const prompts: Partial<Record<View, string>> = {
  sluice: '按住木闸或空格，抬起闸板',
  wait: '点击小满、苔石或石阶，或按空格起跳',
  land: '点击纸船、石阶水边，或按空格捞船',
  hook: '点击风铃或按空格，挂上短册',
  chime: '点击风铃或按空格，听听夏天的声音',
}
const lines: Partial<Record<View, string>> = {
  sluice: '水太浅啦，帮我抬一下木闸好不好？',
  chase: '快追！它漂去木廊那边啦！',
  wait: '船到石阶边啦，抓紧我，一起跳上岸！',
  scoop: '抓到啦……今晚把它挂在风铃下吧。',
  wave: '下次夏天来的时候，听见风铃响，我就知道你来啦。',
}

// Hit regions in the same 960×540 coordinate system as the paintings.
const targets: Partial<Record<View, number[][]>> = {
  sluice: [[143, 224, 136, 207]],
  wait: [[511, 285, 94, 150], [490, 398, 151, 58], [572, 340, 193, 68], [340, 423, 169, 64]],
  land: [[540, 363, 102, 52], [606, 360, 148, 56]],
  hook: [[324, 68, 84, 175]],
  chime: [[324, 128, 84, 151]],
}

export default function GoldenSlice() {
  const [view, show] = useState<View>('loading')
  const [muted, mute] = useState(false)
  const canvas = useRef<HTMLCanvasElement>(null)
  const action = useRef<HTMLButtonElement>(null)
  const advance = useRef<(act?: Act) => void>(() => {})
  const release = useRef(() => {})
  const score = useRef<ReturnType<typeof openScore>>(undefined)
  const isMuted = useRef(false)

  useEffect(() => {
    document.title = '星落满溪'
    document.documentElement.lang = 'zh-CN'
    const icon = document.querySelector<HTMLLinkElement>('link[rel=icon]')
    if (icon) icon.href = 'data:image/svg+xml,' + encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path fill="#f5cb77" d="M1 13L11 17 16 7 21 17 31 13 25 25H7Z"/></svg>')
    const c = canvas.current?.getContext('2d', { alpha: false })
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    let cancelled = false, frame = 0
    let shot: Take | 'title' | 'end' = 'title'
    let cut: Cut | undefined
    const fail = () => {
      if (cancelled) return
      cancelAnimationFrame(frame)
      void score.current?.ctx.close()
      score.current = undefined
      show('retry')
    }
    const blur = () => release.current()
    const visibility = () => {
      const ctx = score.current?.ctx
      if (document.hidden) blur()
      if (ctx) void (document.hidden ? ctx.suspend() : ctx.resume()).catch(fail)
    }
    document.addEventListener('visibilitychange', visibility)
    window.addEventListener('blur', blur)
    window.addEventListener('keyup', keyUp)
    function keyUp(e: KeyboardEvent) {
      if (e.key === ' ' || e.key === 'Enter') release.current()
    }
    loadArt().then(art => {
      if (cancelled) return
      if (!c) return fail()
      const pcm = renderScore()
      let previous: View = 'loading'
      const gate = (released: boolean) => {
        const sound = score.current
        if (typeof shot === 'string' || !sound) return
        if (updateGate(shot, sound.ctx.currentTime, released)) sound.cue('latch', sound.ctx.currentTime)
      }
      release.current = () => gate(true)
      const draw = () => {
        const sound = score.current
        const now = sound?.ctx.currentTime ?? performance.now() / 1000
        gate(false)
        if (!cut && typeof shot !== 'string') cut = nextCut(shot)
        let fade = 0
        if (cut && now >= cut.at) {
          const progress = (now - cut.at) / cut.duration
          fade = smooth((1 - Math.abs(2 * progress - 1)) * 1.12)
          if (progress >= .5 && (typeof shot === 'string' ? shot : shot.act) !== cut.to) {
            shot = cut.to === 'end' ? 'end' : { act: cut.to, start: cut.at + cut.duration }
          }
          if (progress >= 1) cut = undefined
        }
        const phase = fade > 0 ? 'transition' : typeof shot === 'string' ? shot : phaseAt(shot, now)
        if (previous !== phase) {
          if (lines[phase]) sound?.cue('ticks', now)
          previous = phase
          show(phase)
        }
        paint(c, art, shot, now, reduced.matches, fade, !!cut?.dark)
      }
      const tick = () => {
        draw()
        frame = requestAnimationFrame(tick)
      }
      advance.current = act => {
        try {
          const sound = score.current ??= openScore(pcm, isMuted.current)
          if (sound.ctx.state !== 'running') void sound.ctx.resume().catch(fail)
          const now = sound.ctx.currentTime
          if (cut || previous === 'transition') return
          if (typeof shot === 'string') {
            const replay = shot === 'end'
            cut = { to: act ?? initialAct(location.search), at: now, duration: replay ? 2 * fadeTime : .5, dark: replay }
            sound.start(replay ? now + fadeTime : now, replay)
          } else {
            const cue = input(shot, now)
            if (cue) sound.cue(cue, now)
          }
          draw()
        } catch { fail() }
      }
      tick()
    }).catch(fail)
    return () => {
      cancelled = true
      cancelAnimationFrame(frame)
      document.removeEventListener('visibilitychange', visibility)
      window.removeEventListener('blur', blur)
      window.removeEventListener('keyup', keyUp)
      void score.current?.ctx.close()
    }
  }, [])

  useEffect(() => { action.current?.focus({ preventScroll: true }) }, [view])
  const prompt = prompts[view]
  const line = lines[view]
  return (
    <main className="golden">
      <div className="film" data-stage={view}>
        <canvas ref={canvas} width={1920} height={1080} aria-hidden />
        {view === 'loading' && <span className="hint">正在铺开画卷…</span>}
        {view === 'retry' && <button className="hint" ref={action} onClick={() => location.reload()}>加载失败，点击重试</button>}
        {(view === 'title' || view === 'end') && <div className="card">
          <h1>星落满溪</h1>
          <button ref={action} onClick={() => advance.current(view === 'end' ? 1 : undefined)}>
            {view === 'title' ? '进入这个下午' : '再陪她走一遍这个下午'}
          </button>
          {view === 'end' && <button onClick={() => advance.current(3)}>重温本幕</button>}
        </div>}
        <div className="caption" aria-live="polite">
          {line && <span className="line">{line}</span>}
          {prompt && <span className="hint">{prompt}</span>}
        </div>
        {targets[view]?.map(([x,y,w,h], i) => (
          <button key={i} className="target" ref={i ? undefined : action} tabIndex={i ? -1 : 0}
            style={{ left: x / 9.6 + '%', top: y / 5.4 + '%', width: w / 9.6 + '%', height: h / 5.4 + '%' }}
            aria-label={prompt}
            onPointerDown={e => {
              if (!e.isPrimary || e.button !== 0) return
              e.currentTarget.setPointerCapture(e.pointerId)
              advance.current()
            }}
            onLostPointerCapture={() => release.current()}
            onClick={e => { if (!e.detail) advance.current() }}
            onKeyDown={e => {
              if (e.key !== ' ' && e.key !== 'Enter') return
              e.preventDefault()
              if (!e.repeat) advance.current()
            }} />
        ))}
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
