import { useState, useEffect, useRef, useCallback } from 'react';
import { getGames } from '../api/gamesApi';
import './GamePicker.css';

export default function GamePicker({ value, onChange }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [selectedTitle, setSelectedTitle] = useState('');
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [focusedIdx, setFocusedIdx] = useState(-1);
  const inputRef = useRef(null);
  const listRef = useRef(null);
  const debounceRef = useRef(null);

  const search = useCallback(async (q) => {
    if (!q.trim()) {
      setResults([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await getGames({ search: q, pageSize: 10 });
      setResults(data.items || []);
      setFocusedIdx(-1);
    } catch {
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleInputChange = (e) => {
    const val = e.target.value;
    setQuery(val);
    if (value) onChange(null);
    setSelectedTitle('');
    setOpen(true);
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => search(val), 200);
  };

  const handleSelect = (game) => {
    onChange(game.id);
    setSelectedTitle(game.title);
    setQuery(game.title);
    setOpen(false);
    setResults([]);
  };

  const handleClear = () => {
    onChange(null);
    setQuery('');
    setSelectedTitle('');
    setOpen(false);
    setResults([]);
    inputRef.current?.focus();
  };

  const handleKeyDown = (e) => {
    if (!open || results.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setFocusedIdx(prev => Math.min(prev + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setFocusedIdx(prev => Math.max(prev - 1, 0));
    } else if (e.key === 'Enter' && focusedIdx >= 0) {
      e.preventDefault();
      handleSelect(results[focusedIdx]);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  useEffect(() => {
    if (focusedIdx >= 0 && listRef.current) {
      const items = listRef.current.querySelectorAll('.game-picker-item');
      if (items[focusedIdx]) {
        items[focusedIdx].scrollIntoView({ block: 'nearest' });
      }
    }
  }, [focusedIdx]);

  return (
    <div className="game-picker">
      <div className="game-picker-input-wrapper">
        <input
          ref={inputRef}
          className="game-picker-input"
          type="text"
          placeholder="Search for a game…"
          value={query}
          onChange={handleInputChange}
          onFocus={() => { if (results.length > 0) setOpen(true); }}
          onKeyDown={handleKeyDown}
          aria-label="Search for a game"
          aria-autocomplete="list"
          role="combobox"
          aria-expanded={open}
        />
        {selectedTitle && (
          <button
            className="game-picker-clear"
            onClick={handleClear}
            aria-label="Clear game selection"
            type="button"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        )}
      </div>

      {open && (
        <div className="game-picker-dropdown" ref={listRef} role="listbox">
          {loading ? (
            <div className="game-picker-loading">Searching…</div>
          ) : results.length === 0 && query.trim() ? (
            <div className="game-picker-empty">No games found.</div>
          ) : (
            results.map((game, idx) => (
              <button
                key={game.id}
                className={`game-picker-item${idx === focusedIdx ? ' game-picker-item--focused' : ''}`}
                onClick={() => handleSelect(game)}
                onMouseEnter={() => setFocusedIdx(idx)}
                role="option"
                aria-selected={idx === focusedIdx}
                type="button"
              >
                {game.coverImageUrl && (
                  <img src={game.coverImageUrl} alt="" className="game-picker-thumb" />
                )}
                <div className="game-picker-info">
                  <span className="game-picker-title">{game.title}</span>
                  {game.genres && game.genres.length > 0 && (
                    <span className="game-picker-genres">{game.genres.slice(0, 2).join(', ')}</span>
                  )}
                </div>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
