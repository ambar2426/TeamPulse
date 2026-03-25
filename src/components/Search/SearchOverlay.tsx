import React, { useState, useEffect, useRef, useCallback } from 'react';
import './SearchOverlay.css';

interface Comment {
  postId: number;
  id: number;
  name: string;
  email: string;
  body: string;
}

/**
 * Splits text around query matches and wraps matches in <mark>.
 * Does this without innerHTML to avoid XSS.
 */
function HighlightedText({ text, query }: { text: string; query: string }) {
  if (!query.trim()) return <>{text}</>;

  // escape regex special chars so user input doesn't break the regex
  const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`(${escaped})`, 'gi');
  const parts = text.split(regex);

  return (
    <>
      {parts.map((part, i) =>
        regex.test(part) ? (
          <mark key={i} className="search-highlight">{part}</mark>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </>
  );
}

export const SearchOverlay: React.FC<{ isOpen: boolean; onClose: () => void }> = ({ isOpen, onClose }) => {
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [allComments, setAllComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [hasFetched, setHasFetched] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const queryVersionRef = useRef(0);

  // auto-focus the input when overlay opens, reset everything when it closes
  useEffect(() => {
    if (isOpen) {
      const t = setTimeout(() => inputRef.current?.focus(), 50);
      return () => clearTimeout(t);
    } else {
      setQuery('');
      setDebouncedQuery('');
      setActiveIndex(-1);
    }
  }, [isOpen]);

  // fetch all comments from jsonplaceholder once
  useEffect(() => {
    if (!isOpen || hasFetched) return;

    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true);
    setError(null);

    fetch('https://jsonplaceholder.typicode.com/comments', { signal: controller.signal })
      .then(res => {
        if (!res.ok) throw new Error(`HTTP ${res.status}: Failed to fetch comments`);
        return res.json();
      })
      .then((data: Comment[]) => {
        setAllComments(data);
        setHasFetched(true);
        setLoading(false);
      })
      .catch(err => {
        if (err.name === 'AbortError') return; // user closed overlay, ignore
        setError(err.message || 'Failed to load comments. Please try again.');
        setLoading(false);
      });

    return () => controller.abort();
  }, [isOpen, hasFetched]);

  // debounce the query — wait 300ms after user stops typing
  useEffect(() => {
    const timer = setTimeout(() => {
      queryVersionRef.current++;
      setDebouncedQuery(query);
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  // do the actual filtering client-side
  const getFilteredComments = useCallback(() => {
    if (!debouncedQuery.trim()) return [];
    const q = debouncedQuery.toLowerCase();
    return allComments.filter(c =>
      c.body.toLowerCase().includes(q) ||
      c.name.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q)
    );
  }, [debouncedQuery, allComments]);

  const results = getFilteredComments();

  // reset which item is highlighted whenever the search changes
  useEffect(() => {
    setActiveIndex(-1);
  }, [debouncedQuery]);

  // keep the highlighted item scrolled into view
  useEffect(() => {
    if (activeIndex < 0 || !listRef.current) return;
    const items = listRef.current.querySelectorAll('.search-result-item');
    items[activeIndex]?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [activeIndex]);

  // esc to close
  useEffect(() => {
    if (!isOpen) return;
    function onEsc(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    }
    document.addEventListener('keydown', onEsc);
    return () => document.removeEventListener('keydown', onEsc);
  }, [isOpen, onClose]);

  // keyboard nav — arrows wrap around, enter selects
  function handleKeyDown(e: React.KeyboardEvent) {
    if (results.length === 0) return;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setActiveIndex(prev => (prev + 1) % results.length);
        break;
      case 'ArrowUp':
        e.preventDefault();
        setActiveIndex(prev => (prev <= 0 ? results.length - 1 : prev - 1));
        break;
      case 'Enter':
        e.preventDefault();
        if (activeIndex >= 0 && activeIndex < results.length) {
          const comment = results[activeIndex];
          alert(`Comment #${comment.id} by ${comment.email}:\n\n${comment.body}`);
        }
        break;
    }
  }

  if (!isOpen) return null;

  const noResults = debouncedQuery.trim() && results.length === 0 && !loading;

  return (
    <div className="search-overlay" onClick={onClose}>
      <div className="search-overlay__content" onClick={e => e.stopPropagation()} onKeyDown={handleKeyDown}>

        <div className="search-overlay__input-wrapper">
          <span className="search-overlay__input-icon">🔍</span>
          <input
            ref={inputRef}
            className="search-overlay__input"
            type="text"
            placeholder="Search comments..."
            value={query}
            onChange={e => setQuery(e.target.value)}
            aria-label="Search comments"
            autoComplete="off"
          />
          <kbd className="search-overlay__kbd">ESC</kbd>
        </div>

        {loading && (
          <div className="search-overlay__status">
            <div className="search-overlay__spinner" />
            <span>Loading comments...</span>
          </div>
        )}

        {error && (
          <div className="search-overlay__status search-overlay__status--error">
            <span>⚠️ {error}</span>
            <button
              className="search-overlay__retry"
              onClick={() => { setHasFetched(false); setError(null); }}
            >
              Retry
            </button>
          </div>
        )}

        {noResults && (
          <div className="search-overlay__status search-overlay__status--empty">
            <span className="search-overlay__empty-icon">🔎</span>
            <p>No comments found for "<strong>{debouncedQuery}</strong>"</p>
            <p className="search-overlay__empty-hint">Try a different search term</p>
          </div>
        )}

        {results.length > 0 && (
          <>
            <div className="search-overlay__result-count">
              {results.length} result{results.length !== 1 ? 's' : ''} found
            </div>
            <div className="search-overlay__results" ref={listRef}>
              {results.map((comment, idx) => (
                <div
                  key={comment.id}
                  className={`search-result-item ${idx === activeIndex ? 'search-result-item--active' : ''}`}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => alert(`Comment #${comment.id} by ${comment.email}:\n\n${comment.body}`)}
                  role="option"
                  aria-selected={idx === activeIndex}
                >
                  <div className="search-result-item__header">
                    <span className="search-result-item__id">#{comment.id}</span>
                    <span className="search-result-item__email">
                      <HighlightedText text={comment.email} query={debouncedQuery} />
                    </span>
                  </div>
                  <h4 className="search-result-item__name">
                    <HighlightedText text={comment.name} query={debouncedQuery} />
                  </h4>
                  <p className="search-result-item__body">
                    <HighlightedText text={comment.body} query={debouncedQuery} />
                  </p>
                </div>
              ))}
            </div>
          </>
        )}

        {/* idle state — show when there's no search query yet */}
        {!debouncedQuery.trim() && !loading && !error && (
          <div className="search-overlay__prompt">
            <span className="search-overlay__prompt-icon">💬</span>
            <p>Search through {allComments.length > 0 ? allComments.length : ''} comments</p>
            <p className="search-overlay__prompt-hint">
              Use <kbd>↑</kbd> <kbd>↓</kbd> to navigate, <kbd>Enter</kbd> to select
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
