import {
  ArrowRight,
  Check,
  CircleCheck,
  CircleX,
  Copy,
  Cpu,
  HardDrive,
  KeyRound,
  MemoryStick,
  Server,
  X,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import {
  getLicense,
  getRuntimeCpu,
  getRuntimeDisk,
  getRuntimeMem,
  getRuntimeMeta,
  listControlLogs,
  listRuntimeScenes,
  subscribeControlLogs,
  type ControlLogItem,
  type RuntimeCpuResponse,
  type RuntimeDiskResponse,
  type RuntimeMemResponse,
  type RuntimeMeta,
} from '@/api/admin-api'
import { ControlLogsDialog } from '@/components/ControlLogsDialog'
import { toast } from '@/components/Toast'
import { copyText } from '@/lib/clipboard'
import { formatRuntimeDateTime, formatRuntimeUptime, useI18n, type TranslateFn } from '@/providers/I18nProvider'

const overviewCardClass =
  'rounded-lg border-[1.5px] border-border-strong/75 bg-surface shadow-[0_1px_3px_rgba(28,47,76,0.06)]'

const controlLogThClass =
  "relative border-0 border-b border-border-strong px-4 py-3.5 text-[13px] leading-5 font-semibold tracking-[0.01em] whitespace-nowrap text-fg after:absolute after:top-1/2 after:right-0 after:h-[1.6em] after:w-px after:-translate-y-1/2 after:bg-border after:content-[''] last:after:hidden"
const controlLogTdClass =
  'h-[46px] border-0 border-b border-border px-4 py-2.5 align-middle text-[13px] leading-[22px] font-normal text-fg'

function categoryLabel(cat: string, t: TranslateFn): string {
  if (cat === 'dashboard') return t('category.dashboard')
  if (cat === 'scene3d') return t('category.scene3d')
  return t('category.scada')
}

const SCENE_CATEGORIES = ['dashboard', 'scada', 'scene3d'] as const

type SceneCategoryKey = (typeof SCENE_CATEGORIES)[number]

const LICENSE_MAX_KEY: Record<SceneCategoryKey, 'maxDashboard' | 'maxScada' | 'maxScene3D'> = {
  dashboard: 'maxDashboard',
  scada: 'maxScada',
  scene3d: 'maxScene3D',
}

function percentValue(raw?: string): number {
  if (!raw) return 0
  const num = Number.parseFloat(raw)
  if (!Number.isFinite(num)) return 0
  return Math.max(0, Math.min(100, num))
}

function GaugeRing({
  value,
  label,
  size = 72,
  strokeWidth = 6,
}: {
  value: number
  label?: string
  size?: number
  strokeWidth?: number
}) {
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const dashOffset = circumference - (value / 100) * circumference
  const strokeColor =
    value >= 90 ? 'var(--danger)' : value >= 75 ? 'var(--warning)' : 'var(--primary)'

  return (
    <div className="flex flex-col items-center gap-1.5">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="var(--surface-3)"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center text-sm font-semibold text-fg tabular">
          {Math.round(value)}%
        </div>
      </div>
      {label ? <span className="text-xs text-muted">{label}</span> : null}
    </div>
  )
}

export function RuntimeOverviewPage(_props: {
  publicUrl: string
  storageDriver: string
  onOpenScenes?: () => void
}) {
  const { t, locale } = useI18n()
  const [meta, setMeta] = useState<RuntimeMeta | null>(null)
  const [cpu, setCpu] = useState<RuntimeCpuResponse | null>(null)
  const [mem, setMem] = useState<RuntimeMemResponse | null>(null)
  const [disk, setDisk] = useState<RuntimeDiskResponse | null>(null)
  const [categoryStats, setCategoryStats] = useState<
    Record<SceneCategoryKey, { total: number; online: number; authorized: number }>
  >({
    dashboard: { total: 0, online: 0, authorized: 0 },
    scada: { total: 0, online: 0, authorized: 0 },
    scene3d: { total: 0, online: 0, authorized: 0 },
  })
  const [controlLogs, setControlLogs] = useState<ControlLogItem[]>([])
  const controlLogsScrollRef = useRef<HTMLDivElement>(null)
  const [controlLogsDialogOpen, setControlLogsDialogOpen] = useState(false)
  const [secretOpen, setSecretOpen] = useState(false)
  const [copied, setCopied] = useState<string | null>(null)

  const load = useCallback(async () => {
    const [metaRes, cpuRes, memRes, diskRes] = await Promise.allSettled([
      getRuntimeMeta(),
      getRuntimeCpu(),
      getRuntimeMem(),
      getRuntimeDisk(),
    ])
    if (metaRes.status === 'fulfilled') setMeta(metaRes.value)
    if (cpuRes.status === 'fulfilled') setCpu(cpuRes.value)
    if (memRes.status === 'fulfilled') setMem(memRes.value)
    if (diskRes.status === 'fulfilled') setDisk(diskRes.value)

    const tenDaysAgo = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString()
    const [licenseValue, categoryValues, recentLogs] = await Promise.all([
      getLicense().catch(() => null),
      Promise.all(
        SCENE_CATEGORIES.map(async (category) => {
          const [allRes, onlineRes] = await Promise.all([
            listRuntimeScenes({ category, page: 1, pageSize: 1 }),
            listRuntimeScenes({ category, status: '1', page: 1, pageSize: 1 }),
          ])
          return {
            category,
            total: allRes?.total ?? 0,
            online: onlineRes?.total ?? 0,
          }
        }),
      ).catch(() => []),
      listControlLogs({ page: 1, pageSize: 10, startTime: tenDaysAgo }).catch(() => null),
    ])
    if (recentLogs) setControlLogs(Array.isArray(recentLogs.list) ? recentLogs.list : [])

    const licenseInfo = licenseValue?.license
    setCategoryStats((prev) => {
      const next = { ...prev }
      for (const category of SCENE_CATEGORIES) {
        const stat = categoryValues.find((item) => item.category === category)
        const authorized = licenseInfo ? licenseInfo[LICENSE_MAX_KEY[category]] : 0
        next[category] = {
          total: stat?.total ?? 0,
          online: stat?.online ?? 0,
          authorized,
        }
      }
      return next
    })
  }, [])

  useEffect(() => {
    void load()
    const timer = window.setInterval(() => void load(), 10_000)
    return () => window.clearInterval(timer)
  }, [load])

  useEffect(() => {
    const controller = new AbortController()
    let disposed = false
    const connect = async () => {
      while (!disposed && !controller.signal.aborted) {
        try {
          await subscribeControlLogs(controller.signal, (log) => {
            setControlLogs((prev) => [log, ...prev.filter((item) => item.id !== log.id)].slice(0, 10))
          })
        } catch {
          if (controller.signal.aborted) break
          await new Promise((resolve) => window.setTimeout(resolve, 3000))
        }
        if (!controller.signal.aborted) {
          await new Promise((resolve) => window.setTimeout(resolve, 1500))
        }
      }
    }
    void connect()
    return () => {
      disposed = true
      controller.abort()
    }
  }, [])

  useEffect(() => {
    const el = controlLogsScrollRef.current
    if (el) el.scrollTop = 0
  }, [controlLogs[0]?.id])

  useEffect(() => {
    const el = controlLogsScrollRef.current
    if (!el || controlLogs.length === 0) return
    let raf = 0
    let paused = false
    let last = performance.now()
    const loopHeight = controlLogs.length * 46
    const tick = (now: number) => {
      if (!paused && el.scrollHeight > el.clientHeight) {
        el.scrollTop += (now - last) * 0.018
        if (el.scrollTop >= loopHeight) el.scrollTop -= loopHeight
      }
      last = now
      raf = requestAnimationFrame(tick)
    }
    const pause = () => {
      paused = true
    }
    const resume = () => {
      paused = false
      last = performance.now()
    }
    el.addEventListener('mouseenter', pause)
    el.addEventListener('mouseleave', resume)
    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf)
      el.removeEventListener('mouseenter', pause)
      el.removeEventListener('mouseleave', resume)
    }
  }, [controlLogs.length])

  const copyValue = async (value: string, key: string) => {
    if (!(await copyText(value))) {
      toast.error(t('common.copyFailed'))
      return
    }
    setCopied(key)
    window.setTimeout(() => setCopied(null), 1500)
  }

  const memData = mem?.mem
  const diskEntries = Object.entries(disk?.disk ?? {})

  return (
    <div className="space-y-4">
      <div className={`relative overflow-hidden p-4 ${overviewCardClass}`}>
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,var(--primary-soft),transparent_62%)] opacity-70"
        />
        <div className="relative flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <div className="flex size-12 shrink-0 items-center justify-center rounded border border-border bg-surface-2 text-primary">
              <Server className="size-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="truncate text-xl leading-7 font-semibold tracking-tight">
                  {meta?.name || 'harns-twin-runtime'}
                </h2>
                <button
                  type="button"
                  disabled={!meta?.secret}
                  onClick={() => setSecretOpen(true)}
                  className="inline-flex h-8 items-center gap-1.5 rounded border border-border bg-surface px-2.5 text-[13px] font-medium text-fg transition hover:bg-surface-2 disabled:opacity-50"
                >
                  <KeyRound className="size-3.5" />
                  {t('overview.viewSecret')}
                </button>
              </div>
              <div className="mt-0.5 flex h-5 min-w-0 items-center gap-1.5">
                <p className="min-w-0 truncate whitespace-nowrap font-mono text-[13px] text-fg">
                  {meta?.id || '—'}
                </p>
                {meta?.id ? (
                  <button
                    type="button"
                    title={t('overview.copyRuntimeId')}
                    aria-label={t('overview.copyRuntimeId')}
                    onClick={() => void copyValue(meta.id, 'id')}
                    className="flex size-5 items-center justify-center rounded text-muted hover:bg-surface-2 hover:text-fg"
                  >
                    {copied === 'id' ? (
                      <Check className="size-3.5 text-success" />
                    ) : (
                      <Copy className="size-3.5" />
                    )}
                  </button>
                ) : null}
              </div>
            </div>
          </div>

          <div className="grid shrink-0 grid-cols-2 gap-x-8 gap-y-2">
            <div>
              <p className="mt-0 text-[13px] leading-5 text-muted">
                {t('overview.currentUptime')}
              </p>
              <p className="mt-0.5 font-mono text-[13.5px] font-medium text-fg tabular">
                {formatRuntimeUptime(meta?.currentUptime, locale)}
              </p>
            </div>
            <div>
              <p className="mt-0 text-[13px] leading-5 text-muted">{t('overview.totalUptime')}</p>
              <p className="mt-0.5 font-mono text-[13.5px] font-medium text-fg tabular">
                {formatRuntimeUptime(meta?.totalUptime, locale)}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className={`p-4 ${overviewCardClass}`}>
        <div className="grid gap-3 sm:grid-cols-3">
          {SCENE_CATEGORIES.map((category) => {
            const stat = categoryStats[category]
            return (
              <div key={category} className="rounded-lg border border-border bg-surface-2 p-3">
                <div className="text-[13px] font-medium text-fg">{categoryLabel(category, t)}</div>
                <div className="mt-2 grid grid-cols-3 gap-2 text-center">
                  <div>
                    <div className="text-[11px] text-muted">{t('overview.sceneStats.total')}</div>
                    <div className="mt-0.5 text-xl font-semibold text-fg tabular">{stat.total}</div>
                  </div>
                  <div>
                    <div className="text-[11px] text-muted">{t('overview.sceneStats.online')}</div>
                    <div className="mt-0.5 text-xl font-semibold text-success tabular">{stat.online}</div>
                  </div>
                  <div>
                    <div className="text-[11px] text-muted">{t('overview.sceneStats.authorized')}</div>
                    <div className="mt-0.5 text-xl font-semibold text-primary tabular">{stat.authorized}</div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <div className={`p-4 ${overviewCardClass}`}>
        <div className="flex items-center justify-between gap-2">
          <div className="text-[15px] leading-[22px] font-semibold text-fg">
            {t('overview.controlLogs.title')}
          </div>
          <button
            type="button"
            onClick={() => setControlLogsDialogOpen(true)}
            className="inline-flex items-center gap-1 text-[13px] leading-relaxed text-muted transition-colors hover:text-fg"
          >
            {t('overview.controlLogs.viewMore')}
            <ArrowRight className="size-3" />
          </button>
        </div>
        <div className="mt-3 overflow-x-auto">
          <div ref={controlLogsScrollRef} className="max-h-[276px] overflow-y-auto">
            <table className="w-full min-w-[1125px] table-fixed border-collapse text-left text-sm">
              <thead className="sticky top-0 z-[3] bg-surface-2">
                <tr>
                  <th className={`${controlLogThClass} w-[140px]`}>{t('controlLogs.col.time')}</th>
                  <th className={`${controlLogThClass} w-[150px]`}>{t('controlLogs.col.scene')}</th>
                  <th className={`${controlLogThClass} w-[140px]`}>{t('controlLogs.col.clientIp')}</th>
                  <th className={`${controlLogThClass} w-[140px]`}>{t('controlLogs.col.sessionId')}</th>
                  <th className={`${controlLogThClass} w-[160px]`}>{t('controlLogs.col.dataset')}</th>
                  <th className={`${controlLogThClass} w-[150px]`}>{t('controlLogs.col.property')}</th>
                  <th className={`${controlLogThClass} w-[150px]`}>{t('controlLogs.col.target')}</th>
                  <th className={`${controlLogThClass} w-[95px]`}>{t('controlLogs.col.result')}</th>
                </tr>
              </thead>
              <tbody>
                {controlLogs.length === 0 ? (
                  <tr>
                    <td colSpan={8} className={`${controlLogTdClass} h-[120px] text-center text-muted`}>
                      {t('common.empty')}
                    </td>
                  </tr>
                ) : (
                  [...controlLogs, ...controlLogs].map((log, index) => {
                    const cycle = Math.floor(index / controlLogs.length)
                    const ok = log.resultStatus === 'success'
                    return (
                      <tr key={`${log.id}-${cycle}`} className="transition-colors hover:bg-surface-2">
                        <td className={`${controlLogTdClass} whitespace-nowrap text-muted`}>
                          {formatRuntimeDateTime(log.createdTime, locale)}
                        </td>
                        <td className={controlLogTdClass}>
                          <span className="block min-w-0 truncate font-medium" title={log.sceneName || log.sceneId}>
                            {log.sceneName || log.sceneId || '—'}
                          </span>
                        </td>
                        <td className={controlLogTdClass}>
                          <span className="block min-w-0 truncate font-mono text-muted" title={log.clientIp}>
                            {log.clientIp || '—'}
                          </span>
                        </td>
                        <td className={controlLogTdClass}>
                          <span className="block min-w-0 truncate font-mono text-muted" title={log.sessionId}>
                            {log.sessionId || '—'}
                          </span>
                        </td>
                        <td className={controlLogTdClass}>
                          <span className="block min-w-0 truncate" title={log.datasetName || log.datasetId}>
                            {log.datasetName || log.datasetId || '—'}
                          </span>
                        </td>
                        <td className={controlLogTdClass}>
                          <span className="block min-w-0 truncate" title={log.propertySummary}>
                            {log.propertySummary || '—'}
                          </span>
                        </td>
                        <td className={controlLogTdClass}>
                          <span className="block min-w-0 truncate" title={log.targetSummary}>
                            {log.targetSummary || '—'}
                          </span>
                        </td>
                        <td className={controlLogTdClass}>
                          <span
                            className={`inline-flex items-center gap-1 font-medium ${
                              ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                            }`}
                          >
                            {ok ? <CircleCheck className="size-3.5" /> : <CircleX className="size-3.5" />}
                            {ok
                              ? t('controlLogs.status.success')
                              : log.resultStatus === 'denied'
                                ? t('controlLogs.status.denied')
                                : t('controlLogs.status.failed')}
                          </span>
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <div className={`p-4 ${overviewCardClass}`}>
          <div>
            <div className="flex items-center gap-1.5 text-[15px] leading-[22px] font-semibold text-fg">
              <Cpu className="size-4 text-faint" />
              {t('overview.cpu.title')}
            </div>
            <p className="mt-0.5 text-[13px] leading-5 text-muted">{t('overview.cpu.hint')}</p>
          </div>
          <div className="mt-4 flex items-center justify-around gap-2">
            {(['1min', '5min', '15min'] as const).map((key) => (
              <GaugeRing
                key={key}
                value={percentValue(cpu?.cpus?.[key])}
                label={key}
                size={72}
                strokeWidth={6}
              />
            ))}
          </div>
        </div>

        <div className={`flex flex-col p-4 ${overviewCardClass}`}>
          <div>
            <div className="flex items-center gap-1.5 text-[15px] leading-[22px] font-semibold text-fg">
              <MemoryStick className="size-4 text-faint" />
              {t('overview.mem.title')}
            </div>
            <p className="mt-0.5 text-[13px] leading-5 text-muted">{t('overview.mem.hint')}</p>
          </div>
          <div className="mt-4 flex flex-1 items-center gap-5">
            {memData ? (
              <>
                <GaugeRing value={percentValue(memData.UsedPercent)} size={84} strokeWidth={7} />
                <div className="min-w-0 space-y-1 text-sm">
                  <div className="text-[13px] text-muted">{t('overview.mem.used')}</div>
                  <p className="font-semibold text-fg tabular">{memData.Used}</p>
                  <div className="text-[13px] text-muted">{t('overview.mem.total')}</div>
                  <p className="font-semibold text-fg tabular">{memData.Total}</p>
                </div>
              </>
            ) : (
              <p className="text-xs text-faint">{t('common.empty')}</p>
            )}
          </div>
        </div>

        <div className={`p-4 ${overviewCardClass}`}>
          <div>
            <div className="flex items-center gap-1.5 text-[15px] leading-[22px] font-semibold text-fg">
              <HardDrive className="size-4 text-faint" />
              {t('overview.disk.title')}
            </div>
            <p className="mt-0.5 text-[13px] leading-5 text-muted">{t('overview.disk.hint')}</p>
          </div>
          <div className="mt-4">
            {diskEntries.length === 0 ? (
              <p className="text-xs text-faint">{t('common.empty')}</p>
            ) : (
              <div className="space-y-2.5">
                {diskEntries.slice(0, 3).map(([mount, info]) => {
                  const val = percentValue(info.UsedPercent)
                  const barColor =
                    val >= 90 ? 'bg-danger' : val >= 75 ? 'bg-warning' : 'bg-success'
                  return (
                    <div key={mount} title={mount}>
                      <div className="mb-1.5 flex items-baseline justify-between gap-2 text-[13px]">
                        <span className="truncate font-medium text-fg/85">{mount}</span>
                        <span className="shrink-0 font-medium text-muted tabular">
                          {info.UsedPercent}
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-surface-3">
                        <div
                          className={`h-full rounded-full ${barColor}`}
                          style={{ width: `${val}%` }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      <ControlLogsDialog
        open={controlLogsDialogOpen}
        onClose={() => setControlLogsDialogOpen(false)}
      />

      {secretOpen ? createPortal(
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4"
          onClick={() => setSecretOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t('overview.secret.title')}
            tabIndex={-1}
            className="animate-pop relative w-[calc(100vw-2rem)] max-w-lg rounded border border-border bg-surface text-fg shadow-2xl outline-none"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 px-4 pt-4">
              <h2 className="text-base leading-6 font-semibold tracking-tight text-fg">
                {t('overview.secret.title')}
              </h2>
              <button
                type="button"
                aria-label={t('common.close')}
                title={t('common.close')}
                onClick={() => setSecretOpen(false)}
                className="flex size-8 shrink-0 items-center justify-center rounded text-muted transition-colors hover:bg-surface-2 hover:text-fg"
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="px-4 py-3">
              <div className="flex flex-nowrap items-center gap-2 rounded border border-border bg-surface-2 px-3 py-2">
                <code
                  title={meta?.secret}
                  className="block min-w-0 flex-1 truncate whitespace-nowrap font-mono text-[13px] text-fg"
                >
                  {meta?.secret || t('common.unset')}
                </code>
                {meta?.secret ? (
                  <button
                    type="button"
                    aria-label={copied === 'secret' ? t('common.copied') : t('overview.secret.copy')}
                    onClick={() => void copyValue(meta.secret, 'secret')}
                    className="inline-flex shrink-0 items-center gap-1 rounded p-1.5 text-xs text-muted transition-colors hover:bg-surface-3 hover:text-fg"
                  >
                    {copied === 'secret' ? (
                      <Check className="size-3.5 text-primary" />
                    ) : (
                      <Copy className="size-3.5" />
                    )}
                    {copied === 'secret' ? <span>{t('common.copied')}</span> : null}
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        </div>,
        document.body,
      ) : null}
    </div>
  )
}
