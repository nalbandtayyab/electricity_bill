import React from 'react';

export const CircularProgress = ({ value, max, title, subtitle }) => {
  const percentage = Math.min(100, Math.max(0, (value / max) * 100)) || 0;
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  return (
    <div className="meter-card p-4 flex flex-col items-center justify-center gap-3 relative group">
      <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-meter-green/30 to-transparent group-hover:via-meter-green/60 transition-all duration-500" />
      
      <div className="relative w-24 h-24 flex items-center justify-center">
        {/* Background track circle */}
        <svg className="w-full h-full -rotate-90 transform">
          <circle
            cx="48"
            cy="48"
            r={radius}
            stroke="currentColor"
            strokeWidth="6"
            fill="transparent"
            className="text-meter-border"
          />
          {/* Progress circle */}
          <circle
            cx="48"
            cy="48"
            r={radius}
            stroke="currentColor"
            strokeWidth="6"
            fill="transparent"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            className="text-meter-green transition-all duration-1000 ease-out"
            style={{ 
              filter: 'drop-shadow(0 0 4px rgba(0,255,136,0.5))'
            }}
          />
        </svg>
        
        {/* Center content */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xl font-bold text-white font-lcd text-glow-green">
            {percentage.toFixed(0)}%
          </span>
        </div>
      </div>

      <div className="text-center">
        <h4 className="text-sm font-bold text-white tracking-tight">{title}</h4>
        <p className="text-[10px] font-medium text-meter-text-dim mt-0.5">{subtitle}</p>
      </div>
    </div>
  );
};
