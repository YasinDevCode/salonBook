import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider } from './context/AuthContext';
import { PublicLayout } from './components/PublicLayout';
import { DashboardLayout } from './components/DashboardLayout';
import {
  DashboardIndexRedirect,
  RequireAuthRoute,
  RequireRoleRoute,
} from './components/RouteGuards';
import { HomePage } from './pages/HomePage';
import { BrowseServicesPage } from './pages/BrowseServicesPage';
import { ServiceDetailsPage } from './pages/ServiceDetailsPage';
import { SignInPage } from './pages/SignInPage';
import { SignUpPage } from './pages/SignUpPage';
import { StripeCheckoutPage } from './pages/StripeCheckoutPage';
import { PaymentSuccessPage } from './pages/PaymentSuccessPage';
import { PaymentCancelPage } from './pages/PaymentCancelPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { CustomerOverviewPage } from './pages/dashboard/CustomerOverviewPage';
import { CustomerAppointmentsPage } from './pages/dashboard/CustomerAppointmentsPage';
import { AdminOverviewPage } from './pages/dashboard/AdminOverviewPage';
import { AdminServicesPage } from './pages/dashboard/AdminServicesPage';
import { AdminServiceFormPage } from './pages/dashboard/AdminServiceFormPage';
import { AdminAppointmentsPage } from './pages/dashboard/AdminAppointmentsPage';
import { AdminUsersPage } from './pages/dashboard/AdminUsersPage';
import { AdminTransactionsPage } from './pages/dashboard/AdminTransactionsPage';
import { ProfilePage } from './pages/dashboard/ProfilePage';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <ScrollToTop />
          <Routes>
            {/* Public & Storefront Shell */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/services" element={<BrowseServicesPage />} />
              <Route path="/sign-in" element={<SignInPage />} />
              <Route path="/sign-up" element={<SignUpPage />} />

              {/* Protected Storefront & Payment Return Routes */}
              <Route element={<RequireAuthRoute />}>
                <Route path="/services/:id" element={<ServiceDetailsPage />} />
                <Route path="/payment/success" element={<PaymentSuccessPage />} />
                <Route path="/payment/cancel" element={<PaymentCancelPage />} />
              </Route>

              <Route path="*" element={<NotFoundPage />} />
            </Route>

            {/* Hosted Test-Mode Stripe Checkout (standalone clean page, customer only) */}
            <Route element={<RequireRoleRoute role="customer" />}>
              <Route path="/checkout/:sessionId" element={<StripeCheckoutPage />} />
            </Route>

            {/* Generic /dashboard redirect based on authenticated role */}
            <Route path="/dashboard" element={<DashboardIndexRedirect />} />

            {/* Customer Dashboard (strictly customer role) */}
            <Route element={<RequireRoleRoute role="customer" />}>
              <Route path="/dashboard/customer" element={<DashboardLayout />}>
                <Route index element={<CustomerOverviewPage />} />
                <Route path="appointments" element={<CustomerAppointmentsPage />} />
                <Route path="profile" element={<ProfilePage />} />
                <Route path="*" element={<Navigate to="/dashboard/customer" replace />} />
              </Route>
            </Route>

            {/* Admin Dashboard (strictly admin role) */}
            <Route element={<RequireRoleRoute role="admin" />}>
              <Route path="/dashboard/admin" element={<DashboardLayout />}>
                <Route index element={<AdminOverviewPage />} />
                <Route path="services" element={<AdminServicesPage />} />
                <Route path="services/new" element={<AdminServiceFormPage />} />
                <Route path="services/:id/edit" element={<AdminServiceFormPage />} />
                <Route path="appointments" element={<AdminAppointmentsPage />} />
                <Route path="users" element={<AdminUsersPage />} />
                <Route path="transactions" element={<AdminTransactionsPage />} />
                <Route path="profile" element={<ProfilePage />} />
                <Route path="*" element={<Navigate to="/dashboard/admin" replace />} />
              </Route>
            </Route>
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}

export default App;
