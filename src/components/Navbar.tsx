import { Link } from 'react-router-dom';
import { ClipboardCheck, LayoutDashboard, Home, LogOut, HelpCircle, Users, Calendar } from 'lucide-react';

export default function Navbar() {
  const handleLogout = () => {
    sessionStorage.removeItem('jrgvc_user_email');
    sessionStorage.removeItem('jrgvc_admin_email');
    localStorage.removeItem('admin_session');
    window.location.reload();
  };

  const handleOpenOnboarding = () => {
    window.dispatchEvent(new CustomEvent('open-onboarding'));
  };

  return (
    <nav className="border-b border-zinc-100 bg-white/80 backdrop-blur-md sticky top-0 z-50 transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          <Link to="/" className="flex items-center gap-2 group">
            <img 
              src="/logo.png" 
              alt="JRG Visayas Chorale" 
              className="h-10 w-auto object-contain group-hover:scale-105 transition-transform"
              referrerPolicy="no-referrer"
            />
          </Link>
          
          <div className="flex items-center gap-4 sm:gap-6">
            <div className="flex items-center gap-4 sm:gap-6">
              <Link 
                to="/" 
                className="text-sm font-bold text-zinc-600 hover:text-primary transition-colors flex items-center gap-1.5"
              >
                <Home className="w-4 h-4" />
                <span className="hidden sm:inline uppercase tracking-wider text-[10px]">Home</span>
              </Link>
              <Link 
                to="/submit" 
                className="text-sm font-bold text-zinc-600 hover:text-primary transition-colors flex items-center gap-1.5"
              >
                <ClipboardCheck className="w-4 h-4" />
                <span className="hidden sm:inline uppercase tracking-wider text-[10px]">Submit</span>
              </Link>
              <Link 
                to="/directory" 
                className="text-sm font-bold text-zinc-600 hover:text-primary transition-colors flex items-center gap-1.5"
              >
                <Users className="w-4 h-4" />
                <span className="hidden sm:inline uppercase tracking-wider text-[10px]">Directory</span>
              </Link>
              <Link 
                to="/calendar" 
                className="text-sm font-bold text-zinc-600 hover:text-primary transition-colors flex items-center gap-1.5"
              >
                <Calendar className="w-4 h-4" />
                <span className="hidden sm:inline uppercase tracking-wider text-[10px]">Calendar</span>
              </Link>
              <Link 
                to="/admin" 
                className="text-sm font-bold text-zinc-600 hover:text-primary transition-colors flex items-center gap-1.5"
              >
                <LayoutDashboard className="w-4 h-4" />
                <span className="hidden sm:inline uppercase tracking-wider text-[10px]">Admin</span>
              </Link>
              <button 
                onClick={handleOpenOnboarding}
                className="text-sm font-bold text-zinc-600 hover:text-primary transition-colors flex items-center gap-1.5"
                title="Onboarding Guide"
              >
                <HelpCircle className="w-4 h-4" />
                <span className="hidden sm:inline uppercase tracking-wider text-[10px]">Guide</span>
              </button>
              <button 
                onClick={handleLogout}
                className="text-sm font-bold text-zinc-400 hover:text-red-500 transition-colors flex items-center gap-1.5"
                title="Logout"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline uppercase tracking-wider text-[10px]">Logout</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
}
