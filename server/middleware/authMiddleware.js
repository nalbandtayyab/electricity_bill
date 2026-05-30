const jwt = require('jsonwebtoken');

const protect = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    try {
      token = req.headers.authorization.split(' ')[1];

      // Verify token
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      // Add user ID to request object
      req.user = { id: decoded.id };
      next();
    } catch (error) {
      console.error('JWT Token Verification Error:', error.message);
      return res.status(401).json({
        error: 'Not authorized, token failed',
        code: 'TOKEN_INVALID',
        statusCode: 401
      });
    }
  }

  if (!token) {
    return res.status(401).json({
      error: 'Not authorized, no token provided',
      code: 'TOKEN_MISSING',
      statusCode: 401
    });
  }
};

module.exports = { protect };
