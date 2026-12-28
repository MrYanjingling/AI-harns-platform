import {
  Check,
  ChevronDown,
  ChevronRight,
  Code2,
  Copy,
  ImagePlus,
  Loader2,
  Paperclip,
  Play,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState, type DragEvent } from 'react'
import { createPortal } from 'react-dom'

import {
  chatWithAssistant,
  deleteAssistantDocument,
  uploadAssistantDocuments,
  uploadAssistantImages,
  type AIAsset,
  type AIChatAttachment,
  type AIChatClarification,
  type AIChatMessage,
  type AIChatResponse,
  type AIPendingTool,
  type AIToolApproval,
} from '@/api/ai-api'
import { showErrorToast, toast } from '@/components/ToastHost'
import {
  applyCanvasAIActions,
  extractActionsFromReplyText,
  formatAIActionsPreviewJSON,
  normalizeAIActions,
  summarizeAIAction,
  type CanvasAIAction,
} from '@/store/ai-canvas-actions'
import { useResourceStore } from '@/store/resource-store'
import { useStudioStore } from '@/store/studio-store'

const SESSION_KEY_PREFIX = 'twin-studio:ai:assistant:session:'
const ATTACHMENTS_KEY_PREFIX = 'twin-studio:ai:assistant:attachments:'
const LEGACY_SESSION_KEY = 'twin-studio:ai:assistant:session'
const LEGACY_ATTACHMENTS_KEY = 'twin-studio:ai:assistant:attachments'
const MAX_FILES = 5
const MAX_FILE_BYTES = 10 << 20
const MAX_TOTAL_BYTES = 50 << 20
const FILE_ACCEPT =
  '.txt,.log,.json,.yaml,.yml,.csv,.md,.xml,.doc,.docx,.xls,.xlsx,.pdf,text/*,application/msword,application/vnd.ms-excel,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
const ACCEPTED_FILE = /\.(txt|log|json|ya?ml|csv|md|xml|doc|docx|xls|xlsx|pdf)$/i

const RECOMMENDATIONS = {
  scene: [
    '你能帮我做什么？',
    '如何配置数据源？',
    '如何把数据集绑定到画布组件？',
    '如何配置设备反控？',
  ],
  icon: [
    '生成一个带水影、阀门开关控制水流且含冷水(蓝)/温水(红)双状态的水管图标',
    '生成一个外壳静止、内部扇叶在 running=true 时旋转的风机图标',
    '为当前图标添加运行与告警状态',
    '如何配置图标的数据驱动动画？',
  ],
  panel: [
    '帮我设计一个设备监控面板',
    '如何绑定设备测点到面板？',
    '为面板添加告警状态样式',
    '优化当前面板布局',
  ],
} as const

interface UIUserImage {
  fileId?: string
  url?: string
  name?: string
}

interface UIMessage extends AIChatMessage {
  files?: string[]
  images?: UIUserImage[]
  assets?: AIAsset[]
  actions?: CanvasAIAction[]
  actionsApplied?: boolean
  clarification?: AIChatClarification
  clarificationAnswered?: boolean
}

function isAcceptedFile(file: File): boolean {
  return ACCEPTED_FILE.test(file.name) || file.type.startsWith('text/')
}

function formatBytes(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '0 B'
  if (value < 1024) return `${value} B`
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`
  return `${(value / 1024 / 1024).toFixed(1)} MB`
}

export function clearAssistantSessions(): void {
  if (typeof window === 'undefined') return
  try {
    const keys: string[] = []
    for (let index = 0; index < window.sessionStorage.length; index += 1) {
      const key = window.sessionStorage.key(index)
      if (
        !key ||
        !(
          key.startsWith(SESSION_KEY_PREFIX) ||
          key.startsWith(ATTACHMENTS_KEY_PREFIX) ||
          key === LEGACY_SESSION_KEY ||
          key === LEGACY_ATTACHMENTS_KEY
        )
      ) {
        continue
      }
      keys.push(key)
    }
    keys.forEach((key) => window.sessionStorage.removeItem(key))
  } catch {
    // ignore storage errors
  }
}

function loadMessages(storageKey: string): UIMessage[] {
  try {
    const raw = window.sessionStorage.getItem(storageKey)
    if (!raw) return []
    const parsed = JSON.parse(raw) as UIMessage[]
    if (!Array.isArray(parsed)) return []
    return parsed.flatMap((item) => {
      if (!item || (item.role !== 'user' && item.role !== 'assistant') || typeof item.content !== 'string') {
        return []
      }
      let content = item.content
      let actions = Array.isArray(item.actions) ? normalizeAIActions(item.actions).actions : []
      if (item.role === 'assistant' && actions.length === 0) {
        const fallback = extractActionsFromReplyText(content)
        if (fallback.actions.length > 0) {
          content = fallback.cleanReply
          actions = fallback.actions
        }
      }
      return [
        {
          role: item.role,
          content,
          files: Array.isArray(item.files)
            ? item.files.filter((file): file is string => typeof file === 'string')
            : undefined,
          images: Array.isArray(item.images)
            ? item.images
                .filter((img): img is UIUserImage => Boolean(img) && typeof img === 'object')
                .map((img) => ({
                  fileId: typeof img.fileId === 'string' ? img.fileId : undefined,
                  url: typeof img.url === 'string' ? img.url : undefined,
                  name: typeof img.name === 'string' ? img.name : undefined,
                }))
            : undefined,
          assets: Array.isArray(item.assets)
            ? item.assets.filter(
                (asset): asset is AIAsset =>
                  Boolean(asset) && typeof asset === 'object' && typeof asset.url === 'string',
              )
            : undefined,
          actions: actions.length > 0 ? actions : undefined,
          actionsApplied: item.actionsApplied === true,
          clarification:
            item.clarification &&
            typeof item.clarification.question === 'string' &&
            Array.isArray(item.clarification.options)
              ? {
                  question: item.clarification.question,
                  options: item.clarification.options.filter(
                    (option): option is string => typeof option === 'string',
                  ),
                  allowCustom: item.clarification.allowCustom !== false,
                }
              : undefined,
          clarificationAnswered: item.clarificationAnswered === true,
        },
      ]
    })
  } catch {
    return []
  }
}

function loadAttachments(storageKey: string): AIChatAttachment[] {
  try {
    const raw = window.sessionStorage.getItem(storageKey)
    if (!raw) return []
    const parsed = JSON.parse(raw) as AIChatAttachment[]
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (item) =>
        item &&
        typeof item.id === 'string' &&
        typeof item.name === 'string' &&
        typeof item.textSize === 'number',
    )
  } catch {
    return []
  }
}

function ClarificationChoices({
  clarification,
  disabled,
  onChoose,
}: {
  clarification: AIChatClarification
  disabled: boolean
  onChoose: (value: string) => void
}) {
  const [customOpen, setCustomOpen] = useState(false)
  const [customValue, setCustomValue] = useState('')

  return (
    <div className="mt-2 border-t border-border/60 pt-2">
      <div className="flex flex-col gap-1.5">
        {clarification.options.map((option) => (
          <button
            key={option}
            type="button"
            disabled={disabled}
            onClick={() => onChoose(option)}
            className="w-full rounded-md border border-border bg-surface px-2.5 py-1.5 text-left text-[13px] leading-5 text-fg transition-colors hover:border-primary hover:bg-surface-2 disabled:pointer-events-none disabled:opacity-50"
          >
            {option}
          </button>
        ))}
        {clarification.allowCustom ? (
          customOpen ? (
            <div className="flex items-center gap-1.5">
              <input
                value={customValue}
                disabled={disabled}
                placeholder="输入自己的答案..."
                onChange={(event) => setCustomValue(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && customValue.trim() && !disabled) {
                    event.preventDefault()
                    onChoose(customValue.trim())
                  }
                }}
                className="min-w-0 flex-1 rounded-md border border-border-strong bg-surface-2 px-2.5 py-1.5 text-[13px] text-fg outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:opacity-50"
              />
              <button
                type="button"
                disabled={disabled || !customValue.trim()}
                onClick={() => customValue.trim() && onChoose(customValue.trim())}
                className="h-8 rounded-md bg-primary px-2.5 text-xs font-medium text-primary-fg transition-colors hover:bg-primary-hover disabled:opacity-50"
              >
                发送
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={disabled}
              onClick={() => setCustomOpen(true)}
              className="flex w-full items-center gap-1.5 rounded-md border border-dashed border-border bg-transparent px-2.5 py-1.5 text-left text-[13px] text-muted transition-colors hover:border-primary hover:text-fg disabled:pointer-events-none disabled:opacity-50"
            >
              输入自己的答案
            </button>
          )
        ) : null}
      </div>
    </div>
  )
}

function AIActionsDataBox({
  actions,
  applied,
  applying,
  editorKind,
  onApply,
}: {
  actions: CanvasAIAction[]
  applied: boolean
  applying: boolean
  editorKind: 'icon' | 'panel' | 'scene'
  onApply: () => void
}) {
  const [jsonExpanded, setJsonExpanded] = useState(true)
  const previewData = useMemo(
    () => formatAIActionsPreviewJSON(actions, editorKind),
    [actions, editorKind],
  )
  const formattedJSON = useMemo(() => JSON.stringify(previewData, null, 2), [previewData])
  const title =
    editorKind === 'icon'
      ? '图标配置 JSON（图元 · 状态 · 属性 · 动画）'
      : editorKind === 'panel'
        ? '面板配置 JSON（图元 · 状态 · 属性 · 动画）'
        : '画布配置 JSON'

  return (
    <div className="mt-2.5 overflow-hidden rounded-lg border border-border-strong bg-surface">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-surface-2/70 px-2.5 py-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <Code2 className="size-3.5 shrink-0 text-primary" />
          <span className="truncate text-xs font-medium text-fg">{title}</span>
          {applied ? (
            <span className="inline-flex shrink-0 items-center gap-0.5 rounded border border-primary/40 bg-primary/10 px-1.5 py-0.5 text-[11px] font-medium text-primary">
              <Check className="size-3" />
              已应用
            </span>
          ) : null}
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => setJsonExpanded((prev) => !prev)}
            className="inline-flex h-6 items-center gap-1 rounded border border-border bg-surface px-2 text-[11px] text-muted transition-colors hover:border-border-strong hover:text-fg"
          >
            {jsonExpanded ? <ChevronDown className="size-3" /> : <ChevronRight className="size-3" />}
            {jsonExpanded ? '收起 JSON' : '展开 JSON'}
          </button>
          <button
            type="button"
            title="复制配置 JSON"
            onClick={() => {
              void navigator.clipboard
                ?.writeText(formattedJSON)
                .then(() => toast.success('已复制配置 JSON'))
                .catch(() => undefined)
            }}
            className="inline-flex h-6 items-center gap-1 rounded border border-border bg-surface px-2 text-[11px] text-muted transition-colors hover:border-border-strong hover:text-fg"
          >
            <Copy className="size-3" />
            复制
          </button>
          <button
            type="button"
            disabled={applying}
            onClick={onApply}
            className="inline-flex h-6 items-center gap-1 rounded bg-primary px-2.5 text-[11px] font-medium text-primary-fg transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
          >
            {applying ? (
              <Loader2 className="size-3 animate-spin" />
            ) : (
              <Play className="size-3 fill-current" />
            )}
            {applied ? '重新应用到画布' : '应用到画布'}
          </button>
        </div>
      </div>

      <div className="space-y-1 border-b border-border/70 px-2.5 py-2">
        {actions.map((action, idx) => (
          <div key={`${action.op}-${idx}`} className="flex items-start gap-1.5 text-xs text-muted">
            <span className="w-4 shrink-0 text-right font-mono text-[11px] text-faint">
              {idx + 1}.
            </span>
            <span className="min-w-0 break-words text-fg">{summarizeAIAction(action)}</span>
          </div>
        ))}
      </div>

      {jsonExpanded ? (
        <pre className="max-h-64 overflow-auto p-2.5 font-mono text-[11.5px] leading-5 text-muted">
          {formattedJSON}
        </pre>
      ) : null}
    </div>
  )
}

export function AIAssistantDrawer({
  open,
  onClose,
  inline = false,
  sessionScope,
}: {
  open: boolean
  onClose: () => void
  inline?: boolean
  sessionScope: string
}) {
  const sessionKey = `${SESSION_KEY_PREFIX}${sessionScope}`
  const attachmentsKey = `${ATTACHMENTS_KEY_PREFIX}${sessionScope}`
  const [messages, setMessages] = useState<UIMessage[]>(() => loadMessages(sessionKey))
  const [input, setInput] = useState('')
  const [attachments, setAttachments] = useState<AIChatAttachment[]>(() => loadAttachments(attachmentsKey))
  const [images, setImages] = useState<AIAsset[]>([])
  const [pending, setPending] = useState<{ id: string; tools: AIPendingTool[] } | null>(null)
  const [sending, setSending] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadingImages, setUploadingImages] = useState(false)
  const [applyingMessageIndex, setApplyingMessageIndex] = useState<number | null>(null)
  const [dragActive, setDragActive] = useState(false)
  const [drawerWidth, setDrawerWidth] = useState(480)
  const [resizing, setResizing] = useState(false)
  const listRef = useRef<HTMLDivElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const imageRef = useRef<HTMLInputElement>(null)
  const dragDepth = useRef(0)
  const inputId = useId()
  const editingAsset = useResourceStore((s) => s.assets.find((item) => item.id === s.editingAssetId))
  const activeIconState = useResourceStore((s) => s.activeIconState)
  const nodes2d = useStudioStore((s) => s.document.nodes2d)
  const canvasWidth = useStudioStore((s) => s.document.canvas2d?.width ?? 1920)
  const canvasHeight = useStudioStore((s) => s.document.canvas2d?.height ?? 1080)
  const selectedIds = useStudioStore((s) => s.selectedIds)
  const editorKind: keyof typeof RECOMMENDATIONS =
    editingAsset?.kind === 'panel' ? 'panel' : editingAsset?.kind === 'symbol' ? 'icon' : 'scene'
  const recommendations = RECOMMENDATIONS[editorKind]
  const assistantContext = useMemo(() => {
    const selectedNodeTypes = Array.from(
      new Set(
        nodes2d
          .filter((n) => selectedIds.includes(n.id))
          .map((n) => n.type),
      ),
    )
    if (editingAsset && (editingAsset.kind === 'symbol' || editingAsset.kind === 'panel')) {
      return {
        editor: editorKind,
        editorMode: editorKind,
        asset: {
          id: editingAsset.id,
          name: editingAsset.name,
          kind: editingAsset.kind,
          width: editingAsset.width,
          height: editingAsset.height,
          defaultStateId: editingAsset.defaultStateId,
          activeState: activeIconState,
          states: editingAsset.states.map((st) => ({
            id: st.id,
            name: st.name,
            value: st.value,
          })),
          dataBindings: editingAsset.dataBindings.map((p) => ({
            key: p.key,
            label: p.label,
            type: p.type,
            value: p.value,
          })),
          animBindings: editingAsset.animBindings.map((a) => ({
            id: a.id,
            name: a.name,
            type: a.type,
            triggerMode: a.triggerMode,
            condition: a.condition,
          })),
        },
        canvas: {
          width: editingAsset.width,
          height: editingAsset.height,
          nodeCount: nodes2d.length,
          nodes: nodes2d.slice(0, 30).map((n) => ({
            id: n.id,
            name: n.name,
            type: n.type,
            state: n.state ?? '',
            x: n.x,
            y: n.y,
            width: n.width,
            height: n.height,
          })),
        },
        selectedNodeIds: selectedIds,
        selectedNodeTypes,
      }
    }
    return {
      editor: editorKind,
      editorMode: '2d',
      canvas: { width: canvasWidth, height: canvasHeight, nodeCount: nodes2d.length },
      selectedNodeIds: selectedIds,
      selectedNodeTypes,
    }
  }, [editorKind, editingAsset, activeIconState, canvasWidth, canvasHeight, nodes2d, selectedIds])

  useEffect(() => {
    try {
      window.sessionStorage.setItem(sessionKey, JSON.stringify(messages))
    } catch {
      // ignore quota errors
    }
  }, [messages, sessionKey])

  useEffect(() => {
    try {
      window.sessionStorage.setItem(attachmentsKey, JSON.stringify(attachments))
    } catch {
      // ignore quota errors
    }
  }, [attachments, attachmentsKey])

  useEffect(() => {
    if (!open) return
    const timer = window.setTimeout(() => document.getElementById(inputId)?.focus(), 0)
    return () => window.clearTimeout(timer)
  }, [open, inputId])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  useEffect(() => {
    if (!resizing) return
    const onMove = (event: PointerEvent) => {
      const max = Math.min(960, Math.max(360, window.innerWidth - 48))
      setDrawerWidth(Math.min(max, Math.max(360, window.innerWidth - event.clientX)))
    }
    const onUp = () => setResizing(false)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
  }, [resizing])

  useEffect(() => {
    if (!open) return
    const timer = window.setTimeout(() => {
      const list = listRef.current
      if (list) list.scrollTop = list.scrollHeight
    }, 0)
    return () => window.clearTimeout(timer)
  }, [messages, sending, open, pending])

  const addFiles = async (files: FileList | File[]) => {
    if (uploading || sending) return
    const selected = Array.from(files)
    if (selected.length === 0) return
    if (attachments.length + selected.length > MAX_FILES) {
      toast.error(`最多上传 ${MAX_FILES} 个文件`)
      return
    }
    let total = attachments.reduce((sum, item) => sum + item.size, 0)
    const accepted: File[] = []
    for (const file of selected) {
      if (!isAcceptedFile(file)) {
        toast.error(`不支持的文件类型：${file.name}`)
        continue
      }
      if (file.size > MAX_FILE_BYTES) {
        toast.error(`文件过大：${file.name}`)
        continue
      }
      if (total + file.size > MAX_TOTAL_BYTES) {
        toast.error('附件总大小超过限制')
        break
      }
      total += file.size
      accepted.push(file)
    }
    if (accepted.length === 0) return
    setUploading(true)
    try {
      const documents = await uploadAssistantDocuments(accepted)
      setAttachments((current) => [...current, ...documents])
    } catch (error) {
      showErrorToast(error)
    } finally {
      setUploading(false)
    }
  }

  const addImages = async (files: FileList | File[]) => {
    if (uploadingImages || sending) return
    const selected = Array.from(files)
    if (selected.length === 0) return
    if (images.length + selected.length > 5) {
      toast.error('最多上传 5 张图片')
      return
    }
    const accepted: File[] = []
    for (const file of selected) {
      if (!file.type.startsWith('image/') && !/\.(png|jpe?g|webp|svg)$/i.test(file.name)) {
        toast.error(`不支持的图片格式：${file.name}`)
        continue
      }
      if (file.size > 10 << 20) {
        toast.error(`图片过大：${file.name}`)
        continue
      }
      accepted.push(file)
    }
    if (accepted.length === 0) return
    setUploadingImages(true)
    try {
      const uploaded = await uploadAssistantImages(accepted)
      const currentUrls = new Set(images.map((item) => item.url))
      setImages((current) => [...current, ...uploaded.filter((item) => !currentUrls.has(item.url))])
    } catch (error) {
      showErrorToast(error, '上传图片失败')
    } finally {
      setUploadingImages(false)
    }
  }

  const removeAttachment = (item: AIChatAttachment) => {
    setAttachments((current) => current.filter((entry) => entry.id !== item.id))
    void deleteAssistantDocument(item.id).catch(showErrorToast)
  }

  const applyResponse = (response: AIChatResponse) => {
    if (response.pending?.length && response.pendingId) {
      setPending({ id: response.pendingId, tools: response.pending })
      return
    }
    setPending(null)
    const assets = response.assets ?? []
    const normalized = normalizeAIActions(response.actions)
    if (normalized.errors[0]) {
      toast.warning(normalized.errors[0])
    }
    let replyText = response.reply ?? ''
    let finalActions = normalized.actions
    if (finalActions.length === 0 && replyText.trim()) {
      const fallback = extractActionsFromReplyText(replyText)
      if (fallback.actions.length > 0) {
        replyText = fallback.cleanReply
        finalActions = fallback.actions
      }
    }
    if (replyText || response.clarification || assets.length > 0 || finalActions.length > 0) {
      setMessages((current) => [
        ...current,
        {
          role: 'assistant',
          content:
            replyText ||
            (finalActions.length > 0
              ? '已生成配置方案，点击下方「应用到画布」即可渲染到当前画布。'
              : ''),
          clarification: response.clarification,
          assets,
          actions: finalActions.length > 0 ? finalActions : undefined,
          actionsApplied: false,
        },
      ])
    }
  }

  const sendText = async (value: string) => {
    const content = value.trim()
    if (
      (!content && attachments.length === 0 && images.length === 0) ||
      sending ||
      uploading ||
      uploadingImages ||
      pending
    ) {
      return
    }
    const currentAttachments = attachments
    const currentImages = images
    let answeredMessages = messages
    for (let index = messages.length - 1; index >= 0; index -= 1) {
      const message = messages[index]
      if (
        message &&
        message.role === 'assistant' &&
        message.clarification &&
        !message.clarificationAnswered
      ) {
        answeredMessages = messages.map((entry, entryIndex) =>
          entryIndex === index ? { ...entry, clarificationAnswered: true } : entry,
        )
        break
      }
    }
    const next: UIMessage[] = [
      ...answeredMessages,
      {
        role: 'user',
        content: content || (currentImages.length > 0 ? '请分析图片。' : '请分析这些文件。'),
        files: currentAttachments.map((item) => item.name),
        images: currentImages.map((item) => ({
          fileId: item.fileId,
          url: item.url,
          name: item.name,
        })),
      },
    ]
    setMessages(next)
    setInput('')
    setImages([])
    setSending(true)
    try {
      const response = await chatWithAssistant(
        next.map((item) => ({ role: item.role, content: item.content })),
        currentAttachments,
        undefined,
        {
          images: currentImages.map((item) => ({
            fileId: item.fileId,
            name: item.name,
            path: item.path,
            url: item.url,
            mimeType: item.mimeType,
          })),
          context: assistantContext,
        },
      )
      applyResponse(response)
    } catch (error) {
      showErrorToast(error, 'AI 对话失败')
    } finally {
      setSending(false)
    }
  }

  const resolvePending = async (approved: boolean) => {
    if (!pending || sending) return
    const approvals: AIToolApproval[] = pending.tools.map((item) => ({ id: item.id, approved }))
    setSending(true)
    try {
      const response = await chatWithAssistant(
        messages.map((item) => ({ role: item.role, content: item.content })),
        [],
        { pendingId: pending.id, approvals },
        { context: assistantContext },
      )
      applyResponse(response)
    } catch (error) {
      showErrorToast(error, 'AI 工具执行失败')
      setPending(null)
    } finally {
      setSending(false)
    }
  }

  const clearChat = () => {
    const documentIds = attachments.map((item) => item.id)
    setMessages([])
    setInput('')
    setAttachments([])
    setImages([])
    setPending(null)
    try {
      window.sessionStorage.removeItem(sessionKey)
      window.sessionStorage.removeItem(attachmentsKey)
    } catch {
      // ignore
    }
    documentIds.forEach((id) => {
      void deleteAssistantDocument(id).catch(() => undefined)
    })
  }

  const applyMessageActions = async (messageIndex: number) => {
    const target = messages[messageIndex]
    if (!target?.actions || target.actions.length === 0 || applyingMessageIndex !== null) return
    setApplyingMessageIndex(messageIndex)
    try {
      const result = await applyCanvasAIActions(target.actions, target.assets ?? [])
      if (result.applied > 0) {
        setMessages((current) =>
          current.map((msg, idx) => (idx === messageIndex ? { ...msg, actionsApplied: true } : msg)),
        )
        toast.success(
          editorKind === 'icon'
            ? `已应用到图标画布（共 ${result.applied} 项变更）`
            : editorKind === 'panel'
              ? `已应用到面板画布（共 ${result.applied} 项变更）`
              : `已应用到画布（共 ${result.applied} 项变更）`,
        )
      }
      if (result.errors[0]) {
        toast.warning(result.errors[0])
      } else if (result.warnings[0]) {
        toast.warning(result.warnings[0])
      }
    } catch (error) {
      showErrorToast(error, '应用画布操作失败')
    } finally {
      setApplyingMessageIndex(null)
    }
  }

  const hasFiles = useMemo(
    () => (event: DragEvent<HTMLElement>) => Array.from(event.dataTransfer.types).includes('Files'),
    [],
  )

  if (typeof document === 'undefined') return null

  const width = open
    ? Math.min(drawerWidth, Math.max(320, (typeof window === 'undefined' ? drawerWidth : window.innerWidth) - 24))
    : 0

  const aside = (
    <aside
      aria-label="AI 助手"
      aria-hidden={!open}
      style={{ width }}
      className={`${
        inline
          ? 'relative flex h-full shrink-0'
          : 'fixed top-0 right-0 bottom-0 z-[70] flex h-dvh'
      } flex-col overflow-hidden bg-surface transition-[width] duration-200 ease-out ${
        open
          ? inline
            ? 'border-l border-border'
            : 'border-l border-border shadow-2xl'
          : 'pointer-events-none border-l-0'
      } ${resizing ? 'select-none transition-none' : ''}`}
    >
      <div
        role="separator"
        aria-label="调整 AI 助手宽度"
        aria-orientation="vertical"
        onPointerDown={(event) => {
          event.preventDefault()
          setResizing(true)
        }}
        className="group absolute inset-y-0 left-0 z-20 hidden w-2 -translate-x-1/2 cursor-col-resize touch-none md:block"
      >
        <span className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-transparent transition-colors group-hover:bg-primary/60 group-active:bg-primary" />
      </div>
      <header className="flex h-12 shrink-0 items-center justify-between border-b border-border bg-surface px-4">
        <div className="flex min-w-0 items-center gap-2">
          <Sparkles className="size-4 shrink-0 text-primary" />
          <span className="truncate text-sm font-medium text-fg">AI 助手</span>
        </div>
        <button
          type="button"
          title="关闭 AI 助手"
          onClick={onClose}
          className="rounded p-1 text-muted transition-colors hover:bg-surface-2 hover:text-fg"
        >
          <X className="size-4" />
        </button>
      </header>

      <div
        className="relative flex min-h-0 flex-1 flex-col p-3"
        onDragEnter={(event) => {
          if (!hasFiles(event)) return
          event.preventDefault()
          dragDepth.current += 1
          setDragActive(true)
        }}
        onDragOver={(event) => {
          if (!hasFiles(event)) return
          event.preventDefault()
          event.dataTransfer.dropEffect = 'copy'
        }}
        onDragLeave={(event) => {
          if (!hasFiles(event)) return
          event.preventDefault()
          dragDepth.current = Math.max(0, dragDepth.current - 1)
          if (dragDepth.current === 0) setDragActive(false)
        }}
        onDrop={(event) => {
          if (!hasFiles(event)) return
          event.preventDefault()
          dragDepth.current = 0
          setDragActive(false)
          const dropped = Array.from(event.dataTransfer.files)
          const imageFiles = dropped.filter(
            (file) => file.type.startsWith('image/') || /\.(png|jpe?g|webp|svg)$/i.test(file.name),
          )
          const otherFiles = dropped.filter((file) => !imageFiles.includes(file))
          if (imageFiles.length > 0) void addImages(imageFiles)
          if (otherFiles.length > 0) void addFiles(otherFiles)
        }}
      >
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border border-border bg-surface">
          <div ref={listRef} className="flex min-h-0 flex-1 flex-col overflow-y-auto px-4 pt-3 pb-4">
            {messages.length === 0 ? (
              <div className="flex flex-1 items-center justify-center px-4">
                <div className="w-full max-w-xl">
                  <div className="flex flex-wrap justify-center gap-2">
                    {recommendations.map((item) => (
                      <button
                        key={item}
                        type="button"
                        disabled={
                          sending ||
                          uploading ||
                          uploadingImages ||
                          Boolean(pending) ||
                          applyingMessageIndex !== null
                        }
                        onClick={() => void sendText(item)}
                        className="rounded-lg border border-primary bg-primary px-3.5 py-2 text-left text-[13.5px] leading-relaxed text-primary-fg transition-colors hover:bg-primary-hover active:translate-y-px disabled:pointer-events-none disabled:opacity-50"
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {messages.map((message, index) => (
                  <div
                    key={`${message.role}-${index}`}
                    className={
                      message.role === 'user'
                        ? 'ml-auto max-w-[88%] rounded-lg border border-border bg-surface-2 px-3 py-1.5 text-sm text-fg'
                        : 'mr-auto w-full max-w-[96%] rounded-lg border border-border bg-surface-2 px-3 py-2 text-sm text-fg'
                    }
                  >
                    {message.images && message.images.length > 0 ? (
                      <div className="mb-2 flex flex-wrap gap-1.5">
                        {message.images.map((img, imgIndex) =>
                          img.url ? (
                            <a
                              key={`${img.fileId ?? img.url}-${imgIndex}`}
                              href={img.url}
                              target="_blank"
                              rel="noreferrer"
                              className="block overflow-hidden rounded border border-border bg-surface"
                            >
                              <img
                                src={img.url}
                                alt={img.name || '上传图片'}
                                className="size-20 object-contain"
                              />
                            </a>
                          ) : null,
                        )}
                      </div>
                    ) : null}
                    <div className="flex items-start gap-2">
                      <div className="min-w-0 flex-1 whitespace-pre-wrap break-words text-sm leading-6">
                        {message.content}
                      </div>
                      <button
                        type="button"
                        title="复制文本"
                        onClick={() => {
                          void navigator.clipboard
                            ?.writeText(message.content)
                            .then(() => toast.success('已复制'))
                            .catch(() => undefined)
                        }}
                        className="mt-0.5 shrink-0 rounded p-0.5 text-muted transition-colors hover:bg-surface hover:text-fg"
                      >
                        <Copy className="size-3.5" />
                      </button>
                    </div>
                    {message.files && message.files.length > 0 ? (
                      <div className="mt-1 text-[13px] text-muted">
                        附件：{message.files.join(', ')}
                      </div>
                    ) : null}
                    {message.assets && message.assets.length > 0 ? (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {message.assets.map((asset, assetIndex) => (
                          <a
                            key={`${asset.fileId}-${assetIndex}`}
                            href={asset.url}
                            target="_blank"
                            rel="noreferrer"
                            className="block overflow-hidden rounded border border-border bg-surface"
                            title={asset.name}
                          >
                            <img
                              src={asset.url}
                              alt={asset.name || 'AI 生成资源'}
                              className="size-24 object-contain"
                            />
                          </a>
                        ))}
                      </div>
                    ) : null}
                    {message.role === 'assistant' &&
                    message.actions &&
                    message.actions.length > 0 ? (
                      <AIActionsDataBox
                        actions={message.actions}
                        applied={Boolean(message.actionsApplied)}
                        applying={applyingMessageIndex === index}
                        editorKind={editorKind}
                        onApply={() => void applyMessageActions(index)}
                      />
                    ) : null}
                    {message.role === 'assistant' &&
                    message.clarification &&
                    !message.clarificationAnswered ? (
                      <ClarificationChoices
                        clarification={message.clarification}
                        disabled={sending || uploading}
                        onChoose={(value) => void sendText(value)}
                      />
                    ) : null}
                  </div>
                ))}
                {sending ? (
                  <div
                    role="status"
                    aria-live="polite"
                    className="mr-auto flex items-center gap-2 rounded-lg border border-border bg-surface-2 px-3 py-2 text-[13px] text-muted"
                  >
                    <span className="ai-thinking-orb" aria-hidden="true" />
                    <span>思考中...</span>
                  </div>
                ) : null}
              </div>
            )}
          </div>

          {pending ? (
            <div className="shrink-0 border-t border-warning/40 bg-warning/5 px-4 py-3">
              <div className="rounded-lg border border-warning/40 bg-surface p-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-fg">需要确认操作</p>
                    <p className="mt-1 text-[13px] text-muted">
                      AI 请求执行以下操作，确认后才会执行。
                    </p>
                  </div>
                  <span className="shrink-0 rounded border border-warning/40 px-1.5 py-0.5 text-xs font-medium text-warning">
                    AI
                  </span>
                </div>
                <div className="mt-3 space-y-2">
                  {pending.tools.map((item) => (
                    <div key={item.id} className="rounded border border-border bg-surface-2 p-2.5">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[13px] font-medium text-fg">{item.name}</span>
                        <span className="rounded bg-warning/10 px-1.5 py-0.5 text-xs text-warning">
                          {item.risk === 'write' ? '写操作' : '控制操作'}
                        </span>
                      </div>
                      <pre className="mt-2 max-h-32 overflow-auto whitespace-pre-wrap break-all rounded bg-surface p-2.5 font-mono text-[12.5px] leading-5 text-muted">
                        {JSON.stringify(item.arguments, null, 2)}
                      </pre>
                    </div>
                  ))}
                </div>
                <div className="mt-3 flex justify-end gap-2">
                  <button
                    type="button"
                    disabled={sending}
                    onClick={() => void resolvePending(false)}
                    className="inline-flex h-7 items-center justify-center rounded-lg border border-border bg-surface px-2.5 text-sm font-medium text-fg transition-colors hover:bg-surface-2 disabled:opacity-60"
                  >
                    拒绝
                  </button>
                  <button
                    type="button"
                    disabled={sending}
                    onClick={() => void resolvePending(true)}
                    className="inline-flex h-7 items-center justify-center rounded-lg bg-primary px-2.5 text-sm font-medium text-primary-fg transition-colors hover:bg-primary-hover disabled:opacity-60"
                  >
                    允许执行
                  </button>
                </div>
              </div>
            </div>
          ) : null}

          <form
            className="shrink-0 border-t border-border p-3"
            onSubmit={(event) => {
              event.preventDefault()
              void sendText(input)
            }}
          >
            <div className="rounded-xl border border-border-strong bg-surface-2 px-3 transition-colors focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15">
              <textarea
                id={inputId}
                value={input}
                rows={3}
                disabled={
                  sending ||
                  uploading ||
                  uploadingImages ||
                  Boolean(pending) ||
                  applyingMessageIndex !== null
                }
                placeholder="输入问题...（Enter 发送，Shift+Enter 换行）"
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault()
                    void sendText(input)
                  }
                }}
                className="max-h-40 min-h-[60px] w-full resize-none bg-transparent py-2 text-sm leading-6 text-fg outline-none placeholder:text-faint disabled:opacity-60"
              />
              {images.length > 0 ? (
                <div className="flex flex-wrap gap-1.5 pb-1.5">
                  {images.map((item) => (
                    <div
                      key={item.fileId}
                      className="group relative overflow-hidden rounded border border-border bg-surface"
                      title={item.name}
                    >
                      <img src={item.url} alt={item.name} className="size-14 object-contain" />
                      <button
                        type="button"
                        disabled={sending || uploadingImages}
                        title="移除图片"
                        onClick={() =>
                          setImages((current) => current.filter((entry) => entry.fileId !== item.fileId))
                        }
                        className="absolute top-0.5 right-0.5 flex size-4 items-center justify-center rounded-full bg-surface/90 text-muted opacity-0 transition hover:bg-danger hover:text-white group-hover:opacity-100 disabled:opacity-50"
                      >
                        <X className="size-2.5" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : null}
              {attachments.length > 0 ? (
                <div className="flex flex-wrap gap-1.5 pb-1.5">
                  {attachments.map((item) => (
                    <span
                      key={item.id}
                      className="inline-flex items-center gap-1 rounded border border-border bg-surface px-1.5 py-0.5 text-xs text-fg"
                      title={`已提取 ${formatBytes(item.textSize)} · ${item.chunkCount} 个片段`}
                    >
                      <Paperclip className="size-3 text-faint" />
                      <span className="max-w-36 truncate">{item.name}</span>
                      <button
                        type="button"
                        disabled={sending || uploading}
                        title="移除附件"
                        onClick={() => removeAttachment(item)}
                        className="text-faint transition-colors hover:text-danger disabled:opacity-50"
                      >
                        <X className="size-3" />
                      </button>
                    </span>
                  ))}
                </div>
              ) : null}
              <div className="flex items-center justify-between gap-2 pb-2">
                <div className="flex min-w-0 items-center gap-1.5">
                  <input
                    ref={fileRef}
                    type="file"
                    multiple
                    accept={FILE_ACCEPT}
                    className="hidden"
                    disabled={uploading}
                    onChange={(event) => {
                      if (event.currentTarget.files) void addFiles(event.currentTarget.files)
                      event.currentTarget.value = ''
                    }}
                  />
                  <input
                    ref={imageRef}
                    type="file"
                    multiple
                    accept="image/png,image/jpeg,image/webp,image/svg+xml,.svg"
                    className="hidden"
                    disabled={uploadingImages}
                    onChange={(event) => {
                      if (event.currentTarget.files) void addImages(event.currentTarget.files)
                      event.currentTarget.value = ''
                    }}
                  />
                  <button
                    type="button"
                    title={uploading ? '正在上传解析...' : '上传文档'}
                    disabled={uploading || uploadingImages || sending}
                    onClick={() => fileRef.current?.click()}
                    className="rounded p-1 text-muted transition-colors hover:bg-surface hover:text-primary disabled:opacity-50"
                  >
                    {uploading ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <Paperclip className="size-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    title={uploadingImages ? '正在上传图片...' : '上传图片给 AI 识别'}
                    disabled={uploading || uploadingImages || sending}
                    onClick={() => imageRef.current?.click()}
                    className="rounded p-1 text-muted transition-colors hover:bg-surface hover:text-primary disabled:opacity-50"
                  >
                    {uploadingImages ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <ImagePlus className="size-3.5" />
                    )}
                  </button>
                  <span className="truncate text-[11px] text-faint">
                    {uploading
                      ? '正在上传并解析文档...'
                      : uploadingImages
                        ? '正在上传图片...'
                        : 'Enter 发送，Shift+Enter 换行'}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    title="清空对话"
                    disabled={
                      (messages.length === 0 && attachments.length === 0 && images.length === 0) ||
                      sending ||
                      uploading ||
                      uploadingImages ||
                      applyingMessageIndex !== null
                    }
                    onClick={clearChat}
                    className="rounded p-1 text-muted transition-colors hover:bg-surface hover:text-danger disabled:opacity-40"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                  <button
                    type="submit"
                    disabled={
                      (!input.trim() && attachments.length === 0 && images.length === 0) ||
                      sending ||
                      uploading ||
                      uploadingImages ||
                      Boolean(pending) ||
                      applyingMessageIndex !== null
                    }
                    className="flex h-7 items-center gap-1 rounded-lg bg-primary px-2.5 text-xs font-medium text-primary-fg transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {sending ? <Loader2 className="size-3 animate-spin" /> : <Send className="size-3" />}
                    发送
                  </button>
                </div>
              </div>
            </div>
          </form>
        </div>

        {dragActive && !uploading ? (
          <div className="pointer-events-none absolute inset-3 z-30 flex items-center justify-center rounded-lg border-2 border-dashed border-primary bg-surface/90">
            <div className="flex flex-col items-center gap-1.5 text-primary">
              <Paperclip className="size-5" />
              <span className="text-xs font-medium">松开以添加文件或图片</span>
            </div>
          </div>
        ) : null}
      </div>
    </aside>
  )

  if (inline) {
    return aside
  }

  return createPortal(aside, document.body)
}
