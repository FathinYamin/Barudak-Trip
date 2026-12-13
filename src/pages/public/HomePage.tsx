import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, ChevronDown, Search, ShieldCheck, Compass, Users, Calendar } from 'lucide-react';
import { useSite } from '../../context/SiteContext';
import { ImageFallback } from '../../components/ui/ImageFallback';
import { formatDateID, formatIDR, getAvailableSeats } from '../../utils/bookingLogic';

export function HomePage() {
  const { site, loading } = useSite();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDifficulty, setSelectedDifficulty] = useState('');
  const [openFaqId, setOpenFaqId] = useState<string | null>(null);

  const visibleSections = useMemo(() => {
    if (!site) return [];
    return [...site.homepageSections]
      .filter((sec) => sec.isVisible)
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }, [site]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set('q', searchQuery.trim());
    if (selectedDifficulty) params.set('difficulty', selectedDifficulty);
    navigate(`/trips${params.toString() ? `?${params.toString()}` : ''}`);
  };

  if (loading || !site) {
    return (
      <div className="max-w-7xl mx-auto px-5 sm:px-6 py-16 space-y-10">
        <div className="h-[520px] rounded-2xl bg-[#ECE7DC] animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-72 rounded-xl bg-[#ECE7DC] animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  const popularDestinations = site.destinations.filter((d) => d.isPopular);
  const featuredTrips = site.trips.filter((t) => t.isFeatured);
  const upcomingSchedules = [...site.schedules]
    .filter((s) => s.status === 'open')
    .sort((a, b) => a.departureDate.localeCompare(b.departureDate))
    .slice(0, 6);

  const leadPost = site.blogPosts[0];
  const secondaryPosts = site.blogPosts.slice(1, 3);

  const getNextDeparture = (tripId: string) =>
    site.schedules
      .filter((s) => s.tripId === tripId && s.status === 'open' && getAvailableSeats(s) > 0)
      .sort((a, b) => a.departureDate.localeCompare(b.departureDate))[0];

  return (
    <div>
      {visibleSections.map((sec) => {
        switch (sec.type) {
          case 'hero':
            return (
              <section key={sec.id} className="relative min-h-[600px] sm:min-h-[680px] lg:min-h-[720px] w-full overflow-hidden bg-[#12332A] flex flex-col justify-end">
                <ImageFallback
                  src={sec.backgroundImage || site.trips[0]?.imageUrl || ''}
                  alt={sec.title}
                  className="absolute inset-0 w-full h-full object-cover object-center"
                />
                {/* Richer layered scrim so typography stays crisp over bright skies & clouds */}
                <div className="absolute inset-0 bg-gradient-to-t from-[#091813]/92 via-[#091813]/50 to-[#091813]/30" />
                <div className="absolute inset-0 bg-gradient-to-r from-[#091813]/65 via-transparent to-transparent" />

                <div className="relative z-10 w-full max-w-7xl mx-auto px-5 sm:px-6 pt-28 pb-20 sm:pb-24">
                  <div className="max-w-3xl space-y-5">
                    <p className="text-xs sm:text-sm font-medium tracking-wide text-[#E6C07B]">
                      BARUDAK TRIP · Open Trip Pendakian Nusantara
                    </p>
                    <h1 className="font-display text-4xl sm:text-6xl lg:text-[4.25rem] font-semibold tracking-tight text-white leading-[1.04]">
                      {sec.title}
                    </h1>
                    <p className="text-base sm:text-lg text-[#F6F3EC]/88 leading-relaxed max-w-xl">
                      {sec.subtitle}
                    </p>
                    <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 pt-3">
                      <Link
                        to={sec.ctaHref || '/trips'}
                        className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-[#D1A054] text-[#12332A] font-semibold text-sm hover:bg-[#BC8B3F] transition-colors whitespace-nowrap min-h-[48px]"
                      >
                        {sec.ctaLabel || 'Jelajahi Paket Trip'}
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </Link>
                      {sec.secondaryCtaLabel && (
                        <a
                          href={sec.secondaryCtaHref || '#cara-booking'}
                          className="inline-flex items-center justify-center px-6 py-3.5 rounded-full border border-white/40 text-white font-medium text-sm hover:bg-white/10 transition-colors whitespace-nowrap min-h-[48px]"
                        >
                          {sec.secondaryCtaLabel}
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </section>
            );

          case 'search':
            return (
              <section key={sec.id} className="max-w-6xl mx-auto px-5 sm:px-6 -mt-10 sm:-mt-12 relative z-20">
                <form
                  onSubmit={handleSearch}
                  className="bg-white rounded-2xl p-3 sm:p-2.5 shadow-[0_18px_48px_-12px_rgba(18,51,42,0.16)] border border-[#DDD7C9] flex flex-col md:flex-row items-stretch md:items-center gap-2 md:gap-0"
                >
                  <div className="flex-1 flex items-center gap-3 px-4 py-2.5 md:border-r border-[#ECE7DC]">
                    <Search className="w-4 h-4 text-[#556660] shrink-0" aria-hidden="true" />
                    <div className="w-full">
                      <label htmlFor="home-search-q" className="block text-[11px] font-medium text-[#556660] leading-none mb-1">
                        Destinasi atau gunung
                      </label>
                      <input
                        id="home-search-q"
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Rinjani, Prau, Merbabu, Ijen..."
                        className="w-full bg-transparent text-sm text-[#14231E] placeholder:text-[#556660]/65 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="md:w-56 px-4 py-2.5 border-t md:border-t-0 border-[#ECE7DC]">
                    <label htmlFor="home-search-diff" className="block text-[11px] font-medium text-[#556660] leading-none mb-1">
                      Tingkat kesulitan
                    </label>
                    <select
                      id="home-search-diff"
                      value={selectedDifficulty}
                      onChange={(e) => setSelectedDifficulty(e.target.value)}
                      className="w-full bg-transparent text-sm text-[#14231E] font-medium focus:outline-none cursor-pointer"
                    >
                      <option value="">Semua tingkat</option>
                      <option value="Pemula">Pemula</option>
                      <option value="Menengah">Menengah</option>
                      <option value="Menengah - Lanjut">Menengah - Lanjut</option>
                      <option value="Menantang">Menantang</option>
                    </select>
                  </div>

                  <button
                    type="submit"
                    className="md:ml-2 px-7 py-3.5 rounded-xl md:rounded-full bg-[#12332A] text-[#F6F3EC] text-sm font-semibold hover:bg-[#0C231D] transition-colors whitespace-nowrap shrink-0"
                  >
                    Cari Paket
                  </button>
                </form>
              </section>
            );

          case 'popular_destinations':
            return (
              <section key={sec.id} className="max-w-7xl mx-auto px-5 sm:px-6 pt-20 sm:pt-24">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
                  <div>
                    <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#12332A]">
                      {sec.title}
                    </h2>
                    <p className="text-sm sm:text-base text-[#556660] mt-2 max-w-xl">{sec.subtitle}</p>
                  </div>
                  <Link
                    to="/trips"
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#12332A] hover:text-[#BC8B3F] transition-colors whitespace-nowrap"
                  >
                    Lihat semua destinasi
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                </div>

                {/* Asymmetric Editorial Bento Grid (compact 2-col on mobile, unchanged on desktop) */}
                <div className="grid grid-cols-2 md:grid-cols-12 gap-3 sm:gap-5">
                  {popularDestinations.slice(0, 4).map((dest, idx) => {
                    const layoutClass =
                      idx === 0
                        ? 'col-span-2 md:col-span-6 md:row-span-2 aspect-[16/10] md:aspect-auto md:min-h-[440px]'
                        : idx === 1
                        ? 'col-span-1 md:col-span-6 aspect-[4/3] md:aspect-[16/9] md:min-h-[210px]'
                        : idx === 2
                        ? 'col-span-1 md:col-span-3 aspect-[4/3] md:min-h-[210px]'
                        : 'col-span-2 md:col-span-3 aspect-[16/9] md:aspect-[4/3] md:min-h-[210px]';
                    return (
                      <Link
                        key={dest.id}
                        to={`/destinations/${dest.slug}`}
                        className={`group relative rounded-2xl overflow-hidden bg-[#12332A] ${layoutClass}`}
                      >
                        <ImageFallback
                          src={dest.imageUrl}
                          alt={dest.name}
                          className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#091813]/85 via-[#091813]/20 to-transparent" />
                        <div className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/15 backdrop-blur-sm text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                          <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                        </div>
                        <div className="absolute bottom-0 inset-x-0 p-5 sm:p-6 text-white">
                          <p className="text-xs text-[#E6C07B] tabular-nums">
                            {dest.elevationMeters.toLocaleString('id-ID')} mdpl · {dest.island}
                          </p>
                          <h3 className={`font-display font-semibold mt-1 text-white ${idx === 0 ? 'text-2xl sm:text-3xl' : 'text-lg sm:text-xl'}`}>
                            {dest.name}
                          </h3>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </section>
            );

          case 'featured_trips':
            return (
              <section key={sec.id} className="max-w-7xl mx-auto px-5 sm:px-6 pt-20 sm:pt-24">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
                  <div>
                    <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#12332A]">
                      {sec.title}
                    </h2>
                    <p className="text-sm sm:text-base text-[#556660] mt-2 max-w-xl">{sec.subtitle}</p>
                  </div>
                  <Link
                    to="/trips"
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#12332A] hover:text-[#BC8B3F] transition-colors whitespace-nowrap"
                  >
                    Jelajahi katalog lengkap
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                </div>

                <div className="flex overflow-x-auto snap-x snap-mandatory gap-4 -mx-5 px-5 pb-2 md:mx-0 md:px-0 md:pb-0 md:grid md:grid-cols-3 md:gap-7 no-scrollbar">
                  {featuredTrips.map((trip) => {
                    const nextSch = getNextDeparture(trip.id);
                    return (
                      <Link
                        key={trip.id}
                        to={`/trips/${trip.slug}`}
                        className="group w-[82vw] max-w-[320px] shrink-0 snap-start md:w-auto md:max-w-none bg-white rounded-2xl overflow-hidden border border-[#DDD7C9] hover:border-[#12332A]/40 hover:-translate-y-0.5 transition-all duration-200 flex flex-col"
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
                            {trip.location} · {trip.durationDays}H{trip.durationNights}M · {trip.difficulty}
                          </p>
                          <h3 className="font-display text-xl font-semibold text-[#12332A] mt-2 leading-snug">
                            {trip.title}
                          </h3>
                          <p className="text-sm text-[#556660] mt-2 leading-relaxed line-clamp-2">
                            {trip.shortDescription}
                          </p>
                          <div className="mt-auto pt-4">
                            {nextSch && (
                              <p className="text-xs text-[#213B33] mb-4 tabular-nums">
                                Berangkat terdekat: <span className="font-semibold">{formatDateID(nextSch.departureDate)}</span>
                              </p>
                            )}
                            <div className="pt-4 border-t border-[#ECE7DC] flex items-center justify-between">
                            <div>
                              <p className="text-[11px] text-[#556660]">Mulai dari</p>
                              <p className="font-mono text-base font-semibold text-[#12332A] tabular-nums">
                                {formatIDR(trip.basePrice)}
                              </p>
                            </div>
                            <span className="inline-flex items-center gap-1 text-sm font-semibold text-[#12332A] group-hover:text-[#BC8B3F] transition-colors">
                              Lihat detail
                              <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                            </span>
                            </div>
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </section>
            );

          case 'upcoming_departures':
            return (
              <section key={sec.id} className="max-w-7xl mx-auto px-5 sm:px-6 pt-20 sm:pt-24">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
                  <div>
                    <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#12332A]">
                      {sec.title}
                    </h2>
                    <p className="text-sm sm:text-base text-[#556660] mt-2">{sec.subtitle}</p>
                  </div>
                  <Link
                    to="/trips"
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#12332A] hover:text-[#BC8B3F] transition-colors whitespace-nowrap"
                  >
                    Semua jadwal
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                </div>

                {/* Desktop Table */}
                <div className="hidden md:block bg-white rounded-2xl border border-[#DDD7C9] overflow-hidden">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#DDD7C9] bg-[#F6F3EC]/60 text-xs font-semibold text-[#556660]">
                        <th className="py-3.5 px-6">Paket Pendakian</th>
                        <th className="py-3.5 px-5">Tanggal</th>
                        <th className="py-3.5 px-5">Meeting Point</th>
                        <th className="py-3.5 px-5">Ketersediaan</th>
                        <th className="py-3.5 px-5 text-right">Harga</th>
                        <th className="py-3.5 px-6 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#ECE7DC] text-sm">
                      {upcomingSchedules.map((sch) => {
                        const trip = site.trips.find((t) => t.id === sch.tripId);
                        if (!trip) return null;
                        const avail = getAvailableSeats(sch);
                        const ratio = Math.min(100, Math.max(8, Math.round(((sch.capacity - avail) / sch.capacity) * 100)));
                        const lowSeat = avail <= 5;
                        const price = sch.priceOverride ?? trip.basePrice;
                        return (
                          <tr key={sch.id} className="hover:bg-[#F6F3EC]/55 transition-colors">
                            <td className="py-4 px-6">
                              <Link to={`/trips/${trip.slug}`} className="font-semibold text-[#12332A] hover:underline">
                                {trip.title}
                              </Link>
                              <p className="text-xs text-[#556660] mt-0.5 tabular-nums">
                                {trip.difficulty} · {trip.durationDays}H{trip.durationNights}M
                              </p>
                            </td>
                            <td className="py-4 px-5 text-[#213B33] font-medium tabular-nums whitespace-nowrap">
                              {formatDateID(sch.departureDate)}
                            </td>
                            <td className="py-4 px-5 text-[#556660]">{sch.meetingPoint}</td>
                            <td className="py-4 px-5 min-w-[150px]">
                              <div className="flex items-center justify-between text-xs mb-1.5 tabular-nums">
                                <span className={lowSeat ? 'font-semibold text-[#9A5B13]' : 'text-[#213B33]'}>
                                  Sisa {avail} kursi
                                </span>
                                <span className="text-[#556660]">/{sch.capacity}</span>
                              </div>
                              <div className="w-full h-1.5 bg-[#ECE7DC] rounded-full overflow-hidden">
                                <div
                                  className={`h-full rounded-full ${lowSeat ? 'bg-[#D1A054]' : 'bg-[#12332A]'}`}
                                  style={{ width: `${ratio}%` }}
                                />
                              </div>
                            </td>
                            <td className="py-4 px-5 text-right font-mono font-semibold tabular-nums text-[#12332A] whitespace-nowrap">
                              {formatIDR(price)}
                            </td>
                            <td className="py-4 px-6 text-right whitespace-nowrap">
                              <Link
                                to={`/book/${trip.slug}?schedule=${sch.id}`}
                                className="inline-flex items-center px-4 py-2 rounded-full border border-[#12332A] text-[#12332A] text-xs font-semibold hover:bg-[#12332A] hover:text-[#F6F3EC] transition-colors"
                              >
                                Pesan Kursi
                              </Link>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Card List (Zero awkward horizontal scroll) */}
                <div className="md:hidden space-y-3">
                  {upcomingSchedules.map((sch) => {
                    const trip = site.trips.find((t) => t.id === sch.tripId);
                    if (!trip) return null;
                    const avail = getAvailableSeats(sch);
                    const price = sch.priceOverride ?? trip.basePrice;
                    return (
                      <div key={sch.id} className="bg-white rounded-xl border border-[#DDD7C9] p-4 space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <Link to={`/trips/${trip.slug}`} className="font-semibold text-sm text-[#12332A]">
                              {trip.title}
                            </Link>
                            <p className="text-xs text-[#556660] mt-0.5 tabular-nums">
                              {formatDateID(sch.departureDate)} · {trip.difficulty}
                            </p>
                          </div>
                          <span className="font-mono text-sm font-semibold text-[#12332A] tabular-nums shrink-0">
                            {formatIDR(price)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between pt-2 border-t border-[#ECE7DC]">
                          <span className="text-xs text-[#556660] tabular-nums">
                            {sch.meetingPoint} · Sisa {avail}/{sch.capacity}
                          </span>
                          <Link
                            to={`/book/${trip.slug}?schedule=${sch.id}`}
                            className="px-4 py-1.5 rounded-full bg-[#12332A] text-[#F6F3EC] text-xs font-semibold whitespace-nowrap shrink-0"
                          >
                            Pesan
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );

          case 'why_choose':
            return (
              <section key={sec.id} className="w-full bg-[#12332A] text-[#F6F3EC] mt-20 sm:mt-24 py-16 sm:py-24">
                <div className="max-w-7xl mx-auto px-5 sm:px-6">
                  <div className="max-w-2xl mb-12 sm:mb-14">
                    <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-white">
                      {sec.title}
                    </h2>
                    <p className="text-sm sm:text-base text-[#F6F3EC]/78 mt-3 leading-relaxed">
                      {sec.subtitle}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 sm:gap-10">
                    {[
                      {
                        icon: ShieldCheck,
                        title: '01. Standar Keselamatan',
                        body: 'Pengecekan perlengkapan wajib, P3K ekspedisi, komunikasi HT, dan registrasi resmi sesuai kuota taman nasional.',
                      },
                      {
                        icon: Compass,
                        title: '02. Pemandu Berlisensi',
                        body: 'Rasio pendampingan ketat bersama guide dan porter lokal yang mengenal medan serta kondisi cuaca jalur.',
                      },
                      {
                        icon: Calendar,
                        title: '03. Kuota Real-Time',
                        body: 'Sistem reservasi otomatis mencegah overselling dengan perlindungan batas waktu pembayaran transparan.',
                      },
                      {
                        icon: Users,
                        title: '04. Ramah Semua Segmen',
                        body: 'Kurasi jalur jelas dari pendakian akhir pekan untuk pemula hingga ekspedisi puncak bertingkat.',
                      },
                    ].map((item) => {
                      const Icon = item.icon;
                      return (
                        <div key={item.title} className="space-y-3 border-t border-white/15 pt-6">
                          <Icon className="w-5 h-5 text-[#D1A054]" aria-hidden="true" />
                          <h3 className="font-body text-base font-semibold text-white">{item.title}</h3>
                          <p className="text-sm text-[#F6F3EC]/72 leading-relaxed">{item.body}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </section>
            );

          case 'how_it_works':
            return (
              <section key={sec.id} id="cara-booking" className="w-full bg-[#ECE7DC] py-16 sm:py-20">
                <div className="max-w-7xl mx-auto px-5 sm:px-6">
                  <div className="mb-10 sm:mb-12 max-w-2xl">
                    <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#12332A]">
                      {sec.title}
                    </h2>
                    <p className="text-sm sm:text-base text-[#556660] mt-2">{sec.subtitle}</p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
                    {[
                      { step: '01', title: 'Pilih Paket & Tanggal', desc: 'Cek tingkat kesulitan, itinerary, dan sisa kuota yang tersedia.' },
                      { step: '02', title: 'Isi Data Peserta', desc: 'Lengkapi identitas resmi dan kontak darurat masing-masing pendaki.' },
                      { step: '03', title: 'Pembayaran Otomatis', desc: 'Selesaikan transaksi melalui payment gateway resmi Midtrans.' },
                      { step: '04', title: 'E-Ticket & QR Check-in', desc: 'E-ticket diterbitkan otomatis setelah pembayaran terverifikasi.' },
                    ].map((s) => (
                      <div key={s.step} className="border-t border-[#12332A]/20 pt-5">
                        <span className="font-display text-3xl font-medium text-[#BC8B3F] tabular-nums">
                          {s.step}
                        </span>
                        <h3 className="font-body text-base font-semibold text-[#12332A] mt-3">{s.title}</h3>
                        <p className="text-sm text-[#556660] mt-1.5 leading-relaxed">{s.desc}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            );

          case 'testimonials':
            return (
              <section key={sec.id} className="max-w-7xl mx-auto px-5 sm:px-6 pt-20 sm:pt-24">
                <div className="mb-12 max-w-2xl">
                  <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#12332A]">
                    {sec.title}
                  </h2>
                  <p className="text-sm sm:text-base text-[#556660] mt-2">{sec.subtitle}</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 border-y border-[#DDD7C9] divide-y md:divide-y-0 md:divide-x divide-[#DDD7C9]">
                  {site.testimonials.map((t) => (
                    <figure
                      key={t.id}
                      className="py-8 md:py-10 md:px-8 first:md:pl-0 last:md:pr-0 flex flex-col justify-between gap-8"
                    >
                      <blockquote className="text-base text-[#213B33] leading-relaxed">
                        “{t.quote}”
                      </blockquote>
                      <figcaption>
                        <p className="text-sm font-semibold text-[#12332A]">{t.name}</p>
                        <p className="text-xs text-[#556660] mt-0.5">
                          {t.role} · {t.tripName}
                        </p>
                      </figcaption>
                    </figure>
                  ))}
                </div>
              </section>
            );

          case 'gallery':
            return (
              <section key={sec.id} className="max-w-7xl mx-auto px-5 sm:px-6 pt-20 sm:pt-24">
                <div className="mb-10 max-w-2xl">
                  <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#12332A]">
                    {sec.title}
                  </h2>
                  <p className="text-sm sm:text-base text-[#556660] mt-2">{sec.subtitle}</p>
                </div>

                {/* Tight Edge-to-Edge Editorial Photo Mosaic */}
                <div className="grid grid-cols-2 lg:grid-cols-12 gap-3 sm:gap-4">
                  {site.gallery.slice(0, 6).map((g, idx) => {
                    const spanClass =
                      idx === 0
                        ? 'col-span-2 lg:col-span-6 aspect-[16/10]'
                        : idx === 1
                        ? 'col-span-1 lg:col-span-3 aspect-[4/3] lg:aspect-auto'
                        : idx === 2
                        ? 'col-span-1 lg:col-span-3 aspect-[4/3] lg:aspect-auto'
                        : idx === 3
                        ? 'col-span-1 lg:col-span-4 aspect-[4/3]'
                        : idx === 4
                        ? 'col-span-1 lg:col-span-4 aspect-[4/3]'
                        : 'col-span-2 lg:col-span-4 aspect-[16/10] lg:aspect-[4/3]';
                    return (
                      <figure
                        key={g.id}
                        className={`group relative overflow-hidden rounded-xl bg-[#213B33] ${spanClass}`}
                      >
                        <ImageFallback
                          src={g.imageUrl}
                          alt={g.title}
                          className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#091813]/80 via-transparent to-transparent opacity-80 group-hover:opacity-95 transition-opacity" />
                        <figcaption className="absolute bottom-0 inset-x-0 p-4 text-white">
                          <p className="text-[11px] text-[#E6C07B] tabular-nums">
                            {g.location}{g.elevation ? ` · ${g.elevation}` : ''}
                          </p>
                          <p className="text-sm font-semibold mt-0.5 leading-snug">{g.title}</p>
                        </figcaption>
                      </figure>
                    );
                  })}
                </div>
              </section>
            );

          case 'blog':
            return (
              <section key={sec.id} className="max-w-7xl mx-auto px-5 sm:px-6 pt-20 sm:pt-24">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
                  <div>
                    <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#12332A]">
                      {sec.title}
                    </h2>
                    <p className="text-sm sm:text-base text-[#556660] mt-2">{sec.subtitle}</p>
                  </div>
                  <Link
                    to="/blog"
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#12332A] hover:text-[#BC8B3F] whitespace-nowrap"
                  >
                    Semua artikel
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                </div>

                {/* Editorial Lead Story + Compact Side Stack */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-stretch">
                  {leadPost && (
                    <Link
                      to={`/blog/${leadPost.slug}`}
                      className="lg:col-span-7 group bg-white rounded-2xl overflow-hidden border border-[#DDD7C9] hover:border-[#12332A]/40 transition-colors flex flex-col"
                    >
                      <div className="aspect-[16/10] overflow-hidden bg-[#213B33]">
                        <ImageFallback
                          src={leadPost.imageUrl}
                          alt={leadPost.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
                        />
                      </div>
                      <div className="p-6 sm:p-7 flex flex-col flex-1 justify-between">
                        <div>
                          <p className="text-xs text-[#556660] tabular-nums">
                            {leadPost.category} · {leadPost.readTimeMinutes} menit baca
                          </p>
                          <h3 className="font-display text-2xl font-semibold text-[#12332A] mt-2 leading-snug">
                            {leadPost.title}
                          </h3>
                          <p className="text-sm text-[#556660] mt-2.5 leading-relaxed">
                            {leadPost.excerpt}
                          </p>
                        </div>
                        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#12332A] mt-5">
                          Baca selengkapnya <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </span>
                      </div>
                    </Link>
                  )}

                  <div className="lg:col-span-5 flex flex-col gap-5">
                    {secondaryPosts.map((post) => (
                      <Link
                        key={post.id}
                        to={`/blog/${post.slug}`}
                        className="group flex-1 bg-white rounded-2xl overflow-hidden border border-[#DDD7C9] hover:border-[#12332A]/40 transition-colors flex flex-col sm:flex-row lg:flex-col xl:flex-row"
                      >
                        <div className="sm:w-44 lg:w-full xl:w-44 shrink-0 aspect-[4/3] sm:aspect-auto lg:aspect-[16/9] xl:aspect-auto overflow-hidden bg-[#213B33]">
                          <ImageFallback
                            src={post.imageUrl}
                            alt={post.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
                          />
                        </div>
                        <div className="p-5 flex flex-col justify-center">
                          <p className="text-xs text-[#556660] tabular-nums">
                            {post.category} · {post.readTimeMinutes} menit baca
                          </p>
                          <h3 className="font-display text-lg font-semibold text-[#12332A] mt-1.5 leading-snug">
                            {post.title}
                          </h3>
                          <p className="text-xs text-[#556660] mt-2 line-clamp-2 leading-relaxed">
                            {post.excerpt}
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              </section>
            );

          case 'faq':
            return (
              <section key={sec.id} className="max-w-7xl mx-auto px-5 sm:px-6 pt-20 sm:pt-24">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
                  <div className="lg:col-span-4 lg:sticky lg:top-24">
                    <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#12332A]">
                      {sec.title}
                    </h2>
                    <p className="text-sm sm:text-base text-[#556660] mt-3 leading-relaxed">
                      {sec.subtitle}
                    </p>
                    <Link
                      to="/faq"
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#12332A] hover:text-[#BC8B3F] mt-5"
                    >
                      Lihat semua pertanyaan <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </Link>
                  </div>

                  <div className="lg:col-span-8 divide-y divide-[#DDD7C9] border-y border-[#DDD7C9]">
                    {site.faqs.map((faq) => {
                      const isOpen = openFaqId === faq.id;
                      return (
                        <div key={faq.id}>
                          <button
                            type="button"
                            onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                            aria-expanded={isOpen}
                            className="w-full py-5 flex items-center justify-between gap-4 text-left group"
                          >
                            <span className="text-base font-semibold text-[#12332A] group-hover:text-[#1B4438] transition-colors">
                              {faq.question}
                            </span>
                            <ChevronDown
                              className={`w-5 h-5 text-[#556660] shrink-0 transition-transform duration-200 ${
                                isOpen ? 'rotate-180 text-[#12332A]' : ''
                              }`}
                              aria-hidden="true"
                            />
                          </button>
                          {isOpen && (
                            <div className="pb-5 text-sm text-[#556660] leading-relaxed max-w-2xl">
                              {faq.answer}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </section>
            );

          case 'cta':
            return (
              <section key={sec.id} className="w-full bg-[#1B4438] text-[#F6F3EC] mt-20 sm:mt-24 py-16 sm:py-24 border-b border-white/10">
                <div className="max-w-4xl mx-auto px-5 sm:px-6 text-center space-y-5">
                  <h2 className="font-display text-3xl sm:text-5xl font-semibold tracking-tight text-white">
                    {sec.title}
                  </h2>
                  <p className="text-sm sm:text-base text-[#F6F3EC]/82 max-w-xl mx-auto leading-relaxed">
                    {sec.subtitle}
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-3.5 pt-4">
                    <Link
                      to={sec.ctaHref || '/trips'}
                      className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#D1A054] text-[#12332A] text-sm font-semibold hover:bg-[#BC8B3F] transition-colors"
                    >
                      {sec.ctaLabel || 'Lihat Semua Paket'}
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </Link>
                    {sec.secondaryCtaLabel && (
                      <Link
                        to={sec.secondaryCtaHref || '/contact'}
                        className="inline-flex items-center px-7 py-3.5 rounded-full border border-white/35 text-white text-sm font-medium hover:bg-white/10 transition-colors"
                      >
                        {sec.secondaryCtaLabel}
                      </Link>
                    )}
                  </div>
                </div>
              </section>
            );

          default:
            return null;
        }
      })}
    </div>
  );
}
