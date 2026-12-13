import type { Booking, PromoCode, TripSchedule } from '../types';

export const SEAT_RESERVATION_MINUTES = 15;

export function formatIDR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(safe);
}

export function formatDateID(dateStr: string): string {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

export function getAvailableSeats(schedule: Pick<TripSchedule, 'capacity' | 'reservedSeats' | 'confirmedSeats'>): number {
  return Math.max(0, schedule.capacity - schedule.reservedSeats - schedule.confirmedSeats);
}

export function canReserveSeats(
  schedule: Pick<TripSchedule, 'capacity' | 'reservedSeats' | 'confirmedSeats' | 'status'>,
  requestedSeats: number
): { ok: boolean; reason?: string; available: number } {
  const available = getAvailableSeats(schedule);
  if (schedule.status === 'closed') {
    return { ok: false, reason: 'Pendaftaran jadwal ini sudah ditutup oleh operator.', available };
  }
  if (schedule.status === 'completed') {
    return { ok: false, reason: 'Jadwal keberangkatan ini sudah selesai.', available };
  }
  if (!Number.isInteger(requestedSeats) || requestedSeats < 1) {
    return { ok: false, reason: 'Jumlah peserta minimal 1 orang.', available };
  }
  if (requestedSeats > available) {
    return {
      ok: false,
      reason: `Kuota tersisa ${available} kursi, tidak mencukupi untuk ${requestedSeats} peserta.`,
      available,
    };
  }
  return { ok: true, available };
}

export interface PriceBreakdown {
  unitPrice: number;
  participantCount: number;
  subtotal: number;
  discountAmount: number;
  totalAmount: number;
  appliedPromoCode?: string;
}

export function calculateBookingPrice(params: {
  unitPrice: number;
  participantCount: number;
  promo?: PromoCode | null;
  referralDiscountPercent?: number;
  nowIso?: string;
}): PriceBreakdown {
  const safeUnit = Math.max(0, Math.round(params.unitPrice));
  const safeCount = Math.max(1, Math.floor(params.participantCount));
  const subtotal = safeUnit * safeCount;

  let discountAmount = 0;
  let appliedPromoCode: string | undefined;

  if (params.promo && params.promo.isActive) {
    const nowTime = params.nowIso ? new Date(params.nowIso).getTime() : Date.now();
    const validUntil = new Date(params.promo.validUntil).getTime();
    const quotaOk = params.promo.usedCount < params.promo.quota;
    const minOk = safeCount >= params.promo.minParticipants;

    if (validUntil >= nowTime && quotaOk && minOk) {
      if (params.promo.discountType === 'percent') {
        const raw = Math.round((subtotal * params.promo.discountValue) / 100);
        discountAmount = params.promo.maxDiscountAmount
          ? Math.min(raw, params.promo.maxDiscountAmount)
          : raw;
      } else {
        discountAmount = Math.min(subtotal, Math.round(params.promo.discountValue));
      }
      appliedPromoCode = params.promo.code;
    }
  } else if (params.referralDiscountPercent && params.referralDiscountPercent > 0) {
    const clampedPct = Math.min(20, Math.max(0, params.referralDiscountPercent));
    discountAmount = Math.round((subtotal * clampedPct) / 100);
  }

  return {
    unitPrice: safeUnit,
    participantCount: safeCount,
    subtotal,
    discountAmount,
    totalAmount: Math.max(0, subtotal - discountAmount),
    appliedPromoCode,
  };
}

export function isBookingExpired(booking: Pick<Booking, 'status' | 'expiresAt'>, nowMs = Date.now()): boolean {
  if (booking.status !== 'pending_payment') return false;
  const expiresMs = new Date(booking.expiresAt).getTime();
  if (Number.isNaN(expiresMs)) return false;
  return nowMs >= expiresMs;
}

export function generateBookingCode(date = new Date(), randomSuffix?: string): string {
  const yyyy = date.getUTCFullYear();
  const mm = String(date.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(date.getUTCDate()).padStart(2, '0');
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = randomSuffix || '';
  if (!suffix) {
    for (let i = 0; i < 4; i++) {
      suffix += chars[Math.floor(Math.random() * chars.length)];
    }
  }
  return `BT-${yyyy}${mm}${dd}-${suffix.toUpperCase()}`;
}

export function csvEscapeCell(value: unknown): string {
  const str = String(value ?? '');
  // Neutralize formula injection in spreadsheet software
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function buildCsv(headers: string[], rows: unknown[][]): string {
  const headerLine = headers.map(csvEscapeCell).join(',');
  const dataLines = rows.map((row) => row.map(csvEscapeCell).join(','));
  return [headerLine, ...dataLines].join('\n');
}

export function getBookingStatusLabel(status: Booking['status']): string {
  switch (status) {
    case 'pending_payment':
      return 'Menunggu Pembayaran';
    case 'confirmed':
      return 'Terkonfirmasi';
    case 'cancelled':
      return 'Dibatalkan';
    case 'expired':
      return 'Kedaluwarsa';
    case 'completed':
      return 'Selesai';
    case 'refunded':
      return 'Refund Selesai';
  }
}

export function safeExternalUrl(url: string | undefined): string {
  if (!url) return '#';
  const trimmed = url.trim();
  if (trimmed.startsWith('/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return '#';
  }
  return '#';
}
