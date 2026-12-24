import { useEffect, useRef, useState } from 'react'
import type { Node2D } from '@twin-studio/schema'
import type { RankAnimationRowInput } from './rankChartDraw'
import { getRankItems, RANK_CHART_DEFAULT_ICONS, type RankChartConfig, type RankSnapshot } from './rankChartStyle'

interface AnimItem {
  key: string
  index: number
  label: string
  icon?: string
  seriesName?: string
  num: number
  startNum: number
  endNum: number
  rankIcon?: string
}
interface AnimRuntime {
  active: boolean
  paused: boolean
  phase: 'increase' | 'move'
  phaseStart: number
  phaseElapsed: number
  duration: number
  snapshotIndex: number
  snapshots: RankSnapshot[]
  items: AnimItem[]
  previousOrder: string[]
  moveFrom: Record<string, number>
  raf: number
}
export type RankAnimationEvent = (trigger: string, payload: Record<string, unknown>) => void

function num(v: unknown, fallback: number): number { const n = Number(v); return Number.isFinite(n) ? n : fallback }
function nowMs(): number { return typeof performance !== 'undefined' ? performance.now() : Date.now() }
function snapshotDuration(snapshot: RankSnapshot | undefined, field: 'increaseTime' | 'sortTime', fallback: number): number {
  if (!snapshot) return fallback
  for (const item of snapshot.dataSource) {
    if (item[field] !== undefined && Number.isFinite(Number(item[field]))) return Math.max(0, Number(item[field]))
  }
  return fallback
}
function rowsFromItems(items: AnimItem[], config: RankChartConfig, offsets?: Record<string, number>): RankAnimationRowInput[] {
  const rankIcons = Array.isArray(config.rankIcons) && config.rankIcons.length > 0 ? config.rankIcons : RANK_CHART_DEFAULT_ICONS
  return items.map((item, pos) => ({
    item: {
      key: item.key,
      label: item.label,
      num: item.num,
      ...(item.icon !== undefined ? { icon: item.icon } : {}),
      ...(item.seriesName !== undefined ? { seriesName: item.seriesName } : {}),
    },
    index: item.index,
    rankIcon: config.rankIconFollow ? rankIcons[pos] ?? undefined : undefined,
    offsetY: offsets?.[item.key] ?? 0,
  }))
}
function sortItems(items: AnimItem[]): AnimItem[] {
  return [...items].sort((a, b) => b.num - a.num || a.index - b.index)
}
function emitRanking(event: RankAnimationEvent | undefined, items: AnimItem[], snapshotIndex: number, rankPercent: number, maxNum: number) {
  if (!event) return
  const safeMax = Math.max(1, num(maxNum, 1))
  event('ranking', {
    kind: 'ranking',
    rankSource: items.map((item, pos) => ({
      key: item.key,
      label: item.label,
      ...(item.icon !== undefined ? { icon: item.icon } : {}),
      ...(item.seriesName !== undefined ? { seriesName: item.seriesName } : {}),
      num: item.num,
      startNum: item.startNum,
      endNum: item.endNum,
      percent: item.num / safeMax,
      index: pos,
      rankIcon: item.rankIcon,
    })),
    rankIndex: snapshotIndex,
    rankPercent,
  })
}

export function useRankChartAnimation(node: Node2D, config: RankChartConfig, onEvent?: RankAnimationEvent): { animatedRows: RankAnimationRowInput[] | null; snapshotIndex: number } {
  const runtimeRef = useRef<AnimRuntime | null>(null)
  const eventRef = useRef<RankAnimationEvent | undefined>(onEvent)
  const rowsRef = useRef<RankAnimationRowInput[] | null>(null)
  const [animatedRows, setAnimatedRows] = useState<RankAnimationRowInput[] | null>(null)
  const [snapshotIndex, setSnapshotIndex] = useState(0)
  eventRef.current = onEvent

  const setRows = (rows: RankAnimationRowInput[] | null, index?: number) => {
    rowsRef.current = rows
    setAnimatedRows(rows)
    if (index !== undefined) setSnapshotIndex(index)
  }

  useEffect(() => {
    const snapshots = getRankItems(node)
    const action = config.action
    const stopRaf = (rtLocal: AnimRuntime) => { if (rtLocal.raf) { cancelAnimationFrame(rtLocal.raf); rtLocal.raf = 0 } }
    const pauseRuntime = (rtLocal: AnimRuntime) => {
      stopRaf(rtLocal)
      if (!rtLocal.paused) { rtLocal.phaseElapsed = Math.min(rtLocal.duration, rtLocal.phaseElapsed + (nowMs() - rtLocal.phaseStart)); rtLocal.paused = true }
    }
    if (!action || action === '') {
      const current = runtimeRef.current
      if (current) stopRaf(current)
      runtimeRef.current = null
      setRows(null, 0)
      return
    }
    if (snapshots.length === 0) {
      const current = runtimeRef.current
      if (current) stopRaf(current)
      runtimeRef.current = null
      setRows(null, 0)
      return
    }
    if (action === 'pause') {
      const existing = runtimeRef.current
      if (existing?.active) pauseRuntime(existing)
      return
    }

    function schedule(rtLocal: AnimRuntime) {
      if (rtLocal.raf || !rtLocal.active || rtLocal.paused) return
      rtLocal.phaseStart = nowMs() - rtLocal.phaseElapsed
      rtLocal.raf = requestAnimationFrame(() => { rtLocal.raf = 0; tickFrame(rtLocal) })
    }

    function makeItemsForSnapshot(snap: RankSnapshot, previous: AnimItem[] | undefined): AnimItem[] {
      const previousByKey = new Map((previous ?? []).map((item) => [item.key, item]))
      return snap.dataSource.filter((it) => (!config.ignoreZero || it.num !== 0)).map((src, index) => {
        const prev = previousByKey.get(src.key)
        const endNum = num(src.num, 0)
        const startNum = prev ? prev.num : (config.increaseFromZero ? 0 : endNum)
        return {
          key: src.key,
          index,
          label: src.label,
          num: startNum,
          startNum,
          endNum,
          ...(src.icon !== undefined ? { icon: src.icon } : {}),
          ...(src.seriesName !== undefined ? { seriesName: src.seriesName } : {}),
        }
      })
    }

    function startIncrease(rtLocal: AnimRuntime, index: number, previous?: AnimItem[], fireStep?: { oldValue?: number; newValue: number }) {
      const snapshot = snapshots[index]
      if (!snapshot) return
      const items = makeItemsForSnapshot(snapshot, previous)
      rtLocal.snapshotIndex = index
      rtLocal.phase = 'increase'
      rtLocal.phaseElapsed = 0
      rtLocal.phaseStart = nowMs()
      rtLocal.duration = Math.max(0, snapshotDuration(snapshot, 'increaseTime', 5000))
      rtLocal.items = items
      rtLocal.previousOrder = previous ? previous.map((item) => item.key) : items.map((item) => item.key)

      rtLocal.moveFrom = {}
      rtLocal.paused = false
      setSnapshotIndex(index)
      if (fireStep) eventRef.current?.('onStepRankChange', { kind: 'onStepRankChange', ...fireStep })
      emitRanking(eventRef.current, items, index, 0, config.maxNum)
      setRows(rowsFromItems(sortItems(items), config), index)
    }

    function advanceSnapshot(rtLocal: AnimRuntime) {
      if (!rtLocal.active) return
      const lastIndex = rtLocal.snapshots.length - 1
      if (rtLocal.snapshotIndex < lastIndex) {
        const nextIndex = rtLocal.snapshotIndex + 1
        const previousIndex = rtLocal.snapshotIndex
        startIncrease(rtLocal, nextIndex, rtLocal.items, { oldValue: previousIndex, newValue: nextIndex })
        schedule(rtLocal)
        return
      }
      if (!config.loop) {
        rtLocal.active = false
        stopRaf(rtLocal)
        eventRef.current?.('onRankEnded', { kind: 'onRankEnded' })
        return
      }
      eventRef.current?.('onStepRankChange', { kind: 'onStepRankChange', oldValue: lastIndex, newValue: 0 })
      startIncrease(rtLocal, 0, rtLocal.items)
      eventRef.current?.('onRankEnded', { kind: 'onRankEnded' })
      schedule(rtLocal)
    }

    function finishIncrease(rtLocal: AnimRuntime) {
      rtLocal.items.forEach((item) => { item.num = item.endNum })
      const finalItems = sortItems(rtLocal.items)
      const finalKeys = finalItems.map((item) => item.key)
      const orderChanged = finalKeys.some((key, idx) => rtLocal.previousOrder[idx] !== key)
      rtLocal.items = finalItems
      if (config.rankIconFollow && orderChanged) {
        const sortDuration = Math.max(0, snapshotDuration(rtLocal.snapshots[rtLocal.snapshotIndex], 'sortTime', 500))
        if (sortDuration > 0) {
          const from: Record<string, number> = {}
          rtLocal.previousOrder.forEach((key, idx) => { from[key] = idx })
          rtLocal.phase = 'move'
          rtLocal.phaseElapsed = 0
          rtLocal.phaseStart = nowMs()
          rtLocal.duration = sortDuration
          rtLocal.moveFrom = from
          rtLocal.paused = false
          schedule(rtLocal)
          return
        }
      }
      advanceSnapshot(rtLocal)
    }

    function tickFrame(rtLocal: AnimRuntime) {
      if (!rtLocal.active || rtLocal.paused) return
      const elapsed = Math.min(rtLocal.duration, rtLocal.phaseElapsed + Math.max(0, nowMs() - rtLocal.phaseStart))
      if (rtLocal.phase === 'increase') {
        const p = rtLocal.duration > 0 ? Math.min(1, elapsed / rtLocal.duration) : 1
        rtLocal.items.forEach((item) => { item.num = item.startNum + p * (item.endNum - item.startNum) })
        const sorted = sortItems(rtLocal.items)
        const rankIcons = Array.isArray(config.rankIcons) && config.rankIcons.length > 0 ? config.rankIcons : RANK_CHART_DEFAULT_ICONS
        sorted.forEach((item, idx) => { item.rankIcon = config.rankIconFollow ? rankIcons[idx] ?? undefined : undefined })
        emitRanking(eventRef.current, sorted, rtLocal.snapshotIndex, p, config.maxNum)
        setRows(rowsFromItems(sorted, config), rtLocal.snapshotIndex)
        if (p >= 1) { rtLocal.phaseElapsed = rtLocal.duration; finishIncrease(rtLocal); return }
      } else {
        const p = rtLocal.duration > 0 ? Math.min(1, elapsed / rtLocal.duration) : 1
        const rowStep = Math.max(2, num(config.barHeight, 20)) + Math.max(0, num(config.barLineGap, 15))
        const offsets: Record<string, number> = {}
        rtLocal.items.forEach((item, idx) => {
          const fromIdx = rtLocal.moveFrom[item.key] ?? idx
          offsets[item.key] = (fromIdx - idx) * rowStep * (1 - p)
        })
        setRows(rowsFromItems(rtLocal.items, config, offsets), rtLocal.snapshotIndex)
        if (p >= 1) {
          rtLocal.phaseElapsed = rtLocal.duration
          advanceSnapshot(rtLocal)
          return
        }
      }
      rtLocal.phaseElapsed = elapsed
      schedule(rtLocal)
    }

    if (action === 'resume') {
      const existing = runtimeRef.current
      if (existing?.active) {
        existing.paused = false
        schedule(existing)
      }
      return
    }

    const old = runtimeRef.current
    if (old) stopRaf(old)
    const rt: AnimRuntime = {
      active: true,
      paused: false,
      phase: 'increase',
      phaseStart: nowMs(),
      phaseElapsed: 0,
      duration: 0,
      snapshotIndex: 0,
      snapshots,
      items: [],
      previousOrder: [],
      moveFrom: {},
      raf: 0,
    }
    runtimeRef.current = rt
    if (action === 'replay') eventRef.current?.('onStepRankChange', { kind: 'onStepRankChange', oldValue: rt.snapshotIndex, newValue: 0 })
    startIncrease(rt, 0, undefined, action === 'play' || action === 'replay' ? { newValue: 0 } : undefined)
    if (rt.duration <= 0) tickFrame(rt)
    else schedule(rt)
    return () => { stopRaf(rt) }
  }, [node.chartData?.rankItems, config.action, config.maxNum, config.loop, config.increaseFromZero, config.rankIconFollow, config.rankIcons, config.ignoreZero, config.barHeight, config.barLineGap])

  return { animatedRows: rowsRef.current ?? animatedRows, snapshotIndex }
}
