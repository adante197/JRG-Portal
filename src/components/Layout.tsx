import { ReactNode } from 'react';
import Navbar from './Navbar';
import AnnouncementBanner from './AnnouncementBanner';
import AnnouncementPopup from './AnnouncementPopup';
import OOTDPopup from './OOTDPopup';
import ConnectivityManager from './ConnectivityManager';
import { Toaster } from 'sonner';

interface LayoutProps {
  children: ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  return (
    <div className="min-h-screen relative font-sans selection:bg-primary selection:text-white transition-colors duration-300">
      {/* Background Image */}
      <div 
        className="fixed inset-0 z-[-1] pointer-events-none"
        style={{
          backgroundImage: 'url("/BG.png")',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
          opacity: 0.15
        }}
      />
      
      <Navbar />
      <AnnouncementBanner />
      <AnnouncementPopup />
      <OOTDPopup />
      <ConnectivityManager />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 relative z-10">
        {children}
      </main>
      <Toaster position="top-right" richColors />
      <footer className="py-12 border-t border-zinc-100 bg-white/80 backdrop-blur-sm transition-colors duration-300 relative z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p className="text-sm text-zinc-500 font-medium">
            Attendance Notification Tracker © {new Date().getFullYear()}
          </p>
        </div>
      </footer>
    </div>
  );
}
