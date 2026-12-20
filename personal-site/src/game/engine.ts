import { DARK, LAV, LIGHT, MID, PALETTE, SCREEN_H, SCREEN_W, TILE, font } from './constants'
import type { Shade } from './constants'
import { introLines, profile, projects } from './content'
import { sfx, toggleSound } from './audio'
import type { Button, Direction, Input } from './input'
import { buildAtlas, drawCartridge, rect, signTextOffset } from './sprites'
import { paginate, wrap } from './text'
import { MAP_H, MAP_W, SPAWN, T, createWorld, hash } from './world'
import type { WorldObject } from './world'

export type GameOptions = {
  canvas: HTMLCanvasElement
  input: Input
  touch: boolean
  onOpenMenu: () => void
}

export type Game = {
  start(): void
  stop(): void
  setPaused(paused: boolean): void
}

type Mode = 'boot' | 'explore' | 'dialogue' | 'projects' | 'contact'

type Dialogue = {
  speaker: string
  pages: string[][]
  page: number
  shown: number
  after?: () => void
}

const STEP_MS = 150
const CHARS_PER_MS = 1 / 28
const DIALOGUE_CHARS = 27
const DIALOGUE_LINES = 3
const DELTA: Record<Direction, [number, number]> = {
  up: [0, -1],
  down: [0, 1],
  left: [-1, 0],
  right: [1, 0],
}

const COL_X = 92
const CONTACT_ITEMS = ['EMAIL', 'LINKEDIN', 'GITHUB', 'BACK'] as const

export function createGame({ canvas, input, touch, onOpenMenu }: GameOptions): Game {
  canvas.width = SCREEN_W
  canvas.height = SCREEN_H
  const ctx = canvas.getContext('2d')!
  ctx.imageSmoothingEnabled = false

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const world = createWorld(touch)
  const atlas = buildAtlas(world.objects)

  let mode: Mode = 'boot'
  let paused = false
  let time = 0
  let bootT = 0
  let dialogue: Dialogue | null = null
  let projectIndex = 0
  let contactIndex = 0
  let blockedDir: Direction | null = null

  const player = {
    tx: SPAWN.x,
    ty: SPAWN.y,
    toX: SPAWN.x,
    toY: SPAWN.y,
    t: 0,
    moving: false,
    dir: 'down' as Direction,
    foot: 0,
  }

  // ---- helpers -------------------------------------------------------------

  const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))

  function text(str: string, x: number, y: number, shade: Shade = DARK, size = 8) {
    ctx.font = font(size)
    ctx.fillStyle = PALETTE[shade]
    ctx.textBaseline = 'top'
    ctx.textAlign = 'left'
    ctx.fillText(str, Math.round(x), Math.round(y))
  }

  function centered(str: string, cx: number, y: number, shade: Shade = DARK, size = 8) {
    text(str, cx - (str.length * size) / 2, y, shade, size)
  }

  function panel(x: number, y: number, w: number, h: number, fill: Shade = LIGHT) {
    rect(ctx, DARK, x + 2, y, w - 4, h)
    rect(ctx, DARK, x, y + 2, w, h - 4)
    rect(ctx, fill, x + 2, y + 2, w - 4, h - 4)
    rect(ctx, MID, x + 3, y + h - 4, w - 6, 1)
  }

  function facingTile() {
    const [dx, dy] = DELTA[player.dir]
    return { x: player.tx + dx, y: player.ty + dy }
  }

  function facingObject(): WorldObject | undefined {
    const f = facingTile()
    return world.objectAt(f.x, f.y)
  }

  // ---- dialogue ------------------------------------------------------------

  function openDialogue(lines: string[], speaker = 'SHREEYA', after?: () => void) {
    dialogue = {
      speaker,
      pages: lines.flatMap((l) => paginate(l, DIALOGUE_CHARS, DIALOGUE_LINES)),
      page: 0,
      shown: 0,
      after,
    }
    mode = 'dialogue'
    sfx.select()
  }

  const pageLength = (d: Dialogue) => d.pages[d.page].reduce((n, l) => n + l.length, 0)

  function advanceDialogue() {
    const d = dialogue
    if (!d) return
    if (d.shown < pageLength(d)) {
      d.shown = pageLength(d)
      return
    }
    if (d.page < d.pages.length - 1) {
      d.page++
      d.shown = 0
      sfx.select()
      return
    }
    dialogue = null
    mode = 'explore'
    sfx.cancel()
    d.after?.()
  }

  function updateDialogue(dt: number) {
    const d = dialogue
    if (!d) return
    const total = pageLength(d)
    if (d.shown >= total) return
    const before = Math.floor(d.shown)
    d.shown = reduceMotion ? total : Math.min(total, d.shown + dt * CHARS_PER_MS)
    if (Math.floor(d.shown) !== before && Math.floor(d.shown) % 2 === 0) sfx.blip()
  }

  // ---- interactions --------------------------------------------------------

  function interact() {
    const target = facingTile()
    const i = world.objectAt(target.x, target.y)?.interaction
    if (!i) return
    const obj = world.objectAt(target.x, target.y)!
    if (i.kind === 'dialogue') {
      openDialogue(i.lines, i.speaker)
    } else if (i.kind === 'projects') {
      projectIndex = clamp(target.x - obj.x, 0, projects.length - 1)
      mode = 'projects'
      sfx.open()
    } else {
      contactIndex = 0
      mode = 'contact'
      sfx.open()
    }
  }

  function activateContact() {
    const item = CONTACT_ITEMS[contactIndex]
    if (item === 'BACK') {
      mode = 'explore'
      sfx.cancel()
      return
    }
    sfx.confirm()
    if (item === 'EMAIL') window.location.href = `mailto:${profile.email}`
    else window.open(item === 'LINKEDIN' ? profile.linkedin : profile.github, '_blank', 'noopener,noreferrer')
  }

  function startAdventure() {
    mode = 'explore'
    sfx.open()
    openDialogue(introLines(touch), 'SHREEYA')
  }

  // ---- input ---------------------------------------------------------------

  function onPress(b: Button) {
    if (paused) return
    if (b === 'select') {
      toggleSound()
      return
    }
    if (b === 'start') {
      if (mode === 'explore' || mode === 'boot') {
        sfx.open()
        onOpenMenu()
      }
      return
    }

    switch (mode) {
      case 'boot':
        if (b === 'a') startAdventure()
        break
      case 'explore':
        if (b === 'a' && !player.moving) interact()
        break
      case 'dialogue':
        if (b === 'a' || b === 'b') advanceDialogue()
        break
      case 'projects':
        if (b === 'left' || b === 'right') {
          const n = projects.length
          projectIndex = (projectIndex + (b === 'right' ? 1 : n - 1)) % n
          sfx.select()
        } else if (b === 'b') {
          mode = 'explore'
          sfx.cancel()
        } else if (b === 'a') {
          const link = projects[projectIndex].link
          if (link) {
            sfx.confirm()
            window.open(link, '_blank', 'noopener,noreferrer')
          }
        }
        break
      case 'contact':
        if (b === 'up' || b === 'down') {
          const n = CONTACT_ITEMS.length
          contactIndex = (contactIndex + (b === 'down' ? 1 : n - 1)) % n
          sfx.select()
        } else if (b === 'a') {
          activateContact()
        } else if (b === 'b') {
          mode = 'explore'
          sfx.cancel()
        }
        break
    }
  }

  // ---- update --------------------------------------------------------------

  function updatePlayer(dt: number) {
    let carry = 0
    if (player.moving) {
      player.t += dt / STEP_MS
      if (player.t < 1) return
      carry = (player.t - 1) * STEP_MS
      player.tx = player.toX
      player.ty = player.toY
      player.moving = false
      player.t = 0
      player.foot ^= 1
    }

    const d = input.currentDirection(performance.now())
    if (!d) {
      blockedDir = null
      return
    }
    player.dir = d
    const [dx, dy] = DELTA[d]
    const nx = player.tx + dx
    const ny = player.ty + dy
    if (world.isSolid(nx, ny)) {
      if (blockedDir !== d) sfx.bump()
      blockedDir = d
      return
    }
    blockedDir = null
    player.moving = true
    player.toX = nx
    player.toY = ny
    player.t = carry / STEP_MS
    sfx.step()
  }

  function update(dt: number) {
    time += dt
    if (paused) return
    if (mode === 'boot') bootT += dt
    else if (mode === 'explore') updatePlayer(dt)
    else if (mode === 'dialogue') updateDialogue(dt)
  }

  // ---- render --------------------------------------------------------------

  function playerPixel() {
    const k = player.moving ? player.t : 0
    return {
      x: (player.tx + (player.toX - player.tx) * k) * TILE,
      y: (player.ty + (player.toY - player.ty) * k) * TILE,
    }
  }

  function playerFrame() {
    return player.moving ? (player.foot === 0 ? 1 : 2) : 0
  }

  function drawTerrain(camX: number, camY: number) {
    const x0 = Math.floor(camX / TILE)
    const y0 = Math.floor(camY / TILE)
    const x1 = Math.min(MAP_W - 1, Math.ceil((camX + SCREEN_W) / TILE))
    const y1 = Math.min(MAP_H - 1, Math.ceil((camY + SCREEN_H) / TILE))
    for (let ty = y0; ty <= y1; ty++) {
      for (let tx = x0; tx <= x1; tx++) {
        const sx = tx * TILE - camX
        const sy = ty * TILE - camY
        const h = hash(tx, ty)
        const t = world.terrain[ty][tx]
        if (t === T.PATH) ctx.drawImage(atlas.path[h % 2], sx, sy)
        else if (t === T.SAND) {
          ctx.drawImage(atlas.sand, sx, sy)
          const isSand = (x: number, y: number) => world.terrain[y]?.[x] === T.SAND
          if (!isSand(tx - 1, ty)) rect(ctx, MID, sx, sy, 1, TILE)
          if (!isSand(tx + 1, ty)) rect(ctx, MID, sx + TILE - 1, sy, 1, TILE)
          if (!isSand(tx, ty - 1)) rect(ctx, MID, sx, sy, TILE, 1)
          if (!isSand(tx, ty + 1)) rect(ctx, MID, sx, sy + TILE - 1, TILE, 1)
        } else if (t === T.FLOWER) ctx.drawImage(atlas.flower, sx, sy)
        else {
          ctx.drawImage(atlas.grass[h % 4], sx, sy)
          if (t === T.TREE) ctx.drawImage(atlas.tree, sx, sy)
        }
      }
    }
  }

  function drawObjects(camX: number, camY: number) {
    for (const o of world.objects) {
      const sx = o.x * TILE - camX
      const sy = o.y * TILE - camY
      if (sx > SCREEN_W || sy > SCREEN_H || sx + o.w * TILE < 0 || sy + o.h * TILE < 0) continue
      // Volleyball players bounce on their toes, out of step with each other.
      const bob = o.kind === 'npc' && !reduceMotion ? -(Math.floor(time / 320 + o.x * 3 + o.y) % 2) : 0
      ctx.drawImage(atlas.objects[o.id], sx, sy + bob)
      if (o.label) {
        const off = signTextOffset(o)
        text(o.label, sx + off.x, sy + off.y, DARK)
      }
    }
  }

  function drawExplore() {
    const p = playerPixel()
    const camX = clamp(Math.round(p.x + TILE / 2 - SCREEN_W / 2), 0, MAP_W * TILE - SCREEN_W)
    const camY = clamp(Math.round(p.y + TILE / 2 - SCREEN_H / 2), 0, MAP_H * TILE - SCREEN_H)
    drawTerrain(camX, camY)
    drawObjects(camX, camY)
    const sx = Math.round(p.x) - camX
    const sy = Math.round(p.y) - camY
    ctx.drawImage(atlas.player[player.dir][playerFrame()], sx, sy)

    // "press A" bubble when facing something interactive
    if (mode === 'explore' && !player.moving && facingObject()?.interaction) {
      const bob = reduceMotion ? 0 : Math.round(Math.sin(time / 180))
      const bx = sx + 1
      const by = sy - 16 + bob
      panel(bx, by, 14, 14)
      centered('A', bx + 7, by + 3, DARK)
    }
  }

  function drawDialogueBox() {
    const d = dialogue
    if (!d) return
    panel(8, 158, 240, 58)
    const tag = d.speaker
    const tagW = tag.length * 8 + 12
    panel(16, 150, tagW, 16, LAV)
    text(tag, 22, 154, DARK)

    let remaining = Math.floor(d.shown)
    d.pages[d.page].forEach((line, i) => {
      const part = line.slice(0, Math.max(0, remaining))
      remaining -= line.length
      text(part, 20, 174 + i * 12, DARK)
    })

    if (d.shown >= pageLength(d) && Math.floor(time / 400) % 2 === 0) {
      rect(ctx, DARK, 230, 204, 8, 2)
      rect(ctx, DARK, 232, 206, 4, 2)
      rect(ctx, DARK, 233, 208, 2, 2)
    }
  }

  function drawBoot() {
    rect(ctx, LIGHT, 0, 0, SCREEN_W, SCREEN_H)
    // twinkly background dots
    for (let i = 0; i < 28; i++) {
      const h = hash(i, 77)
      const on = reduceMotion || Math.floor(time / 500 + i) % 3 !== 0
      if (on) rect(ctx, LAV, h % SCREEN_W, (h >>> 8) % 120, 2, 2)
    }
    // ground strip with a path the character walks along
    for (let ty = 10; ty < 14; ty++) {
      for (let tx = 0; tx < 16; tx++) {
        const img = ty === 11 ? atlas.path[(tx + ty) % 2] : atlas.grass[hash(tx, ty) % 4]
        ctx.drawImage(img, tx * TILE, ty * TILE)
      }
    }

    const drop = Math.min(1, bootT / 900)
    const y = 40 - (1 - drop) * (1 - drop) * 90
    centered('SHREEYA', SCREEN_W / 2 + 2, y + 2, MID, 16)
    centered('SHREEYA', SCREEN_W / 2, y, DARK, 16)
    if (bootT > 900) centered('PORTFOLIO QUEST', SCREEN_W / 2, 68, MID)

    const walkX = Math.min(SCREEN_W / 2 - 8, -16 + bootT * 0.06)
    const walking = walkX < SCREEN_W / 2 - 8
    const frame = walking ? 1 + (Math.floor(bootT / 150) % 2) : 0
    ctx.drawImage(atlas.player[walking ? 'right' : 'down'][frame], Math.round(walkX), 172)

    if (bootT > 1500 && Math.floor(time / 500) % 2 === 0) {
      centered(touch ? 'PRESS A' : 'PRESS Z OR SPACE', SCREEN_W / 2, 112, DARK)
    }
    centered('START: QUICK MENU', SCREEN_W / 2, 204, DARK)
  }

  function drawProjects() {
    const p = projects[projectIndex]
    rect(ctx, LAV, 0, 0, SCREEN_W, SCREEN_H)
    panel(8, 8, 240, 208)
    text('ARCADE', 20, 18, MID)
    const counter = `${projectIndex + 1}/${projects.length}`
    text(counter, 236 - counter.length * 8, 18, MID)
    rect(ctx, DARK, 16, 32, 224, 2)

    // cartridge, big
    drawCartridge(ctx, 28, 48, 5, projectIndex)

    // arrows
    const nudge = reduceMotion ? 0 : Math.round(Math.sin(time / 200))
    text('<', 12 + nudge, 70, DARK, 16)
    text('>', 232 - nudge, 70, DARK, 16)

    // title + tags in the right column
    let y = 46
    for (const line of wrap(p.title, 18)) {
      text(line, COL_X, y, DARK)
      y += 12
    }
    y += 6
    let tx = COL_X
    for (const tech of p.tech) {
      const w = tech.length * 8 + 8
      if (tx + w > 226) {
        tx = COL_X
        y += 16
      }
      panel(tx, y, w, 14, LAV)
      text(tech, tx + 4, y + 3, DARK)
      tx += w + 4
    }

    // description
    const descY = Math.max(128, y + 24)
    wrap(p.description, 27)
      .slice(0, Math.floor((190 - descY) / 12))
      .forEach((line, i) => text(line, 20, descY + i * 12, DARK))

    rect(ctx, DARK, 16, 194, 224, 2)
    text(p.link ? '< > BROWSE  A: OPEN  B: BACK' : '< > BROWSE     B: BACK', 20, 202, MID)
  }

  function drawContact() {
    rect(ctx, LAV, 0, 0, SCREEN_W, SCREEN_H)
    panel(28, 36, 200, 152)
    centered('MAILBOX', SCREEN_W / 2, 48, DARK)
    rect(ctx, DARK, 40, 64, 176, 2)
    centered("Let's chat!", SCREEN_W / 2, 74, MID)
    CONTACT_ITEMS.forEach((item, i) => {
      const y = 98 + i * 18
      if (i === contactIndex) {
        panel(44, y - 4, 168, 16, LAV)
        text('>', 52, y, DARK)
      }
      text(item, 68, y, DARK)
    })
    centered(profile.email, SCREEN_W / 2, 172, MID)
    centered('A: SELECT   B: BACK', SCREEN_W / 2, 204, DARK)
  }

  function render() {
    ctx.imageSmoothingEnabled = false
    if (mode === 'boot') drawBoot()
    else if (mode === 'projects') drawProjects()
    else if (mode === 'contact') drawContact()
    else {
      drawExplore()
      if (mode === 'dialogue') drawDialogueBox()
    }
  }

  // ---- loop ----------------------------------------------------------------

  let raf = 0
  let last = 0
  let unsubscribe: (() => void) | null = null

  function frame(now: number) {
    const dt = Math.min(50, now - last)
    last = now
    update(dt)
    render()
    raf = requestAnimationFrame(frame)
  }

  return {
    start() {
      if (unsubscribe) return
      unsubscribe = input.subscribe(onPress)
      last = performance.now()
      raf = requestAnimationFrame(frame)
    },
    stop() {
      cancelAnimationFrame(raf)
      unsubscribe?.()
      unsubscribe = null
    },
    setPaused(value) {
      paused = value
    },
  }
}
