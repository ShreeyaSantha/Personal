import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { PointerEvent, ReactNode } from 'react'
import { createGame } from '../game/engine'
import type { Game } from '../game/engine'
import { createInput } from '../game/input'
import type { Button, Direction, Input } from '../game/input'
import { getSoundEnabled, subscribeSound, toggleSound } from '../game/audio'

type PadButtonProps = {
  input: Input
  btn: Button
  className: string
  children?: ReactNode
}

/** A touch/mouse button that behaves like a held Game Boy button. */
function PadButton({ input, btn, className, children }: PadButtonProps) {
  return (
    <button
      type="button"
      tabIndex={-1}
      aria-hidden="true"
      className={className}
      onMouseDown={(e) => e.preventDefault()}
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={(e) => {
        e.preventDefault()
        e.currentTarget.setPointerCapture(e.pointerId)
        input.press(btn)
      }}
      onPointerUp={() => input.release(btn)}
      onPointerCancel={() => input.release(btn)}
      onLostPointerCapture={() => input.release(btn)}
    >
      {children}
    </button>
  )
}

/** One cross-shaped control: you can slide your thumb between directions. */
function DPad({ input }: { input: Input }) {
  const [active, setActive] = useState<Direction | null>(null)
  const current = useRef<Direction | null>(null)

  const set = (d: Direction | null) => {
    if (current.current === d) return
    if (current.current) input.release(current.current)
    current.current = d
    if (d) input.press(d)
    setActive(d)
  }

  const directionAt = (e: PointerEvent<HTMLDivElement>): Direction | null => {
    const r = e.currentTarget.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width - 0.5
    const y = (e.clientY - r.top) / r.height - 0.5
    if (Math.hypot(x, y) < 0.1) return null
    if (Math.abs(x) > Math.abs(y)) return x < 0 ? 'left' : 'right'
    return y < 0 ? 'up' : 'down'
  }

  return (
    <div
      className="gb-dpad"
      aria-hidden="true"
      data-dir={active ?? ''}
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={(e) => {
        e.preventDefault()
        e.currentTarget.setPointerCapture(e.pointerId)
        set(directionAt(e))
      }}
      onPointerMove={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) set(directionAt(e))
      }}
      onPointerUp={() => set(null)}
      onPointerCancel={() => set(null)}
      onLostPointerCapture={() => set(null)}
    >
      <span className="gb-arrow up" />
      <span className="gb-arrow down" />
      <span className="gb-arrow left" />
      <span className="gb-arrow right" />
    </div>
  )
}

type Props = {
  menuOpen: boolean
  onOpenMenu: () => void
}

export default function GameBoy({ menuOpen, onOpenMenu }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const gameRef = useRef<Game | null>(null)
  const openMenuRef = useRef(onOpenMenu)
  const [input] = useState(() => createInput())
  const soundOn = useSyncExternalStore(subscribeSound, getSoundEnabled)

  useEffect(() => {
    openMenuRef.current = onOpenMenu
  }, [onOpenMenu])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const game = createGame({
      canvas,
      input,
      touch: window.matchMedia('(pointer: coarse)').matches,
      onOpenMenu: () => openMenuRef.current(),
    })
    gameRef.current = game
    const detachKeyboard = input.attachKeyboard()
    game.start()
    return () => {
      game.stop()
      detachKeyboard()
      gameRef.current = null
    }
  }, [input])

  useEffect(() => {
    input.setEnabled(!menuOpen)
    gameRef.current?.setPaused(menuOpen)
  }, [input, menuOpen])

  return (
    <div className="gb-stage">
      <div className="gb-shell">
        <div className="gb-bezel">
          <div className="gb-bezel-top">
            <span>DOT MATRIX WITH STEREO SOUND</span>
            <span className="gb-led" title="Power" />
          </div>
          <div className="gb-lcd">
            <canvas
              ref={canvasRef}
              className="gb-canvas"
              role="img"
              aria-label="Interactive game: walk a pixel character around Shreeya's world. The quick menu has the same content as plain text."
            />
          </div>
          <div className="gb-brand">
            SHREEYA&apos;S<i>WORLD</i>
          </div>
        </div>

        <DPad input={input} />

        <div className="gb-ab">
          <PadButton input={input} btn="b" className="gb-round gb-b">
            B
          </PadButton>
          <PadButton input={input} btn="a" className="gb-round gb-a">
            A
          </PadButton>
        </div>

        <div className="gb-meta gb-select">
          <PadButton input={input} btn="select" className="gb-pill" />
          <span>SELECT</span>
        </div>
        <div className="gb-meta gb-start">
          <PadButton input={input} btn="start" className="gb-pill" />
          <span>START</span>
        </div>

        <button
          type="button"
          className="gb-sound"
          aria-pressed={soundOn}
          onClick={(e) => {
            toggleSound()
            e.currentTarget.blur()
          }}
        >
          SOUND {soundOn ? 'ON' : 'OFF'}
        </button>

        <div className="gb-speaker" aria-hidden="true" />
      </div>

      <button type="button" className="gb-skip" onClick={onOpenMenu}>
        Skip the game: open the quick menu
      </button>
    </div>
  )
}
