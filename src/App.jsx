import { useState, useEffect } from 'react'
import './App.css'
import NGODashboard from './NGODashboard.jsx'
import Login from './Login.jsx'
import { backend } from './lib/amplify'

const iconShapes = {
  snowflake: (
    <>
      <path d="M12 2v20M3.34 7l17.32 10M3.34 17 20.66 7" />
      <path d="m8.5 4 3.5 3.5L15.5 4M8.5 20l3.5-3.5 3.5 3.5M3.5 11l4.8 1-1 4.8M20.5 13l-4.8-1 1-4.8" />
    </>
  ),
  shelter: (
    <>
      <path d="m3 10 9-7 9 7" />
      <path d="M5 9v12h14V9M9 21v-7h6v7" />
    </>
  ),
  donation: (
    <>
      <path d="m12 3 8 4.5-8 4.5-8-4.5L12 3Z" />
      <path d="M4 7.5V17l8 4 8-4V7.5M12 12v9M8.5 5l8 4.5" />
    </>
  ),
  volunteer: (
    <>
      <circle cx="9" cy="8" r="3" />
      <path d="M3 20v-1a6 6 0 0 1 12 0v1M16 5.2a3 3 0 0 1 0 5.6M18 14a5 5 0 0 1 3 4.6V20" />
    </>
  ),
  arrow: <path d="M5 12h14m-6-6 6 6-6 6" />,
}

function LineIcon({ name, className }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {iconShapes[name]}
    </svg>
  )
}

function HomePage({ onOpenDashboard }) {
  return (
    <div className="app">
      <nav className="navbar">
        <h2 className="brand">
          <LineIcon name="snowflake" className="brand-icon" />
          WinterAid
        </h2>

        <div className="nav-links">
          <a href="#home">Home</a>
          <a href="#about">About</a>
          <a href="#help">Get Help</a>
          <a href="#donate">Donate</a>
        </div>

        <button className="volunteer-btn">Join as Volunteer</button>
      </nav>

      <section className="hero" id="home">
        <div className="hero-content">
          <span className="tagline">
            <LineIcon name="snowflake" className="tagline-icon" />
            WINTER RELIEF, TOGETHER
          </span>

          <h1>No one should face winter alone.</h1>

          <p>
            Connecting people in need with warm clothing, blankets,
            safe shelters and compassionate volunteers.
          </p>

          <div className="hero-buttons">
            <button className="primary-btn">
              Find Assistance
              <LineIcon name="arrow" className="button-icon" />
            </button>
            <button className="secondary-btn">Donate Resources</button>
            <button className="volunteer-btn" onClick={onOpenDashboard}>
              NGO Dashboard
            </button>
          </div>
        </div>
      </section>

      <section className="impact" id="about">
        <h2>Together, we can make winter warmer.</h2>
        <p>Every blanket, every shelter and every helping hand matters.</p>

        <div className="stats">
          <div className="stat-card">
            <h3>120+</h3>
            <p>Blankets Available</p>
          </div>

          <div className="stat-card">
            <h3>35+</h3>
            <p>Volunteers</p>
          </div>

          <div className="stat-card">
            <h3>12+</h3>
            <p>Shelters Registered</p>
          </div>
        </div>

        <small>Demo data · Live updates coming soon</small>
      </section>

      <section className="help-section" id="help">
        <h2>How would you like to help?</h2>

        <div className="help-cards">
          <div className="help-card">
            <h3>
              <LineIcon name="shelter" className="help-card-icon" />
              Need Assistance?
            </h3>
            <p>Find winter supplies and nearby shelter information.</p>
            <button>Request Help</button>
          </div>

          <div className="help-card" id="donate">
            <h3>
              <LineIcon name="donation" className="help-card-icon" />
              Donate Resources
            </h3>
            <p>Share blankets, jackets and other essential supplies.</p>
            <button>Donate Now</button>
          </div>

          <div className="help-card">
            <h3>
              <LineIcon name="volunteer" className="help-card-icon" />
              Volunteer
            </h3>
            <p>Help coordinate and deliver winter essentials.</p>
            <button>Join Us</button>
          </div>
        </div>
      </section>

      <footer>
        <h3 className="brand">
          <LineIcon name="snowflake" className="brand-icon" />
          WinterAid
        </h3>
        <p>Making winter warmer, one helping hand at a time.</p>
        <p>Copyright 2026 WinterAid. Built with care.</p>
      </footer>
    </div>
  )
}


function App() {
  const [page, setPage] = useState('home')
  const [user, setUser] = useState(null)
  const [checkingSession, setCheckingSession] = useState(true)
  const [authError, setAuthError] = useState('')
  const [loggingOut, setLoggingOut] = useState(false)

  // Restore an existing authenticated session.
  useEffect(() => {
    let active = true

    async function restoreSession() {
      try {
        const { data, error } =
          await backend.auth.getSession()

        if (error) {
          throw new Error(error.message)
        }

        if (!data?.session?.user) return

        // Verify that the signed-in user is authorized.
        const { data: inventory, error: accessError } =
          await backend
            .from('inventory')
            .select('resource')
            .limit(1)

        if (accessError) {
          throw new Error(accessError.message)
        }

        if (!inventory?.length) {
          await backend.auth.signOut()
          return
        }

        if (active) {
          setUser(data.session.user)
          setPage('dashboard')
        }

      } catch {
        if (active) {
          setUser(null)
          setAuthError(
            'Unable to verify your session. Please sign in again.'
          )
        }
      } finally {
        if (active) {
          setCheckingSession(false)
        }
      }
    }

    restoreSession()

    return () => {
      active = false
    }
  }, [])

  // Open the protected NGO portal.
  function handleOpenDashboard() {
    setPage(user ? 'dashboard' : 'login')
  }

  // Called after successful login and authorization.
  function handleLogin(authenticatedUser) {
    setUser(authenticatedUser)
    setAuthError('')
    setPage('dashboard')
  }

  // End the authenticated session.
  async function handleLogout() {
    if (loggingOut) return

    setLoggingOut(true)
    setAuthError('')

    try {
      const { error } = await backend.auth.signOut()

      if (error) {
        throw new Error(error.message)
      }

      setUser(null)
      setPage('login')

    } catch {
      setAuthError(
        'Unable to sign out. Please try again.'
      )
    } finally {
      setLoggingOut(false)
    }
  }

  // Session verification loading screen.
  if (checkingSession) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#f8fafc',
          color: '#173b65',
          gap: '14px',
        }}
      >
        <span style={{ fontSize: '42px' }}>❄</span>
        <h2>WinterAid</h2>
        <p role="status">Checking your session...</p>
      </div>
    )
  }

  // Login page.
  if (page === 'login') {
    return <Login onLogin={handleLogin} />
  }

  // Protected dashboard.
  if (page === 'dashboard' && user) {
    return (
      <>
        {authError && (
          <div
            role="alert"
            style={{
              padding: '12px',
              background: '#fef2f2',
              color: '#b91c1c',
              textAlign: 'center',
            }}
          >
            {authError}
          </div>
        )}

        <NGODashboard
          user={user}
          onLogout={handleLogout}
          loggingOut={loggingOut}
          onReturnHome={() => setPage('home')}
        />
      </>
    )
  }

  // Public homepage.
  return (
    <>
      {authError && (
        <div
          role="alert"
          style={{
            padding: '12px',
            background: '#fef2f2',
            color: '#b91c1c',
            textAlign: 'center',
          }}
        >
          {authError}
        </div>
      )}

      <HomePage onOpenDashboard={handleOpenDashboard} />
    </>
  )
}

export default App
