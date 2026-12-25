import { Navigate, Route, Routes } from "react-router-dom";
import { PortalLayout } from "./components/PortalLayout";
import { useAuth } from "./context/AuthContext";
import { LoginPage } from "./pages/LoginPage";
import { AdminCategoriesPage } from "./pages/admin/AdminCategoriesPage";
import { AdminReturnsPage } from "./pages/admin/AdminReturnsPage";
import { AdminSellersPage } from "./pages/admin/AdminSellersPage";
import { AdminSettlementsPage } from "./pages/admin/AdminSettlementsPage";
import { SellerMediaPage } from "./pages/seller/SellerMediaPage";
import { SellerOrdersPage } from "./pages/seller/SellerOrdersPage";
import { SellerProductsPage } from "./pages/seller/SellerProductsPage";
import { SellerSettlementsPage } from "./pages/seller/SellerSettlementsPage";

function HomeRedirect() {
  const { isAdmin, isSeller, logout } = useAuth();
  if (isAdmin) return <Navigate to="/admin/sellers" replace />;
  if (isSeller) return <Navigate to="/seller/products" replace />;

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="brand-eyebrow">Access Restricted</div>
        <h1 className="page-title">No Portal Role Assigned</h1>
        <p className="muted">
          Your account does not have an Admin or Seller role. Sign in with an authorized operations account.
        </p>
        <button type="button" className="btn btn-secondary" onClick={() => void logout()}>
          Sign Out
        </button>
      </div>
    </div>
  );
}

export default function App() {
  const { isAuthenticated, isLoading, isAdmin, isSeller } = useAuth();

  if (isLoading) {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <div className="brand-eyebrow">Paws-Co.</div>
          <p className="muted">Loading operations session...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  return (
    <Routes>
      <Route path="/login" element={<Navigate to="/" replace />} />
      <Route element={<PortalLayout />}>
        <Route path="/" element={<HomeRedirect />} />

        {isAdmin ? (
          <>
            <Route path="/admin/sellers" element={<AdminSellersPage />} />
            <Route path="/admin/categories" element={<AdminCategoriesPage />} />
            <Route path="/admin/returns" element={<AdminReturnsPage />} />
            <Route path="/admin/settlements" element={<AdminSettlementsPage />} />
          </>
        ) : null}

        {isSeller ? (
          <>
            <Route path="/seller/products" element={<SellerProductsPage />} />
            <Route path="/seller/media" element={<SellerMediaPage />} />
            <Route path="/seller/orders" element={<SellerOrdersPage />} />
            <Route path="/seller/settlements" element={<SellerSettlementsPage />} />
          </>
        ) : null}

        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
