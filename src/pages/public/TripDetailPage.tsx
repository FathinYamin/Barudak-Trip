import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Check, ShieldAlert, X } from 'lucide-react';
import type { Destination, Review, Trip, TripSchedule } from '../../types';
import { apiFetch } from '../../utils/api';
import { ImageFallback } from '../../components/ui/ImageFallback';
import { formatDateID, formatIDR, getAvailableSeats } from '../../utils/bookingLogic';

export function TripDetailPage() {
  const { slug } = useParams();
  const [trip, setTrip] = useState<Trip | null>(null);
  const [destination, setDestination] = useState<Destination | null>(null);
  const [schedules, setSchedules] = useState<TripSchedule[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [selectedScheduleId, setSelectedScheduleId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    apiFetch<{ trip: Trip; destination: Destination | null; schedules: TripSchedule[]; reviews: Review[] }>(
      `/api/public/trips/${slug}`
    )
      .then((data) => {
        setTrip(data.trip);
        setDestination(data.destination);
        setSchedules(data.schedules);
        setReviews(data.reviews);
        const firstOpen = data.schedules.find((s) => s.status === 'open' && getAvailableSeats(s) > 0);
        setSelectedScheduleId(firstOpen?.id || data.schedules[0]?.id || '');
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Gagal memuat paket trip.'))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-5 sm:px-6 py-16 space-y-6">
        <div className="h-[420px] rounded-2xl bg-[#ECE7DC] animate-pulse" />
        <div className="h-8 w-1/3 rounded bg-[#ECE7DC] animate-pulse" />
      </div>
    );
  }

  if (error || !trip) {
    return (
      <div className="max-w-4xl mx-auto px-5 sm:px-6 py-24 text-center space-y-4">
        <h1 className="font-display text-3xl font-semibold text-[#12332A]">Paket tidak ditemukan</h1>
        <p className="text-sm text-[#556660]">{error}</p>
        <Link to="/trips" className="inline-block px-6 py-3 rounded-full bg-[#12332A] text-[#F6F3EC] text-sm font-medium">
          Kembali ke Explore Trips
        </Link>
      </div>
    );
  }

  const activeSchedule = schedules.find((s) => s.id === selectedScheduleId) || null;
  const effectivePrice = activeSchedule?.priceOverride ?? trip.basePrice;
  const availableSeats = activeSchedule ? getAvailableSeats(activeSchedule) : 0;
  const occupancyRatio = activeSchedule
    ? Math.min(100, Math.max(8, Math.round(((activeSchedule.capacity - availableSeats) / activeSchedule.capacity) * 100)))
    : 0;

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-6 py-10 sm:py-12">
      <Link to="/trips" className="inline-flex items-center gap-2 text-sm font-medium text-[#556660] hover:text-[#12332A] mb-6 transition-colors">
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        Kembali ke Explore Trips
      </Link>

      {/* Gallery Mosaic */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4 mb-10">
        <div className="lg:col-span-8 aspect-[16/10] rounded-2xl overflow-hidden bg-[#12332A]">
          <ImageFallback src={trip.imageUrl} alt={trip.title} className="w-full h-full object-cover" />
        </div>
        <div className="lg:col-span-4 grid grid-cols-2 lg:grid-cols-1 gap-3 sm:gap-4">
          {trip.galleryImages.slice(1, 3).map((img, i) => (
            <div key={i} className="aspect-[16/10] lg:aspect-auto lg:h-full rounded-2xl overflow-hidden bg-[#213B33]">
              <ImageFallback src={img} alt={`${trip.title} ${i + 2}`} className="w-full h-full object-cover" />
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12">
        {/* Left Main Content */}
        <div className="lg:col-span-8 space-y-10">
          <div className="border-b border-[#DDD7C9] pb-8">
            <p className="text-xs sm:text-sm text-[#BC8B3F] font-medium">
              {trip.location}
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-semibold tracking-tight text-[#12332A] mt-2 leading-[1.08]">
              {trip.title}
            </h1>

            {/* Scannable Key Specs Strip */}
            <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-7 pt-6 border-t border-[#DDD7C9]">
              <div>
                <dt className="text-[11px] text-[#556660]">Ketinggian</dt>
                <dd className="font-mono text-sm font-semibold text-[#12332A] tabular-nums mt-0.5">
                  {trip.elevationMeters.toLocaleString('id-ID')} mdpl
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-[#556660]">Durasi</dt>
                <dd className="text-sm font-semibold text-[#12332A] tabular-nums mt-0.5">
                  {trip.durationDays} Hari {trip.durationNights} Malam
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-[#556660]">Kesulitan</dt>
                <dd className="text-sm font-semibold text-[#12332A] mt-0.5">{trip.difficulty}</dd>
              </div>
              <div>
                <dt className="text-[11px] text-[#556660]">Musim Terbaik</dt>
                <dd className="text-sm font-semibold text-[#12332A] mt-0.5">
                  {destination?.bestSeason || 'Apr – Okt'}
                </dd>
              </div>
            </dl>

            <p className="text-base text-[#213B33] mt-7 leading-relaxed">{trip.description}</p>
            {destination && (
              <p className="text-xs text-[#556660] mt-4">
                Bagian dari destinasi{' '}
                <Link to={`/destinations/${destination.slug}`} className="text-[#12332A] font-medium underline underline-offset-4">
                  {destination.name}
                </Link>
              </p>
            )}
          </div>

          {/* Included / Excluded */}
          <section className="grid grid-cols-1 sm:grid-cols-2 gap-8 border-b border-[#DDD7C9] pb-8">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#12332A] mb-4">Fasilitas Termasuk</h2>
              <ul className="space-y-2.5 text-sm text-[#213B33]">
                {trip.included.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-[#12332A] shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#12332A] mb-4">Tidak Termasuk</h2>
              <ul className="space-y-2.5 text-sm text-[#556660]">
                {trip.excluded.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <X className="w-4 h-4 text-[#8B6A5A] shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* Itinerary */}
          <section className="border-b border-[#DDD7C9] pb-8">
            <h2 className="font-display text-2xl font-semibold text-[#12332A] mb-6">Rencana Perjalanan</h2>
            <div className="space-y-6">
              {trip.itinerary.map((day) => (
                <div key={day.day} className="border-t border-[#ECE7DC] pt-5 first:border-t-0 first:pt-0 grid grid-cols-1 sm:grid-cols-12 gap-3 sm:gap-6">
                  <div className="sm:col-span-3">
                    <p className="font-mono text-xs font-semibold text-[#BC8B3F] tabular-nums">
                      Hari 0{day.day}
                    </p>
                    {day.elevation && (
                      <p className="text-xs text-[#556660] tabular-nums mt-0.5">{day.elevation}</p>
                    )}
                  </div>
                  <div className="sm:col-span-9">
                    <h3 className="font-body text-base font-semibold text-[#12332A]">{day.title}</h3>
                    <ul className="mt-2.5 space-y-1.5 text-sm text-[#556660] list-disc list-inside">
                      {day.activities.map((act) => (
                        <li key={act}>{act}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Requirements & Safety */}
          <section className="space-y-6 border-b border-[#DDD7C9] pb-8">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#12332A] mb-3">Persyaratan Peserta</h2>
              <ul className="space-y-2 text-sm text-[#213B33] list-disc list-inside">
                {trip.requirements.map((req) => (
                  <li key={req}>{req}</li>
                ))}
              </ul>
            </div>

            <div className="bg-[#ECE7DC]/70 rounded-2xl border border-[#DDD7C9] p-6 space-y-2.5">
              <div className="flex items-center gap-2 text-[#12332A]">
                <ShieldAlert className="w-5 h-5 text-[#BC8B3F]" aria-hidden="true" />
                <h3 className="font-body text-base font-semibold">Keselamatan & Perizinan</h3>
              </div>
              <p className="text-sm text-[#213B33] leading-relaxed">{trip.safetyInfo}</p>
              <p className="text-xs text-[#556660] leading-relaxed">{trip.permitNote}</p>
            </div>

            <div>
              <h3 className="font-body text-base font-semibold text-[#12332A] mb-1.5">Kebijakan Pembatalan</h3>
              <p className="text-sm text-[#556660] leading-relaxed">{trip.cancellationPolicy}</p>
            </div>
          </section>

          {/* Reviews */}
          <section>
            <h2 className="font-display text-2xl font-semibold text-[#12332A] mb-5">Ulasan Peserta</h2>
            {reviews.length === 0 ? (
              <p className="text-sm text-[#556660]">
                Belum ada ulasan tertulis terbaru untuk jadwal ini. Ulasan dapat dikirimkan peserta melalui Dashboard Pelanggan setelah perjalanan selesai.
              </p>
            ) : (
              <div className="divide-y divide-[#DDD7C9] border-y border-[#DDD7C9]">
                {reviews.map((rev) => (
                  <div key={rev.id} className="py-5">
                    <p className="text-xs text-[#556660] tabular-nums">
                      <span className="font-semibold text-[#12332A]">{rev.authorName}</span> · {rev.departureMonth} · {rev.rating}/5
                    </p>
                    <p className="text-sm text-[#213B33] mt-2 leading-relaxed">{rev.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Sticky Booking Panel */}
        <aside className="lg:col-span-4">
          <div className="sticky top-24 bg-white rounded-2xl border border-[#DDD7C9] p-6 sm:p-7 space-y-5 shadow-[0_12px_36px_-16px_rgba(18,51,42,0.12)]">
            <div className="pb-5 border-b border-[#ECE7DC]">
              <p className="text-xs text-[#556660]">Harga per peserta</p>
              <p className="font-mono text-2xl sm:text-3xl font-bold text-[#12332A] tabular-nums mt-0.5">
                {formatIDR(effectivePrice)}
              </p>
            </div>

            <div>
              <label htmlFor="schedule-select" className="block text-xs font-semibold text-[#556660] mb-2">
                Pilih jadwal keberangkatan
              </label>
              <select
                id="schedule-select"
                value={selectedScheduleId}
                onChange={(e) => setSelectedScheduleId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD7C9] bg-[#F6F3EC]/50 text-sm text-[#14231E] font-medium cursor-pointer"
              >
                {schedules.map((s) => (
                  <option key={s.id} value={s.id}>
                    {formatDateID(s.departureDate)} — Sisa {getAvailableSeats(s)} kursi
                  </option>
                ))}
              </select>
            </div>

            {activeSchedule && (
              <div className="text-xs text-[#556660] space-y-3 pt-1">
                <div>
                  <div className="flex items-center justify-between mb-1.5 tabular-nums">
                    <span className={availableSeats <= 5 ? 'font-semibold text-[#9A5B13]' : 'text-[#213B33]'}>
                      Tersisa {availableSeats} kursi
                    </span>
                    <span>Kapasitas {activeSchedule.capacity}</span>
                  </div>
                  <div className="w-full h-1.5 bg-[#ECE7DC] rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${availableSeats <= 5 ? 'bg-[#D1A054]' : 'bg-[#12332A]'}`}
                      style={{ width: `${occupancyRatio}%` }}
                    />
                  </div>
                </div>

                <div className="space-y-1.5 pt-2 border-t border-[#ECE7DC]">
                  <p>Meeting point: <span className="text-[#12332A] font-medium">{activeSchedule.meetingPoint}</span></p>
                  <p>Pemandu: <span className="text-[#12332A] font-medium">{activeSchedule.leadGuide || 'Tim BARUDAK TRIP'}</span></p>
                  {activeSchedule.trailNotice && (
                    <p className="pt-1 text-[#213B33]">{activeSchedule.trailNotice}</p>
                  )}
                </div>
              </div>
            )}

            <Link
              to={activeSchedule && availableSeats > 0 ? `/book/${trip.slug}?schedule=${activeSchedule.id}` : '#'}
              aria-disabled={!activeSchedule || availableSeats <= 0}
              className={`block w-full text-center py-3.5 px-6 rounded-full text-sm font-semibold transition-colors ${
                activeSchedule && availableSeats > 0
                  ? 'bg-[#12332A] text-[#F6F3EC] hover:bg-[#0C231D]'
                  : 'bg-[#ECE7DC] text-[#556660] pointer-events-none'
              }`}
            >
              {availableSeats > 0 ? 'Lanjut ke Booking' : 'Kuota Penuh'}
            </Link>

            <p className="text-[11px] text-[#556660] text-center leading-relaxed">
              Reservasi kursi ditahan otomatis selama 15 menit saat checkout.
            </p>
          </div>
        </aside>
      </div>

      {/* Mobile-Only Sticky Bottom Booking Bar */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#DDD7C9] px-4 py-3 flex items-center justify-between gap-4 shadow-[0_-6px_20px_-10px_rgba(18,51,42,0.18)]">
        <div className="min-w-0">
          <p className="font-mono text-base font-bold text-[#12332A] tabular-nums leading-tight">
            {formatIDR(effectivePrice)}
          </p>
          <p className="text-[11px] text-[#556660] truncate tabular-nums mt-0.5">
            {activeSchedule ? `${formatDateID(activeSchedule.departureDate)} · Sisa ${availableSeats}` : 'Pilih jadwal'}
          </p>
        </div>
        <Link
          to={activeSchedule && availableSeats > 0 ? `/book/${trip.slug}?schedule=${activeSchedule.id}` : '#'}
          aria-disabled={!activeSchedule || availableSeats <= 0}
          className={`shrink-0 inline-flex items-center justify-center px-6 min-h-[44px] rounded-full text-sm font-semibold transition-colors whitespace-nowrap ${
            activeSchedule && availableSeats > 0
              ? 'bg-[#12332A] text-[#F6F3EC] active:scale-[0.98]'
              : 'bg-[#ECE7DC] text-[#556660] pointer-events-none'
          }`}
        >
          {availableSeats > 0 ? 'Booking' : 'Penuh'}
        </Link>
      </div>
    </div>
  );
}
