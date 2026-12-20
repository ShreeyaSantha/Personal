import { useEffect, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { profile, projects, skills } from '../game/content'
import photo from '../assets/Shreeya.jpg'

const TABS = ['About', 'Projects', 'Skills', 'Contact'] as const
type Tab = (typeof TABS)[number]

export default function StartMenu({ onClose }: { onClose: () => void }) {
  const [tab, setTab] = useState<Tab>('About')
  const dialogRef = useRef<HTMLDivElement>(null)

  // Move focus into the dialog, and give it back on close.
  useEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
    dialogRef.current?.focus()
    return () => previous?.focus()
  }, [])

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      onClose()
      return
    }
    if (e.key !== 'Tab') return
    const items = dialogRef.current?.querySelectorAll<HTMLElement>('button, a[href]')
    if (!items || items.length === 0) return
    const first = items[0]
    const last = items[items.length - 1]
    if (e.shiftKey && (document.activeElement === first || document.activeElement === dialogRef.current)) {
      e.preventDefault()
      last.focus()
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault()
      first.focus()
    }
  }

  return (
    <div className="qm-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        ref={dialogRef}
        className="qm"
        role="dialog"
        aria-modal="true"
        aria-labelledby="qm-title"
        tabIndex={-1}
        onKeyDown={onKeyDown}
      >
        <header className="qm-head">
          <h2 id="qm-title">QUICK MENU</h2>
          <button type="button" className="qm-close" onClick={onClose} aria-label="Close quick menu">
            X
          </button>
        </header>

        <div className="qm-tabs" role="tablist" aria-label="Sections">
          {TABS.map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              id={`qm-tab-${t}`}
              aria-selected={tab === t}
              aria-controls="qm-panel"
              className="qm-tab"
              onClick={() => setTab(t)}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="qm-body" id="qm-panel" role="tabpanel" aria-labelledby={`qm-tab-${tab}`}>
          {tab === 'About' && (
            <div className="qm-about">
              <img className="qm-photo" src={photo} alt="Shreeya" />
              <div>
                <h3>Hi, I'm {profile.name}!</h3>
                <p className="qm-roles">{profile.roles.join(' · ')}</p>
                <p className="qm-strong">{profile.education}</p>
                <p>{profile.bio}</p>
              </div>
            </div>
          )}

          {tab === 'Projects' && (
            <ul className="qm-list">
              {projects.map((p) => (
                <li key={p.title} className="qm-card">
                  <h3>{p.title}</h3>
                  <p>{p.description}</p>
                  <p className="qm-tags">
                    {p.tech.map((t) => (
                      <span key={t}>{t}</span>
                    ))}
                  </p>
                  {p.link && (
                    <a href={p.link} target="_blank" rel="noopener noreferrer">
                      View project
                    </a>
                  )}
                </li>
              ))}
            </ul>
          )}

          {tab === 'Skills' && (
            <ul className="qm-skills">
              {skills.map((s) => (
                <li key={s.name}>
                  <span>{s.name}</span>
                  <div className="qm-bar" role="img" aria-label={`${s.name}: ${s.level} out of 100`}>
                    {Array.from({ length: 10 }, (_, i) => (
                      <i key={i} className={i < Math.round(s.level / 10) ? 'on' : ''} />
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          )}

          {tab === 'Contact' && (
            <div className="qm-contact">
              <p>Feel free to reach out for collaborations or just a friendly chat!</p>
              <a href={`mailto:${profile.email}`}>Email: {profile.email}</a>
              <a href={profile.linkedin} target="_blank" rel="noopener noreferrer">
                LinkedIn
              </a>
              <a href={profile.github} target="_blank" rel="noopener noreferrer">
                GitHub
              </a>
            </div>
          )}
        </div>

        <footer className="qm-foot">
          <button type="button" className="qm-play" onClick={onClose}>
            BACK TO THE GAME
          </button>
        </footer>
      </div>
    </div>
  )
}
