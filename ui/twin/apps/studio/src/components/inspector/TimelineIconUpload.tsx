import { useState } from 'react'

import { saveBlobFile } from '@/store/blob-storage'

function isImageUrl(value: string): boolean {
  return /^(https?:|data:image\/|blob:|\/|\.\/)/i.test(value.trim())
}

function ClockPreview() {
  return (
    <svg viewBox="0 0 32 32" className="size-8 text-sky-300" aria-hidden="true">
      <circle cx="16" cy="16" r="12" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M16 9v7l4.5 3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M16 4.5v2M27.5 16h-2M16 27.5v-2M4.5 16h2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  )
}

export function TimelineIconUpload({
  label,
  value,
  onChange,
  locale = 'zh-CN',
  kind = 'icon',
  showDefaultClock = false,
}: {
  label?: string
  value?: string
  onChange: (next: string) => void
  locale?: string
  kind?: 'icon' | 'image'
  showDefaultClock?: boolean
}) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const raw = (value ?? '').trim()
  const uploaded = isImageUrl(raw) ? raw : ''
  const hasUploaded = Boolean(uploaded)
  const [dragOver, setDragOver] = useState(false)
  const upload = async (file: File | undefined) => {
    if (!file) return
    const key = `timeline-${kind}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
    const url = await saveBlobFile(key, file)
    onChange(url)
  }
  return (
    <div className="space-y-1.5">
      {label ? <div className="break-words text-[10px] leading-3 text-slate-400" title={label}>{label}</div> : null}
      <label
        onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => { e.preventDefault(); setDragOver(false); void upload(e.dataTransfer.files?.[0]) }}
        className={`flex min-h-14 cursor-pointer flex-col items-center justify-center gap-1 rounded border border-dashed px-2 py-1.5 text-center transition-colors ${
          dragOver ? 'border-sky-400 bg-sky-500/10 text-sky-300' : 'border-slate-700 bg-slate-950 text-slate-400 hover:border-sky-500 hover:text-sky-300'
        }`}
      >
        {hasUploaded ? (
          <img src={uploaded} alt="" className="h-8 max-w-full rounded object-contain" />
        ) : showDefaultClock ? (
          <ClockPreview />
        ) : null}
        <span className="text-[10px] leading-3">
          {kind === 'icon'
            ? L('拖拽图标到此处或点击上传', 'Drop icon here or click to upload')
            : L('拖拽图片到此处或点击上传', 'Drop image here or click to upload')}
        </span>
        <span className="text-[9px] leading-3 text-slate-500">{L('支持 PNG / JPG / SVG / GIF', 'Supports PNG / JPG / SVG / GIF')}</span>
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
