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
        className="flex items-center gap-1.5 text-xs font-bold text-meter-text-dim hover:text-meter-green transition-colors uppercase tracking-wider mb-6"
      >
        <ArrowLeft size={14} />
        Back to Dashboard
      </Link>

      <div className="glass-panel border border-meter-border rounded-2xl p-6 md:p-8 animate-slide-up relative overflow-hidden">
        {/* Subtle green top border accent */}
        <div className="absolute top-0 left-0 right-0 h-[2px]"
          style={{ background: 'linear-gradient(90deg, transparent, #00ff88, transparent)' }} />

        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center glow-green"
              style={{ background: 'linear-gradient(135deg, #00ff88, #00cc6a)' }}>
            <Calendar size={20} className="text-meter-black" />
          </div>
          <div>
            <h2 className="text-xl font-bold font-orbitron text-white text-glow-green">
              Initialize Billing Period
            </h2>
            <p className="text-xs text-meter-text-dim mt-0.5">
              Set up your starting meter reading and subsidy allowance for the month
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          {error && (
            <div className="p-3 text-xs font-semibold text-meter-red bg-red-950/20 border border-red-900/30 rounded-xl animate-fade-in">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-meter-text-dim uppercase tracking-wider block mb-1.5">
                Start Date
              </label>
              <div className="relative">
                <input
                  type="date"
                  required
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="meter-input pl-10"
                />
                <Calendar size={16} className="absolute left-3.5 top-3.5 text-meter-text-dim" />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-meter-text-dim uppercase tracking-wider block mb-1.5">
                Period Label
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  placeholder="e.g. May 2026"
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  className="meter-input pl-10"
                />
                <RefreshCw size={16} className="absolute left-3.5 top-3.5 text-meter-text-dim" />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-meter-text-dim uppercase tracking-wider block mb-1.5">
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
                  className="meter-input pl-10 font-lcd text-lg"
                />
                <Zap size={16} className="absolute left-3.5 top-3.5 text-meter-text-dim" />
              </div>
              <span className="text-[10px] font-semibold text-meter-text-dim mt-1.5 block">
                Daily average: <strong className="text-meter-green">{(subsidyKwh / totalDays).toFixed(2)} kWh/day</strong>
              </span>
            </div>

            <div>
              <label className="text-xs font-bold text-meter-text-dim uppercase tracking-wider block mb-1.5">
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
                  className="meter-input pl-10"
                />
                <BarChart2 size={16} className="absolute left-3.5 top-3.5 text-meter-text-dim" />
              </div>
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-meter-text-dim uppercase tracking-wider block mb-1.5">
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
                className="meter-input pl-10 font-lcd text-lg"
              />
              <Zap size={16} className="absolute left-3.5 top-3.5 text-meter-text-dim" />
            </div>
            <p className="text-[10px] text-meter-text-dim mt-1.5 leading-normal">
              Enter the exact reading on the first day of your billing period. This serves as the baseline for consumption calculations.
            </p>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="meter-btn-primary w-full flex items-center justify-center gap-1.5 mt-2"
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
