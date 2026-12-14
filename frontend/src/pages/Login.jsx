import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Icon from '../components/Icon'
import { useAuth } from '../context/AuthContext'

export default function Login() {
  const { user, login } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (user) navigate(user.role === 'admin' ? '/admin/dashboard' : '/customer/dashboard', { replace: true })
  }, [user, navigate])

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    setLoading(true)
    try {
      const loggedIn = await login(email, password)
      navigate(loggedIn.role === 'admin' ? '/admin/dashboard' : '/customer/dashboard', { replace: true })
    } catch (requestError) {
      setError(requestError.response?.data?.errors?.email?.[0] || requestError.response?.data?.message || 'Unable to sign in with those details.')
    } finally {
      setLoading(false)
    }
  }

  const fillDemo = (role) => {
    setEmail(role === 'admin' ? 'admin@bank.local' : 'customer@bank.local')
    setPassword('password')
    setError('')
  }

  return (
    <div className="login-screen">
      <section className="login-story">
        <div className="login-brand">
          <div className="brand-mark"><Icon name="bank" size={22} /></div>
          <div><strong>Northstar</strong><span>Digital banking</span></div>
        </div>
        <div className="login-story-copy">
          <div className="eyebrow">A clearer view of your money</div>
          <h1>Banking, made beautifully simple.</h1>
          <p>Manage everyday banking with a clear picture of your accounts, transfers, and transaction history.</p>
        </div>
        <div className="login-footnote">Portfolio demonstration · No real funds or bank connections</div>
      </section>

      <section className="login-panel">
        <div className="login-form-wrap">
          <div className="mobile-login-brand">
            <div className="brand-mark"><Icon name="bank" size={21} /></div>
            <strong>Northstar</strong>
          </div>
          <div className="eyebrow">Secure access</div>
          <h2>Welcome back</h2>
          <p>Sign in to your banking workspace with your email and password.</p>
          <form onSubmit={submit} className="login-form">
            <label className="field">
              <span className="field-label">Email address</span>
              <input id="email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" autoComplete="username" required className="control" />
            </label>
            <label className="field">
              <span className="field-label">Password</span>
              <input id="password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter your password" autoComplete="current-password" required className="control" />
            </label>
            {error && <p className="form-error" role="alert">{error}</p>}
            <button type="submit" disabled={loading} className="btn btn-primary login-submit">
              {loading ? <><span className="spinner" />Signing in...</> : <>Sign in securely<Icon name="chevron" size={15} /></>}
            </button>
          </form>
          <div className="demo-divider">Or explore a demo account</div>
          <div className="demo-buttons">
            <button type="button" onClick={() => fillDemo('admin')} className="btn btn-secondary">Admin demo</button>
            <button type="button" onClick={() => fillDemo('customer')} className="btn btn-secondary">Customer demo</button>
          </div>
          <p className="login-safety"><Icon name="check" size={14} /> This demonstration does not connect to real banks.</p>
        </div>
      </section>
    </div>
  )
}
