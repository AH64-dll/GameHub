import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { login as loginApi } from '../api/authApi';
import { useAuth } from '../context/AuthContext';
import { normalizeLoginError } from '../api/authErrors';
import { authLogger } from '../lib/authLogger';
import GoogleSignInButton from '../components/GoogleSignInButton';
import './AuthPages.css';

function validateEmailOrUsername(value) {
  if (!value || !value.trim()) return 'Please enter your username or email.';
  return '';
}

function validatePassword(value) {
  if (!value) return 'Please enter your password.';
  return '';
}

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  const emailRef = useRef(null);
  const passwordRef = useRef(null);

  useEffect(() => {
    if (fieldErrors.email && emailRef.current) emailRef.current.focus();
  }, [fieldErrors]);

  const handleBlur = (e) => {
    const { name, value } = e.target;
    let error = '';
    if (name === 'email') error = validateEmailOrUsername(value);
    if (name === 'password') error = validatePassword(value);

    setFieldErrors(prev => {
      const next = { ...prev };
      if (error) next[name] = error;
      else delete next[name];
      return next;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    setSuccessMessage('');

    const errors = {};
    const emailError = validateEmailOrUsername(email);
    const passwordError = validatePassword(password);
    if (emailError) errors.email = emailError;
    if (passwordError) errors.password = passwordError;
    setFieldErrors(errors);

    authLogger.submit('login', { email, password });
    authLogger.validation(Object.keys(errors).length === 0, errors);

    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    authLogger.request('POST', '/auth/login', { email, password: '***' });

    try {
      const data = await loginApi({ email, password });
      authLogger.response('POST', '/auth/login', 200, data);
      authLogger.success(`Welcome back, ${data.username}`);

      setSuccessMessage(`Welcome back, ${data.username}!`);

      await new Promise(r => setTimeout(r, 600));

      authLogger.stateUpdate('login', { username: data.username });
      login(data);

      const destination = location.state?.from?.pathname || '/';
      authLogger.redirect(destination);
      navigate(destination, { replace: true });
    } catch (err) {
      const message = normalizeLoginError(err);
      setSubmitError(message);
      authLogger.error(message, err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="auth-page">
      <div className="auth-card">
        <h1 className="auth-heading">Welcome back</h1>
        <p className="auth-subheading">Your games are waiting.</p>

        {successMessage && (
          <p className="auth-success" role="status">{successMessage}</p>
        )}

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          {submitError && <p className="auth-error" role="alert">{submitError}</p>}

          <div className={`form-field${fieldErrors.email ? ' field-invalid' : ''}`}>
            <label htmlFor="email">Email or Username</label>
            <input
              ref={emailRef}
              id="email"
              name="email"
              type="text"
              autoComplete="username"
              required
              value={email}
              onChange={(e) => { setEmail(e.target.value); if (fieldErrors.email) setFieldErrors(prev => { const n = { ...prev }; delete n.email; return n; }); }}
              onBlur={handleBlur}
              disabled={submitting}
              aria-invalid={!!fieldErrors.email}
              aria-describedby={fieldErrors.email ? 'email-error' : undefined}
            />
            {fieldErrors.email && (
              <span className="field-error-message" role="alert" id="email-error">
                {fieldErrors.email}
              </span>
            )}
          </div>

          <div className={`form-field${fieldErrors.password ? ' field-invalid' : ''}`}>
            <label htmlFor="password">Password</label>
            <input
              ref={passwordRef}
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => { setPassword(e.target.value); if (fieldErrors.password) setFieldErrors(prev => { const n = { ...prev }; delete n.password; return n; }); }}
              onBlur={handleBlur}
              disabled={submitting}
              aria-invalid={!!fieldErrors.password}
              aria-describedby={fieldErrors.password ? 'password-error' : undefined}
            />
            {fieldErrors.password && (
              <span className="field-error-message" role="alert" id="password-error">
                {fieldErrors.password}
              </span>
            )}
          </div>

          <button
            type="submit"
            className="auth-submit"
            disabled={submitting}
            aria-busy={submitting}
          >
            {submitting ? (
              <span className="btn-loading">
                <span className="spinner" aria-hidden="true" />
                Signing in…
              </span>
            ) : (
              'Sign in'
            )}
          </button>
        </form>

        <div className="auth-divider"><span>or</span></div>

        <GoogleSignInButton setError={setSubmitError} setSubmitting={setSubmitting} />

        <p className="auth-switch">
          New to GameHub? <Link to="/register">Create an account</Link>
        </p>
      </div>
    </main>
  );
}
