import { useMemo, useState } from 'react';
import {
  CalendarCheck,
  CheckCircle2,
  Clock,
  Lock,
  Star,
  XCircle,
} from 'lucide-react';
import { TWO_HOURS_MS } from '../config/constants';
import { getMemberName } from '../services/skillSwapService';
import type { Member, SessionStatus, SkillSwapState } from '../types/domain';
import { formatRelativeTime, formatTimeRange } from '../utils/formatters';

interface MySessionsViewProps {
  state: SkillSwapState;
  activeMember: Member;
  now: number;
  onCancelSession: (bookingId: string) => void;
  onRateSession: (bookingId: string, stars: number, note: string) => boolean;
}

export function MySessionsView({
  state,
  activeMember,
  now,
  onCancelSession,
  onRateSession,
}: MySessionsViewProps) {
  const [statusFilter, setStatusFilter] = useState<'All' | SessionStatus>('All');
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [draftStars, setDraftStars] = useState<Record<string, number>>({});
  const [draftNotes, setDraftNotes] = useState<Record<string, string>>({});

  const mySessions = useMemo(() => {
    return state.sessions
      .filter((s) => s.learnerId === activeMember.id)
      .filter((s) => (statusFilter === 'All' ? true : s.status === statusFilter))
      .sort((a, b) => {
        // Put Booked upcoming first, then by startTime descending
        if (a.status === 'Booked' && b.status !== 'Booked') return -1;
        if (a.status !== 'Booked' && b.status === 'Booked') return 1;
        return b.startTime - a.startTime;
      });
  }, [state.sessions, activeMember.id, statusFilter]);

  const activeCount = state.sessions.filter(
    (s) => s.learnerId === activeMember.id && s.status === 'Booked',
  ).length;

  return (
    <section aria-label="My Sessions">
      <div className="section-header">
        <div>
          <h2 className="section-title">
            My Sessions — {activeMember.name}
          </h2>
          <p className="section-subtitle">
            Track your booked, completed, and cancelled learning sessions. Active
            bookings: <strong>{activeCount}/3</strong>.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
          {(['All', 'Booked', 'Completed', 'Cancelled'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              className={`btn btn-sm ${
                statusFilter === tab ? 'btn-primary' : 'btn-secondary'
              }`}
              onClick={() => setStatusFilter(tab)}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {mySessions.length === 0 ? (
        <div className="empty-state">
          <CalendarCheck size={28} />
          <h3>
            {statusFilter === 'All'
              ? 'No learning sessions yet'
              : `No ${statusFilter.toLowerCase()} sessions`}
          </h3>
          <p>
            Head over to the Skill Marketplace to book a session with a peer mentor
            using your time-credits.
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          {mySessions.map((session) => {
            const mentorName = getMemberName(state, session.mentorId);
            const timeUntilStart = session.startTime - now;
            const isFullRefund = timeUntilStart >= TWO_HOURS_MS;
            const expectedRefund = isFullRefund
              ? session.creditCost
              : Math.floor(session.creditCost * 0.5);

            const statusBadgeClass =
              session.status === 'Booked'
                ? 'badge-booked'
                : session.status === 'Completed'
                  ? 'badge-completed'
                  : 'badge-cancelled';

            const currentStars = draftStars[session.bookingId] ?? 5;
            const currentNote = draftNotes[session.bookingId] ?? '';

            return (
              <article key={session.bookingId} className="card">
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'flex-start',
                    justifyContent: 'space-between',
                    gap: '0.75rem',
                  }}
                >
                  <div>
                    <div className="badge-row" style={{ marginBottom: '0.35rem' }}>
                      <span className="mono" style={{ fontWeight: 700, fontSize: '0.82rem' }}>
                        {session.bookingId}
                      </span>
                      <span className={`badge ${statusBadgeClass}`}>
                        {session.status}
                      </span>
                      <span className="cost-pill">{session.creditCost} cr</span>
                    </div>

                    <h3 style={{ margin: 0, fontSize: '1.05rem' }}>
                      {session.offerTitle}
                    </h3>
                    <div
                      style={{
                        marginTop: '0.25rem',
                        fontSize: '0.86rem',
                        color: 'var(--text-secondary)',
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: '0.75rem',
                      }}
                    >
                      <span>
                        Mentor: <strong>{mentorName}</strong>
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <Clock size={14} />
                        {formatTimeRange(session.startTime, session.endTime)} (
                        {formatRelativeTime(session.startTime, now)})
                      </span>
                    </div>
                  </div>

                  {session.status === 'Booked' && (
                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'flex-end',
                        gap: '0.45rem',
                      }}
                    >
                      <span
                        className={`slot-window-tag ${
                          isFullRefund ? 'tag-standard' : 'tag-soon'
                        }`}
                      >
                        {isFullRefund
                          ? `≥2h away · 100% refund (${expectedRefund} cr)`
                          : `<2h window · 50% floor refund (${expectedRefund} cr)`}
                      </span>

                      {confirmCancelId === session.bookingId ? (
                        <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => {
                              onCancelSession(session.bookingId);
                              setConfirmCancelId(null);
                            }}
                          >
                            Confirm Cancel (+{expectedRefund} cr)
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => setConfirmCancelId(null)}
                          >
                            Keep
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-danger-outline btn-sm"
                          onClick={() => setConfirmCancelId(session.bookingId)}
                        >
                          <XCircle size={14} />
                          Cancel Session
                        </button>
                      )}
                    </div>
                  )}

                  {session.status === 'Cancelled' && (
                    <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                      Refunded:{' '}
                      <strong className="mono">
                        +{session.refundAmount ?? 0} cr
                      </strong>
                    </div>
                  )}
                </div>

                {session.status === 'Completed' && (
                  <div
                    style={{
                      borderTop: '1px solid var(--border)',
                      paddingTop: '0.75rem',
                    }}
                  >
                    {session.rating ? (
                      <div
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '0.5rem',
                          background: 'var(--surface-muted)',
                          padding: '0.6rem 0.8rem',
                          borderRadius: 'var(--radius-sm)',
                        }}
                      >
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <span style={{ color: '#f59e0b', fontWeight: 700 }}>
                              {'★'.repeat(session.rating.stars)}
                              {'☆'.repeat(5 - session.rating.stars)}
                            </span>
                            <strong>{session.rating.stars}/5</strong>
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4,
                                fontSize: '0.75rem',
                                color: 'var(--success)',
                                fontWeight: 600,
                              }}
                            >
                              <Lock size={12} />
                              Rating Submitted
                            </span>
                          </div>
                          {session.rating.note && (
                            <p
                              style={{
                                margin: '0.25rem 0 0',
                                fontSize: '0.84rem',
                                color: 'var(--text-secondary)',
                              }}
                            >
                              “{session.rating.note}”
                            </p>
                          )}
                        </div>
                      </div>
                    ) : (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          const ok = onRateSession(
                            session.bookingId,
                            currentStars,
                            currentNote,
                          );
                          if (ok) {
                            setDraftNotes((prev) => {
                              const next = { ...prev };
                              delete next[session.bookingId];
                              return next;
                            });
                          }
                        }}
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          alignItems: 'center',
                          gap: '0.65rem',
                          background: 'var(--primary-soft)',
                          padding: '0.75rem',
                          borderRadius: 'var(--radius-sm)',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                          <span style={{ fontSize: '0.84rem', fontWeight: 700 }}>
                            Rate session:
                          </span>
                          <div className="star-picker" role="group" aria-label="Star rating">
                            {[1, 2, 3, 4, 5].map((starVal) => (
                              <button
                                key={starVal}
                                type="button"
                                className={`star-btn ${
                                  starVal <= currentStars ? 'filled' : ''
                                }`}
                                onClick={() =>
                                  setDraftStars((prev) => ({
                                    ...prev,
                                    [session.bookingId]: starVal,
                                  }))
                                }
                                aria-label={`Rate ${starVal} star${starVal > 1 ? 's' : ''}`}
                              >
                                <Star
                                  size={18}
                                  fill={starVal <= currentStars ? '#f59e0b' : 'none'}
                                />
                              </button>
                            ))}
                          </div>
                        </div>

                        <input
                          type="text"
                          className="input"
                          style={{ flex: '1 1 220px' }}
                          placeholder="Optional short note for mentor..."
                          aria-label="Optional rating note"
                          value={currentNote}
                          onChange={(e) =>
                            setDraftNotes((prev) => ({
                              ...prev,
                              [session.bookingId]: e.target.value,
                            }))
                          }
                        />

                        <button type="submit" className="btn btn-primary btn-sm">
                          <CheckCircle2 size={14} />
                          Submit Rating
                        </button>
                      </form>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
