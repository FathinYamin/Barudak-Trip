import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { Booking, ETicket, PaymentRecord, Trip } from '../../types';
import { apiFetch } from '../../utils/api';
import { formatIDR, getBookingStatusLabel } from '../../utils/bookingLogic';
import { QrCodeCard } from '../../components/ui/QrCodeCard';

export function PaymentStatusPage() {
  const { bookingCode } = useParams();
  const [data, setData] = useState<{
    booking: Booking;
    payment: PaymentRecord | null;
    trip: Trip | null;
    ticket: ETicket | null;
  } | null>(null);
  const [loading, setLoading] = useState(true);

  const load = () => {
    if (!bookingCode) return;
    setLoading(true);
    apiFetch<{ booking: Booking; payment: PaymentRecord | null; trip: Trip | null; ticket: ETicket | null }>(
      `/api/bookings/${bookingCode}`
    )
      .then((res) => setData(res))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [bookingCode]);

  if (loading) {
    return <div className="max-w-3xl mx-auto px-6 py-16 text-sm text-[#5B6B65]">Memeriksa status pembayaran...</div>;
  }

  if (!data) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-20 text-center space-y-4">
        <h1 className="text-2xl font-bold text-[#173D32]">Transaksi tidak ditemukan</h1>
        <Link to="/trips" className="inline-block px-5 py-2.5 rounded-lg bg-[#173D32] text-white text-sm">
          Kembali ke Katalog
        </Link>
      </div>
    );
  }

  const { booking, ticket, trip } = data;

  return (
    <div className="max-w-3xl mx-auto px-6 py-14 space-y-8">
      <div className="bg-white rounded-xl border border-[#DDD8CB] p-8 text-center space-y-4">
        <p className="font-mono text-xs text-[#5B6B65]">{booking.bookingCode}</p>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#173D32]">
          {getBookingStatusLabel(booking.status)}
        </h1>
        <p className="text-sm text-[#5B6B65]">
          {trip?.title} · {booking.participantCount} peserta ·{' '}
          <span className="font-mono text-[#173D32] tabular-nums">{formatIDR(booking.totalAmount)}</span>
        </p>

        {ticket ? (
          <div className="pt-4">
            <QrCodeCard payload={ticket.qrPayload} ticketCode={ticket.ticketCode} />
            <p className="text-xs text-[#5B6B65] mt-3">
              Tunjukkan QR Code ini kepada tim check-in BARUDAK TRIP di meeting point.
            </p>
          </div>
        ) : (
          <p className="text-xs text-[#5B6B65] pt-2">
            E-Ticket dan QR Code hanya diterbitkan setelah status pembayaran tervalidasi di server.
          </p>
        )}

        <div className="pt-4 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={load}
            className="px-4 py-2 rounded-lg border border-[#173D32] text-sm font-medium text-[#173D32]"
          >
            Muat Ulang Status
          </button>
          <Link to="/dashboard" className="px-4 py-2 rounded-lg bg-[#173D32] text-white text-sm font-medium">
            Dashboard Pelanggan
          </Link>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-[#DDD8CB] p-6 space-y-3">
        <h2 className="text-base font-semibold text-[#173D32]">Riwayat Status</h2>
        <ul className="space-y-3 text-sm divide-y divide-[#EAE5D9]">
          {booking.statusHistory.map((log, i) => (
            <li key={i} className="pt-3 first:pt-0">
              <p className="font-medium text-[#173D32]">{getBookingStatusLabel(log.status)}</p>
              <p className="text-xs text-[#5B6B65] mt-0.5">{log.note}</p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
