import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import apiClient from '../api/client';
import { useAuth } from '../hooks/useAuth';
import { formatKwh, formatDate, getStatusColors } from '../utils/formatters';
import { Calendar, Zap, ArrowRight, TrendingDown, TrendingUp, History as HistoryIcon, Loader2 } from 'lucide-react';

const DEMO_HISTORY_PERIODS = [
  {
    _id: "demo-period-1",
    label: "May 2026 Billing Cycle",
    startDate: "2026-05-01T00:00:00.000Z",
    subsidyKwh: 200,
    dailyAvg: 6.67,
    summary: {
      projectedTotal: 184.2,
      currentDailyRate: 6.14,
      status: "success"
    }
  },
  {
    _id: "demo-period-2",
    label: "April 2026 Billing Cycle",
    startDate: "2026-04-01T00:00:00.000Z",
    subsidyKwh: 200,
    dailyAvg: 6.67,
    summary: {
      projectedTotal: 212.8,
      currentDailyRate: 7.09,
      status: "danger"
    }
  }
];

export const History = () => {
  const [periods, setPeriods] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const navigate = useNavigate();
  const location = useLocation();
  const [tourActive, setTourActive] = useState(false);
  const [tourStep, setTourStep] = useState(13);
  const { user, logout } = useAuth();

  const TOTAL_TOUR_STEPS = 14;

  const tourSteps = [
    {
      step: 13,
      title: "📂 Historical Cycles",
      description: "This page lists your past completed billing periods. It details your final usage vs. the cap, daily averages, and whether you successfully remained within the subsidized threshold.",
      selector: ".tour-target-history-grid",
      position: "top"
    },
    {
      step: 14,
      title: "🔒 Demo Sign-In & Workspace",
      description: "You're all set! To experience ElecTrack with live data sync, sign in to your workspace. You can use our pre-configured demo credentials:\n\n📧 Email: demo@electrack.com\n🔑 Password: demopass123\n\nClick 'Finish' to navigate to the Login page.",
      selector: null,
      position: "center"
    }
  ];

  const fetchHistory = async () => {
    try {
      const res = await apiClient.get('/periods');
      if (res.data && res.data.length > 0) {
        setPeriods(res.data);
      } else {
        const params = new URLSearchParams(window.location.search);
        if (params.get('tour') === 'active') {
          setPeriods(DEMO_HISTORY_PERIODS);
        } else {
          setPeriods([]);
        }
      }
    } catch (err) {
      const params = new URLSearchParams(window.location.search);
      if (params.get('tour') === 'active') {
        setPeriods(DEMO_HISTORY_PERIODS);
      } else {
        setError('Failed to fetch period history.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const isTourParam = params.get('tour') === 'active';
    const initialStep = parseInt(params.get('step') || '13', 10);
    
    if (isTourParam) {
      setTourActive(true);
      setTourStep(initialStep);
      setPeriods(DEMO_HISTORY_PERIODS);
      navigate('/history', { replace: true });
    }
  }, [location.search, navigate]);

  useEffect(() => {
    fetchHistory();
  }, []);

  const tourHighlightRef = useRef(null);
  const tourTooltipRef = useRef(null);

  useEffect(() => {
    if (!tourActive) return;

    const updatePosition = () => {
      const stepConfig = tourSteps.find(s => s.step === tourStep);
      if (!stepConfig) return;

      const highlight = tourHighlightRef.current;
      const tooltip = tourTooltipRef.current;
      if (!highlight || !tooltip) return;

      if (!stepConfig.selector) {
        highlight.style.display = 'none';
        tooltip.style.position = 'fixed';
        tooltip.style.top = '50%';
        tooltip.style.left = '50%';
        tooltip.style.transform = 'translate(-50%, -50%)';
        return;
      }

      const el = document.querySelector(stepConfig.selector);
      if (!el) {
        highlight.style.display = 'none';
        tooltip.style.position = 'fixed';
        tooltip.style.top = '50%';
        tooltip.style.left = '50%';
        tooltip.style.transform = 'translate(-50%, -50%)';
        return;
      }

      const rect = el.getBoundingClientRect();
      const scrollY = window.scrollY;
      const scrollX = window.scrollX;

      highlight.style.display = 'block';
      highlight.style.top = `${rect.top + scrollY - 6}px`;
      highlight.style.left = `${rect.left + scrollX - 6}px`;
      highlight.style.width = `${rect.width + 12}px`;
      highlight.style.height = `${rect.height + 12}px`;

      tooltip.style.position = 'absolute';
      tooltip.style.transform = 'none';

      const gap = 16;
      let top = 0;
      let left = 0;

      if (stepConfig.position === 'right') {
        left = rect.right + scrollX + gap;
        top = rect.top + scrollY + (rect.height - tooltip.offsetHeight) / 2;
        if (left + tooltip.offsetWidth > window.innerWidth) {
          left = rect.left + scrollX - tooltip.offsetWidth - gap;
        }
      } else if (stepConfig.position === 'left') {
        left = rect.left + scrollX - tooltip.offsetWidth - gap;
        top = rect.top + scrollY + (rect.height - tooltip.offsetHeight) / 2;
      } else if (stepConfig.position === 'top') {
        left = rect.left + scrollX + (rect.width - tooltip.offsetWidth) / 2;
        top = rect.top + scrollY - tooltip.offsetHeight - gap;
      } else {
        left = rect.left + scrollX + (rect.width - tooltip.offsetWidth) / 2;
        top = rect.bottom + scrollY + gap;
      }

      left = Math.max(12, Math.min(window.innerWidth - tooltip.offsetWidth - 12, left));
      top = Math.max(12, Math.min(document.documentElement.scrollHeight - tooltip.offsetHeight - 12, top));

      tooltip.style.top = `${top}px`;
      tooltip.style.left = `${left}px`;
    };

    updatePosition();
    const timer = setTimeout(updatePosition, 100);

    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition);

    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition);
    };
  }, [tourActive, tourStep, periods]);

  const handleSkipTour = async () => {
    setTourActive(false);
    if (user?.email === 'demo@electrack.com') {
      try {
        await logout();
      } catch (err) {
        console.error("Logout during tour skip failed:", err);
      }
      navigate('/login');
    }
  };

  const handleNextStep = async () => {
    if (tourStep < 14) {
      setTourStep(prev => prev + 1);
    } else {
      setTourActive(false);
      if (user?.email === 'demo@electrack.com') {
        try {
          await logout();
        } catch (err) {
          console.error("Logout during tour finish failed:", err);
        }
      }
      navigate('/login');
    }
  };

  const handleBackStep = () => {
    if (tourStep > 13) {
      setTourStep(prev => prev - 1);
    } else {
      setTourActive(false);
      navigate('/dashboard?tour=active&step=12');
    }
  };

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
        <div className="tour-target-history-grid grid grid-cols-1 md:grid-cols-2 gap-4">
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

      {tourActive && createPortal(
        <>
          <div className="tour-overlay-mask" onClick={handleSkipTour} />
          <div ref={tourHighlightRef} className="tour-highlight-box" />
          <div ref={tourTooltipRef} className="tour-tooltip-card">
            <div className="tour-tooltip-header">
              <span className="tour-tooltip-title">
                {tourSteps.find(s => s.step === tourStep)?.title}
              </span>
              <span className="tour-tooltip-step">
                Step {tourStep} of {TOTAL_TOUR_STEPS}
              </span>
            </div>
            <div className="tour-tooltip-description whitespace-pre-line">
              {tourSteps.find(s => s.step === tourStep)?.description}
            </div>
            <div className="tour-tooltip-buttons">
              <button onClick={handleSkipTour} className="tour-btn-skip">
                Skip Tour
              </button>
              <div className="tour-btn-nav">
                <button
                  onClick={handleBackStep}
                  className="tour-btn"
                >
                  Back
                </button>
                <button
                  onClick={handleNextStep}
                  className="tour-btn tour-btn-primary"
                >
                  {tourStep === 14 ? 'Finish' : 'Next'}
                </button>
              </div>
            </div>
          </div>
        </>
        , document.body
      )}
    </div>
  );
};
export default History;
