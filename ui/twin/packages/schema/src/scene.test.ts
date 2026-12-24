import { describe, expect, it } from 'vitest'

import {
  NODE_EVENT_TRIGGER_TO_DISPLAY_NODE_KEY,
  NODE_EVENT_TRIGGER_TO_INTERACTIVE_KEY,
  createBlankScene,
  createFactoryDemoScene,
  createParkDemoScene,
  nodeAnimationSchema,
  nodeEventSchema,
  nodeEventTriggerSchema,
  sceneDocumentSchema,
  supportsNodeDataBinding,
} from './index'

describe('@twin-studio/schema', () => {
  it('validates built-in 3D demo scenes', () => {
    const park = createParkDemoScene()
    const factory = createFactoryDemoScene()
    expect(sceneDocumentSchema.parse(park).nodes3d.length).toBeGreaterThan(5)
    expect(sceneDocumentSchema.parse(factory).nodes3d.length).toBeGreaterThan(5)
  })

  it('creates blank 2D and 3D scenes cleanly', () => {
    const blank3d = createBlankScene('3d')
    const blank2d = createBlankScene('2d')
    expect(blank3d.mode).toBe('3d')
    expect(blank3d.nodes3d.length).toBe(2)
    expect(blank2d.mode).toBe('2d')
  })

  it('distinguishes data-bound vs static nodes and validates events & animations', () => {
    const blank3d = createBlankScene('3d')
    const staticNode = blank3d.nodes3d[0]!
    expect(supportsNodeDataBinding(staticNode)).toBe(false)
    expect(
      supportsNodeDataBinding({
        ...staticNode,
        customProperties: [{ key: 'temp', label: '温度', type: 'number', value: 25, bindable: true }],
      }),
    ).toBe(true)

    const park = createParkDemoScene()
    const billboard = park.nodes3d.find((n) => n.type === 'billboard')!
    expect(supportsNodeDataBinding(billboard)).toBe(true)

    const videoNode = createBlankScene('2d').nodes2d[0]!
    expect(supportsNodeDataBinding({ ...videoNode, type: 'video2d' as const })).toBe(false)
    expect(supportsNodeDataBinding({ ...videoNode, type: 'video-wall2d' as const })).toBe(false)
    expect(supportsNodeDataBinding({ ...videoNode, type: 'video2d' as const })).toBe(false)
    expect(supportsNodeDataBinding({ ...videoNode, type: 'slider' as const })).toBe(true)
    const parsedSlider = sceneDocumentSchema.parse({
      ...createBlankScene('2d'),
      nodes2d: [
        {
          ...videoNode,
          id: 'slider-test',
          name: 'Slider',
          type: 'slider' as const,
          width: 270,
          height: 50,
          value: 0,
          minValue: -10,
          maxValue: 10,
          widgetConfig: {
            sliderConfig: {
              included: true,
              reverse: false,
              vertical: false,
              step: 0,
              marks: [{ value: 0, label: '0' }],
              barStyle: { width: 4, cornerRadius: 2 },
              sliderStyle: { width: 8, height: 8, cornerRadius: 0.5 },
              valueTipStyle: { enabled: true, gap: 12 },
              markStyle: { gap: 12 },
            },
          },
        },
      ],
    })
    expect(parsedSlider.nodes2d[0]?.widgetConfig?.sliderConfig).toMatchObject({ step: 0, marks: [{ value: 0, label: '0' }] })

    const ev = nodeEventSchema.parse({
      id: 'ev-1',
      trigger: 'dblclick',
      action: 'floorAnim',
      floorGap: 0.85,
    })
    expect(ev.trigger).toBe('dblclick')
    expect(ev.action).toBe('floorAnim')

    const buttonGroupNode = {
      id: 'button-group-test',
      name: 'Button Group',
      type: 'button-group' as const,
      x: 0,
      y: 0,
      width: 300,
      height: 42,
      options: ['按钮1', '按钮2'],
      selectedOption: '按钮1',
      widgetConfig: {
        buttonGroupData: [
          { id: 'bg_1', name: '按钮1', displayName: '按钮1', checked: true, labelStyle: { color: '#ffffff' } },
          { id: 'bg_2', name: '按钮2', displayName: '按钮2' },
        ],
        buttonGroupConfig: {
          groupAlign: 'left',
          groupVAlign: 'top',
          checkMode: true,
          labelStyle: { font: '14px arial, sans-serif' },
        },
      },
    }
    const parsedButtonGroup = sceneDocumentSchema.parse({
      ...createBlankScene('2d'),
      nodes2d: [buttonGroupNode],
    })
    expect(parsedButtonGroup.nodes2d[0]?.type).toBe('button-group')
    expect(parsedButtonGroup.nodes2d[0]?.widgetConfig?.buttonGroupData).toHaveLength(2)
    expect(parsedButtonGroup.nodes2d[0]?.widgetConfig?.buttonGroupConfig?.groupAlign).toBe('left')

    const selectNode = {
      id: 'select-test',
      name: 'Single Select',
      type: 'select' as const,
      x: 0,
      y: 0,
      width: 300,
      height: 42,
      dropdownData: [{ value: 'a', label: '选项A', icon: '' }],
      options: ['选项A'],
      selectedOption: 'a',
      widgetConfig: {
        selectConfig: {
          placeholder: '请选择…',
          padding: [0, 0, 0, 8],
          labelStyle: { color: '#ffffff', font: '14px arial, sans-serif', align: 'left' },
        },
      },
    }
    const parsedSelect = sceneDocumentSchema.parse({
      ...createBlankScene('2d'),
      nodes2d: [selectNode],
    })
    expect(parsedSelect.nodes2d[0]?.type).toBe('select')
    expect(parsedSelect.nodes2d[0]?.dropdownData).toHaveLength(1)
    expect(parsedSelect.nodes2d[0]?.widgetConfig?.selectConfig?.placeholder).toBe('请选择…')

    const tplMultiNode = {
      id: 'tpl-multi-select-test',
      name: '模板多选',
      type: 'tpl-multi-select' as const,
      x: 0,
      y: 0,
      width: 230,
      height: 40,
      dropdownData: [
        { value: 'a', label: '选项A' },
        { value: 'b', label: '选项B' },
      ],
      options: ['选项A', '选项B'],
      selectedOption: 'a,b',
      widgetConfig: {
        dropdownTemplate: 'darkBlue',
        itemStyle: { hGap: 6, labelStyle: { color: '#ffffff' } },
        dropdownProperties: { checkMode: true, rowHeight: 36 },
        transition: { enabled: true, duration: 500, frames: 0, easing: 'easeOut' },
      },
    }
    const parsedTplMulti = sceneDocumentSchema.parse({
      ...createBlankScene('2d'),
      nodes2d: [tplMultiNode],
    })
    expect(parsedTplMulti.nodes2d[0]?.type).toBe('tpl-multi-select')
    expect(parsedTplMulti.nodes2d[0]?.selectedOption).toBe('a,b')
    expect(parsedTplMulti.nodes2d[0]?.widgetConfig?.dropdownTemplate).toBe('darkBlue')
    expect(parsedTplMulti.nodes2d[0]?.widgetConfig?.itemStyle?.hGap).toBe(6)
    expect(parsedTplMulti.nodes2d[0]?.widgetConfig?.dropdownProperties?.checkMode).toBe(true)
    expect(supportsNodeDataBinding(parsedTplMulti.nodes2d[0]!)).toBe(true)

    const blank2d = createBlankScene('2d')
    const datePickerNode = {
      id: 'date-picker-1',
      type: 'date-picker' as const,
      name: '日期选择组件1',
      x: 0,
      y: 0,
      width: 300,
      height: 42,
      text: '2026-11-28',
      widgetConfig: {
        dropdownTemplate: 'darkBlue',
        datePickerConfig: {
          format: 'YYYY-MM-DD',
          dropdownProperties: { pickerType: 'dateRange', pickerWidth: 280 },
        },
      },
    }
    const parsedDatePicker = sceneDocumentSchema.parse({ ...blank2d, nodes2d: [datePickerNode] })
    expect(parsedDatePicker.nodes2d[0]?.type).toBe('date-picker')
    expect(parsedDatePicker.nodes2d[0]?.widgetConfig?.datePickerConfig?.format).toBe('YYYY-MM-DD')
    expect((parsedDatePicker.nodes2d[0]?.widgetConfig?.datePickerConfig?.dropdownProperties as any)?.pickerType).toBe('dateRange')
    expect(supportsNodeDataBinding(parsedDatePicker.nodes2d[0]!)).toBe(false)

    const colorPickerNode = {
      id: 'color-picker-1',
      type: 'color-picker' as const,
      name: '颜色选择组件1',
      x: 0,
      y: 0,
      width: 300,
      height: 42,
      stroke: '#38bdf8',
      widgetConfig: {
        dropdownTemplate: 'darkBlue',
        colorPickerConfig: {
          placeholder: '选择颜色',
          showAlpha: true,
          fullMode: false,
          dropdownProperties: { 'box.cornerRadius': 0, paletteVisible: true },
        },
      },
    }
    const parsedColorPicker = sceneDocumentSchema.parse({ ...blank2d, nodes2d: [colorPickerNode] })
    expect(parsedColorPicker.nodes2d[0]?.type).toBe('color-picker')
    expect(parsedColorPicker.nodes2d[0]?.widgetConfig?.colorPickerConfig?.placeholder).toBe('选择颜色')
    expect((parsedColorPicker.nodes2d[0]?.widgetConfig?.colorPickerConfig?.dropdownProperties as any)?.paletteVisible).toBe(true)
    expect(supportsNodeDataBinding(parsedColorPicker.nodes2d[0]!)).toBe(false)

    const anim = nodeAnimationSchema.parse({
      id: 'anim-1',
      name: '设备爆炸',
      type: 'explode',
      triggerMode: 'expression',
      expression: 'a:temp > 80',
      explodeScope: 2.5,
      explodeState: 'expand',
    })
    expect(anim.type).toBe('explode')
    expect(anim.triggerMode).toBe('expression')
  })

  it('maps all 16 public 2D node interaction triggers to interactiveActions keys', () => {
    const expectedPairs: Array<[string, string]> = [
      ['click', 'onClick'],
      ['dblclick', 'onDoubleClick'],
      ['mouseenter', 'onEnter'],
      ['mouseleave', 'onLeave'],
      ['mouseup', 'onUp'],
      ['mousedown', 'onDown'],
      ['addSelect', 'onAddSelect'],
      ['removeSelect', 'onRemovedSelect'],
      ['valueChange', 'onValueChange'],
      ['contextmenu', 'onContextMenu'],
      ['mousemove', 'onMove'],
      ['hover', 'onHover'],
      ['beginDrag', 'onBeginDrag'],
      ['endDrag', 'onEndDrag'],
      ['drag', 'onDrag'],
      ['scroll', 'onScroll'],
    ]
    for (const [trigger, interactiveKey] of expectedPairs) {
      expect(nodeEventTriggerSchema.parse(trigger)).toBe(trigger)
      expect(NODE_EVENT_TRIGGER_TO_INTERACTIVE_KEY[trigger as keyof typeof NODE_EVENT_TRIGGER_TO_INTERACTIVE_KEY]).toBe(
        interactiveKey,
      )
    }
    expect(NODE_EVENT_TRIGGER_TO_DISPLAY_NODE_KEY.addSelect).toBe('dataSelect')
    expect(NODE_EVENT_TRIGGER_TO_DISPLAY_NODE_KEY.removeSelect).toBe('dataRemoveSelect')
    expect(NODE_EVENT_TRIGGER_TO_DISPLAY_NODE_KEY.valueChange).toBe('dataPropertyChange')
  })
})
