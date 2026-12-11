import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import { AmbientBackground, PageTransition } from '../components/motion';

export default function AppLayout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const { user } = useAuth();
  const routeKey = `${location.pathname}${location.hash}`;
  const [prevRouteKey, setPrevRouteKey] = useState(routeKey);

  // Automatically close the sidebar drawer on route or hash change
  if (routeKey !== prevRouteKey) {
    setPrevRouteKey(routeKey);
    setSidebarOpen(false);
  }

  return (
    <div className="min-h-dvh flex flex-col bg-bg text-ink theme-transition relative">
      <AmbientBackground />
      <Navbar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
      <div
        className={`flex-1 flex flex-col transition-[padding] duration-200 ease-out ${
          user && sidebarOpen ? 'sm:pl-64' : 'sm:pl-0'
        }`}
      >
        <PageTransition
          routeKey={location.pathname}
          className="relative z-10 flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-5 sm:py-7 pb-24 sm:pb-10"
        >
          {children}
        </PageTransition>
      </div>
    </div>
  );
}