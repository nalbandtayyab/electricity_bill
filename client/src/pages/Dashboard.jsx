import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import apiClient from '../api/client';
import { useAuth } from '../hooks/useAuth';
import { MetricCard } from '../components/Cards';
import { AddReadingModal } from '../components/AddReadingModal';
import { formatKwh } from '../utils/formatters';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  BarChart,
  Bar,
  Cell
} from 'recharts';
import { 
  Zap, 
  Battery, 
  Calendar, 
  Plus, 
  ArrowRight, 
  TrendingUp, 
  TrendingDown, 
  Loader2,
  Activity,
  HelpCircle
} from 'lucide-react';

// ─── Demo / Fake data for the tour ────────────────────────────────────
const DEMO_PERIOD = {
  startReading: 12340,
  startDate: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(),
  subsidyKwh: 200,
  totalDays: 30,
  dailyAvg: 6.67,
  summary: {
    kwhRemaining: 128.4,
    currentDailyRate: 5.92,
    projectedTotal: 177.6,
    status: 'success'
  }
};

const DEMO_READINGS = (() => {
  const arr = [];
  for (let d = 1; d <= 15; d++) {
    const totalUsed = +(d * 4.76 + Math.sin(d) * 2).toFixed(1);
    arr.push({
      dayNumber: d,
      meterReading: 12340 + totalUsed,
      totalUsed,
      expectedByDay: +(6.67 * d).toFixed(1),
      difference: +(totalUsed - 6.67 * d).toFixed(1),
      isEstimated: false
    });
  }
  // add estimated future days
  for (let d = 16; d <= 30; d++) {
    const lastReal = arr[arr.length - 1].totalUsed;
    const rate = lastReal / 15;
    const totalUsed = +(rate * d).toFixed(1);
    arr.push({
      dayNumber: d,
      meterReading: 12340 + totalUsed,
      totalUsed,
      expectedByDay: +(6.67 * d).toFixed(1),
      difference: +(totalUsed - 6.67 * d).toFixed(1),
      isEstimated: true
    });
  }
  return arr;
})();

// Tiny inline chart for top cards
const Sparkline = ({ data, dataKey, color, id }) => (
  <ResponsiveContainer width="100%" height="100%">
    <AreaChart data={data} margin={{ top: 5, right: 0, left: 0, bottom: 0 }}>
      <defs>
        <linearGradient id={`gradient-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="5%" stopColor={color} stopOpacity={0.3} />
          <stop offset="95%" stopColor={color} stopOpacity={0.0} />
        </linearGradient>
      </defs>
      <Area 
        type="monotone" 
        dataKey={dataKey} 
        stroke={color} 
        strokeWidth={2} 
        fillOpacity={1} 
        fill={`url(#gradient-${id})`} 
        isAnimationActive={true}
      />
    </AreaChart>
  </ResponsiveContainer>
);

// ─── Meter Reading Guide (embedded in tour step) ──────────────────────
const MeterReadingGuide = () => (
  <div className="tour-meter-guide">
    <div className="tour-meter-guide-grid">
      <div className="tour-meter-guide-card">
        <img src="/meter-reading-guide.png" alt="Analog meter reading guide" className="tour-meter-guide-img" />
        <span className="tour-meter-guide-label">Analog Meter</span>
      </div>
      <div className="tour-meter-guide-card">
        <img src="/digital-meter-guide.png" alt="Digital meter reading guide" className="tour-meter-guide-img" />
        <span className="tour-meter-guide-label">Digital Meter</span>
      </div>
    </div>
    <div className="tour-meter-guide-tips">
      <p>📍 <strong>Where to find it:</strong> Your electricity meter is usually near the main fuse box or outside your home.</p>
      <p>🔢 <strong>What to record:</strong> Enter the full kWh number shown on your meter display. Ignore decimal digits.</p>
    </div>
  </div>
);

export const Dashboard = () => {
  const navigate = useNavigate();
  const [period, setPeriod] = useState(null);
  const [readings, setReadings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  
  const location = useLocation();
  const [tourActive, setTourActive] = useState(false);
  const [tourStep, setTourStep] = useState(6);
  const { user, logout } = useAuth();

  // Support local state for demo data so we can update it in real-time
  const [demoPeriod, setDemoPeriod] = useState(DEMO_PERIOD);
  const [demoReadings, setDemoReadings] = useState(DEMO_READINGS);

  // In tour mode without real data, use demo data
  const isDemoMode = tourActive && !period;
  const activePeriod = isDemoMode ? demoPeriod : period;
  const activeReadings = isDemoMode ? demoReadings : readings;

  const TOTAL_TOUR_STEPS = 14;

  const tourSteps = [
    {
      step: 6,
      title: "📖 How to Read Your Meter",
      description: "Before logging readings, you need to know how to read your electricity meter. Here's a visual guide for both analog and digital meters:",
      selector: null, // centered modal
      position: "center",
      customContent: <MeterReadingGuide />
    },
    {
      step: 7,
      title: "➕ Log Meter Reading",
      description: "To record new daily consumption, click this highlighted 'Log Reading' button in the header navigation. (You can also click 'Next' to open the panel automatically).",
      selector: ".tour-target-log-btn",
      position: "bottom",
      interactive: true
    },
    {
      step: 8,
      title: "📝 Enter Meter Reading",
      description: "Enter your current meter reading. For this demo, try typing 12420 and click 'Save Reading' to see the dashboard update dynamically!",
      selector: ".tour-target-modal-content",
      position: "center",
      interactive: true
    },
    {
      step: 9,
      title: "⚡ Real-Time Metrics",
      description: "Look at the cards! Total usage has updated to 80.0 kWh (a difference of 80 kWh from our baseline of 12340). Remaining allowance, daily rate, and days left are recalculated instantly.",
      selector: ".tour-target-metrics-row",
      position: "bottom"
    },
    {
      step: 10,
      title: "📈 Interactive Usage Curve",
      description: "Notice that Day 16 is now plotted on the chart as a solid green node of actual usage! The forecasted future days (dashed) have also adjusted to reflect this new trend.",
      selector: ".tour-target-curve",
      position: "top"
    },
    {
      step: 11,
      title: "📊 Detailed Daily Log",
      description: "Here is your detailed daily log table. Your new entry is successfully recorded, showing its comparison to the target allowance budget.",
      selector: ".tour-target-logs",
      position: "top"
    },
    {
      step: 12,
      title: "🗓️ Billing Period History",
      description: "You can compare multiple billing cycles side-by-side on the History page. Let's proceed to the History page to view your archive logs next!",
      selector: ".tour-target-history-link",
      position: "bottom",
      interactive: true
    }
  ];

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const isTourParam = params.get('tour') === 'active';
    const initialStep = parseInt(params.get('step') || '6', 10);
    
    if (isTourParam) {
      setTourActive(true);
      setTourStep(initialStep);
      // Clean query parameters to keep URL clean
      navigate('/dashboard', { replace: true });
    }
  }, [location.search, navigate]);

  // Synchronize modal and tour step 7 & 8
  useEffect(() => {
    if (tourActive && tourStep === 7 && isModalOpen) {
      setTourStep(8);
    }
  }, [isModalOpen, tourActive, tourStep]);

  useEffect(() => {
    if (tourActive && tourStep === 8 && !isModalOpen) {
      setTourStep(7);
    }
  }, [isModalOpen, tourActive, tourStep]);

  const handleSuccess = (demoVal) => {
    if (isDemoMode && demoVal) {
      // User entered a new reading in demo mode!
      // Let's add it as Day 16 (since Days 1-15 are real, Day 16 was estimated).
      // We set Day 16 as a real reading with the entered value!
      setDemoReadings(prev => {
        const next = [...prev];
        const day16Idx = next.findIndex(r => r.dayNumber === 16);
        if (day16Idx !== -1) {
          const start = DEMO_PERIOD.startReading;
          const totalUsed = +(demoVal - start).toFixed(1);
          next[day16Idx] = {
            dayNumber: 16,
            meterReading: demoVal,
            totalUsed,
            expectedByDay: +(6.67 * 16).toFixed(1),
            difference: +(totalUsed - 6.67 * 16).toFixed(1),
            isEstimated: false
          };
          
          // Re-estimate future days (17 to 30) based on new day 16 rate
          const rate = totalUsed / 16;
          for (let d = 17; d <= 30; d++) {
            const fIdx = next.findIndex(r => r.dayNumber === d);
            if (fIdx !== -1) {
              const futUsed = +(rate * d).toFixed(1);
              next[fIdx] = {
                dayNumber: d,
                meterReading: start + futUsed,
                totalUsed: futUsed,
                expectedByDay: +(6.67 * d).toFixed(1),
                difference: +(futUsed - 6.67 * d).toFixed(1),
                isEstimated: true
              };
            }
          }
        }
        return next;
      });

      // Update period summary metrics
      setDemoPeriod(prev => ({
        ...prev,
        summary: {
          ...prev.summary,
          kwhRemaining: +(200 - (demoVal - 12340)).toFixed(1),
          currentDailyRate: +((demoVal - 12340) / 16).toFixed(2),
          projectedTotal: +(((demoVal - 12340) / 16) * 30).toFixed(1)
        }
      }));

      // Move to Step 9
      setTourStep(9);
    } else {
      fetchDashboardData();
      if (tourActive) {
        setTourStep(9);
      }
    }
  };

  const handleSkipTour = async () => {
    setTourActive(false);
    setIsModalOpen(false);
    localStorage.setItem('electrack_visited', 'true');
    if (user?.email === 'demo@electrack.com') {
      try {
        await logout();
      } catch (err) {
        console.error("Logout during tour skip failed:", err);
      }
      navigate('/login');
    }
  };

  const handleNextStep = () => {
    if (tourStep === 7) {
      setIsModalOpen(true);
      setTourStep(8);
      return;
    }
    // Close modal when leaving Step 8
    if (tourStep === 8) {
      setIsModalOpen(false);
    }
    if (tourStep < 12) {
      setTourStep(prev => prev + 1);
    } else {
      setTourActive(false);
      localStorage.setItem('electrack_visited', 'true');
      navigate('/history?tour=active&step=13');
    }
  };

  const handleBackStep = () => {
    if (tourStep === 8) {
      setIsModalOpen(false);
      setTourStep(7);
      return;
    }
    if (tourStep > 6) {
      setTourStep(prev => prev - 1);
    } else {
      // Step 6: Go back to Landing page step 5!
      setTourActive(false);
      navigate('/?tour=active');
    }
  };

  const tourHighlightRef = useRef(null);
  const tourTooltipRef = useRef(null);

  useEffect(() => {
    if (!tourActive) {
      document.querySelectorAll('.tour-interactive-target').forEach(e => {
        e.classList.remove('tour-interactive-target');
      });
      return;
    }

    const updatePosition = () => {
      const stepConfig = tourSteps.find(s => s.step === tourStep);
      if (!stepConfig) return;

      const highlight = tourHighlightRef.current;
      const tooltip = tourTooltipRef.current;
      if (!highlight || !tooltip) return;

      // Clean up previous interactive targets
      document.querySelectorAll('.tour-interactive-target').forEach(e => {
        e.classList.remove('tour-interactive-target');
      });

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

      // Elevate target above mask if configured interactive
      if (stepConfig.interactive) {
        el.classList.add('tour-interactive-target');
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
      document.querySelectorAll('.tour-interactive-target').forEach(e => {
        e.classList.remove('tour-interactive-target');
      });
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition);
    };
  }, [tourActive, tourStep, activePeriod]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setMounted(true);
    }, 50);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const handleOpenModal = () => setIsModalOpen(true);
    window.addEventListener('open-log-reading-modal', handleOpenModal);
    return () => window.removeEventListener('open-log-reading-modal', handleOpenModal);
  }, []);

  const fetchDashboardData = async () => {
    try {
      setError('');
      const periodRes = await apiClient.get('/periods');
      const activePeriod = periodRes.data[0];

      if (activePeriod) {
        setPeriod(activePeriod);
        const readingsRes = await apiClient.get(`/periods/${activePeriod._id}/readings`);
        setReadings(readingsRes.data);
      } else {
        setPeriod(null);
        setReadings([]);
      }
    } catch (err) {
      console.error(err);
      setError('Failed to fetch dashboard data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 relative overflow-hidden select-none animate-pulse">
        {/* Sleek sci-fi horizontal scan line */}
        <div className="w-48 h-1 bg-[#1a2e26] rounded-full overflow-hidden relative">
          <div className="h-full bg-meter-green w-1/3 rounded-full absolute animate-meter-scan"></div>
        </div>
        <span className="text-[11px] font-bold font-orbitron text-meter-green tracking-[0.2em] text-glow-green uppercase mt-2">
          Syncing Grid Systems...
        </span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="glass-panel p-6 rounded-2xl border border-meter-border text-center max-w-md mx-auto my-10">
        <div className="w-16 h-16 rounded-2xl bg-meter-surface border border-meter-border text-meter-text-dim flex items-center justify-center mb-4 mx-auto">
          <Activity size={28} />
        </div>
        <h3 className="text-lg font-bold font-orbitron text-white">Error Loading Data</h3>
        <p className="text-sm text-meter-text-dim mt-2">{error}</p>
        <button onClick={fetchDashboardData} className="mt-4 meter-btn-primary px-6 py-2">
          Retry
        </button>
      </div>
    );
  }

  if (!period && !tourActive) {
    return (
      <div className="max-w-md mx-auto text-center py-12 px-4 flex flex-col items-center animate-slide-up">
        <div className="w-20 h-20 rounded-3xl bg-meter-green-muted text-meter-green flex items-center justify-center mb-6 border border-meter-green/20 glow-green">
          <Zap size={36} className="animate-pulse" />
        </div>
        <h2 className="text-2xl font-bold font-orbitron text-white text-glow-green">
          No Tracking Active
        </h2>
        <p className="text-sm text-meter-text-dim mt-3 max-w-[320px] leading-relaxed">
          Initialize a new billing period by setting your start date, starting meter reading, and monthly cap.
        </p>
        <Link to="/periods/new" className="meter-btn-primary tour-target-init mt-8 flex items-center gap-2">
          Initialize First Period
          <ArrowRight size={16} />
        </Link>
      </div>
    );
  }

  // Use demo or real data (activePeriod/activeReadings already computed above)
  const dp = activePeriod;
  const dr = activeReadings;

  const summary = dp.summary || {};
  const totalDays = dp.totalDays;
  const subsidyKwh = dp.subsidyKwh;
  
  const realReadings = dr.filter(r => !r.isEstimated);
  const latestRealReading = realReadings[realReadings.length - 1] || {
    dayNumber: 0,
    meterReading: dp.startReading,
    totalUsed: 0,
    expectedByDay: 0,
    difference: 0
  };


  const daysElapsed = Math.min(totalDays, latestRealReading.dayNumber);
  const daysRemaining = Math.max(0, totalDays - daysElapsed);
  const currentDailyRate = summary.currentDailyRate || 0;

  // Chart Mappings
  const sparklineData = dr.map(r => ({
    day: r.dayNumber,
    used: r.isEstimated ? 0 : r.totalUsed,
    rate: r.totalUsed / Math.max(1, r.dayNumber),
    remaining: Math.max(0, subsidyKwh - r.totalUsed)
  }));

  const mainChartData = dr.map(r => ({
    name: `D${r.dayNumber}`,
    actual: r.isEstimated ? null : Number(r.totalUsed.toFixed(1)),
    estimated: Number(r.totalUsed.toFixed(1)),
    expected: Number(r.expectedByDay.toFixed(1))
  }));

  // Bar Chart Data (Prediction)
  const predictionData = [];
  for (let i = 1; i <= totalDays; i += Math.ceil(totalDays/20)) {
    let reading = dr.find(r => r.dayNumber === i) || dr[dr.length - 1];
    predictionData.push({
      day: `Day ${i}`,
      val: (reading.totalUsed / Math.max(1, reading.dayNumber)) * totalDays,
      isFuture: i > daysElapsed
    });
  }

  // Mini-log data (last 4 days)
  const recentLog = [...dr].reverse().slice(0, 4);

  const isOverBudget = latestRealReading.totalUsed > latestRealReading.expectedByDay;

  const rootStyle = {
    opacity: mounted ? 1 : 0,
    transform: mounted 
      ? 'scale(1) translateZ(0)' 
      : 'scale(1.06) perspective(1200px) translateZ(40px)',
    transition: 'opacity 0.9s ease-out, transform 1.0s cubic-bezier(0.34, 1.1, 0.64, 1.0)',
    transformOrigin: 'center center'
  };

  return (
    <div 
      style={rootStyle}
      className={`flex flex-col gap-6 pb-10 max-w-7xl mx-auto ${mounted ? 'stagger-active' : ''}`}
    >
      
      {/* Top 4 Metrics Row */}
      <div className="tour-target-metrics-row grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 stagger-item delay-cards">
        <MetricCard
          className="tour-target-kwh-card"
          title="Total KWh Used So Far"
          value={formatKwh(latestRealReading.totalUsed)}
          description={`baseline: ${dp.startReading} kWh`}
          icon={Zap}
        >
          <Sparkline data={sparklineData} dataKey="used" color="#00ff88" id="used" />
        </MetricCard>
        
        <MetricCard
          className="tour-target-remaining-card"
          title="KWh Remaining"
          value={formatKwh(summary.kwhRemaining)}
          description={`monthly cap: ${subsidyKwh} kWh`}
          icon={Battery}
        >
          <Sparkline data={sparklineData} dataKey="remaining" color="#3b82f6" id="rem" />
        </MetricCard>

        <MetricCard
          title="Current Daily Rate"
          value={`${currentDailyRate.toFixed(2)} KWh/d`}
          description={`allowed average: ${dp.dailyAvg.toFixed(2)} kWh/d`}
          icon={TrendingDown}
        >
          <Sparkline data={sparklineData} dataKey="rate" color="#06b6d4" id="rate" />
        </MetricCard>

        <div className="glass-panel p-4 flex flex-col relative overflow-hidden rounded-2xl h-[120px] justify-center items-center">
          <span className="absolute top-4 left-4 text-[11px] font-bold text-meter-text-dim">Days Left</span>
          <div className="relative w-16 h-16 mt-2">
            <svg className="w-full h-full transform -rotate-90">
              <circle cx="32" cy="32" r="28" stroke="rgba(255,255,255,0.05)" strokeWidth="6" fill="none" />
              <circle 
                cx="32" cy="32" r="28" 
                stroke="#00ff88" strokeWidth="6" fill="none"
                strokeDasharray="175.9"
                strokeDashoffset={175.9 - (175.9 * (daysRemaining / totalDays))}
                className="transition-all duration-1000 ease-out"
                style={{ filter: 'drop-shadow(0 0 4px rgba(0,255,136,0.5))' }}
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-[13px] font-bold text-white font-orbitron">{Math.round((daysRemaining/totalDays)*100)}%</span>
            </div>
          </div>
          <span className="text-[11px] font-bold text-white mt-2 font-lcd tracking-wide">{daysRemaining} Days Left</span>
        </div>
      </div>

      {/* Billing Period Usage Curve (Glowing Hero Panel) */}
      <div className="glass-panel-neon-green tour-target-curve rounded-2xl flex flex-col overflow-hidden relative group stagger-item delay-charts">
        
        <div className="p-5 md:p-6 pb-0 flex flex-col md:flex-row items-start justify-between relative z-10 gap-3">
          <div>
            <h3 className="text-lg font-bold font-orbitron text-white">Billing Period Usage Curve</h3>
            <p className="text-xs text-meter-text-dim mt-0.5">Comparing your cumulative kWh against uniform allowance</p>
          </div>
          
          <div className="flex flex-wrap items-center gap-5 text-[12px] font-bold tracking-wider">
             <div className="flex items-center gap-2">
               <span className={`w-3 h-3 rounded-full ${isOverBudget ? 'bg-meter-red shadow-[0_0_8px_#ff4444]' : 'bg-meter-green shadow-[0_0_8px_#00ff88]'}`} />
               <span>Actual Usage</span>
             </div>
             <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-transparent border border-dashed border-meter-green/70"></span> Estimated</div>
             <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-meter-cyan shadow-[0_0_8px_#00e5ff]"></span> Expected</div>
             
             <div className="px-3 py-1.5 bg-meter-green/10 text-meter-green border border-meter-green/30 rounded-full font-bold text-[11px]">
               {summary.status === 'success' ? '● On Track' : summary.status === 'warning' ? '● At Risk' : '● Over Budget'}
             </div>
          </div>
        </div>

        <div className="w-full h-[400px] mt-4 relative z-10 pr-2">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={mainChartData} margin={{ top: 20, right: 30, left: 10, bottom: 20 }}>
              <defs>
                <linearGradient id="curveActualGood" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#00ff88" stopOpacity={0.5}/>
                  <stop offset="50%" stopColor="#00ff88" stopOpacity={0.15}/>
                  <stop offset="100%" stopColor="#00ff88" stopOpacity={0.0}/>
                </linearGradient>
                <linearGradient id="curveActualWarning" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#ff4444" stopOpacity={0.4}/>
                  <stop offset="50%" stopColor="#ff4444" stopOpacity={0.12}/>
                  <stop offset="100%" stopColor="#ff4444" stopOpacity={0.0}/>
                </linearGradient>
                <linearGradient id="curveEstimated" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#00ff88" stopOpacity={0.15}/>
                  <stop offset="100%" stopColor="#00ff88" stopOpacity={0.0}/>
                </linearGradient>
              </defs>
              
              <CartesianGrid strokeDasharray="3 6" vertical={false} stroke="rgba(255,255,255,0.08)" />
              
              <XAxis 
                dataKey="name" 
                tickLine={false} 
                axisLine={{ stroke: 'rgba(255,255,255,0.1)' }}
                tick={{ fill: '#aaa', fontSize: 12, fontFamily: 'Share Tech Mono', fontWeight: 600 }}
                minTickGap={30}
                dy={8}
              />
              <YAxis 
                tickLine={false} 
                axisLine={{ stroke: 'rgba(255,255,255,0.1)' }}
                tick={{ fill: '#aaa', fontSize: 12, fontFamily: 'Share Tech Mono', fontWeight: 600 }}
                label={{ value: 'kWh', angle: -90, position: 'insideLeft', fill: '#888', fontSize: 13, fontFamily: 'Share Tech Mono', dy: -10 }}
                dx={-5}
              />
              
              <Tooltip 
                contentStyle={{ backgroundColor: 'rgba(10, 14, 18, 0.95)', border: '1px solid #00ff88', borderRadius: '12px', color: '#fff', padding: '12px 16px', boxShadow: '0 0 20px rgba(0,255,136,0.2)' }}
                itemStyle={{ fontFamily: 'Share Tech Mono', fontSize: 14, padding: '2px 0' }}
                labelStyle={{ color: '#aaa', marginBottom: 8, fontSize: 13, fontWeight: 'bold' }}
                cursor={{ stroke: 'rgba(0,255,136,0.3)', strokeWidth: 1, strokeDasharray: '4 4' }}
              />

              <ReferenceLine 
                y={subsidyKwh} 
                stroke="#ff4444" 
                strokeWidth={1.5}
                strokeDasharray="6 4"
                label={{ value: `⚡ Cap: ${subsidyKwh} kWh`, fill: '#ff6666', fontSize: 12, fontWeight: 'bold', position: 'top' }}
              />

              <Area type="monotone" dataKey="expected" stroke="#00e5ff" strokeWidth={2} fill="none" dot={false} strokeOpacity={0.8} style={{ filter: 'drop-shadow(0 0 5px rgba(0,229,255,0.4))' }} />
              <Area type="monotone" dataKey="estimated" stroke="#00ff88" strokeWidth={2.5} fill="url(#curveEstimated)" dot={false} strokeDasharray="6 4" strokeOpacity={0.4} />
              <Area 
                type="monotone" 
                dataKey="actual" 
                stroke={isOverBudget ? '#ff4444' : '#00ff88'} 
                strokeWidth={3.5} 
                fill={isOverBudget ? 'url(#curveActualWarning)' : 'url(#curveActualGood)'} 
                activeDot={{ r: 8, fill: isOverBudget ? '#ff4444' : '#00ff88', stroke: '#000', strokeWidth: 2 }} 
                dot={false}
                connectNulls={false} 
                style={{ filter: `drop-shadow(0 0 8px ${isOverBudget ? 'rgba(255,68,68,0.9)' : 'rgba(0,255,136,0.9)'})` }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Bottom Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 stagger-item delay-footer">
        
        {/* Detailed Daily Log Panel */}
        <div className="glass-panel tour-target-logs p-5 rounded-2xl">
          <div className="flex justify-between items-end mb-5">
            <div>
              <h3 className="text-sm font-bold text-white font-orbitron">Detailed Daily Log (Animated)</h3>
            </div>
            <div className="flex gap-10 text-[10px] text-meter-text-dim uppercase tracking-wider font-bold">
              <span>Day</span>
              <span>KWh Used</span>
              <span className="text-center w-24">Live-updating</span>
              <span className="text-right w-24">Target allowance</span>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            {recentLog.map((log, idx) => (
              <div key={log.dayNumber} className="flex items-center justify-between py-2 border-b border-meter-border/30 group">
                <span className="text-xs font-bold text-white w-10">Day {log.dayNumber}</span>
                <div className="w-16 flex flex-col">
                  <span className="text-[10px] text-meter-text-dim">KWh Used</span>
                  <span className="text-sm font-bold text-white font-lcd">{log.totalUsed.toFixed(1)}</span>
                </div>
                
                {/* Micro sparkline */}
                <div className="w-24 h-6 opacity-50 group-hover:opacity-100 transition-opacity">
                  <Sparkline 
                    data={sparklineData.slice(Math.max(0, log.dayNumber-5), log.dayNumber)} 
                    dataKey="used" 
                    color="#00ff88" 
                    id={`micro-${log.dayNumber}`} 
                  />
                </div>

                {/* Progress Bar vs Target */}
                <div className="w-32 flex flex-col items-end gap-1">
                  <span className="text-[10px] font-bold text-meter-text-dim">{dp.dailyAvg.toFixed(1)} kWh</span>
                  <div className="w-full h-1.5 bg-meter-black rounded-full overflow-hidden border border-meter-border">
                    <div 
                      className={`h-full rounded-full ${log.totalUsed > dp.dailyAvg * log.dayNumber ? 'bg-meter-red' : 'bg-meter-green'} shadow-[0_0_8px_currentColor]`}
                      style={{ width: `${Math.min(100, (log.totalUsed / (dp.dailyAvg * log.dayNumber)) * 100)}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Usage Prediction Panel */}
        <div className="glass-panel p-5 rounded-2xl">
          <div className="flex justify-between items-start mb-2">
            <div>
              <h3 className="text-sm font-bold text-white font-orbitron">Usage Prediction</h3>
              <span className="text-[10px] text-meter-text-dim uppercase tracking-wider font-bold mt-1 block">EOM PROJECTION</span>
              <span className="text-2xl font-bold text-meter-cyan font-lcd tracking-wide mt-1 block">
                {summary.projectedTotal ? summary.projectedTotal.toFixed(1) : '0.0'} KWh
              </span>
              <span className="text-[10px] text-meter-text-dim">Actual vs. Expected</span>
            </div>
            
            <div className="text-right flex flex-col items-end">
              <span className="text-[10px] text-meter-text-dim uppercase tracking-wider font-bold mb-1">Confidence Score</span>
              <div className="w-24 h-1 bg-meter-green shadow-[0_0_8px_#00ff88] rounded-full"></div>
            </div>
          </div>

          <div className="w-full h-[180px] mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={predictionData} margin={{ top: 10, right: 10, left: -10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 6" vertical={false} stroke="rgba(255,255,255,0.06)" />
                <XAxis 
                  dataKey="day" 
                  tickLine={false} 
                  axisLine={false}
                  tick={{ fill: '#888', fontSize: 11, fontFamily: 'Share Tech Mono' }}
                  interval={Math.max(0, Math.floor(predictionData.length / 5) - 1)}
                />
                <YAxis 
                  tickLine={false} 
                  axisLine={false}
                  tick={{ fill: '#888', fontSize: 11, fontFamily: 'Share Tech Mono' }}
                  width={40}
                />
                <Tooltip 
                  cursor={{ fill: 'rgba(0,255,136,0.06)' }}
                  contentStyle={{ backgroundColor: 'rgba(10, 14, 18, 0.95)', border: '1px solid #333', borderRadius: '8px', padding: '8px 12px' }}
                  itemStyle={{ fontFamily: 'Share Tech Mono', fontSize: 13, color: '#fff' }}
                  labelStyle={{ color: '#aaa', fontSize: 12, marginBottom: 4 }}
                />
                <Bar dataKey="val" radius={[3, 3, 0, 0]} maxBarSize={16} name="Projected kWh">
                  {predictionData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.isFuture ? '#444444' : '#00ff88'} fillOpacity={entry.isFuture ? 0.6 : 1} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <AddReadingModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        period={period || demoPeriod}
        isDemoMode={isDemoMode}
        tourActive={tourActive}
        onSuccess={handleSuccess}
      />

      {/* Demo mode banner */}
      {isDemoMode && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[9998] px-5 py-2.5 bg-meter-surface/90 border border-meter-green/30 rounded-full text-xs font-bold text-meter-green backdrop-blur-sm shadow-[0_0_20px_rgba(0,255,136,0.15)]">
          🎯 Demo Mode — Sample data shown for tour preview
        </div>
      )}

      {/* Onboarding Tour Spotlight & Dialog inside a Portal for perfect coordinate tracking */}
      {tourActive && createPortal(
        <>
          <div className="tour-overlay-mask" onClick={handleSkipTour} />
          <div ref={tourHighlightRef} className="tour-highlight-box" />
          <div ref={tourTooltipRef} className={`tour-tooltip-card ${tourSteps.find(s => s.step === tourStep)?.customContent ? 'tour-tooltip-wide' : ''}`}>
            <div className="tour-tooltip-header">
              <span className="tour-tooltip-title">
                {tourSteps.find(s => s.step === tourStep)?.title}
              </span>
              <span className="tour-tooltip-step">
                Step {tourStep} of {TOTAL_TOUR_STEPS}
              </span>
            </div>
            <div className="tour-tooltip-description">
              {tourSteps.find(s => s.step === tourStep)?.description}
            </div>
            {/* Custom content (e.g. meter reading guide images) */}
            {tourSteps.find(s => s.step === tourStep)?.customContent && (
              <div className="tour-tooltip-custom-content">
                {tourSteps.find(s => s.step === tourStep).customContent}
              </div>
            )}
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
                  {tourStep === TOTAL_TOUR_STEPS ? 'Finish' : 'Next'}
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
