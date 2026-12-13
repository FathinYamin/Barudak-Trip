import crypto from 'node:crypto';
import type { Booking } from '../../src/types';

export interface MidtransCreateResult {
  configured: boolean;
  isProduction: boolean;
  snapToken?: string;
  redirectUrl?: string;
  orderId: string;
  note: string;
}

export function isMidtransConfigured(): boolean {
  return Boolean(process.env.MIDTRANS_SERVER_KEY && process.env.MIDTRANS_SERVER_KEY.trim().length > 0);
}

export function isMidtransProduction(): boolean {
  return String(process.env.MIDTRANS_IS_PRODUCTION).toLowerCase() === 'true';
}

export async function createMidtransSnapTransaction(booking: Booking, tripTitle: string): Promise<MidtransCreateResult> {
  const orderId = `${booking.bookingCode}-${Date.now().toString().slice(-4)}`;
  const configured = isMidtransConfigured();
  const isProd = isMidtransProduction();

  if (!configured) {
    return {
      configured: false,
      isProduction: isProd,
      orderId,
      note: 'Midtrans belum aktif: konfigurasikan MIDTRANS_SERVER_KEY dan MIDTRANS_CLIENT_KEY di environment server untuk mengaktifkan Snap Checkout resmi.',
    };
  }

  const serverKey = process.env.MIDTRANS_SERVER_KEY!.trim();
  const baseUrl = isProd
    ? 'https://app.midtrans.com/snap/v1/transactions'
    : 'https://app.sandbox.midtrans.com/snap/v1/transactions';

  const authHeader = Buffer.from(`${serverKey}:`).toString('base64');

  const payload = {
    transaction_details: {
      order_id: orderId,
      gross_amount: Math.round(booking.totalAmount),
    },
    customer_details: {
      first_name: booking.customerName,
      email: booking.customerEmail,
      phone: booking.customerPhone,
    },
    item_details: [
      {
        id: booking.tripId,
        price: Math.round(booking.totalAmount),
        quantity: 1,
        name: `${tripTitle} (${booking.participantCount} pax)`.slice(0, 50),
      },
    ],
    expiry: {
      unit: 'minute',
      duration: 15,
    },
  };

  try {
    const response = await fetch(baseUrl, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${authHeader}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const data = (await response.json()) as { token?: string; redirect_url?: string; error_messages?: string[] };

    if (!response.ok || !data.token) {
      return {
        configured: true,
        isProduction: isProd,
        orderId,
        note: `Midtrans menolak permintaan transaksi: ${data.error_messages?.join(', ') || response.statusText}`,
      };
    }

    return {
      configured: true,
      isProduction: isProd,
      orderId,
      snapToken: data.token,
      redirectUrl: data.redirect_url,
      note: 'Transaksi Midtrans Snap berhasil dibuat.',
    };
  } catch (err) {
    return {
      configured: true,
      isProduction: isProd,
      orderId,
      note: `Gagal menghubungi server Midtrans: ${err instanceof Error ? err.message : 'Network error'}`,
    };
  }
}

export function verifyMidtransWebhookSignature(params: {
  orderId: string;
  statusCode: string;
  grossAmount: string;
  signatureKey: string;
}): { configured: boolean; verified: boolean } {
  if (!isMidtransConfigured()) {
    return { configured: false, verified: false };
  }
  const serverKey = process.env.MIDTRANS_SERVER_KEY!.trim();
  const expected = crypto
    .createHash('sha512')
    .update(`${params.orderId}${params.statusCode}${params.grossAmount}${serverKey}`)
    .digest('hex');

  const bufA = Buffer.from(expected, 'utf8');
  const bufB = Buffer.from(String(params.signatureKey).toLowerCase(), 'utf8');
  if (bufA.length !== bufB.length) {
    return { configured: true, verified: false };
  }
  return { configured: true, verified: crypto.timingSafeEqual(bufA, bufB) };
}
