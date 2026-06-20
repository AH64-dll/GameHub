// src/pages/HomePage.jsx
import { useState, useEffect } from 'react';
import { getGames, getGenres } from '../api/gamesApi';
import GameGrid from '../components/GameGrid';
import RecommendationsSection from '../components/RecommendationsSection';
import './HomePage.css';

const PAGE_SIZE = 12;

export default function HomePage() {
  // ── Search & filter ──────────────────────────────────────────────── //
  const [searchInput,    setSearchInput]    = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [genreId,        setGenreId]        = useState('');
  const [genres,         setGenres]         = useState([]);

  // ── Data ─────────────────────────────────────────────────────────── //
  const [games,     setGames]     = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [error,     setError]     = useState('');

  // ── Pagination ────────────────────────────────────────────────────── //
  const [page,       setPage]       = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const totalPages = Math.ceil(totalCount / PAGE_SIZE);

  // Fetch genres once on mount (populates the dropdown)
  useEffect(() => {
    getGenres().then(setGenres).catch(err => console.error('Failed to fetch genres:', err));
  }, []);

  // Debounce the search input — wait 400ms after the user stops typing
  // before including it in the API request, to avoid hammering the server.
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchInput), 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Fetch games whenever search query, genre, or page changes.
  // The cancellation flag prevents a slow response from overwriting newer
  // state if the user types quickly or navigates away.
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');

    getGames({
      search:   debouncedSearch || undefined,
      genreId:  genreId        || undefined,
      page,
      pageSize: PAGE_SIZE,
    })
      .then(result => {
        if (cancelled) return;
        setGames(result?.items ?? []);
        setTotalCount(result?.totalCount ?? 0);
      })
      .catch(() => {
        if (!cancelled) setError('Failed to load games. Please try again.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => { cancelled = true; };
  }, [debouncedSearch, genreId, page]);



  // Reset to page 1 whenever the search or filter changes so we don't
  // land on page 3 of a newly-filtered result set.
  const handleSearchChange = (e) => {
    setSearchInput(e.target.value);
    setPage(1);
  };

  const handleGenreChange = (e) => {
    setGenreId(e.target.value);
    setPage(1);
  };

  return (
    <div className="home-page">
      <div className="home-container">

        {/* Recommendations sit above the filter bar so they catch the eye
            first — authenticated users see their personalised row; everyone
            else sees nothing here and goes straight to the search bar. */}
        <RecommendationsSection />

        {/* Hero section */}
        <section className="home-hero">
          <h1 className="home-hero-title">
            Discover <span className="highlight">Games</span>
          </h1>
          <p className="home-hero-subtitle">
            Explore, discuss, and connect with fellow gamers. Find your next favorite game.
          </p>
        </section>

        {/* Filter bar */}
        <div className="home-filters">
          <input
            type="search"
            className="search-input"
            placeholder="Search games…"
            value={searchInput}
            onChange={handleSearchChange}
            aria-label="Search games"
            autoComplete="off"
          />
          <select
            className="genre-select"
            value={genreId}
            onChange={handleGenreChange}
            aria-label="Filter by genre"
          >
            <option value="">All genres</option>
            {genres.map(g => (
              <option key={g.id} value={g.id}>{g.name}</option>
            ))}
          </select>
        </div>

        {/* Game grid — handles its own loading / empty / error states */}
        <GameGrid games={games} loading={loading} error={error} />

        {/* Pagination — only rendered when there's more than one page */}
        {!loading && !error && totalPages > 1 && (
          <nav className="pagination" aria-label="Game list pagination">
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

      </div>
    </div>
  );
}
