import {
  arcadeLines,
  cafeLines,
  courtLines,
  homeLines,
  libraryLines,
  signLines,
} from './content'

import type { Direction } from './input'

export const MAP_W = 32
export const MAP_H = 26

export const T = { GRASS: 0, TREE: 1, PATH: 2, FLOWER: 3, SAND: 4 } as const

export type ObjectKind = 'house' | 'library' | 'arcade' | 'cafe' | 'shelf' | 'mailbox' | 'net' | 'sign' | 'npc'

export type Interaction =
  | { kind: 'dialogue'; lines: string[]; speaker: string }
  | { kind: 'projects' }
  | { kind: 'contact' }

export type WorldObject = {
  id: string
  kind: ObjectKind
  x: number
  y: number
  w: number
  h: number
  /** Text shown on the roof sign (buildings only) */
  label?: string
  /** Which tile column (from the left of the building) holds the door */
  doorCol?: number
  /** Decorative people (kind 'npc') have no interaction: they're just solid scenery. */
  interaction?: Interaction
  /** For 'npc': which way they face, and which outfit (see NPC_OUTFITS in sprites.ts) */
  facing?: Direction
  outfit?: number
}

export const SPAWN = { x: 4, y: 8 }

const talk = (lines: string[], speaker = 'SHREEYA'): Interaction => ({ kind: 'dialogue', lines, speaker })

// Sign text depends on touch vs keyboard, so it's filled in by the engine at interaction time.
export const SIGN_ID = 'sign'

export function createObjects(touch: boolean): WorldObject[] {
  return [
    { id: 'home', kind: 'house', x: 2, y: 2, w: 5, h: 4, label: 'HOME', doorCol: 2, interaction: talk(homeLines) },
    { id: 'arcade', kind: 'arcade', x: 12, y: 2, w: 7, h: 4, label: 'ARCADE', doorCol: 4, interaction: talk(arcadeLines) },
    { id: 'library', kind: 'library', x: 24, y: 2, w: 5, h: 4, label: 'LIBRARY', doorCol: 2, interaction: talk(libraryLines) },
    { id: 'shelf', kind: 'shelf', x: 12, y: 6, w: 3, h: 1, interaction: { kind: 'projects' } },
    { id: 'cafe', kind: 'cafe', x: 14, y: 11, w: 6, h: 4, label: 'FOOD BLOG', doorCol: 2, interaction: talk(cafeLines) },
    { id: 'mailbox', kind: 'mailbox', x: 27, y: 15, w: 1, h: 1, interaction: { kind: 'contact' } },
    { id: 'net', kind: 'net', x: 8, y: 20, w: 1, h: 4, interaction: talk(courtLines) },
    { id: SIGN_ID, kind: 'sign', x: 6, y: 10, w: 1, h: 1, interaction: talk(signLines(touch), 'SIGN') },
    // Volleyball players: two teams, one each side of the net.
    { id: 'npc1', kind: 'npc', x: 5, y: 21, w: 1, h: 1, facing: 'right', outfit: 0 },
    { id: 'npc2', kind: 'npc', x: 6, y: 23, w: 1, h: 1, facing: 'right', outfit: 1 },
    { id: 'npc3', kind: 'npc', x: 4, y: 20, w: 1, h: 1, facing: 'right', outfit: 2 },
    { id: 'npc4', kind: 'npc', x: 11, y: 21, w: 1, h: 1, facing: 'left', outfit: 3 },
    { id: 'npc5', kind: 'npc', x: 11, y: 23, w: 1, h: 1, facing: 'left', outfit: 0 },
    { id: 'npc6', kind: 'npc', x: 12, y: 20, w: 1, h: 1, facing: 'left', outfit: 1 },
  ]
}

export function hash(x: number, y: number): number {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return (h ^ (h >>> 16)) >>> 0
}

export type World = {
  terrain: number[][]
  objects: WorldObject[]
  isSolid(x: number, y: number): boolean
  objectAt(x: number, y: number): WorldObject | undefined
}

export function createWorld(touch: boolean): World {
  const objects = createObjects(touch)
  const terrain = Array.from({ length: MAP_H }, () => new Array<number>(MAP_W).fill(T.GRASS))

  const fill = (x: number, y: number, w: number, h: number, v: number) => {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) terrain[j][i] = v
  }

  const objectAt = (x: number, y: number) =>
    objects.find((o) => x >= o.x && x < o.x + o.w && y >= o.y && y < o.y + o.h)

  // Paths: the main roads plus a short stub up to every door.
  fill(3, 8, 26, 2, T.PATH)
  fill(4, 6, 1, 2, T.PATH)
  fill(16, 6, 1, 2, T.PATH)
  fill(26, 6, 1, 2, T.PATH)
  fill(3, 16, 26, 2, T.PATH)
  fill(9, 10, 2, 6, T.PATH)
  fill(16, 15, 1, 1, T.PATH)
  fill(9, 18, 2, 1, T.PATH)

  // Volleyball court
  fill(3, 19, 11, 6, T.SAND)

  // Trees: a border, then a few clusters to make it feel like a place.
  for (let x = 0; x < MAP_W; x++) {
    terrain[0][x] = T.TREE
    terrain[MAP_H - 1][x] = T.TREE
  }
  for (let y = 0; y < MAP_H; y++) {
    terrain[y][0] = T.TREE
    terrain[y][MAP_W - 1] = T.TREE
  }
  const clusters: [number, number][] = [
    [1, 7], [1, 8], [2, 10], [1, 12], [2, 13], [1, 14], [1, 19], [1, 21], [2, 23],
    [30, 6], [30, 7], [29, 10], [30, 12], [29, 13], [30, 14], [30, 19], [29, 21], [30, 23],
    [21, 2], [21, 3], [20, 6], [22, 11], [22, 12], [23, 11], [24, 14], [12, 12], [12, 13],
    [20, 12], [21, 13], [19, 19], [20, 20], [22, 20], [24, 19], [25, 21], [27, 20], [26, 23], [22, 22],
  ]
  for (const [x, y] of clusters) {
    if (terrain[y][x] === T.GRASS && !objectAt(x, y)) terrain[y][x] = T.TREE
  }

  // Flowers, scattered deterministically on plain grass.
  for (let y = 1; y < MAP_H - 1; y++) {
    for (let x = 1; x < MAP_W - 1; x++) {
      if (terrain[y][x] === T.GRASS && !objectAt(x, y) && hash(x, y) % 11 === 0) terrain[y][x] = T.FLOWER
    }
  }

  const isSolid = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H) return true
    return terrain[y][x] === T.TREE || objectAt(x, y) !== undefined
  }

  return { terrain, objects, isSolid, objectAt }
}
