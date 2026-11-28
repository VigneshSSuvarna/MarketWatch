import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();

  const navClass = ({ isActive }) =>
    `px-3 py-1.5 rounded text-sm transition ${
      isActive ? 'bg-zinc-800 text-white font-medium' : 'text-zinc-400 hover:text-zinc-100'
    }`;

  return (
    <header className="border-b border-zinc-800 bg-zinc-950/95 sticky top-0 z-20">
      <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <Link to="/" className="text-base font-semibold tracking-tight text-white">
            MarketWatch
          </Link>
          <nav className="hidden sm:flex items-center gap-1">
            <NavLink to="/" end className={navClass}>
              Dashboard
            </NavLink>
            <NavLink to="/alerts" className={navClass}>
              Alerts
            </NavLink>
            <NavLink to="/profile" className={navClass}>
              Profile
            </NavLink>
            {user?.role === 'admin' && (
              <NavLink to="/admin" className={navClass}>
                Admin
              </NavLink>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          {user ? (
            <>
              <span className="hidden md:inline text-xs text-zinc-400">{user.name}</span>
              <button
                onClick={logout}
                className="text-xs px-3 py-1.5 rounded border border-zinc-700 text-zinc-200 hover:bg-zinc-800 cursor-pointer"
              >
                Logout
              </button>
            </>
          ) : (
            <Link
              to="/login"
              className="text-xs px-3 py-1.5 rounded bg-zinc-100 text-zinc-950 font-medium hover:bg-white"
            >
              Sign In
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}