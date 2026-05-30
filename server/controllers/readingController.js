const Period = require('../models/period');
const Reading = require('../models/reading');
const {
  getUtcMidnight,
  calculateDayNumber,
  calculateExpectedByDay,
  calculateTotalUsed,
  calculateDifference,
  calculateProjections,
  fillReadingGaps
} = require('../services/calcService');

// @desc    Submit a new meter reading
// @route   POST /api/periods/:id/readings
// @access  Private
const addReading = async (req, res, next) => {
  try {
    const { date, meterReading } = req.body;
    const periodId = req.params.id;

    if (!date || meterReading === undefined) {
      return res.status(400).json({
        error: 'Please provide both date and meterReading',
        code: 'MISSING_FIELDS',
        statusCode: 400
      });
    }

    // Check if period exists and belongs to user
    const period = await Period.findOne({
      _id: periodId,
      userId: req.user.id,
      isDeleted: false
    });

    if (!period) {
      return res.status(404).json({
        error: 'Period not found',
        code: 'PERIOD_NOT_FOUND',
        statusCode: 404
      });
    }

    // Lock readings once completed?
    // "Can readings be entered for closed periods? No — readings are locked once a period is completed."
    const latestReadingBefore = await Reading.findOne({ periodId }).sort({ date: -1 });
    let currentSummaryBefore;
    if (latestReadingBefore) {
      currentSummaryBefore = calculateProjections(latestReadingBefore, period);
    } else {
      const virtual = { dayNumber: 0, meterReading: period.startReading, totalUsed: 0, expectedByDay: 0, difference: 0 };
      currentSummaryBefore = calculateProjections(virtual, period);
    }

    if (currentSummaryBefore.status === 'COMPLETED' || period.status === 'completed') {
      return res.status(400).json({
        error: 'Cannot add readings to a completed period.',
        code: 'PERIOD_CLOSED',
        statusCode: 400
      });
    }

    const readingDateUtc = getUtcMidnight(date);
    const startDateUtc = getUtcMidnight(period.startDate);

    // Validate readingDate is not before period startDate
    if (readingDateUtc < startDateUtc) {
      return res.status(400).json({
        error: 'Reading date cannot be before the period start date.',
        code: 'INVALID_DATE',
        statusCode: 400
      });
    }

    // Validate readingDate is not in the future (relative to today in UTC)
    const todayUtc = getUtcMidnight(new Date());
    if (readingDateUtc > todayUtc) {
      return res.status(400).json({
        error: 'Reading date cannot be in the future.',
        code: 'FUTURE_DATE',
        statusCode: 400
      });
    }

    // Validate readingDate does not exceed period totalDays
    const dayNumber = calculateDayNumber(readingDateUtc, period.startDate);
    if (dayNumber > period.totalDays) {
      return res.status(400).json({
        error: `Reading date exceeds the period duration of ${period.totalDays} days.`,
        code: 'DATE_OUT_OF_BOUNDS',
        statusCode: 400
      });
    }

    // Validate meterReading is not lower than startReading
    if (meterReading < period.startReading) {
      return res.status(400).json({
        error: `Meter reading cannot be lower than the start reading of ${period.startReading} kWh.`,
        code: 'READING_TOO_LOW',
        statusCode: 400
      });
    }

    // Check if there is already a reading on this date
    const existingReading = await Reading.findOne({ periodId, date: readingDateUtc });
    if (existingReading) {
      return res.status(400).json({
        error: 'A reading has already been entered for this date.',
        code: 'DUPLICATE_READING_DATE',
        statusCode: 400
      });
    }

    // Validate meterReading is not lower than any prior readings
    const priorReading = await Reading.findOne({
      periodId,
      date: { $lt: readingDateUtc }
    }).sort({ date: -1 });

    if (priorReading && meterReading < priorReading.meterReading) {
      return res.status(400).json({
        error: `Meter reading cannot be lower than the previous reading of ${priorReading.meterReading} kWh on ${format(priorReading.date, 'yyyy-MM-dd')}.`,
        code: 'READING_TOO_LOW',
        statusCode: 400
      });
    }

    // Validate meterReading is not higher than any subsequent readings
    const subsequentReading = await Reading.findOne({
      periodId,
      date: { $gt: readingDateUtc }
    }).sort({ date: 1 });

    if (subsequentReading && meterReading > subsequentReading.meterReading) {
      return res.status(400).json({
        error: `Meter reading cannot be higher than the subsequent reading of ${subsequentReading.meterReading} kWh on ${format(subsequentReading.date, 'yyyy-MM-dd')}.`,
        code: 'READING_TOO_HIGH',
        statusCode: 400
      });
    }

    // Calculate derived fields
    const totalUsed = calculateTotalUsed(meterReading, period.startReading);
    const expectedByDay = calculateExpectedByDay(dayNumber, period.dailyAvg);
    const difference = calculateDifference(totalUsed, expectedByDay);

    // Create reading
    const reading = await Reading.create({
      periodId,
      userId: req.user.id,
      date: readingDateUtc,
      dayNumber,
      meterReading,
      totalUsed,
      expectedByDay,
      difference,
      isEstimated: false
    });

    // Get the absolute latest reading to compute period projections
    const latestReading = await Reading.findOne({ periodId }).sort({ date: -1 });
    const summary = calculateProjections(latestReading, period);

    // Update period status in database based on new projections
    const finalStatus = summary.status === 'COMPLETED' ? 'completed' : (summary.status === 'EXCEEDED' ? 'exceeded' : 'active');
    if (period.status !== finalStatus) {
      period.status = finalStatus;
      await period.save();
    }

    res.status(201).json({
      reading,
      summary
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all readings (including gap-filled estimates) for a period
// @route   GET /api/periods/:id/readings
// @access  Private
const getReadings = async (req, res, next) => {
  try {
    const periodId = req.params.id;

    // Check if period exists and belongs to user
    const period = await Period.findOne({
      _id: periodId,
      userId: req.user.id,
      isDeleted: false
    });

    if (!period) {
      return res.status(404).json({
        error: 'Period not found',
        code: 'PERIOD_NOT_FOUND',
        statusCode: 404
      });
    }

    const realReadings = await Reading.find({ periodId }).sort({ date: 1 });
    const allReadings = fillReadingGaps(realReadings, period);

    res.status(200).json(allReadings);
  } catch (error) {
    next(error);
  }
};

// @desc    Get the latest reading and status summary
// @route   GET /api/periods/:id/readings/latest
// @access  Private
const getLatestReading = async (req, res, next) => {
  try {
    const periodId = req.params.id;

    const period = await Period.findOne({
      _id: periodId,
      userId: req.user.id,
      isDeleted: false
    });

    if (!period) {
      return res.status(404).json({
        error: 'Period not found',
        code: 'PERIOD_NOT_FOUND',
        statusCode: 404
      });
    }

    const latestReading = await Reading.findOne({ periodId }).sort({ date: -1 });

    let summary;
    if (latestReading) {
      summary = calculateProjections(latestReading, period);
    } else {
      const virtual = { dayNumber: 0, meterReading: period.startReading, totalUsed: 0, expectedByDay: 0, difference: 0 };
      summary = calculateProjections(virtual, period);
    }

    res.status(200).json({
      reading: latestReading || null,
      summary
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Correct a reading
// @route   PATCH /api/periods/:id/readings/:rid
// @access  Private
const updateReading = async (req, res, next) => {
  try {
    const { meterReading } = req.body;
    const { id: periodId, rid: readingId } = req.params;

    if (meterReading === undefined) {
      return res.status(400).json({
        error: 'Please provide meterReading value',
        code: 'MISSING_FIELDS',
        statusCode: 400
      });
    }

    const period = await Period.findOne({
      _id: periodId,
      userId: req.user.id,
      isDeleted: false
    });

    if (!period) {
      return res.status(404).json({
        error: 'Period not found',
        code: 'PERIOD_NOT_FOUND',
        statusCode: 404
      });
    }

    const reading = await Reading.findOne({ _id: readingId, periodId });
    if (!reading) {
      return res.status(404).json({
        error: 'Reading not found',
        code: 'READING_NOT_FOUND',
        statusCode: 404
      });
    }

    // Validate meterReading is not lower than startReading
    if (meterReading < period.startReading) {
      return res.status(400).json({
        error: `Meter reading cannot be lower than the start reading of ${period.startReading} kWh.`,
        code: 'READING_TOO_LOW',
        statusCode: 400
      });
    }

    // Validate against adjacent readings (excluding current reading itself)
    const priorReading = await Reading.findOne({
      periodId,
      _id: { $ne: readingId },
      date: { $lt: reading.date }
    }).sort({ date: -1 });

    if (priorReading && meterReading < priorReading.meterReading) {
      return res.status(400).json({
        error: `Meter reading cannot be lower than the previous reading of ${priorReading.meterReading} kWh.`,
        code: 'READING_TOO_LOW',
        statusCode: 400
      });
    }

    const subsequentReading = await Reading.findOne({
      periodId,
      _id: { $ne: readingId },
      date: { $gt: reading.date }
    }).sort({ date: 1 });

    if (subsequentReading && meterReading > subsequentReading.meterReading) {
      return res.status(400).json({
        error: `Meter reading cannot be higher than the subsequent reading of ${subsequentReading.meterReading} kWh.`,
        code: 'READING_TOO_HIGH',
        statusCode: 400
      });
    }

    // Update values
    reading.meterReading = meterReading;
    reading.totalUsed = calculateTotalUsed(meterReading, period.startReading);
    reading.difference = calculateDifference(reading.totalUsed, reading.expectedByDay);

    await reading.save();

    // Re-fetch latest to compute summary
    const latestReading = await Reading.findOne({ periodId }).sort({ date: -1 });
    const summary = calculateProjections(latestReading, period);

    // Sync status
    const finalStatus = summary.status === 'COMPLETED' ? 'completed' : (summary.status === 'EXCEEDED' ? 'exceeded' : 'active');
    if (period.status !== finalStatus) {
      period.status = finalStatus;
      await period.save();
    }

    res.status(200).json({
      reading,
      summary
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Remove a reading
// @route   DELETE /api/periods/:id/readings/:rid
// @access  Private
const deleteReading = async (req, res, next) => {
  try {
    const { id: periodId, rid: readingId } = req.params;

    const period = await Period.findOne({
      _id: periodId,
      userId: req.user.id,
      isDeleted: false
    });

    if (!period) {
      return res.status(404).json({
        error: 'Period not found',
        code: 'PERIOD_NOT_FOUND',
        statusCode: 404
      });
    }

    const reading = await Reading.findOneAndDelete({ _id: readingId, periodId });
    if (!reading) {
      return res.status(404).json({
        error: 'Reading not found',
        code: 'READING_NOT_FOUND',
        statusCode: 404
      });
    }

    // Recompute latest status
    const latestReading = await Reading.findOne({ periodId }).sort({ date: -1 });
    let summary;
    if (latestReading) {
      summary = calculateProjections(latestReading, period);
    } else {
      const virtual = { dayNumber: 0, meterReading: period.startReading, totalUsed: 0, expectedByDay: 0, difference: 0 };
      summary = calculateProjections(virtual, period);
    }

    const finalStatus = summary.status === 'COMPLETED' ? 'completed' : (summary.status === 'EXCEEDED' ? 'exceeded' : 'active');
    if (period.status !== finalStatus) {
      period.status = finalStatus;
      await period.save();
    }

    res.status(200).json({
      message: 'Reading removed successfully',
      summary
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  addReading,
  getReadings,
  getLatestReading,
  updateReading,
  deleteReading
};
