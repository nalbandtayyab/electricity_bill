import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import apiClient from '../api/client';
import toast from 'react-hot-toast';
import { Calendar, Zap, RefreshCw, BarChart2, Loader2, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

export const NewPeriod = () => {
  const navigate = useNavigate();
  const [startDate, setStartDate] = useState(() => {
    const today = new Date();
    // Start of current month
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    return `${yyyy}-${mm}-01`;
  });
  const [totalDays, setTotalDays] = useState(30);
  const [subsidyKwh, setSubsidyKwh] = useState(108);
  const [startReading, setStartReading] = useState('');
  const [label, setLabel] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Auto-calculate billing days and set default label on startDate changes
  useEffect(() => {
    if (!startDate) return;
    
    try {
      const [year, month, day] = startDate.split('-').map(Number);
      const daysInMonth = new Date(year, month, 0).getDate();
      setTotalDays(daysInMonth);
      
      const months = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
      ];
      setLabel(`${months[month - 1]} ${year}`);
    } catch (e) {
      console.error(e);
    }
  }, [startDate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!startDate || !totalDays || !subsidyKwh || startReading === '') {
      setError('Please fill in all fields.');
      return;
    }

    const totalDaysVal = Number(totalDays);
    const subsidyVal = Number(subsidyKwh);
    const readingVal = Number(startReading);

    if (isNaN(totalDaysVal) || totalDaysVal < 28 || totalDaysVal > 31) {
      setError('Billing cycle days must be between 28 and 31.');
      return;
    }

    if (isNaN(subsidyVal) || subsidyVal <= 0) {
      setError('Subsidy cap must be greater than 0.');
      return;
    }

    if (isNaN(readingVal) || readingVal < 0) {
      setError('Starting meter reading cannot be negative.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      await apiClient.post('/periods', {
        label,
        startDate,
        totalDays: totalDaysVal,
        subsidyKwh: subsidyVal,
        startReading: readingVal
      });

      toast.success(`Billing Period "${label}" created successfully!`);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create billing period.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto py-4">
      <Link
        to="/dashboard"
        className="flex items-center gap-1.5 text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-brand-500 transition-colors uppercase tracking-wider mb-6"
      >
        <ArrowLeft size={14} />
        Back to Dashboard
      </Link>

      <div className="bg-white dark:bg-dark-card border border-slate-200/50 dark:border-dark-border/50 rounded-3xl shadow-xl p-6 md:p-8 animate-slide-up">
        <div className="flex items-center gap-2 mb-6">
          <div className="p-2.5 rounded-2xl bg-brand-50 text-brand-500 dark:bg-brand-500/10">
            <Calendar size={20} />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              Initialize Billing Period
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Set up your starting meter reading and subsidy allowance for the month
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          {error && (
            <div className="p-3 text-xs font-semibold text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/20 border border-red-200/30 rounded-2xl animate-fade-in">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block mb-1">
                Start Date
              </label>
              <div className="relative">
                <input
                  type="date"
                  required
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-slate-200 dark:border-dark-border/60 bg-transparent text-sm focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 dark:text-white"
                />
                <Calendar size={16} className="absolute left-3.5 top-3.5 text-slate-400" />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block mb-1">
                Period Label
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  placeholder="e.g. May 2026"
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-slate-200 dark:border-dark-border/60 bg-transparent text-sm focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 dark:text-white"
                />
                <RefreshCw size={16} className="absolute left-3.5 top-3.5 text-slate-400" />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block mb-1">
                Subsidy Allowance (kWh)
              </label>
              <div className="relative">
                <input
                  type="number"
                  required
                  min="1"
                  step="1"
                  placeholder="e.g. 108"
                  value={subsidyKwh}
                  onChange={(e) => setSubsidyKwh(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-slate-200 dark:border-dark-border/60 bg-transparent text-sm focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 dark:text-white"
                />
                <Zap size={16} className="absolute left-3.5 top-3.5 text-slate-400" />
              </div>
              <span className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 mt-1 block">
                Daily average: <strong className="text-brand-500">{(subsidyKwh / totalDays).toFixed(2)} kWh/day</strong>
              </span>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block mb-1">
                Total Days in Cycle
              </label>
              <div className="relative">
                <input
                  type="number"
                  required
                  min="28"
                  max="31"
                  value={totalDays}
                  onChange={(e) => setTotalDays(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-slate-200 dark:border-dark-border/60 bg-transparent text-sm focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 dark:text-white"
                />
                <BarChart2 size={16} className="absolute left-3.5 top-3.5 text-slate-400" />
              </div>
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block mb-1">
              Starting Meter Reading (kWh)
            </label>
            <div className="relative">
              <input
                type="number"
                step="0.1"
                required
                placeholder="e.g. 12720.4"
                value={startReading}
                onChange={(e) => setStartReading(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-slate-200 dark:border-dark-border/60 bg-transparent text-sm focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 dark:text-white"
              />
              <Zap size={16} className="absolute left-3.5 top-3.5 text-slate-400" />
            </div>
            <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1.5 leading-normal">
              Enter the exact reading on the first day of your billing period. This serves as the baseline for consumption calculations.
            </p>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-2xl text-sm font-bold text-white bg-gradient-to-r from-brand-600 to-brand-500 hover:shadow-lg hover:shadow-brand-500/25 active:scale-[0.98] disabled:scale-100 disabled:opacity-50 transition-all flex items-center justify-center gap-1.5 mt-2"
          >
            {loading ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Initializing...
              </>
            ) : (
              'Create Period'
            )}
          </button>
        </form>
      </div>
    </div>
  );
};
