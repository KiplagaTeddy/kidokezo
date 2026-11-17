import { useAuth } from '../AuthState'
import Link from './Link'

export default function AccountSummary() {
  const { user, checking, offline } = useAuth()

  let text: string
  if (checking) text = 'Checking…'
  else if (user) text = `Signed in as ${user.username} (${user.role}).`
  else if (offline) text = 'Accounts need an internet connection.'
  else text = 'You are using Kidokezo without an account. That is fine for learning.'

  return (
    <section className="settings-section" aria-labelledby="account-h">
      <h2 id="account-h">Account</h2>
      <p>{text}</p>
      <div className="row">
        <Link to="/settings/account" className="button" data-variant="quiet">
          {user ? 'Manage account' : 'Sign in or create account'}
        </Link>
      </div>
    </section>
  )
}