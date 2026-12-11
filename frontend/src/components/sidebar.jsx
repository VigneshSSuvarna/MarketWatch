import { useEffect } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Bell,
  LayoutDashboard,
  LogOut,
  ShieldCheck,
  Sprout,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Sidebar({ isOpen = false, onClose, onLogout }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const navItems = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/alerts', label: 'Alerts', icon: Bell, end: false },
    { to: '/profile', label: 'Profile', icon: User, end: false },
    ...(user?.role === 'admin'
      ? [{ to: '/admin/dashboard', label: 'Admin Dashboard', icon: ShieldCheck, end: false }]
      : []),
  ];

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        onClose?.();
      }
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  const handleLogoutClick = () => {
    onClose?.();
    if (typeof onLogout === 'function') {
      onLogout();
    } else {
      logout?.();
      navigate('/login', { replace: true });
    }
  };

  return (
    <>
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-40 bg-ink/30 backdrop-blur-[1px] transition-opacity"
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Sidebar Navigation"
        className={`fixed top-0 left-0 bottom-0 z-50 w-64 bg-surface border-r border-line flex flex-col justify-between transform transition-transform duration-150 ease-out ${
          isOpen ? 'translate-x-0 shadow-elevated' : '-translate-x-full'
        }`}
      >
        <div>
          <div className="h-16 px-4 border-b border-line flex items-center justify-between">
            <Link
              to={user ? '/dashboard' : '/welcome'}
              onClick={onClose}
              className="flex items-center gap-2.5 text-ink font-semibold tracking-tight"
            >
              <span className="w-8 h-8 rounded-[4px] bg-accent-soft border border-line flex items-center justify-center text-accent">
                <Sprout className="w-4 h-4" aria-hidden="true" />
              </span>
              <span className="text-base font-semibold text-ink">MarketWatch</span>
            </Link>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close sidebar"
              className="p-1.5 rounded-[4px] text-ink-muted hover:text-ink hover:bg-surface-elevated transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <nav aria-label="Primary" className="p-3 space-y-1">
            {navItems.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-[4px] text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-accent-soft text-accent border border-line-strong'
                      : 'text-ink-muted hover:bg-surface-elevated hover:text-ink border border-transparent'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="p-3 border-t border-line">
          <button
            type="button"
            onClick={handleLogoutClick}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-[4px] text-sm font-medium text-ink-muted hover:text-down hover:bg-down-soft transition-colors cursor-pointer text-left"
          >
            <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
}