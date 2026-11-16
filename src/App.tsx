import type { ReactNode } from 'react'
import Link from './components/Link'
import Shell from './components/Shell'
import { matchPath, usePath } from './router'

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
  {
    pattern: '/lessons',
    title: 'Lessons',
    nav: true,
    render: () => (
      <Placeholder name="Lessons">
        <p>
          <Link to="/lessons/photosynthesis">Open a lesson</Link>
        </p>
      </Placeholder>
    ),
  },
  {
    pattern: '/lessons/:id',
    title: 'Lesson',
    nav: false,
    render: ({ id }) => (
      <Placeholder name={`Lesson: ${id}`}>
        <p>
          <Link to="/lessons">Back to lessons</Link>
        </p>
      </Placeholder>
    ),
  },
  { pattern: '/practice', title: 'Practice', nav: true, render: () => <Placeholder name="Practice" /> },
  { pattern: '/progress', title: 'Progress', nav: true, render: () => <Placeholder name="Progress" /> },
  { pattern: '/settings', title: 'Settings', nav: true, render: () => <Placeholder name="Settings" /> },
]

export default function App() {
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
      <h1>That page doesn't exist</h1>
      <p>
        <Link to="/lessons">Go to lessons</Link>
      </p>
    </Shell>
  )
}