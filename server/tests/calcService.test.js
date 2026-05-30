const {
  calculateDayNumber,
  calculateExpectedByDay,
  calculateTotalUsed,
  calculateDifference,
  determineStatus,
  calculateProjections,
  fillReadingGaps,
  getUtcMidnight
} = require('../services/calcService');

describe('Calculation Engine Service', () => {
  const mockPeriod = {
    startDate: new Date('2026-05-01T00:00:00Z'),
    totalDays: 31,
    subsidyKwh: 108,
    dailyAvg: Number((108 / 31).toFixed(4)), // 3.4839
    startReading: 12720.4
  };

  test('calculateDayNumber should return correct day numbers', () => {
    expect(calculateDayNumber('2026-05-01', mockPeriod.startDate)).toBe(1);
    expect(calculateDayNumber('2026-05-12', mockPeriod.startDate)).toBe(12);
    expect(calculateDayNumber('2026-05-31', mockPeriod.startDate)).toBe(31);
  });

  test('calculateExpectedByDay should calculate expected allowance uniform usage', () => {
    const dailyAvg = mockPeriod.dailyAvg;
    expect(calculateExpectedByDay(1, dailyAvg)).toBeCloseTo(3.4839, 4);
    expect(calculateExpectedByDay(12, dailyAvg)).toBeCloseTo(41.8068, 4);
  });

  test('calculateTotalUsed should calculate total used correctly', () => {
    expect(calculateTotalUsed(12774.6, mockPeriod.startReading)).toBeCloseTo(54.2, 4);
  });

  test('calculateDifference should return positive for under budget and negative for over budget', () => {
    // Expected: 41.81, Used: 30.0 -> difference = +11.81 (under budget)
    expect(calculateDifference(30.0, 41.81)).toBe(11.81);
    // Expected: 41.81, Used: 54.2 -> difference = -12.39 (over budget)
    expect(calculateDifference(54.2, 41.81)).toBe(-12.39);
  });

  test('determineStatus should categorize correctly', () => {
    // 1. Exceeded: totalUsed > subsidy
    expect(determineStatus(109, 108, 115, -10, 15, 31)).toBe('EXCEEDED');
    
    // 2. At Risk: projectedTotal > subsidy AND totalUsed <= subsidy
    expect(determineStatus(54.2, 108, 140, -12.39, 12, 31)).toBe('AT_RISK');
    
    // 3. Running High: difference < 0 AND projectedTotal <= subsidy
    expect(determineStatus(15, 108, 100, -2, 3, 31)).toBe('RUNNING_HIGH');
    
    // 4. On Track: difference >= 0 AND projectedTotal <= subsidy
    expect(determineStatus(30, 108, 93, 11.81, 12, 31)).toBe('ON_TRACK');
    
    // 5. Completed: dayNumber >= totalDays AND totalUsed <= subsidy
    expect(determineStatus(100, 108, 100, 8, 31, 31)).toBe('COMPLETED');
  });

  test('calculateProjections should calculate EOM projections and status correctly', () => {
    const latestReading = {
      dayNumber: 12,
      meterReading: 12774.6,
      totalUsed: 54.2,
      expectedByDay: 41.81,
      difference: -12.39
    };
    
    const projections = calculateProjections(latestReading, mockPeriod);
    
    expect(projections.currentDailyRate).toBeCloseTo(4.5167, 4);
    expect(projections.projectedTotal).toBeCloseTo(140.017, 2);
    expect(projections.kwhRemaining).toBeCloseTo(53.8, 1);
    expect(projections.status).toBe('AT_RISK');
  });

  test('fillReadingGaps should return complete array of real and estimated readings', () => {
    const realReadings = [
      {
        _id: '1',
        date: new Date('2026-05-02T00:00:00Z'),
        meterReading: 12725.0
      },
      {
        _id: '2',
        date: new Date('2026-05-05T00:00:00Z'),
        meterReading: 12735.0
      }
    ];

    const result = fillReadingGaps(realReadings, mockPeriod);
    
    // The result should have exactly totalDays (31) items
    expect(result).toHaveLength(31);
    
    // Day 1: Estimated (no real reading)
    expect(result[0].isEstimated).toBe(true);
    expect(result[0].dayNumber).toBe(1);
    
    // Day 2: Real reading
    expect(result[1].isEstimated).toBe(false);
    expect(result[1].dayNumber).toBe(2);
    expect(result[1].meterReading).toBe(12725.0);
    
    // Day 3: Estimated (based on Day 2 real reading)
    expect(result[2].isEstimated).toBe(true);
    expect(result[2].dayNumber).toBe(3);
    // last real reading (Day 2): 12725.0, gapDays = 1, dailyAvg = 3.4839 => estimated = 12728.4839
    expect(result[2].meterReading).toBeCloseTo(12725.0 + mockPeriod.dailyAvg, 4);
  });
});
