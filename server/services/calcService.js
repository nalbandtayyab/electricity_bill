const { differenceInCalendarDays, addDays, parseISO, format } = require('date-fns');

/**
 * Returns a Date object set to UTC midnight for timezone safety.
 * Handles Date objects, full ISO strings, and date-only strings (YYYY-MM-DD).
 */
const getUtcMidnight = (dateInput) => {
  if (!dateInput) return null;
  
  if (typeof dateInput === 'string') {
    const trimmed = dateInput.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      const [year, month, day] = trimmed.split('-').map(Number);
      return new Date(Date.UTC(year, month - 1, day));
    }
    const d = new Date(trimmed);
    return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  }
  
  if (dateInput instanceof Date) {
    return new Date(Date.UTC(dateInput.getUTCFullYear(), dateInput.getUTCMonth(), dateInput.getUTCDate()));
  }
  
  const d = new Date(dateInput);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
};

/**
 * Calculates the day number of a reading date relative to the period start date.
 * Day 1 is the start date itself.
 */
const calculateDayNumber = (readingDate, startDate) => {
  const readingUtc = getUtcMidnight(readingDate);
  const startUtc = getUtcMidnight(startDate);
  
  const diffMs = readingUtc.getTime() - startUtc.getTime();
  const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));
  return diffDays + 1;
};

/**
 * Calculates the expected usage by a given day based on the daily average.
 */
const calculateExpectedByDay = (dayNumber, dailyAvg) => {
  return Number((dayNumber * dailyAvg).toFixed(4));
};

/**
 * Calculates the total used energy since the start of the period.
 */
const calculateTotalUsed = (meterReading, startReading) => {
  return Number((meterReading - startReading).toFixed(4));
};

/**
 * Calculates the difference between expected and actual usage.
 * Positive = under budget (saved kWh).
 * Negative = over budget (excess kWh consumed).
 */
const calculateDifference = (totalUsed, expectedByDay) => {
  return Number((expectedByDay - totalUsed).toFixed(4));
};


/**
 * Determines the status of the period.
 */
const determineStatus = (totalUsed, subsidyKwh, projectedTotal, difference, dayNumber, totalDays) => {
  if (totalUsed > subsidyKwh) {
    return 'EXCEEDED';
  }
  
  const kwhRemaining = subsidyKwh - totalUsed;
  if (projectedTotal > subsidyKwh && kwhRemaining > 0) {
    return 'AT_RISK';
  }
  
  if (difference < 0 && projectedTotal <= subsidyKwh) {
    return 'RUNNING_HIGH';
  }
  
  if (dayNumber >= totalDays && totalUsed <= subsidyKwh) {
    return 'COMPLETED';
  }
  
  return 'ON_TRACK';
};

/**
 * Calculates projections based on the latest real reading.
 */
const calculateProjections = (latestReading, period) => {
  const { totalUsed, dayNumber, difference } = latestReading;
  const { subsidyKwh, totalDays } = period;
  
  const currentDailyRate = dayNumber > 0 ? Number((totalUsed / dayNumber).toFixed(4)) : 0;
  const remainingDays = Math.max(0, totalDays - dayNumber);
  
  const projectedTotal = Number((totalUsed + (remainingDays * currentDailyRate)).toFixed(4));
  const kwhRemaining = Number((subsidyKwh - totalUsed).toFixed(4));
  
  // Prevent division by zero
  const daysLeft = currentDailyRate > 0 
    ? Number((kwhRemaining / currentDailyRate).toFixed(1)) 
    : Infinity;
    
  const status = determineStatus(totalUsed, subsidyKwh, projectedTotal, difference, dayNumber, totalDays);
  
  return {
    status,
    kwhRemaining,
    projectedTotal,
    daysLeft,
    currentDailyRate
  };
};

/**
 * Generates gap-filled estimates for days without real readings.
 * Returns a sorted array of all readings (real + estimated).
 */
const fillReadingGaps = (realReadings, period) => {
  const sortedReal = [...realReadings].sort(
    (a, b) => getUtcMidnight(a.date) - getUtcMidnight(b.date)
  );
  
  const allReadings = [];
  const startUtc = getUtcMidnight(period.startDate);
  
  // Track last known real reading. Start with a virtual reading for day 0 (startReading)
  let lastReal = {
    dayNumber: 0,
    meterReading: period.startReading,
    date: startUtc,
    totalUsed: 0,
    expectedByDay: 0,
    difference: 0,
    isEstimated: false
  };
  
  // Group real readings by day number for quick lookup
  const realMap = new Map();
  sortedReal.forEach(r => {
    const dayNum = calculateDayNumber(r.date, period.startDate);
    realMap.set(dayNum, r);
  });
  
  // Generate entries for every day from Day 1 to totalDays
  for (let day = 1; day <= period.totalDays; day++) {
    if (realMap.has(day)) {
      const realReading = realMap.get(day);
      
      // Re-calculate derived fields to ensure consistency
      const dayNumber = day;
      const totalUsed = Number((realReading.meterReading - period.startReading).toFixed(4));
      const expectedByDay = Number((dayNumber * period.dailyAvg).toFixed(4));
      const difference = Number((expectedByDay - totalUsed).toFixed(4));
      
      const updatedReal = {
        _id: realReading._id,
        date: getUtcMidnight(realReading.date),
        dayNumber,
        meterReading: realReading.meterReading,
        totalUsed,
        expectedByDay,
        difference,
        isEstimated: false
      };
      
      allReadings.push(updatedReal);
      lastReal = updatedReal;
    } else {
      // Estimate this day's reading
      const gapDays = day - lastReal.dayNumber;
      const estimatedReadingValue = Number((lastReal.meterReading + (gapDays * period.dailyAvg)).toFixed(4));
      
      const date = getUtcMidnight(addDays(startUtc, day - 1));
      const totalUsed = Number((estimatedReadingValue - period.startReading).toFixed(4));
      const expectedByDay = Number((day * period.dailyAvg).toFixed(4));
      const difference = Number((expectedByDay - totalUsed).toFixed(4));
      
      allReadings.push({
        date,
        dayNumber: day,
        meterReading: estimatedReadingValue,
        totalUsed,
        expectedByDay,
        difference,
        isEstimated: true
      });
    }
  }
  
  return allReadings;
};

module.exports = {
  getUtcMidnight,
  calculateDayNumber,
  calculateExpectedByDay,
  calculateTotalUsed,
  calculateDifference,
  determineStatus,
  calculateProjections,
  fillReadingGaps
};
