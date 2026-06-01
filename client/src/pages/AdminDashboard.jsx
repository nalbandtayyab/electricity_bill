import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import apiClient from '../api/client';
import { CreateUserModal } from '../components/CreateUserModal';
import { useAuth } from '../hooks/useAuth';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell
} from 'recharts';
import {
  Users,
  ShieldCheck,
  CalendarRange,
  Plus,
  UserCog,
  Trash2,
  Eye,
  Loader2,
  Activity,
  Zap,
  AlertTriangle,
  Trophy,
  Clock,
  UserPlus,
  Globe,
  Monitor,
  Smartphone
} from 'lucide-react';
import toast from 'react-hot-toast';

// ── Helper: Time Ago ──
const timeAgo = (dateStr) => {
  const now = new Date();
  const then = new Date(dateStr);
  const diffMs = now - then;
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHr = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHr / 24);

  if (diffSec < 60) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHr < 24) return `${diffHr}h ago`;
  if (diffDay < 7) return `${diffDay}d ago`;
  return then.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
};

// ── Helper: Parse User Agent ──
const parseDevice = (ua) => {
  if (!ua || ua === 'Unknown') return { type: 'Unknown', icon: Monitor };
  const lower = ua.toLowerCase();
  if (lower.includes('mobile') || lower.includes('android') || lower.includes('iphone')) {
    return { type: 'Mobile', icon: Smartphone };
  }
  return { type: 'Desktop', icon: Monitor };
};

// ── Custom Chart Tooltip ──
const CustomTooltip = ({ active, payload, label, suffix = '' }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-[#0d1117] border border-meter-border rounded-xl px-4 py-2.5 shadow-2xl">
        <p className="text-[10px] font-bold text-meter-text-dim uppercase tracking-wider mb-1">{label}</p>
        <p className="text-sm font-bold text-white font-lcd">
          {payload[0].value}{suffix}
        </p>
      </div>
    );
  }
  return null;
};

// ── Stat Card Component ──
const StatCard = ({ icon: Icon, label, value, color, glowColor, delay = 0 }) => (
  <div
    className="glass-panel p-5 rounded-2xl border border-meter-border flex items-center gap-4 relative overflow-hidden group transition-all duration-300 hover:scale-[1.02] hover:shadow-lg"
    style={{
      boxShadow: `0 0 15px ${glowColor}`,
      animationDelay: `${delay}ms`
    }}
  >
    <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-current to-transparent opacity-30 group-hover:opacity-60 transition-opacity duration-500" style={{ color }} />
    <div
      className="p-3.5 rounded-2xl border shadow-sm flex-shrink-0"
      style={{
        backgroundColor: `${color}15`,
        borderColor: `${color}30`,
        color
      }}
    >
      <Icon size={22} />
    </div>
    <div>
      <span className="text-xs font-bold text-meter-text-dim uppercase tracking-wider block">
        {label}
      </span>
      <strong className="text-2xl font-bold text-white font-lcd tracking-wide leading-none mt-1.5 block">
        {value}
      </strong>
    </div>
  </div>
);

export const AdminDashboard = () => {
  const { user: currentAdmin } = useAuth();
  const [users, setUsers] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const fetchUsers = async () => {
    try {
      const res = await apiClient.get('/admin/users');
      setUsers(res.data);
    } catch (err) {
      toast.error('Failed to load user directories.');
    }
  };

  const fetchAnalytics = async () => {
    try {
      const res = await apiClient.get('/admin/dashboard');
      setAnalytics(res.data);
    } catch (err) {
      toast.error('Failed to load dashboard analytics.');
    }
  };

  useEffect(() => {
    const loadAll = async () => {
      await Promise.all([fetchUsers(), fetchAnalytics()]);
      setLoading(false);
    };
    loadAll();
  }, []);

  const handleToggleRole = async (userId, uName) => {
    try {
      await apiClient.patch(`/admin/users/${userId}/role`);
      toast.success(`Role updated successfully for user ${uName}!`);
      fetchUsers();
      fetchAnalytics();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update user role.');
    }
  };

  const handleDeleteUser = async (userId, uName) => {
    if (window.confirm(`WARNING: Deleting "${uName}" will cascade delete all their billing periods and meter logs. This cannot be undone. Proceed?`)) {
      try {
        await apiClient.delete(`/admin/users/${userId}`);
        toast.success(`User "${uName}" deleted successfully.`);
        fetchUsers();
        fetchAnalytics();
      } catch (err) {
        toast.error('Failed to delete user.');
      }
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3">
        <Loader2 size={32} className="animate-spin text-meter-green" />
        <span className="text-sm font-bold font-orbitron text-meter-text-dim tracking-wider uppercase">
          Loading administration database...
        </span>
      </div>
    );
  }

  const overview = analytics?.overview || {};
  const userGrowth = analytics?.userGrowth || [];
  const readingActivity = analytics?.readingActivity || [];
  const recentSessions = analytics?.recentSessions || [];
  const recentUsers = analytics?.recentUsers || [];
  const topUsers = analytics?.topUsers || [];
  const visitsPerHour = analytics?.visitsPerHour || [];
  const osBreakdown = analytics?.osBreakdown || [];
  const browserBreakdown = analytics?.browserBreakdown || [];
  const deviceBreakdown = analytics?.deviceBreakdown || [];

  // Search filtering for directory table
  const filteredUsers = users.filter(
    u =>
      u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (u.houseNumber || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Rank colors for leaderboard
  const rankColors = ['#FFD700', '#C0C0C0', '#CD7F32', '#00ff88', '#00e5ff'];
  const rankLabels = ['🥇', '🥈', '🥉', '#4', '#5'];

  return (
    <div className="flex flex-col gap-6 animate-slide-up">
      {/* ── Header ── */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-xl md:text-2xl font-bold font-orbitron text-white text-glow-green">
            Admin Console
          </h2>
          <p className="text-xs md:text-sm text-meter-text-dim mt-1">
            Platform analytics, user activity monitoring, and system health overview
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="meter-btn-primary flex items-center gap-1.5"
        >
          <Plus size={16} />
          Create User
        </button>
      </div>

      {/* ════════════════════════════════════════════════
          SECTION 1: Overview Stats Grid (6 cards)
          ════════════════════════════════════════════════ */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 md:gap-4">
        <StatCard icon={Users} label="Total Users" value={overview.totalUsers || 0} color="#00ff88" glowColor="rgba(0,255,136,0.05)" delay={0} />
        <StatCard icon={ShieldCheck} label="Admins" value={overview.totalAdmins || 0} color="#00e5ff" glowColor="rgba(0,229,255,0.05)" delay={50} />
        <StatCard icon={CalendarRange} label="Periods" value={overview.totalPeriods || 0} color="#ffaa00" glowColor="rgba(255,170,0,0.05)" delay={100} />
        <StatCard icon={Activity} label="Readings" value={overview.totalReadings || 0} color="#a855f7" glowColor="rgba(168,85,247,0.05)" delay={150} />
        <StatCard icon={Zap} label="Active" value={overview.activePeriods || 0} color="#22c55e" glowColor="rgba(34,197,94,0.05)" delay={200} />
        <StatCard icon={AlertTriangle} label="Exceeded" value={overview.exceededPeriods || 0} color="#ef4444" glowColor="rgba(239,68,68,0.05)" delay={250} />
      </div>

      {/* ════════════════════════════════════════════════
          SECTION 2: Charts Row (User Growth + Reading Activity)
          ════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
        {/* User Growth Area Chart */}
        <div className="glass-panel rounded-2xl border border-meter-border overflow-hidden">
          <div className="p-4 md:p-5 border-b border-meter-border/50 bg-meter-surface flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-meter-green-muted text-meter-green border border-meter-green/20">
                <UserPlus size={16} />
              </div>
              <div>
                <h3 className="text-sm font-bold font-orbitron text-white tracking-wide">User Registrations</h3>
                <p className="text-[10px] text-meter-text-dim mt-0.5">Last 12 months</p>
              </div>
            </div>
          </div>
          <div className="p-4 md:p-5">
            <div className="h-[220px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={userGrowth} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="userGrowthGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#00ff88" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#00ff88" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                  <XAxis dataKey="month" tick={{ fontSize: 10, fill: '#6b7280' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: '#6b7280' }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip content={<CustomTooltip suffix=" users" />} />
                  <Area
                    type="monotone"
                    dataKey="count"
                    stroke="#00ff88"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#userGrowthGrad)"
                    dot={{ r: 3, fill: '#00ff88', stroke: '#0d1117', strokeWidth: 2 }}
                    activeDot={{ r: 5, fill: '#00ff88', stroke: '#0d1117', strokeWidth: 2 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Reading Activity Bar Chart */}
        <div className="glass-panel rounded-2xl border border-meter-border overflow-hidden">
          <div className="p-4 md:p-5 border-b border-meter-border/50 bg-meter-surface flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20">
                <Activity size={16} />
              </div>
              <div>
                <h3 className="text-sm font-bold font-orbitron text-white tracking-wide">Reading Activity</h3>
                <p className="text-[10px] text-meter-text-dim mt-0.5">Meter readings logged per month</p>
              </div>
            </div>
          </div>
          <div className="p-4 md:p-5">
            <div className="h-[220px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={readingActivity} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                  <XAxis dataKey="month" tick={{ fontSize: 10, fill: '#6b7280' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: '#6b7280' }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip content={<CustomTooltip suffix=" readings" />} />
                  <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={32}>
                    {readingActivity.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={index === readingActivity.length - 1 ? '#a855f7' : '#a855f740'}
                        stroke={index === readingActivity.length - 1 ? '#a855f7' : 'transparent'}
                        strokeWidth={1}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      {/* ════════════════════════════════════════════════
          SECTION 2.5: Hourly Traffic & Audience Breakdown
          ════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
        {/* Hourly Traffic Bar/Area Chart */}
        <div className="lg:col-span-2 glass-panel rounded-2xl border border-meter-border overflow-hidden">
          <div className="p-4 md:p-5 border-b border-meter-border/50 bg-meter-surface flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-meter-cyan/10 text-meter-cyan border border-meter-cyan/20">
                <Clock size={16} />
              </div>
              <div>
                <h3 className="text-sm font-bold font-orbitron text-white tracking-wide">Visits Per Hour</h3>
                <p className="text-[10px] text-meter-text-dim mt-0.5">Active traffic in the last 24 hours</p>
              </div>
            </div>
          </div>
          <div className="p-4 md:p-5">
            <div className="h-[220px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={visitsPerHour} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="visitsGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#00e5ff" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#00e5ff" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                  <XAxis dataKey="label" tick={{ fontSize: 9, fill: '#6b7280' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 9, fill: '#6b7280' }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip content={<CustomTooltip suffix=" visits" />} />
                  <Area
                    type="monotone"
                    dataKey="count"
                    stroke="#00e5ff"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#visitsGrad)"
                    dot={{ r: 3, fill: '#00e5ff', stroke: '#0d1117', strokeWidth: 2 }}
                    activeDot={{ r: 5, fill: '#00e5ff', stroke: '#0d1117', strokeWidth: 2 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* System Audience Breakdown (OS, Browser, Device Type) */}
        <div className="glass-panel rounded-2xl border border-meter-border overflow-hidden flex flex-col">
          <div className="p-4 border-b border-meter-border/50 bg-meter-surface flex items-center gap-3">
            <div className="p-2 rounded-xl bg-meter-green-muted text-meter-green border border-meter-green/20">
              <Monitor size={16} />
            </div>
            <h3 className="text-sm font-bold font-orbitron text-white tracking-wide">Audience Metrics</h3>
          </div>
          
          <div className="p-4 flex-1 flex flex-col gap-4 overflow-y-auto">
            {/* Devices */}
            <div>
              <h4 className="text-[10px] font-bold uppercase tracking-wider text-meter-text-dim mb-2.5 flex items-center gap-1.5">
                <Smartphone size={10} /> Devices
              </h4>
              <div className="flex flex-col gap-2">
                {deviceBreakdown.length === 0 ? (
                  <span className="text-xs text-meter-text-dim">No device data</span>
                ) : (
                  deviceBreakdown.map((d, i) => {
                    const total = deviceBreakdown.reduce((acc, curr) => acc + curr.count, 0) || 1;
                    const percent = Math.round((d.count / total) * 100);
                    return (
                      <div key={d.name} className="flex flex-col gap-1">
                        <div className="flex justify-between text-[11px] font-medium">
                          <span className="text-white flex items-center gap-1">
                            {d.name === 'Desktop' ? <Monitor size={11} className="text-meter-cyan" /> : <Smartphone size={11} className="text-meter-green" />}
                            {d.name}
                          </span>
                          <span className="text-meter-text-dim font-mono">{d.count} ({percent}%)</span>
                        </div>
                        <div className="w-full bg-white/5 h-1.5 rounded-full overflow-hidden">
                          <div 
                            className="h-full rounded-full transition-all duration-500" 
                            style={{ 
                              width: `${percent}%`,
                              backgroundColor: d.name === 'Desktop' ? '#00e5ff' : '#00ff88' 
                            }} 
                          />
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Operating Systems */}
            <div className="border-t border-meter-border/30 pt-3">
              <h4 className="text-[10px] font-bold uppercase tracking-wider text-meter-text-dim mb-2.5 flex items-center gap-1.5">
                <Monitor size={10} /> Operating Systems
              </h4>
              <div className="flex flex-col gap-2">
                {osBreakdown.length === 0 ? (
                  <span className="text-xs text-meter-text-dim">No OS data</span>
                ) : (
                  osBreakdown.slice(0, 3).map((os, i) => {
                    const total = osBreakdown.reduce((acc, curr) => acc + curr.count, 0) || 1;
                    const percent = Math.round((os.count / total) * 100);
                    const colors = ['#00ff88', '#00e5ff', '#ffaa00'];
                    return (
                      <div key={os.name} className="flex flex-col gap-1">
                        <div className="flex justify-between text-[11px] font-medium">
                          <span className="text-white">{os.name}</span>
                          <span className="text-meter-text-dim font-mono">{os.count} ({percent}%)</span>
                        </div>
                        <div className="w-full bg-white/5 h-1.5 rounded-full overflow-hidden">
                          <div 
                            className="h-full rounded-full transition-all duration-500" 
                            style={{ 
                              width: `${percent}%`,
                              backgroundColor: colors[i % colors.length]
                            }} 
                          />
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Browsers */}
            <div className="border-t border-meter-border/30 pt-3">
              <h4 className="text-[10px] font-bold uppercase tracking-wider text-meter-text-dim mb-2.5 flex items-center gap-1.5">
                <Globe size={10} /> Browsers
              </h4>
              <div className="flex flex-col gap-2">
                {browserBreakdown.length === 0 ? (
                  <span className="text-xs text-meter-text-dim">No browser data</span>
                ) : (
                  browserBreakdown.slice(0, 3).map((b, i) => {
                    const total = browserBreakdown.reduce((acc, curr) => acc + curr.count, 0) || 1;
                    const percent = Math.round((b.count / total) * 100);
                    const colors = ['#00e5ff', '#a855f7', '#ffaa00'];
                    return (
                      <div key={b.name} className="flex flex-col gap-1">
                        <div className="flex justify-between text-[11px] font-medium">
                          <span className="text-white">{b.name}</span>
                          <span className="text-meter-text-dim font-mono">{b.count} ({percent}%)</span>
                        </div>
                        <div className="w-full bg-white/5 h-1.5 rounded-full overflow-hidden">
                          <div 
                            className="h-full rounded-full transition-all duration-500" 
                            style={{ 
                              width: `${percent}%`,
                              backgroundColor: colors[i % colors.length]
                            }} 
                          />
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ════════════════════════════════════════════════
          SECTION 3: Recent Sessions + Side Panels
          ════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">

        {/* Recent Login Activity Table */}
        <div className="lg:col-span-2 glass-panel rounded-2xl border border-meter-border overflow-hidden flex flex-col">
          <div className="p-4 md:p-5 border-b border-meter-border/50 bg-meter-surface flex items-center gap-3">
            <div className="p-2 rounded-xl bg-meter-cyan/10 text-meter-cyan border border-meter-cyan/20">
              <Clock size={16} />
            </div>
            <div>
              <h3 className="text-sm font-bold font-orbitron text-white tracking-wide">Recent Login Activity</h3>
              <p className="text-[10px] text-meter-text-dim mt-0.5">Last 15 authentication events</p>
            </div>
          </div>
          <div className="overflow-x-auto flex-1">
            <table className="w-full min-w-[600px] text-left border-collapse">
              <thead>
                <tr className="bg-meter-dark/50 text-[10px] font-bold text-meter-text-dim uppercase tracking-wider border-b border-meter-border">
                  <th className="py-3 px-4">User</th>
                  <th className="py-3 px-4">Time</th>
                  <th className="py-3 px-4">IP Address</th>
                  <th className="py-3 px-4 text-center">Device</th>
                </tr>
              </thead>
              <tbody>
                {recentSessions.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-meter-text-dim text-xs">
                      No login activity yet
                    </td>
                  </tr>
                ) : (
                  recentSessions.map((s) => {
                    const device = parseDevice(s.userAgent);
                    const DeviceIcon = device.icon;
                    const isRecent = (new Date() - new Date(s.loginTime)) < 3600000; // within 1 hour

                    return (
                      <tr
                        key={s._id}
                        className="border-b border-meter-border/20 text-xs transition-colors hover:bg-meter-surface"
                      >
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2.5">
                            <div className="relative">
                              <div className="w-7 h-7 rounded-full bg-[#222] border border-white/10 overflow-hidden flex-shrink-0">
                                <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${s.email}`} alt="" className="w-full h-full object-cover" />
                              </div>
                              {isRecent && (
                                <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-meter-green rounded-full border-2 border-[#0d1117] animate-pulse" />
                              )}
                            </div>
                            <div>
                              <p className="font-bold text-white text-[11px]">{s.userName}</p>
                              <p className="text-[9px] text-meter-text-dim">{s.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <span className={`text-[11px] font-medium ${isRecent ? 'text-meter-green' : 'text-meter-text-dim'}`}>
                            {timeAgo(s.loginTime)}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-1.5">
                            <Globe size={11} className="text-meter-text-dim" />
                            <span className="text-[11px] text-meter-text-dim font-mono">{s.ipAddress}</span>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <DeviceIcon size={12} className="text-meter-text-dim" />
                            <span className="text-[10px] text-meter-text-dim">{device.type}</span>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Column: Newest Users + Top Contributors */}
        <div className="flex flex-col gap-4 md:gap-6">

          {/* Newest Users Panel */}
          <div className="glass-panel rounded-2xl border border-meter-border overflow-hidden">
            <div className="p-4 border-b border-meter-border/50 bg-meter-surface flex items-center gap-3">
              <div className="p-2 rounded-xl bg-meter-green-muted text-meter-green border border-meter-green/20">
                <UserPlus size={16} />
              </div>
              <h3 className="text-sm font-bold font-orbitron text-white tracking-wide">Newest Users</h3>
            </div>
            <div className="divide-y divide-meter-border/20">
              {recentUsers.length === 0 ? (
                <div className="p-6 text-center text-meter-text-dim text-xs">No users registered yet</div>
              ) : (
                recentUsers.map((u) => (
                  <div key={u._id} className="flex items-center gap-3 p-3.5 hover:bg-meter-surface transition-colors">
                    <div className="w-8 h-8 rounded-full bg-[#222] border border-white/10 overflow-hidden flex-shrink-0">
                      <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${u.email}`} alt="" className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[11px] font-bold text-white truncate">{u.name}</p>
                      <p className="text-[9px] text-meter-text-dim truncate">{u.email}</p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-[10px] text-meter-text-dim">{timeAgo(u.createdAt)}</p>
                      <p className="text-[9px] text-meter-green font-bold font-lcd">{u.periodCount || 0} periods</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Top Contributors Leaderboard */}
          <div className="glass-panel rounded-2xl border border-meter-border overflow-hidden">
            <div className="p-4 border-b border-meter-border/50 bg-meter-surface flex items-center gap-3">
              <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
                <Trophy size={16} />
              </div>
              <h3 className="text-sm font-bold font-orbitron text-white tracking-wide">Top Contributors</h3>
            </div>
            <div className="divide-y divide-meter-border/20">
              {topUsers.length === 0 ? (
                <div className="p-6 text-center text-meter-text-dim text-xs">No readings logged yet</div>
              ) : (
                topUsers.map((u, index) => (
                  <div key={u._id} className="flex items-center gap-3 p-3.5 hover:bg-meter-surface transition-colors">
                    <div
                      className="w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs flex-shrink-0"
                      style={{
                        backgroundColor: `${rankColors[index]}15`,
                        color: rankColors[index],
                        border: `1px solid ${rankColors[index]}30`
                      }}
                    >
                      {rankLabels[index]}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[11px] font-bold text-white truncate">{u.name}</p>
                      <p className="text-[9px] text-meter-text-dim truncate">{u.email}</p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-xs font-bold font-lcd" style={{ color: rankColors[index] }}>
                        {u.readingCount}
                      </p>
                      <p className="text-[9px] text-meter-text-dim">readings</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ════════════════════════════════════════════════
          SECTION 4: User Accounts Directory (Existing Table)
          ════════════════════════════════════════════════ */}
      <div className="glass-panel rounded-2xl border border-meter-border shadow-[0_0_30px_rgba(0,0,0,0.5)] overflow-hidden flex flex-col">
        <div className="p-4 md:p-5 border-b border-meter-border/50 flex items-center justify-between flex-wrap gap-3 bg-meter-surface">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-meter-green-muted text-meter-green border border-meter-green/20">
              <Users size={16} />
            </div>
            <h3 className="text-sm font-bold font-orbitron text-white text-glow-green tracking-wide">
              User Accounts Directory
            </h3>
          </div>

          {/* Search bar input */}
          <input
            type="text"
            placeholder="Search name, email, or house..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="meter-input w-64 text-sm"
          />
        </div>

        {/* Directory Table */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[800px] text-left border-collapse">
            <thead>
              <tr className="bg-meter-dark/50 text-[11px] font-bold text-meter-text-dim uppercase tracking-wider border-b border-meter-border">
                <th className="py-4 px-5">Name</th>
                <th className="py-4 px-5">Email Address</th>
                <th className="py-4 px-5">House/Unit</th>
                <th className="py-4 px-5 text-center">Role</th>
                <th className="py-4 px-5 text-center">Billing Periods</th>
                <th className="py-4 px-5">Registered On</th>
                <th className="py-4 px-5 text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map((u) => {
                const isSelf = u._id === currentAdmin?._id;

                return (
                  <tr
                    key={u._id}
                    className="border-b border-meter-border/30 text-xs md:text-sm transition-colors hover:bg-meter-surface text-meter-text"
                  >
                    {/* User Profile */}
                    <td className="py-4 px-5">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-[#222] border border-white/10 overflow-hidden flex-shrink-0">
                          <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${u.email}`} alt="" className="w-full h-full object-cover" />
                        </div>
                        <span className="font-bold text-white tracking-wide">{u.name}</span>
                      </div>
                    </td>

                    {/* Email */}
                    <td className="py-4 px-5 font-medium text-meter-text-dim">
                      {u.email}
                    </td>

                    {/* House Label */}
                    <td className="py-4 px-5">
                      {u.houseNumber || <span className="text-meter-text-dim italic">None</span>}
                    </td>

                    {/* Role */}
                    <td className="py-4 px-5 text-center">
                      <span className={`text-[9px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider border ${
                        u.role === 'admin'
                          ? 'bg-meter-cyan/10 text-meter-cyan border-meter-cyan/30'
                          : 'bg-meter-surface text-meter-text-dim border-meter-border'
                      }`}>
                        {u.role === 'admin' ? 'Admin' : 'User'}
                      </span>
                    </td>

                    {/* Periods Count */}
                    <td className="py-4 px-5 text-center font-bold text-meter-green font-lcd tracking-wider">
                      {u.periodCount || 0}
                    </td>

                    {/* Registration Date */}
                    <td className="py-4 px-5 text-meter-text-dim">
                      {new Date(u.createdAt).toLocaleDateString(undefined, {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric'
                      })}
                    </td>

                    {/* Admin Actions */}
                    <td className="py-4 px-5 text-center">
                      <div className="flex items-center justify-center gap-2">
                        {/* Go to Details */}
                        <Link
                          to={`/admin/users/${u._id}`}
                          className="p-1.5 rounded-lg border border-transparent hover:bg-meter-surface hover:border-meter-border text-meter-text-dim hover:text-white transition-all"
                          title="Monitor and manage user periods"
                        >
                          <Eye size={16} />
                        </Link>

                        {/* Toggle admin role */}
                        <button
                          disabled={isSelf}
                          onClick={() => handleToggleRole(u._id, u.name)}
                          className={`p-1.5 rounded-lg border border-transparent transition-all ${
                            isSelf
                              ? 'opacity-30 cursor-not-allowed text-meter-text-dim'
                              : 'text-meter-text-dim hover:text-meter-cyan hover:bg-meter-cyan/10 hover:border-meter-cyan/30'
                          }`}
                          title={isSelf ? 'Cannot demote yourself' : 'Toggle user permissions (Admin / User)'}
                        >
                          <UserCog size={16} />
                        </button>

                        {/* Delete User */}
                        <button
                          disabled={isSelf}
                          onClick={() => handleDeleteUser(u._id, u.name)}
                          className={`p-1.5 rounded-lg border border-transparent transition-all ${
                            isSelf
                              ? 'opacity-30 cursor-not-allowed text-meter-text-dim'
                              : 'text-meter-text-dim hover:text-meter-red hover:bg-red-950/30 hover:border-red-900/40'
                          }`}
                          title={isSelf ? 'Cannot delete your own account' : 'Delete user and all logs'}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* User Creation Modal */}
      <CreateUserModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={() => { fetchUsers(); fetchAnalytics(); }}
      />
    </div>
  );
};
export default AdminDashboard;
