import React from 'react';
import { getStatusColors } from '../utils/formatters';
import { 
  AlertTriangle, 
  CheckCircle2, 
  TrendingUp, 
  Check, 
  XOctagon 
} from 'lucide-react';

export const StatusBanner = ({ status, summary, subsidyKwh, totalUsed, difference }) => {
  const colors = getStatusColors(status);
  
  const getBannerDetails = () => {
    switch (status?.toUpperCase()) {
      case 'EXCEEDED':
        const excess = (totalUsed - subsidyKwh).toFixed(1);
        const limitNotice = totalUsed > 200 ? ' Since you have exceeded the 200 units limit, you are required to pay the entire bill.' : '';
        return {
          icon: XOctagon,
          title: 'Subsidy Exceeded',
          desc: `You have consumed all ${subsidyKwh} kWh allowance. You are currently ${excess} kWh over budget. Additional consumption will not be subsidized.${limitNotice}`
        };
      case 'AT_RISK':
        return {
          icon: AlertTriangle,
          title: 'At Risk of Exceeding',
          desc: `At your current rate (${summary.currentDailyRate} kWh/day), you are projected to reach ${summary.projectedTotal} kWh and exceed your ${subsidyKwh} kWh cap before the month ends.`
        };
      case 'RUNNING_HIGH':
        const overAvg = Math.abs(difference).toFixed(1);
        return {
          icon: TrendingUp,
          title: 'Running High Today',
          desc: `Your usage today is ${overAvg} kWh over the allowed daily average. Try to conserve energy to remain on track.`
        };
      case 'ON_TRACK':
        return {
          icon: CheckCircle2,
          title: 'On Track',
          desc: `Great news — at your current rate, you will finish within your ${subsidyKwh} kWh monthly allowance.`
        };
      case 'COMPLETED':
        return {
          icon: Check,
          title: 'Billing Period Completed',
          desc: `Excellent! You finished the month within your subsidy budget of ${subsidyKwh} kWh.`
        };
      default:
        return {
          icon: CheckCircle2,
          title: 'On Track',
          desc: 'Monitor your daily meter readings to track your electricity subsidy allowance.'
        };
    }
  };

  const { icon: Icon, title, desc } = getBannerDetails();

  return (
    <div className={`p-4 rounded-2xl border ${colors.bg} ${colors.border} ${colors.text} flex items-start gap-3 shadow-sm transition-all duration-300 animate-fade-in`}>
      <div className={`p-2 rounded-xl bg-white dark:bg-dark-card border ${colors.border} flex-shrink-0 mt-0.5 shadow-sm`}>
        <Icon size={20} className="stroke-[2.5]" />
      </div>
      <div className="flex-1">
        <h4 className="font-bold text-sm md:text-base leading-tight">{title}</h4>
        <p className="text-xs md:text-sm mt-1 opacity-90 leading-relaxed">{desc}</p>
        
        {totalUsed > 200 && (
          <div className="mt-3 p-2.5 rounded-xl bg-red-500/10 dark:bg-red-500/20 border border-red-500/25 text-red-700 dark:text-red-300 text-xs font-bold flex items-center gap-1.5">
            <AlertTriangle size={14} className="flex-shrink-0 text-red-600 dark:text-red-400" />
            <span>Notice: You have exceeded the 200 units threshold. You need to pay the entire electricity bill without any subsidy.</span>
          </div>
        )}
      </div>
    </div>
  );
};

