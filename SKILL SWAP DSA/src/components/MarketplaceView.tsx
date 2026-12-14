import { useMemo, useState } from 'react';
import {
  Calendar,
  Clock,
  Eye,
  Filter,
  Search,
  Star,
  User,
  X,
} from 'lucide-react';
import {
  getMemberName,
  getOfferRatingStats,
  getOpenFutureSlots,
  getOpenSlotsWithin7Days,
} from '../services/skillSwapService';
import type { SkillOffer, SkillSwapState } from '../types/domain';
import {
  formatDateTime,
  formatRelativeTime,
  formatShortSlotLabel,
  formatTimeRange,
  isWithinTwoHours,
} from '../utils/formatters';

type SortOption = 'rating-desc' | 'cost-asc' | 'cost-desc';

interface MarketplaceViewProps {
  state: SkillSwapState;
  now: number;
  onBookSlot: (offerId: string, slotId: string) => void;
}

export function MarketplaceView({ state, now, onBookSlot }: MarketplaceViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedLevel, setSelectedLevel] = useState('All');
  const [sortBy, setSortBy] = useState<SortOption>('rating-desc');
  const [selectedSlotByOffer, setSelectedSlotByOffer] = useState<Record<string, string>>({});
  const [detailOfferId, setDetailOfferId] = useState<string | null>(null);

  const categories = useMemo(() => {
    const set = new Set(state.offers.map((o) => o.category));
    return ['All', ...Array.from(set).sort()];
  }, [state.offers]);

  const enrichedOffers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return state.offers
      .map((offer) => {
        const mentorName = getMemberName(state, offer.mentorId);
        const ratingStats = getOfferRatingStats(state, offer.id);
        const openFutureSlots = getOpenFutureSlots(offer, now);
        const open7DaySlots = getOpenSlotsWithin7Days(offer, now);
        return {
          offer,
          mentorName,
          ratingStats,
          openFutureSlots,
          open7DaySlots,
        };
      })
      .filter(({ offer, mentorName }) => {
        if (selectedCategory !== 'All' && offer.category !== selectedCategory) {
          return false;
        }
        if (selectedLevel !== 'All' && offer.level !== selectedLevel) {
          return false;
        }
        if (q) {
          const matchesTitle = offer.title.toLowerCase().includes(q);
          const matchesMentor = mentorName.toLowerCase().includes(q);
          if (!matchesTitle && !matchesMentor) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'cost-asc') {
          return a.offer.creditCost - b.offer.creditCost;
        }
        if (sortBy === 'cost-desc') {
          return b.offer.creditCost - a.offer.creditCost;
        }
        // rating-desc: highest average rating first, tie-break by review count then cost
        if (b.ratingStats.averageRating !== a.ratingStats.averageRating) {
          return b.ratingStats.averageRating - a.ratingStats.averageRating;
        }
        if (b.ratingStats.reviewCount !== a.ratingStats.reviewCount) {
          return b.ratingStats.reviewCount - a.ratingStats.reviewCount;
        }
        return a.offer.creditCost - b.offer.creditCost;
      });
  }, [state, now, searchQuery, selectedCategory, selectedLevel, sortBy]);

  const detailOffer: SkillOffer | undefined = detailOfferId
    ? state.offers.find((o) => o.id === detailOfferId)
    : undefined;

  const hasFilters =
    searchQuery.trim() !== '' ||
    selectedCategory !== 'All' ||
    selectedLevel !== 'All';

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('All');
    setSelectedLevel('All');
    setSortBy('rating-desc');
  };

  return (
    <section aria-label="Skill Marketplace">
      <div className="section-header">
        <div>
          <h2 className="section-title">Skill Marketplace</h2>
          <p className="section-subtitle">
            Browse {state.offers.length} peer-taught offers across campus. Select a
            slot in the next 7 days to book immediately.
          </p>
        </div>
        <span style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
          Showing {enrichedOffers.length} of {state.offers.length} offers
        </span>
      </div>

      <div className="filter-bar" role="search" aria-label="Filter skill offers">
        <div className="field-group">
          <label htmlFor="market-search" className="field-label">
            Search Title or Mentor
          </label>
          <div className="input-with-icon">
            <Search size={15} className="input-icon" />
            <input
              id="market-search"
              type="search"
              className="input"
              placeholder="e.g., React, Figma, Priya..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        <div className="field-group">
          <label htmlFor="market-category" className="field-label">
            Category
          </label>
          <select
            id="market-category"
            className="select"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat === 'All' ? 'All Categories' : cat}
              </option>
            ))}
          </select>
        </div>

        <div className="field-group">
          <label htmlFor="market-level" className="field-label">
            Level
          </label>
          <select
            id="market-level"
            className="select"
            value={selectedLevel}
            onChange={(e) => setSelectedLevel(e.target.value)}
          >
            <option value="All">All Levels</option>
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </select>
        </div>

        <div className="field-group">
          <label htmlFor="market-sort" className="field-label">
            Sort By
          </label>
          <select
            id="market-sort"
            className="select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
          >
            <option value="rating-desc">Average Rating (High to Low)</option>
            <option value="cost-asc">Credit Cost (Low to High)</option>
            <option value="cost-desc">Credit Cost (High to Low)</option>
          </select>
        </div>

        <button
          type="button"
          className="btn btn-secondary"
          onClick={resetFilters}
          disabled={!hasFilters && sortBy === 'rating-desc'}
        >
          <Filter size={14} />
          Reset
        </button>
      </div>

      {enrichedOffers.length === 0 ? (
        <div className="empty-state">
          <Search size={28} />
          <h3>No matching skill offers</h3>
          <p>
            No offers matched your current search or filter combination. Try clearing
            filters to see all available peer skills.
          </p>
          <button type="button" className="btn btn-primary" onClick={resetFilters}>
            Clear Search &amp; Filters
          </button>
        </div>
      ) : (
        <div className="cards-grid">
          {enrichedOffers.map(
            ({ offer, mentorName, ratingStats, openFutureSlots, open7DaySlots }) => {
              const isOwnOffer = offer.mentorId === state.activeMemberId;
              const isFullyBooked = openFutureSlots.length === 0;

              // Pick default selected open slot if current selection is invalid/booked
              const validSelectedId =
                selectedSlotByOffer[offer.id] &&
                openFutureSlots.some((s) => s.id === selectedSlotByOffer[offer.id])
                  ? selectedSlotByOffer[offer.id]
                  : openFutureSlots[0]?.id ?? '';

              const levelBadgeClass =
                offer.level === 'Beginner'
                  ? 'badge-beginner'
                  : offer.level === 'Intermediate'
                    ? 'badge-intermediate'
                    : 'badge-advanced';

              const visibleSlots = (
                open7DaySlots.length > 0 ? open7DaySlots : openFutureSlots
              ).slice(0, 3);

              return (
                <article key={offer.id} className="card offer-card">
                  <div className="offer-card-top">
                    <div className="badge-row">
                      <span className="badge badge-category">{offer.category}</span>
                      <span className={`badge ${levelBadgeClass}`}>{offer.level}</span>
                      {isOwnOffer && (
                        <span className="badge badge-own">Your Offer</span>
                      )}
                      {isFullyBooked && (
                        <span className="badge badge-fully-booked">Fully Booked</span>
                      )}
                    </div>
                    <span className="cost-pill">
                      {offer.creditCost} cr
                    </span>
                  </div>

                  <div>
                    <h3 className="offer-title">{offer.title}</h3>
                    <p className="offer-desc" style={{ marginTop: '0.3rem' }}>
                      {offer.description}
                    </p>
                  </div>

                  <div className="offer-meta-row">
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      <User size={14} />
                      <strong>{mentorName}</strong>
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      <Clock size={14} />
                      {offer.duration} min
                    </span>
                    <span className="rating-inline">
                      <Star
                        size={14}
                        fill={ratingStats.reviewCount > 0 ? '#f59e0b' : 'none'}
                        color="#f59e0b"
                      />
                      {ratingStats.reviewCount > 0 ? (
                        <>
                          {ratingStats.averageRating.toFixed(1)}{' '}
                          <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>
                            ({ratingStats.reviewCount})
                          </span>
                        </>
                      ) : (
                        <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>
                          New (0)
                        </span>
                      )}
                    </span>
                  </div>

                  <div>
                    <div className="slots-section-title">
                      <span>
                        <Calendar size={12} style={{ verticalAlign: '-1px', marginRight: 4 }} />
                        Next 7 Days Slots
                      </span>
                      <span>
                        {openFutureSlots.length === 0
                          ? '0 open'
                          : `${open7DaySlots.length} open (7d)`}
                      </span>
                    </div>

                    {isFullyBooked ? (
                      <div
                        style={{
                          padding: '0.6rem 0.75rem',
                          borderRadius: 'var(--radius-sm)',
                          background: 'var(--danger-soft)',
                          color: 'var(--danger)',
                          fontSize: '0.82rem',
                          fontWeight: 600,
                        }}
                      >
                        Fully Booked — All slots are currently taken or in the past.
                      </div>
                    ) : (
                      <div className="slot-chips">
                        {visibleSlots.map((slot) => {
                          const selected = validSelectedId === slot.id;
                          const soon = isWithinTwoHours(slot.startTime, now);
                          return (
                            <button
                              key={slot.id}
                              type="button"
                              className={`slot-chip ${selected ? 'selected' : ''}`}
                              onClick={() =>
                                setSelectedSlotByOffer((prev) => ({
                                  ...prev,
                                  [offer.id]: slot.id,
                                }))
                              }
                            >
                              <span>{formatShortSlotLabel(slot.startTime)}</span>
                              <span
                                className={`slot-window-tag ${
                                  soon ? 'tag-soon' : 'tag-standard'
                                }`}
                              >
                                {formatRelativeTime(slot.startTime, now)}
                              </span>
                            </button>
                          );
                        })}
                        {openFutureSlots.length > visibleSlots.length && (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            style={{ alignSelf: 'flex-start', marginTop: 2 }}
                            onClick={() => setDetailOfferId(offer.id)}
                          >
                            +{openFutureSlots.length - visibleSlots.length} more slot
                            {openFutureSlots.length - visibleSlots.length === 1 ? '' : 's'}
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="offer-actions">
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setDetailOfferId(offer.id)}
                    >
                      <Eye size={14} />
                      Slots &amp; Reviews
                    </button>

                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={isFullyBooked}
                      onClick={() => {
                        if (validSelectedId) {
                          onBookSlot(offer.id, validSelectedId);
                        }
                      }}
                    >
                      {isFullyBooked
                        ? 'Fully Booked'
                        : isOwnOffer
                          ? 'Your Offer (Book Blocked)'
                          : `Book (${offer.creditCost} cr)`}
                    </button>
                  </div>
                </article>
              );
            },
          )}
        </div>
      )}

      {detailOffer && (
        <OfferDetailModal
          state={state}
          offer={detailOffer}
          now={now}
          onClose={() => setDetailOfferId(null)}
          onBookSlot={(slotId) => {
            onBookSlot(detailOffer.id, slotId);
          }}
        />
      )}
    </section>
  );
}

interface OfferDetailModalProps {
  state: SkillSwapState;
  offer: SkillOffer;
  now: number;
  onClose: () => void;
  onBookSlot: (slotId: string) => void;
}

function OfferDetailModal({
  state,
  offer,
  now,
  onClose,
  onBookSlot,
}: OfferDetailModalProps) {
  const mentorName = getMemberName(state, offer.mentorId);
  const ratingStats = getOfferRatingStats(state, offer.id);
  const sortedSlots = [...offer.slots].sort((a, b) => a.startTime - b.startTime);
  const reviews = state.sessions
    .filter((s) => s.offerId === offer.id && s.status === 'Completed' && s.rating)
    .sort((a, b) => (b.rating?.ratedAt ?? 0) - (a.rating?.ratedAt ?? 0));

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="offer-detail-title"
      onClick={onClose}
    >
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <div className="badge-row" style={{ marginBottom: '0.4rem' }}>
              <span className="badge badge-category">{offer.category}</span>
              <span className="badge badge-intermediate">{offer.level}</span>
              <span className="cost-pill">{offer.creditCost} credits</span>
            </div>
            <h3 id="offer-detail-title" style={{ margin: 0, fontSize: '1.15rem' }}>
              {offer.title}
            </h3>
            <p style={{ margin: '0.2rem 0 0', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              Mentored by <strong>{mentorName}</strong> · {offer.duration} min ·{' '}
              {ratingStats.reviewCount > 0
                ? `★ ${ratingStats.averageRating.toFixed(1)} (${ratingStats.reviewCount} review${ratingStats.reviewCount === 1 ? '' : 's'})`
                : 'No reviews yet'}
            </p>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onClose}
            aria-label="Close offer details"
          >
            <X size={16} />
          </button>
        </div>

        <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginTop: 0 }}>
          {offer.description}
        </p>

        <h4 style={{ fontSize: '0.86rem', marginBottom: '0.5rem' }}>
          All Scheduled Slots (Click any open slot to book — past/taken slots are blocked)
        </h4>
        <div className="slot-chips" style={{ marginBottom: '1.1rem' }}>
          {sortedSlots.map((slot) => {
            const isPast = slot.startTime <= now;
            const isTaken = slot.bookedByMemberId !== null;
            const unavailable = isPast || isTaken;
            const soon = isWithinTwoHours(slot.startTime, now);

            return (
              <button
                key={slot.id}
                type="button"
                className={`slot-chip ${unavailable ? 'past-or-taken' : ''}`}
                onClick={() => onBookSlot(slot.id)}
              >
                <div>
                  <div style={{ fontWeight: 600 }}>
                    {formatTimeRange(slot.startTime, slot.endTime)}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    {formatRelativeTime(slot.startTime, now)}
                  </div>
                </div>
                <span
                  className={`slot-window-tag ${
                    unavailable ? 'tag-muted' : soon ? 'tag-soon' : 'tag-standard'
                  }`}
                >
                  {isTaken
                    ? `Booked (${slot.bookingId ?? 'Taken'})`
                    : isPast
                      ? 'Past (Blocked)'
                      : soon
                        ? 'Open (<2h)'
                        : 'Open (≥2h)'}
                </span>
              </button>
            );
          })}
        </div>

        <h4 style={{ fontSize: '0.86rem', marginBottom: '0.5rem' }}>
          Peer Reviews ({reviews.length})
        </h4>
        {reviews.length === 0 ? (
          <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', margin: 0 }}>
            No completed session ratings yet for this offer.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {reviews.map((r) => (
              <div
                key={r.bookingId}
                style={{
                  padding: '0.65rem 0.75rem',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--surface-muted)',
                  fontSize: '0.84rem',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
                  <strong>{getMemberName(state, r.learnerId)}</strong>
                  <span style={{ color: 'var(--warning)', fontWeight: 700 }}>
                    {'★'.repeat(r.rating?.stars ?? 0)}
                    {'☆'.repeat(5 - (r.rating?.stars ?? 0))}
                  </span>
                </div>
                {r.rating?.note && (
                  <p style={{ margin: '0 0 0.25rem', color: 'var(--text-secondary)' }}>
                    “{r.rating.note}”
                  </p>
                )}
                <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                  {formatDateTime(r.rating?.ratedAt ?? r.startTime)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
