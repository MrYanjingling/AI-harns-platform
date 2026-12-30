import { ScenePlayer, type SceneRuntimeAdapter } from '@twin-studio/scene-runtime'
import { Loader2 } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'

import {
  bootstrapRuntimeSession,
  buildRuntimeDatasetStreamUrl,
  controlRuntimeDatasetHttp,
  executeRuntimeDataset,
  fetchEntryBundle,
  fetchReachableScene,
  fetchRuntimeDatasetMeta,
  refreshRuntimeSession,
  RuntimeHttpError,
  type EntryBundleResponse,
} from '@/api/public-api'
import { RuntimeAccessDenied } from '@/pages/RuntimeAccessDenied'
import { translateRuntime, useI18n } from '@/providers/I18nProvider'

const REFRESH_INTERVAL_MS = 90 * 60 * 1000

const RESERVED_QUERY_KEYS = new Set(['token', 'resolution'])

function extractInitialUrlState(): {
  accessToken: string
  resolution: string
  variables: Record<string, unknown>
} {
  const params = new URLSearchParams(window.location.search)
  const accessToken = (params.get('token') ?? '').trim()
  const resolution = (params.get('resolution') ?? '').trim() || 'fit'
  const variables: Record<string, unknown> = {}
  for (const [k, v] of params.entries()) {
    if (RESERVED_QUERY_KEYS.has(k) || !k.trim()) continue
    variables[k.trim()] = v
  }
  return { accessToken, resolution, variables }
}

function stripTokenFromAddressBar(): void {
  try {
    const url = new URL(window.location.href)
    if (!url.searchParams.has('token')) return
    url.searchParams.delete('token')
    const clean = `${url.pathname}${url.search}${url.hash}`
    window.history.replaceState(null, '', clean)
  } catch {
    // ignore history API errors in restricted sandboxed iframes
  }
}

export function RuntimeViewerPage({ publishCode }: { publishCode: string }) {
  const { t, locale } = useI18n()
  const initialUrlState = useMemo(() => extractInitialUrlState(), [])
  const [phase, setPhase] = useState<'loading' | 'ready' | 'denied'>('loading')
  const [deniedReason, setDeniedReason] = useState<string>('')
  const [bundle, setBundle] = useState<EntryBundleResponse | null>(null)
  const [allowControl, setAllowControl] = useState<boolean>(false)

  const runtimeTokenRef = useRef<string>('')
  const allowControlRef = useRef<boolean>(false)
  const sessionId = useMemo(
    () =>
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    [],
  )

  useEffect(() => {
    console.info('[harns-twin-runtime] sessionId:', sessionId)
  }, [sessionId])

  const handleRevoked = useMemo(
    () => (reason?: string) => {
      runtimeTokenRef.current = ''
      setDeniedReason(reason || translateRuntime('viewer.revoked'))
      setPhase('denied')
    },
    [],
  )

  useEffect(() => {
    let cancelled = false
    setPhase('loading')
    setBundle(null)

    const boot = async () => {
      if (!publishCode.trim()) {
        setDeniedReason(translateRuntime('viewer.invalidUrl'))
        setPhase('denied')
        return
      }
      try {
        const bootRes = await bootstrapRuntimeSession(
          publishCode.trim(),
          initialUrlState.accessToken || undefined,
        )
        if (cancelled) return
        stripTokenFromAddressBar()

        runtimeTokenRef.current = bootRes.runtimeToken
        allowControlRef.current = bootRes.allowControl
        setAllowControl(bootRes.allowControl)

        const entryBundle = await fetchEntryBundle(bootRes.runtimeToken, handleRevoked)
        if (cancelled) return
        if (entryBundle.name) {
          document.title = entryBundle.name
        }
        setBundle(entryBundle)
        setPhase('ready')
      } catch (err) {
        if (cancelled) return
        const msg =
          err instanceof Error
            ? err.message
            : translateRuntime('viewer.deniedDefault')
        setDeniedReason(msg)
        setPhase('denied')
      }
    }

    void boot()
    return () => {
      cancelled = true
    }
  }, [handleRevoked, initialUrlState.accessToken, publishCode])

  // Silently refresh X-Runtime-Token every 90 minutes for 7x24 unattended screens without remounting canvas.
  useEffect(() => {
    if (phase !== 'ready') return
    const timer = window.setInterval(() => {
      const curTok = runtimeTokenRef.current
      if (!curTok) return
      void refreshRuntimeSession(curTok, handleRevoked)
        .then((refreshed) => {
          runtimeTokenRef.current = refreshed.runtimeToken
          allowControlRef.current = refreshed.allowControl
          setAllowControl(refreshed.allowControl)
        })
        .catch(() => {
          // 401/403 already routed to handleRevoked
        })
    }, REFRESH_INTERVAL_MS)
    return () => window.clearInterval(timer)
  }, [handleRevoked, phase])

  const adapter = useMemo<SceneRuntimeAdapter>(
    () => ({
      allowControl,
      sessionId,
      onUnauthorized: handleRevoked,
      getDatasetMeta: async (datasetId) => {
        try {
          return await fetchRuntimeDatasetMeta(datasetId, runtimeTokenRef.current)
        } catch (err) {
          if (err instanceof RuntimeHttpError && err.status === 401) {
            handleRevoked(err.message)
          }
          throw err
        }
      },
      executeDataset: async (datasetId, params, isControl) => {
        try {
          return await executeRuntimeDataset(
            datasetId,
            runtimeTokenRef.current,
            params,
            isControl,
            sessionId,
          )
        } catch (err) {
          if (err instanceof RuntimeHttpError && err.status === 401) {
            handleRevoked(err.message)
          }
          throw err
        }
      },
      buildStreamUrl: (datasetId, deviceKeys) =>
        buildRuntimeDatasetStreamUrl(datasetId, runtimeTokenRef.current, deviceKeys),
      controlDatasetHttpFallback: (datasetId, actions) =>
        controlRuntimeDatasetHttp(datasetId, actions, runtimeTokenRef.current, sessionId),
      loadScene: async (sceneIdOrName) => {
        const res = await fetchReachableScene(sceneIdOrName, runtimeTokenRef.current)
        return res
      },
    }),
    [allowControl, handleRevoked, sessionId],
  )

  if (phase === 'denied') {
    return <RuntimeAccessDenied reason={deniedReason} />
  }

  if (phase === 'loading' || !bundle) {
    return (
      <div className="flex h-dvh w-screen flex-col items-center justify-center gap-3 bg-slate-950 text-slate-300 select-none">
        <Loader2 className="size-7 animate-spin text-sky-400" />
        <span className="text-xs text-slate-400">{t('viewer.loading')}</span>
      </div>
    )
  }

  return (
    <ScenePlayer
      key={bundle.id}
      initialScene={bundle.scene}
      initialResources={bundle.resources ?? []}
      initialVariables={initialUrlState.variables}
      adapter={adapter}
      resolution={initialUrlState.resolution}
      locale={locale}
    />
  )
}
