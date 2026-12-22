import { useEffect, useRef, useState } from 'react'
import { Volume2, VolumeX } from 'lucide-react'
import { loadArt, paint } from './paint'
import { openScore, renderScore } from './score'
import { endCardDelay, fadeTime, gateHeight, initialAct, input, latchCueTime, nextCut, phaseAt, smooth, updateGate, type Act, type Cut, type Phase, type Take } from './timeline'
import { findRuntimeAsset, loadRuntimeAssetManifest, resolveRuntimeAssetUrl } from '../assets/runtimeAssetManifest'
import './golden.css'

type View = Phase | 'loading' | 'retry'

async function loadPiano() {
  const manifest = await loadRuntimeAssetManifest()
  const track = findRuntimeAsset(manifest, 'slice-one-summers-day', 'audio')
  const url = resolveRuntimeAssetUrl(track.url, import.meta.env.BASE_URL)
  const response = await fetch(url, { signal: AbortSignal.timeout(30000) })
  if (!response.ok) throw new Error('Piano unavailable')
  return new OfflineAudioContext(2, 1, 48000).decodeAudioData(await response.arrayBuffer())
}

const poems = {
  title: ['童年的夏天再热也热不进心里。', '《读者》2020年第16期 · 朱德庸'],
  bridge: ['泉涌成溪，溪汇成河……\n或许是重力使然，\n或许是因为某种向往。', '《读者》2026年第21期'],
  bay: ['溪水匆匆流过，我不追赶，\n只把叶尖垂向水面，\n承接路过的风。', '《读者校园版》2026年第5期'],
  porch: ['我相信，萤火虫的身体里住着夏天……\n有一盏小小的灯笼，\n在夜色中缓缓前行。', '《读者校园版》2026年第7期'],
  end: ['时光是一串风铃……\n聆听池水轻抚尘埃落定的风声，\n铃声环绕过来。', '《读者》2026年第18期'],
}
function poemFor(view: View) {
  switch (view) {
    case 'title': case 'end': return view
    case 'stream': case 'chase': return 'bridge'
    case 'drift': case 'wait': case 'jump': case 'land': case 'pickup': case 'scoop': return 'bay'
    case 'hook': case 'unfold': case 'chime': case 'listen': case 'wave': return 'porch'
  }
}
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
  const [latchCue, setLatchCue] = useState(false)
  const [endReady, setEndReady] = useState(false)
  const [muted, mute] = useState(false)
  const canvas = useRef<HTMLCanvasElement>(null)
  const controls = useRef<HTMLDivElement>(null)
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
    Promise.all([loadArt(), loadPiano().catch(error => {
      console.warn('钢琴录音无法加载，使用本地合成伴奏。', error)
      return undefined
    })]).then(([art, recording]) => {
      if (cancelled) return
      if (!c) return fail()
      const pcm = renderScore()
      const sound = score.current = openScore(pcm, isMuted.current, recording)
      const titleStart = performance.now()
      let endStart = 0
      let previous: View = 'loading'
      let previousLatchCue = false
      let previousEndReady = false
      const gate = (released: boolean) => {
        if (typeof shot === 'string' || shot.act !== 1) return
        if (updateGate(shot, sound.ctx.currentTime, released)) sound.cue('latch', sound.ctx.currentTime)
        sound.gate(gateHeight(shot, sound.ctx.currentTime))
      }
      release.current = () => gate(true)
      const draw = () => {
        const now = sound.ctx.currentTime
        gate(false)
        if (!cut && typeof shot !== 'string') cut = nextCut(shot)
        let fade = 0
        if (cut && now >= cut.at) {
          const progress = (now - cut.at) / cut.duration
          fade = smooth((1 - Math.abs(2 * progress - 1)) * 1.12)
          if (progress >= .5 && (typeof shot === 'string' ? shot : shot.act) !== cut.to) {
            if (cut.to === 'end') endStart = cut.at + cut.duration
            shot = cut.to === 'end' ? 'end' : { act: cut.to, start: cut.at + cut.duration }
          }
          if (progress >= 1) cut = undefined
        }
        const phase = fade > 0 ? 'transition' : typeof shot === 'string' ? shot : phaseAt(shot, now)
        if (previous !== phase) {
          if (lines[phase]) sound.cue('ticks', now)
          previous = phase
          show(phase)
        }
        const showLatchCue = phase === 'stream' && typeof shot !== 'string' && shot.act === 1
          && shot.latch !== undefined && now - shot.latch < latchCueTime
        if (previousLatchCue !== showLatchCue) {
          previousLatchCue = showLatchCue
          setLatchCue(showLatchCue)
        }
        const showEndCard = phase === 'end' && now - endStart >= endCardDelay
        if (previousEndReady !== showEndCard) {
          previousEndReady = showEndCard
          setEndReady(showEndCard)
        }
        const time = shot === 'title' ? (performance.now() - titleStart) / 1000 : shot === 'end' ? now - endStart : now
        const energy = reduced.matches ? 0 : sound.energy()
        const { x, y, zoom } = paint(c, art, shot, time, reduced.matches, fade, !!cut?.dark, energy)
        if (controls.current) {
          controls.current.style.transformOrigin = x / 9.6 + '% ' + y / 5.4 + '%'
          controls.current.style.transform = 'scale(' + zoom + ')'
        }
      }
      const tick = () => {
        draw()
        frame = requestAnimationFrame(tick)
      }
      advance.current = act => {
        try {
          if (sound.ctx.state !== 'running') void sound.ctx.resume().catch(fail)
          const now = sound.ctx.currentTime
          if (cut || previous === 'transition') return
          if (typeof shot === 'string') {
            const replay = shot === 'end'
            cut = { to: act ?? initialAct(location.search), at: now, duration: replay ? 2 * fadeTime : .5, dark: replay }
            sound.start(replay ? now + fadeTime : now, replay, cut.to === 1)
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

  useEffect(() => { action.current?.focus({ preventScroll: true }) }, [view, endReady])
  const prompt = latchCue && view === 'stream' ? '木栓已扣稳，可以松手了' : prompts[view]
  const line = lines[view]
  const poem = poemFor(view)
  return (
    <main className="golden">
      <div className="film" data-stage={view} data-end-ready={view === 'end' && endReady ? 'true' : undefined}>
        <canvas ref={canvas} width={1920} height={1080} aria-hidden />
        {poem && <aside key={poem} className={'thought ' + poem} aria-label="我的独白">
          <span>{poems[poem][0]}</span>
          <small>{poems[poem][1]}</small>
        </aside>}
        {view === 'loading' && <span className="hint">正在铺开画卷…</span>}
        {view === 'retry' && <button className="hint" ref={action} onClick={() => location.reload()}>加载失败，点击重试</button>}
        {(view === 'title' || (view === 'end' && endReady)) && <div className="card">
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
        <div ref={controls} className="controls">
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
        </div>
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
