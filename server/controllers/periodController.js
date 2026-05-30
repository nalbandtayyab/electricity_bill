const Period = require('../models/period');
const Reading = require('../models/reading');
const { calculateProjections } = require('../services/calcService');

// @desc    Create a new billing period
// @route   POST /api/periods
// @access  Private
const createPeriod = async (req, res, next) => {
  try {
    const { label, startDate, totalDays, subsidyKwh, startReading } = req.body;

    if (!startDate || !totalDays || !subsidyKwh || startReading === undefined) {
      return res.status(400).json({
        error: 'Please provide all required fields (startDate, totalDays, subsidyKwh, startReading)',
        code: 'MISSING_FIELDS',
        statusCode: 400
      });
    }

    const start = new Date(startDate);
    // Force UTC midnight
    const startUtc = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate()));

    // Check if period already exists starting on same day for this user
    const existing = await Period.findOne({
      userId: req.user.id,
      startDate: startUtc,
      isDeleted: false
    });

    if (existing) {
      return res.status(400).json({
        error: 'A period with this start date already exists.',
        code: 'PERIOD_EXISTS',
        statusCode: 400
      });
    }

    const period = await Period.create({
      userId: req.user.id,
      label,
      startDate: startUtc,
      totalDays,
      subsidyKwh,
      startReading
    });

    res.status(201).json(period);
  } catch (error) {
    next(error);
  }
};

// @desc    Get all periods for logged-in user
// @route   GET /api/periods
// @access  Private
const getPeriods = async (req, res, next) => {
  try {
    const periods = await Period.find({
      userId: req.user.id,
      isDeleted: false
    }).sort({ startDate: -1 });

    // For each period, calculate the current status and projections based on latest reading
    const periodsWithSummary = await Promise.all(
      periods.map(async (period) => {
        const latestReading = await Reading.findOne({ periodId: period._id }).sort({ date: -1 });
        
        let summary;
        if (latestReading) {
          summary = calculateProjections(latestReading, period);
        } else {
          // Virtual reading for Day 0
          const virtualReading = {
            dayNumber: 0,
            meterReading: period.startReading,
            totalUsed: 0,
            expectedByDay: 0,
            difference: 0
          };
          summary = calculateProjections(virtualReading, period);
        }

        // If status changed, update it in Period model (optional but good practice)
        if (period.status !== summary.status.toLowerCase() && ['active', 'completed', 'exceeded'].includes(summary.status.toLowerCase())) {
          period.status = summary.status.toLowerCase();
          await period.save();
        }

        return {
          ...period.toObject(),
          summary
        };
      })
    );

    res.status(200).json(periodsWithSummary);
  } catch (error) {
    next(error);
  }
};

// @desc    Get a single period by ID with computed summary
// @route   GET /api/periods/:id
// @access  Private
const getPeriodById = async (req, res, next) => {
  try {
    const period = await Period.findOne({
      _id: req.params.id,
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

    const latestReading = await Reading.findOne({ periodId: period._id }).sort({ date: -1 });
    
    let summary;
    if (latestReading) {
      summary = calculateProjections(latestReading, period);
    } else {
      const virtualReading = {
        dayNumber: 0,
        meterReading: period.startReading,
        totalUsed: 0,
        expectedByDay: 0,
        difference: 0
      };
      summary = calculateProjections(virtualReading, period);
    }

    // Sync status back to period if it has changed
    const finalStatus = summary.status === 'COMPLETED' ? 'completed' : (summary.status === 'EXCEEDED' ? 'exceeded' : 'active');
    if (period.status !== finalStatus) {
      period.status = finalStatus;
      await period.save();
    }

    res.status(200).json({
      ...period.toObject(),
      summary
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update period settings (label, subsidy)
// @route   PATCH /api/periods/:id
// @access  Private
const updatePeriod = async (req, res, next) => {
  try {
    const { label, subsidyKwh } = req.body;

    const period = await Period.findOne({
      _id: req.params.id,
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

    if (label !== undefined) period.label = label;
    if (subsidyKwh !== undefined) {
      if (subsidyKwh <= 0) {
        return res.status(400).json({
          error: 'Subsidy kWh must be greater than 0',
          code: 'INVALID_SUBSIDY',
          statusCode: 400
        });
      }
      period.subsidyKwh = subsidyKwh;
    }

    await period.save();

    // After updating the period, we need to recalculate all existing readings because dailyAvg or startReading might have changed
    const readings = await Reading.find({ periodId: period._id }).sort({ date: 1 });
    for (const r of readings) {
      r.expectedByDay = Number((r.dayNumber * period.dailyAvg).toFixed(4));
      r.difference = Number((r.expectedByDay - r.totalUsed).toFixed(4));
      await r.save();
    }

    // Get updated summary
    const latestReading = await Reading.findOne({ periodId: period._id }).sort({ date: -1 });
    let summary;
    if (latestReading) {
      summary = calculateProjections(latestReading, period);
    } else {
      const virtualReading = {
        dayNumber: 0,
        meterReading: period.startReading,
        totalUsed: 0,
        expectedByDay: 0,
        difference: 0
      };
      summary = calculateProjections(virtualReading, period);
    }

    res.status(200).json({
      ...period.toObject(),
      summary
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Soft-delete a period
// @route   DELETE /api/periods/:id
// @access  Private
const deletePeriod = async (req, res, next) => {
  try {
    const period = await Period.findOne({
      _id: req.params.id,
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

    period.isDeleted = true;
    await period.save();

    // We can keep the readings in DB but since period is soft-deleted, they won't be accessible
    res.status(200).json({ message: 'Period deleted successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createPeriod,
  getPeriods,
  getPeriodById,
  updatePeriod,
  deletePeriod
};
