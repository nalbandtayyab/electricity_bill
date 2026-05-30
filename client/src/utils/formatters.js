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
 * Returns a CSS class name matching a specific status.
 */
export const getStatusColors = (status) => {
  switch (status?.toUpperCase()) {
    case 'EXCEEDED':
      return {
        bg: 'bg-red-50 dark:bg-red-950/20',
        text: 'text-red-700 dark:text-red-400',
        border: 'border-red-200 dark:border-red-900/35',
        badge: 'bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300'
      };
    case 'AT_RISK':
      return {
        bg: 'bg-amber-50 dark:bg-amber-950/20',
        text: 'text-amber-700 dark:text-amber-400',
        border: 'border-amber-200 dark:border-amber-900/35',
        badge: 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300'
      };
    case 'RUNNING_HIGH':
      return {
        bg: 'bg-orange-50 dark:bg-orange-950/20',
        text: 'text-orange-700 dark:text-orange-400',
        border: 'border-orange-200 dark:border-orange-900/35',
        badge: 'bg-orange-100 text-orange-800 dark:bg-orange-900/50 dark:text-orange-300'
      };
    case 'ON_TRACK':
      return {
        bg: 'bg-emerald-50 dark:bg-emerald-950/20',
        text: 'text-emerald-700 dark:text-emerald-400',
        border: 'border-emerald-200 dark:border-emerald-900/35',
        badge: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300'
      };
    case 'COMPLETED':
      return {
        bg: 'bg-blue-50 dark:bg-blue-950/20',
        text: 'text-blue-700 dark:text-blue-400',
        border: 'border-blue-200 dark:border-blue-900/35',
        badge: 'bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300'
      };
    default:
      return {
        bg: 'bg-slate-50 dark:bg-slate-900/20',
        text: 'text-slate-700 dark:text-slate-400',
        border: 'border-slate-200 dark:border-slate-900/35',
        badge: 'bg-slate-100 text-slate-800 dark:bg-slate-900/50 dark:text-slate-300'
      };
  }
};
