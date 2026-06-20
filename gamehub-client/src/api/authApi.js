// src/api/authApi.js
import axiosClient from './axiosClient';

/**
 * Registers a new account.
 * @param {{ username: string, email: string, password: string }} credentials
 * @returns {Promise<{ token: string, userId: number, username: string, email: string }>}
 * @throws Axios error — caller checks .response.status for 409 (conflict) / 400 (validation)
 */
export async function register({ username, email, password }) {
  const { data } = await axiosClient.post('/auth/register', { username, email, password });
  return data;
}

/**
 * Authenticates an existing account.
 * @param {{ email: string, password: string }} credentials
 * @returns {Promise<{ token: string, userId: number, username: string, email: string }>}
 * @throws Axios error — caller checks .response.status for 401 (invalid credentials)
 */
export async function login({ email, password }) {
  const { data } = await axiosClient.post('/auth/login', { email, password });
  return data;
}

/**
 * Authenticates via Google Sign-In.
 * @param {{ credential: string }} payload - the Google ID token
 * @returns {Promise<{ token: string, userId: number, username: string, email: string, profilePictureUrl: string | null }>}
 */
export async function googleLogin({ credential }) {
  const { data } = await axiosClient.post('/auth/google', { credential });
  return data;
}
