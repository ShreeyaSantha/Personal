export type Direction = 'up' | 'down' | 'left' | 'right'
export type Button = Direction | 'a' | 'b' | 'start' | 'select'

export const isDirection = (b: Button): b is Direction =>
  b === 'up' || b === 'down' || b === 'left' || b === 'right'

type Listener = (b: Button) => void

export type Input = {
  press(b: Button): void
  release(b: Button): void
  releaseAll(): void
  /** Called synchronously on every fresh press (keeps window.open inside the user gesture). */
  subscribe(fn: Listener): () => void
  /** The direction to walk this frame, including a very short tap that ended before the frame. */
  currentDirection(now: number): Direction | null
  setEnabled(v: boolean): void
  attachKeyboard(): () => void
}

const KEYMAP: Record<string, Button> = {
  arrowup: 'up',
  w: 'up',
  arrowdown: 'down',
  s: 'down',
  arrowleft: 'left',
  a: 'left',
  arrowright: 'right',
  d: 'right',
  z: 'a',
  ' ': 'a',
  e: 'a',
  x: 'b',
  backspace: 'b',
  escape: 'b',
  enter: 'start',
  shift: 'select',
}

const IGNORED_TARGETS = 'input, textarea, select, button, a, [contenteditable="true"], [role="dialog"]'

export function createInput(): Input {
  const held = new Set<Button>()
  const stack: Direction[] = []
  const listeners = new Set<Listener>()
  let enabled = true
  let buffered: { dir: Direction; at: number } | null = null

  function press(b: Button) {
    if (!enabled || held.has(b)) return
    held.add(b)
    if (isDirection(b)) {
      stack.push(b)
      buffered = { dir: b, at: performance.now() }
    }
    listeners.forEach((fn) => fn(b))
  }

  function release(b: Button) {
    held.delete(b)
    if (isDirection(b)) {
      const i = stack.lastIndexOf(b)
      if (i >= 0) stack.splice(i, 1)
    }
  }

  function releaseAll() {
    held.clear()
    stack.length = 0
    buffered = null
  }

  function currentDirection(now: number): Direction | null {
    const top = stack[stack.length - 1]
    if (top) {
      buffered = null
      return top
    }
    if (buffered && now - buffered.at < 150) {
      const d = buffered.dir
      buffered = null
      return d
    }
    buffered = null
    return null
  }

  function attachKeyboard() {
    const onDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const b = KEYMAP[e.key.toLowerCase()]
      if (!b || !enabled) return
      if (e.target instanceof Element && e.target.closest(IGNORED_TARGETS)) return
      e.preventDefault()
      if (e.repeat) return
      press(b)
    }
    const onUp = (e: KeyboardEvent) => {
      const b = KEYMAP[e.key.toLowerCase()]
      if (b) release(b)
    }
    const onBlur = () => releaseAll()
    window.addEventListener('keydown', onDown)
    window.addEventListener('keyup', onUp)
    window.addEventListener('blur', onBlur)
    return () => {
      window.removeEventListener('keydown', onDown)
      window.removeEventListener('keyup', onUp)
      window.removeEventListener('blur', onBlur)
    }
  }

  return {
    press,
    release,
    releaseAll,
    subscribe(fn) {
      listeners.add(fn)
      return () => {
        listeners.delete(fn)
      }
    },
    currentDirection,
    setEnabled(v) {
      enabled = v
      if (!v) releaseAll()
    },
    attachKeyboard,
  }
}
