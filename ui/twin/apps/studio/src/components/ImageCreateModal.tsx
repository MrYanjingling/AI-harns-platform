import { Upload, X } from 'lucide-react'
import { useEffect, useState } from 'react'

import { uploadRemoteFile } from '@/api/resource-api'
import { CategoryCombobox } from '@/components/ResourceCategoryCombobox'
import { toast } from '@/components/ToastHost'
import { useResourceStore } from '@/store/resource-store'

function readFileAsDataUrl(file: File): Promise<string | null> {
  return new Promise((resolve) => {
    const reader = new FileReader()
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : null)
    reader.onerror = () => resolve(null)
    reader.readAsDataURL(file)
  })
}

function readImageDimensions(url: string): Promise<{ width: number; height: number } | null> {
  return new Promise((resolve) => {
    const image = new Image()
    image.onload = () => {
      const width = image.naturalWidth || image.width
      const height = image.naturalHeight || image.height
      resolve(width > 0 && height > 0 ? { width, height } : null)
    }
    image.onerror = () => resolve(null)
    image.src = url
  })
}

export function ImageCreateModal({
  open,
  onClose,
  onCreated,
}: {
  open: boolean
  onClose: () => void
  onCreated?: () => void
}) {
  const categories = useResourceStore((s) => s.categories)
  const assets = useResourceStore((s) => s.assets)
  const syncCategoriesFromBackend = useResourceStore((s) => s.syncCategoriesFromBackend)
  const createAssetRemote = useResourceStore((s) => s.createAssetRemote)

  const [name, setName] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [categoryName, setCategoryName] = useState('')
  const [description, setDescription] = useState('')
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [imageSize, setImageSize] = useState<{ width: number; height: number } | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    setName('')
    setCategoryId('')
    setCategoryName('')
    setDescription('')
    setImageFile(null)
    setImagePreview(null)
    setImageSize(null)
    setSaving(false)
    void syncCategoriesFromBackend()
  }, [open, syncCategoriesFromBackend])

  useEffect(() => {
    return () => {
      if (imagePreview) URL.revokeObjectURL(imagePreview)
    }
  }, [imagePreview])

  if (!open) return null

  const imageCount = assets.filter((a) => a.kind === 'image').length

  const handleSubmit = async () => {
    if (saving) return
    const trimmedCatName = categoryName.trim()
    if (!categoryId && !trimmedCatName) {
      toast.warning('请选择或输入所属分类')
      return
    }
    if (!imageFile) {
      toast.warning('请上传图片文件')
      return
    }
    setSaving(true)
    let uploadFallback = false
    try {
      let imageFilePath: string | undefined
      let imageUrl: string | undefined
      try {
        const info = await uploadRemoteFile(imageFile, 'image')
        imageFilePath = info.path
        imageUrl = info.url
      } catch {
        const fallback = await readFileAsDataUrl(imageFile)
        if (!fallback) {
          toast.warning('读取图片失败，请重新选择')
          return
        }
        imageUrl = fallback
        uploadFallback = true
      }
      const title = name.trim() || `新建图片 ${imageCount + 1}`
      const detectedSize =
        imageSize ?? (imagePreview ? await readImageDimensions(imagePreview) : null)
      const { asset: created, synced } = await createAssetRemote('image', title, {
        categoryId: categoryId || undefined,
        categoryName: trimmedCatName || undefined,
        description: description.trim(),
        canvasMode: '2d',
        ...(imageFilePath ? { imageFilePath } : {}),
        ...(imageUrl ? { imageUrl } : {}),
        ...(detectedSize ? { width: detectedSize.width, height: detectedSize.height } : {}),
      })
      onCreated?.()
      onClose()
      if (synced) {
        toast.success(`创建成功「${created.name}」`)
      } else {
        toast.warning(`已本地创建「${created.name}」，后端未同步`)
        if (uploadFallback) toast.warning('图片已保存在本地，尚未上传到服务端')
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[360px] rounded-xl border border-border bg-surface text-xs text-fg shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 pt-3.5 pb-1">
          <div className="text-sm font-semibold text-fg">新建图片</div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-muted hover:bg-surface-2 hover:text-fg"
          >
            <X className="size-4" />
          </button>
        </div>
        <div className="space-y-3 px-4 py-3">
          <label className="block space-y-1.5">
            <span className="text-[11px] font-medium text-fg">资源名称</span>
            <input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void handleSubmit()
                if (e.key === 'Escape') onClose()
              }}
              placeholder={`例如：新建图片 ${imageCount + 1}`}
              className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-xs text-fg outline-none focus:border-primary"
            />
          </label>

          <div className="space-y-1.5">
            <span className="block text-[11px] font-medium text-fg">
              所属分类 <span className="text-danger">*</span>
            </span>
            <CategoryCombobox
              categories={categories}
              categoryId={categoryId}
              categoryName={categoryName}
              onChange={({ categoryId: nextId, categoryName: nextName }) => {
                setCategoryId(nextId)
                setCategoryName(nextName)
              }}
            />
          </div>

          <div className="space-y-1.5">
            <span className="block text-[11px] font-medium text-fg">
              图片文件 <span className="text-danger">*</span>
            </span>
            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-border bg-bg px-3 py-2.5 text-xs text-muted transition hover:border-primary hover:text-fg">
              <Upload className="size-4 shrink-0 text-primary" />
              <span className="min-w-0 flex-1 truncate">{imageFile ? imageFile.name : '点击选择图片上传'}</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  e.target.value = ''
                  if (!file) return
                  if (!file.type.startsWith('image/')) {
                    toast.warning('请选择图片文件')
                    return
                  }
                  const previewUrl = URL.createObjectURL(file)
                  setImageFile(file)
                  setImagePreview(previewUrl)
                  setImageSize(null)
                  void readImageDimensions(previewUrl).then((dimensions) => {
                    if (dimensions) setImageSize(dimensions)
                  })
                }}
              />
            </label>
            {imagePreview ? (
              <div className="overflow-hidden rounded-lg border border-border bg-surface-2 p-1.5">
                <img src={imagePreview} alt="图片预览" className="mx-auto max-h-32 object-contain" />
              </div>
            ) : null}
          </div>

          <label className="block space-y-1.5">
            <span className="text-[11px] font-medium text-fg">描述（可选）</span>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="输入图片用途或备注说明…"
              className="w-full resize-none rounded-lg border border-border bg-bg px-3 py-2 text-xs text-fg outline-none focus:border-primary"
            />
          </label>
        </div>
        <div className="flex items-center justify-end gap-2 px-4 pt-1 pb-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-border bg-surface-2 px-3 py-1.5 font-medium text-muted hover:text-fg"
          >
            取消
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSubmit()}
            className="rounded-lg bg-primary px-3.5 py-1.5 font-medium text-primary-fg hover:bg-primary-hover disabled:opacity-60"
          >
            {saving ? '保存中…' : '保存'}
          </button>
        </div>
      </div>
    </div>
  )
}
