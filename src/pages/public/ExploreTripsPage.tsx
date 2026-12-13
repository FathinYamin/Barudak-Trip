import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Search, SlidersHorizontal } from 'lucide-react';
import { useSite } from '../../context/SiteContext';
import { ImageFallback } from '../../components/ui/ImageFallback';
import { formatDateID, formatIDR, getAvailableSeats } from '../../utils/bookingLogic';

const PAGE_SIZE = 6;
const DIFFICULTY_TABS = [
  { label: 'Semua', value: '' },
  { label: 'Pemula', value: 'Pemula' },
  { label: 'Menengah', value: 'Menengah' },
  { label: 'Menantang', value: 'Menantang' },
];

export function ExploreTripsPage() {
  const { site, loading } = useSite();
  const [searchParams, setSearchParams] = useSearchParams();

  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [destination, setDestination] = useState(searchParams.get('destination') || '');
  const [difficulty, setDifficulty] = useState(searchParams.get('difficulty') || '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') || '');
  const [sortBy, setSortBy] = useState('featured');
  const [page, setPage] = useState(1);

  const filteredTrips = useMemo(() => {
    if (!site) return [];
    let list = [...site.trips];

    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          t.mountainName.toLowerCase().includes(q) ||
          t.location.toLowerCase().includes(q)
      );
    }
    if (destination) {
      list = list.filter((t) => t.destinationId === destination);
    }
    if (difficulty) {
      list = list.filter((t) => t.difficulty === difficulty);
    }
    if (maxPrice) {
      const cap = Number(maxPrice);
      if (Number.isFinite(cap) && cap > 0) {
        list = list.filter((t) => t.basePrice <= cap);
      }
    }

    if (sortBy === 'price_asc') list.sort((a, b) => a.basePrice - b.basePrice);
    else if (sortBy === 'price_desc') list.sort((a, b) => b.basePrice - a.basePrice);
    else if (sortBy === 'elevation_desc') list.sort((a, b) => b.elevationMeters - a.elevationMeters);
    else list.sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured));

    return list;
  }, [site, query, destination, difficulty, maxPrice, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredTrips.length / PAGE_SIZE));
  const paginated = filteredTrips.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const hasActiveFilters = Boolean(query || destination || difficulty || maxPrice || sortBy !== 'featured');

  const resetFilters = () => {
    setQuery('');
    setDestination('');
    setDifficulty('');
    setMaxPrice('');
    setSortBy('featured');
    setPage(1);
    setSearchParams({});
  };

  if (loading || !site) {
    return (
      <div className="max-w-7xl mx-auto px-5 sm:px-6 py-16">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-80 rounded-2xl bg-[#ECE7DC] animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-6 py-12 sm:py-16">
      {/* Header */}
      <div className="max-w-2xl mb-10">
        <p className="text-xs font-medium tracking-wide text-[#BC8B3F] mb-2">Katalog Open Trip</p>
        <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-[#12332A]">
          Explore Trips
        </h1>
        <p className="text-sm sm:text-base text-[#556660] mt-3 leading-relaxed">
          Temukan jadwal pendakian gunung terkurasi sesuai tingkat pengalaman, ketinggian, dan waktu keberangkatan Anda.
        </p>
      </div>

      {/* Tactile Interactive Filter Bar */}
      <div className="space-y-4 mb-10">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Segmented Difficulty Tabs */}
          <div className="grid grid-cols-4 sm:inline-flex items-center gap-1 p-1 bg-[#ECE7DC] rounded-full w-full sm:w-auto self-start">
            {DIFFICULTY_TABS.map((tab) => {
              const active = difficulty === tab.value;
              return (
                <button
                  key={tab.label}
                  type="button"
                  onClick={() => {
                    setDifficulty(tab.value);
                    setPage(1);
                  }}
                  className={`px-2 sm:px-4 py-2.5 sm:py-2 rounded-full text-xs font-semibold transition-colors whitespace-nowrap shrink-0 text-center ${
                    active
                      ? 'bg-[#12332A] text-[#F6F3EC]'
                      : 'text-[#213B33] hover:text-[#12332A]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Search Input */}
          <div className="relative w-full lg:w-80">
            <Search className="w-4 h-4 text-[#556660] absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              id="trips-search"
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Cari Rinjani, Prau, Dieng..."
              aria-label="Cari gunung atau lokasi"
              className="w-full pl-10 pr-4 py-3 sm:py-2.5 rounded-full border border-[#DDD7C9] bg-white text-sm text-[#14231E] placeholder:text-[#556660]/70 focus:outline-none focus:border-[#12332A]"
            />
          </div>
        </div>

        {/* Secondary inline controls (single clean horizontal rail on mobile, wrapping unchanged on desktop) */}
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-3 pt-4 border-t border-[#DDD7C9] text-xs text-[#556660]">
          <div className="flex items-center gap-2 tabular-nums">
            <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Menampilkan <strong className="text-[#12332A]">{filteredTrips.length}</strong> paket pendakian</span>
          </div>

          <div className="flex flex-nowrap sm:flex-wrap items-center gap-2.5 sm:gap-3 overflow-x-auto no-scrollbar -mx-5 px-5 sm:mx-0 sm:px-0 pb-1 sm:pb-0">
            <select
              aria-label="Filter destinasi"
              value={destination}
              onChange={(e) => {
                setDestination(e.target.value);
                setPage(1);
              }}
              className="shrink-0 min-h-[38px] sm:min-h-0 px-3.5 sm:px-3 py-1.5 rounded-full border border-[#DDD7C9] bg-white text-[#12332A] text-xs font-medium cursor-pointer"
            >
              <option value="">Semua destinasi</option>
              {site.destinations.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>

            <select
              aria-label="Batas harga maksimal"
              value={maxPrice}
              onChange={(e) => {
                setMaxPrice(e.target.value);
                setPage(1);
              }}
              className="shrink-0 min-h-[38px] sm:min-h-0 px-3.5 sm:px-3 py-1.5 rounded-full border border-[#DDD7C9] bg-white text-[#12332A] text-xs font-medium cursor-pointer"
            >
              <option value="">Semua harga</option>
              <option value="750000">≤ Rp750.000</option>
              <option value="1000000">≤ Rp1.000.000</option>
              <option value="1500000">≤ Rp1.500.000</option>
            </select>

            <select
              aria-label="Urutkan paket"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="shrink-0 min-h-[38px] sm:min-h-0 px-3.5 sm:px-3 py-1.5 rounded-full border border-[#DDD7C9] bg-white text-[#12332A] text-xs font-medium cursor-pointer"
            >
              <option value="featured">Urutkan: Unggulan</option>
              <option value="price_asc">Harga terendah</option>
              <option value="price_desc">Harga tertinggi</option>
              <option value="elevation_desc">Elevasi tertinggi</option>
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="shrink-0 text-[#12332A] font-semibold underline underline-offset-4 hover:text-[#BC8B3F] whitespace-nowrap px-1"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Results */}
      {paginated.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#DDD7C9] p-14 text-center space-y-3">
          <p className="font-display text-2xl font-semibold text-[#12332A]">Tidak ada paket yang cocok</p>
          <p className="text-sm text-[#556660]">Coba ubah kata kunci atau reset filter pencarian Anda.</p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-3 px-6 py-2.5 rounded-full bg-[#12332A] text-[#F6F3EC] text-sm font-medium hover:bg-[#0C231D] transition-colors"
          >
            Tampilkan semua trip
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7">
          {paginated.map((trip) => {
            const tripSchedules = site.schedules
              .filter((s) => s.tripId === trip.id && s.status === 'open')
              .sort((a, b) => a.departureDate.localeCompare(b.departureDate));
            const totalAvailable = tripSchedules.reduce((acc, s) => acc + getAvailableSeats(s), 0);
            const nextDate = tripSchedules[0]?.departureDate;
            return (
              <Link
                key={trip.id}
                to={`/trips/${trip.slug}`}
                className="group bg-white rounded-2xl overflow-hidden border border-[#DDD7C9] hover:border-[#12332A]/40 hover:-translate-y-0.5 transition-all duration-200 flex flex-col"
              >
                <div className="aspect-[16/10] overflow-hidden bg-[#213B33]">
                  <ImageFallback
                    src={trip.imageUrl}
                    alt={trip.title}
                    className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                </div>
                <div className="p-6 flex flex-col flex-1">
                  <p className="text-xs text-[#556660] tabular-nums">
                    {trip.elevationMeters.toLocaleString('id-ID')} mdpl · {trip.durationDays}H{trip.durationNights}M · {trip.difficulty}
                  </p>
                  <h2 className="font-display text-xl font-semibold text-[#12332A] mt-2 leading-snug">
                    {trip.title}
                  </h2>
                  <p className="text-sm text-[#556660] mt-2 leading-relaxed line-clamp-2">
                    {trip.shortDescription}
                  </p>
                  <div className="mt-auto pt-4">
                    {nextDate && (
                      <p className="text-xs text-[#213B33] mb-4 tabular-nums">
                        Jadwal terdekat: <span className="font-semibold">{formatDateID(nextDate)}</span>
                      </p>
                    )}
                    <div className="pt-4 border-t border-[#ECE7DC] flex items-center justify-between">
                    <div>
                      <p className="font-mono text-base font-semibold text-[#12332A] tabular-nums">
                        {formatIDR(trip.basePrice)}
                      </p>
                      <p className="text-[11px] text-[#556660] tabular-nums mt-0.5">
                        {totalAvailable > 0 ? `${totalAvailable} kursi tersedia` : 'Menunggu jadwal baru'}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-sm font-semibold text-[#12332A] group-hover:text-[#BC8B3F] transition-colors">
                      Detail
                      <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                    </span>
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-12 flex items-center justify-center gap-2">
          {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPage(p)}
              className={`w-10 h-10 rounded-full text-sm font-semibold tabular-nums transition-colors ${
                p === page
                  ? 'bg-[#12332A] text-[#F6F3EC]'
                  : 'bg-white border border-[#DDD7C9] text-[#12332A] hover:border-[#12332A]'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
