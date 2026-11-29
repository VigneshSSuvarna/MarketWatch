import { useLocation } from 'react-router-dom';
import Navbar from '../components/Navbar';

export default function AppLayout({ children }) {
  const location = useLocation();

  return (
    <div className="min-h-dvh flex flex-col bg-bg text-ink">
      <Navbar />
      <main
        key={location.pathname}
        className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-5 sm:py-7 pb-24 sm:pb-10 animate-page-in"
      >
        {children}
      </main>
    </div>
  );
}
