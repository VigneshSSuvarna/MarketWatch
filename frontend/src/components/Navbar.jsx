import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  Bell,
  CheckCheck,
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
import { notificationService } from '../services/notificationService';
import { Avatar } from './ui';
import { DURATIONS, EASINGS, SPRINGS, listItem, staggerContainer } from '../lib/motion';
import { formatRelativeTime } from '../utils/formatters';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const prefersReduced = useReducedMotion();
  const [menuOpen, setMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [recentNotifs, setRecentNotifs] = useState([]);
  const [notifLoading, setNotifLoading] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const menuRef = useRef(null);
  const notifRef = useRef(null);
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Poll unread notification count every 60s, pausing when tab is hidden
  useEffect(() => {
    if (!user) return;
    let active = true;

    const pollUnread = () => {
      if (document.hidden) return;
      notificationService
        .getUnreadCount()
        .then((res) => {
          if (active) setUnreadCount(Number(res.unreadCount || 0));
        })
        .catch(() => {});
    };

    pollUnread();
    const interval = setInterval(pollUnread, 60000);
    const onVisibility = () => {
      if (!document.hidden) pollUnread();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      active = false;
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [user]);

  useEffect(() => {
    if (!menuOpen && !notifOpen) return;
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [menuOpen, notifOpen]);

  const toggleNotifDropdown = async () => {
    const next = !notifOpen;
    setNotifOpen(next);
    setMenuOpen(false);
    if (next) {
      setNotifLoading(true);
      try {
        const res = await notificationService.getAll({ page: 1, limit: 5 });
        setRecentNotifs(res.notifications || []);
        setUnreadCount(Number(res.unreadCount || 0));
      } catch {
        // ignore
      } finally {
        setNotifLoading(false);
      }
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationService.markAllRead();
      const now = new Date().toISOString();
      setRecentNotifs((prev) => prev.map((n) => ({ ...n, readAt: n.readAt || now })));
      setUnreadCount(0);
    } catch {
      // ignore
    }
  };

  const sideNavClass = ({ isActive }) =>
    `relative flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors duration-150 ${
      isActive
        ? 'text-accent bg-accent-soft border border-accent/25 shadow-xs'
        : 'text-ink-muted hover:text-ink hover:bg-surface-elevated/70 border border-transparent'
    }`;

  const isWatchlistActive = location.pathname === '/profile' && location.hash === '#watchlist';
  const isProfileActive = location.pathname === '/profile' && location.hash !== '#watchlist';

  const navLinks = [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/alerts', label: 'Alerts', icon: Bell, end: false },
    { to: '/profile', label: 'Profile', icon: User, end: false },
    ...(user?.role === 'admin'
      ? [{ to: '/admin', label: 'Admin', icon: ShieldCheck, end: false }]
      : []),
  ];

  const headerHeightClass = scrolled ? 'h-12' : 'h-14';
  const sidebarTopClass = scrolled ? 'top-12' : 'top-14';

  return (
    <>
      {/* Top Utility Bar */}
      <header
        className={`sticky top-0 z-30 border-b transition-all duration-200 theme-transition ${
          scrolled
            ? 'border-line-strong bg-bg/92 backdrop-blur-xl shadow-card'
            : 'border-line bg-bg/85 backdrop-blur-md'
        }`}
      >
        <div
          className={`w-full px-4 sm:px-6 flex items-center justify-between gap-4 transition-[height] duration-200 ${headerHeightClass}`}
        >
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

          <div className="flex items-center gap-2">
            {/* Notification Bell */}
            {user && (
              <div className="relative" ref={notifRef}>
                <motion.button
                  type="button"
                  whileTap={prefersReduced ? undefined : { scale: 0.92 }}
                  onClick={toggleNotifDropdown}
                  aria-expanded={notifOpen}
                  aria-label="Notifications"
                  className="relative w-10 h-10 sm:w-9 sm:h-9 rounded-xl border border-line bg-surface hover:bg-surface-elevated text-ink-secondary hover:text-ink flex items-center justify-center transition-colors cursor-pointer"
                >
                  <motion.span
                    animate={
                      unreadCount > 0 && !prefersReduced
                        ? { rotate: [0, -10, 10, -6, 6, 0] }
                        : { rotate: 0 }
                    }
                    transition={{
                      duration: 0.6,
                      repeat: unreadCount > 0 ? Infinity : 0,
                      repeatDelay: 6,
                    }}
                    className="inline-flex"
                  >
                    <Bell className="w-4 h-4" aria-hidden="true" />
                  </motion.span>
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-accent text-accent-fg text-[10px] font-mono font-bold flex items-center justify-center tabular-nums shadow-sm">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </motion.button>

                <AnimatePresence>
                  {notifOpen && (
                    <motion.div
                      initial={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: -4 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.95, y: -4 }}
                      transition={prefersReduced ? { duration: 0.1 } : SPRINGS.snappy}
                      style={{ transformOrigin: 'top right' }}
                      className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-xl border border-line-strong bg-surface shadow-elevated z-40 overflow-hidden text-left"
                    >
                      <div className="px-3.5 py-2.5 border-b border-line flex items-center justify-between">
                        <span className="text-xs font-semibold text-ink">Notifications</span>
                        {unreadCount > 0 && (
                          <button
                            type="button"
                            onClick={handleMarkAllRead}
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-accent hover:underline cursor-pointer"
                          >
                            <CheckCheck className="w-3 h-3" aria-hidden="true" />
                            Mark all read
                          </button>
                        )}
                      </div>

                      <div className="max-h-72 overflow-y-auto divide-y divide-line">
                        {notifLoading ? (
                          <div className="p-4 text-xs text-ink-muted text-center">Loading...</div>
                        ) : recentNotifs.length === 0 ? (
                          <div className="p-5 text-xs text-ink-muted text-center">
                            No notifications yet.
                          </div>
                        ) : (
                          recentNotifs.map((n) => (
                            <Link
                              key={n._id}
                              to={n.commodity ? `/commodities/${n.commodity}` : '/notifications'}
                              onClick={() => setNotifOpen(false)}
                              className={`block px-3.5 py-2.5 hover:bg-surface-elevated transition-colors ${
                                !n.readAt ? 'bg-accent-soft/20' : ''
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-semibold text-ink truncate">
                                  {n.title}
                                </span>
                                <span className="text-[10px] text-ink-muted whitespace-nowrap">
                                  {formatRelativeTime(n.createdAt)}
                                </span>
                              </div>
                              <p className="text-[11px] text-ink-secondary mt-0.5 line-clamp-2">
                                {n.message}
                              </p>
                            </Link>
                          ))
                        )}
                      </div>

                      <Link
                        to="/notifications"
                        onClick={() => setNotifOpen(false)}
                        className="block px-3.5 py-2.5 border-t border-line bg-surface-subtle text-center text-xs font-medium text-accent hover:underline"
                      >
                        View all notifications →
                      </Link>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}

            {/* Theme Toggle */}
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
                  onClick={() => {
                    setMenuOpen((prev) => !prev);
                    setNotifOpen(false);
                  }}
                  aria-expanded={menuOpen}
                  aria-haspopup="menu"
                  className="flex items-center gap-2 h-9 pl-1.5 pr-2.5 rounded-xl border border-line bg-surface hover:bg-surface-elevated transition-colors cursor-pointer"
                >
                  <Avatar
                    name={user.name}
                    src={user.avatar}
                    color={user.avatarColor}
                    size="sm"
                  />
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
                            Profile &amp; Account Hub
                          </Link>
                        </motion.div>

                        <motion.div variants={prefersReduced ? undefined : listItem}>
                          <Link
                            to="/notifications"
                            role="menuitem"
                            onClick={() => setMenuOpen(false)}
                            className="flex items-center gap-2.5 px-3 py-2 text-xs text-ink-secondary hover:text-ink hover:bg-surface-elevated transition-colors"
                          >
                            <Bell className="w-3.5 h-3.5" aria-hidden="true" />
                            Notifications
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

      {/* Fixed Left Sidebar Rail (Desktop/Tablet) */}
      {user && (
        <aside
          aria-label="Primary Sidebar"
          className={`hidden sm:flex sm:flex-col sm:fixed sm:left-0 sm:bottom-0 sm:w-56 z-20 border-r border-line bg-surface/85 backdrop-blur-md px-3 py-4 justify-between transition-[top] duration-200 ${sidebarTopClass}`}
        >
          <nav aria-label="Primary" className="space-y-1.5">
            {navLinks.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink key={item.to} to={item.to} end={item.end} className={sideNavClass}>
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <motion.span
                          layoutId="mw-desktop-side-pill"
                          transition={prefersReduced ? { duration: 0 } : SPRINGS.snappy}
                          aria-hidden="true"
                          className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-accent"
                        />
                      )}
                      <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span className="relative z-10">{item.label}</span>
                    </>
                  )}
                </NavLink>
              );
            })}
          </nav>

          <div className="pt-3 border-t border-line">
            <button
              type="button"
              onClick={logout}
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-ink-muted hover:text-down hover:bg-down-soft transition-colors cursor-pointer text-left"
            >
              <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Logout</span>
            </button>
          </div>
        </aside>
      )}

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