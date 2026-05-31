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
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-2">
        <Loader2 size={32} className="animate-spin text-brand-500" />
        <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">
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

  return (
    <div className="flex flex-col gap-6 animate-slide-up">
      {/* Navigation and Back */}
      <div className="flex items-center justify-between">
        <Link
          to="/admin"
          className="flex items-center gap-1.5 text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-brand-500 transition-colors uppercase tracking-wider"
        >
          <ArrowLeft size={14} />
          Back to Directory
        </Link>
        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
          User Operations Node
        </span>
      </div>

      {/* User Info Header Panel */}
      <div className="glass-panel p-5 md:p-6 rounded-3xl border border-slate-200/50 dark:border-dark-border/50 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-4 flex-wrap sm:flex-nowrap">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-brand-600 to-brand-500 text-white flex items-center justify-center shadow-md">
            <User size={26} />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg md:text-xl font-bold text-slate-900 dark:text-white">
                {user?.name}
              </h2>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                user?.role === 'admin' 
                  ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/20 dark:text-indigo-400' 
                  : 'bg-slate-100 text-slate-700 dark:bg-dark-hover dark:text-slate-400'
              }`}>
                {user?.role}
              </span>
            </div>
            
            <div className="flex items-center gap-4 mt-1.5 flex-wrap">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1">
                <Mail size={12} className="text-slate-400" />
                {user?.email}
              </span>
              {user?.houseNumber && (
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1">
                  <Home size={12} className="text-slate-400" />
                  House Unit: {user.houseNumber}
                </span>
              )}
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1">
                <Calendar size={12} className="text-slate-400" />
                Registered: {new Date(user?.createdAt).toLocaleDateString()}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-end flex-shrink-0 text-center sm:text-right">
          <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
            Total Cycles Active
          </span>
          <strong className="text-2xl font-bold text-slate-800 dark:text-white mt-0.5">
            {periods.length}
          </strong>
        </div>
      </div>

      {/* Main Split Layout: Periods and Form */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Billing Periods List Section */}
        <div className="lg:col-span-2 flex flex-col gap-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <FileSpreadsheet size={18} className="text-slate-400" />
              Billing Periods
            </h3>
            
            <button
              onClick={() => setIsAddingPeriod(!isAddingPeriod)}
              className="px-3.5 py-1.5 rounded-xl text-xs font-bold text-white bg-slate-800 dark:bg-dark-hover hover:bg-slate-700 dark:hover:bg-dark-hover/80 transition-colors flex items-center gap-1"
            >
              {isAddingPeriod ? <X size={13} /> : <Plus size={13} />}
              {isAddingPeriod ? 'Cancel' : 'Initialize Period'}
            </button>
          </div>

          {/* Create Period Form (Collapsible) */}
          {isAddingPeriod && (
            <div className="glass-panel p-5 rounded-3xl border border-brand-200/50 dark:border-brand-500/10 shadow-sm animate-slide-up">
              <h4 className="text-xs font-bold text-slate-800 dark:text-white uppercase tracking-wider mb-4 flex items-center gap-1">
                <PlusCircle size={14} className="text-brand-500" />
                Configure New Period Settings
              </h4>

              {periodError && (
                <div className="mb-4 p-3 text-xs font-semibold text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/20 border border-red-200/30 rounded-2xl">
                  {periodError}
                </div>
              )}

              <form onSubmit={handleCreatePeriod} className="flex flex-col gap-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block mb-1">
                      Start Date
                    </label>
                    <input
                      type="date"
                      required
                      value={periodForm.startDate}
                      onChange={(e) => setPeriodForm(prev => ({ ...prev, startDate: e.target.value }))}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-dark-border/60 bg-transparent text-xs focus:outline-none focus:border-brand-500 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block mb-1">
                      Period Label
                    </label>
                    <input
                      type="text"
                      required
                      value={periodForm.label}
                      onChange={(e) => setPeriodForm(prev => ({ ...prev, label: e.target.value }))}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-dark-border/60 bg-transparent text-xs focus:outline-none focus:border-brand-500 dark:text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block mb-1">
                      Subsidy Cap (kWh)
                    </label>
                    <input
                      type="number"
                      required
                      min="1"
                      value={periodForm.subsidyKwh}
                      onChange={(e) => setPeriodForm(prev => ({ ...prev, subsidyKwh: e.target.value }))}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-dark-border/60 bg-transparent text-xs focus:outline-none focus:border-brand-500 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block mb-1">
                      Total Cycle Days
                    </label>
                    <input
                      type="number"
                      required
                      min="28"
                      max="31"
                      value={periodForm.totalDays}
                      onChange={(e) => setPeriodForm(prev => ({ ...prev, totalDays: e.target.value }))}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-dark-border/60 bg-transparent text-xs focus:outline-none focus:border-brand-500 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block mb-1">
                      Start Reading (kWh)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      required
                      placeholder="e.g. 10420"
                      value={periodForm.startReading}
                      onChange={(e) => setPeriodForm(prev => ({ ...prev, startReading: e.target.value }))}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-dark-border/60 bg-transparent text-xs focus:outline-none focus:border-brand-500 dark:text-white"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-brand-600 to-brand-500 hover:shadow-md transition-all flex items-center justify-center gap-1.5"
                >
                  <Plus size={14} />
                  Initialize Period
                </button>
              </form>
            </div>
          )}

          {/* Periods Cards List */}
          {periods.length === 0 ? (
            <div className="glass-panel p-8 rounded-3xl text-center border border-slate-200/50 dark:border-dark-border/50 text-slate-400 dark:text-slate-500">
              <Activity size={24} className="mx-auto mb-2 opacity-55" />
              <p className="text-sm font-semibold">No active billing periods initialized for this user.</p>
              <p className="text-xs mt-1">Configure period baseline metrics to log meter readings.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {periods.map((p) => {
                const statusColors = getStatusColors(p.summary?.status);
                const isSelected = selectedPeriod?._id === p._id;
                
                return (
                  <div
                    key={p._id}
                    className={`glass-panel p-5 rounded-3xl border transition-all flex flex-col justify-between gap-4 cursor-pointer hover:shadow-sm ${
                      isSelected 
                        ? 'border-brand-500 ring-1 ring-brand-500 shadow-sm' 
                        : 'border-slate-200/50 dark:border-dark-border/50'
                    }`}
                    onClick={() => setSelectedPeriod(isSelected ? null : p)}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <strong className="text-sm font-bold text-slate-800 dark:text-white block">
                          {p.label}
                        </strong>
                        <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${statusColors.badge}`}>
                          {p.summary?.status}
                        </span>
                      </div>
                      
                      <span className="text-[10px] text-slate-400 dark:text-slate-500 block mt-1">
                        Started: {formatDate(p.startDate)} ({p.totalDays} Days)
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-center">
                      <div className="p-2 bg-slate-50/50 dark:bg-dark-hover/40 border border-slate-100/50 dark:border-dark-border/20 rounded-xl">
                        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">
                          Allowance
                        </span>
                        <strong className="text-xs font-bold text-slate-700 dark:text-slate-200 block mt-0.5">
                          {p.subsidyKwh} kWh
                        </strong>
                      </div>

                      <div className="p-2 bg-slate-50/50 dark:bg-dark-hover/40 border border-slate-100/50 dark:border-dark-border/20 rounded-xl">
                        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">
                          Projected EOM
                        </span>
                        <strong className={`text-xs font-bold block mt-0.5 ${
                          p.summary?.projectedTotal > p.subsidyKwh
                            ? 'text-red-500 dark:text-red-400'
                            : 'text-emerald-500 dark:text-emerald-400'
                        }`}>
                          {p.summary?.projectedTotal != null ? p.summary.projectedTotal.toFixed(1) : '0.0'} kWh
                        </strong>
                      </div>
                    </div>

                    <div className="flex items-center justify-between border-t border-slate-100 dark:border-dark-border/20 pt-3">
                      <span className="text-[10px] font-bold text-brand-500">
                        {isSelected ? 'Currently Selected' : 'Click to Manage'}
                      </span>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeletePeriod(p._id, p.label);
                        }}
                        className="p-1.5 rounded-lg border border-slate-200 dark:border-dark-border/50 text-slate-400 hover:text-red-500 hover:border-red-200 transition-colors"
                        title="Delete Period & Readings"
                      >
                        <Trash2 size={13} />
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
          <div className="glass-panel p-5 rounded-3xl border border-slate-200/50 dark:border-dark-border/50 flex flex-col gap-4 shadow-sm">
            <h3 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-100 dark:border-dark-border/20 pb-3">
              <Zap size={14} className="text-amber-500 animate-pulse" />
              Projections Summary
            </h3>

            {!selectedPeriod ? (
              <div className="py-6 text-center text-slate-400 dark:text-slate-500">
                <Info size={18} className="mx-auto mb-1.5 text-slate-300 dark:text-slate-600" />
                <p className="text-xs font-medium leading-normal">
                  Select a billing period on the left to see projections and manage daily logs.
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                    Active Period
                  </span>
                  <strong className="text-base font-bold text-slate-800 dark:text-white block mt-0.5">
                    {selectedPeriod.label}
                  </strong>
                </div>

                <div className="flex flex-col gap-2">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-semibold text-slate-500 dark:text-slate-400">Total Consumption</span>
                    <strong className="font-bold text-slate-800 dark:text-white">
                      {selectedPeriod.summary?.totalUsed != null ? selectedPeriod.summary.totalUsed.toFixed(1) : '0.0'} kWh
                    </strong>
                  </div>

                  <div className="flex justify-between items-center text-xs">
                    <span className="font-semibold text-slate-500 dark:text-slate-400">Average Consumption</span>
                    <strong className="font-bold text-slate-800 dark:text-white">
                      {selectedPeriod.summary?.actualDailyAvg != null ? selectedPeriod.summary.actualDailyAvg.toFixed(2) : '0.00'} kWh/day
                    </strong>
                  </div>

                  <div className="flex justify-between items-center text-xs">
                    <span className="font-semibold text-slate-500 dark:text-slate-400">Daily Cap Allowance</span>
                    <strong className="font-bold text-slate-800 dark:text-white text-brand-500">
                      {selectedPeriod.dailyAvg != null ? selectedPeriod.dailyAvg.toFixed(2) : '0.00'} kWh/day
                    </strong>
                  </div>

                  <div className="flex justify-between items-center text-xs">
                    <span className="font-semibold text-slate-500 dark:text-slate-400">Days Logged</span>
                    <strong className="font-bold text-slate-800 dark:text-white">
                      {selectedPeriod.summary?.daysLogged} / {selectedPeriod.totalDays}
                    </strong>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="mt-2 border-t border-slate-100 dark:border-dark-border/20 pt-3">
                  <div className="flex items-center justify-between text-[10px] font-bold uppercase mb-1">
                    <span className="text-slate-400">Cycle Progress</span>
                    <span className="text-slate-500 dark:text-slate-300">
                      {Math.round((selectedPeriod.summary?.daysLogged / selectedPeriod.totalDays) * 100)}%
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 dark:bg-dark-hover h-2 rounded-full overflow-hidden">
                    <div 
                      className="bg-brand-500 h-full rounded-full transition-all duration-500"
                      style={{ width: `${Math.min((selectedPeriod.summary?.daysLogged / selectedPeriod.totalDays) * 100, 100)}%` }}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Selected Period Readings Log Panel */}
      {selectedPeriod && (
        <div className="glass-panel rounded-3xl border border-slate-200/50 dark:border-dark-border/50 shadow-sm overflow-hidden flex flex-col animate-slide-up">
          <div className="p-4 md:p-5 border-b border-slate-100 dark:border-dark-border/30 flex items-center justify-between flex-wrap gap-4">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                Daily Readings Log for {selectedPeriod.label}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Italicized rows denote auto-estimated gap calculations.
              </p>
            </div>

            {/* Inline Add Meter Reading Form */}
            <form onSubmit={handleAddReading} className="flex items-end gap-3 flex-wrap sm:flex-nowrap">
              <div className="flex gap-2.5 flex-wrap sm:flex-nowrap">
                <div>
                  <label className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block mb-0.5">
                    Reading Date
                  </label>
                  <input
                    type="date"
                    required
                    value={readingForm.date}
                    onChange={(e) => setReadingForm(prev => ({ ...prev, date: e.target.value }))}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-dark-border/60 bg-transparent text-xs focus:outline-none focus:border-brand-500 dark:text-white"
                  />
                </div>

                <div>
                  <label className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block mb-0.5">
                    Meter Reading (kWh)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    placeholder="e.g. 10450.2"
                    value={readingForm.meterReading}
                    onChange={(e) => setReadingForm(prev => ({ ...prev, meterReading: e.target.value }))}
                    className="px-3 py-1.5 w-36 rounded-xl border border-slate-200 dark:border-dark-border/60 bg-transparent text-xs focus:outline-none focus:border-brand-500 dark:text-white"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="px-4 py-1.5 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-brand-600 to-brand-500 hover:shadow-md transition-all flex items-center gap-1 select-none"
              >
                <Plus size={13} />
                Submit Log
              </button>
            </form>
          </div>

          {/* Reading Form Error */}
          {readingError && (
            <div className="mx-4 md:mx-5 mt-4 p-3 text-xs font-semibold text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/20 border border-red-200/30 rounded-2xl">
              {readingError}
            </div>
          )}

          {readingsLoading ? (
            <div className="py-12 flex flex-col items-center justify-center gap-2">
              <Loader2 size={24} className="animate-spin text-brand-500" />
              <span className="text-xs text-slate-400">Loading period readings...</span>
            </div>
          ) : (
            <div className="flex flex-col">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[700px] text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50/50 dark:bg-dark-hover/30 text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider border-b border-slate-100 dark:border-dark-border/20">
                      <th className="py-3 px-5 text-center">Day #</th>
                      <th className="py-3 px-5">Date</th>
                      <th className="py-3 px-5 text-right">Expected (kWh)</th>
                      <th className="py-3 px-5 text-right">Meter Value (kWh)</th>
                      <th className="py-3 px-5 text-right">Total Used</th>
                      <th className="py-3 px-5 text-right">Difference</th>
                      <th className="py-3 px-5 text-center">Source / Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {currentRows.map((row) => {
                      const isOverBudget = row.difference < 0;
                      
                      return (
                        <tr
                          key={row.dayNumber}
                          className={`border-b border-slate-100/50 dark:border-dark-border/10 text-xs md:text-sm transition-colors hover:bg-slate-50/30 dark:hover:bg-dark-hover/10 ${
                            row.isEstimated 
                              ? 'italic text-slate-400 dark:text-slate-500 border-dashed border-slate-200 dark:border-dark-border/30' 
                              : 'font-semibold text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          <td className="py-3.5 px-5 text-center font-bold text-[10px] text-slate-400 uppercase tracking-wider">
                            Day {row.dayNumber}
                          </td>
                          <td className="py-3.5 px-5">
                            {formatDate(row.date)}
                          </td>
                          <td className="py-3.5 px-5 text-right font-medium text-slate-500 dark:text-slate-400">
                            {row.expectedByDay.toFixed(1)} kWh
                          </td>
                          <td className="py-3.5 px-5 text-right font-bold text-slate-800 dark:text-white">
                            {row.meterReading.toFixed(1)}
                          </td>
                          <td className="py-3.5 px-5 text-right text-slate-600 dark:text-slate-300">
                            {row.totalUsed.toFixed(1)} kWh
                          </td>
                          <td className={`py-3.5 px-5 text-right font-bold ${
                            isOverBudget 
                              ? 'text-orange-600 dark:text-orange-400' 
                              : 'text-emerald-600 dark:text-emerald-400'
                          }`}>
                            <span className="flex items-center justify-end gap-1">
                              {isOverBudget ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                              {isOverBudget ? '+' : '-'}
                              {Math.abs(row.difference).toFixed(1)} kWh
                            </span>
                          </td>
                          <td className="py-3.5 px-5 text-center">
                            {row.isEstimated ? (
                              <span className="text-[10px] font-bold tracking-wider px-2 py-0.5 rounded bg-slate-100 dark:bg-dark-hover text-slate-400 dark:text-slate-500 uppercase select-none">
                                Estimated
                              </span>
                            ) : (
                              <button
                                onClick={() => handleDeleteReading(row._id)}
                                className="p-1 rounded hover:bg-red-50 dark:hover:bg-red-950/20 text-slate-400 hover:text-red-500"
                                title="Remove Log"
                              >
                                <Trash2 size={13} />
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
                <div className="p-4 border-t border-slate-100 dark:border-dark-border/20 flex items-center justify-between">
                  <span className="text-xs text-slate-400 dark:text-slate-500 font-medium">
                    Showing page {currentPage} of {totalPages}
                  </span>

                  <div className="flex gap-1.5">
                    <button
                      disabled={currentPage === 1}
                      onClick={() => setCurrentPage(currentPage - 1)}
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-dark-border/50 text-slate-500 hover:bg-slate-50 dark:hover:bg-dark-hover disabled:opacity-40"
                    >
                      <ChevronLeft size={16} />
                    </button>
                    <button
                      disabled={currentPage === totalPages}
                      onClick={() => setCurrentPage(currentPage + 1)}
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-dark-border/50 text-slate-500 hover:bg-slate-50 dark:hover:bg-dark-hover disabled:opacity-40"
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
      <div className="glass-panel rounded-3xl border border-slate-200/50 dark:border-dark-border/50 shadow-sm overflow-hidden flex flex-col mt-6 animate-slide-up">
        <div className="p-4 md:p-5 border-b border-slate-100 dark:border-dark-border/30">
          <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
            <Activity size={18} className="text-brand-500 animate-pulse" />
            User Session History & Activity Log
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Audit logs tracking user login/logout timestamps and session durations.
          </p>
        </div>

        {sessionsLoading ? (
          <div className="py-12 flex flex-col items-center justify-center gap-2">
            <Loader2 size={24} className="animate-spin text-brand-500" />
            <span className="text-xs text-slate-400">Loading activity logs...</span>
          </div>
        ) : sessions.length === 0 ? (
          <div className="py-8 text-center text-slate-400 dark:text-slate-500">
            <Info size={24} className="mx-auto mb-2 opacity-55" />
            <p className="text-sm font-semibold">No session logs recorded for this account.</p>
          </div>
        ) : (
          <div className="flex flex-col">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/50 dark:bg-dark-hover/30 text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider border-b border-slate-100 dark:border-dark-border/20">
                    <th className="py-3 px-5">Login Time</th>
                    <th className="py-3 px-5">Logout Time</th>
                    <th className="py-3 px-5">Duration</th>
                    <th className="py-3 px-5">IP Address</th>
                    <th className="py-3 px-5">Device / Browser</th>
                  </tr>
                </thead>
                <tbody>
                  {currentSessions.map((session) => {
                    const isOnline = !session.logoutTime;
                    
                    return (
                      <tr
                        key={session._id}
                        className="border-b border-slate-100/50 dark:border-dark-border/10 text-xs md:text-sm text-slate-700 dark:text-slate-200 transition-colors hover:bg-slate-50/30 dark:hover:bg-dark-hover/10"
                      >
                        <td className="py-3.5 px-5 font-semibold">
                          {new Date(session.loginTime).toLocaleString(undefined, {
                            dateStyle: 'medium',
                            timeStyle: 'short'
                          })}
                        </td>
                        <td className="py-3.5 px-5 font-semibold">
                          {isOnline ? (
                            <span className="text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1">
                              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping inline-block" />
                              Active Now
                            </span>
                          ) : (
                            new Date(session.logoutTime).toLocaleString(undefined, {
                              dateStyle: 'medium',
                              timeStyle: 'short'
                            })
                          )}
                        </td>
                        <td className="py-3.5 px-5 font-semibold">
                          {isOnline ? '-' : formatDuration(session.duration)}
                        </td>
                        <td className="py-3.5 px-5 text-slate-500 dark:text-slate-400">
                          {session.ipAddress || '127.0.0.1'}
                        </td>
                        <td 
                          className="py-3.5 px-5 text-slate-500 dark:text-slate-400 max-w-[200px] truncate"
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
              <div className="p-4 border-t border-slate-100 dark:border-dark-border/20 flex items-center justify-between">
                <span className="text-xs text-slate-400 dark:text-slate-500 font-medium">
                  Showing page {sessionsPage} of {totalSessionPages}
                </span>

                <div className="flex gap-1.5">
                  <button
                    disabled={sessionsPage === 1}
                    onClick={() => setSessionsPage(sessionsPage - 1)}
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-dark-border/50 text-slate-500 hover:bg-slate-50 dark:hover:bg-dark-hover disabled:opacity-40"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <button
                    disabled={sessionsPage === totalSessionPages}
                    onClick={() => setSessionsPage(sessionsPage + 1)}
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-dark-border/50 text-slate-500 hover:bg-slate-50 dark:hover:bg-dark-hover disabled:opacity-40"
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
