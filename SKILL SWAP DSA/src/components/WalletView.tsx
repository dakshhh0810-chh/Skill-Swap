import { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  RefreshCw,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import { INITIAL_MEMBER_CREDITS } from '../config/constants';
import { getWalletReconciliation } from '../services/skillSwapService';
import type { LedgerEntryType, Member, SkillSwapState } from '../types/domain';
import { formatDateTime } from '../utils/formatters';

interface WalletViewProps {
  state: SkillSwapState;
  activeMember: Member;
}

export function WalletView({ state, activeMember }: WalletViewProps) {
  const [sortOrder, setSortOrder] = useState<'chronological' | 'newest'>('chronological');

  const reconciliation = useMemo(
    () => getWalletReconciliation(state, activeMember.id),
    [state, activeMember.id],
  );

  const memberEntries = useMemo(() => {
    const entries = state.ledger
      .filter((e) => e.memberId === activeMember.id)
      .sort((a, b) => a.timestamp - b.timestamp);

    let running = INITIAL_MEMBER_CREDITS;
    const withRunning = entries.map((entry) => {
      running += entry.amount;
      return { ...entry, runningBalance: running };
    });

    return sortOrder === 'newest' ? [...withRunning].reverse() : withRunning;
  }, [state.ledger, activeMember.id, sortOrder]);

  const totals = useMemo(() => {
    let earned = 0;
    let spent = 0;
    let refunded = 0;
    for (const e of memberEntries) {
      if (e.type === 'earning') earned += e.amount;
      if (e.type === 'booking') spent += Math.abs(e.amount);
      if (e.type === 'refund') refunded += e.amount;
    }
    return { earned, spent, refunded };
  }, [memberEntries]);

  const formatSigned = (amount: number) => {
    if (amount > 0) return `+${amount}`;
    return `${amount}`;
  };

  const typeLabel = (type: LedgerEntryType) => {
    if (type === 'booking') return 'Booking Debit';
    if (type === 'refund') return 'Cancellation Refund';
    return 'Mentor Earning';
  };

  return (
    <section aria-label="Credit Wallet">
      <div className="section-header">
        <div>
          <h2 className="section-title">Credit Wallet — {activeMember.name}</h2>
          <p className="section-subtitle">
            Every booking, refund, and completed mentor earning is recorded in this
            single-source-of-truth ledger.
          </p>
        </div>
      </div>

      <div className="reconcile-banner">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
          <ShieldCheck size={22} color="var(--success)" />
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.94rem' }}>
              Ledger Reconciliation:{' '}
              <span className="mono">
                {reconciliation.startingCredits} (start) +{' '}
                {reconciliation.netLedger >= 0
                  ? `+${reconciliation.netLedger}`
                  : reconciliation.netLedger}{' '}
                (net ledger) = {reconciliation.computedBalance} credits
              </span>
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              Invariant verified: balance always equals 10 + sum of ledger entries.
            </div>
          </div>
        </div>
        <span className="badge badge-completed">
          <CheckCircle2 size={13} />
          {reconciliation.isReconciled ? 'Reconciled ✓' : 'Mismatch'}
        </span>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Current Balance</div>
          <div className="stat-value" style={{ color: 'var(--primary)' }}>
            {reconciliation.computedBalance} cr
          </div>
          <div className="stat-hint">Available to spend on peer sessions</div>
        </div>

        <div className="stat-card">
          <div className="stat-label">Total Earned (Mentor)</div>
          <div className="stat-value" style={{ color: 'var(--success)' }}>
            +{totals.earned} cr
          </div>
          <div className="stat-hint">Credited only upon session completion</div>
        </div>

        <div className="stat-card">
          <div className="stat-label">Total Spent (Bookings)</div>
          <div className="stat-value" style={{ color: 'var(--danger)' }}>
            -{totals.spent} cr
          </div>
          <div className="stat-hint">Deducted immediately at booking time</div>
        </div>

        <div className="stat-card">
          <div className="stat-label">Total Refunded</div>
          <div className="stat-value" style={{ color: 'var(--info)' }}>
            +{totals.refunded} cr
          </div>
          <div className="stat-hint">100% ≥2h prior · 50% (floor) &lt;2h prior</div>
        </div>
      </div>

      <div className="section-header" style={{ marginTop: '0.5rem' }}>
        <h3 style={{ margin: 0, fontSize: '1.05rem' }}>
          Transaction Ledger ({memberEntries.length} entr
          {memberEntries.length === 1 ? 'y' : 'ies'})
        </h3>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <label htmlFor="ledger-order" className="field-label" style={{ margin: 0 }}>
            Order:
          </label>
          <select
            id="ledger-order"
            className="select"
            style={{ width: 'auto', padding: '0.35rem 0.6rem', fontSize: '0.82rem' }}
            value={sortOrder}
            onChange={(e) =>
              setSortOrder(e.target.value as 'chronological' | 'newest')
            }
          >
            <option value="chronological">Chronological (Oldest → Newest)</option>
            <option value="newest">Newest First</option>
          </select>
        </div>
      </div>

      {memberEntries.length === 0 ? (
        <div className="empty-state">
          <Wallet size={28} />
          <h3>No transactions yet</h3>
          <p>
            {activeMember.name} still has the initial {INITIAL_MEMBER_CREDITS} credits
            with no bookings, refunds, or mentor earnings yet.
          </p>
        </div>
      ) : (
        <div className="table-card">
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date &amp; Time</th>
                  <th>Type</th>
                  <th>Booking ID</th>
                  <th>Skill &amp; Details</th>
                  <th>Credits</th>
                  <th>Running Balance</th>
                </tr>
              </thead>
              <tbody>
                {memberEntries.map((entry) => {
                  const amountClass =
                    entry.amount > 0
                      ? 'amount-pos'
                      : entry.amount < 0
                        ? 'amount-neg'
                        : 'amount-zero';

                  return (
                    <tr key={entry.id}>
                      <td style={{ whiteSpace: 'nowrap', color: 'var(--text-secondary)' }}>
                        {formatDateTime(entry.timestamp)}
                      </td>
                      <td>
                        <span
                          className={`badge ${
                            entry.type === 'booking'
                              ? 'badge-booked'
                              : entry.type === 'refund'
                                ? 'badge-own'
                                : 'badge-completed'
                          }`}
                        >
                          {entry.type === 'booking' && <ArrowUpRight size={12} />}
                          {entry.type === 'refund' && <RefreshCw size={12} />}
                          {entry.type === 'earning' && <ArrowDownLeft size={12} />}
                          {typeLabel(entry.type)}
                        </span>
                      </td>
                      <td className="mono" style={{ fontWeight: 600 }}>
                        {entry.bookingId}
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{entry.offerTitle}</div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                          {entry.note}
                        </div>
                      </td>
                      <td className={amountClass}>
                        {formatSigned(entry.amount)} cr
                      </td>
                      <td className="mono" style={{ fontWeight: 700 }}>
                        {entry.runningBalance} cr
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
