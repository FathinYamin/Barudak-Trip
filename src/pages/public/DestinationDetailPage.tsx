import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useSite } from '../../context/SiteContext';
import { ImageFallback } from '../../components/ui/ImageFallback';
import { formatIDR } from '../../utils/bookingLogic';

export function DestinationDetailPage() {
  const { slug } = useParams();
  const { site, loading } = useSite();

  if (loading || !site) {
    return <div className="max-w-6xl mx-auto px-6 py-16 text-sm text-[#5B6B65]">Memuat destinasi...</div>;
  }

  const dest = site.destinations.find((d) => d.slug === slug);
  if (!dest) {
    return (
      <div className="max-w-4xl mx-auto px-6 py-20 text-center space-y-4">
        <h1 className="text-2xl font-bold text-[#173D32]">Destinasi tidak ditemukan</h1>
        <Link to="/trips" className="inline-block px-5 py-2.5 rounded-lg bg-[#173D32] text-white text-sm">
          Kembali ke Explore Trips
        </Link>
      </div>
    );
  }

  const relatedTrips = site.trips.filter((t) => t.destinationId === dest.id);

  return (
    <div className="max-w-6xl mx-auto px-6 py-12 space-y-10">
      <Link to="/trips" className="inline-flex items-center gap-2 text-sm text-[#5B6B65] hover:text-[#173D32]">
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        Kembali ke katalog
      </Link>

      <div className="relative h-[400px] rounded-2xl overflow-hidden bg-[#173D32]">
        <ImageFallback src={dest.imageUrl} alt={dest.name} className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0D1E19]/85 via-[#0D1E19]/35 to-transparent" />
        <div className="absolute bottom-0 p-8 sm:p-10 text-white">
          <p className="text-xs text-[#D5A65A] tabular-nums">
            {dest.province}, {dest.island} · {dest.elevationMeters.toLocaleString('id-ID')} mdpl · Musim terbaik: {dest.bestSeason}
          </p>
          <h1 className="text-3xl sm:text-5xl font-bold mt-2">{dest.name}</h1>
        </div>
      </div>

      <div className="max-w-3xl space-y-4">
        <h2 className="text-xl font-semibold text-[#173D32]">Tentang Destinasi</h2>
        <p className="text-base text-[#253B35] leading-relaxed">{dest.description}</p>
      </div>

      <div>
        <h2 className="text-xl font-semibold text-[#173D32] mb-6">Paket Open Trip di {dest.name}</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {relatedTrips.map((trip) => (
            <Link
              key={trip.id}
              to={`/trips/${trip.slug}`}
              className="bg-white rounded-xl overflow-hidden border border-[#DDD8CB] hover:border-[#173D32]/40 transition-colors flex flex-col sm:flex-row"
            >
              <div className="sm:w-48 h-48 sm:h-auto shrink-0 bg-[#253B35]">
                <ImageFallback src={trip.imageUrl} alt={trip.title} className="w-full h-full object-cover" />
              </div>
              <div className="p-5 flex flex-col justify-between flex-1">
                <div>
                  <p className="text-xs text-[#5B6B65]">
                    {trip.durationDays}H{trip.durationNights}M · {trip.difficulty}
                  </p>
                  <h3 className="text-base font-semibold text-[#173D32] mt-1">{trip.title}</h3>
                  <p className="text-xs text-[#5B6B65] mt-2 line-clamp-2">{trip.shortDescription}</p>
                </div>
                <p className="font-mono text-sm font-semibold text-[#173D32] mt-4 tabular-nums">
                  {formatIDR(trip.basePrice)}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
