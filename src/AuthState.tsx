import { createContext, useContext, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import * as api from './api'
import type { User } from './api'
import type { Role } from '../shared/authSchema'

type AuthState = {
  user: User | null
  checking: boolean // still asking the server who is signed in
  offline: boolean // couldn't ask: no connection
  register: (username: string, password: string, role: Role) => Promise<void>
  signIn: (username: string, password: string) => Promise<void>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [checking, setChecking] = useState(true)
  const [offline, setOffline] = useState(false)

  useEffect(() => {
    let cancelled = false

    function check() {
      api
        .currentUser()
        .then((u) => {
          if (cancelled) return
          setUser(u)
          setOffline(false)
        })
        .catch((e) => {
          // No connection: we can't tell, so we say so instead of guessing "signed out".
          if (!cancelled && e instanceof api.ApiError && e.status === 0) setOffline(true)
        })
        .finally(() => {
          if (!cancelled) setChecking(false)
        })
    }

    check()
    window.addEventListener('online', check) // ask again when the connection returns
    return () => {
      cancelled = true
      window.removeEventListener('online', check)
    }
  }, [])

  // These throw an ApiError when they fail. The screen decides what to say, because
  // only the screen knows which field the message belongs under.
  const value: AuthState = {
    user,
    checking,
    offline,
    async register(username, password, role) {
      setUser(await api.register(username, password, role))
    },
    async signIn(username, password) {
      setUser(await api.login(username, password))
    },
    async signOut() {
      await api.logout() // if this fails we stay signed in, which is the truth
      setUser(null)
    },
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthState {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth must be used inside <AuthProvider>')
  return value
}