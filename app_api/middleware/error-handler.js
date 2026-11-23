const mongoose = require('mongoose');
const AppError = require('../utils/app-error');

function logError(req, err) {
  console.error(JSON.stringify({
    level: 'error',
    requestId: req.requestId,
    method: req.method,
    path: req.originalUrl,
    status: err.statusCode || 500,
    code: err.code || 'INTERNAL_ERROR',
    message: err.message
  }));
}

module.exports = function errorHandler(err, req, res, next) {
  let error = err;

  if (error instanceof mongoose.Error.ValidationError) {
    error = new AppError(
      'Validation failed',
      400,
      'VALIDATION_ERROR',
      Object.values(error.errors).map(validationError => validationError.message)
    );
  } else if (error instanceof mongoose.Error.CastError) {
    error = new AppError('Invalid resource identifier', 400, 'VALIDATION_ERROR');
  } else if (error && error.code === 11000) {
    error = new AppError('An account with that email already exists', 409, 'CONFLICT');
  } else if (error && error.status) {
    error = new AppError(error.message, error.status, error.status === 404 ? 'NOT_FOUND' : 'REQUEST_ERROR');
  } else if (!(error instanceof AppError)) {
    error = new AppError('An unexpected error occurred', 500, 'INTERNAL_ERROR');
  }

  logError(req, err);

  if (req.accepts(['json', 'html']) === 'json' || req.originalUrl.startsWith('/api')) {
    return res.status(error.statusCode).json({
      error: {
        code: error.code,
        message: error.message,
        requestId: req.requestId,
        ...(error.details ? { details: error.details } : {})
      }
    });
  }

  res.status(error.statusCode);
  res.render('error');
};
