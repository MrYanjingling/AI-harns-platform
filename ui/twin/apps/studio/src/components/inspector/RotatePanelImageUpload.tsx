import { useState } from 'react'
import { saveBlobFile } from '@/store/blob-storage'

function isImageUrl(value: string): boolean {
  return /^(https?:|data:image\/|blob:|\/|\.\/)/i.test(value.trim())
}

export function RotatePanelImageUpload({
  label,
  value,
  onChange,
  locale = 'zh-CN',
  kind = 'image',
}: {
  label?: string
  value?: string
  onChange: (next: string) => void
  locale?: string
  kind?: 'icon' | 'image'
}) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const raw = (value ?? '').trim()
  const uploaded = isImageUrl(raw) ? raw : ''
  const hasUploaded = Boolean(uploaded)
  const [dragOver, setDragOver] = useState(false)
  const upload = async (file: File | undefined) => {
    if (!file) return
    const key = `rotate-panel-${kind}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
    const url = await saveBlobFile(key, file)
    onChange(url)
  }
  return (
    <div className="space-y-1.5">
      {label ? <div className="text-[10px] text-slate-400">{label}</div> : null}
      <label
        onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => { e.preventDefault(); setDragOver(false); void upload(e.dataTransfer.files?.[0]) }}
        className={`flex min-h-14 cursor-pointer flex-col items-center justify-center gap-1 rounded border border-dashed px-2 py-1.5 text-center transition-colors ${
          dragOver ? 'border-sky-400 bg-sky-500/10 text-sky-300' : 'border-slate-700 bg-slate-950 text-slate-400 hover:border-sky-500 hover:text-sky-300'
        }`}
      >
        {hasUploaded ? (
          <img src={uploaded} alt="" className="h-10 max-w-full rounded object-contain" />
        ) : null}
        {kind === 'icon' || !hasUploaded ? (
          <span className="text-[10px]">
            {kind === 'icon' ? L('拖拽图标到此处或点击上传', 'Drop icon here or click to upload') : L('拖拽图片到此处或点击上传', 'Drop image here or click to upload')}
          </span>
        ) : null}
        <span className="text-[9px] text-slate-500">
          {kind === 'icon' || !hasUploaded
            ? L('支持 PNG / JPG / SVG / GIF', 'Supports PNG / JPG / SVG / GIF')
            : L('点击或拖拽替换图片', 'Click or drag to replace image')}
        </span>
        <input type="file" accept="image/*" className="hidden" onChange={(e) => { void upload(e.target.files?.[0]); e.target.value = '' }} />
      </label>
      {hasUploaded ? (
        <button
          type="button"
          onClick={() => onChange('')}
          className="rounded border border-slate-700/80 bg-slate-950 px-2 py-0.5 text-[10px] text-slate-400 hover:border-rose-500/60 hover:text-rose-300"
        >
          {kind === 'icon' ? L('清除图标', 'Clear Icon') : L('清除图片', 'Clear Image')}
        </button>
      ) : null}
    </div>
  )
}
