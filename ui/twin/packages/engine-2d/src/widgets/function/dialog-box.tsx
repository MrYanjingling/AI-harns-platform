import { Group, Line, Rect, Text } from 'react-konva'

import { buildBorderSection } from '../helpers'
import type { WidgetDefinition } from '../types'

export const dialogBoxWidget: WidgetDefinition = {
  type: 'dialog-box',
  label: '弹框容器',
  category: 'function',
  inIconDesigner: false,
  defaultSize: { width: 340, height: 210 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-violet-400`}><rect x="4" y="6" width="20" height="16" rx="2.5" fill="currentColor" fillOpacity="0.15" stroke="currentColor" strokeWidth="1.6" /><line x1="4" y1="11" x2="24" y2="11" stroke="currentColor" strokeWidth="1.4" /><circle cx="20.5" cy="8.5" r="1.1" fill="currentColor" /></svg>
  ),
  /** 1:1 对照 CDP dialog.* 属性定义（含标题栏、右上角关闭按钮、底部取消/确定按钮栏） */
  getInspectorSections: (node) => {
    const wc = node.widgetConfig ?? {}
    const titleVisible = wc.dialogTitleVisible !== false
    const footerVisible = wc.dialogFooterVisible !== false
    return [
      {
        id: 'dialog-box-cdp',
        title: '弹窗',
        badge: 'CDP',
        fields: [
          { kind: 'wBoolean', key: 'dialogTitleVisible', label: '标题显示', fallback: true },
          ...(titleVisible
            ? [
                { kind: 'text' as const, key: 'text' as const, label: '弹窗标题', placeholder: '系统提示' },
                { kind: 'wColor' as const, key: 'dialogTitleBg' as const, label: '标题背景', fallback: '#1e293b' },
                { kind: 'wBoolean' as const, key: 'dialogClosable' as const, label: '显示右上角关闭按钮', fallback: true },
              ]
            : []),
          { kind: 'wText', key: 'dialogMessage', label: '提示信息', placeholder: '请输入弹窗提示内容…' },
          { kind: 'color', key: 'fill', label: '弹窗背景', fallback: '#0f172a' },
          { kind: 'wBoolean', key: 'dialogModal', label: '是否遮罩', fallback: false },
          { kind: 'wBoolean', key: 'dialogFooterVisible', label: '显示底部按钮栏', fallback: true },
          ...(footerVisible
            ? [
                { kind: 'wText' as const, key: 'dialogCancelText' as const, label: '取消按钮文案', placeholder: '取消' },
                { kind: 'wText' as const, key: 'dialogConfirmText' as const, label: '关闭/确定按钮文案', placeholder: '确定' },
              ]
            : []),
        ],
      },
      buildBorderSection('dialog-box'),
    ]
  },
  renderCanvas: ({ node, w, h, commonProps, effectiveFill, strokeProps }) => {
    const wc = node.widgetConfig ?? {}
    const cr = node.cornerRadius ?? 8
    const titleVisible = wc.dialogTitleVisible !== false
    const closable = wc.dialogClosable !== false
    const footerVisible = wc.dialogFooterVisible !== false
    const titleBg = wc.dialogTitleBg ?? '#1e293b'
    const cancelText = wc.dialogCancelText?.trim() || '取消'
    const confirmText = wc.dialogConfirmText?.trim() || '确定'
    const headerH = titleVisible ? 32 : 0
    const footerH = footerVisible ? 40 : 0
    const btnW = 58
    const btnH = 24
    const btnY = h - footerH + (footerH - btnH) / 2

    return (
      <Group {...commonProps}>
        {wc.dialogModal ? (
          <Rect
            x={-8}
            y={-8}
            width={w + 16}
            height={h + 16}
            cornerRadius={cr + 4}
            fill="rgba(2,6,23,0.45)"
            stroke="#38bdf8"
            strokeWidth={1}
            dash={[4, 4]}
            listening={false}
          />
        ) : null}
        <Rect width={w} height={h} cornerRadius={cr} fill={effectiveFill || '#0f172a'} {...strokeProps} />
        {titleVisible ? (
          <>
            <Rect width={w} height={headerH} cornerRadius={[cr, cr, 0, 0]} fill={titleBg} listening={false} />
            <Line points={[0, headerH, w, headerH]} stroke="#334155" strokeWidth={1} listening={false} />
            <Text
              x={12}
              y={9}
              width={Math.max(40, w - (closable ? 44 : 24))}
              text={node.text || '弹窗标题'}
              fill="#f8fafc"
              fontSize={12}
              fontStyle="bold"
              ellipsis
              wrap="none"
              listening={false}
            />
            {closable ? (
              <Group x={w - 28} y={6} listening={false}>
                <Rect width={20} height={20} cornerRadius={4} fill="rgba(148,163,184,0.12)" />
                <Text x={0} y={2} width={20} align="center" text="×" fill="#cbd5e1" fontSize={14} fontStyle="bold" />
              </Group>
            ) : null}
          </>
        ) : null}
        <Text
          x={14}
          y={headerH + 14}
          width={Math.max(24, w - 28)}
          height={Math.max(20, h - headerH - footerH - 24)}
          text={wc.dialogMessage || '弹窗内容区域（可配置提示信息或放置子组件）'}
          fill="#94a3b8"
          fontSize={11}
          ellipsis
          listening={false}
        />
        {footerVisible ? (
          <Group listening={false}>
            <Line points={[0, h - footerH, w, h - footerH]} stroke="#334155" strokeWidth={1} />
            {/* 取消按钮 */}
            <Rect
              x={Math.max(10, w - btnW * 2 - 20)}
              y={btnY}
              width={btnW}
              height={btnH}
              cornerRadius={4}
              fill="#1e293b"
              stroke="#475569"
              strokeWidth={1}
            />
            <Text
              x={Math.max(10, w - btnW * 2 - 20)}
              y={btnY + 6}
              width={btnW}
              align="center"
              text={cancelText}
              fill="#cbd5e1"
              fontSize={11}
            />
            {/* 确定 / 关闭按钮 */}
            <Rect
              x={Math.max(10, w - btnW - 12)}
              y={btnY}
              width={btnW}
              height={btnH}
              cornerRadius={4}
              fill="#0284c7"
            />
            <Text
              x={Math.max(10, w - btnW - 12)}
              y={btnY + 6}
              width={btnW}
              align="center"
              text={confirmText}
              fill="#ffffff"
              fontSize={11}
              fontStyle="bold"
            />
          </Group>
        ) : null}
      </Group>
    )
  },
}
