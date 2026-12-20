import { useState } from 'react'
import './style/gameboy.css'
import GameBoy from './components/GameBoy'
import StartMenu from './components/StartMenu'

export default function App() {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <>
      <GameBoy menuOpen={menuOpen} onOpenMenu={() => setMenuOpen(true)} />
      {menuOpen && <StartMenu onClose={() => setMenuOpen(false)} />}
    </>
  )
}
