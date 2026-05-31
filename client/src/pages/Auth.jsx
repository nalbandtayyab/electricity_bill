import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Mail, Lock, User as UserIcon, Home, Loader2, ArrowRight, Eye, EyeOff, LogIn, HardHat, Zap, Sun, Moon } from 'lucide-react';

// Cinematic Transition Overlay Component
const TransitionOverlay = ({ phase }) => {
  if (phase === 'idle' || phase === 'done') return null;

  // Concentric rectangular rings (Layer 1)
  const rings = Array.from({ length: 8 }).map((_, i) => {
    // Sizes from 120vmax down to 5vmax
    const sizes = [120, 95, 75, 55, 38, 24, 12, 5];
    const size = sizes[i];
    // Opacity: outer (0.5) to inner (0.08)
    const N = 0.5 - (i * 0.06);
    // Staggered delays: outermost first (0 delay), innermost last
    const delay = i * 0.08; 
    // Transition duration: X staggered from 0.5s to 1.1s
    const duration = 0.5 + (i * 0.08);

    const isRushing = phase === 'rushing' || phase === 'arriving';

    return (
      <div
        key={`ring-${i}`}
        className="absolute border rounded-[4px] pointer-events-none transition-transform"
        style={{
          top: '50%',
          left: '50%',
          width: `${size}vmax`,
          height: `${size}vmax`,
          borderColor: `rgba(99, 102, 241, ${Math.max(0.05, N)})`,
          boxShadow: `0 0 15px rgba(99, 102, 241, ${Math.max(0.01, N * 0.2)})`,
          transform: `translate(-50%, -50%) ${isRushing ? 'scale(0)' : 'scale(1)'}`,
          transition: `transform ${duration}s cubic-bezier(0.4, 0.0, 0.2, 1.0)`,
          transitionDelay: `${delay}s`,
        }}
      />
    );
  });

  // Velocity streaks (Layer 2)
  const streaks = Array.from({ length: 24 }).map((_, i) => {
    const angle = i * 15;
    const isRushing = phase === 'rushing' || phase === 'arriving';
    const delay = i * 0.025;

    return (
      <div
        key={`streak-${i}`}
        className="absolute pointer-events-none origin-top"
        style={{
          left: '50%',
          top: '50%',
          transform: `translate(-50%, -50%) rotate(${angle}deg)`,
        }}
      >
        <div
          className="w-[1.5px] bg-gradient-to-b from-transparent via-[#6366f1]/60 to-transparent pointer-events-none origin-top"
          style={{
            height: '35vmax',
            transform: 'scaleY(0)',
            animationName: isRushing ? 'warpStreak' : 'none',
            animationDuration: '0.8s',
            animationTimingFunction: 'cubic-bezier(0.4, 0, 0.2, 1)',
            animationFillMode: 'forwards',
            animationDelay: `${delay}s`,
          }}
        />
      </div>
    );
  });

  // Base background opacity transition:
  // pulling: rgba(0,0,0,0)
  // rushing: rgba(8,10,20,1)
  // arriving: rgba(8,10,20,0)
  let bg = 'rgba(0,0,0,0)';
  if (phase === 'rushing') bg = 'rgba(8,10,20,1)';
  else if (phase === 'arriving') bg = 'rgba(8,10,20,0)';

  return (
    <div
      className="fixed inset-0 z-[9999] pointer-events-none transition-colors duration-500 flex items-center justify-center overflow-hidden"
      style={{
        backgroundColor: bg,
        perspective: '800px',
        transformStyle: 'preserve-3d',
      }}
    >
      <style>{`
        @keyframes warpStreak {
          0% {
            transform: scaleY(0);
            opacity: 0;
          }
          35% {
            transform: scaleY(1);
            opacity: 0.85;
          }
          65% {
            transform: scaleY(1);
            opacity: 0.85;
          }
          100% {
            transform: scaleY(0);
            opacity: 0;
          }
        }
      `}</style>
      {/* Layer 1: Tunnel */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none" style={{ transformStyle: 'preserve-3d' }}>
        {rings}
      </div>

      {/* Layer 2: Streaks */}
      <div className="absolute inset-0 pointer-events-none">
        {streaks}
      </div>
    </div>
  );
};

export const Login = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  const [transitionPhase, setTransitionPhase] = useState('idle');
  const timeoutRefs = useRef([]);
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
    return () => {
      timeoutRefs.current.forEach(clearTimeout);
    };
  }, []);

  const getCardStyle = () => {
    if (transitionPhase === 'pulling') {
      return {
        transform: 'scale(0.94) perspective(1200px) translateZ(-80px)',
        opacity: 0.6,
        transition: 'transform 0.6s cubic-bezier(0.4, 0.0, 1.0, 1.0), opacity 0.6s cubic-bezier(0.4, 0.0, 1.0, 1.0)',
      };
    }
    if (transitionPhase === 'rushing' || transitionPhase === 'arriving' || transitionPhase === 'done') {
      return {
        transform: 'scale(0.7) perspective(1200px) translateZ(-400px)',
        opacity: 0,
        transition: 'transform 0.9s ease-in, opacity 0.9s ease-in',
      };
    }
    return {
      transform: 'scale(1) perspective(1200px) translateZ(0px)',
      opacity: 1,
      transition: 'all 1s cubic-bezier(0.34, 1.56, 0.64, 1)',
    };
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please fill in all fields.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const loggedUser = await login(email, password);
      
      // Phase 1: pulling (0s -> 0.6s)
      setTransitionPhase('pulling');
      
      // Phase 2: rushing (0.6s -> 1.8s)
      const t1 = setTimeout(() => {
        setTransitionPhase('rushing');
      }, 600);
      timeoutRefs.current.push(t1);

      // Call navigate('/dashboard') inside Rushing (at 1.5s total time)
      const t2 = setTimeout(() => {
        if (loggedUser?.role === 'admin') {
          navigate('/admin');
        } else {
          navigate('/dashboard');
        }
      }, 1500);
      timeoutRefs.current.push(t2);

      // Phase 3: arriving (1.8s -> 2.8s)
      const t3 = setTimeout(() => {
        setTransitionPhase('arriving');
      }, 1800);
      timeoutRefs.current.push(t3);

      // Phase 4: done (2.8s)
      const t4 = setTimeout(() => {
        setTransitionPhase('done');
      }, 2800);
      timeoutRefs.current.push(t4);

    } catch (err) {
      setError(err.message || 'Invalid credentials');
      setLoading(false);
    }
  };

  return (
    <>
      <style>{`
        @keyframes entranceZoomOut {
          0% {
            transform: scale(1.8);
            opacity: 0;
          }
          100% {
            transform: scale(1);
            opacity: 1;
          }
        }
        @keyframes exitZoomIn {
          0% {
            transform: scale(1);
            opacity: 1;
          }
          100% {
            transform: scale(1.8);
            opacity: 0;
          }
        }
        .animate-entrance {
          animation: entranceZoomOut 0.7s ease-out forwards;
          transform-origin: center center;
        }
        .animate-exit {
          animation: exitZoomIn 0.7s ease-in forwards;
          transform-origin: center center;
        }
      `}</style>
      <div
        className={`min-h-screen w-full overflow-hidden flex items-center justify-center py-12 px-4 relative select-none ${transitionPhase !== 'idle' ? 'animate-exit' : 'animate-entrance'}`}
        style={{
          backgroundColor: theme === 'dark' ? '#0f172a' : '#cbd5e1',
          backgroundImage: theme === 'dark'
            ? 'linear-gradient(#1e293b 1px, transparent 1px), linear-gradient(90deg, #1e293b 1px, transparent 1px)'
            : 'linear-gradient(#94a3b8 1px, transparent 1px), linear-gradient(90deg, #94a3b8 1px, transparent 1px)',
          backgroundSize: '80px 80px',
          backgroundPosition: 'center center',
          transition: 'background-color 0.3s ease'
        }}
      >
        {/* Floating Theme Toggle */}
        <div className="absolute top-4 right-4 z-50 flex items-center bg-slate-800/80 backdrop-blur border border-slate-700 rounded-full p-1 select-none shadow-lg transition-all">
          <button
            onClick={() => setTheme('light')}
            className={`p-1.5 rounded-full transition-all duration-200 flex items-center justify-center ${
              theme === 'light'
                ? 'bg-[#0f766e] text-white shadow-[0_0_8px_rgba(15,118,110,0.3)]'
                : 'text-slate-400 hover:text-slate-200'
            }`}
            title="Light Theme"
          >
            <Sun size={14} />
          </button>
          <button
            onClick={() => setTheme('dark')}
            className={`p-1.5 rounded-full transition-all duration-200 flex items-center justify-center ${
              theme === 'dark'
                ? 'bg-[#0f766e] text-white shadow-[0_0_8px_rgba(15,118,110,0.3)]'
                : 'text-slate-400 hover:text-slate-200'
            }`}
            title="Dark Theme"
          >
            <Moon size={14} />
          </button>
        </div>

        {/* Outer mounting brackets (top) */}
        <div className="absolute top-4 left-1/2 -translate-x-1/2 w-28 h-6 bg-slate-700 rounded-t-lg border-t-2 border-slate-500 shadow-lg flex items-center justify-around px-4">
          <div className="w-3 h-3 rounded-full bg-slate-900 border border-slate-600 flex items-center justify-center">
            <div className="w-1.5 h-0.5 bg-slate-500 rotate-45"></div>
          </div>
          <div className="w-3 h-3 rounded-full bg-slate-900 border border-slate-600 flex items-center justify-center">
            <div className="w-1.5 h-0.5 bg-slate-500 -rotate-45"></div>
          </div>
        </div>

        {/* Main Electric Meter Container */}
        <div
          className={`w-full max-w-[1050px] border-[6px] rounded-[36px] shadow-2xl p-6 md:p-8 flex flex-col md:flex-row gap-6 relative transition-all duration-300 ${
            theme === 'dark' ? 'bg-[#1a202c] border-slate-700' : 'bg-[#e2e8f0] border-[#cbd5e1]'
          }`}
          style={{
            transformOrigin: 'center center',
            boxShadow: theme === 'dark'
              ? 'inset 0 4px 6px rgba(255, 255, 255, 0.05), 0 25px 50px -12px rgba(0, 0, 0, 0.7)'
              : 'inset 0 4px 6px rgba(255, 255, 255, 0.6), 0 25px 50px -12px rgba(0, 0, 0, 0.5)',
            ...getCardStyle()
          }}
        >
          {/* Metal screws at 4 corners of the casing */}
          {/* Top Left */}
          <div className="absolute top-4 left-4 w-7 h-7 rounded-full bg-gradient-to-br from-slate-300 to-slate-500 border border-slate-600 flex items-center justify-center shadow-md">
            <div className="w-full h-full rounded-full flex items-center justify-center relative">
              <div className="w-4 h-1 bg-slate-700 absolute"></div>
              <div className="w-1 h-4 bg-slate-700 absolute"></div>
            </div>
          </div>
          {/* Top Right */}
          <div className="absolute top-4 right-4 w-7 h-7 rounded-full bg-gradient-to-br from-slate-300 to-slate-500 border border-slate-600 flex items-center justify-center shadow-md">
            <div className="w-full h-full rounded-full flex items-center justify-center relative">
              <div className="w-4 h-1 bg-slate-700 absolute rotate-45"></div>
              <div className="w-1 h-4 bg-slate-700 absolute rotate-45"></div>
            </div>
          </div>
          {/* Bottom Left */}
          <div className="absolute bottom-4 left-4 w-7 h-7 rounded-full bg-gradient-to-br from-slate-300 to-slate-500 border border-slate-600 flex items-center justify-center shadow-md">
            <div className="w-full h-full rounded-full flex items-center justify-center relative">
              <div className="w-4 h-1 bg-slate-700 absolute -rotate-12"></div>
              <div className="w-1 h-4 bg-slate-700 absolute -rotate-12"></div>
            </div>
          </div>
          {/* Bottom Right */}
          <div className="absolute bottom-4 right-4 w-7 h-7 rounded-full bg-gradient-to-br from-slate-300 to-slate-500 border border-slate-600 flex items-center justify-center shadow-md">
            <div className="w-full h-full rounded-full flex items-center justify-center relative">
              <div className="w-4 h-1 bg-slate-700 absolute rotate-[75deg]"></div>
              <div className="w-1 h-4 bg-slate-700 absolute rotate-[75deg]"></div>
            </div>
          </div>

          {/* LEFT PANEL: Warning Symbol & Vents */}
          <div className="w-full md:w-[15%] flex flex-col items-center justify-between py-8 border-b-2 md:border-b-0 md:border-r-2 border-slate-300/80 gap-6">
            {/* Warning sign */}
            <div className="flex flex-col items-center">
              <svg viewBox="0 0 100 100" className="w-16 h-16 drop-shadow-md">
                <polygon points="50,12 90,85 10,85" fill="#eab308" stroke="#1e293b" strokeWidth="6" strokeLinejoin="round" />
                <path d="M50,30 L42,56 L53,56 L47,78 L63,48 L50,48 Z" fill="#1e293b" />
              </svg>
            </div>

            {/* 3 Vertical vents */}
            <div className="flex justify-center gap-1.5 w-full">
              <div className="w-3.5 h-16 bg-[#1e293b] rounded-full shadow-inner border border-slate-400/40"></div>
              <div className="w-3.5 h-16 bg-[#1e293b] rounded-full shadow-inner border border-slate-400/40"></div>
              <div className="w-3.5 h-16 bg-[#1e293b] rounded-full shadow-inner border border-slate-400/40"></div>
            </div>

            {/* 5 Horizontal lines */}
            <div className="flex flex-col gap-1.5 w-12">
              <div className="h-1 bg-slate-400 rounded-full w-full"></div>
              <div className="h-1 bg-slate-400 rounded-full w-full"></div>
              <div className="h-1 bg-slate-400 rounded-full w-full"></div>
              <div className="h-1 bg-slate-400 rounded-full w-full"></div>
              <div className="h-1 bg-slate-400 rounded-full w-full"></div>
            </div>
          </div>

          {/* MIDDLE SECTION: Screen / LCD Display */}
          <div className={`flex-1 p-2 md:p-3 rounded-[24px] shadow-inner border-4 flex flex-col min-h-[480px] transition-colors duration-300 ${theme === 'dark' ? 'bg-[#0a0f1d] border-slate-700' : 'bg-[#0f172a] border-slate-400/60'}`}>
            <div className={`flex-1 rounded-[18px] p-4 md:p-6 flex flex-col justify-between overflow-hidden relative border transition-colors duration-300 ${theme === 'dark' ? 'bg-[#070a13] border-slate-800' : 'bg-[#f0f4f8] border-slate-800'}`}>
              {/* Screen Header */}
              <div className={`flex items-center justify-between border-b pb-3 z-10 transition-colors duration-300 ${theme === 'dark' ? 'border-slate-800' : 'border-slate-200'}`}>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#0d9488] flex items-center justify-center text-white shadow shadow-teal-700/20">
                    <svg viewBox="0 0 24 24" className="w-6 h-6 fill-current">
                      <path d="M13,2 L4,14 L12,14 L11,22 L20,10 L12,10 L13,2 Z" />
                    </svg>
                  </div>
                  <div>
                    <h1 className={`text-base md:text-lg font-black tracking-tight leading-none transition-colors duration-300 ${theme === 'dark' ? 'text-white' : 'text-slate-800'}`}>ELECTRIC METER</h1>
                    <p className={`text-[9px] md:text-xs font-medium transition-colors duration-300 ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>Smart Connections. Better Tomorrow.</p>
                  </div>
                </div>

                {/* Power lines & tower SVG illustration */}
                <div className="hidden sm:block">
                  <svg viewBox="0 0 160 60" className={`w-28 h-10 transition-colors duration-300 ${theme === 'dark' ? 'text-teal-500/30' : 'text-teal-600/70'}`}>
                    {/* Hills */}
                    <path d="M0,60 Q40,40 80,55 T160,50 L160,60 L0,60 Z" fill={theme === 'dark' ? '#070a13' : '#e2e8f0'} />
                    {/* Tower 1 */}
                    <g transform="translate(90, 10) scale(0.4)" stroke="currentColor" strokeWidth="2.5" fill="none">
                      <line x1="20" y1="80" x2="35" y2="10" />
                      <line x1="50" y1="80" x2="35" y2="10" />
                      <line x1="20" y1="80" x2="50" y2="80" />
                      <line x1="27" y1="45" x2="43" y2="45" />
                      <line x1="31" y1="25" x2="39" y2="25" />
                      <line x1="10" y1="30" x2="60" y2="30" />
                      <line x1="15" y1="50" x2="55" y2="50" />
                    </g>
                    {/* Tower 2 */}
                    <g transform="translate(125, 2) scale(0.55)" stroke="currentColor" strokeWidth="2.5" fill="none">
                      <line x1="20" y1="80" x2="35" y2="10" />
                      <line x1="50" y1="80" x2="35" y2="10" />
                      <line x1="20" y1="80" x2="50" y2="80" />
                      <line x1="27" y1="45" x2="43" y2="45" />
                      <line x1="31" y1="25" x2="39" y2="25" />
                      <line x1="10" y1="30" x2="60" y2="30" />
                      <line x1="15" y1="50" x2="55" y2="50" />
                    </g>
                  </svg>
                </div>
              </div>

              {/* Login Card */}
              <div className={`rounded-2xl shadow-sm border p-4 md:p-6 my-4 z-10 flex-1 flex flex-col justify-center transition-colors duration-300 ${theme === 'dark' ? 'bg-[#111827] border-slate-800' : 'bg-white border-slate-100'}`}>
                <div className="text-center mb-4">
                  <h2 className={`text-lg md:text-xl font-bold leading-none transition-colors duration-300 ${theme === 'dark' ? 'text-white' : 'text-slate-800'}`}>Welcome Back!</h2>
                  <p className={`text-xs mt-1 transition-colors duration-300 ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>Please login to your account</p>
                </div>

                <form onSubmit={handleSubmit} className="flex flex-col gap-3">
                  {error && (
                    <div className="p-2.5 text-xs font-semibold text-red-600 bg-red-50 border border-red-200 rounded-xl">
                      {error}
                    </div>
                  )}

                  {/* Email field (Username) */}
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <UserIcon size={16} />
                    </span>
                    <input
                      type="email"
                      required
                      placeholder="Username"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className={`w-full pl-10 pr-4 py-2 border rounded-xl text-sm transition-colors duration-300 ${theme === 'dark' ? 'bg-slate-800/50 border-slate-700 text-white focus:border-teal-400 focus:bg-slate-800' : 'bg-slate-50/50 border-slate-200 text-slate-800 focus:border-teal-600 focus:bg-white'}`}
                    />
                  </div>

                  {/* Password field */}
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <Lock size={16} />
                    </span>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      placeholder="Password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className={`w-full pl-10 pr-10 py-2 border rounded-xl text-sm transition-colors duration-300 ${theme === 'dark' ? 'bg-slate-800/50 border-slate-700 text-white focus:border-teal-400 focus:bg-slate-800' : 'bg-slate-50/50 border-slate-200 text-slate-800 focus:border-teal-600 focus:bg-white'}`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600"
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>

                  {/* Checkbox and Forgot Password */}
                  <div className="flex items-center justify-between text-[11px] md:text-xs">
                    <label className={`flex items-center gap-1.5 cursor-pointer ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                      />
                      Remember me
                    </label>
                    <Link to="#" className={`font-semibold hover:underline ${theme === 'dark' ? 'text-teal-400' : 'text-teal-700'}`}>
                      Forgot Password?
                    </Link>
                  </div>

                  {/* Submit button */}
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-2.5 rounded-xl text-sm font-bold text-white bg-[#0f766e] hover:bg-[#0d9488] active:scale-[0.98] disabled:scale-100 disabled:opacity-50 transition-all flex items-center justify-center gap-2 mt-1 shadow shadow-teal-900/10"
                  >
                    {loading ? (
                      <>
                        <Loader2 size={16} className="animate-spin" />
                        Logging in...
                      </>
                    ) : (
                      <>
                        <LogIn size={16} />
                        Login
                      </>
                    )}
                  </button>
                </form>


                <div className="mt-3.5 text-center text-xs text-slate-500">
                  New here?{' '}
                  <Link to="/register" className="font-bold text-teal-700 hover:underline">
                    Create an account
                  </Link>
                </div>
              </div>

              {/* Bottom illustrations */}
              <div className="absolute bottom-0 left-0 right-0 h-16 pointer-events-none z-0">
                <svg viewBox="0 0 600 80" className="w-full h-full text-teal-700/10" preserveAspectRatio="none">
                  {/* Hills */}
                  <path d="M0,80 Q100,40 250,70 T600,60 L600,80 L0,80 Z" fill="#ccfbf1" opacity="0.6" />
                  <path d="M0,80 Q150,55 350,75 T600,65 L600,80 L0,80 Z" fill="#99f6e4" opacity="0.4" />

                  {/* Micro skyline */}
                  <g fill="#2dd4bf" opacity="0.15" transform="translate(15, 30)">
                    <rect x="0" y="20" width="8" height="30" />
                    <rect x="10" y="10" width="12" height="40" />
                    <rect x="24" y="18" width="6" height="32" />
                    <rect x="32" y="25" width="14" height="25" />
                  </g>

                  {/* Mini wind turbines */}
                  <g transform="translate(180, 25)" stroke="#94a3b8" strokeWidth="1" fill="none">
                    <line x1="0" y1="35" x2="0" y2="0" />
                    <circle cx="0" cy="0" r="1.5" fill="#94a3b8" />
                    <g className="animate-[spin_4s_linear_infinite]" style={{ transformOrigin: '0px 0px' }}>
                      <line x1="0" y1="0" x2="0" y2="-12" />
                      <line x1="0" y1="0" x2="10" y2="6" />
                      <line x1="0" y1="0" x2="-10" y2="6" />
                    </g>
                  </g>
                  <g transform="translate(210, 15)" stroke="#cbd5e1" strokeWidth="0.8" fill="none">
                    <line x1="0" y1="45" x2="0" y2="0" />
                    <circle cx="0" cy="0" r="1" fill="#cbd5e1" />
                    <g className="animate-[spin_6s_linear_infinite]" style={{ transformOrigin: '0px 0px' }}>
                      <line x1="0" y1="0" x2="0" y2="-15" />
                      <line x1="0" y1="0" x2="13" y2="7.5" />
                      <line x1="0" y1="0" x2="-13" y2="7.5" />
                    </g>
                  </g>
                </svg>
              </div>
            </div>
          </div>

          {/* RIGHT PANEL: Specifications & Barcode */}
          <div className="w-full md:w-[25%] flex flex-col justify-between p-4 md:p-6 gap-6">
            <div className="flex flex-col gap-4">
              <div>
                <h2 className="text-base md:text-lg font-black tracking-tight text-slate-800 leading-none">SMART</h2>
                <h2 className="text-base md:text-lg font-black tracking-tight text-slate-800 leading-none">ENERGY</h2>
                <h2 className="text-base md:text-lg font-black tracking-tight text-slate-800 leading-none">METER</h2>
              </div>

              <div className="w-full h-[2px] bg-slate-300"></div>

              <table className="text-[10px] md:text-xs text-slate-600 font-semibold border-collapse">
                <tbody>
                  <tr>
                    <td className="py-1 pr-2 text-slate-500 font-normal">Model:</td>
                    <td className="py-1">EMTR-2024</td>
                  </tr>
                  <tr>
                    <td className="py-1 pr-2 text-slate-500 font-normal">Voltage:</td>
                    <td className="py-1">230V</td>
                  </tr>
                  <tr>
                    <td className="py-1 pr-2 text-slate-500 font-normal">Frequency:</td>
                    <td className="py-1">50Hz</td>
                  </tr>
                  <tr>
                    <td className="py-1 pr-2 text-slate-500 font-normal">Class:</td>
                    <td className="py-1">1.0</td>
                  </tr>
                  <tr>
                    <td className="py-1 pr-2 text-slate-500 font-normal">Constant:</td>
                    <td className="py-1">3200 imp/kWh</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="flex flex-col items-center gap-1.5">
              {/* CSS Barcode */}
              <div className="flex gap-[2px] h-10 items-end bg-white px-2 py-1 border border-slate-300 rounded shadow-sm">
                <div className="w-[3px] h-full bg-slate-900"></div>
                <div className="w-[1px] h-full bg-slate-900"></div>
                <div className="w-[2px] h-full bg-slate-900"></div>
                <div className="w-[4px] h-full bg-slate-900"></div>
                <div className="w-[1px] h-full bg-slate-900"></div>
                <div className="w-[3px] h-full bg-slate-900"></div>
                <div className="w-[2px] h-full bg-slate-900"></div>
                <div className="w-[1px] h-full bg-slate-900"></div>
                <div className="w-[4px] h-full bg-slate-900"></div>
                <div className="w-[2px] h-full bg-slate-900"></div>
                <div className="w-[1px] h-full bg-slate-900"></div>
                <div className="w-[3px] h-full bg-slate-900"></div>
                <div className="w-[1px] h-full bg-slate-900"></div>
                <div className="w-[2px] h-full bg-slate-900"></div>
                <div className="w-[4px] h-full bg-slate-900"></div>
                <div className="w-[1px] h-full bg-slate-900"></div>
                <div className="w-[3px] h-full bg-slate-900"></div>
                <div className="w-[2px] h-full bg-slate-900"></div>
                <div className="w-[1px] h-full bg-slate-900"></div>
                <div className="w-[3px] h-full bg-slate-900"></div>
              </div>
              <span className="text-[10px] text-slate-500 font-mono tracking-widest leading-none">S/N: 2024-00123456</span>
            </div>
          </div>
        </div>

        {/* Outer conduits (bottom) */}
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 flex gap-4 w-48 h-12 z-0">
          <div className="w-8 h-full bg-neutral-800 border-x-4 border-neutral-900 rounded-t shadow-lg"></div>
          <div className="w-8 h-full bg-neutral-800 border-x-4 border-neutral-900 rounded-t shadow-lg"></div>
          <div className="w-8 h-full bg-neutral-800 border-x-4 border-neutral-900 rounded-t shadow-lg"></div>
        </div>
      </div>
      <TransitionOverlay phase={transitionPhase} />
    </>
  );
};

export const Register = () => {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [houseNumber, setHouseNumber] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [transitionPhase, setTransitionPhase] = useState('idle');
  const timeoutRefs = useRef([]);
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
    return () => {
      timeoutRefs.current.forEach(clearTimeout);
    };
  }, []);

  const getCardStyle = () => {
    if (transitionPhase === 'pulling') {
      return {
        transform: 'scale(0.94) perspective(1200px) translateZ(-80px)',
        opacity: 0.6,
        transition: 'transform 0.6s cubic-bezier(0.4, 0.0, 1.0, 1.0), opacity 0.6s cubic-bezier(0.4, 0.0, 1.0, 1.0)',
      };
    }
    if (transitionPhase === 'rushing' || transitionPhase === 'arriving' || transitionPhase === 'done') {
      return {
        transform: 'scale(0.7) perspective(1200px) translateZ(-400px)',
        opacity: 0,
        transition: 'transform 0.9s ease-in, opacity 0.9s ease-in',
      };
    }
    return {
      transform: 'scale(1) perspective(1200px) translateZ(0px)',
      opacity: 1,
      transition: 'all 1s cubic-bezier(0.34, 1.56, 0.64, 1)',
    };
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name || !email || !password) {
      setError('Please fill in all required fields.');
      return;
    }

    if (name.length < 2 || name.length > 100) {
      setError('Name must be between 2 and 100 characters.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const loggedUser = await register(name, email, password, houseNumber);
      
      // Phase 1: pulling (0s -> 0.6s)
      setTransitionPhase('pulling');
      
      // Phase 2: rushing (0.6s -> 1.8s)
      const t1 = setTimeout(() => {
        setTransitionPhase('rushing');
      }, 600);
      timeoutRefs.current.push(t1);

      // Call navigate('/dashboard') inside Rushing (at 1.5s total time)
      const t2 = setTimeout(() => {
        if (loggedUser?.role === 'admin') {
          navigate('/admin');
        } else {
          navigate('/dashboard');
        }
      }, 1500);
      timeoutRefs.current.push(t2);

      // Phase 3: arriving (1.8s -> 2.8s)
      const t3 = setTimeout(() => {
        setTransitionPhase('arriving');
      }, 1800);
      timeoutRefs.current.push(t3);

      // Phase 4: done (2.8s)
      const t4 = setTimeout(() => {
        setTransitionPhase('done');
      }, 2800);
      timeoutRefs.current.push(t4);

    } catch (err) {
      setError(err.message || 'Registration failed');
      setLoading(false);
    }
  };

  return (
    <>
      <style>{`
        @keyframes entranceZoomOut {
          0% {
            transform: scale(1.8);
            opacity: 0;
          }
          100% {
            transform: scale(1);
            opacity: 1;
          }
        }
        @keyframes exitZoomIn {
          0% {
            transform: scale(1);
            opacity: 1;
          }
          100% {
            transform: scale(1.8);
            opacity: 0;
          }
        }
        .animate-entrance {
          animation: entranceZoomOut 0.7s ease-out forwards;
          transform-origin: center center;
        }
        .animate-exit {
          animation: exitZoomIn 0.7s ease-in forwards;
          transform-origin: center center;
        }
      `}</style>
      <div
        className={`min-h-screen w-full overflow-hidden flex items-center justify-center py-12 px-4 relative select-none ${transitionPhase !== 'idle' ? 'animate-exit' : 'animate-entrance'}`}
        style={{
          backgroundColor: theme === 'dark' ? '#0f172a' : '#cbd5e1',
          backgroundImage: theme === 'dark'
            ? 'linear-gradient(#1e293b 1px, transparent 1px), linear-gradient(90deg, #1e293b 1px, transparent 1px)'
            : 'linear-gradient(#94a3b8 1px, transparent 1px), linear-gradient(90deg, #94a3b8 1px, transparent 1px)',
          backgroundSize: '80px 80px',
          backgroundPosition: 'center center',
          transition: 'background-color 0.3s ease'
        }}
      >
        {/* Floating Theme Toggle */}
        <div className="absolute top-4 right-4 z-50 flex items-center bg-slate-800/80 backdrop-blur border border-slate-700 rounded-full p-1 select-none shadow-lg transition-all">
          <button
            onClick={() => setTheme('light')}
            className={`p-1.5 rounded-full transition-all duration-200 flex items-center justify-center ${
              theme === 'light'
                ? 'bg-[#0f766e] text-white shadow-[0_0_8px_rgba(15,118,110,0.3)]'
                : 'text-slate-400 hover:text-slate-200'
            }`}
            title="Light Theme"
          >
            <Sun size={14} />
          </button>
          <button
            onClick={() => setTheme('dark')}
            className={`p-1.5 rounded-full transition-all duration-200 flex items-center justify-center ${
              theme === 'dark'
                ? 'bg-[#0f766e] text-white shadow-[0_0_8px_rgba(15,118,110,0.3)]'
                : 'text-slate-400 hover:text-slate-200'
            }`}
            title="Dark Theme"
          >
            <Moon size={14} />
          </button>
        </div>

        {/* Outer mounting brackets (top) */}
        <div className="absolute top-4 left-1/2 -translate-x-1/2 w-28 h-6 bg-slate-700 rounded-t-lg border-t-2 border-slate-500 shadow-lg flex items-center justify-around px-4">
          <div className="w-3 h-3 rounded-full bg-slate-900 border border-slate-600 flex items-center justify-center">
            <div className="w-1.5 h-0.5 bg-slate-500 rotate-45"></div>
          </div>
          <div className="w-3 h-3 rounded-full bg-slate-900 border border-slate-600 flex items-center justify-center">
            <div className="w-1.5 h-0.5 bg-slate-500 -rotate-45"></div>
          </div>
        </div>

        {/* Main Electric Meter Container */}
        <div
          className={`w-full max-w-[1050px] border-[6px] rounded-[36px] shadow-2xl p-6 md:p-8 flex flex-col md:flex-row gap-6 relative transition-all duration-300 ${
            theme === 'dark' ? 'bg-[#1a202c] border-slate-700' : 'bg-[#e2e8f0] border-[#cbd5e1]'
          }`}
          style={{
            transformOrigin: 'center center',
            boxShadow: theme === 'dark'
              ? 'inset 0 4px 6px rgba(255, 255, 255, 0.05), 0 25px 50px -12px rgba(0, 0, 0, 0.7)'
              : 'inset 0 4px 6px rgba(255, 255, 255, 0.6), 0 25px 50px -12px rgba(0, 0, 0, 0.5)',
            ...getCardStyle()
          }}
        >
          {/* Metal screws at 4 corners of the casing */}
          {/* Top Left */}
          <div className="absolute top-4 left-4 w-7 h-7 rounded-full bg-gradient-to-br from-slate-300 to-slate-500 border border-slate-600 flex items-center justify-center shadow-md">
            <div className="w-full h-full rounded-full flex items-center justify-center relative">
              <div className="w-4 h-1 bg-slate-700 absolute"></div>
              <div className="w-1 h-4 bg-slate-700 absolute"></div>
            </div>
          </div>
          {/* Top Right */}
          <div className="absolute top-4 right-4 w-7 h-7 rounded-full bg-gradient-to-br from-slate-300 to-slate-500 border border-slate-600 flex items-center justify-center shadow-md">
            <div className="w-full h-full rounded-full flex items-center justify-center relative">
              <div className="w-4 h-1 bg-slate-700 absolute rotate-45"></div>
              <div className="w-1 h-4 bg-slate-700 absolute rotate-45"></div>
            </div>
          </div>
          {/* Bottom Left */}
          <div className="absolute bottom-4 left-4 w-7 h-7 rounded-full bg-gradient-to-br from-slate-300 to-slate-500 border border-slate-600 flex items-center justify-center shadow-md">
            <div className="w-full h-full rounded-full flex items-center justify-center relative">
              <div className="w-4 h-1 bg-slate-700 absolute -rotate-12"></div>
              <div className="w-1 h-4 bg-slate-700 absolute -rotate-12"></div>
            </div>
          </div>
          {/* Bottom Right */}
          <div className="absolute bottom-4 right-4 w-7 h-7 rounded-full bg-gradient-to-br from-slate-300 to-slate-500 border border-slate-600 flex items-center justify-center shadow-md">
            <div className="w-full h-full rounded-full flex items-center justify-center relative">
              <div className="w-4 h-1 bg-slate-700 absolute rotate-[75deg]"></div>
              <div className="w-1 h-4 bg-slate-700 absolute rotate-[75deg]"></div>
            </div>
          </div>

          {/* LEFT PANEL: Warning Symbol & Vents */}
          <div className="w-full md:w-[15%] flex flex-col items-center justify-between py-8 border-b-2 md:border-b-0 md:border-r-2 border-slate-300/80 gap-6">
            {/* Warning sign */}
            <div className="flex flex-col items-center">
              <svg viewBox="0 0 100 100" className="w-16 h-16 drop-shadow-md">
                <polygon points="50,12 90,85 10,85" fill="#eab308" stroke="#1e293b" strokeWidth="6" strokeLinejoin="round" />
                <path d="M50,30 L42,56 L53,56 L47,78 L63,48 L50,48 Z" fill="#1e293b" />
              </svg>
            </div>

            {/* 3 Vertical vents */}
            <div className="flex justify-center gap-1.5 w-full">
              <div className="w-3.5 h-16 bg-[#1e293b] rounded-full shadow-inner border border-slate-400/40"></div>
              <div className="w-3.5 h-16 bg-[#1e293b] rounded-full shadow-inner border border-slate-400/40"></div>
              <div className="w-3.5 h-16 bg-[#1e293b] rounded-full shadow-inner border border-slate-400/40"></div>
            </div>

            {/* 5 Horizontal lines */}
            <div className="flex flex-col gap-1.5 w-12">
              <div className="h-1 bg-slate-400 rounded-full w-full"></div>
              <div className="h-1 bg-slate-400 rounded-full w-full"></div>
              <div className="h-1 bg-slate-400 rounded-full w-full"></div>
              <div className="h-1 bg-slate-400 rounded-full w-full"></div>
              <div className="h-1 bg-slate-400 rounded-full w-full"></div>
            </div>
          </div>

          {/* MIDDLE SECTION: Screen / LCD Display */}
          <div className={`flex-1 p-2 md:p-3 rounded-[24px] shadow-inner border-4 flex flex-col min-h-[480px] transition-colors duration-300 ${theme === 'dark' ? 'bg-[#0a0f1d] border-slate-700' : 'bg-[#0f172a] border-slate-400/60'}`}>
            <div className={`flex-1 rounded-[18px] p-4 md:p-6 flex flex-col justify-between overflow-hidden relative border transition-colors duration-300 ${theme === 'dark' ? 'bg-[#070a13] border-slate-800' : 'bg-[#f0f4f8] border-slate-800'}`}>
              {/* Screen Header */}
              <div className={`flex items-center justify-between border-b pb-3 z-10 transition-colors duration-300 ${theme === 'dark' ? 'border-slate-800' : 'border-slate-200'}`}>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#0d9488] flex items-center justify-center text-white shadow shadow-teal-700/20">
                    <svg viewBox="0 0 24 24" className="w-6 h-6 fill-current">
                      <path d="M13,2 L4,14 L12,14 L11,22 L20,10 L12,10 L13,2 Z" />
                    </svg>
                  </div>
                  <div>
                    <h1 className={`text-base md:text-lg font-black tracking-tight leading-none transition-colors duration-300 ${theme === 'dark' ? 'text-white' : 'text-slate-800'}`}>ELECTRIC METER</h1>
                    <p className={`text-[9px] md:text-xs font-medium transition-colors duration-300 ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>Smart Connections. Better Tomorrow.</p>
                  </div>
                </div>

                {/* Power lines & tower SVG illustration */}
                <div className="hidden sm:block">
                  <svg viewBox="0 0 160 60" className={`w-28 h-10 transition-colors duration-300 ${theme === 'dark' ? 'text-teal-500/30' : 'text-teal-600/70'}`}>
                    {/* Hills */}
                    <path d="M0,60 Q40,40 80,55 T160,50 L160,60 L0,60 Z" fill={theme === 'dark' ? '#070a13' : '#e2e8f0'} />
                    {/* Tower 1 */}
                    <g transform="translate(90, 10) scale(0.4)" stroke="currentColor" strokeWidth="2.5" fill="none">
                      <line x1="20" y1="80" x2="35" y2="10" />
                      <line x1="50" y1="80" x2="35" y2="10" />
                      <line x1="20" y1="80" x2="50" y2="80" />
                      <line x1="27" y1="45" x2="43" y2="45" />
                      <line x1="31" y1="25" x2="39" y2="25" />
                      <line x1="10" y1="30" x2="60" y2="30" />
                      <line x1="15" y1="50" x2="55" y2="50" />
                    </g>
                    {/* Tower 2 */}
                    <g transform="translate(125, 2) scale(0.55)" stroke="currentColor" strokeWidth="2.5" fill="none">
                      <line x1="20" y1="80" x2="35" y2="10" />
                      <line x1="50" y1="80" x2="35" y2="10" />
                      <line x1="20" y1="80" x2="50" y2="80" />
                      <line x1="27" y1="45" x2="43" y2="45" />
                      <line x1="31" y1="25" x2="39" y2="25" />
                      <line x1="10" y1="30" x2="60" y2="30" />
                      <line x1="15" y1="50" x2="55" y2="50" />
                    </g>
                  </svg>
                </div>
              </div>

              {/* Form Card */}
              <div className={`rounded-2xl shadow-sm border p-4 md:p-5 my-3 z-10 flex-1 flex flex-col justify-center transition-colors duration-300 ${theme === 'dark' ? 'bg-[#111827] border-slate-800' : 'bg-white border-slate-100'}`}>
                <div className="text-center mb-3">
                  <h2 className={`text-lg md:text-xl font-bold leading-none transition-colors duration-300 ${theme === 'dark' ? 'text-white' : 'text-slate-800'}`}>Create Account</h2>
                  <p className={`text-[11px] mt-1 transition-colors duration-300 ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>Set up your dashboard to track readings</p>
                </div>

                <form onSubmit={handleSubmit} className="flex flex-col gap-2.5">
                  {error && (
                    <div className="p-2 text-[11px] font-semibold text-red-600 bg-red-50 border border-red-200 rounded-xl">
                      {error}
                    </div>
                  )}

                  {/* Full Name */}
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                      <UserIcon size={14} />
                    </span>
                    <input
                      type="text"
                      required
                      placeholder="Full Name *"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className={`w-full pl-9 pr-3 py-1.5 border rounded-xl text-xs transition-colors duration-300 ${theme === 'dark' ? 'bg-slate-800/50 border-slate-700 text-white focus:border-teal-400 focus:bg-slate-800' : 'bg-slate-50/50 border-slate-200 text-slate-800 focus:border-teal-600 focus:bg-white'}`}
                    />
                  </div>

                  {/* Email Address */}
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                      <Mail size={14} />
                    </span>
                    <input
                      type="email"
                      required
                      placeholder="Email Address *"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className={`w-full pl-9 pr-3 py-1.5 border rounded-xl text-xs transition-colors duration-300 ${theme === 'dark' ? 'bg-slate-800/50 border-slate-700 text-white focus:border-teal-400 focus:bg-slate-800' : 'bg-slate-50/50 border-slate-200 text-slate-800 focus:border-teal-600 focus:bg-white'}`}
                    />
                  </div>

                  {/* House Number */}
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                      <Home size={14} />
                    </span>
                    <input
                      type="text"
                      placeholder="House Number / Name (Optional)"
                      value={houseNumber}
                      onChange={(e) => setHouseNumber(e.target.value)}
                      className={`w-full pl-9 pr-3 py-1.5 border rounded-xl text-xs transition-colors duration-300 ${theme === 'dark' ? 'bg-slate-800/50 border-slate-700 text-white focus:border-teal-400 focus:bg-slate-800' : 'bg-slate-50/50 border-slate-200 text-slate-800 focus:border-teal-600 focus:bg-white'}`}
                    />
                  </div>

                  {/* Password */}
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                      <Lock size={14} />
                    </span>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      placeholder="Password *"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className={`w-full pl-9 pr-9 py-1.5 border rounded-xl text-xs transition-colors duration-300 ${theme === 'dark' ? 'bg-slate-800/50 border-slate-700 text-white focus:border-teal-400 focus:bg-slate-800' : 'bg-slate-50/50 border-slate-200 text-slate-800 focus:border-teal-600 focus:bg-white'}`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600"
                    >
                      {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                  </div>

                  {/* Submit Button */}
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-2 rounded-xl text-xs font-bold text-white bg-[#0f766e] hover:bg-[#0d9488] active:scale-[0.98] disabled:scale-100 disabled:opacity-50 transition-all flex items-center justify-center gap-1.5 mt-1 shadow shadow-teal-900/10"
                  >
                    {loading ? (
                      <>
                        <Loader2 size={14} className="animate-spin" />
                        Creating Account...
                      </>
                    ) : (
                      <>
                        Create Account
                        <ArrowRight size={14} />
                      </>
                    )}
                  </button>
                </form>

                <div className="mt-3 text-center text-xs text-slate-500">
                  Already have an account?{' '}
                  <Link to="/login" className="font-bold text-teal-700 hover:underline">
                    Log in
                  </Link>
                </div>
              </div>

              {/* Bottom illustrations */}
              <div className="absolute bottom-0 left-0 right-0 h-16 pointer-events-none z-0">
                <svg viewBox="0 0 600 80" className="w-full h-full text-teal-700/10" preserveAspectRatio="none">
                  {/* Hills */}
                  <path d="M0,80 Q100,40 250,70 T600,60 L600,80 L0,80 Z" fill="#ccfbf1" opacity="0.6" />
                  <path d="M0,80 Q150,55 350,75 T600,65 L600,80 L0,80 Z" fill="#99f6e4" opacity="0.4" />

                  {/* Micro skyline */}
                  <g fill="#2dd4bf" opacity="0.15" transform="translate(15, 30)">
                    <rect x="0" y="20" width="8" height="30" />
                    <rect x="10" y="10" width="12" height="40" />
                    <rect x="24" y="18" width="6" height="32" />
                    <rect x="32" y="25" width="14" height="25" />
                  </g>

                  {/* Mini wind turbines */}
                  <g transform="translate(180, 25)" stroke="#94a3b8" strokeWidth="1" fill="none">
                    <line x1="0" y1="35" x2="0" y2="0" />
                    <circle cx="0" cy="0" r="1.5" fill="#94a3b8" />
                    <g className="animate-[spin_4s_linear_infinite]" style={{ transformOrigin: '0px 0px' }}>
                      <line x1="0" y1="0" x2="0" y2="-12" />
                      <line x1="0" y1="0" x2="10" y2="6" />
                      <line x1="0" y1="0" x2="-10" y2="6" />
                    </g>
                  </g>
                  <g transform="translate(210, 15)" stroke="#cbd5e1" strokeWidth="0.8" fill="none">
                    <line x1="0" y1="45" x2="0" y2="0" />
                    <circle cx="0" cy="0" r="1" fill="#cbd5e1" />
                    <g className="animate-[spin_6s_linear_infinite]" style={{ transformOrigin: '0px 0px' }}>
                      <line x1="0" y1="0" x2="0" y2="-15" />
                      <line x1="0" y1="0" x2="13" y2="7.5" />
                      <line x1="0" y1="0" x2="-13" y2="7.5" />
                    </g>
                  </g>
                </svg>
              </div>
            </div>
          </div>

          {/* RIGHT PANEL: Specifications & Barcode */}
          <div className="w-full md:w-[25%] flex flex-col justify-between p-4 md:p-6 gap-6">
            <div className="flex flex-col gap-4">
              <div>
                <h2 className="text-base md:text-lg font-black tracking-tight text-slate-800 leading-none">SMART</h2>
                <h2 className="text-base md:text-lg font-black tracking-tight text-slate-800 leading-none">ENERGY</h2>
                <h2 className="text-base md:text-lg font-black tracking-tight text-slate-800 leading-none">METER</h2>
              </div>

              <div className="w-full h-[2px] bg-slate-300"></div>

              <table className="text-[10px] md:text-xs text-slate-600 font-semibold border-collapse">
                <tbody>
                  <tr>
                    <td className="py-1 pr-2 text-slate-500 font-normal">Model:</td>
                    <td className="py-1">EMTR-2024</td>
                  </tr>
                  <tr>
                    <td className="py-1 pr-2 text-slate-500 font-normal">Voltage:</td>
                    <td className="py-1">230V</td>
                  </tr>
                  <tr>
                    <td className="py-1 pr-2 text-slate-500 font-normal">Frequency:</td>
                    <td className="py-1">50Hz</td>
                  </tr>
                  <tr>
                    <td className="py-1 pr-2 text-slate-500 font-normal">Class:</td>
                    <td className="py-1">1.0</td>
                  </tr>
                  <tr>
                    <td className="py-1 pr-2 text-slate-500 font-normal">Constant:</td>
                    <td className="py-1">3200 imp/kWh</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="flex flex-col items-center gap-1.5">
              {/* CSS Barcode */}
              <div className="flex gap-[2px] h-10 items-end bg-white px-2 py-1 border border-slate-300 rounded shadow-sm">
                <div className="w-[3px] h-full bg-slate-900"></div>
                <div className="w-[1px] h-full bg-slate-900"></div>
                <div className="w-[2px] h-full bg-slate-900"></div>
                <div className="w-[4px] h-full bg-slate-900"></div>
                <div className="w-[1px] h-full bg-slate-900"></div>
                <div className="w-[3px] h-full bg-slate-900"></div>
                <div className="w-[2px] h-full bg-slate-900"></div>
                <div className="w-[1px] h-full bg-slate-900"></div>
                <div className="w-[4px] h-full bg-slate-900"></div>
                <div className="w-[2px] h-full bg-slate-900"></div>
                <div className="w-[1px] h-full bg-slate-900"></div>
                <div className="w-[3px] h-full bg-slate-900"></div>
                <div className="w-[1px] h-full bg-slate-900"></div>
                <div className="w-[2px] h-full bg-slate-900"></div>
                <div className="w-[4px] h-full bg-slate-900"></div>
                <div className="w-[1px] h-full bg-slate-900"></div>
                <div className="w-[3px] h-full bg-slate-900"></div>
                <div className="w-[2px] h-full bg-slate-900"></div>
                <div className="w-[1px] h-full bg-slate-900"></div>
                <div className="w-[3px] h-full bg-slate-900"></div>
              </div>
              <span className="text-[10px] text-slate-500 font-mono tracking-widest leading-none">S/N: 2024-00123456</span>
            </div>
          </div>
        </div>

        {/* Outer conduits (bottom) */}
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 flex gap-4 w-48 h-12 z-0">
          <div className="w-8 h-full bg-neutral-800 border-x-4 border-neutral-900 rounded-t shadow-lg"></div>
          <div className="w-8 h-full bg-neutral-800 border-x-4 border-neutral-900 rounded-t shadow-lg"></div>
          <div className="w-8 h-full bg-neutral-800 border-x-4 border-neutral-900 rounded-t shadow-lg"></div>
        </div>
      </div>
      <TransitionOverlay phase={transitionPhase} />
    </>
  );
};
