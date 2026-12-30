import {
  CheckCircle2,
  Database,
  Download,
  ExternalLink,
  Layers,
  Loader2,
  Package,
  Send,
  X,
} from 'lucide-react'
import { useEffect, useState } from 'react'

import {
  downloadSceneBundle,
  getScenePublishPreview,
  pushSceneToRuntime,
  type PushToRuntimeResponse,
  type ScenePublishPreviewResponse,
} from '@/api/publish-api'
import type { SceneSummary } from '@/api/scene-api'
import { toast } from '@/components/ToastHost'

export function ScenePublishModal({
  scene,
  onClose,
}: {
  scene: SceneSummary | null
  onClose: () => void
}) {
  const [loadingPreview, setLoadingPreview] = useState(false)
  const [previewData, setPreviewData] = useState<ScenePublishPreviewResponse | null>(null)
  const [exporting, setExporting] = useState(false)
  const [includeCredentials, setIncludeCredentials] = useState(false)

  useEffect(() => {
    setIncludeCredentials(false)
  }, [scene?.id])
  const [pushing, setPushing] = useState(false)
  const [pushResult, setPushResult] = useState<PushToRuntimeResponse | null>(null)

  useEffect(() => {
    if (!scene) return
    let cancelled = false
    setPreviewData(null)
    setPushResult(null)
    setLoadingPreview(true)

    void getScenePublishPreview(scene.id)
      .then((res) => {
        if (!cancelled) setPreviewData(res)
      })
      .catch((err) => {
        if (!cancelled) {
          toast.warning(err instanceof Error ? err.message : '扫描场景依赖失败')
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingPreview(false)
      })

    return () => {
      cancelled = true
    }
  }, [scene])

  if (!scene) return null

  const handleExportOffline = async () => {
    setExporting(true)
    try {
      await downloadSceneBundle(scene.id, scene.name, {
        options: { forceOverrideDatasets: true, includeCredentials },
      })
      toast.success('已导出 .twinpkg 离线运行包')
    } catch (err) {
      toast.warning(err instanceof Error ? err.message : '导出离线运行包失败')
    } finally {
      setExporting(false)
    }
  }

  const handlePushOnline = async () => {
    setPushing(true)
    try {
      const res = await pushSceneToRuntime(scene.id, {
        options: { forceOverrideDatasets: true },
      })
      setPushResult(res)
      toast.success('已成功发布至运行态服务')
    } catch (err) {
      toast.warning(err instanceof Error ? err.message : '推送至运行态失败')
    } finally {
      setPushing(false)
    }
  }

  const summary = previewData?.preview

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-xl border border-border bg-surface text-xs text-fg shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
          <div>
            <div className="text-sm font-semibold text-fg">发布与导出运行包 · {scene.name}</div>
            <div className="mt-0.5 text-[11px] text-muted">
              打包场景画布、自定义图元/面板、数据集与静态资源，部署到轻量化 Harns Twin Runtime
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-muted hover:bg-surface-2 hover:text-fg"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="max-h-[72vh] space-y-4 overflow-y-auto p-5">
          {loadingPreview ? (
            <div className="flex items-center justify-center gap-2 rounded-lg border border-border bg-surface-2 py-8 text-muted">
              <Loader2 className="size-4 animate-spin text-primary" />
              <span>正在分析场景依赖闭包…</span>
            </div>
          ) : summary ? (
            <div className="space-y-2.5 rounded-xl border border-border bg-surface-2 p-3.5">
              <div className="text-[11px] font-medium text-muted">依赖扫描摘要</div>
              <div className="grid grid-cols-3 gap-2">
                <div className="flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2">
                  <Layers className="size-4 text-primary" />
                  <div>
                    <div className="text-[10px] text-muted">关联子场景</div>
                    <div className="font-semibold text-fg">{summary.relatedScenes.length} 个</div>
                  </div>
                </div>
                <div className="flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2">
                  <Package className="size-4 text-sky-400" />
                  <div>
                    <div className="text-[10px] text-muted">内联图元/面板</div>
                    <div className="font-semibold text-fg">{summary.resourceCount} 个</div>
                  </div>
                </div>
                <div className="flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2">
                  <Database className="size-4 text-emerald-400" />
                  <div>
                    <div className="text-[10px] text-muted">数据集 / 数据源</div>
                    <div className="font-semibold text-fg">
                      {summary.datasetCount} / {summary.datasources.length}
                    </div>
                  </div>
                </div>
              </div>

              {summary.relatedScenes.length > 0 ? (
                <div className="pt-1 text-[11px] text-muted">
                  <span>检测到的跳转/弹窗关联场景：</span>
                  <span className="text-fg">
                    {summary.relatedScenes.map((s) => s.name || s.id).join('、')}
                  </span>
                </div>
              ) : null}

              {summary.datasources.length > 0 ? (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {summary.datasources.map((ds) => (
                    <span
                      key={ds.id}
                      className="rounded border border-border bg-surface px-2 py-0.5 text-[10px] text-muted"
                    >
                      {ds.name} ({ds.type})
                    </span>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}

          {pushResult ? (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-medium text-emerald-400">
                  <CheckCircle2 className="size-4 shrink-0" />
                  <span>
                    已推送至运行态（更新场景 {pushResult.importResult?.importedScenes.length ?? 0} 个）
                  </span>
                </div>
                {pushResult.runtimeAdminUrl ? (
                  <a
                    href={pushResult.runtimeAdminUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-md bg-emerald-500/20 px-2.5 py-1 text-[11px] font-medium text-emerald-300 hover:bg-emerald-500/30"
                  >
                    <span>前往运行态生成访问链接</span>
                    <ExternalLink className="size-3" />
                  </a>
                ) : null}
              </div>
              <div className="mt-1.5 text-[11px] text-muted">
                提示：首次发布的场景不会自动暴露外部链接，请在运行态后台点击「生成/管理链接」配置访问策略。
              </div>
            </div>
          ) : null}

          <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-border bg-surface-2 p-3 text-[11px]">
            <input
              type="checkbox"
              checked={includeCredentials}
              onChange={(e) => setIncludeCredentials(e.target.checked)}
              className="mt-0.5 size-3.5 accent-primary"
            />
            <div>
              <div className="font-medium text-fg">离线包包含凭证（含客户端私钥）</div>
              <div className="mt-0.5 text-muted">默认不包含密码、Token 和 TLS 客户端私钥，防止离线包泄露。</div>
            </div>
          </label>
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-border px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="h-8 rounded-lg border border-border bg-surface-2 px-3.5 font-medium text-muted hover:text-fg"
          >
            关闭
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={exporting || pushing}
              onClick={() => void handleExportOffline()}
              className="flex h-8 items-center gap-1.5 rounded-lg border border-border-strong bg-surface-2 px-3.5 font-medium text-fg transition-colors hover:bg-surface-3 disabled:opacity-50"
            >
              {exporting ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Download className="size-3.5" />
              )}
              导出离线包 (.twinpkg)
            </button>

            {previewData?.runtimeConfigured ? (
              <button
                type="button"
                disabled={pushing || exporting}
                onClick={() => void handlePushOnline()}
                className="flex h-8 items-center gap-1.5 rounded-lg bg-primary px-4 font-medium text-primary-fg transition-colors hover:bg-primary-hover disabled:opacity-50"
              >
                {pushing ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Send className="size-3.5" />
                )}
                推送至运行态
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  )
}
