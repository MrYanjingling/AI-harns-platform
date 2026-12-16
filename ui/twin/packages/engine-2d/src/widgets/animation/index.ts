import type { WidgetDefinition } from '../types'

import { animGifWidget } from './anim-gif'
import { animFramesWidget } from './anim-frames'
import { animSpriteWidget } from './anim-sprite'
import { animCommonWidget } from './anim-common'
import { animPathWidget } from './anim-path'
import { animMarqueeWidget } from './anim-marquee'
import { animStarsWidget } from './anim-stars'
import { animFireWidget } from './anim-fire'
import { animLightningWidget } from './anim-lightning'
import { animConfettiWidget } from './anim-confetti'
import { animBubbleWidget } from './anim-bubble'
import { borderFlowWidget } from './border-flow'
import { animSmokeWidget } from './anim-smoke'
import { animFlameWidget } from './anim-flame'

export const ANIMATION_WIDGETS: WidgetDefinition[] = [
  animGifWidget,
  animFramesWidget,
  animSpriteWidget,
  animCommonWidget,
  animPathWidget,
  animMarqueeWidget,
  animStarsWidget,
  animFireWidget,
  animLightningWidget,
  animConfettiWidget,
  animBubbleWidget,
  borderFlowWidget,
  animSmokeWidget,
  animFlameWidget,
]
