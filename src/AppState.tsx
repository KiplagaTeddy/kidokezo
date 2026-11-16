import { createContext, useContext, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { applySettings } from './applySettings'
import { loadProfiles, newId, saveProfiles } from './storage'
import type { Profile, Settings } from './storage'

type AppState = {
  profiles: Profile[]
  active: Profile | null
  addProfile: (name: string, settings: Settings) => void
  chooseProfile: (id: string) => void
  leaveProfile: () => void
  deleteProfile: (id: string) => void
  updateSettings: (patch: Partial<Settings>) => void
  recordScore: (lessonId: string, score: number, total: number) => void
  clearProgress: () => void
}

const AppStateContext = createContext<AppState | null>(null)

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [profiles, setProfiles] = useState(loadProfiles)
  const [chosenId, setChosenId] = useState<string | null>(null)

  // One learner: they're simply active. Several: someone has to choose.
  const active =
    profiles.find((p) => p.id === chosenId) ?? (profiles.length === 1 ? profiles[0] : null)

  useEffect(() => {
    saveProfiles(profiles)
  }, [profiles])

  // Whenever the active learner's settings change, restyle the page.
  const activeSettings = active?.settings
  useEffect(() => {
    if (activeSettings) applySettings(activeSettings)
  }, [activeSettings])

  function updateActive(change: (p: Profile) => Profile) {
    if (!active) return
    setProfiles((prev) => prev.map((p) => (p.id === active.id ? change(p) : p)))
  }

  const value: AppState = {
    profiles,
    active,

    addProfile(name, settings) {
      const profile: Profile = { id: newId(), name: name.trim(), settings, progress: {} }
      setProfiles((prev) => [...prev, profile])
      setChosenId(profile.id)
    },

    chooseProfile: setChosenId,
    leaveProfile: () => setChosenId(null),

    deleteProfile(id) {
      setProfiles((prev) => prev.filter((p) => p.id !== id))
      setChosenId((current) => (current === id ? null : current))
    },

    updateSettings(patch) {
      updateActive((p) => ({ ...p, settings: { ...p.settings, ...patch } }))
    },

    recordScore(lessonId, score, total) {
      updateActive((p) => ({
        ...p,
        progress: {
          ...p.progress,
          [lessonId]: { best: Math.max(p.progress[lessonId]?.best ?? 0, score), total },
        },
      }))
    },

    clearProgress() {
      updateActive((p) => ({ ...p, progress: {} }))
    },
  }

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>
}

export function useAppState(): AppState {
  const value = useContext(AppStateContext)
  if (!value) throw new Error('useAppState must be used inside <AppStateProvider>')
  return value
}