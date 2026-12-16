import { Film, Pause, Play, Plus, Trash2, X } from 'lucide-react'

import { useStudioStore } from '@/store/studio-store'

export function AnimationTimeline() {
  const doc = useStudioStore((s) => s.document)
  const selectedId = useStudioStore((s) => s.selectedId)
  const animationOpen = useStudioStore((s) => s.animationOpen)
  const animationPlaying = useStudioStore((s) => s.animationPlaying)
  const animationTime = useStudioStore((s) => s.animationTime)

  const setAnimationOpen = useStudioStore((s) => s.setAnimationOpen)
  const toggleAnimationPlaying = useStudioStore((s) => s.toggleAnimationPlaying)
  const setAnimationTime = useStudioStore((s) => s.setAnimationTime)
  const addAnimationTrack = useStudioStore((s) => s.addAnimationTrack)
  const updateAnimationTrack = useStudioStore((s) => s.updateAnimationTrack)
  const deleteAnimationTrack = useStudioStore((s) => s.deleteAnimationTrack)
  const updateEnvironment3D = useStudioStore((s) => s.updateEnvironment3D)

  if (!animationOpen || doc.mode !== '3d') return null

  const tracks = doc.animations ?? []
  const explode = doc.environment3d.explodeFactor ?? 0

  return (
    <div className="flex h-44 shrink-0 flex-col border-t border-slate-800 bg-slate-900/95 text-xs">
      <div className="flex items-center justify-between border-b border-slate-800 px-3 py-1.5">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5 font-medium text-sky-400">
            <Film className="size-3.5" /> 动画时间轴 & 爆炸分解
          </span>
          <button
            type="button"
            onClick={toggleAnimationPlaying}
            className={`flex items-center gap-1 rounded px-2 py-0.5 font-medium ${
              animationPlaying ? 'bg-amber-500 text-slate-950' : 'bg-sky-600 text-white hover:bg-sky-500'
            }`}
          >
            {animationPlaying ? <Pause className="size-3" /> : <Play className="size-3" />}
            {animationPlaying ? '暂停' : '播放'}
          </button>
          <label className="flex items-center gap-1.5 text-[11px] text-slate-400">
            <span>时间轴 {animationTime.toFixed(1)}s</span>
            <input
              type="range"
              min={0}
              max={10}
              step={0.1}
              value={animationTime}
              onChange={(e) => setAnimationTime(Number(e.target.value))}
              className="w-28 accent-sky-500"
            />
          </label>
          <label className="flex items-center gap-1.5 text-[11px] text-amber-300">
            <span>一键爆炸 {Math.round(explode * 100)}%</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={explode}
              onChange={(e) => updateEnvironment3D({ explodeFactor: Number(e.target.value) })}
              className="w-24 accent-amber-500"
            />
          </label>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!selectedId}
            onClick={() => selectedId && addAnimationTrack(selectedId)}
            className="flex items-center gap-1 rounded border border-sky-500/60 bg-sky-500/15 px-2 py-0.5 text-sky-300 hover:bg-sky-500/25 disabled:opacity-40"
          >
            <Plus className="size-3" /> 为选中节点添加动画轨道
          </button>
          <button
            type="button"
            onClick={() => setAnimationOpen(false)}
            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="size-3.5" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-2">
        {tracks.length === 0 ? (
          <div className="flex h-full items-center justify-center text-slate-500">
            选中任意 3D 节点后点击右上角「为选中节点添加动画轨道」，或拖动上方「一键爆炸」滑块体验设备分解动画。
          </div>
        ) : (
          <div className="space-y-1.5">
            {tracks.map((track) => (
              <div
                key={track.id}
                className="flex flex-wrap items-center gap-2 rounded border border-slate-800 bg-slate-950/80 px-2.5 py-1.5"
              >
                <span className="w-40 truncate font-medium text-slate-200">{track.name}</span>
                <select
                  value={track.property}
                  onChange={(e) =>
                    updateAnimationTrack(track.id, {
                      property: e.target.value as typeof track.property,
                    })
                  }
                  className="rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-[11px] text-slate-200"
                >
                  <option value="rotationY">绕 Y 轴旋转</option>
                  <option value="positionY">沿 Y 轴升降</option>
                  <option value="scale">整体缩放</option>
                </select>
                <label className="flex items-center gap-1 text-[11px] text-slate-400">
                  起始
                  <input
                    type="number"
                    step={0.5}
                    value={track.from}
                    onChange={(e) => updateAnimationTrack(track.id, { from: Number(e.target.value) })}
                    className="w-14 rounded border border-slate-700 bg-slate-900 px-1 py-0.5 text-slate-100"
                  />
                </label>
                <label className="flex items-center gap-1 text-[11px] text-slate-400">
                  目标
                  <input
                    type="number"
                    step={0.5}
                    value={track.to}
                    onChange={(e) => updateAnimationTrack(track.id, { to: Number(e.target.value) })}
                    className="w-14 rounded border border-slate-700 bg-slate-900 px-1 py-0.5 text-slate-100"
                  />
                </label>
                <label className="flex items-center gap-1 text-[11px] text-slate-400">
                  时长(s)
                  <input
                    type="number"
                    step={0.5}
                    min={0.5}
                    value={track.duration}
                    onChange={(e) =>
                      updateAnimationTrack(track.id, { duration: Math.max(0.5, Number(e.target.value)) })
                    }
                    className="w-12 rounded border border-slate-700 bg-slate-900 px-1 py-0.5 text-slate-100"
                  />
                </label>
                <label className="flex items-center gap-1 text-[11px] text-slate-300">
                  <input
                    type="checkbox"
                    checked={track.loop}
                    onChange={(e) => updateAnimationTrack(track.id, { loop: e.target.checked })}
                  />
                  循环
                </label>
                <button
                  type="button"
                  onClick={() => deleteAnimationTrack(track.id)}
                  className="ml-auto rounded p-1 text-slate-500 hover:text-red-400"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
