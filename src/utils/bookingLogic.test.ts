import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateBookingPrice,
  canReserveSeats,
  csvEscapeCell,
  generateBookingCode,
  getAvailableSeats,
  isBookingExpired,
  safeExternalUrl,
} from './bookingLogic';
import type { PromoCode } from '../types';

test('getAvailableSeats never returns negative values', () => {
  assert.equal(getAvailableSeats({ capacity: 20, reservedSeats: 5, confirmedSeats: 8 }), 7);
  assert.equal(getAvailableSeats({ capacity: 10, reservedSeats: 6, confirmedSeats: 6 }), 0);
});

test('canReserveSeats prevents overselling and closed schedules', () => {
  const openSchedule = { capacity: 12, reservedSeats: 4, confirmedSeats: 5, status: 'open' as const };
  assert.equal(canReserveSeats(openSchedule, 3).ok, true);
  assert.equal(canReserveSeats(openSchedule, 4).ok, false);
  assert.equal(canReserveSeats({ ...openSchedule, status: 'closed' }, 1).ok, false);
  assert.equal(canReserveSeats(openSchedule, 0).ok, false);
});

test('calculateBookingPrice computes percent promo with max cap and fixed promo', () => {
  const pctPromo: PromoCode = {
    id: 'p1',
    code: 'SUMMIT10',
    description: 'Diskon 10%',
    discountType: 'percent',
    discountValue: 10,
    minParticipants: 2,
    maxDiscountAmount: 150000,
    quota: 50,
    usedCount: 2,
    validUntil: '2030-01-01T00:00:00.000Z',
    isActive: true,
  };

  const result = calculateBookingPrice({
    unitPrice: 1200000,
    participantCount: 2,
    promo: pctPromo,
    nowIso: '2026-12-01T00:00:00.000Z',
  });
  assert.equal(result.subtotal, 2400000);
  assert.equal(result.discountAmount, 150000);
  assert.equal(result.totalAmount, 2250000);
  assert.equal(result.appliedPromoCode, 'SUMMIT10');

  const belowMin = calculateBookingPrice({
    unitPrice: 1200000,
    participantCount: 1,
    promo: pctPromo,
    nowIso: '2026-12-01T00:00:00.000Z',
  });
  assert.equal(belowMin.discountAmount, 0);
  assert.equal(belowMin.appliedPromoCode, undefined);
});

test('isBookingExpired respects status and deadline', () => {
  assert.equal(
    isBookingExpired({ status: 'pending_payment', expiresAt: '2026-01-01T00:00:00.000Z' }, Date.parse('2026-01-01T00:01:00.000Z')),
    true
  );
  assert.equal(
    isBookingExpired({ status: 'confirmed', expiresAt: '2026-01-01T00:00:00.000Z' }, Date.parse('2026-01-02T00:00:00.000Z')),
    false
  );
});

test('generateBookingCode follows BT-YYYYMMDD-XXXX format', () => {
  const code = generateBookingCode(new Date('2026-12-13T10:00:00.000Z'), 'ab12');
  assert.equal(code, 'BT-20261213-AB12');
});

test('csvEscapeCell neutralizes formula injection', () => {
  assert.equal(csvEscapeCell('=SUM(A1:A5)'), `"'=SUM(A1:A5)"`);
  assert.equal(csvEscapeCell('Gunung "Rinjani"'), `'"Gunung ""Rinjani"""'`.replace(/^'|'$/g, ''));
});

test('safeExternalUrl blocks javascript: URIs', () => {
  assert.equal(safeExternalUrl('javascript:alert(1)'), '#');
  assert.equal(safeExternalUrl('https://barudaktrip.id/trip'), 'https://barudaktrip.id/trip');
  assert.equal(safeExternalUrl('/trips'), '/trips');
});
