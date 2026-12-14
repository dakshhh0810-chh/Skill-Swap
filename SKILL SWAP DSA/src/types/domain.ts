export type SkillLevel = 'Beginner' | 'Intermediate' | 'Advanced';
export type SessionDuration = 30 | 60;
export type SessionStatus = 'Booked' | 'Completed' | 'Cancelled';
export type LedgerEntryType = 'booking' | 'refund' | 'earning';

export interface Member {
  id: string;
  name: string;
  major: string;
  year: string;
  initials: string;
  accentColor: string;
  bio: string;
}

export interface TimeSlot {
  id: string;
  offerId: string;
  startTime: number;
  endTime: number;
  bookedByMemberId: string | null;
  bookingId: string | null;
}

export interface SkillOffer {
  id: string;
  title: string;
  description: string;
  category: string;
  level: SkillLevel;
  duration: SessionDuration;
  creditCost: number;
  mentorId: string;
  slots: TimeSlot[];
  createdAt: number;
}

export interface SessionRating {
  stars: number;
  note?: string;
  ratedAt: number;
}

export interface SessionBooking {
  bookingId: string;
  offerId: string;
  offerTitle: string;
  mentorId: string;
  learnerId: string;
  slotId: string;
  startTime: number;
  endTime: number;
  creditCost: number;
  status: SessionStatus;
  createdAt: number;
  completedAt?: number;
  cancelledAt?: number;
  refundAmount?: number;
  rating?: SessionRating;
}

export interface LedgerEntry {
  id: string;
  memberId: string;
  type: LedgerEntryType;
  amount: number; // negative for booking, >= 0 for refund/earning
  bookingId: string;
  offerTitle: string;
  timestamp: number;
  note: string;
}

export interface SkillSwapState {
  version: number;
  activeMemberId: string;
  members: Member[];
  offers: SkillOffer[];
  sessions: SessionBooking[];
  ledger: LedgerEntry[];
  walletBalances: Record<string, number>;
  nextBookingNumber: number;
  nextOfferNumber: number;
  nextSlotNumber: number;
  nextLedgerNumber: number;
}

export interface OfferRatingStats {
  averageRating: number;
  reviewCount: number;
}

export interface WalletReconciliation {
  startingCredits: number;
  netLedger: number;
  computedBalance: number;
  storedBalance: number;
  isReconciled: boolean;
}

export type ServiceResult<T extends object = object> =
  | ({ ok: true; state: SkillSwapState; message: string } & T)
  | { ok: false; error: string; failedCheck?: number };
