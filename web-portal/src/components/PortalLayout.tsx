import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export function PortalLayout() {
  const { email, isAdmin, isSeller, logout } = useAuth();

  return (
    <div className="portal-shell">
      <aside className="portal-sidebar">
        <div className="brand-mark">
          <div className="brand-eyebrow">Paws-Co.</div>
          <div className="brand-title">Ops Portal</div>
        </div>

        {isAdmin ? (
          <nav aria-label="Admin navigation">
            <div className="nav-section-label">Admin Console</div>
            <div className="nav-list">
              <NavLink to="/admin/sellers" className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}>
                Seller KYC Queue
              </NavLink>
              <NavLink to="/admin/categories" className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}>
                Categories
              </NavLink>
              <NavLink to="/admin/returns" className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}>
                Returns & Refunds
              </NavLink>
              <NavLink to="/admin/settlements" className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}>
                Settlements
              </NavLink>
            </div>
          </nav>
        ) : null}

        {isSeller ? (
          <nav aria-label="Seller navigation">
            <div className="nav-section-label">Seller Studio</div>
            <div className="nav-list">
              <NavLink to="/seller/products" className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}>
                Products & Variants
              </NavLink>
              <NavLink to="/seller/media" className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}>
                Media Uploader
              </NavLink>
              <NavLink to="/seller/orders" className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}>
                SubOrder Fulfillment
              </NavLink>
              <NavLink to="/seller/settlements" className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}>
                Settlements History
              </NavLink>
            </div>
          </nav>
        ) : null}

        <div className="sidebar-footer">
          <div className="user-meta">{email || "Signed in"}</div>
          <div className="actions-inline">
            {isAdmin ? <span className="badge badge-accent">Admin</span> : null}
            {isSeller ? <span className="badge badge-success">Seller</span> : null}
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => void logout()}>
            Sign Out
          </button>
        </div>
      </aside>

      <main className="portal-main">
        <Outlet />
      </main>
    </div>
  );
}
