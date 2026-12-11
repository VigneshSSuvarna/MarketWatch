import { useLocation } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import { AmbientBackground, PageTransition } from '../components/motion';

export default function AppLayout({ children }) {
  const location = useLocation();
  const { user } = useAuth();

  return (
    <div className="min-h-dvh flex flex-col bg-bg text-ink theme-transition relative">
      <AmbientBackground />
      <Navbar />
      <div className={`flex-1 flex flex-col ${user ? 'sm:pl-56' : ''}`}>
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