import { useLayoutEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { SiteProvider } from './context/SiteContext';
import { PublicLayout } from './components/layout/PublicLayout';
import { HomePage } from './pages/public/HomePage';
import { ExploreTripsPage } from './pages/public/ExploreTripsPage';
import { DestinationDetailPage } from './pages/public/DestinationDetailPage';
import { TripDetailPage } from './pages/public/TripDetailPage';
import { BookingPage } from './pages/public/BookingPage';
import { CheckoutPage } from './pages/public/CheckoutPage';
import { PaymentStatusPage } from './pages/public/PaymentStatusPage';
import { BlogPage } from './pages/public/BlogPage';
import { BlogDetailPage } from './pages/public/BlogDetailPage';
import { AboutPage, ContactPage, FaqPage, LegalPage } from './pages/public/StaticPages';
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { CustomerDashboardPage } from './pages/customer/CustomerDashboardPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';

function ScrollToTop() {
  const { pathname, hash } = useLocation();

  useLayoutEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.slice(1));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname, hash]);

  return null;
}

function WithPublicLayout({ children }: { children: React.ReactNode }) {
  return <PublicLayout>{children}</PublicLayout>;
}

export default function App() {
  return (
    <AuthProvider>
      <SiteProvider>
        <BrowserRouter>
          <ScrollToTop />
          <Routes>
            <Route path="/" element={<WithPublicLayout><HomePage /></WithPublicLayout>} />
            <Route path="/trips" element={<WithPublicLayout><ExploreTripsPage /></WithPublicLayout>} />
            <Route path="/destinations/:slug" element={<WithPublicLayout><DestinationDetailPage /></WithPublicLayout>} />
            <Route path="/trips/:slug" element={<WithPublicLayout><TripDetailPage /></WithPublicLayout>} />
            <Route path="/book/:slug" element={<WithPublicLayout><BookingPage /></WithPublicLayout>} />
            <Route path="/checkout/:bookingCode" element={<WithPublicLayout><CheckoutPage /></WithPublicLayout>} />
            <Route path="/payment-status/:bookingCode" element={<WithPublicLayout><PaymentStatusPage /></WithPublicLayout>} />
            <Route path="/blog" element={<WithPublicLayout><BlogPage /></WithPublicLayout>} />
            <Route path="/blog/:slug" element={<WithPublicLayout><BlogDetailPage /></WithPublicLayout>} />
            <Route path="/about" element={<WithPublicLayout><AboutPage /></WithPublicLayout>} />
            <Route path="/contact" element={<WithPublicLayout><ContactPage /></WithPublicLayout>} />
            <Route path="/faq" element={<WithPublicLayout><FaqPage /></WithPublicLayout>} />
            <Route path="/terms" element={<WithPublicLayout><LegalPage type="terms" /></WithPublicLayout>} />
            <Route path="/privacy" element={<WithPublicLayout><LegalPage type="privacy" /></WithPublicLayout>} />
            <Route path="/cancellation-policy" element={<WithPublicLayout><LegalPage type="refund" /></WithPublicLayout>} />
            <Route path="/login" element={<WithPublicLayout><LoginPage /></WithPublicLayout>} />
            <Route path="/register" element={<WithPublicLayout><RegisterPage /></WithPublicLayout>} />
            <Route path="/dashboard" element={<WithPublicLayout><CustomerDashboardPage /></WithPublicLayout>} />
            <Route path="/admin" element={<AdminDashboardPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </SiteProvider>
    </AuthProvider>
  );
}
