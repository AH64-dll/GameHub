import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useAuth } from './AuthContext';
import { addFavorite, removeFavorite, getFavorites } from '../api/favoritesApi';

const FavoritesContext = createContext(null);

export function FavoritesProvider({ children }) {
  const { isAuthenticated, user } = useAuth();
  const [favoriteIds, setFavoriteIds] = useState(new Set());
  const [loading, setLoading] = useState(false);

  // Fetch all favorites when user logs in
  useEffect(() => {
    let cancelled = false;
    if (isAuthenticated) {
      setLoading(true);
      getFavorites()
        .then((games) => {
          if (!cancelled) {
            setFavoriteIds(new Set(games.map(g => g.id)));
          }
        })
        .catch(console.error)
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    } else {
      setFavoriteIds(new Set());
    }
    return () => { cancelled = true; };
  }, [isAuthenticated]);

  const toggleFavorite = useCallback(async (gameId) => {
    if (!isAuthenticated) return false;

    const isFav = favoriteIds.has(gameId);
    const next = !isFav;

    // Optimistic update
    setFavoriteIds(prev => {
      const nextSet = new Set(prev);
      if (next) nextSet.add(gameId);
      else nextSet.delete(gameId);
      return nextSet;
    });

    try {
      if (next) await addFavorite(gameId);
      else await removeFavorite(gameId);
      return next;
    } catch (err) {
      // Revert on error
      setFavoriteIds(prev => {
        const nextSet = new Set(prev);
        if (isFav) nextSet.add(gameId);
        else nextSet.delete(gameId);
        return nextSet;
      });
      throw err;
    }
  }, [isAuthenticated, favoriteIds]);

  return (
    <FavoritesContext.Provider value={{
      favoriteIds,
      toggleFavorite,
      loading
    }}>
      {children}
    </FavoritesContext.Provider>
  );
}

export function useFavorites() {
  const context = useContext(FavoritesContext);
  if (!context) {
    throw new Error('useFavorites must be used within a FavoritesProvider');
  }
  return context;
}
