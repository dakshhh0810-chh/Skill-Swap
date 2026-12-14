import { describe, expect, it } from 'vitest';
import { INITIAL_MEMBER_CREDITS, TWO_HOURS_MS } from '../config/constants';
import { createSeedState } from '../data/seedData';
import {
  addSlotToOffer,
  bookSession,
  cancelSession,
  completeSession,
  computeBalanceFromLedger,
  createOffer,
  getMemberBalance,
  getOfferRatingStats,
  getWalletReconciliation,
  rateSession,
} from './skillSwapService';
import type { SkillSwapState } from '../types/domain';

function assertAllWalletsReconciled(state: SkillSwapState) {
  for (const member of state.members) {
    const rec = getWalletReconciliation(state, member.id);
    expect(rec.computedBalance).toBe(
      INITIAL_MEMBER_CREDITS +
        state.ledger
          .filter((e) => e.memberId === member.id)
          .reduce((acc, e) => acc + e.amount, 0),
    );
    expect(rec.storedBalance).toBe(rec.computedBalance);
    expect(rec.isReconciled).toBe(true);
  }
}

describe('SkillSwap centralized domain service', () => {
  const BASE_NOW = 1_750_000_000_000;

  it('seeds at least 12 offers and reconciles all member wallets', () => {
    const state = createSeedState(BASE_NOW);
    expect(state.offers.length).toBeGreaterThanOrEqual(12);
    expect(state.members.length).toBe(5);
    assertAllWalletsReconciled(state);
  });

  it('enforces all 5 booking checks in exact order', () => {
    const state = createSeedState(BASE_NOW);

    // Check 1: Own offer
    const ownOffer = state.offers.find((o) => o.mentorId === 'aarav')!;
    const ownFutureSlot = ownOffer.slots.find(
      (s) => !s.bookedByMemberId && s.startTime > BASE_NOW,
    )!;
    const res1 = bookSession(state, {
      learnerId: 'aarav',
      offerId: ownOffer.id,
      slotId: ownFutureSlot.id,
      now: BASE_NOW,
    });
    expect(res1.ok).toBe(false);
    if (!res1.ok) expect(res1.failedCheck).toBe(1);

    // Check 2: Past slot or taken slot
    const pastSlot = ownOffer.slots.find(
      (s) => !s.bookedByMemberId && s.startTime <= BASE_NOW,
    )!;
    const res2Past = bookSession(state, {
      learnerId: 'rohan',
      offerId: ownOffer.id,
      slotId: pastSlot.id,
      now: BASE_NOW,
    });
    expect(res2Past.ok).toBe(false);
    if (!res2Past.ok) expect(res2Past.failedCheck).toBe(2);

    const takenOffer = state.offers.find((o) => o.id === 'offer-12')!;
    const takenSlot = takenOffer.slots[0];
    const res2Taken = bookSession(state, {
      learnerId: 'rohan',
      offerId: takenOffer.id,
      slotId: takenSlot.id,
      now: BASE_NOW,
    });
    expect(res2Taken.ok).toBe(false);
    if (!res2Taken.ok) expect(res2Taken.failedCheck).toBe(2);

    // Check 3: Max 3 active bookings (aarav starts with 2 active: BK-1008, BK-1009)
    // Book a 3rd valid session for aarav (offer-10 costs 1 credit, non-overlapping)
    const offer10 = state.offers.find((o) => o.id === 'offer-10')!;
    const offer10Slot = offer10.slots[1]; // +4h30m, 30m -> ends at +5h (non-overlapping with BK-1009 at +5h!)
    const book3rd = bookSession(state, {
      learnerId: 'aarav',
      offerId: offer10.id,
      slotId: offer10Slot.id,
      now: BASE_NOW,
    });
    expect(book3rd.ok).toBe(true);
    if (!book3rd.ok) return;

    // Now aarav has 3 active bookings; attempting a 4th fails on Check 3
    const offer14 = state.offers.find((o) => o.id === 'offer-14')!;
    const offer14Slot = offer14.slots[1];
    const res3 = bookSession(book3rd.state, {
      learnerId: 'aarav',
      offerId: offer14.id,
      slotId: offer14Slot.id,
      now: BASE_NOW,
    });
    expect(res3.ok).toBe(false);
    if (!res3.ok) expect(res3.failedCheck).toBe(3);

    // Check 4: Overlapping window (aarav has BK-1008 at +55m..+85m; offer-7 slot 2 is +50m..+80m)
    const offer7 = state.offers.find((o) => o.id === 'offer-7')!;
    const overlappingSlot = offer7.slots[1];
    const res4 = bookSession(state, {
      learnerId: 'aarav',
      offerId: offer7.id,
      slotId: overlappingSlot.id,
      now: BASE_NOW,
    });
    expect(res4.ok).toBe(false);
    if (!res4.ok) expect(res4.failedCheck).toBe(4);

    // Check 5: Insufficient credits (aarav starts with 4 credits; offer-11 costs 5)
    const offer11 = state.offers.find((o) => o.id === 'offer-11')!;
    const res5 = bookSession(state, {
      learnerId: 'aarav',
      offerId: offer11.id,
      slotId: offer11.slots[0].id,
      now: BASE_NOW,
    });
    expect(res5.ok).toBe(false);
    if (!res5.ok) expect(res5.failedCheck).toBe(5);
  });

  it('deducts learner credits at booking and credits mentor only on completion', () => {
    const state = createSeedState(BASE_NOW);
    const offer = state.offers.find((o) => o.id === 'offer-10')!; // kabir, cost 1
    const slot = offer.slots[0]; // +65m
    const kabirBefore = getMemberBalance(state, 'kabir');
    const rohanBefore = getMemberBalance(state, 'rohan');

    const booked = bookSession(state, {
      learnerId: 'rohan',
      offerId: offer.id,
      slotId: slot.id,
      now: BASE_NOW,
    });
    expect(booked.ok).toBe(true);
    if (!booked.ok) return;

    expect(getMemberBalance(booked.state, 'rohan')).toBe(rohanBefore - offer.creditCost);
    expect(getMemberBalance(booked.state, 'kabir')).toBe(kabirBefore); // Not credited yet!
    assertAllWalletsReconciled(booked.state);

    // Cannot complete before startTime
    const earlyComplete = completeSession(booked.state, {
      mentorId: 'kabir',
      bookingId: booked.booking.bookingId,
      now: slot.startTime - 1,
    });
    expect(earlyComplete.ok).toBe(false);

    // Can complete at exact startTime
    const validComplete = completeSession(booked.state, {
      mentorId: 'kabir',
      bookingId: booked.booking.bookingId,
      now: slot.startTime,
    });
    expect(validComplete.ok).toBe(true);
    if (!validComplete.ok) return;

    expect(getMemberBalance(validComplete.state, 'kabir')).toBe(
      kabirBefore + offer.creditCost,
    );
    assertAllWalletsReconciled(validComplete.state);
  });

  it('handles 2-hour cancellation refund boundary and 1-credit 0-refund ledger logging', () => {
    const state = createSeedState(BASE_NOW);

    // >= 2 hours exact boundary: BK-1009 (cost 3, startTime = BASE_NOW + 5h)
    const bk1009 = state.sessions.find((s) => s.bookingId === 'BK-1009')!;
    const aaravBefore = getMemberBalance(state, 'aarav');
    const fullRefundRes = cancelSession(state, {
      memberId: 'aarav',
      bookingId: 'BK-1009',
      now: bk1009.startTime - TWO_HOURS_MS,
    });
    expect(fullRefundRes.ok).toBe(true);
    if (!fullRefundRes.ok) return;
    expect(fullRefundRes.isFullRefund).toBe(true);
    expect(fullRefundRes.refundAmount).toBe(3);
    expect(getMemberBalance(fullRefundRes.state, 'aarav')).toBe(aaravBefore + 3);

    // Slot reopened so another student can book it
    const reopenedSlot = fullRefundRes.state.offers
      .find((o) => o.id === bk1009.offerId)!
      .slots.find((sl) => sl.id === bk1009.slotId)!;
    expect(reopenedSlot.bookedByMemberId).toBeNull();

    // < 2 hours: BK-1008 (cost 2, startTime = BASE_NOW + 55m) -> floor(2 * 0.5) = 1
    const lateRes = cancelSession(fullRefundRes.state, {
      memberId: 'aarav',
      bookingId: 'BK-1008',
      now: BASE_NOW,
    });
    expect(lateRes.ok).toBe(true);
    if (!lateRes.ok) return;
    expect(lateRes.isFullRefund).toBe(false);
    expect(lateRes.refundAmount).toBe(1);
    assertAllWalletsReconciled(lateRes.state);

    // 1-credit late cancellation (< 2h): floor(1 * 0.5) = 0, still logs refund ledger entry
    const offer10 = lateRes.state.offers.find((o) => o.id === 'offer-10')!; // cost 1
    const slot65m = offer10.slots[0];
    const booked1Cr = bookSession(lateRes.state, {
      learnerId: 'rohan',
      offerId: offer10.id,
      slotId: slot65m.id,
      now: BASE_NOW,
    });
    expect(booked1Cr.ok).toBe(true);
    if (!booked1Cr.ok) return;

    const ledgerLenBefore = booked1Cr.state.ledger.length;
    const cancel1Cr = cancelSession(booked1Cr.state, {
      memberId: 'rohan',
      bookingId: booked1Cr.booking.bookingId,
      now: BASE_NOW + 10_000,
    });
    expect(cancel1Cr.ok).toBe(true);
    if (!cancel1Cr.ok) return;
    expect(cancel1Cr.refundAmount).toBe(0);
    expect(cancel1Cr.state.ledger.length).toBe(ledgerLenBefore + 1);
    const lastEntry = cancel1Cr.state.ledger[cancel1Cr.state.ledger.length - 1];
    expect(lastEntry.type).toBe('refund');
    expect(lastEntry.amount).toBe(0);
    assertAllWalletsReconciled(cancel1Cr.state);
  });

  it('allows rating a Completed session once and updates offer average rating', () => {
    const state = createSeedState(BASE_NOW);
    // BK-1006 is Completed and unrated on offer-9
    const beforeStats = getOfferRatingStats(state, 'offer-9');
    expect(beforeStats.reviewCount).toBe(0);

    const rated = rateSession(state, {
      learnerId: 'aarav',
      bookingId: 'BK-1006',
      stars: 4,
      note: 'Very intuitive!',
      now: BASE_NOW,
    });
    expect(rated.ok).toBe(true);
    if (!rated.ok) return;

    const afterStats = getOfferRatingStats(rated.state, 'offer-9');
    expect(afterStats.averageRating).toBe(4);
    expect(afterStats.reviewCount).toBe(1);

    // Second rating attempt must fail
    const secondRate = rateSession(rated.state, {
      learnerId: 'aarav',
      bookingId: 'BK-1006',
      stars: 5,
      now: BASE_NOW + 1000,
    });
    expect(secondRate.ok).toBe(false);
  });

  it('validates offer creation and adding future slots strictly', () => {
    const state = createSeedState(BASE_NOW);

    const missingSlot = createOffer(state, {
      mentorId: 'meera',
      title: 'French Pronunciation',
      category: 'Languages',
      level: 'Beginner',
      duration: 30,
      creditCost: 2,
      slotStartTimes: [],
      now: BASE_NOW,
    });
    expect(missingSlot.ok).toBe(false);

    const pastSlot = createOffer(state, {
      mentorId: 'meera',
      title: 'French Pronunciation',
      category: 'Languages',
      level: 'Beginner',
      duration: 30,
      creditCost: 2,
      slotStartTimes: [BASE_NOW - 1000],
      now: BASE_NOW,
    });
    expect(pastSlot.ok).toBe(false);

    const created = createOffer(state, {
      mentorId: 'meera',
      title: 'French Pronunciation',
      category: 'Languages',
      level: 'Beginner',
      duration: 30,
      creditCost: 2,
      slotStartTimes: [BASE_NOW + 3_600_000],
      now: BASE_NOW,
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    const added = addSlotToOffer(created.state, {
      mentorId: 'meera',
      offerId: created.offer.id,
      startTime: BASE_NOW + 7_200_000,
      now: BASE_NOW,
    });
    expect(added.ok).toBe(true);
    if (!added.ok) return;

    expect(
      added.state.offers.find((o) => o.id === created.offer.id)!.slots.length,
    ).toBe(2);
    expect(computeBalanceFromLedger(added.state.ledger, 'meera')).toBe(
      getMemberBalance(added.state, 'meera'),
    );
  });
});
