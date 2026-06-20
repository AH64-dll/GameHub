import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useFavorites } from '../context/FavoritesContext';
import './FavoriteButton.css';

/**
 * Heart toggle button using global context for instantaneous sync.
 */
export default function FavoriteButton({
  gameId,
  showLabel = false,
}) {
  const { isAuthenticated } = useAuth();
  const { favoriteIds, toggleFavorite } = useFavorites();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const isFav = favoriteIds.has(gameId);

  const handleClick = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    if (loading) return;

    setLoading(true);
    try {
      await toggleFavorite(gameId);
    } finally {
      setLoading(false);
    }
  };

  const classes = [
    'fav-btn',
    isFav    ? 'fav-btn--active'  : '',
    loading  ? 'fav-btn--loading' : '',
  ].filter(Boolean).join(' ');

  return (
    <button
      className={classes}
      onClick={handleClick}
      aria-label={isFav ? 'Remove from favorites' : 'Add to favorites'}
      aria-pressed={isFav}
    >
      {isFav ? '♥' : '♡'}
      {showLabel && (
        <span className="fav-btn__label">
          {isFav ? 'Saved' : 'Save'}
        </span>
      )}
    </button>
  );
}
