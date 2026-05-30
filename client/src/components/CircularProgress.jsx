import React from 'react';

export const CircularProgress = ({ value, max, title, subtitle }) => {
  const percentage = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  const radius = 40;
  const strokeWidth = 8;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  return (
    <div className="flex flex-col items-center justify-center text-center p-4 glass-panel rounded-2xl border border-slate-200/50 dark:border-dark-border/50 shadow-sm min-h-[160px]">
      <div className="relative w-24 h-24 flex items-center justify-center">
        {/* Progress Circle SVG */}
        <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
          {/* Background circle */}
          <circle
            className="text-slate-100 dark:text-dark-border stroke-current"
            strokeWidth={strokeWidth}
            fill="transparent"
            r={radius}
            cx="50"
            cy="50"
          />
          {/* Foreground circle */}
          <circle
            className="text-brand-500 dark:text-brand-500 stroke-current transition-all duration-500 ease-out"
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            fill="transparent"
            r={radius}
            cx="50"
            cy="50"
          />
        </svg>
        {/* Center label */}
        <div className="absolute flex flex-col items-center justify-center">
          <span className="text-lg font-bold text-slate-800 dark:text-white leading-none">
            {value}
          </span>
          <span className="text-[10px] text-slate-400 dark:text-slate-500 font-semibold uppercase tracking-wider mt-0.5">
            of {max}
          </span>
        </div>
      </div>
      <div className="mt-3">
        <h5 className="text-sm font-semibold text-slate-800 dark:text-white leading-none">
          {title}
        </h5>
        {subtitle && (
          <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
            {subtitle}
          </p>
        )}
      </div>
    </div>
  );
};
export default CircularProgress;
