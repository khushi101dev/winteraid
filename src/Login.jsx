
import { useState } from 'react';
import { backend } from './lib/amplify';
import './Login.css';

export default function Login({ onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();

    if (loading) return;

    setError('');

    if (!email.trim() || !password) {
      setError('Please enter your email and password.');
      return;
    }

    setLoading(true);

    try {
      const result = await backend.auth.signIn.email({
        email: email.trim(),
        password,
      });

      if (result.error) {
        setError(
          result.error.message || 'Unable to sign in.'
        );
        return;
      }

      if (result.data?.twoFactorRedirect) {
        setError(
          'Two-factor authentication is required for this account.'
        );
        return;
      }

      const { data, error: sessionError } =
        await backend.auth.getSession();

      if (sessionError || !data?.session) {
        setError('Unable to establish a login session.');
        return;
      }

      // Verify access to the seeded inventory.
      // Unauthorized users cannot see these records.

      const { data: inventory, error: accessError } =
        await backend
          .from('inventory')
          .select('resource')
          .limit(1);

      if (accessError || !inventory?.length) {
        await backend.auth.signOut();

        setError(
          'Access denied or unavailable. Please contact your administrator.'
        );
        return;
      }

      setPassword('');
      await onLogin(data.session.user);

    } catch {
      setError(
        'Unable to connect to WinterAid. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="wa-login-page">

      <section className="wa-login-brand">

        <div className="wa-brand-logo">
          <span className="wa-snowflake">❄</span>
          <span>WinterAid</span>
        </div>

        <div className="wa-brand-content">
          <span className="wa-brand-tag">
            WINTER RELIEF MANAGEMENT
          </span>

          <h1>
            Bringing warmth to those who need it most.
          </h1>

          <p>
            Connecting donations, resources and shelters
            to deliver timely winter assistance.
          </p>

          <div className="wa-brand-features">
            <span>✓ Manage winter donations</span>
            <span>✓ Track essential inventory</span>
            <span>✓ Coordinate shelter deliveries</span>
          </div>
        </div>

        <div className="wa-brand-footer">
          Powered by AWS Amplify
        </div>

      </section>

      <section className="wa-login-panel">

        <div className="wa-login-card">

          <span className="wa-portal-label">
            NGO STAFF PORTAL
          </span>

          <h2>Welcome back</h2>

          <p className="wa-login-subtitle">
            Sign in to manage your winter relief operations.
          </p>

          <form onSubmit={handleSubmit}>

            <div className="wa-form-group">
              <label htmlFor="wa-email">
                Email address
              </label>

              <input
                id="wa-email"
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(event) =>
                  setEmail(event.target.value)
                }
                autoComplete="username"
                required
                disabled={loading}
              />
            </div>

            <div className="wa-form-group">
              <label htmlFor="wa-password">
                Password
              </label>

              <div className="wa-password-wrapper">

                <input
                  id="wa-password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(event) =>
                    setPassword(event.target.value)
                  }
                  autoComplete="current-password"
                  required
                  disabled={loading}
                />

                <button
                  type="button"
                  className="wa-password-toggle"
                  onClick={() =>
                    setShowPassword(!showPassword)
                  }
                  aria-label={
                    showPassword
                      ? 'Hide password'
                      : 'Show password'
                  }
                  disabled={loading}
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>

              </div>
            </div>

            {error && (
              <div
                className="wa-login-error"
                role="alert"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              className="wa-signin-button"
              disabled={loading}
            >
              {loading ? 'Signing in...' : 'Sign in →'}
            </button>

          </form>

          <div className="wa-login-security">
            <span>🔒</span>
            Authorized NGO staff only
          </div>

          <p className="wa-login-help">
            Need access? Contact your NGO administrator.
          </p>

        </div>

        <footer className="wa-login-footer">
          © 2026 WinterAid · Together, we bring warmth.
        </footer>

      </section>

    </main>
  );
}
