import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import type {
  Booking,
  ETicket,
  ReferralCode,
  RefundRequest,
  Trip,
  TripSchedule,
  UserProfile,
} from '../../types';
import { useAuth } from '../../context/AuthContext';
import { apiFetch } from '../../utils/api';
import { formatDateID, formatIDR, getBookingStatusLabel } from '../../utils/bookingLogic';
import { QrCodeCard } from '../../components/ui/QrCodeCard';

interface CustomerDashboardPayload {
  profile: UserProfile;
  bookings: Booking[];
  tickets: ETicket[];
  refunds: RefundRequest[];
  notifications: { id: string; title: string; message: string; createdAt: string }[];
  referral: ReferralCode | null;
  trips: Trip[];
  schedules: TripSchedule[];
}

type TabKey = 'bookings' | 'tickets' | 'notifications' | 'refunds' | 'profile';

export function CustomerDashboardPage() {
  const { user, logout, updateUserLocal } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState<CustomerDashboardPayload | null>(null);
  const [tab, setTab] = useState<TabKey>('bookings');
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  // Profile form state
  const [profileForm, setProfileForm] = useState({
    fullName: '',
    phone: '',
    city: '',
    emergencyContactName: '',
    emergencyContactPhone: '',
  });

  // Refund form state
  const [refundBookingId, setRefundBookingId] = useState('');
  const [refundReason, setRefundReason] = useState('');
  const [refundBank, setRefundBank] = useState('');

  const loadDashboard = async () => {
    try {
      const res = await apiFetch<CustomerDashboardPayload>('/api/customer/dashboard');
      setData(res);
      setProfileForm({
        fullName: res.profile.fullName,
        phone: res.profile.phone,
        city: res.profile.city || '',
        emergencyContactName: res.profile.emergencyContactName || '',
        emergencyContactPhone: res.profile.emergencyContactPhone || '',
      });
      if (res.bookings.length > 0 && !refundBookingId) {
        setRefundBookingId(res.bookings[0].id);
      }
    } catch {
      // handled below
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    void loadDashboard();
  }, [user, navigate]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch<{ profile: UserProfile }>('/api/customer/profile', {
      method: 'PUT',
      body: JSON.stringify(profileForm),
    });
    updateUserLocal(res.profile);
    setMessage('Profil berhasil diperbarui.');
    void loadDashboard();
  };

  const handleRefundSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/customer/refunds', {
      method: 'POST',
      body: JSON.stringify({
        bookingId: refundBookingId,
        reason: refundReason,
        bankInfo: refundBank,
      }),
    });
    setRefundReason('');
    setRefundBank('');
    setMessage('Pengajuan refund berhasil dikirim dan menunggu verifikasi admin.');
    void loadDashboard();
  };

  if (loading) {
    return <div className="max-w-6xl mx-auto px-6 py-16 text-sm text-[#5B6B65]">Memuat dashboard pelanggan...</div>;
  }

  if (!data) return null;

  const tabs: { key: TabKey; label: string }[] = [
    { key: 'bookings', label: 'Riwayat Booking' },
    { key: 'tickets', label: 'E-Ticket & QR' },
    { key: 'notifications', label: 'Notifikasi' },
    { key: 'refunds', label: 'Refund & Batal' },
    { key: 'profile', label: 'Profil & Referral' },
  ];

  return (
    <div className="max-w-6xl mx-auto px-6 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#DDD8CB] pb-6">
        <div>
          <p className="text-xs text-[#5B6B65]">Dashboard Pelanggan</p>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#173D32] mt-1">
            Halo, {data.profile.fullName}
          </h1>
        </div>
        <button
          type="button"
          onClick={() => {
            logout();
            navigate('/');
          }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#DDD8CB] bg-white text-sm text-[#173D32] hover:bg-[#EAE5D9] self-start"
        >
          <LogOut className="w-4 h-4" aria-hidden="true" />
          Keluar
        </button>
      </div>

      {message && (
        <div className="p-3.5 rounded-lg bg-[#173D32]/10 border border-[#173D32]/20 text-sm text-[#173D32] flex justify-between">
          <span>{message}</span>
          <button type="button" onClick={() => setMessage('')} className="text-xs font-medium">Tutup</button>
        </div>
      )}

      {/* Segmented Tabs */}
      <div className="flex flex-wrap gap-1 p-1 bg-[#EAE5D9] rounded-lg w-fit">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`px-4 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              tab === t.key ? 'bg-white text-[#173D32] shadow-sm' : 'text-[#5B6B65] hover:text-[#173D32]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'bookings' && (
        <div className="space-y-4">
          {data.bookings.length === 0 ? (
            <div className="bg-white rounded-xl border border-[#DDD8CB] p-12 text-center space-y-3">
              <p className="text-base font-semibold text-[#173D32]">Belum ada riwayat booking</p>
              <p className="text-sm text-[#5B6B65]">Jelajahi jadwal pendakian terbaru dan pesan kursi Anda.</p>
              <Link to="/trips" className="inline-block px-5 py-2.5 rounded-lg bg-[#173D32] text-white text-sm font-medium">
                Explore Trips
              </Link>
            </div>
          ) : (
            data.bookings.map((b) => {
              const trip = data.trips.find((t) => t.id === b.tripId);
              const sch = data.schedules.find((s) => s.id === b.scheduleId);
              return (
                <div key={b.id} className="bg-white rounded-xl border border-[#DDD8CB] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <p className="font-mono text-xs text-[#5B6B65] tabular-nums">
                      {b.bookingCode} · {getBookingStatusLabel(b.status)}
                    </p>
                    <h2 className="text-base font-semibold text-[#173D32]">{trip?.title || b.tripId}</h2>
                    <p className="text-xs text-[#5B6B65]">
                      {sch ? formatDateID(sch.departureDate) : '-'} · {b.participantCount} peserta
                    </p>
                  </div>
                  <div className="sm:text-right space-y-2">
                    <p className="font-mono text-base font-semibold text-[#173D32] tabular-nums">
                      {formatIDR(b.totalAmount)}
                    </p>
                    <Link
                      to={b.status === 'pending_payment' ? `/checkout/${b.bookingCode}` : `/payment-status/${b.bookingCode}`}
                      className="inline-block text-xs font-medium text-[#173D32] underline"
                    >
                      {b.status === 'pending_payment' ? 'Lanjutkan Checkout' : 'Lihat Detail & Tiket'}
                    </Link>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {tab === 'tickets' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {data.tickets.length === 0 ? (
            <div className="md:col-span-2 bg-white rounded-xl border border-[#DDD8CB] p-10 text-center text-sm text-[#5B6B65]">
              E-Ticket QR Code akan tampil di sini setelah pembayaran terverifikasi.
            </div>
          ) : (
            data.tickets.map((t) => (
              <div key={t.id} className="bg-white rounded-xl border border-[#DDD8CB] p-6 flex flex-col items-center text-center space-y-4">
                <div>
                  <p className="text-xs text-[#5B6B65]">{formatDateID(t.departureDate)} · {t.meetingPoint}</p>
                  <h3 className="text-base font-semibold text-[#173D32] mt-1">{t.tripTitle}</h3>
                  <p className="text-xs text-[#253B35] mt-1">{t.customerName} · {t.participantCount} peserta</p>
                </div>
                <QrCodeCard payload={t.qrPayload} ticketCode={t.ticketCode} size={160} />
                <p className="text-xs text-[#5B6B65]">
                  {t.checkedInAt ? `Sudah Check-in (${t.checkedInAt})` : 'Belum digunakan untuk check-in'}
                </p>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'notifications' && (
        <div className="bg-white rounded-xl border border-[#DDD8CB] divide-y divide-[#EAE5D9]">
          {data.notifications.length === 0 ? (
            <p className="p-8 text-sm text-[#5B6B65] text-center">Belum ada notifikasi terbaru.</p>
          ) : (
            data.notifications.map((n) => (
              <div key={n.id} className="p-5">
                <p className="text-sm font-semibold text-[#173D32]">{n.title}</p>
                <p className="text-xs text-[#5B6B65] mt-1">{n.message}</p>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'refunds' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <form onSubmit={handleRefundSubmit} className="bg-white rounded-xl border border-[#DDD8CB] p-6 space-y-4">
            <h2 className="text-base font-semibold text-[#173D32]">Ajukan Pembatalan / Refund</h2>
            <div>
              <label className="block text-xs text-[#5B6B65] mb-1">Pilih booking</label>
              <select value={refundBookingId} onChange={(e) => setRefundBookingId(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#DDD8CB] text-sm">
                {data.bookings.map((b) => (
                  <option key={b.id} value={b.id}>{b.bookingCode} — {formatIDR(b.totalAmount)}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#5B6B65] mb-1">Alasan pembatalan</label>
              <textarea required rows={3} value={refundReason} onChange={(e) => setRefundReason(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#DDD8CB] text-sm" />
            </div>
            <div>
              <label className="block text-xs text-[#5B6B65] mb-1">Bank & nomor rekening tujuan</label>
              <input required value={refundBank} onChange={(e) => setRefundBank(e.target.value)} placeholder="BCA 1234567890 a.n. Nama" className="w-full px-3 py-2 rounded-lg border border-[#DDD8CB] text-sm" />
            </div>
            <button type="submit" disabled={data.bookings.length === 0} className="w-full py-2.5 rounded-lg bg-[#173D32] text-white text-sm font-medium disabled:opacity-50">
              Kirim Pengajuan Refund
            </button>
          </form>

          <div className="bg-white rounded-xl border border-[#DDD8CB] p-6 space-y-4">
            <h2 className="text-base font-semibold text-[#173D32]">Status Pengajuan Refund</h2>
            {data.refunds.length === 0 ? (
              <p className="text-sm text-[#5B6B65]">Belum ada pengajuan refund.</p>
            ) : (
              <div className="divide-y divide-[#EAE5D9] text-sm">
                {data.refunds.map((r) => (
                  <div key={r.id} className="py-3">
                    <p className="font-mono text-xs text-[#5B6B65]">{r.bookingCode} · {r.status}</p>
                    <p className="text-[#173D32] mt-1">{r.reason}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'profile' && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          <form onSubmit={handleSaveProfile} className="md:col-span-7 bg-white rounded-xl border border-[#DDD8CB] p-6 space-y-4">
            <h2 className="text-base font-semibold text-[#173D32]">Profil & Kontak Darurat</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-[#5B6B65] mb-1">Nama lengkap</label>
                <input required value={profileForm.fullName} onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#DDD8CB] text-sm" />
              </div>
              <div>
                <label className="block text-xs text-[#5B6B65] mb-1">No. WhatsApp</label>
                <input value={profileForm.phone} onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#DDD8CB] text-sm" />
              </div>
              <div>
                <label className="block text-xs text-[#5B6B65] mb-1">Kota domisili</label>
                <input value={profileForm.city} onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#DDD8CB] text-sm" />
              </div>
              <div>
                <label className="block text-xs text-[#5B6B65] mb-1">Nama kontak darurat</label>
                <input value={profileForm.emergencyContactName} onChange={(e) => setProfileForm({ ...profileForm, emergencyContactName: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#DDD8CB] text-sm" />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs text-[#5B6B65] mb-1">Telepon kontak darurat</label>
                <input value={profileForm.emergencyContactPhone} onChange={(e) => setProfileForm({ ...profileForm, emergencyContactPhone: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#DDD8CB] text-sm" />
              </div>
            </div>
            <button type="submit" className="px-5 py-2.5 rounded-lg bg-[#173D32] text-white text-sm font-medium">
              Simpan Perubahan
            </button>
          </form>

          <div className="md:col-span-5 bg-white rounded-xl border border-[#DDD8CB] p-6 space-y-3 h-fit">
            <h2 className="text-base font-semibold text-[#173D32]">Program Referral</h2>
            <p className="text-xs text-[#5B6B65]">
              Bagikan kode referral Anda kepada teman untuk potongan 5% pada booking pertama mereka.
            </p>
            <div className="p-4 rounded-lg bg-[#F4F1E9] border border-[#DDD8CB] font-mono text-lg font-semibold text-[#173D32] text-center tracking-wider">
              {data.referral?.code || data.profile.referralCode}
            </div>
            <p className="text-xs text-[#5B6B65] text-center tabular-nums">
              Digunakan {data.referral?.usageCount || 0} kali
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
