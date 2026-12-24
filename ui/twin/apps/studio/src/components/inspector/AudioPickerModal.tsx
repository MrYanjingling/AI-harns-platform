import { FolderOpen, Music, Search, Upload, X } from 'lucide-react'
import { useEffect, useMemo, useState, type DragEvent } from 'react'
import { createPortal } from 'react-dom'

import { uploadToBackend } from '@/api/upload'
import { resolveBlobUrl } from '@/store/blob-storage'
import { useStudioStore } from '@/store/studio-store'

const AUDIO_LIBRARY_KEY = 'twin-studio:audio-library:v1'

interface AudioLibraryMeta {
  id: string
  name: string
  blobKey?: string
  url?: string
}

interface AudioItem {
  id: string
  name: string
  url: string
}

function readLibraryMeta(): AudioLibraryMeta[] {
  try {
    const raw = window.localStorage.getItem(AUDIO_LIBRARY_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (item): item is AudioLibraryMeta =>
        Boolean(item) &&
        typeof item.id === 'string' &&
        typeof item.name === 'string' &&
        (typeof item.blobKey === 'string' || typeof item.url === 'string'),
    )
  } catch {
    return []
  }
}

function writeLibraryMeta(list: AudioLibraryMeta[]) {
  try {
    window.localStorage.setItem(AUDIO_LIBRARY_KEY, JSON.stringify(list))
  } catch {
    // ignore storage quota errors
  }
}

async function saveAudioToLibrary(file: File): Promise<AudioItem | null> {
  const url = await uploadToBackend(file, 'resource')
  if (!url) return null
  const id = `audio-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
  const name = file.name.replace(/\.[^.]+$/, '') || file.name || '音频文件'
  const meta = [{ id, name, url }, ...readLibraryMeta().filter((item) => item.url !== url)]
  writeLibraryMeta(meta.slice(0, 200))
  return { id, name, url }
}

export function AudioPickerModal({
  open,
  locale = 'zh-CN',
  value,
  onClose,
  onSelect,
}: {
  open: boolean
  locale?: string
  value?: string
  onClose: () => void
  onSelect: (url: string, name?: string) => void
}) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const [query, setQuery] = useState('')
  const [dragOver, setDragOver] = useState(false)
  const [libraryItems, setLibraryItems] = useState<AudioItem[]>([])
  const sceneNodes = useStudioStore((s) => s.document.nodes2d)

  useEffect(() => {
    if (!open) return
    let alive = true
    const load = async () => {
      const metas = readLibraryMeta()
      const resolved = await Promise.all(
        metas.map(async (meta) => {
          const url = meta.url || (meta.blobKey ? await resolveBlobUrl(meta.blobKey) : null)
          return url ? { id: meta.id, name: meta.name, url } : null
        }),
      )
      if (!alive) return
      setLibraryItems(resolved.filter((item): item is AudioItem => item !== null))
    }
    void load()
    return () => {
      alive = false
    }
  }, [open])

  const sceneAudio = useMemo(
    () =>
      sceneNodes
        .filter((n) => n.type === 'audio2d' && Boolean(n.mediaUrl))
        .map((n) => ({ id: `scene-${n.id}`, name: n.text?.trim() || n.name, url: n.mediaUrl! })),
    [sceneNodes],
  )
  const allItems = useMemo(() => {
    const seen = new Set<string>()
    const out: AudioItem[] = []
    for (const item of [...libraryItems, ...sceneAudio]) {
      if (seen.has(item.url)) continue
      seen.add(item.url)
      out.push(item)
    }
    return out
  }, [libraryItems, sceneAudio])

  const q = query.trim().toLowerCase()
  const filtered = allItems.filter((item) => !q || item.name.toLowerCase().includes(q) || item.url.toLowerCase().includes(q))

  if (!open || typeof document === 'undefined') return null

  const uploadFile = async (file: File | undefined) => {
    if (!file) return
    const item = await saveAudioToLibrary(file)
    if (!item) return
    setLibraryItems((prev) => [item, ...prev.filter((it) => it.id !== item.id)])
    onSelect(item.url, item.name)
    onClose()
  }

  return createPortal(
    <div
      className="designer-shell fixed inset-0 z-[9998] flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs dark:bg-slate-950/75"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="flex h-[600px] w-full max-w-[820px] flex-col overflow-hidden rounded-xl border border-slate-700 bg-slate-900 text-xs text-slate-200 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 bg-slate-950/60 px-4 py-2.5">
          <div className="flex items-center gap-2">
            <Music className="size-4 text-sky-400" />
            <span className="text-sm font-medium text-slate-100">{L('资源库 · 文件库', 'Resource Library · File Library')}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="space-y-2 border-b border-slate-800 p-3">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-slate-500" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={L('搜索资源库文件…', 'Search library files…')}
              className="w-full rounded border border-slate-700 bg-slate-900 py-1 pr-2 pl-7 text-[11px] text-slate-100 outline-none focus:border-sky-500"
            />
          </div>
          <label
            onDragOver={(e) => {
              e.preventDefault()
              setDragOver(true)
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault()
              setDragOver(false)
              void uploadFile(e.dataTransfer.files?.[0])
            }}
            className={`flex cursor-pointer items-center justify-center gap-1.5 rounded border border-dashed px-2 py-2 text-[11px] transition ${
              dragOver
                ? 'border-sky-400 bg-sky-500/10 text-sky-300'
                : 'border-slate-700 bg-slate-950/60 text-slate-400 hover:border-sky-500 hover:text-sky-300'
            }`}
          >
            <Upload className="size-3.5" />
            {L('上传文件或拖拽到此处', 'Upload a file or drop here')}
            <input
              type="file"
              accept="audio/*"
              className="hidden"
              onChange={(e) => {
                void uploadFile(e.target.files?.[0])
                e.target.value = ''
              }}
            />
          </label>
        </div>

        <div className="flex-1 overflow-y-auto p-3">
          <h3 className="mb-2 text-[11px] font-medium text-sky-400">
            {L('文件列表', 'File List')} ({filtered.length})
          </h3>
          {filtered.length === 0 ? (
            <div className="py-12 text-center text-[11px] text-slate-500">
              {L('文件库暂无文件，请上传文件', 'No files in the library, please upload one')}
            </div>
          ) : (
            <div className="space-y-1.5">
              {filtered.map((item) => {
                const active = value === item.url
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelect(item.url, item.name)
                      onClose()
                    }}
                    className={`flex w-full items-center gap-2 rounded-lg border px-2.5 py-2 text-left transition ${
                      active
                        ? 'border-sky-400 bg-sky-500/15 text-sky-100'
                        : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-sky-500 hover:bg-slate-800'
                    }`}
                  >
                    <Music className="size-4 shrink-0 text-sky-400" />
                    <span className="min-w-0 flex-1 truncate text-[11px]">{item.name}</span>
                    <span className="max-w-[45%] truncate font-mono text-[9px] text-slate-500">{item.url}</span>
                  </button>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  )
}

export function AudioPickerField({
  label,
  value,
  locale = 'zh-CN',
  onChange,
}: {
  label: string
  value: string
  locale?: string
  onChange: (next: string) => void
}) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const [open, setOpen] = useState(false)
  const [dragOver, setDragOver] = useState(false)

  const handleDrop = async (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files?.[0]
    if (!file) return
    const item = await saveAudioToLibrary(file)
    if (!item) return
    onChange(item.url)
  }

  return (
    <div className="space-y-1">
      <div className="text-[10px] text-slate-400">{label}</div>
      <div
        onDragOver={(e) => {
          e.preventDefault()
          setDragOver(true)
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => void handleDrop(e)}
        className={`flex items-center gap-1 rounded border transition ${
          dragOver ? 'border-sky-400 bg-sky-500/10' : 'border-slate-700 bg-slate-950'
        }`}
      >
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={L('输入音频地址，或点击右侧从文件库选择', 'Enter audio URL, or pick from the file library')}
          className="min-w-0 flex-1 bg-transparent px-2 py-1 text-xs text-slate-100 outline-none"
        />
        <button
          type="button"
          title={L('从文件库选择', 'Pick from file library')}
          onClick={() => setOpen(true)}
          className="flex h-7 w-7 shrink-0 items-center justify-center border-l border-slate-700 text-sky-300 hover:bg-slate-800"
        >
          <FolderOpen className="size-3.5" />
        </button>
      </div>
      <AudioPickerModal
        open={open}
        locale={locale}
        value={value}
        onClose={() => setOpen(false)}
        onSelect={(url) => onChange(url)}
      />
    </div>
  )
}
