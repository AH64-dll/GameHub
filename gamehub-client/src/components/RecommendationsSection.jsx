// src/components/RecommendationsSection.jsx
import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { getRecommendations } from '../api/recommendationsApi';
import GameCard from './GameCard';
import { GameGridSkeleton } from './Skeleton';
import './RecommendationsSection.css';

/**
 * Renders nothing (not even the heading) when:
 *   – the user is not authenticated (backend requires JWT)
 *   – the API returns an empty list or errors out
 *
 * Errors are swallowed silently so a failing recommendations call
 * never blocks the main games grid below.
 */
export default function RecommendationsSection() {
  const { isAuthenticated } = useAuth();
  const [games, setGames] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAuthenticated) return;

    getRecommendations(10)
      .then(setGames)
      .catch(err => console.error('Failed to fetch recommendations:', err))
      .finally(() => setLoading(false));
  }, [isAuthenticated]);

  // Nothing to show — bail before rendering any markup
  if (!isAuthenticated || (!loading && games.length === 0)) return null;

  if (loading) {
    return (
      <section className="recommendations">
        <h2 className="recommendations-heading">Recommended for you</h2>
        <GameGridSkeleton />
      </section>
    );
  }

  return (
    <section className="recommendations">
      <h2 className="recommendations-heading">Recommended for you</h2>
      <div className="recommendations-track">
        {games.map(game => (
          <div className="recommendations-item" key={game.id}>
            <GameCard game={game} />
          </div>
        ))}
      </div>
    </section>
  );
}
