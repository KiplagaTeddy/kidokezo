import type { ReactNode } from 'react'
import { AppStateProvider, useAppState } from './AppState'
import { AuthProvider } from './AuthState'
import Link from './components/Link'
import Shell from './components/Shell'
import { matchPath, navigate, usePath } from './router'
import Account from './screens/Account'
import EnterCode from './screens/EnterCode'
import Lessons from './screens/Lessons'
import Practice from './screens/Practice'
import Progress from './screens/Progress'
import Quiz from './screens/Quiz'
import Reader from './screens/Reader'
import Settings from './screens/Settings'
import Welcome from './screens/Welcome'
import WhoIsLearning from './screens/WhoIsLearning'
import Teacher from './screens/Teacher'
import TeacherEditor from './screens/TeacherEditor'
import TeacherGate from './screens/TeacherGate'

type Route = {
  pattern: string
  title: string
  nav: boolean // show the tab bar?
  render: (params: Record<string, string>) => ReactNode
}

const ROUTES: Route[] = [
  { pattern: '/lessons', title: 'Lessons', nav: true, render: () => <Lessons /> },
  { pattern: '/lessons/:id', title: 'Lesson', nav: false, render: ({ id }) => <Reader lessonId={id} /> },
  { pattern: '/code', title: 'Got a code?', nav: false, render: () => <EnterCode /> },
  { pattern: '/practice', title: 'Practice', nav: true, render: () => <Practice /> },
  { pattern: '/practice/:id', title: 'Practice', nav: false, render: ({ id }) => <Quiz lessonId={id} /> },
  { pattern: '/progress', title: 'Progress', nav: true, render: () => <Progress /> },
  { pattern: '/settings', title: 'Settings', nav: true, render: () => <Settings /> },
  { pattern: '/settings/account', title: 'Account', nav: true, render: () => <Account /> },
  { pattern: '/settings/teacher', title: 'For teachers', nav: true, render: () => <TeacherGate><Teacher /></TeacherGate> },
  { pattern: '/settings/teacher/new', title: 'Write a lesson', nav: false, render: () => <TeacherGate><TeacherEditor /></TeacherGate> },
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
  const { profiles, active, adding, finishAdding } = useAppState()

  if (adding || profiles.length === 0) {
    const hadLearners = profiles.length > 0
    return (
      <Welcome
        onDone={() => {
          finishAdding()
          // Adding a second learner starts them from Lessons. On the very first run
          // there were no learners yet, so a deep link is left alone.
          if (hadLearners) navigate('/lessons')
        }}
        onCancel={hadLearners ? finishAdding : undefined}
      />
    )
  }

  if (!active) return <WhoIsLearning />
  return <>{children}</>
}

export default function App() {
  return (
    <AuthProvider>
      <AppStateProvider>
        <Gate>
          <Routes />
        </Gate>
      </AppStateProvider>
    </AuthProvider>
  )
}