import { useCallback, useEffect, useRef, useState } from 'react';
import { BookOpen, Sparkles } from 'lucide-react';
import { STUDENT_ROLL_NUMBER } from '../config/constants';

interface OpeningSplashProps {
  onDone: () => void;
}

export function OpeningSplash({ onDone }: OpeningSplashProps) {
  const [exiting, setExiting] = useState(false);
  const dismissedRef = useRef(false);

  const triggerExit = useCallback(
    (fast = false) => {
      if (dismissedRef.current) return;
      dismissedRef.current = true;
      setExiting(true);
      window.setTimeout(onDone, fast ? 260 : 450);
    },
    [onDone],
  );

  useEffect(() => {
    const autoTimer = window.setTimeout(() => {
      triggerExit(false);
    }, 1150);

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        triggerExit(true);
      }
    };
    window.addEventListener('keydown', handleKey);

    return () => {
      window.clearTimeout(autoTimer);
      window.removeEventListener('keydown', handleKey);
    };
  }, [triggerExit]);

  return (
    <div
      className={`opening-splash ${exiting ? 'is-exiting' : ''}`}
      onClick={() => triggerExit(true)}
      role="status"
      aria-label="Loading SkillSwap"
    >
      <div className="splash-orb splash-orb-lavender" aria-hidden="true" />
      <div className="splash-orb splash-orb-mint" aria-hidden="true" />
      <div className="splash-orb splash-orb-peach" aria-hidden="true" />

      <div className="splash-card">
        <div className="splash-logo-wrap" aria-hidden="true">
          <div className="splash-logo">
            <BookOpen size={30} />
          </div>
          <span className="splash-sparkle">
            <Sparkles size={15} />
          </span>
        </div>

        <h1 className="splash-title">SkillSwap</h1>
        <p className="splash-subtitle">
          Peer Skill Exchange &amp; Time-Credit Platform
        </p>

        <div className="splash-roll-badge">
          Roll No: <span>{STUDENT_ROLL_NUMBER}</span>
        </div>

        <div className="splash-progress-track" aria-hidden="true">
          <div className="splash-progress-bar" />
        </div>

        <span className="splash-skip-hint">Click anywhere to enter</span>
      </div>
    </div>
  );
}
