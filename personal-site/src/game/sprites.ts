// Every sprite is drawn from rectangles at startup into small offscreen canvases.
// To use your own pixel art later, replace the player entry in buildAtlas().

import { DARK, LAV, LIGHT, MID, PALETTE, TILE } from './constants'
import type { Shade } from './constants'
import type { Direction } from './input'
import { hash } from './world'
import type { WorldObject } from './world'

type Ctx = CanvasRenderingContext2D

export function rect(c: Ctx, shade: Shade, x: number, y: number, w: number, h: number) {
  c.fillStyle = PALETTE[shade]
  c.fillRect(x, y, w, h)
}

function make(w: number, h: number, draw: (c: Ctx) => void): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const c = canvas.getContext('2d')!
  draw(c)
  return canvas
}

// ---- Terrain ----------------------------------------------------------------

function grassTile(c: Ctx, variant: number) {
  rect(c, LAV, 0, 0, TILE, TILE)
  for (let i = 0; i < 3; i++) {
    const h = hash(variant * 7 + 1, i * 13 + 5)
    const x = (h % 13) + 1
    const y = ((h >>> 8) % 13) + 1
    rect(c, MID, x, y, 1, 2)
    rect(c, MID, x + 1, y + 1, 1, 1)
    if (i === 0) rect(c, LIGHT, x - 2, y + 2, 1, 1)
  }
}

function pathTile(c: Ctx, variant: number) {
  rect(c, LIGHT, 0, 0, TILE, TILE)
  for (let i = 0; i < 3; i++) {
    const h = hash(variant * 5 + 3, i * 11 + 2)
    rect(c, LAV, (h % 13) + 1, ((h >>> 8) % 13) + 1, 2, 1)
  }
}

function sandTile(c: Ctx) {
  rect(c, LIGHT, 0, 0, TILE, TILE)
  for (let i = 0; i < 4; i++) {
    const h = hash(9, i * 17 + 1)
    rect(c, LAV, (h % 14) + 1, ((h >>> 8) % 14) + 1, 1, 1)
  }
}

function flowerTile(c: Ctx) {
  grassTile(c, 1)
  rect(c, MID, 7, 9, 1, 4)
  rect(c, LIGHT, 7, 4, 2, 1)
  rect(c, LIGHT, 5, 5, 2, 2)
  rect(c, LIGHT, 9, 5, 2, 2)
  rect(c, LIGHT, 7, 7, 2, 1)
  rect(c, DARK, 7, 5, 2, 2)
}

function treeTile(c: Ctx) {
  rect(c, DARK, 6, 11, 4, 5)
  rect(c, MID, 7, 11, 1, 4)
  for (let y = 0; y < 13; y++) {
    for (let x = 0; x < 16; x++) {
      const dx = (x + 0.5 - 8) / 8
      const dy = (y + 0.5 - 6.2) / 6.4
      const d = dx * dx + dy * dy
      if (d > 1) continue
      rect(c, d > 0.62 ? DARK : MID, x, y, 1, 1)
      if (d <= 0.62 && x < 7 && y < 5 && (x + y) % 3 === 0) rect(c, LAV, x, y, 1, 1)
    }
  }
}

// ---- Cartridge (used on the shelf and, scaled up, in the project viewer) -----

const CART_BODY: Shade[] = [LAV, MID, LIGHT]
const CART_LABEL: Shade[] = [MID, LIGHT, LAV]

export function drawCartridge(c: Ctx, x: number, y: number, scale: number, variant: number) {
  const r = (s: Shade, cx: number, cy: number, w: number, h: number) =>
    rect(c, s, x + cx * scale, y + cy * scale, w * scale, h * scale)
  const body = CART_BODY[variant % 3]
  const label = CART_LABEL[variant % 3]
  r(DARK, 0, 0, 10, 12)
  r(body, 1, 1, 8, 9)
  r(DARK, 0, 0, 2, 2) // chamfered corner
  r(LIGHT, 0, 0, 1, 1)
  r(DARK, 2, 3, 6, 5) // label border
  r(label, 3, 4, 4, 3)
  if (variant % 3 === 0) r(DARK, 4, 5, 2, 1)
  if (variant % 3 === 1) {
    r(DARK, 3, 4, 4, 1)
    r(DARK, 3, 6, 4, 1)
  }
  if (variant % 3 === 2) {
    r(DARK, 4, 4, 1, 1)
    r(DARK, 5, 5, 1, 1)
    r(DARK, 4, 6, 1, 1)
  }
  r(DARK, 2, 10, 6, 2) // connector
  r(LAV, 3, 11, 1, 1)
  r(LAV, 5, 11, 1, 1)
  r(LAV, 7, 11, 1, 1)
}

// ---- Objects ----------------------------------------------------------------

type BuildingStyle = { roof: Shade; wall: Shade; glass: Shade; awning?: boolean; neon?: boolean }

const STYLES: Partial<Record<WorldObject['kind'], BuildingStyle>> = {
  house: { roof: MID, wall: LIGHT, glass: LAV },
  library: { roof: DARK, wall: LAV, glass: LIGHT },
  arcade: { roof: DARK, wall: MID, glass: LIGHT, neon: true },
  cafe: { roof: MID, wall: LIGHT, glass: LAV, awning: true },
}

const ROOF_H = 30

/** Where (in px, relative to the object) the roof sign text starts. */
export function signTextOffset(o: WorldObject): { x: number; y: number } {
  const plateW = (o.label?.length ?? 0) * 8 + 8
  return { x: Math.floor((o.w * TILE - plateW) / 2) + 4, y: 11 }
}

function drawBuilding(c: Ctx, o: WorldObject, s: BuildingStyle) {
  const W = o.w * TILE
  const H = o.h * TILE
  const doorCol = o.doorCol ?? 0

  // walls
  rect(c, DARK, 1, ROOF_H - 2, W - 2, H - ROOF_H + 2)
  rect(c, s.wall, 2, ROOF_H, W - 4, H - ROOF_H - 1)
  const plank: Shade = s.wall === LIGHT ? LAV : s.wall === LAV ? MID : LAV
  for (let x = 8; x < W - 2; x += 8) rect(c, plank, x, ROOF_H, 1, H - ROOF_H - 1)

  // roof
  const inset = (y: number) => (y < 2 ? 3 : y < 4 ? 2 : y < 6 ? 1 : 0)
  for (let y = 0; y < ROOF_H; y++) rect(c, DARK, inset(y), y, W - inset(y) * 2, 1)
  for (let y = 2; y < ROOF_H - 3; y++) rect(c, s.roof, inset(y) + 1, y, W - (inset(y) + 1) * 2, 1)
  const line: Shade = s.roof === DARK ? MID : DARK
  for (let y = 7, row = 0; y <= 24; y += 6, row++) {
    rect(c, line, 2, y, W - 4, 1)
    for (let x = row % 2 ? 4 : 0; x < W - 4; x += 8) rect(c, line, 2 + x, y - 5, 1, 5)
  }
  if (s.neon) {
    rect(c, LIGHT, 3, 23, W - 6, 1)
    for (const sx of [5, W - 8, Math.floor(W / 2) - 1]) rect(c, LIGHT, sx, 4, 2, 2)
  }

  // roof sign plate
  if (o.label) {
    const plateW = o.label.length * 8 + 8
    const px = Math.floor((W - plateW) / 2)
    rect(c, DARK, px, 8, plateW, 13)
    rect(c, LIGHT, px + 1, 9, plateW - 2, 11)
  }

  // awning
  if (s.awning) {
    for (let x = 2, i = 0; x < W - 2; x += 8, i++) rect(c, i % 2 ? LIGHT : MID, x, ROOF_H, Math.min(8, W - 2 - x), 4)
    rect(c, DARK, 2, ROOF_H + 4, W - 4, 1)
  }

  // windows
  const cols = new Set([0, o.w - 1])
  if (o.w >= 7) {
    cols.add(1)
    cols.add(o.w - 2)
  }
  for (const col of cols) {
    if (col === doorCol) continue
    const cx = col * TILE
    rect(c, DARK, cx + 2, H - 30, 12, 12)
    rect(c, s.glass, cx + 3, H - 29, 10, 10)
    rect(c, DARK, cx + 8, H - 29, 1, 10)
    rect(c, DARK, cx + 3, H - 24, 10, 1)
  }

  // door
  const dx = doorCol * TILE + 1
  rect(c, DARK, dx, H - 22, 14, 22)
  rect(c, MID, dx + 2, H - 20, 10, 20)
  rect(c, LIGHT, dx + 9, H - 11, 2, 2)
}

function drawShelf(c: Ctx, o: WorldObject) {
  const W = o.w * TILE
  rect(c, DARK, 0, 12, W, 4)
  rect(c, MID, 0, 12, W, 1)
  for (let i = 0; i < o.w; i++) drawCartridge(c, i * TILE + 3, 0, 1, i)
}

function drawMailbox(c: Ctx) {
  rect(c, DARK, 7, 9, 2, 7)
  rect(c, DARK, 2, 2, 12, 8)
  rect(c, MID, 3, 3, 10, 6)
  rect(c, LAV, 4, 4, 5, 1)
  rect(c, DARK, 4, 6, 6, 1)
  rect(c, DARK, 12, 0, 2, 5)
  rect(c, LIGHT, 13, 0, 1, 3)
}

function drawNet(c: Ctx, o: WorldObject) {
  const H = o.h * TILE
  rect(c, DARK, 6, 0, 4, 3)
  rect(c, DARK, 6, H - 3, 4, 3)
  rect(c, DARK, 7, 3, 2, H - 6)
  for (let y = 4; y < H - 4; y += 2) {
    rect(c, LIGHT, 7, y, 1, 1)
    rect(c, LIGHT, 8, y + 1, 1, 1)
  }
  rect(c, MID, 5, 3, 1, H - 6)
  rect(c, MID, 10, 3, 1, H - 6)
}

function drawSign(c: Ctx) {
  rect(c, DARK, 7, 9, 2, 7)
  rect(c, DARK, 1, 1, 14, 10)
  rect(c, MID, 2, 2, 12, 8)
  rect(c, LIGHT, 4, 4, 8, 1)
  rect(c, LIGHT, 4, 6, 6, 1)
}

function drawObject(c: Ctx, o: WorldObject) {
  const style = STYLES[o.kind]
  if (style) drawBuilding(c, o, style)
  else if (o.kind === 'shelf') drawShelf(c, o)
  else if (o.kind === 'mailbox') drawMailbox(c)
  else if (o.kind === 'net') drawNet(c, o)
  else if (o.kind === 'sign') drawSign(c)
  else if (o.kind === 'npc') drawPlayer(c, o.facing ?? 'down', 0, NPC_OUTFITS[o.outfit ?? 0])
}

// ---- Player -----------------------------------------------------------------
// Placeholder girl-with-a-bun sprite, 16x16. frame 0 = standing, 1/2 = steps.

type Outfit = { hair: Shade; dress: Shade; trim: Shade; bun: boolean }

const PLAYER_OUTFIT: Outfit = { hair: DARK, dress: MID, trim: LAV, bun: true }

/** Looks for the volleyball players. Add more here and reference them by index in world.ts. */
const NPC_OUTFITS: Outfit[] = [
  { hair: DARK, dress: DARK, trim: MID, bun: false },
  { hair: MID, dress: LAV, trim: MID, bun: true },
  { hair: DARK, dress: LAV, trim: DARK, bun: false },
  { hair: MID, dress: DARK, trim: LAV, bun: false },
]

function drawPlayer(c: Ctx, dir: Direction, frame: number, outfit: Outfit = PLAYER_OUTFIT) {
  if (dir === 'right') {
    c.translate(TILE, 0)
    c.scale(-1, 1)
  }
  const side = dir === 'left' || dir === 'right'
  const r = (s: Shade, x: number, y: number, w: number, h: number) => rect(c, s, x, y, w, h)
  const liftA = frame === 1 ? 1 : 0
  const liftB = frame === 2 ? 1 : 0
  const legA = side ? 6 : 5
  const legB = side ? 8 : 9

  // legs + shoes
  r(LIGHT, legA, 13, 2, 2 - liftA)
  r(DARK, legA - 1, 15 - liftA, 3, 1)
  r(LIGHT, legB, 13, 2, 2 - liftB)
  r(DARK, legB - 1, 15 - liftB, 3, 1)

  // dress + arms
  if (side) {
    r(outfit.dress, 5, 9, 6, 4)
    r(outfit.trim, 5, 12, 6, 1)
    r(LIGHT, 7, 10, 2, 3)
  } else {
    r(outfit.dress, 4, 9, 8, 4)
    r(outfit.trim, 4, 12, 8, 1)
    r(LIGHT, 3, 10, 1, 3)
    r(LIGHT, 12, 10, 1, 3)
  }

  // head
  if (outfit.bun) r(outfit.hair, 6, 0, 4, 2)
  r(outfit.hair, 4, 1, 8, 4)
  if (dir === 'up') {
    r(outfit.hair, 4, 1, 8, 8)
  } else if (dir === 'down') {
    r(outfit.hair, 4, 5, 1, 4)
    r(outfit.hair, 11, 5, 1, 4)
    r(LIGHT, 5, 5, 6, 4)
    r(DARK, 6, 6, 1, 2)
    r(DARK, 9, 6, 1, 2)
    r(LAV, 5, 8, 1, 1)
    r(LAV, 10, 8, 1, 1)
  } else {
    r(outfit.hair, 8, 3, 4, 6)
    r(LIGHT, 4, 5, 4, 4)
    r(DARK, 5, 6, 1, 2)
    r(LAV, 4, 8, 1, 1)
  }
}

// ---- Atlas ------------------------------------------------------------------

export type Atlas = {
  grass: HTMLCanvasElement[]
  path: HTMLCanvasElement[]
  flower: HTMLCanvasElement
  sand: HTMLCanvasElement
  tree: HTMLCanvasElement
  objects: Record<string, HTMLCanvasElement>
  player: Record<Direction, HTMLCanvasElement[]>
}

export function buildAtlas(objects: WorldObject[]): Atlas {
  const dirs: Direction[] = ['up', 'down', 'left', 'right']
  const player = {} as Record<Direction, HTMLCanvasElement[]>
  for (const d of dirs) player[d] = [0, 1, 2].map((f) => make(TILE, TILE, (c) => drawPlayer(c, d, f)))

  const objectSprites: Record<string, HTMLCanvasElement> = {}
  for (const o of objects) objectSprites[o.id] = make(o.w * TILE, o.h * TILE, (c) => drawObject(c, o))

  return {
    grass: [0, 1, 2, 3].map((v) => make(TILE, TILE, (c) => grassTile(c, v))),
    path: [0, 1].map((v) => make(TILE, TILE, (c) => pathTile(c, v))),
    flower: make(TILE, TILE, flowerTile),
    sand: make(TILE, TILE, sandTile),
    tree: make(TILE, TILE, treeTile),
    objects: objectSprites,
    player,
  }
}
