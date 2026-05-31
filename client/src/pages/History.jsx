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
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3">
        <Loader2 size={32} className="animate-spin text-meter-green" />
        <span className="text-sm font-bold font-orbitron text-meter-text-dim tracking-wider uppercase">
          Loading history...
        </span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="glass-panel p-6 rounded-2xl text-center max-w-md mx-auto my-10 border border-meter-border">
        <div className="w-16 h-16 rounded-2xl bg-meter-surface border border-meter-border text-meter-text-dim flex items-center justify-center mb-4 mx-auto">
          <HistoryIcon size={28} />
        </div>
        <h3 className="text-lg font-bold font-orbitron text-white">Error Loading History</h3>
        <p className="text-sm text-meter-text-dim mt-2">
          {error || 'Unable to retrieve billing periods at this time.'}
        </p>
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
        <h2 className="text-xl md:text-2xl font-bold font-orbitron text-white text-glow-green">
          Billing History
        </h2>
        <p className="text-xs md:text-sm text-meter-text-dim mt-1">
          Review details and final statuses of your previous monthly billing periods
        </p>
      </div>

      {periods.length === 0 ? (
        <div className="text-center py-12 px-4 flex flex-col items-center max-w-sm mx-auto animate-fade-in">
          <div className="w-16 h-16 rounded-2xl bg-meter-surface border border-meter-border text-meter-text-dim flex items-center justify-center mb-4">
            <HistoryIcon size={28} />
          </div>
          <h4 className="text-base font-bold font-orbitron text-white tracking-wide">
            No history recorded
          </h4>
          <p className="text-xs text-meter-text-dim mt-2 leading-relaxed">
            Once you complete or create billing periods, they will appear here for side-by-side comparison.
          </p>
          <Link
            to="/periods/new"
            className="meter-btn-primary mt-6 px-6"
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
                className="glass-panel p-5 rounded-2xl border border-meter-border shadow-sm flex flex-col justify-between hover:shadow-[0_0_20px_rgba(0,255,136,0.15)] hover:border-meter-green/30 transition-all duration-300 group relative overflow-hidden"
              >
                {/* Subtle green top border on hover */}
                <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-meter-green/0 to-transparent group-hover:via-meter-green/50 transition-all duration-500" />
                
                <div>
                  {/* Top Header info */}
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-base font-bold font-orbitron tracking-wide text-white group-hover:text-meter-green transition-colors">
                        {p.label}
                      </h3>
                      <span className="text-[10px] text-meter-text-dim font-semibold uppercase tracking-wider block mt-1">
                        Started {formatDate(p.startDate)}
                      </span>
                    </div>
                    
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border tracking-widest ${colors.badge}`}>
                      {p.summary?.status}
                    </span>
                  </div>
                  
                  {/* Performance stats split */}
                  <div className="grid grid-cols-2 gap-4 mt-6">
                    <div className="bg-meter-surface p-3 rounded-xl border border-meter-border/30">
                      <span className="text-[10px] font-bold text-meter-text-dim uppercase tracking-wider block mb-1">
                        Final / Allowance
                      </span>
                      <strong className="text-sm font-bold text-white font-lcd tracking-wide">
                        {p.summary?.projectedTotal.toFixed(1)} / {p.subsidyKwh}
                      </strong>
                    </div>

                    <div className="bg-meter-surface p-3 rounded-xl border border-meter-border/30">
                      <span className="text-[10px] font-bold text-meter-text-dim uppercase tracking-wider block mb-1">
                        Daily Avg Rate
                      </span>
                      <strong className="text-sm font-bold text-white font-lcd tracking-wide flex items-center gap-1.5">
                        {dailyRate.toFixed(2)}
                        {dailyRate > 0 && (
                          <span className={`p-0.5 rounded ${
                            isSaving ? 'text-meter-green' : 'text-meter-red'
                          }`}>
                            {isSaving ? <TrendingDown size={14} /> : <TrendingUp size={14} />}
                          </span>
                        )}
                      </strong>
                    </div>
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-meter-border/30 flex items-center justify-end">
                  <Link
                    to={`/periods/${p._id}`}
                    className="text-[11px] uppercase tracking-wider font-bold text-meter-text-dim hover:text-meter-green transition-colors flex items-center gap-1.5"
                  >
                    View Log
                    <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform duration-300" />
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
