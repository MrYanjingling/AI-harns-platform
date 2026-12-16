import * as echarts from 'echarts'
import { AlignCenter, AlignLeft, AlignRight, Bold, Download, Printer } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'

import type { ReportCell, ReportSpec } from '@twin-studio/schema'

const COLS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J']

export const createDefaultReportSpec = (): ReportSpec => ({
  title: '智慧园区 · 能耗与设备运行日报',
  rows: 8,
  cols: 6,
  chartType: 'bar',
  cells: {
    A1: { value: '区域 / 建筑', bold: true, align: 'left', bg: '#1e293b' },
    B1: { value: '在线设备', bold: true, align: 'right', bg: '#1e293b' },
    C1: { value: '日用电量 (kWh)', bold: true, align: 'right', bg: '#1e293b' },
    D1: { value: '峰值功率 (kW)', bold: true, align: 'right', bg: '#1e293b' },
    E1: { value: 'PUE / 能效', bold: true, align: 'right', bg: '#1e293b' },
    F1: { value: '运行状态', bold: true, align: 'center', bg: '#1e293b' },

    A2: { value: 'A 栋 · 研发中心', bold: false, align: 'left' },
    B2: { value: '48', bold: false, align: 'right' },
    C2: { value: '4280', bold: false, align: 'right' },
    D2: { value: '342', bold: false, align: 'right' },
    E2: { value: '1.18', bold: false, align: 'right' },
    F2: { value: '正常', bold: false, align: 'center', color: '#34d399' },

    A3: { value: 'B 栋 · 数据中心', bold: false, align: 'left' },
    B3: { value: '64', bold: false, align: 'right' },
    C3: { value: '8640', bold: false, align: 'right' },
    D3: { value: '510', bold: false, align: 'right' },
    E3: { value: '1.24', bold: false, align: 'right' },
    F3: { value: '正常', bold: false, align: 'center', color: '#34d399' },

    A4: { value: '冷站制冷机房', bold: false, align: 'left' },
    B4: { value: '22', bold: false, align: 'right' },
    C4: { value: '3120', bold: false, align: 'right' },
    D4: { value: '215', bold: false, align: 'right' },
    E4: { value: '1.15', bold: false, align: 'right' },
    F4: { value: '正常', bold: false, align: 'center', color: '#34d399' },

    A5: { value: '地下车库与照明', bold: false, align: 'left' },
    B5: { value: '35', bold: false, align: 'right' },
    C5: { value: '1490', bold: false, align: 'right' },
    D5: { value: '98', bold: false, align: 'right' },
    E5: { value: '1.08', bold: false, align: 'right' },
    F5: { value: '预警', bold: false, align: 'center', color: '#f59e0b' },

    A6: { value: '合计 / 均值', bold: true, align: 'left', bg: '#0f172a' },
    B6: { value: '=SUM(B2:B5)', bold: true, align: 'right', bg: '#0f172a' },
    C6: { value: '=SUM(C2:C5)', bold: true, align: 'right', bg: '#0f172a' },
    D6: { value: '=SUM(D2:D5)', bold: true, align: 'right', bg: '#0f172a' },
    E6: { value: '=AVG(E2:E5)', bold: true, align: 'right', bg: '#0f172a' },
    F6: { value: '统计自动计算', bold: true, align: 'center', bg: '#0f172a', color: '#38bdf8' },
  },
})

const evalFormula = (raw: string, cells: Record<string, ReportCell>): string => {
  if (!raw.startsWith('=')) return raw
  const match = raw.match(/^=(SUM|AVG)\(([A-Z])(\d+):([A-Z])(\d+)\)$/i)
  if (!match) return raw
  const [, fn, colA, r1Str, colB, r2Str] = match
  if (!fn || !colA || !colB || colA.toUpperCase() !== colB.toUpperCase()) return raw
  const r1 = Number(r1Str)
  const r2 = Number(r2Str)
  const vals: number[] = []
  for (let r = Math.min(r1, r2); r <= Math.max(r1, r2); r++) {
    const v = Number(cells[`${colA.toUpperCase()}${r}`]?.value ?? '')
    if (!Number.isNaN(v)) vals.push(v)
  }
  if (!vals.length) return '0'
  const sum = vals.reduce((a, b) => a + b, 0)
  return fn.toUpperCase() === 'AVG' ? (sum / vals.length).toFixed(2) : String(Math.round(sum * 100) / 100)
}

export interface ReportDesignerProps {
  spec: ReportSpec
  mode: 'edit' | 'preview'
  onChange: (next: ReportSpec) => void
}

export function ReportDesigner({ spec, mode, onChange }: ReportDesignerProps) {
  const [selectedKey, setSelectedKey] = useState('A1')
  const chartRef = useRef<HTMLDivElement>(null)

  const currentCell: ReportCell = spec.cells[selectedKey] ?? {
    value: '',
    bold: false,
    align: 'left',
  }

  const updateCell = (key: string, patch: Partial<ReportCell>) => {
    const prev = spec.cells[key] ?? { value: '', bold: false, align: 'left' as const }
    onChange({
      ...spec,
      cells: { ...spec.cells, [key]: { ...prev, ...patch } },
    })
  }

  const chartData = useMemo(() => {
    const labels: string[] = []
    const values: number[] = []
    for (let r = 2; r <= spec.rows; r++) {
      const label = spec.cells[`A${r}`]?.value ?? ''
      const num = Number(spec.cells[`C${r}`]?.value ?? '')
      if (label && !label.includes('合计') && !Number.isNaN(num) && num > 0) {
        labels.push(label)
        values.push(num)
      }
    }
    return { labels, values }
  }, [spec.cells, spec.rows])

  useEffect(() => {
    if (spec.chartType === 'none' || !chartRef.current) return
    const chart = echarts.init(chartRef.current)
    const option: echarts.EChartsOption =
      spec.chartType === 'pie'
        ? {
            backgroundColor: 'transparent',
            tooltip: { trigger: 'item' },
            series: [
              {
                type: 'pie',
                radius: ['38%', '70%'],
                label: { color: '#cbd5e1', fontSize: 12 },
                data: chartData.labels.map((name, i) => ({ name, value: chartData.values[i] ?? 0 })),
              },
            ],
          }
        : {
            backgroundColor: 'transparent',
            tooltip: { trigger: 'axis' },
            grid: { left: 52, right: 20, top: 24, bottom: 32 },
            xAxis: {
              type: 'category',
              data: chartData.labels,
              axisLabel: { color: '#94a3b8', fontSize: 11 },
            },
            yAxis: {
              type: 'value',
              axisLabel: { color: '#94a3b8', fontSize: 11 },
              splitLine: { lineStyle: { color: '#1e293b' } },
            },
            series: [
              {
                name: '日用电量 (kWh)',
                type: spec.chartType,
                smooth: true,
                data: chartData.values,
                itemStyle: { color: '#38bdf8', borderRadius: [4, 4, 0, 0] },
              },
            ],
          }
    chart.setOption(option)
    const onResize = () => chart.resize()
    window.addEventListener('resize', onResize)
    return () => {
      window.removeEventListener('resize', onResize)
      chart.dispose()
    }
  }, [spec.chartType, chartData])

  const exportCsv = () => {
    const lines: string[] = []
    for (let r = 1; r <= spec.rows; r++) {
      const cols: string[] = []
      for (let c = 0; c < spec.cols; c++) {
        const key = `${COLS[c]}${r}`
        cols.push(`"${evalFormula(spec.cells[key]?.value ?? '', spec.cells).replace(/"/g, '""')}"`)
      }
      lines.push(cols.join(','))
    }
    const blob = new Blob([`\uFEFF${lines.join('\n')}`], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${spec.title}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-slate-950 text-xs text-slate-100">
      {mode === 'edit' ? (
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 bg-slate-900 px-3 py-2">
          <span className="rounded bg-slate-800 px-2 py-1 font-mono text-sky-400">{selectedKey}</span>
          <input
            value={currentCell.value}
            onChange={(e) => updateCell(selectedKey, { value: e.target.value })}
            placeholder="输入内容或公式，例如 =SUM(C2:C5) / =AVG(E2:E5)"
            className="min-w-56 flex-1 rounded border border-slate-700 bg-slate-950 px-2 py-1 text-slate-100 outline-none focus:border-sky-500"
          />
          <button
            type="button"
            onClick={() => updateCell(selectedKey, { bold: !currentCell.bold })}
            className={`rounded p-1.5 ${currentCell.bold ? 'bg-sky-600 text-white' : 'text-slate-300 hover:bg-slate-800'}`}
          >
            <Bold className="size-3.5" />
          </button>
          {(
            [
              ['left', AlignLeft],
              ['center', AlignCenter],
              ['right', AlignRight],
            ] as const
          ).map(([align, Icon]) => (
            <button
              key={align}
              type="button"
              onClick={() => updateCell(selectedKey, { align })}
              className={`rounded p-1.5 ${currentCell.align === align ? 'bg-sky-600 text-white' : 'text-slate-300 hover:bg-slate-800'}`}
            >
              <Icon className="size-3.5" />
            </button>
          ))}
          <select
            value={spec.chartType}
            onChange={(e) => onChange({ ...spec, chartType: e.target.value as ReportSpec['chartType'] })}
            className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-slate-200"
          >
            <option value="bar">联动柱状图</option>
            <option value="line">联动折线图</option>
            <option value="pie">联动饼图</option>
            <option value="none">不显示图表</option>
          </select>
          <button type="button" onClick={exportCsv} className="flex items-center gap-1 rounded border border-slate-700 px-2 py-1 hover:bg-slate-800">
            <Download className="size-3.5" /> 导出 CSV
          </button>
          <button type="button" onClick={() => window.print()} className="flex items-center gap-1 rounded border border-slate-700 px-2 py-1 hover:bg-slate-800">
            <Printer className="size-3.5" /> 打印
          </button>
        </div>
      ) : null}

      <div className="flex-1 overflow-auto p-6">
        <div className="mx-auto max-w-5xl space-y-5 rounded-xl border border-slate-800 bg-slate-900/90 p-6 shadow-xl">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            {mode === 'edit' ? (
              <input
                value={spec.title}
                onChange={(e) => onChange({ ...spec, title: e.target.value })}
                className="w-full bg-transparent text-lg font-semibold text-slate-100 outline-none"
              />
            ) : (
              <h1 className="text-lg font-semibold text-slate-100">{spec.title}</h1>
            )}
            <span className="shrink-0 text-[11px] text-slate-400">支持公式：=SUM / =AVG</span>
          </div>

          <div className="overflow-x-auto rounded-lg border border-slate-800">
            <table className="w-full border-collapse text-xs">
              {mode === 'edit' ? (
                <thead>
                  <tr className="bg-slate-950 text-slate-500">
                    <th className="w-10 border border-slate-800 py-1 text-center">#</th>
                    {COLS.slice(0, spec.cols).map((c) => (
                      <th key={c} className="border border-slate-800 py-1 text-center font-mono">
                        {c}
                      </th>
                    ))}
                  </tr>
                </thead>
              ) : null}
              <tbody>
                {Array.from({ length: spec.rows }, (_, ri) => {
                  const r = ri + 1
                  return (
                    <tr key={r}>
                      {mode === 'edit' ? (
                        <td className="border border-slate-800 bg-slate-950 py-2 text-center font-mono text-slate-500">
                          {r}
                        </td>
                      ) : null}
                      {COLS.slice(0, spec.cols).map((c) => {
                        const key = `${c}${r}`
                        const cell = spec.cells[key]
                        const display = evalFormula(cell?.value ?? '', spec.cells)
                        const isSelected = mode === 'edit' && selectedKey === key
                        return (
                          <td
                            key={key}
                            onClick={() => mode === 'edit' && setSelectedKey(key)}
                            style={{
                              backgroundColor: cell?.bg,
                              color: cell?.color,
                              textAlign: cell?.align ?? 'left',
                            }}
                            className={`min-w-28 cursor-pointer border border-slate-800 px-3 py-2 ${
                              cell?.bold ? 'font-semibold' : ''
                            } ${isSelected ? 'ring-2 ring-sky-500 ring-inset' : ''}`}
                          >
                            {display}
                          </td>
                        )
                      })}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {spec.chartType !== 'none' ? (
            <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-4">
              <div className="mb-2 text-xs font-medium text-slate-300">报表数据联动图表（ECharts）</div>
              <div ref={chartRef} className="h-64 w-full" />
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )
}
