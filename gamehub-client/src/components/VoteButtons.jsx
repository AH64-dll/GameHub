import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './VoteButtons.css';

export default function VoteButtons({ score: initialScore, userVote: initialUserVote, onVote }) {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [score, setScore] = useState(initialScore);
  const [userVote, setUserVote] = useState(initialUserVote ?? null);

  useEffect(() => {
    setScore(initialScore);
    setUserVote(initialUserVote ?? null);
  }, [initialScore, initialUserVote]);

  const handleVote = async (voteType) => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    const prevScore = score;
    const prevUserVote = userVote;

    let scoreDelta;
    if (userVote === voteType) {
      scoreDelta = -voteType;
      setUserVote(null);
    } else {
      scoreDelta = userVote ? voteType * 2 : voteType;
      setUserVote(voteType);
    }
    setScore(s => s + scoreDelta);

    try {
      const result = await onVote(voteType);
      setScore(result.score);
      setUserVote(result.userVote);
    } catch {
      setScore(prevScore);
      setUserVote(prevUserVote);
    }
  };

  return (
    <div className="vote-buttons">
      <button
        className={`vote-btn vote-up ${userVote === 1 ? 'vote-active' : ''}`}
        onClick={() => handleVote(1)}
        aria-label="Upvote"
        title="Upvote"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill={userVote === 1 ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="18 15 12 9 6 15" />
        </svg>
      </button>
      <span className={`vote-score ${userVote === 1 ? 'vote-score--up' : userVote === -1 ? 'vote-score--down' : ''}`} aria-live="polite" aria-atomic="true">
        {score}
      </span>
      <button
        className={`vote-btn vote-down ${userVote === -1 ? 'vote-active' : ''}`}
        onClick={() => handleVote(-1)}
        aria-label="Downvote"
        title="Downvote"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill={userVote === -1 ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>
    </div>
  );
}
