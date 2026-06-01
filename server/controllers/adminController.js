const User = require('../models/user');
const Period = require('../models/period');
const Reading = require('../models/reading');
const SessionLog = require('../models/sessionLog');
const bcrypt = require('bcryptjs');
const {
  getUtcMidnight,
  calculateDayNumber,
  calculateExpectedByDay,
  calculateTotalUsed,
  calculateDifference,
  calculateProjections,
  fillReadingGaps
} = require('../services/calcService');

// @desc    Get all users with basic info & period counts
// @route   GET /api/admin/users
// @access  Private/Admin
const getUsers = async (req, res, next) => {
  try {
    const users = await User.find({}).select('-passwordHash').sort({ createdAt: -1 });
    
    // Aggregate metadata per user
    const usersWithStats = await Promise.all(
      users.map(async (u) => {
        const periodCount = await Period.countDocuments({ userId: u._id, isDeleted: false });
        return {
          ...u.toObject(),
          periodCount
        };
      })
    );

    res.status(200).json(usersWithStats);
  } catch (error) {
    next(error);
  }
};

// @desc    Create a user manually as admin
// @route   POST /api/admin/users
// @access  Private/Admin
const createUser = async (req, res, next) => {
  try {
    const { name, email, password, houseNumber, role } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        error: 'Please fill in all required fields (name, email, password)',
        code: 'MISSING_FIELDS',
        statusCode: 400
      });
    }

    const emailLower = email.toLowerCase();
    const userExists = await User.findOne({ email: emailLower });
    
    if (userExists) {
      return res.status(400).json({
        error: 'User already exists with this email address.',
        code: 'USER_EXISTS',
        statusCode: 400
      });
    }

    const salt = await bcrypt.genSalt(12);
    const passwordHash = await bcrypt.hash(password, salt);

    const user = await User.create({
      name,
      email: emailLower,
      passwordHash,
      houseNumber: houseNumber || '',
      role: role || 'user'
    });

    res.status(201).json(user);
  } catch (error) {
    next(error);
  }
};

// @desc    Toggle role of a user
// @route   PATCH /api/admin/users/:id/role
// @access  Private/Admin
const toggleUserRole = async (req, res, next) => {
  try {
    const targetUserId = req.params.id;

    if (targetUserId === req.user.id) {
      return res.status(400).json({
        error: 'Security block: You cannot change or demote your own administrator role.',
        code: 'SELF_DEMOTION_BLOCKED',
        statusCode: 400
      });
    }

    const user = await User.findById(targetUserId);
    if (!user) {
      return res.status(404).json({
        error: 'User not found',
        code: 'USER_NOT_FOUND',
        statusCode: 404
      });
    }

    // Toggle role
    user.role = user.role === 'admin' ? 'user' : 'admin';
    await user.save();

    res.status(200).json(user);
  } catch (error) {
    next(error);
  }
};

// @desc    Delete user account and all their records (cascade deletion)
// @route   DELETE /api/admin/users/:id
// @access  Private/Admin
const deleteUser = async (req, res, next) => {
  try {
    const targetUserId = req.params.id;

    if (targetUserId === req.user.id) {
      return res.status(400).json({
        error: 'Security block: You cannot delete your own account.',
        code: 'SELF_DELETION_BLOCKED',
        statusCode: 400
      });
    }

    const user = await User.findById(targetUserId);
    if (!user) {
      return res.status(404).json({
        error: 'User not found',
        code: 'USER_NOT_FOUND',
        statusCode: 404
      });
    }

    // Cascade deletion
    await Reading.deleteMany({ userId: targetUserId });
    await Period.deleteMany({ userId: targetUserId });
    await User.findByIdAndDelete(targetUserId);

    res.status(200).json({ message: `User ${user.name} and all their records have been deleted.` });
  } catch (error) {
    next(error);
  }
};

// @desc    Get a single user by ID
// @route   GET /api/admin/users/:id
// @access  Private/Admin
const getUserById = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select('-passwordHash');
    if (!user) {
      return res.status(404).json({
        error: 'User not found',
        code: 'USER_NOT_FOUND',
        statusCode: 404
      });
    }
    const periodCount = await Period.countDocuments({ userId: user._id, isDeleted: false });
    res.status(200).json({
      ...user.toObject(),
      periodCount
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all periods for a specific user
// @route   GET /api/admin/users/:id/periods
// @access  Private/Admin
const getUserPeriods = async (req, res, next) => {
  try {
    const userId = req.params.id;
    
    const periods = await Period.find({ userId, isDeleted: false }).sort({ startDate: -1 });

    const periodsWithSummary = await Promise.all(
      periods.map(async (period) => {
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

// @desc    Create a period for a user manually as admin
// @route   POST /api/admin/users/:id/periods
// @access  Private/Admin
const createUserPeriod = async (req, res, next) => {
  try {
    const userId = req.params.id;
    const { label, startDate, totalDays, subsidyKwh, startReading } = req.body;

    if (!startDate || !totalDays || !subsidyKwh || startReading === undefined) {
      return res.status(400).json({
        error: 'Please fill in all required fields.',
        code: 'MISSING_FIELDS',
        statusCode: 400
      });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        error: 'User not found',
        code: 'USER_NOT_FOUND',
        statusCode: 404
      });
    }

    const start = new Date(startDate);
    const startUtc = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate()));

    const existing = await Period.findOne({
      userId,
      startDate: startUtc,
      isDeleted: false
    });

    if (existing) {
      return res.status(400).json({
        error: 'A period with this start date already exists for this user.',
        code: 'PERIOD_EXISTS',
        statusCode: 400
      });
    }

    const period = await Period.create({
      userId,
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

// @desc    Delete a period and its readings
// @route   DELETE /api/admin/periods/:pid
// @access  Private/Admin
const deletePeriodAdmin = async (req, res, next) => {
  try {
    const periodId = req.params.pid;

    const period = await Period.findById(periodId);
    if (!period) {
      return res.status(404).json({
        error: 'Period not found',
        code: 'PERIOD_NOT_FOUND',
        statusCode: 404
      });
    }

    // Hard-delete records for admin
    await Reading.deleteMany({ periodId });
    await Period.findByIdAndDelete(periodId);

    res.status(200).json({ message: 'Period and all its readings deleted successfully.' });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a reading for a period manually as admin
// @route   POST /api/admin/periods/:pid/readings
// @access  Private/Admin
const addReadingAdmin = async (req, res, next) => {
  try {
    const periodId = req.params.pid;
    const { date, meterReading } = req.body;

    if (!date || meterReading === undefined) {
      return res.status(400).json({
        error: 'Please enter both date and meter reading',
        code: 'MISSING_FIELDS',
        statusCode: 400
      });
    }

    const period = await Period.findById(periodId);
    if (!period) {
      return res.status(404).json({
        error: 'Period not found',
        code: 'PERIOD_NOT_FOUND',
        statusCode: 404
      });
    }

    const readingDateUtc = getUtcMidnight(date);
    const startDateUtc = getUtcMidnight(period.startDate);

    if (readingDateUtc < startDateUtc) {
      return res.status(400).json({
        error: 'Reading date cannot be before the period start date.',
        code: 'INVALID_DATE',
        statusCode: 400
      });
    }

    const dayNumber = calculateDayNumber(readingDateUtc, period.startDate);
    if (dayNumber > period.totalDays) {
      return res.status(400).json({
        error: `Reading date exceeds the period duration of ${period.totalDays} days.`,
        code: 'DATE_OUT_OF_BOUNDS',
        statusCode: 400
      });
    }

    if (meterReading < period.startReading) {
      return res.status(400).json({
        error: `Meter reading cannot be lower than the start reading of ${period.startReading} kWh.`,
        code: 'READING_TOO_LOW',
        statusCode: 400
      });
    }

    const existingReading = await Reading.findOne({ periodId, date: readingDateUtc });
    if (existingReading) {
      return res.status(400).json({
        error: 'A reading already exists for this date.',
        code: 'DUPLICATE_READING_DATE',
        statusCode: 400
      });
    }

    // Boundary validations
    const priorReading = await Reading.findOne({
      periodId,
      date: { $lt: readingDateUtc }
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
      date: { $gt: readingDateUtc }
    }).sort({ date: 1 });

    if (subsequentReading && meterReading > subsequentReading.meterReading) {
      return res.status(400).json({
        error: `Meter reading cannot be higher than the subsequent reading of ${subsequentReading.meterReading} kWh.`,
        code: 'READING_TOO_HIGH',
        statusCode: 400
      });
    }

    const totalUsed = calculateTotalUsed(meterReading, period.startReading);
    const expectedByDay = calculateExpectedByDay(dayNumber, period.dailyAvg);
    const difference = calculateDifference(totalUsed, expectedByDay);

    const reading = await Reading.create({
      periodId,
      userId: period.userId, // use period owner's ID
      date: readingDateUtc,
      dayNumber,
      meterReading,
      totalUsed,
      expectedByDay,
      difference,
      isEstimated: false
    });

    const latestReading = await Reading.findOne({ periodId }).sort({ date: -1 });
    const summary = calculateProjections(latestReading, period);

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

// @desc    Delete a reading as admin
// @route   DELETE /api/admin/readings/:rid
// @access  Private/Admin
const deleteReadingAdmin = async (req, res, next) => {
  try {
    const readingId = req.params.rid;

    const reading = await Reading.findById(readingId);
    if (!reading) {
      return res.status(404).json({
        error: 'Reading not found',
        code: 'READING_NOT_FOUND',
        statusCode: 404
      });
    }

    const periodId = reading.periodId;
    await Reading.findByIdAndDelete(readingId);

    const period = await Period.findById(periodId);
    if (period) {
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
    }

    res.status(200).json({ message: 'Reading deleted successfully.' });
  } catch (error) {
    next(error);
  }
};

// @desc    Get a single period by ID as admin
// @route   GET /api/admin/periods/:pid
// @access  Private/Admin
const getPeriodByIdAdmin = async (req, res, next) => {
  try {
    const periodId = req.params.pid;
    const period = await Period.findById(periodId);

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

    res.status(200).json({
      ...period.toObject(),
      summary
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all readings for a period as admin
// @route   GET /api/admin/periods/:pid/readings
// @access  Private/Admin
const getPeriodReadingsAdmin = async (req, res, next) => {
  try {
    const periodId = req.params.pid;
    const period = await Period.findById(periodId);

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

// @desc    Get user session logs
// @route   GET /api/admin/users/:id/sessions
// @access  Private/Admin
const getUserSessions = async (req, res, next) => {
  try {
    const userId = req.params.id;
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        error: 'User not found',
        code: 'USER_NOT_FOUND',
        statusCode: 404
      });
    }

    const sessions = await SessionLog.find({ userId }).sort({ loginTime: -1 });
    res.status(200).json(sessions);
  } catch (error) {
    next(error);
  }
};

// @desc    Get aggregated dashboard analytics for admin overview
// @route   GET /api/admin/dashboard
// @access  Private/Admin
const getDashboardAnalytics = async (req, res, next) => {
  try {
    // ── Overview Counts ──
    const [totalUsers, totalAdmins, totalPeriods, totalReadings, activePeriods, completedPeriods, exceededPeriods] = await Promise.all([
      User.countDocuments({}),
      User.countDocuments({ role: 'admin' }),
      Period.countDocuments({ isDeleted: false }),
      Reading.countDocuments({}),
      Period.countDocuments({ isDeleted: false, status: 'active' }),
      Period.countDocuments({ isDeleted: false, status: 'completed' }),
      Period.countDocuments({ isDeleted: false, status: 'exceeded' })
    ]);

    // ── User Growth (last 12 months) ──
    const twelveMonthsAgo = new Date();
    twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 11);
    twelveMonthsAgo.setDate(1);
    twelveMonthsAgo.setHours(0, 0, 0, 0);

    const userGrowthRaw = await User.aggregate([
      { $match: { createdAt: { $gte: twelveMonthsAgo } } },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' }
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);

    // Fill in missing months with 0
    const userGrowth = [];
    const now = new Date();
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const year = d.getFullYear();
      const month = d.getMonth() + 1;
      const found = userGrowthRaw.find(r => r._id.year === year && r._id.month === month);
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      userGrowth.push({
        date: `${monthNames[month - 1]} ${year}`,
        month: `${monthNames[month - 1]}`,
        count: found ? found.count : 0
      });
    }

    // ── Recent Sessions (last 15 logins) ──
    const recentSessionsRaw = await SessionLog.find({})
      .sort({ loginTime: -1 })
      .limit(15)
      .lean();

    // Populate user data for sessions
    const sessionUserIds = [...new Set(recentSessionsRaw.map(s => s.userId.toString()))];
    const sessionUsers = await User.find({ _id: { $in: sessionUserIds } }).select('name email').lean();
    const sessionUserMap = {};
    sessionUsers.forEach(u => { sessionUserMap[u._id.toString()] = u; });

    const recentSessions = recentSessionsRaw.map(s => ({
      _id: s._id,
      userName: sessionUserMap[s.userId.toString()]?.name || 'Deleted User',
      email: sessionUserMap[s.userId.toString()]?.email || '',
      loginTime: s.loginTime,
      logoutTime: s.logoutTime,
      duration: s.duration,
      ipAddress: s.ipAddress || 'Unknown',
      userAgent: s.userAgent || 'Unknown'
    }));

    // ── Newest Users (last 5 registrations) ──
    const recentUsersRaw = await User.find({}).select('-passwordHash').sort({ createdAt: -1 }).limit(5).lean();
    const recentUsers = await Promise.all(
      recentUsersRaw.map(async (u) => {
        const periodCount = await Period.countDocuments({ userId: u._id, isDeleted: false });
        return { ...u, periodCount };
      })
    );

    // ── Top Contributors (by reading count) ──
    const topContributorsRaw = await Reading.aggregate([
      {
        $group: {
          _id: '$userId',
          readingCount: { $sum: 1 }
        }
      },
      { $sort: { readingCount: -1 } },
      { $limit: 5 }
    ]);

    const topUserIds = topContributorsRaw.map(t => t._id);
    const topUsersData = await User.find({ _id: { $in: topUserIds } }).select('name email').lean();
    const topUserMap = {};
    topUsersData.forEach(u => { topUserMap[u._id.toString()] = u; });

    const topUsers = await Promise.all(
      topContributorsRaw.map(async (t) => {
        const periodCount = await Period.countDocuments({ userId: t._id, isDeleted: false });
        return {
          _id: t._id,
          name: topUserMap[t._id.toString()]?.name || 'Deleted User',
          email: topUserMap[t._id.toString()]?.email || '',
          readingCount: t.readingCount,
          periodCount
        };
      })
    );

    // ── Reading Activity (last 12 months) ──
    const readingActivityRaw = await Reading.aggregate([
      { $match: { createdAt: { $gte: twelveMonthsAgo } } },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' }
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);

    const readingActivity = [];
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const year = d.getFullYear();
      const month = d.getMonth() + 1;
      const found = readingActivityRaw.find(r => r._id.year === year && r._id.month === month);
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      readingActivity.push({
        date: `${monthNames[month - 1]} ${year}`,
        month: `${monthNames[month - 1]}`,
        count: found ? found.count : 0
      });
    }

    // ── Visits Per Hour (last 24 hours) ──
    const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const visitsPerHourRaw = await SessionLog.aggregate([
      { $match: { loginTime: { $gte: twentyFourHoursAgo } } },
      {
        $group: {
          _id: { $hour: '$loginTime' },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id': 1 } }
    ]);

    // Fill all 24 hours
    const visitsPerHour = [];
    for (let h = 0; h < 24; h++) {
      const found = visitsPerHourRaw.find(r => r._id === h);
      const label = h === 0 ? '12 AM' : h < 12 ? `${h} AM` : h === 12 ? '12 PM' : `${h - 12} PM`;
      visitsPerHour.push({
        hour: h,
        label,
        count: found ? found.count : 0
      });
    }

    // ── OS / Browser / Device Breakdown ──
    // Parse all session user-agents
    const allSessions = await SessionLog.find({}).select('userAgent').lean();

    const parseUserAgent = (ua) => {
      if (!ua || ua === 'Unknown') return { os: 'Unknown', browser: 'Unknown', device: 'Unknown' };
      const lower = ua.toLowerCase();

      // OS detection
      let os = 'Other';
      if (lower.includes('windows nt 10') || lower.includes('windows nt 11')) os = 'Windows 10/11';
      else if (lower.includes('windows')) os = 'Windows';
      else if (lower.includes('mac os x') || lower.includes('macintosh')) os = 'macOS';
      else if (lower.includes('android')) os = 'Android';
      else if (lower.includes('iphone') || lower.includes('ipad')) os = 'iOS';
      else if (lower.includes('linux')) os = 'Linux';
      else if (lower.includes('chrome os')) os = 'Chrome OS';

      // Browser detection (order matters: Edge uses Chrome UA)
      let browser = 'Other';
      if (lower.includes('edg/') || lower.includes('edge/')) browser = 'Edge';
      else if (lower.includes('opr/') || lower.includes('opera')) browser = 'Opera';
      else if (lower.includes('firefox/')) browser = 'Firefox';
      else if (lower.includes('safari/') && !lower.includes('chrome')) browser = 'Safari';
      else if (lower.includes('chrome/')) browser = 'Chrome';
      else if (lower.includes('postman')) browser = 'Postman';

      // Device type
      let device = 'Desktop';
      if (lower.includes('mobile') || lower.includes('android') || lower.includes('iphone')) device = 'Mobile';
      else if (lower.includes('ipad') || lower.includes('tablet')) device = 'Tablet';

      return { os, browser, device };
    };

    const osCount = {};
    const browserCount = {};
    const deviceCount = {};

    allSessions.forEach(s => {
      const parsed = parseUserAgent(s.userAgent);
      osCount[parsed.os] = (osCount[parsed.os] || 0) + 1;
      browserCount[parsed.browser] = (browserCount[parsed.browser] || 0) + 1;
      deviceCount[parsed.device] = (deviceCount[parsed.device] || 0) + 1;
    });

    // Convert to sorted arrays
    const toSortedArray = (obj) => Object.entries(obj)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);

    const osBreakdown = toSortedArray(osCount);
    const browserBreakdown = toSortedArray(browserCount);
    const deviceBreakdown = toSortedArray(deviceCount);

    res.status(200).json({
      overview: {
        totalUsers,
        totalAdmins,
        totalPeriods,
        totalReadings,
        activePeriods,
        completedPeriods,
        exceededPeriods
      },
      userGrowth,
      readingActivity,
      recentSessions,
      recentUsers,
      topUsers,
      visitsPerHour,
      osBreakdown,
      browserBreakdown,
      deviceBreakdown
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getUsers,
  createUser,
  toggleUserRole,
  deleteUser,
  getUserById,
  getUserPeriods,
  createUserPeriod,
  deletePeriodAdmin,
  addReadingAdmin,
  deleteReadingAdmin,
  getPeriodByIdAdmin,
  getPeriodReadingsAdmin,
  getUserSessions,
  getDashboardAnalytics
};

