import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertCircle, Clock, ShieldCheck } from 'lucide-react';
import type { Booking, ETicket, PaymentRecord, Trip, TripSchedule } from '../../types';
import { apiFetch } from '../../utils/api';
import { formatDateID, formatIDR, getBookingStatusLabel, safeExternalUrl } from '../../utils/bookingLogic';

interface BookingPayload {
  booking: Booking;
  payment: PaymentRecord | null;
  trip: Trip | null;
  schedule: TripSchedule | null;
  ticket: ETicket | null;
}

export function CheckoutPage() {
  const { bookingCode } = useParams();
  const [data, setData] = useState<BookingPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [remainingSeconds, setRemainingSeconds] = useState(0);

  useEffect(() => {
    if (!bookingCode) return;
    apiFetch<BookingPayload>(`/api/bookings/${bookingCode}`)
      .then((res) => setData(res))
      .catch((err) => setError(err instanceof Error ? err.message : 'Gagal memuat checkout.'))
      .finally(() => setLoading(false));
  }, [bookingCode]);

  useEffect(() => {
    if (!data?.booking || data.booking.status !== 'pending_payment') return;
    const tick = () => {
      const diff = Math.max(0, Math.floor((new Date(data.booking.expiresAt).getTime() - Date.now()) / 1000));
      setRemainingSeconds(diff);
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [data]);

  if (loading) {
    return <div className="max-w-4xl mx-auto px-6 py-16 text-sm text-[#5B6B65]">Memuat halaman checkout...</div>;
  }

  if (error || !data) {
    return (
      <div className="max-w-4xl mx-auto px-6 py-20 text-center space-y-4">
        <h1 className="text-2xl font-bold text-[#173D32]">Booking tidak ditemukan</h1>
        <p className="text-sm text-[#5B6B65]">{error}</p>
        <Link to="/trips" className="inline-block px-5 py-2.5 rounded-lg bg-[#173D32] text-white text-sm">
          Kembali ke Explore Trips
        </Link>
      </div>
    );
  }

  const { booking, payment, trip, schedule } = data;
  const mins = String(Math.floor(remainingSeconds / 60)).padStart(2, '0');
  const secs = String(remainingSeconds % 60).padStart(2, '0');

  return (
    <div className="max-w-4xl mx-auto px-6 py-12 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#DDD8CB] pb-6">
        <div>
          <p className="text-xs font-mono text-[#5B6B65]">Kode Booking: {booking.bookingCode}</p>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#173D32] mt-1">Checkout Pembayaran</h1>
        </div>
        {booking.status === 'pending_payment' && (
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#173D32] text-[#F4F1E9] font-mono text-sm tabular-nums">
            <Clock className="w-4 h-4 text-[#D5A65A]" aria-hidden="true" />
            <span>{mins}:{secs}</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
        <div className="md:col-span-7 space-y-6">
          <div className="bg-white rounded-xl border border-[#DDD8CB] p-6 space-y-3">
            <h2 className="text-base font-semibold text-[#173D32]">Status Reservasi</h2>
            <p className="text-sm text-[#253B35]">
              Status saat ini: <strong>{getBookingStatusLabel(booking.status)}</strong>
            </p>
            <p className="text-xs text-[#5B6B65]">
              Kursi peserta Anda sedang ditahan sementara hingga batas waktu berakhir. E-ticket QR Code akan diterbitkan otomatis setelah pembayaran terverifikasi oleh backend.
            </p>
          </div>

          <div className="bg-white rounded-xl border border-[#DDD8CB] p-6 space-y-4">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#173D32]" aria-hidden="true" />
              <h2 className="text-base font-semibold text-[#173D32]">Pembayaran Midtrans</h2>
            </div>

            {payment?.integrationConfigured && payment.redirectUrl ? (
              <div className="space-y-4">
                <p className="text-sm text-[#253B35]">
                  Transaksi resmi Midtrans Snap telah siap. Klik tombol di bawah untuk memilih metode pembayaran (Virtual Account, QRIS, e-Wallet).
                </p>
                <a
                  href={safeExternalUrl(payment.redirectUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center w-full py-3 rounded-lg bg-[#173D32] text-[#F4F1E9] text-sm font-semibold hover:bg-[#102B23]"
                >
                  Lanjut ke Midtrans Snap Checkout
                </a>
              </div>
            ) : (
              <div className="p-4 rounded-lg bg-[#F4F1E9] border border-[#DDD8CB] space-y-2">
                <div className="flex items-start gap-2.5 text-sm text-[#173D32]">
                  <AlertCircle className="w-4 h-4 text-[#D5A65A] shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <p className="font-semibold">Integrasi Midtrans Belum Aktif</p>
                    <p className="text-xs text-[#5B6B65] mt-1 leading-relaxed">
                      {payment?.rawStatusNote ||
                        'Konfigurasikan MIDTRANS_SERVER_KEY dan MIDTRANS_CLIENT_KEY pada environment server untuk mengaktifkan pembayaran otomatis.'}
                    </p>
                    <p className="text-xs text-[#5B6B65] mt-2 leading-relaxed">
                      Reservasi Anda telah tersimpan aman di database dengan kode <span className="font-mono text-[#173D32]">{booking.bookingCode}</span>. Demi keamanan transaksi, sistem tidak menampilkan simulasi pembayaran palsu.
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="pt-2 flex flex-wrap gap-3">
              <Link
                to={`/payment-status/${booking.bookingCode}`}
                className="px-4 py-2 rounded-lg border border-[#173D32] text-sm font-medium text-[#173D32] hover:bg-[#173D32] hover:text-white transition-colors"
              >
                Cek Status Pembayaran
              </Link>
              <Link
                to="/dashboard"
                className="px-4 py-2 rounded-lg text-sm font-medium text-[#5B6B65] hover:text-[#173D32]"
              >
                Buka Dashboard Pelanggan
              </Link>
            </div>
          </div>
        </div>

        <aside className="md:col-span-5 bg-white rounded-xl border border-[#DDD8CB] p-6 space-y-4 h-fit">
          <h2 className="text-base font-semibold text-[#173D32]">Detail Pesanan</h2>
          <div className="text-sm space-y-1.5 border-b border-[#EAE5D9] pb-4">
            <p className="font-medium text-[#173D32]">{trip?.title}</p>
            <p className="text-xs text-[#5B6B65]">
              {schedule ? formatDateID(schedule.departureDate) : '-'} · {schedule?.meetingPoint}
            </p>
            <p className="text-xs text-[#5B6B65]">Pemesan: {booking.customerName} ({booking.participantCount} pax)</p>
          </div>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-[#5B6B65]">Subtotal</span>
              <span className="font-mono tabular-nums">{formatIDR(booking.subtotal)}</span>
            </div>
            {booking.discountAmount > 0 && (
              <div className="flex justify-between">
                <span className="text-[#5B6B65]">Diskon</span>
                <span className="font-mono tabular-nums">- {formatIDR(booking.discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between font-semibold text-base pt-3 border-t border-[#EAE5D9]">
              <span className="text-[#173D32]">Total Tagihan</span>
              <span className="font-mono tabular-nums text-[#173D32]">{formatIDR(booking.totalAmount)}</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
