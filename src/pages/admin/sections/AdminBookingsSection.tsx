import { useState } from 'react';
import { Download } from 'lucide-react';
import type { Booking, Trip } from '../../../types';
import { apiFetch, getAuthToken } from '../../../utils/api';
import { formatIDR, getBookingStatusLabel } from '../../../utils/bookingLogic';

interface Props {
  bookings: Booking[];
  trips: Trip[];
  onRefresh: () => Promise<void>;
}

export function AdminBookingsSection({ bookings, trips, onRefresh }: Props) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [feedback, setFeedback] = useState('');

  const filtered = bookings.filter((b) => {
    const matchQ =
      !query.trim() ||
      b.bookingCode.toLowerCase().includes(query.toLowerCase()) ||
      b.customerName.toLowerCase().includes(query.toLowerCase()) ||
      b.customerEmail.toLowerCase().includes(query.toLowerCase());
    const matchS = !statusFilter || b.status === statusFilter;
    return matchQ && matchS;
  });

  const handleAction = async (bookingId: string, action: 'confirm_manual' | 'cancel' | 'complete') => {
    await apiFetch(`/api/admin/bookings/${bookingId}/action`, {
      method: 'POST',
      body: JSON.stringify({ action, note: `Aksi operasional admin: ${action}` }),
    });
    setFeedback(`Booking diperbarui (${action}).`);
    await onRefresh();
  };

  const handleExportCsv = async () => {
    const token = getAuthToken();
    const res = await fetch('/api/admin/bookings/export.csv', {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'barudak-trip-bookings.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#173D32]">Booking Management</h2>
          <p className="text-sm text-[#5B6B65]">Kelola reservasi, konfirmasi operasional, pembatalan, dan ekspor CSV.</p>
        </div>
        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#173D32] text-sm font-medium text-[#173D32] hover:bg-[#173D32] hover:text-white transition-colors self-start"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          Export CSV
        </button>
      </div>

      {feedback && (
        <div className="p-3 rounded-lg bg-[#173D32]/10 text-xs text-[#173D32]">{feedback}</div>
      )}

      <div className="flex flex-wrap gap-3">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari kode booking, nama, atau email..."
          className="flex-1 min-w-[220px] px-3.5 py-2 rounded-lg border border-[#DDD8CB] bg-white text-sm"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3.5 py-2 rounded-lg border border-[#DDD8CB] bg-white text-sm"
        >
          <option value="">Semua status</option>
          <option value="pending_payment">Menunggu Pembayaran</option>
          <option value="confirmed">Terkonfirmasi</option>
          <option value="completed">Selesai</option>
          <option value="cancelled">Dibatalkan</option>
          <option value="expired">Kedaluwarsa</option>
          <option value="refunded">Refund Selesai</option>
        </select>
      </div>

      <div className="bg-white rounded-xl border border-[#DDD8CB] overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-[#DDD8CB] text-xs font-semibold text-[#5B6B65]">
              <th className="py-3 px-4">Kode</th>
              <th className="py-3 px-4">Pemesan</th>
              <th className="py-3 px-4">Paket</th>
              <th className="py-3 px-4 text-right">Pax</th>
              <th className="py-3 px-4 text-right">Total</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EAE5D9]">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-10 text-center text-[#5B6B65]">
                  Belum ada data booking yang sesuai filter.
                </td>
              </tr>
            ) : (
              filtered.map((b) => {
                const trip = trips.find((t) => t.id === b.tripId);
                return (
                  <tr key={b.id}>
                    <td className="py-3 px-4 font-mono text-xs text-[#173D32]">{b.bookingCode}</td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-[#173D32]">{b.customerName}</p>
                      <p className="text-xs text-[#5B6B65]">{b.customerEmail}</p>
                    </td>
                    <td className="py-3 px-4 text-[#253B35]">{trip?.mountainName || b.tripId}</td>
                    <td className="py-3 px-4 text-right tabular-nums">{b.participantCount}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">{formatIDR(b.totalAmount)}</td>
                    <td className="py-3 px-4 text-xs text-[#253B35]">{getBookingStatusLabel(b.status)}</td>
                    <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                      {b.status === 'pending_payment' && (
                        <button
                          type="button"
                          onClick={() => handleAction(b.id, 'confirm_manual')}
                          className="text-xs font-medium text-[#173D32] hover:underline"
                        >
                          Konfirmasi & Terbitkan Tiket
                        </button>
                      )}
                      {b.status === 'confirmed' && (
                        <button
                          type="button"
                          onClick={() => handleAction(b.id, 'complete')}
                          className="text-xs font-medium text-[#173D32] hover:underline"
                        >
                          Selesai
                        </button>
                      )}
                      {['pending_payment', 'confirmed'].includes(b.status) && (
                        <button
                          type="button"
                          onClick={() => handleAction(b.id, 'cancel')}
                          className="text-xs font-medium text-red-700 hover:underline"
                        >
                          Batal
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
