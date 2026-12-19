import { useCallback, useEffect, useRef, useState } from 'react'
import { AFTERNOON_TITLE } from '../project/afternoonEntry'
import { Stage } from './Stage'
import { loadPhrase, sound } from './sound'
import { creekAt, gateMin, gateMax, newFlow } from './flow'
import { cue } from './score'

export default function AfternoonSlice() {
  const canvas = useRef<HTMLDivElement>(null)
  const fade = useRef<HTMLDivElement>(null)
  const clock = useRef(newFlow())
  const [loaded,setLoaded] = useState(false)
  const ready = useCallback(()=>setLoaded(true),[])
  const play = useRef<() => void>(() => { })
  const [mode, setMode] = useState<'start' | 'loading' | 'playing' | 'end' | 'error'>('start')
  const [caption, setCaption] = useState('')
  useEffect(() => {
    const screen = canvas.current!
    let held = false, live = true, frame = 0, ctx: AudioContext | undefined, score: AudioBuffer | undefined
    function release() { held = false }
    function key(e: KeyboardEvent) {
      if (e.code === 'Space' && document.activeElement === screen) { held = e.type === 'keydown'; e.preventDefault() }
    }
    function press(e: PointerEvent) { screen.focus(); screen.setPointerCapture(e.pointerId); held = true }
    function visibility() {
      release()
      if (ctx && ctx.state !== 'closed') void (document.hidden ? ctx.suspend() : ctx.resume())
    }
    play.current = async () => {
      if (ctx && ctx.state !== 'closed') return
      setMode('loading'); release()
      const audio = ctx = new AudioContext()
      try {
        await audio.resume()
        const buffer = score ??= await loadPhrase(audio)
        if (!live) return
        const f = newFlow(), mix = sound(audio, buffer, f)
        setMode('playing'); screen.focus()
        function tick() {
          const passed = f.passed
          mix(held)
          if (!passed && f.passed) performance.mark('slice:arch-exit', { detail: f.scoreTime })
          clock.current = f
          const hint = f.time < creekAt || f.released ? '' : f.gate > gateMax ? '水急了，松一松' :
            f.swept ? '小满把纸船拨回来' : f.gate < gateMin ? '按住空格或画面开闸 · 松开回落' :
            f.steady > 3 ? '' : '轻按轻放，让闸底留在红线间'
          setCaption(f.scoreTime >= cue.question && f.scoreTime < cue.silence ? '……明天真要走啊？' : hint)
          if (f.scoreTime >= buffer.duration + .25) { setMode('end'); void audio.close(); return }
          frame = requestAnimationFrame(tick)
        }
        tick()
      } catch {
        if (live) { setMode('error'); void audio.close() }
      }
    }
    window.addEventListener('blur', release)
    window.addEventListener('keydown', key)
    window.addEventListener('keyup', key)
    document.addEventListener('visibilitychange', visibility)
    screen.addEventListener('pointerdown', press)
    screen.addEventListener('lostpointercapture', release)
    screen.addEventListener('blur', release)
    return () => {
      live = false; cancelAnimationFrame(frame)
      if (ctx && ctx.state !== 'closed') void ctx.close()
      window.removeEventListener('blur', release)
      window.removeEventListener('keydown', key)
      window.removeEventListener('keyup', key)
      document.removeEventListener('visibilitychange', visibility)
      screen.removeEventListener('pointerdown', press)
      screen.removeEventListener('lostpointercapture', release)
      screen.removeEventListener('blur', release)
    }
  }, [])
  return <main lang="zh-CN" className="fixed inset-0 grid place-items-center bg-[#151619] text-[#fff6dc]" style={{ fontFamily: 'Georgia, SimSun, serif' }}>
    <div ref={canvas} tabIndex={0} aria-label={`${AFTERNOON_TITLE}。按住空格开闸，松开回落。`} className="relative touch-none focus-visible:outline-1 focus-visible:outline-amber-100/50" style={{ width: 'min(100vw,171.4286vh)', aspectRatio: '12/7' }}>
      <Stage clock={clock} fade={fade} ready={ready} active={mode==='playing'}/>
      <div className="absolute inset-0 pointer-events-none bg-[#17151a] opacity-0" ref={fade}/>
    </div>
    {mode === 'playing' && <small className="pointer-events-none absolute left-[4%] top-[4%] tracking-[.32em] drop-shadow-[0_1px_3px_black]">{AFTERNOON_TITLE}</small>}
    <p aria-live="polite" className="pointer-events-none absolute bottom-[5%] rounded-full bg-black/55 px-5 py-2 text-lg tracking-widest empty:hidden">{caption}</p>
    {mode !== 'playing' && <section className="absolute inset-0 flex flex-col items-center justify-end gap-5 bg-gradient-to-t from-black/90 via-transparent pb-[6vh]">
      {mode === 'end' && <h1 className="text-2xl tracking-[.32em]">{AFTERNOON_TITLE}</h1>}
      {mode === 'end' && <a className="rounded-full bg-amber-100 px-7 py-3 text-stone-900 tracking-widest focus-visible:outline-2 focus-visible:outline-offset-4" href="?play=afternoon-act2">跟小满踩溪石过河 →</a>}
      <button autoFocus className="cursor-pointer rounded-full border bg-black/60 px-8 py-3 text-xl tracking-widest focus-visible:outline-2 focus-visible:outline-offset-4" disabled={!loaded || mode === 'loading'} onClick={() => play.current()}>{!loaded ? '正在准备画面…' : mode === 'start' ? `${AFTERNOON_TITLE} · 翻开地图` : mode === 'end' ? '再翻一次' : mode === 'error' ? '音乐加载失败 · 重试' : '正在打开…'}</button>
      <small className="px-5 text-center">One Summer’s Day（あの夏へ） · 久石让 作曲 · Guillaume Masson 演奏</small>
    </section>}
  </main>
}
