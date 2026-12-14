import { useMemo, useState } from 'react';
import {
  CalendarPlus,
  CheckCircle2,
  Clock,
  GraduationCap,
  Plus,
  Trash2,
} from 'lucide-react';
import { SKILL_CATEGORIES, SKILL_LEVELS } from '../config/constants';
import {
  getMemberName,
  getOfferRatingStats,
  getOpenFutureSlots,
} from '../services/skillSwapService';
import type {
  Member,
  SessionDuration,
  SkillLevel,
  SkillSwapState,
} from '../types/domain';
import {
  formatRelativeTime,
  formatShortSlotLabel,
  formatTimeRange,
  toDateTimeLocalValue,
} from '../utils/formatters';

interface MentorDeskViewProps {
  state: SkillSwapState;
  activeMember: Member;
  now: number;
  onCreateOffer: (payload: {
    title: string;
    description: string;
    category: string;
    level: SkillLevel;
    duration: SessionDuration;
    creditCost: number;
    slotStartTimes: number[];
  }) => boolean;
  onAddSlotToOffer: (offerId: string, startTime: number) => boolean;
  onCompleteSession: (bookingId: string) => void;
}

export function MentorDeskView({
  state,
  activeMember,
  now,
  onCreateOffer,
  onAddSlotToOffer,
  onCompleteSession,
}: MentorDeskViewProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<string>(SKILL_CATEGORIES[0]);
  const [customCategory, setCustomCategory] = useState('');
  const [level, setLevel] = useState<SkillLevel>('Beginner');
  const [duration, setDuration] = useState<SessionDuration>(30);
  const [creditCost, setCreditCost] = useState<string>('2');
  const [description, setDescription] = useState('');
  const [slotInput, setSlotInput] = useState<string>(() =>
    toDateTimeLocalValue(Date.now() + 3 * 60 * 60 * 1000),
  );
  const [pendingSlots, setPendingSlots] = useState<number[]>([]);
  const [formError, setFormError] = useState<string | null>(null);
  const [slotInputError, setSlotInputError] = useState<string | null>(null);

  const [addSlotDrafts, setAddSlotDrafts] = useState<Record<string, string>>({});
  const [addSlotErrors, setAddSlotErrors] = useState<Record<string, string>>({});

  const myOffers = useMemo(
    () => state.offers.filter((o) => o.mentorId === activeMember.id),
    [state.offers, activeMember.id],
  );

  // Mentor bookings sorted by start time ascending
  const mentorBookings = useMemo(() => {
    return state.sessions
      .filter((s) => s.mentorId === activeMember.id)
      .sort((a, b) => a.startTime - b.startTime);
  }, [state.sessions, activeMember.id]);

  const handleAddPendingSlot = (timestampMs?: number) => {
    setSlotInputError(null);
    const parsed =
      typeof timestampMs === 'number' ? timestampMs : new Date(slotInput).getTime();

    if (!Number.isFinite(parsed)) {
      setSlotInputError('Please enter a valid date and time.');
      return;
    }
    if (parsed <= Date.now()) {
      setSlotInputError('Time slot must be in the future.');
      return;
    }
    const durationMs = duration * 60 * 1000;
    const overlaps = pendingSlots.some(
      (s) => parsed < s + durationMs && s < parsed + durationMs,
    );
    if (overlaps) {
      setSlotInputError('This slot overlaps another slot in your draft list.');
      return;
    }

    setPendingSlots((prev) => [...prev, parsed].sort((a, b) => a - b));
  };

  const handleSubmitOffer = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const resolvedCategory =
      category === '__custom__' ? customCategory.trim() : category.trim();
    const parsedCost = Number(creditCost);

    if (!title.trim()) {
      setFormError('Please enter a skill offer title.');
      return;
    }
    if (!resolvedCategory) {
      setFormError('Please select or enter a category.');
      return;
    }
    if (!Number.isInteger(parsedCost) || parsedCost < 1 || parsedCost > 5) {
      setFormError('Credit cost must be a whole number from 1 to 5.');
      return;
    }
    if (pendingSlots.length === 0) {
      setFormError('Please add at least one future time slot.');
      return;
    }
    if (pendingSlots.some((t) => t <= Date.now())) {
      setFormError('One or more draft slots are now in the past. Please remove them.');
      return;
    }

    const ok = onCreateOffer({
      title: title.trim(),
      description: description.trim(),
      category: resolvedCategory,
      level,
      duration,
      creditCost: parsedCost,
      slotStartTimes: pendingSlots,
    });

    if (ok) {
      setTitle('');
      setDescription('');
      setCustomCategory('');
      setPendingSlots([]);
      setSlotInput(toDateTimeLocalValue(Date.now() + 3 * 60 * 60 * 1000));
    }
  };

  return (
    <section aria-label="Mentor Desk">
      <div className="section-header">
        <div>
          <h2 className="section-title">Mentor Desk — {activeMember.name}</h2>
          <p className="section-subtitle">
            Publish new skill offers, add open slots to existing offers, and mark
            started sessions as Completed to earn credits.
          </p>
        </div>
      </div>

      <div className="mentor-grid">
        {/* Create Skill Offer Form */}
        <div className="card">
          <h3 style={{ margin: 0, fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: 6 }}>
            <GraduationCap size={18} color="var(--primary)" />
            Create Skill Offer
          </h3>

          <form onSubmit={handleSubmitOffer} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
            <div className="field-group">
              <label htmlFor="offer-title" className="field-label">
                Skill Title *
              </label>
              <input
                id="offer-title"
                type="text"
                className="input"
                placeholder="e.g., Graph Algorithms & BFS/DFS Practice"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div className="form-grid-2">
              <div className="field-group">
                <label htmlFor="offer-category" className="field-label">
                  Category *
                </label>
                <select
                  id="offer-category"
                  className="select"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  {SKILL_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                  <option value="__custom__">Other (Custom)...</option>
                </select>
              </div>

              <div className="field-group">
                <label htmlFor="offer-level" className="field-label">
                  Level *
                </label>
                <select
                  id="offer-level"
                  className="select"
                  value={level}
                  onChange={(e) => setLevel(e.target.value as SkillLevel)}
                >
                  {SKILL_LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {category === '__custom__' && (
              <div className="field-group">
                <label htmlFor="offer-custom-category" className="field-label">
                  Custom Category *
                </label>
                <input
                  id="offer-custom-category"
                  type="text"
                  className="input"
                  placeholder="e.g., Photography"
                  value={customCategory}
                  onChange={(e) => setCustomCategory(e.target.value)}
                />
              </div>
            )}

            <div className="form-grid-2">
              <div className="field-group">
                <label htmlFor="offer-duration" className="field-label">
                  Duration *
                </label>
                <select
                  id="offer-duration"
                  className="select"
                  value={duration}
                  onChange={(e) =>
                    setDuration(Number(e.target.value) as SessionDuration)
                  }
                >
                  <option value={30}>30 minutes</option>
                  <option value={60}>60 minutes</option>
                </select>
              </div>

              <div className="field-group">
                <label htmlFor="offer-cost" className="field-label">
                  Credit Cost (1–5) *
                </label>
                <input
                  id="offer-cost"
                  type="number"
                  min={1}
                  max={5}
                  step={1}
                  className="input"
                  value={creditCost}
                  onChange={(e) => setCreditCost(e.target.value)}
                />
              </div>
            </div>

            <div className="field-group">
              <label htmlFor="offer-description" className="field-label">
                Short Description (optional)
              </label>
              <textarea
                id="offer-description"
                className="textarea"
                placeholder="What will peers learn or build in this session?"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div className="field-group">
              <label htmlFor="offer-slot-picker" className="field-label">
                Future Time Slots * (at least 1 required)
              </label>
              <div style={{ display: 'flex', gap: '0.4rem' }}>
                <input
                  id="offer-slot-picker"
                  type="datetime-local"
                  className="input"
                  value={slotInput}
                  onChange={(e) => setSlotInput(e.target.value)}
                />
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => handleAddPendingSlot()}
                >
                  <Plus size={14} />
                  Add
                </button>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', marginTop: '0.25rem' }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => handleAddPendingSlot(Date.now() + 90 * 60_000)}
                >
                  +90m
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => handleAddPendingSlot(Date.now() + 4 * 60 * 60_000)}
                >
                  +4h
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => handleAddPendingSlot(Date.now() + 24 * 60 * 60_000)}
                >
                  +1 day
                </button>
              </div>

              {slotInputError && <div className="inline-error">{slotInputError}</div>}

              {pendingSlots.length > 0 && (
                <div className="slot-builder-list">
                  {pendingSlots.map((startMs) => (
                    <div key={startMs} className="slot-builder-item">
                      <span>{formatShortSlotLabel(startMs)}</span>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        style={{ padding: '0.2rem 0.45rem' }}
                        aria-label="Remove draft slot"
                        onClick={() =>
                          setPendingSlots((prev) => prev.filter((t) => t !== startMs))
                        }
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {formError && <div className="inline-error">{formError}</div>}

            <button type="submit" className="btn btn-primary">
              <Plus size={15} />
              Publish Skill Offer
            </button>
          </form>
        </div>

        {/* Right column: Mentor Bookings + Existing Offers */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
              <h3 style={{ margin: 0, fontSize: '1.05rem' }}>
                Mentor Bookings ({mentorBookings.length})
              </h3>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                Sorted by start time · Complete only at or after start time
              </span>
            </div>

            {mentorBookings.length === 0 ? (
              <div className="empty-state" style={{ padding: '1.75rem 1rem' }}>
                <Clock size={24} />
                <h3>No bookings on your offers yet</h3>
                <p style={{ marginBottom: 0 }}>
                  When peers book your skill offers, their sessions will appear here
                  sorted by start time.
                </p>
              </div>
            ) : (
              <div className="table-scroll">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Booking</th>
                      <th>Learner &amp; Skill</th>
                      <th>Slot Time</th>
                      <th>Credits</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {mentorBookings.map((booking) => {
                      const learnerName = getMemberName(state, booking.learnerId);
                      const canCompleteNow =
                        booking.status === 'Booked' && now >= booking.startTime;

                      return (
                        <tr key={booking.bookingId}>
                          <td className="mono" style={{ fontWeight: 700 }}>
                            {booking.bookingId}
                          </td>
                          <td>
                            <div style={{ fontWeight: 600 }}>{booking.offerTitle}</div>
                            <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                              Learner: <strong>{learnerName}</strong>
                            </div>
                          </td>
                          <td>
                            <div style={{ fontSize: '0.82rem' }}>
                              {formatTimeRange(booking.startTime, booking.endTime)}
                            </div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                              {formatRelativeTime(booking.startTime, now)}
                            </div>
                          </td>
                          <td className="mono" style={{ fontWeight: 700 }}>
                            {booking.creditCost} cr
                          </td>
                          <td>
                            <span
                              className={`badge ${
                                booking.status === 'Booked'
                                  ? 'badge-booked'
                                  : booking.status === 'Completed'
                                    ? 'badge-completed'
                                    : 'badge-cancelled'
                              }`}
                            >
                              {booking.status}
                            </span>
                          </td>
                          <td>
                            {booking.status === 'Booked' ? (
                              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                                <button
                                  type="button"
                                  className={`btn btn-sm ${
                                    canCompleteNow ? 'btn-success' : 'btn-secondary'
                                  }`}
                                  onClick={() => onCompleteSession(booking.bookingId)}
                                >
                                  <CheckCircle2 size={14} />
                                  Mark Completed
                                </button>
                                <span
                                  style={{
                                    fontSize: '0.7rem',
                                    color: canCompleteNow
                                      ? 'var(--success)'
                                      : 'var(--text-muted)',
                                    fontWeight: 600,
                                  }}
                                >
                                  {canCompleteNow
                                    ? 'Eligible now (≥ start)'
                                    : `Wait (${formatRelativeTime(booking.startTime, now)})`}
                                </span>
                              </div>
                            ) : (
                              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                                {booking.status === 'Completed'
                                  ? 'Paid to wallet'
                                  : 'Slot reopened'}
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="card">
            <h3 style={{ margin: 0, fontSize: '1.05rem' }}>
              Your Skill Offers ({myOffers.length}) — Add Future Slots
            </h3>

            {myOffers.length === 0 ? (
              <div className="empty-state" style={{ padding: '1.5rem 1rem' }}>
                <GraduationCap size={24} />
                <h3>No skill offers published</h3>
                <p style={{ marginBottom: 0 }}>
                  Use the Create Skill Offer form to share a skill with your peers.
                </p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                {myOffers.map((offer) => {
                  const openSlots = getOpenFutureSlots(offer, now);
                  const stats = getOfferRatingStats(state, offer.id);
                  const draftVal =
                    addSlotDrafts[offer.id] ??
                    toDateTimeLocalValue(now + 2 * 60 * 60 * 1000);
                  const err = addSlotErrors[offer.id];

                  return (
                    <div
                      key={offer.id}
                      style={{
                        border: '1px solid var(--border)',
                        borderRadius: 'var(--radius-sm)',
                        padding: '0.85rem',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.55rem',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: '0.5rem',
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 700 }}>{offer.title}</div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                            {offer.category} · {offer.level} · {offer.duration} min ·{' '}
                            {offer.creditCost} cr ·{' '}
                            {stats.reviewCount > 0
                              ? `★ ${stats.averageRating.toFixed(1)} (${stats.reviewCount})`
                              : 'No ratings yet'}
                          </div>
                        </div>
                        <span
                          className={`badge ${
                            openSlots.length > 0
                              ? 'badge-completed'
                              : 'badge-fully-booked'
                          }`}
                        >
                          {openSlots.length} open future slot
                          {openSlots.length === 1 ? '' : 's'}
                        </span>
                      </div>

                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', alignItems: 'center' }}>
                        <label
                          htmlFor={`add-slot-${offer.id}`}
                          style={{ fontSize: '0.78rem', fontWeight: 600 }}
                        >
                          Add future slot:
                        </label>
                        <input
                          id={`add-slot-${offer.id}`}
                          type="datetime-local"
                          className="input"
                          style={{ width: 'auto', padding: '0.35rem 0.55rem', fontSize: '0.8rem' }}
                          value={draftVal}
                          onChange={(e) => {
                            setAddSlotDrafts((prev) => ({
                              ...prev,
                              [offer.id]: e.target.value,
                            }));
                            setAddSlotErrors((prev) => {
                              const next = { ...prev };
                              delete next[offer.id];
                              return next;
                            });
                          }}
                        />
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => {
                            const ts = new Date(draftVal).getTime();
                            if (!Number.isFinite(ts) || ts <= Date.now()) {
                              setAddSlotErrors((prev) => ({
                                ...prev,
                                [offer.id]: 'Please pick a valid future date & time.',
                              }));
                              return;
                            }
                            const ok = onAddSlotToOffer(offer.id, ts);
                            if (ok) {
                              setAddSlotDrafts((prev) => ({
                                ...prev,
                                [offer.id]: toDateTimeLocalValue(
                                  ts + 2 * 60 * 60 * 1000,
                                ),
                              }));
                            }
                          }}
                        >
                          <CalendarPlus size={14} />
                          Add Slot
                        </button>
                      </div>
                      {err && <div className="inline-error">{err}</div>}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
