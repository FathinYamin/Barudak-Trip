import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { BookOpen, Compass, Home, Menu, User, X } from 'lucide-react';
import { useSite } from '../../context/SiteContext';
import { useAuth } from '../../context/AuthContext';

export function PublicLayout({ children }: { children: React.ReactNode }) {
  const { site } = useSite();
  const { user, isAdmin } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();

  const isHome = location.pathname === '/';
  const isDetailOrFlow =
    location.pathname.startsWith('/trips/') ||
    location.pathname.startsWith('/book/') ||
    location.pathname.startsWith('/checkout/');
  const settings = site?.settings;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileOpen]);

  const navItems = [
    { label: 'Explore Trips', to: '/trips' },
    { label: 'Journal', to: '/blog' },
    { label: 'Tentang Kami', to: '/about' },
    { label: 'FAQ', to: '/faq' },
    { label: 'Kontak', to: '/contact' },
  ];

  const primaryAction = isAdmin
    ? { label: 'Admin Panel', to: '/admin' }
    : user
    ? { label: 'Dashboard', to: '/dashboard' }
    : { label: 'Masuk', to: '/login' };

  const bottomTabs = [
    { label: 'Beranda', to: '/', icon: Home, match: (p: string) => p === '/' },
    { label: 'Trips', to: '/trips', icon: Compass, match: (p: string) => p.startsWith('/trips') || p.startsWith('/destinations') },
    { label: 'Journal', to: '/blog', icon: BookOpen, match: (p: string) => p.startsWith('/blog') },
    {
      label: isAdmin ? 'Admin' : user ? 'Akun' : 'Masuk',
      to: primaryAction.to,
      icon: User,
      match: (p: string) => p.startsWith('/login') || p.startsWith('/register') || p.startsWith('/dashboard') || p.startsWith('/admin'),
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F3EC] text-[#14231E]">
      {/* Non-sticky Announcement Bar */}
      {settings?.announcementActive && settings.announcementText && (
        <div className="bg-[#12332A] text-[#F6F3EC] text-[11px] sm:text-xs py-2 px-4 text-center border-b border-white/10">
          <p className="max-w-6xl mx-auto leading-snug">
            {settings.announcementText}
          </p>
        </div>
      )}

      {/* Clean 3-Zone Top Bar Contract (Desktop unchanged, compact h-14 on mobile) */}
      <header
        className={`sticky top-0 z-40 transition-all duration-200 ${
          scrolled || !isHome
            ? 'bg-[#F6F3EC]/95 backdrop-blur-md border-b border-[#DDD7C9] shadow-[0_1px_0_rgba(18,51,42,0.04)]'
            : 'bg-[#F6F3EC] border-b border-[#DDD7C9]/70'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 md:h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <Link
            to="/"
            className="font-display text-lg md:text-xl font-bold tracking-tight text-[#12332A] whitespace-nowrap shrink-0"
          >
            BARUDAK TRIP
          </Link>

          {/* Zone 2: 5 concise single-line text links (Desktop only) */}
          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-[#213B33]" aria-label="Navigasi utama">
            {navItems.map((item) => {
              const active = location.pathname.startsWith(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`relative py-1 whitespace-nowrap shrink-0 transition-colors hover:text-[#12332A] ${
                    active ? 'text-[#12332A] font-semibold' : ''
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute left-0 right-0 -bottom-0.5 h-0.5 bg-[#D1A054] rounded-full" />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Zone 3: Single primary action */}
          <div className="flex items-center gap-3 shrink-0">
            <Link
              to={primaryAction.to}
              className="hidden sm:inline-flex items-center justify-center px-5 py-2.5 rounded-full bg-[#12332A] text-[#F6F3EC] text-sm font-medium hover:bg-[#0C231D] transition-colors whitespace-nowrap shrink-0"
            >
              {primaryAction.label}
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Buka menu navigasi"
              aria-expanded={mobileOpen}
              className="md:hidden inline-flex items-center justify-center min-w-[44px] min-h-[44px] -mr-2 rounded-full text-[#12332A] hover:bg-[#ECE7DC] active:bg-[#DDD7C9] transition-colors"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Sheet Menu Drawer (Mobile only) */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex flex-col justify-end" role="dialog" aria-modal="true" aria-label="Menu navigasi">
          <button
            type="button"
            aria-label="Tutup menu"
            onClick={() => setMobileOpen(false)}
            className="absolute inset-0 bg-[#091813]/50 backdrop-blur-[2px]"
          />
          <nav className="relative bg-[#F6F3EC] rounded-t-3xl px-5 pt-3 pb-8 shadow-2xl border-t border-[#DDD7C9] max-h-[82vh] overflow-y-auto">
            <div className="w-10 h-1 bg-[#DDD7C9] rounded-full mx-auto mb-4" aria-hidden="true" />
            <div className="flex items-center justify-between mb-3 px-1">
              <p className="font-display text-lg font-semibold text-[#12332A]">Menu BARUDAK TRIP</p>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Tutup menu"
                className="min-w-[44px] min-h-[44px] -mr-2 inline-flex items-center justify-center rounded-full text-[#12332A] hover:bg-[#ECE7DC]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="divide-y divide-[#ECE7DC] border-y border-[#ECE7DC]">
              {navItems.map((item) => {
                const active = location.pathname.startsWith(item.to);
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center justify-between min-h-[52px] px-2 text-[15px] transition-colors ${
                      active ? 'text-[#12332A] font-semibold' : 'text-[#213B33] font-medium'
                    }`}
                  >
                    <span>{item.label}</span>
                    {active && <span className="text-xs text-[#BC8B3F] font-semibold">Aktif</span>}
                  </Link>
                );
              })}
            </div>

            <div className="pt-5 space-y-2.5">
              <Link
                to={primaryAction.to}
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-center w-full min-h-[48px] rounded-full bg-[#12332A] text-[#F6F3EC] text-sm font-semibold active:scale-[0.98] transition-transform"
              >
                {primaryAction.label}
              </Link>
              <div className="flex items-center justify-center gap-5 pt-2 text-xs text-[#556660]">
                <Link to="/terms" onClick={() => setMobileOpen(false)} className="py-1.5">Syarat</Link>
                <Link to="/privacy" onClick={() => setMobileOpen(false)} className="py-1.5">Privasi</Link>
                <Link to="/cancellation-policy" onClick={() => setMobileOpen(false)} className="py-1.5">Refund</Link>
                <Link to="/admin" onClick={() => setMobileOpen(false)} className="py-1.5 font-medium text-[#12332A]">Admin</Link>
              </div>
            </div>
          </nav>
        </div>
      )}

      <main className="flex-1">{children}</main>

      {/* Quiet Editorial Footer (extra bottom padding on mobile for fixed bottom nav/booking bar) */}
      <footer className={`bg-[#12332A] text-[#F6F3EC] ${isDetailOrFlow ? 'pb-24 md:pb-0' : 'pb-20 md:pb-0'}`}>
        <div className="max-w-7xl mx-auto px-5 sm:px-6 pt-14 md:pt-16 pb-10 md:pb-12">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-10 pb-10 md:pb-12 border-b border-white/15">
            <div className="md:col-span-6 space-y-3 md:space-y-4">
              <p className="font-display text-2xl font-bold tracking-tight text-white">BARUDAK TRIP</p>
              <p className="text-sm text-[#D1A054] font-medium">
                {settings?.tagline || 'Find Your Way. Reach Your Peak.'}
              </p>
              <p className="text-sm text-[#F6F3EC]/75 max-w-md leading-relaxed">
                Platform open trip pendakian gunung yang dikelola langsung bersama pemandu lokal berlisensi dengan standar keselamatan dan manajemen kuota transparan.
              </p>
            </div>

            <div className="grid grid-cols-2 md:contents gap-8">
              <div className="md:col-span-3">
                <h4 className="text-xs font-semibold tracking-wider text-white/90 uppercase mb-3 md:mb-4">Navigasi</h4>
                <ul className="space-y-2 md:space-y-2.5 text-sm text-[#F6F3EC]/75">
                  <li><Link to="/trips" className="hover:text-[#D1A054] transition-colors inline-block py-0.5">Explore Trips</Link></li>
                  <li><Link to="/blog" className="hover:text-[#D1A054] transition-colors inline-block py-0.5">Jurnal & Panduan</Link></li>
                  <li><Link to="/about" className="hover:text-[#D1A054] transition-colors inline-block py-0.5">Tentang Kami</Link></li>
                  <li><Link to="/faq" className="hover:text-[#D1A054] transition-colors inline-block py-0.5">FAQ</Link></li>
                  <li><Link to="/contact" className="hover:text-[#D1A054] transition-colors inline-block py-0.5">Hubungi Kami</Link></li>
                </ul>
              </div>

              <div className="md:col-span-3">
                <h4 className="text-xs font-semibold tracking-wider text-white/90 uppercase mb-3 md:mb-4">Informasi & Legal</h4>
                <ul className="space-y-2 md:space-y-2.5 text-sm text-[#F6F3EC]/75">
                  <li><Link to="/terms" className="hover:text-[#D1A054] transition-colors inline-block py-0.5">Syarat & Ketentuan</Link></li>
                  <li><Link to="/privacy" className="hover:text-[#D1A054] transition-colors inline-block py-0.5">Kebijakan Privasi</Link></li>
                  <li><Link to="/cancellation-policy" className="hover:text-[#D1A054] transition-colors inline-block py-0.5">Kebijakan Refund</Link></li>
                  <li><Link to="/admin" className="hover:text-[#D1A054] transition-colors inline-block py-0.5">Portal Admin</Link></li>
                </ul>
              </div>
            </div>
          </div>

          <div className="pt-6 md:pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 md:gap-3 text-xs text-[#F6F3EC]/65">
            <p>© {new Date().getFullYear()} BARUDAK TRIP. Seluruh hak cipta dilindungi.</p>
            <p className="tabular-nums">
              {settings?.contactEmail || 'halo@barudaktrip.id'} · {settings?.contactPhone || '+62 812-2000-8840'}
            </p>
          </div>
        </div>
      </footer>

      {/* Mobile-Only Fixed Bottom Tab Navigation Bar */}
      {!isDetailOrFlow && (
        <nav
          aria-label="Navigasi bawah seluler"
          className="md:hidden fixed bottom-0 inset-x-0 z-40 h-[62px] bg-[#F6F3EC]/95 backdrop-blur-md border-t border-[#DDD7C9] grid grid-cols-4 items-center px-1"
        >
          {bottomTabs.map((tab) => {
            const Icon = tab.icon;
            const active = tab.match(location.pathname);
            return (
              <Link
                key={tab.label}
                to={tab.to}
                className={`flex flex-col items-center justify-center min-h-[48px] rounded-xl transition-colors ${
                  active ? 'text-[#12332A]' : 'text-[#556660] active:text-[#12332A]'
                }`}
              >
                <Icon className="w-5 h-5" strokeWidth={active ? 2.4 : 1.8} aria-hidden="true" />
                <span className={`text-[10px] mt-1 tracking-tight ${active ? 'font-bold' : 'font-medium'}`}>
                  {tab.label}
                </span>
              </Link>
            );
          })}
        </nav>
      )}
    </div>
  );
}
