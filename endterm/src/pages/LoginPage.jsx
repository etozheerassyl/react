import { KeyRound, LogIn } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { InlineAlert } from '../components/common/FeedbackStates.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { validateLoginForm } from '../models/schemas.js';

export default function LoginPage() {
  const {
    login,
    loginWithGoogle,
    isAuthenticated,
    actionLoading,
    authError,
    clearAuthError,
    isFirebaseConfigured,
  } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTarget = location.state?.from?.pathname || '/profile';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    clearAuthError();
  }, [clearAuthError]);

  useEffect(() => {
    if (isAuthenticated) {
      navigate(redirectTarget, { replace: true });
    }
  }, [isAuthenticated, navigate, redirectTarget]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const check = validateLoginForm({ email, password });
    if (!check.isValid) {
      setFieldErrors(check.errors);
      return;
    }
    setFieldErrors({});
    try {
      await login({ email, password });
      navigate(redirectTarget, { replace: true });
    } catch {
      // Handled via authError state in AuthContext
    }
  };

  const handleGoogleSignIn = async () => {
    try {
      await loginWithGoogle();
      navigate(redirectTarget, { replace: true });
    } catch {
      // Handled via authError state in AuthContext
    }
  };

  return (
    <div className="auth-card">
      <div style={{ marginBottom: '1.25rem' }}>
        <span className="eyebrow">
          <KeyRound size={13} /> Firebase Authentication
        </span>
        <h1 style={{ margin: '0 0 0.3rem', fontSize: '1.55rem' }}>Operator Sign In</h1>
        <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
          Authenticate to access your protected profile, personal robot notes, and synced watchlist.
        </p>
      </div>

      {location.state?.from && (
        <InlineAlert
          tone="info"
          message={`Please sign in to access protected route ${location.state.from.pathname}.`}
        />
      )}

      {!isFirebaseConfigured && (
        <InlineAlert
          tone="error"
          message="Firebase environment keys are missing. Copy .env.example to .env.local and add your VITE_FIREBASE_* values."
        />
      )}

      {authError && <InlineAlert tone="error" message={authError} onDismiss={clearAuthError} />}

      <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '0.95rem' }} noValidate>
        <div className="field-group">
          <label className="field-label" htmlFor="login-email">Email Address</label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            className="input"
            placeholder="operator@astraops.io"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          {fieldErrors.email && <span className="field-error">{fieldErrors.email}</span>}
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="login-password">Password</label>
          <input
            id="login-password"
            type="password"
            autoComplete="current-password"
            className="input"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {fieldErrors.password && <span className="field-error">{fieldErrors.password}</span>}
        </div>

        <button type="submit" className="btn btn-primary" disabled={actionLoading}>
          <LogIn size={16} />
          {actionLoading ? 'Signing In...' : 'Sign In with Email'}
        </button>
      </form>

      <div style={{ margin: '1rem 0', textAlign: 'center', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
        — OR —
      </div>

      <button
        type="button"
        className="btn btn-secondary"
        style={{ width: '100%' }}
        disabled={actionLoading}
        onClick={handleGoogleSignIn}
      >
        Continue with Google Account
      </button>

      <p style={{ margin: '1.25rem 0 0', textAlign: 'center', fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
        Need an operator account?{' '}
        <Link to="/signup" style={{ color: '#34d399', fontWeight: 600 }}>
          Create Account
        </Link>
      </p>
    </div>
  );
}
