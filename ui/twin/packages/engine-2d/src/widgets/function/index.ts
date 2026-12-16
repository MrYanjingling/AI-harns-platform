import type { WidgetDefinition } from '../types'

import { embedViewWidget } from './embed-view'
import { iframe2dWidget } from './iframe2d'
import { htmlBoxWidget } from './html-box'
import { dialogBoxWidget } from './dialog-box'
import { legendWidget } from './legend'
import { compassWidget } from './compass'
import { buttonWidget } from './button'
import { toggleButtonWidget } from './toggle-button'
import { switchWidget } from './switch'
import { searchBoxWidget } from './search-box'
import { roamPanelWidget } from './roam-panel'
import { areaSelectWidget } from './area-select'
import { imageCardWidget } from './image-card'
import { audio2dWidget } from './audio2d'
import { video2dWidget } from './video2d'
import { datetimeClockWidget } from './datetime-clock'
import { countCardWidget } from './count-card'
import { zoneAreaWidget } from './zone-area'
import { hotspotWidget } from './hotspot'
import { fixedAreaWidget } from './fixed-area'
import { heatmap2dWidget } from './heatmap2d'
import { weatherCtrlWidget } from './weather-ctrl'
import { frostedGlassWidget } from './frosted-glass'
import { gridLayoutWidget } from './grid-layout'
import { hBoxWidget } from './h-box'
import { vBoxWidget } from './v-box'
import { boxLayoutWidget } from './box-layout'
import { collapsePanelWidget } from './collapse-panel'
import { tabBoxWidget } from './tab-box'
import { flowBoxWidget } from './flow-box'
import { splitBoxWidget } from './split-box'
import { borderBoxWidget } from './border-box'
import { textBoxWidget } from './text-box'
import { transferBoxWidget } from './transfer-box'
import { carouselWidget } from './carousel'
import { rotatePanelWidget } from './rotate-panel'
import { topMenuWidget } from './top-menu'
import { sideMenuWidget } from './side-menu'
import { categoryNavWidget } from './category-nav'
import { calendarBoxWidget } from './calendar-box'
import { timelineBoxWidget } from './timeline-box'
import { flopWidget } from './flop'
import { dynamicPanelWidget } from './dynamic-panel'
import { perspectiveBoxWidget } from './perspective-box'

export const FUNCTION_WIDGETS: WidgetDefinition[] = [
  embedViewWidget,
  iframe2dWidget,
  htmlBoxWidget,
  dialogBoxWidget,
  legendWidget,
  compassWidget,
  buttonWidget,
  toggleButtonWidget,
  switchWidget,
  searchBoxWidget,
  roamPanelWidget,
  areaSelectWidget,
  imageCardWidget,
  audio2dWidget,
  video2dWidget,
  datetimeClockWidget,
  countCardWidget,
  zoneAreaWidget,
  hotspotWidget,
  fixedAreaWidget,
  heatmap2dWidget,
  weatherCtrlWidget,
  frostedGlassWidget,
  gridLayoutWidget,
  hBoxWidget,
  vBoxWidget,
  boxLayoutWidget,
  collapsePanelWidget,
  tabBoxWidget,
  flowBoxWidget,
  splitBoxWidget,
  borderBoxWidget,
  textBoxWidget,
  transferBoxWidget,
  carouselWidget,
  rotatePanelWidget,
  topMenuWidget,
  sideMenuWidget,
  categoryNavWidget,
  calendarBoxWidget,
  timelineBoxWidget,
  flopWidget,
  dynamicPanelWidget,
  perspectiveBoxWidget,
]
