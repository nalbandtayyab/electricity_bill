import React from 'react';

export const MetricCard = ({ title, value, description, icon: Icon, trend, statusColor }) => {
  return (
    <div className="glass-panel p-5 rounded-2xl border border-slate-200/50 dark:border-dark-border/50 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow duration-200">
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs md:text-sm font-semibold text-slate-500 dark:text-slate-400">
          {title}
        </span>
        {Icon && (
          <div className={`p-2 rounded-xl bg-slate-100 dark:bg-dark-hover border border-slate-200/20 dark:border-dark-border/30 text-slate-500 dark:text-slate-400`}>
            <Icon size={16} />
          </div>
        )}
      </div>
      
      <div className="mt-3 flex items-baseline gap-2">
        <h3 className="text-xl md:text-2xl font-bold tracking-tight text-slate-900 dark:text-white leading-none">
          {value}
        </h3>
        {trend && (
          <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
            trend.direction === 'up' 
              ? 'bg-red-50 text-red-600 dark:bg-red-950/20 dark:text-red-400' 
              : 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/20 dark:text-emerald-400'
          }`}>
            {trend.value}
          </span>
        )}
      </div>

      {description && (
        <p className="text-[11px] md:text-xs text-slate-400 dark:text-slate-500 mt-2 font-medium">
          {description}
        </p>
      )}
    </div>
  );
};
