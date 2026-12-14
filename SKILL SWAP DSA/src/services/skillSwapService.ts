import {
  INITIAL_MEMBER_CREDITS,
  MAX_ACTIVE_BOOKINGS,
  MAX_CREDIT_COST,
  MIN_CREDIT_COST,
  SEVEN_DAYS_MS,
  STORAGE_KEY,
  TWO_HOURS_MS,
} from '../config/constants';
import { createSeedState } from '../data/seedData';
import type {
  LedgerEntry,
  Member,
  OfferRatingStats,
  ServiceResult,
  SessionBooking,
  SessionDuration,
  SkillLevel,
  SkillOffer,
  SkillSwapState,
  TimeSlot,
  WalletReconciliation,
} from '../types/domain';

export function computeBalanceFromLedger(
  ledger: LedgerEntry[],
  memberId: string,
): number {
  const net = ledger
    .filter((entry) => entry.memberId === memberId)
    .reduce((sum, entry) => sum + entry.amount, 0);
  return INITIAL_MEMBER_CREDITS + net;
}

export function rebuildWalletBalances(
  members: Member[],
  ledger: LedgerEntry[],
): Record<string, number> {
  const balances: Record<string, number> = {};
  for (const member of members) {
    balances[member.id] = computeBalanceFromLedger(ledger, member.id);
  }
  return balances;
}

export function getMemberBalance(state: SkillSwapState, memberId: string): number {
  return computeBalanceFromLedger(state.ledger, memberId);
}

export function getWalletReconciliation(
  state: SkillSwapState,
  memberId: string,
): WalletReconciliation {
  const netLedger = state.ledger
    .filter((entry) => entry.memberId === memberId)
    .reduce((sum, entry) => sum + entry.amount, 0);
  const computedBalance = INITIAL_MEMBER_CREDITS + netLedger;
  const storedBalance = state.walletBalances[memberId] ?? computedBalance;

  return {
    startingCredits: INITIAL_MEMBER_CREDITS,
    netLedger,
    computedBalance,
    storedBalance,
    isReconciled: computedBalance === storedBalance,
  };
}

export function getOfferRatingStats(
  state: SkillSwapState,
  offerId: string,
): OfferRatingStats {
  const rated = state.sessions.filter(
    (s) => s.offerId === offerId && s.status === 'Completed' && s.rating != null,
  );
  if (rated.length === 0) {
    return { averageRating: 0, reviewCount: 0 };
  }
  const total = rated.reduce((sum, s) => sum + (s.rating?.stars ?? 0), 0);
  return {
    averageRating: Math.round((total / rated.length) * 10) / 10,
    reviewCount: rated.length,
  };
}

export function getOpenFutureSlots(
  offer: SkillOffer,
  now: number = Date.now(),
): TimeSlot[] {
  return offer.slots
    .filter((slot) => slot.bookedByMemberId === null && slot.startTime > now)
    .sort((a, b) => a.startTime - b.startTime);
}

export function getOpenSlotsWithin7Days(
  offer: SkillOffer,
  now: number = Date.now(),
): TimeSlot[] {
  const cutoff = now + SEVEN_DAYS_MS;
  return getOpenFutureSlots(offer, now).filter((slot) => slot.startTime <= cutoff);
}

export function getActiveBookedCount(
  state: SkillSwapState,
  memberId: string,
): number {
  return state.sessions.filter(
    (s) => s.learnerId === memberId && s.status === 'Booked',
  ).length;
}

export function slotsOverlap(
  startA: number,
  endA: number,
  startB: number,
  endB: number,
): boolean {
  return startA < endB && startB < endA;
}

export function getMemberName(state: SkillSwapState, memberId: string): string {
  return state.members.find((m) => m.id === memberId)?.name ?? 'Unknown Student';
}

export function setActiveMember(
  state: SkillSwapState,
  memberId: string,
): ServiceResult {
  const exists = state.members.some((m) => m.id === memberId);
  if (!exists) {
    return { ok: false, error: 'Selected member was not found.' };
  }
  const nextState: SkillSwapState = {
    ...state,
    activeMemberId: memberId,
  };
  return {
    ok: true,
    state: nextState,
    message: `Switched active member to ${getMemberName(nextState, memberId)}.`,
  };
}

export function bookSession(
  state: SkillSwapState,
  params: {
    learnerId: string;
    offerId: string;
    slotId: string;
    now?: number;
  },
): ServiceResult<{ booking: SessionBooking }> {
  const { learnerId, offerId, slotId, now = Date.now() } = params;

  const learner = state.members.find((m) => m.id === learnerId);
  if (!learner) {
    return { ok: false, error: 'Active learner profile not found.' };
  }

  const offer = state.offers.find((o) => o.id === offerId);
  if (!offer) {
    return { ok: false, error: 'Skill offer not found.' };
  }

  const slot = offer.slots.find((s) => s.id === slotId);
  if (!slot) {
    return { ok: false, error: 'Selected time slot was not found.' };
  }

  // Check 1: Learner is trying to book their own offer
  if (offer.mentorId === learnerId) {
    return {
      ok: false,
      failedCheck: 1,
      error: 'You cannot book your own skill offer.',
    };
  }

  // Check 2: Slot is already taken or in the past
  if (slot.bookedByMemberId !== null || slot.startTime <= now) {
    return {
      ok: false,
      failedCheck: 2,
      error: 'This time slot is unavailable or already in the past.',
    };
  }

  // Check 3: Learner already has 3 active bookings (status === "Booked")
  const activeBookings = state.sessions.filter(
    (s) => s.learnerId === learnerId && s.status === 'Booked',
  );
  if (activeBookings.length >= MAX_ACTIVE_BOOKINGS) {
    return {
      ok: false,
      failedCheck: 3,
      error: `Active booking limit reached (maximum ${MAX_ACTIVE_BOOKINGS} active bookings).`,
    };
  }

  // Check 4: Overlapping Booked session ([slotStart, slotEnd))
  const overlapping = activeBookings.find((existing) =>
    slotsOverlap(slot.startTime, slot.endTime, existing.startTime, existing.endTime),
  );
  if (overlapping) {
    return {
      ok: false,
      failedCheck: 4,
      error: `This session overlaps with one of your existing booked sessions (${overlapping.bookingId}: ${overlapping.offerTitle}).`,
    };
  }

  // Check 5: Learner does not have enough credits
  const currentBalance = getMemberBalance(state, learnerId);
  if (currentBalance < offer.creditCost) {
    return {
      ok: false,
      failedCheck: 5,
      error: `Not enough credits for this session (need ${offer.creditCost}, you have ${currentBalance}).`,
    };
  }

  const bookingId = `BK-${state.nextBookingNumber}`;
  const ledgerId = `LED-${state.nextLedgerNumber}`;
  const mentorName = getMemberName(state, offer.mentorId);

  const newBooking: SessionBooking = {
    bookingId,
    offerId: offer.id,
    offerTitle: offer.title,
    mentorId: offer.mentorId,
    learnerId,
    slotId: slot.id,
    startTime: slot.startTime,
    endTime: slot.endTime,
    creditCost: offer.creditCost,
    status: 'Booked',
    createdAt: now,
  };

  const newLedgerEntry: LedgerEntry = {
    id: ledgerId,
    memberId: learnerId,
    type: 'booking',
    amount: -offer.creditCost,
    bookingId,
    offerTitle: offer.title,
    timestamp: now,
    note: `Booked session with ${mentorName}`,
  };

  const nextOffers = state.offers.map((o) => {
    if (o.id !== offer.id) return o;
    return {
      ...o,
      slots: o.slots.map((s) =>
        s.id === slot.id
          ? { ...s, bookedByMemberId: learnerId, bookingId }
          : s,
      ),
    };
  });

  const nextLedger = [...state.ledger, newLedgerEntry];
  const nextState: SkillSwapState = {
    ...state,
    offers: nextOffers,
    sessions: [newBooking, ...state.sessions],
    ledger: nextLedger,
    walletBalances: rebuildWalletBalances(state.members, nextLedger),
    nextBookingNumber: state.nextBookingNumber + 1,
    nextLedgerNumber: state.nextLedgerNumber + 1,
  };

  return {
    ok: true,
    state: nextState,
    booking: newBooking,
    message: `Booking confirmed! ID ${bookingId} — ${offer.creditCost} credit${offer.creditCost > 1 ? 's' : ''} deducted.`,
  };
}

export function cancelSession(
  state: SkillSwapState,
  params: {
    memberId: string;
    bookingId: string;
    now?: number;
  },
): ServiceResult<{ refundAmount: number; isFullRefund: boolean }> {
  const { memberId, bookingId, now = Date.now() } = params;

  const session = state.sessions.find((s) => s.bookingId === bookingId);
  if (!session) {
    return { ok: false, error: 'Booking not found.' };
  }

  if (session.learnerId !== memberId) {
    return {
      ok: false,
      error: 'Only the learner who booked this session can cancel it.',
    };
  }

  if (session.status === 'Completed') {
    return { ok: false, error: 'Completed sessions cannot be cancelled.' };
  }

  if (session.status === 'Cancelled') {
    return { ok: false, error: 'This session is already cancelled.' };
  }

  const timeUntilStart = session.startTime - now;
  const isFullRefund = timeUntilStart >= TWO_HOURS_MS;
  const refundAmount = isFullRefund
    ? session.creditCost
    : Math.floor(session.creditCost * 0.5);

  const ledgerId = `LED-${state.nextLedgerNumber}`;
  const refundEntry: LedgerEntry = {
    id: ledgerId,
    memberId,
    type: 'refund',
    amount: refundAmount,
    bookingId: session.bookingId,
    offerTitle: session.offerTitle,
    timestamp: now,
    note: isFullRefund
      ? `100% refund (cancelled ≥2h before start)`
      : `Late cancellation 50% refund (<2h before start: floor(${session.creditCost} × 0.5) = ${refundAmount})`,
  };

  const nextSessions = state.sessions.map((s) =>
    s.bookingId === bookingId
      ? {
          ...s,
          status: 'Cancelled' as const,
          cancelledAt: now,
          refundAmount,
        }
      : s,
  );

  // Free/reopen the slot so another learner can book it
  const nextOffers = state.offers.map((o) => {
    if (o.id !== session.offerId) return o;
    return {
      ...o,
      slots: o.slots.map((slot) =>
        slot.id === session.slotId
          ? { ...slot, bookedByMemberId: null, bookingId: null }
          : slot,
      ),
    };
  });

  const nextLedger = [...state.ledger, refundEntry];
  const nextState: SkillSwapState = {
    ...state,
    offers: nextOffers,
    sessions: nextSessions,
    ledger: nextLedger,
    walletBalances: rebuildWalletBalances(state.members, nextLedger),
    nextLedgerNumber: state.nextLedgerNumber + 1,
  };

  return {
    ok: true,
    state: nextState,
    refundAmount,
    isFullRefund,
    message: isFullRefund
      ? `Session ${bookingId} cancelled (≥2h notice). Full refund of ${refundAmount} credit${refundAmount === 1 ? '' : 's'} issued and slot reopened.`
      : `Session ${bookingId} cancelled (<2h notice). Late cancellation refund of ${refundAmount} credit${refundAmount === 1 ? '' : 's'} issued and slot reopened.`,
  };
}

export function completeSession(
  state: SkillSwapState,
  params: {
    mentorId: string;
    bookingId: string;
    now?: number;
  },
): ServiceResult {
  const { mentorId, bookingId, now = Date.now() } = params;

  const session = state.sessions.find((s) => s.bookingId === bookingId);
  if (!session) {
    return { ok: false, error: 'Booking not found.' };
  }

  if (session.mentorId !== mentorId) {
    return {
      ok: false,
      error: 'Only the mentor offering this skill can mark the session completed.',
    };
  }

  if (session.status === 'Cancelled') {
    return {
      ok: false,
      error: 'Cancelled sessions cannot be marked as Completed.',
    };
  }

  if (session.status === 'Completed') {
    return {
      ok: false,
      error: 'This session is already marked as Completed.',
    };
  }

  if (now < session.startTime) {
    return {
      ok: false,
      error:
        'Cannot mark completed before the session start time. Wait until the session starts.',
    };
  }

  const ledgerId = `LED-${state.nextLedgerNumber}`;
  const learnerName = getMemberName(state, session.learnerId);
  const earningEntry: LedgerEntry = {
    id: ledgerId,
    memberId: mentorId,
    type: 'earning',
    amount: session.creditCost,
    bookingId: session.bookingId,
    offerTitle: session.offerTitle,
    timestamp: now,
    note: `Session completed for ${learnerName}`,
  };

  const nextSessions = state.sessions.map((s) =>
    s.bookingId === bookingId
      ? { ...s, status: 'Completed' as const, completedAt: now }
      : s,
  );

  const nextLedger = [...state.ledger, earningEntry];
  const nextState: SkillSwapState = {
    ...state,
    sessions: nextSessions,
    ledger: nextLedger,
    walletBalances: rebuildWalletBalances(state.members, nextLedger),
    nextLedgerNumber: state.nextLedgerNumber + 1,
  };

  return {
    ok: true,
    state: nextState,
    message: `Session ${bookingId} marked Completed! +${session.creditCost} credit${session.creditCost === 1 ? '' : 's'} added to your wallet.`,
  };
}

export function rateSession(
  state: SkillSwapState,
  params: {
    learnerId: string;
    bookingId: string;
    stars: number;
    note?: string;
    now?: number;
  },
): ServiceResult {
  const { learnerId, bookingId, stars, note, now = Date.now() } = params;

  const session = state.sessions.find((s) => s.bookingId === bookingId);
  if (!session) {
    return { ok: false, error: 'Booking not found.' };
  }

  if (session.learnerId !== learnerId) {
    return {
      ok: false,
      error: 'Only the learner who attended this session can rate it.',
    };
  }

  if (session.status !== 'Completed') {
    return {
      ok: false,
      error: 'You can only rate sessions after they are marked Completed.',
    };
  }

  if (session.rating) {
    return {
      ok: false,
      error: 'This session has already been rated and cannot be rated again.',
    };
  }

  if (!Number.isInteger(stars) || stars < 1 || stars > 5) {
    return {
      ok: false,
      error: 'Please choose a rating between 1 and 5 stars.',
    };
  }

  const trimmedNote = note?.trim();
  const nextSessions = state.sessions.map((s) =>
    s.bookingId === bookingId
      ? {
          ...s,
          rating: {
            stars,
            note: trimmedNote ? trimmedNote : undefined,
            ratedAt: now,
          },
        }
      : s,
  );

  const nextState: SkillSwapState = {
    ...state,
    sessions: nextSessions,
  };

  return {
    ok: true,
    state: nextState,
    message: `Thanks! Submitted ${stars}-star rating for "${session.offerTitle}".`,
  };
}

export function createOffer(
  state: SkillSwapState,
  params: {
    mentorId: string;
    title: string;
    description?: string;
    category: string;
    level: SkillLevel;
    duration: SessionDuration;
    creditCost: number;
    slotStartTimes: number[];
    now?: number;
  },
): ServiceResult<{ offer: SkillOffer }> {
  const {
    mentorId,
    title,
    description = '',
    category,
    level,
    duration,
    creditCost,
    slotStartTimes,
    now = Date.now(),
  } = params;

  const mentorExists = state.members.some((m) => m.id === mentorId);
  if (!mentorExists) {
    return { ok: false, error: 'Active mentor profile not found.' };
  }

  const cleanTitle = title.trim();
  if (!cleanTitle) {
    return { ok: false, error: 'Skill title is required.' };
  }
  if (cleanTitle.length < 3) {
    return {
      ok: false,
      error: 'Skill title must be at least 3 characters long.',
    };
  }

  const cleanCategory = category.trim();
  if (!cleanCategory) {
    return { ok: false, error: 'Category is required.' };
  }

  if (!['Beginner', 'Intermediate', 'Advanced'].includes(level)) {
    return { ok: false, error: 'Invalid skill level selected.' };
  }

  if (duration !== 30 && duration !== 60) {
    return { ok: false, error: 'Duration must be either 30 or 60 minutes.' };
  }

  if (
    !Number.isInteger(creditCost) ||
    creditCost < MIN_CREDIT_COST ||
    creditCost > MAX_CREDIT_COST
  ) {
    return {
      ok: false,
      error: `Credit cost must be a whole number between ${MIN_CREDIT_COST} and ${MAX_CREDIT_COST}.`,
    };
  }

  if (!Array.isArray(slotStartTimes) || slotStartTimes.length === 0) {
    return {
      ok: false,
      error: 'Please add at least one future time slot.',
    };
  }

  const sortedStarts = [...slotStartTimes].sort((a, b) => a - b);
  const durationMs = duration * 60 * 1000;

  for (let i = 0; i < sortedStarts.length; i += 1) {
    const start = sortedStarts[i];
    if (!Number.isFinite(start) || start <= now) {
      return {
        ok: false,
        error: 'All time slots must be valid dates/times in the future.',
      };
    }
    if (i > 0) {
      const prevStart = sortedStarts[i - 1];
      if (slotsOverlap(prevStart, prevStart + durationMs, start, start + durationMs)) {
        return {
          ok: false,
          error: 'Two slots in this offer overlap with each other.',
        };
      }
    }
  }

  const offerId = `offer-${state.nextOfferNumber}`;
  let slotNum = state.nextSlotNumber;
  const slots: TimeSlot[] = sortedStarts.map((startTime) => {
    const slot: TimeSlot = {
      id: `slot-${slotNum}`,
      offerId,
      startTime,
      endTime: startTime + durationMs,
      bookedByMemberId: null,
      bookingId: null,
    };
    slotNum += 1;
    return slot;
  });

  const newOffer: SkillOffer = {
    id: offerId,
    title: cleanTitle,
    description:
      description.trim() ||
      `Peer-to-peer ${duration}-minute ${level.toLowerCase()} session in ${cleanCategory}.`,
    category: cleanCategory,
    level,
    duration,
    creditCost,
    mentorId,
    slots,
    createdAt: now,
  };

  const nextState: SkillSwapState = {
    ...state,
    offers: [newOffer, ...state.offers],
    nextOfferNumber: state.nextOfferNumber + 1,
    nextSlotNumber: slotNum,
  };

  return {
    ok: true,
    state: nextState,
    offer: newOffer,
    message: `Published "${cleanTitle}" with ${slots.length} open time slot${slots.length === 1 ? '' : 's'}.`,
  };
}

export function addSlotToOffer(
  state: SkillSwapState,
  params: {
    mentorId: string;
    offerId: string;
    startTime: number;
    now?: number;
  },
): ServiceResult {
  const { mentorId, offerId, startTime, now = Date.now() } = params;

  const offer = state.offers.find((o) => o.id === offerId);
  if (!offer) {
    return { ok: false, error: 'Offer not found.' };
  }

  if (offer.mentorId !== mentorId) {
    return { ok: false, error: 'You can only add slots to your own offers.' };
  }

  if (!Number.isFinite(startTime) || startTime <= now) {
    return { ok: false, error: 'New time slot must be in the future.' };
  }

  const endTime = startTime + offer.duration * 60 * 1000;
  const overlapsExisting = offer.slots.some((existing) =>
    slotsOverlap(startTime, endTime, existing.startTime, existing.endTime),
  );
  if (overlapsExisting) {
    return {
      ok: false,
      error: 'This slot overlaps with an existing slot on this offer.',
    };
  }

  const newSlot: TimeSlot = {
    id: `slot-${state.nextSlotNumber}`,
    offerId: offer.id,
    startTime,
    endTime,
    bookedByMemberId: null,
    bookingId: null,
  };

  const nextOffers = state.offers.map((o) =>
    o.id === offer.id
      ? {
          ...o,
          slots: [...o.slots, newSlot].sort((a, b) => a.startTime - b.startTime),
        }
      : o,
  );

  const nextState: SkillSwapState = {
    ...state,
    offers: nextOffers,
    nextSlotNumber: state.nextSlotNumber + 1,
  };

  return {
    ok: true,
    state: nextState,
    message: `Added new future slot to "${offer.title}".`,
  };
}

export function resetDemoData(now: number = Date.now()): SkillSwapState {
  const seed = createSeedState(now);
  saveStateToStorage(seed);
  return seed;
}

export function saveStateToStorage(state: SkillSwapState): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    }
  } catch {
    // Ignore storage quota or private-mode errors gracefully
  }
}

function isValidLoadedState(raw: unknown): raw is SkillSwapState {
  if (!raw || typeof raw !== 'object') return false;
  const candidate = raw as Partial<SkillSwapState>;
  return (
    candidate.version === 1 &&
    typeof candidate.activeMemberId === 'string' &&
    Array.isArray(candidate.members) &&
    candidate.members.length > 0 &&
    Array.isArray(candidate.offers) &&
    Array.isArray(candidate.sessions) &&
    Array.isArray(candidate.ledger)
  );
}

export function loadStateFromStorage(now: number = Date.now()): SkillSwapState {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (isValidLoadedState(parsed)) {
          // Always ensure walletBalances is reconciled with ledger on load
          return {
            ...parsed,
            walletBalances: rebuildWalletBalances(parsed.members, parsed.ledger),
          };
        }
      }
    }
  } catch {
    // Fall back to fresh seed state on malformed JSON
  }

  const seed = createSeedState(now);
  saveStateToStorage(seed);
  return seed;
}
