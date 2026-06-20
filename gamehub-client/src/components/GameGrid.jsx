// src/components/GameGrid.jsx
import GameCard from './GameCard';
import { GameGridSkeleton } from './Skeleton';
import './GameGrid.css';

/**
 * Props:
 *   games            – GameDto[]
 *   loading          – bool
 *   error            – string | ''
 *   onFavoriteChange – optional fn(gameId, nowFavorite)
 */
export default function GameGrid({ games, loading, error, onFavoriteChange }) {
  if (error) {
    return <p className="grid-message grid-message--error">{error}</p>;
  }

  if (loading) {
    return <GameGridSkeleton />;
  }

  if (!games.length) {
    return <p className="grid-message">No games found.</p>;
  }

  return (
    <div className="game-grid">
      {games.map(game => (
        <GameCard key={game.id} game={game} />
      ))}
    </div>
  );
}
