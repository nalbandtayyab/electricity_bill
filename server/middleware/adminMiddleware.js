const User = require('../models/user');

const adminOnly = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    
    if (user && user.role === 'admin') {
      req.user.role = 'admin'; // cache role in request
      next();
    } else {
      return res.status(403).json({
        error: 'Access denied. Administrator privileges required.',
        code: 'FORBIDDEN',
        statusCode: 403
      });
    }
  } catch (error) {
    console.error('Admin verification error:', error.message);
    return res.status(500).json({
      error: 'Server error verifying administrator permissions',
      code: 'SERVER_ERROR',
      statusCode: 500
    });
  }
};

module.exports = { adminOnly };
