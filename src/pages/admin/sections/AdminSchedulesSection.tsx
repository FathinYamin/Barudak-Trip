import { useState } from 'react';
import type { Trip, TripSchedule } from '../../../types';
import { apiFetch } from '../../../utils/api';
import { formatDateID, formatIDR, getAvailableSeats } from '../../../utils/bookingLogic';

interface Props {
  schedules: TripSchedule[];
  trips: Trip[];
  onRefresh: () => Promise<void>;
}

export function AdminSchedulesSection({ schedules, trips, onRefresh }: Props) {
  const [tripId, setTripId] = useState(trips[0]?.id || '');
  const [departureDate, setDepartureDate] = useState('2027-03-10');
  const [meetingPoint, setMeetingPoint] = useState('Basecamp Resmi');
  const [capacity, setCapacity] = useState('12');
  const [priceOverride, setPriceOverride] = useState('');

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/admin/schedules', {
      method: 'POST',
      body: JSON.stringify({
        tripId,
        departureDate,
        meetingPoint,
        capacity: Number(capacity),
        priceOverride: priceOverride ? Number(priceOverride) : null,
      }),
    });
    setPriceOverride('');
    await onRefresh();
  };

  const toggleStatus = async (s: TripSchedule) => {
    const nextStatus = s.status === 'closed' ? 'open' : 'closed';
    await apiFetch(`/api/admin/schedules/${s.id}`, {
      method: 'PUT',
      body: JSON.stringify({ status: nextStatus }),
    });
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-[#173D32]">Schedule Management</h2>
        <p className="text-sm text-[#5B6B65]">Buat jadwal keberangkatan baru, atur kapasitas kursi, dan buka/tutup registrasi.</p>
      </div>

      <form onSubmit={handleCreate} className="bg-white rounded-xl border border-[#DDD8CB] p-5 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
        <div className="sm:col-span-2">
          <label className="block text-xs text-[#5B6B65] mb-1">Trip</label>
          <select value={tripId} onChange={(e) => setTripId(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#DDD8CB] text-sm">
            {trips.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs text-[#5B6B65] mb-1">Tanggal</label>
          <input type="date" required value={departureDate} onChange={(e) => setDepartureDate(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#DDD8CB] text-sm" />
        </div>
        <div>
          <label className="block text-xs text-[#5B6B65] mb-1">Kapasitas</label>
          <input type="number" min={1} required value={capacity} onChange={(e) => setCapacity(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#DDD8CB] text-sm font-mono" />
        </div>
        <button type="submit" className="py-2 px-4 rounded-lg bg-[#173D32] text-white text-sm font-medium">
          + Jadwal
        </button>
        <div className="sm:col-span-3">
          <label className="block text-xs text-[#5B6B65] mb-1">Meeting point</label>
          <input required value={meetingPoint} onChange={(e) => setMeetingPoint(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#DDD8CB] text-sm" />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs text-[#5B6B65] mb-1">Price override (opsional)</label>
          <input type="number" min={0} placeholder="Kosongkan untuk harga dasar" value={priceOverride} onChange={(e) => setPriceOverride(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#DDD8CB] text-sm font-mono" />
        </div>
      </form>

      <div className="bg-white rounded-xl border border-[#DDD8CB] overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-[#DDD8CB] text-xs font-semibold text-[#5B6B65]">
              <th className="py-3 px-4">Gunung</th>
              <th className="py-3 px-4">Berangkat</th>
              <th className="py-3 px-4">Meeting Point</th>
              <th className="py-3 px-4 text-right">Sisa / Kapasitas</th>
              <th className="py-3 px-4 text-right">Harga</th>
              <th className="py-3 px-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EAE5D9]">
            {schedules.map((s) => {
              const trip = trips.find((t) => t.id === s.tripId);
              return (
                <tr key={s.id}>
                  <td className="py-3 px-4 font-medium text-[#173D32]">{trip?.mountainName || s.tripId}</td>
                  <td className="py-3 px-4 tabular-nums">{formatDateID(s.departureDate)}</td>
                  <td className="py-3 px-4 text-[#5B6B65]">{s.meetingPoint}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">{getAvailableSeats(s)} / {s.capacity}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">{formatIDR(s.priceOverride ?? trip?.basePrice ?? 0)}</td>
                  <td className="py-3 px-4">
                    <button type="button" onClick={() => toggleStatus(s)} className="text-xs font-medium text-[#173D32] underline">
                      {s.status === 'closed' ? 'Ditutup (Buka)' : s.status === 'full' ? 'Penuh' : 'Terbuka (Tutup)'}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
