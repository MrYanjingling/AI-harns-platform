import { Loader2, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'

import { CategoryCombobox } from '@/components/ResourceCategoryCombobox'
import { toast } from '@/components/ToastHost'
import { useResourceStore } from '@/store/resource-store'
import { useStudioStore } from '@/store/studio-store'

import type { CustomProperty, Node2D, NodeAnimation } from '@twin-studio/schema'

function collectSelectedNodes(): Node2D[] {
  const state = useStudioStore.getState()
  const ids = state.selectedIds.length > 0
    ? state.selectedIds
    : state.selectedId
      ? [state.selectedId]
      : []
  if (ids.length === 0) return []
  const picked = new Set(ids)
  let added = true
  while (added) {
    added = false
    for (const node of state.document.nodes2d) {
      if (node.parentId && picked.has(node.parentId) && !picked.has(node.id)) {
        picked.add(node.id)
        added = true
      }
    }
  }
  return state.document.nodes2d.filter((node) => picked.has(node.id))
}

function collectCustomProperties(nodes: Node2D[]): CustomProperty[] {
  const map = new Map<string, CustomProperty>()
  for (const node of nodes) {
    for (const item of node.customProperties ?? []) {
      if (item.key) map.set(item.key, structuredClone(item))
    }
  }
  return [...map.values()]
}

function collectAnimations(nodes: Node2D[]): NodeAnimation[] {
  const map = new Map<string, NodeAnimation>()
  for (const node of nodes) {
    for (const item of node.animations ?? []) {
      const key = item.id || item.name
      if (key) map.set(key, structuredClone(item))
    }
  }
  return [...map.values()]
}

export function ConvertToIconDialog({
  open,
  onClose,
}: {
  open: boolean
  onClose: () => void
}) {
  const categories = useResourceStore((s) => s.categories)
  const assets = useResourceStore((s) => s.assets)
  const syncCategoriesFromBackend = useResourceStore((s) => s.syncCategoriesFromBackend)
  const saveAssetFromNodes = useResourceStore((s) => s.saveAssetFromNodes)
  const [name, setName] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [categoryName, setCategoryName] = useState('')
  const [description, setDescription] = useState('')
  const [saving, setSaving] = useState(false)
  const categoryOptions = useMemo(() => {
    const merged = new Map<string, { id: string; name: string; description: string }>()
    for (const item of categories) {
      if (item.name) merged.set(item.name.trim().toLowerCase(), { ...item })
    }
    for (const asset of assets) {
      const name = asset.category?.trim()
      if (!name) continue
      const key = name.toLowerCase()
      if (!merged.has(key)) {
        merged.set(key, { id: `local-cat-${name}`, name, description: '' })
      }
    }
    return [...merged.values()]
  }, [categories, assets])

  useEffect(() => {
    if (!open) return
    const nodes = collectSelectedNodes()
    const symbolCount = useResourceStore
      .getState()
      .assets.filter((asset) => asset.kind === 'symbol').length
    setName(
      nodes.length === 1 && nodes[0]?.name.trim()
        ? nodes[0].name.trim()
        : `自定义图标 ${symbolCount + 1}`,
    )
    setCategoryId('')
    setCategoryName('')
    setDescription('')
    void syncCategoriesFromBackend()
  }, [open, syncCategoriesFromBackend])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !saving) {
        event.preventDefault()
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, saving, onClose])

  if (!open || typeof document === 'undefined') return null

  const handleSave = async () => {
    if (saving) return
    const iconName = name.trim()
    if (!iconName) {
      toast.warning('请输入图标名称')
      return
    }
    const trimmedCategoryName = categoryName.trim()
    if (!categoryId && !trimmedCategoryName) {
      toast.warning('请选择或输入所属分类')
      return
    }
    const nodes = collectSelectedNodes()
    if (nodes.length === 0) {
      toast.warning('请先选择要转为图标的组件')
      return
    }
    const pickedIds = new Set(nodes.map((node) => node.id))
    const minX = Math.min(...nodes.map((node) => node.x))
    const minY = Math.min(...nodes.map((node) => node.y))
    const maxX = Math.max(...nodes.map((node) => node.x + node.width))
    const maxY = Math.max(...nodes.map((node) => node.y + node.height))
    const normalized = nodes.map((node) => ({
      ...structuredClone(node),
      x: node.x - minX,
      y: node.y - minY,
      parentId: node.parentId && pickedIds.has(node.parentId) ? node.parentId : null,
    }))
    setSaving(true)
    try {
      const created = await saveAssetFromNodes({
        kind: 'symbol',
        name: iconName,
        categoryId: categoryId || undefined,
        category: trimmedCategoryName || '场景沉淀',
        description: description.trim(),
        canvasMode: '2d',
        width: Math.max(20, Math.ceil(maxX - minX)),
        height: Math.max(20, Math.ceil(maxY - minY)),
        nodes2d: normalized,
        dataBindings: collectCustomProperties(nodes),
        animBindings: collectAnimations(nodes),
      })
      toast.success(`已将「${created.name}」保存到图标库`)
      onClose()
    } catch (error) {
      toast.warning(error instanceof Error ? error.message : '保存到图标库失败')
    } finally {
      setSaving(false)
    }
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs dark:bg-slate-950/75"
      onClick={() => {
        if (!saving) onClose()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="创建图标"
        className="modal-form-surface w-full max-w-[380px] overflow-hidden rounded-xl border border-border bg-surface text-xs text-fg shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 pt-3.5 pb-1">
          <div>
            <div className="text-sm font-semibold text-fg">创建图标</div>
            <div className="mt-0.5 text-[11px] text-muted">将选中的组件保存为图标库资产</div>
          </div>
          <button
            type="button"
            disabled={saving}
            title="关闭"
            onClick={onClose}
            className="rounded-md p-1 text-muted hover:bg-surface-2 hover:text-fg disabled:opacity-50"
          >
            <X className="size-4" />
          </button>
        </div>
        <div className="space-y-3 px-4 py-3">
          <label className="block space-y-1.5">
            <span className="text-[11px] font-medium text-fg">
              资源名称 <span className="text-danger">*</span>
            </span>
            <input
              autoFocus
              value={name}
              disabled={saving}
              onChange={(event) => setName(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') void handleSave()
              }}
              placeholder="请输入图标名称"
              className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-xs text-fg outline-none focus:border-primary disabled:opacity-60"
            />
          </label>
          <div className="space-y-1.5">
            <span className="block text-[11px] font-medium text-fg">
              所属分类 <span className="text-danger">*</span>
            </span>
            <CategoryCombobox
              categories={categoryOptions}
              categoryId={categoryId}
              categoryName={categoryName}
              onChange={({ categoryId: nextId, categoryName: nextName }) => {
                setCategoryId(nextId.startsWith('local-cat-') ? '' : nextId)
                setCategoryName(nextName)
              }}
            />
          </div>
          <label className="block space-y-1.5">
            <span className="text-[11px] font-medium text-fg">描述（可选）</span>
            <textarea
              rows={2}
              value={description}
              disabled={saving}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="输入图标用途或备注说明…"
              className="w-full resize-none rounded-lg border border-border bg-bg px-3 py-2 text-xs text-fg outline-none focus:border-primary disabled:opacity-60"
            />
          </label>
        </div>
        <div className="flex items-center justify-end gap-2 border-t border-border px-4 py-3">
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="rounded-lg border border-border bg-surface-2 px-3 py-1.5 font-medium text-muted hover:text-fg disabled:opacity-60"
          >
            取消
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave()}
            className="inline-flex items-center gap-1 rounded-lg bg-primary px-3.5 py-1.5 font-medium text-primary-fg hover:bg-primary-hover disabled:opacity-60"
          >
            {saving ? <Loader2 className="size-3.5 animate-spin" /> : null}
            {saving ? '保存中…' : '保存'}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
