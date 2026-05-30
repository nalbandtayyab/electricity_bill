import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import apiClient from '../api/client';
import { formatKwh, formatDate, getStatusColors } from '../utils/formatters';
import { Calendar, Zap, ArrowRight, TrendingDown, TrendingUp, History as HistoryIcon, Loader2 } from 'lucide-react';

export const History = () => {
  const [periods, setPeriods] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchHistory = async () => {
    try {
      const res = await apiClient.get('/periods');
      setPeriods(res.data);
    } catch (err) {
      setError('Failed to fetch period history.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-2">
        <Loader2 size={32} className="animate-spin text-brand-500" />
        <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">
          Loading history...
        </span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="glass-panel p-6 rounded-3xl text-center max-w-md mx-auto my-10 border border-slate-200/50 dark:border-dark-border/50">
        <p className="text-red-500 font-medium">{error}</p>
        <button
          onClick={fetchHistory}
          className="mt-4 px-4 py-2 text-xs font-bold text-white bg-brand-500 rounded-xl hover:bg-brand-600 transition-colors"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 animate-slide-up">
      <div>
        <h2 className="text-xl md:text-2xl font-bold text-slate-900 dark:text-white">
          Billing History
        </h2>
        <p className="text-xs md:text-sm text-slate-500 dark:text-slate-400 mt-1">
          Review details and final statuses of your previous monthly billing periods
        </p>
      </div>

      {periods.length === 0 ? (
        <div className="text-center py-12 px-4 flex flex-col items-center max-w-sm mx-auto">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-dark-hover text-slate-400 flex items-center justify-center mb-3">
            <HistoryIcon size={22} />
          </div>
          <h4 className="text-base font-bold text-slate-800 dark:text-white">
            No history recorded
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
            Once you complete or create billing periods, they will appear here for side-by-side comparison.
          </p>
          <Link
            to="/periods/new"
            className="mt-4 px-4 py-2 text-xs font-bold text-white bg-brand-500 rounded-xl hover:bg-brand-600 transition-colors"
          >
            Create First Period
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {periods.map((p) => {
            const colors = getStatusColors(p.summary?.status);
            const dailyRate = p.summary?.currentDailyRate || 0;
            const isSaving = dailyRate <= p.dailyAvg;
            
            return (
              <div 
                key={p._id} 
                className="glass-panel p-5 rounded-3xl border border-slate-200/50 dark:border-dark-border/50 shadow-sm flex flex-col justify-between hover:shadow-md hover:border-brand-500/30 dark:hover:border-brand-500/20 transition-all group"
              >
                <div>
                  {/* Top Header info */}
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-brand-500 transition-colors">
                        {p.label}
                      </h3>
                      <span className="text-[10px] text-slate-400 dark:text-slate-500 font-semibold uppercase tracking-wider block mt-0.5">
                        Started {formatDate(p.startDate)}
                      </span>
                    </div>
                    
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${colors.badge}`}>
                      {p.summary?.status}
                    </span>
                  </div>
                  
                  {/* Performance stats split */}
                  <div className="grid grid-cols-2 gap-4 mt-5">
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block mb-1">
                        Final Usage / Allowance
                      </span>
                      <strong className="text-sm font-bold text-slate-800 dark:text-slate-200">
                        {p.summary?.projectedTotal.toFixed(1)} / {p.subsidyKwh} kWh
                      </strong>
                    </div>

                    <div>
                      <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block mb-1">
                        Daily Avg Rate
                      </span>
                      <strong className="text-sm font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1">
                        {dailyRate.toFixed(2)} kWh/d
                        {dailyRate > 0 && (
                          <span className={`p-0.5 rounded ${
                            isSaving ? 'text-emerald-500' : 'text-red-500'
                          }`}>
                            {isSaving ? <TrendingDown size={12} /> : <TrendingUp size={12} />}
                          </span>
                        )}
                      </strong>
                    </div>
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-100 dark:border-dark-border/20 flex items-center justify-end">
                  <Link
                    to={`/periods/${p._id}`}
                    className="text-xs font-bold text-brand-600 dark:text-brand-500 hover:text-brand-700 dark:hover:text-brand-400 transition-colors flex items-center gap-1"
                  >
                    View Details
                    <ArrowRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
export default History;
