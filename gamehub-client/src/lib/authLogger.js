const isDev = import.meta.env.DEV;

const STYLES = {
  submit: 'color: #a78bfa; font-weight: bold',
  validation: 'color: #fbbf24; font-weight: bold',
  request: 'color: #60a5fa; font-weight: bold',
  response: 'color: #34d399; font-weight: bold',
  state: 'color: #f472b6; font-weight: bold',
  redirect: 'color: #fb923c; font-weight: bold',
  error: 'color: #f87171; font-weight: bold',
  success: 'color: #34d399; font-weight: bold',
};

function log(style, label, ...args) {
  if (!isDev) return;
  console.log(`%c[auth] ${label}`, style, ...args);
}

export const authLogger = {
  submit(method, payload) {
    log(STYLES.submit, `Form submitted (${method})`, {
      ...payload,
      password: payload.password ? '***' : undefined,
      confirmPassword: payload.confirmPassword ? '***' : undefined,
    });
  },

  validation(passed, errors) {
    if (passed) {
      log(STYLES.validation, 'Validation passed');
    } else {
      log(STYLES.validation, 'Validation failed', errors);
    }
  },

  request(method, url, body) {
    log(STYLES.request, `API request: ${method} ${url}`, {
      ...body,
      password: body?.password ? '***' : undefined,
    });
  },

  response(method, url, status, data) {
    log(STYLES.response, `API response: ${method} ${url} → ${status}`, data);
  },

  stateUpdate(key, value) {
    log(STYLES.state, `AuthContext update: ${key}`, value);
  },

  redirect(path) {
    log(STYLES.redirect, `Redirect to ${path}`);
  },

  error(message, error) {
    log(STYLES.error, `Error: ${message}`, error);
  },

  success(message) {
    log(STYLES.success, `Success: ${message}`);
  },
};
