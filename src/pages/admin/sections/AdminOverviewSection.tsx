import type { AuditLog, Booking, IntegrationStatus, Trip, TripSchedule } from '../../../types';
import { formatIDR, getAvailableSeats, getBookingStatusLabel } from '../../../utils/bookingLogic';

interface Props {
  metrics: {
    totalBookings: number;
    totalParticipants: number;
    totalRevenue: number;
    pendingPayments: number;
    confirmedBookings: number;
    upcomingDepartures: number;
  };
  bookings: Booking[];
  trips: Trip[];
  schedules: TripSchedule[];
  auditLogs: AuditLog[];
  integrations: IntegrationStatus;
}

export function AdminOverviewSection({ metrics, bookings, trips, schedules, auditLogs, integrations }: Props) {
  const scheduleOccupancy = schedules.slice(0, 6).map((s) => {
    const trip = trips.find((t) => t.id === s.tripId);
    const used = s.confirmedSeats + s.reservedSeats;
    const pct = s.capacity > 0 ? Math.min(100, Math.round((used / s.capacity) * 100)) : 0;
    return { id: s.id, label: trip?.mountainName || s.tripId, date: s.departureDate, used, capacity: s.capacity, pct, avail: getAvailableSeats(s) };
  });

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-[#173D32]">Overview Operasional</h2>
        <p className="text-sm text-[#5B6B65] mt-1">
          Ringkasan langsung dari database transaksi, kuota keberangkatan, dan kesiapan integrasi.
        </p>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Revenue Terverifikasi', value: formatIDR(metrics.totalRevenue) },
          { label: 'Total Bookings', value: String(metrics.totalBookings) },
          { label: 'Total Peserta Aktif', value: String(metrics.totalParticipants) },
          { label: 'Menunggu Pembayaran', value: String(metrics.pendingPayments) },
        ].map((kpi) => (
          <div key={kpi.label} className="bg-white rounded-xl border border-[#DDD8CB] p-5">
            <p className="text-xs text-[#5B6B65]">{kpi.label}</p>
            <p className="font-mono text-2xl font-semibold text-[#173D32] mt-2 tabular-nums">{kpi.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Real Occupancy Chart */}
        <div className="lg:col-span-7 bg-white rounded-xl border border-[#DDD8CB] p-6 space-y-5">
          <div>
            <h3 className="text-base font-semibold text-[#173D32]">Okupansi Kuota Jadwal Terdekat</h3>
            <p className="text-xs text-[#5B6B65] mt-0.5">Perbandingan kursi terisi (confirmed + reserved) terhadap kapasitas.</p>
          </div>
          <div className="space-y-4">
            {scheduleOccupancy.map((item) => (
              <div key={item.id} className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-[#173D32]">{item.label} ({item.date})</span>
                  <span className="font-mono tabular-nums text-[#5B6B65]">
                    {item.used}/{item.capacity} kursi ({item.pct}%)
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-[#EAE5D9] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#173D32] transition-all duration-300"
                    style={{ width: `${item.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Integration Readiness */}
        <div className="lg:col-span-5 bg-white rounded-xl border border-[#DDD8CB] p-6 space-y-4">
          <h3 className="text-base font-semibold text-[#173D32]">Status Integrasi Eksternal</h3>
          <div className="divide-y divide-[#EAE5D9] text-sm">
            {[
              { name: 'Midtrans Payment Gateway', ready: integrations.midtransConfigured, env: 'MIDTRANS_SERVER_KEY' },
              { name: 'WhatsApp Cloud API', ready: integrations.whatsappConfigured, env: 'WHATSAPP_API_TOKEN' },
              { name: 'Transactional Email', ready: integrations.emailConfigured, env: 'EMAIL_API_KEY' },
              { name: 'Supabase PostgreSQL', ready: integrations.supabaseConfigured, env: 'SUPABASE_URL' },
            ].map((intg) => (
              <div key={intg.name} className="py-3 flex items-center justify-between gap-2">
                <div>
                  <p className="font-medium text-[#173D32]">{intg.name}</p>
                  <p className="font-mono text-[11px] text-[#5B6B65]">{intg.env}</p>
                </div>
                <span className={`text-xs font-medium ${intg.ready ? 'text-[#173D32]' : 'text-[#9A6B25]'}`}>
                  {intg.ready ? 'Aktif' : 'Belum Dikonfigurasi'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Bookings & Audit */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white rounded-xl border border-[#DDD8CB] overflow-hidden">
          <div className="p-5 border-b border-[#EAE5D9]">
            <h3 className="text-base font-semibold text-[#173D32]">Transaksi Booking Terbaru</h3>
          </div>
          {bookings.length === 0 ? (
            <p className="p-6 text-sm text-[#5B6B65]">Belum ada transaksi booking masuk.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#EAE5D9] text-xs text-[#5B6B65]">
                    <th className="py-3 px-4">Kode</th>
                    <th className="py-3 px-4">Pemesan</th>
                    <th className="py-3 px-4 text-right">Total</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAE5D9]">
                  {bookings.slice(0, 5).map((b) => (
                    <tr key={b.id}>
                      <td className="py-3 px-4 font-mono text-xs text-[#173D32]">{b.bookingCode}</td>
                      <td className="py-3 px-4 text-[#253B35]">{b.customerName}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">{formatIDR(b.totalAmount)}</td>
                      <td className="py-3 px-4 text-xs text-[#5B6B65]">{getBookingStatusLabel(b.status)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white rounded-xl border border-[#DDD8CB] p-5 space-y-4">
          <h3 className="text-base font-semibold text-[#173D32]">Aktivitas Sistem Terakhir</h3>
          <ul className="space-y-3 text-xs divide-y divide-[#EAE5D9]">
            {auditLogs.slice(0, 6).map((log) => (
              <li key={log.id} className="pt-2.5 first:pt-0">
                <p className="font-medium text-[#173D32]">{log.action} · {log.entityId}</p>
                <p className="text-[#5B6B65] mt-0.5">{log.details}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
