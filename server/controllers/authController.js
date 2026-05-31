const User = require('../models/user');
const SessionLog = require('../models/sessionLog');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

const generateAccessToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: '15m'
  });
};

const generateRefreshToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_REFRESH_SECRET, {
    expiresIn: '7d'
  });
};

// Set refresh token in HttpOnly cookie
const setRefreshTokenCookie = (res, token) => {
  res.cookie('refreshToken', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
  });
};

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
const registerUser = async (req, res, next) => {
  try {
    const { name, email, password, houseNumber } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        error: 'Please enter all required fields',
        code: 'MISSING_FIELDS',
        statusCode: 400
      });
    }

    if (name.length < 2 || name.length > 100) {
      return res.status(400).json({
        error: 'Name must be between 2 and 100 characters',
        code: 'INVALID_NAME',
        statusCode: 400
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        error: 'Password must be at least 6 characters',
        code: 'INVALID_PASSWORD',
        statusCode: 400
      });
    }

    // Check if user already exists
    const userExists = await User.findOne({ email: email.toLowerCase() });
    if (userExists) {
      return res.status(400).json({
        error: 'User already exists with this email',
        code: 'USER_EXISTS',
        statusCode: 400
      });
    }

    // Hash password
    const salt = await bcrypt.genSalt(12);
    const passwordHash = await bcrypt.hash(password, salt);

    // Admin role is exclusive to email prefix 'mradminop@' or name 'mradminop'
    const isMradminop = email.toLowerCase().startsWith('mradminop@') || name.toLowerCase() === 'mradminop';
    const role = isMradminop ? 'admin' : 'user';

    // Create user
    const user = await User.create({
      name,
      email: email.toLowerCase(),
      passwordHash,
      houseNumber: houseNumber || '',
      role
    });

    // Create user session log
    await SessionLog.create({
      userId: user._id,
      loginTime: new Date(),
      ipAddress: req.ip || req.headers['x-forwarded-for'] || req.socket.remoteAddress || '',
      userAgent: req.headers['user-agent'] || ''
    });

    // Generate tokens
    const accessToken = generateAccessToken(user._id);
    const refreshToken = generateRefreshToken(user._id);

    // Set refresh token cookie
    setRefreshTokenCookie(res, refreshToken);

    res.status(201).json({
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        houseNumber: user.houseNumber,
        role: user.role
      },
      accessToken
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Authenticate a user & get tokens
// @route   POST /api/auth/login
// @access  Public
const loginUser = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        error: 'Please enter both email and password',
        code: 'MISSING_FIELDS',
        statusCode: 400
      });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(401).json({
        error: 'Invalid credentials',
        code: 'INVALID_CREDENTIALS',
        statusCode: 401
      });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({
        error: 'Invalid credentials',
        code: 'INVALID_CREDENTIALS',
        statusCode: 401
      });
    }

    // Create user session log
    await SessionLog.create({
      userId: user._id,
      loginTime: new Date(),
      ipAddress: req.ip || req.headers['x-forwarded-for'] || req.socket.remoteAddress || '',
      userAgent: req.headers['user-agent'] || ''
    });

    // Generate tokens
    const accessToken = generateAccessToken(user._id);
    const refreshToken = generateRefreshToken(user._id);

    // Set refresh token cookie
    setRefreshTokenCookie(res, refreshToken);

    res.status(200).json({
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        houseNumber: user.houseNumber,
        role: user.role
      },
      accessToken
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Refresh access token
// @route   POST /api/auth/refresh
// @access  Public
const refreshAccessToken = async (req, res, next) => {
  try {
    const refreshToken = req.cookies.refreshToken;

    if (!refreshToken) {
      return res.status(401).json({
        error: 'Refresh token not found',
        code: 'REFRESH_TOKEN_MISSING',
        statusCode: 401
      });
    }

    try {
      const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
      
      const user = await User.findById(decoded.id);
      if (!user) {
        return res.status(401).json({
          error: 'User not found',
          code: 'USER_NOT_FOUND',
          statusCode: 401
        });
      }

      // Optional: Generate a new refresh token (token rotation) and set it
      const newRefreshToken = generateRefreshToken(user._id);
      setRefreshTokenCookie(res, newRefreshToken);

      const accessToken = generateAccessToken(user._id);

      res.status(200).json({
        user: {
          _id: user._id,
          name: user.name,
          email: user.email,
          houseNumber: user.houseNumber,
          role: user.role
        },
        accessToken
      });
    } catch (error) {
      console.error('Refresh Token Verification Error:', error.message);
      return res.status(401).json({
        error: 'Invalid refresh token',
        code: 'REFRESH_TOKEN_INVALID',
        statusCode: 401
      });
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Logout user & invalidate tokens
// @route   POST /api/auth/logout
// @access  Private
const logoutUser = async (req, res, next) => {
  try {
    // Update user session log (close active session)
    const activeSession = await SessionLog.findOne({
      userId: req.user.id,
      logoutTime: null
    }).sort({ loginTime: -1 });

    if (activeSession) {
      activeSession.logoutTime = new Date();
      activeSession.duration = Math.round((activeSession.logoutTime - activeSession.loginTime) / 1000); // duration in seconds
      await activeSession.save();
    }

    res.clearCookie('refreshToken', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict'
    });
    res.status(200).json({ message: 'Logged out successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  registerUser,
  loginUser,
  refreshAccessToken,
  logoutUser
};
