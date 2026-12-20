import { useCallback, useEffect, useRef, useState } from 'react'
import { beat, holdCaption, newCrossing, quietHint, silence } from './crossing'
import { crossingSound } from './crossingSound'
import { loadPhrase } from './sound'
import { CrossingStage } from './CrossingStage'

type Handoff = { ready: (start: () => void) => void; failed: () => void }

export default function AfternoonAct2({handoff, onContinue}: {handoff?: Handoff; onContinue?: () => void}) {
  const clock = useRef(newCrossing())
  const screen = useRef<HTMLDivElement>(null)
  const tap = useRef(() => {})
  const play = useRef(() => {})
  const [mode, setMode] = useState<'waiting' | 'start' | 'loading' | 'playing' | 'error' | 'end'>('waiting')
  const [caption, setCaption] = useState('')
  const ready = useCallback(() => {
    if (handoff) handoff.ready(() => play.current())
    else setMode('start')
  }, [handoff])

  useEffect(() => {
    let ctx: AudioContext | undefined
    let release: (()=>void) | undefined
    let live = true, frame = 0
    function visibility() {
      if (ctx && ctx.state !== 'closed') void (document.hidden ? ctx.suspend() : ctx.resume())
    }
    play.current = async () => {
      release?.()
      if (ctx && ctx.state !== 'closed') return
      setMode(handoff ? 'playing' : 'loading')
      setCaption('')
      try {
        const audio = ctx = new AudioContext({latencyHint:'interactive'})
        await audio.resume()
        const score = await loadPhrase()
        if (!live) return
        const c = clock.current = newCrossing()
        const mix = crossingSound(audio, score, c)
        release = () => {
          release=undefined
          ctx=undefined
          mix.fade()
          window.setTimeout(()=>void audio.close(),490)
        }
        tap.current = () => { if (audio.state === 'running') mix(true) }
        setMode('playing')
        screen.current?.focus()
        function tick() {
          mix()
          const { caption, pause } = beat(c)
          setCaption(caption)
          if (pause > silence + holdCaption) {
            tap.current = () => {}
            setMode('end')
            return
          }
          frame = requestAnimationFrame(tick)
        }
        tick()
      } catch {
        if (live) {
          setMode('error')
          void ctx?.close()
        }
      }
    }
    // Dispatch directly from native keyboard input before React reconciliation.
    function keydown(event:KeyboardEvent){
      if(event.target!==screen.current || (event.code!=='Space' && event.key!=='Enter'))return
      event.preventDefault()
      if(!event.repeat)tap.current()
    }
    window.addEventListener('keydown',keydown,true)
    document.addEventListener('visibilitychange', visibility)
    return () => {
      window.removeEventListener('keydown',keydown,true)
      live = false
      release?.()
      cancelAnimationFrame(frame)
      document.removeEventListener('visibilitychange', visibility)
      if (ctx && ctx.state !== 'closed') void ctx.close()
    }
  }, [handoff])

  return <main lang="zh-CN" className="fixed inset-0 grid place-items-center bg-[#101322] text-[#fff6dc]" style={{fontFamily:'Georgia, SimSun, serif'}}>
    <style>{'@keyframes appear {from{opacity:0}to{opacity:1}}'}</style>
    <div ref={screen} tabIndex={mode === 'playing' ? 0 : -1} role="button" aria-label="听到两拍提示后，按空格或点一下跳上溪石"
      onPointerDown={e => { if (e.button === 0) { e.currentTarget.focus(); tap.current() } }}
      className="relative touch-none focus-visible:outline-1 focus-visible:outline-amber-100/40"
      style={{ width:'min(100vw,171.4286vh)', aspectRatio:'12/7' }}>
      <CrossingStage clock={clock} ready={ready} onFailure={handoff?.failed} active={mode === 'playing'}/>
    </div>
    <small className="pointer-events-none absolute left-[4%] top-[4%] tracking-[.32em] drop-shadow-[0_1px_3px_black]">星落满溪 · 踩溪石过河</small>
    {mode === 'playing' ?
      <p aria-live={caption === quietHint ? 'off' : 'polite'} className="pointer-events-none absolute bottom-[3%] text-center text-lg tracking-widest">
        {caption === quietHint ? <span className="rounded-full bg-[#111329]/60 px-4 py-1 text-sm">{caption}</span>
          : caption && <span key={caption} className="rounded-full bg-[#111329]/65 px-5 py-2 motion-safe:animate-[appear_.09s_ease-out]">{caption}</span>}
      </p>
      : mode === 'end' ? <button autoFocus onClick={onContinue ?? (() => play.current())}
          className="absolute bottom-[6%] right-[5%] cursor-pointer rounded-full border bg-black/60 px-3 py-2 text-sm tracking-widest focus-visible:outline-2 focus-visible:outline-offset-4 sm:px-7 sm:py-3 sm:text-lg">
          {onContinue ? '走进木廊（第三幕）→' : '再走一次'}
        </button>
      : !(handoff && mode === 'waiting') && <section className="absolute inset-0 flex flex-col items-center justify-end gap-4 bg-gradient-to-t from-black/90 via-transparent pb-[6vh]">
        <button key={mode} autoFocus disabled={mode === 'waiting' || mode === 'loading'} onClick={() => play.current()}
          className="cursor-pointer rounded-full border bg-black/60 px-8 py-3 text-xl tracking-widest focus-visible:outline-2 focus-visible:outline-offset-4">
          {{ waiting:'正在准备画面…', start:'跟小满过河', loading:'正在听琴声…', error:'音乐加载失败 · 重试' }[mode]}
        </button>
        <small className="px-5 text-center">One Summer’s Day（あの夏へ） · 久石让 作曲 · Guillaume Masson 演奏</small>
      </section>}
  </main>
}
