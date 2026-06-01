import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import apiClient from '../api/client';
import { formatKwh, formatDate, getStatusColors } from '../utils/formatters';
import toast from 'react-hot-toast';
import { 
  ArrowLeft, 
  User, 
  Mail, 
  Home, 
  Calendar, 
  Zap, 
  Plus, 
  Trash2, 
  Loader2, 
  TrendingUp, 
  TrendingDown, 
  Info, 
  X, 
  Activity, 
  ChevronLeft, 
  ChevronRight,
  PlusCircle,
  FileSpreadsheet
} from 'lucide-react';

export const AdminUserDetail = () => {
  const { id: userId } = useParams();
  const navigate = useNavigate();
  
  // Page states
  const [user, setUser] = useState(null);
  const [periods, setPeriods] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedPeriod, setSelectedPeriod] = useState(null);
  const [readings, setReadings] = useState([]);
  const [readingsLoading, setReadingsLoading] = useState(false);
  const [sessions, setSessions] = useState([]);
  const [sessionsLoading, setSessionsLoading] = useState(false);
  const [sessionsPage, setSessionsPage] = useState(1);
  const sessionsPerPage = 10;

  // Forms states
  const [isAddingPeriod, setIsAddingPeriod] = useState(false);
  const [periodError, setPeriodError] = useState('');
  const [periodForm, setPeriodForm] = useState({
    startDate: '',
    label: '',
    subsidyKwh: '108',
    totalDays: '30',
    startReading: ''
  });

  const [readingError, setReadingError] = useState('');
  const [readingForm, setReadingForm] = useState({
    date: '',
    meterReading: ''
  });

  // Table pagination & sorting
  const [currentPage, setCurrentPage] = useState(1);
  const [sortAscending, setSortAscending] = useState(true);
  const rowsPerPage = 15;

  // Initialize date defaults for forms on mount
  useEffect(() => {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    
    setPeriodForm(prev => ({
      ...prev,
      startDate: `${yyyy}-${mm}-01`
    }));

    setReadingForm({
      date: `${yyyy}-${mm}-${dd}`,
      meterReading: ''
    });
  }, []);

  // Fetch User profile & period list
  const fetchUserData = async () => {
    try {
      const userRes = await apiClient.get(`/admin/users/${userId}`);
      setUser(userRes.data);

      const periodsRes = await apiClient.get(`/admin/users/${userId}/periods`);
      setPeriods(periodsRes.data);
      
      setSessionsLoading(true);
      const sessionsRes = await apiClient.get(`/admin/users/${userId}/sessions`);
      setSessions(sessionsRes.data);
      
      // If a period is already selected, sync its updated data
      if (selectedPeriod) {
        const updated = periodsRes.data.find(p => p._id === selectedPeriod._id);
        if (updated) {
          setSelectedPeriod(updated);
        } else {
          setSelectedPeriod(null);
          setReadings([]);
        }
      }
    } catch (err) {
      toast.error('Failed to load user information.');
      navigate('/admin');
    } finally {
      setLoading(false);
      setSessionsLoading(false);
    }
  };

  useEffect(() => {
    fetchUserData();
  }, [userId]);

  // Handle auto calculation of period form values (totalDays, label) on startDate change
  useEffect(() => {
    if (!periodForm.startDate) return;
    try {
      const [year, month] = periodForm.startDate.split('-').map(Number);
      const daysInMonth = new Date(year, month, 0).getDate();
      
      const months = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
      ];
      const monthLabel = months[month - 1] || 'Billing Month';

      setPeriodForm(prev => ({
        ...prev,
        totalDays: String(daysInMonth),
        label: `${monthLabel} ${year}`
      }));
    } catch (e) {
      console.error(e);
    }
  }, [periodForm.startDate]);

  // Fetch readings when selectedPeriod changes
  const fetchReadings = async (periodId) => {
    setReadingsLoading(true);
    try {
      const res = await apiClient.get(`/admin/periods/${periodId}/readings`);
      setReadings(res.data);
    } catch (err) {
      toast.error('Failed to load meter reading logs.');
    } finally {
      setReadingsLoading(false);
    }
  };

  useEffect(() => {
    if (selectedPeriod) {
      fetchReadings(selectedPeriod._id);
      setCurrentPage(1);
    } else {
      setReadings([]);
    }
  }, [selectedPeriod]);

  // Initialize Billing Period Submit
  const handleCreatePeriod = async (e) => {
    e.preventDefault();
    setPeriodError('');

    const { startDate, label, subsidyKwh, totalDays, startReading } = periodForm;
    if (!startDate || !label || !subsidyKwh || startReading === '') {
      setPeriodError('All fields are required.');
      return;
    }

    const startReadingNum = Number(startReading);
    const totalDaysNum = Number(totalDays);
    const subsidyKwhNum = Number(subsidyKwh);

    if (isNaN(startReadingNum) || startReadingNum < 0) {
      setPeriodError('Start reading must be a positive number.');
      return;
    }

    if (isNaN(totalDaysNum) || totalDaysNum < 28 || totalDaysNum > 31) {
      setPeriodError('Total days must be between 28 and 31.');
      return;
    }

    if (isNaN(subsidyKwhNum) || subsidyKwhNum <= 0) {
      setPeriodError('Subsidy kWh must be a positive number.');
      return;
    }

    try {
      const res = await apiClient.post(`/admin/users/${userId}/periods`, {
        startDate,
        label,
        subsidyKwh: subsidyKwhNum,
        totalDays: totalDaysNum,
        startReading: startReadingNum
      });

      toast.success(`Period "${label}" initialized successfully!`);
      setIsAddingPeriod(false);
      setPeriodForm(prev => ({
        ...prev,
        startReading: ''
      }));
      fetchUserData();
      // Auto select the newly created period
      setSelectedPeriod(res.data);
    } catch (err) {
      setPeriodError(err.response?.data?.error || 'Failed to initialize period.');
    }
  };

  // Delete Period Handler
  const handleDeletePeriod = async (periodId, periodLabel) => {
    if (window.confirm(`WARNING: Deleting period "${periodLabel}" will delete ALL its reading logs. This cannot be undone. Proceed?`)) {
      try {
        await apiClient.delete(`/admin/periods/${periodId}`);
        toast.success(`Billing Period "${periodLabel}" deleted.`);
        if (selectedPeriod?._id === periodId) {
          setSelectedPeriod(null);
        }
        fetchUserData();
      } catch (err) {
        toast.error('Failed to delete billing period.');
      }
    }
  };

  // Add Reading Submit
  const handleAddReading = async (e) => {
    e.preventDefault();
    setReadingError('');

    const { date, meterReading } = readingForm;
    if (!date || meterReading === '') {
      setReadingError('Please select a date and enter the meter reading value.');
      return;
    }

    const readingNum = Number(meterReading);
    if (isNaN(readingNum) || readingNum < 0) {
      setReadingError('Meter reading must be a positive number.');
      return;
    }

    try {
      await apiClient.post(`/admin/periods/${selectedPeriod._id}/readings`, {
        date,
        meterReading: readingNum
      });

      toast.success('Reading logged successfully!');
      setReadingForm(prev => ({
        ...prev,
        meterReading: ''
      }));
      
      // Update reading table and parent summaries
      fetchUserData();
      fetchReadings(selectedPeriod._id);
    } catch (err) {
      setReadingError(err.response?.data?.error || 'Failed to submit meter reading.');
    }
  };

  // Delete Reading Handler
  const handleDeleteReading = async (readingId) => {
    if (window.confirm('Delete this meter log entry? This will shift budget metrics.')) {
      try {
        await apiClient.delete(`/admin/readings/${readingId}`);
        toast.success('Reading deleted.');
        fetchUserData();
        fetchReadings(selectedPeriod._id);
      } catch (err) {
        toast.error('Failed to delete reading.');
      }
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3">
        <Loader2 size={32} className="animate-spin text-meter-green" />
        <span className="text-sm font-bold font-orbitron text-meter-text-dim tracking-wider uppercase">
          Fetching account portfolio...
        </span>
      </div>
    );
  }

  // Formatting helpers for user sessions
  const formatDuration = (seconds) => {
    if (!seconds || seconds <= 0) return '0s';
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    
    const parts = [];
    if (h > 0) parts.push(`${h}h`);
    if (m > 0) parts.push(`${m}m`);
    if (s > 0 || parts.length === 0) parts.push(`${s}s`);
    
    return parts.join(' ');
  };

  const getFriendlyUserAgent = (ua) => {
    if (!ua) return 'Unknown';
    if (ua.includes('Firefox/')) return 'Firefox';
    if (ua.includes('Edg/')) return 'Edge';
    if (ua.includes('Chrome/')) return 'Chrome';
    if (ua.includes('Safari/')) return 'Safari';
    if (ua.includes('PostmanRuntime/')) return 'Postman';
    return ua.split(' ')[0] || 'Unknown';
  };

  // Pagination for user sessions
  const totalSessionPages = Math.ceil(sessions.length / sessionsPerPage);
  const indexOfLastSession = sessionsPage * sessionsPerPage;
  const indexOfFirstSession = indexOfLastSession - sessionsPerPage;
  const currentSessions = sessions.slice(indexOfFirstSession, indexOfLastSession);

  // Sorting logic for readings list
  const sortedReadings = [...readings].sort((a, b) => {
    const dateA = new Date(a.date);
    const dateB = new Date(b.date);
    return sortAscending ? dateA - dateB : dateB - dateA;
  });

  // Pagination for readings list
  const totalPages = Math.ceil(sortedReadings.length / rowsPerPage);
  const indexOfLastRow = currentPage * rowsPerPage;
  const indexOfFirstRow = indexOfLastRow - rowsPerPage;
  const currentRows = sortedReadings.slice(indexOfFirstRow, indexOfLastRow);

  // ── Aggregated Statistics ──
  const totalConsumption = periods.reduce((acc, curr) => acc + (curr.summary?.totalUsed || 0), 0);
  const totalVisits = sessions.length;
  
  // Average Daily Consumption across all periods
  const activePeriodsWithAvg = periods.filter(p => p.summary?.actualDailyAvg > 0);
  const averageDailyConsumption = activePeriodsWithAvg.length > 0
    ? activePeriodsWithAvg.reduce((acc, curr) => acc + (curr.summary?.actualDailyAvg || 0), 0) / activePeriodsWithAvg.length
    : 0;

  // Budget Status Counts
  const periodsOnTrack = periods.filter(p => p.summary?.status?.toLowerCase() === 'on track').length;
  const periodsExceeded = periods.filter(p => p.summary?.status?.toLowerCase() === 'exceeded').length;
  const periodsWarning = periods.filter(p => p.summary?.status?.toLowerCase() === 'warning' || p.summary?.status?.toLowerCase() === 'over budget').length;

  // ── Session Analytics ──
  const totalSessionSeconds = sessions.reduce((acc, curr) => acc + (curr.duration || 0), 0);
  
  // Find top device type
  const deviceCounts = sessions.reduce((acc, curr) => {
    const lower = (curr.userAgent || '').toLowerCase();
    let device = 'Desktop';
    if (lower.includes('mobile') || lower.includes('android') || lower.includes('iphone')) device = 'Mobile';
    else if (lower.includes('ipad') || lower.includes('tablet')) device = 'Tablet';
    acc[device] = (acc[device] || 0) + 1;
    return acc;
  }, {});
  const topDevice = Object.entries(deviceCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'Desktop';

  return (
    <div className="flex flex-col gap-6 animate-slide-up">
      {/* Navigation and Back */}
      <div className="flex items-center justify-between">
        <Link
          to="/admin"
          className="flex items-center gap-1.5 text-xs font-bold text-meter-text-dim hover:text-meter-green transition-colors uppercase tracking-wider"
        >
          <ArrowLeft size={14} />
          Back to Directory
        </Link>
        <span className="text-xs font-bold text-meter-text-dim uppercase tracking-wider">
          User Operations Node
        </span>
      </div>

      {/* User Info Header Panel */}
      <div className="glass-panel p-5 md:p-6 rounded-2xl border border-meter-border shadow-[0_0_20px_rgba(0,0,0,0.5)] flex flex-col sm:flex-row items-center justify-between gap-4 relative overflow-hidden">
        {/* Subtle green top border accent */}
        <div className="absolute top-0 left-0 right-0 h-[2px]"
          style={{ background: 'linear-gradient(90deg, transparent, #00ff88, transparent)' }} />

        <div className="flex items-center gap-4 flex-wrap sm:flex-nowrap relative z-10">
          <div className="w-14 h-14 rounded-2xl bg-meter-green-muted text-meter-green flex items-center justify-center shadow-md border border-meter-green/20 glow-green">
            <User size={26} className="text-meter-green" />
          </div>
          <div>
            <div className="flex items-center gap-3 flex-wrap">
              <h2 className="text-lg md:text-xl font-bold font-orbitron text-white text-glow-green">
                {user?.name}
              </h2>
              <span className={`text-[9px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider border ${
                user?.role === 'admin' 
                  ? 'bg-meter-cyan/10 text-meter-cyan border-meter-cyan/30' 
                  : 'bg-meter-surface text-meter-text-dim border-meter-border'
              }`}>
                {user?.role}
              </span>
            </div>
            
            <div className="flex items-center gap-4 mt-2 flex-wrap">
              <span className="text-xs font-medium text-meter-text-dim flex items-center gap-1.5">
                <Mail size={12} />
                {user?.email}
              </span>
              {user?.houseNumber && (
                <span className="text-xs font-medium text-meter-text-dim flex items-center gap-1.5">
                  <Home size={12} />
                  House Unit: {user.houseNumber}
                </span>
              )}
              <span className="text-xs font-medium text-meter-text-dim flex items-center gap-1.5">
                <Calendar size={12} />
                Registered: {new Date(user?.createdAt).toLocaleDateString()}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ── User Overview Stats Grid ── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
        {/* Card 1: Total Consumption */}
        <div className="glass-panel p-4 md:p-5 rounded-2xl border border-meter-border flex items-center gap-4 relative overflow-hidden transition-all duration-300 hover:scale-[1.02]">
          <div className="p-3 rounded-xl bg-meter-green-muted text-meter-green border border-meter-green/20">
            <Zap size={20} />
          </div>
          <div>
            <span className="text-[10px] font-bold text-meter-text-dim uppercase tracking-wider block">Total Consumption</span>
            <strong className="text-xl md:text-2xl font-bold text-white font-lcd mt-1 block">
              {totalConsumption.toFixed(1)} <span className="text-xs font-sans text-meter-text-dim">kWh</span>
            </strong>
          </div>
        </div>

        {/* Card 2: Total Cycles */}
        <div className="glass-panel p-4 md:p-5 rounded-2xl border border-meter-border flex items-center gap-4 relative overflow-hidden transition-all duration-300 hover:scale-[1.02]">
          <div className="p-3 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
            <Calendar size={20} />
          </div>
          <div>
            <span className="text-[10px] font-bold text-meter-text-dim uppercase tracking-wider block">Billing Periods</span>
            <strong className="text-xl md:text-2xl font-bold text-white font-lcd mt-1 block">
              {periods.length} <span className="text-xs font-sans text-meter-text-dim">cycles</span>
            </strong>
          </div>
        </div>

        {/* Card 3: Total Session Logins (Visits) */}
        <div className="glass-panel p-4 md:p-5 rounded-2xl border border-meter-border flex items-center gap-4 relative overflow-hidden transition-all duration-300 hover:scale-[1.02]">
          <div className="p-3 rounded-xl bg-meter-cyan/10 text-meter-cyan border border-meter-cyan/20">
            <Activity size={20} />
          </div>
          <div>
            <span className="text-[10px] font-bold text-meter-text-dim uppercase tracking-wider block">App Logins</span>
            <strong className="text-xl md:text-2xl font-bold text-white font-lcd mt-1 block">
              {totalVisits} <span className="text-xs font-sans text-meter-text-dim">visits</span>
            </strong>
          </div>
        </div>

        {/* Card 4: Budget Health Status */}
        <div className="glass-panel p-4 md:p-5 rounded-2xl border border-meter-border flex items-center gap-4 relative overflow-hidden transition-all duration-300 hover:scale-[1.02]">
          <div className="p-3 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20">
            <TrendingDown size={20} />
          </div>
          <div>
            <span className="text-[10px] font-bold text-meter-text-dim uppercase tracking-wider block">Budget Health</span>
            <div className="flex items-center gap-1.5 mt-1.5">
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-meter-green-muted text-meter-green border border-meter-green/20">
                {periodsOnTrack} On Track
              </span>
              {(periodsExceeded > 0 || periodsWarning > 0) && (
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-red-950/30 text-meter-red border border-red-900/20">
                  {periodsExceeded + periodsWarning} Risk
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Split Layout: Periods and Form */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Billing Periods List Section */}
        <div className="lg:col-span-2 flex flex-col gap-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h3 className="text-base font-bold font-orbitron text-white flex items-center gap-2">
              <FileSpreadsheet size={18} className="text-meter-text-dim" />
              Billing Periods
            </h3>
            
            <button
              onClick={() => setIsAddingPeriod(!isAddingPeriod)}
              className="px-4 py-2 rounded-lg text-xs font-bold text-meter-text bg-meter-surface border border-meter-border hover:bg-meter-green hover:border-meter-green hover:text-meter-black transition-colors flex items-center gap-1.5"
            >
              {isAddingPeriod ? <X size={14} /> : <Plus size={14} />}
              {isAddingPeriod ? 'Cancel' : 'Initialize Period'}
            </button>
          </div>

          {/* Create Period Form (Collapsible) */}
          {isAddingPeriod && (
            <div className="glass-panel p-5 rounded-2xl border border-meter-border shadow-sm animate-slide-up">
              <h4 className="text-xs font-bold font-orbitron text-meter-green uppercase tracking-wider mb-4 flex items-center gap-1.5">
                <PlusCircle size={14} />
                Configure New Period Settings
              </h4>

              {periodError && (
                <div className="mb-4 p-3 text-xs font-semibold text-meter-red bg-red-950/20 border border-red-900/30 rounded-xl">
                  {periodError}
                </div>
              )}

              <form onSubmit={handleCreatePeriod} className="flex flex-col gap-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] font-bold text-meter-text-dim uppercase tracking-wider block mb-1.5">
                      Start Date
                    </label>
                    <input
                      type="date"
                      required
                      value={periodForm.startDate}
                      onChange={(e) => setPeriodForm(prev => ({ ...prev, startDate: e.target.value }))}
                      className="meter-input w-full"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-meter-text-dim uppercase tracking-wider block mb-1.5">
                      Period Label
                    </label>
                    <input
                      type="text"
                      required
                      value={periodForm.label}
                      onChange={(e) => setPeriodForm(prev => ({ ...prev, label: e.target.value }))}
                      className="meter-input w-full"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="text-[10px] font-bold text-meter-text-dim uppercase tracking-wider block mb-1.5">
                      Subsidy Cap (kWh)
                    </label>
                    <input
                      type="number"
                      required
                      min="1"
                      value={periodForm.subsidyKwh}
                      onChange={(e) => setPeriodForm(prev => ({ ...prev, subsidyKwh: e.target.value }))}
                      className="meter-input w-full font-lcd"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-meter-text-dim uppercase tracking-wider block mb-1.5">
                      Total Cycle Days
                    </label>
                    <input
                      type="number"
                      required
                      min="28"
                      max="31"
                      value={periodForm.totalDays}
                      onChange={(e) => setPeriodForm(prev => ({ ...prev, totalDays: e.target.value }))}
                      className="meter-input w-full"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-meter-text-dim uppercase tracking-wider block mb-1.5">
                      Start Reading (kWh)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      required
                      placeholder="e.g. 10420"
                      value={periodForm.startReading}
                      onChange={(e) => setPeriodForm(prev => ({ ...prev, startReading: e.target.value }))}
                      className="meter-input w-full font-lcd"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="meter-btn-primary w-full flex items-center justify-center gap-1.5 mt-2"
                >
                  <Plus size={14} />
                  Initialize Period
                </button>
              </form>
            </div>
          )}

          {/* Periods Cards List */}
          {periods.length === 0 ? (
            <div className="glass-panel p-8 rounded-2xl text-center border border-meter-border text-meter-text-dim">
              <Activity size={24} className="mx-auto mb-3 opacity-50" />
              <p className="text-sm font-bold font-orbitron text-white">No active billing periods initialized</p>
              <p className="text-xs mt-2 text-meter-text-dim">Configure period baseline metrics to log meter readings.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {periods.map((p) => {
                const statusColors = getStatusColors(p.summary?.status);
                const isSelected = selectedPeriod?._id === p._id;
                
                return (
                  <div
                    key={p._id}
                    className={`glass-panel p-5 rounded-2xl border transition-all duration-300 flex flex-col justify-between gap-4 cursor-pointer relative overflow-hidden group ${
                      isSelected 
                        ? 'border-meter-green shadow-[0_0_15px_rgba(0,255,136,0.15)] bg-meter-green/5' 
                        : 'border-meter-border hover:border-meter-green/30 hover:shadow-[0_0_15px_rgba(0,255,136,0.05)]'
                    }`}
                    onClick={() => setSelectedPeriod(isSelected ? null : p)}
                  >
                    {/* Hover green border top */}
                    {!isSelected && (
                      <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-meter-green/0 to-transparent group-hover:via-meter-green/50 transition-all duration-500" />
                    )}

                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <strong className={`text-sm font-bold font-orbitron block transition-colors ${isSelected ? 'text-meter-green text-glow-green' : 'text-white'}`}>
                          {p.label}
                        </strong>
                        <span className={`text-[9px] font-bold px-2.5 py-1 rounded-full border uppercase tracking-wider ${statusColors.badge}`}>
                          {p.summary?.status}
                        </span>
                      </div>
                      
                      <span className="text-[10px] text-meter-text-dim block mt-1.5 uppercase tracking-wider">
                        Started: {formatDate(p.startDate)} ({p.totalDays} Days)
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-center">
                      <div className="p-2.5 bg-meter-surface border border-meter-border/50 rounded-xl">
                        <span className="text-[9px] font-bold text-meter-text-dim uppercase tracking-wider block">
                          Allowance
                        </span>
                        <strong className="text-xs font-bold text-white font-lcd tracking-wide block mt-1">
                          {p.subsidyKwh}
                        </strong>
                      </div>

                      <div className="p-2.5 bg-meter-surface border border-meter-border/50 rounded-xl">
                        <span className="text-[9px] font-bold text-meter-text-dim uppercase tracking-wider block">
                          Projected EOM
                        </span>
                        <strong className={`text-xs font-bold font-lcd tracking-wide block mt-1 ${
                          p.summary?.projectedTotal > p.subsidyKwh
                            ? 'text-meter-red'
                            : 'text-meter-green'
                        }`}>
                          {p.summary?.projectedTotal != null ? p.summary.projectedTotal.toFixed(1) : '0.0'}
                        </strong>
                      </div>
                    </div>

                    <div className="flex items-center justify-between border-t border-meter-border/50 pt-3">
                      <span className={`text-[10px] font-bold uppercase tracking-wider ${isSelected ? 'text-meter-green' : 'text-meter-text-dim group-hover:text-white transition-colors'}`}>
                        {isSelected ? 'Currently Selected' : 'Click to Manage'}
                      </span>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeletePeriod(p._id, p.label);
                        }}
                        className="p-1.5 rounded-lg border border-transparent text-meter-text-dim hover:text-meter-red hover:bg-red-950/30 hover:border-red-900/40 transition-all"
                        title="Delete Period & Readings"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Selected Period Stats Overview Sidebar */}
        <div className="lg:col-span-1">
          <div className="glass-panel p-5 rounded-2xl border border-meter-border flex flex-col gap-4 shadow-sm relative overflow-hidden group">
            <h3 className="text-xs font-bold text-meter-text-dim uppercase tracking-wider flex items-center gap-1.5 border-b border-meter-border pb-3 relative z-10">
              <Zap size={14} className="text-meter-amber animate-pulse" />
              Projections Summary
            </h3>

            {!selectedPeriod ? (
              <div className="py-6 text-center text-meter-text-dim relative z-10">
                <Info size={18} className="mx-auto mb-2 opacity-50" />
                <p className="text-xs font-medium leading-relaxed">
                  Select a billing period on the left to see projections and manage daily logs.
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-4 relative z-10">
                <div>
                  <span className="text-[10px] font-bold text-meter-text-dim uppercase tracking-wider block">
                    Active Period
                  </span>
                  <strong className="text-base font-bold font-orbitron text-white text-glow-green block mt-1">
                    {selectedPeriod.label}
                  </strong>
                </div>

                <div className="flex flex-col gap-3">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-bold text-meter-text-dim">Total Consumption</span>
                    <strong className="font-bold font-lcd tracking-wide text-white">
                      {selectedPeriod.summary?.totalUsed != null ? selectedPeriod.summary.totalUsed.toFixed(1) : '0.0'}
                    </strong>
                  </div>

                  <div className="flex justify-between items-center text-xs">
                    <span className="font-bold text-meter-text-dim">Average Consumption</span>
                    <strong className="font-bold font-lcd tracking-wide text-white">
                      {selectedPeriod.summary?.actualDailyAvg != null ? selectedPeriod.summary.actualDailyAvg.toFixed(2) : '0.00'}
                    </strong>
                  </div>

                  <div className="flex justify-between items-center text-xs">
                    <span className="font-bold text-meter-text-dim">Daily Cap Allowance</span>
                    <strong className="font-bold font-lcd tracking-wide text-meter-green">
                      {selectedPeriod.dailyAvg != null ? selectedPeriod.dailyAvg.toFixed(2) : '0.00'}
                    </strong>
                  </div>

                  <div className="flex justify-between items-center text-xs">
                    <span className="font-bold text-meter-text-dim">Days Logged</span>
                    <strong className="font-bold font-lcd tracking-wide text-white">
                      {selectedPeriod.summary?.daysLogged} / {selectedPeriod.totalDays}
                    </strong>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="mt-3 border-t border-meter-border pt-4">
                  <div className="flex items-center justify-between text-[10px] font-bold uppercase mb-2">
                    <span className="text-meter-text-dim">Cycle Progress</span>
                    <span className="text-white font-lcd tracking-wider">
                      {Math.round((selectedPeriod.summary?.daysLogged / selectedPeriod.totalDays) * 100)}%
                    </span>
                  </div>
                  <div className="w-full bg-meter-surface h-2.5 rounded-full overflow-hidden border border-meter-border/50">
                    <div 
                      className="bg-meter-green h-full rounded-full transition-all duration-500 shadow-[0_0_10px_rgba(0,255,136,0.5)]"
                      style={{ width: `${Math.min((selectedPeriod.summary?.daysLogged / selectedPeriod.totalDays) * 100, 100)}%` }}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* User Engagement & Platform Metrics Sidebar Card */}
          <div className="glass-panel p-5 rounded-2xl border border-meter-border flex flex-col gap-4 shadow-sm relative overflow-hidden group mt-4">
            <h3 className="text-xs font-bold text-meter-text-dim uppercase tracking-wider flex items-center gap-1.5 border-b border-meter-border pb-3 relative z-10">
              <Activity size={14} className="text-meter-cyan" />
              Engagement Metrics
            </h3>

            <div className="flex flex-col gap-3 relative z-10">
              <div className="flex justify-between items-center text-xs">
                <span className="font-bold text-meter-text-dim">Total App Visits</span>
                <strong className="font-bold font-lcd tracking-wide text-white">
                  {totalVisits} logins
                </strong>
              </div>

              <div className="flex justify-between items-center text-xs">
                <span className="font-bold text-meter-text-dim">Time Interacted</span>
                <strong className="font-bold font-lcd tracking-wide text-white">
                  {formatDuration(totalSessionSeconds)}
                </strong>
              </div>

              <div className="flex justify-between items-center text-xs">
                <span className="font-bold text-meter-text-dim">Avg. Session Duration</span>
                <strong className="font-bold font-lcd tracking-wide text-white">
                  {sessions.length > 0 ? formatDuration(Math.round(totalSessionSeconds / sessions.length)) : '-'}
                </strong>
              </div>

              <div className="flex justify-between items-center text-xs">
                <span className="font-bold text-meter-text-dim">Primary Device</span>
                <strong className="font-bold text-meter-green flex items-center gap-1">
                  {topDevice}
                </strong>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Selected Period Readings Log Panel */}
      {selectedPeriod && (
        <div className="glass-panel rounded-2xl border border-meter-border shadow-[0_0_30px_rgba(0,0,0,0.5)] overflow-hidden flex flex-col animate-slide-up">
          <div className="p-4 md:p-5 border-b border-meter-border/50 flex items-center justify-between flex-wrap gap-4 bg-meter-surface">
            <div>
              <h3 className="text-base font-bold font-orbitron text-white text-glow-green flex items-center gap-2">
                Daily Readings Log for {selectedPeriod.label}
              </h3>
              <p className="text-xs text-meter-text-dim mt-1">
                Italicized rows denote auto-estimated gap calculations.
              </p>
            </div>

            {/* Inline Add Meter Reading Form */}
            <form onSubmit={handleAddReading} className="flex items-end gap-3 flex-wrap sm:flex-nowrap">
              <div className="flex gap-3 flex-wrap sm:flex-nowrap">
                <div>
                  <label className="text-[9px] font-bold text-meter-text-dim uppercase tracking-wider block mb-1">
                    Reading Date
                  </label>
                  <input
                    type="date"
                    required
                    value={readingForm.date}
                    onChange={(e) => setReadingForm(prev => ({ ...prev, date: e.target.value }))}
                    className="meter-input py-1.5"
                  />
                </div>

                <div>
                  <label className="text-[9px] font-bold text-meter-text-dim uppercase tracking-wider block mb-1">
                    Meter Reading (kWh)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    placeholder="e.g. 10450.2"
                    value={readingForm.meterReading}
                    onChange={(e) => setReadingForm(prev => ({ ...prev, meterReading: e.target.value }))}
                    className="meter-input py-1.5 w-36 font-lcd"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="meter-btn-primary py-1.5 flex items-center gap-1.5"
              >
                <Plus size={14} />
                Submit Log
              </button>
            </form>
          </div>

          {/* Reading Form Error */}
          {readingError && (
            <div className="mx-4 md:mx-5 mt-4 p-3 text-xs font-semibold text-meter-red bg-red-950/20 border border-red-900/30 rounded-xl">
              {readingError}
            </div>
          )}

          {readingsLoading ? (
            <div className="py-12 flex flex-col items-center justify-center gap-3">
              <Loader2 size={28} className="animate-spin text-meter-green" />
              <span className="text-xs text-meter-text-dim uppercase tracking-wider font-bold">Loading period readings...</span>
            </div>
          ) : (
            <div className="flex flex-col">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[700px] text-left border-collapse">
                  <thead>
                    <tr className="bg-meter-dark/50 text-[11px] font-bold text-meter-text-dim uppercase tracking-wider border-b border-meter-border">
                      <th className="py-4 px-5 text-center">Day #</th>
                      <th className="py-4 px-5">Date</th>
                      <th className="py-4 px-5 text-right">Expected (kWh)</th>
                      <th className="py-4 px-5 text-right">Meter Value (kWh)</th>
                      <th className="py-4 px-5 text-right">Total Used</th>
                      <th className="py-4 px-5 text-right">Difference</th>
                      <th className="py-4 px-5 text-center">Source / Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {currentRows.map((row) => {
                      const isOverBudget = row.difference < 0;
                      
                      return (
                        <tr
                          key={row.dayNumber}
                          className={`border-b border-meter-border/30 text-xs md:text-sm transition-colors hover:bg-meter-surface ${
                            row.isEstimated 
                              ? 'italic text-meter-text-dim border-dashed' 
                              : 'text-white'
                          }`}
                        >
                          <td className="py-4 px-5 text-center font-bold text-[10px] text-meter-text-dim uppercase tracking-wider">
                            Day {row.dayNumber}
                          </td>
                          <td className="py-4 px-5 font-medium">
                            {formatDate(row.date)}
                          </td>
                          <td className="py-4 px-5 text-right font-medium text-meter-text-dim">
                            {row.expectedByDay.toFixed(1)}
                          </td>
                          <td className="py-4 px-5 text-right font-bold text-white font-lcd tracking-wide text-[15px]">
                            {row.meterReading.toFixed(1)}
                          </td>
                          <td className="py-4 px-5 text-right text-meter-cyan font-bold font-lcd tracking-wide">
                            {row.totalUsed.toFixed(1)}
                          </td>
                          <td className={`py-4 px-5 text-right font-bold font-lcd tracking-wide ${
                            isOverBudget 
                              ? 'text-meter-red' 
                              : 'text-meter-green'
                          }`}>
                            <span className="flex items-center justify-end gap-1.5">
                              {isOverBudget ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                              {isOverBudget ? '+' : '-'}
                              {Math.abs(row.difference).toFixed(1)} kWh
                            </span>
                          </td>
                          <td className="py-4 px-5 text-center">
                            {row.isEstimated ? (
                              <span className="text-[10px] font-bold tracking-wider px-2 py-0.5 rounded border border-meter-border text-meter-text-dim uppercase select-none">
                                Estimated
                              </span>
                            ) : (
                              <button
                                onClick={() => handleDeleteReading(row._id)}
                                className="p-1.5 rounded-lg hover:bg-red-950/30 text-meter-text-dim hover:text-meter-red transition-colors"
                                title="Remove Log"
                              >
                                <Trash2 size={16} />
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Pagination controls */}
              {totalPages > 1 && (
                <div className="p-4 border-t border-meter-border/50 flex items-center justify-between">
                  <span className="text-xs text-meter-text-dim font-bold">
                    Showing page {currentPage} of {totalPages}
                  </span>

                  <div className="flex gap-2">
                    <button
                      disabled={currentPage === 1}
                      onClick={() => setCurrentPage(currentPage - 1)}
                      className="p-1.5 rounded-lg border border-meter-border text-meter-text-dim hover:bg-meter-surface hover:text-white disabled:opacity-30 transition-colors"
                    >
                      <ChevronLeft size={16} />
                    </button>
                    <button
                      disabled={currentPage === totalPages}
                      onClick={() => setCurrentPage(currentPage + 1)}
                      className="p-1.5 rounded-lg border border-meter-border text-meter-text-dim hover:bg-meter-surface hover:text-white disabled:opacity-30 transition-colors"
                    >
                      <ChevronRight size={16} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* User Activity & Session History Panel */}
      <div className="glass-panel rounded-2xl border border-meter-border shadow-[0_0_20px_rgba(0,0,0,0.5)] overflow-hidden flex flex-col mt-6 animate-slide-up">
        <div className="p-4 md:p-5 border-b border-meter-border/50 bg-meter-surface">
          <h3 className="text-base font-bold font-orbitron text-white text-glow-green flex items-center gap-2">
            <Activity size={18} className="text-meter-green animate-pulse" />
            User Session History & Activity Log
          </h3>
          <p className="text-xs text-meter-text-dim mt-1">
            Audit logs tracking user login/logout timestamps and session durations.
          </p>
        </div>

        {sessionsLoading ? (
          <div className="py-12 flex flex-col items-center justify-center gap-3">
            <Loader2 size={28} className="animate-spin text-meter-green" />
            <span className="text-xs text-meter-text-dim uppercase tracking-wider font-bold">Loading activity logs...</span>
          </div>
        ) : sessions.length === 0 ? (
          <div className="py-8 text-center text-meter-text-dim">
            <Info size={24} className="mx-auto mb-3 opacity-50" />
            <p className="text-sm font-bold font-orbitron">No session logs recorded for this account.</p>
          </div>
        ) : (
          <div className="flex flex-col">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] text-left border-collapse">
                <thead>
                  <tr className="bg-meter-dark/50 text-[11px] font-bold text-meter-text-dim uppercase tracking-wider border-b border-meter-border">
                    <th className="py-4 px-5">Login Time</th>
                    <th className="py-4 px-5">Logout Time</th>
                    <th className="py-4 px-5">Duration</th>
                    <th className="py-4 px-5">IP Address</th>
                    <th className="py-4 px-5">Device / Browser</th>
                  </tr>
                </thead>
                <tbody>
                  {currentSessions.map((session) => {
                    const isOnline = !session.logoutTime;
                    
                    return (
                      <tr
                        key={session._id}
                        className="border-b border-meter-border/30 text-xs md:text-sm text-white transition-colors hover:bg-meter-surface"
                      >
                        <td className="py-4 px-5 font-bold">
                          {new Date(session.loginTime).toLocaleString(undefined, {
                            dateStyle: 'medium',
                            timeStyle: 'short'
                          })}
                        </td>
                        <td className="py-4 px-5 font-bold">
                          {isOnline ? (
                            <span className="text-meter-green font-bold flex items-center gap-1.5 text-glow-green">
                              <span className="w-2 h-2 rounded-full bg-meter-green animate-ping inline-block" />
                              Active Now
                            </span>
                          ) : (
                            new Date(session.logoutTime).toLocaleString(undefined, {
                              dateStyle: 'medium',
                              timeStyle: 'short'
                            })
                          )}
                        </td>
                        <td className="py-4 px-5 font-bold font-lcd tracking-wide">
                          {isOnline ? '-' : formatDuration(session.duration)}
                        </td>
                        <td className="py-4 px-5 text-meter-cyan font-lcd tracking-wide">
                          {session.ipAddress || '127.0.0.1'}
                        </td>
                        <td 
                          className="py-4 px-5 text-meter-text-dim max-w-[200px] truncate"
                          title={session.userAgent}
                        >
                          {getFriendlyUserAgent(session.userAgent)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {totalSessionPages > 1 && (
              <div className="p-4 border-t border-meter-border/50 flex items-center justify-between">
                <span className="text-xs text-meter-text-dim font-bold">
                  Showing page {sessionsPage} of {totalSessionPages}
                </span>

                <div className="flex gap-2">
                  <button
                    disabled={sessionsPage === 1}
                    onClick={() => setSessionsPage(sessionsPage - 1)}
                    className="p-1.5 rounded-lg border border-meter-border text-meter-text-dim hover:bg-meter-surface hover:text-white disabled:opacity-30 transition-colors"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <button
                    disabled={sessionsPage === totalSessionPages}
                    onClick={() => setSessionsPage(sessionsPage + 1)}
                    className="p-1.5 rounded-lg border border-meter-border text-meter-text-dim hover:bg-meter-surface hover:text-white disabled:opacity-30 transition-colors"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminUserDetail;
