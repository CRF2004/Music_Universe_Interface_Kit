export type Act3FinaleOverlayProps = { onReplayAll: () => void; onReplayAct: () => void }

export default function Act3FinaleOverlay({ onReplayAll, onReplayAct }: Act3FinaleOverlayProps) {
  return <section lang="zh-CN" aria-label="星落满溪 · 片尾"
    className="absolute bottom-3 left-3 z-10 max-h-[95%] max-w-[calc(100%-1.5rem)] overflow-auto rounded-[18px_12px_16px_10px] border border-[#ad9266]/70 bg-[#30251d]/95 px-5 py-4 text-[#fff3d6] shadow-lg sm:bottom-[5%] sm:left-[3%] sm:max-w-72 sm:px-6 sm:py-4"
    style={{ fontFamily: 'Georgia, SimSun, serif' }}>
    <h1 className="text-xl tracking-[.22em] sm:text-2xl">星落满溪</h1>
    <p className="mt-2 text-sm leading-relaxed">星星、纸船和风铃，<br/>都把这个下午留在了心里。</p>
    <p className="mt-3 text-xs leading-relaxed text-[#e6d8b8]">One Summer’s Day（あの夏へ）<br/>久石让 作曲 · Guillaume Masson 演奏</p>
    <div className="mt-4 flex flex-wrap gap-2">
      <button autoFocus onClick={onReplayAll} className="cursor-pointer rounded-full bg-[#f5deb3] px-3 py-2 text-sm text-[#30251d] outline-offset-4 focus-visible:outline-2 focus-visible:outline-[#fff3d6]">从头重温（第一幕→第三幕）</button>
      <button onClick={onReplayAct} className="cursor-pointer rounded-full border border-[#e6d8b8] px-3 py-2 text-sm outline-offset-4 focus-visible:outline-2 focus-visible:outline-[#fff3d6]">重温本幕</button>
    </div>
  </section>
}
