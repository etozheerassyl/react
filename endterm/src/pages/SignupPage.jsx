import { CheckCircle2, Circle, ShieldPlus, UserPlus } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { InlineAlert } from '../components/common/FeedbackStates.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { evaluatePasswordComplexity, validateSignupForm } from '../models/schemas.js';

export default function SignupPage() {
  const {
    signup,
    loginWithGoogle,
    isAuthenticated,
    actionLoading,
    authError,
    clearAuthError,
  } = useAuth();
  const navigate = useNavigate();

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    clearAuthError();
  }, [clearAuthError]);

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/profile', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const complexity = useMemo(() => evaluatePasswordComplexity(password), [password]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validation = validateSignupForm({
      displayName,
      email,
      password,
      confirmPassword,
    });

    if (!validation.isValid) {
      setFieldErrors(validation.errors);
      return;
    }

    setFieldErrors({});
    try {
      await signup({ displayName, email, password, confirmPassword });
      navigate('/profile', { replace: true });
    } catch {
      // Surfaced via authError
    }
  };

  return (
    <div className="auth-card">
      <div style={{ marginBottom: '1.25rem' }}>
        <span className="eyebrow">
          <ShieldPlus size={13} /> New Flight Director Credentials
        </span>
        <h1 style={{ margin: '0 0 0.3rem', fontSize: '1.55rem' }}>Operator Registration</h1>
        <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
          Register an authenticated profile for persistent robotic watchlists, notes, and mission dispatch logs.
        </p>
      </div>

      {authError && <InlineAlert tone="error" message={authError} onDismiss={clearAuthError} />}

      <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '0.9rem' }} noValidate>
        <div className="field-group">
          <label className="field-label" htmlFor="signup-name">Operator Callsign / Name *</label>
          <input
            id="signup-name"
            type="text"
            autoComplete="name"
            className="input"
            placeholder="Commander Yerassyl"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
          />
          {fieldErrors.displayName && <span className="field-error">{fieldErrors.displayName}</span>}
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="signup-email">Email Address *</label>
          <input
            id="signup-email"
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
          <label className="field-label" htmlFor="signup-password">Password *</label>
          <input
            id="signup-password"
            type="password"
            autoComplete="new-password"
            className="input"
            placeholder="At least 8 chars, 1 number, 1 special char"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {fieldErrors.password && <span className="field-error">{fieldErrors.password}</span>}

          <ul className="pw-rules-list" aria-label="Password complexity requirements">
            <li className={`pw-rule ${complexity.minLength ? 'met' : ''}`}>
              {complexity.minLength ? <CheckCircle2 size={14} /> : <Circle size={14} />}
              Minimum 8 characters ({password.length}/8)
            </li>
            <li className={`pw-rule ${complexity.hasNumber ? 'met' : ''}`}>
              {complexity.hasNumber ? <CheckCircle2 size={14} /> : <Circle size={14} />}
              Contains at least 1 number (0–9)
            </li>
            <li className={`pw-rule ${complexity.hasSpecial ? 'met' : ''}`}>
              {complexity.hasSpecial ? <CheckCircle2 size={14} /> : <Circle size={14} />}
              Contains at least 1 special character (!@#$%^&amp;*)
            </li>
          </ul>
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="signup-confirm">Confirm Password *</label>
          <input
            id="signup-confirm"
            type="password"
            autoComplete="new-password"
            className="input"
            placeholder="Re-enter password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
          {fieldErrors.confirmPassword && (
            <span className="field-error">{fieldErrors.confirmPassword}</span>
          )}
        </div>

        <button type="submit" className="btn btn-primary" disabled={actionLoading}>
          <UserPlus size={16} />
          {actionLoading ? 'Creating Account...' : 'Register Operator Account'}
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
        onClick={async () => {
          try {
            await loginWithGoogle();
            navigate('/profile', { replace: true });
          } catch {
            // Handled via authError
          }
        }}
      >
        Sign Up with Google
      </button>

      <p style={{ margin: '1.25rem 0 0', textAlign: 'center', fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
        Already registered?{' '}
        <Link to="/login" style={{ color: '#34d399', fontWeight: 600 }}>
          Sign In
        </Link>
      </p>
    </div>
  );
}
