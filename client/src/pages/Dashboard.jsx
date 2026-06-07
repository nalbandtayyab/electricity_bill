import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import apiClient from '../api/client';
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

  // In tour mode without real data, use demo data
  const isDemoMode = tourActive && !period;
  const activePeriod = isDemoMode ? DEMO_PERIOD : period;
  const activeReadings = isDemoMode ? DEMO_READINGS : readings;

  const TOTAL_TOUR_STEPS = 11;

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
      title: "⚡ Total kWh Used",
      description: "This card displays your total active consumption (kWh) recorded for the current billing cycle. The sparkline shows your usage trend over time.",
      selector: ".tour-target-kwh-card",
      position: "bottom"
    },
    {
      step: 8,
      title: "🔋 Remaining & Budget",
      description: "Keep track of your remaining kWh allowance and subsidy cap. Staying under the cap ensures you keep lower subsidized rates!",
      selector: ".tour-target-remaining-card",
      position: "bottom"
    },
    {
      step: 9,
      title: "📈 Usage Curve",
      description: "This interactive area chart compares your actual cumulative kWh (green) against the expected uniform allowance (cyan). Staying below the cyan line preserves your subsidy benefits.",
      selector: ".tour-target-curve",
      position: "top"
    },
    {
      step: 10,
      title: "📊 Daily Log & Predictions",
      description: "Review daily usage updates and month-end projections. Our forecast model helps you plan usage to avoid threshold penalty tiers.",
      selector: ".tour-target-logs",
      position: "top"
    },
    {
      step: 11,
      title: "✅ You're All Set!",
      description: "That's the full tour! You now know how to read your meter, track usage, and stay within your subsidy cap. Start by initializing a billing period and logging your first reading.",
      selector: null,
      position: "center"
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

  const handleSkipTour = () => {
    setTourActive(false);
    localStorage.setItem('electrack_visited', 'true');
  };

  const handleNextStep = () => {
    if (tourStep < TOTAL_TOUR_STEPS) {
      setTourStep(prev => prev + 1);
    } else {
      setTourActive(false);
      localStorage.setItem('electrack_visited', 'true');
    }
  };

  const handleBackStep = () => {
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
  }, [tourActive, tourStep, period]);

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
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 stagger-item delay-cards">
        <div className="tour-target-kwh-card">
          <MetricCard
            title="Total KWh Used So Far"
            value={formatKwh(latestRealReading.totalUsed)}
            description={`baseline: ${dp.startReading} kWh`}
            icon={Zap}
          >
            <Sparkline data={sparklineData} dataKey="used" color="#00ff88" id="used" />
          </MetricCard>
        </div>
        
        <div className="tour-target-remaining-card">
          <MetricCard
            title="KWh Remaining"
            value={formatKwh(summary.kwhRemaining)}
            description={`monthly cap: ${subsidyKwh} kWh`}
            icon={Battery}
          >
            <Sparkline data={sparklineData} dataKey="remaining" color="#3b82f6" id="rem" />
          </MetricCard>
        </div>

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
        period={period || DEMO_PERIOD}
        onSuccess={fetchDashboardData}
      />

      {/* Demo mode banner */}
      {isDemoMode && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[9998] px-5 py-2.5 bg-meter-surface/90 border border-meter-green/30 rounded-full text-xs font-bold text-meter-green backdrop-blur-sm shadow-[0_0_20px_rgba(0,255,136,0.15)]">
          🎯 Demo Mode — Sample data shown for tour preview
        </div>
      )}

      {/* Onboarding Tour Spotlight & Dialog */}
      {tourActive && (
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
      )}
    </div>
  );
};
