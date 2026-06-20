// src/pages/GameDetailsPage.jsx
import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getGameById } from '../api/gamesApi';
import { useFavorites } from '../context/FavoritesContext';
import FavoriteButton from '../components/FavoriteButton';
import SteamButton from '../components/SteamButton';
import Spinner from '../components/Spinner';
import './GameDetailsPage.css';

function renderStars(rating) {
  const full = Math.floor(rating);
  const half = rating - full >= 0.5;
  const stars = [];
  for (let i = 0; i < 5; i++) {
    if (i < full) stars.push(<span key={i} className="game-details-star">★</span>);
    else if (i === full && half) stars.push(<span key={i} className="game-details-star">★</span>);
    else stars.push(<span key={i} className="game-details-star-empty">★</span>);
  }
  return stars;
}

export default function GameDetailsPage() {
  const { id } = useParams();

  const [game,     setGame]     = useState(null);
  const [loading,  setLoading]  = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error,    setError]    = useState('');

  const { favoriteIds } = useFavorites();
  const [imgError,   setImgError]   = useState(false);

  const favCount = game ? Math.max(0, game.favoritesCount + (favoriteIds.has(game.id) && !game.isFavorite ? 1 : (!favoriteIds.has(game.id) && game.isFavorite ? -1 : 0))) : 0;

  useEffect(() => {
    let cancelled = false;

    setLoading(true);
    setNotFound(false);
    setError('');
    setGame(null);

    getGameById(id)
      .then(data => {
        if (cancelled) return;
        setGame(data);
      })
      .catch(err => {
        if (cancelled) return;
        if (err.response?.status === 404) {
          setNotFound(true);
        } else {
          setError('Failed to load game details.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => { cancelled = true; };
  }, [id]);



  // ── Early returns for non-loaded states ─────────────────────────── //

  if (loading) {
    return (
      <div className="details-page">
        <div className="details-container">
          <Spinner />
        </div>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="details-page">
        <div className="details-container">
          <Link to="/" className="details-back">← Back to games</Link>
          <p className="details-state details-state--error">Game not found.</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="details-page">
        <div className="details-container">
          <Link to="/" className="details-back">← Back to games</Link>
          <p className="details-state details-state--error">{error}</p>
        </div>
      </div>
    );
  }

  if (!game) return null;

  const releaseYear = game.releaseDate
    ? new Date(game.releaseDate).getFullYear()
    : null;

  return (
    <div className="game-details-page">
      {/* Backdrop hero */}
      <div className="game-details-backdrop">
        {game.image ? (
          <img className="game-details-backdrop-img" src={game.image} alt="" aria-hidden="true" />
        ) : (
          <div className="game-details-backdrop-fallback" />
        )}
        <div className="game-details-backdrop-overlay" />
      </div>
      <div className="game-details-container">
        <Link to="/" className="details-back">← Back to games</Link>

        {/* Hero — cover image + info panel */}
        <div className="details-hero">
          <div className="details-cover">
            {game.coverImageUrl && !imgError ? (
              <img src={game.coverImageUrl} alt={game.title} onError={() => setImgError(true)} />
            ) : (
              <div className="details-cover-placeholder" aria-hidden="true">
                {game.title.charAt(0).toUpperCase()}
              </div>
            )}
          </div>

          <div className="details-info">
            {/* Genre tags */}
            {game.genres?.length > 0 && (
              <div className="details-genres">
                {game.genres.map(g => (
                  <span key={g} className="genre-tag">{g}</span>
                ))}
              </div>
            )}

            <h1 className="details-title">{game.title}</h1>

            {/* Star rating */}
            {game.averageRating > 0 && (
              <div className="game-details-rating-row">
                {renderStars(game.averageRating || 0)}
                <span>{game.averageRating?.toFixed(1) || 'N/A'}</span>
              </div>
            )}

            {/* Metadata grid */}
            <dl className="details-meta">
              {game.developer && (
                <><dt>Developer</dt><dd>{game.developer}</dd></>
              )}
              {game.publisher && (
                <><dt>Publisher</dt><dd>{game.publisher}</dd></>
              )}
              {game.platform && (
                <><dt>Platform</dt><dd>{game.platform}</dd></>
              )}
              {Number.isFinite(releaseYear) && (
                <><dt>Released</dt><dd>{releaseYear}</dd></>
              )}
            </dl>

            {/* Favorite toggle + count */}
            <div className="details-actions">
              <FavoriteButton gameId={game.id} showLabel />
              <span className="details-fav-count">
                {favCount} {favCount === 1 ? 'person' : 'people'} favorited this
              </span>
            </div>

            {/* Link to the feed filtered by this game — page built in Phase 11 */}
            <Link
              to={`/feed?gameId=${game.id}`}
              className="details-discuss-link"
            >
              Discuss this game →
            </Link>

            {game.steamUrl && (
              <div className="details-steam-wrapper">
                <SteamButton url={game.steamUrl} />
              </div>
            )}
          </div>
        </div>

        {/* Description */}
        {game.description && (
          <div className="details-description">
            <h2>About</h2>
            <p>{game.description}</p>
          </div>
        )}
      </div>
    </div>
  );
}
