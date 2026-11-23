const passport = require('passport');
const User = require('../models/user');
const AppError = require('../utils/app-error');
const logger = require('../utils/logger');

function validateCredentials(body) {
  if (!body || typeof body.email !== 'string' || typeof body.password !== 'string') {
    throw new AppError('Email and password are required', 400, 'VALIDATION_ERROR');
  }
  if (!body.email.trim() || body.email.length > 254) {
    throw new AppError('A valid email is required', 400, 'VALIDATION_ERROR');
  }
  if (!body.password) {
    throw new AppError('Password is required', 400, 'VALIDATION_ERROR');
  }
}

const register = async (req, res) => {
    const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    validateCredentials({ email, password: req.body.password });

    if (!name || name.length < 2) {
      throw new AppError('A name of at least 2 characters is required', 400, 'VALIDATION_ERROR');
    }
    if (req.body.password.length < 12) {
      throw new AppError('Password must be at least 12 characters', 400, 'VALIDATION_ERROR');
    }

    const existing = await User.findOne({ email }).select('_id').lean().exec();
    if (existing) {
      throw new AppError('An account with that email already exists', 409, 'CONFLICT');
    }

    const user = new User({ name, email, role: 'user' });
    user.setPassword(req.body.password);
    await user.save();

    logger.info('user_registered', { requestId: req.requestId, userId: String(user._id) });
    return res.status(201).json({
      token: user.generateJWT(),
      message: 'Registration successful'
    });
};

const login = (req, res, next) => {
    validateCredentials(req.body);

    passport.authenticate('local', (err, user, info) => {
      if (err) {
        return next(new AppError('Authentication could not be completed', 500, 'INTERNAL_ERROR'));
      }

      if (!user) {
        logger.warn('login_failed', { requestId: req.requestId });
        return next(new AppError('Invalid email or password', 401, 'UNAUTHENTICATED'));
      }

      logger.info('login_succeeded', { requestId: req.requestId, userId: String(user._id) });
      return res.status(200).json({
        token: user.generateJWT(),
        message: 'Login successful'
      });
    })(req, res);
};

// Export methods that drive endpoints.
module.exports = {
    register,
    login
};