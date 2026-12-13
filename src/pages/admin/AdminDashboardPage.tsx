import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  BookOpen,
  Calendar,
  CheckSquare,
  Compass,
  CreditCard,
  FileText,
  Globe,
  HelpCircle,
  Image,
  LayoutDashboard,
  LayoutTemplate,
  LogOut,
  Mail,
  MapPin,
  Menu,
  MessageSquare,
  QrCode,
  Receipt,
  RefreshCcw,
  Settings,
  Shield,
  Ticket,
  Users,
  X,
} from 'lucide-react';
import type {
  AuditLog,
  BlogPost,
  Booking,
  Destination,
  ETicket,
  EmergencyContact,
  FaqItem,
  GalleryAsset,
  HomepageSection,
  IntegrationStatus,
  NotificationLog,
  NotificationTemplate,
  OperationalChecklistItem,
  PaymentRecord,
  PromoCode,
  ReferralCode,
  RefundRequest,
  SiteSettings,
  Testimonial,
  Trip,
  TripSchedule,
  UserProfile,
} from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useSite } from '../../context/SiteContext';
import { apiFetch } from '../../utils/api';
import { formatDateID, formatIDR } from '../../utils/bookingLogic';
import { AdminOverviewSection } from './sections/AdminOverviewSection';
import { AdminBookingsSection } from './sections/AdminBookingsSection';
import { AdminTripsSection } from './sections/AdminTripsSection';
import { AdminSchedulesSection } from './sections/AdminSchedulesSection';
import { AdminCheckinSection } from './sections/AdminCheckinSection';
import { AdminCmsBuilderSection } from './sections/AdminCmsBuilderSection';
import { AdminNotificationsSection } from './sections/AdminNotificationsSection';

interface AdminPayload {
  metrics: {
    totalBookings: number;
    totalParticipants: number;
    totalRevenue: number;
    pendingPayments: number;
    confirmedBookings: number;
    upcomingDepartures: number;
    totalTrips: number;
    totalCustomers: number;
  };
  bookings: Booking[];
  trips: Trip[];
  destinations: Destination[];
  schedules: TripSchedule[];
  customers: UserProfile[];
  payments: PaymentRecord[];
  refunds: RefundRequest[];
  tickets: ETicket[];
  promoCodes: PromoCode[];
  referralCodes: ReferralCode[];
  blogPosts: BlogPost[];
  gallery: GalleryAsset[];
  testimonials: Testimonial[];
  faqs: FaqItem[];
  siteSettings: SiteSettings;
  homepageSections: HomepageSection[];
  notificationTemplates: NotificationTemplate[];
  notificationLogs: NotificationLog[];
  emergencyContacts: EmergencyContact[];
  operationalChecklists: OperationalChecklistItem[];
  auditLogs: AuditLog[];
  integrations: IntegrationStatus;
}

const SIDEBAR_GROUPS = [
  {
    title: 'Utama',
    items: [
      { key: 'overview', label: 'Overview', icon: LayoutDashboard },
      { key: 'bookings', label: 'Booking Management', icon: BookOpen },
      { key: 'trips', label: 'Trip Management', icon: Compass },
      { key: 'destinations', label: 'Destination Management', icon: MapPin },
      { key: 'schedules', label: 'Schedule Management', icon: Calendar },
      { key: 'participants', label: 'Participant Management', icon: Users },
      { key: 'customers', label: 'Customer Management', icon: Users },
    ],
  },
  {
    title: 'Keuangan & Tiket',
    items: [
      { key: 'payments', label: 'Payment Management', icon: CreditCard },
      { key: 'refunds', label: 'Refund Management', icon: RefreshCcw },
      { key: 'tickets', label: 'E-Ticket Management', icon: Ticket },
      { key: 'checkin', label: 'Check-in Management', icon: QrCode },
      { key: 'promos', label: 'Promo & Referral', icon: Receipt },
      { key: 'reports', label: 'Financial Reports', icon: BarChart3 },
      { key: 'analytics', label: 'Analytics', icon: Activity },
    ],
  },
  {
    title: 'Website & CMS',
    items: [
      { key: 'website', label: 'Website Management', icon: Globe },
      { key: 'builder', label: 'Homepage Builder', icon: LayoutTemplate },
      { key: 'blog', label: 'Blog Management', icon: FileText },
      { key: 'gallery', label: 'Gallery Management', icon: Image },
      { key: 'testimonials', label: 'Testimonial Management', icon: MessageSquare },
      { key: 'faqs', label: 'FAQ Management', icon: HelpCircle },
    ],
  },
  {
    title: 'Notifikasi & Sistem',
    items: [
      { key: 'notifications', label: 'Notification Center', icon: Mail },
      { key: 'whatsapp', label: 'WhatsApp Settings', icon: MessageSquare },
      { key: 'email', label: 'Email Settings', icon: Mail },
      { key: 'checklist', label: 'Safety Checklist', icon: CheckSquare },
      { key: 'staff', label: 'Admin & Staff', icon: Shield },
      { key: 'roles', label: 'Role & Permissions', icon: Shield },
      { key: 'settings', label: 'General & SEO Settings', icon: Settings },
      { key: 'audit', label: 'Audit Logs', icon: Activity },
    ],
  },
];

export function AdminDashboardPage() {
  const { user, isAdmin, adminClaim, adminLogin, logout } = useAuth();
  const { site, refreshSite } = useSite();
  const [activeKey, setActiveKey] = useState('overview');
  const [data, setData] = useState<AdminPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const mainScrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (mainScrollRef.current) {
      mainScrollRef.current.scrollTo({ top: 0 });
    } else {
      window.scrollTo({ top: 0 });
    }
  }, [activeKey]);

  // Admin auth gate state
  const [email, setEmail] = useState('admin@barudaktrip.id');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  // Promo create state
  const [promoCode, setPromoCode] = useState('');
  const [promoValue, setPromoValue] = useState('10');

  const fetchOverview = async () => {
    setLoading(true);
    try {
      const res = await apiFetch<AdminPayload>('/api/admin/overview');
      setData(res);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAdmin) {
      void fetchOverview();
    }
  }, [isAdmin]);

  const needsInitialClaim =
    site && !site.integrations.adminClaimed && !site.integrations.adminPasscodeFromEnv;

  const handleAdminAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    try {
      if (needsInitialClaim) {
        await adminClaim(email, password);
        await refreshSite();
      } else {
        await adminLogin(email, password);
      }
      setPassword('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Autentikasi admin gagal.');
    } finally {
      setAuthLoading(false);
    }
  };

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#F4F1E9] flex items-center justify-center px-6 py-16">
        <div className="w-full max-w-md bg-white rounded-xl border border-[#DDD8CB] p-8 space-y-6">
          <div>
            <Link to="/" className="font-display text-sm font-bold text-[#173D32] tracking-tight">
              BARUDAK TRIP
            </Link>
            <h1 className="text-2xl font-bold text-[#173D32] mt-3">
              {needsInitialClaim ? 'Setup Awal Password Admin' : 'Login Portal Admin'}
            </h1>
            <p className="text-sm text-[#5B6B65] mt-1.5 leading-relaxed">
              {needsInitialClaim
                ? 'Tentukan email dan password administrator pertama Anda. Setelah disimpan, endpoint setup awal akan terkunci otomatis.'
                : 'Masukkan kredensial operator atau administrator BARUDAK TRIP.'}
            </p>
          </div>

          {authError && (
            <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
              {authError}
            </div>
          )}

          <form onSubmit={handleAdminAuth} className="space-y-4">
            <div>
              <label htmlFor="admin-email" className="block text-xs font-medium text-[#5B6B65] mb-1">
                Email administrator
              </label>
              <input
                id="admin-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD8CB] text-sm"
              />
            </div>
            <div>
              <label htmlFor="admin-password" className="block text-xs font-medium text-[#5B6B65] mb-1">
                {needsInitialClaim ? 'Buat password admin (min. 8 karakter)' : 'Password / Passcode admin'}
              </label>
              <input
                id="admin-password"
                type="password"
                required
                minLength={needsInitialClaim ? 8 : 1}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD8CB] text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-2.5 rounded-lg bg-[#173D32] text-white text-sm font-semibold hover:bg-[#102B23] disabled:opacity-50"
            >
              {authLoading
                ? 'Memverifikasi...'
                : needsInitialClaim
                ? 'Simpan & Masuk Admin'
                : 'Masuk Dashboard Admin'}
            </button>
          </form>

          <Link to="/" className="block text-center text-xs text-[#5B6B65] hover:text-[#173D32]">
            ← Kembali ke website publik
          </Link>
        </div>
      </div>
    );
  }

  const allParticipants = data?.bookings.flatMap((b) =>
    b.participants.map((p) => ({ ...p, bookingCode: b.bookingCode, status: b.status }))
  ) || [];

  const handleRefundDecision = async (id: string, status: 'approved' | 'rejected' | 'processed') => {
    await apiFetch(`/api/admin/refunds/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ status, adminNote: `Keputusan admin: ${status}` }),
    });
    await fetchOverview();
  };

  const handleToggleChecklist = async (item: OperationalChecklistItem) => {
    await apiFetch(`/api/admin/checklist/${item.id}`, {
      method: 'PUT',
      body: JSON.stringify({ completed: !item.completed }),
    });
    await fetchOverview();
  };

  const handleCreatePromo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promoCode.trim()) return;
    await apiFetch('/api/admin/promos', {
      method: 'POST',
      body: JSON.stringify({
        code: promoCode.trim(),
        description: `Diskon promo ${promoValue}%`,
        discountType: 'percent',
        discountValue: Number(promoValue),
        minParticipants: 1,
        quota: 100,
      }),
    });
    setPromoCode('');
    await fetchOverview();
  };

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden flex bg-[#F4F1E9] text-[#162420]">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Tutup sidebar"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/45 lg:hidden"
        />
      )}

      {/* Sidebar (fixed independently scrollable on desktop, slide-in drawer on mobile) */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 shrink-0 bg-[#173D32] text-[#F4F1E9] flex flex-col transition-transform lg:translate-x-0 lg:static lg:h-full ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-white/10">
          <Link to="/" className="font-display font-bold tracking-tight text-white">
            BARUDAK TRIP
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Tutup sidebar"
            className="lg:hidden p-1 text-white/80"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto no-scrollbar px-3 py-4 space-y-5" aria-label="Menu admin">
          {SIDEBAR_GROUPS.map((group) => (
            <div key={group.title}>
              <p className="px-3 mb-2 text-[11px] font-medium text-[#D5A65A]/90 tracking-wide">
                {group.title}
              </p>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = activeKey === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => {
                        setActiveKey(item.key);
                        setSidebarOpen(false);
                      }}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-left transition-colors ${
                        active
                          ? 'bg-[#D5A65A] text-[#173D32]'
                          : 'text-[#F4F1E9]/80 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="p-4 border-t border-white/10 text-xs space-y-2">
          <p className="truncate text-white/80">{user?.email}</p>
          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-2 text-[#D5A65A] hover:underline"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            Keluar Admin
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 lg:h-full lg:overflow-hidden">
        <header className="h-16 shrink-0 bg-white border-b border-[#DDD8CB] px-6 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Buka sidebar"
              className="lg:hidden p-2 rounded-lg hover:bg-[#EAE5D9] text-[#173D32]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-sm font-medium text-[#5B6B65]">
              Admin Panel / <strong className="text-[#173D32]">{activeKey}</strong>
            </span>
          </div>
          <Link to="/" className="text-xs font-medium text-[#173D32] hover:underline whitespace-nowrap">
            Lihat Website Publik →
          </Link>
        </header>

        <div ref={mainScrollRef} className="flex-1 lg:overflow-y-auto">
        <main className="p-6 sm:p-8 max-w-6xl w-full mx-auto">
          {loading && !data ? (
            <div className="text-sm text-[#5B6B65]">Memuat data admin...</div>
          ) : !data ? null : (
            <>
              {activeKey === 'overview' && (
                <AdminOverviewSection
                  metrics={data.metrics}
                  bookings={data.bookings}
                  trips={data.trips}
                  schedules={data.schedules}
                  auditLogs={data.auditLogs}
                  integrations={data.integrations}
                />
              )}

              {activeKey === 'bookings' && (
                <AdminBookingsSection bookings={data.bookings} trips={data.trips} onRefresh={fetchOverview} />
              )}

              {activeKey === 'trips' && (
                <AdminTripsSection trips={data.trips} destinations={data.destinations} onRefresh={fetchOverview} />
              )}

              {activeKey === 'schedules' && (
                <AdminSchedulesSection schedules={data.schedules} trips={data.trips} onRefresh={fetchOverview} />
              )}

              {activeKey === 'checkin' && (
                <AdminCheckinSection tickets={data.tickets} onRefresh={fetchOverview} />
              )}

              {activeKey === 'builder' && (
                <AdminCmsBuilderSection
                  sections={data.homepageSections}
                  settings={data.siteSettings}
                  mode="builder"
                  onRefresh={fetchOverview}
                />
              )}

              {['website', 'settings'].includes(activeKey) && (
                <AdminCmsBuilderSection
                  sections={data.homepageSections}
                  settings={data.siteSettings}
                  mode="settings"
                  onRefresh={fetchOverview}
                />
              )}

              {['notifications', 'whatsapp', 'email'].includes(activeKey) && (
                <AdminNotificationsSection
                  templates={data.notificationTemplates}
                  logs={data.notificationLogs}
                  integrations={data.integrations}
                  onRefresh={fetchOverview}
                />
              )}

              {activeKey === 'destinations' && (
                <div className="space-y-4">
                  <h2 className="text-2xl font-bold text-[#173D32]">Destination Management</h2>
                  <div className="bg-white rounded-xl border border-[#DDD8CB] overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-[#DDD8CB] text-xs text-[#5B6B65]">
                          <th className="py-3 px-4">Gunung</th>
                          <th className="py-3 px-4">Provinsi</th>
                          <th className="py-3 px-4 text-right">Elevasi</th>
                          <th className="py-3 px-4">Musim Terbaik</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EAE5D9]">
                        {data.destinations.map((d) => (
                          <tr key={d.id}>
                            <td className="py-3 px-4 font-medium text-[#173D32]">{d.name}</td>
                            <td className="py-3 px-4">{d.province}</td>
                            <td className="py-3 px-4 text-right font-mono tabular-nums">{d.elevationMeters} mdpl</td>
                            <td className="py-3 px-4 text-xs text-[#5B6B65]">{d.bestSeason}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {activeKey === 'participants' && (
                <div className="space-y-4">
                  <h2 className="text-2xl font-bold text-[#173D32]">Participant Management</h2>
                  <div className="bg-white rounded-xl border border-[#DDD8CB] overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-[#DDD8CB] text-xs text-[#5B6B65]">
                          <th className="py-3 px-4">Booking</th>
                          <th className="py-3 px-4">Nama Peserta</th>
                          <th className="py-3 px-4">No. HP</th>
                          <th className="py-3 px-4">Kontak Darurat</th>
                          <th className="py-3 px-4">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EAE5D9]">
                        {allParticipants.length === 0 ? (
                          <tr><td colSpan={5} className="py-8 text-center text-[#5B6B65]">Belum ada peserta terdaftar.</td></tr>
                        ) : (
                          allParticipants.map((p) => (
                            <tr key={p.id}>
                              <td className="py-3 px-4 font-mono text-xs">{p.bookingCode}</td>
                              <td className="py-3 px-4 font-medium text-[#173D32]">{p.fullName}</td>
                              <td className="py-3 px-4 font-mono text-xs">{p.phone}</td>
                              <td className="py-3 px-4 text-xs">{p.emergencyName} ({p.emergencyPhone})</td>
                              <td className="py-3 px-4 text-xs">{p.status}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {activeKey === 'customers' && (
                <div className="space-y-4">
                  <h2 className="text-2xl font-bold text-[#173D32]">Customer Management</h2>
                  <div className="bg-white rounded-xl border border-[#DDD8CB] overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-[#DDD8CB] text-xs text-[#5B6B65]">
                          <th className="py-3 px-4">Nama</th>
                          <th className="py-3 px-4">Email</th>
                          <th className="py-3 px-4">Telepon</th>
                          <th className="py-3 px-4">Kode Referral</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EAE5D9]">
                        {data.customers.length === 0 ? (
                          <tr><td colSpan={4} className="py-8 text-center text-[#5B6B65]">Belum ada akun pelanggan terdaftar.</td></tr>
                        ) : (
                          data.customers.map((c) => (
                            <tr key={c.id}>
                              <td className="py-3 px-4 font-medium text-[#173D32]">{c.fullName}</td>
                              <td className="py-3 px-4 text-xs">{c.email}</td>
                              <td className="py-3 px-4 font-mono text-xs">{c.phone}</td>
                              <td className="py-3 px-4 font-mono text-xs">{c.referralCode}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {activeKey === 'payments' && (
                <div className="space-y-4">
                  <h2 className="text-2xl font-bold text-[#173D32]">Payment Management (Midtrans)</h2>
                  <div className="bg-white rounded-xl border border-[#DDD8CB] overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-[#DDD8CB] text-xs text-[#5B6B65]">
                          <th className="py-3 px-4">Order ID</th>
                          <th className="py-3 px-4 text-right">Nominal</th>
                          <th className="py-3 px-4">Status</th>
                          <th className="py-3 px-4">Keterangan Integrasi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EAE5D9]">
                        {data.payments.length === 0 ? (
                          <tr><td colSpan={4} className="py-8 text-center text-[#5B6B65]">Belum ada catatan transaksi pembayaran.</td></tr>
                        ) : (
                          data.payments.map((p) => (
                            <tr key={p.id}>
                              <td className="py-3 px-4 font-mono text-xs">{p.orderId}</td>
                              <td className="py-3 px-4 text-right font-mono tabular-nums">{formatIDR(p.grossAmount)}</td>
                              <td className="py-3 px-4 text-xs">{p.status}</td>
                              <td className="py-3 px-4 text-xs text-[#5B6B65]">{p.rawStatusNote}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {activeKey === 'refunds' && (
                <div className="space-y-4">
                  <h2 className="text-2xl font-bold text-[#173D32]">Refund Management</h2>
                  <div className="bg-white rounded-xl border border-[#DDD8CB] overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-[#DDD8CB] text-xs text-[#5B6B65]">
                          <th className="py-3 px-4">Booking</th>
                          <th className="py-3 px-4">Alasan</th>
                          <th className="py-3 px-4">Rekening</th>
                          <th className="py-3 px-4">Status</th>
                          <th className="py-3 px-4 text-right">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EAE5D9]">
                        {data.refunds.length === 0 ? (
                          <tr><td colSpan={5} className="py-8 text-center text-[#5B6B65]">Belum ada pengajuan refund.</td></tr>
                        ) : (
                          data.refunds.map((r) => (
                            <tr key={r.id}>
                              <td className="py-3 px-4 font-mono text-xs">{r.bookingCode}</td>
                              <td className="py-3 px-4 text-xs">{r.reason}</td>
                              <td className="py-3 px-4 text-xs font-mono">{r.bankInfo}</td>
                              <td className="py-3 px-4 text-xs">{r.status}</td>
                              <td className="py-3 px-4 text-right space-x-2">
                                {r.status === 'pending' && (
                                  <>
                                    <button type="button" onClick={() => handleRefundDecision(r.id, 'approved')} className="text-xs text-[#173D32] underline">Setujui</button>
                                    <button type="button" onClick={() => handleRefundDecision(r.id, 'rejected')} className="text-xs text-red-700 underline">Tolak</button>
                                  </>
                                )}
                                {r.status === 'approved' && (
                                  <button type="button" onClick={() => handleRefundDecision(r.id, 'processed')} className="text-xs text-[#173D32] underline">Tandai Diproses</button>
                                )}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {activeKey === 'tickets' && (
                <div className="space-y-4">
                  <h2 className="text-2xl font-bold text-[#173D32]">E-Ticket Management</h2>
                  <div className="bg-white rounded-xl border border-[#DDD8CB] overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-[#DDD8CB] text-xs text-[#5B6B65]">
                          <th className="py-3 px-4">Kode Tiket</th>
                          <th className="py-3 px-4">Pemesan</th>
                          <th className="py-3 px-4">Trip</th>
                          <th className="py-3 px-4">Diterbitkan</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EAE5D9]">
                        {data.tickets.length === 0 ? (
                          <tr><td colSpan={4} className="py-8 text-center text-[#5B6B65]">Belum ada e-ticket diterbitkan.</td></tr>
                        ) : (
                          data.tickets.map((t) => (
                            <tr key={t.id}>
                              <td className="py-3 px-4 font-mono text-xs text-[#173D32]">{t.ticketCode}</td>
                              <td className="py-3 px-4">{t.customerName}</td>
                              <td className="py-3 px-4 text-xs text-[#5B6B65]">{t.tripTitle}</td>
                              <td className="py-3 px-4 text-xs tabular-nums">{formatDateID(t.issuedAt)}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {activeKey === 'promos' && (
                <div className="space-y-6">
                  <h2 className="text-2xl font-bold text-[#173D32]">Promo Code & Referral</h2>
                  <form onSubmit={handleCreatePromo} className="bg-white rounded-xl border border-[#DDD8CB] p-5 flex flex-wrap gap-3 items-end">
                    <div>
                      <label className="block text-xs text-[#5B6B65] mb-1">Kode promo baru</label>
                      <input required value={promoCode} onChange={(e) => setPromoCode(e.target.value.toUpperCase())} placeholder="MERBABU15" className="px-3 py-2 rounded-lg border border-[#DDD8CB] text-sm font-mono" />
                    </div>
                    <div>
                      <label className="block text-xs text-[#5B6B65] mb-1">Diskon (%)</label>
                      <input type="number" min={1} max={80} value={promoValue} onChange={(e) => setPromoValue(e.target.value)} className="w-24 px-3 py-2 rounded-lg border border-[#DDD8CB] text-sm font-mono" />
                    </div>
                    <button type="submit" className="px-4 py-2 rounded-lg bg-[#173D32] text-white text-sm font-medium">+ Tambah Promo</button>
                  </form>
                  <div className="bg-white rounded-xl border border-[#DDD8CB] overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-[#DDD8CB] text-xs text-[#5B6B65]">
                          <th className="py-3 px-4">Kode</th>
                          <th className="py-3 px-4">Deskripsi</th>
                          <th className="py-3 px-4 text-right">Terpakai / Kuota</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EAE5D9]">
                        {data.promoCodes.map((p) => (
                          <tr key={p.id}>
                            <td className="py-3 px-4 font-mono text-xs font-semibold text-[#173D32]">{p.code}</td>
                            <td className="py-3 px-4 text-xs">{p.description}</td>
                            <td className="py-3 px-4 text-right font-mono tabular-nums">{p.usedCount} / {p.quota}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {['reports', 'analytics'].includes(activeKey) && (
                <div className="space-y-6">
                  <h2 className="text-2xl font-bold text-[#173D32]">Financial Reports & Analytics</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="bg-white rounded-xl border border-[#DDD8CB] p-5">
                      <p className="text-xs text-[#5B6B65]">Pendapatan Terverifikasi</p>
                      <p className="font-mono text-2xl font-semibold text-[#173D32] mt-2 tabular-nums">
                        {formatIDR(data.metrics.totalRevenue)}
                      </p>
                    </div>
                    <div className="bg-white rounded-xl border border-[#DDD8CB] p-5">
                      <p className="text-xs text-[#5B6B65]">Booking Terkonfirmasi</p>
                      <p className="font-mono text-2xl font-semibold text-[#173D32] mt-2 tabular-nums">
                        {data.metrics.confirmedBookings}
                      </p>
                    </div>
                    <div className="bg-white rounded-xl border border-[#DDD8CB] p-5">
                      <p className="text-xs text-[#5B6B65]">Total Jadwal Terbuka</p>
                      <p className="font-mono text-2xl font-semibold text-[#173D32] mt-2 tabular-nums">
                        {data.metrics.upcomingDepartures}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {activeKey === 'checklist' && (
                <div className="space-y-4 max-w-2xl">
                  <h2 className="text-2xl font-bold text-[#173D32]">Operational Safety Checklist</h2>
                  <div className="bg-white rounded-xl border border-[#DDD8CB] divide-y divide-[#EAE5D9]">
                    {data.operationalChecklists.map((item) => (
                      <label key={item.id} className="p-4 flex items-center gap-3 cursor-pointer hover:bg-[#F4F1E9]/40">
                        <input
                          type="checkbox"
                          checked={item.completed}
                          onChange={() => handleToggleChecklist(item)}
                          className="rounded border-[#DDD8CB]"
                        />
                        <span className={`text-sm ${item.completed ? 'line-through text-[#5B6B65]' : 'text-[#173D32]'}`}>
                          {item.label}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {activeKey === 'blog' && (
                <div className="space-y-4">
                  <h2 className="text-2xl font-bold text-[#173D32]">Blog Management</h2>
                  <div className="bg-white rounded-xl border border-[#DDD8CB] divide-y divide-[#EAE5D9]">
                    {data.blogPosts.map((b) => (
                      <div key={b.id} className="p-5 flex justify-between gap-4">
                        <div>
                          <p className="font-semibold text-[#173D32]">{b.title}</p>
                          <p className="text-xs text-[#5B6B65] mt-1">{b.category} · {b.author} · {b.status}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeKey === 'gallery' && (
                <div className="space-y-4">
                  <h2 className="text-2xl font-bold text-[#173D32]">Gallery Management</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {data.gallery.map((g) => (
                      <div key={g.id} className="bg-white rounded-xl overflow-hidden border border-[#DDD8CB]">
                        <img src={g.imageUrl} alt={g.title} className="aspect-[4/3] w-full object-cover" />
                        <p className="p-3 text-sm font-medium text-[#173D32]">{g.title}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeKey === 'testimonials' && (
                <div className="space-y-4">
                  <h2 className="text-2xl font-bold text-[#173D32]">Testimonial Management</h2>
                  <div className="bg-white rounded-xl border border-[#DDD8CB] divide-y divide-[#EAE5D9]">
                    {data.testimonials.map((t) => (
                      <div key={t.id} className="p-5">
                        <p className="text-sm text-[#253B35]">“{t.quote}”</p>
                        <p className="text-xs text-[#5B6B65] mt-2">{t.name} · {t.tripName}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeKey === 'faqs' && (
                <div className="space-y-4">
                  <h2 className="text-2xl font-bold text-[#173D32]">FAQ Management</h2>
                  <div className="bg-white rounded-xl border border-[#DDD8CB] divide-y divide-[#EAE5D9]">
                    {data.faqs.map((f) => (
                      <div key={f.id} className="p-5">
                        <p className="font-semibold text-sm text-[#173D32]">{f.question}</p>
                        <p className="text-xs text-[#5B6B65] mt-1">{f.answer}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {['staff', 'roles'].includes(activeKey) && (
                <div className="space-y-4 max-w-2xl">
                  <h2 className="text-2xl font-bold text-[#173D32]">Admin, Staff & Role Permissions (RBAC)</h2>
                  <div className="bg-white rounded-xl border border-[#DDD8CB] p-6 space-y-3 text-sm">
                    <p><strong>super_admin:</strong> Akses penuh manajemen trip, keuangan, CMS, pengaturan keamanan, dan audit logs.</p>
                    <p><strong>admin:</strong> Mengelola booking, jadwal, refund, e-ticket, dan publikasi konten CMS.</p>
                    <p><strong>staff:</strong> Memverifikasi check-in QR peserta dan memperbarui checklist keselamatan lapangan.</p>
                    <p><strong>customer:</strong> Hanya dapat mengakses profil dan data booking milik sendiri (terisolasi via RLS).</p>
                  </div>
                </div>
              )}

              {activeKey === 'audit' && (
                <div className="space-y-4">
                  <h2 className="text-2xl font-bold text-[#173D32]">Audit Logs</h2>
                  <div className="bg-white rounded-xl border border-[#DDD8CB] overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-[#DDD8CB] text-[#5B6B65]">
                          <th className="py-3 px-4">Waktu</th>
                          <th className="py-3 px-4">Aktor</th>
                          <th className="py-3 px-4">Aksi</th>
                          <th className="py-3 px-4">Detail</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EAE5D9]">
                        {data.auditLogs.map((log) => (
                          <tr key={log.id}>
                            <td className="py-3 px-4 font-mono tabular-nums whitespace-nowrap">{formatDateID(log.createdAt)}</td>
                            <td className="py-3 px-4">{log.actorEmail} ({log.actorRole})</td>
                            <td className="py-3 px-4 font-mono text-[#173D32]">{log.action}</td>
                            <td className="py-3 px-4 text-[#5B6B65]">{log.details}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}
        </main>
        </div>
      </div>
    </div>
  );
}
