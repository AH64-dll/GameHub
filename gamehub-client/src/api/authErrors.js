const ERROR_MESSAGES = {
  // Backend validation errors (400)
  'Username must be at least 3 characters.': 'Username must be at least 3 characters.',
  'Username must be 30 characters or fewer.': 'Username must be at most 30 characters.',
  'Username may only contain letters, numbers, and underscores.': 'Username may only contain letters, numbers, and underscores.',
  'Please provide a valid email address.': 'Please enter a valid email address.',
  'Password must be at least 8 characters.': 'Password must be at least 8 characters.',

  // Backend conflict errors (409)
  'Username is already taken.': 'This username is already taken.',
  'Email is already registered.': 'An account with this email already exists.',

  // Backend auth errors (401)
  'Invalid email or password.': 'Incorrect username or password.',
};

const HTTP_ERROR_MAP = {
  400: 'Please check your details and try again.',
  401: 'Incorrect username or password.',
  403: 'You do not have permission to perform this action.',
  404: 'The requested resource was not found.',
  409: 'This account already exists.',
  500: 'Authentication service is temporarily unavailable.',
  502: 'Authentication service is temporarily unavailable.',
  503: 'Authentication service is temporarily unavailable.',
};

const NETWORK_ERROR_MESSAGE = 'Unable to reach the server. Please check your connection.';

const UNEXPECTED_ERROR_MESSAGE = 'Something went wrong. Please try again.';

export function normalizeAuthError(error) {
  if (!error) return UNEXPECTED_ERROR_MESSAGE;

  if (error.isAxiosError) {
    if (!error.response) {
      if (error.code === 'ERR_NETWORK' || error.code === 'ECONNABORTED') {
        return NETWORK_ERROR_MESSAGE;
      }
      return NETWORK_ERROR_MESSAGE;
    }

    const { status, data } = error.response;
    const backendMessage = data?.message || '';

    if (backendMessage && ERROR_MESSAGES[backendMessage]) {
      return ERROR_MESSAGES[backendMessage];
    }

    if (HTTP_ERROR_MAP[status]) {
      return HTTP_ERROR_MAP[status];
    }

    if (status >= 500) {
      return 'Authentication service is temporarily unavailable.';
    }

    return backendMessage || UNEXPECTED_ERROR_MESSAGE;
  }

  if (error instanceof TypeError || error instanceof SyntaxError) {
    return NETWORK_ERROR_MESSAGE;
  }

  return error.message || UNEXPECTED_ERROR_MESSAGE;
}

export function normalizeRegisterError(error) {
  if (!error) return UNEXPECTED_ERROR_MESSAGE;

  if (error.isAxiosError) {
    if (!error.response) {
      return NETWORK_ERROR_MESSAGE;
    }

    const { status, data } = error.response;
    const backendMessage = data?.message || '';

    if (status === 400) {
      return backendMessage || 'Please check your details and try again.';
    }

    if (status === 409) {
      if (backendMessage?.toLowerCase().includes('username')) {
        return 'This username is already taken.';
      }
      if (backendMessage?.toLowerCase().includes('email')) {
        return 'An account with this email already exists.';
      }
      return 'An account with these details already exists.';
    }

    if (status >= 500) {
      return 'Registration service is temporarily unavailable.';
    }

    return backendMessage || UNEXPECTED_ERROR_MESSAGE;
  }

  return UNEXPECTED_ERROR_MESSAGE;
}

export function normalizeLoginError(error) {
  if (!error) return UNEXPECTED_ERROR_MESSAGE;

  if (error.isAxiosError) {
    if (!error.response) {
      return NETWORK_ERROR_MESSAGE;
    }

    const { status } = error.response;

    if (status === 401) {
      return 'Incorrect username or password.';
    }

    if (status >= 500) {
      return 'Authentication service is temporarily unavailable.';
    }

    return 'Unable to sign in. Please try again.';
  }

  return UNEXPECTED_ERROR_MESSAGE;
}
