import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { ApiError } from '../api'
import type { User } from '../api'
import { useAuth } from '../AuthState'
import ChoiceGroup from '../components/ChoiceGroup'
import Link from '../components/Link'
import { replace } from '../router'
import { validateRegistration } from '../../shared/authSchema'

export default function Account() {
  const { user, checking } = useAuth()

  if (checking) {
    return (
      <>
        <h1>Account</h1>
        <p role="status">Checking…</p>
      </>
    )
  }
  return user ? <SignedIn user={user} /> : <SignedOut />
}

function SignedIn({ user }: { user: User }) {
  const { signOut } = useAuth()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function out() {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      await signOut()
      replace('/settings')
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Something went wrong. Please try again.')
      setBusy(false)
    }
  }

  return (
    <>
      <Link to="/settings" className="back-link">
        Back to settings
      </Link>
      <h1>Account</h1>
      <p>
        You are signed in as <strong>{user.username}</strong> ({user.role}).
      </p>
      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
      <div className="row">
        <button className="button" aria-disabled={busy} onClick={out}>
          Sign out
        </button>
      </div>
    </>
  )
}

type Mode = 'sign-in' | 'create'
type Field = 'username' | 'password' | 'form'
type Problem = { field: Field; message: string }

const MODES = [
  { id: 'sign-in', label: 'Sign in' },
  { id: 'create', label: 'Create teacher account' },
]

function SignedOut() {
  const { offline, signIn, register } = useAuth()
  const [mode, setMode] = useState<Mode>('sign-in')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [problem, setProblem] = useState<Problem | null>(null)
  const [busy, setBusy] = useState(false)
  const usernameRef = useRef<HTMLInputElement>(null)
  const passwordRef = useRef<HTMLInputElement>(null)

  // Show the message under the field it is about, and move focus there.
  function fail(field: Field, message: string) {
    setProblem({ field, message })
    setBusy(false)
    if (field === 'username') usernameRef.current?.focus()
    if (field === 'password') passwordRef.current?.focus()
  }

  function switchMode(next: string) {
    setMode(next as Mode)
    setProblem(null)
    setPassword('')
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (busy) return
    setProblem(null)

    // Check on the device first: instant, and the same rules the server uses.
    if (mode === 'create') {
      const check = validateRegistration({ username, password, role: 'teacher' })
      if (!check.ok) return fail(check.field, check.error)
    } else {
      if (username.trim() === '') return fail('username', 'Type your username.')
      if (password === '') return fail('password', 'Type your password.')
    }

    setBusy(true)
    try {
      if (mode === 'create') await register(username, password, 'teacher')
      else await signIn(username, password)
      replace('/settings')
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 409) return fail('username', err.message) // username taken
        if (err.status === 401) return fail('password', err.message) // wrong username or password
        return fail('form', err.message) // offline, too many tries, server trouble
      }
      fail('form', 'Something went wrong. Please try again.')
    }
  }

  // Which messages describe a field: its hint (when shown) and its error (when it has one).
  function describedBy(field: 'username' | 'password', hasHint: boolean) {
    return (
      [hasHint ? `${field}-hint` : null, problem?.field === field ? `${field}-error` : null]
        .filter(Boolean)
        .join(' ') || undefined
    )
  }

  const creating = mode === 'create'

  return (
    <>
      <Link to="/settings" className="back-link">
        Back to settings
      </Link>
      <h1>Account</h1>
      <p>You don’t need an account to learn. Teachers use one to share lessons with a code.</p>
      {offline && <p className="note">You are offline. Signing in needs an internet connection.</p>}

      <ChoiceGroup
        label="What would you like to do?"
        options={MODES}
        value={mode}
        onChange={switchMode}
      />

      <form onSubmit={submit} noValidate>
        <div className="field-block">
          <label className="field-label" htmlFor="username">
            Username
          </label>
          <input
            id="username"
            ref={usernameRef}
            className="text-input"
            type="text"
            value={username}
            maxLength={40}
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            aria-invalid={problem?.field === 'username' ? true : undefined}
            aria-describedby={describedBy('username', creating)}
            onChange={(e) => setUsername(e.target.value)}
          />
          {creating && (
            <p id="username-hint" className="field-hint">
              3 to 30 letters, numbers, dots, dashes or underscores.
            </p>
          )}
          {problem?.field === 'username' && (
            <p id="username-error" className="field-error" role="alert">
              {problem.message}
            </p>
          )}
        </div>

        <div className="field-block">
          <label className="field-label" htmlFor="password">
            Password
          </label>
          <input
            id="password"
            ref={passwordRef}
            className="text-input"
            type={show ? 'text' : 'password'}
            value={password}
            maxLength={128}
            autoComplete={creating ? 'new-password' : 'current-password'}
            aria-invalid={problem?.field === 'password' ? true : undefined}
            aria-describedby={describedBy('password', creating)}
            onChange={(e) => setPassword(e.target.value)}
          />
          {creating && (
            <p id="password-hint" className="field-hint">
              At least 8 characters. Several words together make a strong password that is easy to
              remember.
            </p>
          )}
          {problem?.field === 'password' && (
            <p id="password-error" className="field-error" role="alert">
              {problem.message}
            </p>
          )}
          <label className="check-row">
            <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} />
            Show password
          </label>
        </div>

        {creating && (
          <p className="note">
            Kidokezo keeps your username and a scrambled copy of your password. Your scores and
            reading settings stay on this device.
          </p>
        )}

        {problem?.field === 'form' && (
          <p className="field-error" role="alert">
            {problem.message}
          </p>
        )}
        {busy && <p role="status">Please wait…</p>}

        <div className="row">
          <button type="submit" className="button" aria-disabled={busy}>
            {creating ? 'Create account' : 'Sign in'}
          </button>
        </div>
      </form>
    </>
  )
}