const jwt = require('jsonwebtoken');
const AppError = require('../utils/app-error');

module.exports = function authenticate(req, res, next) {
  const authorization = req.get('authorization');

  if (!authorization) {
    return next(new AppError('Authentication required', 401, 'UNAUTHENTICATED'));
  }

  const [scheme, token, ...extra] = authorization.trim().split(/\s+/);
  if (scheme !== 'Bearer' || !token || extra.length) {
    return next(new AppError('Invalid authorization header', 401, 'UNAUTHENTICATED'));
  }

  try {
    req.auth = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ['HS256'],
      issuer: process.env.JWT_ISSUER || 'travlr-getaways',
      audience: process.env.JWT_AUDIENCE || 'travlr-admin',
      clockTolerance: 5
    });
    if (!req.auth.sub || !req.auth.exp || !req.auth.iat) {
      return next(new AppError('Token is missing required claims', 401, 'UNAUTHENTICATED'));
    }
    req.auth.subject = req.auth.sub;
    return next();
  } catch (error) {
    return next(new AppError('Invalid or expired token', 401, 'UNAUTHENTICATED'));
  }
};
