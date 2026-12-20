import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import AfternoonAct2 from './AfternoonAct2'
import { AFTERNOON_TITLE } from '../project/afternoonEntry'
import { Stage } from './Stage'
import { loadPhrase, sound } from './sound'
import { creekAt, gateMin, newFlow } from './flow'
import { whisper } from './musicBox'
import { cue } from './score'
import AfternoonAct3 from './AfternoonAct3'
import { act3Registration } from './act3Registration'

export default function AfternoonSlice() {
  const [run, setRun] = useState(0)
  return <SliceRun key={run} replayAll={() => setRun(value => value + 1)}/>
}

function SliceRun({replayAll}: {replayAll: () => void}) {
  const canvas = useRef<HTMLDivElement>(null)
  const fade = useRef<HTMLDivElement>(null)
  const clock = useRef(newFlow())
  const [stageReady,setLoaded] = useState(false)
  const ready = useCallback(()=>setLoaded(true),[])
  const [crossing,setCrossing] = useState(false)
  const [finalAct,setFinalAct] = useState(false)
  const [startAct3,setStartAct3] = useState<() => void>()
  const [startCrossing,setStartCrossing] = useState<() => void>()
  const loaded = stageReady && !!startCrossing && (!act3Registration || !!startAct3)
  const [failed,setFailed] = useState(false)
  const handoff = useMemo(()=>({
    ready:(start:()=>void)=>setStartCrossing(()=>start),
    failed:()=>setFailed(true),
  }),[])
  const act3Handoff = useMemo(()=>({
    ready:(start:()=>void)=>setStartAct3(()=>start),
    failed:()=>setFailed(true),
  }),[])
  const play = useRef<() => void>(() => { })
  const [mode, setMode] = useState<'start' | 'loading' | 'playing' | 'tail' | 'end' | 'error'>('start')
  const finished = mode === 'tail' || mode === 'end'
  const [caption, setCaption] = useState('')
  useEffect(() => {
    if (crossing) return
    const screen = canvas.current!
    let dragY: number | undefined
    let held = false, live = true, frame = 0, ctx: AudioContext | undefined
    let tail: GainNode | undefined
    function leaveMap() {
      cancelAnimationFrame(frame)
      const audio = ctx
      ctx = undefined
      if (!audio || audio.state === 'closed') return
      if (tail && clock.current.scoreTime >= cue.silence && audio.state === 'running') {
        const now = audio.currentTime
        tail.gain.setValueAtTime(1,now)
        tail.gain.linearRampToValueAtTime(0,now+.16)
        window.setTimeout(()=>void audio.close(),200)
      } else void audio.close()
    }
    // A failed warm-up clears the cache so the user gesture can retry.
    void loadPhrase().catch(()=>{})
    function release() { held = false; dragY = undefined }
    function key(e: KeyboardEvent) {
      if (e.code === 'Space' && document.activeElement === screen) { held = e.type === 'keydown'; e.preventDefault() }
    }
    function press(e: PointerEvent) { screen.focus(); screen.setPointerCapture(e.pointerId); dragY = e.clientY }
    function drag(e: PointerEvent) {
      if (dragY !== undefined && screen.hasPointerCapture(e.pointerId)) held = dragY - e.clientY >= 12
    }
    function visibility() {
      release()
      if (ctx && ctx.state !== 'closed') void (document.hidden ? ctx.suspend() : ctx.resume())
    }
    play.current = async () => {
      if (clock.current.scoreTime >= cue.silence) leaveMap()
      if (ctx && ctx.state !== 'closed') return
      setMode('loading'); release()
      try {
        const audio = ctx = new AudioContext()
        await audio.resume()
        const buffer = await loadPhrase()
        if (!live) return
        const f = clock.current = newFlow()
        tail = audio.createGain()
        const speak = whisper(audio)
        const mix = sound(audio, buffer, f, tail)
        setMode('playing'); screen.focus()
        function tick() {
          const passed = f.passed, lastScore = f.scoreTime
          mix(held)
          if (!passed && f.passed) performance.mark('slice:arch-exit', { detail: f.scoreTime })
          if (lastScore < cue.silence && f.scoreTime >= cue.silence) setMode('tail')
          const hint = f.time < creekAt ? '' : f.latched ? (f.time-f.latchTime<1.8?'闸已扣好，可以松手了':'') :
            f.gate < gateMin ? '按住空格 / 拖动木闸，直到木栓咔嗒扣稳' : '继续按住，等木栓扣好'
          const line=f.scoreTime>=cue.look && f.scoreTime<cue.silence ? '快追！它在前面拐弯处要卡住啦！' : hint
          speak(line)
          setCaption(line)
          if (f.scoreTime >= buffer.duration + .25) { setMode('end'); void audio.close(); return }
          frame = requestAnimationFrame(tick)
        }
        tick()
      } catch {
        if (live) { setMode('error'); void ctx?.close() }
      }
    }
    window.addEventListener('blur', release)
    window.addEventListener('keydown', key)
    window.addEventListener('keyup', key)
    document.addEventListener('visibilitychange', visibility)
    screen.addEventListener('pointermove', drag)
    screen.addEventListener('pointerdown', press)
    screen.addEventListener('lostpointercapture', release)
    screen.addEventListener('blur', release)
    return () => {
      live = false
      leaveMap()
      window.removeEventListener('blur', release)
      window.removeEventListener('keydown', key)
      window.removeEventListener('keyup', key)
      document.removeEventListener('visibilitychange', visibility)
      screen.removeEventListener('pointermove', drag)
      screen.removeEventListener('pointerdown', press)
      screen.removeEventListener('lostpointercapture', release)
      screen.removeEventListener('blur', release)
    }
  }, [crossing])
  return <>
    {failed && !crossing && <button className="fixed inset-0 z-10 bg-stone-950 text-white" onClick={()=>location.reload()}>溪石画面加载失败 · 重新打开</button>}
    {act3Registration && <div className={finalAct?'':'invisible'} inert={!finalAct}>
      <AfternoonAct3 handoff={act3Handoff} onReplayAll={replayAll}/>
    </div>}
    {!finalAct && <div className={crossing?'':'invisible'} inert={!crossing}>
      <AfternoonAct2 handoff={handoff} onContinue={act3Registration ? () => { setFinalAct(true); startAct3?.() } : undefined}/>
    </div>}
    {!crossing && <main lang="zh-CN" className="fixed inset-0 grid place-items-center bg-[#151619] text-[#fff6dc]" style={{ fontFamily: 'Georgia, SimSun, serif' }}>
    <div ref={canvas} tabIndex={0} aria-label={`${AFTERNOON_TITLE}。按住空格 / 拖动木闸，直到木栓咔嗒扣稳。`} className="relative touch-none focus-visible:outline-1 focus-visible:outline-amber-100/50" style={{ width: 'min(100vw,171.4286vh)', aspectRatio: '12/7' }}>
      <Stage clock={clock} fade={fade} ready={ready} active={mode==='playing'||mode==='tail'}/>
      <div className="absolute inset-0 pointer-events-none bg-[#17151a] opacity-0" ref={fade}/>
    </div>
    {mode === 'playing' && <small className="pointer-events-none absolute left-[4%] top-[4%] tracking-[.32em] drop-shadow-[0_1px_3px_black]">{AFTERNOON_TITLE}</small>}
    <p aria-live="polite" className="pointer-events-none absolute bottom-[5%] max-w-[95vw] rounded-full bg-black/60 px-5 py-2 text-center text-base sm:text-lg tracking-wide empty:hidden">{caption}</p>
    {mode !== 'playing' && <section className="absolute inset-0 flex flex-col items-center justify-end gap-5 bg-gradient-to-t from-black/90 via-transparent pb-[6vh]">
      {finished && <button autoFocus className="cursor-pointer rounded-full bg-amber-100 px-7 py-3 text-xl text-stone-900 tracking-widest focus-visible:outline-2 focus-visible:outline-offset-4" onClick={()=>{
        setCrossing(true)
        startCrossing?.()
      }}>继续过溪（第二幕）→</button>}
      <button key={loaded?mode:"loading"} autoFocus={!finished} className={finished
        ? 'cursor-pointer px-4 py-1 text-sm underline underline-offset-4 focus-visible:outline-2'
        : 'cursor-pointer rounded-full border bg-black/60 px-8 py-3 text-xl tracking-widest focus-visible:outline-2 focus-visible:outline-offset-4'}
        disabled={!loaded || mode === 'loading'} onClick={() => play.current()}>{!loaded ? '正在准备画面…' : mode === 'start' ? `${AFTERNOON_TITLE} · 翻开地图` : finished ? '再翻一次' : mode === 'error' ? '音乐加载失败 · 重试' : '正在打开…'}</button>
      <small className="px-5 text-center">One Summer’s Day（あの夏へ） · 久石让 作曲 · Guillaume Masson 演奏</small>
    </section>}
  </main>}
  </>
}
