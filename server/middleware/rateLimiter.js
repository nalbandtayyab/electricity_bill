const rateLimit = require('express-rate-limit');

const authLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 10, // Limit each IP to 10 requests per windowMs
  message: {
    error: 'Too many authentication attempts, please try again after a minute.',
    code: 'RATE_LIMIT_EXCEEDED',
    statusCode: 429
  },
  standardHeaders: true,
  legacyHeaders: false
});

module.exports = { authLimiter };
