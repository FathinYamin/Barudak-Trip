import { useState } from 'react';
import type { Destination, Trip } from '../../../types';
import { apiFetch } from '../../../utils/api';
import { formatIDR } from '../../../utils/bookingLogic';

interface Props {
  trips: Trip[];
  destinations: Destination[];
  onRefresh: () => Promise<void>;
}

export function AdminTripsSection({ trips, destinations, onRefresh }: Props) {
  const [title, setTitle] = useState('');
  const [mountainName, setMountainName] = useState('');
  const [destinationId, setDestinationId] = useState(destinations[0]?.id || '');
  const [basePrice, setBasePrice] = useState('850000');
  const [difficulty, setDifficulty] = useState<Trip['difficulty']>('Menengah');
  const [location, setLocation] = useState('');
  const [shortDescription, setShortDescription] = useState('');
  const [showForm, setShowForm] = useState(false);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/admin/trips', {
      method: 'POST',
      body: JSON.stringify({
        title,
        mountainName,
        destinationId,
        basePrice: Number(basePrice),
        difficulty,
        location,
        shortDescription,
      }),
    });
    setTitle('');
    setMountainName('');
    setLocation('');
    setShortDescription('');
    setShowForm(false);
    await onRefresh();
  };

  const togglePublish = async (trip: Trip) => {
    await apiFetch(`/api/admin/trips/${trip.id}`, {
      method: 'PUT',
      body: JSON.stringify({ isPublished: !trip.isPublished }),
    });
    await onRefresh();
  };

  const toggleFeatured = async (trip: Trip) => {
    await apiFetch(`/api/admin/trips/${trip.id}`, {
      method: 'PUT',
      body: JSON.stringify({ isFeatured: !trip.isFeatured }),
    });
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-[#173D32]">Trip Management</h2>
          <p className="text-sm text-[#5B6B65]">Tambah paket pendakian baru, atur status publish dan unggulan.</p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="px-4 py-2 rounded-lg bg-[#173D32] text-white text-sm font-medium"
        >
          {showForm ? 'Tutup Form' : '+ Tambah Trip'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="bg-white rounded-xl border border-[#DDD8CB] p-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input required placeholder="Judul paket trip" value={title} onChange={(e) => setTitle(e.target.value)} className="px-3 py-2 rounded-lg border border-[#DDD8CB] text-sm" />
          <input required placeholder="Nama gunung" value={mountainName} onChange={(e) => setMountainName(e.target.value)} className="px-3 py-2 rounded-lg border border-[#DDD8CB] text-sm" />
          <select value={destinationId} onChange={(e) => setDestinationId(e.target.value)} className="px-3 py-2 rounded-lg border border-[#DDD8CB] text-sm">
            {destinations.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
          <input required type="number" min={0} placeholder="Harga dasar IDR" value={basePrice} onChange={(e) => setBasePrice(e.target.value)} className="px-3 py-2 rounded-lg border border-[#DDD8CB] text-sm font-mono" />
          <select value={difficulty} onChange={(e) => setDifficulty(e.target.value as Trip['difficulty'])} className="px-3 py-2 rounded-lg border border-[#DDD8CB] text-sm">
            <option value="Pemula">Pemula</option>
            <option value="Menengah">Menengah</option>
            <option value="Menengah - Lanjut">Menengah - Lanjut</option>
            <option value="Menantang">Menantang</option>
          </select>
          <input required placeholder="Lokasi (contoh: Garut, Jawa Barat)" value={location} onChange={(e) => setLocation(e.target.value)} className="px-3 py-2 rounded-lg border border-[#DDD8CB] text-sm" />
          <input placeholder="Deskripsi singkat" value={shortDescription} onChange={(e) => setShortDescription(e.target.value)} className="sm:col-span-2 px-3 py-2 rounded-lg border border-[#DDD8CB] text-sm" />
          <div className="sm:col-span-2">
            <button type="submit" className="px-5 py-2 rounded-lg bg-[#173D32] text-white text-sm font-medium">Simpan Paket Trip</button>
          </div>
        </form>
      )}

      <div className="bg-white rounded-xl border border-[#DDD8CB] overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-[#DDD8CB] text-xs font-semibold text-[#5B6B65]">
              <th className="py-3 px-4">Paket</th>
              <th className="py-3 px-4">Tingkat</th>
              <th className="py-3 px-4 text-right">Harga Dasar</th>
              <th className="py-3 px-4">Publish</th>
              <th className="py-3 px-4">Featured</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EAE5D9]">
            {trips.map((trip) => (
              <tr key={trip.id}>
                <td className="py-3 px-4">
                  <p className="font-medium text-[#173D32]">{trip.title}</p>
                  <p className="text-xs text-[#5B6B65]">{trip.location}</p>
                </td>
                <td className="py-3 px-4 text-xs text-[#253B35]">{trip.difficulty}</td>
                <td className="py-3 px-4 text-right font-mono tabular-nums">{formatIDR(trip.basePrice)}</td>
                <td className="py-3 px-4">
                  <button
                    type="button"
                    onClick={() => togglePublish(trip)}
                    className="text-xs font-medium text-[#173D32] underline"
                  >
                    {trip.isPublished ? 'Published' : 'Draft'}
                  </button>
                </td>
                <td className="py-3 px-4">
                  <button
                    type="button"
                    onClick={() => toggleFeatured(trip)}
                    className="text-xs font-medium text-[#5B6B65] hover:text-[#173D32]"
                  >
                    {trip.isFeatured ? 'Unggulan' : 'Standar'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
