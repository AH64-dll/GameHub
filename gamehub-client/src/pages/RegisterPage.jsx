import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { register as registerApi } from '../api/authApi';
import { useAuth } from '../context/AuthContext';
import { normalizeRegisterError } from '../api/authErrors';
import { authLogger } from '../lib/authLogger';
import GoogleSignInButton from '../components/GoogleSignInButton';
import './AuthPages.css';

const VALIDATION = {
  username: {
    required: true,
    minLength: 3,
    maxLength: 30,
    pattern: /^[a-zA-Z0-9_]+$/,
    patternMessage: 'Username may only contain letters, numbers, and underscores.',
  },
  email: {
    required: true,
    pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  },
  password: {
    required: true,
    minLength: 8,
  },
};

function validateField(name, value, formValues = {}) {
  if (name === 'username') {
    if (!value || !value.trim()) return 'Username is required.';
    if (value.trim().length < VALIDATION.username.minLength) return `Username must be at least ${VALIDATION.username.minLength} characters.`;
    if (value.length > VALIDATION.username.maxLength) return `Username must be at most ${VALIDATION.username.maxLength} characters.`;
    if (!VALIDATION.username.pattern.test(value)) return VALIDATION.username.patternMessage;
    return '';
  }

  if (name === 'email') {
    if (!value || !value.trim()) return 'Email is required.';
    if (!VALIDATION.email.pattern.test(value)) return 'Please enter a valid email address.';
    return '';
  }

  if (name === 'password') {
    if (!value) return 'Password is required.';
    if (value.length < VALIDATION.password.minLength) return `Password must be at least ${VALIDATION.password.minLength} characters.`;
    return '';
  }

  if (name === 'confirmPassword') {
    if (!value) return 'Please confirm your password.';
    if (value !== formValues.password) return 'Passwords do not match.';
    return '';
  }

  return '';
}

function validateAll({ username, email, password, confirmPassword }) {
  const errors = {};
  const fields = ['username', 'email', 'password', 'confirmPassword'];
  let isValid = true;

  for (const field of fields) {
    const error = validateField(field, { username, email, password, confirmPassword }[field], { password });
    if (error) {
      errors[field] = error;
      isValid = false;
    }
  }

  return { errors, isValid };
}

export default function RegisterPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();

  const [formValues, setFormValues] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  const usernameRef = useRef(null);
  const emailRef = useRef(null);
  const passwordRef = useRef(null);
  const confirmPasswordRef = useRef(null);

  const fieldRefs = {
    username: usernameRef,
    email: emailRef,
    password: passwordRef,
    confirmPassword: confirmPasswordRef,
  };

  const firstInvalidRef = useRef(null);

  useEffect(() => {
    if (firstInvalidRef.current) {
      firstInvalidRef.current.focus();
      firstInvalidRef.current = null;
    }
  }, [fieldErrors]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormValues(prev => ({ ...prev, [name]: value }));

    if (fieldErrors[name]) {
      const error = validateField(name, value, { ...formValues, [name]: value });
      setFieldErrors(prev => {
        const next = { ...prev };
        if (error) next[name] = error;
        else delete next[name];
        return next;
      });
    }

    if (name === 'password' && formValues.confirmPassword && fieldErrors.confirmPassword) {
      const confirmError = validateField('confirmPassword', formValues.confirmPassword, { ...formValues, password: value });
      setFieldErrors(prev => {
        const next = { ...prev };
        if (confirmError) next.confirmPassword = confirmError;
        else delete next.confirmPassword;
        return next;
      });
    }
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    const error = validateField(name, value, formValues);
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

    const { errors, isValid } = validateAll(formValues);
    setFieldErrors(errors);

    authLogger.submit('register', formValues);
    authLogger.validation(isValid, errors);

    if (!isValid) {
      const firstErrorField = Object.keys(errors)[0];
      firstInvalidRef.current = fieldRefs[firstErrorField]?.current || null;
      return;
    }

    setSubmitting(true);
    authLogger.request('POST', '/auth/register', { username: formValues.username, email: formValues.email, password: '***' });

    try {
      const data = await registerApi({
        username: formValues.username,
        email: formValues.email,
        password: formValues.password,
      });

      authLogger.response('POST', '/auth/register', 201, data);
      authLogger.success('Account created successfully');

      setSuccessMessage('Account created successfully!');

      await new Promise(r => setTimeout(r, 800));

      authLogger.stateUpdate('login', { username: data.username });
      login(data);

      const destination = location.state?.from?.pathname || '/';
      authLogger.redirect(destination);
      navigate(destination, { replace: true });
    } catch (err) {
      const message = normalizeRegisterError(err);
      setSubmitError(message);
      authLogger.error(message, err);
    } finally {
      setSubmitting(false);
    }
  };

  const fieldError = (name) => fieldErrors[name] ? (
    <span className="field-error-message" role="alert" id={`${name}-error`}>
      {fieldErrors[name]}
    </span>
  ) : null;

  return (
    <main className="auth-page">
      <div className="auth-card">
        <h1 className="auth-heading">Join the community</h1>
        <p className="auth-subheading">Track, discuss, discover.</p>

        {successMessage && (
          <p className="auth-success" role="status">{successMessage}</p>
        )}

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          {submitError && <p className="auth-error" role="alert">{submitError}</p>}

          <div className={`form-field${fieldErrors.username ? ' field-invalid' : ''}`}>
            <label htmlFor="username">Username</label>
            <input
              ref={usernameRef}
              id="username"
              name="username"
              type="text"
              autoComplete="username"
              required
              value={formValues.username}
              onChange={handleChange}
              onBlur={handleBlur}
              disabled={submitting}
              aria-invalid={!!fieldErrors.username}
              aria-describedby={fieldErrors.username ? 'username-error' : undefined}
            />
            {fieldError('username')}
          </div>

          <div className={`form-field${fieldErrors.email ? ' field-invalid' : ''}`}>
            <label htmlFor="email">Email</label>
            <input
              ref={emailRef}
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={formValues.email}
              onChange={handleChange}
              onBlur={handleBlur}
              disabled={submitting}
              aria-invalid={!!fieldErrors.email}
              aria-describedby={fieldErrors.email ? 'email-error' : undefined}
            />
            {fieldError('email')}
          </div>

          <div className={`form-field${fieldErrors.password ? ' field-invalid' : ''}`}>
            <label htmlFor="password">Password</label>
            <input
              ref={passwordRef}
              id="password"
              name="password"
              type="password"
              autoComplete="new-password"
              required
              value={formValues.password}
              onChange={handleChange}
              onBlur={handleBlur}
              disabled={submitting}
              aria-invalid={!!fieldErrors.password}
              aria-describedby={fieldErrors.password ? 'password-error' : undefined}
            />
            {fieldError('password')}
          </div>

          <div className={`form-field${fieldErrors.confirmPassword ? ' field-invalid' : ''}`}>
            <label htmlFor="confirm-password">Confirm password</label>
            <input
              ref={confirmPasswordRef}
              id="confirm-password"
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              required
              value={formValues.confirmPassword}
              onChange={handleChange}
              onBlur={handleBlur}
              disabled={submitting}
              aria-invalid={!!fieldErrors.confirmPassword}
              aria-describedby={fieldErrors.confirmPassword ? 'confirm-password-error' : undefined}
            />
            {fieldError('confirmPassword')}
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
                Creating account…
              </span>
            ) : (
              'Create account'
            )}
          </button>
        </form>

        <div className="auth-divider"><span>or</span></div>

        <GoogleSignInButton setError={setSubmitError} setSubmitting={setSubmitting} />

        <p className="auth-switch">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </main>
  );
}
