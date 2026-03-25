import React, { useState, useEffect } from 'react';
import { fetchMembers } from '../../api/mockApi';
import { MemberCard } from '../MemberCard/MemberCard';
import { useFilters } from '../../context/FilterContext';
import type { Member } from '../../api/mockApi';
import './MemberGrid.css';

interface MemberGridProps {
  onSelectMember: (member: Member) => void;
  columns?: number;
}

// skeleton placeholder while data is loading
function SkeletonCard() {
  return (
    <div className="member-card member-card--skeleton">
      <div className="member-card__header">
        <div className="skeleton" style={{ width: 44, height: 44, borderRadius: '50%' }} />
        <div className="skeleton" style={{ width: 20, height: 20 }} />
      </div>
      <div className="skeleton" style={{ width: '70%', height: 16 }} />
      <div className="skeleton" style={{ width: '50%', height: 14 }} />
      <div className="skeleton" style={{ width: 60, height: 20, borderRadius: 999 }} />
      <div className="skeleton" style={{ width: '45%', height: 14 }} />
      <div style={{ display: 'flex', gap: 6 }}>
        <div className="skeleton" style={{ width: 52, height: 20, borderRadius: 999 }} />
        <div className="skeleton" style={{ width: 40, height: 20, borderRadius: 999 }} />
      </div>
    </div>
  );
}

export const MemberGrid: React.FC<MemberGridProps> = ({ onSelectMember, columns = 3 }) => {
  const [members, setMembers] = useState<Member[]>([]);
  const [bookmarks, setBookmarks] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(true);
  const { filters } = useFilters();

  // refetch when filters change
  useEffect(() => {
    setLoading(true);
    fetchMembers(filters).then(data => {
      setMembers(data);
      setLoading(false);
    });
  }, [filters.status, filters.role]);

  const handleBookmark = (id: number) => {
    const next = new Set(bookmarks);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    setBookmarks(next);
  };

  const displayMembers = members.map(m => ({
    ...m,
    bookmarked: bookmarks.has(m.id)
  }));

  return (
    <div className="member-grid">
      <div className="member-grid__header">
        <h2>Team Members ({loading ? '...' : displayMembers.length})</h2>
        <span>Bookmarked: {bookmarks.size}</span>
      </div>
      <div className="member-grid__cards" style={{ gridTemplateColumns: `repeat(${columns}, 1fr)` }}>
        {loading && (
          <>
            {Array.from({ length: 6 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </>
        )}
        {!loading && displayMembers.length === 0 && (
          <p className="member-grid__empty">No members found</p>
        )}
        {!loading && displayMembers.map((member, i) => (
          <div
            key={member.id}
            className="member-grid__card-wrapper"
            style={{ animationDelay: `${i * 50}ms` }}
          >
            <MemberCard
              member={member}
              onBookmark={handleBookmark}
              onClick={onSelectMember}
            />
          </div>
        ))}
      </div>
    </div>
  );
};
