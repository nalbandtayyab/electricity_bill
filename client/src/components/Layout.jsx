import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { 
  Sun, 
  Moon, 
  LogOut, 
  Home, 
  BarChart3, 
  History, 
  PlusCircle, 
  Menu, 
  X,
  Zap,
  Shield
} from 'lucide-react';

export const Layout = ({ children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [darkMode, setDarkMode] = useState(() => {
    // Check localStorage or system preference
    return localStorage.getItem('theme') === 'dark' || 
      (!localStorage.getItem('theme') && window.matchMedia('(prefers-color-scheme: dark)').matches);
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (darkMode) {
      document.body.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.body.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [darkMode]);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navItems = [
    { label: 'Dashboard', path: '/dashboard', icon: BarChart3 },
    { label: 'History', path: '/history', icon: History },
    { label: 'New Period', path: '/periods/new', icon: PlusCircle },
  ];

  if (user && user.role === 'admin') {
    navItems.push({ label: 'Admin Console', path: '/admin', icon: Shield });
  }

  return (
    <div className="min-h-screen flex flex-col transition-colors duration-200">
      {/* Navigation Header */}
      <header className="sticky top-0 z-40 glass-panel border-b border-slate-200/50 dark:border-dark-border/50 py-3 px-4 md:px-8 flex items-center justify-between">
        <Link to="/dashboard" className="flex items-center gap-2 select-none group">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-brand-600 to-amber-400 flex items-center justify-center text-white shadow-md shadow-brand-500/20 group-hover:scale-105 transition-transform duration-200">
            <Zap size={18} className="fill-current text-white animate-pulse" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight bg-gradient-to-r from-slate-900 to-slate-700 dark:from-white dark:to-slate-300 bg-clip-text text-transparent">
              ElecTrack
            </h1>
            {user?.houseNumber && (
              <span className="text-[10px] font-medium text-brand-600 dark:text-brand-500 uppercase tracking-wider block -mt-1">
                {user.houseNumber}
              </span>
            )}
          </div>
        </Link>

        {/* Desktop Navigation */}
        {user && (
          <nav className="hidden md:flex items-center gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200 ${
                    isActive
                      ? 'bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-500'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-dark-hover'
                  }`}
                >
                  <Icon size={16} />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        )}

        {/* Right side controls */}
        <div className="flex items-center gap-2">
          {/* Theme Toggle */}
          <button
            onClick={() => setDarkMode(!darkMode)}
            className="p-2 rounded-xl border border-slate-200/50 hover:bg-slate-100 dark:border-dark-border/50 dark:hover:bg-dark-hover text-slate-500 dark:text-slate-400 transition-colors"
            title="Toggle theme"
            aria-label="Toggle theme"
          >
            {darkMode ? <Sun size={18} /> : <Moon size={18} />}
          </button>

          {/* User profile dropdown/logout */}
          {user && (
            <>
              <div className="hidden md:flex flex-col text-right mr-2">
                <span className="text-sm font-semibold leading-tight">{user.name}</span>
                <span className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-[150px]">
                  {user.email}
                </span>
              </div>
              <button
                onClick={handleLogout}
                className="hidden md:flex p-2 rounded-xl border border-slate-200/50 hover:bg-red-50 hover:text-red-600 dark:border-dark-border/50 dark:hover:bg-red-950/20 dark:hover:text-red-400 text-slate-500 dark:text-slate-400 transition-colors"
                title="Logout"
                aria-label="Logout"
              >
                <LogOut size={18} />
              </button>
            </>
          )}

          {/* Mobile menu toggle */}
          {user && (
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 rounded-xl border border-slate-200/50 hover:bg-slate-100 dark:border-dark-border/50 dark:hover:bg-dark-hover text-slate-500 dark:text-slate-400 transition-colors"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          )}
        </div>
      </header>

      {/* Mobile Menu Panel */}
      {user && mobileMenuOpen && (
        <div className="md:hidden glass-panel border-b border-slate-200/50 dark:border-dark-border/50 px-4 py-4 flex flex-col gap-2 animate-fade-in">
          <div className="px-2 py-1 mb-2 border-b border-slate-100 dark:border-dark-border/30 pb-3">
            <p className="text-sm font-semibold">{user.name}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">{user.email}</p>
            {user.houseNumber && (
              <p className="text-xs font-semibold text-brand-600 dark:text-brand-500 uppercase mt-1">
                House: {user.houseNumber}
              </p>
            )}
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-500'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-dark-hover'
                }`}
              >
                <Icon size={18} />
                {item.label}
              </Link>
            );
          })}
          <button
            onClick={() => {
              setMobileMenuOpen(false);
              handleLogout();
            }}
            className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/10 mt-2 transition-all"
          >
            <LogOut size={18} />
            Logout
          </button>
        </div>
      )}

      {/* Main Container */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 py-6 md:px-8 md:py-8 animate-slide-up">
        {children}
      </main>

      {/* Footer */}
      <footer className="py-6 text-center border-t border-slate-200/40 dark:border-dark-border/40 text-xs text-slate-400 dark:text-slate-500">
        <p>© 2026 ElecTrack. Your intelligent power budget assistant.</p>
      </footer>
    </div>
  );
};
