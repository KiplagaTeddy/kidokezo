import type { ReactNode } from 'react'
import { usePath } from '../router'
import Link from './Link'

const TABS: { to: string; label: string; icon: ReactNode }[] = [
  {
    to: '/lessons',
    label: 'Lessons',
    icon: <path d="M3 5h7a2 2 0 0 1 2 2v12a2 2 0 0 0-2-2H3z M21 5h-7a2 2 0 0 0-2 2v12a2 2 0 0 1 2-2h7z" />,
  },
  {
    to: '/practice',
    label: 'Practice',
    icon: <path d="M4 20l1-4L16 5a2.1 2.1 0 0 1 3 3L8 19z M14 7l3 3" />,
  },
  {
    to: '/progress',
    label: 'Progress',
    icon: <polygon points="12,3 14.8,9 21,9.6 16.4,13.8 17.8,20 12,16.8 6.2,20 7.6,13.8 3,9.6 9.2,9" />,
  },
  {
    to: '/settings',
    label: 'Settings',
    icon: (
      <>
        <path d="M4 7h10M18 7h2M4 17h2M10 17h10" />
        <circle cx="16" cy="7" r="2" />
        <circle cx="8" cy="17" r="2" />
      </>
    ),
  },
]

export default function NavBar() {
  const path = usePath()
  return (
    <nav className="navbar" aria-label="Main">
      <ul>
        {TABS.map((tab) => {
          // "/settings/account" still counts as being in Settings
          const active = path === tab.to || path.startsWith(`${tab.to}/`)
          return (
            <li key={tab.to}>
              <Link to={tab.to} className="tab" aria-current={active ? 'page' : undefined}>
                <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                  {tab.icon}
                </svg>
                <span>{tab.label}</span>
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}