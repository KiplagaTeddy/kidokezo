import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { applySettings } from './applySettings'
import { lessons as builtInLessons } from './lesson'
import type { Lesson } from './lesson'
import {
  DEFAULT_SETTINGS,
  loadCustomLessons,
  loadProfiles,
  newId,
  saveCustomLessons,
  saveProfiles,
} from './storage'
import type { Profile, Settings } from './storage'

type AppState = {
  profiles: Profile[]
  active: Profile | null
  lessons: Lesson[]
  adding: boolean
  startAdding: () => void
  finishAdding: () => void
  addProfile: (name: string, settings: Settings) => void
  chooseProfile: (id: string) => void
  leaveProfile: () => void
  deleteProfile: (id: string) => void
  updateSettings: (patch: Partial<Settings>) => void
  recordScore: (lessonId: string, score: number, total: number) => void
  clearProgress: () => void
  addLesson: (lesson: Lesson) => void
  deleteLesson: (id: string) => void
}

const AppStateContext = createContext<AppState | null>(null)

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [profiles, setProfiles] = useState(loadProfiles)
  const [chosenId, setChosenId] = useState<string | null>(null)
  const [customLessons, setCustomLessons] = useState(loadCustomLessons)
  const [adding, setAdding] = useState(false)

  const lessons = useMemo(() => [...builtInLessons, ...customLessons], [customLessons])

  // One learner: they're simply active. Several: someone has to choose.
  const active =
    profiles.find((p) => p.id === chosenId) ?? (profiles.length === 1 ? profiles[0] : null)

  useEffect(() => {
    saveProfiles(profiles)
  }, [profiles])

  useEffect(() => {
    saveCustomLessons(customLessons)
  }, [customLessons])

  // Style the page for whoever is learning. While someone is being added, the Welcome
  // screen previews its own choices, so we stay out of the way. When adding stops
  // (finished or cancelled) this runs again and puts the right look back.
  const activeSettings = active?.settings
  useEffect(() => {
    if (adding) return
    applySettings(activeSettings ?? DEFAULT_SETTINGS)
  }, [activeSettings, adding])

  function updateActive(change: (p: Profile) => Profile) {
    if (!active) return
    setProfiles((prev) => prev.map((p) => (p.id === active.id ? change(p) : p)))
  }

  const value: AppState = {
    profiles,
    active,
    lessons,
    adding,
    startAdding: () => setAdding(true),
    finishAdding: () => setAdding(false),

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

    // Adds the lesson, or replaces the one with the same id.
    addLesson(lesson) {
      setCustomLessons((prev) => [...prev.filter((l) => l.id !== lesson.id), lesson])
    },

    deleteLesson(id) {
      setCustomLessons((prev) => prev.filter((l) => l.id !== id))
    },
  }

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>
}

export function useAppState(): AppState {
  const value = useContext(AppStateContext)
  if (!value) throw new Error('useAppState must be used inside <AppStateProvider>')
  return value
}