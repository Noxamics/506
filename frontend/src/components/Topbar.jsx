import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext.jsx';
import { useToast } from '../contexts/ToastContext.jsx';

export function Topbar() {
  const { user, logout } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const albumsActive = location.pathname.startsWith('/albums');

  async function handleLogout() {
    try {
      await logout();
      navigate('/login', { replace: true });
    } catch {
      toast.error('Gagal keluar. Coba lagi.');
    }
  }

  return (
    <header className="topbar">
      <Link className="brand" to="/" aria-label="506 — beranda">
        <span className="brand-mark">✳</span>
        <span className="brand-word">506</span>
      </Link>

      <nav className="main-nav" aria-label="Menu utama">
        <NavLink to="/" end className={({ isActive }) => (isActive ? 'active' : '')}>
          Beranda
        </NavLink>
        <NavLink to="/albums" className={albumsActive ? 'active' : ''}>
          Album
        </NavLink>
        <NavLink
          to="/timeline"
          className={({ isActive }) => (isActive ? 'active' : '')}
        >
          Timeline
        </NavLink>
      </nav>

      <div className="top-actions">
        <span className="private-label">
          <span /> privat
        </span>
        {user ? (
          <button className="top-pill" type="button" onClick={handleLogout}>
            Keluar
          </button>
        ) : null}
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="footer">
      <span>Dibuat dari momen, disimpan dekat.</span>
      <span>506 · hanya kita berdua</span>
    </footer>
  );
}
