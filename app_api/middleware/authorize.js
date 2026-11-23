const User = require('../models/user');
const AppError = require('../utils/app-error');

module.exports = function authorizeRoles(...allowedRoles) {
  return async function authorize(req, res, next) {
    if (!req.auth || !req.auth.subject) {
      return next(new AppError('Authentication required', 401, 'UNAUTHENTICATED'));
    }

    try {
      const user = await User.findById(req.auth.subject)
        .select('_id role active')
        .lean()
        .exec();

      if (!user || !user.active) {
        return next(new AppError('Account unavailable', 403, 'FORBIDDEN'));
      }

      if (!allowedRoles.includes(user.role)) {
        return next(new AppError('You do not have permission to perform this action', 403, 'FORBIDDEN'));
      }

      req.auth.user = user;
      return next();
    } catch (error) {
      return next(error);
    }
  };
};
