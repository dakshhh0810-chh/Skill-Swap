import {
  BookOpen,
  CalendarCheck,
  Clock,
  GraduationCap,
  RotateCcw,
  Store,
  Wallet,
} from 'lucide-react';
import { STUDENT_ROLL_NUMBER } from '../config/constants';
import type { Member } from '../types/domain';
import { formatLiveClock } from '../utils/formatters';

export type ActiveTab = 'marketplace' | 'wallet' | 'sessions' | 'mentor';

interface HeaderBarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  members: Member[];
  activeMember: Member;
  activeBalance: number;
  activeBookedCount: number;
  mentorPendingCount: number;
  onSwitchMember: (memberId: string) => void;
  onRequestReset: () => void;
  now: number;
}

export function HeaderBar({
  activeTab,
  onSelectTab,
  members,
  activeMember,
  activeBalance,
  activeBookedCount,
  mentorPendingCount,
  onSwitchMember,
  onRequestReset,
  now,
}: HeaderBarProps) {
  return (
    <header className="top-header">
      <div className="header-inner">
        <div className="header-top-row">
          <div className="brand-group">
            <div className="brand-logo" aria-hidden="true">
              <BookOpen size={20} />
            </div>
            <div>
              <h1 className="brand-title">
                SkillSwap
                <span className="roll-pill" title="Student Roll Number">
                  Roll No: {STUDENT_ROLL_NUMBER}
                </span>
              </h1>
              <p className="brand-subtitle">
                Peer Skill Exchange &amp; Time-Credit Platform
              </p>
            </div>
          </div>

          <div className="header-controls">
            <div
              className="clock-pill"
              title="Real-time clock used for past slots, session start times, and 2-hour cancellation windows"
            >
              <Clock size={14} />
              <span>{formatLiveClock(now)}</span>
            </div>

            <div className="switcher-box">
              <label htmlFor="demo-member-switcher" className="switcher-label">
                Active Student:
              </label>
              <select
                id="demo-member-switcher"
                className="switcher-select"
                value={activeMember.id}
                onChange={(e) => onSwitchMember(e.target.value)}
              >
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.major})
                  </option>
                ))}
              </select>
              <span className="header-credit-chip" title="Current credit balance">
                {activeBalance} cr
              </span>
            </div>

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onRequestReset}
              title="Restore initial demo offers, slots, bookings, and ledgers"
            >
              <RotateCcw size={14} />
              Reset Demo Data
            </button>
          </div>
        </div>

        <nav className="nav-tabs" aria-label="Primary navigation">
          <button
            type="button"
            className={`nav-tab ${activeTab === 'marketplace' ? 'active' : ''}`}
            onClick={() => onSelectTab('marketplace')}
          >
            <Store size={16} />
            Skill Marketplace
          </button>

          <button
            type="button"
            className={`nav-tab ${activeTab === 'wallet' ? 'active' : ''}`}
            onClick={() => onSelectTab('wallet')}
          >
            <Wallet size={16} />
            Credit Wallet
            <span className="nav-badge">{activeBalance} cr</span>
          </button>

          <button
            type="button"
            className={`nav-tab ${activeTab === 'sessions' ? 'active' : ''}`}
            onClick={() => onSelectTab('sessions')}
          >
            <CalendarCheck size={16} />
            My Sessions
            <span className="nav-badge">{activeBookedCount}/3</span>
          </button>

          <button
            type="button"
            className={`nav-tab ${activeTab === 'mentor' ? 'active' : ''}`}
            onClick={() => onSelectTab('mentor')}
          >
            <GraduationCap size={16} />
            Mentor Desk
            {mentorPendingCount > 0 && (
              <span className="nav-badge">{mentorPendingCount}</span>
            )}
          </button>
        </nav>
      </div>
    </header>
  );
}
