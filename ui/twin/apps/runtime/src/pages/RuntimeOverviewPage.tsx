import {
  Activity,
  ArrowRight,
  Boxes,
  Check,
  CircleCheck,
  CirclePause,
  Copy,
  Cpu,
  HardDrive,
  KeyRound,
  Link2,
  MemoryStick,
  MonitorPlay,
  Server,
  X,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'

import {
  getRuntimeCpu,
  getRuntimeDisk,
  getRuntimeMem,
  getRuntimeMeta,
  listRuntimeScenes,
  type RuntimeCpuResponse,
  type RuntimeDiskResponse,
  type RuntimeMemResponse,
  type RuntimeMeta,
  type RuntimeSceneItem,
} from '@/api/admin-api'
import { toast } from '@/components/Toast'
import { copyText } from '@/lib/clipboard'
import {
  formatRuntimeDateTime,
  formatRuntimeUptime,
  useI18n,
  type TranslateFn,
} from '@/providers/I18nProvider'

const overviewCardClass =
  'rounded-lg border-[1.5px] border-border-strong/75 bg-surface shadow-[0_1px_3px_rgba(28,47,76,0.06)]'

function categoryLabel(cat: string, t: TranslateFn): string {
  if (cat === 'dashboard') return t('category.dashboard')
  if (cat === 'scene3d') return t('category.scene3d')
  return t('category.scada')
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

export function RuntimeOverviewPage({
  publicUrl,
  storageDriver,
  onOpenScenes,
}: {
  publicUrl: string
  storageDriver: string
  onOpenScenes?: () => void
}) {
  const { t, locale } = useI18n()
  const [meta, setMeta] = useState<RuntimeMeta | null>(null)
  const [cpu, setCpu] = useState<RuntimeCpuResponse | null>(null)
  const [mem, setMem] = useState<RuntimeMemResponse | null>(null)
  const [disk, setDisk] = useState<RuntimeDiskResponse | null>(null)
  const [scenes, setScenes] = useState<RuntimeSceneItem[]>([])
  const [totalScenes, setTotalScenes] = useState(0)
  const [loading, setLoading] = useState(true)
  const [secretOpen, setSecretOpen] = useState(false)
  const [copied, setCopied] = useState<string | null>(null)

  const load = useCallback(async () => {
    const [metaRes, cpuRes, memRes, diskRes, sceneRes] = await Promise.allSettled([
      getRuntimeMeta(),
      getRuntimeCpu(),
      getRuntimeMem(),
      getRuntimeDisk(),
      listRuntimeScenes({ page: 1, pageSize: 100 }),
    ])
    if (metaRes.status === 'fulfilled') setMeta(metaRes.value)
    if (cpuRes.status === 'fulfilled') setCpu(cpuRes.value)
    if (memRes.status === 'fulfilled') setMem(memRes.value)
    if (diskRes.status === 'fulfilled') setDisk(diskRes.value)
    if (sceneRes.status === 'fulfilled') {
      setScenes(sceneRes.value.list ?? [])
      setTotalScenes(sceneRes.value.total ?? 0)
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    void load()
    const timer = window.setInterval(() => void load(), 10_000)
    return () => window.clearInterval(timer)
  }, [load])

  const stats = useMemo(() => {
    const online = scenes.filter((item) => item.status === 1).length
    const links = scenes.reduce((sum, item) => sum + (item.linkCount ?? 0), 0)
    return { total: totalScenes || scenes.length, online, offline: scenes.length - online, links }
  }, [scenes, totalScenes])

  const recentScenes = useMemo(
    () =>
      [...scenes]
        .sort((a, b) => new Date(b.importedAt).getTime() - new Date(a.importedAt).getTime())
        .slice(0, 5),
    [scenes],
  )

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

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <button type="button" onClick={onOpenScenes} className="block text-left">
          <StatCard
            icon={<MonitorPlay className="size-4" />}
            label={t('overview.stat.scenes')}
            value={`${stats.total}/${stats.online}`}
            hint={t('overview.stat.scenesHint')}
            tone="primary"
          />
        </button>
        <StatCard
          icon={<Activity className="size-4" />}
          label={t('overview.stat.onlineScenes')}
          value={String(stats.online)}
          hint={t('overview.stat.onlineScenesHint', { count: stats.offline })}
          tone="success"
        />
        <StatCard
          icon={<Link2 className="size-4" />}
          label={t('overview.stat.links')}
          value={String(stats.links)}
          hint={t('overview.stat.linksHint')}
          tone="success"
        />
        <StatCard
          icon={<Boxes className="size-4" />}
          label={t('overview.stat.storage')}
          value={(storageDriver || '—').toUpperCase()}
          hint={publicUrl || t('overview.stat.storageFallback')}
          tone="neutral"
        />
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

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <div className={`p-4 ${overviewCardClass}`}>
          <div className="flex items-center justify-between gap-2">
            <div className="text-[15px] leading-[22px] font-semibold text-fg">
              {t('overview.recentScenes')}
            </div>
            {onOpenScenes ? (
              <button
                type="button"
                onClick={onOpenScenes}
                className="inline-flex items-center gap-1 text-[13px] leading-relaxed text-muted transition-colors hover:text-fg"
              >
                {t('overview.viewAll')}
                <ArrowRight className="size-3" />
              </button>
            ) : null}
          </div>
          <div className="mt-3 min-h-[260px] space-y-1.5">
            {loading ? (
              <div className="space-y-2">
                {Array.from({ length: 3 }).map((_, index) => (
                  <div key={index} className="h-11 animate-pulse rounded bg-surface-2" />
                ))}
              </div>
            ) : recentScenes.length === 0 ? (
              <div className="flex h-[240px] items-center justify-center text-sm text-muted">
                {t('common.empty')}
              </div>
            ) : (
              recentScenes.map((scene) => (
                <button
                  key={scene.id}
                  type="button"
                  onClick={onOpenScenes}
                  className="flex w-full items-center justify-between gap-2 rounded border border-border px-3 py-2.5 text-left transition-colors hover:border-border-strong hover:bg-surface-2"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-2.5">
                    <span className="min-w-0 truncate text-[14.5px] leading-[22px] font-medium font-table text-fg">
                      {scene.name}
                    </span>
                    <span className="min-w-0 truncate text-[13px] leading-5 font-normal font-table text-muted">
                      {categoryLabel(scene.category, t)} · {scene.releaseVersion}
                    </span>
                  </div>
                  <span
                    className={`status-badge shrink-0 ${
                      scene.status === 1 ? 'status-badge-success' : 'status-badge-warning'
                    }`}
                  >
                    {scene.status === 1 ? <CircleCheck /> : <CirclePause />}
                    <span>
                      {scene.status === 1
                        ? t('scenes.status.online')
                        : t('scenes.status.offline')}
                    </span>
                  </span>
                </button>
              ))
            )}
          </div>
        </div>

        <div className={`p-4 ${overviewCardClass}`}>
          <div className="text-[15px] leading-[22px] font-semibold text-fg">
            {t('overview.nodeInfo')}
          </div>
          <div className="mt-3 min-h-[260px] space-y-2.5 text-[13.5px]">
            <InfoRow label={t('overview.field.runtimeId')} value={meta?.id || '—'} mono />
            <InfoRow label={t('overview.field.nodeName')} value={meta?.name || '—'} />
            <InfoRow
              label={t('overview.field.instanceVersion')}
              value={meta?.version || '—'}
              mono
            />
            <InfoRow
              label={t('overview.field.initTime')}
              value={formatRuntimeDateTime(meta?.initTime, locale)}
            />
            <InfoRow
              label={t('overview.field.storageDriver')}
              value={(storageDriver || '—').toUpperCase()}
            />
            <InfoRow
              label={t('overview.field.publicUrl')}
              value={publicUrl || t('overview.field.followOrigin')}
              mono
            />
          </div>
        </div>
      </div>

      {secretOpen ? (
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
        </div>
      ) : null}
    </div>
  )
}

function StatCard({
  icon,
  label,
  value,
  hint,
  tone,
}: {
  icon: ReactNode
  label: string
  value: string
  hint: string
  tone: 'primary' | 'success' | 'neutral'
}) {
  const iconTone =
    tone === 'success'
      ? 'bg-success/10 text-success'
      : tone === 'neutral'
        ? 'bg-surface-2 text-muted'
        : 'bg-primary-soft text-primary'

  return (
    <div className={`p-4 transition-colors hover:border-border-strong ${overviewCardClass}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[13px] font-medium text-muted">{label}</span>
        <span className={`flex size-8 items-center justify-center rounded ${iconTone}`}>
          {icon}
        </span>
      </div>
      <div className="mt-2 truncate text-2xl font-semibold text-fg tabular">{value}</div>
      <div className="mt-1 truncate text-[13px] leading-5 text-muted">{hint}</div>
    </div>
  )
}

function InfoRow({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-border pb-2.5 last:border-b-0 last:pb-0">
      <span className="shrink-0 text-muted">{label}</span>
      <span className={`min-w-0 truncate text-right text-fg ${mono ? 'font-mono' : ''}`} title={value}>
        {value}
      </span>
    </div>
  )
}
