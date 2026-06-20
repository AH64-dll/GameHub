// src/api/gamesApi.js
import axiosClient from './axiosClient';

/**
 * Paginated game list with optional search and genre filter.
 * @returns {Promise<{ items, totalCount, page, pageSize, totalPages, hasNextPage, hasPreviousPage }>}
 */
export async function getGames({ search, genreId, page = 1, pageSize = 12 } = {}) {
  const params = { page, pageSize };
  if (search)  params.search  = search;
  if (genreId) params.genreId = genreId;
  const { data } = await axiosClient.get('/games', { params });
  return data;
}

/**
 * Full game detail including IsFavorite (if authenticated) and FavoritesCount.
 * @returns {Promise<GameDetailsDto>}
 */
export async function getGameById(id) {
  const { data } = await axiosClient.get(`/games/${id}`);
  return data;
}

/**
 * All genres, alphabetically sorted, for the filter dropdown.
 * @returns {Promise<{ id: number, name: string }[]>}
 */
export async function getGenres() {
  const { data } = await axiosClient.get('/games/genres');
  return data;
}
