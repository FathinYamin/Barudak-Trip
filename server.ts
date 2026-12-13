import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import {
  buildCsv,
  calculateBookingPrice,
  canReserveSeats,
  generateBookingCode,
  SEAT_RESERVATION_MINUTES,
} from './src/utils/bookingLogic';
import type {
  Booking,
  BookingParticipant,
  ETicket,
  HomepageSection,
  IntegrationStatus,
  Trip,
  TripSchedule,
  UserProfile,
} from './src/types';
import {
  checkRateLimit,
  hashPassword,
  isValidEmail,
  sanitizeText,
  signSessionToken,
  timingSafeStringEqual,
  verifyPassword,
  verifySessionToken,
  type SessionPayload,
} from './server/security';
import {
  createMidtransSnapTransaction,
  isMidtransConfigured,
  isMidtransProduction,
  verifyMidtransWebhookSignature,
} from './server/integrations/midtrans';
import {
  dispatchNotification,
  isEmailConfigured,
  isWhatsAppConfigured,
} from './server/integrations/notifications';
import { db } from './server/store';

interface AuthRequest extends Request {
  session?: SessionPayload;
}

const app = express();
app.set('trust proxy', 1);
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});
app.use(express.json({ limit: '1mb' }));

// Periodically release expired pending_payment seat reservations
setInterval(() => {
  db.expirePendingBookings();
}, 30_000);

function getIntegrationStatus(): IntegrationStatus {
  const state = db.getState();
  return {
    supabaseConfigured: Boolean(process.env.SUPABASE_URL?.trim() && process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()),
    midtransConfigured: isMidtransConfigured(),
    midtransIsProduction: isMidtransProduction(),
    whatsappConfigured: isWhatsAppConfigured(),
    emailConfigured: isEmailConfigured(),
    adminClaimed: Boolean(state.adminCredentialHash),
    adminPasscodeFromEnv: Boolean(process.env.ADMIN_ACCESS_PASSCODE?.trim()),
  };
}

function extractToken(req: Request): string | undefined {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return undefined;
  return header.slice(7).trim();
}

function optionalAuth(req: AuthRequest, _res: Response, next: NextFunction) {
  const payload = verifySessionToken(extractToken(req));
  if (payload) req.session = payload;
  next();
}

function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const payload = verifySessionToken(extractToken(req));
  if (!payload) {
    res.status(401).json({ error: 'Sesi tidak valid atau telah berakhir. Silakan masuk kembali.' });
    return;
  }
  req.session = payload;
  next();
}

function requireAdmin(req: AuthRequest, res: Response, next: NextFunction) {
  const payload = verifySessionToken(extractToken(req));
  if (!payload) {
    res.status(401).json({ error: 'Autentikasi admin diperlukan.' });
    return;
  }
  if (!['staff', 'admin', 'super_admin'].includes(payload.role)) {
    res.status(403).json({ error: 'Akses ditolak. Memerlukan hak akses operator atau admin.' });
    return;
  }
  req.session = payload;
  next();
}

function requireRole(allowedRoles: Array<'staff' | 'admin' | 'super_admin'>) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    const payload = verifySessionToken(extractToken(req));
    if (!payload) {
      res.status(401).json({ error: 'Autentikasi admin diperlukan.' });
      return;
    }
    if (!allowedRoles.includes(payload.role as 'staff' | 'admin' | 'super_admin')) {
      res.status(403).json({ error: 'Akses ditolak. Hak peran Anda tidak mencukupi untuk tindakan ini.' });
      return;
    }
    req.session = payload;
    next();
  };
}

function stripPassword(user: UserProfile & { passwordHash?: string }): UserProfile {
  const { passwordHash: _ignored, ...safe } = user;
  return safe;
}

async function queueAndLogNotification(params: {
  eventKey: string;
  recipient: string;
  subject: string;
  body: string;
  userId?: string | null;
}) {
  const state = db.getState();
  const templates = state.notificationTemplates.filter((t) => t.eventKey === params.eventKey && t.isActive);

  if (params.userId) {
    state.inAppNotifications.unshift({
      id: `inapp-${crypto.randomUUID().slice(0, 8)}`,
      userId: params.userId,
      title: params.subject,
      message: params.body,
      isRead: false,
      createdAt: new Date().toISOString(),
    });
  }

  for (const tpl of templates) {
    const res = await dispatchNotification({
      channel: tpl.channel,
      recipient: params.recipient,
      subject: params.subject,
      body: params.body,
      whatsappTemplateName: tpl.whatsappTemplateName,
    });
    state.notificationLogs.unshift({
      id: `nlog-${crypto.randomUUID().slice(0, 8)}`,
      eventKey: params.eventKey,
      channel: tpl.channel,
      recipient: params.recipient,
      subject: params.subject,
      status: res.status,
      errorMessage: res.errorMessage,
      createdAt: new Date().toISOString(),
    });
  }
  db.save();
}

function issueETicketForBooking(booking: Booking): ETicket {
  const state = db.getState();
  const existing = state.tickets.find((t) => t.bookingId === booking.id);
  if (existing) return existing;

  const trip = state.trips.find((t) => t.id === booking.tripId);
  const schedule = state.schedules.find((s) => s.id === booking.scheduleId);
  const ticketCode = `TKT-${booking.bookingCode}`;
  const qrPayload = JSON.stringify({
    v: 1,
    ticketCode,
    bookingCode: booking.bookingCode,
    trip: trip?.mountainName || 'BARUDAK TRIP',
    departure: schedule?.departureDate || '',
    pax: booking.participantCount,
    sig: crypto.createHash('sha256').update(`${ticketCode}:${booking.id}`).digest('hex').slice(0, 12),
  });

  const ticket: ETicket = {
    id: `tkt-${crypto.randomUUID().slice(0, 8)}`,
    ticketCode,
    bookingId: booking.id,
    bookingCode: booking.bookingCode,
    qrPayload,
    tripTitle: trip?.title || 'BARUDAK TRIP',
    departureDate: schedule?.departureDate || '',
    meetingPoint: schedule?.meetingPoint || '',
    customerName: booking.customerName,
    participantCount: booking.participantCount,
    issuedAt: new Date().toISOString(),
    checkedInAt: null,
    checkedInBy: null,
    checkInCount: 0,
  };
  state.tickets.unshift(ticket);
  db.save();
  return ticket;
}

// ============================================================
// PUBLIC API
// ============================================================

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'BARUDAK TRIP API', integrations: getIntegrationStatus() });
});

app.get('/api/public/site', (_req, res) => {
  db.expirePendingBookings();
  const state = db.getState();
  res.json({
    settings: state.siteSettings,
    homepageSections: [...state.homepageSections].sort((a, b) => a.sortOrder - b.sortOrder),
    destinations: state.destinations.map((d) => ({
      ...d,
      tripCount: state.trips.filter((t) => t.destinationId === d.id && t.isPublished).length,
    })),
    trips: state.trips.filter((t) => t.isPublished),
    schedules: state.schedules,
    testimonials: state.testimonials.filter((t) => t.isVisible),
    faqs: [...state.faqs].filter((f) => f.isVisible).sort((a, b) => a.sortOrder - b.sortOrder),
    gallery: state.gallery.filter((g) => g.isVisible),
    blogPosts: state.blogPosts.filter((b) => b.status === 'published'),
    emergencyContacts: state.emergencyContacts,
    integrations: getIntegrationStatus(),
  });
});

app.get('/api/public/trips/:slug', (req, res) => {
  db.expirePendingBookings();
  const state = db.getState();
  const trip = state.trips.find((t) => (t.slug === req.params.slug || t.id === req.params.slug) && t.isPublished);
  if (!trip) {
    res.status(404).json({ error: 'Paket trip tidak ditemukan.' });
    return;
  }
  const destination = state.destinations.find((d) => d.id === trip.destinationId) || null;
  const schedules = state.schedules
    .filter((s) => s.tripId === trip.id)
    .sort((a, b) => a.departureDate.localeCompare(b.departureDate));
  const reviews = state.reviews.filter((r) => r.tripId === trip.id);
  res.json({ trip, destination, schedules, reviews });
});

app.post('/api/public/promo/validate', (req, res) => {
  const code = sanitizeText(req.body?.code, 40).toUpperCase();
  const unitPrice = Number(req.body?.unitPrice || 0);
  const participantCount = Math.max(1, Number(req.body?.participantCount || 1));
  const state = db.getState();

  const promo = state.promoCodes.find((p) => p.code.toUpperCase() === code && p.isActive);
  if (promo) {
    const breakdown = calculateBookingPrice({ unitPrice, participantCount, promo });
    if (breakdown.discountAmount > 0) {
      res.json({ valid: true, type: 'promo', code: promo.code, description: promo.description, breakdown });
      return;
    }
    res.status(400).json({ valid: false, error: `Kode ${promo.code} memerlukan minimal ${promo.minParticipants} peserta atau kuota habis.` });
    return;
  }

  const referral = state.referralCodes.find((r) => r.code.toUpperCase() === code && r.isActive);
  if (referral) {
    const breakdown = calculateBookingPrice({
      unitPrice,
      participantCount,
      referralDiscountPercent: referral.discountPercent,
    });
    res.json({
      valid: true,
      type: 'referral',
      code: referral.code,
      description: `Potongan referral ${referral.discountPercent}% dari ${referral.ownerName}`,
      breakdown,
    });
    return;
  }

  res.status(404).json({ valid: false, error: 'Kode promo atau referral tidak ditemukan.' });
});

// ============================================================
// AUTHENTICATION (CUSTOMER & ADMIN)
// ============================================================

app.post('/api/auth/register', (req, res) => {
  if (!checkRateLimit(`reg:${req.ip}`, 10, 60_000)) {
    res.status(429).json({ error: 'Terlalu banyak percobaan pendaftaran. Coba beberapa menit lagi.' });
    return;
  }

  const fullName = sanitizeText(req.body?.fullName, 120);
  const email = sanitizeText(req.body?.email, 160).toLowerCase();
  const phone = sanitizeText(req.body?.phone, 32);
  const password = String(req.body?.password || '');

  if (!fullName || !isValidEmail(email) || password.length < 8) {
    res.status(400).json({ error: 'Nama lengkap, email valid, dan password minimal 8 karakter wajib diisi.' });
    return;
  }

  const state = db.getState();
  if (state.users.some((u) => u.email === email)) {
    res.status(409).json({ error: 'Email sudah terdaftar. Silakan masuk ke akun Anda.' });
    return;
  }

  const userId = `usr-${crypto.randomUUID().slice(0, 10)}`;
  const refPrefix = fullName.replace(/[^a-zA-Z]/g, '').slice(0, 4).toUpperCase() || 'BT';
  const referralCode = `${refPrefix}${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

  const newUser = {
    id: userId,
    email,
    fullName,
    phone,
    role: 'customer' as const,
    referralCode,
    passwordHash: hashPassword(password),
    createdAt: new Date().toISOString(),
  };

  state.users.push(newUser);
  state.referralCodes.push({
    id: `ref-${crypto.randomUUID().slice(0, 8)}`,
    code: referralCode,
    ownerUserId: userId,
    ownerName: fullName,
    discountPercent: 5,
    usageCount: 0,
    isActive: true,
  });
  db.save();

  const token = signSessionToken({ userId, email, role: 'customer' });
  res.status(201).json({ token, user: stripPassword(newUser) });
});

app.post('/api/auth/login', (req, res) => {
  if (!checkRateLimit(`login:${req.ip}`, 15, 60_000)) {
    res.status(429).json({ error: 'Terlalu banyak percobaan login. Silakan tunggu sebentar.' });
    return;
  }

  const email = sanitizeText(req.body?.email, 160).toLowerCase();
  const password = String(req.body?.password || '');
  const state = db.getState();

  const user = state.users.find((u) => u.email === email);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    res.status(401).json({ error: 'Email atau password tidak sesuai.' });
    return;
  }

  const token = signSessionToken({ userId: user.id, email: user.email, role: user.role });
  res.json({ token, user: stripPassword(user) });
});

app.get('/api/auth/me', requireAuth, (req: AuthRequest, res) => {
  const session = req.session!;
  if (session.role === 'super_admin' && session.userId === 'admin-root') {
    res.json({
      user: {
        id: 'admin-root',
        email: session.email,
        fullName: 'Administrator BARUDAK TRIP',
        phone: db.getState().siteSettings.contactPhone,
        role: 'super_admin',
        referralCode: 'BARUDAKADMIN',
        createdAt: new Date().toISOString(),
      },
    });
    return;
  }
  const user = db.getState().users.find((u) => u.id === session.userId);
  if (!user) {
    res.status(404).json({ error: 'Profil pengguna tidak ditemukan.' });
    return;
  }
  res.json({ user: stripPassword(user) });
});

// Admin first-run claim (locked once claimed or when ADMIN_ACCESS_PASSCODE env var is set)
app.post('/api/auth/admin/claim', (req, res) => {
  if (process.env.ADMIN_ACCESS_PASSCODE?.trim()) {
    res.status(403).json({ error: 'Admin passcode dikelola melalui environment server.' });
    return;
  }
  const state = db.getState();
  if (state.adminCredentialHash) {
    res.status(409).json({ error: 'Password admin sudah dikonfigurasi. Silakan masuk melalui formulir login admin.' });
    return;
  }

  const email = sanitizeText(req.body?.email || 'admin@barudaktrip.id', 160).toLowerCase();
  const password = String(req.body?.password || '');
  if (!isValidEmail(email) || password.length < 8) {
    res.status(400).json({ error: 'Masukkan email valid dan password admin minimal 8 karakter.' });
    return;
  }

  state.adminEmail = email;
  state.adminCredentialHash = hashPassword(password);
  db.addAuditLog({
    actorEmail: email,
    actorRole: 'super_admin',
    action: 'ADMIN_PASSWORD_CLAIMED',
    entityType: 'auth',
    entityId: 'admin-root',
    details: 'Setup awal password administrator selesai dan terkunci.',
  });

  const token = signSessionToken({ userId: 'admin-root', email, role: 'super_admin' });
  res.status(201).json({
    token,
    user: {
      id: 'admin-root',
      email,
      fullName: 'Administrator BARUDAK TRIP',
      phone: state.siteSettings.contactPhone,
      role: 'super_admin',
      referralCode: 'BARUDAKADMIN',
      createdAt: new Date().toISOString(),
    },
  });
});

app.post('/api/auth/admin/login', (req, res) => {
  if (!checkRateLimit(`admin-login:${req.ip}`, 10, 60_000)) {
    res.status(429).json({ error: 'Terlalu banyak percobaan login admin.' });
    return;
  }

  const password = String(req.body?.password || '');
  const state = db.getState();
  const envPasscode = process.env.ADMIN_ACCESS_PASSCODE?.trim();

  let verified = false;
  let email = state.adminEmail || 'admin@barudaktrip.id';

  if (envPasscode) {
    verified = timingSafeStringEqual(password, envPasscode);
    email = sanitizeText(req.body?.email || email, 160).toLowerCase();
  } else if (state.adminCredentialHash) {
    verified = verifyPassword(password, state.adminCredentialHash);
  } else {
    res.status(400).json({ error: 'Akun admin belum diinisialisasi. Gunakan formulir setup awal.' });
    return;
  }

  if (!verified) {
    res.status(401).json({ error: 'Kredensial admin tidak valid.' });
    return;
  }

  const token = signSessionToken({ userId: 'admin-root', email, role: 'super_admin' });
  res.json({
    token,
    user: {
      id: 'admin-root',
      email,
      fullName: 'Administrator BARUDAK TRIP',
      phone: state.siteSettings.contactPhone,
      role: 'super_admin',
      referralCode: 'BARUDAKADMIN',
      createdAt: new Date().toISOString(),
    },
  });
});

// ============================================================
// BOOKING & CHECKOUT (WITH CONCURRENCY GUARD & IDEMPOTENCY)
// ============================================================

app.post('/api/bookings', optionalAuth, async (req: AuthRequest, res) => {
  db.expirePendingBookings();
  if (!checkRateLimit(`book:${req.ip}`, 20, 60_000)) {
    res.status(429).json({ error: 'Terlalu banyak permintaan booking. Mohon tunggu sebentar.' });
    return;
  }

  const state = db.getState();
  const idempotencyKey = sanitizeText(req.body?.idempotencyKey, 120) || undefined;

  if (idempotencyKey) {
    const existing = state.bookings.find((b) => b.idempotencyKey === idempotencyKey);
    if (existing) {
      const payment = state.payments.find((p) => p.bookingId === existing.id) || null;
      res.json({ booking: existing, payment, idempotent: true });
      return;
    }
  }

  const tripId = sanitizeText(req.body?.tripId, 80);
  const scheduleId = sanitizeText(req.body?.scheduleId, 80);
  const customerName = sanitizeText(req.body?.customerName, 120);
  const customerEmail = sanitizeText(req.body?.customerEmail, 160).toLowerCase();
  const customerPhone = sanitizeText(req.body?.customerPhone, 32);
  const termsAccepted = Boolean(req.body?.termsAccepted);
  const promoCodeInput = sanitizeText(req.body?.promoCode, 40).toUpperCase();
  const rawParticipants = Array.isArray(req.body?.participants) ? req.body.participants : [];

  if (!tripId || !scheduleId || !customerName || !isValidEmail(customerEmail) || !customerPhone) {
    res.status(400).json({ error: 'Data pemesan tidak lengkap atau email tidak valid.' });
    return;
  }
  if (!termsAccepted) {
    res.status(400).json({ error: 'Anda wajib menyetujui syarat dan ketentuan pendakian.' });
    return;
  }

  const participantCount = rawParticipants.length;
  if (participantCount < 1 || participantCount > 12) {
    res.status(400).json({ error: 'Jumlah peserta harus antara 1 sampai 12 orang per transaksi.' });
    return;
  }

  const trip = state.trips.find((t) => t.id === tripId && t.isPublished);
  const schedule = state.schedules.find((s) => s.id === scheduleId && s.tripId === tripId);
  if (!trip || !schedule) {
    res.status(404).json({ error: 'Paket trip atau jadwal keberangkatan tidak ditemukan.' });
    return;
  }

  const seatCheck = canReserveSeats(schedule, participantCount);
  if (!seatCheck.ok) {
    res.status(409).json({ error: seatCheck.reason });
    return;
  }

  const participants: BookingParticipant[] = rawParticipants.map((p: Record<string, unknown>, idx: number) => ({
    id: `prt-${crypto.randomUUID().slice(0, 8)}`,
    bookingId: '',
    fullName: sanitizeText(p.fullName, 120) || `Peserta ${idx + 1}`,
    idNumber: sanitizeText(p.idNumber, 40) || '-',
    gender: p.gender === 'P' ? 'P' : 'L',
    phone: sanitizeText(p.phone, 32) || customerPhone,
    emergencyName: sanitizeText(p.emergencyName, 120) || '-',
    emergencyPhone: sanitizeText(p.emergencyPhone, 32) || '-',
    medicalNote: sanitizeText(p.medicalNote, 240),
    sizeShirt: ['S', 'M', 'L', 'XL', 'XXL'].includes(String(p.sizeShirt))
      ? (p.sizeShirt as BookingParticipant['sizeShirt'])
      : 'L',
  }));

  const unitPrice = schedule.priceOverride ?? trip.basePrice;
  const promo = state.promoCodes.find((p) => p.code.toUpperCase() === promoCodeInput && p.isActive) || null;
  const referral = !promo
    ? state.referralCodes.find((r) => r.code.toUpperCase() === promoCodeInput && r.isActive) || null
    : null;

  const breakdown = calculateBookingPrice({
    unitPrice,
    participantCount,
    promo,
    referralDiscountPercent: referral?.discountPercent,
  });

  // Atomically reserve seats synchronously inside Node single-threaded event loop before async payment call
  schedule.reservedSeats += participantCount;
  if (schedule.reservedSeats + schedule.confirmedSeats >= schedule.capacity) {
    schedule.status = 'full';
  }

  const now = new Date();
  const expiresAt = new Date(now.getTime() + SEAT_RESERVATION_MINUTES * 60_000).toISOString();
  const bookingId = `bkg-${crypto.randomUUID().slice(0, 10)}`;
  let bookingCode = generateBookingCode(now);
  while (state.bookings.some((b) => b.bookingCode === bookingCode)) {
    bookingCode = generateBookingCode(now);
  }

  participants.forEach((p) => {
    p.bookingId = bookingId;
  });

  const booking: Booking = {
    id: bookingId,
    bookingCode,
    userId: req.session?.userId ?? null,
    customerEmail,
    customerName,
    customerPhone,
    tripId: trip.id,
    scheduleId: schedule.id,
    participantCount,
    unitPrice: breakdown.unitPrice,
    subtotal: breakdown.subtotal,
    discountAmount: breakdown.discountAmount,
    totalAmount: breakdown.totalAmount,
    promoCode: breakdown.appliedPromoCode,
    referralCodeUsed: referral?.code,
    status: 'pending_payment',
    termsAccepted: true,
    expiresAt,
    idempotencyKey,
    notes: sanitizeText(req.body?.notes, 300),
    participants,
    statusHistory: [
      {
        status: 'pending_payment',
        note: `Reservasi kursi dibuat (${SEAT_RESERVATION_MINUTES} menit batas pembayaran).`,
        actor: customerEmail,
        at: now.toISOString(),
      },
    ],
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };

  if (promo && breakdown.appliedPromoCode) {
    promo.usedCount += 1;
  }
  if (referral) {
    referral.usageCount += 1;
  }

  state.bookings.unshift(booking);

  // Create Midtrans Snap transaction strictly on the backend
  const midtransRes = await createMidtransSnapTransaction(booking, trip.title);
  const payment = {
    id: `pay-${crypto.randomUUID().slice(0, 8)}`,
    bookingId: booking.id,
    orderId: midtransRes.orderId,
    provider: 'midtrans' as const,
    snapToken: midtransRes.snapToken,
    redirectUrl: midtransRes.redirectUrl,
    grossAmount: booking.totalAmount,
    status: 'pending' as const,
    integrationConfigured: midtransRes.configured,
    rawStatusNote: midtransRes.note,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };
  state.payments.unshift(payment);

  db.addAuditLog({
    actorEmail: customerEmail,
    actorRole: req.session?.role || 'guest',
    action: 'BOOKING_CREATED',
    entityType: 'booking',
    entityId: booking.bookingCode,
    details: `${trip.title} — ${participantCount} peserta — Total Rp${booking.totalAmount}`,
  });

  await queueAndLogNotification({
    eventKey: 'booking_created',
    recipient: customerPhone,
    subject: `Reservasi BARUDAK TRIP ${booking.bookingCode}`,
    body: `Halo ${customerName}, reservasi ${booking.bookingCode} untuk ${trip.title} telah dibuat. Batas pembayaran: ${expiresAt}.`,
    userId: booking.userId,
  });

  await queueAndLogNotification({
    eventKey: 'admin_new_booking',
    recipient: state.siteSettings.contactEmail,
    subject: `[ADMIN] Booking Baru ${booking.bookingCode}`,
    body: `${customerName} memesan ${participantCount} kursi untuk ${trip.title}.`,
  });

  db.save();
  res.status(201).json({ booking, payment, trip, schedule });
});

app.get('/api/bookings/:bookingCode', optionalAuth, (req: AuthRequest, res) => {
  db.expirePendingBookings();
  const state = db.getState();
  const booking = state.bookings.find((b) => b.bookingCode === req.params.bookingCode);
  if (!booking) {
    res.status(404).json({ error: 'Kode booking tidak ditemukan.' });
    return;
  }
  const isOwner = req.session && booking.userId && booking.userId === req.session.userId;
  const isAdmin = req.session && ['staff', 'admin', 'super_admin'].includes(req.session.role);
  const payment = state.payments.find((p) => p.bookingId === booking.id) || null;
  const trip = state.trips.find((t) => t.id === booking.tripId) || null;
  const schedule = state.schedules.find((s) => s.id === booking.scheduleId) || null;
  const ticket = state.tickets.find((t) => t.bookingId === booking.id) || null;

  // Mask participant national IDs for unauthenticated public checkout links
  const safeBooking = isOwner || isAdmin
    ? booking
    : {
        ...booking,
        participants: booking.participants.map((p) => ({
          ...p,
          idNumber: p.idNumber.length > 4 ? `****${p.idNumber.slice(-4)}` : '****',
        })),
      };

  res.json({ booking: safeBooking, payment, trip, schedule, ticket });
});

// Official Midtrans Webhook Endpoint (signature verified, idempotent)
app.post('/api/payments/midtrans/webhook', async (req, res) => {
  const { order_id, status_code, gross_amount, signature_key, transaction_status, fraud_status, payment_type, transaction_id } =
    req.body || {};

  if (!order_id || !status_code || !gross_amount || !signature_key) {
    res.status(400).json({ error: 'Payload webhook Midtrans tidak lengkap.' });
    return;
  }

  const verification = verifyMidtransWebhookSignature({
    orderId: String(order_id),
    statusCode: String(status_code),
    grossAmount: String(gross_amount),
    signatureKey: String(signature_key),
  });

  if (!verification.configured) {
    res.status(503).json({ error: 'Midtrans server key belum dikonfigurasi pada server.' });
    return;
  }
  if (!verification.verified) {
    res.status(403).json({ error: 'Signature Midtrans tidak valid.' });
    return;
  }

  const state = db.getState();
  const idempotencyHash = crypto
    .createHash('sha256')
    .update(`${order_id}:${status_code}:${transaction_status}:${gross_amount}`)
    .digest('hex');

  if (state.webhookEvents.some((e) => e.idempotencyHash === idempotencyHash)) {
    res.json({ ok: true, idempotent: true });
    return;
  }

  state.webhookEvents.unshift({
    id: `wh-${crypto.randomUUID().slice(0, 8)}`,
    orderId: String(order_id),
    statusCode: String(status_code),
    transactionStatus: String(transaction_status || ''),
    signatureVerified: true,
    idempotencyHash,
    receivedAt: new Date().toISOString(),
  });

  const payment = state.payments.find((p) => p.orderId === order_id);
  if (!payment) {
    db.save();
    res.json({ ok: true, message: 'Event tercatat, payment order belum ada.' });
    return;
  }

  const booking = state.bookings.find((b) => b.id === payment.bookingId);
  if (!booking) {
    db.save();
    res.json({ ok: true });
    return;
  }

  // CRITICAL: Reject amount mismatch so forged or mismatched notifications cannot confirm a booking
  const receivedAmount = Math.round(Number(gross_amount));
  const expectedAmount = Math.round(payment.grossAmount);
  if (!Number.isFinite(receivedAmount) || receivedAmount !== expectedAmount) {
    db.addAuditLog({
      actorEmail: 'midtrans-webhook',
      actorRole: 'system',
      action: 'WEBHOOK_AMOUNT_MISMATCH',
      entityType: 'payment',
      entityId: payment.orderId,
      details: `Nominal webhook (${receivedAmount}) tidak cocok dengan tagihan (${expectedAmount}).`,
    });
    res.status(400).json({ error: 'Nominal transaksi tidak sesuai dengan tagihan.' });
    return;
  }

  const isPaid =
    transaction_status === 'settlement' ||
    (transaction_status === 'capture' && fraud_status === 'accept');

  payment.transactionId = transaction_id ? String(transaction_id) : payment.transactionId;
  payment.paymentType = payment_type ? String(payment_type) : payment.paymentType;
  payment.updatedAt = new Date().toISOString();

  if (isPaid && booking.status === 'pending_payment') {
    payment.status = 'settlement';
    booking.status = 'confirmed';
    booking.updatedAt = new Date().toISOString();
    booking.statusHistory.push({
      status: 'confirmed',
      note: 'Pembayaran terverifikasi oleh webhook Midtrans.',
      actor: 'midtrans-webhook',
      at: booking.updatedAt,
    });
    const schedule = state.schedules.find((s) => s.id === booking.scheduleId);
    if (schedule) {
      schedule.reservedSeats = Math.max(0, schedule.reservedSeats - booking.participantCount);
      schedule.confirmedSeats += booking.participantCount;
    }
    const ticket = issueETicketForBooking(booking);
    await queueAndLogNotification({
      eventKey: 'payment_confirmed',
      recipient: booking.customerEmail,
      subject: `E-Ticket Terbit — ${booking.bookingCode}`,
      body: `Pembayaran terverifikasi. Kode tiket Anda: ${ticket.ticketCode}.`,
      userId: booking.userId,
    });
  } else if (['expire', 'cancel', 'deny'].includes(String(transaction_status))) {
    payment.status = transaction_status;
    if (booking.status === 'pending_payment') {
      booking.status = transaction_status === 'expire' ? 'expired' : 'cancelled';
      booking.updatedAt = new Date().toISOString();
      booking.statusHistory.push({
        status: booking.status,
        note: `Webhook Midtrans status: ${transaction_status}`,
        actor: 'midtrans-webhook',
        at: booking.updatedAt,
      });
      const schedule = state.schedules.find((s) => s.id === booking.scheduleId);
      if (schedule) {
        schedule.reservedSeats = Math.max(0, schedule.reservedSeats - booking.participantCount);
        if (schedule.status === 'full' && schedule.reservedSeats + schedule.confirmedSeats < schedule.capacity) {
          schedule.status = 'open';
        }
      }
    }
  }

  db.save();
  res.json({ ok: true, verified: true });
});

// ============================================================
// CUSTOMER DASHBOARD API
// ============================================================

app.get('/api/customer/dashboard', requireAuth, (req: AuthRequest, res) => {
  db.expirePendingBookings();
  const state = db.getState();
  const userId = req.session!.userId;
  const user = state.users.find((u) => u.id === userId);
  if (!user) {
    res.status(404).json({ error: 'Akun pelanggan tidak ditemukan.' });
    return;
  }

  const bookings = state.bookings.filter((b) => b.userId === userId);
  const bookingIds = new Set(bookings.map((b) => b.id));
  const payments = state.payments.filter((p) => bookingIds.has(p.bookingId));
  const tickets = state.tickets.filter((t) => bookingIds.has(t.bookingId));
  const refunds = state.refunds.filter((r) => bookingIds.has(r.bookingId));
  const notifications = state.inAppNotifications.filter((n) => n.userId === userId);
  const referral = state.referralCodes.find((r) => r.ownerUserId === userId) || null;
  const reviews = state.reviews.filter((r) => r.userId === userId);

  res.json({
    profile: stripPassword(user),
    bookings,
    payments,
    tickets,
    refunds,
    notifications,
    referral,
    reviews,
    trips: state.trips,
    schedules: state.schedules,
  });
});

app.put('/api/customer/profile', requireAuth, (req: AuthRequest, res) => {
  const state = db.getState();
  const user = state.users.find((u) => u.id === req.session!.userId);
  if (!user) {
    res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
    return;
  }
  user.fullName = sanitizeText(req.body?.fullName, 120) || user.fullName;
  user.phone = sanitizeText(req.body?.phone, 32);
  user.city = sanitizeText(req.body?.city, 80);
  user.emergencyContactName = sanitizeText(req.body?.emergencyContactName, 120);
  user.emergencyContactPhone = sanitizeText(req.body?.emergencyContactPhone, 32);
  db.save();
  res.json({ profile: stripPassword(user) });
});

app.post('/api/customer/refunds', requireAuth, (req: AuthRequest, res) => {
  const state = db.getState();
  const bookingId = sanitizeText(req.body?.bookingId, 80);
  const reason = sanitizeText(req.body?.reason, 500);
  const bankInfo = sanitizeText(req.body?.bankInfo, 200);

  const booking = state.bookings.find(
    (b) => b.id === bookingId && b.userId === req.session!.userId
  );
  if (!booking) {
    res.status(404).json({ error: 'Booking tidak ditemukan pada akun Anda.' });
    return;
  }
  if (!reason || !bankInfo) {
    res.status(400).json({ error: 'Alasan pembatalan dan informasi rekening wajib diisi.' });
    return;
  }

  const refund = {
    id: `rfd-${crypto.randomUUID().slice(0, 8)}`,
    bookingId: booking.id,
    bookingCode: booking.bookingCode,
    userId: req.session!.userId,
    amountRequested: booking.totalAmount,
    reason,
    bankInfo,
    status: 'pending' as const,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  state.refunds.unshift(refund);
  db.addAuditLog({
    actorEmail: req.session!.email,
    actorRole: req.session!.role,
    action: 'REFUND_REQUESTED',
    entityType: 'refund',
    entityId: refund.id,
    details: `Pengajuan refund untuk ${booking.bookingCode}`,
  });
  res.status(201).json({ refund });
});

app.post('/api/customer/reviews', requireAuth, (req: AuthRequest, res) => {
  const state = db.getState();
  const tripId = sanitizeText(req.body?.tripId, 80);
  const rating = Math.min(5, Math.max(1, Number(req.body?.rating || 5)));
  const comment = sanitizeText(req.body?.comment, 800);
  const user = state.users.find((u) => u.id === req.session!.userId);
  if (!user || !tripId || !comment) {
    res.status(400).json({ error: 'Data ulasan tidak lengkap.' });
    return;
  }
  const trip = state.trips.find((t) => t.id === tripId);
  if (!trip) {
    res.status(404).json({ error: 'Trip tidak ditemukan.' });
    return;
  }

  const review = {
    id: `rev-${crypto.randomUUID().slice(0, 8)}`,
    tripId,
    userId: user.id,
    authorName: user.fullName,
    rating,
    comment,
    departureMonth: new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(new Date()),
    createdAt: new Date().toISOString(),
  };
  state.reviews.unshift(review);
  const tripReviews = state.reviews.filter((r) => r.tripId === tripId);
  trip.reviewCount = tripReviews.length;
  trip.ratingAvg = Number((tripReviews.reduce((acc, r) => acc + r.rating, 0) / tripReviews.length).toFixed(1));
  db.save();
  res.status(201).json({ review });
});

// ============================================================
// ADMIN DASHBOARD & CMS API
// ============================================================

app.get('/api/admin/overview', requireAdmin, (_req, res) => {
  db.expirePendingBookings();
  const state = db.getState();
  const confirmedBookings = state.bookings.filter((b) => ['confirmed', 'completed'].includes(b.status));
  const pendingBookings = state.bookings.filter((b) => b.status === 'pending_payment');
  const totalRevenue = confirmedBookings.reduce((sum, b) => sum + b.totalAmount, 0);
  const totalParticipants = state.bookings
    .filter((b) => !['cancelled', 'expired', 'refunded'].includes(b.status))
    .reduce((sum, b) => sum + b.participantCount, 0);

  res.json({
    metrics: {
      totalBookings: state.bookings.length,
      totalParticipants,
      totalRevenue,
      pendingPayments: pendingBookings.length,
      confirmedBookings: confirmedBookings.length,
      upcomingDepartures: state.schedules.filter((s) => s.status === 'open').length,
      totalTrips: state.trips.length,
      totalCustomers: state.users.length,
    },
    bookings: state.bookings,
    trips: state.trips,
    destinations: state.destinations,
    schedules: state.schedules,
    customers: state.users.map(stripPassword),
    payments: state.payments,
    webhookEvents: state.webhookEvents,
    refunds: state.refunds,
    tickets: state.tickets,
    promoCodes: state.promoCodes,
    referralCodes: state.referralCodes,
    blogPosts: state.blogPosts,
    gallery: state.gallery,
    testimonials: state.testimonials,
    faqs: state.faqs,
    siteSettings: state.siteSettings,
    homepageSections: [...state.homepageSections].sort((a, b) => a.sortOrder - b.sortOrder),
    notificationTemplates: state.notificationTemplates,
    notificationLogs: state.notificationLogs,
    emergencyContacts: state.emergencyContacts,
    operationalChecklists: state.operationalChecklists,
    auditLogs: state.auditLogs,
    integrations: getIntegrationStatus(),
  });
});

app.post('/api/admin/trips', requireAdmin, (req: AuthRequest, res) => {
  const state = db.getState();
  const body = req.body || {};
  const title = sanitizeText(body.title, 140);
  const mountainName = sanitizeText(body.mountainName, 100);
  if (!title || !mountainName) {
    res.status(400).json({ error: 'Judul paket dan nama gunung wajib diisi.' });
    return;
  }

  const slug = `${mountainName}-${Date.now().toString().slice(-4)}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-');

  const newTrip: Trip = {
    id: `trip-${crypto.randomUUID().slice(0, 8)}`,
    slug,
    destinationId: sanitizeText(body.destinationId, 80) || state.destinations[0]?.id || '',
    title,
    mountainName,
    location: sanitizeText(body.location, 140) || 'Indonesia',
    elevationMeters: Number(body.elevationMeters || 2500),
    durationDays: Number(body.durationDays || 2),
    durationNights: Number(body.durationNights || 1),
    difficulty: ['Pemula', 'Menengah', 'Menengah - Lanjut', 'Menantang'].includes(body.difficulty)
      ? body.difficulty
      : 'Menengah',
    basePrice: Math.max(0, Number(body.basePrice || 0)),
    shortDescription: sanitizeText(body.shortDescription, 280),
    description: sanitizeText(body.description, 2000),
    imageUrl: sanitizeText(body.imageUrl, 300) || state.trips[0]?.imageUrl || '',
    galleryImages: Array.isArray(body.galleryImages) ? body.galleryImages : [],
    included: Array.isArray(body.included) ? body.included : [],
    excluded: Array.isArray(body.excluded) ? body.excluded : [],
    itinerary: Array.isArray(body.itinerary) ? body.itinerary : [],
    requirements: Array.isArray(body.requirements) ? body.requirements : [],
    safetyInfo: sanitizeText(body.safetyInfo, 800),
    cancellationPolicy: sanitizeText(body.cancellationPolicy, 800),
    permitNote: sanitizeText(body.permitNote, 500),
    isFeatured: Boolean(body.isFeatured),
    isPublished: body.isPublished !== false,
    ratingAvg: 0,
    reviewCount: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  state.trips.unshift(newTrip);
  db.addAuditLog({
    actorEmail: req.session!.email,
    actorRole: req.session!.role,
    action: 'TRIP_CREATED',
    entityType: 'trip',
    entityId: newTrip.id,
    details: `Membuat paket trip ${newTrip.title}`,
  });
  res.status(201).json({ trip: newTrip });
});

app.put('/api/admin/trips/:id', requireAdmin, (req: AuthRequest, res) => {
  const state = db.getState();
  const trip = state.trips.find((t) => t.id === req.params.id);
  if (!trip) {
    res.status(404).json({ error: 'Trip tidak ditemukan.' });
    return;
  }
  const b = req.body || {};
  if (b.title !== undefined) trip.title = sanitizeText(b.title, 140);
  if (b.basePrice !== undefined) trip.basePrice = Math.max(0, Number(b.basePrice));
  if (b.difficulty !== undefined) trip.difficulty = b.difficulty;
  if (b.isPublished !== undefined) trip.isPublished = Boolean(b.isPublished);
  if (b.isFeatured !== undefined) trip.isFeatured = Boolean(b.isFeatured);
  if (b.shortDescription !== undefined) trip.shortDescription = sanitizeText(b.shortDescription, 280);
  trip.updatedAt = new Date().toISOString();

  db.addAuditLog({
    actorEmail: req.session!.email,
    actorRole: req.session!.role,
    action: 'TRIP_UPDATED',
    entityType: 'trip',
    entityId: trip.id,
    details: `Memperbarui paket ${trip.title} (published: ${trip.isPublished})`,
  });
  res.json({ trip });
});

app.post('/api/admin/schedules', requireAdmin, (req: AuthRequest, res) => {
  const state = db.getState();
  const b = req.body || {};
  const trip = state.trips.find((t) => t.id === b.tripId);
  if (!trip || !b.departureDate) {
    res.status(400).json({ error: 'Trip dan tanggal keberangkatan wajib diisi.' });
    return;
  }

  const schedule: TripSchedule = {
    id: `sch-${crypto.randomUUID().slice(0, 8)}`,
    tripId: trip.id,
    departureDate: sanitizeText(b.departureDate, 20),
    returnDate: sanitizeText(b.returnDate || b.departureDate, 20),
    meetingPoint: sanitizeText(b.meetingPoint, 160) || 'Basecamp Resmi',
    capacity: Math.max(1, Number(b.capacity || 12)),
    reservedSeats: 0,
    confirmedSeats: 0,
    priceOverride: b.priceOverride ? Math.max(0, Number(b.priceOverride)) : null,
    status: 'open',
    leadGuide: sanitizeText(b.leadGuide, 100),
    trailNotice: sanitizeText(b.trailNotice, 300),
    createdAt: new Date().toISOString(),
  };

  state.schedules.unshift(schedule);
  db.addAuditLog({
    actorEmail: req.session!.email,
    actorRole: req.session!.role,
    action: 'SCHEDULE_CREATED',
    entityType: 'schedule',
    entityId: schedule.id,
    details: `Jadwal ${trip.mountainName} ${schedule.departureDate} (${schedule.capacity} kursi)`,
  });
  res.status(201).json({ schedule });
});

app.put('/api/admin/schedules/:id', requireAdmin, (req: AuthRequest, res) => {
  const state = db.getState();
  const schedule = state.schedules.find((s) => s.id === req.params.id);
  if (!schedule) {
    res.status(404).json({ error: 'Jadwal tidak ditemukan.' });
    return;
  }
  const b = req.body || {};
  if (b.status && ['open', 'closed', 'full', 'completed'].includes(b.status)) {
    schedule.status = b.status;
  }
  if (b.capacity !== undefined) {
    schedule.capacity = Math.max(schedule.confirmedSeats + schedule.reservedSeats, Number(b.capacity));
  }
  if (b.priceOverride !== undefined) {
    schedule.priceOverride = b.priceOverride === null || b.priceOverride === '' ? null : Number(b.priceOverride);
  }
  db.addAuditLog({
    actorEmail: req.session!.email,
    actorRole: req.session!.role,
    action: 'SCHEDULE_UPDATED',
    entityType: 'schedule',
    entityId: schedule.id,
    details: `Status jadwal diubah ke ${schedule.status}`,
  });
  res.json({ schedule });
});

app.post('/api/admin/bookings/:id/action', requireAdmin, (req: AuthRequest, res) => {
  const state = db.getState();
  const booking = state.bookings.find((b) => b.id === req.params.id);
  if (!booking) {
    res.status(404).json({ error: 'Booking tidak ditemukan.' });
    return;
  }

  const action = sanitizeText(req.body?.action, 40);
  const note = sanitizeText(req.body?.note, 300);

  if (action === 'cancel') {
    if (!['pending_payment', 'confirmed'].includes(booking.status)) {
      res.status(409).json({ error: `Booking berstatus ${booking.status} tidak dapat dibatalkan lagi.` });
      return;
    }
    const schedule = state.schedules.find((s) => s.id === booking.scheduleId);
    if (schedule) {
      if (booking.status === 'pending_payment') {
        schedule.reservedSeats = Math.max(0, schedule.reservedSeats - booking.participantCount);
      } else if (booking.status === 'confirmed') {
        schedule.confirmedSeats = Math.max(0, schedule.confirmedSeats - booking.participantCount);
      }
      if (schedule.status === 'full' && schedule.reservedSeats + schedule.confirmedSeats < schedule.capacity) {
        schedule.status = 'open';
      }
    }
    booking.status = 'cancelled';
    booking.updatedAt = new Date().toISOString();
    booking.statusHistory.push({
      status: 'cancelled',
      note: note || 'Dibatalkan oleh operator.',
      actor: req.session!.email,
      at: booking.updatedAt,
    });
  } else if (action === 'confirm_manual') {
    if (booking.status !== 'pending_payment') {
      res.status(409).json({ error: `Konfirmasi manual hanya berlaku untuk status pending_payment (saat ini: ${booking.status}).` });
      return;
    }
    const schedule = state.schedules.find((s) => s.id === booking.scheduleId);
    if (schedule) {
      schedule.reservedSeats = Math.max(0, schedule.reservedSeats - booking.participantCount);
      schedule.confirmedSeats += booking.participantCount;
    }
    booking.status = 'confirmed';
    booking.updatedAt = new Date().toISOString();
    booking.statusHistory.push({
      status: 'confirmed',
      note: note || 'Konfirmasi operasional manual oleh admin (transfer terverifikasi).',
      actor: req.session!.email,
      at: booking.updatedAt,
    });
    issueETicketForBooking(booking);
  } else if (action === 'complete') {
    if (booking.status !== 'confirmed') {
      res.status(409).json({ error: 'Hanya booking terkonfirmasi yang dapat ditandai selesai.' });
      return;
    }
    booking.status = 'completed';
    booking.updatedAt = new Date().toISOString();
    booking.statusHistory.push({
      status: 'completed',
      note: note || 'Trip selesai dijalankan.',
      actor: req.session!.email,
      at: booking.updatedAt,
    });
  } else {
    res.status(400).json({ error: 'Aksi operasional tidak dikenal.' });
    return;
  }

  db.addAuditLog({
    actorEmail: req.session!.email,
    actorRole: req.session!.role,
    action: `BOOKING_${action.toUpperCase()}`,
    entityType: 'booking',
    entityId: booking.bookingCode,
    details: note || `Aksi operasional: ${action}`,
  });

  res.json({ booking, ticket: state.tickets.find((t) => t.bookingId === booking.id) || null });
});

app.get('/api/admin/bookings/export.csv', requireRole(['admin', 'super_admin']), (_req, res) => {
  const state = db.getState();
  const headers = ['Booking Code', 'Customer Name', 'Email', 'Phone', 'Trip ID', 'Participants', 'Total IDR', 'Status', 'Created At'];
  const rows = state.bookings.map((b) => [
    b.bookingCode,
    b.customerName,
    b.customerEmail,
    b.customerPhone,
    b.tripId,
    b.participantCount,
    b.totalAmount,
    b.status,
    b.createdAt,
  ]);
  const csv = buildCsv(headers, rows);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="barudak-trip-bookings.csv"');
  res.send(csv);
});

app.post('/api/admin/checkin/verify', requireAdmin, (req: AuthRequest, res) => {
  const state = db.getState();
  const rawInput = sanitizeText(req.body?.code, 500);
  let targetCode = rawInput;

  try {
    const parsed = JSON.parse(rawInput);
    if (parsed.ticketCode) targetCode = String(parsed.ticketCode);
    else if (parsed.bookingCode) targetCode = String(parsed.bookingCode);
  } catch {
    // Plain booking code or ticket code
  }

  const ticket = state.tickets.find(
    (t) =>
      t.ticketCode.toUpperCase() === targetCode.toUpperCase() ||
      t.bookingCode.toUpperCase() === targetCode.toUpperCase()
  );

  if (!ticket) {
    res.status(404).json({ error: 'E-Ticket tidak ditemukan atau pembayaran belum terverifikasi.' });
    return;
  }

  const booking = state.bookings.find((b) => b.id === ticket.bookingId);
  if (!booking || !['confirmed', 'completed'].includes(booking.status)) {
    res.status(409).json({
      error: `Tiket ${ticket.ticketCode} tidak dapat digunakan karena status booking adalah ${booking?.status || 'tidak valid'}.`,
    });
    return;
  }

  if (ticket.checkedInAt) {
    res.status(409).json({
      error: `Tiket ${ticket.ticketCode} sudah pernah check-in pada ${ticket.checkedInAt} oleh ${ticket.checkedInBy}.`,
      ticket,
    });
    return;
  }

  ticket.checkedInAt = new Date().toISOString();
  ticket.checkedInBy = req.session!.email;
  ticket.checkInCount = 1;

  db.addAuditLog({
    actorEmail: req.session!.email,
    actorRole: req.session!.role,
    action: 'TICKET_CHECKED_IN',
    entityType: 'ticket',
    entityId: ticket.ticketCode,
    details: `Check-in ${ticket.customerName} (${ticket.participantCount} pax)`,
  });

  res.json({ ok: true, ticket });
});

app.put('/api/admin/cms/homepage', requireAdmin, (req: AuthRequest, res) => {
  const state = db.getState();
  const sections = req.body?.sections as HomepageSection[];
  const publish = Boolean(req.body?.publish);

  if (Array.isArray(sections)) {
    state.homepageSections = sections.map((sec, idx) => ({
      ...sec,
      title: sanitizeText(sec.title, 180),
      subtitle: sanitizeText(sec.subtitle, 400),
      ctaLabel: sec.ctaLabel ? sanitizeText(sec.ctaLabel, 60) : undefined,
      secondaryCtaLabel: sec.secondaryCtaLabel ? sanitizeText(sec.secondaryCtaLabel, 60) : undefined,
      sortOrder: idx + 1,
    }));
  }

  state.siteSettings.cmsStatus = publish ? 'published' : 'draft';
  if (publish) {
    state.siteSettings.cmsPublishedAt = new Date().toISOString();
    state.siteSettings.cmsRevisionCount += 1;
  }

  db.addAuditLog({
    actorEmail: req.session!.email,
    actorRole: req.session!.role,
    action: publish ? 'CMS_HOMEPAGE_PUBLISHED' : 'CMS_HOMEPAGE_DRAFT_SAVED',
    entityType: 'cms',
    entityId: 'homepage',
    details: `Revisi ke-${state.siteSettings.cmsRevisionCount}`,
  });

  res.json({ homepageSections: state.homepageSections, siteSettings: state.siteSettings });
});

app.put('/api/admin/cms/settings', requireAdmin, (req: AuthRequest, res) => {
  const state = db.getState();
  const b = req.body || {};
  const allowedKeys = [
    'announcementText',
    'announcementActive',
    'contactEmail',
    'contactPhone',
    'whatsappDisplay',
    'officeAddress',
    'instagramUrl',
    'youtubeUrl',
    'tiktokUrl',
    'seoTitle',
    'seoDescription',
    'aboutStory',
    'aboutMission',
    'aboutSafetyCommitment',
  ] as const;

  for (const key of allowedKeys) {
    if (b[key] !== undefined) {
      if (key === 'announcementActive') {
        state.siteSettings.announcementActive = Boolean(b[key]);
      } else {
        (state.siteSettings[key] as string) = sanitizeText(b[key], 1000);
      }
    }
  }
  state.siteSettings.cmsRevisionCount += 1;
  db.addAuditLog({
    actorEmail: req.session!.email,
    actorRole: req.session!.role,
    action: 'SITE_SETTINGS_UPDATED',
    entityType: 'cms',
    entityId: 'settings',
    details: 'Pengaturan website dan SEO diperbarui.',
  });
  res.json({ siteSettings: state.siteSettings });
});

app.put('/api/admin/notifications/templates/:id', requireAdmin, (req: AuthRequest, res) => {
  const state = db.getState();
  const tpl = state.notificationTemplates.find((t) => t.id === req.params.id);
  if (!tpl) {
    res.status(404).json({ error: 'Template notifikasi tidak ditemukan.' });
    return;
  }
  if (req.body?.isActive !== undefined) tpl.isActive = Boolean(req.body.isActive);
  if (req.body?.subject !== undefined) tpl.subject = sanitizeText(req.body.subject, 200);
  if (req.body?.body !== undefined) tpl.body = sanitizeText(req.body.body, 1000);
  db.save();
  res.json({ template: tpl });
});

app.put('/api/admin/refunds/:id', requireRole(['admin', 'super_admin']), (req: AuthRequest, res) => {
  const state = db.getState();
  const refund = state.refunds.find((r) => r.id === req.params.id);
  if (!refund) {
    res.status(404).json({ error: 'Pengajuan refund tidak ditemukan.' });
    return;
  }
  const status = req.body?.status;
  if (['pending', 'approved', 'rejected', 'processed'].includes(status)) {
    const prevStatus = refund.status;
    refund.status = status;
    refund.adminNote = sanitizeText(req.body?.adminNote, 400);
    refund.updatedAt = new Date().toISOString();
    if (status === 'processed' && prevStatus !== 'processed') {
      const booking = state.bookings.find((b) => b.id === refund.bookingId);
      if (booking && booking.status !== 'refunded') {
        const schedule = state.schedules.find((s) => s.id === booking.scheduleId);
        if (schedule) {
          if (booking.status === 'confirmed') {
            schedule.confirmedSeats = Math.max(0, schedule.confirmedSeats - booking.participantCount);
          } else if (booking.status === 'pending_payment') {
            schedule.reservedSeats = Math.max(0, schedule.reservedSeats - booking.participantCount);
          }
          if (schedule.status === 'full' && schedule.reservedSeats + schedule.confirmedSeats < schedule.capacity) {
            schedule.status = 'open';
          }
        }
        booking.status = 'refunded';
        booking.updatedAt = refund.updatedAt;
        booking.statusHistory.push({
          status: 'refunded',
          note: refund.adminNote || 'Refund selesai diproses dan kuota dikembalikan.',
          actor: req.session!.email,
          at: refund.updatedAt,
        });
      }
    }
  }
  db.addAuditLog({
    actorEmail: req.session!.email,
    actorRole: req.session!.role,
    action: 'REFUND_UPDATED',
    entityType: 'refund',
    entityId: refund.id,
    details: `Status refund diubah ke ${refund.status}`,
  });
  res.json({ refund });
});

app.put('/api/admin/checklist/:id', requireAdmin, (req: AuthRequest, res) => {
  const state = db.getState();
  const item = state.operationalChecklists.find((c) => c.id === req.params.id);
  if (!item) {
    res.status(404).json({ error: 'Item checklist tidak ditemukan.' });
    return;
  }
  item.completed = Boolean(req.body?.completed);
  item.updatedBy = req.session!.email;
  db.save();
  res.json({ item });
});

app.post('/api/admin/promos', requireAdmin, (req: AuthRequest, res) => {
  const state = db.getState();
  const code = sanitizeText(req.body?.code, 30).toUpperCase();
  if (!code) {
    res.status(400).json({ error: 'Kode promo wajib diisi.' });
    return;
  }
  const promo = {
    id: `promo-${crypto.randomUUID().slice(0, 8)}`,
    code,
    description: sanitizeText(req.body?.description, 200),
    discountType: req.body?.discountType === 'fixed' ? ('fixed' as const) : ('percent' as const),
    discountValue: Math.max(0, Number(req.body?.discountValue || 0)),
    minParticipants: Math.max(1, Number(req.body?.minParticipants || 1)),
    maxDiscountAmount: req.body?.maxDiscountAmount ? Number(req.body.maxDiscountAmount) : null,
    quota: Math.max(1, Number(req.body?.quota || 50)),
    usedCount: 0,
    validUntil: sanitizeText(req.body?.validUntil, 40) || '2027-12-31T23:59:59.000Z',
    isActive: true,
  };
  state.promoCodes.unshift(promo);
  db.save();
  res.status(201).json({ promo });
});

// Safe global API error handler (prevents leaking stack traces)
app.use((err: Error & { status?: number }, _req: Request, res: Response, _next: NextFunction) => {
  if (err?.status === 400 || err?.name === 'SyntaxError') {
    res.status(400).json({ error: 'Format permintaan JSON tidak valid.' });
    return;
  }
  console.error('[BARUDAK TRIP Server Error]:', err.message);
  res.status(500).json({ error: 'Terjadi kesalahan internal pada server.' });
});

// ============================================================
// STATIC ASSETS / VITE MIDDLEWARE
// ============================================================

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  const port = Number(process.env.PORT || 3000);

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.use('*', (_req, res) => {
      const indexHtml = path.join(distPath, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build belum tersedia. Jalankan npm run build.');
      }
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`BARUDAK TRIP server listening on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
