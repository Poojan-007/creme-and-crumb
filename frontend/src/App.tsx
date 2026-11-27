import { useEffect, useState } from "react";
import { BrowserRouter, HashRouter, Navigate, Route, Routes } from "react-router-dom";
import { useAuthStore } from "./store/authStore";
import { restoreCustomerSession, restoreStaffSession } from "./services/authService";
import { BrandMark } from "./design-system/BrandMark";
import { PublicLayout } from "./layouts/PublicLayout";
import { FocusedLayout } from "./layouts/FocusedLayout";
import { AuthLayout } from "./layouts/AuthLayout";
import { StaffLayout } from "./layouts/StaffLayout";
import { KitchenLayout } from "./layouts/KitchenLayout";
import { ToastHost } from "./design-system/Toast";

// Public customer screens
import { LandingPage } from "./pages/public/LandingPage";
import { HomePage } from "./pages/public/HomePage";
import { AIDiscoveryPage } from "./pages/public/AIDiscoveryPage";
import { DishDetailsPage } from "./pages/public/DishDetailsPage";

// Auth
import { LoginPage } from "./pages/auth/LoginPage";
import { SignupPage } from "./pages/auth/SignupPage";
import { ForgotPasswordPage } from "./pages/auth/ForgotPasswordPage";

// QR
import { QRWelcomePage } from "./pages/qr/QRWelcomePage";
import { QROrderingPage } from "./pages/qr/QROrderingPage";

// Ordering flow
import { CustomizationPage } from "./pages/ordering/CustomizationPage";
import { CartPage } from "./pages/ordering/CartPage";
import { GuestOrLoginPage } from "./pages/ordering/GuestOrLoginPage";
import { OffersRewardsPage } from "./pages/ordering/OffersRewardsPage";
import { CheckoutPage } from "./pages/ordering/CheckoutPage";
import { PaymentPage } from "./pages/ordering/PaymentPage";
import { OrderConfirmationPage } from "./pages/ordering/OrderConfirmationPage";

// Account
import { ProfilePage } from "./pages/account/ProfilePage";
import { MyOrdersPage } from "./pages/account/MyOrdersPage";
import { LiveTrackingPage } from "./pages/account/LiveTrackingPage";
import { CustomerRewardsPage } from "./pages/account/CustomerRewardsPage";
import { OrderReviewPage } from "./pages/account/OrderReviewPage";

// Receptionist
import { ReceptionistDashboard } from "./pages/receptionist/ReceptionistDashboard";
import { ReceptionistOrders } from "./pages/receptionist/ReceptionistOrders";
import { TableManagement } from "./pages/receptionist/TableManagement";
import { PaymentsAndBills } from "./pages/receptionist/PaymentsAndBills";
import { CustomerManagement } from "./pages/receptionist/CustomerManagement";

// Kitchen
import { KitchenBoard } from "./pages/kitchen/KitchenBoard";

// Admin
import { AdminDashboard } from "./pages/admin/AdminDashboard";
import { AdminOrders } from "./pages/admin/AdminOrders";
import { DishCatalog } from "./pages/admin/DishCatalog";
import { TablesQRManagement } from "./pages/admin/TablesQRManagement";
import { OffersPromotions } from "./pages/admin/OffersPromotions";
import { RewardsAdmin } from "./pages/admin/RewardsAdmin";
import { CRMInsights } from "./pages/admin/CRMInsights";
import { PaymentAdmin } from "./pages/admin/PaymentAdmin";
import { ReviewsAdmin } from "./pages/admin/ReviewsAdmin";
import { Analytics } from "./pages/admin/Analytics";
import { StaffManagement } from "./pages/admin/StaffManagement";
import { AIBusinessAssistant } from "./pages/admin/AIBusinessAssistant";
import { SettingsPage } from "./pages/admin/SettingsPage";
import { InventoryPage } from "./pages/admin/InventoryPage";

import { NotFound } from "./pages/shared/NotFound";

// Static exports (e.g. a one-off artifact build for cross-device testing)
// set VITE_HASH_ROUTER so deep links survive a server that can't rewrite
// arbitrary paths back to index.html. The real deployed app keeps clean URLs.
const Router = import.meta.env.VITE_HASH_ROUTER ? HashRouter : BrowserRouter;

export default function App() {
  const setCustomer = useAuthStore((s) => s.setCustomer);
  const setStaff = useAuthStore((s) => s.setStaff);
  const [authReady, setAuthReady] = useState(false);

  // Rehydrate a signed-in customer and/or staff member from their stored
  // session tokens on first load — otherwise every page refresh would
  // silently sign them out even though the backend session is still valid.
  // Pages like HomePage assume a customer is already present, so routes must
  // not render until this settles — rendering them mid-flight crashes.
  useEffect(() => {
    Promise.all([
      restoreCustomerSession().then((customer) => { if (customer) setCustomer(customer); }),
      restoreStaffSession().then((staff) => { if (staff) setStaff(staff); }),
    ]).finally(() => setAuthReady(true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-cream">
        <BrandMark variant="icon" heightClass="h-12" className="animate-pulse" />
      </div>
    );
  }

  return (
    <Router>
      <Routes>
        {/* ---- Public customer-facing ---- */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/home" element={<HomePage />} />
          <Route path="/dish/:id" element={<DishDetailsPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/orders" element={<MyOrdersPage />} />
          <Route path="/orders/:id/track" element={<LiveTrackingPage />} />
          <Route path="/orders/:id/review" element={<OrderReviewPage />} />
          <Route path="/rewards" element={<CustomerRewardsPage />} />
        </Route>

        {/* AI Discovery is a dedicated full-screen chat shell (its own header +
            sticky composer) — it must NOT be nested inside PublicLayout's
            header/footer chrome, which would push the composer off-screen. */}
        <Route path="/discover" element={<AIDiscoveryPage />} />

        {/* ---- Ordering / checkout funnel (minimal chrome, no marketing footer) ---- */}
        <Route element={<FocusedLayout />}>
          <Route path="/customize/:dishId" element={<CustomizationPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/checkout/guest-or-login" element={<GuestOrLoginPage />} />
          <Route path="/checkout/offers" element={<OffersRewardsPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/payment/:orderId" element={<PaymentPage />} />
          <Route path="/order-confirmation/:orderId" element={<OrderConfirmationPage />} />
        </Route>

        {/* ---- Auth ---- */}
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        </Route>

        {/* ---- QR table ordering (standalone, mobile-first) ---- */}
        <Route path="/table/:token" element={<QRWelcomePage />} />
        <Route path="/table/:token/order" element={<QROrderingPage />} />

        {/* ---- Receptionist ---- */}
        <Route path="/staff" element={<StaffLayout area="receptionist" />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<ReceptionistDashboard />} />
          <Route path="orders" element={<ReceptionistOrders />} />
          <Route path="tables" element={<TableManagement />} />
          <Route path="payments" element={<PaymentsAndBills />} />
          <Route path="customers" element={<CustomerManagement />} />
        </Route>

        {/* ---- Kitchen ---- */}
        <Route element={<KitchenLayout />}>
          <Route path="/kitchen" element={<KitchenBoard />} />
        </Route>

        {/* ---- Admin ---- */}
        <Route path="/admin" element={<StaffLayout area="admin" />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="orders" element={<AdminOrders />} />
          <Route path="catalog" element={<DishCatalog />} />
          <Route path="tables" element={<TablesQRManagement />} />
          <Route path="offers" element={<OffersPromotions />} />
          <Route path="rewards" element={<RewardsAdmin />} />
          <Route path="crm" element={<CRMInsights />} />
          <Route path="transactions" element={<PaymentAdmin />} />
          <Route path="reviews" element={<ReviewsAdmin />} />
          <Route path="analytics" element={<Analytics />} />
          <Route path="staff" element={<StaffManagement />} />
          <Route path="assistant" element={<AIBusinessAssistant />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="inventory" element={<InventoryPage />} />
        </Route>

        <Route path="/404" element={<NotFound />} />
        <Route path="*" element={<Navigate to="/404" replace />} />
      </Routes>
      <ToastHost />
    </Router>
  );
}
