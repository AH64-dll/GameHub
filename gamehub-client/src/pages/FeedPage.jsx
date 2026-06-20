import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { getPosts } from '../api/postsApi';
import { getGenres } from '../api/gamesApi';
import PostCard from '../components/PostCard';
import { PostSkeleton } from '../components/Skeleton';
import { useAuth } from '../context/AuthContext';
import './FeedPage.css';

const SORT_OPTIONS = [
  { value: 'new', label: 'Latest' },
  { value: 'top', label: 'Most Upvoted' },
  { value: 'comments', label: 'Most Commented' },
  { value: 'rating', label: 'Highest Rated' },
];

const PAGE_SIZE = 12;

export default function FeedPage() {
  const { isAuthenticated } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [sort, setSort] = useState(searchParams.get('sort') || 'new');
  const [gameId, setGameId] = useState(searchParams.get('gameId') || '');
  const [friendsOnly, setFriendsOnly] = useState(searchParams.get('friends') === 'true');
  const [genres, setGenres] = useState([]);
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const totalPages = Math.ceil(totalCount / PAGE_SIZE);

  useEffect(() => {
    getGenres().then(setGenres).catch(() => {});
  }, []);

  useEffect(() => {
    const params = {};
    if (sort !== 'new') params.sort = sort;
    if (gameId) params.gameId = gameId;
    if (friendsOnly) params.friends = 'true';
    setSearchParams(params, { replace: true });
  }, [sort, gameId, friendsOnly, setSearchParams]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');

    getPosts({ sort, gameId: gameId || undefined, friends: friendsOnly ? 'true' : undefined, page, pageSize: PAGE_SIZE })
      .then(result => {
        if (cancelled) return;
        setPosts(result?.items ?? []);
        setTotalCount(result?.totalCount ?? 0);
      })
      .catch(() => {
        if (!cancelled) setError('Failed to load posts.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => { cancelled = true; };
  }, [sort, gameId, friendsOnly, page]);

  const resetPage = (fn) => (val) => { setPage(1); fn(val); };

  return (
    <main className="feed-page">
      <div className="feed-container">
        <div className="feed-header">
          <h1 className="feed-heading">Feed</h1>
          {isAuthenticated && (
            <Link to="/posts/new" className="feed-create-btn">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              Create Post
            </Link>
          )}
        </div>

        {/* Controls */}
        <div className="feed-controls">
          <div className="feed-sorts">
            {SORT_OPTIONS.map(opt => (
              <button
                key={opt.value}
                className={`sort-btn${sort === opt.value ? ' active' : ''}`}
                onClick={() => resetPage(setSort)(opt.value)}
                aria-label={`Sort by ${opt.label.toLowerCase()}`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="feed-filters">
            <select
              className="filter-select"
              value={gameId}
              onChange={(e) => resetPage(setGameId)(e.target.value)}
              aria-label="Filter by game"
            >
              <option value="">All games</option>
              {genres.map(g => (
                <option key={g.id} value={g.name}>Games: {g.name}</option>
              ))}
            </select>

            {isAuthenticated && (
              <label className="friends-toggle">
                <input
                  type="checkbox"
                  checked={friendsOnly}
                  onChange={() => resetPage(setFriendsOnly)(!friendsOnly)}
                />
                <span>Friends</span>
              </label>
            )}
          </div>
        </div>

        {/* Error */}
        {error && <p className="feed-error" role="alert">{error}</p>}

        {/* Loading */}
        {loading && (
          <div className="feed-skeleton">
            <PostSkeleton />
            <PostSkeleton />
            <PostSkeleton />
          </div>
        )}

        {/* Posts */}
        {!loading && !error && (
          <>
            {posts.length === 0 && !loading && (
              <div className="feed-empty">
                <span className="feed-empty-icon">📝</span>
                <h3 className="feed-empty-title">{sort === 'following' ? 'No posts from friends yet' : 'No posts yet'}</h3>
                <p className="feed-empty-text">Be the first to share something with the gaming community!</p>
                <Link to="/create" className="feed-empty-btn">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                  Create Post
                </Link>
              </div>
            )}
            {posts.length > 0 && (
              <div className="feed-list">
                {posts.map(post => (
                  <PostCard key={post.id} post={post} />
                ))}
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <nav className="pagination" aria-label="Post pagination">
                <button
                  className="pagination-btn"
                  onClick={() => setPage(p => p - 1)}
                  disabled={page === 1}
                >
                  ← Previous
                </button>
                <span className="pagination-info">
                  Page {page} of {totalPages}
                </span>
                <button
                  className="pagination-btn"
                  onClick={() => setPage(p => p + 1)}
                  disabled={page === totalPages}
                >
                  Next →
                </button>
              </nav>
            )}
          </>
        )}
      </div>
    </main>
  );
}
