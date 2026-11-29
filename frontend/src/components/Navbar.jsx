import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  Bell,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Moon,
  ShieldCheck,
  Sprout,
  Star,
  Sun,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

function getInitials(name) {
  if (!name) return 'MW';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function Navbar() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const location = useLocation();

  useEffect(() => {
    if (!menuOpen) return;
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [menuOpen]);

  const desktopNavClass = ({ isActive }) =>
    `relative px-3 py-1.5 rounded-lg text-sm font-medium transition duration-150 ${
      isActive
        ? 'text-ink bg-surface-elevated'
        : 'text-ink-muted hover:text-ink hover:bg-surface-elevated/60'
    }`;

  const isWatchlistActive = location.pathname === '/profile' && location.hash === '#watchlist';
  const isProfileActive = location.pathname === '/profile' && location.hash !== '#watchlist';

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-line bg-bg/85 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <Link
              to="/"
              className="flex items-center gap-2.5 text-ink font-semibold tracking-tight group"
            >
              <span className="w-8 h-8 rounded-xl bg-accent-soft border border-accent/30 flex items-center justify-center text-accent transition group-hover:scale-105">
                <Sprout className="w-4 h-4" aria-hidden="true" />
              </span>
              <span className="text-base font-semibold tracking-tight">MarketWatch</span>
            </Link>

            <nav aria-label="Primary" className="hidden sm:flex items-center gap-1">
              <NavLink to="/" end className={desktopNavClass}>
                {({ isActive }) => (
                  <>
                    Dashboard
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-2.5 -bottom-[11px] h-0.5 rounded-full bg-accent"
                      />
                    )}
                  </>
                )}
              </NavLink>
              <NavLink to="/alerts" className={desktopNavClass}>
                {({ isActive }) => (
                  <>
                    Alerts
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-2.5 -bottom-[11px] h-0.5 rounded-full bg-accent"
                      />
                    )}
                  </>
                )}
              </NavLink>
              <NavLink to="/profile" className={desktopNavClass}>
                {({ isActive }) => (
                  <>
                    Profile
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-2.5 -bottom-[11px] h-0.5 rounded-full bg-accent"
                      />
                    )}
                  </>
                )}
              </NavLink>
              {user?.role === 'admin' && (
                <NavLink to="/admin" className={desktopNavClass}>
                  {({ isActive }) => (
                    <>
                      Admin
                      {isActive && (
                        <span
                          aria-hidden="true"
                          className="absolute inset-x-2.5 -bottom-[11px] h-0.5 rounded-full bg-accent"
                        />
                      )}
                    </>
                  )}
                </NavLink>
              )}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              className="w-10 h-10 sm:w-9 sm:h-9 rounded-xl border border-line bg-surface hover:bg-surface-elevated text-ink-secondary hover:text-ink flex items-center justify-center transition cursor-pointer"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Moon className="w-4 h-4" aria-hidden="true" />
              )}
            </button>

            {user ? (
              <div className="relative hidden sm:block" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  aria-expanded={menuOpen}
                  aria-haspopup="menu"
                  className="flex items-center gap-2 h-9 pl-1.5 pr-2.5 rounded-xl border border-line bg-surface hover:bg-surface-elevated transition cursor-pointer"
                >
                  <span className="w-6 h-6 rounded-lg bg-accent-soft text-accent text-xs font-semibold flex items-center justify-center">
                    {getInitials(user.name)}
                  </span>
                  <span className="hidden md:inline text-xs font-medium text-ink max-w-[120px] truncate">
                    {user.name}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-ink-muted" aria-hidden="true" />
                </button>

                {menuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2 w-52 rounded-xl border border-line-strong bg-surface shadow-elevated py-1.5 z-40 animate-page-in"
                  >
                    <div className="px-3 py-2 border-b border-line">
                      <p className="text-xs font-semibold text-ink truncate">{user.name}</p>
                      <p className="text-[11px] text-ink-muted truncate">{user.email}</p>
                    </div>
                    <Link
                      to="/profile"
                      role="menuitem"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 text-xs text-ink-secondary hover:text-ink hover:bg-surface-elevated transition"
                    >
                      <User className="w-3.5 h-3.5" aria-hidden="true" />
                      Profile &amp; Watchlist
                    </Link>
                    {user.role === 'admin' && (
                      <Link
                        to="/admin"
                        role="menuitem"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 px-3 py-2 text-xs text-ink-secondary hover:text-ink hover:bg-surface-elevated transition"
                      >
                        <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                        Admin CSV Import
                      </Link>
                    )}
                    <button
                      type="button"
                      role="menuitem"
                      onClick={logout}
                      className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-down hover:bg-down-soft transition cursor-pointer text-left"
                    >
                      <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                      Logout
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link
                to="/login"
                className="hidden sm:inline-flex items-center h-9 px-3.5 rounded-xl bg-accent text-accent-fg text-xs font-medium hover:bg-accent-hover transition"
              >
                Sign In
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Bottom Tab Bar */}
      {user && (
        <nav
          aria-label="Mobile navigation"
          className="sm:hidden fixed bottom-0 inset-x-0 z-30 border-t border-line bg-surface/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)]"
        >
          <div className="grid grid-cols-4 h-16">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition min-h-[44px] ${
                  isActive ? 'text-accent' : 'text-ink-muted hover:text-ink'
                }`
              }
            >
              <LayoutDashboard className="w-5 h-5" aria-hidden="true" />
              <span>Dashboard</span>
            </NavLink>

            <Link
              to="/profile#watchlist"
              className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition min-h-[44px] ${
                isWatchlistActive ? 'text-accent' : 'text-ink-muted hover:text-ink'
              }`}
            >
              <Star className="w-5 h-5" aria-hidden="true" />
              <span>Watchlist</span>
            </Link>

            <NavLink
              to="/alerts"
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition min-h-[44px] ${
                  isActive ? 'text-accent' : 'text-ink-muted hover:text-ink'
                }`
              }
            >
              <Bell className="w-5 h-5" aria-hidden="true" />
              <span>Alerts</span>
            </NavLink>

            <Link
              to="/profile"
              className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition min-h-[44px] ${
                isProfileActive ? 'text-accent' : 'text-ink-muted hover:text-ink'
              }`}
            >
              <User className="w-5 h-5" aria-hidden="true" />
              <span>Profile</span>
            </Link>
          </div>
        </nav>
      )}
    </>
  );
}
