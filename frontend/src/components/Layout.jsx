import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);

    try {
      await logout();
      navigate('/login');
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="header-inner">
          <Link to="/" className="brand" aria-label="Sweety dashboard">
            <span className="brand-mark" aria-hidden="true">
              S
            </span>
            <span className="brand-text">
              Sweety
              <span className="brand-sub">Blood glucose tracker</span>
            </span>
          </Link>

          <nav className="main-nav" aria-label="Main navigation">
            <NavLink
              to="/"
              end
              className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
            >
              Dashboard
            </NavLink>
            <NavLink
              to="/readings"
              className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
            >
              Readings
            </NavLink>
          </nav>

          <div className="user-area">
            <span className="user-name">{user.name}</span>
            <button
              type="button"
              className="button button-ghost button-small"
              onClick={handleLogout}
              disabled={loggingOut}
            >
              {loggingOut ? 'Logging out…' : 'Log out'}
            </button>
          </div>
        </div>
      </header>

      <main className="page">
        <Outlet />
      </main>

      <footer className="app-footer">
        <p>Sweety helps you keep your daily glucose readings in one place.</p>
      </footer>
    </div>
  );
}
