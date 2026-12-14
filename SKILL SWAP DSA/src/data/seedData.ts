import { INITIAL_MEMBER_CREDITS } from '../config/constants';
import type {
  LedgerEntry,
  Member,
  SessionBooking,
  SkillOffer,
  SkillSwapState,
  TimeSlot,
} from '../types/domain';

const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

export const SEED_MEMBERS: Member[] = [
  {
    id: 'aarav',
    name: 'Aarav Sharma',
    major: 'Computer Science',
    year: 'Junior',
    initials: 'AS',
    accentColor: '#6f4e37',
    bio: 'Full-stack builder & competitive programmer helping peers crack React and DSA.',
  },
  {
    id: 'priya',
    name: 'Priya Nair',
    major: 'Human-Computer Interaction',
    year: 'Senior',
    initials: 'PN',
    accentColor: '#2d8a6e',
    bio: 'Product designer obsessed with clean typography, Figma systems, and accessible UI.',
  },
  {
    id: 'rohan',
    name: 'Rohan Verma',
    major: 'Audio Engineering & Media',
    year: 'Sophomore',
    initials: 'RV',
    accentColor: '#c46d3b',
    bio: 'Acoustic guitarist and bedroom producer teaching practical theory and DAW workflows.',
  },
  {
    id: 'meera',
    name: 'Meera Iyer',
    major: 'Linguistics & Literature',
    year: 'Senior',
    initials: 'MI',
    accentColor: '#b44b7d',
    bio: 'Polyglot and writing tutor specializing in Spanish conversation and research clarity.',
  },
  {
    id: 'kabir',
    name: 'Kabir Mehta',
    major: 'Applied Math & Data Science',
    year: 'Junior',
    initials: 'KM',
    accentColor: '#4778b8',
    bio: 'ML research intern breaking down linear algebra, Python pandas, and DevOps basics.',
  },
];

function slotId(offerNum: number, idx: number): string {
  return `slot-${offerNum}-${idx}`;
}

export function createSeedState(now: number = Date.now()): SkillSwapState {
  // Round base anchor slightly? Keep exact `now` so relative boundaries (+55m, -25m, +5h) are always accurate.
  const makeSlot = (
    offerId: string,
    offerNum: number,
    idx: number,
    offsetMs: number,
    durationMins: 30 | 60,
    bookedByMemberId: string | null = null,
    bookingId: string | null = null,
  ): TimeSlot => {
    const startTime = now + offsetMs;
    return {
      id: slotId(offerNum, idx),
      offerId,
      startTime,
      endTime: startTime + durationMins * MINUTE_MS,
      bookedByMemberId,
      bookingId,
    };
  };

  const offers: SkillOffer[] = [
    {
      id: 'offer-1',
      title: 'React Hooks & State Architecture',
      description:
        'Master custom hooks, useReducer patterns, and avoiding stale closures in modern React apps.',
      category: 'Programming',
      level: 'Intermediate',
      duration: 60,
      creditCost: 3,
      mentorId: 'aarav',
      createdAt: now - 10 * DAY_MS,
      slots: [
        makeSlot('offer-1', 1, 1, -3 * DAY_MS, 60, 'priya', 'BK-1001'),
        makeSlot('offer-1', 1, 2, -2 * DAY_MS, 60, 'rohan', 'BK-1002'),
        makeSlot('offer-1', 1, 3, -2 * HOUR_MS, 60), // past unbooked slot (blocked)
        makeSlot('offer-1', 1, 4, 45 * MINUTE_MS, 60), // < 2h upcoming
        makeSlot('offer-1', 1, 5, 4 * HOUR_MS, 60),
        makeSlot('offer-1', 1, 6, 1 * DAY_MS + 2 * HOUR_MS, 60),
        makeSlot('offer-1', 1, 7, 3 * DAY_MS, 60),
      ],
    },
    {
      id: 'offer-2',
      title: 'DSA: Dynamic Programming Patterns',
      description:
        'Turn brute-force recursion into memoized and bottom-up DP solutions step by step.',
      category: 'Programming',
      level: 'Advanced',
      duration: 60,
      creditCost: 4,
      mentorId: 'aarav',
      createdAt: now - 9 * DAY_MS,
      slots: [
        makeSlot('offer-2', 2, 1, -25 * MINUTE_MS, 60, 'priya', 'BK-1007'), // ongoing -> completable
        makeSlot('offer-2', 2, 2, 75 * MINUTE_MS, 60), // < 2h upcoming
        makeSlot('offer-2', 2, 3, 6 * HOUR_MS, 60),
        makeSlot('offer-2', 2, 4, 2 * DAY_MS + 3 * HOUR_MS, 60),
        makeSlot('offer-2', 2, 5, 5 * DAY_MS, 60),
      ],
    },
    {
      id: 'offer-3',
      title: 'Figma Auto-Layout & Design Systems',
      description:
        'Build responsive component libraries with tokens, variants, and clean Auto-Layout constraints.',
      category: 'Design',
      level: 'Intermediate',
      duration: 60,
      creditCost: 4,
      mentorId: 'priya',
      createdAt: now - 8 * DAY_MS,
      slots: [
        makeSlot('offer-3', 3, 1, -2 * DAY_MS, 60, 'aarav', 'BK-1003'),
        makeSlot('offer-3', 3, 2, 55 * MINUTE_MS, 60), // overlaps BK-1008 for aarav if attempted (other learner can book)
        makeSlot('offer-3', 3, 3, 3 * HOUR_MS, 60),
        makeSlot('offer-3', 3, 4, 2 * DAY_MS, 60),
        makeSlot('offer-3', 3, 5, 4 * DAY_MS + 4 * HOUR_MS, 60),
      ],
    },
    {
      id: 'offer-4',
      title: 'UI Typography & Hierarchy Critique',
      description:
        'Bring a project screen or portfolio piece for live feedback on type scale, spacing, and contrast.',
      category: 'Design',
      level: 'Beginner',
      duration: 30,
      creditCost: 2,
      mentorId: 'priya',
      createdAt: now - 7 * DAY_MS,
      slots: [
        makeSlot('offer-4', 4, 1, 55 * MINUTE_MS, 30, 'aarav', 'BK-1008'), // booked within 2h
        makeSlot('offer-4', 4, 2, 95 * MINUTE_MS, 30), // < 2h open
        makeSlot('offer-4', 4, 3, 1 * DAY_MS + 5 * HOUR_MS, 30),
        makeSlot('offer-4', 4, 4, 3 * DAY_MS + 1 * HOUR_MS, 30),
      ],
    },
    {
      id: 'offer-5',
      title: 'Acoustic Guitar Fingerpicking Basics',
      description:
        'Learn Travis picking fundamentals, thumb independence, and smooth chord transitions.',
      category: 'Music',
      level: 'Beginner',
      duration: 30,
      creditCost: 2,
      mentorId: 'rohan',
      createdAt: now - 7 * DAY_MS,
      slots: [
        makeSlot('offer-5', 5, 1, -1 * DAY_MS, 30, 'meera', 'BK-1004'),
        makeSlot('offer-5', 5, 2, 40 * MINUTE_MS, 30), // < 2h open
        makeSlot('offer-5', 5, 3, 5 * HOUR_MS, 30), // overlaps BK-1009 for aarav!
        makeSlot('offer-5', 5, 4, 2 * DAY_MS + 2 * HOUR_MS, 30),
        makeSlot('offer-5', 5, 5, 6 * DAY_MS, 30),
      ],
    },
    {
      id: 'offer-6',
      title: 'Music Theory & Chord Progressions',
      description:
        'Understand modal interchange, seventh chords, and how to write memorable progressions.',
      category: 'Music',
      level: 'Intermediate',
      duration: 60,
      creditCost: 3,
      mentorId: 'rohan',
      createdAt: now - 6 * DAY_MS,
      slots: [
        makeSlot('offer-6', 6, 1, 5 * HOUR_MS, 60, 'aarav', 'BK-1009'), // booked > 2h
        makeSlot('offer-6', 6, 2, 8 * HOUR_MS, 60),
        makeSlot('offer-6', 6, 3, 1 * DAY_MS + 6 * HOUR_MS, 60),
        makeSlot('offer-6', 6, 4, 4 * DAY_MS, 60),
      ],
    },
    {
      id: 'offer-7',
      title: 'Conversational Spanish for Beginners',
      description:
        'Practice everyday greetings, ordering, travel phrases, and natural pronunciation.',
      category: 'Languages',
      level: 'Beginner',
      duration: 30,
      creditCost: 2,
      mentorId: 'meera',
      createdAt: now - 6 * DAY_MS,
      slots: [
        makeSlot('offer-7', 7, 1, -1 * DAY_MS, 30, 'kabir', 'BK-1005'),
        makeSlot('offer-7', 7, 2, 50 * MINUTE_MS, 30), // overlaps BK-1008 for aarav!
        makeSlot('offer-7', 7, 3, 3 * HOUR_MS + 30 * MINUTE_MS, 30),
        makeSlot('offer-7', 7, 4, 2 * DAY_MS + 4 * HOUR_MS, 30),
      ],
    },
    {
      id: 'offer-8',
      title: 'Academic Essay & Research Abstract Polishing',
      description:
        'Tighten thesis statements, structure arguments logically, and trim wordy prose.',
      category: 'Academics',
      level: 'Intermediate',
      duration: 60,
      creditCost: 3,
      mentorId: 'meera',
      createdAt: now - 5 * DAY_MS,
      slots: [
        makeSlot('offer-8', 8, 1, -90 * MINUTE_MS, 60), // past unbooked slot
        makeSlot('offer-8', 8, 2, 100 * MINUTE_MS, 60),
        makeSlot('offer-8', 8, 3, 1 * DAY_MS + 3 * HOUR_MS, 60),
        makeSlot('offer-8', 8, 4, 5 * DAY_MS + 2 * HOUR_MS, 60),
      ],
    },
    {
      id: 'offer-9',
      title: 'Linear Algebra & Eigenvalues Intuition',
      description:
        'Visual geometric intuition behind transformations, determinants, and SVD for exams and ML.',
      category: 'Academics',
      level: 'Intermediate',
      duration: 60,
      creditCost: 3,
      mentorId: 'kabir',
      createdAt: now - 5 * DAY_MS,
      slots: [
        makeSlot('offer-9', 9, 1, -20 * HOUR_MS, 60, 'aarav', 'BK-1006'),
        makeSlot('offer-9', 9, 2, 2 * HOUR_MS + 30 * MINUTE_MS, 60),
        makeSlot('offer-9', 9, 3, 1 * DAY_MS + 4 * HOUR_MS, 60),
        makeSlot('offer-9', 9, 4, 4 * DAY_MS + 2 * HOUR_MS, 60),
      ],
    },
    {
      id: 'offer-10',
      title: 'Python Pandas & Data Cleaning Sprint',
      description:
        'Handle messy CSVs, groupby aggregations, joins, and quick exploratory plots cleanly.',
      category: 'Data & AI',
      level: 'Beginner',
      duration: 30,
      creditCost: 1,
      mentorId: 'kabir',
      createdAt: now - 4 * DAY_MS,
      slots: [
        makeSlot('offer-10', 10, 1, 65 * MINUTE_MS, 30), // < 2h (great for testing 1-credit 0-refund edge case!)
        makeSlot('offer-10', 10, 2, 4 * HOUR_MS + 30 * MINUTE_MS, 30),
        makeSlot('offer-10', 10, 3, 2 * DAY_MS + 1 * HOUR_MS, 30),
        makeSlot('offer-10', 10, 4, 6 * DAY_MS + 3 * HOUR_MS, 30),
      ],
    },
    {
      id: 'offer-11',
      title: 'End-to-End PyTorch Training Clinic',
      description:
        'Debug loss curves, DataLoaders, learning-rate schedulers, and evaluation metrics.',
      category: 'Data & AI',
      level: 'Advanced',
      duration: 60,
      creditCost: 5,
      mentorId: 'kabir',
      createdAt: now - 3 * DAY_MS,
      slots: [
        makeSlot('offer-11', 11, 1, 3 * HOUR_MS + 15 * MINUTE_MS, 60),
        makeSlot('offer-11', 11, 2, 3 * DAY_MS + 3 * HOUR_MS, 60),
        makeSlot('offer-11', 11, 3, 6 * DAY_MS + 1 * HOUR_MS, 60),
      ],
    },
    {
      id: 'offer-12',
      title: 'Docker & CI/CD Starter Lab',
      description:
        'Containerize a full-stack student project and wire up automated GitHub Actions tests.',
      category: 'Programming',
      level: 'Beginner',
      duration: 30,
      creditCost: 1,
      mentorId: 'kabir',
      createdAt: now - 3 * DAY_MS,
      slots: [
        makeSlot('offer-12', 12, 1, 4 * HOUR_MS, 30, 'meera', 'BK-1010'), // only future slot is booked -> Fully Booked!
      ],
    },
    {
      id: 'offer-13',
      title: 'Portfolio Case Study Storytelling',
      description:
        'Turn class UX projects into crisp, recruiter-ready case studies with clear impact metrics.',
      category: 'Design',
      level: 'Advanced',
      duration: 60,
      creditCost: 5,
      mentorId: 'priya',
      createdAt: now - 2 * DAY_MS,
      slots: [
        makeSlot('offer-13', 13, 1, 7 * HOUR_MS, 60),
        makeSlot('offer-13', 13, 2, 2 * DAY_MS + 5 * HOUR_MS, 60),
        makeSlot('offer-13', 13, 3, 5 * DAY_MS + 4 * HOUR_MS, 60),
      ],
    },
    {
      id: 'offer-14',
      title: 'Ableton Live Beatmaking & Mixing 101',
      description:
        'Build punchy drum grooves, EQ competing frequencies, and export clean demos.',
      category: 'Music',
      level: 'Beginner',
      duration: 30,
      creditCost: 2,
      mentorId: 'rohan',
      createdAt: now - 1 * DAY_MS,
      slots: [
        makeSlot('offer-14', 14, 1, 80 * MINUTE_MS, 30),
        makeSlot('offer-14', 14, 2, 1 * DAY_MS + 1 * HOUR_MS, 30),
        makeSlot('offer-14', 14, 3, 4 * DAY_MS + 5 * HOUR_MS, 30),
      ],
    },
  ];

  const sessions: SessionBooking[] = [
    {
      bookingId: 'BK-1001',
      offerId: 'offer-1',
      offerTitle: 'React Hooks & State Architecture',
      mentorId: 'aarav',
      learnerId: 'priya',
      slotId: slotId(1, 1),
      startTime: now - 3 * DAY_MS,
      endTime: now - 3 * DAY_MS + 60 * MINUTE_MS,
      creditCost: 3,
      status: 'Completed',
      createdAt: now - 4 * DAY_MS,
      completedAt: now - 3 * DAY_MS + 65 * MINUTE_MS,
      rating: {
        stars: 5,
        note: 'Super clear breakdown of useReducer vs Context.',
        ratedAt: now - 3 * DAY_MS + 80 * MINUTE_MS,
      },
    },
    {
      bookingId: 'BK-1002',
      offerId: 'offer-1',
      offerTitle: 'React Hooks & State Architecture',
      mentorId: 'aarav',
      learnerId: 'rohan',
      slotId: slotId(1, 2),
      startTime: now - 2 * DAY_MS,
      endTime: now - 2 * DAY_MS + 60 * MINUTE_MS,
      creditCost: 3,
      status: 'Completed',
      createdAt: now - 3 * DAY_MS,
      completedAt: now - 2 * DAY_MS + 62 * MINUTE_MS,
      rating: {
        stars: 4,
        note: 'Great live coding exercises!',
        ratedAt: now - 2 * DAY_MS + 75 * MINUTE_MS,
      },
    },
    {
      bookingId: 'BK-1003',
      offerId: 'offer-3',
      offerTitle: 'Figma Auto-Layout & Design Systems',
      mentorId: 'priya',
      learnerId: 'aarav',
      slotId: slotId(3, 1),
      startTime: now - 2 * DAY_MS,
      endTime: now - 2 * DAY_MS + 60 * MINUTE_MS,
      creditCost: 4,
      status: 'Completed',
      createdAt: now - 3 * DAY_MS,
      completedAt: now - 2 * DAY_MS + 60 * MINUTE_MS,
      rating: {
        stars: 5,
        note: 'Finally understand component variants and responsive frames.',
        ratedAt: now - 2 * DAY_MS + 90 * MINUTE_MS,
      },
    },
    {
      bookingId: 'BK-1004',
      offerId: 'offer-5',
      offerTitle: 'Acoustic Guitar Fingerpicking Basics',
      mentorId: 'rohan',
      learnerId: 'meera',
      slotId: slotId(5, 1),
      startTime: now - 1 * DAY_MS,
      endTime: now - 1 * DAY_MS + 30 * MINUTE_MS,
      creditCost: 2,
      status: 'Completed',
      createdAt: now - 2 * DAY_MS,
      completedAt: now - 1 * DAY_MS + 32 * MINUTE_MS,
      rating: {
        stars: 5,
        note: 'Learned a full pattern in 30 mins!',
        ratedAt: now - 1 * DAY_MS + 40 * MINUTE_MS,
      },
    },
    {
      bookingId: 'BK-1005',
      offerId: 'offer-7',
      offerTitle: 'Conversational Spanish for Beginners',
      mentorId: 'meera',
      learnerId: 'kabir',
      slotId: slotId(7, 1),
      startTime: now - 1 * DAY_MS,
      endTime: now - 1 * DAY_MS + 30 * MINUTE_MS,
      creditCost: 2,
      status: 'Completed',
      createdAt: now - 2 * DAY_MS,
      completedAt: now - 1 * DAY_MS + 35 * MINUTE_MS,
      rating: {
        stars: 4,
        note: 'Very patient and fun dialogue practice.',
        ratedAt: now - 1 * DAY_MS + 50 * MINUTE_MS,
      },
    },
    {
      bookingId: 'BK-1006',
      offerId: 'offer-9',
      offerTitle: 'Linear Algebra & Eigenvalues Intuition',
      mentorId: 'kabir',
      learnerId: 'aarav',
      slotId: slotId(9, 1),
      startTime: now - 20 * HOUR_MS,
      endTime: now - 19 * HOUR_MS,
      creditCost: 3,
      status: 'Completed',
      createdAt: now - 2 * DAY_MS,
      completedAt: now - 19 * HOUR_MS,
      // Intentionally unrated so Aarav can test rating a Completed session immediately
    },
    {
      bookingId: 'BK-1007',
      offerId: 'offer-2',
      offerTitle: 'DSA: Dynamic Programming Patterns',
      mentorId: 'aarav',
      learnerId: 'priya',
      slotId: slotId(2, 1),
      startTime: now - 25 * MINUTE_MS,
      endTime: now + 35 * MINUTE_MS,
      creditCost: 4,
      status: 'Booked',
      createdAt: now - 6 * HOUR_MS,
    },
    {
      bookingId: 'BK-1008',
      offerId: 'offer-4',
      offerTitle: 'UI Typography & Hierarchy Critique',
      mentorId: 'priya',
      learnerId: 'aarav',
      slotId: slotId(4, 1),
      startTime: now + 55 * MINUTE_MS,
      endTime: now + 85 * MINUTE_MS,
      creditCost: 2,
      status: 'Booked',
      createdAt: now - 3 * HOUR_MS,
    },
    {
      bookingId: 'BK-1009',
      offerId: 'offer-6',
      offerTitle: 'Music Theory & Chord Progressions',
      mentorId: 'rohan',
      learnerId: 'aarav',
      slotId: slotId(6, 1),
      startTime: now + 5 * HOUR_MS,
      endTime: now + 6 * HOUR_MS,
      creditCost: 3,
      status: 'Booked',
      createdAt: now - 2 * HOUR_MS,
    },
    {
      bookingId: 'BK-1010',
      offerId: 'offer-12',
      offerTitle: 'Docker & CI/CD Starter Lab',
      mentorId: 'kabir',
      learnerId: 'meera',
      slotId: slotId(12, 1),
      startTime: now + 4 * HOUR_MS,
      endTime: now + 4 * HOUR_MS + 30 * MINUTE_MS,
      creditCost: 1,
      status: 'Booked',
      createdAt: now - 1 * HOUR_MS,
    },
  ];

  const ledger: LedgerEntry[] = [
    {
      id: 'LED-101',
      memberId: 'priya',
      type: 'booking',
      amount: -3,
      bookingId: 'BK-1001',
      offerTitle: 'React Hooks & State Architecture',
      timestamp: now - 4 * DAY_MS,
      note: 'Booked session with Aarav Sharma',
    },
    {
      id: 'LED-102',
      memberId: 'aarav',
      type: 'earning',
      amount: 3,
      bookingId: 'BK-1001',
      offerTitle: 'React Hooks & State Architecture',
      timestamp: now - 3 * DAY_MS + 65 * MINUTE_MS,
      note: 'Session completed for Priya Nair',
    },
    {
      id: 'LED-103',
      memberId: 'rohan',
      type: 'booking',
      amount: -3,
      bookingId: 'BK-1002',
      offerTitle: 'React Hooks & State Architecture',
      timestamp: now - 3 * DAY_MS,
      note: 'Booked session with Aarav Sharma',
    },
    {
      id: 'LED-104',
      memberId: 'aarav',
      type: 'earning',
      amount: 3,
      bookingId: 'BK-1002',
      offerTitle: 'React Hooks & State Architecture',
      timestamp: now - 2 * DAY_MS + 62 * MINUTE_MS,
      note: 'Session completed for Rohan Verma',
    },
    {
      id: 'LED-105',
      memberId: 'aarav',
      type: 'booking',
      amount: -4,
      bookingId: 'BK-1003',
      offerTitle: 'Figma Auto-Layout & Design Systems',
      timestamp: now - 3 * DAY_MS,
      note: 'Booked session with Priya Nair',
    },
    {
      id: 'LED-106',
      memberId: 'priya',
      type: 'earning',
      amount: 4,
      bookingId: 'BK-1003',
      offerTitle: 'Figma Auto-Layout & Design Systems',
      timestamp: now - 2 * DAY_MS + 60 * MINUTE_MS,
      note: 'Session completed for Aarav Sharma',
    },
    {
      id: 'LED-107',
      memberId: 'meera',
      type: 'booking',
      amount: -2,
      bookingId: 'BK-1004',
      offerTitle: 'Acoustic Guitar Fingerpicking Basics',
      timestamp: now - 2 * DAY_MS,
      note: 'Booked session with Rohan Verma',
    },
    {
      id: 'LED-108',
      memberId: 'rohan',
      type: 'earning',
      amount: 2,
      bookingId: 'BK-1004',
      offerTitle: 'Acoustic Guitar Fingerpicking Basics',
      timestamp: now - 1 * DAY_MS + 32 * MINUTE_MS,
      note: 'Session completed for Meera Iyer',
    },
    {
      id: 'LED-109',
      memberId: 'kabir',
      type: 'booking',
      amount: -2,
      bookingId: 'BK-1005',
      offerTitle: 'Conversational Spanish for Beginners',
      timestamp: now - 2 * DAY_MS,
      note: 'Booked session with Meera Iyer',
    },
    {
      id: 'LED-110',
      memberId: 'meera',
      type: 'earning',
      amount: 2,
      bookingId: 'BK-1005',
      offerTitle: 'Conversational Spanish for Beginners',
      timestamp: now - 1 * DAY_MS + 35 * MINUTE_MS,
      note: 'Session completed for Kabir Mehta',
    },
    {
      id: 'LED-111',
      memberId: 'aarav',
      type: 'booking',
      amount: -3,
      bookingId: 'BK-1006',
      offerTitle: 'Linear Algebra & Eigenvalues Intuition',
      timestamp: now - 2 * DAY_MS,
      note: 'Booked session with Kabir Mehta',
    },
    {
      id: 'LED-112',
      memberId: 'kabir',
      type: 'earning',
      amount: 3,
      bookingId: 'BK-1006',
      offerTitle: 'Linear Algebra & Eigenvalues Intuition',
      timestamp: now - 19 * HOUR_MS,
      note: 'Session completed for Aarav Sharma',
    },
    {
      id: 'LED-113',
      memberId: 'priya',
      type: 'booking',
      amount: -4,
      bookingId: 'BK-1007',
      offerTitle: 'DSA: Dynamic Programming Patterns',
      timestamp: now - 6 * HOUR_MS,
      note: 'Booked session with Aarav Sharma',
    },
    {
      id: 'LED-114',
      memberId: 'aarav',
      type: 'booking',
      amount: -2,
      bookingId: 'BK-1008',
      offerTitle: 'UI Typography & Hierarchy Critique',
      timestamp: now - 3 * HOUR_MS,
      note: 'Booked session with Priya Nair',
    },
    {
      id: 'LED-115',
      memberId: 'aarav',
      type: 'booking',
      amount: -3,
      bookingId: 'BK-1009',
      offerTitle: 'Music Theory & Chord Progressions',
      timestamp: now - 2 * HOUR_MS,
      note: 'Booked session with Rohan Verma',
    },
    {
      id: 'LED-116',
      memberId: 'meera',
      type: 'booking',
      amount: -1,
      bookingId: 'BK-1010',
      offerTitle: 'Docker & CI/CD Starter Lab',
      timestamp: now - 1 * HOUR_MS,
      note: 'Booked session with Kabir Mehta',
    },
  ];

  // Derive walletBalances directly from INITIAL_MEMBER_CREDITS + ledger sum
  const walletBalances: Record<string, number> = {};
  for (const member of SEED_MEMBERS) {
    const net = ledger
      .filter((e) => e.memberId === member.id)
      .reduce((acc, e) => acc + e.amount, 0);
    walletBalances[member.id] = INITIAL_MEMBER_CREDITS + net;
  }

  return {
    version: 1,
    activeMemberId: 'aarav',
    members: SEED_MEMBERS,
    offers,
    sessions,
    ledger,
    walletBalances,
    nextBookingNumber: 1011,
    nextOfferNumber: 15,
    nextSlotNumber: 100,
    nextLedgerNumber: 117,
  };
}
