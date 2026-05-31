import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Zap, Mail, Lock, User as UserIcon, Home, Loader2, ArrowRight } from 'lucide-react';

export const Login = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please fill in all fields.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Invalid credentials');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center py-10 px-4 circuit-bg relative">
      {/* Ambient glow */}
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full opacity-20 pointer-events-none" 
        style={{ background: 'radial-gradient(circle, rgba(0,255,136,0.15) 0%, transparent 70%)' }} 
      />
      
      <div className="w-full max-w-md relative z-10 animate-slide-up">
        {/* Meter LCD Header */}
        <div className="flex flex-col items-center mb-6 gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center glow-green"
              style={{ background: 'linear-gradient(135deg, #00ff88, #00cc6a)' }}>
              <Zap size={20} className="text-meter-black fill-current" />
            </div>
            <span className="font-orbitron text-lg font-bold text-meter-green text-glow-green tracking-wider">
              ELECTRACK
            </span>
          </div>
          
          {/* LCD Welcome Display */}
          <div className="lcd-display rounded-lg px-6 py-2 border border-meter-green/25 animate-lcd-flicker shadow-[inset_0_0_10px_rgba(0,255,136,0.15),0_0_15px_rgba(0,255,136,0.05)]">
            <span className="text-sm font-bold tracking-[0.25em]">WELCOME</span>
          </div>
        </div>

        {/* Login Card */}
        <div className="glass-panel rounded-2xl p-8 border border-meter-border/50 relative overflow-hidden"
          style={{ boxShadow: '0 0 30px rgba(0,255,136,0.05)' }}>
          
          {/* Subtle green top border accent */}
          <div className="absolute top-0 left-0 right-0 h-[2px]"
            style={{ background: 'linear-gradient(90deg, transparent, #00ff88, transparent)' }} />

          <div className="text-center">
            <h2 className="text-2xl font-bold tracking-tight text-white">
              Welcome back
            </h2>
            <p className="text-xs text-meter-text-dim mt-1.5 max-w-[280px] mx-auto">
              Log in to monitor your monthly electricity consumption and subsidy cap
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-4">
            {error && (
              <div className="p-3 text-xs font-semibold text-meter-red bg-red-950/20 border border-red-900/30 rounded-xl">
                {error}
              </div>
            )}

            <div>
              <label className="text-xs font-bold text-meter-text-dim uppercase tracking-wider block mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <input
                  type="email"
                  required
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="meter-input pl-10"
                />
                <Mail size={16} className="absolute left-3.5 top-3.5 text-meter-text-dim" />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-meter-text-dim uppercase tracking-wider block mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="meter-input pl-10"
                />
                <Lock size={16} className="absolute left-3.5 top-3.5 text-meter-text-dim" />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="meter-btn-primary w-full flex items-center justify-center gap-2 mt-2"
            >
              {loading ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Signing in...
                </>
              ) : (
                <>
                  Sign In
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>

          <div className="mt-6 text-center text-xs text-meter-text-dim">
            New to ElecTrack?{' '}
            <Link to="/register" className="font-bold text-meter-green hover:underline">
              Create an account
            </Link>
          </div>
        </div>

        {/* Back to Meter link */}
        <div className="mt-4 text-center">
          <Link to="/" className="text-xs text-meter-text-dim hover:text-meter-green transition-colors">
            ← Back to Meter
          </Link>
        </div>
      </div>
    </div>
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
      await register(name, email, password, houseNumber);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center py-10 px-4 circuit-bg relative">
      {/* Ambient glow */}
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full opacity-20 pointer-events-none" 
        style={{ background: 'radial-gradient(circle, rgba(0,255,136,0.15) 0%, transparent 70%)' }} 
      />

      <div className="w-full max-w-md relative z-10 animate-slide-up">
        {/* Meter LCD Header */}
        <div className="flex flex-col items-center mb-6 gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center glow-green"
              style={{ background: 'linear-gradient(135deg, #00ff88, #00cc6a)' }}>
              <Zap size={20} className="text-meter-black fill-current" />
            </div>
            <span className="font-orbitron text-lg font-bold text-meter-green text-glow-green tracking-wider">
              ELECTRACK
            </span>
          </div>
          
          {/* LCD New User Display */}
          <div className="lcd-display rounded-lg px-6 py-2 border border-meter-green/25 animate-lcd-flicker shadow-[inset_0_0_10px_rgba(0,255,136,0.15),0_0_15px_rgba(0,255,136,0.05)]">
            <span className="text-sm font-bold tracking-[0.25em]">NEW USER</span>
          </div>
        </div>

        {/* Register Card */}
        <div className="glass-panel rounded-2xl p-8 border border-meter-border/50 relative overflow-hidden"
          style={{ boxShadow: '0 0 30px rgba(0,255,136,0.05)' }}>
          
          {/* Subtle green top border accent */}
          <div className="absolute top-0 left-0 right-0 h-[2px]"
            style={{ background: 'linear-gradient(90deg, transparent, #00ff88, transparent)' }} />

          <div className="text-center">
            <h2 className="text-2xl font-bold tracking-tight text-white">
              Create Account
            </h2>
            <p className="text-xs text-meter-text-dim mt-1.5 max-w-[280px] mx-auto">
              Set up your dashboard to track daily readings and save on power bills
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
            {error && (
              <div className="p-3 text-xs font-semibold text-meter-red bg-red-950/20 border border-red-900/30 rounded-xl">
                {error}
              </div>
            )}

            <div>
              <label className="text-xs font-bold text-meter-text-dim uppercase tracking-wider block mb-1.5">
                Full Name *
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  placeholder="Jane Doe"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="meter-input pl-10"
                />
                <UserIcon size={16} className="absolute left-3.5 top-3.5 text-meter-text-dim" />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-meter-text-dim uppercase tracking-wider block mb-1.5">
                Email Address *
              </label>
              <div className="relative">
                <input
                  type="email"
                  required
                  placeholder="jane@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="meter-input pl-10"
                />
                <Mail size={16} className="absolute left-3.5 top-3.5 text-meter-text-dim" />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-meter-text-dim uppercase tracking-wider block mb-1.5">
                House Number / Name (Optional)
              </label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="e.g. House 108"
                  value={houseNumber}
                  onChange={(e) => setHouseNumber(e.target.value)}
                  className="meter-input pl-10"
                />
                <Home size={16} className="absolute left-3.5 top-3.5 text-meter-text-dim" />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-meter-text-dim uppercase tracking-wider block mb-1.5">
                Password *
              </label>
              <div className="relative">
                <input
                  type="password"
                  required
                  placeholder="Min 6 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="meter-input pl-10"
                />
                <Lock size={16} className="absolute left-3.5 top-3.5 text-meter-text-dim" />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="meter-btn-primary w-full flex items-center justify-center gap-2 mt-2"
            >
              {loading ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Creating Account...
                </>
              ) : (
                <>
                  Create Account
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>

          <div className="mt-6 text-center text-xs text-meter-text-dim">
            Already have an account?{' '}
            <Link to="/login" className="font-bold text-meter-green hover:underline">
              Log in
            </Link>
          </div>
        </div>

        {/* Back to Meter link */}
        <div className="mt-4 text-center">
          <Link to="/" className="text-xs text-meter-text-dim hover:text-meter-green transition-colors">
            ← Back to Meter
          </Link>
        </div>
      </div>
    </div>
  );
};
