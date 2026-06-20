// src/api/recommendationsApi.js
import axiosClient from './axiosClient';

/**
 * Genre-weighted recommendations for the current user.
 * Falls back to top-rated games when the user has no favorites yet.
 * Requires authentication — axiosClient will attach the Bearer token automatically.
 * @param {number} limit  1–50, default 10
 * @returns {Promise<GameDto[]>}
 */
export async function getRecommendations(limit = 10) {
  const { data } = await axiosClient.get('/recommendations', { params: { limit } });
  return data;
}
