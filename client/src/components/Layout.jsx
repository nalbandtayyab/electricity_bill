import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { ElectricityBackground } from './ElectricityBackground';
import { 
  LogOut, 
  BarChart3, 
  History, 
  FileText, 
  Plus,
  Menu, 
  X,
  Zap,
  Shield,
  Sun,
  Moon
} from 'lucide-react';

export const Layout = ({ children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [layoutMounted, setLayoutMounted] = useState(false);
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('theme') || 'dark';
  });

  useEffect(() => {
    if (theme === 'dark') {
      document.body.classList.add('dark');
      document.body.classList.remove('light');
    } else {
      document.body.classList.add('light');
      document.body.classList.remove('dark');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  useEffect(() => {
    const savedTheme = localStorage.getItem('theme') || 'dark';
    setTheme(savedTheme);
    document.body.classList.add(savedTheme);
    document.body.classList.remove('exit-zoom-active');

    const timer = setTimeout(() => {
      setLayoutMounted(true);
    }, 50);

    return () => clearTimeout(timer);
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navItems = [
    { label: 'Dashboard', path: '/dashboard', icon: BarChart3 },
    { label: 'History', path: '/history', icon: History },
    { label: 'Log Table', path: '/periods/new', icon: FileText },
  ];

  if (user && user.role === 'admin') {
    navItems.push({ label: 'Admin Console', path: '/admin', icon: Shield });
  }

  return (
    <div className={`min-h-screen flex flex-col bg-transparent relative overflow-hidden font-inter text-meter-text ${layoutMounted ? 'stagger-active' : ''}`}>
      <ElectricityBackground />

      {/* ── Floating Pill Navbar (Desktop) ── */}
      <div className="hidden md:flex justify-center w-full pt-5 px-6 sticky top-0 z-40 pointer-events-none stagger-item delay-navbar">
        <div className="pointer-events-auto nav-pill-bar flex items-center gap-1 bg-[#0d1117]/85 backdrop-blur-2xl border border-white/[0.08] rounded-full px-2.5 py-1.5 shadow-[0_8px_40px_rgba(0,0,0,0.5)]">
          
          {/* Logo */}
          <Link to="/dashboard" className="flex items-center gap-2 pl-2 pr-3 select-none group">
            <div className="w-8 h-8 rounded-xl flex items-center justify-center bg-meter-green shadow-[0_0_12px_rgba(0,255,136,0.3)] group-hover:scale-110 transition-transform duration-200">
              <Zap size={16} className="text-meter-black fill-current" />
            </div>
            <span className="text-sm font-extrabold text-meter-green tracking-tight leading-none">
              ElecTrack
            </span>
          </Link>

          {/* Divider */}
          <div className="w-px h-6 bg-white/10 mx-1 animate-divider" />

          {/* Nav Links */}
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.label}
                to={item.path}
                className={`nav-pill-link flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-bold transition-all duration-200 ${
                  isActive
                    ? 'active bg-[#002b16] text-meter-green shadow-[0_0_12px_rgba(0,255,136,0.15)]'
                    : 'text-white/50 hover:text-white hover:bg-white/[0.06]'
                }`}
              >
                <Icon size={14} className={isActive ? 'text-meter-green' : ''} />
                <span className="hidden lg:inline">{item.label}</span>
              </Link>
            );
          })}

          {/* Divider */}
          <div className="w-px h-6 bg-white/10 mx-1 animate-divider" />

          {/* Log Reading Button */}
          <button
            onClick={() => window.dispatchEvent(new CustomEvent('open-log-reading-modal'))}
            className="flex items-center gap-1.5 bg-[#0ea5e9] hover:bg-[#0284c7] text-white font-bold text-xs px-4 py-2 rounded-full transition-all shadow-[0_0_14px_rgba(14,165,233,0.3)] hover:shadow-[0_0_20px_rgba(14,165,233,0.5)]"
          >
            <Plus size={14} />
            <span>Log Reading</span>
          </button>

          {/* Divider */}
          <div className="w-px h-6 bg-white/10 mx-1 animate-divider" />

          {/* Theme Toggle Group */}
          <div className="flex items-center bg-[#161b22] border border-white/5 rounded-full p-1 select-none nav-theme-toggle">
            <button
              onClick={() => setTheme('light')}
              className={`p-1.5 rounded-full transition-all duration-200 flex items-center justify-center ${
                theme === 'light'
                  ? 'bg-meter-green text-meter-black shadow-[0_0_10px_rgba(0,255,136,0.3)]'
                  : 'text-white/40 hover:text-white/80'
              }`}
              title="Light Theme"
            >
              <Sun size={13} />
            </button>
            <button
              onClick={() => setTheme('dark')}
              className={`p-1.5 rounded-full transition-all duration-200 flex items-center justify-center ${
                theme === 'dark'
                  ? 'bg-meter-green text-meter-black shadow-[0_0_10px_rgba(0,255,136,0.3)]'
                  : 'text-white/40 hover:text-white/80'
              }`}
              title="Dark Theme"
            >
              <Moon size={13} />
            </button>
          </div>

          {/* Divider */}
          <div className="w-px h-6 bg-white/10 mx-1 animate-divider" />

          {/* User Avatar + Logout */}
          {user && (
            <div className="flex items-center gap-1.5 ml-0.5">
              <div className="w-8 h-8 rounded-full bg-[#222] border border-white/10 overflow-hidden cursor-pointer hover:border-meter-green/40 transition-colors">
                <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${user.email}`} alt="" className="w-full h-full object-cover" />
              </div>
              <button
                onClick={handleLogout}
                className="p-2 rounded-full text-white/30 hover:text-white hover:bg-white/[0.06] transition-colors"
                title="Logout"
              >
                <LogOut size={15} />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ── Mobile Header ── */}
      <div className="md:hidden fixed top-0 left-0 right-0 h-16 bg-[#0d1117]/90 backdrop-blur-xl z-40 border-b border-white/[0.06] flex items-center justify-between px-4 stagger-item delay-navbar">
        <Link to="/dashboard" className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl flex items-center justify-center bg-meter-green shadow-[0_0_10px_rgba(0,255,136,0.3)]">
            <Zap size={16} className="text-meter-black fill-current" />
          </div>
          <span className="font-extrabold text-meter-green text-sm">ElecTrack</span>
        </Link>
        <div className="flex items-center gap-2">
          {/* Theme Toggle Group (Mobile Header) */}
          <div className="flex items-center bg-[#161b22] border border-white/5 rounded-full p-1 select-none nav-theme-toggle">
            <button
              onClick={() => setTheme('light')}
              className={`p-1.5 rounded-full transition-all duration-200 flex items-center justify-center ${
                theme === 'light'
                  ? 'bg-meter-green text-meter-black shadow-[0_0_10px_rgba(0,255,136,0.3)]'
                  : 'text-white/40 hover:text-white/80'
              }`}
              title="Light Theme"
            >
              <Sun size={12} />
            </button>
            <button
              onClick={() => setTheme('dark')}
              className={`p-1.5 rounded-full transition-all duration-200 flex items-center justify-center ${
                theme === 'dark'
                  ? 'bg-meter-green text-meter-black shadow-[0_0_10px_rgba(0,255,136,0.3)]'
                  : 'text-white/40 hover:text-white/80'
              }`}
              title="Dark Theme"
            >
              <Moon size={12} />
            </button>
          </div>

          <button
            onClick={() => window.dispatchEvent(new CustomEvent('open-log-reading-modal'))}
            className="flex items-center gap-1 bg-[#0ea5e9] text-white font-bold text-xs px-3 py-2 rounded-full"
          >
            <Plus size={14} />
            <span>Log</span>
          </button>
          <button
            onClick={() => setMobileMenuOpen(true)}
            className="p-2 text-white/50 hover:text-white"
          >
            <Menu size={22} />
          </button>
        </div>
      </div>

      {/* ── Mobile Sidebar Overlay ── */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setMobileMenuOpen(false)} />
          <aside className="relative w-72 max-w-sm bg-[#0d1117] border-r border-white/[0.06] flex flex-col h-full animate-slide-in-right">
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="absolute top-4 right-4 p-2 text-white/40 hover:text-white"
            >
              <X size={20} />
            </button>
            
            <div className="p-6 pb-4">
              <Link to="/dashboard" className="flex items-center gap-3 select-none" onClick={() => setMobileMenuOpen(false)}>
                <div className="w-10 h-10 rounded-2xl flex items-center justify-center bg-meter-green shadow-[0_0_16px_rgba(0,255,136,0.25)]">
                  <Zap size={20} className="text-meter-black fill-current" />
                </div>
                <span className="text-lg font-extrabold text-meter-green">ElecTrack</span>
              </Link>
            </div>

            <nav className="flex-1 px-3 space-y-1 mt-4">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = location.pathname === item.path;
                return (
                  <Link
                    key={item.label}
                    to={item.path}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-4 px-4 py-3 rounded-2xl text-sm font-bold transition-all duration-200 mobile-nav-link ${
                      isActive
                        ? 'active bg-[#002b16] text-meter-green shadow-[inset_4px_0_0_#00ff88]'
                        : 'text-white/50 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    <Icon size={18} className={isActive ? 'text-meter-green' : ''} />
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            {user && (
              <div className="p-4 mt-auto border-t border-white/5 flex flex-col gap-4">
                {/* Theme Toggle Group (Mobile Sidebar) */}
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white/50 uppercase tracking-wider">Theme</span>
                  <div className="flex items-center bg-[#161b22] border border-white/5 rounded-full p-1 select-none">
                    <button
                      onClick={() => setTheme('light')}
                      className={`p-1.5 rounded-full transition-all duration-200 flex items-center justify-center ${
                        theme === 'light'
                          ? 'bg-meter-green text-meter-black shadow-[0_0_10px_rgba(0,255,136,0.3)]'
                          : 'text-white/40 hover:text-white/80'
                      }`}
                      title="Light Theme"
                    >
                      <Sun size={13} />
                    </button>
                    <button
                      onClick={() => setTheme('dark')}
                      className={`p-1.5 rounded-full transition-all duration-200 flex items-center justify-center ${
                        theme === 'dark'
                          ? 'bg-meter-green text-meter-black shadow-[0_0_10px_rgba(0,255,136,0.3)]'
                          : 'text-white/40 hover:text-white/80'
                      }`}
                      title="Dark Theme"
                    >
                      <Moon size={13} />
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#222] border border-white/10 overflow-hidden flex-shrink-0">
                    <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${user.email}`} alt="" className="w-full h-full object-cover" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-white truncate">{user.name}</p>
                    <p className="text-xs text-white/40 truncate">{user.email}</p>
                  </div>
                  <button onClick={handleLogout} className="p-2 rounded-xl text-white/30 hover:text-white hover:bg-white/10 transition-colors" title="Logout">
                    <LogOut size={18} />
                  </button>
                </div>
              </div>
            )}
          </aside>
        </div>
      )}

      {/* ── Main Content Area (full width now) ── */}
      <main className="flex-1 pt-16 md:pt-4 min-h-screen relative z-10 flex flex-col">
        <div className="flex-1 p-4 md:px-8 md:pb-8 md:pt-2 w-full max-w-7xl mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
};
