export const SCREEN_W = 256
export const SCREEN_H = 224
export const TILE = 16

export const FONT_FAMILY = '"Press Start 2P", monospace'
export const font = (px: number) => `${px}px ${FONT_FAMILY}`

/** The four "LCD" shades, lightest to darkest. Recolor the whole game here. */
export const PALETTE = ['#fdf0f8', '#dfbaf1', '#9c68d1', '#35194f'] as const

export type Shade = 0 | 1 | 2 | 3
export const LIGHT: Shade = 0
export const LAV: Shade = 1
export const MID: Shade = 2
export const DARK: Shade = 3
