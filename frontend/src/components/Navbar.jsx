import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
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
import { DURATIONS, EASINGS, SPRINGS, listItem, staggerContainer } from '../lib/motion';

function getInitials(name) {
  if (!name) return 'MW';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function Navbar() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const prefersReduced = useReducedMotion();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const menuRef = useRef(null);
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 12);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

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
    `relative px-3 py-1.5 rounded-lg text-sm font-medium transition-colors duration-150 ${
      isActive ? 'text-ink' : 'text-ink-muted hover:text-ink hover:bg-surface-elevated/60'
    }`;

  const isWatchlistActive = location.pathname === '/profile' && location.hash === '#watchlist';
  const isProfileActive = location.pathname === '/profile' && location.hash !== '#watchlist';

  const navLinks = [
    { to: '/', label: 'Dashboard', end: true },
    { to: '/alerts', label: 'Alerts', end: false },
    { to: '/profile', label: 'Profile', end: false },
    ...(user?.role === 'admin' ? [{ to: '/admin', label: 'Admin', end: false }] : []),
  ];

  return (
    <>
      <header
        className={`sticky top-0 z-30 border-b transition-all duration-200 theme-transition ${
          scrolled
            ? 'border-accent/25 bg-bg/92 backdrop-blur-xl shadow-[0_8px_24px_-12px_rgba(20,184,166,0.18)]'
            : 'border-line bg-bg/80 backdrop-blur-md'
        }`}
      >
        <div
          className={`max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between gap-4 transition-[height] duration-200 ${
            scrolled ? 'h-12' : 'h-14'
          }`}
        >
          <div className="flex items-center gap-6">
            <Link
              to="/"
              className="flex items-center gap-2.5 text-ink font-semibold tracking-tight group"
            >
              <motion.span
                whileHover={prefersReduced ? undefined : { rotate: -8, scale: 1.08 }}
                whileTap={prefersReduced ? undefined : { scale: 0.94 }}
                transition={SPRINGS.snappy}
                className="w-8 h-8 rounded-xl bg-accent-soft border border-accent/30 flex items-center justify-center text-accent"
              >
                <Sprout className="w-4 h-4" aria-hidden="true" />
              </motion.span>
              <span className="text-base font-semibold tracking-tight">MarketWatch</span>
            </Link>

            <nav aria-label="Primary" className="hidden sm:flex items-center gap-1">
              {navLinks.map((item) => (
                <NavLink key={item.to} to={item.to} end={item.end} className={desktopNavClass}>
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <motion.span
                          layoutId="mw-desktop-nav-pill"
                          transition={prefersReduced ? { duration: 0 } : SPRINGS.snappy}
                          aria-hidden="true"
                          className="absolute inset-0 rounded-lg bg-surface-elevated border border-line -z-10"
                        />
                      )}
                      <span className="relative z-10">{item.label}</span>
                      {isActive && (
                        <motion.span
                          layoutId="mw-desktop-nav-underline"
                          transition={prefersReduced ? { duration: 0 } : SPRINGS.snappy}
                          aria-hidden="true"
                          className="absolute inset-x-2.5 -bottom-[9px] h-0.5 rounded-full bg-accent"
                        />
                      )}
                    </>
                  )}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <motion.button
              type="button"
              onClick={toggleTheme}
              whileTap={prefersReduced ? undefined : { scale: 0.92 }}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              className="w-10 h-10 sm:w-9 sm:h-9 rounded-xl border border-line bg-surface hover:bg-surface-elevated text-ink-secondary hover:text-ink flex items-center justify-center transition-colors cursor-pointer overflow-hidden"
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={theme}
                  initial={prefersReduced ? { opacity: 0 } : { opacity: 0, rotate: -45, scale: 0.7 }}
                  animate={prefersReduced ? { opacity: 1 } : { opacity: 1, rotate: 0, scale: 1 }}
                  exit={prefersReduced ? { opacity: 0 } : { opacity: 0, rotate: 45, scale: 0.7 }}
                  transition={{ duration: DURATIONS.fast, ease: EASINGS.easeOut }}
                  className="flex items-center justify-center"
                >
                  {theme === 'dark' ? (
                    <Sun className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Moon className="w-4 h-4" aria-hidden="true" />
                  )}
                </motion.span>
              </AnimatePresence>
            </motion.button>

            {user ? (
              <div className="relative hidden sm:block" ref={menuRef}>
                <motion.button
                  type="button"
                  whileTap={prefersReduced ? undefined : { scale: 0.97 }}
                  onClick={() => setMenuOpen((prev) => !prev)}
                  aria-expanded={menuOpen}
                  aria-haspopup="menu"
                  className="flex items-center gap-2 h-9 pl-1.5 pr-2.5 rounded-xl border border-line bg-surface hover:bg-surface-elevated transition-colors cursor-pointer"
                >
                  <span className="w-6 h-6 rounded-lg bg-accent-soft text-accent text-xs font-semibold flex items-center justify-center">
                    {getInitials(user.name)}
                  </span>
                  <span className="hidden md:inline text-xs font-medium text-ink max-w-[120px] truncate">
                    {user.name}
                  </span>
                  <motion.span
                    animate={{ rotate: menuOpen ? 180 : 0 }}
                    transition={{ duration: DURATIONS.fast, ease: EASINGS.easeOut }}
                    className="inline-flex"
                  >
                    <ChevronDown className="w-3.5 h-3.5 text-ink-muted" aria-hidden="true" />
                  </motion.span>
                </motion.button>

                <AnimatePresence>
                  {menuOpen && (
                    <motion.div
                      role="menu"
                      initial={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: -4 }}
                      animate={prefersReduced ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
                      exit={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.95, y: -4 }}
                      transition={prefersReduced ? { duration: 0.1 } : SPRINGS.snappy}
                      style={{ transformOrigin: 'top right' }}
                      className="absolute right-0 mt-2 w-52 rounded-xl border border-line-strong bg-surface shadow-elevated py-1.5 z-40"
                    >
                      <div className="px-3 py-2 border-b border-line">
                        <p className="text-xs font-semibold text-ink truncate">{user.name}</p>
                        <p className="text-[11px] text-ink-muted truncate">{user.email}</p>
                      </div>

                      <motion.div
                        variants={prefersReduced ? undefined : staggerContainer}
                        custom={0.03}
                        initial="hidden"
                        animate="visible"
                      >
                        <motion.div variants={prefersReduced ? undefined : listItem}>
                          <Link
                            to="/profile"
                            role="menuitem"
                            onClick={() => setMenuOpen(false)}
                            className="flex items-center gap-2.5 px-3 py-2 text-xs text-ink-secondary hover:text-ink hover:bg-surface-elevated transition-colors"
                          >
                            <User className="w-3.5 h-3.5" aria-hidden="true" />
                            Profile &amp; Watchlist
                          </Link>
                        </motion.div>

                        {user.role === 'admin' && (
                          <motion.div variants={prefersReduced ? undefined : listItem}>
                            <Link
                              to="/admin"
                              role="menuitem"
                              onClick={() => setMenuOpen(false)}
                              className="flex items-center gap-2.5 px-3 py-2 text-xs text-ink-secondary hover:text-ink hover:bg-surface-elevated transition-colors"
                            >
                              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                              Admin CSV Import
                            </Link>
                          </motion.div>
                        )}

                        <motion.div variants={prefersReduced ? undefined : listItem}>
                          <button
                            type="button"
                            role="menuitem"
                            onClick={logout}
                            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-down hover:bg-down-soft transition-colors cursor-pointer text-left"
                          >
                            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                            Logout
                          </button>
                        </motion.div>
                      </motion.div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <Link
                to="/login"
                className="hidden sm:inline-flex items-center h-9 px-3.5 rounded-xl bg-accent text-accent-fg text-xs font-medium hover:bg-accent-hover transition-colors"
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
          <div className="grid grid-cols-4 h-16 px-1">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `relative flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors min-h-[44px] ${
                  isActive ? 'text-accent' : 'text-ink-muted hover:text-ink'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <motion.span
                      layoutId="mw-mobile-nav-pill"
                      transition={prefersReduced ? { duration: 0 } : SPRINGS.snappy}
                      aria-hidden="true"
                      className="absolute inset-x-2 inset-y-1.5 rounded-xl bg-accent-soft -z-10"
                    />
                  )}
                  <motion.span whileTap={prefersReduced ? undefined : { scale: 0.86 }}>
                    <LayoutDashboard className="w-5 h-5" aria-hidden="true" />
                  </motion.span>
                  <span>Dashboard</span>
                </>
              )}
            </NavLink>

            <Link
              to="/profile#watchlist"
              className={`relative flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors min-h-[44px] ${
                isWatchlistActive ? 'text-accent' : 'text-ink-muted hover:text-ink'
              }`}
            >
              {isWatchlistActive && (
                <motion.span
                  layoutId="mw-mobile-nav-pill"
                  transition={prefersReduced ? { duration: 0 } : SPRINGS.snappy}
                  aria-hidden="true"
                  className="absolute inset-x-2 inset-y-1.5 rounded-xl bg-accent-soft -z-10"
                />
              )}
              <motion.span whileTap={prefersReduced ? undefined : { scale: 0.86 }}>
                <Star className="w-5 h-5" aria-hidden="true" />
              </motion.span>
              <span>Watchlist</span>
            </Link>

            <NavLink
              to="/alerts"
              className={({ isActive }) =>
                `relative flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors min-h-[44px] ${
                  isActive ? 'text-accent' : 'text-ink-muted hover:text-ink'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <motion.span
                      layoutId="mw-mobile-nav-pill"
                      transition={prefersReduced ? { duration: 0 } : SPRINGS.snappy}
                      aria-hidden="true"
                      className="absolute inset-x-2 inset-y-1.5 rounded-xl bg-accent-soft -z-10"
                    />
                  )}
                  <motion.span
                    whileTap={prefersReduced ? undefined : { scale: 0.86, rotate: [-8, 8, 0] }}
                  >
                    <Bell className="w-5 h-5" aria-hidden="true" />
                  </motion.span>
                  <span>Alerts</span>
                </>
              )}
            </NavLink>

            <Link
              to="/profile"
              className={`relative flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors min-h-[44px] ${
                isProfileActive ? 'text-accent' : 'text-ink-muted hover:text-ink'
              }`}
            >
              {isProfileActive && (
                <motion.span
                  layoutId="mw-mobile-nav-pill"
                  transition={prefersReduced ? { duration: 0 } : SPRINGS.snappy}
                  aria-hidden="true"
                  className="absolute inset-x-2 inset-y-1.5 rounded-xl bg-accent-soft -z-10"
                />
              )}
              <motion.span whileTap={prefersReduced ? undefined : { scale: 0.86 }}>
                <User className="w-5 h-5" aria-hidden="true" />
              </motion.span>
              <span>Profile</span>
            </Link>
          </div>
        </nav>
      )}
    </>
  );
}
