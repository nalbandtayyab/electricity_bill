/**
 * Formats a kWh value into a human-readable string.
 */
export const formatKwh = (val) => {
  if (val === undefined || val === null) return '0.0 kWh';
  return `${Number(val).toLocaleString(undefined, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 2
  })} kWh`;
};

/**
 * Formats a date string (UTC midnight representation) into local readable format.
 * E.g., "2026-05-15T00:00:00.000Z" -> "15 May 2026"
 */
export const formatDate = (dateInput) => {
  if (!dateInput) return '-';
  const date = new Date(dateInput);
  
  // Use UTC getter methods to ensure timezone shift doesn't display the wrong day
  const months = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
  ];
  
  const day = date.getUTCDate();
  const month = months[date.getUTCMonth()];
  const year = date.getUTCFullYear();
  
  return `${day} ${month} ${year}`;
};

/**
 * Returns a CSS class name matching a specific status for the meter dark theme.
 */
export const getStatusColors = (status) => {
  switch (status?.toUpperCase()) {
    case 'EXCEEDED':
      return {
        bg: 'bg-meter-red/10',
        text: 'text-meter-red',
        border: 'border-meter-red/30',
        badge: 'bg-meter-red/20 text-meter-red border-meter-red/40',
        glow: 'shadow-[0_0_15px_rgba(255,68,68,0.15)]'
      };
    case 'AT_RISK':
      return {
        bg: 'bg-orange-500/10',
        text: 'text-orange-400',
        border: 'border-orange-500/30',
        badge: 'bg-orange-500/20 text-orange-400 border-orange-500/40',
        glow: 'shadow-[0_0_15px_rgba(249,115,22,0.15)]'
      };
    case 'RUNNING_HIGH':
      return {
        bg: 'bg-meter-amber/10',
        text: 'text-meter-amber',
        border: 'border-meter-amber/30',
        badge: 'bg-meter-amber/20 text-meter-amber border-meter-amber/40',
        glow: 'shadow-[0_0_15px_rgba(255,170,0,0.15)]'
      };
    case 'ON_TRACK':
      return {
        bg: 'bg-meter-green/5',
        text: 'text-meter-green',
        border: 'border-meter-green/20',
        badge: 'bg-meter-green/20 text-meter-green border-meter-green/30',
        glow: 'shadow-[0_0_15px_rgba(0,255,136,0.15)]'
      };
    case 'COMPLETED':
      return {
        bg: 'bg-meter-cyan/10',
        text: 'text-meter-cyan',
        border: 'border-meter-cyan/30',
        badge: 'bg-meter-cyan/20 text-meter-cyan border-meter-cyan/40',
        glow: 'shadow-[0_0_15px_rgba(0,229,255,0.15)]'
      };
    default:
      return {
        bg: 'bg-meter-surface',
        text: 'text-meter-text',
        border: 'border-meter-border',
        badge: 'bg-meter-surface text-meter-text-dim border-meter-border',
        glow: 'shadow-none'
      };
  }
};
