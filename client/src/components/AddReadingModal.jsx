import React, { useState, useEffect } from 'react';
import apiClient from '../api/client';
import { X, Zap, Loader2, Calendar } from 'lucide-react';

export const AddReadingModal = ({ isOpen, onClose, period, onSuccess, isDemoMode = false, tourActive = false }) => {
  const [reading, setReading] = useState('');
  const [dateStr, setDateStr] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Initialize date only when modal opens
  useEffect(() => {
    if (isOpen) {
      setDateStr(new Date().toISOString().split('T')[0]);
      setReading('');
      setError('');
    }
  }, [isOpen]);

  if (!isOpen || !period) return null;

  // Calculate dynamic expected value based on selected date
  const selectedDate = dateStr ? new Date(dateStr) : new Date();
  const startDate = new Date(period.startDate);
  const diffTime = selectedDate.getTime() - startDate.getTime();
  const diffDays = Math.max(1, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
  const expectedKwh = period.startReading + (period.dailyAvg * diffDays);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!reading || !dateStr) return;

    setLoading(true);
    setError('');

    if (isDemoMode) {
      // Intercept and simulate successful save in demo mode
      setTimeout(() => {
        setLoading(false);
        setReading('');
        onSuccess(Number(reading));
        onClose();
      }, 700);
      return;
    }

    try {
      await apiClient.post(`/periods/${period._id}/readings`, {
        date: dateStr,
        meterReading: Number(reading)
      });
      setReading('');
      onSuccess();
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to add reading');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`fixed inset-0 flex items-center justify-center p-4 ${tourActive ? 'z-[10002] pointer-events-none' : 'z-[10000] bg-meter-black/80 backdrop-blur-sm animate-fade-in'}`}>
      <div 
        className={`tour-target-modal-content glass-panel w-full max-w-md rounded-2xl overflow-hidden shadow-[0_0_50px_rgba(0,255,136,0.15)] animate-slide-up ${tourActive ? 'pointer-events-auto' : ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-meter-border flex items-center justify-between relative">
          <div className="flex items-center gap-3">
            <div className="bg-meter-green-muted p-1.5 rounded-lg border border-meter-green/20">
              <Zap size={18} className="text-meter-green fill-current" />
            </div>
            <h3 className="font-orbitron font-bold text-lg text-white">
              Log Meter Reading
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-meter-text-dim hover:text-white transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            {error && (
              <div className="p-3 text-xs font-bold text-meter-red bg-red-950/20 border border-red-900/30 rounded-xl">
                {error}
              </div>
            )}

            {/* Reading Date Field */}
            <div>
              <label className="text-[11px] font-bold text-meter-text-dim uppercase tracking-wider block mb-2">
                Reading Date
              </label>
              <div className="relative">
                <input
                  type="date"
                  value={dateStr}
                  onChange={(e) => setDateStr(e.target.value)}
                  max={new Date().toISOString().split('T')[0]} // Optional: prevent future dates
                  className="w-full bg-meter-surface border border-meter-border rounded-xl py-3 pl-4 pr-10 text-sm font-bold text-white focus:outline-none focus:border-meter-green focus:shadow-[0_0_10px_rgba(0,255,136,0.2)] transition-all cursor-pointer"
                  required
                />
                <Calendar size={18} className="absolute right-4 top-1/2 -translate-y-1/2 text-meter-text-dim pointer-events-none" />
              </div>
            </div>

            {/* Meter Reading Field */}
            <div>
              <label className="text-[11px] font-bold text-meter-text-dim uppercase tracking-wider block mb-2">
                Meter Reading (kWh)
              </label>
              <div className="relative">
                <Zap size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-meter-text-dim" />
                <input
                  type="number"
                  step="0.1"
                  required
                  placeholder={`Expected: ~${expectedKwh.toFixed(1)} kWh`}
                  value={reading}
                  onChange={(e) => setReading(e.target.value)}
                  className="w-full bg-meter-surface border border-meter-border rounded-xl py-3 pl-10 pr-4 text-sm font-bold text-white focus:outline-none focus:border-meter-green focus:shadow-[0_0_10px_rgba(0,255,136,0.2)] font-lcd tracking-wide transition-all"
                  autoFocus
                />
              </div>
              <div className="text-right mt-2">
                <span className="text-[10px] font-bold text-meter-text-dim">
                  Uniform target on this day: <span className="text-meter-cyan">{expectedKwh.toFixed(1)} kWh</span>
                </span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="mt-4 flex justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 rounded-xl text-sm font-bold border border-meter-border text-meter-text-dim hover:text-white hover:bg-meter-surface transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading || !reading || !dateStr}
                className="meter-btn-primary px-6 py-2.5 rounded-xl flex items-center justify-center gap-2"
              >
                {loading && <Loader2 size={16} className="animate-spin" />}
                Save Reading
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
