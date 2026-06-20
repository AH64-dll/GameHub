// src/components/GameCard.jsx
import { useState } from 'react';
import { Link } from 'react-router-dom';
import FavoriteButton from './FavoriteButton';
import SteamButton from './SteamButton';
import './GameCard.css';

export default function GameCard({ game }) {
  if (!game) return null;
  const [imgError, setImgError] = useState(false);
  const {
    id,
    title,
    coverImageUrl,
    averageRating,
    genres = [],
    platform,
    steamUrl,
  } = game;

  const showImage = coverImageUrl && !imgError;

  return (
    <article className="game-card">
      <Link to={`/games/${id}`} className="game-card-link">
        <div className="game-card-image">
          {showImage ? (
            <img src={coverImageUrl} alt={title} loading="lazy" onError={() => setImgError(true)} />
          ) : (
            <div className="game-card-image-fallback">🎮</div>
          )}

          {averageRating > 0 && (
            <span className="game-card-rating" aria-label={`Rating: ${averageRating}`}>
              ★ {Number(averageRating).toFixed(1)}
            </span>
          )}
        </div>

        <div className="game-card-body">
          <h3 className="game-card-title">{title}</h3>
          {genres.length > 0 && (
            <div className="game-card-genres">
              {genres.slice(0, 2).map(genre => (
                <span key={genre} className="genre-tag">{genre}</span>
              ))}
            </div>
          )}
        </div>
      </Link>

      <div className="game-card-footer">
        <span className="game-card-platform">{platform ?? ''}</span>
        <div className="game-card-footer-actions">
          {steamUrl && <SteamButton url={steamUrl} />}
          <FavoriteButton gameId={id} />
        </div>
      </div>
    </article>
  );
}
