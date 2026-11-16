import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { usePath } from '../router'
import Link from './Link'
import NavBar from './NavBar'
import { useAppState } from '../AppState'

type Props = { title: string; showNav: boolean; children: ReactNode }

export default function Shell({ title, showNav, children }: Props) {
  const path = usePath()
  const mainRef = useRef<HTMLElement>(null)
  const lastPath = useRef(path)
  const { active } = useAppState()

  // Screen readers announce the page title when it changes.
  useEffect(() => {
    document.title = `${title} - Kidokezo`
  }, [title])

  // A single-page app never reloads, so nothing tells keyboard or screen-reader
  // users that the screen changed. Moving focus to the top of the new screen does.
  // (Comparing with the last path, instead of a "first run" flag, also behaves
  // correctly when React StrictMode runs effects twice in development.)
  useEffect(() => {
    if (lastPath.current === path) return
    lastPath.current = path
    window.scrollTo(0, 0)
    mainRef.current?.focus({ preventScroll: true })
  }, [path])

  return (
    <div className="shell">
            <header className="shell-header">
        {/* Screens without the tab bar are "focus mode" (reader, setup): they have
            their own way back, so the brand is plain text there. */}
        {showNav ? (
          <Link to="/lessons" className="brand">
            Kidokezo
          </Link>
        ) : (
          <span className="brand">Kidokezo</span>
        )}
        {showNav && active && <span className="learner">{active.name}</span>}
      </header>
      <main className="shell-main" ref={mainRef} tabIndex={-1}>
        {children}
      </main>
      {showNav && <NavBar />}
    </div>
  )
}