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
  const [selectedComment, setSelectedComment] = useState<Comment | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const queryVersionRef = useRef(0);

  // auto-focus when overlay opens, reset on close
  useEffect(() => {
    if (isOpen) {
      const t = setTimeout(() => inputRef.current?.focus(), 50);
      return () => clearTimeout(t);
    } else {
      setQuery('');
      setDebouncedQuery('');
      setActiveIndex(-1);
      setSelectedComment(null);
    }
  }, [isOpen]);

  // fetch all comments once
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
        if (err.name === 'AbortError') return;
        setError(err.message || 'Failed to load comments.');
        setLoading(false);
      });

    return () => controller.abort();
  }, [isOpen, hasFetched]);

  // debounce query by 300ms
  useEffect(() => {
    const timer = setTimeout(() => {
      queryVersionRef.current++;
      setDebouncedQuery(query);
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  // client-side filtering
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

  // reset highlight on new query
  useEffect(() => {
    setActiveIndex(-1);
    setSelectedComment(null);
  }, [debouncedQuery]);

  // scroll active item into view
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
        if (selectedComment) {
          setSelectedComment(null);
        } else {
          onClose();
        }
      }
    }
    document.addEventListener('keydown', onEsc);
    return () => document.removeEventListener('keydown', onEsc);
  }, [isOpen, onClose, selectedComment]);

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
          setSelectedComment(results[activeIndex]);
        }
        break;
    }
  }

  if (!isOpen) return null;

  const noResults = debouncedQuery.trim() && results.length === 0 && !loading;

  // detail panel for a selected comment — replaces the old alert()
  if (selectedComment) {
    return (
      <div className="search-overlay" onClick={onClose}>
        <div className="search-overlay__content search-overlay__detail" onClick={e => e.stopPropagation()}>
          <div className="search-overlay__detail-header">
            <button className="search-overlay__back" onClick={() => setSelectedComment(null)}>
              ← Back to results
            </button>
            <kbd className="search-overlay__kbd">ESC</kbd>
          </div>
          <div className="search-overlay__detail-body">
            <div className="search-overlay__detail-meta">
              <span className="search-result-item__id">#{selectedComment.id}</span>
              <span className="search-overlay__detail-email">{selectedComment.email}</span>
            </div>
            <h3 className="search-overlay__detail-title">{selectedComment.name}</h3>
            <p className="search-overlay__detail-text">{selectedComment.body}</p>
            <div className="search-overlay__detail-footer">
              <span>Post #{selectedComment.postId}</span>
              <span>Comment #{selectedComment.id}</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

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
                  onClick={() => setSelectedComment(comment)}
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
