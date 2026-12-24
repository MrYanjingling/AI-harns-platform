import type { WidgetDefinition } from '../types'

import { formBoxWidget } from './form-box'
import { formInputWidget } from './form-input'
import { inputEmailWidget } from './input-email'
import { inputUrlWidget } from './input-url'
import { inputPercentWidget } from './input-percent'
import { dateRangeWidget } from './date-range'
import { datetimePickerWidget } from './datetime-picker'
import { datetimeRangeWidget } from './datetime-range'
import { yearPickerWidget } from './year-picker'
import { monthPickerWidget } from './month-picker'
import { timePickerWidget } from './time-picker'
import { timeRangeWidget } from './time-range'
import { cascaderWidget } from './cascader'
import { listSelectWidget } from './list-select'
import { rateWidget } from './rate'
import { switchGroupWidget } from './switch-group'
import { fileUploadWidget } from './file-upload'
import { dropUploadWidget } from './drop-upload'

export const FORM_WIDGETS: WidgetDefinition[] = [
  formBoxWidget,
  formInputWidget,
  inputEmailWidget,
  inputUrlWidget,
  inputPercentWidget,
  dateRangeWidget,
  datetimePickerWidget,
  datetimeRangeWidget,
  yearPickerWidget,
  monthPickerWidget,
  timePickerWidget,
  timeRangeWidget,
  cascaderWidget,
  listSelectWidget,
  rateWidget,
  switchGroupWidget,
  fileUploadWidget,
  dropUploadWidget,
]
