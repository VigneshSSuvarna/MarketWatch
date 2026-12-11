import { NavLink } from "react-router-dom";
import {
  LayoutGrid,
  Bell,
  User,
  ShieldCheck,
  LogOut,
  Sprout,
  X,
} from "lucide-react";

const navItems = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutGrid },
  { to: "/alerts", label: "Alerts", icon: Bell },
  { to: "/profile", label: "Profile", icon: User },
  { to: "/admin", label: "Admin", icon: ShieldCheck },
];

export default function Sidebar({ isOpen, onClose, onLogout }) {
  return (
    <>
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-40 bg-ink/30 transition-opacity"
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed top-0 left-0 bottom-0 z-50 w-64 bg-surface border-r border-line flex flex-col justify-between transform transition-transform duration-150 ease-out ${
          isOpen ? "translate-x-0 shadow-elevated" : "-translate-x-full"
        }`}
      >
        <div>
          <div className="h-16 px-4 border-b border-line flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-[4px] bg-accent-soft border border-line flex items-center justify-center text-accent">
                <Sprout className="w-4 h-4" />
              </div>
              <span className="font-semibold text-base text-ink">MarketWatch</span>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close sidebar"
              className="p-1.5 rounded-[4px] text-ink-muted hover:text-ink hover:bg-surface-elevated transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <nav className="p-3 space-y-1">
            {navItems.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-[4px] text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-accent-soft text-accent border border-line-strong"
                      : "text-ink-muted hover:bg-surface-elevated hover:text-ink border border-transparent"
                  }`
                }
              >
                <Icon className="w-4 h-4" />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="p-3 border-t border-line">
          <button
            type="button"
            onClick={() => {
              onClose();
              onLogout?.();
            }}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-[4px] text-sm font-medium text-ink-muted hover:bg-surface-elevated hover:text-ink transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
}
