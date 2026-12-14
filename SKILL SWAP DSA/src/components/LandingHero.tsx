import { CheckCircle2, Sparkles, UserCheck } from 'lucide-react';
import { MAX_ACTIVE_BOOKINGS, STUDENT_ROLL_NUMBER } from '../config/constants';
import type { Member } from '../types/domain';

interface LandingHeroProps {
  members: Member[];
  activeMember: Member;
  activeBalance: number;
  activeBookedCount: number;
  teachingOffersCount: number;
  isReconciled: boolean;
  onSwitchMember: (memberId: string) => void;
}

export function LandingHero({
  members,
  activeMember,
  activeBalance,
  activeBookedCount,
  teachingOffersCount,
  isReconciled,
  onSwitchMember,
}: LandingHeroProps) {
  return (
    <section className="landing-hero" aria-label="SkillSwap overview and member switcher">
      <div>
        <div className="hero-eyebrow">
          <Sparkles size={14} />
          Zero-Login Peer Learning Economy
        </div>
        <h2 className="hero-title">
          Exchange skills with campus peers using fair time-credits.
        </h2>
        <p className="hero-desc">
          Every student starts with <strong>10 credits</strong>. Book 30 or 60-minute
          peer sessions (1–5 credits), earn credits only when your mentored sessions
          complete, and track every movement in your reconciled ledger.
        </p>

        <div className="hero-roll-banner">
          <span>Submitted by Roll Number:</span>
          <span className="hero-roll-value">{STUDENT_ROLL_NUMBER}</span>
        </div>
      </div>

      <div className="quick-switcher-panel">
        <p className="quick-switcher-title">
          <UserCheck size={13} style={{ verticalAlign: '-2px', marginRight: 5 }} />
          Quick Demo Member Switcher
        </p>

        <div className="member-pills" role="group" aria-label="Switch demo student">
          {members.map((member) => {
            const isActive = member.id === activeMember.id;
            return (
              <button
                key={member.id}
                type="button"
                className={`member-pill ${isActive ? 'active' : ''}`}
                onClick={() => onSwitchMember(member.id)}
                aria-pressed={isActive}
              >
                <span
                  className="avatar-dot"
                  style={{ backgroundColor: member.accentColor }}
                >
                  {member.initials}
                </span>
                {member.name.split(' ')[0]}
              </button>
            );
          })}
        </div>

        <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
          <strong style={{ color: 'var(--text)' }}>{activeMember.name}</strong> ·{' '}
          {activeMember.major} ({activeMember.year})
          <div style={{ fontSize: '0.8rem', marginTop: '0.15rem' }}>
            {activeMember.bio}
          </div>
        </div>

        <div className="member-snapshot">
          <span>
            Wallet: <strong>{activeBalance} credits</strong>
          </span>
          <span>
            Active Bookings:{' '}
            <strong>
              {activeBookedCount}/{MAX_ACTIVE_BOOKINGS}
            </strong>
          </span>
          <span>
            Teaching Offers: <strong>{teachingOffersCount}</strong>
          </span>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.25rem',
              color: isReconciled ? 'var(--success)' : 'var(--danger)',
              fontWeight: 600,
            }}
          >
            <CheckCircle2 size={14} />
            {isReconciled ? 'Ledger Reconciled' : 'Drift Detected'}
          </span>
        </div>
      </div>
    </section>
  );
}
