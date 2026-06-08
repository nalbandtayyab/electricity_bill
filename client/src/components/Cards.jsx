import React from 'react';

export const MetricCard = ({ title, value, description, icon: Icon, children, className = '' }) => {
  return (
    <div className={`glass-panel p-4 flex flex-col gap-1 relative overflow-hidden group hover:border-meter-green/45 hover:shadow-[0_0_20px_rgba(0,255,136,0.15)] transition-all duration-300 rounded-2xl h-[120px] justify-between ${className}`}>
      <div className="flex items-center justify-between z-10">
        <span className="text-[11px] font-bold text-meter-text-dim/80">{title}</span>
        {Icon && (
          <div className="bg-meter-green/10 p-1.5 rounded-lg border border-meter-green/20">
            <Icon size={14} className="text-meter-green" />
          </div>
        )}
      </div>
      
      <div className="z-10 flex flex-col mb-1">
        <span className="text-2xl font-bold text-white tracking-tight font-orbitron">{value}</span>
        <span className="text-[10px] text-meter-text-dim">{description}</span>
      </div>

      {/* Mini sparkline chart layer */}
      {children && (
        <div className="absolute inset-x-0 bottom-0 h-16 opacity-80 group-hover:opacity-100 transition-opacity z-0 pointer-events-none">
          {children}
        </div>
      )}
    </div>
  );
};
