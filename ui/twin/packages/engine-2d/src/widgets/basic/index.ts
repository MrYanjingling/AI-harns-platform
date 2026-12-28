import type { WidgetDefinition } from '../types'

import { textWidget } from './text'
import { pipe2dWidget } from './pipe2d'
import { edgeWidget } from './edge'
import { busLineWidget } from './bus-line'
import { crossLineWidget } from './cross-line'
import { lineWidget, dashLineWidget } from './line'
import { arrowWidget } from './arrow'
import { doubleArrowWidget } from './double-arrow'
import { irregularWidget } from './irregular'
import { rectWidget } from './rect'
import { roundRectWidget } from './round-rect'
import { circleWidget } from './circle'
import { ellipseWidget } from './ellipse'
import { starWidget } from './star'
import { nStarWidget } from './n-star'
import { pentagramWidget } from './pentagram'
import { triangleWidget } from './triangle'
import { rightTriangleWidget } from './right-triangle'
import { parallelogramWidget } from './parallelogram'
import { trapezoidWidget } from './trapezoid'
import { pentagonWidget } from './pentagon'
import { hexagonWidget } from './hexagon'
import { diamondWidget } from './diamond'
import { polygonWidget } from './polygon'
import { arcWidget } from './arc'

export const BASIC_WIDGETS: WidgetDefinition[] = [
  textWidget,
  lineWidget,
  dashLineWidget,
  pipe2dWidget,
  edgeWidget,
  busLineWidget,
  crossLineWidget,
  arrowWidget,
  doubleArrowWidget,
  irregularWidget,
  rectWidget,
  roundRectWidget,
  circleWidget,
  ellipseWidget,
  starWidget,
  nStarWidget,
  pentagramWidget,
  triangleWidget,
  rightTriangleWidget,
  parallelogramWidget,
  trapezoidWidget,
  pentagonWidget,
  hexagonWidget,
  diamondWidget,
  polygonWidget,
  arcWidget,
]
