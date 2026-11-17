import { useState } from 'react'
import type { ReactNode } from 'react'
import { AppStateProvider, useAppState } from './AppState'
import Link from './components/Link'
import Shell from './components/Shell'
import { matchPath, usePath } from './router'
import EnterCode from './screens/EnterCode'
import Lessons from './screens/Lessons'
import Practice from './screens/Practice'
import Quiz from './screens/Quiz'
import Reader from './screens/Reader'
import Welcome from './screens/Welcome'
import WhoIsLearning from './screens/WhoIsLearning'

type Route = {
  pattern: string
  title: string
  nav: boolean // show the tab bar?
  render: (params: Record<string, string>) => ReactNode
}

function Placeholder({ name, children }: { name: string; children?: ReactNode }) {
  return (
    <>
      <h1>{name}</h1>
      <p>This screen is coming in a later phase.</p>
      {children}
    </>
  )
}

const ROUTES: Route[] = [
  { pattern: '/lessons', title: 'Lessons', nav: true, render: () => <Lessons /> },
  { pattern: '/lessons/:id', title: 'Lesson', nav: false, render: ({ id }) => <Reader lessonId={id} /> },
  { pattern: '/code', title: 'Got a code?', nav: false, render: () => <EnterCode /> },
  { pattern: '/practice', title: 'Practice', nav: true, render: () => <Practice /> },
  { pattern: '/practice/:id', title: 'Practice', nav: false, render: ({ id }) => <Quiz lessonId={id} /> },
  { pattern: '/progress', title: 'Progress', nav: true, render: () => <Placeholder name="Progress" /> },
  { pattern: '/settings', title: 'Settings', nav: true, render: () => <Placeholder name="Settings" /> },
]

function Routes() {
  const path = usePath()

  for (const route of ROUTES) {
    const params = matchPath(route.pattern, path)
    if (params) {
      return (
        <Shell title={route.title} showNav={route.nav}>
          {route.render(params)}
        </Shell>
      )
    }
  }

  return (
    <Shell title="Page not found" showNav>
      <h1>That page doesn’t exist</h1>
      <p>
        <Link to="/lessons">Go to lessons</Link>
      </p>
    </Shell>
  )
}

// Nobody gets past this until we know who is learning. It doesn't change the URL,
// so a deep link still lands in the right place afterwards.
function Gate({ children }: { children: ReactNode }) {
  const { profiles, active } = useAppState()
  const [adding, setAdding] = useState(false)

  if (active && !adding) return <>{children}</>

  if (profiles.length === 0 || adding) {
    return (
      <Welcome
        onDone={() => setAdding(false)}
        onCancel={profiles.length > 0 ? () => setAdding(false) : undefined}
      />
    )
  }

  return <WhoIsLearning onAdd={() => setAdding(true)} />
}

export default function App() {
  return (
    <AppStateProvider>
      <Gate>
        <Routes />
      </Gate>
    </AppStateProvider>
  )
}