// Tiny square-wave sound effects. Off by default; the AudioContext is only
// created when the visitor flips the toggle (which is a user gesture).

let audio: AudioContext | null = null
let enabled = false
const subscribers = new Set<() => void>()

export const getSoundEnabled = () => enabled

export function subscribeSound(cb: () => void) {
  subscribers.add(cb)
  return () => {
    subscribers.delete(cb)
  }
}

export function setSoundEnabled(value: boolean) {
  enabled = value
  if (value) {
    audio ??= new AudioContext()
    void audio.resume()
  }
  subscribers.forEach((cb) => cb())
}

type ToneOptions = { type?: OscillatorType; vol?: number; slideTo?: number; delay?: number }

function tone(freq: number, dur: number, opts: ToneOptions = {}) {
  if (!enabled || !audio) return
  const t0 = audio.currentTime + (opts.delay ?? 0)
  const osc = audio.createOscillator()
  const gain = audio.createGain()
  osc.type = opts.type ?? 'square'
  osc.frequency.setValueAtTime(freq, t0)
  if (opts.slideTo) osc.frequency.exponentialRampToValueAtTime(opts.slideTo, t0 + dur)
  gain.gain.setValueAtTime(opts.vol ?? 0.04, t0)
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  osc.connect(gain)
  gain.connect(audio.destination)
  osc.start(t0)
  osc.stop(t0 + dur + 0.02)
}

export const sfx = {
  blip: () => tone(700, 0.035, { vol: 0.02 }),
  step: () => tone(150, 0.05, { type: 'triangle', vol: 0.05 }),
  bump: () => tone(90, 0.08, { type: 'sawtooth', vol: 0.025 }),
  select: () => tone(880, 0.05, { vol: 0.03 }),
  cancel: () => tone(340, 0.1, { slideTo: 200, vol: 0.03 }),
  confirm: () => {
    tone(660, 0.07)
    tone(990, 0.12, { delay: 0.07 })
  },
  open: () => {
    tone(523, 0.07)
    tone(784, 0.07, { delay: 0.07 })
    tone(1046, 0.14, { delay: 0.14 })
  },
}

export function toggleSound() {
  setSoundEnabled(!enabled)
  if (enabled) sfx.confirm()
}
