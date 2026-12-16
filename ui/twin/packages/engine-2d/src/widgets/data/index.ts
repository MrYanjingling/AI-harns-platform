import type { WidgetDefinition } from '../types'

import { inputWidget } from './input'
import { inputNumberWidget } from './input-number'
import { inputPasswordWidget } from './input-password'
import { textareaWidget } from './textarea'
import { buttonGroupWidget } from './button-group'
import { selectWidget } from './select'
import { multiSelectWidget } from './multi-select'
import { tplSelectWidget } from './tpl-select'
import { tplMultiSelectWidget } from './tpl-multi-select'
import { datePickerWidget } from './date-picker'
import { colorPickerWidget } from './color-picker'
import { checkboxGroupWidget } from './checkbox-group'
import { radioGroupWidget } from './radio-group'
import { sliderWidget } from './slider'
import { rangeSliderWidget } from './range-slider'
import { multiSliderWidget } from './multi-slider'
import { arcSliderWidget } from './arc-slider'
import { arcRangeSliderWidget } from './arc-range-slider'
import { dataListWidget } from './data-list'
import { dataTreeWidget } from './data-tree'
import { tableWidget } from './table'
import { treeTableWidget } from './tree-table'
import { paginationWidget } from './pagination'
import { iconGroupWidget } from './icon-group'

export const DATA_WIDGETS: WidgetDefinition[] = [
  inputWidget,
  inputNumberWidget,
  inputPasswordWidget,
  textareaWidget,
  buttonGroupWidget,
  selectWidget,
  multiSelectWidget,
  tplSelectWidget,
  tplMultiSelectWidget,
  datePickerWidget,
  colorPickerWidget,
  checkboxGroupWidget,
  radioGroupWidget,
  sliderWidget,
  rangeSliderWidget,
  multiSliderWidget,
  arcSliderWidget,
  arcRangeSliderWidget,
  dataListWidget,
  dataTreeWidget,
  tableWidget,
  treeTableWidget,
  paginationWidget,
  iconGroupWidget,
]
