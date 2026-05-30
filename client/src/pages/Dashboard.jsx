import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import apiClient from '../api/client';
import { StatusBanner } from '../components/StatusBanner';
import { MetricCard } from '../components/Cards';
import { CircularProgress } from '../components/CircularProgress';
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
  Legend
} from 'recharts';
import { 
  Zap, 
  Battery, 
  Calendar, 
  Plus, 
  ArrowRight, 
  TrendingUp, 
  TrendingDown, 
  FileText,
  Loader2,
  Settings
} from 'lucide-react';

export const Dashboard = () => {
  const navigate = useNavigate();
  const [period, setPeriod] = useState(null);
  const [readings, setReadings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [error, setError] = useState('');

  const fetchDashboardData = async () => {
    try {
      setError('');
      // 1. Fetch periods list
      const periodRes = await apiClient.get('/periods');
      const activePeriod = periodRes.data[0]; // Most recent period is active

      if (activePeriod) {
        setPeriod(activePeriod);
        
        // 2. Fetch readings + estimates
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
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-2">
        <Loader2 size={32} className="animate-spin text-brand-500" />
        <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">
          Loading dashboard...
        </span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="glass-panel p-6 rounded-3xl border border-slate-200/50 dark:border-dark-border/50 text-center max-w-md mx-auto my-10">
        <p className="text-red-500 font-medium">{error}</p>
        <button
          onClick={fetchDashboardData}
          className="mt-4 px-4 py-2 text-xs font-bold text-white bg-brand-500 rounded-xl hover:bg-brand-600 transition-colors"
        >
          Retry
        </button>
      </div>
    );
  }

  // Scenario: No period created yet
  if (!period) {
    return (
      <div className="max-w-md mx-auto text-center py-12 px-4 flex flex-col items-center animate-slide-up">
        <div className="w-16 h-16 rounded-3xl bg-brand-50 text-brand-500 dark:bg-brand-500/10 flex items-center justify-center mb-4 border border-brand-100 dark:border-brand-500/20">
          <Zap size={28} className="fill-current text-brand-500 animate-bounce" />
        </div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
          No Tracking Active
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 max-w-[320px] leading-relaxed">
          Initialize a new billing period by setting your start date, starting meter reading, and monthly subsidy kWh.
        </p>
        <Link
          to="/periods/new"
          className="mt-6 px-6 py-3 rounded-2xl text-sm font-bold text-white bg-gradient-to-r from-brand-600 to-brand-500 hover:shadow-lg hover:shadow-brand-500/25 transition-all flex items-center gap-1.5 active:scale-95"
        >
          Initialize First Period
          <ArrowRight size={16} />
        </Link>
      </div>
    );
  }

  // Active period variables
  const summary = period.summary || {};
  const totalDays = period.totalDays;
  const subsidyKwh = period.subsidyKwh;
  
  // Find latest real reading to extract current daily usage rates and differences
  const realReadings = readings.filter(r => !r.isEstimated);
  const latestRealReading = realReadings[realReadings.length - 1] || {
    dayNumber: 0,
    meterReading: period.startReading,
    totalUsed: 0,
    expectedByDay: 0,
    difference: 0
  };

  const daysElapsed = Math.min(totalDays, latestRealReading.dayNumber);
  const daysRemaining = Math.max(0, totalDays - daysElapsed);

  // Recharts chart helper formatting: map readings to chart points
  const chartData = readings.map(r => ({
    name: `Day ${r.dayNumber}`,
    'Actual Used': r.isEstimated ? null : Number(r.totalUsed.toFixed(1)),
    'Estimated Used': Number(r.totalUsed.toFixed(1)),
    'Expected Allowance': Number(r.expectedByDay.toFixed(1))
  }));

  // Setup trend indicators
  const currentDailyRate = summary.currentDailyRate || 0;
  const isSaving = currentDailyRate <= period.dailyAvg;
  const rateTrend = {
    value: `${Math.abs(((currentDailyRate - period.dailyAvg) / period.dailyAvg) * 100).toFixed(0)}%`,
    direction: isSaving ? 'down' : 'up'
  };

  return (
    <div className="flex flex-col gap-6 animate-slide-up">
      {/* Upper Grid: Status & Controls */}
      <div className="flex flex-col md:flex-row gap-4 items-stretch justify-between">
        <div className="flex-1">
          <StatusBanner
            status={summary.status}
            summary={summary}
            subsidyKwh={subsidyKwh}
            totalUsed={latestRealReading.totalUsed}
            difference={latestRealReading.difference}
          />
        </div>
        
        {/* Buttons Panel */}
        <div className="flex md:flex-col justify-stretch gap-2.5 min-w-[200px]">
          <button
            onClick={() => setIsModalOpen(true)}
            className="flex-1 px-5 py-3 rounded-2xl text-sm font-bold text-white bg-gradient-to-r from-brand-600 to-brand-500 hover:shadow-lg hover:shadow-brand-500/25 active:scale-95 transition-all flex items-center justify-center gap-1.5"
          >
            <Plus size={16} />
            Log Reading
          </button>
          
          <Link
            to={`/periods/${period._id}`}
            className="flex-1 px-5 py-3 rounded-2xl text-sm font-bold border border-slate-200 dark:border-dark-border/50 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-dark-hover transition-colors flex items-center justify-center gap-1.5"
          >
            <FileText size={16} />
            View Log Table
          </Link>
        </div>
      </div>

      {/* Metrics Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="kWh Used So Far"
          value={formatKwh(latestRealReading.totalUsed)}
          description={`baseline: ${period.startReading} kWh`}
          icon={Zap}
        />
        
        <MetricCard
          title="kWh Remaining"
          value={formatKwh(summary.kwhRemaining)}
          description={`monthly cap: ${subsidyKwh} kWh`}
          icon={Battery}
        />

        <MetricCard
          title="Current Daily Rate"
          value={`${currentDailyRate.toFixed(2)} kWh/d`}
          description={`allowed average: ${period.dailyAvg.toFixed(2)} kWh/d`}
          trend={latestRealReading.dayNumber > 0 ? rateTrend : null}
          icon={isSaving ? TrendingDown : TrendingUp}
        />

        <CircularProgress
          value={daysElapsed}
          max={totalDays}
          title={`${daysRemaining} Days Left`}
          subtitle={`Billing cycle ends on ${new Date(new Date(period.startDate).getTime() + (totalDays * 24 * 60 * 60 * 1000)).toLocaleDateString(undefined, {month: 'short', day: 'numeric'})}`}
        />
      </div>

      {/* Chart Section */}
      <div className="glass-panel p-5 md:p-6 rounded-3xl border border-slate-200/50 dark:border-dark-border/50 shadow-sm flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base md:text-lg font-bold text-slate-900 dark:text-white">
              Billing Period Usage Curve
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Comparing your cumulative kWh against uniform allowance
            </p>
          </div>
          
          <div className="text-right">
            <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">
              EOM Projection
            </span>
            <span className={`text-sm md:text-base font-bold ${
              summary.projectedTotal > subsidyKwh 
                ? 'text-red-600 dark:text-red-400' 
                : 'text-emerald-600 dark:text-emerald-400'
            }`}>
              {formatKwh(summary.projectedTotal)}
            </span>
          </div>
        </div>

        {/* Recharts AreaChart Container */}
        <div className="w-full h-[280px] md:h-[350px]">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={chartData}
              margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
            >
              <defs>
                <linearGradient id="colorActual" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.2}/>
                  <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0.0}/>
                </linearGradient>
                <linearGradient id="colorEstimated" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#94a3b8" stopOpacity={0.1}/>
                  <stop offset="95%" stopColor="#94a3b8" stopOpacity={0.0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} className="stroke-slate-200/50 dark:stroke-dark-border/40" />
              <XAxis 
                dataKey="name" 
                tickLine={false} 
                axisLine={false}
                tick={{ fill: '#94a3b8', fontSize: 11, fontWeight: 500 }}
              />
              <YAxis 
                tickLine={false} 
                axisLine={false}
                tick={{ fill: '#94a3b8', fontSize: 11, fontWeight: 500 }}
              />
              <Tooltip 
                contentStyle={{
                  backgroundColor: 'rgba(255, 255, 255, 0.95)',
                  border: '1px solid #e2e8f0',
                  borderRadius: '16px',
                  boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)',
                  color: '#1e293b'
                }}
                itemStyle={{ fontSize: 12, fontWeight: 600 }}
                labelStyle={{ fontSize: 11, fontWeight: 700, color: '#64748b', marginBottom: 4 }}
              />
              <Legend 
                verticalAlign="top" 
                height={36} 
                iconType="circle"
                wrapperStyle={{ fontSize: 12, fontWeight: 600, color: '#64748b' }}
              />
              {/* Subsidy Cap reference line */}
              <ReferenceLine 
                y={subsidyKwh} 
                stroke="#ef4444" 
                strokeWidth={1.5}
                strokeDasharray="4 4"
                label={{ value: `Cap: ${subsidyKwh} kWh`, fill: '#ef4444', fontSize: 10, fontWeight: 750, position: 'top' }}
              />
              {/* Expected allowance line */}
              <Area
                name="Expected Allowance"
                type="monotone"
                dataKey="Expected Allowance"
                stroke="#fbbf24"
                strokeWidth={1.5}
                fill="none"
                dot={false}
              />
              {/* Estimated projection line */}
              <Area
                name="Estimated Projection"
                type="monotone"
                dataKey="Estimated Used"
                stroke="#94a3b8"
                strokeWidth={1.5}
                strokeDasharray="4 4"
                fillOpacity={1}
                fill="url(#colorEstimated)"
                dot={false}
              />
              {/* Actual recorded readings line */}
              <Area
                name="Actual Usage"
                type="monotone"
                dataKey="Actual Used"
                stroke="#0ea5e9"
                strokeWidth={3}
                fillOpacity={1}
                fill="url(#colorActual)"
                activeDot={{ r: 6, strokeWidth: 0 }}
                connectNulls={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Modal Add Reading Form */}
      <AddReadingModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        period={period}
        onSuccess={fetchDashboardData}
      />
    </div>
  );
};
export default Dashboard;
