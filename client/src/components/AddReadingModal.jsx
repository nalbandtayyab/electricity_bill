import React, { useState, useEffect } from 'react';
// Let's write local UTC helper functions on the client!
import { X, Calendar, Zap, Loader2 } from 'lucide-react';
import apiClient from '../api/client';
import toast from 'react-hot-toast';

export const AddReadingModal = ({ isOpen, onClose, period, onSuccess }) => {
  const [date, setDate] = useState(() => {
    const today = new Date();
    // format as YYYY-MM-DD
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  });
  const [meterReading, setMeterReading] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [expectedHint, setExpectedHint] = useState(null);

  // Calculate UTC day number and expected reading value on date change
  useEffect(() => {
    if (!date || !period) return;
    
    try {
      const getUtcDateOnly = (dateStr) => {
        const [y, m, d] = dateStr.split('-').map(Number);
        return new Date(Date.UTC(y, m - 1, d));
      };

      const readingUtc = getUtcDateOnly(date);
      const startUtc = new Date(period.startDate);
      const startUtcMidnight = new Date(Date.UTC(startUtc.getUTCFullYear(), startUtc.getUTCMonth(), startUtc.getUTCDate()));

      const diffMs = readingUtc.getTime() - startUtcMidnight.getTime();
      const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));
      const dayNumber = diffDays + 1;

      if (dayNumber >= 1 && dayNumber <= period.totalDays) {
        const expectedUsed = dayNumber * period.dailyAvg;
        const hint = period.startReading + expectedUsed;
        setExpectedHint(hint.toFixed(1));
      } else {
        setExpectedHint(null);
      }
    } catch (e) {
      setExpectedHint(null);
    }
  }, [date, period]);

  if (!isOpen || !period) return null;

  // Max date is today (prevent future dates)
  const today = new Date();
  const maxDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!date || !meterReading) {
      setError('Please fill in all fields.');
      return;
    }

    const readingVal = Number(meterReading);
    if (isNaN(readingVal) || readingVal < 0) {
      setError('Please enter a valid meter reading.');
      return;
    }

    if (readingVal < period.startReading) {
      setError(`Reading cannot be less than the period start reading of ${period.startReading} kWh.`);
      return;
    }

    setLoading(true);
    setError('');

    try {
      const res = await apiClient.post(`/periods/${period._id}/readings`, {
        date,
        meterReading: readingVal
      });

      const { reading } = res.data;
      
      // Calculate custom toast output
      const diff = reading.difference;
      if (diff >= 0) {
        toast.success(`Reading saved! Saved ${Math.abs(diff).toFixed(1)} kWh under today's average.`);
      } else {
        toast.error(`Reading saved! Used ${Math.abs(diff).toFixed(1)} kWh over today's average.`, {
          icon: '⚠️'
        });
      }

      onSuccess();
      onClose();
      // Reset reading input
      setMeterReading('');
    } catch (err) {
      const msg = err.response?.data?.error || 'Failed to submit meter reading.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-md bg-white dark:bg-dark-card border border-slate-200/50 dark:border-dark-border/50 rounded-2xl shadow-xl p-6 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-dark-border/30">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-brand-50 text-brand-500 dark:bg-brand-500/10">
              <Zap size={18} className="fill-current" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              Log Meter Reading
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-dark-hover transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-4">
          {error && (
            <div className="p-3 text-xs font-semibold text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/20 border border-red-200/30 rounded-xl">
              {error}
            </div>
          )}

          <div>
            <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block mb-1">
              Reading Date
            </label>
            <div className="relative">
              <input
                type="date"
                required
                max={maxDate}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-dark-border/60 bg-transparent text-sm focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 dark:text-white"
              />
              <Calendar size={16} className="absolute left-3.5 top-3.5 text-slate-400" />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block mb-1">
              Meter Reading (kWh)
            </label>
            <div className="relative">
              <input
                type="number"
                step="0.1"
                required
                placeholder={expectedHint ? `Expected: ~${expectedHint} kWh` : "Enter meter reading"}
                value={meterReading}
                onChange={(e) => setMeterReading(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-dark-border/60 bg-transparent text-sm focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 dark:text-white"
              />
              <Zap size={16} className="absolute left-3.5 top-3.5 text-slate-400" />
            </div>
            {expectedHint && (
              <span className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 mt-1.5 block text-right">
                Uniform target on this day: <strong className="text-brand-500">{expectedHint} kWh</strong>
              </span>
            )}
          </div>

          <div className="mt-4 flex gap-2 justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-sm font-semibold border border-slate-200 dark:border-dark-border/50 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-dark-hover transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-brand-600 to-brand-500 hover:shadow-md hover:shadow-brand-500/20 active:scale-95 disabled:scale-100 disabled:opacity-50 transition-all flex items-center gap-1.5"
            >
              {loading ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Saving...
                </>
              ) : (
                'Save Reading'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
export default AddReadingModal;
