import { useCallback, useEffect, useReducer, useRef, useState } from 'react'
import { act3Registration } from './act3Registration'
import { afternoonPreload } from './afternoonPreload'
import { act3InputAction, advanceAct3, newAct3 } from './act3State'
import Act3FinaleOverlay from './Act3FinaleOverlay'

export type Act3Handoff = { ready: (start: () => void) => void; failed: () => void }

export default function AfternoonAct3({ handoff, onReplayAll }: { handoff?: Act3Handoff; onReplayAll?: () => void }) {
  const [state, dispatch] = useReducer(advanceAct3, undefined, newAct3)
  const [active, setActive] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [preloaded, setPreloaded] = useState(false)
  const [failed, setFailed] = useState(false)
  const screen = useRef<HTMLDivElement>(null)
  const startScene = useRef<() => void>(() => {})
  const fail = useCallback(() => { setFailed(true); handoff?.failed() }, [handoff])
  const ready = useCallback((start: () => void) => { startScene.current = start; setLoaded(true) }, [])
  const start = useCallback(() => {
    dispatch({ type: 'replay-act' })
    setActive(true)
    startScene.current()
    screen.current?.focus()
  }, [])
  useEffect(() => {
    if (!act3Registration) return
    let live = true
    afternoonPreload.preload(handoff ? [1, 2, 3] : [3]).then(() => { if (live) setPreloaded(true) }, () => { if (live) fail() })
    return () => { live = false }
  }, [fail, handoff])
  useEffect(() => { if (loaded && preloaded && !failed) handoff?.ready(start) }, [loaded, preloaded, failed, handoff, start])
  useEffect(() => { if (active && state.phase === 'porch-enter') screen.current?.focus() }, [active, state.phase])
  const Scene = act3Registration?.Scene
  if (!Scene || failed) return <main className="fixed inset-0 grid place-items-center bg-stone-950 text-amber-100" lang="zh-CN">
    <button autoFocus onClick={() => location.reload()}>{Scene ? '画面或音乐加载失败 · 重试' : '第三幕场景尚未接入 · 重新打开'}</button>
  </main>
  const finale = state.phase === 'finale-card'
  return <main lang="zh-CN" className="fixed inset-0 grid place-items-center bg-[#151619] text-[#fff6dc]" style={{fontFamily:'Georgia, SimSun, serif'}}>
    <div className="relative" style={{ width: 'min(100vw,171.4286vh)', aspectRatio: '12/7' }}>
      <div ref={screen} tabIndex={active && !finale ? 0 : -1} role="button" aria-label="按空格、回车或点按画面挂起并轻拨风铃"
        className="absolute inset-0 focus-visible:outline-2 focus-visible:outline-amber-100"
        onPointerDown={e => { if (active && !finale) { const action = act3InputAction({ kind: 'pointer', button: e.button }); if (action) { e.currentTarget.focus(); dispatch(action) } } }}
        onKeyDown={e => { if (active && !finale) { const action = act3InputAction({ kind: 'key', key: e.key, repeat: e.repeat }); if (action) { e.preventDefault(); dispatch(action) } } }}>
        <Scene state={state} active={active} dispatch={dispatch} ready={ready} failed={fail}/>
      </div>
      {finale && <Act3FinaleOverlay onReplayAct={start} onReplayAll={onReplayAll ?? (() => { const url = new URL(location.href); url.searchParams.set('play', 'afternoon-slice'); location.assign(url) })}/>}
      {!active && !handoff && <button key={String(loaded && preloaded)} autoFocus disabled={!loaded || !preloaded} onClick={start} className="absolute bottom-[5%] left-1/2 -translate-x-1/2 rounded-full border bg-black/70 px-5 py-3 focus-visible:outline-2 focus-visible:outline-offset-4">{loaded && preloaded ? '走进木廊' : '正在准备画面…'}</button>}
    </div>
  </main>
}
