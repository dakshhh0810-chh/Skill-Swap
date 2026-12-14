import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  RotateCcw,
  X,
} from 'lucide-react';
import { HeaderBar, type ActiveTab } from './components/HeaderBar';
import { LandingHero } from './components/LandingHero';
import { MarketplaceView } from './components/MarketplaceView';
import { MentorDeskView } from './components/MentorDeskView';
import { MySessionsView } from './components/MySessionsView';
import { OpeningSplash } from './components/OpeningSplash';
import { WalletView } from './components/WalletView';
import {
  addSlotToOffer,
  bookSession,
  cancelSession,
  completeSession,
  createOffer,
  getActiveBookedCount,
  getMemberBalance,
  getMemberName,
  getWalletReconciliation,
  loadStateFromStorage,
  rateSession,
  resetDemoData,
  saveStateToStorage,
  setActiveMember,
} from './services/skillSwapService';
import type {
  SessionBooking,
  SessionDuration,
  SkillLevel,
  SkillSwapState,
} from './types/domain';
import { formatTimeRange } from './utils/formatters';

interface FeedbackBanner {
  type: 'success' | 'error' | 'info';
  text: string;
}

export function App() {
  const [state, setState] = useState<SkillSwapState>(() => loadStateFromStorage());
  const [activeTab, setActiveTab] = useState<ActiveTab>('marketplace');
  const [now, setNow] = useState<number>(() => Date.now());
  const [banner, setBanner] = useState<FeedbackBanner | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<SessionBooking | null>(
    null,
  );
  const [showResetModal, setShowResetModal] = useState(false);
  const [showSplash, setShowSplash] = useState(true);

  // Real-time clock tick every second
  useEffect(() => {
    const id = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const commitState = (nextState: SkillSwapState) => {
    saveStateToStorage(nextState);
    setState(nextState);
  };

  const activeMember =
    state.members.find((m) => m.id === state.activeMemberId) ?? state.members[0];
  const activeBalance = getMemberBalance(state, activeMember.id);
  const activeBookedCount = getActiveBookedCount(state, activeMember.id);
  const teachingOffersCount = state.offers.filter(
    (o) => o.mentorId === activeMember.id,
  ).length;
  const mentorPendingCount = state.sessions.filter(
    (s) => s.mentorId === activeMember.id && s.status === 'Booked',
  ).length;
  const reconciliation = getWalletReconciliation(state, activeMember.id);

  const handleSwitchMember = (memberId: string) => {
    const res = setActiveMember(state, memberId);
    if (res.ok) {
      commitState(res.state);
      setBanner({ type: 'info', text: res.message });
    } else {
      setBanner({ type: 'error', text: res.error });
    }
  };

  const handleConfirmReset = () => {
    const currentNow = Date.now();
    const fresh = resetDemoData(currentNow);
    setNow(currentNow);
    setState(fresh);
    setShowResetModal(false);
    setConfirmedBooking(null);
    setBanner({
      type: 'success',
      text: 'Demo data reset! Restored initial members, 14 offers, slots, bookings, and reconciled ledgers.',
    });
  };

  const handleBookSlot = (offerId: string, slotId: string) => {
    const currentNow = Date.now();
    setNow(currentNow);
    const res = bookSession(state, {
      learnerId: activeMember.id,
      offerId,
      slotId,
      now: currentNow,
    });
    if (res.ok) {
      commitState(res.state);
      setConfirmedBooking(res.booking);
      setBanner({ type: 'success', text: res.message });
    } else {
      setBanner({ type: 'error', text: res.error });
    }
  };

  const handleCancelSession = (bookingId: string) => {
    const currentNow = Date.now();
    setNow(currentNow);
    const res = cancelSession(state, {
      memberId: activeMember.id,
      bookingId,
      now: currentNow,
    });
    if (res.ok) {
      commitState(res.state);
      setBanner({ type: 'success', text: res.message });
    } else {
      setBanner({ type: 'error', text: res.error });
    }
  };

  const handleRateSession = (
    bookingId: string,
    stars: number,
    note: string,
  ): boolean => {
    const currentNow = Date.now();
    const res = rateSession(state, {
      learnerId: activeMember.id,
      bookingId,
      stars,
      note,
      now: currentNow,
    });
    if (res.ok) {
      commitState(res.state);
      setBanner({ type: 'success', text: res.message });
      return true;
    }
    setBanner({ type: 'error', text: res.error });
    return false;
  };

  const handleCreateOffer = (payload: {
    title: string;
    description: string;
    category: string;
    level: SkillLevel;
    duration: SessionDuration;
    creditCost: number;
    slotStartTimes: number[];
  }): boolean => {
    const currentNow = Date.now();
    setNow(currentNow);
    const res = createOffer(state, {
      mentorId: activeMember.id,
      ...payload,
      now: currentNow,
    });
    if (res.ok) {
      commitState(res.state);
      setBanner({ type: 'success', text: res.message });
      return true;
    }
    setBanner({ type: 'error', text: res.error });
    return false;
  };

  const handleAddSlotToOffer = (offerId: string, startTime: number): boolean => {
    const currentNow = Date.now();
    setNow(currentNow);
    const res = addSlotToOffer(state, {
      mentorId: activeMember.id,
      offerId,
      startTime,
      now: currentNow,
    });
    if (res.ok) {
      commitState(res.state);
      setBanner({ type: 'success', text: res.message });
      return true;
    }
    setBanner({ type: 'error', text: res.error });
    return false;
  };

  const handleCompleteSession = (bookingId: string) => {
    const currentNow = Date.now();
    setNow(currentNow);
    const res = completeSession(state, {
      mentorId: activeMember.id,
      bookingId,
      now: currentNow,
    });
    if (res.ok) {
      commitState(res.state);
      setBanner({ type: 'success', text: res.message });
    } else {
      setBanner({ type: 'error', text: res.error });
    }
  };

  return (
    <div className="app-shell">
      {showSplash && <OpeningSplash onDone={() => setShowSplash(false)} />}
      <HeaderBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        members={state.members}
        activeMember={activeMember}
        activeBalance={activeBalance}
        activeBookedCount={activeBookedCount}
        mentorPendingCount={mentorPendingCount}
        onSwitchMember={handleSwitchMember}
        onRequestReset={() => setShowResetModal(true)}
        now={now}
      />

      <main className="main-content">
        <LandingHero
          members={state.members}
          activeMember={activeMember}
          activeBalance={activeBalance}
          activeBookedCount={activeBookedCount}
          teachingOffersCount={teachingOffersCount}
          isReconciled={reconciliation.isReconciled}
          onSwitchMember={handleSwitchMember}
        />

        {banner && (
          <div
            className={`alert alert-${banner.type}`}
            role={banner.type === 'error' ? 'alert' : 'status'}
          >
            <div className="alert-content">
              {banner.type === 'error' ? (
                <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
              ) : (
                <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 2 }} />
              )}
              <span>{banner.text}</span>
            </div>
            <button
              type="button"
              className="alert-close"
              onClick={() => setBanner(null)}
              aria-label="Dismiss notification"
            >
              <X size={16} />
            </button>
          </div>
        )}

        <div key={activeTab} className="tab-stage">
          {activeTab === 'marketplace' && (
            <MarketplaceView
              state={state}
              now={now}
              onBookSlot={handleBookSlot}
            />
          )}

          {activeTab === 'wallet' && (
            <WalletView state={state} activeMember={activeMember} />
          )}

          {activeTab === 'sessions' && (
            <MySessionsView
              state={state}
              activeMember={activeMember}
              now={now}
              onCancelSession={handleCancelSession}
              onRateSession={handleRateSession}
            />
          )}

          {activeTab === 'mentor' && (
            <MentorDeskView
              state={state}
              activeMember={activeMember}
              now={now}
              onCreateOffer={handleCreateOffer}
              onAddSlotToOffer={handleAddSlotToOffer}
              onCompleteSession={handleCompleteSession}
            />
          )}
        </div>
      </main>

      {/* Booking Confirmation Modal */}
      {confirmedBooking && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="booking-confirm-title"
          onClick={() => setConfirmedBooking(null)}
        >
          <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <CheckCircle2 size={24} color="var(--success)" />
                <div>
                  <h3 id="booking-confirm-title" style={{ margin: 0 }}>
                    Session Booked!
                  </h3>
                  <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                    Booking ID:{' '}
                    <strong className="mono">{confirmedBooking.bookingId}</strong>
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setConfirmedBooking(null)}
                aria-label="Close confirmation"
              >
                <X size={16} />
              </button>
            </div>

            <div
              style={{
                background: 'var(--surface-muted)',
                borderRadius: 'var(--radius-sm)',
                padding: '0.9rem',
                fontSize: '0.88rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.4rem',
                marginBottom: '1rem',
              }}
            >
              <div>
                <strong>Skill:</strong> {confirmedBooking.offerTitle}
              </div>
              <div>
                <strong>Mentor:</strong>{' '}
                {getMemberName(state, confirmedBooking.mentorId)}
              </div>
              <div>
                <strong>Time:</strong>{' '}
                {formatTimeRange(
                  confirmedBooking.startTime,
                  confirmedBooking.endTime,
                )}
              </div>
              <div>
                <strong>Credits Deducted:</strong>{' '}
                <span className="mono">-{confirmedBooking.creditCost} credits</span>{' '}
                (held until mentor marks Completed)
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setConfirmedBooking(null)}
              >
                Keep Browsing
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setConfirmedBooking(null);
                  setActiveTab('sessions');
                }}
              >
                View in My Sessions
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reset Demo Data Confirmation Modal */}
      {showResetModal && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-confirm-title"
          onClick={() => setShowResetModal(false)}
        >
          <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <RotateCcw size={22} color="var(--danger)" />
                <h3 id="reset-confirm-title" style={{ margin: 0 }}>
                  Reset Demo Data?
                </h3>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setShowResetModal(false)}
                aria-label="Close reset dialog"
              >
                <X size={16} />
              </button>
            </div>

            <p style={{ marginTop: 0, fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
              This will clear any bookings, offers, ratings, and ledger changes saved in{' '}
              <code>localStorage</code> and restore the original 5 demo students, 14
              skill offers, and reconciled time-credit ledgers.
            </p>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setShowResetModal(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={handleConfirmReset}
              >
                Yes, Restore Demo Data
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
