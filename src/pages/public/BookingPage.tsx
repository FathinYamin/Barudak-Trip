import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import type { Trip, TripSchedule } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useSite } from '../../context/SiteContext';
import { apiFetch } from '../../utils/api';
import { calculateBookingPrice, formatDateID, formatIDR, getAvailableSeats } from '../../utils/bookingLogic';

interface ParticipantForm {
  fullName: string;
  idNumber: string;
  gender: 'L' | 'P';
  phone: string;
  emergencyName: string;
  emergencyPhone: string;
  medicalNote: string;
  sizeShirt: 'S' | 'M' | 'L' | 'XL' | 'XXL';
}

const emptyParticipant = (): ParticipantForm => ({
  fullName: '',
  idNumber: '',
  gender: 'L',
  phone: '',
  emergencyName: '',
  emergencyPhone: '',
  medicalNote: '',
  sizeShirt: 'L',
});

export function BookingPage() {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { site, refreshSite } = useSite();

  const trip: Trip | undefined = site?.trips.find((t) => t.slug === slug || t.id === slug);
  const schedules: TripSchedule[] = useMemo(
    () => (site && trip ? site.schedules.filter((s) => s.tripId === trip.id) : []),
    [site, trip]
  );

  const initialSch = searchParams.get('schedule') || schedules.find((s) => getAvailableSeats(s) > 0)?.id || '';
  const [scheduleId, setScheduleId] = useState(initialSch);
  const [customerName, setCustomerName] = useState(user?.fullName || '');
  const [customerEmail, setCustomerEmail] = useState(user?.email || '');
  const [customerPhone, setCustomerPhone] = useState(user?.phone || '');
  const [participants, setParticipants] = useState<ParticipantForm[]>([
    {
      ...emptyParticipant(),
      fullName: user?.fullName || '',
      phone: user?.phone || '',
      emergencyName: user?.emergencyContactName || '',
      emergencyPhone: user?.emergencyContactPhone || '',
    },
  ]);
  const [promoCode, setPromoCode] = useState('');
  const [promoFeedback, setPromoFeedback] = useState<{ valid: boolean; message: string; discount: number } | null>(null);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!scheduleId && schedules.length > 0) {
      setScheduleId(schedules.find((s) => getAvailableSeats(s) > 0)?.id || schedules[0].id);
    }
  }, [schedules, scheduleId]);

  if (!trip) {
    return (
      <div className="max-w-4xl mx-auto px-6 py-20 text-center space-y-4">
        <h1 className="text-2xl font-bold text-[#173D32]">Paket trip tidak ditemukan</h1>
        <Link to="/trips" className="inline-block px-5 py-2.5 rounded-lg bg-[#173D32] text-white text-sm">
          Kembali ke katalog
        </Link>
      </div>
    );
  }

  const activeSchedule = schedules.find((s) => s.id === scheduleId) || schedules[0];
  const unitPrice = activeSchedule?.priceOverride ?? trip.basePrice;
  const availableSeats = activeSchedule ? getAvailableSeats(activeSchedule) : 0;

  const baseBreakdown = calculateBookingPrice({ unitPrice, participantCount: participants.length });
  const discountAmount = promoFeedback?.valid ? promoFeedback.discount : 0;
  const grandTotal = Math.max(0, baseBreakdown.subtotal - discountAmount);

  const updateParticipant = (idx: number, field: keyof ParticipantForm, value: string) => {
    setParticipants((prev) => prev.map((p, i) => (i === idx ? { ...p, [field]: value } : p)));
    setPromoFeedback(null);
  };

  const addParticipant = () => {
    if (participants.length >= availableSeats) return;
    setParticipants((prev) => [...prev, emptyParticipant()]);
    setPromoFeedback(null);
  };

  const removeParticipant = (idx: number) => {
    if (participants.length <= 1) return;
    setParticipants((prev) => prev.filter((_, i) => i !== idx));
    setPromoFeedback(null);
  };

  const handleValidatePromo = async () => {
    if (!promoCode.trim()) return;
    try {
      const res = await apiFetch<{ valid: boolean; description: string; breakdown: { discountAmount: number } }>(
        '/api/public/promo/validate',
        {
          method: 'POST',
          body: JSON.stringify({
            code: promoCode.trim(),
            unitPrice,
            participantCount: participants.length,
          }),
        }
      );
      setPromoFeedback({ valid: true, message: res.description, discount: res.breakdown.discountAmount });
    } catch (err) {
      setPromoFeedback({
        valid: false,
        message: err instanceof Error ? err.message : 'Kode tidak valid.',
        discount: 0,
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!activeSchedule) {
      setError('Pilih jadwal keberangkatan terlebih dahulu.');
      return;
    }
    if (!termsAccepted) {
      setError('Anda wajib menyetujui syarat & ketentuan perjalanan.');
      return;
    }
    if (participants.length > availableSeats) {
      setError(`Kuota tersisa ${availableSeats} kursi.`);
      return;
    }

    setSubmitting(true);
    try {
      const idempotencyKey = `${trip.id}-${activeSchedule.id}-${customerEmail}-${Date.now()}`;
      const res = await apiFetch<{ booking: { bookingCode: string } }>('/api/bookings', {
        method: 'POST',
        body: JSON.stringify({
          tripId: trip.id,
          scheduleId: activeSchedule.id,
          customerName,
          customerEmail,
          customerPhone,
          participants,
          promoCode: promoFeedback?.valid ? promoCode.trim() : undefined,
          termsAccepted,
          notes,
          idempotencyKey,
        }),
      });
      await refreshSite();
      navigate(`/checkout/${res.booking.bookingCode}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat booking.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-6 py-10">
      <Link to={`/trips/${trip.slug}`} className="inline-flex items-center gap-2 text-sm text-[#5B6B65] hover:text-[#173D32] mb-6">
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        Kembali ke detail paket
      </Link>

      <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#173D32] mb-8">
        Formulir Booking — {trip.title}
      </h1>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-6">
          {error && (
            <div role="alert" className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800">
              {error}
            </div>
          )}

          {/* Schedule & Pemesan */}
          <section className="bg-white rounded-xl border border-[#DDD8CB] p-6 space-y-5">
            <h2 className="text-lg font-semibold text-[#173D32]">01. Jadwal & Informasi Pemesan</h2>
            <div>
              <label htmlFor="book-schedule" className="block text-xs font-medium text-[#5B6B65] mb-1.5">
                Tanggal keberangkatan
              </label>
              <select
                id="book-schedule"
                value={scheduleId}
                onChange={(e) => setScheduleId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD8CB] text-sm bg-[#F4F1E9]/30"
              >
                {schedules.map((s) => (
                  <option key={s.id} value={s.id} disabled={getAvailableSeats(s) <= 0}>
                    {formatDateID(s.departureDate)} — {s.meetingPoint} (Sisa {getAvailableSeats(s)} kursi)
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="book-cname" className="block text-xs font-medium text-[#5B6B65] mb-1">Nama pemesan</label>
                <input id="book-cname" required value={customerName} onChange={(e) => setCustomerName(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#DDD8CB] text-sm" />
              </div>
              <div>
                <label htmlFor="book-cemail" className="block text-xs font-medium text-[#5B6B65] mb-1">Email</label>
                <input id="book-cemail" type="email" required value={customerEmail} onChange={(e) => setCustomerEmail(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#DDD8CB] text-sm" />
              </div>
              <div>
                <label htmlFor="book-cphone" className="block text-xs font-medium text-[#5B6B65] mb-1">No. WhatsApp</label>
                <input id="book-cphone" required value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} placeholder="0812xxxxxxxx" className="w-full px-3 py-2 rounded-lg border border-[#DDD8CB] text-sm" />
              </div>
            </div>
          </section>

          {/* Participants */}
          <section className="bg-white rounded-xl border border-[#DDD8CB] p-6 space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-[#173D32]">02. Data Peserta ({participants.length})</h2>
              <button
                type="button"
                onClick={addParticipant}
                disabled={participants.length >= availableSeats}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#173D32] text-xs font-medium text-[#173D32] hover:bg-[#173D32] hover:text-white transition-colors disabled:opacity-40"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                Tambah Peserta
              </button>
            </div>

            {participants.map((p, idx) => (
              <div key={idx} className="border-t border-[#EAE5D9] pt-5 first:border-t-0 first:pt-0 space-y-4">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-[#173D32]">Peserta {idx + 1}</p>
                  {participants.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeParticipant(idx)}
                      aria-label={`Hapus peserta ${idx + 1}`}
                      className="text-xs text-red-700 inline-flex items-center gap-1 hover:underline"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Hapus
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-[#5B6B65] mb-1">Nama lengkap sesuai KTP</label>
                    <input required value={p.fullName} onChange={(e) => updateParticipant(idx, 'fullName', e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#DDD8CB] text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs text-[#5B6B65] mb-1">NIK / No. Paspor</label>
                    <input required value={p.idNumber} onChange={(e) => updateParticipant(idx, 'idNumber', e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#DDD8CB] text-sm font-mono" />
                  </div>
                  <div>
                    <label className="block text-xs text-[#5B6B65] mb-1">Jenis kelamin</label>
                    <select value={p.gender} onChange={(e) => updateParticipant(idx, 'gender', e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#DDD8CB] text-sm">
                      <option value="L">Laki-laki</option>
                      <option value="P">Perempuan</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-[#5B6B65] mb-1">Nomor HP aktif</label>
                    <input required value={p.phone} onChange={(e) => updateParticipant(idx, 'phone', e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#DDD8CB] text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs text-[#5B6B65] mb-1">Nama kontak darurat</label>
                    <input required value={p.emergencyName} onChange={(e) => updateParticipant(idx, 'emergencyName', e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#DDD8CB] text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs text-[#5B6B65] mb-1">No. telepon darurat</label>
                    <input required value={p.emergencyPhone} onChange={(e) => updateParticipant(idx, 'emergencyPhone', e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#DDD8CB] text-sm" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-[#5B6B65] mb-1">Catatan medis / alergi (opsional)</label>
                  <input value={p.medicalNote} onChange={(e) => updateParticipant(idx, 'medicalNote', e.target.value)} placeholder="Kosongkan jika tidak ada" className="w-full px-3 py-2 rounded-lg border border-[#DDD8CB] text-sm" />
                </div>
              </div>
            ))}
          </section>

          {/* Notes & Consent */}
          <section className="bg-white rounded-xl border border-[#DDD8CB] p-6 space-y-4">
            <div>
              <label htmlFor="book-notes" className="block text-xs font-medium text-[#5B6B65] mb-1">Catatan tambahan (opsional)</label>
              <textarea id="book-notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#DDD8CB] text-sm" />
            </div>
            <label className="flex items-start gap-3 text-sm text-[#253B35] cursor-pointer">
              <input
                type="checkbox"
                checked={termsAccepted}
                onChange={(e) => setTermsAccepted(e.target.checked)}
                className="mt-1 rounded border-[#DDD8CB]"
              />
              <span>
                Saya menyatakan data peserta benar dan menyetujui{' '}
                <Link to="/terms" target="_blank" className="text-[#173D32] underline">
                  Syarat & Ketentuan
                </Link>{' '}
                serta{' '}
                <Link to="/cancellation-policy" target="_blank" className="text-[#173D32] underline">
                  Kebijakan Pembatalan
                </Link>{' '}
                BARUDAK TRIP.
              </span>
            </label>
          </section>
        </div>

        {/* Right Summary */}
        <aside className="lg:col-span-4">
          <div className="sticky top-24 bg-white rounded-xl border border-[#DDD8CB] p-6 space-y-5">
            <h2 className="text-lg font-semibold text-[#173D32]">Ringkasan Pembayaran</h2>
            <div className="text-sm space-y-2 border-b border-[#EAE5D9] pb-4">
              <p className="font-medium text-[#173D32]">{trip.title}</p>
              <p className="text-xs text-[#5B6B65]">
                {activeSchedule ? formatDateID(activeSchedule.departureDate) : '-'} · {participants.length} peserta
              </p>
            </div>

            <div>
              <label htmlFor="promo-input" className="block text-xs font-medium text-[#5B6B65] mb-1">
                Kode promo / referral
              </label>
              <div className="flex gap-2">
                <input
                  id="promo-input"
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                  placeholder="SUMMIT10"
                  className="flex-1 px-3 py-2 rounded-lg border border-[#DDD8CB] text-sm font-mono"
                />
                <button
                  type="button"
                  onClick={handleValidatePromo}
                  className="px-3.5 py-2 rounded-lg border border-[#173D32] text-xs font-medium text-[#173D32] hover:bg-[#173D32] hover:text-white transition-colors"
                >
                  Pakai
                </button>
              </div>
              {promoFeedback && (
                <p className={`text-xs mt-1.5 ${promoFeedback.valid ? 'text-[#173D32]' : 'text-red-700'}`}>
                  {promoFeedback.message}
                </p>
              )}
            </div>

            <div className="space-y-2 text-sm border-t border-[#EAE5D9] pt-4">
              <div className="flex justify-between">
                <span className="text-[#5B6B65]">Subtotal ({participants.length} pax)</span>
                <span className="font-mono tabular-nums text-[#173D32]">{formatIDR(baseBreakdown.subtotal)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-[#173D32]">
                  <span>Potongan</span>
                  <span className="font-mono tabular-nums">- {formatIDR(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between font-semibold text-base pt-3 border-t border-[#EAE5D9]">
                <span className="text-[#173D32]">Total</span>
                <span className="font-mono tabular-nums text-[#173D32]">{formatIDR(grandTotal)}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || availableSeats <= 0}
              className="w-full py-3 px-5 rounded-lg bg-[#173D32] text-[#F4F1E9] text-sm font-semibold hover:bg-[#102B23] transition-colors disabled:opacity-50"
            >
              {submitting ? 'Memproses Reservasi...' : 'Buat Reservasi & Lanjut Checkout'}
            </button>
            <p className="text-xs text-[#5B6B65] text-center">
              Total akhir dihitung dan dikunci di server saat reservasi dibuat.
            </p>
          </div>
        </aside>
      </form>
    </div>
  );
}
