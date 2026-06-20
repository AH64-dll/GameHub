// src/api/favoritesApi.js
import axiosClient from './axiosClient';

/** @returns {Promise<GameDto[]>} */
export async function getFavorites() {
  const { data } = await axiosClient.get('/favorites');
  return data;
}

/**
 * Idempotent — calling twice for the same game is a no-op.
 * Returns 204 on success; throws on 404 (game not found).
 */
export async function addFavorite(gameId) {
  await axiosClient.post(`/favorites/${gameId}`);
}

/**
 * Returns 204 on success; throws on 404 (wasn't favorited).
 */
export async function removeFavorite(gameId) {
  await axiosClient.delete(`/favorites/${gameId}`);
}
